// Shared helpers for website orders.
// Orders are stored as Razorpay Orders (notes me customer/items details) taaki
// owner dashboard bina kisi extra database ke har device se orders dekh sake.
// Ye file underscore se shuru hoti hai — Vercel ise public API route nahi banata.

import crypto from "node:crypto";
import { products, findVariant } from "../src/data.js";

export const FREE_DELIVERY_ABOVE = 499;
export const DELIVERY_FEE = 49;

const PRODUCT_MAP = new Map(products.map((p) => [Number(p.id), p]));
const RAZORPAY_BASE = String(process.env.RAZORPAY_API_BASE || "https://api.razorpay.com/v1").replace(/\/+$/, "");
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000;

export function send(res, status, body) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(body));
}

export async function readBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const raw = Buffer.concat(chunks).toString("utf8");
  return raw ? JSON.parse(raw) : {};
}

export function razorpayAuth() {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) return null;
  return {
    id: keyId,
    header: "Basic " + Buffer.from(`${keyId}:${keySecret}`).toString("base64"),
  };
}

export async function rzp(path, options = {}, timeoutMs = 9000) {
  const auth = razorpayAuth();
  if (!auth) {
    const err = new Error("RAZORPAY_NOT_CONFIGURED");
    err.code = "NO_KEYS";
    throw err;
  }
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    return await fetch(`${RAZORPAY_BASE}${path}`, {
      ...options,
      headers: {
        Authorization: auth.header,
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...(options.headers || {}),
      },
      signal: ctl.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

function clip(v, n) {
  return String(v ?? "").replace(/\s+/g, " ").trim().slice(0, n);
}

export function validateCustomer(body = {}) {
  const name = clip(body.name, 100);
  if (!name) return { error: "Naam likhna zaroori hai." };

  const mobile = String(body.mobile || "").replace(/\D/g, "");
  if (!/^[6-9]\d{9}$/.test(mobile)) return { error: "Sahi 10-digit mobile number dalo." };

  const address = clip(body.address, 500);
  if (address.length < 5) return { error: "Pura delivery address likho." };

  const pincode = String(body.pincode || "").replace(/\D/g, "");
  if (!/^\d{6}$/.test(pincode)) return { error: "Sahi 6-digit pincode dalo." };

  return { name, mobile, address, pincode };
}

export function computeCart(items) {
  if (!Array.isArray(items) || items.length === 0) return { error: "Cart khali hai." };
  if (items.length > 50) return { error: "Bahut zyada items." };

  let subtotal = 0;
  const summary = [];
  for (const it of items) {
    const id = Number(it && it.id);
    const product = PRODUCT_MAP.get(id);
    if (!product) return { error: "Cart me koi galat item hai." };
    const qty = Math.max(1, Math.min(99, parseInt(it && it.qty, 10) || 1));
    const requestedWeight = clip(it && it.weight, 40);
    const variant = findVariant(product, requestedWeight);
    if (!variant) return { error: "Cart me koi galat pack size hai." };
    const price = Number(variant.price);
    if (!Number.isFinite(price) || price <= 0) return { error: "Cart me koi galat item hai." };
    subtotal += price * qty;
    summary.push({ id, qty, price, name: product.name, weight: variant.weight });
  }

  if (subtotal < 1) return { error: "Amount bahut kam hai." };
  const delivery = subtotal >= FREE_DELIVERY_ABOVE ? 0 : DELIVERY_FEE;
  return { summary, subtotal, delivery, total: subtotal + delivery };
}

export function normalizeOrderId(raw) {
  const val = String(raw || "").trim().toUpperCase();
  if (/^[A-Z0-9_-]{4,30}$/.test(val)) return val;
  return "OS" + Date.now().toString(36).toUpperCase().slice(-5) + crypto.randomBytes(1).toString("hex").toUpperCase();
}

export function cleanNotes(notes) {
  if (notes && typeof notes === "object" && !Array.isArray(notes)) return notes;
  if (Array.isArray(notes)) {
    try {
      return Object.fromEntries(notes.filter((p) => Array.isArray(p) && p.length >= 2));
    } catch {
      return {};
    }
  }
  return {};
}

// Razorpay notes me har value max 256 chars hoti hai, isliye items ko chunks me todte hain.
function splitItemTokens(tokens) {
  const chunks = [];
  let cur = "";
  for (const t of tokens) {
    if (!cur) cur = t;
    else if (cur.length + 1 + t.length <= 240) cur += "|" + t;
    else {
      chunks.push(cur);
      cur = t;
    }
  }
  if (cur) chunks.push(cur);
  return chunks;
}

export function buildNotes({ orderId, customer, payment, cart, status, paymentId, paidAt }) {
  const tokens = cart.summary.map((i) => `${i.id}x${i.qty}@${i.price}${i.weight ? `~${i.weight}` : ""}`);
  const chunks = splitItemTokens(tokens);
  const isCod = payment === "COD";
  const isPaid = status === "PAID" || Boolean(paymentId) || Boolean(paidAt);

  const notes = {
    source: "website",
    order_id: orderId,
    customer: clip(customer.name, 100),
    mobile: customer.mobile,
    address: clip(customer.address, 240),
    pincode: customer.pincode,
    payment,
    items1: chunks[0] || "",
    amounts: `${cart.subtotal}|${cart.delivery}|${cart.total}`,
    status: status || (isCod ? "CONFIRMED" : "INITIATED"),
    paid: isPaid ? "1" : "0",
  };
  if (chunks[1]) notes.items2 = chunks[1];
  if (chunks[2]) notes.items3 = chunks[2];
  if (paymentId) notes.payment_id = clip(paymentId, 64);
  if (paidAt) notes.paid_at = String(paidAt);
  return notes;
}

export async function findOrderByReceipt(receipt) {
  try {
    const res = await rzp(`/orders?receipt=${encodeURIComponent(receipt)}&count=10`);
    if (!res.ok) return null;
    const data = await res.json().catch(() => ({}));
    const list = Array.isArray(data.items) ? data.items : [];
    return list.find((o) => o && o.receipt === receipt) || list[0] || null;
  } catch {
    return null;
  }
}

function parseCompactItems(notes) {
  const compact = [notes.items1, notes.items2, notes.items3].filter(Boolean).join("|");
  if (compact) {
    const out = [];
    for (const tok of compact.split("|")) {
      const m = /^(\d+)x(\d+)@(\d+)(?:~(.+))?$/.exec(String(tok).trim());
      if (!m) continue;
      const id = Number(m[1]);
      const qty = Math.max(1, Math.min(99, Number(m[2]) || 1));
      const savedPrice = Math.max(0, Number(m[3]) || 0);
      const weight = m[4] ? clip(m[4], 40) : "";
      const p = PRODUCT_MAP.get(id);
      const fallback = p && findVariant(p, weight);
      out.push({
        id,
        name: p ? p.name : `Product #${id}`,
        hindiName: p?.hindiName || "",
        qty,
        weight,
        price: savedPrice || Number(fallback?.price || p?.price || 0),
      });
    }
    return out;
  }

  // Purane orders me notes.items me JSON summary [{ id, qty }] hota tha.
  if (notes.items) {
    try {
      const arr = JSON.parse(String(notes.items));
      if (Array.isArray(arr)) {
        return arr
          .map((it) => {
            const id = Number(it && it.id);
            const qty = Math.max(1, Math.min(99, Number(it && it.qty) || 1));
            const p = PRODUCT_MAP.get(id);
            if (!p) return null;
            return { id, name: p.name, hindiName: p.hindiName || "", qty, weight: "", price: Number(p.price) || 0 };
          })
          .filter(Boolean);
      }
    } catch {
      // ignore
    }
  }
  return [];
}

function parseAmounts(notes, items, order) {
  const orderTotal = Math.max(0, Math.round((Number(order.amount) || 0) / 100));
  let subtotal = 0;
  let delivery = 0;
  let total = orderTotal;

  if (notes.amounts) {
    const parts = String(notes.amounts).split("|").map(Number);
    if (parts.length === 3 && parts.every(Number.isFinite)) {
      [subtotal, delivery, total] = parts;
    }
  }
  if (!subtotal) subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
  if (!total) total = subtotal + delivery;
  if (!notes.amounts && total >= subtotal) delivery = Math.max(0, total - subtotal);
  return { subtotal, delivery, total };
}

export function mapRazorpayOrder(order) {
  if (!order || !order.id) return null;
  const notes = cleanNotes(order.notes);
  const receipt = String(order.receipt || "");
  const isLegacy = receipt.startsWith("rcpt_") && Boolean(notes.customer || notes.mobile || notes.items);
  const isWebsiteOrder = notes.source === "website" || /^(web_|cod_)/.test(receipt) || Boolean(notes.order_id);

  if (!isWebsiteOrder && !isLegacy) return null;

  const rawPayment = String(notes.payment || "").toUpperCase();
  const payment = ["ONLINE", "UPI", "CARD", "COD"].includes(rawPayment) ? rawPayment : "ONLINE";
  const isCod = payment === "COD";
  const isPaid =
    order.status === "paid" || notes.paid === "1" || String(notes.status || "").toUpperCase() === "PAID";

  // Online orders sirf payment confirm hone ke baad dashboard me dikhein.
  // COD orders place hote hi confirmed maane jaate hain (payment delivery par pending).
  if (!isCod && !isPaid) return null;
  if (isCod && !(notes.source === "website" || /^cod_/.test(receipt) || notes.order_id)) return null;

  const items = parseCompactItems(notes);
  const { subtotal, delivery, total } = parseAmounts(notes, items, order);
  const createdSec = Number(order.created_at) || 0;

  return {
    id: String(notes.order_id || receipt || order.id),
    gatewayOrderId: order.id,
    receipt,
    items,
    subtotal,
    delivery,
    total,
    name: String(notes.customer || "Customer"),
    mobile: String(notes.mobile || ""),
    address: String(notes.address || ""),
    pincode: String(notes.pincode || ""),
    payment,
    paymentId: notes.payment_id || null,
    paymentStatus: isCod ? "PENDING" : "PAID",
    placedAt: createdSec * 1000,
    server: true,
    gatewayStatus: String(order.status || ""),
  };
}

// ---------- Admin auth token (HMAC signed) ----------
function tokenSecret() {
  return process.env.ADMIN_TOKEN_SECRET || process.env.RAZORPAY_KEY_SECRET || "mrmrsmasala-admin-dev-secret";
}

export function createAdminToken() {
  const now = Date.now();
  const payload = Buffer.from(JSON.stringify({ role: "admin", iat: now, exp: now + TOKEN_TTL_MS })).toString(
    "base64url"
  );
  const sig = crypto.createHmac("sha256", tokenSecret()).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyAdminToken(token) {
  try {
    const [payload, sig] = String(token || "").split(".");
    if (!payload || !sig) return false;
    const expected = crypto.createHmac("sha256", tokenSecret()).update(payload).digest("base64url");
    const a = Buffer.from(sig, "utf8");
    const b = Buffer.from(expected, "utf8");
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    return data && data.role === "admin" && typeof data.exp === "number" && data.exp > Date.now();
  } catch {
    return false;
  }
}

export function requireAdmin(req, res) {
  const header = String(req.headers?.authorization || req.headers?.Authorization || "");
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!verifyAdminToken(token)) {
    send(res, 401, { ok: false, error: "Login zaroori hai. Dobara admin login karein." });
    return false;
  }
  return true;
}
