'use strict';
const { html, raw, todayLabel } = require('../html');
const { icon } = require('./icons');
const { lessonTree } = require('../content');
const { setting } = require('../db');

const ASSET_V = Date.now().toString(36);

function nav(active) {
  const { courses } = lessonTree();
  const groups = [
    ['about', 'آشنایی', [['/about', 'زندگی‌نامه'], ['/about#activities', 'فعالیت‌ها']]],
    ['news', 'اخبار و رویدادها', [['/news', 'اخبار'], ['/photo-reports', 'گزارش‌های تصویری'], ['/video-reports', 'گزارش‌های ویدئویی']]],
    ['lessons', 'دروس', [['/lessons', 'همه دروس'], ...courses.map((c) => [`/lessons/${c.slug}`, c.title]), ['/keywords', 'درختواره کلیدواژه‌ها']]],
    ['works', 'آثار و دیدگاه‌ها', [['/books', 'کتاب‌ها'], ['/articles', 'مقالات'], ['/notes', 'یادداشت‌ها'], ['/viewpoints', 'دیدگاه‌های پیرامون امام (ره)']]],
    ['media', 'چندرسانه‌ای', [['/media/video', 'ویدئو'], ['/media/audio', 'صوت'], ['/media/photo', 'تصاویر']]],
  ];
  return html`<nav class="nav" aria-label="منوی اصلی"><ul>
    ${groups.map(([key, label, items]) => html`<li><details ${active === key ? raw('open') : ''}>
      <summary class="${active === key ? 'on' : ''}">${label}${icon('down', 'i caret')}</summary>
      <ul>${items.map(([href, t]) => html`<li><a href="${href}">${t}</a></li>`)}</ul>
    </details></li>`)}
    <li><a class="nav-link ${active === 'contact' ? 'on' : ''}" href="/contact">ارتباط با مخاطبین</a></li>
  </ul></nav>`;
}

function layout({ title, active = '', body, description = '', bodyClass = '' }) {
  const ticker = setting('ticker');
  const full = title ? `${title} | پایگاه اطلاع‌رسانی` : 'پایگاه اطلاع‌رسانی';
  return html`<!doctype html>
<html lang="fa" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${full}</title>
<meta name="description" content="${description || 'پایگاه اطلاع‌رسانی: دروس، آثار، اخبار و چندرسانه‌ای'}">
<link rel="preload" href="/fonts/vazirmatn.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/css/site.css?v=${ASSET_V}">
<link rel="icon" href="/img/logo.svg" type="image/svg+xml">
<script defer src="/js/site.js?v=${ASSET_V}"></script>
</head>
<body class="${bodyClass}">
<a class="skip" href="#main">رفتن به محتوا</a>
<aside class="side" id="side">
  <div class="side-date">${todayLabel()}</div>
  <a class="brand" href="/" aria-label="صفحه اول">
    <img src="/img/logo.svg" width="150" height="150" alt="">
    <span>پایگاه اطلاع‌رسانی<br>سیدحسن خمینی</span>
  </a>
  <form class="side-search" action="/search" role="search">
    ${icon('search')}<input name="q" placeholder="جست‌وجو" aria-label="جست‌وجو">
  </form>
  ${nav(active)}
</aside>
<button class="menu-btn" aria-controls="side" aria-expanded="false" aria-label="منو">${icon('menu')}</button>
<div class="page">
  ${ticker ? html`<div class="ticker" id="ticker"><p>${ticker}</p><button aria-label="بستن" data-close="ticker">${icon('close')}</button></div>` : ''}
  <main id="main">${body}</main>
  <footer class="foot">
    <div class="foot-cols">
      <div><h4>دروس</h4>${lessonTree().courses.slice(0, 5).map((c) => html`<a href="/lessons/${c.slug}">${c.title}</a>`)}</div>
      <div><h4>آثار</h4><a href="/books">کتاب‌ها</a><a href="/articles">مقالات</a><a href="/notes">یادداشت‌ها</a><a href="/viewpoints">دیدگاه‌ها</a></div>
      <div><h4>چندرسانه‌ای</h4><a href="/media/video">ویدئو</a><a href="/media/audio">صوت</a><a href="/media/photo">تصاویر</a><a href="/keywords">درختواره کلیدواژه‌ها</a></div>
    </div>
    <p class="copy">کلیه حقوق این پایگاه محفوظ است.</p>
  </footer>
</div>
<button class="to-top" aria-label="بازگشت به بالا" data-top>${icon('down')}</button>
</body>
</html>`;
}

// Section heading used on the home page: big two-line title drawn over a pattern
function sectionTitle(lines, variant = '') {
  return html`<h2 class="sec-title ${variant}"><span>${lines[0]}</span>${lines[1] ? html`<span>${lines[1]}</span>` : ''}</h2>`;
}

function crumbs(items) {
  return html`<nav class="crumbs" aria-label="مسیر"><a href="/">خانه</a>${items.map(([href, t]) => (href ? html`<span>/</span><a href="${href}">${t}</a>` : html`<span>/</span><b>${t}</b>`))}</nav>`;
}

module.exports = { layout, sectionTitle, crumbs };
