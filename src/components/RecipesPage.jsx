import { useState } from "react";
import { Link } from "react-router-dom";
import { Clock, Users, ChevronDown, ChevronUp, ShoppingBag, Check, Lightbulb, ArrowRight, UtensilsCrossed } from "lucide-react";
import { useCart } from "../context/CartContext";
import { getProducts } from "../adminStore";

const recipes = [
  {
    id: "paneer-butter-masala",
    title: "Paneer Butter Masala",
    tag: "Main Course",
    time: "30 min",
    serves: "2–3 log",
    desc: "Creamy, rich aur restaurant jaisa swad — ghar ke kitchen me, hamare shuddh masalon ke saath.",
    ingredients: [
      { name: "Organic Haldi Powder", slug: "haldi-powder" },
      { name: "Organic Lal Mirch Powder", slug: "lal-mirch-powder" },
      { name: "Organic Dhaniya Powder", slug: "dhaniya-powder" },
      { name: "Organic Garam Masala", slug: "garam-masala" },
      { name: "Paneer 250g" },
      { name: "Butter, cream, tomato purée" },
    ],
    steps: [
      "Pan me butter garam karke adrak-lehsun paste halka sa bhunein.",
      "Tomato purée, haldi, lal mirch aur dhaniya powder daal kar 5–7 minute pakayein.",
      "Paneer cubes aur garam masala daalein, 5 minute dheemi aanch par dhak kar pakayein.",
      "Cream daal kar mix karein — garam garam roti ya naan ke saath serve karein.",
    ],
  },
  {
    id: "dal-tadka",
    title: "Ghar Jaisi Dal Tadka",
    tag: "Daily Dal",
    time: "25 min",
    serves: "3–4 log",
    desc: "Har ghar ki pasand — jeere ka tadka aur shuddh masalon ka swad, ek hi plate me.",
    ingredients: [
      { name: "Organic Haldi Powder", slug: "haldi-powder" },
      { name: "Organic Jeera Powder", slug: "jeera-powder" },
      { name: "Organic Lal Mirch Powder", slug: "lal-mirch-powder" },
      { name: "Organic Dhaniya Powder", slug: "dhaniya-powder" },
      { name: "Toor / Moong dal 1 cup" },
      { name: "Ghee, hing, lehsun" },
    ],
    steps: [
      "Dal ko dhokar pressure cooker me haldi aur namak ke saath 3–4 whistle tak pakayein.",
      "Kadhai me ghee garam karein — jeera, hing aur lehsun daal kar tadka lagayein.",
      "Lal mirch aur dhaniya powder daal kar 10 second bhunein, phir dal daalein.",
      "5 minute ubaal aane dein — dhaniya patte se garnish karke serve karein.",
    ],
  },
  {
    id: "haldi-doodh",
    title: "Kashmiri Haldi Doodh",
    tag: "Health Drink",
    time: "8 min",
    serves: "1–2 log",
    desc: "Sardi ho ya thakan — ek cup garam haldi doodh se din turant better ho jata hai.",
    ingredients: [
      { name: "Organic Haldi Powder", slug: "haldi-powder" },
      { name: "Doodh 2 cups" },
      { name: "Kali mirch ek chutki" },
      { name: "Shahad ya gud (swad anusar)" },
    ],
    steps: [
      "Doodh ko medium flame par garam karein.",
      "Usme ½ chammach haldi aur ek chutki kali mirch daal kar 3–4 minute ubaalein.",
      "Aanch se utaar kar thoda thanda karein, phir shahad ya gud milayein.",
      "Garam-garam piyein — raat ko peene se neend bhi achhi aati hai.",
    ],
  },
  {
    id: "veg-biryani",
    title: "Masala Veg Biryani",
    tag: "Special Dinner",
    time: "40 min",
    serves: "3–4 log",
    desc: "Ghar par hi dawat jaisi khushboo — hamare garam masala aur basmati chawal ka perfect combo.",
    ingredients: [
      { name: "Organic Garam Masala", slug: "garam-masala" },
      { name: "Organic Jeera Powder", slug: "jeera-powder" },
      { name: "Organic Haldi Powder", slug: "haldi-powder" },
      { name: "Organic Lal Mirch Powder", slug: "lal-mirch-powder" },
      { name: "Basmati rice 2 cups, mixed veggies" },
      { name: "Dahi, pyaz, pudina" },
    ],
    steps: [
      "Chawal ko 30 minute bhigo kar rakhein; sabziyan halki fry karke nikaal lein.",
      "Pyaz golden hone tak bhunein, phir adrak-lehsun paste aur dahi daalein.",
      "Haldi, lal mirch, jeera aur garam masala daal kar masale ki khushboo aane tak bhunein.",
      "Chawal aur sabziyan layer karein, dhak kar dheemi aanch par 15–20 minute dum dein.",
    ],
  },
  {
    id: "aloo-jeera",
    title: "Chatpata Aloo Jeera",
    tag: "Quick Sabzi",
    time: "20 min",
    serves: "2–3 log",
    desc: "Simple ingredients, full flavour — lunch box ya dinner ke liye perfect quick sabzi.",
    ingredients: [
      { name: "Organic Jeera Powder", slug: "jeera-powder" },
      { name: "Organic Haldi Powder", slug: "haldi-powder" },
      { name: "Organic Lal Mirch Powder", slug: "lal-mirch-powder" },
      { name: "Aloo 4–5, hari mirch" },
      { name: "Oil, namak, dhaniya patte" },
    ],
    steps: [
      "Aloo ko cube-shaped kaat kar paani me rakh dein.",
      "Pan me oil garam karke jeera, hari mirch aur haldi daalein.",
      "Aloo daal kar halka sa fry karein, phir lal mirch aur namak milayein.",
      "Dhak kar 8–10 minute pakayein, dhaniya patte se garnish karein.",
    ],
  },
  {
    id: "kadhi-pakoda",
    title: "Punjabi Kadhi Pakoda",
    tag: "Comfort Food",
    time: "35 min",
    serves: "3–4 log",
    desc: "Thick, creamy kadhi aur crispy pakode — barish ke dinon ke liye ekdum perfect.",
    ingredients: [
      { name: "Organic Haldi Powder", slug: "haldi-powder" },
      { name: "Organic Dhaniya Powder", slug: "dhaniya-powder" },
      { name: "Organic Jeera Powder", slug: "jeera-powder" },
      { name: "Organic Lal Mirch Powder", slug: "lal-mirch-powder" },
      { name: "Besan, dahi, pyaz (pakode ke liye)" },
      { name: "Methi dana, hing, ghee" },
    ],
    steps: [
      "Dahi aur besan ko smooth batter me milayein, haldi aur namak daalein.",
      "Pyaz ke pakode bana kar side me rakhein; kadhai me ghee me jeera, methi dana aur hing ka tadka lagayein.",
      "Kadhi ka mixture daal kar medium flame par 15–20 minute pakayein.",
      "Pakode daalein, dhaniya powder aur lal mirch chhidkein — chawal ke saath serve karein.",
    ],
  },
];

export default function RecipesPage() {
  const { addItem } = useCart();
  const products = getProducts();
  const [openId, setOpenId] = useState(recipes[0].id);
  const [addedId, setAddedId] = useState("");

  const linkedProducts = (recipe) => {
    const slugs = recipe.ingredients.map((i) => i.slug).filter(Boolean);
    return products.filter((p) => slugs.includes(p.slug));
  };

  const addRecipeIngredients = (recipe) => {
    const list = linkedProducts(recipe);
    list.forEach((p) => addItem(p, 1));
    setAddedId(recipe.id);
    setTimeout(() => setAddedId((cur) => (cur === recipe.id ? "" : cur)), 2500);
  };

  return (
    <section className="pt-[124px] lg:pt-[148px] bg-[#fbf7ef] min-h-screen">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
        <div className="text-center max-w-2xl mx-auto">
          <span className="inline-flex items-center gap-2 bg-white text-[#8a6a2f] border border-[#eadfc8] px-4 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-widest">
            <UtensilsCrossed className="w-4 h-4 text-[#16a34a]" /> Mr &amp; Mrs Masala Kitchen
          </span>
          <h1 className="font-['Cormorant_Garamond'] text-4xl md:text-5xl font-bold text-[#1a1a1a] mt-4">
            Recipes jo har khaane ko <span className="text-[#16a34a]">yaadgar</span> bana dein
          </h1>
          <p className="text-sm md:text-[15px] text-gray-600 mt-3 leading-relaxed">
            Hamare shuddh masalon ke saath ghar par hi restaurant jaisa swad banayein. Neeche se koi bhi
            recipe chunein, saare ingredients ek click me cart me daalein aur cooking shuru karein.
          </p>
        </div>

        <div className="mt-10 grid md:grid-cols-2 gap-5">
          {recipes.map((r) => {
            const isOpen = openId === r.id;
            const items = linkedProducts(r);
            const justAdded = addedId === r.id;
            return (
              <article
                key={r.id}
                className="bg-white rounded-2xl border border-[#eadfc8] overflow-hidden shadow-sm hover:shadow-lg transition-shadow flex flex-col"
              >
                <div className="p-6 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                    <span className="bg-green-50 text-[#15803d] border border-green-100 px-2.5 py-1 rounded-full uppercase tracking-wide">
                      {r.tag}
                    </span>
                    <span className="inline-flex items-center gap-1 text-gray-500 font-medium">
                      <Clock className="w-3.5 h-3.5" /> {r.time}
                    </span>
                    <span className="inline-flex items-center gap-1 text-gray-500 font-medium">
                      <Users className="w-3.5 h-3.5" /> {r.serves}
                    </span>
                  </div>
                  <h2 className="font-['Cormorant_Garamond'] text-2xl md:text-3xl font-bold text-[#1a1a1a] mt-3">
                    {r.title}
                  </h2>
                  <p className="text-sm text-gray-500 mt-1.5 leading-relaxed">{r.desc}</p>

                  <div className="mt-4">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-2">
                      Ingredients
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {r.ingredients.map((ing) => {
                        const p = ing.slug ? products.find((x) => x.slug === ing.slug) : null;
                        return p ? (
                          <Link
                            key={ing.name}
                            to={`/product/${p.slug}`}
                            className="text-xs px-2.5 py-1 rounded-full bg-[#fbf7ef] border border-[#eadfc8] text-[#5b4a2a] hover:border-[#16a34a] hover:text-[#16a34a] transition-colors"
                          >
                            {ing.name}
                          </Link>
                        ) : (
                          <span
                            key={ing.name}
                            className="text-xs px-2.5 py-1 rounded-full bg-gray-50 border border-gray-100 text-gray-500"
                          >
                            {ing.name}
                          </span>
                        );
                      })}
                    </div>
                  </div>

                  {isOpen && (
                    <div className="mt-5 border-t border-gray-100 pt-4">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-2">
                        Recipe Steps
                      </p>
                      <ol className="space-y-2.5">
                        {r.steps.map((s, i) => (
                          <li key={i} className="flex gap-2.5 text-sm text-gray-600 leading-relaxed">
                            <span className="w-5 h-5 rounded-full bg-green-50 text-[#16a34a] text-[11px] font-bold flex items-center justify-center flex-shrink-0 mt-0.5">
                              {i + 1}
                            </span>
                            <span>{s}</span>
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}
                </div>

                <div className="px-6 pb-6 flex flex-col sm:flex-row gap-2">
                  <button
                    type="button"
                    onClick={() => addRecipeIngredients(r)}
                    disabled={items.length === 0}
                    className={`flex-1 inline-flex items-center justify-center gap-2 text-xs font-bold px-4 py-3 rounded-xl transition-colors ${
                      justAdded
                        ? "bg-green-50 text-[#15803d] border border-green-200"
                        : "bg-[#16a34a] hover:bg-[#15803d] text-white"
                    } disabled:opacity-40`}
                  >
                    {justAdded ? <Check className="w-4 h-4" /> : <ShoppingBag className="w-4 h-4" />}
                    {justAdded ? "Ingredients Cart Me Daal Diye" : "Saare Ingredients Cart Me Daalo"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setOpenId(isOpen ? "" : r.id)}
                    className="inline-flex items-center justify-center gap-1.5 text-xs font-bold px-4 py-3 rounded-xl border border-gray-200 text-[#1a1a1a] hover:border-[#16a34a] hover:text-[#16a34a] transition-colors"
                  >
                    {isOpen ? (
                      <>
                        Recipe Chhupayein <ChevronUp className="w-4 h-4" />
                      </>
                    ) : (
                      <>
                        Recipe Dekhein <ChevronDown className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        <div className="mt-8 bg-white rounded-2xl border border-[#eadfc8] p-6 flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-[#fbf7ef] border border-[#eadfc8] flex items-center justify-center flex-shrink-0">
            <Lightbulb className="w-5 h-5 text-[#d4a437]" />
          </div>
          <div className="flex-1">
            <h3 className="font-bold text-[#1a1a1a] text-sm">Chef ka secret tip</h3>
            <p className="text-sm text-gray-500 mt-1 leading-relaxed">
              Masale ko tadka me daalne se pehle halka sa bhunein — khushboo double ho jaati hai. Aur
              hamesha sookhe chammach se masala nikalein taaki freshness bani rahe.
            </p>
          </div>
          <Link
            to="/products"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#16a34a] hover:text-[#15803d] whitespace-nowrap"
          >
            Saare Masale Dekhein <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
