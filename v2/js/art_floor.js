'use strict';
/* V2-PA 室內地上的東西（只是畫，不擋路）：夯土的變體、門口與櫃台前踩舊的淺色帶、門檻、客棧與天星的草蓆／地毯、爐與窯周圍的煤灰。
 * render.js renderGround 在 groundPass、M.ground 之後叫 floorPass 一次（只畫第一層，第二層是複製的）。 */
const LOWOBJ = new Set([O.CHAIR, O.TABLE, O.BENCH]);   // 這些擺在地毯上沒關係
const RUGS = { hy_inn: 'mat', dy_inn: 'mat', zx_inn: 'mat', hy_market: 'rug', dy_market: 'rug', zx_market: 'rug' };
function floorPass(g) {
  if (typeof yjFloor === 'function') return yjFloor(g);   // art_house2.js
  const W = (k) => isWallObj(OB[k]), floorAt = (x, y) => inb(x, y) && !W(K(x, y)) && GR[K(x, y)] !== G.WATER;
  // 夯土：素的、小石子、壓實的深色塊、裂縫、草屑
  for (let ty = 0; ty < MH; ty++) for (let tx = 0; tx < MW; tx++) {
    const k = K(tx, ty); if (GR[k] !== G.TAMP || ZN[k] < 0 || W(k)) continue;
    const px = tx * 16, py = ty * 16, H = (i) => h2(tx, ty, 700 + i), x = px + 2 + (H(1) * 9 | 0), y = py + 2 + (H(2) * 9 | 0);
    switch (H(0) * 5 | 0) {
      case 1: for (let i = 0; i < 3; i++) { const a = px + 1 + (H(3 + i) * 13 | 0), b = py + 1 + (H(6 + i) * 13 | 0); R(g, '#5a4e40', a, b + 1, 2, 1); R(g, '#a89880', a, b, 2, 1); } break;
      case 2: R(g, 'rgba(50,40,44,.13)', x, y + 1, 6, 3); R(g, 'rgba(50,40,44,.13)', x + 1, y, 4, 5); break;
      case 3: { let a = x, b = py + 3; for (let i = 0; i < 4; i++) { R(g, '#594c40', a, b, 1, 2); R(g, '#958470', a + 1, b, 1, 1); a += H(10 + i) < .5 ? 1 : -1; b += 2; } break; }
      case 4: for (let i = 0; i < 3; i++) R(g, i ? '#b49a5c' : '#8a7444', px + 1 + (H(14 + i) * 12 | 0), py + 1 + (H(17 + i) * 13 | 0), 2 + (i & 1), 1); break;
    }
  }
  // 踩舊的淺色帶：dir 是走的方向（0 上下、1 左右），a 是濃淡
  const wear = (x, y, dir, a) => {   // 一團稀疏的淺色點：中間密、邊上疏，順著走的方向拉長
    const px = x * 16, py = y * 16;
    g.fillStyle = `rgba(255,232,190,${a})`;
    for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
      const u = (dir ? j : i) - 7.5, d = Math.abs(u) / 6 + (vnoise((px + i) / 4, (py + j) / 4, 721) - .5) * .5;
      if (d < 1 && h2(px + i, py + j, 722) < (1 - d) * 1.1) g.fillRect(px + i, py + j, 1, 1);
    }
  };
  for (const ks in DOORS) {
    const k = +ks, x = k % MW, y = (k / MW) | 0;
    for (const [dx, dy] of DIRS) {
      if (!floorAt(x + dx, y + dy)) continue;
      const inn = ZN[K(x + dx, y + dy)] >= 0, px = (x + dx) * 16, py = (y + dy) * 16, dir = dx ? 1 : 0;
      wear(x + dx, y + dy, dir, inn ? .11 : .07); if (inn && floorAt(x + 2 * dx, y + 2 * dy)) wear(x + 2 * dx, y + 2 * dy, dir, .05);
      // 門檻：裡面一條木檻，外面一塊石階
      const [c0, c1, c2] = inn ? ['#5e3e30', '#8a5a3a', '#b07a4e'] : ['#55505e', '#8d8996', '#b9b5c0'], t = inn ? 2 : 3;
      if (dy) { const yy = dy > 0 ? py : py + 16 - t; R(g, c0, px + 1, yy, 14, t); R(g, c1, px + 2, yy, 12, t - 1); R(g, c2, px + 2, yy + (dy > 0 ? 0 : 0), 12, 1); if (dy > 0) R(g, 'rgba(24,18,40,.2)', px + 1, yy + t, 14, 1); }
      else { const xx = dx > 0 ? px : px + 16 - t; R(g, c0, xx, py + 1, t, 14); R(g, c1, xx, py + 2, t - 1, 12); R(g, c2, xx, py + 2, 1, 12); }
    }
  }
  // 櫃台前（南邊一格）的淺色帶
  for (let k = 0; k < MW * MH; k++) if (OB[k] === O.COUNTER) { const x = k % MW, y = ((k / MW) | 0) + 1; if (floorAt(x, y) && !OB[K(x, y)]) { const px = x * 16, py = y * 16; R(g, 'rgba(255,236,196,.07)', px, py, 16, 9); R(g, 'rgba(255,236,196,.06)', px, py + 1, 16, 5); } }
  // 客棧的草蓆、天星的地毯：鋪在大門進來第二格起，三格寬、三格深（放不下就兩格深，再不行就不鋪）
  BLD.forEach((b, bi) => {
    const kind = RUGS[b.id]; if (!kind) return;
    const d = b.doors.find((q) => !q[2].inner); if (!d) return;
    const [dx, dy] = d, up = ZN[K(dx, dy - 1)] === bi ? -1 : 1, ok = (x, y) => floorAt(x, y) && ZN[K(x, y)] === bi && GR[K(x, y)] === b.floor && !(OB[K(x, y)] && ODEF[OB[K(x, y)]].b && !LOWOBJ.has(OB[K(x, y)]));
    for (const n of [3, 2]) {
      const ys = [...Array(n)].map((_, i) => dy + up * (2 + i)), y0 = Math.min(...ys);
      if (!ys.every((y) => [-1, 0, 1].every((o) => ok(dx + o, y)))) continue;
      rug(g, (dx - 1) * 16 + 2, y0 * 16 + 3, 44, n * 16 - 6, kind); return;
    }
  });
  // 爐、窯周圍兩格內的煤灰：越近越密
  const soot = (cx, cy, r) => {
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const x = (cx >> 4) + i, y = (cy >> 4) + j, d = Math.max(Math.abs(i), Math.abs(j)); if (d && inb(x, y) && !W(K(x, y))) R(g, `rgba(34,28,34,${d === 1 ? .1 : .04})`, x * 16, y * 16, 16, 16); }   // 底下一層淡灰
    for (let py = Math.max(0, cy - r) | 0; py < Math.min(MH * 16, cy + r); py++) for (let px = Math.max(0, cx - r) | 0; px < Math.min(MW * 16, cx + r); px++) {
      const k = K(px >> 4, py >> 4); if (W(k)) continue;
      const d = Math.hypot(px - cx, py - cy) / r + (vnoise(px / 5, py / 5, 740) - .5) * .5; if (d >= 1) continue;
      const q = h2(px, py, 741), f = (1 - d) * (1 - d);
      if (q < f * .5) R(g, q < f * .12 ? 'rgba(26,20,26,.55)' : 'rgba(40,32,38,.28)', px, py, 1, 1);
    }
  };
  for (let k = 0; k < MW * MH; k++) {
    if (OB[k] === O.FURNACE) soot((k % MW) * 16 + 8, ((k / MW) | 0) * 16 + 10, 36);
    else if (O.KILN && OB[k] === O.KILN) soot((k % MW) * 16 + 16, ((k / MW) | 0) * 16 + 12, 40);
  }
}
// 草蓆（淡黃、斜紋編織、深色包邊）與地毯（暗紅、金邊、中間菱形花）
function rug(g, x, y, w, h, kind) {
  R(g, 'rgba(24,18,40,.25)', x + 1, y + 1, w, h);   // 地毯下的影子
  if (kind === 'mat') {
    R(g, '#6e5230', x, y, w, h); R(g, '#c9ad6a', x + 1, y + 1, w - 2, h - 2);
    for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) if (((i >> 1) + (j >> 1)) % 2 === 0) R(g, (i + j) % 4 ? '#b69858' : '#a3854a', x + i, y + j, 1, 1);
    R(g, '#ddc48a', x + 1, y + 1, w - 2, 1); R(g, '#8a6a3c', x + 1, y + h - 2, w - 2, 1);
    R(g, '#8a6a3c', x + 3, y + 3, w - 6, 1); R(g, '#8a6a3c', x + 3, y + h - 4, w - 6, 1);
  } else {
    R(g, OUT, x, y, w, h); R(g, '#c9a04a', x + 1, y + 1, w - 2, h - 2); R(g, '#7a2a2e', x + 2, y + 2, w - 4, h - 4); R(g, '#9a3a3a', x + 3, y + 3, w - 6, h - 6);
    for (let i = 4; i < w - 4; i += 3) { R(g, '#e0c070', x + i, y + 1, 1, 1); R(g, '#e0c070', x + i, y + h - 2, 1, 1); }
    const cx = x + (w >> 1), cy = y + (h >> 1), r = Math.min(w, h) / 2 - 5;
    for (let j = -r; j <= r; j++) { const ww = r - Math.abs(j); R(g, '#c9a04a', cx - ww, cy + j, ww * 2 + 1, 1); if (ww > 1) R(g, '#7a2a2e', cx - ww + 2, cy + j, ww * 2 - 3, 1); }
    R(g, '#e0c070', cx, cy, 1, 1);
    R(g, '#b04a44', x + 3, y + 3, w - 6, 1);
  }
}
