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

// ================= DEV-HEAL：懸壺社（訂製＋行醫都打開後）的節奏與診金（SPEC-FAC F-1、F-6；SPEC-ROUTE 第 6 節） =================
// 模型（假設）：
//   - 每天只待一個入口（預設回春藥鋪：病患 2 位）；差事照框架的抽法，抽到的單裡只接自己這一階接得了的（min ≤ 階），每天做 1 或 2 張。
//   - 訂製交的都是自己煉的（功績「親手煉 10 份」照份數算）；外勤一張 +2。
//   - 行醫：社徒起，每天把這個入口的病患全看了、身上的藥都對症（「備藥齊全」的上限）；症狀照 D.ROUTE.HEAL 的權重與兩症機率擲，
//     沒有獸潮、季節、天候事件；重症社徒看不出（跳過），藥師才治（+3）。
//   - 升藥師的功績（送藥到傷兵帳＋血苔）假設已做；在會 30 日照算（入會當天記第 1 日）。
require('../js/craft_data.js');
const YAO = window.SHL_CRAFT_DATA.SKILLS.yao, HL = C.HEAL, XH = D.ROUTES.xuanhu;
function orderRep(item) { return XH.perks.some((lv) => lv.some((p) => p.kind === 'recipe' && (p.out || []).includes(item))) ? C.PAY.order.repOwn : C.PAY.order.rep; }
function jobRep(t) { return t.kind === 'supply' ? supplyPay('hy_apoth', t.item, t.n).rep : t.kind === 'order' ? orderRep(t.item) : t.kind === 'field' ? C.PAY.field.rep : 0; }
function healDay(rank, r, entry) {
  let rep = 0; const syms = Object.keys(HL.symW);
  const pick = (not) => { const ids = syms.filter((s) => !not.includes(s)); const t2 = ids.reduce((a, s) => a + HL.symW[s], 0); let u = r() * t2; for (const s of ids) { u -= HL.symW[s]; if (u < 0) return s; } return ids[ids.length - 1]; };
  for (let i = 0; i < HL.slots[entry]; i++) {
    const a = pick([]), two = r() < HL.pTwo; const severe = !two && a === D.ROUTE.SEVERE.of && r() < HL.pSevere;
    if (two) pick([a]);
    if (severe) { if (rank >= HL.severeRank) rep += HL.repSevere; continue; }
    rep += two ? HL.rep * 2 + HL.repBoth : HL.rep;
  }
  return rep;
}
function simXuanhu(perDay, heal, seed, entry, prefer) {
  const r = rng(seed), tpls = XH.jobs.filter((t) => !t.off);
  let rep = 0, brew = 0, rank = 0, d = 0, d1 = null, d2 = null, healRep = 0;
  while (d2 === null && d < 400) {
    d++;
    const offers = draw(tpls, r).filter((t) => (t.min || 0) <= rank);
    // prefer：功績還沒做完時優先接訂製（玩家會挑）；否則從接得了的單裡隨機挑一張
    const ord = offers.filter((t) => t.kind === 'order');
    const todo = perDay >= 2 ? offers : !offers.length ? [] : prefer && rank === 0 && brew < XH.gates[1].feat.count.n && ord.length ? [ord[0]] : [offers[Math.floor(r() * offers.length)]];
    todo.forEach((t) => { rep += jobRep(t); if (t.kind === 'order') brew += t.n; });
    if (heal && rank >= HL.treatRank) { const h = healDay(rank, r, entry); rep += h; healRep += h; }
    if (rank === 0 && rep >= C.REP_GATES[1] && brew >= XH.gates[1].feat.count.n) { rank = 1; d1 = d; }
    else if (rank === 1 && rep >= C.REP_GATES[2] && d - 1 >= C.CORE_DAYS) { rank = 2; d2 = d; }
  }
  return { d1, d2, healRep, rep };
}
console.log('\n## DEV-HEAL 懸壺社：訂製與行醫打開後，入會到社徒、到藥師的天數（' + RUNS + ' 次；功績「親手煉 10 份」照訂製交件算）');
console.log('| 情境 | 升社徒（日）平均／p10／p50／p90 | 升藥師（日）平均／p10／p50／p90 | 升藥師當天的聲望 | 其中行醫 |');
console.log('| --- | --- | --- | --- | --- |');
[['只做差事 1 張／日（隨機挑）', 1, false, 'hy_apoth'], ['只做差事 1 張／日（功績沒做完先挑訂製）', 1, false, 'hy_apoth', true], ['只做差事 2 張／日', 2, false, 'hy_apoth'], ['差事 1 張＋行醫（回春藥鋪 2 位）', 1, true, 'hy_apoth'], ['差事 2 張＋行醫（回春藥鋪 2 位）', 2, true, 'hy_apoth'], ['差事 1 張＋行醫（傷兵帳 3 位）', 1, true, 'px_medic']].forEach(([name, k, heal, e, pref]) => {
  const a = [], b = [], c = [], h = [];
  for (let i = 0; i < RUNS; i++) { const x = simXuanhu(k, heal, 5000 + i, e, pref); a.push(x.d1); b.push(x.d2); c.push(x.rep); h.push(x.healRep); }
  const A = stats(a), B = stats(b), Cc = stats(c), Hh = stats(h);
  console.log('| ' + name + ' | ' + A.mean + '／' + A.p10 + '／' + A.p50 + '／' + A.p90 + ' | ' + B.mean + '／' + B.p10 + '／' + B.p50 + '／' + B.p90 + ' | ' + Cc.mean + ' | ' + Hh.mean + ' |');
});
// 只靠行醫（社徒之後不做差事）：聲望從 12 到 36 要幾天
{
  const out = {};
  ['hy_apoth', 'dy_apoth', 'px_medic'].forEach((e) => { const a = []; for (let i = 0; i < RUNS; i++) { const r = rng(7000 + i); let rep = 12, d = 0; while (rep < 36 && d < 400) { d++; rep += healDay(1, r, e); } a.push(d); } out[e] = stats(a); });
  console.log('\n只靠行醫（社徒起不做差事、每天待一處、病患全治好）：聲望 12 → 36 的天數 平均／p90 —— 回春藥鋪 ' + out.hy_apoth.mean + '／' + out.hy_apoth.p90 + '、藥攤 ' + out.dy_apoth.mean + '／' + out.dy_apoth.p90 + '、傷兵帳 ' + out.px_medic.mean + '／' + out.px_medic.p90 + '（升藥師另要在會 30 日）');
}
// F-6：診金對照直接賣藥、買藥來治對照煉藥來治（回春藥鋪的行情；議價與口才當作 1；不算獸潮漲價）
{
  const T = D.PRICES.huiyao, stock = {}; D.BUILDINGS.hy_apoth.stock.forEach(([k, p]) => (stock[k] = p));
  const RM = { white: 1, blue: 1.6, rare: 2.6 };
  console.log('\n## F-6 診金對照直接賣藥（回春藥鋪；議價 1；收購價＝行情 × 1.15（藥鋪收成藥）× 行會加成）');
  console.log('| 藥 | 品級 | 材料行情（自己採的機會成本） | 店裡買價（社徒九折／藥師八折） | 賣回藥鋪（社徒／藥師） | 診金（收購價基底 ×1.5） | 診金 − 賣價（社徒） | 買來治的盈虧（社徒／藥師） |');
  console.log('| --- | --- | --- | --- | --- | --- | --- | --- |');
  [['r_hp', 'white'], ['r_hp', 'blue'], ['r_ft', 'white'], ['r_anti', 'white'], ['r_zx', 'white'], ['r_zhang', 'white'], ['r_qh', 'white'], ['r_hc', 'blue']].forEach(([rid, g]) => {
    const R0 = YAO.recipes.find((x) => x.id === rid), k = R0.out, base = (T[k] || 0) * RM[g];
    const mats = Object.keys(R0.mats).reduce((a, m) => a + (T[m] || 0) * R0.mats[m], 0);
    const sell1 = Math.floor(base * 1.15 * 1.15), sell2 = Math.floor(base * 1.15 * 1.2), fee = Math.round(base * HL.feeMult);
    const buy = stock[k] && g === 'white' ? [Math.round(stock[k] * 0.9), Math.round(stock[k] * 0.8)] : null;
    console.log('| ' + R0.name + ' | ' + (g === 'blue' ? '良品' : '凡品') + ' | ' + mats + ' | ' + (buy ? buy.join('／') : '—（店裡不賣）') + ' | ' + sell1 + '／' + sell2 + ' | ' + fee + ' | ' + (fee - sell1 >= 0 ? '+' : '') + (fee - sell1) + ' | ' + (buy ? (fee - buy[0]) + '／' + (fee - buy[1]) : '—') + ' |');
  });
  console.log('無名藥：診金＝無名藥收購價基底（引擎估價 × 七成）× 1.5，聲望 ×0.7；跟賣掉的比值與名藥相同（×1.5 對 ×1.15×行會加成）。');
  const gatherH = 2 / 1.5, herbSell = Math.floor(3 * 1.15 * 1.15) * 2;
  console.log('每小時（社徒，金創藥水）：採→煉→行醫 ' + (gatherH + 1 + HL.hours).toFixed(2) + ' 小時得 ' + Math.round(5 * 1.5) + ' 兩＋聲望 1（' + (Math.round(5 * 1.5) / (gatherH + 1 + HL.hours)).toFixed(2) + ' 兩／時）；採→煉→賣 ' + (gatherH + 1).toFixed(2) + ' 小時得 ' + Math.floor(5 * 1.15 * 1.15) + ' 兩（' + (Math.floor(5 * 1.15 * 1.15) / (gatherH + 1)).toFixed(2) + ' 兩／時）；採→直接賣止血草 ' + gatherH.toFixed(2) + ' 小時得 ' + herbSell + ' 兩（' + (herbSell / gatherH).toFixed(2) + ' 兩／時）');
}

// ================= DEV-WILD-c：本地委託每小時對鎮上委託板（docs/specs/handoff/DEV-WILD-c.md 第 3 節） =================
// 模型（假設）：
//   - 主表（同一套算法，跟 R-2 一樣含路程）：兩邊都從分店所屬的鎮（建築所在點位的 price，DEV-NODE「小攤用最近那個鎮的行情」）出發、
//     去野外地點採／獵、再回來（EDGES 最短時數）；委託板＝那一鎮的委託板、同貨同量、同一份行情。
//   - 參考欄（人已經在野外）：本地委託不算路程、委託板照樣算來回——這是「順手」的邊際收益，不是規格的比法，只列出來看。
//   - 採藥 1 小時 1.5 份、挖礦 2 小時 1 份（同 R-2）；追蹤 1 小時遇一隻（入戰時間不另算）；守夜 4 小時（N.wq.guardH）＋一場。
//   - 找：探幽 0 級成功率 0.35（N.wq.find.chk），每次 1 小時、疲累不折算；期望 1/0.35 次。
//   - 本地委託另給的東西（gift）照分店那一鎮的行情折成銀兩算進去；好感不折算。委託板不算玩家技藝的加成（兩邊都一樣）。
//   - 委託板收集單：round(行情 × 數量 × 1.8) + 6；獵殺單：QUEST_GEN.kill 每隻的平均賞金 × 數量（js/game.js genQuests）。
{
  const D = require('./audit_lib').load().SHL_DATA; // 野外分店的建築在 sites_data.js：照 index.html 的順序整套載入（路程照上面同一份 EDGES）
  const W = D.WILD, Q = W.N.wq, CD = window.SHL_CRAFT_DATA;
  const GH = { herb: [1, 1.5], ore: [2, 1] }, kindOf = (loc, k) => { const p = (D.WILDS[loc].points || []).find((x) => x.item === k); return p ? p.kind : CD.SPAWNS.some((s) => s.item === k && s.at.includes(loc)) ? 'herb' : null; };
  const perHead = (e) => { const P = D.QUEST_GEN.kill.pool.filter((x) => x[0] === e); return P.length ? P.reduce((a, x) => a + x[2] / x[1], 0) / P.length : D.ENEMIES[e].hp / 2; };
  console.log('\n## DEV-WILD-c 本地委託每小時對鎮上委託板（同貨同量；兩邊都含從分店所屬的鎮來回的路程）');
  console.log('| 分店 | 委託 | 本地銀兩＋東西 | 委託板銀兩 | 工時（含來回） | 本地每小時 | 委託板每小時 | 本地／委託板 | 參考：人已在野外（本地不算路程） |');
  console.log('| --- | --- | --- | --- | --- | --- | --- | --- | --- |');
  const rows = [], ref = [];
  Object.keys(W.LOCS).forEach((loc) => Object.entries(W.LOCS[loc].shops || {}).forEach(([bid, sh]) => {
    if (!sh.wq || !D.BUILDINGS[bid]) return;
    const town = (D.NODES[D.BUILDINGS[bid].place] || {}).price || 'huiyao', T = shortest(town, loc), q = sh.wq, P = D.PRICES[town], BP = P;
    const gift = q.gift.reduce((a, g) => a + (P[g[0]] || 0) * g[1], 0) / q.gift.length; // 平均一張給的東西值多少
    // lh：本地在野外的工時；bh：委託板的工時（lh 加來回）。主表兩邊都用 bh
    const add = (name, local, lh, board, bh) => { const r = local / board, r2 = (local / lh) / (board / bh); if (board) { rows.push(r); ref.push(r2); }
      console.log('| ' + D.BUILDINGS[bid].name + ' | ' + name + ' | ' + local.toFixed(1) + ' | ' + (board ? board.toFixed(1) : '—') + ' | ' + bh.toFixed(1) + ' | ' + (local / bh).toFixed(2) + ' | ' + (board ? (board / bh).toFixed(2) : '—') + ' | ' + (board ? r.toFixed(2) + (r > 1 ? ' ✗' : '') : '—') + ' | ' + (board ? r2.toFixed(2) : '—') + ' |'); };
    const seen = {};
    if (q.st.includes('collect')) (q.colOnly ? [] : CD.SPAWNS.filter((s) => s.at.includes(loc) && W.LOCS[loc].spawns[s.id]).map((s) => [s.item, s.max * 1.5]).filter((x) => P[x[0]] >= Q.minPrice)).concat(q.col || []).forEach(([k, n]) => {
      const g = GH[kindOf(loc, k)]; if (!g || seen[k]) return; seen[k] = 1;
      const h = (n / g[1]) * g[0], local = Math.round((Math.round(P[k] * n * 1.8) + 6) * Q.pay) + gift, board = Math.round(BP[k] * n * 1.8) + 6;
      add('收' + D.ITEMS[k].name + ' ×' + n, local, h, board, h + 2 * T);
    });
    const tr = {}; (D.WILDS[loc].points || []).forEach((p) => { if (p.kind === 'track' && p.enemy) tr[p.enemy] = (tr[p.enemy] || 0) + p.max; });
    if (q.st.includes('hunt')) Object.keys(tr).forEach((e) => { const n = tr[e] * 1.5; add('獵' + D.ENEMIES[e].name + ' ×' + n, perHead(e) * n * Q.pay + gift, n, perHead(e) * n, n + 2 * T); });
    if (q.st.includes('guard')) { const v = Object.keys(tr).reduce((a, e) => a + perHead(e), 0); add('守一夜', Math.round(v * Q.pay) + gift, Q.guardH, v, Object.keys(tr).length + 2 * T); }
    if (q.st.includes('find')) add('找（探幽 0）', Q.find.pay + gift, 1 / Q.find.chk[1], 0, 1 / Q.find.chk[1] + 2 * T);
  }));
  const mx = (a) => Math.max(...a).toFixed(2), mn = (a) => Math.min(...a).toFixed(2);
  console.log('\n本地／委託板（每小時，含路程）：最高 ' + mx(rows) + '、最低 ' + mn(rows) + '；超過 1 的 ' + rows.filter((r) => r > 1).length + ' 筆（目標 0 筆）。守一夜的委託板對照＝同樣幾隻的獵殺單（一隻 1 小時）；找沒有委託板對照，只列每小時。');
  console.log('參考（人已在野外、本地不算路程）：最高 ' + mx(ref) + '、最低 ' + mn(ref) + '（人已經在野外時順手接，每小時會高過專程跑委託板；列出來給審查看）。');
}
