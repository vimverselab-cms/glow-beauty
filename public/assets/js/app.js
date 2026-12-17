/* ============================================================
   AURÉA — landing page behaviour
   Hero parallax · concern counts · skin quiz · shop filters
   routine builder · testimonial slider · FAQ accordion
   ============================================================ */

(function () {
  "use strict";

  const $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  const $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------------- hero parallax ---------------- */
  function initHero() {
    const stage = $("#heroStage");
    if (!stage) return;
    const cards = $$(".float-card", stage);
    if (!cards.length) return;
    const canTilt = window.matchMedia("(hover: hover) and (pointer: fine)").matches && !reducedMotion;

    function rest() {
      cards.forEach(function (card) {
        const rot = card.getAttribute("data-rot") || 0;
        card.style.transform = "translate3d(0,0,0) rotate(" + rot + "deg)";
      });
    }
    rest();
    if (!canTilt) return;

    let targetX = 0, targetY = 0, currentX = 0, currentY = 0, raf = null;

    function loop() {
      currentX += (targetX - currentX) * 0.08;
      currentY += (targetY - currentY) * 0.08;
      cards.forEach(function (card) {
        const depth = Number(card.getAttribute("data-depth") || 10);
        const rot = Number(card.getAttribute("data-rot") || 0);
        card.style.transform = "translate3d(" + (currentX * depth).toFixed(2) + "px," +
          (currentY * depth).toFixed(2) + "px,0) rotate(" + rot + "deg)";
      });
      if (Math.abs(targetX - currentX) > 0.002 || Math.abs(targetY - currentY) > 0.002) {
        raf = requestAnimationFrame(loop);
      } else {
        raf = null;
      }
    }

    stage.addEventListener("pointermove", function (e) {
      const rect = stage.getBoundingClientRect();
      targetX = (e.clientX - rect.left) / rect.width - 0.5;
      targetY = (e.clientY - rect.top) / rect.height - 0.5;
      if (!raf) raf = requestAnimationFrame(loop);
    }, { passive: true });

    stage.addEventListener("pointerleave", function () {
      targetX = 0;
      targetY = 0;
      if (!raf) raf = requestAnimationFrame(loop);
      setTimeout(function () {
        if (Math.abs(currentX) < 0.01 && Math.abs(currentY) < 0.01) rest();
      }, 700);
    });
  }

  /* ---------------- concern counts + links ---------------- */
  function initConcerns() {
    $$("[data-count-for]").forEach(function (node) {
      const concern = node.getAttribute("data-count-for");
      const count = PRODUCTS.filter(function (p) { return p.concerns.indexOf(concern) > -1; }).length;
      node.textContent = count + (count === 1 ? " pick" : " picks");
    });
    $$("[data-concern]").forEach(function (link) {
      link.addEventListener("click", function (e) {
        e.preventDefault();
        state.concerns = [link.getAttribute("data-concern")];
        state.skins = [];
        state.cat = "All";
        state.group = null;
        state.shown = 9;
        syncFilterUI();
        renderShop();
        document.getElementById("shop").scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
      });
    });
  }

  /* ---------------- skin quiz ---------------- */
  const QUIZ_STEPS = [
    {
      key: "skinType", label: "Skin type",
      question: "How does your skin usually feel by midday?",
      hint: "Think about a normal day, not your best or worst skin day.",
      options: [
        { value: "Oily", label: "Shiny all over", icon: "droplets" },
        { value: "Combination", label: "Oily T-zone only", icon: "circle-dot" },
        { value: "Dry", label: "Tight or flaky", icon: "wind" },
        { value: "Sensitive", label: "Easily irritated", icon: "heart" },
        { value: "Normal", label: "Comfortable and calm", icon: "sun" }
      ]
    },
    {
      key: "concern", label: "Main concern",
      question: "What would you change first?",
      hint: "Pick the one that bothers you most right now. You can add more later.",
      options: [
        { value: "Acne", label: "Breakouts & congestion", icon: "circle-dot" },
        { value: "Dark spots", label: "Marks & uneven tone", icon: "sun" },
        { value: "Dryness", label: "Dryness & tightness", icon: "droplets" },
        { value: "Oiliness", label: "Midday shine", icon: "wind" },
        { value: "Ageing", label: "Fine lines & firmness", icon: "sparkles" },
        { value: "Sun care", label: "Sun protection", icon: "sun" }
      ]
    },
    {
      key: "sensitivity", label: "Sensitivity",
      question: "How does your skin react to new products?",
      hint: "Be honest — it helps us leave out the actives that would make you miserable.",
      options: [
        { value: "Very sensitive", label: "Often stings or turns red", icon: "heart" },
        { value: "Sometimes reacts", label: "Occasionally, not always", icon: "wind" },
        { value: "Never reacts", label: "Usually fine with anything", icon: "shield-check" }
      ]
    },
    {
      key: "budget", label: "Budget",
      question: "What feels comfortable per product?",
      hint: "A short routine you can afford to repeat beats one you ration.",
      options: [
        { value: "low", label: "Under ৳1,000", icon: "wallet" },
        { value: "mid", label: "৳1,000 – 2,000", icon: "credit-card" },
        { value: "high", label: "৳2,000+", icon: "gem" }
      ]
    }
  ];

  const quiz = { step: 0, answers: {} };
  let quizRestored = false;

  function loadSavedQuiz() {
    try {
      const raw = localStorage.getItem(CONFIG.storageKeys.quiz);
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (!data || !data.answers) return null;
      const valid = QUIZ_STEPS.every(function (s) { return data.answers[s.key]; });
      return valid ? data : null;
    } catch (e) { return null; }
  }

  function saveQuiz(answers, picks) {
    try {
      localStorage.setItem(CONFIG.storageKeys.quiz, JSON.stringify({
        answers: answers,
        picks: picks.map(function (p) { return p.id; }),
        savedAt: new Date().toISOString()
      }));
    } catch (e) { /* ignore */ }
  }

  function quizStage() { return document.getElementById("quizStage"); }

  function renderQuizStep(focusFirst) {
    const stage = quizStage();
    if (!stage) return;
    const step = QUIZ_STEPS[quiz.step];
    const selected = quiz.answers[step.key];
    const progress = ((quiz.step + 1) / QUIZ_STEPS.length) * 100;
    stage.innerHTML = '' +
      '<div class="quiz-top">' +
        '<span class="quiz-step-label">Step <b>' + (quiz.step + 1) + "</b> of " + QUIZ_STEPS.length + "</span>" +
        '<span class="quiz-step-label">' + step.label + "</span>" +
      "</div>" +
      '<div class="quiz-progress"><span style="width:' + progress + '%"></span></div>' +
      '<h3 class="quiz-question">' + step.question + "</h3>" +
      '<p class="quiz-hint">' + step.hint + "</p>" +
      '<div class="quiz-options" role="group" aria-label="' + step.label + '">' +
        step.options.map(function (opt) {
          return '<button class="quiz-option' + (selected === opt.value ? " is-selected" : "") + '" type="button" data-quiz-value="' +
            opt.value + '" aria-pressed="' + (selected === opt.value) + '"><i data-lucide="' + opt.icon + '"></i> ' + opt.label + "</button>";
        }).join("") +
      "</div>" +
      '<div class="quiz-nav">' +
        (quiz.step > 0
          ? '<button class="quiz-back" type="button" data-quiz-back><i data-lucide="arrow-left"></i> Back</button>'
          : "<span></span>") +
        '<button class="btn btn-sm" type="button" data-quiz-next' + (selected ? "" : " disabled") + ">" +
          (quiz.step === QUIZ_STEPS.length - 1 ? "See my routine" : "Continue") +
          ' <i data-lucide="arrow-right"></i></button>' +
      "</div>";
    Glow.refreshIcons(stage);
    if (focusFirst) {
      const first = stage.querySelector(".quiz-option");
      if (first) first.focus({ preventScroll: true });
    }
  }

  function scoreProduct(product, answers) {
    let score = 0;
    if (product.skinTypes.indexOf(answers.skinType) > -1) score += 3;
    if (product.concerns.indexOf(answers.concern) > -1) score += 4;
    if (answers.sensitivity === "Very sensitive") {
      if (product.skinTypes.indexOf("Sensitive") > -1) score += 2;
      if (/retinol/i.test(product.name)) score -= 5;
      if (/fragrance/i.test(product.badge || "")) score += 1;
    } else if (answers.sensitivity === "Sometimes reacts") {
      if (product.skinTypes.indexOf("Sensitive") > -1) score += 1;
      if (/retinol/i.test(product.name)) score -= 2;
    }
    if (answers.budget === "low") score += product.price <= 1000 ? 2 : -1.5;
    if (answers.budget === "mid") score += product.price <= 2000 ? 1.5 : -1;
    if (answers.budget === "high") score += product.price > 1800 ? 1 : 0;
    score += product.rating * 0.45;
    if (product.featured) score += 0.4;
    return score;
  }

  function recommend(answers) {
    const pool = PRODUCTS.filter(function (p) {
      return ["Cleanser", "Serum", "Moisturiser", "Sunscreen"].indexOf(p.category) > -1;
    }).slice();
    pool.sort(function (a, b) { return scoreProduct(b, answers) - scoreProduct(a, answers); });
    const picks = [];
    const usedCategories = {};
    pool.forEach(function (p) {
      if (picks.length >= 3) return;
      if (usedCategories[p.category]) return;
      usedCategories[p.category] = true;
      picks.push(p);
    });
    if (answers.concern === "Sun care" && !picks.some(function (p) { return p.category === "Sunscreen"; })) {
      const spf = pool.find(function (p) { return p.category === "Sunscreen"; });
      if (spf) picks[2] = spf;
    }
    return picks;
  }

  function matchPercent(product, answers) {
    const score = scoreProduct(product, answers);
    return Math.max(84, Math.min(98, Math.round(84 + score * 1.1)));
  }

  function showQuizResult() {
    const stage = quizStage();
    if (!stage) return;
    const picks = recommend(quiz.answers);
    saveQuiz(quiz.answers, picks);
    const budgetLabel = { low: "Under ৳1,000", mid: "৳1,000 – 2,000", high: "৳2,000+" }[quiz.answers.budget] || "";
    stage.innerHTML = '' +
      '<div class="quiz-result is-active">' +
        '<span class="eyebrow" style="margin-bottom:14px">Your result</span>' +
        '<h3 class="quiz-question">Your skin, decoded.</h3>' +
        '<p class="quiz-hint">A short routine, matched from the live catalogue — not a generic list.</p>' +
        '<div class="quiz-profile">' +
          '<span class="chip chip-soft">' + quiz.answers.skinType + "</span>" +
          '<span class="chip chip-soft">' + quiz.answers.concern + "</span>" +
          '<span class="chip chip-soft">' + quiz.answers.sensitivity + "</span>" +
          '<span class="chip chip-soft">' + budgetLabel + "</span>" +
        "</div>" +
        '<div class="quiz-picks">' +
          picks.map(function (p) {
            const match = matchPercent(p, quiz.answers);
            return '<a class="quiz-pick" href="/product?id=' + encodeURIComponent(p.id) + '">' +
              '<img src="' + sizedImage(p.images[0], 180) + '" alt="' + p.name + '" width="56" height="64" loading="lazy" onerror="this.onerror=null;this.src=\'/assets/img/fallback-product.svg\'">' +
              '<div class="quiz-pick-info"><span>' + p.category + "</span><h4>" + p.name + "</h4></div>" +
              '<span class="match">' + match + "% match</span>" +
              '<span class="quiz-pick-price">' + formatPrice(p.price) + "</span></a>";
          }).join("") +
        "</div>" +
        '<div class="quiz-result-actions">' +
          '<button class="btn" type="button" id="quizAddAll">Add routine to bag <i data-lucide="shopping-bag"></i></button>' +
          '<button class="quiz-back" type="button" id="quizRetake"><i data-lucide="rotate-ccw"></i> Retake quiz</button>' +
        "</div>" +
      "</div>";
    Glow.refreshIcons(stage);
    Glow.bindImageFade(stage);

    const addAll = document.getElementById("quizAddAll");
    if (addAll) {
      addAll.addEventListener("click", function () {
        picks.forEach(function (p) { Glow.addToCart(p.id, 1, null, null); });
        Glow.toast("Your three-step routine is in the bag");
      });
    }
    const retake = document.getElementById("quizRetake");
    if (retake) {
      retake.addEventListener("click", function () {
        quiz.step = 0;
        quiz.answers = {};
        renderQuizStep(true);
      });
    }
  }

  function initQuiz() {
    const stage = quizStage();
    if (!stage) return;
    const saved = loadSavedQuiz();
    if (saved && !quizRestored) {
      quizRestored = true;
      quiz.answers = saved.answers;
      showQuizResult();
      return;
    }
    renderQuizStep();

    stage.addEventListener("click", function (e) {
      const option = e.target.closest("[data-quiz-value]");
      if (option) {
        const step = QUIZ_STEPS[quiz.step];
        quiz.answers[step.key] = option.getAttribute("data-quiz-value");
        $$(".quiz-option", stage).forEach(function (btn) {
          const on = btn === option;
          btn.classList.toggle("is-selected", on);
          btn.setAttribute("aria-pressed", String(on));
        });
        const next = stage.querySelector("[data-quiz-next]");
        if (next) next.disabled = false;
        return;
      }
      const back = e.target.closest("[data-quiz-back]");
      if (back) {
        quiz.step = Math.max(0, quiz.step - 1);
        renderQuizStep(true);
        return;
      }
      const next = e.target.closest("[data-quiz-next]");
      if (next) {
        const step = QUIZ_STEPS[quiz.step];
        if (!quiz.answers[step.key]) return;
        if (quiz.step === QUIZ_STEPS.length - 1) showQuizResult();
        else { quiz.step += 1; renderQuizStep(true); }
      }
    });
  }

  /* ---------------- shop ---------------- */
  const state = {
    cat: "All",
    group: null,
    skins: [],
    concerns: [],
    max: 2500,
    q: "",
    sort: "featured",
    shown: 9
  };

  function matches(product) {
    if (state.cat !== "All" && product.category !== state.cat) return false;
    if (state.group && state.group.indexOf(product.category) === -1) return false;
    if (state.skins.length && !state.skins.some(function (s) { return product.skinTypes.indexOf(s) > -1; })) return false;
    if (state.concerns.length && !state.concerns.some(function (c) { return product.concerns.indexOf(c) > -1; })) return false;
    if (product.price > state.max) return false;
    if (state.q) {
      const haystack = [product.name, product.category, product.tagline, product.description, product.concerns.join(" "), product.skinTypes.join(" ")].join(" ").toLowerCase();
      if (haystack.indexOf(state.q.toLowerCase()) === -1) return false;
    }
    return true;
  }

  function filteredProducts() {
    const list = PRODUCTS.filter(matches).slice();
    if (state.sort === "price-asc") list.sort(function (a, b) { return a.price - b.price; });
    else if (state.sort === "price-desc") list.sort(function (a, b) { return b.price - a.price; });
    else if (state.sort === "rating") list.sort(function (a, b) { return b.rating - a.rating; });
    else if (state.sort === "new") {
      list.sort(function (a, b) {
        const an = a.badge === "New" ? 1 : 0;
        const bn = b.badge === "New" ? 1 : 0;
        return bn - an || b.rating - a.rating;
      });
    } else {
      list.sort(function (a, b) {
        return (b.featured ? 1 : 0) - (a.featured ? 1 : 0) || b.rating - a.rating;
      });
    }
    return list;
  }

  function renderShop() {
    const grid = document.getElementById("productGrid");
    if (!grid) return;
    const list = filteredProducts();
    const visible = list.slice(0, state.shown);
    grid.innerHTML = visible.map(Glow.productCardHTML).join("");

    const empty = document.getElementById("shopEmpty");
    if (empty) empty.hidden = list.length > 0;
    if (!visible.length && empty) {
      grid.innerHTML = "";
    }

    const count = document.getElementById("resultCount");
    if (count) count.innerHTML = "<b>" + list.length + "</b> " + (list.length === 1 ? "product" : "products");

    const progress = document.getElementById("loadProgress");
    if (progress) progress.textContent = "Showing " + visible.length + " of " + list.length;

    const more = document.getElementById("loadMore");
    if (more) more.hidden = visible.length >= list.length || list.length === 0;

    const apply = document.getElementById("filterApply");
    if (apply) apply.textContent = "Show " + list.length + (list.length === 1 ? " product" : " products");

    Glow.refreshIcons(grid);
    Glow.bindImageFade(grid);
    Glow.initReveal();
  }

  function syncFilterUI() {
    $$(".category-tab").forEach(function (tab) {
      const on = tab.getAttribute("data-cat") === state.cat;
      tab.classList.toggle("is-active", on);
      tab.setAttribute("aria-selected", String(on));
    });
    $$("[data-skin]").forEach(function (chip) {
      const on = state.skins.indexOf(chip.getAttribute("data-skin")) > -1;
      chip.classList.toggle("is-active", on);
      chip.setAttribute("aria-pressed", String(on));
    });
    $$("[data-concern-chip]").forEach(function (chip) {
      const on = state.concerns.indexOf(chip.getAttribute("data-concern-chip")) > -1;
      chip.classList.toggle("is-active", on);
      chip.setAttribute("aria-pressed", String(on));
    });
    const range = document.getElementById("priceRange");
    if (range) {
      range.value = String(state.max);
      const pct = ((state.max - 500) / 2000) * 100;
      range.style.setProperty("--range", pct + "%");
    }
    const label = document.getElementById("priceLabel");
    if (label) label.textContent = formatPrice(state.max);
  }

  function resetFilters() {
    state.cat = "All";
    state.group = null;
    state.skins = [];
    state.concerns = [];
    state.max = 2500;
    state.q = "";
    state.sort = "featured";
    state.shown = 9;
    const search = document.getElementById("shopSearch");
    if (search) search.value = "";
    const sort = document.getElementById("sortSelect");
    if (sort) sort.value = "featured";
    syncFilterUI();
    renderShop();
  }

  function initShop() {
    const grid = document.getElementById("productGrid");
    if (!grid) return;

    const params = new URLSearchParams(window.location.search);
    const group = params.get("group");
    if (group && GROUPS[group]) state.group = GROUPS[group];
    const concern = params.get("concern");
    if (concern && CONCERNS.indexOf(concern) > -1) state.concerns = [concern];

    $$(".category-tab").forEach(function (tab) {
      tab.addEventListener("click", function () {
        state.cat = tab.getAttribute("data-cat");
        state.group = null;
        state.shown = 9;
        syncFilterUI();
        renderShop();
      });
    });

    $$("[data-skin]").forEach(function (chip) {
      chip.addEventListener("click", function () {
        const value = chip.getAttribute("data-skin");
        const idx = state.skins.indexOf(value);
        if (idx > -1) state.skins.splice(idx, 1); else state.skins.push(value);
        state.shown = 9;
        syncFilterUI();
        renderShop();
      });
    });

    $$("[data-concern-chip]").forEach(function (chip) {
      chip.addEventListener("click", function () {
        const value = chip.getAttribute("data-concern-chip");
        const idx = state.concerns.indexOf(value);
        if (idx > -1) state.concerns.splice(idx, 1); else state.concerns.push(value);
        state.shown = 9;
        syncFilterUI();
        renderShop();
      });
    });

    const range = document.getElementById("priceRange");
    if (range) {
      range.addEventListener("input", function () {
        state.max = Number(range.value);
        state.shown = 9;
        syncFilterUI();
        renderShop();
      });
    }

    const search = document.getElementById("shopSearch");
    if (search) {
      let timer = null;
      search.addEventListener("input", function () {
        clearTimeout(timer);
        timer = setTimeout(function () {
          state.q = search.value.trim();
          state.shown = 9;
          renderShop();
        }, 180);
      });
    }

    const sort = document.getElementById("sortSelect");
    if (sort) {
      sort.addEventListener("change", function () {
        state.sort = sort.value;
        state.shown = 9;
        renderShop();
      });
    }

    const clear = document.getElementById("clearFilters");
    if (clear) clear.addEventListener("click", resetFilters);
    const emptyReset = document.getElementById("emptyReset");
    if (emptyReset) emptyReset.addEventListener("click", resetFilters);

    const more = document.getElementById("loadMore");
    if (more) {
      more.addEventListener("click", function () {
        state.shown += 6;
        renderShop();
      });
    }

    const toggle = document.getElementById("filterToggle");
    const filters = document.getElementById("shopFilters");
    const apply = document.getElementById("filterApply");
    if (toggle && filters) {
      toggle.addEventListener("click", function () {
        const open = filters.classList.toggle("is-open");
        toggle.setAttribute("aria-expanded", String(open));
      });
    }
    if (apply && filters) {
      apply.addEventListener("click", function () {
        filters.classList.remove("is-open");
        if (toggle) toggle.setAttribute("aria-expanded", "false");
      });
    }

    syncFilterUI();
    renderShop();
  }

  /* ---------------- routine builder ---------------- */
  const ROUTINE = [
    { id: "oat-milk-cleanser", step: "Cleanse", note: "Milk-soft, fragrance-free wash" },
    { id: "vitamin-c-serum", step: "Treat", note: "Brightening antioxidant layer" },
    { id: "cloud-cream", step: "Moisturise", note: "Cloud-light daily hydration" },
    { id: "satin-shield-spf50", step: "Protect", note: "Invisible SPF 50 finish" }
  ];

  function renderRoutine() {
    const grid = document.getElementById("routineGrid");
    const totalNode = document.getElementById("routineTotal");
    if (!grid) return;
    let total = 0;
    grid.innerHTML = ROUTINE.map(function (item, i) {
      const p = getProduct(item.id);
      if (!p) return "";
      total += p.price;
      return '' +
        '<article class="routine-step" data-reveal style="--d:' + (i * 0.06) + 's">' +
          '<div class="routine-step-top"><span class="step-num">' + item.step + '</span><span class="step-count">0' + (i + 1) + "</span></div>" +
          '<a href="/product?id=' + encodeURIComponent(p.id) + '" aria-label="View ' + p.name + '">' +
            '<img src="' + p.images[0] + '" alt="' + p.name + '" width="300" height="300" loading="lazy"' +
            ' onerror="this.onerror=null;this.src=\'/assets/img/fallback-product.svg\'">' +
          "</a>" +
          "<h4>" + item.step + "</h4>" +
          "<p>" + item.note + "</p>" +
          '<div class="step-product"><a href="/product?id=' + encodeURIComponent(p.id) + '">' + p.name + "</a><b>" + formatPrice(p.price) + "</b></div>" +
        "</article>";
    }).join("");
    if (totalNode) totalNode.textContent = formatPrice(total);
    const add = document.getElementById("addRoutine");
    if (add) {
      add.addEventListener("click", function () {
        ROUTINE.forEach(function (item) { Glow.addToCart(item.id, 1, null, null); });
        Glow.toast("All four routine steps added to your glow kit");
        Glow.openBag();
      });
    }
    Glow.refreshIcons(grid);
    Glow.bindImageFade(grid);
    Glow.initReveal();
  }

  /* ---------------- testimonials ---------------- */
  let quoteIndex = 0;
  function initQuotes() {
    const track = document.getElementById("quoteTrack");
    const dots = document.getElementById("quoteDots");
    if (!track || !dots) return;
    const slides = $$(".quote-slide", track);
    quoteIndex = 0;
    dots.innerHTML = slides.map(function (_, i) {
      return '<button class="quote-dot' + (i === 0 ? " is-active" : "") + '" type="button" role="tab" aria-selected="' + (i === 0) + '" aria-label="Review ' + (i + 1) + '"></button>';
    }).join("");
    function goTo(index) {
      quoteIndex = (index + slides.length) % slides.length;
      track.style.transform = "translateX(-" + quoteIndex * 100 + "%)";
      $$(".quote-dot", dots).forEach(function (dot, i) {
        dot.classList.toggle("is-active", i === quoteIndex);
        dot.setAttribute("aria-selected", String(i === quoteIndex));
      });
    }
    const prev = document.getElementById("quotePrev");
    const next = document.getElementById("quoteNext");
    if (prev) prev.addEventListener("click", function () { goTo(quoteIndex - 1); });
    if (next) next.addEventListener("click", function () { goTo(quoteIndex + 1); });
    dots.addEventListener("click", function (e) {
      const dot = e.target.closest(".quote-dot");
      if (!dot) return;
      goTo($$(".quote-dot", dots).indexOf(dot));
    });
    const slider = document.getElementById("quoteSlider");
    if (slider) {
      slider.addEventListener("keydown", function (e) {
        if (e.key === "ArrowRight") { e.preventDefault(); goTo(quoteIndex + 1); }
        if (e.key === "ArrowLeft") { e.preventDefault(); goTo(quoteIndex - 1); }
      });
    }
  }

  /* ---------------- FAQ accordion ---------------- */
  function initFaq() {
    const list = document.getElementById("faqList");
    if (!list) return;
    list.addEventListener("click", function (e) {
      const btn = e.target.closest(".faq-q");
      if (!btn) return;
      const item = btn.closest(".faq-item");
      const isOpen = item.classList.contains("is-open");
      $$(".faq-item", list).forEach(function (node) {
        node.classList.remove("is-open");
        const b = node.querySelector(".faq-q");
        if (b) b.setAttribute("aria-expanded", "false");
      });
      if (!isOpen) {
        item.classList.add("is-open");
        btn.setAttribute("aria-expanded", "true");
      }
    });
  }

  /* ---------------- ingredient flip cards ---------------- */
  function initIngredients() {
    $$(".ingredient-card").forEach(function (card) {
      card.addEventListener("click", function (e) {
        if (e.target.closest("a")) return;
        card.classList.toggle("is-flipped");
      });
      card.addEventListener("keydown", function (e) {
        if (e.key !== "Enter" && e.key !== " ") return;
        if (e.target.closest("a")) return;
        e.preventDefault();
        card.classList.toggle("is-flipped");
      });
    });
  }

  /* ---------------- boot ---------------- */
  function boot() {
    initHero();
    initConcerns();
    initQuiz();
    initShop();
    renderRoutine();
    initQuotes();
    initFaq();
    initIngredients();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
