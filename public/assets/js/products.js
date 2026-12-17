/* ============================================================
   AURÉA — product catalogue
   Add or edit products here. Keep the same field names.
   Images are copyright-free Pexels CDN files (see assets/CREDITS.md).
   ============================================================ */

const PX = "https://images.pexels.com";

function photo(path, width) {
  return PX + path + "?auto=compress&cs=tinysrgb&w=" + (width || 900) + "&dpr=1";
}

/* 4:5 crop for images whose subject sits to one side. */
function croppedPhoto(path, width, crop) {
  const w = width || 900;
  return PX + path + "?auto=compress&cs=tinysrgb&w=" + w + "&h=" + Math.round(w * 1.25) +
    "&fit=crop" + (crop ? "&crop=" + crop : "");
}

/* Resize an existing Pexels URL (used for detail galleries). */
function sizedImage(url, width) {
  return String(url)
    .replace(/([?&])w=\d+/, "$1w=" + width)
    .replace(/([?&])h=\d+/, "$1h=" + Math.round(width * 1.25));
}

const CATEGORIES = ["Cleanser", "Serum", "Moisturiser", "Sunscreen", "Makeup", "Hair", "Body"];
const SKIN_TYPES = ["Oily", "Dry", "Combination", "Sensitive", "Normal"];
const CONCERNS = ["Acne", "Dark spots", "Dryness", "Oiliness", "Ageing", "Sun care"];
const GROUPS = {
  skincare: ["Cleanser", "Serum", "Moisturiser", "Sunscreen"],
  makeup: ["Makeup"],
  hairbody: ["Hair", "Body"]
};

const PRODUCTS = [
  {
    id: "dew-drop-cleanser",
    name: "Dew Drop Gel Cleanser",
    tagline: "A clear, low-foam wash for city days",
    category: "Cleanser",
    price: 890,
    oldPrice: 1050,
    size: "150ml",
    skinTypes: ["Oily", "Combination", "Normal"],
    concerns: ["Acne", "Oiliness"],
    shades: [],
    images: [
      photo("/photos/2587175/pexels-photo-2587175.jpeg"),
      photo("/photos/14836430/pexels-photo-14836430.jpeg")
    ],
    rating: 4.8,
    reviews: 214,
    keyIngredients: ["Green tea leaf", "Salicylic acid 0.5%", "Vegetable glycerin"],
    howToUse: "Massage a coin-sized amount onto damp skin each morning and night. Rinse with lukewarm water, then pat — never rub — dry.",
    description: "A clear gel that lifts sunscreen, sweat and Dhaka dust without leaving that tight, squeaky feeling. Green tea calms midday shine while a whisper of salicylic acid keeps pores clear.",
    badge: "Bestseller",
    featured: true
  },
  {
    id: "oat-milk-cleanser",
    name: "Oat Milk Cream Cleanser",
    tagline: "The soft landing for reactive skin",
    category: "Cleanser",
    price: 990,
    oldPrice: 0,
    size: "120ml",
    skinTypes: ["Dry", "Sensitive", "Normal"],
    concerns: ["Dryness"],
    shades: [],
    images: [
      photo("/photos/7691162/pexels-photo-7691162.jpeg"),
      photo("/photos/8015792/pexels-photo-8015792.jpeg")
    ],
    rating: 4.9,
    reviews: 168,
    keyIngredients: ["Colloidal oat milk", "Ceramide NP", "Squalane"],
    howToUse: "Warm one pump between clean palms and massage over dry skin to break down makeup. Add water to emulsify, rinse, and follow with serum.",
    description: "A milky, fragrance-free cream wash that behaves like a hug. Colloidal oats quiet redness while ceramides top up the barrier, so skin feels cushioned rather than stripped.",
    badge: "Sensitive skin",
    featured: false
  },
  {
    id: "rice-water-foam",
    name: "Rice Water Foam Cleanser",
    tagline: "Brightening lather, zero squeak",
    category: "Cleanser",
    price: 750,
    oldPrice: 850,
    size: "100ml",
    skinTypes: ["Normal", "Combination"],
    concerns: ["Dark spots", "Oiliness"],
    shades: [],
    images: [
      photo("/photos/8217468/pexels-photo-8217468.jpeg"),
      photo("/photos/16378446/pexels-photo-16378446.jpeg")
    ],
    rating: 4.7,
    reviews: 96,
    keyIngredients: ["Fermented rice water", "Niacinamide 2%", "Amino acid surfactants"],
    howToUse: "Lather a pea-sized amount with water and massage for thirty seconds. Use morning or after a long day outside.",
    description: "A whipped foam built on fermented rice water, the quiet brightener Bengali households have trusted for generations. Amino-acid surfactants cleanse thoroughly and rinse clean without a film.",
    badge: "New",
    featured: false
  },
  {
    id: "vitamin-c-serum",
    name: "Vitamin C 12% Glow Serum",
    tagline: "Morning light, bottled",
    category: "Serum",
    price: 1650,
    oldPrice: 1950,
    size: "30ml",
    skinTypes: ["Normal", "Dry", "Combination", "Oily"],
    concerns: ["Dark spots", "Ageing", "Sun care"],
    shades: [],
    images: [
      photo("/photos/15061732/pexels-photo-15061732/free-photo-of-photo-of-a-beauty-product-in-a-glass-bottle-with-a-pipette.png"),
      photo("/photos/8101534/pexels-photo-8101534.jpeg")
    ],
    rating: 4.9,
    reviews: 312,
    keyIngredients: ["Ethyl ascorbic acid 12%", "Ferulic acid", "Vitamin E"],
    howToUse: "Press three drops onto clean, dry skin before moisturiser. Always finish with SPF in the morning. Introduce slowly if your skin is reactive.",
    description: "A stabilised vitamin C that stays clear instead of turning amber in our humidity. It softens the look of old blemish marks and gives that lit-from-within finish without sting or grit.",
    badge: "Bestseller",
    featured: true
  },
  {
    id: "niacinamide-serum",
    name: "Niacinamide 10% Clarifying Serum",
    tagline: "For shine, pores and stubborn marks",
    category: "Serum",
    price: 1450,
    oldPrice: 0,
    size: "30ml",
    skinTypes: ["Oily", "Combination", "Normal"],
    concerns: ["Acne", "Oiliness", "Dark spots"],
    shades: [],
    images: [
      photo("/photos/9774794/pexels-photo-9774794.jpeg"),
      photo("/photos/4173383/pexels-photo-4173383.jpeg")
    ],
    rating: 4.8,
    reviews: 241,
    keyIngredients: ["Niacinamide 10%", "Zinc PCA 1%", "Panthenol"],
    howToUse: "Apply four drops to clean skin, morning or night, and follow with a light moisturiser. Do not layer with strong acids in the same step.",
    description: "A weightless serum that quietly turns down the shine dial. Zinc PCA helps keep midday oil in check while panthenol keeps the formula from feeling clinical.",
    badge: "Editor's pick",
    featured: true
  },
  {
    id: "rose-quartz-serum",
    name: "Rose Quartz Hydrating Serum",
    tagline: "A drink of water for tired skin",
    category: "Serum",
    price: 1750,
    oldPrice: 0,
    size: "30ml",
    skinTypes: ["Dry", "Sensitive", "Normal"],
    concerns: ["Dryness", "Ageing"],
    shades: [],
    images: [
      photo("/photos/13573722/pexels-photo-13573722.jpeg"),
      photo("/photos/15930068/pexels-photo-15930068/free-photo-of-vial-of-cosmetic-on-pink-background.jpeg")
    ],
    rating: 4.7,
    reviews: 132,
    keyIngredients: ["Damask rose water", "Hyaluronic acid", "Beta-glucan"],
    howToUse: "Smooth three to four drops over damp skin after cleansing. Layer under moisturiser at night for a plumper morning.",
    description: "Real rose water — not perfume — with three weights of hyaluronic acid. It sinks in fast and leaves a soft, dewy finish that makes foundation sit better.",
    badge: "",
    featured: false
  },
  {
    id: "retinol-night-serum",
    name: "Retinol 0.3% Night Serum",
    tagline: "Slow, steady renewal",
    category: "Serum",
    price: 2250,
    oldPrice: 2500,
    size: "30ml",
    skinTypes: ["Normal", "Combination", "Dry"],
    concerns: ["Ageing", "Dark spots"],
    shades: [],
    images: [
      photo("/photos/12146904/pexels-photo-12146904.jpeg"),
      photo("/photos/8709566/pexels-photo-8709566.jpeg")
    ],
    rating: 4.6,
    reviews: 87,
    keyIngredients: ["Encapsulated retinol 0.3%", "Bakuchiol", "Ceramide NP"],
    howToUse: "Twice a week at night, on dry skin, followed by moisturiser. Build up slowly. Not for pregnancy or breastfeeding — ask your doctor.",
    description: "A gentle, encapsulated retinol cushioned with ceramides and bakuchiol. It works on fine lines and texture over months, not overnight, which is exactly the point.",
    badge: "New",
    featured: false
  },
  {
    id: "cloud-cream",
    name: "Cloud Cream Daily Moisturiser",
    tagline: "Featherlight, never greasy",
    category: "Moisturiser",
    price: 1350,
    oldPrice: 1550,
    size: "50ml",
    skinTypes: ["Normal", "Dry", "Combination"],
    concerns: ["Dryness"],
    shades: [],
    images: [
      photo("/photos/4735904/pexels-photo-4735904.jpeg"),
      photo("/photos/5928036/pexels-photo-5928036.jpeg")
    ],
    rating: 4.9,
    reviews: 278,
    keyIngredients: ["Squalane", "Hyaluronic acid", "Shea butter"],
    howToUse: "Press a pearl-sized amount over serum, morning and night. In humid weather, use it alone instead of layering a second cream.",
    description: "A whipped gel-cream that disappears into skin and leaves a soft matte-dew finish. It is rich enough for air-conditioned offices and light enough for a Dhaka afternoon.",
    badge: "Bestseller",
    featured: true
  },
  {
    id: "ceramide-balm",
    name: "Ceramide Barrier Balm",
    tagline: "Rescue for a tired barrier",
    category: "Moisturiser",
    price: 1850,
    oldPrice: 0,
    size: "50ml",
    skinTypes: ["Dry", "Sensitive"],
    concerns: ["Dryness", "Ageing"],
    shades: [],
    images: [
      photo("/photos/7691166/pexels-photo-7691166.jpeg"),
      photo("/photos/8015900/pexels-photo-8015900.jpeg")
    ],
    rating: 4.8,
    reviews: 121,
    keyIngredients: ["Ceramide complex", "Cholesterol", "Madecassoside"],
    howToUse: "Use as the last step at night, or on dry patches during the day. A little goes a long way — warm it between fingertips first.",
    description: "A cushiony balm for the weeks when everything stings. The ceramide-and-cholesterol ratio mirrors skin's own lipids, while madecassoside brings down visible redness.",
    badge: "Fragrance free",
    featured: false
  },
  {
    id: "aloe-water-gel",
    name: "Aloe Water Gel Moisturiser",
    tagline: "Cooling hydration for humid days",
    category: "Moisturiser",
    price: 1150,
    oldPrice: 0,
    size: "50ml",
    skinTypes: ["Oily", "Combination", "Sensitive"],
    concerns: ["Oiliness", "Sun care"],
    shades: [],
    images: [
      photo("/photos/15930069/pexels-photo-15930069/free-photo-of-a-bottle-with-a-skincare-product-standing-on-pink-background.jpeg"),
      photo("/photos/10607605/pexels-photo-10607605.jpeg")
    ],
    rating: 4.7,
    reviews: 154,
    keyIngredients: ["Aloe vera juice", "Allantoin", "Green tea"],
    howToUse: "Smooth over cleansed skin after time in the sun. Keep it in the fridge in summer for an extra cooling effect.",
    description: "Ninety-two percent aloe juice, no added fragrance. It cools on contact, calms heat, and hydrates without the film that heavy gels can leave behind.",
    badge: "",
    featured: false
  },
  {
    id: "satin-shield-spf50",
    name: "Satin Shield SPF 50 PA++++",
    tagline: "No white cast, no greasy film",
    category: "Sunscreen",
    price: 1450,
    oldPrice: 1650,
    size: "50ml",
    skinTypes: ["Oily", "Dry", "Combination", "Sensitive", "Normal"],
    concerns: ["Sun care", "Dark spots"],
    shades: [],
    images: [
      croppedPhoto("/photos/8384597/pexels-photo-8384597.jpeg", 900, "right"),
      photo("/photos/1029896/pexels-photo-1029896.jpeg")
    ],
    rating: 4.9,
    reviews: 305,
    keyIngredients: ["Hybrid UV filters", "Niacinamide", "Vitamin E"],
    howToUse: "Apply two finger-lengths as the last step of your morning routine, fifteen minutes before going out. Reapply every three to four hours outdoors.",
    description: "A satin-finish sunscreen that layers invisibly over serum and under makeup. Broad-spectrum SPF 50 PA++++ protection with niacinamide to support fading and no ashy cast on deeper skin tones.",
    badge: "Bestseller",
    featured: true
  },
  {
    id: "dew-veil-spf35",
    name: "Dew Veil SPF 35",
    tagline: "Everyday protection with a glow",
    category: "Sunscreen",
    price: 1150,
    oldPrice: 0,
    size: "40ml",
    skinTypes: ["Normal", "Dry", "Combination"],
    concerns: ["Sun care"],
    shades: [],
    images: [
      photo("/photos/1029896/pexels-photo-1029896.jpeg"),
      croppedPhoto("/photos/8384597/pexels-photo-8384597.jpeg", 900, "right")
    ],
    rating: 4.6,
    reviews: 98,
    keyIngredients: ["UV filters", "Glycerin", "Rice extract"],
    howToUse: "Use generously each morning on face and neck. Pairs well under makeup; let it set for two minutes before foundation.",
    description: "The lighter option for days spent mostly indoors. It leaves a soft sheen rather than a matte finish, so skin still looks like skin.",
    badge: "",
    featured: false
  },
  {
    id: "velvet-lip-tint",
    name: "Velvet Lip Tint",
    tagline: "A stain that stays through cha",
    category: "Makeup",
    price: 690,
    oldPrice: 850,
    size: "4ml",
    skinTypes: ["Oily", "Dry", "Combination", "Sensitive", "Normal"],
    concerns: [],
    shades: [
      { name: "Rosewood", hex: "#A85A5A" },
      { name: "Fig", hex: "#8C4A52" },
      { name: "Peach Nude", hex: "#C98274" },
      { name: "Berry", hex: "#7A2F45" },
      { name: "Terracotta", hex: "#B45C45" }
    ],
    images: [
      photo("/photos/7256145/pexels-photo-7256145.jpeg"),
      photo("/photos/1625037/pexels-photo-1625037.jpeg")
    ],
    rating: 4.8,
    reviews: 187,
    keyIngredients: ["Murumuru butter", "Vitamin E", "Rosehip oil"],
    howToUse: "Swipe once for a veil, twice for a fuller stain. Blot with tissue and press a second layer to lock it in.",
    description: "A soft, watercolour stain that settles into a velvet finish instead of drying out. Five shades chosen to flatter South Asian undertones.",
    badge: "New",
    featured: true
  },
  {
    id: "second-skin-foundation",
    name: "Second Skin Foundation",
    tagline: "Medium coverage, real skin finish",
    category: "Makeup",
    price: 1650,
    oldPrice: 1950,
    size: "30ml",
    skinTypes: ["Oily", "Dry", "Combination", "Sensitive", "Normal"],
    concerns: [],
    shades: [
      { name: "Porcelain", hex: "#F1D5BE" },
      { name: "Ivory", hex: "#E8C3A4" },
      { name: "Sand", hex: "#D9AE87" },
      { name: "Honey", hex: "#C08F63" },
      { name: "Caramel", hex: "#9A6A45" },
      { name: "Espresso", hex: "#6B4630" }
    ],
    images: [
      photo("/photos/7256102/pexels-photo-7256102.jpeg"),
      photo("/photos/7256092/pexels-photo-7256092.jpeg")
    ],
    rating: 4.7,
    reviews: 143,
    keyIngredients: ["Niacinamide", "Squalane", "Soft-focus powders"],
    howToUse: "Buff one pump onto hydrated skin with a damp sponge. Build only where you need it, and set the centre of the face lightly.",
    description: "A breathable, buildable base with a natural satin finish. It blurs without flattening, and the six shades were matched in Dhaka daylight rather than a studio.",
    badge: "",
    featured: false
  },
  {
    id: "rose-petal-palette",
    name: "Rose Petal Eye Palette",
    tagline: "Nine rose-toned mattes and pearls",
    category: "Makeup",
    price: 1450,
    oldPrice: 0,
    size: "12g",
    skinTypes: ["Oily", "Dry", "Combination", "Sensitive", "Normal"],
    concerns: [],
    shades: [],
    images: [
      photo("/photos/32388555/pexels-photo-32388555/free-photo-of-colorful-makeup-palettes-with-brushes.jpeg"),
      photo("/photos/15657763/pexels-photo-15657763/free-photo-of-close-up-of-powder-in-variety-of-colors-in-a-black-tray.jpeg")
    ],
    rating: 4.6,
    reviews: 76,
    keyIngredients: ["Talc-free base", "Mica", "Jojoba ester"],
    howToUse: "Start with the mid-tone through the crease, deepen the outer corner, and tap the pearl shade on the centre of the lid.",
    description: "Nine wearable rose and bronze tones that do not turn grey on warm undertones. Blendable, low-fallout, and small enough to travel in a handbag.",
    badge: "",
    featured: false
  },
  {
    id: "glass-gloss-balm",
    name: "Glass Gloss Balm",
    tagline: "Mirror shine, balm comfort",
    category: "Makeup",
    price: 590,
    oldPrice: 0,
    size: "6ml",
    skinTypes: ["Oily", "Dry", "Combination", "Sensitive", "Normal"],
    concerns: [],
    shades: [
      { name: "Clear", hex: "#F3D3C8" },
      { name: "Rose", hex: "#D98C8C" },
      { name: "Fig", hex: "#B45F6A" },
      { name: "Bronze", hex: "#A97455" }
    ],
    images: [
      photo("/photos/4938271/pexels-photo-4938271.jpeg"),
      photo("/photos/7256082/pexels-photo-7256082.jpeg")
    ],
    rating: 4.8,
    reviews: 204,
    keyIngredients: ["Shea butter", "Hyaluronic spheres", "Peppermint oil"],
    howToUse: "Swipe on bare lips or over lip tint. Reapply after meals — it is a gloss, not a long-wear stain.",
    description: "The comfort of a balm with the shine of a gloss. Non-sticky, lightly minty, and layerable over any tint in the collection.",
    badge: "Bestseller",
    featured: true
  },
  {
    id: "feather-lash-mascara",
    name: "Feather Lash Mascara",
    tagline: "Definition without clumps",
    category: "Makeup",
    price: 850,
    oldPrice: 0,
    size: "8ml",
    skinTypes: ["Oily", "Dry", "Combination", "Sensitive", "Normal"],
    concerns: [],
    shades: [],
    images: [
      photo("/photos/4938457/pexels-photo-4938457.jpeg"),
      photo("/photos/7256108/pexels-photo-7256108.jpeg")
    ],
    rating: 4.7,
    reviews: 165,
    keyIngredients: ["Beeswax", "Provitamin B5", "Carnauba wax"],
    howToUse: "Wiggle the wand at the root and sweep upward. One coat for daytime, two for evening. Removes with warm water and cleanser.",
    description: "A slim, tapered brush that separates as it builds. Smudge-resistant in humidity but easy to remove at night, with no flaking onto the cheek.",
    badge: "",
    featured: false
  },
  {
    id: "rosemary-root-oil",
    name: "Rosemary Root Oil",
    tagline: "A weekly ritual for the scalp",
    category: "Hair",
    price: 1250,
    oldPrice: 1450,
    size: "100ml",
    skinTypes: [],
    concerns: [],
    shades: [],
    images: [
      photo("/photos/4408447/pexels-photo-4408447.jpeg"),
      photo("/photos/17307533/pexels-photo-17307533/free-photo-of-organic-beauty-products-in-bottles-on-table.jpeg")
    ],
    rating: 4.9,
    reviews: 223,
    keyIngredients: ["Rosemary leaf oil", "Bhringraj", "Amla", "Jojoba"],
    howToUse: "Section dry hair and massage a few drops into the scalp. Leave for thirty minutes, then shampoo. Use once or twice a week.",
    description: "A lightweight, non-greasy scalp oil built on rosemary, bhringraj and amla. It conditions the scalp and makes weekly wash-day massage feel like a ritual.",
    badge: "Bestseller",
    featured: true
  },
  {
    id: "silk-repair-shampoo",
    name: "Silk Repair Shampoo",
    tagline: "Sulphate-free, humidity-proof slip",
    category: "Hair",
    price: 1150,
    oldPrice: 0,
    size: "300ml",
    skinTypes: [],
    concerns: [],
    shades: [],
    images: [
      photo("/photos/7440056/pexels-photo-7440056.jpeg"),
      photo("/photos/8167172/pexels-photo-8167172.jpeg")
    ],
    rating: 4.7,
    reviews: 118,
    keyIngredients: ["Hydrolysed silk", "Argan oil", "Coconut-derived cleansers"],
    howToUse: "Massage into soaking-wet scalp, rinse, and repeat only if you use heavy styling products. Follow with conditioner mid-shaft to ends.",
    description: "A gentle, sulphate-free wash that still produces a satisfying lather. Hydrolysed silk smooths the cuticle so hair dries with less frizz in the monsoon.",
    badge: "",
    featured: false
  },
  {
    id: "argan-repair-conditioner",
    name: "Argan Repair Conditioner",
    tagline: "Softness without the weight",
    category: "Hair",
    price: 1250,
    oldPrice: 0,
    size: "250ml",
    skinTypes: [],
    concerns: [],
    shades: [],
    images: [
      photo("/photos/6167870/pexels-photo-6167870.jpeg"),
      photo("/photos/7814991/pexels-photo-7814991.jpeg")
    ],
    rating: 4.6,
    reviews: 91,
    keyIngredients: ["Argan oil", "Rice protein", "Behentrimonium methosulfate"],
    howToUse: "Apply from mid-shaft to ends, comb through with fingers, and leave for two minutes. Rinse with cool water for extra shine.",
    description: "A rich but rinseable conditioner that detangles without leaving a coating. Rice protein adds strength; argan oil brings back the softness.",
    badge: "",
    featured: false
  },
  {
    id: "whipped-shea-lotion",
    name: "Whipped Shea Body Lotion",
    tagline: "All-day softness, fast absorption",
    category: "Body",
    price: 950,
    oldPrice: 1100,
    size: "250ml",
    skinTypes: ["Dry", "Sensitive", "Normal"],
    concerns: ["Dryness"],
    shades: [],
    images: [
      photo("/photos/8054404/pexels-photo-8054404.jpeg"),
      photo("/photos/27742135/pexels-photo-27742135/free-photo-of-milk-body-lotion-for-dry-oily-skin-online.jpeg")
    ],
    rating: 4.8,
    reviews: 209,
    keyIngredients: ["Shea butter", "Oat milk", "Niacinamide"],
    howToUse: "Massage into damp skin after a shower, focusing on elbows, knees and shins. Dress after a minute — it absorbs quickly.",
    description: "A whipped lotion that feels like mousse and finishes like silk. Unscented, so it layers comfortably with perfume and will not fight your sunscreen.",
    badge: "Bestseller",
    featured: true
  },
  {
    id: "rose-body-butter",
    name: "Rose Body Butter",
    tagline: "An evening treatment for dry skin",
    category: "Body",
    price: 1150,
    oldPrice: 0,
    size: "200ml",
    skinTypes: ["Dry", "Normal"],
    concerns: ["Dryness", "Ageing"],
    shades: [],
    images: [
      photo("/photos/10221858/pexels-photo-10221858.jpeg"),
      photo("/photos/15123573/pexels-photo-15123573/free-photo-of-water-drops-on-petals.jpeg")
    ],
    rating: 4.7,
    reviews: 137,
    keyIngredients: ["Shea butter", "Rosehip oil", "Damask rose"],
    howToUse: "Warm a small scoop between palms and press into very dry areas before bed. Wear cotton sleeves or socks over the top for an intensive treatment.",
    description: "A dense, slow-melting butter with a true rose note. Best on damp skin at night, when the rich texture has time to do its work.",
    badge: "",
    featured: false
  },
  {
    id: "coffee-honey-polish",
    name: "Coffee & Honey Body Polish",
    tagline: "A Sunday reset in a jar",
    category: "Body",
    price: 850,
    oldPrice: 0,
    size: "200g",
    skinTypes: ["Oily", "Combination", "Normal"],
    concerns: ["Acne", "Oiliness"],
    shades: [],
    images: [
      photo("/photos/27860845/pexels-photo-27860845/free-photo-of-a-woman-s-body-with-yellow-powder-on-her-chest.jpeg"),
      photo("/photos/7020265/pexels-photo-7020265.jpeg")
    ],
    rating: 4.6,
    reviews: 84,
    keyIngredients: ["Robusta coffee", "Sundarban honey", "Coconut oil"],
    howToUse: "Massage onto damp skin in the shower using circular motions. Rinse warm, not hot, and moisturise within three minutes. Use twice a week.",
    description: "A grainy, honey-sweet scrub that wakes up dull skin. The coffee grounds break up texture while honey leaves just enough slip — not the oil slick some sugar scrubs leave behind.",
    badge: "Low stock",
    featured: false
  }
];

function getProduct(id) {
  return PRODUCTS.find(function (p) { return p.id === id; }) || null;
}

function productShade(product, name) {
  if (!product || !name) return null;
  return product.shades.find(function (s) { return s.name === name; }) || null;
}
