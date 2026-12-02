/* MABNA Holding — interactions (no dependencies) */
(function () {
  "use strict";
  var doc = document.documentElement;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var mqReduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  var reduced = mqReduced.matches;
  var hover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var store = {
    get: function (k, s) { try { return (s ? sessionStorage : localStorage).getItem(k); } catch (e) { return null; } },
    set: function (k, v, s) { try { (s ? sessionStorage : localStorage).setItem(k, v); } catch (e) { /* unavailable */ } },
    del: function (k, s) { try { (s ? sessionStorage : localStorage).removeItem(k); } catch (e) { /* unavailable */ } }
  };

  /* ------------------------------------------------------------ theme */
  var darkMq = window.matchMedia("(prefers-color-scheme: dark)");
  function isDark() { var t = doc.dataset.theme; return t === "dark" || (t === "auto" && darkMq.matches); }
  function setTheme(t) {
    doc.dataset.theme = t;
    store.set("mabna-theme", t);
    syncTheme();
  }
  function syncTheme() {
    $$("[data-set-theme]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.setTheme === doc.dataset.theme)); });
    $$("[data-theme-toggle]").forEach(function (b) { b.setAttribute("aria-pressed", String(isDark())); });
  }
  $$("[data-set-theme]").forEach(function (b) { b.addEventListener("click", function () { setTheme(b.dataset.setTheme); }); });
  $$("[data-theme-toggle]").forEach(function (b) { b.addEventListener("click", function () { setTheme(isDark() ? "light" : "dark"); }); });
  syncTheme();

  /* ------------------------------------------------------------ header */
  var hdr = $("[data-header]");
  var lastY = window.scrollY;
  var nights = $$(".night, .bleed, .marquee, .ftr");
  function updateHeader() {
    var y = window.scrollY;
    if (!hdr) return;
    var h = hdr.offsetHeight;
    var onDark = nights.some(function (s) { var r = s.getBoundingClientRect(); return r.top <= h / 2 && r.bottom >= h / 2; });
    hdr.classList.toggle("is-dark", onDark);
    hdr.classList.toggle("is-solid", y > 30);
    var menuOpen = document.body.classList.contains("is-locked");
    var hide = !menuOpen && y > 500 && y > lastY + 2;
    var show = y < lastY - 2 || y < 500 || menuOpen;
    if (hide) hdr.classList.add("is-hidden");
    else if (show) hdr.classList.remove("is-hidden");
    document.body.classList.toggle("hdr-shown", !hdr.classList.contains("is-hidden"));
    lastY = y;
  }

  /* ------------------------------------------------------------ menu */
  var burger = $(".burger"), menu = $("#menu");
  function setMenu(open) {
    if (!menu) return;
    if (open) { menu.hidden = false; requestAnimationFrame(function () { menu.classList.add("is-open"); }); }
    else {
      menu.classList.remove("is-open");
      setTimeout(function () { if (!menu.classList.contains("is-open")) menu.hidden = true; }, 800);
    }
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    document.body.classList.toggle("is-locked", open);
    updateHeader();
  }
  if (burger && menu) {
    burger.addEventListener("click", function () { setMenu(burger.getAttribute("aria-expanded") !== "true"); });
    $$("a", menu).forEach(function (a) { a.addEventListener("click", function () { setMenu(false); }); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && menu.classList.contains("is-open")) { setMenu(false); burger.focus(); } });
  }

  /* ------------------------------------------------------------ topographic canvas */
  var perm = new Uint8Array(512);
  (function () {
    var p = [], i, j, t, seed = 7;
    for (i = 0; i < 256; i++) p[i] = i;
    for (i = 255; i > 0; i--) { seed = (seed * 16807) % 2147483647; j = seed % (i + 1); t = p[i]; p[i] = p[j]; p[j] = t; }
    for (i = 0; i < 512; i++) perm[i] = p[i & 255];
  })();
  function fade(t) { return t * t * t * (t * (t * 6 - 15) + 10); }
  function lerp(a, b, t) { return a + t * (b - a); }
  function grad(h, x, y, z) {
    var u = (h & 15) < 8 ? x : y, v = (h & 15) < 4 ? y : ((h & 15) === 12 || (h & 15) === 14 ? x : z);
    return ((h & 1) ? -u : u) + ((h & 2) ? -v : v);
  }
  function noise(x, y, z) {
    var X = Math.floor(x) & 255, Y = Math.floor(y) & 255, Z = Math.floor(z) & 255;
    x -= Math.floor(x); y -= Math.floor(y); z -= Math.floor(z);
    var u = fade(x), v = fade(y), w = fade(z);
    var A = perm[X] + Y, AA = perm[A] + Z, AB = perm[A + 1] + Z, B = perm[X + 1] + Y, BA = perm[B] + Z, BB = perm[B + 1] + Z;
    return lerp(lerp(lerp(grad(perm[AA], x, y, z), grad(perm[BA], x - 1, y, z), u),
      lerp(grad(perm[AB], x, y - 1, z), grad(perm[BB], x - 1, y - 1, z), u), v),
      lerp(lerp(grad(perm[AA + 1], x, y, z - 1), grad(perm[BA + 1], x - 1, y, z - 1), u),
        lerp(grad(perm[AB + 1], x, y - 1, z - 1), grad(perm[BB + 1], x - 1, y - 1, z - 1), u), v), w);
  }

  function Topo(canvas) {
    var ctx = canvas.getContext("2d");
    var soft = canvas.hasAttribute("data-soft");
    var cell = 16, levels = 11, z = Math.random() * 10, w, h, cols, rows, field, dpr;
    var mouse = { x: -1e4, y: -1e4, tx: -1e4, ty: -1e4 };
    var visible = true, last = 0;
    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(w / cell) + 1; rows = Math.ceil(h / cell) + 1;
      field = new Float32Array(cols * rows);
    }
    function draw() {
      var i, j, k, sc = 0.0042;
      for (j = 0; j < rows; j++) for (i = 0; i < cols; i++) {
        var x = i * cell, y = j * cell;
        var v = noise(x * sc, y * sc, z) * 0.9 + noise(x * sc * 2.3, y * sc * 2.3, z * 1.6) * 0.25;
        var dx = x - mouse.x, dy = y - mouse.y;
        v += 0.32 * Math.exp(-(dx * dx + dy * dy) / 26000);
        field[j * cols + i] = v;
      }
      ctx.clearRect(0, 0, w, h);
      ctx.lineWidth = 1;
      for (k = 0; k < levels; k++) {
        var th = -0.55 + k * (1.15 / levels);
        var major = k % 4 === 0;
        ctx.strokeStyle = major ? (soft ? "rgba(224,145,85,.20)" : "rgba(224,145,85,.30)") : (soft ? "rgba(236,233,226,.05)" : "rgba(236,233,226,.075)");
        ctx.beginPath();
        for (j = 0; j < rows - 1; j++) for (i = 0; i < cols - 1; i++) {
          var a = field[j * cols + i], b = field[j * cols + i + 1], c = field[(j + 1) * cols + i + 1], d = field[(j + 1) * cols + i];
          var idx = (a > th ? 8 : 0) | (b > th ? 4 : 0) | (c > th ? 2 : 0) | (d > th ? 1 : 0);
          if (idx === 0 || idx === 15) continue;
          var x0 = i * cell, y0 = j * cell;
          var top = [x0 + cell * (th - a) / (b - a), y0], right = [x0 + cell, y0 + cell * (th - b) / (c - b)];
          var bottom = [x0 + cell * (th - d) / (c - d), y0 + cell], left = [x0, y0 + cell * (th - a) / (d - a)];
          var segs;
          switch (idx) {
            case 1: case 14: segs = [left, bottom]; break;
            case 2: case 13: segs = [bottom, right]; break;
            case 3: case 12: segs = [left, right]; break;
            case 4: case 11: segs = [top, right]; break;
            case 6: case 9: segs = [top, bottom]; break;
            case 7: case 8: segs = [left, top]; break;
            case 5: segs = [left, top, bottom, right]; break;
            case 10: segs = [left, bottom, top, right]; break;
          }
          for (var s = 0; s < segs.length; s += 2) { ctx.moveTo(segs[s][0], segs[s][1]); ctx.lineTo(segs[s + 1][0], segs[s + 1][1]); }
        }
        ctx.stroke();
      }
    }
    function loop(t) {
      if (!visible) return;
      requestAnimationFrame(loop);
      if (t - last < 40) return;
      last = t;
      z += 0.0035;
      mouse.x += (mouse.tx - mouse.x) * 0.08; mouse.y += (mouse.ty - mouse.y) * 0.08;
      draw();
    }
    resize();
    draw();
    if (reduced) { window.addEventListener("resize", function () { resize(); draw(); }); return; }
    var host = canvas.parentElement;
    if (hover) {
      host.addEventListener("pointermove", function (e) { var r = canvas.getBoundingClientRect(); mouse.tx = e.clientX - r.left; mouse.ty = e.clientY - r.top; });
      host.addEventListener("pointerleave", function () { mouse.tx = -1e4; mouse.ty = -1e4; });
    }
    window.addEventListener("resize", resize);
    new IntersectionObserver(function (en) {
      var was = visible; visible = en[0].isIntersecting;
      if (visible && !was) requestAnimationFrame(loop);
    }).observe(canvas);
    requestAnimationFrame(loop);
  }
  if ("IntersectionObserver" in window) $$("[data-topo]").forEach(function (c) { new Topo(c); });

  /* ------------------------------------------------------------ hero reel */
  var reel = $("[data-reel]");
  if (reel) {
    var items = $$("[data-reel-item]", reel), cur = 2, timer;
    var activate = function (i) { cur = i; items.forEach(function (el, k) { el.classList.toggle("is-active", k === i); }); };
    var auto = function () { clearInterval(timer); if (!reduced) timer = setInterval(function () { activate((cur + 1) % items.length); }, 4200); };
    items.forEach(function (el, i) {
      el.addEventListener("mouseenter", function () { activate(i); clearInterval(timer); });
      el.addEventListener("click", function () { activate(i); auto(); });
    });
    reel.addEventListener("mouseleave", auto);
    auto();
  }

  /* ------------------------------------------------------------ reveal */
  if ("IntersectionObserver" in window && !reduced) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); } });
    }, { rootMargin: "0px 0px -10% 0px", threshold: 0.01 });
    $$(".reveal").forEach(function (el) { io.observe(el); });
  } else {
    $$(".reveal").forEach(function (el) { el.classList.add("is-in"); });
  }

  /* ------------------------------------------------------------ counters */
  function count(el) {
    var end = parseInt(el.dataset.count, 10), t0 = null;
    (function step(t) {
      if (!t0) t0 = t;
      var p = Math.min((t - t0) / 1600, 1);
      el.textContent = Math.round(end * (1 - Math.pow(1 - p, 4)));
      if (p < 1) requestAnimationFrame(step);
    })(performance.now());
  }
  if (!reduced && "IntersectionObserver" in window) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { count(en.target); cio.unobserve(en.target); } });
    }, { threshold: 0.5 });
    $$("[data-count]").forEach(function (el) { el.textContent = "0"; cio.observe(el); });
  }

  /* ------------------------------------------------------------ scroll-linked effects */
  var wordBlocks = $$("[data-words]").map(function (el) { return { el: el, words: $$(".w", el) }; });
  if (reduced) doc.classList.add("no-wordfx");
  var parallax = $$("[data-parallax-img]");
  var galItems = $$("[data-speed]");

  var chain = $("[data-hscroll]");
  var track = chain && $("[data-track]", chain);
  var bar = chain && $("[data-bar]", chain);
  var steps = chain ? $$("[data-steps] li", chain) : [];
  var stages = chain ? $$("[data-stage]", chain) : [];
  var pinned = false, maxX = 0;
  function setupChain() {
    if (!chain) return;
    var want = !reduced && window.innerWidth >= 1024 && window.innerHeight >= 620;
    chain.classList.toggle("is-pinned", want);
    pinned = want;
    if (!want) { chain.style.height = ""; track.style.transform = ""; return; }
    maxX = Math.max(0, track.scrollWidth - window.innerWidth);
    chain.style.height = (maxX + window.innerHeight) + "px";
  }
  function chainProgress() {
    var r = chain.getBoundingClientRect();
    return clamp(-r.top / (chain.offsetHeight - window.innerHeight), 0, 1);
  }
  function stageScrollTarget(stage) {
    var top = chain.getBoundingClientRect().top + window.scrollY;
    if (!pinned) return stage.getBoundingClientRect().top + window.scrollY - 100;
    var x = stage.offsetLeft - (window.innerWidth - stage.offsetWidth) / 2;
    return top + clamp(x / maxX, 0, 1) * (chain.offsetHeight - window.innerHeight);
  }

  var ticking = false;
  function onScroll() {
    updateHeader();
    var vh = window.innerHeight;
    wordBlocks.forEach(function (b) {
      if (reduced) return;
      var r = b.el.getBoundingClientRect();
      var p = clamp((vh * 0.85 - r.top) / (r.height + vh * 0.35), 0, 1);
      var n = Math.round(p * b.words.length);
      b.words.forEach(function (w, i) { w.classList.toggle("is-on", i < n); });
    });
    if (!reduced) {
      parallax.forEach(function (el) {
        var r = el.parentElement.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh) return;
        var p = (r.top + r.height / 2 - vh / 2) / vh;
        el.style.transform = "translate3d(0," + (p * -8).toFixed(2) + "%,0)";
      });
      galItems.forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.bottom < -200 || r.top > vh + 200) return;
        el.style.transform = "translate3d(0," + ((r.top - vh / 2) * parseFloat(el.dataset.speed)).toFixed(1) + "px,0)";
      });
    }
    if (pinned) {
      var p = chainProgress();
      track.style.transform = "translate3d(" + (-p * maxX).toFixed(1) + "px,0,0)";
      bar.style.width = (p * 100).toFixed(2) + "%";
      var idx = Math.min(stages.length - 1, Math.round(p * (stages.length - 1)));
      steps.forEach(function (s, i) { s.classList.toggle("is-on", i === idx); });
    } else if (steps.length) {
      var best = 0;
      stages.forEach(function (s, i) { if (s.getBoundingClientRect().top < vh * 0.5) best = i; });
      steps.forEach(function (s, i) { s.classList.toggle("is-on", i === best); });
    }
    ticking = false;
  }
  function requestTick() { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }
  window.addEventListener("scroll", requestTick, { passive: true });
  window.addEventListener("resize", function () { setupChain(); requestTick(); });
  setupChain();
  onScroll();

  // anchor links into the horizontal chain (#biz-xxx)
  function goToStage(id, smooth) {
    var st = document.getElementById(id);
    if (!st || !chain) return false;
    window.scrollTo({ top: stageScrollTarget(st), behavior: smooth && !reduced ? "smooth" : "auto" });
    return true;
  }
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href*="#"]');
    if (!a || a.origin !== location.origin || a.pathname !== location.pathname) return;
    var id = decodeURIComponent(a.hash.slice(1));
    if (!id) return;
    if (id.indexOf("biz-") === 0) { if (goToStage(id, true)) { e.preventDefault(); history.replaceState(null, "", "#" + id); } return; }
    var target = document.getElementById(id);
    if (target) {
      e.preventDefault();
      var offset = $("[data-subnav]") ? 130 : 70;
      window.scrollTo({ top: target.getBoundingClientRect().top + window.scrollY - offset, behavior: reduced ? "auto" : "smooth" });
      history.replaceState(null, "", "#" + id);
    }
  });
  if (location.hash.indexOf("#biz-") === 0) window.addEventListener("load", function () { setTimeout(function () { goToStage(location.hash.slice(1), false); }, 60); });

  /* ------------------------------------------------------------ current nav item */
  function spy(links, offsetRatio) {
    if (!links.length || !("IntersectionObserver" in window)) return;
    var map = {};
    links.forEach(function (a) { var id = a.hash.slice(1); if (id) map[id] = a; });
    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting && map[en.target.id]) {
          links.forEach(function (a) { a.classList.remove("is-current"); });
          map[en.target.id].classList.add("is-current");
        }
      });
    }, { rootMargin: "-" + offsetRatio + "% 0px -" + (100 - offsetRatio - 5) + "% 0px" });
    Object.keys(map).forEach(function (id) { var el = document.getElementById(id); if (el) obs.observe(el); });
  }
  spy($$('.hdr__nav a[href^="#"]'), 40);
  spy($$(".subnav__links a"), 30);

  /* ------------------------------------------------------------ company index preview */
  var prev = $("[data-cpreview]");
  if (prev && hover && !reduced) {
    var pimg = $("img", prev), px = 0, py = 0, tx = 0, ty = 0, raf = null;
    var follow = function () {
      px += (tx - px) * 0.16; py += (ty - py) * 0.16;
      prev.style.transform = "translate(" + px + "px," + py + "px) translate(-50%,-50%) scale(" + (prev.classList.contains("is-on") ? 1 : 0.6) + ")";
      raf = Math.abs(tx - px) + Math.abs(ty - py) > 0.5 ? requestAnimationFrame(follow) : null;
    };
    $$("[data-preview]").forEach(function (row) {
      row.addEventListener("mouseenter", function (e) {
        pimg.src = row.dataset.preview;
        if (!prev.classList.contains("is-on")) { px = tx = e.clientX + 60; py = ty = e.clientY; }
        prev.classList.add("is-on");
        if (!raf) raf = requestAnimationFrame(follow);
      });
      row.addEventListener("mousemove", function (e) { tx = e.clientX + 170; ty = e.clientY; if (!raf) raf = requestAnimationFrame(follow); });
      row.addEventListener("mouseleave", function () { prev.classList.remove("is-on"); if (!raf) raf = requestAnimationFrame(follow); });
    });
  }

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
      var n = 0;
      rowsEl.forEach(function (r) {
        var ok = (st.area === "all" || r.dataset.area === st.area) && (!st.site || r.dataset.site === st.site);
        r.hidden = !ok; if (ok) n++;
      });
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
        kicker.textContent = s.province + " province";
        title.textContent = s.name;
        coordEl.textContent = s.coord + " · " + n + " project" + (n > 1 ? "s" : "");
      } else {
        kicker.textContent = st.area === "all" ? "All sites" : chipsEl.filter(function (c) { return c.dataset.area === st.area; })[0].textContent;
        title.textContent = st.area === "all" ? "All projects" : "Filtered projects";
        coordEl.textContent = n + " project" + (n > 1 ? "s" : "") + " across Iran";
      }
      resetBtn.hidden = !st.site && st.area === "all";
      emptyEl.hidden = n > 0;
    };
    chipsEl.forEach(function (c) { c.addEventListener("click", function () { st.area = c.dataset.area; apply(); }); });
    marks.forEach(function (m) {
      var pick = function () { st.site = st.site === m.dataset.site ? null : m.dataset.site; apply(); };
      m.addEventListener("click", pick);
      m.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(); } });
      m.addEventListener("mouseenter", function () {
        var s = sites[m.dataset.site], r = m.getBoundingClientRect(), a = atlas.getBoundingClientRect();
        var count = rowsEl.filter(function (row) { return row.dataset.site === m.dataset.site; }).length;
        tip.innerHTML = "";
        var b = document.createElement("b"); b.textContent = s.name; tip.appendChild(b);
        tip.appendChild(document.createTextNode(s.province + " · " + count + " project" + (count > 1 ? "s" : "")));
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
      $$(".pcard").forEach(function (c) { c.hidden = f !== "all" && c.dataset.family !== f; if (!c.hidden) c.classList.add("is-in"); });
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
        set("quote", function (el) { el.dataset.product = p.name; el.dataset.company = p.company; el.dataset.topic = "Products & quotations"; });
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
      Array.prototype.forEach.call(sel.options, function (o) { if (o.text === d.company) sel.value = o.value || o.text; });
    }
    if (d.product && !form.elements.message.value) {
      form.elements.message.value = "I would like a quotation for: " + d.product + ".\nQuantity: \nDelivery location: \n";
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
      if (!ok) { note.classList.remove("is-ok"); note.textContent = "Please fill in your name, a valid email and a message."; return; }
      var f = form.elements;
      var topic = $('input[name="topic"]:checked', form).value;
      var to = f.company.value || "MABNA Holding";
      var body = f.message.value + "\n\n--\n" + f.name.value + (f.org.value ? ", " + f.org.value : "") + "\n" + f.email.value + "\nAddressed to: " + to;
      window.location.href = "mailto:" + form.dataset.email + "?subject=" + encodeURIComponent("[" + topic + "] " + to + " — website enquiry") + "&body=" + encodeURIComponent(body);
      note.classList.add("is-ok");
      note.textContent = "Your email app has opened with your message ready to send. Thank you.";
    });
    $$(".field input, .field textarea", form).forEach(function (el) {
      el.addEventListener("input", function () { el.closest(".field").classList.remove("is-invalid"); });
    });
  }

  $$("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();
