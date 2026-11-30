#!/usr/bin/env node
/* 《山海錄》DEV-NPC-B3 玩家當首領的驗算（SPEC-NPC-B 第 14 節待驗算 5、6）
 * 用法：node tools/sim_lead.js [次數=500]
 * 不開瀏覽器：照 tools/sim_npc.js 的順序載入遊戲邏輯（另加 js/npcb3.js），開新局後直接呼叫 js/npcb2.js 的 decide（遊戲裡揭曉用的同一個函式）。
 * 6：7.3 的三種玩家（剛達門檻 27、一般準備 46、充分準備 65；百夫長，對現任 50 ± 10、挑戰者 44 ± 10），各 N 次（不同日子＝不同的世界擲骰）；
 *    窯首「一般準備」另加拉票、送禮（＋8）；上任後被考績拉下來的比例（支持度 60、30）。換人不寫回世界（take／lose／leave 換成只記結果）。
 * 5：石記鐵鋪四種礦在照常／抬價／壓價時的實際收購價（含取整），首領位的被動收入（每日）。 */
'use strict';
const path = require('path');
const JS = path.join(__dirname, '../js');
const FILES = ['data.js', 'law_data.js', 'route_data.js', 'mil_data.js', 'world_data.js', 'world.js', 'lore.js', 'time.js', 'craft_data.js', 'craft_cook.js', 'craft_forge.js', 'craft.js', 'sick_data.js', 'sites_data.js', 'sites.js', 'season_data.js', 'season.js', 'npc_names.js', 'npc_data.js', 'npcb_data.js', 'child_data.js', 'atb.js', 'game.js', 'law.js', 'sick.js', 'route.js', 'npc.js', 'npcb.js', 'child.js', 'npcb2.js', 'npcb3.js'];
const NR = +(process.argv[2] || 500);
global.window = {}; global.location = { search: '' };
FILES.forEach((f) => require(path.join(JS, f)));
const W = global.window, G = W.SHL, D = W.SHL_DATA, K = G._k, N = W.SHL_NPC, B2 = W.SHL_NPCB2, B3 = W.SHL_NPCB3, T = N._t;
const e0 = console.error; console.error = () => {}; G.init({ seed: 1, fresh: true, origin: 'drifter' }); console.error = e0;
const pc = (x) => Math.round(x * 1000) / 10 + '%';

// 換人不寫回世界：只記誰贏
let got = null;
const P3 = B2.p3, real = { score: P3.score, holdScore: P3.holdScore, take: P3.take, lose: P3.lose, leave: T.leave, fill: T.fill, pool: T.poolPick };
P3.canLead = () => ({ ok: true, lack: [] }); P3.take = () => { got = 'me'; }; P3.lose = () => { got = 'lost'; }; T.leave = () => { got = got || 'npc'; }; T.fill = () => {}; T.poolPick = () => null;
function rate(id, E, base, bonus, n) {
  let win = 0; P3.score = () => base;
  for (let i = 0; i < n; i++) { got = null; B2.decide(id, E, { cand: [0, bonus, id] }, 2000 + i * 7); if (got === 'me') win++; }
  return win / n;
}
function fall(id, E, sup, n) {
  const st = T.np().seats[id], p0 = st.p; st.p = 0; P3.holdScore = () => D.LEAD.SUP.holderBase + sup * D.LEAD.SUP.holderMult;
  let lost = 0; for (let i = 0; i < n; i++) { got = null; B2.decide(id, E, null, 5000 + i * 7); if (got === 'lost') lost++; }
  st.p = p0; return lost / n;
}
const dawn = D.LEAD.EXAM[1], yb = D.LEAD.ELECT[0];
console.log('== 待驗算 6：玩家上位勝率（' + NR + ' 次；目標 剛達門檻 ≤ 5%、一般 25–40%、充分 ≥ 90%）');
[['剛達門檻（功績 2、交情 0、介入 0）', 27, 0], ['一般準備（功績 12、交情 6、介入 3）', 43, 3], ['充分準備（功績 22、交情 12、介入 6）', 59, 6]].forEach(([nm, b, i]) => console.log('  百夫長 ' + nm + '：' + pc(rate('seat_dy_recruit', dawn, b, i, NR))));
console.log('  窯首 一般準備＋拉票、送禮（介入 3＋8）：' + pc(rate('seat_yb_head', yb, 43, 11, NR)) + '（現任的性情修正 ±3 照現任算）');
console.log('== 上任後一次考績被拉下來（目標：支持度 60 起手時一年內 ≤ 20%；百夫長一年一次考績）');
[60, 30].forEach((s) => console.log('  支持度 ' + s + '：' + pc(fall('seat_dy_recruit', dawn, s, NR))));
Object.assign(P3, { score: real.score, holdScore: real.holdScore, take: real.take, lose: real.lose }); Object.assign(T, { leave: real.leave, fill: real.fill, poolPick: real.pool });

// 待驗算 5：礦價與被動收入
console.log('== 待驗算 5：石記鐵鋪礦石收購價（含取整；目標 抬價 ≤ +6%）');
const S = K.S, L = B2.X(true); T.np().seats.seat_yb_head.p = 0; L.pl = { seat: 'seat_yb_head', ore: 'mid', seen: 1, visit: 1, held: [] };
Object.assign(S, { scene: 'town', loc: 'huiyao', townTab: 'hy_smith' });
['ore_fe', 'ore_cu', 'bog_iron', 'ore_xs'].forEach((k) => {
  const at = (o) => { L.pl.ore = o; return G.sellPrice({ k, n: 1 }); }, m = at('mid'), h = at('high'), lo = at('low');
  console.log('  ' + D.ITEMS[k].name + '：照常 ' + m + '、抬價 ' + h + '（' + pc(h / m - 1) + '）、壓價 ' + lo + '（' + pc(lo / m - 1) + '）');
});
const C = D.LEAD;
console.log('== 首領位的被動收入（每日；目標 百夫長 ≤ 6 兩、窯首 ≤ 4 兩）');
console.log('  百夫長俸 ' + C.PAY.seat_dy_recruit / C.EVERY + '（什長 ' + D.MIL.PAY[3] / D.MIL.PAY_EVERY + '，多 ' + (C.PAY.seat_dy_recruit - D.MIL.PAY[3]) / C.EVERY + '）；公費私吞 ' + C.FUND.seat_dy_recruit / C.EVERY + '（每次 ' + pc(C.FUND.skimCatch) + ' 被查、2 次撤職）；撥進軍費 0');
console.log('  窯首規費 低 ' + C.DUES.low / C.EVERY + '、中 ' + C.DUES.mid / C.EVERY + '、高 ' + C.DUES.high / C.EVERY);
