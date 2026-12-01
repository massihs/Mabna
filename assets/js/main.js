/* MABNA Holding — interactions */
(function () {
  "use strict";
  var doc = document.documentElement;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Theme: light / dark / auto */
  function setTheme(t, save) {
    doc.dataset.theme = t;
    $$("[data-set-theme]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.setTheme === t)); });
    if (save) { try { localStorage.setItem("mabna-theme", t); } catch (e) { /* storage unavailable */ } }
  }
  setTheme(doc.dataset.theme || "auto", false);
  $$("[data-set-theme]").forEach(function (b) {
    b.addEventListener("click", function () { setTheme(b.dataset.setTheme, true); });
  });

  /* Header: shadow on scroll + mobile menu */
  var header = $("[data-header]");
  var burger = $(".burger");
  var nav = $("#nav");
  function onScroll() {
    if (header) header.classList.toggle("is-scrolled", window.scrollY > 10);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  function closeMenu() {
    if (!nav) return;
    nav.classList.remove("is-open");
    burger.setAttribute("aria-expanded", "false");
    burger.setAttribute("aria-label", "Open menu");
  }
  if (burger && nav) {
    burger.addEventListener("click", function () {
      var open = !nav.classList.contains("is-open");
      doc.style.setProperty("--nav-top", header.getBoundingClientRect().bottom + "px");
      nav.classList.toggle("is-open", open);
      burger.setAttribute("aria-expanded", String(open));
      burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    });
    $$("a", nav).forEach(function (a) { a.addEventListener("click", closeMenu); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeMenu(); });
  }

  /* Current section highlight in the nav (home page) */
  var navLinks = $$('.nav a[href^="#"]');
  if (navLinks.length && "IntersectionObserver" in window) {
    var byId = {};
    navLinks.forEach(function (a) { byId[a.getAttribute("href").slice(1)] = a; });
    var secObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting && byId[en.target.id]) {
          navLinks.forEach(function (a) { a.classList.remove("is-current"); });
          byId[en.target.id].classList.add("is-current");
        }
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    Object.keys(byId).forEach(function (id) { var el = document.getElementById(id); if (el) secObs.observe(el); });
  }

  /* Reveal on scroll */
  var reveals = $$(".reveal");
  if ("IntersectionObserver" in window && !reduced) {
    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("is-in"); obs.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });
    reveals.forEach(function (el) { obs.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("is-in"); });
  }

  /* Animated counters */
  var counters = $$("[data-count]");
  function runCounter(el) {
    var end = parseInt(el.dataset.count, 10), start = null, dur = 1400;
    function step(ts) {
      if (!start) start = ts;
      var p = Math.min((ts - start) / dur, 1);
      el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  if (counters.length && "IntersectionObserver" in window && !reduced) {
    var cObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { runCounter(en.target); cObs.unobserve(en.target); }
      });
    }, { threshold: 0.6 });
    counters.forEach(function (c) { c.textContent = "0"; cObs.observe(c); });
  }

  /* Hero panels: gentle pointer parallax */
  if (!reduced && window.matchMedia("(hover: hover)").matches) {
    $$("[data-parallax]").forEach(function (wrap) {
      var panels = $$(".panel", wrap);
      wrap.parentElement.addEventListener("pointermove", function (e) {
        var r = wrap.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5;
        var y = (e.clientY - r.top) / r.height - 0.5;
        panels.forEach(function (p, i) {
          var depth = 6 + (i % 3) * 4;
          p.style.transform = "translate(" + (x * depth) + "px," + (y * depth) + "px)";
        });
      });
      wrap.parentElement.addEventListener("pointerleave", function () {
        panels.forEach(function (p) { p.style.transform = ""; });
      });
    });
  }

  /* Project filters + atlas hotspots */
  var projects = $$(".atlas .project");
  if (projects.length) {
    var state = { area: "all", province: "all" };
    var select = $("[data-filter-province]");
    var countEl = $("[data-project-count]");
    var empty = $("[data-empty]");
    var chips = $$("[data-filter-area]");
    var spots = $$(".hotspot");
    function apply() {
      var n = 0;
      projects.forEach(function (p) {
        var ok = (state.area === "all" || p.dataset.area === state.area) &&
                 (state.province === "all" || p.dataset.province === state.province);
        p.hidden = !ok;
        if (ok) { n++; p.classList.add("is-in"); }
      });
      countEl.textContent = n;
      empty.hidden = n > 0;
      chips.forEach(function (c) { c.classList.toggle("is-active", c.dataset.filterArea === state.area); });
      spots.forEach(function (s) { s.classList.toggle("is-active", s.dataset.province === state.province); });
      select.value = state.province;
    }
    chips.forEach(function (c) { c.addEventListener("click", function () { state.area = c.dataset.filterArea; apply(); }); });
    select.addEventListener("change", function () { state.province = select.value; apply(); });
    spots.forEach(function (s) {
      s.addEventListener("click", function () {
        state.province = state.province === s.dataset.province ? "all" : s.dataset.province;
        apply();
      });
    });
    $("[data-reset]").addEventListener("click", function () { state.area = "all"; state.province = "all"; apply(); });
  }

  /* Product dialog */
  var modal = $("#product-modal");
  if (modal && typeof modal.showModal === "function") {
    var lastFocus = null;
    $$("[data-product]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var d = btn.dataset;
        lastFocus = btn;
        $("[data-pm-img]", modal).src = d.img;
        $("[data-pm-img]", modal).alt = d.name;
        $("[data-pm-title]", modal).textContent = d.name;
        $("[data-pm-company]", modal).textContent = d.company;
        $("[data-pm-text]", modal).textContent = d.text;
        var ul = $("[data-pm-uses]", modal);
        ul.innerHTML = "";
        d.uses.split("|").forEach(function (u) { var li = document.createElement("li"); li.textContent = u; ul.appendChild(li); });
        $("[data-pm-quote]", modal).dataset.topic = "Product / quotation";
        $("[data-pm-quote]", modal).dataset.product = d.name;
        modal.showModal();
      });
    });
    $("[data-close]", modal).addEventListener("click", function () { modal.close(); });
    modal.addEventListener("click", function (e) { if (e.target === modal) modal.close(); });
    modal.addEventListener("close", function () { if (lastFocus) lastFocus.focus(); });
    $("[data-pm-quote]", modal).addEventListener("click", function () { modal.close(); });
  }

  /* Pre-fill contact subject from links carrying data-topic / data-product */
  function prefill(topic, product) {
    try {
      if (topic) sessionStorage.setItem("mabna-topic", topic);
      if (product) sessionStorage.setItem("mabna-product", product);
    } catch (e) { /* ignore */ }
  }
  document.addEventListener("click", function (e) {
    var a = e.target.closest ? e.target.closest("[data-topic]") : null;
    if (a) { prefill(a.dataset.topic, a.dataset.product); applyPrefill(); }
  });

  var form = $("[data-contact]");
  function applyPrefill() {
    if (!form) return;
    var topic = null, product = null;
    try { topic = sessionStorage.getItem("mabna-topic"); product = sessionStorage.getItem("mabna-product"); } catch (e) { /* ignore */ }
    if (topic) {
      var sel = form.elements.topic;
      Array.prototype.forEach.call(sel.options, function (o) { if (o.text === topic) sel.value = o.value || o.text; });
    }
    if (product && !form.elements.message.value) {
      form.elements.message.value = "I would like to receive a quotation for: " + product + ".\n\nQuantity:\nDelivery location:\n";
    }
    try { sessionStorage.removeItem("mabna-topic"); sessionStorage.removeItem("mabna-product"); } catch (e) { /* ignore */ }
  }

  /* Contact form: opens the visitor's mail client with a prepared message */
  if (form) {
    applyPrefill();
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!form.reportValidity()) return;
      var f = form.elements;
      var body = f.message.value + "\n\n--\n" + f.name.value + (f.company.value ? " (" + f.company.value + ")" : "") + "\n" + f.email.value;
      var href = "mailto:" + form.dataset.email + "?subject=" + encodeURIComponent("[" + f.topic.value + "] Website enquiry") + "&body=" + encodeURIComponent(body);
      window.location.href = href;
      $("[data-form-note]").textContent = "Your email application has been opened with your message. Thank you!";
    });
  }

  $$("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();
