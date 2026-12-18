'use strict';
// Admin panel: add today's lessons, edit earlier ones, correct keywords by hand,
// arrange the keyword tree, manage news / works / media.
const crypto = require('node:crypto');
const { html, raw, faNum, yearLabel, toEnDigits } = require('./html');
const { all, get, run, tx, setting, setSetting } = require('./db');
const K = require('./keywords');
const C = require('./content');
const { COURSE_ICONS, icon } = require('./views/icons');

const PASSWORD = process.env.ADMIN_PASSWORD || crypto.randomBytes(9).toString('base64url');
if (!process.env.ADMIN_PASSWORD) console.log(`[admin] ADMIN_PASSWORD not set; temporary password for this run: ${PASSWORD}`);
const tokens = new Map(); // token -> expiry
const failed = new Map(); // ip -> {n, until}

const HERO_BGS = ['night', 'gold', 'maze', 'dawn'];

function isAuthed(req) {
  const m = /(?:^|;\s*)adm=([\w-]+)/.exec(req.headers.cookie || '');
  const exp = m && tokens.get(m[1]);
  return Boolean(exp && exp > Date.now());
}

function page(title, body) {
  return html`<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} | مدیریت</title><meta name="robots" content="noindex"><link rel="stylesheet" href="/css/site.css"><script defer src="/js/admin.js"></script></head>
<body class="admin"><header class="adm-bar"><a href="/admin"><b>پنل مدیریت</b></a><nav>
<a href="/admin/sessions">دروس</a><a href="/admin/posts?type=news">اخبار</a><a href="/admin/posts?type=photo">گزارش تصویری</a><a href="/admin/posts?type=video">گزارش ویدئویی</a>
<a href="/admin/posts?type=book">کتاب</a><a href="/admin/posts?type=article">مقاله</a><a href="/admin/posts?type=note">یادداشت</a><a href="/admin/posts?type=viewpoint">دیدگاه</a>
<a href="/admin/media">رسانه</a><a href="/admin/keywords">کلیدواژه‌ها</a><a href="/admin/courses">درس‌ها</a><a href="/admin/settings">تنظیمات</a><a href="/admin/messages">پیام‌ها</a><a href="/" target="_blank">مشاهده سایت</a></nav></header>
<main class="adm">${body}</main></body></html>`;
}

const field = (label, input, hint = '') => html`<label class="f"><span>${label}</span>${input}${hint ? html`<small>${hint}</small>` : ''}</label>`;
const kwField = (value) => field('کلیدواژه‌ها', html`<div class="kw-input"><input name="keywords" value="${value}" list="kwlist" data-kw-input>
  <button type="button" class="btn ghost" data-suggest>پیشنهاد خودکار</button></div><datalist id="kwlist">${all('SELECT name FROM keywords ORDER BY item_count DESC LIMIT 400').map((k) => html`<option value="${k.name}">`)}</datalist>`,
'با ویرگول (،) جدا کنید. اگر خالی بماند، کلیدواژه‌ها به صورت خودکار از عنوان و متن استخراج می‌شوند.');

function loginPage(err) {
  return html`<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ورود</title><link rel="stylesheet" href="/css/site.css"></head>
  <body class="admin login"><form method="post" action="/admin/login" class="login-box"><h1>ورود به پنل مدیریت</h1>${err ? html`<p class="err">${err}</p>` : ''}
  <input type="password" name="password" placeholder="رمز عبور" required autofocus><button class="btn">ورود</button></form></body></html>`;
}

// ---------- dashboard ----------
function dashboard() {
  const n = (sql) => get(sql).n;
  const stats = [
    ['جلسات درس', n('SELECT count(*) n FROM sessions'), '/admin/sessions'],
    ['مطالب', n('SELECT count(*) n FROM posts'), '/admin/posts?type=news'],
    ['رسانه', n('SELECT count(*) n FROM media'), '/admin/media'],
    ['کلیدواژه', n('SELECT count(*) n FROM keywords'), '/admin/keywords'],
    ['کلیدواژه بازبینی‌نشده', n('SELECT count(*) n FROM keywords WHERE reviewed = 0'), '/admin/keywords?filter=auto'],
    ['پیام تازه', n('SELECT count(*) n FROM messages'), '/admin/messages'],
  ];
  return page('داشبورد', html`<h1>داشبورد</h1><div class="stats">${stats.map(([l, v, h]) => html`<a href="${h}"><b>${faNum(v)}</b><span>${l}</span></a>`)}</div>
    <div class="quick"><a class="btn" href="/admin/session/new">+ ثبت جلسه درس امروز</a><a class="btn ghost" href="/admin/post/new?type=news">+ خبر تازه</a>
    <form method="post" action="/admin/rebuild" class="inline"><button class="btn ghost" title="شمارش کلیدواژه‌ها و ارتباط مطالب دوباره محاسبه می‌شود">بازسازی ارتباطات</button></form></div>`);
}

// ---------- sessions ----------
function sessionsList(qs) {
  const tree = C.lessonTree();
  const course = Number(qs.get('course')) || 0, year = Number(qs.get('year')) || 0;
  const where = [], args = [];
  if (course) { where.push('s.course_id = ?'); args.push(course); }
  if (year) { where.push('s.year_start = ?'); args.push(year); }
  const rows = all(`SELECT s.id, s.number, s.title, s.date, s.year_start, c.title AS course, t.title AS topic,
    (SELECT count(*) FROM item_keywords ik WHERE ik.kind='session' AND ik.item_id=s.id) AS kws,
    (SELECT count(*) FROM item_keywords ik WHERE ik.kind='session' AND ik.item_id=s.id AND ik.source='manual') AS manual
    FROM sessions s JOIN courses c ON c.id=s.course_id JOIN topics t ON t.id=s.topic_id ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
    ORDER BY s.date DESC, s.id DESC LIMIT 200`, ...args);
  return page('جلسات درس', html`<h1>جلسات درس <a class="btn" href="/admin/session/new">+ جلسه جدید</a></h1>
    <form class="adm-filter" method="get"><select name="course"><option value="">همه دروس</option>${tree.courses.map((c) => html`<option value="${c.id}" ${c.id === course ? raw('selected') : ''}>${c.title}</option>`)}</select>
    <select name="year"><option value="">همه سال‌ها</option>${tree.years.map((y) => html`<option value="${y}" ${y === year ? raw('selected') : ''}>${yearLabel(y)}</option>`)}</select><button class="btn ghost">فیلتر</button></form>
    <table class="tbl"><thead><tr><th>تاریخ</th><th>درس</th><th>سال</th><th>موضوع</th><th>جلسه</th><th>عنوان</th><th>کلیدواژه</th><th></th></tr></thead><tbody>
    ${rows.map((r) => html`<tr><td>${faNum(r.date)}</td><td>${r.course}</td><td>${yearLabel(r.year_start)}</td><td>${r.topic}</td><td>${faNum(r.number)}</td><td>${r.title}</td>
      <td>${faNum(r.kws)} ${r.manual ? html`<span class="pill ok">دستی</span>` : html`<span class="pill">خودکار</span>`}</td><td><a href="/admin/session/${r.id}">ویرایش</a> · <a href="/session/${r.id}" target="_blank">نمایش</a></td></tr>`)}
    </tbody></table><p class="muted">حداکثر ۲۰۰ ردیف آخر نمایش داده می‌شود؛ از فیلتر استفاده کنید.</p>`);
}

function sessionForm(s, err) {
  const tree = C.lessonTree();
  const isNew = !s.id;
  const kws = isNew ? '' : K.keywordNames('session', s.id).map((k) => k.name).join('، ');
  const topics = all('SELECT DISTINCT title FROM topics ORDER BY title');
  return page(isNew ? 'جلسه جدید' : 'ویرایش جلسه', html`<h1>${isNew ? 'ثبت جلسه جدید' : `ویرایش جلسه ${faNum(s.number)}`}</h1>${err ? html`<p class="err">${err}</p>` : ''}
  <form method="post" class="adm-form" data-suggest-form>
    <div class="row">
      ${field('درس', html`<select name="course_id" required>${tree.courses.map((c) => html`<option value="${c.id}" ${c.id === s.course_id ? raw('selected') : ''}>${c.title}</option>`)}</select>`)}
      ${field('سال تحصیلی (سال شروع)', html`<input name="year_start" type="number" min="1380" max="1450" required value="${s.year_start || ''}">`, 'مثلاً ۱۴۰۵ یعنی سال تحصیلی ۱۴۰۵-۱۴۰۶')}
      ${field('موضوع', html`<input name="topic" required value="${s.topic_title || ''}" list="topiclist"><datalist id="topiclist">${topics.map((t) => html`<option value="${t.title}">`)}</datalist>`, 'اگر موضوع تازه باشد، ساخته می‌شود')}
      ${field('شماره جلسه', html`<input name="number" type="number" min="1" required value="${s.number || ''}">`)}
      ${field('تاریخ (شمسی)', html`<input name="date" required pattern="[0-9۰-۹]{4}/[0-9۰-۹]{2}/[0-9۰-۹]{2}" placeholder="۱۴۰۵/۰۹/۲۷" value="${s.date || ''}">`)}
    </div>
    ${field('عنوان', html`<input name="title" required value="${s.title || ''}" data-title>`)}
    ${field('خلاصه', html`<textarea name="summary" rows="2">${s.summary || ''}</textarea>`)}
    ${field('متن جلسه', html`<textarea name="body" rows="12" data-body>${s.body || ''}</textarea>`, 'پاراگراف‌ها را با یک خط خالی از هم جدا کنید')}
    <div class="row">
      ${field('نشانی فایل صوتی', html`<input name="audio_url" value="${s.audio_url || ''}" dir="ltr">`)}
      ${field('ویدئو', html`<select name="video_provider"><option value="">بدون ویدئو</option>${['aparat', 'file'].map((p) => html`<option value="${p}" ${s.video_provider === p ? raw('selected') : ''}>${p === 'aparat' ? 'آپارات' : 'فایل روی سرور'}</option>`)}</select>`)}
      ${field('شناسه آپارات یا نشانی فایل', html`<input name="video_id" value="${s.video_id || ''}" dir="ltr">`)}
    </div>
    ${kwField(kws)}
    <div class="actions"><button class="btn">ذخیره</button>${isNew ? '' : html`<a class="btn ghost" href="/session/${s.id}" target="_blank">نمایش</a>`}</div>
  </form>`);
}

function saveSession(id, f) {
  const course_id = Number(f.get('course_id'));
  const year_start = Number(toEnDigits(f.get('year_start')));
  const number = Number(toEnDigits(f.get('number')));
  const date = toEnDigits(f.get('date') || '').trim();
  const title = (f.get('title') || '').trim();
  const topicTitle = K.normalize(f.get('topic') || '');
  if (!course_id || !year_start || !number || !title || !topicTitle || !/^\d{4}\/\d{2}\/\d{2}$/.test(date)) throw new Error('همه فیلدهای ضروری را درست وارد کنید (تاریخ به شکل ۱۴۰۵/۰۹/۲۷).');
  return tx(() => {
    let t = get('SELECT id FROM topics WHERE course_id = ? AND year_start = ? AND title = ?', course_id, year_start, topicTitle);
    if (!t) {
      const sort = (get('SELECT max(sort) m FROM topics WHERE course_id = ? AND year_start = ?', course_id, year_start).m || 0) + 1;
      t = { id: Number(run('INSERT INTO topics(course_id, year_start, title, sort) VALUES (?, ?, ?, ?)', course_id, year_start, topicTitle, sort).lastInsertRowid) };
    }
    const vals = [course_id, t.id, year_start, number, title, date, f.get('summary') || '', f.get('body') || '', (f.get('audio_url') || '').trim(), f.get('video_provider') || '', (f.get('video_id') || '').trim()];
    const dup = get('SELECT id FROM sessions WHERE topic_id = ? AND number = ?', t.id, number);
    if (dup && dup.id !== id) throw new Error('این شماره جلسه برای این موضوع قبلاً ثبت شده است.');
    if (id) run(`UPDATE sessions SET course_id=?, topic_id=?, year_start=?, number=?, title=?, date=?, summary=?, body=?, audio_url=?, video_provider=?, video_id=?, updated_at=unixepoch() WHERE id=?`, ...vals, id);
    else id = Number(run(`INSERT INTO sessions(course_id, topic_id, year_start, number, title, date, summary, body, audio_url, video_provider, video_id) VALUES (?,?,?,?,?,?,?,?,?,?,?)`, ...vals).lastInsertRowid);
    run('DELETE FROM topics WHERE id NOT IN (SELECT DISTINCT topic_id FROM sessions)');
    applyKeywords('session', id, title, `${f.get('summary') || ''}\n${f.get('body') || ''}`, f.get('keywords'));
    return id;
  });
}

function applyKeywords(kind, id, title, body, typed) {
  const manual = String(typed || '').split(/[،,\n]/).map((s) => s.trim()).filter(Boolean);
  if (manual.length) K.setItemKeywords(kind, id, manual, 'manual');
  else K.setItemKeywords(kind, id, K.extract(title, body), 'auto');
  K.indexItem(kind, id, title, body);
}

// ---------- posts ----------
function postsList(type) {
  const T = C.POST_TYPES[type];
  if (!T) return null;
  const rows = all('SELECT id, slug, title, date, featured FROM posts WHERE type = ? ORDER BY date DESC, id DESC LIMIT 300', type);
  return page(T.label, html`<h1>${T.label} <a class="btn" href="/admin/post/new?type=${type}">+ ${T.single} جدید</a></h1>
    <table class="tbl"><thead><tr><th>تاریخ</th><th>عنوان</th><th></th><th></th></tr></thead><tbody>
    ${rows.map((r) => html`<tr><td>${faNum(r.date)}</td><td>${r.title}</td><td>${r.featured ? html`<span class="pill ok">صفحه اول</span>` : ''}</td>
      <td><a href="/admin/post/${r.id}">ویرایش</a> · <a href="${T.path}/${encodeURIComponent(r.slug)}" target="_blank">نمایش</a></td></tr>`)}</tbody></table>`);
}

function postForm(p, err) {
  const isNew = !p.id;
  const T = C.POST_TYPES[p.type];
  const kws = isNew ? '' : K.keywordNames('post', p.id).map((k) => k.name).join('، ');
  const media = isNew ? [] : C.mediaOf(p.id);
  const mediaText = media.filter((m) => m.kind === 'image').map((m) => `${m.url} | ${m.title}`).join('\n');
  const video = media.find((m) => m.kind === 'video') || {};
  return page(`${T.single} ${isNew ? 'جدید' : ''}`, html`<h1>${isNew ? `${T.single} جدید` : `ویرایش ${T.single}`}</h1>${err ? html`<p class="err">${err}</p>` : ''}
  <form method="post" class="adm-form" data-suggest-form><input type="hidden" name="type" value="${p.type}">
    ${field('عنوان', html`<input name="title" required value="${p.title || ''}" data-title>`)}
    <div class="row">${field('تاریخ (شمسی)', html`<input name="date" required placeholder="۱۴۰۵/۰۹/۲۷" value="${p.date || ''}">`)}
      ${field('نشانی تصویر شاخص', html`<input name="cover" value="${p.cover || ''}" dir="ltr">`, 'خالی = تصویر طرح‌دار پیش‌فرض')}
      ${p.type === 'news' ? html`${field('نمایش در اسلایدر صفحه اول', html`<select name="featured"><option value="0">خیر</option><option value="1" ${p.featured ? raw('selected') : ''}>بله</option></select>`)}
      ${field('پس‌زمینه اسلاید', html`<select name="hero_bg">${HERO_BGS.map((b) => html`<option ${p.hero_bg === b ? raw('selected') : ''}>${b}</option>`)}</select>`, 'طرح‌های پس‌زمینه در public/img/bg')}` : ''}
    </div>
    ${field(p.type === 'viewpoint' ? 'متن نقل‌قول' : 'خلاصه / لید', html`<textarea name="summary" rows="3">${p.summary || ''}</textarea>`)}
    ${field('متن کامل', html`<textarea name="body" rows="12" data-body>${p.body || ''}</textarea>`)}
    ${p.type === 'photo' ? field('تصاویر گزارش', html`<textarea name="images" rows="6" dir="ltr">${mediaText}</textarea>`, 'هر خط یک تصویر:  نشانی | عنوان') : ''}
    ${p.type === 'video' ? html`<div class="row">${field('ویدئو', html`<select name="video_provider"><option value="aparat" ${video.provider === 'aparat' ? raw('selected') : ''}>آپارات</option><option value="file" ${video.provider === 'file' ? raw('selected') : ''}>فایل روی سرور</option></select>`)}
      ${field('شناسه آپارات یا نشانی فایل', html`<input name="video_id" value="${video.provider_id || video.url || ''}" dir="ltr">`)}</div>` : ''}
    ${['book', 'article', 'viewpoint'].includes(p.type) ? field('مشخصات تکمیلی (JSON)', html`<textarea name="meta" rows="5" dir="ltr">${JSON.stringify(JSON.parse(p.meta || '{}'), null, 1)}</textarea>`,
      p.type === 'book' ? 'publisher, year, pages, isbn, pdf, toc[]' : p.type === 'article' ? 'journal, abstract' : 'source') : ''}
    ${kwField(kws)}
    <div class="actions"><button class="btn">ذخیره</button></div>
  </form>`);
}

function savePost(id, f) {
  const type = f.get('type');
  if (!C.POST_TYPES[type]) throw new Error('نوع مطلب نامعتبر است.');
  const title = (f.get('title') || '').trim();
  const date = toEnDigits(f.get('date') || '').trim();
  if (!title || !/^\d{4}\/\d{2}\/\d{2}$/.test(date)) throw new Error('عنوان و تاریخ (به شکل ۱۴۰۵/۰۹/۲۷) ضروری است.');
  let meta = '{}';
  if (f.has('meta')) { try { meta = JSON.stringify(JSON.parse(f.get('meta') || '{}')); } catch { throw new Error('مشخصات تکمیلی باید JSON معتبر باشد.'); } }
  else if (id) meta = (C.postById(id) || {}).meta || '{}';
  return tx(() => {
    const vals = [type, title, date, f.get('summary') || '', f.get('body') || '', (f.get('cover') || '').trim(), Number(f.get('featured') || 0), f.get('hero_bg') || '', meta];
    if (id) run('UPDATE posts SET type=?, title=?, date=?, summary=?, body=?, cover=?, featured=?, hero_bg=?, meta=?, updated_at=unixepoch() WHERE id=?', ...vals, id);
    else {
      let slug = K.slugify(title), n = 1;
      while (get('SELECT 1 FROM posts WHERE slug = ?', slug)) slug = `${K.slugify(title)}-${++n}`;
      id = Number(run('INSERT INTO posts(type, title, date, summary, body, cover, featured, hero_bg, meta, slug) VALUES (?,?,?,?,?,?,?,?,?,?)', ...vals, slug).lastInsertRowid);
    }
    if (type === 'photo' && f.has('images')) {
      run("DELETE FROM media WHERE post_id = ? AND kind = 'image'", id);
      f.get('images').split('\n').map((l) => l.split('|').map((x) => x.trim())).filter((l) => l[0]).forEach(([url, t], i) =>
        run("INSERT INTO media(kind, title, date, url, thumb, post_id, sort) VALUES ('image', ?, ?, ?, ?, ?, ?)", t || title, date, url, url, id, i));
    }
    if (type === 'video' && f.get('video_id')) {
      run("DELETE FROM media WHERE post_id = ? AND kind = 'video'", id);
      const prov = f.get('video_provider') === 'file' ? 'file' : 'aparat';
      const v = f.get('video_id').trim();
      run("INSERT INTO media(kind, title, date, url, provider, provider_id, post_id) VALUES ('video', ?, ?, ?, ?, ?, ?)", title, date, prov === 'file' ? v : '', prov, prov === 'aparat' ? v : '', id);
    }
    applyKeywords('post', id, title, `${f.get('summary') || ''}\n${f.get('body') || ''}`, f.get('keywords'));
    return id;
  });
}

// ---------- standalone media (multimedia section) ----------
function mediaAdmin() {
  const rows = all('SELECT * FROM media WHERE post_id IS NULL ORDER BY date DESC, id DESC LIMIT 200');
  return page('رسانه', html`<h1>رسانه‌های بخش چندرسانه‌ای</h1>
    <form method="post" action="/admin/media" class="adm-form row">
      ${field('نوع', html`<select name="kind"><option value="video">ویدئو</option><option value="audio">صوت</option><option value="image">تصویر</option></select>`)}
      ${field('عنوان', html`<input name="title" required>`)}
      ${field('تاریخ', html`<input name="date" required placeholder="۱۴۰۵/۰۹/۲۷">`)}
      ${field('نشانی فایل یا شناسه آپارات', html`<input name="src" required dir="ltr">`, 'برای ویدئوی آپارات فقط شناسه (hash) را وارد کنید')}
      <div class="actions"><button class="btn">افزودن</button></div></form>
    <table class="tbl"><tbody>${rows.map((m) => html`<tr><td>${m.kind}</td><td>${faNum(m.date)}</td><td>${m.title}</td><td dir="ltr">${m.provider_id || m.url}</td>
      <td><form method="post" action="/admin/media/${m.id}/delete" data-confirm="حذف شود؟"><button class="link">حذف</button></form></td></tr>`)}</tbody></table>`);
}

function addMedia(f) {
  const kind = ['video', 'audio', 'image'].includes(f.get('kind')) ? f.get('kind') : 'image';
  const src = (f.get('src') || '').trim();
  const date = toEnDigits(f.get('date') || '').trim();
  const isAparat = kind === 'video' && /^[A-Za-z0-9]+$/.test(src);
  run('INSERT INTO media(kind, title, date, url, provider, provider_id, thumb) VALUES (?, ?, ?, ?, ?, ?, ?)',
    kind, f.get('title') || '', date, isAparat ? '' : src, kind === 'video' ? (isAparat ? 'aparat' : 'file') : '', isAparat ? src : '', kind === 'image' ? src : '');
}

// ---------- keywords ----------
function keywordsAdmin(qs) {
  const filter = qs.get('filter') || '';
  const s = K.normalize(qs.get('s') || '');
  const { roots } = C.keywordTree();
  const allKw = all('SELECT id, name FROM keywords ORDER BY name');
  const opts = (sel, self) => html`<option value="">— ریشه —</option>${allKw.filter((k) => k.id !== self).map((k) => html`<option value="${k.id}" ${k.id === sel ? raw('selected') : ''}>${k.name}</option>`)}`;
  const flat = [];
  const walk = (k, d) => { flat.push([k, d]); k.children.forEach((c) => walk(c, d + 1)); };
  roots.forEach((r) => walk(r, 0));
  const rows = flat.filter(([k]) => (filter !== 'auto' || !k.reviewed) && (!s || k.name.includes(s)));
  return page('کلیدواژه‌ها', html`<h1>درختواره کلیدواژه‌ها</h1>
    <p class="muted">کلیدواژه‌هایی که خودکار ساخته می‌شوند «بازبینی‌نشده» هستند. برای هر کدام والد را انتخاب کنید، نامش را اصلاح کنید یا آن را در کلیدواژه دیگری ادغام کنید.</p>
    <form class="adm-filter" method="get"><input name="s" value="${s}" placeholder="جست‌وجوی کلیدواژه"><select name="filter"><option value="">همه</option><option value="auto" ${filter === 'auto' ? raw('selected') : ''}>فقط بازبینی‌نشده</option></select><button class="btn ghost">نمایش</button></form>
    <form method="post" action="/admin/keyword/new" class="adm-form row">${field('کلیدواژه جدید', html`<input name="name" required>`)}${field('والد', html`<select name="parent_id">${opts(null, 0)}</select>`)}<div class="actions"><button class="btn">افزودن</button></div></form>
    <table class="tbl kw-admin"><thead><tr><th>کلیدواژه</th><th>تعداد</th><th>نام / والد</th><th>ادغام در</th></tr></thead><tbody>
    ${rows.map(([k, d]) => html`<tr class="${k.reviewed ? '' : 'unrev'}"><td style="padding-inline-start:${d * 1.4 + 0.6}rem">${d ? '└ ' : ''}<a href="/keyword/${encodeURIComponent(k.slug)}" target="_blank">${k.name}</a>${k.reviewed ? '' : html` <span class="pill">خودکار</span>`}</td>
      <td>${faNum(k.item_count)}</td>
      <td><form method="post" action="/admin/keyword/${k.id}" class="inline"><input name="name" value="${k.name}" size="14"><select name="parent_id">${opts(k.parent_id, k.id)}</select><button class="btn sm">ثبت</button></form></td>
      <td><form method="post" action="/admin/keyword/${k.id}/merge" class="inline" data-confirm="این کلیدواژه در مقصد ادغام و حذف می‌شود. ادامه می‌دهید؟"><select name="into">${opts(null, k.id)}</select><button class="btn sm ghost">ادغام</button></form>
        <form method="post" action="/admin/keyword/${k.id}/delete" class="inline" data-confirm="کلیدواژه از همه مطالب برداشته و حذف شود؟"><button class="link">حذف</button></form></td></tr>`)}
    </tbody></table>`);
}

function saveKeyword(id, f) {
  const name = K.normalize(f.get('name') || '');
  const parent = Number(f.get('parent_id')) || null;
  if (!name) throw new Error('نام خالی است');
  if (parent && K.wouldCycle(id, parent)) throw new Error('این والد باعث حلقه در درخت می‌شود.');
  const clash = get('SELECT id FROM keywords WHERE name = ? AND id <> ?', name, id);
  if (clash) { K.mergeKeyword(id, clash.id); return; }
  run('UPDATE keywords SET name = ?, parent_id = ?, reviewed = 1 WHERE id = ?', name, parent, id);
  K.invalidateVocab();
}

// ---------- courses ----------
function coursesAdmin() {
  const rows = all('SELECT * FROM courses ORDER BY sort, id');
  const form = (c) => html`<form method="post" action="/admin/course/${c.id || 'new'}" class="adm-form row course-row">
    <span class="ct-icon sm">${icon(c.icon || 'book')}</span>
    ${field('عنوان', html`<input name="title" required value="${c.title || ''}">`)}
    ${field('نشانی (slug)', html`<input name="slug" required value="${c.slug || ''}" dir="ltr" pattern="[a-z0-9-]+">`)}
    ${field('آیکون', html`<select name="icon">${COURSE_ICONS.map((i) => html`<option ${c.icon === i ? raw('selected') : ''}>${i}</option>`)}</select>`)}
    ${field('ترتیب', html`<input name="sort" type="number" value="${c.sort || 0}" style="width:5rem">`)}
    ${field('توضیح', html`<input name="description" value="${c.description || ''}">`)}
    <div class="actions"><button class="btn sm">${c.id ? 'ثبت' : 'افزودن درس'}</button></div></form>`;
  return page('درس‌ها', html`<h1>درس‌ها و آیکون‌ها</h1>${rows.map(form)}<h2>درس جدید</h2>${form({})}`);
}

function saveCourse(id, f) {
  const vals = [(f.get('title') || '').trim(), (f.get('slug') || '').trim().toLowerCase(), COURSE_ICONS.includes(f.get('icon')) ? f.get('icon') : 'book', Number(f.get('sort')) || 0, f.get('description') || ''];
  if (!vals[0] || !/^[a-z0-9-]+$/.test(vals[1])) throw new Error('عنوان و نشانی لاتین ضروری است.');
  if (id) run('UPDATE courses SET title=?, slug=?, icon=?, sort=?, description=? WHERE id=?', ...vals, id);
  else run('INSERT INTO courses(title, slug, icon, sort, description) VALUES (?,?,?,?,?)', ...vals);
}

function settingsPage() {
  return page('تنظیمات', html`<h1>تنظیمات</h1><form method="post" class="adm-form">
    ${field('متن نوار زرد بالای صفحه', html`<textarea name="ticker" rows="3">${setting('ticker')}</textarea>`, 'خالی بگذارید تا نوار نمایش داده نشود')}
    <div class="actions"><button class="btn">ذخیره</button></div></form>`);
}

function messagesPage() {
  const rows = all('SELECT * FROM messages ORDER BY id DESC LIMIT 200');
  return page('پیام‌ها', html`<h1>پیام‌های مخاطبان</h1><table class="tbl"><tbody>${rows.map((m) => html`<tr><td>${m.name}</td><td dir="ltr">${m.email}</td><td>${m.message}</td></tr>`)}</tbody></table>`);
}

// ---------- router ----------
async function handle(req, res, url, { send, redirect, readBody, onWrite }) {
  const p = url.pathname;
  const ip = req.socket.remoteAddress;

  if (p === '/admin/login') {
    if (req.method === 'POST') {
      const fl = failed.get(ip);
      if (fl && fl.until > Date.now()) return send(res, 429, loginPage('تلاش‌های ناموفق زیاد بود؛ چند دقیقه بعد دوباره امتحان کنید.'));
      const f = await readBody(req);
      const a = Buffer.from(String(f.get('password') || '')), b = Buffer.from(PASSWORD);
      if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
        failed.delete(ip);
        const t = crypto.randomBytes(24).toString('base64url');
        tokens.set(t, Date.now() + 12 * 3600e3);
        res.setHeader('Set-Cookie', `adm=${t}; HttpOnly; SameSite=Strict; Path=/; Max-Age=43200${process.env.HTTPS ? '; Secure' : ''}`);
        return redirect(res, '/admin');
      }
      const n = ((fl && fl.n) || 0) + 1;
      failed.set(ip, { n, until: n >= 5 ? Date.now() + 5 * 60e3 : 0 });
      return send(res, 401, loginPage('رمز عبور نادرست است.'));
    }
    return send(res, 200, loginPage());
  }
  if (!isAuthed(req)) return redirect(res, '/admin/login');
  if (req.method === 'POST') {
    // SameSite=Strict cookie + same-origin check against cross-site form posts
    const origin = req.headers.origin;
    if (origin && new URL(origin).host !== req.headers.host) return send(res, 403, 'forbidden');
  }

  try {
    if (p === '/admin' || p === '/admin/') return send(res, 200, dashboard());
    if (p === '/admin/logout') { res.setHeader('Set-Cookie', 'adm=; Max-Age=0; Path=/'); return redirect(res, '/'); }
    if (p === '/admin/sessions') return send(res, 200, sessionsList(url.searchParams));

    let m;
    if ((m = /^\/admin\/session\/(new|\d+)$/.exec(p))) {
      const id = m[1] === 'new' ? 0 : Number(m[1]);
      const existing = id ? C.session(id) : null;
      if (id && !existing) return send(res, 404, 'not found');
      if (req.method === 'POST') {
        const f = await readBody(req);
        try { const nid = saveSession(id, f); onWrite(); return redirect(res, `/admin/session/${nid}?saved=1`); }
        catch (e) { return send(res, 400, sessionForm({ ...Object.fromEntries(f), id, course_id: Number(f.get('course_id')), topic_title: f.get('topic') }, e.message)); }
      }
      const last = all('SELECT course_id, year_start FROM sessions ORDER BY id DESC LIMIT 1')[0] || {};
      return send(res, 200, sessionForm(existing || { course_id: last.course_id, year_start: last.year_start }));
    }

    if (p === '/admin/posts') { const out = postsList(url.searchParams.get('type')); return out ? send(res, 200, out) : send(res, 404, 'not found'); }
    if ((m = /^\/admin\/post\/(new|\d+)$/.exec(p))) {
      const id = m[1] === 'new' ? 0 : Number(m[1]);
      const existing = id ? C.postById(id) : { type: url.searchParams.get('type') || 'news', meta: '{}' };
      if (!existing || !C.POST_TYPES[existing.type]) return send(res, 404, 'not found');
      if (req.method === 'POST') {
        const f = await readBody(req);
        try { const nid = savePost(id, f); onWrite(); return redirect(res, `/admin/post/${nid}?saved=1`); }
        catch (e) { return send(res, 400, postForm({ ...existing, ...Object.fromEntries(f), id, meta: existing.meta }, e.message)); }
      }
      return send(res, 200, postForm(existing));
    }

    if (p === '/admin/media') {
      if (req.method === 'POST') { addMedia(await readBody(req)); onWrite(); return redirect(res, '/admin/media'); }
      return send(res, 200, mediaAdmin());
    }
    if ((m = /^\/admin\/media\/(\d+)\/delete$/.exec(p)) && req.method === 'POST') { run('DELETE FROM media WHERE id = ?', Number(m[1])); onWrite(); return redirect(res, '/admin/media'); }

    if (p === '/admin/keywords') return send(res, 200, keywordsAdmin(url.searchParams));
    if (p === '/admin/keyword/new' && req.method === 'POST') {
      const f = await readBody(req);
      const id = K.ensureKeyword(f.get('name'), { reviewed: 1, parentId: Number(f.get('parent_id')) || null });
      if (id) run('UPDATE keywords SET reviewed = 1 WHERE id = ?', id);
      onWrite(); return redirect(res, '/admin/keywords');
    }
    if ((m = /^\/admin\/keyword\/(\d+)(\/merge|\/delete)?$/.exec(p)) && req.method === 'POST') {
      const id = Number(m[1]);
      const f = await readBody(req);
      if (m[2] === '/merge') { const into = Number(f.get('into')); if (into) K.mergeKeyword(id, into); }
      else if (m[2] === '/delete') { run('DELETE FROM keywords WHERE id = ?', id); K.invalidateVocab(); K.rebuildAll(); }
      else saveKeyword(id, f);
      onWrite(); return redirect(res, `/admin/keywords${url.search}`);
    }

    if (p === '/admin/courses') return send(res, 200, coursesAdmin());
    if ((m = /^\/admin\/course\/(new|\d+)$/.exec(p)) && req.method === 'POST') { saveCourse(m[1] === 'new' ? 0 : Number(m[1]), await readBody(req)); onWrite(); return redirect(res, '/admin/courses'); }

    if (p === '/admin/settings') {
      if (req.method === 'POST') { setSetting('ticker', (await readBody(req)).get('ticker') || ''); onWrite(); return redirect(res, '/admin/settings'); }
      return send(res, 200, settingsPage());
    }
    if (p === '/admin/messages') return send(res, 200, messagesPage());
    if (p === '/admin/rebuild' && req.method === 'POST') { K.rebuildAll(); onWrite(); return redirect(res, '/admin'); }
    if (p === '/admin/suggest' && req.method === 'POST') {
      const f = await readBody(req);
      return send(res, 200, JSON.stringify(K.extract(f.get('title') || '', f.get('body') || '')), 'application/json; charset=utf-8');
    }
  } catch (e) {
    console.error(e);
    return send(res, 400, page('خطا', html`<p class="err">${e.message}</p><a href="javascript:history.back()">بازگشت</a>`));
  }
  return send(res, 404, page('یافت نشد', html`<p>صفحه یافت نشد.</p>`));
}

module.exports = { handle, HERO_BGS };
