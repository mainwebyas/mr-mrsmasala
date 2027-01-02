export const siteConfig = {
  brand: { name: "Mr & Mrs Masala", tagline: "Pure organic spices, pure organic swad", logo: "🌿" },
  links: {
    whatsapp: "https://wa.me/919355701335",
    instagram: "https://www.instagram.com/mr.mrsmasala",
    facebook: "https://www.facebook.com/share/1CTQJpARNB/",
    youtube: "https://www.youtube.com/@Mr-MrsMasala",
  },
  address: "Mr & Mrs Masala Spices, India",
  fssaiRegNo: "22726105002406",
};

// Har product ke 4 pack sizes — 100g se 1kg tak.
export const WEIGHT_VARIANTS = [
  { weight: "100g", factor: 1 },
  { weight: "250g", factor: 2.35 },
  { weight: "500g", factor: 4.5 },
  { weight: "1kg", factor: 8.5 },
];

export const CATEGORY_META = {
  "Sabut Masale": {
    name: "Sabut Masale",
    english: "Whole Spices",
    param: "sabut",
    icon: "🌶️",
    accent: "#b45309",
    tint: "#fff7ed",
    blurb: "Khade masale — tadke, achaar, kadhayein aur ghar par taaza peesne ke liye.",
  },
  Blend: {
    name: "Blends",
    english: "Signature Masala Blends",
    param: "blend",
    icon: "🍛",
    accent: "#9a3412",
    tint: "#fff7ed",
    blurb: "Ghar jaisa swad dene wale ready-to-use masala blends.",
  },
  Combo: {
    name: "Combo Packs",
    english: "Curated Value Bundles",
    param: "combo",
    icon: "🎁",
    accent: "#166534",
    tint: "#f0fdf4",
    blurb: "Ek saath zyada masale — alag-alag kharidne se behtar value.",
  },
};

export const categories = [
  { name: "All", filter: "All", param: "all" },
  { name: "Sabut Masale", filter: "Sabut Masale", param: "sabut" },
  { name: "Blends", filter: "Blend", param: "blend" },
  { name: "Combo Packs", filter: "Combo", param: "combo" },
];

// Prices are rounded to a clean retail-ending (₹…9).
function round9(n) {
  return Math.max(9, Math.round(Number(n) / 10) * 10 - 1);
}

function makeVariants(basePrice, mrpBase = 0) {
  return WEIGHT_VARIANTS.map(({ weight, factor }) => {
    const price = round9(basePrice * factor);
    const mrp = mrpBase ? round9(mrpBase * factor) : price;
    return { weight, price, originalPrice: Math.max(price, mrp) };
  });
}

function makeProduct(def) {
  const { basePrice, mrpBase, ...rest } = def;
  const variants = makeVariants(basePrice, mrpBase || 0);
  return {
    ...rest,
    variants,
    price: variants[0].price,
    originalPrice: variants[0].originalPrice,
    weight: variants[0].weight,
    inStock: def.inStock !== false,
    benefits: Array.isArray(def.benefits) ? def.benefits : ["100% pure", "Airtight zip-lock pack", "Fresh stock"],
  };
}

// ---------------- Sabut Masale (Whole Spices) ----------------
const sabutMasale = [
  {
    id: 7,
    slug: "sabut-haldi",
    name: "Sabut Haldi",
    englishName: "Whole Turmeric",
    hindiName: "साबुत हल्दी",
    category: "Sabut Masale",
    basePrice: 55,
    tagline: "Khada haldi — taaza khushboo ke liye",
    emoji: "🟡",
    accent: "#ca8a04",
    shortDesc: "Sookhi sabut haldi ki ganthiyan — tadke, achaar aur kadhayein ke liye.",
    description:
      "Sookhi sabut haldi ki ganthiyan, jo tadke, achaar aur kadhayein me khushboo aur rang dono laati hain. Aap ise ghar par bhi pees kar taaza haldi powder bana sakte hain.",
    benefits: ["Whole turmeric fingers", "Ghar par pees sakte hain", "Airtight zip-lock pack"],
  },
  {
    id: 8,
    slug: "sabut-lal-mirch",
    name: "Sabut Lal Mirch",
    englishName: "Whole Red Chilli",
    hindiName: "साबुत लाल मिर्च",
    category: "Sabut Masale",
    basePrice: 69,
    tagline: "Tadke aur achaar ka asli rang",
    emoji: "🌶️",
    accent: "#b91c1c",
    shortDesc: "Sookhi sabut lal mirch — tadke, achaar aur ghar par mirch powder banane ke liye.",
    description:
      "Sookhi sabut lal mirch — tadke, achaar aur tadka dalne ke liye. Isse ghar par taaza mirch powder bhi bana sakte hain. Khane me natural lal rang aur teekha swad laati hai.",
    benefits: ["Whole dry red chillies", "Ghar par pees sakte hain", "Airtight zip-lock pack"],
  },
  {
    id: 9,
    slug: "sabut-dhaniya",
    name: "Sabut Dhaniya",
    englishName: "Whole Coriander Seeds",
    hindiName: "साबुत धनिया",
    category: "Sabut Masale",
    basePrice: 49,
    tagline: "Meethi khushboo wale sabut daane",
    emoji: "🟤",
    accent: "#a16207",
    shortDesc: "Khushboo se bhare sabut dhaniya ke daane — tadke aur ghar par powder banane ke liye.",
    description:
      "Khushboo se bhare sabut dhaniya ke daane — tadke, kootu aur ghar par taaza dhaniya powder banane ke liye. Halka bhun kar peesne par khushboo aur bhi ubharti hai.",
    benefits: ["Whole coriander seeds", "Ghar par pees sakte hain", "Airtight zip-lock pack"],
  },
  {
    id: 10,
    slug: "sabut-jeera",
    name: "Sabut Jeera",
    englishName: "Whole Cumin Seeds",
    hindiName: "साबुत जीरा",
    category: "Sabut Masale",
    basePrice: 69,
    tagline: "Sugandhit jeera — tadke ki jaan",
    emoji: "🌾",
    accent: "#92400e",
    shortDesc: "Sugandhit sabut jeera — tadke, jeera paani aur dry roast ke liye.",
    description:
      "Sugandhit sabut jeera — tadke, jeera paani aur dry roast ke liye. Bhun kar powder banaya ja sakta hai ya namkeen, raita aur chaat me use kiya ja sakta hai.",
    benefits: ["Whole cumin seeds", "Tadke aur jeera paani ke liye", "Airtight zip-lock pack"],
  },
  {
    id: 11,
    slug: "sabut-kali-mirch",
    name: "Sabut Kali Mirch",
    englishName: "Whole Black Pepper",
    hindiName: "साबुत काली मिर्च",
    category: "Sabut Masale",
    basePrice: 119,
    tagline: "Teekhi khushboo, poora swad",
    emoji: "⚫",
    accent: "#1f2937",
    shortDesc: "Sabut kali mirch — soups, curries aur ghar par taaza powder ke liye.",
    description:
      "Teekhi khushboo wali sabut kali mirch — garam masala, soups aur curries ke liye. Ghar par pees kar taaza kali mirch powder bana sakte hain; tadke me bhi use hoti hai.",
    benefits: ["Whole black peppercorns", "Ghar par pees sakte hain", "Airtight zip-lock pack"],
  },
  {
    id: 12,
    slug: "dalchini",
    name: "Dalchini",
    englishName: "Cinnamon Sticks",
    hindiName: "दालचीनी",
    category: "Sabut Masale",
    basePrice: 89,
    tagline: "Warm, sweet khushboo ka khazana",
    emoji: "🪵",
    accent: "#9a3412",
    shortDesc: "Sugandhit dalchini ki chhal — chai, sweets, biryani aur garam masala ke liye.",
    description:
      "Sugandhit dalchini ki chhal — sweet dishes, chai, biryani aur garam masala ke liye. Iski warm, sweet khushboo pulao aur baked dishes me bhi khaas lagti hai.",
    benefits: ["Cinnamon quills", "Chai aur sweets ke liye", "Airtight zip-lock pack"],
  },
  {
    id: 13,
    slug: "laung",
    name: "Laung",
    englishName: "Whole Cloves",
    hindiName: "लौंग",
    category: "Sabut Masale",
    basePrice: 129,
    tagline: "Ek-ek daana, gehra swad",
    emoji: "🌰",
    accent: "#7c2d12",
    shortDesc: "Teekhi sugandh wali sabut laung — biryani, garam masala aur tadke ke liye.",
    description:
      "Teekhi sugandh wali sabut laung — biryani, garam masala aur tadke ke liye. Halki matra me daalne par hi khane me gehra swad aur khushboo aa jaati hai.",
    benefits: ["Whole cloves", "Biryani aur gravies ke liye", "Airtight zip-lock pack"],
  },
  {
    id: 14,
    slug: "choti-elaichi",
    name: "Choti Elaichi",
    englishName: "Green Cardamom",
    hindiName: "छोटी इलायची",
    category: "Sabut Masale",
    basePrice: 249,
    tagline: "Hari elaichi ki naram khushboo",
    emoji: "💚",
    accent: "#15803d",
    shortDesc: "Hari choti elaichi ke daane — chai, kheer, biryani aur meethi dishes ke liye.",
    description:
      "Hari choti elaichi ke daane — chai, kheer, biryani aur meethi dishes me ek alag hi khushboo laate hain. Ek chhoti si matra poori dish ka swad badal deti hai.",
    benefits: ["Whole green cardamom pods", "Chai aur meethi dishes ke liye", "Airtight zip-lock pack"],
  },
  {
    id: 15,
    slug: "badi-elaichi",
    name: "Badi Elaichi",
    englishName: "Black Cardamom",
    hindiName: "बड़ी इलायची",
    category: "Sabut Masale",
    basePrice: 149,
    tagline: "Smoky khushboo, dum wala swad",
    emoji: "🫛",
    accent: "#4d7c0f",
    shortDesc: "Smoky khushboo wali badi elaichi — pulao, biryani aur garam masala ke liye.",
    description:
      "Smoky khushboo wali badi elaichi — pulao, biryani, nihari aur garam masala blends ke liye. Iski gehra khushboo dum wali dishes me khaas asar dikhati hai.",
    benefits: ["Whole black cardamom pods", "Pulao aur biryani ke liye", "Airtight zip-lock pack"],
  },
  {
    id: 16,
    slug: "tej-patta",
    name: "Tej Patta",
    englishName: "Bay Leaves",
    hindiName: "तेज पत्ता",
    category: "Sabut Masale",
    basePrice: 49,
    tagline: "Pulao aur gravy ki khushboo",
    emoji: "🍃",
    accent: "#4d7c0f",
    shortDesc: "Khushboo wale sabut tej patte — pulao, biryani aur gravy ke liye.",
    description:
      "Khushboo wale sabut tej patte — pulao, biryani aur gravy me tadke ke saath use karein. Ghee me halka sa bhunne par inki khushboo aur bhi khil jaati hai.",
    benefits: ["Whole bay leaves", "Pulao aur gravy ke liye", "Airtight zip-lock pack"],
  },
  {
    id: 17,
    slug: "saunf",
    name: "Saunf",
    englishName: "Fennel Seeds",
    hindiName: "सौंफ",
    category: "Sabut Masale",
    basePrice: 59,
    tagline: "Meethi khushboo, halka swad",
    emoji: "🌱",
    accent: "#65a30d",
    shortDesc: "Meethi khushboo wale saunf ke daane — mukhwas, chai aur sweets ke liye.",
    description:
      "Meethi khushboo wale saunf ke daane — mukhwas, chai, sweet dishes aur tadke ke liye. Halka bhun kar khaane ke baad mukhwas ki tarah bhi liya ja sakta hai.",
    benefits: ["Whole fennel seeds", "Mukhwas aur chai ke liye", "Airtight zip-lock pack"],
  },
  {
    id: 18,
    slug: "methi-dana",
    name: "Methi Dana",
    englishName: "Fenugreek Seeds",
    hindiName: "मेथी दाना",
    category: "Sabut Masale",
    basePrice: 49,
    tagline: "Kadwe-meethe swad ka tadka",
    emoji: "🟡",
    accent: "#a16207",
    shortDesc: "Methi dane — sabzi, dal aur achaar ke tadke ke liye.",
    description:
      "Kadwe-meethe swad wale methi dane — sabzi, dal aur achaar me tadke ke liye. Ghar par pees kar methi powder bhi bana sakte hain. Halki matra me swad aur khushboo dono milte hain.",
    benefits: ["Whole fenugreek seeds", "Tadke aur achaar ke liye", "Airtight zip-lock pack"],
  },
  {
    id: 19,
    slug: "rai",
    name: "Rai",
    englishName: "Mustard Seeds",
    hindiName: "राई",
    category: "Sabut Masale",
    basePrice: 39,
    tagline: "Tadke ka chhota, teekha dana",
    emoji: "🟡",
    accent: "#ca8a04",
    shortDesc: "Chhote rai ke dane — tadka, achaar aur tempering ke liye.",
    description:
      "Chhote rai ke dane — tadka, achaar aur tempering ke liye. Garam tel me chitakte hi inki khaas khushboo aur halka teekha swad khane me aa jata hai.",
    benefits: ["Whole mustard seeds", "Tadka aur achaar ke liye", "Airtight zip-lock pack"],
  },
  {
    id: 20,
    slug: "ajwain",
    name: "Ajwain",
    englishName: "Carom Seeds",
    hindiName: "अजवाइन",
    category: "Sabut Masale",
    basePrice: 69,
    tagline: "Teekh khushboo, pakode ka swad",
    emoji: "🌿",
    accent: "#78716c",
    shortDesc: "Ajwain ke dane — pakode, paranthe, mathri aur tadke ke liye.",
    description:
      "Teekh swad wali ajwain — pakode, paranthe, mathri aur tadke ke liye. Iski strong khushboo namkeen aur fried dishes me khaas lagti hai; halki matra hi kaafi hai.",
    benefits: ["Whole carom seeds", "Pakode aur paranthe ke liye", "Airtight zip-lock pack"],
  },
  {
    id: 21,
    slug: "kalonji",
    name: "Kalonji",
    englishName: "Nigella Seeds",
    hindiName: "कलौंजी",
    category: "Sabut Masale",
    basePrice: 59,
    tagline: "Naan aur achaar ka khaas dana",
    emoji: "⚫",
    accent: "#1e293b",
    shortDesc: "Kaali kalonji — naan, achaar, aloo sabzi aur tadke ke liye.",
    description:
      "Kaali kalonji ke dane — naan, achaar, aloo sabzi aur tadke me khaas swad ke liye. Halka sa bhun kar raita aur chutney me bhi daala ja sakta hai.",
    benefits: ["Whole nigella seeds", "Naan aur achaar ke liye", "Airtight zip-lock pack"],
  },
  {
    id: 22,
    slug: "chakra-phool",
    name: "Chakra Phool",
    englishName: "Star Anise",
    hindiName: "चक्र फूल",
    category: "Sabut Masale",
    basePrice: 129,
    tagline: "Star jaisa roop, warm khushboo",
    emoji: "✳️",
    accent: "#7f1d1d",
    shortDesc: "Star anise (chakra phool) — garam masala, biryani aur soups ke liye.",
    description:
      "Star anise (chakra phool) — garam masala, biryani aur soups me warm, sweet khushboo ke liye. Ek hi phool poori dish me khushboo faila deta hai.",
    benefits: ["Whole star anise", "Garam masala aur biryani ke liye", "Airtight zip-lock pack"],
  },
].map(makeProduct);

// ---------------- Powder Masale (ab Blend category me) ----------------
const piseMasale = [
  {
    id: 1,
    slug: "haldi-powder",
    name: "Organic Haldi Powder",
    englishName: "Turmeric Powder",
    hindiName: "हल्दी पाउडर",
    image: "/organicswaadproducthaldipowder.jpeg",
    category: "Blend",
    basePrice: 99,
    mrpBase: 139,
    emoji: "🟡",
    accent: "#d97706",
    tagline: "Sona jaise shuddh haldi",
    shortDesc: "Barik peesa haldi powder — roz ki sabzi, dal aur tadke ke liye.",
    description:
      "Khas organic farming se ughaya gaya shuddh haldi ka powder, jo aapke khane ko sona jaisa swarn rang aur swad deta hai. Barik peesa hua, isliye thodi si matra me hi rang aur khushboo achhi tarah mil jaati hai.",
    benefits: ["Fine ground texture", "Natural golden colour", "100% pure"],
  },
  {
    id: 2,
    slug: "lal-mirch-powder",
    name: "Organic Lal Mirch Powder",
    englishName: "Red Chilli Powder",
    hindiName: "लाल मिर्च पाउडर",
    image: "/organicswaadproductmirchipowder.jpeg",
    category: "Blend",
    basePrice: 75,
    mrpBase: 99,
    emoji: "🌶️",
    accent: "#dc2626",
    tagline: "Teez swad, bhari khushboo, pure",
    shortDesc: "Chamakdar lal mirch powder — sabzi, dal aur curries ke liye.",
    description:
      "Pure lal mirch ka pisa hua powder. Teekha pan aur khaas lal rang jo har sabzi ko dekhne mein bhi swadisht banaye — bina kisi artificial colour ke.",
    benefits: ["Natural red colour", "No artificial colours", "100% pure"],
  },
  {
    id: 3,
    slug: "dhaniya-powder",
    name: "Organic Dhaniya Powder",
    englishName: "Coriander Powder",
    hindiName: "धनिया पाउडर",
    image: "/organicswaadproductimagedhaniyapowder.jpeg",
    category: "Blend",
    basePrice: 79,
    mrpBase: 99,
    emoji: "🌿",
    accent: "#8a8a2f",
    tagline: "Mild swad, meethi khushboo",
    shortDesc: "Fresh dhaniya powder — sabzi, dal aur gravy ka rozana masala.",
    description:
      "Organic farm se laye gaye taza dhaniya ka shuddh powder. Halka meetha swad aur sukoon dene wali khushboo jo har sabji aur daal me jaan daal de — pure aur barik peesa hua.",
    benefits: ["Freshly ground", "Fine powder", "No synthetic colours"],
  },
  {
    id: 4,
    slug: "jeera-powder",
    name: "Organic Jeera Powder",
    englishName: "Cumin Powder",
    hindiName: "जीरा पाउडर",
    image: "/organicswaadproductjeerapowder.jpeg",
    category: "Blend",
    basePrice: 85,
    mrpBase: 109,
    emoji: "🌾",
    accent: "#92400e",
    tagline: "Pachan ka dost, khushboo bhara",
    shortDesc: "Bhuna jeera powder — raita, chaat, dal aur sabzi ke liye.",
    description:
      "Organic farming se ughaya gaya khushboo se bharpur jeera. Halka bhun kar peesa gaya powder, jo tadke, raita, chaat aur dal me ek alag hi swad laata hai — pure aur chemical-free.",
    benefits: ["Lightly roasted", "Fine ground texture", "No chemical residues"],
  },
  {
    id: 23,
    slug: "kali-mirch-powder",
    name: "Kali Mirch Powder",
    englishName: "Black Pepper Powder",
    hindiName: "काली मिर्च पाउडर",
    category: "Blend",
    basePrice: 139,
    emoji: "⚫",
    accent: "#1f2937",
    tagline: "Taaza peesa, teekha aur khushboo bhara",
    shortDesc: "Sabut kali mirch se peesa powder — soups, fries aur curries ke liye.",
    description:
      "Sabut kali mirch ko pees kar banaya gaya powder — soups, fries, curries, chaat aur salads ke liye. Serve se thodi der pehle daalne par khushboo sabse achhi rehti hai.",
    benefits: ["Ground from whole pepper", "Fine powder", "Airtight zip-lock pack"],
  },
  {
    id: 24,
    slug: "kashmiri-lal-mirch-powder",
    name: "Kashmiri Lal Mirch Powder",
    englishName: "Kashmiri Red Chilli Powder",
    hindiName: "कश्मीरी लाल मिर्च पाउडर",
    category: "Blend",
    basePrice: 99,
    emoji: "🌶️",
    accent: "#e11d48",
    tagline: "Gehra rang, halki teekh",
    shortDesc: "Kashmiri lal mirch ka chamakdar powder — rang aur halki teekh ke liye.",
    description:
      "Kashmiri lal mirch ka chamakdar powder — khane ko gehre lal rang aur halki teekh ke liye. Curries, tandoori marinades aur paneer dishes me rang aur swad dono ke liye achha hai.",
    benefits: ["Deep red colour", "Milder heat", "No artificial colours"],
  },
  {
    id: 25,
    slug: "saunf-powder",
    name: "Saunf Powder",
    englishName: "Fennel Powder",
    hindiName: "सौंफ पाउडर",
    category: "Blend",
    basePrice: 69,
    emoji: "🌱",
    accent: "#65a30d",
    tagline: "Meethi khushboo ka thanda swad",
    shortDesc: "Bhuni saunf ka powder — chai, sherbet, sweets aur tadke ke liye.",
    description:
      "Bhuni hui saunf ka meetha, thanda powder — chai, sherbet, sweets aur tadke ke liye. Thodi si matra khane ke baad bhi taaza ehsaas deti hai.",
    benefits: ["Roasted fennel powder", "Chai aur sweets ke liye", "Airtight zip-lock pack"],
  },
  {
    id: 26,
    slug: "methi-powder",
    name: "Methi Powder",
    englishName: "Fenugreek Powder",
    hindiName: "मेथी पाउडर",
    category: "Blend",
    basePrice: 59,
    emoji: "🌿",
    accent: "#a16207",
    tagline: "Halka kadwa-meetha, khushboo bhara",
    shortDesc: "Methi dane ka powder — sabzi, dal, kadhi aur achaar ke liye.",
    description:
      "Methi dane ka powder — sabzi, dal, kadhi aur achaar me halka kadwa-meetha swad aur khushboo ke liye. Halki matra me daalein taaki swad balance rahe.",
    benefits: ["Ground fenugreek seeds", "Dal aur kadhi ke liye", "Airtight zip-lock pack"],
  },
  {
    id: 27,
    slug: "amchur-powder",
    name: "Amchur Powder",
    englishName: "Dry Mango Powder",
    hindiName: "आमचूर पाउडर",
    category: "Blend",
    basePrice: 99,
    emoji: "🥭",
    accent: "#d97706",
    tagline: "Khatta-meetha, taaza swad",
    shortDesc: "Sookhe kacche aam ka powder — chaat, sabzi, dal aur achaar ke liye.",
    description:
      "Sookhe kacche aam ka khatta-meetha powder — chaat, sabzi, dal aur achaar me khatta swad laane ke liye. Jab nimbu ka swad nahi chahiye, tab amchur achha option hai.",
    benefits: ["Dry mango powder", "Chaat aur sabzi ke liye", "Airtight zip-lock pack"],
  },
  {
    id: 28,
    slug: "ajwain-powder",
    name: "Ajwain Powder",
    englishName: "Carom Seeds Powder",
    hindiName: "अजवाइन पाउडर",
    category: "Blend",
    basePrice: 79,
    emoji: "🌿",
    accent: "#78716c",
    tagline: "Teekh khushboo, aasan chhidkav",
    shortDesc: "Ajwain ka powder — paranthe, mathri, bhajiya aur namkeen dishes ke liye.",
    description:
      "Ajwain ka powder — paranthe, mathri, bhajiya aur namkeen dishes me barabar swad ke liye. Dane ki tarah chhidakna na pade, isliye powder handy rehta hai.",
    benefits: ["Ground carom seeds", "Namkeen aur paranthe ke liye", "Airtight zip-lock pack"],
  },
  {
    id: 29,
    slug: "sonth-powder",
    name: "Sonth Powder",
    englishName: "Dry Ginger Powder",
    hindiName: "सोंठ पाउडर",
    category: "Blend",
    basePrice: 99,
    emoji: "🫚",
    accent: "#b45309",
    tagline: "Sookhi adrak ka garam swad",
    shortDesc: "Sonth powder — chai, kadha, sweets aur sabzi ke masale ke liye.",
    description:
      "Sookhi adrak (sonth) ka powder — chai, kadha, sweets aur sabzi ke masale me use karein. Iska garam, teekha swad thodi si matra me hi achhe se pata chalta hai.",
    benefits: ["Dry ginger powder", "Chai aur kadha ke liye", "Airtight zip-lock pack"],
  },
  {
    id: 30,
    slug: "dalchini-powder",
    name: "Dalchini Powder",
    englishName: "Cinnamon Powder",
    hindiName: "दालचीनी पाउडर",
    category: "Blend",
    basePrice: 109,
    emoji: "🪵",
    accent: "#9a3412",
    tagline: "Warm khushboo, barik powder",
    shortDesc: "Dalchini ki chhal ka powder — baking, chai aur garam masala ke liye.",
    description:
      "Dalchini ki chhal ka powder — baking, chai, garam masala aur sweet dishes ke liye. Barik powder hone ki wajah se batter aur drinks me jaldi ghul jaata hai.",
    benefits: ["Ground cinnamon", "Baking aur chai ke liye", "Airtight zip-lock pack"],
  },
  {
    id: 31,
    slug: "laung-powder",
    name: "Laung Powder",
    englishName: "Clove Powder",
    hindiName: "लौंग पाउडर",
    category: "Blend",
    basePrice: 149,
    emoji: "🌰",
    accent: "#7c2d12",
    tagline: "Gehra swad, halki matra kaafi",
    shortDesc: "Laung ka taaza powder — biryani, garam masala aur curries ke liye.",
    description:
      "Laung ka taaza powder — biryani, garam masala, curries aur sweet dishes me halki matra me use karein. Iska swad gehra hai, isliye zyada daalne se kadwahat aa sakti hai.",
    benefits: ["Ground cloves", "Biryani aur garam masala ke liye", "Airtight zip-lock pack"],
  },
  {
    id: 32,
    slug: "choti-elaichi-powder",
    name: "Choti Elaichi Powder",
    englishName: "Green Cardamom Powder",
    hindiName: "छोटी इलायची पाउडर",
    category: "Blend",
    basePrice: 269,
    emoji: "💚",
    accent: "#15803d",
    tagline: "Hari elaichi ki taaza khushboo",
    shortDesc: "Choti elaichi ka powder — kheer, halwa, chai aur baking ke liye.",
    description:
      "Hari choti elaichi ka khushboo bhara powder — kheer, halwa, chai aur baking ke liye. Dane chhilne ki mehnat nahi, seedha chammach se naapiye aur use kijiye.",
    benefits: ["Ground green cardamom", "Sweets aur chai ke liye", "Airtight zip-lock pack"],
  },
  {
    id: 33,
    slug: "rai-powder",
    name: "Rai Powder",
    englishName: "Mustard Powder",
    hindiName: "राई पाउडर",
    category: "Blend",
    basePrice: 49,
    emoji: "🟡",
    accent: "#ca8a04",
    tagline: "Halka teekha, achaar ka swad",
    shortDesc: "Rai ke dane ka powder — achaar, tadke aur gravies ke liye.",
    description:
      "Rai ke dane ka powder — achaar, tadke aur gravies me halka teekha swad laane ke liye. Paani me bhigokar paste bana kar marination me bhi use kar sakte hain.",
    benefits: ["Ground mustard seeds", "Achaar aur gravies ke liye", "Airtight zip-lock pack"],
  },
  {
    id: 34,
    slug: "kalonji-powder",
    name: "Kalonji Powder",
    englishName: "Nigella Powder",
    hindiName: "कलौंजी पाउडर",
    category: "Blend",
    basePrice: 69,
    emoji: "⚫",
    accent: "#1e293b",
    tagline: "Naan aur sabzi ka khaas swad",
    shortDesc: "Kalonji ka powder — naan, achaar aur sabzi ke liye.",
    description:
      "Kalonji ka powder — naan, achaar aur sabzi me khaas swad aur khushboo ke liye. Jab dane dikhne na ho, tab powder achhe se mix ho jaata hai.",
    benefits: ["Ground nigella seeds", "Naan aur achaar ke liye", "Airtight zip-lock pack"],
  },
].map(makeProduct);

// ---------------- Blends ----------------
const blends = [
  {
    id: 5,
    slug: "garam-masala",
    name: "Organic Garam Masala",
    englishName: "Garam Masala Blend",
    hindiName: "गरम मसाला",
    image: "/organicswaadproductgarammashala.jpeg",
    category: "Blend",
    basePrice: 139,
    mrpBase: 189,
    emoji: "🍛",
    accent: "#78350f",
    tagline: "Dono ka masala, ek blend me",
    shortDesc: "Khushboo wale masalon ka classic garam masala blend.",
    description:
      "Har tarah ke masalon ka classic blend — biryani, paneer, dal ya kisi bhi special recipe ke liye bas ek chammach kaafi hai. Khushboo ko barkarar rakhne ke liye airtight zip-lock pack me.",
    benefits: ["Blend of 12+ spices", "Hand-blended", "FSSAI registered", "No MSG or artificial additives"],
  },
  {
    id: 35,
    slug: "chana-masala",
    name: "Chana Masala",
    englishName: "Chickpea Masala Blend",
    hindiName: "चना मसाला",
    category: "Blend",
    basePrice: 99,
    emoji: "🍛",
    accent: "#b45309",
    tagline: "Chole aur chane ke liye ghar jaisa swad",
    shortDesc: "Chole, kale chane aur chana chaat ke liye balanced masala blend.",
    description:
      "Chole, kale chane aur chana chaat ke liye balanced blend — jeera, dhaniya, amchur aur garam masala ke notes ke saath. Ek chammach se gravy ka swad poora ho jaata hai.",
    benefits: ["Balanced spice blend", "No added colour", "FSSAI registered"],
  },
  {
    id: 36,
    slug: "pav-bhaji-masala",
    name: "Pav Bhaji Masala",
    englishName: "Pav Bhaji Blend",
    hindiName: "पाव भाजी मसाला",
    category: "Blend",
    basePrice: 109,
    emoji: "🥘",
    accent: "#c2410c",
    tagline: "Mumbai-style pav bhaji ka swad",
    shortDesc: "Khushboo bhara pav bhaji masala — restaurant jaisa swad ghar par.",
    description:
      "Mumbai-style pav bhaji ke liye khushboo bhara blend — sabzi ke swad ko restaurant jaisa banaye. Makkhan aur pav ke saath serve karein, swad double ho jayega.",
    benefits: ["Restaurant-style blend", "No added colour", "FSSAI registered"],
  },
  {
    id: 37,
    slug: "sabzi-masala",
    name: "Sabzi Masala",
    englishName: "Mixed Vegetable Masala",
    hindiName: "सब्ज़ी मसाला",
    category: "Blend",
    basePrice: 89,
    emoji: "🥗",
    accent: "#15803d",
    tagline: "Roz ki sabzi ka all-rounder",
    shortDesc: "Mild aur khushboo bhara blend — aloo, gobhi, bhindi aur mix veg ke liye.",
    description:
      "Roz ki sabziyon ke liye mild aur khushboo bhara blend — aloo, gobhi, bhindi aur mix veg ke liye. Har sabzi me alag swad laane ke liye ek handy masala.",
    benefits: ["Mild everyday blend", "No added colour", "FSSAI registered"],
  },
  {
    id: 38,
    slug: "kitchen-king",
    name: "Kitchen King Masala",
    englishName: "Kitchen King Blend",
    hindiName: "किचन किंग मसाला",
    category: "Blend",
    basePrice: 109,
    emoji: "👑",
    accent: "#a16207",
    tagline: "Ek chammach, poora swad",
    shortDesc: "Sabzi, paneer, pulses aur gravy ke liye all-rounder blend.",
    description:
      "Sabzi, paneer, pulses aur gravy ke liye all-rounder blend — ek chammach me poora swad. Jab confusion ho ki kaunsa masala daalein, tab Kitchen King kaam aa jaata hai.",
    benefits: ["All-rounder blend", "No added colour", "FSSAI registered"],
  },
  {
    id: 39,
    slug: "chaat-masala",
    name: "Chaat Masala",
    englishName: "Chaat Masala Blend",
    hindiName: "चाट मसाला",
    category: "Blend",
    basePrice: 89,
    emoji: "🥣",
    accent: "#b45309",
    tagline: "Khatta-teekha chaat ka asli swad",
    shortDesc: "Chaat, fruit, salad aur dahi ke liye khatta-teekha blend.",
    description:
      "Chaat, fruit, salad aur dahi ke liye khatta-teekha blend — amchur aur masalon ke saath. Thodi si chhidak se hari chutney aur dahi ke swad me jaan aa jaati hai.",
    benefits: ["Tangy chaat blend", "No added colour", "FSSAI registered"],
  },
  {
    id: 40,
    slug: "biryani-masala",
    name: "Biryani Masala",
    englishName: "Biryani Masala Blend",
    hindiName: "बिरयानी मसाला",
    category: "Blend",
    basePrice: 119,
    emoji: "🍚",
    accent: "#a16207",
    tagline: "Aromatic biryani ka khaas blend",
    shortDesc: "Biryani aur pulao ke liye rich, aromatic masala blend.",
    description:
      "Biryani aur pulao ke liye rich, aromatic blend — dalchini, elaichi, jeera aur garam masala ke notes. Chawal aur sabzi ke saath ek chammach daal kar dum lagayein.",
    benefits: ["Rich aromatic blend", "No added colour", "FSSAI registered"],
  },
  {
    id: 41,
    slug: "sambhar-masala",
    name: "Sambhar Masala",
    englishName: "Sambhar Masala Blend",
    hindiName: "सांभर मसाला",
    category: "Blend",
    basePrice: 99,
    emoji: "🍲",
    accent: "#b91c1c",
    tagline: "South Indian sambhar ka swad",
    shortDesc: "Sambhar ke liye khushboo bhara blend — dal, imli aur sabziyon ke saath.",
    description:
      "South Indian sambhar ke liye khushboo bhara blend — dal, imli aur sabziyon ke saath. Idli, dosa ya uttapam ke saath ghar par hi restaurant jaisa sambhar banaayein.",
    benefits: ["South Indian style blend", "No added colour", "FSSAI registered"],
  },
].map(makeProduct);

// ---------------- Combo Packs ----------------
// Blend category me sirf ye 8 masale dikhte hain (baaki catalog se hide).
const BLEND_KEEP_SLUGS = new Set([
  "haldi-powder",
  "lal-mirch-powder",
  "dhaniya-powder",
  "jeera-powder",
  "garam-masala",
  "pav-bhaji-masala",
  "chaat-masala",
  "biryani-masala",
  "chana-masala",
  "sabzi-masala",
  "kitchen-king",
  "sambhar-masala",
]);
const visiblePiseMasale = piseMasale.filter((p) => BLEND_KEEP_SLUGS.has(p.slug));
const visibleBlends = blends.filter((p) => BLEND_KEEP_SLUGS.has(p.slug));
const singleProducts = [...sabutMasale, ...visiblePiseMasale, ...visibleBlends];
const productBySlug = new Map(singleProducts.map((p) => [p.slug, p]));

function makeCombo(def) {
  const { components, discount = 0.07, ...rest } = def;
  const variants = WEIGHT_VARIANTS.map(({ weight: baseWeight }) => {
    const separate = components.reduce((sum, slug) => {
      const product = productBySlug.get(slug);
      const variant = product && product.variants.find((v) => v.weight === baseWeight);
      return sum + (variant ? variant.price : 0);
    }, 0);
    return {
      weight: `${baseWeight} × ${components.length}`,
      price: round9(separate * (1 - discount)),
      originalPrice: separate,
    };
  });
  return {
    ...rest,
    category: "Combo",
    variants,
    price: variants[0].price,
    originalPrice: variants[0].originalPrice,
    weight: variants[0].weight,
    inStock: true,
    benefits: Array.isArray(def.benefits) ? def.benefits : ["Curated bundle", "Bundle saving vs separate packs", "Zip-lock freshness packs"],
  };
}

const comboPacks = [
  {
    id: 6,
    slug: "combo-set",
    name: "Complete Kitchen Combo",
    englishName: "Complete Kitchen Spice Bundle",
    hindiName: "किचन कॉम्बो",
    components: ["haldi-powder", "lal-mirch-powder", "dhaniya-powder", "jeera-powder", "garam-masala"],
    discount: 0.07,
    emoji: "🎁",
    accent: "#16a34a",
    tagline: "5 essential masale, ek value bundle me",
    shortDesc: "Haldi, Lal Mirch, Dhaniya, Jeera aur Garam Masala — 100g se 1kg packs tak.",
    description:
      "Ghar ki rasoi ke 5 sabse zaroori masale — Haldi Powder, Lal Mirch Powder, Dhaniya Powder, Jeera Powder aur Garam Masala — ek value bundle me. Har masala alag-alag kharidne se behtar daam par, aur pack size 100g se 1kg tak.",
    benefits: ["5 essential spices", "Bundle saving vs separate packs", "Zip-lock freshness packs", "Free delivery on orders ₹499+"],
  },
  {
    id: 42,
    slug: "sabut-tadka-combo",
    name: "Sabut Tadka Combo",
    englishName: "Whole Tempering Spice Bundle",
    hindiName: "साबुत तड़का कॉम्बो",
    components: ["sabut-jeera", "rai", "methi-dana", "sabut-lal-mirch"],
    discount: 0.07,
    emoji: "🥄",
    accent: "#b45309",
    tagline: "Roz ke tadke ke 4 zaroori sabut masale",
    shortDesc: "Sabut Jeera, Rai, Methi Dana aur Sabut Lal Mirch — tadke ka complete kit.",
    description:
      "Roz ke tadke ke 4 zaroori sabut masale — Sabut Jeera, Rai, Methi Dana aur Sabut Lal Mirch — ek saath. Tadka lagane se pehle sab kuch ek hi jagah se mil jayega.",
    benefits: ["4 tadka essentials", "Bundle saving vs separate packs", "Zip-lock freshness packs"],
  },
  {
    id: 43,
    slug: "everyday-essentials-combo",
    name: "Everyday Essentials Combo",
    englishName: "Daily Cooking Spice Bundle",
    hindiName: "रोज़मर्रा कॉम्बो",
    components: ["haldi-powder", "lal-mirch-powder", "dhaniya-powder", "jeera-powder"],
    discount: 0.07,
    emoji: "🧺",
    accent: "#d97706",
    tagline: "Roz ki cooking ke 4 basic masale",
    shortDesc: "Haldi, Lal Mirch, Dhaniya aur Jeera Powder — daily kitchen ka base combo.",
    description:
      "Roz ki cooking ke 4 basic masale — Haldi Powder, Lal Mirch Powder, Dhaniya Powder aur Jeera Powder — ek value bundle me. Har sabzi aur dal ke liye zaroori base masale, ab ek saath.",
    benefits: ["4 daily essentials", "Bundle saving vs separate packs", "Zip-lock freshness packs"],
  },
  {
    id: 44,
    slug: "signature-blends-combo",
    name: "Signature Blends Combo",
    englishName: "Signature Masala Blends Bundle",
    hindiName: "सिग्नेचर ब्लेंड्स कॉम्बो",
    components: ["garam-masala", "chana-masala", "pav-bhaji-masala", "kitchen-king"],
    discount: 0.07,
    emoji: "🍛",
    accent: "#7c2d12",
    tagline: "Chaar signature blends, ek saath",
    shortDesc: "Garam Masala, Chana Masala, Pav Bhaji Masala aur Kitchen King — ready-to-use blends.",
    description:
      "Chaar signature blends — Garam Masala, Chana Masala, Pav Bhaji Masala aur Kitchen King — ek bundle me. Special dishes se lekar roz ki sabzi tak, har din ka swad badalne ke liye.",
    benefits: ["4 signature blends", "Bundle saving vs separate packs", "Zip-lock freshness packs"],
  },
  {
    id: 45,
    slug: "khada-masala-collection",
    name: "Khada Masala Collection",
    englishName: "Whole Spice Collection Bundle",
    hindiName: "खड़ा मसाला कलेक्शन",
    components: ["dalchini", "laung", "choti-elaichi", "sabut-kali-mirch", "tej-patta", "sabut-jeera"],
    discount: 0.08,
    emoji: "🎁",
    accent: "#78350f",
    tagline: "Khade masalon ka premium collection",
    shortDesc: "Dalchini, Laung, Choti Elaichi, Sabut Kali Mirch, Tej Patta aur Sabut Jeera.",
    description:
      "Khade masalon ka premium collection — Dalchini, Laung, Choti Elaichi, Sabut Kali Mirch, Tej Patta aur Sabut Jeera. Festive cooking, biryani aur special dinners ke liye ek complete khada masala set.",
    benefits: ["6 whole spices", "Bundle saving vs separate packs", "Zip-lock freshness packs"],
  },
].map(makeCombo);

export const products = [...singleProducts, ...comboPacks];

// Purane/admin-created products bina variants ke ho sakte hain — unke liye safe fallback.
export function getVariants(product) {
  if (product && Array.isArray(product.variants) && product.variants.length) return product.variants;
  if (product && Number(product.price) > 0) {
    const price = Number(product.price);
    const mrp = Number(product.originalPrice);
    return [
      {
        weight: product.weight || "100g",
        price,
        originalPrice: mrp > price ? mrp : price,
      },
    ];
  }
  return [];
}

export function findVariant(product, weight) {
  const variants = getVariants(product);
  if (!variants.length) return null;
  if (!weight) return variants[0];
  const wanted = String(weight).trim().toLowerCase();
  return variants.find((v) => String(v.weight).trim().toLowerCase() === wanted) || null;
}

export function minProductPrice(product) {
  const variants = getVariants(product);
  return variants.length ? Math.min(...variants.map((v) => Number(v.price) || 0)) : 0;
}

export function maxProductPrice(product) {
  const variants = getVariants(product);
  return variants.length ? Math.max(...variants.map((v) => Number(v.price) || 0)) : 0;
}

export const trustCards = [
  { icon: "🏭", title: "Khud ki Manufacturing", desc: "Hamara apna plant hai — masale seedha hamare factory me piste hain, kisi se outsource nahi. Isliye quality pe full control." },
  { icon: "✅", title: "100% Pure & Chemical-Free", desc: "Koi bhi artificial color, preservative ya milawat nahi. Jo milta hai woh sirf shuddh masala hai — biryani bhi puchti hai." },
  { icon: "🌾", title: "Direct Organic Farms se", desc: "Hamare kisan directly organic farming karte hain. Bicholiye nahi, isliye fresh aur sasta — dono milega." },
  { icon: "📋", title: "FSSAI Registered", desc: "FSSAI Registration No. 22726105002406 ke tahat registered food business. Aap bharose ke saath use kar sakte ho." },
  { icon: "🌿", title: "Chhoti Batches Me Fresh Grinding", desc: "Har masala chhoti-chhoti batches me pisa jata hai — taaki khushboo aur swad dono taaza rahein." },
  { icon: "📦", title: "Hygienic Packaging", desc: "Transparent zip-lock pouch me packing — freshness bani rahe, khushboo ude nahi. Har pack par brand logo." },
  { icon: "🚚", title: "Free Delivery ₹499 se zyada", desc: "₹499 se upar ka order ho to delivery free hai. Seedha aapke darwaze tak — koi hidden charges nahi." },
  { icon: "💬", title: "WhatsApp Support 24/7", desc: "Koi bhi sawaal ho, seedha WhatsApp karo — hamari team jawaab degi, robot nahi, insaan." },
];

export const heroSpices = [
  { name: "Haldi", slug: "haldi-powder", hindi: "हल्दी", image: "/organicswaadslide1.jpeg" },
  { name: "Lal Mirch", slug: "lal-mirch-powder", hindi: "लाल मिर्च", image: "/organicswaadslide2.jpeg" },
  { name: "Dhaniya", slug: "dhaniya-powder", hindi: "धनिया", image: "/organicswaadslide3.jpeg" },
  { name: "Jeera", slug: "jeera-powder", hindi: "जीरा", image: "/organicswaadslide4.jpeg" },
  { name: "Garam Masala", slug: "garam-masala", hindi: "गरम मसाला", image: "/orgnicswaadslide5.jpeg" },
];
