/* MALYRO storefront — cart, tiers, checkout, motion */
(function () {
  "use strict";
  var B = window.SITE_BASE || "";
  var CAT = window.CATALOG || [];
  var TIERS = [[1,250],[2,230],[3,210],[4,200],[5,190]];
  var FREE_QTY = 4, GIFT = 35, WA = window.WA_NUMBER || "201556591701";
  var KEY = "malyro_cart_v1";

  function unitPrice(qty) {
    var p = 250;
    for (var i = 0; i < TIERS.length; i++) if (qty >= TIERS[i][0]) p = TIERS[i][1];
    return p;
  }
  function bySlug(s) { for (var i=0;i<CAT.length;i++) if (CAT[i].slug===s) return CAT[i]; return null; }
  function fmt(n) { return n.toLocaleString("en-US") + " ج.م"; }

  /* ---------- state ---------- */
  var cart = {};
  try { cart = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { cart = {}; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(cart)); } catch (e) {} }
  function count() { var n = 0; for (var k in cart) n += cart[k]; return n; }
  function subtotal() { var n = count(); return n * unitPrice(n); }

  /* ---------- render ---------- */
  function renderCart() {
    var lines = document.getElementById("cartLines");
    var n = count();
    document.querySelectorAll("[data-count]").forEach(function (el) {
      el.textContent = n; el.classList.toggle("on", n > 0);
    });
    if (lines) {
      if (!n) {
        lines.innerHTML = '<div class="cart-empty"><span>السلة فاضية لسه</span><a class="btn btn--ghost btn--sm" href="' + B + 'shop.html">اختار ريحتك</a></div>';
      } else {
        var up = unitPrice(n), html = "";
        for (var slug in cart) {
          var p = bySlug(slug); if (!p) continue;
          var q = cart[slug];
          html += '<div class="cart-line"><img src="' + B + 'img/products/' + slug + '.jpg" alt="' + p.name + '" loading="lazy">' +
            '<div><div class="cart-line__name">' + p.name + '</div><div class="cart-line__meta">30 مل · ' + up + ' ج.م للإزازة</div>' +
            '<div class="qty" data-line="' + slug + '"><button data-dec aria-label="أقل">−</button><span>' + q + '</span><button data-inc aria-label="أكتر">+</button></div></div>' +
            '<div class="cart-line__price">' + fmt(q * up) + '</div></div>';
        }
        lines.innerHTML = html;
      }
    }
    var totalEl = document.getElementById("cartTotal");
    if (totalEl) totalEl.textContent = fmt(subtotal());
    var bar = document.getElementById("freeBar"), note = document.getElementById("freeNote");
    if (bar) bar.style.width = Math.min(100, (n / FREE_QTY) * 100) + "%";
    if (note) note.textContent = n >= FREE_QTY ? "شحن مجاني 🎉" : (n ? "زوّد " + (FREE_QTY - n) + " إزازة والشحن علينا" : "الشحن مجاني من 4 إزازيز");
    document.dispatchEvent(new CustomEvent("cart:change"));
  }

  /* ---------- actions ---------- */
  function add(slug, qty) {
    qty = qty || 1;
    cart[slug] = (cart[slug] || 0) + qty;
    save(); renderCart(); openCart();
  }
  function setQty(slug, q) {
    if (q <= 0) delete cart[slug]; else cart[slug] = q;
    save(); renderCart();
  }

  /* ---------- drawer / scrim ---------- */
  var drawer = document.getElementById("cartDrawer"), scrim = document.getElementById("scrim"),
      menu = document.getElementById("drawer");
  function openCart() { if (drawer) drawer.classList.add("open"); if (scrim) scrim.classList.add("on"); document.body.classList.add("no-scroll"); }
  function closeAll() {
    if (drawer) drawer.classList.remove("open");
    if (menu) { menu.classList.remove("open"); menu.setAttribute("aria-hidden", "true"); }
    if (scrim) scrim.classList.remove("on");
    document.body.classList.remove("no-scroll");
  }
  document.addEventListener("click", function (e) {
    var t = e.target.closest ? e.target : e.target.parentNode;
    if (!t || !t.closest) return;
    if (t.closest(".cart-open")) { openCart(); return; }
    if (t.closest("[data-cart-close]") || t.closest("#scrim")) { closeAll(); return; }
    if (t.closest("[data-menu]")) {
      if (menu) { var on = menu.classList.toggle("open"); menu.setAttribute("aria-hidden", on ? "false" : "true"); }
      if (scrim) scrim.classList.toggle("on");
      document.body.classList.toggle("no-scroll");
      return;
    }
    var inc = t.closest("[data-inc]"), dec = t.closest("[data-dec]");
    if (inc) { var s1 = inc.closest("[data-line]").getAttribute("data-line"); setQty(s1, (cart[s1] || 0) + 1); return; }
    if (dec) { var s2 = dec.closest("[data-line]").getAttribute("data-line"); setQty(s2, (cart[s2] || 0) - 1); return; }
    var addBtn = t.closest("[data-add]");
    if (addBtn) {
      var slug = addBtn.getAttribute("data-add"), q = 1;
      var wrap = addBtn.closest(".pdp__info");
      if (wrap) { var v = wrap.querySelector("[data-qty-val]"); if (v) q = parseInt(v.textContent, 10) || 1; }
      add(slug, q); return;
    }
    var setBtn = t.closest("[data-add-set]");
    if (setBtn) {
      var setSlug = setBtn.getAttribute("data-add-set");
      var sets = { "duo-him-her": ["rich-vibe","velvet-berry"], "duo-sweet": ["dark-vanilla","toffee-kiss"],
                   "full-set": ["rich-vibe","dark-vanilla","velvet-berry","pure-linen","toffee-kiss"] };
      (sets[setSlug] || []).forEach(function (s) { cart[s] = (cart[s] || 0) + 1; });
      save(); renderCart(); openCart(); return;
    }
  });

  /* ---------- product qty stepper ---------- */
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-q]");
    if (!b) return;
    var box = b.closest("[data-pdp-qty]"); if (!box) return;
    var val = box.querySelector("[data-qty-val]");
    var n = Math.max(1, Math.min(20, (parseInt(val.textContent, 10) || 1) + parseInt(b.getAttribute("data-q"), 10)));
    val.textContent = n;
    var hint = document.querySelector("[data-hint]");
    if (hint) {
      var up = unitPrice(n);
      hint.textContent = n === 1 ? "السعر الأساسي" : (n * up) + " ج.م للسلة (" + up + " ج.م للإزازة)" + (n >= FREE_QTY ? " + شحن مجاني" : "");
    }
  });

  /* ---------- header ---------- */
  var header = document.getElementById("siteHeader");
  function onScroll() {
    if (!header) return;
    header.classList.toggle("is-solid", window.scrollY > 24);
  }
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();

  /* ---------- reveal ---------- */
  var reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && reveals.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    reveals.forEach(function (el) { io.observe(el); });
  } else { reveals.forEach(function (el) { el.classList.add("in"); }); }

  /* ---------- meters ---------- */
  var bars = document.querySelectorAll(".meter__bar i");
  if (bars.length) {
    var mo = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.style.width = en.target.getAttribute("data-w") + "%"; mo.unobserve(en.target); }
      });
    }, { threshold: 0.4 });
    bars.forEach(function (b) { mo.observe(b); });
  }

  /* ---------- search ---------- */
  var so = document.getElementById("searchOverlay"), si = document.getElementById("searchInput"), sr = document.getElementById("searchResults");
  document.addEventListener("click", function (e) {
    if (e.target.closest && e.target.closest(".search-open")) {
      if (so) { so.classList.add("on"); if (si) { si.value = ""; si.focus(); } renderSearch(""); }
    }
    if (e.target === so) so.classList.remove("on");
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && so) so.classList.remove("on"); });
  function renderSearch(q) {
    if (!sr) return;
    q = (q || "").trim();
    var list = CAT.filter(function (p) {
      if (!q) return true;
      var hay = (p.name + " " + p.ar + " " + (p.kw || "")).toLowerCase();
      return hay.indexOf(q.toLowerCase()) > -1;
    });
    sr.innerHTML = list.map(function (p) {
      return '<a href="' + B + 'p/' + p.slug + '.html"><span class="lat">' + p.name + '</span><span>' + p.ar + ' · 250 ج.م</span></a>';
    }).join("") || '<p class="note" style="padding:.8rem .4rem">مفيش ريحة بالاسم ده. جرّب: فانيليا، توت، لينن.</p>';
  }
  if (si) si.addEventListener("input", function () { renderSearch(si.value); });

  /* ---------- checkout ---------- */
  var form = document.getElementById("coForm");
  if (form) {
    var gov = document.getElementById("gov"), gift = document.getElementById("gift");
    function shipCost() {
      if (!gov || !gov.value) return null;
      var opt = gov.options[gov.selectedIndex];
      var base = parseInt(opt.getAttribute("data-ship"), 10) || 0;
      return count() >= FREE_QTY ? 0 : base;
    }
    function renderCo() {
      var lines = document.getElementById("coLines");
      var n = count(), up = unitPrice(n), sub = subtotal();
      if (!lines) return;
      if (!n) {
        lines.innerHTML = '<div><span>السلة فاضية</span><a href="' + B + 'shop.html" style="color:var(--copper-2)">اختار ريحتك</a></div>';
      } else {
        var html = "";
        for (var slug in cart) {
          var p = bySlug(slug); if (!p) continue;
          html += '<div><span>' + p.name + ' × ' + cart[slug] + '</span><b>' + fmt(cart[slug] * up) + '</b></div>';
        }
        if (gift && gift.checked) html += '<div><span>تغليف هدية + كارت</span><b>' + fmt(GIFT) + '</b></div>';
        lines.innerHTML = html;
      }
      var ship = shipCost();
      document.getElementById("coShip").textContent = ship === null ? "اختار المحافظة" : (ship === 0 ? "مجاني" : fmt(ship));
      var tot = sub + (gift && gift.checked ? GIFT : 0) + (ship || 0);
      document.getElementById("coTotal").textContent = fmt(n ? tot : 0);
      document.getElementById("coFree").textContent = n >= FREE_QTY ? "شحن مجاني لأي محافظة 🎉" : "الشحن مجاني من " + FREE_QTY + " إزازيز";
    }
    document.addEventListener("cart:change", renderCo);
    if (gov) gov.addEventListener("change", renderCo);
    if (gift) gift.addEventListener("change", renderCo);
    renderCo();

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var err = document.getElementById("coError");
      var name = form.name.value.trim(), phone = form.phone.value.trim(),
          area = form.area.value.trim(), addr = form.addr.value.trim(), notes = form.notes.value.trim();
      var problems = [];
      if (!count()) problems.push("السلة فاضية");
      if (name.length < 3) problems.push("اكتب اسمك");
      if (!/^01[0125][0-9]{8}$/.test(phone.replace(/\s|-/g, ""))) problems.push("رقم الموبايل لازم يكون 11 رقم ويبدأ بـ01");
      if (!gov.value) problems.push("اختار المحافظة");
      if (area.length < 3) problems.push("اكتب المنطقة");
      if (addr.length < 8) problems.push("اكتب العنوان بالتفصيل");
      if (problems.length) { err.textContent = "ناقص: " + problems.join(" · "); return; }
      err.textContent = "";
      var n = count(), up = unitPrice(n), sub = subtotal(), ship = shipCost();
      var msg = "طلب جديد من موقع MALYRO\n\n";
      for (var slug in cart) { var p = bySlug(slug); if (p) msg += "• " + p.name + " × " + cart[slug] + " = " + (cart[slug] * up) + " ج.م\n"; }
      if (gift.checked) msg += "• تغليف هدية + كارت = " + GIFT + " ج.م\n";
      msg += "\nسعر الإزازة: " + up + " ج.م\n";
      msg += "الشحن: " + (ship === 0 ? "مجاني" : ship + " ج.م") + " (" + gov.value + ")\n";
      msg += "الإجمالي: " + (sub + (gift.checked ? GIFT : 0) + (ship || 0)) + " ج.م\n\n";
      msg += "الاسم: " + name + "\nالموبايل: " + phone + "\nالمحافظة: " + gov.value + "\nالمنطقة: " + area + "\nالعنوان: " + addr;
      if (notes) msg += "\nملاحظات: " + notes;
      window.open("https://wa.me/" + WA + "?text=" + encodeURIComponent(msg), "_blank");
    });
  }

  renderCart();
  document.addEventListener("cart:change", renderCart);
})();
