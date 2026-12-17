/* ============================================================
   AURÉA — bag, wishlist, search and shared page chrome
   Loaded on every page after config.js and products.js.
   ============================================================ */

(function () {
  "use strict";

  const KEYS = CONFIG.storageKeys;

  /* ---------- storage ---------- */
  function readStore(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  }
  function writeStore(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* private mode */ }
  }
  function removeStore(key) {
    try { localStorage.removeItem(key); } catch (e) { /* noop */ }
  }

  function escapeHTML(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function refreshIcons(scope) {
    if (window.lucide && typeof window.lucide.createIcons === "function") {
      window.lucide.createIcons({ attrs: { "stroke-width": 1.6 } });
    }
  }

  function bindImageFade(scope) {
    (scope || document).querySelectorAll("img.fade-img").forEach(function (img) {
      if (img.dataset.fadeBound) return;
      img.dataset.fadeBound = "1";
      const done = function () { img.classList.add("is-loaded"); };
      if (img.complete && img.naturalWidth > 0) done();
      else img.addEventListener("load", done, { once: true });
      img.addEventListener("error", done, { once: true });
    });
  }

  /* ---------- bag state ---------- */
  function lineKey(item) { return item.id + "::" + (item.shade || ""); }

  function getCart() {
    const raw = readStore(KEYS.cart, []);
    if (!Array.isArray(raw) || typeof getProduct !== "function") return [];
    return raw.filter(function (item) {
      return item && getProduct(item.id) && Number(item.qty) > 0;
    }).map(function (item) {
      return { id: item.id, qty: Math.max(1, Math.min(99, Number(item.qty))), shade: item.shade || null };
    });
  }
  function setCart(cart) {
    writeStore(KEYS.cart, cart);
    renderCounts();
    renderCart();
    document.dispatchEvent(new CustomEvent("glow:cart"));
  }
  function cartCount() {
    return getCart().reduce(function (sum, item) { return sum + item.qty; }, 0);
  }
  function cartSubtotal() {
    return getCart().reduce(function (sum, item) {
      const product = getProduct(item.id);
      return sum + (product ? product.price * item.qty : 0);
    }, 0);
  }

  function addToCart(productId, qty, shade, sourceEl) {
    const product = getProduct(productId);
    if (!product) return;
    const chosen = shade || (product.shades && product.shades.length ? product.shades[0].name : null);
    const cart = getCart();
    const key = productId + "::" + (chosen || "");
    const existing = cart.find(function (item) { return lineKey(item) === key; });
    if (existing) existing.qty = Math.min(99, existing.qty + (qty || 1));
    else cart.push({ id: productId, qty: qty || 1, shade: chosen });
    writeStore(KEYS.cart, cart);
    renderCounts(true);
    renderCart();
    document.dispatchEvent(new CustomEvent("glow:cart"));
    toast(product.name + " added to your glow kit");
    flyToBag(sourceEl, product.images[0]);
  }

  function setQty(key, qty) {
    let cart = getCart();
    if (qty <= 0) { cart = cart.filter(function (i) { return lineKey(i) !== key; }); }
    else {
      const line = cart.find(function (i) { return lineKey(i) === key; });
      if (line) line.qty = Math.min(99, qty);
    }
    setCart(cart);
  }

  function removeLine(key) {
    const cart = getCart().filter(function (i) { return lineKey(i) !== key; });
    setCart(cart);
  }

  function clearCart() {
    removeStore(KEYS.cart);
    renderCounts();
    renderCart();
    document.dispatchEvent(new CustomEvent("glow:cart"));
  }

  /* ---------- wishlist ---------- */
  function getWishlist() {
    const raw = readStore(KEYS.wishlist, []);
    return Array.isArray(raw) ? raw.filter(function (id) { return getProduct(id); }) : [];
  }
  function toggleWishlist(id) {
    const list = getWishlist();
    const product = getProduct(id);
    if (!product) return;
    const idx = list.indexOf(id);
    if (idx > -1) {
      list.splice(idx, 1);
      toast(product.name + " removed from wishlist", "heart-off");
    } else {
      list.push(id);
      toast(product.name + " saved to wishlist", "heart");
    }
    writeStore(KEYS.wishlist, list);
    renderCounts();
    renderCart();
    renderWishlist();
    document.querySelectorAll('[data-wish="' + id + '"]').forEach(function (btn) {
      const on = list.indexOf(id) > -1;
      btn.classList.toggle("is-on", on);
      btn.setAttribute("aria-pressed", String(on));
      btn.setAttribute("aria-label", (on ? "Remove " : "Save ") + product.name + (on ? " from wishlist" : " to wishlist"));
    });
  }

  /* ---------- formatting ---------- */
  function starsHTML(rating) {
    return '<span class="stars" style="--rating:' + Number(rating || 5) + '" aria-label="Rated ' +
      Number(rating || 5).toFixed(1) + ' out of 5"><i></i></span>';
  }

  function productCardHTML(product) {
    const wishOn = getWishlist().indexOf(product.id) > -1;
    const chips = product.skinTypes.slice(0, 2).map(function (type) {
      return '<span class="chip">' + escapeHTML(type) + "</span>";
    });
    if (product.skinTypes.length > 2) chips.push('<span class="chip">+' + (product.skinTypes.length - 2) + "</span>");
    if (!chips.length && product.category === "Hair") chips.push('<span class="chip">All hair types</span>');
    const badge = product.badge
      ? '<span class="card-badge' + (product.badge === "Bestseller" ? " badge-gold" : "") + '">' + escapeHTML(product.badge) + "</span>"
      : "";
    return '' +
      '<article class="product-card" data-reveal="scale">' +
        '<div class="card-media">' +
          '<a href="/product?id=' + encodeURIComponent(product.id) + '" aria-label="View ' + escapeHTML(product.name) + '">' +
            '<img class="fade-img" src="' + sizedImage(product.images[0], 700) + '" alt="' + escapeHTML(product.name) + ' — ' + escapeHTML(product.tagline) + '"' +
            ' width="400" height="500" loading="lazy" onerror="this.onerror=null;this.src=\'/assets/img/fallback-product.svg\'">' +
          "</a>" +
          badge +
          '<button class="card-wish' + (wishOn ? " is-on" : "") + '" type="button" data-wish="' + product.id + '"' +
            ' aria-pressed="' + wishOn + '" aria-label="' + (wishOn ? "Remove " : "Save ") + escapeHTML(product.name) + (wishOn ? " from wishlist" : " to wishlist") + '">' +
            '<i data-lucide="heart"></i>' +
          "</button>" +
          '<button class="quick-add" type="button" data-quick-add="' + product.id + '" aria-label="Add ' + escapeHTML(product.name) + ' to bag">' +
            '<i data-lucide="plus"></i>' +
          "</button>" +
        "</div>" +
        '<div class="card-body">' +
          '<div class="card-eyebrow"><span>' + escapeHTML(product.category) + "</span><span>" + escapeHTML(product.size) + "</span></div>" +
          '<h3 class="card-title"><a href="/product?id=' + encodeURIComponent(product.id) + '">' + escapeHTML(product.name) + "</a></h3>" +
          '<p class="card-tagline">' + escapeHTML(product.tagline) + "</p>" +
          '<div class="card-chips">' + chips.join("") + "</div>" +
          '<div class="card-rating">' + starsHTML(product.rating) + "<b>" + product.rating.toFixed(1) + "</b><span>(" + product.reviews + ")</span></div>" +
          '<div class="card-foot"><div class="card-price">' + formatPrice(product.price) +
            (product.oldPrice ? '<span class="card-old">' + formatPrice(product.oldPrice) + "</span>" : "") +
            "<small>" + escapeHTML(product.size) + "</small></div>" +
          "</div>" +
        "</div>" +
      "</article>";
  }

  /* ---------- toasts ---------- */
  function toast(message, icon) {
    const stack = document.getElementById("toastStack");
    if (!stack) return;
    while (stack.children.length >= 3) stack.removeChild(stack.firstElementChild);
    const el = document.createElement("div");
    el.className = "toast";
    el.setAttribute("role", "status");
    el.innerHTML = '<i data-lucide="' + (icon || "check") + '"></i><span>' + message + "</span>";
    stack.appendChild(el);
    refreshIcons(el);
    requestAnimationFrame(function () { el.classList.add("is-in"); });
    setTimeout(function () {
      el.classList.remove("is-in");
      el.classList.add("is-out");
      setTimeout(function () { el.remove(); }, 450);
    }, 3600);
  }

  /* ---------- fly to bag ---------- */
  function flyToBag(sourceEl, src) {
    if (!sourceEl || !src) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const bag = document.querySelector("[data-bag-open]");
    if (!bag) return;
    const start = sourceEl.getBoundingClientRect();
    const end = bag.getBoundingClientRect();
    const img = document.createElement("img");
    img.src = src;
    img.alt = "";
    img.className = "fly-img";
    img.style.left = start.left + "px";
    img.style.top = start.top + "px";
    img.style.width = Math.min(start.width, 130) + "px";
    img.style.height = Math.min(start.height, 160) + "px";
    document.body.appendChild(img);
    const dx = end.left + end.width / 2 - (start.left + Math.min(start.width, 130) / 2);
    const dy = end.top + end.height / 2 - (start.top + Math.min(start.height, 160) / 2);
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        img.style.transform = "translate(" + dx + "px," + dy + "px) scale(.16) rotate(12deg)";
        img.style.opacity = "0.25";
      });
    });
    setTimeout(function () { img.remove(); }, 820);
    bag.classList.add("bump");
    const count = bag.querySelector(".count");
    if (count) count.classList.add("bump");
    setTimeout(function () {
      bag.classList.remove("bump");
      if (count) count.classList.remove("bump");
    }, 600);
  }

  /* ---------- render counts ---------- */
  function renderCounts(bump) {
    const count = cartCount();
    document.querySelectorAll("[data-bag-count]").forEach(function (node) {
      node.textContent = String(count);
      node.hidden = count === 0;
    });
    document.querySelectorAll("[data-bag-open]").forEach(function (btn) {
      btn.setAttribute("aria-label", "Open shopping bag, " + count + (count === 1 ? " item" : " items"));
    });
    const wish = getWishlist().length;
    document.querySelectorAll("[data-wishlist-count]").forEach(function (node) {
      node.textContent = String(wish);
      node.hidden = wish === 0;
    });
    if (bump) {
      document.querySelectorAll("[data-bag-count]").forEach(function (node) {
        node.classList.remove("bump");
        void node.offsetWidth;
        node.classList.add("bump");
        setTimeout(function () { node.classList.remove("bump"); }, 600);
      });
    }
  }

  /* ---------- bag drawer ---------- */
  function cartLineHTML(item) {
    const product = getProduct(item.id);
    if (!product) return "";
    const key = lineKey(item);
    const shade = item.shade ? productShade(product, item.shade) : null;
    return '' +
      '<div class="bag-line" data-line="' + escapeHTML(key) + '">' +
        '<a href="/product?id=' + encodeURIComponent(product.id) + '">' +
          '<img src="' + sizedImage(product.images[0], 240) + '" alt="' + escapeHTML(product.name) + '" width="74" height="88" loading="lazy"' +
          ' onerror="this.onerror=null;this.src=\'/assets/img/fallback-product.svg\'">' +
        "</a>" +
        "<div>" +
          '<h4><a href="/product?id=' + encodeURIComponent(product.id) + '">' + escapeHTML(product.name) + "</a></h4>" +
          '<div class="meta">' +
            (shade ? '<span class="shade-dot" style="background:' + shade.hex + '"></span><span>Shade: ' + escapeHTML(shade.name) + "</span><span>·</span>" : "") +
            "<span>" + escapeHTML(product.size) + "</span>" +
          "</div>" +
          '<div class="price-line">' + formatPrice(product.price) + "</div>" +
        "</div>" +
        '<div class="bag-line-right">' +
          '<button class="remove-line" type="button" data-remove="' + escapeHTML(key) + '">Remove</button>' +
          '<div class="qty" aria-label="Quantity for ' + escapeHTML(product.name) + '">' +
            '<button type="button" data-qty="' + escapeHTML(key) + '" data-step="-1" aria-label="Decrease quantity"><i data-lucide="minus"></i></button>' +
            "<span>" + item.qty + "</span>" +
            '<button type="button" data-qty="' + escapeHTML(key) + '" data-step="1" aria-label="Increase quantity"><i data-lucide="plus"></i></button>' +
          "</div>" +
        "</div>" +
      "</div>";
  }

  function renderCart() {
    const body = document.getElementById("bagBody");
    const foot = document.getElementById("bagFoot");
    if (!body || !foot) return;
    const cart = getCart();
    const count = cartCount();
    const label = document.getElementById("bagCountLabel");
    if (label) label.textContent = "(" + count + ")";
    if (!cart.length) {
      body.innerHTML = '' +
        '<div class="bag-empty">' +
          '<div class="empty-icon"><i data-lucide="shopping-bag"></i></div>' +
          "<h4>Your glow kit is empty</h4>" +
          "<p>Add a cleanser, a serum and an SPF — your skin will thank you.</p>" +
          '<a class="btn" href="/#shop">Explore the shop</a>' +
        "</div>";
      foot.innerHTML = "";
      foot.hidden = true;
      refreshIcons(body);
      bindImageFade(body);
      return;
    }
    body.innerHTML = cart.map(cartLineHTML).join("");
    foot.hidden = false;
    const subtotal = cartSubtotal();
    foot.innerHTML = '' +
      '<div class="row"><span>Subtotal</span><b>' + formatPrice(subtotal) + "</b></div>" +
      '<p class="note">Delivery is added at checkout · Cash on delivery nationwide.</p>' +
      '<a class="btn btn-block" href="/checkout">Checkout <i data-lucide="arrow-right"></i></a>' +
      '<a class="continue" href="/#shop" data-close-bag>Continue shopping</a>';
    refreshIcons(body);
    refreshIcons(foot);
    bindImageFade(body);
  }

  /* ---------- wishlist panel ---------- */
  function renderWishlist() {
    const body = document.getElementById("wishBody");
    if (!body) return;
    const list = getWishlist();
    const label = document.getElementById("wishCountLabel");
    if (label) label.textContent = "(" + list.length + ")";
    if (!list.length) {
      body.innerHTML = '' +
        '<div class="bag-empty">' +
          '<div class="empty-icon"><i data-lucide="heart"></i></div>' +
          "<h4>No saved loves yet</h4>" +
          "<p>Tap the heart on any product to keep it here for later.</p>" +
          '<a class="btn" href="/#shop">Find your favourites</a>' +
        "</div>";
      refreshIcons(body);
      return;
    }
    body.innerHTML = list.map(function (id) {
      const product = getProduct(id);
      if (!product) return "";
      return '' +
        '<div class="bag-line">' +
          '<a href="/product?id=' + encodeURIComponent(product.id) + '">' +
            '<img src="' + sizedImage(product.images[0], 240) + '" alt="' + escapeHTML(product.name) + '" width="74" height="88" loading="lazy"' +
            ' onerror="this.onerror=null;this.src=\'/assets/img/fallback-product.svg\'">' +
          "</a>" +
          "<div>" +
            '<h4><a href="/product?id=' + encodeURIComponent(product.id) + '">' + escapeHTML(product.name) + "</a></h4>" +
            '<div class="meta"><span>' + escapeHTML(product.category) + "</span><span>·</span><span>" + formatPrice(product.price) + "</span></div>" +
            '<button class="remove-line" type="button" data-wish="' + product.id + '" aria-pressed="true" aria-label="Remove ' + escapeHTML(product.name) + ' from wishlist">Remove</button>' +
          "</div>" +
          '<div class="bag-line-right">' +
            '<button class="quick-add" type="button" data-quick-add="' + product.id + '" aria-label="Add ' + escapeHTML(product.name) + ' to bag" style="position:static;width:36px;height:36px">' +
              '<i data-lucide="plus"></i></button>' +
          "</div>" +
        "</div>";
    }).join("");
    refreshIcons(body);
    bindImageFade(body);
  }

  /* ---------- search ---------- */
  function searchProducts(query) {
    const q = String(query || "").trim().toLowerCase();
    if (!q) return [];
    return PRODUCTS.filter(function (p) {
      return [p.name, p.category, p.tagline, p.description, p.concerns.join(" "), p.skinTypes.join(" ")]
        .join(" ").toLowerCase().indexOf(q) > -1;
    }).slice(0, 6);
  }

  function renderSearch(query) {
    const box = document.getElementById("searchResults");
    if (!box) return;
    const q = String(query || "").trim();
    if (!q) {
      box.innerHTML = '<p class="search-hint">Search serums, SPF, lip tints, or a concern like “dark spots”.</p>';
      return;
    }
    const results = searchProducts(q);
    if (!results.length) {
      box.innerHTML = '<div class="search-empty">No matches for “' + escapeHTML(q) + '”. Try “serum”, “SPF” or “dryness”.</div>';
      return;
    }
    box.innerHTML = results.map(function (p) {
      return '' +
        '<a class="search-result" href="/product?id=' + encodeURIComponent(p.id) + '">' +
          '<img src="' + sizedImage(p.images[0], 180) + '" alt="' + escapeHTML(p.name) + '" width="54" height="64" loading="lazy"' +
          ' onerror="this.onerror=null;this.src=\'/assets/img/fallback-product.svg\'">' +
          '<div class="sr-info"><h4>' + escapeHTML(p.name) + "</h4><p>" + escapeHTML(p.category) + " · " + escapeHTML(p.size) + "</p></div>" +
          '<span class="sr-price">' + formatPrice(p.price) + "</span>" +
        "</a>";
    }).join("");
    bindImageFade(box);
  }

  /* ---------- overlays ---------- */
  let activeLayer = null;
  let lastFocus = null;
  let trapHandler = null;

  function focusable(el) {
    return Array.prototype.slice.call(el.querySelectorAll(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )).filter(function (node) { return node.offsetParent !== null; });
  }

  function openLayer(el, useScrim) {
    if (!el) return;
    if (activeLayer) closeLayer(false);
    lastFocus = document.activeElement;
    activeLayer = el;
    el.classList.add("is-open");
    el.setAttribute("aria-hidden", "false");
    const scrim = document.getElementById("scrim");
    if (useScrim && scrim) scrim.classList.add("is-open");
    document.body.classList.add("no-scroll");
    if (el.id === "mobileMenu") {
      document.querySelectorAll("[data-menu-open]").forEach(function (btn) { btn.setAttribute("aria-expanded", "true"); });
    }
    setTimeout(function () {
      const first = el.querySelector("[data-autofocus]") || focusable(el)[0];
      if (first) first.focus({ preventScroll: true });
    }, 120);
    trapHandler = function (e) {
      if (e.key !== "Tab") return;
      const nodes = focusable(el);
      if (!nodes.length) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", trapHandler);
  }

  function closeLayer(restore) {
    if (!activeLayer) return;
    activeLayer.classList.remove("is-open");
    activeLayer.setAttribute("aria-hidden", "true");
    const scrim = document.getElementById("scrim");
    if (scrim) scrim.classList.remove("is-open");
    document.body.classList.remove("no-scroll");
    if (activeLayer.id === "mobileMenu") {
      document.querySelectorAll("[data-menu-open]").forEach(function (btn) { btn.setAttribute("aria-expanded", "false"); });
    }
    document.removeEventListener("keydown", trapHandler);
    activeLayer = null;
    trapHandler = null;
    if (restore !== false && lastFocus) {
      const visible = lastFocus.offsetParent !== null;
      if (visible && typeof lastFocus.focus === "function") {
        lastFocus.focus({ preventScroll: true });
      } else {
        const menuBtn = document.querySelector("[data-menu-open]");
        if (menuBtn && menuBtn.offsetParent !== null) menuBtn.focus({ preventScroll: true });
      }
    }
  }

  function openBag() { renderCart(); openLayer(document.getElementById("bagDrawer"), true); }
  function openWishlist() { renderWishlist(); openLayer(document.getElementById("wishDrawer"), true); }
  function openSearch() {
    openLayer(document.getElementById("searchOverlay"), false);
    const input = document.getElementById("searchInput");
    if (input) { input.value = ""; renderSearch(""); }
  }
  function openMenu() { openLayer(document.getElementById("mobileMenu"), false); }

  /* ---------- chrome injection ---------- */
  function injectChrome() {
    if (document.getElementById("bagDrawer")) return;
    const holder = document.createElement("div");
    holder.innerHTML = '' +
      '<div class="scrim" id="scrim" aria-hidden="true"></div>' +

      '<aside class="drawer" id="bagDrawer" role="dialog" aria-modal="true" aria-labelledby="bagTitle" aria-hidden="true">' +
        '<div class="drawer-head">' +
          '<h3 id="bagTitle">Your glow kit <span id="bagCountLabel">(0)</span></h3>' +
          '<button class="drawer-close" type="button" data-close-layer aria-label="Close bag"><i data-lucide="x"></i></button>' +
        "</div>" +
        '<div class="drawer-body" id="bagBody"></div>' +
        '<div class="drawer-foot" id="bagFoot" hidden></div>' +
      "</aside>" +

      '<aside class="drawer" id="wishDrawer" role="dialog" aria-modal="true" aria-labelledby="wishTitle" aria-hidden="true">' +
        '<div class="drawer-head">' +
          '<h3 id="wishTitle">Saved loves <span id="wishCountLabel"></span></h3>' +
          '<button class="drawer-close" type="button" data-close-layer aria-label="Close wishlist"><i data-lucide="x"></i></button>' +
        "</div>" +
        '<div class="drawer-body" id="wishBody"></div>' +
      "</aside>" +

      '<div class="search-overlay" id="searchOverlay" role="dialog" aria-modal="true" aria-label="Search the shop" aria-hidden="true">' +
        '<div class="search-panel">' +
          '<div class="search-head">' +
            '<span class="brand-word">Search the atelier</span>' +
            '<button class="drawer-close" type="button" data-close-layer aria-label="Close search"><i data-lucide="x"></i></button>' +
          "</div>" +
          '<label class="search-form" for="searchInput">' +
            '<i data-lucide="search"></i>' +
            '<input id="searchInput" type="search" placeholder="What does your skin need?" autocomplete="off" data-autofocus>' +
          "</label>" +
          '<div class="search-suggest"><span>Try</span>' +
            ['Vitamin C', 'SPF 50', 'Niacinamide', 'Lip tint', 'Dryness'].map(function (term) {
              return '<button class="chip" type="button" data-search-term="' + term + '">' + term + "</button>";
            }).join("") +
          "</div>" +
          '<div class="search-results" id="searchResults" aria-live="polite"></div>' +
        "</div>" +
      "</div>" +

      '<div class="mobile-menu" id="mobileMenu" role="dialog" aria-modal="true" aria-label="Menu" aria-hidden="true">' +
        '<div class="mobile-menu-head">' +
          '<span class="brand"><span class="brand-word">' + escapeHTML(CONFIG.brandName) + '</span><span class="brand-sub">' + escapeHTML(CONFIG.brandTagline) + "</span></span>" +
          '<button class="mobile-menu-close" type="button" data-close-layer aria-label="Close menu"><i data-lucide="x"></i></button>' +
        "</div>" +
        '<nav class="mobile-nav" aria-label="Mobile primary">' +
          '<a href="/#shop">Shop all <small>' + (typeof PRODUCTS !== "undefined" ? PRODUCTS.length : 0) + " picks</small></a>" +
          '<a href="/?group=skincare#shop">Skincare <small>Cleanse · treat · protect</small></a>' +
          '<a href="/?group=makeup#shop">Makeup <small>Colour, softly</small></a>' +
          '<a href="/?group=hairbody#shop">Hair &amp; body <small>Rituals</small></a>' +
          '<a href="/#quiz">Skin quiz <small>60 seconds</small></a>' +
          '<a href="/#routine">Routine <small>Four steps</small></a>' +
          '<a href="/#faq">Help &amp; FAQ <small>Good questions</small></a>' +
        "</nav>" +
        '<div class="mobile-menu-foot">' +
          '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' +
            '<button class="btn btn-sm" type="button" data-search-open style="border:1px solid rgba(255,248,245,.25)"><i data-lucide="search"></i> Search</button>' +
            '<button class="btn btn-sm" type="button" data-wishlist-open style="border:1px solid rgba(255,248,245,.25)"><i data-lucide="heart"></i> Wishlist</button>' +
          "</div>" +
          '<a class="btn btn-wa" data-wa="Hi ' + escapeHTML(CONFIG.brandName) + ', I need skincare advice">Free advice on WhatsApp <i data-lucide="message-circle"></i></a>' +
          '<p>' + escapeHTML(CONFIG.contact.hours) + "</p>" +
          '<div class="socials">' +
            '<a href="' + CONFIG.social.facebook + '" target="_blank" rel="noopener" aria-label="Facebook"><i data-lucide="facebook"></i></a>' +
            '<a href="' + CONFIG.social.instagram + '" target="_blank" rel="noopener" aria-label="Instagram"><i data-lucide="instagram"></i></a>' +
            '<a href="' + CONFIG.social.youtube + '" target="_blank" rel="noopener" aria-label="YouTube"><i data-lucide="youtube"></i></a>' +
            '<a href="' + CONFIG.social.tiktok + '" target="_blank" rel="noopener" aria-label="TikTok"><i data-lucide="music-2"></i></a>' +
          "</div>" +
        "</div>" +
      "</div>" +

      '<div class="toast-stack" id="toastStack" aria-live="polite" aria-atomic="false"></div>' +

      '<a class="wa-bubble" id="waBubble" href="' + waLink("Hi " + CONFIG.brandName + ", I need skincare advice") + '"' +
        ' target="_blank" rel="noopener" aria-label="Chat with ' + escapeHTML(CONFIG.brandName) + ' on WhatsApp">' +
        '<svg viewBox="0 0 32 32" aria-hidden="true" fill="currentColor"><path d="M16.04 3.2c-7.06 0-12.8 5.73-12.8 12.8 0 2.26.6 4.47 1.72 6.41L3.2 28.8l6.55-1.72a12.75 12.75 0 0 0 6.29 1.64h.01c7.05 0 12.79-5.74 12.79-12.8 0-3.42-1.33-6.63-3.75-9.05a12.7 12.7 0 0 0-9.05-3.67zm0 23.33h-.01c-2 0-3.96-.54-5.67-1.56l-.4-.24-4.21 1.1 1.13-4.1-.27-.42a10.6 10.6 0 0 1-1.63-5.66c0-5.86 4.77-10.63 10.64-10.63 2.84 0 5.5 1.11 7.51 3.12a10.56 10.56 0 0 1 3.11 7.52c0 5.87-4.77 10.64-10.63 10.64zm5.84-7.97c-.32-.16-1.9-.94-2.2-1.04-.3-.11-.52-.16-.74.16-.21.32-.85 1.04-1.04 1.26-.19.21-.38.24-.7.08-.32-.16-1.36-.5-2.59-1.6-.96-.85-1.6-1.9-1.79-2.22-.19-.32-.02-.5.14-.66.14-.14.32-.38.48-.56.16-.19.21-.32.32-.53.11-.21.05-.4-.03-.56-.08-.16-.74-1.78-1.01-2.43-.27-.64-.54-.55-.74-.56l-.63-.01c-.22 0-.58.08-.88.4-.3.32-1.15 1.12-1.15 2.74 0 1.61 1.18 3.17 1.34 3.39.16.21 2.32 3.54 5.62 4.96.79.34 1.4.54 1.88.7.79.25 1.51.21 2.08.13.63-.09 1.94-.8 2.21-1.56.27-.77.27-1.42.19-1.56-.08-.13-.3-.21-.62-.37z"/></svg>' +
        '<span class="wa-tip">Free skincare advice</span>' +
      "</a>" +
      '<div class="lightbox" id="lightbox" role="dialog" aria-modal="true" aria-label="Image viewer" aria-hidden="true">' +
        '<button class="lightbox-close" type="button" data-close-layer aria-label="Close image"><i data-lucide="x"></i></button>' +
        '<button class="lightbox-nav prev" type="button" id="lightboxPrev" aria-label="Previous image"><i data-lucide="chevron-left"></i></button>' +
        '<img id="lightboxImg" src="/assets/img/fallback-product.svg" alt="Product image enlarged">' +
        '<button class="lightbox-nav next" type="button" id="lightboxNext" aria-label="Next image"><i data-lucide="chevron-right"></i></button>' +
      "</div>";
    while (holder.firstChild) document.body.appendChild(holder.firstChild);
    refreshIcons();
    bindImageFade();
  }

  /* ---------- lightbox ---------- */
  let lightboxSet = [];
  let lightboxIndex = 0;

  function openLightbox(images, index, alt) {
    lightboxSet = images || [];
    lightboxIndex = index || 0;
    const box = document.getElementById("lightbox");
    const img = document.getElementById("lightboxImg");
    if (!box || !img || !lightboxSet.length) return;
    img.src = sizedImage(lightboxSet[lightboxIndex], 1400);
    img.alt = alt || "Product image enlarged";
    openLayer(box, false);
  }
  function stepLightbox(dir) {
    if (!lightboxSet.length) return;
    lightboxIndex = (lightboxIndex + dir + lightboxSet.length) % lightboxSet.length;
    const img = document.getElementById("lightboxImg");
    img.src = sizedImage(lightboxSet[lightboxIndex], 1400);
    img.classList.remove("fade-up");
    void img.offsetWidth;
    img.classList.add("fade-up");
  }

  /* ---------- tilt ---------- */
  function initTilt() {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = null;
    document.addEventListener("pointermove", function (e) {
      const card = e.target.closest(".product-card");
      if (!card) return;
      if (frame) return;
      frame = requestAnimationFrame(function () {
        frame = null;
        const rect = card.getBoundingClientRect();
        const px = (e.clientX - rect.left) / rect.width;
        const py = (e.clientY - rect.top) / rect.height;
        const rx = (0.5 - py) * 6;
        const ry = (px - 0.5) * 7;
        card.style.transform = "translateY(-6px) perspective(900px) rotateX(" + rx.toFixed(2) + "deg) rotateY(" + ry.toFixed(2) + "deg)";
        const media = card.querySelector(".card-media");
        if (media) {
          media.style.setProperty("--mx", (px * 100).toFixed(0) + "%");
          media.style.setProperty("--my", (py * 100).toFixed(0) + "%");
        }
      });
    }, { passive: true });
    document.addEventListener("pointerout", function (e) {
      const card = e.target.closest(".product-card");
      if (!card) return;
      if (e.relatedTarget && card.contains(e.relatedTarget)) return;
      card.style.transform = "";
    });
  }

  /* ---------- reveal ---------- */
  function initReveal() {
    if (!("IntersectionObserver" in window)) {
      document.querySelectorAll("[data-reveal]").forEach(function (el) { el.classList.add("in-view"); });
      return;
    }
    const obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("in-view");
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: .12, rootMargin: "0px 0px -40px 0px" });
    document.querySelectorAll("[data-reveal]").forEach(function (el) { obs.observe(el); });
  }

  /* ---------- global bindings ---------- */
  function bindGlobal() {
    document.addEventListener("click", function (e) {
      const bagBtn = e.target.closest("[data-bag-open]");
      if (bagBtn) { e.preventDefault(); openBag(); return; }
      const wishBtn = e.target.closest("[data-wishlist-open]");
      if (wishBtn) { e.preventDefault(); openWishlist(); return; }
      const searchBtn = e.target.closest("[data-search-open]");
      if (searchBtn) { e.preventDefault(); openSearch(); return; }
      const menuBtn = e.target.closest("[data-menu-open]");
      if (menuBtn) { e.preventDefault(); openMenu(); return; }
      const closeBtn = e.target.closest("[data-close-layer]");
      if (closeBtn) { e.preventDefault(); closeLayer(); return; }
      if (e.target.id === "scrim") { closeLayer(); return; }

      const wish = e.target.closest("[data-wish]");
      if (wish) { e.preventDefault(); toggleWishlist(wish.getAttribute("data-wish")); return; }

      const quick = e.target.closest("[data-quick-add]");
      if (quick) {
        e.preventDefault();
        const img = quick.closest(".card-media, .bag-line, .pdp-media")?.querySelector("img");
        addToCart(quick.getAttribute("data-quick-add"), 1, null, img || quick);
        return;
      }

      const qtyBtn = e.target.closest("[data-qty]");
      if (qtyBtn) {
        e.preventDefault();
        const key = qtyBtn.getAttribute("data-qty");
        const step = Number(qtyBtn.getAttribute("data-step"));
        const line = getCart().find(function (i) { return lineKey(i) === key; });
        if (line) setQty(key, line.qty + step);
        return;
      }

      const remove = e.target.closest("[data-remove]");
      if (remove) { e.preventDefault(); removeLine(remove.getAttribute("data-remove")); return; }

      const closeBagLink = e.target.closest("[data-close-bag]");
      if (closeBagLink) closeLayer(false);

      const term = e.target.closest("[data-search-term]");
      if (term) {
        const input = document.getElementById("searchInput");
        if (input) { input.value = term.getAttribute("data-search-term"); renderSearch(input.value); input.focus(); }
      }
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        if (activeLayer) { closeLayer(); return; }
        const filters = document.querySelector(".filters.is-open");
        if (filters) filters.classList.remove("is-open");
      }
      if (activeLayer && activeLayer.id === "lightbox") {
        if (e.key === "ArrowRight") stepLightbox(1);
        if (e.key === "ArrowLeft") stepLightbox(-1);
      }
    });

    window.addEventListener("scroll", function () {
      const header = document.getElementById("siteHeader");
      if (header) header.classList.toggle("is-scrolled", window.scrollY > 12);
    }, { passive: true });

    const searchInput = document.getElementById("searchInput");
    if (searchInput) {
      searchInput.addEventListener("input", function () { renderSearch(searchInput.value); });
      searchInput.addEventListener("keydown", function (e) {
        if (e.key === "Enter") {
          e.preventDefault();
          const first = document.querySelector("#searchResults .search-result");
          if (first) window.location.href = first.getAttribute("href");
        }
      });
    }

    document.getElementById("lightboxPrev")?.addEventListener("click", function () { stepLightbox(-1); });
    document.getElementById("lightboxNext")?.addEventListener("click", function () { stepLightbox(1); });

    const bubble = document.getElementById("waBubble");
    if (bubble) {
      bubble.addEventListener("mouseenter", function () { bubble.classList.add("show-tip"); });
      bubble.addEventListener("mouseleave", function () { bubble.classList.remove("show-tip"); });
      try {
        if (!sessionStorage.getItem(KEYS.waTip)) {
          setTimeout(function () {
            bubble.classList.add("show-tip");
            sessionStorage.setItem(KEYS.waTip, "1");
            setTimeout(function () { bubble.classList.remove("show-tip"); }, 5200);
          }, 4000);
        }
      } catch (e) { /* storage unavailable */ }
    }

    const toTop = document.querySelectorAll("[data-to-top]");
    toTop.forEach(function (btn) {
      btn.addEventListener("click", function (e) {
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      });
    });
  }

  /* ---------- storefront schema from config ---------- */
  function injectStoreSchema() {
    if (document.querySelector('script[data-store-schema]')) return;
    const data = {
      "@context": "https://schema.org",
      "@type": "Store",
      name: CONFIG.brandName,
      image: "https://images.pexels.com/photos/15930068/pexels-photo-15930068/free-photo-of-vial-of-cosmetic-on-pink-background.jpeg?auto=compress&cs=tinysrgb&w=1200",
      description: CONFIG.brandLine,
      telephone: "+" + CONFIG.whatsappNumber,
      email: CONFIG.contact.email,
      address: { "@type": "PostalAddress", streetAddress: CONFIG.contact.address, addressLocality: "Dhaka", addressCountry: "BD" },
      openingHours: CONFIG.contact.hours,
      currenciesAccepted: "BDT",
      paymentAccepted: "Cash on Delivery"
    };
    const script = document.createElement("script");
    script.type = "application/ld+json";
    script.setAttribute("data-store-schema", "1");
    script.textContent = JSON.stringify(data);
    document.head.appendChild(script);
  }

  /* ---------- boot ---------- */
  function boot() {
    injectChrome();
    fillConfig();
    injectStoreSchema();
    renderCounts();
    renderCart();
    renderWishlist();
    renderSearch("");
    bindGlobal();
    initTilt();
    initReveal();
    bindImageFade();
    refreshIcons();
    window.addEventListener("load", function () { bindImageFade(); });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();

  /* Public API used by page scripts */
  window.Glow = {
    addToCart: addToCart,
    getCart: getCart,
    setQty: setQty,
    removeLine: removeLine,
    clearCart: clearCart,
    cartCount: cartCount,
    cartSubtotal: cartSubtotal,
    getWishlist: getWishlist,
    toggleWishlist: toggleWishlist,
    productCardHTML: productCardHTML,
    toast: toast,
    starsHTML: starsHTML,
    refreshIcons: refreshIcons,
    bindImageFade: bindImageFade,
    initTilt: initTilt,
    initReveal: initReveal,
    openLightbox: openLightbox,
    openBag: openBag,
    closeLayer: closeLayer,
    escapeHTML: escapeHTML,
    emptyState: function (icon, title, text, action) {
      return '<div class="empty-state"><div class="empty-icon"><i data-lucide="' + icon + '"></i></div><h3>' + title +
        "</h3><p>" + text + "</p>" + (action || "") + "</div>";
    }
  };
})();
