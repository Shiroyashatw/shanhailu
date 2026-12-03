/* num-shl-shop-econ：遊戲邏輯載入器（只讀 main 的 js/，不改任何既有檔）
 * 照 index.html 的 <script> 順序載入，略過純畫面檔（ui*、scenes*、stage*、icons*、ink*、feel、bench_draw）。
 * 與 tools/audit_lib.js 的差別：多載 dun_data（提燈、回程卷軸上架）、npc*／npcb*（窯首礦價）、favor、fame 等，
 * 讓貨架與 sellPrice／buyPrice 走的是頁面上同一套修正器。每次 fresh() 都清 require 快取重載。 */
'use strict';
const fs = require('fs'), path = require('path');
const JS = path.join(__dirname, '../../js');
const SKIP = /^(ui|scenes|stage|icons|ink|feel|bench_draw|bench_data|ppl|guide|bp_data|vendor)/;
const ALL = [...fs.readFileSync(path.join(__dirname, '../../index.html'), 'utf8').matchAll(/src="js\/([^"]+)"/g)].map((m) => m[1]);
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
// 可重現的種子清單：沿用 tools/audit_lib.js 的 seeds()（第 i 個＝(i×2654435761＋off) mod 2^32）
const seeds = (n, off) => Array.from({ length: n }, (_, i) => ((i * 2654435761 + (off === undefined ? 1129 : off)) >>> 0));
function mulberry(seed) { let s = seed >>> 0; return () => { let t = (s = (s + 0x6d2b79f5) >>> 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const quant = (a, q) => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(q * (s.length - 1) + 0.5))]; };
const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
const r2 = (x) => (x === null || x === undefined || !isFinite(x) ? null : Math.round(x * 100) / 100);
function csv(file, rows) {
  const dir = path.join(__dirname, '../../evidence/csv-shop-econ'); fs.mkdirSync(dir, { recursive: true });
  const keys = Object.keys(rows[0] || {}), q = (v) => (v === null || v === undefined ? '' : /[",\n]/.test(String(v)) ? '"' + String(v).replace(/"/g, '""') + '"' : String(v));
  fs.writeFileSync(path.join(dir, file), [keys.join(',')].concat(rows.map((r) => keys.map((k) => q(r[k])).join(','))).join('\n') + '\n');
}
module.exports = { load, fresh, seeds, mulberry, quant, mean, r2, csv, FILES };
