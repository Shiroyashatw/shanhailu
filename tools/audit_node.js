#!/usr/bin/env node
/* 《山海錄》DEV-NODE 地點模板：SPEC-NODE 第 8 節「待驗算」第 2–4 項（第 1 項存活率用 tools/audit_surv.js，AUDIT_NOSITES=1 是沒有新地點的對照組）
 * 用法：node tools/audit_node.js
 *   2 採集收入：每日上限（藥草＋礦，兩鎮平均行情）；一日行程（≤16 小時、從灰窯鎮來回、90 日逐日挑最好的行程）的每小時收入，有無新地點對比（門檻 +20%）。
 *     （tools/craft2_enum.js 的 M-2 每小時是「挖一塊礦 2 小時」的單價算法，不看採集點數量，有無新地點數字相同，所以另算行程。）
 *   3 過路費：灰窯鎮↔破曉營往返多花幾兩，佔同時段差事／委託收入的比例。
 *   4 末端點時數：每個末端點的時數，跟同分區既有邊的「時數÷距離」比。
 * 載入照 tools/audit_lib.js；不開瀏覽器、不改存檔。
 */
'use strict';
const A = require('./audit_lib');
const { G } = A.fresh(1129); const S = G.state, D = window.SHL_DATA, ST = window.SHL_SITES;
const f2 = (x) => Math.round(x * 100) / 100;
const val = (k) => (D.PRICES.huiyao[k] + D.PRICES.duyin[k]) / 2;
S.t = 3 * 1440 + 480; G._debug.forceWeather('clear'); G._debug.calmWx(true);

// ---------- 2 ----------
const hrs = {}; const H = (a, b) => { const k = a + '>' + b; if (hrs[k] === undefined) { S.loc = a; hrs[k] = G.walkHours(G.route(a, b)); } return hrs[k]; };
// 一個地點某天能採的：一次採藥 1–2 份（期望 1.5）、1 小時；挖礦 1 份、2 小時；every＝隔幾日才補
function nodeDay(id, d) { let v = 0, h = 0; D.WILDS[id].points.forEach((p) => { if (p.kind === 'track' || (p.every && d % p.every)) return; v += p.max * (p.kind === 'herb' ? 1.5 : 1) * val(p.item); h += p.max * (p.kind === 'herb' ? 1 : 2); }); return h ? { id, v, h } : null; }
function tourTime(list) { let cur = 'huiyao', left = list.slice(), t = 0; while (left.length) { left.sort((x, y) => H(cur, x.id) - H(cur, y.id)); const n = left.shift(); t += H(cur, n.id) + n.h; cur = n.id; } return t + H(cur, 'huiyao'); }
function bestTour(pool) { // 貪心加點：每次挑讓「每小時」最高的那個，總工時 ≤ 16
  let pick = [], rate = 0;
  for (;;) { let bR = rate, bN = null; pool.forEach((r) => { if (pick.includes(r)) return; const L = pick.concat([r]), t = tourTime(L); if (t > 16) return; const v = L.reduce((s, x) => s + x.v, 0); if (v / t > bR) { bR = v / t; bN = r; } }); if (!bN) break; pick.push(bN); rate = bR; }
  const t = tourTime(pick); return { v: rate * t, t, names: pick.map((r) => D.NODES[r.id].name).join('、') };
}
function cycle(ids, days) { let V = 0, T = 0; const seen = {}; for (let d = 0; d < days; d++) { const b = bestTour(ids.map((id) => nodeDay(id, d)).filter(Boolean)); V += b.v; T += b.t; seen[b.names] = (seen[b.names] || 0) + 1; } return { rate: V / T, seen }; }
const all = Object.keys(D.WILDS), base = all.filter((id) => !D.WILDS[id].site), sites = all.filter((id) => D.WILDS[id].site);
const cap = (ids) => ids.reduce((s, id) => s + D.WILDS[id].points.reduce((a, p) => a + (p.kind === 'track' ? 0 : (p.every ? p.max / p.every : p.max) * (p.kind === 'herb' ? 1.5 : 1) * val(p.item)), 0), 0);
console.log('## 2 採集收入\n');
console.log('能採集的野外地點：原本 ' + base.filter((id) => nodeDay(id, 0)).length + ' 個 → 加上新地點 ' + all.filter((id) => nodeDay(id, 0)).length + ' 個');
console.log('每日上限（藥草＋礦，兩鎮平均行情，平均每日）：原本 ' + Math.round(cap(base)) + ' 兩，新地點再加 ' + Math.round(cap(sites)) + ' 兩（+' + Math.round(cap(sites) / cap(base) * 100) + '%）');
const cb = cycle(base, 90), ca = cycle(all, 90);
console.log('一日行程每小時（≤16 小時、灰窯鎮來回、90 日）：原本 ' + f2(cb.rate) + ' 兩，含新地點 ' + f2(ca.rate) + ' 兩 → ' + (ca.rate / cb.rate * 100 - 100).toFixed(1) + '%（門檻 +20%）');
console.log('  含新地點時選到的行程（日數）：' + Object.entries(ca.seen).map(([k, n]) => k + ' ' + n).join('；'));

// ---------- 3 ----------
console.log('\n## 3 過路費\n');
S.loc = 'huiyao'; S.rep.dawn = 0;
const go = G.travelPreview('poxiao'); S.loc = 'poxiao'; const back = G.travelPreview('huiyao');
const Q = D.QUEST_GEN, kill = Q.kill.pool.reduce((s, r) => s + r[2], 0) / Q.kill.pool.length;
const fee = go.toll + back.toll, h = go.hours + back.hours;
console.log('灰窯鎮→破曉營 ' + go.hours + ' 小時、過路費 ' + go.toll + ' 兩；回程 ' + back.hours + ' 小時、' + back.toll + ' 兩；往返多花 ' + fee + ' 兩（破曉軍團聲望 10 以上免收）');
console.log('破曉營委託板只出獵殺單，平均賞 ' + f2(kill) + ' 兩：往返過路費＝一張的 ' + Math.round(fee / kill * 100) + '%');
console.log('以 tools/sim_route.js R-2 的委託板每小時 2.5–4.2 兩算，往返 ' + h + ' 小時的路程收入 ' + f2(2.5 * h) + '–' + f2(4.2 * h) + ' 兩，過路費佔 ' + Math.round(fee / (4.2 * h) * 100) + '–' + Math.round(fee / (2.5 * h) * 100) + '%');

// ---------- 4 ----------
console.log('\n## 4 末端點時數（時數＝距離÷8，向上取半小時，0.5–2）\n');
const ratioOf = (e) => e.h / Math.hypot(D.NODES[e.a].x - D.NODES[e.b].x, D.NODES[e.a].y - D.NODES[e.b].y);
const blk = (id) => ST.blockOf(id);
const baseEdges = D.EDGES.filter((e) => !e.stub && !e.orig);
const stubs = D.EDGES.filter((e) => e.stub);
console.log('| 末端點 | 錨點 | 距離 | 時數 | 時數÷距離 | 同分區既有邊的時數÷距離（中位） |'); console.log('| --- | --- | --- | --- | --- | --- |');
stubs.forEach((e) => {
  const b = blk(e.b), same = baseEdges.filter((x) => blk(x.a) === b || blk(x.b) === b).map(ratioOf).sort((p, q) => p - q);
  const med = same.length ? same[Math.floor(same.length / 2)] : null;
  console.log('| ' + D.NODES[e.b].name + ' | ' + D.NODES[e.a].name + ' | ' + f2(Math.hypot(D.NODES[e.a].x - D.NODES[e.b].x, D.NODES[e.a].y - D.NODES[e.b].y)) + ' | ' + e.h + ' | ' + f2(ratioOf(e)) + ' | ' + (med === null ? '—' : f2(med)) + ' |');
});
const all18 = baseEdges.map(ratioOf).sort((p, q) => p - q);
console.log('\n既有邊（' + all18.length + ' 條）時數÷距離：最小 ' + f2(all18[0]) + '、中位 ' + f2(all18[Math.floor(all18.length / 2)]) + '、最大 ' + f2(all18[all18.length - 1]) + '；末端點都在 0.5–2 小時：' + stubs.every((e) => e.h >= 0.5 && e.h <= 2));
