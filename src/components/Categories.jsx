import { Link } from "react-router-dom";
import useScrollReveal from "../hooks/useScrollReveal";
import { CATEGORY_META, minProductPrice } from "../data";
import { getProducts } from "../adminStore";
import ProductVisual from "./ProductVisual";
import { ArrowRight } from "lucide-react";

const CATEGORY_ORDER = ["Sabut Masale", "Pise Masale", "Blend", "Combo"];
const REPRESENTATIVE = {
  "Sabut Masale": "sabut-lal-mirch",
  "Pise Masale": "haldi-powder",
  Blend: "garam-masala",
  Combo: "combo-set",
};

export default function Categories() {
  const ref = useScrollReveal();
  const products = getProducts();
  const cards = CATEGORY_ORDER.map((category) => {
    const meta = CATEGORY_META[category];
    const items = products.filter((p) => p.category === category);
    return {
      category,
      meta,
      count: items.length,
      from: items.length ? Math.min(...items.map((p) => minProductPrice(p))) : 0,
      product: products.find((p) => p.slug === REPRESENTATIVE[category]) || items[0],
    };
  });

  return (
    <section id="categories" className="py-12 bg-[#fbfaf7] border-y border-[#eee8dc]">
      <div ref={ref} className="reveal max-w-[1440px] mx-auto px-4">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-[#16a34a] text-xs font-bold uppercase tracking-[0.18em]">
              Shop by Category
            </span>
            <h2 className="font-['Cormorant_Garamond'] text-3xl md:text-4xl font-bold text-[#1a1a1a] mt-1">
              Sabut, Pise, Blends aur Combos
            </h2>
            <p className="text-sm text-gray-500 mt-2 max-w-2xl">
              Har category me 100g se 1kg tak pack sizes — apni rasoi ke hisaab se size chunein.
            </p>
          </div>
          <Link
            to="/products"
            className="hidden md:inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#1a1a1a] hover:text-[#16a34a]"
          >
            View All <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
          {cards.map(({ category, meta, count, from, product }) => (
            <Link
              key={category}
              to={`/products?category=${meta.param}`}
              className="group rounded-3xl border bg-white overflow-hidden hover:shadow-xl transition-all duration-300 flex flex-col"
              style={{ borderColor: `${meta.accent}26` }}
            >
              <div
                className="relative aspect-[4/3] overflow-hidden"
                style={{ background: `linear-gradient(145deg, ${meta.tint} 0%, #ffffff 100%)` }}
              >
                <ProductVisual
                  product={product}
                  imgClassName="w-full h-full object-contain p-4 group-hover:scale-105 transition-transform duration-500"
                  emojiClassName="text-6xl group-hover:scale-105 transition-transform duration-500"
                />
                <span
                  className="absolute top-3 left-3 text-[10px] font-bold uppercase tracking-[0.14em] px-2.5 py-1 rounded-full bg-white/90 border"
                  style={{ color: meta.accent, borderColor: `${meta.accent}30` }}
                >
                  {meta.english}
                </span>
              </div>
              <div className="p-4 flex-1 flex flex-col">
                <h3
                  className="font-['Cormorant_Garamond'] text-2xl font-bold leading-none text-[#1a1a1a] group-hover:text-[#16a34a] transition-colors"
                >
                  {meta.name}
                </h3>
                <p className="text-xs text-gray-500 mt-2 leading-relaxed line-clamp-2">{meta.blurb}</p>
                <div className="flex items-center justify-between gap-2 mt-4 pt-3 border-t border-gray-100">
                  <span className="text-[11px] font-semibold text-gray-500">
                    {count} products
                  </span>
                  <span className="text-[11px] font-bold" style={{ color: meta.accent }}>
                    from ₹{from}
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
