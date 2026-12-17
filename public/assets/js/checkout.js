/* ============================================================
   AURÉA — checkout
   Live totals, saved address, BD phone validation and the
   WhatsApp order hand-off.
   ============================================================ */

(function () {
  "use strict";

  const ADDRESS_KEY = CONFIG.storageKeys.address;
  const form = document.getElementById("checkoutForm");
  const layout = document.getElementById("checkoutLayout");
  const emptyState = document.getElementById("checkoutEmpty");
  const successBox = document.getElementById("orderSuccess");
  const confirmBtn = document.getElementById("confirmOrder");
  let completed = false;
  let lastOrderLink = "";
  let lastOrderSummary = null;

  if (!form || !layout) return;

  const fields = {
    name: document.getElementById("coName"),
    phone: document.getElementById("coPhone"),
    address: document.getElementById("coAddress"),
    area: document.getElementById("coArea"),
    district: document.getElementById("coDistrict"),
    note: document.getElementById("coNote")
  };

  const errors = {
    name: document.getElementById("coNameErr"),
    phone: document.getElementById("coPhoneErr"),
    address: document.getElementById("coAddressErr"),
    area: document.getElementById("coAreaErr"),
    district: document.getElementById("coDistrictErr")
  };

  function readStore(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  }
  function writeStore(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* noop */ }
  }
  function removeStore(key) {
    try { localStorage.removeItem(key); } catch (e) { /* noop */ }
  }

  function normalizePhone(value) {
    let digits = String(value || "").replace(/\D/g, "");
    if (digits.indexOf("880") === 0 && digits.length === 13) digits = "0" + digits.slice(3);
    return digits;
  }

  function selectedZone() {
    const checked = form.querySelector('input[name="zone"]:checked');
    return checked ? checked.value : "inside";
  }

  function zoneCharge() {
    return selectedZone() === "inside" ? CONFIG.delivery.insideDhaka : CONFIG.delivery.outsideDhaka;
  }

  function zoneLabel() {
    return selectedZone() === "inside" ? "Inside Dhaka" : "Outside Dhaka";
  }

  function orderTime() {
    try {
      return new Intl.DateTimeFormat("en-GB", {
        day: "2-digit", month: "short", year: "numeric",
        hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Dhaka"
      }).format(new Date());
    } catch (e) { return new Date().toString(); }
  }

  /* ---------- validation ---------- */
  function setError(key, message) {
    const input = fields[key];
    const error = errors[key];
    if (!input || !error) return;
    if (message) {
      input.setAttribute("aria-invalid", "true");
      error.textContent = message;
      error.classList.add("is-visible");
    } else {
      input.removeAttribute("aria-invalid");
      error.textContent = "";
      error.classList.remove("is-visible");
    }
  }

  function validateField(key) {
    const value = fields[key] ? fields[key].value.trim() : "";
    if (key === "name") {
      if (value.length < 3) { setError(key, "Please write your full name."); return false; }
    }
    if (key === "phone") {
      const normalized = normalizePhone(value);
      if (!/^01[3-9]\d{8}$/.test(normalized)) { setError(key, "Enter a valid 11-digit Bangladeshi mobile number."); return false; }
    }
    if (key === "address") {
      if (value.length < 10) { setError(key, "Please add a fuller address so the courier can find you."); return false; }
    }
    if (key === "area") {
      if (value.length < 2) { setError(key, "Add your area or thana."); return false; }
    }
    if (key === "district") {
      if (!value) { setError(key, "Choose your district."); return false; }
    }
    setError(key, "");
    return true;
  }

  function validateAll() {
    const keys = ["name", "phone", "address", "area", "district"];
    let firstBad = null;
    keys.forEach(function (key) {
      const ok = validateField(key);
      if (!ok && !firstBad) firstBad = fields[key];
    });
    if (firstBad) {
      firstBad.focus({ preventScroll: false });
      const rect = firstBad.getBoundingClientRect();
      window.scrollTo({ top: window.scrollY + rect.top - 130, behavior: "smooth" });
      Glow.toast("Please complete the highlighted fields", "alert-circle");
    }
    return !firstBad;
  }

  /* ---------- summary ---------- */
  function summaryLineHTML(item) {
    const product = getProduct(item.id);
    if (!product) return "";
    const key = item.id + "::" + (item.shade || "");
    const shade = item.shade ? productShade(product, item.shade) : null;
    return '' +
      '<div class="sum-line">' +
        '<a href="/product?id=' + encodeURIComponent(product.id) + '">' +
          '<img src="' + sizedImage(product.images[0], 180) + '" alt="' + Glow.escapeHTML(product.name) + '" width="56" height="68" loading="lazy"' +
          ' onerror="this.onerror=null;this.src=\'/assets/img/fallback-product.svg\'">' +
        "</a>" +
        "<div>" +
          '<h4><a href="/product?id=' + encodeURIComponent(product.id) + '">' + Glow.escapeHTML(product.name) + "</a></h4>" +
          '<div class="meta">' +
            (shade ? '<span class="shade-dot" style="background:' + shade.hex + '"></span><span>' + Glow.escapeHTML(shade.name) + "</span><span>·</span>" : "") +
            "<span>" + Glow.escapeHTML(product.size) + "</span>" +
          "</div>" +
          '<button class="remove-line" type="button" data-remove="' + Glow.escapeHTML(key) + '">Remove</button>' +
        "</div>" +
        '<div class="sum-line-right">' +
          "<b>" + formatPrice(product.price * item.qty) + "</b>" +
          '<div class="qty">' +
            '<button type="button" data-qty="' + Glow.escapeHTML(key) + '" data-step="-1" aria-label="Decrease quantity"><i data-lucide="minus"></i></button>' +
            "<span>" + item.qty + "</span>" +
            '<button type="button" data-qty="' + Glow.escapeHTML(key) + '" data-step="1" aria-label="Increase quantity"><i data-lucide="plus"></i></button>' +
          "</div>" +
        "</div>" +
      "</div>";
  }

  function updateTotals(subtotal) {
    const delivery = zoneCharge();
    const total = subtotal + delivery;
    const sub = document.getElementById("sumSubtotal");
    const del = document.getElementById("sumDelivery");
    const tot = document.getElementById("sumTotal");
    if (sub) sub.textContent = formatPrice(subtotal);
    if (del) del.textContent = formatPrice(delivery);
    if (tot) tot.textContent = formatPrice(total);
    return { subtotal: subtotal, delivery: delivery, total: total };
  }

  function renderSummary() {
    if (completed) return;
    const cart = Glow.getCart();
    if (!cart.length) {
      layout.hidden = true;
      emptyState.hidden = false;
      return;
    }
    emptyState.hidden = true;
    layout.hidden = false;
    const lines = document.getElementById("summaryLines");
    if (lines) lines.innerHTML = cart.map(summaryLineHTML).join("");
    const count = document.getElementById("summaryCount");
    if (count) {
      const totalQty = cart.reduce(function (sum, i) { return sum + i.qty; }, 0);
      count.textContent = "(" + totalQty + (totalQty === 1 ? " item" : " items") + ")";
    }
    updateTotals(Glow.cartSubtotal());
    Glow.refreshIcons(layout);
    Glow.bindImageFade(layout);
  }

  /* ---------- zone ---------- */
  function syncZoneUI() {
    form.querySelectorAll("[data-zone-card]").forEach(function (card) {
      card.classList.toggle("is-active", card.getAttribute("data-zone-card") === selectedZone());
    });
    updateTotals(Glow.cartSubtotal());
  }

  form.addEventListener("change", function (e) {
    if (e.target.name === "zone") syncZoneUI();
    if (e.target === fields.district) {
      if (fields.district.value && fields.district.value !== "Dhaka") {
        const outside = form.querySelector('input[name="zone"][value="outside"]');
        if (outside) outside.checked = true;
      } else if (fields.district.value === "Dhaka") {
        const inside = form.querySelector('input[name="zone"][value="inside"]');
        if (inside) inside.checked = true;
      }
      syncZoneUI();
    }
  });

  form.addEventListener("input", function (e) {
    const key = e.target.name;
    if (key && errors[key] && e.target.getAttribute("aria-invalid") === "true") validateField(key);
  });

  ["name", "phone", "address", "area", "district"].forEach(function (key) {
    if (!fields[key]) return;
    fields[key].addEventListener("blur", function () { if (fields[key].value.trim()) validateField(key); });
  });

  /* ---------- saved address ---------- */
  function applySavedAddress() {
    const saved = readStore(ADDRESS_KEY, null);
    if (!saved) return;
    if (saved.name && !fields.name.value) fields.name.value = saved.name;
    if (saved.phone && !fields.phone.value) fields.phone.value = saved.phone;
    if (saved.address && !fields.address.value) fields.address.value = saved.address;
    if (saved.area && !fields.area.value) fields.area.value = saved.area;
    if (saved.district && !fields.district.value) fields.district.value = saved.district;
    if (saved.note && !fields.note.value) fields.note.value = saved.note;
    if (saved.zone) {
      const radio = form.querySelector('input[name="zone"][value="' + saved.zone + '"]');
      if (radio) radio.checked = true;
    }
    syncZoneUI();
    const banner = document.getElementById("savedBanner");
    if (banner) banner.hidden = false;
  }

  function clearSavedAddress() {
    removeStore(ADDRESS_KEY);
    Object.keys(fields).forEach(function (key) {
      if (fields[key]) fields[key].value = "";
    });
    form.querySelectorAll('input[name="zone"]').forEach(function (radio) {
      radio.checked = radio.value === "inside";
    });
    const banner = document.getElementById("savedBanner");
    if (banner) banner.hidden = true;
    Object.keys(errors).forEach(function (key) { setError(key, ""); });
    syncZoneUI();
    Glow.toast("Saved details cleared from this device", "trash-2");
    fields.name.focus();
  }

  const clearBtn = document.getElementById("clearAddress");
  if (clearBtn) clearBtn.addEventListener("click", clearSavedAddress);

  /* ---------- message ---------- */
  function addressLine() {
    const address = fields.address.value.trim();
    const area = fields.area.value.trim();
    const district = fields.district.value.trim();
    const parts = [address];
    const lower = address.toLowerCase();
    if (area && lower.indexOf(area.toLowerCase()) === -1) parts.push(area);
    if (district && lower.indexOf(district.toLowerCase()) === -1) parts.push(district);
    return parts.filter(Boolean).join(", ");
  }

  function buildOrder() {
    const cart = Glow.getCart();
    const subtotal = Glow.cartSubtotal();
    const delivery = zoneCharge();
    const total = subtotal + delivery;
    const items = cart.map(function (item, i) {
      const product = getProduct(item.id);
      const shade = item.shade ? "Shade: " + item.shade + ", " : "";
      return (i + 1) + ". " + product.name + " (" + shade + product.size + ") [ID: " + product.id + "] × " +
        item.qty + " = " + formatPrice(product.price * item.qty);
    });
    const lines = [
      "🌸 NEW BEAUTY ORDER",
      "",
      "👤 Name: " + fields.name.value.trim(),
      "📞 Phone: " + normalizePhone(fields.phone.value),
      "📍 Address: " + addressLine(),
      "🚚 Delivery: " + zoneLabel() + " (" + formatPrice(delivery) + ")"
    ];
    const note = fields.note.value.trim();
    if (note) lines.push("📝 Note: " + note);
    lines.push("", "🛍️ Items:", items.join("\n"), "");
    lines.push("Subtotal: " + formatPrice(subtotal));
    lines.push("Delivery: " + formatPrice(delivery));
    lines.push("Total: " + formatPrice(total));
    lines.push("Payment: Cash on Delivery");
    lines.push("Order time: " + orderTime());
    return {
      text: lines.join("\n"),
      subtotal: subtotal,
      delivery: delivery,
      total: total,
      count: cart.reduce(function (sum, i) { return sum + i.qty; }, 0)
    };
  }

  function confirmOrder() {
    if (completed) return;
    if (!Glow.getCart().length) {
      Glow.toast("Your glow kit is empty. Add something first.", "shopping-bag");
      return;
    }
    if (!validateAll()) return;

    confirmBtn.disabled = true;
    confirmBtn.textContent = "Opening WhatsApp…";

    const order = buildOrder();
    lastOrderSummary = order;
    lastOrderLink = waLink(order.text);

    /* Open inside the click handler so browsers do not block it. */
    const win = window.open(lastOrderLink, "_blank", "noopener");
    if (win) win.focus();

    if (document.getElementById("coSave").checked) {
      writeStore(ADDRESS_KEY, {
        name: fields.name.value.trim(),
        phone: normalizePhone(fields.phone.value),
        address: fields.address.value.trim(),
        area: fields.area.value.trim(),
        district: fields.district.value.trim(),
        note: fields.note.value.trim(),
        zone: selectedZone()
      });
    } else {
      removeStore(ADDRESS_KEY);
    }

    completed = true;
    layout.hidden = true;
    emptyState.hidden = true;
    successBox.hidden = false;

    const wa = document.getElementById("successWa");
    if (wa) wa.href = lastOrderLink;

    const detail = document.getElementById("successDetail");
    if (detail) {
      detail.innerHTML = '' +
        '<div class="row"><span>Name</span><b>' + Glow.escapeHTML(fields.name.value.trim()) + "</b></div>" +
        '<div class="row"><span>Phone</span><b>' + Glow.escapeHTML(normalizePhone(fields.phone.value)) + "</b></div>" +
        '<div class="row"><span>Deliver to</span><b>' + Glow.escapeHTML(addressLine()) + "</b></div>" +
        '<div class="row"><span>Zone</span><b>' + zoneLabel() + " · " + formatPrice(order.delivery) + "</b></div>" +
        '<div class="row"><span>Items</span><b>' + order.count + (order.count === 1 ? " item" : " items") + " · " + formatPrice(order.subtotal) + "</b></div>" +
        '<div class="row"><span>Total</span><b>' + formatPrice(order.total) + "</b></div>" +
        '<div class="row"><span>Payment</span><b>Cash on Delivery</b></div>';
    }

    Glow.clearCart();
    Glow.refreshIcons(successBox);
    document.querySelector(".checkout-head").scrollIntoView({ behavior: "smooth", block: "start" });
    Glow.toast("Order ready in WhatsApp — press send to confirm", "message-circle");
  }

  if (confirmBtn) confirmBtn.addEventListener("click", confirmOrder);
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    confirmOrder();
  });

  document.addEventListener("glow:cart", function () {
    if (!completed) {
      renderSummary();
      if (lastOrderSummary) lastOrderSummary = null;
    }
  });

  /* If the customer adds items after landing on an empty checkout. */
  window.addEventListener("pageshow", function () { if (!completed) renderSummary(); });

  /* ---------- boot ---------- */
  applySavedAddress();
  syncZoneUI();
  renderSummary();
  Glow.refreshIcons();
})();
