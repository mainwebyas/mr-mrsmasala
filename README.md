# Mr & Mrs Masala — Website

100% pure organic Indian masale ki online store. React + Vite + Tailwind CSS pe bana
frontend, Vercel serverless functions ke saath (orders + online payment).

---

## Tech stack

| Layer | Tech |
| --- | --- |
| Frontend | React 18, React Router 7, Vite 8, Tailwind CSS 3 |
| Icons | lucide-react |
| Backend (payments) | Vercel Serverless Functions (`/api`) |
| Database | Orders: Razorpay Orders `notes` (server-side, sab devices par); accounts/cart/wishlist: browser `localStorage` |
| Payments | **Razorpay** (UPI, Cards, Netbanking, Wallets) + COD |
| Owner dashboard | `/admin` — confirmed orders, customer details, items, payment status |
| Order notifications | WhatsApp bot (`/whatsapp-bot`, alag Node server) |

---

## Local setup

```bash
npm install
npm run dev          # http://localhost:5173
```

Environment variables ke liye `.env.example` ko `.env` me copy karo:

```bash
cp .env.example .env
```

> **Note:** Local `npm run dev` / `npm run preview` me `/api/create-order`,
> `/api/verify-payment`, `/api/orders` aur `/api/admin-login` built-in plugin se chalte
> hain — bas `.env` me `RAZORPAY_KEY_ID` aur `RAZORPAY_KEY_SECRET` daal do.
> (Production me yehi functions Vercel par chalte hain.)

---

## Online payment (Razorpay) setup

Payment ke 2 hisse hote hain: **order create** (`/api/create-order`) aur
**signature verify** (`/api/verify-payment`). Amount server par calculate hota hai,
aur signature HMAC-SHA256 se verify hota hai — isliye client se amount ya
"payment ho gaya" claim pe bharosa nahi kiya jata.

Checkout par 4 options hain — **Razorpay** (UPI / Card / Netbanking / Wallet),
**UPI**, **Cards** (Visa / Mastercard / RuPay) aur **Cash on Delivery**. Teeno online
options Razorpay checkout hi kholte hain; UPI/Cards select karne par wahi method
Razorpay me sabse pehle dikhti hai. Footer ke badges bhi `?pay=online|upi|card|cod`
se sahi option select karte hain.

### 1. Razorpay keys lo

1. [Razorpay Dashboard](https://dashboard.razorpay.com) → **Settings → API Keys**
2. **Key ID** aur **Key Secret** generate karo
   - Test mode: `rzp_test_...`
   - Live mode: `rzp_live_...` (isliye pehle KYC complete karna hoga)
3. Live jane se pehle **test mode** me poora flow test karo.

### 2. Keys ko Vercel me daalo

Vercel → Project → **Settings → Environment Variables**:

| Name | Value | Environments |
| --- | --- | --- |
| `RAZORPAY_KEY_ID` | `rzp_live_...` | Production, Preview, Development |
| `RAZORPAY_KEY_SECRET` | `<secret>` | Production, Preview, Development |

⚠️ `RAZORPAY_KEY_SECRET` **kabhi** frontend me ya git me mat daalo.
Isliye iska koi `VITE_` prefix nahi hai — sirf server ise padhta hai.

### 3. Razorpay Dashboard me webhook (recommended)

Orders ka reliable record rakhne ke liye Razorpay → **Settings → Webhooks** me
endpoint add karo (aapke backend ka URL) aur events enable karo:
`payment.captured`, `payment.failed`, `refund.processed`.

### 4. Refund

Refund Razorpay dashboard se kar sakte ho (Payments → us payment → Refund).
Site ki Refund Policy: approved refund 5–7 working days me same source me.

---

## Admin dashboard (`/admin`)

Owner `/admin` par login karke sabhi devices ke confirmed orders dekh sakta hai —
customer ka naam, mobile, address, items (qty + price), total, payment mode/status
aur Order ID. Dashboard me search, status filter, order stage update, WhatsApp/Call
links hain.

- **Online orders**: `/api/create-order` Razorpay order ke `notes` me customer/items
  details save karta hai. Payment verify hone par `/api/verify-payment` notes me
  `PAID` + Payment ID mark karta hai; tabhi order confirmed list me aata hai.
  Unpaid/cancelled payment attempts dashboard me nahi dikhte.
- **COD orders**: checkout par order place hote hi `/api/orders` (POST) Razorpay order
  record karta hai taaki wo turant dashboard me dikhe (payment pending COD). Agar
  network fail ho to customer ka local order phir bhi ban jata hai aur next visit par
  retry queue (`flushPendingCodOrders`) usse server par sync kar deta hai.
- **Admin login**: server-side credential check (`/api/admin-login`) + 12-hour signed
  token. Built-in high-entropy Admin Access Code ka sirf scrypt hash server code me
  hai. Apna PIN set karne ke liye Vercel env me `ADMIN_PIN` daalo (set hote hi
  built-in code disable ho jata hai). Optional `ADMIN_TOKEN_SECRET` bhi set kar sakte
  ho (warna `RAZORPAY_KEY_SECRET` token signing me use hota hai).

> Orders Razorpay Orders API me record hote hain, isliye owner ke Razorpay dashboard
> ke Orders list me bhi dikhenge. Ye existing Razorpay account ke keys se kaam karta
> hai — koi extra database/account nahi chahiye.

---

## Catalog, pack sizes aur pricing

Catalog `src/data.js` me single source of truth hai:

- **Sabut Masale** (16 whole spices), **Pise Masale** (16 ground spices),
  **Blends** (8 masala blends) aur **Combo Packs** (5 curated bundles) — total 45 products.
- Har single/blend product ke 4 pack sizes hote hain: **100g, 250g, 500g aur 1kg**.
  Combo packs me pack sizes `100g × 5`, `250g × 5`, `500g × 5`, `1kg × 5` jaise hote hain.
- Har product/variant ka price `variants` array me hota hai. Website product card/detail
  par pack size select karke add-to-cart hota hai; cart me same product ke alag pack size
  alag line banate hain.
- Server (`api/_orders.js`) client ke bheje hue price par bharosa nahi karta — item ID,
  quantity aur selected pack size se price khud calculate karta hai. Galat pack size reject
  hota hai. Order notes me selected pack size bhi save hota hai taaki admin dashboard me
  sahi detail dikhe.
- Combo ka savings claim sirf actual bundle price vs separate packs ke sum se aata hai
  (koi fake "Save 30%" wording nahi). Naye products jinki official MRP abhi set nahi hui,
  unka MRP = selling price rakha gaya hai.
- Admin `Products` tab me variants edit kar sakte ho, lekin wo changes sirf usi browser
  ke `localStorage` me rehte hain. Live catalog change karne ke liye `src/data.js` update
  karke deploy karna hota hai.

---

## Deploy

Repo Vercel pe import karo (Framework preset: **Vite**).

- `vercel.json` me SPA rewrite `/api/*` ko chhod kar baaki sab `/index.html` pe bhejta hai,
  taaki client-side routing chale aur API functions kaam karein.
- CSP headers me Razorpay ke domains (`checkout.razorpay.com`, `api.razorpay.com`,
  `lumberjack.razorpay.com`) already allowed hain. Agar aap koi naya third-party
  script add karo (analytics, chat widget, etc.) to us domain ko `vercel.json` aur
  `public/_headers` — dono me CSP me add karna padega.

---

## WhatsApp bot (order notifications)

`whatsapp-bot/` ek alag Node service hai jo order ka notification WhatsApp par bhejta hai.
Root `.env` me us ka public URL daal do:

```
VITE_BOT_API_URL=https://<your-bot>.onrender.com
```

Us URL ko CSP ke `connect-src` me bhi add karna padega (warna browser request block karega).

---

## Folder structure

```
api/                          Vercel serverless functions
  _orders.js                  Shared helpers (server pricing, notes, auth token)
  create-order.js             Razorpay order banata hai (amount server-side)
  verify-payment.js           Payment signature verify + notes PAID mark karta hai
  orders.js                   GET confirmed orders (admin) / POST COD record
  admin-login.js              Server-side admin login + signed token
src/
  components/                 Sabhi UI sections + pages
  context/                    Cart, Wishlist, Auth contexts
  data.js                     Products, variants/pricing, categories, combo builder, site config
  store.js                    localStorage: accounts, orders, order status
  googleAuth.js               Google Sign-In (Firebase)
public/                       Static assets + _headers (CSP)
whatsapp-bot/                 Alag Node bot service
```

---

## Windows pe dhyaan dene wali baat

Folder path me `&` (jaise `mr&mrsmasala`) ho to Windows pe `npm run dev` / `npm run build`
fail ho sakta hai, kyunki `&` ko command separator samjha jata hai. Folder ko
`mrmrsmasala` jaisa naam do.

---

## Security notes

- Payment amount server par calculate hota hai (client ke bheje price pe bharosa nahi).
- Card/UPI details site ke server se hoke nahi jaate — wo seedha Razorpay ke paas jaate hain.
- Account password browser me SHA-256 hash ke roop me save hota hai.
- Orders server-side Razorpay Orders `notes` me record hote hain (cross-device owner
  dashboard ke liye). Customer ka apna order history abhi browser `localStorage` me hai.
- Admin API signed token se protected hai; login PIN/Access Code kabhi frontend bundle
  me nahi jaata. Orders me customer PII hota hai, isliye Access Code/PIN share na karein.
