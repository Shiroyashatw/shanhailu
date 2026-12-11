#!/usr/bin/env node
/* V4：路徑時間。輸入 input/huiyao-44x36-layout.json（assets/stage1-ta-2026-12-02 @ 40b2f39 原檔複製）。
 * 可走＝occupancy 的 '.'、's'；高度不同的相鄰兩格要有一格是石階 's'（move_rule）；A* 8 方向，直 1、斜 √2（另印斜 1.414 的結果）。
 * 斜走兩種規則都算：noCut＝兩側直鄰都可走才准斜（不切角）；cut＝只看目的格。
 * 時間：玩家 0.22 現實秒／格；R＝8（5 遊戲分＝8 現實秒 → 1 遊戲分＝1.6 現實秒）。 */
'use strict';
const fs = require('fs'), path = require('path');
const L = JSON.parse(fs.readFileSync(path.join(__dirname, '../input/huiyao-44x36-layout.json'), 'utf8'));
const OCC = L.occupancy, HM = L.heightmap, H = OCC.length, W = OCC[0].length;
const ok = (c, r) => c >= 0 && r >= 0 && c < W && r < H && (OCC[r][c] === '.' || OCC[r][c] === 's');
const step = (c, r, c2, r2) => ok(c2, r2) && (HM[r][c] === HM[r2][c2] || OCC[r][c] === 's' || OCC[r2][c2] === 's');
function astar(s, g, cut, D) {
  const key = (c, r) => r * W + c, dist = new Map([[key(...s), 0]]), open = [[0, ...s]], h = (c, r) => { const dx = Math.abs(c - g[0]), dy = Math.abs(r - g[1]); return Math.max(dx, dy) + (D - 1) * Math.min(dx, dy); };
  const done = new Set(), steps = new Map([[key(...s), [0, 0]]]);
  while (open.length) {
    open.sort((a, b) => a[0] - b[0]); const [, c, r] = open.shift(), k = key(c, r);
    if (done.has(k)) continue; done.add(k);
    if (c === g[0] && r === g[1]) return { len: dist.get(k), straight: steps.get(k)[0], diag: steps.get(k)[1] };
    for (let dc = -1; dc <= 1; dc++) for (let dr = -1; dr <= 1; dr++) {
      if (!dc && !dr) continue; const c2 = c + dc, r2 = r + dr, dg = dc && dr;
      if (!step(c, r, c2, r2)) continue;
      if (dg && !cut && !(step(c, r, c2, r) && step(c, r, c, r2))) continue;
      const nd = dist.get(k) + (dg ? D : 1), k2 = key(c2, r2);
      if (nd < (dist.has(k2) ? dist.get(k2) : Infinity) - 1e-9) { dist.set(k2, nd); const st = steps.get(k); steps.set(k2, dg ? [st[0], st[1] + 1] : [st[0] + 1, st[1]]); open.push([nd + h(c2, r2), c2, r2]); }
    }
  }
  return null;
}
// sanity：可走格數與 self_check 對照；13 個門前格＋牌坊都連通
let walk = 0; for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) if (ok(c, r)) walk++;
const fronts = Object.fromEntries(L.self_check.door_fronts.map((d) => [d.id, d.front]));
const GATES = [[19, 32], [20, 32], [21, 32], [22, 32]];
const route = ['gate', 'hy_smith', 'hy_apoth', 'hy_inn', 'hy_board', 'gate'];
const names = { gate: '牌坊', hy_smith: '鐵鋪', hy_apoth: '藥鋪', hy_inn: '客棧', hy_board: '鎮衙' };
const rows = ['variant,gate_cell,leg,from,to,len_cells,straight,diag'], sum = [];
for (const D of [Math.SQRT2, 1.414]) for (const cut of [false, true]) for (const gc of GATES) {
  let tot = 0;
  for (let i = 0; i + 1 < route.length; i++) {
    const a = route[i] === 'gate' ? gc : fronts[route[i]], b = route[i + 1] === 'gate' ? gc : fronts[route[i + 1]];
    const p = astar(a, b, cut, D); if (!p) throw new Error('不連通 ' + route[i] + '→' + route[i + 1]);
    tot += p.len; rows.push([`D${D === Math.SQRT2 ? 'sqrt2' : '1.414'}-${cut ? 'cut' : 'noCut'}`, gc.join(':'), i + 1, names[route[i]], names[route[i + 1]], p.len.toFixed(3), p.straight, p.diag].join(','));
  }
  const realS = tot * 0.22, gameMin = realS / 1.6;
  sum.push({ D: D === Math.SQRT2 ? 'sqrt2' : '1.414', cut, gate: gc.join(':'), cells: +tot.toFixed(3), realS: +realS.toFixed(2), gameMin: +gameMin.toFixed(2), vsHand: +((gameMin / 15.4 - 1) * 100).toFixed(2), vsHandCells: +((tot / 112 - 1) * 100).toFixed(2) });
}
// 13 門前格＋牌坊兩兩可達（noCut, √2）
const pts = Object.entries(fronts).concat(GATES.map((g, i) => ['gate' + i, g])); let unreach = 0;
for (const [, p] of pts) if (!astar(GATES[1], p, false, Math.SQRT2)) unreach++;
fs.writeFileSync(path.join(__dirname, '../csv/V4-legs.csv'), rows.join('\n') + '\n');
fs.writeFileSync(path.join(__dirname, '../csv/V4-summary.csv'), ['D,cornerCut,gate_cell,cells,real_s,game_min,diff_vs_15.4min_%,diff_vs_112cells_%'].concat(sum.map((s) => [s.D, s.cut, s.gate, s.cells, s.realS, s.gameMin, s.vsHand, s.vsHandCells].join(','))).join('\n') + '\n');
console.log('walkable', walk, 'self_check', L.self_check.walkable, '| unreachable points from gate', unreach, '/', pts.length);
console.table(sum);
// 參考（不是標準）：只走 4 方向（斜成本 2＝兩步直走）與曼哈頓距離，看手算 112 格可能怎麼來
const ref = ['gate_cell,fourDir_cells,manhattan_cells'];
for (const gc of GATES) { const pp = route.map((x) => (x === 'gate' ? gc : fronts[x])); let f = 0, m = 0; for (let i = 0; i + 1 < pp.length; i++) { f += astar(pp[i], pp[i + 1], false, 2).len; m += Math.abs(pp[i][0] - pp[i + 1][0]) + Math.abs(pp[i][1] - pp[i + 1][1]); } ref.push([gc.join(':'), f, m].join(',')); }
fs.writeFileSync(path.join(__dirname, '../csv/V4-ref-4dir.csv'), ref.join('\n') + '\n'); console.log(ref.join('\n'));
