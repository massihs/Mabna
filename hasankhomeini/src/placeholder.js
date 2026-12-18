'use strict';
// Patterned placeholder images (navy/gold, eight-point stars) used until real photos are uploaded.
// Generated on the fly, a few hundred bytes each, cached by the browser.
const zlib = require('node:zlib');
const crypto = require('node:crypto');

const PALETTES = [
  ['#0b1a6b', '#16298f', '#f2c200'],
  ['#0a1240', '#1b2f8a', '#d9b04a'],
  ['#14213d', '#24407a', '#f5d36b'],
  ['#1d1d2c', '#3a3a5c', '#e9c46a'],
  ['#0e2a47', '#16507c', '#f0c75e'],
];

function hash(s) { let h = 2166136261; for (const ch of String(s)) h = Math.imul(h ^ ch.codePointAt(0), 16777619); return h >>> 0; }

const cache = new Map();
function placeholder(seed) {
  if (cache.has(seed)) return cache.get(seed);
  const h = hash(seed);
  const [a, b, g] = PALETTES[h % PALETTES.length];
  const size = 60 + (h % 4) * 10;
  const rot = (h >> 3) % 45;
  const star = `M30 4 L36 20 L52 14 L44 30 L52 46 L36 40 L30 56 L24 40 L8 46 L16 30 L8 14 L24 20Z`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400" preserveAspectRatio="xMidYMid slice">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>
<pattern id="p" width="${size}" height="${size}" patternUnits="userSpaceOnUse" patternTransform="rotate(${rot}) scale(${size / 60})">
<path d="${star}" fill="none" stroke="${g}" stroke-opacity=".28" stroke-width="1.4"/><circle cx="30" cy="30" r="5" fill="none" stroke="${g}" stroke-opacity=".35"/></pattern>
<radialGradient id="v" cx=".5" cy=".45" r=".7"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></radialGradient></defs>
<rect width="640" height="400" fill="url(#g)"/><rect width="640" height="400" fill="url(#p)"/><rect width="640" height="400" fill="url(#v)"/>
<g transform="translate(320 200)" stroke="${g}" fill="none" stroke-width="2.4" opacity=".9"><path d="${star}" transform="translate(-45 -45) scale(1.5)"/></g></svg>`;
  const raw = Buffer.from(svg);
  const e = { status: 200, raw, gz: zlib.gzipSync(raw), etag: `"${crypto.createHash('md5').update(raw).digest('hex').slice(0, 12)}"` };
  if (cache.size < 2000) cache.set(seed, e);
  return e;
}

module.exports = { placeholder };
