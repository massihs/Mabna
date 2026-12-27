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
  function updateHeader() {
    if (!hdr) return;
    hdr.classList.toggle("is-top", window.scrollY < 24);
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
        ctx.strokeStyle = major ? (soft ? "rgba(227,154,98,.22)" : "rgba(227,154,98,.30)") : (soft ? "rgba(255,255,255,.05)" : "rgba(255,255,255,.07)");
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

  /* ------------------------------------------------------------ hero slider */
  var slider = $("[data-slider]");
  if (slider) {
    var slides = $$("[data-slide]", slider), stabs = $$("[data-slide-to]", slider), caps = $$("[data-cap]", slider);
    var cur = 0, timer = null, DUR = 7000, inView = true;
    slider.style.setProperty("--dur", DUR + "ms");
    if (reduced) slider.classList.add("is-static");
    var schedule = function () {
      clearTimeout(timer);
      if (reduced || !inView || document.hidden) return;
      timer = setTimeout(function () { go(cur + 1); }, DUR);
    };
    var load = function (k) {
      var s = slides[(k + slides.length) % slides.length];
      $$("[data-srcset]", s).forEach(function (el) { el.srcset = el.dataset.srcset; el.removeAttribute("data-srcset"); });
      $$("img[data-src]", s).forEach(function (el) { el.src = el.dataset.src; el.removeAttribute("data-src"); });
    };
    var go = function (i) {
      cur = (i + slides.length) % slides.length;
      load(cur); load(cur + 1);
      slides.forEach(function (s, k) { s.classList.toggle("is-active", k === cur); });
      caps.forEach(function (c, k) { c.classList.toggle("is-active", k === cur); });
      stabs.forEach(function (t, k) {
        t.classList.remove("is-active");
        t.setAttribute("aria-pressed", String(k === cur));
      });
      void slider.offsetWidth; // restart the progress animation
      stabs[cur].classList.add("is-active");
      schedule();
    };
    stabs.forEach(function (t, k) { t.addEventListener("click", function () { go(k); }); });
    var sx = null, sy = 0;
    slider.addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    slider.addEventListener("touchend", function (e) {
      if (sx === null) return;
      var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
      sx = null;
      if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      go(cur + ((dx < 0) !== rtl ? 1 : -1));
    }, { passive: true });
    if (window.requestIdleCallback) requestIdleCallback(function () { load(1); }); else setTimeout(function () { load(1); }, 1500);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (en) {
        var was = inView; inView = en[0].isIntersecting;
        if (inView && !was) go(cur); else if (!inView) { clearTimeout(timer); slider.classList.add("is-paused"); }
        if (inView) slider.classList.remove("is-paused");
      }).observe(slider);
    }
    document.addEventListener("visibilitychange", function () { if (!document.hidden) go(cur); else clearTimeout(timer); });
    schedule();
  }

  /* scroll a horizontally scrolling strip so that one of its items is centred (works in both directions) */
  function centreIn(strip, item) {
    if (!strip || strip.scrollWidth <= strip.clientWidth + 1) return;
    var a = item.getBoundingClientRect(), b = strip.getBoundingClientRect();
    strip.scrollBy({ left: (a.left + a.width / 2) - (b.left + b.width / 2), behavior: reduced ? "auto" : "smooth" });
  }

  /* ------------------------------------------------------------ business area tabs */
  var tabsEl = $("[data-tabs]");
  var tabBtns = tabsEl ? $$("[data-tab]", tabsEl) : [];
  var panels = $$("[data-panel]");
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
    panels.forEach(function (p) { p.classList.toggle("is-active", p.dataset.panel === id); });
    var active = tabBtns[idx];
    if (active) centreIn(tabsEl, active);
  }
  var pin = null;  /* set below when the value chain is pinned to the scroll */
  tabBtns.forEach(function (b, k) {
    b.addEventListener("click", function () { if (pin && pin.on) pin.go(k, true); else showArea(b.dataset.tab); });
    b.addEventListener("keydown", function (e) {
      var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (rtl) d = -d;
      if (!d) return;
      e.preventDefault();
      var nk = (k + d + tabBtns.length) % tabBtns.length;
      showArea(tabBtns[nk].dataset.tab, true);
      if (pin && pin.on) pin.go(nk, false);
    });
  });

  /* ------------------------------------------------------------ reveal */
  if ("IntersectionObserver" in window && !reduced) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.01 });
    $$(".reveal").forEach(function (el) { io.observe(el); });
  } else {
    $$(".reveal").forEach(function (el) { el.classList.add("is-in"); });
  }

  /* ------------------------------------------------------------ 3D emblem: the logo's three strata as a solid */
  var fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  function hex(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
  function ramp(stops) {
    stops = stops.map(function (s) { return [s[0], hex(s[1])]; });
    return function (v) {
      v = clamp(v, 0, 1);
      for (var i = 1; i < stops.length; i++) {
        if (v <= stops[i][0]) {
          var a = stops[i - 1], b = stops[i], t = (v - a[0]) / (b[0] - a[0]);
          return "rgb(" + [0, 1, 2].map(function (k) { return Math.round(a[1][k] + (b[1][k] - a[1][k]) * t); }).join(",") + ")";
        }
      }
      return "rgb(" + stops[stops.length - 1][1].join(",") + ")";
    };
  }
  var BLUE = ramp([[0, "#0a1628"], [0.32, "#14305a"], [0.58, "#24497a"], [0.8, "#3b679f"], [1, "#a3bfe2"]]);
  var BRASS = ramp([[0, "#3e2a0e"], [0.35, "#8a6328"], [0.7, "#c9a467"], [1, "#f4e4c1"]]);
  var LIGHT = (function (v) { var n = Math.hypot(v[0], v[1], v[2]); return [v[0] / n, v[1] / n, v[2] / n]; })([-0.5, 0.78, -0.55]);
  /* strata in logo units (y down, 0 to 100): bottom y, half width at the bottom, top y, half width at the top */
  var STRATA = [[96, 48, 70.33, 34.61], [62.83, 30.7, 37.17, 17.3], [29.67, 13.39, 4, 0]];
  /* the pointed arch of the doorway, as in the logo: two arcs of radius 12.5 */
  var ARCH = (function () {
    var pts = [[-9, 96], [-9, 85.93]], i, a;
    for (i = 1; i <= 8; i++) { a = Math.PI + (Math.atan2(-12, -3.5) + 2 * Math.PI - Math.PI) * i / 8; pts.push([3.5 + 12.5 * Math.cos(a), 85.93 + 12.5 * Math.sin(a)]); }
    for (i = 1; i <= 8; i++) { a = Math.atan2(-12, 3.5) * (1 - i / 8); pts.push([-3.5 + 12.5 * Math.cos(a), 85.93 + 12.5 * Math.sin(a)]); }
    pts.push([9, 96]);
    return pts;
  })();

  function Mono3D(canvas) {
    var ctx = canvas.getContext("2d"), W = 0, H = 0, dpr = 1, raf = 0, inView = false, last = 0;
    var yaw = -0.62, vyaw = 0, pitch = 0.36, tPitch = 0.36, drag = null, t0 = 0;
    var built = reduced ? 1 : 0, edge = "rgba(255,255,255,.07)", floor = "rgba(18,40,74,.3)";

    function resize() {
      var r = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2); W = r.width; H = r.height;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      var dark = !!canvas.closest(".night") || getComputedStyle(doc).colorScheme === "dark";
      edge = dark ? "rgba(159,186,219,.16)" : "rgba(255,255,255,.07)";
      floor = dark ? "rgba(0,0,0,.45)" : "rgba(18,40,74,.28)";
    }
    function solids(lift) {
      return STRATA.map(function (s, i) {
        var yb = 50 - s[0] + lift[i], yt = 50 - s[2] + lift[i], b = s[1], t = s[3], dy = yt - yb, dh = b - t;
        var bot = [[-b, yb, -b], [b, yb, -b], [b, yb, b], [-b, yb, b]], top = [[-t, yt, -t], [t, yt, -t], [t, yt, t], [-t, yt, t]];
        var faces = [
          { p: [bot[3], bot[2], top[2], top[3]], n: [0, dh, dy], side: [0, 1] },
          { p: [bot[1], bot[0], top[0], top[1]], n: [0, dh, -dy], side: [0, -1] },
          { p: [bot[2], bot[1], top[1], top[2]], n: [dy, dh, 0], side: [1, 1] },
          { p: [bot[0], bot[3], top[3], top[0]], n: [-dy, dh, 0], side: [1, -1] }
        ];
        if (t > 0) faces.push({ p: top, n: [0, 1, 0], top: true });
        return { faces: faces, apex: i === 2, base: i === 0, yb: yb, yt: yt, b: b, t: t };
      });
    }
    function draw(now) {
      var cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      var k = Math.min(W / 185, H / 158), cx = W / 2, cyy = H / 2 - 17 * k, D = 420;
      function rot(v) {
        var x = v[0] * cy + v[2] * sy, z = -v[0] * sy + v[2] * cy, y = v[1];
        return [x, y * cp + z * sp, -y * sp + z * cp];
      }
      function proj(v) { var r = rot(v), s = D / (D + r[2]) * k; return [cx + r[0] * s, cyy - r[1] * s, r[2]]; }
      function path(pts) { ctx.beginPath(); pts.forEach(function (q, i) { if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }); ctx.closePath(); }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      var e = function (x) { return 1 - Math.pow(1 - clamp(x, 0, 1), 3); };
      var p = built, lift = [0, 1, 2].map(function (i) { return (1 - e((p - i * 0.16) / 0.68)) * (34 + i * 26); });
      var alpha = [0, 1, 2].map(function (i) { return e((p - i * 0.16) / 0.5); });

      /* floor: a soft shadow and two rings, like a turntable */
      var c0 = proj([0, -50, 0]), rx = Math.abs(proj([60, -50, 0])[0] - c0[0]) || 60 * k;
      ctx.save(); ctx.translate(c0[0], c0[1]); ctx.scale(1, Math.max(sp, 0.12));
      var g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx * 1.05);
      g.addColorStop(0, floor); g.addColorStop(1, "rgba(18,40,74,0)");
      ctx.globalAlpha = 0.4 + 0.6 * alpha[0]; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, rx * 1.05, 0, 6.2832); ctx.fill(); ctx.restore();
      [[66, "rgba(201,164,103,.55)", []], [82, "rgba(111,149,196,.38)", [2, 5]]].forEach(function (ring) {
        var pts = [];
        for (var a = 0; a <= 64; a++) { var t = a / 64 * 6.2832; pts.push(proj([ring[0] * Math.cos(t), -50, ring[0] * Math.sin(t)])); }
        ctx.beginPath(); pts.forEach(function (q, i) { if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); });
        ctx.setLineDash(ring[2]); ctx.strokeStyle = ring[1]; ctx.lineWidth = 1; ctx.stroke(); ctx.setLineDash([]);
      });
      /* tick marks on the inner ring every 45 degrees: the eight points of the star */
      for (var m = 0; m < 8; m++) {
        var ta = m / 8 * 6.2832, q1 = proj([62 * Math.cos(ta), -50, 62 * Math.sin(ta)]), q2 = proj([70 * Math.cos(ta), -50, 70 * Math.sin(ta)]);
        ctx.beginPath(); ctx.moveTo(q1[0], q1[1]); ctx.lineTo(q2[0], q2[1]); ctx.strokeStyle = "rgba(201,164,103,.6)"; ctx.stroke();
      }

      /* solids, from the base up; within a convex solid only the faces turned to the camera are drawn */
      solids(lift).forEach(function (s, i) {
        ctx.globalAlpha = alpha[i];
        s.faces.forEach(function (f) {
          var n = rot(f.n), len = Math.hypot(n[0], n[1], n[2]); n = [n[0] / len, n[1] / len, n[2] / len];
          var c = f.p.reduce(function (a, v) { return [a[0] + v[0] / 4, a[1] + v[1] / 4, a[2] + v[2] / 4]; }, [0, 0, 0]), rc = rot(c);
          if (n[0] * rc[0] + n[1] * rc[1] + n[2] * (rc[2] + D) >= 0) return;
          var lum = 0.27 + 0.73 * Math.max(0, n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]);
          var pts = f.p.map(proj);
          path(pts);
          if (s.apex) {
            var ga = ctx.createLinearGradient(pts[3][0], pts[3][1], pts[0][0], pts[0][1]);
            ga.addColorStop(0, BRASS(lum + 0.12)); ga.addColorStop(1, BRASS(lum - 0.08)); ctx.fillStyle = ga;
          } else {
            var gb = ctx.createLinearGradient(0, Math.min(pts[2][1], pts[3][1]), 0, Math.max(pts[0][1], pts[1][1]));
            gb.addColorStop(0, BLUE(lum + (f.top ? 0.05 : 0.07))); gb.addColorStop(1, BLUE(lum - (f.top ? 0.02 : 0.1))); ctx.fillStyle = gb;
          }
          ctx.fill();
          ctx.strokeStyle = f.top ? "rgba(201,222,255,.28)" : s.apex ? "rgba(255,240,210,.25)" : edge; ctx.lineWidth = 1; ctx.stroke();
          if (s.base && f.side) {
            /* the doorway, cut into each face of the base */
            var door = ARCH.map(function (a) {
              var Y = 50 - a[1] + lift[0], h = s.b + (s.t - s.b) * (Y - s.yb) / (s.yt - s.yb) + 0.2, u = a[0];
              return proj(f.side[0] === 0 ? [u * f.side[1], Y, h * f.side[1]] : [h * f.side[1], Y, -u * f.side[1]]);
            });
            path(door);
            var gd = ctx.createLinearGradient(0, Math.min.apply(null, door.map(function (q) { return q[1]; })), 0, Math.max.apply(null, door.map(function (q) { return q[1]; })));
            gd.addColorStop(0, "#040a14"); gd.addColorStop(1, "#13243f"); ctx.fillStyle = gd; ctx.fill();
            ctx.strokeStyle = "rgba(201,164,103,.35)"; ctx.stroke();
          }
        });
      });
      ctx.globalAlpha = 1;
    }
    function frame(now) {
      raf = 0;
      var dt = Math.min((now - (last || now)) / 1000, 0.05); last = now;
      if (built < 1) { if (!t0) t0 = now; built = Math.min(1, (now - t0) / 1900); }
      if (!drag) { vyaw *= Math.pow(0.04, dt); yaw += (0.24 + vyaw) * dt; }
      if (built < 1) yaw += (1 - built) * 1.6 * dt;
      pitch += (tPitch - pitch) * Math.min(1, dt * 5);
      draw(now);
      if (inView && !document.hidden) raf = requestAnimationFrame(frame);
    }
    function kick() { if (!raf && !reduced) { last = 0; raf = requestAnimationFrame(frame); } else if (reduced) draw(); }

    canvas.addEventListener("pointerdown", function (e) {
      drag = { x: e.clientX, yaw: yaw, t: performance.now(), lx: e.clientX };
      canvas.setPointerCapture(e.pointerId); canvas.classList.add("is-drag");
    });
    canvas.addEventListener("pointermove", function (e) {
      var r = canvas.getBoundingClientRect();
      if (e.pointerType === "mouse") tPitch = 0.36 + ((e.clientY - r.top) / r.height - 0.5) * -0.3;
      if (!drag) return;
      var now = performance.now();
      yaw = drag.yaw + (e.clientX - drag.x) * 0.012;
      vyaw = clamp((e.clientX - drag.lx) * 0.012 / Math.max((now - drag.t) / 1000, 0.008), -6, 6); drag.lx = e.clientX; drag.t = now;
      kick();
    });
    function end() { if (drag) { drag = null; canvas.classList.remove("is-drag"); } }
    canvas.addEventListener("pointerup", end);
    canvas.addEventListener("pointercancel", end);
    canvas.addEventListener("pointerleave", function () { tPitch = 0.36; });

    resize();
    window.addEventListener("resize", function () { resize(); kick(); });
    new MutationObserver(function () { resize(); kick(); }).observe(doc, { attributes: true, attributeFilter: ["data-theme"] });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (en) { inView = en[0].isIntersecting; if (inView) kick(); }, { threshold: 0.15 }).observe(canvas);
    } else { inView = true; built = 1; kick(); }
    document.addEventListener("visibilitychange", function () { if (!document.hidden) kick(); });
    draw(0);
  }
  $$("[data-mono3d]").forEach(function (c) { new Mono3D(c); });

  /* ------------------------------------------------------------ 3D tilt with a glare on cards (mouse only) */
  if (!reduced && fine) {
    $$(".pillar, .ccard, .pcard__btn, .contact__cards a, .split__media, .resp__media, .about__word").forEach(function (el) {
      var raf = 0, glare = null;
      function ready() {
        if (el.classList.contains("reveal")) {
          if (!el.classList.contains("is-in")) return false;
          el.classList.remove("reveal", "is-in");
        }
        if (!glare) {
          glare = document.createElement("span"); glare.className = "tilt__glare"; glare.setAttribute("aria-hidden", "true");
          el.appendChild(glare); el.classList.add("tilt");
        }
        return true;
      }
      el.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse" && ready()) el.classList.add("is-tilting"); });
      el.addEventListener("pointermove", function (e) {
        if (e.pointerType !== "mouse" || !glare) return;
        var r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        if (!el.classList.contains("is-tilting")) el.classList.add("is-tilting");
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(function () {
          var m = r.width > 520 ? 3.5 : 7;
          el.style.setProperty("--rx", ((0.5 - y) * m).toFixed(2) + "deg");
          el.style.setProperty("--ry", ((x - 0.5) * m).toFixed(2) + "deg");
          el.style.setProperty("--px", (x - 0.5).toFixed(3));
          el.style.setProperty("--py", (y - 0.5).toFixed(3));
          el.style.setProperty("--gx", (x * 100).toFixed(1) + "%");
          el.style.setProperty("--gy", (y * 100).toFixed(1) + "%");
        });
      });
      el.addEventListener("pointerleave", function () {
        cancelAnimationFrame(raf); el.classList.remove("is-tilting");
        ["--rx", "--ry", "--px", "--py"].forEach(function (k) { el.style.removeProperty(k); });
      });
    });
    /* hero: the photograph and the copy move at different depths */
    var heroEl = $(".hero");
    if (heroEl) {
      var hraf = 0;
      heroEl.addEventListener("pointermove", function (e) {
        if (e.pointerType !== "mouse") return;
        cancelAnimationFrame(hraf);
        hraf = requestAnimationFrame(function () {
          heroEl.style.setProperty("--hx", (e.clientX / window.innerWidth - 0.5).toFixed(3));
          heroEl.style.setProperty("--hy", (e.clientY / window.innerHeight - 0.5).toFixed(3));
        });
      });
      heroEl.addEventListener("pointerleave", function () { heroEl.style.removeProperty("--hx"); heroEl.style.removeProperty("--hy"); });
    }
  }

  /* ------------------------------------------------------------ the value chain told by scrolling */
  var track = $("[data-biz-track]");
  if (track && tabBtns.length > 1 && !reduced) {
    var stage = $(".biz__stage", track), STEP = 0.6;
    var hdrH = function () { return hdr ? hdr.querySelector(".hdr__in").offsetHeight : 72; };
    pin = { on: false, top: 0, len: 1, idx: -1 };
    pin.measure = function () {
      track.classList.add("is-pinned");  /* measure the stage with every panel stacked */
      track.style.height = "";
      var ok = window.innerWidth > 1000 && stage.offsetHeight + hdrH() + 28 < window.innerHeight;
      pin.on = ok;
      track.classList.toggle("is-pinned", ok);
      pin.len = (tabBtns.length - 1) * window.innerHeight * STEP;
      track.style.height = ok ? (stage.offsetHeight + pin.len) + "px" : "";
      pin.top = track.getBoundingClientRect().top + window.scrollY - (hdrH() + 16);
    };
    pin.update = function () {
      if (!pin.on) return;
      var p = clamp((window.scrollY - pin.top) / pin.len, 0, 1), i = Math.round(p * (tabBtns.length - 1));
      tabsEl.style.setProperty("--chain", p.toFixed(4));
      if (i !== pin.idx) { pin.idx = i; showArea(tabBtns[i].dataset.tab); }
    };
    pin.go = function (k, smooth) {
      window.scrollTo({ top: Math.ceil(pin.top + k / (tabBtns.length - 1) * pin.len) + 1, behavior: smooth ? "smooth" : "auto" });
    };
    var pinTick = false;
    window.addEventListener("scroll", function () { if (!pinTick) { pinTick = true; requestAnimationFrame(function () { pin.update(); pinTick = false; }); } }, { passive: true });
    window.addEventListener("resize", function () { pin.measure(); pin.update(); });
    window.addEventListener("load", function () { pin.measure(); pin.update(); });
    pin.measure(); pin.update();
  }

  /* ------------------------------------------------------------ entrances: icons drawn, photographs unveiled, titles word by word */
  if ("IntersectionObserver" in window && !reduced) {
    doc.classList.add("fx");
    $$(".split__media, .resp__media, .gal__item").forEach(function (el) { el.classList.add("curtain"); });
    var fxo = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target;
        if (el.classList.contains("curtain")) {
          el.classList.add("is-shown");
          setTimeout(function () { el.classList.add("is-done"); }, 1500);
        } else if (el.classList.contains("atlas")) el.classList.add("is-in");
        else el.classList.add("is-drawn");
        fxo.unobserve(el);
      });
    }, { rootMargin: "0px 0px -10% 0px", threshold: 0.05 });
    $$(".ibox, .vchain__dot, .curtain, .atlas").forEach(function (el) { fxo.observe(el); });

    $$("h2.reveal").forEach(function (h) {
      var wi = 0;
      (function walk(node) {
        Array.prototype.slice.call(node.childNodes).forEach(function (c) {
          if (c.nodeType === 1) { walk(c); return; }
          if (c.nodeType !== 3 || !c.nodeValue.trim()) return;
          var frag = document.createDocumentFragment();
          c.nodeValue.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            var w = document.createElement("span"), inner = document.createElement("span");
            w.className = "w"; inner.textContent = part; inner.style.setProperty("--wi", wi++);
            w.appendChild(inner); frag.appendChild(w);
          });
          node.replaceChild(frag, c);
        });
      })(h);
      h.classList.add("split-h");
    });
  } else {
    $$(".atlas").forEach(function (el) { el.classList.add("is-in"); });
  }

  /* ------------------------------------------------------------ magnetic accent buttons (mouse only) */
  if (!reduced && fine) {
    $$(".btn--accent").forEach(function (b) {
      b.classList.add("is-mag");
      b.addEventListener("pointermove", function (e) {
        var r = b.getBoundingClientRect();
        b.style.translate = ((e.clientX - r.left - r.width / 2) * 0.22).toFixed(1) + "px " + ((e.clientY - r.top - r.height / 2) * 0.32).toFixed(1) + "px";
      });
      b.addEventListener("pointerleave", function () { b.style.translate = ""; });
    });
  }

  /* ------------------------------------------------------------ sparks over the molten-steel slide */
  var sparkC = $("[data-sparks]");
  if (sparkC && !reduced && window.innerWidth > 900 && "IntersectionObserver" in window) {
    var sctx = sparkC.getContext("2d"), sw = 0, sh = 0, sdpr = 1, parts = [], sOn = false, sView = true, sLast = 0;
    var sSlide = $$("[data-slide]")[+sparkC.dataset.sparks];
    var sResize = function () {
      var r = sparkC.getBoundingClientRect();
      sdpr = Math.min(window.devicePixelRatio || 1, 2); sw = r.width; sh = r.height;
      sparkC.width = Math.round(sw * sdpr); sparkC.height = Math.round(sh * sdpr);
    };
    sResize(); window.addEventListener("resize", sResize);
    var spawn = function () {
      var a = -Math.PI / 2 + (Math.random() - 0.5) * 1.7, v = 90 + Math.random() * 260;
      parts.push({ x: sw * (0.64 + Math.random() * 0.1), y: sh * (0.66 + Math.random() * 0.08), vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, max: 0.5 + Math.random() * 0.9, s: 0.6 + Math.random() * 1.6 });
    };
    var sFrame = function (t) {
      var dt = Math.min((t - (sLast || t)) / 1000, 0.05); sLast = t;
      var active = !!sSlide && sSlide.classList.contains("is-active");
      sparkC.classList.toggle("is-on", active);
      if (active) for (var n = 0; n < 6; n++) spawn();
      sctx.setTransform(sdpr, 0, 0, sdpr, 0, 0); sctx.clearRect(0, 0, sw, sh);
      sctx.globalCompositeOperation = "lighter";
      parts = parts.filter(function (p) {
        p.life += dt; if (p.life > p.max) return false;
        p.vy += 600 * dt; p.vx *= 0.99; p.x += p.vx * dt; p.y += p.vy * dt;
        var k = 1 - p.life / p.max;
        sctx.strokeStyle = "rgba(255," + Math.round(150 + 90 * k) + "," + Math.round(60 * k) + "," + (0.9 * k).toFixed(2) + ")";
        sctx.lineWidth = p.s; sctx.beginPath(); sctx.moveTo(p.x, p.y); sctx.lineTo(p.x - p.vx * 0.022, p.y - p.vy * 0.022); sctx.stroke();
        return true;
      });
      if (parts.length > 600) parts.splice(0, parts.length - 600);
      if (sView && !document.hidden) requestAnimationFrame(sFrame); else { sOn = false; sLast = 0; }
    };
    var sKick = function () { if (!sOn) { sOn = true; requestAnimationFrame(sFrame); } };
    new IntersectionObserver(function (en) { sView = en[0].isIntersecting; if (sView) sKick(); }).observe(sparkC);
    document.addEventListener("visibilitychange", function () { if (!document.hidden && sView) sKick(); });
  }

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
  var parallax = $$("[data-parallax-img]");
  var ticking = false;
  function onScroll() {
    updateHeader();
    if (!reduced) {
      var vh = window.innerHeight;
      parallax.forEach(function (el) {
        var r = el.parentElement.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh) return;
        var p = (r.top + r.height / 2 - vh / 2) / vh;
        el.style.transform = "translate3d(0," + (p * -7).toFixed(2) + "%,0)";
      });
    }
    ticking = false;
  }
  window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  /* anchors: offset for the fixed header, and #biz-* opens the matching business area */
  function scrollToEl(el, smooth) {
    var offset = (hdr ? hdr.querySelector(".hdr__in").offsetHeight : 72) + ($("[data-subnav]") ? 56 : 0) + 16;
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - offset, behavior: smooth && !reduced ? "smooth" : "auto" });
  }
  function goArea(id, smooth) {
    var area = id.slice(4), sec = document.getElementById("businesses");
    if (!sec || !tabBtns.some(function (b) { return b.dataset.tab === area; })) return false;
    showArea(area);
    if (pin && pin.on) { tabBtns.forEach(function (b, k) { if (b.dataset.tab === area) pin.go(k, smooth); }); return true; }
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
    links.forEach(function (a) { var id = a.hash.slice(1); if (id) map[id] = a; });
    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          links.forEach(function (a) { a.classList.remove("is-current"); });
          if (!map[en.target.id]) return;
          map[en.target.id].classList.add("is-current");
          if (map[en.target.id].closest(".subnav__links")) centreIn(map[en.target.id].parentElement, map[en.target.id]);
        }
      });
    }, { rootMargin: "-" + offsetRatio + "% 0px -" + (100 - offsetRatio - 5) + "% 0px" });
    $$("main > section[id], main > section[aria-label]").forEach(function (el) { obs.observe(el); });
  }
  spy($$('.hdr__nav a.nav__link[href^="#"]'), 40);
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

  /* ------------------------------------------------------------ language switch keeps the current section */
  $$("[data-lang-switch]").forEach(function (a) {
    a.addEventListener("click", function () { if (location.hash && location.hash.length < 40) a.href = a.href.split("#")[0] + location.hash; });
  });
})();
