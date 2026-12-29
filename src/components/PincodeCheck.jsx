import { useState } from "react";
import { Truck, CheckCircle2, MapPin } from "lucide-react";

function readSavedPin() {
  try {
    const v = localStorage.getItem("os_pincode") || "";
    return /^\d{6}$/.test(v) ? v : "";
  } catch {
    return "";
  }
}

export default function PincodeCheck() {
  const [pin, setPin] = useState(readSavedPin);
  const [checked, setChecked] = useState(() => /^\d{6}$/.test(readSavedPin()));
  const valid = /^\d{6}$/.test(pin);

  const check = (e) => {
    e.preventDefault();
    if (!valid) return;
    try {
      localStorage.setItem("os_pincode", pin);
    } catch {
      /* ignore */
    }
    setChecked(true);
  };

  return (
    <div className="rounded-2xl border border-gray-100 bg-gray-50/70 p-4">
      <div className="flex items-center gap-2 text-sm font-bold text-[#1a1a1a]">
        <Truck className="w-4 h-4 text-[#16a34a]" /> Delivery check karein
      </div>
      <form onSubmit={check} className="flex gap-2 mt-3">
        <div className="relative flex-1">
          <MapPin className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            value={pin}
            onChange={(e) => {
              setPin(e.target.value.replace(/\D/g, "").slice(0, 6));
              setChecked(false);
            }}
            placeholder="6-digit pincode"
            inputMode="numeric"
            autoComplete="postal-code"
            aria-label="Delivery pincode"
            className="w-full h-11 pl-9 pr-3 border border-gray-200 rounded-xl text-sm outline-none focus:border-[#16a34a] focus:ring-2 focus:ring-green-100 bg-white"
          />
        </div>
        <button
          type="submit"
          disabled={!valid}
          className="px-5 h-11 bg-[#1a1a1a] text-white text-xs font-bold rounded-xl hover:bg-black disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          Check
        </button>
      </form>
      {checked && (
        <p className="mt-2.5 text-xs text-green-800 bg-green-50 border border-green-200 rounded-lg px-3 py-2 flex items-start gap-1.5">
          <CheckCircle2 className="w-4 h-4 text-[#16a34a] flex-shrink-0 mt-px" />
          <span>
            Pincode <b>{pin}</b> par delivery available hai — 3–5 working days. COD &amp; online payment
            dono available.
          </span>
        </p>
      )}
      <p className="mt-2 text-[11px] text-gray-400">
        ₹499 se zyada order par delivery FREE · Dispatch 24–48 hours me.
      </p>
    </div>
  );
}
