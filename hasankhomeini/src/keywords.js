'use strict';
// Keywords: automatic tagging, manual edits, and the precomputed relations
// between items. All the expensive work happens here, at save time, so that
// page views only read small indexed rows.
const { all, get, run, tx } = require('./db');

const STOP = new Set(`از به با در که را این آن و یا تا بر برای هم نیز اما ولی اگر چون چه چرا پس است هست بود شد شود می‌شود نمی‌شود کرد کند کنند کرده شده باشد باشند دارد دارند داشت خود ما شما او ایشان آنها اینها همه هر یک دو سه چند جلسه درس بحث مسئله مسأله مطلب نمونه متن جمله ادامه بررسی سپس همچنین بیان اشاره نظر سخن موضوع درباره نسبت میان بین روی زیر پیش بعد قبل وقتی حتی فقط بسیار باید نباید توان می‌توان دیگر دیگری چنین چنان آنچه آنکه اینکه سال روز زمان امروز ای های ها تر ترین شده‌است می نمی`.split(/\s+/));

// ordinals and generic scholarly verbs/nouns that never make useful keywords
const GENERIC = /^(اول|دوم|سوم|چهارم|پنجم|ششم|هفتم|هشتم|نهم|دهم|سی‌ام|طرح|نقد|شرح|فصل|باب|ابواب|کتاب|مباحث|ادله|جمع‌بندی|نخستین|مقدمات|گزارش|مقاله|یادداشت|دیدگاه|دیدگاه‌ها|استاد|پرسش|پاسخ|نمونه|دیدار|نشست|مراسم|همایش|امور)$/;

function normalize(s) {
  return String(s)
    .replace(/[يى]/g, 'ی').replace(/ك/g, 'ک').replace(/ة/g, 'ه').replace(/[أإٱ]/g, 'ا')
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')     // diacritics, tatweel
    .replace(/\s+/g, ' ')
    .trim();
}

function slugify(s) {
  return normalize(s).replace(/[\s\u200c]+/g, '-').replace(/[^\p{L}\p{N}-]/gu, '').replace(/-+/g, '-').replace(/^-|-$/g, '').slice(0, 80) || 'k';
}

// --- automatic extraction -------------------------------------------------
// 1) every keyword already in the taxonomy that appears in the text (controlled vocabulary)
// 2) up to `extra` frequent new terms, created as "unreviewed" for an editor to place in the tree
let vocab = null; // [{id, name, norm}]
function loadVocab() {
  vocab = all('SELECT id, name FROM keywords').map((k) => ({ ...k, norm: normalize(k.name) }));
  vocab.sort((a, b) => b.norm.length - a.norm.length);
  return vocab;
}
function invalidateVocab() { vocab = null; }

function contains(text, term) {
  let i = text.indexOf(term);
  while (i !== -1) {
    const before = text[i - 1], after = text[i + term.length];
    const okB = i === 0 || /[\s\u200c.,،؛:!?()«»"'\-]/.test(before);
    // a following ZWNJ is allowed so that plural forms (…‌ها) still match
    const okA = after === undefined || /[\s\u200c.,،؛:!?()«»"'\-]/.test(after);
    if (okB && okA) return true;
    i = text.indexOf(term, i + 1);
  }
  return false;
}

function extract(title, body, { extra = 2 } = {}) {
  if (!vocab) loadVocab();
  const t = normalize(title), b = normalize(body);
  const full = `${t} \n ${b}`;
  const found = [];
  let rest = full;
  for (const k of vocab) {
    if (contains(rest, k.norm)) {
      found.push(k.name);
      rest = rest.split(k.norm).join(' ');   // longest match wins ("ولایت فقیه" before "فقیه")
    }
  }
  if (extra > 0) {
    // New terms are only suggested when a word really repeats in the body (≥ 3 times),
    // is not a generic word, and is not already part of a vocabulary term. They are created
    // as "unreviewed" so an editor can accept, rename, merge or delete them.
    const freq = new Map();
    for (let w of normalize(rest).split(/[\s.,،؛:!?()«»"'\-]+/)) {
      w = w.replace(/\u200c(ها|های|تر|ترین)$/, '');
      if (w.length < 4 || STOP.has(w) || GENERIC.test(w) || /[\d۰-۹]/.test(w)) continue;
      freq.set(w, (freq.get(w) || 0) + 1);
    }
    const cands = [...freq].filter(([w, n]) => n >= 3 && !vocab.some((k) => k.norm.includes(w))).sort((a, b) => b[1] - a[1]).slice(0, extra);
    for (const [w] of cands) found.push(w);
  }
  return [...new Set(found)].slice(0, 10);
}

// --- writing ------------------------------------------------------------------
function ensureKeyword(name, { reviewed = 0, parentId = null } = {}) {
  name = normalize(name).replace(/[،,]/g, '').trim();
  if (!name) return null;
  const ex = get('SELECT id FROM keywords WHERE name = ?', name);
  if (ex) return ex.id;
  let slug = slugify(name), n = 1;
  while (get('SELECT 1 FROM keywords WHERE slug = ?', slug)) slug = `${slugify(name)}-${++n}`;
  const r = run('INSERT INTO keywords(name, slug, parent_id, reviewed) VALUES (?, ?, ?, ?)', name, slug, parentId, reviewed);
  invalidateVocab();
  return Number(r.lastInsertRowid);
}

function refreshCounts(ids) {
  for (const id of ids) {
    run('UPDATE keywords SET item_count = (SELECT count(*) FROM item_keywords WHERE keyword_id = ?) WHERE id = ?', id, id);
  }
}

// Replace the keywords of one item. `source` = 'manual' when an editor typed them.
function setItemKeywords(kind, itemId, names, source = 'manual', { recompute = true } = {}) {
  return tx(() => {
    const before = all('SELECT keyword_id FROM item_keywords WHERE kind = ? AND item_id = ?', kind, itemId).map((r) => r.keyword_id);
    run('DELETE FROM item_keywords WHERE kind = ? AND item_id = ?', kind, itemId);
    const ids = [];
    for (const n of names) {
      const id = ensureKeyword(n, { reviewed: source === 'manual' ? 1 : 0 });
      if (id && !ids.includes(id)) {
        ids.push(id);
        run('INSERT INTO item_keywords(kind, item_id, keyword_id, source) VALUES (?, ?, ?, ?)', kind, itemId, id, source);
      }
    }
    refreshCounts(new Set([...before, ...ids]));
    if (recompute) {
      // this item, and the items it was or is now connected to
      const touched = new Set([`${kind}:${itemId}`]);
      for (const r of all('SELECT rel_kind, rel_id FROM related WHERE kind = ? AND item_id = ?', kind, itemId)) touched.add(`${r.rel_kind}:${r.rel_id}`);
      computeRelated(kind, itemId);
      for (const r of all('SELECT rel_kind, rel_id FROM related WHERE kind = ? AND item_id = ?', kind, itemId)) touched.add(`${r.rel_kind}:${r.rel_id}`);
      for (const key of touched) {
        const [k, id] = key.split(':');
        if (!(k === kind && Number(id) === itemId)) computeRelated(k, Number(id));
      }
    }
    return ids;
  });
}

function keywordNames(kind, itemId) {
  return all(`SELECT k.id, k.name, k.slug, ik.source FROM item_keywords ik JOIN keywords k ON k.id = ik.keyword_id
              WHERE ik.kind = ? AND ik.item_id = ? ORDER BY k.item_count DESC`, kind, itemId);
}

// --- relations ------------------------------------------------------------------
// score = sum over shared keywords of 1/ln(1 + usage): a rare shared keyword counts more
// than a very common one. Stored in `related`, read with one indexed query on page view.
function computeRelated(kind, itemId, limit = 8) {
  const rows = all(`
    SELECT o.kind AS rel_kind, o.item_id AS rel_id, SUM(1.0 / ln(1 + k.item_count + 1)) AS score
    FROM item_keywords me
    JOIN keywords k ON k.id = me.keyword_id
    JOIN item_keywords o ON o.keyword_id = me.keyword_id
    WHERE me.kind = ? AND me.item_id = ? AND NOT (o.kind = me.kind AND o.item_id = me.item_id)
    GROUP BY o.kind, o.item_id
    ORDER BY score DESC
    LIMIT ?`, kind, itemId, limit);
  run('DELETE FROM related WHERE kind = ? AND item_id = ?', kind, itemId);
  for (const r of rows) run('INSERT INTO related(kind, item_id, rel_kind, rel_id, score) VALUES (?, ?, ?, ?, ?)', kind, itemId, r.rel_kind, r.rel_id, r.score);
}

function rebuildAll() {
  return tx(() => {
    run('UPDATE keywords SET item_count = (SELECT count(*) FROM item_keywords WHERE keyword_id = keywords.id)');
    run('DELETE FROM related');
    const items = all('SELECT DISTINCT kind, item_id FROM item_keywords');
    for (const it of items) computeRelated(it.kind, it.item_id);
    return items.length;
  });
}

// --- search index -----------------------------------------------------------------------
function indexItem(kind, itemId, title, body) {
  run('DELETE FROM search WHERE kind = ? AND item_id = ?', kind, itemId);
  run('INSERT INTO search(kind, item_id, title, body) VALUES (?, ?, ?, ?)', kind, itemId, normalize(title), normalize(body));
}

// --- keyword tree editing ------------------------------------------------------------------
function mergeKeyword(fromId, intoId) {
  if (fromId === intoId) return;
  tx(() => {
    run(`INSERT OR IGNORE INTO item_keywords(kind, item_id, keyword_id, source)
         SELECT kind, item_id, ?, source FROM item_keywords WHERE keyword_id = ?`, intoId, fromId);
    run('UPDATE keywords SET parent_id = ? WHERE parent_id = ?', intoId, fromId);
    run('DELETE FROM keywords WHERE id = ?', fromId);
  });
  invalidateVocab();
  rebuildAll();
}

function wouldCycle(id, parentId) {
  let p = parentId;
  for (let i = 0; p && i < 50; i++) {
    if (p === id) return true;
    p = (get('SELECT parent_id FROM keywords WHERE id = ?', p) || {}).parent_id;
  }
  return false;
}

module.exports = {
  normalize, slugify, extract, ensureKeyword, setItemKeywords, keywordNames,
  computeRelated, rebuildAll, indexItem, mergeKeyword, wouldCycle, invalidateVocab, refreshCounts,
};
