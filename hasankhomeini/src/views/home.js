'use strict';
const { html, faNum } = require('../html');
const { icon } = require('./icons');
const { layout, sectionTitle } = require('./layout');
const { postUrl, cover, dateLine, coverSrc } = require('./parts');
const C = require('../content');

function hero(items) {
  if (!items.length) return '';
  return html`<section class="hero" data-slider aria-roledescription="carousel" aria-label="اخبار اصلی">
    ${items.map((p, i) => html`<article class="slide ${i === 0 ? 'is-on' : ''}" style="--bg:url('/img/bg/${p.hero_bg || 'night'}.svg')" aria-hidden="${i === 0 ? 'false' : 'true'}">
      <div class="slide-media"><img src="${coverSrc(p)}" alt="" ${i === 0 ? '' : html`loading="lazy"`} width="900" height="900"></div>
      <div class="slide-text">
        <span class="kicker">${C.POST_TYPES[p.type].single}</span>
        <h2>${p.title}</h2>
        <p>${p.summary}</p>
        <a class="btn-line" href="${postUrl(p)}">ادامه مطلب</a>
      </div>
    </article>`)}
    <div class="hero-nav">
      <button data-prev aria-label="قبلی">${icon('chevron')}</button>
      <div class="dots">${items.map((_, i) => html`<button data-go="${i}" aria-label="خبر ${faNum(i + 1)}" class="${i === 0 ? 'on' : ''}"></button>`)}</div>
      <button data-next aria-label="بعدی">${icon('chevron')}</button>
    </div>
  </section>`;
}

function lessons() {
  const { courses, years } = C.lessonTree();
  return html`<section class="band band-light lessons-band">
    ${sectionTitle(['دروس'], 'navy')}
    <div class="band-body">
      <p class="lead">روی هر درس بزنید تا درختواره آن به تفکیک سال تحصیلی، موضوع و جلسه باز شود. ${faNum(years.length)} سال تحصیلی، از ${faNum(years[years.length - 1] || '')} تا ${faNum((years[0] || 0) + 1)}.</p>
      <div class="course-grid" data-course-grid>
        ${courses.map((c) => html`<a class="course-tile" href="/lessons/${c.slug}" data-course="${c.slug}" aria-expanded="false">
          <span class="ct-icon">${icon(c.icon)}</span><b>${c.title}</b><small>${faNum(c.years.size)} سال · ${faNum(c.sessionCount)} جلسه</small></a>`)}
      </div>
      <div class="course-panel" data-course-panel hidden></div>
    </div>
  </section>`;
}

function works() {
  const cards = [
    ['book', 'book', 'کتاب‌ها', '/books'],
    ['article', 'file', 'مقالات', '/articles'],
    ['note', 'pen', 'یادداشت‌ها', '/notes'],
    ['viewpoint', 'chat', 'دیدگاه‌های پیرامون امام (ره)', '/viewpoints'],
  ];
  return html`<section class="band band-dark works-band">
    ${sectionTitle(['آثار و', 'دیدگاه‌ها'], 'light')}
    <div class="band-body"><div class="work-cards">
      ${cards.map(([type, ic, label, href]) => html`<a class="work-card" href="${href}">${icon(ic, 'i big')}<b>${label}</b>
        <small>${faNum(C.countPosts(type))} عنوان</small><span class="go">${icon('chevron')}</span></a>`)}
    </div></div>
  </section>`;
}

function news() {
  const items = C.posts('news', 3);
  return html`<section class="band band-navy">
    ${sectionTitle(['اخبار و', 'رویدادها'], 'light')}
    <div class="band-body">
      <div class="news-grid">${items.map((p) => html`<a class="news-card" href="${postUrl(p)}">${cover(p)}
        <div><h3>${p.title}</h3>${dateLine(p.date)}<p>${p.summary}</p></div></a>`)}</div>
      <div class="more-row"><a class="btn" href="/news">همه اخبار</a><a class="btn ghost" href="/photo-reports">گزارش‌های تصویری</a><a class="btn ghost" href="/video-reports">گزارش‌های ویدئویی</a></div>
    </div>
  </section>`;
}

function multimedia() {
  const videos = C.posts('video', 3);
  const photos = C.posts('photo', 3);
  const audios = C.recentAudioSessions(4);
  return html`<section class="band band-grey">
    ${sectionTitle(['چند', 'رسانه‌ای'], 'navy')}
    <div class="band-body">
      <div class="mm-box" data-tabs>
        <div class="mm-panels">
          <div class="mm-panel" id="mm-video">${videos.map((p) => html`<a class="mm-card" href="${postUrl(p)}"><span class="thumb">${cover(p)}<i>${icon('play')}</i></span><b>${p.title}</b></a>`)}</div>
          <div class="mm-panel" id="mm-audio" hidden><ul class="audio-list">${audios.map((s) => html`<li><a href="/session/${s.id}">${icon('mic')}<span><b>${s.course_title}: ${s.topic_title}</b><small>جلسه ${faNum(s.number)}</small></span></a></li>`)}</ul></div>
          <div class="mm-panel" id="mm-photo" hidden>${photos.map((p) => html`<a class="mm-card" href="${postUrl(p)}"><span class="thumb">${cover(p)}<i>${icon('camera')}</i></span><b>${p.title}</b></a>`)}</div>
        </div>
        <div class="mm-tabs" role="tablist">
          <button role="tab" aria-selected="true" aria-controls="mm-video">${icon('video')}ویدئو</button>
          <button role="tab" aria-selected="false" aria-controls="mm-audio">${icon('mic')}صوت</button>
          <button role="tab" aria-selected="false" aria-controls="mm-photo">${icon('camera')}تصاویر</button>
        </div>
      </div>
    </div>
  </section>`;
}

module.exports = function home() {
  return layout({ title: '', active: '', bodyClass: 'home', body: html`${hero(C.featured(5))}${lessons()}${works()}${news()}${multimedia()}` });
};
