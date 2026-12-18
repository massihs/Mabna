'use strict';
const { html, raw, faNum, faDate, yearLabel } = require('../html');
const { icon } = require('./icons');
const { layout, crumbs } = require('./layout');
const { postUrl, cover, dateLine, pager, pageHead, audioPlayer, videoPlayer } = require('./parts');
const C = require('../content');
const { all } = require('../db');
const { normalize } = require('../keywords');

// ---------- multimedia ----------
function mediaPage(kind, page) {
  const tabs = html`<div class="seg"><a class="${kind === 'video' ? 'on' : ''}" href="/media/video">${icon('video')}ویدئو</a><a class="${kind === 'audio' ? 'on' : ''}" href="/media/audio">${icon('mic')}صوت</a><a class="${kind === 'photo' ? 'on' : ''}" href="/media/photo">${icon('camera')}تصاویر</a></div>`;
  let body, total = 0, per = 12;
  if (kind === 'video') {
    total = C.countMedia('video');
    const items = C.media('video', per, (page - 1) * per);
    body = html`<div class="video-wall">${items.map((m) => html`<figure>${videoPlayer(m.provider, m.provider_id || m.url, m.title, m.thumb)}<figcaption><b>${m.title}</b>${dateLine(m.date)}</figcaption></figure>`)}</div>`;
  } else if (kind === 'audio') {
    total = C.countMedia('audio');
    const items = C.media('audio', per, (page - 1) * per);
    const lessonsAudio = C.recentAudioSessions(8);
    body = html`<div class="audio-stack">${items.map((m) => audioPlayer(m.url, m.title))}</div>
      <h2 class="sub">${icon('mic')}صوت آخرین جلسات درس</h2>
      <ul class="audio-list wide">${lessonsAudio.map((s) => html`<li><a href="/session/${s.id}">${icon('play')}<span><b>${s.course_title}: ${s.topic_title}</b><small>جلسه ${faNum(s.number)} · ${faDate(s.date)}</small></span></a></li>`)}</ul>`;
  } else {
    total = C.countMedia('image'); per = 24;
    const items = C.media('image', per, (page - 1) * per);
    body = html`<div class="gallery" data-gallery>${items.map((m) => html`<a href="${m.url}" data-caption="${m.title}"><img src="${m.thumb || m.url}" alt="${m.title}" loading="lazy" width="480" height="320"></a>`)}</div>`;
  }
  const label = { video: 'ویدئو', audio: 'صوت', photo: 'تصاویر' }[kind];
  return layout({ title: `چندرسانه‌ای - ${label}`, active: 'media', body: html`${pageHead('چندرسانه‌ای', label, { video: 'video', audio: 'mic', photo: 'camera' }[kind], 't-media')}
    <div class="wrap">${crumbs([['/media/video', 'چندرسانه‌ای'], [null, label]])}${tabs}${body}${pager(page, total, per, `/media/${kind}`)}</div>` });
}

// ---------- keyword tree ----------
function kwNode(k, depth = 0) {
  const has = k.children.length > 0;
  const label = html`<a href="/keyword/${encodeURIComponent(k.slug)}">${k.name}</a><small>${faNum(k.total)}</small>${k.reviewed ? '' : html`<em title="ساخته‌شده به صورت خودکار، بازبینی‌نشده">خودکار</em>`}`;
  if (!has) return html`<li class="kw-leaf">${label}</li>`;
  return html`<li><details ${depth === 0 ? raw('open') : ''}><summary>${label}</summary><ul>${k.children.map((c) => kwNode(c, depth + 1))}</ul></details></li>`;
}

function keywordsIndex() {
  const { roots } = C.keywordTree();
  const reviewed = roots.filter((r) => r.reviewed || r.children.length);
  const auto = roots.filter((r) => !r.reviewed && !r.children.length);
  return layout({ title: 'درختواره کلیدواژه‌ها', active: 'lessons', body: html`${pageHead('درختواره کلیدواژه‌ها', 'همه دروس، آثار و اخبار، به تفکیک موضوع', 'tree')}
    <div class="wrap">${crumbs([['/lessons', 'دروس'], [null, 'کلیدواژه‌ها']])}
      <div class="kw-filter"><input type="search" placeholder="فیلتر کلیدواژه‌ها…" data-kw-filter aria-label="فیلتر کلیدواژه‌ها"></div>
      <ul class="kw-tree" data-kw-tree>${reviewed.map((k) => kwNode(k))}</ul>
      ${auto.length ? html`<details class="kw-auto"><summary>کلیدواژه‌های خودکار در انتظار جای‌گذاری در درخت (${faNum(auto.length)})</summary>
        <div class="chips plain">${auto.map((k) => html`<a class="chip" href="/keyword/${encodeURIComponent(k.slug)}">${k.name}<small>${faNum(k.item_count)}</small></a>`)}</div></details>` : ''}
    </div>` });
}

function keywordPage(k) {
  const path = C.keywordPath(k);
  const ids = C.descendantIds(k);
  const { sessions, posts } = C.itemsForKeywords(ids);
  // group sessions: course → year → topic, so they read as a small tree too
  const groups = new Map();
  for (const s of sessions) {
    const key = `${s.course_id}`;
    if (!groups.has(key)) groups.set(key, { title: s.course_title, slug: s.course_slug, years: new Map() });
    const g = groups.get(key);
    const yk = `${s.year_start}|${s.topic_title}`;
    if (!g.years.has(yk)) g.years.set(yk, []);
    g.years.get(yk).push(s);
  }
  const byType = new Map();
  for (const p of posts) { if (!byType.has(p.type)) byType.set(p.type, []); byType.get(p.type).push(p); }
  return layout({ title: k.name, active: 'lessons', body: html`${pageHead(k.name, `${faNum(sessions.length)} جلسه درس · ${faNum(posts.length)} مطلب`, 'tag')}
    <div class="wrap">
      ${crumbs([['/keywords', 'کلیدواژه‌ها'], ...path.slice(0, -1).map((p) => [`/keyword/${encodeURIComponent(p.slug)}`, p.name]), [null, k.name]])}
      ${k.children.length ? html`<div class="chips plain sub-kw"><b>زیرشاخه‌ها:</b>${k.children.map((c) => html`<a class="chip" href="/keyword/${encodeURIComponent(c.slug)}">${c.name}<small>${faNum(c.total)}</small></a>`)}</div>` : ''}
      ${groups.size ? html`<section class="hub-sec"><h2>${icon('tree')}دروس</h2><ul class="tree" role="tree">
        ${[...groups.values()].map((g) => html`<li role="treeitem"><details open><summary class="t-year"><b>${g.title}</b></summary><ul role="group">
          ${[...g.years].map(([yk, list]) => { const [y, t] = yk.split('|'); return html`<li><details><summary class="t-topic"><b>${yearLabel(Number(y))} · ${t}</b><small>${faNum(list.length)} جلسه</small></summary>
            <ol class="t-sessions">${list.map((s) => html`<li><a href="/session/${s.id}"><span class="n">${faNum(s.number)}</span><span>${s.title}</span><time>${faDate(s.date)}</time></a></li>`)}</ol></details></li>`; })}
        </ul></details></li>`)}</ul></section>` : ''}
      ${[...byType].map(([type, list]) => html`<section class="hub-sec"><h2>${C.POST_TYPES[type].label}</h2>
        <ul class="plain-list">${list.map((p) => html`<li><a href="${postUrl(p)}">${p.title}</a>${dateLine(p.date)}</li>`)}</ul></section>`)}
      ${!sessions.length && !posts.length ? html`<p class="empty">هنوز مطلبی با این کلیدواژه ثبت نشده است.</p>` : ''}
    </div>` });
}

// ---------- search (SQLite FTS5) ----------
function searchPage(qs, page) {
  const q = normalize(qs || '').slice(0, 100);
  let results = [], total = 0;
  const per = 20;
  if (q) {
    const terms = q.split(/\s+/).filter(Boolean).map((t) => `"${t.replace(/"/g, '')}"*`).join(' ');
    try {
      total = all('SELECT count(*) AS n FROM search WHERE search MATCH ?', terms)[0].n;
      results = all(`SELECT kind, item_id, snippet(search, 3, '[[', ']]', '…', 14) AS snip FROM search WHERE search MATCH ? ORDER BY rank LIMIT ? OFFSET ?`, terms, per, (page - 1) * per)
        .map((r) => (r.kind === 'session' ? { ...r, s: C.session(r.item_id) } : { ...r, p: C.postById(r.item_id) }));
    } catch { results = []; }
  }
  const snip = (s) => html`${String(s || '').split(/(\[\[.*?\]\])/).map((part) => (part.startsWith('[[') ? html`<mark>${part.slice(2, -2)}</mark>` : part))}`;
  return layout({ title: 'جست‌وجو', body: html`${pageHead('جست‌وجو', q ? `${faNum(total)} نتیجه برای «${q}»` : '', 'search')}
    <div class="wrap narrow"><form class="big-search" action="/search">${icon('search')}<input name="q" value="${q}" placeholder="عبارت مورد نظر…" autofocus><button class="btn">جست‌وجو</button></form>
    <ol class="results">${results.map((r) => (r.s ? html`<li><a href="/session/${r.s.id}"><small>درس · ${r.s.course_title} · ${yearLabel(r.s.year_start)}</small><b>جلسه ${faNum(r.s.number)}: ${r.s.title}</b><p>${snip(r.snip)}</p></a></li>`
      : r.p ? html`<li><a href="${postUrl(r.p)}"><small>${C.POST_TYPES[r.p.type].single}</small><b>${r.p.title}</b><p>${snip(r.snip)}</p></a></li>` : ''))}</ol>
    ${pager(page, total, per, `/search?q=${encodeURIComponent(q)}`)}</div>` });
}

function simplePage(title, active, content) {
  return layout({ title, active, body: html`${pageHead(title, '', active === 'contact' ? 'mail' : 'user')}<div class="wrap narrow">${crumbs([[null, title]])}<div class="prose">${content}</div></div>` });
}

const about = () => simplePage('آشنایی', 'about', html`<p>این صفحه برای زندگی‌نامه و معرفی فعالیت‌ها در نظر گرفته شده است. متن آن از پنل مدیریت یا هنگام انتقال محتوای سایت فعلی جایگزین می‌شود.</p><h2 id="activities">فعالیت‌ها</h2><p>فهرست فعالیت‌های علمی، فرهنگی و اجتماعی.</p>`);
const contact = (sent) => simplePage('ارتباط با مخاطبین', 'contact', html`${sent ? html`<p class="ok">پیام شما ثبت شد. سپاس از همراهی شما.</p>` : ''}
  <form class="contact" method="post" action="/contact"><label>نام<input name="name" required maxlength="80"></label><label>رایانامه<input name="email" type="email" maxlength="120"></label>
  <label>پیام<textarea name="message" rows="6" required maxlength="4000"></textarea></label><button class="btn">ارسال پیام</button></form>`);
const notFound = () => layout({ title: 'یافت نشد', body: html`<div class="wrap narrow nf"><h1>۴۰۴</h1><p>صفحه‌ای که دنبالش بودید پیدا نشد.</p><a class="btn" href="/">بازگشت به صفحه اول</a></div>` });

module.exports = { mediaPage, keywordsIndex, keywordPage, searchPage, about, contact, notFound };
