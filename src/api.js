// Backend API base. Vercel par same-origin `/api/*` serverless functions hote hain.
// Local `npm run dev` me testing ke liye `.env` me
// VITE_PAYMENTS_API_URL=https://<your-site>.vercel.app set kar sakte ho.
const API_BASE = String(import.meta.env.VITE_PAYMENTS_API_URL || "").replace(/\/+$/, "");

export const apiUrl = (path) => `${API_BASE}${path}`;
