'use strict';
/* V2-DC 的圖：鴉巢的烽燧（寬兩格，右邊那格放 O.WIDE）、繁榮時廣場的臨時小攤、勢力徽記（舊版 f_dawn、f_star、f_crow 轉成 16 格給飄字用）、
 * 鴉巢的烏鴉（白天停在台頂與枯樹上，走近飛起來繞一圈再落下；夜裡只看得到幾對眼睛的反光）。
 * 畫法照 art.js（俯視、左上受光、外框 OUT）。物件編號 222–223（V2-DC 分到 222–226；物件層 OB 是 Uint8Array，要小於 256）。 */
Object.assign(O, { YC_TOWER: 222, TWSTALL: 223 });
ODEF[O.YC_TOWER] = { n: '烽燧', b: true, s: true, l: 0, t: '塌了半邊的烽燧，夯土台上一個冷掉的火盆。' };
ODEF[O.TWSTALL] = { n: '臨時小攤', b: true, s: false, l: 0, t: '市面熱鬧，有人在廣場邊支起布篷擺攤：糖人、草鞋、針線。' };

(function () {
  const EARTH = ['#5e4a36', '#7a6046', '#957554', '#b08e66'];
  // 烽燧：左半邊完整的夯土台（一層層的夯痕），右半邊塌成一坡土塊；斜靠一架斷了的木梯；台頂一個鐵火盆（冷灰）
  defObj(O.YC_TOWER, 32, 44, 1, 1, (g) => {
    R(g, 'rgba(20,16,30,.24)', 1, 41, 30, 3);
    for (let y = 8; y < 42; y++) {   // 台身：上窄下寬
      const l = Math.round(5 - (y - 8) * .12), r = Math.round(19 + (y - 8) * .12);
      for (let x = l; x <= r; x++) { const n = h2(x, y, 222), band = (y - 8) % 5 === 4; R(g, band ? EARTH[0] : x < l + 3 ? EARTH[3] : n > .8 ? EARTH[1] : EARTH[2], x, y, 1, 1); }
      R(g, OUT, l - 1, y, 1, 1); R(g, OUT, r + 1, y, 1, 1);
    }
    R(g, OUT, 4, 7, 17, 1); R(g, EARTH[3], 5, 8, 15, 1);
    for (let i = 0; i < 9; i++) { const x = 20 + ((h2(i, 1, 223) * 10) | 0), y = 16 + i * 3 + ((h2(i, 2, 223) * 3) | 0), w = 3 + ((h2(i, 3, 223) * 3) | 0); R(g, OUT, x - 1, y - 1, w + 2, 4); R(g, EARTH[1 + (i % 3)], x, y, w, 2); R(g, EARTH[0], x, y + 2, w, 1); }   // 塌下來的土塊
    for (let y = 9; y < 40; y += 2) R(g, EARTH[0], 19 + ((y * 7) % 3), y, 1, 1);   // 斷面的裂痕
    // 木梯：左邊斜靠，上半截斷了
    for (let i = 0; i < 22; i++) { const y = 40 - i, x = 2 + Math.round(i * .25); R(g, '#3a2818', x, y, 1, 1); R(g, '#3a2818', x + 4, y, 1, 1); if (i % 4 === 1 && i < 20) R(g, '#7a5434', x + 1, y, 3, 1); }
    R(g, '#7a5434', 8, 18, 2, 1);   // 斷口
    // 火盆：三腳、鐵盆、冷灰
    R(g, OUT, 9, 0, 9, 5); R(g, '#3a3a40', 10, 1, 7, 3); R(g, '#8a8a8e', 11, 1, 5, 1); R(g, '#6a6670', 10, 3, 7, 1);
    R(g, '#2a2a30', 10, 5, 1, 3); R(g, '#2a2a30', 16, 5, 1, 3); R(g, '#2a2a30', 13, 5, 1, 3);
  });
  OBJSPR[O.YC_TOWER].ox = 0;
  // 臨時小攤：一張矮桌、竹竿撐的布篷；兩種顏色
  defObj(O.TWSTALL, 16, 26, 2, 1, (g, v) => {
    const C = v ? ['#3a5a7a', '#5a7a9a', '#e6dfcf'] : ['#8a3a2a', '#b05a3a', '#efe0b8'];
    R(g, 'rgba(20,16,30,.22)', 1, 23, 14, 2);
    R(g, OUT, 1, 3, 1, 21); R(g, OUT, 14, 3, 1, 21);
    R(g, OUT, 0, 1, 16, 7); for (let x = 1; x < 15; x++) R(g, (x >> 1) % 2 ? C[1] : C[2], x, 2, 1, 4); R(g, C[0], 1, 6, 14, 1);
    for (let x = 1; x < 15; x += 2) R(g, C[0], x, 7, 1, 1);   // 篷布的垂邊
    R(g, OUT, 1, 15, 14, 7); R(g, '#8a5c34', 2, 16, 12, 2); R(g, '#6b4424', 2, 18, 12, 3);
    const goods = v ? [['#e8c86a', 3], ['#c9a070', 7], ['#a8c0d8', 11]] : [['#d86a5a', 3], ['#e6c84a', 7], ['#7aa85a', 11]];
    for (const [c, x] of goods) { R(g, OUT, x - 1, 12, 4, 4); R(g, c, x, 13, 2, 2); }
  });
  // 勢力徽記：舊版圖示縮成 16 格，飄字用（render.js drawFloats 照 itemIcon16 找）
  for (const f of ['dawn', 'star', 'crow']) { const raw = SHL_ICONS.raw('f_' + f); if (!raw) continue; const [c, g] = mkc(raw.size, raw.size); PX(g, raw.rows, raw.palette, 0, 0); ICON16.set('fac_' + f, c); }
})();

/* ---------- 烏鴉 ---------- */
// 停的位置（像素，世界座標）：台頂火盆兩邊、兩棵枯樹的枝頭
const YC_PERCH = [[76 * 16 + 9, 46 * 16 - 28], [76 * 16 + 19, 46 * 16 - 28], [76 * 16 + 4, 46 * 16 - 21], [74 * 16 + 3, 48 * 16 - 11], [74 * 16 + 12, 48 * 16 - 8], [79 * 16 + 5, 48 * 16 - 10]];
let YC_FLY = 0, YC_NEAR = false;
function ycCrow(x, y, fly, fr, face) {
  x = Math.round(x); y = Math.round(y);
  if (!fly) { R(vg, '#141018', x, y, 4, 2); R(vg, '#141018', x + (face > 0 ? 3 : -1), y - 1, 2, 2); R(vg, '#6a6058', x + (face > 0 ? 5 : -2), y, 1, 1); R(vg, '#141018', x + (face > 0 ? 0 : 3), y + 2, 1, 1); R(vg, '#2a2430', x + 1, y + 2, 1, 1); return; }
  R(vg, '#141018', x, y, 3, 2);
  if (fr) { R(vg, '#141018', x - 3, y - 2, 3, 1); R(vg, '#141018', x + 3, y - 2, 3, 1); } else { R(vg, '#141018', x - 3, y + 1, 3, 1); R(vg, '#141018', x + 3, y + 1, 3, 1); }
}
{ const F0 = MAPS.wild.fx; MAPS.wild.fx = function (now, x0, y0, x1, y1, na, after) {
  if (F0) F0.apply(this, arguments);
  if (x1 < 72 || x0 > 82 || y1 < 42 || y0 > 50) return;
  const near = Math.abs(P.x - 77) + Math.abs(P.y - 47) <= 5;
  if (near && !YC_NEAR) YC_FLY = now; YC_NEAR = near;
  const night = hour() >= 19 || hour() < 5, t = now - YC_FLY, flying = YC_FLY && t < 4200;
  YC_PERCH.forEach(([px, py], i) => {
    let x = px - camx, y = py - camy;
    if (after) { if (night && !flying && ((now / 900 + i * 1.7) % 6) > .35) { R(vg, '#ffd84a', x + (i % 2 ? 4 : -1), y - 1, 1, 1); R(vg, '#ffe27a', x + (i % 2 ? 3 : 0), y - 1, 1, 1); } return; }
    if (night && !flying) return;   // 夜裡黑鴉看不見，只畫眼睛（光影之後）
    if (flying) {   // 飛起 → 繞台頂一圈 → 落回原處
      const a = t / 4200, up = Math.min(1, t / 500), down = a > .8 ? (a - .8) / .2 : 0, ang = now / 520 + i * 1.05, cx = 77 * 16 - camx, cy = 46 * 16 - 44 - camy;
      const ox = cx + Math.cos(ang) * (22 + i * 3), oy = cy + Math.sin(ang) * (9 + i);
      x = x + (ox - x) * up * (1 - down); y = y + (oy - y) * up * (1 - down);
      ycCrow(x, y, down < 1, ((now / 110) | 0) % 2 ^ (i & 1), 1);
    } else ycCrow(x, y, 0, 0, i % 2 ? -1 : 1);
  });
}; }
