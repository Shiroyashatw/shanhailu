#!/usr/bin/env node
/* 《山海錄》DEV-SEASON-1：囤貨與套利掃描（SPEC-SEASON 第 5.4 節、第 12 節第 2 項）
 * 用法：node tools/audit_season.js
 * 在遊戲裡真的讀價（setTab → buyPrice／sellPrice，含議價、行會、同店上限），時間點＝四季各取第 10 日與第 28 日（過渡日），共 8 個。
 *   基準＝同一局把季節表關掉（SHL_SEASON.set(false)，等於現在不分季的價）。
 * 兩段：
 *   A 跑商（買低賣高）：每件貨「在哪個時間點、哪家店買」×「在哪個時間點、哪家店賣（扣 5% 交易稅）」的最好利潤，跟基準的最好利潤比。
 *   B 自己的貨囤著（採的、打的）：同一家店收購價在 8 個時間點裡最高減最低（＝當季就賣 vs. 囤到最好的那季）。
 *   一包＝10 格 × 疊數，負重 80 以內，取小的。門檻：一包多賺 ≤ 150 兩；單件 ≤ +3 兩（例外列出來）。
 * 情境：議價 1.00／1.15／1.40；懸壺社、山獵盟、皮匠行、洪爐會、窯幫各自核心＋議價 1.15。
 * 載入照 tools/audit_lib.js（不含動態事件，所以沒有 DYN 的漲價；季節 × 事件的夾值另由 e2e-devseason 驗）。
 */
'use strict';
const A = require('./audit_lib');
const SCEN = [
  { name: '議價 1.00', kou: 10 },
  { name: '議價 1.15', kou: 25 },
  { name: '議價 1.40', kou: 50 },
  { name: '懸壺社核心＋1.15', kou: 25, g: ['xuanhu'] },
  { name: '山獵盟、皮匠行核心＋1.15', kou: 25, g: ['shanlie', 'pijiang'] },
  { name: '洪爐會、窯幫核心＋1.15', kou: 25, g: ['honglu', 'yaobang'] },
];
const TP = []; [0, 1, 2, 3].forEach((s) => [10, 28].forEach((d) => TP.push({ s, d, t: (s * 30 + d - 1) * 1440 + 720 })));
const SN = ['春', '夏', '秋', '冬'], tpName = (i) => SN[TP[i].s] + TP[i].d;

function scan(sc, on) {
  const { W, G } = A.fresh(1129); const S = G.state, K = G._k, D = W.SHL_DATA, RT = W.SHL_ROUTE;
  W.SHL_SEASON.set(on); G._debug.calmWx(true); G._debug.forceWeather('clear');
  S.attr.kou = sc.kou; S.silver = 1e6;
  (sc.g || []).forEach((f) => { RT.ensure(); S.ident.guilds[f] = { rank: 2, since: 1, feats: [] }; });
  const shops = Object.keys(D.BUILDINGS).filter((b) => S.shops[b] && S.shops[b].length);
  const buyers = Object.keys(D.BUILDINGS).filter((b) => D.BUILDINGS[b].buys);
  const keys = new Set(); Object.keys(D.PRICES).forEach((tw) => Object.keys(D.PRICES[tw]).forEach((k) => D.ITEMS[k] && D.ITEMS[k].type !== 'quest' && keys.add(k)));
  const buy = {}, sell = {}; // buy[k] = [{tp, bid, p}]；sell[k] = [{tp, bid, net}]
  const enter = (bid, t) => { const B = D.BUILDINGS[bid]; S.scene = 'town'; S.loc = B.place; S.townTab = null; S.dead = null; S.t = t; S.world.tide = null; G.setTab(bid); return S.townTab === bid; };
  TP.forEach((tp, i) => {
    shops.forEach((bid) => { if (!enter(bid, tp.t)) return; G.shopRows().forEach((r) => { if (r.it.k === 'eq' || r.it.q || G.rowLocked(r)) return; (buy[r.it.k] = buy[r.it.k] || []).push({ i, bid, p: G.buyPrice(r) }); keys.add(r.it.k); }); });
    buyers.forEach((bid) => { if (!enter(bid, tp.t)) return; const taxed = !!K.townOf(S.loc); keys.forEach((k) => { const v = G.sellPrice({ k, n: 1 }); if (!v) return; (sell[k] = sell[k] || []).push({ i, bid, net: v - (taxed ? Math.floor(v * D.WORLD.TRADE_TAX) : 0) }); }); });
  });
  return { D, buy, sell };
}
const pack = (D, k) => { const I = D.ITEMS[k]; return Math.min(10 * (I.stack || 1), I.wt ? Math.floor(80 / I.wt) : 10 * (I.stack || 1)); };
const nm = (D, b) => D.BUILDINGS[b].name;

console.log('# DEV-SEASON-1 囤貨與套利（8 個時間點：四季各第 10、28 日；基準＝季節表關掉）\n');
let worstA = 0, worstB = 0; const flagged = [];
SCEN.forEach((sc) => {
  const on = scan(sc, true), off = scan(sc, false), D = on.D;
  // A 跑商
  const rowsA = [];
  Object.keys(on.buy).forEach((k) => {
    if (!on.sell[k]) return;
    const best = (X) => { let b = null; X.buy[k].forEach((x) => (X.sell[k] || []).forEach((y) => { const pr = y.net - x.p; if (!b || pr > b.pr) b = { pr, x, y }; })); return b; };
    const s = best(on), o = best(off); if (!s || s.pr <= 0) return;
    const base = o ? Math.max(0, o.pr) : 0, extra = s.pr - base;
    if (extra <= 0) return;
    rowsA.push({ k, s, base, extra, n: pack(D, k), newLoop: base <= 0 });
  });
  // B 自己的貨囤著
  const rowsB = [];
  Object.keys(on.sell).forEach((k) => {
    const by = {}; on.sell[k].forEach((y) => (by[y.bid] = by[y.bid] || []).push(y));
    let b = null; Object.keys(by).forEach((bid) => { const a = by[bid], hi = a.reduce((m, y) => (y.net > m.net ? y : m)), lo = a.reduce((m, y) => (y.net < m.net ? y : m)); if (hi.net - lo.net > 0 && (!b || hi.net - lo.net > b.d)) b = { bid, hi, lo, d: hi.net - lo.net }; });
    if (b) rowsB.push({ k, b, n: pack(D, k) });
  });
  rowsA.sort((a, b) => b.extra * b.n - a.extra * a.n); rowsB.sort((a, b) => b.b.d * b.n - a.b.d * a.n);
  console.log('## ' + sc.name + '\n');
  console.log('A 跑商（季節比基準多賺的，前 6 名）\n');
  console.log('| 貨 | 買（時間・店・價） | 賣（時間・店・實拿） | 基準利潤／件 | 季節最好利潤／件 | 多賺／件 | 一包 | 一包多賺 |'); console.log('| --- | --- | --- | --- | --- | --- | --- | --- |');
  rowsA.slice(0, 6).forEach((r) => console.log('| ' + D.ITEMS[r.k].name + (r.newLoop ? '（基準不賺）' : '') + ' | ' + tpName(r.s.x.i) + '・' + nm(D, r.s.x.bid) + '・' + r.s.x.p + ' | ' + tpName(r.s.y.i) + '・' + nm(D, r.s.y.bid) + '・' + r.s.y.net + ' | ' + r.base + ' | ' + r.s.pr + ' | ' + r.extra + ' | ' + r.n + ' | ' + r.extra * r.n + ' |'));
  if (!rowsA.length) console.log('| — | | | | | 0 | | 0 |');
  console.log('\nB 自己的貨囤著賣（同一家店最高減最低，前 6 名）\n');
  console.log('| 貨 | 店 | 最低（時間・實拿） | 最高（時間・實拿） | 多賺／件 | 一包 | 一包多賺 |'); console.log('| --- | --- | --- | --- | --- | --- | --- |');
  rowsB.slice(0, 6).forEach((r) => console.log('| ' + D.ITEMS[r.k].name + ' | ' + nm(D, r.b.bid) + ' | ' + tpName(r.b.lo.i) + '・' + r.b.lo.net + ' | ' + tpName(r.b.hi.i) + '・' + r.b.hi.net + ' | ' + r.b.d + ' | ' + r.n + ' | ' + r.b.d * r.n + ' |'));
  const mA = rowsA.reduce((m, r) => Math.max(m, r.extra * r.n), 0), mB = rowsB.reduce((m, r) => Math.max(m, r.b.d * r.n), 0);
  worstA = Math.max(worstA, mA); worstB = Math.max(worstB, mB);
  rowsA.filter((r) => r.extra > 3 || r.extra * r.n > 150 || r.newLoop).forEach((r) => flagged.push(sc.name + '・跑商・' + D.ITEMS[r.k].name + '：多賺 ' + r.extra + '／件、一包 ' + r.extra * r.n + (r.newLoop ? '（基準不賺，季節才賺）' : '')));
  rowsB.filter((r) => r.b.d > 3 || r.b.d * r.n > 150).forEach((r) => flagged.push(sc.name + '・囤貨・' + D.ITEMS[r.k].name + '（' + nm(D, r.b.bid) + '）：多賺 ' + r.b.d + '／件、一包 ' + r.b.d * r.n));
  console.log('\n一包最多多賺：跑商 ' + mA + ' 兩、囤貨 ' + mB + ' 兩（門檻 150）\n');
});
console.log('## 總結\n');
console.log('全部情境一包最多多賺：跑商 ' + worstA + ' 兩、囤貨 ' + worstB + ' 兩（門檻 150；單件門檻 +3）。');
console.log(flagged.length ? '超過門檻或新出現的（列給製作人看）：\n- ' + flagged.join('\n- ') : '沒有超過門檻的。');
