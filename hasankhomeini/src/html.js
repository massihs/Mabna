'use strict';
// Small templating helpers: every interpolated value is escaped unless it is
// itself the result of html`` (or raw()). This keeps the views XSS-safe by default.

class Raw {
  constructor(s) { this.s = s; }
  toString() { return this.s; }
}

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ESC[c]);

function render(v) {
  if (v === null || v === undefined || v === false) return '';
  if (v instanceof Raw) return v.s;
  if (Array.isArray(v)) return v.map(render).join('');
  return esc(v);
}

function html(strings, ...vals) {
  let out = strings[0];
  for (let i = 0; i < vals.length; i++) out += render(vals[i]) + strings[i + 1];
  return new Raw(out);
}

const raw = (s) => new Raw(String(s));

// Persian digits
const FA = '۰۱۲۳۴۵۶۷۸۹';
const faNum = (v) => String(v).replace(/[0-9]/g, (d) => FA[d]);
const toEnDigits = (v) => String(v).replace(/[۰-۹]/g, (d) => FA.indexOf(d)).replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));

const MONTHS = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];
// date stored as Jalali "YYYY/MM/DD"
function faDate(d) {
  if (!d) return '';
  const [y, m, day] = d.split('/').map(Number);
  return faNum(`${day} ${MONTHS[m - 1]} ${y}`);
}
const yearLabel = (start) => faNum(`${start}-${start + 1}`);

function todayJalali() {
  try {
    return new Intl.DateTimeFormat('fa-IR-u-ca-persian', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
      .formatToParts(new Date())
      .reduce((o, p) => ((o[p.type] = p.value), o), {});
  } catch { return null; }
}
function todayLabel() {
  const p = todayJalali();
  return p ? `${p.weekday}، ${p.day} ${p.month} ${p.year}` : '';
}

// Paragraph rendering for plain-text bodies (stored as text, never as HTML)
function paragraphs(text) {
  if (!text) return '';
  return html`${String(text).split(/\n\s*\n/).map((p) => html`<p>${p.trim()}</p>`)}`;
}

module.exports = { html, raw, esc, Raw, faNum, toEnDigits, faDate, yearLabel, todayLabel, paragraphs, MONTHS };
