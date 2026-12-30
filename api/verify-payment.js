// Vercel Serverless Function — Razorpay payment signature verify karta hai.
// POST /api/verify-payment  { razorpay_order_id, razorpay_payment_id, razorpay_signature }
//
// Signature = HMAC_SHA256(order_id + "|" + payment_id, KEY_SECRET)
// Ye check karne ke liye zaruri hai ki payment sach me hua hai (bogus nahi).
// Signature ke baad Razorpay se payment status bhi confirm karte hain aur
// authorized payment ko capture karne ki koshish karte hain.

import crypto from "node:crypto";

const RAZORPAY_BASE = String(process.env.RAZORPAY_API_BASE || "https://api.razorpay.com/v1").replace(/\/+$/, "");

function send(res, status, body) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(body));
}

async function readBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const raw = Buffer.concat(chunks).toString("utf8");
  return raw ? JSON.parse(raw) : {};
}

async function fetchWithTimeout(url, options = {}, ms = 8000) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), ms);
  try {
    return await fetch(url, { ...options, signal: ctl.signal });
  } finally {
    clearTimeout(timer);
  }
}

export default async function handler(req, res) {
  if (req.method !== "POST") return send(res, 405, { error: "Method not allowed" });

  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keySecret) {
    console.error("[verify-payment] RAZORPAY_KEY_SECRET missing");
    return send(res, 500, { error: "Payment gateway abhi configure nahi hai." });
  }

  let body;
  try {
    body = await readBody(req);
  } catch {
    return send(res, 400, { ok: false, error: "Galat request." });
  }

  const orderId = String(body.razorpay_order_id || "");
  const paymentId = String(body.razorpay_payment_id || "");
  const signature = String(body.razorpay_signature || "");

  if (!orderId || !paymentId || !signature) {
    return send(res, 400, { ok: false, error: "Payment details adhuri hain." });
  }

  const expected = crypto
    .createHmac("sha256", keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");

  let valid = false;
  try {
    const a = Buffer.from(expected, "utf8");
    const b = Buffer.from(signature, "utf8");
    valid = a.length === b.length && crypto.timingSafeEqual(a, b);
  } catch {
    valid = false;
  }

  if (!valid) {
    console.error("[verify-payment] signature mismatch", { orderId, paymentId });
    return send(res, 400, { ok: false, error: "Payment verify nahi ho paya." });
  }

  // Signature sahi hai. Ab Razorpay se confirm karo ki payment sach me
  // isi order ka hai aur complete/captured hua hai.
  let paymentStatus = "verified";
  if (keyId) {
    const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
    try {
      const payRes = await fetchWithTimeout(
        `${RAZORPAY_BASE}/payments/${encodeURIComponent(paymentId)}`,
        { headers: { Authorization: `Basic ${auth}` } }
      );

      if (payRes.ok) {
        const payment = await payRes.json();

        if (payment && payment.order_id && payment.order_id !== orderId) {
          console.error("[verify-payment] order mismatch", {
            orderId,
            paymentId,
            actual: payment.order_id,
          });
          return send(res, 400, {
            ok: false,
            error: "Payment is order se match nahi hua. WhatsApp par contact karo.",
          });
        }

        if (payment && (payment.status === "failed" || payment.status === "refunded")) {
          return send(res, 400, {
            ok: false,
            error: "Payment complete nahi hua. Dobara try karo.",
          });
        }

        paymentStatus = (payment && payment.status) || paymentStatus;

        // Agar account me manual capture on hai to payment "authorized" reh jati hai.
        // Usse turant capture kar lo taaki paisa merchant account me aa jaye.
        if (payment && payment.status === "authorized" && payment.amount) {
          try {
            const capRes = await fetchWithTimeout(
              `${RAZORPAY_BASE}/payments/${encodeURIComponent(paymentId)}/capture`,
              {
                method: "POST",
                headers: {
                  Authorization: `Basic ${auth}`,
                  "Content-Type": "application/json",
                },
                body: JSON.stringify({
                  amount: payment.amount,
                  currency: payment.currency || "INR",
                }),
              }
            );
            const capData = await capRes.json().catch(() => ({}));
            if (capRes.ok) paymentStatus = capData.status || "captured";
            else console.error("[verify-payment] capture failed", capData);
          } catch (e) {
            console.error("[verify-payment] capture error", e && e.message);
          }
        }
      } else if (payRes.status === 400 || payRes.status === 404) {
        console.error("[verify-payment] payment not found", payRes.status);
        return send(res, 400, {
          ok: false,
          error: "Payment Razorpay par nahi mila. WhatsApp par contact karo.",
        });
      } else {
        console.error("[verify-payment] status fetch failed", payRes.status);
      }
    } catch (e) {
      // Network/timeout par signature verification already valid hai — order mat roko.
      console.error("[verify-payment] status check error", e && e.message);
    }

    // Best-effort: Razorpay order notes me PAID mark karo taaki admin dashboard
    // (aur notes padhne wala koi bhi view) is order ko confirmed dikhaye.
    try {
      const orderRes = await fetchWithTimeout(
        `${RAZORPAY_BASE}/orders/${encodeURIComponent(orderId)}`,
        { headers: { Authorization: `Basic ${auth}` } }
      );
      if (orderRes.ok) {
        const orderData = await orderRes.json().catch(() => ({}));
        const rawNotes = orderData && orderData.notes;
        const existingNotes = rawNotes && typeof rawNotes === "object" && !Array.isArray(rawNotes) ? rawNotes : {};
        const mergedNotes = {
          ...existingNotes,
          status: "PAID",
          paid: "1",
          payment_id: paymentId,
          paid_at: String(Math.floor(Date.now() / 1000)),
        };
        const patchRes = await fetchWithTimeout(
          `${RAZORPAY_BASE}/orders/${encodeURIComponent(orderId)}`,
          {
            method: "PATCH",
            headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/json" },
            body: JSON.stringify({ notes: mergedNotes }),
          }
        );
        if (!patchRes.ok) {
          const patchData = await patchRes.json().catch(() => ({}));
          console.error("[verify-payment] order notes update failed", patchRes.status, patchData);
        }
      }
    } catch (e) {
      console.error("[verify-payment] order notes update error", e && e.message);
    }
  }

  return send(res, 200, { ok: true, paymentId, orderId, status: paymentStatus });
}
