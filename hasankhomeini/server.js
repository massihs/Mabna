'use strict';
// Zero-dependency web server (Node >= 22.5). Pages are rendered on the server,
// compressed once and kept in memory until the admin panel changes something.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const crypto = require('node:crypto');

const { run } = require('./src/db');
const C = require('./src/content');
const admin = require('./src/admin');
const home = require('./src/views/home');
const L = require('./src/views/lessons');
const P = require('./src/views/posts');
const M = require('./src/views/misc');
const { placeholder } = require('./src/placeholder');

const PORT = Number(process.env.PORT) || 3000;
const PUBLIC = path.join(__dirname, 'public');
const TYPES = { '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.woff2': 'font/woff2',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.mp4': 'video/mp4', '.txt': 'text/plain; charset=utf-8' };

// ---------- page cache ----------
const pageCache = new Map();
const MAX_CACHE = 800;
function onWrite() { pageCache.clear(); C.invalidate(); }

function sendHtml(req, res, status, body, cacheKey) {
  const buf = Buffer.from(String(body));
  const entry = { status, raw: buf, gz: zlib.gzipSync(buf, { level: 6 }), etag: `"${crypto.createHash('sha1').update(buf).digest('base64url').slice(0, 16)}"` };
  if (cacheKey && status === 200) {
    if (pageCache.size >= MAX_CACHE) pageCache.delete(pageCache.keys().next().value);
    pageCache.set(cacheKey, entry);
  }
  return writeEntry(req, res, entry);
}

function writeEntry(req, res, e, type = 'text/html; charset=utf-8', cacheControl = 'no-cache') {
  if (req.headers['if-none-match'] === e.etag) { res.writeHead(304, { ETag: e.etag }); return res.end(); }
  const gz = /\bgzip\b/.test(req.headers['accept-encoding'] || '');
  res.writeHead(e.status || 200, {
    'Content-Type': type, 'Cache-Control': cacheControl, ETag: e.etag, Vary: 'Accept-Encoding',
    ...(gz ? { 'Content-Encoding': 'gzip' } : {}),
    'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin',
  });
  res.end(req.method === 'HEAD' ? undefined : gz ? e.gz : e.raw);
}

// ---------- static files: read and compressed once ----------
const staticCache = new Map();
function serveStatic(req, res, rel) {
  const file = path.normalize(path.join(PUBLIC, rel));
  if (!file.startsWith(PUBLIC + path.sep)) return false;
  let e = staticCache.get(file);
  if (!e) {
    let st;
    try { st = fs.statSync(file); } catch { return false; }
    if (!st.isFile()) return false;
    const ext = path.extname(file).toLowerCase();
    if (st.size > 2 * 1024 * 1024) { // big media: stream with range support, never cached in memory
      return streamFile(req, res, file, st, TYPES[ext] || 'application/octet-stream');
    }
    const buf = fs.readFileSync(file);
    const compressible = /\.(css|js|svg|txt)$/.test(ext);
    e = { raw: buf, gz: compressible ? zlib.gzipSync(buf, { level: 9 }) : buf, type: TYPES[ext] || 'application/octet-stream', etag: `"${st.size.toString(36)}-${st.mtimeMs.toString(36)}"`, compressible };
    staticCache.set(file, e);
  }
  if (!e.compressible) {
    if (req.headers['if-none-match'] === e.etag) { res.writeHead(304); res.end(); return true; }
    res.writeHead(200, { 'Content-Type': e.type, 'Cache-Control': 'public, max-age=31536000, immutable', ETag: e.etag, 'Content-Length': e.raw.length });
    res.end(req.method === 'HEAD' ? undefined : e.raw);
    return true;
  }
  writeEntry(req, res, e, e.type, 'public, max-age=31536000, immutable');
  return true;
}

function streamFile(req, res, file, st, type) {
  const range = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '');
  if (range) {
    const start = range[1] ? Number(range[1]) : 0;
    const end = range[2] ? Math.min(Number(range[2]), st.size - 1) : st.size - 1;
    if (start > end || start >= st.size) { res.writeHead(416, { 'Content-Range': `bytes */${st.size}` }); res.end(); return true; }
    res.writeHead(206, { 'Content-Type': type, 'Content-Range': `bytes ${start}-${end}/${st.size}`, 'Accept-Ranges': 'bytes', 'Content-Length': end - start + 1 });
    fs.createReadStream(file, { start, end }).pipe(res);
  } else {
    res.writeHead(200, { 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Content-Length': st.size, 'Cache-Control': 'public, max-age=86400' });
    fs.createReadStream(file).pipe(res);
  }
  return true;
}

// ---------- helpers ----------
function readBody(req, limit = 1e6) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', (c) => { size += c.length; if (size > limit) { reject(new Error('too large')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => resolve(new URLSearchParams(Buffer.concat(chunks).toString('utf8'))));
    req.on('error', reject);
  });
}
const redirect = (res, to) => { res.writeHead(303, { Location: to }); res.end(); };
const pageNum = (url) => Math.max(1, Math.min(10000, Number(url.searchParams.get('page')) || 1));

// ---------- routes ----------
const postRoutes = Object.entries(C.POST_TYPES).map(([type, t]) => [type, t.path]);

function route(req, url) {
  const p = decodeURIComponent(url.pathname).replace(/\/+$/, '') || '/';
  let m;
  if (p === '/') return home();
  if (p === '/lessons') return L.lessonsIndex(url.searchParams.get('view'));
  if ((m = /^\/lessons\/([\w-]+)$/.exec(p))) {
    const c = C.lessonTree().bySlug.get(m[1]);
    if (!c) return null;
    const year = Number(url.searchParams.get('year')) || null;
    const topic = Number(url.searchParams.get('topic')) || null;
    return L.coursePage(c, { year: year && c.years.has(year) ? year : null, topic });
  }
  if ((m = /^\/api\/course\/([\w-]+)$/.exec(p))) {
    const c = C.lessonTree().bySlug.get(m[1]);
    return c ? L.coursePanel(c, { bare: url.searchParams.has('tree') }) : null;
  }
  if ((m = /^\/session\/(\d+)$/.exec(p))) { const s = C.session(Number(m[1])); return s ? L.sessionPage(s) : null; }
  if (p === '/works') return P.worksHub();
  for (const [type, base] of postRoutes) {
    if (p === base) return P.listPage(type, pageNum(url));
    if (p.startsWith(`${base}/`)) { const post = C.post(p.slice(base.length + 1)); return post && post.type === type ? P.single(post) : null; }
  }
  if (p === '/media') return M.mediaPage('video', 1);
  if ((m = /^\/media\/(video|audio|photo)$/.exec(p))) return M.mediaPage(m[1], pageNum(url));
  if (p === '/keywords') return M.keywordsIndex();
  if ((m = /^\/keyword\/(.+)$/.exec(p))) { const k = C.keywordTree().bySlug.get(m[1]); return k ? M.keywordPage(k) : null; }
  if (p === '/search') return { nocache: true, body: M.searchPage(url.searchParams.get('q'), pageNum(url)) };
  if (p === '/about') return M.about();
  if (p === '/contact') return M.contact(url.searchParams.has('sent'));
  return null;
}

const server = http.createServer(async (req, res) => {
  const t0 = process.hrtime.bigint();
  let url, m;
  try { url = new URL(req.url, 'http://x'); } catch { res.writeHead(400); return res.end(); }
  try {
    if (url.pathname.startsWith('/admin')) {
      return await admin.handle(req, res, url, {
        send: (r, status, body, type) => { r.writeHead(status, { 'Content-Type': type || 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Frame-Options': 'DENY' }); r.end(String(body)); },
        redirect, readBody, onWrite,
      });
    }
    if (req.method === 'POST' && url.pathname === '/contact') {
      const f = await readBody(req, 20000);
      if ((f.get('name') || '').trim() && (f.get('message') || '').trim()) run('INSERT INTO messages(name, email, message) VALUES (?, ?, ?)', f.get('name').slice(0, 80), (f.get('email') || '').slice(0, 120), f.get('message').slice(0, 4000));
      return redirect(res, '/contact?sent=1');
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }

    if ((m = /^\/img\/ph\/(\w{1,12})\.svg$/.exec(url.pathname))) {
      const e = placeholder(m[1]);
      return writeEntry(req, res, e, 'image/svg+xml', 'public, max-age=604800');
    }
    if (/^\/(css|js|fonts|img|media)\//.test(url.pathname) && serveStatic(req, res, url.pathname)) return;

    const key = url.pathname + url.search;
    const hit = pageCache.get(key);
    if (hit) { res.setHeader('X-Cache', 'HIT'); return writeEntry(req, res, hit); }
    const out = route(req, url);
    if (!out) return sendHtml(req, res, 404, M.notFound());
    if (out.nocache) return sendHtml(req, res, 200, out.body);
    res.setHeader('X-Cache', 'MISS');
    res.setHeader('Server-Timing', `render;dur=${Number(process.hrtime.bigint() - t0) / 1e6}`);
    return sendHtml(req, res, 200, out, key);
  } catch (e) {
    console.error(e);
    if (!res.headersSent) { res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('خطای داخلی سرور'); }
  }
});

if (require.main === module) {
  server.listen(PORT, () => console.log(`http://localhost:${PORT}`));
}
module.exports = { server };
