import { useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import { createOrder, getOrder, forwardOrder } from "../store";
import { ShieldCheck, Truck, LockKeyhole } from "lucide-react";

const RAZORPAY_SRC = "https://checkout.razorpay.com/v1/checkout.js";

function readSavedPin() {
  try {
    const v = localStorage.getItem("os_pincode") || "";
    return /^\d{6}$/.test(v) ? v : "";
  } catch {
    return "";
  }
}

// Backend API base. Vercel par same-origin `/api/*` serverless functions hote hain.
// Local `npm run dev` me Vercel functions nahi chalte, isliye testing ke liye
// .env me VITE_PAYMENTS_API_URL=https://<your-site>.vercel.app set kar sakte ho.
const API_BASE = String(import.meta.env.VITE_PAYMENTS_API_URL || "").replace(/\/+$/, "");
const api = (path) => `${API_BASE}${path}`;

// Razorpay checkout script ko ek hi baar load karta hai.
// Agar load fail ho jaye to script tag hata dete hain taaki agla click dobara
// fresh try kar sake (warna button hamesha "Payment ho raha hai..." par atak jata hai).
function loadRazorpay() {
  return new Promise((resolve, reject) => {
    if (window.Razorpay) return resolve();
    let script = document.querySelector(`script[src="${RAZORPAY_SRC}"]`);
    const cleanup = () => {
      script.removeEventListener("load", onLoad);
      script.removeEventListener("error", onError);
      clearTimeout(timer);
    };
    const fail = (msg) => {
      cleanup();
      script.remove();
      reject(new Error(msg));
    };
    const onLoad = () => {
      cleanup();
      if (window.Razorpay) resolve();
      else {
        script.remove();
        reject(new Error("Payment window load nahi hua. Dobara try karo."));
      }
    };
    const onError = () => fail("Payment window load nahi hua. Internet check karke dobara try karo.");
    const timer = setTimeout(() => fail("Payment window load nahi hua. Internet check karke dobara try karo."), 15000);

    if (!script) {
      script = document.createElement("script");
      script.src = RAZORPAY_SRC;
      script.async = true;
      document.body.appendChild(script);
    }
    script.addEventListener("load", onLoad);
    script.addEventListener("error", onError);
  });
}

function Field({ label, ...props }) {
  return (
    <label className="block">
      <span className="text-xs font-semibold text-gray-600">{label}</span>
      <input
        {...props}
        className="mt-1 w-full h-11 px-4 border border-gray-200 rounded-xl text-sm outline-none focus:border-[#16a34a] focus:ring-2 focus:ring-green-100"
      />
    </label>
  );
}

const PAYMENT_OPTIONS = [
  { id: "ONLINE", label: "Razorpay", hint: "UPI / Card / Netbanking / Wallet" },
  { id: "UPI", label: "UPI", hint: "GPay / PhonePe / Paytm" },
  { id: "CARD", label: "Cards", hint: "Visa / Mastercard / RuPay" },
  { id: "COD", label: "Cash on Delivery", hint: "Delivery par paisa dein" },
];

// Footer ke badge (`?pay=...`) se checkout ka payment option select hota hai.
const PAY_PARAM_TO_METHOD = {
  online: "ONLINE",
  upi: "UPI",
  card: "CARD",
  cod: "COD",
};

// Razorpay checkout me chuni hui method sabse pehle dikhane ke liye config.
function methodConfig(mode) {
  if (mode === "UPI") {
    return {
      display: {
        blocks: {
          upi: { name: "Pay using UPI", instruments: [{ method: "upi" }] },
        },
        sequence: ["block.upi"],
        preferences: { show_default_blocks: true },
      },
    };
  }
  if (mode === "CARD") {
    return {
      display: {
        blocks: {
          card: { name: "Pay using Card", instruments: [{ method: "card" }] },
        },
        sequence: ["block.card"],
        preferences: { show_default_blocks: true },
      },
    };
  }
  return null;
}

export function CheckoutPage() {
  const { items, cartTotal, clearCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const payParam = searchParams.get("pay");
  const [name, setName] = useState(user?.name || "");
  const [mobile, setMobile] = useState(user?.mobile || "");
  const [address, setAddress] = useState("");
  const [pincode, setPincode] = useState(readSavedPin);
  const [payment, setPayment] = useState(PAY_PARAM_TO_METHOD[payParam] || "COD");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // Footer ke Razorpay / UPI / Card / COD badge se aane par sahi payment option
  // pehle se select ho aur page seedha payment section par scroll ho jaye.
  useEffect(() => {
    const method = PAY_PARAM_TO_METHOD[payParam];
    if (!method) return;
    setPayment(method);
    const t = setTimeout(() => {
      document.getElementById("payment-section")?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 200);
    return () => clearTimeout(t);
  }, [payParam]);

  // Razorpay script pehle se load kar lo taaki payment popup turant khule.
  // Fail hone par loadRazorpay script hata deta hai, aur click par dobara try hota hai.
  useEffect(() => {
    if (items.length > 0) loadRazorpay().catch(() => {});
  }, [items.length]);

  if (items.length === 0) {
    return (
      <section className="pt-[124px] lg:pt-[148px] bg-gray-50 min-h-screen">
        <div className="max-w-xl mx-auto px-4 py-16 text-center">
          <p className="text-gray-500 font-medium">Cart khali hai — pehle masale add karo.</p>
          <Link to="/products" className="inline-block mt-4 px-6 py-2.5 bg-[#16a34a] text-white text-sm font-bold rounded-xl">
            Shop Now
          </Link>
        </div>
      </section>
    );
  }

  const delivery = cartTotal >= 499 ? 0 : 49;
  const grandTotal = cartTotal + delivery;

  const validate = () => {
    if (!name.trim()) return "Apna naam likho.";
    if (!/^[6-9]\d{9}$/.test(mobile.trim())) return "Sahi 10-digit mobile number dalo.";
    if (!address.trim()) return "Pura delivery address likho.";
    if (!/^\d{6}$/.test(pincode.trim())) return "Sahi 6-digit pincode dalo.";
    return "";
  };

  // COD — seedha order ban jata hai.
  const placeCodOrder = () => {
    const order = createOrder({
      items, total: grandTotal, name, mobile, address, pincode, payment: "COD",
    });
    forwardOrder(order);
    clearCart();
    navigate(`/order-success/${order.id}`);
  };

  // Online — Razorpay checkout kholta hai, verify hone ke baad order banata hai.
  const payOnline = async (mode = "ONLINE") => {
    const res = await fetch(api("/api/create-order"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: items.map((i) => ({ id: i.id, qty: i.qty })),
        name: name.trim(),
        mobile: mobile.trim(),
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.orderId) {
      throw new Error(data.error || "Payment shuru nahi ho paya. Dobara try karo.");
    }

    await loadRazorpay();

    const order = await new Promise((resolve, reject) => {
      const options = {
        key: data.keyId,
        amount: data.amount,
        currency: data.currency || "INR",
        name: "Mr & Mrs Masala",
        description: `Order — ${items.length} item${items.length > 1 ? "s" : ""}`,
        order_id: data.orderId,
        prefill: { name: name.trim(), contact: mobile.trim(), email: user?.email || "" },
        notes: { address: address.trim(), pincode: pincode.trim(), mode },
        theme: { color: "#16a34a" },
        // UPI / Card select kiya ho to Razorpay me wahi option sabse pehle dikhe.
        ...(methodConfig(mode) ? { config: methodConfig(mode) } : {}),
        handler: async (response) => {
          try {
            const vres = await fetch(api("/api/verify-payment"), {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(response),
            });
            const vdata = await vres.json().catch(() => ({}));
            if (!vres.ok || !vdata.ok) {
              throw new Error(vdata.error || "Payment verify nahi ho paya. WhatsApp par contact karo.");
            }
            const created = createOrder({
              items,
              total: data.total ?? grandTotal,
              name,
              mobile,
              address,
              pincode,
              payment: mode,
              paymentId: vdata.paymentId,
            });
            forwardOrder(created);
            clearCart();
            resolve(created);
          } catch (err) {
            reject(err);
          }
        },
        modal: {
          ondismiss: () => reject(new Error("Payment cancel ho gaya. Dobara try karo.")),
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on("payment.failed", (resp) => {
        const desc = resp && resp.error && resp.error.description;
        reject(new Error(desc || "Payment fail ho gaya. Dobara try karo."));
      });
      rzp.open();
    });

    navigate(`/order-success/${order.id}`);
  };

  const placeOrder = async (e) => {
    e.preventDefault();
    if (busy) return;
    setError("");
    const msg = validate();
    if (msg) return setError(msg);

    if (payment === "COD") {
      placeCodOrder();
      return;
    }

    setBusy(true);
    try {
      await payOnline(payment);
    } catch (err) {
      setError(err.message || "Payment me problem aayi. Dobara try karo.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="pt-[124px] lg:pt-[148px] bg-gray-50 min-h-screen">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
        <Link to="/" className="text-xs font-bold uppercase tracking-wider text-[#16a34a]">
          ← Home
        </Link>
        <h1 className="font-['Cormorant_Garamond'] text-3xl md:text-4xl font-bold text-[#1a1a1a] mt-2 mb-6">
          Checkout
        </h1>
        <div className="grid md:grid-cols-[1fr_280px] gap-5">
          <form onSubmit={placeOrder} className="bg-white rounded-2xl border border-gray-100 p-6 space-y-4">
            <Field label="Naam" value={name} onChange={(e) => setName(e.target.value)} placeholder="Apna naam" />
            <Field
              label="Mobile Number"
              value={mobile}
              onChange={(e) => setMobile(e.target.value.replace(/\D/g, "").slice(0, 10))}
              placeholder="10-digit mobile"
              inputMode="numeric"
            />
            <label className="block">
              <span className="text-xs font-semibold text-gray-600">Delivery Address</span>
              <textarea
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="House no, street, area, city"
                rows={3}
                className="mt-1 w-full px-4 py-3 border border-gray-200 rounded-xl text-sm outline-none focus:border-[#16a34a] focus:ring-2 focus:ring-green-100"
              />
            </label>
            <Field
              label="Pincode"
              value={pincode}
              onChange={(e) => setPincode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              placeholder="6-digit pincode"
              inputMode="numeric"
            />
            <div id="payment-section">
              <span className="text-xs font-semibold text-gray-600">Payment</span>
              <div className="mt-1 grid grid-cols-2 gap-2">
                {PAYMENT_OPTIONS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPayment(p.id)}
                    className={`py-2.5 px-3 rounded-xl border text-left transition-colors ${
                      payment === p.id
                        ? "bg-green-50 border-[#16a34a] text-[#16a34a]"
                        : "border-gray-200 text-gray-500 hover:border-gray-300"
                    }`}
                  >
                    <span className="block text-sm font-bold">{p.label}</span>
                    <span className="block text-[10px] font-medium opacity-80">{p.hint}</span>
                  </button>
                ))}
              </div>
              {payment !== "COD" && (
                <p className="mt-2 text-[11px] text-gray-500 flex items-center gap-1.5">
                  <span>🔒</span>{" "}
                  {payment === "UPI"
                    ? "Razorpay dwara UPI payment — GPay / PhonePe / Paytm."
                    : payment === "CARD"
                      ? "Razorpay dwara card payment — Visa / Mastercard / RuPay."
                      : "Razorpay dwara secure payment — UPI, Credit/Debit Card, Netbanking, Wallet."}
                </p>
              )}
            </div>
            {error && <p className="text-xs text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>}
            <button
              type="submit"
              disabled={busy}
              className="w-full py-3.5 bg-[#16a34a] hover:bg-[#15803d] disabled:opacity-60 disabled:cursor-not-allowed text-white rounded-xl font-bold transition-colors"
            >
              {busy
                ? "Payment ho raha hai..."
                : payment === "COD"
                  ? `Order Place Karo — ₹${grandTotal}`
                  : payment === "UPI"
                    ? `UPI se Pay Karo ₹${grandTotal}`
                    : payment === "CARD"
                      ? `Card se Pay Karo ₹${grandTotal}`
                      : `Pay Online ₹${grandTotal}`}
            </button>
            <div className="rounded-xl border border-green-100 bg-green-50/60 px-3 py-3 grid grid-cols-3 gap-2 text-center">
              <div className="flex flex-col items-center gap-1">
                <LockKeyhole className="w-4 h-4 text-[#16a34a]" />
                <span className="text-[10px] font-semibold text-gray-600 leading-tight">100% Secure Payments</span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <ShieldCheck className="w-4 h-4 text-[#16a34a]" />
                <span className="text-[10px] font-semibold text-gray-600 leading-tight">Razorpay Protected</span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <Truck className="w-4 h-4 text-[#16a34a]" />
                <span className="text-[10px] font-semibold text-gray-600 leading-tight">COD Available</span>
              </div>
            </div>
          </form>

          <div className="bg-white rounded-2xl border border-gray-100 p-6 h-fit">
            <h3 className="font-bold text-[#1a1a1a] text-sm mb-3">Order Summary</h3>
            <div className="space-y-2 text-sm">
              {items.map((i) => (
                <div key={i.id} className="flex justify-between text-gray-600">
                  <span>{i.name} x {i.qty}</span>
                  <span className="font-semibold text-[#1a1a1a]">₹{i.price * i.qty}</span>
                </div>
              ))}
            </div>
            <div className="border-t border-gray-100 mt-3 pt-3 space-y-1 text-sm">
              <div className="flex justify-between text-gray-600">
                <span>Delivery</span>
                <span className="font-semibold">{delivery === 0 ? "FREE" : `₹${delivery}`}</span>
              </div>
              <div className="flex justify-between font-bold text-[#1a1a1a] text-base">
                <span>Total</span>
                <span>₹{grandTotal}</span>
              </div>
            </div>
            <p className="mt-3 pt-3 border-t border-gray-100 text-[11px] text-gray-500 flex items-start gap-1.5">
              <Truck className="w-4 h-4 text-[#16a34a] flex-shrink-0" />
              <span>Order confirm hone ke baad 24–48 hours me dispatch · Delivery 3–5 working days.</span>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

export function OrderSuccessPage() {
  const { id } = useParams();
  const order = getOrder(id);

  if (!order) {
    return (
      <section className="pt-[124px] lg:pt-[148px] bg-gray-50 min-h-screen">
        <div className="max-w-xl mx-auto px-4 py-16 text-center">
          <p className="text-gray-500 font-medium">Order nahi mila. ID check karke dobara try karo.</p>
          <Link to="/track-order" className="inline-block mt-4 px-6 py-2.5 bg-[#16a34a] text-white text-sm font-bold rounded-xl">
            Track Order
          </Link>
        </div>
      </section>
    );
  }

  const paymentLabel =
    order.payment === "COD"
      ? "Cash on Delivery"
      : order.payment === "UPI"
        ? "UPI (Razorpay)"
        : order.payment === "CARD"
          ? "Card (Razorpay)"
          : "Online (Razorpay)";

  return (
    <section className="pt-[124px] lg:pt-[148px] bg-gray-50 min-h-screen">
      <div className="max-w-xl mx-auto px-4 py-10 text-center">
        <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4 text-4xl">
          ✅
        </div>
        <h1 className="font-['Cormorant_Garamond'] text-3xl md:text-4xl font-bold text-[#1a1a1a]">
          Order Confirm Ho Gaya!
        </h1>
        <p className="text-sm text-gray-500 mt-2">Shukriya {order.name}! 24–48 hours me dispatch kar denge.</p>
        <div className="bg-white rounded-2xl border border-gray-100 p-6 mt-6">
          <p className="text-xs text-gray-500 uppercase tracking-widest">Apki Order ID</p>
          <p className="text-3xl font-bold text-[#16a34a] tracking-wider mt-1">{order.id}</p>
          <p className="text-xs text-gray-400 mt-2">Ye ID note kar lo — isi se order track hoga.</p>
          <p className="text-sm font-bold text-[#1a1a1a] mt-3">
            Total: ₹{order.total} · {paymentLabel}
          </p>
          {order.paymentId && (
            <p className="text-[11px] text-gray-400 mt-1">Payment ID: {order.paymentId}</p>
          )}
        </div>
        <div className="flex gap-3 justify-center mt-6">
          <Link to={`/track-order?orderId=${order.id}`} className="px-6 py-2.5 bg-[#1a1a1a] text-white text-sm font-bold rounded-xl">
            Track Order
          </Link>
          <Link to="/products" className="px-6 py-2.5 bg-white border border-gray-200 text-sm font-bold rounded-xl">
            Aur Shopping Karo
          </Link>
        </div>
      </div>
    </section>
  );
}
