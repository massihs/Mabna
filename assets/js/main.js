/* MABNA Holding — interactions (no dependencies) */
(function () {
  "use strict";
  var doc = document.documentElement;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var hover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var rtl = doc.dir === "rtl";
  var I = {};
  try { I = JSON.parse(document.getElementById("i18n").textContent); } catch (e) { /* default strings */ }
  var fmt = function (s, o) { return String(s || "").replace(/\{(\w+)\}/g, function (m, k) { return o[k] != null ? o[k] : m; }); };
  var num = function (n) { var s = String(n); return I.lang === "fa" ? s.replace(/\d/g, function (d) { return "۰۱۲۳۴۵۶۷۸۹"[d]; }) : s; };
  var projects = function (n) { return fmt(n === 1 ? I.project_1 : I.project_n, { n: num(n) }); };
  var store = {
    get: function (k, s) { try { return (s ? sessionStorage : localStorage).getItem(k); } catch (e) { return null; } },
    set: function (k, v, s) { try { (s ? sessionStorage : localStorage).setItem(k, v); } catch (e) { /* unavailable */ } },
    del: function (k, s) { try { (s ? sessionStorage : localStorage).removeItem(k); } catch (e) { /* unavailable */ } }
  };

  /* ------------------------------------------------------------ theme */
  function setTheme(t) {
    doc.dataset.theme = t;
    store.set("mabna-theme", t);
    syncTheme();
  }
  function syncTheme() {
    $$("[data-set-theme]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.setTheme === doc.dataset.theme)); });
  }
  $$("[data-set-theme]").forEach(function (b) { b.addEventListener("click", function () { setTheme(b.dataset.setTheme); }); });
  syncTheme();

  /* ------------------------------------------------------------ header */
  var hdr = $("[data-header]");
  /* the header: transparent over the top of the page, compact once the page scrolls, out of the way while
     the visitor reads down, back as soon as they scroll up (never while a menu is open or it has the focus) */
  var lastY = window.scrollY, quietUntil = 0;
  function setHidden(v) {
    if (hdr.classList.contains("is-hidden") === v) return;
    hdr.classList.toggle("is-hidden", v);
    doc.classList.toggle("hdr-hidden", v);
  }
  function updateHeader() {
    if (!hdr) return;
    var y = window.scrollY, d = y - lastY;
    hdr.classList.toggle("is-top", y < 24);
    hdr.classList.toggle("is-compact", y > 140);
    doc.classList.toggle("hdr-compact", y > 140);
    var lock = y < 480 || Date.now() < quietUntil || hdr.classList.contains("is-mega") || hdr.classList.contains("is-menu") ||
      hdr.contains(document.activeElement) || document.body.classList.contains("is-locked");
    if (lock) setHidden(false);
    else if (d > 8) setHidden(true);
    else if (d < -8) setHidden(false);
    lastY = y;
  }

  /* mega menus */
  var megas = $$("[data-mega]");
  function setMega(item, open) {
    item.classList.toggle("is-open", open);
    $("button", item).setAttribute("aria-expanded", String(open));
    hdr.classList.toggle("is-mega", megas.some(function (m) { return m.classList.contains("is-open"); }));
  }
  function closeMegas(except) { megas.forEach(function (m) { if (m !== except && m.classList.contains("is-open")) setMega(m, false); }); }
  megas.forEach(function (item) {
    var btn = $("button", item), t;
    btn.addEventListener("click", function () { var open = !item.classList.contains("is-open"); closeMegas(item); setMega(item, open); });
    if (hover) {
      item.addEventListener("mouseenter", function () { clearTimeout(t); t = setTimeout(function () { closeMegas(item); setMega(item, true); }, 90); });
      item.addEventListener("mouseleave", function () { clearTimeout(t); t = setTimeout(function () { setMega(item, false); }, 160); });
    }
    $$("a", item).forEach(function (a) { a.addEventListener("click", function () { setMega(item, false); }); });
  });
  document.addEventListener("click", function (e) { if (!e.target.closest("[data-mega]")) closeMegas(); });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    var open = megas.filter(function (m) { return m.classList.contains("is-open"); })[0];
    if (open) { setMega(open, false); $("button", open).focus(); }
  });

  /* ------------------------------------------------------------ mobile menu */
  var burger = $(".burger"), menu = $("#menu");
  function setMenu(open) {
    if (!menu) return;
    if (open) { menu.hidden = false; requestAnimationFrame(function () { menu.classList.add("is-open"); }); }
    else {
      menu.classList.remove("is-open");
      setTimeout(function () { if (!menu.classList.contains("is-open")) menu.hidden = true; }, 700);
    }
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? I.close_menu : I.open_menu);
    document.body.classList.toggle("is-locked", open);
    hdr.classList.toggle("is-menu", open);
  }
  if (burger && menu) {
    burger.addEventListener("click", function () { setMenu(burger.getAttribute("aria-expanded") !== "true"); });
    $$("a", menu).forEach(function (a) { a.addEventListener("click", function () { setMenu(false); }); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && menu.classList.contains("is-open")) { setMenu(false); burger.focus(); } });
  }

  /* ------------------------------------------------------------ hero slider */
  var slider = $("[data-slider]");
  if (slider) {
    var slides = $$("[data-slide]", slider), stabs = $$("[data-slide-to]", slider), caps = $$("[data-cap]", slider);
    var prevB = $("[data-slide-prev]", slider), nextB = $("[data-slide-next]", slider), pauseB = $("[data-slide-pause]", slider);
    var cur = 0, timer = null, DUR = 7000, remain = DUR, started = 0, inView = true, held = false, userPaused = reduced;
    slider.style.setProperty("--dur", DUR + "ms");
    if (reduced) slider.classList.add("is-static");
    var playing = function () { return !userPaused && !held && inView && !document.hidden; };
    var stop = function () { if (timer) { clearTimeout(timer); timer = null; remain = Math.max(0, remain - (Date.now() - started)); } };
    var sync = function () {
      var on = playing();
      slider.classList.toggle("is-paused", !on);
      if (on && !timer) { started = Date.now(); timer = setTimeout(function () { timer = null; go(cur + 1); }, remain); }
      else if (!on) stop();
    };
    /* 3D: the photographs change like the slats of a turning billboard. Each slat is a prism showing the
       outgoing photograph on its front and the incoming one on its side, both framed exactly as on screen,
       so the hand-over is seamless. The slides sit in a camera that orbits slowly. */
    var cam = null, turnLayer = null, turnT = null;
    if (!reduced && window.CSS && CSS.supports && CSS.supports("transform-style", "preserve-3d")) {
      cam = document.createElement("div");
      cam.className = "hero__cam";
      slides.forEach(function (s) { cam.appendChild(s); });
      $(".hero__slides", slider).appendChild(cam);
    }
    var endTurn = function () {
      clearTimeout(turnT);
      if (turnLayer) { turnLayer.parentNode.removeChild(turnLayer); turnLayer = null; }
      slider.classList.remove("is-flipping");
    };
    var billboard = function (from, to, dir) {
      endTurn();
      if (!cam) return false;
      var a = $("img", from), b = $("img", to), W = cam.clientWidth, H = cam.clientHeight;
      if (!a || !b || !a.complete || !b.complete || !a.naturalWidth || !b.naturalWidth || !W || !H) return false;
      var n = W < 700 ? 5 : 7, w = W / n, turn = (dir > 0) !== rtl ? -1 : 1;
      /* the outgoing photograph at its current zoom, the incoming one at the zoom it starts from */
      var m = /matrix\(([-\d.e]+)/.exec(getComputedStyle(a).transform), za = m ? parseFloat(m[1]) : 1;
      var zb = parseFloat(getComputedStyle(slider).getPropertyValue("--z0")) || 1;
      var paint = function (el, img, z, x) {
        var r = Math.max(W / img.naturalWidth, H / img.naturalHeight) * z, iw = img.naturalWidth * r, ih = img.naturalHeight * r;
        el.style.backgroundImage = 'url("' + img.currentSrc.replace(/"/g, "%22") + '")';
        el.style.backgroundSize = iw + "px " + ih + "px";
        el.style.backgroundPosition = ((W - iw) / 2 - x + 1) + "px " + ((H - ih) / 2) + "px";
      };
      turnLayer = document.createElement("div");
      turnLayer.className = "hero__turn";
      turnLayer.setAttribute("aria-hidden", "true");
      turnLayer.style.setProperty("--w", w + "px");
      turnLayer.style.setProperty("--turn", String(turn));
      for (var k = 0; k < n; k++) {
        var p = document.createElement("div"), f = document.createElement("i"), nx = document.createElement("i");
        p.className = "hero__prism";
        p.style.left = (k * w) + "px";
        /* the wave starts on the side the new photograph comes from */
        p.style.setProperty("--k", String(turn < 0 ? n - 1 - k : k));
        f.className = "f"; nx.className = "n";
        paint(f, a, za, k * w); paint(nx, b, zb, k * w);
        p.appendChild(f); p.appendChild(nx); turnLayer.appendChild(p);
      }
      cam.appendChild(turnLayer);
      slider.classList.add("is-flipping");
      turnT = setTimeout(endTurn, 1250 + (n - 1) * 85 + 100);
      return true;
    };
    var load = function (k) {
      var s = slides[(k + slides.length) % slides.length];
      $$("[data-srcset]", s).forEach(function (el) { el.srcset = el.dataset.srcset; el.removeAttribute("data-srcset"); });
      $$("img[data-src]", s).forEach(function (el) { el.src = el.dataset.src; el.removeAttribute("data-src"); });
    };
    var go = function (i) {
      var dir = i < cur ? -1 : 1, from = slides[cur];
      cur = (i + slides.length) % slides.length;
      load(cur); load(cur + 1); load(cur - 1);
      if (from !== slides[cur]) billboard(from, slides[cur], dir);
      slides.forEach(function (s, k) {
        var was = s.classList.contains("is-active");
        s.classList.toggle("is-active", k === cur);
        if (k === cur) s.classList.remove("is-prev");
        else if (was) { s.classList.add("is-prev"); setTimeout(function () { if (!s.classList.contains("is-active")) s.classList.remove("is-prev"); }, 1400); }
      });
      caps.forEach(function (c, k) { c.classList.toggle("is-active", k === cur); });
      stabs.forEach(function (t, k) { t.classList.remove("is-active"); t.setAttribute("aria-pressed", String(k === cur)); });
      void slider.offsetWidth; // restart the progress animation
      stabs[cur].classList.add("is-active");
      clearTimeout(timer); timer = null; remain = DUR;
      sync();
    };
    stabs.forEach(function (t, k) { t.addEventListener("click", function () { go(k); }); });
    if (prevB) prevB.addEventListener("click", function () { go(cur - 1); });
    if (nextB) nextB.addEventListener("click", function () { go(cur + 1); });
    var setPause = function (p) {
      userPaused = p;
      slider.classList.toggle("is-held", p);
      if (pauseB) { pauseB.setAttribute("aria-pressed", String(p)); pauseB.setAttribute("aria-label", pauseB.dataset[p ? "play" : "pause"]); }
      if (!p) slider.classList.remove("is-static");
      sync();
    };
    if (pauseB) { pauseB.addEventListener("click", function () { setPause(!userPaused); }); if (reduced) setPause(true); }
    /* hold while the visitor reads the text or uses the controls */
    var hold = function (v) { held = v; sync(); };
    $$(".hero__nav, .hero__texts", slider).forEach(function (el) {
      el.addEventListener("mouseenter", function () { if (hover) hold(true); });
      el.addEventListener("mouseleave", function () { if (hover) hold(false); });
    });
    slider.addEventListener("focusin", function () { hold(true); });
    slider.addEventListener("focusout", function (e) { if (!slider.contains(e.relatedTarget)) hold(false); });
    slider.addEventListener("keydown", function (e) {
      var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (d) go(cur + (rtl ? -d : d));
    });
    var sx = null, sy = 0;
    slider.addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    slider.addEventListener("touchend", function (e) {
      if (sx === null) return;
      var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
      sx = null;
      if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      go(cur + ((dx < 0) !== rtl ? 1 : -1));
    }, { passive: true });
    /* the neighbours are fetched ahead, so the billboard can turn to them; a tab is fetched when the mouse reaches it */
    var ahead = function () { load(1); load(-1); };
    if (window.requestIdleCallback) requestIdleCallback(ahead); else setTimeout(ahead, 1500);
    stabs.forEach(function (t, k) { t.addEventListener("pointerenter", function () { load(k); }); t.addEventListener("focus", function () { load(k); }); });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (en) { inView = en[0].isIntersecting; sync(); }).observe(slider);
    }
    document.addEventListener("visibilitychange", sync);
    sync();
  }

  /* ------------------------------------------------------------ carousels (company and product rows on small screens) */
  $$("[data-carousel]").forEach(function (box) {
    var track = $("[data-track]", box), prev = $("[data-prev]", box), next = $("[data-next]", box), bar = $(".carousel__bar i", box);
    if (!track) return;
    var step = function () {
      var items = Array.prototype.filter.call(track.children, function (c) { return !c.hidden; });
      if (!items.length) return 0;
      return items[0].getBoundingClientRect().width + (parseFloat(getComputedStyle(track).columnGap) || 0);
    };
    var flow = function (on) {
      var items = Array.prototype.filter.call(track.children, function (c) { return !c.hidden; });
      if (!on || reduced) { items.forEach(function (it) { it.style.transform = it.style.transformOrigin = it.style.opacity = ""; it.classList.remove("is-front"); }); return; }
      var r = track.getBoundingClientRect(), pad = parseFloat(getComputedStyle(track).scrollPaddingInlineStart) || 0;
      items.forEach(function (it) {
        var b = it.getBoundingClientRect();
        var d = clamp(rtl ? ((r.right - pad) - b.right) / b.width : (b.left - (r.left + pad)) / b.width, -1.4, 2.4);
        var a = clamp(d * 34, -52, 46) * (rtl ? -1 : 1);
        it.style.transformOrigin = (d >= 0) !== rtl ? "0 50%" : "100% 50%";
        it.style.transform = Math.abs(d) < .01 ? "" : "perspective(900px) translateZ(" + (-Math.min(Math.abs(d), 1.6) * 90).toFixed(1) + "px) rotateY(" + a.toFixed(2) + "deg)";
        it.style.opacity = d < 0 ? clamp(1 + d * .8, .2, 1).toFixed(2) : "";
        it.classList.toggle("is-front", Math.abs(d) < .3);
      });
    };
    var update = function () {
      var max = track.scrollWidth - track.clientWidth, x = Math.abs(track.scrollLeft);
      box.classList.toggle("is-scrollable", max > 4);
      flow(max > 4);
      if (prev) prev.disabled = x < 4;
      if (next) next.disabled = x > max - 4;
      if (bar && max > 4) {
        var f = track.clientWidth / track.scrollWidth;
        bar.style.width = (f * 100).toFixed(2) + "%";
        bar.style.transform = "translateX(" + ((rtl ? -1 : 1) * (x / max) * (1 / f - 1) * 100).toFixed(2) + "%)";
      }
    };
    var move = function (d) { track.scrollBy({ left: (rtl ? -d : d) * step(), behavior: reduced ? "auto" : "smooth" }); };
    if (prev) prev.addEventListener("click", function () { move(-1); });
    if (next) next.addEventListener("click", function () { move(1); });
    var raf = 0;
    track.addEventListener("scroll", function () { cancelAnimationFrame(raf); raf = requestAnimationFrame(update); }, { passive: true });
    window.addEventListener("resize", update);
    document.addEventListener("carousel:update", function () { track.scrollTo({ left: 0 }); update(); });
    update();
  });

  /* scroll a horizontally scrolling strip so that one of its items is centred (works in both directions) */
  function centreIn(strip, item) {
    if (!strip || strip.scrollWidth <= strip.clientWidth + 1) return;
    var a = item.getBoundingClientRect(), b = strip.getBoundingClientRect();
    strip.scrollBy({ left: (a.left + a.width / 2) - (b.left + b.width / 2), behavior: reduced ? "auto" : "smooth" });
  }

  /* ------------------------------------------------------------ business area tabs */
  var tabsEl = $("[data-tabs]");
  var tabBtns = tabsEl ? $$("[data-tab]", tabsEl) : [];
  var panels = $$("[data-panel]"), panelBox = $(".biz__panels"), areaIdx = 0;
  function showArea(id, focus) {
    var idx = 0;
    tabBtns.forEach(function (b, k) {
      var on = b.dataset.tab === id;
      if (on) idx = k;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-selected", String(on));
      b.tabIndex = on ? 0 : -1;
      if (on && focus) b.focus();
    });
    tabBtns.forEach(function (b, k) { b.classList.toggle("is-done", k < idx); });
    if (tabsEl) tabsEl.style.setProperty("--active", idx);
    if (panelBox) panelBox.style.setProperty("--dir", (idx >= areaIdx ? 1 : -1) * (rtl ? -1 : 1));
    areaIdx = idx;
    panels.forEach(function (p) { p.classList.toggle("is-active", p.dataset.panel === id); });
    var active = tabBtns[idx];
    if (active) centreIn(tabsEl, active);
  }
  tabBtns.forEach(function (b, k) {
    b.addEventListener("click", function () { showArea(b.dataset.tab); });
    b.addEventListener("keydown", function (e) {
      var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (rtl) d = -d;
      if (!d) return;
      e.preventDefault();
      var nk = (k + d + tabBtns.length) % tabBtns.length;
      showArea(tabBtns[nk].dataset.tab, true);
    });
  });

  /* ------------------------------------------------------------ reveal */
  if ("IntersectionObserver" in window && !reduced) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.01 });
    $$(".figs__list, .facts, .atlas__kpis, .feature__facts, .ftr__grid").forEach(function (el) { el.classList.add("flip"); });
    $$(".reveal, .flip").forEach(function (el) { io.observe(el); });
  } else {
    $$(".reveal").forEach(function (el) { el.classList.add("is-in"); });
  }
  /* ------------------------------------------------------------ visual effects */
  if ("IntersectionObserver" in window && !reduced) {
    /* headlines: the words rise one after another from behind their line */
    var split = function (h) {
      var n = 0;
      (function walk(node) {
        Array.prototype.slice.call(node.childNodes).forEach(function (c) {
          if (c.nodeType === 1) { if (c.tagName !== "BR") walk(c); return; }
          if (c.nodeType !== 3 || !c.nodeValue.trim()) return;
          var frag = document.createDocumentFragment();
          c.nodeValue.split(/([ \t\n\r]+)/).forEach(function (part) {
            if (!part) return;
            if (!part.trim()) { frag.appendChild(document.createTextNode(part)); return; }
            var w = document.createElement("span"), i = document.createElement("span");
            w.className = "w"; i.textContent = part; i.style.setProperty("--wi", n++);
            w.appendChild(i); frag.appendChild(w);
          });
          node.replaceChild(frag, c);
        });
      })(h);
      h.classList.add("split");
    };
    $$("h2.reveal").forEach(split);
    /* photographs are uncovered from the bottom and settle; line icons draw themselves */
    var vio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target;
        vio.unobserve(el);
        el.classList.add("is-in");
        setTimeout(function () { el.classList.add("is-done"); }, 1900);
      });
    }, { rootMargin: "0px 0px -6% 0px", threshold: 0.01 });
    $$(".duo__img, .gal__img, .bpanel__img, .ccard__media, .prow__img, .feature__img").forEach(function (el) {
      if (el.closest(".drawer, .mega, .menu")) return;
      el.classList.add("unveil"); vio.observe(el);
    });
    $$(".ibox, .ticks li, .btabs").forEach(function (el) {
      $$(".ico", el).forEach(function (ic, i) { ic.style.setProperty("--di", i); });
      el.classList.add("draw"); vio.observe(el);
    });
  }
  /* reading progress: a copper line along the bottom of the header */
  var pgBar = null;
  if (hdr) { pgBar = document.createElement("span"); pgBar.className = "hdr__pg"; pgBar.setAttribute("aria-hidden", "true"); hdr.appendChild(pgBar); }
  function progress() {
    if (!pgBar) return;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    pgBar.style.transform = "scaleX(" + (max > 0 ? clamp(window.scrollY / max, 0, 1) : 0).toFixed(4) + ")";
  }

  $$(".figs__list, .facts, .atlas__kpis, .feature__facts, .ftr__grid, .vchain, .mega__biz, .mega__cos, .gal__grid").forEach(function (list) {
    Array.prototype.forEach.call(list.children, function (c, i) { c.style.setProperty("--i", i); });
  });

  /* ------------------------------------------------------------ counters */
  function count(el) {
    var end = parseInt(el.dataset.count, 10), t0 = null;
    (function step(t) {
      if (!t0) t0 = t;
      var p = Math.min((t - t0) / 1500, 1);
      el.textContent = num(Math.round(end * (1 - Math.pow(1 - p, 4))));
      if (p < 1) requestAnimationFrame(step);
    })(performance.now());
  }
  if (!reduced && "IntersectionObserver" in window) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { count(en.target); cio.unobserve(en.target); } });
    }, { threshold: 0.5 });
    $$("[data-count]").forEach(function (el) { el.textContent = num(0); cio.observe(el); });
  }

  /* ------------------------------------------------------------ scroll */
  var ticking = false;
  var heads = reduced ? [] : $$(".hero, .chero"), feats = reduced ? [] : $$(".feature");
  function headDepth() {
    heads.forEach(function (h) {
      var p = clamp(window.scrollY / (h.offsetHeight || 1), 0, 1);
      if (p !== h._sp) { h._sp = p; h.style.setProperty("--sp", p.toFixed(3)); }
    });
    /* -1 when the block enters at the bottom of the screen, 0 in the middle, 1 when it leaves at the top */
    var H = window.innerHeight;
    feats.forEach(function (f) {
      var r = f.getBoundingClientRect();
      if (r.bottom < 0 || r.top > H) return;
      var p = clamp((H / 2 - (r.top + r.height / 2)) / ((H + r.height) / 2), -1, 1);
      f.style.setProperty("--fp", p.toFixed(3));
    });
  }
  window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(function () { updateHeader(); headDepth(); progress(); ticking = false; }); } }, { passive: true });
  window.addEventListener("resize", progress);
  updateHeader(); headDepth(); progress();

  /* anchors: offset for the fixed header, and #biz-* opens the matching business area */
  function scrollToEl(el, smooth) {
    quietUntil = Date.now() + 1400;
    var offset = (hdr ? hdr.querySelector(".hdr__in").offsetHeight : 72) + ($("[data-subnav]") ? 56 : 0) + 16;
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - offset, behavior: smooth && !reduced ? "smooth" : "auto" });
  }
  function goArea(id, smooth) {
    var area = id.slice(4), sec = document.getElementById("businesses");
    if (!sec || !tabBtns.some(function (b) { return b.dataset.tab === area; })) return false;
    showArea(area);
    scrollToEl(sec, smooth);
    return true;
  }
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href*="#"]');
    if (!a || a.origin !== location.origin || a.pathname !== location.pathname) return;
    var id = decodeURIComponent(a.hash.slice(1));
    if (!id) return;
    if (id.indexOf("biz-") === 0) { if (goArea(id, true)) { e.preventDefault(); history.replaceState(null, "", "#" + id); } return; }
    var target = document.getElementById(id);
    if (target) { e.preventDefault(); scrollToEl(target, true); history.replaceState(null, "", "#" + id); }
  });
  if (location.hash.indexOf("#biz-") === 0) {
    showArea(location.hash.slice(5));
    window.addEventListener("load", function () { setTimeout(function () { goArea(location.hash.slice(1), false); }, 60); });
  }

  /* ------------------------------------------------------------ current nav item */
  function spy(links, offsetRatio) {
    if (!links.length || !("IntersectionObserver" in window)) return;
    var map = {};
    links.forEach(function (a) { var id = a.dataset.spy || (a.hash || "").slice(1); if (id) (map[id] = map[id] || []).push(a); });
    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          links.forEach(function (a) { a.classList.remove("is-current"); });
          (map[en.target.id] || []).forEach(function (a) {
            a.classList.add("is-current");
            if (a.closest(".subnav__links")) centreIn(a.parentElement, a);
          });
        }
      });
    }, { rootMargin: "-" + offsetRatio + "% 0px -" + (100 - offsetRatio - 5) + "% 0px" });
    $$("main > section[id], main > section[aria-label]").forEach(function (el) { obs.observe(el); });
  }
  var bizBtn = $('.hdr__nav [aria-controls="mega-biz"]'), cosBtn = $('.hdr__nav [aria-controls="mega-cos"]');
  if ($("#businesses") && bizBtn) bizBtn.dataset.spy = "businesses";
  if ($("#companies") && cosBtn) cosBtn.dataset.spy = "companies";
  else if (cosBtn && /\/companies\//.test(location.pathname)) cosBtn.classList.add("is-current");
  spy($$('.hdr__nav a.nav__link[href^="#"], .hdr__nav [data-spy], .menu__big a[href^="#"]'), 40);
  spy($$(".subnav__links a"), 30);

  /* ------------------------------------------------------------ project atlas */
  var atlas = $("[data-atlas]");
  if (atlas) {
    var sites = JSON.parse($("#site-data").textContent);
    var marks = $$(".site", atlas);
    var rowsEl = $$("[data-prows] .prow");
    var chipsEl = $$("#projects .chip");
    var tip = $("[data-maptip]", atlas);
    var kicker = $("[data-panel-kicker]"), title = $("[data-panel-title]"), coordEl = $("[data-panel-coord]");
    var resetBtn = $("[data-reset]"), emptyEl = $("[data-empty]");
    var st = { area: "all", site: null };
    var apply = function () {
      var n = 0, rowsBox = rowsEl.length ? rowsEl[0].parentElement : null;
      if (rowsBox) { rowsBox.scrollTop = 0; rowsBox.scrollLeft = 0; }
      rowsEl.forEach(function (r) {
        var ok = (st.area === "all" || r.dataset.area === st.area) && (!st.site || r.dataset.site === st.site);
        r.hidden = !ok; r.classList.remove("is-swap");
        if (ok) r.style.setProperty("--k", n++);
      });
      if (!reduced) { void atlas.offsetWidth; rowsEl.forEach(function (r) { if (!r.hidden && r.style.getPropertyValue("--k") < 8) r.classList.add("is-swap"); }); }
      marks.forEach(function (m) {
        var hasArea = st.area === "all" || (" " + m.dataset.areas + " ").indexOf(" " + st.area + " ") > -1;
        m.classList.toggle("is-dim", !hasArea);
        m.classList.toggle("is-sel", m.dataset.site === st.site);
      });
      $$(".map__prov path", atlas).forEach(function (p) {
        p.classList.toggle("is-sel", !!st.site && p.dataset.prov === sites[st.site].province);
      });
      chipsEl.forEach(function (c) { c.classList.toggle("is-active", c.dataset.area === st.area); });
      if (st.site) {
        var s = sites[st.site];
        kicker.textContent = fmt(I.province, { p: s.province });
        title.textContent = s.name;
        coordEl.textContent = s.coord + " · " + projects(n);
      } else {
        kicker.textContent = st.area === "all" ? I.all_sites : chipsEl.filter(function (c) { return c.dataset.area === st.area; })[0].textContent;
        title.textContent = st.area === "all" ? I.all_projects : I.filtered;
        coordEl.textContent = fmt(I.across, { n: projects(n) });
      }
      resetBtn.hidden = !st.site && st.area === "all";
      emptyEl.hidden = n > 0;
      zoomTo(st.site);
    };
    /* the view moves towards the selected site */
    var mapSvg = $(".map", atlas), vb0 = mapSvg.getAttribute("viewBox").split(" ").map(Number), vbNow = vb0.slice(), zraf = 0;
    function zoomTo(site) {
      var target = vb0.slice();
      if (site) {
        var mk = marks.filter(function (m) { return m.dataset.site === site; })[0];
        var xy = (mk.getAttribute("transform").match(/[-\d.]+/g) || [0, 0]).map(Number), z = 1.8;
        var w = vb0[2] / z, h = vb0[3] / z;
        target = [clamp(xy[0] - w / 2, vb0[0], vb0[0] + vb0[2] - w), clamp(xy[1] - h / 2, vb0[1], vb0[1] + vb0[3] - h), w, h];
      }
      if (target.join() === vbNow.join()) return;
      var from = vbNow.slice(), t0 = null;
      cancelAnimationFrame(zraf);
      (function step(t) {
        if (!t0) t0 = t;
        var p = reduced ? 1 : Math.min((t - t0) / 1100, 1), e = p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
        vbNow = from.map(function (v, i) { return v + (target[i] - v) * e; });
        mapSvg.setAttribute("viewBox", vbNow.map(function (v) { return v.toFixed(1); }).join(" "));
        mapSvg.style.setProperty("--z", (vb0[2] / vbNow[2]).toFixed(3));
        if (p < 1) zraf = requestAnimationFrame(step); else vbNow = target.slice();
      })(performance.now());
    }
    chipsEl.forEach(function (c) { c.addEventListener("click", function () { st.area = c.dataset.area; apply(); centreIn(c.parentElement, c); }); });
    marks.forEach(function (m) {
      var pick = function () { st.site = st.site === m.dataset.site ? null : m.dataset.site; apply(); };
      m.addEventListener("click", pick);
      m.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(); } });
      m.addEventListener("mouseenter", function () {
        var s = sites[m.dataset.site], r = m.getBoundingClientRect(), a = atlas.getBoundingClientRect();
        var count = rowsEl.filter(function (row) { return row.dataset.site === m.dataset.site; }).length;
        tip.innerHTML = "";
        var b = document.createElement("b"); b.textContent = s.name; tip.appendChild(b);
        tip.appendChild(document.createTextNode(s.province + " · " + projects(count)));
        tip.style.left = (r.left + r.width / 2 - a.left) + "px";
        tip.style.top = (r.top - a.top) + "px";
        tip.hidden = false;
      });
      m.addEventListener("mouseleave", function () { tip.hidden = true; });
    });
    rowsEl.forEach(function (r) {
      r.addEventListener("mouseenter", function () { marks.forEach(function (m) { if (m.dataset.site === r.dataset.site) m.classList.add("is-sel"); }); });
      r.addEventListener("mouseleave", function () { marks.forEach(function (m) { m.classList.toggle("is-sel", m.dataset.site === st.site); }); });
    });
    resetBtn.addEventListener("click", function () { st.area = "all"; st.site = null; apply(); });
  }
  $$(".coproj__map .map").forEach(function (m) { m.classList.add("map--static"); });

  /* ------------------------------------------------------------ products */
  $$("[data-family]").forEach(function (tab) {
    if (!tab.classList.contains("tab")) return;
    tab.addEventListener("click", function () {
      var f = tab.dataset.family;
      $$(".tab").forEach(function (t) { t.classList.toggle("is-active", t === tab); });
      centreIn(tab.parentElement, tab);
      var k = 0;
      $$(".pcard").forEach(function (c) {
        c.hidden = f !== "all" && c.dataset.family !== f;
        c.classList.remove("is-swap");
        if (!c.hidden) { c.classList.add("is-in"); c.style.setProperty("--k", k++); }
      });
      if (!reduced) { void document.body.offsetWidth; $$(".pcard:not([hidden])").forEach(function (c) { c.classList.add("is-swap"); }); }
      document.dispatchEvent(new CustomEvent("carousel:update"));
    });
  });
  var drawer = $("#drawer"), pdataEl = $("#product-data");
  if (drawer && pdataEl && typeof drawer.showModal === "function") {
    var pdata = JSON.parse(pdataEl.textContent), opener = null;
    var set = function (k, fn) { fn($('[data-dr="' + k + '"]', drawer)); };
    var close = function () {
      if (!drawer.open) return;
      drawer.classList.add("is-closing");
      setTimeout(function () { drawer.classList.remove("is-closing"); drawer.close(); }, reduced ? 0 : 420);
    };
    $$("[data-product]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var p = pdata[btn.dataset.product]; if (!p) return;
        opener = btn;
        set("img", function (el) { el.src = p.img; el.alt = p.name; });
        set("name", function (el) { el.textContent = p.name; });
        set("family", function (el) { el.textContent = p.family; });
        set("text", function (el) { el.textContent = p.text; });
        set("form", function (el) { el.textContent = p.form; });
        set("company", function (el) { el.textContent = p.company; el.href = p.href; });
        set("uses", function (el) {
          el.innerHTML = "";
          p.uses.forEach(function (u) { var li = document.createElement("li"); li.textContent = u; el.appendChild(li); });
        });
        set("specs", function (el) {
          el.innerHTML = "";
          (p.specs || []).forEach(function (sp) {
            var row = document.createElement("div"), dt = document.createElement("dt"), dd = document.createElement("dd");
            dt.textContent = sp[0]; dd.textContent = sp[1];
            row.appendChild(dt); row.appendChild(dd); el.appendChild(row);
          });
          el.hidden = !(p.specs || []).length;
        });
        set("quote", function (el) { el.dataset.product = p.name; el.dataset.company = p.slug; el.dataset.topic = "products"; });
        drawer.showModal();
        document.body.classList.add("is-locked");
      });
    });
    $("[data-close]", drawer).addEventListener("click", close);
    drawer.addEventListener("click", function (e) { if (e.target === drawer) close(); });
    drawer.addEventListener("cancel", function (e) { e.preventDefault(); close(); });
    drawer.addEventListener("close", function () { document.body.classList.remove("is-locked"); if (opener) opener.focus(); });
    $('[data-dr="quote"]', drawer).addEventListener("click", function () { drawer.close(); });
  }

  /* ------------------------------------------------------------ contact */
  var form = $("[data-contact]");
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("[data-topic]");
    if (!a) return;
    store.set("mabna-prefill", JSON.stringify({ topic: a.dataset.topic, company: a.dataset.company || "", product: a.dataset.product || "" }), true);
    if (form) setTimeout(applyPrefill, 0);
  });
  function applyPrefill() {
    var raw = store.get("mabna-prefill", true);
    if (!raw || !form) return;
    store.del("mabna-prefill", true);
    var d; try { d = JSON.parse(raw); } catch (e) { return; }
    $$('input[name="topic"]', form).forEach(function (r) { r.checked = r.value === d.topic; });
    if (!$('input[name="topic"]:checked', form)) $('input[name="topic"]', form).checked = true;
    if (d.company) {
      var sel = form.elements.company;
      Array.prototype.forEach.call(sel.options, function (o) { if (o.value === d.company) sel.value = o.value; });
    }
    if (d.product && !form.elements.message.value) {
      form.elements.message.value = fmt(I.quote, { p: d.product });
    }
  }
  if (form) {
    applyPrefill();
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var ok = true;
      ["name", "email", "message"].forEach(function (n) {
        var el = form.elements[n], valid = el.checkValidity() && el.value.trim() !== "";
        el.closest(".field").classList.toggle("is-invalid", !valid);
        if (!valid && ok) { el.focus(); ok = false; }
      });
      var note = $("[data-form-note]", form);
      if (!ok) { note.classList.remove("is-ok"); note.textContent = I.form_err; return; }
      var f = form.elements;
      var topic = $('input[name="topic"]:checked', form).parentElement.textContent.trim();
      var to = f.company.options[f.company.selectedIndex].text;
      var body = f.message.value + "\n\n--\n" + f.name.value + (f.org.value ? I.sep + f.org.value : "") + "\n" + f.email.value + "\n" + fmt(I.addressed, { to: to });
      window.location.href = "mailto:" + form.dataset.email + "?subject=" + encodeURIComponent(fmt(I.subject, { t: topic, to: to })) + "&body=" + encodeURIComponent(body);
      note.classList.add("is-ok");
      note.textContent = I.form_ok;
    });
    $$(".field input, .field textarea", form).forEach(function (el) {
      el.addEventListener("input", function () { el.closest(".field").classList.remove("is-invalid"); });
    });
  }

  $$("[data-year]").forEach(function (el) {
    var y = String(new Date().getFullYear());
    if (I.lang === "fa") { try { y = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { year: "numeric" }).format(new Date()).replace(/[^\d۰-۹]/g, ""); } catch (e) { y = el.textContent; } }
    el.textContent = y;
  });

  /* ------------------------------------------------------------ 3D depth
     Cards tilt under the mouse with a soft glare and a shadow that moves against the light, and give
     slightly under the finger on touch screens. Headers, the featured project, the map and the 404
     page follow the mouse at several depths. Nothing here runs when reduced motion is requested. */
  if (!reduced) {
    var TILT = ".pillars, .ccard, .pcard__btn, .contact__cards a, .duo__img, .bpanel__img, .about__word, .glance, .nextco a, .gal__item, .drawer__img";
    var NOGLARE = ".pillars, .gal__item, .drawer__img, .nextco a, .bpanel__img";
    var tilt = function (el) {
      var raf = 0, pressT = 0;
      var prep = function () {
        if (el.classList.contains("reveal")) {
          if (!el.classList.contains("is-in")) return false;
          el.classList.remove("reveal", "is-in");
        }
        if (!el.classList.contains("tilt")) {
          el.classList.add("tilt");
          if (!el.matches(NOGLARE)) {
            var g = document.createElement("span");
            g.className = "tilt__glare"; g.setAttribute("aria-hidden", "true");
            el.appendChild(g);
          }
        }
        return true;
      };
      var amp = function () { var w = el.offsetWidth; return w > 900 ? 2 : w > 560 ? 3.5 : w > 360 ? 6 : 8; };
      var aim = function (e, m) {
        var r = el.getBoundingClientRect();
        var x = clamp((e.clientX - r.left) / r.width, 0, 1), y = clamp((e.clientY - r.top) / r.height, 0, 1);
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(function () {
          el.style.setProperty("--rx", ((0.5 - y) * m).toFixed(2) + "deg");
          el.style.setProperty("--ry", ((x - 0.5) * m).toFixed(2) + "deg");
          el.style.setProperty("--px", (x - 0.5).toFixed(3));
          el.style.setProperty("--py", (y - 0.5).toFixed(3));
          el.style.setProperty("--gx", (x * 100).toFixed(1) + "%");
          el.style.setProperty("--gy", (y * 100).toFixed(1) + "%");
        });
      };
      var release = function () {
        clearTimeout(pressT); cancelAnimationFrame(raf);
        el.classList.remove("is-tilting", "is-pressed");
        ["--rx", "--ry", "--px", "--py"].forEach(function (k) { el.style.removeProperty(k); });
      };
      el.addEventListener("pointermove", function (e) {
        if (e.pointerType !== "mouse" || !prep()) return;
        el.classList.add("is-tilting");
        aim(e, amp());
      });
      el.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") release(); });
      /* touch: the card gives a little under the finger, unless the finger starts a scroll */
      el.addEventListener("pointerdown", function (e) {
        if (e.pointerType === "mouse" || !prep()) return;
        var ev = { clientX: e.clientX, clientY: e.clientY };
        clearTimeout(pressT);
        pressT = setTimeout(function () { el.classList.add("is-pressed"); aim(ev, amp() * 1.4); }, 40);
      });
      el.addEventListener("pointerup", function (e) { if (e.pointerType !== "mouse") setTimeout(release, 140); });
      el.addEventListener("pointercancel", release);
    };
    /* touch screens: the depth follows the finger. Blocks stand up as they rise from the bottom of the
       screen, hinged on the line where they cross it, are straight for most of the screen and fold away
       under the header; photographs move inside their frames like views through a window; the project
       map and the featured project tilt as they pass. */
    if (window.matchMedia("(hover: none)").matches) {
      var DEPTH = ".pillars, .glance, .gal__item, .bpanel__img, .feature__card, .duo__img, .contact__cards li, .nextco a, .pcard, .ccard, .about__word, .sechead, .about__head, .form";
      var deep = $$(DEPTH).filter(function (el) { return !el.closest("[data-track], .drawer, .mega, .menu"); });
      var tables = $$(".atlas__map, .coproj__map, .feature");
      var pars = $$(".gal__img, .duo__img, .bpanel__img, .ccard__media, .nextco a, .prow__img").filter(function (el) { return !el.closest(".drawer, .mega, .menu"); });
      var clipOK = !!(window.CSS && CSS.supports && CSS.supports("overflow-x", "clip"));
      deep.forEach(function (el) { el.classList.remove("reveal", "is-in"); el.classList.add("depth"); });
      pars.forEach(function (el) { el.classList.add("par"); });
      /* k: 1 entering at the bottom, 0 straight, below 0 leaving under the header; o: the hinge, in px from the top of the block */
      var setK = function (el, k, o) {
        k = Math.round(k * 1000) / 1000; o = Math.round(o);
        if (el.__dk === k && (k === 0 || el.__do === o)) return;
        el.__dk = k; el.__do = o;
        el.style.setProperty("--dk", String(k));
        el.style.setProperty("--da", String(Math.abs(k)));
        el.style.setProperty("--do", o + "px");
      };
      var dRaf = 0;
      var depth = function () {
        dRaf = 0;
        var H = window.innerHeight, rest = Math.max(0, document.documentElement.scrollHeight - window.scrollY - H);
        var top = hdr ? Math.max(0, hdr.getBoundingClientRect().bottom) : 0;
        var rs = deep.map(function (el) { return el.getBoundingClientRect(); }), ts = tables.map(function (el) { return el.getBoundingClientRect(); });
        var ps = pars.map(function (el) { return el.getBoundingClientRect(); });
        deep.forEach(function (el, i) {
          var r = rs[i];
          if (!r.height) return;
          if (r.top > H) { setK(el, 1, 0); return; }
          if (r.bottom < 0) return;
          /* straight from two thirds of the screen, or by the end of the page for the last blocks */
          var lim = Math.max(H * .66, r.top - rest);
          /* older browsers that cannot clip the page sideways hinge on the far edge, so nothing comes forward */
          if (r.top > lim) setK(el, clamp((r.top - lim) / Math.max(H - lim, 1), 0, 1), clipOK ? clamp(H - r.top, 0, r.height) : r.height);
          else if (r.bottom < top + H * .22) setK(el, -clamp(1 - (r.bottom - top) / (H * .22), 0, 1) * .7, clipOK ? clamp(top - r.top, 0, r.height) : 0);
          else setK(el, 0, 0);
        });
        pars.forEach(function (el, i) {
          var r = ps[i];
          if (!r.height || r.bottom < -40 || r.top > H + 40) return;
          var p = Math.round(clamp((r.top + r.height / 2 - H / 2) / (H / 2 + r.height / 2), -1, 1) * 1000) / 1000;
          if (el.__dp !== p) { el.__dp = p; el.style.setProperty("--dp", String(p)); }
        });
        tables.forEach(function (el, i) {
          var r = ts[i];
          if (!r.height || r.bottom < 0 || r.top > H) return;
          el.style.setProperty("--hy", clamp((r.top + r.height / 2 - H / 2) / H, -.5, .5).toFixed(3));
        });
      };
      var kick = function () { if (!dRaf) dRaf = requestAnimationFrame(depth); };
      document.addEventListener("scroll", kick, { passive: true, capture: true });
      window.addEventListener("resize", kick);
      window.addEventListener("load", kick);
      document.addEventListener("click", function () { setTimeout(kick, 60); }, true);
      depth();
    }
    $$(TILT).forEach(function (el) { if (!el.classList.contains("depth")) tilt(el); });

    /* scenes: layers inside move at different depths with the mouse */
    var scene = function (el) {
      var raf = 0;
      el.addEventListener("pointermove", function (e) {
        if (e.pointerType !== "mouse") return;
        var r = el.getBoundingClientRect();
        var x = clamp((e.clientX - r.left) / r.width - .5, -.5, .5), y = clamp((e.clientY - r.top) / r.height - .5, -.5, .5);
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(function () { el.style.setProperty("--hx", x.toFixed(3)); el.style.setProperty("--hy", y.toFixed(3)); });
      });
      el.addEventListener("pointerleave", function () { cancelAnimationFrame(raf); el.style.setProperty("--hx", "0"); el.style.setProperty("--hy", "0"); });
    };
    if (hover) $$(".hero, .chero, .feature, .nf, .atlas__map, .coproj__map").forEach(scene);

    /* products turn slowly on their stand, only while they are on screen */
    if ("IntersectionObserver" in window) {
      var live = new IntersectionObserver(function (en) { en.forEach(function (x) { x.target.classList.toggle("is-live", x.isIntersecting); }); });
      $$(".pcard__img").forEach(function (el) { live.observe(el); });
    }

    /* phones and tablets that give the orientation freely (Android): the headers follow the device as it
       tilts, and slowly settle back to the way it is held. iPhone asks for a permission first: not used. */
    if (!hover && window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission !== "function") {
      var gHeads = $$(".hero, .chero"), gRaf = 0, gBase = null;
      window.addEventListener("deviceorientation", function (e) {
        if (e.beta == null || e.gamma == null) return;
        if (!gBase) gBase = { b: e.beta, g: e.gamma };
        gBase.b += (e.beta - gBase.b) * .02; gBase.g += (e.gamma - gBase.g) * .02;
        var x = clamp((e.gamma - gBase.g) / 24, -.5, .5), y = clamp((e.beta - gBase.b) / 24, -.5, .5);
        cancelAnimationFrame(gRaf);
        gRaf = requestAnimationFrame(function () {
          gHeads.forEach(function (h) { h.style.setProperty("--hx", x.toFixed(3)); h.style.setProperty("--hy", y.toFixed(3)); });
        });
      });
    }
  }

  /* ------------------------------------------------------------ rails that scroll sideways fade at the edge where more items wait */
  $$(".btabs, .tabs, .atlas__filters, .subnav__links, [data-prows]").forEach(function (el) {
    var raf = 0;
    var upd = function () {
      raf = 0;
      var max = el.scrollWidth - el.clientWidth, x = Math.abs(el.scrollLeft), more = max > 4;
      el.classList.toggle("fade-s", more && x > 4);
      el.classList.toggle("fade-e", more && x < max - 4);
    };
    var kick = function () { if (!raf) raf = requestAnimationFrame(upd); };
    el.addEventListener("scroll", kick, { passive: true });
    window.addEventListener("resize", kick);
    window.addEventListener("load", kick);
    if ("MutationObserver" in window) new MutationObserver(kick).observe(el, { subtree: true, attributes: true, attributeFilter: ["hidden"] });
    upd();
  });

  /* ------------------------------------------------------------ language switch keeps the current section */
  $$("[data-lang-switch]").forEach(function (a) {
    a.addEventListener("click", function () { if (location.hash && location.hash.length < 40) a.href = a.href.split("#")[0] + location.hash; });
  });
})();
