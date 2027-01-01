import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  adminAuthed,
  setAdminAuthed,
  adminLogin,
  fetchServerOrders,
  getStats,
  getStatusOverride,
  setStatusOverride,
} from "../adminStore";
import { orderStatus, formatDate, paymentLabel, paymentStatusLabel } from "../store";
import { Stat, SectionTitle, Empty, Btn } from "./admin-ui";
import { ProductsTab, CustomersTab, ReviewsTab, NewsletterTab, MessagesTab, SettingsTab } from "./AdminSections";

const STAGES = ["Order Placed", "Packed", "Shipped", "Out for Delivery", "Delivered"];

const TABS = [
  { id: "dashboard", label: "Dashboard" },
  { id: "orders", label: "Orders" },
  { id: "products", label: "Products" },
  { id: "customers", label: "Customers" },
  { id: "reviews", label: "Reviews" },
  { id: "newsletter", label: "Newsletter" },
  { id: "messages", label: "Messages" },
  { id: "settings", label: "Settings" },
];

function loadLocalOrders() {
  try {
    const list = JSON.parse(localStorage.getItem("os_orders") || "[]");
    return Array.isArray(list) ? list : [];
  } catch (e) {
    return [];
  }
}

function mergeOrders(serverOrders, localOrders) {
  const seen = new Set();
  const out = [];
  for (const o of [...(serverOrders || []), ...(localOrders || [])]) {
    if (!o || !o.id) continue;
    const id = String(o.id);
    if (seen.has(id)) continue;
    seen.add(id);
    out.push(o);
  }
  return out.sort((a, b) => (Number(b.placedAt) || 0) - (Number(a.placedAt) || 0));
}

function formatDateTime(ts) {
  if (!ts) return "—";
  try {
    return new Date(ts).toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch (e) {
    return formatDate(ts);
  }
}

function itemsSummary(order) {
  const items = Array.isArray(order.items) ? order.items : [];
  if (!items.length) return "Items ka detail nahi hai";
  return items
    .map((it) => `${it.name || "Item"}${it.weight ? ` (${it.weight})` : ""} × ${it.qty || 1}`)
    .join(", ");
}

function useAllOrders(refreshKey, onUnauthorized) {
  const [state, setState] = useState({
    orders: [],
    loading: true,
    error: "",
    serverCount: 0,
    localCount: 0,
  });

  useEffect(() => {
    let alive = true;
    setState((s) => ({ ...s, loading: true, error: "" }));
    (async () => {
      const local = loadLocalOrders();
      const r = await fetchServerOrders();
      if (!alive) return;
      if (r.unauthorized) {
        onUnauthorized();
        return;
      }
      if (!r.ok) {
        setState({
          orders: mergeOrders([], local),
          loading: false,
          error: r.error || "Server orders load nahi hue.",
          serverCount: 0,
          localCount: local.length,
        });
        return;
      }
      setState({
        orders: mergeOrders(r.orders, local),
        loading: false,
        error: "",
        serverCount: r.orders.length,
        localCount: local.length,
      });
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshKey]);

  return state;
}

function LoginGate({ onDone }) {
  const [pin, setPin] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      const r = await adminLogin(pin);
      if (r.ok) {
        onDone();
      } else {
        setErr(r.error || "Galat PIN hai — dobara try karo.");
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="min-h-screen bg-gray-50 flex items-center justify-center px-4 pt-[120px] pb-16">
      <form onSubmit={submit} className="w-full max-w-sm bg-white rounded-2xl border border-gray-100 p-8">
        <div className="w-12 h-12 bg-[#16a34a] text-white rounded-2xl flex items-center justify-center text-xl font-bold mb-4">
          OS
        </div>
        <h1 className="text-xl font-bold text-[#1a1a1a]">Admin Panel</h1>
        <p className="text-xs text-gray-500 mt-1 mb-5">Sirf store owner ke liye. Orders dekhne ke liye PIN dalo.</p>
        <input
          value={pin}
          onChange={(e) => setPin(e.target.value.slice(0, 128))}
          placeholder="Admin PIN / Access Code"
          type="password"
          autoComplete="current-password"
          autoCapitalize="characters"
          spellCheck={false}
          className="w-full h-12 px-4 border border-gray-200 rounded-xl text-sm text-center font-bold outline-none focus:border-[#16a34a] focus:ring-2 focus:ring-green-100 mb-3"
        />
        {err && <p className="text-xs text-red-600 bg-red-50 rounded-lg px-3 py-2 mb-3">{err}</p>}
        <button
          type="submit"
          disabled={busy || !pin}
          className="w-full py-3 bg-[#16a34a] hover:bg-[#15803d] text-white rounded-xl text-sm font-bold transition-colors disabled:opacity-60"
        >
          {busy ? "Check ho raha hai..." : "Login"}
        </button>
        <p className="text-[11px] text-gray-400 mt-4 text-center leading-relaxed">
          Apna <b>Admin Access Code</b> daalein (ya Vercel me set kiya hua <b>ADMIN_PIN</b>). Code kisi ke saath share na
          karein.
        </p>
        <Link to="/" className="block text-center text-xs text-[#16a34a] font-semibold hover:underline mt-3">
          ← Wapas site par
        </Link>
      </form>
    </section>
  );
}

function Dashboard({ refreshKey, onUnauthorized }) {
  const { orders, loading, error, serverCount } = useAllOrders(refreshKey, onUnauthorized);
  const s = getStats(orders);
  const max = Math.max(1, ...s.last7.map((d) => d.rev));
  return (
    <div className="space-y-5">
      <SectionTitle
        title="Dashboard"
        sub={`Store ka poora hisaab — ${serverCount} server orders + is browser ke orders.`}
      />
      {error && (
        <div className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 leading-relaxed">
          Server orders load nahi ho paye: {error} — filhal sirf is browser ke orders dikh rahe hain.
        </div>
      )}
      {loading && (
        <div className="text-xs text-gray-500 bg-white border border-gray-100 rounded-xl px-4 py-3">
          Orders load ho rahe hain...
        </div>
      )}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Stat label="Total Revenue" value={`₹${s.revenue.toLocaleString("en-IN")}`} sub={`${s.orders} orders`} />
        <Stat label="Orders" value={s.orders} sub={`Avg ₹${s.avgOrder}`} />
        <Stat label="Products" value={s.products} sub={s.outOfStock ? `${s.outOfStock} out of stock` : "Sab in stock"} />
        <Stat label="Customers" value={s.customers} sub="Signup + order wale" />
        <Stat label="Reviews" value={s.reviews} sub="Customers ne likhe" />
        <Stat label="Newsletter" value={s.subs} sub="Subscribers" />
        <Stat label="Messages" value={s.msgs} sub="Contact form se" />
        <Stat label="Out of Stock" value={s.outOfStock} sub="Products" />
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 p-5">
        <h3 className="font-bold text-[#1a1a1a] text-sm mb-4">Last 7 Days Revenue</h3>
        {s.revenue === 0 ? (
          <p className="text-xs text-gray-400">Abhi koi order nahi hai — pehla order aate hi graph banega.</p>
        ) : (
          <div className="flex items-end gap-2 h-32">
            {s.last7.map((d, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-1">
                <span className="text-[10px] text-gray-500 font-semibold">{d.rev > 0 ? `₹${d.rev}` : ""}</span>
                <div
                  className="w-full bg-[#16a34a] rounded-t-md min-h-[4px]"
                  style={{ height: `${Math.max(4, (d.rev / max) * 90)}px` }}
                  title={`₹${d.rev}`}
                />
                <span className="text-[10px] text-gray-400">{d.label}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 p-5">
        <h3 className="font-bold text-[#1a1a1a] text-sm mb-3">Recent Orders</h3>
        {s.recent.length === 0 ? (
          <p className="text-xs text-gray-400">Koi order nahi hai.</p>
        ) : (
          <div className="space-y-2">
            {s.recent.map((o) => {
              const st = orderStatus(o);
              return (
                <div key={o.id} className="flex items-start justify-between gap-3 border border-gray-100 rounded-xl px-4 py-2.5 text-sm">
                  <span className="min-w-0">
                    <span className="font-bold text-[#1a1a1a]">{o.id}</span>
                    <span className="block text-xs text-gray-500">
                      {o.name} · ₹{o.total} · {paymentStatusLabel(o)}
                    </span>
                    <span className="block text-xs text-gray-500 mt-0.5 break-words">{itemsSummary(o)}</span>
                  </span>
                  <span className="text-[11px] font-bold text-[#16a34a] bg-green-100 px-3 py-1 rounded-full whitespace-nowrap">
                    {st.stage}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function OrdersTab({ refreshKey, bump, onUnauthorized }) {
  const [q, setQ] = useState("");
  const [stageFilter, setStageFilter] = useState("all");
  const [openId, setOpenId] = useState(null);
  const { orders, loading, error, serverCount, localCount } = useAllOrders(refreshKey, onUnauthorized);

  const filtered = orders.filter((o) => {
    const st = orderStatus(o);
    const query = q.trim().toLowerCase();
    const matchQ =
      !query ||
      String(o.id || "").toLowerCase().includes(query) ||
      String(o.name || "").toLowerCase().includes(query) ||
      String(o.mobile || "").includes(query) ||
      itemsSummary(o).toLowerCase().includes(query);
    const matchS =
      stageFilter === "all" || (stageFilter === "cancelled" ? st.cancelled : st.stage === stageFilter);
    return matchQ && matchS;
  });

  const setStage = (id, value) => {
    if (value === "auto") setStatusOverride(id, null);
    else if (value === "cancelled") setStatusOverride(id, { cancelled: true });
    else setStatusOverride(id, { index: Number(value) });
    bump();
  };

  const delOrder = (o) => {
    if (o.server) {
      alert("Ye server order hai — delete nahi hota. Status 'Cancelled' set kar sakte hain.");
      return;
    }
    if (!window.confirm(`${o.id} order delete karna hai? Ye wapas nahi aayega.`)) return;
    const list = loadLocalOrders().filter((x) => x.id !== o.id);
    localStorage.setItem("os_orders", JSON.stringify(list));
    setStatusOverride(o.id, null);
    bump();
  };

  return (
    <div>
      <SectionTitle
        title="Orders"
        sub={`${filtered.length} dikh rahe (${orders.length} total — ${serverCount} server, ${localCount} is browser)`}
        right={
          <div className="flex flex-wrap gap-2">
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search ID / naam / mobile / item"
              className="h-9 px-3 border border-gray-200 rounded-xl text-xs outline-none focus:border-[#16a34a] w-48 sm:w-60"
            />
            <select
              value={stageFilter}
              onChange={(e) => setStageFilter(e.target.value)}
              className="h-9 px-2 border border-gray-200 rounded-xl text-xs outline-none focus:border-[#16a34a] bg-white"
            >
              <option value="all">Sab status</option>
              {STAGES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
              <option value="cancelled">Cancelled</option>
            </select>
            <button
              type="button"
              onClick={bump}
              className="h-9 px-3 rounded-xl text-xs font-bold bg-white border border-gray-200 text-gray-700 hover:bg-gray-50"
            >
              Refresh
            </button>
          </div>
        }
      />

      {error && (
        <div className="mb-4 text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 leading-relaxed">
          Server orders load nahi ho paye: {error} — filhal sirf is browser ke orders dikh rahe hain.
        </div>
      )}
      {loading && (
        <div className="mb-4 text-xs text-gray-500 bg-white border border-gray-100 rounded-xl px-4 py-3">
          Server se orders load ho rahe hain...
        </div>
      )}

      {filtered.length === 0 ? (
        <Empty text={loading ? "Orders load ho rahe hain..." : "Koi order nahi mila."} />
      ) : (
        <div className="space-y-3">
          {filtered.map((o) => {
            const st = orderStatus(o);
            const ov = getStatusOverride(o.id);
            const open = openId === o.id;
            const cur = st.cancelled ? "cancelled" : ov && typeof ov.index === "number" ? String(ov.index) : "auto";
            const items = Array.isArray(o.items) ? o.items : [];
            const itemCount = items.reduce((n, it) => n + (Number(it.qty) || 0), 0);
            return (
              <div key={o.id} className="bg-white rounded-2xl border border-gray-100 p-4">
                <div className="flex flex-wrap items-start gap-3">
                  <button type="button" onClick={() => setOpenId(open ? null : o.id)} className="text-left flex-1 min-w-[220px]">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-[#1a1a1a]">{o.id}</span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          o.server ? "bg-blue-50 text-blue-700" : "bg-gray-100 text-gray-500"
                        }`}
                      >
                        {o.server ? "Server order" : "Is browser ka"}
                      </span>
                    </span>
                    <span className="block text-xs text-gray-500 mt-0.5">
                      {o.name}
                      {o.mobile ? ` · +91-${o.mobile}` : ""} · ₹{o.total} · {paymentLabel(o.payment)} ·{" "}
                      {paymentStatusLabel(o)} · {formatDateTime(o.placedAt)}
                    </span>
                    <span className="block text-xs text-gray-600 mt-1 break-words">
                      <b>Items:</b> {itemsSummary(o)}
                    </span>
                  </button>
                  <span
                    className={`text-[11px] font-bold px-3 py-1 rounded-full whitespace-nowrap ${
                      st.cancelled ? "text-red-600 bg-red-100" : "text-[#16a34a] bg-green-100"
                    }`}
                  >
                    {st.stage}
                  </span>
                  <select
                    value={cur}
                    onChange={(e) => setStage(o.id, e.target.value)}
                    className="h-9 px-2 border border-gray-200 rounded-xl text-xs outline-none focus:border-[#16a34a] bg-white"
                    title="Status badlo"
                  >
                    <option value="auto">Auto (time)</option>
                    {STAGES.map((s, i) => (
                      <option key={s} value={String(i)}>{s}</option>
                    ))}
                    <option value="cancelled">Cancelled</option>
                  </select>
                  {!o.server && <Btn color="red" onClick={() => delOrder(o)}>Delete</Btn>}
                </div>

                {open && (
                  <div className="mt-3 pt-3 border-t border-gray-100 text-sm text-gray-600 space-y-3">
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Customer</p>
                        <p className="text-sm font-semibold text-[#1a1a1a]">{o.name || "—"}</p>
                        <p className="text-xs">Mobile: {o.mobile ? `+91-${o.mobile}` : "—"}</p>
                        <p className="text-xs leading-relaxed">
                          Address: {o.address || "—"}
                          {o.pincode ? `, ${o.pincode}` : ""}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Payment & Order</p>
                        <p className="text-xs">{paymentLabel(o.payment)}</p>
                        <p className="text-xs font-semibold text-[#1a1a1a]">{paymentStatusLabel(o)}</p>
                        {o.paymentId && <p className="text-xs break-all">Payment ID: {o.paymentId}</p>}
                        {o.gatewayOrderId && (
                          <p className="text-[11px] text-gray-400 break-all">Razorpay Order: {o.gatewayOrderId}</p>
                        )}
                        <p className="text-xs">Order time: {formatDateTime(o.placedAt)}</p>
                      </div>
                    </div>

                    <div>
                      <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">
                        Items ({itemCount})
                      </p>
                      {items.length === 0 ? (
                        <p className="text-xs text-gray-400">Items ka detail nahi hai.</p>
                      ) : (
                        <div className="space-y-1">
                          {items.map((it, i) => (
                            <div
                              key={i}
                              className="flex items-center justify-between gap-3 border-b border-gray-50 py-1 last:border-0"
                            >
                              <span className="text-sm">
                                {it.name}
                                {it.weight && <span className="text-gray-400"> ({it.weight})</span>} × {it.qty}{" "}
                                <span className="text-xs text-gray-400">@ ₹{it.price}</span>
                              </span>
                              <span className="text-sm font-semibold text-[#1a1a1a]">
                                ₹{(Number(it.price) || 0) * (Number(it.qty) || 0)}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                      <div className="mt-2 text-xs text-gray-500 space-y-0.5">
                        {typeof o.subtotal === "number" && <p>Subtotal: ₹{o.subtotal}</p>}
                        {typeof o.delivery === "number" && (
                          <p>Delivery: {o.delivery === 0 ? "FREE" : `₹${o.delivery}`}</p>
                        )}
                        <p className="text-sm font-bold text-[#1a1a1a]">Total: ₹{o.total}</p>
                      </div>
                    </div>

                    {o.mobile && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        <a
                          href={`https://wa.me/91${o.mobile}?text=${encodeURIComponent(`Hi ${o.name}! Mr & Mrs Masala se bol rahe hain. Aapke order ${o.id} (${st.stage}) ke baare me baat karni thi.`)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-4 py-2 rounded-xl text-xs font-bold bg-green-50 text-green-700 hover:bg-green-100"
                        >
                          WhatsApp karo
                        </a>
                        <a
                          href={`tel:+91${o.mobile}`}
                          className="px-4 py-2 rounded-xl text-xs font-bold bg-gray-100 text-gray-700 hover:bg-gray-200"
                        >
                          Call karo
                        </a>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function AdminPanel() {
  const [authed, setAuthed] = useState(adminAuthed());
  const [tab, setTab] = useState("dashboard");
  const [refreshKey, setRefreshKey] = useState(0);
  const bump = () => setRefreshKey((k) => k + 1);
  const handleUnauthorized = () => {
    setAdminAuthed(false);
    setAuthed(false);
  };

  if (!authed) return <LoginGate onDone={() => setAuthed(true)} />;

  return (
    <section className="min-h-screen bg-gray-50 pt-[124px] lg:pt-[148px] pb-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h1 className="font-['Cormorant_Garamond'] text-3xl font-bold text-[#1a1a1a]">Admin Panel</h1>
            <p className="text-xs text-gray-500">Mr & Mrs Masala store management — orders sabhi devices se yahan dikhte hain</p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={bump}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-white border border-gray-200 text-gray-700 hover:bg-gray-50"
            >
              Refresh Orders
            </button>
            <Link to="/" className="px-4 py-2 rounded-xl text-xs font-bold bg-white border border-gray-200 text-gray-700 hover:bg-gray-50">
              View Site
            </Link>
            <button
              onClick={() => {
                setAdminAuthed(false);
                setAuthed(false);
              }}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-red-50 text-red-600 hover:bg-red-100"
            >
              Logout
            </button>
          </div>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-2 mb-5">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
                tab === t.id ? "bg-[#1a1a1a] text-white" : "bg-white border border-gray-200 text-gray-600 hover:bg-gray-50"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === "dashboard" && <Dashboard refreshKey={refreshKey} onUnauthorized={handleUnauthorized} />}
        {tab === "orders" && <OrdersTab refreshKey={refreshKey} bump={bump} onUnauthorized={handleUnauthorized} />}
        {tab === "products" && <ProductsTab refreshKey={refreshKey} bump={bump} />}
        {tab === "customers" && <CustomersTab refreshKey={refreshKey} bump={bump} />}
        {tab === "reviews" && <ReviewsTab refreshKey={refreshKey} bump={bump} />}
        {tab === "newsletter" && <NewsletterTab refreshKey={refreshKey} bump={bump} />}
        {tab === "messages" && <MessagesTab refreshKey={refreshKey} bump={bump} />}
        {tab === "settings" && <SettingsTab bump={bump} />}
      </div>
    </section>
  );
}
