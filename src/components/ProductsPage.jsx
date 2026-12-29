import { useState, useMemo, useEffect } from "react";
import { Link, useSearchParams, useNavigate, useLocation } from "react-router-dom";
import { categories } from "../data";
import { getProducts } from "../adminStore";
import ProductCard from "./ProductCard";
import { Search, X } from "lucide-react";

const CAT_PARAM_MAP = { "single-spice": "Single Spice", blend: "Blend", combo: "Combo" };

function normalize(str) {
  return str.toLowerCase().replace(/aa/g, "a").replace(/ee/g, "i").replace(/\s+/g, "");
}

function discountPct(p) {
  return Number(p.originalPrice) > Number(p.price) ? 1 - p.price / p.originalPrice : 0;
}

export default function ProductsPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const isHome = location.pathname === "/";
  const urlSearch = searchParams.get("search") || "";
  const urlCategory = searchParams.get("category") || "";
  const mappedUrlCategory = urlCategory
    ? CAT_PARAM_MAP[urlCategory] || (categories.some((c) => c.filter === urlCategory) ? urlCategory : "All")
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

  const filtered = useMemo(() => {
    let list = getProducts();
    if (effectiveCategory !== "All") {
      list = list.filter((p) => p.category === effectiveCategory);
    }
    const q = query.trim().toLowerCase();
    if (q) {
      const qNorm = normalize(q);
      list = list.filter((p) => {
        const name = p.name.toLowerCase();
        const hindi = (p.hindiName || "").toLowerCase();
        const tag = (p.tagline || "").toLowerCase();
        const cat = (p.category || "").toLowerCase();
        return (
          name.includes(q) ||
          hindi.includes(q) ||
          tag.includes(q) ||
          cat.includes(q) ||
          normalize(p.name).includes(qNorm) ||
          normalize(p.hindiName || "").includes(qNorm)
        );
      });
    }
    const sorted = [...list];
    if (sort === "price-asc") sorted.sort((a, b) => a.price - b.price);
    else if (sort === "price-desc") sorted.sort((a, b) => b.price - a.price);
    else if (sort === "name") sorted.sort((a, b) => a.name.localeCompare(b.name));
    else if (sort === "discount") sorted.sort((a, b) => discountPct(b) - discountPct(a));
    return sorted;
  }, [effectiveCategory, query, sort]);

  const selectCategory = (filter) => {
    setActive(filter);
    const params = new URLSearchParams();
    if (filter !== "All") {
      params.set("category", filter === "Single Spice" ? "single-spice" : filter.toLowerCase());
    }
    if (query.trim()) params.set("search", query.trim());
    const qs = params.toString();
    navigate(qs ? `/products?${qs}` : "/products", { replace: true });
  };

  const clearFilters = () => {
    setQuery("");
    setActive("All");
    setSort("featured");
    navigate("/products", { replace: true });
  };

  return (
    <section className={`${isHome ? "py-10" : "pt-[136px] lg:pt-[160px] pb-10"} bg-white`} id="all-products">
      <div className="max-w-[1440px] mx-auto px-4">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <span className="text-[#16a34a] text-xs font-bold uppercase tracking-widest">100% Organic Range</span>
            <h2 className="font-['Cormorant_Garamond'] text-2xl md:text-3xl font-bold text-[#1a1a1a] mt-1">Best Seller’s Trending Product</h2>
          </div>
          <Link to="/recipes" className="hidden md:inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-[#1a1a1a] hover:text-[#16a34a]">
            Recipes Dekhein <span className="text-lg leading-none">→</span>
          </Link>
        </div>

        {/* Category tabs */}
        <div className="flex flex-wrap gap-2 mb-5 border-b border-gray-200 pb-3">
          {categories.map((cat) => (
            <button
              key={cat.filter}
              onClick={() => selectCategory(cat.filter)}
              className={`px-4 py-1.5 text-sm font-medium transition-all border-b-2 -mb-3.5 ${
                effectiveCategory === cat.filter
                  ? "border-[#16a34a] text-[#1a1a1a]"
                  : "border-transparent text-gray-500 hover:text-[#1a1a1a]"
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Search + sort toolbar */}
        <div className="flex flex-col sm:flex-row gap-3 mb-5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Masale search karein — jaise haldi, garam masala..."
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
            <option value="discount">Biggest Discount</option>
            <option value="name">Name (A–Z)</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 mb-4 text-sm text-gray-500">
          <p>
            {query.trim() || effectiveCategory !== "All" ? (
              <>
                <b className="text-[#1a1a1a]">{filtered.length}</b> product{filtered.length !== 1 ? "s" : ""} mile
                {query.trim() && (
                  <>
                    {" "}
                    for "<b className="text-[#1a1a1a]">{query.trim()}</b>"
                  </>
                )}
                {effectiveCategory !== "All" && <> · {effectiveCategory}</>}
              </>
            ) : (
              <>
                Showing <b className="text-[#1a1a1a]">{filtered.length}</b> products
              </>
            )}
          </p>
          {(query.trim() || effectiveCategory !== "All" || sort !== "featured") && (
            <button type="button" onClick={clearFilters} className="text-xs font-semibold text-[#16a34a] hover:underline">
              Filters hatao
            </button>
          )}
        </div>

        {/* Product Grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {filtered.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>

        {filtered.length === 0 && (
          <div className="text-center py-16">
            <p className="text-gray-500 text-lg">Koi product nahi mila {query.trim() ? `"${query.trim()}"` : "is category"} mein.</p>
            <button
              type="button"
              onClick={clearFilters}
              className="mt-4 px-6 py-2.5 bg-[#16a34a] hover:bg-[#15803d] text-white text-sm font-bold rounded-xl transition-colors"
            >
              Saare Products Dekhein
            </button>
          </div>
        )}

        {/* Promo Banners */}
        {filtered.length > 0 && (
          <div className="grid md:grid-cols-2 gap-4 mt-10">
            <Link to="/products?category=single-spice" className="relative bg-[#fef3c7] rounded-lg p-6 min-h-[140px] flex flex-col justify-center overflow-hidden group hover:shadow-md transition-shadow">
              <span className="text-xs font-bold tracking-widest text-[#92400e]">30% Off</span>
              <h4 className="font-bold text-[#78350f] text-lg leading-tight mt-1">Teekhi Lal Mirch</h4>
              <p className="text-xs text-[#92400e]/70 mt-1">100% Organic • 200g Pack</p>
              <span className="mt-3 inline-flex w-fit bg-[#1a1a1a] text-white text-xs font-bold px-4 py-1.5 rounded">SHOP NOW</span>
              <img src="/organicswaadproductmirchipowder.jpeg" alt="" loading="lazy" className="absolute right-0 bottom-0 w-28 h-28 object-contain opacity-90 group-hover:scale-105 transition-transform" />
            </Link>
            <Link to="/products?category=single-spice" className="relative bg-[#f3f4f6] rounded-lg p-6 min-h-[140px] flex flex-col justify-center overflow-hidden group hover:shadow-md transition-shadow">
              <span className="text-xs font-bold tracking-widest text-gray-500">30% Flat</span>
              <h4 className="font-bold text-[#1a1a1a] text-lg leading-tight mt-1">Fresh Dhaniya Powder</h4>
              <p className="text-xs text-gray-500 mt-1">Pesticide Free • 200g Pack</p>
              <span className="mt-3 inline-flex w-fit bg-[#1a1a1a] text-white text-xs font-bold px-4 py-1.5 rounded">VIEW MORE</span>
              <img src="/organicswaadproductimagedhaniyapowder.jpeg" alt="" loading="lazy" className="absolute right-0 bottom-0 w-28 h-28 object-contain opacity-90 group-hover:scale-105 transition-transform" />
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
