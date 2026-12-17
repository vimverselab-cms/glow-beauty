/* ============================================================
   AURÉA — product details page
   Reads ?id=..., renders gallery, shades, accordions, related.
   ============================================================ */

(function () {
  "use strict";

  const esc = function (value) { return Glow.escapeHTML(value); };
  const params = new URLSearchParams(window.location.search);
  const product = getProduct(params.get("id"));
  let qty = 1;
  let selectedShade = null;

  function orderTime() {
    try {
      return new Intl.DateTimeFormat("en-GB", {
        day: "2-digit", month: "short", year: "numeric",
        hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Dhaka"
      }).format(new Date());
    } catch (e) { return new Date().toString(); }
  }

  function setMeta(name, content, attr) {
    if (!content) return;
    const selector = (attr || "name") + '="' + name + '"';
    let node = document.head.querySelector('meta[' + selector + ']');
    if (!node) {
      node = document.createElement("meta");
      node.setAttribute(attr || "name", name);
      document.head.appendChild(node);
    }
    node.setAttribute("content", content);
  }

  function injectProductSchema() {
    const data = {
      "@context": "https://schema.org",
      "@type": "Product",
      name: product.name,
      image: [sizedImage(product.images[0], 1200), sizedImage(product.images[1] || product.images[0], 1200)],
      description: product.description,
      sku: product.id,
      category: product.category,
      brand: { "@type": "Brand", name: CONFIG.brandName },
      aggregateRating: {
        "@type": "AggregateRating",
        ratingValue: product.rating,
        reviewCount: product.reviews,
        bestRating: 5
      },
      offers: {
        "@type": "Offer",
        url: window.location.href,
        priceCurrency: "BDT",
        price: product.price,
        availability: "https://schema.org/InStock",
        itemCondition: "https://schema.org/NewCondition"
      }
    };
    const script = document.createElement("script");
    script.type = "application/ld+json";
    script.setAttribute("data-product-schema", "1");
    script.textContent = JSON.stringify(data);
    document.head.appendChild(script);
  }

  function notFound() {
    const grid = document.getElementById("pdpGrid");
    const box = document.getElementById("pdpNotFound");
    if (grid) grid.hidden = true;
    if (box) box.hidden = false;
    document.title = "Product not found — " + CONFIG.brandName;
    const crumb = document.getElementById("crumbName");
    if (crumb) crumb.textContent = "Not found";
    Glow.refreshIcons();
  }

  function renderGallery() {
    const main = document.getElementById("pdpMainImg");
    const thumbs = document.getElementById("pdpThumbs");
    if (!main || !thumbs) return;
    main.src = sizedImage(product.images[0], 1200);
    main.alt = product.name + " — main product photo";
    main.onerror = function () { this.onerror = null; this.src = "/assets/img/fallback-product.svg"; };
    thumbs.innerHTML = product.images.map(function (src, i) {
      return '<button class="pdp-thumb' + (i === 0 ? " is-active" : "") + '" type="button" data-thumb="' + i + '"' +
        ' aria-label="Show image ' + (i + 1) + ' of ' + product.images.length + '">' +
        '<img src="' + sizedImage(src, 200) + '" alt="' + esc(product.name) + ' thumbnail ' + (i + 1) + '" width="84" height="84"' +
        ' loading="lazy" onerror="this.onerror=null;this.src=\'/assets/img/fallback-product.svg\'"></button>';
    }).join("");
    thumbs.addEventListener("click", function (e) {
      const btn = e.target.closest("[data-thumb]");
      if (!btn) return;
      const i = Number(btn.getAttribute("data-thumb"));
      main.src = sizedImage(product.images[i], 1200);
      main.alt = product.name + " — photo " + (i + 1);
      thumbs.querySelectorAll(".pdp-thumb").forEach(function (t) { t.classList.remove("is-active"); });
      btn.classList.add("is-active");
    });
    document.getElementById("pdpMainBtn").addEventListener("click", function () {
      Glow.openLightbox(product.images, 0, product.name);
    });
    Glow.bindImageFade(thumbs);
  }

  function accordionHTML() {
    const deliveryHTML = "Delivery is " + formatPrice(CONFIG.delivery.insideDhaka) + " inside Dhaka (" +
      CONFIG.delivery.insideTime + ") and " + formatPrice(CONFIG.delivery.outsideDhaka) + " outside Dhaka (" +
      CONFIG.delivery.outsideTime + "). Cash on delivery is available nationwide. Unopened products can be returned within 7 days of delivery; " +
      "opened skincare and makeup cannot be returned for hygiene reasons. Read the full <a href=\"/policy#refund\">refund policy</a>.";
    return '' +
      '<div class="acc-item is-open">' +
        '<button class="acc-btn" type="button" aria-expanded="true">Description <span class="plus" aria-hidden="true"></span></button>' +
        '<div class="acc-panel"><div><p>' + esc(product.description) + "</p></div></div>" +
      "</div>" +
      '<div class="acc-item">' +
        '<button class="acc-btn" type="button" aria-expanded="false">Key ingredients <span class="plus" aria-hidden="true"></span></button>' +
        '<div class="acc-panel"><div><ul>' + product.keyIngredients.map(function (i) { return "<li>" + esc(i) + "</li>"; }).join("") + "</ul></div></div>" +
      "</div>" +
      '<div class="acc-item">' +
        '<button class="acc-btn" type="button" aria-expanded="false">How to use <span class="plus" aria-hidden="true"></span></button>' +
        '<div class="acc-panel"><div><p>' + esc(product.howToUse) + "</p></div></div>" +
      "</div>" +
      '<div class="acc-item">' +
        '<button class="acc-btn" type="button" aria-expanded="false">Suitable for <span class="plus" aria-hidden="true"></span></button>' +
        '<div class="acc-panel"><div><p>' +
          (product.skinTypes.length ? "Best for " + esc(product.skinTypes.join(", ").toLowerCase()) + " skin." : "Suitable for all hair types.") +
          (product.concerns.length ? " Formulated with " + esc(product.concerns.join(", ").toLowerCase()) + " in mind." : "") +
          " If your skin is very reactive, patch-test behind the ear for two nights first." +
        "</p></div></div>" +
      "</div>" +
      '<div class="acc-item">' +
        '<button class="acc-btn" type="button" aria-expanded="false">Delivery &amp; returns <span class="plus" aria-hidden="true"></span></button>' +
        '<div class="acc-panel"><div><p>' + deliveryHTML + "</p></div></div>" +
      "</div>";
  }

  function renderInfo() {
    const info = document.getElementById("pdpInfo");
    if (!info) return;
    const save = product.oldPrice ? Math.round((1 - product.price / product.oldPrice) * 100) : 0;
    const shadeMarkup = product.shades.length
      ? '<div class="attr-row" id="shadeRow">' +
          '<div class="attr-label"><span>Shade</span><b id="shadeName">' + esc(product.shades[0].name) + "</b></div>" +
          '<div class="shade-picker" role="group" aria-label="Choose a shade">' +
            product.shades.map(function (shade, i) {
              return '<button class="shade-option' + (i === 0 ? " is-active" : "") + '" type="button" data-shade="' + esc(shade.name) + '"' +
                ' aria-pressed="' + (i === 0) + '" aria-label="' + esc(shade.name) + '">' +
                '<span class="dot" style="background:' + shade.hex + '"></span>' + esc(shade.name) + "</button>";
            }).join("") +
          "</div>" +
        "</div>"
      : "";
    const wishOn = Glow.getWishlist().indexOf(product.id) > -1;

    info.innerHTML = '' +
      '<span class="eyebrow" style="margin-bottom:14px">' + esc(product.category) + " · " + esc(product.size) + "</span>" +
      '<h1 class="pdp-title">' + esc(product.name) + "</h1>" +
      '<p class="pdp-tagline">' + esc(product.tagline) + "</p>" +
      '<div class="pdp-rating">' + Glow.starsHTML(product.rating) +
        "<b>" + product.rating.toFixed(1) + "</b><span>(" + product.reviews + " reviews)</span>" +
        '<span aria-hidden="true">·</span><span class="verified"><i data-lucide="badge-check"></i> Authentic</span>' +
      "</div>" +
      '<div class="pdp-price-row">' +
        '<span class="pdp-price">' + formatPrice(product.price) + "</span>" +
        (product.oldPrice ? '<span class="pdp-old">' + formatPrice(product.oldPrice) + "</span>" : "") +
        (save > 0 ? '<span class="pdp-save">Save ' + save + "%</span>" : "") +
        '<span class="pdp-size">' + esc(product.size) + "</span>" +
      "</div>" +
      '<p class="pdp-desc">' + esc(product.description) + "</p>" +
      (product.skinTypes.length
        ? '<div class="attr-row"><div class="attr-label"><span>Skin type</span></div><div class="attr-chips">' +
          product.skinTypes.map(function (t) { return '<span class="chip">' + esc(t) + "</span>"; }).join("") + "</div></div>"
        : '<div class="attr-row"><div class="attr-label"><span>Hair type</span></div><div class="attr-chips"><span class="chip">All hair types</span></div></div>') +
      (product.concerns.length
        ? '<div class="attr-row"><div class="attr-label"><span>Works on</span></div><div class="attr-chips">' +
          product.concerns.map(function (c) { return '<span class="chip">' + esc(c) + "</span>"; }).join("") + "</div></div>"
        : "") +
      shadeMarkup +
      '<div class="buy-row">' +
        '<div class="qty-lg" aria-label="Quantity">' +
          '<button type="button" id="qtyMinus" aria-label="Decrease quantity"><i data-lucide="minus"></i></button>' +
          '<span id="qtyValue">1</span>' +
          '<button type="button" id="qtyPlus" aria-label="Increase quantity"><i data-lucide="plus"></i></button>' +
        "</div>" +
        '<button class="btn btn-primary" type="button" id="addToBagBtn">Add to bag <i data-lucide="shopping-bag"></i></button>' +
      "</div>" +
      '<div class="buy-secondary">' +
        '<a class="btn btn-wa btn-sm" id="orderWa" href="#" target="_blank" rel="noopener">Order on WhatsApp <i data-lucide="message-circle"></i></a>' +
        '<button class="wish-toggle' + (wishOn ? " is-on" : "") + '" type="button" data-wish="' + product.id + '"' +
          ' aria-pressed="' + wishOn + '" aria-label="' + (wishOn ? "Remove " : "Save ") + esc(product.name) + (wishOn ? " from wishlist" : " to wishlist") + '">' +
          '<i data-lucide="heart"></i> Wishlist</button>' +
      "</div>" +
      '<div class="pdp-delivery">' +
        '<i data-lucide="truck"></i>' +
        "<p>Inside Dhaka " + formatPrice(CONFIG.delivery.insideDhaka) + " · Outside Dhaka " +
        formatPrice(CONFIG.delivery.outsideDhaka) + ". Dispatched within 24 hours, Sunday to Thursday. " +
        '<a data-wa="Hi {brand}, I have a delivery question about ' + esc(product.name) + '." href="https://wa.me/" target="_blank" rel="noopener">Ask us anything</a>.</p>' +
      "</div>" +
      '<div class="pdp-accordions" id="pdpAccordions">' + accordionHTML() + "</div>";

    selectedShade = product.shades.length ? product.shades[0].name : null;

    const add = document.getElementById("addToBagBtn");
    if (add) {
      add.addEventListener("click", function () {
        Glow.addToCart(product.id, qty, selectedShade, document.getElementById("pdpMainImg"));
      });
    }

    const minus = document.getElementById("qtyMinus");
    const plus = document.getElementById("qtyPlus");
    const value = document.getElementById("qtyValue");
    if (minus && plus && value) {
      minus.addEventListener("click", function () {
        qty = Math.max(1, qty - 1);
        value.textContent = qty;
        minus.disabled = qty === 1;
        updateWaLink();
      });
      plus.addEventListener("click", function () {
        qty = Math.min(10, qty + 1);
        value.textContent = qty;
        minus.disabled = false;
        updateWaLink();
      });
      minus.disabled = true;
    }

    const shadePicker = info.querySelector(".shade-picker");
    if (shadePicker) {
      shadePicker.addEventListener("click", function (e) {
        const btn = e.target.closest("[data-shade]");
        if (!btn) return;
        selectedShade = btn.getAttribute("data-shade");
        shadePicker.querySelectorAll(".shade-option").forEach(function (opt) {
          const on = opt === btn;
          opt.classList.toggle("is-active", on);
          opt.setAttribute("aria-pressed", String(on));
        });
        const label = document.getElementById("shadeName");
        if (label) label.textContent = selectedShade;
        updateWaLink();
      });
    }

    const orderWa = document.getElementById("orderWa");
    if (orderWa) {
      orderWa.addEventListener("click", function (e) {
        e.preventDefault();
        window.open(waLink(buildSingleOrder()), "_blank", "noopener");
      });
    }

    info.addEventListener("click", function (e) {
      const btn = e.target.closest(".acc-btn");
      if (!btn) return;
      const item = btn.closest(".acc-item");
      const open = item.classList.contains("is-open");
      info.querySelectorAll(".acc-item").forEach(function (node) {
        node.classList.remove("is-open");
        const b = node.querySelector(".acc-btn");
        if (b) b.setAttribute("aria-expanded", "false");
      });
      if (!open) {
        item.classList.add("is-open");
        btn.setAttribute("aria-expanded", "true");
      }
    });

    updateWaLink();
    fillConfig(info);
    Glow.refreshIcons(info);
    Glow.bindImageFade(info);
  }

  function buildSingleOrder() {
    const line = product.name +
      (selectedShade ? " (Shade: " + selectedShade + ", " + product.size + ")" : " (" + product.size + ")") +
      " [ID: " + product.id + "] × " + qty + " = " + formatPrice(product.price * qty);
    return [
      "🌸 NEW BEAUTY ORDER",
      "",
      "🛍️ Items:",
      "1. " + line,
      "",
      "Subtotal: " + formatPrice(product.price * qty),
      "Delivery: To be confirmed",
      "Payment: Cash on Delivery",
      "📝 I will share my name, phone and address in this chat.",
      "",
      "Order time: " + orderTime()
    ].join("\n");
  }

  function updateWaLink() {
    const link = document.getElementById("orderWa");
    if (link) link.href = waLink(buildSingleOrder());
  }

  function renderRelated() {
    const related = PRODUCTS.filter(function (p) {
      return p.id !== product.id && p.category === product.category;
    }).sort(function (a, b) { return b.rating - a.rating; });
    const fillers = PRODUCTS.filter(function (p) {
      return p.id !== product.id && p.featured && related.indexOf(p) === -1;
    });
    while (related.length < 4 && fillers.length) related.push(fillers.shift());
    const grid = document.getElementById("relatedGrid");
    const section = document.getElementById("relatedSection");
    if (!grid || !section) return;
    grid.innerHTML = related.slice(0, 4).map(Glow.productCardHTML).join("");
    section.hidden = false;
    Glow.refreshIcons(grid);
    Glow.bindImageFade(grid);
    Glow.initReveal();

    const treatCategory = product.category === "Serum" ? "Moisturiser" : "Serum";
    const picks = [];
    function bestFrom(category) {
      return PRODUCTS.filter(function (p) { return p.category === category && p.id !== product.id; })
        .sort(function (a, b) { return b.rating - a.rating; })[0];
    }
    [bestFrom("Cleanser"), bestFrom(treatCategory), bestFrom("Sunscreen")].forEach(function (p) {
      if (p && picks.indexOf(p) === -1) picks.push(p);
    });
    const routineGrid = document.getElementById("routineSuggest");
    const routineSection = document.getElementById("routineSuggestSection");
    if (routineGrid && routineSection && picks.length) {
      routineGrid.innerHTML = picks.map(Glow.productCardHTML).join("");
      routineSection.hidden = false;
      Glow.refreshIcons(routineGrid);
      Glow.bindImageFade(routineGrid);
    }
  }

  function renderMeta() {
    document.title = product.name + " — " + CONFIG.brandName;
    const description = product.tagline + ". " + product.description.slice(0, 130) + "…";
    setMeta("description", description);
    setMeta("og:title", product.name + " — " + CONFIG.brandName, "property");
    setMeta("og:description", description, "property");
    setMeta("og:image", sizedImage(product.images[0], 1200), "property");
    setMeta("twitter:title", product.name + " — " + CONFIG.brandName);
    setMeta("twitter:description", description);
    setMeta("twitter:image", sizedImage(product.images[0], 1200));
    const crumbName = document.getElementById("crumbName");
    if (crumbName) crumbName.textContent = product.name;
    const crumbCat = document.getElementById("crumbCategory");
    if (crumbCat) crumbCat.textContent = product.category;
    injectProductSchema();
  }

  function initMobileBar() {
    const bar = document.getElementById("mobileBuyBar");
    if (!bar) return;
    bar.hidden = false;
    document.getElementById("mbPrice").textContent = formatPrice(product.price);
    document.getElementById("mbName").textContent = product.name;
    document.getElementById("mbAdd").addEventListener("click", function () {
      Glow.addToCart(product.id, qty, selectedShade, document.getElementById("pdpMainImg"));
    });
  }

  function boot() {
    if (!product) { notFound(); return; }
    document.getElementById("pdpGrid").hidden = false;
    renderGallery();
    renderInfo();
    renderRelated();
    renderMeta();
    initMobileBar();
    Glow.refreshIcons();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
