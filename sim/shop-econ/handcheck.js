#!/usr/bin/env node
/* num-shl-shop-econ 第 3 件對帳：把 §6.5′ 的手算公式原樣寫成程式，先用手算的輸入重算一次（核對抄寫），
 * 再把輸入換成引擎實際值（stealP、pDetect 的 q、黑攤收贓值表），看差距從哪裡來。
 * 用法：node sim/shop-econ/handcheck.js   （需先跑過 steal.js，讀 evidence/csv-shop-econ/steal_fence.json）
 * 公式（§6.5′）：挑收贓值 ≥ 11·D/p 的 N 件，n＝N÷3（三店平分），R＝(1−(1−D)^n)÷(n·D)；
 *   日毛收＝p·Σv·R；日被發現＝N·R·D；日偵測成本＝日被發現 × 11；日淨＝毛 − 成本。D＝整次被發現＝(1−p)＋p·q。 */
'use strict';
const fs = require('fs'), path = require('path'), L = require('./lib');
const FENCE = JSON.parse(fs.readFileSync(path.join(__dirname, '../../evidence/csv-shop-econ/steal_fence.json'), 'utf8'));
function model(p, D, vals, cost) {
  const thr = (cost * D) / p, pick = vals.filter((v) => v >= thr), N = pick.length, sv = pick.reduce((a, b) => a + b, 0);
  if (!N) return { p, D: L.r2(D), thr: L.r2(thr), N, sumV: 0, R: null, gross: 0, dets: 0, cost: 0, net: 0 };
  const n = N / 3, R = n <= 1 ? 1 : (1 - Math.pow(1 - D, n)) / (n * D); // n≤1：每店最多 1 件，§6.5′ 用 R＝1
  const gross = p * sv * R, dets = N * R * D;
  return { p, D: L.r2(D), thr: L.r2(thr), N, sumV: sv, n: L.r2(n), R: Math.round(R * 1000) / 1000, gross: L.r2(gross), dets: L.r2(dets), cost: L.r2(dets * cost), net: L.r2(gross - dets * cost) };
}
// 手算輸入：§6.5′ 的 19 件／15 件合計（神偷 154、高手 141）——只核對公式，不重建件數表
const hand = [
  { who: '神偷（手算輸入）', p: 0.85, D: 0.204, N: 19, sumV: 154 },
  { who: '高手（手算輸入）', p: 0.78, D: 0.269, N: 15, sumV: 141 },
].map((h) => { const n = h.N / 3, R = (1 - Math.pow(1 - h.D, n)) / (n * h.D), gross = h.p * h.sumV * R, dets = h.N * R * h.D; return { who: h.who, R: Math.round(R * 1000) / 1000, gross: L.r2(gross), cost: L.r2(dets * 11), net: L.r2(gross - dets * 11) }; });
// 引擎輸入：每列 1 件（庫存 >1 的列展開成多件），新規則（maxPrice 100）可偷的天星／藥鋪／鐵鋪貨架（第 1 天，steal.js 的貨架）
const { W, G } = L.fresh(1129), S = G.state; S.t = 720; S.scene = 'town'; S.loc = 'huiyao';
const vals = { 100: [], 40: [] };
['hy_market', 'hy_apoth', 'hy_smith'].forEach((b) => { S.townTab = b; G.shopRows().forEach((row) => { const k = row.it.k === 'eq' ? 'eq:' + row.it.eq.base : row.it.k, v = FENCE[k] || 0, pr = G.buyPrice(row); [100, 40].forEach((cap) => { if (pr <= cap) for (let i = 0; i < row.stock; i++) vals[cap].push(v); }); }); });
const Q = 0.17; // steal.js 量到的 pDetect(stealOk)（灰窯正午；見 steal_summary.csv 的 q 欄）
const engine = [['神偷 tou92', 0.85], ['高手 tou80', 0.78], ['tou25', 0.45], ['新手 tou0', 0.3]].flatMap(([who, p]) => [100, 40].map((cap) => Object.assign({ who, cap, q: Q }, model(p, 1 - p + p * Q, vals[cap].slice().sort((a, b) => b - a), 11))));
// 只換 q（其餘照手算 D 的意義）：手算 q＝(D−(1−p))÷p
const qHand = [[0.85, 0.204], [0.78, 0.269]].map(([p, D]) => ({ p, D, qImplied: Math.round(((D - (1 - p)) / p) * 10000) / 10000 }));
const out = { hand, qHand, engine, units: { cap100: vals[100].length, cap40: vals[40].length, sum100: vals[100].reduce((a, b) => a + b, 0), sum40: vals[40].reduce((a, b) => a + b, 0) } };
L.csv('steal_handcheck.csv', engine);
console.log(JSON.stringify(out, null, 1));
void W;
