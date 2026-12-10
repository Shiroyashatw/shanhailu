'use strict';
/* V2-WB 本事與熟練的圖示（SPEC-V2-SKILL 6.1、6.2；約定文件第 2 節圖樣表）。
 *
 * 畫法：每個圖樣是 16×16 的像素格，用幾個小筆畫（點、線、方塊、圓、多邊形、弧）畫在一張格子上，再自動描一圈深色外框。
 *   圖樣名就是 ic 去掉 'sk_'：skDef({ ic:'sk_slash' }) → WB_ART.slash。
 * 介面：
 *   wbArt(name)       16×16 的 canvas（沒有這個圖樣回 null）
 *   wbIcoURL(ic)      'sk_<名>' → 48×48 的圖網址；不是 sk_ 或沒畫回 null（panel_bar.js icoURL 先問這裡）
 *   wbProfIco(prof)   熟練的圖示：24 格見方的底牌（武藝紅、山野綠、百工琥珀、行走藍、術紫）上放一個圖樣，回 48×48 的圖網址
 *   wbOwnIco(D)       本事自己的圖（sk_ 圖樣或舊版圖示），沒有回 null
 *   wbSkIco(D)        本事的圖示：自己的圖 → 照名字裡的字（WB_KW）或該項熟練（WB_PROF_ART）挑一個圖樣（V2-XC：52 條沒給 ic 的被動）
 */
const WB_C = {
  L: '#e8edf4', M: '#a3adbf', D: '#646d80', W: '#a86e3c', w: '#6e4527', Y: '#f4cd52', y: '#b8862a', R: '#e4513f', r: '#8f2a2a',
  G: '#7acb60', g: '#3d7f3a', B: '#66adf0', b: '#2f5f9f', P: '#b682ef', p: '#5f3a8f', S: '#ecb88f', s: '#b9835e', K: '#c98d52', k: '#865a30',
  F: '#f8f0de', C: '#92f2ee', O: '#f59a30', N: '#9aa0a8', n: '#565c66', E: '#f290a0', Z: '#1d1824', T: '#e8d6a0', t: '#b49a5a'
};
const WB_OUT = '#0a0710';
// 一張 16×16 的格子與筆
function wbPen() {
  const px = new Array(256).fill(null), c = (k) => WB_C[k] || k;
  const d = {
    px(x, y, k) { x = Math.round(x); y = Math.round(y); if (x >= 0 && x < 16 && y >= 0 && y < 16) px[y * 16 + x] = c(k); },
    rect(x, y, w, h, k) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) d.px(x + i, y + j, k); },
    line(x0, y0, x1, y1, k) {   // Bresenham
      x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
      const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy;
      for (;;) { d.px(x0, y0, k); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
    },
    ell(cx, cy, rx, ry, k) { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const u = (x - cx) / (rx + .5), v = (y - cy) / (ry + .5); if (u * u + v * v <= 1) d.px(x, y, k); } },
    disc(cx, cy, r, k) { d.ell(cx, cy, r, r, k); },
    ring(cx, cy, r, k) { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const q = Math.hypot(x - cx, y - cy); if (q > r - .5 && q <= r + .5) d.px(x, y, k); } },
    arc(cx, cy, r, a0, a1, k) { for (let a = a0; a <= a1; a += 2) { const t = a * Math.PI / 180; d.px(cx + r * Math.cos(t), cy + r * Math.sin(t), k); } },
    poly(pts, k) {   // 掃描線填滿（取格子中心）
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
        let inside = false; const X = x + .5, Y = y + .5;
        for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > Y) !== (yj > Y) && X < (xj - xi) * (Y - yi) / (yj - yi) + xi) inside = !inside; }
        if (inside) d.px(x, y, k);
      }
    },
    grid(rows) { rows.forEach((r, y) => [...r].forEach((k, x) => { if (k !== '.') d.px(x, y, k); })); },   // 一列一字串，'.' 透明
    clear(x, y) { if (x >= 0 && x < 16 && y >= 0 && y < 16) px[y * 16 + x] = null; },
    px_: px
  };
  return d;
}
// 圖樣：每個一支函式，在 d 上畫
const WB_ART = {
  slash(d) { d.arc(8, 9, 7, 150, 250, 'C'); d.line(13, 2, 6, 9, 'L'); d.line(14, 2, 7, 9, 'M'); d.px(14, 1, 'F'); d.line(3, 8, 7, 12, 'Y'); d.line(5, 11, 2, 14, 'W'); d.px(1, 15, 'y'); },
  stab(d) { d.line(1, 7, 10, 7, 'W'); d.line(1, 8, 10, 8, 'w'); d.poly([[10, 4.5], [16, 7.5], [10, 10.5]], 'L'); d.line(10, 8, 14, 8, 'M'); d.px(9, 6, 'Y'); d.px(9, 9, 'Y'); d.line(0, 3, 5, 3, 'C'); d.line(2, 12, 7, 12, 'C'); },
  smash(d) { d.rect(1, 2, 8, 5, 'M'); d.rect(1, 2, 8, 1, 'L'); d.rect(1, 6, 8, 1, 'D'); d.rect(4, 7, 2, 8, 'W'); d.rect(5, 7, 1, 8, 'w');
    d.line(12, 8, 12, 14, 'Y'); d.line(9, 11, 15, 11, 'Y'); d.line(10, 9, 14, 13, 'O'); d.line(14, 9, 10, 13, 'O'); d.px(12, 11, 'F'); },
  shot(d) { d.line(3, 12, 11, 4, 'W'); d.poly([[15, 1], [9, 2], [14, 7]], 'L'); d.px(13, 3, 'M'); d.line(1, 11, 4, 14, 'R'); d.line(2, 10, 5, 13, 'R'); d.line(0, 12, 3, 15, 'r'); },
  fist(d) { d.rect(3, 4, 10, 8, 'S'); d.rect(4, 3, 8, 1, 'S'); d.line(6, 4, 6, 7, 's'); d.line(9, 4, 9, 7, 's'); d.rect(3, 8, 7, 2, 's'); d.rect(4, 8, 5, 1, 'S'); d.rect(5, 12, 7, 3, 'K'); d.rect(5, 13, 7, 1, 'k'); d.line(4, 5, 4, 7, 'F'); },
  kick(d) { d.grid([
    '..BB............',
    '.BBBb...........',
    '..BBBb..........',
    '...BBBb.........',
    'C...BBBb........',
    '.....BBBb.....Y.',
    'CC....BBBb...Y..',
    '.......BBKKKK...',
    'CCC....KKKKKKKY.',
    '.......KKKKKKKKY',
    'CC.....kkkkkkk..',
    '..............Y.',
    'C..............Y'
  ]); },
  shield(d) { d.poly([[2, 2], [14, 2], [14, 8], [8, 15], [2, 8]], 'y'); d.poly([[3.5, 3.5], [12.5, 3.5], [12.5, 8], [8, 13.3], [3.5, 8]], 'B'); d.poly([[3.5, 3.5], [8, 3.5], [8, 13.3], [3.5, 8]], 'b'); d.disc(8, 7, 1.4, 'Y'); d.px(7, 6, 'F'); },
  dodge(d) { d.grid([
    '..........SS....',
    '.........SSSS...',
    '.........SSSS...',
    'C.........SS....',
    '........BBBB.S..',
    'CC.....BBBBBBS..',
    '......S.BBBB....',
    'CCC.....BBBB....',
    '........bBBb....',
    'CC.....bb..bb...',
    '......bb....bb..',
    'C....bb......bb.',
    '....KK........KK',
    '................',
    'R.RRRRRRRRRRRO..',
    '.............RO.'
  ]); },
  armor_l(d) { d.poly([[2, 4], [5, 2], [6, 2], [8, 5], [10, 2], [11, 2], [14, 4], [13, 8], [12, 8], [12, 14], [4, 14], [4, 8], [3, 8]], 'K'); d.line(8, 6, 8, 13, 'k'); for (let y = 7; y <= 12; y += 2) { d.px(7, y, 'T'); d.px(9, y, 'T'); } d.rect(4, 11, 8, 1, 'k'); d.px(5, 4, 'T'); },
  armor_h(d) { d.poly([[2, 4], [5, 2], [6, 2], [8, 4], [10, 2], [11, 2], [14, 4], [13, 9], [12, 9], [12, 14], [4, 14], [4, 9], [3, 9]], 'M'); d.line(5, 6, 11, 6, 'L'); d.line(4, 9, 12, 9, 'D'); d.line(4, 12, 12, 12, 'D'); d.line(8, 5, 8, 13, 'L');
    d.px(5, 10, 'Y'); d.px(11, 10, 'Y'); d.px(5, 13, 'Y'); d.px(11, 13, 'Y'); d.rect(2, 4, 2, 2, 'L'); d.rect(12, 4, 2, 2, 'L'); },
  guard(d) { d.line(2, 2, 13, 13, 'L'); d.line(3, 2, 14, 13, 'M'); d.line(13, 2, 2, 13, 'L'); d.line(14, 2, 3, 13, 'M'); d.line(1, 12, 4, 15, 'W'); d.line(14, 12, 11, 15, 'W'); d.disc(8, 7, 1.6, 'Y'); d.px(8, 7, 'F'); d.px(8, 3, 'Y'); d.px(5, 7, 'Y'); d.px(11, 7, 'Y'); },
  burst(d) { d.disc(8, 8, 2.6, 'O'); d.disc(8, 8, 1.4, 'Y'); d.px(8, 8, 'F'); d.ring(8, 8, 5, 'R');
    for (const [a, b] of [[0, 0], [15, 0], [0, 15], [15, 15]]) { d.line(a, b, a + (a ? -3 : 3), b + (b ? -3 : 3), 'Y'); } d.px(3, 1, 'Y'); d.px(1, 3, 'Y'); d.px(12, 1, 'Y'); d.px(14, 3, 'Y'); d.px(1, 12, 'Y'); d.px(3, 14, 'Y'); d.px(14, 12, 'Y'); d.px(12, 14, 'Y'); },
  multi(d) { for (const o of [-4, 0, 4]) { d.line(4 + o, 13, 12 + o, 3, 'F'); d.line(5 + o, 13, 13 + o, 3, 'C'); } },
  sweep(d) { d.ell(8, 8, 7.5, 6, 'C'); d.ell(8, 6, 7, 5, null); d.ell(8, 9.5, 6.5, 4, 'F'); d.ell(8, 7, 6.5, 4.5, null); d.rect(2, 15, 12, 1, 'n');
    d.line(12, 7, 15, 1, 'L'); d.line(13, 7, 15, 3, 'M'); d.line(11, 8, 14, 9, 'Y'); d.px(11, 10, 'W'); d.px(10, 11, 'W'); },
  stun(d) { d.disc(8, 10.5, 5, 'S'); d.line(13, 8, 13, 13, 's'); d.line(12, 14, 9, 15, 's'); d.px(5, 7, 'F'); d.px(4, 8, 'F');
    for (const x of [5, 11]) { d.px(x - 1, 8, 'Z'); d.px(x + 1, 8, 'Z'); d.px(x, 9, 'Z'); d.px(x - 1, 10, 'Z'); d.px(x + 1, 10, 'Z'); }
    d.rect(7, 12, 2, 2, 'r');
    d.grid(['................', '...YYYYYYYYYY...', '.YY..........YY.', 'Y..............Y', '.YY..........YY.']);
    for (const [x, y] of [[3, 2], [12, 3]]) { d.px(x, y, 'F'); d.px(x - 1, y, 'Y'); d.px(x + 1, y, 'Y'); d.px(x, y - 1, 'Y'); d.px(x, y + 1, 'Y'); } },
  bleed(d) { d.line(1, 14, 14, 1, 'F'); d.line(2, 14, 15, 1, 'L'); d.disc(5, 6, 1.6, 'R'); d.px(5, 3, 'R'); d.px(5, 4, 'R'); d.disc(11, 11, 1.8, 'R'); d.px(11, 8, 'R'); d.px(11, 9, 'R'); d.disc(13, 14, 1, 'r'); d.px(10, 10, 'E'); d.px(4, 5, 'E'); },
  pierce(d) { d.rect(6, 2, 4, 12, 'M'); d.rect(6, 2, 1, 12, 'L'); d.rect(9, 2, 1, 12, 'D'); d.line(0, 8, 13, 8, 'W'); d.poly([[12, 5.5], [16, 8.5], [12, 11.5]], 'L'); d.line(7, 4, 9, 6, 'Z'); d.line(8, 10, 6, 12, 'Z'); d.px(5, 6, 'Y'); d.px(10, 10, 'Y'); },
  mark(d) { d.ring(8, 8, 6, 'R'); d.ring(8, 8, 3, 'R'); for (const [x, y] of [[8, 0], [8, 15], [0, 8], [15, 8]]) d.line(x, y, x + (x === 8 ? 0 : x ? -3 : 3), y + (y === 8 ? 0 : y ? -3 : 3), 'F'); d.px(8, 8, 'F'); d.clear(8, 2); d.clear(8, 14); d.clear(2, 8); d.clear(14, 8); },
  eye(d) { d.ell(8, 8, 7, 4, 'F'); d.disc(8, 8, 3, 'B'); d.disc(8, 8, 1.3, 'Z'); d.px(7, 7, 'F'); d.arc(8, 11, 8, 220, 320, 'k'); d.line(1, 8, 2, 8, 'k'); d.line(14, 8, 15, 8, 'k'); },
  ear(d) { d.grid([
    '................',
    '.....SSSSs......',
    '...SSFFFSSs.....',
    '..SFSsssSSSs....',
    '..SFskkksSSs..C.',
    '..SFsSSSksSs...C',
    '.SFFsSkkSksSs..C',
    '.SFFsSkZSksSs..C',
    '.SFSssSZSksSs..C',
    '..SFSSsSskSs...C',
    '..SSFSSskSSs..C.',
    '...SSSSSSSs.....',
    '....sSSSSs......',
    '....sSSs........',
    '.....ss.........'
  ]); d.arc(6, 8, 6.5, -35, 35, 'C'); },
  nose(d) { d.grid([
    '.......Ss.......',
    '.G....FSs.....G.',
    'G.G...FSs....G.G',
    '.G....FSSs....G.',
    '......FSSs......',
    '.G...FSSSs....G.',
    'G.G..FSSSSs..G.G',
    '.G..FSSSSSs...G.',
    '....FSSSSSSs....',
    '...FSSSSSSSSs...',
    '..FSSSSSSSSSSs..',
    '.SSSSSSSSSSSSSs.',
    '.SSSZZsSSsZZSSs.',
    '.sSSZZSSSSZZSss.',
    '..ssssssssssss..'
  ]); },
  herb(d) { d.line(8, 15, 8, 4, 'g'); d.ell(5, 10, 2.5, 1.2, 'G'); d.ell(11, 8, 2.5, 1.2, 'G'); d.ell(5, 6, 2, 1, 'G'); d.ell(11, 12, 2, 1, 'g'); d.px(4, 10, 'g'); d.px(12, 8, 'g'); d.disc(8, 2, 1.3, 'F'); d.px(8, 2, 'Y'); },
  mushroom(d) { d.ell(8, 7, 7, 4.5, 'R'); for (let x = 0; x < 16; x++) for (let y = 8; y < 16; y++) d.clear(x, y); d.rect(1, 7, 14, 1, 'r'); d.rect(6, 8, 4, 6, 'T'); d.rect(9, 8, 1, 6, 't'); d.rect(5, 14, 6, 1, 'g');
    d.px(5, 5, 'F'); d.px(9, 4, 'F'); d.px(12, 6, 'F'); d.px(3, 6, 'F'); d.px(7, 3, 'F'); },
  ore(d) { d.poly([[2, 13], [1, 8], [4, 4], [9, 2], [14, 6], [15, 12], [11, 14]], 'n'); d.poly([[3, 12], [2, 8], [5, 5], [9, 3], [13, 7], [13, 11]], 'N'); d.poly([[5, 9], [7, 5], [9, 9]], 'B'); d.px(7, 6, 'C'); d.poly([[10, 12], [11, 8], [13, 11]], 'Y'); d.px(11, 9, 'F'); },
  pick(d) { d.line(9, 4, 3, 15, 'W'); d.line(10, 4, 4, 15, 'w'); d.arc(9, 11, 8, 220, 320, 'M'); d.arc(9, 12, 8, 222, 318, 'L'); d.px(3, 6, 'L'); d.px(15, 6, 'L'); },
  paw(d) { d.ell(8, 11, 3.5, 3, 'k'); d.ell(8, 11, 2.5, 2, 'K'); d.disc(3, 6, 1.6, 'K'); d.disc(6, 3, 1.6, 'K'); d.disc(10, 3, 1.6, 'K'); d.disc(13, 6, 1.6, 'K'); },
  track(d) { d.grid([
    '.........T.T....',
    '........T.T.T...',
    '.........TTT....',
    '........TTTTt...',
    '........TTTTt...',
    '.........TTt....',
    '..T.T....TT.....',
    '.T.T.T...TTt....',
    '..TTT....tTt....',
    '.TTTTt..........',
    '.TTTTt..........',
    '..TTt...........',
    '..TT............',
    '..TTt...........',
    '..tTt...........'
  ]); },
  knife(d) { d.poly([[14, 1], [15, 3], [8, 10], [6, 8]], 'L'); d.line(14, 2, 8, 8, 'M'); d.line(6, 8, 8, 10, 'Y'); d.line(6, 10, 2, 14, 'W'); d.line(7, 11, 3, 15, 'w'); },
  hide(d) { d.poly([[1, 2], [4, 4], [12, 4], [15, 2], [14, 7], [12, 9], [14, 14], [10, 12], [6, 12], [2, 14], [4, 9], [2, 7]], 'K'); d.ell(8, 8, 3, 2.5, 'k'); d.px(7, 7, 'T'); d.px(4, 6, 'T'); d.px(12, 6, 'T'); },
  meat(d) { d.ell(9, 7, 5.5, 5, 'E'); d.ell(9, 7, 4, 3.6, 'R'); d.px(7, 5, 'E'); d.px(11, 8, 'r'); d.line(5, 11, 2, 14, 'F'); d.line(4, 11, 1, 14, 'T'); d.disc(1, 14, 1, 'F'); d.px(0, 13, 'F'); d.px(2, 15, 'F'); },
  fire(d) { d.poly([[8, 1], [12, 6], [13, 10], [11, 13], [5, 13], [3, 10], [4, 6], [6, 7]], 'R'); d.poly([[8, 4], [11, 9], [10, 12], [6, 12], [5, 9], [7, 8]], 'O'); d.poly([[8, 7], [10, 11], [6, 11]], 'Y');
    d.line(2, 14, 13, 15, 'W'); d.line(2, 15, 13, 14, 'w'); },
  tent(d) { d.poly([[8, 1], [15.5, 14], [0.5, 14]], 'T'); d.poly([[8, 1], [15.5, 14], [8, 14]], 't'); d.poly([[8, 7], [10.5, 14], [5.5, 14]], 'Z'); d.line(8, 0, 8, 2, 'W'); d.line(0, 14, 15, 14, 'g'); d.px(1, 15, 'W'); d.px(14, 15, 'W'); },
  star(d) { const p = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 2.8 : 7; p.push([8 + r * Math.cos(a), 8.5 + r * Math.sin(a)]); } d.poly(p, 'Y'); d.px(7, 6, 'F'); d.px(8, 7, 'F'); },
  lamp(d) { d.rect(6, 0, 4, 1, 'n'); d.ring(8, 1, 1, 'n'); d.rect(4, 3, 8, 2, 'N'); d.rect(5, 5, 6, 7, 'Y'); d.rect(6, 6, 4, 5, 'F'); d.disc(8, 9, 1, 'O'); d.line(4, 5, 4, 11, 'N'); d.line(11, 5, 11, 11, 'N'); d.rect(3, 12, 10, 2, 'N'); d.rect(4, 14, 8, 1, 'n'); },
  map(d) { d.poly([[1, 3], [5, 1], [10, 3], [15, 1], [15, 13], [10, 15], [5, 13], [1, 15]], 'T'); d.line(5, 1, 5, 13, 't'); d.line(10, 3, 10, 15, 't');
    for (const [x, y] of [[2, 12], [3, 10], [4, 9], [6, 8], [7, 7], [9, 7]]) d.px(x, y, 'k'); d.line(11, 4, 13, 6, 'R'); d.line(13, 4, 11, 6, 'R'); d.px(12, 10, 'G'); d.px(3, 5, 'B'); d.px(4, 5, 'B'); },
  fish(d) { d.ell(7, 8, 5.5, 3.5, 'B'); d.ell(7, 9, 5, 2, 'C'); d.poly([[11, 8], [15.5, 4], [15.5, 12]], 'B'); d.disc(4, 7, .9, 'Z'); d.px(4, 7, 'F'); d.line(7, 5, 9, 5, 'b'); d.arc(7, 8, 3, 60, 120, 'b'); },
  hook(d) { d.line(9, 0, 9, 3, 'N'); d.line(9, 3, 9, 10, 'L'); d.arc(6, 10, 3, 0, 180, 'L'); d.line(3, 10, 3, 8, 'L'); d.px(4, 9, 'L'); d.disc(9, 3, .8, 'M'); d.px(6, 13, 'M'); d.disc(12, 3, 1.2, 'R'); d.px(12, 2, 'F'); },
  sprout(d) { d.ell(8, 14, 7, 1.6, 'k'); d.ell(8, 13.5, 6, 1, 'K'); d.rect(7, 6, 2, 7, 'g'); d.rect(7, 6, 1, 7, 'G');
    d.poly([[7, 7], [1, 6], [0, 3], [3, 2], [7, 5]], 'G'); d.line(6, 6, 2, 4, 'g'); d.poly([[9, 6], [15, 4], [16, 1], [12, 0], [9, 3]], 'G'); d.line(10, 4, 14, 2, 'g'); d.px(2, 3, 'F'); d.px(13, 1, 'F'); },
  water(d) { d.disc(8, 7, 3.6, 'B'); d.poly([[8, 0], [4.5, 6], [11.5, 6]], 'B'); d.px(6, 6, 'C'); d.px(6, 7, 'C'); d.px(7, 5, 'F');
    for (let x = 0; x < 16; x++) { d.px(x, 13 + (x % 4 < 2 ? 0 : 1), 'C'); d.px(x, 15 - (x % 4 < 2 ? 0 : 1), 'b'); } },
  flask(d) { d.rect(6, 0, 4, 2, 'W'); d.rect(6, 2, 4, 4, 'C'); d.disc(8, 10, 5, 'C'); d.disc(8, 10, 4, 'G'); d.rect(4, 7, 8, 2, 'C'); d.px(6, 9, 'F'); d.px(9, 11, 'F'); d.px(7, 12, 'F'); d.px(5, 8, 'F'); },
  pill(d) { d.ring(8, 8, 7, 'y'); d.disc(8, 8, 4.5, 'R'); d.disc(8, 8, 3.5, 'O'); d.disc(7, 7, 1.5, 'Y'); d.px(6, 6, 'F'); d.px(1, 3, 'Y'); d.px(14, 2, 'F'); d.px(13, 14, 'Y'); },
  poison(d) { d.disc(8, 6, 5, 'G'); d.rect(5, 10, 6, 3, 'G'); d.disc(6, 6, 1.5, 'Z'); d.disc(10, 6, 1.5, 'Z'); d.px(8, 8, 'Z'); d.line(6, 11, 6, 12, 'g'); d.line(8, 11, 8, 12, 'g'); d.line(10, 11, 10, 12, 'g');
    d.px(2, 3, 'P'); d.px(14, 9, 'P'); d.line(12, 13, 12, 15, 'P'); d.px(11, 14, 'G'); },
  pot(d) { d.line(5, 1, 5, 3, 'N'); d.line(8, 0, 8, 3, 'N'); d.line(11, 1, 11, 3, 'N'); d.rect(1, 5, 14, 2, 'N'); d.ell(8, 9, 6, 5, 'n'); for (let x = 0; x < 16; x++) for (let y = 0; y < 7; y++) if (y > 4) d.px(x, y, d.px_[y * 16 + x] ? 'N' : null);
    d.rect(2, 7, 12, 1, 'N'); d.rect(0, 7, 2, 2, 'n'); d.rect(14, 7, 2, 2, 'n'); d.px(4, 10, 'N'); d.rect(2, 5, 12, 1, 'M'); },
  gem(d) { d.poly([[4, 2], [12, 2], [15, 6], [8, 15], [1, 6]], 'B'); d.poly([[4, 2], [12, 2], [15, 6], [1, 6]], 'C'); d.line(1, 6, 15, 6, 'b'); d.line(5, 6, 8, 14, 'b'); d.line(11, 6, 8, 14, 'b'); d.line(6, 2, 5, 6, 'B'); d.line(10, 2, 11, 6, 'B'); d.px(5, 3, 'F'); d.px(6, 4, 'F'); },
  hammer(d) { d.line(3, 14, 10, 7, 'W'); d.line(4, 14, 11, 7, 'w'); d.poly([[6, 5], [10, 1], [15, 6], [11, 10]], 'M'); d.line(10, 1, 15, 6, 'L'); d.line(6, 5, 11, 10, 'D'); },
  anvil(d) { d.poly([[1, 4], [12, 4], [15, 3], [14, 6], [11, 8], [4, 8], [3, 6]], 'M'); d.line(1, 4, 13, 4, 'L'); d.rect(5, 8, 6, 3, 'D'); d.rect(3, 11, 10, 3, 'N'); d.rect(3, 11, 10, 1, 'M'); d.px(13, 1, 'O'); d.px(11, 0, 'Y'); d.px(14, 0, 'Y'); },
  brush(d) { d.line(14, 0, 8, 6, 'T'); d.line(15, 1, 9, 7, 't'); d.px(12, 2, 'k'); d.px(10, 4, 'k'); d.line(7, 7, 8, 8, 'Y'); d.px(9, 7, 'y');
    d.poly([[5, 7], [9, 10], [4, 14], [2, 13]], 'N'); d.line(5, 8, 3, 12, 'F'); d.poly([[2, 12], [4, 14], [1, 15]], 'Z');
    d.line(6, 15, 15, 12, 'R'); d.line(7, 14, 12, 13, 'R'); },
  talisman(d) { d.rect(4, 0, 8, 16, 'Y'); d.rect(4, 0, 8, 1, 'y'); d.rect(4, 15, 8, 1, 'y'); d.line(8, 2, 8, 13, 'R'); d.line(6, 4, 10, 4, 'R'); d.line(6, 7, 10, 9, 'R'); d.line(10, 7, 6, 9, 'R'); d.ring(8, 12, 1.5, 'R'); d.px(6, 2, 'R'); d.px(10, 2, 'R'); },
  needle(d) { d.line(3, 14, 13, 2, 'L'); d.line(4, 14, 14, 2, 'M'); d.clear(12, 3); d.px(13, 3, 'Z'); d.arc(10, 7, 4, 280, 460, 'R'); d.line(10, 11, 5, 13, 'R'); d.px(4, 12, 'R'); },
  boot(d) { d.rect(5, 1, 6, 9, 'K'); d.rect(5, 1, 6, 2, 'k'); d.poly([[5, 9], [11, 9], [12, 11], [15, 12], [15, 14], [4, 14], [4, 10]], 'K'); d.rect(4, 14, 12, 1, 'w'); d.line(5, 4, 10, 4, 'T'); d.px(6, 6, 'T'); },
  wind(d) { d.line(1, 4, 10, 4, 'C'); d.arc(10, 2, 2, -90, 90, 'C'); d.line(0, 8, 13, 8, 'F'); d.arc(13, 6, 2, -90, 90, 'F'); d.line(2, 12, 9, 12, 'C'); d.arc(9, 14, 2, -90, 90, 'C'); d.px(9, 0, 'C'); d.px(12, 4, 'F'); },
  pack(d) { d.line(0, 3, 15, 3, 'W'); d.line(0, 4, 15, 4, 'w'); d.line(3, 4, 2, 8, 'T'); d.line(3, 4, 4, 8, 'T'); d.line(12, 4, 11, 8, 'T'); d.line(12, 4, 13, 8, 'T');
    d.ell(3, 11, 3, 3, 'K'); d.ell(12, 11, 3, 3, 'K'); d.line(1, 10, 5, 10, 'k'); d.line(10, 10, 14, 10, 'k'); d.px(3, 8, 'k'); d.px(12, 8, 'k'); },
  coin(d) { d.disc(10, 6, 5, 'y'); d.disc(6, 10, 5.5, 'Y'); d.ring(6, 10, 5, 'y'); d.rect(5, 9, 3, 3, 'Z'); d.ring(6, 10, 3, 'y'); d.px(3, 7, 'F'); d.px(4, 6, 'F'); },
  scale(d) { d.line(8, 1, 8, 13, 'W'); d.rect(5, 13, 7, 2, 'w'); d.line(2, 3, 14, 3, 'Y'); d.px(8, 2, 'Y'); d.line(2, 3, 0, 9, 'N'); d.line(2, 3, 4, 9, 'N'); d.line(14, 3, 12, 8, 'N'); d.line(14, 3, 16, 8, 'N');
    d.rect(0, 9, 5, 1, 'M'); d.rect(1, 10, 3, 1, 'M'); d.rect(11, 8, 5, 1, 'M'); d.rect(12, 9, 3, 1, 'M'); d.px(2, 8, 'Y'); },
  scroll(d) { d.rect(2, 3, 12, 10, 'T'); d.rect(0, 2, 2, 12, 'W'); d.rect(14, 2, 2, 12, 'W'); d.rect(1, 2, 1, 12, 'w'); d.rect(15, 2, 1, 12, 'w'); for (const y of [5, 7, 9, 11]) d.line(4, y, 11 - (y === 11 ? 3 : 0), y, 'k'); d.rect(2, 3, 12, 1, 't'); },
  mouth(d) { d.poly([[1, 2], [15, 2], [15, 10], [8, 10], [4, 14], [5, 10], [1, 10]], 'F'); d.ell(8, 6, 4.5, 2, 'R'); d.line(4, 6, 12, 6, 'r'); d.px(6, 5, 'E'); d.px(10, 5, 'E'); },
  hand(d) { d.rect(4, 7, 8, 7, 'S'); for (const [x, h] of [[4, 4], [6, 6], [8, 6.5], [10, 5]]) d.rect(x, 7 - h, 2, h, 'S'); d.line(5, 4, 5, 7, 's'); d.line(7, 2, 7, 7, 's'); d.line(9, 2, 9, 7, 's');
    d.poly([[12, 9], [15, 6], [15, 8], [12, 12]], 'S'); d.rect(5, 14, 6, 2, 'K'); d.px(6, 10, 's'); },
  key(d) { d.ring(4, 4, 3, 'Y'); d.ring(4, 4, 2, 'y'); d.line(6, 6, 14, 14, 'Y'); d.line(7, 6, 15, 14, 'y'); d.line(11, 11, 9, 13, 'Y'); d.line(13, 13, 11, 15, 'Y'); },
  mask(d) { d.grid([
    '................',
    '................',
    '................',
    '.PPP........PPP.',
    'PPZZZZZZZZZZZZPP',
    'ZZZZZZZZZZZZZZZZ',
    'ZZCCCZZZZZZCCCZZ',
    'ZZCFCZZnnZZCFCZZ',
    'ZZZCCZZnnZZCCZZZ',
    '.ZZZZZZ..ZZZZZZ.',
    '..ZZZZ....ZZZZ..',
    '................',
    '................'
  ]); d.line(1, 5, 14, 5, 'p'); },
  pray(d) { d.ring(8, 7, 6.5, 'y'); d.arc(8, 7, 6.5, 180, 360, 'Y'); d.poly([[8, 2], [11, 8], [11, 13], [5, 13], [5, 8]], 'S'); d.line(8, 3, 8, 12, 's'); d.rect(4, 13, 8, 3, 'K'); d.px(7, 5, 'F'); },
  curse(d) { d.ring(8, 8, 7, 'p'); d.ring(8, 8, 6, 'P'); d.line(3, 4, 13, 4, 'P'); d.line(3, 4, 8, 13, 'P'); d.line(13, 4, 8, 13, 'P'); d.disc(8, 7, 1.5, 'R'); d.px(8, 7, 'Y'); d.px(1, 1, 'R'); d.px(14, 14, 'R'); },
  blood(d) { d.disc(8, 10, 5, 'R'); d.poly([[8, 0], [3.5, 8], [12.5, 8]], 'R'); d.disc(8, 11, 3.5, 'r'); d.disc(8, 10, 3, 'R'); d.px(6, 8, 'E'); d.px(6, 9, 'E'); d.px(7, 7, 'F'); },
  heart(d) { d.disc(5, 6, 3.5, 'R'); d.disc(11, 6, 3.5, 'R'); d.poly([[1.5, 7], [14.5, 7], [8, 14.5]], 'R'); d.px(4, 4, 'E'); d.px(4, 5, 'F'); d.px(5, 4, 'E'); d.line(8, 6, 8, 6, 'r'); },
  wall(d) { d.rect(0, 2, 16, 13, 'k'); for (let r = 0; r < 4; r++) { const y = 2 + r * 3 + (r ? 1 : 0); d.line(0, y + 2, 15, y + 2, 'Z'); for (let x = (r % 2 ? 2 : 6); x < 16; x += 8) d.line(x, y, x, y + 1, 'Z'); } d.rect(0, 2, 16, 1, 'K'); d.px(3, 4, 'K'); d.px(11, 8, 'K'); d.px(5, 12, 'K'); },
  snow(d) { for (const a of [0, 60, 120]) { const t = a * Math.PI / 180, x = 7 * Math.cos(t), y = 7 * Math.sin(t); d.line(8 - x, 8 - y, 8 + x, 8 + y, 'F'); }
    for (const a of [0, 60, 120, 180, 240, 300]) { const t = a * Math.PI / 180, x = 8 + 4.5 * Math.cos(t), y = 8 + 4.5 * Math.sin(t); d.px(x + 1.5 * Math.cos(t + 1.2), y + 1.5 * Math.sin(t + 1.2), 'C'); d.px(x + 1.5 * Math.cos(t - 1.2), y + 1.5 * Math.sin(t - 1.2), 'C'); } d.px(8, 8, 'C'); },
  moon(d) { d.disc(7, 8, 6, 'Y'); d.disc(10, 6, 5, null); d.px(3, 9, 'F'); d.px(4, 12, 'y'); d.px(13, 12, 'F'); d.px(14, 2, 'Y'); d.px(12, 14, 'Y'); },
  // 熟練專用（武藝四項的兵器）
  sword(d) { d.line(8, 0, 8, 10, 'L'); d.line(9, 0, 9, 10, 'M'); d.line(4, 10, 13, 10, 'Y'); d.line(4, 11, 13, 11, 'y'); d.rect(8, 12, 2, 3, 'W'); d.rect(8, 15, 2, 1, 'Y'); },
  spear(d) { d.poly([[8.5, 0], [11, 5], [8.5, 6], [6, 5]], 'L'); d.line(9, 1, 9, 5, 'M'); d.rect(7, 6, 3, 1, 'R'); d.px(6, 7, 'R'); d.px(10, 7, 'R'); d.rect(8, 7, 1, 9, 'W'); d.rect(9, 7, 1, 9, 'w'); },
  axe(d) { d.line(4, 15, 11, 2, 'W'); d.line(5, 15, 12, 2, 'w'); d.poly([[9, 2], [15, 1], [15, 9], [10, 7]], 'M'); d.line(15, 1, 15, 9, 'L'); d.line(10, 3, 10, 6, 'D'); },
  bow(d) { d.arc(2, 8, 12, -45, 45, 'W'); d.arc(2, 8, 11, -42, 42, 'w'); d.line(10, 0, 10, 16, 'N'); d.line(1, 8, 14, 8, 'T'); d.poly([[16, 8], [13, 6], [13, 10]], 'L'); d.px(1, 7, 'R'); d.px(1, 9, 'R'); d.px(2, 7, 'R'); d.px(2, 9, 'R'); }
};
// 31 項熟練 → 圖樣（沒列的退回刀劍）
const WB_PROF_ART = { dao: 'sword', qiang: 'spear', fu: 'axe', gong: 'bow', quan: 'fist', dun: 'shield', shan: 'dodge', qing: 'armor_l', zhong: 'armor_h',
  cai: 'herb', kuang: 'pick', zong: 'track', bo: 'knife', ying: 'tent', tanyou: 'lamp', diao: 'fish', nong: 'sprout',
  yao: 'flask', peng: 'pot', jian: 'gem', duan: 'anvil', zhifu: 'talisman', zhipi: 'hide',
  jiao: 'boot', fuz: 'pack', yi: 'scale', tan: 'ear', shuo: 'mouth', tou: 'hand', zhufa: 'pray', zhoufa: 'curse' };
// 底牌的顏色：[底, 邊, 亮邊]
const WB_GRP_C = { wu: ['#4a1f1a', '#c0503f', '#e88a6a'], ye: ['#1d3a24', '#5fa04e', '#9ad07a'], gong: ['#41301a', '#c8903a', '#f0c070'], xing: ['#1a2c46', '#5a92d0', '#9ac4f0'], shu: ['#30204a', '#9a70d8', '#c8a8f4'] };
const WB_CV = new Map(), WB_URL = new Map();
function wbArt(name) {
  if (WB_CV.has(name)) return WB_CV.get(name);
  const f = WB_ART[name]; if (!f) return null;
  const d = wbPen(); f(d);
  const px = d.px_, [c, g] = mkc(16, 16);
  // 外框：透明格只要上下左右有顏色就描深色
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    if (px[y * 16 + x]) continue;
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => { const X = x + a, Y = y + b; return X >= 0 && X < 16 && Y >= 0 && Y < 16 && px[Y * 16 + X]; })) { g.fillStyle = WB_OUT; g.fillRect(x, y, 1, 1); }
  }
  for (let i = 0; i < 256; i++) if (px[i]) { g.fillStyle = px[i]; g.fillRect(i % 16, (i / 16) | 0, 1, 1); }
  WB_CV.set(name, c); return c;
}
const wbScaled = (src, n) => { const [c, g] = mkc(n, n); g.imageSmoothingEnabled = false; g.drawImage(src, 0, 0, n, n); return c.toDataURL(); };
function wbIcoURL(ic) {
  if (!ic || !/^sk_/.test(ic)) return null;
  if (!WB_URL.has(ic)) { const a = wbArt(ic.slice(3)); WB_URL.set(ic, a ? wbScaled(a, 48) : null); }
  return WB_URL.get(ic);
}
// 熟練的底牌：24 格，八角形底、上亮下暗的邊，圖樣放中間
function wbProfCanvas(prof) {
  const k = 'pf:' + prof; if (WB_CV.has(k)) return WB_CV.get(k);
  const grp = (typeof PROF !== 'undefined' && PROF[prof] && PROF[prof].grp) || 'wu', [bg, ed, hi] = WB_GRP_C[grp] || WB_GRP_C.wu, [c, g] = mkc(24, 24);
  const oct = (o, col) => { g.fillStyle = col; g.fillRect(3 + o, o, 18 - 2 * o, 24 - 2 * o); g.fillRect(o, 3 + o, 24 - 2 * o, 18 - 2 * o); g.fillRect(1 + o, 1 + o, 22 - 2 * o, 22 - 2 * o); };
  oct(0, WB_OUT); oct(1, ed); oct(2, bg);
  g.fillStyle = hi; g.fillRect(4, 1, 16, 1); g.fillRect(1, 4, 1, 16);
  g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(3, 3, 18, 8);
  const a = wbArt(WB_PROF_ART[prof] || 'sword'); if (a) g.drawImage(a, 4, 4);
  WB_CV.set(k, c); return c;
}
function wbProfIco(prof) { const k = 'pf:' + prof; if (!WB_URL.has(k)) WB_URL.set(k, wbScaled(wbProfCanvas(prof), 48)); return WB_URL.get(k); }
// 本事自己的圖：sk_ 圖樣 → 舊版圖示（招式、殘卷、術原本的 ic）；都沒有回 null
function wbOwnIco(D) {
  const u = wbIcoURL(D.ic); if (u) return u;
  if (D.ic && !/^sk_/.test(D.ic) && ((window.SHL_ICONS && SHL_ICONS.raw(D.ic)) || (typeof ITEMS !== 'undefined' && ITEMS[D.ic]))) return icoURL(D.ic);
  return null;
}
// 沒給圖的（登記時沒寫 ic 的多是被動）：名字裡有這些字就用對應的圖樣（先比名詞、再比動詞），都沒有用該項熟練的圖樣
const WB_KW = [['血', 'bleed'], ['甲', 'pierce'], ['射', 'shot'], ['菇', 'mushroom'], ['草', 'herb'], ['毒', 'poison'], ['石', 'ore'], ['挖', 'pick'], ['痕', 'track'],
  ['皮', 'hide'], ['丹', 'pill'], ['爐', 'fire'], ['木', 'fire'], ['火', 'fire'], ['睡', 'moon'], ['魚', 'fish'], ['鱗', 'fish'], ['肉', 'meat'], ['寶', 'gem'], ['貨', 'coin'], ['價', 'coin'],
  ['筆', 'brush'], ['摹', 'brush'], ['吟', 'mouth'], ['說', 'mouth'], ['聽', 'ear'], ['眼', 'eye'], ['路', 'map'], ['心', 'heart'], ['快', 'wind'], ['扛', 'guard'], ['檻', 'wall'],
  ['醒', 'eye'], ['看', 'eye'], ['識', 'eye'], ['辨', 'eye']];
const wbDefArt = (D) => (WB_KW.find(([c]) => (D.n || '').includes(c)) || [0, WB_PROF_ART[D.prof] || 'sword'])[1];
// 本事的圖示：自己的圖 → 照名字／熟練挑的圖樣
function wbSkIco(D) { return D ? wbOwnIco(D) || wbIcoURL('sk_' + wbDefArt(D)) : wbProfIco('dao'); }
