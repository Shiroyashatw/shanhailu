/* 《山海錄》原會鍛劍的難度（SPEC-EVT 第 11 節待驗算第 6 項；DEV-FIX9 九 1）
 * 用法：node tools/sim_fest.js [每組次數=20000] [屆數=10]
 * 不開瀏覽器：讀 js/evt_data.js 的 D.FEST_TIERS.local.forge 與 D.FEST.SCORE，照 js/evt_fest.js judgeForge 的抽人法重演：
 *   兩個職位（38、42）都在；其餘從外地匠人補到 npc[0]–npc[1] 人，上屆前四名（不含你）帶著原基礎分回來；
 *   NPC 分數＝基礎分＋min(growCap, grow ×（屆 − 1））± npcJ；你的作品是良品 52 ± 5（同分算你贏）。
 * 印：第 1、5、10 屆的奪魁率、NPC 最高分中位。
 */
'use strict';
const path = require('path');
global.window = { SHL_DATA: {} };
require(path.join(__dirname, '../js/data.js'));
require(path.join(__dirname, '../js/evt_data.js'));
const D = global.window.SHL_DATA, F = D.FEST_TIERS.local.forge, Q = D.FEST.SCORE;
const RUNS = +(process.argv[2] || 20000), N = +(process.argv[3] || 10);
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const r = rng(20261130);
const between = (lo, hi, u) => lo + Math.min(hi - lo, Math.floor(u * (hi - lo + 1)));
const win = Array(N + 1).fill(0), tops = Array.from({ length: N + 1 }, () => []);
for (let k = 0; k < RUNS; k++) {
  let foes = [];
  for (let n = 1; n <= N; n++) {
    const L = F.seats.map(([s, base]) => ({ seat: s, base })), total = between(F.npc[0], F.npc[1], r()), old = foes.slice();
    while (L.length < total) { const o = old.shift(); if (o && o.seat) continue; L.push(o ? { base: o.base } : { base: between(F.base[0], F.base[1], r()) }); }
    const grow = F.grow ? Math.min(F.growCap, F.grow * (n - 1)) : 0;
    L.forEach((x) => { x.score = Math.round(x.base + grow + (r() * 2 - 1) * Q.npcJ); });
    const me = Math.round(52 + (r() * 2 - 1) * 5), top = Math.max(...L.map((x) => x.score));
    if (me >= top) win[n]++;
    tops[n].push(top);
    L.sort((a, b) => b.score - a.score); foes = L.slice(0, 4); // 老對手：前四名（你奪魁時也一樣，你不在名單裡）
  }
}
const med = (a) => { const s = a.slice().sort((x, y) => x - y); return s[s.length >> 1]; };
console.log('原會鍛劍：外地匠人 ' + F.base.join('–') + '、每屆 +' + F.grow + '（上限 ' + F.growCap + '）、NPC ' + F.npc.join('–') + ' 人；你的作品 52±5；每組 ' + RUNS + ' 次');
[1, 5, 10].filter((n) => n <= N).forEach((n) => console.log('  第 ' + n + ' 屆：奪魁 ' + (100 * win[n] / RUNS).toFixed(1) + '%、NPC 最高分中位 ' + med(tops[n])));
