import { products as defaultProducts } from "./data";
import { apiUrl } from "./api";

// Catalog model update (categories + pack-size variants) — nayi key taaki purana
// browser-local cache naye live catalog ko override na kare.
const PKEY = "os_products_v2";
const OSTATUS_KEY = "os_order_status";
const AUTH_KEY = "os_admin_auth";
const TOKEN_KEY = "os_admin_token";

function read(key, fb) {
  try {
    const v = localStorage.getItem(key);
    return v ? JSON.parse(v) : fb;
  } catch (e) {
    return fb;
  }
}

function write(key, val) {
  localStorage.setItem(key, JSON.stringify(val));
}

// ---------- Products (default data.js, override localStorage me) ----------
export function getProducts() {
  const o = read(PKEY, null);
  return Array.isArray(o) && o.length ? o : defaultProducts;
}

export function productsCustomized() {
  return read(PKEY, null) !== null;
}

export function saveProducts(list) {
  write(PKEY, list);
}

export function resetProducts() {
  localStorage.removeItem(PKEY);
}

export function upsertProduct(p) {
  const list = getProducts().slice();
  const i = list.findIndex((x) => String(x.id) === String(p.id));
  if (i >= 0) list[i] = p;
  else list.unshift(p);
  saveProducts(list);
}

export function deleteProduct(id) {
  saveProducts(getProducts().filter((x) => String(x.id) !== String(id)));
}

export function slugify(name) {
  return String(name || "product")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "product";
}

// ---------- Order status override: { [id]: { index: 0..4 } | { cancelled: true } } ----------
export function getStatusOverride(id) {
  return read(OSTATUS_KEY, {})[id] || null;
}

export function setStatusOverride(id, ov) {
  const m = read(OSTATUS_KEY, {});
  if (!ov) delete m[id];
  else m[id] = ov;
  write(OSTATUS_KEY, m);
}

// ---------- Reviews ----------
export function getReviews() {
  let list = read("os_reviews", []);
  if (!Array.isArray(list)) return [];
  let changed = false;
  list = list.map((r, i) => {
    if (r && !r.id) {
      r = { ...r, id: "r" + (r.at || Date.now()) + "-" + i };
      changed = true;
    }
    return r;
  });
  if (changed) write("os_reviews", list);
  return list;
}

export function deleteReview(id) {
  write(
    "os_reviews",
    getReviews().filter((r) => String(r.id) !== String(id))
  );
}

// ---------- Newsletter ----------
export function getNewsletter() {
  const v = read("os_newsletter", []);
  return Array.isArray(v) ? v : [];
}

export function deleteSubscriber(email) {
  write(
    "os_newsletter",
    getNewsletter().filter((e) => e !== email)
  );
}

// ---------- Contact messages ----------
export function getMessages() {
  const v = read("os_contact_msgs", []);
  return Array.isArray(v) ? v : [];
}

export function deleteMessage(at) {
  write(
    "os_contact_msgs",
    getMessages().filter((m) => m.at !== at)
  );
}

// ---------- Customers (signup users + order wale) ----------
export function getCustomers(ordersOverride) {
  const users = read("os_users", []);
  const orders = Array.isArray(ordersOverride) ? ordersOverride : read("os_orders", []);
  const map = {};
  (Array.isArray(users) ? users : []).forEach((u) => {
    if (!u || !u.mobile) return;
    map[u.mobile] = { name: u.name || "Customer", mobile: u.mobile, source: "signup", orders: 0, spent: 0 };
  });
  (Array.isArray(orders) ? orders : []).forEach((o) => {
    const m = String((o && o.mobile) || "");
    if (!m) return;
    if (!map[m]) map[m] = { name: (o && o.name) || "Customer", mobile: m, source: "order", orders: 0, spent: 0 };
    map[m].orders += 1;
    map[m].spent += Number((o && o.total) || 0);
  });
  return Object.values(map).sort((a, b) => b.spent - a.spent);
}

export function deleteCustomer(mobile) {
  write(
    "os_users",
    read("os_users", []).filter((u) => u.mobile !== mobile)
  );
}

// ---------- Admin session (server-verified, token in sessionStorage) ----------
export function getAdminToken() {
  try {
    return sessionStorage.getItem(TOKEN_KEY) || "";
  } catch (e) {
    return "";
  }
}

export function adminAuthed() {
  try {
    return sessionStorage.getItem(AUTH_KEY) === "1" && Boolean(sessionStorage.getItem(TOKEN_KEY));
  } catch (e) {
    return false;
  }
}

export function setAdminAuthed(v) {
  try {
    if (v) sessionStorage.setItem(AUTH_KEY, "1");
    else {
      sessionStorage.removeItem(AUTH_KEY);
      sessionStorage.removeItem(TOKEN_KEY);
    }
  } catch (e) {}
}

// Server-side PIN check. Token sessionStorage me rehta hai (browser band hote hi logout).
export async function adminLogin(pin) {
  try {
    const res = await fetch(apiUrl("/api/admin-login"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pin: String(pin || "") }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.token) {
      try {
        sessionStorage.setItem(TOKEN_KEY, data.token);
        sessionStorage.setItem(AUTH_KEY, "1");
      } catch (e) {}
      return { ok: true };
    }
    return { ok: false, error: data.error || "Galat PIN / Access Code hai — dobara try karo." };
  } catch (e) {
    return { ok: false, error: "Server se connect nahi ho paya. Internet check karke dobara try karo." };
  }
}

// Dashboard ke liye server orders (Razorpay Orders se, admin token ke saath).
export async function fetchServerOrders() {
  const token = getAdminToken();
  if (!token) return { ok: false, unauthorized: true, error: "Login zaroori hai." };
  try {
    const res = await fetch(apiUrl("/api/orders"), {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 401) {
      setAdminAuthed(false);
      return { ok: false, unauthorized: true, error: data.error || "Session expire ho gaya. Dobara login karein." };
    }
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error || "Server orders load nahi ho paye." };
    }
    return { ok: true, orders: Array.isArray(data.orders) ? data.orders : [] };
  } catch (e) {
    return { ok: false, error: "Server se connect nahi ho paya. Internet check karke dobara try karein." };
  }
}

// ---------- Dashboard stats ----------
export function getStats(ordersOverride) {
  const raw = Array.isArray(ordersOverride) ? ordersOverride : read("os_orders", []);
  const list = Array.isArray(raw) ? raw.slice().sort((a, b) => (b.placedAt || 0) - (a.placedAt || 0)) : [];
  const revenue = list.reduce((s, o) => s + (Number((o && o.total) || 0) || 0), 0);
  const products = getProducts();
  const now = Date.now();
  const day = 864e5;
  const last7 = [6, 5, 4, 3, 2, 1, 0].map((d) => {
    const s = new Date(now - d * day);
    s.setHours(0, 0, 0, 0);
    const e = s.getTime() + day;
    const rev = list
      .filter((o) => o && o.placedAt >= s.getTime() && o.placedAt < e)
      .reduce((x, o) => x + (Number(o.total) || 0), 0);
    return { label: s.toLocaleDateString("en-IN", { weekday: "narrow" }), rev };
  });
  return {
    orders: list.length,
    revenue,
    avgOrder: list.length ? Math.round(revenue / list.length) : 0,
    products: products.length,
    outOfStock: products.filter((p) => !p.inStock).length,
    customers: getCustomers(list).length,
    reviews: getReviews().length,
    subs: getNewsletter().length,
    msgs: getMessages().length,
    last7,
    recent: list.slice(0, 5),
  };
}

export function exportAll() {
  const data = {
    exportedAt: new Date().toISOString(),
    products: getProducts(),
    orders: read("os_orders", []),
    users: read("os_users", []),
    reviews: getReviews(),
    newsletter: getNewsletter(),
    messages: getMessages(),
    statusOverrides: read(OSTATUS_KEY, {}),
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "organicswaad-backup-" + new Date().toISOString().slice(0, 10) + ".json";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
