'use strict';
/* V2-9S 美術補件：棺、柴堆、香爐、屏風、甲架、糧堆、風箱、銅器架、便桶、油燈；十一種寶箱；櫃台、貨架、藥櫃、爐的造型。
 * 接在 art_furn2.js 的那一套上：一筆 YN_S 就多六鎮的變體，格子、圖的大小、擋不擋路都不變。
 *   ysDef(物件, { n 一鎮幾個樣子, ms, sn, fn(g, 第幾個, 第幾格) })  六鎮以外、原來就有的樣子照原來的畫法
 *   YS_BOX           寶箱十一種；ysBoxKind(k) 照圖、鎖、是不是證物或供品判斷用哪種，ysBoxSt(k) 0 關、1 開過、2 掛鎖
 *   ysCounter、ysRackT、ysDrawers、ysForge  櫃台、架身、藥斗、爐的六鎮造型；裡面與上面擺的貨照舊由 art_goods2.js 排
 *   TAG_KEEP         這一格畫出來的低招牌，名牌讓開（see.js seeTags） */
const YS_F = {};   // 物件編號 → 原來的畫法
{ const d0 = defObj; defObj = function (id, w, h, variants, frames, fn) { if (YS_O.has(id)) YS_F[id] = [fn, variants]; return d0.apply(this, arguments); }; }
const YS_O = new Set();
function ysDef(n, S1) {
  const o = O[n], f = S1.fn; YS_O.add(o);
  YN[n] = S1; YN_S[o] = Object.assign({ o }, S1, { fn: (g, v, k) => (YNK.st === 'oth' && v < YS_F[o][1] ? YS_F[o][0](g, v, k) : f(g, v, k)) });
}
const YS_LQ = ramp('#3f9484'), YS_GD = ramp('#ecbc4c'), YS_BIR = ramp('#e8e4da'), YS_LEAF = ramp('#5cb054'), YS_DRF = ramp('#9aa4a4'), YS_DK = '#33202c';
// 一朵小花、一個菱、一輪日頭：各鎮的記號
function ysMark(q, cx, cy, big) {
  const K1 = YNK, dot = (x, y, c, w = 1, h = 1) => R(q, c, cx + x, cy + y, w, h);
  switch (K1.st) {
    case 'wild': for (const [x, y, w] of [[-1, -3, 1], [-2, -2, 3], [-2, -1, 4], [-3, 0, 5], [-2, 1, 4]]) dot(x, y, '#e8703c', w); dot(-1, -1, '#ffd868', 2, 2); dot(-1, 1, '#fff0b0', 2); return;
    case 'guandao': ddBall(q, cx, cy, 3, 3, K1.M); ddBall(q, cx, cy, 1.6, 1.6, K1.C[0]); dot(-1, -1, '#e4f6ff'); return;
    case 'zhenxi': for (let j = -3; j < 4; j++) { const w = 3 - Math.abs(j); dot(-w, j, K1.C[1][2], w * 2 + 1); if (w > 1) dot(-w + 1, j, K1.C[0][4], w * 2 - 1); } dot(0, 0, K1.C[1][2]); return;
    case 'zhenbei': for (const [x, y, w, h] of [[-3, 0, 7, 1], [0, -3, 1, 7], [-2, -2, 1, 1], [2, -2, 1, 1], [-2, 2, 1, 1], [2, 2, 1, 1]]) dot(x, y, '#f4faff', w, h); dot(0, 0, K1.C[0][3]); return;
    case 'zhendong': for (const [x, y] of [[-1, -3], [-3, -1], [1, -1], [-1, 1]]) dot(x, y, YS_GD[4], 2, 2); dot(-1, -1, '#f4a0b0', 2, 2); return;
    case 'zhennan': for (const [x, y] of [[0, -4], [0, 4], [-4, 0], [4, 0], [-3, -3], [3, -3], [-3, 3], [3, 3]]) if (big || x * y) dot(x - (x > 0 ? 1 : 0), y - (y > 0 ? 1 : 0), YS_GD[4]); ddBall(q, cx, cy, 2.4, 2.4, YS_GD); dot(-1, -1, '#d84830', 2, 2); return;
    default: ddBall(q, cx, cy, 2, 2, DDT.br);
  }
}

/* ---------- 櫃台（16×20）：左右接得起來；檯面 y 0–6、正面 y 8–18 ---------- */
const YS_CTOP = {   // 檯面
  wild(g) { const W = YNK.W; R(g, W[4], 0, 1, 16, 1); R(g, W[3], 0, 2, 16, 4); R(g, W[2], 1, 4, 6, 1); R(g, W[2], 10, 3, 4, 1); for (let x = 0; x < 16; x += 4) { R(g, YNK.BK[4], x, 6, 3, 1); R(g, YNK.BK[1], x + 3, 6, 1, 1); } },
  guandao(g) { [[0, 6, YNK.W], [6, 4, YS_DRF], [10, 6, ramp('#b08a62')]].forEach(([x, w, T]) => { R(g, T[3], x, 1, w, 5); R(g, T[4], x, 1, w, 1); R(g, T[1], x + w - 1, 1, 1, 5); R(g, T[1], x, 6, w, 1); }); for (const x of [2, 8, 13]) R(g, YNK.M[4], x, 4, 1, 1); },
  zhenxi(g) { const T = YNK.BK; R(g, T[4], 0, 0, 16, 2); R(g, T[4], 0, 2, 16, 3); R(g, T[3], 0, 5, 16, 1); R(g, T[2], 0, 6, 16, 1); for (const [x, y] of [[2, 3], [7, 2], [12, 4]]) R(g, T[3], x, y, 2, 1); },
  zhenbei(g) { const T = YNK.BK; R(g, T[4], 0, 0, 16, 3); R(g, T[4], 0, 2, 16, 3); R(g, '#e4eaf4', 0, 1, 16, 1); R(g, T[3], 0, 5, 16, 2); R(g, T[1], 0, 1, 1, 6); R(g, T[2], 6, 3, 3, 1); R(g, T[2], 11, 4, 2, 1); },
  zhendong(g) { const T = YS_LQ; R(g, T[4], 0, 1, 16, 1); R(g, T[3], 0, 2, 16, 3); R(g, T[4], 2, 3, 5, 1); R(g, YS_GD[4], 0, 5, 16, 1); R(g, YS_GD[2], 0, 6, 16, 1); for (let x = 1; x < 16; x += 4) R(g, T[1], x, 6, 2, 1); },
  zhennan(g) { for (let j = 1; j < 5; j++) for (let i = 0; i < 16; i++) R(g, YN_RAT[(i + j) & 1 ? 3 : (i >> 1) + j & 1 ? 4 : 2], i, j, 1, 1); R(g, YNK.BK[4], 0, 5, 16, 1); R(g, YNK.BK[2], 0, 6, 16, 1); for (let x = 1; x < 16; x += 3) R(g, YS_GD[4], x, 6, 1, 1); }
};
const YS_CFR = {   // 正面：v 0 素、1–3 各一種花樣
  wild(g, v) {
    const B = YNK.BK; ccBrick(g, 0, 8, 16, 11, B, 4, 8, 3); for (let x = 0; x < 16; x += 8) R(g, B[4], x, 8, 5, 1);
    if (v === 1) { ccArch(g, 3, 9, 10, 9, B[0]); ccArch(g, 4, 10, 8, 8, YS_DK); ccL(g, (q) => { ddPot(q, 8, 12, [4, 4, 6, 6, 6, 4], YNK.J[0]); R(q, YN_CR[4], 6, 14, 4, 1); }); }
    if (v === 2) for (const [x, i] of [[1, 0], [9, 1]]) { ccL(g, (q) => ddBox(q, x + 1, 10, 5, 6, i ? YNK.C[1] : DDT.yl, 0)); R(g, YN_CR[4], x + 3, 11, 1, 4); R(g, YN_CR[4], x + 2, 12, 3, 1); }
    if (v === 3) { ccArch(g, 2, 9, 12, 9, B[0]); ccArch(g, 3, 10, 10, 8, YS_DK); ccL(g, (q) => { for (const [x, y] of [[5, 16], [8, 16], [11, 16], [6.5, 13.4], [9.5, 13.4]]) { ddBall(q, x, y, 1.7, 1.6, DDT.wh); R(q, DDT.wb[1], Math.round(x) - 1, Math.round(y) - 1, 1, 1); } }); }
  },
  guandao(g, v) {
    const P = [YNK.W, YNK.D, YS_DRF, ramp('#b08a62'), YNK.D]; let x = 0; [4, 3, 4, 2, 3].forEach((w, i) => { const T = P[(i + (v === 3 ? 2 : 0)) % 5]; R(g, T[2], x, 8, w, 11); R(g, T[3], x, 8, 1, 11); R(g, T[0], x + w - 1, 8, 1, 11); R(g, T[4], x, 8, w - 1, 1); R(g, T[1], x + 1, 12 + i % 3, 1, 3); R(g, YNK.M[4], x + (w >> 1) - (w > 3 ? 1 : 0), i & 1 ? 9 : 16, 1, 1); x += w; });
    if (v === 1) ccL(g, (q) => { for (let i = 0; i < 12; i++) { const y = 16 - (i >> 1); R(q, P[3][4], 2 + i, y - 2, 1, 1); R(q, P[3][3], 2 + i, y - 1, 1, 2); } R(q, YNK.M[4], 3, 15, 1, 1); R(q, YNK.M[4], 12, 11, 1, 1); });
    if (v === 2) { ccL(g, (q) => ddBall(q, 8, 13, 4.6, 4.6, YNK.M)); ddBall(g, 8, 13, 3, 3, [OUT, '#24506c', '#3a7ca0', '#5cb0d0', '#a8e4f4']); R(g, '#f0fbff', 6, 11, 2, 1); }
    if (v === 3) { for (const y of [10, 15]) for (let i = 0; i < 16; i++) { R(g, YN_ROPE[i & 1 ? 4 : 3], i, y, 1, 1); R(g, YN_ROPE[i & 1 ? 2 : 1], i, y + 1, 1, 1); } ccL(g, (q) => ddBall(q, 8, 13, 2.4, 2.4, YN_ROPE)); }
  },
  zhenxi(g, v) {
    const T = YNK.BK; R(g, T[3], 0, 8, 16, 11); for (let j = 0; j < 4; j++) for (let i = 0; i < 16; i++) { const y = 9 + j * 3 + ([0, 0, 1, 1][(i + j * 5 >> 2) & 3]); R(g, T[2], i, y, 1, 1); if (y < 18) R(g, T[4], i, y + 1, 1, 1); } R(g, T[1], 0, 17, 16, 2); R(g, T[1], 0, 8, 16, 1);
    for (const [x, y] of [[1, 12], [14, 15], [13, 10]]) R(g, YN_ROPE[4], x, y, 2, 1);
    if (v === 1) { ccArch(g, 4, 9, 8, 9, T[1]); ccArch(g, 5, 10, 6, 8, YS_DK); ccL(g, (q) => ddPot(q, 8, 15, [6, 4], YNK.J[1])); ddFlm(g, 8, 15, 0, 0); }
    if (v === 2) { for (let i = 0; i < 16; i++) { const d = Math.abs(i % 8 - 4); R(g, YNK.C[1][2], i, 10 + d, 1, 2); R(g, YNK.C[0][3], i, 12 + d, 1, 1); } }
    if (v === 3) ccL(g, (q) => { R(q, YNK.C[2][2], 3, 7, 10, 9); for (let i = 3; i < 13; i++) for (let j = 8; j < 15; j++) if ((i + j) % 4 === 0) R(q, YNK.C[0][4], i, j, 1, 1); R(q, YNK.C[1][2], 3, 9, 10, 1); R(q, YNK.C[1][2], 3, 14, 10, 1); for (let i = 3; i < 13; i += 2) R(q, YN_ROPE[4], i, 16, 1, 1); });
  },
  zhenbei(g, v) {
    const T = YNK.BK; R(g, T[0], 0, 8, 16, 11); for (const [x, y, w, h, i] of [[0, 8, 10, 5, 0], [11, 8, 5, 5, 1], [0, 14, 5, 5, 1], [6, 14, 10, 5, 0]]) { R(g, T[i ? 2 : 3], x, y, w, h); R(g, T[4], x, y, w - 1, 1); R(g, T[1], x, y + h - 1, w, 1); }
    // 檯面垂下來的一圈毛
    for (let i = 0; i < 16; i++) { const h = [1, 2, 2, 1][i & 3]; R(g, YN_CR[4], i, 7, 1, h); R(g, YN_CR[2], i, 7 + h, 1, 1); }
    if (v === 1) ccL(g, (q) => { const C = YNK.C[0]; R(q, C[2], 3, 8, 10, 8); R(q, C[3], 3, 8, 2, 8); ysMark(q, 8, 12); for (let i = 3; i < 13; i += 2) R(q, YN_CR[4], i, 16, 1, 1); });
    if (v === 2) { ccL(g, (q) => { ddBall(q, 8, 12, 2.6, 2.4, YNK.M); }); ccL(g, (q) => { R(q, YNK.M[3], 6, 14, 1, 3); R(q, YNK.M[2], 9, 14, 1, 3); R(q, YNK.M[4], 6, 17, 4, 1); }); }
    if (v === 3) for (const [x, h] of [[1, 4], [4, 6], [9, 5], [12, 7]]) { R(g, '#e8f8ff', x, 9, 2, h - 2); R(g, '#9cd0ec', x + 1, 9, 1, h - 1); R(g, '#e8f8ff', x, 7 + h, 1, 1); }
  },
  zhendong(g, v) {
    const T = YS_LQ, M = YS_GD; R(g, T[2], 0, 8, 16, 11); R(g, T[1], 0, 8, 16, 1); R(g, M[3], 1, 9, 14, 1); R(g, M[2], 1, 17, 14, 1); R(g, M[3], 1, 9, 1, 9); R(g, M[2], 14, 9, 1, 9); R(g, T[3], 2, 10, 12, 1); R(g, T[0], 0, 18, 16, 1); for (const [x, y] of [[2, 10], [13, 10], [2, 16], [13, 16]]) R(g, M[4], x, y, 1, 1);
    if (v === 0) R(g, T[3], 4, 12, 8, 3);
    if (v === 1) { ysMark(g, 8, 14); for (const [x, y] of [[3, 14], [11, 14]]) { R(g, YS_LEAF[4], x, y, 2, 1); R(g, YS_LEAF[2], x, y + 1, 2, 1); } }
    if (v === 2) for (const [x, y] of [[3, 13], [8, 12]]) { R(g, M[4], x + 1, y - 1, 3, 1); R(g, M[4], x, y, 1, 2); R(g, M[3], x + 1, y + 2, 5, 1); R(g, M[3], x + 4, y, 1, 1); R(g, M[4], x + 2, y + 1, 1, 1); }
    if (v === 3) { R(g, YS_DK, 3, 11, 10, 5); R(g, '#f8e8b8', 4, 11, 8, 5); for (const x of [3, 6, 9, 12]) R(g, M[2], x, 11, 1, 5); R(g, M[2], 3, 13, 10, 1); }
  },
  zhennan(g, v) {
    const T = YNK.BK; R(g, T[2], 0, 8, 16, 11); R(g, T[4], 0, 8, 16, 1); R(g, T[3], 0, 9, 16, 5); R(g, T[1], 0, 17, 16, 2); R(g, YS_GD[3], 0, 16, 16, 1); for (let x = 0; x < 16; x += 2) R(g, YS_GD[1], x, 16, 1, 1);
    if (v === 1) ysMark(g, 8, 12, 1);
    if (v === 2) { ccL(g, (q) => { for (let j = 0; j < 5; j++) for (let i = 0; i < 11; i++) R(q, YN_RAT[(i + j) & 1 ? 3 : (i >> 1) + (j >> 1) & 1 ? 2 : 4], 3 + i, 10 + j, 1, 1); }, T[0]); }
    if (v === 3) for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) { const C = [YNK.C[2], DDT.yl, YNK.J[0], YNK.C[3]][(i + j * 2) % 4], x = 1 + i * 3, y = 10 + j * 3; R(g, C[3], x, y, 2, 2); R(g, C[4], x, y, 1, 1); }
  }
};
{ const K0 = ykCounter; ykCounter = function (g, kind, v) {
  const s = YNK.st; if (!YS_CTOP[s]) return K0.apply(this, arguments);
  R(g, OUT, 0, 0, 16, 20); YS_CTOP[s](g); YS_CFR[s](g, v);
  if (v === 0 && kind) { const T = ramp(YKFC[kind]), F = YKF[kind], w = F[0].length; R(g, OUT, 1, 8, 14, 10); R(g, T[2], 2, 8, 12, 9); R(g, T[3], 2, 8, 1, 9); R(g, T[1], 13, 8, 1, 9); for (let x = 2; x < 14; x += 4) R(g, T[1], x, 17, 2, 1); R(g, YKC.Y, 2, 16, 12, 1); ykS(g, 8 - (w >> 1), 16 - (F.length < 7 ? 1 : 0), F); }
  ccL(g, (q) => { if (v === 0) { if (kind) YKSMP[kind](q); } else if (v === 1) YKTOP.abacus(q, 3); else if (v === 2) YKTOP[!kind || kind === 'shu' || kind === 'zhen' ? 'book' : 'till'](q, 3); else if (!kind || /shi|jiu|cha|jia/.test(kind)) YKTOP.pot(q, 1); });
  if (v === 3 && kind && !/shi|jiu|cha|jia/.test(kind)) YKTOP.scale(g, 3);
}; }
ysDef('COUNTER', { fn: (g, v) => ykCounter(g, null, v) });

/* ---------- 貨架的架身：兩層的位置跟原來一樣，頂、柱、層板、腳照鎮 ---------- */
function ysRackT(g, top, m) {   // 裡面兩格留空、暗的
  const st = YNK.st, W = YNK.W, B = YNK.BK, t = top, boards = [m, 23], h = 24 - t;
  ccSh(g, 0, 24, 16);
  const in2 = () => { for (const [a, b] of [[t + 3, m], [m + 2, 23]]) { R(g, st === 'zhendong' ? '#1f3c3c' : YS_DK, 2, a, 12, b - a); R(g, 'rgba(20,12,30,.4)', 2, a, 12, 1); } };
  const corner = (T, w) => { for (const a of [t + 3, m + 2]) { R(g, T, 2, a, w, 1); R(g, T, 14 - w, a, w, 1); R(g, T, 2, a + 1, 1, 1); R(g, T, 13, a + 1, 1, 1); } };
  switch (st) {
    case 'wild':
      ccL(g, (q) => { R(q, B[2], 1, t + 1, 14, h); for (let y = t + 2, i = 0; y < 25; y += 3, i++) for (const x of [1, 14]) { R(q, B[i & 1 ? 3 : 2], x, y, 1, 2); R(q, B[0], x, y + 2, 1, 1); } for (const x of [1, 6, 11]) { R(q, B[3], x, t, 4, 2); R(q, B[4], x, t, 4, 1); } R(q, B[1], 1, t + 2, 14, 1); });
      in2(); corner(B[1], 1); break;
    case 'guandao': {
      const P = [W, YS_DRF, ramp('#b08a62')]; ccL(g, (q) => { R(q, P[1][3], 1, t + 2, 1, h - 1); R(q, P[0][2], 14, t + 3, 1, h - 2); R(q, W[2], 2, t + 2, 12, h - 1); R(q, P[2][4], 0, t, 11, 1); R(q, P[2][3], 0, t + 1, 11, 1); R(q, P[0][4], 9, t + 1, 7, 1); R(q, P[0][2], 9, t + 2, 7, 1); });
      in2(); R(g, YNK.M[4], 1, t + 1, 1, 1); R(g, YNK.M[4], 13, t + 1, 1, 1); ccL(g, (q) => { for (let i = 0; i < 4; i++) R(q, P[2][i ? 3 : 4], 12 + i, 21 + (i >> 1), 1, 2); }); break; }
    case 'zhenxi':
      ccL(g, (q) => { ddPot(q, 8, t, [8, 12, 14, ...Array(h - 6).fill(14), 16, 16, 16], B); R(q, B[3], 1, t + 3, 2, h - 4); R(q, B[4], 5, t, 5, 1); for (let y = t + 6; y < 22; y += 4) { R(q, B[1], 1, y, 1, 1); R(q, B[0], 14, y, 1, 1); } });
      in2(); corner(B[2], 3); R(g, B[4], 3, t + 2, 8, 1); break;
    case 'zhenbei':
      ccL(g, (q) => { ddBox(q, 1, t + 1, 14, h, B, 0); R(q, B[4], 0, t, 16, 1); R(q, B[3], 0, t + 1, 16, 1); for (const y of [t + 8, m + 6]) { R(q, B[0], 1, y, 1, 1); R(q, B[0], 14, y, 1, 1); } R(q, B[3], 0, 23, 16, 2); });
      in2(); for (let i = 1; i < 15; i++) { const n = [2, 3, 2, 1][i & 3]; R(g, YN_CR[4], i, t + 1, 1, n); R(g, i % 4 === 1 ? YNK.C[0][3] : YN_CR[2], i, t + 1 + n, 1, 1); } break;
    case 'zhendong':
      ccL(g, (q) => { ddBox(q, 1, t + 1, 14, h, YS_LQ, 0); R(q, YS_LQ[3], 0, t + 1, 16, 1); R(q, YS_GD[4], 0, t, 2, 1); R(q, YS_GD[4], 14, t, 2, 1); R(q, YS_GD[2], 2, t + 2, 12, 1); R(q, YS_GD[4], 7, t, 2, 2); R(q, '#f4a0b0', 7, t + 1, 2, 1); });
      in2(); corner(YS_GD[3], 2); break;
    case 'zhennan':
      ccL(g, (q) => { ddBox(q, 1, t + 2, 14, h - 1, W, 0); R(q, W[4], 1, t + 2, 14, 1); ddBall(q, 8, t + 2, 3.4, 2.2, YS_GD); for (const x of [1, 14]) for (const y of [t + 4, m - 2, m + 5, 20]) R(q, YS_GD[4], x, y, 1, 1); });
      in2(); break;
    default:
  }
  // 層板
  const T = st === 'wild' ? W : st === 'guandao' ? ramp('#b08a62') : st === 'zhendong' ? YS_LQ : st === 'zhennan' ? YN_RAT : B;
  for (const y of boards) { R(g, T[4], 1, y, 14, 1); R(g, T[1], 1, y + 1, 14, 1); if (st === 'zhendong') R(g, YS_GD[3], 1, y + 1, 14, 1); if (st === 'zhennan') for (let i = 1; i < 15; i += 2) R(g, T[2], i, y, 1, 1); if (st === 'zhenxi') for (const x of [3, 11]) R(g, YN_ROPE[4], x, y + 1, 2, 1); }
}
{ const K0 = ykRack; ykRack = function (g, W, top = 0) {
  if (!YS_CTOP[YNK.st]) return K0.apply(this, arguments);
  const m = top + 2 + (20 - top >> 1); ysRackT(g, top, m); return [m, 23];
}; }
ysDef('SHELF', { fn: (g, v) => YK_SHELF[['jia', 'yao', 'za'][v % 3]](g, v) });

/* ---------- 藥櫃：一格一個斗，拉手、籤條、斗的大小與形狀照鎮；頂上擺的藥罐照原來 ---------- */
const YS_DRW = {
  wild(g, y0) { const B = YNK.BK, W = YNK.W; ccL(g, (q) => { ddBox(q, 0, y0, 16, 25 - y0, W, 0); R(q, W[4], 0, y0, 16, 1); ccBrick(q, 0, 22, 16, 3, B, 3, 5, 2); });
    return { cols: [1, 6, 11], rows: 3, w: 4, h: 3, T: YNK.C[3], face(x, y) { ddBox(g, x, y, 4, 3, YN_CR, 0); R(g, '#e8703c', x + 1, y + 1, 2, 1); } }; },
  guandao(g, y0) { const W = YNK.D; ccL(g, (q) => { ddBox(q, 0, y0, 16, 25 - y0, W, 0); R(q, YS_DRF[4], 0, y0, 9, 1); R(q, YNK.W[4], 9, y0, 7, 1); });
    const P = [YNK.W, YS_DRF, ramp('#b08a62')]; return { cells: [[1, 0, 6], [8, 0, 3], [12, 0, 3], [1, 1, 3], [5, 1, 3], [9, 1, 6], [1, 2, 8], [10, 2, 5]], h: 3, face(x, y, w, i) { ddBox(g, x, y, w, 3, P[i % 3], 0); R(g, YNK.M[4], x + (w >> 1) - 1, y + 1, 2, 1); } }; },
  zhenxi(g, y0) { const T = YNK.BK; ccL(g, (q) => { ddBox(q, 0, y0, 16, 25 - y0, T, 1); R(q, T[4], 1, y0, 14, 1); R(q, T[1], 0, 23, 16, 1); });
    return { cols: [1, 6, 11], rows: 3, w: 4, h: 3, face(x, y, w, i) { R(g, T[1], x, y, 4, 3); R(g, YS_DK, x + 1, y - (i < 3 ? 0 : 1), 2, 1); R(g, YS_DK, x, y, 4, 3); ddBall(g, x + 2, y + 2.2, 1.9, 1.4, [YKT.grn, YKT.org, YN_ROPE, YKT.red][(i * 3 + 1) % 4]); R(g, T[4], x, y + 3, 4, 1); } }; },
  zhenbei(g, y0) { const T = YNK.BK; ccL(g, (q) => { ddBox(q, 0, y0, 16, 25 - y0, T, 0); R(q, T[4], 0, y0, 16, 1); R(q, T[3], 0, 23, 16, 2); });
    return { cols: [1, 8], rows: 3, w: 7, h: 3, face(x, y, w, i) { ddBox(g, x, y, 7, 3, YNK.W, 0); R(g, YN_CR[4], x + 1, y + 1, 2, 1); R(g, YNK.C[i % 3][3], x + 4, y + 1, 2, 2); R(g, YNK.C[i % 3][1], x + 4, y + 3, 1, 1); } }; },
  zhendong(g, y0) { const T = YS_LQ; ccL(g, (q) => { ddBox(q, 0, y0, 16, 25 - y0, T, 0); R(q, YS_GD[4], 0, y0, 16, 1); R(q, YS_GD[2], 0, 23, 16, 1); });
    return { cols: [1, 5, 9, 13], rows: 4, w: 3, h: 2, gap: 3, face(x, y, w, i) { const u = x === 13 ? 2 : 3; R(g, T[3], x, y, u, 2); R(g, T[4], x, y, u, 1); R(g, YS_GD[4], x + 1, y + 1, 1, 1); } }; },
  zhennan(g, y0) { const T = YNK.W; ccL(g, (q) => { ddBox(q, 0, y0, 16, 25 - y0, T, 0); R(q, T[4], 0, y0, 16, 1); for (const x of [0, 15]) for (const y of [y0 + 2, 18, 23]) R(q, YS_GD[4], x, y, 1, 1); });
    return { cols: [1, 8], rows: 3, w: 6, h: 3, face(x, y, w, i) { for (let j = 0; j < 3; j++) for (let a = 0; a < 7 - (x > 1 ? 0 : 1); a++) R(g, YN_RAT[(a + j) & 1 ? 3 : 2], x + a, y + j, 1, 1); R(g, YN_RAT[4], x, y, 6, 1); R(g, [YNK.C[1], YNK.C[2], YNK.C[0]][i % 3][3], x + 2, y + 1, 2, 2); } }; }
};
function ysDrawers(g, y0, v) {
  const D = YS_DRW[YNK.st](g, y0), n = Math.floor((22 - y0) / (D.gap || 4)), L = D.cells || Array.from({ length: Math.max(D.rows, n) }, (_, r) => D.cols.map(x => [x, r, D.w])).flat(); ccSh(g, 0, 25, 16);
  L.forEach(([x, r, w], i) => { const y = y0 + 2 + r * (D.gap || 4) + (D.gap || !r ? 0 : 1); if (y + D.h > 24) return; R(g, YS_DK, x, y + D.h, w, 1); D.face(x, y, w, i); });
  // 拉開的那一斗：裡頭的藥草冒出來
  const o = L.filter(c => c[1] === 1)[v % 3 % L.filter(c => c[1] === 1).length], y = y0 + 2 + (D.gap || 5), w = Math.min(o[2], 5); R(g, YKC.G, o[0], y - 1, w, 1); R(g, YKC.g, o[0] + 1, y, w - 1, 1); R(g, YN_CR[4], o[0], y + 1, w, 1); R(g, YN_CR[2], o[0], y + 2, w, 1);
}
{ const Y0 = YK_SHELF.yao; YK_SHELF.yao = function (g, v) {
  if (!YS_DRW[YNK.st]) return Y0.apply(this, arguments);
  ysDrawers(g, 9, v); ccL(g, (q) => { if (v === 0) { YKG.mjar(q, 1, 9); YKG.gourd(q, 9, 9); } if (v === 1) { YKG.herb(q, 1, 9); YKG.mjar(q, 9, 9, 'G'); } if (v === 2) { YKG.mortar(q, 1, 9); YKG.gourd(q, 9, 9, YKT.teal); } });
}; }
ysDef('ZX_MEDCAB', { n: 3, fn: (g, v) => ccDraw(g, 4, (q) => YK_SHELF.yao(q, v)) });

/* ---------- 爐：煙罩、爐口、煙囪頂照鎮；爐膛裡的火照原來 ---------- */
// 煙罩：y 7–16，上窄下寬；T 料
function ysHood(g, T, fn) {
  for (let y = 7; y < 18; y++) { const w = y < 13 ? 10 + (y - 7) * 2 : 24, x = 10 - (w >> 1); R(g, OUT, x, y, w, 1); if (y > 7 && y < 17) { R(g, T[2], x + 1, y, w - 2, 1); R(g, T[3], x + 1, y, Math.max(2, w >> 2), 1); R(g, T[1], x + w - 4, y, 3, 1); } }
  R(g, T[4], 1, 13, 14, 1); R(g, T[1], -1, 16, 22, 1); if (fn) fn();
}
const ysRing = (g, x, y, w, h, T) => { R(g, T[4], x, y, w, 1); R(g, T[3], x - 1, y + 1, 1, h - 1); R(g, T[1], x + w, y + 1, 1, h - 1); };   // 爐口的一圈
const YS_FORGE = {
  wild(g, k) { const B = YNK.BK;
    if (k === 0) { ccL(g, (q) => { ddPot(q, 10, 7, [8, 12, 15, 17, 19, 20, 20, 20, 20, 20], B); }); for (let y = 9; y < 17; y += 3) for (let x = 2 + (y % 2) * 2; x < 18; x += 5) R(g, B[1], x, y, 3, 1); R(g, B[4], 5, 9, 5, 1); R(g, B[4], 3, 11, 3, 1); R(g, B[0], 4, 15, 12, 1); }
    if (k === 1) for (let x = 2; x < 18; x += 4) { R(g, B[4], x, 21, 3, 1); R(g, B[2], x, 22, 3, 1); } },
  guandao(g, k) { const M = YNK.M;
    if (k === 0) { ysHood(g, CCT.sl, () => { ccL(g, (q) => { ddBox(q, 11, 9, 5, 4, YS_DRF, 0); }); for (const [x, y] of [[11, 9], [15, 12], [1, 14], [6, 14], [18, 14]]) R(g, '#e4ecf4', x, y, 1, 1); R(g, YNK.C[2][2], 3, 11, 3, 2); }); ccL(g, (q) => { ddBox(q, 6, 4, 8, 3, CCT.sl, 0); ddPot(q, 10, 0, [6, 10, 12], CCT.sl); }); }
    if (k === 1) { R(g, M[2], 2, 22, 16, 1); R(g, M[4], 2, 22, 5, 1); for (const x of [3, 9, 15]) R(g, OUT, x, 22, 1, 1); }
    for (const x of k === 0 ? [9, 11] : k === 1 ? [8, 10, 12] : [9, 11]) R(g, M[1], x, k === 0 ? 26 : k === 1 ? 27 : 28, 1, 3); },
  zhenxi(g, k) { const T = YNK.BK, C = YNK.C;
    if (k === 0) ysHood(g, T, () => { for (let i = 0; i < 20; i++) { const d = Math.abs(i % 6 - 3); R(g, C[1][2], i, 12 + d, 1, 1); if (d > 1) R(g, C[0][4], i, 11 + d, 1, 1); } });
    if (k === 1) for (let i = 2; i < 18; i++) R(g, i & 1 ? C[1][2] : C[0][3], i, 21 + (i >> 1 & 1), 1, 1); },
  zhenbei(g, k) { const T = YNK.BK;
    if (k === 0) ysHood(g, ramp('#98a4bc'), () => { ysMark(g, 9, 11); for (let i = -1; i < 21; i++) { const n = [1, 2, 2, 1][i & 3]; R(g, YN_CR[4], i, 15, 1, n); R(g, YN_CR[2], i, 15 + n, 1, 1); } });
    if (k === 0) { R(g, T[4], 5, 24, 10, 1); R(g, T[2], 5, 25, 10, 1); }
    if (k === 1) for (let i = 2; i < 18; i++) { R(g, YN_CR[4], i, 21, 1, 1 + (i & 1)); } },
  zhendong(g, k) { const T = YS_LQ, M = YS_GD;
    if (k === 0) ysHood(g, T, () => { for (let x = 1; x < 19; x += 3) R(g, T[1], x, 13, 1, 3); R(g, M[4], -1, 16, 22, 1); R(g, OUT, -2, 13, 2, 3); R(g, OUT, 20, 13, 2, 3); R(g, M[4], -1, 14, 1, 2); R(g, M[4], 20, 14, 1, 2); ysMark(g, 10, 11); });
    if (k === 1) for (let x = 2; x < 18; x += 4) { R(g, '#f6faf6', x, 21, 4, 2); R(g, DDT.bl[2], x + 1, 21, 2, 1); R(g, DDT.bl[3], x, 22, 1, 1); } },
  zhennan(g, k) { const T = DDT.cu, M = YS_GD;
    if (k === 0) ysHood(g, T, () => { R(g, M[4], 0, 15, 20, 1); for (let x = 0; x < 20; x += 3) R(g, M[2], x, 15, 1, 1); ysMark(g, 10, 11, 1); });
    if (k === 1) for (let x = 2; x < 18; x += 2) R(g, [YNK.C[2][3], M[4], YNK.C[3][3]][(x >> 1) % 3], x, 21, 2, 2); }
};
function ysForge(g, v) {
  const st = YNK.st, k = v % 3, T = st === 'zhendong' || st === 'zhennan' ? YS_GD : st === 'guandao' ? YNK.M : st === 'zhenxi' ? YN_ROPE : YNK.BK;
  YS_FORGE[st](g, k);
  if (k === 0) { if (st === 'wild' || st === 'zhenxi' || st === 'zhendong') { R(g, YNK.BK[2], 7, 25, 1, 1); R(g, YNK.BK[2], 12, 25, 1, 1); } if (st !== 'zhenbei') ysRing(g, 7, 24, 6, 7, T); }
  if (k === 1) { if (st !== 'guandao') for (const x of [6, 13]) R(g, YNK.BK[2], x, 25, 1, 2); ysRing(g, 7, 24, 6, 8, T); }
  if (k === 2) { const J = YNK.J[1]; ccL(g, (q) => { ddPot(q, 10, 16, [6, 8, 10, 10, 10, 8, 6], J); R(q, J[4], 7, 16, 4, 1); ddLeg(q, 15, 18, 2, YNK.D); ddBall(q, 10, 14.6, 1.4, 1.2, YNK.W); }); ysRing(g, 8, 26, 4, 5, T); }
}
{ const S1 = YN_S[O.FURNACE], re = S1.re; YS_O.add(O.FURNACE); delete S1.re;
  S1.fn = (g, v, f) => {
    const st = YNK.st; if (st === 'oth') return YS_F[O.FURNACE][0](g, v, f);
    // 火要在最上面：先畫底、換料、加造型，再把原圖裡的火搬回來
    const [c, q] = mkc(24, 36); YS_F[O.FURNACE][0](q, v, f); re(q); const d = q.getImageData(0, 0, 24, 36), px = [];
    for (let i = 0; i < d.data.length; i += 4) if (d.data[i] > 175 && d.data[i] - d.data[i + 2] > 95 && (i >> 2) / 24 >= 12 && (v % 3 !== 1 || (i >> 2) / 24 >= 24) && YS_HOT.has(d.data[i] << 16 | d.data[i + 1] << 8 | d.data[i + 2])) px.push(i);
    ysForge(q, v); q.setTransform(1, 0, 0, 1, 0, 0); for (const i of px) R(q, `rgb(${d.data[i]},${d.data[i + 1]},${d.data[i + 2]})`, (i >> 2) % 24, (i >> 2) / 24 | 0, 1, 1); g.drawImage(c, 0, 0);
  };
}
const YS_HOT = new Set([...CCF, '#ffe7a3', '#f6a23c', '#c8402a', '#e8672e', '#f6b23c'].map(h => parseInt(h.slice(1), 16)));

/* ---------- 棺：一口薄棺，沒上漆，蓋上一張寫日子的紙；擺花、蓋布 ---------- */
ysDef('ZX_COFFIN', { n: 3, sn: 0, fn(g, v) {   // 頭朝外擱在兩條長凳上：蓋子往裡縮，前頭一塊圓拱的檔板
  const st = YNK.st, W = YNK.W, M = st === 'guandao' ? YNK.M[4] : st === 'zhenbei' ? YN_CR[4] : st === 'zhenxi' ? YN_ROPE[4] : st === 'wild' ? YNK.D[3] : YS_GD[4]; ccSh(g, 1, 14, 14);
  ccL(g, (q) => { for (const x of [2, 12]) ddLeg(q, x, 13, 2, YNK.D); });
  ccL(g, (q) => { for (let y = 0; y < 8; y++) { const w = 7 + y, x = 8 - (w >> 1); R(q, W[3], x, y, w, 1); R(q, W[4], x, y, 2, 1); R(q, W[1], x + w - 2, y, 2, 1); } R(q, W[4], 7, 0, 1, 7); R(q, W[2], 5, 2, 1, 5);
    if (st === 'guandao') { R(q, YS_DRF[3], 9, 2, 2, 5); R(q, YS_DRF[4], 9, 2, 2, 1); } if (st === 'zhenxi') for (const y of [2, 5]) for (let i = 0; i < 7 + y; i++) R(q, YN_ROPE[i & 1 ? 4 : 2], 8 - (7 + y >> 1) + i, y, 1, 1);
    if (st === 'zhenbei') for (let i = 0; i < 9; i++) { R(q, YN_CR[4], 4 + i, 1, 1, 3 + (i & 1)); R(q, YN_CR[2], 4 + i, 4 + (i & 1), 1, 1); } });
  if (v === 1) ccL(g, (q) => { R(q, YNK.C[0][2], 5, 0, 6, 8); R(q, YNK.C[0][3], 5, 0, 2, 8); R(q, YNK.C[0][4], 5, 1, 6, 1); });
  ccL(g, (q) => { ddPot(q, 8, 7, [12, 14, 16, 16, 14, 14, 12], W); R(q, W[4], 3, 7, 8, 1); R(q, M, 1, 12, 13, 1); });
  // 前頭一個圓的「壽」；擺花的那口掛一串白花
  ccL(g, (q) => ddBall(q, 8, 10, 2.6, 2.2, v === 1 ? YNK.C[0] : YN_CR), W[0]); for (const [x, y, w] of [[6, 9, 4], [7, 10, 2], [6, 11, 4]]) R(g, v === 1 ? YN_CR[4] : '#a04a3a', x, y, w, 1);
  if (v === 2) { const F = st === 'zhennan' ? '#ffb030' : '#ffffff'; for (const [x, y] of [[4, 4], [8, 3], [6, 0]]) ddFlower(g, x, y, F); for (const [x, y] of [[7, 5], [11, 5], [5, 2]]) R(g, YS_LEAF[3], x, y, 1, 1); }
} });

/* ---------- 柴堆：灰窯粗柴、渡陰漂來的舊板、鎮西捆枝、鎮北白樺、鎮東竹、鎮南紅木蓋大葉 ---------- */
function ysLogEnd(q, cx, cy, r = 2.6) {
  const s = YNK.st, A = s === 'zhenbei' ? YS_BIR : s === 'zhendong' ? YNK.W : s === 'zhennan' ? YNK.D : s === 'guandao' ? YS_DRF : CCT.wd, B = s === 'zhendong' ? [YS_DK, YS_DK, '#5c6a3c', '#6c7c44', '#6c7c44'] : s === 'zhennan' ? DDT.og : DDT.wh;
  ddBall(q, cx, cy, r, r, A); ddBall(q, cx, cy, r - (s === 'zhendong' ? 1.2 : .9), r - (s === 'zhendong' ? 1.2 : .9), B); if (s !== 'zhendong') R(q, B[1], Math.floor(cx), Math.floor(cy), 1, 1); if (s === 'zhenbei') R(q, YS_DK, Math.floor(cx - r), Math.floor(cy), 1, 1);
}
// 橫放的一根：樺樹皮、竹節
function ysLogSide(q, x, y, w) {
  const s = YNK.st, T = s === 'zhenbei' ? YS_BIR : s === 'zhendong' ? YNK.W : s === 'zhennan' ? YNK.D : s === 'guandao' ? YS_DRF : CCT.wd; R(q, T[4], x, y, w, 1); R(q, T[3], x, y + 1, w, 1); R(q, T[1], x, y + 2, w, 1);
  if (s === 'zhenbei') for (let i = 2; i < w; i += 4) R(q, YS_DK, x + i, y + (i >> 2 & 1), 2, 1); if (s === 'zhendong') for (let i = 4; i < w; i += 5) R(q, YNK.D[1], x + i, y, 1, 3); R(q, s === 'zhennan' ? DDT.og[3] : DDT.wh[4], x + w - 2, y, 2, 3); R(q, DDT.wh[1], x + w - 2, y + 2, 2, 1);
}
function ysWood(g, H, v) {
  const b = H - 3, st = YNK.st; ccSh(g, 0, b, 16);
  if (st === 'zhenxi' && v !== 2) {   // 一捆捆枯枝
    const bun = (cx, by) => ccL(g, (q) => { for (let i = -3; i < 4; i++) { const T = CCT.wd; R(q, i & 1 ? T[3] : T[4], cx + i + (i > 1 ? 1 : i < -1 ? -1 : 0), by - 9 + Math.abs(i), 1, 5); R(q, i & 1 ? T[2] : T[3], cx + i, by - 5, 1, 5); } R(q, YNK.C[1][3], cx - 3, by - 5, 7, 1); R(q, YNK.C[1][1], cx - 3, by - 4, 7, 1); });
    if (v === 0) { bun(8, b - 3); bun(4, b); bun(12, b); } else { bun(4, b); ccL(g, (q) => { for (const [x, y] of [[8, b - 3], [8, b - 6], [9, b - 9]]) ysLogSide(q, x, y, 7); }); }
  } else if (v === 0) for (const [x, y] of [[3, b - 1], [8, b - 1], [13, b - 1], [5.5, b - 5.5], [10.5, b - 5.5], [8, b - 10]]) ccL(g, (q) => ysLogEnd(q, x, y));
  else if (v === 1) { for (let r = 0; r < 3; r++) { const y = b - 3 - r * 4; if (r & 1) for (const x of [3, 8, 13]) ccL(g, (q) => ysLogEnd(q, x, y + 1.4, 2.3)); else for (const [x, w] of r ? [[4, 9]] : [[0, 8], [8, 8]]) ccL(g, (q) => ysLogSide(q, x, y, w)); } }
  else {   // 砍柴墩上插著斧頭
    ccL(g, (q) => { ysLogEnd(q, 3, b - 1); ysLogEnd(q, 13, b - 1); }); ccL(g, (q) => { ddPot(q, 8, b - 6, [8, 8, 8, 8, 8, 10, 10], st === 'zhenbei' ? YS_BIR : CCT.wd); ddBall(q, 8, b - 6, 4, 1.6, DDT.wh); });
    ccL(g, (q) => { for (let i = 0; i < 7; i++) R(q, i < 2 ? YNK.C[1][3] : DDT.wb[3], 13 - i, b - 13 + i, 1, 2); }); ccL(g, (q) => ykS(q, 4, b - 5, ['.444.', '44443', '.3333', '..33.'], YKT.fe));
  }
  if (st === 'zhennan' && v !== 2) ccL(g, (q) => { for (let i = 0; i < 12; i++) R(q, YS_LEAF[i % 3 === 1 ? 4 : i % 3 ? 2 : 3], 2 + i, b - 13 + Math.abs(i - 5.5) / 1.6 | 0, 1, 4 + (i & 1)); });
  if (st === 'guandao' && v === 0) ccL(g, (q) => { for (let i = 0; i < 11; i++) R(q, YNK.W[i & 3 ? 3 : 4], 3 + i, b - 8 + (i >> 1), 1, 2); R(q, YNK.M[4], 4, b - 7, 1, 1); });
  if (SEASON === 3) snowCap(g.canvas, H);
}
for (const [n, H] of [['WOODPILE', 18], ['FIREWOOD', 18], ['XB_WOODPILE', 16], ['S3_WOODPILE', 20]]) ysDef(n, { n: 3, fn: (g, v) => ysWood(g, H, (v + (n === 'FIREWOOD' ? 1 : 0)) % 3) });

/* ---------- 香爐：三足圓鼎、方鼎、蓮花爐 ---------- */
function ysCens(g, by, v, f) {
  const st = YNK.st, T = st === 'wild' ? YNK.J[0] : st === 'guandao' ? YNK.M : st === 'zhenbei' ? YNK.BK : st === 'zhendong' ? YNK.J[1] : st === 'zhennan' ? DDT.cu : DDT.br, y = by - 9, M = st === 'zhenxi' ? CCT.rd : YS_GD; ccSh(g, 2, by, 12);
  [4, 6, 8, 10].forEach((x, i) => { const l = i & 1 ? 7 : 5; R(g, OUT, x - 1, y - l, 3, l); R(g, '#c8503a', x, y - l, 1, l); R(g, (f + i) % 3 ? '#ff9a3c' : '#ffe08a', x, y - l, 1, 1); });
  if (v === 0) ccL(g, (q) => { for (const [x, d] of [[2, 0], [12, 0], [7, 1]]) ddLeg(q, x, by - 3, 3 + d, T); ddPot(q, 8, y, [14, 16, 14, 14, 14, 12, 10], T); R(q, T[4], 1, y, 12, 1); for (const x of [0, 13]) { R(q, T[3], x, y - 3, 3, 1); R(q, T[3], x + (x ? 2 : 0), y - 2, 1, 3); } });
  if (v === 1) ccL(g, (q) => { for (const x of [2, 12]) ddLeg(q, x, by - 2, 3, T); ddBox(q, 1, y, 14, 7, T, 0); R(q, T[4], 0, y, 16, 1); R(q, T[2], 0, y + 1, 16, 1); for (const x of [1, 13]) { R(q, T[4], x, y - 2, 2, 1); R(q, T[2], x, y - 1, 2, 1); } });
  if (v === 2) { ccL(g, (q) => { ddPot(q, 8, by - 3, [4, 6, 10, 12], T); }); ccL(g, (q) => { ddPot(q, 8, y, [14, 14, 14, 12, 10, 6], T); for (const x of [1, 4, 7, 10, 13]) { R(q, T[4], x, y - 1, 2, 1); R(q, T[4], x, y, 1, 3); R(q, T[1], x + 2, y + 1, 1, 3); } }); }
  R(g, '#a89c94', 3, y, 10, 1); if (v !== 2) { R(g, M[2], 3, y + 2, 10, 1); ysMark(g, 8, y + 4); }
  ccWisp(g, 5, y - 6, f); ccWisp(g, 10, y - 6, f + 2);
}
ysDef('ZX_CENSER', { n: 3, fn: (g, v, f) => ysCens(g, 24, v, f) }); ysDef('ZD_CENSER', { n: 3, fn: (g, v, f) => ysCens(g, 20, v, f) });

/* ---------- 屏風（家具，32×40；1 是側著擺）：六鎮各一幅風景 ---------- */
const YS_SCENE = {   // 絹面在 x 1–30、y 16–32
  wild: ['#ffe8c0', (q) => { ddBall(q, 24, 20, 2.6, 2.6, YNK.C[0]); for (const [x, r] of [[8, 6], [19, 5]]) { ddBall(q, x, 33, r, r + 3, YNK.BK); ccArch(q, x - 2, 29, 4, 5, '#ffb040'); } for (const [x, y, r] of [[8, 21, 1.6], [10, 18.5, 1.3], [19, 23, 1.4]]) ddBall(q, x, y, r, r, YN_CR); }],
  guandao: ['#d4e8ee', (q) => { for (let i = 0; i < 4; i++) for (let x = 1; x < 31; x++) R(q, YNK.C[0][(x + i * 3) % 8 < 4 ? 3 : 2], x, 27 + i * 2, 1, 2); ccL(q, (h) => { R(h, YNK.W[3], 9, 27, 14, 2); R(h, YNK.W[1], 11, 29, 10, 1); R(h, YN_CR[4], 13, 18, 7, 7); R(h, YNK.C[1][3], 13, 21, 7, 1); R(h, YNK.W[1], 16, 17, 1, 10); }); }],
  zhenxi: ['#fff0c8', (q) => { ddBall(q, 23, 20, 3, 3, YNK.C[1]); for (let x = 1; x < 31; x++) { const a = Math.round(28 + Math.sin(x / 4) * 2); R(q, YNK.C[0][3], x, a, 1, 34 - a); R(q, YNK.C[0][4], x, a, 1, 1); } ccL(q, (h) => ykS(h, 7, 30, ['..........44', '..44..44.4D4', '.444444444..', '.44444444...', '.44444444...', '.4.4..4.4...', '.4.4..4.4...'], ramp('#b87848'))); }],
  zhenbei: ['#c8dcf4', (q) => { ddBall(q, 8, 20, 2.4, 2.4, YN_CR); for (const [cx, h] of [[21, 13], [11, 9]]) for (let j = 0; j < h; j++) { R(q, YNK.C[0][3], cx - j, 34 - h + j, j + 1, 1); R(q, YNK.C[0][1], cx + 1, 34 - h + j, j, 1); if (j < 4) R(q, '#ffffff', cx - j, 34 - h + j, j * 2 + 1, 1); } for (const x of [4, 28]) for (let j = 0; j < 7; j++) R(q, '#3e8a6a', x - (j >> 1), 26 + j, (j >> 1) * 2 + 1, 1); }],
  zhendong: ['#eef6e4', (q) => { for (const x of [5, 12, 26]) { R(q, YS_LEAF[3], x, 16, 1, 18); R(q, YS_LEAF[1], x + 1, 16, 1, 18); for (let y = 19; y < 33; y += 5) R(q, YS_LEAF[0], x, y, 2, 1); } for (const [x, y] of [[7, 20], [2, 24], [14, 18], [9, 28], [22, 21], [28, 26]]) { R(q, YS_LEAF[4], x, y, 3, 1); R(q, YS_LEAF[2], x + 1, y + 1, 2, 1); } ccL(q, (h) => { ddBall(h, 20, 27, 2.8, 2.2, YNK.C[1]); ddBall(h, 18, 25, 1.7, 1.6, YNK.C[1]); R(h, YS_GD[3], 15, 25, 1, 1); }); R(q, OUT, 17, 24, 1, 1); }],
  zhennan: ['#ffe4a0', (q) => { ddBall(q, 16, 24, 5, 5, YNK.C[1]); for (const [x, y] of [[3, 30], [9, 31], [22, 31], [28, 30]]) { ddBall(q, x, y, 3.4, 3, YS_LEAF); } for (const [x, y] of [[4, 27], [11, 29], [21, 28], [27, 26]]) ddFlower(q, x - 1, y, YNK.C[3][3]); }]
};
ysDef('HM_SCREEN', { fn(g, v) {
  const st = YNK.st, L = st === 'zhendong' ? YS_LQ : st === 'zhenxi' || st === 'zhennan' ? YNK.W : YNK.D, M = st === 'guandao' ? YNK.M : st === 'zhenbei' ? YN_CR : YS_GD;
  if (v) { ccSh(g, 2, 37, 12); for (let i = 0; i < 4; i++) ccL(g, (q) => { const y = 6 + i * 8, x = i % 2 ? 7 : 4; ddBox(q, x, y, 5, 10, L, 0); R(q, YS_SCENE[st][0], x + 1, y + 2, 3, 6); R(q, YNK.C[i % 3][3], x + 1, y + 5, 3, 2); R(q, M[4], x, y, 5, 1); }); return; }
  ccSh(g, 1, 37, 30); const [c, s] = mkc(32, 40); R(s, YS_SCENE[st][0], 0, 15, 32, 19); YS_SCENE[st][1](s);
  ccL(g, (q) => { for (let i = 0; i < 4; i++) { const x = i * 8, y = 13 + (i % 2); ddBox(q, x, y, 8, 26 - (i % 2), L, 1); q.drawImage(c, x + 1, 16, 6, 17, x + 1, y + 2, 6, 18); R(q, L[1], x + 1, y + 20, 6, 1); R(q, M[4], x + 2, y, 4, 1); R(q, M[3], x + 2, y + 22, 4, 2); R(q, M[1], x + 3, y + 23, 2, 1); } });
  for (const i of [1, 2, 3]) R(g, OUT, i * 8, 15, 1, 23);
} });
// 佈置那一排的圖示跟著現在這座鎮
{ const I0 = hmIconURL; hmIconURL = function (o) { if (o !== O.HM_SCREEN) return I0(o); const k = o + ynKit(CUR_MAP); if (HM_ICO.has(k)) return HM_ICO.get(k); const s = OBJSPR[o], [c, g] = mkc(32, 32); variantOf(o, 0, 0, -1); const im = s.v[(variantOf(o, 0, 0, -1) / YN_X[o].M | 0) * YN_X[o].M][0]; g.imageSmoothingEnabled = false; g.drawImage(im, 0, im.height - 32, 32, 32, 0, 0, 32, 32); const u = c.toDataURL(); HM_ICO.set(k, u); return u; }; }

/* ---------- 甲架、糧堆、風箱、銅器架 ---------- */
function ysArmor(g, H, v, B) {   // B 甲片的料；v 0 纓盔、1 毛領雙角、2 披風
  const o = H - 26, C = YNK.C[(v + 1) % 4], M = YNK.st === 'zhennan' || YNK.st === 'zhendong' ? YS_GD : DDT.br; ccSh(g, 2, H - 3, 12); ccL(g, (q) => { ddLeg(q, 7, o + 16, 7, YNK.W); ddPot(q, 8, o + 22, [8, 12], YNK.W); });
  if (v === 2) ccL(g, (q) => { ddPot(q, 8, o + 8, [12, 14, 14, 14, 16, 16, 16, 16, 16, 14], C); for (const x of [2, 6, 10]) R(q, C[1], x, o + 13, 1, 5); });
  ccL(g, (q) => { ddPot(q, 8, o + 9, [10, 10, 10, 10, 10, 8, 10, 12, 12], B); for (const y of [11, 13]) for (let x = 4; x < 12; x += 2) R(q, B[4], x + (y === 13 ? 1 : 0), o + y, 1, 1); R(q, C[3], 4, o + 14, 8, 1); R(q, M[4], 7, o + 14, 2, 1); for (let x = 3; x < 13; x += 3) R(q, B[0], x, o + 16, 1, 2); });
  ccL(g, (q) => { for (const x of [2.6, 13.4]) { ddBall(q, x, o + 10.6, 2.6, 2.3, B); R(q, M[3], Math.round(x) - 1, o + 12, 2, 1); } });
  if (v === 1) ccL(g, (q) => { ddPot(q, 8, o + 8, [12, 14, 10], YN_CR); for (let x = 2; x < 14; x += 2) R(q, YN_CR[2], x, o + 9, 1, 1); });
  ccL(g, (q) => { if (v === 1) { for (const [x, d] of [[2, 0], [13, 1]]) { R(q, YN_CR[4], x, o + 1, 1, 3); R(q, YN_CR[3], x + (d ? -1 : 1), o + 3, 1, 2); } } ddPot(q, 8, o + 2, [6, 8, 10, 10, 10], B); R(q, M[4], 3, o + 5, 10, 1); R(q, M[2], 7, o + 3, 2, 3); if (v !== 1) { R(q, C[3], 7, o, 2, 2); R(q, C[4], 7, o, 1, 1); if (o > 1) R(q, C[2], 9, o + 1, 2, 2); } });
  R(g, YS_DK, 5, o + 7, 6, 1);
}
ysDef('ZB_ARMOR', { n: 3, fn: (g, v) => ysArmor(g, 26, v, YNK.st === 'zhenbei' || YNK.st === 'oth' ? ramp('#50566c') : ysMail()) });
ysDef('ARMOR', { n: 3, fn: (g, v) => ysArmor(g, 28, v, ysMail()) });
const ysMail = () => ({ wild: ramp('#b87048'), guandao: ramp('#6c8498'), zhenxi: ramp('#c88850'), zhenbei: ramp('#7c88a4'), zhendong: ramp('#4c9c88'), zhennan: ramp('#d05040') }[YNK.st] || ramp('#9a6844'));
ysDef('ZB_GRAIN', { n: 3, sn: 1, fn(g, v) {
  const S1 = { wild: '#dcb884', guandao: '#b4a48c', zhenxi: '#e8c078', zhenbei: '#d0c4ac', zhendong: '#d8cc8c', zhennan: '#e8a860' }[YNK.st] || '#d8bc78', T = ramp(S1), B = YNK.C[v === 1 ? 0 : 1];
  const bag = (cx, by, w, h) => { ccL(g, (q) => { const p = []; for (let j = 0; j < h; j++) p.push(Math.round(w * (j < 1 ? .66 : j < 2 ? .84 : j > h - 2 ? .84 : 1))); ddPot(q, cx, by - h, p, T); R(q, T[4], cx - 2, by - h - 3, 4, 1); R(q, T[3], cx - 1, by - h - 2, 3, 1); R(q, B[3], cx - 2, by - h - 1, 4, 1); }); if (h > 7) { ddBall(g, cx, by - 4.4, 2, 1.9, [OUT, OUT, OUT, '#4a4258', '#4a4258']); R(g, T[4], cx - 1, by - 5, 1, 1); R(g, OUT, cx + 1, by - 7, 2, 1); } };
  ccSh(g, 0, 17, 16); if (v === 0) { bag(4, 19, 8, 9); bag(12, 19, 8, 8); } else if (v === 1) { bag(8, 11, 8, 7); bag(4, 19, 8, 8); bag(12, 19, 8, 8); }
  else { bag(11, 18, 9, 10); ccL(g, (q) => { ynBask(q, 0, 13, 10, 6); }); ccL(g, (q) => ddBall(q, 5, 12.6, 4, 2.2, DDT.yl)); for (const [x, y] of [[3, 12], [6, 11], [5, 13]]) R(g, '#fff4c0', x, y, 1, 1); R(g, YNK.C[1][3], 1, 16, 8, 1); }
} });
ysDef('ZX_BELLOWS', { n: 3, fn(g, v, f) {
  const st = YNK.st, W = YNK.W, D = v === 1 ? YNK.D : W, up = f ? 3 : 0, M = st === 'zhenxi' || st === 'zhendong' ? DDT.br : YNK.M, C = YNK.C[(v + 1) % 4]; ccSh(g, 0, 19, 16);
  ccL(g, (q) => { R(q, M[3], 7, 2 + up, 1, 8 - up); R(q, M[1], 8, 2 + up, 1, 8 - up); ccLog(q, 2, up, 12, 3, W); for (const x of [2, 12]) R(q, C[3], x, up, 2, 3); });
  if (v === 2) {   // 皮囊的：一褶一褶
    const n = 5 - (f ? 1 : 0); ccL(g, (q) => { for (let i = 0; i < n; i++) ddPot(q, 8, 16 - i * 2, [14 - i, 12 - i], i & 1 ? YKT.sad : YKT.lea); ddBox(q, 0, 17, 16, 4, W, 1); }); R(g, M[4], 3, 18, 10, 1); ccL(g, (q) => ddBall(q, 8, 19, 1.5, 1.5, CCT.ir)); return;
  }
  ccL(g, (q) => { ddBox(q, 0, 8, 16, 13, D, 2); R(q, D[4], 2, 8, 11, 1); R(q, D[3], 1, 9, 14, 1); if (st === 'zhennan') for (let i = 2; i < 14; i++) for (let j = 12; j < 18; j++) R(q, YN_RAT[(i + j) & 1 ? 3 : 2], i, j, 1, 1); else { R(q, D[1], 1, 13, 14, 1); R(q, D[1], 1, 17, 14, 1); } for (const y of [10, 19]) { R(q, M[4], 0, y, 9, 1); R(q, M[2], 9, y, 7, 1); } });
  if (v === 1) { ccL(g, (q) => ddBox(q, 4, 12, 8, 6, C, 0)); ysMark(g, 8, 15); } else { ccL(g, (q) => ddBall(q, 8, 14.6, 3.6, 3.4, M)); ddBall(g, 8, 14.6, 2, 1.9, [OUT, OUT, YS_DK, YS_DK, '#7a4030']); R(g, f ? '#ffb040' : '#c8503a', 7, 15, 2, 1); }
} });
ysDef('ZN2_COPPER', { n: 3, fn(g, v) {   // 赤銅鏡、銅壺、燈罩
  g.save(); g.translate(0, -2); const [a, b] = ykRack(g, YNK.W, 2), C = ramp('#e8783c');
  const mir = (cx, y) => { ccL(g, (q) => { ddBall(q, cx, y - 5, 3.2, 3.2, C); R(q, C[2], cx - 2, y - 1, 4, 1); }); ddBall(g, cx, y - 5, 1.9, 1.9, ramp('#f8c890')); R(g, '#fffbe8', cx - 1, y - 6, 1, 1); }, shade = (x, y) => { ccL(g, (q) => { ddPot(q, x + 3, y - 6, [2, 4, 4, 6, 6, 6], C); R(q, '#ffe49a', x + 1, y - 2, 4, 1); }); }, bowl = (x, y) => ccL(g, (q) => { ddPot(q, x + 2.5, y - 4, [5, 5, 3, 3], C); R(q, C[4], x, y - 4, 4, 1); });
  if (v === 0) { mir(5, a); mir(11, a); YKG.kettle(g, 1, b, C); shade(8, b); } if (v === 1) { YKG.kettle(g, 4, a, C); shade(2, b); mir(11, b); } if (v === 2) { bowl(2, a); bowl(9, a); bowl(5, a); mir(5, b); shade(8, b); } g.restore();
} });

/* ---------- 便桶、油燈 ---------- */
ysDef('JL_PAIL', { n: 2, fn(g, v) {
  const st = YNK.st, W = YNK.W; ccSh(g, 2, 13, 12); const T = st === 'wild' || st === 'zhenxi' ? YNK.J[0] : st === 'zhendong' ? YS_LQ : W;
  ccL(g, (q) => { ddPot(q, 8, 6, st === 'wild' ? [10, 12, 12, 12, 12, 12, 10, 10, 8] : st === 'zhenxi' ? [10, 12, 13, 13, 13, 12, 11, 10, 8] : st === 'zhendong' ? [12, 12, 10, 10, 12, 12, 12, 12, 10] : [12, 12, 12, 11, 11, 11, 10, 10, 10], T);
    if (st === 'guandao' || st === 'zhenbei') { for (const x of [5, 9]) R(q, T[1], x, 7, 1, 7); ddHoop(q, 2, 9, 12, YNK.M); ddHoop(q, 3, 13, 10, YNK.M); }
    if (st === 'zhenxi') for (let i = 2; i < 14; i++) R(q, YN_ROPE[i & 1 ? 4 : 2], i, 10, 1, 1); if (st === 'zhendong') { R(q, YS_GD[4], 2, 7, 12, 1); R(q, YS_GD[3], 2, 13, 12, 1); } if (st === 'zhennan') for (let i = 3; i < 13; i++) for (let j = 9; j < 13; j++) R(q, YN_RAT[(i + j) & 1 ? 3 : 2], i, j, 1, 1); if (st === 'wild') R(q, T[4], 3, 9, 5, 1); });
  if (st === 'zhendong') { R(g, '#f4a0b0', 7, 10, 2, 2); R(g, YS_GD[4], 6, 10, 1, 1); R(g, YS_GD[4], 9, 11, 1, 1); }
  // 蓋著的木板；1 掀了一條縫、旁邊靠一把刷子
  ccL(g, (q) => { const dy = v ? 1 : 0, L = st === 'zhendong' ? YNK.W : st === 'wild' || st === 'zhenxi' ? YNK.W : YNK.D; for (let i = 0; i < 14; i++) { const y = 4 - (v ? (i > 7 ? 1 : 0) - 1 : 0); R(q, L[4], 1 + i, y, 1, 1); R(q, L[2], 1 + i, y + 1, 1, 1); } ddBox(q, 6, 2 + dy, 4, 2, st === 'zhennan' ? YS_GD : L, 0); if (st === 'zhenbei') ddBall(q, 8, 3.4 + dy, 5, 1.8, YN_CR); });
  if (v) ccL(g, (q) => { R(q, DDT.wh[3], 14, 4, 1, 7); ddBox(q, 13, 10, 3, 5, DDT.st, 0); });
} });
function ysBowl(q, cx, y, w) {   // 燈盞
  const st = YNK.st, T = st === 'wild' ? YNK.J[0] : st === 'zhenxi' ? YNK.J[1] : st === 'zhendong' ? YNK.J[1] : st === 'zhenbei' ? YNK.BK : st === 'guandao' ? YNK.M : st === 'zhennan' ? DDT.cu : DDT.br;
  ddPot(q, cx, y, [w, w, w - 2, w - 5], T); R(q, T[4], Math.round(cx - w / 2), y, w - 1, 1); return T;
}
ysDef('OLAMP', { n: 4, fn(g, v, f) {   // 0 立著、1 吊著（照原來的號碼），2 兩盞的、3 有罩的
  const st = YNK.st, W = YNK.W, y = v === 1 ? 12 : 10;
  if (v === 1) { ccL(g, (q) => { const R0 = st === 'guandao' || st === 'zhenbei' ? YNK.M : YN_ROPE; for (let j = 0; j < 11; j++) R(q, R0[j & 1 ? 4 : 2], 7, j, 1, 1); for (let i = 0; i < 4; i++) { R(q, R0[3], 7 - i, 8 + i, 1, 1); R(q, R0[2], 8 + i, 8 + i, 1, 1); } ysBowl(q, 8, 12, 11); }); R(g, '#6a3a1a', 4, 12, 8, 1); ddFlm(g, 7, 12, f, 1); return; }
  ccSh(g, 3, 21, 10);
  ccL(g, (q) => {   // 燈架
    if (st === 'wild') { ccBrick(q, 3, 18, 10, 4, YNK.BK, 2, 5, 1); R(q, YNK.BK[3], 5, 14, 5, 4); R(q, YNK.BK[1], 9, 14, 2, 4); } else if (st === 'zhenxi') ddPot(q, 8, 14, [6, 4, 4, 5, 6, 8, 10, 10], YNK.BK); else if (st === 'zhenbei') { for (const [a, b] of [[4, 21], [11, 21]]) for (let j = 0; j < 8; j++) R(q, YNK.W[a < 8 ? 3 : 2], Math.round(8 + (a - 8) * j / 7), 14 + j, 2, 1); R(q, YNK.C[0][3], 6, 15, 5, 1); } else if (st === 'zhendong') { for (const x of [5, 8, 10]) { R(q, W[x === 8 ? 4 : 2], x, 14, 1, 8); } R(q, YNK.D[2], 4, 16, 8, 1); R(q, YNK.D[2], 4, 20, 8, 1); } else if (st === 'zhennan') { ddPot(q, 8, 14, [3, 2, 4, 2, 2, 4, 8, 10], YNK.W); R(q, YS_GD[4], 6, 16, 4, 1); } else { ddPot(q, 8, 13, [2, 2, 2, 4, 4, 2, 2, 8, 10], W); R(q, YNK.M[4], 6, 16, 3, 1); }
    if (v === 2) { R(q, W[3], 2, 13, 12, 1); R(q, W[1], 2, 14, 12, 1); ysBowl(q, 3.5, 10, 7); ysBowl(q, 12.5, 10, 7); } else ysBowl(q, 8, y, 11);
  });
  if (v === 2) { for (const x of [3, 12]) { R(g, '#6a3a1a', x - 1, 10, 3, 1); ddFlm(g, x, 10, f + x, 1); } return; }
  R(g, '#6a3a1a', 4, y, 8, 1); if (v !== 3) return ddFlm(g, 7, y, f, 1);
  const G1 = st === 'zhennan' ? ['#d84830', '#ff9040', '#ffe09a'] : ['#e0a050', '#ffd884', '#fff8dc']; ccL(g, (q) => { ddPot(q, 8, 2, [6, 8, 8, 8, 8, 8, 8, 6], [G1[0], G1[0], G1[1], G1[1], G1[2]]); }); R(g, G1[2], 6, f & 1 ? 5 : 6, 4, 3); R(g, W[2], 5, 2, 6, 1);
} });
ysDef('GLAMP', { n: 2, fn(g, v, f) {
  ccSh(g, 2, 13, 12); ccL(g, (q) => { for (const x of [3, 11]) ddLeg(q, x, 11, 4, YNK.W); R(q, YNK.W[4], 1, 10, 14, 1); R(q, YNK.W[2], 1, 11, 14, 1); if (v) ddPot(q, 13, 6, [2, 4, 4, 4], YNK.J[1]); }); ccL(g, (q) => ysBowl(q, v ? 6 : 8, 7, 9)); R(g, '#6a3a1a', v ? 3 : 5, 7, 6, 1); ddFlm(g, v ? 5 : 7, 7, f * 2, 1);
} });

/* ---------- 寶箱（16×15） ---------- */
// T 身、M 邊、r 蓋的圓角、f(g, 蓋上 y 1–6／身 y 8–13, 開著沒) 那一種的記號、c 開著時裡面的襯布
const YS_BOX = {
  mu: { n: '木箱' }, tie: { n: '包鐵箱' },
  suo: { n: '鎖鏈大箱', T: ramp('#7a4a5c'), M: ramp('#b4bccc'), r: 1, c: '#c8503a', f(g, op) { for (const x of [1, 13]) for (const y of [op ? 8 : 2, 12]) { R(g, this.M[4], x, y, 2, 1); R(g, this.M[2], x, y + 1, 2, 1); } if (op) return; for (let i = 0; i < 16; i++) { const y = Math.round(3 + i * 9 / 15); for (const a of [y, 15 - y]) { R(g, OUT, i, a - 1, 1, 3); } } for (let i = 0; i < 16; i++) { const y = Math.round(3 + i * 9 / 15); for (const a of [y, 15 - y]) R(g, this.M[i % 3 === 0 ? 4 : i % 3 === 1 ? 3 : 1], i, a, 1, 1); } ysLock(g, 1); } },
  tong: { n: '銅箱', T: ramp('#d8803c'), M: ramp('#6cc0a8'), r: 2, c: '#3a7a76', f(g, op) { R(g, this.M[3], 1, 13, 5, 1); R(g, this.M[3], 13, 9, 2, 1); const y = op ? 11 : 8; ccL(g, (q) => { const T = YS_GD; for (const [a, b] of [[0, -4], [0, 3], [-4, 0], [3, 0], [-3, -3], [2, -3], [-3, 2], [2, 2]]) R(q, T[3], 8 + a, y + b, 1, 1); ddBall(q, 8, y, 3, 3, T); }); R(g, OUT, 7, y - 1, 2, 2); if (!op) for (const x of [3, 12]) R(g, '#ffe0a0', x, 3, 1, 1); } },
  yu: { n: '玉匣', T: ramp('#7cd4a4'), M: YS_GD, r: 1, c: '#f4c0c8', f(g, op) { const T = this.T; R(g, '#e8fff0', 3, op ? 9 : 2, 4, 1); for (const [x, y] of op ? [[4, 11], [10, 11]] : [[3, 10], [11, 10], [7, 3]]) { R(g, T[4], x, y, 2, 1); R(g, T[4], x - 1, y + 1, 1, 1); R(g, T[1], x, y + 1, 3, 1); } for (const x of [1, 14]) { R(g, this.M[4], x, 13, 1, 1); } if (!op) { ccL(g, (q) => { ddBall(q, 8, 7.5, 2.4, 2.4, this.M); }); R(g, '#ff8a9a', 7, 7, 2, 1); } } },
  bei: { n: '貝飾箱', T: ramp('#4a90c8'), M: ramp('#f4d8c8'), r: 3, c: '#f4e4c0', f(g, op) { const S1 = ramp('#f8a8a0'); if (!op) { ccL(g, (q) => { for (let i = 0; i < 14; i++) { const t2 = Math.round(Math.pow(Math.abs(i - 6.5) / 6.5, 2) * 3); R(q, S1[i % 3 === 0 ? 2 : i % 3 === 1 ? 4 : 3], 1 + i, 1 + t2, 1, 6 - t2); } }); for (let i = 2; i < 14; i += 3) R(g, '#fff4ec', i, 6, 1, 1); ccL(g, (q) => ddBall(q, 8, 8, 2, 2, ramp('#f4f0f8'))); R(g, '#ffffff', 7, 7, 1, 1); } else for (let i = 2; i < 14; i++) R(g, S1[i % 3 === 0 ? 2 : i % 3 === 1 ? 4 : 3], i, 0, 1, 2); for (const x of [3, 12]) { R(g, YS_GD[4], x, 10, 1, 3); R(g, YS_GD[4], x - 1, 11, 3, 1); } R(g, '#bfe8f4', 5, 13, 6, 1); } },
  shi: { n: '石函', T: ramp('#a8a4b0'), M: ramp('#c4c0c8'), r: 0, c: '#6a6478', f(g, op) { const T = this.T; if (!op) { R(g, T[4], 1, 2, 13, 1); R(g, T[1], 1, 5, 14, 2); } for (const [x, y] of [[3, 9], [9, 9]]) { R(g, T[0], x, y, 4, 1); R(g, T[0], x, y, 1, 4); R(g, T[0], x, y + 3, 4, 1); R(g, T[0], x + 3, y + 1, 1, 1); R(g, T[4], x + 1, y + 1, 1, 1); } R(g, YS_LEAF[3], 0, op ? 7 : 1, 4, 1); R(g, YS_LEAF[2], 1, op ? 8 : 2, 2, 1); R(g, YS_LEAF[3], 13, 12, 2, 1); } },
  bing: { n: '冰匣', T: ramp('#8cccec'), M: ramp('#e4f4fc'), r: 2, c: '#3a70a0', f(g, op) { for (const [x, y] of [[3, 9], [4, 10], [10, 11], [11, 10], [12, 9]]) R(g, '#f4fcff', x, y, 1, 1); if (!op) { R(g, '#ffffff', 2, 1, 11, 2); for (const x of [2, 5, 9, 12]) R(g, '#ffffff', x, 3, 2, 1); ysSnowf(g, 8, 9); } for (const x of [2, 7, 12]) R(g, '#e4f8ff', x, 13, 1, 2); } },
  teng: { n: '藤箱', T: ramp('#dcb468'), M: YS_LEAF, r: 2, c: '#8a5a34', f(g, op) { const T = this.T; for (let y = op ? 9 : 2; y < 14; y++) for (let x = 2; x < 14; x++) if ((op || y < 6 || y > 8)) R(g, T[(x >> 1) + (y >> 1) & 1 ? 3 : (x + y) & 1 ? 2 : 1], x, y, 1, 1); for (let i = 1; i < 15; i++) { const y = (op ? 10 : 6) + Math.round(Math.sin(i * .9)); R(g, YS_LEAF[1], i, y, 1, 1); if (i % 4 === 1) R(g, YS_LEAF[4], i, y - 1, 2, 1); } if (!op) ddFlower(g, 7, 6, '#ff9ab0'); } },
  gong: { n: '供箱', T: ramp('#d8483a'), M: YS_GD, r: 1, c: '#f4c84c', f(g, op) { R(g, YS_GD[3], 1, 9, 14, 1); R(g, YS_GD[2], 1, 13, 14, 1); if (!op) { for (const x of [3, 11]) { R(g, YS_GD[4], x, 3, 2, 1); R(g, YS_GD[4], x - (x > 8 ? 0 : 0), 4, 1, 1); } ccL(g, (q) => { for (const [a, b] of [[-1, -3], [-3, -1], [1, -1], [-1, 1]]) R(q, YS_GD[4], 8 + a, 7 + b, 2, 2); }); R(g, '#fff4d0', 7, 6, 2, 2); R(g, YS_GD[4], 7, 11, 2, 1); R(g, '#ff8a70', 7, 12, 2, 1); } else for (const x of [4, 8, 11]) R(g, YS_GD[4], x, 11, 1, 1); } },
  gu: { n: '祭箱', T: ramp('#8464ac'), M: ramp('#f0e4d0'), r: 3, c: '#e86a9a', f(g, op) { const B = this.M; if (!op) { for (const [x, d] of [[2, 1], [13, -1]]) { R(g, OUT, x - 1, 0, 3, 3); R(g, B[4], x, 0, 1, 2); R(g, B[3], x + d, 2, 1, 1); } for (let i = 2; i < 14; i += 3) { R(g, B[4], i, 7, 2, 1); R(g, B[3], i, 8, 1, 1); } for (const x of [4, 10]) { R(g, OUT, x, 3, 2, 2); R(g, '#ffd860', x, 3, 1, 1); } } for (const x of [3, 7, 11]) { R(g, '#d8a8f4', x, 11, 2, 1); R(g, '#d8a8f4', x + (x & 1), 12, 1, 1); } } }
};
const YS_BK = Object.keys(YS_BOX);
const ysSnowf = (g, x, y) => { ccL(g, (q) => { ddBall(q, x, y - 1, 3, 3, ramp('#5aa4d8')); }); for (const [a, b, w, h] of [[-2, -1, 4, 1], [-1, -3, 1, 5], [-2, -3, 1, 1], [1, -3, 1, 1], [-2, 1, 1, 1], [1, 1, 1, 1]]) R(g, '#ffffff', x + a, y + b, w, h); };
function ysLock(g, big) {   // 掛鎖
  const w = big ? 8 : 6, x = 8 - (w >> 1), y = big ? 7 : 8; ccL(g, (q) => { R(q, CCT.ws[4], x + 1, y - 3, w - 2, 1); R(q, CCT.ws[3], x + 1, y - 2, 1, 2); R(q, CCT.ws[1], x + w - 2, y - 2, 1, 2); ddBox(q, x, y, w, big ? 6 : 5, YS_GD, 1); }); R(g, OUT, 7, y + 1, 2, 2); R(g, OUT, 7, y + 3, 1, 1); R(g, '#fff8d0', x + 1, y + 1, 1, 1);
}
const ysBox0 = YN_S[O.CHEST].fn;   // 9N 的木箱與鐵箱（關著）
function ysBox(g, kind, st) {   // st 0 關、1 開過、2 掛鎖
  const B = YS_BOX[kind], old = !B.f, T = B.T || (kind === 'tie' ? CCT.sl : YNK.W), M = B.M || (kind === 'tie' ? CCT.ws : YNK.st === 'zhenxi' || YNK.st === 'zhendong' ? DDT.br : YNK.M), r = B.r === undefined ? 2 : B.r;
  if (st === 1) {   // 蓋子往後翻：看得到蓋裡、箱裡的襯布
    ccSh(g, 1, 12, 14); ccL(g, (q) => { ddBox(q, 1, 0, 14, 7, T, r); R(q, T[0], 2, 1 + (r > 1 ? 1 : 0), 12, 5); R(q, T[1], 3, 2, 10, 2); if (old || kind === 'tong') for (const x of [3, 11]) { R(q, M[3], x, 0, 2, 6); } });
    ccL(g, (q) => { ddBox(q, 1, 6, 14, 8, T); R(q, T[4], 1, 8, 14, 1); if (old) { for (const x of [2, 12]) { R(q, M[3], x, 8, 1, 6); R(q, M[1], x + 1, 8, 1, 6); } R(q, T[1], 4, 11, 8, 1); R(q, YS_GD[4], 7, 9, 2, 2); R(q, OUT, 7, 10, 1, 1); } });
    R(g, YS_DK, 2, 5, 12, 3); R(g, B.c || '#7a4a3a', 2, 6, 12, 1); R(g, YS_DK, 4, 6, 8, 1); if (B.f) { B.f(g, 1); R(g, OUT, 1, 14, 14, 1); } return;
  }
  if (old) ysBox0(g, kind === 'tie' ? 1 : 0); else {
    ccSh(g, 1, 12, 14); ccL(g, (q) => { ddBox(q, 1, 7, 14, 7, T, r > 1 ? 1 : 0); ddBox(q, 0, 1, 16, 7, T, r); R(q, T[4], r + 1, 1, 14 - r * 2, 1); R(q, T[3], 2, 2, 11, 3); R(q, T[2], 1, 5, 14, 1); R(q, T[0], 1, 8, 14, 1); R(q, M[3], 0, 7, 16, 1); R(q, M[4], 1, 7, 6, 1); }); B.f(g, 0);
  }
  if (st === 2 && kind !== 'suo') ysLock(g);
}
// 變體的順序：0、1 是原來的木箱、鐵箱；後面一種三張（關、開過、掛鎖）
YN_S[O.CHEST] = { o: O.CHEST, n: 2 + YS_BK.length * 3, fn: (g, v) => (v < 2 ? ysBox0(g, v) : ysBox(g, YS_BK[(v - 2) / 3 | 0], (v - 2) % 3)) };
// 哪張圖用哪一種（字首比對）；沒寫的看鎖：三級以上鎖鏈大箱、二級包鐵箱、其餘木箱
const YS_BM = [[/^(tomb|guyao|dynd|yangzhai|ds_cellar)/, 'shi'], [/^(jiku|rift|qiongqi)/, 'gu'], [/^(bsx|hyn)/, 'bing'], [/^(hwx_|nsbcu|nsald)/, 'tong'], [/^(klx|wugong)/, 'yu'], [/^(nsbwb|dsxsf|hstan)/, 'bei'], [/^(guchao|baishou|fsg_hollow)/, 'teng'], [/^(dsxsd|nsatz)/, 'gong']];
function ysBoxKind(k) {
  const r = YS_BM.find(q => q[0].test(CUR_MAP)); if (r) return r[1];
  const c = CONT_INIT[k] || S.cont[k] || {}, l = Math.max(c.lock || 0, c.lock0 || 0); return c.holy ? 'gong' : c.evid || c.v ? 'tie' : l > 2 ? 'suo' : l > 1 ? 'tie' : 'mu';
}
function ysBoxSt(k) {   // 開過的：野外與地城一直開著；鎮上有主的，主人隔天會蓋回去（鎖也是隔天才鎖回去）
  const c = S && S.cont[k]; if (!c) return 0; if (c.lock > 0) return /^nsatz/.test(CUR_MAP) ? 0 : 2; return (c.z >= 0 ? c.op === day() : c.op !== undefined || !c.items.length) ? 1 : 0;
}
{ const V0 = variantOf; variantOf = function (o, x, y, k) {
  if (o !== O.CHEST || NODE_AT[k]) return V0.apply(this, arguments);
  const X = YN_X[o], r = V0.apply(this, arguments); if (!X || X.s !== OBJSPR[o]) return r;   // 這一次才剛接上，叫的人手上還是舊陣列
  return (r / X.M | 0) * X.M + 2 + YS_BK.indexOf(ysBoxKind(k)) * 3 + ysBoxSt(k);
}; }
{ const C0 = UI.container; UI.container = function (k) { const c = S.cont[k]; if (c && OB[k] === O.CHEST) c.op = day(); return C0.apply(this, arguments); }; }
// 青丘狐塚的假箱子要跟真的一模一樣（真的那邊也不畫鎖，不然一眼就分得出來）
{ const V0 = variantOf; variantOf = function (o) {
  if (o === O.NSA_FCHEST) { const s = OBJSPR[o]; if (s && !s.ys) { s.ys = 1; Object.defineProperty(s, 'v', { get: () => { V0(O.CHEST, 0, 0, -1); return [OBJSPR[O.CHEST].v[Math.max(0, YN_TOWNS.indexOf(ynKit(CUR_MAP))) * YN_X[O.CHEST].M + 2 + YS_BK.indexOf('gong') * 3]]; } }); } return 0; }
  return V0.apply(this, arguments);
}; }

/* ---------- 低招牌：攤子前面的幌子、門上的幌子、市集的大牌子，記給名牌讓 ---------- */
const YS_SP = {}, YS_BRD = new Set([O.XC_SIGNZ, O.XC_SIGNB, O.XC_FLAGZ, O.XC_FLAGB]);   // 攤型 → 幌子的中心
{ const S0 = yiSign; yiSign = function (g, C, x, y, k) { if (C.k !== 'rack') YS_SP[C.k] = [x, y]; return S0.apply(this, arguments); }; }
{ const d0 = drawObj; drawObj = function (o, x, y, k, fr) {
  d0(o, x, y, k, fr); if (vg.canvas !== view) return;
  if (o >= O.XAM_S0 && o <= O.XAM_S5) { const p = YS_SP[XAM_TYPES[OVAR[k] || 0]]; if (p) tagKeep(x * 16 - camx + p[0] - 8, y * 16 - camy + 16 - YI_H + p[1] - 8, 16, 16); }
  else if (YS_BRD.has(o)) { const s = OBJSPR[o]; tagKeep(x * 16 - camx + s.ox, y * 16 - camy + s.oy, s.w || 16, 8 - s.oy); }
}; }

/* ---------- 閒坐點的長椅：大人白天沒事站著的地方，旁邊靠牆的那一格擺一張；anim2.js 看到長椅就讓人坐 ---------- */
const YS_SEAT = {   // [x, y]：給誰
  wild: [[98, 34]],                                 // 窯工棚戶 孫老栓
  guandao: [[11, 27], [65, 50], [76, 49]],          // 喬杏、鄧阿根、關外難民
  zhenxi: [[26, 15], [98, 31], [102, 37]],         // 將軍府 董義、胡阿蓮的兩處
  zhenbei: [[38, 17]],                              // 將軍府 冉玄策
  zhendong: [[102, 31]],                            // 老漁夫 歐陽財（飯點才坐）
  zhennan: [[37, 52], [69, 28]]                     // 民居 岑阿強、搖扇的馮根
};
function ysSeats(m) { for (const [x, y] of YS_SEAT[m]) { const k = K(x, y); if (!OB[k] && passable(x, y)) { OB[k] = O.BENCH; delete OVAR[k]; } } }
for (const m in YS_SEAT) { const b0 = MAPS[m].build; MAPS[m].build = function () { const r = b0.apply(this, arguments); ysSeats(m); return r; }; }
{ const B0 = buildWorld; buildWorld = function () { const r = B0.apply(this, arguments); ysSeats('wild'); return r; }; }   // 開局直接叫 buildWorld（input.js）
