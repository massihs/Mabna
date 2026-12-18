'use strict';
const { html, raw, faNum, faDate, yearLabel, paragraphs } = require('../html');
const { icon } = require('./icons');
const { layout, crumbs } = require('./layout');
const { videoPlayer, audioPlayer, chips, relatedBlock, pageHead } = require('./parts');
const C = require('../content');
const { keywordNames } = require('../keywords');
const { all } = require('../db');

const media = (s) => html`${s.has_video ? icon('video', 'i tiny') : ''}${s.has_audio ? icon('mic', 'i tiny') : ''}`;

// Year → topic → session tree for one course. Native <details>: works without JavaScript.
function courseTree(c, { openYear = null, onlyYear = null, onlyTopic = null } = {}) {
  const years = [...c.years.keys()].filter((y) => !onlyYear || y === onlyYear);
  if (!years.length) return html`<p class="empty">برای این انتخاب جلسه‌ای ثبت نشده است.</p>`;
  return html`<ul class="tree" role="tree">${years.map((y, yi) => {
    const topics = c.years.get(y).filter((t) => !onlyTopic || t.id === onlyTopic);
    const count = topics.reduce((n, t) => n + t.sessions.length, 0);
    const isOpen = onlyYear || (openYear ? y === openYear : yi === 0);
    return html`<li role="treeitem"><details ${isOpen ? raw('open') : ''}>
      <summary class="t-year">${icon('calendar')}<b>سال تحصیلی ${yearLabel(y)}</b><small>${faNum(topics.length)} موضوع · ${faNum(count)} جلسه</small></summary>
      <ul role="group">${topics.map((t) => html`<li role="treeitem"><details ${onlyTopic || topics.length === 1 && isOpen ? raw('open') : ''}>
        <summary class="t-topic">${icon('layers')}<b>${t.title}</b><small>${faNum(t.sessions.length)} جلسه</small></summary>
        <ol class="t-sessions">${t.sessions.map((s) => html`<li><a href="/session/${s.id}"><span class="n">${faNum(s.number)}</span><span>${s.title}</span>${media(s)}<time>${faDate(s.date)}</time></a></li>`)}</ol>
      </details></li>`)}</ul>
    </details></li>`;
  })}</ul>`;
}

// Fragment loaded into the home page when a course tile is clicked
function coursePanel(c, { bare = false } = {}) {
  if (bare) return courseTree(c);
  return html`<div class="cp-head"><span class="cp-icon">${icon(c.icon)}</span><div><h3>${c.title}</h3><p>${c.description}</p></div>
    <a class="btn" href="/lessons/${c.slug}">صفحه کامل درس</a></div>${courseTree(c)}`;
}

function lessonsIndex(view) {
  const { courses, years } = C.lessonTree();
  const tabs = html`<div class="seg"><a class="${view !== 'year' ? 'on' : ''}" href="/lessons">به تفکیک درس</a><a class="${view === 'year' ? 'on' : ''}" href="/lessons?view=year">به تفکیک سال تحصیلی</a><a href="/keywords">به تفکیک کلیدواژه</a></div>`;
  let body;
  if (view === 'year') {
    body = html`<ul class="tree big" role="tree">${years.map((y, i) => html`<li role="treeitem"><details ${i === 0 ? raw('open') : ''}>
      <summary class="t-year">${icon('calendar')}<b>سال تحصیلی ${yearLabel(y)}</b></summary>
      <ul role="group">${courses.filter((c) => c.years.has(y)).map((c) => html`<li role="treeitem"><details>
        <summary class="t-topic">${icon(c.icon)}<b>${c.title}</b><small>${faNum(c.years.get(y).length)} موضوع</small></summary>
        <ul class="t-leaf">${c.years.get(y).map((t) => html`<li><a href="/lessons/${c.slug}?year=${y}&topic=${t.id}">${t.title}<small>${faNum(t.sessions.length)} جلسه</small></a></li>`)}</ul>
      </details></li>`)}</ul></details></li>`)}</ul>`;
  } else {
    body = html`<div class="course-list">${courses.map((c) => html`<details class="course-block">
      <summary><span class="ct-icon">${icon(c.icon)}</span><span><b>${c.title}</b><small>${faNum(c.years.size)} سال تحصیلی · ${faNum(c.sessionCount)} جلسه</small></span>${icon('down', 'i caret')}</summary>
      <div class="course-block-body"><p>${c.description}</p><div data-lazy-tree="${c.slug}"><a href="/lessons/${c.slug}">نمایش درختواره ${c.title}</a></div><a class="btn" href="/lessons/${c.slug}">صفحه کامل ${c.title}</a></div>
    </details>`)}</div>`;
  }
  return layout({ title: 'دروس', active: 'lessons', body: html`${pageHead('دروس', 'درختواره دروس از سال تحصیلی ۱۳۸۹-۱۳۹۰ تا امروز', 'tree')}
    <div class="wrap">${crumbs([[null, 'دروس']])}${tabs}${body}</div>` });
}

function coursePage(c, { year, topic }) {
  const years = [...c.years.keys()];
  const yearTopics = year && c.years.get(year) ? c.years.get(year) : [];
  const kw = all(`SELECT k.name, k.slug, count(*) AS n FROM item_keywords ik JOIN sessions s ON s.id = ik.item_id AND ik.kind = 'session'
    JOIN keywords k ON k.id = ik.keyword_id WHERE s.course_id = ? GROUP BY k.id ORDER BY n DESC LIMIT 18`, c.id);
  return layout({ title: c.title, active: 'lessons', body: html`
    ${pageHead(c.title, `${faNum(years.length)} سال تحصیلی · ${faNum(c.sessionCount)} جلسه`, c.icon, 'course')}
    <div class="wrap with-aside">
      <div>
        ${crumbs([['/lessons', 'دروس'], [null, c.title]])}
        <form class="filters" method="get">
          <label>سال تحصیلی<select name="year" data-autosubmit><option value="">همه سال‌ها</option>
            ${years.map((y) => html`<option value="${y}" ${y === year ? raw('selected') : ''}>${yearLabel(y)}</option>`)}</select></label>
          ${yearTopics.length ? html`<label>موضوع<select name="topic" data-autosubmit><option value="">همه موضوعات</option>
            ${yearTopics.map((t) => html`<option value="${t.id}" ${t.id === topic ? raw('selected') : ''}>${t.title}</option>`)}</select></label>` : ''}
          <noscript><button class="btn">نمایش</button></noscript>
        </form>
        <div class="year-strip">${years.map((y) => html`<a class="${y === year ? 'on' : ''}" href="?year=${y}">${yearLabel(y)}</a>`)}</div>
        ${courseTree(c, { onlyYear: year, onlyTopic: topic })}
      </div>
      <aside class="aside">
        <div class="box"><h3>${icon('tag')}کلیدواژه‌های این درس</h3>
          <div class="chips plain">${kw.map((k) => html`<a class="chip" href="/keyword/${encodeURIComponent(k.slug)}">${k.name}<small>${faNum(k.n)}</small></a>`)}</div></div>
        ${c.description ? html`<div class="box"><h3>درباره این درس</h3><p>${c.description}</p></div>` : ''}
      </aside>
    </div>` });
}

function sessionPage(s) {
  const tree = C.lessonTree();
  const c = tree.bySlug.get(s.course_slug);
  const topic = c.years.get(s.year_start).find((t) => t.id === s.topic_id);
  const idx = topic.sessions.findIndex((x) => x.id === s.id);
  const prev = topic.sessions[idx - 1], next = topic.sessions[idx + 1];
  return layout({ title: `${s.course_title} - جلسه ${faNum(s.number)}`, active: 'lessons', description: s.summary, body: html`
    <div class="wrap with-aside session">
      <article>
        ${crumbs([['/lessons', 'دروس'], [`/lessons/${c.slug}`, c.title], [`/lessons/${c.slug}?year=${s.year_start}`, yearLabel(s.year_start)], [`/lessons/${c.slug}?year=${s.year_start}&topic=${topic.id}`, topic.title], [null, `جلسه ${faNum(s.number)}`]])}
        <header class="art-head"><span class="ct-icon sm">${icon(c.icon)}</span><div>
          <small>${c.title} · ${topic.title} · سال تحصیلی ${yearLabel(s.year_start)}</small>
          <h1>جلسه ${faNum(s.number)}: ${s.title}</h1>
          <span class="date">${icon('calendar')}${faDate(s.date)}</span></div></header>
        ${videoPlayer(s.video_provider, s.video_id, s.title)}
        ${audioPlayer(s.audio_url, `صوت جلسه ${faNum(s.number)}`)}
        ${s.summary ? html`<p class="lead">${s.summary}</p>` : ''}
        <div class="prose">${paragraphs(s.body)}</div>
        ${chips(keywordNames('session', s.id))}
        <nav class="prevnext">
          ${next ? html`<a class="nx" href="/session/${next.id}"><small>جلسه بعد</small>${faNum(next.number)}. ${next.title}</a>` : raw('<span></span>')}
          ${prev ? html`<a class="pv" href="/session/${prev.id}"><small>جلسه قبل</small>${faNum(prev.number)}. ${prev.title}</a>` : raw('<span></span>')}
        </nav>
        ${relatedBlock(C.related('session', s.id))}
      </article>
      <aside class="aside">
        <div class="box sticky"><h3>${icon('layers')}${topic.title}</h3>
          <ol class="t-sessions compact">${topic.sessions.map((x) => html`<li><a class="${x.id === s.id ? 'on' : ''}" href="/session/${x.id}"><span class="n">${faNum(x.number)}</span><span>${x.title}</span></a></li>`)}</ol>
        </div>
      </aside>
    </div>` });
}

module.exports = { courseTree, coursePanel, lessonsIndex, coursePage, sessionPage };
