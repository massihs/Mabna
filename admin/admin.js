/* MABNA administration.
 *
 * Reads and writes content/site.json, content/ui.json and the images of the
 * site directly in its GitHub repository (REST API, personal access token).
 * A publication is one commit; the "Build site" workflow then rebuilds the
 * pages and the host deploys them. Nothing here needs a server.
 */
(function () {
  "use strict";

  /* ================================================================ helpers */
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return ESC[c]; }); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function T(en, fa) { return { en: en || "", fa: fa || "" }; }
  function strip(k, v) { return k.slice(0, 2) === "__" ? undefined : v; }
  function ser(o) { return JSON.stringify(o, strip, 2) + "\n"; }
  function same(a, b) { return JSON.stringify(a, strip) === JSON.stringify(b, strip); }
  function slugify(s) {
    return String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
      .replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
  }
  /* ---- interface language: English by default, Persian on request. English strings are the keys
     of the Persian dictionary (admin/i18n-fa.js); {name} placeholders are filled by t(). */
  var LANG_KEY = "mabna-admin-lang";
  var lang = (function () { try { return localStorage.getItem(LANG_KEY) === "fa" ? "fa" : "en"; } catch (e) { return "en"; } })();
  var FA = window.MABNA_ADMIN_FA || {}, missing = {};
  window.__adminMissing = missing;
  function num(n) { return lang === "fa" ? Number(n).toLocaleString("fa-IR", { useGrouping: false }) : String(n); }
  function t(s, vars) {
    var out = s;
    if (lang === "fa" && s) { if (FA[s] != null) out = FA[s]; else missing[s] = 1; }
    if (vars) out = out.replace(/\{(\w+)\}/g, function (m, k) { return k in vars ? (typeof vars[k] === "number" ? num(vars[k]) : vars[k]) : m; });
    return out;
  }
  function plural(n, one, many, vars) { return t(n === 1 ? one : many, Object.assign({ n: n }, vars || {})); }
  /* a translated value in the interface language, and in the other one */
  function L(v) { return v ? String((lang === "fa" && v.fa ? v.fa : v.en) || "") : ""; }
  function A(v) { return v ? String((lang === "fa" ? v.en : v.fa) || "") : ""; }
  function q(s) { return t("“{s}”", { s: s }); }
  function debounce(fn, ms) {
    var t, d = function () { clearTimeout(t); t = setTimeout(fn, ms); };
    d.flush = function () { clearTimeout(t); fn(); };
    return d;
  }
  function fmtDate(s) {
    try { return new Date(s).toLocaleString(lang === "fa" ? "fa-IR" : "en-GB", { dateStyle: "medium", timeStyle: "short" }); } catch (e) { return s; }
  }
  function b64ToText(b64) {
    var bin = atob(b64.replace(/\s/g, "")), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }
  function blobToB64(blob) {
    return new Promise(function (res, rej) {
      var r = new FileReader();
      r.onload = function () { res(String(r.result).split(",")[1]); };
      r.onerror = rej;
      r.readAsDataURL(blob);
    });
  }
  function b64ToBlob(b64, type) {
    var bin = atob(b64), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new Blob([bytes], { type: type });
  }
  var SVG = {
    home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    send: '<path d="M4 12l16-8-6 16-2.5-6.5z"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3 15H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.2-2.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 9 4.6V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0 1.2 2.9H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    slides: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 15l5-4 4 3 3-2 6 4"/>',
    chain: '<circle cx="5" cy="12" r="2.5"/><circle cx="12" cy="12" r="2.5"/><circle cx="19" cy="12" r="2.5"/><path d="M7.5 12h2M14.5 12h2"/>',
    building: '<path d="M4 21V5l8-2v18M12 8l8 2v11M8 8v.01M8 12v.01M8 16v.01M16 13v.01M16 17v.01M2 21h20"/>',
    box: '<path d="M21 8l-9-5-9 5 9 5zM3 8v8l9 5 9-5V8M12 13v8"/>',
    pin: '<path d="M12 21s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/>',
    flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
    images: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="M21 15l-5-5L5 21"/>',
    tag: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
    text: '<path d="M4 6h16M4 12h10M4 18h13"/>',
    up: '<path d="M12 19V5M6 11l6-6 6 6"/>',
    down: '<path d="M12 5v14M6 13l6 6 6-6"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M5 7l1 13h12l1-13M9 7V4h6v3"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    ext: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
    upload: '<path d="M12 16V4M6 10l6-6 6 6M4 20h16"/>',
    left: '<path d="M15 18l-6-6 6-6"/>',
    right: '<path d="M9 18l6-6-6-6"/>'
  };
  function svg(name) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + (SVG[name] || "") + "</svg>"; }

  /* ================================================================ config */
  var KEY = "mabna-admin";
  var cfg = (function () {
    var saved = {};
    try { saved = Object.assign({}, JSON.parse(localStorage.getItem(KEY) || "{}"), JSON.parse(sessionStorage.getItem(KEY) || "{}")); } catch (e) { saved = {}; }
    return { repo: saved.repo || "", token: saved.token || "", branch: saved.branch || "", remember: !!saved.remember };
  })();
  function saveCfg() {
    var data = JSON.stringify(cfg);
    localStorage.removeItem(KEY); sessionStorage.removeItem(KEY);
    if (cfg.remember) localStorage.setItem(KEY, data);
    else {
      sessionStorage.setItem(KEY, data);
      localStorage.setItem(KEY, JSON.stringify({ repo: cfg.repo, branch: cfg.branch }));
    }
  }

  /* ================================================================ GitHub */
  function GhError(status, msg, data) { this.status = status; this.message = msg; this.data = data; }
  GhError.prototype = Object.create(Error.prototype);
  function encPath(p) { return p.split("/").map(encodeURIComponent).join("/"); }
  var gh = {
    req: function (path, opt) {
      opt = opt || {};
      var headers = { Accept: opt.accept || "application/vnd.github+json", Authorization: "Bearer " + cfg.token, "X-GitHub-Api-Version": "2022-11-28" };
      if (opt.body) headers["Content-Type"] = "application/json";
      return fetch("https://api.github.com" + path, { method: opt.method || "GET", headers: headers, body: opt.body ? JSON.stringify(opt.body) : undefined, cache: "no-store" })
        .then(function (r) {
          if (opt.raw && r.ok) return r.blob();
          if (r.status === 204) return null;
          return r.json().catch(function () { return {}; }).then(function (j) {
            if (!r.ok) throw new GhError(r.status, j.message || (t("Error {code}", { code: String(r.status) })), j);
            return j;
          });
        });
    },
    R: function (p) { return "/repos/" + cfg.repo + p; },
    repo: function () { return gh.req(gh.R("")); },
    branches: function () { return gh.req(gh.R("/branches?per_page=100")); },
    file: function (path) {
      return gh.req(gh.R("/contents/" + encPath(path) + "?ref=" + encodeURIComponent(cfg.branch))).then(function (j) {
        if (j.content == null || j.encoding !== "base64") {
          return gh.req(gh.R("/git/blobs/" + j.sha)).then(function (b) { return { sha: j.sha, text: b64ToText(b.content) }; });
        }
        return { sha: j.sha, text: b64ToText(j.content) };
      });
    },
    rawFile: function (path) { return gh.req(gh.R("/contents/" + encPath(path) + "?ref=" + encodeURIComponent(cfg.branch)), { accept: "application/vnd.github.raw", raw: true }); },
    head: function () { return gh.req(gh.R("/git/ref/heads/" + encPath(cfg.branch))).then(function (r) { return r.object.sha; }); },
    tree: function (sha) { return gh.req(gh.R("/git/trees/" + sha + "?recursive=1")); },
    commit: function (files, message) {
      /* files: [{path, text}|{path, b64}|{path, del:true}] → one commit on the branch */
      var head, baseTree;
      return gh.head().then(function (sha) {
        head = sha;
        return gh.req(gh.R("/git/commits/" + sha));
      }).then(function (c) {
        baseTree = c.tree.sha;
        return Promise.all(files.map(function (f) {
          if (f.del) return Promise.resolve({ path: f.path, mode: "100644", type: "blob", sha: null });
          var body = f.b64 != null ? { content: f.b64, encoding: "base64" } : { content: f.text, encoding: "utf-8" };
          return gh.req(gh.R("/git/blobs"), { method: "POST", body: body }).then(function (b) {
            return { path: f.path, mode: "100644", type: "blob", sha: b.sha };
          });
        }));
      }).then(function (entries) {
        return gh.req(gh.R("/git/trees"), { method: "POST", body: { base_tree: baseTree, tree: entries } });
      }).then(function (tree) {
        return gh.req(gh.R("/git/commits"), { method: "POST", body: { message: message, tree: tree.sha, parents: [head] } });
      }).then(function (commit) {
        return gh.req(gh.R("/git/refs/heads/" + encPath(cfg.branch)), { method: "PATCH", body: { sha: commit.sha, force: false } })
          .then(function () { return commit; });
      });
    },
    runs: function () { return gh.req(gh.R("/actions/runs?branch=" + encodeURIComponent(cfg.branch) + "&per_page=10")); },
    history: function () { return gh.req(gh.R("/commits?sha=" + encodeURIComponent(cfg.branch) + "&path=content&per_page=12")); }
  };

  /* ================================================================ state */
  var st = {
    site: null, ui: null,              // working copies
    base: { site: null, ui: null },    // as loaded from GitHub
    sha: { site: null, ui: null },
    head: null, images: [],            // image paths in the repository
    uploads: {},                       // path → {b64, type, url}
    deletes: {},                       // path → true
    meta: { icons: {}, provinces: [] },
    undo: [], canPush: true, defaultBranch: "", lastRun: null, publishing: false
  };
  var IMG_RE = /\.(webp|png|jpe?g|svg|gif|avif)$/i;
  var PAGE = { scrollTo: null };

  /* -------- drafts: kept in the browser until published */
  function draftKey() { return KEY + ":draft:" + cfg.repo + ":" + cfg.branch; }
  var idb = (function () {
    var dbp = null;
    function db() {
      if (!dbp) dbp = new Promise(function (res, rej) {
        var r = indexedDB.open(KEY, 1);
        r.onupgradeneeded = function () { r.result.createObjectStore("uploads"); };
        r.onsuccess = function () { res(r.result); };
        r.onerror = function () { rej(r.error); };
      });
      return dbp;
    }
    function tx(mode, fn) {
      return db().then(function (d) {
        return new Promise(function (res, rej) {
          var t = d.transaction("uploads", mode), s = t.objectStore("uploads"), out = fn(s);
          t.oncomplete = function () { res(out && out.result !== undefined ? out.result : out); };
          t.onerror = function () { rej(t.error); };
        });
      }).catch(function () { return null; });
    }
    return {
      set: function (k, v) { return tx("readwrite", function (s) { s.put(v, k); }); },
      clear: function () { return tx("readwrite", function (s) { s.clear(); }); },
      all: function () {
        return db().then(function (d) {
          return new Promise(function (res) {
            var out = {}, t = d.transaction("uploads", "readonly"), c = t.objectStore("uploads").openCursor();
            c.onsuccess = function () { var cur = c.result; if (cur) { out[cur.key] = cur.value; cur.continue(); } else res(out); };
            c.onerror = function () { res({}); };
          });
        }).catch(function () { return {}; });
      }
    };
  })();
  var saveDraft = debounce(function () {
    if (!st.site) return;
    if (!isDirty()) { localStorage.removeItem(draftKey()); return; }
    try {
      localStorage.setItem(draftKey(), JSON.stringify({
        siteSha: st.sha.site, uiSha: st.sha.ui, site: st.site, ui: st.ui,
        deletes: Object.keys(st.deletes), uploads: Object.keys(st.uploads), at: Date.now()
      }));
    } catch (e) { /* storage full: the work stays in memory */ }
  }, 500);
  function clearDraft() { localStorage.removeItem(draftKey()); idb.clear(); }

  function isDirty() {
    return !same(st.site, st.base.site) || !same(st.ui, st.base.ui) ||
      Object.keys(st.uploads).length > 0 || Object.keys(st.deletes).length > 0;
  }

  /* -------- undo */
  function snapshot() {
    st.undo.push({ site: clone(st.site), ui: clone(st.ui), uploads: Object.assign({}, st.uploads), deletes: Object.assign({}, st.deletes) });
    if (st.undo.length > 80) st.undo.shift();
    $("#undoBtn").disabled = false;
  }
  function undo() {
    var s = st.undo.pop();
    if (!s) return;
    st.site = s.site; st.ui = s.ui; st.uploads = s.uploads; st.deletes = s.deletes;
    $("#undoBtn").disabled = !st.undo.length;
    changed(true);
    toast(t("Change undone."));
  }

  /* ================================================================ paths */
  function getAt(root, path) {
    var o = root, parts = path === "" ? [] : String(path).split(".");
    for (var i = 0; i < parts.length; i++) { if (o == null) return undefined; o = o[parts[i]]; }
    return o;
  }
  function setAt(root, path, val) {
    var parts = String(path).split("."), o = root;
    for (var i = 0; i < parts.length - 1; i++) {
      if (o[parts[i]] == null) o[parts[i]] = /^\d+$/.test(parts[i + 1]) ? [] : {};
      o = o[parts[i]];
    }
    o[parts[parts.length - 1]] = val;
  }
  function rootOf(name) { return name === "ui" ? st.ui : st.site; }

  /* ================================================================ schema */
  function provName(p) { var x = lang === "fa" && (st.site.provinces || []).filter(function (y) { return y.name === p; })[0]; return (x && x.fa) || p; }
  function bizOpts() { return (st.site.businesses || []).map(function (b) { return [b.id, L(b.name) || b.id]; }); }
  function coOpts() { return (st.site.companies || []).map(function (c) { return [c.slug, L(c.name) || c.slug]; }); }
  function siteOpts() { return (st.site.sites || []).map(function (s) { return [s.id, (L(s.name) || s.id) + " — " + provName(s.province)]; }); }
  function areaOpts() { return (st.site.areas || []).map(function (a) { return [a.id, L(a.label) || a.id]; }); }
  function famOpts() { return (st.site.families || []).map(function (f) { return [f.id, L(f.label) || f.id]; }); }
  function galOpts() { return (st.site.gallery || []).map(function (g) { return [g.id, L(g.label) || g.id, g.img]; }); }
  function provOpts() { return st.meta.provinces.map(function (p) { return [p, provName(p)]; }); }
  function label(opts, v) { var o = opts().filter(function (x) { return x[0] === v; })[0]; return o ? o[1] : v; }

  /* Labels, hints and titles are English; they are translated when they are drawn. */
  var C = {
    businesses: {
      label: "Business areas", one: "Business area", add: "New business area", key: "id", icon: "chain", group: "content",
      desc: "The business areas form the value chain of the home page, in this order.",
      title: function (b) { return L(b.name); }, alt: function (b) { return A(b.name); },
      sub: function (b) { return L(b.verb); }, img: function (b) { return b.img; },
      link: function (b) { return "../index.html#biz-" + b.id; },
      blank: function () { return { id: "", icon: "layers", verb: T(), name: T(), title: T(), text: T(), img: "" }; },
      groups: [
        { title: "Identity", fields: [
          { k: "name", t: "tr", label: "Name of the business area", req: 1 },
          { k: "id", t: "id", label: "Identifier", from: "name", hint: "Used in links (#biz-identifier). Only change it if you have to." },
          { k: "verb", t: "tr", label: "Value-chain verb", req: 1, hint: "Shown on the company pages, e.g. “Mine”, “Process”." },
          { k: "icon", t: "icon", label: "Icon" }] },
        { title: "Presentation", fields: [
          { k: "title", t: "tr", label: "Headline", req: 1 },
          { k: "text", t: "trarea", label: "Description", req: 1 },
          { k: "img", t: "image", label: "Photo", folder: "uploads", kind: "photo", req: 1 }] }
      ]
    },
    companies: {
      label: "Companies", one: "Company", add: "New company", key: "slug", icon: "building", group: "content",
      desc: "Each company has its own page, in English and in Persian. The order is the one of the home page.",
      title: function (c) { return L(c.name); }, alt: function (c) { return A(c.name); },
      sub: function (c) { return (c.areas || []).map(function (a) { return label(bizOpts, a); }).join(" · "); },
      img: function (c) { return c.cover; }, logo: function (c) { return c.logo; },
      link: function (c) { return "../companies/" + c.slug + ".html"; },
      blank: function () { return { slug: "", name: T(), short: "", areas: [], region: T(), cover: "", logo: "", tagline: T(), lead: T(), intro: T(), about: { en: [""], fa: [""] }, activities: [], quote: T(), panels: [] }; },
      groups: [
        { title: "Identity", fields: [
          { k: "name", t: "tr", label: "Company name", req: 1 },
          { k: "slug", t: "id", label: "Identifier (page address)", from: "name", hint: "Address: /companies/identifier.html" },
          { k: "short", t: "text", label: "Acronym or short name (optional)" },
          { k: "areas", t: "multi", label: "Business areas of the company", opts: bizOpts, req: 1 },
          { k: "region", t: "tr", label: "Location", req: 1, hint: "E.g. “Tiran, Isfahan”." }] },
        { title: "Images", fields: [
          { k: "cover", t: "image", label: "Main photo", folder: "uploads", kind: "photo", req: 1 },
          { k: "logo", t: "image", label: "Logo", folder: "logos", kind: "logo", contain: 1, req: 1 },
          { k: "panels", t: "multi", label: "Gallery photos (3 recommended)", opts: galOpts, thumbs: 1 }] },
        { title: "Texts", fields: [
          { k: "tagline", t: "tr", label: "Tagline (under the name)", req: 1 },
          { k: "lead", t: "trarea", label: "Main heading of the overview", req: 1 },
          { k: "intro", t: "trarea", label: "Introduction", req: 1, hint: "Also used as the description for search engines." },
          { k: "about", t: "trlist", label: "Overview paragraphs", item: "Paragraph", add: "Add a paragraph", area: 1 },
          { k: "quote", t: "trarea", label: "Summary sentence (under the gallery)", req: 1, hint: "A factual sentence about what the company does, not a slogan." }] },
        { title: "Capabilities", fields: [
          { k: "activities", t: "list", label: "Capabilities (4 recommended)", item: "Capability", add: "Add a capability",
            blank: function () { return { icon: "layers", title: T(), text: T() }; },
            title: function (a) { return L(a.title); },
            fields: [{ k: "icon", t: "icon", label: "Icon" }, { k: "title", t: "tr", label: "Title", req: 1 }, { k: "text", t: "trarea", label: "Description" }] }] }
      ]
    },
    products: {
      label: "Products", one: "Product", add: "New product", key: "id", icon: "box", group: "content",
      desc: "Catalogue of the home page and of the company pages.",
      title: function (p) { return L(p.name); }, alt: function (p) { return A(p.name); },
      sub: function (p) { return label(famOpts, p.family) + " · " + label(coOpts, p.company); },
      img: function (p) { return p.img; }, contain: true,
      link: function () { return "../index.html#products"; },
      blank: function () { return { id: "", name: T(), family: (st.site.families[0] || {}).id || "", company: (st.site.companies[0] || {}).slug || "", img: "", form: T(), text: T(), uses: { en: [""], fa: [""] }, specs: [] }; },
      groups: [
        { title: "Identity", fields: [
          { k: "name", t: "tr", label: "Product name", req: 1 },
          { k: "id", t: "id", label: "Identifier", from: "name" },
          { k: "family", t: "select", label: "Family", opts: famOpts, req: 1 },
          { k: "company", t: "select", label: "Supplying company", opts: coOpts, req: 1 },
          { k: "img", t: "image", label: "Product photo", folder: "products", kind: "product", contain: 1, req: 1, hint: "Ideally on a white or transparent background." }] },
        { title: "Product sheet", fields: [
          { k: "form", t: "tr", label: "Form / presentation", req: 1 },
          { k: "text", t: "trarea", label: "Description", req: 1 },
          { k: "uses", t: "trlist", label: "Uses", item: "Use", add: "Add a use" },
          { k: "specs", t: "list", label: "Technical specifications", item: "Specification", add: "Add a specification",
            hint: "Indicative values. The first two are shown on the product card, all of them in the detailed sheet.",
            blank: function () { return { label: T(), value: T() }; },
            title: function (x) { return (L(x.label) || "…") + ": " + (L(x.value) || "…"); },
            fields: [{ k: "label", t: "tr", label: "Specification", req: 1, hint: "E.g. “Total iron”." },
                     { k: "value", t: "tr", label: "Value", req: 1, hint: "E.g. “≥ 65 %”." }] }] }
      ]
    },
    projects: {
      label: "Projects", one: "Project", add: "New project", key: "id", icon: "flag", group: "content",
      desc: "Projects shown on the map (atlas) and on the company pages.",
      title: function (p) { return L(p.name); }, alt: function (p) { return A(p.name); },
      sub: function (p) { return label(siteOpts, p.site).split(" — ")[0] + " · " + label(areaOpts, p.area); },
      img: function (p) { return p.img; },
      link: function () { return "../index.html#projects"; },
      blank: function () { return { id: "", name: T(), site: (st.site.sites[0] || {}).id || "", area: (st.site.areas[0] || {}).id || "", company: null, img: "", text: T() }; },
      groups: [
        { title: "Project", fields: [
          { k: "name", t: "tr", label: "Project name", req: 1 },
          { k: "id", t: "id", label: "Identifier", from: "name" },
          { k: "site", t: "select", label: "Site (place on the map)", opts: siteOpts, req: 1, hint: "For a new place, create a site first." },
          { k: "area", t: "select", label: "Category", opts: areaOpts, req: 1 },
          { k: "company", t: "select", label: "Company", opts: coOpts, empty: "None (MABNA Holding)" },
          { k: "img", t: "image", label: "Photo", folder: "uploads", kind: "photo", req: 1 },
          { k: "text", t: "trarea", label: "Description", req: 1 }] }
      ]
    },
    sites: {
      label: "Sites", one: "Site", add: "New site", key: "id", icon: "pin", group: "content",
      desc: "Places shown on the map of Iran. A site groups one or more projects.",
      title: function (s) { return L(s.name); }, alt: function (s) { return A(s.name); },
      sub: function (s) { return provName(s.province) + " · " + Number(s.lat).toFixed(2) + ", " + Number(s.lon).toFixed(2); },
      blank: function () { return { id: "", name: T(), province: "Isfahan", lat: 32.65, lon: 51.67 }; },
      groups: [
        { title: "Place", fields: [
          { k: "name", t: "tr", label: "Place name", req: 1 },
          { k: "id", t: "id", label: "Identifier", from: "name" },
          { k: "province", t: "select", label: "Province", opts: provOpts, req: 1, hint: "Provinces that have a site are highlighted on the map." },
          { k: "", t: "coords", label: "Coordinates (decimal degrees)" }] }
      ]
    },
    stats: {
      label: "Key figures", one: "Key figure", inline: true,
      title: function (s) { return num(s.value) + (s.suffix || "") + " " + L(s.label); },
      blank: function () { return { value: 0, suffix: "", label: T() }; },
      fields: [{ k: "value", t: "number", label: "Value", req: 1 }, { k: "suffix", t: "text", label: "Suffix (e.g. +)" }, { k: "label", t: "tr", label: "Label", req: 1 }]
    },
    hero_slides: {
      label: "Hero slides", one: "Slide", inline: true,
      title: function (s) { return label(bizOpts, s.business) + (L(s.title) ? " — " + L(s.title) : ""); },
      blank: function () { return { business: (st.site.businesses[0] || {}).id || "", img: "", title: T(), text: T() }; },
      fields: [{ k: "business", t: "select", label: "Business area shown", opts: bizOpts, req: 1 }, { k: "img", t: "image", label: "Full-screen photo", folder: "uploads", kind: "photo", req: 1 },
               { k: "title", t: "tr", label: "Slide title", hint: "Empty: the headline of the business area is used." },
               { k: "text", t: "trarea", label: "Text under the title", hint: "Empty: the description of the business area is used." }]
    },
    pillars: {
      label: "Pillars (About section)", one: "Pillar", inline: true,
      title: function (p) { return L(p.title); },
      blank: function () { return { icon: "layers", title: T(), text: T() }; },
      fields: [{ k: "icon", t: "icon", label: "Icon" }, { k: "title", t: "tr", label: "Title", req: 1 }, { k: "text", t: "trarea", label: "Text", req: 1 }]
    },
    gallery: {
      label: "Gallery photos", one: "Photo", key: "id", inline: true,
      desc: "Photos that each company can show in its gallery (Images section of the company).",
      title: function (g) { return L(g.label); },
      blank: function () { return { id: "", img: "", label: T() }; },
      fields: [{ k: "label", t: "tr", label: "Caption", req: 1 }, { k: "id", t: "id", label: "Identifier", from: "label" }, { k: "img", t: "image", label: "Photo", folder: "uploads", kind: "photo", req: 1 }]
    },
    families: {
      label: "Product families", one: "Family", key: "id", inline: true,
      desc: "Filters of the product catalogue.",
      title: function (f) { return L(f.label); },
      blank: function () { return { id: "", label: T() }; },
      fields: [{ k: "label", t: "tr", label: "Name", req: 1 }, { k: "id", t: "id", label: "Identifier", from: "label" }]
    },
    areas: {
      label: "Project categories", one: "Category", key: "id", inline: true,
      desc: "Filters of the project map.",
      title: function (a) { return L(a.label); },
      blank: function () { return { id: "", label: T() }; },
      fields: [{ k: "label", t: "tr", label: "Name", req: 1 }, { k: "id", t: "id", label: "Identifier", from: "label" }]
    },
    provinces: {
      label: "Persian province names", one: "Province", key: "name", inline: true,
      desc: "Name shown on the map of the Persian version for each province that has a site.",
      title: function (p) { return lang === "fa" && p.fa ? p.fa : p.name; },
      blank: function () { return { name: "", fa: "" }; },
      fields: [{ k: "name", t: "select", label: "Province", opts: function () { return st.meta.provinces.map(function (p) { return [p, p]; }); }, req: 1 }, { k: "fa", t: "text", label: "Persian name", fa: 1, req: 1 }]
    },
    map_labels: {
      label: "Seas and neighbouring countries (Persian)", one: "Label", inline: true,
      desc: "Map labels in the Persian version.",
      title: function (m) { return lang === "fa" && m.fa ? m.fa : m.en; },
      blank: function () { return { group: "countries", en: "", fa: "" }; },
      fields: [{ k: "group", t: "select", label: "Type", opts: function () { return [["seas", t("Sea")], ["countries", t("Country")]]; } }, { k: "en", t: "text", label: "Name on the map (English)", req: 1 }, { k: "fa", t: "text", label: "Persian name", fa: 1, req: 1 }]
    }
  };
  var REFS = [
    ["products", "company", "companies"], ["projects", "company", "companies", "opt"], ["projects", "site", "sites"],
    ["projects", "area", "areas"], ["products", "family", "families"], ["hero_slides", "business", "businesses"],
    ["companies", "areas", "businesses", "multi"], ["companies", "panels", "gallery", "multi"], ["provinces", "name", null]
  ];

  /* ================================================================ validation */
  var ARABIC = /[\u064a\u0643]/;
  function validate() {
    /* every issue: where (what), text (the problem), route (where to fix it) */
    var out = [], d = st.site;
    function push(lvl, where, text, route) { out.push({ lvl: lvl, msg: where ? where + ": " + text : text, short: text, route: route }); }
    function E(where, text, route) { push("e", where, text, route); }
    function W(where, text, route) { push("w", where, text, route); }
    function trv(v, where, route, req) {
      if (!v || typeof v !== "object") { E(where, t("text missing"), route); return; }
      var en = Array.isArray(v.en) ? v.en.join("").trim() : String(v.en || "").trim();
      var fa = Array.isArray(v.fa) ? v.fa.join("").trim() : String(v.fa || "").trim();
      if (req && !en) E(where, t("the English text is empty"), route);
      if (en && !fa) W(where, t("no Persian translation (the English is shown)"), route);
      if (ARABIC.test(JSON.stringify(v.fa || ""))) E(where, t("Arabic letters ي or ك in the Persian"), route);
    }
    function img(p, where, route) {
      if (!p) E(where, t("no image"), route);
      else if (!imageExists(p)) E(where, t("the image {path} does not exist", { path: p }), route);
    }
    function ids(coll) {
      var seen = {}, cfgc = C[coll];
      (d[coll] || []).forEach(function (it, i) {
        var k = it[cfgc.key], route = cfgc.inline ? "#/list/" + coll : "#/c/" + coll + "/" + i;
        if (cfgc.key !== "name" && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(k || "")) E(t(cfgc.label) + " #" + num(i + 1), t("invalid identifier {id} (lowercase letters, digits and hyphens)", { id: q(k || "") }), route);
        if (k && seen[k]) E(t(cfgc.label), t("the identifier {id} is used twice", { id: q(k) }), route);
        seen[k] = 1;
      });
      return seen;
    }
    function nm(tpl, v) { return t(tpl, { name: q(v || t("Untitled")) }); }
    function nr(tpl, i) { return t(tpl, { n: i + 1 }); }
    trv(d.site.name, t("Site name"), "#/general", 1);
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.site.email || "")) E("", t("Invalid site email address"), "#/general");
    if (!/^https?:\/\/\S+$/.test(d.site.url || "")) E("", t("Invalid site address (https://…)"), "#/general");
    var biz = ids("businesses"), cos = ids("companies"), sites = ids("sites"), areas = ids("areas"), fam = ids("families"), gal = ids("gallery");
    ids("products"); ids("projects");
    if (!d.businesses.length) E("", t("At least one business area is needed"), "#/c/businesses");
    if (!d.companies.length) E("", t("At least one company is needed"), "#/c/companies");
    if (!d.hero_slides.length) E("", t("At least one slide is needed"), "#/home");
    d.businesses.forEach(function (b, i) {
      var r = "#/c/businesses/" + i, n = nm("Business area {name}", L(b.name) || b.id);
      ["name", "verb", "title", "text"].forEach(function (k) { trv(b[k], n, r, 1); });
      img(b.img, n, r);
    });
    d.stats.forEach(function (s, i) {
      trv(s.label, nr("Key figure #{n}", i), "#/general", 1);
      if (typeof s.value !== "number" || isNaN(s.value)) E(nr("Key figure #{n}", i), t("the value must be a number"), "#/general");
    });
    d.hero_slides.forEach(function (s, i) {
      if (!biz[s.business]) E(nr("Slide #{n}", i), t("unknown business area"), "#/home");
      img(s.img, nr("Slide #{n}", i), "#/home");
      if (s.title) trv(s.title, nr("Slide #{n} (title)", i), "#/home", 0);
      if (s.text) trv(s.text, nr("Slide #{n} (text)", i), "#/home", 0);
    });
    d.pillars.forEach(function (p, i) { trv(p.title, nr("Pillar #{n}", i), "#/home", 1); trv(p.text, nr("Pillar #{n}", i), "#/home", 1); });
    d.gallery.forEach(function (g) { var n = nm("Gallery photo {name}", g.id); trv(g.label, n, "#/list/gallery", 1); img(g.img, n, "#/list/gallery"); });
    d.families.forEach(function (f) { trv(f.label, nm("Family {name}", f.id), "#/list/families", 1); });
    d.areas.forEach(function (a) { trv(a.label, nm("Category {name}", a.id), "#/list/areas", 1); });
    d.sites.forEach(function (s, i) {
      var r = "#/c/sites/" + i, n = nm("Site {name}", L(s.name) || s.id);
      trv(s.name, n, r, 1);
      if (st.meta.provinces.length && st.meta.provinces.indexOf(s.province) < 0) E(n, t("province unknown on the map"), r);
      if (!(s.lat >= 24 && s.lat <= 40 && s.lon >= 44 && s.lon <= 64)) E(n, t("coordinates outside Iran"), r);
      if (!d.provinces.some(function (p) { return p.name === s.province && p.fa; })) W(n, t("the province {p} has no Persian name", { p: s.province }), "#/list/provinces");
    });
    d.companies.forEach(function (c, i) {
      var r = "#/c/companies/" + i, n = nm("Company {name}", L(c.name) || c.slug);
      ["name", "region", "tagline", "lead", "intro", "quote"].forEach(function (k) { trv(c[k], n, r, 1); });
      trv(c.about, t("{where} (overview)", { where: n }), r, 0);
      img(c.cover, t("{where} (photo)", { where: n }), r); img(c.logo, t("{where} (logo)", { where: n }), r);
      if (!c.areas.length) E(n, t("choose at least one business area"), r);
      c.areas.forEach(function (a) { if (!biz[a]) E(n, t("unknown business area {id}", { id: q(a) }), r); });
      c.panels.forEach(function (g) { if (!gal[g]) E(n, t("unknown gallery photo {id}", { id: q(g) }), r); });
      c.activities.forEach(function (a, k) { trv(a.title, t("{where} (capability {n})", { where: n, n: k + 1 }), r, 1); });
    });
    d.products.forEach(function (p, i) {
      var r = "#/c/products/" + i, n = nm("Product {name}", L(p.name) || p.id);
      ["name", "form", "text"].forEach(function (k) { trv(p[k], n, r, 1); });
      trv(p.uses, t("{where} (uses)", { where: n }), r, 0);
      (p.specs || []).forEach(function (x, k) { trv(x.label, t("{where} (specification {n})", { where: n, n: k + 1 }), r, 1); trv(x.value, t("{where} (value {n})", { where: n, n: k + 1 }), r, 1); });
      if (!fam[p.family]) E(n, t("unknown family"), r);
      if (!cos[p.company]) E(n, t("unknown company"), r);
      img(p.img, n, r);
    });
    d.projects.forEach(function (p, i) {
      var r = "#/c/projects/" + i, n = nm("Project {name}", L(p.name) || p.id);
      trv(p.name, n, r, 1); trv(p.text, n, r, 1);
      if (!sites[p.site]) E(n, t("unknown site"), r);
      if (!areas[p.area]) E(n, t("unknown category"), r);
      if (p.company && !cos[p.company]) E(n, t("unknown company"), r);
      img(p.img, n, r);
    });
    d.provinces.forEach(function (p) { if (ARABIC.test(p.fa || "")) E(t("Province {name}", { name: p.name }), t("Arabic letters ي or ك"), "#/list/provinces"); });
    d.map_labels.forEach(function (m) { if (ARABIC.test(m.fa || "")) E(nm("Map {name}", m.en), t("Arabic letters ي or ك"), "#/list/map_labels"); });
    /* interface texts: placeholders and markup must survive the translation */
    Object.keys(st.ui.en).forEach(function (k) {
      flatUi(k).forEach(function (p) {
        var en = getAt(st.ui, "en." + p), fa = getAt(st.ui, "fa." + p), w = nm("Interface text {name}", p), r = "#/ui?q=" + encodeURIComponent(p);
        if (typeof en !== "string") return;
        if (!fa) { W(w, t("no Persian"), r); return; }
        if (ARABIC.test(fa)) E(w, t("Arabic letters ي or ك"), r);
        var need = en.match(/\{[a-z_]+\}/g) || [];
        need.forEach(function (tok) { if (fa.indexOf(tok) < 0) E(w, t("the Persian must contain {tok}", { tok: tok }), r); });
      });
    });
    return out;
  }
  function imageExists(p) {
    if (st.uploads[p]) return true;
    if (st.deletes["assets/img/" + p]) return false;
    return st.images.indexOf("assets/img/" + p) >= 0;
  }
  function flatUi(k) {
    var v = st.ui.en[k];
    if (Array.isArray(v)) return v.map(function (_, i) { return k + "." + i; });
    if (v && typeof v === "object") return Object.keys(v).map(function (s) { return k + "." + s; });
    return [k];
  }

  /* ================================================================ changes */
  function changes() {
    var out = [], a = st.base.site, b = st.site;
    function name(coll, it) { var f = C[coll] && C[coll].title; try { return (f ? f(it) : "") || it[C[coll].key] || t("Untitled"); } catch (e) { return t("Untitled"); } }
    if (!same(a.site, b.site)) out.push(["mod", t("General information")]);
    Object.keys(C).forEach(function (coll) {
      var cc = C[coll], A = a[coll] || [], B = b[coll] || [];
      if (same(A, B)) return;
      if (!cc.key) { out.push(["mod", t(cc.label)]); return; }
      var mapA = {}, mapB = {};
      A.forEach(function (x) { mapA[x[cc.key]] = x; });
      B.forEach(function (x) { mapB[x[cc.key]] = x; });
      B.forEach(function (x) {
        var k = x[cc.key];
        if (!mapA[k]) out.push(["add", t(cc.one) + ": " + name(coll, x)]);
        else if (!same(mapA[k], x)) out.push(["mod", t(cc.one) + ": " + name(coll, x)]);
      });
      A.forEach(function (x) { if (!mapB[x[cc.key]]) out.push(["del", t(cc.one) + ": " + name(coll, x)]); });
      var orderA = A.map(function (x) { return x[cc.key]; }).filter(function (k) { return mapB[k]; });
      var orderB = B.map(function (x) { return x[cc.key]; }).filter(function (k) { return mapA[k]; });
      if (orderA.join() !== orderB.join()) out.push(["mod", t("{label}: new order", { label: t(cc.label) })]);
    });
    if (!same(st.ui, st.base.ui)) {
      var n = 0;
      ["en", "fa"].forEach(function (l) {
        Object.keys(st.ui[l]).forEach(function (k) { if (!same(st.ui[l][k], (st.base.ui[l] || {})[k])) n++; });
      });
      out.push(["mod", plural(n, "Interface texts ({n} text)", "Interface texts ({n} texts)")]);
    }
    Object.keys(st.uploads).forEach(function (p) { out.push(["add", t("Image") + ": " + p]); });
    Object.keys(st.deletes).forEach(function (p) { out.push(["del", t("Image") + ": " + p.replace("assets/img/", "")]); });
    return out;
  }

  /* ================================================================ UI chrome */
  function toast(msg, kind) {
    var el = document.createElement("div");
    el.className = "toast" + (kind ? " toast--" + kind : "");
    el.textContent = msg;
    $("#toasts").appendChild(el);
    setTimeout(function () { el.style.opacity = "0"; el.style.transition = "opacity .4s"; }, kind === "err" ? 6000 : 3200);
    setTimeout(function () { el.remove(); }, kind === "err" ? 6500 : 3700);
  }
  function loading(on, text) { $("#loading").hidden = !on; if (text) $("#loadingText").textContent = text; }
  function dialog(html, opt) {
    opt = opt || {};
    var dlg = $("#dialog"), form = $("#dialogForm");
    dlg.classList.toggle("dialog--wide", !!opt.wide);
    form.innerHTML = html;
    return new Promise(function (res) {
      function done() { dlg.removeEventListener("close", done); res(dlg.returnValue); }
      dlg.returnValue = "";
      dlg.addEventListener("close", done);
      dlg.showModal();
      if (opt.onOpen) opt.onOpen(form, dlg);
    });
  }
  function confirmBox(title, body, ok, danger) {
    return dialog('<h2>' + esc(title) + '</h2><div class="dialog__body">' + body + '</div><div class="dialog__actions">' +
      '<button class="btn" value="cancel">' + esc(t("Cancel")) + '</button><button class="btn ' + (danger ? "btn--danger" : "btn--primary") + '" value="ok">' + esc(ok) + "</button></div>")
      .then(function (v) { return v === "ok"; });
  }
  function updateChrome() {
    var n = isDirty() ? changes().length : 0, b = $("#changeCount");
    b.hidden = !n; b.textContent = n;
    $$(".side__nav a").forEach(function (a) { a.classList.toggle("is-active", location.hash.indexOf(a.getAttribute("href")) === 0 && (a.getAttribute("href") !== "#/" || location.hash === "#/" || location.hash === "")); });
  }
  function changed(rerender) {
    saveDraft();
    updateChrome();
    if (rerender) render();
  }

  function navHtml() {
    var d = st.site;
    function a(href, icon, text, n) { return '<a href="' + href + '">' + svg(icon) + "<span>" + esc(t(text)) + "</span>" + (n != null ? '<span class="n">' + num(n) + "</span>" : "") + "</a>"; }
    function g(text) { return '<p class="side__group">' + esc(t(text)) + "</p>"; }
    return g("Workspace") + a("#/", "home", "Dashboard") + a("#/publish", "send", "Publish") +
      g("Content") + a("#/general", "gear", "General") + a("#/home", "slides", "Home page") +
      a("#/c/businesses", "chain", "Business areas", d.businesses.length) + a("#/c/companies", "building", "Companies", d.companies.length) +
      a("#/c/products", "box", "Products", d.products.length) + a("#/c/projects", "flag", "Projects", d.projects.length) +
      a("#/c/sites", "pin", "Sites", d.sites.length) +
      g("Lists") + a("#/list/gallery", "images", "Gallery photos", d.gallery.length) +
      a("#/list/families", "tag", "Product families", d.families.length) + a("#/list/areas", "tag", "Project categories", d.areas.length) +
      a("#/geo", "globe", "Persian map") +
      g("Texts and media") + a("#/ui", "text", "Interface texts") + a("#/media", "images", "Media library");
  }
  function crumbs(parts) {
    $("#crumbs").innerHTML = parts.map(function (p, i) {
      return i === parts.length - 1 ? "<b>" + esc(p[0]) + "</b>" : '<a href="' + p[1] + '">' + esc(p[0]) + "</a><i>/</i>";
    }).join("");
    document.title = parts[parts.length - 1][0] + " | " + t("MABNA administration");
  }

  /* ================================================================ images */
  var imgCache = {};
  function imgUrl(p) {
    if (!p) return "";
    if (st.uploads[p]) return st.uploads[p].url || (st.uploads[p].url = URL.createObjectURL(b64ToBlob(st.uploads[p].b64, st.uploads[p].type)));
    return imgCache[p] || "../assets/img/" + p;
  }
  /* an image that is in the repository but not yet on the live site: fetch it through the API */
  document.addEventListener("error", function (e) {
    var el = e.target;
    if (!el || el.tagName !== "IMG" || !el.dataset.img || el.dataset.retry) return;
    el.dataset.retry = "1";
    var p = el.dataset.img;
    gh.rawFile("assets/img/" + p).then(function (blob) {
      imgCache[p] = URL.createObjectURL(blob);
      $$('img[data-img="' + p + '"]').forEach(function (i) { i.src = imgCache[p]; });
    }).catch(function () { /* stays broken: the validation reports it */ });
  }, true);
  function thumb(p, contain) {
    return p ? '<img src="' + esc(imgUrl(p)) + '" data-img="' + esc(p) + '" alt="" loading="lazy"' + (contain ? ' style="object-fit:contain"' : "") + ">" : "";
  }
  function bgThumb(p) { return p ? "background-image:url('" + imgUrl(p).replace(/'/g, "%27") + "')" : ""; }

  /* the colour grade of tools/grade_images.py, applied in the browser */
  function grade(ctx, w, h) {
    var im = ctx.getImageData(0, 0, w, h), a = im.data, SH = [0.047, 0.118, 0.235], HI = [1.0, 0.93, 0.80];
    for (var i = 0; i < a.length; i += 4) {
      var r = a[i] / 255, g = a[i + 1] / 255, b = a[i + 2] / 255;
      var lum = 0.2126 * r + 0.7152 * g + 0.0722 * b, c = [r, g, b];
      var ws = Math.pow(1 - lum, 2.2), wh = Math.pow(lum, 2.4);
      for (var k = 0; k < 3; k++) {
        var v = lum + (c[k] - lum) * 0.88;
        v = v * (1 - 0.22 * ws) + SH[k] * 0.22 * ws;
        v = v * (1 - 0.10 * wh) + v * HI[k] * 0.10 * wh;
        v = Math.min(1, Math.max(0, v));
        v = v + 0.10 * (v - v * v) * (2 * v - 1) * -1 + 0.06 * (v - 0.5) * (1 - Math.abs(2 * v - 1));
        a[i + k] = Math.round(Math.min(1, Math.max(0, v)) * 255);
      }
    }
    ctx.putImageData(im, 0, 0);
  }
  function processImage(file, opt) {
    /* resize, optionally grade, encode as WebP (JPEG/PNG where WebP encoding is missing) */
    if (file.type === "image/svg+xml") {
      return blobToB64(file).then(function (b64) { return { b64: b64, type: "image/svg+xml", ext: "svg" }; });
    }
    var max = opt.kind === "photo" ? 2400 : opt.kind === "product" ? 1400 : 640;
    return createImageBitmap(file).then(function (bmp) {
      var s = Math.min(1, max / Math.max(bmp.width, bmp.height));
      var w = Math.round(bmp.width * s), h = Math.round(bmp.height * s);
      var cv = document.createElement("canvas"); cv.width = w; cv.height = h;
      var ctx = cv.getContext("2d");
      ctx.drawImage(bmp, 0, 0, w, h);
      if (opt.grade) grade(ctx, w, h);
      function enc(type, q) { return new Promise(function (res) { cv.toBlob(res, type, q); }); }
      return enc("image/webp", 0.86).then(function (blob) {
        if (blob && blob.type === "image/webp") return blob;
        return enc(opt.kind === "photo" ? "image/jpeg" : "image/png", 0.88);
      });
    }).then(function (blob) {
      var ext = blob.type === "image/webp" ? "webp" : blob.type === "image/jpeg" ? "jpg" : "png";
      return blobToB64(blob).then(function (b64) { return { b64: b64, type: blob.type, ext: ext, size: blob.size }; });
    });
  }
  function uniquePath(folder, base, ext) {
    var name = slugify(base) || "image", p = folder + "/" + name + "." + ext, n = 2;
    while (imageExists(p) || st.images.indexOf("assets/img/" + p) >= 0) { p = folder + "/" + name + "-" + n + "." + ext; n++; }
    return p;
  }
  function uploadFiles(files, opt) {
    var list = Array.prototype.slice.call(files).filter(function (f) { return /^image\//.test(f.type); });
    if (!list.length) { toast(t("Choose image files (JPEG, PNG, WebP or SVG)."), "err"); return Promise.resolve([]); }
    loading(true, t("Preparing the images…"));
    snapshot();
    var done = [];
    return list.reduce(function (p, f) {
      return p.then(function () {
        return processImage(f, opt).then(function (r) {
          var path = uniquePath(opt.folder, f.name.replace(/\.[^.]+$/, ""), r.ext);
          st.uploads[path] = { b64: r.b64, type: r.type };
          idb.set(path, { b64: r.b64, type: r.type });
          done.push(path);
        });
      });
    }, Promise.resolve()).then(function () {
      loading(false);
      changed(false);
      toast(plural(done.length, "{n} image ready (uploaded when you publish).", "{n} images ready (uploaded when you publish)."), "ok");
      return done;
    }).catch(function (e) {
      loading(false);
      toast(t("This image could not be read: {msg}", { msg: e.message || e }), "err");
      return done;
    });
  }
  function kindFolder(kind) { return kind === "logo" ? "logos" : kind === "product" ? "products" : "uploads"; }
  function pickImage(field, current) {
    /* media library in a dialog; resolves with a path or null */
    var folders = folderList(), cur = { folder: field.folder || "", sel: current || "" };
    function grid() {
      var imgs = allImages().filter(function (p) { return !cur.folder || p.indexOf(cur.folder + "/") === 0; });
      return imgs.length ? imgs.map(function (p) {
        return '<button type="button" class="media__item' + (p === cur.sel ? " is-on" : "") + '" data-pick="' + esc(p) + '"><span class="media__thumb' + (field.contain ? " media__thumb--contain" : "") + '">' + thumb(p) + '</span><span class="media__name">' + esc(p) + "</span></button>";
      }).join("") : '<p class="empty">' + esc(t("No images in this folder.")) + "</p>";
    }
    var html = "<h2>" + esc(t("Choose an image")) + "</h2>" +
      '<div class="tabs" data-tabs>' + ['<button type="button" data-folder="">' + esc(t("All")) + "</button>"].concat(folders.map(function (f) { return '<button type="button" data-folder="' + f + '">' + f + "</button>"; })).join("") + "</div>" +
      '<label class="drop" data-drop><b>' + esc(t("Upload a new image")) + "</b><br>" + esc(t("Drop a file here or click.")) + " " +
      '<input type="file" accept="image/*" hidden data-file></label>' +
      '<label class="check"><input type="checkbox" data-grade ' + (field.kind === "photo" ? "checked" : "") + "> <span>" + esc(t("Apply the MABNA photo grade (photos only)")) + "</span></label>" +
      '<div class="dialog__body"><div class="media" data-grid>' + grid() + "</div></div>" +
      '<div class="dialog__actions"><button class="btn" value="cancel">' + esc(t("Cancel")) + '</button><button class="btn btn--primary" value="ok" data-ok>' + esc(t("Use this image")) + "</button></div>";
    return dialog(html, {
      wide: true,
      onOpen: function (form) {
        function refresh() {
          $("[data-grid]", form).innerHTML = grid();
          $$("[data-folder]", form).forEach(function (b) { b.classList.toggle("is-on", b.dataset.folder === cur.folder); });
          $("[data-ok]", form).disabled = !cur.sel;
        }
        refresh();
        form.addEventListener("click", function (e) {
          var tg = e.target.closest("[data-folder],[data-pick]");
          if (!tg) return;
          if (tg.dataset.pick != null) { cur.sel = tg.dataset.pick; refresh(); }
          else { cur.folder = tg.dataset.folder; refresh(); }
        });
        form.addEventListener("dblclick", function (e) { var tg = e.target.closest("[data-pick]"); if (tg) { cur.sel = tg.dataset.pick; $("#dialog").close("ok"); } });
        var drop = $("[data-drop]", form), input = $("[data-file]", form);
        function up(files) {
          uploadFiles(files, { folder: field.folder || kindFolder(field.kind), kind: field.kind || "photo", grade: $("[data-grade]", form).checked }).then(function (paths) {
            if (paths.length) { cur.folder = paths[0].split("/")[0]; cur.sel = paths[0]; refresh(); }
          });
        }
        input.addEventListener("change", function () { up(input.files); input.value = ""; });
        ["dragenter", "dragover"].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add("is-over"); }); });
        ["dragleave", "drop"].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove("is-over"); }); });
        drop.addEventListener("drop", function (e) { up(e.dataTransfer.files); });
      }
    }).then(function (v) { return v === "ok" ? cur.sel : null; });
  }
  function allImages() {
    var set = {};
    st.images.forEach(function (p) { if (!st.deletes[p]) set[p.replace("assets/img/", "")] = 1; });
    Object.keys(st.uploads).forEach(function (p) { set[p] = 1; });
    return Object.keys(set).sort();
  }
  function folderList() {
    var f = {};
    allImages().forEach(function (p) { if (p.indexOf("/") > 0) f[p.split("/")[0]] = 1; });
    ["uploads", "products", "logos"].forEach(function (x) { f[x] = 1; });
    return Object.keys(f).sort();
  }
  function usesOf(p) {
    var json = JSON.stringify(st.site), n = 0, i = -1, needle = '"' + p + '"';
    while ((i = json.indexOf(needle, i + 1)) >= 0) n++;
    if (/^m\//.test(p) || /^brand\//.test(p)) n++;
    return n;
  }

  /* ================================================================ fields */
  function fid(root, path) { return "f-" + root + "-" + String(path).replace(/[^\w-]/g, "-"); }
  function zw() { return '<button type="button" class="zwnj" data-action="zwnj" title="' + esc(t("Insert a half-space (zero-width non-joiner)")) + '">نیم‌فاصله</button>'; }
  function trHtml(root, path, v, area, req) {
    v = v || T();
    var tag = area ? "textarea" : "input", rows = area ? ' rows="' + (Math.min(8, Math.max(3, Math.ceil(String(v.en || "").length / 70) + 1))) + '"' : "";
    function el(lang) {
      var val = esc(v[lang] || ""), attrs = ' id="' + fid(root, path + "." + lang) + '" data-root="' + root + '" data-p="' + esc(path + "." + lang) + '"' + (lang === "fa" ? ' dir="rtl" lang="fa" data-fa' : ' dir="ltr" lang="en"') + rows;
      return area ? "<textarea" + attrs + ">" + val + "</textarea>" : '<input type="text"' + attrs + ' value="' + val + '">';
    }
    var miss = (v.en && !v.fa) ? '<span class="tr__missing">' + esc(t("translation missing")) + "</span>" : "";
    return '<div class="tr"><div class="tr__col"><span class="tr__lang">' + esc(t("English")) + (req ? ' <span class="req">*</span>' : "") + "</span>" + el("en") + '</div>' +
      '<div class="tr__col tr__col--fa"><span class="tr__lang"><span>فارسی</span>' + zw() + "</span>" + el("fa") + miss + "</div></div>";
  }
  function field(f, item, base, root) {
    root = root || "site";
    var path = f.k === "" ? base : base + "." + f.k, v = f.k === "" ? item : item[f.k];
    var lab = '<span class="field__label">' + esc(t(f.label)) + (f.req ? ' <span class="req">*</span>' : "") + "</span>";
    var hint = f.hint ? '<span class="field__hint">' + esc(t(f.hint)) + "</span>" : "";
    var id = fid(root, path), h;
    switch (f.t) {
      case "tr": case "trarea":
        return '<div class="field">' + lab + trHtml(root, path, v, f.t === "trarea", false) + hint + "</div>";
      case "trlist":
        v = v || { en: [], fa: [] };
        var n = Math.max((v.en || []).length, (v.fa || []).length);
        h = "";
        for (var i = 0; i < n; i++) {
          h += '<div class="sub"><div class="sub__head"><b>' + esc(t(f.item)) + " " + num(i + 1) + "</b>" +
            btnIcon("up", t("Move up"), 'data-action="tl-move" data-d="-1"', i === 0) + btnIcon("down", t("Move down"), 'data-action="tl-move" data-d="1"', i === n - 1) +
            btnIcon("trash", t("Delete"), 'data-action="tl-del"') + "</div>" +
            '<div data-tl="' + esc(path) + '" data-i="' + i + '" data-root="' + root + '">' + trHtml(root, path + "", { en: (v.en || [])[i], fa: (v.fa || [])[i] }, f.area, false).replace(/data-p="([^"]*)\.(en|fa)"/g, function (m, pth, l) { return 'data-p="' + pth + "." + l + "." + i + '"'; }).replace(/id="([^"]*)"/g, function (m, x) { return 'id="' + x + "-" + i + '"'; }) + "</div></div>";
        }
        return '<div class="field">' + lab + hint + '<div class="strlist">' + h + '</div><div><button type="button" class="btn btn--sm" data-action="tl-add" data-root="' + root + '" data-tl="' + esc(path) + '">' + svg("plus") + " " + esc(t(f.add)) + "</button></div></div>";
      case "text": case "email": case "url":
        return '<label class="field" for="' + id + '">' + lab + '<input type="' + (f.t === "text" ? "text" : f.t) + '" id="' + id + '" data-root="' + root + '" data-p="' + esc(path) + '" value="' + esc(v) + '"' + (f.fa ? ' dir="rtl" lang="fa" data-fa' : ' dir="ltr"') + ">" + hint + "</label>";
      case "number":
        return '<label class="field" for="' + id + '">' + lab + '<input type="number" step="any" id="' + id + '" data-root="' + root + '" data-p="' + esc(path) + '" data-num dir="ltr" value="' + esc(v) + '">' + hint + "</label>";
      case "id":
        return '<label class="field" for="' + id + '">' + lab + '<input type="text" class="mono" id="' + id + '" data-root="' + root + '" data-p="' + esc(path) + '" data-id="' + esc(f.from || "") + '" value="' + esc(v) + '" dir="ltr" spellcheck="false" autocomplete="off">' + hint + "</label>";
      case "select":
        var opts = f.opts(), known = opts.some(function (o) { return o[0] === v; });
        return '<label class="field" for="' + id + '">' + lab + '<select id="' + id + '" data-root="' + root + '" data-p="' + esc(path) + '"' + (f.empty ? " data-nullable" : "") + ">" +
          (f.empty ? '<option value="">' + esc(t(f.empty)) + "</option>" : "") +
          (!known && v ? '<option value="' + esc(v) + '" selected>⚠ ' + esc(v) + " " + esc(t("(not found)")) + "</option>" : "") +
          opts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === v ? " selected" : "") + ">" + esc(o[1]) + "</option>"; }).join("") + "</select>" + hint + "</label>";
      case "multi":
        v = v || [];
        return '<div class="field">' + lab + '<div class="multi" data-multi="' + esc(path) + '" data-root="' + root + '">' + f.opts().map(function (o) {
          return '<label><input type="checkbox" value="' + esc(o[0]) + '"' + (v.indexOf(o[0]) >= 0 ? " checked" : "") + ">" + (f.thumbs && o[2] ? thumb(o[2]) : "") + "<span>" + esc(o[1]) + "</span></label>";
        }).join("") + "</div>" + hint + "</div>";
      case "image":
        return '<div class="field">' + lab + '<div class="img-field"><span class="img-field__thumb' + (f.contain ? " img-field__thumb--contain" : "") + '" style="' + bgThumb(v) + '"></span>' +
          '<div class="img-field__info"><span class="img-field__path">' + (v ? esc(v) : esc(t("No image"))) + (v && !imageExists(v) ? " — " + esc(t("not found")) : "") + '</span><div class="img-field__btns">' +
          '<button type="button" class="btn btn--sm" data-action="img-pick" data-root="' + root + '" data-p="' + esc(path) + '" data-f="' + esc(JSON.stringify({ folder: f.folder, kind: f.kind, contain: f.contain })) + '">' + esc(t("Choose…")) + "</button>" +
          '<label class="btn btn--sm">' + svg("upload") + " " + esc(t("Upload")) + '<input type="file" accept="image/*" hidden data-upload data-root="' + root + '" data-p="' + esc(path) + '" data-f="' + esc(JSON.stringify({ folder: f.folder, kind: f.kind })) + '"></label>' +
          "</div></div></div>" + hint + "</div>";
      case "icon":
        return '<div class="field">' + lab + '<div class="icon-pick"><span class="icon-pick__cur">' + iconSvg(v) + '</span><span class="mono">' + esc(v) + '</span><button type="button" class="btn btn--sm" data-action="icon-pick" data-root="' + root + '" data-p="' + esc(path) + '">' + esc(t("Change")) + "</button></div></div>";
      case "coords":
        return '<div class="field">' + lab + '<div class="coords">' +
          '<label class="field" style="margin:0"><span class="field__hint">' + esc(t("Latitude (N)")) + '</span><input type="number" dir="ltr" step="0.0001" data-root="' + root + '" data-p="' + esc(base + ".lat") + '" data-num value="' + esc(item.lat) + '"></label>' +
          '<label class="field" style="margin:0"><span class="field__hint">' + esc(t("Longitude (E)")) + '</span><input type="number" dir="ltr" step="0.0001" data-root="' + root + '" data-p="' + esc(base + ".lon") + '" data-num value="' + esc(item.lon) + '"></label>' +
          '<a class="btn btn--sm" target="_blank" rel="noopener" href="https://www.openstreetmap.org/?mlat=' + encodeURIComponent(item.lat) + "&mlon=" + encodeURIComponent(item.lon) + '#map=9/' + encodeURIComponent(item.lat) + "/" + encodeURIComponent(item.lon) + '">' + svg("ext") + " " + esc(t("View")) + "</a></div>" +
          '<span class="field__hint">' + esc(t("Tip: on OpenStreetMap, a right-click and “Show address” give the coordinates of a place.")) + "</span></div>";
      case "list":
        v = v || [];
        h = v.map(function (it, i) {
          return '<div class="sub"><div class="sub__head"><b>' + esc((f.title && f.title(it)) || (t(f.item) + " " + num(i + 1))) + "</b>" +
            btnIcon("up", t("Move up"), 'data-action="move" data-root="' + root + '" data-coll="' + esc(path) + '" data-i="' + i + '" data-d="-1"', i === 0) +
            btnIcon("down", t("Move down"), 'data-action="move" data-root="' + root + '" data-coll="' + esc(path) + '" data-i="' + i + '" data-d="1"', i === v.length - 1) +
            btnIcon("trash", t("Delete"), 'data-action="sub-del" data-root="' + root + '" data-coll="' + esc(path) + '" data-i="' + i + '"') + "</div>" +
            f.fields.map(function (sf) { return field(sf, it, path + "." + i, root); }).join("") + "</div>";
        }).join("");
        return '<div class="field">' + lab + hint + h + '<div><button type="button" class="btn btn--sm" data-action="sub-add" data-root="' + root + '" data-coll="' + esc(path) + '">' + svg("plus") + " " + esc(t(f.add)) + "</button></div></div>";
    }
    return "";
  }
  var SUBLISTS = {};
  function btnIcon(icon, title, attrs, disabled) {
    return '<button type="button" class="btn btn--icon btn--ghost" title="' + esc(title) + '" aria-label="' + esc(title) + '" ' + attrs + (disabled ? " disabled" : "") + ">" + svg(icon) + "</button>";
  }
  function iconSvg(name) {
    var s = st.meta.icons[name];
    return s ? '<svg viewBox="0 0 24 24" aria-hidden="true">' + s + "</svg>" : "";
  }

  /* ================================================================ views */
  var view = $("#view");
  function issuesFor(route) { return validate().filter(function (x) { return x.route === route; }); }

  function vDashboard() {
    crumbs([[t("Dashboard"), "#/"]]);
    var d = st.site, issues = validate(), errs = issues.filter(function (x) { return x.lvl === "e"; }), warns = issues.filter(function (x) { return x.lvl === "w"; });
    var ch = isDirty() ? changes() : [];
    var tiles = [["#/c/companies", d.companies.length, "Companies"], ["#/c/products", d.products.length, "Products"], ["#/c/projects", d.projects.length, "Projects"],
      ["#/c/sites", d.sites.length, "Sites on the map"], ["#/c/businesses", d.businesses.length, "Business areas"], ["#/media", allImages().length, "Images"]];
    view.innerHTML =
      '<div class="hero-card"><div class="welcome"><h1>' + esc(t("Site administration")) + "</h1><p>" + esc(t("Edit the texts, companies, products, projects and images, in English and in Persian. Nothing goes online until you publish.")) + "</p>" +
      '<div class="view__tools"><a class="btn btn--brass" href="#/publish">' + svg("send") + " " + esc(t("Publish")) + (ch.length ? " (" + num(ch.length) + ")" : "") + '</a><a class="btn" href="../index.html" target="_blank" rel="noopener">' + svg("ext") + " " + esc(t("View the site")) + '</a><a class="btn" href="../fa/index.html" target="_blank" rel="noopener">' + svg("ext") + " " + esc(t("Persian version")) + "</a></div></div>" +
      '<div class="panel" style="margin:0"><h2 style="margin-bottom:14px">' + esc(t("Status")) + "</h2>" +
      (ch.length ? '<div class="status status--warn"><div><b>' + esc(plural(ch.length, "{n} unpublished change", "{n} unpublished changes")) + "</b>" + esc(t("Saved in this browser.")) + ' <a href="#/publish">' + esc(t("Publish now")) + "</a></div></div>"
        : '<div class="status status--ok"><div><b>' + esc(t("Everything is published")) + "</b>" + esc(t("The content shown matches the repository.")) + "</div></div>") +
      '<div id="runStatus"></div>' +
      (errs.length ? '<div class="status status--err"><div><b>' + esc(plural(errs.length, "{n} error to fix", "{n} errors to fix")) + "</b>" + esc(t("Publishing is blocked until they are fixed.")) + "</div></div>" : "") +
      "</div></div>" +
      '<div class="stats">' + tiles.map(function (x) { return '<a class="stat" href="' + x[0] + '"><b>' + num(x[1]) + "</b><span>" + esc(t(x[2])) + "</span></a>"; }).join("") + "</div>" +
      (errs.length || warns.length ? '<div class="panel"><div class="panel__head"><h2>' + esc(t("Things to check")) + '</h2><span class="field__hint">' + esc(plural(errs.length, "{n} error", "{n} errors")) + " · " + esc(plural(warns.length, "{n} warning", "{n} warnings")) + '</span></div><ul class="issues">' +
        errs.concat(warns).slice(0, 60).map(function (x) { return '<li class="' + x.lvl + '"><span>' + esc(x.lvl === "e" ? t("Error") : t("To translate")) + "</span><a href=\"" + esc(x.route) + '">' + esc(x.msg) + "</a></li>"; }).join("") + "</ul></div>" : "") +
      '<div class="panel"><h2 style="margin-bottom:10px">' + esc(t("How it works")) + '</h2><ol style="margin:0;padding-inline-start:20px;color:var(--ink-2);display:grid;gap:6px">' +
      "<li>" + esc(t("Edit the content in the sections on the side. Every text has an English and a Persian version.")) + "</li>" +
      "<li>" + esc(t("Your changes are kept in this browser, even if you close the page.")) + "</li>" +
      "<li>" + t("Click {publish}: the content is saved to GitHub, the site is rebuilt automatically (about one minute), then put online by the host.", { publish: "<b>" + esc(t("Publish")) + "</b>" }) + "</li></ol></div>";
    runStatus($("#runStatus"));
  }

  function runStatus(box) {
    if (!box) return;
    gh.runs().then(function (r) {
      var run = (r.workflow_runs || []).filter(function (x) { return /build/i.test(x.name || ""); })[0];
      st.lastRun = run || null;
      if (!run) { box.innerHTML = '<div class="status"><div><b>' + esc(t("Automatic rebuild")) + "</b>" + esc(t("No recent rebuild.")) + "</div></div>"; return; }
      var link = ' <a href="' + esc(run.html_url) + '" target="_blank" rel="noopener">' + esc(t("Details")) + "</a>";
      if (run.status !== "completed") box.innerHTML = '<div class="status status--run"><span class="spin"></span><div><b>' + esc(t("Rebuilding the site…")) + "</b>" + esc(t("Started {date}", { date: fmtDate(run.created_at) })) + link + "</div></div>";
      else if (run.conclusion === "success") box.innerHTML = '<div class="status status--ok"><div><b>' + esc(t("Last rebuild succeeded")) + "</b>" + esc(fmtDate(run.updated_at)) + link + "</div></div>";
      else box.innerHTML = '<div class="status status--err"><div><b>' + esc(t("The last rebuild failed")) + "</b>" + esc(fmtDate(run.updated_at)) + link + "</div></div>";
    }).catch(function () { box.innerHTML = '<div class="status"><div><b>' + esc(t("Automatic rebuild")) + "</b>" + esc(t("Status unavailable (the token has no “Actions” access).")) + "</div></div>"; });
  }

  function vGeneral() {
    crumbs([[t("General"), "#/general"]]);
    var s = st.site.site;
    view.innerHTML = '<div class="view__head"><div><h1>' + esc(t("General")) + "</h1><p>" + esc(t("Name, contact details and key figures of the group.")) + "</p></div></div>" +
      '<div class="panel"><h3>' + esc(t("The group")) + "</h3>" + field({ k: "name", t: "tr", label: "Group name", req: 1 }, s, "site") +
      '<div class="grid3">' + field({ k: "email", t: "email", label: "Contact email", req: 1, hint: "Receives the messages of the contact form." }, s, "site") +
      field({ k: "domain", t: "text", label: "Domain name" }, s, "site") + field({ k: "url", t: "url", label: "Site address", req: 1, hint: "For Google and for sharing." }, s, "site") + "</div></div>" +
      inlineList("stats");
  }
  function vHome() {
    crumbs([[t("Home page"), "#/home"]]);
    view.innerHTML = '<div class="view__head"><div><h1>' + esc(t("Home page")) + "</h1><p>" + t("Hero slides and pillars. The titles and paragraphs of the sections are edited in {link}.", { link: '<a href="#/ui">' + esc(t("Interface texts")) + "</a>" }) + "</p></div>" +
      '<div class="view__tools"><a class="btn" href="../index.html" target="_blank" rel="noopener">' + svg("ext") + " " + esc(t("View the page")) + "</a></div></div>" +
      inlineList("hero_slides") + inlineList("pillars");
  }
  function inlineList(coll) {
    var cc = C[coll], items = st.site[coll];
    return '<div class="panel"><div class="panel__head"><div><h2>' + esc(t(cc.label)) + "</h2></div>" +
      '<button type="button" class="btn btn--sm" data-action="add" data-coll="' + coll + '">' + svg("plus") + " " + esc(t("Add")) + "</button></div>" +
      (cc.desc ? '<p class="panel__sub">' + esc(t(cc.desc)) + "</p>" : "") +
      (items.length ? items.map(function (it, i) {
        return '<div class="sub" id="' + coll + "-" + i + '"><div class="sub__head"><b>' + esc(cc.title(it) || (t(cc.one) + " " + num(i + 1))) + "</b>" +
          btnIcon("up", t("Move up"), 'data-action="move" data-coll="' + coll + '" data-i="' + i + '" data-d="-1"', i === 0) +
          btnIcon("down", t("Move down"), 'data-action="move" data-coll="' + coll + '" data-i="' + i + '" data-d="1"', i === items.length - 1) +
          btnIcon("trash", t("Delete"), 'data-action="del" data-coll="' + coll + '" data-i="' + i + '"') + "</div>" +
          '<div class="' + (cc.fields.length > 2 && !cc.fields.some(function (f) { return /^tr/.test(f.t); }) ? "grid3" : "") + '">' +
          cc.fields.map(function (f) { return field(f, it, coll + "." + i); }).join("") + "</div></div>";
      }).join("") : '<p class="empty">' + esc(t("No items.")) + "</p>") + "</div>";
  }
  function vList(coll) {
    var cc = C[coll];
    crumbs([[t(cc.label), "#/list/" + coll]]);
    view.innerHTML = '<div class="view__head"><div><h1>' + esc(t(cc.label)) + "</h1>" + (cc.desc ? "<p>" + esc(t(cc.desc)) + "</p>" : "") + "</div></div>" + inlineList(coll);
  }
  function vGeo() {
    crumbs([[t("Persian map"), "#/geo"]]);
    view.innerHTML = '<div class="view__head"><div><h1>' + esc(t("Persian map")) + "</h1><p>" + esc(t("Names shown on the map of Iran in the Persian version of the site.")) + "</p></div></div>" + inlineList("provinces") + inlineList("map_labels");
  }

  function vCollection(coll, q0) {
    var cc = C[coll], items = st.site[coll], issues = validate();
    crumbs([[t(cc.label), "#/c/" + coll]]);
    var baseKeys = {};
    (st.base.site[coll] || []).forEach(function (x) { baseKeys[x[cc.key]] = x; });
    var needle = (q0 || "").toLowerCase();
    var cards = items.map(function (it, i) {
      var hay = JSON.stringify(it).toLowerCase();
      if (needle && hay.indexOf(needle) < 0) return "";
      var route = "#/c/" + coll + "/" + i, e = issues.filter(function (x) { return x.route === route && x.lvl === "e"; }).length,
        w = issues.filter(function (x) { return x.route === route && x.lvl === "w"; }).length, old = baseKeys[it[cc.key]];
      var flags = (!old ? '<span class="flag flag--new">' + esc(t("New")) + "</span>" : !same(old, it) ? '<span class="flag">' + esc(t("Edited")) + "</span>" : "") +
        (e ? '<span class="flag flag--err">' + esc(plural(e, "{n} error", "{n} errors")) + "</span>" : "") + (w ? '<span class="flag flag--warn">' + esc(plural(w, "{n} text to translate", "{n} texts to translate")) + "</span>" : "");
      var im = cc.img ? cc.img(it) : "", logo = cc.logo ? cc.logo(it) : "", alt = cc.alt ? cc.alt(it) : "";
      return '<article class="item' + (cc.img || coll === "sites" ? " item--img" : "") + '">' +
        '<button type="button" class="item__open" data-go="' + route + '" aria-label="' + esc(t("Edit {name}", { name: cc.title(it) || t(cc.one) })) + '"></button>' +
        (cc.img || coll === "sites" ? '<div class="item__img' + (cc.contain ? " item__img--contain" : "") + '" style="' + bgThumb(im) + '">' + (!im ? svg(cc.icon) : "") + "</div>" : "") +
        '<div class="item__body">' + (logo ? '<img src="' + esc(imgUrl(logo)) + '" data-img="' + esc(logo) + '" alt="" style="width:34px;height:34px;object-fit:contain;margin-bottom:6px">' : "") +
        '<span class="item__title">' + esc(cc.title(it) || t("Untitled")) + "</span>" +
        (alt ? '<span class="item__alt" dir="' + (lang === "fa" ? "ltr" : "rtl") + '" lang="' + (lang === "fa" ? "en" : "fa") + '">' + esc(alt) + "</span>" : "") +
        '<span class="item__sub">' + esc(cc.sub(it)) + "</span>" +
        '<span class="item__flags">' + flags + "</span></div>" +
        '<div class="item__bar">' + btnIcon("up", t("Move earlier"), 'data-action="move" data-coll="' + coll + '" data-i="' + i + '" data-d="-1"', i === 0) +
        btnIcon("down", t("Move later"), 'data-action="move" data-coll="' + coll + '" data-i="' + i + '" data-d="1"', i === items.length - 1) +
        '<span class="sp"></span>' + btnIcon("copy", t("Duplicate"), 'data-action="dup" data-coll="' + coll + '" data-i="' + i + '"') +
        btnIcon("trash", t("Delete"), 'data-action="del" data-coll="' + coll + '" data-i="' + i + '"') + "</div></article>";
    }).join("");
    view.innerHTML = '<div class="view__head"><div><h1>' + esc(t(cc.label)) + "</h1><p>" + esc(t(cc.desc || "")) + "</p></div>" +
      '<div class="view__tools"><input type="search" placeholder="' + esc(t("Search…")) + '" value="' + esc(q0 || "") + '" data-search="' + coll + '" aria-label="' + esc(t("Search")) + '">' +
      '<button type="button" class="btn btn--primary" data-action="add" data-coll="' + coll + '">' + svg("plus") + " " + esc(t(cc.add)) + "</button></div></div>" +
      (cards.trim() ? '<div class="items">' + cards + "</div>" : '<p class="empty">' + esc(needle ? t("No results.") : t("No items yet.")) + "</p>");
  }

  function vItem(coll, i) {
    var cc = C[coll], it = st.site[coll][i];
    if (!it) { location.hash = "#/c/" + coll; return; }
    var title = cc.title(it) || t(cc.add), route = "#/c/" + coll + "/" + i;
    crumbs([[t(cc.label), "#/c/" + coll], [title, route]]);
    var issues = validate().filter(function (x) { return x.route === route; });
    var im = cc.img ? cc.img(it) : "", n = st.site[coll].length, rtl = lang === "fa";
    view.innerHTML = '<div class="editor"><div>' + cc.groups.map(function (g) {
      return '<section class="panel"><h3>' + esc(t(g.title)) + "</h3>" + g.fields.map(function (f) { return field(f, it, coll + "." + i); }).join("") + "</section>";
    }).join("") + "</div>" +
      '<aside class="editor__aside">' +
      (cc.img ? '<div class="panel panel--preview">' + (im ? '<img class="preview-img" src="' + esc(imgUrl(im)) + '" data-img="' + esc(im) + '" alt=""' + (cc.contain ? ' style="object-fit:contain;background:#fff"' : "") + ">" : '<div class="preview-img"></div>') + "</div>" : "") +
      '<div class="panel panel--status" id="itemStatus">' + itemStatus(issues) + "</div>" +
      '<div class="panel panel--actions"><div class="actions" style="display:grid;gap:8px">' +
      (cc.link ? '<a class="btn actions__view" target="_blank" rel="noopener" href="' + esc(cc.link(it)) + '">' + svg("ext") + " " + esc(t("View on the site")) + "</a>" : "") +
      '<button type="button" class="btn" data-action="dup" data-coll="' + coll + '" data-i="' + i + '">' + svg("copy") + " " + esc(t("Duplicate")) + "</button>" +
      '<button type="button" class="btn btn--danger" data-action="del" data-coll="' + coll + '" data-i="' + i + '">' + svg("trash") + " " + esc(t("Delete")) + "</button>" +
      '<div class="actions__pn" style="display:flex;gap:8px">' + '<a class="btn btn--sm" style="flex:1" ' + (i > 0 ? 'href="#/c/' + coll + "/" + (i - 1) + '"' : 'aria-disabled="true" tabindex="-1" style="flex:1;opacity:.4;pointer-events:none"') + ">" + svg(rtl ? "right" : "left") + " " + esc(t("Previous")) + "</a>" +
      '<a class="btn btn--sm" style="flex:1" ' + (i < n - 1 ? 'href="#/c/' + coll + "/" + (i + 1) + '"' : 'aria-disabled="true" tabindex="-1" style="flex:1;opacity:.4;pointer-events:none"') + ">" + esc(t("Next")) + " " + svg(rtl ? "left" : "right") + "</a></div>" +
      "</div></div></aside></div>";
  }
  function itemStatus(issues) {
    var e = issues.filter(function (x) { return x.lvl === "e"; }), w = issues.filter(function (x) { return x.lvl === "w"; });
    if (!issues.length) return '<div class="status status--ok" style="margin:0"><div><b>' + esc(t("Ready to publish")) + "</b>" + esc(t("No problem found.")) + "</div></div>";
    return (e.length ? '<div class="status status--err"><div><b>' + esc(plural(e.length, "{n} error", "{n} errors")) + "</b>" + e.map(function (x) { return esc(x.short); }).join("<br>") + "</div></div>" : "") +
      (w.length ? '<div class="status status--warn" style="margin:0"><div><b>' + esc(plural(w.length, "{n} text to translate", "{n} texts to translate")) + "</b>" + esc(t("The English text will be shown in the Persian version.")) + "</div></div>" : "");
  }

  var UI_GROUPS = [
    ["Header and menus", "lang_name skip holding home_aria brand_1 brand_2 bar quick investors careers media nav_main about biz_areas companies projects products sustainability contact contact_us mega_biz_title overview portfolio seven_one all_companies open_menu group_companies switch_label switch_aria switch_short"],
    ["Search engines (Google)", "home_title home_desc"],
    ["Home: hero", "hero_eyebrow hero_lines hero_lead discover our_companies learn_more slideshow"],
    ["Home: about", "about_mabna about_h2 about_lead about_p word_big word_def drag_3d glance_label"],
    ["Home: business areas and companies", "biz_h2 biz_aside cos_h2 cos_aside partnerships cta_h cta_p get_in_touch"],
    ["Home: featured project", "featured feat_h2 feat_p feat_alt location company scope feat_loc feat_co feat_scope discover_project"],
    ["Home: project map", "where_h2 k_projects k_sites k_provinces all_projects filter_area map_note all_sites n_projects_iran show_all no_match map_label on_ground full_atlas loc_of sites"],
    ["Home: innovation", "innov_aria innov innov_h2 innov_p innov_alt tick1 tick2 tick3"],
    ["Home: products", "prod_h2 prod_aside all_products filter_products view_details form_k supplied specs specs_v uses quote_btn"],
    ["Home: sustainability", "resp_h2 resp_p resp_alt resp_stat edu edu_p env env_p local local_p"],
    ["Home: contact", "contact_h2 contact_p cc_general cc_sales cc_sales_d cc_ir cc_ir_d cc_careers_d form_title writing_about topics f_name f_email f_org f_to f_msg send"],
    ["Company pages", "home crumbs logo_of contact_company company_overview f_area f_region group_wide on_request on_page capabilities value_chain next_company prev_company at_glance parent key_acts main_products what_we_do gallery position chain_h2 chain_aside portfolio_p all_group_products work_with_us talk_to talk_p all_group_companies more_companies qmark"],
    ["Footer", "claim ftr_about the_group about_group atlas rights map_data theme light dark auto top close sep"],
    ["Page not found (404)", "nf_lines nf_p back_home"],
    ["Interactive messages", "js"]
  ];
  function vUi(q0, group) {
    crumbs([[t("Interface texts"), "#/ui"]]);
    var listed = {}, groups = UI_GROUPS.map(function (g) { var keys = g[1].split(" ").filter(function (k) { return k in st.ui.en; }); keys.forEach(function (k) { listed[k] = 1; }); return [g[0], keys]; });
    var rest = Object.keys(st.ui.en).filter(function (k) { return !listed[k]; });
    if (rest.length) groups.push(["Other texts", rest]);
    var needle = (q0 || "").toLowerCase(), cur = needle ? -1 : Math.max(0, Math.min(groups.length - 1, +group || 0));
    function rows(keys) {
      return keys.map(function (k) {
        return flatUi(k).map(function (p) {
          var en = getAt(st.ui, "en." + p), fa = getAt(st.ui, "fa." + p);
          if (needle && (p + " " + en + " " + (fa || "")).toLowerCase().indexOf(needle) < 0) return "";
          var long = String(en).length > 70;
          return '<div class="uirow"><div class="uirow__key" dir="ltr">' + esc(p) + "</div><div>" + trHtmlUi(p, en, fa, long) + "</div></div>";
        }).join("");
      }).join("");
    }
    var body = needle ? groups.map(function (g) { var r = rows(g[1]); return r ? "<h3>" + esc(t(g[0])) + "</h3>" + r : ""; }).join("") : rows(groups[cur][1]);
    view.innerHTML = '<div class="view__head"><div><h1>' + esc(t("Interface texts")) + "</h1><p>" + t("Titles, paragraphs, buttons and messages of the site. {em} marks the emphasised words of a title; words in braces such as {ph} are filled in automatically and must stay in the translation.", { em: "<b>*text*</b>", ph: '<span class="mono" dir="ltr">{name}</span>' }) + "</p></div>" +
      '<div class="view__tools"><input type="search" placeholder="' + esc(t("Search a text…")) + '" value="' + esc(q0 || "") + '" data-uisearch aria-label="' + esc(t("Search a text")) + '"></div></div>' +
      (needle ? "" : '<div class="tabs">' + groups.map(function (g, i) { return '<button type="button" class="' + (i === cur ? "is-on" : "") + '" data-uigroup="' + i + '">' + esc(t(g[0])) + "</button>"; }).join("") + "</div>") +
      '<div class="panel">' + (body || '<p class="empty">' + esc(t("No text matches.")) + "</p>") + "</div>";
  }
  function trHtmlUi(p, en, fa, long) {
    function el(l, v) {
      var a = ' data-root="ui" data-p="' + esc(l + "." + p) + '" id="' + fid("ui", l + "." + p) + '"' + (l === "fa" ? ' dir="rtl" lang="fa" data-fa' : ' dir="ltr" lang="en"');
      return long ? "<textarea rows=\"3\"" + a + ">" + esc(v || "") + "</textarea>" : '<input type="text"' + a + ' value="' + esc(v || "") + '">';
    }
    return '<div class="tr"><div class="tr__col"><span class="tr__lang">' + esc(t("English")) + "</span>" + el("en", en) + '</div><div class="tr__col tr__col--fa"><span class="tr__lang"><span>فارسی</span>' + zw() + "</span>" + el("fa", fa) + (!fa ? '<span class="tr__missing">' + esc(t("translation missing")) + "</span>" : "") + "</div></div>";
  }

  function vMedia(folder, q0) {
    crumbs([[t("Media library"), "#/media"]]);
    var folders = folderList(), needle = (q0 || "").toLowerCase();
    var imgs = allImages().filter(function (p) { return (!folder || p.indexOf(folder + "/") === 0) && (!needle || p.toLowerCase().indexOf(needle) >= 0); });
    view.innerHTML = '<div class="view__head"><div><h1>' + esc(t("Media library")) + "</h1><p>" + esc(t("All the images of the site. New images are resized and converted automatically; they are uploaded when you publish.")) + "</p></div>" +
      '<div class="view__tools"><input type="search" placeholder="' + esc(t("Search…")) + '" value="' + esc(q0 || "") + '" data-mediasearch aria-label="' + esc(t("Search an image")) + '"></div></div>' +
      '<label class="drop" data-drop-main><b>' + esc(t("Upload images")) + "</b> " + esc(t("to the folder")) + ' <select class="drop__folder" data-up-folder dir="ltr">' +
      ["uploads", "products", "logos"].map(function (f) { return '<option value="' + f + '"' + (f === (folder || "uploads") ? " selected" : "") + ">" + f + "</option>"; }).join("") +
      "</select><br>" + esc(t("Drop files here or click.")) + '<input type="file" accept="image/*" multiple hidden data-file-main></label>' +
      '<label class="check"><input type="checkbox" data-grade-main checked> <span>' + esc(t("Apply the MABNA photo grade (recommended for photos, not for logos or products)")) + "</span></label>" +
      '<div class="tabs">' + ['<button type="button" data-mfolder="" class="' + (!folder ? "is-on" : "") + '">' + esc(t("All ({n})", { n: allImages().length })) + "</button>"].concat(folders.map(function (f) {
        return '<button type="button" data-mfolder="' + f + '" class="' + (f === folder ? "is-on" : "") + '">' + f + "</button>";
      })).join("") + "</div>" +
      (imgs.length ? '<div class="media">' + imgs.map(function (p) {
        var used = usesOf(p), isNew = !!st.uploads[p];
        return '<div class="media__item"><span class="media__thumb' + (/^(logos|products|brand)\//.test(p) ? " media__thumb--contain" : "") + '">' + thumb(p) + "</span>" +
          '<span class="media__tag">' + (isNew ? '<span class="flag flag--new">' + esc(t("New")) + "</span>" : used ? '<span class="flag">' + esc(t("In use")) + "</span>" : '<span class="flag flag--warn">' + esc(t("Unused")) + "</span>") + "</span>" +
          '<span class="media__name">' + esc(p) + '</span><div class="item__bar"><a class="btn btn--sm btn--ghost" href="' + esc(imgUrl(p)) + '" target="_blank" rel="noopener">' + esc(t("Open")) + '</a><span class="sp"></span>' +
          (used ? "" : btnIcon("trash", t("Delete the image"), 'data-action="img-del" data-path="' + esc(p) + '"')) + "</div></div>";
      }).join("") + "</div>" : '<p class="empty">' + esc(t("No images.")) + "</p>");
    var drop = $("[data-drop-main]"), input = $("[data-file-main]");
    function up(files) {
      var f = $("[data-up-folder]").value;
      uploadFiles(files, { folder: f, kind: f === "logos" ? "logo" : f === "products" ? "product" : "photo", grade: $("[data-grade-main]").checked }).then(function () { render(); });
    }
    input.addEventListener("change", function () { up(input.files); input.value = ""; });
    ["dragenter", "dragover"].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add("is-over"); }); });
    ["dragleave", "drop"].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove("is-over"); }); });
    drop.addEventListener("drop", function (e) { up(e.dataTransfer.files); });
    $("[data-up-folder]").addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); });
  }

  function vPublish() {
    crumbs([[t("Publish"), "#/publish"]]);
    var ch = isDirty() ? changes() : [], issues = validate(), errs = issues.filter(function (x) { return x.lvl === "e"; }), warns = issues.filter(function (x) { return x.lvl === "w"; });
    var KIND = { add: t("Added"), del: t("Removed"), mod: t("Edited") };
    view.innerHTML = '<div class="view__head"><div><h1>' + esc(t("Publish")) + "</h1><p>" + t("Publishing saves your changes to the GitHub repository (branch {branch}). The site is then rebuilt and put online automatically.", { branch: '<b dir="ltr">' + esc(cfg.branch) + "</b>" }) + "</p></div></div>" +
      '<div class="editor"><div><div class="panel"><h2 style="margin-bottom:14px">' + esc(t("Changes to publish")) + "</h2>" +
      (ch.length ? '<ul class="changes">' + ch.map(function (c) { return '<li><span class="k k--' + c[0] + '">' + esc(KIND[c[0]]) + "</span>" + esc(c[1]) + "</li>"; }).join("") + "</ul>" : '<p class="empty">' + esc(t("No pending changes.")) + "</p>") +
      (errs.length ? '<div class="status status--err"><div><b>' + esc(plural(errs.length, "Publishing blocked: {n} error", "Publishing blocked: {n} errors")) + "</b>" + errs.slice(0, 12).map(function (x) { return '<a href="' + esc(x.route) + '">' + esc(x.msg) + "</a>"; }).join("<br>") + "</div></div>" : "") +
      (warns.length ? '<div class="status status--warn"><div><b>' + esc(plural(warns.length, "{n} warning", "{n} warnings")) + "</b>" + esc(t("Texts without a Persian translation: the English will be shown.")) + ' <a href="#/">' + esc(t("See the list")) + "</a></div></div>" : "") +
      (ch.length ? '<label class="field"><span class="field__label">' + esc(t("Description of the publication")) + '</span><input type="text" id="commitMsg" value="' + esc(t("Content update from the administration")) + '"></label>' +
        '<div class="view__tools"><button type="button" class="btn btn--brass" data-action="publish"' + (errs.length ? " disabled" : "") + ">" + svg("send") + " " + esc(t("Publish now")) + '</button><button type="button" class="btn btn--danger" data-action="discard">' + esc(t("Discard all changes")) + "</button></div>" : "") +
      '</div><div class="panel"><h2 style="margin-bottom:10px">' + esc(t("Publication history")) + '</h2><div id="history"><p class="field__hint">' + esc(t("Loading…")) + "</p></div></div></div>" +
      '<aside class="editor__aside"><div class="panel"><h2 style="margin-bottom:12px">' + esc(t("Going online")) + '</h2><div id="runStatus"></div><p class="field__hint">' + esc(t("After the rebuild, the host publishes the new version: it usually appears within one or two minutes. Remember to refresh the page of the site.")) + "</p></div>" +
      '<div class="panel"><h2 style="margin-bottom:12px">' + esc(t("Settings")) + '</h2><p class="field__hint" style="margin:0 0 10px">' + t("Repository {repo}, branch {branch}", { repo: '<b dir="ltr">' + esc(cfg.repo) + "</b>", branch: '<b dir="ltr">' + esc(cfg.branch) + "</b>" }) + '</p><button type="button" class="btn btn--sm" data-action="branch">' + esc(t("Change branch")) + '</button> <button type="button" class="btn btn--sm" data-action="reload">' + esc(t("Reload from GitHub")) + "</button></div></aside></div>";
    runStatus($("#runStatus"));
    gh.history().then(function (list) {
      $("#history").innerHTML = list.length ? '<ul class="history">' + list.map(function (c) {
        return '<li><a href="' + esc(c.html_url) + '" target="_blank" rel="noopener">' + esc(c.commit.message.split("\n")[0]) + "</a><span>" + esc(fmtDate(c.commit.author.date)) + "</span><span>" + esc((c.commit.author || {}).name || "") + "</span></li>";
      }).join("") + "</ul>" : '<p class="field__hint">' + esc(t("No publications yet.")) + "</p>";
    }).catch(function () { $("#history").innerHTML = '<p class="field__hint">' + esc(t("History unavailable.")) + "</p>"; });
  }

  /* ================================================================ router */
  function parseHash() {
    var h = location.hash.replace(/^#/, "") || "/", q = "";
    var qi = h.indexOf("?");
    if (qi >= 0) { q = h.slice(qi + 1); h = h.slice(0, qi); }
    var params = {};
    q.split("&").forEach(function (kv) { if (kv) { var p = kv.split("="); params[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || ""); } });
    return { parts: h.split("/").filter(Boolean), q: params };
  }
  function render() {
    if (!st.site) return;
    var y = window.scrollY, r = parseHash(), p = r.parts, sameView = render.last === location.hash;
    $("#nav").innerHTML = navHtml();
    $("#repoInfo").innerHTML = '<b dir="ltr">' + esc(cfg.repo) + "</b><br>" + t("branch {name}", { name: '<span dir="ltr">' + esc(cfg.branch) + "</span>" });
    if (!p.length) vDashboard();
    else if (p[0] === "general") vGeneral();
    else if (p[0] === "home") vHome();
    else if (p[0] === "geo") vGeo();
    else if (p[0] === "list" && C[p[1]]) vList(p[1]);
    else if (p[0] === "c" && C[p[1]] && p[2] != null) vItem(p[1], +p[2]);
    else if (p[0] === "c" && C[p[1]]) vCollection(p[1], r.q.q);
    else if (p[0] === "ui") vUi(r.q.q, r.q.g);
    else if (p[0] === "media") vMedia(r.q.f, r.q.q);
    else if (p[0] === "publish") vPublish();
    else { location.hash = "#/"; return; }
    updateChrome();
    rails();
    if (PAGE.scrollTo) { var el = document.getElementById(PAGE.scrollTo); PAGE.scrollTo = null; if (el) el.scrollIntoView({ block: "center" }); }
    else if (sameView) window.scrollTo(0, y);
    else window.scrollTo(0, 0);
    render.last = location.hash;
    menu(false);
  }
  window.addEventListener("hashchange", render);
  function menu(on) {
    $("#app").classList.toggle("is-menu", on);
    $(".top__menu").setAttribute("aria-expanded", String(on));
  }
  function rails() {
    $$(".tabs").forEach(function (el) {
      var upd = function () {
        var max = el.scrollWidth - el.clientWidth, x = Math.abs(el.scrollLeft);
        el.classList.toggle("fade-s", max > 4 && x > 4);
        el.classList.toggle("fade-e", max > 4 && x < max - 4);
      };
      if (!el.__rail) { el.__rail = true; el.addEventListener("scroll", upd, { passive: true }); }
      var on = el.querySelector(".is-on");
      if (on && el.scrollWidth > el.clientWidth + 4) {
        var r = el.getBoundingClientRect(), o = on.getBoundingClientRect();
        el.scrollLeft += (o.left + o.width / 2) - (r.left + r.width / 2);
      }
      upd();
    });
  }
  window.addEventListener("resize", function () { rails(); });

  /* ================================================================ editing */
  var typing = null;
  function fixFa(el) {
    if (!el.hasAttribute("data-fa")) return;
    var v = el.value, w = v.replace(/\u064a/g, "\u06cc").replace(/\u0643/g, "\u06a9").replace(/\u0649/g, "\u06cc");
    if (v !== w) { var pos = el.selectionStart; el.value = w; try { el.setSelectionRange(pos, pos); } catch (e) { /* number input */ } }
  }
  view.addEventListener("focusin", function (e) { if (e.target.matches("[data-p]")) typing = null; });
  view.addEventListener("input", function (e) {
    var el = e.target;
    if (el.matches("[data-search]")) { history.replaceState(null, "", "#/c/" + el.dataset.search + (el.value ? "?q=" + encodeURIComponent(el.value) : "")); debounceRender(); return; }
    if (el.matches("[data-uisearch]")) { history.replaceState(null, "", "#/ui" + (el.value ? "?q=" + encodeURIComponent(el.value) : "")); debounceRender(); return; }
    if (el.matches("[data-mediasearch]")) { var f = parseHash().q.f; history.replaceState(null, "", "#/media?" + (f ? "f=" + encodeURIComponent(f) + "&" : "") + "q=" + encodeURIComponent(el.value)); debounceRender(); return; }
    if (!el.matches("[data-p]") || el.tagName === "SELECT") return;
    if (typing !== el) { snapshot(); typing = el; }
    fixFa(el);
    var root = rootOf(el.dataset.root), path = el.dataset.p, val = el.value;
    if (el.hasAttribute("data-num")) { val = val === "" ? 0 : parseFloat(val); if (isNaN(val)) val = 0; }
    if (el.hasAttribute("data-id")) { val = val.toLowerCase().replace(/[^a-z0-9-]/g, "-"); if (val !== el.value) el.value = val; markIdTouched(path); }
    var oldId = el.hasAttribute("data-id") ? getAt(root, path) : null;
    setAt(root, path, val);
    autoId(path);
    if (oldId != null) el.dataset.old = el.dataset.old || oldId;
    changed(false);
    refreshItemStatus();
  });
  var debounceRender = debounce(function () { var a = document.activeElement, sel = a && a.matches("input[type=search]") ? [a.selectionStart, a.dataset] : null; render(); if (sel) { var s = $("input[type=search]"); if (s) { s.focus(); s.setSelectionRange(sel[0], sel[0]); } } }, 200);
  view.addEventListener("change", function (e) {
    var el = e.target;
    if (el.matches("[data-upload]")) {
      var f = JSON.parse(el.dataset.f), file = el.files;
      uploadFiles(file, { folder: f.folder || kindFolder(f.kind), kind: f.kind || "photo", grade: (f.kind || "photo") === "photo" }).then(function (paths) {
        if (paths[0]) { setAt(rootOf(el.dataset.root), el.dataset.p, paths[0]); changed(true); }
      });
      return;
    }
    if (el.matches("select[data-p]")) {
      snapshot();
      var v = el.value === "" && el.hasAttribute("data-nullable") ? null : el.value;
      setAt(rootOf(el.dataset.root), el.dataset.p, v);
      changed(true);
      return;
    }
    if (el.matches("[data-multi] input")) {
      snapshot();
      var box = el.closest("[data-multi]");
      setAt(rootOf(box.dataset.root), box.dataset.multi, $$("input", box).filter(function (i) { return i.checked; }).map(function (i) { return i.value; }));
      changed(false); refreshItemStatus();
      return;
    }
    if (el.matches("[data-id]") && el.dataset.old && el.dataset.old !== el.value) renameRefs(el.dataset.p, el.dataset.old, el.value);
    if (el.matches("[data-p]")) { delete el.dataset.old; updateTitles(); }
  });
  function refreshItemStatus() {
    var box = $("#itemStatus");
    if (box) box.innerHTML = itemStatus(issuesFor(location.hash));
  }
  function updateTitles() {
    var r = parseHash().parts;
    if (r[0] === "c" && r[2] != null) {
      var cc = C[r[1]], it = st.site[r[1]][+r[2]];
      if (it) crumbs([[t(cc.label), "#/c/" + r[1]], [cc.title(it) || t(cc.add), location.hash]]);
    }
  }
  /* identifiers follow the English name while an item is new */
  function itemPath(path) { var m = String(path).match(/^([a-z_]+)\.(\d+)/); return m ? { coll: m[1], i: +m[2], item: st.site[m[1]] && st.site[m[1]][+m[2]] } : null; }
  function markIdTouched(path) { var ip = itemPath(path); if (ip && ip.item) ip.item.__idTouched = true; }
  function autoId(path) {
    var ip = itemPath(path);
    if (!ip || !ip.item || !ip.item.__new || ip.item.__idTouched) return;
    var cc = C[ip.coll];
    if (!cc || !cc.key || cc.key === "name") return;
    var idField = (cc.groups ? cc.groups.reduce(function (a, g) { return a.concat(g.fields); }, []) : cc.fields).filter(function (f) { return f.t === "id"; })[0];
    if (!idField || path !== ip.coll + "." + ip.i + "." + idField.from + ".en") return;
    var base = slugify(getAt(st.site, path)), id = base, n = 2;
    while (st.site[ip.coll].some(function (x, k) { return k !== ip.i && x[cc.key] === id; })) id = base + "-" + n++;
    ip.item[cc.key] = id;
    var input = $('[data-p="' + ip.coll + "." + ip.i + "." + cc.key + '"]');
    if (input) input.value = id;
  }
  function renameRefs(path, oldId, newId) {
    var ip = itemPath(path);
    if (!ip || !C[ip.coll] || path !== ip.coll + "." + ip.i + "." + C[ip.coll].key || !oldId) return;
    var n = 0;
    REFS.forEach(function (r) {
      if (r[2] !== ip.coll) return;
      (st.site[r[0]] || []).forEach(function (x) {
        if (r[3] === "multi") { var k = (x[r[1]] || []).indexOf(oldId); if (k >= 0) { x[r[1]][k] = newId; n++; } }
        else if (x[r[1]] === oldId) { x[r[1]] = newId; n++; }
      });
    });
    if (n) { toast(plural(n, "{n} reference updated to {id}.", "{n} references updated to {id}.", { id: q(newId) }), "ok"); changed(false); }
  }
  function refsTo(coll, key) {
    var out = [];
    REFS.forEach(function (r) {
      if (r[2] !== coll) return;
      (st.site[r[0]] || []).forEach(function (x, i) {
        var hit = r[3] === "multi" ? (x[r[1]] || []).indexOf(key) >= 0 : x[r[1]] === key;
        if (hit) out.push({ coll: r[0], field: r[1], i: i, item: x, mode: r[3] || "req" });
      });
    });
    return out;
  }

  document.addEventListener("click", function (e) {
    var app = $("#app");
    if (app.classList.contains("is-menu") && !e.target.closest(".side, [data-action=menu]")) { menu(false); e.preventDefault(); return; }
    var go = e.target.closest("[data-go]");
    if (go) { location.hash = go.dataset.go; return; }
    var act = e.target.closest("[data-action]");
    if (act && !act.disabled) { action(act.dataset.action, act, e); return; }
    var g = e.target.closest("[data-uigroup]");
    if (g) { location.hash = "#/ui?g=" + g.dataset.uigroup; return; }
    var mf = e.target.closest("[data-mfolder]");
    if (mf) { location.hash = "#/media" + (mf.dataset.mfolder ? "?f=" + mf.dataset.mfolder : ""); }
  });

  function action(name, el) {
    var coll = el.dataset.coll, i = el.dataset.i != null ? +el.dataset.i : null, root = rootOf(el.dataset.root);
    var list = coll ? (coll in C ? st.site[coll] : getAt(root, coll)) : null;
    switch (name) {
      case "menu": menu(!$("#app").classList.contains("is-menu")); break;
      case "menu-close": menu(false); break;
      case "lang": setLang(lang === "fa" ? "en" : "fa"); break;
      case "logout": logout(); break;
      case "undo": undo(); break;
      case "go-publish": location.hash = "#/publish"; break;
      case "add":
        snapshot();
        var it = C[coll].blank();
        if (C[coll].key && C[coll].key !== "name") it.__new = true;
        list.push(it);
        changed(false);
        if (C[coll].inline) { PAGE.scrollTo = coll + "-" + (list.length - 1); render(); }
        else location.hash = "#/c/" + coll + "/" + (list.length - 1);
        break;
      case "dup":
        snapshot();
        var copy = clone(list[i]), cc = C[coll];
        if (cc.key) {
          var base = copy[cc.key] + "-copy", id = base, n = 2;
          while (list.some(function (x) { return x[cc.key] === id; })) id = base + "-" + n++;
          copy[cc.key] = id;
        }
        if (copy.name && copy.name.en) copy.name.en += " (copy)";
        copy.__new = true; copy.__idTouched = true;
        list.splice(i + 1, 0, copy);
        changed(false);
        toast(t("Item duplicated."), "ok");
        if (!C[coll].inline) location.hash = "#/c/" + coll + "/" + (i + 1); else render();
        break;
      case "move": case "sub-move":
        var d = +el.dataset.d, j = i + d;
        if (j < 0 || j >= list.length) return;
        snapshot();
        var x = list.splice(i, 1)[0]; list.splice(j, 0, x);
        changed(false);
        var pr = parseHash().parts;
        if (pr[0] === "c" && pr[2] != null && coll === pr[1]) location.hash = "#/c/" + coll + "/" + j; else render();
        break;
      case "del": del(coll, i); break;
      case "sub-add":
        snapshot();
        var parentList = getAt(root, coll);
        if (!Array.isArray(parentList)) { parentList = []; setAt(root, coll, parentList); }
        var fdef = findListField(coll);
        parentList.push(fdef ? fdef.blank() : {});
        changed(true);
        break;
      case "sub-del":
        snapshot(); getAt(root, coll).splice(i, 1); changed(true); break;
      case "tl-add":
        snapshot();
        var tl = getAt(rootOf(el.dataset.root), el.dataset.tl);
        tl.en = tl.en || []; tl.fa = tl.fa || [];
        var len = Math.max(tl.en.length, tl.fa.length);
        tl.en.length = len; tl.fa.length = len;
        for (var qi = 0; qi < len; qi++) { if (tl.en[qi] == null) tl.en[qi] = ""; if (tl.fa[qi] == null) tl.fa[qi] = ""; }
        tl.en.push(""); tl.fa.push("");
        changed(true);
        break;
      case "tl-del": case "tl-move":
        var box = el.closest(".sub").querySelector("[data-tl]"), tl2 = getAt(rootOf(box.dataset.root), box.dataset.tl), k = +box.dataset.i;
        snapshot();
        ["en", "fa"].forEach(function (l) {
          tl2[l] = tl2[l] || [];
          if (name === "tl-del") tl2[l].splice(k, 1);
          else { var dd = +el.dataset.d, v = tl2[l][k]; tl2[l].splice(k, 1); tl2[l].splice(k + dd, 0, v == null ? "" : v); }
        });
        changed(true);
        break;
      case "img-pick":
        var f = JSON.parse(el.dataset.f);
        pickImage(f, getAt(root, el.dataset.p)).then(function (p) {
          if (p == null) { render(); return; }
          snapshot(); setAt(root, el.dataset.p, p); changed(true);
        });
        break;
      case "icon-pick":
        var cur = getAt(root, el.dataset.p);
        dialog("<h2>" + esc(t("Choose an icon")) + '</h2><div class="dialog__body"><div class="icon-grid">' + Object.keys(st.meta.icons).sort().map(function (n) {
          return '<button type="submit" value="' + esc(n) + '" class="' + (n === cur ? "is-on" : "") + '">' + iconSvg(n) + "<span>" + esc(n) + "</span></button>";
        }).join("") + '</div></div><div class="dialog__actions"><button class="btn" value="cancel">' + esc(t("Cancel")) + "</button></div>").then(function (v) {
          if (v && v !== "cancel" && v !== cur) { snapshot(); setAt(root, el.dataset.p, v); changed(true); }
        });
        break;
      case "zwnj":
        var col = el.closest(".tr__col"), input = col && col.querySelector("input,textarea");
        if (!input) return;
        var s = input.selectionStart, en = input.selectionEnd;
        input.setRangeText("\u200c", s, en, "end");
        input.focus();
        input.dispatchEvent(new Event("input", { bubbles: true }));
        break;
      case "img-del":
        var p = el.dataset.path;
        confirmBox(t("Delete the image?"), "<p>" + t("{path} will be removed from the site at the next publication.", { path: '<span dir="ltr">' + esc(p) + "</span>" }) + "</p>", t("Delete"), true).then(function (ok) {
          if (!ok) return;
          snapshot();
          if (st.uploads[p]) delete st.uploads[p]; else st.deletes["assets/img/" + p] = true;
          changed(true);
        });
        break;
      case "publish": publish(); break;
      case "discard":
        confirmBox(t("Discard the changes?"), "<p>" + esc(t("All unpublished changes will be lost.")) + "</p>", t("Discard everything"), true).then(function (ok) {
          if (!ok) return;
          st.site = clone(st.base.site); st.ui = clone(st.base.ui); st.uploads = {}; st.deletes = {}; st.undo = [];
          $("#undoBtn").disabled = true;
          clearDraft(); changed(true);
          toast(t("Changes discarded."));
        });
        break;
      case "branch": chooseBranch(true); break;
      case "reload":
        (isDirty() ? confirmBox(t("Reload from GitHub?"), "<p>" + esc(t("Your unpublished changes will be lost.")) + "</p>", t("Reload"), true) : Promise.resolve(true)).then(function (ok) {
          if (ok) { clearDraft(); boot(true); }
        });
        break;
    }
  }
  function findListField(path) {
    var m = String(path).match(/^([a-z_]+)\.\d+\.([a-z_]+)$/);
    if (!m || !C[m[1]] || !C[m[1]].groups) return null;
    var all = C[m[1]].groups.reduce(function (a, g) { return a.concat(g.fields); }, []);
    return all.filter(function (f) { return f.k === m[2] && f.t === "list"; })[0];
  }
  function del(coll, i) {
    var cc = C[coll], it = st.site[coll][i], name = (cc.title(it) || t(cc.one));
    var refs = cc.key ? refsTo(coll, it[cc.key]) : [];
    var blocking = refs.filter(function (r) { return r.mode === "req"; });
    var body = "<p>" + esc(t("{name} will be removed from the site at the next publication.", { name: q(name) })) + "</p>";
    if (refs.length) {
      body += '<p style="margin-top:10px"><b>' + esc(t("Used by:")) + "</b></p><ul>" + refs.map(function (r) {
        var c2 = C[r.coll];
        return "<li>" + esc(t(c2.one) + " " + q(c2.title(r.item) || r.item[c2.key] || "") + " " + (r.mode === "req" ? t("(change it first)") : r.mode === "opt" ? t("(the company will be removed from it)") : t("(it will be removed from the list)"))) + "</li>";
      }).join("") + "</ul>";
    }
    if (blocking.length) {
      dialog("<h2>" + esc(t("Cannot delete")) + '</h2><div class="dialog__body">' + body + '<p style="margin-top:10px">' + esc(t("First change these items so that they no longer use {name}, or delete them.", { name: q(name) })) + '</p></div><div class="dialog__actions"><button class="btn btn--primary" value="ok">' + esc(t("Understood")) + "</button></div>");
      return;
    }
    confirmBox(t("Delete?"), body, t("Delete"), true).then(function (ok) {
      if (!ok) return;
      snapshot();
      refs.forEach(function (r) {
        if (r.mode === "multi") r.item[r.field] = r.item[r.field].filter(function (v) { return v !== it[cc.key]; });
        else if (r.mode === "opt") r.item[r.field] = null;
      });
      st.site[coll].splice(i, 1);
      changed(false);
      toast(t("{name} deleted.", { name: q(name) }), "ok");
      var pr = parseHash().parts;
      if (pr[0] === "c" && pr[2] != null) location.hash = "#/c/" + coll; else render();
    });
  }

  /* ================================================================ publish */
  function publish() {
    if (st.publishing) return;
    var issues = validate().filter(function (x) { return x.lvl === "e"; });
    if (issues.length) { toast(t("Fix the errors first."), "err"); return; }
    var msg = ($("#commitMsg") && $("#commitMsg").value.trim()) || t("Content update from the administration");
    st.publishing = true;
    loading(true, t("Checking…"));
    Promise.all([gh.file("content/site.json"), gh.file("content/ui.json")]).then(function (cur) {
      if (cur[0].sha !== st.sha.site || cur[1].sha !== st.sha.ui) {
        loading(false);
        return confirmBox(t("The content has changed on GitHub"),
          "<p>" + esc(t("Someone has published since you opened the administration. Publishing now will replace their changes with yours.")) + '</p><p style="margin-top:8px">' + esc(t("To keep theirs, choose “Cancel”, note your changes, then “Reload from GitHub”.")) + "</p>",
          t("Publish anyway"), true).then(function (ok) { if (!ok) throw new Error("cancel"); loading(true); });
      }
    }).then(function () {
      loading(true, t("Publishing…"));
      var files = [];
      if (!same(st.site, st.base.site)) files.push({ path: "content/site.json", text: ser(st.site) });
      if (!same(st.ui, st.base.ui)) files.push({ path: "content/ui.json", text: ser(st.ui) });
      Object.keys(st.uploads).forEach(function (p) { files.push({ path: "assets/img/" + p, b64: st.uploads[p].b64 }); });
      Object.keys(st.deletes).forEach(function (p) { files.push({ path: p, del: true }); });
      return gh.commit(files, msg);
    }).then(function (commit) {
      st.publishing = false;
      loading(false);
      clearDraft();
      toast(t("Published. The site is being rebuilt."), "ok");
      return boot(true, true).then(function () {
        location.hash = "#/publish";
        render();
        watchRun(commit.sha);
      });
    }).catch(function (e) {
      st.publishing = false;
      loading(false);
      if (e && e.message === "cancel") return;
      var m = e && e.status === 409 || (e && e.status === 422) ? t("The branch changed during the publication. Reload, then try again.") :
        e && e.status === 403 ? t("The token is not allowed to write to the repository (Contents permission: Read and write).") :
        t("The publication failed: {msg}", { msg: (e && e.message) || e });
      toast(m, "err");
    });
  }
  function watchRun(sha) {
    var tries = 0;
    (function poll() {
      tries++;
      var box = $("#runStatus");
      if (!box || tries > 60) return;
      gh.runs().then(function (r) {
        runStatus(box);
        var run = (r.workflow_runs || []).filter(function (x) { return /build/i.test(x.name || "") && x.head_sha === sha; })[0];
        if (!run || run.status !== "completed") setTimeout(poll, 8000);
        else if (run.conclusion === "success") { toast(t("Site rebuilt. It goes online in a moment."), "ok"); boot(true, true).then(render); }
        else toast(t("The rebuild failed: open the details."), "err");
      }).catch(function () { /* no Actions access */ });
    })();
  }

  /* ================================================================ session */
  function showLogin(msg) {
    $("#app").hidden = true; $("#login").hidden = false;
    var f = $("#loginForm");
    f.repo.value = cfg.repo || ""; f.token.value = ""; f.remember.checked = cfg.remember;
    $("#loginError").hidden = !msg; $("#loginError").textContent = msg || "";
    (cfg.repo ? f.token : f.repo).focus();
  }
  $("#loginForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var f = e.target;
    cfg.repo = f.repo.value.trim().replace(/^https:\/\/github\.com\//, "").replace(/\.git$/, "").replace(/\/$/, "");
    cfg.token = f.token.value.trim(); cfg.remember = f.remember.checked;
    boot();
  });
  function logout() {
    var go = function () { cfg.token = ""; saveCfg(); st.site = null; location.hash = ""; showLogin(); };
    if (isDirty()) confirmBox(t("Log out?"), "<p>" + esc(t("Your unpublished changes stay saved in this browser and will be offered at your next sign-in.")) + "</p>", t("Log out")).then(function (ok) { if (ok) go(); });
    else go();
  }
  function chooseBranch(manual) {
    return gh.branches().then(function (list) {
      return dialog("<h2>" + esc(t("Choose the branch of the site")) + "</h2><p>" + (manual ? esc(t("The branch is the version of the site that you edit. Choose the one that your host puts online.")) :
        t("The editable content ({file}) was not found in the branch {branch}. Choose the branch of the site.", { file: '<span class="mono" dir="ltr">content/site.json</span>', branch: '<b dir="ltr">' + esc(cfg.branch) + "</b>" })) + "</p>" +
        '<div class="dialog__body"><div class="multi" style="flex-direction:column;align-items:stretch">' + list.map(function (b) {
          return '<button class="btn" style="justify-content:flex-start" value="' + esc(b.name) + '">' + esc(b.name) + (b.name === st.defaultBranch ? " " + esc(t("(default)")) : "") + "</button>";
        }).join("") + '</div></div><div class="dialog__actions"><button class="btn" value="cancel">' + esc(t("Cancel")) + "</button></div>");
    }).then(function (v) {
      if (!v || v === "cancel") return false;
      if (isDirty() && v !== cfg.branch) clearDraft();
      cfg.branch = v; saveCfg();
      return boot(true).then(function () { return true; });
    });
  }

  function boot(reload, quiet) {
    if (!cfg.repo || !cfg.token) { showLogin(); return Promise.resolve(); }
    if (!quiet) loading(true, t("Connecting to GitHub…"));
    return gh.repo().then(function (repo) {
      st.defaultBranch = repo.default_branch;
      st.canPush = !repo.permissions || repo.permissions.push !== false;
      if (!st.canPush) throw new GhError(403, t("This token cannot modify the repository."));
      if (!cfg.branch) cfg.branch = repo.default_branch;
      saveCfg();
      if (!quiet) loading(true, t("Loading the content…"));
      return Promise.all([gh.file("content/site.json"), gh.file("content/ui.json"), gh.head()]);
    }).then(function (r) {
      st.base.site = JSON.parse(r[0].text); st.base.ui = JSON.parse(r[1].text);
      st.sha.site = r[0].sha; st.sha.ui = r[1].sha; st.head = r[2];
      return Promise.all([
        gh.tree(st.head).then(function (t) { st.images = (t.tree || []).filter(function (x) { return x.type === "blob" && x.path.indexOf("assets/img/") === 0 && IMG_RE.test(x.path); }).map(function (x) { return x.path; }); }),
        loadMeta()
      ]);
    }).then(function () {
      st.site = clone(st.base.site); st.ui = clone(st.base.ui); st.uploads = {}; st.deletes = {};
      if (!reload) st.undo = [];
      return restoreDraft();
    }).then(function () {
      loading(false);
      $("#login").hidden = true; $("#app").hidden = false;
      $("#undoBtn").disabled = !st.undo.length;
      render();
    }).catch(function (e) {
      loading(false);
      if (e && e.status === 404 && st.defaultBranch && st.base) {
        /* repository reachable, content missing on this branch */
        if (e.message && /content|Not Found/i.test(e.message) && cfg.token) {
          $("#login").hidden = true;
          return chooseBranch(false).then(function (ok) { if (!ok) showLogin(t("Choose a branch that contains the site.")); });
        }
      }
      if (e && e.status === 401) { cfg.token = ""; saveCfg(); showLogin(t("GitHub refused the token: check it or create a new one.")); return; }
      if (e && e.status === 404 && !st.defaultBranch) { showLogin(t("Repository not found, or the token has no access to it.")); return; }
      if (e && e.status === 403) { showLogin(e.message || t("Access denied.")); return; }
      showLogin(t("Could not connect: {msg}", { msg: (e && e.message) || e }));
    });
  }
  function loadMeta() {
    return fetch("meta.json", { cache: "no-store" }).then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .catch(function () { return gh.file("admin/meta.json").then(function (f) { return JSON.parse(f.text); }); })
      .then(function (m) { st.meta = m; })
      .catch(function () { st.meta = { icons: {}, provinces: [] }; });
  }
  function restoreDraft() {
    var raw = localStorage.getItem(draftKey());
    if (!raw) return Promise.resolve();
    var dr;
    try { dr = JSON.parse(raw); } catch (e) { return Promise.resolve(); }
    var stale = dr.siteSha !== st.sha.site || dr.uiSha !== st.sha.ui;
    return dialog("<h2>" + esc(t("Resume your changes?")) + "</h2><p>" + esc(t("Unpublished changes from {date} are saved in this browser.", { date: fmtDate(dr.at) })) + "</p>" +
      (stale ? '<div class="status status--warn"><div><b>' + esc(t("Warning")) + "</b>" + esc(t("The site has been published since. If you resume your changes, they will replace these newer publications when you publish.")) + "</div></div>" : "") +
      '<div class="dialog__actions"><button class="btn btn--danger" value="drop">' + esc(t("Discard them")) + '</button><button class="btn btn--primary" value="keep">' + esc(t("Resume")) + "</button></div>").then(function (v) {
      if (v !== "keep") { clearDraft(); return; }
      st.site = dr.site; st.ui = dr.ui;
      (dr.deletes || []).forEach(function (p) { st.deletes[p] = true; });
      return idb.all().then(function (ups) {
        (dr.uploads || []).forEach(function (p) { if (ups[p]) st.uploads[p] = { b64: ups[p].b64, type: ups[p].type }; });
        toast(t("Changes restored."), "ok");
      });
    });
  }

  /* ================================================================ language */
  function applyStatic() {
    var root = document.documentElement;
    root.lang = lang; root.dir = lang === "fa" ? "rtl" : "ltr";
    $$("[data-i18n]").forEach(function (el) { if (el.__en == null) el.__en = el.innerHTML.trim(); el.innerHTML = t(el.__en); });
    $$("[data-i18n-attr]").forEach(function (el) {
      el.__enA = el.__enA || {};
      el.getAttribute("data-i18n-attr").split(",").forEach(function (a) {
        if (el.__enA[a] == null) el.__enA[a] = el.getAttribute(a) || "";
        el.setAttribute(a, t(el.__enA[a]));
      });
    });
    $$("[data-action=lang]").forEach(function (b) {
      var other = lang === "fa" ? "en" : "fa";
      b.textContent = other === "fa" ? "فارسی" : "English";
      b.lang = other; b.dir = other === "fa" ? "rtl" : "ltr";
      b.title = other === "fa" ? "نمایش پنل مدیریت به فارسی" : "Show the administration in English";
    });
    if (!st.site) document.title = t("Administration | MABNA Holding");
  }
  function setLang(l) {
    lang = l;
    try { localStorage.setItem(LANG_KEY, l); } catch (e) { /* private mode: the choice lasts for this page */ }
    applyStatic();
    if (st.site) { render(); if (st.undo) $("#undoBtn").disabled = !st.undo.length; }
    else if (!$("#loginError").hidden) $("#loginError").hidden = true;
  }
  applyStatic();

  /* ================================================================ global keys */
  document.addEventListener("keydown", function (e) {
    var mod = e.metaKey || e.ctrlKey;
    if (e.key === "Escape" && $("#app").classList.contains("is-menu")) { menu(false); $(".top__menu").focus(); }
    if (mod && e.key.toLowerCase() === "z" && !e.shiftKey && !e.target.matches("input,textarea") && st.site) { e.preventDefault(); undo(); }
    if (mod && e.key.toLowerCase() === "s" && st.site) { e.preventDefault(); location.hash = "#/publish"; }
  });
  window.addEventListener("beforeunload", function (e) {
    if (st.site && isDirty() && !st.publishing) { saveDraft.flush(); e.preventDefault(); e.returnValue = ""; }
  });

  boot();
})();
