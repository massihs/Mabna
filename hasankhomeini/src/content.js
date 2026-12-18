'use strict';
// Read side: queries used by the pages, plus small in-memory caches that are
// dropped whenever the admin panel writes something.
const { all, get } = require('./db');

const POST_TYPES = {
  news:      { label: 'اخبار و رویدادها', single: 'خبر', path: '/news' },
  photo:     { label: 'گزارش‌های تصویری', single: 'گزارش تصویری', path: '/photo-reports' },
  video:     { label: 'گزارش‌های ویدئویی', single: 'گزارش ویدئویی', path: '/video-reports' },
  book:      { label: 'کتاب‌ها', single: 'کتاب', path: '/books' },
  article:   { label: 'مقالات', single: 'مقاله', path: '/articles' },
  note:      { label: 'یادداشت‌ها', single: 'یادداشت', path: '/notes' },
  viewpoint: { label: 'دیدگاه‌های پیرامون امام (ره)', single: 'دیدگاه', path: '/viewpoints' },
};

let treeCache = null;
let kwTreeCache = null;
function invalidate() { treeCache = null; kwTreeCache = null; }

// courses → years → topics → sessions (titles only). ~ a few hundred KB even for thousands of sessions.
function lessonTree() {
  if (treeCache) return treeCache;
  const courses = all('SELECT * FROM courses ORDER BY sort, id');
  const topics = all('SELECT * FROM topics ORDER BY year_start DESC, sort, id');
  const sessions = all('SELECT id, topic_id, number, title, date, audio_url <> \'\' AS has_audio, video_id <> \'\' AS has_video FROM sessions ORDER BY number');
  const byTopic = new Map();
  for (const s of sessions) {
    if (!byTopic.has(s.topic_id)) byTopic.set(s.topic_id, []);
    byTopic.get(s.topic_id).push(s);
  }
  const byId = new Map();
  for (const c of courses) { c.years = new Map(); c.sessionCount = 0; byId.set(c.id, c); }
  for (const t of topics) {
    const c = byId.get(t.course_id);
    if (!c) continue;
    if (!c.years.has(t.year_start)) c.years.set(t.year_start, []);
    t.sessions = byTopic.get(t.id) || [];
    c.sessionCount += t.sessions.length;
    c.years.get(t.year_start).push(t);
  }
  const years = [...new Set(topics.map((t) => t.year_start))].sort((a, b) => b - a);
  treeCache = { courses, years, bySlug: new Map(courses.map((c) => [c.slug, c])) };
  return treeCache;
}

function keywordTree() {
  if (kwTreeCache) return kwTreeCache;
  const rows = all('SELECT id, name, slug, parent_id, reviewed, item_count FROM keywords ORDER BY item_count DESC, name');
  const byId = new Map(rows.map((r) => [r.id, { ...r, children: [] }]));
  const roots = [];
  for (const k of byId.values()) {
    const p = k.parent_id && byId.get(k.parent_id);
    (p ? p.children : roots).push(k);
  }
  // subtree totals, so a parent shows how much content sits under it
  const total = (k) => (k.total = k.item_count + k.children.reduce((s, c) => s + total(c), 0));
  roots.forEach(total);
  roots.sort((a, b) => b.total - a.total);
  kwTreeCache = { roots, byId, bySlug: new Map([...byId.values()].map((k) => [k.slug, k])) };
  return kwTreeCache;
}

function keywordPath(k) {
  const { byId } = keywordTree();
  const out = [];
  for (let c = k, i = 0; c && i < 20; c = c.parent_id && byId.get(c.parent_id), i++) out.unshift(c);
  return out;
}

function descendantIds(k) {
  const ids = [];
  const walk = (n) => { ids.push(n.id); n.children.forEach(walk); };
  walk(k);
  return ids;
}

const session = (id) => get(`SELECT s.*, c.slug AS course_slug, c.title AS course_title, c.icon AS course_icon, t.title AS topic_title
  FROM sessions s JOIN courses c ON c.id = s.course_id JOIN topics t ON t.id = s.topic_id WHERE s.id = ?`, id);

const post = (slug) => get('SELECT * FROM posts WHERE slug = ?', slug);
const postById = (id) => get('SELECT * FROM posts WHERE id = ?', id);
const posts = (type, limit = 20, offset = 0) => all('SELECT * FROM posts WHERE type = ? ORDER BY date DESC, id DESC LIMIT ? OFFSET ?', type, limit, offset);
const countPosts = (type) => get('SELECT count(*) AS n FROM posts WHERE type = ?', type).n;
const featured = (limit = 5) => all("SELECT * FROM posts WHERE featured = 1 AND type = 'news' ORDER BY date DESC LIMIT ?", limit);
const mediaOf = (postId) => all('SELECT * FROM media WHERE post_id = ? ORDER BY sort, id', postId);
const media = (kind, limit = 24, offset = 0) => all('SELECT * FROM media WHERE kind = ? ORDER BY date DESC, id DESC LIMIT ? OFFSET ?', kind, limit, offset);
const countMedia = (kind) => get('SELECT count(*) AS n FROM media WHERE kind = ?', kind).n;
const recentAudioSessions = (limit = 12) => all(`SELECT s.id, s.title, s.date, s.number, s.audio_url, c.title AS course_title, t.title AS topic_title
  FROM sessions s JOIN courses c ON c.id = s.course_id JOIN topics t ON t.id = s.topic_id WHERE s.audio_url <> '' ORDER BY s.date DESC LIMIT ?`, limit);

function related(kind, id) {
  const rows = all('SELECT rel_kind, rel_id FROM related WHERE kind = ? AND item_id = ? ORDER BY score DESC', kind, id);
  return rows.map((r) => (r.rel_kind === 'session' ? { kind: 'session', ...session(r.rel_id) } : { kind: 'post', ...postById(r.rel_id) })).filter((x) => x.id);
}

function itemsForKeywords(ids) {
  const ph = ids.map(() => '?').join(',');
  const sessions = all(`SELECT DISTINCT s.id, s.title, s.number, s.date, s.year_start, s.topic_id, c.slug AS course_slug, c.title AS course_title, c.id AS course_id, t.title AS topic_title
    FROM item_keywords ik JOIN sessions s ON s.id = ik.item_id JOIN courses c ON c.id = s.course_id JOIN topics t ON t.id = s.topic_id
    WHERE ik.kind = 'session' AND ik.keyword_id IN (${ph}) ORDER BY c.sort, s.year_start DESC, t.sort, s.number`, ...ids);
  const postRows = all(`SELECT DISTINCT p.* FROM item_keywords ik JOIN posts p ON p.id = ik.item_id
    WHERE ik.kind = 'post' AND ik.keyword_id IN (${ph}) ORDER BY p.date DESC`, ...ids);
  return { sessions, posts: postRows };
}

module.exports = {
  POST_TYPES, invalidate, lessonTree, keywordTree, keywordPath, descendantIds,
  session, post, postById, posts, countPosts, featured, mediaOf, media, countMedia, recentAudioSessions, related, itemsForKeywords,
};
