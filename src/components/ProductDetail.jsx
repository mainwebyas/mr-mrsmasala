import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { useCart, cartLineKey } from "../context/CartContext";
import { getProducts } from "../adminStore";
import { CATEGORY_META, findVariant, getVariants } from "../data";
import ProductCard from "./ProductCard";
import ProductVisual from "./ProductVisual";
import PincodeCheck from "./PincodeCheck";
import {
  ShoppingCart,
  ArrowLeft,
  Plus,
  Minus,
  Check,
  Truck,
  ShieldCheck,
  Leaf,
  Cog,
  BadgeCheck,
  ChefHat,
  PackageCheck,
  Sparkles,
} from "lucide-react";

const BADGES_BY_CATEGORY = {
  "Sabut Masale": [
    { icon: Leaf, label: "100% Pure" },
    { icon: PackageCheck, label: "Whole Spices" },
    { icon: BadgeCheck, label: "FSSAI Certified" },
    { icon: ShieldCheck, label: "No Artificial Colour" },
  ],
  "Pise Masale": [
    { icon: Leaf, label: "100% Pure" },
    { icon: Cog, label: "Small Batch Grinding" },
    { icon: BadgeCheck, label: "FSSAI Certified" },
    { icon: ShieldCheck, label: "No Artificial Colour" },
  ],
  Blend: [
    { icon: Leaf, label: "100% Pure" },
    { icon: Cog, label: "Small Batch Blending" },
    { icon: BadgeCheck, label: "FSSAI Certified" },
    { icon: ShieldCheck, label: "No Added Colour" },
  ],
  Combo: [
    { icon: Leaf, label: "100% Pure" },
    { icon: Sparkles, label: "Curated Bundle" },
    { icon: BadgeCheck, label: "FSSAI Certified" },
    { icon: PackageCheck, label: "Zip-lock Freshness" },
  ],
};

const USAGE_BY_CATEGORY = {
  "Sabut Masale":
    "Tadke ke liye garam tel/ghee me daal kar halka bhunein. Biryani, pulao ya gravy me tadke ke saath use karein; ghar par taaza powder chahiye to halka bhun kar pees lein.",
  "Pise Masale":
    "½–1 chammach per dish, swad anusar. Tadka ya gravy me daalne se pehle halka sa bhunein — khushboo double ho jaati hai.",
  Blend:
    "1–2 chammach per dish, swad anusar. Sabzi ya gravy ke end me daal kar 2–3 minute dhimmi aanch par pakayein taaki masala khul jaye.",
  Combo:
    "Har pack ko apni zaroorat ke hisaab se use karein. Combo ka pack size upar se chunein — 100g starter packs se 1kg family packs tak.",
};

export default function ProductDetail() {
  const { slug } = useParams();
  const product = getProducts().find((p) => p.slug === slug);
  const { addItem, items } = useCart();
  const variants = product ? getVariants(product) : [];
  const [selectedWeight, setSelectedWeight] = useState(variants[0]?.weight || "");
  const [qty, setQty] = useState(1);

  useEffect(() => {
    if (!product) return;
    setSelectedWeight(getVariants(product)[0]?.weight || "");
    setQty(1);
  }, [slug]);

  useEffect(() => {
    if (!product) return;
    const variantList = getVariants(product);
    const range = variantList.length > 1 ? `${variantList[0].weight}–${variantList[variantList.length - 1].weight}` : product.weight || "";
    document.title = `${product.name} — 100% Pure | Mr & Mrs Masala`;
    const meta = document.querySelector('meta[name="description"]');
    const prev = meta ? meta.getAttribute("content") : null;
    if (meta) {
      meta.setAttribute(
        "content",
        `${product.name} (${range}) — ${product.tagline}. 100% pure aur FSSAI certified masala, 100g se 1kg packs tak.`
      );
    }
    return () => {
      if (meta && prev !== null) meta.setAttribute("content", prev);
    };
  }, [slug]);

  if (!product) {
    return (
      <section className="min-h-screen bg-white pt-[136px] lg:pt-[158px] flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">Product Not Found</h1>
          <Link to="/products" className="text-green-600 hover:underline">← Wapas Products Pe Jao</Link>
        </div>
      </section>
    );
  }

  const variant = findVariant(product, selectedWeight) || variants[0] || { weight: product.weight, price: product.price, originalPrice: product.originalPrice };
  const meta = CATEGORY_META[product.category] || { name: product.category || "Masala" };
  const isCombo = product.category === "Combo";
  const price = Number(variant.price) || 0;
  const originalPrice = Number(variant.originalPrice) || price;
  const hasMrp = originalPrice > price;
  const discount = hasMrp ? Math.round((1 - price / originalPrice) * 100) : 0;
  const total = price * qty;
  const inCart = items.some((i) => (i.key || cartLineKey(i.id, i.weight)) === cartLineKey(product.id, variant.weight));

  const allProducts = getProducts();
  const related = allProducts
    .filter((p) => p.slug !== product.slug)
    .sort((a, b) => Number(b.category === product.category) - Number(a.category === product.category))
    .slice(0, 4);

  const whatsappUrl = `https://wa.me/919355701335?text=${encodeURIComponent(
    `Hi Mr & Mrs Masala! 👋\n\nMujhe yeh order karna hai:\n\n*${product.name}* (${product.hindiName})\nQuantity: ${qty}\nPrice: ₹${price} x ${qty} = ₹${total}\nPack size: ${variant.weight}\n\nKripya delivery details bhejen. 🙏`
  )}`;

  const purityBadges = BADGES_BY_CATEGORY[product.category] || BADGES_BY_CATEGORY["Pise Masale"];
  const usageText = USAGE_BY_CATEGORY[product.category] || USAGE_BY_CATEGORY["Pise Masale"];

  return (
    <section className="min-h-screen bg-white pt-[136px] lg:pt-[158px] pb-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <Link
          to="/products"
          className="inline-flex items-center gap-2 text-gray-400 hover:text-green-600 transition-colors mb-8 text-sm group"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          Wapas Products Pe
        </Link>

        <div className="grid md:grid-cols-2 gap-10 lg:gap-16 items-start">
          <div className="relative md:sticky md:top-[170px]">
            {discount > 0 && (
              <div className="absolute top-3 right-3 z-10 bg-green-600 text-white text-sm font-bold px-4 py-1.5 rounded-full shadow-md">
                {discount}% OFF
              </div>
            )}
            <div
              className={`rounded-3xl border border-gray-100 overflow-hidden ${
                product.image
                  ? "bg-gradient-to-br from-gray-50 to-green-50/30 p-8 sm:p-12 flex items-center justify-center"
                  : "bg-[#fbfaf7]"
              }`}
            >
              {product.image ? (
                <img
                  src={product.image}
                  alt={product.name}
                  decoding="async"
                  className="w-full max-w-[280px] h-auto object-contain animate-float"
                />
              ) : (
                <div className="w-full aspect-square">
                  <ProductVisual product={product} emojiClassName="text-[7rem] sm:text-[9rem]" />
                </div>
              )}
            </div>
            <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2">
              {purityBadges.map((b) => (
                <div
                  key={b.label}
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-green-100 bg-green-50/60 px-2.5 py-2 text-[11px] font-semibold text-green-800 text-center"
                >
                  <b.icon className="w-3.5 h-3.5 text-[#16a34a] flex-shrink-0" />
                  {b.label}
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-6">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-3">
                <span className="inline-block bg-green-50 text-green-700 text-xs font-semibold px-3 py-1.5 rounded-full border border-green-200 uppercase tracking-wider">
                  {meta.name}
                </span>
                <span className="text-[11px] font-medium text-gray-400">{meta.english}</span>
              </div>
              <h1 className="font-['Cormorant_Garamond'] text-4xl sm:text-5xl font-bold text-gray-900 leading-tight">
                {product.name}
              </h1>
              <p className="text-lg text-gray-400 mt-1">{product.hindiName}</p>
              <p className="text-green-600 font-medium mt-2 text-lg">{product.tagline}</p>
            </div>

            <div className="flex items-baseline gap-3 flex-wrap">
              <span className="text-4xl font-bold text-green-700">₹{price}</span>
              {hasMrp && <span className="text-lg text-gray-400 line-through">₹{originalPrice}</span>}
              {hasMrp && (
                <span className="bg-green-100 text-green-700 text-sm font-bold px-3 py-1 rounded-full">
                  Save ₹{originalPrice - price}
                </span>
              )}
            </div>

            <p className="text-gray-600 leading-relaxed text-[15px]">{product.description}</p>

            <div className="flex flex-wrap gap-2">
              {(product.benefits || []).map((b, i) => (
                <span key={i} className="flex items-center gap-1.5 bg-gray-50 text-gray-600 text-sm px-4 py-2 rounded-full border border-gray-100">
                  <Check className="w-3.5 h-3.5 text-green-600 flex-shrink-0" />
                  {b}
                </span>
              ))}
            </div>

            {/* Pack size selector — 100g se 1kg tak */}
            <div>
              <div className="flex items-center justify-between gap-3 mb-2">
                <span className="text-sm font-semibold text-gray-800">Pack Size chunein</span>
                {product.inStock === false ? (
                  <span className="bg-red-50 text-red-600 border border-red-100 px-3 py-1 rounded-full text-xs font-semibold">
                    Out of Stock
                  </span>
                ) : (
                  <span className="bg-green-50 text-green-700 border border-green-100 px-3 py-1 rounded-full text-xs font-semibold">
                    In Stock
                  </span>
                )}
              </div>
              <div className={`grid gap-2 ${isCombo ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-4"}`}>
                {variants.map((v) => {
                  const selected = v.weight === variant.weight;
                  return (
                    <button
                      key={v.weight}
                      type="button"
                      onClick={() => setSelectedWeight(v.weight)}
                      aria-pressed={selected}
                      className={`rounded-xl border px-3 py-2.5 text-left transition-all ${
                        selected
                          ? "border-[#16a34a] bg-green-50 text-[#166534] shadow-sm"
                          : "border-gray-200 bg-white text-gray-600 hover:border-[#16a34a]"
                      }`}
                    >
                      <span className="block text-xs font-bold whitespace-nowrap">{v.weight}</span>
                      <span className="block text-[11px] font-medium opacity-75 mt-0.5">₹{v.price}</span>
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] text-gray-400 mt-2">Har masala 100g, 250g, 500g aur 1kg pack me available hai. Combo packs me har spice ka yahi pack size hota hai.</p>
            </div>

            <div className="flex items-center gap-4 pt-2">
              <div className="flex items-center border border-gray-200 rounded-xl overflow-hidden">
                <button
                  onClick={() => setQty(Math.max(1, qty - 1))}
                  className="px-4 py-3 hover:bg-gray-50 transition-colors"
                  aria-label="Quantity kam karein"
                >
                  <Minus className="w-4 h-4 text-gray-600" />
                </button>
                <span className="px-5 font-semibold text-gray-900 min-w-[48px] text-center border-x border-gray-100">{qty}</span>
                <button
                  onClick={() => setQty(qty + 1)}
                  className="px-4 py-3 hover:bg-gray-50 transition-colors"
                  aria-label="Quantity badhayein"
                >
                  <Plus className="w-4 h-4 text-gray-600" />
                </button>
              </div>

              <button
                onClick={() => addItem(product, qty, variant)}
                disabled={product.inStock === false}
                className={`flex-1 flex items-center justify-center gap-2.5 py-3.5 px-3 rounded-xl font-semibold transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed ${
                  inCart
                    ? "bg-green-50 text-green-700 border border-green-200"
                    : "bg-green-600 text-white hover:bg-green-700 shadow-md shadow-green-200 hover:shadow-lg"
                }`}
              >
                {inCart ? <Check className="w-5 h-5" /> : <ShoppingCart className="w-5 h-5" />}
                {inCart ? "Cart Mein Hai" : `Add to Cart — ₹${total}`}
              </button>
            </div>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2.5 w-full py-3.5 rounded-xl font-semibold border-2 border-green-200 text-green-700 hover:bg-green-50 hover:border-green-300 transition-all duration-200"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
              </svg>
              WhatsApp Pe Order Karo — ₹{total}
            </a>

            <PincodeCheck />

            <div className="grid sm:grid-cols-2 gap-3">
              <div className="rounded-2xl border border-gray-100 p-4">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#16a34a]">
                  <ChefHat className="w-4 h-4" /> Kaise Use Karein
                </div>
                <p className="text-sm text-gray-500 mt-2 leading-relaxed">{usageText}</p>
              </div>
              <div className="rounded-2xl border border-gray-100 p-4">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#8a6a2f]">
                  <PackageCheck className="w-4 h-4" /> Storage Tips
                </div>
                <p className="text-sm text-gray-500 mt-2 leading-relaxed">
                  Airtight dabbe me thandi aur sookhi jagah par rakhein. Har baar sookhe chammach se
                  nikalein taaki freshness bani rahe.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-2">
              <div className="flex flex-col items-center gap-2 text-center">
                <div className="w-10 h-10 bg-green-50 rounded-xl flex items-center justify-center">
                  <Truck className="w-5 h-5 text-green-600" />
                </div>
                <span className="text-xs text-gray-500 font-medium">Free Delivery ₹499+</span>
              </div>
              <div className="flex flex-col items-center gap-2 text-center">
                <div className="w-10 h-10 bg-green-50 rounded-xl flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5 text-green-600" />
                </div>
                <span className="text-xs text-gray-500 font-medium">Secure Payments</span>
              </div>
              <div className="flex flex-col items-center gap-2 text-center">
                <div className="w-10 h-10 bg-green-50 rounded-xl flex items-center justify-center">
                  <Leaf className="w-5 h-5 text-green-600" />
                </div>
                <span className="text-xs text-gray-500 font-medium">100% Pure</span>
              </div>
            </div>
          </div>
        </div>

        {related.length > 0 && (
          <div className="mt-16 pt-10 border-t border-gray-100">
            <div className="flex items-end justify-between gap-4 mb-6">
              <div>
                <span className="text-[#16a34a] text-xs font-bold uppercase tracking-widest">Aur Bhi Try Karein</span>
                <h2 className="font-['Cormorant_Garamond'] text-2xl md:text-3xl font-bold text-[#1a1a1a] mt-1">
                  Aapko ye bhi pasand aa sakte hain
                </h2>
              </div>
              <Link to="/products" className="hidden sm:inline-flex text-xs font-bold uppercase tracking-wider text-[#1a1a1a] hover:text-[#16a34a]">
                View All →
              </Link>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {related.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
