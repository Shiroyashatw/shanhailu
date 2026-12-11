'use strict';
/* 程序化像素美術:地表、物件、角色、物品圖示 */
const TS = 16;
function mkc(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function h2(x, y, s) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul((s | 0) + 7, 982451653);
  h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function R(g, c, x, y, w, h) { g.fillStyle = c; g.fillRect(x, y, w, h); }
function PX(g, rows, pal, ox, oy) {
  for (let y = 0; y < rows.length; y++) { const r = rows[y]; for (let x = 0; x < r.length; x++) { const c = pal[r[x]]; if (c) { g.fillStyle = c; g.fillRect(ox + x, oy + y, 1, 1); } } }
}
function shade(hex, f) {
  if (hex.length === 4) hex = '#' + hex[1] + hex[1] + hex[2] + hex[2] + hex[3] + hex[3];
  const n = parseInt(hex.slice(1), 16), r = Math.min(255, ((n >> 16) & 255) * f) | 0, gg = Math.min(255, ((n >> 8) & 255) * f) | 0, b = Math.min(255, (n & 255) * f) | 0;
  return '#' + ((1 << 24) | (r << 16) | (gg << 8) | b).toString(16).slice(1);
}
const OUT = '#2a2233';

/* ---------- 地表 ---------- */
function vnoise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = h2(xi, yi, s), b = h2(xi + 1, yi, s), c = h2(xi, yi + 1, s), d = h2(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const rgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const GHEX = { [G.GRASS]: ['#457a3f', '#4f8745', '#5f9a50', '#6ba657', '#7fb863'], [G.DGRASS]: ['#36603a', '#3f6f40', '#4d8149', '#588f50', '#6a9f5c'] };
const GPAL = { [G.GRASS]: GHEX[G.GRASS].map(rgb), [G.DGRASS]: GHEX[G.DGRASS].map(rgb) };
const SOILPAL = { [G.PATH]: ['#a98659', '#b9976a', '#c4a374', '#d0b182'].map(rgb), [G.SAND]: ['#c4ae74', '#d2bd84', '#dcc891', '#e8d8a6'].map(rgb) };
const WATERPAL = ['#3a7db6', '#438bc4', '#5aa2d6', '#7ab9e4', '#c9e8f6'].map(rgb), BANKPAL = ['#6b5338', '#4a3a2c', '#2b5c8a'].map(rgb);
/* ---------- 四季 ---------- */
// 0 春 1 夏 2 秋 3 冬。換季時 render.js 呼叫 setSeason 後重畫地表與物件貼圖;夏天就是原本的色盤
let SEASON = 1;
const SEASON_ART = [
  { grass: ['#4c8a43', '#589a4a', '#68ab56', '#78ba61', '#93cc74'], dgrass: ['#3a6a3c', '#447a43', '#528c4c', '#5e9b55', '#75ae66'], path: ['#a98659', '#b9976a', '#c4a374', '#d0b182'], sand: ['#c4ae74', '#d2bd84', '#dcc891', '#e8d8a6'], water: ['#3a7db6', '#438bc4', '#5aa2d6', '#7ab9e4', '#c9e8f6'] },
  { grass: ['#457a3f', '#4f8745', '#5f9a50', '#6ba657', '#7fb863'], dgrass: ['#36603a', '#3f6f40', '#4d8149', '#588f50', '#6a9f5c'], path: ['#a98659', '#b9976a', '#c4a374', '#d0b182'], sand: ['#c4ae74', '#d2bd84', '#dcc891', '#e8d8a6'], water: ['#3a7db6', '#438bc4', '#5aa2d6', '#7ab9e4', '#c9e8f6'] },
  { grass: ['#6e7136', '#7c7f3c', '#8e8d45', '#9e9a4e', '#b8ac62'], dgrass: ['#56582e', '#626634', '#71733c', '#7e7f44', '#958f52'], path: ['#a07e55', '#ae8d63', '#b9996c', '#c6a87a'], sand: ['#c0aa72', '#ccb780', '#d6c28c', '#e2d2a0'], water: ['#356f9f', '#3e7cad', '#5091c2', '#6fa8d2', '#c0dceb'] },
  { grass: ['#a3afbd', '#bdc7d2', '#ccd5de', '#dae1e8', '#eef2f5'], dgrass: ['#95a1b0', '#adb8c5', '#bcc6d1', '#c9d2dc', '#e0e6ec'], path: ['#7b6d60', '#887a6b', '#948675', '#a39482'], sand: ['#b5ad9c', '#c0b8a8', '#cbc4b5', '#d8d2c4'], water: ['#2f5f84', '#386c92', '#4a80a6', '#6595b8', '#b9d2e2'] }
];
const ICEPAL = ['#cbdde8', '#e3edf3', '#a8c2d3'].map(rgb);
function setSeason(s) {
  SEASON = s; const A = SEASON_ART[s];
  GHEX[G.GRASS] = A.grass; GHEX[G.DGRASS] = A.dgrass;
  GPAL[G.GRASS] = A.grass.map(rgb); GPAL[G.DGRASS] = A.dgrass.map(rgb);
  SOILPAL[G.PATH] = A.path.map(rgb); SOILPAL[G.SAND] = A.sand.map(rgb);
  A.water.forEach((c, i) => { WATERPAL[i] = rgb(c); });
}
function grassRGB(px, py, t) {
  const m = vnoise(px / 23, py / 23, 3) * .6 + vnoise(px / 7, py / 7, 4) * .4 + (h2(px, py, 6) - .5) * .09;
  let i = m < .4 ? 1 : m < .6 ? 2 : 3; const r = h2(px, py, 5); if (r < .04) i--; else if (r > .965) i++;
  return GPAL[t][i];
}
function soilRGB(px, py, t) {
  const m = vnoise(px / 13, py / 13, 8) * .65 + vnoise(px / 4, py / 4, 9) * .35; let i = m < .42 ? 1 : m < .63 ? 2 : 3;
  const r = h2(px, py, 10); if (r < .05) i = 0; else if (r > .97) i = 3;
  return SOILPAL[t][i];
}
// 只畫「硬質」地表;草、土、沙、水由 groundPass 逐像素處理
function drawGround(g, t, px, py, tx, ty, nb) {
  if (t >= G.MUD) return;   // 腐骨沼的地整張逐像素畫（art_swamp.js swampGround）
  if (t >= G.KBRICK) return dunGround(g, t, px, py, tx, ty, nb);   // 地城的地（art_dun.js）
  const H = (i) => h2(tx, ty, i);
  switch (t) {
    case G.COBBLE:
      R(g, '#6f6c78', px, py, 16, 16);
      for (let r = 0; r < 4; r++) for (let c = -1; c < 4; c++) {
        const ox = c * 4 + (r % 2) * 2, v = h2(tx * 4 + c, ty * 4 + r, 3), col = ['#a19eaa', '#9794a1', '#aba8b3', '#8f8c99'][(v * 4) | 0];
        const x0 = Math.max(0, ox), x1 = Math.min(16, ox + 3);
        if (x1 > x0) { R(g, col, px + x0, py + r * 4, x1 - x0, 3); if (ox >= 0) R(g, '#bcb9c4', px + ox, py + r * 4, 1, 1); if (ox + 2 < 16 && ox + 2 >= 0) R(g, shade(col, .86), px + ox + 2, py + r * 4 + 2, 1, 1); }
      }
      if (H(70) < .12) { const x = (H(71) * 12) | 0, y = (H(72) * 3 | 0) * 4 + 3; R(g, '#5f9a50', px + x, py + y, 2, 1); R(g, '#4f8745', px + x + 1, py + y - 1, 1, 1); }
      break;
    case G.WOOD: woodFloor(g, px, py, tx, ty); break;
    case G.STONE: stoneFloor(g, px, py, tx, ty); break;
    case G.FIELD:
      R(g, '#7a5536', px, py, 16, 16);
      for (let r = 0; r < 4; r++) { R(g, '#69472c', px, py + r * 4 + 2, 16, 2); R(g, '#8b6341', px, py + r * 4 + 1, 16, 1); if (h2(tx, ty * 4 + r, 4) > .6) R(g, '#9a7350', px + (h2(tx, ty * 4 + r, 5) * 13 | 0), py + r * 4, 2, 1); }
      break;
    case G.BRIDGE:
      R(g, '#a87446', px, py, 16, 16);
      for (let c = 0; c < 4; c++) { R(g, '#84582f', px + c * 4 + 3, py, 1, 16); R(g, '#b98556', px + c * 4, py, 1, 16); }
      if (nb[0] === G.WATER) { R(g, '#6b4424', px, py, 16, 3); R(g, '#8a5c34', px, py, 16, 1); }
      if (nb[2] === G.WATER) { R(g, '#6b4424', px, py + 13, 16, 3); R(g, '#553419', px, py + 15, 16, 1); }
      break;
    case G.CARPET:
      R(g, '#a23b3b', px, py, 16, 16);
      for (let i = 0; i < 4; i++) R(g, '#8c2f32', px + 2 + (i % 2) * 8 + 2, py + 2 + (i >> 1) * 8 + 2, 2, 2);
      if (nb[0] !== G.CARPET) R(g, '#d9b45a', px, py + 1, 16, 1);
      if (nb[2] !== G.CARPET) R(g, '#d9b45a', px, py + 14, 16, 1);
      if (nb[3] !== G.CARPET) R(g, '#d9b45a', px + 1, py, 1, 16);
      if (nb[1] !== G.CARPET) R(g, '#d9b45a', px + 14, py, 1, 16);
      break;
  }
}
// 木地板：一格四條板，每條板在格子裡有一道接縫（3–13），所以板子長短不一；色調跟著那塊板走，縫與釘頭只比板暗一階
const WOODF = ['#8f6240', '#9e6d47', '#b07c4f', '#bd8a5b', '#c99562'], OLDW = ['#7e6048', '#94745a', '#a3836a'];
function woodFloor(g, px, py, tx, ty) {
  const v = h2(tx, ty, 7) * 4 | 0;
  for (let r = 0; r < 4; r++) {
    const row = ty * 4 + r, y = py + r * 4, j = 3 + (h2(tx, row, 5) * 11 | 0);
    for (const [a, b, tk] of [[0, j, tx - 1], [j, 16, tx]]) {
      const q = h2(tk, row, 6), old = q < .005, c = old ? OLDW[1] : q < .3 ? WOODF[1] : q > .82 ? WOODF[3] : WOODF[2];
      R(g, c, px + a, y, b - a, 3); R(g, old ? OLDW[2] : WOODF[Math.min(4, WOODF.indexOf(c) + 1)], px + a, y, b - a, 1);
      const gx = a + 1 + (h2(tk, row, 8 + a) * Math.max(1, b - a - 5) | 0);   // 木紋
      if (b - a > 4) R(g, old ? OLDW[0] : WOODF[Math.max(0, WOODF.indexOf(c) - 1)], px + gx, y + 1 + (h2(tx, row, 9) * 2 | 0), Math.min(4, b - a - 2), 1);
    }
    R(g, WOODF[0], px, y + 3, 16, 1);   // 板縫
    R(g, WOODF[0], px + j, y, 1, 3);   // 接縫
    if (h2(tx, row, 10) < .1) R(g, WOODF[0], px + j + 2, y + 1, 1, 1);   // 釘頭
  }
  const x = px + 2 + (h2(tx, ty, 11) * 10 | 0), y = py + (h2(tx, ty, 12) * 4 | 0) * 4;
  if (v === 1) { R(g, WOODF[1], x, y + 1, 3, 1); R(g, WOODF[0], x + 1, y + 1, 1, 1); }   // 節疤
  else if (v === 2) R(g, WOODF[4], x, y + 1, 4, 1);   // 刮痕
  else if (v === 3 && h2(tx, ty, 13) < .5) R(g, 'rgba(90,56,36,.12)', x - 1, y, 5, 3);   // 舊漬
}
// 石板地：四種切法，板子大小不一；亮邊在左上、縫在右下，偶有裂縫
const STONEF = ['#6a6577', '#85808f', '#a09cab', '#b3afba', '#c7c2c2'];
const SLABS = [[[0, 0, 10, 7], [10, 0, 6, 7], [0, 7, 6, 9], [6, 7, 10, 9]], [[0, 0, 16, 6], [0, 6, 7, 10], [7, 6, 9, 5], [7, 11, 9, 5]],
  [[0, 0, 7, 9], [7, 0, 9, 9], [0, 9, 11, 7], [11, 9, 5, 7]], [[0, 0, 5, 8], [5, 0, 11, 8], [0, 8, 9, 8], [9, 8, 7, 8]]];
function stoneFloor(g, px, py, tx, ty) {
  SLABS[h2(tx, ty, 14) * 4 | 0].forEach(([x, y, w, h], i) => {
    const q = h2(tx, ty, 15 + i), c = q < .3 ? shade(STONEF[2], .95) : q > .78 ? STONEF[3] : STONEF[2];
    R(g, c, px + x, py + y, w, h); R(g, shade(c, 1.07), px + x, py + y, w - 1, 1); R(g, shade(c, 1.04), px + x, py + y + 1, 1, h - 2);
    R(g, STONEF[1], px + x, py + y + h - 1, w, 1); R(g, STONEF[1], px + x + w - 1, py + y, 1, h);
    if (h2(tx, ty, 20 + i) < .5) R(g, shade(c, .92), px + x + 1 + (h2(tx, ty, 24 + i) * (w - 3) | 0), py + y + 1 + (h2(tx, ty, 28 + i) * (h - 3) | 0), 2, 1);
  });
  if (h2(tx, ty, 32) < .14) { let x = px + 3 + (h2(tx, ty, 33) * 8 | 0), y = py + 2; for (let i = 0; i < 5; i++) { R(g, STONEF[1], x, y, 1, 3); x += h2(tx, ty, 34 + i) < .5 ? 1 : -1; y += 2; } }   // 裂縫
}
// 逐像素:草地雜色、土路、沙、水岸與草的不規則邊緣。fr=1 時只重算水(第二格動畫)
function groundPass(g, fr) {
  const W = MW * 16, img = g.getImageData(0, 0, W, MH * 16), d = img.data;
  const isG = (v) => v === G.GRASS || v === G.DGRASS, wet = (v) => v === G.WATER || v === G.BRIDGE;
  const NB = [[0, -1], [1, 0], [0, 1], [-1, 0], [1, -1], [1, 1], [-1, 1], [-1, -1]];
  const dist = (m, i, j) => {
    let v = 99;
    if (m & 1) v = Math.min(v, j + .5); if (m & 2) v = Math.min(v, 15.5 - i); if (m & 4) v = Math.min(v, 15.5 - j); if (m & 8) v = Math.min(v, i + .5);
    if (m & 16) v = Math.min(v, Math.hypot(15.5 - i, j + .5)); if (m & 32) v = Math.min(v, Math.hypot(15.5 - i, 15.5 - j));
    if (m & 64) v = Math.min(v, Math.hypot(i + .5, 15.5 - j)); if (m & 128) v = Math.min(v, Math.hypot(i + .5, j + .5));
    return v;
  };
  for (let ty = 0; ty < MH; ty++) for (let tx = 0; tx < MW; tx++) {
    const k = K(tx, ty), t = GR[k], water = t === G.WATER;
    if (fr && !water) continue;
    const grass = isG(t), soil = t === G.PATH || t === G.SAND;
    const fringe = soil || t === G.COBBLE || t === G.FIELD || (t === G.STONE && ZN[k] < 0);
    let gm = 0, gt = G.GRASS, lm = 0, om = 0;
    for (let i = 0; i < 8; i++) {
      const x = tx + NB[i][0], y = ty + NB[i][1], n = inb(x, y) ? GR[K(x, y)] : t;
      if (isG(n)) { if (!gm) gt = n; gm |= 1 << i; if (n !== t) om |= 1 << i; }
      if (!wet(n)) lm |= 1 << i;
    }
    const bank = water && (lm & 1); if (bank) lm &= ~(1 | 16 | 128);
    if (!grass && !water && !soil && !(fringe && gm)) continue;
    for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
      const px = tx * 16 + i, py = ty * 16 + j, o = (py * W + px) * 4; let c = null, dk = 1;
      if (grass) {
        let tt = t;
        if (t === G.GRASS && om && dist(om, i, j) < 1 + 6 * vnoise(px / 6, py / 6, 93)) tt = G.DGRASS;
        c = grassRGB(px, py, tt);
      } else if (water) {
        const wob = vnoise(px / 3.1, py / 3.1 + fr * 5.3, 77);
        if (bank && j < 4) c = BANKPAL[j < 2 ? 0 : j - 2];
        else if (SEASON === 3 && dist(lm, i, j) < 2.2 + vnoise(px / 3.1, py / 3.1, 78) * 2.6) {   // 冬天岸邊結冰(不隨水面動畫)
          const dm = dist(lm, i, j), th = 2.2 + vnoise(px / 3.1, py / 3.1, 78) * 2.6;
          c = ICEPAL[dm > th - .9 ? 2 : h2(px, py, 79) > .9 ? 1 : 0];
        } else {
          const dm = dist(lm, i, j); let wi = dm < .9 + wob * 1.5 ? 4 : dm < 3 + wob * 2 ? 2 : dm < 7 ? 1 : 0;
          if (wi < 3 && vnoise(px / 9 + fr * .7, py / 2.2, 55) > .8) wi++;
          c = WATERPAL[wi];
        }
      } else {
        if (soil) c = soilRGB(px, py, t);
        if (fringe && gm) {
          const dm = dist(gm, i, j), T = (1.1 + 3.4 * vnoise(px / 4.3, py / 4.3, 91)) * (soil ? 1 : .62);
          if (dm < T) c = grassRGB(px, py, gt); else if (dm < T + 1.1) dk = .84;
        }
      }
      if (c) { d[o] = c[0] * dk; d[o + 1] = c[1] * dk; d[o + 2] = c[2] * dk; d[o + 3] = 255; }
      else if (dk < 1) { d[o] *= dk; d[o + 1] *= dk; d[o + 2] *= dk; }
    }
  }
  g.putImageData(img, 0, 0);
}
// 草叢、小花、碎石等點綴
function groundDeco(g, t, px, py, tx, ty) {
  const H = (i) => h2(tx, ty, 40 + i);
  if (SEASON === 3 && ZN[K(tx, ty)] < 0 && (t === G.COBBLE || t === G.STONE || t === G.FIELD || t === G.BRIDGE)) {   // 冬天室外硬地面的積雪
    for (let q = 0; q < 5; q++) { if (H(60 + q) > .55) continue; const x = px + (H(65 + q) * 13 | 0), y = py + 1 + (H(70 + q) * 13 | 0), w = 2 + (H(75 + q) * 3 | 0); R(g, '#e6edf2', x, y, w, 1); R(g, '#b9c5cf', x, y + 1, w, 1); }
  }
  if (t === G.GRASS || t === G.DGRASS) {
    const c = GHEX[t], n = t === G.DGRASS ? 3 : 2;
    if (SEASON === 3) {   // 冬:雪地上露出幾根枯草
      if (H(0) < .22) { const x = px + 2 + (H(1) * 11 | 0), y = py + 3 + (H(2) * 9 | 0); R(g, '#8c7a5a', x, y, 1, 3); R(g, '#a38e66', x + 1, y - 1, 1, 3); R(g, '#8c7a5a', x + 3, y + 1, 1, 2); R(g, c[0], x, y + 3, 4, 1); }
      return;
    }
    if (SEASON === 2 && H(30) < .16) { const x = px + 1 + (H(31) * 13 | 0), y = py + 1 + (H(32) * 13 | 0); R(g, H(33) > .5 ? '#c9602e' : '#e0a03a', x, y, 2, 1); R(g, '#8a4a24', x + (H(34) > .5 ? 1 : 0), y + 1, 1, 1); }   // 秋:落葉
    for (let q = 0; q < n; q++) {
      if (H(q * 5) > (q ? .22 : .45)) continue;
      const x = px + 1 + (H(q * 5 + 1) * 12 | 0), y = py + 2 + (H(q * 5 + 2) * 10 | 0);
      R(g, c[0], x, y + 1, 1, 2); R(g, c[4], x + 1, y, 1, 3); R(g, c[0], x + 2, y + 1, 1, 2);
    }
    if (H(20) < (SEASON === 0 ? .14 : SEASON === 2 ? .02 : .06)) { const x = px + 2 + (H(21) * 11 | 0), y = py + 2 + (H(22) * 11 | 0); R(g, H(23) > .5 ? '#f4f0e6' : SEASON === 0 && H(23) < .25 ? '#e9a0b8' : '#f2c94d', x, y, 1, 1); R(g, c[0], x, y + 1, 1, 1); }
    if (t === G.DGRASS && H(24) < .07) { const x = px + 2 + (H(25) * 9 | 0), y = py + 3 + (H(26) * 9 | 0); R(g, c[0], x, y, 4, 2); R(g, c[1], x + 1, y - 1, 2, 1); }
  } else if (t === G.PATH || t === G.SAND) {
    if (SEASON === 3 && H(6) < .35) { const x = px + 1 + (H(7) * 12 | 0), y = py + 1 + (H(8) * 13 | 0); R(g, '#d6dee6', x, y, 3, 1); R(g, '#c2ccd6', x + 1, y + 1, 2, 1); }
    if (SEASON === 2 && H(6) < .12) R(g, '#c9602e', px + 2 + (H(7) * 11 | 0), py + 2 + (H(8) * 11 | 0), 2, 1);
    if (H(0) < .3) { const x = px + 2 + (H(1) * 11 | 0), y = py + 2 + (H(2) * 11 | 0); R(g, t === G.PATH ? '#dcc39a' : '#f1e4b8', x, y, 2, 1); R(g, t === G.PATH ? '#96764c' : '#b39c64', x, y + 1, 2, 1); }
    if (H(3) < .1) { const x = px + 3 + (H(4) * 9 | 0), y = py + 3 + (H(5) * 9 | 0); R(g, '#8d8c99', x, y, 2, 2); R(g, '#b4b3be', x, y, 1, 1); }
  }
}

/* ---------- 牆 ---------- */
// kind：tile＝夯土牆上一排瓦壓頂（木屋）；tower＝城牆；沒有＝石塊壓頂（石屋，也給別張圖換色用）
const WALLPAL = {
  [O.WALL_H]: { top: '#6e4a33', top2: '#8a6145', top3: '#553725', face: '#e3d3ae', face2: '#cdbb93', beam: '#6e4a33', kind: 'tile', tile: '#6b5a52' },
  [O.WALL_S]: { top: '#6a6877', top2: '#84828f', top3: '#53515f', face: '#9d9aa8', face2: '#7f7c8b' },
  [O.WALL_T]: { top: '#4f4d5c', top2: '#65636f', top3: '#3d3b49', face: '#777486', face2: '#5c5a69', kind: 'tower' },
  [O.WALL_R]: { top: '#66705f', top2: '#7a8570', face: '#8c8f8a', face2: '#6f726e' }
};
// 一個中間色拉成五階：暗面往冷紫、亮面往暖黃
const RAMPS = new Map();
function ramp(hex) {
  let r = RAMPS.get(hex); if (r) return r;
  const c = rgb(shade(hex, 1)), mix = (f, t, a) => '#' + c.map((v, i) => Math.max(0, Math.min(255, Math.round(v * f * (1 - a) + t[i] * a)))).map((v) => v.toString(16).padStart(2, '0')).join('');
  r = [mix(.56, [40, 32, 66], .3), mix(.78, [58, 48, 88], .14), hex, mix(1.1, [255, 232, 170], .14), mix(1.2, [255, 240, 196], .32)];
  RAMPS.set(hex, r); return r;
}
// 石頭的四階：縫（暗一階）、暗石、底色、亮石；只用相鄰的色，遠看是一整面牆
const STONET = new Map();
function stoneTones(hex) {
  let t = STONET.get(hex); if (!t) STONET.set(hex, t = [ramp(hex)[1], shade(hex, .93), hex, shade(hex, 1.08)]);
  return t;
}
// 一排長短不一的石塊：horiz 時沿 x 排，否則沿 y 排；塊長 mn 到 mn+4，縫在右（下）。亮石不到一成。off 讓縫不落在格子邊上
function course(g, S, x, y, len, th, horiz, s1, s2, off, mn = 3) {
  for (let pos = -off, i = 0; pos < len; i++) {
    const bl = mn + (h2(s1, s2 * 37 + i, 90) * 5 | 0), q = h2(s1, s2 * 37 + i, 91), t = q < .08 ? 3 : q < .5 ? 1 : 2, a = Math.max(0, pos), b = Math.min(len, pos + bl);
    if (b > a) {
      if (horiz) { R(g, S[t], x + a, y, b - a, th); R(g, S[0], x + a, y + th - 1, b - a, 1); if (pos + bl <= len) R(g, S[0], x + b - 1, y, 1, th); }
      else { R(g, S[t], x, y + a, th, b - a); R(g, S[0], x + th - 1, y + a, 1, b - a); if (pos + bl <= len) R(g, S[0], x, y + b - 1, th, 1); }
    }
    pos += bl;
  }
}
const isWallObj = (o) => (o >= O.WALL_H && o <= O.WALL_T) || o === O.DOOR || o === O.WIN_H || o === O.WIN_S;
// 壓頂的一段：horiz＝橫的一條（x,y 起、寬 w、高 8），否則直的一條（寬 16、高 h）
function copeBand(g, p, x, y, w, h, horiz, tx, ty, part = 0) {
  if (p.kind === 'tile') {   // 一片一片疊的陶瓦：沿牆每 4px 一片，片縫只在片的一邊、比瓦暗一階；中脊一條亮線；兩側收木梁
    const T = ramp(p.tile), B = p.top, B3 = p.top3;
    if (horiz) {
      R(g, B, x, y + 1, w, 1); R(g, T[2], x, y + 2, w, 4); R(g, B3, x, y + 6, w, 1);
      for (let i = 3; i < w; i += 4) R(g, T[1], x + i, y + 2, 1, 4);
      R(g, T[3], x, y + 3, w, 1);
    } else {
      R(g, B, x + 1, y, 2, h); R(g, T[2], x + 3, y, 10, h); R(g, B3, x + 13, y, 2, h);
      for (let j = 3; j < h; j += 4) R(g, T[1], x + 3, y + j, 10, 1);
      R(g, T[3], x + 7, y, 1, h);
    }
    return;
  }
  const S = stoneTones(p.top), big = p.kind === 'tower';
  if (horiz) { R(g, S[2], x, y + 1, w, 6); course(g, S, x, y + 1, w, big ? 6 : 5, true, tx * 3 + part, ty, (h2(tx, ty, 92) * 4 | 0), 5); if (!big) R(g, S[0], x, y + 6, w, 1); }
  else { R(g, S[2], x, y, 16, h); course(g, S, x + 2, y, h, 12, false, tx, ty * 5 + 1, (h2(tx, ty, 93) * 5 | 0), 6); R(g, S[3], x + 1, y, 1, h); R(g, S[0], x + 14, y, 1, h); }
}
// 柱頭：轉角、丁字口一根，長牆每四格一根小的；顏色跟牆頂收邊一樣，不搶眼
function postCap(g, p, x, y, w, h) {
  const C = p.kind === 'tile' ? ramp(p.top) : stoneTones(p.top2);
  R(g, C[0], x, y, w, h); R(g, C[2], x + 1, y + 1, w - 2, h - 2); R(g, C[3], x + 1, y + 1, w - 2, 1);
}
// 牆頂：h＝8 是有牆面的牆（壓頂一條），24 是只看得到牆頂的牆（直的一條，下半給下一格蓋掉）
// 靠外一側 1px 深邊、靠室內一側 1px 亮邊
function wallTop(g, p, sx, sy, tx, ty, h) {
  const k = K(tx, ty), W = (q) => isWallObj(OB[q]), inside = (q) => ZN[q] >= 0 && !W(q);
  const L = tx > 0 && W(k - 1), Rt = tx < MW - 1 && W(k + 1), U = ty > 0 && W(k - MW), y0 = sy - 8, hi = ramp(p.top)[3];
  const edge = (q, x, y, w, hh) => R(g, inside(q) ? hi : OUT, x, y, w, hh);
  const D = ty < MH - 1 && W(k + MW), d = (dx, dy) => W(k + dy * MW + dx), mass = (L && U && d(-1, -1)) || (Rt && U && d(1, -1)) || (L && D && d(-1, 1)) || (Rt && D && d(1, 1));   // 厚牆（2×2 以上）不立柱
  if (h <= 8) {
    copeBand(g, p, sx, y0, 16, 8, true, tx, ty);
    if (!U && ty > 0) edge(k - MW, sx, y0, 16, 1);
    if (ty < MH - 1) edge(k + MW, sx, y0 + 7, 16, 1);
    if (!L && tx > 0) edge(k - 1, sx, y0, 1, 8);
    if (!Rt && tx < MW - 1) edge(k + 1, sx + 15, y0, 1, 8);
    if (mass) return;
    if (U) postCap(g, p, sx + 3, y0, 10, 8);
    else if (L && Rt && tx % 4 === 2) postCap(g, p, sx + 6, y0 + 1, 4, 6);
    return;
  }
  copeBand(g, p, sx, y0, 16, h, false, tx, ty);
  if (L) copeBand(g, p, sx, y0, 8, 8, true, tx, ty, 1);
  if (Rt) copeBand(g, p, sx + 8, y0, 8, 8, true, tx, ty, 2);
  if (!L && tx > 0) edge(k - 1, sx, y0 + (U ? 0 : 1), 1, h);
  if (!Rt && tx < MW - 1) edge(k + 1, sx + 15, y0 + (U ? 0 : 1), 1, h);
  if (!U && ty > 0 && !L && !Rt) edge(k - MW, sx, y0, 16, 1);
  if (mass) return;
  if (L || Rt || !U) postCap(g, p, sx + 3, y0, 10, 8);
  else if (ty % 4 === 2) postCap(g, p, sx + 3, y0 + 6, 10, 4);
}
// 在 1x 視圖上直接繪製牆(含上方 8px 牆頂)。win: 0 白天 1 亮燈 2 熄燈的夜晚
function drawWall(g, type, sx, sy, tx, ty, southWall, win) {
  const base = type === O.WIN_H ? O.WALL_H : type === O.WIN_S ? O.WALL_S : type;
  const p = WALLPAL[base];
  if (base === O.WALL_R) {
    const hgt = 4 + (h2(tx, ty, 1) * 5 | 0);
    R(g, p.top, sx, sy - hgt, 16, hgt + 4); R(g, p.top2, sx, sy - hgt, 16, 1);
    R(g, p.face, sx, sy + 4, 16, 12); R(g, p.face2, sx, sy + 9, 16, 1); R(g, p.face2, sx + 5, sy + 4, 1, 5); R(g, p.face2, sx + 11, sy + 10, 1, 6);
    R(g, '#5f8a4e', sx + (h2(tx, ty, 2) * 10 | 0), sy + 5 + (h2(tx, ty, 3) * 6 | 0), 4, 2); R(g, '#4f8745', sx + (h2(tx, ty, 5) * 12 | 0), sy - hgt, 3, 1);
    R(g, OUT, sx, sy + 15, 16, 1);
    return;
  }
  if (southWall) { wallTop(g, p, sx, sy, tx, ty, 24); return; }
  const k = K(tx, ty), L = tx > 0 && isWallObj(OB[k - 1]), Rt = tx < MW - 1 && isWallObj(OB[k + 1]), H = (i) => h2(tx, ty, 60 + i);
  if (p.kind === 'tile') {   // 白灰牆：木柱、腰線、踢腳，偶爾有水痕、裂縫、補過的灰
    const F = ramp(p.face), B = ramp(p.beam);
    R(g, F[2], sx, sy, 16, 16); R(g, F[0], sx, sy, 16, 1); R(g, F[1], sx, sy + 1, 16, 1);
    for (let i = 0; i < 3; i++) R(g, H(i) < .5 ? F[3] : F[1], sx + 2 + (H(3 + i) * 12 | 0), sy + 3 + (H(6 + i) * 4 | 0), 1, 1);
    const v = H(12);
    if (v < .12) { const x = sx + 3 + (H(13) * 9 | 0), n = 4 + (H(14) * 4 | 0); R(g, F[1], x, sy + 2, 2, n); R(g, F[1], x + 1, sy + 2 + n, 1, 2); R(g, F[3], x + 2, sy + 2, 1, n - 1); }
    else if (v < .22) { let x = sx + 4 + (H(15) * 7 | 0), y = sy + 2; for (let i = 0; i < 3; i++) { R(g, F[1], x, y, 1, 2); x += H(16 + i) < .5 ? 1 : -1; y += 2; } }
    else if (v < .3) { const x = sx + 3 + (H(21) * 7 | 0); R(g, F[3], x, sy + 3, 5, 3); R(g, F[1], x, sy + 6, 5, 1); }
    R(g, B[3], sx, sy + 8, 16, 1); R(g, B[1], sx, sy + 9, 16, 1);
    R(g, B[3], sx, sy + 12, 16, 1); R(g, B[2], sx, sy + 13, 16, 2); R(g, B[0], sx, sy + 15, 16, 1);
    if (!L || tx % 3 === 0) { R(g, B[3], sx, sy, 1, 15); R(g, B[1], sx + 1, sy, 1, 15); R(g, B[0], sx + 2, sy + 1, 1, 14); }
    if (!Rt) { R(g, B[3], sx + 13, sy, 1, 15); R(g, B[1], sx + 14, sy, 2, 15); }
  } else {   // 石牆：每一皮高低不同、石塊長短不同
    const F = stoneTones(p.face), hs = [[4, 4, 4, 4], [5, 3, 4, 4], [3, 5, 4, 4], [4, 4, 5, 3]][h2(ty, 0, 94) * 4 | 0];
    R(g, F[2], sx, sy, 16, 16);
    for (let r = 0, y = 0; r < 4; y += hs[r], r++) course(g, F, sx, sy + y, 16, hs[r], true, tx * 4 + r, ty, ((h2(tx, ty * 4 + r, 95) * 6) | 0) + 1, base === O.WALL_T ? 5 : 4);
    R(g, ramp(p.face)[1], sx, sy, 16, 1);
    
  }
  wallTop(g, p, sx, sy, tx, ty, 8);
  if (base === O.WALL_T) { const T = ramp(p.top); for (const x of [0, 8]) { R(g, T[1], sx + x, sy - 9, 4, 4); R(g, T[2], sx + x, sy - 9, 3, 3); R(g, T[3], sx + x, sy - 9, 3, 1); } }   // 垛口
  if (type === O.WIN_H || type === O.WIN_S) {
    R(g, OUT, sx + 3, sy + 2, 10, 10);
    if (win === 1) { R(g, '#f0c86a', sx + 4, sy + 3, 8, 8); R(g, '#ffe7a3', sx + 4, sy + 3, 8, 2); }
    else if (win === 2) { R(g, '#27324a', sx + 4, sy + 3, 8, 8); R(g, '#3b4a68', sx + 5, sy + 4, 2, 2); }
    else { R(g, '#7fb0c8', sx + 4, sy + 3, 8, 8); R(g, '#bfe0ee', sx + 4, sy + 3, 3, 3); R(g, '#a3cbdd', sx + 9, sy + 8, 2, 2); }
    R(g, '#6e4a33', sx + 7, sy + 3, 2, 8); R(g, '#6e4a33', sx + 4, sy + 6, 8, 1);
    if (type === O.WIN_H) { R(g, '#7d5231', sx + 3, sy + 12, 10, 2); R(g, '#4f8745', sx + 3, sy + 11, 10, 1); for (let i = 0; i < 3; i++) R(g, ['#e2574c', '#f2c94d', '#e9a0b8'][(tx + i) % 3], sx + 4 + i * 3, sy + 10, 2, 2); }
    else R(g, '#b9b8c3', sx + 2, sy + 12, 12, 1);
  }
  R(g, 'rgba(20,16,30,.28)', sx, sy + 15, 16, 1);
}
const BSIGN = { hy_market: 'star', hy_smith: 'sword', hy_inn: 'ale', hy_apoth: 'potion', hy_board: 'halberd', hy_leather: 'hide', hy_shrine: 'flame' };
function drawDoor(g, sx, sy, open, tx, ty, wall, locked, sign) {
  wallTop(g, WALLPAL[wall] || WALLPAL[O.WALL_H], sx, sy, tx, ty, 8);
  if (sign) { R(g, OUT, sx + 1, sy - 12, 14, 12); R(g, '#ecdfc0', sx + 2, sy - 11, 12, 10); R(g, '#cdbb93', sx + 2, sy - 2, 12, 1); PX(g, ICONS[sign][0], Object.assign({ o: OUT }, ICONS[sign][1]), sx + 4, sy - 10); }
  R(g, '#4a3322', sx, sy, 16, 16);
  if (open) { R(g, '#1d1622', sx + 2, sy + 1, 12, 15); R(g, '#8a5a3a', sx + 2, sy + 1, 3, 15); R(g, '#6e4a33', sx + 4, sy + 1, 1, 15); R(g, '#3a2a30', sx + 5, sy + 13, 9, 3); }
  else {
    R(g, '#9a653f', sx + 2, sy + 1, 12, 15); R(g, '#b07a4e', sx + 3, sy + 2, 4, 6); R(g, '#b07a4e', sx + 9, sy + 2, 4, 6); R(g, '#7d4f30', sx + 2, sy + 1, 12, 1); R(g, '#7d4f30', sx + 7, sy + 1, 2, 15); R(g, '#7d4f30', sx + 2, sy + 8, 12, 1);
    R(g, locked ? '#c9ccd6' : '#e8c45a', sx + 10, sy + 9, 2, 2);
    if (locked) R(g, '#55586a', sx + 10, sy + 11, 2, 1);
  }
}

/* ---------- 物件貼圖 ---------- */
function blob(g, cx, cy, rx, ry, seed, cols, leafy) {
  for (let y = Math.floor(cy - ry - 1); y <= cy + ry + 1; y++) for (let x = Math.floor(cx - rx - 1); x <= cx + rx + 1; x++) {
    const dx = (x + .5 - cx) / rx, dy = (y + .5 - cy) / ry, d = Math.sqrt(dx * dx + dy * dy) + (h2(x >> 1, y >> 1, seed) - .5) * .24;
    if (d > 1) continue;
    let c = cols[2]; const t = dx + dy * 1.2;
    if (d > .84) c = cols[0]; else if (t > .5) c = cols[1]; else if (t < -.5) c = cols[3];
    if (leafy && d <= .84) { const q = h2(x, y, seed + 9), q2 = h2(x >> 1, (y + 1) >> 1, seed + 5); if (q2 > .8 && c !== cols[3]) c = cols[t < .2 ? 3 : 2]; else if (q2 < .16 && c !== cols[0]) c = cols[t > 0 ? 0 : 1]; else if (q > .93) c = cols[3]; }
    g.fillStyle = c; g.fillRect(x, y, 1, 1);
  }
}
// 冬天光禿的樹冠:主枝加一圈稀疏細枝
function bareCrown(g, v) {
  for (let y = 2; y < 22; y++) for (let x = 2; x < 23; x++) { const dx = (x + .5 - 12) / 10, dy = (y + .5 - 12) / 9.5, d = dx * dx + dy * dy; if (d < 1 && d > .2 && h2(x, y, v * 7 + 40) > .74) R(g, dx + dy < -.3 ? '#7a6048' : '#5a4434', x, y, 1, 1); }
  const ends = [[4, 7], [20, 6], [12 + (v % 3) - 1, 2], [3, 14], [21, 13], [8, 3], [16, 3]];
  for (const [ex, ey] of ends) { let x = 12, y = 20; const n = Math.max(Math.abs(ex - x), Math.abs(ey - y)); for (let i = 0; i <= n; i++) R(g, i < n * .4 ? '#6b4a2f' : '#5a4434', Math.round(x + (ex - x) * i / n), Math.round(y + (ey - y) * i / n), 1, 1); }
  R(g, '#6b4a2f', 11, 14, 2, 6);
}
// 積雪:受光的上緣蓋一層雪(只看不透明的像素,影子不算)
function snowCap(c, seed) {
  const g = c.getContext('2d'), w = c.width, h = c.height, im = g.getImageData(0, 0, w, h), d = im.data, a = (x, y) => y < 0 ? 0 : d[(y * w + x) * 4 + 3];
  const top = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (a(x, y) === 255 && a(x, y - 1) < 255 && h2(x, y, seed + 300) < .8) top.push([x, y]);
  for (const [x, y] of top) {
    const o = (y * w + x) * 4; d[o] = 238; d[o + 1] = 243; d[o + 2] = 246;
    if (y + 1 < h && a(x, y + 1) === 255 && h2(x, y, seed + 301) < .45) { const o2 = o + w * 4; d[o2] = 196; d[o2 + 1] = 208; d[o2 + 2] = 218; }
  }
  g.putImageData(im, 0, 0);
}
const OBJSPR = {}; // id -> {ox, oy, v:[[frame0, frame1]]}
// 第一次要用（讀 .v）才畫（7L）：一千多種物件、每換一季全部重畫要好幾秒，一張圖用得到的只有幾十種
function defObj(id, w, h, variants, frames, fn) {
  let v = null; const S0 = SEASON;
  const paint = () => { const S1 = SEASON; SEASON = S0; v = []; try { for (let i = 0; i < variants; i++) { const fs = []; for (let f = 0; f < frames; f++) { const [c, g] = mkc(w, h); fn(g, i, f); fs.push(c); } v.push(fs); } } finally { SEASON = S1; } return v; };
  OBJSPR[id] = Object.defineProperty({ ox: ((16 - w) / 2) | 0, oy: 16 - h }, 'v', { get: () => v || paint(), set: (x) => { v = x; }, enumerable: true, configurable: true });
}
function flame(g, x, y, f, big) {
  const h = big ? 7 : 4, w = big ? 5 : 3;
  R(g, '#e8672e', x, y - h + (f ? 1 : 0), w, h - (f ? 1 : 0)); R(g, '#f6b23c', x + 1, y - h + 2, w - 2, h - 2); R(g, '#fff1b0', x + (w >> 1), y - 2, 1, 2);
  R(g, '#e8672e', x + (f ? w - 2 : 1), y - h - 1, 1, 2);
}
function buildObjSprites() {
  const shadow = (g, x, y, w) => { R(g, 'rgba(20,16,30,.2)', x + 1, y - 1, w - 2, 1); R(g, 'rgba(20,16,30,.24)', x, y, w, 2); R(g, 'rgba(20,16,30,.2)', x + 1, y + 2, w - 2, 1); };
  const TREEC = [['#2a5733', '#35703f', '#448847', '#62a352'], ['#2b4f38', '#356346', '#42794c', '#5a9458']];
  // 各季五種樹冠(依變體);冬天落葉,畫光禿的枝枒
  const SPRING = [['#2f5f35', '#3d7a42', '#55964f', '#7cb663'], ['#30573c', '#3c6c48', '#4f8754', '#6fa566']], FALL = { orange: ['#7a3f1e', '#a5582a', '#cc7a33', '#e8a44a'], gold: ['#7a5a1a', '#a8842a', '#d0aa3a', '#ecd06a'], red: ['#5e2222', '#8a2f2a', '#b8453a', '#d86a4a'], olive: ['#4d5428', '#66702f', '#83893a', '#a3a24c'] };
  const CROWN = [[SPRING[0], SPRING[1], SPRING[0], SPRING[1], ['#9a5a78', '#c27a98', '#e3a2b8', '#f6cfdb']], [TREEC[0], TREEC[1], TREEC[0], TREEC[1], ['#3d6a2a', '#4f8233', '#67a03e', '#88bd52']], [FALL.orange, FALL.gold, FALL.olive, FALL.red, FALL.orange.map((c) => shade(c, .85))]][SEASON];
  const BUSHC = [[SPRING[0], SPRING[1]], [TREEC[0], TREEC[0]], [FALL.red, FALL.gold], [['#3c4a3c', '#4b5a48', '#5a6a55', '#6c7b63'], ['#3c4a3c', '#4b5a48', '#5a6a55', '#6c7b63']]][SEASON];
  defObj(O.TREE, 24, 32, 5, 1, (g, v) => {
    shadow(g, 4, 28, 16); R(g, '#6b4a2f', 10, 20, 4, 10); R(g, '#523720', 13, 20, 1, 10); R(g, '#84603f', 10, 22, 1, 7); R(g, '#6b4a2f', 9, 28, 1, 2); R(g, '#523720', 14, 28, 1, 2);
    if (!CROWN) { bareCrown(g, v); return; }
    blob(g, 12, 12, 10.5, 10.5, v * 7 + 1, CROWN[v], 1);
    if (v === 2) { const fc = SEASON === 0 ? '#f6e8ee' : '#d8433b'; R(g, fc, 8, 10, 2, 2); R(g, fc, 15, 14, 2, 2); R(g, fc, 12, 6, 2, 2); if (SEASON === 0) { R(g, fc, 5, 15, 1, 1); R(g, fc, 17, 8, 1, 1); } }
  });
  defObj(O.PINE, 20, 34, 2, 1, (g, v) => {
    shadow(g, 5, 30, 10); R(g, '#5a3d28', 8, 26, 3, 6);
    const c = v ? ['#1f4a35', '#2a6145', '#35785a'] : ['#1d4432', '#28593f', '#327052'];
    if (SEASON === 3) c[2] = '#dfe7ee';   // 冬:受光的枝層積雪
    for (let t = 0; t < 4; t++) { const y0 = 2 + t * 6, wmax = 6 + t * 3; for (let r = 0; r < 9; r++) { const w = Math.min(wmax, 1 + r * (wmax / 8)) | 0; R(g, c[1], 10 - w, y0 + r, w * 2, 1); R(g, c[2], 10 - w, y0 + r, Math.max(1, w / 2 | 0), 1); R(g, c[0], 10 + w - 1, y0 + r, 1, 1); R(g, c[0], 10 - w, y0 + r, 1, 1); } R(g, c[0], 10 - wmax, y0 + 9, wmax * 2, 1); }
  });
  defObj(O.BUSH, 16, 14, 2, 1, (g, v) => { shadow(g, 2, 11, 12); blob(g, 8, 7, 7.5, 5.8, v + 31, BUSHC[v], 1); });
  defObj(O.BERRY, 16, 14, 1, 1, (g) => { shadow(g, 2, 11, 12); blob(g, 8, 7, 7.5, 5.8, 77, SEASON === 2 ? FALL.olive : BUSHC[0], 1); for (const [x, y] of [[4, 5], [8, 3], [11, 7], [6, 9], [10, 10]]) { R(g, '#b03a6a', x, y, 2, 2); R(g, '#e07a9a', x, y, 1, 1); } });
  const FL = ['#e2574c', '#f2c94d', '#f4f0e6', '#b07ad8', '#6fa8e8'];
  defObj(O.FLOWER, 16, 16, 5, 1, (g, v) => {
    for (let i = 0; i < 4; i++) {
      const x = 2 + (h2(i, v, 1) * 11 | 0), y = 3 + (h2(i, v, 2) * 10 | 0), c = FL[(v + (i > 2 ? 1 : 0)) % 5];
      if (SEASON === 3) { R(g, '#8c7a5a', x + 1, y + 1, 1, 3); R(g, '#6e5c42', x, y + 1, 1, 1); continue; }   // 冬:只剩枯梗
      R(g, '#3f7a3c', x + 1, y + 2, 1, 2); R(g, c, x, y + 1, 3, 1); R(g, c, x + 1, y, 1, 3); R(g, '#f6dc6a', x + 1, y + 1, 1, 1);
    }
  });
  // 岩石（V2-SF）：圓、淺、頂上一片青苔，跟礦的深色稜角岩座拉開
  defObj(O.ROCK, 16, 12, 2, 1, (g, v) => {
    shadow(g, 2, 9, 12); blob(g, 8, 6.5, 6.2 - v, 4.4, v + 50, ['#6c6a74', '#908e98', '#acaab2', '#c8c6cc']);
    const moss = SEASON === 3 ? ['#7a8070', '#949a88'] : ['#5f8a4a', '#86b062'];
    R(g, moss[0], 4 + v, 3, 5, 1); R(g, moss[1], 5 + v, 2, 3, 1); R(g, moss[0], 9, 3, 2, 1); R(g, moss[1], 4 + v, 4, 1, 1);
  });
  defObj(O.FENCE, 16, 14, 1, 1, (g) => { R(g, '#8a5c34', 0, 4, 16, 2); R(g, '#8a5c34', 0, 9, 16, 2); R(g, '#6b4424', 0, 6, 16, 1); R(g, '#6b4424', 0, 11, 16, 1); for (const x of [2, 11]) { R(g, '#a87446', x, 1, 3, 13); R(g, '#6b4424', x + 2, 1, 1, 13); R(g, '#c18d5e', x, 1, 2, 1); } });
  defObj(O.FOUNTAIN, 32, 38, 1, 2, (g, v, f) => {
    R(g, 'rgba(20,16,30,.22)', 1, 34, 30, 3);
    for (let y = 0; y < 26; y++) for (let x = 0; x < 32; x++) { const dx = (x + .5 - 16) / 15.5, dy = (y + .5 - 13) / 12.5, d = dx * dx + dy * dy; if (d > 1) continue; g.fillStyle = d > .72 ? (dy > .2 ? '#8a8896' : '#b5b3c0') : (h2(x + f * 3, y, 9) > .88 ? '#a9dcf5' : '#4f97cf'); g.fillRect(x, 9 + y, 1, 1); }
    for (let x = 1; x < 31; x++) { const dx = (x + .5 - 16) / 15.5, yy = 9 + 13 + Math.sqrt(Math.max(0, 1 - dx * dx)) * 12.5; R(g, '#6f6d7c', x, yy | 0, 1, 3); }
    R(g, '#8a8896', 13, 14, 6, 10); R(g, '#b5b3c0', 13, 14, 2, 10); R(g, '#b5b3c0', 11, 10, 10, 4); R(g, '#d3d1dc', 11, 10, 10, 1); R(g, '#8a8896', 14, 4, 4, 6);
    R(g, '#a9dcf5', 15, f ? 1 : 2, 2, 3); R(g, '#d8f1ff', 12 - f, 5, 2, 1); R(g, '#d8f1ff', 18 + f, 5, 2, 1); R(g, '#a9dcf5', 10, 7 + f, 1, 2); R(g, '#a9dcf5', 21, 7 + f, 1, 2);
  });
  OBJSPR[O.FOUNTAIN].ox = 0; OBJSPR[O.FOUNTAIN].oy = -6;
  defObj(O.WELL, 16, 24, 1, 1, (g) => {
    shadow(g, 1, 21, 14); R(g, '#6b4424', 2, 4, 2, 14); R(g, '#6b4424', 12, 4, 2, 14); R(g, '#a8483f', 0, 0, 16, 5); R(g, '#c9625a', 0, 0, 16, 2); R(g, '#8a8896', 1, 14, 14, 8); R(g, '#b5b3c0', 1, 14, 14, 2);
    R(g, '#2c5f8e', 3, 15, 10, 2); R(g, '#6f6d7c', 5, 17, 1, 5); R(g, '#6f6d7c', 10, 17, 1, 5); R(g, '#6f6d7c', 1, 19, 14, 1); R(g, '#d9c58c', 7, 5, 1, 7); R(g, '#8a5c34', 6, 11, 3, 3);
  });
  defObj(O.STALL, 16, 28, 2, 1, (g, v) => {
    shadow(g, 0, 25, 16); R(g, '#6b4424', 0, 8, 2, 18); R(g, '#6b4424', 14, 8, 2, 18);
    for (let i = 0; i < 4; i++) { R(g, i % 2 ? '#f1ead8' : (v ? '#3f7f86' : '#d8574c'), i * 4, 0, 4, 9); R(g, i % 2 ? '#d5cdb8' : (v ? '#2f6269' : '#b3423a'), i * 4, 8, 4, 2); }
    R(g, '#a87446', 0, 16, 16, 10); R(g, '#c18d5e', 0, 16, 16, 2); R(g, '#84582f', 0, 21, 16, 1);
    const cs = v ? ['#e2574c', '#f2c94d', '#7fb04a'] : ['#e9a0b8', '#f4f0e6', '#b07ad8'];
    for (let i = 0; i < 5; i++) { R(g, cs[i % 3], 1 + i * 3, 13, 2, 3); R(g, '#3f7a3c', 1 + i * 3, 15, 2, 1); }
  });
  const WD = ['#3d2a3a', '#674233', '#8f6040', '#b5804f', '#dcae72'], IR = ['#2e2b3a', '#4a4758', '#6c6a7c', '#9c9aac', '#d8d4cc'];   // V2-PB 擺設共用：木頭、鐵各五階（暗面偏冷紫、亮面偏暖黃）
  defObj(O.CRATE, 16, 16, 2, 1, (g, v) => {   // 木箱：橫板、斜撐、釘頭；v1 蓋上壓一捆麻繩
    shadow(g, 1, 13, 14); R(g, OUT, 1, 1, 14, 14); R(g, WD[3], 2, 2, 12, 12);
    for (let y = 4; y < 14; y += 3) R(g, WD[2], 2, y, 12, 1);
    R(g, WD[4], 2, 2, 12, 1); R(g, WD[4], 2, 2, 1, 11); R(g, WD[1], 13, 3, 1, 11); R(g, WD[1], 2, 13, 12, 1);
    for (let i = 0; i < 9; i++) { R(g, WD[2], 3 + i, 4 + i, 2, 1); R(g, WD[4], 3 + i, 3 + i, 1, 1); }
    for (const [x, y] of [[3, 3], [12, 3], [3, 12], [12, 12]]) R(g, IR[3], x, y, 1, 1);
    if (v) { R(g, OUT, 4, 0, 8, 4); R(g, '#c9a86a', 5, 1, 6, 2); R(g, '#e3c98e', 5, 1, 3, 1); R(g, '#8a6a3e', 7, 1, 1, 2); }
  });
  defObj(O.BARREL, 16, 18, 2, 1, (g, v) => {   // 木桶：五階的桶板、兩道鐵箍、看得到桶蓋；v1 蓋上一把木勺
    shadow(g, 2, 15, 12); R(g, OUT, 3, 1, 10, 16); R(g, OUT, 2, 4, 12, 11);
    const col = [WD[4], WD[3], WD[3], WD[2], WD[2], WD[1]];
    for (let x = 3; x < 13; x++) R(g, col[Math.min(5, Math.abs(x - 5.5) * .9 | 0)] , x, x < 4 || x > 11 ? 5 : 2, 1, x < 4 || x > 11 ? 9 : 14);
    for (const x of [5, 8, 11]) R(g, WD[1], x, 5, 1, 10);
    R(g, WD[3], 4, 2, 8, 3); R(g, WD[4], 4, 2, 6, 1); R(g, WD[1], 4, 4, 8, 1); R(g, WD[2], 6, 3, 4, 1);   // 桶蓋
    for (const y of [6, 12]) { R(g, IR[1], 3, y, 10, 1); R(g, IR[3], 4, y, 3, 1); R(g, IR[0], 11, y, 2, 1); }
    R(g, '#3d2a3a', 4, 15, 8, 1);
    if (v) { R(g, WD[1], 6, 1, 6, 1); R(g, WD[4], 6, 1, 3, 1); R(g, OUT, 4, 2, 3, 2); R(g, WD[3], 5, 2, 1, 1); }
  });
  defObj(O.CHEST, 16, 15, 2, 1, (g, v) => { shadow(g, 1, 12, 14); R(g, OUT, 1, 2, 14, 12); R(g, v ? '#5a5866' : '#9a653f', 2, 3, 12, 10); R(g, v ? '#777584' : '#b5804f', 2, 3, 12, 3); R(g, '#d9b45a', 2, 7, 12, 1); R(g, '#d9b45a', 3, 3, 1, 10); R(g, '#d9b45a', 12, 3, 1, 10); R(g, '#f6dc6a', 7, 6, 2, 3); R(g, OUT, 7, 8, 2, 1); });
  const BEDC = ['#5a7fbf', '#b85a5a', '#6a9a5a', '#8a6ab0'];
  defObj(O.BED, 16, 21, 4, 1, (g, v) => {   // 床：床頭板、枕、被子的明暗與摺痕
    const q = BEDC[v], Q = [shade(q, .62), shade(q, .8), q, shade(q, 1.18), shade(q, 1.38)];
    R(g, OUT, 0, 0, 16, 21); R(g, WD[2], 1, 1, 14, 19); R(g, WD[3], 1, 1, 14, 2); R(g, WD[4], 1, 1, 14, 1); R(g, WD[1], 1, 3, 14, 1);
    R(g, WD[1], 14, 4, 1, 16); R(g, WD[3], 1, 4, 1, 16);
    R(g, '#c9bfa8', 3, 4, 10, 5); R(g, '#f1ead8', 3, 4, 9, 4); R(g, '#fffaf0', 4, 4, 5, 1); R(g, '#a89e88', 3, 8, 10, 1);
    R(g, Q[2], 2, 9, 12, 10); R(g, Q[4], 2, 9, 12, 1); R(g, Q[3], 2, 10, 4, 8); R(g, Q[1], 11, 10, 3, 9); R(g, Q[0], 2, 18, 12, 1);
    R(g, Q[1], 6, 12, 5, 1); R(g, Q[3], 6, 13, 5, 1); R(g, '#f1ead8', 2, 9, 12, 1);   // 被頭翻出的裡子、一道摺痕
  });
  defObj(O.TABLE, 16, 16, 5, 1, (g, v) => {   // 桌：0 空桌 1 一碗飯 2 紙筆 3 茶壺茶杯 4 酒壺
    shadow(g, 1, 13, 14);
    for (const x of [2, 12]) { R(g, WD[1], x, 9, 2, 6); R(g, '#3d2a3a', x + 1, 9, 1, 6); }
    R(g, OUT, 0, 2, 16, 9); R(g, WD[3], 1, 3, 14, 5); R(g, WD[4], 1, 3, 14, 1); R(g, WD[4], 1, 3, 1, 5);
    R(g, WD[2], 3, 5, 5, 1); R(g, WD[2], 9, 6, 4, 1); R(g, WD[2], 1, 8, 14, 1); R(g, WD[1], 1, 9, 14, 1);
    if (v === 1) { R(g, OUT, 5, 1, 6, 4); R(g, '#d9d5c8', 6, 2, 4, 2); R(g, '#f4f0e6', 6, 1, 4, 1); R(g, '#e8b44a', 7, 1, 2, 1); R(g, '#6a3a1e', 11, 2, 3, 1); }
    if (v === 2) { R(g, '#c9bfa8', 3, 4, 6, 3); R(g, '#f1ead8', 3, 3, 6, 3); R(g, '#8a8896', 4, 4, 4, 1); R(g, '#8a8896', 4, 5, 3, 1); R(g, OUT, 11, 2, 1, 4); R(g, '#c9a86a', 11, 2, 1, 2); R(g, OUT, 10, 6, 3, 1); }
    if (v === 3) { R(g, OUT, 3, 1, 6, 5); R(g, '#5a7a8a', 4, 2, 4, 3); R(g, '#8fb0bc', 4, 2, 2, 1); R(g, OUT, 2, 3, 1, 1); R(g, OUT, 5, 0, 2, 1); for (const x of [10, 12]) { R(g, OUT, x, 3, 2, 3); R(g, '#e8e2d0', x, 3, 2, 2); } }
    if (v === 4) { R(g, OUT, 4, 0, 4, 6); R(g, '#b08a5a', 5, 1, 2, 4); R(g, '#d9b47a', 5, 1, 1, 3); R(g, '#c8402a', 5, 3, 2, 1); R(g, OUT, 10, 3, 3, 3); R(g, '#e8e2d0', 10, 3, 3, 2); }
  });
  defObj(O.CHAIR, 16, 12, 1, 1, (g) => {   // 凳子
    R(g, 'rgba(20,16,30,.22)', 3, 10, 10, 2);
    for (const x of [4, 10]) { R(g, WD[1], x, 5, 2, 6); R(g, '#3d2a3a', x + 1, 6, 1, 5); }
    R(g, WD[1], 4, 8, 8, 1);
    R(g, OUT, 3, 2, 10, 5); R(g, WD[3], 4, 3, 8, 2); R(g, WD[4], 4, 3, 7, 1); R(g, WD[2], 4, 5, 8, 1);
  });
  defObj(O.SHELF, 16, 26, 3, 1, (g, v) => {   // 架子：0 雜貨（罈、布匹）1 藥舖（藥罐、瓷瓶、藥包）2 商號（麻包、木盒、秤）
    R(g, OUT, 0, 0, 16, 26); R(g, WD[2], 1, 1, 14, 24); R(g, WD[3], 1, 1, 1, 24); R(g, WD[4], 1, 1, 14, 1); R(g, WD[1], 14, 2, 1, 23);
    for (let r = 0; r < 3; r++) { const y = 3 + r * 8; R(g, '#3d2a3a', 2, y, 12, 6); R(g, '#523646', 2, y, 12, 1); R(g, WD[3], 2, y + 6, 12, 1); R(g, WD[4], 2, y + 6, 8, 1); R(g, WD[1], 2, y + 7, 12, 1); }
    const jar = (x, y, c) => { R(g, OUT, x, y + 1, 4, 4); R(g, c, x + 1, y + 1, 2, 4); R(g, shade(c, 1.3), x + 1, y + 1, 1, 2); R(g, shade(c, .7), x + 2, y + 3, 1, 2); R(g, OUT, x + 1, y, 2, 1); };
    const bot = (x, y, c) => { R(g, c, x, y + 2, 2, 3); R(g, shade(c, 1.35), x, y + 2, 1, 2); R(g, c, x, y + 1, 1, 1); R(g, '#c8402a', x, y, 1, 1); };
    const box = (x, y, w, h, c) => { R(g, c, x, y, w, h); R(g, shade(c, 1.25), x, y, w, 1); R(g, shade(c, .7), x + w - 1, y + 1, 1, h - 1); };
    const it = [
      [(y) => { jar(2, y, '#a8643a'); box(6, y + 2, 4, 3, '#3f6a8a'); box(6, y, 4, 2, '#c84a3a'); jar(10, y, '#7a8a5a'); },
       (y) => { box(2, y + 1, 3, 4, '#d9c58c'); box(5, y + 1, 3, 4, '#6a5a9a'); box(8, y + 1, 3, 4, '#c84a3a'); jar(11, y, '#a8643a'); },
       (y) => { jar(2, y, '#7a8a5a'); jar(6, y, '#a8643a'); box(10, y + 2, 4, 3, '#b5804f'); }],
      [(y) => { jar(2, y, '#d9d5c8'); jar(6, y, '#5a7a6a'); jar(10, y, '#d9d5c8'); },
       (y) => { bot(3, y, '#6a9a8a'); bot(5, y, '#c8a070'); bot(8, y, '#8a6ab0'); bot(10, y, '#6a9a8a'); bot(12, y, '#c8a070'); },
       (y) => { box(2, y + 2, 4, 3, '#c9b088'); R(g, '#c8402a', 3, y + 3, 2, 1); box(7, y + 2, 4, 3, '#c9b088'); R(g, '#c8402a', 8, y + 3, 2, 1); R(g, '#5f8a4e', 12, y + 1, 2, 4); R(g, '#8fb86a', 12, y + 1, 1, 2); }],
      [(y) => { box(2, y + 1, 5, 4, '#c9a86a'); R(g, '#8a6a3e', 4, y + 1, 1, 1); box(8, y + 1, 5, 4, '#b89a62'); R(g, '#3f6a8a', 9, y + 3, 3, 1); },
       (y) => { box(2, y + 2, 4, 3, '#8a5a3a'); box(6, y + 2, 4, 3, '#a8643a'); R(g, '#e8c45a', 7, y + 3, 1, 1); R(g, IR[3], 11, y + 1, 1, 4); R(g, IR[3], 10, y + 4, 3, 1); },
       (y) => { box(2, y + 1, 4, 4, '#d9c58c'); box(7, y + 1, 3, 4, '#c84a3a'); box(10, y + 1, 4, 4, '#3f6a8a'); }]][v];
    for (let r = 0; r < 3; r++) it[r](3 + r * 8);
  });
  defObj(O.COUNTER, 16, 20, 4, 1, (g, v) => {   // 櫃台：檯面、鑲板；0 空 1 算盤 2 帳本與筆 3 茶碗
    R(g, OUT, 0, 0, 16, 20); R(g, WD[3], 0, 1, 16, 6); R(g, WD[4], 0, 1, 16, 1); R(g, WD[2], 0, 6, 16, 1);
    R(g, WD[2], 3, 3, 4, 1); R(g, WD[2], 10, 4, 5, 1);
    R(g, WD[1], 0, 7, 16, 12); R(g, '#3d2a3a', 0, 7, 16, 1);
    for (const x of [1, 9]) { R(g, WD[2], x, 9, 6, 8); R(g, WD[3], x, 9, 6, 1); R(g, WD[3], x, 9, 1, 8); R(g, '#523646', x + 1, 16, 5, 1); }
    R(g, '#3d2a3a', 0, 18, 16, 1);
    if (v === 1) { R(g, OUT, 2, 1, 11, 5); R(g, WD[2], 3, 2, 9, 3); R(g, OUT, 3, 3, 9, 1); for (let i = 0; i < 4; i++) { R(g, '#e8d8b0', 4 + i * 2, 2, 1, 1); R(g, '#8a3a2a', 4 + i * 2, 4, 1, 1); } }
    if (v === 2) { R(g, OUT, 2, 1, 7, 5); R(g, '#e8dcc0', 3, 2, 5, 3); R(g, '#c8b898', 5, 2, 1, 3); R(g, '#3f5a8a', 3, 2, 1, 3); R(g, OUT, 11, 1, 1, 4); R(g, '#c9a86a', 11, 1, 1, 2); R(g, OUT, 10, 4, 3, 1); }
    if (v === 3) { for (const x of [4, 9]) { R(g, OUT, x, 2, 4, 3); R(g, '#e8e2d0', x, 2, 4, 2); R(g, '#8a6a3e', x + 1, 2, 2, 1); } }
  });
  defObj(O.ANVIL, 16, 16, 1, 1, (g) => {   // 鐵砧：木墩上一塊帶角的鐵
    shadow(g, 2, 13, 12);
    R(g, OUT, 4, 8, 9, 7); R(g, WD[2], 5, 9, 7, 5); R(g, WD[3], 5, 9, 2, 5); R(g, WD[1], 10, 9, 2, 5); R(g, '#3d2a3a', 5, 13, 7, 1); R(g, WD[1], 7, 10, 1, 3);
    R(g, OUT, 1, 2, 14, 7); R(g, OUT, 0, 3, 2, 3);
    R(g, IR[2], 2, 3, 12, 3); R(g, IR[2], 1, 4, 2, 1); R(g, IR[4], 3, 3, 10, 1); R(g, IR[3], 2, 4, 11, 1); R(g, IR[1], 2, 6, 12, 1);
    R(g, IR[1], 5, 7, 6, 2); R(g, IR[0], 9, 7, 2, 2); R(g, IR[0], 12, 4, 1, 1);
  });
  // 爐（V2-PB）：一格三種，看在哪一棟（art_hero.js 照屋子把 OVAR 設好）。0 鍛爐 1 磚灶 2 小藥爐；3–5 是左右相反的（牆在右邊）。
  // 圖寬 24、高 36：爐身左右各多 1px，煙罩左右各多 4px 但只在格子上方（北牆的牆面），煙囪往上伸進牆頂
  defObj(O.FURNACE, 24, 36, 6, 2, (g, v, f) => {
    if (v >= 3) { g.translate(24, 0); g.scale(-1, 1); }
    g.translate(2, 0);
    const BK = ['#cf8f72', '#b87461', '#9a5d4c', '#7a4638', '#4a2c3a'], ash = '#3a3240';
    const bricks = (x0, y0, w, h, sd) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const r = (y0 + y) >> 2, j = (y0 + y) % 4 === 3 || (x0 + x + (r % 2) * 3) % 6 === 0; let c = x < 2 ? BK[1] : x >= w - 2 ? BK[3] : BK[2]; if (j) c = x >= w - 2 ? BK[4] : BK[3]; else if (h2(x0 + x >> 1, r, sd) > .84) c = x < 2 ? BK[0] : BK[1]; R(g, c, x0 + x, y0 + y, 1, 1); } };
    const kind = v % 3;
    if (kind === 0) {   // 鍛爐：磚砌爐台、上面一圈炭床、鐵煙罩接煙囪，爐台正面開一個通風口
      shadow(g, 1, 33, 18);
      R(g, OUT, 6, 0, 8, 8); bricks(7, 1, 6, 7, 31); R(g, IR[1], 6, 0, 8, 2); R(g, IR[3], 6, 0, 6, 1);   // 煙囪與鐵帽
      for (let y = 7; y < 18; y++) { const w = y < 13 ? 8 + (y - 7) * 2 + 2 : 24, x = 10 - (w >> 1); R(g, OUT, x, y, w, 1); if (y > 7 && y < 17) { R(g, IR[2], x + 1, y, w - 2, 1); R(g, IR[3], x + 1, y, 2, 1); R(g, IR[1], x + w - 3, y, 2, 1); } }
      R(g, IR[4], 1, 13, 10, 1); R(g, IR[3], 1, 14, 18, 1); R(g, IR[0], -1, 16, 22, 1); for (const x of [2, 9, 17]) R(g, IR[4], x, 15, 1, 1);   // 煙罩下緣的一圈鐵邊、鉚釘
      R(g, OUT, 0, 17, 20, 17); bricks(1, 18, 18, 15, 33);
      R(g, BK[0], 1, 18, 18, 1);
      R(g, OUT, 4, 18, 12, 5); R(g, '#1a1420', 5, 18, 10, 4);   // 炭床
      for (let i = 0; i < 10; i++) { const x = 5 + i, hot = h2(i, f, 7) > .45; R(g, hot ? (h2(i, f, 8) > .6 ? '#ffe7a3' : '#f6a23c') : '#c8402a', x, 20 + (i % 2), 1, 1); if (h2(i, 9, f) > .55) R(g, '#3a3240', x, 19, 1, 1); }
      flame(g, 7, 20, f, false); flame(g, 11, 20, 1 - f, false);
      R(g, OUT, 7, 25, 6, 6); R(g, '#3a1c14', 8, 26, 4, 5); R(g, f ? '#e8672e' : '#c8402a', 8, 29, 4, 2); R(g, '#f6b23c', 9 + f, 30, 2, 1);   // 通風口裡的火
      R(g, ash, 1, 33, 18, 1); R(g, '#6c6a7c', 6, 33, 8, 1); R(g, '#f6a23c', 8, 33, 1, 1); R(g, '#c8402a', 11, 33, 1, 1);   // 落在地上的火星
    } else if (kind === 1) {   // 磚灶：靠牆的煙囪、白灰抹的灶台、鐵鍋、灶口塞著柴
      shadow(g, 1, 33, 18);
      R(g, OUT, 1, 4, 7, 16); bricks(2, 5, 5, 15, 41); R(g, OUT, 0, 3, 9, 3); R(g, BK[3], 1, 4, 7, 1); R(g, BK[1], 1, 4, 5, 1);   // 煙囪
      R(g, OUT, 1, 15, 18, 19);
      R(g, '#d9cdb4', 2, 16, 16, 6); R(g, '#efe6cf', 2, 16, 16, 1); R(g, '#b9ab90', 2, 21, 16, 1);   // 灶面
      for (let y = 15; y < 22; y++) for (let x = 7; x < 18; x++) { const dx = (x + .5 - 12.5) / 5.2, dy = (y + .5 - 18.5) / 3.3, d = dx * dx + dy * dy; if (d > 1) continue; R(g, d > .62 ? (dy < 0 ? IR[3] : OUT) : d > .4 ? IR[0] : dx + dy < -.2 ? '#c9a060' : '#9a7040', x, y, 1, 1); }   // 鐵鍋：鍋沿上緣受光，鍋裡一鍋湯
      R(g, '#e8cc90', 11, 18, 2, 1); R(g, OUT, 6, 18, 1, 1); R(g, OUT, 18, 18, 1, 1);
      R(g, OUT, 3, 17, 4, 3); R(g, WD[3], 4, 18, 2, 1);   // 鍋蓋擱在灶邊
      bricks(2, 22, 16, 11, 43); R(g, BK[0], 2, 22, 16, 1);
      R(g, OUT, 6, 25, 8, 8); R(g, '#1d1622', 7, 26, 6, 7); R(g, '#3a1c14', 7, 30, 6, 3);
      flame(g, 8, 32, f, false); flame(g, 10, 32, 1 - f, false);
      R(g, WD[2], 6, 31, 9, 1); R(g, WD[3], 11, 32, 5, 1); R(g, WD[1], 13, 31, 1, 1);   // 塞進去的柴
      R(g, ash, 2, 33, 16, 1);
    } else {   // 小藥爐：泥爐上一只陶罐
      shadow(g, 3, 33, 14);
      R(g, OUT, 4, 23, 12, 11); R(g, '#a07858', 5, 24, 10, 9); R(g, '#c09a74', 5, 24, 3, 9); R(g, '#7a5440', 13, 24, 2, 9); R(g, '#d4b08a', 5, 24, 10, 1);
      R(g, OUT, 7, 27, 6, 5); R(g, '#3a1c14', 8, 28, 4, 4); flame(g, 8, 32, f, false);
      R(g, OUT, 5, 16, 10, 8); R(g, '#5a6a5a', 6, 17, 8, 6); R(g, '#7a8a72', 6, 17, 3, 5); R(g, '#3f4a40', 12, 18, 2, 5); R(g, OUT, 7, 15, 6, 2); R(g, '#8a7a5a', 8, 15, 4, 1);
    }
  });
  // 香案:朱漆案桌、銅香爐、三炷香
  defObj(O.ALTAR, 16, 24, 1, 2, (g, v, f) => { shadow(g, 0, 21, 16); R(g, OUT, 0, 10, 16, 13); R(g, '#7a2e2a', 1, 11, 14, 3); R(g, '#a8483c', 1, 11, 14, 1); R(g, '#8f3a30', 1, 14, 14, 8); R(g, '#6e2c26', 1, 20, 14, 2); R(g, '#d9b45a', 1, 14, 14, 1); R(g, '#f6dc6a', 6, 16, 4, 4); R(g, '#8f3a30', 7, 17, 2, 2);
    R(g, OUT, 4, 5, 8, 6); R(g, '#a8823f', 5, 6, 6, 4); R(g, '#d9b45a', 5, 6, 6, 1); R(g, '#7a5c2a', 5, 9, 6, 1); R(g, '#cfc8b8', 6, 5, 4, 1);
    for (const [x, y] of [[6, 2], [8, 1], [10, 2]]) { R(g, '#6b4424', x, y, 1, 5 - y + 0); R(g, (x + f) % 4 < 2 ? '#f6682e' : '#fff1b0', x, y, 1, 1); }
    R(g, 'rgba(225,225,235,.5)', f ? 7 : 9, 0, 1, 1); });
  defObj(O.STATUE, 16, 30, 1, 1, (g) => { shadow(g, 1, 27, 14); R(g, OUT, 1, 20, 14, 9); R(g, '#8a8896', 2, 21, 12, 7); R(g, '#b5b3c0', 2, 21, 12, 2); R(g, OUT, 4, 1, 8, 20); R(g, '#a5a4b0', 5, 2, 6, 6); R(g, '#c3c2cc', 5, 2, 2, 6); R(g, '#a5a4b0', 4, 8, 8, 12); R(g, '#c3c2cc', 4, 8, 2, 12); R(g, '#8a8896', 10, 8, 2, 12); R(g, '#d9b45a', 12, 9, 2, 3); R(g, OUT, 12, 12, 2, 1); });
  defObj(O.SIGN, 16, 20, 1, 1, (g) => { shadow(g, 4, 17, 8); R(g, '#6b4424', 7, 8, 2, 11); R(g, OUT, 1, 1, 14, 9); R(g, '#c99562', 2, 2, 12, 7); R(g, '#8f6240', 4, 4, 8, 1); R(g, '#8f6240', 4, 6, 6, 1); });
  defObj(O.LAMP, 16, 32, 1, 2, (g, v, f) => { shadow(g, 4, 29, 8); R(g, '#3a3a48', 7, 10, 2, 21); R(g, '#55556a', 7, 10, 1, 21); R(g, '#3a3a48', 5, 29, 6, 2); R(g, OUT, 4, 1, 8, 10); R(g, '#3a3a48', 5, 1, 6, 2); R(g, f ? '#ffd76a' : '#f6c24a', 5, 3, 6, 6); R(g, '#fff1b0', 7, 4, 2, 4); R(g, '#3a3a48', 5, 9, 6, 1); });
  defObj(O.CROP, 16, 18, 2, 1, (g, v) => { for (let i = 0; i < 4; i++) { const x = 1 + i * 4 + (v && i % 2), y = 4 + ((i + v) % 2) * 2; R(g, '#8fa04a', x + 1, y + 4, 1, 9); R(g, '#e3b84a', x, y, 3, 5); R(g, '#f6dc6a', x, y, 1, 5); R(g, '#c9972e', x + 2, y + 1, 1, 4); } });
  defObj(O.HERB, 16, 16, 1, 1, (g) => { for (const [x, y] of [[3, 8], [8, 5], [10, 10]]) { R(g, '#3f8a4a', x, y + 1, 4, 3); R(g, '#5fb060', x + 1, y, 2, 2); R(g, '#2f6a3a', x + 1, y + 3, 2, 2); R(g, '#f4f0e6', x + 3, y, 1, 1); } });
  defObj(O.MUSHROOM, 16, 16, 1, 1, (g) => { for (const [x, y] of [[3, 7], [9, 9]]) { R(g, OUT, x - 1, y, 6, 3); R(g, '#d8433b', x, y - 1, 4, 3); R(g, '#f4f0e6', x + 1, y - 1, 1, 1); R(g, '#f4f0e6', x + 3, y + 1, 1, 1); R(g, '#f1ead8', x + 1, y + 2, 2, 3); } });
  defObj(O.TOMB, 16, 20, 2, 1, (g, v) => { shadow(g, 2, 17, 12); R(g, OUT, 3, 2, 10, 17); R(g, OUT, 4, 1, 8, 1); R(g, '#93919f', 4, 2, 8, 16); R(g, '#b3b1bd', 4, 2, 2, 16); if (v) { R(g, '#66647a', 7, 5, 2, 7); R(g, '#66647a', 5, 7, 6, 2); } else { R(g, '#66647a', 6, 6, 4, 1); R(g, '#66647a', 6, 8, 4, 1); R(g, '#66647a', 6, 10, 3, 1); } R(g, '#5f8a4e', 3, 16, 3, 2); });
  defObj(O.FIRE, 16, 20, 1, 2, (g, v, f) => { R(g, '#77747f', 1, 14, 3, 3); R(g, '#77747f', 12, 14, 3, 3); R(g, '#8f8c99', 5, 17, 3, 2); R(g, '#8f8c99', 9, 17, 3, 2); R(g, '#553419', 3, 13, 10, 3); R(g, '#7d5231', 4, 12, 8, 2); flame(g, 5, 13, f, true); flame(g, 8, 12, 1 - f, true); });
  defObj(O.TENT, 26, 26, 1, 1, (g) => { for (let y = 0; y < 22; y++) { const w = 2 + y * .55; R(g, '#c9b78a', 13 - w, 2 + y, w * 2, 1); R(g, '#a8966a', 13, 2 + y, w, 1); R(g, OUT, (13 - w) | 0, 2 + y, 1, 1); R(g, OUT, (13 + w) | 0, 2 + y, 1, 1); } for (let y = 0; y < 11; y++) { const w = 1 + y * .32; R(g, '#2a2233', 13 - w, 13 + y, w * 2, 1); } R(g, '#6b4424', 12, 0, 2, 4); R(g, OUT, 0, 24, 26, 1); });
  defObj(O.BENCH, 16, 12, 1, 1, (g) => { R(g, '#6b4424', 1, 6, 2, 5); R(g, '#6b4424', 13, 6, 2, 5); R(g, OUT, 0, 2, 16, 6); R(g, '#a87446', 1, 3, 14, 4); R(g, '#c18d5e', 1, 3, 14, 1); R(g, '#84582f', 1, 5, 14, 1); });
  // 委託榜：第 2 種是榜上有還沒看過的委託，頭上多一個黃色驚嘆號（quest.js questMark）
  defObj(O.BOARD, 16, 31, 2, 1, (g, v) => { if (v) { R(g, OUT, 6, 0, 4, 6); R(g, '#f6d04a', 7, 1, 2, 2); R(g, '#f6d04a', 7, 4, 2, 1); } g.translate(0, 5); shadow(g, 1, 23, 14); R(g, '#6b4424', 1, 4, 2, 21); R(g, '#6b4424', 13, 4, 2, 21); R(g, OUT, 0, 2, 16, 15); R(g, '#a87446', 1, 3, 14, 13); R(g, '#84582f', 0, 0, 16, 3); R(g, '#f1ead8', 2, 5, 5, 6); R(g, '#e8d27a', 8, 4, 5, 5); R(g, '#f1ead8', 7, 10, 6, 5); R(g, '#8a8896', 3, 7, 3, 1); R(g, '#8a8896', 9, 6, 3, 1); R(g, '#8a8896', 8, 12, 4, 1); R(g, '#d8433b', 4, 5, 1, 1); R(g, '#d8433b', 10, 4, 1, 1); R(g, '#d8433b', 9, 10, 1, 1); });
  defObj(O.CABINET, 16, 22, 1, 1, (g) => { R(g, OUT, 0, 0, 16, 22); R(g, '#9a653f', 1, 1, 14, 20); R(g, '#b5804f', 1, 1, 14, 2); for (let r = 0; r < 3; r++) { R(g, '#7d4f30', 2, 4 + r * 6, 12, 5); R(g, '#8f5d3a', 2, 4 + r * 6, 12, 1); R(g, '#e8c45a', 7, 6 + r * 6, 2, 1); } });
  defObj(O.POT, 16, 22, 2, 1, (g, v) => { shadow(g, 3, 19, 10); R(g, OUT, 4, 12, 8, 9); R(g, '#b5652f', 5, 13, 6, 7); R(g, '#d08040', 4, 12, 8, 2); blob(g, 8, 7, 6, 5.5, 60 + v, TREEC[0], 1); if (v) { R(g, '#e9a0b8', 5, 4, 2, 2); R(g, '#e9a0b8', 10, 6, 2, 2); R(g, '#f6dc6a', 8, 2, 2, 2); } });
  defObj(O.RACK, 16, 26, 1, 1, (g) => {   // 兵器架：刀、槍、斧，架上有鐵鍊
    R(g, OUT, 0, 2, 16, 24); R(g, WD[2], 1, 3, 14, 22); R(g, WD[4], 1, 3, 14, 1); R(g, WD[3], 1, 3, 1, 22); R(g, WD[1], 14, 4, 1, 21);
    R(g, '#3d2a3a', 2, 5, 12, 18); R(g, '#523646', 2, 5, 12, 1); R(g, WD[3], 2, 9, 12, 1); R(g, WD[3], 2, 18, 12, 1); R(g, WD[1], 2, 19, 12, 1);
    R(g, IR[3], 3, 4, 2, 13); R(g, IR[4], 3, 4, 1, 12); R(g, IR[1], 4, 6, 1, 11); R(g, '#d9b45a', 2, 17, 4, 1); R(g, WD[1], 3, 18, 2, 5); R(g, '#c8402a', 3, 19, 1, 3);   // 刀
    R(g, WD[3], 8, 7, 1, 16); R(g, IR[4], 7, 4, 3, 1); R(g, IR[3], 7, 5, 3, 2); R(g, IR[2], 8, 7, 1, 1); R(g, '#c8402a', 7, 8, 3, 1);   // 槍
    R(g, WD[3], 12, 10, 1, 13); R(g, IR[3], 10, 7, 3, 5); R(g, IR[4], 10, 7, 1, 4); R(g, IR[1], 12, 8, 1, 4);   // 斧
    for (let x = 3; x < 14; x += 2) R(g, IR[2], x, 13, 1, 1);
  });
  defObj(O.SCARECROW, 16, 30, 1, 1, (g) => { shadow(g, 4, 27, 8); R(g, '#6b4424', 7, 8, 2, 21); R(g, '#6b4424', 1, 12, 14, 2); R(g, '#b85a5a', 4, 11, 8, 9); R(g, '#8c3f3f', 4, 18, 8, 2); R(g, '#e3b84a', 0, 11, 2, 4); R(g, '#e3b84a', 14, 11, 2, 4); R(g, '#e8d8a6', 5, 4, 6, 7); R(g, OUT, 6, 6, 1, 2); R(g, OUT, 9, 6, 1, 2); R(g, OUT, 6, 9, 4, 1); R(g, '#8a6a4a', 3, 3, 10, 2); R(g, '#8a6a4a', 5, 0, 6, 3); });
  defObj(O.CANDLE, 16, 26, 1, 2, (g, v, f) => { shadow(g, 4, 23, 8); R(g, '#d9b45a', 7, 9, 2, 14); R(g, '#a8842e', 8, 9, 1, 14); R(g, '#d9b45a', 5, 22, 6, 2); R(g, '#d9b45a', 3, 9, 10, 1); R(g, '#f1ead8', 3, 6, 2, 3); R(g, '#f1ead8', 7, 5, 2, 4); R(g, '#f1ead8', 11, 6, 2, 3); flame(g, 3, 6, f, false); flame(g, 7, 5, 1 - f, false); flame(g, 11, 6, f, false); });
  if (SEASON === 3) for (const id of [O.TREE, O.PINE, O.BUSH, O.BERRY, O.ROCK, O.FENCE, O.TOMB, O.WELL, O.SCARECROW, O.TENT, O.LAMP, O.SIGN, O.BOARD, O.STATUE, O.STALL]) for (const fs of OBJSPR[id].v) for (const c of fs) snowCap(c, id);
}

/* ---------- 角色 ---------- */
const HEADS = {
  short: ['................', '....oooooooo....', '...ohhhhhhhho...', '..ohhhhhhhhhho..', '..ohhhhhhhhhho..', '..ohhsssssshho..', '..ohsessssesho..', '..ossessssesso..', '...osssssssso...'],
  long: ['................', '....oooooooo....', '...ohhhhhhhho...', '..ohhhhhhhhhho..', '..ohhhhhhhhhho..', '..ohhhsssshhho..', '..ohsessssesho..', '..ohsessssesho..', '..ohhsssssshho..'],
  bald: ['................', '....oooooooo....', '...osssssssso...', '..osssssssssso..', '..osssssssssso..', '..osssssssssso..', '..ossessssesso..', '..ossessssesso..', '...osssssssso...'],
  beard: ['................', '....oooooooo....', '...osssssssso...', '..osssssssssso..', '..osssssssssso..', '..ohssssssssho..', '..ohsessssesho..', '..ohhesssehhho..', '...ohhhhhhhho...'],
  hood: ['................', '....oooooooo....', '...occcccccco...', '..occcccccccco..', '..occCCCCCCcco..', '..occSSSSSScco..', '..occeSSSSecco..', '..occSSSSSScco..', '...ocCSSSSCco...'],
  helmet: ['................', '....oooooooo....', '...ommmmmmmmo...', '..ommmmmmmmmmo..', '..omMMMMMMMMmo..', '..ommssssssmmo..', '..omsessssesmo..', '..omsessssesmo..', '...omssssssmo...'],
  hat: ['.....oooooo.....', '....oyyyyyyo....', '....oyyyyyyo....', '.oooYYYYYYYYooo.', '.oyyyyyyyyyyyyo.', '..oohhsssshhoo..', '..ohsessssesho..', '..ossessssesso..', '...osssssssso...'],
  bun: ['......oooo......', '....oohhhhoo....', '...ohhhhhhhho...', '..ohhhhhhhhhho..', '..ohhhsssshhho..', '..ohssssssssho..', '..ohsessssesho..', '..ossessssesso..', '...osssssssso...'],
  skull: ['................', '....oooooooo....', '...owwwwwwwwo...', '..owwwwwwwwwwo..', '..owwwwwwwwwwo..', '..owooowwooowo..', '..owooowwooowo..', '..owwwwoowwwwo..', '...owwowwowwo...']
};
const HEAD_OVER = { long: ['..oh........ho..', '..oo........oo..'] };
const BODIES = {
  tunic: ['....oooooooo....', '...occcccccco...', '..occcccccccco..', '..osccccccccso..', '...oCCCCCCCCo...', '....oppooppo....', '....obboobbo....'],
  dress: ['....oooooooo....', '...occcccccco...', '..osccccccccso..', '..occcccccccco..', '..occcccccccco..', '..oCCCCCCCCCCo..', '...oooooooooo...'],
  apron: ['....oooooooo....', '...occwwwwcco...', '..occcwwwwccco..', '..osccwwwwccso..', '...oCCwwwwCCo...', '....oppooppo....', '....obboobbo....'],
  robe: ['....oooooooo....', '...occcwwccco...', '..oscccwwcccso..', '..occccwwcccco..', '..occccwwcccco..', '..oCCCCwwCCCCo..', '...oooooooooo...'],
  armor: ['....oooooooo....', '...ommmmmmmmo...', '..ocmmmmmmmmco..', '..osmmMMMMmmso..', '...oCCCCCCCCo...', '....oppooppo....', '....obboobbo....'],
  kid: ['....oooooooo....', '....occcccco....', '....osccccso....', '.....obbbbo.....'],
  bones: ['....oooooooo....', '....owwwwwwo....', '..owowowwowowo..', '..owowwwwwwowo..', '....oowwwwoo....', '....owwoowwo....', '....owwoowwo....']
};
const BEAST = {
  cat: ['................', '................', '................', '................', '................', '.........o...o..', '........oao.oao.', '........oaaoaao.', '.o......oaaaaao.', 'oao.....oeaaeao.', 'oao....ooaapaao.', 'oaoooooaaaaaao..', '.oaaaaaaaaaaao..', '.oaaaaaaaaaaao..', '.oaaoaaooaaoao..', '..oo.oo..oo.oo..'],
  dog: ['................', '................', '................', '................', '..........ooo...', '.........oaaao..', '........oAaaaao.', '.o......oAaeaaoo', 'oao.....oAaaaapo', 'oao......oaaaoo.', '.oaooooooaaao...', '.oaaaaaaaaaao...', '.oaaaaaaaaaao...', '.oaaaaaaaaaao...', '.oaaoao.oaoaao..', '..oo.o...o.oo...'],
  hen: ['................', '................', '................', '................', '................', '................', '.........rr.....', '........owwo....', '........owewyy..', '..oo....owwro...', '.owwoooowwwo....', '.owwwwwwwwwo....', '..owwwwwwwwo....', '...oowwwwoo.....', '.....y..y.......', '....yy.yy.......'],
  slime: ['................', '................', '................', '................', '................', '................', '.....oooooo.....', '...oogggggggoo..', '..ogllgggggggo..', '.ogglggggggggGo.', '.oggegggggeggGo.', '.oggegggggeggGo.', '.ogggggggggggGo.', '.oGggggggggGGGo.', '..oGGGGGGGGGGo..', '...oooooooooo...'],
  wolf: ['................', '................', '................', '................', '..........o..o..', '..........oaoao.', '.........oaaaao.', 'o........oaeaaoo', 'oao.....oaaaaawo', '.oaoooooaaaaaoo.', '..oaaaaaaaaaao..', '..oaaaaaaaaaao..', '..oaAAAAAAaao...', '..oaoaoo.oaoao..', '..oaoao..oaoao..', '..oo.oo..oo.oo..']
};
const SPRC = new Map();
const BACKCH = { bald: 's', beard: 's', hood: 'c', helmet: 'm', skull: 'w' };
const LEGGED = { tunic: 1, apron: 1, armor: 1, bones: 1 };
function charSprite(look, back) {
  if (look.mist) return mistSprite(look.mist, 0);   // 紅霧妖、祭窟巫祝（art_mist.js）
  const beast = !!look.spr; if (beast) back = 0;
  const key = (back ? 'B' : 'F') + JSON.stringify(look);
  if (SPRC.has(key)) return SPRC.get(key);
  const [c, g] = mkc(16, 16);
  if (beast) {
    const fur = look.fur || '#8a8896';
    const pal = { o: OUT, e: OUT, a: fur, A: shade(fur, .75), p: '#e9a0b8', w: '#f4f0e6', y: '#e3a94a', r: '#d8433b', g: '#6fbf5a', G: '#4a9444', l: '#b6ef9a' };
    if (look.spr === 'wolf') { pal.a = '#8e8c9a'; pal.A = '#66647a'; pal.e = '#f2c94d'; }
    PX(g, BEAST[look.spr], pal, 0, 0);
  } else {
    const skin = SKIN[look.skin || 0], cloth = look.cloth || '#888', hat = look.hat || '#d9b45a';
    const pal = { o: OUT, e: OUT, h: look.hair, H: shade(look.hair, .78), s: skin, S: shade(skin, .8), c: cloth, C: shade(cloth, .76), p: look.pants || '#4a4458', b: '#4a3528', w: look.trim || '#f1ead8', m: '#c3c7d4', M: '#8e92a3', y: hat, Y: shade(hat, .78), r: '#d8433b' };
    const hy = look.kid ? 3 : 0, bc = BACKCH[look.head] || 'h';
    let head = HEADS[look.head], body = BODIES[look.body];
    if (back) {   // 背面:臉換成後腦勺,圍裙與飾邊換成衣服底色
      head = head.map((r, i) => i < 4 ? r : r.replace(/[seS]/g, bc));
      if (look.body === 'apron' || look.body === 'robe') body = body.map((r) => r.replace(/w/g, 'c'));
    }
    PX(g, body, pal, 0, 9 + hy);
    PX(g, head, pal, 0, hy);
    if (HEAD_OVER[look.head] && !look.kid) PX(g, HEAD_OVER[look.head], pal, 0, 9);
    if (HEADS[look.head][2][5] === 'h') { R(g, shade(look.hair, 1.25), 5, 2 + hy, 4, 1); R(g, shade(look.hair, 1.25), 4, 3 + hy, 2, 1); }
    if (back) { if (bc === 'h') { R(g, pal.H, 4, 7 + hy, 8, 1); R(g, pal.H, 7, 5 + hy, 1, 2); } }
    else if (HEADS[look.head][7][3] === 's' && HEADS[look.head][7][12] === 's') { const q = rgb(skin), bl = `rgb(${q[0]},${q[1] * .8 | 0},${q[2] * .84 | 0})`; R(g, bl, 3, 7 + hy, 1, 1); R(g, bl, 12, 7 + hy, 1, 1); }
    if (look.plume) { R(g, '#d8433b', 7, 0, 2, 2); R(g, '#f08a7a', 7, 0, 1, 1); }
    if (look.mask && !back) R(g, '#8c2f32', 4, 8, 8, 1), R(g, '#8c2f32', 3, 7, 1, 1), R(g, '#8c2f32', 12, 7, 1, 1);
    if (look.scarf) { R(g, '#d8433b', 4, 9, 8, 1); R(g, '#b3322c', back ? 5 : 10, 10, 2, 3); }
    if (look.patch && !back) { R(g, OUT, 4, 6, 3, 2); R(g, OUT, 3, 5, 10, 1); }
    if (look.patch && back) R(g, OUT, 3, 5, 10, 1);
    c.legs = LEGGED[look.body] ? 14 : look.kid ? 15 : 0;   // 走路時從這一列以下左右腳交替
  }
  SPRC.set(key, c); return c;
}
