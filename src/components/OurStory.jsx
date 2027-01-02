import { Link } from "react-router-dom";
import { Sprout, Layers, Cog, PackageCheck, ArrowRight, BadgeCheck } from "lucide-react";

const steps = [
  {
    icon: Sprout,
    title: "Direct Organic Farms",
    desc: "Hamare kisan bina chemical ke organic farming karte hain — beech me koi bicholiya nahi.",
  },
  {
    icon: Layers,
    title: "Chhoti Batches",
    desc: "Har masala chhoti-chhoti batches me pisa jata hai, taaki khushboo aur swad taaza rahe.",
  },
  {
    icon: Cog,
    title: "Hygienic Grinding",
    desc: "Hamare apne plant me saaf-safai ke saath pisa jata hai, taaki khushboo aur swad dono bane rahein.",
  },
  {
    icon: PackageCheck,
    title: "Airtight Packing",
    desc: "Freshness lock karne wali airtight packing — seedha aapke kitchen tak.",
  },
];

export default function OurStory() {
  return (
    <section id="our-story" className="py-20 bg-[#fbf7ef] relative overflow-hidden">
      <div className="absolute -top-24 -right-24 w-72 h-72 bg-[#f1e3c6]/60 rounded-full blur-3xl" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 relative z-10">
        <div className="grid lg:grid-cols-[1fr_1.1fr] gap-12 lg:gap-16 items-center">
          <div>
            <span className="inline-flex items-center gap-2 bg-white text-[#8a6a2f] border border-[#eadfc8] px-4 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-widest mb-4">
              <BadgeCheck className="w-4 h-4 text-[#16a34a]" /> Our Story
            </span>
            <h2 className="font-['Cormorant_Garamond'] text-4xl md:text-5xl font-bold text-[#1a1a1a] leading-tight">
              Khet se aapke kitchen tak —
              <span className="text-[#16a34a]"> shuddhata ka safar</span>
            </h2>
            <p className="mt-5 text-gray-600 leading-relaxed">
              Mr &amp; Mrs Masala ki shuruat ek hi soch se hui — har ghar me wahi swad aur shuddhata pahunche
              jo hum apne kitchen me chahte hain. Isliye humne beech ke saare middlemen hataye aur seedha
              organic farms se masale mangwaye.
            </p>
            <p className="mt-3 text-gray-600 leading-relaxed">
              Aaj hamara apna manufacturing plant hai, jahan har masala chhoti-chhoti batches me pisa jata hai.
              Phir airtight packing me pack hota hai — taaki jab aap packet kholen, khushboo ekdum taaza ho.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                to="/recipes"
                className="inline-flex items-center gap-2 bg-[#16a34a] hover:bg-[#15803d] text-white text-sm font-bold px-6 py-3 rounded-xl transition-colors"
              >
                Recipes Dekhein <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/products"
                className="inline-flex items-center gap-2 bg-white hover:bg-gray-50 text-[#1a1a1a] text-sm font-bold px-6 py-3 rounded-xl border border-[#eadfc8] transition-colors"
              >
                Masale Kharidein
              </Link>
            </div>

            <div className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-xs font-semibold text-[#5b4a2a]">
              <span className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#16a34a]" /> Own Manufacturing Plant
              </span>
              <span className="flex items-center gap-1.5">
                <img
                  src="/fssai-logo-color.png"
                  alt="FSSAI"
                  width="234"
                  height="80"
                  className="h-5 w-auto"
                />
                FSSAI Registered
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#16a34a]" /> Freshly Ground in Small Batches
              </span>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            {steps.map((s, i) => (
              <div
                key={s.title}
                className="bg-white rounded-2xl border border-[#eadfc8] p-6 shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300"
              >
                <div className="flex items-center justify-between">
                  <div className="w-12 h-12 rounded-xl bg-[#fbf7ef] border border-[#eadfc8] flex items-center justify-center">
                    <s.icon className="w-5 h-5 text-[#16a34a]" />
                  </div>
                  <span className="font-['Cormorant_Garamond'] text-3xl font-bold text-[#d4a437]/70">
                    0{i + 1}
                  </span>
                </div>
                <h3 className="mt-4 font-bold text-[#1a1a1a] text-[15px]">{s.title}</h3>
                <p className="mt-1.5 text-sm text-gray-500 leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
