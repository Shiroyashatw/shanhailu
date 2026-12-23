'use strict';
/* V2-6D 家具、室內與鎮上的小東西：共用畫法與重畫的小件（16×40 以下，加玩家家裡的寬家具）。
 * 各檔的 defObj 照舊登記寬高、變體數與錨點，畫法指到這裡的 DDD.代號；fn.ms 是一格幾毫秒（render.js 的 drawObj 照格子錯開）。
 * 畫法接在 art_land2.js 後面：ccL 沿剪影描外框、CCT 是各材質的五階色（0 最暗 … 4 最亮）、光從左上。可愛：圓角、大特徵、少碎點。 */
const DDD = {};
function ddDef(n, fn, ms) { if (ms) fn.ms = ms; DDD[n] = fn; }
const DDT = {
  wb: ramp('#b5804f'), wh: ramp('#cf9f68'), lq: ramp('#a8382c'), dl: ramp('#6a302a'), cu: ramp('#c07c44'), br: ramp('#d8a848'), po: ramp('#b86238'), py: ramp('#8a5236'), cd: ramp('#7f9f98'),
  wt: ramp('#e4e2dc'), bl: ramp('#4a78b8'), nb: ramp('#3a5a88'), gn: ramp('#5a9a52'), lf: ramp('#4c8a48'), pk: ramp('#e08aa4'), pu: ramp('#8a6ab0'), yl: ramp('#e8bc4c'), og: ramp('#e08a3c'),
  sk: ramp('#c8ac74'), st: ramp('#d8bc78'), gl: ramp('#6a7484'), tl: ramp('#3f8a80'), ink: ramp('#4a4252'), jd: ramp('#5aac7a'), sn: ramp('#b4ad9c')
};
/* ---------- 共用零件 ---------- */
// 圓角方塊：上緣最亮、左亮、右與底暗；r 圓角
function ddBox(q, x, y, w, h, T, r = 1) {
  for (let j = 0; j < h; j++) { const e = Math.min(j, h - 1 - j), k = e < r ? r - e : 0; R(q, T[j === 0 ? 4 : j === h - 1 ? 1 : 2], x + k, y + j, w - k * 2, 1); if (j && j < h - 1) { R(q, T[3], x + k, y + j, 1, 1); R(q, T[1], x + w - k - 1, y + j, 1, 1); } }
}
// 圓的器皿（罐、壺、瓶、桶）：prof 每一列的寬；左上亮、右下暗
function ddPot(q, cx, y, prof, T) {
  prof.forEach((w, j) => { const x = Math.round(cx - w / 2); for (let i = 0; i < w; i++) { const u = (i + .5) / w; R(q, T[u < .16 ? 2 : u < .46 ? 3 : u < .72 ? 2 : u < .9 ? 1 : 0], x + i, y + j, 1, 1); } });
  const m = prof.indexOf(Math.max(...prof)), w = prof[m]; if (w > 4) R(q, T[4], Math.round(cx - w / 2 + w * .22), y + m, Math.max(1, w > 9 ? 2 : 1), Math.min(3, Math.max(1, prof.length - m >> 1)));
}
// 圓球（果子、草捆、布包、樹叢）
function ddBall(q, cx, cy, rx, ry, T) {
  for (let y = Math.floor(cy - ry); y < cy + ry; y++) for (let x = Math.floor(cx - rx); x < cx + rx; x++) { const a = (x + .5 - cx) / rx, b = (y + .5 - cy) / ry; if (a * a + b * b > 1) continue; const l = a * .6 + b * .8; R(q, T[l < -.55 ? 4 : l < -.12 ? 3 : l < .42 ? 2 : 1], x, y, 1, 1); }
}
// 桌腳、立柱（兩像素寬，左亮右暗）
const ddLeg = (q, x, y, h, T) => { R(q, T[3], x, y, 1, h); R(q, T[1], x + 1, y, 1, h); };
// 桌面：圓角、上緣亮、兩道木紋，下面一道暗的厚度
function ddTop(q, x, y, w, h, T, r = 1) { ddBox(q, x, y, w, h, T, r); R(q, T[3], x + 1, y + 1, w - 2, h - 4); R(q, T[2], x + 3, y + 2, Math.max(2, w * .3 | 0), 1); R(q, T[2], x + (w * .55 | 0), y + 3, Math.max(2, w * .25 | 0), 1); R(q, T[1], x + r, y + h - 2, w - r * 2, 1); R(q, T[0], x + r, y + h - 1, w - r * 2, 1); }
const ddHoop = (q, x, y, w, T = CCT.ir) => { R(q, T[2], x, y, w, 1); R(q, T[4], x + 1, y, Math.max(1, w >> 2), 1); R(q, T[0], x + w - 2, y, 2, 1); };
// 小火苗：四格左右擺；cx 中心、by 底
function ddFlm(g, cx, by, f, big) {
  const s = [0, 1, 0, -1][f % 4], h = big ? 2 : 0;
  R(g, CCF[1], cx - 1, by - 4 - h, 3, 4 + h); R(g, CCF[1], cx + s, by - 6 - h, 1, 2); R(g, CCF[2], cx, by - 4 - h, 1, 3 + h); R(g, CCF[2], cx + (f & 1 ? 1 : -1), by - 2, 1, 1); R(g, CCF[3], cx, by - 2, 1, 2);
}
// 一支蠟燭：白燭身加火
function ddWick(g, x, y, h, f, T = CCT.cl) { R(g, T[4], x, y, 1, h); R(g, T[2], x + 1, y, 1, h); R(g, OUT, x, y - 1, 1, 1); ddFlm(g, x, y - 1, f); }
// 編的（竹、草）：斜紋
function ddWeave(q, x, y, w, h, T, r = 1) { ddBox(q, x, y, w, h, T, r); for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) { const m = (i + (j >> 1) * 2) % 4; if (m === 0) R(q, T[1], x + i, y + j, 1, 1); else if (m === 1) R(q, T[3], x + i, y + j, 1, 1); } }
// 一張紙：幾行字、可以蓋一顆紅印
function ddPaper(q, x, y, w, h, seal, T = CCT.cl) { R(q, T[4], x, y, w, h); R(q, T[2], x + w - 1, y + 1, 1, h - 1); R(q, T[2], x, y + h - 1, w, 1); for (let j = 2; j < h - 2; j += 2) R(q, '#8a7a70', x + 1, y + j, w - (j % 4 ? 3 : 4), 1); if (seal) R(q, '#d0402e', x + w - 3, y + h - 3, 2, 2); }
// 圓燈籠：紅綢圓身、金的上下口、裡面透光、流蘇
function ddLantern(g, cx, y, w, h, T, f) {
  ccL(g, (q) => { ddBall(q, cx, y + h / 2, w / 2, h / 2, T); const k = w * .5 | 0; R(q, DDT.br[3], cx - (k >> 1), y - 1, k, 1); R(q, DDT.br[2], cx - (k >> 1), y + h, k, 1); });
  const a = f & 1; R(g, a ? '#ffd070' : '#f8b850', cx - 1, y + 2, 2, h - 4); R(g, a ? '#ffe8a0' : '#ffd878', cx - 1, y + (h >> 1) - 1, 2, 2); R(g, DDT.br[3], cx - 1 + (f === 1 ? 1 : f === 3 ? -1 : 0), y + h + 1, 1, 2);
}
// 一叢葉
function ddLeaf(q, cx, cy, r, T, s) { for (let i = 0; i < 5; i++) { const a = i * 1.26 + s, x = cx + Math.cos(a) * r * .55, y = cy + Math.sin(a) * r * .45; ddBall(q, x, y, r * .55, r * .5, T); } ddBall(q, cx - .5, cy - 1, r * .6, r * .55, T); }
const ddFlower = (g, x, y, c, m = '#ffe27a') => { R(g, c, x, y + 1, 3, 1); R(g, c, x + 1, y, 1, 3); R(g, m, x + 1, y + 1, 1, 1); };
// 袋：鼓鼓的、束口
function ddSack(q, cx, by, w, h, T, mark) { const p = []; for (let j = 0; j < h; j++) p.push(Math.round(w * (j < 2 ? .72 + j * .14 : j > h - 2 ? .86 : 1))); ddPot(q, cx, by - h, p, T); R(q, T[3], Math.round(cx - w * .28), by - h - 2, Math.round(w * .5), 1); R(q, '#a8442e', Math.round(cx - w * .2), by - h - 1, Math.round(w * .4), 1); if (mark) { const x = Math.round(cx) - 1, y = by - (h >> 1) - 1; R(q, mark, x, y, 3, 3); R(q, T[4], x + 1, y + 1, 1, 1); } }
// 攤子：竹柱、波浪布篷、木台面；goods(q) 在台面上擺貨（台面在 y 16）
function ddStall(g, a, b, W, goods, front) {
  ccSh(g, 0, 25, 16);
  ccL(g, (q) => { for (const x of [1, 13]) ccCyl(q, x, 7, 2, 19, W); ccPlank(q, 1, 18, 14, 7, W, 4, 5); R(q, W[4], 0, 16, 16, 1); R(q, W[3], 0, 17, 16, 1); R(q, W[0], 1, 18, 14, 1); if (front) front(q); });
  R(g, 'rgba(30,20,40,.32)', 3, 9, 10, 4); ccL(g, goods);
  ccL(g, (q) => ccAwn(q, 0, 1, 16, a, b));
}
// 立牌：兩腳、圓角板、上面一道簷；inside(g) 畫在板上（板 1..14 × y+2..）
function ddBoard(g, W, y, h, by, inside, cap) {
  ccSh(g, 1, by, 14);
  ccL(g, (q) => { ddLeg(q, 2, y + h, by + 1 - y - h, W); ddLeg(q, 12, y + h, by + 1 - y - h, W); ddBox(q, 1, y, 14, h, W); });
  ccL(g, (q) => { const T = cap || W; R(q, T[4], 1, y - 1, 14, 1); R(q, T[2], 0, y, 16, 1); R(q, T[1], 0, y + 1, 16, 1); });
  if (inside) inside(g);
}
// 泥爐、磚爐的身：圓肩，爐口一團火
function ddOven(g, x, y, w, h, T, f, mw = 6, mh = 5) {
  ccL(g, (q) => { ddBox(q, x, y, w, h, T, 2); R(q, T[4], x + 2, y, w - 4, 1); R(q, T[1], x + 1, y + 2, w - 2, 1); });
  const mx = x + (w - mw >> 1), my = y + h - mh; ccArch(g, mx - 1, my - 1, mw + 2, mh + 1, T[0]); ccArch(g, mx, my, mw, mh, '#2a1420'); ccFire(g, mx + mw / 2, y + h, mw - 1, mh, f);
}
// 火盆：圓肚鐵盆、短腳、一大團火
function ddBrazier(g, y, T, f, by, fw = 9, fh = 9, legs = 1) {
  ccSh(g, 2, by, 12);
  ccL(g, (q) => { if (legs) for (const x of [3, 11]) ddLeg(q, x, y + 3, by + 1 - y - 3, T); else ddPot(q, 8, y + 3, Array(by - y - 4).fill(4).concat([8, 10]), T); ddPot(q, 8, y, [14, 14, 12, 10, 6], T); R(q, T[4], 2, y, 11, 1); });
  R(g, '#5a1c18', 3, y, 10, 1); for (const i of [0, 1, 2, 3]) R(g, (i + f) & 1 ? '#f8a03c' : '#d84a2a', 4 + i * 2, y, 2, 1);
  ccFire(g, 8, y, fw, fh, f);
}

/* ---------- 室內 ---------- */
ddDef('CRATE', (g, v) => {
  ccSh(g, 1, 13, 14); const W = DDT.wb;
  ccL(g, (q) => { ddBox(q, 1, 3, 14, 12, W); R(q, W[4], 2, 3, 12, 1); R(q, W[3], 2, 4, 12, 2); R(q, W[0], 1, 6, 14, 1);
    if (!v) { R(q, W[2], 6, 4, 4, 1); }
    for (const x of [1, 12]) { R(q, W[3], x, 7, 3, 7); R(q, W[4], x, 7, 1, 7); R(q, W[1], x + 2, 7, 1, 7); } R(q, W[1], 4, 7, 8, 7); R(q, W[2], 4, 8, 8, 2); R(q, W[2], 4, 11, 8, 2);
    for (let i = 0; i < 7; i++) { R(q, W[3], 4 + i, 13 - i, 2, 1); } });
  for (const x of [2, 13]) for (const y of [8, 12]) R(g, '#5c606c', x, y, 1, 1);
  if (v) { R(g, '#4a2c2c', 2, 4, 12, 2); ccL(g, (q) => { ddBall(q, 4.5, 3.5, 2.5, 2.5, DDT.og); ddBall(q, 11.5, 3.5, 2.5, 2.5, DDT.og); ddBall(q, 8, 3, 2.5, 2.5, CCT.rd); }); R(g, W[3], 2, 6, 12, 1); R(g, '#5a8a3c', 8, 0, 2, 1); }
});
ddDef('BARREL', (g, v) => {
  ccSh(g, 2, 15, 12); const W = DDT.wb;
  ccL(g, (q) => { ddPot(q, 8, 2, [10, 12, 12, 12, 14, 14, 14, 14, 14, 14, 12, 12, 12, 10], W); for (const x of [4, 7, 10]) R(q, W[1], x, 6, 1, 9); ddHoop(q, 1, 7, 14); ddHoop(q, 2, 12, 12); R(q, W[4], 3, 2, 10, 1); R(q, W[3], 2, 3, 12, 2); R(q, W[1], 2, 5, 12, 1); });
  if (v) { R(g, '#2c5f8e', 3, 3, 10, 2); R(g, '#5aa2d6', 4, 3, 6, 1); R(g, '#c9e8f6', 5, 3, 2, 1); ccL(g, (q) => { ccLog(q, 9, 0, 6, 1, DDT.wh); ddBox(q, 6, 1, 4, 3, DDT.wh); }); }
  else { R(g, W[2], 5, 3, 3, 1); R(g, W[2], 9, 4, 3, 1); }
});
ddDef('CHEST', (g, v) => {
  ccSh(g, 1, 12, 14); const W = v ? CCT.sl : DDT.wb, T = v ? CCT.ws : DDT.br;
  ccL(g, (q) => { ddBox(q, 1, 7, 14, 7, W); ddBox(q, 1, 2, 14, 6, W, 2); R(q, W[3], 3, 3, 9, 2); R(q, W[0], 1, 8, 14, 1);
    for (const x of [2, 12]) { R(q, T[3], x, 3, 1, 10); R(q, T[2], x + 1, 3, 1, 10); R(q, T[4], x, 3, 1, 2); } R(q, T[2], 1, 7, 14, 1); R(q, T[4], 2, 7, 5, 1); R(q, W[1], 4, 11, 8, 1); });
  ccL(g, (q) => { ddBox(q, 6, 6, 4, 4, DDT.br); }); R(g, OUT, 7, 8, 2, 1); R(g, '#fff0b4', 7, 6, 1, 1);
});
const ddQuilt = (q, x, y, w, h, T, mot) => { ddBox(q, x, y, w, h, T); R(q, T[3], x + 1, y + 1, 3, h - 3); R(q, T[0], x + 1, y + h - 1, w - 2, 1); for (const [a, b] of mot) { R(q, CCT.cl[4], x + a, y + b, 3, 1); R(q, CCT.cl[4], x + a + 1, y + b - 1, 1, 3); R(q, DDT.yl[3], x + a + 1, y + b, 1, 1); } };
ddDef('BED', (g, v) => {
  const Q = [DDT.bl, CCT.rd, DDT.gn, DDT.pu][v], W = DDT.wb;
  ccL(g, (q) => { ddBox(q, 1, 3, 14, 17, W); ddBox(q, 1, 1, 14, 5, W, 2); R(q, W[4], 3, 1, 10, 1); R(q, W[1], 2, 5, 12, 1); });
  ccL(g, (q) => { ddBox(q, 3, 4, 10, 5, DDT.wt, 1); R(q, '#ffffff', 4, 5, 5, 1); }, '#8a7a88');
  ddQuilt(g, 1, 9, 14, 11, Q, [[3, 14 - 9], [8, 17 - 9]]); R(g, CCT.cl[4], 1, 9, 14, 1); R(g, CCT.cl[2], 1, 10, 14, 1); R(g, Q[1], 1, 11, 14, 1); R(g, OUT, 0, 9, 1, 11); R(g, OUT, 15, 9, 1, 11);
});
const ddTable = (g, W, top) => { ccSh(g, 1, 13, 14); ccL(g, (q) => { ddLeg(q, 2, 9, 6, W); ddLeg(q, 12, 9, 6, W); ddTop(q, 1, 4, 14, 7, W); }); if (top) top(g); };
const ddCup = (q, x, y, T = DDT.wt) => { R(q, T[4], x, y, 3, 1); R(q, T[3], x, y + 1, 2, 1); R(q, T[1], x + 2, y + 1, 1, 1); };
const ddTeapot = (q, x, y, T) => { ddPot(q, x + 3, y + 1, [4, 6, 6, 4], T); R(q, T[4], x + 2, y, 2, 1); R(q, T[3], x - 1, y + 2, 1, 1); R(q, T[2], x + 6, y + 2, 1, 2); };
ddDef('TABLE', (g, v) => {
  ddTable(g, DDT.wb, (g) => ccL(g, (q) => {
    if (v === 1) { ddBall(q, 6, 2.5, 2.5, 2, DDT.wt); ddPot(q, 6, 3, [7, 6, 4], DDT.nb); R(q, CCT.rd[3], 10, 3, 4, 1); R(q, CCT.rd[2], 11, 5, 3, 1); }
    if (v === 2) { ddPaper(q, 2, 3, 7, 5, 1); R(q, DDT.ink[1], 10, 5, 4, 2); R(q, DDT.ink[3], 10, 5, 3, 1); R(q, DDT.wh[3], 12, 1, 1, 3); R(q, CCT.rd[2], 12, 1, 1, 1); }
    if (v === 3) { ddTeapot(q, 3, 1, DDT.cd); ddCup(q, 11, 4); }
    if (v === 4) { ddPot(q, 5, 0, [2, 2, 4, 5, 5, 4], DDT.po); R(q, CCT.rd[3], 4, 0, 2, 1); R(q, CCT.cl[4], 4, 4, 2, 1); ddCup(q, 10, 4); }
  }));
});
ddDef('CHAIR', (g) => { R(g, 'rgba(20,16,30,.25)', 3, 10, 10, 2); const W = DDT.wb; ccL(g, (q) => { ddLeg(q, 4, 6, 5, W); ddLeg(q, 10, 6, 5, W); R(q, W[1], 5, 8, 6, 1); ddBox(q, 3, 2, 10, 4, W, 1); R(q, W[4], 4, 2, 7, 1); R(q, W[3], 4, 3, 5, 1); R(q, W[0], 4, 5, 8, 1); }); });
ddDef('STOOL', (g, v) => { ccSh(g, 3, 13, 10); const W = CCT.dk, C = [CCT.rd, DDT.nb, DDT.gn, DDT.yl][v % 4]; ccL(g, (q) => { ddLeg(q, 4, 10, 5, W); ddLeg(q, 10, 10, 5, W); ddBox(q, 3, 6, 10, 5, W, 2); R(q, C[1], 4, 8, 8, 1); R(q, C[2], 3, 7, 10, 1); R(q, C[3], 4, 6, 8, 1); R(q, C[4], 5, 6, 3, 1); }); });
// 架子的框：圓角、淺木、三層深色的格
function ddShelfBody(g, x, y, w, h, W, rows, rh) { ccL(g, (q) => { ddBox(q, x, y, w, h, W); R(q, W[4], x + 1, y, w - 2, 1); R(q, W[3], x + 1, y + 1, w - 2, 1); }); for (let r = 0; r < rows; r++) { const Y = y + 2 + r * rh; R(g, CCT.dk[0], x + 1, Y, w - 2, rh - 2); R(g, 'rgba(20,12,30,.35)', x + 1, Y, w - 2, 1); R(g, W[4], x + 1, Y + rh - 2, w - 2, 1); R(g, W[1], x + 1, Y + rh - 1, w - 2, 1); } }
const ddJar = (g, x, y, T, c) => { ddPot(g, x + 2, y + 1, [4, 4, 4, 2], T); R(g, c || CCT.cl[3], x + 1, y, 2, 1); };
const ddRoll = (g, x, y, h, T) => { R(g, T[2], x, y, 3, h); R(g, T[4], x, y, 1, h); R(g, T[1], x + 2, y, 1, h); };
ddDef('SHELF', (g, v) => {
  ddShelfBody(g, 1, 0, 14, 25, DDT.wb, 3, 8);
  const T = DDT, y = [3, 11, 19].map(a => a);
  if (v === 0) { ddJar(g, 2, y[0], T.po, '#d0402e'); ddJar(g, 6, y[0], T.cd); ddJar(g, 10, y[0], T.po, '#d0402e'); [CCT.rd, T.bl, T.yl, T.gn].forEach((c, i) => ddRoll(g, 2 + i * 3, y[1] + (i & 1), 5 - (i & 1), c)); ddBox(g, 2, y[2] + 1, 6, 4, T.sk); R(g, '#a8442e', 4, y[2] + 1, 2, 4); ddJar(g, 9, y[2], T.cd); }
  if (v === 1) { for (const x of [2, 6, 10]) { ddJar(g, x, y[0], T.wt, '#d0402e'); R(g, T.bl[2], x, y[0] + 2, 4, 1); } [T.jd, T.pk, T.pu, T.yl].forEach((c, i) => { ddPot(g, 3.5 + i * 3, y[1] + 2, [2, 2, 2], c); R(g, CCT.cl[3], 3 + i * 3, y[1] + 1, 1, 1); }); for (const x of [2, 8]) { ddBox(g, x, y[2] + 1, 5, 4, CCT.cl); R(g, '#d0402e', x + 2, y[2] + 2, 1, 2); } }
  if (v === 2) { ddSack(g, 5, y[0] + 5, 5, 3, T.sk); ddSack(g, 11, y[0] + 5, 5, 3, T.sk); ddBox(g, 2, y[1] + 2, 5, 3, T.lq); R(g, T.br[3], 4, y[1] + 3, 1, 1); R(g, T.br[3], 10, y[1], 1, 4); R(g, T.br[2], 8, y[1] + 1, 5, 1); R(g, T.br[4], 8, y[1] + 3, 2, 1); R(g, T.br[4], 12, y[1] + 3, 2, 1); [T.bl, T.og, CCT.rd, T.jd].forEach((c, i) => ddRoll(g, 2 + i * 3, y[2] + (i & 1), 5 - (i & 1), c)); }
});
ddDef('COUNTER', (g, v) => {
  const W = DDT.wb, D = CCT.wd;
  R(g, OUT, 0, 0, 16, 20); R(g, W[4], 0, 1, 16, 1); R(g, W[3], 0, 2, 16, 4); R(g, W[2], 2, 3, 5, 1); R(g, W[2], 10, 4, 4, 1); R(g, W[1], 0, 6, 16, 1); R(g, OUT, 0, 7, 16, 1);
  R(g, D[1], 0, 8, 16, 10); R(g, D[0], 0, 18, 16, 1); for (const x of [1, 9]) { ddBox(g, x, 9, 6, 8, D); R(g, D[3], x + 1, 10, 4, 2); R(g, DDT.br[3], x + 2, 13, 2, 1); }
  ccL(g, (q) => {
    if (v === 1) { ddBox(q, 3, 1, 10, 4, DDT.dl); R(q, DDT.dl[0], 4, 2, 8, 2); for (let i = 0; i < 4; i++) { R(q, DDT.yl[4], 4 + i * 2, 2, 1, 1); R(q, DDT.yl[3], 4 + i * 2, 3, 1, 1); } }
    if (v === 2) { ddBox(q, 2, 1, 4, 4, CCT.cl, 0); ddBox(q, 6, 1, 4, 4, CCT.cl, 0); R(q, CCT.cl[1], 5, 1, 1, 4); R(q, '#8a7a70', 3, 2, 2, 1); R(q, '#8a7a70', 7, 2, 2, 1); R(q, '#8a7a70', 7, 4, 2, 1); R(q, DDT.wh[3], 12, 0, 1, 3); R(q, DDT.ink[1], 12, 3, 1, 2); }
    if (v === 3) { ddTeapot(q, 3, 0, DDT.po); ddCup(q, 11, 3); }
  });
});
ddDef('ANVIL', (g) => {
  ccSh(g, 2, 13, 12); const I = CCT.ir;
  ccL(g, (q) => { ddPot(q, 8, 10, [9, 9, 9, 9, 10], CCT.wd); ddHoop(q, 4, 12, 9); });
  ccL(g, (q) => { ddBox(q, 4, 8, 9, 2, I, 0); R(q, I[2], 6, 6, 5, 2); R(q, I[1], 9, 6, 2, 2); R(q, I[3], 4, 2, 11, 4); R(q, CCT.ws[3], 4, 2, 11, 1); R(q, '#fff6ea', 5, 2, 4, 1); R(q, I[1], 4, 5, 11, 1); R(q, I[4], 1, 2, 3, 1); R(q, I[3], 1, 3, 3, 1); R(q, I[2], 3, 4, 1, 1); });
});
ddDef('CABINET', (g) => { const W = DDT.wb; ccL(g, (q) => { ddBox(q, 1, 1, 14, 20, W); R(q, W[4], 2, 1, 12, 1); R(q, W[3], 1, 2, 14, 1); R(q, W[1], 1, 3, 14, 1); for (let r = 0; r < 3; r++) { ddBox(q, 2, 4 + r * 5, 12, 5, CCT.wd); R(q, CCT.wd[3], 3, 5 + r * 5, 9, 1); } R(q, W[0], 2, 19, 12, 1); }); for (let r = 0; r < 3; r++) { R(g, OUT, 6, 6 + r * 5, 4, 2); R(g, DDT.br[4], 7, 6 + r * 5, 1, 1); R(g, DDT.br[2], 8, 6 + r * 5, 1, 1); } });
const ddPlanter = (q, cx, y, w, T) => { ddPot(q, cx, y, [w, w, w - 2, w - 2, w - 2, w - 4, w - 4], T); R(q, T[4], cx - w / 2 + 1, y, w - 4, 1); R(q, T[0], cx - w / 2 + 1, y + 2, w - 2, 1); };
ddDef('POT', (g, v) => {
  ccSh(g, 3, 19, 10);
  ccL(g, (q) => { ddPlanter(q, 8, 14, 10, v ? DDT.nb : DDT.po); if (!v) { ddLeaf(q, 8, 8, 6.5, DDT.gn, 0); } else { R(q, CCT.wd[2], 7, 9, 2, 6); R(q, CCT.wd[1], 8, 9, 1, 6); ddLeaf(q, 8, 6.5, 6.5, DDT.lf, 1); } });
  if (v) for (const [x, y] of [[3, 5], [8, 2], [10, 7], [6, 8]]) ddFlower(g, x, y, DDT.pk[3]); else { for (const [x, y] of [[5, 4], [9, 6], [5, 9]]) { R(g, DDT.gn[4], x, y, 2, 1); R(g, DDT.gn[1], x + 1, y + 1, 2, 1); } }
});
ddDef('RACK', (g) => {
  const W = DDT.wb, D = CCT.wd, I = CCT.ws;
  ccL(g, (q) => { ddBox(q, 1, 3, 14, 21, D); R(q, D[0], 2, 5, 12, 17); ddBox(q, 0, 2, 16, 3, W); ddBox(q, 0, 21, 16, 4, W); R(q, W[2], 1, 13, 14, 2); R(q, W[4], 1, 13, 14, 1); });
  ccL(g, (q) => { R(q, I[3], 3, 6, 2, 8); R(q, I[4], 3, 5, 1, 8); R(q, I[1], 4, 7, 1, 7); R(q, DDT.br[3], 2, 14, 4, 1); R(q, CCT.rd[2], 3, 15, 2, 4); });
  ccL(g, (q) => { R(q, DDT.wh[3], 8, 9, 1, 12); R(q, I[4], 8, 4, 1, 2); R(q, I[3], 7, 6, 3, 2); R(q, CCT.rd[3], 7, 8, 3, 2); });
  ccL(g, (q) => { R(q, DDT.wh[2], 12, 7, 1, 14); ddBox(q, 11, 6, 3, 5, I); });
});
ddDef('CANDLE', (g, v, f) => {
  ccSh(g, 4, 23, 8); const B = DDT.br;
  ccL(g, (q) => { ddPot(q, 8, 22, [4, 8], B); ddPot(q, 8, 13, [4, 2, 2, 2, 2, 4, 2, 2, 2], B); R(q, B[3], 3, 13, 10, 1); R(q, B[1], 3, 14, 2, 1); R(q, B[1], 11, 14, 2, 1); for (const x of [2, 7, 12]) R(q, B[4], x, 12, 3, 1); });
  ddWick(g, 3, 8, 4, f); ddWick(g, 8, 6, 6, f + 1); ddWick(g, 12, 8, 4, f + 2);
}, 260);
ddDef('BENCH', (g) => { ccSh(g, 0, 9, 16); const W = DDT.wb; ccL(g, (q) => { ddLeg(q, 2, 6, 5, W); ddLeg(q, 12, 6, 5, W); }); R(g, OUT, 0, 2, 16, 6); R(g, W[4], 0, 3, 16, 1); R(g, W[3], 0, 4, 16, 1); R(g, W[2], 3, 4, 5, 1); R(g, W[1], 0, 5, 16, 1); R(g, W[2], 0, 6, 16, 1); });
ddDef('STOVE', (g, v, f) => {
  ccSh(g, 1, 20, 14); ddOven(g, 2, 11, 12, 10, DDT.po, f, 6, 6);
  ccL(g, (q) => { ddPot(q, 7.5, 4, [5, 9, 9, 9, 7, 7], DDT.cu); R(q, DDT.cu[3], 12, 6, 2, 1); R(q, DDT.cu[3], 13, 5, 1, 1); R(q, OUT, 7, 2, 1, 1); R(q, DDT.cu[4], 6, 3, 3, 1); });
  ccWisp(g, 13, 4, f);
}, 300);
ddDef('MSTOVE', (g, v, f) => {
  ccSh(g, 1, 20, 14); ddOven(g, 2, 11, 12, 10, DDT.sn, f, 6, 6);
  ccL(g, (q) => { ddPot(q, 8, 4, [6, 8, 10, 10, 10, 8, 6], DDT.ink); R(q, CCT.cl[3], 5, 4, 6, 1); R(q, CCT.cl[2], 7, 3, 2, 1); R(q, DDT.ink[3], 1, 6, 2, 1); });
  ccWisp(g, 9, 3, f, 'rgba(190,224,180,.65)');
}, 300);
ddDef('MAT', (g) => { ccL(g, (q) => { ddWeave(q, 1, 3, 14, 11, DDT.st); for (const y of [3, 13]) R(q, CCT.rd[2], 2, y, 12, 1); }); ccL(g, (q) => { ccLog(q, 2, 3, 12, 4, DDT.wt); R(q, DDT.wt[1], 2, 6, 12, 1); for (const x of [2, 13]) R(q, DDT.bl[2], x, 3, 1, 4); }); });
ddDef('BEDROLL', (g) => { ccL(g, (q) => { ddBox(q, 1, 4, 14, 9, DDT.nb, 2); ddBox(q, 2, 5, 4, 7, DDT.wt); R(q, DDT.nb[4], 7, 5, 1, 7); R(q, DDT.nb[1], 10, 6, 1, 5); }); });
ddDef('CTABLE', (g) => {
  R(g, 'rgba(20,16,30,.3)', 2, 19, 28, 3);
  ccL(g, (q) => { ddLeg(q, 3, 16, 5, CCT.dk); ddLeg(q, 27, 16, 5, CCT.dk); ddBox(q, 1, 4, 30, 14, CCT.wd, 2); ddBox(q, 3, 5, 26, 10, DDT.lq, 1); R(q, DDT.lq[1], 4, 6, 24, 8); R(q, DDT.lq[2], 4, 7, 24, 7); });
  for (const [x, y] of [[7, 7], [11, 7], [17, 9]]) { ccL(g, (q) => { R(q, CCT.cl[4], x, y, 3, 4); R(q, CCT.cl[2], x, y + 3, 3, 1); }); R(g, '#d0402e', x + 1, y + 1, 1, 2); }
  ccL(g, (q) => { DDT.br.slice(1).forEach((c, i) => R(q, c, 23, 12 - i * 2, 4, 1)); ['#d8d8de', '#d0402e'].forEach((c, i) => R(q, c, 23, 11 - i * 2, 4, 1)); });
});
ddDef('WATERJAR', (g) => {
  ccSh(g, 2, 15, 12); ccL(g, (q) => { ddPot(q, 8, 3, [12, 12, 14, 14, 14, 14, 14, 14, 12, 12, 10, 10, 8], DDT.gl); R(q, DDT.gl[4], 2, 3, 12, 1); R(q, DDT.gl[1], 1, 9, 14, 1); });
  R(g, '#2c5f8e', 3, 4, 10, 2); R(g, '#5aa2d6', 4, 4, 5, 1); R(g, '#d4eefa', 5, 4, 2, 1);
  ccL(g, (q) => { ccLog(q, 9, 1, 6, 1, DDT.wh); ddPot(q, 8, 1, [5, 5, 3], DDT.wh); });
  const T = DDT.gl; R(g, T[4], 6, 10, 1, 1); R(g, T[4], 5, 11, 1, 1); R(g, T[4], 7, 11, 2, 1); R(g, T[4], 10, 10, 1, 1);
});
const ddWineJar = (g, cx, y, w, h, T = DDT.po) => { const p = []; for (let j = 0; j < h; j++) p.push(j < 1 || j > h - 2 ? w - 2 : w); ccL(g, (q) => { ddPot(q, cx, y + 2, p, T); R(q, CCT.rd[2], Math.round(cx - w / 2) + 1, y, w - 2, 2); R(q, CCT.rd[4], Math.round(cx - w / 2) + 2, y, 2, 1); }); const x = Math.round(cx) - 2; R(g, CCT.cl[3], x + 1, y + 4, 3, 3); R(g, '#a8382c', x + 2, y + 5, 1, 1); };
ddDef('WINEJARS', (g) => { ccSh(g, 0, 15, 16); ddWineJar(g, 4, 2, 7, 9); ddWineJar(g, 12, 2, 7, 9); ddWineJar(g, 8, 6, 8, 9); });
ddDef('STEAMER', (g, v, f) => {
  ccSh(g, 1, 19, 14); ccL(g, (q) => ddBox(q, 2, 17, 12, 4, DDT.ink)); for (let i = 0; i < 3; i++) { const y = 14 - i * 4; ccL(g, (q) => { R(q, DDT.wh[3], 1, y, 14, 3); R(q, DDT.wh[4], 1, y, 12, 1); R(q, DDT.wh[1], 13, y, 2, 3); for (const x of [5, 9]) R(q, DDT.wh[1], x, y + 1, 1, 2); }); }
  ccL(g, (q) => { ddPot(q, 8, 3, [10, 14], DDT.wh); R(q, CCT.wd[2], 7, 2, 2, 1); }); ccWisp(g, 3, 8, f); ccWisp(g, 12, 8, f + 2);
}, 320);
ddDef('CHOPBLOCK', (g) => ddTable(g, DDT.wb, (g) => { ccL(g, (q) => { ddBox(q, 2, 4, 7, 4, DDT.wh); }); ccL(g, (q) => { ddBox(q, 2, 2, 5, 3, CCT.ws, 0); R(q, CCT.wd[1], 7, 2, 2, 1); }); ccL(g, (q) => { ddPot(q, 12, 3, [4, 4, 4], DDT.wt); ddBall(q, 12, 2.5, 2.5, 2.5, ramp('#8cc05a')); }); }));
ddDef('TEABASK', (g) => { ccSh(g, 0, 13, 16); ccL(g, (q) => { ddWeave(q, 1, 6, 8, 8, DDT.sk); R(q, DDT.sk[4], 1, 6, 8, 1); ddBall(q, 5, 5.5, 3.5, 2, DDT.wh); }); ccL(g, (q) => { ddBall(q, 11, 5, 3.7, 3, DDT.lf); ddWeave(q, 7, 6, 8, 9, DDT.wh); R(q, DDT.wh[4], 7, 6, 8, 1); }); R(g, '#c8402a', 10, 9, 3, 3); R(g, '#f6dc6a', 11, 10, 1, 1); });
ddDef('BELLOWS', (g) => { ccSh(g, 1, 15, 14); const W = DDT.wb; ccL(g, (q) => { R(q, CCT.ir[3], 0, 10, 3, 1); R(q, CCT.ir[1], 0, 11, 3, 1); ddBox(q, 2, 5, 12, 11, W); R(q, W[3], 3, 6, 10, 2); R(q, W[0], 2, 8, 12, 1); for (const x of [6, 10]) R(q, W[1], x, 9, 1, 6); }); ccL(g, (q) => { ddLeg(q, 11, 2, 5, W); ddBox(q, 9, 0, 6, 3, DDT.wh); }); for (const [x, y] of [[3, 10], [12, 10], [3, 14], [12, 14]]) R(g, CCT.ir[4], x, y, 1, 1); });
const ddCoal = ramp('#3a3644');
ddDef('COALBASK', (g) => { ccSh(g, 2, 11, 12); ccL(g, (q) => { ddBall(q, 6, 4, 3, 3, ddCoal); ddBall(q, 11, 4, 2.5, 2.5, ddCoal); ddBall(q, 8.5, 3, 2.5, 2.5, ddCoal); ddWeave(q, 2, 5, 12, 8, DDT.sk, 2); R(q, DDT.sk[4], 2, 5, 12, 1); R(q, DDT.sk[2], 2, 6, 12, 1); }); });
ddDef('QUENCH', (g) => { ccSh(g, 2, 15, 12); const W = CCT.wd; ccL(g, (q) => { ddPot(q, 8, 4, [12, 14, 14, 14, 14, 14, 14, 14, 12, 12, 12, 12], W); for (const x of [4, 7, 10]) R(q, W[1], x, 7, 1, 8); ddHoop(q, 1, 9, 14); ddHoop(q, 2, 13, 12); R(q, W[4], 2, 4, 12, 1); }); R(g, '#24405a', 3, 5, 10, 2); R(g, '#5a9ab8', 4, 5, 4, 1); ccL(g, (q) => { for (let i = 0; i < 6; i++) R(q, CCT.ws[i < 2 ? 4 : 2], 13 - (i >> 1), i, 1, 1); R(q, '#f8a03c', 10, 6, 1, 1); }); });
ddDef('TOOLRACK', (g) => {
  const W = DDT.wb, I = CCT.ws; ccL(g, (q) => { ddBox(q, 1, 2, 14, 14, CCT.wd); R(q, CCT.wd[3], 2, 3, 11, 1); R(q, W[4], 1, 2, 14, 1); R(q, CCT.wd[1], 2, 9, 12, 1); });
  ccL(g, (q) => { R(q, DDT.wh[3], 4, 7, 1, 8); ddBox(q, 2, 4, 5, 3, I); }); ccL(g, (q) => { R(q, I[4], 9, 4, 1, 6); R(q, I[2], 10, 4, 1, 6); R(q, CCT.rd[2], 9, 10, 2, 3); }); ccL(g, (q) => { R(q, I[3], 12, 4, 1, 9); R(q, I[1], 13, 5, 1, 8); });
  ccL(g, (q) => { ddBox(q, 2, 18, 12, 7, CCT.rd); R(q, CCT.rd[1], 2, 20, 12, 1); R(q, DDT.br[3], 7, 20, 2, 2); });
});
ddDef('GRIND', (g) => { ccSh(g, 1, 15, 14); const W = DDT.wb; ccL(g, (q) => { ddBox(q, 1, 12, 14, 5, W); }); R(g, '#3a7a9a', 3, 12, 10, 2); R(g, '#8fd0e8', 4, 12, 3, 1); ccL(g, (q) => ddBall(q, 7, 6.5, 5.8, 5.8, CCT.st)); for (const [x, y, w, h] of [[5, 3, 4, 1], [4, 4, 1, 4], [9, 5, 1, 3], [5, 9, 4, 1]]) R(g, CCT.st[1], x, y, w, h); ccL(g, (q) => { ddLeg(q, 6, 6, 8, W); }); ccL(g, (q) => { R(q, CCT.ir[3], 8, 6, 5, 1); R(q, CCT.rd[3], 13, 3, 2, 4); R(q, CCT.rd[1], 14, 4, 1, 3); }); R(g, CCT.ir[4], 6, 6, 1, 1); });
const ddLogEnd = (q, cx, cy, r = 2.6) => { ddBall(q, cx, cy, r, r, CCT.wd); ddBall(q, cx, cy, r - .9, r - .9, DDT.wh); R(q, DDT.wh[1], Math.floor(cx), Math.floor(cy), 1, 1); };
ddDef('FIREWOOD', (g) => { ccSh(g, 0, 15, 16); for (const [x, y] of [[3, 14], [8, 14], [13, 14], [5.5, 9.5], [10.5, 9.5]]) ccL(g, (q) => ddLogEnd(q, x, y)); ccL(g, (q) => { ccLog(q, 3, 4, 10, 3, CCT.wd); R(q, DDT.wh[3], 12, 4, 2, 3); }); R(g, CCT.cl[2], 7, 3, 1, 5); });
ddDef('WOODPILE', (g) => { ccSh(g, 0, 15, 16); for (const [x, y] of [[3, 14], [8, 14], [13, 14], [5.5, 9.5], [10.5, 9.5], [8, 5]]) ccL(g, (q) => ddLogEnd(q, x, y)); });
ddDef('CAULDRON', (g, v, f) => {
  ccSh(g, 0, 20, 16); ccL(g, (q) => { ddBall(q, 2.5, 18.5, 2.3, 2.3, CCT.st); ddBall(q, 13.5, 18.5, 2.3, 2.3, CCT.st); }); ccFire(g, 8, 21, 9, 7, f);
  ccL(g, (q) => { ddPot(q, 8, 7, [14, 14, 14, 14, 14, 12, 12, 10, 6], CCT.ir); R(q, CCT.ir[4], 1, 7, 13, 1); }); R(g, '#e8c888', 2, 8, 12, 1); R(g, '#f8e4b0', 4, 8, 3, 1); R(g, '#e87a4a', 9 + (f & 1), 8, 1, 1); R(g, CCT.ir[0], 1, 9, 14, 1);
  ccWisp(g, 5, 6, f); ccWisp(g, 11, 6, f + 2);
}, 300);
ddDef('LTABLE', (g, v) => {
  ccSh(g, 0, 15, 16); const W = DDT.wb; const a = v === 0 ? 1 : 0, b = v === 2 ? 15 : 16;
  ccL(g, (q) => { if (v === 0) ddLeg(q, 2, 10, 7, W); if (v === 2) ddLeg(q, 12, 10, 7, W); R(q, W[3], a, 4, b - a, 6); R(q, W[4], a, 4, b - a, 1); R(q, W[2], 3, 6, 5, 1); R(q, W[2], 9, 8, 4, 1); R(q, W[1], a, 10, b - a, 2); }); if (v !== 0) { R(g, W[4], 0, 4, 1, 1); R(g, W[3], 0, 5, 1, 5); R(g, W[1], 0, 10, 1, 2); }
  ccL(g, (q) => { if (v === 1) { ddTeapot(q, 5, 2, DDT.cd); } else { ddPot(q, v ? 6 : 8, 4, [6, 5, 3], DDT.wt); R(q, DDT.og[3], v ? 4 : 6, 3, 4, 1); R(q, CCT.rd[3], v ? 11 : 12, 4, 1, 4); } });
});
ddDef('ARMOR', (g) => {
  ccSh(g, 2, 25, 12); const W = DDT.wb, I = CCT.ws, L = ramp('#a86a40');
  ccL(g, (q) => { ddLeg(q, 7, 18, 8, W); ddBox(q, 3, 24, 10, 3, W); });
  ccL(g, (q) => { ddPot(q, 8, 10, [8, 8, 8, 8, 8, 8, 10, 10, 12, 12], L); for (const y of [13, 16, 19]) { R(q, L[0], 3, y, 10, 1); for (let x = 4; x < 12; x += 2) R(q, DDT.br[4], x, y - 1, 1, 1); } R(q, CCT.rd[2], 4, 15, 8, 1); R(q, CCT.rd[3], 4, 15, 3, 1); });
  ccL(g, (q) => { ddBall(q, 3, 11, 2.2, 2.4, L); ddBall(q, 13, 11, 2.2, 2.4, L); R(q, L[1], 1, 12, 4, 1); R(q, L[1], 11, 12, 4, 1); });
  ccL(g, (q) => { ddPot(q, 8, 3, [4, 6, 8, 8, 10], CCT.sl); R(q, DDT.br[3], 3, 7, 10, 1); R(q, CCT.rd[3], 7, 0, 2, 3); R(q, CCT.rd[2], 9, 1, 2, 3); }); R(g, '#2a1822', 5, 8, 6, 2);
});
ddDef('CLOTH', (g) => {
  ccSh(g, 0, 23, 16); const W = DDT.gn; ccL(g, (q) => { for (const x of [0, 14]) ddLeg(q, x, 2, 22, DDT.wh); R(q, DDT.wh[1], 1, 4, 14, 1); });
  for (const [x, h, T] of [[2, 10, DDT.wt], [6, 14, DDT.bl], [10, 11, DDT.pk]]) { ccL(g, (q) => { ddBox(q, x, 5, 4, h, T, 0); R(q, T[1], x + 2, 7, 1, h - 3); }); R(g, '#e8bc4c', x + 1, 3, 1, 2); }
});
ddDef('OLAMP', (g, v, f) => {
  const B = DDT.br, y = v ? 12 : 10; if (v) R(g, OUT, 7, 0, 1, 12); else ccSh(g, 4, 21, 8);
  ccL(g, (q) => { if (!v) { ddPot(q, 8, 13, [2, 2, 2, 2, 4, 2, 2, 2, 8], CCT.wd); } ddPot(q, 8, y, [10, 10, 8, 4], B); R(q, B[4], 3, y, 9, 1); });
  R(g, '#6a3a1a', 5, y, 6, 1); ddFlm(g, 7, y, f, 1);
}, 260);
ddDef('HEARTH', (g) => { ccSh(g, 1, 11, 14); ccL(g, (q) => { ddBox(q, 1, 3, 14, 9, CCT.br, 2); }); R(g, CCT.br[0], 4, 5, 8, 4); R(g, '#2a1c24', 5, 5, 6, 3); for (const [x, y] of [[4, 3], [8, 3], [11, 10], [7, 10], [3, 10]]) R(g, CCT.br[1], x, y, 1, 2); R(g, '#8a8490', 5, 7, 6, 1); R(g, '#b8b2b8', 6, 7, 2, 1); R(g, '#5a3a30', 7, 6, 4, 1); });
ddDef('JARS', (g, v) => { ccSh(g, 1, 11, 14); const jar = (cx, y, h) => ccL(g, (q) => { ddPot(q, cx, y, [4, 6].concat(Array(h - 3).fill(7), [5]), DDT.py); R(q, DDT.py[4], cx - 2, y, 4, 1); }); jar(v ? 11 : 4.5, 3, 9); jar(v ? 4 : 11.5, 6, 6); const x = v ? 3 : 10; R(g, '#2a1420', x, 6, 3, 2); R(g, '#2a1420', x + 2, 8, 1, 1); });

/* ---------- 街面 ---------- */
ddDef('STALL', (g, v) => {
  const F = v ? [CCT.rd, DDT.yl, DDT.gn] : [DDT.pk, DDT.wt, DDT.pu];
  ddStall(g, v ? '#3f8a90' : '#d8574c', '#f1ead8', DDT.wb, (q) => { for (let i = 0; i < 4; i++) { const x = 1.9 + i * 4; if (v) { ddBall(q, x, 14, 2, 2, F[i % 3]); ddBall(q, x + 1.5, 15, 1.6, 1.6, F[(i + 1) % 3]); } else { R(q, DDT.lf[2], Math.round(x) - 1, 15, 3, 2); ddBall(q, x + .1, 13.5, 1.9, 1.9, F[i % 3]); } } });
});
ddDef('STATUE', (g) => {
  ccSh(g, 1, 27, 14); const S = CCT.st;
  ccL(g, (q) => { ddBox(q, 1, 22, 14, 7, S); R(q, S[4], 2, 22, 12, 1); R(q, S[3], 1, 23, 13, 1); R(q, S[0], 2, 26, 12, 1); });
  ccL(g, (q) => { ddPot(q, 8, 11, [8, 10, 12, 12, 12, 12, 12, 10, 10, 12, 12], S); }); ccL(g, (q) => { ddBall(q, 8, 6.5, 5.4, 5, S); R(q, S[3], 6, 1, 4, 2); R(q, S[4], 7, 0, 1, 2); });
  R(g, S[0], 5, 7, 1, 1); R(g, S[0], 4, 6, 1, 1); R(g, S[0], 6, 6, 1, 1); R(g, S[0], 10, 7, 1, 1); R(g, S[0], 9, 6, 1, 1); R(g, S[0], 11, 6, 1, 1); R(g, S[0], 7, 9, 2, 1); R(g, S[1], 6, 13, 1, 2); ccL(g, (q) => ddBox(q, 6, 15, 4, 3, DDT.br)); for (const [x, y] of [[2, 27], [3, 26], [12, 21]]) R(g, '#6a9a52', x, y, 2, 1);
});
ddDef('SIGN', (g) => { ccSh(g, 4, 17, 8); const W = DDT.wb; ccL(g, (q) => { ddLeg(q, 7, 8, 11, CCT.wd); ddBox(q, 1, 2, 12, 7, W); R(q, W[3], 13, 3, 1, 5); R(q, W[2], 14, 4, 1, 3); R(q, W[4], 2, 2, 10, 1); }); R(g, CCT.wd[0], 3, 5, 8, 1); R(g, CCT.wd[0], 9, 4, 1, 3); R(g, CCT.wd[0], 10, 5, 2, 1); R(g, CCT.ir[4], 7, 3, 1, 1); });
ddDef('CROP', (g, v) => { const T = DDT.yl; for (let i = 0; i < 4; i++) { const x = 1 + i * 4 + (v && i % 2 ? -1 : 0), y = 2 + ((i + v) % 2) * 2; R(g, '#8fa04a', x + 1, y + 6, 1, 14 - y); R(g, '#b0bc58', x + 2, y + 9, 1, 2); R(g, '#7a8a3c', x, y + 11, 1, 2); R(g, T[1], x, y + 1, 3, 6); R(g, T[3], x, y + 1, 2, 5); R(g, T[4], x + (v ? 1 : 0), y, 1, 6); R(g, T[2], x + 1, y + 3, 1, 1); R(g, T[2], x, y + 5, 1, 1); } });
ddDef('MUSHROOM', (g) => { for (const [cx, y, s] of [[5, 4, 4.4], [11.5, 9, 3.4]]) { ccL(g, (q) => { R(q, CCT.cl[4], cx - 1.5 | 0, y + 2, 2, 4); R(q, CCT.cl[2], (cx - 1.5 | 0) + 2, y + 2, 1, 4); ccMask(q, (m) => ddBall(m, cx, y + 2, s, s, CCT.rd), (x, yy) => yy < y + 3); }); R(g, '#fff6ea', cx - 2 | 0, y, 2, 1); R(g, '#fff6ea', cx + 1 | 0, y + 1, 1, 1); } });
ddDef('TOMB', (g, v) => { ccSh(g, 2, 17, 12); const S = CCT.st; ccL(g, (q) => { ddBox(q, 3, 2, 10, 15, S, 3); R(q, S[3], 4, 4, 2, 11); ddBox(q, 2, 15, 12, 4, S); }); if (v) { R(g, S[0], 7, 5, 2, 8); R(g, S[4], 9, 5, 1, 8); ddFlower(g, 3, 14, '#f4f0e6'); ddFlower(g, 10, 15, DDT.pk[3]); } else { for (const y of [6, 8, 10]) R(g, S[0], 6, y, y === 10 ? 3 : 4, 1); R(g, '#6a9a52', 11, 3, 2, 2); R(g, '#6a9a52', 10, 2, 1, 1); } R(g, '#5a8a48', 2, 17, 3, 1); R(g, '#7aac5a', 3, 16, 1, 1); });
ddDef('FIRE', (g, v, f) => { R(g, 'rgba(20,16,30,.28)', 1, 16, 14, 3); ccL(g, (q) => { ccLog(q, 3, 13, 11, 3, CCT.wd); R(q, DDT.wh[3], 2, 13, 2, 3); }); ccFire(g, 8, 15, 9, 13, f); ccL(g, (q) => { for (const x of [2.4, 7.9, 13.4]) ddBall(q, x, x === 7.9 ? 17 : 15.6, 2.2, 1.9, CCT.st); }); }, 240);
ddDef('BOARD', (g, v) => {
  if (v) { R(g, OUT, 6, 0, 4, 6); R(g, '#f6d04a', 7, 1, 2, 2); R(g, '#f6d04a', 7, 4, 2, 1); }
  g.translate(0, 5); ddBoard(g, DDT.wb, 2, 15, 23, (g) => { R(g, CCT.wd[1], 2, 5, 12, 10); ddPaper(g, 2, 5, 5, 6, 1); ddPaper(g, 8, 4, 6, 6, 0, DDT.yl); ddPaper(g, 6, 9, 7, 6, 1); for (const [x, y] of [[4, 5], [10, 4], [9, 9]]) R(g, '#e8543c', x, y, 1, 1); }, CCT.rd); g.translate(0, -5);
});
ddDef('SCARECROW', (g) => {
  ccSh(g, 4, 27, 8); const S = DDT.st;
  ccL(g, (q) => { ddLeg(q, 7, 18, 11, CCT.wd); R(q, S[3], 0, 12, 3, 3); R(q, S[2], 13, 12, 3, 3); R(q, S[4], 0, 14, 1, 2); R(q, S[1], 15, 14, 1, 2); ddBox(q, 2, 11, 12, 4, CCT.rd); ddPot(q, 8, 12, [8, 8, 8, 8, 8, 10, 10, 10], CCT.rd); R(q, S[3], 4, 20, 2, 2); R(q, S[2], 9, 20, 3, 2); });
  R(g, '#e8bc4c', 9, 16, 3, 3); R(g, CCT.rd[1], 9, 16, 1, 1);
  ccL(g, (q) => { ddBall(q, 8, 7.5, 4, 4, CCT.cl); }); R(g, OUT, 6, 7, 1, 2); R(g, OUT, 9, 7, 1, 2); R(g, '#e89a80', 5, 9, 1, 1); R(g, '#e89a80', 10, 9, 1, 1); R(g, OUT, 7, 9, 2, 1);
  ccL(g, (q) => { ddPot(q, 8, 1, [3, 6, 8], S); ddBox(q, 1, 4, 14, 2, S); R(q, CCT.rd[2], 4, 3, 8, 1); });
});
ddDef('COAL', (g, v) => { ccSh(g, 1, 10, 14); const T = ddCoal; for (const [x, y, r] of v ? [[4, 8.5, 3], [12, 8.5, 3], [8, 7, 4]] : [[5, 5, 3.4], [11, 5.5, 3.2], [3.6, 8.8, 2.8], [8, 8.6, 3.2], [12.6, 9, 2.6]]) ccL(g, (q) => ddBall(q, x, y, r, r * .85, T)); });
ddDef('CART', (g, v) => {
  ccSh(g, 1, 13, 14); const W = DDT.wb;
  if (v < 2) { const T = v ? ramp('#b4603c') : ddCoal; ccL(g, (q) => { ddBall(q, 5, 4, 3, 3, T); ddBall(q, 11, 4, 3, 3, T); ddBall(q, 8, 3, 3, 3, T); }); }
  ccL(g, (q) => { ddBox(q, 1, 5, 14, 8, W); R(q, W[3], 2, 6, 12, 1); R(q, W[1], 1, 9, 14, 1); for (const x of [4, 10]) { R(q, CCT.ir[3], x, 5, 1, 8); R(q, CCT.ir[1], x + 1, 5, 1, 8); } }); if (v === 2) { R(g, W[0], 2, 5, 12, 2); R(g, W[4], 1, 4, 14, 1); }
  for (const x of [4, 12]) { ccL(g, (q) => ddBall(q, x, 13, 2.4, 2.4, CCT.ir)); R(g, CCT.ir[4], x - 1, 12, 1, 1); }
});
ddDef('BONES', (g, v) => {
  const B = CCT.bn; if (v === 0) { ccL(g, (q) => { ddBall(q, 5.5, 4.2, 3.6, 3.2, B); R(q, B[3], 4, 6, 4, 2); }); R(g, OUT, 3, 4, 2, 2); R(g, OUT, 6, 4, 2, 2); R(g, OUT, 5, 7, 1, 1); ccL(g, (q) => { R(q, B[3], 10, 6, 5, 1); R(q, B[4], 10, 5, 1, 1); R(q, B[4], 14, 5, 1, 1); R(q, B[2], 10, 7, 1, 1); R(q, B[2], 14, 7, 1, 1); }); }
  else if (v === 1) ccL(g, (q) => { R(q, B[3], 2, 4, 12, 1); for (let i = 0; i < 4; i++) { R(q, B[4], 3 + i * 3, 2, 1, 2); R(q, B[2], 3 + i * 3, 5, 1, 3); R(q, B[1], 4 + i * 3, 7, 1, 1); } });
  else ccL(g, (q) => { for (let i = 0; i < 6; i++) R(q, B[3], 3 + i, 2 + i, 2, 1); R(q, B[4], 2, 2, 2, 1); R(q, B[4], 3, 1, 1, 1); R(q, B[2], 8, 8, 2, 1); R(q, B[2], 10, 7, 1, 1); for (let i = 0; i < 4; i++) R(q, B[2], 13 - i, 2 + i, 1, 1); });
});
ddDef('BANNER', (g, v, f) => {
  ccSh(g, 1, 29, 8); ccL(g, (q) => { ddBox(q, 1, 27, 6, 4, CCT.st); ddLeg(q, 3, 3, 25, DDT.wb); ddBall(q, 4, 1.8, 1.8, 1.8, DDT.br); });
  ccL(g, (q) => { const T = DDT.nb; ccFlag(q, 5, 4, 10, 12, T, f * 2); for (const [x, y, w] of [[10, 6, 1], [9, 7, 3], [7, 8, 7], [8, 9, 5], [8, 10, 5], [8, 11, 2], [11, 11, 2]]) R(q, DDT.yl[y < 9 ? 4 : 3], x - 1, y + (f && x > 9 ? 1 : 0) + 1, w, 1); });
});
ddDef('HIDERACK', (g, v) => {
  ccSh(g, 0, 21, 16); const W = DDT.wb, H = v ? ramp('#a4a4b2') : ramp('#cf9a62');
  ccL(g, (q) => { for (const x of [0, 14]) ddLeg(q, x, 3, 19, W); ccLog(q, 0, 2, 16, 2, W); });
  ccL(g, (q) => { [[4, 2], [10, 2], [10], [10], [8], [8], [8], [8], [8], [10], [10], [10], [4, 2]].forEach((p, j) => { const w = p[0] === 4 ? 10 : p[0], x = 8 - w / 2; if (p[0] === 4) { R(q, H[3], 3, 5 + j, 3, 1); R(q, H[1], 10, 5 + j, 3, 1); return; } R(q, H[2], x, 5 + j, w, 1); R(q, H[3], x, 5 + j, j < 5 ? 5 : 2, 1); R(q, H[1], x + w - 1, 5 + j, 1, 1); }); R(q, H[2], 6, 5, 4, 1); });
  R(g, H[4], 5, 7, 2, 1); R(g, H[4], 5, 8, 1, 2); for (const [x, y] of [[7, 11], [9, 14], [6, 14]]) R(g, H[1], x, y, 2, 1); for (const [x, y] of [[2, 5], [13, 5], [2, 17], [13, 17]]) R(g, '#f0e6cc', x, y, 1, 1);
});
ddDef('VAT', (g) => { ccSh(g, 1, 12, 14); const W = CCT.wd; ccL(g, (q) => { ddPot(q, 8, 3, [12, 14, 14, 14, 14, 14, 14, 14, 12, 12, 12], W); for (const x of [4, 7, 10]) R(q, W[1], x, 6, 1, 7); ddHoop(q, 1, 8, 14); ddHoop(q, 2, 12, 12); R(q, W[4], 2, 3, 12, 1); }); R(g, '#5a3a2a', 3, 4, 10, 2); R(g, '#8a5c3c', 4, 4, 4, 1); ccL(g, (q) => { ddBox(q, 9, 1, 4, 6, ramp('#cf9a62')); }); });
ddDef('KILNGOD', (g, v, f) => {
  ccSh(g, 1, 27, 14); ccL(g, (q) => { ddBox(q, 1, 23, 14, 6, CCT.st); R(q, CCT.st[4], 2, 23, 12, 1); });
  ccL(g, (q) => ccMask(q, (m) => ccBrick(m, 1, 1, 14, 22, CCT.br, 3, 5, 9), (x, y) => { const a = (x + .5 - 8) / 7, b = (y + .5 - 9) / 8; return y >= 9 || a * a + b * b <= 1; })); ccArch(g, 3, 5, 10, 18, CCT.br[0]); ccArch(g, 4, 6, 8, 17, '#2a1822');
  ccL(g, (q) => { ddPot(q, 8, 13, [6, 8, 8, 8, 8, 8, 8, 8, 8, 8], CCT.rd); ddBall(q, 8, 10.5, 3, 3, ramp('#7a5a4c')); R(q, DDT.br[3], 6, 7, 4, 1); }); R(g, '#ffd878', 6, 10, 1, 1); R(g, '#ffd878', 9, 10, 1, 1); R(g, '#3a2228', 7, 12, 2, 1); R(g, DDT.br[3], 4, 20, 8, 1);
  ddFlm(g, 8, 19, f, 1); R(g, DDT.br[2], 6, 19, 5, 1); for (const x of [2, 13]) R(g, f & 1 ? '#ffd070' : '#e8903c', x, 22, 1, 1);
}, 280);
ddDef('HITCH', (g, v) => { ccSh(g, 4, 20, 8); const W = CCT.wd; ccL(g, (q) => { ddPot(q, 8, 4, [4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 6], W); ddBox(q, 5, 3, 6, 3, W); R(q, W[4], 6, 3, 4, 1); }); R(g, CCT.rd[2], 6, 8, 4, 1); ccL(g, (q) => { const I = CCT.st; R(q, I[3], 11, 10, 2, 1); R(q, I[3], 10, 11, 1, 3); R(q, I[1], 13, 11, 1, 3); R(q, I[1], 11, 14, 2, 1); }); if (v) ccL(g, (q) => { R(q, DDT.sk[3], 5, 13, 5, 1); R(q, DDT.sk[2], 3, 14, 2, 1); R(q, DDT.sk[2], 3, 15, 1, 5); }); });
ddDef('TROUGH', (g) => { ccSh(g, 0, 9, 16); const W = CCT.wd; ccL(g, (q) => { ddBox(q, 1, 3, 14, 8, W); R(q, W[4], 2, 3, 12, 1); R(q, W[1], 1, 8, 14, 1); for (const x of [3, 12]) R(q, CCT.ir[3], x, 7, 1, 4); }); R(g, '#2c5f8e', 3, 4, 10, 3); R(g, '#5aa2d6', 3, 4, 7, 1); R(g, '#d4eefa', 5, 4, 2, 1); R(g, '#7ab9e4', 8, 5, 3, 1); });
ddDef('TARGET', (g) => { ccSh(g, 2, 21, 12); ccL(g, (q) => { ddLeg(q, 3, 12, 11, DDT.wb); ddLeg(q, 11, 12, 11, DDT.wb); }); ddBull(g, 8, 8, 6.8); ccL(g, (q) => { R(q, DDT.wh[3], 10, 5, 1, 1); R(q, DDT.wh[3], 11, 4, 1, 1); R(q, CCT.cl[4], 12, 2, 2, 2); }); });
ddDef('DUMMY', (g, v) => {
  ccSh(g, 3, 23, 10); const S = DDT.st, W = CCT.wd; ccL(g, (q) => { ddLeg(q, 7, 16, 9, W); ddBox(q, 4, 23, 8, 2, W); ccLog(q, 0, 10, 16, 3, W); });
  ccL(g, (q) => { ddPot(q, 8, 8, [8, 10, 10, 10, 10, 10, 10, 10, 8], S); R(q, v ? DDT.nb[2] : CCT.rd[2], 3, 14, 10, 2); R(q, S[1], 5, 10, 1, 3); R(q, S[1], 9, 11, 1, 2); }); ccL(g, (q) => ddBall(q, 8, 4.5, 3.8, 3.6, S));
  R(g, OUT, 6, 4, 1, 1); R(g, OUT, 9, 4, 1, 1); R(g, OUT, 7, 6, 2, 1); R(g, v ? DDT.nb[3] : CCT.rd[3], 4, 2, 8, 1); if (v) { R(g, S[4], 11, 9, 2, 1); R(g, S[4], 12, 8, 1, 1); R(g, '#8a6a34', 6, 12, 3, 1); }
});
ddDef('HAY', (g, v) => { ccSh(g, 1, 13, 14); const S = DDT.yl; ccL(g, (q) => { if (v) { ddBall(q, 8, 11, 7, 4.5, S); ddBall(q, 8, 7, 5, 4.5, S); } else { ddBox(q, 1, 5, 14, 10, S, 2); R(q, S[3], 2, 6, 11, 2); } }); for (const [x, y, w] of [[3, 9, 2], [6, 11, 3], [10, 8, 2], [11, 12, 2], [4, 13, 2], [7, 7, 2]]) { R(g, S[1], x, y, w, 1); R(g, S[4], x, y - 1, 1, 1); } if (!v) for (const x of [4, 11]) R(g, CCT.wd[2], x, 5, 1, 10); });
ddDef('SACKS', (g, v) => { ccSh(g, 0, 15, 16); const a = v ? [[4, 16, 8, 8, DDT.sk], [11, 17, 9, 10, CCT.cl]] : [[5, 16, 9, 10, CCT.cl], [12, 17, 8, 8, DDT.sk]]; for (const [cx, by, w, h, T] of a) ccL(g, (q) => ddSack(q, cx, by, w, h, T, '#c8402a')); });
ddDef('FIREPAN', (g, v, f) => ddBrazier(g, 10, CCT.ir, f, 18), 240);
ddDef('RUBBLE', (g, v) => { for (let i = 0; i < 4; i++) { const x = 1 + (i % 3) * 5 + (i === 3 ? 3 : 0), y = 3 + (i === 3 ? 6 : (i + v) % 2 * 4), w = 4 + ((i + v) % 3 === 0 ? 1 : 0), T = (i + v) % 3 ? CCT.br : CCT.st; ccL(g, (q) => { ddBox(q, x, y, w, 3, T, 0); if ((i + v) % 2) q.clearRect(x + w - 1, y, 1, 1); }); } });
ddDef('NOTICE', (g) => ddBoard(g, DDT.wb, 3, 13, 26, (g) => { ddPaper(g, 2, 6, 6, 9, 1); ddPaper(g, 9, 6, 5, 7, 0, DDT.st); }, CCT.dk));
ddDef('DBOARD', (g, v) => {
  g.translate(0, 2); ddBoard(g, DDT.wb, 3, 13, 26, (g) => { if (!v) { for (const [x, y] of [[4, 7], [9, 6], [7, 12], [12, 11]]) R(g, CCT.wd[0], x, y, 1, 1); R(g, CCT.cl[4], 3, 8, 3, 2); R(g, CCT.cl[3], 4, 10, 1, 1); R(g, CCT.cl[4], 11, 12, 3, 1); } else { R(g, CCT.wd[1], 2, 6, 12, 9); ddPaper(g, 2, 6, 6, 8, 1); ddPaper(g, 9, 6, 5, 5, 0, DDT.yl); ddPaper(g, 9, 11, 5, 4, 0); } }, CCT.rd); g.translate(0, -2);
  if (v === 2) ccL(g, (q) => { R(q, DDT.wh[2], 11, 0, 1, 4); R(q, '#f6d04a', 12, 0, 3, 3); });
});
ddDef('CSIGN', (g, v, f) => {
  ccSh(g, 4, 28, 8); const W = DDT.wb; ccL(g, (q) => { ddLeg(q, 7, 3, 26, W); ddBall(q, 8, 2.5, 1.9, 1.9, W); }); ccL(g, (q) => { R(q, DDT.yl[3], 9, 4 + f, 4, 1); R(q, DDT.yl[2], 9, 5 + f, 3, 1); R(q, DDT.yl[1], 12, 5 + f, 2, 1); });
  ccL(g, (q) => { ddBox(q, 1, 9, 14, 11, DDT.wh, 1); }); const c = '#7a4418'; R(g, CCT.cl[4], 3, 11, 10, 7);
  R(g, CCT.rd[2], 5, 12, 6, 2); R(g, c, 4, 14, 8, 1); R(g, c, 12, 13, 1, 1); for (const x of [5, 9]) { R(g, c, x, 15, 2, 2); }
});
ddDef('MILE', (g) => { ccSh(g, 1, 26, 14); const S = DDT.sn; ccL(g, (q) => { ddBox(q, 3, 2, 10, 22, S, 3); R(q, S[3], 4, 5, 2, 17); ddBox(q, 1, 23, 14, 4, S); }); const c = S[0]; R(g, c, 6, 8, 5, 1); R(g, c, 8, 6, 1, 5); R(g, c, 6, 13, 5, 1); R(g, c, 6, 15, 5, 1); R(g, c, 6, 13, 1, 3); R(g, c, 10, 13, 1, 3); R(g, c, 8, 13, 1, 7); R(g, c, 6, 17, 5, 1); R(g, c, 5, 20, 7, 1); R(g, '#6a9a52', 2, 22, 3, 2); R(g, '#8abc62', 3, 21, 1, 1); R(g, '#6a9a52', 11, 3, 1, 3); });
ddDef('STABLE', (g) => { ccSh(g, 1, 16, 14); const S = CCT.st; ccL(g, (q) => { ddPot(q, 8, 9, [6, 6, 6, 6, 8, 8, 8, 8], S); }); ccL(g, (q) => { ddPot(q, 8, 2, [8, 12, 14, 14, 14, 14, 12, 12, 8], S); R(q, S[3], 2, 4, 12, 4); R(q, S[4], 4, 2, 8, 1); }); for (const x of [4, 7, 10]) R(g, S[1], x, 3, 1, 5); R(g, S[1], 3, 5, 10, 1); R(g, OUT, 5, 4, 2, 1); R(g, '#ffffff', 8, 6, 2, 1); });
ddDef('NETRACK', (g) => {
  ccSh(g, 1, 26, 14); ccL(g, (q) => { for (const x of [1, 13]) ddLeg(q, x, 2, 25, DDT.wh); ccLog(q, 0, 3, 16, 2, DDT.wh); });
  for (let y = 5; y < 22; y++) for (let x = 3; x < 13; x++) { const sag = Math.sin((x - 3) / 9 * Math.PI) * 4; if (y > 17 + sag) continue; if ((x + y) % 4 === 0 || (x - y + 40) % 4 === 0) R(g, y % 4 ? '#d8ceb0' : '#f0e8d0', x, y, 1, 1); }
  for (const [x, y] of [[4, 17], [7.5, 20.5], [11, 17]]) ccL(g, (q) => ddBall(q, x + .5, y + .5, 1.6, 1.6, DDT.og)); ccL(g, (q) => { ddBall(q, 8, 11, 2.5, 1.5, DDT.bl); R(q, DDT.bl[2], 10, 10, 1, 3); });
});
ddDef('FSTALL', (g) => ddStall(g, '#c8402e', '#e8bc4c', DDT.wb, (q) => { ddBox(q, 2, 12, 6, 4, DDT.wh); R(q, DDT.wt[4], 3, 11, 4, 1); for (const x of [10.5, 13.5]) ddBall(q, x, 14, 1.8, 2, DDT.wt); R(q, CCT.rd[2], 10, 13, 1, 1); R(q, CCT.rd[2], 13, 13, 1, 1); }));
ddDef('TWSTALL', (g, v) => { g.translate(0, -2); ddStall(g, v ? '#4a78a8' : '#c0563c', '#efe0b8', DDT.wb, (q) => { if (v) { ddRoll(q, 2, 11, 5, DDT.yl); ddRoll(q, 6, 11, 5, DDT.pu); ddRoll(q, 10, 11, 5, CCT.ws); } else { ddBall(q, 4, 14, 2.4, 2.2, CCT.rd); ddBall(q, 8.5, 14, 2.4, 2.2, DDT.yl); ddBall(q, 12.8, 14, 2.2, 2.2, DDT.gn); } }); g.translate(0, 2); });
ddDef('JFSTALL', (g, v) => ddStall(g, ['#46709a', '#b8483c', '#5a8a4a'][v], ['#e6dfcf', '#e8c86a', '#e6dfcf'][v], DDT.wb, (q) => { if (v === 0) { ddPot(q, 4, 11, [2, 4, 5, 5, 4], DDT.nb); ddPot(q, 9, 13, [6, 5, 3], DDT.wt); ddPot(q, 13, 12, [2, 3, 4, 3], CCT.rd); } if (v === 1) { ddSack(q, 4, 16, 5, 4, DDT.gn); ddSack(q, 9, 16, 5, 4, DDT.yl); ddSack(q, 13.5, 16, 4, 3, DDT.pu); } if (v === 2) { ddRoll(q, 2, 11, 5, DDT.og); ddRoll(q, 5, 12, 4, DDT.wt); ddRoll(q, 8, 11, 5, DDT.nb); ddWeave(q, 11, 12, 4, 4, DDT.sk); } }));
ddDef('WC_SHUTAN', (g) => { g.translate(0, -1); ccSh(g, 0, 24, 16); g.translate(0, -1); ddStall(g, '#3a5a88', '#e8e0d0', DDT.wb, (q) => { for (const [x, T] of [[2, DDT.nb], [6, CCT.rd]]) for (let i = 0; i < 3; i++) { R(q, T[3 - i], x, 11 + i * 2, 4, 1); R(q, CCT.cl[4], x, 12 + i * 2, 4, 1); } ddPaper(q, 11, 12, 4, 4, 0); }); g.translate(0, 2); });
ddDef('QSTALL', (g, v, f) => { ccSh(g, 0, 23, 16); ccL(g, (q) => { ccPlank(q, 1, 16, 14, 7, DDT.wb, 4, 3); R(q, DDT.wb[4], 0, 14, 16, 1); R(q, DDT.wb[3], 0, 15, 16, 1); R(q, DDT.wh[3], 14, 1, 1, 13); }); ccL(g, (q) => { for (const [x, T] of [[3, CCT.rd], [7, DDT.nb], [11, DDT.gn]]) { ddPot(q, x, 10, [2, 4, 4, 4], T); R(q, CCT.cl[4], x - 1, 9, 2, 1); } }); ccL(g, (q) => { ddBox(q, 6 - (f & 1), 1 + (f & 1), 4, 5, DDT.yl, 0); ddBox(q, 9, 1, 5, 5, DDT.yl, 0); R(q, CCT.rd[2], 9, 2, 3, 3); }); });
ddDef('GMAT', (g, v) => {
  ccL(g, (q) => { ddWeave(q, 1, 6, 14, 9, DDT.sk); R(q, CCT.dk[2], 1, 6, 1, 9); R(q, CCT.dk[1], 14, 6, 1, 9); });
  if (v === 0) { ccL(g, (q) => ddSack(q, 5, 12, 7, 7, DDT.wt)); ccL(g, (q) => ddSack(q, 11.5, 13, 5, 5, DDT.wt)); }
  else if (v === 1) [DDT.gn, CCT.rd, DDT.pu].forEach((T, i) => ccL(g, (q) => { ddPot(q, 3.5 + i * 4.5, 4, [2, 2, 4, 4, 4, 4], T); R(q, CCT.wd[3], 3 + i * 4.5 | 0, 3, 2, 1); }));
  else { ccL(g, (q) => { ccLog(q, 2, 5, 11, 5, ramp('#b07a4c')); R(q, CCT.cl[3], 5, 5, 1, 5); R(q, CCT.cl[3], 9, 5, 1, 5); }); ccL(g, (q) => { ddBox(q, 11, 1, 3, 4, DDT.br); }); }
});
ddDef('FTABLE', (g, v, f) => {
  ccSh(g, 0, 19, 16); const peach = (q, x, y) => { ddBall(q, x, y, 2, 2, DDT.pk); };
  if (v === 2) { ccL(g, (q) => { ddLeg(q, 3, 16, 5, DDT.wb); ddLeg(q, 11, 16, 5, DDT.wb); ddTop(q, 2, 13, 12, 5, DDT.wb); }); ccL(g, (q) => { ddPot(q, 5, 10, [4, 5, 3], DDT.br); ddBall(q, 11, 12, 2, 2, DDT.og); }); R(g, CCT.rd[3], 5, 5, 1, 5); R(g, '#f8b03c', 5, 4, 1, 1); ccWisp(g, 5, 4, f * 2); return; }
  ccL(g, (q) => { ddBox(q, 1, 9, 14, 12, CCT.rd); R(q, DDT.wb[3], 1, 9, 14, 2); R(q, DDT.wb[4], 1, 9, 14, 1); R(q, DDT.br[3], 1, 12, 14, 1); for (const x of [4, 8, 11]) R(q, CCT.rd[1], x, 14, 1, 6); for (let x = 1; x < 15; x += 2) R(q, DDT.br[2], x, 20, 1, 1); R(q, DDT.br[4], 7, 15, 2, 3); R(q, DDT.br[3], 6, 16, 4, 1); });
  if (v === 0) { ccL(g, (q) => { ddPot(q, 8, 6, [6, 6, 4], DDT.br); peach(q, 2.6, 7.6); peach(q, 13.2, 7.6); }); for (const x of [6, 8, 10]) { R(g, CCT.rd[3], x, 2, 1, 4); R(g, '#f8b03c', x, 1, 1, 1); } ccWisp(g, 8, 2, f * 2); }
  else { ccL(g, (q) => { ddPot(q, 8, 5, [7, 8, 6], CCT.ir); R(q, DDT.og[3], 5, 4, 6, 1); ddPot(q, 13, 3, [2, 2, 3, 3, 3], DDT.wt); ddBall(q, 2.6, 7.5, 2, 1.2, DDT.bl); }); ccWisp(g, 7, 4, f * 2); }
});
ddDef('FLANTERN', (g, v, f) => { ccSh(g, 5, 29, 6); ccL(g, (q) => { ddLeg(q, 4, 2, 27, DDT.gn); ccLog(q, 4, 3, 7, 1, DDT.wh); ddBox(q, 3, 28, 5, 3, CCT.st); }); ddLantern(g, 10, 7, 10, 9, CCT.rd, f); }, 380);
ddDef('GLANT', (g, v, f) => { ccSh(g, 5, 28, 6); ccL(g, (q) => { ddLeg(q, 5, 2, 26, CCT.dk); ccLog(q, 5, 2, 7, 1, CCT.dk); }); ddLantern(g, 11 - v, 6, 8, 7, ramp('#8a2826'), f); }, 420);
/* ---------- 玩家的家（art_home.js、art_home2.js、art_home_nanshan.js 與各區的當地家具） ---------- */
// 寬家具：本體在左下格，圖往右往上畫；變體 1 是轉過的。床：直放（頭朝北）、橫放（頭朝西）
function ddBedV(g, y, h, W, Q, mot, post) {
  ccSh(g, 1, y + h - 1, 14);
  ccL(g, (q) => { ddBox(q, 1, y + 3, 14, h - 4, W); ddBox(q, 1, y + 1, 14, 6, W, 2); R(q, W[4], 3, y + 1, 10, 1); R(q, W[1], 2, y + 6, 12, 1); });
  ccL(g, (q) => { ddBox(q, 3, y + 6, 10, 6, DDT.wt, 1); R(q, '#ffffff', 4, y + 7, 6, 1); }, '#8a7a88');
  ddQuilt(g, 1, y + 13, 14, h - 15, Q, mot); R(g, CCT.cl[4], 1, y + 13, 14, 1); R(g, CCT.cl[3], 1, y + 14, 14, 1); R(g, Q[1], 1, y + 15, 14, 1); R(g, OUT, 0, y + 13, 1, h - 15); R(g, OUT, 15, y + 13, 1, h - 15);
  ccL(g, (q) => { ddBox(q, 1, y + h - 4, 14, 3, W); if (post) for (const x of [1, 12]) { ddBox(q, x, y + 1, 3, 7, W); R(q, post, x, y + 1, 3, 1); } });
}
function ddBedH(g, y, h, W, Q, mot, post) {
  ccSh(g, 1, y + h - 1, 30);
  ccL(g, (q) => { ddBox(q, 2, y + 3, 28, h - 5, W); }); ccL(g, (q) => { ddBox(q, 6, y + 4, 7, h - 9, DDT.wt, 1); R(q, '#ffffff', 7, y + 5, 2, h - 12); }, '#8a7a88');
  ddQuilt(g, 13, y + 3, 16, h - 6, Q, mot); R(g, CCT.cl[4], 13, y + 3, 1, h - 6); R(g, CCT.cl[3], 14, y + 3, 1, h - 6); R(g, Q[1], 15, y + 3, 1, h - 6); R(g, Q[3], 16, y + 4, 11, 2); R(g, Q[1], 13, y + h - 5, 16, 2); R(g, OUT, 13, y + 2, 16, 1);
  R(g, W[2], 2, y + h - 3, 28, 1); R(g, W[4], 4, y + h - 3, 24, 1);
  ccL(g, (q) => { ddBox(q, 1, y + 1, 5, h - 3, W, 2); R(q, W[4], 2, y + 3, 1, h - 7); ddBox(q, 28, y + 3, 3, h - 5, W); if (post) for (const b of [y + 1, y + h - 5]) { R(q, post, 2, b, 3, 1); R(q, W[4], 2, b + 1, 3, 1); } });
}
ddDef('HM_BED_WOOD', (g, v) => (v ? ddBedH(g, 15, 19, DDT.wb, DDT.bl, [[6, 6], [11, 9]]) : ddBedV(g, 1, 32, DDT.wb, DDT.bl, [[3, 6], [8, 9], [3, 12]])));
ddDef('HM_BED_CARVE', (g, v) => {
  if (v) { ddBedH(g, 14, 24, DDT.dl, CCT.rd, [], DDT.br[4]); for (const [x, y] of [[18, 20], [23, 24], [18, 28]]) ddMed(g, x, y, CCT.rd[2]); R(g, DDT.br[3], 16, 33, 12, 1); return; }
  ddBedV(g, 1, 36, DDT.dl, CCT.rd, [], DDT.br[4]); for (const [x, y] of [[3, 18], [9, 23], [3, 28]]) ddMed(g, x, y, CCT.rd[2]); for (const x of [5, 7, 9]) R(g, DDT.br[3], x, 4, 2, 1); R(g, DDT.br[4], 7, 3, 2, 1);
});
ddDef('HM_SIGN', (g, v) => {
  ccSh(g, 4, 19, 8); const W = v ? CCT.dk : DDT.wh;
  ccL(g, (q) => { ddLeg(q, 7, 9, 11, CCT.wd); ddBox(q, 1, 1, 14, 10, W, 1); R(q, W[4], 2, 1, 12, 1); });
  if (v) { ddBox(g, 3, 3, 10, 6, DDT.dl, 0); R(g, DDT.yl[4], 4, 4, 5, 1); R(g, DDT.yl[3], 10, 4, 2, 1); R(g, DDT.yl[4], 4, 6, 3, 1); R(g, DDT.yl[3], 8, 6, 4, 1); }
  else { ccL(g, (q) => ddBox(q, 5, 3, 6, 6, CCT.rd, 0)); R(g, '#ffe9a8', 7, 4, 2, 1); R(g, '#ffe9a8', 6, 5, 4, 1); R(g, '#ffe9a8', 7, 7, 2, 1); for (const x of [2, 13]) R(g, CCT.ir[3], x, 3, 1, 1); }
});
ddDef('HM_BOX_WOOD', (g) => {
  ccSh(g, 1, 12, 14); const W = CCT.wd, I = CCT.st;
  ccL(g, (q) => { ddBox(q, 1, 7, 14, 7, W); ddBox(q, 1, 2, 14, 6, W, 2); R(q, W[3], 3, 3, 9, 2); R(q, W[0], 1, 8, 14, 1); for (const x of [3, 11]) { R(q, I[4], x, 2, 1, 12); R(q, I[2], x + 1, 2, 1, 12); } });
  ccL(g, (q) => ddBox(q, 6, 6, 4, 4, DDT.br)); R(g, OUT, 7, 8, 2, 1);
});
ddDef('HM_LAMP', (g, v, f) => {
  ccSh(g, 4, 19, 8); const W = CCT.wd;
  ccL(g, (q) => { ddPot(q, 8, 11, [2, 2, 4, 2, 2, 2, 2, 4, 8, 10], W); ddPot(q, 7.5, 7, [11, 11, 9, 5], DDT.po); R(q, DDT.po[3], 13, 7, 2, 1); R(q, DDT.po[4], 2, 7, 9, 1); }); R(g, '#6a3a1a', 4, 7, 7, 1); ddFlm(g, 7, 7, f, 1);
}, 280);
ddDef('HM_RUG', (g) => {
  const L = DDT.lq; for (let y = 2; y < 14; y++) { R(g, y % 2 ? CCT.cl[3] : CCT.cl[1], 0, y, 1, 1); R(g, y % 2 ? CCT.cl[3] : CCT.cl[1], 31, y, 1, 1); }
  ccL(g, (q) => { ddBox(q, 2, 2, 28, 12, L); }); R(g, CCT.cl[3], 3, 3, 26, 1); R(g, CCT.cl[2], 3, 12, 26, 1); R(g, CCT.cl[3], 3, 3, 1, 10); R(g, CCT.cl[2], 28, 3, 1, 10); R(g, DDT.yl[3], 4, 4, 24, 1); R(g, DDT.yl[3], 4, 11, 24, 1);
  ddBall(g, 16, 8, 4.5, 3, DDT.yl); ddBall(g, 16, 8, 2.4, 1.7, CCT.rd); for (const x of [8, 24]) { ddBall(g, x, 8, 2.5, 2, DDT.yl); R(g, L[1], x - 1, 7, 2, 2); }
});
ddDef('HM_HY_VASE', (g) => {
  ccSh(g, 3, 19, 10); const p = [6, 4, 4, 4, 6, 10, 12, 12, 12, 12, 12, 10, 10, 8, 8, 6, 6, 6, 8], C = ['#6aa8cc', '#6aa8cc', '#7a86c0', '#9a6ab0', '#c0506a', '#c84a3a', '#9a3428'];
  ccL(g, (q) => p.forEach((w, j) => ddPot(q, 8, 1 + j, [w], ramp(C[Math.min(6, j / 2.8 | 0)])))); for (const [x, y, h, c] of [[4, 9, 3, '#8ac8e0'], [8, 9, 5, '#b88ad0'], [11, 8, 4, '#e07a6a'], [6, 11, 2, '#e8a0b0']]) R(g, c, x, y, 1, h); R(g, '#ffffff', 4, 7, 2, 1); R(g, '#ffffff', 4, 8, 1, 2);
});
ddDef('HM_HY_HEATER', (g, v, f) => {
  ccSh(g, 1, 19, 14); ccL(g, (q) => { ddBox(q, 6, 1, 4, 5, CCT.br); R(q, CCT.br[4], 5, 1, 6, 1); });
  ccL(g, (q) => ccMask(q, (m) => ccBrick(m, 1, 5, 14, 16, CCT.br, 3, 5, 4), (x, y) => { const a = (x + .5 - 8) / 7, b = (y + .5 - 13) / 8.2; return y > 12 ? y < 21 : a * a + b * b <= 1; })); R(g, CCT.br[4], 5, 6, 3, 1); R(g, CCT.br[4], 3, 8, 2, 1);
  ccArch(g, 4, 11, 8, 10, CCT.br[4]); ccArch(g, 5, 12, 6, 9, '#2a1420'); ccFire(g, 8, 21, 5, 8, f); R(g, CCT.st[3], 3, 20, 2, 1);
}, 280);
const ddKnob = (g, x, y) => { R(g, OUT, x - 1, y, 4, 3); R(g, DDT.br[4], x, y, 1, 2); R(g, DDT.br[2], x + 1, y, 1, 2); };
ddDef('HM_CABINET', (g, v) => {
  const W = DDT.wb, D = CCT.wd;
  if (v) { ccSh(g, 1, 39, 14); ccL(g, (q) => { R(q, W[1], 2, 39, 2, 2); R(q, W[1], 12, 39, 2, 2); ddBox(q, 1, 8, 14, 32, W); ddBox(q, 1, 7, 14, 4, W); ddBox(q, 3, 13, 10, 23, D); R(q, D[3], 4, 14, 8, 1); R(q, D[3], 4, 15, 1, 19); }); ddFlowerPanel(g, 8, 20); ddKnob(g, 11, 26); return; }
  ccSh(g, 1, 39, 30); ccL(g, (q) => { for (const x of [3, 27]) R(q, W[1], x, 39, 2, 2); ddBox(q, 1, 18, 30, 22, W); ddBox(q, 0, 17, 32, 4, W); R(q, W[4], 1, 17, 30, 1); for (const x of [3, 17]) { ddBox(q, x, 22, 12, 15, D); R(q, D[3], x + 1, 23, 10, 1); R(q, D[3], x + 1, 24, 1, 11); } R(q, W[0], 15, 21, 2, 17); });
  ddFlowerPanel(g, 9, 29); ddFlowerPanel(g, 23, 29); ddKnob(g, 13, 28); ddKnob(g, 17, 28);
});
// 櫃門中間一朵刻花
function ddFlowerPanel(g, cx, cy) { const W = DDT.wh; for (const [x, y] of [[-1, -3], [-1, 2], [-4, -1], [2, -1]]) R(g, W[2], cx + x, cy + y, 2, 2); R(g, W[4], cx - 1, cy - 1, 2, 2); }
ddDef('HM_MEDCAB', (g) => {
  ccSh(g, 1, 21, 14); const W = DDT.wb; ccL(g, (q) => { ddBox(q, 1, 2, 14, 21, CCT.wd); ddBox(q, 0, 1, 16, 3, W); R(q, W[4], 1, 1, 14, 1); });
  for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) { const x = 2 + i * 4, y = 5 + j * 4; R(g, W[3], x, y, 4, 3); R(g, W[4], x, y, 3, 1); R(g, CCT.wd[0], x + 3, y, 1, 3); R(g, CCT.wd[0], x, y + 3, 4, 1); R(g, (i + j) % 3 ? CCT.cl[4] : '#e8584a', x, y + 1, 1, 1); R(g, DDT.br[4], x + 1, y + 2, 1, 1); }
});
ddDef('HM_BENCH', (g, v) => {
  const W = DDT.wb; if (v) { ccSh(g, 1, 29, 14); ccL(g, (q) => { ddLeg(q, 3, 26, 5, W); ddLeg(q, 11, 26, 5, W); ddBox(q, 1, 4, 14, 24, W, 2); for (const [x, y, h] of [[4, 7, 7], [9, 10, 9], [5, 19, 5], [11, 6, 3]]) R(q, W[1], x, y, 1, h); R(q, W[3], 2, 6, 2, 18); R(q, W[0], 3, 27, 10, 1); }); return; }
  ccSh(g, 1, 29, 30); ccL(g, (q) => { for (const x of [3, 27]) ddLeg(q, x, 26, 5, W); R(q, W[1], 5, 28, 22, 1); ddTop(q, 1, 20, 30, 7, W, 2); R(q, W[2], 7, 21, 6, 1); });
});
ddDef('HM_COUCH', (g, v) => {
  const W = DDT.dl, C = DDT.tl, P = CCT.rd;
  if (v) { ccSh(g, 1, 29, 14); ccL(g, (q) => { ddLeg(q, 2, 27, 4, W); ddLeg(q, 12, 27, 4, W); ddBox(q, 1, 3, 14, 25, W, 1); ddBox(q, 3, 5, 10, 20, C, 1); R(q, C[3], 4, 6, 3, 17); }); ccL(g, (q) => ccLog(q, 3, 5, 10, 4, P)); for (const y of [13, 19]) ddFlower(g, 8, y, DDT.yl[3], C[4]); return; }
  ccSh(g, 1, 29, 30); ccL(g, (q) => { ddLeg(q, 2, 27, 4, W); ddLeg(q, 28, 27, 4, W); ddBox(q, 1, 19, 30, 9, W, 1); R(q, W[4], 2, 25, 28, 1); ddBox(q, 3, 18, 26, 6, C, 1); R(q, C[3], 4, 19, 23, 2); }); ccL(g, (q) => { ddBox(q, 3, 17, 5, 7, P, 1); }); R(g, DDT.yl[4], 5, 20, 1, 1); for (const x of [13, 21]) ddFlower(g, x, 20, DDT.yl[3], C[4]);
});
ddDef('HM_WRACK', (g) => { ccSh(g, 1, 23, 14); const W = DDT.wb; ccL(g, (q) => { ddLeg(q, 2, 4, 19, W); ddLeg(q, 12, 4, 19, W); for (const x of [3, 13]) ddBall(q, x, 3.2, 1.7, 1.7, DDT.br); for (const y of [8, 17]) { R(q, W[4], 1, y, 14, 1); R(q, W[1], 1, y + 1, 14, 1); } ddBox(q, 0, 22, 16, 3, W); }); for (const x of [5, 8, 11]) R(g, CCT.rd[2], x, 8, 1, 2); });
ddDef('HM_ARACK', (g) => { ccSh(g, 2, 23, 12); const W = DDT.wb; ccL(g, (q) => { ddLeg(q, 7, 4, 19, W); ddBall(q, 8, 3, 2.6, 2.6, W); ddBox(q, 1, 6, 14, 3, W); ddPot(q, 8, 22, [8, 12, 12], W); }); for (const x of [2, 13]) R(g, DDT.br[4], x, 7, 1, 1); });
ddDef('HM_SHELF', (g) => {
  ccSh(g, 1, 27, 30); const W = DDT.wb, D = CCT.dk; ccL(g, (q) => { ddBox(q, 1, 2, 30, 26, W); ddBox(q, 0, 1, 32, 3, W); R(q, W[4], 1, 1, 30, 1); ddBox(q, 0, 26, 32, 3, W); });
  for (const y of [3, 15]) { R(g, D[0], 2, y + 1, 28, 10); R(g, 'rgba(20,12,30,.35)', 2, y + 1, 28, 1); R(g, D[1], 3, y + 2, 1, 8); R(g, W[4], 2, y + 11, 28, 1); } R(g, W[1], 2, 15, 28, 1); R(g, OUT, 2, 27, 28, 1); for (const x of [1, 30]) { R(g, W[x < 9 ? 3 : 1], x, 4, 1, 22); }
});
ddDef('HM_LANTERN', (g, v, f) => { ccSh(g, 2, 25, 8); ccL(g, (q) => { ddLeg(q, 4, 3, 22, DDT.wb); ccLog(q, 3, 2, 10, 2, DDT.wb); ddPot(q, 5, 24, [6, 8], CCT.st); }); ddLantern(g, 10, 7, 10, 9, CCT.rd, f); }, 380);
ddDef('HM_SCREEN', (g, v) => {
  const L = DDT.dl, T = DDT.jd;
  if (v) { ccSh(g, 2, 37, 12); ccL(g, (q) => { for (let i = 0; i < 4; i++) { const y = 6 + i * 8, x = i % 2 ? 7 : 4; R(q, L[2], x, y, 5, 9); R(q, L[4], x, y, 5, 1); R(q, CCT.cl[i % 2 ? 2 : 3], x + 1, y + 2, 3, 5); R(q, T[2], x + 1, y + 5, 3, 1); } for (let i = 1; i < 4; i++) R(q, DDT.br[3], 7, 5 + i * 8, 2, 1); }); return; }
  ccSh(g, 1, 37, 30); ccL(g, (q) => { for (let i = 0; i < 4; i++) { const x = i * 8, y = 14 + (i % 2); ddBox(q, x, y, 8, 25 - (i % 2), L, 1); R(q, CCT.cl[i % 2 ? 3 : 4], x + 1, y + 2, 6, 17); R(q, L[1], x + 1, y + 19, 6, 1); R(q, DDT.br[2], x + 2, y + 21, 4, 1); } });
  ddBall(g, 26, 20.5, 2.5, 2.5, CCT.rd); for (const [cx, by, r, c] of [[5, 30, 5, 3], [12, 31, 6, 2], [20, 31, 5, 3]]) for (let j = 0; j < r + 2; j++) { const w = Math.round(j * .8) + 1; for (let x = cx - w; x <= cx + w; x++) if (x % 8 && x % 8 !== 7) R(g, x < cx ? T[c + 1] : T[c - 1], x, by - r + j, 1, 1); }
  for (const [x, w] of [[2, 4], [9, 5], [17, 4], [25, 5]]) R(g, '#9ac4d0', x, 33, w, 1); R(g, OUT, 10, 19, 2, 1); R(g, OUT, 13, 18, 2, 1);
});
ddDef('HM_PAINT', (g) => {
  ccSh(g, 2, 25, 12); const W = DDT.wb; ccL(g, (q) => { ddLeg(q, 1, 3, 23, W); ddLeg(q, 13, 3, 23, W); ccLog(q, 0, 1, 16, 2, W); for (const x of [0, 12]) ddBox(q, x, 25, 4, 2, W, 0); });
  ccL(g, (q) => { R(q, DDT.nb[2], 3, 4, 10, 18); R(q, DDT.nb[3], 3, 4, 10, 1); R(q, CCT.cl[4], 4, 6, 8, 13); R(q, W[3], 2, 21, 12, 2); });
  ddBall(g, 9.5, 9, 2, 2, DDT.yl); for (const [cx, by, r, i] of [[6, 16, 4, 3], [9, 17, 3, 2]]) for (let j = 0; j < r; j++) R(g, DDT.jd[i], cx - j, by - r + j, j * 2 + 1, 1); R(g, '#9ac4d0', 4, 17, 8, 1); R(g, '#d0402e', 10, 18, 1, 1);
});
ddDef('HM_VASE', (g) => {
  ccSh(g, 4, 19, 8); for (const [x, y, h] of [[7, 5, 5], [5, 6, 4], [10, 7, 3]]) R(g, DDT.gn[1], x, y, 1, h); R(g, DDT.gn[3], 11, 8, 2, 1); R(g, DDT.gn[3], 3, 8, 2, 1);
  ccL(g, (q) => { ddBall(q, 4.5, 4.5, 2.4, 2.4, DDT.pk); ddBall(q, 11, 5, 2.2, 2.2, DDT.yl); ddBall(q, 8, 2.8, 2.5, 2.5, CCT.rd); }); for (const [x, y] of [[4, 4], [11, 5], [8, 3]]) R(g, '#fff0b4', x, y, 1, 1);
  ccL(g, (q) => { ddPot(q, 8, 9, [6, 4, 6, 8, 10, 10, 10, 10, 8, 8, 6], DDT.wt); }); const B = DDT.bl[2]; R(g, B, 5, 9, 6, 1); R(g, B, 4, 13, 8, 1); R(g, B, 7, 15, 2, 2); R(g, B, 5, 15, 1, 1); R(g, B, 10, 15, 1, 1); R(g, B, 5, 18, 6, 1);
});
// 獸首：盾形木牌上一張圓臉（打贏的紀念，畫得討喜）
function ddTrophy(g, face) { ccSh(g, 3, 21, 10); ccL(g, (q) => { ddLeg(q, 7, 13, 9, DDT.wb); ddBox(q, 4, 21, 8, 2, DDT.wb); ddPot(q, 8, 2, [12, 14, 14, 14, 14, 14, 14, 14, 14, 12, 10, 6], DDT.wb); }); face(g); }
const ddEyes = (g, x1, x2, y, c = '#fff6ea') => { for (const x of [x1, x2]) { R(g, OUT, x, y, 2, 2); R(g, c, x, y, 1, 1); } };
ddDef('HM_TR_ZHUHUAI', (g) => ddTrophy(g, (g) => { ccL(g, (q) => { const H = CCT.bn; for (const [x, y, h] of [[2, 1, 5], [5, 0, 4], [10, 0, 4], [13, 1, 5]]) R(q, H[x < 8 ? 4 : 2], x, y, 1, h); ddBall(q, 8, 8, 4.6, 4.8, ramp('#a87448')); ddBall(q, 8, 11, 2.6, 1.8, ramp('#d8b088')); }); ddEyes(g, 5, 9, 7, '#ff8a6a'); R(g, OUT, 7, 10, 2, 1); }));
ddDef('HM_TR_FEI', (g) => ddTrophy(g, (g) => { ccL(g, (q) => { R(q, CCT.bn[3], 2, 2, 2, 3); R(q, CCT.bn[1], 12, 2, 2, 3); ddBall(q, 8, 8, 4.8, 5, DDT.wt); ddBall(q, 8, 11.5, 2.8, 1.8, DDT.pk); }); R(g, OUT, 6, 5, 4, 4); R(g, '#9ad84a', 7, 6, 2, 2); R(g, '#f4ffd8', 7, 6, 1, 1); R(g, OUT, 7, 11, 1, 1); R(g, OUT, 9, 11, 1, 1); }));
ddDef('HM_TR_TURTLE', (g) => ddTrophy(g, (g) => { ccL(g, (q) => { ddBall(q, 8, 8, 5.2, 4.8, DDT.tl); }); const T = DDT.tl; ddBall(g, 8, 8, 2, 2, DDT.yl); for (const [x, y] of [[4, 6], [10, 6], [4, 9], [10, 9], [7, 4], [7, 11]]) { R(g, T[4], x, y, 2, 1); R(g, T[0], x, y + 1, 2, 1); } }));
ddDef('HM_TR_HUODOU', (g) => ddTrophy(g, (g) => { ccL(g, (q) => { const T = ramp('#4a4050'); R(q, T[2], 3, 2, 3, 4); R(q, T[1], 10, 2, 3, 4); ddBall(q, 8, 8, 4.8, 4.4, T); }); R(g, '#e07a5a', 4, 3, 1, 2); R(g, '#e07a5a', 11, 3, 1, 2); ddEyes(g, 5, 9, 7, '#ffd24a'); ccL(g, (q) => { R(q, CCF[1], 6, 11, 4, 2); R(q, CCF[2], 7, 11, 2, 3); }); }));
ddDef('HM_QQ_SCREEN', (g) => {
  ccSh(g, 1, 25, 30); const W = DDT.dl; ccL(g, (q) => { for (const [x, y] of [[1, 3], [11, 2], [21, 3]]) { ddBox(q, x, y, 10, 23, W, 1); R(q, DDT.wt[4], x + 1, y + 2, 8, 18); R(q, DDT.wt[2], x + 8, y + 2, 1, 18); R(q, DDT.br[3], x + 3, y + 21, 4, 1); } });
  for (const [a, b] of [[3, 1], [28, -1]]) { for (let i = 0; i < 5; i++) R(g, CCT.wd[1], a + b * i, 19 - i * 2, 1, 2); for (const [i, y] of [[1, 9], [3, 7], [4, 12], [1, 14], [0, 11]]) { R(g, CCT.rd[3], a + b * i, y, 2, 2); R(g, CCT.rd[2], a + b * i, y + 1, 1, 1); } }
  ccL(g, (q) => { R(q, '#fffaf2', 12, 5, 2, 4); R(q, '#fffaf2', 18, 5, 2, 4); [8, 8, 8, 8, 6, 4, 2].forEach((w, j) => R(q, '#fffaf2', 16 - w / 2, 8 + j, w, 1)); });
  const r = '#d8382c'; R(g, r, 13, 6, 1, 2); R(g, r, 18, 6, 1, 2); R(g, r, 15, 8, 2, 2); R(g, OUT, 13, 11, 2, 1); R(g, OUT, 17, 11, 2, 1); R(g, r, 12, 12, 1, 1); R(g, r, 19, 12, 1, 1); R(g, OUT, 15, 14, 2, 1);
});
ddDef('HM_QQ_JADE', (g, v, f) => {
  ccSh(g, 2, 17, 12); const J = DDT.jd; ccL(g, (q) => { ddBox(q, 2, 15, 12, 4, DDT.dl); R(q, DDT.dl[4], 3, 15, 10, 1); });
  ccL(g, (q) => { for (const [x, y] of [[4, 5], [7, 3.6], [3.4, 9]]) ddBall(q, x, y, 2.2, 3.4, J); ddBall(q, 8, 11.5, 5, 3.6, J); R(q, J[3], 9, 4, 1, 2); R(q, J[2], 13, 4, 1, 2); ddBall(q, 11.4, 7.6, 2.9, 2.6, J); }); R(g, OUT, 10, 7, 1, 1); R(g, OUT, 13, 7, 1, 1); for (const [x, y] of [[3, 3], [6, 1], [2, 7]]) R(g, J[4], x + (f & 1), y + 1, 1, 2); R(g, '#f4fff4', 5 + f, 10, 1, 2);
}, 500);
ddDef('HM_YZ_HEARTH', (g, v, f) => {
  ccSh(g, 0, 19, 16); const S = ramp('#5a5058'); ccL(g, (q) => { for (const x of [1, 13]) ddLeg(q, x, 2, 14, CCT.wd); ccLog(q, 0, 1, 16, 2, CCT.wd); });
  ccL(g, (q) => { for (const [x, y] of [[3, 15.5], [13, 15.5]]) ddBall(q, x, y, 2.3, 2, S); }); ccFire(g, 8, 19, 9, 8, f); ccL(g, (q) => { for (const [x, y] of [[2.6, 18.6], [6.2, 19.4], [9.8, 19.4], [13.4, 18.6]]) ddBall(q, x, y, 2.3, 1.9, S); });
  R(g, CCT.ir[1], 7, 3, 1, 3); ccL(g, (q) => { ddPot(q, 8, 6, [8, 8, 8, 6], CCT.ir); R(q, CCT.ir[4], 4, 6, 7, 1); }); R(g, '#f0c878', 5, 6, 5, 1); ccWisp(g, 10, 5, f);
}, 280);
ddDef('HM_YZ_CLOTH', (g, v, f) => {
  ccSh(g, 1, 27, 30); const W = DDT.wb, C = DDT.wt, d = f & 1; ccL(g, (q) => { ddLeg(q, 1, 3, 25, W); ddLeg(q, 29, 3, 25, W); ccLog(q, 0, 1, 32, 3, W); });
  ccL(g, (q) => { for (let i = 0; i < 21; i++) { const s = Math.sin(i * .9 + f * Math.PI / 2); R(q, C[s > .4 ? 4 : s < -.4 ? 2 : 3], 5 + i, 4, 1, 19); } for (let x = 5; x < 26; x += 2) R(q, DDT.br[2], x, 23, 1, 2); }); R(g, CCT.rd[2], 5, 5, 21, 2); R(g, CCT.rd[2], 5, 20, 21, 2); for (let x = 6; x < 25; x += 3) { R(g, DDT.yl[3], x, 5, 1, 2); R(g, DDT.yl[3], x, 20, 1, 2); }
  for (const [i, x] of [[0, 9], [1, 15], [2, 21]]) ccFire(g, x, 19, 6, 9, f + i);
}, 360);
ddDef('HM_GY_RACK', (g) => { ccSh(g, 1, 25, 14); const W = DDT.wh; ccL(g, (q) => { ddLeg(q, 2, 3, 22, W); ddLeg(q, 12, 3, 22, W); ccLog(q, 1, 2, 14, 2, W); for (const y of [9, 17]) { R(q, W[4], 2, y, 12, 1); R(q, W[1], 2, y + 1, 12, 1); } ddBox(q, 0, 24, 16, 3, W); }); for (const y of [11, 19]) for (const x of [5, 10]) { R(g, DDT.br[4], x, y - 1, 1, 1); R(g, DDT.br[1], x, y, 1, 2); } ddBall(g, 8, 3, 1.6, 1.6, CCT.rd); });
ddDef('HM_GY_DIAL', (g) => {
  ccSh(g, 1, 17, 14); const S = DDT.sn; ccL(g, (q) => { ddPot(q, 8, 11, [8, 6, 6, 6, 8, 10, 12, 12], S); }); ccL(g, (q) => { ddPot(q, 8, 3, [10, 12, 14, 14, 14, 14, 12, 10], S); }); ddBall(g, 8, 6.5, 6, 3, CCT.cl);
  for (const [x, y] of [[7, 4], [12, 6], [3, 6], [7, 8], [10, 8], [4, 8], [10, 4], [5, 4]]) R(g, '#a07a50', x, y, 1, 1); R(g, 'rgba(60,40,50,.45)', 8, 6, 4, 1); R(g, '#e8543c', 7, 6, 2, 1); ccL(g, (q) => { R(q, DDT.br[4], 7, 0, 1, 6); R(q, DDT.br[2], 8, 2, 1, 4); });
});
const ddRattan = (q, x, y, w, h) => { ddBox(q, x, y, w, h, DDT.st, 1); for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) { const m = (i + j) % 4, n = (i - j + 80) % 4; if (!m || !n) R(q, DDT.st[!m && !n ? 1 : 3], x + i, y + j, 1, 1); } };
ddDef('HM_ZN_COUCH', (g, v) => {
  const W = DDT.sk, P = CCT.rd;
  if (v) { ccSh(g, 1, 31, 14); ccL(g, (q) => { ddLeg(q, 2, 28, 5, W); ddLeg(q, 12, 28, 5, W); ddRattan(q, 1, 4, 14, 25); R(q, W[1], 2, 28, 12, 1); ddBox(q, 1, 1, 14, 5, W, 2); }); ccL(g, (q) => ddBox(q, 3, 6, 10, 6, P, 1)); ddFlower(g, 7, 7, DDT.yl[4], P[1]); return; }
  ccSh(g, 1, 31, 30); ccL(g, (q) => { ddLeg(q, 3, 28, 5, W); ddLeg(q, 27, 28, 5, W); ddRattan(q, 2, 20, 29, 8); R(q, W[2], 3, 27, 27, 2); R(q, W[4], 3, 27, 24, 1); ddBox(q, 1, 15, 5, 14, W, 2); }); ccL(g, (q) => ddBox(q, 6, 18, 9, 7, P, 1)); ddFlower(g, 9, 20, DDT.yl[4], P[1]);
});
ddDef('HM_ZN_DRUM', (g) => {
  ccSh(g, 1, 17, 14); const B = ramp('#5a9a78'); ccL(g, (q) => { for (const x of [2, 11]) R(q, DDT.br[1], x, 17, 3, 2); ddPot(q, 8, 7, [14, 14, 12, 10, 10, 10, 12, 14, 14, 12], B); }); ccL(g, (q) => { ddPot(q, 8, 3, [10, 14, 14, 14, 10], B); R(q, B[4], 4, 3, 7, 1); });
  ddBall(g, 8, 5.5, 5, 1.6, DDT.br); R(g, '#fff0b4', 6, 5, 4, 1); R(g, '#fff0b4', 7, 4, 2, 3); for (let x = 2; x < 14; x += 3) R(g, DDT.br[3], x, 14, 2, 1); R(g, DDT.br[2], 3, 10, 9, 1); for (const x of [2, 12]) ccL(g, (q) => { R(q, DDT.gn[3], x, 2, 2, 1); R(q, DDT.gn[2], x, 3, 2, 1); });
});
ddDef('HM_ZB_KANG', (g, v, f) => {
  ccSh(g, 1, 19, 30); ccL(g, (q) => { ccBrick(q, 1, 11, 30, 10, CCT.sl, 3, 6, 5); ddBox(q, 1, 3, 30, 9, CCT.rd, 1); R(q, CCT.rd[3], 2, 4, 28, 3); R(q, CCT.cl[3], 1, 10, 30, 1); R(q, DDT.nb[2], 1, 11, 30, 1); for (let x = 3; x < 30; x += 4) { R(q, DDT.yl[3], x, 11, 2, 1); } });
  ccL(g, (q) => { ddBox(q, 3, 3, 8, 6, DDT.wt, 1); }); ccL(g, (q) => { for (const [y, T] of [[6, DDT.nb], [3, DDT.pk], [1, DDT.yl]]) ddBox(q, 20, y, 9, 4, T, 1); });
  ccArch(g, 12, 13, 8, 8, CCT.sl[4]); ccArch(g, 13, 14, 6, 7, '#2a1420'); ccFire(g, 16, 21, 5, 6, f);
}, 280);
ddDef('HM_ZB_FUR', (g) => {
  const F = ramp('#a87c54'); ccL(g, (q) => { for (const [x, y] of [[11, 2.4], [11, 13.4], [26, 2.4], [26, 13.4]]) { ddBall(q, x, y, 2.8, 2, F); } ddBox(q, 9, 3, 20, 10, F, 2); ddBall(q, 29.5, 8, 1.8, 1.8, F); });
  ddBox(g, 11, 5, 16, 6, ramp('#c89c70'), 2); for (const [x, y] of [[14, 6], [19, 8], [23, 6], [16, 9]]) { R(g, F[2], x, y, 2, 1); } for (const x of [9, 11, 25, 27]) { R(g, CCT.bn[4], x, 1, 1, 1); R(g, CCT.bn[4], x, 14, 1, 1); }
  ccL(g, (q) => { ddBall(q, 7.5, 3.5, 2, 2, F); ddBall(q, 7.5, 12.5, 2, 2, F); ddBall(q, 5.5, 8, 4.4, 4.4, F); ddBall(q, 2.8, 8, 1.8, 2, ramp('#d8b48c')); }); R(g, OUT, 5, 5, 2, 1); R(g, OUT, 5, 10, 2, 1); R(g, OUT, 1, 7, 1, 2);
});
ddDef('HM_HYN_LAMP', (g, v, f) => {
  ccSh(g, 3, 23, 10); const B = CCT.bn; ccL(g, (q) => { ddPot(q, 8, 22, [8, 10, 10], CCT.ic); for (let y = 10; y < 22; y++) { const x = 7 + Math.round(Math.sin((y - 10) / 12 * Math.PI) * 2); R(q, B[4], x, y, 1, 1); R(q, B[2], x + 1, y, 1, 1); R(q, B[1], x + 2, y, 1, 1); } ddPot(q, 8, 8, [12, 12, 8], CCT.st); R(q, CCT.st[4], 2, 8, 11, 1); }); R(g, '#f0dc98', 3, 8, 10, 1); ccFire(g, 8, 8, 7, 7, f);
}, 260);
ddDef('HM_HYN_ICE', (g) => {
  ccSh(g, 1, 13, 14); const I = CCT.ic; ccL(g, (q) => { ddBox(q, 1, 6, 14, 9, I, 1); ddBox(q, 1, 2, 14, 5, I, 1); R(q, I[4], 2, 3, 12, 2); R(q, I[1], 2, 6, 12, 1); for (const [x, y, h] of [[5, 7, 3], [11, 7, 3], [8, 11, 3]]) R(q, I[1], x, y, 1, h); R(q, I[1], 2, 10, 12, 1); }); R(g, '#ffffff', 3, 3, 3, 1); R(g, '#ffffff', 3, 8, 1, 2); R(g, '#ffffff', 12, 12, 1, 1); ccL(g, (q) => { R(q, CCT.bn[4], 6, 6, 4, 1); R(q, CCT.bn[2], 7, 7, 2, 2); });
});
ddDef('HM_DH_RACK', (g) => { ccSh(g, 1, 23, 14); const W = CCT.wd; ccL(g, (q) => { ddLeg(q, 2, 5, 19, W); ddLeg(q, 12, 5, 19, W); ccLog(q, 0, 4, 16, 3, W); for (const x of [0, 10]) ddBox(q, x, 23, 6, 2, W, 0); R(q, DDT.wh[3], 0, 4, 1, 3); }); for (const x of [4, 8, 11]) { R(g, OUT, x - 1, 7, 3, 3); R(g, CCT.bn[4], x, 7, 1, 2); } ddBall(g, 3, 5, 2, 1.6, DDT.wt); });
ddDef('HM_DH_SLED', (g) => {
  ccSh(g, 1, 13, 28); const W = DDT.wb; ccL(g, (q) => { R(q, W[4], 1, 13, 26, 1); R(q, W[1], 1, 14, 26, 1); for (const [x, y] of [[27, 12], [28, 11], [29, 9], [29, 7], [28, 6]]) { R(q, W[3], x, y, 2, 2); } for (const x of [5, 14, 23]) ddLeg(q, x, 9, 4, W); ddBox(q, 2, 6, 25, 4, W); for (let x = 6; x < 26; x += 5) R(q, W[1], x, 7, 1, 3); });
  ccL(g, (q) => { ddBox(q, 4, 1, 8, 6, CCT.rd, 1); ddBall(q, 17, 4, 4.2, 3.2, DDT.sk); }); R(g, CCT.cl[4], 7, 1, 2, 6); R(g, DDT.sk[1], 15, 2, 1, 5); R(g, DDT.sk[1], 19, 2, 1, 5);
});
ddDef('HM_SW_TEA', (g) => {
  ccL(g, (q) => { ddBox(q, 1, 5, 30, 11, DDT.st, 1); for (let y = 7; y < 15; y += 2) R(q, DDT.st[1], 3, y, 26, 1); for (const x of [1, 29]) { R(q, DDT.tl[2], x, 6, 2, 9); R(q, DDT.tl[3], x, 6, 1, 9); } }); ccL(g, (q) => { ddLeg(q, 8, 11, 3, CCT.wd); ddLeg(q, 22, 11, 3, CCT.wd); ddTop(q, 7, 6, 18, 6, CCT.wd, 1); });
  ccL(g, (q) => { ddTeapot(q, 13, 1, DDT.cd); ddCup(q, 21, 6); ddCup(q, 8, 6); }); R(g, '#8ac06a', 21, 6, 2, 1); R(g, '#8ac06a', 8, 6, 2, 1);
});
ddDef('HM_SW_BIRD', (g, v, f) => {
  ccSh(g, 3, 25, 10); const T = ramp('#3ab4d0'), d = f & 1; ccL(g, (q) => { ddLeg(q, 7, 13, 12, CCT.wd); ddPot(q, 8, 24, [8, 10, 10], CCT.wd); ccLog(q, 1, 12, 14, 2, CCT.wd); });
  ccL(g, (q) => { for (let i = 0; i < 4; i++) R(q, T[i & 1 ? 1 : 2], 3 - i, 8 + i * 2 - (i > 2 ? 1 : 0), 4, 2); ddBall(q, 7, 8, 4, 3.8, T); ddBall(q, 10, 4.5 + d, 3.2, 3, T); R(q, T[4], 9, d, 1, 2); R(q, T[2], 11, d, 1, 2); R(q, DDT.yl[3], 13, 5 + d, 2, 1); }); R(g, OUT, 11, 4 + d, 1, 1); R(g, '#ffffff', 10, 4 + d, 1, 1); R(g, T[0], 5, 8, 3, 1); R(g, T[0], 6, 9, 3, 1); R(g, '#eefcff', 8, 10, 2, 1); for (const x of [7, 9]) R(g, DDT.yl[3], x, 12, 1, 1);
}, 700);
ddDef('HM_ZD_SHRINE', (g, v) => {
  ccSh(g, 2, 21, 12); const L = CCT.rd, S = CCT.tl; ccL(g, (q) => { ddBox(q, 2, 18, 12, 5, CCT.wd); ddBox(q, 2, 6, 12, 13, L, 0); }); ccArch(g, 4, 7, 8, 11, '#2e1a24');
  ccL(g, (q) => { R(q, S[3], 0, 5, 16, 1); R(q, S[1], 1, 6, 14, 1); R(q, S[2], 1, 4, 14, 1); R(q, S[4], 3, 3, 10, 1); R(q, S[4], 0, 4, 1, 1); R(q, S[2], 15, 4, 1, 1); ddBall(q, 8, 2, 1.7, 1.6, DDT.br); });
  const T = ramp(HDS_GODC[v]); ccL(g, (q) => { ddPot(q, 8, 14, [4, 6, 6, 6], T); ddBall(q, 8, 12.2, 2.6, 2.2, T); if (v % 3 === 0) { R(q, T[3], 6, 9, 1, 2); R(q, T[2], 9, 9, 1, 2); } else if (v % 3 === 1) R(q, T[4], 7, 9, 2, 1); else { R(q, T[3], 5, 11, 1, 2); R(q, T[1], 10, 11, 1, 2); } }); R(g, OUT, 7, 12, 1, 1); R(g, OUT, 9, 12, 1, 1);
  R(g, DDT.br[3], 3, 18, 10, 1); for (const x of [3, 12]) { R(g, '#ffe08a', x, 16, 1, 1); R(g, CCT.cl[4], x, 17, 1, 1); }
});
ddDef('HM_ZD_LAMP', (g, v, f) => {
  ccSh(g, 2, 21, 12); const S = CCT.st; ccL(g, (q) => { ddPot(q, 8, 19, [8, 10, 12, 12], S); ddPot(q, 8, 14, [4, 4, 4, 4, 6], S); ddBox(q, 3, 8, 10, 6, S); }); const a = f & 1; R(g, OUT, 5, 9, 6, 4); R(g, a ? '#ffd878' : '#f8b850', 5, 9, 6, 4); R(g, '#fff4c0', 7, 10, 2, 2); R(g, S[2], 8, 9, 1, 1);
  ccL(g, (q) => { ddPot(q, 8, 4, [6, 10, 14, 14], S); R(q, S[4], 3, 5, 6, 1); ddBall(q, 8, 2.6, 2, 1.9, S); }); R(g, '#6a9a52', 11, 6, 3, 1); R(g, '#6a9a52', 12, 5, 1, 1);
}, 420);
ddDef('HM_HS_FISH', (g, v) => { ccSh(g, 0, 21, 16); const W = DDT.wb; ccL(g, (q) => { ddLeg(q, 1, 4, 18, W); ddLeg(q, 13, 4, 18, W); ccLog(q, 0, 3, 16, 2, W); }); for (const [x, T] of [[4, DDT.bl], [8, DDT.og], [12, DDT.bl]]) { R(g, CCT.cl[3], x, 5, 1, v ? 2 : 3); if (v) ccL(g, (q) => { ddPot(q, x + .5, 8, [2, 3, 3, 3, 3, 3, 2], T); R(q, T[2], x - 1, 15, 1, 2); R(q, T[1], x + 1, 15, 1, 2); }); else R(g, CCT.ir[3], x, 8, 1, 1); if (v) R(g, OUT, x, 9, 1, 1); } });
ddDef('HM_HS_LAMP', (g, v, f) => {
  ccSh(g, 4, 19, 8); const I = CCT.bk; ccL(g, (q) => { ddPot(q, 8, 15, [4, 2, 2, 4, 8, 10], I); ddPot(q, 8, 5, [8, 10, 10, 10, 10, 10, 10, 10, 10, 8], I); ddPot(q, 8, 3, [6, 12], I); R(q, I[3], 7, 0, 2, 1); R(q, I[3], 6, 1, 1, 2); R(q, I[1], 9, 1, 1, 2); }); R(g, '#1c2c44', 4, 6, 8, 8);
  for (const [c, k, h] of [['#2c6ab8', 6, 7], ['#5ab4f0', 4, 5], ['#c8f0ff', 2, 3]]) { const s = [0, 1, 0, -1][f]; R(g, c, 8 - k / 2, 14 - h, k, h); R(g, c, 8 - 1 + s, 13 - h, k > 2 ? 2 : 1, 1); } R(g, '#8a94a8', 4, 6, 1, 4);
}, 300);
ddDef('HM_ZY_TREE', (g) => {
  ccSh(g, 3, 19, 10); ccL(g, (q) => { ddPot(q, 8, 15, [12, 12, 10, 10, 8, 6], DDT.wt); R(q, DDT.bl[2], 2, 16, 12, 1); for (const x of [5, 8, 11]) R(q, DDT.bl[2], x, 18, 1, 1); }); ccL(g, (q) => { R(q, CCT.wd[3], 7, 10, 1, 5); R(q, CCT.wd[1], 8, 10, 1, 5); R(q, CCT.wd[2], 9, 9, 2, 1); });
  ccL(g, (q) => { ddBall(q, 5, 7, 4, 3.4, DDT.lf); ddBall(q, 11.4, 7, 3.6, 3.2, DDT.lf); ddBall(q, 8, 4.5, 4.4, 3.5, DDT.lf); }); for (const [x, y] of [[4, 6], [7, 3], [10, 4], [6, 8], [12, 7], [9, 7], [3, 8], [11, 9]]) { R(g, '#ffd84a', x, y, 1, 1); R(g, '#fff0a0', x + 1, y - 1, 1, 1); }
});
ddDef('HM_ZY_CHART', (g, v) => {
  const W = DDT.wb, sea = '#7ab4d0', map = (x, y, w, h) => { ccL(g, (q) => { R(q, CCT.cl[4], x, y, w, h); }, CCT.cl[0]); R(g, sea, x + 1, y + 1, w - 2, h - 2); const n = w > h ? [[3, 1, 5, 2], [10, 3, 4, 2], [17, 1, 4, 3]] : [[1, 2, 4, 3], [4, 8, 3, 3], [1, 13, 4, 3]]; for (const [a, b, c, d] of n) { R(g, DDT.gn[3], x + a, y + b, c, d); R(g, DDT.st[3], x + a, y + b + d - 1, c, 1); } for (let i = 0; i < 6; i++) R(g, '#d0402e', x + (w > h ? 7 + i * 2 : 6 - (i % 3)), y + (w > h ? 4 - (i % 3) : 4 + i * 2), 1, 1); };
  if (v) { ccSh(g, 1, 31, 14); ccL(g, (q) => { ddLeg(q, 2, 27, 6, W); ddLeg(q, 12, 27, 6, W); ddBox(q, 1, 5, 14, 24, W, 1); R(q, W[0], 2, 28, 12, 1); }); map(3, 7, 10, 18); return; }
  ccSh(g, 1, 31, 30); ccL(g, (q) => { ddLeg(q, 2, 25, 8, W); ddLeg(q, 28, 25, 8, W); ddTop(q, 1, 17, 30, 10, W, 1); }); map(4, 17, 22, 7); ccL(g, (q) => { ddBall(q, 28, 19.5, 1.9, 1.9, DDT.br); }); R(g, '#d0402e', 28, 18, 1, 2);
});
ddDef('HM_QG_CLOCK', (g, v, f) => {
  ccSh(g, 2, 27, 12); const W = CCT.wd, C = DDT.cu; ccL(g, (q) => { ddBox(q, 2, 25, 12, 4, W); ddBox(q, 3, 12, 10, 14, W); ddBox(q, 2, 3, 12, 11, W, 3); R(q, DDT.br[4], 7, 1, 2, 1); R(q, DDT.br[2], 6, 2, 4, 1); });
  ddBall(g, 8, 8.5, 4.8, 4.8, DDT.br); ddBall(g, 8, 8.5, 3.8, 3.8, DDT.wt); R(g, OUT, 7, 6, 1, 3); R(g, OUT, 7, 8, 3, 1); for (const [x, y] of [[7, 5], [11, 8], [4, 8], [7, 11]]) R(g, '#a0683a', x, y, 1, 1); R(g, OUT, 4, 15, 8, 9); R(g, '#3a2028', 5, 16, 6, 8);
  const p = [5, 7, 9, 7][f]; for (let i = 0; i < 5; i++) R(g, C[3], Math.round(7 + (p - 7) * i / 5), 16 + i, 1, 1); ddBall(g, p + 1, 21.5, 1.6, 1.6, DDT.br);
}, 480);
ddDef('HM_QG_LAMP', (g, v, f) => {
  ccSh(g, 3, 21, 10); const C = DDT.cu; ccL(g, (q) => { ddPot(q, 8, 11, [6, 4, 2, 2, 2, 2, 2, 2, 4, 8, 10, 10], C); });
  if (v) ccL(g, (q) => ddBall(q, 8, 6, 5, 5, CCT.sl)); else { ccL(g, (q) => ddBall(q, 8, 6, 5, 5, ramp(f & 1 ? '#ffd870' : '#f8c458'))); R(g, '#fffbe0', 6, 4, 3, 3); R(g, '#f08a3a', 7, 8, 2, 2); } R(g, '#ffffff', 5, 3, 2, 1);
  ccL(g, (q) => { ddBall(q, 12.4, 15, 2.5, 2.5, DDT.br); }); const s = v ? 0 : f & 1; R(g, DDT.br[4], s ? 12 : 10, s ? 12 : 13, 1, 1); R(g, DDT.br[1], s ? 11 : 13, s ? 17 : 16, 1, 1); R(g, OUT, 12, 15, 1, 1);
}, 340);
ddDef('HM_SS_MIRROR', (g) => {
  ccSh(g, 2, 21, 12); const T = DDT.tl; ccL(g, (q) => { ddPot(q, 8, 18, [4, 6, 10, 12, 12], DDT.wt); }); const m = (x, y, w, h) => { ccL(g, (q) => { ddBox(q, x, y, w, h, T, w > 5 ? 2 : 1); }); R(g, '#a8d4e4', x + 1, y + 2, w - 2, h - 4); R(g, '#e8f8fc', x + 1, y + 2, 1, h - 6); R(g, '#e8f8fc', x + 2, y + 2, 1, h >> 2); }; m(0, 5, 5, 12); m(11, 5, 5, 12); m(4, 1, 8, 17); R(g, DDT.br[4], 7, 1, 2, 1);
});
ddDef('HM_SS_TUB', (g, v, f) => {
  const W = DDT.wb, Q = DDT.tl, d = f & 1;
  if (v) { ccSh(g, 1, 31, 14); ccL(g, (q) => { ddBox(q, 1, 3, 14, 29, W, 2); for (const x of [4, 8, 11]) R(q, W[1], x, 26, 1, 5); ddHoop(q, 1, 28, 14); }); ccL(g, (q) => ddBox(q, 3, 5, 10, 19, Q, 2), W[0]); R(g, Q[3], 4, 7, 4, 1); for (const [x, y] of [[5 + d, 11], [8 - d, 16], [5, 20]]) R(g, Q[4], x, y, 3, 1); ddFlower(g, 9, 9, DDT.pk[3]); ddFlower(g, 5, 14, DDT.pk[4]); ccWisp(g, 6, 9, f, 'rgba(240,248,246,.65)'); ccWisp(g, 10, 14, f + 2, 'rgba(240,248,246,.65)'); return; }
  ccSh(g, 1, 31, 30); ccL(g, (q) => { ddBox(q, 1, 14, 30, 18, W, 2); for (let x = 5; x < 30; x += 4) R(q, W[1], x, 23, 1, 8); ddHoop(q, 1, 25, 30); ddHoop(q, 1, 29, 30); }); ccL(g, (q) => ddBox(q, 3, 15, 26, 6, Q, 2), W[0]); R(g, Q[3], 5, 16, 14, 1); for (const [x, y] of [[8 + d, 18], [19 - d, 17], [14, 19]]) R(g, Q[4], x, y, 4, 1); ddFlower(g, 22, 16, DDT.pk[3]); ddFlower(g, 11, 16, DDT.pk[4]); for (const [i, x] of [[0, 7], [2, 15], [1, 24]]) ccWisp(g, x, 14, f + i, 'rgba(240,248,246,.65)');
}, 420);
ddDef('HM_DY_RACK', (g, v) => {
  const W = CCT.wd;
  if (v) { ccSh(g, 1, 37, 14); ccL(g, (q) => { ddBox(q, 3, 9, 10, 29, W); for (const y of [9, 34]) ddBox(q, 1, y, 14, 4, DDT.wb); for (let y = 15; y < 33; y += 4) R(q, W[0], 5, y, 6, 1); for (let y = 16; y < 34; y += 4) R(q, W[4], 5, y, 6, 1); }); ccL(g, (q) => { R(q, CCT.rd[3], 11, 6, 3, 4); R(q, CCT.rd[2], 12, 10, 2, 5); }); return; }
  ccSh(g, 1, 37, 30); ccL(g, (q) => { ddLeg(q, 3, 15, 19, W); R(q, W[2], 5, 15, 1, 19); ddLeg(q, 27, 15, 19, W); R(q, W[2], 29, 15, 1, 19); for (const y of [19, 27]) { R(q, DDT.wb[4], 3, y, 27, 1); R(q, DDT.wb[1], 3, y + 1, 27, 1); for (let x = 8; x < 26; x += 4) R(q, W[0], x, y, 2, 1); } ddBox(q, 1, 33, 30, 5, DDT.wb); R(q, DDT.wb[3], 2, 34, 28, 1); for (const x of [4.5, 28.5]) ddBall(q, x, 14, 2, 2, CCT.ir); });
  ccL(g, (q) => { R(q, CCT.rd[3], 2, 16, 5, 2); R(q, CCT.rd[2], 2, 18, 2, 5); R(q, CCT.rd[1], 4, 18, 1, 3); });
});
ddDef('HM_DY_MAP', (g) => {
  ccSh(g, 2, 27, 12); const W = DDT.wb; ccL(g, (q) => { ddLeg(q, 1, 3, 25, W); ddLeg(q, 13, 3, 25, W); ccLog(q, 0, 1, 16, 2, W); for (const x of [0, 12]) ddBox(q, x, 27, 4, 2, W, 0); }); ccL(g, (q) => { R(q, DDT.st[3], 3, 4, 10, 19); R(q, DDT.st[4], 3, 4, 10, 1); R(q, DDT.st[1], 12, 5, 1, 18); ccLog(q, 2, 23, 12, 2, CCT.wd); });
  R(g, '#5aa2d6', 10, 14, 2, 2); R(g, '#5aa2d6', 9, 16, 2, 6); for (const [x, y] of [[4, 8], [6, 7], [4, 19]]) { R(g, DDT.gn[2], x, y, 3, 2); R(g, DDT.gn[3], x + 1, y - 1, 1, 1); } R(g, CCT.wd[1], 5, 13, 7, 1); R(g, CCT.wd[1], 9, 7, 1, 6); ccL(g, (q) => { ddBox(q, 5, 12, 3, 3, CCT.rd, 0); }); R(g, '#d0402e', 9, 6, 2, 2);
});
ddDef('HM_ZX_CHAIR', (g) => {
  ccSh(g, 1, 25, 14); const L = DDT.dl; ccL(g, (q) => { ddBox(q, 2, 2, 12, 13, L, 2); R(q, L[4], 4, 2, 8, 1); }); ddBox(g, 5, 4, 6, 8, CCT.wd, 1); ddBall(g, 8, 8, 2, 2, DDT.br); R(g, L[2], 7, 7, 2, 2);
  ccL(g, (q) => { ddLeg(q, 2, 17, 10, L); ddLeg(q, 12, 17, 10, L); R(q, L[1], 4, 23, 8, 1); ddBox(q, 2, 16, 12, 4, L); ddBox(q, 3, 14, 10, 4, CCT.rd, 1); R(q, DDT.br[3], 4, 17, 8, 1); ddBox(q, 0, 12, 3, 6, L); ddBox(q, 13, 12, 3, 6, L); });
});
ddDef('HM_YJ_SALT', (g) => {
  ccSh(g, 1, 15, 14); ccL(g, (q) => { ddBox(q, 1, 13, 14, 4, CCT.dk); R(q, CCT.dk[4], 2, 13, 12, 1); }); const cr = (x, y, w, h, T) => ccL(g, (q) => { R(q, T[2], x, y + 1, w, h - 1); R(q, T[4], x, y + 2, w >> 1, h - 2); R(q, T[1], x + w - 1, y + 1, 1, h - 1); R(q, '#ffffff', x + 1, y, w - 2, 1); });
  cr(6, 1, 5, 12, DDT.wt); cr(2, 6, 4, 7, ramp('#f0c8cc')); cr(10, 5, 4, 8, DDT.wt); cr(5, 9, 4, 4, ramp('#f0d8dc')); R(g, '#ffffff', 12, 2, 1, 1); R(g, '#ffffff', 3, 3, 1, 1);
});
// 盆栽（art_home2.js HM_POT）：田的那一格去掉土、只留作物，原尺寸種進圓陶盆；v 的奇數是澆過水的
function ddPotted(im, v) {
  const [s, sg] = mkc(16, 20); fmSoil(sg, v & 1); const [t, tg] = mkc(16, 20); tg.drawImage(im, 0, 0);
  const a = sg.getImageData(0, 0, 16, 20).data, D = tg.getImageData(0, 0, 16, 20), d = D.data; for (let i = 0; i < d.length; i += 4) if (d[i] === a[i] && d[i + 1] === a[i + 1] && d[i + 2] === a[i + 2]) d[i + 3] = 0; tg.putImageData(D, 0, 0);
  const [c, g] = mkc(16, 22); ccSh(g, 3, 19, 10); ccL(g, (q) => ddPlanter(q, 8, 14, 12, DDT.po)); R(g, v & 1 ? '#4a3024' : '#6e4a34', 3, 14, 10, 1);
  const k = v >> 1;
  // 長起來的（熟的也是）：後面先墊一叢葉，作物貼在葉上；苗與枯的只留前排
  if (k > 2 && k !== 7) ccL(g, (q) => { for (const [x, y, r] of [[4.6, 11, 3.4], [11.4, 11, 3.4], [8, 8.4, 4.4]]) ddBall(q, x, y, r, r, DDT.lf); });
  if (k > 2 && k !== 7) g.drawImage(t, 2, 0, 12, 17, 2, 0, 12, 14); else if (k > 1) g.drawImage(t, 2, 11, 12, 6, 2, 9, 12, 6);
  else if (!k) { R(g, DDT.gn[2], 5, 12, 1, 2); R(g, DDT.gn[3], 9, 11, 1, 3); R(g, DDT.gn[2], 10, 12, 1, 1); }
  return c;
}
const ddMed = (g, x, y, c) => { const T = DDT.br; R(g, T[3], x + 1, y, 2, 4); R(g, T[2], x, y + 1, 4, 2); R(g, T[4], x + 1, y, 1, 2); R(g, T[4], x, y + 1, 1, 1); R(g, c, x + 1, y + 1, 2, 2); R(g, T[4], x + 1, y + 1, 1, 1); };
ddDef('HM_ZX_SHELF', (g, v) => {
  const L = DDT.dl, y0 = v ? 0 : 12, w = v ? 16 : 32, h = v ? 43 : 31, cuts = v ? [[2, 2, 12, 6], [2, 10, 5, 9], [9, 10, 5, 5], [9, 17, 5, 8], [2, 21, 5, 7], [2, 30, 12, 5], [9, 27, 5, 1]] : [[2, 2, 12, 8], [16, 2, 6, 12], [24, 2, 6, 6], [2, 12, 6, 9], [10, 12, 4, 9], [24, 10, 6, 11], [16, 16, 6, 5], [2, 23, 14, 6], [18, 23, 12, 6]];
  ccSh(g, 1, 41, w - 2); ccL(g, (q) => { ddBox(q, 1, y0 + 1, w - 2, h - 2, L, 1); R(q, L[4], 2, y0 + 1, w - 4, 1); });
  for (const [x, y, a, b] of cuts) { if (b < 2) continue; R(g, CCT.dk[0], x, y0 + y, a, b); R(g, OUT, x, y0 + y, a, 1); R(g, L[4], x, y0 + y + b, a, 1); for (const i of [0, a - 1]) R(g, DDT.br[3], x + i, y0 + y, 1, 1); }
});
/* ---------- 各區的小東西：同一套零件，換當地的料、顏色與記號 ---------- */
// 掛燈的桿：直桿、橫擔、一盞燈籠（h 圖高、W 桿、T 燈色；round 0 是方燈罩）
function ddPoleLamp(g, h, W, T, f, round = 1, dim = 0) {
  ccSh(g, 1, h - 3, 9);
  ccL(g, (q) => { ddLeg(q, 4, 3, h - 5, W); ccLog(q, 3, 2, 10, 2, W); R(q, DDT.br[3], 4, 1, 2, 1); ddPot(q, 5, h - 4, [6, 8], CCT.st); });
  R(g, OUT, 10, 4, 1, 2);
  if (round) { ddLantern(g, 10, 7, 9, 9, T, f); return; }
  ccL(g, (q) => { ddBox(q, 7, 7, 7, 9, T); R(q, W[2], 6, 6, 9, 1); R(q, W[3], 7, 5, 7, 1); R(q, W[1], 6, 16, 9, 1); });
  if (!dim) { R(g, f & 1 ? '#ffdc88' : '#f8c060', 8, 8, 5, 7); R(g, '#fff4c4', 9, 10, 3, 3); R(g, T[2], 10, 8, 1, 2); }
}
// 立著的燈：一根細桿頂一只燈
function ddPostLamp(g, h, W, lamp, base = CCT.st) { ccSh(g, 4, h - 3, 8); ccL(g, (q) => { ddLeg(q, 7, 10, h - 12, W); ddPot(q, 8, h - 5, [4, 6, 8], base); }); lamp(g); }
// 三足香爐：圓肚、兩耳、插香、煙
function ddCenser(g, y, by, T, f, n = 3, ash = '#8a8078') {
  ccSh(g, 2, by, 12); if (n) for (let i = 0; i < n; i++) { const x = n > 3 ? 4 + i * 2 : 5 + i * 3, l = i % 2 ? 7 : 5; R(g, OUT, x - 1, y - l, 3, l); R(g, '#a8442e', x, y - l, 1, l); R(g, (f + i) % 3 ? '#ff9a3c' : '#ffe08a', x, y - l, 1, 1); }
  ccL(g, (q) => { for (const x of [3, 11]) ddLeg(q, x, by - 2, 3, T); ddPot(q, 8, y, [12, 14, 14, 14, 14, 12, 8].slice(0, Math.max(5, by - y - 1)), T); R(q, T[4], 2, y, 10, 1); R(q, T[3], 1, y - 2, 2, 2); R(q, T[1], 13, y - 2, 2, 2); });
  R(g, ash, 3, y, 10, 1); R(g, T[1], 6, y + 2, 4, 1); R(g, T[4], 7, y + 3, 2, 1); if (n) { ccWisp(g, 6, y - 5, f); ccWisp(g, 11, y - 5, f + 2); }
}
// 一整面小抽屜的藥櫃
function ddMedCab(g, h, W, D, tag) {
  ccSh(g, 1, h - 3, 14); ccL(g, (q) => { ddBox(q, 1, 2, 14, h - 4, W); R(q, W[1], 2, h - 3, 3, 1); R(q, W[1], 11, h - 3, 3, 1); }); ccL(g, (q) => { ddBox(q, 0, 1, 16, 3, W); R(q, W[4], 1, 1, 14, 1); });
  for (let y = 5; y < h - 6; y += 4) for (let i = 0; i < 3; i++) { const x = 2 + i * 4; R(g, D[3], x, y, 4, 3); R(g, D[4], x, y, 3, 1); R(g, W[0], x + 3, y, 1, 3); R(g, W[0], x, y + 3, 4, 1); R(g, tag[(i + (y >> 2)) % tag.length], x, y + 1, 2, 1); R(g, DDT.br[4], x + 2, y + 2, 1, 1); }
}
// 火塘：一圈圓石、柴、火；pot 有的話三根桿吊一只鍋
function ddHearthS(g, by, S, f, fh, pot, soup = '#f0c878') {
  ccSh(g, 0, by, 16); if (pot) ccL(g, (q) => { for (const x of [1, 13]) ddLeg(q, x, 2, by - 5, CCT.wd); ccLog(q, 0, 1, 16, 2, CCT.wd); });
  ccL(g, (q) => { for (const x of [3, 13]) ddBall(q, x, by - 3.5, 2.3, 2, S); }); ccL(g, (q) => { ccLog(q, 4, by - 3, 8, 2, CCT.wd); }); ccFire(g, 8, by - 1, 9, fh, f);
  ccL(g, (q) => { for (const [x, y] of [[2.6, -1.2], [6.2, -.4], [9.8, -.4], [13.4, -1.2]]) ddBall(q, x, by + y, 2.3, 1.8, S); });
  if (pot) { R(g, CCT.ir[1], 7, 3, 1, 3); ccL(g, (q) => { ddPot(q, 8, 6, [10, 10, 10, 8, 6], CCT.ir); R(q, CCT.ir[4], 3, 6, 9, 1); }); R(g, soup, 4, 6, 7, 1); ccWisp(g, 6, 5, f); ccWisp(g, 11, 5, f + 2); }
}
// 灶上一口大鍋：y 是鍋沿
function ddKiln(g, y, by, T, f, soup, brick) {
  ccSh(g, 0, by, 16); ccL(g, (q) => { ddBox(q, 1, y + 4, 14, by - y - 3, T, 2); if (brick) for (let j = y + 6; j < by; j += 3) { R(q, T[1], 2, j, 12, 1); R(q, T[1], j % 2 ? 4 : 11, j + 1, 1, 2); } });
  ccArch(g, 4, by - 6, 8, 7, T[0]); ccArch(g, 5, by - 5, 6, 6, '#2a1420'); ccFire(g, 8, by + 1, 5, 5, f);
  ccL(g, (q) => { ddPot(q, 8, y, [14, 14, 14, 12, 10], CCT.ir); R(q, CCT.ir[4], 1, y, 13, 1); }); R(g, soup, 2, y + 1, 12, 1); R(g, '#ffffff', 4 + (f & 1) * 2, y + 1, 2, 1); ccWisp(g, 5, y - 1, f); ccWisp(g, 11, y - 1, f + 2);
}
// 兩根柱一根橫桿的架子
const ddFrame = (g, y, by, W, bars = []) => { ccSh(g, 1, by, 14); ccL(g, (q) => { ddLeg(q, 1, y, by + 1 - y, W); ddLeg(q, 13, y, by + 1 - y, W); ccLog(q, 0, y - 1, 16, 2, W); for (const b of bars) { R(q, W[4], 1, b, 14, 1); R(q, W[1], 1, b + 1, 14, 1); } }); };
// 矮桌、矮案：圓角桌面、兩隻短腳
const ddDesk = (g, y, by, W, top) => { ccSh(g, 0, by, 16); ccL(g, (q) => { ddLeg(q, 2, y + 4, by - y - 3, W); ddLeg(q, 12, y + 4, by - y - 3, W); ddTop(q, 0, y, 16, 6, W); }); if (top) ccL(g, top); };
const ddBowl = (q, x, y, T, c) => { ddPot(q, x + 2.5, y, [5, 5, 3], T); R(q, c, x + 1, y, 3, 1); };
const ddWood = (g, x, y, s, T = CCT.wd) => { ccL(g, (q) => { ddBox(q, x, y, s, s, T); R(q, T[4], x + 1, y, s - 2, 1); R(q, T[1], x + 1, y + 3, s - 2, 1); R(q, T[1], x + 1, y + s - 3, s - 2, 1); }); for (const [a, b] of [[0, 0], [s - 2, 0], [0, s - 2], [s - 2, s - 2]]) { R(g, DDT.br[3], x + a, y + b, 2, 1); R(g, DDT.br[1], x + a, y + b + 1, 2, 1); } };
const ddKeg = (g, by, h, T, H) => { ccSh(g, 1, by, 14); const p = []; for (let j = 0; j < h; j++) p.push(j < 2 || j > h - 3 ? 12 : 14); ccL(g, (q) => { ddPot(q, 8, by + 1 - h, p, T); for (const x of [4, 7, 11]) R(q, T[1], x, by + 3 - h, 1, h - 4); ddHoop(q, 1, by + 4 - h, 14, H); ddHoop(q, 1, by - 3, 14, H); R(q, T[4], 3, by + 1 - h, 9, 1); }); };

// 魔教據點（獍窟）
ddDef('JK_TABLE', (g, v, f) => { ddDesk(g, 9, 18, DDT.wh, (q) => { ddPot(q, 8, 7, [6, 6, 4], CCT.ir); ddBowl(q, 1, 8, DDT.wt, '#e0705a'); ddBowl(q, 11, 8, DDT.wt, DDT.yl[3]); }); R(g, DDT.br[4], 5, 11, 1, 1); R(g, DDT.br[3], 10, 11, 1, 1); if (v) { R(g, OUT, 7, 1, 3, 6); R(g, '#b86a4a', 8, 2, 1, 5); R(g, f & 1 ? '#ffe08a' : '#ff8a3c', 8, 1, 1, 1); } });
ddDef('JK_ORE', (g, v, f) => {
  ccSh(g, 1, 13, 14); const T = ramp('#4a4a62'), C = ramp('#8a8ae0');
  if (v) { ccL(g, (q) => { for (const [x, y] of [[4, 12], [8, 13], [12, 11.5]]) ddBall(q, x, y, 2.4, 1.9, T); }); R(g, C[3], 8, 12, 1, 1); return; }
  ccL(g, (q) => { ddBall(q, 8, 10, 6.4, 5, T); }); ccL(g, (q) => { for (const [x, y, h] of [[4, 5, 6], [7, 2, 8], [10, 5, 6]]) { R(q, C[4], x, y + 1, 1, h); R(q, C[2], x + 1, y, 1, h); R(q, C[1], x + 2, y + 2, 1, h - 2); } }); R(g, '#f0f0ff', f & 1 ? 7 : 4, f & 1 ? 4 : 7, 1, 1); R(g, C[3], 12, 11, 2, 1);
});
ddDef('JK_BRAZIER', (g, v, f) => ddBrazier(g, 10, CCT.ir, f, 18, 8, 8), 260);
// 獸祭場
ddDef('BS3_TROUGH', (g) => { ccSh(g, 1, 13, 30); const S = CCT.st; ccL(g, (q) => { ddBox(q, 1, 5, 30, 10, S, 2); R(q, S[4], 3, 5, 26, 1); for (const x of [9, 20]) R(q, S[1], x, 10, 1, 4); }); ccL(g, (q) => ddBox(q, 4, 6, 24, 4, ramp('#7a3a36'))); ccL(g, (q) => { for (const x of [8, 19]) { ddBall(q, x, 7, 1.6, 1.6, CCT.bn); R(q, CCT.bn[3], x + 1, 6, 5, 2); ddBall(q, x + 6, 7, 1.6, 1.6, CCT.bn); } }); });
ddDef('BS3_BONES', (g, v) => {
  ccSh(g, 1, 16, 14); const B = CCT.bn, bone = (x, y) => ccL(g, (q) => { for (const a of [0, 7]) { ddBall(q, x + a, y - .6, 1.4, 1.4, B); ddBall(q, x + a, y + 1.2, 1.4, 1.4, B); } R(q, B[3], x, y - 1, 7, 1); R(q, B[2], x, y, 7, 1); });
  bone(2.5, 14); bone(6.5, 14.4); bone(4.5, 11); if (v) { bone(3, 8); return; }
  ccL(g, (q) => { R(q, B[3], 1, 2, 2, 3); R(q, B[2], 2, 5, 2, 1); R(q, B[1], 13, 2, 2, 3); R(q, B[1], 12, 5, 2, 1); ddBall(q, 8, 6, 4.4, 4, B); ddBox(q, 6, 8, 4, 3, B); }); R(g, OUT, 5, 5, 2, 2); R(g, OUT, 9, 5, 2, 2); R(g, OUT, 7, 9, 1, 1); R(g, OUT, 9, 9, 1, 1);
});
ddDef('BS3_TORCH', (g, v, f) => ddBrazier(g, 11, CCT.st, f, 22, 9, 10, 0), 260);
ddDef('BS3_RACK', (g) => { ddFrame(g, 2, 27, DDT.lq, [26]); for (const [y, T] of [[4, DDT.wh], [15, DDT.gl]]) { ccL(g, (q) => { ddBox(q, 4, y, 8, 9, T, 2); R(q, T[2], 3, y + 1, 2, 2); R(q, T[1], 11, y + 1, 2, 2); R(q, T[2], 3, y + 6, 2, 2); R(q, T[1], 11, y + 6, 2, 2); }); R(g, T[4], 6, y + 3, 3, 1); R(g, T[1], 7, y + 5, 3, 1); } });
// 北山雪原的營
ddDef('BSX_STOVE', (g, v, f) => ddKiln(g, 5, 17, CCT.br, f, '#e8f0f2', 1), 300);
ddDef('BSX_SUPPLY', (g) => { ccSh(g, 0, 13, 16); ddWood(g, 1, 6, 8); ccL(g, (q) => { ddSack(q, 11.5, 15, 7, 8, DDT.gn); }); ccL(g, (q) => { for (const x of [2, 4, 6]) { R(q, CCT.ws[4], x, 2, 1, 4); R(q, CCT.wd[2], x, 5, 1, 2); } }); });
ddDef('BSX_LOG', (g, v) => { ccSh(g, 0, 7, 16); const W = v ? CCT.wd : DDT.wb; ccL(g, (q) => { ccLog(q, 2, 2, 13, 6, W); ddBall(q, 3, 5, 2.4, 3, DDT.wh); R(q, DDT.wh[1], 2, 4, 1, 2); }); ccL(g, (q) => { ddBox(q, 6, 1, 8, 2, DDT.wt, 1); }, '#a8b8c8'); });
ddDef('BSX_DRUM', (g, v, f) => { ddFrame(g, 5, 19, CCT.wd); const d = f & 1; ccL(g, (q) => { ddBall(q, 8, 11, 6, 6.2, CCT.rd); ddBall(q, 8, 10 + d * .5, 4.6, 4.8, CCT.cl); }); ddBall(g, 8, 10.5, 1.6, 1.6, CCT.rd); for (const [x, y] of [[3, 7], [12, 7], [3, 14], [12, 14]]) R(g, DDT.br[4], x, y, 1, 1); });
// 單狐
ddDef('DH_VAT', (g, v) => { ccSh(g, 1, 18, 14); const T = DDT.py; ccL(g, (q) => { ddPot(q, 8, 5, [12, 14, 14, 14, 14, 14, 14, 14, 14, 12, 12, 10, 10], T); R(q, T[4], 3, 5, 8, 1); }); R(g, T[1], 2, 9, 12, 1); R(g, T[1], 2, 14, 11, 1); ccL(g, (q) => ddBox(q, 6, 10, 4, 4, CCT.rd, 0)); if (v) { ccL(g, (q) => ddBox(q, 1, 3, 14, 3, DDT.wh)); ccL(g, (q) => ddBall(q, 8, 2.2, 3, 1.8, CCT.st)); } else { R(g, '#9fd0e0', 3, 5, 10, 1); R(g, '#f4fcff', 4, 5, 4, 1); } });
ddDef('DH_HEARTH', (g, v, f) => ddHearthS(g, 16, CCT.sl, f, 10), 260);
ddDef('DH_CAIRN', (g, v, f) => { ccSh(g, 1, 19, 14); ccL(g, (q) => { for (const [x, y, rx, ry] of [[8, 17.4, 6.4, 3], [7.4, 12.8, 5, 2.6], [8.4, 9, 3.8, 2.2], [7.8, 5.6, 2.6, 1.8]]) ddBall(q, x, y, rx, ry, CCT.st); }); ccL(g, (q) => { const d = f & 1; R(q, CCT.rd[3], 6, 7, 5, 1); R(q, CCT.rd[3], 11, 6 + d, 2, 2); R(q, CCT.rd[2], 13, 7 - d, 2, 2); }); R(g, '#ffffff', 6, 4, 3, 1); R(g, '#ffffff', 4, 11, 3, 1); });
ddDef('DH_BRINE', (g, v, f) => { ccSh(g, 0, 13, 16); ccL(g, (q) => { ddBox(q, 1, 1, 14, 14, DDT.wb); R(q, DDT.wb[4], 2, 1, 12, 1); }); ccL(g, (q) => ddBox(q, 3, 3, 10, 9, ramp('#78b4cc')), DDT.wb[0]); R(g, '#f4fcff', 4, 4, 4, 1); R(g, '#f4fcff', 4, 5, 1, 2); R(g, '#d0eef6', 7 + (f & 1), 8, 3, 1); R(g, '#d0eef6', 5, 10, 2, 1); });
// 東山海港的集子
ddDef('DSX_OFFER', (g, v) => {
  const B = DDT.cd; ccSh(g, 0, 17, 16); ccL(g, (q) => { ddBox(q, 1, 10, 14, 8, CCT.st); R(q, CCT.st[4], 2, 10, 12, 1); R(q, CCT.st[1], 2, 15, 12, 1); });
  if (v === 2) { ccL(g, (q) => { ddBox(q, 2, 6, 7, 5, B, 2); R(q, OUT, 7, 7, 1, 3); }); ccL(g, (q) => { ddBowl(q, 10, 8, DDT.br, B[1]); }); ddBall(g, 9, 12, 1.4, 1.4, CCT.rd); ddBall(g, 5, 13, 1.4, 1.4, DDT.og); return; }
  ccL(g, (q) => { for (const x of [5, 9]) ddLeg(q, x, 9, 3, B); ddPot(q, 8, 4, [8, 8, 8, 6], B); R(q, B[3], 4, 2, 1, 2); R(q, B[1], 11, 2, 1, 2); R(q, B[4], 5, 4, 5, 1); }); ccL(g, (q) => { ddBowl(q, 0, 8, DDT.br, B[1]); ddBowl(q, 11, 8, DDT.br, B[1]); });
  if (v === 1) ccL(g, (q) => { ddBall(q, 6.4, 3, 1.6, 1.6, CCT.rd); ddBall(q, 9.6, 3, 1.6, 1.6, DDT.og); ddBall(q, 8, 1.8, 1.6, 1.5, DDT.yl); });
});
ddDef('DSX_TEATABLE', (g, v, f) => { ddDesk(g, 8, 18, CCT.wd, (q) => { ddTeapot(q, 2, 5, DDT.po); ddCup(q, 10, 7, DDT.cd); ddCup(q, 10, 10, DDT.cd); }); ccWisp(g, 9, 5, f); ccWisp(g, 12, 6, f + 2); });
ddDef('DSX_LAMPRACK', (g, v, f) => { ccSh(g, 1, 23, 14); const W = DDT.wh; ccL(g, (q) => { ddBox(q, 1, 1, 14, 20, W); R(q, W[4], 2, 1, 12, 1); }); for (let r = 0; r < 3; r++) { R(g, CCT.dk[0], 2, 3 + r * 6, 12, 5); R(g, W[4], 2, 8 + r * 6, 12, 1); for (let i = 0; i < 4; i++) { const x = 3 + i * 3; R(g, CCT.rd[3], x, 7 + r * 6, 2, 1); R(g, (i + r + f) & 1 ? '#ffe08a' : '#ffb040', x, 5 + r * 6, 1, 2); R(g, '#ff8a3c', x, 4 + r * 6 + ((i + f) & 1), 1, 1); } } ccL(g, (q) => { ddBox(q, 4, 20, 8, 5, CCT.rd); R(q, DDT.br[4], 6, 21, 4, 1); }); }, 420);
ddDef('DSX_NICHE', (g, v) => {
  ccSh(g, 1, 21, 14); const L = CCT.rd; ccL(g, (q) => { ddBox(q, 1, 4, 14, 19, L); R(q, DDT.br[3], 2, 20, 12, 1); }); ccL(g, (q) => { R(q, DDT.tl[4], 1, 1, 14, 1); R(q, DDT.tl[2], 0, 2, 16, 1); R(q, DDT.tl[1], 1, 3, 14, 1); });
  if (!v) { for (const x of [3, 9]) { ddBox(g, x, 6, 4, 13, DDT.lq, 0); R(g, L[4], x, 6, 4, 1); } R(g, OUT, 7, 5, 2, 15); ccL(g, (q) => { ddBox(q, 6, 11, 4, 4, DDT.br); R(q, DDT.br[1], 6, 9, 1, 2); R(q, DDT.br[1], 9, 9, 1, 2); }); R(g, OUT, 7, 12, 2, 1); return; }
  ccArch(g, 3, 6, 10, 14, DDT.br[2]); ccArch(g, 4, 7, 8, 13, '#2e1a24'); if (v === 1) { ccL(g, (q) => { ddPot(q, 8, 13, [4, 6, 6, 6, 4], DDT.br); ddBall(q, 8, 11, 2, 2, DDT.br); }); R(g, '#fffbe0', 7, 10, 1, 1); R(g, '#fffbe0', 5, 9, 1, 1); R(g, '#fffbe0', 11, 12, 1, 1); } else R(g, '#5a4048', 5, 19, 6, 1);
});
ddDef('DSX_SANDBAG', (g, v) => { ccSh(g, 0, 13, 16); const b = (x, y) => { ccL(g, (q) => { ddBox(q, x, y, 7, 5, DDT.sk, 2); R(q, DDT.sk[4], x + 2, y, 3, 1); }); R(g, DDT.sk[1], x + 3, y + 2, 2, 1); R(g, '#a8442e', x + 6, y + 2, 1, 1); }; b(1, 9); b(8, 9); if (v) b(4, 4); else { b(0, 4); b(8, 4); b(4, 1); } });
ddDef('SAGGAR', (g, v) => { ccSh(g, 2, 17, 12); const n = 3 + v; for (let i = 0; i < n; i++) { const y = 15 - i * 4, x = 8 + (i % 2) * .6, T = i % 2 ? DDT.sn : DDT.py; ccL(g, (q) => { ddPot(q, x, y, [10, 10, 10, 10], T); R(q, T[4], 4, y, 6, 1); }); if (i === 1) R(g, OUT, 9, y + 1, 1, 2); } R(g, '#3a2a30', 5, 16 - n * 4 + 1, 6, 1); R(g, DDT.cd[3], 6, 16 - n * 4 + 1, 2, 1); });
ddDef('EV2_GOODS', (g, v, f) => { const d = f & 1; R(g, 'rgba(210,240,248,.6)', 0, 11, 3, 1); R(g, 'rgba(210,240,248,.6)', 12, 12, 4, 1); ccL(g, (q) => { ddBox(q, 2, 4 + d, 12, 8 - d, DDT.wb); R(q, DDT.wb[4], 3, 4 + d, 10, 1); R(q, DDT.wb[1], 3, 8, 10, 1); }); ccL(g, (q) => { R(q, CCT.rd[3], 6, 3 + d, 3, 5); R(q, CCT.rd[1], 8, 4 + d, 1, 4); }); R(g, 'rgba(120,190,215,.8)', 1, 11, 14, 1); });
ddDef('EV2_JAR', (g) => { ccSh(g, 2, 13, 12); ddWineJar(g, 8, 1, 12, 12); });
ddDef('EV2_WCART', (g) => { ccSh(g, 0, 15, 16); ccL(g, (q) => { ccLog(q, 1, 9, 14, 3, DDT.wb); }); for (const x of [3, 8, 13]) ddWineJar(g, x, 2, 4, 5); ccL(g, (q) => { for (const x of [3.5, 12.5]) { ddBall(q, x, 14, 3, 3, CCT.wd); ddBall(q, x, 14, 1.2, 1.2, DDT.br); } }); });
ddDef('FEUD_SHED', (g, v) => { const C = [CCT.rd, DDT.yl][v] || DDT.bl; ccSh(g, 0, 15, 20); ccL(g, (q) => { ddLeg(q, 1, 5, 11, CCT.wd); ddLeg(q, 17, 5, 11, CCT.wd); }); ddWood(g, 4, 9, 7); ddWineJar(g, 14, 8, 5, 6); ccL(g, (q) => { ddBox(q, 1, 1, 18, 5, CCT.cl); R(q, CCT.cl[1], 7, 2, 1, 4); R(q, CCT.cl[1], 13, 2, 1, 4); for (let x = 1; x < 19; x += 3) { R(q, C[3], x, 5, 3, 2); R(q, C[1], x + 2, 5, 1, 2); R(q, C[2], x + 1, 7, 1, 1); } }); });
// 前線
ddDef('FR_FIRE', (g, v, f) => ddHearthS(g, 16, CCT.st, f, 10), 260);
ddDef('FR_RACK', (g) => { ddFrame(g, 10, 25, CCT.wd, [19]); ccL(g, (q) => { for (const x of [4, 7, 10]) { R(q, DDT.wh[3], x, 6, 1, 18); R(q, DDT.wh[1], x + 1, 6, 1, 18); R(q, CCT.ws[4], x, 1, 1, 4); R(q, CCT.ws[2], x + 1, 1, 1, 4); R(q, CCT.rd[2], x, 5, 2, 2); } }); });
ddDef('FL_FIRE', (g, v, f) => { ddBrazier(g, 11, DDT.po, f, 20, 11, 10); ccL(g, (q) => { ddBox(q, 1, 14, 14, 4, CCT.rd); R(q, DDT.yl[3], 2, 16, 12, 1); }); }, 240);
ddDef('FL_RAIL', (g) => { ccSh(g, 0, 15, 16); ccL(g, (q) => { ddLeg(q, 2, 2, 15, DDT.wb); ddLeg(q, 12, 2, 15, DDT.wb); ccLog(q, 0, 5, 16, 3, DDT.wb); ccLog(q, 0, 11, 16, 3, DDT.wb); for (const x of [3, 13]) ddBall(q, x, 2, 1.7, 1.7, CCT.rd); }); ccL(g, (q) => { R(q, CCT.rd[3], 6, 5, 4, 2); R(q, CCT.rd[2], 7, 7, 1, 3); R(q, CCT.rd[1], 9, 7, 1, 2); }); });
// 扶桑谷
ddDef('FSG_SHRINE', (g, v) => {
  ccSh(g, 1, 20, 14); const S = CCT.st, W = DDT.wb;
  if (v === 0) { ccL(g, (q) => { ddBox(q, 2, 5, 12, 14, S); R(q, S[4], 1, 3, 14, 1); R(q, S[2], 0, 4, 16, 2); ddBox(q, 5, 1, 6, 3, S); }); ccArch(g, 4, 7, 8, 10, '#33262e'); ccL(g, (q) => { ddPot(q, 8, 13, [4, 5, 5], DDT.br); ddBall(q, 8, 11, 2, 2, DDT.br); }); }
  if (v === 1) { ccL(g, (q) => { ddBox(q, 3, 5, 10, 14, W); }); ccArch(g, 5, 8, 6, 9, '#33262e'); ddBall(g, 8, 13, 1.7, 2.6, DDT.yl); ccL(g, (q) => { ddBox(q, 1, 2, 14, 4, CCT.rd); R(q, CCT.rd[2], 1, 5, 3, 6); R(q, CCT.rd[1], 12, 5, 3, 4); R(q, DDT.yl[3], 2, 5, 12, 1); }); }
  if (v === 2) { ccL(g, (q) => { for (const [x, y, a, b] of [[8, 16.5, 6, 2.6], [8, 12.6, 4.6, 2.4], [8, 9, 3.6, 2]]) ddBall(q, x, y, a, b, S); }); ccL(g, (q) => ddBall(q, 8, 5, 3.4, 3.2, DDT.wt)); R(g, OUT, 6, 4, 1, 2); R(g, OUT, 9, 4, 1, 2); R(g, '#e89a8a', 5, 6, 1, 1); R(g, '#e89a8a', 10, 6, 1, 1); }
  if (v === 3) { ccL(g, (q) => { ddBox(q, 3, 7, 10, 12, DDT.po, 1); ddPot(q, 8, 2, [4, 8, 12, 14, 14], DDT.py); }); ccArch(g, 5, 10, 6, 8, '#33262e'); R(g, '#ffd070', 7, 14, 2, 2); }
  if (v === 4) { ccL(g, (q) => { ddPot(q, 8, 1, [6, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 10, 10], W); }); ddEyes(g, 5, 9, 5); R(g, CCT.rd[2], 7, 9, 3, 1); R(g, '#e89a7a', 4, 8, 1, 1); R(g, '#e89a7a', 11, 8, 1, 1); ccL(g, (q) => { R(q, DDT.bl[3], 4, 12, 8, 2); R(q, DDT.bl[2], 10, 14, 2, 3); }); }
  if (v === 5) { ccL(g, (q) => { ddLeg(q, 2, 4, 15, W); ddLeg(q, 12, 4, 15, W); ccLog(q, 0, 2, 16, 3, CCT.rd); }); ccL(g, (q) => { ddBox(q, 5, 7, 6, 10, CCT.cl, 1); R(q, OUT, 7, 9, 2, 1); R(q, OUT, 7, 11, 1, 3); }); R(g, '#d0402e', 8, 14, 2, 2); }
  ccL(g, (q) => { ddPot(q, 8, 18, [7, 7, 4], DDT.wt); }); R(g, DDT.og[3], 6, 18, 2, 1); R(g, CCT.rd[3], 8, 18, 2, 1);
});
ddDef('FSG_GRAIN', (g, v) => { ccSh(g, 0, 15, 16); if (v) { ccL(g, (q) => ddSack(q, 8, 17, 10, 6, DDT.sk)); R(g, CCT.cl[4], 11, 16, 3, 1); return; } ccL(g, (q) => ddSack(q, 8, 11, 8, 8, DDT.sk)); ccL(g, (q) => ddSack(q, 4, 17, 7, 9, DDT.sk)); ccL(g, (q) => ddSack(q, 11.5, 17, 7, 9, DDT.sk)); R(g, CCT.rd[2], 11, 12, 2, 2); });
ddDef('FSG_MEDBOX', (g) => { ccSh(g, 1, 13, 14); ccL(g, (q) => { R(q, CCT.wd[3], 5, 1, 6, 1); R(q, CCT.wd[2], 4, 2, 1, 3); R(q, CCT.wd[1], 11, 2, 1, 3); ddBox(q, 1, 4, 14, 11, DDT.wb); R(q, DDT.wb[4], 2, 4, 12, 1); R(q, DDT.wb[0], 2, 7, 12, 1); }); ccL(g, (q) => ddBox(q, 5, 8, 6, 6, DDT.wt)); R(g, DDT.gn[2], 7, 9, 2, 4); R(g, DDT.gn[2], 6, 10, 4, 2); R(g, DDT.br[4], 3, 7, 1, 2); R(g, DDT.br[4], 12, 7, 1, 2); });
ddDef('FSG_HERBS', (g) => ddMedCab(g, 28, DDT.wb, DDT.wh, ['#d8503c', '#f4ead0']));
ddDef('FSG_LTABLE', (g) => { ccSh(g, 1, 13, 30); ccL(g, (q) => { for (const x of [3, 27]) ddLeg(q, x, 10, 5, DDT.wb); ddTop(q, 1, 5, 30, 7, DDT.wb); }); ccL(g, (q) => { for (let i = 0; i < 3; i++) ddPot(q, 6, 5 - i * 1, [6, 4], DDT.wt); ddBowl(q, 10, 5, DDT.cd, '#f4ead0'); ddBowl(q, 15, 6, DDT.wt, '#f4ead0'); ddPot(q, 25, 1, [8, 8, 8, 8, 6], DDT.wh); ddHoop(q, 21, 3, 8); }); });
ddDef('FSG_REEL', (g, v, f) => {
  ccSh(g, 0, 23, 16); ccL(g, (q) => ddBox(q, 1, 14, 13, 11, DDT.sn, 2)); ccArch(g, 5, 18, 6, 7, '#2a1420'); ccFire(g, 8, 25, 5, 5, f); ccL(g, (q) => { ddPot(q, 7.5, 11, [14, 14, 12], CCT.ir); }); R(g, '#e8f0ec', 2, 11, 11, 1);
  ccL(g, (q) => { ddLeg(q, 12, 5, 7, DDT.wb); ddBall(q, 11, 5, 4, 4, DDT.wh); }); R(g, OUT, 9, 3, 4, 4); const a = f % 2; R(g, DDT.wh[3], a ? 9 : 11, 3, 1, 1); R(g, DDT.wh[3], a ? 12 : 10, 6, 1, 1); R(g, CCT.cl[4], 10, 4, 2, 2); R(g, '#fffaf0', 6, 6, 1, 5); R(g, '#fffaf0', 7, 4, 1, 3); ccWisp(g, 3, 9, f);
}, 320);
// 甘淵的弓坊、谷巢
const ddBull = (g, cx, cy, r) => { ccL(g, (q) => { ddBall(q, cx, cy, r, r, DDT.st); }); [[r - 1.3, '#f4ead4'], [r - 2.3, '#d8503c'], [r - 3.4, '#f4ead4'], [r - 4.6, '#d8503c']].forEach(([a, c]) => { for (let y = Math.floor(cy - a); y < cy + a; y++) for (let x = Math.floor(cx - a); x < cx + a; x++) if ((x + .5 - cx) ** 2 + (y + .5 - cy) ** 2 <= a * a) R(g, c, x, y, 1, 1); }); R(g, '#ffd84a', cx - 1, cy - 1, 2, 2); };
ddDef('GY2_TARGET', (g, v) => { const y = [15, 11, 8][v]; ccSh(g, 3, 23, 10); ccL(g, (q) => { ddLeg(q, 3, y, 25 - y, DDT.wb); ddLeg(q, 11, y, 25 - y, DDT.wb); }); ddBull(g, 8, y, 6.8); ccL(g, (q) => { R(q, DDT.wh[3], 10, y - 4, 1, 1); R(q, DDT.wh[3], 11, y - 5, 1, 1); R(q, CCT.cl[4], 12, y - 7, 2, 2); }); });
ddDef('GY2_RACK', (g, v) => { ddFrame(g, 4, 19, DDT.wb); for (let i = 0; i < 2; i++) { const T = (i + v) % 2 ? DDT.wh : DDT.lq, x0 = 3 + i * 6; R(g, CCT.cl[4], x0, 6, 1, 11); ccL(g, (q) => { for (let y = 0; y < 13; y++) { const x = x0 + Math.round(Math.sin(y / 12 * Math.PI) * 3); R(q, T[4], x, 5 + y, 1, 1); R(q, T[2], x + 1, 5 + y, 1, 1); } }); } });
ddDef('GY2_GLUE', (g, v, f) => ddHearthS(g, 20, CCT.st, f, 8, 1, '#f0b840'), 280);
ddDef('GY2_FLETCH', (g) => { ddDesk(g, 9, 15, DDT.wb, (q) => { for (const x of [1, 3, 5]) { R(q, DDT.wh[3], x, 4, 1, 7); R(q, x === 3 ? CCT.rd[3] : CCT.cl[4], x, 2, 2, 3); } ddPot(q, 10.5, 8, [7, 5], DDT.cd); for (const x of [8, 10, 12]) { R(q, '#ffffff', x, 6, 1, 2); R(q, CCT.cl[2], x + 1, 7, 1, 1); } }); });
ddDef('GY2_NEST', (g) => { ccSh(g, 1, 9, 14); const T = CCT.wd; ccL(g, (q) => { ddBall(q, 8, 7.5, 6.8, 3.6, T); }); R(g, T[0], 4, 5, 8, 2); ccL(g, (q) => { ddBall(q, 6.4, 5, 1.9, 2.4, DDT.wt); ddBall(q, 10, 5, 1.9, 2.4, DDT.wt); }); for (const [x, y, w, i] of [[2, 7, 5, 4], [7, 8, 6, 3], [4, 9, 6, 1], [10, 7, 4, 4], [3, 8, 3, 1]]) R(g, T[i], x, y, w, 1); R(g, DDT.wh[3], 1, 5, 2, 1); R(g, DDT.wh[3], 13, 5, 2, 1); });
ddDef('GY2_KETTLE', (g, v, f) => { ccSh(g, 3, 18, 10); ddOven(g, 3, 9, 10, 10, DDT.po, f, 6, 5); ccL(g, (q) => { ddPot(q, 7.5, 3, [5, 7, 9, 9, 9, 7], DDT.cu); R(q, DDT.cu[4], 6, 2, 3, 1); R(q, DDT.cu[2], 12, 4, 2, 1); R(q, DDT.cu[2], 13, 3, 1, 1); R(q, CCT.wd[1], 6, 1, 3, 1); }); ccWisp(g, 13, 3, f); }, 300);
ddDef('GC_JAR', (g, v) => { ccSh(g, 1, 19, 14); const j = (cx, y, s) => { ccL(g, (q) => { ddPot(q, cx, y, [s - 3, s - 1, s, s, s - 1, s - 3], DDT.py); R(q, CCT.cl[4], cx - 2, y - 2, 4, 1); R(q, CCT.cl[3], cx - 2, y - 1, 5, 1); }); R(g, '#c8503a', cx - 2, y, 4, 1); }; if (v) j(8, 5, 8); j(4.5, 14, 8); j(11.5, 14, 8); });
ddDef('GC_LAMP', (g, v, f) => { ccSh(g, 4, 23, 8); const T = ramp('#a4d468'); ccL(g, (q) => { ddLeg(q, 7, 14, 10, CCT.wd); ddPot(q, 8, 23, [6, 8], CCT.st); }); ccL(g, (q) => { R(q, CCT.wd[2], 7, 0, 2, 2); ddBall(q, 8, 4, 3, 2.8, T); ddBall(q, 8, 10, 5.6, 4.8, T); }); [[6, 9], [9, 11], [10, 8], [7, 12], [8, 4], [5, 11]].forEach(([x, y], i) => { const on = (i + f) % 3; R(g, on ? '#fffbb0' : '#d8f078', x, y - (on === 2 ? 1 : 0), 1, 1); if (on) R(g, 'rgba(255,250,180,.5)', x + 1, y, 1, 1); }); }, 450);
// 寒淵
ddDef('HYN_FATPOT', (g, v, f) => ddKiln(g, 7, 19, CCT.sl, f, '#f4c85a', 1), 280);
ddDef('HYN_ILAMP', (g, v, f) => { ccSh(g, 2, 19, 12); const I = CCT.ic; ccL(g, (q) => { ddBox(q, 3, 5, 10, 14, I, 2); ddBox(q, 4, 2, 8, 4, DDT.wt, 2); ddBox(q, 2, 17, 12, 3, I, 1); }); ccArch(g, 5, 7, 6, 10, '#5a9cc0'); R(g, '#bfe8ff', 6, 11, 4, 5); ddFlm(g, 8, 16, f, 1); R(g, '#ffffff', 4, 8, 1, 5); R(g, '#ffffff', 11, 14, 1, 2); }, 360);
ddDef('HYN_OFFER', (g, v) => { ccL(g, (q) => { for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; ddBall(q, 8 + Math.cos(a) * 5.6, 9.5 + Math.sin(a) * 3.8, 1.6, 1.4, i % 2 ? CCT.sl : CCT.st); } }); if (v) { ccL(g, (q) => { ddPot(q, 8, 7, [8, 8, 6, 4], CCT.wd); }); ccL(g, (q) => { ddBall(q, 6.6, 6, 1.6, 1.5, CCT.rd); ddBall(q, 9.4, 6, 1.6, 1.5, DDT.og); }); } });
ddDef('HYN_STORE', (g, v) => { ccSh(g, 1, 23, 14); const I = CCT.ic; ccL(g, (q) => { ddBox(q, 1, 2, 14, 22, I); ddBox(q, 0, 1, 16, 3, DDT.wt, 1); }); for (let r = 0; r < 3; r++) { const y = 5 + r * 6; R(g, '#3f7ca0', 2, y, 12, 5); R(g, I[4], 2, y + 5, 12, 1); if (v && r === 1) { for (const x of [4.5, 11]) { ddBall(g, x, y + 3, 2.4, 1.9, CCT.rd); R(g, '#fff0ea', x - 1 | 0, y + 2, 2, 1); } } else { const T = DDT.wt; R(g, T[4], 3, y + 1, 7, 1); R(g, T[2], 2, y + 2, 9, 1); R(g, T[1], 3, y + 3, 7, 1); R(g, T[2], 11, y + 1, 2, 1); R(g, T[1], 11, y + 3, 2, 1); R(g, OUT, 3, y + 2, 1, 1); } } });
// 黑水渡、鹽場、河神廟
ddDef('HS2_CARGO', (g, v) => { ccSh(g, 0, 19, 16); const T = v ? DDT.bl : DDT.wh; ccL(g, (q) => { for (const x of [9, 11, 13]) { ddPot(q, x, 3, Array(16).fill(3), DDT.gn); R(q, DDT.gn[4], x - 1, 3, 2, 1); R(q, DDT.gn[0], x - 1, 9, 3, 1); } }); ccL(g, (q) => { R(q, CCT.rd[3], 8, 11, 7, 2); }); ccL(g, (q) => ddSack(q, 5, 19, 8, 9, T)); if (v) { R(g, DDT.yl[4], 4, 13, 2, 2); } else { R(g, CCT.cl[4], 3, 13, 4, 1); R(g, DDT.tl[2], 3, 14, 4, 1); } });
ddDef('HS2_LAMP', (g, v, f) => ddPoleLamp(g, 36, CCT.dk, DDT.yl, f, 0), 420);
ddDef('HS2_GLAMP', (g) => { ddPoleLamp(g, 36, CCT.dk, ramp('#46705a'), 0, 0, 1); R(g, '#7aa488', 9, 9, 1, 5); });
ddDef('HS2_POST', (g) => { ccSh(g, 4, 13, 8); ccL(g, (q) => { ddPot(q, 8, 2, [6, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8], CCT.wd); R(q, DDT.wh[3], 5, 2, 6, 1); R(q, DDT.wh[4], 6, 2, 3, 1); }); ccL(g, (q) => { for (const y of [6, 8, 10]) { R(q, DDT.sk[4], 3, y, 6, 1); R(q, DDT.sk[2], 9, y, 4, 1); R(q, DDT.sk[1], 3, y + 1, 10, 1); } }); R(g, DDT.sk[3], 12, 12, 2, 2); });
ddDef('HS_SACKS', (g, v) => { ccSh(g, 1, 15, 14); const s = (x, y) => { ccL(g, (q) => ddSack(q, x, y, 7, 6, DDT.wt)); R(g, DDT.bl[2], x - 1, y - 4, 2, 2); }; s(4.5, 17); s(11.5, 17); if (!v) s(8, 10); R(g, '#ffffff', 7, 15, 2, 1); });
ddDef('HS_SCALE', (g, v, f) => { ccSh(g, 1, 21, 14); const d = f & 1; ccL(g, (q) => { ddLeg(q, 7, 3, 18, CCT.wd); ddPot(q, 8, 20, [8, 12], CCT.wd); ddBall(q, 8, 2.6, 1.8, 1.8, DDT.br); ccLog(q, 1, 5 + d, 7, 2, DDT.wb); ccLog(q, 8, 6 - d, 7, 2, DDT.wb); }); for (const x of [1, 6]) R(g, CCT.ir[2], x, 7 + d, 1, 6); ccL(g, (q) => { ddPot(q, 4, 13 + d, [8, 6], DDT.br); ddBall(q, 4, 12 + d, 2.8, 1.6, DDT.wt); }); R(g, CCT.ir[2], 13, 8 - d, 1, 3); ccL(g, (q) => { ddPot(q, 13, 11 - d, [2, 4, 4, 4], CCT.ir); }); }, 520);
ddDef('HS_TROUGH', (g) => { ccSh(g, 1, 11, 30); const W = CCT.wd; ccL(g, (q) => { ddBox(q, 1, 4, 30, 8, W, 2); R(q, W[4], 2, 4, 28, 1); R(q, W[1], 4, 9, 22, 1); for (const x of [4, 25]) ddBox(q, x, 10, 3, 3, W, 0); }); ccL(g, (q) => { ddBox(q, 4, 2, 24, 5, DDT.st, 2); for (let i = 0; i < 9; i++) { R(q, DDT.st[i % 2 ? 4 : 1], 5 + i * 2.5 | 0, 2 + i % 3, 2, 1); } }); for (const x of [9, 20]) R(g, DDT.gn[2], x, 3, 3, 1); });
ddDef('HST_CRATE', (g, v) => { ccSh(g, 1, 21, 14); const b = (y) => { ccL(g, (q) => { ddBox(q, 1, y, 14, 9, CCT.wd); R(q, CCT.wd[4], 2, y, 12, 1); R(q, CCT.wd[1], 2, y + 4, 12, 1); }); for (const x of [1, 13]) R(g, DDT.br[3], x, y + 3, 2, 3); ccL(g, (q) => { R(q, CCT.cl[4], 6, y, 4, 9); }, CCT.cl[1]); R(g, DDT.tl[2], 7, y + 2, 2, 1); R(g, DDT.tl[2], 6, y + 4, 2, 1); R(g, DDT.tl[2], 8, y + 6, 2, 1); }; b(13); if (v) b(4); });
ddDef('HST_LAMP', (g, v, f) => ddPostLamp(g, 34, DDT.cu, (g) => { ccL(g, (q) => { ddBox(q, 4, 5, 8, 10, DDT.br); R(q, DDT.br[4], 3, 4, 10, 1); R(q, DDT.br[2], 5, 2, 6, 2); R(q, DDT.br[1], 3, 15, 10, 1); }); R(g, f & 1 ? '#fff0b0' : '#ffdc80', 5, 6, 6, 8); R(g, '#fffbe4', 7, 8, 2, 4); ddFlm(g, 8, 14, f); R(g, DDT.tl[3], 4, 17, 1, 3); R(g, DDT.tl[3], 11, 17, 1, 3); }, DDT.cu), 400);
ddDef('HST_SHELF', (g) => { ddShelfBody(g, 1, 1, 14, 28, CCT.dk, 4, 6); for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) { const n = h2(i, r, 77), T = [DDT.tl, CCT.cl, DDT.nb, DDT.dl][n * 4 | 0]; R(g, T[3], 2 + i * 2, 4 + r * 6 + (n > .8 ? 1 : 0), 2, 3); R(g, T[1], 3 + i * 2, 4 + r * 6, 1, 3); } });
ddDef('HST_TEA', (g, v, f) => { ddDesk(g, 9, 16, CCT.dk, (q) => { ddTeapot(q, 3, 6, DDT.wt); ddCup(q, 11, 8, DDT.bl); ddCup(q, 9, 11, DDT.bl); }); ccWisp(g, 5, 5, f); }, 420);
// 海外的機關城
ddDef('HWX_LAMP', (g, v, f) => ddPostLamp(g, 26, HWX_CU.length > 4 ? HWX_CU : DDT.cu, (g) => { ccL(g, (q) => { ddBox(q, 4, 2, 8, 9, DDT.cu); R(q, DDT.br[4], 3, 1, 10, 1); }); R(g, f & 1 ? '#fff0b0' : '#ffd870', 5, 3, 6, 7); R(g, '#fffbe4', 7, 4, 2, 4); R(g, DDT.br[1], 5, 6, 1, 1); R(g, DDT.br[1], 10, 6, 1, 1); ccL(g, (q) => ddBall(q, 8, 21, 2.6, 2.6, DDT.br)); R(g, OUT, 7, 20, 2, 2); for (const [x, y] of f & 1 ? [[5, 18], [10, 18], [5, 23], [10, 23]] : [[7, 17], [4, 21], [11, 21], [7, 24]]) R(g, DDT.br[2], x, y, 1, 1); }, DDT.cu), 420);
ddDef('HWX_BOARD', (g) => ddBoard(g, DDT.cu, 5, 13, 23, (g) => { ddBox(g, 3, 7, 10, 9, DDT.po, 0); for (let i = 0; i < 4; i++) { R(g, DDT.br[4], 4, 8 + i * 2, 4, 1); R(g, DDT.br[3], 10 - i % 2, 8 + i * 2, 2 + i % 2, 1); } for (const x of [2, 13]) for (const y of [8, 15]) R(g, DDT.br[4], x, y, 1, 1); }, DDT.br));
ddDef('HWX_LDESK', (g) => ddDesk(g, 9, 19, DDT.wh, (q) => { ddPot(q, 5, 3, [5, 7, 7, 7, 5], DDT.wt); R(q, '#9ad0e0', 3, 5, 5, 2); R(q, CCT.wd[2], 4, 2, 3, 1); ddPaper(q, 9, 6, 6, 6, 1); }));
ddDef('HWX_PILE', (g, v) => { ccSh(g, 0, 17, 16); const S = DDT.wt, b = (x, y, w, h) => { ccL(g, (q) => { ddBox(q, x, y, w, h, S); R(q, S[4], x + 1, y, w - 2, 1); }); R(g, S[1], x + 2, y + 3, 1, 2); R(g, S[1], x + 3, y + 4, 2, 1); }; b(1, 12, 7, 6); b(8, 12, 7, 6); if (!v) { b(4, 6, 8, 6); } else { ccL(g, (q) => { ddBall(q, 6, 10.5, 2.4, 1.7, S); }); } R(g, CCT.ws[2], v ? 11 : 12, 10, 1, 2); });
// 崑崙
ddDef('KLX_DING', (g, v, f) => { ccSh(g, 1, 17, 16); const B = DDT.cd; ccL(g, (q) => { for (const x of [3, 13]) ddLeg(q, x, 13, 6, B); ddLeg(q, 8, 14, 5, B); R(q, B[3], 2, 1, 2, 4); R(q, B[1], 14, 1, 2, 4); ddPot(q, 9, 4, [16, 16, 14, 16, 16, 16, 16, 14, 12, 8], B); R(q, B[4], 1, 4, 14, 1); }); R(g, B[0], 2, 6, 14, 1); for (const x of [4, 8, 12]) { R(g, DDT.br[4], x, 8, 2, 1); R(g, DDT.br[2], x, 9, 2, 1); } R(g, f & 1 ? '#8ae0c0' : '#5ab8a0', 3, 4, 12, 1); ccWisp(g, 7, 3, f); ccWisp(g, 12, 3, f + 2); }, 420);
ddDef('KLX_ALTAR', (g, v) => { ccSh(g, 0, 15, 16); const J = DDT.wt; ccL(g, (q) => { ddBox(q, 0, 13, 16, 3, J); ddBox(q, 1, 5, 14, 9, J); R(q, '#ffffff', 2, 5, 12, 2); R(q, J[1], 2, 11, 12, 1); }); ddBox(g, 5, 7, 6, 3, DDT.jd); for (const x of [3, 12]) R(g, DDT.jd[3], x, 9, 1, 2); if (v) { ccL(g, (q) => { ddBall(q, 8, 6, 3, 3, DDT.jd); }); R(g, '#f4fff4', 6, 4, 2, 1); } });
ddDef('KLX_RACEBD', (g) => { ccSh(g, 3, 27, 10); ccL(g, (q) => { ddLeg(q, 7, 14, 15, CCT.wd); ddBox(q, 1, 2, 14, 13, CCT.wd); }); ddPaper(g, 3, 4, 10, 9, 1); ccL(g, (q) => { R(q, CCT.rd[3], 2, 0, 12, 2); R(q, CCT.rd[1], 2, 2, 12, 1); }); });
ddDef('KLX_EGGS', (g) => { ccSh(g, 1, 11, 14); const T = CCT.wd; ccL(g, (q) => { ddBall(q, 8, 9.5, 6.8, 3.6, T); }); R(g, T[0], 3, 7, 10, 2); ccL(g, (q) => { for (const x of [5, 11, 8]) ddBall(q, x, x === 8 ? 5.5 : 6.5, 1.9, 2.7, CCT.cl); }); for (const [x, y, w, i] of [[2, 9, 5, 4], [7, 10, 6, 3], [4, 11, 6, 1], [10, 9, 4, 4]]) R(g, T[i], x, y, w, 1); R(g, '#c89a6a', 8, 6, 1, 1); });
ddDef('KL_BRAZIER', (g, v, f) => { ddBrazier(g, 12, CCT.ir, f, 23, 10, 11); R(g, '#fff6c8', 7, 8, 2, 3); }, 260);
ddDef('KL_ROLLS', (g) => { ccSh(g, 1, 17, 14); ccL(g, (q) => { for (const [x, y] of [[3, 3], [7, 1], [11, 3], [5, 5], [9, 5]]) { ddPot(q, x + 1.5, y, [3, 3, 3, 3, 3, 3], CCT.cl); R(q, CCT.rd[2], x, y + 3, 3, 1); } }); ccL(g, (q) => { ddBox(q, 1, 9, 14, 10, DDT.wb); R(q, DDT.wb[4], 2, 9, 12, 1); R(q, DDT.wb[1], 2, 14, 12, 1); }); ccL(g, (q) => ddPaper(q, 5, 11, 6, 5, 1)); });
// 比廚、廢廟
ddDef('M2_STOVE', (g, v, f) => { ddKiln(g, 7, 21, DDT.po, f, '#f4d088', 1); ccL(g, (q) => { ddBox(q, 0, 5, 4, 3, DDT.wh); }); R(g, DDT.gn[3], 1, 4, 2, 1); ccL(g, (q) => ddPot(q, 13.5, 4, [2, 4, 4], DDT.wt)); if (v) { ccL(g, (q) => ddBox(q, 1, 13, 4, 5, CCT.rd, 0)); R(g, DDT.yl[4], 2, 14, 2, 1); R(g, DDT.yl[4], 2, 16, 1, 1); } }, 280);
ddDef('M2_DRUM', (g) => { ccSh(g, 1, 21, 14); ccL(g, (q) => { ddLeg(q, 2, 14, 8, DDT.wb); ddLeg(q, 12, 14, 8, DDT.wb); ddPot(q, 8, 9, [14, 14, 14, 14, 12, 12, 10], CCT.rd); }); ccL(g, (q) => { ddPot(q, 8, 6, [12, 14, 14, 12], CCT.cl); R(q, CCT.cl[4], 3, 7, 7, 1); }); for (let x = 2; x < 15; x += 2) R(g, DDT.br[4], x, 11, 1, 1); ccL(g, (q) => { for (const [x, y] of [[4, 5], [9, 5]]) { for (let i = 0; i < 4; i++) R(q, DDT.wh[3], x + i, y - i, 1, 1); ddBall(q, x, y + .5, 1.3, 1.3, CCT.rd); } }); });
ddDef('DS_CENSER', (g, v, f) => { ddCenser(g, 11, 20, v === 2 ? DDT.sn : DDT.br, f, v ? 0 : 3, v === 2 ? '#d8d0c0' : '#8a8078'); if (v === 1) for (const x of [6, 9]) { R(g, OUT, x - 1, 8, 3, 3); R(g, '#8a4a3a', x, 8, 1, 3); } if (v === 2) { R(g, '#e4dccc', 3, 10, 10, 2); R(g, '#e4dccc', 2, 13, 4, 1); } }, 420);
ddDef('DS_MAT', (g, v) => { const T = v ? DDT.sn : DDT.st; ccL(g, (q) => { ddBall(q, 8, 5.6, 6.4, 3.4, T); }); ddBall(g, 8, 5, 4.4, 2, v ? DDT.sn : DDT.yl); R(g, T[1], 6, 4, 4, 1); R(g, T[1], 6, 6, 4, 1); });
ddDef('DS_RACK', (g) => { ddFrame(g, 3, 25, DDT.wh, [9, 17, 24]); for (const y of [3, 11]) { ccL(g, (q) => { for (let i = 0; i < 5; i++) { R(q, DDT.gn[3], 3 + i * 2, y, 1, 7); R(q, DDT.gn[1], 4 + i * 2, y, 1, 7); } R(q, CCT.rd[2], 3, y + 5, 10, 1); }); } });
ddDef('DS_IDOL', (g, v) => {
  ccSh(g, 1, 27, 14); const S = CCT.st, T = v ? DDT.sn : CCT.rd, F = v ? DDT.sn : DDT.br; ccL(g, (q) => { ddBox(q, 1, 22, 14, 7, S); R(q, S[4], 2, 22, 12, 1); R(q, S[1], 2, 25, 12, 1); });
  if (v === 2) { R(g, '#6a6070', 4, 23, 8, 1); ccL(g, (q) => { ddBall(q, 5, 21, 1.8, 1.4, DDT.po); ddBall(q, 11, 20.6, 2.2, 1.8, DDT.po); }); return; }
  ccL(g, (q) => { ddPot(q, 8, 11, [8, 10, 10, 10, 12, 12, 14, 14, 14, 14], T); }); ccL(g, (q) => { ddBall(q, 8, 7.4, 4.6, 4.6, F); R(q, v ? S[2] : '#3a2a40', 4, 2, 8, 2); R(q, F[4], 7, 1, 2, 2); }); for (const x of [5, 9]) { R(g, v ? S[0] : '#7a3a1a', x, 7, 2, 1); } R(g, v ? S[0] : '#7a3a1a', 7, 10, 2, 1); if (!v) { R(g, '#f09a7a', 4, 9, 1, 1); R(g, '#f09a7a', 11, 9, 1, 1); } ccL(g, (q) => { R(q, F[3], 6, 15, 2, 2); R(q, F[2], 8, 15, 2, 2); });
  if (v) { R(g, '#e8e4dc', 12, 4, 1, 7); R(g, '#e8e4dc', 13, 6, 1, 1); R(g, '#e8e4dc', 14, 9, 1, 1); R(g, '#e8e0d0', 3, 21, 6, 1); }
});
ddDef('DS_ALTAR', (g, v) => {
  ccSh(g, 1, 15, 30); const W = CCT.wd, L = v ? DDT.dl : CCT.rd; ccL(g, (q) => { ddBox(q, 1, 6, 30, 11, W); ddBox(q, 0, 5, 32, 4, L); R(q, L[4], 1, 5, 30, 1); for (const x of [4, 14, 24]) { R(q, W[3], x, 11, 4, 3); R(q, W[0], x, 14, 4, 1); } }); for (let x = 2; x < 30; x += 3) R(g, v ? L[1] : DDT.yl[3], x, 9, 2, 1);
  if (v) { R(g, '#d8d0c0', 2, 5, 13, 1); R(g, '#d8d0c0', 18, 6, 10, 1); R(g, '#d8d0c0', 5, 4, 5, 1); ccL(g, (q) => ddPot(q, 23, 4, [5, 3], DDT.sn)); return; }
  ccL(g, (q) => { ddPot(q, 7, 5, [8, 4], DDT.wt); ddBall(q, 5.4, 3.6, 1.7, 1.7, CCT.rd); ddBall(q, 8.6, 3.6, 1.7, 1.7, DDT.og); ddBall(q, 7, 1.9, 1.7, 1.6, DDT.yl); }); ccL(g, (q) => { ddBowl(q, 22, 3, DDT.wt, '#8ac0e0'); R(q, CCT.cl[4], 15, 3, 2, 3); }); R(g, CCF[1], 15, 0, 2, 2); R(g, CCF[3], 15, 1, 1, 1);
});
ddDef('ORDERS', (g, v) => ddBoard(g, DDT.wb, 4, 14, 27, (g) => { ddPaper(g, 2, 6, 4, 10, 0); ddPaper(g, 6, 6, 4, 10, 0); ddPaper(g, 11, 6, 3, 6, 0); ccL(g, (q) => ddBall(q, 12.5, 14.5, 1.8, 1.8, CCT.rd)); if (v) { ccL(g, (q) => 0); for (const y of [9, 13]) R(g, '#e8402c', 6, y, 4, 1); for (const x of [5, 10]) R(g, '#e8402c', x, 10, 1, 3); } }, CCT.rd));
// 南海集落
ddDef('NSA_HJFEAST', (g) => { ccSh(g, 1, 13, 18); ccL(g, (q) => { ddLeg(q, 3, 11, 4, CCT.rd); ddLeg(q, 15, 11, 4, CCT.rd); ddTop(q, 1, 6, 18, 7, CCT.rd); R(q, DDT.yl[3], 2, 11, 16, 1); }); ccL(g, (q) => { ddPot(q, 5, 1, [2, 3, 5, 5, 5, 4], DDT.wt); R(q, CCT.rd[3], 4, 2, 2, 1); ddCup(q, 9, 6); ddPot(q, 15, 5, [6, 4], DDT.wt); ddBall(q, 14, 4, 1.4, 1.4, DDT.pk); ddBall(q, 16.4, 4, 1.4, 1.4, DDT.yl); }); });
ddDef('NSA_ZBRAZ', (g, v, f) => { if (v) { ddBrazier(g, 11, DDT.cu, f, 19, 10, 10); return; } ccSh(g, 2, 19, 12); ccL(g, (q) => { for (const x of [3, 11]) ddLeg(q, x, 14, 6, DDT.cu); ddPot(q, 8, 11, [14, 14, 12, 10, 6], DDT.cu); }); ccL(g, (q) => ddBall(q, 8, 10.5, 4.6, 1.9, DDT.sn)); }, 260);
ddDef('NSA_TZALTAR', (g, v, f) => { ccSh(g, 1, 13, 16); ccL(g, (q) => { ddBox(q, 1, 7, 16, 8, CCT.rd); R(q, CCT.rd[4], 2, 7, 14, 1); R(q, DDT.yl[3], 2, 12, 14, 1); }); ccL(g, (q) => { ddBowl(q, 2, 5, DDT.wt, '#d8d2c4'); ddPot(q, 13, 4, [3, 5, 5], DDT.cd); }); ccL(g, (q) => { R(q, CCT.rd[3], 8, 1 + (f & 1), 1, 6); R(q, CCT.rd[2], 9, 2, 1, 5); R(q, CCT.rd[4], 10, 1 + (f & 1), 1, 5); }); }, 520);
ddDef('NSA_CARGO', (g) => { ccSh(g, 1, 11, 14); ddWood(g, 1, 3, 8); ccL(g, (q) => ddSack(q, 11.5, 13, 7, 6, DDT.st)); R(g, DDT.bl[2], 11, 9, 2, 2); });
ddDef('NSA_HJLAN', (g, v, f) => { ccSh(g, 2, 25, 8); ccL(g, (q) => { ddLeg(q, 4, 3, 22, DDT.gn); ccLog(q, 3, 2, 8, 2, DDT.gn); ddPot(q, 5, 24, [6, 6], CCT.st); }); if (v) { ccL(g, (q) => { ddBall(q, 9, 11, 4, 4, ramp('#b8786c')); R(q, DDT.br[2], 7, 6, 4, 1); R(q, DDT.br[1], 7, 15, 4, 1); }); R(g, OUT, 9, 11, 3, 2); R(g, OUT, 10, 13, 1, 1); return; } ddLantern(g, 9, 7, 8, 8, CCT.rd, f); }, 420);
ddDef('NSA_TZLAMP', (g, v, f) => { ccSh(g, 2, 19, 8); ccL(g, (q) => { ddLeg(q, 5, 11, 9, DDT.wh); ddPot(q, 6, 19, [4, 8], DDT.wh); }); ccL(g, (q) => { ddBox(q, 1, 3, 10, 9, CCT.cl, 2); R(q, DDT.wh[2], 3, 2, 6, 1); }); ddBall(g, 6, 7.5, 3, 3, ramp(f & 1 ? '#ffd070' : '#f8bc58')); R(g, '#fffbe0', 5, 7, 2, 2); }, 420);
ddDef('NSB_DRUM', (g, v, f) => { ddFrame(g, 3, 23, CCT.rd, [22]); const d = f & 1; ccL(g, (q) => { ddBall(q, 8, 11, 6.4, 7, CCT.rd); ddBall(q, 8, 11, 4.8 + d * .3, 5.4 + d * .3, CCT.cl); }); ddBall(g, 8, 11, 2, 2.2, DDT.og); R(g, CCT.rd[2], 7, 10, 2, 2); for (const [x, y] of [[3, 7], [12, 7], [2, 11], [13, 11], [3, 15], [12, 15]]) R(g, DDT.br[4], x, y, 1, 1); });
ddDef('NSB_KEG', (g) => { ddKeg(g, 17, 14, CCT.wd); ccL(g, (q) => ddBall(q, 8, 11, 3.4, 3.4, CCT.cl), CCT.rd[2]); ddFlm(g, 8, 13, 0); R(g, CCT.cl[3], 8, 1, 1, 3); R(g, CCT.cl[3], 9, 0, 2, 1); });
ddDef('NSB_COPPER', (g) => { ccSh(g, 1, 15, 14); const T = DDT.cu, b = (x, y) => { ccL(g, (q) => { ddBox(q, x, y, 6, 4, T); R(q, T[4], x + 1, y, 4, 1); }); }; for (const [x, y] of [[-1, 13], [5, 13], [11, 13], [2, 9], [8, 9], [5, 5]]) b(Math.max(1, Math.min(9, x + (x < 0 ? 1 : 0))), y); R(g, '#fff0d0', 6, 5, 2, 1); R(g, '#fff0d0', 3, 9, 1, 1); });
ddDef('NSB_CARGO', (g, v) => { ccSh(g, 1, 15, 14); ddWood(g, 2, 4, 12, ramp('#7a6050')); const x = 3 + v * 6; ccL(g, (q) => { R(q, DDT.gn[3], x, 3, 1, 8); R(q, DDT.gn[2], x + 1, 3, 1, 10); R(q, DDT.gn[1], x + 2, 4, 1, 6); }); ddBall(g, v ? 5 : 11, 13, 1.6, 1.6, DDT.pk); R(g, '#fff0f4', v ? 4 : 10, 12, 1, 1); });
ddDef('NSB_INCENSE', (g, v, f) => ddCenser(g, 12, 21, DDT.br, f, v ? 3 : 0), 420);
// 奇肱、狐市、窮奇寨
ddDef('QG_CHAIR', (g, v) => {
  const T = [CCT.rd, DDT.cu, DDT.ink][v]; ccSh(g, 2, 21, 12); if (v === 2) { ccL(g, (q) => { ddLeg(q, 3, 17, 6, T); ddLeg(q, 11, 17, 6, T); ddBox(q, 2, 6, 12, 12, T, 2); R(q, T[4], 4, 6, 8, 1); }); for (const x of [4, 7, 10]) for (const y of [9, 13]) { R(g, CCT.bn[4], x, y, 1, 1); R(g, CCT.bn[2], x + 1, y + 1, 1, 1); } return; }
  ccL(g, (q) => { ddBox(q, 2, 1, 12, 15, T, 3); R(q, T[4], 5, 1, 6, 1); }); ccL(g, (q) => { ddLeg(q, 3, 17, 6, T); ddLeg(q, 11, 17, 6, T); ddBox(q, 1, 14, 14, 4, T); R(q, v ? DDT.tl[3] : DDT.yl[3], 3, 14, 10, 2); }); ddBall(g, 8, 7.5, 3.4, 3.4, v ? DDT.br : DDT.yl); if (v) { R(g, OUT, 7, 6, 2, 3); for (const [x, y] of [[7, 3], [7, 11], [4, 7], [11, 7]]) R(g, DDT.br[3], x, y, 2, 1); } else for (const [x, y] of [[7, 3], [8, 12], [3, 7], [12, 7], [4, 4], [11, 4], [4, 10], [11, 10]]) R(g, DDT.yl[4], x, y, 1, 1);
});
ddDef('QG_SHELF', (g) => { ddShelfBody(g, 1, 1, 14, 23, DDT.wb, 3, 7); for (let r = 0; r < 3; r++) for (let i = 0; i < 3; i++) { const T = (i * 2 + r) % 5 === 2 ? DDT.bl : CCT.cl, x = 4 + i * 4, y = 6 + r * 7; ddBall(g, x, y, 2, 2, T); R(g, T[0], x - 1, y - 1, 1, 1); R(g, CCT.rd[2], x - 2, y + 1, 4, 1); } });
ddDef('QG_LAMP', (g, v, f) => ddPostLamp(g, 36, DDT.cu, (g) => { ccL(g, (q) => ddBall(q, 12, 4, 2.8, 2.8, DDT.br)); for (const [x, y] of f & 1 ? [[9, 1], [14, 1], [14, 6]] : [[11, 0], [15, 4], [11, 7]]) R(g, DDT.br[2], x, y, 1, 1); R(g, OUT, 11, 3, 2, 2); ccL(g, (q) => { ddBall(q, 7.5, 8, 4.8, 4.8, DDT.yl); R(q, DDT.cu[3], 4, 12, 7, 1); }); ddBall(g, 7.5, 8, 3.4, 3.4, ramp(f & 1 ? '#ffe6a0' : '#ffd878')); R(g, '#fffbe4', 6, 6, 2, 2); }, DDT.cu), 420);
ddDef('QK_STALL', (g, v, f) => { ccSh(g, 0, 17, 16); const T = DDT.tl; ccL(g, (q) => { ddLeg(q, 1, 13, 6, CCT.wd); ddLeg(q, 13, 13, 6, CCT.wd); ddBox(q, 0, 9, 16, 6, T); R(q, T[4], 1, 9, 14, 1); for (let x = 1; x < 15; x += 3) R(q, DDT.br[3], x, 14, 2, 1); }); ccL(g, (q) => { if (v === 0) { ddBowl(q, 1, 7, DDT.wt, DDT.st[3]); ddPot(q, 8.5, 5, [2, 4, 4, 4, 3], DDT.jd); } if (v === 1) { ddBall(q, 4, 7, 2.4, 2.2, DDT.br); R(q, CCT.ws[4], 7, 8, 4, 1); R(q, DDT.br[2], 8, 7, 1, 3); } if (v === 2) { ddPot(q, 4, 5, [2, 4, 5, 4], DDT.po); ddPot(q, 8.5, 6, [2, 3, 4, 4], DDT.pu); } }); ccL(g, (q) => { ddBox(q, 12, 2, 3, 8, ramp('#a8d0ec')); R(q, DDT.br[3], 12, 1, 3, 1); }); R(g, f & 1 ? '#ffffff' : '#d8f0ff', 13, 4, 1, 4); }, 450);
ddDef('QK_LANTERN', (g, v, f) => ddPoleLamp(g, 34, CCT.dl || DDT.dl, CCT.rd, f), 400);
ddDef('QK_WINEJAR', (g) => { ccSh(g, 0, 15, 16); ddWineJar(g, 4.5, 6, 7, 8); ddWineJar(g, 11.5, 6, 7, 8); ddWineJar(g, 8, 1, 7, 8); });
ddDef('QK_OFFER', (g, v, f) => { ccSh(g, 1, 15, 14); ccL(g, (q) => { ddPot(q, 6, 9, [10, 10, 8, 6, 6], DDT.wt); R(q, DDT.bl[2], 2, 10, 8, 1); }); ccL(g, (q) => { for (const [x, y] of [[4, 8], [8, 8], [6, 6]]) ddBall(q, x, y, 1.9, 1.8, DDT.pu); }); ccL(g, (q) => ddCup(q, 11, 13, DDT.wt)); R(g, OUT, 11, 3, 3, 9); R(g, '#b86a4a', 12, 4, 1, 8); R(g, f & 1 ? '#ffe08a' : '#ff8a3c', 12, 3, 1, 1); ccWisp(g, 12, 2, f); }, 480);
ddDef('QQ_MAT', (g) => { ccL(g, (q) => { ddBox(q, 1, 2, 14, 9, DDT.st, 1); for (let y = 4; y < 10; y += 2) R(q, DDT.st[1], 2, y, 12, 1); R(q, DDT.gn[2], 1, 3, 1, 7); }); ccL(g, (q) => ccLog(q, 11, 1, 4, 10, DDT.st)); R(g, DDT.gn[2], 12, 1, 1, 10); });
ddDef('QQ3_CASK', (g, v) => { ddKeg(g, 21, 19, DDT.wb); if (!v) { ccL(g, (q) => ddBox(q, 5, 9, 6, 7, CCT.rd, 0)); for (const [x, y, w] of [[6, 10, 1], [9, 10, 1], [7, 11, 2], [6, 12, 4], [7, 13, 1], [6, 14, 1], [8, 14, 2]]) R(g, CCT.cl[4], x, y, w, 1); } else { ccL(g, (q) => { R(q, DDT.br[3], 7, 15, 2, 2); R(q, DDT.br[1], 7, 17, 1, 1); }); R(g, 'rgba(220,150,70,.9)', 7, 19, 1, 3); ddBall(g, 8, 22.4, 4, 1.2, ramp('#c88a4a')); } });
ddDef('QQ3_LOOT', (g, v) => { ccSh(g, 0, 21, 16); ccL(g, (q) => { ddBox(q, 1, 5, 7, 8, CCT.wd); }); const C = v ? DDT.bl : CCT.rd; ccL(g, (q) => { for (const y of [6, 9]) { ccLog(q, 8, y, 7, 3, C); R(q, DDT.yl[3], 11, y, 1, 3); } }); ccL(g, (q) => { ddBox(q, 1, 13, 9, 9, DDT.wb, 2); R(q, DDT.wb[0], 1, 17, 9, 1); R(q, DDT.br[3], 2, 13, 1, 9); R(q, DDT.br[2], 8, 13, 1, 9); R(q, DDT.br[4], 5, 16, 1, 3); }); ccL(g, (q) => { ddPot(q, 12.5, 16, [5, 5, 5, 5, 3], CCT.ir); }); R(g, DDT.br[4], 10, 21, 2, 1); R(g, DDT.br[3], 13, 22, 2, 1); });
ddDef('QQ3_FIRE', (g, v, f) => ddHearthS(g, 24, CCT.st, f, 10, 1, '#e0a060'), 260);
ddDef('QQ3_TORCH', (g, v, f) => { ccSh(g, 4, 23, 8); ccL(g, (q) => { ddLeg(q, 7, 9, 15, CCT.wd); ddPot(q, 8, 23, [6, 8], CCT.st); ddPot(q, 8, 8, [6, 6, 4, 4], DDT.py); R(q, CCT.cl[3], 6, 10, 4, 1); }); ccFire(g, 8, 9, 7, 9, f); }, 240);
// 三身國的醫坊：白瓷、青綠
ddDef('SS3_PEW', (g) => { ccSh(g, 1, 13, 30); const W = DDT.wt; ccL(g, (q) => { for (const x of [3, 15, 27]) ddLeg(q, x, 10, 5, DDT.tl); ddBox(q, 1, 1, 30, 7, W, 2); ddBox(q, 1, 7, 30, 4, DDT.tl, 1); R(q, DDT.tl[4], 2, 7, 28, 1); }); for (const x of [8, 16, 23]) R(g, W[1], x, 3, 1, 4); });
ddDef('SS3_TANK', (g, v, f) => { ccSh(g, 1, 25, 14); const T = DDT.tl; ccL(g, (q) => { ddPot(q, 8, 3, [10, 12, ...Array(17).fill(12)], ramp('#6ec4b8')); }); const y = 12 + [0, 1, 2, 1][f]; ddBall(g, 8, y, 2.8, 3.6, ramp('#3f8a84')); ddBall(g, 9.5, y + 3, 1.8, 2, ramp('#3f8a84')); for (const [i, x] of [[0, 4], [2, 10], [3, 7]]) R(g, '#e8fffa', x, 19 - ((f + i) % 4) * 3, 1, 1); R(g, '#f0fffc', 4, 6, 1, 9); R(g, '#f0fffc', 5, 5, 1, 2); ccL(g, (q) => { ddPot(q, 8, 1, [10, 14, 14], DDT.wt); ddPot(q, 8, 22, [14, 14, 14, 14], DDT.wt); R(q, DDT.br[3], 6, 24, 4, 1); }); }, 520);
ddDef('SS3_CHECK', (g) => { ccSh(g, 1, 21, 14); const W = DDT.wt; ccL(g, (q) => { ddBox(q, 2, 11, 12, 11, W); ddBox(q, 1, 9, 14, 3, W); R(q, '#ffffff', 2, 9, 12, 1); }); for (const x of [5, 8, 11]) { R(g, DDT.tl[2], x, 14, 1, 5); R(g, DDT.tl[4], x, 14, 1, 1); } ccL(g, (q) => { ddPaper(q, 3, 5, 8, 5, 1); }); ccL(g, (q) => { ddPot(q, 13, 5, [2, 3, 3, 3], DDT.tl); R(q, CCT.wd[3], 13, 1, 1, 4); }); });
ddDef('SS3_LAMP', (g, v, f) => ddPostLamp(g, 34, DDT.wt, (g) => { ccL(g, (q) => { ddPot(q, 8, 2, [4, 8, 10, 12, 12, 10], DDT.wt); }); ddBall(g, 8, 8.4, 3.6, 2.4, ramp(f & 1 ? '#c8f4f0' : '#a8e4e4')); R(g, '#ffffff', 6, 7, 3, 1); R(g, DDT.tl[2], 7, 1, 2, 1); R(g, DDT.tl[3], 7, 20, 1, 1); }, DDT.wt), 480);
// 三危
ddDef('SW3_SCROLLS', (g, v) => { ddShelfBody(g, 1, 1, 14, 23, DDT.wb, 3, 7); for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) { if (h2(i + v * 5, r, 4355) < .18) continue; const x = 2 + i * 3; ddPot(g, x + 1.5, 4 + r * 7, [3, 3, 3, 3], DDT.gn); R(g, DDT.st[3], x, 4 + r * 7, 2, 4); R(g, '#3a2c3c', x, 3 + r * 7, 3, 1); R(g, CCT.rd[2], x, 6 + r * 7, 3, 1); } });
ddDef('SW3_ALTAR', (g, v) => { ccSh(g, 1, 13, 14); ccL(g, (q) => { ddBox(q, 1, 8, 14, 6, CCT.st, 2); R(q, CCT.st[4], 3, 8, 10, 1); }); ccL(g, (q) => { ddPot(q, 8, 4, [8, 8, 6, 4], DDT.po); }); R(g, '#5a2c20', 5, 4, 6, 1); if (v) { ccL(g, (q) => { ddBall(q, 6.6, 3, 1.6, 1.5, DDT.yl); ddBall(q, 9.4, 3, 1.6, 1.5, DDT.yl); }); } R(g, DDT.gn[3], 2, 11, 2, 1); });
const ddCrow = (g, x, y, f) => { const T = ramp('#4a4a68'); ccL(g, (q) => { ddBall(q, x + 2.5, y + 3, 2.6, 2.3, T); ddBall(q, x + 2.5 + (f ? 1 : -1) * .8, y + .8, 1.9, 1.8, T); R(q, DDT.yl[3], f ? x + 5 : x - 1, y + 1, 1, 1); }); R(g, '#fff6ea', f ? x + 3 : x + 1, y, 1, 1); };
ddDef('SW3_ROOST', (g, v, f) => { ddFrame(g, 8, 21, CCT.wd, [15]); const d = f & 1; ddCrow(g, 2, 3, d); ddCrow(g, 9, 3 + (v ? 1 : 0), 1 - d); if (!v) ddCrow(g, 6, 11, d); });
ddDef('SW3_SCOPE', (g) => { ccSh(g, 2, 23, 12); ccL(g, (q) => { ddPot(q, 8, 17, [6, 8, 10, 10, 12, 12, 12], CCT.st); }); const ring = (rx, ry, T) => ccL(g, (q) => { for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; R(q, T[Math.sin(a) < 0 ? 3 : 2], 7.5 + Math.cos(a) * rx | 0, 8.5 + Math.sin(a) * ry | 0, 1, 1); } }); ring(6.4, 6.4, DDT.br); ring(2.4, 6.4, DDT.cu); ccL(g, (q) => { for (let i = 0; i < 8; i++) R(q, DDT.br[4], 4 + i, 12 - i, 2, 1); }); R(g, '#c8f0ff', 11, 4, 2, 2); });
// 秋市、山村、流民的攤（活事件用的小東西）
ddDef('SE_NSTALL', (g, v, f) => { const [a, b] = [['#c0483c', '#e8c86a'], ['#4a709a', '#f1ead8'], ['#5a8a4a', '#f1ead8']][v]; ddStall(g, a, b, DDT.wb, (q) => { if (v === 0) { ddPot(q, 8, 10, [6, 10, 10, 10, 10, 10], DDT.wh); R(q, DDT.wh[1], 3, 13, 10, 1); } if (v === 1) for (const x of [3, 7, 11]) { R(q, DDT.wh[3], x, 10, 1, 6); ddBall(q, x + .5, 11.5, 1.5, 2, DDT.po); } if (v === 2) for (const x of [1, 6, 10]) { ddBowl(q, x, 13, DDT.wt, DDT.pk[3]); } }); if (v < 2) { ccWisp(g, 5, 11, f); ccWisp(g, 10, 11, f + 2); } }, 340);
ddDef('SE_THRESH', (g) => { ccSh(g, 1, 17, 14); ccL(g, (q) => { ddWeave(q, 1, 1, 14, 10, DDT.st, 2); }); ccL(g, (q) => { ddBall(q, 8, 11, 6, 2.6, DDT.yl); }); ccL(g, (q) => { ddBox(q, 1, 11, 14, 8, DDT.wb); R(q, DDT.wb[4], 2, 11, 12, 1); R(q, DDT.wb[1], 5, 13, 1, 5); R(q, DDT.wb[1], 10, 13, 1, 5); }); for (const [x, y] of [[4, 9], [8, 10], [11, 9], [6, 10]]) R(g, DDT.yl[4], x, y, 1, 1); });
ddDef('SE_BRAZIER', (g, v, f) => ddBrazier(g, 8, CCT.ir, f, 14, 9, 6), 260);
ddDef('SE_TALE', (g) => { ddDesk(g, 6, 18, CCT.rd, (q) => { ddBox(q, 2, 5, 4, 3, CCT.dk, 0); R(q, CCT.cl[4], 9, 4, 5, 1); R(q, CCT.cl[3], 10, 5, 4, 1); R(q, CCT.cl[2], 11, 6, 2, 1); }); ccL(g, (q) => { ddBox(q, 1, 11, 14, 6, CCT.rd, 0); for (let x = 1; x < 15; x += 2) R(q, DDT.yl[3], x, 17, 1, 1); }); for (const x of [4, 9]) { R(g, DDT.yl[4], x, 12, 3, 1); R(g, DDT.yl[4], x + 1, 13, 1, 3); R(g, DDT.yl[3], x, 14, 3, 1); } });
ddDef('SE_NLAMP', (g, v, f) => ddPoleLamp(g, 30, DDT.gn, CCT.rd, f), 400);
ddDef('S3_WASH', (g) => { ccSh(g, 0, 13, 16); ccL(g, (q) => { ddBox(q, 0, 7, 16, 7, CCT.sl, 2); R(q, CCT.sl[4], 2, 7, 12, 1); }); ccL(g, (q) => { ddBox(q, 1, 5, 6, 5, DDT.bl, 1); R(q, DDT.bl[4], 2, 6, 3, 1); R(q, CCT.cl[4], 3, 9, 4, 2); }); ccL(g, (q) => { ddPot(q, 11.5, 3, [7, 7, 7, 5], DDT.wh); }); R(g, '#a8dcec', 9, 3, 5, 1); R(g, '#ffffff', 10, 3, 2, 1); ccL(g, (q) => { ccLog(q, 9, 10, 5, 2, DDT.wh); }); });
ddDef('S3_WOODPILE', (g) => { ccSh(g, 0, 17, 16); for (const [x, y] of [[3, 15.5], [8, 15.5], [13, 15.5], [3, 10.5], [8, 10.5], [13, 10.5], [5.5, 5.5], [10.5, 5.5]]) ccL(g, (q) => ddLogEnd(q, x, y)); R(g, DDT.sk[3], 1, 8, 14, 1); R(g, DDT.sk[1], 1, 9, 14, 1); ccL(g, (q) => ddBall(q, 8, 8, 1.5, 1.4, DDT.sk)); });
ddDef('ST_STOVE', (g, v, f) => { ccSh(g, 2, 14, 12); ddOven(g, 2, 7, 12, 8, DDT.po, f, 6, 5); ccL(g, (q) => { ddPot(q, 8, 1, [4, 6, 8, 8, 6], DDT.py); R(q, CCT.wd[3], 6, 1, 4, 1); }); ccWisp(g, 12, 3, f); }, 280);
ddDef('ST_BUNS', (g) => { ccSh(g, 1, 9, 14); ccL(g, (q) => { for (const [x, y] of [[4, 5], [8, 4], [11.5, 5]]) ddBall(q, x, y, 2.6, 2.2, DDT.wh); }); R(g, CCT.cl[4], 3, 3, 2, 1); R(g, CCT.cl[4], 7, 2, 2, 1); ccL(g, (q) => { ddWeave(q, 1, 6, 14, 5, DDT.st, 1); }); ccL(g, (q) => { ddBox(q, 10, 3, 5, 5, DDT.bl, 1); R(q, CCT.cl[4], 11, 5, 3, 1); }); });
ddDef('ST_POT', (g, v, f) => { ccSh(g, 0, 14, 16); ccFire(g, 8, 15, 9, 5, f); ccL(g, (q) => { for (const x of [2.5, 13.5]) ddBall(q, x, 13, 2.2, 2.2, CCT.st); ddPot(q, 8, 4, [14, 14, 14, 12, 12, 8], CCT.ir); R(q, CCT.ir[4], 1, 4, 13, 1); }); R(g, '#fbf4e0', 2, 5, 12, 1); R(g, '#ffffff', 4 + (f & 1) * 3, 5, 2, 1); ccL(g, (q) => { R(q, DDT.wh[3], 12, 0, 1, 5); }); ccWisp(g, 5, 3, f); }, 280);
ddDef('ST_SALT', (g) => { ccSh(g, 0, 13, 16); ccL(g, (q) => ddSack(q, 8, 9, 7, 5, DDT.wt)); ccL(g, (q) => ddSack(q, 4.5, 14, 7, 6, DDT.wt)); ccL(g, (q) => ddSack(q, 11.5, 14, 7, 6, DDT.wt)); ddBall(g, 13, 13.6, 2.4, 1.2, DDT.wt); R(g, '#ffffff', 12, 12, 2, 1); });
ddDef('ST_HBASK', (g) => { ccSh(g, 0, 13, 16); for (const x of [0, 8]) { ccL(g, (q) => { ddLeaf(q, x + 4, 4, 3.2, x ? DDT.lf : DDT.gn, x); }); ccL(g, (q) => { ddWeave(q, x + 1, 6, 7 - (x ? 1 : 0), 8, DDT.sk, 1); R(q, DDT.sk[4], x + 1, 6, 6, 1); }); } ddFlower(g, 10, 1, DDT.pk[3]); R(g, '#fff', 3, 3, 1, 1); });
ddDef('ST_JARS', (g, v, f) => { ccSh(g, 0, 13, 16); const j = (x, y, h) => { ccL(g, (q) => { ddPot(q, x, y, [4, 6, ...Array(h).fill(7), 5], DDT.py); R(q, DDT.dl[3], x - 2.5, y - 1, 5, 2); }); }; j(8, 2, 5); j(4, 6, 5); j(12, 6, 5); const c = f & 1 ? '#e0a8ff' : '#a870d8'; for (const [x, y] of [[3, 9], [11, 10], [8, 4]]) { R(g, c, x, y, 2, 1); R(g, c, x + 1, y + 1, 1, 1); } }, 480);
ddDef('ST_OFFER', (g) => { ccSh(g, 1, 9, 14); ccL(g, (q) => { ddBox(q, 1, 6, 14, 5, CCT.st, 2); R(q, CCT.st[4], 3, 6, 10, 1); }); ccL(g, (q) => { for (const [x, y] of [[3.6, 5], [7.6, 5], [5.6, 2.8]]) ddBall(q, x, y, 2, 1.8, DDT.wt); ddBowl(q, 10, 4, DDT.bl, '#c8ecf6'); }); for (const [x, y] of [[3, 4], [7, 4], [5, 2]]) R(g, '#e8705a', x, y, 1, 1); });
ddDef('ST_CENSER', (g) => ddCenser(g, 8, 14, DDT.br, 0, 3));
// 霧都
ddDef('WG3_CUP', (g, v, f) => { ddDesk(g, 9, 16, DDT.lq, (q) => { for (const x of [3, 8, 13]) ddPot(q, x, 4, [2, 2, 2, 4, 4, 2], DDT.wt); }); for (const [i, x] of [[0, 3], [1, 8], [2, 12]]) ccWisp(g, x, 3, f + i, 'rgba(226,110,130,.7)'); for (const x of [2, 7, 12]) R(g, '#e8607a', x, 4, 2, 1); }, 480);
ddDef('WG3_LAMP', (g, v, f) => ddPoleLamp(g, 32, DDT.dl, ramp('#d8486a'), f), 460);
ddDef('WG3_URN', (g, v, f) => { ccSh(g, 2, 27, 12); const T = ramp('#a05a60'); ccL(g, (q) => { ddPot(q, 8, 9, [8, 10, 12, 14, 14, 14, 14, 14, 14, 14, 14, 12, 12, 12, 10, 10, 10, 10, 10], T); ddPot(q, 8, 6, [8, 10, 8], CCT.cl); }); R(g, CCT.rd[2], 4, 8, 8, 1); for (let x = 3; x < 13; x += 3) { R(g, T[4], x, 15, 2, 1); R(g, T[0], x + 1, 16, 2, 1); } R(g, '#f07a90', 5, 6, 1, 1); R(g, '#f07a90', 10, 7, 1, 1); ccWisp(g, 5, 5, f, 'rgba(230,110,130,.75)'); ccWisp(g, 10, 5, f + 2, 'rgba(230,110,130,.75)'); }, 460);
// 西山鹽村
ddDef('XB_PAN', (g, v, f) => ddKiln(g, 5, 15, DDT.py, f, '#f4f4ee'), 280);
ddDef('XB_MILL', (g) => { ccSh(g, 0, 15, 16); const S = CCT.st; ccL(g, (q) => { ddPot(q, 8, 11, [16, 16, 16, 14, 12], S); R(q, S[4], 1, 11, 12, 1); }); ccL(g, (q) => { ddPot(q, 7, 6, [10, 12, 12, 12, 12], S); R(q, S[4], 3, 6, 7, 1); }); R(g, OUT, 6, 6, 3, 1); for (const x of [3, 6, 9]) R(g, S[1], x, 8, 1, 3); R(g, '#ffffff', 2, 11, 3, 1); R(g, '#ffffff', 10, 12, 3, 1); ccL(g, (q) => { ddLeg(q, 11, 1, 8, DDT.wb); }); });
ddDef('XB_SALT', (g, v) => { ccSh(g, 0, 17, 16); const T = DDT.wt, y = v ? 9 : 4, p = []; for (let j = 0; j < 19 - y; j++) p.push(Math.min(14, 3 + Math.round(j * (v ? 1.6 : 1.05)))); ccL(g, (q) => ddPot(q, 7.5, y, p, T)); for (const [a, b] of [[6, 3], [4, 7], [9, 6], [7, 9]]) if (y + b < 18) { R(g, '#ffffff', a, y + b, 2, 1); R(g, T[1], a + 1, y + b + 1, 2, 1); } if (v) ccL(g, (q) => { ddLeg(q, 11, 2, 10, DDT.wb); ddBox(q, 9, 11, 6, 5, DDT.wh, 1); }); });
ddDef('XB_TOOLS', (g) => { ccSh(g, 0, 23, 16); ccL(g, (q) => { ddLeg(q, 3, 3, 21, DDT.wh); ddBox(q, 1, 2, 7, 3, CCT.ir); }); ccL(g, (q) => { ddLeg(q, 10, 4, 14, DDT.wh); R(q, CCT.ir[3], 7, 4, 8, 2); for (const x of [7, 10, 13]) R(q, CCT.ir[2], x, 6, 1, 3); }); ccL(g, (q) => { ddWeave(q, 7, 16, 8, 8, DDT.st, 1); R(q, DDT.st[4], 7, 16, 8, 1); }); ccL(g, (q) => { ddBall(q, 9.5, 15, 1.7, 1.6, DDT.gn); ddBall(q, 12.5, 15, 1.7, 1.6, CCT.rd); }); });
ddDef('XB_WOODPILE', (g) => { ccSh(g, 0, 13, 16); for (const [x, y] of [[3, 12], [8, 12], [13, 12], [5.5, 7.5], [10.5, 7.5], [8, 3.4]]) ccL(g, (q) => ddLogEnd(q, x, y)); });
// 陽宅鎮（紙紮、白燈）
ddDef('YZH_BASIN', (g, v, f) => { ddBrazier(g, 11, DDT.br, f, 17, 8, 7); for (const [i, x] of [[0, 3], [2, 11], [1, 7]]) { const y = 9 - ((f + i) % 4) * 2; R(g, '#f8ecc0', x, y, 2, 2); R(g, '#c8a868', x + 1, y + 1, 1, 1); } }, 340);
ddDef('YZH_LAMP', (g, v, f) => ddPostLamp(g, 32, DDT.wh, (g) => { ccL(g, (q) => { ddBox(q, 3, 3, 10, 13, DDT.wt, 3); R(q, CCT.dk[2], 5, 2, 6, 1); R(q, CCT.dk[2], 5, 16, 6, 1); }); R(g, f & 1 ? '#fff0c0' : '#ffe4a0', 6, 6, 4, 7); R(g, '#fffdf0', 7, 8, 2, 4); for (const y of [6, 9, 12]) { R(g, '#c8c4ba', 4, y, 1, 1); R(g, '#c8c4ba', 11, y, 1, 1); } R(g, CCT.rd[2], 7 + (f & 1), 18, 1, 5); R(g, CCT.rd[3], 8, 18, 1, 4); }), 420);
ddDef('YZH_PAPERMAN', (g, v) => {
  ccSh(g, 3, 27, 10); const C = v ? DDT.pk : DDT.cd; ccL(g, (q) => { for (const x of [5, 9]) R(q, DDT.wh[2], x, 25, 2, 4); ddPot(q, 8, 13, [8, 10, 10, 10, 10, 12, 12, 12, 12, 14, 14, 14], C); }); ccL(g, (q) => { ddBox(q, 1, 14, 3, 7, C); ddBox(q, 12, 14, 3, 7, C); R(q, CCT.cl[4], 1, 20, 3, 1); R(q, CCT.cl[4], 12, 20, 3, 1); }); R(g, DDT.yl[3], 2, 23, 12, 1); R(g, CCT.cl[4], 7, 13, 2, 8); R(g, CCT.rd[2], 4, 18, 8, 1);
  ccL(g, (q) => { ddBall(q, 8, 7.5, 5.4, 5.4, DDT.wt); }); const H = '#3a3448'; if (v) { ccL(g, (q) => { R(q, H, 3, 2, 10, 3); R(q, H, 1, 2, 3, 4); R(q, H, 12, 2, 3, 4); }); R(g, CCT.rd[3], 3, 5, 1, 1); R(g, CCT.rd[3], 12, 5, 1, 1); } else ccL(g, (q) => { R(q, H, 3, 2, 10, 3); R(q, H, 6, 0, 4, 2); R(q, CCT.rd[2], 6, 2, 4, 1); });
  for (const x of [4, 10]) { R(g, '#f07a70', x, 9, 2, 2); } R(g, '#8a7a88', 5, 7, 2, 1); R(g, '#8a7a88', 9, 7, 2, 1); R(g, '#d0402e', 7, 10, 2, 1);
});
ddDef('YZH_SHELF', (g) => ddMedCab(g, 30, CCT.dk, CCT.wd, ['#fffaf0']));
// 炎州
ddDef('YZU_FIREBOWL', (g, v, f) => ddBrazier(g, 13, ramp('#6a5a62'), f, 23, 10, 12, 0), 250);
ddDef('YZU_HEARTH', (g, v, f) => ddHearthS(g, 16, ramp('#5a5058'), f, 10), 250);
ddDef('YZU_MINECART', (g) => { ccSh(g, 0, 14, 16); ccL(g, (q) => { for (const [x, y] of [[4, 4], [8, 3], [12, 4.4]]) ddBall(q, x, y, 2.7, 2.6, ramp('#c8583a')); }); R(g, '#ffd070', 4, 3, 1, 1); R(g, '#ffd070', 9, 3, 1, 1); ccL(g, (q) => { ddBox(q, 1, 6, 14, 7, CCT.wd); R(q, CCT.wd[4], 2, 6, 12, 1); for (const x of [3, 11]) { R(q, CCT.st[3], x, 6, 1, 7); R(q, CCT.st[1], x + 1, 6, 1, 7); } }); ccL(g, (q) => { for (const x of [4, 12]) ddBall(q, x, 13, 2, 2, CCT.ir); }); });
ddDef('YZU_WELL', (g) => { ccSh(g, 0, 13, 16); ccL(g, (q) => { ddPot(q, 8, 7, [14, 14, 14, 14, 14, 14, 12], CCT.sl); }); for (const [x, y] of [[4, 10], [9, 10], [6, 12], [12, 12]]) R(g, CCT.sl[0], x, y, 1, 2); ccL(g, (q) => { ddBox(q, 1, 4, 14, 4, CCT.st, 1); R(q, CCT.st[4], 2, 4, 12, 1); }); ccL(g, (q) => ddBall(q, 8, 3, 2.8, 1.8, CCT.st)); R(g, DDT.sn[4], 3, 5, 4, 1); });
ddDef('YZU_WATERJAR', (g) => { ccSh(g, 0, 13, 16); const j = (x, y) => ccL(g, (q) => { ddPot(q, x, y, [6, 7, 7, 7, 7, 5], DDT.nb); ddBox(q, x - 3.5, y - 2, 7, 2, DDT.wh, 0); }); j(8, 3); j(4.5, 8); j(11.5, 8); R(g, '#d8f0ff', 5, 13, 1, 1); });
ddDef('YZU_CART', (g) => { ccSh(g, 1, 14, 20); ccL(g, (q) => { ddBox(q, 2, 4, 14, 8, CCT.wd); R(q, CCT.wd[4], 3, 4, 12, 1); for (const x of [6, 10, 13]) R(q, CCT.wd[1], x, 5, 1, 6); for (let i = 0; i < 6; i++) R(q, DDT.wb[3], 16 + i, 6 - (i >> 1), 2, 1); }); ccL(g, (q) => ddBall(q, 15, 11, 3.8, 3.8, CCT.wd)); ddBall(g, 15, 11, 2.6, 2.6, DDT.wh); R(g, OUT, 14, 9, 1, 5); R(g, OUT, 13, 11, 5, 1); ddBall(g, 7, 15, 7, 3, DDT.sn); ddBall(g, 15, 16, 7, 2.6, DDT.sn); R(g, DDT.sn[4], 3, 13, 4, 1); });
// 瘴澤
ddDef('ZZ_AIRACK', (g) => { ddFrame(g, 3, 23, DDT.gn); for (const [x, h] of [[2, 11], [6, 13], [10, 10]]) { ccL(g, (q) => { ddPot(q, x + 2, 5, [3, ...Array(h).fill(4), 2], ramp('#8aa85a')); }); R(g, CCT.rd[3], x, 6, 4, 1); for (let y = 8; y < h + 4; y += 3) { R(g, '#d0e090', x + 1, y, 1, 1); R(g, '#4f7038', x + 2, y + 1, 1, 1); } } });
ddDef('ZZ_MOUND', (g, v) => { ccSh(g, 0, 13, 16); const E = ramp('#8a7458'); if (v !== 1) ccL(g, (q) => { ddBox(q, 6, 1, 5, 9, DDT.wb, 1); R(q, DDT.wb[0], 8, 3, 1, 4); }); ccL(g, (q) => { ddBall(q, 8, 11.5, 7, 4.2, E); }); R(g, E[4], 4, 9, 4, 1); R(g, E[1], 9, 13, 3, 1); if (v === 1) { ccL(g, (q) => { ddPot(q, 8, 8, [5, 3], DDT.wt); }); } if (v === 2) for (const [x, y] of [[2, 10], [11, 11], [5, 12]]) { R(g, DDT.gn[3], x, y - 2, 1, 3); R(g, DDT.gn[2], x + 1, y - 1, 1, 2); R(g, DDT.gn[3], x + 2, y - 2, 1, 3); } });
ddDef('ZZ_NEST', (g, v, f) => { ccSh(g, 0, 13, 16); const E = ramp('#6a6248'); ccL(g, (q) => { ddBall(q, 8, 9.5, 7, 5, E); }); ddBall(g, 8, 8, 5, 2.8, ramp('#4a4a38')); ccL(g, (q) => { for (const [x, y] of [[5, 7], [8, 6], [11, 7], [6.4, 9.4], [9.6, 9.4]]) ddBall(q, x, y, 1.9, 1.8, DDT.yl); }); for (const [x, y] of [[5, 7], [8, 6], [11, 7], [6, 9], [9, 9]]) R(g, OUT, x, y, 1, 1); if (f & 1) for (const [x, y] of [[4, 6], [10, 6], [8, 8]]) R(g, '#fffbd0', x, y, 1, 1); }, 520);
ddDef('ZZ_WARN', (g) => { ccSh(g, 3, 29, 10); ccL(g, (q) => { ddLeg(q, 7, 13, 17, CCT.wd); ddBox(q, 0, 1, 16, 13, DDT.wb); R(q, DDT.wb[4], 1, 1, 14, 1); }); ccL(g, (q) => { ddBall(q, 8, 6, 4, 3.6, DDT.wt); ddBox(q, 6, 8, 4, 3, DDT.wt, 0); }, DDT.wb[0]); R(g, OUT, 5, 5, 2, 2); R(g, OUT, 9, 5, 2, 2); R(g, OUT, 7, 9, 1, 2); R(g, '#d8402c', 2, 3, 2, 1); R(g, '#d8402c', 12, 3, 2, 1); R(g, '#d8402c', 2, 11, 2, 1); R(g, '#d8402c', 12, 11, 2, 1); ccL(g, (q) => { ddPot(q, 11, 17, [2, 4, 4, 4, 4, 2], DDT.gn); R(q, CCT.rd[3], 9, 18, 4, 1); }); });
// 招搖山海港
ddDef('ZY_CRATE', (g, v) => { ccSh(g, 1, 19, 14); if (v) ddWood(g, 3, 1, 9); ddWood(g, 1, 9, 12); ccL(g, (q) => ddPot(q, 13.5, 14, [3, 3, 3, 3, 3, 3], DDT.cu)); if (v === 2) { R(g, '#4aa888', 4, 20, 4, 1); R(g, '#7ad0b0', 5, 19, 2, 1); R(g, '#4aa888', 9, 17, 1, 3); } });
ddDef('ZY_LAMP', (g, v, f) => ddPoleLamp(g, 34, DDT.sk, CCT.rd, f), 400);
ddDef('ZY_JAR', (g, v) => { ccSh(g, 1, 19, 14); ccL(g, (q) => { ddBall(q, 8, 17, 7, 4, DDT.sn); }); ddBall(g, 7, 15, 4.5, 1.6, ramp('#cfc6b0')); if (v) ddWineJar(g, 8, 2, 9, 9); });
const ddFish = (g, x, y, h, T) => { ccL(g, (q) => { const p = [2]; for (let i = 0; i < h - 4; i++) p.push(i && i < h - 5 ? 4 : 3); ddPot(q, x + 1.5, y, p, T); R(q, T[2], x, y + h - 3, 1, 2); R(q, T[1], x + 3, y + h - 3, 1, 2); R(q, T[2], x + 1, y + h - 3, 2, 1); }); R(g, OUT, x + 1, y + 2, 1, 1); };
ddDef('ZY_RACK', (g, v) => { ddFrame(g, 5, 23, DDT.sk, [15]); [[2, DDT.og], [6, DDT.wh], [10, DDT.og]].forEach(([x, T], i) => ddFish(g, x, 6, 9 - (i + v) % 2 * 1, T)); for (const x of [3, 7, 11]) { ccL(g, (q) => R(q, DDT.wh[3], x, 17, 2, 3)); } });
ddDef('ZY_POST', (g) => { ccSh(g, 4, 15, 8); ccL(g, (q) => { ddPot(q, 8, 2, [6, 8, ...Array(13).fill(8)], CCT.wd); R(q, DDT.wh[4], 6, 2, 3, 1); }); ccL(g, (q) => { for (const y of [6, 8]) { ccLog(q, 3, y, 10, 2, DDT.st); } R(q, DDT.st[3], 11, 10, 2, 5); }); });
ddDef('ZY_NET', (g, v) => { ddFrame(g, 3, 25, DDT.sk); const N = v ? DDT.tl : DDT.st, h = 18 - v * 3; for (let y = 0; y < h; y++) for (let x = 3; x < 13; x++) { const a = (x + y) % 4 === 0, b = (x - y + 40) % 4 === 0; if (a || b) R(g, N[a && b ? 4 : 2], x, 4 + y, 1, 1); } for (const x of [3, 6, 9, 12]) ccL(g, (q) => ddBall(q, x + .5, 4 + h, 1.2, 1.2, CCT.rd)); ddFish(g, 5, 9, 7, DDT.og); });
// 鎮北、鎮東
ddDef('ZB_BRAZIER', (g, v, f) => ddBrazier(g, 11, CCT.bk, f, 19, 9, 10), 250);
ddDef('ZB_FPOT', (g, v, f) => { ccSh(g, 1, 23, 14); for (let i = 0; i < 3; i++) { const x = 3 + i * 4; ccL(g, (q) => { ddPot(q, x + 1, 10, [3, 3, 3, 3, 3, 3], DDT.wb); R(q, DDT.st[3], x, 12, 3, 1); }); } ccL(g, (q) => { ddPot(q, 8, 15, [14, 14, 14, 14, 12, 12, 10, 10], CCT.bk); R(q, CCT.bk[4], 2, 15, 9, 1); }); R(g, DDT.br[3], 6, 18, 4, 1); for (let i = 0; i < 3; i++) if (i < v) ccFire(g, 4 + i * 4, 11, 5, 9, f + i); if (!v) { R(g, '#f4fcff', 3, 9, 3, 1); R(g, '#f4fcff', 7, 9, 3, 1); R(g, '#f4fcff', 11, 9, 2, 1); } }, 250);
ddDef('ZB_ARMOR', (g) => { ccSh(g, 2, 23, 12); const B = ramp('#4a4e60'); ccL(g, (q) => { ddLeg(q, 7, 17, 6, CCT.wd); ddPot(q, 8, 23, [8, 10], CCT.wd); ddPot(q, 8, 9, [8, 10, 10, 10, 8, 8, 10, 12], B); }); ccL(g, (q) => { ddBall(q, 3, 10, 2, 2, B); ddBall(q, 13, 10, 2, 2, B); }); ccL(g, (q) => { ddPot(q, 8, 3, [6, 8, 10, 10], B); R(q, DDT.br[3], 3, 6, 10, 1); ddBall(q, 8, 2, 1.5, 1.5, CCT.rd); }); ddBall(g, 8, 11.5, 1.6, 1.6, DDT.br); R(g, DDT.tl[3], 4, 14, 8, 1); });
ddDef('ZB_GRAIN', (g, v) => { ccSh(g, 1, 16, 14); const s = (x, y) => { ccL(g, (q) => ddSack(q, x, y, 7, 7, DDT.sk)); R(g, '#3a3e50', x - 1, y - 5, 2, 2); }; if (v) s(8, 10.0 | 0); s(4.5, 18); s(11.5, 18); });
ddDef('ZB_BOARD', (g) => ddBoard(g, ramp('#5a5668'), 4, 14, 23, (g) => ddPaper(g, 3, 6, 10, 11, 1), DDT.wt));
ddDef('ZD_DESK', (g) => ddDesk(g, 8, 15, CCT.wd, (q) => { ddPaper(q, 1, 6, 6, 6, 1); ddPaper(q, 7, 7, 4, 4, 0); R(q, DDT.ink[2], 11, 9, 3, 2); R(q, DDT.br[3], 11, 5, 4, 1); R(q, DDT.wh[3], 12, 3, 1, 5); R(q, DDT.wh[3], 14, 4, 1, 4); }));
ddDef('ZD_SHELF', (g, v) => { ddShelfBody(g, 1, 1, 14, 25, DDT.wb, 4, 6); for (let r = 0; r < 4; r++) { const y = 3 + r * 6; for (let i = 0; i < 4; i++) { const k = h2(i, r + v * 7, 3923), T = k < .4 ? CCT.cl : k < .65 ? DDT.tl : k < .85 ? CCT.rd : DDT.nb, x = 2 + i * 3; if (k < .4) { ddBall(g, x + 1.5, y + 2.5, 1.5, 1.5, T); R(g, T[0], x + 1, y + 2, 1, 1); } else { ddRoll(g, x, y + (k > .75 ? 1 : 0), 4 - (k > .75 ? 1 : 0), T); R(g, DDT.yl[3], x, y + 2, 2, 1); } } } });
ddDef('ZD_MAT', (g) => { ccSh(g, 2, 9, 12); ccL(g, (q) => { ddBall(q, 8, 6.8, 6.6, 4, DDT.st); }); ddBall(g, 8, 6, 4.4, 2.2, DDT.tl); ddBall(g, 8, 5.7, 2, 1, DDT.yl); for (const [x, y] of [[3, 8], [6, 9], [10, 9], [13, 7]]) R(g, DDT.st[1], x, y, 1, 1); });
ddDef('ZD_CENSER', (g, v, f) => ddCenser(g, 11, 20, DDT.cd, f, 3), 420);
ddDef('ZD_LANTERN', (g, v, f) => { ccSh(g, 3, 23, 10); const S = CCT.st; ccL(g, (q) => { ddPot(q, 8, 15, [6, 4, 4, 4, 4, 4, 6, 10, 12], S); ddBox(q, 3, 7, 10, 7, S); ddPot(q, 8, 14, [12], S); }); R(g, OUT, 5, 8, 6, 5); R(g, f & 1 ? '#ffd878' : '#f8b850', 5, 8, 6, 5); R(g, '#fff4c0', 7, 9, 2, 3); ccL(g, (q) => { ddPot(q, 8, 3, [6, 10, 14, 16], S); R(q, S[4], 2, 5, 7, 1); ddBall(q, 8, 2, 1.8, 1.7, S); }); R(g, DDT.gn[3], 11, 5, 3, 1); }, 420);
ddDef('ZD_BOARD', (g) => ddBoard(g, ramp('#4e4a5c'), 4, 13, 23, (g) => { for (let i = 0; i < 4; i++) R(g, CCT.cl[4], 3, 7 + i * 2, 7 - (i & 1) * 2, 1); ccL(g, (q) => { ddBall(q, 12, 14, 1.8, 1.8, DDT.tl); }); R(g, DDT.br[3], 2, 6, 12, 1); }, DDT.tl));
// 鎮南
ddDef('ZN2_LPOST', (g, v, f) => { ccSh(g, 4, 29, 8); const D = DDT.dl; ccL(g, (q) => { ddLeg(q, 7, 3, 26, D); ccLog(q, 0, 3, 16, 2, D); ddPot(q, 8, 28, [6, 8], CCT.st); ddBall(q, 8, 2, 1.6, 1.6, DDT.br); }); for (const [i, x] of [[0, 3], [1, 13]]) { if (v) ddLantern(g, x, 7, 6, 8, CCT.rd, f + i); else { ccL(g, (q) => { ddBall(q, x, 11, 3, 4, CCT.rd); R(q, DDT.br[2], x - 1, 6, 2, 1); R(q, DDT.br[1], x - 1, 15, 2, 1); }); R(g, DDT.br[2], x - 1, 16, 1, 2); } } }, 400);
ddDef('ZN2_PORRIDGE', (g, v, f) => ddKiln(g, 7, 19, CCT.st, f, '#fbf4e0', 1), 300);
ddDef('ZN2_RACK', (g) => { ddFrame(g, 5, 23, DDT.lq, [21]); ccL(g, (q) => { for (const x of [3, 7, 11]) { R(q, DDT.wh[3], x, 10, 1, 13); R(q, DDT.wh[1], x + 1, 10, 1, 13); ddBox(q, x - 1, 3, 4, 7, CCT.rd, 0); R(q, DDT.yl[3], x - 1, 5, 4, 1); R(q, CCT.cl[4], x, 1, 1, 2); } }); });
ddDef('ZN2_DRUM', (g) => { ddFrame(g, 3, 23, CCT.rd, [22]); ccL(g, (q) => { ddBall(q, 8, 12, 6.6, 7, CCT.rd); ddBall(q, 8, 12, 4.8, 5.2, CCT.cl); }); ddBall(g, 8, 12, 2.2, 2.2, CCT.rd); R(g, DDT.yl[4], 7, 11, 2, 2); for (const [x, y] of [[3, 7], [12, 7], [2, 12], [13, 12], [3, 16], [12, 16]]) R(g, DDT.yl[4], x, y, 1, 1); ccL(g, (q) => { for (let i = 0; i < 4; i++) R(q, DDT.wh[3], 11 + (i >> 1), 1 + i, 2, 1); }); });
ddDef('ZN2_SHRINE', (g, v, f) => { ccSh(g, 1, 25, 14); const L = CCT.rd; ccL(g, (q) => { ddBox(q, 1, 5, 14, 21, L); R(q, DDT.yl[3], 2, 23, 12, 1); }); ccL(g, (q) => { R(q, DDT.br[4], 2, 1, 12, 1); R(q, DDT.br[3], 1, 2, 14, 1); R(q, DDT.br[1], 0, 3, 16, 2); }); ccArch(g, 2, 6, 12, 13, '#3a1c28'); [[4.5, 12, DDT.jd], [11.5, 12, DDT.bl], [8, 9, DDT.yl], [6, 15.5, DDT.pk], [10, 15.5, DDT.og]].forEach(([x, y, T]) => { ddPot(g, x, y, [2, 4, 4], T); ddBall(g, x, y - 1, 1.5, 1.4, DDT.wt); }); R(g, L[3], 2, 18, 12, 1); ccL(g, (q) => { ddPot(q, 8, 19, [6, 6, 4], DDT.br); }); R(g, f & 1 ? '#ffe08a' : '#ff8a3c', 7, 17, 1, 1); R(g, f & 1 ? '#ff8a3c' : '#ffe08a', 9, 17, 1, 1); }, 480);
ddDef('ZN2_KEG', (g) => { ddKeg(g, 17, 15, DDT.lq); ccL(g, (q) => ddBox(q, 5, 7, 6, 6, CCT.cl, 1)); ddFlm(g, 8, 12, 0); });
ddDef('ZN2_TARGET', (g, v, f) => { ccSh(g, 3, 25, 10); ccL(g, (q) => { ddLeg(q, 3, 12, 15, DDT.wb); ddLeg(q, 11, 12, 15, DDT.wb); }); if (!v) { ddBull(g, 8, 10, 6.8); return; } ccL(g, (q) => ddBall(q, 8, 10, 6.8, 6.8, ramp('#6a5a52'))); ddBall(g, 8, 10, 4.6, 4.6, ramp('#3e343c')); R(g, OUT, 6, 8, 4, 4); for (const [x, y] of f & 1 ? [[4, 9], [10, 13]] : [[5, 13], [11, 8]]) { R(g, '#ff8a3c', x, y, 2, 1); R(g, '#ffd878', x, y - 1, 1, 1); } ccWisp(g, 6, 4, f); ccWisp(g, 10, 4, f + 2); }, 360);
// 鎮西
ddDef('ZX_CENSER', (g, v, f) => ddCenser(g, 14, 24, DDT.br, f, 5), 420);
ddDef('ZX_GRUEL', (g, v, f) => ddKiln(g, 8, 21, DDT.sn, f, '#fbf4e0', 1), 300);
ddDef('ZX_ZAO', (g, v, f) => ddKiln(g, 7, 19, DDT.py, f, '#c8e0e0', 1), 300);
ddDef('ZX_LINE', (g, v, f) => { ccSh(g, 0, 23, 16); ccL(g, (q) => { for (const x of [0, 14]) ddLeg(q, x, 3, 21, DDT.sk); }); R(g, CCT.cl[3], 2, 6, 12, 1); const C = v ? [ramp('#8a7458'), ramp('#7a7068'), ramp('#a08a62')] : [DDT.bl, CCT.cl, CCT.rd], d = f & 1; ccL(g, (q) => { [[1, 4, 8], [6, 4, 11], [11, 4, 8]].forEach(([x, w, h], i) => { const s = (i + d) % 2 ? 1 : 0; for (let y = 0; y < h; y++) { const a = x + (y > 4 ? s : 0) - (i === 2 ? 1 : 0); R(q, C[i][3], a, 7 + y, 1, 1); R(q, C[i][2], a + 1, 7 + y, w - 2, 1); R(q, C[i][1], a + w - 1, 7 + y, 1, 1); } }); }); for (const x of [2, 7, 11]) R(g, DDT.wh[4], x, 5, 1, 2); if (v) { R(g, C[2][4], 2, 11, 2, 2); R(g, C[0][4], 7, 13, 2, 2); } }, 560);
ddDef('ZX_MEDCAB', (g) => ddMedCab(g, 30, DDT.dl, DDT.wb, [DDT.yl[4], '#fff4d8']));
ddDef('ZX_DRYRACK', (g) => { ddFrame(g, 4, 25, DDT.gn, [25]); for (const [y, T] of [[6, DDT.gn], [13, DDT.og], [20, DDT.pu]]) { ccL(g, (q) => { ddBall(q, 8, y + 2, 7, 2.6, DDT.st); }); for (let i = 0; i < 4; i++) ddBall(g, 4.2 + i * 2.6, y + 1.4 + (i & 1) * .8, 1.4, 1.1, T); } });
ddDef('ZX_STALL', (g, v, f) => { g.translate(0, -1); ddStall(g, ['#4a6a9a', '#7a8a4a', '#b8483a'][v], '#f1ead8', DDT.wb, (q) => { if (v === 0) for (const [x, T] of [[2, DDT.bl], [6, CCT.rd], [10, DDT.yl]]) { ccLog(q, x, 11, 4, 2, T); ccLog(q, x, 13, 4, 3, T); } if (v === 1) { ddWeave(q, 1, 11, 6, 5, DDT.st, 1); ddBowl(q, 9, 13, DDT.wt, DDT.bl[2]); ddPot(q, 11.5, 11, [4, 3], DDT.wt); } if (v === 2) { ddPot(q, 8, 9, [6, 10, 10, 10, 10, 10, 10], DDT.wh); R(q, DDT.wh[1], 3, 12, 10, 1); } }); if (v === 2) { ccWisp(g, 5, 10, f); ccWisp(g, 11, 10, f + 2); } }, 340);
ddDef('ZX_IDOL', (g) => { ccSh(g, 1, 31, 14); ccL(g, (q) => { ddBox(q, 1, 24, 14, 9, CCT.rd); R(q, CCT.rd[4], 2, 24, 12, 1); R(q, DDT.yl[3], 2, 27, 12, 1); }); ccL(g, (q) => { ddPot(q, 8, 13, [8, 10, 12, 12, 12, 12, 12, 12, 14, 14, 14], CCT.rd); R(q, DDT.yl[3], 4, 19, 8, 1); }); ccL(g, (q) => { ddBall(q, 8, 8.6, 4.8, 4.8, DDT.wh); R(q, '#4a3a38', 4, 3, 8, 2); ddBall(q, 8, 3, 2, 2, DDT.br); }); R(g, OUT, 6, 8, 1, 1); R(g, OUT, 9, 8, 1, 1); R(g, '#e8806a', 4, 10, 1, 1); R(g, '#e8806a', 11, 10, 1, 1); R(g, '#a8503a', 7, 11, 2, 1); ccL(g, (q) => { for (const x of [6, 8, 10]) { R(q, DDT.yl[4], x, 14, 1, 2); R(q, DDT.yl[2], x, 16, 1, 3); } }); });
ddDef('ZX_NOTICE', (g) => ddBoard(g, DDT.wb, 5, 14, 27, (g) => { ddPaper(g, 3, 7, 10, 11, 1); }, CCT.dk));
// 遠行榜、報名榜
ddDef('YX_BOARD', (g, v) => {
  if (v) ccL(g, (q) => { R(q, CCT.wd[2], 1, 1, 1, 5); R(q, DDT.yl[4], 2, 1, 4, 1); R(q, DDT.yl[3], 2, 2, 3, 2); }); g.translate(0, 5);
  ddBoard(g, DDT.wb, 2, 14, 23, (g) => { ddPaper(g, 2, 4, 5, 6, 0); ddPaper(g, 8, 4, 5, 5, 1); ddPaper(g, 4, 11, 7, 4, 0); for (const [x, y] of [[4, 4], [10, 4], [7, 11]]) R(g, DDT.tl[2], x, y, 1, 1); }, DDT.tl);
  ccL(g, (q) => { for (let i = 0; i < 20; i++) R(q, i % 5 ? DDT.wh[3] : DDT.wh[1], 14 - (i >> 4), 5 + i, 1, 1); ddBall(q, 13.4, 3, 1.4, 1.4, DDT.yl); ddBall(q, 13.4, 6, 2, 2, DDT.yl); }); ccL(g, (q) => { for (const x of [5, 9]) ddPot(q, x + .5, 19, [2, 3, 3, 3], DDT.st); });
});
ddDef('TBOARD', (g, v) => ddBoard(g, DDT.wb, 2, 15, 23, (g) => { ccL(g, (q) => ddBox(q, 2, 5, 6, 10, CCT.rd, 0), CCT.rd[0]); R(g, DDT.yl[4], 4, 6, 2, 1); if (!v) { R(g, OUT, 2, 9, 6, 2); R(g, CCT.ws[3], 3, 9, 4, 1); R(g, OUT, 4, 11, 2, 1); R(g, OUT, 3, 12, 4, 1); } else for (let i = 0; i < 5; i++) { R(g, '#f4fafe', 2 + i, 8 + i, 1, 1); R(g, '#f4fafe', 7 - i, 8 + i, 1, 1); } ddPaper(g, 9, 5, 5, 10, 0); }, CCT.rd));
// 百工展、奇肱的陳列台
const ddGear = (g, cx, cy, r, f, T) => { ccL(g, (q) => { for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + (f % 2) * Math.PI / 6; R(q, T[2], Math.floor(cx + Math.cos(a) * r), Math.floor(cy + Math.sin(a) * r), 1, 1); } ddBall(q, cx, cy, r - .4, r - .4, T); }); R(g, OUT, cx - .5 | 0, cy - .5 | 0, 1, 1); };
ddDef('HWX_EXPO', (g, v, f) => { const d = f & 1; ddStall(g, ['#d84a3a', '#4a9a8a', '#4a6aa8', '#e0a868', '#8a78b8'][v], '#f1ead8', DDT.wh, (q) => {
  if (v === 0) { ddBall(q, 8, 13, 3.4, 2.6, DDT.cu); ddBall(q, 11, 11, 1.9, 1.8, DDT.cu); R(q, DDT.br[4], 13, 11, 1, 1); R(q, CCT.cl[4], 5, d ? 10 : 12, 4, 1); R(q, CCT.cl[3], 4, d ? 9 : 13, 4, 1); }
  if (v === 1) { ddPot(q, 8, 13, [6, 6, 6], DDT.cu); ddBall(q, 8, 11.4, 2.6, 2.4, DDT.br); R(q, OUT, 7, 11, 1, 1); R(q, OUT, 9, 11, 1, 1); R(q, DDT.cu[3], d ? 12 : 3, 12, 1, 3); }
  if (v === 2) { ddPot(q, 6, 11, [5, 6, 6, 6, 5], DDT.tl); ccLog(q, 9, 11, 4, 2, DDT.cu); R(q, '#a8ecf8', 13, 12 + d, 1, 2); R(q, DDT.gn[3], 11, 15, 3, 1); }
  if (v === 3) { ddBox(q, 3, 11 + d, 9, 5 - d, DDT.po); R(q, DDT.po[4], 4, 13, 7, 1); R(q, DDT.br[4], 12, 12, 2, 1); }
  if (v === 4) { ddBall(q, 8, 14, 4.4, 2.2, DDT.pu); ddBall(q, 8, 11.4 - d * .6, 4.2, 1.9, DDT.pu); R(q, '#fffaf4', 7, 13, 2, 1); }
}); if (v === 3) R(g, '#fff4c0', 13, 10 - d, 1, 2); });
ddDef('QG_DISPLAY', (g, v, f) => {
  ccSh(g, 2, 21, 12); const d = f & 1; ccL(g, (q) => { ddPot(q, 8, 14, [12, 10, 10, 10, 10, 10, 12, 12], DDT.wt); R(q, DDT.br[3], 3, 17, 10, 1); });
  if (v === 0) { ccL(g, (q) => { ddBall(q, 7, 9.5 - d, 3.6, 2.9, DDT.cu); ddBall(q, 10.6, 6.6 - d, 2.2, 2.1, DDT.cu); R(q, DDT.br[4], 13, 6 - d, 1, 1); R(q, CCT.cl[4], 3, (d ? 4 : 9) - d, 5, 2); }); R(g, OUT, 11, 6 - d, 1, 1); }
  if (v === 1) { ccL(g, (q) => { ccLog(q, 3, 10, 11, 3, DDT.wb); for (let i = 0; i < 9; i++) R(q, CCT.ws[3], 3 + Math.round(Math.abs(i - 4) * .5), 4 + i, 1, 1); R(q, CCT.ws[4], 3, 8, 9, 1); R(q, DDT.br[3], 10, 12, 2, 2); }); }
  if (v === 2) { ddGear(g, 8, 10.5, 3.4, f, DDT.br); ddGear(g, 8, 4.5, 2.6, f + 1, DDT.tl); }
  if (v === 3) { ccL(g, (q) => { R(q, CCT.cl[4], d ? 3 : 1, 4, d ? 10 : 14, 1); R(q, CCT.cl[2], d ? 3 : 1, 5, d ? 10 : 14, 1); R(q, DDT.br[2], 7, 5, 1, 4); ddBox(q, 3, 8, 10, 4, DDT.wb); }); ccL(g, (q) => { for (const x of [5, 11]) ddBall(q, x, 12.5, 1.6, 1.6, DDT.br); }); }
});
const DD_FLA = [['#c8483a', '#e8c46a'], ['#5a9a52', '#e4e08a'], ['#a06a3c', '#e0b880'], ['#4a4658', '#f1ead8'], ['#4a78a8', '#f1ead8'], ['#d8a83c', '#f4e8c0'], ['#7a7080', '#d8d0c4'], ['#96483a', '#e4bc68']];
// 別的節慶自己的攤：棚色與貨照攤號（fest_local.js 的 FL_STALL 用 OVAR 當第幾攤）；沒登記的號碼照 0–7 輪。加新的攤：這裡加一筆、art_festloc.js 的變體數跟著加
const EF_FLA = { 10: ['#4a5a6e', '#e8dcc0'], 11: ['#c8603a', '#f4e4bc'], 12: ['#4a90b8', '#eef6fa'], 13: ['#3a7a9a', '#c8e4ee'], 15: ['#d8483a', '#fbf4e2'], 16: ['#4a3a44', '#f08a34'], 17: ['#e8b848', '#fdf6dc'], 20: ['#d8483a', '#f6cc50'], 21: ['#a8383a', '#f4e8d0'], 22: ['#4a86c0', '#fbf4e2'], 30: ['#5a5470', '#f4ecd4'], 31: ['#6a5488', '#c8b8dc'], 32: ['#4a4658', '#e8b84c'] };
const efMiniPot = (q, T, c) => { ddPot(q, 8, 11, [11, 11, 10, 8], T); R(q, c, 4, 11, 8, 1); R(q, T[3], 1, 12, 2, 1); R(q, T[1], 13, 12, 2, 1); };
const EF_FLG = {
  10: (q) => { for (const [x, y] of [[2, 13.6], [6, 13.6], [10, 13.6], [14, 13.6], [4, 11], [8, 11], [12, 11]]) { ddBall(q, x, y, 2.1, 1.7, DDT.wh); R(q, DDT.wh[1], Math.round(x) - 1, Math.round(y) - 1, 1, 1); } },
  11: (q) => { efMiniPot(q, CCT.ir, '#f8ecc8'); R(q, CCT.bn[4], 5, 10, 4, 1); R(q, '#6cae62', 10, 11, 1, 1); },
  12: (q) => { efMiniPot(q, CCT.sl, '#d8f0ec'); R(q, '#7ab0c8', 6, 9, 3, 2); R(q, '#7ab0c8', 9, 8, 1, 2); R(q, '#6cae62', 4, 11, 1, 1); },
  13: (q) => { for (const x of [1, 6, 11]) ddBowl(q, x, 13, x === 6 ? DDT.lq : DDT.bl, '#f0dca8'); ddPot(q, 8, 9, [5, 6, 5], CCT.ir); },
  15: (q) => { for (const x of [2, 9]) { R(q, '#fbf4e2', x, 9, 1, 2); R(q, '#fbf4e2', x + 4, 9, 1, 2); ddBox(q, x, 10, 5, 5, DB_CL.wht); R(q, '#e0503c', x, 13, 1, 1); R(q, '#e0503c', x + 4, 13, 1, 1); R(q, '#e0503c', x + 2, 10, 1, 1); R(q, OUT, x + 1, 12, 1, 1); R(q, OUT, x + 3, 12, 1, 1); } },
  16: (q) => { for (const x of [4, 12]) { ddBall(q, x, 13.4, 2.6, 2.2, DDT.og); R(q, '#d8402a', x - 1, 12, 1, 2); R(q, '#d8402a', x, 13, 1, 1); } for (const x of [7, 9]) { R(q, CCT.rd[2], x, 9, 1, 7); R(q, '#ffc850', x, 8, 1, 1); } },
  17: (q) => { for (const [x, y] of [[4, 12.4], [11.6, 12.4]]) { ddBall(q, x, y, 3, 3, DDT.yl); ddBall(q, x, y, 1.4, 1.4, CCT.rd); } },
  20: (q) => { for (const x of [1, 6, 11]) { ddPot(q, x + 2, 13, [5, 5, 3], DDT.bl); ddBall(q, x + 1.2, 12.4, 1.2, 1.2, DDT.wt); ddBall(q, x + 3, 12.4, 1.2, 1.2, DDT.wt); } },
  21: (q) => { for (const x of [2, 6]) { R(q, CCT.rd[3], x, 10, 1, 6); R(q, CCT.rd[2], x + 1, 10, 1, 6); R(q, '#ffc850', x, 8, 1, 2); } for (let i = 0; i < 4; i++) R(q, i % 2 ? '#d8a060' : '#b8683c', 9 + i, 9 + (i % 2), 1, 7); R(q, CCT.gd[4], 9, 12, 4, 1); ddBall(q, 14.4, 14.4, 1.4, 1.4, DDT.pk); },
  22: (q) => { R(q, CCT.ir[3], 1, 14, 14, 1); R(q, CCT.ir[1], 2, 15, 12, 1); for (const x of [4, 8, 12]) { ddBall(q, x, 12.6, 2.1, 1.8, DDT.br); R(q, '#f08060', x - 1, 12, 2, 1); R(q, '#f08060', x + 1, 11, 1, 1); } },
  30: (q) => { for (const x of [3, 8, 13]) { ddPot(q, x, 12, [3, 4, 4, 4], DDT.wt); R(q, '#ffb84a', x - 1, 13, 2, 2); R(q, '#fff2b0', x - 1, 14, 1, 1); } },
  31: (q) => { for (const x of [4, 12]) ddSack(q, x, 16, 6, 5, DDT.st); },
  32: (q) => { for (const x of [3, 13]) ddSack(q, x, 16, 5, 4, DDT.st, '#8a5a9a'); }
};
function efFlStall(g, v) {
  ddStall(g, EF_FLA[v][0], EF_FLA[v][1], DDT.wb, EF_FLG[v]);
  if (v > 10 && v < 14) for (const x of [6, 10]) { R(g, 'rgba(255,255,255,.75)', x, 9, 1, 1); R(g, 'rgba(255,255,255,.55)', x + 1, 8, 1, 1); }
  if (v === 31 || v === 32) ddCrow(g, 6, 11 - (v === 32 ? 1 : 0), v & 1);
  if (v === 20) ddLantern(g, 8, 2, 7, 6, CCT.rd, 1);
}
ddDef('FL_STALL', (g, v) => EF_FLA[v] ? efFlStall(g, v) : ddStall(g, DD_FLA[v %= 8][0], DD_FLA[v][1], DDT.wb, (q) => {
  if (v === 0) for (const x of [3, 7, 11]) { ddBall(q, x + .5, 14, 2, 2, DDT.wh); R(q, DDT.wh[1], x, 13, 1, 1); R(q, CCT.cl[4], x + 1, 14, 1, 1); }
  if (v === 1) for (const [x, T] of [[3, DDT.gn], [7, DDT.pk], [11, DDT.yl]]) { ddBall(q, x + 1, 13.8, 1.9, 2, T); R(q, CCT.rd[3], x, 11, 2, 1); }
  if (v === 2) { ddBox(q, 2, 13, 12, 3, DDT.wh); for (const x of [3, 6, 9]) ddBall(q, x + 1.5, 12.8, 1.8, 1.5, DDT.po); }
  if (v === 3) for (const [x, T] of [[2, CCT.rd], [6, DDT.yl], [10, DDT.bl]]) { R(q, DDT.wh[3], x, 9, 1, 7); R(q, T[3], x + 1, 9, 3, 2); R(q, T[2], x + 1, 11, 2, 1); }
  if (v === 4) for (const x of [1, 6, 11]) { ddBall(q, x + 1.8, 12.4, 2, 1.5, DDT.wt); ddWeave(q, x, 13, 4, 3, DDT.st, 0); }
  if (v === 5) { ddBall(q, 5, 13.6, 3, 2.4, DDT.wt); ddBall(q, 7, 11, 1.6, 1.6, DDT.wt); R(q, CCT.rd[3], 6, 9, 2, 1); R(q, DDT.yl[3], 9, 11, 1, 1); ddBowl(q, 10, 13, DDT.bl, '#c8ecf6'); }
  if (v === 6) for (const x of [3, 7, 11]) { for (const i of [0, 1]) R(q, CCT.rd[3], x + i, 9 + i, 1, 4); ddPot(q, x + 1, 12, [4, 4, 4, 4], DDT.gn); }
  if (v === 7) for (const x of [4, 11]) { ddPot(q, x + .5, 10, [4, 5, 6, 6, 6, 4], DDT.po); R(q, CCT.rd[3], x - 1, 9, 3, 2); }
}));
ddDef('YU_STALL', (g, v, f) => { ddStall(g, v ? '#dca83c' : '#4a78b8', '#f4ecd8', DDT.wb, (q) => { if (!v) { for (const x of [2, 7]) { ddPot(q, x + 1.5, 12, [4, 4, 4, 4], DDT.py); R(q, DDT.pk[3], x, 11, 2, 1); R(q, DDT.pk[2], x + 2, 10, 1, 2); } ddBowl(q, 10, 13, DDT.wt, CCT.rd[3]); } else { for (const x of [2, 5]) { R(q, DDT.wh[3], x + 1, 9, 1, 7); ddBall(q, x + 1.4, 12, 1.6, 2.4, DDT.og); } ddPot(q, 11, 12, [7, 7, 7, 5], CCT.ir); R(q, '#f0c878', 8, 12, 6, 1); } }); if (v) { ccWisp(g, 9, 11, f); ccWisp(g, 12, 11, f + 2); } }, 340);

/* ---------- V2-7F 掃尾：野外的樹石崖、柵欄與欄杆、各區擺得多的小件 ---------- */
// 圓石一塊：b 是 [cx, cy, rx, ry]，每塊自己一圈外框；moss 頂上一撮苔的顏色
const efRocks = (g, bs, T, moss) => { for (const [x, y, a, b] of bs) { ccL(g, (q) => { ddBall(q, x, y, a, b, T); if (a > 3.5) { R(q, T[1], Math.round(x), Math.round(y - b * .1), Math.max(2, a * .5 | 0), 1); R(q, T[1], Math.round(x + a * .4), Math.round(y - b * .1) + 1, 1, 2); } }); if (moss) { const X = Math.round(x - a * .5), Y = Math.round(y - b) + 1; R(g, moss[1], X, Y, Math.max(2, a * .8 | 0), 1); R(g, moss[0], X + 1, Y + 1, Math.max(1, a * .5 | 0), 1); } } };
const EF_MOSS = ['#4a7a4a', '#7ab860'];
// 連成一片的崖面：一層一層圓鼓鼓的岩，波紋每 16 像素一輪，左右接得起來
function efStrata(g, T, v, top, gap, lip) {
  const H = g.canvas.height, wv = (x, k) => Math.sin(x / 16 * Math.PI * 2 + k * 2.1) * 1.3 + Math.sin(x / 8 * Math.PI * 2 + k) * .6;
  for (let x = 0; x < 16; x++) {
    const t0 = top + Math.round(wv(x, 0) * .8);
    for (let y = t0; y < H; y++) { let k = 0, e = t0; for (let i = 1; i < 6; i++) { const b = top + i * gap + Math.round(wv(x, i)); if (y >= b) { k = i; e = b; } } const n = top + (k + 1) * gap + Math.round(wv(x, k + 1)) - y, u = (x + v * 5 + k * 7) % 16; R(g, y === e ? T[0] : y === e + 1 ? (k ? T[3] : T[4]) : y === e + 2 && u < 9 ? T[3] : n < 3 ? T[1] : T[2], x, y, 1, 1); }
    R(g, OUT, x, t0, 1, 1); if (lip) { R(g, lip[1], x, t0 + 1, 1, 1); if (x % 3) R(g, lip[0], x, t0 + 2, 1, 1); }
  }
  for (let i = 0; i < 3; i++) { const x = (3 + v * 5 + i * 6) % 15, y = top + 3 + i * gap + (h2(i, v, 711) * 2 | 0); R(g, T[0], x, y, 1, 3); R(g, T[4], x + 1, y, 1, 2); }
}
// 木樁一根（寬 4、左緣是外框）：削尖的頭露出淺色的木心
function efPale(g, x, top, by, T, round) { R(g, OUT, x, top, 5, by - top + 1); R(g, T[3], x + 1, top, 1, by - top); R(g, T[2], x + 2, top, 1, by - top); R(g, T[1], x + 3, top, 1, by - top); R(g, T[4], x + 1, top, 1, 2); if (round) { R(g, OUT, x + 1, top - 1, 3, 1); R(g, T[4], x + 1, top, 2, 1); } else { R(g, OUT, x + 1, top - 2, 3, 2); R(g, OUT, x + 2, top - 3, 1, 1); R(g, DDT.wh[4], x + 2, top - 2, 1, 1); R(g, DDT.wh[3], x + 1, top - 1, 2, 1); R(g, DDT.wh[1], x + 3, top - 1, 1, 1); } }
const efBar = (g, y, T, h = 2) => { R(g, OUT, 0, y - 1, 16, h + 2); R(g, T[3], 0, y, 16, 1); R(g, T[1], 0, y + 1, 16, h - 1); };
const efCord = (g, y) => { for (let x = 1; x < 16; x += 4) { R(g, DDT.st[3], x, y - 1, 2, 4); R(g, DDT.st[1], x + 1, y + 1, 1, 2); } };
// 直直一根的柱（欄杆直的那一段、柱頭）：貼著畫布上下緣的不收邊，接得起來
const efStem = (g, x, y, w, h, T, bands = [], B = CCT.ir) => ccL(g, (q) => { ccCyl(q, x, y, w, h, T); for (const b of bands) { R(q, B[3], x - 1, b, w + 2, 1); R(q, B[1], x - 1, b + 1, w + 2, 1); } });
// 小樹：樹幹、一團一團的樹冠；C 四階（暗到亮）
const efTree = (g, x, y, w, h, L, C, s) => { ccSh(g, Math.max(0, x - 4), y + h, w + 8); dcTrunk(g, x, y, w, h); dcCrown(g, g.canvas.width, y + 3, L, C, s); };
const efBerries = (g, P, c) => { for (const [x, y] of P) { R(g, c[0], x, y, 3, 2); R(g, c[0], x + 1, y + 2, 1, 1); R(g, c[1], x, y, 2, 2); R(g, c[2], x, y, 1, 1); } };
const EF_GRN = [['#2e6a3c', '#418448', '#5da352', '#8cc866'], ['#2a5a4a', '#387650', '#4e925a', '#7cb86c']], EF_BARE = ramp('#86705e');
// 光禿的小樹：兩根大枝、幾根小枝
function efBare(g, W, H, m, T, ember) {
  const X = (x) => (m ? W - 1 - x : x), c = W >> 1, L = (q, p, a, b) => dbLimb(q, p.map(([x, y]) => [X(x), y]), a, b, T); ccSh(g, 3, H - 3, W - 6);
  ccL(g, (q) => { L(q, [[c - 1, H * .5], [c - 5, H * .34], [c - 6, H * .16]], 3, 1); L(q, [[c - 4, H * .38], [c - 8, H * .3]], 1, 1); L(q, [[c + 1, H * .44], [c + 5, H * .28], [c + 5, H * .1]], 3, 1); L(q, [[c + 4, H * .32], [c + 8, H * .24]], 1, 1); L(q, [[c, H * .4], [c - 1, H * .2], [c + 1, H * .06]], 2, 1); L(q, [[c, H * .38], [c, H - 3]], 4, 5); L(q, [[c - 2, H - 4], [c - 4, H - 3]], 2, 1); L(q, [[c + 2, H - 4], [c + 4, H - 3]], 2, 1); });
  R(g, T[0], X(c) - 1, H * .6 | 0, 2, 3); if (ember) for (const [x, y] of [[c - 6, H * .16], [c + 5, H * .1], [c + 8, H * .24], [c, H * .72]]) { R(g, '#e8662a', X(Math.round(x)), Math.round(y), 1, 2); R(g, '#ffc860', X(Math.round(x)), Math.round(y), 1, 1); }
}
const efIce = ['#5c9cc0', '#8cc4dc', '#b8e0ee', '#dcf2f8', '#ffffff'];

/* 崖與石 */
ddDef('CLIFF', (g, v) => efStrata(g, ramp('#b0623f'), v, 3, 8));
ddDef('SLOPE', (g, v) => { efStrata(g, ramp('#94755a'), v, 4, 7); for (let x = v % 3; x < 16; x += 4) { const y = 2 + (h2(x, v, 158) * 2 | 0); R(g, '#8a9a52', x, y, 1, 3); R(g, '#b0b868', x + 1, y + 1, 1, 2); } });
ddDef('ZN2_CLIFF', (g, v) => { efStrata(g, ramp('#a84a30'), v, 3, 6); if (v === 2) { R(g, OUT, 9, 1, 5, 2); R(g, EF_MOSS[1], 10, 1, 3, 1); R(g, EF_MOSS[0], 9, 2, 5, 1); } });
ddDef('HYN_CLIFF', (g, v) => { efStrata(g, ramp('#56657e'), v, [7, 4, 9][v], 7); const t = [7, 4, 9][v]; ccDrift(g, 0, t - 1, 16, v); for (let x = 1 + v; x < 16; x += 5) R(g, CCT.ic[3], x, t + 3, 1, 2); });
ddDef('YZU_CLIFF', (g, v) => { efStrata(g, ramp('#5c4e5a'), v, [4, 2, 6][v], 7); if (v === 1) for (const [x, y, h] of [[6, 11, 3], [7, 13, 4], [9, 16, 3]]) { R(g, '#d8482a', x, y, 1, h); R(g, '#ffb040', x, y + 1, 1, 1); } });
ddDef('SW3_CLIFF', (g, v) => { const t = [5, 3, 7][v]; efStrata(g, ramp('#8a90a4'), v, t, 7); ccDrift(g, 0, t - 1, 16, v); if (v === 2) { R(g, '#c8ecf8', 11, 14, 2, 6); R(g, '#ffffff', 11, 14, 1, 5); } });
ddDef('GY2_CLIFF', (g, v) => { efStrata(g, ramp('#c8b48a'), v, [4, 2, 6][v], 7, v === 1 && EF_MOSS); });
ddDef('DH_BROCK', (g, v) => { ccSh(g, 1, 14, 14); const b = [[[8, 9.4, 6.6, 4.8]], [[10.6, 11, 4.4, 3], [5.6, 10.6, 5, 3.6]], [[8, 8.6, 5.4, 5.6]]][v]; efRocks(g, b, ramp('#4e5062')); for (const [x, y, a, h] of b) ddBall(g, x - .4, y - h * .6, a * .78, h * .42, [CC_SNW[1], CC_SNW[2], CC_SNW[3], '#ffffff', '#ffffff']); });
ddDef('ZN2_REDROCK', (g, v) => { ccSh(g, 1, 14, 14); efRocks(g, [[[8, 9.4, 6.4, 5]], [[11, 11, 3.6, 3], [6.4, 9.6, 5, 4.6]], [[5, 11.4, 3.4, 2.8], [10, 10.6, 4.4, 3.8]]][v], ramp('#b2523a')); });
ddDef('YZU_BOULDER', (g, v) => { ccSh(g, 1, 14, 14); efRocks(g, [[[8, 9.4, 6.8, 5]], [[11, 11, 4, 3.2], [6, 9.4, 5, 4.8]], [[5, 11, 4, 3.4], [10, 10, 5, 4.4]]][v], ramp('#5a4e5a')); R(g, '#e8662a', 9 - v, 12, 2, 1); });
ddDef('ZY_ROCK', (g, v) => { ccSh(g, 1, 14, 14); efRocks(g, v ? [[11, 10.6, 4.2, 3.4], [6.4, 9.6, 5.4, 4.6]] : [[8, 9.6, 6.8, 4.8]], ramp('#a09a90'), v && EF_MOSS); });
const efReef = (g, v, T, foam) => { R(g, 'rgba(236,250,250,.55)', 1, 13, 14, 2); efRocks(g, v ? [[11, 7, 3.6, 4], [7.4, 10, 6.2, 4.4]] : [[11.6, 10.4, 3.8, 3.6], [5.8, 9, 5, 5.2]], T); R(g, foam, 1, 13, 4, 1); R(g, foam, 8, 14, 5, 1); R(g, foam, 14, 12, 2, 1); };
ddDef('SS3_ROCK', (g, v) => efReef(g, v, ramp('#b8c4c4'), '#ffffff'));
ddDef('QG_ROCK', (g, v) => efReef(g, v, ramp('#5a7480'), '#eaf6f4'));
ddDef('ZB_SNOWPILE', (g, v) => { const T = ['#9ab4cc', '#c4d8e6', '#e2edf4', '#f8fcfe', '#ffffff']; R(g, 'rgba(40,60,90,.2)', 1, 10, 14, 2); ccL(g, (q) => { for (const [x, y, a, b] of [[[8, 7.4, 6, 3.8], [3.6, 9, 3, 2]], [[6, 8, 4.6, 3], [11.6, 9, 3, 2]], [[9, 6.8, 5.4, 4.2], [4, 9, 3, 2]]][v]) ddBall(q, x, y, a, b, T); }, '#7a96b4'); if (v === 2) { R(g, OUT, 4, 3, 1, 5); R(g, CCT.wd[3], 5, 4, 1, 4); } });
/* 樹與草 */
ddDef('DEADTREE', (g, v) => efBare(g, 20, 30, v, EF_BARE));
ddDef('YZU_DEADTREE', (g, v) => efBare(g, 20, 30, v & 1, ramp(v === 2 ? '#4a3c42' : '#54444a'), 1));
ddDef('GY2_PINE', (g, v) => {   // 矮松：斜斜的幹，三層雲片一樣的松冠
  const C = [['#28583a', '#38744a', '#4e9058', '#7ab86c'], ['#245048', '#326a58', '#468668', '#70ac80'], ['#3a5c34', '#4e7840', '#6a944e', '#98b866']][v]; ccSh(g, 4, 23, 14); dcTrunk(g, 9, 14, 3, 10);
  dcCrown(g, 22, 20, [[6, 15, 4], [15.5, 15.6, 4], [11, 14, 5]], C, v); dcCrown(g, 22, 16, [[8, 9.6, 3.6], [15.6, 9.8, 3.8], [12, 8.6, 4]], C, v + 3); dcCrown(g, 22, 10, [[13, 4.6, 4]], C, v + 6);
  if (SEASON === 3) for (const [x, y, w] of [[11, 1, 4], [7, 6, 5], [14, 7, 4], [4, 12, 5], [14, 12, 4]]) { R(g, '#ffffff', x, y, w, 1); R(g, '#cfdce6', x + 1, y + 1, w - 1, 1); }
});
ddDef('SW3_PINE', (g, v) => {
  const C = [['#28504a', '#366a58', '#4a8668', '#74a880'], ['#264a54', '#346464', '#488074', '#74a490'], ['#345240', '#446c50', '#5c8860', '#88ac78']][v]; ccSh(g, 4, 19, 12); dcTrunk(g, 9, 12, 3, 8);
  dcCrown(g, 20, 17, [[5.4, 13, 3.6], [14.4, 13.4, 3.6], [10, 12, 4.4]], C, v); dcCrown(g, 20, 13, [[7.6, 8, 3.2], [13, 8, 3.4]], C, v + 3); dcCrown(g, 20, 9, [[10.6, 4.4, 3.8]], C, v + 6);
  for (const [x, y, w] of [[8, 1, 5], [5, 5, 4], [12, 5, 4], [3, 10, 5], [12, 10, 5]]) { R(g, '#ffffff', x, y, w, 1); R(g, '#cfdce8', x + 1, y + 1, w - 1, 1); }
});
ddDef('GY2_BIRCH', (g, v) => {   // 白樺：白幹一節一節的黑紋，圓圓的淺綠樹冠
  ccSh(g, 4, 31, 10); const S = SEASON;
  ccL(g, (q) => { ccCyl(q, 7, S === 3 ? 6 : 12, 4, 20 + (S === 3 ? 6 : 0), ['#a8a4b0', '#cfccd0', '#efece4', '#faf8f0', '#ffffff']); R(q, '#cfccd0', 6, 30, 6, 2); if (S === 3) { dbLimb(q, [[9, 14], [4, 8], [3, 4]], 2, 1, EF_BARE); dbLimb(q, [[9, 12], [14, 7], [15, 3]], 2, 1, EF_BARE); dbLimb(q, [[8, 8], [9, 2]], 2, 1, EF_BARE); } });
  for (let y = 16; y < 30; y += 4) { R(g, '#4a4252', y % 8 ? 7 : 9, y + v, 2, 1); } if (S === 3) return;
  dcCrown(g, 18, 20, v ? [[5, 12, 4.4], [13, 11.6, 4.4], [9, 6.4, 5.6], [9, 13.4, 5]] : [[5.4, 8.6, 4.6], [12.8, 9, 4.6], [9, 5.6, 5], [9, 13, 5.4]], S === 2 ? ['#a87420', '#d0a030', '#ecc848', '#fae890'] : ['#4a8a3a', '#66a846', '#8cc85a', '#bce484'], v + 40);
});
ddDef('ZN2_GUI', (g, v) => { efTree(g, 6, 18, 3, 9, v ? [[4.6, 12, 4], [11.4, 12, 4], [8, 6.4, 5.4], [8, 14, 5]] : [[4.6, 9, 4.2], [11.4, 9.4, 4.2], [8, 6, 5], [8, 13.4, 5.4]], EF_GRN[1], v + 50); for (const [x, y] of [[4, 6], [9, 4], [12, 9], [6, 11], [10, 14], [3, 12]]) { R(g, '#e8a030', x, y + 1, 3, 1); R(g, '#ffd860', x, y, 2, 1); R(g, '#fff4b0', x, y, 1, 1); } });
ddDef('QK_YAN', (g, v) => { efTree(g, 8, 16, 4, 10, v ? [[5, 12, 4.6], [15, 12, 4.6], [10, 6.6, 6], [10, 13.6, 5.4]] : [[5.4, 9, 5], [14.6, 9, 5], [10, 6, 5.4], [10, 13, 6]], EF_GRN[0], v + 60); efBerries(g, [[4, 8], [9, 4], [14, 8], [7, 12], [12, 13]], ['#7a2444', '#e0507c', '#ffb0c4']); });
ddDef('FSG_MULB', (g, v) => { if (SEASON === 3) return efBare(g, 16, 24, v, EF_BARE); efTree(g, 6, 13, 3, 9, v ? [[4.6, 8, 4], [11.4, 8, 4], [8, 5.6, 5], [8, 10, 4.6]] : [[4.4, 9.4, 3.8], [11.6, 9.4, 3.8], [8, 6, 5.4]], SEASON === 2 ? ['#a87420', '#d0a030', '#ecc848', '#fae890'] : ['#3a7a3c', '#52984a', '#72b858', '#a4d878'], v + 70); if (SEASON === 1 && v) efBerries(g, [[4, 8], [9, 4], [10, 10]], ['#3a1a3a', '#7a3a78', '#d890d0']); });
ddDef('FSG_RIBTREE', (g, v, f) => {   // 掛布條的樹：五色布條垂在樹冠下慢慢飄
  if (SEASON === 3) efBare(g, 16, 34, v & 1, EF_BARE); else efTree(g, 6, 19, 3, 13, [[[4.6, 9, 4.2], [11.4, 9, 4.2], [8, 6, 5.4], [8, 14, 5.6]], [[4.4, 12, 4], [11.6, 12, 4], [8, 7, 6], [8, 15, 5]], [[5, 7, 4.6], [11.4, 8, 4.4], [8, 13.6, 6.4]]][v], SEASON === 2 ? ['#a87420', '#d0a030', '#ecc848', '#fae890'] : EF_GRN[0], v + 80);
  for (let i = 0; i < 4 + v; i++) dbRib(g, 1 + ((i * 5 + v * 3) % 13), 11 + ((i * 7) % 6), 7 + (i % 3) * 2, DB_FIVE[(i + v) % 5], f * Math.PI / 2 + i, 2);
}, 420);
ddDef('ZY_MIGUT', (g, v, f) => {   // 迷穀樹：墨綠的圓冠，幾朵會發光的白花輪流亮
  ccSh(g, 3, 32, 10); ccL(g, (q) => { ccCyl(q, 6, 16, 4, 16, ramp('#6a6a5c')); for (let y = 19; y < 31; y += 4) R(q, '#3a3a3a', 6, y, 4, 1); });
  dcCrown(g, 16, 22, [[[4.6, 11, 4.2], [11.4, 11, 4.2], [8, 6.4, 5.6], [8, 15, 5]], [[5, 7.6, 4.6], [11.4, 8, 4.4], [8, 13.6, 6]], [[4.6, 14, 4], [11.6, 13, 4.2], [8, 7.4, 6.4]]][v], ['#1e3c38', '#2a5048', '#38685a', '#528a70'], v + 90);
  [[4, 6], [10, 4], [7, 10], [11, 12], [4, 14]].forEach(([x, y], i) => { const b = (i + f + v) % 4; if (b === 0) { R(g, 'rgba(255,255,210,.4)', x - 1, y - 1, 5, 5); R(g, '#fff8c0', x, y, 3, 3); } R(g, b < 2 ? '#ffffff' : '#e0ecc0', x, y, 3, 3); R(g, b < 2 ? '#ffe880' : '#b8cc88', x + 1, y + 1, 1, 1); });
}, 420);
const efBush = (g, v, C, s) => {   // 矮灌木：四五團小葉、團與團之間暗，邊上探出幾片葉尖
  ccSh(g, 2, 11, 12); dcCrown(g, 16, 13, v ? [[3.8, 9, 3], [12, 8.6, 3], [9.6, 4.8, 3.4], [5.4, 5.8, 3], [8, 9.4, 3]] : [[3.8, 8.8, 3], [12.2, 8.8, 3], [6, 4.8, 3.4], [10.8, 5.4, 3], [8, 9.4, 3]], C, s);
  for (const [x, y] of v ? [[6, 8], [11, 7], [9, 10]] : [[5, 8], [9, 7], [11, 10]]) { R(g, C[0], x, y, 2, 1); R(g, C[0], x + 1, y + 1, 1, 1); } for (const [x, y] of v ? [[4, 5], [9, 3], [12, 8], [4, 9]] : [[5, 3], [10, 4], [3, 8], [12, 8]]) { R(g, C[3], x, y, 2, 1); R(g, C[3], x, y + 1, 1, 1); }
  for (const [x, y] of v ? [[0, 6], [14, 5], [7, 0]] : [[0, 5], [15, 6], [8, 0]]) { R(g, C[1], x, y, 1, 2); }
};
ddDef('QK_MAPLES', (g, v) => {   // 紅葉矮叢：暗紅的底，一片一片亮紅的楓葉
  const C = v ? ['#74203a', '#98283a', '#b83c3c', '#d85848'] : ['#8a2c20', '#b03e28', '#cc5630', '#e47840']; ccSh(g, 2, 11, 12);
  dcCrown(g, 16, 13, v ? [[3.8, 9, 3], [12, 8.6, 3], [9.6, 5.4, 3.4], [5.4, 6.4, 3], [8, 9.4, 3]] : [[3.8, 8.8, 3], [12.2, 8.8, 3], [6, 5.4, 3.4], [10.8, 6, 3], [8, 9.4, 3]], C, v + 101);
  (v ? [[9, 4], [4, 7], [12, 8], [8, 9]] : [[6, 4], [11, 6], [4, 9], [9, 10]]).forEach(([x, y], k) => { const c = k % 2 ? '#ffb050' : '#ff7a4c'; R(g, c, x - 1, y, 3, 1); R(g, c, x, y - 1, 1, 3); R(g, C[0], x - 1, y + 1, 1, 1); R(g, C[0], x + 1, y + 1, 1, 1); });
});
ddDef('YZU_REDBUSH', (g, v) => { efBush(g, v, ['#7a1c28', '#a82e2c', '#d8503a', '#ff9060'], v + 104); R(g, '#ffd070', 5 + v * 4, 5, 1, 1); });
ddDef('QG_SHRUB', (g, v) => efBush(g, v, ['#4a6c34', '#648a40', '#86a852', '#b4cc78'], v + 107));
ddDef('ZY_SHRUB', (g, v) => { efBush(g, v, ['#2e6a48', '#408456', '#5aa066', '#8cc884'], v + 110); if (SEASON < 3) for (const [x, y] of v ? [[3, 6], [9, 4], [10, 9]] : [[3, 8], [6, 3], [11, 6]]) ddFlower(g, x, y, '#d0a8f0'); });
ddDef('HERB', (g) => { ccSh(g, 3, 13, 10); const T = DDT.gn; ccL(g, (q) => { ddBall(q, 4.6, 10.6, 3, 1.9, T); ddBall(q, 11.4, 10.6, 3, 1.9, T); ddBall(q, 5.6, 7.4, 2.4, 2.2, T); ddBall(q, 10.6, 7.2, 2.4, 2.2, T); ddBall(q, 8, 9, 2.4, 3, T); R(q, T[2], 7, 4, 2, 5); }); ddFlower(g, 7, 1, '#fbf8ee'); ddFlower(g, 3, 4, '#fbf8ee'); ddFlower(g, 11, 4, '#fbf8ee'); });
const efSeas = (a, b) => (SEASON >= 2 ? b : a);
ddDef('REED', (g, v) => {   // 蘆葦：彎彎的葉、胖胖的蒲棒
  const S = ramp(efSeas('#86a254', '#b09a5e')), hd = ramp('#8a5a38'); R(g, 'rgba(10,14,12,.25)', 1, 20, 14, 2);
  [[2, 6, 10, 13], [3, 7, 11, 14], [1, 5, 9, 13]][v].forEach((x, i) => { const h = 12 + ((x * 7 + v * 3) % 7), d = (x + v) % 3 - 1, X = Math.max(1, Math.min(14, x + d)); for (let y = 0; y < h; y++) { R(g, S[i % 2 ? 2 : 1], y > h * .55 ? X : x, 20 - y, 1, 1); } if (i % 2 === (v & 1)) ccL(g, (q) => { R(q, hd[3], X, 20 - h, 1, 5); R(q, hd[1], X + 1 > 15 ? X - 1 : X + 1, 20 - h, 1, 5); }); else R(g, S[3], X, 20 - h, 1, 4); for (const s of [-1, 1]) for (let j = 0; j < 6; j++) R(g, S[s > 0 ? 3 : 2], Math.max(0, Math.min(15, x + s * (1 + (j >> 1)))), 19 - j - (i % 2) * 2, 1, 1); });
});
const efBam = (g, x, top, by, T) => { ccL(g, (q) => { ccCyl(q, x, top, 2, by - top, T); for (let y = top + 4; y < by - 1; y += 6) { R(q, T[0], x, y, 2, 1); R(q, T[4], x, y + 1, 2, 1); } }); };
const efBLeaf = (g, x, y, d, T) => { for (let i = 0; i < 4; i++) { R(g, T[3 - (i >> 1)], x + d * i, y + (i >> 1), 1, 1); R(g, T[1], x + d * i, y + (i >> 1) + 1, 1, 1); } };
ddDef('ZN2_BAMBOO', (g, v) => { const T = ramp('#7cae4a'), L = ramp('#58a048'); ccSh(g, 1, 29, 14); (v ? [[1, 6], [5, 2], [9, 7], [13, 4]] : [[1, 3], [5, 7], [9, 2], [13, 6]]).forEach(([x, t]) => efBam(g, x, t, 29, T)); for (const [x, y, d] of [[4, 5, 1], [8, 3, 1], [12, 8, -1], [5, 13, -1], [12, 14, 1], [8, 18, -1]]) efBLeaf(g, x, y + v, d, L); });
ddDef('DS_BAMBOO', (g, v) => {
  const T = ramp(SEASON === 2 ? '#a0a050' : '#5aa05a'), L = SEASON === 2 ? ['#8a7a34', '#a89440', '#ccb850', '#ecdc80'] : ['#2e6e40', '#409050', '#5cb060', '#90d480']; ccSh(g, 1, 32, 14);
  [[2, 6], [6, 3], [10, 7], [13, 4]].slice(v === 2 ? 1 : 0).forEach(([x, t]) => efBam(g, x, t, 32, T)); dcCrown(g, 16, 16, [[[4, 7, 3.6], [12, 6.4, 3.6], [8, 4.4, 4], [8, 10.4, 3.4]], [[4.4, 4.8, 3.8], [11.8, 8.6, 3.8], [8, 7, 4]], [[5, 8.4, 3.6], [11.8, 5, 3.8]]][v], L, v + 120);
  if (SEASON === 3) for (const [x, y, w] of [[5, 1, 5], [2, 4, 4], [11, 3, 4], [7, 8, 3]]) { R(g, '#ffffff', x, y, w, 1); R(g, '#cfdce6', x + 1, y + 1, w - 1, 1); }
});
ddDef('XB_DRYCROP', (g, v) => { const T = ramp('#c4a458'); R(g, '#7a5a3e', 2, 10, 12, 1); R(g, '#96724e', 3, 9, 10, 1); for (const [x, h, d] of [[[3, 7, 1], [8, 9, -1], [12, 6, 1]], [[2, 6, 1], [6, 9, 1], [10, 7, -1], [13, 8, -1]], [[3, 8, 1], [7, 6, -1], [11, 9, 1], [13, 5, -1]]][v]) { for (let j = 0; j < h; j++) R(g, T[j > h - 3 ? 3 : 1], x + (j > h - 3 ? d : 0), 9 - j, 1, 1); R(g, T[3], x + d * 2, 11 - h, 1, 2); R(g, T[2], x - d, 8, 1, 1); R(g, T[4], x - d * 2, 7, 1, 1); } });
const EF_THORN = ['#33502e', '#48703a', '#64904a', '#94b86a'], EF_THORNA = ['#5a5228', '#7a6c34', '#9c8844', '#c8b068'];
function efThorn(g, v, y0, slope) {   // 刺叢：圓鼓鼓的一團，尖刺露出來，一兩朵小紅花
  if (slope) { ddBox(g, 0, 11, 16, 5, ramp('#9a7852'), 0); for (let x = 2; x < 16; x += 5) R(g, '#6e5238', x, 14, 2, 1); }
  dcCrown(g, 16, y0 + 13, [[[4, y0 + 7.6, 3.9], [12, y0 + 7.8, 3.9], [8, y0 + 4.8, 4.2], [8, y0 + 9, 3.8]], [[4.2, y0 + 5.6, 4], [11.8, y0 + 5.2, 4], [4, y0 + 9, 3.6], [11, y0 + 9, 3.8]], [[4, y0 + 8, 3.8], [10.6, y0 + 5, 4.4], [12, y0 + 9, 3.6], [7, y0 + 9, 3.6]]][v], SEASON === 2 ? EF_THORNA : EF_THORN, v + 130);
  for (const [x, y, d] of [[1, 5, -1], [5, 2, -1], [10, 1, 1], [14, 5, 1], [6, 7, 1], [11, 8, -1], [3, 10, 1]]) { R(g, '#f4e8c4', x, y0 + y, 1, 1); R(g, '#c8b488', x + d < 0 ? 0 : x + d, y0 + y + 1, 1, 1); } R(g, '#e0506a', 8 + v, y0 + 4, 2, 2); R(g, '#ffb0bc', 8 + v, y0 + 4, 1, 1);
}
ddDef('QQ_SLOPE', (g, v) => efThorn(g, v, 0, 1));
ddDef('QQ_THICK', (g, v) => { ccSh(g, 1, 16, 14); efThorn(g, v, 3); });
/* 柵欄、欄杆、牆頭 */
ddDef('PALISADE', (g, v) => { ccSh(g, 0, 23, 16); const W = DDT.wb; for (let i = 0; i < 4; i++) efPale(g, i * 4, 4 + (h2(i, v, 46) * 3 | 0), 23, W); for (const y of [10, 18]) { efBar(g, y, CCT.dk); efCord(g, y); } });
ddDef('FR_PALI', (g, v) => { ccSh(g, 0, 28, 16); for (let i = 0; i < 4; i++) efPale(g, i * 4, 6 + ((i * 3) % 4) - (v ? 3 : 0), 28, CCT.wd); efBar(g, 17, CCT.dk); efCord(g, 17); efBar(g, 23, CCT.dk); if (v) ccL(g, (q) => { for (let x = 2; x < 14; x++) R(q, CCT.rd[x % 4 ? 2 : 3], x, 9, 1, 5 - (x % 4 === 0 ? 1 : 0)); R(q, CCT.rd[4], 2, 9, 12, 1); R(q, CCT.gd[4], 7, 10, 2, 2); }); });
ddDef('ZZ_FENCE', (g, v) => { ccSh(g, 0, 22, 16); const W = ramp('#8a6c4a'); [[0, 5], [4, 3], [8, 6], [12, 4]].forEach(([x, t], i) => efPale(g, x, t + (v && i === 1 ? 4 : 0), 22, W, 1)); for (const y of [10, 17]) { efBar(g, y, ramp('#7a9448')); for (let x = 2; x < 16; x += 6) R(g, '#4a6230', x, y, 2, 2); } });
ddDef('XB_PALISADE', (g, v) => {   // 塌掉的營柵：缺了幾根、歪著；倒在地上的一堆
  ccSh(g, 0, 26, 16); const W = CCT.wd; if (v === 2) { for (const [y, x] of [[18, 0], [21, 1], [24, 0]]) ccL(g, (q) => { ccLog(q, x, y, 13, 3, W); R(q, DDT.wh[4], x + 13, y, 1, 3); R(q, DDT.wh[3], x + 14, y + 1, 1, 1); }); return; }
  if (!v) { [[0, 7], [4, 12], [12, 5]].forEach(([x, t]) => efPale(g, x, t, 26, W)); } else for (const [x, t] of [[1, 8], [7, 5]]) ccL(g, (q) => { for (let y = t; y < 27; y++) { const d = Math.round((26 - y) / 6); R(q, y < t + 2 ? DDT.wh[4] : W[3], x + d, y, 1, 1); R(q, y < t + 1 ? DDT.wh[3] : W[2], x + d + 1, y, 1, 1); if (y > t + 1) R(q, W[1], x + d + 2, y, 1, 1); } });
  efBar(g, 16, CCT.dk); efCord(g, 16);
});
ddDef('YZU_PALI', (g, v) => {
  const W = DDT.wb; if (v === 1) { ccSh(g, 4, 22, 8); efStem(g, 6, 2, 4, 20, W, [7, 17]); ccL(g, (q) => { R(q, CCT.rd[3], 5, 11, 6, 2); R(q, CCT.rd[1], 5, 13, 6, 1); }); ccL(g, (q) => { R(q, DDT.wh[4], 7, 0, 2, 1); R(q, DDT.wh[3], 6, 1, 4, 1); }); return; }
  if (v === 2) { ccSh(g, 3, 22, 10); efStem(g, 5, 4, 6, 18, W); ccL(g, (q) => { ddBox(q, 4, 1, 8, 4, W); R(q, W[4], 5, 1, 6, 1); }); ccL(g, (q) => { R(q, CCT.rd[3], 5, 10, 6, 2); R(q, CCT.rd[1], 5, 12, 6, 1); }); return; }
  ccSh(g, 0, 22, 16); for (let x = 0; x < 16; x += 4) efPale(g, x, 6, 22, W); efBar(g, 12, CCT.rd, 3);
});
ddDef('PFENCE', (g, v) => {
  const W = CCT.wd; if (v === 1) { efStem(g, 7, 0, 3, 22, W); for (const y of [3, 13]) ccL(g, (q) => ddBox(q, 6, y, 5, 4, W)); return; } if (v === 2) { ccSh(g, 4, 19, 8); efStem(g, 6, 4, 4, 16, W); ccL(g, (q) => { ddBox(q, 5, 2, 6, 3, CCT.st); }); return; }
  ccSh(g, 0, 19, 16); for (const y of [8, 14]) efBar(g, y, W); for (const x of [2, 11]) { efStem(g, x, 4, 3, 16, W); ccL(g, (q) => { R(q, W[4], x, 2, 3, 1); R(q, W[3], x, 3, 3, 1); }); }
});
ddDef('GY2_RAIL', (g) => { ccSh(g, 0, 14, 16); for (const y of [5, 10]) efBar(g, y, DDT.wb); for (const x of [1, 12]) efStem(g, x, 3, 3, 12, DDT.wb); });
ddDef('GY2_PEN', (g) => { ccSh(g, 0, 14, 16); const T = CC_STRAW; for (let x = 0; x < 16; x += 4) { R(g, OUT, x, 3, 4, 12); R(g, T[3], x + 1, 3, 1, 11); R(g, T[1], x + 2, 3, 1, 11); R(g, OUT, x + 1, 2, 2, 1); R(g, T[4], x + 1, 3, 2, 1); } for (const y of [6, 11]) { efBar(g, y, ramp('#a08a50'), 1); } });
ddDef('QK_FENCE', (g, v) => {
  const T = CC_STRAW; if (v < 2) { ccSh(g, 0, 16, 16); for (let x = 0; x < 16; x += 4) { const y = 4 + ((x >> 2) + v) % 2 * 2; R(g, OUT, x, y, 5, 13); R(g, T[4], x + 1, y, 1, 12); R(g, T[2], x + 2, y, 1, 12); R(g, T[1], x + 3, y, 1, 12); R(g, OUT, x + 1, y - 1, 3, 1); } for (const y of [8, 13]) { efBar(g, y, ramp('#c8a860'), 1); } return; }
  efStem(g, 7, 0, 2, 18, T); for (const y of [2 + (v - 2) * 2, 10 + (v - 2) * 2]) ccL(g, (q) => { ddBox(q, 6, y, 4, 4, T); });
});
ddDef('GFENCE', (g, v) => { const T = ramp('#a08e60'); if (v) { efStem(g, 7, 0, 2, 16, T); for (const y of [2, 9]) ccL(g, (q) => { R(q, T[4], 6, y, 4, 1); R(q, T[2], 6, y + 1, 4, 1); }); return; } ccSh(g, 0, 14, 16); for (let x = 0; x < 16; x++) { const y = 6 + ((x >> 1) % 2); R(g, OUT, x, y - 1, 1, 5); R(g, T[(x >> 1) % 2 ? 3 : 2], x, y, 1, 2); R(g, T[1], x, y + 2, 1, 1); } for (const x of [2, 12]) efStem(g, x, 3, 2, 12, T); });
ddDef('BX_RAIL', (g, v) => { const T = EF_WHT; if (v) { efStem(g, 7, 0, 3, 16, T); for (const y of [2, 10]) ccL(g, (q) => ddBox(q, 6, y, 5, 3, T)); return; } ccSh(g, 0, 13, 16); for (const y of [5, 9]) efBar(g, y, T); for (const x of [2, 11]) { efStem(g, x, 4, 3, 10, T); ccL(g, (q) => { ddBall(q, x + 1.5, 2.6, 1.9, 1.7, CCT.rd); }); } });
ddDef('ZD_RAIL', (g, v) => { const T = ramp('#a8b4ac'), post = (y) => { ccL(g, (q) => { ccCyl(q, 6, y + 2, 4, 7, T); ddBall(q, 8, y + 1.6, 2.4, 2.2, T); }); }; if (v === 0) { ccSh(g, 0, 13, 16); efBar(g, 7, T, 3); } else if (v === 1) efStem(g, 6, 0, 4, 16, T); if (v === 2) ccSh(g, 4, 13, 8); post(3); });
ddDef('BS3_RAIL', (g, v) => {
  const T = ramp('#7a7480'), B = CCT.rd; if (v === 1) { ccSh(g, 5, 24, 6); efStem(g, 6, 0, 4, 25, T, [4, 12, 20], B); return; } if (v === 2) { ccSh(g, 3, 24, 10); efStem(g, 5, 5, 6, 19, T); ccL(g, (q) => { ddBox(q, 4, 2, 8, 4, T); R(q, B[3], 4, 5, 8, 1); }); return; }
  ccSh(g, 0, 24, 16); for (const x of [0, 4, 8, 12]) { R(g, OUT, x, 5, 4, 20); R(g, T[4], x + 1, 5, 1, 19); R(g, T[2], x + 2, 5, 1, 19); R(g, OUT, x + 1, 4, 2, 1); g.clearRect(x + 3, 13, 1, 6); } for (const y of [9, 20]) { efBar(g, y, B); for (let x = 1; x < 16; x += 4) R(g, CCT.gd[3], x, y, 1, 1); }
});
ddDef('ZX_IRON', (g) => { ccSh(g, 0, 22, 16); const T = ramp('#8a7078'); for (let x = 1; x < 16; x += 4) { R(g, OUT, x - 1, 3, 4, 18); R(g, T[3], x, 3, 1, 18); R(g, T[1], x + 1, 3, 1, 18); } for (let x = 3; x < 16; x += 4) g.clearRect(x, 5, 1, 14); efBar(g, 2, T); efBar(g, 20, T); for (let x = 1; x < 16; x += 4) { R(g, CCT.gd[3], x, 2, 1, 1); R(g, CCT.gd[3], x, 20, 1, 1); } });
const efCross = (g, by, W, d) => { ccSh(g, 0, by, 16); for (const s of d ? [1, 0] : [0, 1]) ccL(g, (q) => { for (let i = 0; i < 13; i++) { const x = s ? 1 + i : 12 - i, y = by - 14 + i; R(q, i < 2 ? DDT.wh[4] : W[3], x, y, 2, 1); R(q, i < 2 ? DDT.wh[2] : W[1], x + 1, y + 1, 1, 1); R(q, i < 2 ? DDT.wh[3] : W[2], x, y + 1, 1, 1); } }); };
ddDef('CHEVAL', (g) => { efCross(g, 16, DDT.wb); ccL(g, (q) => { ccLog(q, 0, 8, 16, 3, CCT.dk); }); ccL(g, (q) => { ddBox(q, 6, 7, 4, 5, DDT.st); }); });
ddDef('FR_CHEVAL', (g, v) => { efCross(g, 18, CCT.wd, v); ccL(g, (q) => { ccLog(q, 1, 10, 14, 3, CCT.wd); for (const x of [0, 14]) R(q, DDT.wh[4], x, 10, 2, 3); }); ccL(g, (q) => { ddBox(q, 6, 9, 4, 5, DDT.st); R(q, DDT.st[1], 6, 11, 4, 1); }); if (v) R(g, CCT.rd[3], 10, 12, 2, 4); });
ddDef('FR_STAKE', (g, v) => { ccSh(g, 0, 20, 16); [[1, 6, 1], [6, 3, 1], [11, 7, 1]].forEach(([x, t, d], i) => ccL(g, (q) => { t += (i + v) % 2 * 2; for (let y = t; y < 21; y++) { const s = Math.round((20 - y) / 8) * d; R(q, y < t + 3 ? DDT.wh[y === t ? 4 : 3] : CCT.wd[3], x + s + (y === t ? 1 : 0), y, 1, 1); if (y > t) { R(q, y < t + 3 ? DDT.wh[3] : CCT.wd[2], x + s + 1, y, 1, 1); R(q, y < t + 3 ? DDT.wh[1] : CCT.wd[1], x + s + 2, y, 1, 1); } } })); ccL(g, (q) => { ccLog(q, 0, 14, 16, 2, CCT.dk); }); efCord(g, 14); });
ddDef('CANVAS', (g, v) => {   // 帆布圍子：木樁撐著的米色布，上緣一道紅邊
  const T = CCT.cl, W = CCT.wd; if (v === 1) { efStem(g, 5, 0, 6, 18, T); for (const y of [4, 12]) ccL(g, (q) => { ddBox(q, 5, y, 6, 3, W); }); return; }
  const a = v ? 3 : 0, b = v ? 13 : 16; ccSh(g, a, 15, b - a); ccL(g, (q) => { for (let x = a + (v ? 1 : 0); x < b - (v ? 1 : 0); x++) { const k = Math.sin(x / 16 * Math.PI * 4); R(q, T[k > .4 ? 3 : k < -.5 ? 1 : 2], x, 5, 1, 10 + (k > 0 ? 1 : 0)); R(q, CCT.rd[k < -.5 ? 1 : 3], x, 5, 1, 1); R(q, T[4], x, 6, 1, 1); } }); efStem(g, 7, 1, 2, 15, W); ccL(g, (q) => { R(q, CCT.gd[4], 7, 0, 2, 1); });
});
ddDef('DH_ICEB', (g, v) => { ccSh(g, 0, 18, 16); for (let r = 2; r >= 0; r--) for (let i = -1; i < 3; i++) { const x = i * 8 + (r % 2 ? 4 : 0) + v * 2, y = 4 + r * 5; R(g, OUT, x, y, 8, 6); ddBox(g, x + 1, y + 1, 7, 4, efIce, 1); R(g, '#ffffff', x + 2, y + 2, 2, 1); } R(g, '#8aa8c0', 0, 2, 16, 1); R(g, '#ffffff', 0, 3, 16, 2); for (let x = v; x < 16; x += 3) R(g, '#e6eef3', x, 5, 2, 1); });
ddDef('ZB_MERLON', (g, v) => { for (const [x, w] of v ? [[0, 7], [9, 7]] : [[1, 6], [9, 6]]) { ccL(g, (q) => { ddBox(q, x, 4, w, 12, efIce, 1); R(q, '#ffffff', x + 1, 7, 1, 4); }); ccL(g, (q) => { ddBox(q, x, 1, w, 4, ['#a8c0d4', '#cfdce6', '#f0f6fa', '#ffffff', '#ffffff'], 1); }, '#6a8aa8'); } R(g, efIce[1], 0, 14, 16, 6); R(g, efIce[2], 0, 15, 16, 3); R(g, '#ffffff', 0, 14, 16, 1); for (let x = 2; x < 16; x += 5) R(g, efIce[0], x, 17, 2, 1); });
ddDef('ZB_PARA', (g, v) => { const T = ramp('#5e6274'), [x, y, w, h] = [[0, 7, 16, 11], [4, 1, 8, 17], [2, 1, 12, 17]][v]; ccSh(g, 1, 18, 14); ccL(g, (q) => { ccBrick(q, x, y, w, h, T, 4, 7, 51 + v); }); ccL(g, (q) => { R(q, '#ffffff', x, y - 1, w, 2); for (let i = 0; i < w; i++) if ((i + v) % 4 < 2) R(q, '#e6eef3', x + i, y + 1, 1, 1); }, '#7a90a8'); });
ddDef('KL_RAMPART', (g, v) => { ccSh(g, 0, 20, 16); const T = ramp('#8e867e'); R(g, OUT, 0, 5, 16, 16); for (let r = 0; r < 3; r++) { const o = ((r + v) % 2) * 4; for (let x = -o; x < 16; x += 8) ddBox(g, x + 1, 6 + r * 5, 7, 4, T, 1); } R(g, '#6cae62', 3 + v * 3, 6, 3, 1); R(g, T[4], 0, 5, 16, 1); R(g, OUT, 0, 4, 16, 1); });
ddDef('HST_HULL', (g, v) => { const W = CCT.dk; if (!v) { R(g, OUT, 0, 5, 16, 14); ccPlank(g, 0, 8, 16, 10, W, 5, 23); for (const y of [12, 15]) R(g, W[0], 0, y, 16, 1); R(g, CCT.gd[4], 0, 6, 16, 1); R(g, CCT.gd[2], 0, 7, 16, 1); R(g, W[0], 0, 8, 16, 1); return; } efStem(g, 3, 3, 10, 15, W); ccL(g, (q) => { ddBox(q, 2, 0, 12, 4, W); R(q, CCT.gd[3], 3, 4, 10, 1); }); ddBall(g, 8, 11, 2.2, 2.2, CCT.gd); });
/* 柱子 */
const efBase = (g, T = CCT.st, y = 25) => ccL(g, (q) => { ddBox(q, 3, y, 10, 3, T); ddBox(q, 2, y + 2, 12, 3, T); });
ddDef('DS_PILLAR', (g, v) => { ccSh(g, 2, 28, 12); efStem(g, 5, 0, 6, 25, CCT.rd, [3], CCT.gd); for (const [x, y, w, h] of [[[6, 9, 2, 3], [9, 17, 2, 2]], [[8, 7, 3, 3], [5, 15, 2, 4], [9, 20, 2, 2]], [[5, 7, 3, 3], [9, 11, 2, 4], [6, 18, 3, 3]]][v]) { R(g, CCT.wd[1], x, y, w, h); R(g, CCT.wd[3], x, y, w, 1); R(g, CCT.rd[4], x, y + h, w, 1); } efBase(g, CCT.st, 25); });
ddDef('KLX_PILLAR', (g, v) => { const J = ['#8a9a90', '#b4c2b6', '#d8e2d6', '#f0f6ec', '#ffffff']; ccSh(g, 1, 35, 14); efStem(g, 4, 3, 8, 31, J); for (const y of [9, 17, 25]) { R(g, J[1], 5, y, 5, 1); R(g, J[1], 9, y + 1, 1, 2); R(g, J[1], 6, y + 3, 4, 1); R(g, J[4], 5, y + 1, 2, 1); } ccL(g, (q) => { ddBox(q, 1, 0, 14, 4, J); R(q, CCT.gd[3], 2, 3, 12, 1); }); ccL(g, (q) => ddBox(q, 1, 32, 14, 4, J)); if (v) for (const [x, y, h] of [[4, 4, 12], [5, 4, 9], [6, 4, 5], [9, 4, 7]]) { R(g, 'rgba(214,72,72,.55)', x, y, 1, h); } });
ddDef('NSA_TZPIL', (g) => { ccSh(g, 1, 27, 10); efStem(g, 3, 0, 6, 25, ramp('#cc4a34'), [2, 19], CCT.gd); ccL(g, (q) => ddPot(q, 6, 24, [8, 10, 10, 10], CCT.st)); });
ddDef('BSX_PILLAR', (g, v) => { ccSh(g, 2, 24, 12); ccL(g, (q) => { for (let y = 2; y < 25; y++) { const w = y < 5 ? 5 + (y - 2) : y < 14 ? 8 : y < 20 ? 8 + (y > 16 ? 1 : 0) : 10; for (let i = 0; i < w; i++) R(q, efIce[i < 1 ? 3 : i < 3 ? 4 : i < w * .6 ? 2 : i < w - 1 ? 1 : 0], 8 - (w >> 1) + i, y, 1, 1); } R(q, '#ffffff', 6, 2, 4, 2); }, '#3a6a8c'); for (const y of [9, 16]) { R(g, efIce[1], 6, y, 4, 1); R(g, '#ffffff', 5, y + 1, 2, 1); } if (v) { ddBall(g, 9, 13, 2, 2.6, ['#4a7a98', '#4a7a98', '#5a8cac', '#5a8cac', '#6a9cbc']); } });
ddDef('ST_POST', (g) => { ccSh(g, 4, 26, 8); efStem(g, 6, 7, 4, 19, CCT.wd); ccL(g, (q) => { for (let x = 2; x < 14; x++) { R(q, CC_STRAW[x % 3 === 0 ? 1 : x % 3 === 1 ? 3 : 2], x, 2, 1, 5 + (x % 2)); } R(q, CC_STRAW[4], 3, 1, 10, 1); }); R(g, CCT.rd[2], 6, 9, 4, 1); });
// 殿柱上各種神的小像
const EF_POLE = [[['o......o', 'oo....oo', 'oooooooo', 'okoooko.', 'owwoowwo', '.owwwwo.', '..okko..'], { o: '#f08a3c', w: '#fff4dc', k: OUT }], [['..yy..y.', '.ttttyy.', 'tkttkt..', '.tttttt.', '...yttt.', '.tttty..', 'tttt....', '.ttttty.'], { t: '#3aa898', y: '#f6cc50', k: OUT }], [['...y....', '.y.yy.y.', '..oyyo..', 'yyyWWyy.', '.yyWWyyy', '..oyyo..', '.y.yy.y.', '....y...'], { y: '#f6cc50', o: '#f09a3c', W: '#fff8dc' }], [['..gg....', '.gGGg.g.', 'gGGGGgGg', 'kkGGkkGg', 'gGGGGGGg', 'gkkkkkGg', 'gGGGGGGg'], { g: '#5a8a5a', G: '#8ab888', k: '#2e4a38' }], [['........', '..bbb..b', '.bBBBbbb', 'bkBBBBb.', 'bBBBBbbb', '.bbbb..b', '........'], { b: '#4a86c0', B: '#8cc4ec', k: OUT }], [['cccccccc', 'c.k..k.c', 'c.kkkk.c', 'cccccccc', 'c..kk..c', 'c.k..k.c', 'cccccccc', 'c.kkk..c', 'cccccccc'], { c: '#f0e4c0', '.': '#f0e4c0', k: '#3a2a30' }], [['yyyyyyyy', 'yrrrrrry', 'yyyrryyy', 'yrryyrry', 'yyyrryyy', 'yrrrrrry', 'yyyrryyy', 'yyrrrryy', 'yyyyyyyy'], { y: '#f8d860', r: '#d8483a' }], [['r......r', 'rr.rr.rr', 'rrrkrrrr', '.rrrryy.', '..rrrr..', '..rrr...', '..y.y...'], { r: '#e0503c', k: OUT, y: '#f6cc50' }]];
ddDef('FSG_POLE', (g, v) => { ccSh(g, 2, 32, 12); efStem(g, 4, 0, 8, 29, CCT.wd, [4, 22], CCT.gd); efBase(g, CCT.st, 28); ccL(g, (q) => PX(q, EF_POLE[v][0], EF_POLE[v][1], 4, 9)); for (const x of [2, 12]) dbRib(g, x, 2, 8, DB_FIVE[(v + x) % 5], v + x, 2); });
/* 各區的小件 */
ddDef('TWENG', (g, v) => {   // 石翁仲：圓肩的石人，頭斷了、手捧笏板；倒下的一尊；一尊完整的陶俑
  const T = v === 3 ? DDT.po : CCT.st; if (v === 1) { ccSh(g, 1, 22, 14); ccL(g, (q) => { ddBox(q, 1, 15, 11, 8, T, 2); ddBox(q, 11, 16, 4, 6, T, 1); R(q, T[1], 3, 19, 6, 1); }); R(g, EF_MOSS[1], 4, 15, 4, 1); R(g, EF_MOSS[0], 5, 16, 3, 1); return; }
  ccSh(g, 2, 24, 12); ccL(g, (q) => { ddBox(q, 3, 21, 10, 4, T); }); ccL(g, (q) => { ddPot(q, 8, 8, [6, 8, 10, 10, 10, 10, 9, 9, 9, 9, 10, 10, 10], T); });
  if (v !== 2) { ccL(g, (q) => { R(q, T[4], 7, 9, 2, 7); R(q, T[2], 8, 10, 1, 6); }); R(g, T[4], 5, 15, 2, 2); R(g, T[2], 9, 15, 2, 2); } else { R(g, T[1], 5, 14, 6, 1); R(g, T[1], 8, 15, 1, 5); }
  if (v === 3) { ccL(g, (q) => { ddBall(q, 8, 5, 4.4, 4, T); R(q, T[1], 5, 1, 6, 2); }); for (const x of [6, 9]) R(g, OUT, x, 5, 1, 2); R(g, T[0], 7, 8, 2, 1); } else ccL(g, (q) => { ddBall(q, 8, 7.4, 3, 1.4, [T[2], T[3], T[4], T[4], T[4]]); });
});
ddDef('QG_JUNK', (g, v) => { ccSh(g, 1, 16, 14); if (v === 0) { dbGear(g, 11, 6, 4, 1, DDT.tl, 7); dbGear(g, 6, 11, 5, 0, DDT.cu, 8); } else if (v === 1) { ccL(g, (q) => { for (let i = 0; i < 4; i++) ddBall(q, 3 + i * 2.6, 13.4 - i * 1.8, 2.2, 2.2, DDT.cu); }); ccL(g, (q) => { ddBall(q, 13, 5, 2.6, 2.6, CCT.ir); }); R(g, OUT, 13, 4, 2, 1); } else { ccL(g, (q) => { ddBox(q, 2, 6, 12, 10, DDT.wb); R(q, DDT.cu[3], 2, 9, 12, 1); R(q, DDT.cu[1], 2, 10, 12, 1); }); ddGear(g, 8, 11.6, 2.8, 0, DDT.br); R(g, DDT.tl[3], 4, 4, 3, 2); } });
ddDef('ZZ_BUBBLE', (g, v, f) => {   // 冒泡的泥：泥潭裡一顆泡泡慢慢鼓起來、破掉
  ddBall(g, 8, 10, 7, 4, ['#3a3224', '#3a3224', '#4e4430', '#5e5238', '#6e6244']); ddBall(g, 8, 10.4, 5.4, 2.8, ['#4e4a2c', '#4e4a2c', '#626034', '#6e6c3a', '#8a8a4a']);
  const pop = (x, y, k) => { if (k === 3) { for (const [a, b] of [[-3, -2], [2, -3], [3, 0], [-1, -4]]) R(g, '#b8cc6a', x + a, y + b, 1, 1); return; } const r = [1.3, 2.2, 3][k]; ccL(g, (q) => ddBall(q, x, y - r * .5, r, r * .9, ['#5a6a34', '#6e8440', '#8ca850', '#b4d070', '#ecfaa8']), '#3e4426'); }; pop(v ? 5.5 : 10, 10, f); pop(v ? 11 : 5, 11.4, (f + 2) & 3);
}, 360);
ddDef('HS2_PILE', (g, v) => { const y = 5 + v * 3; ccWake(g, 3, 17, 11, 0, 'rgba(214,238,246,.7)'); ccL(g, (q) => { ccCyl(q, 6, y, 5, 17 - y, CCT.dk); R(q, CCT.wd[4], 6, y, 5, 1); R(q, CCT.cl[3], 6, y + 5, 5, 1); R(q, CCT.cl[1], 6, y + 6, 5, 1); }); R(g, EF_MOSS[0], 6, 15, 5, 2); R(g, EF_MOSS[1], 6, 15, 2, 1); if (!v) ddCrow(g, 6, 1, 1); });
ddDef('BSX_RHOLE', (g, v, f) => { ccL(g, (q) => { for (const [x, y, r] of [[3.4, 12, 2.6], [12.6, 12, 2.6], [5, 7.4, 2.8], [11, 7.4, 2.8], [8, 5.6, 2.8]]) ddBall(q, x, y, r, r, CCT.st); }); ccArch(g, 4, 6, 8, 8, '#1a1420'); if (v) { efRocks(g, [[6, 11, 2.6, 2.6], [10, 11.4, 2.4, 2.2], [8, 9, 2.4, 2]], CCT.st); return; } const d = f === 1 ? 1 : 0; ddBall(g, 6 + d, 9.4, 1.5, 1.5, CCT.sl); ddBall(g, 10 + d, 9.4, 1.5, 1.5, CCT.sl); ddBall(g, 8 + d, 12, 3, 2.4, CCT.sl); if (f !== 3) for (const x of [6, 9]) { R(g, '#ff6a4a', x + d, 11, 1, 1); } R(g, '#f0a0a0', 8 + d, 13, 1, 1); }, 420);
ddDef('KLX_LADDER', (g) => { const T = DDT.st; for (let y = 1; y < 16; y += 5) { R(g, OUT, 4, y - 1, 8, 4); R(g, DDT.wh[4], 4, y, 8, 1); R(g, DDT.wh[1], 4, y + 1, 8, 1); } for (const x of [2, 11]) { R(g, OUT, x, 0, 4, 16); for (let y = 0; y < 16; y++) { R(g, T[y % 3 === 0 ? 1 : 3], x + 1, y, 1, 1); R(g, T[y % 3 === 1 ? 0 : 2], x + 2, y, 1, 1); } } });
ddDef('FR_BONES', (g, v) => {   // 殘骸：斷了的車輪、折斷的旗桿、一頂破盔
  ccSh(g, 1, 13, 14); ccL(g, (q) => { for (let i = 0; i < 11; i++) { const x = v ? 13 - i : 3 + i; R(q, CCT.wd[3], x, 13 - i, 1, 1); R(q, CCT.wd[1], x, 14 - i, 1, 1); } }); ccL(g, (q) => { for (let i = 0; i < 4; i++) R(q, CCT.rd[i ? 2 : 3], v ? 3 : 9, 3 + i, 4 - (i >> 1), 1); });
  ccL(g, (q) => { ddBall(q, v ? 11 : 5, 10.6, 3.6, 3, CCT.ir); R(q, CCT.ir[3], v ? 7 : 1, 12, 8, 1); R(q, CCT.gd[3], v ? 11 : 5, 7, 1, 2); }); R(g, CCT.ir[0], v ? 12 : 6, 10, 1, 2);
});
ddDef('EXIT', (g) => { ccSh(g, 0, 14, 6); ccSh(g, 10, 14, 6); for (const x of [1, 12]) { efStem(g, x, 3, 3, 11, CCT.wd); ccL(g, (q) => { R(q, CCT.st[3], x - 1, 13, 4, 1); R(q, CCT.st[1], x - 1, 14, 5, 1); }); R(g, CCT.wd[4], x, 3, 3, 1); } for (let x = 4; x < 12; x++) R(g, CCT.cl[3], x, 4 + (x > 4 && x < 11 ? 1 : 0), 1, 1); ccL(g, (q) => { ddBall(q, 8, 9, 2.6, 3, CCT.rd); R(q, CCT.gd[4], 7, 6, 2, 1); R(q, CCT.gd[3], 7, 12, 2, 1); }); R(g, '#ffd070', 7, 8, 2, 2); });
ddDef('QG_PLATE', (g, v) => { if (!v) return; ccL(g, (q) => { ddBox(q, 2, 2, 12, 12, CCT.ir, 2); ddBox(q, 4, 4, 8, 8, CCT.st, 2); }); for (const [x, y] of [[3, 3], [12, 3], [3, 12], [12, 12]]) R(g, CCT.gd[4], x, y, 1, 1); ccL(g, (q) => ddBall(q, 8, 8, 2, 2, CCT.rd)); });
const EF_GLY = [['.oo.oo.', 'oCCCCCo', '.CoooC.', 'oCo.oCo', '.CoooC.', 'oCCCCCo', '.oo.oo.'], ['..oo...', '.oCCo..', 'oCCCCoo', '.oCCCCC', '..oCCo.', '..o..o.', '.......'], ['.......', '.oo..o.', 'oCCooCo', 'CCCCCC.', 'oCCooCo', '.oo..o.', '.......'], ['..oo...', '.o..o..', 'o....oC', 'CCCCCCC', 'o....oC', '.o..o..', '..oo...']];
ddDef('HWX_TILE', (g, v) => { const lit = v > 3, T = lit ? ramp('#ecc45c') : ramp('#94785a'); R(g, '#3a2a26', 0, 0, 16, 16); ddBox(g, 1, 1, 14, 14, T, 1); R(g, T[3], 2, 2, 12, 1); R(g, T[1], 2, 13, 12, 1); PX(g, EF_GLY[v % 4], lit ? { o: '#fff6cc', C: '#fff6cc' } : { o: T[4], C: T[4] }, 5, 5); PX(g, EF_GLY[v % 4], lit ? { o: '#a8502c', C: '#e0503c' } : { o: T[0], C: '#3a2a2e' }, 4, 4); });
ddDef('SS3_WRECK', (g, v) => {   // 沖上岸的東西：半截船板、泡爛的木箱、白布、斷木手
  ccSh(g, 1, 14, 14); const weed = (x, y) => { R(g, '#4a8a5a', x, y, 2, 1); R(g, '#6cae72', x + 1, y + 1, 1, 3); };
  if (v === 0) { ccL(g, (q) => { ddBox(q, 1, 6, 13, 4, DDT.wb, 1); ddBox(q, 3, 10, 12, 4, DDT.wb, 1); }); for (const [x, y] of [[3, 7], [11, 7], [5, 12], [13, 12]]) R(g, DDT.wb[0], x, y, 1, 1); R(g, DDT.cu[4], 6, 7, 3, 1); R(g, DDT.cu[4], 7, 6, 1, 3); R(g, DDT.wb[0], 7, 7, 1, 1); weed(1, 5); weed(12, 10); } else if (v === 1) { ddWood(g, 3, 4, 10); weed(3, 10); weed(11, 5); }
  else if (v === 2) { ccL(g, (q) => { ddBall(q, 8, 10.6, 6.4, 3.8, DB_CL.wht); R(q, DB_CL.wht[1], 5, 10, 1, 4); R(q, DB_CL.wht[1], 9, 9, 1, 5); }); weed(5, 7); weed(11, 9); } else { ccL(g, (q) => { ddBox(q, 1, 8, 9, 5, DDT.wh); R(q, DDT.cu[2], 4, 8, 1, 5); for (let i = 0; i < 3; i++) { R(q, DDT.wh[3], 10, 7 + i * 3, 4 - (i === 2 ? 1 : 0), 1); R(q, DDT.wh[1], 10, 8 + i * 3, 4 - (i === 2 ? 1 : 0), 1); } }); }
});
ddDef('NSB_BARN', (g, v) => { for (const [x, y, r] of v ? [[4, 5, 2.4], [10, 4, 2.8], [6.4, 10, 3], [12, 10.4, 2.2]] : [[3.6, 9, 2.8], [8.6, 5, 2.8], [12.4, 9, 2.4], [8, 12.4, 2.2]]) { ccL(g, (q) => ddBall(q, x, y, r, r * .9, ramp('#b0b8a8'))); ddBall(g, x, y - .4, r * .5, r * .42, ['#2e4444', '#2e4444', '#2e4444', '#3e5c58', '#3e5c58']); } });
const EF_COF = (g, x, y, w, h, T) => ccL(g, (q) => { for (let j = 0; j < h; j++) { const k = j === 0 || j === h - 1 ? 1 : j > h * .6 ? 1 : 0; for (let i = k; i < w - k; i++) { const u = (i + .5) / w; R(q, T[j === 0 ? 4 : u < .2 ? 3 : u < .6 ? 2 : 1], x + i, y + j, 1, 1); } } });
ddDef('YZH_COFFIN', (g, v) => { ccSh(g, 2, 24, 12); EF_COF(g, 2, 1, 12, 23, EF_BLK); R(g, EF_BLK[4], 5, 3, 1, 18); for (const y of [5, 17]) { if (v && y === 5) { R(g, DB_CL.red[2], 3, y, 4, 1); continue; } R(g, DB_CL.red[3], 3, y, 10, 1); R(g, DB_CL.red[1], 3, y + 1, 10, 1); } ccL(g, (q) => { ddBox(q, 6, 8, 5, 7, DDT.yl, 0); }); for (const [x, y, w] of [[7, 9, 3], [8, 10, 1], [7, 11, 3], [7, 13, 3]]) R(g, '#d8483a', x, y, w, 1); });
ddDef('ZX_COFFIN', (g) => { ccSh(g, 1, 14, 14); ccL(g, (q) => { ddBox(q, 1, 5, 14, 10, DDT.wb, 1); }); ccL(g, (q) => { ddBox(q, 0, 2, 16, 6, DDT.wb, 2); R(q, DDT.wb[4], 2, 2, 12, 2); }); ccL(g, (q) => { ddBox(q, 6, 7, 4, 5, DB_CL.wht, 0); }, DDT.wb[0]); R(g, '#8a7a70', 7, 8, 2, 1); R(g, '#8a7a70', 7, 10, 2, 1); });
ddDef('NSA_PDOOR', (g) => { const L = DDT.lq; R(g, OUT, 0, 0, 16, 24); ccBox(g, 1, 1, 14, 22, L); R(g, '#fbf0d4', 3, 3, 10, 14); R(g, '#fff8e8', 3, 3, 5, 6); for (const x of [6, 9]) R(g, L[3], x, 3, 1, 14); for (const y of [6, 11]) R(g, L[3], 3, y, 10, 1); R(g, L[1], 3, 17, 10, 1); ddBox(g, 3, 18, 10, 4, L, 0); R(g, CCT.gd[3], 6, 19, 4, 2); R(g, CCT.gd[4], 6, 19, 2, 1); ccL(g, (q) => R(q, CCT.gd[4], 12, 12, 1, 3)); });
ddDef('FSG_IDOLS', (g, v) => {   // 各地的神像：木台上一尊尊大頭小身的神
  ccSh(g, 0, 24, 16); ccL(g, (q) => { ddBox(q, 0, 19, 16, 6, CCT.wd); R(q, CCT.wd[0], 1, 22, 14, 1); }); R(g, CCT.cl[3], 5, 22, 6, 2); R(g, '#5a4a44', 6, 23, 4, 1);
  const fig = (T, F) => { ccL(g, (q) => ddPot(q, 8, 11, [6, 8, 10, 10, 10, 11, 12, 12], T)); ccL(g, (q) => ddBall(q, 8, 6.4, 5, 5, F || T)); for (const x of [5, 9]) R(g, OUT, x, 6, 2, 1); R(g, T[0], 7, 9, 2, 1); };
  if (v === 0) { fig(CCT.st); R(g, EF_MOSS[1], 5, 2, 4, 1); } if (v === 1) { fig(DDT.wb); for (const y of [13, 16]) R(g, DDT.wb[1], 5, y, 6, 1); } if (v === 2) { fig(DDT.po); R(g, DDT.po[0], 9, 2, 1, 3); R(g, DDT.po[0], 10, 4, 1, 2); R(g, CCT.cl[3], 3, 14, 10, 1); R(g, CCT.cl[1], 7, 15, 2, 2); }
  if (v === 3) { fig(DDT.yl); R(g, '#fffbe0', 4, 4, 1, 2); R(g, CCT.wd[2], 10, 13, 2, 2); R(g, CCT.wd[2], 5, 16, 2, 1); } if (v === 4) { fig(DDT.nb, DDT.bl); for (const x of [5, 9]) { R(g, '#1a1a2a', x, 5, 2, 2); } R(g, '#fbf4e2', 6, 9, 4, 1); R(g, '#e0503c', 7, 1, 2, 2); }
  if (v === 5) [[1, 8, DDT.wh], [5, 5, CCT.cl], [9, 7, CCT.rd], [12, 10, DDT.yl]].forEach(([x, y, T]) => { ccL(g, (q) => ddBox(q, x, y, 3, 19 - y, T)); R(g, OUT, x + 1, y + 2, 1, 4); });
  if (v === 6) { ccL(g, (q) => ddBall(q, 8, 12, 6, 6.6, CCT.st)); ccL(g, (q) => { R(q, CCT.rd[3], 2, 11, 12, 2); R(q, CCT.rd[2], 2, 13, 12, 2); ddBall(q, 8, 13, 2, 2, CCT.rd); R(q, CCT.rd[2], 6, 15, 1, 3); R(q, CCT.rd[1], 9, 15, 1, 3); }); }
  if (v === 7) { ccL(g, (q) => { for (const x of [6, 9]) R(q, DDT.br[2], x, 15, 1, 4); ddBall(q, 7, 12, 4.8, 3.8, DDT.wb); ddBall(q, 10, 7, 3.2, 3, DDT.wb); R(q, DDT.yl[3], 13, 7, 2, 1); R(q, DDT.wb[1], 1, 9, 3, 2); }); R(g, OUT, 11, 6, 1, 1); R(g, DDT.wb[0], 5, 12, 4, 1); R(g, DDT.cu[3], 4, 11, 3, 1); }
});
ddDef('FR_MAT', (g, v) => { const T = DDT.st; ccL(g, (q) => { R(q, T[3], 1, 1, 14, 14); for (let y = 3; y < 14; y += 2) R(q, T[2], 2, y, 12, 1); for (const x of [1, 14]) R(q, CCT.rd[2], x, 1, 1, 14); }); ccL(g, (q) => { ddBox(q, 4, 2, 8, 3, DDT.cd, 1); }); if (v) ccL(g, (q) => { ddBox(q, 2, 7, 12, 7, CCT.sl, 1); R(q, CCT.sl[4], 3, 7, 10, 1); R(q, CCT.rd[2], 2, 11, 12, 1); }); });
ddDef('NSA_SFOXD', (g, v) => {   // 倒了的石狐：歪著的一尊、整個躺下的一尊，都還繫著紅巾
  ccSh(g, 2, 12, 12); const T = CCT.st; if (!v) { ccL(g, (q) => { ddPot(q, 8, 6, [5, 6, 8, 8, 8, 8, 8], T); }); ccL(g, (q) => { R(q, T[3], 4, 0, 2, 3); R(q, T[2], 10, 0, 2, 3); ddBox(q, 4, 2, 8, 5, T, 1); }); for (const x of [6, 9]) R(g, OUT, x, 4, 1, 1); R(g, T[0], 7, 5, 2, 1); R(g, CCT.rd[3], 5, 7, 6, 1); R(g, CCT.rd[2], 9, 8, 2, 2); }
  else { ccL(g, (q) => { ddBall(q, 5.6, 9, 5, 3.2, T); }); ccL(g, (q) => { R(q, T[3], 9, 2, 2, 3); R(q, T[2], 13, 3, 2, 3); ddBox(q, 8, 5, 7, 6, T, 1); }); R(g, OUT, 10, 7, 1, 1); R(g, OUT, 13, 7, 1, 1); R(g, T[0], 11, 8, 2, 1); R(g, CCT.rd[3], 7, 6, 1, 5); R(g, CCT.rd[2], 6, 10, 2, 2); }
});
/* 6D 排在後面的 13 件 */
// 小輪子：深色輪圈、淺木輻、銅軸
const efWhl = (g, x, y) => { ddBall(g, x + .5, y + .5, 3.6, 3.6, [OUT, OUT, OUT, OUT, OUT]); ddBall(g, x + .5, y + .5, 2.6, 2.6, [DDT.wb[2], DDT.wb[2], DDT.wb[3], DDT.wb[3], DDT.wb[4]]); R(g, OUT, x, y - 1, 1, 3); R(g, OUT, x - 1, y, 3, 1); R(g, CCT.gd[4], x, y, 1, 1); };
ddDef('BSX_RECRUIT', (g, v, f) => { ddDesk(g, 6, 16, CCT.wd); ccL(g, (q) => { R(q, CCT.wd[3], 2, 0, 1, 8); const d = f & 1; for (let j = 0; j < 4; j++) R(q, DB_CL.red[j ? 2 : 3], 3, 1 + j, 9 - (j + d) % 2 - (j > 2 ? 1 : 0), 1); }); R(g, CCT.gd[4], 6, 2, 2, 2); ccL(g, (q) => ddPaper(q, 6, 7, 7, 5, 1)); }, 380);
ddDef('DH_RACK', (g, v) => {   // 掛凍魚的橫桿：兩條胖胖的銀魚，桿上積雪
  ccSh(g, 0, 26, 16); ccL(g, (q) => { for (const x of [0, 14]) ccCyl(q, x, 5, 2, 22, CCT.wd); ccLog(q, 0, 4, 16, 3, CCT.wd); }); ccL(g, (q) => { R(q, '#ffffff', 0, 3, 16, 2); R(q, '#dbe6ee', 3, 5, 3, 1); R(q, '#dbe6ee', 10, 5, 2, 1); }, '#7a90a8');
  for (const [i, x] of [[0, 3], [1, 9]]) { const h = 13 - (v + i) % 2 * 2, T = (v + i) % 2 ? ramp('#7ab0c8') : ramp('#9ab4c4'); R(g, CCT.cl[2], x + 1, 7, 1, 1); ccL(g, (q) => { R(q, T[3], x - 1, 8, 1, 2); R(q, T[2], x + 3, 8, 1, 2); R(q, T[2], x, 9, 3, 1); const p = [2]; for (let j = 0; j < h; j++) p.push(j < 2 || j > h - 3 ? 3 : 4); ddPot(q, x + 1.5, 9, p, T); }); R(g, OUT, x + 1, 7 + h, 1, 1); R(g, '#f0a05a', x + 2, 13, 1, 2); R(g, '#ffffff', x, 12, 1, 4); }
});
ddDef('DSX_BOOKCART', (g) => { ccSh(g, 1, 20, 14); ccL(g, (q) => { for (const [x, y, T] of [[2, 5, DDT.bl], [5, 3, DDT.lq], [8, 6, DDT.gn], [11, 4, DDT.og]]) { R(q, T[2], x, y, 3, 12 - y); R(q, T[4], x, y, 1, 12 - y); R(q, T[1], x + 2, y, 1, 12 - y); R(q, CCT.gd[4], x, y + 2, 3, 1); } }); ccL(g, (q) => { ddBox(q, 1, 11, 14, 6, DDT.wb); R(q, DDT.wb[4], 2, 11, 12, 1); R(q, DDT.wb[0], 2, 14, 12, 1); }); efWhl(g, 4, 18); efWhl(g, 12, 18); });
ddDef('FSG_RAGS', (g, v, f) => {   // 晾著的布：竹竿之間三塊補丁布慢慢擺
  for (const x of [0, 14]) dbBamPost(g, x, 2, 21); R(g, OUT, 2, 3, 12, 1); R(g, CCT.cl[4], 2, 4, 12, 1); (v ? [['#5a9a82', 2, 10], ['#e0a848', 7, 8], ['#8a70b8', 11, 11]] : [['#8a70b8', 2, 8], ['#e0a848', 6, 11], ['#d8603e', 11, 8]]).forEach(([c, x, h], i) => { const T = ramp(c); ccL(g, (q) => { for (let j = 0; j < h; j++) { const d = j > 3 ? Math.round(Math.sin(j * .5 - f * Math.PI / 2 + i) * .8) : 0, w = i === 1 && !v ? 4 : 3; R(q, T[d < 0 ? 3 : d > 0 ? 1 : 2], x + d, 5 + j, w, 1); R(q, T[4], x + d, 5 + j, 1, 1); } }); R(g, CCT.cl[3], x + 1, 9, 2, 2); });
}, 420);
ddDef('FSG_DESK', (g) => { ddDesk(g, 5, 14, CCT.wd); ccL(g, (q) => { R(q, CCT.cl[4], 3, 4, 6, 3); }, '#8a5a3c'); R(g, '#8a7a70', 4, 5, 4, 1); ccL(g, (q) => { ddPot(q, 13, 4, [3, 4, 4], DDT.bl); }); R(g, DDT.wh[4], 12, 0, 1, 4); R(g, DDT.wh[2], 14, 1, 1, 3); });
ddDef('FSG_RACK', (g) => { ccSh(g, 0, 26, 16); for (const x of [0, 14]) dbBamPost(g, x, 1, 26); for (const y of [4, 12, 20]) { ccL(g, (q) => { ddWeave(q, 1, y, 14, 4, DDT.st, 1); R(q, '#6cae52', 2, y, 12, 1); R(q, '#4a8a42', 3, y + 1, 10, 1); }); (y === 4 ? [3, 7, 11] : [2, 6, 10]).forEach((x, i) => { ccL(g, (q) => { ddBall(q, x + 1.5, y - (y === 4 ? .6 : 0), y === 4 ? 1.8 : 2, 1.4, DB_CL.wht); }, '#6a7a5a'); if (y > 4) R(g, OUT, x + 2 + (i & 1 ? -1 : 0), y, 1, 1); }); } });
ddDef('QQ3_STRAW', (g, v) => { ccL(g, (q) => { ddBall(q, 8, 9, 7, 5, CC_STRAW); for (let i = 0; i < 12; i++) R(q, CC_STRAW[i % 3 ? 4 : 1], 2 + (h2(i, v, 2360) * 10 | 0), 5 + (h2(i, v, 2361) * 7 | 0), 2, 1); for (const [x, y] of [[0, 9], [14, 7], [3, 13], [12, 13]]) R(q, CC_STRAW[3], x, y, 2, 1); }, '#6a5430'); ccL(g, (q) => { ddBox(q, 5, 6, 7, 5, v ? DDT.pu : DDT.lq, 1); R(q, CCT.cl[3], 7, 8, 2, 2); }); });
ddDef('S3_CART', (g, v, f) => {   // 陷住的貨車：一輪沉在泥坑裡，麻袋、布匹歪在上頭
  ddBall(g, 8, 18.4, 8, 2.6, ['#4a3830', '#4a3830', '#5e4a3c', '#6e5848', '#7e6854']); R(g, '#9ac0d0', 9 + (f & 1), 19, 4, 1); R(g, '#d8eef4', 2 + f, 19, 2, 1); efWhl(g, 12, 15); efWhl(g, 4, 17); ddBall(g, 4, 19, 4, 1.6, ['#4a3830', '#4a3830', '#5e4a3c', '#5e4a3c', '#6e5848']);
  ccL(g, (q) => { for (let x = 0; x < 16; x++) { const y = 10 - (x >> 3); R(q, DDT.wb[4], x, y, 1, 1); R(q, DDT.wb[2], x, y + 1, 1, 2); R(q, DDT.wb[0], x, y + 3, 1, 1); } }); ccL(g, (q) => ddSack(q, 4.5, 10, 7, 7, DDT.st)); ccL(g, (q) => { ddBox(q, 8, 3, 7, 3, DDT.pk); ddBox(q, 8, 6, 7, 3, DDT.bl); R(q, CCT.cl[4], 11, 3, 1, 6); });
}, 420);
ddDef('ST_LTAB', (g, v) => { const W = DDT.wb, a = v === 0 ? 1 : 0, b = v === 2 ? 15 : 16; ccSh(g, 0, 10, 16); R(g, OUT, a ? 0 : 0, 2, 16, 7); R(g, W[4], a, 3, b - a, 1); R(g, W[3], a, 4, b - a, 2); R(g, W[1], a, 6, b - a, 1); R(g, W[0], a, 7, b - a, 1); for (const x of [4, 11]) R(g, W[2], x, 5, 3, 1); if (v !== 1) { const x = v ? 11 : 2; ccL(g, (q) => ddLeg(q, x, 8, 3, W)); } for (const x of v === 1 ? [2, 9] : [v ? 4 : 7]) ccL(g, (q) => ddBowl(q, x, 1, v === 1 ? DDT.wt : DDT.bl, '#f0c878')); });
ddDef('ST_FEED', (g) => { ccSh(g, 0, 8, 16); ccL(g, (q) => { ddBox(q, 1, 2, 14, 7, DDT.wb); }); R(g, DDT.wb[0], 2, 3, 12, 3); ccL(g, (q) => { for (const [x, y] of [[3.6, 3.4], [8, 2.8], [12, 3.4]]) { ddBall(q, x, y, 2, 1.7, DDT.po); } }, DDT.po[0]); for (const x of [4, 8, 12]) { R(g, CCT.bn[4], x + 1, 1, 1, 2); } R(g, DDT.wb[4], 2, 6, 12, 1); });
ddDef('WG3_SIT', (g) => { ccSh(g, 1, 12, 14); ccL(g, (q) => { ddBox(q, 1, 3, 14, 10, EF_PNK, 3); R(q, EF_PNK[4], 4, 4, 8, 1); R(q, EF_PNK[1], 3, 11, 10, 1); }); ccL(g, (q) => { R(q, EF_PNK[1], 7, 7, 2, 1); }, EF_PNK[1]); for (const [x, y] of [[1, 3], [13, 3], [1, 11], [13, 11]]) { R(g, CCT.gd[3], x, y, 2, 2); R(g, CCT.gd[4], x, y, 1, 1); } });
