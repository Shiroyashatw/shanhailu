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
const WB_OUT = OUT;
// 材質：暗、中、亮、高光（暗的偏冷、亮的偏暖）。大寫的筆用這裡的鍵；別的地方寫 'R0'–'R3' 直接拿其中一階
const WB_R = {
  L: ['#717b98', '#b0bacf', '#e8eef7', '#ffffff'], N: ['#42465c', '#6a7189', '#9aa3b8', '#ccd3e0'], M: ['#605e72', '#908e9e', '#bcbac4', '#e2e0e6'], Z: ['#1e1a2a', '#383448', '#5c5672', '#8e88a6'],
  W: ['#6e4230', '#a66c3e', '#d2985a', '#f2c886'], w: ['#4a2c26', '#774832', '#9e6a44', '#c89464'], K: ['#7e4c36', '#bc7c4a', '#e0aa6c', '#f8d49c'], k: ['#5e4638', '#8a6a4c', '#b8946a', '#dcc094'],
  Y: ['#b4701e', '#f0b436', '#ffe06a', '#fff8cc'], O: ['#b84a24', '#f28a30', '#ffbe56', '#ffeaa6'], R: ['#98263c', '#e04444', '#ff7e64', '#ffd4c2'], c: ['#7c3a2c', '#bc6440', '#e6925a', '#ffc48a'], E: ['#b24a7a', '#f28cac', '#ffbccc', '#ffeaf0'],
  G: ['#2f6e48', '#58b250', '#9ade64', '#dcf8a4'], g: ['#26523e', '#3e7e4a', '#66aa58', '#9cd274'], T: ['#246c74', '#3eaa9a', '#80e2c2', '#d6fae8'], B: ['#30509e', '#4c92e2', '#8acafa', '#e2f6ff'], C: ['#4e90c4', '#8ad2f0', '#caf2fc', '#ffffff'],
  P: ['#583690', '#9262d2', '#c498f4', '#eed8ff'], S: ['#bc7454', '#ecb28a', '#ffdab2', '#fff2dc'], F: ['#ae9880', '#ecdfbe', '#fdf6e0', '#ffffff']
};
// 一張 n×n 的格子與筆（預設 16）
function wbPen(n = 16) {
  const px = new Array(n * n).fill(null), c = (k) => (k && k.length === 2 && WB_R[k[0]] ? WB_R[k[0]][k[1]] : WB_C[k] || k), at = (x, y) => (x >= 0 && x < n && y >= 0 && y < n ? px[y * n + x] : null);
  // 一塊形狀 hit(x, y)：左上的邊亮、右下的邊暗；norm 給球面的明暗。材質後面加 '!'：壓在別的東西上時先描一圈深色分開；'R1' 這種兩個字的整塊平塗
  const solid = (hit, m, norm) => {
    const flat = m && /\d/.test(m[1]) ? m : m === null ? '' : 0, r = WB_R[m && m[0]], M = [];
    for (let y = -1; y <= n; y++) for (let x = -1; x <= n; x++) if (hit(x, y)) M.push([x, y]);
    if (m && m[1] === '!') for (const [x, y] of M) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!hit(x + a, y + b) && at(x + a, y + b)) d.px(x + a, y + b, WB_OUT);
    for (const [x, y] of M) {
      if (flat !== 0) { d.px(x, y, flat || null); continue; }
      const tl = !hit(x - 1, y) || !hit(x, y - 1), br = !hit(x + 1, y) || !hit(x, y + 1);
      d.px(x, y, norm ? r[norm(x, y)] : r[tl === br ? 1 : tl ? 2 : 0]);
    }
  };
  const dseg = (x, y, x0, y0, x1, y1) => { const a = x1 - x0, b = y1 - y0, t = Math.max(0, Math.min(1, ((x - x0) * a + (y - y0) * b) / (a * a + b * b || 1))); return Math.hypot(x - x0 - t * a, y - y0 - t * b); };
  const inPoly = (pts) => (x, y) => { let s = false; const X = x + .5, Y = y + .5; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > Y) !== (yj > Y) && X < (xj - xi) * (Y - yi) / (yj - yi) + xi) s = !s; } return s; };
  const d = {
    // 有體積的：E 橢圓、B 圓角方塊（r 角缺幾格）、P 多邊形、S 粗線、A 弧、M 字母格（一個字母一種材質）
    E(cx, cy, rx, ry, m) { solid((x, y) => { const u = (x - cx) / (rx + .5), v = (y - cy) / (ry + .5); return u * u + v * v <= 1; }, m, rx >= 1.5 && ry >= 1.5 && ((x, y) => { const v = -((x - cx) / (rx + .5) * .6 + (y - cy) / (ry + .5) * .8); return v > .82 && rx > 3 ? 3 : v > .38 ? 2 : v < -.42 ? 0 : 1; })); },
    B(x0, y0, w, h, m, r = 1) { solid((x, y) => { const i = Math.min(x - x0, x0 + w - 1 - x), j = Math.min(y - y0, y0 + h - 1 - y); return i >= 0 && j >= 0 && i + j >= r; }, m); },
    P(pts, m) { solid(inPoly(pts), m); },
    S(x0, y0, x1, y1, w, m) { solid((x, y) => dseg(x, y, x0, y0, x1, y1) <= w / 2 + .01, m); },
    A(cx, cy, r, a0, a1, w, m) { solid((x, y) => { let a = Math.atan2(y - cy, x - cx) * 180 / Math.PI; while (a < a0) a += 360; return a <= a1 && Math.abs(Math.hypot(x - cx, y - cy) - r) <= w / 2; }, m); },
    M(rows, x0 = 0, y0 = 0) { x0 = Math.round(x0); y0 = Math.round(y0); for (const m of new Set(rows.join('').replace(/\./g, ''))) solid((x, y) => (rows[y - y0] || '')[x - x0] === m, m); },
    // 常用的小東西
    star(x, y, k) { d.px(x, y, k); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) d.px(x + a, y + b, 'Y2'); },
    starPts(cx, cy, R, r) { return Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r : R; return [cx + q * Math.cos(a), cy + q * Math.sin(a)]; }); },
    drop(cx, cy, r, m) { const T = inPoly([[cx + .5, cy - r * 1.9], [cx + r * .95 + .5, cy - r * .1], [cx - r * .95 + .5, cy - r * .1]]); solid((x, y) => Math.hypot(x - cx, y - cy) <= r + .3 || T(x, y), m, (x, y) => { const v = -((x - cx) * .7 + (y - cy) * .7) / (r + .3); return v > .3 ? 2 : v < -.4 ? 0 : 1; }); },
    leaf(x, y, s, m) { d.E(x + s * 2.6, y - .6, 2.4, 1.3, m); d.line(x, y, x + s * 3, y - 1, m[0] + '0'); },
    heart(cx, cy, m) { const x0 = Math.floor(cx) - 5; d.M(['.RRR...RRR.', 'RRRRR.RRRRR', 'RRRRRRRRRRR', 'RRRRRRRRRRR', 'RRRRRRRRRRR', '.RRRRRRRRR.', '..RRRRRRR..', '...RRRRR...', '....RRR....', '.....R.....'].map(r => r.replace(/R/g, m)), x0, Math.floor(cy) - 4); d.px(x0 + 2, Math.floor(cy) - 2, m + '3'); d.px(x0 + 1, Math.floor(cy) - 1, m + '3'); },
    moon(cx, cy, m) { solid((x, y) => Math.hypot(x - cx, y - cy) <= 6.2 && Math.hypot(x - cx - 3.4, y - cy + 2) > 4.9, m); },
    gear(cx, cy, r, m) { for (let a = 0; a < 8; a++) { const t = a * Math.PI / 4; if (r > 2) d.S(cx, cy, cx + r * .92 * Math.cos(t), cy + r * .92 * Math.sin(t), r * .36, m); } d.E(cx, cy, r * .72, r * .72, m); },
    flame(cx, by, s) { d.P([[cx + .5, by - 11 * s], [cx + 3.6 * s, by - 6.5 * s], [cx + 5 * s, by - 7 * s], [cx + 5.4 * s, by - 2 * s], [cx + 3 * s, by + 1], [cx - 2 * s, by + 1], [cx - 4.6 * s, by - 2 * s], [cx - 4 * s, by - 7 * s], [cx - 1.6 * s, by - 6 * s]], 'R'); d.P([[cx + .5, by - 7.5 * s], [cx + 3.6 * s, by - 3 * s], [cx + 2.4 * s, by + 1], [cx - 1.6 * s, by + 1], [cx - 2.8 * s, by - 3 * s]], 'O'); d.P([[cx + .5, by - 4.4 * s], [cx + 2.2 * s, by - 1.4 * s], [cx + 1.6 * s, by + 1], [cx - .8 * s, by + 1], [cx - 1.4 * s, by - 1.4 * s]], 'Y3'); },
    px(x, y, k) { x = Math.round(x); y = Math.round(y); if (x >= 0 && x < n && y >= 0 && y < n) px[y * n + x] = c(k); },
    rect(x, y, w, h, k) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) d.px(x + i, y + j, k); },
    line(x0, y0, x1, y1, k) {   // Bresenham
      x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
      const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy;
      for (;;) { d.px(x0, y0, k); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
    },
    ell(cx, cy, rx, ry, k) { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = (x - cx) / (rx + .5), v = (y - cy) / (ry + .5); if (u * u + v * v <= 1) d.px(x, y, k); } },
    disc(cx, cy, r, k) { d.ell(cx, cy, r, r, k); },
    ring(cx, cy, r, k) { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const q = Math.hypot(x - cx, y - cy); if (q > r - .5 && q <= r + .5) d.px(x, y, k); } },
    arc(cx, cy, r, a0, a1, k) { for (let a = a0; a <= a1; a += 2) { const t = a * Math.PI / 180; d.px(cx + r * Math.cos(t), cy + r * Math.sin(t), k); } },
    poly(pts, k) {   // 掃描線填滿（取格子中心）
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        let inside = false; const X = x + .5, Y = y + .5;
        for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > Y) !== (yj > Y) && X < (xj - xi) * (Y - yi) / (yj - yi) + xi) inside = !inside; }
        if (inside) d.px(x, y, k);
      }
    },
    grid(rows) { rows.forEach((r, y) => [...r].forEach((k, x) => { if (k !== '.') d.px(x, y, k); })); },   // 一列一字串，'.' 透明
    clear(x, y) { if (x >= 0 && x < n && y >= 0 && y < n) px[y * n + x] = null; },
    px_: px
  };
  return d;
}
// 圖樣：每個一支函式，在 d 上畫。大寫的筆（E B P S A M）有體積：左上亮、右下暗，材質見 WB_R
const WB_ART = {
  slash(d) { d.A(9, 9, 7, 170, 280, 2.4, 'C'); d.S(5.5, 10.5, 12.5, 3.5, 2, 'L!'); d.S(3.5, 8.5, 7.5, 12.5, 1.4, 'Y!'); d.S(2, 14, 3.5, 12.5, 1.6, 'W'); },
  stab(d) { d.S(1, 7.5, 9, 7.5, 1, 'W'); d.P([[9, 3], [15, 8], [9, 13], [10.5, 8]], 'L'); d.B(8, 5, 2, 6, 'R!'); d.rect(1, 3, 5, 1, 'C2'); d.rect(2, 12, 5, 1, 'C2'); },
  smash(d) { d.S(13,13,8,7,1.8,'W'); d.P([[1,6],[6,1],[11,6],[6,11]],'N!'); d.P([[1,6],[6,1],[7.5,2.5],[2.5,7.5]],'L'); d.star(2,12,'Y3'); d.star(12,2,'Y3'); d.rect(5,13,3,1,'O2'); d.rect(13,6,1,3,'O2'); },
  shot(d) { d.S(4, 11, 11, 4, 1.2, 'W'); d.P([[15, 1], [14, 8], [11.5, 6], [10, 4.5], [8, 2]], 'L!'); d.P([[1, 10], [4, 8], [5, 11], [8, 12], [6, 15], [4, 14.5], [4, 12], [1.5, 12]], 'R!'); },
  fist(d) { d.B(5, 11, 7, 4, 'R', 1); d.B(2, 3, 12, 9, 'S', 2); for (const x of [5, 8, 11]) d.rect(x, 4, 1, 4, 'S0'); d.B(3, 8, 7, 3, 'S!'); d.px(3, 4, 'S3'); },
  kick(d) { d.S(3, 2, 8.5, 7.5, 3.4, 'B'); d.S(8.5, 7.5, 7, 10, 2, 'B'); d.M(['KKK...', 'KKKK..', '.KKKKK', '..KKKK'], 7, 9); d.S(12.5, 4, 14, 2.5, 1, 'Y'); d.rect(13, 7, 2, 1, 'Y2'); d.rect(1, 9, 3, 1, 'C2'); d.rect(2, 12, 3, 1, 'C2'); },
  shield(d) { d.P([[2, 2], [14, 2], [14, 9], [8, 15], [2, 9]], 'Y'); d.P([[4, 4], [12, 4], [12, 8.5], [8, 12.6], [4, 8.5]], 'B'); d.E(7.5, 7, 1.5, 1.5, 'Y!'); },
  dodge(d) { d.E(10.5,3.5,2.4,2.4,'S'); d.M(['ZZZZZ','Z....'],8,1); d.px(12,4,'Z0'); d.S(9.5,7.5,7.5,10,3.4,'B'); d.S(6.5,11.5,3.5,13.5,1.8,'K'); d.S(8.5,12,12,13.5,1.8,'K'); d.S(10.5,8,13.5,9,1.6,'S!'); d.rect(1,4,5,1,'C2'); d.rect(0,7,4,1,'C2'); d.rect(1,10,3,1,'C2'); },
  armor_l(d) { d.M(['..KK....KK..','.KKKK..KKKK.','KKKKKKKKKKKK','KKKKKKKKKKKK','KKKKKKKKKKKK','.KKKKKKKKKK.','.KKKKKKKKKK.','.KKKKKKKKKK.','.wwwwwwwwww.','.KKKKKKKKKK.','KKKKKKKKKKKK'],2,3); d.rect(7,5,2,6,'K0'); for (const y of [6,8]) { d.px(6,y,'F2'); d.px(9,y,'F2'); } d.B(7,10,2,3,'Y',0); },
  armor_h(d) { d.M(['..YY....YY..','NNNLL..LLNNN','NNNLLLLLLNNN','NNNLLLLLLNNN','NNNLLLLLLNNN','.NLLLLLLLLN.','..LLLLLLLL..','..LLLLLLLL..','..RRRRRRRR..','..LLLLLLLL..','.NNNNNNNNNN.','.NNNNNNNNNN.'],2,2); d.E(7.5,7,1.3,1.3,'Y!'); },
  guard(d) { d.S(3,3,12,12,1.8,'L'); d.S(12,3,3,12,1.8,'L!'); for (const [a,b] of [[2.5,10],[10,12.5]]) d.S(a,b,a+2.5,b+(a<5?2.5:-2.5),1.2,'Y!'); d.star(7,1,'Y3'); },
  burst(d) { d.P([[8, 0], [10, 4.5], [14.5, 2], [12, 6.5], [16, 8], [12, 10], [14.5, 14.5], [10, 12], [8, 16], [6, 12], [1.5, 14.5], [4, 10], [0, 8], [4, 6.5], [1.5, 2], [6, 4.5]], 'R'); d.E(7.5, 7.7, 3.4, 3.4, 'O'); d.E(7.3, 7.4, 1.8, 1.8, 'Y'); },
  multi(d) { for (const o of [-4, 0, 4]) d.P([[2.5 + o, 14], [12.5 + o, 2], [13.5 + o, 3], [6 + o, 13]], 'C'); },
  sweep(d) { d.A(7.5, 6, 7, 10, 170, 3, 'C'); d.S(9, 7, 13, 2, 1.8, 'L!'); d.S(7, 6.5, 11, 9, 1.2, 'Y!'); d.S(6.5, 10, 7.5, 8.5, 1.4, 'W!'); },
  stun(d) { d.E(7.5, 9.5, 5.4, 5, 'S'); for (const x of [5, 10]) { d.px(x - 1, 8, 'Z0'); d.px(x + 1, 8, 'Z0'); d.px(x, 9, 'Z0'); d.px(x - 1, 10, 'Z0'); d.px(x + 1, 10, 'Z0'); } d.rect(7, 12, 2, 1, 'R0'); d.M(['...YYYYYYYY....', '.YY........YY..', 'YY..........YY.', '.YYY......YYY..', '...YYYYYYYY....'], 0, 1); d.star(3, 3, 'Y3'); d.star(12, 2, 'Y3'); },
  bleed(d) { d.S(3, 12, 12, 3, 2, 'L'); d.S(1.5, 11, 4, 13.5, 1, 'Y!'); d.drop(11, 11, 2.5, 'R!'); d.drop(6, 4, 1.4, 'R!'); },
  pierce(d) { d.B(6, 1, 5, 14, 'M', 1); d.S(1, 7.5, 12, 7.5, 1, 'W!'); d.P([[11, 4], [16, 8], [11, 12]], 'L!'); d.line(7, 4, 8, 5, 'M0'); d.line(9, 11, 8, 13, 'M0'); d.S(1, 5.5, 2, 6.5, 1, 'R'); d.S(1, 9.5, 2, 8.5, 1, 'R'); },
  mark(d) { d.E(7.5, 7.5, 6, 6, 'F'); d.A(7.5, 7.5, 5.6, 0, 360, 1.8, 'R'); d.E(7.5, 7.5, 2, 2, 'R'); d.S(9, 6, 13.5, 1.5, 1, 'W!'); d.S(12, 1.5, 14, 3.5, 1.2, 'Y!'); },
  eye(d) { d.E(7.5, 8, 6.5, 4.2, 'F'); d.E(7.5, 8, 3.1, 3.1, 'B'); d.rect(7, 7, 2, 3, 'Z0'); d.px(6, 6, 'F3'); d.px(7, 6, 'F3'); d.A(7.5, 11.5, 8.6, 222, 318, 1.6, 'w'); },
  ear(d) { d.M(['..SSSSS..','.SSSSSSS.','SSSSSSSSS','SSSSSSSSS','SSSSSSSSS','SSSSSSSSS','.SSSSSSS.','..SSSSSS.','..SSSSS..','..SSSSS..','...SSS...'],1,2); d.A(5,6,2.4,170,410,1.6,'c0'); d.rect(4,7,2,2,'E1'); d.px(5,10,'c0'); d.S(12,4.5,12,10,1.4,'Y'); d.S(14.4,2.5,14.4,12,1.2,'Y'); },
  nose(d) { d.S(8, 3, 7.5, 8, 2.6, 'S'); d.E(7.5, 10.5, 5, 3, 'S'); d.E(7.5, 9.5, 2.5, 3, 'S'); d.rect(4, 11, 2, 1, 'S0'); d.rect(9, 11, 2, 1, 'S0'); for (const x of [2, 13]) { d.px(x, 2, 'G2'); d.px(x - 1, 3, 'G2'); d.px(x - 1, 4, 'G2'); d.px(x, 5, 'G1'); d.px(x + (x < 5 ? -1 : 1), 6, 'G1'); } },
  herb(d) { d.S(7.5, 14, 7.5, 5, 1, 'g'); d.leaf(6.5, 11, -1, 'G'); d.leaf(8.5, 9, 1, 'G'); for (const [x, y] of [[7.5, 1.6], [5.3, 3.8], [9.7, 3.8], [7.5, 6]]) d.E(x, y, 1.1, 1.1, 'E'); d.E(7.5, 3.8, 1, 1, 'Y'); },
  mushroom(d) { d.B(5, 8, 6, 6, 'F', 1); d.M(['...RRRRR....', '..RRRRRRRR..', '.RRRRRRRRRR.', 'RRRRRRRRRRRR', 'RRRRRRRRRRRR', 'RRRRRRRRRRRR', '.RRRRRRRRRR.'], 2, 2); d.E(6, 5, 1.2, 1.2, 'F'); d.E(10.6, 5.6, 1.1, 1.1, 'F'); d.px(8, 3, 'F2'); },
  ore(d) { d.E(7.5, 10, 6.4, 4.4, 'M'); d.E(5.5, 7, 3.4, 3.4, 'M'); d.P([[8, 9], [8, 4], [10, 1], [12, 4], [12, 9]], 'B!'); d.P([[4, 12], [3, 8.5], [5, 7], [7, 9], [6.6, 12]], 'Y!'); },
  pick(d) { d.S(8, 6, 3.5, 13.5, 1.8, 'W'); d.A(5.5, 12, 9.4, 258, 360, 2.4, 'L!'); },
  paw(d) { d.M(['...KKK..KKK...','...KKK..KKK...','...KKK..KKK...','KK..........KK','KKK..KKKK..KKK','KKK.KKKKKK.KKK','...KKKKKKKK...','..KKKKKKKKKK..','..KKKKKKKKKK..','...KKK..KKK...'],1,3); },
  track(d) { for (const [x,y] of [[1,8],[8,1]]) d.M(['.K..K.','K....K','..KK..','.KKKK.','KKKKKK','.K..K.'],x,y); },
  knife(d) { d.P([[14.5, 1], [15, 4], [8, 11], [5, 8]], 'L'); d.S(4.5, 8, 7.5, 11, 1, 'Y!'); d.S(2.5, 13, 5, 10.5, 2, 'W'); },
  hide(d) { d.M(['KK........KK', 'KKK..KK..KKK', '.KKKKKKKKKK.', '..KKKKKKKK..', '..KKKKKKKK..', '..KKKKKKKK..', '.KKKKKKKKKK.', '.KKKKKKKKKK.', 'KKKKKKKKKKKK', 'KKK.KKKK.KKK', '......KK....', '.......KK...'], 2, 2); d.E(7.5, 8, 2, 2.2, 'F'); },
  meat(d) { d.S(4, 11, 2.5, 12.5, 2, 'F'); d.E(2, 11.4, 1, 1, 'F'); d.E(3.6, 13.4, 1, 1, 'F'); d.E(9, 6.5, 5, 4.6, 'c'); d.S(5.2, 10, 7, 8.5, 3, 'c'); d.A(9, 6.5, 3, 190, 270, 1, 'O2'); },
  fire(d) { d.S(3, 14, 12, 12.5, 1.6, 'W'); d.S(3, 12.5, 12, 14, 1.6, 'W!'); d.flame(7.5, 12, 1); },
  tent(d) { d.P([[8, 1], [15, 14], [1, 14]], 'O'); d.P([[8, 6], [11.4, 14], [4.6, 14]], 'w!'); d.P([[8, 8], [9.8, 14], [6.2, 14]], 'Z'); d.rect(7, 0, 2, 2, 'W1'); },
  star(d) { d.P(d.starPts(7.9, 8.2, 7.6, 3.4), 'Y'); d.px(6, 7, 'Z0'); d.px(6, 8, 'Z0'); d.px(9, 7, 'Z0'); d.px(9, 8, 'Z0'); },
  lamp(d) { d.A(7.5, 3, 2.4, 180, 360, 1, 'N'); d.B(4, 4, 8, 9, 'O', 2); d.E(7.5, 8.6, 2.6, 3, 'Y'); d.rect(7, 7, 2, 3, 'Y3'); d.B(4, 3, 8, 2, 'N!'); d.B(4, 12, 8, 2, 'N!'); d.rect(7, 14, 2, 1, 'R1'); },
  map(d) { d.B(1, 3, 5, 11, 'F'); d.B(6, 2, 5, 11, 'F'); d.B(11, 3, 4, 11, 'F'); for (const [x, y] of [[3, 11], [4, 9], [6, 8], [8, 9], [9, 7]]) d.px(x, y, 'k0'); d.line(11, 4, 13, 6, 'R1'); d.line(13, 4, 11, 6, 'R1'); d.rect(3, 5, 2, 2, 'G1'); d.rect(8, 11, 2, 1, 'B1'); },
  fish(d) { d.P([[10, 8], [15, 3], [14, 8], [15, 13]], 'B'); d.P([[6, 5], [9, 1.5], [10, 6]], 'B'); d.E(6.5, 8, 5, 3.8, 'B'); d.M(['CCCCC', '.CCC.'], 4, 10); d.rect(3, 6, 2, 2, 'F3'); d.px(4, 7, 'Z0'); d.rect(8, 7, 1, 3, 'B0'); },
  hook(d) { d.S(10, 2, 10, 9, 1.8, 'L'); d.A(6.5, 9.5, 3.5, 0, 185, 1.8, 'L'); d.P([[1.5, 10], [3, 6], [5.5, 9.5]], 'L'); d.E(10, 2, 1.6, 1.6, 'R!'); },
  sprout(d) { d.E(7.5, 13, 6, 1.8, 'w'); d.S(7.5, 12, 7.5, 7, 1, 'g'); d.E(4, 5.5, 3, 2.2, 'G'); d.E(11.2, 4.4, 3, 2.4, 'G'); d.line(3, 5, 6, 7, 'G0'); d.line(12, 4, 9, 6, 'G0'); },
  water(d) { d.drop(7.5, 9.5, 4.6, 'B'); d.A(7.5, 9.5, 2.8, 100, 170, 1.2, 'B3'); },
  flask(d) { d.B(6, 3, 4, 4, 'C'); d.E(7.5, 9.8, 5, 4.4, 'C'); d.M(['GGGGGGGG', 'GGGGGGGG', '.GGGGGG.', '..GGGG..'], 4, 9); d.B(6, 1, 4, 2, 'W'); d.px(6, 11, 'G3'); d.px(9, 10, 'G3'); d.px(5, 7, 'C3'); },
  pill(d) { d.E(7.5, 7.5, 5.4, 5.4, 'R'); d.E(5.4, 5.2, 1.4, 1.1, 'R3'); d.A(8, 8, 2.6, -30, 190, 1, 'Y2'); d.star(13, 2, 'Y3'); d.px(2, 13, 'Y2'); },
  poison(d) { d.B(5, 9, 6, 5, 'P', 1); d.E(7.5, 6.5, 5, 4.6, 'P'); d.E(5.4, 7, 1.3, 1.5, 'Z0'); d.E(9.6, 7, 1.3, 1.5, 'Z0'); d.rect(7, 10, 2, 1, 'P0'); d.rect(6, 12, 1, 2, 'P0'); d.rect(9, 12, 1, 2, 'P0'); d.px(5, 6, 'G2'); d.px(9, 6, 'G2'); d.px(1, 11, 'G1'); d.px(14, 3, 'G2'); },
  pot(d) { d.E(7.5, 10, 5.4, 4, 'N'); d.B(1, 7, 14, 2, 'N!'); d.E(7.5, 6.4, 4.6, 1.2, 'O'); d.px(6, 6, 'Y3'); for (const [x, y] of [[4, 2], [8, 1], [11, 2]]) { d.px(x, y, 'F2'); d.px(x + 1, y + 1, 'F2'); d.px(x, y + 2, 'F1'); } },
  gem(d) { d.P([[4, 2], [12, 2], [15, 6.5], [8, 15], [1, 6.5]], 'B'); d.P([[4, 2], [12, 2], [15, 6.5], [1, 6.5]], 'C'); d.P([[5.6, 7], [10.4, 7], [8, 13.6]], 'C'); d.px(5, 4, 'C3'); d.px(4, 5, 'C3'); },
  hammer(d) { d.S(3, 13, 9, 7, 1.8, 'W'); d.P([[5, 5.5], [9.5, 1], [15, 6.5], [10.5, 11]], 'N!'); d.P([[5, 5.5], [9.5, 1], [11, 2.5], [6.5, 7]], 'L'); },
  anvil(d) { d.B(3, 11, 10, 3, 'N'); d.B(6, 8, 4, 4, 'N'); d.M(['....LLLLLLLL..', 'LLLLLLLLLLLLL.', '.LLLLLLLLLLL..', '..LLLLLLLLL...', '....LLLLLL....'], 1, 4); d.px(9, 1, 'Y2'); d.px(12, 2, 'O2'); d.px(6, 2, 'O2'); },
  brush(d) { d.S(13.5, 1.5, 8.5, 6.5, 2, 'W'); d.S(6.8, 6.4, 9, 8.6, 1.2, 'Y!'); d.P([[6.5, 7], [9, 9.5], [6, 13], [1.5, 14.5], [3, 10]], 'F'); d.P([[3.4, 10.6], [5.6, 12.6], [1.5, 14.5]], 'Z'); d.rect(9, 14, 5, 1, 'R1'); d.rect(8, 13, 3, 1, 'R1'); },
  talisman(d) { d.B(4, 1, 8, 14, 'Y'); d.rect(5, 3, 6, 1, 'R1'); d.rect(7, 2, 2, 5, 'R1'); d.rect(5, 6, 6, 1, 'R1'); d.line(6, 8, 9, 11, 'R1'); d.line(9, 8, 6, 11, 'R1'); d.rect(6, 13, 4, 1, 'R1'); },
  needle(d) { d.S(4, 13, 12, 3, 1.6, 'L'); d.px(12, 3, 'Z0'); d.px(11, 4, 'Z0'); d.A(8.5, 6.5, 5.4, 300, 455, 1.4, 'R'); d.S(8, 12, 9.5, 12.5, 1.4, 'R'); },
  boot(d) { d.M(['.KKKKKK...', '.KKKKKK...', '.KKKKKK...', '.KKKKKK...', '.KKKKKK...', '.KKKKKKK..', '.KKKKKKKKK', '.KKKKKKKKK', '.KKKKKKKKK'], 3, 4); d.B(3, 2, 8, 3, 'F!'); d.B(4, 12, 10, 2, 'w'); d.rect(5, 9, 4, 1, 'Y1'); },
  wind(d) { d.S(2,4,9,4,2,'C'); d.A(9.5,3.6,2,-120,60,1.8,'C'); d.S(1,8,11,8,2,'F'); d.A(12,6.6,2,-130,80,1.8,'F'); d.S(4,12,9,12,2,'C'); d.A(9.5,12.6,1.9,-80,120,1.8,'C'); },
  pack(d) { d.B(3, 1, 10, 4, 'B', 1); d.rect(5, 2, 1, 3, 'Y1'); d.rect(10, 2, 1, 3, 'Y1'); d.B(2, 5, 12, 9, 'K', 2); d.B(3, 5, 10, 4, 'W!', 1); d.B(7, 8, 2, 3, 'Y!', 0); d.B(5, 11, 6, 3, 'K!', 0); },
  coin(d) { d.E(9.5, 5.5, 4, 4, 'Y'); d.E(6, 9, 5, 5, 'Y!'); d.A(6, 9, 3.6, 0, 360, 1, 'Y0'); d.rect(5, 8, 3, 3, 'Z0'); },
  scale(d) { d.S(7.5, 2, 7.5, 12, 1, 'W'); d.B(4, 12, 8, 2, 'W'); d.S(2, 4, 13, 4, 1, 'Y'); d.E(7.5, 2, 1, 1, 'Y'); for (const x of [2.5, 12.5]) { d.line(x, 5, x - 2, 8, 'Y0'); d.line(x, 5, x + 2, 8, 'Y0'); d.M(['LLLLL', '.LLL.'], x - 2.5, 9); } d.rect(2, 8, 2, 1, 'Y2'); },
  scroll(d) { d.B(3, 3, 10, 10, 'F', 0); d.B(1, 2, 3, 12, 'R', 1); d.B(12, 2, 3, 12, 'R', 1); for (const y of [5, 7, 9]) d.rect(5, y, 6, 1, 'k0'); d.rect(5, 11, 3, 1, 'k0'); },
  mouth(d) { d.P([[4, 10], [9, 10], [4, 15]], 'F'); d.B(1, 1, 14, 10, 'F', 2); d.E(7.5, 6, 4.4, 2.8, 'R'); d.M(['.FFFFF.', 'ZZZZZZZ', '.ZEEEZ.'], 4, 5); },
  hand(d) { d.B(4, 6, 9, 7, 'S', 2); for (const [x, y] of [[4, 3], [6, 1], [8, 1], [10, 3]]) d.B(x, y, 2, 7, 'S', 0); d.S(13, 9, 14, 7, 1.4, 'S'); for (const [x, y] of [[4, 2], [5, 2], [6, 0], [7, 0], [8, 0], [9, 0], [10, 2], [11, 2]]) d.px(x, y, null); d.rect(5, 9, 4, 1, 'S0'); d.B(4, 13, 8, 2, 'B', 0); },
  key(d) { d.S(7, 7, 13, 13, 1.8, 'Y'); d.S(10, 13, 11.5, 11.5, 1.4, 'Y'); d.A(5, 5, 2.8, 0, 360, 2, 'Y'); d.rect(4, 4, 2, 2, null); },
  mask(d) { d.E(7.5, 8, 6, 6, 'Z'); d.S(12, 12, 14, 14, 2, 'Z'); d.B(3, 6, 10, 4, 'S!', 1); d.rect(5, 7, 1, 2, 'Z0'); d.rect(10, 7, 1, 2, 'Z0'); d.rect(4, 6, 3, 1, 'Z0'); d.rect(9, 6, 3, 1, 'Z0'); },
  pray(d) { d.A(7.5, 7.5, 6.2, 150, 390, 1.6, 'Y'); d.P([[7.5, 2], [10, 7], [11, 12], [7.5, 12]], 'S'); d.P([[8, 2], [5.5, 7], [4.5, 12], [8, 12]], 'S'); d.rect(7, 4, 1, 8, 'S0'); d.B(3, 12, 10, 3, 'O', 1); },
  curse(d) { d.E(7.5, 7.5, 6, 6, 'P'); d.E(7.5, 7.5, 4.2, 4.2, 'Z'); d.E(7.5, 7.5, 3.4, 2, 'Y'); d.rect(7, 6, 2, 4, 'R1'); for (const [x, y] of [[7, 0], [8, 0], [0, 7], [15, 7], [7, 15], [8, 15]]) d.px(x, y, 'P2'); },
  blood(d) { d.drop(7.5, 9.5, 4.6, 'R'); d.A(7.5, 9.5, 2.8, 100, 170, 1.2, 'R3'); },
  heart(d) { d.heart(7.5, 7.5, 'R'); },
  wall(d) { d.B(1,2,14,12,'k0',0); for (const [x,y,w] of [[1,2,6],[8,2,7],[1,6,3],[5,6,6],[12,6,3],[1,10,6],[8,10,7]]) d.B(x,y,w,3,'c',0); d.rect(1,13,14,1,'k1'); },
  snow(d) { for (const a of [0, 60, 120]) { const t = a * Math.PI / 180, x = 6 * Math.sin(t), y = 6 * Math.cos(t); d.S(7.5 - x, 7.5 - y, 7.5 + x, 7.5 + y, 1.2, 'C'); } for (const [x, y] of [[5, 3], [10, 3], [2, 7], [13, 7], [5, 12], [10, 12]]) d.px(x, y, 'C2'); d.E(7.5, 7.5, 1.4, 1.4, 'F'); },
  moon(d) { d.moon(7, 8, 'Y'); d.star(12, 4, 'Y3'); d.px(13, 11, 'Y2'); },
  // 熟練專用（武藝四項的兵器）
  sword(d) { d.B(7, 1, 3, 10, 'L', 1); d.B(3, 10, 11, 2, 'Y!'); d.B(7, 12, 3, 2, 'W', 0); d.rect(7, 14, 3, 1, 'Y1'); },
  spear(d) { d.B(8, 7, 2, 8, 'W', 0); d.P([[9, 0], [12, 4], [9, 8], [6, 4]], 'L!'); d.P([[5, 7], [13, 7], [11, 10], [9, 8.6], [7, 10]], 'R!'); },
  axe(d) { d.S(4, 13.5, 10.5, 3, 1.8, 'W'); d.P([[8, 1], [13, 1.5], [15, 6], [13, 10], [10.5, 8], [7, 5.5]], 'L!'); d.S(8.5, 4, 10.5, 6, 1.6, 'N'); },
  bow(d) { d.line(4, 2, 4, 13, 'F2'); d.A(2, 7.5, 7.6, -55, 55, 2.4, 'W'); d.S(1, 7.5, 11, 7.5, 1, 'F'); d.P([[12, 4.5], [16, 8], [12, 11.5]], 'L!'); }
};
// 31 項熟練 → 圖樣（沒列的退回刀劍）
const WB_PROF_ART = { dao: 'sword', qiang: 'spear', fu: 'axe', gong: 'bow', quan: 'fist', dun: 'shield', shan: 'dodge', qing: 'armor_l', zhong: 'armor_h',
  cai: 'herb', kuang: 'pick', zong: 'track', bo: 'knife', ying: 'tent', tanyou: 'lamp', diao: 'fish', nong: 'sprout',
  yao: 'flask', peng: 'pot', jian: 'gem', duan: 'anvil', zhifu: 'talisman', zhipi: 'hide',
  jiao: 'boot', fuz: 'pack', yi: 'scale', tan: 'ear', shuo: 'mouth', tou: 'hand', zhufa: 'pray', zhoufa: 'curse' };
// 底牌的顏色：[底, 邊, 亮邊]
const WB_GRP_C = { wu: ['#4a1f1a', '#c0503f', '#e88a6a'], ye: ['#1d3a24', '#5fa04e', '#9ad07a'], gong: ['#41301a', '#c8903a', '#f0c070'], xing: ['#1a2c46', '#5a92d0', '#9ac4f0'], shu: ['#30204a', '#9a70d8', '#c8a8f4'] };
const WB_CV = new Map(), WB_URL = new Map();
// 照筆畫好一張 n×n 的圖，透明格只要上下左右有顏色就描深色外框
function wbDraw(f, n = 16) {
  const d = wbPen(n); f(d);
  const px = d.px_, [c, g] = mkc(n, n), at = (x, y) => x >= 0 && x < n && y >= 0 && y < n && px[y * n + x];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const k = at(x, y) || ((at(x + 1, y) || at(x - 1, y) || at(x, y + 1) || at(x, y - 1)) && WB_OUT); if (k) { g.fillStyle = k; g.fillRect(x, y, 1, 1); } }
  return c;
}
function wbArt(name) {
  if (!WB_CV.has(name)) { if (!WB_ART[name]) return null; WB_CV.set(name, wbDraw(WB_ART[name])); }
  return WB_CV.get(name);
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
