import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const RAZORPAY_CSP = {
  script: 'https://checkout.razorpay.com https://api.razorpay.com https://*.razorpay.com',
  img: 'https://*.razorpay.com',
  connect:
    'https://api.razorpay.com https://lumberjack.razorpay.com https://checkout.razorpay.com https://*.razorpay.com',
  frame: 'https://api.razorpay.com https://checkout.razorpay.com https://*.razorpay.com',
}

const baseHeaders = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy':
    'camera=(), microphone=(), geolocation=(), payment=(self "https://checkout.razorpay.com")',
  'Cross-Origin-Opener-Policy': 'same-origin',
}

// Local `vite preview` (production build) — vercel.json / public/_headers jaisa hi CSP.
const prodCsp =
  "default-src 'self'; script-src 'self' https://accounts.google.com https://apis.google.com https://www.gstatic.com https://checkout.razorpay.com https://api.razorpay.com https://*.razorpay.com; style-src 'self' 'unsafe-inline' https://accounts.google.com; style-src-attr 'unsafe-inline'; font-src 'self' data:; img-src 'self' data: blob: https://*.googleusercontent.com https://*.razorpay.com; connect-src 'self' https://accounts.google.com https://*.googleapis.com https://apis.google.com https://api.razorpay.com https://lumberjack.razorpay.com https://checkout.razorpay.com https://*.razorpay.com; frame-src 'self' https://accounts.google.com https://www.google.com https://www.gstatic.com https://apis.google.com https://api.razorpay.com https://checkout.razorpay.com https://*.razorpay.com; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'"

// Dev me HMR websocket + React Refresh inline preamble chahiye (+ Razorpay checkout).
const devCsp =
  `default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://accounts.google.com https://apis.google.com https://www.gstatic.com ${RAZORPAY_CSP.script}; style-src 'self' 'unsafe-inline' https://accounts.google.com; style-src-attr 'unsafe-inline'; font-src 'self' data:; img-src 'self' data: blob: https://*.googleusercontent.com ${RAZORPAY_CSP.img}; connect-src 'self' ws://localhost:5173 ws://127.0.0.1:5173 http://localhost:3001 http://127.0.0.1:3001 https://accounts.google.com https://*.googleapis.com https://apis.google.com ${RAZORPAY_CSP.connect}; frame-src 'self' https://accounts.google.com https://www.google.com https://www.gstatic.com https://apis.google.com ${RAZORPAY_CSP.frame}; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'`

// Local dev/preview me Vercel ke `/api/*` serverless functions ko chalane ke liye.
// (Production me ye functions Vercel par chalte hain, ye plugin sirf local hai.)
const API_ROUTES = {
  '/api/create-order': 'api/create-order.js',
  '/api/verify-payment': 'api/verify-payment.js',
  '/api/orders': 'api/orders.js',
  '/api/admin-login': 'api/admin-login.js',
}

function localApi(root, middlewares) {
  middlewares.use((req, res, next) => {
    const pathname = (req.url || '').split('?')[0]
    const file = API_ROUTES[pathname]
    if (!file) return next()
    const url = pathToFileURL(resolve(root, file)).href
    import(url)
      .then((mod) => mod.default(req, res))
      .catch((err) => {
        console.error(`[local-api] ${pathname} failed`, err)
        if (!res.headersSent) {
          res.statusCode = 500
          res.setHeader('Content-Type', 'application/json')
        }
        res.end(JSON.stringify({ error: 'Server error. Dobara try karo.' }))
      })
  })
}

function localApiPlugin() {
  return {
    name: 'local-api-functions',
    configureServer(server) {
      localApi(server.config.root, server.middlewares)
    },
    configurePreviewServer(server) {
      localApi(server.config.root, server.middlewares)
    },
  }
}

export default defineConfig(({ mode }) => {
  // `.env` se Razorpay keys process.env me daalo (local API functions ke liye).
  const env = loadEnv(mode, process.cwd(), '')
  for (const key of ['RAZORPAY_KEY_ID', 'RAZORPAY_KEY_SECRET', 'ADMIN_PIN', 'ADMIN_TOKEN_SECRET', 'RAZORPAY_API_BASE']) {
    if (env[key] && !process.env[key]) process.env[key] = env[key]
  }

  return {
    plugins: [react(), localApiPlugin()],
    server: {
      port: 5173,
      host: true,
      headers: {
        ...baseHeaders,
        'Content-Security-Policy': devCsp,
      },
    },
    preview: {
      port: 5173,
      host: true,
      headers: {
        ...baseHeaders,
        'Content-Security-Policy': prodCsp,
        'Cache-Control': 'no-store',
      },
    },
    build: {
      outDir: 'dist',
      sourcemap: false,
    },
  }
})
