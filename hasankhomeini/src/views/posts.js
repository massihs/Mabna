'use strict';
const { html, faNum, faDate, paragraphs } = require('../html');
const { icon } = require('./icons');
const { layout, crumbs } = require('./layout');
const { postUrl, cover, coverSrc, dateLine, videoPlayer, chips, relatedBlock, pager, pageHead } = require('./parts');
const C = require('../content');
const { keywordNames } = require('../keywords');

const PER = { news: 13, photo: 12, video: 12, book: 12, article: 10, note: 12, viewpoint: 10 };
const ACTIVE = { news: 'news', photo: 'news', video: 'news', book: 'works', article: 'works', note: 'works', viewpoint: 'works' };
const HEAD_ICON = { news: 'news', photo: 'camera', video: 'video', book: 'book', article: 'file', note: 'pen', viewpoint: 'chat' };
const meta = (p) => { try { return JSON.parse(p.meta || '{}'); } catch { return {}; } };
const readMin = (t) => Math.max(1, Math.round(String(t).split(/\s+/).length / 200));

// Each type gets its own list design
const LIST = {
  news: (items, page) => html`<div class="news-list">${items.map((p, i) => html`<a class="nl-item ${i === 0 && page === 1 ? 'lead-item' : ''}" href="${postUrl(p)}">
    ${cover(p)}<div><h2>${p.title}</h2>${dateLine(p.date)}<p>${p.summary}</p></div></a>`)}</div>`,
  photo: (items) => html`<div class="photo-grid">${items.map((p) => html`<a class="pg-item" href="${postUrl(p)}">${cover(p)}
    <span class="badge">${icon('camera')}${faNum(C.mediaOf(p.id).length)}</span><div><h2>${p.title}</h2>${dateLine(p.date)}</div></a>`)}</div>`,
  video: (items) => html`<div class="video-grid">${items.map((p) => html`<a class="vg-item" href="${postUrl(p)}"><span class="thumb">${cover(p)}<i>${icon('play')}</i></span>
    <h2>${p.title}</h2>${dateLine(p.date)}</a>`)}</div>`,
  book: (items) => html`<div class="shelf">${items.map((p) => { const m = meta(p); return html`<a class="book" href="${postUrl(p)}">
    <span class="book-cover">${cover(p, 'cover', 300, 420)}<i></i></span><h2>${p.title}</h2><small>${[m.publisher, m.year && faNum(m.year)].filter(Boolean).join(' · ')}</small></a>`; })}</div>`,
  article: (items) => html`<ol class="article-list">${items.map((p) => { const m = meta(p); return html`<li><a href="${postUrl(p)}">
    <div class="al-meta">${m.journal ? html`<b>${m.journal}</b>` : ''}${dateLine(p.date)}<span>${icon('file')}${faNum(readMin(p.body))} دقیقه مطالعه</span></div>
    <h2>${p.title}</h2><p>${m.abstract || p.summary}</p></a></li>`; })}</ol>`,
  note: (items) => html`<div class="notes">${items.map((p) => html`<a class="note" href="${postUrl(p)}">${icon('pen')}<h2>${p.title}</h2><p>${p.summary}</p>${dateLine(p.date)}</a>`)}</div>`,
  viewpoint: (items) => html`<div class="quotes">${items.map((p) => { const m = meta(p); return html`<a class="quote" href="${postUrl(p)}">
    <span class="qmark">«</span><blockquote>${p.summary}</blockquote><h2>${p.title}</h2><small>${m.source || ''}</small></a>`; })}</div>`,
};

function listPage(type, page) {
  const T = C.POST_TYPES[type];
  const per = PER[type];
  const total = C.countPosts(type);
  const items = C.posts(type, per, (page - 1) * per);
  const sib = ACTIVE[type] === 'works'
    ? [['book', 'کتاب‌ها'], ['article', 'مقالات'], ['note', 'یادداشت‌ها'], ['viewpoint', 'دیدگاه‌ها']]
    : [['news', 'اخبار'], ['photo', 'گزارش تصویری'], ['video', 'گزارش ویدئویی']];
  return layout({ title: T.label, active: ACTIVE[type], bodyClass: `list-${type}`, body: html`
    ${pageHead(T.label, `${faNum(total)} عنوان`, HEAD_ICON[type], `t-${type}`)}
    <div class="wrap">
      ${crumbs([ACTIVE[type] === 'works' ? ['/works', 'آثار و دیدگاه‌ها'] : ['/news', 'اخبار و رویدادها'], [null, T.label]])}
      <div class="seg">${sib.map(([t, l]) => html`<a class="${t === type ? 'on' : ''}" href="${C.POST_TYPES[t].path}">${l}</a>`)}</div>
      ${items.length ? LIST[type](items, page) : html`<p class="empty">هنوز مطلبی ثبت نشده است.</p>`}
      ${pager(page, total, per, T.path)}
    </div>` });
}

function worksHub() {
  const blocks = [['book', 'book'], ['article', 'file'], ['note', 'pen'], ['viewpoint', 'chat']];
  return layout({ title: 'آثار و دیدگاه‌ها', active: 'works', body: html`${pageHead('آثار و دیدگاه‌ها', 'کتاب‌ها، مقالات، یادداشت‌ها و دیدگاه‌ها، هر کدام در بخشی جداگانه', 'book', 't-works')}
    <div class="wrap">${crumbs([[null, 'آثار و دیدگاه‌ها']])}
    ${blocks.map(([t, ic]) => html`<section class="hub-sec"><h2><a href="${C.POST_TYPES[t].path}">${icon(ic)}${C.POST_TYPES[t].label}</a><a class="more" href="${C.POST_TYPES[t].path}">همه ${icon('chevron')}</a></h2>
      ${LIST[t](C.posts(t, t === 'book' ? 6 : 3), 2)}</section>`)}</div>` });
}

// Single pages, one design per type
function single(p) {
  const T = C.POST_TYPES[p.type];
  const m = meta(p);
  const kws = chips(keywordNames('post', p.id));
  const rel = relatedBlock(C.related('post', p.id));
  const head = (extra = '') => html`<header class="art-head plain"><div><small>${T.single}</small><h1>${p.title}</h1>${dateLine(p.date)}${extra}</div></header>`;
  const cr = crumbs([[T.path, T.label], [null, p.title]]);
  let body;
  switch (p.type) {
    case 'book':
      body = html`<div class="wrap book-page">${cr}<div class="bp-grid">
        <div class="book-cover big">${cover(p, 'cover', 360, 500)}<i></i></div>
        <div><small class="kicker">${T.single}</small><h1>${p.title}</h1>
          <dl class="facts">${[['ناشر', m.publisher], ['سال انتشار', m.year && faNum(m.year)], ['تعداد صفحات', m.pages && faNum(m.pages)], ['شابک', m.isbn && faNum(m.isbn)]]
            .filter((r) => r[1]).map(([k, v]) => html`<div><dt>${k}</dt><dd>${v}</dd></div>`)}</dl>
          <p class="lead">${p.summary}</p>
          ${m.pdf ? html`<a class="btn" href="${m.pdf}">${icon('file')}دریافت نسخه PDF</a>` : ''}
        </div></div>
        ${m.toc && m.toc.length ? html`<section class="toc"><h2>فهرست مطالب</h2><ol>${m.toc.map((t) => html`<li>${t}</li>`)}</ol></section>` : ''}
        <div class="prose">${paragraphs(p.body)}</div>${kws}${rel}</div>`;
      break;
    case 'article':
      body = html`<div class="wrap narrow article-page">${cr}${head(html`<span class="date">${icon('file')}${faNum(readMin(p.body))} دقیقه مطالعه${m.journal ? ` · ${m.journal}` : ''}</span>`)}
        ${m.abstract ? html`<section class="abstract"><h2>چکیده</h2><p>${m.abstract}</p></section>` : ''}
        <div class="prose long">${paragraphs(p.body)}</div>${kws}${rel}</div>`;
      break;
    case 'note':
      body = html`<div class="wrap narrow note-page">${cr}<article class="paper">${head()}<div class="prose">${paragraphs(p.body)}</div></article>${kws}${rel}</div>`;
      break;
    case 'viewpoint':
      body = html`<div class="wrap narrow vp-page">${cr}<figure class="big-quote"><span class="qmark">«</span><blockquote>${p.summary}</blockquote>
        <figcaption>${m.source || ''}</figcaption></figure>${head()}<div class="prose">${paragraphs(p.body)}</div>${kws}${rel}</div>`;
      break;
    case 'photo': {
      const imgs = C.mediaOf(p.id);
      body = html`<div class="wrap photo-page">${cr}${head(html`<span class="date">${icon('camera')}${faNum(imgs.length)} تصویر</span>`)}
        <p class="lead">${p.summary}</p>
        <div class="gallery" data-gallery>${imgs.map((im) => html`<a href="${im.url}" data-caption="${im.title}"><img src="${im.thumb || im.url}" alt="${im.title}" loading="lazy" width="480" height="320"></a>`)}</div>
        <div class="prose">${paragraphs(p.body)}</div>${kws}${rel}</div>`;
      break;
    }
    case 'video': {
      const v = C.mediaOf(p.id).find((x) => x.kind === 'video');
      body = html`<div class="wrap video-page">${cr}${v ? videoPlayer(v.provider, v.provider_id || v.url, p.title, coverSrc(p)) : ''}
        ${head()}<p class="lead">${p.summary}</p><div class="prose">${paragraphs(p.body)}</div>${kws}${rel}</div>`;
      break;
    }
    default:
      body = html`<div class="wrap narrow news-page">${cr}${head()}<img class="cover wide" src="${coverSrc(p)}" alt="" width="1200" height="640">
        <p class="lead">${p.summary}</p><div class="prose">${paragraphs(p.body)}</div>${kws}${rel}</div>`;
  }
  return layout({ title: p.title, active: ACTIVE[p.type], description: p.summary, bodyClass: `single-${p.type}`, body });
}

module.exports = { listPage, worksHub, single };
