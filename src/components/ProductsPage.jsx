import { useState, useMemo, useEffect } from "react";
import { Link, useSearchParams, useNavigate, useLocation } from "react-router-dom";
import { categories, CATEGORY_META, getVariants, minProductPrice } from "../data";
import { getProducts } from "../adminStore";
import ProductCard from "./ProductCard";
import ProductVisual from "./ProductVisual";
import { Search, X, ArrowRight, Gift, Package, ShieldCheck, Truck } from "lucide-react";

const CAT_PARAM_MAP = {
  sabut: "Sabut Masale",
  pise: "Pise Masale",
  blend: "Blend",
  combo: "Combo",
  "single-spice": "Pise Masale",
  "whole-spice": "Sabut Masale",
};

const FILTER_TO_PARAM = {
  "Sabut Masale": "sabut",
  "Pise Masale": "pise",
  Blend: "blend",
  Combo: "combo",
};

const GROUP_ORDER = ["Sabut Masale", "Pise Masale", "Blend", "Combo"];
const HOME_LIMITS = { "Sabut Masale": 8, "Pise Masale": 8, Blend: 4, Combo: 4 };

function normalize(str) {
  return String(str || "").toLowerCase().replace(/aa/g, "a").replace(/ee/g, "i").replace(/\s+/g, "");
}

function discountPct(p) {
  const variants = getVariants(p);
  const v = variants[0];
  if (!v) return 0;
  return Number(v.originalPrice) > Number(v.price) ? 1 - v.price / v.originalPrice : 0;
}

function matchesQuery(p, query) {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const qNorm = normalize(q);
  const fields = [p.name, p.hindiName, p.englishName, p.tagline, p.category, p.shortDesc];
  return fields.some((f) => String(f || "").toLowerCase().includes(q) || normalize(f).includes(qNorm));
}

function filterAndSort(list, { category, query, sort }) {
  let out = list.slice();
  if (category !== "All") out = out.filter((p) => p.category === category);
  if (query.trim()) out = out.filter((p) => matchesQuery(p, query));
  if (sort === "price-asc") out.sort((a, b) => minProductPrice(a) - minProductPrice(b));
  else if (sort === "price-desc") out.sort((a, b) => minProductPrice(b) - minProductPrice(a));
  else if (sort === "name") out.sort((a, b) => a.name.localeCompare(b.name));
  else if (sort === "discount") out.sort((a, b) => discountPct(b) - discountPct(a));
  return out;
}

export default function ProductsPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const isHome = location.pathname === "/";
  const urlSearch = searchParams.get("search") || "";
  const urlCategory = searchParams.get("category") || "";
  const mappedUrlCategory = urlCategory
    ? CAT_PARAM_MAP[String(urlCategory).toLowerCase()] ||
      (categories.some((c) => c.filter === urlCategory) ? urlCategory : "All")
    : "All";

  const [active, setActive] = useState(mappedUrlCategory);
  const [query, setQuery] = useState(urlSearch);
  const [sort, setSort] = useState("featured");

  useEffect(() => {
    setActive(mappedUrlCategory);
  }, [mappedUrlCategory]);

  useEffect(() => {
    setQuery(urlSearch);
  }, [urlSearch]);

  const effectiveCategory = urlCategory ? mappedUrlCategory : active;

  const allProducts = useMemo(() => getProducts(), []);
  const counts = useMemo(() => {
    const map = { All: allProducts.length };
    for (const p of allProducts) map[p.category] = (map[p.category] || 0) + 1;
    return map;
  }, [allProducts]);

  const sabutCardProduct =
    allProducts.find((p) => p.slug === "sabut-lal-mirch") ||
    allProducts.find((p) => p.category === "Sabut Masale");
  const piseCardProduct =
    allProducts.find((p) => p.slug === "haldi-powder") ||
    allProducts.find((p) => p.category === "Pise Masale");

  const startingPrice = (category) => {
    const list = allProducts.filter((p) => p.category === category);
    if (!list.length) return 0;
    return Math.min(...list.map((p) => minProductPrice(p)));
  };

  const showingGroups = effectiveCategory === "All" && !query.trim();
  const hasFilters = Boolean(query.trim() || effectiveCategory !== "All" || sort !== "featured");

  const filtered = useMemo(
    () => filterAndSort(allProducts, { category: effectiveCategory, query, sort }),
    [allProducts, effectiveCategory, query, sort]
  );

  const groups = useMemo(() => {
    if (!showingGroups) return [];
    return GROUP_ORDER.map((category) => {
      const items = filterAndSort(allProducts, { category, query: "", sort });
      const limit = isHome ? HOME_LIMITS[category] || 8 : items.length;
      return {
        category,
        meta: CATEGORY_META[category],
        items,
        shown: items.slice(0, limit),
      };
    }).filter((g) => g.items.length > 0);
  }, [allProducts, showingGroups, sort, isHome]);

  const selectCategory = (filter) => {
    setActive(filter);
    const params = new URLSearchParams();
    if (filter !== "All") {
      params.set("category", FILTER_TO_PARAM[filter] || String(filter).toLowerCase());
    }
    if (query.trim()) params.set("search", query.trim());
    const qs = params.toString();
    navigate(qs ? `/products?${qs}` : "/products", { replace: true });
    if (isHome) {
      setTimeout(() => {
        document.getElementById("all-products")?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 60);
    }
  };

  const clearFilters = () => {
    setQuery("");
    setActive("All");
    setSort("featured");
    navigate("/products", { replace: true });
  };

  return (
    <section
      className={`${isHome ? "py-12" : "pt-[136px] lg:pt-[160px] pb-12"} bg-white`}
      id="all-products"
    >
      <div className="max-w-[1440px] mx-auto px-4">
        {/* Header */}
        {isHome ? (
          <div className="flex flex-wrap items-end justify-between gap-4 mb-7">
            <div>
              <span className="text-[#16a34a] text-xs font-bold uppercase tracking-[0.18em]">
                100% Pure Masala Collection
              </span>
              <h2 className="font-['Cormorant_Garamond'] text-3xl md:text-4xl font-bold text-[#1a1a1a] mt-1">
                Sabut Masale, Pise Masale &amp; Combo Packs
              </h2>
              <p className="text-sm text-gray-500 mt-2 max-w-2xl">
                {allProducts.length} products — har masala 100g se 1kg tak. Khade masale, taaza pise masale,
                signature blends aur value combo packs, sab ek jagah.
              </p>
            </div>
            <Link
              to="/products"
              className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#1a1a1a] hover:text-[#16a34a]"
            >
              Full Catalog Dekhein <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <div className="mb-8 max-w-3xl">
            <span className="text-[#16a34a] text-xs font-bold uppercase tracking-[0.18em]">
              100% Pure • FSSAI Certified
            </span>
            <h1 className="font-['Cormorant_Garamond'] text-4xl md:text-5xl font-bold text-[#1a1a1a] mt-2 leading-tight">
              Sabut se Pise tak — <span className="text-[#16a34a]">har zaike ka masala</span>
            </h1>
            <p className="text-sm md:text-[15px] text-gray-600 mt-3 leading-relaxed">
              Sabut Masale, Pise Masale, signature blends aur combo packs — sab 100g se 1kg tak.
              COD aur online payment (UPI / Card) dono available hain.
            </p>
          </div>
        )}

        {/* Sabut vs Pise — separate sides */}
        {showingGroups && (
          <div className="grid md:grid-cols-2 gap-4 mb-5">
            <Link
              to="/products?category=sabut"
              className="group relative overflow-hidden rounded-3xl border border-[#f0dfc4] bg-gradient-to-br from-[#fffaf2] via-[#fff7ed] to-[#fdebd3] p-5 sm:p-6 min-h-[190px] flex items-center justify-between gap-4 hover:shadow-xl transition-all"
            >
              <div className="relative z-10 max-w-[65%]">
                <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#b45309] bg-white/80 border border-[#f0dfc4] rounded-full px-2.5 py-1">
                  Whole Spices
                </span>
                <h3 className="font-['Cormorant_Garamond'] text-3xl sm:text-4xl font-bold text-[#3b2410] mt-2 leading-none">
                  Sabut Masale
                </h3>
                <p className="text-xs sm:text-sm text-[#7c5a35] mt-2 leading-relaxed">
                  Khade masale — tadke, achaar aur kadhayein ke liye.
                </p>
                <div className="flex flex-wrap items-center gap-2 mt-4 text-[11px] font-semibold">
                  <span className="bg-white/80 border border-[#f0dfc4] text-[#7c3a0a] px-2.5 py-1 rounded-full">
                    {counts["Sabut Masale"] || 0} products
                  </span>
                  <span className="bg-white/80 border border-[#f0dfc4] text-[#7c3a0a] px-2.5 py-1 rounded-full">
                    from ₹{startingPrice("Sabut Masale")}
                  </span>
                </div>
                <span className="inline-flex items-center gap-1.5 mt-4 text-xs font-bold text-[#92400e]">
                  Explore Sabut Masale
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </span>
              </div>
              <div className="relative w-28 h-28 sm:w-36 sm:h-36 rounded-2xl overflow-hidden border border-white/80 shadow-lg shrink-0 rotate-2 group-hover:rotate-0 transition-transform">
                <ProductVisual product={sabutCardProduct} emojiClassName="text-5xl sm:text-6xl" />
              </div>
            </Link>

            <Link
              to="/products?category=pise"
              className="group relative overflow-hidden rounded-3xl border border-[#cfe8d5] bg-gradient-to-br from-[#f8fdf8] via-[#f0fdf4] to-[#dcfce7] p-5 sm:p-6 min-h-[190px] flex items-center justify-between gap-4 hover:shadow-xl transition-all"
            >
              <div className="relative z-10 max-w-[65%]">
                <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#15803d] bg-white/80 border border-[#cfe8d5] rounded-full px-2.5 py-1">
                  Ground Spices
                </span>
                <h3 className="font-['Cormorant_Garamond'] text-3xl sm:text-4xl font-bold text-[#14351f] mt-2 leading-none">
                  Pise Masale
                </h3>
                <p className="text-xs sm:text-sm text-[#3f6b4c] mt-2 leading-relaxed">
                  Taaza peese masale — roz ki sabzi, dal aur tadke ke liye.
                </p>
                <div className="flex flex-wrap items-center gap-2 mt-4 text-[11px] font-semibold">
                  <span className="bg-white/80 border border-[#cfe8d5] text-[#166534] px-2.5 py-1 rounded-full">
                    {counts["Pise Masale"] || 0} products
                  </span>
                  <span className="bg-white/80 border border-[#cfe8d5] text-[#166534] px-2.5 py-1 rounded-full">
                    from ₹{startingPrice("Pise Masale")}
                  </span>
                </div>
                <span className="inline-flex items-center gap-1.5 mt-4 text-xs font-bold text-[#15803d]">
                  Explore Pise Masale
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </span>
              </div>
              <div className="relative w-28 h-28 sm:w-36 sm:h-36 rounded-2xl overflow-hidden border border-white/80 shadow-lg shrink-0 -rotate-2 group-hover:rotate-0 transition-transform bg-white">
                <ProductVisual product={piseCardProduct} imgClassName="w-full h-full object-contain p-2" emojiClassName="text-5xl sm:text-6xl" />
              </div>
            </Link>
          </div>
        )}

        {/* Combo strip */}
        {showingGroups && (
          <Link
            to="/products?category=combo"
            className="group flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#1a1a1a] text-white rounded-2xl px-5 sm:px-6 py-4 mb-8 hover:bg-black transition-colors"
          >
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                <Gift className="w-5 h-5 text-[#4ade80]" />
              </span>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#4ade80]">
                  Combo Packs
                </p>
                <p className="text-sm font-semibold leading-snug">
                  {counts.Combo || 0} curated bundles — alag-alag kharidne se behtar daam, 100g se 1kg packs tak.
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-white shrink-0">
              View Combos
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </span>
          </Link>
        )}

        {/* Category tabs */}
        <div className="flex gap-2 overflow-x-auto pb-1 mb-4 -mx-1 px-1">
          {categories.map((cat) => {
            const selected = effectiveCategory === cat.filter;
            return (
              <button
                key={cat.filter}
                type="button"
                onClick={() => selectCategory(cat.filter)}
                className={`shrink-0 inline-flex items-center gap-2 h-10 px-4 rounded-full border text-sm font-semibold transition-all ${
                  selected
                    ? "border-[#1a1a1a] bg-[#1a1a1a] text-white"
                    : "border-gray-200 bg-white text-gray-600 hover:border-[#16a34a] hover:text-[#16a34a]"
                }`}
              >
                {cat.name}
                <span
                  className={`text-[10px] font-bold rounded-full px-1.5 py-0.5 leading-none ${
                    selected ? "bg-white/15 text-white" : "bg-gray-100 text-gray-500"
                  }`}
                >
                  {counts[cat.filter] || 0}
                </span>
              </button>
            );
          })}
        </div>

        {/* Search + sort toolbar */}
        <div className="flex flex-col sm:flex-row gap-3 mb-5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Masale search karein — jaise haldi, jeera, dalchini, garam masala..."
              aria-label="Products search karein"
              className="w-full h-11 pl-10 pr-10 border border-gray-200 rounded-xl text-sm outline-none focus:border-[#16a34a] focus:ring-2 focus:ring-green-100"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Search clear karein"
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full hover:bg-gray-100"
              >
                <X className="w-4 h-4 text-gray-400" />
              </button>
            )}
          </div>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label="Products sort karein"
            className="h-11 px-4 border border-gray-200 rounded-xl text-sm text-gray-700 bg-white outline-none focus:border-[#16a34a] cursor-pointer"
          >
            <option value="featured">Sort: Featured</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="discount">Biggest Saving</option>
            <option value="name">Name (A–Z)</option>
          </select>
        </div>

        {/* Result meta */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-5 text-sm text-gray-500">
          <p>
            {query.trim() || effectiveCategory !== "All" ? (
              <>
                <b className="text-[#1a1a1a]">{filtered.length}</b> product{filtered.length !== 1 ? "s" : ""} mile
                {query.trim() && (
                  <>
                    {" "}
                    for &quot;<b className="text-[#1a1a1a]">{query.trim()}</b>&quot;
                  </>
                )}
                {effectiveCategory !== "All" && <> · {CATEGORY_META[effectiveCategory]?.name || effectiveCategory}</>}
              </>
            ) : (
              <>
                Showing <b className="text-[#1a1a1a]">{allProducts.length}</b> products across {GROUP_ORDER.length} categories
              </>
            )}
          </p>
          {hasFilters && (
            <button type="button" onClick={clearFilters} className="text-xs font-semibold text-[#16a34a] hover:underline">
              Filters hatao
            </button>
          )}
        </div>

        {/* Grouped sections (All + no search) OR single grid */}
        {showingGroups ? (
          <div>
            {groups.map((g) => (
              <div key={g.category} id={`section-${g.meta.param}`} className="mb-12 scroll-mt-40">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5 pb-4 border-b border-gray-100">
                  <div className="flex items-start gap-3">
                    <div
                      className="w-11 h-11 rounded-2xl flex items-center justify-center text-xl border shrink-0"
                      style={{ background: g.meta.tint, borderColor: `${g.meta.accent}33` }}
                    >
                      {g.meta.icon}
                    </div>
                    <div>
                      <p
                        className="text-[10px] font-bold uppercase tracking-[0.18em]"
                        style={{ color: g.meta.accent }}
                      >
                        {g.meta.english}
                      </p>
                      <h3 className="font-['Cormorant_Garamond'] text-2xl md:text-3xl font-bold text-[#1a1a1a] leading-tight">
                        {g.meta.name}{" "}
                        <span className="font-sans text-sm font-medium text-gray-400">
                          ({g.items.length})
                        </span>
                      </h3>
                      <p className="text-xs sm:text-sm text-gray-500 mt-1 max-w-2xl">{g.meta.blurb}</p>
                    </div>
                  </div>
                  {g.items.length > g.shown.length && (
                    <button
                      type="button"
                      onClick={() => selectCategory(g.category)}
                      className="hidden sm:inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#1a1a1a] hover:text-[#16a34a] shrink-0"
                    >
                      Saare {g.items.length} dekhein <ArrowRight className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
                  {g.shown.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>

                {g.items.length > g.shown.length && (
                  <div className="mt-5 text-center sm:hidden">
                    <button
                      type="button"
                      onClick={() => selectCategory(g.category)}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#1a1a1a] text-white text-xs font-bold"
                    >
                      Saare {g.items.length} {g.meta.name} dekhein <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {filtered.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}

        {!showingGroups && filtered.length === 0 && (
          <div className="text-center py-16">
            <p className="text-gray-500 text-lg">
              Koi product nahi mila {query.trim() ? `"${query.trim()}"` : "is category"} mein.
            </p>
            <button
              type="button"
              onClick={clearFilters}
              className="mt-4 px-6 py-2.5 bg-[#16a34a] hover:bg-[#15803d] text-white text-sm font-bold rounded-xl transition-colors"
            >
              Saare Products Dekhein
            </button>
          </div>
        )}

        {/* Service strip */}
        <div className="mt-10 grid sm:grid-cols-3 gap-3">
          <div className="flex items-start gap-3 rounded-2xl border border-gray-100 bg-[#fbfaf7] p-4">
            <div className="w-10 h-10 rounded-xl bg-white border border-gray-100 flex items-center justify-center shrink-0">
              <Package className="w-5 h-5 text-[#16a34a]" />
            </div>
            <div>
              <p className="text-sm font-bold text-[#1a1a1a]">100g se 1kg tak pack sizes</p>
              <p className="text-xs text-gray-500 mt-0.5">Har masala ke liye 4 convenient pack sizes.</p>
            </div>
          </div>
          <div className="flex items-start gap-3 rounded-2xl border border-gray-100 bg-[#fbfaf7] p-4">
            <div className="w-10 h-10 rounded-xl bg-white border border-gray-100 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5 text-[#16a34a]" />
            </div>
            <div>
              <p className="text-sm font-bold text-[#1a1a1a]">COD + Online Payment</p>
              <p className="text-xs text-gray-500 mt-0.5">Cash on Delivery, UPI, Card aur Razorpay available.</p>
            </div>
          </div>
          <div className="flex items-start gap-3 rounded-2xl border border-gray-100 bg-[#fbfaf7] p-4">
            <div className="w-10 h-10 rounded-xl bg-white border border-gray-100 flex items-center justify-center shrink-0">
              <Truck className="w-5 h-5 text-[#16a34a]" />
            </div>
            <div>
              <p className="text-sm font-bold text-[#1a1a1a]">Free delivery ₹499+</p>
              <p className="text-xs text-gray-500 mt-0.5">₹499 se zyada ke order par delivery free.</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
