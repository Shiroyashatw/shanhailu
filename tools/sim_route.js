/* 《山海錄》DEV-ROUTE 節奏模擬（SPEC-ROUTE 第 8 節 R-1、R-2；SPEC-FAC 第 5 節 F-1）
 * 用法：node tools/sim_route.js [次數=2000]
 * 直接讀 js/data.js、js/route_data.js（同一份資料表），不開瀏覽器。
 *
 * 模型（假設，全部寫在這裡）：
 *   - 差事單照框架的抽法：每個入口每天 2 張，依模板權重不放回抽（js/route.js offers）；這裡用自己的亂數，不是遊戲的世界擲骰。
 *   - 「每天做 1 張」＝每天從當天兩張裡隨機做一張；「每天做 2 張」＝兩張都做（同時上限 2，期限 3 日，當天做完不會逾期）。
 *   - 聲望只算差事（不算探脈賣礦脈、委託板、別的來源）；功績假設在聲望到之前就做完（升把頭的玄石、升窯頭的沼鐵與赤銅）。
 *   - 升階要回入口：假設每天收工都回入口，聲望一到當天就升。正式 → 核心另要在會 30 日。
 *   - 每小時收入：材料自己挖／採，挖礦 2 小時一份、採藥 1 小時 1.5 份（ri(1,2) 的期望）；熟練加成另列 50 級的情況。
 *     來回路程照 data.js EDGES 的時數（腳程 ×1.00、不算夜暗與天候）；一天只跑一趟、把當天的料一次挖齊。
 *   - 委託板對照：同樣的貨、同樣的量，用委託板收集單的算式 round(收購價 × 數量 × 1.8) + 6（js/game.js genQuests）。
 */
'use strict';
global.window = {};
require('../js/data.js');
require('../js/route_data.js');
const D = window.SHL_DATA, C = D.ROUTE;
const RUNS = +(process.argv[2] || 2000);

// 固定種子的亂數（mulberry32）
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

function placePrice(entry) { const B = D.BUILDINGS[entry]; const place = B ? B.place : Object.keys(D.PLACES).find((p) => (D.PLACES[p].street || []).includes(entry)); return D.PRICES[D.PLACES[place].price]; }
function supplyPay(entry, item, n) { const P = C.PAY.supply; return { silver: Math.round(placePrice(entry)[item] * n * P.mult) + P.add, rep: (D.ITEMS[item].dl || 0) >= P.rareDl ? P.repRare : P.rep }; }
function boardPay(entry, item, n) { return Math.round(placePrice(entry)[item] * n * 1.8) + 6; }

function draw(tpls, r) {
  const pool = tpls.slice(), out = [];
  while (out.length < C.JOBS_PER_ENTRY && pool.length) {
    const tot = pool.reduce((a, t) => a + (t.w || 1), 0); let u = r() * tot, k = 0;
    for (; k < pool.length - 1; k++) { u -= pool[k].w || 1; if (u < 0) break; }
    out.push(pool.splice(k, 1)[0]);
  }
  return out;
}
// 只算玩家這一階接得到的單（窯幫全部外圍可接；懸壺社的外勤要社徒，供料全部外圍可接）
function simulate(f, perDay, seed) {
  const R = D.ROUTES[f], entry = R.entries[0], r = rng(seed);
  const tpls = R.jobs.filter((t) => !t.off && t.kind === 'supply');
  let rep = 0, d = 0, d1 = null, d2 = null;
  while (d2 === null && d < 400) {
    d++;
    const offers = draw(tpls, r);
    const todo = perDay >= 2 ? offers : [offers[Math.floor(r() * offers.length)]];
    todo.forEach((t) => (rep += supplyPay(entry, t.item, t.n).rep));
    if (d1 === null && rep >= C.REP_GATES[1]) d1 = d;
    if (d1 !== null && rep >= C.REP_GATES[2] && d - 1 >= C.CORE_DAYS) d2 = d; // 在會天數＝今天 − 入會日（js/route.js canRankUp）
  }
  return { d1, d2 };
}
function stats(a) { const s = a.slice().sort((x, y) => x - y); const m = s.reduce((x, y) => x + y, 0) / s.length; return { mean: Math.round(m * 10) / 10, p10: s[Math.floor(s.length * 0.1)], p50: s[Math.floor(s.length * 0.5)], p90: s[Math.floor(s.length * 0.9)], min: s[0], max: s[s.length - 1] }; }

console.log('# DEV-ROUTE 節奏模擬（' + RUNS + ' 次；聲望門檻 ' + C.REP_GATES.join('／') + '，核心另要在會 ' + C.CORE_DAYS + ' 日）\n');
console.log('## F-1／R-1 入會到升階的天數（入會當天記第 1 日）');
console.log('| 行會 | 每天差事 | 升正式（日）平均／p10／p50／p90 | 升核心（日）平均／p10／p50／p90 | 純聲望到 36 的天數平均 |');
console.log('| --- | --- | --- | --- | --- |');
['yaobang', 'xuanhu'].forEach((f) => [1, 2].forEach((k) => {
  const a = [], b = [], c = [];
  for (let i = 0; i < RUNS; i++) {
    const x = simulate(f, k, 1000 + i); a.push(x.d1); b.push(x.d2);
    // 不看在會天數，純聲望到 36 要幾天
    const R = D.ROUTES[f], r = rng(9000 + i), tpls = R.jobs.filter((t) => !t.off && t.kind === 'supply'); let rep = 0, d = 0;
    while (rep < C.REP_GATES[2]) { d++; const o = draw(tpls, r); (k >= 2 ? o : [o[Math.floor(r() * o.length)]]).forEach((t) => (rep += supplyPay(R.entries[0], t.item, t.n).rep)); }
    c.push(d);
  }
  const A = stats(a), B = stats(b), Cc = stats(c);
  console.log('| ' + D.ROUTES[f].short + ' | ' + k + ' 張 | ' + A.mean + '／' + A.p10 + '／' + A.p50 + '／' + A.p90 + ' | ' + B.mean + '／' + B.p10 + '／' + B.p50 + '／' + B.p90 + ' | ' + Cc.mean + ' |');
}));

// ---------- R-2：每小時銀兩，差事對委託板（同貨同量） ----------
// 每份材料的工時：挖礦 2 小時 1 份；採藥 1 小時 1.5 份。熟練 50：挖礦 35% 多一塊、採藥 40% 雙份
const SRC = {
  ore_fe: { at: 'chishi', h: 2, per: 1, per50: 1.35 }, ore_cu: { at: 'chishi', h: 2, per: 1, per50: 1.35 }, ore_xs: { at: 'chishi', h: 2, per: 1, per50: 1.35 },
  bog_iron: { at: 'fuzhao', h: 2, per: 1, per50: 1.35 },
  herb_zx: { at: 'qingwu', h: 1, per: 1.5, per50: 2.1 }, leaf_qx: { at: 'qingwu', h: 1, per: 1.5, per50: 2.1 }, vine_du: { at: 'fuzhao', h: 1, per: 1.5, per50: 2.1 },
};
// 來回路程（data.js EDGES 最短時數，腳程 1.00）
function shortest(a, b) {
  const dist = { [a]: 0 }, q = [a];
  while (q.length) { q.sort((x, y) => dist[x] - dist[y]); const u = q.shift(); D.EDGES.forEach((e) => { const v = e.a === u ? e.b : e.b === u ? e.a : null; if (v && (dist[v] === undefined || dist[u] + e.h < dist[v])) { dist[v] = dist[u] + e.h; q.push(v); } }); }
  return dist[b];
}
console.log('\n## R-2 每小時銀兩：差事對委託板（同貨、同量、同樣自己挖；含來回路程）');
console.log('| 行會 | 差事 | 差事銀兩 | 委託板同貨同量 | 比值 | 工時（熟練 0，含路程） | 差事每小時 | 委託板每小時 | 直接賣給專門店（同量，無加成） |');
console.log('| --- | --- | --- | --- | --- | --- | --- | --- | --- |');
const ratios = [];
['yaobang', 'xuanhu'].forEach((f) => {
  const R = D.ROUTES[f], e = R.entries[0], town = D.BUILDINGS[e] ? D.BUILDINGS[e].place : 'huiyao';
  R.jobs.filter((t) => !t.off && t.kind === 'supply').forEach((t) => {
    const s = SRC[t.item];
    const pay = supplyPay(e, t.item, t.n).silver, board = boardPay(e, t.item, t.n);
    const work = s ? (t.n / s.per) * s.h + 2 * shortest(town, s.at) : null;
    const sell = Math.floor(placePrice(e)[t.item] * 1.15) * t.n;
    ratios.push(pay / board);
    console.log('| ' + R.short + ' | ' + D.ITEMS[t.item].name + ' ×' + t.n + ' | ' + pay + ' | ' + board + ' | ' + (pay / board).toFixed(2) + ' | ' + (work === null ? '—（無採集點）' : work.toFixed(1)) + ' | ' + (work ? (pay / work).toFixed(2) : '—') + ' | ' + (work ? (board / work).toFixed(2) : '—') + ' | ' + sell + ' |');
  });
});
console.log('\n差事／委託板比值：最高 ' + Math.max(...ratios).toFixed(3) + '、最低 ' + Math.min(...ratios).toFixed(3) + '（規格目標 ≤ 0.8；工時相同，所以每小時比值＝銀兩比值）');
// 每天 2 張、一趟跑完：窯幫典型一天（粗鐵 ×4＋赤銅 ×2，一趟赤石廢礦）
const day2 = { pay: supplyPay('np_miner', 'ore_fe', 4).silver + supplyPay('np_miner', 'ore_cu', 2).silver, board: boardPay('np_miner', 'ore_fe', 4) + boardPay('np_miner', 'ore_cu', 2), h: 6 * 2 + 2 * shortest('huiyao', 'chishi') };
console.log('窯幫一天兩張（粗鐵 ×4＋赤銅 ×2，一趟赤石廢礦）：工時 ' + day2.h + ' 小時、差事 ' + day2.pay + ' 兩（' + (day2.pay / day2.h).toFixed(2) + ' 兩／時）、委託板同量 ' + day2.board + ' 兩（' + (day2.board / day2.h).toFixed(2) + ' 兩／時）');
// 升到核心後：窯頭收購 +20% 加挖礦疲累 −20%，賣礦的每小時收入對沒入會
const raw = (m) => Math.floor(4 * 1.15 * m) * 4 + Math.floor(6 * 1.15 * m) * 2;
console.log('核心（窯頭）賣礦：同一趟的粗鐵 ×4＋赤銅 ×2 賣給石記鐵鋪 ' + raw(1.2) + ' 兩，沒入會 ' + raw(1) + ' 兩（+' + Math.round((raw(1.2) / raw(1) - 1) * 100) + '%）；疲累 −20% 另省下歇息時間（不折算）');
