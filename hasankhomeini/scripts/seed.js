'use strict';
// Fills the database with SAMPLE data so the design can be reviewed.
// Course names come from the current site; every session, news item, book… is a placeholder,
// to be replaced by the real content when it is migrated from WordPress.
//   node scripts/seed.js            (refuses if the database already has content)
//   node scripts/seed.js --force    (wipes and reseeds)
const fs = require('node:fs');
const path = require('node:path');
const { db, all, get, run, tx, setSetting, DB_PATH } = require('../src/db');
const K = require('../src/keywords');
const { faNum } = require('../src/html');

if (get('SELECT count(*) n FROM sessions').n && !process.argv.includes('--force')) {
  console.log(`${DB_PATH} already has content; use --force to wipe and reseed.`);
  process.exit(0);
}

let seed = 1405;
const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
const pick = (a) => a[Math.floor(rnd() * a.length)];
const pickN = (a, n) => [...a].sort(() => rnd() - 0.5).slice(0, n);
const pad = (n) => String(n).padStart(2, '0');

db.exec(`DELETE FROM item_keywords; DELETE FROM related; DELETE FROM search; DELETE FROM media; DELETE FROM posts;
         DELETE FROM sessions; DELETE FROM topics; DELETE FROM courses; DELETE FROM keywords; DELETE FROM settings;`);

// ---------- keyword taxonomy (editable later in the admin panel) ----------
const TREE = {
  'فقه': { 'فقه سیاسی': ['ولایت فقیه', 'حکومت اسلامی', 'حقوق شهروندی'], 'عبادات': ['نماز', 'روزه', 'خمس', 'زکات', 'حج'], 'معاملات': ['مکاسب محرمه', 'بیع', 'اجاره', 'خیارات'], 'احکام اجتماعی': ['امر به معروف', 'تقیه', 'حقوق زنان'] },
  'اصول فقه': { 'مباحث الفاظ': ['اوامر', 'نواهی', 'مفاهیم', 'عام و خاص', 'مطلق و مقید'], 'اصول عملیه': ['برائت', 'استصحاب', 'احتیاط', 'تخییر'], 'حجج و امارات': ['حجیت خبر واحد', 'اجماع', 'قطع', 'ظن'] },
  'فلسفه و عرفان': { 'حکمت متعالیه': ['اصالت وجود', 'تشکیک وجود', 'حرکت جوهری', 'علیت'], 'عرفان نظری': ['وحدت وجود', 'انسان کامل', 'اسماء و صفات', 'اعیان ثابته'], 'کلام': ['جبر و اختیار', 'طلب و اراده', 'عدل الهی', 'توحید'] },
  'قرآن و حدیث': { 'تفسیر': ['تفسیر موضوعی', 'علوم قرآنی', 'سوره حمد', 'سوره بقره'], 'نهج‌البلاغه': ['خطبه‌ها', 'نامه‌ها', 'حکمت‌ها', 'عهدنامه مالک اشتر'], 'حدیث': ['علل الشرایع', 'فلسفه احکام', 'رجال'] },
  'اخلاق و تربیت': { 'اخلاق فردی': ['تهذیب نفس', 'تواضع', 'صبر'], 'اخلاق اجتماعی': ['عدالت', 'مدارا', 'وحدت'] },
  'امام خمینی (ره)': { 'اندیشه امام': ['اندیشه سیاسی امام', 'آرای فقهی امام', 'آرای عرفانی امام'], 'سیره امام': ['سیره عملی', 'خاطرات'], 'انقلاب اسلامی': ['ارزش‌های انقلاب', 'جمهوری اسلامی'] },
  'جامعه و فرهنگ': { 'فرهنگ': ['هنر', 'کتاب و کتابخوانی'], 'نسل جوان': ['جوانان', 'دانشجویان'], 'ورزش': ['ورزش قهرمانی'] },
};
tx(() => {
  const add = (name, parentId) => K.ensureKeyword(name, { reviewed: 1, parentId });
  for (const [root, subs] of Object.entries(TREE)) {
    const r = add(root, null);
    for (const [sub, leaves] of Object.entries(subs)) {
      const s = add(sub, r);
      for (const l of leaves) add(l, s);
    }
  }
  all('SELECT id FROM keywords').forEach((k) => run('UPDATE keywords SET reviewed = 1 WHERE id = ?', k.id));
});

// ---------- courses (from the current site) ----------
const COURSES = [
  { slug: 'tafsir', title: 'تفسیر قرآن', icon: 'quran', desc: 'جلسات تفسیر قرآن کریم.', kws: ['تفسیر موضوعی', 'علوم قرآنی', 'سوره حمد', 'سوره بقره', 'توحید', 'اخلاق اجتماعی'],
    topics: ['تفسیر سوره حمد', 'تفسیر سوره بقره', 'تفسیر سوره یس', 'تفسیر سوره حجرات', 'تفسیر جزء سی‌ام'], years: [1391, 1392, 1394, 1396, 1398, 1400, 1402, 1404, 1405] },
  { slug: 'kharej-fiqh', title: 'خارج فقه', icon: 'scale', desc: 'درس خارج فقه به تفکیک سال تحصیلی، موضوع و جلسه.', kws: ['خمس', 'مکاسب محرمه', 'بیع', 'ولایت فقیه', 'حکومت اسلامی', 'نماز', 'خیارات', 'حقوق زنان', 'آرای فقهی امام'],
    topics: ['کتاب الخمس', 'مکاسب محرمه', 'کتاب البیع', 'ولایت فقیه', 'کتاب الصلاة', 'خیارات'], years: 'all' },
  { slug: 'kharej-osul', title: 'خارج اصول فقه', icon: 'key', desc: 'درس خارج اصول فقه.', kws: ['اوامر', 'نواهی', 'مفاهیم', 'عام و خاص', 'مطلق و مقید', 'برائت', 'استصحاب', 'احتیاط', 'حجیت خبر واحد', 'قطع'],
    topics: ['مباحث اوامر', 'مباحث نواهی', 'مفاهیم', 'عام و خاص', 'مطلق و مقید', 'قطع و ظن', 'برائت', 'استصحاب'], years: 'all' },
  { slug: 'nahj-al-balagha', title: 'نهج‌البلاغه', icon: 'scroll', desc: 'شرح نهج‌البلاغه.', kws: ['خطبه‌ها', 'نامه‌ها', 'حکمت‌ها', 'عهدنامه مالک اشتر', 'عدالت', 'تهذیب نفس'],
    topics: ['شرح خطبه‌ها', 'شرح نامه‌ها', 'عهدنامه مالک اشتر', 'شرح حکمت‌ها'], years: [1389, 1390, 1393, 1395, 1397, 1399, 1401, 1403] },
  { slug: 'sharh-manzumeh', title: 'شرح المنظومه', icon: 'compass', desc: 'شرح منظومه حکمت.', kws: ['اصالت وجود', 'تشکیک وجود', 'علیت', 'حرکت جوهری'],
    topics: ['امور عامه', 'اصالت وجود و تشکیک', 'علت و معلول'], years: [1390, 1391, 1392, 1397, 1398] },
  { slug: 'talab-va-erade', title: 'طلب و اراده', icon: 'lamp', desc: 'شرح رساله طلب و اراده.', kws: ['طلب و اراده', 'جبر و اختیار', 'عدل الهی', 'آرای عرفانی امام'],
    topics: ['مقدمات بحث', 'جبر و تفویض', 'امر بین الامرین'], years: [1393, 1394, 1401] },
  { slug: 'muqaddame-qeysari', title: 'شرح مقدمه قیصری', icon: 'star', desc: 'شرح مقدمه قیصری بر فصوص الحکم.', kws: ['وحدت وجود', 'انسان کامل', 'اسماء و صفات', 'اعیان ثابته'],
    topics: ['فصل اول: وجود', 'فصل دوم: اسماء و صفات', 'فصل سوم: اعیان ثابته', 'فصل هشتم: انسان کامل'], years: [1395, 1396, 1399, 1400, 1403, 1404] },
  { slug: 'elal-al-sharaye', title: 'شرح علل‌الشرایع', icon: 'book', desc: 'شرح کتاب علل‌الشرایع.', kws: ['علل الشرایع', 'فلسفه احکام', 'رجال'],
    topics: ['ابواب نخستین', 'علل عبادات', 'علل معاملات'], years: [1398, 1399, 1402, 1405] },
  { slug: 'taqiyye', title: 'تقیه', icon: 'shield', desc: 'درس تقیه.', kws: ['تقیه', 'مدارا', 'وحدت', 'حکومت اسلامی'],
    topics: ['ادله تقیه', 'اقسام و احکام تقیه'], years: [1400, 1401] },
];
const YEARS = Array.from({ length: 1405 - 1389 + 1 }, (_, i) => 1389 + i);

const PHRASES = [
  (a, b) => `در این جلسه بحث درباره ${a} ادامه یافت و نسبت آن با ${b} بررسی شد.`,
  (a, b) => `استاد پس از مرور جلسه گذشته، دیدگاه‌های مختلف درباره ${a} را طرح کردند و به پرسش‌هایی پیرامون ${b} پاسخ دادند.`,
  (a) => `محور اصلی این جلسه ${a} بود و ادله موافقان و مخالفان نقل و نقد شد.`,
  (a, b) => `در ادامه، پیوند میان ${a} و ${b} با ذکر نمونه‌هایی روشن شد.`,
];
const NOTE = 'این متن نمونه است و هنگام انتقال محتوا، متن واقعی جلسه جایگزین آن می‌شود.';

function jalaliIn(yearStart, idx, count) {
  // academic year: from Mehr (7) of yearStart to Khordad (3) of the next year
  const months = [7, 8, 9, 10, 11, 12, 1, 2, 3];
  const pos = Math.floor((idx / Math.max(count, 1)) * months.length);
  const m = months[Math.min(pos, months.length - 1)];
  const y = m >= 7 ? yearStart : yearStart + 1;
  return `${y}/${pad(m)}/${pad(1 + Math.floor(rnd() * 28))}`;
}

// tiny tone as a sample audio file
const AUDIO = '/media/sample-tone.wav';
(function writeTone() {
  const sr = 8000, secs = 3, n = sr * secs, buf = Buffer.alloc(44 + n * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(sr, 24); buf.writeUInt32LE(sr * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) buf.writeInt16LE(Math.round(Math.sin((2 * Math.PI * 330 * i) / sr) * 6000 * Math.min(1, (n - i) / 2000, i / 400)), 44 + i * 2);
  fs.writeFileSync(path.join(__dirname, '..', 'public', AUDIO), buf);
})();

console.time('seed');
const queue = []; // items to tag after insert
tx(() => {
  COURSES.forEach((c, ci) => {
    const cid = Number(run('INSERT INTO courses(slug, title, icon, description, sort) VALUES (?, ?, ?, ?, ?)', c.slug, c.title, c.icon, c.desc, ci).lastInsertRowid);
    const years = c.years === 'all' ? YEARS : c.years;
    years.forEach((y, yi) => {
      const nTopics = c.years === 'all' ? 1 + Math.floor(rnd() * 2) : 1;
      const topics = pickN(c.topics, nTopics);
      topics.forEach((tTitle, ti) => {
        const tid = Number(run('INSERT INTO topics(course_id, year_start, title, sort) VALUES (?, ?, ?, ?)', cid, y, tTitle, ti).lastInsertRowid);
        const count = c.years === 'all' ? 10 + Math.floor(rnd() * 12) : 6 + Math.floor(rnd() * 8);
        for (let n = 1; n <= count; n++) {
          const [a, b] = pickN(c.kws, 2);
          const title = `${tTitle}: ${pick(['ادامه بحث', 'بررسی', 'جمع‌بندی', 'طرح مسئله', 'نقد و بررسی'])} ${a}`;
          const body = [pick(PHRASES)(a, b), pick(PHRASES)(b, a), NOTE].join('\n\n');
          const summary = faNum(`جلسه ${n} از ${tTitle} در سال تحصیلی ${y}-${y + 1}.`);
          const hasAudio = rnd() < 0.7, hasVideo = y >= 1398 && rnd() < 0.25;
          const sid = Number(run(`INSERT INTO sessions(course_id, topic_id, year_start, number, title, date, summary, body, audio_url, video_provider, video_id) VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
            cid, tid, y, n, title, jalaliIn(y, n, count), summary, body, hasAudio ? AUDIO : '', hasVideo ? 'aparat' : '', hasVideo ? 'DEMO' : '').lastInsertRowid);
          queue.push(['session', sid, title, `${summary}\n${body}`]);
        }
      });
    });
  });

  // ---------- posts ----------
  const allKw = Object.values(TREE).flatMap((s) => Object.values(s).flat());
  const mk = (type, i, title, extra = {}) => {
    const [a, b] = pickN(allKw, 2);
    const y = 1405 - Math.floor(i / 6), m = 12 - (i % 6) * 2 > 0 ? 9 - (i % 9) : 1;
    const date = `${y}/${pad(Math.max(1, m))}/${pad(1 + Math.floor(rnd() * 28))}`;
    const summary = extra.summary || `متن نمونه درباره ${a} و ${b}.`;
    const body = [pick(PHRASES)(a, b), pick(PHRASES)(b, a), 'این مطلب نمونه است و با محتوای واقعی جایگزین می‌شود.'].join('\n\n');
    const slug = `${type}-${i + 1}`;
    title = faNum(title);
    const id = Number(run('INSERT INTO posts(type, slug, title, date, summary, body, featured, hero_bg, meta) VALUES (?,?,?,?,?,?,?,?,?)',
      type, slug, title, date, summary, body, extra.featured ? 1 : 0, extra.hero_bg || '', JSON.stringify(extra.meta || {})).lastInsertRowid);
    queue.push(['post', id, title, `${summary}\n${body}`]);
    return { id, date, title };
  };
  const BGS = ['night', 'maze', 'gold', 'dawn'];
  const NEWS = ['برگزاری نشست علمی با موضوع', 'دیدار جمعی از دانشجویان با محوریت', 'آغاز سال تحصیلی جدید دروس حوزه با بحث', 'گزارش همایش', 'انتشار اثر تازه درباره', 'پیام به همایش'];
  for (let i = 0; i < 26; i++) mk('news', i, `${pick(NEWS)} «${pick(allKw)}» (نمونه ${i + 1})`, { featured: i < 4, hero_bg: BGS[i % 4] });
  for (let i = 0; i < 9; i++) {
    const p = mk('photo', i, `گزارش تصویری: ${pick(['نشست', 'مراسم', 'دیدار', 'همایش'])} ${pick(allKw)} (نمونه ${i + 1})`);
    const n = 6 + Math.floor(rnd() * 8);
    for (let k = 0; k < n; k++) run("INSERT INTO media(kind, title, date, url, thumb, post_id, sort) VALUES ('image', ?, ?, ?, ?, ?, ?)", faNum(`${p.title} - تصویر ${k + 1}`), p.date, `/img/ph/p${p.id}x${k}.svg`, `/img/ph/p${p.id}x${k}.svg`, p.id, k);
  }
  for (let i = 0; i < 8; i++) {
    const p = mk('video', i, `گزارش ویدئویی: ${pick(['سخنرانی در', 'گفت‌وگو درباره', 'مراسم'])} ${pick(allKw)} (نمونه ${i + 1})`);
    run("INSERT INTO media(kind, title, date, provider, provider_id, post_id) VALUES ('video', ?, ?, 'aparat', 'DEMO', ?)", p.title, p.date, p.id);
  }
  for (let i = 0; i < 8; i++) mk('book', i, `عنوان کتاب نمونه ${i + 1}: ${pick(allKw)}`, { meta: { publisher: 'ناشر نمونه', year: 1390 + i, pages: 180 + i * 37, toc: ['پیشگفتار', 'فصل اول', 'فصل دوم', 'فصل سوم', 'نتیجه‌گیری'] } });
  for (let i = 0; i < 12; i++) mk('article', i, `مقاله نمونه ${i + 1}: تأملی در ${pick(allKw)}`, { meta: { journal: pick(['فصلنامه نمونه', 'مجله پژوهشی نمونه']), abstract: `چکیده نمونه: این مقاله به ${pick(allKw)} می‌پردازد.` } });
  for (let i = 0; i < 12; i++) mk('note', i, `یادداشت نمونه ${i + 1}: ${pick(allKw)}`);
  for (let i = 0; i < 9; i++) mk('viewpoint', i, `دیدگاه نمونه ${i + 1}: ${pick(['اندیشه سیاسی امام', 'سیره عملی', 'آرای فقهی امام', 'آرای عرفانی امام'])}`, { summary: 'متن نقل‌قول نمونه — با متن واقعی و منبع آن جایگزین می‌شود.', meta: { source: 'منبع نمونه' } });

  // standalone multimedia
  for (let i = 0; i < 10; i++) run("INSERT INTO media(kind, title, date, url, thumb) VALUES ('image', ?, ?, ?, ?)", faNum(`تصویر نمونه ${i + 1}`), `1405/0${1 + (i % 9)}/1${i % 9}`, `/img/ph/m${i}.svg`, `/img/ph/m${i}.svg`);
  for (let i = 0; i < 4; i++) run("INSERT INTO media(kind, title, date, provider, provider_id) VALUES ('video', ?, ?, 'aparat', 'DEMO')", faNum(`ویدئوی نمونه ${i + 1}`), `1405/0${1 + i}/10`);
  for (let i = 0; i < 4; i++) run("INSERT INTO media(kind, title, date, url) VALUES ('audio', ?, ?, ?)", faNum(`فایل صوتی نمونه ${i + 1}`), `1405/0${1 + i}/12`, AUDIO);

  setSetting('ticker', 'این نوار برای پیام‌ها و نقل‌قول‌های کوتاه است و از «تنظیمات» پنل مدیریت ویرایش می‌شود.');

  // ---------- automatic keywords for everything ----------
  for (const [kind, id, title, text] of queue) {
    K.setItemKeywords(kind, id, K.extract(title, text, { extra: 0 }), 'auto', { recompute: false });
    K.indexItem(kind, id, title, text);
  }
});
const n = K.rebuildAll();
console.timeEnd('seed');
console.log(`sessions: ${get('SELECT count(*) n FROM sessions').n}, posts: ${get('SELECT count(*) n FROM posts').n}, keywords: ${get('SELECT count(*) n FROM keywords').n}, tagged items: ${n}`);
