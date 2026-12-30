// Vercel Serverless Function — Razorpay order banata hai.
// POST /api/create-order
// { orderId, items: [{ id, qty }], name, mobile, address, pincode, payment }
//
// SECURITY: amount yahan SERVER par calculate hota hai (client ke bheje hue
// price par bharosa nahi karte). Key Secret sirf env var se aata hai.
// Customer/items details Razorpay order notes me save hote hain taaki owner
// dashboard (/admin) me order dikh sake.

import {
  buildNotes,
  computeCart,
  findOrderByReceipt,
  normalizeOrderId,
  razorpayAuth,
  readBody,
  rzp,
  send,
  validateCustomer,
} from "./_orders.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return send(res, 405, { error: "Method not allowed" });

  const auth = razorpayAuth();
  if (!auth) {
    console.error("[create-order] RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET missing");
    return send(res, 500, { error: "Payment gateway abhi configure nahi hai. Thodi der baad try karo." });
  }

  let body;
  try {
    body = await readBody(req);
  } catch {
    return send(res, 400, { error: "Galat request." });
  }

  const customer = validateCustomer(body);
  if (customer.error) return send(res, 400, { error: customer.error });

  const cart = computeCart(body.items);
  if (cart.error) return send(res, 400, { error: cart.error });

  const rawPayment = String(body.payment || "ONLINE").toUpperCase();
  if (rawPayment === "COD") {
    return send(res, 400, { error: "COD order ke liye /api/orders use karein." });
  }
  const payment = ["ONLINE", "UPI", "CARD"].includes(rawPayment) ? rawPayment : "ONLINE";

  const localOrderId = normalizeOrderId(body.orderId);
  const receipt = `web_${localOrderId}`;
  if (receipt.length > 40) return send(res, 400, { error: "Order ID bahut lambi hai." });

  const amountPaise = Math.round(cart.total * 100);
  if (amountPaise < 100) return send(res, 400, { error: "Amount bahut kam hai." });

  const notes = buildNotes({
    orderId: localOrderId,
    customer,
    payment,
    cart,
    status: "INITIATED",
  });

  let rpRes;
  let rpData;
  try {
    rpRes = await rzp("/orders", {
      method: "POST",
      body: JSON.stringify({
        amount: amountPaise,
        currency: "INR",
        receipt,
        notes,
      }),
    });
    rpData = await rpRes.json().catch(() => ({}));
  } catch (e) {
    console.error("[create-order] razorpay fetch failed", e && e.message);
    return send(res, 502, { error: "Payment gateway se connect nahi ho paya. Dobara try karo." });
  }

  // Same order ID ke liye retry (duplicate receipt) ho to pehla order reuse karo.
  if (!rpRes.ok || !rpData || !rpData.id) {
    const existing = await findOrderByReceipt(receipt);
    if (existing && existing.id && Number(existing.amount) === amountPaise) {
      rpData = existing;
    } else {
      console.error("[create-order] razorpay error", rpRes.status, rpData);
      return send(res, 502, { error: "Payment order nahi ban paya. Dobara try karo." });
    }
  }

  return send(res, 200, {
    keyId: auth.id,
    orderId: rpData.id,
    localOrderId,
    amount: rpData.amount,
    currency: rpData.currency || "INR",
    subtotal: cart.subtotal,
    delivery: cart.delivery,
    total: cart.total,
  });
}
