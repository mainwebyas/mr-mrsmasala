// /api/orders
// GET  — admin dashboard ke liye confirmed orders (Razorpay Orders se, token zaroori).
// POST — website COD order ko Razorpay Orders me record karta hai (dashboard me dikhne ke liye).

import {
  buildNotes,
  computeCart,
  findOrderByReceipt,
  mapRazorpayOrder,
  normalizeOrderId,
  razorpayAuth,
  readBody,
  requireAdmin,
  rzp,
  send,
  validateCustomer,
} from "./_orders.js";

// Public COD endpoint ke liye basic in-memory rate limit (per warm instance).
const codHits = new Map();
const COD_WINDOW_MS = 10 * 60 * 1000;
const COD_MAX = 20;

function getIp(req) {
  const fwd = req.headers?.["x-forwarded-for"];
  return String((Array.isArray(fwd) ? fwd[0] : fwd) || req.socket?.remoteAddress || "unknown").split(",")[0].trim();
}

function codRateLimited(ip) {
  const now = Date.now();
  const rec = codHits.get(ip);
  if (!rec || now - rec.start > COD_WINDOW_MS) {
    codHits.set(ip, { start: now, count: 1 });
    return false;
  }
  rec.count += 1;
  return rec.count > COD_MAX;
}

async function listOrders(req, res) {
  if (!requireAdmin(req, res)) return;
  if (!razorpayAuth()) {
    console.error("[orders] RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET missing");
    return send(res, 500, { ok: false, error: "Orders service abhi configure nahi hai." });
  }

  const all = [];
  try {
    for (let page = 0; page < 5; page++) {
      const r = await rzp(`/orders?count=100&skip=${page * 100}`);
      const data = await r.json().catch(() => ({}));
      if (!r.ok) {
        console.error("[orders] razorpay list failed", r.status, data);
        return send(res, 502, { ok: false, error: "Razorpay se orders load nahi ho paye. Dobara try karein." });
      }
      const items = Array.isArray(data.items) ? data.items : [];
      all.push(...items);
      if (items.length < 100) break;
    }
  } catch (e) {
    console.error("[orders] razorpay list error", e && e.message);
    return send(res, 502, { ok: false, error: "Razorpay se connect nahi ho paya. Dobara try karein." });
  }

  const orders = all
    .map(mapRazorpayOrder)
    .filter(Boolean)
    .sort((a, b) => (b.placedAt || 0) - (a.placedAt || 0));

  return send(res, 200, { ok: true, orders, fetchedAt: Date.now() });
}

async function recordCodOrder(req, res) {
  if (codRateLimited(getIp(req))) {
    return send(res, 429, { ok: false, error: "Bahut zyada requests. Thodi der baad try karein." });
  }

  let body;
  try {
    body = await readBody(req);
  } catch {
    return send(res, 400, { ok: false, error: "Galat request." });
  }

  if (String(body.payment || "COD").toUpperCase() !== "COD") {
    return send(res, 400, { ok: false, error: "Sirf COD order yahan record hota hai." });
  }

  const customer = validateCustomer(body);
  if (customer.error) return send(res, 400, { ok: false, error: customer.error });

  const cart = computeCart(body.items);
  if (cart.error) return send(res, 400, { ok: false, error: cart.error });

  const orderId = normalizeOrderId(body.orderId);
  const receipt = `cod_${orderId}`;
  if (receipt.length > 40) return send(res, 400, { ok: false, error: "Order ID bahut lambi hai." });

  if (!razorpayAuth()) {
    console.error("[orders] RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET missing");
    return send(res, 500, { ok: false, error: "Order service abhi configure nahi hai." });
  }

  const notes = buildNotes({
    orderId,
    customer,
    payment: "COD",
    cart,
    status: "CONFIRMED",
  });
  const payload = JSON.stringify({
    amount: cart.total * 100,
    currency: "INR",
    receipt,
    notes,
  });

  let rpData = null;
  try {
    const rp = await rzp("/orders", { method: "POST", body: payload });
    rpData = await rp.json().catch(() => ({}));
    if (!rp.ok || !rpData || !rpData.id) {
      // Duplicate receipt (retry) ho to pehla order hi wapas do.
      const existing = await findOrderByReceipt(receipt);
      if (existing && existing.id) {
        return send(res, 200, {
          ok: true,
          orderId,
          gatewayOrderId: existing.id,
          total: cart.total,
          duplicate: true,
        });
      }
      console.error("[orders] cod create failed", rp.status, rpData);
      return send(res, 502, { ok: false, error: "Order save nahi ho paya. Dobara try karein." });
    }
  } catch (e) {
    console.error("[orders] cod create error", e && e.message);
    return send(res, 502, { ok: false, error: "Order service se connect nahi ho paya. Dobara try karein." });
  }

  return send(res, 201, {
    ok: true,
    orderId,
    gatewayOrderId: rpData.id,
    total: cart.total,
  });
}

export default async function handler(req, res) {
  if (req.method === "GET") return listOrders(req, res);
  if (req.method === "POST") return recordCodOrder(req, res);
  return send(res, 405, { ok: false, error: "Method not allowed" });
}
