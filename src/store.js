import { apiUrl } from "./api";

// Browser-local storage for accounts + orders (customer ke device par).
// COD orders server par bhi record hote hain taaki owner dashboard me dikhein;
// online orders Razorpay Orders (notes) me save hote hain.

const USERS_KEY = "os_users";
const SESSION_KEY = "os_session";
const ORDERS_KEY = "os_orders";

function read(key, fallback) {
  try {
    const v = localStorage.getItem(key);
    return v ? JSON.parse(v) : fallback;
  } catch {
    return fallback;
  }
}

function write(key, val) {
  localStorage.setItem(key, JSON.stringify(val));
}

// Password kabhi plain text me mat rako — SHA-256 hash banake store karo.
async function hashPassword(password, salt) {
  const data = new TextEncoder().encode(`${salt}:${password}`);
  const buf = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

// ---------- Auth ----------
export async function signupUser({ name, mobile, password }) {
  const cleanMobile = String(mobile || "").trim();
  if (!/^[6-9]\d{9}$/.test(cleanMobile)) {
    return { error: "Sahi 10-digit mobile number dalo." };
  }
  if (!name || !name.trim()) return { error: "Apna naam likho." };
  if (!password || password.length < 4) return { error: "Password kam se kam 4 characters ka rakho." };
  const users = read(USERS_KEY, []);
  if (users.find((u) => u.mobile === cleanMobile)) {
    return { error: "Is number se account pehle se hai. Sign in karo." };
  }
  const passwordHash = await hashPassword(password, cleanMobile);
  const user = { name: name.trim(), mobile: cleanMobile, passwordHash };
  users.push(user);
  write(USERS_KEY, users);
  write(SESSION_KEY, { mobile: cleanMobile });
  return { user: { name: user.name, mobile: user.mobile } };
}

export async function loginUser({ mobile, password }) {
  const cleanMobile = String(mobile || "").trim();
  const users = read(USERS_KEY, []);
  const u = users.find((x) => x.mobile === cleanMobile);
  if (!u) return { error: "Account nahi mila. Pehle sign up karo." };
  if (u.passwordHash) {
    const inputHash = await hashPassword(password, cleanMobile);
    if (inputHash !== u.passwordHash) return { error: "Password galat hai." };
  } else if (u.password !== password) {
    return { error: "Password galat hai." };
  } else {
    u.passwordHash = await hashPassword(password, cleanMobile);
    delete u.password;
    write(USERS_KEY, users);
  }
  write(SESSION_KEY, { mobile: u.mobile });
  return { user: { name: u.name, mobile: u.mobile } };
}

export function currentUser() {
  const s = read(SESSION_KEY, null);
  if (!s) return null;
  if (s.provider === "google") {
    return { name: s.name, mobile: s.mobile || "", email: s.email || "", provider: "google" };
  }
  const users = read(USERS_KEY, []);
  const u = users.find((x) => x.mobile === s.mobile);
  return u ? { name: u.name, mobile: u.mobile } : null;
}

// Google sign-in ka session (Firebase user ko local session se jodna)
export function saveGoogleSession({ name, mobile, email }) {
  write(SESSION_KEY, { provider: "google", name, mobile: mobile || "", email: email || "" });
}

export function logoutUser() {
  localStorage.removeItem(SESSION_KEY);
}

// ---------- Orders ----------
export function newOrderId() {
  const t = Date.now().toString(36).toUpperCase().slice(-5);
  const r = Math.floor(Math.random() * 1296)
    .toString(36)
    .toUpperCase()
    .padStart(2, "0");
  return `OS${t}${r}`;
}

export function createOrder({
  id,
  items,
  total,
  name,
  mobile,
  address,
  pincode,
  payment,
  paymentId,
  paymentStatus,
  razorpayOrderId,
  serverSynced,
}) {
  const orders = read(ORDERS_KEY, []);
  const orderId = id || newOrderId();
  const order = {
    id: orderId,
    items: items.map((i) => ({
      id: i.id,
      name: i.name,
      hindiName: i.hindiName,
      qty: i.qty,
      weight: i.weight || "",
      price: i.price,
    })),
    total,
    name: name.trim(),
    mobile: String(mobile).trim(),
    address: address.trim(),
    pincode: String(pincode).trim(),
    payment,
    paymentId: paymentId || null,
    razorpayOrderId: razorpayOrderId || null,
    paymentStatus: paymentStatus || (payment === "COD" ? "PENDING" : paymentId ? "PAID" : "PENDING"),
    // COD orders dashboard ke liye server par sync hote hain (agar pehli baar fail ho to dobara try hota hai).
    serverSynced: typeof serverSynced === "boolean" ? serverSynced : payment !== "COD",
    placedAt: Date.now(),
  };
  orders.unshift(order);
  write(ORDERS_KEY, orders);
  return order;
}

function markOrderSynced(id) {
  const orders = read(ORDERS_KEY, []);
  const idx = orders.findIndex((o) => o && o.id === id);
  if (idx < 0) return;
  orders[idx] = { ...orders[idx], serverSynced: true };
  write(ORDERS_KEY, orders);
}

// COD order ko server / dashboard par record karta hai. Best-effort: fail ho to
// customer ka local order phir bhi rehta hai, aur next visit par dubara try hota hai.
export async function syncOrderToServer(order) {
  if (!order || order.payment !== "COD") return { ok: false, skipped: true };
  const rawItems = Array.isArray(order.items) ? order.items : [];
  const items = rawItems
    .filter((i) => i && i.id != null)
    .map((i) => ({ id: i.id, qty: i.qty, weight: i.weight || "" }));
  if (!items.length) return { ok: false, error: "Order items adhure hain." };

  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 8000);
  try {
    const res = await fetch(apiUrl("/api/orders"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderId: order.id,
        items,
        name: order.name,
        mobile: order.mobile,
        address: order.address,
        pincode: order.pincode,
        payment: "COD",
      }),
      signal: ctl.signal,
      keepalive: true,
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.ok) {
      markOrderSynced(order.id);
      return { ok: true, gatewayOrderId: data.gatewayOrderId };
    }
    return { ok: false, error: data.error || "Order server par save nahi hua." };
  } catch (e) {
    return { ok: false, error: e && e.name === "AbortError" ? "Timeout" : "Network error" };
  } finally {
    clearTimeout(timer);
  }
}

// Agar COD order pehli baar server par save nahi hua tha, to app khulte hi retry karo.
export async function flushPendingCodOrders() {
  const orders = read(ORDERS_KEY, []);
  if (!Array.isArray(orders)) return;
  const pending = orders.filter((o) => o && o.payment === "COD" && o.serverSynced === false);
  for (const o of pending) {
    await syncOrderToServer(o);
  }
}

export function getOrder(id) {
  const orders = read(ORDERS_KEY, []);
  return orders.find((o) => o.id.toUpperCase() === String(id || "").trim().toUpperCase()) || null;
}

// Order ke payment mode ko friendly label me badalta hai.
export function paymentLabel(payment) {
  if (payment === "COD") return "Cash on Delivery";
  if (payment === "UPI") return "UPI (Razorpay)";
  if (payment === "CARD") return "Card — Visa / Mastercard / RuPay (Razorpay)";
  if (payment === "ONLINE") return "Razorpay — UPI / Card / Netbanking";
  return payment || "—";
}

// Order me payment hua ya pending — owner/customer dono ko clear dikhe.
export function paymentStatusLabel(order) {
  if (!order) return "";
  if (order.payment === "COD") return "Payment Pending (COD)";
  return order.paymentId || order.paymentStatus === "PAID" ? "Payment Paid" : "Payment Pending";
}

// Order ko WhatsApp bot server par bhejo (owner ko notification chalega).
// Fire-and-forget: agar bot down hai ya URL set nahi hai, checkout fail nahi hoga.
export async function forwardOrder(order) {
  const base =
    import.meta.env.VITE_BOT_API_URL ||
    (import.meta.env.DEV ? "http://localhost:3001" : "");
  if (!base) return { skipped: true };
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 8000);
  try {
    const res = await fetch(`${base.replace(/\/+$/, "")}/api/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: order.id,
        items: order.items,
        total: order.total,
        name: order.name,
        mobile: order.mobile,
        address: order.address,
        pincode: order.pincode,
        payment: order.payment,
        paymentId: order.paymentId,
        paymentStatus: order.paymentStatus,
      }),
      signal: ctl.signal,
    });
    return { ok: res.ok, status: res.status };
  } catch {
    return { ok: false };
  } finally {
    clearTimeout(timer);
  }
}

export function myOrders(mobile) {
  const orders = read(ORDERS_KEY, []);
  return orders.filter((o) => o.mobile === mobile);
}

const STAGES = ["Order Placed", "Packed", "Shipped", "Out for Delivery", "Delivered"];

export function orderStatus(order) {
  // Admin ne manual status lagaya ho to wahi dikhao
  try {
    const ov = JSON.parse(localStorage.getItem("os_order_status") || "{}")[order.id];
    if (ov && ov.cancelled) return { stage: "Cancelled", index: -1, stages: STAGES, cancelled: true };
    if (ov && typeof ov.index === "number") {
      const i = Math.max(0, Math.min(STAGES.length - 1, ov.index));
      return { stage: STAGES[i], index: i, stages: STAGES, manual: true };
    }
  } catch (e) {}
  const hrs = (Date.now() - order.placedAt) / 36e5;
  let index = 0;
  if (hrs >= 120) index = 4;
  else if (hrs >= 72) index = 3;
  else if (hrs >= 24) index = 2;
  else if (hrs >= 2) index = 1;
  return { stage: STAGES[index], index, stages: STAGES };
}

export function formatDate(ts) {
  return new Date(ts).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}
