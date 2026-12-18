'use strict';
/* V2-1D 鎮上的動態（畫法）：煙團、火星、旗與晾的東西擺動的小圖、麻雀、貓、冰柱、幌子。
 * 全部只畫，不碰遊戲狀態；動的照 now（真實毫秒）算。邏輯與清單在 amb_town.js。 */

// 一團煙：方塊切掉四角，像素風的圓
function atBlob(g, c, x, y, r) {
  x = Math.round(x - r / 2); y = Math.round(y - r / 2); r = Math.max(1, Math.round(r));
  if (r < 3) { R(g, c, x, y, r, r); return; }
  R(g, c, x + 1, y, r - 2, r); R(g, c, x, y + 1, 1, r - 2); R(g, c, x + r - 1, y + 1, 1, r - 2);
}
// 煙的樣子：n 團、一團走完的毫秒、升多高（像素）、起止大小、顏色、濃度
const AT_SMOKE = {
  cook: [4, 2800, 34, 2, 7, '150,146,152', .36],
  kiln: [6, 3600, 40, 6, 15, '78,74,80', .62],
  forge: [4, 2100, 30, 2, 7, '118,110,108', .42],
  med: [3, 2500, 26, 2, 6, '168,222,206', .34],
  steam: [3, 1700, 15, 1, 5, '236,240,246', .34],
  camp: [3, 2300, 30, 1, 6, '128,124,130', .3],
  vapor: [5, 4400, 30, 4, 14, '236,244,252', .46]
};
// sx, sy：冒煙那一點（畫面像素）；amt 0–1；wx 每升 1 像素往旁邊偏多少；low：下雨壓低；thin：煙細、被風扯長（崑崙、三危）
function atSmokeDraw(g, now, sx, sy, kind, amt, wx, seed, low, thin) {
  const P0 = AT_SMOKE[kind], n = P0[0], rise = P0[2] * (low ? .5 : 1), al = P0[6] * amt * (low ? .6 : 1); let drawn = 0;
  for (let i = 0; i < n; i++) {
    const t = (now / P0[1] + i / n + seed) % 1, h = t * rise;
    const x = sx + h * wx * (thin ? 2.6 : 1) + Math.sin(t * 5 + i + seed * 9) * (thin ? 1 : 2.5) * t + (kind === 'kiln' ? (i % 2 ? 1 : -1) * t * 12 : 0), y = sy - h;   // 窯煙往兩邊翻開
    const a = al * (t < .15 ? t / .15 : 1 - (t - .15) / .85); if (a < .02) continue;
    atBlob(g, `rgba(${P0[5]},${a.toFixed(3)})`, x, y, (P0[3] + (P0[4] - P0[3]) * t) * (thin ? .55 : 1)); drawn++;
  }
  return drawn;
}
// 火星：往上竄的亮點（畫在光影之後，夜裡看得到）
function atSparkDraw(g, now, sx, sy, n, wx, seed) {
  for (let i = 0; i < n; i++) {
    const t = (now / 900 + i * .37 + seed) % 1; if (t > .8) continue;
    const x = Math.round(sx + Math.sin(i * 2.3 + seed * 7) * 3 + t * 10 * wx), y = Math.round(sy - t * 16);
    R(g, t < .4 ? '#ffe9a0' : '#ff9a3a', x, y, 1, 1);
  }
}
// 窯口、爐口的火光：一團暖光，慢慢明暗
function atGlowDraw(g, now, cx, cy, r, a, seed, col) {
  const f = a * (.82 + .18 * Math.sin(now / 430 + seed * 11) * Math.sin(now / 170 + seed * 3)); if (f < .01) return;
  const gr = g.createRadialGradient(cx, cy, 0, cx, cy, r); gr.addColorStop(0, `rgba(${col || '255,140,60'},${f.toFixed(3)})`); gr.addColorStop(1, `rgba(${col || '255,140,60'},0)`);
  g.fillStyle = gr; g.fillRect(cx - r, cy - r, r * 2, r * 2);
}

/* 旗、晾的東西：把物件的小圖照風做三格（第幾格 ph 0–2）。桿子（不透明的高過外框七成的直行）不動；
 * 'v' 旗與幡：桿子以外上半段的直行上下錯一像素；'h' 晾的：桿子以外、最上兩列以下的橫列左右錯一像素。 */
const AT_WAVE = new WeakMap();
function atWaveImg(im, mode, ph) {
  let L = AT_WAVE.get(im); if (!L) AT_WAVE.set(im, L = {});
  const key = mode + ph; if (L[key]) return L[key];
  const w = im.width, h = im.height, [c, g] = mkc(w, h); g.drawImage(im, 0, 0);
  const src = g.getImageData(0, 0, w, h), d = src.data, out = g.createImageData(w, h), o = out.data;
  let x0 = w, y0 = h, x1 = -1, y1 = -1; const col = new Array(w).fill(0);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 40) { col[x]++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) return (L[key] = im);
  const bh = y1 - y0 + 1, pole = col.map(n => n >= bh * .7), lim = y0 + Math.round(bh * (mode === 'v' ? .66 : 1));
  const put = (sx, sy, tx, ty) => { if (tx < 0 || ty < 0 || tx >= w || ty >= h) return; const a = (sy * w + sx) * 4, b = (ty * w + tx) * 4; if (d[a + 3] === 0) return; o[b] = d[a]; o[b + 1] = d[a + 1]; o[b + 2] = d[a + 2]; o[b + 3] = d[a + 3]; };
  const near = (x) => { let m = 99; for (let i = 0; i < w; i++) if (pole[i]) m = Math.min(m, Math.abs(i - x)); return m; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (pole[x]) continue;
    let dx = 0, dy = 0;
    if (mode === 'v') { if (y < lim && near(x) >= 2) dy = Math.round(Math.sin(ph * 2.09 + x * .75)); }
    else if (y >= y0 + 2 && near(x) >= 2) dx = Math.round(Math.sin(ph * 2.09 + y * .6) * .9);
    put(x, y, x + dx, y + dy);
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (pole[x]) put(x, y, x, y);   // 桿子蓋在最上面
  g.clearRect(0, 0, w, h); g.putImageData(out, 0, 0);
  return (L[key] = c);
}
// 船桅頂：小圖最上面那一點（桅尖），找一次記著
const AT_TOP = new WeakMap();
function atTopOf(im) {
  let t = AT_TOP.get(im); if (t) return t;
  const g = im.getContext('2d'), d = g.getImageData(0, 0, im.width, im.height).data;
  t = [im.width >> 1, 0];
  outer: for (let y = 0; y < im.height; y++) for (let x = 0; x < im.width; x++) if (d[(y * im.width + x) * 4 + 3] > 40) { t = [x, y]; break outer; }
  AT_TOP.set(im, t); return t;
}
// 桅頂的小三角旗：順風那邊飄，三格
function atPennantDraw(g, x, y, ph, dir) {
  const s = dir < 0 ? -1 : 1;
  R(g, OUT, x, y - 1, 1, 3);
  for (let i = 0; i < 4; i++) { const yy = y + (i >= 2 ? ((ph + i) % 3 === 0 ? 1 : 0) : 0); R(g, i < 2 ? '#c8402e' : '#e05a3a', x + s * (i + 1), yy, 1, i < 3 ? 2 : 1); }
}
// 麻雀（褐）、鴿子（灰）：站著時 3×2 的身子、1 像素的頭；peck 頭低下去；fly 翅膀上下
function atBirdDraw(g, x, y, kind, peck, fly, fx) {
  const b = kind ? '#8a8a96' : '#7a5a3a', hd = kind ? '#5a6070' : '#4a3626';
  x = Math.round(x); y = Math.round(y);
  if (fly !== undefined) { R(g, b, x - 1, y, 3, 1); R(g, hd, x + (fx < 0 ? -2 : 2), y, 1, 1); R(g, b, x - 2, y - (fly ? 1 : -1), 1, 1); R(g, b, x + 2, y - (fly ? 1 : -1), 1, 1); return; }
  R(g, 'rgba(20,16,30,.22)', x - 1, y + 2, 3, 1);
  R(g, b, x - 1, y, 3, 2); R(g, hd, x + (fx < 0 ? -2 : 2), y + (peck ? 1 : -1), 1, 1); R(g, OUT, x + (fx < 0 ? 2 : -2), y, 1, 1);
}
// 貓趴在牆頭：c 毛色；st 伸懶腰；tl 尾巴翹起
function atCatDraw(g, x, y, c, st, tl) {
  x = Math.round(x); y = Math.round(y);
  if (st) { R(g, c, x - 4, y + 1, 9, 2); R(g, c, x + 4, y - 1, 3, 3); R(g, OUT, x + 4, y - 2, 1, 1); R(g, OUT, x + 6, y - 2, 1, 1); R(g, c, x - 6, y - 1, 2, 1); return; }
  R(g, c, x - 3, y, 7, 3); R(g, c, x + 3, y - 2, 3, 3); R(g, OUT, x + 3, y - 3, 1, 1); R(g, OUT, x + 5, y - 3, 1, 1); R(g, '#1a1620', x + 4, y - 1, 1, 1);
  if (tl) R(g, c, x - 4, y - 2, 1, 3); else R(g, c, x - 5, y + 2, 3, 1);
}
// 幌子：牆上伸出一根短竿，底下掛一條布，下襬跟著風擺；c 布色、m 字色
function atBannerDraw(g, x, y, c, m, sw) {
  R(g, OUT, x, y, 7, 1); R(g, '#6e4a33', x, y, 6, 1);
  R(g, OUT, x + 2, y + 1, 5, 11); R(g, c, x + 3, y + 1, 3, 9 - (sw ? 1 : 0)); R(g, c, x + 3 + sw, y + 9, 3, 2);
  R(g, m, x + 4, y + 3, 1, 1); R(g, m, x + 4, y + 5, 1, 2);
}
