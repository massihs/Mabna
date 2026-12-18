'use strict';
const path = require('node:path');
const fs = require('node:fs');
// node:sqlite is built into Node >= 22.5: no native module to compile, no plugin.
process.removeAllListeners('warning');
const { DatabaseSync } = require('node:sqlite');

const DB_PATH = process.env.DB_PATH || path.join(__dirname, '..', 'data', 'site.db');
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

const db = new DatabaseSync(DB_PATH);
db.exec(`
PRAGMA journal_mode = WAL;
PRAGMA synchronous = NORMAL;
PRAGMA foreign_keys = ON;
PRAGMA temp_store = MEMORY;
PRAGMA cache_size = -16000;

CREATE TABLE IF NOT EXISTS courses (
  id INTEGER PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  icon TEXT NOT NULL DEFAULT 'book',
  description TEXT NOT NULL DEFAULT '',
  sort INTEGER NOT NULL DEFAULT 0
);

-- one row per (course, academic year, topic); year_start = 1389 means 1389-1390
CREATE TABLE IF NOT EXISTS topics (
  id INTEGER PRIMARY KEY,
  course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  year_start INTEGER NOT NULL,
  title TEXT NOT NULL,
  sort INTEGER NOT NULL DEFAULT 0,
  UNIQUE (course_id, year_start, title)
);
CREATE INDEX IF NOT EXISTS topics_course_year ON topics(course_id, year_start, sort);

CREATE TABLE IF NOT EXISTS sessions (
  id INTEGER PRIMARY KEY,
  course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  topic_id INTEGER NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
  year_start INTEGER NOT NULL,
  number INTEGER NOT NULL,
  title TEXT NOT NULL,
  date TEXT NOT NULL,              -- Jalali YYYY/MM/DD
  summary TEXT NOT NULL DEFAULT '',
  body TEXT NOT NULL DEFAULT '',
  audio_url TEXT NOT NULL DEFAULT '',
  video_provider TEXT NOT NULL DEFAULT '',   -- aparat | file | ''
  video_id TEXT NOT NULL DEFAULT '',
  updated_at INTEGER NOT NULL DEFAULT (unixepoch()),
  UNIQUE (topic_id, number)
);
CREATE INDEX IF NOT EXISTS sessions_tree ON sessions(course_id, year_start, topic_id, number);
CREATE INDEX IF NOT EXISTS sessions_date ON sessions(date DESC);

-- news | photo | video | book | article | note | viewpoint
CREATE TABLE IF NOT EXISTS posts (
  id INTEGER PRIMARY KEY,
  type TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  date TEXT NOT NULL,
  summary TEXT NOT NULL DEFAULT '',
  body TEXT NOT NULL DEFAULT '',
  cover TEXT NOT NULL DEFAULT '',
  featured INTEGER NOT NULL DEFAULT 0,
  hero_bg TEXT NOT NULL DEFAULT '',          -- designed background for the home slider
  meta TEXT NOT NULL DEFAULT '{}',           -- per-type fields (publisher, pages, journal...)
  updated_at INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE INDEX IF NOT EXISTS posts_type_date ON posts(type, date DESC);
CREATE INDEX IF NOT EXISTS posts_featured ON posts(featured, date DESC);

-- images, videos and audio files; a post (photo/video report) can own several
CREATE TABLE IF NOT EXISTS media (
  id INTEGER PRIMARY KEY,
  kind TEXT NOT NULL,                        -- image | video | audio
  title TEXT NOT NULL,
  date TEXT NOT NULL,
  url TEXT NOT NULL DEFAULT '',              -- file on our server (or remote file)
  provider TEXT NOT NULL DEFAULT '',         -- aparat | file
  provider_id TEXT NOT NULL DEFAULT '',
  thumb TEXT NOT NULL DEFAULT '',
  post_id INTEGER REFERENCES posts(id) ON DELETE CASCADE,
  sort INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS media_kind_date ON media(kind, date DESC);
CREATE INDEX IF NOT EXISTS media_post ON media(post_id, sort);

-- keyword taxonomy (a tree via parent_id)
CREATE TABLE IF NOT EXISTS keywords (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  parent_id INTEGER REFERENCES keywords(id) ON DELETE SET NULL,
  reviewed INTEGER NOT NULL DEFAULT 1,       -- 0 = created automatically, waiting for an editor
  item_count INTEGER NOT NULL DEFAULT 0      -- denormalised, kept up to date on write
);
CREATE INDEX IF NOT EXISTS keywords_parent ON keywords(parent_id);

-- which keyword is on which item. kind = 'session' | 'post'
CREATE TABLE IF NOT EXISTS item_keywords (
  kind TEXT NOT NULL,
  item_id INTEGER NOT NULL,
  keyword_id INTEGER NOT NULL REFERENCES keywords(id) ON DELETE CASCADE,
  source TEXT NOT NULL DEFAULT 'auto',       -- auto | manual
  PRIMARY KEY (kind, item_id, keyword_id)
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS item_keywords_kw ON item_keywords(keyword_id, kind, item_id);

-- precomputed "related content": computed when an item is saved, never on page view
CREATE TABLE IF NOT EXISTS related (
  kind TEXT NOT NULL,
  item_id INTEGER NOT NULL,
  rel_kind TEXT NOT NULL,
  rel_id INTEGER NOT NULL,
  score REAL NOT NULL,
  PRIMARY KEY (kind, item_id, rel_kind, rel_id)
) WITHOUT ROWID;

CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL DEFAULT '', message TEXT NOT NULL,
  created_at INTEGER NOT NULL DEFAULT (unixepoch())
);

CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);

CREATE VIRTUAL TABLE IF NOT EXISTS search USING fts5(
  kind UNINDEXED, item_id UNINDEXED, title, body, tokenize = 'unicode61 remove_diacritics 2'
);
`);

const cache = new Map();
function q(sql) {
  let s = cache.get(sql);
  if (!s) { s = db.prepare(sql); cache.set(sql, s); }
  return s;
}
const all = (sql, ...a) => q(sql).all(...a);
const get = (sql, ...a) => q(sql).get(...a);
const run = (sql, ...a) => q(sql).run(...a);

// Re-entrant transaction: nested calls join the outer transaction.
let depth = 0;
function tx(fn) {
  if (depth > 0) { depth++; try { return fn(); } finally { depth--; } }
  db.exec('BEGIN');
  depth = 1;
  try { const r = fn(); db.exec('COMMIT'); return r; }
  catch (e) { db.exec('ROLLBACK'); throw e; }
  finally { depth = 0; }
}

function setting(key, fallback = '') {
  const r = get('SELECT value FROM settings WHERE key = ?', key);
  return r ? r.value : fallback;
}
function setSetting(key, value) {
  run('INSERT INTO settings(key, value) VALUES(?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', key, value);
}

module.exports = { db, q, all, get, run, tx, setting, setSetting, DB_PATH };
