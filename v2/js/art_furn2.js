'use strict';
/* V2-9N 家具、罈缸籃桶箱、特殊店的陳設：六鎮各用自己的料，同一種家具好幾個樣子。
 * 物件、佔的格、擋不擋路、圖的大小與錨點都不變：同一個物件後面多接「鎮 × 樣子」的變體，畫的時候照地圖挑。
 *   YN_K[鎮]      一座鎮的料：W 主木、D 深木、C 四色布、J 三種釉、M 金屬、BK 磚、st 做工（腳、檯面、門板的樣子跟著它走）
 *   YN[物件]      { n 幾個樣子, ms, sn 冬天積雪, fn(g, 第幾個, 第幾格) }；沒寫 fn 的用原來的畫法，換料重畫一次
 *   ynKit(鎮)     六鎮以外的圖照大區借鄰近那座鎮的料；沒有大區的用 oth
 * 貨架、櫃台、桌上與桶箱裡擺什麼照舊由 art_goods2.js 排，這裡只管擺在什麼上面。第一次用到才畫；warm() 進圖後趁空先畫好這張圖用得到的。 */

/* ---------- 六鎮的料 ---------- */
const ynMat = (st, W, D, C, J, M, BK) => ({ st, W: ramp(W), D: ramp(D), C: C.map(c => ramp(c)), J: J.map(c => ramp(c)), M: ramp(M), BK: BK && ramp(BK) });
const YN_K = {
  oth: ynMat('oth', '#bd8650', '#9a6844', ['#4a86c8', '#c8483a', '#5a9a52', '#8a6ab0'], ['#b86238', '#7f9f98', '#8a5236'], '#d8a848'),
  wild: ynMat('wild', '#c48a58', '#a4664a', ['#c8543c', '#4a86b8', '#e0a040', '#6c9a58'], ['#c86e48', '#a49aa6', '#8c5038'], '#d0a050', '#a86450'),
  guandao: ynMat('guandao', '#96684e', '#6c5048', ['#44709c', '#ac483e', '#4c8c84', '#7c6aa4'], ['#4c7488', '#7c5c50', '#5c8c90'], '#a8b4c4', '#7c8c98'),
  zhenxi: ynMat('zhenxi', '#d09e60', '#a87244', ['#dc9a3c', '#b8503a', '#84904c', '#4a86a0'], ['#d89c60', '#b87048', '#c8b088'], '#c88850', '#c49a6c'),
  zhenbei: ynMat('zhenbei', '#a27e6a', '#7c869e', ['#4a6cb4', '#a43e4a', '#4e94a4', '#7e6cb0'], ['#6a7ca0', '#94b4c4', '#5a5c78'], '#b8c4d4', '#808aa2'),
  zhendong: ynMat('zhendong', '#c8b868', '#8c9c5c', ['#46a090', '#6a9cd4', '#e898a8', '#90b860'], ['#eef0ec', '#8cc8ac', '#6a98cc'], '#d8b050', '#a4b4ac'),
  zhennan: ynMat('zhennan', '#c0603e', '#90382c', ['#eca430', '#d44838', '#389c84', '#c85c94'], ['#3c9c88', '#d8783e', '#e4ac3c'], '#f0c048', '#c4583e')
};
const YN_TOWNS = ['oth', 'wild', 'guandao', 'zhenxi', 'zhenbei', 'zhendong', 'zhennan'];
const YN_REG = { nanshan: 'zhennan', dongshan: 'zhendong', beishan: 'zhenbei' }, YN_NEAR = { fuzhao: 'wild', xibei: 'zhenxi', xikou: 'zhenxi', front: 'zhenxi' };
const ynKit = (m) => (YN_TOWNS.includes(m) ? m : YN_NEAR[m] || YN_REG[(MAPS[m] || {}).region] || 'oth');
const YN_CR = ramp('#f0e4cc'), YN_ROPE = ramp('#e0c078'), YN_RAT = ramp('#e4bc70');
let YNK = YN_K.oth;
// 用某座鎮的料畫：原來的畫法讀的是 DDT、CCT 的木、竹籃、布袋、磚色，畫的時候借換，畫完還回去
function ynWith(t, fn) {
  const K0 = YNK, k = YNK = YN_K[t], back = []; const sw = (T, n, v) => { back.push([T, n, T[n]]); T[n] = v; };
  if (t !== 'oth') { sw(DDT, 'wb', k.W); sw(DDT, 'wh', k.st === 'guandao' ? ramp('#ac7e60') : k.W); sw(CCT, 'wd', k.D); sw(DDT, 'lq', k.st === 'zhennan' ? k.D : DDT.lq); sw(DDT, 'po', k.J[0]); sw(DDT, 'py', k.J[2]); if (k.st === 'zhennan') { sw(DDT, 'st', YN_RAT); sw(DDT, 'sk', YN_RAT); } }
  try { return fn(); } finally { YNK = K0; for (const [T, n, v] of back) T[n] = v; }
}
// 把畫好的圖裡某幾個顏色換掉（爐灶的磚色寫死在 art.js 裡）
function ynRecol(g, from, to) {
  const c = g.canvas, im = g.getImageData(0, 0, c.width, c.height), d = im.data, n = (h) => parseInt(h.slice(1), 16), M = new Map(from.map((h, i) => [n(h), n(to[i])]));
  for (let i = 0; i < d.length; i += 4) { const v = M.get(d[i] << 16 | d[i + 1] << 8 | d[i + 2]); if (d[i + 3] && v !== undefined) { d[i] = v >> 16; d[i + 1] = v >> 8 & 255; d[i + 2] = v & 255; } }
  g.putImageData(im, 0, 0);
}

/* ---------- 各鎮的做工：腳、檯面、門板 ---------- */
// 腳：x 是兩像素寬的左邊；in 1 右腳、-1 左腳（外撇的方向）
function ynLeg(q, x, y, h, o = 0) {
  const W = YNK.W, b = y + h;
  switch (YNK.st) {
    case 'wild': ddLeg(q, x, y, h - 2, W); R(q, YNK.BK[3], x - (o < 0 ? 1 : 0), b - 2, 3, 1); R(q, YNK.BK[1], x - (o < 0 ? 1 : 0), b - 1, 3, 1); return;
    case 'guandao': ddLeg(q, x, y, h, YNK.D); R(q, YNK.M[3], x, b - 2, 1, 1); R(q, YNK.M[1], x + 1, b - 2, 1, 1); return;
    case 'zhenxi': R(q, W[4], x - (o < 0 ? 1 : 0), y, 1, h); R(q, W[3], x + (o < 0 ? 0 : 1), y, 1, h); R(q, W[1], x + (o < 0 ? 1 : 2), y, 1, h); return;
    case 'zhenbei': ddLeg(q, x, y, h - 2, W); R(q, YNK.D[4], x - (o < 0 ? 1 : 0), b - 2, 3, 1); R(q, YNK.D[2], x - (o < 0 ? 1 : 0), b - 1, 3, 1); return;
    case 'zhendong': R(q, W[4], x, y, 1, h); R(q, W[2], x + 1, y, 1, h); for (let j = 1; j < h; j += 3) R(q, YNK.D[1], x, y + j, 2, 1); return;
    case 'zhennan': ddLeg(q, x, y, h - 1, W); R(q, YNK.M[4], x + o, b - 2, 2, 1); R(q, YNK.M[2], x + o, b - 1, 2, 1); return;
    default: ddLeg(q, x, y, h, W);
  }
}
// 檯面：上緣亮、面、前緣厚度。c 不給就用那座鎮的樣子
function ynTop(q, x, y, w, h) {
  const W = YNK.W, D = YNK.D, f = y + h - 3;
  ddBox(q, x, y, w, h, W, 2); R(q, W[4], x + 2, y, w - 4, 1); R(q, W[3], x + 1, y + 1, w - 2, h - 4); R(q, W[2], x + 1, f, w - 2, 1); R(q, W[1], x + 1, f + 1, w - 2, 1); R(q, W[0], x + 2, f + 2, w - 4, 1);
  switch (YNK.st) {
    case 'wild': R(q, W[2], x + 1, y + 2, w - 2, 1); R(q, W[2], x + (w >> 1), y + 1, 1, 1); for (const a of [x + 2, x + w - 3]) R(q, YNK.M[4], a, f + 1, 1, 1); break;
    case 'guandao': for (const a of [x + 1, x + w - 3]) { R(q, YNK.M[3], a, f, 2, 1); R(q, YNK.M[1], a, f + 1, 2, 1); } R(q, W[2], x + 3, y + 2, w - 7, 1); break;
    case 'zhenxi': R(q, W[1], x + 1, y + 2, w - 2, 1); R(q, W[4], x + 2, y + 3, w - 4, 1); for (const a of [x + 3, x + w - 5]) { R(q, YN_ROPE[4], a, f, 2, 1); R(q, YN_ROPE[2], a, f + 1, 2, 1); } break;
    case 'zhenbei': R(q, YN_CR[4], x + 2, y, w - 4, 1); R(q, YN_CR[3], x + 1, y + 1, w - 2, h - 4); R(q, YN_CR[2], x + 1, f, w - 2, 1); for (let i = 0; i < w - 2; i++) { R(q, (i & 3) === 1 ? YNK.C[0][3] : YNK.C[0][2], x + 1 + i, f, 1, 1); if (i % 4 < 3) R(q, YN_CR[i % 4 === 1 ? 4 : 3], x + 1 + i, f + 1, 1, 1); } break;
    case 'zhendong': for (let j = 1; j < h - 3; j += 2) R(q, W[2], x + 1, y + j + 1, w - 2, 1); for (const a of [x + 4, x + w - 5]) R(q, D[2], a, y + 1, 1, h - 3); R(q, D[1], x + 1, f + 1, w - 2, 1); break;
    case 'zhennan': for (let j = 1; j < h - 3; j++) for (let i = 2; i < w - 2; i++) R(q, YN_RAT[(i + j) & 1 ? 3 : (i >> 1) + j & 1 ? 4 : 2], x + i, y + j, 1, 1); for (const a of [x + 1, x + w - 3]) R(q, YNK.M[4], a, f, 2, 1); break;
    default: R(q, W[2], x + 3, y + 2, Math.max(2, w * .3 | 0), 1);
  }
}
// 立著的板面（櫃門、抽屜、箱身）
function ynPanel(q, x, y, w, h) {
  const W = YNK.W, D = YNK.D; ddBox(q, x, y, w, h, D, 0); R(q, D[3], x + 1, y + 1, w - 2, 1);
  switch (YNK.st) {
    case 'wild': for (let i = 3; i < w - 1; i += 4) R(q, D[1], x + i, y + 1, 1, h - 2); break;
    case 'guandao': R(q, YNK.M[2], x, y, 2, 1); R(q, YNK.M[2], x, y, 1, 2); R(q, YNK.M[1], x + w - 2, y + h - 1, 2, 1); R(q, YNK.M[1], x + w - 1, y + h - 2, 1, 2); break;
    case 'zhenxi': ddBox(q, x, y, w, h, W, 0); R(q, W[3], x + 1, y + 1, w - 2, 1); for (let j = 3; j < h - 1; j += 3) R(q, W[1], x + 1, y + j, w - 2, 1); break;
    case 'zhenbei': ddBox(q, x, y, w, h, W, 0); R(q, W[3], x + 1, y + 1, w - 2, 1); break;
    case 'zhendong': for (let i = 0; i < w; i++) { R(q, W[[4, 3, 1][i % 3]], x + i, y, 1, h); } R(q, YNK.D[2], x, y + (h >> 1), w, 1); break;
    case 'zhennan': for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) R(q, YN_RAT[(i + j) & 1 ? 3 : (i >> 1) + (j >> 1) & 1 ? 2 : 4], x + i, y + j, 1, 1); break;
    default:
  }
}
// 布面的花樣：一座鎮一種，a 底、b 花
function ynPrint(q, x, y, w, h, A, B, v = 0) {
  R(q, A[2], x, y, w, h); R(q, A[3], x, y, Math.max(1, w >> 2), h); R(q, A[1], x + w - 1, y, 1, h);
  const dot = (i, j, c) => { if (i >= 0 && j >= 0 && i < w && j < h) R(q, c, x + i, y + j, 1, 1); };
  switch (YNK.st) {
    case 'wild': for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if ((i >> 2) + (j + 1 >> 2) + v & 1) dot(i, j, (i & 3) === 0 ? B[4] : B[3]); break;
    case 'guandao': for (let j = 1; j < h; j += 4) for (let i = 0; i < w; i++) dot(i, j + [1, 0, 0, 1][(i + (j >> 2) * 2) & 3], B[4]); break;
    case 'zhenxi': for (let j = 1; j < h; j += 4) { R(q, B[3], x, y + j, w, 1); for (let i = v & 1; i < w; i += 2) dot(i, j + 1, YN_CR[4]); } break;
    case 'zhenbei': for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const d = Math.abs((i + 1) % 8 - 4) + Math.abs((j + 2) % 8 - 4); if (d === 3) dot(i, j, YN_CR[4]); else if (d === 0) dot(i, j, B[4]); } break;
    case 'zhendong': for (const [a, b] of [[2, 1], [9, 4], [4, 8], [10, 11]]) { for (const [i, j] of [[1, 0], [0, 1], [2, 1], [1, 2]]) dot(a + i, b + j, YN_CR[4]); dot(a + 1, b + 1, YNK.M[4]); dot(a + 3, b + 2, B[3]); } break;
    case 'zhennan': for (const [a, b] of [[4, 2], [10, 6], [2, 8]]) for (let j = -2; j < 3; j++) for (let i = -2; i < 3; i++) { const d = i * i + j * j; if (d > 2 && d < 6) dot(a + i, b + j, YNK.M[3]); else if (!d) dot(a + i, b + j, YNK.M[4]); } break;
    default: for (const [a, b] of [[2, 3], [8, 6], [3, 9]]) { for (const [i, j] of [[1, 0], [0, 1], [2, 1], [1, 2]]) dot(a + i, b + j, YN_CR[4]); dot(a + 1, b + 1, DDT.yl[3]); }
  }
}
// 籃：圓底、粗編、一圈亮邊
function ynBask(q, x, y, w, h, T = DDT.sk) {
  for (let j = 0; j < h; j++) { const e = j > h - 3 ? j - h + 3 : 0, a = x + e, b = w - e * 2; for (let i = 0; i < b; i++) { const m = (i + e >> 1) + (j >> 1) & 1, u = i / b; R(q, T[Math.max(0, (m ? 3 : 2) + (u < .2 ? 1 : u > .8 ? -1 : 0))], a + i, y + j, 1, 1); } }
  R(q, T[4], x, y, w - 1, 1); R(q, T[2], x + w - 1, y, 1, 1); R(q, T[1], x, y + 1, w, 1);
}
// 罈缸：圓肚、釉從肩上掛下來；一座鎮一種花。top：cloth 紅布封、water、lid、greens、open
function ynJar(g, cx, by, w, h, T, top, deco = 1) {
  const p = [], x = Math.round(cx - w / 2), y = by - h;
  for (let j = 0; j < h; j++) { const u = j / (h - 1); p.push(Math.max(4, Math.round(w * (u < .5 ? .74 + .26 * Math.sin(u * Math.PI) : .66 + .34 * Math.sin(u * Math.PI)) / 2) * 2 - (w & 1 ? 1 : 0))); }
  const mw = p[0];
  ccL(g, (q) => { ddPot(q, cx, y, p, T); R(q, T[4], Math.round(cx - mw / 2), y, mw - 1, 1); });
  // 上半截的釉亮一階，邊往下滴
  for (let j = 1; j < (h >> 1); j++) for (let i = 0; i < p[j]; i++) { const a = Math.round(cx - p[j] / 2) + i, end = (h >> 1) - 1 + (i % 4 === 1 ? 1 : 0) - (i % 4 === 3 ? 1 : 0); if (j < end && i > 0 && i < p[j] * .55) R(g, T[i < 2 || j === 1 ? 3 : 4], a, y + j, 1, 1); }
  const m = y + (h >> 1), bw = p[h >> 1], bx = Math.round(cx - bw / 2);
  if (deco && h > 6) switch (YNK.st) {
    case 'wild': R(g, T[0], bx + 1, m, bw - 2, 1); break;
    case 'guandao': for (let i = 1; i < bw - 1; i++) R(g, YN_CR[3], bx + i, m + ((i >> 1) & 1), 1, 1); break;
    case 'zhenxi': for (let i = 1; i < bw - 1; i++) R(g, i & 1 ? '#8a4030' : YN_CR[4], bx + i, m, 1, 1); break;
    case 'zhenbei': for (let i = 1; i < bw - 1; i++) if (i % 3 === 1) { R(g, '#f0f8ff', bx + i, m, 1, 1); R(g, T[4], bx + i, m + 1, 1, 1); } break;
    case 'zhendong': { const B = T === YNK.J[0] ? DDT.bl : YN_CR; for (let i = 1; i < bw - 1; i++) if (i % 4 !== 3) R(g, B[i % 4 === 1 ? 2 : 3], bx + i, m + (i % 4 === 1 ? 0 : 1), 1, 1); break; }
    case 'zhennan': R(g, YNK.M[3], bx + 1, m, bw - 2, 1); for (let i = 2; i < bw - 1; i += 2) R(g, YNK.M[4], bx + i, m + 1, 1, 1); break;
    default: R(g, T[1], bx + 1, m, bw - 2, 1);
  }
  const tx = Math.round(cx - mw / 2);
  if (top === 'cloth') ccL(g, (q) => { R(q, CCT.rd[3], tx, y - 2, mw, 2); R(q, CCT.rd[4], tx + 1, y - 2, 2, 1); R(q, CCT.rd[2], tx - (w > 8 ? 1 : 0), y, mw + (w > 8 ? 2 : 0), 1); R(q, YN_ROPE[3], tx, y + 1, mw, 1); });
  if (top === 'lid') ccL(g, (q) => { R(q, YNK.W[4], tx - 1, y - 2, mw + 2, 1); R(q, YNK.W[2], tx - 1, y - 1, mw + 2, 1); R(q, YNK.W[3], Math.round(cx) - 1, y - 3, 2, 1); });
  if (top === 'water') { R(g, '#2c6a9c', tx + 1, y + 1, mw - 2, 2); R(g, '#62b0e0', tx + 1, y + 1, mw - 4, 1); R(g, '#e4f6ff', tx + 2, y + 1, 2, 1); }
  if (top === 'open') R(g, T[0], tx + 1, y + 1, mw - 2, 1);
  if (top === 'greens') { ccL(g, (q) => { ddBall(q, cx - 3, y, 2.6, 2.2, YKT.grn); ddBall(q, cx + 3, y, 2.6, 2.2, YKT.grn); ddBall(q, cx, y - .8, 2.6, 2.2, YN_CR); }); R(g, T[4], tx, y + 1, mw, 1); }
}

/* ---------- 盆裡種的 ---------- */
const YN_PLANT = {
  bush: (g) => { ccL(g, (q) => ddLeaf(q, 8, 7.5, 6.2, DDT.gn, 0)); for (const [x, y] of [[4, 4], [9, 3], [7, 8], [11, 8]]) { R(g, DDT.gn[4], x, y, 2, 1); R(g, DDT.gn[1], x + 1, y + 1, 1, 1); } },
  bloom: (g) => { ccL(g, (q) => ddLeaf(q, 8, 8, 6, DDT.lf, 1)); for (const [x, y] of [[3, 4], [8, 2], [11, 6], [6, 8]]) ddFlower(g, x, y, YNK.C[YNK.st === 'zhennan' ? 1 : 2][3]); },
  pine: (g) => { ccL(g, (q) => { for (let j = 0; j < 9; j++) R(q, CCT.dk[j & 1 ? 2 : 3], 7 + [0, 1, 1, 2, 2, 1, 1, 0, 0][j], 5 + j, 2, 1); }); const T = ramp('#3e8a6a'); for (const [x, y, r] of [[4.5, 8, 3.4], [11.5, 5.8, 3.6], [7, 3, 3.4]]) ccL(g, (q) => ddBall(q, x, y, r, r * .6, T)); },
  plum: (g) => { ccL(g, (q) => { for (const [x, y, w, h] of [[7, 7, 2, 7], [5, 5, 2, 3], [3, 2, 2, 4], [9, 4, 2, 4], [11, 1, 2, 4], [6, 1, 1, 4]]) { R(q, CCT.dk[3], x, y, w, h); R(q, CCT.dk[1], x + w - 1, y, 1, h); } }); for (const [x, y] of [[1, 1], [5, -0], [11, 0], [9, 5], [3, 6], [12, 4]]) ddFlower(g, x, y, '#f4808c', '#fff0b0'); },
  bamboo: (g) => { const T = ramp('#7cb850'); ccL(g, (q) => { for (const [x, y] of [[4, 3], [8, 0], [11, 4]]) { R(q, T[4], x, y, 1, 14 - y); R(q, T[2], x + 1, y, 1, 14 - y); for (let j = y + 3; j < 13; j += 4) R(q, T[0], x, j, 2, 1); } }); ccL(g, (q) => ykS(q, 1, 9, ['......44.....', '..44.443..44.', '.4433....4433', '433.....433..', '...44........', '..443....44..', '.433....4433.'], T)); },
  orchid: (g) => { ccL(g, (q) => ykS(q, 1, 14, ['4....4....44..', '44...4...443..', '.44..43.443...', '..44.43443....', '...444343.....', '4...4443...44.', '444.4433.4443.', '..444433443...', '....44333.....'], DDT.gn)); for (const [x, y] of [[3, 2], [9, 0], [11, 5]]) ddFlower(g, x, y, '#fff4fa', '#f088a8'); },
  palm: (g) => { const T = ramp('#4cae5c'); ccL(g, (q) => { ccCyl(q, 7, 6, 2, 8, CCT.wd); }); ccL(g, (q) => ykS(q, 0, 10, ['...444....444...', '.44443344443344.', '4443333443333334', '443..34443...333', '43..3444433...33', '3..34433.433...3', '...443.....33...', '..443......433..', '..43........33..'], T)); ccL(g, (q) => ddBall(q, 8, 7, 1.8, 1.8, DDT.og)); },
  aloe: (g) => { const T = ramp('#6cae7c'); ccL(g, (q) => ykS(q, 1, 14, ['......4.......', '..4...43...4..', '..43..43..43..', '..443.43.443..', '4..43443443..4', '43..444433..43', '.443.4443.443.', '..4434433443..', '...44444433...', '....444433....'], T)); R(g, YKC.R, 7, 1, 2, 3); R(g, YKC.Y, 7, 3, 2, 1); }
};
const YN_PK = { oth: ['bush', 'bloom', 'orchid'], wild: ['bush', 'bloom', 'pine'], guandao: ['pine', 'bush', 'bamboo'], zhenxi: ['aloe', 'bloom', 'bush'], zhenbei: ['plum', 'pine', 'aloe'], zhendong: ['bamboo', 'orchid', 'pine'], zhennan: ['palm', 'bloom', 'orchid'] };

/* ---------- 桶、箱、麻袋、兵器架的身子；裡面裝的用 art_goods2.js 的 ---------- */
function ynKeg(g, y) {   // y：桶口；底在 15
  ccSh(g, 2, 15, 12); const W = YNK.W, h = 16 - y, H = YNK.st === 'zhenxi' || YNK.st === 'zhendong' ? YN_ROPE : YNK.st === 'zhennan' ? YNK.M : YNK.st === 'zhenbei' ? YNK.M : CCT.ir;
  ccL(g, (q) => { ddPot(q, 8, y, Array.from({ length: h }, (_, j) => j < 1 || j > h - 3 ? 12 : 14), W);
    if (YNK.st === 'zhendong') for (let i = 0; i < 14; i++) { if (i % 3 === 2) R(q, W[1], 1 + i, y + 1, 1, h - 3); } else for (const x of [4, 7, 11]) R(q, W[1], x, y + 1, 1, h - 2);
    ddHoop(q, 1, y + 2, 14, H); ddHoop(q, 1, 13, 14, H); if (YNK.st === 'zhenxi') { R(q, H[3], 1, y + 3, 14, 1); R(q, H[1], 1, 14, 14, 1); } R(q, W[4], 2, y, 11, 1); });
}
function ynKegOf(g, n) { ynKeg(g, 5); if (n !== 'wine') R(g, CCT.dk[0], 3, 5, 10, 1); ccL(g, YK_BARREL[n]); R(g, YNK.W[4], 2, 6, 11, 1); const L = YK_BLBL[n]; ccL(g, (q) => { R(q, '#fff2cc', 5, 8, 6, 5); }, YNK.W[0]); R(g, '#d8bc84', 5, 12, 6, 1); ykS(g, 8 - (L[0].length >> 1), 12, L.map(r => r.replace(/W/g, n === 'rice' ? 's' : 'W'))); }
function ynBoxBody(g, y) {   // 箱身，底在 14
  ccSh(g, 1, 13, 14); const W = YNK.W, D = YNK.D, h = 15 - y;
  ccL(g, (q) => { ddBox(q, 1, y, 14, h, W, 1); R(q, W[4], 1, y, 13, 1);
    switch (YNK.st) {
      case 'wild': R(q, W[1], 2, y + (h >> 1), 12, 1); for (const x of [2, 12]) { R(q, W[4], x, y + 1, 1, h - 2); R(q, W[1], x + 1, y + 1, 1, h - 2); } for (const x of [2, 12]) for (const j of [y + 2, 12]) R(q, CCT.ir[1], x, j, 1, 1); break;
      case 'guandao': for (let j = y + 3; j < 13; j += 3) R(q, W[1], 2, j, 12, 1); for (const x of [3, 11]) { R(q, YNK.M[3], x, y, 1, h); R(q, YNK.M[1], x + 1, y, 1, h); } break;
      case 'zhenxi': for (let j = y + 1; j < 14; j += 3) { R(q, W[4], 2, j, 11, 1); R(q, W[1], 2, j + 2, 12, 1); } for (const x of [4, 10]) { R(q, YN_ROPE[4], x, y, 1, h); R(q, YN_ROPE[2], x + 1, y, 1, h); } break;
      case 'zhenbei': R(q, W[1], 2, y + (h >> 1), 12, 1); for (const [a, b] of [[1, y], [12, y], [1, 12], [12, 12]]) { R(q, YNK.M[3], a, b, 3, 1); R(q, YNK.M[1], a, b + 1, 3, 1); } break;
      case 'zhendong': for (let j = y + 1; j < 14; j++) for (let i = 2; i < 14; i++) R(q, W[(i >> 1) + (j >> 1) & 1 ? 3 : 2], i, j, 1, 1); R(q, D[2], 1, y + 1, 14, 1); R(q, D[3], 1, 13, 14, 1); break;
      case 'zhennan': for (let j = y + 1; j < 14; j++) for (let i = 3; i < 13; i++) R(q, YN_RAT[(i + j) & 1 ? 3 : (i >> 1) + (j >> 1) & 1 ? 2 : 4], i, j, 1, 1); for (const x of [1, 13]) { R(q, W[3], x, y, 1, h); R(q, W[1], x + 1, y, 1, h); } R(q, YNK.M[3], 1, y + 1, 14, 1); break;
      default: R(q, W[1], 2, y + (h >> 1), 12, 1); for (const x of [2, 12]) { R(q, W[4], x, y + 1, 1, h - 2); R(q, W[1], x + 1, y + 1, 1, h - 2); }
    } });
}
const ynCrateOf = (g, n) => { ccSh(g, 1, 13, 14); R(g, OUT, 1, 6, 14, 1); ccL(g, YK_CRATE[n]); ynBoxBody(g, 6); };
function ynSacks(g, n) {
  const [T, m] = YK_SACK[n], S = YNK.st === 'zhenbei' ? ramp('#c4bcb0') : DDT.st, B = YNK.C[(n === 'rice' || n === 'salt') ? 0 : 1]; ccSh(g, 0, 15, 16);
  ccL(g, (q) => { ddPot(q, 11, 5, [5, 7, 9, 9, 10, 10, 10, 10, 9], S); R(q, S[4], 9, 2, 4, 1); R(q, S[3], 8, 3, 6, 1); R(q, B[2], 9, 4, 4, 1); R(q, B[3], 9, 4, 2, 1); });
  ccL(g, (q) => { ddPot(q, 6, 9, [10, 11, 11, 11, 11, 10, 8], S); ddBall(q, 6, 8, 4.8, 3.2, T); R(q, S[4], 1, 9, 10, 1); R(q, S[1], 1, 10, 10, 1); }); R(g, B[3], 1, 14, 9, 1); R(g, m, 4, 11, 4, 3); R(g, YKC.W, 5, 12, 2, 1);
}
function ynRackBody(g) {
  const W = YNK.W; ccSh(g, 0, 24, 16); ccL(g, (q) => { ddBox(q, 1, 3, 14, 21, YNK.D); R(q, '#46506a', 2, 5, 12, 17); R(q, '#343c52', 2, 5, 12, 2); R(q, W[3], 1, 13, 14, 1); R(q, W[1], 1, 14, 14, 1); });
}
function ynRackFr(g) {
  const W = YNK.W; ccL(g, (q) => { ddBox(q, 0, 2, 16, 3, W); R(q, W[4], 0, 2, 15, 1); ddBox(q, 0, 21, 16, 4, W); R(q, W[4], 0, 21, 15, 1); if (YNK.st === 'zhenxi' || YNK.st === 'zhendong') for (const x of [1, 13]) for (const y of [2, 21]) R(q, YN_ROPE[3], x, y, 2, 3); else if (YNK.st === 'zhenbei') { R(q, YN_CR[4], 0, 21, 16, 1); for (let i = 0; i < 16; i++) if (i % 4 < 3) R(q, YN_CR[3], i, 22, 1, 1); } else for (const x of [0, 14]) for (const y of [2, 21]) { R(q, YNK.M[4], x, y, 2, 1); R(q, YNK.M[2], x, y + 1, 2, 1); } });
}
const ynRackOf = (g, v) => { ynRackBody(g); YK_RACK[v](g); ynRackFr(g); };
const ynTbl = (g, f) => { ccSh(g, 1, 13, 14); ccL(g, (q) => { ynLeg(q, 2, 9, 6, -1); ynLeg(q, 12, 9, 6, 1); ynTop(q, 0, 4, 16, 7); }); if (f) ccL(g, f); };

/* ---------- 重畫的物件 ---------- */
const YN = {
  BED: { n: 4, fn(g, v) {
    const W = YNK.W, D = YNK.D, C = YNK.C[v % 4], B = YNK.C[(v + 1) % 4];
    ccL(g, (q) => { ddBox(q, 0, 3, 16, 17, W, 0); ddBox(q, 0, 0, 16, 6, W, 2);
      switch (YNK.st) {
        case 'wild': R(q, W[4], 2, 0, 12, 1); R(q, W[1], 5, 1, 1, 4); R(q, W[1], 10, 1, 1, 4); ddBall(q, 8, 2.4, 1.6, 1.6, YNK.C[0]); break;
        case 'guandao': for (const x of [0, 13]) { R(q, D[3], x, 0, 3, 6); R(q, D[1], x + 2, 0, 1, 6); R(q, YNK.M[4], x, 0, 2, 1); } R(q, D[2], 3, 1, 10, 2); R(q, YNK.M[3], 7, 1, 2, 2); break;
        case 'zhenxi': ccLog(q, 0, 0, 16, 3, W); for (const x of [2, 12]) { R(q, YN_ROPE[4], x, 0, 1, 3); R(q, YN_ROPE[2], x + 1, 0, 1, 3); } break;
        case 'zhenbei': R(q, YN_CR[3], 1, 0, 14, 3); R(q, YN_CR[4], 2, 0, 9, 1); for (let i = 1; i < 15; i += 3) R(q, YN_CR[4], i, 3, 2, 1); break;
        case 'zhendong': for (let i = 0; i < 16; i++) R(q, i % 3 === 2 ? D[1] : W[i % 3 ? 2 : 4], i, 1, 1, 4); R(q, D[3], 0, 0, 16, 1); R(q, D[1], 0, 3, 16, 1); break;
        case 'zhennan': R(q, YNK.M[4], 2, 0, 12, 1); for (let i = 2; i < 14; i++) R(q, YN_RAT[i & 1 ? 4 : 2], i, 1, 1, 3); ddBall(q, 8, 2, 2, 2, YNK.M); break;
        default: R(q, W[4], 2, 0, 12, 1); R(q, W[2], 3, 2, 10, 1);
      } });
    ccL(g, (q) => { ddBox(q, 3, 4, 10, 5, YN_CR, 1); R(q, '#ffffff', 4, 4, 8, 1); R(q, '#fffaf0', 4, 5, 5, 2); R(q, C[3], 4, 8, 8, 1); }, '#8a7484');
    R(g, OUT, 0, 9, 16, 11); ynPrint(g, 1, 9, 14, 9, C, B, v); R(g, YN_CR[4], 1, 9, 14, 1); R(g, YN_CR[3], 1, 10, 14, 1); R(g, C[1], 1, 11, 14, 1); if (YNK.st === 'zhenbei') for (let i = 1; i < 15; i += 3) { R(g, YN_CR[4], i, 11, 2, 1); }
    R(g, C[0], 1, 17, 14, 1); ccL(g, (q) => { R(q, W[4], 0, 18, 15, 1); R(q, W[2], 0, 19, 16, 1); if (YNK.st === 'zhennan' || YNK.st === 'guandao') for (const x of [0, 14]) R(q, YNK.M[3], x, 18, 2, 1); if (YNK.st === 'zhenxi') for (const x of [2, 13]) R(q, YN_ROPE[3], x, 18, 1, 2); });
  } },
  TABLE: { fn(g, v) { ynTbl(g, (q) => {
    if (v === 1) { ddBall(q, 6, 2.5, 2.6, 2.2, DDT.wt); ddPot(q, 6, 3, [8, 7, 5], YNK.J[0] === YNK.J[2] ? DDT.nb : YNK.J[2]); R(q, CCT.rd[3], 10, 3, 4, 1); R(q, CCT.rd[2], 11, 5, 3, 1); }
    if (v === 2) { ddPaper(q, 2, 3, 7, 5, 1); R(q, DDT.ink[1], 10, 5, 4, 2); R(q, DDT.ink[3], 10, 5, 3, 1); R(q, DDT.wh[3], 12, 1, 1, 3); R(q, CCT.rd[2], 12, 1, 1, 1); }
    if (v === 3) { ddTeapot(q, 3, 1, YNK.J[1]); ddCup(q, 11, 4); }
    if (v === 4) { ddPot(q, 5, 0, [2, 2, 4, 6, 6, 4], YNK.J[0]); R(q, CCT.rd[3], 4, 0, 2, 1); R(q, YN_CR[4], 4, 4, 2, 1); ddCup(q, 10, 4); }
    if (v === 0) { for (let i = 0; i < 6; i++) R(q, YNK.C[1][i & 1 ? 2 : 3], 5 + i, 4, 1, 5); R(q, YNK.C[1][1], 5, 9, 6, 1); R(q, YNK.M[4], 5, 8, 6, 1); }
  }); } },
  CHAIR: { n: 3, fn(g, v) {
    ccSh(g, 2, 10, 12); const W = YNK.W, C = YNK.C[v + 1];
    ccL(g, (q) => {
      if (YNK.st === 'zhendong') { ddPot(q, 8, 3, [10, 10, 10, 9, 9, 10, 10, 10], W); for (const x of [5, 8, 11]) R(q, YNK.D[2], x, 4, 1, 6); R(q, YNK.D[1], 3, 7, 10, 1); }
      else if (YNK.st === 'zhenxi') { ddPot(q, 8, 4, [12, 12, 12, 10, 10, 10, 10], YNK.D); }
      else { ynLeg(q, 3, 5, 6, -1); ynLeg(q, 11, 5, 6, 1); R(q, W[0], 5, 7, 6, 1); }
      ddBall(q, 8, 3.6, 6.2, 3, W); R(q, W[1], 3, 6, 10, 1);
    });
    if (YNK.st === 'zhenxi') { ddBall(g, 8, 3.5, 4.6, 2, DDT.sn); ddBall(g, 8, 3.5, 3.4, 1.5, W); R(g, W[1], 7, 3, 2, 1); }
    if (YNK.st === 'zhennan') for (let i = 4; i < 12; i++) for (let j = 2; j < 5; j++) R(g, YN_RAT[(i + j) & 1 ? 4 : 2], i, j, 1, 1);
    if (v || YNK.st === 'zhenbei') { const T = YNK.st === 'zhenbei' && !v ? YN_CR : C; ddBall(g, 8, 3.4, 4.8, 2.3, T); R(g, v === 2 ? YNK.M[4] : T[4], 7, 3, 2, 1); if (v === 1) { R(g, YN_CR[4], 5, 3, 1, 1); R(g, YN_CR[4], 10, 3, 1, 1); } }
  } },
  STOOL: { fn(g, v) {
    ccSh(g, 2, 13, 12); const W = YNK.W, C = [CCT.rd, DDT.bl, DDT.gn, DDT.yl][v % 4];
    ccL(g, (q) => { ynLeg(q, 3, 9, 6, -1); ynLeg(q, 11, 9, 6, 1); R(q, W[1], 5, 11, 6, 1); ddBall(q, 8, 8.4, 6.2, 3, W); }); ccL(g, (q) => { ddBall(q, 8, 6.8, 5.6, 2.8, C); R(q, C[0], 4, 9, 8, 1); }); R(g, YNK.M[4], 7, 6, 2, 1); R(g, C[4], 4, 5, 3, 1);
  } },
  BENCH: { n: 3, fn(g, v) {
    ccSh(g, 0, 10, 16); const W = YNK.W; ccL(g, (q) => { ynLeg(q, 2, 6, 5, -1); ynLeg(q, 12, 6, 5, 1); });
    R(g, OUT, 0, 1, 16, 7); R(g, W[4], 0, 2, 16, 1); R(g, W[3], 0, 3, 16, 2); R(g, W[2], 0, 5, 16, 1); R(g, W[1], 0, 6, 16, 1);
    if (YNK.st === 'zhendong') { R(g, W[2], 0, 3, 16, 1); for (const x of [3, 11]) R(g, YNK.D[2], x, 2, 1, 5); } else if (YNK.st === 'zhennan') { for (let i = 0; i < 16; i++) for (let j = 3; j < 5; j++) R(g, YN_RAT[(i + j) & 1 ? 4 : 2], i, j, 1, 1); } else if (YNK.st === 'zhenxi') { for (const x of [2, 12]) { R(g, YN_ROPE[4], x, 2, 1, 5); R(g, YN_ROPE[2], x + 1, 2, 1, 5); } } else if (YNK.st === 'guandao') for (const x of [1, 13]) { R(g, YNK.M[3], x, 5, 2, 1); R(g, YNK.M[1], x, 6, 2, 1); } else { R(g, W[2], 2, 3, 5, 1); R(g, W[2], 9, 4, 4, 1); }
    if (v || YNK.st === 'zhenbei') { const C = YNK.st === 'zhenbei' && !v ? YN_CR : YNK.C[v]; ccL(g, (q) => { ddBox(q, 4, 1, 8, 4, C, 1); R(q, C[4], 5, 1, 6, 1); R(q, C[1], 4, 5, 8, 1); }); R(g, YNK.st === 'zhenbei' && !v ? YNK.C[0][3] : YN_CR[4], 5, 3, 6, 1); if (v === 2) R(g, YNK.M[4], 7, 2, 2, 1); }
  } },
  CABINET: { n: 4, fn(g, v) {
    const W = YNK.W, D = YNK.D, M = YNK.M;
    if (v === 0) ccL(g, (q) => { ddPot(q, 11, 2, [4, 6, 6, 6], YNK.J[1]); R(q, CCT.rd[3], 9, 1, 4, 1); }); if (v === 0) ccL(g, (q) => { R(q, YNK.C[0][3], 2, 3, 4, 3); R(q, YN_CR[4], 2, 4, 4, 1); });
    if (v === 1) ccL(g, (q) => { [[YNK.C[1], 1, 4], [YNK.C[0], 2, 2]].forEach(([C, x, y]) => { R(q, C[3], 3 - x + 1, y, 11 - x, 2); R(q, C[4], 3 - x + 1, y, 4, 1); R(q, C[1], 13 - x, y, 1, 2); }); });
    if (v === 2) { ccL(g, (q) => { ynBask(q, 3, 2, 9, 4); }); ccL(g, (q) => { ddBall(q, 6, 1.6, 1.8, 1.6, YKT.org); ddBall(q, 9.5, 1.6, 1.8, 1.6, YKT.red); }); R(g, DDT.sk[4], 3, 3, 9, 1); }
    if (v === 3) ccL(g, (q) => { ddPot(q, 5, 1, [2, 2, 4, 4, 4], YNK.J[2]); ddPot(q, 11, 2, [4, 6, 6, 4], YNK.J[0]); });
    ccL(g, (q) => { ddBox(q, 0, 5, 16, 16, W, 1); R(q, W[4], 1, 5, 14, 1); R(q, W[3], 0, 6, 16, 1); R(q, W[1], 0, 7, 16, 1); R(q, W[0], 1, 20, 14, 1); });
    if (YNK.st === 'oth' || YNK.st === 'wild') { for (let r = 0; r < 3; r++) { const y = 8 + r * 4; R(g, OUT, 1, y - 1 + (r ? 0 : 1), 14, 1); ddBox(g, 1, y, 14, 3, r === 0 && YNK.st === 'wild' ? YNK.C[3] : D, 0); R(g, D[4], 2, y, 11, 1); R(g, OUT, 6, y + 1, 4, 1); R(g, M[4], 6, y, 4, 1); R(g, M[2], 7, y + 1, 2, 1); } R(g, OUT, 1, 19, 14, 1); }
    else if (YNK.st === 'zhenbei') { R(g, OUT, 1, 8, 14, 12); ynPrint(g, 2, 8, 12, 11, YNK.C[v & 1], YNK.C[1 - (v & 1)], v); R(g, YN_CR[4], 2, 8, 12, 1); for (let i = 2; i < 14; i++) if (i % 4 < 3) R(g, YN_CR[3], i, 18, 1, 1); R(g, YNK.C[v & 1][0], 7, 9, 2, 10); }
    else { R(g, OUT, 1, 8, 14, 12); for (const x of [2, 8]) ynPanel(g, x, 8, 6, 11); R(g, OUT, 8, 8, 1, 11);
      if (YNK.st === 'guandao') { for (const x of [1, 12]) for (const y of [9, 16]) { R(g, M[3], x, y, 3, 1); R(g, M[1], x, y + 1, 3, 1); } ccL(g, (q) => { ddBox(q, 6, 11, 5, 4, M, 1); }); R(g, OUT, 8, 12, 1, 2); }
      if (YNK.st === 'zhenxi') { for (const x of [4, 10]) { R(g, YNK.C[1][2], x, 10, 2, 5); R(g, YNK.C[0][3], x, 11, 2, 1); } for (const x of [6, 9]) { R(g, YN_ROPE[4], x, 12, 1, 3); } }
      if (YNK.st === 'zhendong') { for (const x of [3, 9]) { R(g, YNK.D[0], x, 10, 4, 6); ddPot(g, x + 2, 11, [2, 4, 4, 2], v & 1 ? YNK.J[1] : YNK.J[0]); R(g, YNK.J[2][2], x + 1, 13, 2, 1); R(g, YNK.W[3], x, 15, 4, 1); } }
      if (YNK.st === 'zhennan') { for (const x of [2, 13]) R(g, M[3], x, 8, 1, 11); ccL(g, (q) => { ddBall(q, 6, 13, 1.1, 1.1, M); ddBall(q, 11, 13, 1.1, 1.1, M); }); }
    }
  } },
  CHEST: { fn(g, v) {
    ccSh(g, 1, 12, 14); const W = v ? CCT.sl : YNK.W, T = v ? CCT.ws : YNK.st === 'zhenxi' || YNK.st === 'zhendong' ? DDT.br : YNK.M;
    ccL(g, (q) => { ddBox(q, 1, 7, 14, 7, W); ddBox(q, 0, 1, 16, 7, W, 3); R(q, W[4], 3, 1, 10, 1); R(q, W[3], 2, 2, 11, 3); R(q, W[2], 1, 5, 14, 1); R(q, W[0], 1, 8, 14, 1);
      for (const x of [2, 12]) { R(q, T[4], x, 2, 1, 5); R(q, T[2], x + 1, 2, 1, 5); R(q, T[3], x, 9, 1, 5); R(q, T[1], x + 1, 9, 1, 5); } R(q, T[3], 0, 7, 16, 1); R(q, T[4], 1, 7, 6, 1);
      if (!v) { if (YNK.st === 'zhennan') for (let i = 4; i < 12; i++) for (let j = 9; j < 13; j++) R(q, YN_RAT[(i + j) & 1 ? 4 : 2], i, j, 1, 1); else if (YNK.st === 'zhendong') for (let i = 4; i < 12; i += 2) R(q, YNK.D[2], i, 9, 1, 4); else R(q, W[1], 4, 11, 8, 1); if (YNK.st === 'zhenbei') { R(q, YN_CR[4], 5, 1, 6, 1); R(q, YN_CR[3], 5, 2, 6, 3); R(q, YNK.C[0][2], 5, 4, 6, 1); } } });
    ccL(g, (q) => { ddBox(q, 6, 6, 4, 5, DDT.br, 1); }); R(g, OUT, 7, 8, 2, 1); R(g, OUT, 7, 9, 1, 1); R(g, '#fff6c8', 7, 6, 1, 1); R(g, '#ffffff', 4, 3, 2, 1);
  } },
  POT: { n: 6, fn(g, v) {
    ccSh(g, 2, 19, 12); const a = v % 3, T = YNK.J[v < 3 ? a : (a + 1) % 3]; YN_PLANT[YN_PK[YNK.st][a]](g);
    ccL(g, (q) => { ddPot(q, 8, 13, [12, 12, 10, 10, 10, 8, 8, 6], T); R(q, T[4], 2, 13, 11, 1); R(q, T[1], 3, 15, 10, 1); });
    if (YNK.st === 'zhendong' && T === YNK.J[0]) { for (const x of [4, 7, 10]) R(g, DDT.bl[2], x, 17, 2, 1); } else if (YNK.st === 'zhennan') R(g, YNK.M[4], 3, 17, 9, 1); else if (YNK.st === 'zhenbei') { for (let i = 4; i < 12; i += 2) R(g, '#f0f8ff', i, 17, 1, 1); } else R(g, T[4], 4, 17, 3, 1);
  } },
  BARREL: { n: 4, fn(g, v) {
    ynKeg(g, 3); const W = YNK.W;
    if (v === 1) { R(g, OUT, 3, 3, 10, 3); R(g, '#2c6a9c', 3, 4, 10, 2); R(g, '#62b0e0', 3, 4, 8, 1); R(g, '#e4f6ff', 5, 4, 2, 1); ccL(g, (q) => { ccLog(q, 9, 0, 6, 1, DDT.wh); ddBox(q, 6, 1, 4, 3, DDT.wh); }); return; }
    ccL(g, (q) => { ddBall(q, 8, 4, 6.2, 2.6, W); R(q, W[4], 5, 2, 5, 1); }); R(g, W[1], 4, 5, 8, 1); R(g, W[2], 6, 3, 1, 2); R(g, W[2], 10, 3, 1, 2);
    if (v === 2) { ccL(g, (q) => { ddBox(q, 6, 9, 4, 3, YN_CR, 0); }); R(g, YKC.R, 7, 10, 2, 1); ccL(g, (q) => ddBall(q, 8, 2, 2, 1.6, YNK.J[0])); }
    if (v === 3) { ccL(g, (q) => { R(q, YNK.C[0][3], 3, 3, 10, 2); R(q, YNK.C[0][4], 4, 2, 7, 1); R(q, YNK.C[0][1], 3, 5, 10, 1); R(q, YN_ROPE[4], 2, 6, 12, 1); }); }
  } },
  CRATE: { n: 4, fn(g, v) {
    if (v === 1) { R(g, OUT, 1, 6, 14, 1); ccL(g, (q) => { ddBall(q, 4.5, 4.5, 2.8, 2.8, YKT.org); ddBall(q, 11.5, 4.5, 2.8, 2.8, YKT.org); ddBall(q, 8, 3.6, 2.8, 2.8, YKT.red); R(q, YKC.G, 8, 0, 2, 1); }); return ynBoxBody(g, 6); }
    ynBoxBody(g, 6); const W = YNK.W; ccL(g, (q) => { ddBox(q, 1, 2, 14, 5, W, 1); R(q, W[4], 2, 2, 12, 1); R(q, W[3], 2, 3, 12, 2); R(q, W[2], 2, 4, 12, 1); R(q, W[1], 1, 6, 14, 1); if (YNK.st === 'zhenxi') for (const x of [4, 10]) R(q, YN_ROPE[4], x, 2, 2, 5); if (YNK.st === 'guandao') for (const x of [3, 11]) { R(q, YNK.M[4], x, 2, 1, 5); R(q, YNK.M[2], x + 1, 2, 1, 5); } if (YNK.st === 'zhennan' || YNK.st === 'zhendong') R(q, YNK.D[2], 1, 6, 14, 1); });
    if (v === 2) { ccL(g, (q) => { R(q, YN_CR[4], 6, 5, 4, 6); R(q, YN_CR[2], 6, 10, 4, 1); }, YNK.W[0]); R(g, YKC.R, 7, 7, 2, 2); }
    if (v === 3) { for (let i = 0; i < 7; i++) R(g, YN_ROPE[i & 1 ? 4 : 2], 5 + i, 8, 1, 1); R(g, YN_ROPE[4], 7, 9, 2, 2); R(g, YNK.C[0][3], 4, 10, 8, 2); R(g, YNK.C[0][4], 4, 10, 3, 1); }
  } },
  SACKS: { sn: 1, fn: (g, v) => ynSacks(g, v ? 'bean' : 'rice') },
  RACK: { fn: (g) => { ynRackBody(g); const I = YKT.fe;
    ccL(g, (q) => { R(q, I[4], 3, 6, 1, 9); R(q, I[2], 4, 6, 1, 9); R(q, YKC.Y, 2, 15, 4, 1); R(q, YNK.C[1][2], 3, 16, 2, 4); }); ccL(g, (q) => { R(q, DDT.wh[3], 8, 9, 1, 12); R(q, I[4], 8, 3, 1, 2); R(q, I[3], 7, 5, 3, 3); R(q, YKC.R, 7, 8, 3, 2); }); ccL(g, (q) => { R(q, DDT.wh[3], 12, 7, 1, 14); ykS(q, 11, 12, ['44.', '443', '443', '443', '44.', '4..'], I); }); ynRackFr(g); } },
  MAT: { n: 3, fn(g, v) {
    const C = YNK.C[v]; ccSh(g, 1, 13, 14); ccL(g, (q) => { ddBox(q, 1, 2, 14, 12, DDT.st, 1); for (let j = 3; j < 13; j++) for (let i = 2; i < 14; i++) if ((i >> 1) + j & 1) R(q, DDT.st[3], i, j, 1, 1); for (const y of [2, 13]) { R(q, C[3], 2, y, 12, 1); } });
    ccL(g, (q) => { ddBox(q, 3, 3, 10, 4, YN_CR, 1); R(q, '#ffffff', 4, 3, 7, 1); }, '#8a7484'); R(g, C[3], 4, 5, 1, 1); R(g, C[3], 11, 5, 1, 1);
    if (v !== 1) { R(g, OUT, 1, 8, 14, 5); ynPrint(g, 2, 9, 12, 3, C, YNK.C[(v + 1) % 4], v); R(g, YN_CR[4], 2, 8, 12, 1); }
  } },
  ZD_MAT: { n: 4, fn(g, v) {
    ccSh(g, 2, 9, 12); const T = [DDT.tl, YNK.C[1], YNK.C[2], YNK.C[3]][v]; ccL(g, (q) => { ddBall(q, 8, 6.6, 7, 4.2, DDT.st); }); for (let i = 2; i < 14; i += 2) R(g, DDT.st[1], i, 8 + (i > 4 && i < 11 ? 1 : 0), 1, 1); ccL(g, (q) => { ddBall(q, 8, 5.4, 5, 2.8, T); }, T[0]);
    for (const [x, y] of [[8, 3], [5, 5], [10, 5], [7, 6]]) R(g, YN_CR[4], x, y, 2, 1); R(g, DDT.br[4], 7, 5, 2, 1);
  } },
  COAL: { n: 3, sn: 1, fn(g, v) {
    ccSh(g, 0, 10, 16); const T = YKT.coal, P = [[[5, 5, 3.6], [11, 5.4, 3.4], [3.4, 9, 2.8], [8.2, 8.4, 3.4], [13, 9, 2.6]], [[4, 8.6, 3.2], [12, 8.6, 3.2], [8, 6.4, 4.4]], [[4, 8.6, 3], [8, 8.8, 3], [6, 5.4, 3]]][v];
    for (const [x, y, r] of P) { ccL(g, (q) => ddBall(q, x, y, r, r * .85, T)); R(g, '#aeb6d0', Math.round(x - r * .5), Math.round(y - r * .5), 2, 1); R(g, '#e8ecf8', Math.round(x - r * .5), Math.round(y - r * .5), 1, 1); }
    if (v === 2) ccL(g, (q) => { for (let i = 0; i < 7; i++) R(q, DDT.wh[3], 14 - (i >> 1), i, 1, 1); ykS(q, 8, 12, ['.4444', '44443', '44333', '.333.'], YKT.fe); });
  } },
  CANDLE: { n: 3, ms: 260, fn(g, v, f) {
    ccSh(g, 3, 23, 10); const B = YNK.st === 'zhendong' ? YNK.J[1] : YNK.st === 'zhenxi' ? CCT.ir : YNK.st === 'wild' ? YNK.J[0] : YNK.M, C = YNK.st === 'zhennan' || YNK.st === 'zhenxi' ? CCT.rd : YN_CR;
    const wick = (x, y, h, n) => { ccL(g, (q) => { R(q, C[4], x, y, 1, h); R(q, C[3], x + 1, y, 1, h); R(q, C[1], x + 2, y, 1, h); }); R(g, C[4], x, y, 3, 1); ddFlm(g, x + 1, y - 1, f + n); };
    if (v % 3 === 0) { ccL(g, (q) => { ddPot(q, 8, 21, [4, 8, 10], B); ddPot(q, 8, 14, [4, 3, 2, 4, 2, 2, 2], B); R(q, B[3], 2, 14, 12, 1); R(q, B[1], 2, 15, 3, 1); R(q, B[1], 11, 15, 3, 1); for (const x of [1, 6, 11]) R(q, B[4], x, 12, 4, 1); for (const x of [1, 6, 11]) R(q, B[2], x, 13, 4, 1); }); wick(1, 9, 3, 0); wick(6, 7, 5, 1); wick(11, 9, 3, 2); }
    if (v % 3 === 1) { ccL(g, (q) => { ddPot(q, 8, 20, [4, 6, 10, 10], B); ddPot(q, 8, 13, [10, 6, 4, 3, 3, 4, 4], B); R(q, B[4], 2, 12, 12, 1); R(q, B[2], 2, 13, 12, 1); }); ccL(g, (q) => { ccCyl(q, 5, 7, 6, 5, C); R(q, C[4], 5, 7, 6, 1); }); R(g, C[4], 10, 9, 1, 2); ddFlm(g, 7, 6, f, 1); }
    if (v % 3 === 2) { ccL(g, (q) => { ddPot(q, 8, 20, [4, 6, 10, 10], B); ddPot(q, 8, 15, [12, 8, 4, 4, 4], B); R(q, B[4], 2, 15, 11, 1); }); wick(2, 11, 4, 0); wick(10, 10, 5, 2); wick(6, 7, 8, 1); }
  } },
  STOVE: { n: 3, ms: 300, fn(g, v, f) {
    ccSh(g, 0, 20, 16); const T = YNK.BK || YNK.J[0], P = v === 1 ? CCT.ir : v === 2 ? YNK.J[1] : DDT.cu;
    ccL(g, (q) => { ddPot(q, 8, 11, [12, 14, 14, 14, 14, 14, 14, 14, 14, 12], T); R(q, T[4], 2, 11, 11, 1); });
    for (let j = 13; j < 20; j += 3) for (let i = 2; i < 14; i++) if ((i + j) % 5) R(g, T[1], i, j, 1, 1); ccL(g, (q) => { ccArch(q, 4, 14, 8, 7, '#3a1c1c'); }, T[0]); ccFire(g, 8, 21, 6, 6, f);
    ccL(g, (q) => { ddPot(q, 7, 3, [6, 10, 12, 12, 12, 10, 8], P); R(q, P[3], 13, 5, 2, 2); R(q, P[4], 14, 4, 1, 1); R(q, P[4], 5, 2, 4, 1); R(q, YNK.D[2], 6, 0, 2, 2); }); R(g, '#ffffff', 3, 5, 2, 1); R(g, P[4], 3, 6, 1, 2);
    ccWisp(g, 13, 4, f);
  } },
  FURNACE: { ms: 0, re(g) { if (YNK.BK) ynRecol(g, ['#cf8f72', '#b87461', '#9a5d4c', '#7a4638', '#4a2c3a'], [YNK.BK[4], YNK.BK[3], YNK.BK[2], YNK.BK[1], YNK.BK[0]]); } },
  FIREPAN: { n: 2, ms: 240, fn: (g, v, f) => ynPan(g, 9, 18, f, v) },
  ZB_BRAZIER: { n: 3, ms: 250, fn: (g, v, f) => ynPan(g, 11, 20, f, v) },
  ANVIL: { fn(g) {
    ccSh(g, 1, 13, 14); const I = YKT.fe, D = YNK.st === 'zhenbei' || YNK.st === 'zhendong' ? CCT.st : YNK.D;
    ccL(g, (q) => { ddPot(q, 8, 9, [10, 10, 10, 10, 12, 12], D); R(q, D[4], 3, 9, 9, 1); ddHoop(q, 3, 12, 10, YNK.M); });
    ccL(g, (q) => { ykS(q, 0, 10, ['...444444444444.', '4444444444444333', '4333333333333332', '.333333333333222', '...2222222222...', '.....333322.....', '....33333222....', '...4333332222...'], I); }); R(g, '#ffffff', 5, 2, 5, 1); R(g, I[0], 12, 3, 1, 1);
  } },
  WATERJAR: { n: 3, fn(g, v) { ccSh(g, 1, 15, 14); ynJar(g, 8, 16, 14, 13, YNK.J[v], v === 2 ? 'lid' : 'water'); if (v !== 2) ccL(g, (q) => { ccLog(q, 9, 1, 6, 1, YNK.W); ddPot(q, 8, 1, [5, 5, 3], YNK.W); }); } },
  YZU_WATERJAR: { n: 3, fn(g, v) { ccSh(g, 0, 13, 16); ynJar(g, 4, 14, 8, 11, YNK.J[v], 'lid'); ynJar(g, 12, 15, 8, 11, YNK.J[(v + 1) % 3], v === 1 ? 'water' : 'lid'); } },
  WINEJARS: { n: 3, fn(g, v) { ccSh(g, 0, 15, 16); ynJar(g, 8, 10, 8, 7, YNK.J[(v + 1) % 3], 'cloth', 0); ynJar(g, 4, 16, 8, 8, YNK.J[v], 'cloth', 0); ynJar(g, 12, 16, 8, 8, YNK.J[v], 'cloth', 0); ynSeal(g, 3, 11); ynSeal(g, 11, 11); } },
  QK_WINEJAR: { n: 3, fn(g, v) { ccSh(g, 0, 15, 16); ynJar(g, 8, 9, 8, 7, YNK.J[(v + 1) % 3], 'cloth', 0); ynJar(g, 4, 16, 8, 8, YNK.J[v], 'cloth', 0); ynJar(g, 12, 16, 8, 8, YNK.J[v], 'cloth', 0); ynSeal(g, 3, 11); ynSeal(g, 11, 11); } },
  JW_CROCK: { fn(g, v) { ccSh(g, 0, 13, 14); ynJar(g, 7, 15, 13, 10, YNK.J[0], v ? 'greens' : 'open'); if (v) ccL(g, (q) => ddBall(q, 7, 3.5, 3, 1.8, CCT.st)); } },
  DH_VAT: { fn(g, v) { ccSh(g, 1, 18, 14); ynJar(g, 8, 19, 14, 14, YNK.J[2], v ? 'lid' : 'water'); ccL(g, (q) => { ykS(q, 5, 16, ['.444..', '4D4434', '333334', '.33...'], YKT.blu); }, YN_CR[3]); if (v) ccL(g, (q) => ddBall(q, 8, 2, 3, 1.8, CCT.st)); } },
  COALBASK: { n: 2, fn(g, v) { ccSh(g, 1, 11, 14); ccL(g, (q) => { for (const [x, y] of v ? [[5, 4], [10.5, 3.6]] : [[4.6, 4], [11.4, 4], [8, 2.8]]) ddBall(q, x, y, 2.9, 2.7, YKT.coal); }); for (const x of v ? [4, 9] : [4, 7, 10]) R(g, '#e8ecf8', x, x === 7 ? 1 : 2, 1, 1); ccL(g, (q) => ynBask(q, 1, 5, 14, 8)); } },
  TEABASK: { fn(g) { ccSh(g, 0, 13, 16); ccL(g, (q) => ddBall(q, 5, 4, 3.6, 2.4, DDT.lf)); ccL(g, (q) => ynBask(q, 1, 5, 8, 8)); ccL(g, (q) => ddBall(q, 11, 5.4, 3.8, 3, DDT.gn)); ccL(g, (q) => ynBask(q, 7, 7, 8, 8)); R(g, DDT.gn[4], 10, 4, 2, 1); ccL(g, (q) => R(q, YKC.R, 10, 9, 3, 3)); R(g, YKC.L, 11, 10, 1, 1); } },
  VAT: { n: 2, fn(g, v) { const [c, q0] = mkc(16, 18); ynKeg(q0, 5); g.drawImage(c, 0, -3); R(g, OUT, 3, 2, 10, 3); R(g, v ? '#4a7a5a' : '#8a4c30', 3, 3, 10, 2); R(g, v ? '#7ab08a' : '#c07848', 4, 3, 5, 1); ccL(g, (q) => { ddBox(q, 9, 0, 5, 7, YKT.sad, 1); R(q, YKT.sad[4], 10, 1, 1, 4); }); } },
  QUENCH: { ms: 420, fn(g) { ynKeg(g, 5); R(g, OUT, 3, 5, 10, 2); R(g, '#2c6a9c', 3, 6, 10, 2); R(g, '#8fd4f0', 4, 6, 4, 1); ccL(g, (q) => { for (let i = 0; i < 6; i++) { R(q, YKT.fe[4], 12 - i, i, 1, 1); R(q, YKT.fe[2], 13 - i, i, 1, 1); } R(q, YKC.O, 7, 5, 2, 2); R(q, YKC.Y, 7, 5, 1, 1); }); for (const [x, y] of [[4, 3], [3, 1], [6, 2]]) R(g, 'rgba(240,248,255,.8)', x, y, 2, 1); } },
  HIDERACK: { fn(g, v) {
    const W = YNK.W, T = v ? YKT.fur : YKT.sad; ccSh(g, 0, 22, 16); ccL(g, (q) => { for (const x of [0, 14]) ccCyl(q, x, 1, 2, 22, W); ccLog(q, 0, 2, 16, 2, W); ccLog(q, 0, 20, 16, 2, W); });
    ccL(g, (q) => ykS(q, 2, 19, ['44.44443.33.', '444444433333', '.4444333333.', '..44433332..', '..44433332..', '..44333332..', '.4443333322.', '.4433333322.', '.4433333322.', '..43333332..', '.4433333332.', '444333333322', '43..3332..21', '.....32.....'], T)); for (const [x, y] of [[2, 5], [13, 5], [2, 17], [13, 17]]) R(g, YN_ROPE[4], x, y, 1, 2); if (v) for (const [x, y] of [[5, 8], [9, 10], [6, 13], [10, 15]]) R(g, T[1], x, y, 2, 1); else R(g, T[4], 5, 9, 2, 4);
  } },
  /* ---- 特殊店 ---- */
  ZD_SHELF: { fn: (g, v) => ynShelf(g, 28, 'shu', v) }, HST_SHELF: { fn: (g, v) => ynShelf(g, 32, 'shu', 2 - v) }, YZH_SHELF: { fn: (g, v) => ynShelf(g, 30, 'yao', v) }, FSG_HERBS: { fn: (g, v) => ynShelf(g, 28, 'yao', 1 + v) },
  QG_SHELF: { fn(g) { const [a, b] = ykRack(g, DDT.wb); for (const y of [a, b]) for (let i = 0; i < 3; i++) { const T = (i + (y === b)) % 3 === 1 ? YKT.blu : YN_CR, x = 2 + i * 4, h = y === a ? 7 - (i & 1) : 8 - (i === 1 ? 2 : 0); R(g, T[4], x, y - h, 1, h); R(g, T[3], x + 1, y - h, 2, h); R(g, T[1], x + 3, y - h, 1, h); R(g, YKC.R, x, y - 4, 4, 1); R(g, T[0], x + 1, y - h, 2, 1); } } },
  SW3_SCROLLS: { fn(g, v) { const [a, b] = ykRack(g, DDT.wb); if (v) { YKG.scrolls(g, 2, a); ykS(g, 11, a, ['.R', '44', '44', '44', '44'], YKT.grn); YKG.bstack(g, 2, b, 'G', 'G'); YKG.scrolls(g, 7, b); } else { YKG.bstack(g, 2, a, 'G', 'B'); YKG.pack(g, 8, a); YKG.scrolls(g, 2, b); ykS(g, 11, b, ['.R', '44', '44', '44', '44', '44'], YKT.grn); } } },
  ZX_BLANKS: { fn(g, v) {
    ccSh(g, 0, 24, 16); const W = YNK.W, I = v ? YKT.fe : CCT.st; ccL(g, (q) => { ddBox(q, 0, 2, 16, 22, YNK.D, 1); R(q, '#46506a', 1, 4, 14, 18); R(q, '#343c52', 1, 4, 14, 2); });
    for (let i = 0; i < 3; i++) { const x = 2 + i * 4 + (i ? 1 : 0); ccL(g, (q) => ykS(q, x, 22, i === 1 ? ['.4.', '444', '443', '443', '443', '443', '443', '443', '443', '443', '443', '443', '.3.', '.3.'] : ['44.', '443', '443', '443', '443', '443', '443', '443', '443', '.43', '.3.', '.3.'], I)); if (i === (v ? 0 : 1)) ['#fff0b0', '#ffd060', '#f89038', '#d85030'].forEach((c, j) => R(g, c, x, (i === 1 ? 9 : 11) + j, 3 - (j === 0 && i !== 1 ? 1 : 0), 1)); }
    ccL(g, (q) => { ccLog(q, 0, 1, 16, 3, W); ccLog(q, 0, 19, 16, 2, W); ddBox(q, 0, 22, 16, 3, W, 0); });
  } },
  ZN2_RACK: { fn(g) {
    ynRackBody(g); [[2, '#fff0b0'], [6, YKC.R], [10, '#fff0b0']].forEach(([x], i) => ccL(g, (q) => { R(q, DDT.wh[3], x + 1, 11, 1, 10); R(q, DDT.wh[1], x + 2, 11, 1, 10); ddBox(q, x, 6 - (i & 1), 4, 7, YKT.red, 0); R(q, YKC.Y, x, 7 - (i & 1), 4, 1); R(q, YKC.L, x + 1, 9 - (i & 1), 2, 1); R(q, YKC.W, x + 1, 4 - (i & 1), 1, 2); })); ynRackFr(g); R(g, YKC.R, 6, 22, 4, 2); R(g, YKC.L, 7, 22, 2, 1);
  } },
  TOOLRACK: { fn(g) {
    const W = YNK.W, I = YKT.fe; ccSh(g, 0, 24, 16); ccL(g, (q) => { ddBox(q, 0, 1, 16, 16, YNK.D, 1); R(q, YNK.D[3], 1, 2, 13, 1); R(q, W[4], 0, 1, 16, 1); R(q, W[2], 0, 2, 16, 1); });
    ccL(g, (q) => { R(q, DDT.wh[4], 3, 7, 1, 8); R(q, DDT.wh[1], 4, 7, 1, 8); ykS(q, 1, 8, ['44443', '4W333', '43332', '.....'], I); }); ccL(g, (q) => ykS(q, 7, 15, ['4..4', '4..3', '43.3', '.43.', '.43.', '4.3.', 'R..R', 'R..R', 'R..r'], I)); ccL(g, (q) => ykS(q, 12, 15, ['444', '433', '433', '.3.', '.k.', '.k.', '.k.', '.K.'], I));
    ccL(g, (q) => { ddBox(q, 1, 18, 14, 7, YKT.red, 1); R(q, YKT.red[4], 2, 18, 11, 1); R(q, YKT.red[0], 1, 20, 14, 1); ddBox(q, 6, 19, 4, 3, DDT.br, 0); }); for (const x of [2, 13]) R(g, I[3], x, 22, 1, 2);
  } },
  JL_PAIL: {}, BELLOWS: {}, MSTOVE: {}, GRIND: {}, CHOPBLOCK: {}, OLAMP: {}, COUNTER: {}, SHELF: {}, XBK_SHELF: {}, XC_SHELF: {}, ZX_MEDCAB: {}, ARMOR: {}
};
const ynSeal = (g, x, y) => { R(g, YN_CR[4], x, y, 3, 3); R(g, YKC.R, x + 1, y + 1, 1, 1); };
function ynPan(g, y, by, f, v) {   // 火盆：圓肚的盆
  const T = v === 1 ? YNK.J[2] : CCT.bk, M = YNK.M; ccSh(g, 1, by, 14);
  ccL(g, (q) => { for (const [x, o] of [[3, 0], [11, 0]]) { R(q, T[3], x, y + 3, 1, by - y - 3 + o); R(q, T[1], x + 1, y + 3, 1, by - y - 3 + o); } ddPot(q, 8, y, [16, 14, 14, 14, 12, 8], T); R(q, M[4], 0, y, 11, 1); R(q, M[2], 11, y, 5, 1); if (v === 2) { R(q, M[3], 5, y + 3, 6, 1); } });
  ccL(g, (q) => ddBall(q, 8, y + .6, 6, 2, YKT.coal)); for (const i of [0, 1, 2, 3, 4]) R(g, (i + f) % 3 === 0 ? '#ffd060' : (i + f) & 1 ? '#f8903c' : '#d84a2a', 3 + i * 2, y - (i & 1), 2, 1); R(g, M[4], 1, y + 1, 9, 1);
  ccFire(g, 8, y, 9, 9, f);
}
// 9K 的貨架擺進高一點的格子：架頂墊高，底對齊
function ynShelf(g, H, k, v) { ccDraw(g, H - 26, (q) => YK_SHELF[k](q, v % 3)); }
function ccDraw(g, dy, fn) { const [c, q] = mkc(16, 26); fn(q); g.drawImage(c, 0, dy); }

/* ---------- 接上去 ---------- */
const YN_S = {}, YN_FN = {};   // 物件編號 → 規格、畫法
for (const n in YN) if (O[n] !== undefined) YN_S[O[n]] = Object.assign({ o: O[n] }, YN[n]);
// 這張圖上這種物件用得到的樣子，一次畫一張（render.js 進圖後趁空叫）
function ynWarm(s, o) {
  const w0 = s.warm; let L = null, m = '';
  s.warm = () => {
    if (w0()) return true;
    if (m !== CUR_MAP) { m = CUR_MAP; const D = new Set(); let first = 1; for (let k = 0; k < MW * MH; k++) if (OB[k] === o) { const x = k % MW, y = k / MW | 0; if (first) { first = 0; variantOf(o, x, y, k); } D.add(variantOf(o, x, y, k)); } L = [...D]; }
    if (L.length) { const v = s.v; void v[L.pop() % v.length]; } return L.length > 0;
  };
}
{ const d0 = defObj; defObj = function (id, w, h, variants, frames, fn) {
  const s = YN_S[id]; if (!s) return d0.apply(this, arguments);
  const f0 = fn;
  if (s.fn) { fn = (g, v, f) => s.fn(g, v, f); fn.ms = s.ms || f0.ms; fn.sn = f0.sn; }
  YN_FN[id] = [fn, frames]; d0(id, w, h, variants, frames, fn); ynWarm(OBJSPR[id], id);
}; }
// 桌、桶、箱、麻袋、兵器架：裝什麼照 9K 的單子，身子換這裡的
for (const r of YK_LIST[O.TABLE]) { const m = r[0].match(/^(.*?)(\d)$/), f = YK_TBL[m[1]][+m[2]]; r[2] = (g) => ynTbl(g, f); }
for (const r of YK_LIST[O.BARREL]) r[2] = (g) => ynKegOf(g, r[0]);
for (const r of YK_LIST[O.CRATE]) r[2] = (g) => ynCrateOf(g, r[0]);
for (const r of YK_LIST[O.SACKS]) r[2] = (g) => ynSacks(g, r[0]);
YK_LIST[O.RACK].forEach((r, i) => { r[2] = (g) => ynRackOf(g, i); });
YK_SHO.push(O.ZD_SHELF); YK_LIST[O.ZD_SHELF] = YK_SHL;   // 鎮東經閣的書架歸 9K 的排法管

const YN_X = {}, YN_CNT = { n: 0 };   // 物件 → { s 接在哪一份圖上, N 原來（含 9K）幾種, M 一座鎮幾種 }；YN_CNT.n 畫了幾張（測試用）
function ynExt(o) {
  const s = OBJSPR[o], S1 = YN_S[o], [fn, frames] = YN_FN[o], H = 16 - s.oy, base = Object.getOwnPropertyDescriptor(s, 'v'), get0 = base.get ? () => base.get.call(s) : () => base.value;
  const X = YN_X[o] = { s, N: 0, n0: 0, M: 0 }; let B = null, A = null;
  const paint = (t, i) => {
    YN_CNT.n++; const L = i >= X.n0 && i < X.N ? YK_LIST[o][i - X.n0] : null, v = i < X.n0 ? i : i - (X.N - X.n0);
    return ynWith(t, () => { const out = []; for (let f = 0; f < (L ? 1 : frames); f++) { const [c, g] = mkc(s.w, H); if (L) { const [k, q] = mkc(s.w, L[1]); L[2](q); g.drawImage(k, 0, H - L[1]); } else fn(g, v, f); if (S1.re) S1.re(g); if (S1.sn && SEASON === 3) snowCap(c, o); out.push(c); } return out; });
  };
  Object.defineProperty(s, 'v', { configurable: true, enumerable: true, set: (x) => { if (base.set) base.set.call(s, x); else base.value = x; }, get: () => {
    const b = get0(); if (b === B) return A; B = b;
    X.n0 = YK_X[o] && YK_X[o].s === s ? YK_X[o].n0 : b.length; X.N = b.length; X.M = X.N + Math.max(0, (S1.n || 0) - X.n0);   // 一座鎮的順序：原來的、9K 的、這裡多的
    A = Object.defineProperties([], Object.getOwnPropertyDescriptors(b));   // 不能用 slice：會把還沒畫的全部畫出來
    for (let t = 0; t < YN_TOWNS.length; t++) for (let i = 0; i < X.M; i++) { if (!t && i < X.N) continue; let c = null; Object.defineProperty(A, t * X.M + i, { configurable: true, enumerable: true, get: () => c || (c = paint(YN_TOWNS[t], i)) }); }
    return A;
  } });
  void s.v;
}
{ const V0 = variantOf; variantOf = function (o, x, y, k) {
  if (!YN_S[o] || NODE_AT[k] || !OBJSPR[o] || !YN_FN[o]) return V0.apply(this, arguments);
  const r = V0.apply(this, arguments); let X = YN_X[o];
  if (!X || X.s !== OBJSPR[o]) { if (YK_LIST[o] && (!YK_X[o] || YK_X[o].s !== OBJSPR[o])) return r; const len = OBJSPR[o].v.length; ynExt(o); return r % len; }   // 換季重建過就再接一次；叫的人手上還是舊陣列，這一次先給舊號碼
  const t = Math.max(0, YN_TOWNS.indexOf(ynKit(CUR_MAP))), ex = X.M - X.N;
  let i = r; if (!(YK_LIST[o] && r >= X.n0 && r < X.N && ykName(o, x, y, k) !== null)) { i = (k in OVAR ? OVAR[k] % X.n0 : ex && !(YK_LIST[o] && ykName(o, x, y, k) !== null) ? (h2(x, y, 9640) * (X.n0 + ex)) | 0 : r % X.n0); if (i >= X.n0) i += X.N - X.n0; }
  return t * X.M + i;
}; }
// 貼著地的影子：櫃台、櫃子、床的圖畫到格子底，下面沒有影子，跟新地板接不起來
const YN_FOOT = new Set([O.COUNTER, O.CABINET, O.BED]);
{ const d0 = drawObj; drawObj = function (o, x, y, k, fr) {
  d0(o, x, y, k, fr); if (!YN_FOOT.has(o)) return; const a = x * 16 - camx, b = y * 16 - camy + 16; R(vg, 'rgba(24,18,40,.3)', a, b, 16, 1); R(vg, 'rgba(24,18,40,.14)', a + 1, b + 1, 15, 1);
}; }
