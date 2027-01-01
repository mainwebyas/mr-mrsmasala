import { useState } from "react";
import {
  getProducts,
  productsCustomized,
  upsertProduct,
  deleteProduct,
  resetProducts,
  slugify,
  getCustomers,
  deleteCustomer,
  getReviews,
  deleteReview,
  getNewsletter,
  deleteSubscriber,
  getMessages,
  deleteMessage,
  exportAll,
} from "../adminStore";
import { formatDate } from "../store";
import { WEIGHT_VARIANTS, getVariants } from "../data";
import { SectionTitle, Empty, Btn, Field, inputCls, Stars } from "./admin-ui";

const CATS = ["Sabut Masale", "Pise Masale", "Blend", "Combo"];

const blankProduct = () => ({
  id: "p" + Date.now(),
  slug: "",
  name: "",
  englishName: "",
  hindiName: "",
  image: "",
  emoji: "🌿",
  accent: "#16a34a",
  tagline: "",
  shortDesc: "",
  description: "",
  benefits: [],
  variants: WEIGHT_VARIANTS.map((v) => ({ weight: v.weight, price: "", originalPrice: "" })),
  inStock: true,
  category: "Pise Masale",
});

export function ProductsTab({ refreshKey, bump }) {
  const [list, setList] = useState(getProducts);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(blankProduct());
  const [msg, setMsg] = useState("");

  const reload = () => {
    setList(getProducts());
    bump();
  };

  const startAdd = () => {
    setForm(blankProduct());
    setEditing("new");
    setMsg("");
  };

  const startEdit = (p) => {
    const variants = getVariants(p).map((v) => ({
      weight: String(v.weight || ""),
      price: String(v.price ?? ""),
      originalPrice: String(v.originalPrice ?? ""),
    }));
    setForm({
      ...p,
      englishName: p.englishName || "",
      emoji: p.emoji || "🌿",
      accent: p.accent || "#16a34a",
      benefits: Array.isArray(p.benefits) ? p.benefits : [],
      variants: variants.length ? variants : blankProduct().variants,
    });
    setEditing(p.id);
    setMsg("");
  };

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const setVariant = (idx, key, value) =>
    setForm((f) => ({
      ...f,
      variants: (f.variants || []).map((v, i) => (i === idx ? { ...v, [key]: value } : v)),
    }));

  const onImageFile = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => set("image", String(reader.result || ""));
    reader.readAsDataURL(file);
  };

  const save = (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setMsg("Product ka naam likho.");
      return;
    }
    const variants = (form.variants || []).map((v, i) => {
      const price = Number(v.price);
      const mrp = Number(v.originalPrice);
      return {
        weight: String(v.weight || "").trim() || `Pack ${i + 1}`,
        price,
        originalPrice: mrp > price ? mrp : price,
      };
    });
    if (!variants.length || variants.some((v) => !v.price || v.price <= 0)) {
      setMsg("Har pack size ka sahi price dalo.");
      return;
    }
    if (new Set(variants.map((v) => v.weight.toLowerCase())).size !== variants.length) {
      setMsg("Har pack size ka naam alag hona chahiye.");
      return;
    }
    const first = variants[0];
    const slugBase = form.slug.trim() || slugify(form.name);
    let slug = slugBase;
    let n = 2;
    while (list.some((x) => String(x.id) !== String(form.id) && x.slug === slug)) {
      slug = `${slugBase}-${n++}`;
    }
    const p = {
      id: form.id,
      slug,
      name: form.name.trim(),
      englishName: (form.englishName || "").trim(),
      hindiName: form.hindiName.trim(),
      image: form.image.trim(),
      emoji: (form.emoji || "🌿").trim() || "🌿",
      accent: (form.accent || "#16a34a").trim() || "#16a34a",
      tagline: form.tagline.trim(),
      shortDesc: form.shortDesc.trim(),
      description: form.description.trim(),
      benefits: Array.isArray(form.benefits)
        ? form.benefits
        : String(form.benefits || "")
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
      variants,
      price: first.price,
      originalPrice: first.originalPrice,
      weight: first.weight,
      inStock: !!form.inStock,
      category: form.category,
    };
    upsertProduct(p);
    setEditing(null);
    setMsg("");
    reload();
  };

  const del = (id, name) => {
    if (!window.confirm(`"${name}" delete karna hai?`)) return;
    deleteProduct(id);
    reload();
  };

  const toggleStock = (p) => {
    upsertProduct({ ...p, inStock: !p.inStock });
    reload();
  };

  return (
    <div key={refreshKey}>
      <SectionTitle
        title="Products"
        sub={
          productsCustomized()
            ? "Ye changes sirf is browser me dikh rahe hain. Live site ke liye catalog update deploy hota hai."
            : "Default catalog: Sabut Masale, Pise Masale, Blends aur Combos — har product 100g se 1kg tak."
        }
        right={
          <div className="flex gap-2">
            {productsCustomized() && (
              <Btn
                onClick={() => {
                  if (window.confirm("Saare product changes hatakar default wapas laana hai?")) {
                    resetProducts();
                    reload();
                  }
                }}
              >
                Reset Default
              </Btn>
            )}
            <Btn color="green" onClick={startAdd}>+ Add Product</Btn>
          </div>
        }
      />

      {editing && (
        <form onSubmit={save} className="bg-white rounded-2xl border border-gray-100 p-5 mb-5 space-y-4">
          <h3 className="font-bold text-[#1a1a1a]">{editing === "new" ? "Naya Product" : "Product Edit Karo"}</h3>
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Product Name *">
              <input value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Organic Haldi Powder" className={inputCls} />
            </Field>
            <Field label="Hindi Name">
              <input value={form.hindiName} onChange={(e) => set("hindiName", e.target.value)} placeholder="हल्दी पाउडर" className={inputCls} />
            </Field>
            <Field label="English Name (search ke liye)">
              <input value={form.englishName} onChange={(e) => set("englishName", e.target.value)} placeholder="Turmeric Powder" className={inputCls} />
            </Field>
            <Field label="Category">
              <select value={form.category} onChange={(e) => set("category", e.target.value)} className={inputCls}>
                {CATS.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </Field>
            <Field label="Emoji (photo na ho to visual ke liye)">
              <input value={form.emoji} onChange={(e) => set("emoji", e.target.value)} placeholder="🌶️" className={inputCls} />
            </Field>
            <Field label="Accent Color">
              <div className="flex items-center gap-2">
                <input type="color" value={form.accent || "#16a34a"} onChange={(e) => set("accent", e.target.value)} className="w-10 h-10 rounded-lg border border-gray-200 cursor-pointer" />
                <input value={form.accent} onChange={(e) => set("accent", e.target.value)} placeholder="#16a34a" className={inputCls} />
              </div>
            </Field>
            <Field label="Image URL">
              <input value={form.image} onChange={(e) => set("image", e.target.value)} placeholder="/image.jpeg ya https://..." className={inputCls} />
            </Field>
            <Field label="Ya photo upload karo">
              <input type="file" accept="image/*" onChange={(e) => onImageFile(e.target.files && e.target.files[0])} className="text-xs text-gray-500" />
            </Field>
            <div className="sm:col-span-2">
              <p className="text-xs font-semibold text-gray-600 mb-2">
                Weight / Pack Size aur Price * (100g se 1kg tak)
              </p>
              <div className="space-y-2">
                {(form.variants || []).map((v, idx) => (
                  <div key={idx} className="grid grid-cols-3 gap-2">
                    <input
                      value={v.weight}
                      onChange={(e) => setVariant(idx, "weight", e.target.value)}
                      placeholder="100g"
                      aria-label={`Pack ${idx + 1} weight`}
                      className={inputCls}
                    />
                    <input
                      value={v.price}
                      onChange={(e) => setVariant(idx, "price", e.target.value.replace(/\D/g, ""))}
                      placeholder="Price ₹"
                      inputMode="numeric"
                      aria-label={`Pack ${idx + 1} price`}
                      className={inputCls}
                    />
                    <input
                      value={v.originalPrice}
                      onChange={(e) => setVariant(idx, "originalPrice", e.target.value.replace(/\D/g, ""))}
                      placeholder="MRP ₹ (optional)"
                      inputMode="numeric"
                      aria-label={`Pack ${idx + 1} MRP`}
                      className={inputCls}
                    />
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-gray-400 mt-2">
                Har row: pack size (jaise 100g / 250g / 500g / 1kg ya 100g × 5), selling price, aur optional MRP.
              </p>
            </div>
          </div>
          {form.image && (
            <img src={form.image} alt="preview" className="w-20 h-20 object-contain bg-gray-50 border border-gray-100 rounded-xl" />
          )}
          <Field label="Tagline">
            <input value={form.tagline} onChange={(e) => set("tagline", e.target.value)} placeholder="Sona jaise shuddh organic haldi" className={inputCls} />
          </Field>
          <Field label="Short Description">
            <input value={form.shortDesc} onChange={(e) => set("shortDesc", e.target.value)} placeholder="Chhota intro..." className={inputCls} />
          </Field>
          <Field label="Full Description">
            <textarea value={form.description} onChange={(e) => set("description", e.target.value)} rows={3} placeholder="Poora detail..." className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm outline-none focus:border-[#16a34a] focus:ring-2 focus:ring-green-100 resize-none" />
          </Field>
          <Field label="Benefits (comma se alag karo)">
            <input
              value={Array.isArray(form.benefits) ? form.benefits.join(", ") : form.benefits}
              onChange={(e) => set("benefits", e.target.value)}
              placeholder="100% chemical-free, freshly ground"
              className={inputCls}
            />
          </Field>
          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input type="checkbox" checked={!!form.inStock} onChange={(e) => set("inStock", e.target.checked)} className="w-4 h-4 accent-[#16a34a]" />
            In Stock (site par dikhega)
          </label>
          {msg && <p className="text-xs text-red-600 bg-red-50 rounded-lg px-3 py-2">{msg}</p>}
          <div className="flex gap-2">
            <Btn color="green" type="submit">Save Product</Btn>
            <Btn onClick={() => setEditing(null)}>Cancel</Btn>
          </div>
        </form>
      )}

      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[640px]">
            <thead>
              <tr className="text-left text-[11px] uppercase tracking-wider text-gray-400 border-b border-gray-100">
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Stock</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {list.map((p) => (
                <tr key={p.id} className="border-b border-gray-50 last:border-0">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      {p.image ? (
                        <img src={p.image} alt="" className="w-10 h-10 object-contain bg-gray-50 rounded-lg border border-gray-100" />
                      ) : (
                        <span className="w-10 h-10 bg-gray-50 rounded-lg flex items-center justify-center">{p.emoji || "🌿"}</span>
                      )}
                      <span>
                        <span className="block font-semibold text-[#1a1a1a]">{p.name}</span>
                        <span className="block text-xs text-gray-400">/{p.slug}</span>
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-600">{p.category}</td>
                  <td className="px-4 py-3 font-bold text-[#1a1a1a]">
                    {(() => {
                      const prices = getVariants(p).map((v) => Number(v.price) || 0);
                      if (!prices.length) return "—";
                      const min = Math.min(...prices);
                      const max = Math.max(...prices);
                      return min === max ? `₹${min}` : `₹${min}–₹${max}`;
                    })()}
                    <span className="block text-[10px] font-medium text-gray-400">
                      {getVariants(p).map((v) => v.weight).join(" · ")}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => toggleStock(p)}
                      className={`text-[11px] font-bold px-3 py-1 rounded-full ${p.inStock ? "bg-green-100 text-green-700" : "bg-red-100 text-red-600"}`}
                    >
                      {p.inStock ? "In Stock" : "Out"}
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2 justify-end">
                      <Btn onClick={() => startEdit(p)}>Edit</Btn>
                      <Btn color="red" onClick={() => del(p.id, p.name)}>Delete</Btn>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function CustomersTab({ refreshKey, bump }) {
  const [list, setList] = useState(getCustomers);
  const [q, setQ] = useState("");

  const reload = () => {
    setList(getCustomers());
    bump();
  };

  const filtered = list.filter((c) => {
    const query = q.trim().toLowerCase();
    return !query || c.name.toLowerCase().includes(query) || c.mobile.includes(query);
  });

  const del = (mobile, name) => {
    if (!window.confirm(`${name} (${mobile}) ko customers se hatana hai?`)) return;
    deleteCustomer(mobile);
    reload();
  };

  return (
    <div key={refreshKey}>
      <SectionTitle
        title="Customers"
        sub={`${filtered.length} customers`}
        right={
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search naam / mobile"
            className="h-9 px-3 border border-gray-200 rounded-xl text-xs outline-none focus:border-[#16a34a] w-44 sm:w-56"
          />
        }
      />
      {filtered.length === 0 ? (
        <Empty text="Koi customer nahi mila." />
      ) : (
        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[620px]">
              <thead>
                <tr className="text-left text-[11px] uppercase tracking-wider text-gray-400 border-b border-gray-100">
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Orders</th>
                  <th className="px-4 py-3">Total Spent</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((c) => (
                  <tr key={c.mobile} className="border-b border-gray-50 last:border-0">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <span className="w-9 h-9 bg-[#16a34a] text-white rounded-full flex items-center justify-center text-sm font-bold">
                          {(c.name || "C").charAt(0).toUpperCase()}
                        </span>
                        <span>
                          <span className="block font-semibold text-[#1a1a1a]">{c.name}</span>
                          <span className="block text-xs text-gray-400">+91-{c.mobile}</span>
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-600">{c.orders}</td>
                    <td className="px-4 py-3 font-bold text-[#1a1a1a]">₹{c.spent.toLocaleString("en-IN")}</td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2 justify-end">
                        <a
                          href={`https://wa.me/91${c.mobile}?text=${encodeURIComponent(`Hi ${c.name}! Mr & Mrs Masala se bol rahe hain. 🙏`)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-4 py-2 rounded-xl text-xs font-bold bg-green-50 text-green-700 hover:bg-green-100"
                        >
                          WhatsApp
                        </a>
                        <Btn color="red" onClick={() => del(c.mobile, c.name)}>Delete</Btn>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export function ReviewsTab({ refreshKey, bump }) {
  const [list, setList] = useState(getReviews);

  const del = (id, name) => {
    if (!window.confirm(`${name} ka review delete karna hai?`)) return;
    deleteReview(id);
    setList(getReviews());
    bump();
  };

  return (
    <div key={refreshKey}>
      <SectionTitle title="Reviews" sub={`${list.length} customer reviews (site par sabse upar dikhte hain)`} />
      {list.length === 0 ? (
        <Empty text="Abhi koi customer review nahi hai." />
      ) : (
        <div className="grid md:grid-cols-2 gap-3">
          {list.map((r) => (
            <div key={r.id} className="bg-white rounded-2xl border border-gray-100 p-4">
              <Stars n={r.rating} />
              <p className="text-sm text-gray-600 italic mt-1">"{r.text}"</p>
              <div className="flex items-center justify-between mt-3">
                <span className="text-xs font-semibold text-gray-700">
                  {r.name} · {r.at ? formatDate(r.at) : ""}
                </span>
                <Btn color="red" onClick={() => del(r.id, r.name)}>Delete</Btn>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function NewsletterTab({ refreshKey, bump }) {
  const [list, setList] = useState(getNewsletter);

  const copyAll = async () => {
    try {
      await navigator.clipboard.writeText(list.join("\n"));
      alert(`${list.length} emails copy ho gaye!`);
    } catch (e) {
      alert("Copy nahi hua — manually select karo.");
    }
  };

  return (
    <div key={refreshKey}>
      <SectionTitle
        title="Newsletter"
        sub={`${list.length} subscribers`}
        right={list.length > 0 && <Btn color="green" onClick={copyAll}>Copy All Emails</Btn>}
      />
      {list.length === 0 ? (
        <Empty text="Koi subscriber nahi hai." />
      ) : (
        <div className="bg-white rounded-2xl border border-gray-100 divide-y divide-gray-50">
          {list.map((e) => (
            <div key={e} className="flex items-center justify-between px-4 py-3 text-sm">
              <span className="text-gray-700">{e}</span>
              <Btn
                color="red"
                onClick={() => {
                  deleteSubscriber(e);
                  setList(getNewsletter());
                  bump();
                }}
              >
                Delete
              </Btn>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function MessagesTab({ refreshKey, bump }) {
  const [list, setList] = useState(getMessages);

  return (
    <div key={refreshKey}>
      <SectionTitle title="Messages" sub={`${list.length} contact form messages`} />
      {list.length === 0 ? (
        <Empty text="Koi message nahi hai." />
      ) : (
        <div className="space-y-3">
          {list.map((m) => (
            <div key={m.at} className="bg-white rounded-2xl border border-gray-100 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                <span className="font-bold text-[#1a1a1a] text-sm">
                  {m.name} <span className="font-normal text-gray-400">· +91-{m.mobile}</span>
                </span>
                <span className="text-[11px] text-gray-400">{m.at ? formatDate(m.at) : ""}</span>
              </div>
              <p className="text-sm text-gray-600">{m.text}</p>
              <div className="flex gap-2 mt-3">
                <a
                  href={`https://wa.me/91${m.mobile}?text=${encodeURIComponent(`Hi ${m.name}! Mr & Mrs Masala se bol rahe hain. Aapke message ("${m.text}") ke jawab me...`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-green-50 text-green-700 hover:bg-green-100"
                >
                  Reply on WhatsApp
                </a>
                <Btn
                  color="red"
                  onClick={() => {
                    deleteMessage(m.at);
                    setList(getMessages());
                    bump();
                  }}
                >
                  Delete
                </Btn>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function SettingsTab({ bump }) {
  return (
    <div className="space-y-5">
      <SectionTitle title="Settings" sub="Admin PIN, backup aur data reset." />

      <div className="bg-white rounded-2xl border border-gray-100 p-5 max-w-md space-y-2">
        <h3 className="font-bold text-[#1a1a1a] text-sm">Admin Login Security</h3>
        <p className="text-xs text-gray-500 leading-relaxed">
          Dashboard login ke liye <b>Admin Access Code</b> use hota hai (aapko alag se diya gaya hai). Apna khud ka
          PIN set karne ke liye Vercel → Project → Settings → Environment Variables me <b>ADMIN_PIN</b> daalein aur
          redeploy karein — uske baad wahi PIN chalega.
        </p>
        <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 leading-relaxed">
          Access Code / PIN kisi ke saath share na karein — dashboard me customer ka naam, mobile aur address dikhta
          hai.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 p-5 max-w-md space-y-3">
        <h3 className="font-bold text-[#1a1a1a] text-sm">Backup & Reset</h3>
        <p className="text-xs text-gray-500">Poora data (orders, products, customers, reviews) JSON file me download karo.</p>
        <div className="flex flex-wrap gap-2">
          <Btn color="dark" onClick={exportAll}>Download Backup</Btn>
          <Btn
            onClick={() => {
              if (window.confirm("Products ko default par reset karna hai? Tumhare product changes hat jayenge.")) {
                resetProducts();
                bump();
                alert("Products reset ho gaye.");
              }
            }}
          >
            Reset Products
          </Btn>
        </div>
        <p className="text-[11px] text-gray-400 leading-relaxed">
          Note: Orders server se aate hain, isliye har phone/computer par same dikhte hain. Products, reviews,
          newsletter aur contact messages abhi isi browser me save hote hain.
        </p>
      </div>
    </div>
  );
}
