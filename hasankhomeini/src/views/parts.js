'use strict';
const { html, faNum, faDate, yearLabel } = require('../html');
const { icon } = require('./icons');
const { POST_TYPES } = require('../content');

const postUrl = (p) => `${POST_TYPES[p.type].path}/${encodeURIComponent(p.slug)}`;
const sessionUrl = (s) => `/session/${s.id}`;
const itemUrl = (it) => (it.kind === 'session' ? sessionUrl(it) : postUrl(it));
const coverSrc = (p) => p.cover || `/img/ph/${p.id || 0}.svg`;

function cover(p, cls = 'cover', w = 640, h = 400) {
  return html`<img class="${cls}" src="${coverSrc(p)}" width="${w}" height="${h}" loading="lazy" decoding="async" alt="">`;
}

function dateLine(d) {
  return d ? html`<span class="date">${icon('calendar')}${faDate(d)}</span>` : '';
}

// Videos are lazy: nothing from the video host loads until the visitor presses play.
function videoPlayer(provider, id, title, poster) {
  if (!id) return '';
  if (provider === 'file') {
    return html`<div class="player"><video controls preload="none" ${poster ? html`poster="${poster}"` : ''} src="${id}"></video></div>`;
  }
  if (provider === 'aparat' && /^[A-Za-z0-9]+$/.test(id) && id !== 'DEMO') {
    const src = `https://www.aparat.com/video/video/embed/videohash/${id}/vt/frame`;
    return html`<div class="player facade" data-embed="${src}">
      <img src="${poster || `/img/ph/v${id.length}.svg`}" alt="" loading="lazy">
      <button class="play" aria-label="پخش ${title}">${icon('play')}</button></div>`;
  }
  return html`<div class="player demo"><img src="${poster || '/img/ph/9.svg'}" alt="">
    <p>ویدئوی نمونه — شناسه ویدئو (آپارات یا فایل روی سرور) را در پنل مدیریت وارد کنید.</p></div>`;
}

function audioPlayer(url, title = '') {
  if (!url) return '';
  return html`<div class="audio">${icon('mic')}<div><b>${title || 'فایل صوتی'}</b><audio controls preload="none" src="${url}"></audio></div><a class="dl" href="${url}" download>دانلود</a></div>`;
}

function chips(keywords) {
  if (!keywords.length) return '';
  return html`<div class="chips">${icon('tag')}${keywords.map((k) => html`<a class="chip" href="/keyword/${encodeURIComponent(k.slug)}">${k.name}</a>`)}</div>`;
}

function relatedBlock(items) {
  if (!items.length) return '';
  return html`<section class="related"><h3>${icon('layers')}مطالب مرتبط</h3><ul>
    ${items.map((it) => html`<li><a href="${itemUrl(it)}">
      <small>${it.kind === 'session' ? `${it.course_title} · ${yearLabel(it.year_start)}` : POST_TYPES[it.type].single}</small>
      <span>${it.kind === 'session' ? `جلسه ${faNum(it.number)}: ${it.title}` : it.title}</span></a></li>`)}
  </ul></section>`;
}

function pager(page, total, per, base) {
  const pages = Math.ceil(total / per);
  if (pages <= 1) return '';
  const sep = base.includes('?') ? '&' : '?';
  const nums = [];
  for (let i = 1; i <= pages; i++) if (i === 1 || i === pages || Math.abs(i - page) <= 2) nums.push(i); else if (nums[nums.length - 1] !== '…') nums.push('…');
  return html`<nav class="pager" aria-label="صفحه‌ها">${nums.map((n) => (n === '…' ? html`<span>…</span>`
    : n === page ? html`<b aria-current="page">${faNum(n)}</b>` : html`<a href="${base}${n > 1 ? `${sep}page=${n}` : ''}">${faNum(n)}</a>`))}</nav>`;
}

function pageHead(title, sub, iconName, variant = '') {
  return html`<header class="phead ${variant}"><div class="phead-in">${iconName ? html`<span class="phead-icon">${icon(iconName)}</span>` : ''}
    <div><h1>${title}</h1>${sub ? html`<p>${sub}</p>` : ''}</div></div></header>`;
}

module.exports = { postUrl, sessionUrl, itemUrl, cover, coverSrc, dateLine, videoPlayer, audioPlayer, chips, relatedBlock, pager, pageHead };
