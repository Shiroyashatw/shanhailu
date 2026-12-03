/* num-shl-steal-decay：載入器（複本自 num-shl-shop-econ2）（照 #60 sim/shop-econ/lib.js，只改：先掛 patch.js、CSV 寫到 evidence/num-shl-shop-econ2/csv） */
'use strict';
const PATCH = require('./patch');
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../../..'), JS = path.join(ROOT, 'js');
const SKIP = /^(ui|scenes|stage|icons|ink|feel|bench_draw|bench_data|ppl|guide|bp_data|vendor)/;
const ALL = [...fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').matchAll(/src="js\/([^"]+)"/g)].map((m) => m[1]);
const FILES = ALL.filter((f) => !SKIP.test(f));
function load() {
  global.window = {}; global.location = { search: '' };
  FILES.forEach((f) => { const p = path.join(JS, f); delete require.cache[require.resolve(p)]; require(p); });
  return global.window;
}
function fresh(seed, origin) {
  const W = load(), G = W.SHL, _e = console.error; console.error = () => {};
  try { G.init({ seed, fresh: true, origin: origin || 'drifter' }); } finally { console.error = _e; }
  return { W, G };
}
const seeds = (n, off) => Array.from({ length: n }, (_, i) => ((i * 2654435761 + (off === undefined ? 1129 : off)) >>> 0));
function mulberry(seed) { let s = seed >>> 0; return () => { let t = (s = (s + 0x6d2b79f5) >>> 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const quant = (a, q) => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(q * (s.length - 1) + 0.5))]; };
const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
const r2 = (x) => (x === null || x === undefined || !isFinite(x) ? null : Math.round(x * 100) / 100);
const CSV = path.join(__dirname, '../csv');
function csv(file, rows) {
  fs.mkdirSync(CSV, { recursive: true });
  const keys = Object.keys(rows[0] || {}), q = (v) => (v === null || v === undefined ? '' : /[",\n]/.test(String(v)) ? '"' + String(v).replace(/"/g, '""') + '"' : String(v));
  fs.writeFileSync(path.join(CSV, file), [keys.join(',')].concat(rows.map((r) => keys.map((k) => q(r[k])).join(','))).join('\n') + '\n');
}
module.exports = { load, fresh, seeds, mulberry, quant, mean, r2, csv, FILES, PATCH: PATCH.ON, DECAY: PATCH.DECAY, CSV, ROOT };
