/* ============================================================
   AURÉA — theme configuration
   Owners: edit this file only. Every page reads from CONFIG.
   ============================================================ */

const CONFIG = {
  brandName: "Auréa",
  brandTagline: "Skin Atelier",
  brandLine: "Small-batch skincare and colour, formulated for humid Bangladeshi skin.",

  /* International format — no +, no spaces. */
  whatsappNumber: "8801817807594",

  currency: "৳",

  delivery: {
    insideDhaka: 70,
    outsideDhaka: 150,
    insideTime: "1–2 working days",
    outsideTime: "2–4 working days"
  },

  storageKeys: {
    cart: "gb_cart",
    address: "gb_address",
    wishlist: "gb_wishlist",
    quiz: "gb_quiz",
    waTip: "gb_wa_tip"
  },

  contact: {
    phoneDisplay: "+880 1817 807594",
    email: "hello@aurea.com.bd",
    address: "House 12, Road 7, Gulshan 1, Dhaka 1212",
    hours: "Saturday–Thursday, 10am – 8pm"
  },

  social: {
    facebook: "https://www.facebook.com/",
    instagram: "https://www.instagram.com/",
    youtube: "https://www.youtube.com/",
    tiktok: "https://www.tiktok.com/"
  }
};

window.CONFIG = CONFIG;

/* ---------- shared helpers ---------- */

/* Bangladeshi grouping: 125000 -> ৳1,25,000 */
function formatPrice(value) {
  const n = Math.round(Number(value) || 0);
  let s = String(Math.abs(n));
  if (s.length > 3) {
    const last3 = s.slice(-3);
    let rest = s.slice(0, -3);
    rest = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ",");
    s = rest + "," + last3;
  }
  return CONFIG.currency + s;
}

/* wa.me hand-off — nothing is sent until the customer presses send. */
function waLink(message) {
  return "https://wa.me/" + CONFIG.whatsappNumber + "?text=" + encodeURIComponent(message || "");
}

function getPath(obj, path) {
  return path.split(".").reduce(function (acc, key) {
    return acc && acc[key] !== undefined ? acc[key] : undefined;
  }, obj);
}

/* Fill any element marked data-config="delivery.insideDhaka". */
function fillConfig(root) {
  (root || document).querySelectorAll("[data-config]").forEach(function (node) {
    const key = node.getAttribute("data-config");
    let value = key === "deliveryInside" ? formatPrice(CONFIG.delivery.insideDhaka)
      : key === "deliveryOutside" ? formatPrice(CONFIG.delivery.outsideDhaka)
      : getPath(CONFIG, key);
    if (value === undefined) return;
    if (node.tagName === "IMG") node.alt = value;
    else node.textContent = value;
  });

  (root || document).querySelectorAll("[data-config-href]").forEach(function (node) {
    const value = getPath(CONFIG, node.getAttribute("data-config-href"));
    if (typeof value === "string" && value) node.setAttribute("href", value);
  });

  (root || document).querySelectorAll("[data-wa]").forEach(function (node) {
    let msg = node.getAttribute("data-wa") || "Hi " + CONFIG.brandName + ", I need skincare advice";
    msg = msg.replace(/\{brand\}/g, CONFIG.brandName);
    node.setAttribute("href", waLink(msg));
    node.setAttribute("target", "_blank");
    node.setAttribute("rel", "noopener");
  });

  (root || document).querySelectorAll("[data-wa-number]").forEach(function (node) {
    node.setAttribute("href", "https://wa.me/" + CONFIG.whatsappNumber);
    node.setAttribute("target", "_blank");
    node.setAttribute("rel", "noopener");
  });

  (root || document).querySelectorAll("[data-tel]").forEach(function (node) {
    node.setAttribute("href", "tel:" + CONFIG.contact.phoneDisplay.replace(/\s/g, ""));
  });

  (root || document).querySelectorAll("[data-mail]").forEach(function (node) {
    node.setAttribute("href", "mailto:" + CONFIG.contact.email);
  });

  (root || document).querySelectorAll("[data-year]").forEach(function (node) {
    node.textContent = new Date().getFullYear();
  });
}

document.addEventListener("DOMContentLoaded", function () { fillConfig(); });
