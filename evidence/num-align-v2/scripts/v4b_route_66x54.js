#!/usr/bin/env node
/* V4（v2b）：66×54 路線「牌坊→鐵鋪→藥鋪→客棧→鎮衙→牌坊」，8 方向 A*（斜 1.414），R＝8。
 * 依據：數值設計師 2026-12-02 20:42 決策。通過：≤30 遊戲分；格數在參考 146 的 ±10%（131.4–160.6）內＝與參考一致。
 * 另量西→東直線街道（決策：54 格不變，也要量）。v1 的 v4_route.js（44×36）保留不動。 */
'use strict';
const fs = require('fs'), path = require('path');
const G = require('./lib_grid66.js');
const REF = 146, LIM = 30, R = 8, csv = (f, rows) => fs.writeFileSync(path.join(__dirname, '../csv/' + f), rows.join('\n') + '\n');
// sanity
let walk = 0; for (let r = 0; r < G.H; r++) for (let c = 0; c < G.W; c++) if (G.ok(c, r)) walk++;
const gs = G.L.self_check.gate_start; let unreach = 0;
for (let r = 0; r < G.H; r++) for (let c = 0; c < G.W; c++) if (G.ok(c, r) && !G.astar(gs, [c, r], true, 1.414)) unreach++;
console.log('map', G.W + '×' + G.H, 'walkable', walk, 'self_check', G.L.self_check.walkable, '| unreachable from gate_start', JSON.stringify(gs), unreach);
console.log('paifang walkable cells', JSON.stringify(G.GATES), '| door fronts smith/apoth/inn/board', ['hy_smith', 'hy_apoth', 'hy_inn', 'hy_board'].map((k) => G.fronts[k].join(',')).join(' '));
const sum = ['D,cornerCut,gate_cell,cells,straight,diag,real_s,game_min_R8,le_30,diff_vs_146_%,within_146_pm10'], legs = ['variant,gate_cell,leg,from,to,from_cell,to_cell,len_cells,straight,diag'], S = [];
const gateSet = G.GATES.concat([gs]);
for (const [Dn, D] of [['1.414', 1.414], ['sqrt2', Math.SQRT2]]) for (const cut of [false, true]) for (const gc of gateSet) {
  const r = G.route(gc, cut, D), st = r.legs.reduce((a, l) => a + l.straight, 0), dg = r.legs.reduce((a, l) => a + l.diag, 0);
  const gm = r.tot * G.gameMinPerCell(R), diff = (r.tot / REF - 1) * 100, gl = gc.join(':') + (gc === gs ? '(gate_start)' : '');
  S.push({ D: Dn, cut, gate: gl, cells: +r.tot.toFixed(3), straight: st, diag: dg, gameMin: +gm.toFixed(2), le30: gm <= LIM, diffPct: +diff.toFixed(2), within: Math.abs(diff) <= 10 });
  sum.push([Dn, cut, gl, r.tot.toFixed(3), st, dg, (r.tot * G.SEC_PER_CELL).toFixed(2), gm.toFixed(2), gm <= LIM, diff.toFixed(2), Math.abs(diff) <= 10].join(','));
  r.legs.forEach((l, i) => legs.push([`D${Dn}-${cut ? 'cut' : 'noCut'}`, gl, i + 1, l.from, l.to, l.a.join(':'), l.b.join(':'), l.len.toFixed(3), l.straight, l.diag].join(',')));
}
csv('V4b-summary.csv', sum); csv('V4b-legs.csv', legs); console.table(S);
// 參考：4 方向 A*、曼哈頓（看 146／168 是怎麼來的；不是標準）
const ref = ['gate_cell,octile_noCut_1.414,fourDir_cells,manhattan_cells'];
for (const gc of gateSet) { const pp = G.ROUTE.map((x) => (x === 'gate' ? gc : G.fronts[x])); let m = 0; for (let i = 0; i + 1 < pp.length; i++) m += Math.abs(pp[i][0] - pp[i + 1][0]) + Math.abs(pp[i][1] - pp[i + 1][1]); ref.push([gc.join(':'), G.route(gc, false, 1.414).tot.toFixed(3), G.route(gc, false, 2).tot, m].join(',')); }
csv('V4b-ref-4dir.csv', ref); console.log(ref.join('\n'));
// 西→東直線街道：主街 main 與 R1，每一列從最西可走格到最東可走格
const ew = ['street,row,west_cell,east_cell,straight_cells(|Δc|),astar_1.414_noCut,real_s,game_min_R8,vs_54_cells'];
for (const nm of ['main', 'R1']) { const s = G.L.streets[nm]; for (let r = s.r0; r < s.r0 + s.d; r++) {
  let c0 = s.c0; while (!G.ok(c0, r)) c0++; let c1 = s.c0 + s.w - 1; while (!G.ok(c1, r)) c1--;
  let line = true; for (let c = c0; c <= c1; c++) if (!G.ok(c, r)) line = false;
  const p = G.astar([c0, r], [c1, r], false, 1.414), n = c1 - c0;
  ew.push([nm, r, c0 + ':' + r, c1 + ':' + r, n + (line ? '' : '(not_continuous)'), p.len.toFixed(3), (p.len * G.SEC_PER_CELL).toFixed(2), (p.len * G.gameMinPerCell(R)).toFixed(2), n - 54].join(','));
} }
csv('V4b-west-east.csv', ew); console.log(ew.join('\n'));
