// POST /api/admin-login  { pin }
// Admin dashboard ke liye server-side credential check + signed session token.
//
// - Agar Vercel env me ADMIN_PIN set hai to wahi use hota hai (recommended).
// - Warna ek built-in high-entropy Admin Access Code ka sirf scrypt HASH is
//   file me hai (code khud repo/frontend me nahi hai). Code owner ko alag se
//   diya gaya hai; login page par kabhi show nahi hota.

import crypto from "node:crypto";
import { createAdminToken, readBody, send } from "./_orders.js";

// Built-in access code ka salted scrypt hash (code plaintext me store nahi).
const ACCESS_SALT = Buffer.from("01eb9d50e6a3bd5fbdfe4bfff3d6080c", "hex");
const ACCESS_HASH = Buffer.from(
  "f3931d1f33691946eeb45e0abd7ea48945fa5d5827646028decd2c6fd7a50941672e3d4a0d0997f3148dadf1127f083a98bd42b2e986d8cec124db464359230b",
  "hex"
);

function safeEqual(a, b) {
  const ha = crypto.createHash("sha256").update(String(a)).digest();
  const hb = crypto.createHash("sha256").update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

function checkCredential(input) {
  const envPin = String(process.env.ADMIN_PIN || "").trim();
  if (envPin) return safeEqual(String(input).trim(), envPin);

  const normalized = String(input).trim().toUpperCase();
  let derived;
  try {
    derived = crypto.scryptSync(normalized.normalize("NFKC"), ACCESS_SALT, 64, { N: 16384, r: 8, p: 1 });
  } catch {
    return false;
  }
  if (derived.length !== ACCESS_HASH.length) return false;
  return crypto.timingSafeEqual(derived, ACCESS_HASH);
}

// Simple in-memory rate limit (per warm lambda instance) — brute force slow karne ke liye.
const attempts = new Map();
const WINDOW_MS = 10 * 60 * 1000;
const MAX_FAILS = 8;

function getIp(req) {
  const fwd = req.headers?.["x-forwarded-for"];
  return String((Array.isArray(fwd) ? fwd[0] : fwd) || req.socket?.remoteAddress || "unknown").split(",")[0].trim();
}

function blocked(ip) {
  const rec = attempts.get(ip);
  if (!rec) return false;
  if (Date.now() - rec.start > WINDOW_MS) {
    attempts.delete(ip);
    return false;
  }
  return rec.fails >= MAX_FAILS;
}

function recordFail(ip) {
  const now = Date.now();
  const rec = attempts.get(ip);
  if (!rec || now - rec.start > WINDOW_MS) attempts.set(ip, { start: now, fails: 1 });
  else rec.fails += 1;
}

export default async function handler(req, res) {
  if (req.method !== "POST") return send(res, 405, { ok: false, error: "Method not allowed" });

  const ip = getIp(req);
  if (blocked(ip)) {
    return send(res, 429, { ok: false, error: "Bahut zyada galat koshish. 10 minute baad try karein." });
  }

  let body;
  try {
    body = await readBody(req);
  } catch {
    return send(res, 400, { ok: false, error: "Galat request." });
  }

  const pin = String(body.pin || "").trim();
  if (!pin || pin.length > 128) return send(res, 400, { ok: false, error: "Admin PIN / Access Code daalein." });

  if (!checkCredential(pin)) {
    recordFail(ip);
    return send(res, 401, { ok: false, error: "Galat Admin PIN / Access Code — dobara try karo." });
  }

  attempts.delete(ip);
  return send(res, 200, { ok: true, token: createAdminToken(), expiresIn: 12 * 60 * 60 });
}
