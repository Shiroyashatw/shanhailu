/* v2b 共用：讀 tanyao-66x54-layout.json（9461d56 原檔複製），8 方向 A*。
 * 可走＝occupancy '.'、's'；高度不同的相鄰兩格要有一格是石階 's'（move_rule）。
 * D＝斜走成本（1.414 照規格；另算 √2）；cut＝false 時不准切角（兩側直鄰都要可走）。D＝2 等於只走 4 方向。 */
'use strict';
const fs = require('fs'), path = require('path');
const L = JSON.parse(fs.readFileSync(path.join(__dirname, '../input/tanyao-66x54-layout.json'), 'utf8'));
const OCC = L.occupancy, HM = L.heightmap, H = OCC.length, W = OCC[0].length;
const ok = (c, r) => c >= 0 && r >= 0 && c < W && r < H && (OCC[r][c] === '.' || OCC[r][c] === 's');
const step = (c, r, c2, r2) => ok(c2, r2) && (HM[r][c] === HM[r2][c2] || OCC[r][c] === 's' || OCC[r2][c2] === 's');
function astar(s, g, cut, D) {
  const key = (c, r) => r * W + c, dist = new Map([[key(...s), 0]]), steps = new Map([[key(...s), [0, 0]]]), done = new Set();
  const h = (c, r) => { const dx = Math.abs(c - g[0]), dy = Math.abs(r - g[1]); return D >= 2 ? dx + dy : Math.max(dx, dy) + (D - 1) * Math.min(dx, dy); };
  const open = [[h(...s), ...s]];
  while (open.length) {
    open.sort((a, b) => a[0] - b[0]); const [, c, r] = open.shift(), k = key(c, r);
    if (done.has(k)) continue; done.add(k);
    if (c === g[0] && r === g[1]) return { len: dist.get(k), straight: steps.get(k)[0], diag: steps.get(k)[1] };
    for (let dc = -1; dc <= 1; dc++) for (let dr = -1; dr <= 1; dr++) {
      if (!dc && !dr) continue; const c2 = c + dc, r2 = r + dr, dg = dc && dr;
      if (dg && D >= 2) continue;
      if (!step(c, r, c2, r2)) continue;
      if (dg && !cut && !(step(c, r, c2, r) && step(c, r, c, r2))) continue;
      const nd = dist.get(k) + (dg ? D : 1), k2 = key(c2, r2);
      if (nd < (dist.has(k2) ? dist.get(k2) : Infinity) - 1e-9) { dist.set(k2, nd); const st = steps.get(k); steps.set(k2, dg ? [st[0], st[1] + 1] : [st[0] + 1, st[1]]); open.push([nd + h(c2, r2), c2, r2]); }
    }
  }
  return null;
}
const fronts = Object.fromEntries(L.self_check.door_fronts.map((d) => [d.id, d.front]));
const pf = L.props.find((p) => p.id === 'paifang').footprint;
const GATES = []; for (let r = pf.r0; r < pf.r0 + pf.d; r++) for (let c = pf.c0; c < pf.c0 + pf.w; c++) if (ok(c, r)) GATES.push([c, r]);
const ROUTE = ['gate', 'hy_smith', 'hy_apoth', 'hy_inn', 'hy_board', 'gate'];
const NAMES = { gate: '牌坊', hy_smith: '鐵鋪', hy_apoth: '藥鋪', hy_inn: '客棧', hy_board: '鎮衙' };
function route(gc, cut, D) {
  const legs = []; let tot = 0;
  for (let i = 0; i + 1 < ROUTE.length; i++) {
    const a = ROUTE[i] === 'gate' ? gc : fronts[ROUTE[i]], b = ROUTE[i + 1] === 'gate' ? gc : fronts[ROUTE[i + 1]];
    const p = astar(a, b, cut, D); if (!p) throw new Error('不連通 ' + ROUTE[i] + '→' + ROUTE[i + 1]);
    tot += p.len; legs.push({ from: NAMES[ROUTE[i]], to: NAMES[ROUTE[i + 1]], a, b, ...p });
  }
  return { tot, legs };
}
const SEC_PER_CELL = 0.22; // 玩家 0.22 現實秒／格
const gameMinPerCell = (R) => SEC_PER_CELL * (5 / R); // 5 遊戲分＝R 現實秒
module.exports = { L, OCC, HM, W, H, ok, step, astar, fronts, GATES, ROUTE, NAMES, route, SEC_PER_CELL, gameMinPerCell };
