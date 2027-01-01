import { useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import { createOrder, getOrder, forwardOrder, newOrderId, syncOrderToServer } from "../store";
import { apiUrl as api } from "../api";
import { ShieldCheck, Truck, LockKeyhole, AlertTriangle, CheckCircle2, Clock, MessageCircle } from "lucide-react";

const RAZORPAY_SRC = "https://checkout.razorpay.com/v1/checkout.js";

function readSavedPin() {
  try {
    const v = localStorage.getItem("os_pincode") || "";
    return /^\d{6}$/.test(v) ? v : "";
  } catch {
    return "";
  }
}

// Instagram / Facebook / WhatsApp jaise in-app browser me Razorpay + UPI apps
// theek se kaam nahi karte — customer ko Chrome me kholne ka hint dete hain.
function detectInAppBrowser() {
  try {
    const ua = navigator.userAgent || "";
    if (/Instagram/i.test(ua)) return "Instagram";
    if (/FBAN|FBAV|FB_IAB|Messenger/i.test(ua)) return "Facebook / Messenger";
    if (/WhatsApp/i.test(ua)) return "WhatsApp";
    if (/LinkedIn/i.test(ua)) return "LinkedIn";
    if (/Snapchat/i.test(ua)) return "Snapchat";
    if (/Twitter/i.test(ua)) return "X (Twitter)";
    if (/Android/i.test(ua) && /\bwv\b/i.test(ua)) return "in-app";
    return "";
  } catch {
    return "";
  }
}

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

// Payment verify ko network/5xx error par 2 baar retry karta hai.
// 4xx (invalid signature / galat payment) par turant fail karta hai.
async function verifyPaymentWithRetry(response) {
  let lastError;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(api("/api/verify-payment"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(response),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) return data;
      const msg = data.error || "Payment verify nahi ho paya. WhatsApp par contact karo.";
      if (res.status >= 400 && res.status < 500) {
        const err = new Error(msg);
        err.final = true;
        throw err;
      }
      lastError = new Error(msg);
    } catch (err) {
      if (err && err.final) throw err;
      lastError = err;
    }
    if (attempt < 2) await new Promise((r) => setTimeout(r, 1200));
  }
  throw lastError || new Error("Payment verify nahi ho paya. WhatsApp par contact karo.");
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
  // Default ONLINE (Razorpay) hai — COD sirf tab hota hai jab customer khud chune.
  const [payment, setPayment] = useState(PAY_PARAM_TO_METHOD[payParam] || "ONLINE");
  const [codConfirm, setCodConfirm] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [inApp] = useState(detectInAppBrowser);
  const [copiedLink, setCopiedLink] = useState(false);

  // Footer ke Razorpay / UPI / Card / COD badge se aane par sahi payment option
  // pehle se select ho aur page seedha payment section par scroll ho jaye.
  useEffect(() => {
    const method = PAY_PARAM_TO_METHOD[payParam];
    if (!method) return;
    setPayment(method);
    setCodConfirm(false);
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

  const supportWhatsAppUrl = `https://wa.me/919355701335?text=${encodeURIComponent(
    `Hi Mr & Mrs Masala! Payment me problem aa rahi hai.\n\nName: ${name.trim()}\nMobile: ${mobile.trim()}\nAmount: ₹${grandTotal}\n${error ? `Error: ${error}\n` : ""}\nKripya help karein ya order confirm karein.`
  )}`;

  const copySiteLink = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/`);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      setCopiedLink(false);
    }
  };

  const validate = () => {
    if (!name.trim()) return "Apna naam likho.";
    if (!/^[6-9]\d{9}$/.test(mobile.trim())) return "Sahi 10-digit mobile number dalo.";
    if (!address.trim()) return "Pura delivery address likho.";
    if (!/^\d{6}$/.test(pincode.trim())) return "Sahi 6-digit pincode dalo.";
    return "";
  };

  // COD — sirf tab order banega jab customer ne COD choose kiya aur confirm kiya.
  const placeCodOrder = () => {
    const order = createOrder({
      id: newOrderId(),
      items,
      total: grandTotal,
      name,
      mobile,
      address,
      pincode,
      payment: "COD",
      paymentStatus: "PENDING",
      serverSynced: false,
    });
    forwardOrder(order);
    // Owner dashboard me turant dikhne ke liye server par record karo (best-effort + retry queue).
    syncOrderToServer(order).catch(() => {});
    clearCart();
    navigate(`/order-success/${order.id}`);
  };

  // Online — Razorpay checkout kholta hai, verify hone ke baad hi order banata hai.
  const payOnline = async (mode = "ONLINE") => {
    const localOrderId = newOrderId();
    const res = await fetch(api("/api/create-order"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderId: localOrderId,
        items: items.map((i) => ({ id: i.id, qty: i.qty, weight: i.weight || "" })),
        name: name.trim(),
        mobile: mobile.trim(),
        address: address.trim(),
        pincode: pincode.trim(),
        payment: mode,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.orderId) {
      throw new Error(data.error || "Payment shuru nahi ho paya. Dobara try karo.");
    }

    // Page par dikh raha amount aur Razorpay par jane wala amount alag na ho.
    if (typeof data.total === "number" && data.total !== grandTotal) {
      throw new Error(
        `Price update ho gaya hai — Razorpay par ₹${data.total} lagega jabki page par ₹${grandTotal} dikh raha hai. Page refresh karke dobara try karo.`
      );
    }

    await loadRazorpay();

    const order = await new Promise((resolve, reject) => {
      let settled = false;
      let paymentSucceeded = false;
      let lastFailure = "";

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
          paymentSucceeded = true;
          try {
            const vdata = await verifyPaymentWithRetry(response);
            const created = createOrder({
              id: data.localOrderId || localOrderId,
              items,
              total: data.total ?? grandTotal,
              name,
              mobile,
              address,
              pincode,
              payment: mode,
              paymentId: vdata.paymentId,
              paymentStatus: "PAID",
              razorpayOrderId: data.orderId,
            });
            forwardOrder(created);
            clearCart();
            settled = true;
            resolve(created);
          } catch (err) {
            settled = true;
            const pid =
              response && response.razorpay_payment_id ? ` (Payment ID: ${response.razorpay_payment_id})` : "";
            reject(new Error(`${err.message || "Payment verify nahi ho paya."}${pid}`));
          }
        },
        modal: {
          ondismiss: () => {
            // Payment success ke baad Razorpay modal band ho to cancel mat maano —
            // handler verification complete karke order banayega.
            if (settled || paymentSucceeded) return;
            settled = true;
            reject(new Error(lastFailure || "Payment cancel ho gaya. Dobara try karo."));
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on("payment.success", () => {
        paymentSucceeded = true;
      });
      rzp.on("payment.failed", (resp) => {
        // Popup band mat karo — customer wahin retry kar sakta hai.
        // Final error modal band hone par ya verify fail hone par dikhega.
        const e = (resp && resp.error) || {};
        const meta = e.metadata || {};
        const details = [];
        if (meta.payment_id) details.push(`Payment ID: ${meta.payment_id}`);
        if (meta.order_id) details.push(`Order ID: ${meta.order_id}`);
        if (e.code || e.reason) details.push(`Code: ${e.code || e.reason}`);
        const desc = e.description || "Payment fail ho gaya. Dobara try karo.";
        lastFailure = details.length ? `${desc} (${details.join(" · ")})` : desc;
      });
      rzp.open();
    });

    navigate(`/order-success/${order.id}`);
  };

  const choosePayment = (id) => {
    setPayment(id);
    setCodConfirm(false);
    setError("");
  };

  const placeOrder = async (e) => {
    e.preventDefault();
    if (busy) return;
    setError("");
    const msg = validate();
    if (msg) return setError(msg);

    if (payment === "COD") {
      // Pehla click sirf COD confirmation maangta hai — bina confirm order nahi hota.
      if (!codConfirm) {
        setCodConfirm(true);
        return;
      }
      placeCodOrder();
      return;
    }

    setCodConfirm(false);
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
                    onClick={() => choosePayment(p.id)}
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
              {payment !== "COD" ? (
                <p className="mt-2 text-[11px] text-gray-500 flex items-start gap-1.5">
                  <LockKeyhole className="w-3.5 h-3.5 text-[#16a34a] flex-shrink-0 mt-px" />
                  <span>
                    {payment === "UPI"
                      ? "Razorpay dwara UPI payment — GPay / PhonePe / Paytm."
                      : payment === "CARD"
                        ? "Razorpay dwara card payment — Visa / Mastercard / RuPay."
                        : "Razorpay dwara secure payment — UPI, Credit/Debit Card, Netbanking, Wallet."}{" "}
                    Agle step me mobile number confirm karke payment complete karein.
                  </span>
                </p>
              ) : (
                <p className="mt-2 text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 flex items-start gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0 mt-px" />
                  <span>
                    Cash on Delivery chuna hai — <b>abhi koi online payment nahi hoga</b>. Poora ₹{grandTotal}{" "}
                    delivery ke waqt dena hoga.
                  </span>
                </p>
              )}
              {inApp && (
                <div className="mt-2.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2.5 text-[11px] text-amber-900">
                  <p className="font-bold flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" /> Aap {inApp} ke in-app browser me hain
                  </p>
                  <p className="mt-1 leading-relaxed">
                    Razorpay aur UPI apps is browser me fail ho sakte hain. Upar menu (⋮ / ⋯) →{" "}
                    <b>“Open in browser” / “Open in Chrome”</b> chunein, phir Chrome me product cart me daal kar
                    payment karein.
                  </p>
                  <button
                    type="button"
                    onClick={copySiteLink}
                    className="mt-1.5 font-bold underline underline-offset-2"
                  >
                    {copiedLink ? "Website link copy ho gaya ✓" : "Ya website link copy karein"}
                  </button>
                </div>
              )}
            </div>
            {error && (
              <div className="text-xs text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2.5 space-y-1.5">
                <p className="leading-relaxed break-words">{error}</p>
                {payment !== "COD" && (
                  <a
                    href={supportWhatsAppUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-bold text-[#15803d] hover:underline"
                  >
                    <MessageCircle className="w-3.5 h-3.5" /> WhatsApp par help lein / order confirm karein
                  </a>
                )}
              </div>
            )}
            {codConfirm && payment === "COD" && (
              <div className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-3 text-xs text-amber-900 space-y-1.5">
                <p className="font-bold flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4" /> Confirm karein — Cash on Delivery
                </p>
                <p className="leading-relaxed">
                  Aapne online payment nahi chuna hai. Neeche wale button se order place hote hi{" "}
                  <b>₹{grandTotal} delivery ke waqt</b> dena hoga. Agar abhi online pay karna hai to{" "}
                  <button
                    type="button"
                    onClick={() => choosePayment("ONLINE")}
                    className="font-bold underline"
                  >
                    Razorpay chunein
                  </button>
                  .
                </p>
              </div>
            )}
            <button
              type="submit"
              disabled={busy}
              className={`w-full py-3.5 disabled:opacity-60 disabled:cursor-not-allowed text-white rounded-xl font-bold transition-colors ${
                payment === "COD" ? "bg-amber-600 hover:bg-amber-700" : "bg-[#16a34a] hover:bg-[#15803d]"
              }`}
            >
              {busy
                ? "Payment ho raha hai..."
                : payment === "COD"
                  ? codConfirm
                    ? `COD Order Confirm Karein — ₹${grandTotal}`
                    : `COD Order Karein — ₹${grandTotal}`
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
                <div key={`${i.id}-${i.weight || "pack"}`} className="flex justify-between gap-3 text-gray-600">
                  <span>
                    {i.name}
                    {i.weight && <span className="text-gray-400"> ({i.weight})</span>} x {i.qty}
                  </span>
                  <span className="font-semibold text-[#1a1a1a] shrink-0">₹{i.price * i.qty}</span>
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

  const isCod = order.payment === "COD";

  return (
    <section className="pt-[124px] lg:pt-[148px] bg-gray-50 min-h-screen">
      <div className="max-w-xl mx-auto px-4 py-10 text-center">
        <div
          className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4 ${
            isCod ? "bg-amber-100" : "bg-green-100"
          }`}
        >
          {isCod ? (
            <Clock className="w-9 h-9 text-amber-600" />
          ) : (
            <CheckCircle2 className="w-10 h-10 text-[#16a34a]" />
          )}
        </div>
        <h1 className="font-['Cormorant_Garamond'] text-3xl md:text-4xl font-bold text-[#1a1a1a]">
          {isCod ? "COD Order Confirm Ho Gaya!" : "Payment Successful — Order Confirm Ho Gaya!"}
        </h1>
        <p className="text-sm text-gray-500 mt-2 leading-relaxed">
          {isCod
            ? `Shukriya ${order.name}! Payment delivery ke waqt lena hai (₹${order.total}) — abhi koi online payment nahi hua.`
            : `Shukriya ${order.name}! Payment receive ho gaya hai — 24–48 hours me dispatch kar denge.`}
        </p>
        <div className="bg-white rounded-2xl border border-gray-100 p-6 mt-6">
          <p className="text-xs text-gray-500 uppercase tracking-widest">Apki Order ID</p>
          <p className="text-3xl font-bold text-[#16a34a] tracking-wider mt-1">{order.id}</p>
          <p className="text-xs text-gray-400 mt-2">Ye ID note kar lo — isi se order track hoga.</p>
          <p className="text-sm font-bold text-[#1a1a1a] mt-3">
            Total: ₹{order.total} · {paymentLabel}
          </p>
          <span
            className={`inline-block mt-2 text-[11px] font-bold px-3 py-1 rounded-full ${
              isCod ? "bg-amber-100 text-amber-800" : "bg-green-100 text-green-700"
            }`}
          >
            {isCod ? "Payment Pending — Cash on Delivery" : "Payment Paid"}
          </span>
          {order.paymentId && (
            <p className="text-[11px] text-gray-400 mt-2">Payment ID: {order.paymentId}</p>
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
