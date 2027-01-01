import { useState } from "react";
import { Link } from "react-router-dom";
import { useCart, cartLineKey } from "../context/CartContext";
import { useWishlist } from "../context/WishlistContext";
import { CATEGORY_META, findVariant, getVariants } from "../data";
import ProductVisual from "./ProductVisual";
import { ShoppingCart, Heart, Minus, Plus, Check, MessageCircle, Eye, ShieldCheck } from "lucide-react";

export default function ProductCard({ product }) {
  const { addItem, items } = useCart();
  const { toggle, isLiked } = useWishlist();
  const variants = getVariants(product);
  const [selectedWeight, setSelectedWeight] = useState(variants[0]?.weight || product.weight || "");
  const [qty, setQty] = useState(1);
  const liked = isLiked(product.id);

  const variant = findVariant(product, selectedWeight) || variants[0] || { weight: product.weight, price: product.price, originalPrice: product.originalPrice };
  const meta = CATEGORY_META[product.category] || { name: product.category || "Masala" };
  const isCombo = product.category === "Combo";
  const inCart = items.some((i) => (i.key || cartLineKey(i.id, i.weight)) === cartLineKey(product.id, variant.weight));
  const price = Number(variant.price) || 0;
  const originalPrice = Number(variant.originalPrice) || price;
  const hasMrp = originalPrice > price;
  const discount = hasMrp ? Math.round((1 - price / originalPrice) * 100) : 0;
  const saveAmount = hasMrp ? originalPrice - price : 0;

  const whatsappUrl = `https://wa.me/919355701335?text=${encodeURIComponent(
    `Hi Mr & Mrs Masala! 👋\n\nMujhe yeh order karna hai:\n\n*${product.name}* (${product.hindiName})\nQuantity: ${qty}\nPrice: ₹${price} x ${qty} = ₹${price * qty}\nPack size: ${variant.weight}\n\nKripya delivery details bhejen. 🙏`
  )}`;

  return (
    <div className="group bg-white border border-[#ece7dd] overflow-hidden hover:shadow-xl hover:border-[#d8cfbf] transition-all duration-300 flex flex-col rounded-2xl">
      {/* Image */}
      <Link to={`/product/${product.slug}`} className="block relative">
        <div
          className={`relative aspect-square flex items-center justify-center overflow-hidden ${
            product.image ? "bg-[#fbfaf7] p-5 sm:p-6" : "bg-[#fbfaf7]"
          }`}
        >
          {product.image ? (
            <img
              src={product.image}
              alt={product.name}
              loading="lazy"
              decoding="async"
              className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-500"
            />
          ) : (
            <div className="w-full h-full group-hover:scale-105 transition-transform duration-500">
              <ProductVisual product={product} emojiClassName="text-5xl sm:text-6xl" />
            </div>
          )}

          {discount > 0 && (
            <div className="absolute top-3 left-3 bg-[#e53935] text-white text-[10px] font-bold px-2 py-1 leading-none rounded-md shadow-sm">
              -{discount}%
            </div>
          )}

          <button
            onClick={(e) => {
              e.preventDefault();
              toggle(product);
            }}
            className="absolute top-3 right-3 w-7 h-7 bg-white rounded-full shadow flex items-center justify-center hover:bg-gray-50 transition-colors"
            aria-label={`${product.name} wishlist`}
          >
            <Heart className={`w-3.5 h-3.5 ${liked ? "fill-[#e53935] text-[#e53935]" : "text-gray-400"}`} />
          </button>

          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/5 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100 pointer-events-none">
            <span className="bg-white text-[#1a1a1a] text-xs font-semibold px-4 py-1.5 rounded-full shadow flex items-center gap-1.5">
              <Eye className="w-3.5 h-3.5" /> Quick Shop
            </span>
          </div>
        </div>
      </Link>

      {/* Info */}
      <div className="p-3 sm:p-3.5 flex-1 flex flex-col">
        <p className="text-[10px] tracking-[0.14em] uppercase text-gray-400 font-semibold">
          {meta.name}
        </p>
        <Link to={`/product/${product.slug}`}>
          <h3 className="font-semibold text-[#1a1a1a] text-[13px] sm:text-sm leading-snug mt-1 group-hover:text-[#16a34a] transition-colors line-clamp-2 min-h-[36px]">
            {product.name}
          </h3>
        </Link>

        {/* Weight / pack size selector */}
        <div className={`grid gap-1 mt-2 ${isCombo ? "grid-cols-2" : "grid-cols-4"}`} role="group" aria-label={`${product.name} pack size`}>
          {variants.map((v) => {
            const selected = v.weight === variant.weight;
            return (
              <button
                key={v.weight}
                type="button"
                onClick={() => setSelectedWeight(v.weight)}
                aria-pressed={selected}
                className={`h-7 px-1 rounded-md border text-[10px] font-semibold leading-none whitespace-nowrap transition-colors ${
                  selected
                    ? "border-[#1a1a1a] bg-[#1a1a1a] text-white"
                    : "border-gray-200 bg-white text-gray-500 hover:border-[#16a34a] hover:text-[#16a34a]"
                }`}
              >
                {v.weight}
              </button>
            );
          })}
        </div>

        {/* Price */}
        <div className="flex items-baseline gap-2 mt-2.5 flex-wrap">
          <span className="text-lg font-bold text-[#1a1a1a] leading-none">₹{price}</span>
          {hasMrp && <span className="text-xs text-gray-400 line-through">₹{originalPrice}</span>}
        </div>

        {/* Trust + saving */}
        <div className="flex flex-wrap items-center gap-1.5 mt-2">
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#166534] bg-green-50 border border-green-100 rounded-full px-2 py-0.5">
            <ShieldCheck className="w-3 h-3" /> 100% Pure
          </span>
          {hasMrp && (
            <span className="text-[10px] font-bold text-[#16a34a]">Save ₹{saveAmount}</span>
          )}
        </div>

        {/* Quantity + Add to Cart */}
        <div className="flex items-center gap-1.5 mt-3">
          <div className="flex items-center border border-gray-200 rounded-lg overflow-hidden h-8 shrink-0">
            <button
              type="button"
              onClick={() => setQty(Math.max(1, qty - 1))}
              className="w-6 sm:w-7 h-full flex items-center justify-center hover:bg-gray-50"
              aria-label="Quantity kam karein"
            >
              <Minus className="w-3 h-3 text-gray-500" />
            </button>
            <span className="w-6 sm:w-7 h-full flex items-center justify-center text-xs font-semibold text-[#1a1a1a] border-x border-gray-100">
              {qty}
            </span>
            <button
              type="button"
              onClick={() => setQty(qty + 1)}
              className="w-6 sm:w-7 h-full flex items-center justify-center hover:bg-gray-50"
              aria-label="Quantity badhayein"
            >
              <Plus className="w-3 h-3 text-gray-500" />
            </button>
          </div>
          <button
            type="button"
            onClick={() => addItem(product, qty, variant)}
            className={`flex-1 min-w-0 flex items-center justify-center gap-1 py-2 px-1 text-[11px] sm:text-xs font-semibold transition-all h-8 rounded-lg ${
              inCart
                ? "bg-[#f0fdf4] text-[#16a34a] border border-[#bbf7d0]"
                : "bg-[#1a1a1a] text-white hover:bg-black"
            }`}
          >
            {inCart ? <Check className="w-3 h-3 shrink-0" /> : <ShoppingCart className="w-3 h-3 shrink-0" />}
            <span className="truncate">{inCart ? "Added" : "Add to Cart"}</span>
          </button>
        </div>

        {/* WhatsApp */}
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2 flex items-center justify-center gap-1 w-full py-1.5 rounded-lg text-[11px] font-medium border border-gray-200 text-[#1a1a1a] hover:bg-gray-50 transition-all"
        >
          <MessageCircle className="w-3 h-3" /> WhatsApp
        </a>
      </div>
    </div>
  );
}
