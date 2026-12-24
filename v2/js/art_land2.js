'use strict';
/* V2-5C 地標重畫：共用畫法（磚石、木料、火、旗、船身）與各區重畫的大件。
 * 各區 art_*.js 的 defObj 照舊登記寬高與錨點，畫法指到這裡的 CCD.代號；fn.ms 是一格幾毫秒（render.js 的 drawObj 照格子錯開）。
 * 光從左上：暗階偏冷、亮階偏暖用 art.js 的 ramp()（0 最暗 … 4 最亮）；外框由 ccL 沿著剪影自動描一圈。 */
const CCD = {};
const CCT = {
  wd: ramp('#9a6844'), dk: ramp('#6e4c36'), st: ramp('#918e9c'), sl: ramp('#5e6676'), br: ramp('#a4543c'), rd: ramp('#b0402e'), gd: ramp('#d0a044'),
  ir: ramp('#5c606c'), cl: ramp('#dccfae'), bn: ramp('#d2c296'), ws: ramp('#c8ced8'), bk: ramp('#434754'), ic: ramp('#9ccbe0'), tl: ramp('#3a7a76'), st2: ramp('#b4ad9c'), gr: ramp('#5f8a4a'), bl: ramp('#4a6a94')
};
// 登記一種畫法：ms 一格幾毫秒；snow＝冬天積雪（那一區的檔自己已經補雪的不要給）
function ccDef(n, ms, fn, snow) { const F = snow ? (g, v, f) => { fn(g, v, f); if (SEASON === 3) snowCap(g.canvas, O[n]); } : fn; F.ms = ms; F.sn = !!snow; CCD[n] = F; }
// 一層：先畫在透明底上，沿剪影外緣描一像素外框，再疊回去
// 底稿用完就還，疊幾層就開幾張：每一層都開新畫布、讀回來，是第一次畫物件最貴的一步
const YD_SCR = []; let ydDep = 0;
function ydScr(W, H, fn) {
  const q = YD_SCR[ydDep] || (YD_SCR[ydDep] = document.createElement('canvas').getContext('2d', { willReadFrequently: true })), c = q.canvas;
  c.width = W; c.height = H; ydDep++; try { return fn(q, c); } finally { ydDep--; }
}
function ccL(g, fn, ol = OUT) {
  const W = g.canvas.width, H = g.canvas.height;
  ydScr(W, H, (q, c) => {
    fn(q); const d = q.getImageData(0, 0, W, H).data; g.fillStyle = ol;
    for (let y = 0, o = 3; y < H; y++) for (let x = 0; x < W; x++, o += 4) if (d[o] <= 200 && ((x > 0 && d[o - 4] > 200) || (x < W - 1 && d[o + 4] > 200) || (y > 0 && d[o - W * 4] > 200) || (y < H - 1 && d[o + W * 4] > 200))) g.fillRect(x, y, 1, 1);
    g.drawImage(c, 0, 0);
  });
}
// 只留 test(x,y) 為真的像素
function ccMask(q, paint, test) {
  const W = q.canvas.width, H = q.canvas.height;
  ydScr(W, H, (m, c) => { paint(m); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!test(x, y)) m.clearRect(x, y, 1, 1); q.drawImage(c, 0, 0); });
}
const ccSh = (g, x, y, w) => { R(g, 'rgba(20,16,30,.2)', x + 1, y - 1, w - 2, 1); R(g, 'rgba(20,16,30,.28)', x, y, w, 2); R(g, 'rgba(20,16,30,.2)', x + 1, y + 2, w - 2, 1); };
// 方塊：上緣最亮、左亮右暗、底暗
function ccBox(q, x, y, w, h, T) { R(q, T[2], x, y, w, h); R(q, T[3], x, y, 1, h); R(q, T[1], x + w - 1, y, 1, h); R(q, T[1], x, y + h - 1, w, 1); R(q, T[4], x, y, w - 1, 1); }
// 直的圓柱、橫的圓木
const ccTone = (f) => (f < .2 ? 3 : f < .42 ? 4 : f < .66 ? 2 : f < .9 ? 1 : 0);
function ccCyl(q, x, y, w, h, T) { for (let i = 0; i < w; i++) R(q, T[ccTone((i + .5) / w)], x + i, y, 1, h); }
function ccLog(q, x, y, w, h, T) { for (let i = 0; i < h; i++) R(q, T[ccTone((i + .5) / h)], x, y + i, w, 1); for (let i = 4; i < w - 2; i += 7) R(q, T[1], x + i + (h2(i, x, y) * 3 | 0), y + (h >> 1), 2, 1); }
// 直板：每片深淺略不同，左緣亮、縫暗
function ccPlank(q, x, y, w, h, T, bw, s) {
  for (let i = 0; i < w; i += bw) { const b = Math.min(bw, w - i), t = h2(i, s, 71) < .3 ? 1 : 2; R(q, T[t], x + i, y, b, h); R(q, T[t + 1], x + i, y, 1, h); R(q, T[0], x + i + b - 1, y, 1, h); if (b > 2) R(q, T[t - 1], x + i + 1, y + 2 + (h2(i, s, 72) * Math.max(1, h - 5) | 0), 1, 2); }
  R(q, T[4], x, y, w, 1);
}
// 砌磚砌石：一塊一塊深淺不同，左邊受光、右邊背光；bh 皮高、bl 塊長（都含縫）
function ccBrick(q, x, y, w, h, T, bh, bl, s) {
  R(q, T[0], x, y, w, h);
  for (let r = 0; r * bh < h; r++) for (let bx = x - (r % 2 ? bl >> 1 : 0); bx < x + w; bx += bl) {
    const a = Math.max(x, bx), b = Math.min(x + w, bx + bl - 1); if (b <= a) continue;
    const n = h2(bx, r, s), u = (a + b) / 2, k = (u - x) / w; let t = n < .2 ? 3 : n > .8 ? 1 : 2; if (k > .74) t--; else if (k < .2 && n < .6) t = 3;
    t = Math.max(1, Math.min(3, t)); const yy = y + r * bh, hh = Math.min(bh - 1, y + h - yy);
    R(q, T[t], a, yy, b - a, hh); if (t > 1 && n < .55) R(q, T[t + 1], a, yy, Math.max(1, (b - a) >> 1), 1);
  }
}
// 拱洞：上半圓、下直的
function ccArch(q, x, y, w, h, c) { const r = w / 2; for (let j = 0; j < h; j++) { const k = j < r ? Math.round(Math.sqrt(r * r - (r - j - .5) * (r - j - .5))) : r; R(q, c, x + r - k, y + j, k * 2, 1); } }
// 火：四層由外到內，四格一圈左右擺；cx 底部中心、by 底
const CCF = ['#b8342a', '#e8662a', '#f8b03c', '#fff0b4'];
function ccFire(g, cx, by, w, h, f) {
  const p = f * Math.PI / 2;
  CCF.forEach((c, i) => { const kh = [1, .82, .58, .3][i], kw = [1, .74, .48, .24][i], H = Math.max(1, Math.round(h * kh));
    for (let y = 0; y < H; y++) { const t = y / H, hw = w / 2 * kw * Math.pow(1 - t, .7) * (1 + .22 * Math.sin(y * 1.1 - p)), sx = Math.sin(t * 3 + p) * t * w * .2, a = Math.round(cx + sx - hw), b = Math.max(a + 1, Math.round(cx + sx + hw)); R(g, c, a, by - y - 1, b - a, 1); } });
  if (h > 6) { const e = [[-.3, 1.12], [.24, 1.02], [.36, 1.2], [-.1, 1.22]][f % 4]; R(g, CCF[2], Math.round(cx + e[0] * w), Math.max(0, Math.round(by - h * e[1])), 1, 1); }
}
// 旗：桿在左（dir 1）或右（-1），布面一節一節起伏，波峰亮、波谷暗；rows 是布上的紋（字串，照色盤 pal）
function ccFlag(q, x, y, w, h, T, f, dir = 1, rows, pal, px = 2, py = 1) {
  for (let i = 0; i < w; i++) {
    const a = i * .85 - f * Math.PI / 2, dy = Math.round(Math.sin(a) * Math.min(1, i / 3)), s = Math.cos(a), X = dir > 0 ? x + i : x - i, hh = h - (i === w - 1 ? 1 : 0);
    R(q, T[s > .45 ? 3 : s < -.45 ? 1 : 2], X, y + dy, 1, hh);
    if (rows) for (let j = 0; j < rows.length; j++) { const c = pal[rows[j][dir > 0 ? i - px : rows[0].length - 1 - (i - px)]]; if (c) R(q, c, X, y + dy + py + j, 1, 1); }
  }
}
// 鏽鐵箍、門環
const ccBand = (q, x, y, w, T) => { R(q, T[0], x, y + 1, w, 1); R(q, T[2], x, y, w, 1); R(q, T[4], x + 1, y, Math.max(1, w >> 2), 1); };
// 炊煙、香：小小一縷，四格往上
function ccWisp(g, x, y, f, c = 'rgba(236,236,240,.55)') { for (let i = 0; i < 4; i++) { const t = (i + f / 4) / 4; R(g, c, Math.round(x + Math.sin(t * 6) * 1.4), Math.round(y - t * 9), i < 2 ? 1 : 2, i < 2 ? 2 : 1); } }
// 船身（俯視帶一點正面）：甲板、遠舷亮線、近舷一道立面。both 兩頭尖、否則船頭在右
function ccHull(q, x0, x1, cy, hw, side, H, D, both) {
  for (let x = x0; x <= x1; x++) {
    const u = (x - x0) / (x1 - x0), pr = both ? Math.pow(Math.sin(Math.PI * Math.min(.985, Math.max(.015, u))), .6) : u < .66 ? .88 + .12 * Math.min(1, u * 10) : Math.sqrt(Math.max(0, 1 - Math.pow((u - .66) / .345, 2)));
    const w = Math.max(1, Math.round(hw * pr)), s = Math.max(1, Math.round(side * (.35 + .65 * pr))), e = both ? Math.abs(u - .5) * 2 : Math.max(0, (u - .5) * 2), dy = -Math.round(e * e * e * 3), t = cy + dy;
    R(q, D[2], x, t - w, 1, w * 2);
    for (let y = -w; y < w; y++) if ((y + 60) % 3 === 0) R(q, D[1], x, t + y, 1, 1); else if (h2(x >> 3, y + 40 - (y + 60) % 3, 73) < .2) R(q, D[3], x, t + y, 1, 1);
    R(q, D[0], x, t - w + 1, 1, 1); R(q, H[4], x, t - w, 1, 1);
    R(q, H[4], x, t + w - 1, 1, 1); R(q, H[2], x, t + w, 1, s); R(q, H[1], x, t + w + (s >> 1), 1, 1); R(q, H[0], x, t + w + s - 1, 1, 1);
  }
}
const ccWake = (g, x, y, w, f, c = 'rgba(200,232,240,.5)') => { for (let i = 0; i < w; i++) if ((i + f * 2) % 8 < 5) R(g, c, x + i, y + ((i >> 3) % 2), 1, 1); };
// 方帆：左亮右暗、中間鼓起，一道一道帆竹
function ccSail(q, x, y, w, h, T, gap = 4) {
  for (let i = 0; i < w; i++) { const u = i / (w - 1), t = u < .3 ? 3 : u < .7 ? 2 : 1, b = Math.round(Math.sin(u * Math.PI) * 2); R(q, T[t], x + i, y, 1, h - 2 + b); if (u < .22 && u > .05) R(q, T[4], x + i, y, 1, h - 3 + b); for (let j = gap; j < h - 3; j += gap) R(q, T[Math.max(0, t - 1)], x + i, y + j + (b > 1 ? 1 : 0), 1, 1); }
}

/* ---------- 灰窯原、官道 ---------- */
ccDef('WELL', 450, (g, v, f) => {
  ccSh(g, 1, 21, 14);
  ccL(g, (q) => {
    for (const x of [1, 13]) ccCyl(q, x, 3, 2, 12, CCT.wd);
    ccLog(q, 1, 2, 14, 3, CCT.wd); for (const x of [6, 7, 8, 9]) R(q, x % 2 ? CCT.cl[3] : CCT.cl[1], x, 1, 1, 4); R(q, CCT.ir[3], 14, 1, 1, 3);   // 轆轤上繞的繩、搖柄
    for (let y = 0; y < 7; y++) { const hw = [4, 6, 7, 7, 7, 7, 6][y]; R(q, CCT.st[y < 3 ? 4 : 3], 8 - hw, 11 + y, hw * 2, 1); }   // 井圈
    ccBrick(q, 1, 17, 14, 5, CCT.st, 3, 5, 11); R(q, CCT.st[0], 1, 17, 14, 1); R(q, CCT.st[4], 2, 16, 11, 1);
  });
  for (let y = 0; y < 4; y++) { const hw = [4, 5, 5, 4][y]; R(g, y ? '#2c5f8e' : '#1c2c44', 8 - hw, 12 + y, hw * 2, 1); }
  R(g, '#5aa2d6', [4, 5, 6, 5][f], 14, 4, 1); R(g, '#c9e8f6', [9, 10, 9, 8][f], 15, 2, 1); R(g, '#7ab9e4', [10, 9, 10, 11][f], 13, 1, 1);
  const bx = [0, 0, 1, 0][f]; R(g, CCT.cl[3], 7, 5, 1, 2); ccL(g, (q) => { ccBox(q, 5 + bx, 7, 5, 4, CCT.wd); R(q, CCT.ir[3], 5 + bx, 9, 5, 1); });
});
const CC_AWN = [['#d8c48c', '#7f9a5a'], ['#8fa9b8', '#dfe6e2'], ['#b8604e', '#e6d6b4']];
// 市集的布篷：一條一條帶明暗，前緣剪成波浪
function ccAwn(q, x, y, w, a, b, sw = 4) {
  const A = ramp(a), B = ramp(b);
  for (let i = 0; i < w; i++) { const T = ((i / sw) | 0) % 2 ? B : A, k = i % sw; R(q, T[2], x + i, y, 1, 7); R(q, T[3], x + i, y, 1, 3); R(q, T[4], x + i, y, 1, 1); R(q, T[1], x + i, y + 6, 1, k === 0 || k === sw - 1 ? 2 : 3); }
}
ccDef('MSTALL', 0, (g, v) => {
  ccSh(g, 0, 25, 16);
  ccL(g, (q) => { for (const x of [1, 13]) ccCyl(q, x, 7, 2, 19, CCT.wd); ccPlank(q, 1, 18, 14, 7, CCT.wd, 4, 5 + v); R(q, CCT.wd[4], 0, 16, 16, 1); R(q, CCT.wd[3], 0, 17, 16, 1); R(q, CCT.wd[0], 1, 18, 14, 1); });
  R(g, 'rgba(30,20,40,.35)', 3, 9, 10, 4);
  ccL(g, (q) => {
    if (v === 0) { for (const [x, c] of [[1, '#7fae4e'], [6, '#d8772e'], [11, '#e0dcc0']]) { const T = ramp(c); R(q, CCT.cl[1], x, 14, 4, 2); R(q, T[2], x, 12, 4, 2); R(q, T[4], x, 11, 2, 1); R(q, T[1], x + 3, 13, 1, 1); R(q, '#4f8745', x + 1, x === 6 ? 10 : 11, 2, 1); } }
    else if (v === 1) { R(q, '#cfe4ee', 1, 14, 14, 2); for (let i = 0; i < 3; i++) { const x = 1 + i * 5; R(q, '#8aa4b8', x, 13, 4, 1); R(q, '#dfeaf0', x, 12, 3, 1); R(q, '#5a7288', x + 3, 12, 1, 3); R(q, OUT, x, 13, 1, 1); } }
    else { R(q, CCT.wd[4], 1, 15, 14, 1); for (let i = 0; i < 3; i++) { const x = 1 + i * 5; R(q, '#a03c34', x, 11, 4, 4); R(q, '#d06050', x, 11, 2, 3); R(q, '#f0d8c0', x, 11, 4, 1); R(q, '#f0d8c0', x + 2, 13, 1, 1); } }
  });
  ccL(g, (q) => ccAwn(q, 0, 1, 16, CC_AWN[v][0], CC_AWN[v][1]));
});
ccDef('LAMP', 320, (g, v, f) => {
  ccSh(g, 4, 29, 8);
  ccL(g, (q) => {
    ccBox(q, 4, 28, 8, 3, CCT.st); ccBox(q, 5, 26, 6, 2, CCT.st);
    ccCyl(q, 7, 11, 2, 15, CCT.ir); R(q, CCT.ir[3], 6, 14, 4, 1); R(q, CCT.ir[1], 6, 23, 4, 1);
    R(q, CCT.ir[3], 7, 0, 2, 1); R(q, CCT.ir[3], 5, 1, 5, 1); R(q, CCT.ir[1], 10, 1, 1, 1); R(q, CCT.ir[2], 4, 2, 8, 1);
    R(q, '#e8922e', 4, 3, 8, 7); R(q, ['#ffc64e', '#ffcf5c', '#ffc64e', '#f8b840'][f], 5, 3, 6, 6); R(q, '#ffe48c', 6, 4 + (f & 1), 4, 4); R(q, '#fff8d8', 7, 5 - (f === 2 ? 1 : 0), 2, 3);
    R(q, CCT.ir[1], 4, 3, 1, 7); R(q, CCT.ir[0], 11, 3, 1, 7); R(q, CCT.ir[2], 5, 10, 6, 1);
  });
});
ccDef('ALTAR', 380, (g, v, f) => {
  ccSh(g, 0, 21, 16);
  ccL(g, (q) => {
    ccBox(q, 0, 10, 16, 3, CCT.rd); ccPlank(q, 1, 13, 14, 9, CCT.rd, 5, 3); R(q, CCT.rd[0], 1, 13, 14, 1);
    R(q, CCT.gd[2], 4, 13, 8, 7); R(q, CCT.gd[4], 4, 13, 1, 7); R(q, CCT.gd[1], 11, 13, 1, 7); R(q, CCT.rd[1], 5, 14, 6, 5); R(q, CCT.gd[3], 7, 15, 2, 3); R(q, CCT.gd[4], 6, 16, 4, 1); for (let x = 4; x < 12; x += 2) R(q, CCT.gd[1], x, 20, 1, 1);
  });
  ccL(g, (q) => { ccBox(q, 5, 6, 6, 3, CCT.gd); R(q, CCT.gd[1], 5, 9, 1, 1); R(q, CCT.gd[1], 10, 9, 1, 1); R(q, '#e4dcc8', 6, 5, 4, 1); });
  [[6, 2], [8, 1], [9, 2]].forEach(([x, y], i) => { R(g, '#8a4a32', x, y, 1, 5 - y); R(g, (f + i) % 4 < 2 ? '#ff8a3a' : '#ffe08a', x, y, 1, 1); });
  R(g, 'rgba(236,236,240,.6)', [7, 8, 10, 10][f], [1, 0, 0, 1][f], 1, 1); R(g, 'rgba(236,236,240,.6)', [10, 11, 11, 10][f], [0, 1, 0, 0][f], 1, 1);
  R(g, 'rgba(255,190,90,.35)', 4, 10, 8, 1);
});
ccDef('TENT', 0, (g) => {
  const T = ramp('#c0a878'), hw = (y) => 1 + (y - 3) * .53;
  ccSh(g, 1, 23, 24);
  ccL(g, (q) => {
    for (let y = 3; y < 24; y++) { const w = Math.round(hw(y)); for (let i = -w; i < w; i++) { const k = i / w; R(q, T[k < -.86 ? 4 : k < -.12 ? 3 : k < .55 ? 2 : 1], 13 + i, y, 1, 1); } }
    for (const [k, c] of [[-.62, 2], [-.36, 4], [.3, 1], [.66, 2]]) for (let y = 8; y < 24; y++) R(q, T[c], Math.round(13 + hw(y) * k), y, 1, 1);   // 布的摺
    R(q, CCT.wd[3], 12, 0, 1, 4); R(q, CCT.wd[1], 13, 0, 1, 4); R(q, T[0], 2, 23, 22, 1);
    ccBox(q, 16, 15, 4, 4, ramp('#8a7a90')); for (const [x, y] of [[15, 14], [20, 14], [15, 19], [20, 19]]) R(q, T[0], x, y, 1, 1);   // 補丁
  });
  for (let y = 11; y < 24; y++) { const w = 1 + ((y - 11) * .34); for (let i = -Math.round(w); i < Math.round(w); i++) R(g, y < 13 ? OUT : '#1c1626', 12 + i, y, 1, 1); }
  for (let y = 13; y < 24; y++) { const w = Math.round(1 + (y - 11) * .34); R(g, T[4], 11 - w, y, 1, 1); R(g, T[1], 12 + w, y, 1, 1); R(g, T[2], 13 + w, y, 1, 1); }   // 兩片掀開的門布
  R(g, '#5a3a3a', 9, 22, 6, 2); R(g, '#7a5248', 9, 22, 4, 1);
}, 0);
ccDef('XS_KILN', 300, (g, v, f) => {
  const B = CCT.br; ccSh(g, 2, 93, 44);
  ccL(g, (q) => {
    // 兩邊的土坡：越往下越寬
    for (let y = 18; y < 93; y++) { const w = 15 + (y - 18) * .1 + h2(y >> 2, 1, 5170) * 2 | 0; for (let i = -w; i < w; i++) R(q, i < 0 ? '#8a6a4c' : '#6a4e40', 24 + i, y, 1, 1); if (h2(y, 2, 5170) < .3) { R(q, CCT.gr[SEASON === 3 ? 1 : 3], 24 - w, y, 2, 1); R(q, CCT.gr[1], 24 + w - 3, y, 3, 1); } }
    ccBrick(q, 19, 3, 10, 14, B, 3, 5, 31); ccBox(q, 18, 2, 12, 2, B); R(q, '#1a1016', 21, 2, 6, 1);   // 坡頂的煙囪
  });
  for (let i = 0; i < 6; i++) {   // 六節拱，從坡頂往下疊
    const y0 = 14 + i * 11, hw = 14 + i;
    ccL(g, (q) => ccMask(q, (m) => { ccBrick(m, 24 - hw, y0, hw * 2, 18, B, 3, 6, 40 + i); for (let x = 24 - hw; x < 24 + hw; x++) { const r = Math.sqrt(Math.max(0, 1 - Math.pow((x + .5 - 24) / hw, 2))), ty = Math.round(y0 + 7 - 7 * r); R(m, B[x < 26 ? 4 : 3], x, ty, 1, 1); R(m, B[x < 26 ? 3 : 2], x, ty + 1, 1, 1); } },
      (x, y) => { const r = Math.pow((x + .5 - 24) / hw, 2); return r < 1 && y >= Math.round(y0 + 7 - 7 * Math.sqrt(1 - r)) && y < y0 + 18; }));
    if (i > 0) { const x = 24 - hw + 2, on = (f + i) % 4; R(g, OUT, x, y0 + 7, 5, 5); R(g, '#7a241a', x + 1, y0 + 8, 3, 3); R(g, CCF[on === 3 ? 0 : 1], x + 1, y0 + 9, 3, 2); if (on < 2) R(g, CCF[2], x + 2, y0 + 9 + on % 2, 1, 1); R(g, B[4], x, y0 + 6, 4, 1); }   // 側面的投柴孔
  }
  ccL(g, (q) => {   // 窯頭：厚磚牆、拱形火口
    ccBrick(q, 3, 78, 42, 13, B, 3, 6, 52); R(q, B[4], 3, 77, 40, 1); R(q, B[3], 3, 78, 41, 1); ccBox(q, 2, 90, 44, 4, CCT.st); for (let x = 8; x < 44; x += 7) R(q, CCT.st[1], x, 91, 1, 3);
    for (let a = 0; a <= 12; a++) { const t = Math.PI * a / 12; R(q, a % 2 ? '#e0a078' : B[3], Math.round(24 - Math.cos(t) * 10) - 1, Math.round(87 - Math.sin(t) * 9) - 1, 2, 2); }
  });
  ccArch(g, 16, 79, 16, 12, '#22100e'); R(g, '#7a241a', 17, 87, 14, 4); for (const [x, w, h, p] of [[20, 7, 7, 0], [28, 7, 7, 2], [24, 9, 10, 1]]) ccFire(g, x, 91, w, h, (f + p) % 4);
  R(g, 'rgba(255,170,80,.45)', 13, 91, 22, 1); R(g, 'rgba(255,170,80,.25)', 9, 92, 30, 2);
  for (const [x, y] of [[36, 85], [38, 88], [40, 86]]) R(g, CCT.wd[3], x, y, 4, 1), R(g, CCT.wd[1], x, y + 1, 4, 1);   // 堆在窯口的柴
}, 1);

/* ---------- 鎮西 ---------- */
ccDef('ZX_FORGE', 280, (g, v, f) => {
  const B = CCT.br; ccSh(g, 0, 37, 32);
  ccL(g, (q) => {
    ccBrick(q, 10, 1, 12, 7, B, 3, 5, 61); ccBox(q, 9, 1, 14, 2, CCT.ir); R(q, '#1a1016', 12, 1, 8, 1);
    for (let y = 7; y < 13; y++) { const w = 7 + (y - 7) * 1.4 | 0; R(q, CCT.ir[y === 7 ? 4 : 2], 16 - w, y, w * 2, 1); R(q, CCT.ir[4], 16 - w, y, 2, 1); R(q, CCT.ir[1], 16 + w - 4, y, 4, 1); }   // 鐵皮煙罩
    ccBrick(q, 3, 14, 26, 19, B, 4, 7, 62); R(q, CCT.ir[3], 2, 13, 28, 1); R(q, CCT.ir[1], 2, 14, 28, 1); for (let x = 4; x < 30; x += 5) R(q, CCT.ir[4], x, 13, 1, 1);
    ccBox(q, 1, 32, 30, 5, CCT.st); for (let x = 8; x < 30; x += 8) R(q, CCT.st[1], x, 33, 1, 4);
    ccArch(q, 7, 17, 18, 15, B[4]); ccArch(q, 8, 18, 16, 14, B[0]);
  });
  ccArch(g, 9, 19, 14, 13, '#22100e'); R(g, '#a02c1c', 10, 28, 12, 4);
  ccFire(g, 13, 32, 7, 8, f); ccFire(g, 19, 32, 7, 8, (f + 2) % 4); ccFire(g, 16, 32, 10, 12, (f + 1) % 4);
  R(g, 'rgba(255,170,80,.5)', 7, 32, 18, 1); R(g, 'rgba(255,170,80,.28)', 4, 33, 24, 2);
  R(g, CCT.ir[4], 26, 20, 1, 9); R(g, CCT.ir[0], 27, 20, 1, 9); R(g, CCT.ir[3], 25, 28, 1, 3); R(g, CCT.ir[3], 28, 28, 1, 3);   // 掛在爐邊的火鉗
  R(g, ['#ff9a3a', '#ffd45e', '#ff9a3a', '#e8662a'][f], 4 + f, 26 - f * 3, 1, 1);
});
ccDef('ZX_GRANARY', 0, (g) => {
  const W = CCT.wd; ccSh(g, 1, 37, 30);
  ccL(g, (q) => {
    for (const x of [3, 14, 25]) { ccCyl(q, x, 26, 4, 11, CCT.dk); ccBox(q, x - 1, 36, 6, 2, CCT.st); ccBox(q, x - 1, 29, 6, 2, CCT.st); }   // 柱與防鼠的圓石盤
    ccPlank(q, 2, 8, 28, 18, W, 4, 71); for (const y of [12, 21]) ccLog(q, 1, y, 30, 2, CCT.dk); ccCyl(q, 1, 7, 2, 19, CCT.dk); ccCyl(q, 29, 7, 2, 19, CCT.dk); ccLog(q, 0, 25, 32, 3, W);
    const S = ramp('#b8a060'); for (let x = 0; x < 32; x++) { const e = h2(x, 1, 72); R(q, S[e < .3 ? 1 : 2], x, 2, 1, 5 + (e > .6 ? 1 : 0)); R(q, S[e > .5 ? 4 : 3], x, 1 + (e > .8 ? 0 : 1), 1, 2); } R(q, S[0], 0, 5, 32, 1);   // 倉頂壓的草簾邊
  });
  ccL(g, (q) => { ccPlank(q, 11, 11, 10, 14, CCT.dk, 5, 73); R(q, CCT.ir[2], 11, 14, 10, 1); R(q, CCT.ir[2], 11, 22, 10, 1); });
  R(g, '#ece2c8', 14, 12, 4, 8); R(g, '#c8b898', 17, 12, 1, 8); R(g, '#c23a2c', 15, 14, 2, 3); R(g, CCT.gd[3], 14, 20, 4, 3); R(g, CCT.gd[1], 15, 21, 2, 1);
  for (let y = 27; y < 38; y += 3) { R(g, OUT, 19, y + 1, 6, 1); R(g, W[3], 19, y, 6, 1); } R(g, W[4], 19, 25, 1, 13); R(g, W[1], 24, 25, 1, 13);   // 梯子
  for (const [x, y] of [[6, 37], [8, 38], [9, 37], [11, 38]]) R(g, '#e0c070', x, y, 1, 1);
});
function ccZxArch(g) {
  ccSh(g, 0, 57, 16); ccSh(g, 64, 57, 16);
  ccL(g, (q) => {
    for (const x of [6, 69]) { ccCyl(q, x, 8, 5, 46, CCT.rd); for (const y of [22, 40]) { R(q, CCT.gd[3], x, y, 5, 1); R(q, CCT.gd[1], x, y + 1, 5, 1); } const X = x - 3; ccBox(q, X, 51, 11, 4, CCT.st); ccBox(q, X - 1, 55, 13, 3, CCT.st); R(q, CCT.st[1], X + 4, 52, 3, 2); }
    ccBox(q, 1, 14, 78, 6, CCT.rd); R(q, CCT.tl[2], 2, 17, 76, 1); for (let x = 5; x < 76; x += 7) { R(q, CCT.gd[3], x, 16, 3, 1); R(q, CCT.gd[2], x + 1, 15, 1, 3); }
    for (let x = 5; x < 76; x += 8) { ccBox(q, x, 10, 4, 4, CCT.tl); R(q, CCT.gd[3], x + 1, 11, 2, 1); }   // 兩道樑之間的斗
    ccBox(q, 2, 4, 76, 6, CCT.bl); for (let x = 4; x < 76; x += 6) { R(q, CCT.gd[3], x, 6, 3, 2); R(q, CCT.rd[3], x + 4, 7, 1, 1); } R(q, CCT.gd[3], 2, 4, 76, 1); R(q, CCT.gd[1], 2, 9, 76, 1);
    for (const [x, d] of [[11, 1], [68, -1]]) for (let i = 0; i < 9; i++) R(q, CCT.tl[i < 3 ? 3 : 2], d > 0 ? x + i : x - i, 20, 1, 9 - i);   // 樑下的雀替
    for (const x of [1, 77]) ccBox(q, x, 2, 2, 4, CCT.gd);
  });
  for (const x of [13, 64]) R(g, CCT.gd[3], x, 22, 2, 1);
}
ccDef('ZX_ARCH', 0, ccZxArch);
const CC_TIGER = [   // 下山虎的浮雕：O 深刻線、m 石面、l 受光
  '..................ll..l..', '.................lmmllm..', '..ll............lmOmmOm..', '.lm..llllllllllllmmmmmmO.', '.m..lmmOmmOmmOmmmmOmlllO.', '.O.lmmmmOmmOmmOmmmmmmOO..', '..OmmmOmmOmmOmmmmmmOO....', '..lmmmmOOOOOOmmmmmO......', '.lmmOmm.....OlmmOlmO.....', '.lmO.lmm.....lmO..lmO....', 'lmO...lmO...lmO....lmO...', 'llO...llO...llO....llO...'];
ccDef('ZX_SCREEN', 0, (g) => {
  const S = CCT.sl, M = ramp('#c2baa8'); ccSh(g, 0, 31, 48);
  ccL(g, (q) => {
    ccBrick(q, 2, 9, 44, 19, S, 3, 7, 81); ccBox(q, 1, 27, 46, 2, S); ccBox(q, 2, 29, 44, 2, S); ccBox(q, 0, 31, 48, 2, CCT.st);
    for (let x = 0; x < 48; x += 4) { ccCyl(q, x, 3, 4, 5, CCT.bk); R(q, CCT.bk[4], x + 1, 7, 2, 1); } R(q, CCT.bk[3], 0, 2, 48, 1); R(q, CCT.bk[4], 2, 1, 44, 1);
  });
  ccL(g, (q) => { ccBox(q, 8, 10, 32, 16, M); R(q, M[1], 9, 11, 30, 14); R(q, M[2], 10, 12, 29, 13); });
  PX(g, CC_TIGER, { O: M[0], m: M[3], l: '#f6f0dc' }, 11, 12);
  for (const [x, y] of [[36, 13], [37, 12], [35, 23], [30, 24], [11, 24]]) R(g, M[0], x, y, 2, 1);
});
ccDef('ZX_DRUM', 0, (g) => {
  const S = CCT.sl; ccSh(g, 0, 69, 48);
  ccL(g, (q) => { ccBrick(q, 1, 37, 46, 30, S, 5, 9, 91); ccBox(q, 0, 66, 48, 4, CCT.st); ccBox(q, 3, 30, 42, 7, S); R(q, CCT.st[4], 3, 30, 41, 1); for (let x = 5; x < 44; x += 5) { ccBox(q, x, 28, 3, 3, S); } });
  ccL(g, (q) => { ccArch(q, 15, 47, 18, 21, CCT.st[3]); for (let y = 52; y < 68; y += 4) { R(q, CCT.st[1], 15, y, 2, 1); R(q, CCT.st[1], 31, y, 2, 1); } R(q, CCT.st[1], 20, 48, 1, 2); R(q, CCT.st[1], 27, 48, 1, 2); });
  ccArch(g, 17, 50, 14, 18, '#17121e'); R(g, '#2c2436', 18, 56, 4, 12); R(g, CCT.gd[3], 21, 42, 6, 3); R(g, CCT.gd[1], 22, 43, 4, 1);
  ccL(g, (q) => { for (const x of [5, 39]) ccCyl(q, x, 6, 4, 24, CCT.rd); ccBox(q, 3, 2, 42, 5, CCT.rd); R(q, CCT.tl[2], 4, 5, 40, 1); for (let x = 7; x < 43; x += 6) R(q, CCT.gd[3], x, 4, 3, 1); });
  ccL(g, (q) => {   // 大鼓：圓鼓面朝前、一圈銅釘
    for (const x of [10, 21]) ccCyl(q, x, 25, 2, 6, CCT.dk);
    for (let y = 0; y < 17; y++) for (let x = 0; x < 17; x++) { const dx = x - 8, dy = y - 8, d = Math.sqrt(dx * dx + dy * dy); if (d > 8.3) continue; const t = dx + dy; R(q, d > 6.2 ? CCT.rd[t < -4 ? 4 : t > 5 ? 1 : 2] : CCT.cl[t < -4 ? 4 : t > 5 ? 2 : 3], 8 + x, 10 + y, 1, 1); if (d > 6.4 && d < 7.6 && (x + y * 3) % 4 === 0) R(q, CCT.gd[4], 8 + x, 10 + y, 1, 1); }
    R(q, CCT.cl[1], 14, 17, 5, 1); R(q, CCT.cl[1], 16, 15, 1, 5);
  });
  ccL(g, (q) => {   // 銅鐘：上窄下闊、下緣外撇
    R(q, CCT.ir[2], 32, 7, 2, 3); const T = ramp('#7e8a50'); for (let y = 0; y < 15; y++) { const w = y < 2 ? 3 : y < 12 ? 4 + (y > 6 ? 1 : 0) : 6; for (let i = 0; i < w * 2; i++) R(q, T[ccTone((i + .5) / (w * 2))], 33 - w + i, 10 + y, 1, 1); } for (const y of [14, 19]) R(q, T[0], 28, y, 10, 1); R(q, T[4], 30, 16, 1, 2); R(q, T[4], 34, 16, 1, 2);
  });
});
ccDef('ZX_GTOWER', 420, (g, v, f) => {
  const S = CCT.sl; ccSh(g, 0, 51, 32);
  ccL(g, (q) => { ccBrick(q, 1, 23, 30, 27, S, 4, 8, 101); ccBox(q, 0, 49, 32, 3, CCT.st); ccBox(q, 0, 19, 32, 4, S); for (let x = 0; x < 32; x += 6) ccBox(q, x, 14, 4, 5, S); });
  R(g, CCT.gr[1], 2, 47, 5, 2); R(g, CCT.gr[3], 3, 46, 2, 1); R(g, CCT.gr[1], 25, 48, 4, 1);
  R(g, OUT, 14, 33, 4, 8); R(g, '#17121e', 15, 34, 2, 7); R(g, S[4], 13, 33, 1, 8);   // 箭孔
  ccL(g, (q) => {
    for (const x of [3, 25]) ccCyl(q, x, 3, 4, 16, CCT.rd);
    ccBox(q, 2, 10, 28, 2, CCT.rd); for (let x = 8; x < 25; x += 3) R(q, x % 2 ? CCT.rd[1] : CCT.rd[3], x, 12, 1, 5); R(q, CCT.wd[3], 3, 17, 26, 2);
    ccBox(q, 1, 1, 30, 3, CCT.bk); for (let x = 4; x < 30; x += 5) R(q, CCT.gd[3], x, 2, 2, 1);
  });
  if (v) { ccCyl(g, 12, 0, 2, 11, CCT.wd); ccL(g, (q) => ccFlag(q, 14, 2, 10, 6, ramp('#34303e'), f, 1, ['.ww..', 'w..w.', '.ww..'], { w: '#e8ecf2' })); }
  else { ccL(g, (q) => { ccBox(q, 10, 4, 12, 6, CCT.bk); R(q, CCT.gd[3], 10, 4, 12, 1); R(q, CCT.gd[1], 10, 9, 12, 1); }); for (const x of [12, 17]) { R(g, CCT.gd[4], x, 6, 3, 1); R(g, CCT.gd[3], x + 1, 5, 1, 4); R(g, CCT.gd[3], x, 8, 3, 1); } }
});
const CC_WTIGER = ['.OO............OO.', 'OppO..OOOOOO..OppO', 'OpppOOllllllOOpppO', '.OplllllOOlllllpO.', '.OllllllkklllllmO.', 'OlkklllllllllkkmmO', 'OllklkkllllkklkmmO', 'OkllkkklllkkkklmmO', 'OlkkkykllllykkkmmO', 'OllllllllmmlllmmmO', 'OkkklllkkkklllkkmO', 'OlllllllkkllllmmmO', 'OkklllllkkllllkkmO', '.OllkkkkkkkkkkmmO.', '.OmlkwrrrrrrwkmmO.', '..OmlkwrRRrwkmmO..', '...OOmkkkkkkmOO...', '.....OOOOOOOO.....'];
ccDef('XS_ARCH', 0, (g) => {
  const W = CCT.ws;
  for (const x of [2, 66]) {
    ccSh(g, x - 2, 61, 16);
    ccL(g, (q) => { ccCyl(q, x + 1, 17, 10, 38, W); for (const [y, i] of [[24, 0], [34, 1], [44, 2]]) { R(q, W[1], x + 1, y, 10, 1); R(q, W[4], x + 1, y + 1, 9, 1); R(q, W[1], x + 3 + i, y + 3, 1, 4); R(q, W[1], x + 4 + i, y + 6, 2, 1); } ccBox(q, x, 53, 12, 3, W); ccBox(q, x - 1, 56, 14, 6, W); R(q, W[1], x + 2, 58, 8, 2); R(q, W[4], x + 3, 58, 2, 1); });
  }
  ccL(g, (q) => {
    ccBox(q, 2, 7, 76, 10, W); R(q, W[3], 2, 8, 75, 1); R(q, W[0], 2, 14, 76, 1); for (const x of [0, 76]) { ccBox(q, x, 3, 4, 7, W); }
    for (const [a, b] of [[12, 1], [67, -1]]) for (let i = 0; i < 6; i++) R(q, W[i < 2 ? 3 : 2], b > 0 ? a + i : a - i, 17, 1, 6 - i);
    for (const x0 of [6, 52]) { R(q, W[0], x0, 9, 22, 5); for (let i = 0; i < 5; i++) { const x = x0 + 1 + i * 4; R(q, W[3], x, 10, 3, 1); R(q, W[2], x, 11, 1, 2); R(q, W[3], x + 1, 12, 2, 1); } }   // 雲紋
  });
  PX(g, CC_WTIGER, { O: OUT, p: '#d8a0a0', l: '#f6f6f2', m: '#b8c0d0', k: '#2c2a38', y: '#f2c040', w: '#ffffff', r: '#c23a34', R: '#e8706a' }, 31, 1);
}, 1);

/* ---------- 瘴澤、鎮西北、南荒 ---------- */
ccDef('XS_TOAD', 360, (g, v, f) => {
  const B = CCT.bn; R(g, 'rgba(20,16,30,.28)', 3, 52, 58, 3);
  const arc = (q, pts, w, T) => { for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = pts[i], [c, d] = pts[i + 1], n = Math.max(Math.abs(c - a), Math.abs(d - b)); for (let j = 0; j <= n; j++) { const x = Math.round(a + (c - a) * j / n), y = Math.round(b + (d - b) * j / n); R(q, T[2], x, y, w, w); R(q, T[4], x, y, w > 1 ? w - 1 : 1, 1); if (w > 1) R(q, T[1], x + w - 1, y + w - 1, 1, 1); } } };
  ccL(g, (q) => { arc(q, [[8, 32], [2, 40], [12, 45], [4, 51]], 2, ramp('#a89a78')); arc(q, [[40, 32], [44, 42], [38, 50]], 2, ramp('#a89a78')); for (let i = 0; i < 5; i++) arc(q, [[11 + i * 6, 14 - (i === 2 ? 4 : i % 4 ? 2 : 0)], [16 + i * 6, 24], [14 + i * 6, 42]], 1, ramp('#a89a78')); });   // 遠側的腿與肋
  ccL(g, (q) => {
    arc(q, [[3, 34], [9, 18], [18, 11], [30, 9], [42, 15], [48, 22]], 3, B); for (let i = 0; i < 9; i++) R(q, B[4], 6 + i * 4, [23, 16, 13, 9, 7, 6, 7, 9, 12][i], 2, 2);   // 脊
    for (let i = 0; i < 6; i++) { const x = 9 + i * 6, t = [18, 14, 11, 10, 12, 16][i]; arc(q, [[x, t], [x - 4, t + 11], [x - 3, t + 22], [x + 2, 40 + (i % 2)]], 2, B); }
    arc(q, [[5, 34], [14, 30], [20, 40], [8, 44], [6, 51]], 3, B); R(q, B[3], 3, 51, 13, 2); R(q, B[1], 3, 53, 13, 1); for (const x of [6, 10]) R(q, B[0], x, 52, 1, 2);   // 近側的大後腿
    arc(q, [[44, 32], [40, 42], [46, 50]], 3, B); R(q, B[3], 42, 51, 12, 2); R(q, B[1], 42, 53, 12, 1); for (const x of [46, 50]) R(q, B[0], x, 52, 1, 2);
  });
  ccL(g, (q) => {   // 寬扁的蟾頭：兩個鼓起的眼眶、一張大嘴
    for (let y = 18; y < 41; y++) { const w = y < 22 ? 0 : y < 28 ? 9 + (y - 22) * .5 : y < 36 ? 11 : 11 - (y - 36) * 1.4; for (let i = -Math.round(w); i < w; i++) R(q, B[i < -w * .5 ? 4 : i < w * .3 ? 3 : i < w * .75 ? 2 : 1], 52 + i, y, 1, 1); }
    for (const x of [42, 55]) for (let y = 0; y < 9; y++) for (let i = 0; i < 9; i++) { const d = Math.hypot(i - 4, y - 4); if (d < 4.4) R(q, B[i + y < 7 ? 4 : i + y < 11 ? 3 : 1], x + i, 17 + y, 1, 1); }
  });
  for (const x of [44, 57]) { R(g, '#1a1220', x, 19, 5, 5); R(g, '#1a1220', x + 1, 18, 3, 7); const on = (f + (x > 50 ? 1 : 0)) % 4; R(g, ['#b8ff8a', '#8ae060', '#58b048', '#8ae060'][on], x + 1, 21, 2, 2); }
  R(g, OUT, 44, 32, 17, 2); R(g, OUT, 42, 33, 3, 2); R(g, OUT, 60, 33, 2, 2); for (let x = 45; x < 60; x += 2) R(g, B[4], x, 32, 1, 1); R(g, B[1], 45, 35, 15, 1); R(g, B[0], 50, 27, 1, 2); R(g, B[0], 54, 27, 1, 2); R(g, B[0], 58, 36, 1, 2);
  if (SEASON === 3) snowCap(g.canvas, O.XS_TOAD);
  for (const [x, y, c] of [[8, 27, '#8a5240'], [15, 32, '#6e5a48'], [21, 23, '#a0643e'], [28, 29, '#7a4a40'], [34, 24, '#8a6244']]) {   // 掛著的陶甕
    R(g, '#4a3628', x + 2, y - 7, 1, 7); const T = ramp(c); ccL(g, (q) => { R(q, T[2], x, y + 1, 6, 5); R(q, T[3], x, y + 1, 2, 4); R(q, T[4], x + 1, y + 1, 1, 2); R(q, T[1], x + 5, y + 1, 1, 5); R(q, T[1], x + 1, y + 6, 4, 1); R(q, '#e4d6ac', x + 1, y - 1, 4, 2); R(q, '#b83a2c', x + 1, y + 1, 4, 1); }); R(g, ['#8ad06a', '#c8ff9a', '#8ad06a', '#5a9a4a'][(f + x) % 4], x + 2, y + 4, 2, 1);
  }
  for (let i = 0; i < 7; i++) { const p = f * Math.PI / 2 + i * 1.7, x = Math.round([12, 27, 36, 10, 40, 20, 31][i] + Math.cos(p) * 2), y = Math.round([10, 4, 38, 38, 8, 46, 45][i] + Math.sin(p) * 2); R(g, '#7ac85a', x, y, 2, 2); R(g, '#e4ffb8', x, y, 1, 1); }
});
ccDef('XB_LOOKOUT', 0, (g) => {
  ccSh(g, 1, 37, 30);
  ccL(g, (q) => { for (const x of [7, 22]) ccCyl(q, x, 16, 2, 20, CCT.dk); for (let i = 0; i < 18; i++) { R(q, CCT.dk[2], 6 + i, 18 + i, 2, 1); R(q, CCT.dk[3], 24 - i, 18 + i, 2, 1); } for (const x of [2, 27]) ccCyl(q, x, 14, 3, 24, CCT.wd); });
  ccL(g, (q) => { ccPlank(q, 1, 9, 30, 6, CCT.wd, 5, 111); ccLog(q, 0, 14, 32, 2, CCT.dk); R(q, '#d8d8d0', 1, 9, 29, 1); });
  ccL(g, (q) => { for (let i = 0; i < 10; i++) { const x = 1 + i * 3, h = 6 + (h2(i, 4, 112) * 3 | 0); R(q, CCT.dk[i % 3 ? 2 : 3], x, 10 - h, 2, h); R(q, CCT.dk[4], x, 10 - h, 1, 2); if (i % 3 === 1) { R(q, CCT.gr[1], x - 1, 8 - h + 3, 2, 1); R(q, CCT.gr[3], x + 1, 8 - h + 2, 1, 1); } } R(q, CCT.cl[2], 1, 7, 30, 1); });   // 削尖的木樁當欄
  ccL(g, (q) => { ccBox(q, 12, 15, 1, 23, CCT.wd); ccBox(q, 18, 15, 1, 23, CCT.wd); for (let y = 18; y < 37; y += 4) { R(q, CCT.wd[4], 12, y, 7, 1); R(q, CCT.wd[1], 13, y + 1, 5, 1); } });
}, 1);
ccDef('NH_GODBONE', 420, (g, v, f) => {
  const B = ramp('#dccb96'), G2 = CCT.gd; R(g, 'rgba(30,20,20,.34)', 2, 23, 28, 3);
  const bone = (q, x, y, w, T) => { ccLog(q, x + 2, y + 1, w - 4, 3, T); for (const a of [x, x + w - 4]) { R(q, T[3], a, y, 4, 2); R(q, T[2], a, y + 3, 4, 2); R(q, T[4], a, y, 2, 1); R(q, T[1], a + 3, y + 3, 1, 2); } R(q, T[0], x + (w >> 1), y + 2, 3, 1); };
  ccL(g, (q) => { bone(q, 1, 19, 17, ramp('#b8a67c')); bone(q, 14, 19, 17, ramp('#c8b688')); }); ccL(g, (q) => bone(q, 4, 14, 22, B));
  ccL(g, (q) => {   // 一顆大得不像話的鳥頭骨，喙朝左
    for (let y = 0; y < 13; y++) for (let x = 0; x < 13; x++) { const d = Math.hypot((x - 6) / 6.6, (y - 5.5) / 6); if (d < 1) R(q, B[x + y < 7 ? 4 : x + y < 13 ? 3 : 1], 15 + x, 2 + y, 1, 1); }
    for (let i = 0; i < 12; i++) { const h = Math.max(1, Math.round(5 - i * .38)); R(q, G2[i < 2 ? 1 : 3], 16 - i, 7 + (i * i * .035 | 0), 1, h); R(q, G2[4], 16 - i, 7 + (i * i * .035 | 0), 1, 1); R(q, G2[1], 16 - i, 6 + (i * i * .035 | 0) + h, 1, 1); }
  });
  R(g, OUT, 18, 5, 5, 5); R(g, '#1a1220', 19, 4, 3, 7); R(g, G2[f === 1 ? 4 : 2], 20, 7, 1, 1); R(g, B[0], 11, 9, 2, 1); R(g, B[0], 24, 9, 1, 3); R(g, B[0], 22, 13, 3, 1);
  if (SEASON === 3) snowCap(g.canvas, O.NH_GODBONE);
  [[8, 15], [22, 20], [26, 4], [17, 3], [6, 20], [24, 16]].forEach(([x, y], i) => { const t = (f + i) % 4; if (t < 2) { R(g, G2[4], x, y, 1, 1); if (t === 1) { R(g, '#fff6cc', x, y, 1, 1); R(g, G2[3], x - 1, y, 1, 1); R(g, G2[3], x + 1, y, 1, 1); R(g, G2[3], x, y - 1, 1, 1); R(g, G2[3], x, y + 1, 1, 1); } } });
});

/* ---------- 鎮北、丹湖、寒淵 ---------- */
const CC_SNW = ['#a9bccb', '#cfdce6', '#e6eef3', '#f6fbfd'];
const ccDrift = (q, x, y, w, s = 0) => { for (let i = 0; i < w; i++) { const n = h2(x + i, y, 6100 + s); R(q, CC_SNW[3], x + i, y, 1, 2); if (n > .55) R(q, CC_SNW[2], x + i, y + 2, 1, 1); if (n > .85) R(q, CC_SNW[1], x + i, y + 3, 1, 1); } };   // 牆頭壓的雪
const ccIce = (q, x, y, w, s = 0) => { for (let i = 0; i < w; i += 3) { const h = 2 + (h2(x + i, s, 6101) * 4 | 0); R(q, CCT.ic[3], x + i, y, 1, h); if (h > 3) R(q, CCT.ic[2], x + i + 1, y, 1, h - 2); } };   // 簷下的冰柱
// 牆上的火把：鐵托、木柄、一團火
const ccTorch = (g, x, y, f) => { R(g, OUT, x - 1, y, 4, 7); R(g, CCT.dk[3], x, y + 1, 1, 5); R(g, CCT.dk[1], x + 1, y + 1, 1, 5); R(g, CCT.ir[3], x - 1, y, 4, 1); ccFire(g, x + 1, y, 5, 8, f); };
ccDef('ZB_GTOWER', 260, (g, v, f) => {
  const S = CCT.bk; ccSh(g, 0, 41, 16);
  ccL(g, (q) => { ccBrick(q, 1, 14, 14, 27, S, 4, 7, 121); ccBox(q, 0, 38, 16, 4, S); ccBox(q, 0, 11, 16, 3, S); for (const x of [0, 6, 12]) { ccBox(q, x, 7, 4, 4, S); R(q, CC_SNW[3], x, 6, 4, 1); R(q, CC_SNW[1], x, 7, 4, 1); } });
  ccIce(g, 1, 14, 14, 3); ccDrift(g, 0, 38, 7, 2);
  ccL(g, (q) => { ccBox(q, 5, 23, 6, 7, CCT.gd); R(q, CCT.bk[0], 6, 25, 4, 3); R(q, CCT.gd[4], 7, 26, 2, 1); });
  ccL(g, (q) => { R(q, CCT.ir[2], 4, 8, 8, 2); R(q, CCT.ir[4], 4, 8, 3, 1); }); ccFire(g, 8, 9, 7, 9, f); R(g, 'rgba(255,170,80,.35)', 3, 11, 10, 2);
});
ccDef('ZB_BALLISTA', 0, (g) => {
  const W = CCT.wd; ccSh(g, 2, 20, 28);
  ccL(g, (q) => { ccLog(q, 3, 18, 26, 3, W); for (const x of [6, 23]) { ccCyl(q, x, 12, 3, 8, W); } for (let i = 0; i < 7; i++) { R(q, CCT.dk[3], 9 + i, 18 - i, 2, 1); R(q, CCT.dk[1], 21 - i, 18 - i, 2, 1); } ccBox(q, 5, 11, 22, 3, W); });
  ccL(g, (q) => { for (let i = 0; i < 14; i++) { const y = 5 + Math.round(i * i * .035); R(q, W[i > 11 ? 1 : 4], 15 - i, y, 1, 1); R(q, W[2], 15 - i, y + 1, 1, 2); R(q, W[3], 16 + i, y, 1, 1); R(q, W[1], 16 + i, y + 1, 1, 2); } for (const x of [9, 21]) R(q, CCT.cl[3], x, 6, 2, 4); });   // 弓臂纏麻
  for (let i = 0; i < 12; i++) { const y = 11 + Math.round((12 - i) * .28); R(g, '#e8e6dc', 3 + i, 12 + Math.round(i * .22), 1, 1); R(g, '#e8e6dc', 28 - i, 12 + Math.round(i * .22), 1, 1); }
  ccL(g, (q) => { ccCyl(q, 14, 5, 4, 14, CCT.dk); R(q, CCT.ir[3], 14, 14, 4, 2); R(q, W[4], 15, 2, 1, 13); R(q, W[1], 16, 2, 1, 13); R(q, CCT.ir[4], 15, 1, 1, 3); R(q, CCT.ir[2], 16, 1, 1, 3); R(q, CCT.ir[4], 14, 3, 1, 1); R(q, CCT.ir[1], 17, 3, 1, 1); });
  ccDrift(g, 4, 18, 6, 4); ccDrift(g, 24, 18, 4, 5);
});
ccDef('ZB_MGATE', 260, (g, v, f) => {
  const I = CCT.ic, S = CCT.bk;
  ccBrick(g, 0, 0, 48, 32, [I[2], I[2], I[3], I[4], '#eef8fc'], 8, 13, 131); R(g, I[1], 0, 28, 48, 4); ccDrift(g, 0, 0, 48, 6);
  ccL(g, (q) => { ccArch(q, 6, 8, 36, 30, S[3]); for (let i = 0; i < 6; i++) { R(q, S[0], 6, 14 + i * 4, 3, 1); R(q, S[0], 39, 14 + i * 4, 3, 1); } });
  ccMask(g, (m) => { ccPlank(m, 9, 8, 30, 24, CCT.dk, 5, 132); R(m, OUT, 23, 8, 2, 24); for (const y of [15, 23]) { ccBand(m, 9, y, 30, CCT.ir); R(m, CCT.ir[1], 9, y + 1, 30, 1); for (let x = 11; x < 39; x += 4) R(m, CCT.ir[4], x, y, 1, 1); } for (const x of [19, 26]) { R(m, CCT.gd[3], x, 19, 3, 3); R(m, CCT.gd[1], x + 1, 20, 1, 1); } }, (x, y) => { const d = x + .5 - 24, r = 15; return Math.abs(d) < r && y >= 11 + 15 - Math.sqrt(r * r - d * d); });
  ccIce(g, 13, 12, 22, 7);
  ccTorch(g, 2, 13, f); ccTorch(g, 44, 13, (f + 2) % 4);
});
ccDef('ZB_DRUM', 260, (g, v, f) => {
  const S = CCT.bk; R(g, 'rgba(30,40,60,.24)', 2, 56, 44, 4);
  ccL(g, (q) => { ccBrick(q, 2, 24, 44, 32, S, 5, 9, 141); ccBox(q, 1, 54, 46, 4, S); ccBox(q, 0, 19, 48, 5, S); for (let x = 0; x < 48; x += 11) { ccBox(q, x, 13, 5, 6, S); R(q, CC_SNW[3], x, 12, 5, 2); } });
  ccIce(g, 1, 24, 46, 8); ccDrift(g, 1, 53, 13, 9); ccDrift(g, 36, 53, 10, 3);
  ccL(g, (q) => { ccArch(q, 14, 37, 20, 21, S[4]); for (let y = 44; y < 57; y += 4) { R(q, S[1], 14, y, 2, 1); R(q, S[1], 32, y, 2, 1); } }); ccArch(g, 16, 40, 16, 18, '#12101a'); R(g, '#262230', 17, 46, 4, 12); R(g, 'rgba(255,170,80,.25)', 18, 54, 12, 4);
  ccL(g, (q) => {   // 台上的大鼓：木架、牛皮鼓面
    for (const x of [12, 33]) ccCyl(q, x, 4, 3, 15, CCT.dk); ccLog(q, 11, 2, 26, 3, CCT.dk); R(q, CC_SNW[3], 11, 1, 26, 1);
    for (let y = 0; y < 15; y++) for (let x = 0; x < 15; x++) { const d = Math.hypot(x - 7, y - 7), t = x + y - 14; if (d > 7.4) continue; R(q, d > 5.4 ? CCT.rd[t < -4 ? 4 : t > 5 ? 1 : 2] : CCT.cl[t < -3 ? 4 : t > 4 ? 2 : 3], 17 + x, 5 + y, 1, 1); if (d > 5.6 && d < 6.6 && (x + y * 3) % 4 === 0) R(q, CCT.gd[4], 17 + x, 5 + y, 1, 1); }
  });
  ccTorch(g, 6, 28, f); ccTorch(g, 40, 28, (f + 2) % 4);
});
ccDef('FH_XW_BEACON', 260, (g, v, f) => {
  const S = ramp('#4a5a62'); ccSh(g, 1, 45, 30);
  ccL(g, (q) => { ccMask(q, (m) => ccBrick(m, 1, 20, 30, 26, S, 4, 7, 151), (x, y) => Math.abs(x + .5 - 16) < 11 + (y - 20) * .16 && y < 46); ccBox(q, 1, 16, 30, 4, S); for (const x of [1, 8, 20, 27]) { ccBox(q, x, 11, 4, 5, S); R(q, CC_SNW[3], x, 10, 4, 2); } });
  R(g, CCT.tl[3], 4, 25, 24, 1); R(g, CCT.tl[1], 4, 26, 24, 1); for (let x = 5; x < 28; x += 5) R(g, CCT.tl[4], x, 25, 2, 1); ccIce(g, 3, 20, 26, 9); ccDrift(g, 3, 43, 9, 7);
  ccL(g, (q) => { for (let y = 0; y < 6; y++) { const w = 8 - (y >> 1); R(q, CCT.ir[y ? 2 : 4], 16 - w, 9 + y, w * 2, 1); R(q, CCT.ir[3], 16 - w, 9 + y, 2, 1); R(q, CCT.ir[1], 16 + w - 4, 9 + y, 4, 1); } });
  if (v) { R(g, '#a02c1c', 10, 8, 12, 2); ccFire(g, 12, 10, 8, 8, (f + 2) % 4); ccFire(g, 20, 10, 8, 8, (f + 3) % 4); ccFire(g, 16, 10, 12, 10, f); R(g, 'rgba(255,170,80,.35)', 5, 16, 22, 2); }
  else { R(g, '#2a2420', 10, 8, 12, 2); for (const x of [11, 15, 18]) { R(g, CCT.dk[3], x, 7, 3, 1); R(g, CCT.dk[1], x + 1, 8, 3, 1); } R(g, CC_SNW[2], 16, 6, 3, 1); }   // 熄著：柴堆與薄雪
});
ccDef('DH_YURT', 420, (g, v, f) => {
  const T = ramp('#a08a6e'), hw = (y) => y < 5 ? 0 : y < 14 ? 5 + Math.sqrt((y - 4) / 10) * 9 : 14; R(g, 'rgba(60,80,110,.24)', 1, 27, 30, 3);
  ccL(g, (q) => {
    for (let y = 5; y < 28; y++) { const w = Math.round(hw(y)); for (let i = -w; i < w; i++) { const k = i / w, p = h2((i + 20) / 6 | 0, y / 7 | 0, 160 + v); R(q, T[k < -.7 ? 4 : k > .62 ? 1 : p < .3 ? 3 : p > .8 ? 1 : 2], 16 + i, y, 1, 1); } }
    for (const y of [12, 19]) { const w = Math.round(hw(y)); for (let i = -w; i < w; i++) { R(q, T[0], 16 + i, y + (Math.abs(i) < 5 ? 1 : 0), 1, 1); if (i % 3 === 0) R(q, CCT.cl[3], 16 + i, y - 1 + (Math.abs(i) < 5 ? 1 : 0), 1, 3); } }   // 皮與皮的縫線
    R(q, CCT.wd[3], 12, 1, 1, 5); R(q, CCT.wd[1], 19, 1, 1, 5); R(q, CCT.wd[2], 15, 0, 1, 5); R(q, '#2a1e24', 13, 4, 6, 1);
    for (let i = -8; i < 8; i++) { const y = 5 + Math.round(i * i * .05); R(q, CC_SNW[3], 16 + i, y, 1, 2); if (h2(i, v, 161) > .5) R(q, CC_SNW[1], 16 + i, y + 2, 1, 1); } R(q, '#e0ccaa', 2, 26, 28, 1); R(q, CC_SNW[2], 2, 27, 28, 1);
  });
  ccL(g, (q) => { ccBox(q, 11, 16, 10, 11, CCT.wd); }); R(g, '#1c1622', 12, 18, 8, 9); const D = ramp(v ? '#8a4a38' : '#6a6a58');
  for (let y = 0; y < 9; y++) R(g, D[y < 2 ? 3 : 2], 12, 18 + y, Math.max(2, 7 - (y * .6 | 0)), 1); R(g, D[4], 12, 18, 1, 9); R(g, '#ffb85a', 18, 24, 1, 2); R(g, '#c86a2e', 19, 24, 1, 2);   // 掀起一角的皮簾、裡頭的火塘
  ccWisp(g, 16, 5, f);
});
ccDef('HYN_ALTAR', 480, (g, v, f) => {
  const I = CCT.ic; ccSh(g, 1, 21, 30);
  ccL(g, (q) => { ccBrick(q, 3, 10, 26, 9, [I[1], I[1], I[2], I[3], '#eef8fc'], 5, 9, 171); ccBox(q, 1, 8, 30, 3, [I[0], I[1], I[3], I[4], '#ffffff']); ccBox(q, 1, 18, 30, 4, [I[0], I[1], I[2], I[3], I[4]]); });
  for (let i = 0; i < 9; i++) { const x = 3 + i * 3, h = 2 + (h2(i, 2, 172) * 5 | 0); R(g, '#f6fbfd', x, 11, 1, h); R(g, I[3], x + 1, 11, 1, h - 1); }
  R(g, CCT.bl[2], 14, 13, 4, 4); R(g, CCT.bl[4], 14, 13, 2, 1); R(g, CCT.bl[4], 13, 14, 1, 2); R(g, CCT.bl[1], 18, 14, 1, 2);   // 壇心嵌的水紋
  ccL(g, (q) => { const K = CCT.bk; R(q, K[2], 10, 4, 12, 2); R(q, K[3], 10, 4, 4, 2); R(q, K[1], 11, 6, 10, 1); R(q, K[2], 13, 7, 6, 1); R(q, '#b8dcec', 11, 3, 10, 1); });
  R(g, '#eef8fc', [12, 14, 17, 15][f], 3, 2, 1); ccWisp(g, 16, 4, f, 'rgba(236,246,252,.7)'); const t = [[5, 9], [26, 19], [21, 9], [7, 19]][f]; R(g, '#ffffff', t[0], t[1], 1, 1);
});
ccDef('HYN_STATUE', 0, (g) => {
  const I = CCT.ic; ccSh(g, 2, 41, 20);
  ccL(g, (q) => { ccBox(q, 3, 36, 18, 5, I); ccBox(q, 5, 33, 14, 3, I); for (let x = 5; x < 20; x += 4) R(q, I[4], x, 37, 1, 2); });
  ccL(g, (q) => {   // 披著長袍的北海神：袍子一褶一褶凍住
    for (let y = 11; y < 34; y++) { const w = y < 15 ? 4 + (y - 11) * 1.1 : 8 - Math.max(0, 22 - y) * .1 + Math.max(0, y - 26) * .25, W = Math.round(w); for (let i = -W; i < W; i++) { const k = i / W; R(q, I[k < -.72 ? 4 : k < -.15 ? 3 : k < .55 ? 2 : 1], 12 + i, y, 1, 1); } }
    for (const [x, a, b] of [[7, 20, 33], [10, 24, 33], [14, 22, 33], [17, 26, 33]]) { R(q, I[1], x, a, 1, b - a); R(q, I[4], x + 1, a + 1, 1, b - a - 2); }
    R(q, I[3], 7, 18, 10, 3); R(q, I[4], 7, 18, 6, 1); R(q, I[1], 7, 21, 10, 1);   // 攏著的雙袖
    for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) { const d = Math.hypot(x - 4, (y - 4.5) * .9); if (d < 4.3) R(q, I[x + y < 6 ? 4 : x + y < 10 ? 3 : 2], 8 + x, 3 + y, 1, 1); }
    for (const [x, y, h] of [[7, 2, 3], [9, 0, 4], [12, 0, 3], [14, 0, 4], [16, 2, 3]]) { R(q, '#f4fbfe', x, y, 1, h); R(q, I[2], x + 1, y + 1, 1, h - 1); }   // 冰稜的冠
  });
  R(g, 'rgba(232,244,250,.95)', 10, 6, 5, 4); R(g, I[1], 10, 8, 2, 1); R(g, I[1], 13, 8, 2, 1); R(g, I[0], 12, 10, 1, 1); R(g, CCT.bl[2], 11, 19, 3, 2); R(g, '#d8f0fa', 11, 19, 1, 1);
});

/* ---------- 鎮東、廟群 ---------- */
ccDef('ZD_TOWER', 420, (g, v, f) => {
  const W = CCT.wd; ccSh(g, 0, 42, 16);
  ccL(g, (q) => { for (let y = 0; y < 13; y++) { const a = Math.round(y * .7); for (const y0 of [17, 30]) { R(q, CCT.dk[2], 2 + a, y0 + y, 2, 1); R(q, CCT.dk[1], 12 - a, y0 + y, 2, 1); } } });
  ccL(g, (q) => { for (const x of [0, 13]) ccCyl(q, x, 15, 3, 28, W); ccLog(q, 0, 29, 16, 2, W); });
  ccL(g, (q) => { ccPlank(q, 0, 10, 16, 5, W, 4, 181); R(q, W[4], 0, 6, 16, 1); R(q, W[1], 0, 7, 16, 1); for (const x of [0, 5, 10, 14]) R(q, W[3], x, 5, 2, 5); });
  ccL(g, (q) => { R(q, W[4], 5, 16, 1, 27); R(q, W[2], 9, 16, 1, 27); for (let y = 18; y < 43; y += 3) R(q, W[4], 5, y, 5, 1); });
  R(g, OUT, 2, 7, 4, 4); R(g, '#ffc64e', 3, 8, 2, 2); R(g, '#fff1b0', 3, 8 + (f & 1), 1, 1);   // 台角的燈
  R(g, OUT, 8, 0, 3, 7); R(g, W[3], 9, 0, 1, 7); ccFlag(g, 10, 1, 6, 4, CCT.tl, f); 
}, 1);
ccDef('ZD_TEA', 420, (g, v, f) => {
  const W = CCT.wd; ccSh(g, 1, 29, 25);
  ccL(g, (q) => { for (const x of [2, 20]) { ccCyl(q, x, 27, 2, 3, W); } ccLog(q, 0, 25, 25, 3, W); });
  ccL(g, (q) => { for (const x of [4, 19]) ccCyl(q, x, 20, 2, 5, CCT.dk); ccBox(q, 2, 16, 21, 4, W); R(q, W[3], 3, 17, 18, 1); R(q, W[1], 8, 17, 5, 1); });
  ccL(g, (q) => {   // 長嘴銅壺、一座小泥爐
    const C = ramp('#c07a3a'); ccBox(q, 4, 13, 7, 3, CCT.br); R(q, C[2], 4, 8, 6, 5); R(q, C[3], 4, 8, 2, 5); R(q, C[4], 5, 8, 1, 2); R(q, C[1], 9, 9, 1, 4); R(q, C[3], 6, 7, 3, 1); R(q, C[4], 7, 6, 1, 1); for (let i = 0; i < 4; i++) R(q, C[i > 2 ? 4 : 2], 10 + i, 10 - i, 1, 2); R(q, C[1], 3, 7, 1, 4); R(q, C[1], 4, 5, 4, 1);
  });
  R(g, ['#ff9a3a', '#ffd45e', '#ff9a3a', '#e8662a'][f], 6, 14, 3, 1);
  for (const x of [14, 18]) ccL(g, (q) => { R(q, '#dfe8ea', x, 13, 3, 2); R(q, '#ffffff', x, 13, 1, 1); R(q, '#8ab0b8', x + 1, 14, 2, 1); }, '#3a4a58'); R(g, '#a86a2e', 15, 13, 1, 1); R(g, '#a86a2e', 19, 13, 1, 1);
  ccWisp(g, 14, 8, f);
  ccL(g, (q) => { ccCyl(q, 25, 1, 2, 28, ramp('#a89a5a')); R(q, W[2], 23, 28, 6, 2); }); ccL(g, (q) => ccFlag(q, 27, 3, 5, 11, CCT.cl, f)); R(g, CCT.tl[1], 28, 6, 2, 3); R(g, CCT.tl[3], 28, 10, 2, 2);
}, 1);
ccDef('ZD_BLOCK', 420, (g, v, f) => {
  const W = CCT.wd; R(g, 'rgba(20,40,40,.24)', 1, 21, 30, 3);
  ccL(g, (q) => { for (let i = 0; i < 4; i++) for (let y = 0; y < 17; y++) R(q, CCT.dk[y < 3 ? 3 : 1], 9 + i * 7 - Math.round(y * .45), 5 + y, 2, 1); });
  ccL(g, (q) => { ccLog(q, 0, 11, 32, 4, W); for (const x of [3, 27]) { R(q, CCT.ir[3], x, 11, 2, 4); R(q, CCT.ir[1], x + 1, 12, 1, 3); } });
  ccL(g, (q) => { for (let i = 0; i < 4; i++) { const x = 1 + i * 7; for (let y = 0; y < 18; y++) { R(q, W[y < 3 ? 4 : 3], x + Math.round(y * .45), 4 + y, 1, 1); R(q, W[y < 3 ? 4 : 1], x + 1 + Math.round(y * .45), 4 + y, 1, 1); } R(q, CCT.cl[3], x + 3, 12, 3, 1); R(q, CCT.cl[1], x + 3, 13, 3, 1); } });
  ccL(g, (q) => { R(q, W[3], 25, 0, 1, 11); ccFlag(q, 26, 1, 6, 5, CCT.tl, f); });
}, 1);
ccDef('DS_TOWER', 420, (g, v, f) => {
  const W = CCT.wd; ccSh(g, 2, 41, 28);
  const leg = (q, x0, x1, T) => { for (let y = 15; y < 42; y++) { const x = Math.round(x0 + (x1 - x0) * (y - 15) / 27); R(q, T[4], x, y, 1, 1); R(q, T[2], x + 1, y, 1, 1); R(q, T[1], x + 2, y, 1, 1); } };
  ccL(g, (q) => { leg(q, 10, 8, CCT.dk); leg(q, 19, 21, CCT.dk); for (let i = 0; i < 13; i++) { R(q, CCT.dk[3], 9 + i, 26 + i, 2, 1); R(q, CCT.dk[1], 21 - i, 26 + i, 2, 1); } });
  ccL(g, (q) => { leg(q, 5, 1, W); leg(q, 24, 28, W); ccLog(q, 4, 24, 24, 2, W); ccLog(q, 2, 34, 28, 2, W); });
  ccL(g, (q) => { ccPlank(q, 2, 9, 28, 6, W, 4, 191); ccLog(q, 1, 14, 30, 2, CCT.dk); for (let x = 2; x < 30; x += 9) R(q, W[3], x, 4, 2, 5), R(q, W[1], x + 1, 4, 1, 5); R(q, W[4], 1, 4, 30, 1); R(q, W[1], 1, 5, 30, 1); });
  ccL(g, (q) => { R(q, CCT.cl[3], 13, 16, 1, 26); R(q, CCT.cl[1], 18, 16, 1, 26); for (let y = 18; y < 41; y += 3) R(q, W[4], 13, y, 6, 1); });   // 繩梯
  ccL(g, (q) => { R(q, W[3], 15, 0, 1, 9); ccFlag(q, 16, 1, 9, 5, CCT.tl, f, 1, ['yy.', '.yy'], { y: '#e8dc9a' }); });
}, 1);

/* ---------- 招搖、三神、奇肱、黑水：船與海邊 ---------- */
const CC_BOB = [0, 0, 1, 1];
// 收起來的帆：捆在橫桁上，一節一節的繩；兩端垂下支索
const ccFurl = (q, x, y, w) => { ccLog(q, x, y + 2, w, 2, CCT.dk); for (let i = 1; i < w - 1; i++) { const n = i % 4 === 0; R(q, n ? CCT.wd[1] : CCT.cl[4], x + i, y, 1, 1); R(q, n ? CCT.wd[1] : CCT.cl[3], x + i, y + 1, 1, 1); R(q, n ? CCT.wd[0] : CCT.cl[2], x + i, y + 2, 1, 1); } };
ccDef('ZY_FERRY', 450, (g, v, f) => {
  const b = CC_BOB[f], W = CCT.wd; R(g, 'rgba(14,40,60,.28)', 3, 31, 40, 2);
  ccL(g, (q) => ccHull(q, 1, 46, 19 + b, 7, 5, W, ramp('#c49a68'))); ccWake(g, 2, 32, 42, f);
  ccL(g, (q) => { ccBox(q, 6, 15 + b, 7, 7, W); R(q, CCT.cl[3], 7, 16 + b, 5, 1); }); ccL(g, (q) => { ccBox(q, 30, 17 + b, 5, 5, CCT.dk); R(q, CCT.cl[3], 36, 19 + b, 3, 2); R(q, CCT.cl[1], 37, 20 + b, 1, 1); });   // 船艙、貨、一圈纜
  ccL(g, (q) => { ccCyl(q, 21, 1 + b, 3, 19, W); ccFurl(q, 13, 4 + b, 19); }); R(g, 'rgba(30,20,40,.3)', 24, 19 + b, 8, 1);
  for (let i = 0; i < 9; i++) { R(g, '#6a5438', 14 - i, 8 + i + b, 1, 1); R(g, '#6a5438', 31 + i, 8 + i + b, 1, 1); }
});
ccDef('ZY_SHIP', 450, (g, v, f) => {
  const b = CC_BOB[f], H = ramp(v ? '#8e4830' : '#4a628a'); R(g, 'rgba(14,40,60,.28)', 4, 37, 52, 2);
  ccL(g, (q) => { ccHull(q, 1, 62, 23 + b, 9, 6, H, ramp('#a87c50')); });
  for (let x = 8; x < 46; x += 8) { R(g, CCT.gd[3], x, 34 + b, 2, 1); } ccWake(g, 3, 39, 56, f);
  ccL(g, (q) => { ccBox(q, 4, 14 + b, 10, 13, CCT.wd); ccBox(q, 5, 15 + b, 8, 5, CCT.wd); R(q, OUT, 6, 22 + b, 3, 4); R(q, '#ffcf6a', 10, 22 + b, 2, 2); });   // 艉樓、窗裡一點光
  ccL(g, (q) => { ccBox(q, 36, 20 + b, 5, 5, CCT.dk); ccBox(q, 19, 26 + b, 5, 4, CCT.wd); }); R(g, CCT.cl[3], 47, 21 + b, 4, 1); R(g, CCT.cl[1], 46, 22 + b, 6, 2); R(g, CCT.cl[3], 47, 24 + b, 4, 1); R(g, CCT.dk[0], 48, 22 + b, 2, 2);
  for (const [mx, t] of [[17, 3], [30, 0], [44, 3]]) {
    for (let i = 0; i < 8; i++) { R(g, '#5e4a34', mx - 1 - i, t + 8 + i * 2 + b, 1, 2); R(g, '#5e4a34', mx + 3 + i, t + 8 + i * 2 + b, 1, 2); }
    ccL(g, (q) => { ccCyl(q, mx, t + b, 3, 23 - t, CCT.wd); ccFurl(q, mx - 6, t + 5 + b, 15); });
  }
});
ccDef('ZY_SEASTONE', 0, (g) => {
  const S = CCT.st2; ccSh(g, 2, 37, 28);
  ccL(g, (q) => {
    for (let y = 2; y < 38; y++) { const l = 11 - y * .24 + (h2(y / 3 | 0, 1, 201) * 2.4 | 0), r = 24 + y * .17 - (h2(y / 4 | 0, 2, 201) * 2.4 | 0) - (y < 5 ? (5 - y) * 2 : 0), a = Math.round(l), b = Math.round(r); for (let x = a; x < b; x++) { const k = (x - a) / (b - a), n = h2(x >> 1, y >> 2, 202); let t = k < .16 ? 4 : k < .5 ? 3 : k < .78 ? 2 : 1; if (n < .13) t--; else if (n > .93) t++; R(q, S[Math.max(0, Math.min(4, t))], x, y, 1, 1); } }
    for (const [x, y, n, d] of [[23, 6, 9, 1], [8, 27, 7, 1], [25, 22, 9, -1]]) for (let i = 0; i < n; i++) { R(q, S[0], x + d * (i >> 2), y + i, 1, 1); R(q, S[4], x + d * (i >> 2) + 1, y + i, 1, 1); }   // 裂縫
  });
  const ch = [['aaaaa', '..a..', 'aaaaa', 'a.a.a', '..a..'], ['.a.a.', 'aaaaa', '.a.a.', 'aaaaa', '.a..a'], ['a.aaa', '..a.a', 'a.aaa', '..a.a', 'a.aa.']];   // 直書三個刻痕，填過朱
  ch.forEach((c, i) => { PX(g, c, { a: S[4] }, 14, 9 + i * 8 + 1); PX(g, c, { a: '#a8382c' }, 13, 9 + i * 8); });
  for (const [x, y, w] of [[4, 35, 6], [6, 34, 3], [21, 36, 7], [24, 35, 4]]) { R(g, CCT.gr[1], x, y, w, 2); R(g, CCT.gr[3], x, y, w - 2, 1); } R(g, '#e8e4dc', 13, 36, 2, 1); R(g, '#e8e4dc', 18, 35, 1, 1);
}, 1);
const CC_HORSE = [{ b: ['#4a2c20', '#7a4a30', '#9c643e', '#c08a58'], mane: '#2a1a16', mane2: '#4a2c20', hoof: '#2a1a16', blaze: '#e8dcc8', bare: 1 }, { b: ['#7c7268', '#a89e92', '#d0c8ba', '#efe9de'], mane: '#6e6258', mane2: '#8a7e70', hoof: '#3a3230', blaze: '#f8f4ec', bare: 1 }];
ccDef('ZY_STABLE', 520, (g, v, f) => {
  const W = CCT.wd; ccSh(g, 1, 27, 46);
  R(g, '#8a7444', 2, 5, 44, 22); for (let i = 0; i < 60; i++) R(g, i % 3 ? '#a89054' : '#6e5a34', 3 + ((i * 13) % 41), 7 + ((i * 7) % 20), 2, 1);   // 鋪地的乾草
  ccL(g, (q) => { ccPlank(q, 2, 2, 44, 7, CCT.dk, 5, 211); ccLog(q, 0, 1, 48, 3, W); });
  CC_HORSE.forEach((C, i) => { const [c, q] = mkc(24, 21); mtSide(q, 0, 0, C); const nod = (f + i * 2) % 4 === 1 ? 1 : 0; g.drawImage(c, 0, 0, 8, 21, 4 + i * 23, 6 + nod, 8, 21); g.drawImage(c, 8, 0, 11 + i, 21, 12 + i * 23, 6, 11 + i, 21); });
  ccL(g, (q) => { for (const x of [0, 23, 45]) ccCyl(q, x, 2, 3, 27, W); });
  ccL(g, (q) => { ccBox(q, 3, 23, 19, 5, W); ccBox(q, 26, 23, 18, 5, W); }); for (const [x, w] of [[4, 17], [27, 16]]) for (let i = 0; i < w; i++) { const n = h2(i, x, 212); R(g, n < .5 ? '#7f9a4a' : '#c8b060', x + i, 22 + (n > .7 ? 0 : 1), 1, 2); }   // 槽裡的草料
}, 1);
ccDef('SS3_HUT', 0, (g, v) => {
  const S = [CCT.st2[1], '#aeb0ae', '#d2d2ca', '#e6e6de', '#f8f8f2']; ccSh(g, 1, 27, 30);
  ccL(g, (q) => { ccBrick(q, 2, 8, 28, 20, S, 4, 7, 220 + v); ccBox(q, 0, 4, 32, 4, S); R(q, S[0], 1, 8, 30, 1); for (let x = 5; x < 30; x += 9) R(q, S[1], x, 5, 1, 3); });
  ccL(g, (q) => { ccBox(q, 11, 13, 10, 3, S); ccPlank(q, 12, 16, 8, 12, ramp('#7c7f7c'), 4, 221); R(q, CCT.ir[1], 12, 19, 8, 1); }); R(g, CCT.ir[4], 18, 22, 1, 2);
  for (const x of [4, 24]) { ccL(g, (q) => { ccBox(q, x, 14, 5, 6, ramp('#7c7f7c')); R(q, '#5a5e60', x + 2, 14, 1, 6); }); R(g, S[4], x - 1, 21, 7, 1); }   // 關緊的窗板
  for (const [x, y, w] of [[2, 26, 4], [27, 27, 3], [2, 25, 2]]) R(g, CCT.gr[1], x, y, w, 1);
  if (v) { ccL(g, (q) => { ccBox(q, 22, 24, 5, 4, ramp('#8a7a6a')); }); R(g, '#3a4a50', 23, 24, 3, 1); }
}, 1);
ccDef('SS3_POOL', 420, (g, v, f) => {
  const S = [CCT.st2[1], '#aeb0ae', '#d2d2ca', '#e6e6de', '#f8f8f2'], A = ramp('#58a090');
  ccSh(g, 1, 20, 46); ccL(g, (q) => { ccBox(q, 1, 5, 46, 12, S); ccBrick(q, 1, 16, 46, 5, S, 5, 8, 231); for (let x = 8; x < 46; x += 8) { R(q, S[1], x, 5, 1, 3); } R(q, S[4], 1, 15, 46, 1); });
  R(g, OUT, 4, 7, 40, 8); R(g, A[1], 5, 8, 38, 7); R(g, A[2], 5, 10, 38, 5); R(g, A[0], 5, 8, 38, 1);
  for (let i = 0; i < 6; i++) { const x = 6 + ((i * 7 + f * 2) % 34), y = 10 + (i * 2) % 4; R(g, A[3], x, y, 4, 1); R(g, A[4], x + 1, y, 1, 1); }
  for (const [x, y, c] of [[11, 12, '#c84a3a'], [27, 13, '#d8a840'], [36, 11, '#c84a3a'], [20, 11, '#6a8a3a']]) R(g, c, x + (f > 1 ? 1 : 0), y, 2, 1);   // 漂著的藥材
  for (let i = 0; i < 4; i++) ccWisp(g, 9 + i * 10, 9, (f + i) % 4, 'rgba(240,255,252,.6)');
  ccL(g, (q) => { R(q, CCT.wd[3], 44, 9, 2, 5); R(q, CCT.wd[1], 45, 9, 1, 5); });
});
ccDef('SS3_FERRY', 450, (g, v, f) => {
  const b = CC_BOB[f], H = ramp('#8c877c'); R(g, 'rgba(14,40,60,.28)', 4, 36, 40, 2);
  ccL(g, (q) => ccHull(q, 1, 46, 26 + b, 6, 5, H, ramp('#b4ac9a'), 1)); ccWake(g, 3, 38, 42, f);
  for (const x of [15, 24, 33]) { R(g, '#f0f0ea', x, 33 + b, 2, 2); R(g, OUT, x, 34 + b, 1, 1); }   // 舷上三個一組的眼
  ccL(g, (q) => { ccBox(q, 6, 23 + b, 5, 5, CCT.dk); ccBox(q, 36, 23 + b, 5, 4, CCT.st); });
  ccL(g, (q) => { ccCyl(q, 23, 1 + b, 3, 27, H); ccLog(q, 12, 3 + b, 25, 2, CCT.dk); ccSail(q, 13, 5 + b, 23, 17, ['#a8b0b4', '#c8d0d0', '#e4e6e0', '#f2f2ec', '#ffffff'], 4); });
  for (let i = 0; i < 3; i++) { R(g, '#8a9aa0', 18 + i * 5, 11 + b, 2, 2); R(g, '#8a9aa0', 17 + i * 5, 14 + b, 4, 4); }   // 帆上的三身
});
ccDef('SS3_COLOSSUS', 0, (g) => {
  const T = ramp('#bc9a6c'); ccSh(g, 1, 80, 46);
  ccL(g, (q) => { ccBrick(q, 3, 68, 42, 11, CCT.st2, 5, 9, 241); ccBox(q, 1, 65, 46, 4, CCT.st2); ccBox(q, 0, 77, 48, 4, CCT.st2); });
  const body = (cx, top, W) => ccL(g, (q) => {   // 一副身子：垂手、束腰、長裳的褶
    for (let y = 0; y < 67 - top; y++) { const w = y < 5 ? W - 2 + y * .5 : y < 14 ? W : y < 18 ? W - 1.5 : W - 1 + (y - 18) * .12, n = Math.round(w); for (let i = -n; i < n; i++) { const k = i / n; R(q, T[k < -.7 ? 4 : k < -.1 ? 3 : k < .55 ? 2 : 1], cx + i, top + y, 1, 1); } }
    R(q, T[0], cx - W + 1, top + 15, W * 2 - 2, 1); R(q, '#a8483a', cx - W + 1, top + 16, W * 2 - 2, 2); R(q, '#cc7058', cx - W + 1, top + 16, W, 1);
    for (const d of [-3, 0, 3]) { R(q, T[1], cx + d, top + 20, 1, 67 - top - 21); R(q, T[4], cx + d + 1, top + 21, 1, 67 - top - 24); }
    for (const s of [-1, 1]) { const x = s < 0 ? cx - W : cx + W - 3; R(q, T[0], s < 0 ? x + 3 : x - 1, top + 5, 1, 14); R(q, T[s < 0 ? 4 : 2], x, top + 3, 3, 15); R(q, T[s < 0 ? 3 : 1], x + 1, top + 4, 2, 14); R(q, T[3], x, top + 18, 3, 3); }
  });
  body(10, 34, 8); body(38, 34, 8); body(24, 31, 9);
  ccL(g, (q) => { for (let y = 0; y < 8; y++) { const w = 5 + Math.round(Math.sqrt(y) * 6); for (let i = -w; i < w; i++) { const k = i / w; R(q, T[y < 2 ? 4 : k < -.4 ? 3 : k < .5 ? 2 : 1], 24 + i, 27 + y, 1, 1); } } });   // 三副肩膀合到一條頸子上
  ccL(g, (q) => {   // 頭：低著，眼睛閉著，表情很平
    ccCyl(q, 20, 22, 8, 6, T); for (let y = 0; y < 19; y++) { const w = y < 3 ? 7 + y * .5 : y < 13 ? 8.5 : 8.5 - (y - 12) * .7, n = Math.round(w); for (let i = -n; i < n; i++) { const k = i / n; R(q, T[k < -.55 ? 4 : k < .1 ? 3 : k < .65 ? 2 : 1], 24 + i, 6 + y, 1, 1); } }
    for (const x of [14, 32]) { R(q, T[x < 20 ? 3 : 1], x, 12, 2, 6); R(q, T[0], x + (x < 20 ? 1 : 0), 14, 1, 2); }
    ccBox(q, 15, 3, 18, 4, T); ccBox(q, 19, 1, 10, 3, T); R(q, '#a8483a', 16, 6, 16, 1);
  });
  for (const x of [18, 26]) { R(g, T[1], x, 11, 5, 1); R(g, T[0], x, 14, 5, 1); R(g, T[1], x + 1, 15, 3, 1); } R(g, T[4], 23, 12, 1, 6); R(g, T[1], 24, 12, 1, 6); R(g, T[0], 22, 18, 4, 1); R(g, T[0], 21, 21, 6, 1); R(g, T[4], 22, 22, 4, 1);
  for (const [x, y, n] of [[29, 7, 6], [8, 40, 9], [34, 52, 8]]) for (let i = 0; i < n; i++) R(g, T[0], x - (i >> 1) % 2, y + i, 1, 1);   // 木頭的裂
  for (const [x, y, w] of [[15, 32, 4], [2, 64, 7], [37, 64, 6], [32, 36, 4], [17, 58, 2], [20, 5, 4]]) { R(g, CCT.gr[1], x, y, w, 2); R(g, CCT.gr[3], x, y, w - 1, 1); }
}, 1);
ccDef('QG_FERRY', 450, (g, v, f) => {
  const b = CC_BOB[f], H = ramp('#7e5632'), C = ramp('#c08048'); R(g, 'rgba(14,40,44,.28)', 4, 36, 40, 2);
  ccL(g, (q) => ccHull(q, 1, 46, 26 + b, 6, 5, H, ramp('#b08a58'), 1)); for (let x = 9; x < 42; x += 6) { R(g, C[3], x, 32 + b, 2, 2); R(g, C[1], x + 1, 33 + b, 1, 1); } ccWake(g, 3, 38, 42, f, 'rgba(180,232,232,.55)');
  ccL(g, (q) => { ccBox(q, 5, 23 + b, 6, 5, CCT.dk); ccBox(q, 36, 22 + b, 6, 6, C); R(q, C[0], 38, 24 + b, 2, 2); });
  ccL(g, (q) => { ccCyl(q, 23, 1 + b, 3, 27, H); ccLog(q, 12, 3 + b, 25, 2, H); ccSail(q, 13, 5 + b, 23, 17, CCT.cl, 4); });
  ccL(g, (q) => { for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) { const d = Math.hypot(x, y), a = (Math.atan2(y, x) / Math.PI / 2 + 1 + f / 32) % 1; if (d < 4.4 ? d > 1.6 : d < 6.2 && (a * 8) % 1 < .5) R(q, C[x + y < -2 ? 4 : x + y < 3 ? 2 : 1], 24 + x, 12 + y + b, 1, 1); } }, C[0]);   // 帆上的銅齒輪，慢慢轉
});
ccDef('QG_FLYER', 200, (g, v, f) => {
  const W = CCT.wd, C = ramp('#c08048'), fl = [0, 1, 2, 1][f]; R(g, 'rgba(14,30,34,.26)', 10, 41, 44, 4);
  for (const s of [-1, 1]) ccL(g, (q) => {   // 竹骨布翼：一根根肋、後緣一片片羽
    for (let i = 0; i < 27; i++) { const X = s < 0 ? 26 - i : 37 + i, y0 = 17 - Math.round(i * .3) - Math.round(fl * i / 13), n = 15 - Math.round(i * .36), e = [0, 1, 2, 1][i % 4], t = s < 0 ? (i % 4 === 3 ? 2 : 3) : (i % 4 === 0 ? 1 : 2); R(q, CCT.cl[t], X, y0, 1, n + e); R(q, CCT.cl[Math.max(0, t - 1)], X, y0 + n + e - 3, 1, 3); if (i % 4 === 3) R(q, W[1], X, y0, 1, n + e - 1); R(q, W[4], X, y0, 1, 1); R(q, W[2], X, y0 + 1, 1, 1); }
  });
  ccL(g, (q) => { for (let i = -4; i < 4; i++) { const n = 9 - Math.abs(i + .5) * 1.2 | 0; R(q, CCT.cl[i < 0 ? 3 : 1], 32 + i, 33, 1, n); if (i % 2 === 0) R(q, W[1], 32 + i, 33, 1, n - 1); } });   // 尾羽
  ccL(g, (q) => { for (let y = 0; y < 26; y++) { const w = y < 3 ? 3 + y : y < 18 ? 6 : 6 - (y - 17) * .4, n = Math.round(w); for (let i = -n; i < n; i++) R(q, W[ccTone((i + n + .5) / (n * 2))], 32 + i, 11 + y, 1, 1); } for (const y of [16, 29]) { R(q, C[1], 26, y, 12, 1); R(q, C[4], 27, y, 3, 1); } });
  ccL(g, (q) => { ccBox(q, 28, 18, 8, 9, CCT.dk); }); R(g, '#1e1622', 29, 20, 6, 6); R(g, '#a8483a', 30, 23, 4, 3); R(g, '#cc7058', 30, 23, 3, 1);   // 坐斗與坐墊
  ccL(g, (q) => { for (let y = 0; y < 10; y++) for (let x = 0; x < 11; x++) { const d = Math.hypot(x - 5, y - 4.6); if (d < 4.8) R(q, W[x + y < 6 ? 4 : x + y < 11 ? 3 : 1], 27 + x, 2 + y, 1, 1); } R(q, C[4], 31, 9, 2, 4); R(q, C[2], 32, 9, 1, 5); for (const x of [29, 33]) R(q, C[2], x, 5, 2, 3); });
  for (const x of [29, 33]) { R(g, '#ffd86a', x, 5, 2, 2); R(g, OUT, x + (x < 32 ? 1 : 0), 6, 1, 1); } R(g, W[1], 30, 2, 1, 2); R(g, W[1], 33, 2, 1, 2);
  R(g, OUT, 31, 41, 3, 4); R(g, C[3], 31, 42, 2, 2); for (const s of [-1, 1]) { const n = [6, 4, 1, 4][f]; R(g, '#c8d0d8', s < 0 ? 31 - n : 34, 42 + (s < 0 ? 0 : 1), n, 1); R(g, '#f0f4f6', s < 0 ? 31 - n : 33 + n, 42 + (s < 0 ? 0 : 1), 1, 1); }
});
ccDef('HS2_FERRY', 450, (g, v, f) => {
  const b = v ? 0 : CC_BOB[f], H = ramp(v ? '#5a4636' : '#6e5038'); R(g, 'rgba(10,20,24,.32)', 4, 24, 40, 2);
  ccL(g, (q) => ccHull(q, 1, 46, 14 + b, 6, 5, H, ramp(v ? '#7a6650' : '#937450'), 1)); ccWake(g, 3, 26, 42, f, 'rgba(120,170,170,.5)');
  ccL(g, (q) => {   // 蓆篷：一道拱，編紋一格一格
    const M = ramp('#94824e'); for (let i = 0; i < 17; i++) { const u = (i - 8) / 8.4, t = 3 + Math.round((1 - Math.sqrt(1 - u * u)) * 6); for (let y = t; y < 18; y++) R(q, M[y === t ? 4 : (i + y) % 4 === 0 ? 1 : (i - y + 40) % 4 === 0 ? 1 : i < 5 ? 3 : i < 12 ? 2 : 1], 15 + i, y + b, 1, 1); } for (const x of [15, 23, 31]) R(q, M[0], x, 8 + b, 1, 10);
  });
  ccL(g, (q) => { R(q, CCT.cl[2], 6, 12 + b, 4, 3); R(q, CCT.cl[4], 6, 12 + b, 3, 1); ccBox(q, 35, 12 + b, 5, 4, CCT.dk); });
  if (v) { R(g, CCT.cl[3], 9, 9, 1, 10); R(g, CCT.cl[3], 37, 9, 1, 10); R(g, CCT.cl[1], 9, 14, 29, 1); }   // 捆著的
  else for (let i = 0; i < 14; i++) { const x = 46 - i, y = 4 + Math.round(i * .6) + b; R(g, OUT, x, y - 1, 1, 3); R(g, CCT.wd[4], x, y, 1, 1); }
});
ccDef('FDM_BOAT', 450, (g, v, f) => {
  const b = CC_BOB[f], H = ramp('#34323c'); R(g, 'rgba(10,20,24,.36)', 3, 22, 42, 2);
  ccL(g, (q) => { ccHull(q, 1, 46, 14 + b, 5, 5, H, ramp('#4c4038'), 1); }); for (let x = 8; x < 40; x++) R(g, x % 7 ? '#3f9ea8' : '#8ae4e8', x, 20 + b, 1, 1); ccWake(g, 3, 24, 42, f, 'rgba(110,190,196,.45)');
  ccL(g, (q) => { const T = ['#0c0d14', '#171a24', '#242a38', '#36405a', '#566a86']; for (let i = 0; i < 24; i++) { const u = (i - 11.5) / 12.4, t = 3 + Math.round((1 - Math.sqrt(1 - u * u)) * 6); for (let y = t; y < 17; y++) R(q, T[y === t ? 4 : y === t + 1 ? 3 : i % 6 === 0 ? 0 : i < 7 ? 2 : 1], 11 + i, y + b, 1, 1); } R(q, '#0a0a10', 11, 11 + b, 2, 5); });
  R(g, OUT, 40, 5 + b, 1, 9); ccL(g, (q) => { R(q, CCT.ir[2], 39, 3 + b, 4, 1); R(q, v ? '#6ad8e0' : '#2c3e4a', 39, 4 + b, 4, 4); R(q, v ? '#d8ffff' : '#4a6474', 40, 4 + b + (v && f & 1), 2, 2); R(q, CCT.ir[1], 39, 8 + b, 4, 1); });
});
ccDef('HS2_GATE', 0, (g) => {
  const D = ramp('#4a3230'), S = CCT.bk;
  R(g, OUT, 0, 0, 32, 36); ccBrick(g, 1, 9, 30, 27, S, 5, 8, 251); ccBox(g, 1, 1, 30, 7, S); R(g, S[0], 1, 8, 30, 1); ccL(g, (q) => { ccBox(q, 7, 2, 18, 5, CCT.dk); R(q, CCT.dk[1], 8, 3, 16, 3); }); for (const x of [8, 23]) R(g, CCT.ir[4], x, 4, 1, 1); R(g, CCT.dk[3], 12, 4, 7, 1);   // 匾摘掉了，只剩釘孔和一塊淺印
  R(g, OUT, 3, 10, 26, 26); for (const x of [4, 17]) { ccPlank(g, x, 11, 11, 24, D, 4, 252 + x); for (const y of [15, 21, 27, 32]) for (let i = 1; i < 11; i += 3) { R(g, D[0], x + i, y, 2, 2); R(g, CCT.gd[2], x + i, y, 1, 1); } }
  R(g, OUT, 15, 11, 2, 25); for (const x of [11, 18]) { R(g, OUT, x - 1, 22, 5, 6); R(g, CCT.gd[2], x, 23, 3, 2); R(g, CCT.gd[4], x, 23, 1, 1); R(g, CCT.gd[3], x, 25, 1, 2); R(g, CCT.gd[1], x + 2, 25, 1, 2); R(g, CCT.gd[2], x + 1, 26, 1, 1); }
  R(g, S[3], 1, 34, 30, 1); R(g, S[1], 1, 35, 30, 1); R(g, '#c86a2e', 15, 33, 2, 1);   // 門縫底下漏一點光
});

/* ---------- 鎮南、炎州、青丘、甘淵、崑崙 ---------- */
ccDef('ZN2_GTOWER', 420, (g, v, f) => {
  ccSh(g, 0, 43, 16);
  ccL(g, (q) => { ccPlank(q, 2, 10, 12, 29, CCT.rd, 4, 261); for (const x of [0, 13]) ccCyl(q, x, 8, 3, 32, CCT.bk); ccBox(q, 0, 39, 16, 4, CCT.st); for (const y of [23, 36]) { R(q, CCT.gd[3], 0, y, 16, 1); R(q, CCT.gd[1], 0, y + 1, 16, 1); } });
  ccL(g, (q) => { ccBox(q, 0, 4, 16, 4, CCT.bk); for (let x = 1; x < 16; x += 3) R(q, CCT.gd[3], x, 6, 1, 1); R(q, CCT.gd[4], 7, 1, 2, 3); R(q, CCT.gd[2], 6, 3, 4, 1); });
});
ccDef('ZN2_CAVE', 0, (g) => {
  const T = ramp('#8e4630'); ccSh(g, 2, 24, 28);
  ccL(g, (q) => { for (let y = 1; y < 27; y++) for (let x = 0; x < 32; x++) { const a = Math.atan2(y - 26, x - 15.5), r = Math.hypot((x - 15.5) / 15.4, (y - 27) / 25.5), n = h2(a * 5 | 0, 1, 271) * .13; if (r > 1 - n) continue; const p = h2((x + (y >> 2)) >> 2, y / 4 | 0, 272); let t = x - 16 + (y - 14) * .9; t = t < -12 ? 4 : t < -3 ? 3 : t < 9 ? 2 : 1; if (p < .22) t--; if (y % 6 === 5 && p < .7) t = Math.max(0, t - 1); R(q, T[Math.max(0, t)], x, y, 1, 1); } });
  ccL(g, (q) => ccMask(q, (m) => { R(m, '#120c14', 6, 8, 20, 18); R(m, '#2a1820', 7, 18, 18, 8); R(m, '#40242a', 9, 23, 14, 3); }, (x, y) => { const k = Math.abs(x + .5 - 16), r = 8.6 - h2(x, 3, 273) * 1.4; return k < r && y > 25 - Math.sqrt(Math.max(0, 1 - Math.pow(k / r, 2))) * 16 && y < 26; }));
  for (const [x, h] of [[11, 3], [14, 5], [18, 4], [20, 2]]) { R(g, T[2], x, 9 + Math.abs(x - 16) / 2 | 0, 2, h - 1); R(g, T[3], x, 9 + Math.abs(x - 16) / 2 | 0, 1, h); }
  for (const [x, y] of [[5, 24], [24, 25], [27, 24]]) { R(g, OUT, x - 1, y - 1, 5, 4); R(g, T[2], x, y, 3, 2); R(g, T[4], x, y, 2, 1); } for (const [x, y, n] of [[8, 4, 5], [23, 5, 7], [26, 8, 4]]) for (let i = 0; i < n; i++) R(g, CCT.gr[i % 2 ? 3 : 2], x + (i >> 1) % 2, y + i, 1, 1);
}, 1);
ccDef('ZN2_TABLE', 0, (g) => {
  const W = CCT.rd; ccSh(g, 1, 17, 30);
  ccL(g, (q) => { for (const x of [2, 27]) { ccCyl(q, x, 12, 3, 6, W); R(q, W[1], x - 1, 17, 5, 1); } R(q, W[1], 4, 13, 24, 2); for (let x = 6; x < 27; x += 4) R(q, CCT.gd[2], x, 13, 2, 1); ccBox(q, 0, 4, 32, 8, W); R(q, W[3], 1, 5, 30, 1); R(q, CCT.gd[2], 0, 11, 32, 1); R(q, CCT.gd[4], 0, 11, 8, 1); });
  ccL(g, (q) => { R(q, '#e4d4a8', 5, 5, 14, 5); R(q, '#f6ecc8', 5, 5, 13, 1); R(q, '#c0a878', 18, 5, 1, 5); R(q, '#c0a878', 5, 9, 14, 1); }, W[0]); for (const [x, y, w, c] of [[7, 7, 3, '#5a7a4a'], [11, 6, 2, '#a86a3a'], [13, 8, 4, '#4a7a9a'], [15, 6, 2, '#5a7a4a'], [9, 8, 1, '#b8382a']]) R(g, c, x, y, w, 1);
  ccL(g, (q) => { ccBox(q, 21, 5, 4, 4, CCT.gd); R(q, CCT.gd[4], 22, 3, 2, 2); }); ccL(g, (q) => { ccBox(q, 26, 5, 4, 5, CCT.dk); for (const [x, c] of [[26, '#d8483a'], [28, '#e0b040']]) { R(q, CCT.wd[3], x, 0, 1, 5); R(q, c, x + 1, 0, 2, 3); } });
});
ccDef('YZU_SHED', 0, (g) => {
  const W = CCT.dk, A = ramp('#857b6e'); ccSh(g, 1, 27, 30); R(g, 'rgba(20,10,10,.3)', 4, 13, 24, 5);
  ccL(g, (q) => { for (const x of [6, 23]) ccCyl(q, x, 10, 2, 13, W); });
  ccL(g, (q) => { ccBox(q, 7, 20, 18, 3, CCT.wd); for (const x of [8, 22]) R(q, W[1], x, 23, 2, 4); });   // 躲灰時坐的長凳
  ccL(g, (q) => { for (const x of [1, 28]) ccCyl(q, x, 9, 3, 19, W); for (const [x, d] of [[4, 1], [27, -1]]) for (let i = 0; i < 4; i++) R(q, W[2], x + d * i, 14 - i, 1, 2); });
  ccL(g, (q) => {   // 斜的木板遮棚，積著一層火山灰
    for (let y = 3; y < 11; y++) for (let x = 0; x < 32; x++) R(q, W[x % 5 === 4 ? 0 : x % 5 === 0 ? 3 : 2], x, y, 1, 1); R(q, W[0], 0, 11, 32, 1);
    for (let x = 0; x < 32; x++) { const n = h2(x >> 1, 1, 281) * 4 | 0; R(q, A[3], x, 2, 1, 2 + n); R(q, A[4], x, 2 - (h2(x >> 2, 2, 281) > .5 ? 1 : 0), 1, 2); R(q, A[1], x, 4 + n, 1, 1); }
  });
  for (const [x, y] of [[3, 27], [12, 28], [20, 27], [27, 28]]) R(g, A[2], x, y, 3, 1);
});
ccDef('YZU_ALTAR', 260, (g, v, f) => {
  const K = ramp('#504648'); ccSh(g, 1, 30, 30);
  ccL(g, (q) => { ccBrick(q, 3, 21, 26, 7, K, 4, 7, 291); ccBox(q, 1, 27, 30, 4, K); ccBox(q, 2, 18, 28, 4, K); });
  for (let x = 5; x < 28; x += 4) { const on = (f + (x >> 2)) % 4; R(g, OUT, x, 23, 2, 4); R(g, CCF[on === 0 ? 2 : on === 2 ? 0 : 1], x, 24, 1, 2); }   // 石縫裡的火紋
  for (const x of [2, 25]) { ccL(g, (q) => { ccCyl(q, x, 13, 5, 6, K); }); R(g, CCF[1], x + 1, 13, 3, 1); ccFire(g, x + 2.5, 13, 4, 6, (f + x) % 4); }
  ccL(g, (q) => { const C = ramp('#a8683a'); for (let y = 0; y < 5; y++) { const w = 8 - y * .7 | 0; for (let i = -w; i < w; i++) R(q, C[y === 0 ? 4 : ccTone((i + w + .5) / (w * 2))], 16 + i, 14 + y, 1, 1); } });
  ccFire(g, 12, 15, 6, 8, (f + 2) % 4); ccFire(g, 20, 15, 6, 8, (f + 3) % 4); ccFire(g, 16, 15, 10, 14, f); R(g, 'rgba(255,150,60,.3)', 6, 18, 20, 2);
});
ccDef('YZU_GATE', 280, (g, v, f) => {
  const K = ramp('#504648');
  for (const x of [4, 52]) { ccSh(g, x - 2, 45, 12); ccL(g, (q) => { ccCyl(q, x, 9, 8, 32, K); for (const y of [16, 26, 36]) { R(q, K[0], x, y, 8, 1); R(q, K[4], x + 1, y + 1, 3, 1); } ccBox(q, x - 1, 40, 10, 3, K); ccBox(q, x - 2, 43, 12, 3, K); });
    for (let i = 0; i < 6; i++) { const y = 11 + i * 5, on = (f + i) % 4; R(g, OUT, x + 2, y, 4, 4); R(g, CCF[on === 0 ? 1 : 0], x + 3, y + 1, 2, 2); if (on === 0) R(g, CCF[2], x + 3, y + 1, 1, 1); } }   // 柱上的火紋一節一節亮上去
  ccL(g, (q) => { ccBox(q, 1, 3, 62, 6, K); R(q, K[0], 1, 7, 62, 1); for (let x = 4; x < 62; x += 5) if (x < 20 || x > 42) { R(q, CCF[0], x, 5, 3, 1); R(q, CCF[1], x + 1, 4, 1, 1); } for (let x = 1; x < 63; x++) if (h2(x, 1, 295) > .3) R(q, '#a89e90', x, 2, 1, 1); });
});
ccDef('QK_PASSGATE', 420, (g, v, f) => {
  const W = ramp('#84543a');
  for (const x of [3, 55]) { ccSh(g, x - 2, 41, 10); ccL(g, (q) => { ccCyl(q, x, 5, 6, 33, W); for (const y of [12, 30]) { R(q, CCT.cl[3], x, y, 6, 1); R(q, CCT.cl[1], x, y + 1, 6, 1); } ccBox(q, x - 1, 36, 8, 3, CCT.st); ccBox(q, x - 2, 39, 10, 3, CCT.st); }); }
  ccL(g, (q) => { ccLog(q, 0, 3, 64, 5, W); for (const x of [0, 62]) R(q, CCT.gd[3], x, 3, 2, 5); for (const [x, d] of [[9, 1], [54, -1]]) for (let i = 0; i < 6; i++) R(q, W[2], x + d * i, 8, 1, 6 - i); });
  ccL(g, (q) => { ccBox(q, 23, 0, 18, 11, CCT.gd); R(q, CCT.bk[1], 24, 1, 16, 9); });
  PX(g, ['a.........a', 'aa.......aa', 'aba.....aba', 'abbaaaaabba', 'aawaaaawaa.', '.aaaaaaaaa.', '..aaawaaa..', '....aaa....'], { a: '#e08a3a', b: '#f6d0a0', w: '#fff4d8' }, 26, 2);   // 匾上一張狐臉
  for (const x of [15, 46]) { const s = [0, 1, 0, -1][(f + (x > 30 ? 2 : 0)) % 4]; R(g, OUT, x + 1, 8, 1, 3); ccL(g, (q) => { R(q, '#c23a2c', x, 11, 3, 5); R(q, '#e8705a', x, 11, 1, 4); }); R(g, '#c23a2c', x + s, 17, 1, 4); R(g, '#e8705a', x + 2 + s, 17, 1, 3); }   // 樑下的紅布鈴
}, 1);
ccDef('GY2_BIGBOW', 0, (g) => {
  const W = CCT.wd, A = CCT.gd; ccSh(g, 2, 31, 44);
  ccL(g, (q) => { ccBox(q, 1, 28, 46, 4, W); for (const x of [6, 37]) { ccBox(q, x, 21, 5, 8, W); R(q, W[0], x + 1, 20, 3, 2); } ccPlank(q, 12, 24, 24, 5, CCT.dk, 5, 301); R(q, A[3], 18, 25, 12, 3); R(q, A[1], 19, 26, 10, 1); });
  ccL(g, (q) => {   // 反曲的大弓：兩梢上翹、弓把纏紅
    for (let i = -22; i <= 21; i++) { const u = Math.abs(i + .5) / 22, y = Math.round(3 + Math.pow(u, 1.7) * 17 - (u > .86 ? (u - .86) * 34 : 0)), t = i < -8 ? 4 : i < 8 ? 3 : 2, k = u > .9 ? 2 : 3; R(q, A[t], 24 + i, y, 1, 1); R(q, A[t - 1], 24 + i, y + 1, 1, k - 1); R(q, A[0], 24 + i, y + k, 1, 1); if (Math.round(u * 22) % 6 === 4) R(q, CCT.dk[1], 24 + i, y, 1, k); }
    R(q, '#c23a2c', 20, 3, 8, 4); R(q, '#e8705a', 20, 3, 7, 1); for (let x = 21; x < 28; x += 2) R(q, '#8a2620', x, 4, 1, 3);
  });
  R(g, '#f0ead8', 3, 18, 42, 1); R(g, '#a89e88', 3, 19, 42, 1); R(g, '#c23a2c', 23, 18, 2, 2);
});
ccDef('KL_TOWER', 520, (g, v, f) => {
  const W = CCT.wd; ccSh(g, 1, 43, 22);
  ccL(g, (q) => { for (const x of [7, 15]) ccCyl(q, x, 16, 2, 24, CCT.dk); for (let i = 0; i < 14; i++) for (const y0 of [17, 30]) { if (y0 + i > 42) continue; R(q, CCT.dk[3], 5 + i, y0 + i, 1, 2); R(q, CCT.dk[1], 18 - i, y0 + i, 1, 2); } });
  ccL(g, (q) => { for (const x of [2, 19]) ccCyl(q, x, 14, 3, 30, W); ccLog(q, 1, 29, 22, 2, W); });
  ccL(g, (q) => { ccPlank(q, 1, 11, 22, 4, W, 4, 311); ccLog(q, 0, 14, 24, 2, CCT.dk); for (const x of [1, 21]) ccCyl(q, x, 2, 2, 9, W); ccLog(q, 0, 1, 24, 2, W); R(q, W[3], 3, 8, 5, 1); R(q, W[3], 16, 8, 5, 1); });
  R(g, CCT.cl[3], 9, 3, 1, 2); R(g, CCT.cl[3], 14, 3, 1, 2); const s = [0, 0, 1, 0][f];
  ccL(g, (q) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const d = Math.hypot(x - 3.5, y - 3.5); if (d < 4.1) R(q, CCT.gd[d < 1.4 ? 4 : d > 3 ? (x + y < 6 ? 3 : 1) : x + y < 7 ? 3 : 2], 8 + x + s, 4 + y, 1, 1); } });   // 掛著的銅鑼，風裡微微晃
});
ccDef('KL_GATE', 420, (g, v, f) => {
  const S = CCT.st2; R(g, 'rgba(20,10,10,.3)', 1, 43, 14, 3);
  ccL(g, (q) => { ccCyl(q, 3, 8, 10, 31, S); for (const y of [16, 27]) { R(q, S[0], 3, y, 10, 1); R(q, S[4], 4, y + 1, 5, 1); } for (const [x, y] of [[4, 12], [10, 22], [5, 33], [9, 36]]) R(q, S[1], x, y, 2, 1); ccBox(q, 2, 38, 12, 6, S); ccBox(q, 1, 4, 14, 4, S); ccBox(q, 2, 1, 12, 3, S); R(q, S[1], 5, 5, 6, 1); });
  if (!v) { PX(g, ['..r..', 'rrrrr', '..r..', 'r.r.r', 'rrrrr'], { r: '#8a3228' }, 5, 18); R(g, '#8a3228', 5, 24, 5, 1); }
  for (let y = 30; y < 44; y++) for (let x = 2; x < 14; x++) if (h2(x, y, 321) < (y - 28) / 22) R(g, 'rgba(150,40,34,.45)', x, y, 1, 1);   // 腳下被霧染紅
  const ry = v ? 22 : 26, sx = v ? 1 : 13; for (let i = 0; i < 12; i++) R(g, i % 2 ? '#c8ac78' : '#8a7048', 2 + i, ry + Math.round(Math.sin(i / 11 * Math.PI) * 2), 1, 1);
  const w = [0, 1, 0, -1][f]; ccL(g, (q) => { R(q, '#c23a2c', sx, ry + 1, 2, 4); R(q, '#e8705a', sx, ry + 1, 1, 4); R(q, '#c23a2c', Math.max(0, Math.min(14, sx + w)), ry + 5, 2, 3); });
});

/* ---------- 後補的幾件 ---------- */
// 封死的關門：一整座畫在 48 寬上，照 v 切成三段（三格各放一段）
ccDef('XB_GATE', 0, (g, v) => {
  const S = CCT.bk, [c, q] = mkc(48, 40);
  ccBrick(q, 0, 10, 48, 30, S, 5, 9, 331); ccBox(q, 0, 7, 48, 4, S); for (let x = 1; x < 48; x += 8) { R(q, OUT, x - 1, 0, 7, 7); ccBox(q, x, 1, 5, 6, S); }
  R(q, S[0], 0, 11, 48, 1); ccArch(q, 6, 13, 36, 30, OUT); ccArch(q, 7, 14, 34, 30, S[3]); ccArch(q, 9, 16, 30, 30, OUT);
  ccMask(q, (m) => { ccPlank(m, 10, 16, 28, 24, CCT.dk, 5, 332); R(m, OUT, 23, 16, 2, 24); for (const y of [22, 29, 36]) { R(m, OUT, 10, y - 1, 28, 1); ccBand(m, 10, y, 28, CCT.ir); for (let x = 12; x < 38; x += 5) R(m, CCT.ir[4], x, y, 1, 1); } }, (x, y) => { const d = x + .5 - 24, r = 14; return Math.abs(d) < r && y >= 17 + 14 - Math.sqrt(r * r - d * d); });
  ccL(q, (m) => { for (let i = 0; i < 30; i++) { const y = 25 + Math.round(i * .3); R(m, CCT.wd[4], 9 + i, y, 1, 1); R(m, CCT.wd[2], 9 + i, y + 1, 1, 2); R(m, CCT.wd[1], 9 + i, y + 3, 1, 1); } });   // 斜釘的一塊大木板
  for (const [x, y] of [[11, 27], [36, 35], [24, 31]]) R(q, CCT.ir[4], x, y, 1, 1);
  R(q, 'rgba(20,16,30,.3)', 0, 39, 48, 1); g.drawImage(c, -16 * v, 0);
}, 1);
ccDef('ZX_ARCHV', 0, (g) => {
  for (const y of [28, 92]) { ccSh(g, 2, y + 5, 12); ccL(g, (q) => { ccCyl(q, 5, y - 20, 6, 22, CCT.rd); ccBox(q, 3, y, 10, 3, CCT.st); ccBox(q, 2, y + 3, 12, 3, CCT.st); }); }
  ccL(g, (q) => { ccCyl(q, 2, 1, 12, 86, CCT.bl); for (let y = 6; y < 86; y += 8) { R(q, CCT.gd[3], 6, y, 4, 2); R(q, CCT.rd[3], 7, y + 4, 2, 1); } ccCyl(q, 5, 3, 6, 82, CCT.rd); R(q, CCT.tl[2], 9, 3, 1, 82); for (let y = 8; y < 84; y += 7) R(q, CCT.gd[3], 6, y, 2, 3); R(q, CCT.gd[3], 2, 1, 12, 1); R(q, CCT.gd[1], 2, 86, 12, 1); });
  ccL(g, (q) => { ccBox(q, 3, 36, 10, 21, CCT.gd); R(q, '#1c1c24', 4, 37, 8, 19); }); for (const y of [40, 49]) { R(g, CCT.gd[3], 5, y, 6, 1); R(g, CCT.gd[4], 7, y, 1, 5); R(g, CCT.gd[3], 5, y + 4, 6, 1); }
});
function ccBigShip(g, W, cy, f, H, D, sail, masts, gun) {
  const b = CC_BOB[f]; R(g, 'rgba(14,40,60,.28)', 6, cy + 13, W - 14, 2);
  ccL(g, (q) => { ccHull(q, 1, W - 2, cy + b, 6, 8, H, D, 1); });
  ccL(g, (q) => { ccBox(q, 7, cy - 6 + b, 12, 9, H); R(q, OUT, 10, cy - 3 + b, 3, 4); R(q, '#ffcf6a', 14, cy - 3 + b, 3, 2); });
  if (gun) for (let x = 16; x < W - 14; x += 8) R(g, gun, x, cy + 9 + b, 3, 1);
  ccWake(g, 5, cy + 15, W - 12, f);
  for (const [mx, t, w, h] of masts) ccL(g, (q) => { ccCyl(q, mx, t + b, 2, cy + 2 - t, CCT.wd); ccLog(q, mx - (w >> 1), t + 3 + b, w + 2, 2, CCT.dk); ccSail(q, mx - (w >> 1) + 1, t + 5 + b, w, h, sail, 5); });
}
ccDef('NSB_BIGSHIP', 450, (g, v, f) => {
  ccBigShip(g, 80, 30, f, ramp('#7e5836'), ramp('#a87c50'), CCT.cl, [[22, 5, 15, 17], [59, 6, 15, 15], [40, 1, 19, 21]], CCT.gd[3]);
  const b = CC_BOB[f], w = [0, 1, 0, -1][f]; for (let i = 0; i < 6; i++) R(g, ramp(v ? '#e8c040' : '#c8402e')[i % 3 + 1], 42 + i, 1 + b + (i > 2 ? w : 0) + (w < 0 ? 1 : 0), 1, 2);
});
ccDef('NSB_PSHIP', 450, (g, v, f) => {
  ccBigShip(g, 64, 26, f, ramp('#3a3238'), ramp('#5a4a42'), ['#14131c', '#201e2a', '#2e2c3a', '#3e3c4c', '#565468'], [[43, 4, 15, 15], [22, 1, 17, 18]], '#b8342a');
  const b = CC_BOB[f]; PX(g, ['.www.', 'wkwkw', 'wwwww', '.wkw.', 'w...w', '.www.', 'w...w'], { w: '#dcd6c4', k: '#14131c' }, 21, 9 + b); R(g, '#b8342a', 37, 12 + b, 13, 1); R(g, '#b8342a', 37, 17 + b, 12, 1);
});
/* 各區補到兩件：瘴澤、單狐、苗裙、南荒、甘淵、腐骨沼 */
const ccPosts = (q, a, b, y, h, T) => { for (const x of [a, b]) ccCyl(q, x, y, 2, h, T); };
ccDef('ZZ_STALL', 0, (g) => {   // 藥罐、綁紅繩的艾草、立著的木招
  ccSh(g, 1, 21, 30);
  ccL(g, (q) => { ccCyl(q, 3, 13, 3, 9, CCT.dk); ccCyl(q, 26, 13, 3, 9, CCT.dk); R(q, CCT.dk[1], 5, 18, 22, 1); ccPlank(q, 2, 12, 28, 4, CCT.wd, 7, 401); R(q, CCT.wd[4], 1, 11, 30, 1); R(q, CCT.wd[3], 1, 12, 30, 1); });
  for (const [x, c, h] of [[3, '#7a8ca0', 6], [9, '#a89a7a', 5], [15, '#5f8a80', 7]]) ccL(g, (q) => { const T = ramp(c); ccCyl(q, x, 11 - h, 5, h, T); R(q, T[1], x, 10, 5, 1); R(q, CCT.cl[3], x + 1, 9 - h, 3, 2); R(q, CCT.rd[2], x, 11 - h, 5, 1); });
  ccL(g, (q) => { for (const [x, d] of [[21, 0], [25, 1]]) { for (let i = 0; i < 4; i++) R(q, CCT.gr[1 + (i * 3 + d) % 4], x + i, 2 + ((i + d) % 3), 1, 8 - ((i + d) % 2)); R(q, CCT.rd[3], x, 7, 3, 1); R(q, CCT.rd[1], x + 3, 7, 1, 1); } });
  ccL(g, (q) => { ccBox(q, 28, 1, 3, 9, CCT.cl); }); for (const y of [2, 5, 7]) R(g, '#3a2418', 29, y, 1, y === 5 ? 1 : 2);
}, 1);
// 單狐冰牆上的烽台：牆面由 art_danhu.js 先畫，這裡只畫台與火
ccDef('DH_BEACON', 300, (g, v, f) => {
  ccL(g, (q) => { ccBrick(q, 2, 13, 12, 15, CCT.sl, 4, 6, 402); ccBox(q, 1, 9, 14, 4, CCT.sl); for (const x of [1, 6, 11]) R(q, CCT.ws[4], x, 9, 3, 1); });
  for (const [x, h] of [[2, 3], [5, 2], [9, 4], [13, 2]]) { R(g, CCT.ic[3], x, 13, 1, h); R(g, CCT.ic[4], x, 13, 1, 1); }
  ccL(g, (q) => { ccBox(q, 4, 7, 8, 3, CCT.ir); }); ccFire(g, 8, 8, 8, 8, f); R(g, f & 1 ? 'rgba(255,170,80,.4)' : 'rgba(255,170,80,.25)', 2, 9, 12, 2);
});
ccDef('DH_STALL', 0, (g) => {   // 藍篷貨攤：毛皮、鹽磚、皮壺、紅布
  R(g, 'rgba(60,80,110,.24)', 1, 23, 30, 3);
  ccL(g, (q) => { ccPosts(q, 1, 29, 7, 17, CCT.dk); ccPlank(q, 3, 16, 26, 7, CCT.wd, 5, 403); R(q, CCT.wd[4], 2, 14, 28, 1); R(q, CCT.wd[3], 2, 15, 28, 1); R(q, CCT.wd[0], 3, 16, 26, 1); });
  R(g, 'rgba(24,26,48,.35)', 4, 9, 24, 2);
  ccL(g, (q) => { ccBox(q, 4, 11, 6, 3, ramp('#8a6a4a')); R(q, CCT.cl[3], 4, 11, 6, 1); R(q, CCT.cl[1], 5, 12, 1, 1); R(q, CCT.cl[1], 8, 12, 1, 1); });
  ccL(g, (q) => { ccBox(q, 12, 12, 3, 2, CCT.ws); ccBox(q, 14, 10, 3, 4, CCT.ws); }); ccL(g, (q) => { ccCyl(q, 19, 11, 3, 3, CCT.gd); R(q, CCT.dk[2], 20, 9, 1, 2); }); ccL(g, (q) => { ccBox(q, 24, 12, 4, 2, CCT.rd); R(q, CCT.rd[4], 24, 11, 3, 1); });
  ccL(g, (q) => ccAwn(q, 0, 1, 32, '#34558c', '#c8d4e2', 4)); for (let x = 1; x < 31; x++) if (h2(x, 4, 404) < .75) R(g, '#f6fafc', x, 1, 1, h2(x, 5, 404) < .4 ? 2 : 1);
});
const CC_BAM = ramp('#8aa256'), CC_STRAW = ramp('#b89c60');
ccDef('DS_TEASHED', 420, (g, v, f) => {
  ccSh(g, 1, 27, 30);
  ccL(g, (q) => { ccPosts(q, 1, 29, 8, 20, CC_BAM); for (const y of [12, 18, 24]) { R(q, CC_BAM[0], 1, y, 2, 1); R(q, CC_BAM[0], 29, y + 1, 2, 1); } });
  ccL(g, (q) => { ccCyl(q, 7, 21, 2, 7, CCT.dk); ccCyl(q, 22, 21, 2, 7, CCT.dk); ccPlank(q, 6, 19, 19, 3, CCT.wd, 6, 405); R(q, CCT.wd[4], 5, 18, 21, 1); });
  ccL(g, (q) => { ccCyl(q, 9, 12, 7, 6, CCT.ir); R(q, CCT.ir[4], 10, 11, 5, 1); R(q, CCT.ir[1], 12, 10, 1, 1); R(q, CCT.ir[2], 16, 13, 2, 1); R(q, CCT.ir[3], 17, 12, 1, 1); });   // 鐵壺
  ccL(g, (q) => { for (const x of [20, 23]) { R(q, CCT.ws[4], x, 16, 2, 1); R(q, CCT.ws[2], x, 17, 2, 1); } });
  ccWisp(g, 18, 11, f);
  ccL(g, (q) => { const w = [0, 1, 0, -1][f]; for (let j = 0; j < 7; j++) R(q, CCT.rd[j < 2 ? 3 : 2], 25 + (j > 3 ? w : 0), 9 + j, 3, 1); }); R(g, CCT.cl[4], 26, 11, 1, 3);
  ccL(g, (q) => { for (let x = 0; x < 32; x++) { const n = h2(x, 1, 406); R(q, CC_STRAW[n < .3 ? 1 : n < .75 ? 2 : 3], x, 2, 1, 5 + (h2(x, 2, 406) * 3 | 0)); R(q, CC_STRAW[3 + (n > .5 ? 1 : 0)], x, 2, 1, 2); } R(q, CC_BAM[3], 0, 4, 32, 1); R(q, CC_BAM[1], 0, 5, 32, 1); });
}, 1);
ccDef('DS_TOLL', 0, (g) => {   // 稅卡：石礅夾木樁，紅白橫木，掛一只錢箱
  ccSh(g, 0, 21, 8); ccSh(g, 24, 21, 8);
  ccL(g, (q) => { for (const x of [2, 26]) { ccCyl(q, x, 7, 4, 13, CCT.dk); R(q, CCT.dk[4], x, 6, 3, 1); ccBand(q, x, 10, 4, CCT.ir); ccBox(q, x - 1, 18, 6, 4, CCT.st); } });
  ccL(g, (q) => { for (let i = 0; i < 29; i++) { const y = 6 - (i / 6 | 0), T = (i / 4 | 0) % 2 ? CCT.cl : CCT.rd; R(q, T[4], 2 + i, y, 1, 1); R(q, T[2], 2 + i, y + 1, 1, 1); R(q, T[1], 2 + i, y + 2, 1, 1); } });
  ccL(g, (q) => { ccBox(q, 0, 11, 6, 5, CCT.wd); R(q, CCT.gd[3], 2, 12, 2, 2); R(q, OUT, 2, 11, 2, 1); });
}, 1);
ccDef('DS_STALL', 0, (g) => {   // 竹器攤：竹簍、斗笠、一捆竹箭
  ccSh(g, 1, 23, 30);
  ccL(g, (q) => { ccPosts(q, 1, 29, 2, 22, CC_BAM); ccLog(q, 1, 1, 30, 2, CC_BAM); for (const y of [8, 19]) { R(q, CC_BAM[0], 1, y, 2, 1); R(q, CC_BAM[0], 29, y, 2, 1); } R(q, CC_STRAW[1], 3, 21, 26, 1); ccPlank(q, 3, 15, 26, 3, CC_STRAW, 3, 407); R(q, CC_STRAW[4], 2, 14, 28, 1); });
  const bk = (x, y, w, h) => ccL(g, (q) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) R(q, CC_STRAW[Math.max(0, ((i >> 1) + j) % 2 + (i > w * .7 ? 0 : i < 2 ? 2 : 1))], x + i, y + j, 1, 1); R(q, CC_STRAW[4], x, y, w, 1); });
  bk(4, 8, 6, 6); bk(11, 10, 5, 4);
  ccL(g, (q) => { for (let j = 0; j < 4; j++) { R(q, CC_STRAW[2], 14 - j, 4 + j, 2 + j * 2, 1); R(q, CC_STRAW[4], 14 - j, 4 + j, 1 + (j >> 1), 1); R(q, CC_STRAW[1], 14 + j, 4 + j, 2, 1); } });   // 掛著的斗笠
  ccL(g, (q) => { for (let i = 0; i < 7; i++) { R(q, CC_BAM[i < 2 ? 4 : i < 5 ? 2 : 1], 20 + i, 6, 1, 8); R(q, CCT.cl[i % 2 ? 2 : 4], 20 + i, 4 + i % 2, 1, 2); } R(q, CCT.rd[3], 20, 9, 5, 1); R(q, CCT.rd[1], 25, 9, 2, 1); });
}, 1);
ccDef('NH_WAGON', 0, (g, v) => {   // 翻倒的輜重車：車底朝外、一只輪子翹著，糧袋滾出來
  g.save(); if (v) { g.translate(32, 0); g.scale(-1, 1); }
  const [c, q0] = mkc(32, 24); R(q0, 'rgba(30,20,20,.32)', 2, 21, 28, 3);
  ccL(q0, (q) => { for (let i = 0; i < 6; i++) R(q, CCT.dk[i < 3 ? 3 : 2], i, 15 - (i >> 1), 1, 2); });
  ccL(q0, (q) => { for (let i = 0; i < 4; i++) { const y = 8 + i * 3; ccPlank(q, 4 + (i === 3 ? 1 : 0), y, 19 - (i === 1 ? 2 : 0), 3, CCT.wd, 19, 408 + i); R(q, CCT.wd[0], 4, y + 2, 18, 1); R(q, CCT.wd[4], 5 + i * 4, y, 4, 1); } ccCyl(q, 7, 8, 2, 12, CCT.dk); ccCyl(q, 18, 8, 2, 12, CCT.dk); });
  R(q0, OUT, 11, 14, 4, 2); R(q0, OUT, 21, 11, 2, 3); PX(q0, ['.o.o.', 'oyyyo', '.oyo.'], { o: '#c8642e', y: '#f0a848' }, 11, 10);
  ccL(q0, (q) => { for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) { const dx = x - 5.5, dy = y - 5.5, d = Math.hypot(dx, dy); if (d < 5.9 && d > 3.9) R(q, CCT.dk[dx + dy < -2 ? 4 : dx + dy > 3 ? 1 : 3], 19 + x, 1 + y, 1, 1); else if (d <= 3.9 && (Math.abs(dx) < .6 || Math.abs(dy) < .6 || d < 1.6)) R(q, CCT.wd[d < 1.6 ? 4 : 2], 19 + x, 1 + y, 1, 1); } });
  for (const [x, y, w, h] of [[23, 15, 7, 6], [2, 17, 6, 4]]) ccL(q0, (q) => { const T = CCT.bn; R(q, T[2], x, y + 1, w, h - 1); R(q, T[3], x + 1, y, w - 2, 2); R(q, T[4], x + 1, y + 1, 2, 1); R(q, T[1], x + w - 2, y + 2, 2, h - 2); R(q, T[1], x, y + h - 1, w, 1); R(q, T[0], x + (w >> 1), y + 1, 1, 2); });
  for (const [x, y] of [[21, 21], [19, 22], [22, 22], [30, 22]]) R(q0, CCT.gd[3], x, y, 1, 1);   // 漏出來的粟
  g.drawImage(c, 0, 0); g.restore();
}, 1);
ccDef('GY2_PILLAR', 0, (g) => {   // 九日石柱：八個射穿的日輪，最底下一個完好
  const T = ramp('#d2c4a2'); ccSh(g, 1, 45, 14);
  ccL(g, (q) => { ccCyl(q, 3, 4, 10, 37, T); ccBox(q, 2, 1, 12, 3, T); R(q, T[1], 3, 4, 10, 1); ccBox(q, 2, 40, 12, 2, T); ccBox(q, 1, 42, 14, 4, T); for (let y = 9; y < 38; y += 9) R(q, T[1], 3, y, 2, 1); for (const [x, y] of [[11, 8], [12, 19], [11, 28]]) R(q, T[0], x, y, 1, 3); });
  for (let i = 0; i < 9; i++) { const y = 5 + i * 4, G = CCT.gd; if (i < 8) { R(g, G[1], 5, y, 6, 3); R(g, G[3], 5, y, 5, 2); R(g, G[4], 5, y, 2, 1); R(g, OUT, 7, y + 1, 2, 1); R(g, T[0], 9, y + 2, 2, 1); } else { R(g, G[1], 5, y - 1, 6, 4); R(g, G[4], 5, y - 1, 5, 3); R(g, '#fff4c0', 6, y - 1, 2, 2); } }
}, 1);
ccDef('RIBS', 0, (g) => {   // 肋骨：兩排弓著的骨，脊骨一節節露出土
  const T = CCT.bn; R(g, 'rgba(10,14,12,.25)', 2, 23, 28, 2); blob(g, 16, 22, 14, 3.4, 451, ['#4a4438', '#665f53', '#736b5e', '#857d6c']);
  const rib = (x0, h, o, D) => ccL(g, (q) => { for (let i = 0; i <= h; i++) { const u = i / h, x = x0 + Math.round(Math.sin(u * 2.3) * o), w = u > .85 ? 1 : 2; R(q, T[D ? 1 : 3 + (u > .55 ? 1 : 0)], x, 21 - i, 1, 1); if (w > 1) R(q, T[D ? 0 : 1], x + 1, 21 - i, 1, 1); } });
  for (let r = 0; r < 4; r++) rib(7 + r * 6, 11 + (r % 3 ? 3 : 0), 3, 1);
  ccL(g, (q) => { for (let i = 0; i < 9; i++) { const y = 20 + (i % 2 ? 0 : 0); R(q, T[2], 2 + i * 3, y, 3, 2); R(q, T[4], 2 + i * 3, y, 2, 1); R(q, T[0], 4 + i * 3, y, 1, 2); } });
  for (let r = 0; r < 5; r++) rib(3 + r * 6, [13, 16, 18, 15, 8][r], 4, 0);
  R(g, T[4], 27, 13, 1, 1); for (const x of [6, 17, 24]) { R(g, CCT.gr[2], x, 22, 2, 1); R(g, CCT.gr[3], x, 21, 1, 1); }
});
CCD.XS_TOAD.sn = true;   // 骨架自己補雪（畫在藥滴之前），換季要重畫
const CC_BRZ = ramp('#4a8a70');
ccDef('ZD_BELL', 520, (g, v, f) => {   // 廟前銅鐘：慢慢晃，鐘腰一圈乳釘、下襬外撇
  const W = CCT.wd, sw = [0, 1, 0, -1][f]; ccSh(g, 2, 37, 28);
  ccL(g, (q) => { for (const x of [3, 25]) { ccCyl(q, x, 7, 4, 28, W); ccBox(q, x - 1, 34, 6, 4, CCT.st); ccBand(q, x, 12, 4, CCT.gd); } for (let i = 0; i < 4; i++) { R(q, W[1], 7 + i, 11 - i, 1, 3); R(q, W[1], 24 - i, 11 - i, 1, 3); } });
  ccL(g, (q) => { ccLog(q, 1, 5, 30, 3, W); R(q, CCT.tl[1], 1, 3, 30, 2); R(q, CCT.tl[3], 1, 3, 30, 1); R(q, CCT.tl[2], 0, 2, 3, 2); R(q, CCT.tl[2], 29, 2, 3, 2); for (let x = 5; x < 28; x += 5) R(q, CCT.gd[3], x, 4, 2, 1); });
  ccL(g, (q) => { R(q, CCT.ir[1], 15, 8, 2, 3); R(q, CC_BRZ[1], 14 + (sw >> 1), 10, 4, 2);
    const hw = [3, 5, 6, 6, 6, 7, 7, 7, 7, 7, 7, 7, 7, 7, 8, 8, 9, 9, 9]; hw.forEach((h, i) => { const cx = 16 + (i > 6 ? sw : 0); for (let x = -h; x < h; x++) R(q, CC_BRZ[ccTone((x + h + .5) / (h * 2))], cx + x, 12 + i, 1, 1); });
    for (const y of [16, 24]) { R(q, CC_BRZ[0], 10 + sw, y + 1, 12, 1); R(q, CCT.gd[3], 10 + sw, y, 8, 1); R(q, CCT.gd[1], 18 + sw, y, 4, 1); }
    for (let x = 11; x < 22; x += 3) for (const y of [19, 21]) { R(q, CC_BRZ[4], x + sw, y, 1, 1); R(q, CC_BRZ[0], x + sw + 1, y + 1, 1, 1); } R(q, CCT.gd[4], 15 + sw, 26, 2, 2); R(q, CC_BRZ[0], 8 + sw, 30, 16, 1); });
}, 1);
ccDef('ZD_WHEEL', 380, (g, v, f) => {   // 水車：十二根輻、一圈竹筒，四格轉一筒
  const W = CCT.wd, D = CCT.dk; ccSh(g, 1, 31, 30);
  ccL(g, (q) => { for (const x of [2, 27]) ccCyl(q, x, 15, 3, 18, D); });
  const T0 = f / 4 * Math.PI / 6;
  for (let a = 0; a < 12; a++) { const t = a / 12 * Math.PI * 2 + T0; for (let r = 4; r < 11; r++) R(g, D[Math.sin(t) + Math.cos(t) < 0 ? 3 : 1], Math.round(15.5 + Math.cos(t) * r), Math.round(16.5 + Math.sin(t) * r), 1, 1); }   // 輻條細，不描框
  ccL(g, (q) => { for (let y = 0; y < 34; y++) for (let x = 0; x < 32; x++) { const dx = x - 15.5, dy = y - 16.5, d = Math.hypot(dx, dy); if (d > 10.4 && d < 12.4) R(q, W[dx + dy < -5 ? 4 : dx + dy > 6 ? 1 : 2], x, y, 1, 1); } });
  ccL(g, (q) => { for (let a = 0; a < 12; a++) { const t = a / 12 * Math.PI * 2 + T0, x = Math.round(15.5 + Math.cos(t) * 13.4), y = Math.round(16.5 + Math.sin(t) * 13.4); R(q, CC_BAM[3], x - 1, y - 1, 2, 2); R(q, CC_BAM[1], x, y, 1, 1); } });
  ccL(g, (q) => { ccBox(q, 13, 14, 5, 5, CCT.ir); R(q, CCT.gd[3], 15, 16, 1, 1); });
  for (const [x, y, d] of [[27, 8, 0], [28, 12, 2], [26, 4, 1], [5, 28, 3]]) R(g, 'rgba(210,236,244,.85)', x, y + (f + d) % 4, 1, 2);
}, 1);

/* ========== V2-6B 第二輪（可愛：圓、亮、乾淨） ========== */
// 粗細漸變的枝、骨、藤：沿折線蓋方塊，左上亮、右下暗
function dbLimb(q, pts, w0, w1, T) {
  const P = []; for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = pts[i], [c, d] = pts[i + 1], n = Math.max(1, Math.abs(c - a), Math.abs(d - b)); for (let j = i ? 1 : 0; j <= n; j++) P.push([Math.round(a + (c - a) * j / n), Math.round(b + (d - b) * j / n)]); }
  const W = P.map((_, i) => Math.max(1, Math.round(w0 + (w1 - w0) * i / Math.max(1, P.length - 1))));
  for (const pass of [0, 1, 2]) P.forEach(([x, y], i) => { const w = W[i], X = x - (w >> 1), Y = y - (w >> 1); if (!pass) R(q, T[1], X, Y, w, w); else if (pass === 1) R(q, T[2], X, Y, Math.max(1, w - 1), Math.max(1, w - 1)); else if (w > 1) R(q, T[3], X, Y, w > 4 ? 2 : 1, 1); });
}
// 圓球：五階，左上亮
function dbBall(q, cx, cy, rx, ry, T) {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) { const dx = (x + .5 - cx) / rx, dy = (y + .5 - cy) / ry; if (dx * dx + dy * dy > 1) continue; const s = dx * .8 + dy; R(q, T[s < -.8 ? 4 : s < -.3 ? 3 : s < .4 ? 2 : s < .9 ? 1 : 0], x, y, 1, 1); }
}
// 樹冠：一團一團的小圓球，上面的亮、下面的暗，由上往下疊
function dbCrown(q, cx, cy, rx, ry, T, s) {
  dbBall(q, cx, cy, rx - .5, ry - .5, [T[0], T[0], T[1], T[1], T[2]]);
  for (let j = 0, y = cy - ry + 3; y < cy + ry - 1; y += 3.6, j++) for (let x = cx - rx + 2.6 + (j % 2) * 3; x < cx + rx - 1; x += 6) {
    const X = Math.round(x + h2(x | 0, j, s) * 2.4 - 1.2), Y = Math.round(y + h2(j, x | 0, s + 1) * 1.6 - .8), dx = (X - cx) / rx, dy = (Y - cy) / ry; if (dx * dx + dy * dy > .78) continue;
    const g = dx * .7 + dy, t = g < -.3 ? 3 : g < .4 ? 2 : 1, r = 3 + h2(x | 0, j, s + 2) * .7;
    for (let v = -3; v <= 3; v++) for (let u = -3; u <= 3; u++) { const d = Math.hypot(u, v); if (d > r) continue; R(q, T[d > r - 1.1 && v > 0 ? Math.max(0, t - 2) : v > 1 || (u > 1 && v > -1) ? t - 1 : u < 1 && v < -1 && u > -3 ? Math.min(4, t + 1) : t], X + u, Y + v, 1, 1); }
  }
}
/* 旗：每一面自己的布色、徽記與尾巴，桿頭一顆圓珠 */
const DB_EMB = {
  sun: ['....y....', '.y..y..y.', '..y...y..', '...yyy...', 'y.ywwwy.y', '..ywwwy..', 'yyyyyyyyy'],
  tiger: ['ww.....ww', 'wpwwkwwpw', 'wwkwkwkww', 'wykwwwkyw', 'wwwwpwwww', '.wwkwkww.', '..wwwww..'],
  btiger: ['kk.....kk', 'kwkkwkkwk', 'kwwkwkwwk', 'kykwwwkyk', 'kwwwpwwwk', '.kwkwkwk.', '..kkkkk..'],
  turtle: ['...ggg...', '..gGyGg..', '.gyGGGygh', 'hgGGyGGgh', '.gyGGGyg.', '..ggggg..', '.h.....h.'],
  star: ['....y....', '....y....', '..yywyy..', 'yywwwwwyy', '..yywyy..', '....y....', '....y....'],
  wave: ['..www....', '.w...w...', '.w.w.w...', '..w..w..w', 'ww..w.ww.', '.........', '.ww..ww..', 'w..ww..ww'],
  gear: ['..c.c.c..', '.CCCCCcc.', 'cCcbbccbc', '.Cb.t.bc.', 'cCbttt.cc', '.Cb.t.bc.', 'cccbbccbc', '.cccccbb.', '..c.b.b..'],
  bird: ['....w....', 'y..yyo..y', 'yy.yy..yy', 'yyyyyyyyy', '.oyywyyo.', '..oyyyo..', '...y.y...', '..y.y.y..'],
  bone: ['bb.....bb', 'bbb...bbb', '.dbbbbbd.', 'bbbdddbbb', 'bd.....bd', '....s....', '...sSs...', '....s....'],
  sea: ['...rrr...', '..rRrrr..', '..rrrrr..', '.........', '.uu..uu..', 'u..uu..uu', '.uu..uu..'],
  eye: ['..ttttt..', '.t.....t.', 't..www..t', 't.w.t.w.t', 't.wtWtw.t', 't.w.t.w.t', 't..www..t', '.t.....t.', '..ttttt..']
};
const DB_PAL = { y: '#f6cc50', w: '#fdf4dc', W: '#ffffff', k: '#2a2630', p: '#f09a94', g: '#3f7a4c', G: '#6cae62', h: '#9acb7a', c: '#c07c42', C: '#eab070', b: '#8a5230', t: '#4fae9c', o: '#ec8a34', d: '#c0b490', s: '#7e8898', S: '#e4ecf2', r: '#d04a36', R: '#f08466', u: '#4a86c0', e: '#e8b848' };
const DB_CL = { red: ramp('#c2402e'), org: ramp('#dc7030'), blk: ['#17151f', '#24222e', '#343240', '#484656', '#666478'], wht: ['#a6a2b0', '#ccc6c4', '#f0eadc', '#faf6ea', '#ffffff'], blu: ramp('#3f66ac'), grn: ['#16242a', '#203a3c', '#2c5250', '#3f6e66', '#5c9484'], yel: ramp('#e0b04c'), crm: ['#a89a84', '#cfbf9e', '#efe2c2', '#fbf2da', '#fffbee'] };
// 桿與座先積雪再掛布：雪不跟著布抖
function dbPole(g, x, top, bot, T, base, id) {
  ccSh(g, Math.max(0, x - 3), bot - 1, 9);
  ccL(g, (q) => { ccCyl(q, x, top, 2, bot - top, T); if (base) { ccBox(q, x - 2, bot - 5, 6, 2, CCT.st); ccBox(q, x - 3, bot - 3, 8, 3, CCT.st); } else { dbBall(q, x - .5, bot - 1, 2.4, 1.6, CCT.st); dbBall(q, x + 3.5, bot - .8, 2, 1.4, CCT.st); } });
  ccL(g, (q) => { const G = CCT.gd; R(q, G[3], x, top - 3, 2, 1); R(q, G[4], x - 1, top - 2, 2, 1); R(q, G[2], x + 1, top - 2, 2, 1); R(q, G[1], x, top - 1, 2, 1); });
  if (SEASON === 3) snowCap(g.canvas, id || 1);
}
// 滿幅的布紋：邊一圈 e，中間擺徽記
function dbRows(w, h, emb, trim, d = 1) {
  const E = DB_EMB[emb] || [], ox = (w - (E[0] || '').length) >> 1, oy = (h - E.length) >> 1;
  return Array.from({ length: h }, (_, j) => Array.from({ length: w }, (_, i) => trim && (j === 0 || j === h - 1 || i === (d > 0 ? w - 1 : 0)) ? 'e' : (E[j - oy] || '')[i - ox] || '.').join(''));
}
// 布面：一道長長的波，徽記不會被折碎
function dbCloth(q, x, y, w, h, T, f, d, rows, pal) {
  for (let i = 0; i < w; i++) {
    const a = i * .5 - f * Math.PI / 2, dy = Math.round(Math.sin(a) * .8 * Math.min(1, i / 4)), s = Math.cos(a), X = d > 0 ? x + i : x - i;
    R(q, T[2], X, y + dy, 1, h); if (s > .6) R(q, T[3], X, y + dy, 1, h); else if (s < -.6) R(q, T[1], X, y + dy, 1, h);
    for (let j = 0; j < h; j++) { const c = rows[j] && pal[rows[j][d > 0 ? i : w - 1 - i]]; if (c) R(q, c, X, y + dy + j, 1, 1); }
  }
}
function dbFlag(n, o) {
  ccDef(n, o.ms || 340, (g, v, f) => {
    const s = Object.assign({}, o, o.vs && o.vs[v]), x = s.x === undefined ? 3 : s.x, [w, h] = s.sz || [10, 11], T = DB_CL[s.cl], y = s.y || 5, d = s.dir || 1, X = d > 0 ? x + 2 : x - 1;
    dbPole(g, x, 4, g.canvas.height - 2, s.pole || CCT.wd, s.base, O[n]);
    ccL(g, (q) => {
      dbCloth(q, X, y, w, h, T, f, d, dbRows(w, h, s.emb, s.trim, d), Object.assign({}, DB_PAL, s.pal));
      if (s.tail) for (let i = 0; i < 3; i++) q.clearRect(X + d * (w - 1 - i), y + (h >> 1) - 2 + i, 1, 5 - i * 2);
    });
    if (s.more) s.more(g, f, v);
  });
}
dbFlag('FLAGSTAND', { cl: 'org', emb: 'sun', base: 1, tail: 0 });
dbFlag('BHFLAG', { cl: 'blk', emb: 'tiger', base: 1, trim: 0 });
dbFlag('FR_FLAG', { cl: 'red', emb: 'sun', sz: [11, 13], tail: 1 });
dbFlag('XB_ARMYFLAG', { sz: [11, 12], vs: [{ cl: 'wht', emb: 'btiger' }, { cl: 'grn', emb: 'turtle' }] });
dbFlag('ZN2_FLAG', { cl: 'red', emb: 'bird', sz: [11, 13], trim: 1, base: 1 });
dbFlag('HS2_FLAG', { sz: [10, 11], vs: [{ cl: 'blk', emb: 'wave' }, { cl: 'blu', emb: 'star' }] });
dbFlag('HST_FLAG', { cl: 'blk', emb: 'eye', sz: [11, 13] });
dbFlag('QG_FLAG', { cl: 'crm', emb: 'gear', sz: [11, 13], pole: ramp('#c07c42') });
dbFlag('SS3_FLAG', { cl: 'wht', emb: 'bone', sz: [11, 12], pole: CCT.ws, pal: { b: '#d8c49a', d: '#a8946c' } });
dbFlag('BSX_FLAG', { cl: 'blk', emb: 'turtle', sz: [11, 15], trim: 1, pole: CCT.dk, base: 1 });
dbFlag('NSB_FLAGS', { cl: 'crm', emb: 'sea', sz: [11, 12], more: (g, f) => {   // 桿上另外拉一串小三角旗
  const C = ['#d04a36', '#f6cc50', '#4a86c0', '#6cae62'];
  for (let i = 0; i < 4; i++) { const x = 5 + (i % 2) + [0, 1, 0, 0][(f + i) % 4], y = 20 + i * 4; ccL(g, (q) => { R(q, C[i], x, y, 5, 1); R(q, C[i], x, y + 1, 3, 1); R(q, C[i], x, y + 2, 1, 1); }); }
} });
dbFlag('ZY_FLAG', { x: 8, dir: -1, sz: [7, 12], trim: 1, vs: [{ cl: 'blu', emb: 'zstar' }, { cl: 'red', emb: 'zbird', pal: { e: '#2e2430' } }] });
DB_EMB.zstar = ['..y..', '..y..', 'yywyy', '.www.', 'yywyy', '..y..', '..y..']; DB_EMB.zbird = ['.kk..', 'kkok.', '.kkk.', 'kkkkk', '.kkkk', '..kk.', '.k.k.'];
// 驛旗：黃布上一個大大的「驛」
ccDef('MT_FLAG', 340, (g, v, f) => {
  dbPole(g, 4, 4, 46, CCT.wd, 1);
  const YI = ['###.####', '#.#.#..#', '###.####', '#.#..##.', '###.####', '#....#..', '####.###', '..#..#..', '##...#..'];
  ccL(g, (q) => { dbCloth(q, 6, 5, 11, 14, DB_CL.yel, f, 1, ['', '', ''].concat(YI.map((r) => '.' + r)), { '#': '#3a2418' }); });
});
ccDef('FLAGPOLE', 0, (g) => {
  ccSh(g, 1, 49, 14);
  ccL(g, (q) => { ccCyl(q, 6, 5, 3, 40, CCT.wd); for (const y of [16, 30]) ccBand(q, 6, y, 3, CCT.gd); ccBox(q, 4, 42, 8, 3, CCT.st); ccBox(q, 2, 45, 12, 5, CCT.st); R(q, CCT.st[1], 6, 46, 1, 3); });
  ccL(g, (q) => dbBall(q, 7.5, 3, 2.6, 2.4, CCT.gd)); for (let y = 8; y < 40; y++) R(g, y % 3 ? CCT.cl[2] : CCT.cl[0], 10 + (y > 12 && y < 36 ? 1 : 0), y, 1, 1);
}, 1);
// 酒旗：直掛，白圓裡一只葫蘆
ccDef('XS_WINE', 380, (g, v, f) => {
  dbPole(g, 2, 4, 38, ramp('#b0a050'), 0); const T = DB_CL.red, w = [0, 1, 0, -1][f];
  ccL(g, (q) => { ccLog(q, 3, 4, 12, 2, ramp('#b0a050')); });
  ccL(g, (q) => { for (let j = 0; j < 19; j++) { const d = j > 11 ? w : j > 5 && (f & 1) ? w >> 1 : 0; for (let i = 0; i < 9; i++) { if (j > 15 && Math.abs(i - 4) < j - 15) continue; R(q, j === 0 ? CCT.cl[4] : T[i < 2 ? 3 : i < 6 ? 2 : 1], 5 + i + d, 7 + j, 1, 1); } }
    for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) if (x * x + y * y < 14) R(q, '#fdf4dc', 9 + x, 14 + y, 1, 1); });
  PX(g, ['..g..', '.oo..', '.oO..', '..o..', '.oOo.', 'oOooo', 'ooood', '.odd.'], { g: '#5f8a4a', o: '#c8843c', O: '#f0b868', d: '#8a5230' }, 7, 10);
});
// 招魂幡：白紙燈形的幡頭，四條紙帶一節一節往下飄
ccDef('XS_FAN', 360, (g, v, f) => {
  dbPole(g, 2, 4, 46, ramp('#b0a050'), 0); const T = DB_CL.wht; ccL(g, (q) => ccLog(q, 3, 4, 12, 2, ramp('#b0a050')));
  for (let i = 0; i < 4; i++) { const L = 21 + [0, 5, 8, 3][i]; ccL(g, (q) => { for (let j = 0; j < L; j++) { const d = Math.round(Math.sin(j * .5 - f * Math.PI / 2 + i) * Math.min(1, j / 8)); R(q, T[j % 7 === 6 ? 1 : d < 0 ? 3 : 2], 5 + i * 2 + Math.max(-1, Math.min(2, d)), 14 + j, 2, 1); } }, '#6a6474'); }
  ccL(g, (q) => { for (let j = 0; j < 9; j++) { const k = j === 0 || j === 8 ? 1 : 0; for (let i = k; i < 9 - k; i++) R(q, T[i < 2 ? 4 : i < 6 ? 3 : 2], 5 + i, 6 + j, 1, 1); } });
  PX(g, ['rrrrr', '..r..', '..r..', '.rrr.'], { r: '#c8503e' }, 7, 8);
});
// 五色布條旗：日輪在上，五條彩帶
const DB_FIVE = ['#e05a3a', '#f0c048', '#58b060', '#5080cc', '#fbf4e2'];
const DB_SUNW = ['...r.y...', '.b.....g.', '...ooo...', 'y.oywyo.r', '..owwwo..', 'g.oywyo.b', '...ooo...', '.r.....y.', '...g.b...'], DB_SUNP = { r: '#e05a3a', y: '#f0c048', g: '#58b060', b: '#5080cc', o: '#e88a34', w: '#fff6d0' };
ccDef('FSG_FLAG', 340, (g, v, f) => {
  dbPole(g, 2, 4, 38, CC_BAM, 0);
  for (let i = 0; i < 5; i++) ccL(g, (q) => { const T = ramp(DB_FIVE[i]), L = 12 + [0, 3, 5, 2, 4][i]; for (let j = 0; j < L; j++) { const d = Math.round(Math.sin(j * .55 - f * Math.PI / 2 + i * .6) * Math.min(1, j / 6)); R(q, T[d < 0 ? 3 : 2], 4 + i * 2 + Math.max(i ? -1 : 0, Math.min(i === 4 ? 1 : 2, d)), 16 + j, 2, 1); } }, '#3a3040');
  ccL(g, (q) => dbCloth(q, 4, 5, 11, 11, DB_CL.crm, f, 1, [''].concat(DB_SUNW.map((r) => '.' + r)), DB_SUNP));
});

for (const n of ['FLAGSTAND', 'BHFLAG', 'FR_FLAG', 'XB_ARMYFLAG', 'ZN2_FLAG', 'HS2_FLAG', 'HST_FLAG', 'QG_FLAG', 'SS3_FLAG', 'BSX_FLAG', 'NSB_FLAGS', 'ZY_FLAG', 'MT_FLAG', 'XS_WINE', 'XS_FAN', 'FSG_FLAG']) CCD[n].sn = true;   // 換季重畫

/* ---------- 青丘 ---------- */
const dbSoft = (T) => T.length === 4 ? [T[0], T[1], T[2], T[3], ramp(T[3])[3]] : T;
ccDef('QK_MAPLE', 0, (g, v) => {
  const T = dbSoft(QK_CROWN[v]), B = ramp('#7a5644'); ccSh(g, 4, 31, 16);
  ccL(g, (q) => { dbLimb(q, [[12, 18], [12, 31]], 4, 5, B); dbLimb(q, [[11, 30], [8, 32]], 2, 2, B); dbLimb(q, [[13, 30], [16, 32]], 2, 2, B); R(q, B[0], 12, 25, 1, 2); });
  ccL(g, (q) => { const m = v === 1 ? 23 : 0, X = (x) => m ? m - x : x; dbCrown(q, X(7), 15, 6, 5, T, 71 + v); dbCrown(q, X(17), 14, 5.6, 5.4, T, 74 + v); dbCrown(q, 11.5, 10, 10.4, 8.8, T, 77 + v); }, T[0]);
  for (const [x, y] of [[5, 9], [14, 5], [17, 13], [9, 15]]) { R(g, v === 1 ? '#ffe08a' : '#f8a850', x + v, y, 2, 1); R(g, v === 1 ? '#ffe08a' : '#f8a850', x + v, y - 1, 1, 1); }   // 透光的葉尖
  for (const [x, y] of [[4, 31], [18, 32], [15, 30]]) R(g, T[3], x + v, y, 2, 1);   // 落在樹腳的葉
}, 0);
// 九尾石：圓石上浮雕一張狐臉，九條尾巴像扇子張開
ccDef('QK_STONE9', 0, (g) => {
  const T = ramp('#aaa296'), F = CCT.gr; ccSh(g, 2, 32, 28);
  ccL(g, (q) => { dbBall(q, 16, 18, 14.4, 16, T); ccBox(q, 3, 28, 26, 5, T); R(q, T[1], 9, 29, 1, 3); R(q, T[1], 21, 29, 1, 3); });
  for (const i of [0, 8, 1, 7, 2, 6, 3, 5, 4]) { const a = -Math.PI / 2 + (i - 4) * .36, L = 13 - Math.abs(i - 4) * .4, P = (r, k) => [Math.round(15.5 + Math.cos(a + k) * r), Math.round(20 + Math.sin(a + k) * r)]; ccL(g, (q) => { dbLimb(q, [P(3, 0), P(L * .7, .1), P(L, 0)], 2, 4, T); const [x, y] = P(L, 0); R(q, '#fff2d8', x - 1, y - 1, 2, 2); }, T[0]); }
  ccL(g, (q) => PX(q, ['l........l', 'll......ll', 'lpl....lpl', 'llllllllll', 'llllllllll', 'lrkllllkrl', '.llllllll.', '..llkkll..', '...llll...'], { l: T[4], p: '#d88a70', r: '#d04a36', k: OUT }, 11, 16), T[0]);
  ccL(g, (q) => { for (let i = 0; i < 24; i++) R(q, i % 3 ? '#d04a36' : '#8a2a28', 4 + i, 27 + Math.round(Math.sin(i / 23 * Math.PI) * 2), 1, 2); for (const x of [9, 20]) { R(q, '#fdf4dc', x, 30, 3, 3); R(q, '#d8cab0', x + 2, 31, 1, 2); } });   // 注連的紅繩與白紙
  for (const [x, y, w] of [[2, 31, 5], [25, 31, 5]]) { R(g, F[2], x, y, w, 2); R(g, F[4], x + 1, y - 1, 2, 1); }
});
// 塗山狐塚：土丘長了兩隻狐耳，圓門掛紅簾、兩盞白燈籠
ccDef('NSA_TZMOUTH', 420, (g, v, f) => {
  const E = ramp('#8a6442'), M = CCT.gr; ccSh(g, 2, 27, 32);
  ccL(g, (q) => { for (const [x, d] of [[8, 1], [27, -1]]) for (let j = 0; j < 9; j++) { const w = 1 + j * .7; for (let i = -Math.round(w); i <= Math.round(w); i++) R(q, Math.abs(i) < w * .45 && j > 2 ? '#e09a78' : E[i < 0 ? 3 : 1], x + i + (d * j >> 2), 1 + j, 1, 1); } });
  ccL(g, (q) => { dbBall(q, 18, 20, 17, 14, E); q.clearRect(0, 28, 36, 2); for (let i = 0; i < 26; i++) { const x = 3 + i * 1.2 | 0, y = 7 + Math.abs(i - 12) * .32 + h2(i, 1, 611) * 2 | 0; R(q, M[SEASON === 3 ? 1 : 2 + (i % 3 === 0 ? 1 : 0)], x, y, 2, 2); } });
  ccL(g, (q) => { ccArch(q, 10, 10, 16, 18, '#c2402e'); ccArch(q, 11, 11, 14, 17, '#e8785a'); ccArch(q, 12, 12, 12, 16, '#8a2a28'); }); ccArch(g, 13, 13, 10, 15, '#1c1218');
  ccL(g, (q) => { for (let i = 0; i < 10; i++) R(q, DB_CL.red[i % 3 === 0 ? 3 : i % 3 === 1 ? 2 : 1], 13 + i, 15, 1, 5 + (i < 3 || i > 6 ? 3 : 0) + ((i + f) % 4 === 0 ? 1 : 0)); }, '#5a1a20');
  for (const x of [5, 30]) { ccL(g, (q) => { dbBall(q, x + .5, 17, 2.7, 3.2, ['#e8a848', '#f6cc70', f & 1 ? '#fff0c0' : '#ffe8a8', '#fffbe4', '#ffffff']); R(q, '#c2402e', x - 1, 13, 3, 1); R(q, '#c2402e', x - 1, 20, 3, 1); R(q, '#e8b848', x, 21, 1, 2); }); }
  for (let i = 0; i < 9; i++) R(g, i % 2 ? '#e8743a' : '#f0a848', 3 + (h2(i, 3, 612) * 29 | 0), 24 + (h2(i, 4, 612) * 4 | 0), 2, 1);
}, 1);

/* ---------- 沼澤（腐骨沼、瘴澤）與枯樹 ---------- */
// 枯樹：X 是左右翻的座標；枝頭捲起來，樹幹兩個樹洞像眼睛
function dbDead(g, W, m, B, gnd) {
  const X = (x) => m ? W - 1 - x : x, L = (q, p, a, b) => dbLimb(q, p.map(([x, y]) => [X(x), y]), a, b, B); ccSh(g, 3, 32, 16);
  ccL(g, (q) => {
    L(q, [[8, 18], [4, 13], [3, 8], [5, 6]], 3, 1); L(q, [[5, 14], [2, 13]], 1, 1);
    L(q, [[12, 16], [17, 11], [19, 6], [17, 4]], 3, 1); L(q, [[17, 11], [19, 12]], 1, 1); L(q, [[11, 14], [10, 8], [12, 3], [14, 3]], 3, 1); L(q, [[10, 9], [7, 6]], 1, 1);
    L(q, [[10, 14], [9, 22], [10, 32]], 5, 7); L(q, [[7, 30], [4, 32]], 2, 2); L(q, [[13, 30], [17, 32]], 2, 2);
  });
  R(g, B[0], X(8), 21, 2, 3); R(g, B[0], X(11), 21, 2, 3); R(g, OUT, X(8), 22, 1, 2); R(g, OUT, X(11), 22, 1, 2); R(g, B[0], X(10), 27, 1, 2);
  if (gnd) for (const [x, y, h] of [[3, 10, 6], [18, 9, 8], [15, 14, 5], [6, 15, 5], [11, 6, 4]]) { R(g, gnd[0], X(x), y, 2, h); R(g, gnd[2], X(x), y, 1, h - 1); R(g, gnd[1], X(x), y + h, 1, 1); }   // 垂下來的苔
}
const DB_MOSS = ['#4a6a3a', '#5f8a48', '#8ab85c'], DB_BARKS = ramp('#75685a');
ccDef('ZZ_DEADTREE', 0, (g, v) => dbDead(g, 22, v, DB_BARKS, DB_MOSS), 1);
ccDef('KL_DEADTREE', 0, (g, v) => dbDead(g, 22, v, ramp('#86705e')), 1);
ccDef('WD_SLOUGH', 420, (g, v, f) => {   // 樹上掛著一條蛇蛻：繞枝一圈垂下來，空的蛇頭
  dbDead(g, 22, 0, DB_BARKS, DB_MOSS); const S = ['#a49a84', '#cfc6ac', '#efe8cf', '#fbf6e2', '#ffffff'];
  const sx = (y) => 17 + Math.round(Math.sin(y * .55 + (y > 18 ? [0, .4, 0, -.4][f] : 0)) * 1.6);
  ccL(g, (q) => { for (let y = 7; y < 27; y++) { const w = y < 23 ? 3 : 2; R(q, S[2], sx(y), y, w, 1); R(q, S[3], sx(y), y, 1, 1); R(q, S[y % 3 ? 1 : 0], sx(y) + w - 1, y, 1, 1); } dbBall(q, 17, 6, 3, 2.4, S); }, '#5a5248');
  R(g, OUT, 16, 6, 1, 1); R(g, OUT, 18, 6, 1, 1);
  if (v) for (let y = 9; y < 26; y += 4) if ((y + f) % 4 < 2) { R(g, '#ffffff', sx(y), y, 1, 1); R(g, '#c8f4e0', sx(y) + 1, y + 1, 1, 1); }
}, 0);
ccDef('WD_CHAR', 300, (g, v, f) => {   // 雷劈的焦樹：從中間裂成兩半，裂口露白木
  const C = ['#17131a', '#28222a', '#3e363e', '#5a505a', '#786c78'], N = ramp('#d8b47a'); ccSh(g, 4, 29, 16);
  ccL(g, (q) => { dbLimb(q, [[9, 28], [9, 14], [6, 6], [4, 4]], 6, 1, C); dbLimb(q, [[14, 28], [15, 14], [18, 8], [20, 3]], 6, 1, C); dbLimb(q, [[8, 13], [4, 11]], 2, 1, C); dbLimb(q, [[17, 13], [20, 12]], 2, 1, C); dbLimb(q, [[7, 28], [4, 30]], 2, 2, C); dbLimb(q, [[16, 28], [20, 30]], 2, 2, C); R(q, C[2], 8, 22, 8, 7); });
  for (let y = 9; y < 23; y++) { const w = y < 14 ? 1 : 2; R(g, N[3], 11 - (y < 13 ? 1 : 0), y, w, 1); R(g, N[1], 13 + (y < 13 ? 1 : 0), y, 1, 1); } R(g, OUT, 12, 6, 1, 15); R(g, N[4], 11, 22, 2, 2);
  if (v) { for (const [x, y, k] of [[8, 18, 0], [15, 21, 1], [10, 26, 2], [16, 15, 3]]) { R(g, (f + k) % 4 < 2 ? '#ff9a40' : '#c84a28', x, y, 1, 2); if ((f + k) % 4 === 0) R(g, '#ffe090', x, y, 1, 1); } ccWisp(g, 13, 7, f, 'rgba(200,196,206,.45)'); }
}, 0);
ccDef('SNAG', 0, (g, v) => {   // 歪在泥裡的枯樹：根翻起來，幹上長一排圓菇
  const B = ramp('#7a6854'), X = (x) => v ? 23 - x : x, L = (q, p, a, b) => dbLimb(q, p.map(([x, y]) => [X(x), y]), a, b, B); ccSh(g, 2, 27, 20);
  ccL(g, (q) => { L(q, [[12, 14], [8, 9], [9, 6]], 2, 1); L(q, [[15, 10], [20, 9], [21, 6]], 2, 1); L(q, [[6, 26], [10, 18], [15, 9], [16, 3], [14, 2]], 6, 1); L(q, [[5, 25], [2, 22]], 2, 1); L(q, [[5, 27], [1, 27]], 2, 1); L(q, [[7, 27], [13, 28]], 3, 1); });
  for (const [x, y] of [[9, 21], [12, 17]]) { R(g, B[0], X(x), y, 1, 2); }
  for (const [x, y, w] of [[11, 22, 4], [13, 18, 3], [15, 14, 3]]) ccL(g, (q) => { const x0 = v ? 23 - x - w + 1 : x; R(q, '#e8a860', x0, y, w, 1); R(q, '#fbe0a8', x0, y, 1, 1); R(q, '#b06c40', x0, y + 1, w, 1); });
  for (const [x, y, w] of [[3, 26, 4], [8, 27, 3]]) { R(g, DB_MOSS[1], v ? 24 - x - w : x, y, w, 1); R(g, DB_MOSS[2], v ? 24 - x - w : x, y - 1, 2, 1); }
}, 0);
// 封住的洞：圓石堆、一條鐵鍊、三張黃符
ccDef('CAVE', 0, (g) => {
  const T = ramp('#7a7888'), S = ramp('#a09cae'); ccSh(g, 2, 29, 28);
  ccL(g, (q) => { dbBall(q, 16, 17, 15, 15, T); q.clearRect(0, 30, 32, 2); for (const [x, y] of [[6, 9], [22, 6], [26, 16], [4, 19]]) { R(q, T[3], x, y, 3, 1); R(q, T[0], x + 1, y + 2, 3, 1); } });
  ccArch(g, 6, 8, 20, 22, OUT); ccArch(g, 7, 9, 18, 21, '#141018');
  for (const [x, y, r] of [[16, 13, 4], [12, 18, 4.2], [20, 18, 4.2], [10, 25, 4.6], [22, 25, 4.6], [16, 25, 4.8]]) ccL(g, (q) => { dbBall(q, x, y, r, r - .4, S); });
  for (let x = 5; x <= 26; x++) { const y = 19 + Math.round(Math.sin((x - 5) / 21 * Math.PI) * 2); R(g, OUT, x, y - 1, 1, 4); R(g, x % 3 ? CCT.ir[x % 3 === 1 ? 4 : 2] : CCT.ir[1], x, y, 1, 2); }
  for (const x of [8, 14, 20]) { ccL(g, (q) => { R(q, '#f0cc60', x, 20, 4, 7); R(q, '#fce698', x, 20, 1, 7); R(q, '#c89a38', x + 3, 21, 1, 6); }); R(g, '#d04a36', x + 1, 21, 2, 1); R(g, '#d04a36', x + 1, 23, 1, 3); R(g, '#d04a36', x + 2, 24, 1, 1); }
  for (const [x, y] of [[1, 28], [26, 28]]) { R(g, DB_MOSS[1], x, y, 5, 2); R(g, DB_MOSS[2], x + 1, y - 1, 2, 1); }
}, 0);
// 蠱巢的洞口：圓洞一圈紫苔，兩排肋骨像籠子合起來，掛一盞紫燈
ccDef('GC_HOLE', 420, (g, v, f) => {
  const B = CCT.bn, M = ramp('#8a6aa0');
  ccL(g, (q) => { dbBall(q, 16, 20, 15, 9, M); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; R(q, i % 2 ? '#c8a0d8' : '#e8c850', Math.round(15.5 + Math.cos(a) * 12.6), Math.round(19.5 + Math.sin(a) * 7.2), 2, 1); } });
  for (let y = 0; y < 30; y++) for (let x = 0; x < 32; x++) { const d = ((x + .5 - 16) / 11.4) ** 2 + ((y + .5 - 20) / 5.9) ** 2; if (d < 1) R(g, d > .72 && y < 20 ? '#4a2e58' : d > .5 ? '#2a1a34' : '#120c18', x, y, 1, 1); }
  for (const [x, k] of [[12, 0], [19, 2]]) if ((f + k) % 4) { R(g, '#f6d860', x, 21, 1, 2); R(g, '#f6d860', x + 2, 21, 1, 2); }   // 洞裡一眨一眨的小眼睛
  for (const [x, d, y, h] of [[8, 1, 14, 9], [23, -1, 14, 9], [4, 1, 19, 13], [27, -1, 19, 13]]) ccL(g, (q) => dbLimb(q, [[x, y + 4], [x - d * 2, y - h * .4], [x, y - h], [x + d * 5, y - h - 3]], 2, 1, B));
  ccL(g, (q) => { dbLimb(q, [[28, 15], [29, 4], [26, 2]], 2, 1, CCT.dk); }); ccL(g, (q) => { dbBall(q, 26, 7, 2.8, 3.2, ['#6a3a80', '#a060b0', f & 1 ? '#e0a0e8' : '#d088dc', '#f6d0f8', '#ffffff']); R(q, '#4a2e58', 25, 3, 2, 1); });
}, 1);
// 半沉在泥裡的巨蟾骨架：圓圓的大頭骨、弓起來的背
ccDef('ZZ_TOADBONE', 0, (g) => {
  const B = CCT.bn, F = ramp('#a89a78'); ccL(g, (q) => { for (let x = 1; x < 47; x++) { const h = Math.round(Math.sqrt(1 - ((x - 23.5) / 23.5) ** 2) * 4); R(q, '#3c5238', x, 25 - h, 1, h * 2); R(q, '#52704a', x, 25 - h, 1, 1); } }, '#2a3a30');
  ccL(g, (q) => { for (let i = 0; i < 5; i++) dbLimb(q, [[11 + i * 4, 10 - (i === 2 ? 1 : 0)], [14 + i * 4, 17], [13 + i * 4, 24]], 2, 1, F); });
  ccL(g, (q) => { for (let i = 0; i < 5; i++) dbLimb(q, [[8 + i * 5, [13, 9, 7, 7, 9][i]], [5 + i * 5, 17], [8 + i * 5, 24]], 2, 1, B); dbLimb(q, [[3, 22], [6, 13], [13, 7], [22, 6], [30, 10]], 3, 3, B); for (let i = 0; i < 7; i++) R(q, B[4], 6 + i * 4, [12, 8, 5, 4, 4, 5, 7][i], 2, 2); });
  ccL(g, (q) => { dbLimb(q, [[5, 21], [13, 17], [16, 23], [8, 25], [5, 27]], 3, 3, B); R(q, B[3], 3, 27, 7, 1); });
  ccL(g, (q) => { dbBall(q, 37, 16, 9.6, 7.4, B); dbBall(q, 32, 9, 3.8, 3.8, B); dbBall(q, 41, 9, 3.8, 3.8, B); R(q, B[2], 29, 18, 17, 4); R(q, B[1], 30, 22, 15, 1); });
  for (const x of [32, 41]) { for (let y = -2; y < 2; y++) R(g, OUT, x - (y === -2 || y === 1 ? 1 : 2), 9 + y, y === -2 || y === 1 ? 2 : 4, 1); R(g, '#7ab85c', x - 1, 9, 1, 1); }
  R(g, B[0], 35, 14, 1, 1); R(g, B[0], 38, 14, 1, 1); for (let x = 30; x < 45; x++) R(g, OUT, x, 18 + (x < 32 || x > 42 ? -1 : 0), 1, 1); for (let x = 31; x < 44; x += 2) R(g, B[4], x, 19, 1, 1);
  for (const [x, y] of [[18, 26], [29, 25], [44, 25], [2, 24]]) { R(g, DB_MOSS[1], x, y, 3, 1); R(g, DB_MOSS[2], x + 1, y - 1, 1, 1); }
}, 0);

/* ---------- 扶桑 ---------- */
const dbBamPost = (q, x, y, h) => { ccCyl(q, x, y, 2, h, CC_BAM); for (let j = 5; j < h - 2; j += 7) { R(q, CC_BAM[0], x, y + j, 2, 1); R(q, CC_BAM[4], x, y + j + 1, 1, 1); } };
// 垂著飄的布條
const dbRib = (q, x, y, L, c, ph, w = 2, amp = 1) => { const T = ramp(c); for (let j = 0; j < L; j++) { const d = Math.round(Math.sin(j * .6 - ph) * amp * Math.min(1, j / 4)); R(q, T[d < 0 ? 3 : d > 0 ? 1 : 2], x + d, y + j, w, 1); } };
ccDef('FDM_RIBLINE', 340, (g, v, f) => {
  ccSh(g, 0, 37, 5); ccSh(g, 26, 37, 5); ccL(g, (q) => { dbBamPost(q, 1, 3, 35); dbBamPost(q, 29, 3, 35); });
  const ry = (x) => 6 + Math.round(5 * Math.sin(Math.PI * (x - 2) / 27)), ph = f * Math.PI / 2;
  for (let i = 0; i < 6; i++) { const x = [4, 7, 10, 20, 23, 26][i]; ccL(g, (q) => dbRib(q, x, ry(x) + 1, 8 + (i * 5) % 6, DB_FIVE[i % 5], ph + i, 2, v ? 1.6 : 1), '#4a3a48'); }
  for (let x = 3; x < 29; x++) { R(g, OUT, x, ry(x) + 1, 1, 1); R(g, CCT.cl[x % 2 ? 1 : 3], x, ry(x), 1, 1); }
  const s = v ? [0, 1, 0, -1][f] : 0; ccL(g, (q) => { dbBall(q, 16 + s, 17, 4.6, 4.8, ['#c84a30', '#e8703c', f & 1 ? '#ffc860' : '#ffbc50', '#ffe08c', '#fff6cc']); R(q, '#c2402e', 14 + s, 12, 4, 1); R(q, '#c2402e', 14 + s, 22, 4, 1); R(q, '#f0c048', 15 + s, 23, 2, 3); }); R(g, '#fffbe0', 15 + s, 16, 2, 3);
}, 1);
ccDef('FSG_BELLT', 520, (g, v, f) => {
  const W = CCT.wd, sw = [0, 1, 0, -1][f]; ccSh(g, 1, 50, 30);
  ccL(g, (q) => { for (const x of [3, 25]) { ccCyl(q, x, 6, 4, 42, W); ccBox(q, x - 1, 46, 6, 4, CCT.st); for (let i = 0; i < 4; i++) { const T = ramp(DB_FIVE[(i + (x > 9 ? 2 : 0)) % 5]); R(q, T[2], x, 14 + i * 7, 4, 2); R(q, T[4], x, 14 + i * 7, 2, 1); } } ccLog(q, 5, 39, 22, 3, W); });
  ccL(g, (q) => { ccLog(q, 1, 4, 30, 4, W); R(q, CCT.rd[2], 6, 1, 20, 3); R(q, CCT.rd[4], 6, 1, 20, 1); R(q, W[4], 0, 3, 3, 2); R(q, W[4], 29, 3, 3, 2); for (let x = 9; x < 24; x += 4) R(q, CCT.gd[3], x, 2, 2, 1); });
  ccL(g, (q) => { R(q, CCT.ir[1], 15, 8, 2, 4); R(q, CC_BRZ[1], 14, 11, 4, 2); const hw = [3, 5, 6, 7, 7, 7, 7, 7, 7, 7, 7, 7, 8, 8, 8, 9, 9]; hw.forEach((h, i) => { const cx = 16 + (i > 5 ? sw : 0); for (let x = -h; x < h; x++) R(q, CC_BRZ[ccTone((x + h + .5) / (h * 2))], cx + x, 13 + i, 1, 1); });
    R(q, CCT.gd[3], 9 + sw, 17, 9, 1); R(q, CCT.gd[1], 18 + sw, 17, 5, 1); R(q, CC_BRZ[0], 8 + sw, 28, 16, 1); R(q, CCT.gd[4], 15 + sw, 24, 2, 2); });
  PX(g, ['.o.o.', 'oyyyo', '.ywy.', 'oyyyo', '.o.o.'], { o: '#e88a34', y: '#f6cc50', w: '#fff6d0' }, 13 + sw, 18);
  for (let i = 0; i < 5; i++) ccL(g, (q) => dbRib(q, 8 + i * 3 + (i > 2 ? 2 : 0), 42, 5 + i % 2, DB_FIVE[i], f * Math.PI / 2 + i), '#4a3a48');
}, 1);
ccDef('FSG_PLAQUE', 380, (g, v, f) => {
  const W = CCT.wd; ccL(g, (q) => { for (const x of [1, 27]) { ccCyl(q, x, 4, 4, 41, W); ccBand(q, x, 20, 4, CCT.gd); ccBox(q, x - (x > 9 ? 1 : 0), 44, 5, 4, CCT.st); } });
  [[6, 0], [24, 3]].forEach(([x, k]) => { ccL(g, (q) => { dbRib(q, x, 5, 15, DB_FIVE[k], f * Math.PI / 2 + k); }, '#4a3a48'); });
  for (let i = 0; i < 5; i++) ccL(g, (q) => dbRib(q, 9 + i * 3, 18, 5 + (i * 2) % 3, DB_FIVE[i], f * Math.PI / 2 + i), '#4a3a48');
  ccL(g, (q) => { ccLog(q, 0, 2, 32, 3, W); R(q, CCT.rd[3], 2, 1, 28, 1); R(q, W[4], 0, 0, 2, 3); R(q, W[4], 30, 0, 2, 3); });
  ccL(g, (q) => { ccBox(q, 8, 5, 16, 14, CCT.gd); ccBox(q, 9, 6, 14, 12, DB_CL.crm); }); PX(g, DB_SUNW, DB_SUNP, 11, 8);
}, 1);
// 施粥的大鍋：土灶拱口燒著火，圓鍋裡的粥冒泡
ccDef('FSG_POT', 300, (g, v, f) => {
  const E = ramp('#b8805a'); ccSh(g, 1, 24, 30);
  ccL(g, (q) => { for (let y = 0; y < 11; y++) { const k = y < 2 ? 2 - y : 0; for (let x = 2 + k; x < 30 - k; x++) R(q, E[x < 5 ? 3 : x > 25 ? 1 : 2], x, 14 + y, 1, 1); } R(q, E[4], 4, 14, 20, 1); R(q, E[1], 2, 24, 28, 1); for (const [x, y] of [[5, 18], [24, 17], [7, 22], [26, 21]]) R(q, E[1], x, y, 3, 1); });
  ccArch(g, 11, 16, 10, 9, OUT); ccArch(g, 12, 17, 8, 8, '#3a1a18'); ccFire(g, 16, 25, 7, 7, f);
  ccL(g, (q) => { for (let y = 0; y < 8; y++) { const hw = [14, 14, 14, 14, 13, 12, 11, 9][y]; for (let x = -hw; x < hw; x++) R(q, CCT.ir[ccTone((x + hw + .5) / hw / 2)], 16 + x, 7 + y, 1, 1); } R(q, CCT.ir[4], 2, 7, 28, 1); R(q, CCT.ir[2], 0, 9, 2, 3); R(q, CCT.ir[2], 30, 9, 2, 3); for (let y = 0; y < 4; y++) { const hw = [10, 13, 13, 11][y]; R(q, '#fbf2da', 16 - hw, 5 + y, hw * 2, 1); } R(q, '#e0cda4', 5, 8, 22, 1); });
  for (const [x, y, k] of [[8, 6, 0], [13, 7, 2], [19, 6, 1], [11, 5, 3]]) if ((f + k) % 4 < 2) { R(g, '#ffffff', x, y, 2, 1); R(g, '#e0cda4', x, y + 1, 2, 1); } for (const [x, y] of [[15, 6], [22, 7], [7, 7]]) R(g, '#6cae62', x, y, 1, 1);
  ccL(g, (q) => dbLimb(q, [[24, 7], [27, 1]], 2, 2, CCT.wd)); ccWisp(g, 8, 4, f); ccWisp(g, 17, 4, (f + 2) % 4);
}, 1);
// 難民棚：圓頂的草棚，一層一層的草，打了補丁，門口掛布簾
ccDef('FSG_HUT', 0, (g, v) => {
  const T = CC_STRAW, hw = (y) => 3 + Math.sqrt(Math.max(0, 1 - ((26 - y - 0) / 25) ** 2)) * 12; ccSh(g, 1, 25, 30);
  ccL(g, (q) => { R(q, CCT.wd[3], 14, 1, 1, 5); R(q, CCT.wd[2], 17, 0, 1, 6); R(q, CCT.rd[3], 14, 4, 4, 1); for (let y = 4; y < 26; y++) { const h = Math.round(hw(y)); for (let i = -h; i < h; i++) { const k = i / h, r = (y - 4) % 5, n = h2(i + 20, (y - 4) / 5 | 0, 651 + v); let t = k < -.55 ? 3 : k < .4 ? 2 : 1; if (r === 4 - (n * 2 | 0)) t = Math.max(0, t - 1); else if (r === 0) t = Math.min(4, t + 1); else if (n > .8) t = Math.max(1, t - 1); R(q, T[t], 16 + i, y, 1, 1); } } });
  const P = [['#8a74b8', 5, 15, 6, 5], ['#c85a48', 19, 8, 6, 5], ['#4a88a0', 22, 17, 6, 5], ['#d8a058', 9, 7, 5, 4]];
  for (let i = 0; i < 2 + v; i++) { const [c, x, y, w, h] = P[(i + v) % 4], C = ramp(c); ccL(g, (q) => { ccBox(q, x, y, w, h, C); }, C[0]); for (const [a, b] of [[x, y - 1], [x + w, y + 1], [x - 1, y + h - 2], [x + w - 2, y + h]]) R(g, '#fbf2da', a, b, 1, 1); }
  ccL(g, (q) => ccArch(q, 12, 15, 8, 11, '#1c1622')); ccL(g, (q) => { const C = ramp(['#c0a078', '#a87858', '#8aa078'][v]); for (let y = 0; y < 9; y++) R(q, C[y < 1 ? 4 : 2], 12 + (y > 5 ? 0 : 0), 16 + y, 4 - (y > 6 ? 1 : 0), 1); R(q, C[1], 14, 17, 1, 7); });
}, 1);
// 救苦隊的帳篷：白帳、五色邊、門上一輪日
ccDef('FSG_TENT', 380, (g, v, f) => {
  const T = DB_CL.wht, hw = (y) => Math.round(1 + Math.pow((y - 5) / 20, .8) * 14); ccSh(g, 1, 25, 30);
  ccL(g, (q) => { R(q, CCT.wd[3], 15, 0, 1, 7); R(q, CCT.wd[1], 16, 0, 1, 7); const w = [0, 1, 0, 0][f]; R(q, '#e05a3a', 17, 1 + w, 4, 1); R(q, '#e05a3a', 17, 2, 3, 1); R(q, '#c2402e', 17, 3 - w, 2, 1); });
  ccL(g, (q) => { for (let y = 5; y < 26; y++) { const h = hw(y); for (let i = -h; i < h; i++) { const k = i / h; R(q, T[k < -.8 ? 4 : k < -.05 ? 3 : k < .55 ? 2 : 1], 16 + i, y, 1, 1); } }
    for (const k of [-.55, .5]) for (let y = 9; y < 23; y++) R(q, T[1], Math.round(16 + hw(y) * k), y, 1, 1);
    for (let i = -15; i < 15; i++) { const C = ramp(DB_FIVE[((i + 15) / 3 | 0) % 5]); R(q, C[2], 16 + i, 23, 1, 2); R(q, C[4], 16 + i, 23, 1, 1); } });
  ccL(g, (q) => { for (let y = 14; y < 26; y++) { const w = Math.round(1 + (y - 14) * .42); R(q, '#1c1622', 16 - w, y, w * 2, 1); } }, T[0]);
  ccL(g, (q) => dbBall(q, 16, 11, 3.8, 3.6, ['#d87030', '#e88a34', '#f6b844', '#ffdc78', '#fff6d0'])); for (const [x, y, c] of [[10, 11, 0], [21, 11, 2], [12, 7, 1], [19, 7, 3]]) R(g, DB_FIVE[c], x, y, 1, 1);
}, 1);

/* ---------- 官道、灰窯原：車、棚、攤、桌 ---------- */
// 車輪：圓框、八根輻、銅轂；a 是轉的角度
function dbWheel(g, cx, cy, r, a = 0) {
  ccL(g, (q) => { for (let y = -r; y < r; y++) for (let x = -r; x < r; x++) { const u = x + .5, v = y + .5, d = Math.hypot(u, v); if (d > r) continue; const k = Math.abs(Math.sin((Math.atan2(v, u) + a) * 2)); R(q, d > r - 1.7 ? CCT.wd[u + v < -r * .5 ? 4 : u + v > r * .6 ? 1 : 3] : d < 1.5 ? CCT.gd[u + v < 0 ? 4 : 2] : k < .34 ? CCT.wd[2] : '#3a2a2e', cx + x, cy + y, 1, 1); } });
}
// 麻袋：圓鼓鼓、紮口兩隻小耳朵
function dbSack(g, x, y, w, h, T = CCT.cl) {
  ccL(g, (q) => { for (let j = 0; j < h; j++) { const k = j === 0 || j === h - 1 ? 1 : 0; for (let i = k; i < w - k; i++) R(q, T[j === 0 ? 4 : i < 2 ? 3 : i > w - 3 || j === h - 1 ? 1 : 2], x + i, y + j, 1, 1); } const m = x + (w >> 1); R(q, T[3], m - 2, y - 2, 1, 1); R(q, T[2], m + 1, y - 2, 1, 1); R(q, T[3], m - 1, y - 1, 2, 1); R(q, CCT.rd[2], m - 1, y, 2, 1); });
}
function dbCrate(g, x, y, w, h, T = CCT.wd, seal) {
  ccL(g, (q) => { ccBox(q, x, y, w, h, T); R(q, T[0], x + 1, y + (h >> 1), w - 2, 1); R(q, T[3], x + 1, y + (h >> 1) + 1, w - 2, 1); R(q, T[1], x + 1, y + 1, 1, h - 2); if (seal) { const cx = x + (w >> 1) - 1, cy = y + (h >> 1) - 1; R(q, seal, cx, cy, 3, 3); R(q, '#fff0b0', cx, cy, 1, 1); } });
}
const dbShelf = (q, y, w, h, T, s) => { R(q, T[4], 1, y, w - 2, 1); R(q, T[3], 1, y + 1, w - 2, 1); ccPlank(q, 2, y + 2, w - 4, h - 2, T, 5, s); R(q, T[0], 2, y + 2, w - 4, 1); };
ccDef('BOOM', 0, (g) => {   // 路障：兩隻石腳木樁，一根紅白大圓木，中間掛「停」的圓牌
  ccSh(g, 0, 17, 8); ccSh(g, 24, 17, 8);
  ccL(g, (q) => { for (const x of [2, 26]) { ccCyl(q, x, 3, 4, 13, CCT.wd); ccBox(q, x - 1, 15, 6, 4, CCT.st); } });
  ccL(g, (q) => { for (let i = 0; i < 30; i++) { const T = (i / 5 | 0) % 2 ? DB_CL.wht : DB_CL.red; for (let j = 0; j < 5; j++) R(q, T[[4, 3, 2, 2, 1][j]], 1 + i, 6 + j, 1, 1); } });
  ccL(g, (q) => { dbBall(q, 16, 11, 4.6, 4.6, CCT.gd); dbBall(q, 16, 11, 3.2, 3.2, ['#c2402e', '#c2402e', '#d8553c', '#e8785a', '#f0967a']); R(q, '#fff4dc', 14, 10, 4, 2); });
}, 1);
ccDef('MEDSTALL', 420, (g, v, f) => {   // 藥攤：三筐草藥、搗藥的石臼、兩只藥罐
  ccSh(g, 1, 17, 30); ccL(g, (q) => dbShelf(q, 8, 32, 11, CC_STRAW, 661));
  ccL(g, (q) => { R(q, '#5f8a48', 3, 12, 26, 3); R(q, '#8ab85c', 3, 12, 26, 1); for (let x = 3; x < 29; x += 4) R(q, '#4a6a3a', x + 2, 14, 2, 2); });
  for (const [x, c, d] of [[2, '#8ab85c', '#5f8a48'], [9, '#e8a0a8', '#c06a80'], [16, '#f0d070', '#c89a3c']]) ccL(g, (q) => { dbBall(q, x + 3, 6, 3, 3, [d, d, c, c, '#fff4dc']); R(q, CC_STRAW[2], x, 6, 6, 3); R(q, CC_STRAW[4], x, 6, 6, 1); R(q, CC_STRAW[0], x + 4, 7, 2, 2); });
  ccL(g, (q) => { const u = [0, 1, 0, 0][f]; R(q, CCT.wd[3], 26, 1 + u, 1, 5); R(q, CCT.wd[1], 27, 1 + u, 1, 5); }); ccL(g, (q) => { R(q, CCT.st[3], 24, 5, 6, 1); R(q, CCT.st[2], 24, 6, 6, 1); R(q, CCT.st[2], 25, 7, 4, 2); R(q, CCT.st[4], 24, 5, 2, 1); });
}, 1);
ccDef('CTABLE', 0, (g) => dbFeltTable(g, '#8a2a30', (q) => {
  for (const [x, y, c] of [[6, 7, 'r'], [10, 7, 'k'], [14, 8, 'r']]) ccL(g, (p) => { R(p, '#fbf4e2', x, y, 3, 4); R(p, '#d8cab0', x, y + 3, 3, 1); R(p, c === 'r' ? '#d04a36' : '#2a2630', x + 1, y + 1, 1, 1); });
  dbChips(g, 20, 9); dbChips(g, 25, 8);
}), 1);
// 圓角的賭桌：絨面、銅釘、四隻彎腳
function dbFeltTable(g, c, fn) {
  const F = ramp(c), W = CCT.wd; ccSh(g, 1, 19, 30);
  ccL(g, (q) => { for (const x of [3, 25]) { R(q, W[2], x, 15, 4, 3); R(q, W[1], x + 1, 18, 3, 2); R(q, W[3], x, 15, 1, 4); } });
  ccL(g, (q) => { for (let y = 0; y < 13; y++) { const k = y === 0 || y === 12 ? 2 : y === 1 || y === 11 ? 1 : 0; R(q, y === 0 ? W[4] : y > 10 ? W[1] : W[2], 1 + k, 4 + y, 30 - k * 2, 1); } R(q, W[3], 1, 6, 1, 8); R(q, W[1], 30, 6, 1, 8); });
  for (let y = 0; y < 8; y++) { const k = y === 0 || y === 7 ? 1 : 0; R(g, y === 0 ? F[0] : F[2], 4 + k, 6 + y, 24 - k * 2, 1); } R(g, F[1], 5, 7, 22, 1); R(g, F[3], 5, 13, 22, 1);
  for (const x of [2, 29]) for (const y of [6, 13]) R(g, CCT.gd[4], x, y, 1, 1);
  fn();
}
const dbChips = (g, x, y) => ccL(g, (q) => ['#e8b848', '#f4f0e8', '#d04a36'].forEach((c, i) => { const T = ramp(c); R(q, T[2], x, y - i * 2 + 1, 4, 2); R(q, T[4], x, y - i * 2, 4, 1); R(q, T[1], x + 3, y - i * 2 + 1, 1, 1); }));
ccDef('BX_SBT', 0, (g) => dbFeltTable(g, '#2f7a62', () => {
  R(g, '#e8e4d0', 5, 10, 22, 1); for (let x = 7; x < 27; x += 4) R(g, '#8ac8a8', x, 12, 2, 1); R(g, '#e8604a', 6, 8, 4, 1); R(g, '#e8604a', 7, 7, 2, 2); R(g, '#f4f0e8', 23, 8, 3, 1);
  ccL(g, (q) => { const T = ramp('#d0a058'); R(q, T[3], 14, 3, 5, 1); R(q, T[2], 13, 4, 7, 5); R(q, T[4], 13, 4, 2, 4); R(q, T[1], 18, 4, 2, 5); R(q, T[0], 13, 6, 7, 1); R(q, T[1], 13, 9, 7, 1); });   // 倒扣的竹盅
  for (const [x, y] of [[10, 11], [21, 11]]) ccL(g, (q) => { R(q, '#ffffff', x, y, 3, 3); R(q, '#d0c8d4', x + 2, y + 1, 1, 2); R(q, '#d04a36', x + 1, y + 1, 1, 1); });   // 兩顆骰子
}), 1);
ccDef('BX_BOOTH', 420, (g, v, f) => {   // 押注的棚子：紅白布幔、黑板、一疊籌碼
  ccSh(g, 1, 17, 30); ccL(g, (q) => { for (const x of [1, 28]) ccCyl(q, x, 1, 3, 17, CCT.wd); });
  ccL(g, (q) => { ccBox(q, 6, 0, 13, 8, CCT.wd); R(q, '#24342e', 7, 1, 11, 6); }); for (let i = 0; i < 3; i++) { R(g, '#e8f0e4', 8, 2 + i * 2, 4, 1); R(g, i === (f >> 1) ? '#ffe08a' : '#e8b848', 14, 2 + i * 2, 3, 1); }
  ccL(g, (q) => dbShelf(q, 8, 32, 10, CCT.wd, 662)); dbChips(g, 22, 6);
  ccL(g, (q) => { for (let i = 0; i < 28; i++) { const T = (i / 4 | 0) % 2 ? DB_CL.wht : DB_CL.red, k = i % 4, w = (f + (i >> 2)) % 4 === 0 ? 1 : 0; R(q, T[k === 0 ? 3 : k === 3 ? 1 : 2], 2 + i, 11, 1, (k === 0 || k === 3 ? 4 : 5) + w); R(q, T[1], 2 + i, 11, 1, 1); } });
}, 1);
// 騾馬車的底盤：車板、車轅、兩只大圓輪
function dbCart(g, y, W2, ws, T = CCT.wd, r = 5) {
  ccL(g, (q) => { ccLog(q, W2 - 2, y + 2, 32 - W2 + 1, 2, T); }); ccL(g, (q) => { ccPlank(q, 1, y, W2, 6, T, 6, 663); R(q, T[1], 1, y + 5, W2, 1); R(q, CCT.ir[3], 1, y + 1, 1, 4); R(q, CCT.ir[1], W2, y + 1, 1, 4); });
  for (const x of ws) dbWheel(g, x, y + 8, r);
}
ccDef('MULECART', 420, (g, v, f) => {
  ccSh(g, 1, 27, 30); ccL(g, (q) => ccCyl(q, 25, 1, 2, 14, CCT.wd)); ccL(g, (q) => dbCloth(q, 24, 2, 9, 6, DB_CL.blu, f, -1, ['.........', '....y....', '...yyy...', '..yywyy..', '...yyy...', '....y....'], { y: '#f6cc50', w: '#fff8dc' }));
  dbCrate(g, 3, 6, 10, 9); dbSack(g, 13, 9, 8, 7); ccL(g, (q) => { const T = ramp('#6a90b0'); dbBall(q, 23, 13, 3.4, 3, T); R(q, CCT.cl[3], 22, 10, 1, 6); });
  dbCart(g, 15, 27, [7, 22]);
}, 0);
CCD.MULECART.sn = true;
// 乘黃車：黃布篷圓鼓鼓，篷上一隻小小的乘黃
ccDef('COACH', 0, (g) => {
  const T = ramp('#e8b444'); ccSh(g, 0, 27, 32);
  ccL(g, (q) => { for (let y = 1; y < 18; y++) { const hw = y < 9 ? Math.round(Math.sqrt(1 - ((9 - y) / 8.6) ** 2) * 13) : 13; for (let i = -hw; i < hw; i++) { const k = i / 13 + (y - 9) / 16; R(q, T[k < -.95 ? 4 : k < -.35 ? 3 : k < .5 ? 2 : 1], 15 + i, y, 1, 1); } } for (const x of [6, 23]) R(q, T[1], x, 5, 1, 12); for (let x = 2; x < 28; x++) R(q, T[x % 4 < 2 ? 1 : 0], x, 17, 1, 1); });
  PX(g, ['b........', 'bb.....b.', '.bb.bb..b', 'bbbbbbbbb', 'bkbbbbbb.', '.bbbbbbb.', '..b.b.b.b', '..b.b.b.b'], { b: '#9a5a24', k: '#fff4d0' }, 10, 7);
  dbCart(g, 18, 27, [7, 22]);
}, 0);
ccDef('MCART', 420, (g, v, f) => {   // 軍需騾車：小騾子低頭拉車，耳朵一動一動
  const M = ramp('#8a6a54'); ccSh(g, 1, 23, 30);
  ccL(g, (q) => { for (const x of [3, 5, 9]) R(q, M[x === 5 ? 1 : 2], x, 17, 2, 6); });
  ccL(g, (q) => { dbBall(q, 7, 15, 5, 3.8, M); dbBall(q, 3.5, 11, 3, 3.4, M); R(q, M[4], 1, 12, 2, 2); R(q, M[2], 2, 5 + (f === 1 ? 1 : 0), 1, 4); R(q, M[3], 5, 5 + (f === 2 ? 1 : 0), 1, 4); for (let i = 0; i < 4; i++) R(q, '#3a2a2a', 6 + (i >> 1), 9 + i, 1, 2); }); R(g, OUT, 2, 10, 1, 1); R(g, '#d04a36', 6, 13, 1, 4);
  ccL(g, (q) => ccCyl(q, 28, 1, 1, 10, CCT.wd)); ccL(g, (q) => dbCloth(q, 27, 1, 5, 4, DB_CL.red, f, -1, [], {}));
  dbCrate(g, 13, 4, 7, 7, CCT.wd, '#d04a36'); dbSack(g, 20, 6, 7, 6); ccL(g, (q) => { ccPlank(q, 12, 11, 18, 6, CCT.wd, 5, 664); }); dbWheel(g, 21, 19, 5);
}, 0);
CCD.MCART.sn = true;
ccDef('DCART', 0, (g, v) => {
  ccSh(g, 1, 17, 30);
  if (!v) { const T = CCT.cl; ccL(g, (q) => { for (let y = 1; y < 11; y++) { const hw = y < 7 ? Math.round(Math.sqrt(1 - ((7 - y) / 6.6) ** 2) * 12) : 12; for (let i = -hw; i < hw; i++) R(q, T[i < -8 ? 4 : i < 1 ? 3 : i < 8 ? 2 : 1], 16 + i, y, 1, 1); } for (const x of [9, 16, 23]) R(q, T[1], x, 3, 1, 8); }); }
  else { dbCrate(g, 5, 4, 8, 7); dbCrate(g, 20, 5, 7, 6); dbCrate(g, 12, 1, 9, 9, ramp('#b07a48'), '#e8b848'); }
  ccL(g, (q) => { ccLog(q, 0, 11, 4, 2, CCT.wd); ccPlank(q, 3, 10, 26, 5, CCT.wd, 6, 665); R(q, CCT.wd[1], 3, 14, 26, 1); }); dbWheel(g, 9, 15, 4); dbWheel(g, 23, 15, 4);
}, 1);
ccDef('WJ_WAGON', 380, (g, v, f) => {   // 商隊的大車：高高的圓篷、尾巴一面小旗
  const T = v ? CCT.cl : ramp('#7a9ab8'); ccSh(g, 1, 25, 30);
  ccL(g, (q) => R(q, CCT.wd[2], 5, 0, 1, 6)); ccL(g, (q) => dbCloth(q, 6, 1, 6, 4, v ? DB_CL.red : DB_CL.blu, f, 1, [], {}));
  ccL(g, (q) => { for (let y = 2; y < 19; y++) { const hw = y < 9 ? Math.round(Math.sqrt(1 - ((9 - y) / 7.6) ** 2) * 12) : 12; for (let i = -hw; i < hw; i++) { const k = i / 12 + (y - 9) / 18; R(q, T[k < -.9 ? 4 : k < -.3 ? 3 : k < .5 ? 2 : 1], 15 + i, y, 1, 1); } } for (const x of [7, 14, 21]) R(q, T[1], x, 5, 1, 12); R(q, T[0], 3, 17, 24, 1); });
  ccL(g, (q) => ccArch(q, 11, 9, 8, 9, T[0])); ccL(g, (q) => { R(q, T[3], 11, 10, 2, 7); R(q, T[2], 17, 10, 2, 7); });
  ccL(g, (q) => { ccLog(q, 27, 19, 4, 2, CCT.wd); ccPlank(q, 2, 18, 26, 4, CCT.wd, 6, 666); }); dbWheel(g, 8, 23, 4); dbWheel(g, 22, 23, 4);
}, 0);
CCD.WJ_WAGON.sn = true;
// 草簷：一束一束的茅草，下緣參差
function dbThatch(q, x, y, w, h, s) {
  for (let i = 0; i < w; i++) { const n = h2(i + x, s, 667), T = CC_STRAW, L = h + (h2(i >> 1, s, 668) * 3 | 0); R(q, T[n < .25 ? 1 : n < .8 ? 2 : 3], x + i, y, 1, L); R(q, T[n > .5 ? 4 : 3], x + i, y, 1, 2); if (n < .5) R(q, T[1], x + i, y + (h >> 1), 1, 1); R(q, T[0], x + i, y + L - 1, 1, i % 3 ? 0 : 1); }
}
ccDef('HS_SHED', 340, (g, v, f) => {   // 鹽棚：葦牆前三袋圓圓的鹽，樁上一盞燈
  ccSh(g, 1, 23, 30); R(g, CC_STRAW[1], 2, 14, 28, 10); for (let i = 0; i < 24; i++) R(g, CC_STRAW[i % 3 ? 3 : 0], 3 + (i * 7) % 26, 15 + (i * 5) % 9, 2, 1);
  ccL(g, (q) => { for (let x = 2; x < 30; x++) R(q, CC_STRAW[x % 4 === 0 ? 0 : x % 4 === 1 ? 3 : 2], x, 4, 1, 11); R(q, CC_STRAW[1], 2, 9, 28, 1); }); R(g, 'rgba(30,20,40,.3)', 2, 4, 28, 3);
  ccL(g, (q) => { for (const x of [1, 29]) ccCyl(q, x, 2, 2, 22, CCT.wd); });
  dbSack(g, 8, 8, 9, 7, DB_CL.wht); dbSack(g, 3, 13, 9, 8, DB_CL.wht); dbSack(g, 12, 14, 9, 8, DB_CL.wht);
  ccL(g, (q) => { ccBox(q, 22, 18, 6, 5, CCT.wd); R(q, '#ffffff', 23, 17, 4, 1); });
  ccL(g, (q) => { R(q, CCT.ir[2], 25, 6, 3, 1); R(q, '#e8922e', 24, 7, 5, 6); R(q, ['#ffc64e', '#ffdc80', '#ffc64e', '#f8b840'][f], 25, 8, 3, 4); R(q, '#fff8d8', 26, 9 - (f === 1 ? 1 : 0), 1, 2); R(q, CCT.ir[1], 25, 13, 3, 1); });
  ccL(g, (q) => ccLog(q, 0, 1, 32, 3, CCT.wd));
}, 0);
// 驛站馬廄：一匹棗紅馬、一堆草料，後牆掛馬蹄鐵
ccDef('MT_STABLE', 520, (g, v, f) => {
  const W = CCT.wd; ccSh(g, 1, 28, 46);
  R(g, '#8a7444', 2, 6, 44, 23); for (let i = 0; i < 64; i++) R(g, i % 3 ? '#b89c58' : '#6e5a34', 3 + ((i * 13) % 41), 10 + ((i * 7) % 18), 2, 1);
  ccL(g, (q) => { ccPlank(q, 2, 3, 44, 9, CCT.dk, 5, 669); ccLog(q, 0, 1, 48, 3, W); }); PX(g, ['gg.gg', 'g...g', 'g...g', '.ggg.'], { g: '#c0c4cc' }, 34, 5);
  { const [c, q] = mkc(24, 21), nod = [0, 1, 0, 0][f]; mtSide(q, 0, 0, MT_C); g.drawImage(c, 0, 0, 8, 21, 6, 6 + nod, 8, 21); g.drawImage(c, 8, 0, 16, 21, 14, 6, 16, 21); }
  ccL(g, (q) => { for (let y = 0; y < 12; y++) { const hw = Math.round(Math.sqrt(1 - ((11 - y) / 12) ** 2) * 7); for (let i = -hw; i < hw; i++) { const n = h2(i + 9, y, 670); R(q, CC_STRAW[i + y < 1 ? 4 : i > 3 ? (n < .5 ? 1 : 2) : n < .3 ? 2 : 3], 37 + i, 15 + y, 1, 1); } } });
  ccL(g, (q) => { for (const x of [0, 45]) ccCyl(q, x, 2, 3, 28, W); }); ccL(g, (q) => { ccBox(q, 3, 24, 15, 5, W); }); for (let i = 0; i < 13; i++) R(g, i % 3 ? '#c8b060' : '#7f9a4a', 4 + i, 23 + (i * 7) % 2, 1, 2);
  ccL(g, (q) => { ccLog(q, 18, 26, 27, 2, W); });
}, 0);
// 破草棚：歪一邊的草簷、破布簾、滾倒的酒罐
ccDef('SHED', 0, (g) => {
  ccSh(g, 1, 25, 30); ccL(g, (q) => { ccPlank(q, 4, 20, 23, 5, CC_STRAW, 3, 671); R(q, CC_STRAW[4], 4, 20, 23, 1); R(q, DB_CL.red[1], 6, 21, 8, 3); R(q, DB_CL.red[2], 6, 21, 8, 1); });
  ccL(g, (q) => { ccCyl(q, 2, 5, 2, 20, CCT.wd); ccCyl(q, 27, 8, 2, 17, CCT.wd); dbLimb(q, [[4, 13], [9, 9]], 2, 1, CCT.wd); });
  ccL(g, (q) => { const T = ramp('#9a6a78'); for (let i = 0; i < 6; i++) R(q, T[i % 3 === 0 ? 3 : i % 3 === 1 ? 2 : 1], 8 + i, 8, 1, 9 + (i * 5) % 4); });
  ccL(g, (q) => { dbBall(q, 21, 21, 3.2, 3.6, ramp('#7a98a0')); R(q, '#d04a36', 20, 17, 3, 1); });
  ccL(g, (q) => { for (let i = 0; i < 32; i++) { const y = 2 + (i * .16 | 0), n = h2(i, 5, 672), L = 6 + (h2(i >> 1, 6, 672) * 4 | 0); if (i > 18 && i < 22) { R(q, CC_STRAW[1], i, y, 1, 2); continue; } R(q, CC_STRAW[n < .3 ? 1 : 2], i, y, 1, L); R(q, CC_STRAW[n > .4 ? 4 : 3], i, y, 1, 2); } });
}, 0);
// 守卡棚：草簷下一張虎面、一罈酒、插著三把刀
ccDef('QQ_SHED', 0, (g) => {
  ccSh(g, 2, 27, 28); R(g, '#2c2230', 3, 12, 26, 15); ccL(g, (q) => { for (const x of [2, 27]) ccCyl(q, x, 9, 3, 18, CCT.wd); });
  ccL(g, (q) => { dbBall(q, 10, 22, 4.4, 4.6, ramp('#b06a40')); R(q, '#e8785a', 8, 17, 5, 2); R(q, CCT.cl[3], 8, 19, 5, 1); }); R(g, '#fdf4dc', 9, 21, 3, 3); R(g, '#2a2630', 10, 22, 1, 1);
  for (const x of [17, 20, 23]) ccL(g, (q) => { R(q, CCT.ws[4], x, 13, 1, 7); R(q, CCT.ws[2], x + 1, 13, 1, 7); R(q, CCT.gd[2], x - 1 + 1, 20, 2, 1); R(q, CCT.wd[2], x, 21, 2, 5); }); ccL(g, (q) => R(q, CCT.rd[3], 16, 23, 10, 1));
  ccL(g, (q) => dbThatch(q, 1, 2, 30, 9, 1));
  ccL(g, (q) => PX(q, ['y.....y', 'yykykyy', 'ykyyyky', 'yyywyyy', '.wkkkw.'], { y: '#f0aa3c', k: '#2a2024', w: '#fff4dc' }, 12, 6));
}, 1);
// 當家的棚屋：圓草頂長兩隻虎耳，虎皮門簾
ccDef('QQ_HUT', 340, (g, v, f) => {
  const T = CC_STRAW; ccSh(g, 2, 37, 44);
  ccL(g, (q) => { ccPlank(q, 3, 15, 42, 22, CCT.wd, 5, 673); for (const y of [20, 33]) R(q, CCT.wd[0], 3, y, 42, 1); for (const x of [3, 42]) ccCyl(q, x, 14, 3, 23, CCT.dk); });
  ccL(g, (q) => { ccBox(q, 7, 22, 8, 7, CCT.dk); R(q, '#2c2230', 8, 23, 6, 5); R(q, CCT.dk[3], 10, 23, 1, 5); R(q, CCT.dk[3], 8, 25, 6, 1); });
  ccL(g, (q) => { ccArch(q, 17, 20, 14, 17, CCT.dk[2]); }); ccArch(g, 18, 21, 12, 16, '#1c1420');
  ccL(g, (q) => { for (let i = 0; i < 12; i++) { const L = 11 + ((i * 5) % 4); for (let j = i === 0 || i === 11 ? 2 : 0; j < L; j++) R(q, (j + (Math.sin(i * .9) * 2 | 0) + 9) % 5 < 2 ? '#3a2424' : i < 3 ? '#fcc868' : i > 8 ? '#c87e2c' : '#f0a840', 18 + i, 22 + j, 1, 1); } }, '#5a3420');
  ccL(g, (q) => { R(q, CCT.ir[1], 37, 19, 1, 3); R(q, '#e8922e', 35, 22, 5, 6); R(q, ['#ffc64e', '#ffdc80', '#ffc64e', '#f8b840'][f], 36, 23, 3, 4); R(q, '#fff8d8', 37, 24 - (f & 1), 1, 2); R(q, CCT.ir[1], 35, 28, 5, 1); });
  ccL(g, (q) => { for (let y = 0; y < 15; y++) { const hw = Math.round(Math.sqrt(1 - ((15 - y) / 17) ** 2) * 16 + 7); for (let i = -hw; i < hw; i++) { const k = i / hw, n = h2(i, y / 5 | 0, 674), r = y % 5; let t = k < -.5 ? 3 : k < .45 ? 2 : 1; if (r === 4 && n < .7) t = Math.max(0, t - 1); else if (r === 0) t = Math.min(4, t + 1); R(q, T[t], 24 + i, 3 + y, 1, 1); } } for (let i = -23; i < 23; i++) R(q, T[1 + (i & 1)], 24 + i, 18, 1, h2(i, 9, 674) * 3 | 0); });
  ccL(g, (q) => { for (const [x, d] of [[13, 1], [34, -1]]) for (let j = 0; j < 7; j++) { const w = 1 + (j * .6 | 0); for (let i = -w; i <= w; i++) R(q, Math.abs(i) < w - 1 ? '#e8a088' : T[i < 0 ? 3 : 1], x + i + (d * j >> 2), j + 1, 1, 1); } });
  ccL(g, (q) => { R(q, '#d04a36', 21, 3, 6, 3); R(q, '#f08466', 21, 3, 5, 1); R(q, '#fdf4dc', 23, 4, 2, 1); });
}, 1);
// 野壇：三層圓角石階，紅布、香爐、兩根布條竿
ccDef('DALTAR', 420, (g, v, f) => {
  ccSh(g, 2, 27, 24); for (const [x, d] of [[1, 1], [25, -1]]) { ccL(g, (q) => dbBamPost(q, x, 3, 24)); ccL(g, (q) => dbRib(q, x + (d > 0 ? 1 : -1), 3, 9, '#d04a36', f * Math.PI / 2 + x, 2, 1)); }
  for (const [x, y, w, h, s] of [[4, 19, 20, 8, 1], [6, 13, 16, 7, 2], [8, 9, 12, 5, 3]]) ccL(g, (q) => { ccBrick(q, x, y, w, h, CCT.st, 4, 6, 675 + s); R(q, CCT.st[4], x, y, w, 1); q.clearRect(x, y, 1, 1); q.clearRect(x + w - 1, y, 1, 1); });
  ccL(g, (q) => { const T = DB_CL.red; for (let i = 0; i < 10; i++) R(q, T[i % 4 === 0 ? 3 : i % 4 === 3 ? 1 : 2], 9 + i, 10, 1, 9 + (i > 2 && i < 7 ? 3 : i % 2)); R(q, T[4], 9, 10, 10, 1); R(q, '#f6cc50', 13, 15, 2, 2); });
  ccL(g, (q) => { ccBox(q, 10, 6, 8, 3, CCT.gd); R(q, CCT.gd[3], 9, 5, 1, 2); R(q, CCT.gd[2], 18, 5, 1, 2); R(q, CCT.gd[1], 11, 9, 1, 1); R(q, CCT.gd[1], 16, 9, 1, 1); });
  [11, 13, 15].forEach((x, i) => { R(g, '#c88a50', x + 1, 2, 1, 4); R(g, (f + i) % 4 < 2 ? '#ff8a3a' : '#ffe08a', x + 1, 2, 1, 1); }); R(g, 'rgba(236,236,240,.6)', 13 + (f >> 1), 0, 2, 1);
}, 1);
// 祭窟的石祭台：黑石、刻紋發微光、兩根燭、一隻瞇著眼的石獸頭
ccDef('JK_ALTAR', 380, (g, v, f) => {
  const T = CCT.bk, c = ['#7a3a8a', '#a050b0', '#7a3a8a', '#5a2a6a'][f]; ccSh(g, 1, 23, 30);
  ccL(g, (q) => { ccBrick(q, 3, 12, 26, 12, T, 6, 9, 679); ccBox(q, 1, 8, 30, 4, T); ccBox(q, 2, 21, 28, 3, T); });
  for (const x of [6, 21]) PX(g, ['.cc..', 'c..c.', 'c.cc.', 'c....', '.ccc.'], { c }, x, 14); R(g, c, 14, 13, 4, 1); R(g, c, 15, 14, 2, 5);
  for (const x of [4, 26]) { ccL(g, (q) => { R(q, '#fbf2da', x, 4, 2, 5); R(q, '#d8c49a', x + 1, 5, 1, 4); }); ccFire(g, x + 1, 4, 3, 4, f); }
  ccL(g, (q) => PX(q, ['ll......ll', '.lllllllm.', 'lllllllmmm', 'lkkllllkkm', '.llknnkmm.', '..lwllwm..'], { l: '#b8b0c4', m: '#8a8298', k: '#2a2230', n: '#6a6278', w: '#ffffff' }, 11, 3));
}, 0);
// 噴水池：圓石圈，中間一條胖鯉魚噴水
ccDef('FOUNTAIN', 260, (g, v, f) => {
  const S = CCT.st, B = ['#2c5f8e', '#3f86be', '#5aa8dc', '#a4d8f4', '#eafaff']; ccSh(g, 1, 35, 30);
  ccL(g, (q) => { for (let y = 0; y < 27; y++) for (let x = 0; x < 32; x++) { const dx = (x + .5 - 16) / 14.6, dy = (y + .5 - 11.5) / 11.4, d = Math.hypot(dx, dy); if (d < 1) R(q, S[dx + dy < -.5 ? 4 : dy > .3 ? 2 : 3], x, 9 + y, 1, 1); } for (let x = 1; x < 31; x++) { const dx = (x + .5 - 16) / 14.6, y = 20 + Math.round(Math.sqrt(Math.max(0, 1 - dx * dx)) * 11); R(q, S[(x + 2) % 6 === 0 ? 0 : dx < -.3 ? 2 : 1], x, y, 1, 4); } });
  for (let y = 0; y < 20; y++) for (let x = 0; x < 32; x++) { const dx = (x + .5 - 16) / 12, dy = (y + .5 - 10) / 8.8, d = Math.hypot(dx, dy); if (d < 1) R(g, dy < -.62 ? B[0] : Math.abs(d * 3.2 - f * .8 - .2) % 1.6 < .22 ? B[3] : dy < -.1 ? B[1] : B[2], x, 11 + y, 1, 1); }
  ccL(g, (q) => { ccBox(q, 11, 21, 10, 4, S); }); const O2 = ramp('#e8843c');
  ccL(g, (q) => { dbBall(q, 16, 15, 5, 6.4, O2); R(q, '#fff4e0', 15, 16, 4, 5); R(q, O2[2], 10, 15, 2, 3); R(q, O2[1], 20, 15, 2, 3); R(q, O2[3], 13, 8, 6, 2); R(q, '#7a3020', 15, 8, 2, 1); }); for (const x of [12, 18]) { R(g, '#ffffff', x, 11, 2, 2); R(g, OUT, x + (x < 15 ? 1 : 0), 12, 1, 1); }
  const h = [6, 7, 6, 5][f]; R(g, B[3], 15, 8 - h, 2, h); R(g, B[4], 15, 8 - h, 1, h - 1);
  for (const [x, y, k] of [[12, 2, 0], [10, 5, 1], [9, 9, 2], [9, 14, 3], [19, 2, 0], [21, 5, 1], [22, 9, 2], [22, 14, 3]]) { R(g, B[3], x, y + (f + k) % 2, 1, 3); if ((f + k) % 4 === 0) R(g, B[4], x, y + 1, 1, 2); }
}, 0);
// 挖開的墳：翻出來的圓土堆、插著鏟子
ccDef('GPIT', 0, (g, v) => {
  const E = ramp('#8a6248'), W = CCT.wd; ccL(g, (q) => { dbBall(q, 10, 8, 9.4, 6.6, E); for (const [x, y] of [[4, 6], [9, 3], [13, 7], [7, 9]]) { R(q, E[4], x, y, 2, 1); R(q, E[0], x + 1, y + 1, 2, 1); } });
  ccL(g, (q) => { R(q, W[3], 17, 1, 1, 9); R(q, W[1], 18, 1, 1, 9); R(q, W[2], 16, 0, 4, 1); ccBox(q, 15, 9, 6, 5, CCT.ws); });
  ccL(g, (q) => { ccBox(q, 2, 13, 18, 16, E); }); R(g, '#1c1218', 4, 15, 14, 13); R(g, E[0], 4, 15, 14, 3); R(g, '#3a2620', 4, 18, 1, 10);
  ccL(g, (q) => ccBox(q, 6, 18, 10, 9, W));
  if (v === 0) { R(g, W[0], 10, 19, 1, 8); R(g, W[4], 7, 19, 3, 1); for (const x of [7, 14]) R(g, CCT.gd[4], x, 21, 1, 1); R(g, CCT.gd[3], 10, 22, 2, 2); }
  else {
    R(g, '#140c12', 7, 19, 8, 7); ccL(g, (q) => { dbBall(q, 11, 21, 2.8, 2.4, CCT.bn); }); R(g, OUT, 9, 21, 1, 1); R(g, OUT, 12, 21, 1, 1); R(g, CCT.bn[2], 9, 24, 4, 1); R(g, CCT.bn[2], 10, 25, 2, 1);
    if (v === 1) ccL(g, (q) => ccBox(q, 1, 11, 9, 3, W)); else { ccL(g, (q) => ccBox(q, 1, 12, 4, 3, W)); ccL(g, (q) => ccBox(q, 7, 10, 4, 3, W)); }
  }
}, 1);

/* ---------- 西山：西北郊、窮奇、據點 ---------- */
ccDef('XB_STALL', 420, (g, v, f) => {
  ccSh(g, 1, 25, 30); ccL(g, (q) => { ccPosts(q, 2, 28, 7, 19, CCT.wd); dbShelf(q, 14, 32, 9, CCT.wd, 681); for (const x of [4, 25]) ccCyl(q, x, 22, 3, 4, CCT.dk); }); R(g, 'rgba(30,20,40,.3)', 4, 8, 24, 2);
  if (!v) { [['#f0cc60', 3], ['#8a9a4a', 12], ['#b06a48', 21]].forEach(([c, x]) => ccL(g, (q) => { const T = ramp(c); dbBall(q, x + 4, 13, 3.6, 3.2, T); R(q, CC_STRAW[2], x, 12, 8, 4); R(q, CC_STRAW[4], x, 12, 8, 1); for (let i = 1; i < 8; i += 2) R(q, CC_STRAW[1], x + i, 13, 1, 2); })); }
  else { for (const x of [3, 12]) ccL(g, (q) => { dbBall(q, x + 4, 12, 3.8, 4, DB_CL.wht); R(q, CC_STRAW[2], x, 12, 8, 4); R(q, CC_STRAW[4], x, 12, 8, 1); }); ccL(g, (q) => { R(q, CCT.wd[2], 21, 8, 7, 1); R(q, CCT.wd[1], 24, 8, 1, 7); R(q, CCT.gd[3], 20, 12, 3, 1); R(q, CCT.ir[3], 26, 11, 2, 3); }); }
  ccL(g, (q) => ccAwn(q, 0, 1, 32, v ? '#9ab0c0' : '#d08a48', '#f4e8cc', 4));
  if (!v) for (let i = 0; i < 6; i++) { const x = 5 + i * 4, w = (f + i) % 4 === 0 ? 1 : 0; R(g, '#e05a3a', x + w, 10, 2, 3); R(g, '#f8946c', x + w, 10, 1, 1); R(g, '#8ab85c', x, 9, 1, 1); }   // 一串串乾辣椒
}, 1);
// 鹽井：高架上一只轆轤轉，木桶上上下下
ccDef('XB_WELLFRAME', 420, (g, v, f) => {
  const W = CCT.wd, S = CCT.st; ccSh(g, 2, 41, 28); ccL(g, (q) => { ccPosts(q, 3, 27, 5, 32, W); for (let i = 0; i < 5; i++) { R(q, W[1], 5 + i, 11 - i, 1, 2); R(q, W[1], 26 - i, 11 - i, 1, 2); } ccLog(q, 1, 3, 30, 3, W); });
  ccL(g, (q) => { dbBall(q, 16, 34, 12, 6, S); R(q, S[2], 4, 34, 24, 4); ccBrick(q, 4, 36, 24, 5, S, 3, 6, 682); R(q, '#ffffff', 5, 34, 4, 1); R(q, '#ffffff', 21, 36, 4, 1); }); for (let y = 0; y < 7; y++) { const hw = [5, 7, 8, 8, 8, 7, 5][y]; R(g, y < 2 ? '#1c2832' : '#33505a', 16 - hw, 31 + y, hw * 2, 1); } R(g, '#9accc8', 11 + f, 35, 6, 1);
  R(g, CCT.cl[3], 15, 16, 1, 12); R(g, CCT.cl[1], 16, 16, 1, 12); const by = 23 + [0, 2, 4, 2][f];
  ccL(g, (q) => { ccBox(q, 13, by, 6, 6, W); R(q, CCT.ir[3], 13, by + 2, 6, 1); R(q, '#ffffff', 14, by, 4, 1); });
  ccL(g, (q) => { ccLog(q, 7, 10, 18, 7, W); for (let x = 10; x < 22; x++) R(q, CCT.cl[(x + f) % 3 === 0 ? 1 : 3], x, 10, 1, 7); R(q, W[1], 7, 9, 2, 9); R(q, W[1], 23, 9, 2, 9); });
  ccL(g, (q) => { const a = f * Math.PI / 2, x = 28 + Math.round(Math.cos(a) * 1), y = 13 + Math.round(Math.sin(a) * 4); R(q, CCT.ir[2], 25, 13, 4, 1); R(q, CCT.ir[3], x, Math.min(13, y), 1, Math.abs(y - 13) + 1); R(q, W[3], x, y, 2, 2); });
}, 1);
// 枯柳：胖胖的樹幹，垂枝慢慢擺
function dbWillow(g, v, f, B, L, snow) {
  ccSh(g, 5, g.canvas.height - 3, 18); const H = g.canvas.height, m = v ? 1 : 0, c = 13 + m;
  ccL(g, (q) => { dbLimb(q, [[c, 14], [c - (m ? -1 : 1), 24], [c, H - 4]], 6, 8, B); dbLimb(q, [[c - 2, 16], [c - 7, 9]], 4, 2, B); dbLimb(q, [[c + 2, 16], [c + 7, 8]], 4, 2, B); dbLimb(q, [[c - 3, H - 4], [c - 7, H - 2]], 3, 2, B); dbLimb(q, [[c + 3, H - 4], [c + 7, H - 2]], 3, 2, B); }); R(g, B[0], c - 1, 25, 3, 4); R(g, OUT, c, 26, 1, 2);
  if (!snow) ccL(g, (q) => dbCrown(q, 14, 10, 12, 8.6, L, 91 + v), L[0]);
  for (let i = 0; i < 9; i++) { const x = 2 + i * 3, y0 = 9 + Math.abs(i - 4) * (snow ? 0 : .8) | 0, len = 12 + (h2(i, v, 683) * 10 | 0); for (let j = 0; j < len; j++) { const d = Math.round(Math.sin(j * .28 - f * Math.PI / 2 + i * .7) * Math.min(1.2, j / 8)), X = Math.max(0, Math.min(26, x + d)); R(g, L[j > len - 3 ? 1 : (j + i) % 4 === 0 ? 4 : 2], X, y0 + j, 1, 1); if (j % 3 === 1) R(g, L[(j >> 1) % 2 ? 3 : 1], X + 1, y0 + j, 1, 1); } }
}
ccDef('XB_WILLOW', 480, (g, v, f) => { const B = ramp('#8a6e54'); dbWillow(g, v, f, B, [B[0], B[1], '#8a7450', '#b09a68', '#c8b47c'], 1); }, 0);
ccDef('ZD_WILLOW', 480, (g, v, f) => { const w = SEASON === 3; dbWillow(g, v, f, ramp('#8a6a4c'), w ? ['#5a4a42', '#6e5c4e', '#8a7458', '#a89070', '#c8b48c'] : SEASON === 2 ? ['#6e5a1e', '#94802c', '#bca440', '#dcc85c', '#f4e88c'] : ['#2f6238', '#458544', '#68a84c', '#94ca5c', '#c4e884'], w); }, 0);
for (const n of ['XB_WILLOW', 'ZD_WILLOW']) CCD[n].sn = true;
// 鬥雞的竹圈：圓的竹籬，沙地中間踩得光亮
ccDef('XS_RING', 300, (g, v, f) => {
  const P = (a, r) => [15.5 + Math.cos(a) * r, 16.5 + Math.sin(a) * r * .86]; ccSh(g, 2, 29, 28);
  ccL(g, (q) => { dbBall(q, 16, 17, 14, 12.4, ['#a8804a', '#b88e54', '#d0a868', '#d0a868', '#d0a868']); }); dbBall(g, 16, 17, 8, 6.6, ['#dcb878', '#dcb878', '#e4c488', '#e4c488', '#e4c488']); for (let i = 0; i < 12; i++) R(g, '#a8804a', 6 + (i * 7) % 20, 10 + (i * 5) % 15, 2, 1);
  const post = (i) => { const [x, y] = P(i / 22 * 6.2832, 13.4); ccL(g, (q) => { ccCyl(q, Math.round(x) - 1, Math.round(y) - 4, 3, 7, CC_BAM); R(q, CC_BAM[4], Math.round(x) - 1, Math.round(y) - 4, 3, 1); R(q, CCT.rd[2], Math.round(x) - 1, Math.round(y) - 1, 3, 1); }); };
  for (let i = 11; i < 22; i++) post(i);
  g.imageSmoothingEnabled = false;
  if (v) { const a = xsCockCv(XS_CKC[0], f & 1 ? 1 : 0), b = xsCockCv(XS_CKC[1], f & 1 ? 0 : 2), h = [0, 1, 0, 0][f], k = [0, 0, 0, 1][f]; g.drawImage(a, 3 + (f & 1), 10 - h, 13, 12); g.save(); g.translate(29 - (f & 1), 10 - k); g.scale(-1, 1); g.drawImage(b, 0, 0, 13, 12); g.restore(); }
  for (let i = 0; i < 11; i++) post(i);
}, 0);
// 烤架：大塊帶骨肉，火舌舔上來
ccDef('XS_SPIT', 260, (g, v, f) => {
  ccSh(g, 1, 21, 30); for (let i = 0; i < 6; i++) ccL(g, (q) => dbBall(q, 6 + i * 4, 20, 2.4, 2, CCT.st)); ccL(g, (q) => { ccLog(q, 8, 17, 16, 2, CCT.dk); }); ccFire(g, 12, 18, 8, 7, (f + 2) % 4); ccFire(g, 20, 18, 8, 7, (f + 1) % 4); ccFire(g, 16, 19, 10, 9, f);
  ccL(g, (q) => { for (const x of [2, 28]) { ccCyl(q, x, 4, 2, 18, CCT.wd); R(q, CCT.wd[3], x - 1, 2, 1, 3); R(q, CCT.wd[1], x + 2, 2, 1, 3); } }); ccL(g, (q) => { R(q, CCT.ws[3], 1, 4, 30, 1); R(q, CCT.ir[2], 30, 4, 1, 3); });
  ccL(g, (q) => { const T = ramp('#c06a38'), s = f >> 1; dbBall(q, 15, 6, 7, 4, T); for (let x = 10; x < 20; x += 3) R(q, T[0], x + s, 4, 1, 4); R(q, T[4], 11, 3, 4, 1); R(q, '#fdf4dc', 22, 5, 4, 2); R(q, '#fdf4dc', 25, 4, 2, 1); R(q, '#fdf4dc', 25, 7, 2, 1); });
  R(g, 'rgba(240,240,244,.5)', [12, 13, 13, 12][f], [1, 0, 0, 1][f], 1, 1); R(g, '#ffd070', 13 + f * 2, 11 + (f & 1), 1, 1);
}, 0);
// 窮奇圖騰柱：圓圓的虎臉、兩片小翅膀、一節節虎紋
ccDef('XS_TOTEM', 0, (g) => {
  const Y = ramp('#eaa238'), W = CCT.wd; ccSh(g, 2, 45, 12);
  ccL(g, (q) => { ccCyl(q, 4, 15, 8, 29, W); for (const y of [20, 29, 38]) { ccCyl(q, 4, y, 8, 4, Y); for (let x = 0; x < 8; x += 2) R(q, '#3a2424', 4 + x, y + (x % 4 ? 1 : 0), 1, 2); } for (const x of [5, 9]) R(q, W[0], x, 25, 1, 3); ccBox(q, 2, 43, 12, 4, CCT.st); });
  ccL(g, (q) => { for (const d of [0, 1]) for (let i = 0; i < 3; i++) R(q, Y[d ? 1 : 3], d ? 12 : 1 + i, 15 + i * 2, d ? 3 - i : 3 - i + 0, 2); });
  ccL(g, (q) => { dbBall(q, 8, 8, 6.6, 6.2, Y); for (const x of [1, 11]) { dbBall(q, x + 2, 3, 2, 2, Y); R(q, '#e88a78', x + 1, 3, 1, 1); } });
  PX(g, ['.....k.k.....', '.k....k....k.', '..kk.....kk..', '..wk.....wk..', '.....nn......', 'k...k..k....k', '...kwkkwk....', '....kkkk.....'], { k: '#2a2024', w: '#fff8dc', n: '#e06a5a' }, 2, 4);
}, 1);
// 獸骨寨門：兩根大腿骨當柱，中間一顆大獸頭骨
ccDef('XS_BGATE', 0, (g) => {
  const B = CCT.bn, W = CCT.wd; for (const x of [2, 48]) ccSh(g, x, 48, 14);
  for (const x of [4, 50]) ccL(g, (q) => { ccCyl(q, x, 12, 10, 34, B); for (const y of [9, 45]) { dbBall(q, x + 2, y, 3.8, 4, B); dbBall(q, x + 8, y, 3.8, 4, B); } for (const y of [22, 34]) { ccLog(q, x - 1, y, 12, 3, W); R(q, CCT.rd[2], x + 3, y + 3, 2, 3); } });
  ccL(g, (q) => { ccLog(q, 2, 11, 60, 5, W); for (const x of [18, 44]) R(q, CCT.rd[3], x, 11, 2, 5); });
  for (const [i, x] of [18, 22, 41, 45].entries()) ccL(g, (q) => { R(q, CCT.cl[1], x, 16, 1, 2); R(q, B[3], x - 1, 18, 2, 5 + (i % 2) * 2); R(q, B[1], x + 1, 18, 1, 4 + (i % 2) * 2); });
  ccL(g, (q) => { for (const d of [-1, 1]) dbLimb(q, [[32 + d * 7, 7], [32 + d * 13, 7], [32 + d * 16, 2]], 4, 2, B); dbBall(q, 32, 10, 9.4, 8.6, B); dbBall(q, 32, 18, 6, 4.6, B); });
  for (const x of [28, 36]) { dbBall(g, x, 11, 2.7, 2.7, [OUT, OUT, OUT, OUT, OUT]); R(g, '#f0a840', x - 1, 11, 1, 1); } R(g, OUT, 31, 15, 1, 2); R(g, OUT, 33, 15, 1, 2); for (let x = 28; x < 37; x += 2) R(g, B[0], x, 20, 1, 3); R(g, B[0], 27, 19, 10, 1);
}, 1);
ccDef('QQ3_MOUTH', 260, (g, v, f) => {   // 窮奇洞：洞口就是一張大虎嘴
  const T = ramp('#b08058'); ccL(g, (q) => { dbBall(q, 16, 21, 15.4, 17, T); q.clearRect(0, 34, 32, 4); R(q, T[2], 1, 24, 30, 9); R(q, T[1], 26, 24, 5, 9); for (const x of [4, 28]) dbBall(q, x, 7, 3.6, 4, T); for (const [x, y] of [[13, 6], [17, 6], [15, 8], [3, 15], [27, 15], [2, 20], [27, 20]]) R(q, T[0], x, y, 3, 1); });
  for (const x of [9, 20]) { ccL(g, (q) => { dbBall(q, x + 1.5, 13, 2.4, 2, ['#e8a030', '#f0b848', f === 3 ? '#fff0a8' : '#ffdc70', '#fff4c0', '#ffffff']); }); R(g, OUT, x + 1, 12, 1, 3); }
  ccL(g, (q) => ccArch(q, 6, 17, 20, 17, OUT)); ccArch(g, 7, 18, 18, 16, '#17101a'); for (const [x, h] of [[9, 5], [13, 3], [17, 3], [21, 5]]) for (let j = 0; j < h; j++) R(g, j ? '#fdf4dc' : '#fff', x + (j > 2 ? 0 : 0), 18 + (x === 9 || x === 21 ? 1 : 0) + j, j < h - 2 ? 2 : 1, 1);
  ccL(g, (q) => ccCyl(q, 28, 22, 2, 11, CCT.wd)); ccFire(g, 29, 22, 5, 8, f);
}, 1);
ccDef('QQ3_THRONE', 0, (g) => {   // 虎皮椅：高背、垂著一顆圓虎頭
  const Y = ramp('#f0aa40'), W = CCT.wd; ccSh(g, 3, 27, 26); ccL(g, (q) => { ccArch(q, 5, 1, 22, 26, W[2]); R(q, W[3], 5, 9, 2, 18); R(q, W[1], 25, 9, 2, 18); for (const x of [3, 25]) { ccBox(q, x, 13, 4, 14, W); dbBall(q, x + 2, 12, 2.6, 2.2, CCT.gd); } });
  ccL(g, (q) => { for (let y = 3; y < 26; y++) { const k = y < 7 ? 7 - y : 0; for (let x = 8 + k; x < 24 - k; x++) R(q, ((x + Math.round(Math.sin(y / 2.6) * 2)) % 5 < 2) ? '#3a2424' : Y[x < 11 ? 3 : x > 20 ? 1 : 2], x, y, 1, 1); } }, W[0]);
  ccL(g, (q) => { dbBall(q, 16, 19, 6, 5.4, Y); dbBall(q, 11, 14, 2, 2, Y); dbBall(q, 21, 14, 2, 2, Y); }); PX(g, ['....k.k....', '.kk.....kk.', '...........', '....nn.....', 'k..k..k...k', '...wkkw....'], { k: '#2a2024', n: '#e06a5a', w: '#ffffff' }, 11, 16);
}, 0);

/* ---------- 北山 ---------- */
ccDef('ZB_GCART', 0, (g) => {   // 糧車：五袋糧堆成小山，袋上落雪
  ccSh(g, 1, 21, 30); for (const [x, y] of [[9, 2], [15, 2], [4, 7], [11, 7], [18, 7]]) dbSack(g, x, y, 8, 7);
  ccL(g, (q) => { ccLog(q, 26, 14, 6, 2, CCT.wd); ccPlank(q, 2, 13, 25, 5, CCT.wd, 5, 701); R(q, CCT.wd[1], 2, 17, 25, 1); }); dbWheel(g, 8, 19, 4); dbWheel(g, 21, 19, 4); for (const [x, w] of [[10, 5], [17, 4], [5, 4], [20, 4]]) { R(g, '#f6fbfd', x, x > 9 && x < 18 ? 2 : 7, w, 1); }
}, 0);
ccDef('ZB_BLOCK', 0, (g) => {   // 路障：三根大圓木，斷面一圈圈年輪
  const W = CCT.wd; ccSh(g, 1, 19, 30); ccL(g, (q) => { for (const x of [3, 27]) { ccCyl(q, x, 3, 3, 16, CCT.dk); R(q, CCT.cl[3], x, 2, 2, 1); } });
  for (const [x, y, w] of [[7, 3, 17], [1, 9, 15], [16, 11, 15]]) { ccL(g, (q) => { ccLog(q, x, y, w, 7, W); dbBall(q, x + 1.5, y + 3.5, 2.6, 3.5, [W[1], W[3], W[4], W[4], W[4]]); R(q, W[1], x + 1, y + 2, 1, 3); }); for (let i = 3; i < w - 1; i++) if (h2(i, y, 702) < .85) R(g, '#f6fbfd', x + i, y, 1, h2(i, y, 703) < .4 ? 2 : 1); }
  ccL(g, (q) => { for (const x of [11, 20]) { R(q, CCT.cl[3], x, 4, 1, 13); R(q, CCT.cl[1], x + 1, 4, 1, 13); } });
}, 0);
ccDef('ZB_TUB', 420, (g, v, f) => {   // 熱水池：圓角木桶、白花花的熱氣、浮著一條布巾
  const W = CCT.wd; ccSh(g, 1, 18, 30);
  ccL(g, (q) => { for (let y = 0; y < 14; y++) { const k = [3, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 2][y]; for (let x = 1 + k; x < 31 - k; x++) R(q, y < 4 ? W[y === 0 ? 4 : 3] : x % 5 === 0 ? W[0] : W[x < 9 ? 3 : x < 23 ? 2 : 1], x, 4 + y, 1, 1); } for (const y of [10, 15]) ccBand(q, 1, y, 30, CCT.ir); });
  for (let y = 0; y < 5; y++) { const k = y === 0 || y === 4 ? 2 : 0; R(g, y === 0 ? '#3a7a94' : '#6ab4c8', 4 + k, 5 + y, 24 - k * 2, 1); } for (const [x, y, k] of [[7, 7, 0], [18, 6, 1], [22, 8, 2], [12, 8, 3]]) R(g, '#c4ecf0', x + ((f + k) % 4 > 1 ? 1 : 0), y, 4, 1);
  ccL(g, (q) => { R(q, '#ffffff', 13, 6 + (f === 1 ? 1 : 0), 5, 2); R(q, '#e8785a', 16, 6 + (f === 1 ? 1 : 0), 1, 2); });
  for (const [x, k] of [[6, 0], [14, 2], [23, 1]]) { const y = 3 - (f + k) % 4; R(g, 'rgba(246,250,252,.7)', x + ((f + k) % 4 > 1 ? 1 : 0), Math.max(0, y), 3, 2); }
}, 0);
// 雲杉：四層圓裙子，每層邊上一圈蓬蓬的雪
ccDef('DH_SPRUCE', 0, (g, v) => {
  const T = v ? ramp('#3a7a60') : ramp('#2f6e5c'); ccSh(g, 4, 33, 14); ccL(g, (q) => ccCyl(q, 9, 28, 4, 6, CCT.wd));
  [[20, 10, 11], [13, 8.4, 10], [7, 6.4, 9], [2, 4, 7]].forEach(([y0, r, h], n) => ccL(g, (q) => {
    for (let j = 0; j < h; j++) { const hw = Math.max(1, Math.round(r * Math.pow((j + 1.4) / h, .72))); for (let i = -hw; i < hw; i++) { const k = i / r; if (j === h - 1 && (i + n + 20) % 4 === 0) continue; R(q, T[k < -.45 ? 3 : k < .3 ? 2 : 1], 11 + i, y0 + j, 1, 1); if (j > h - 4 && (i + n + 21) % 4 === 0) R(q, T[0], 11 + i, y0 + j, 1, 1); } }
    for (let i = -Math.round(r) + 1; i < r - 1; i++) { const u = Math.abs(i) / r, y = y0 + Math.round(Math.pow(u, 1.4) * (h - 3.4)), n2 = h2(i, n, 704 + v); R(q, i < r * .3 ? '#ffffff' : '#dfeaf2', 11 + i, y, 1, 2 + (n2 * 2 | 0)); R(q, '#b4c8d8', 11 + i, y + 2 + (n2 * 2 | 0), 1, 1); }
  }));
  ccL(g, (q) => { dbBall(q, 11, 3, 2.2, 1.8, ['#c4d4e0', '#dfeaf2', '#ffffff', '#ffffff', '#ffffff']); });
}, 0);
ccDef('DH_BARE', 0, (g, v) => {   // 禿樹：圓頭的枝椏頂著一小團一小團的雪
  const B = ramp('#7a6a72'), X = (x) => v ? 21 - x : x, L = (q, p, a, b) => dbLimb(q, p.map(([x, y]) => [X(x), y]), a, b, B); ccSh(g, 4, 30, 14);
  ccL(g, (q) => { L(q, [[10, 15], [5, 11], [4, 6]], 3, 1); L(q, [[6, 11], [2, 10]], 1, 1); L(q, [[11, 14], [16, 10], [18, 5]], 3, 1); L(q, [[16, 10], [19, 10]], 1, 1); L(q, [[10, 14], [11, 4]], 3, 1); L(q, [[10, 12], [10, 30]], 4, 5, B); L(q, [[8, 29], [5, 30]], 2, 1); L(q, [[12, 29], [16, 30]], 2, 1); });
  R(g, B[0], X(10), 20, 1, 3); for (const [x, y, w] of [[3, 5, 3], [17, 4, 3], [10, 3, 3], [1, 9, 3], [18, 9, 3], [6, 11, 3], [13, 11, 3], [6, 29, 4], [12, 28, 3]]) { const x0 = v ? 22 - x - w : x; R(g, '#ffffff', x0, y, w, 1); R(g, '#d4e2ec', x0, y + 1, w, 1); if (w > 2) R(g, '#ffffff', x0 + (v ? 1 : 0), y - 1, 2, 1); }
}, 0);
ccDef('DH_CART', 0, (g) => {   // 埋了一半的車：雪堆裡露出車板和一只輪子
  ccSh(g, 1, 17, 30); ccL(g, (q) => { for (let i = 0; i < 24; i++) { const y = 5 + (i >> 3); R(q, CCT.wd[4], 3 + i, y, 1, 1); R(q, CCT.wd[i % 6 === 5 ? 0 : 2], 3 + i, y + 1, 1, 7); } ccCyl(q, 4, 1, 2, 6, CCT.wd); }); dbWheel(g, 21, 10, 6, .4);
  ccL(g, (q) => { for (const [x, y, r, s] of [[7, 16, 7, 4], [24, 16.5, 7, 3.4], [15, 16, 9, 3.6]]) dbBall(q, x, y, r, s, ['#a8c0d0', '#c8dae6', '#e4eef5', '#ffffff', '#ffffff']); R(q, '#e4eef5', 1, 17, 30, 1); }, '#7a94a8'); R(g, '#ffffff', 5, 5, 6, 1); R(g, '#ffffff', 13, 6, 4, 1);
}, 0);
// 龜蛇石雕：圓圓的烏龜趴在座上，小蛇從背後探頭
ccDef('FH_XW_STATUE', 0, (g) => {
  const S = ramp('#5e767c'), G = ramp('#5a9a7e'); ccSh(g, 1, 43, 30);
  ccL(g, (q) => { ccBrick(q, 2, 36, 28, 8, CCT.sl, 4, 8, 711); ccBox(q, 1, 34, 30, 3, CCT.sl); for (let x = 4; x < 28; x += 6) R(q, G[3], x, 39, 4, 1); });
  ccL(g, (q) => { dbLimb(q, [[27, 30], [29, 21], [24, 14], [17, 13], [14, 9], [16, 5]], 4, 4, G); for (const [x, y] of [[28, 26], [28, 20], [23, 14], [17, 13], [14, 9]]) R(q, G[4], x, y, 1, 1); });
  ccL(g, (q) => { for (const x of [7, 20]) { ccBox(q, x, 30, 5, 4, S); R(q, S[1], x + 2, 32, 1, 2); } }); ccL(g, (q) => { dbBall(q, 4.5, 26, 4.2, 4.2, S); R(q, S[2], 6, 27, 4, 4); });
  ccL(g, (q) => { dbBall(q, 16.5, 27, 10.6, 9, G); q.clearRect(0, 32, 32, 6); R(q, S[3], 7, 30, 19, 1); R(q, S[1], 7, 31, 19, 1); });
  for (const [x, y] of [[13, 20], [19, 21], [10, 25], [16, 25], [22, 26]]) { R(g, G[0], x - 2, y - 1, 5, 4); R(g, G[3], x - 1, y - 1, 3, 3); R(g, G[4], x - 1, y - 1, 2, 1); }
  R(g, OUT, 2, 25, 2, 2); R(g, '#ffffff', 2, 25, 1, 1); R(g, S[0], 1, 28, 4, 1);
  ccL(g, (q) => { dbBall(q, 17, 4.6, 4.6, 3.6, G); R(q, '#e0604a', 21, 6, 3, 1); R(q, '#e0604a', 23, 5, 1, 1); }); for (const x of [15, 18]) { R(g, '#fff4c0', x, 3, 2, 2); R(g, OUT, x + 1, 3, 1, 2); }
}, 1);
// 獸骨堆：最上面一顆長角的大頭骨，底下亂骨圓圓地堆著
ccDef('FH_HS_BONES', 0, (g) => {
  const B = CCT.bn, D = ramp('#a89a78'), bone = (x, y, x2, y2, T = B) => ccL(g, (q) => { dbLimb(q, [[x, y], [x2, y2]], 3, 3, T); for (const [a, b] of [[x, y], [x2, y2]]) { dbBall(q, a - 1, b - .5, 2, 2, T); dbBall(q, a + 1.4, b + 1, 2, 2, T); } });
  ccSh(g, 1, 35, 46); ccL(g, (q) => { dbBall(q, 24, 33, 22, 13, D); q.clearRect(0, 36, 48, 4); });
  bone(5, 33, 15, 29); bone(42, 33, 33, 29, D); bone(10, 26, 19, 32, D); bone(38, 26, 28, 33); bone(20, 34, 31, 34);
  for (const x of [4, 41]) ccL(g, (q) => dbBall(q, x, 34, 3, 2.4, B));
  ccL(g, (q) => { for (const d of [-1, 1]) dbLimb(q, [[24 + d * 7, 11], [24 + d * 13, 10], [24 + d * 17, 4]], 4, 1, B); }); ccL(g, (q) => { dbBall(q, 24, 14, 9.4, 8.6, B); dbBall(q, 24, 22, 6, 4.4, B); });
  for (const x of [20, 28]) { dbBall(g, x, 15, 2.6, 2.8, [OUT, OUT, OUT, OUT, OUT]); R(g, '#e8785a', x - 1, 15, 1, 1); } R(g, OUT, 23, 19, 1, 2); R(g, OUT, 25, 19, 1, 2); R(g, B[0], 19, 23, 10, 1); for (let x = 20; x < 29; x += 2) R(g, B[0], x, 23, 1, 3); R(g, B[0], 26, 7, 1, 3); R(g, B[0], 27, 9, 1, 2);
}, 1);
ccDef('FH_WHALE', 420, (g, v, f) => {   // 擱淺的鯨：圓滾滾、瞇著眼，尾巴還在輕輕拍
  const T = ramp('#5e86a4'), b = [0, 0, 1, 0][f]; ccSh(g, 1, 22, 44);
  ccL(g, (q) => { dbLimb(q, [[34, 18], [40, 16], [43, 12 - b]], 5, 3, T); dbBall(q, 41, 9 - b, 3, 2, T); dbBall(q, 45.4, 10 - b, 2.4, 2, T); });
  ccL(g, (q) => { dbBall(q, 19, 15, 18, 11, T); q.clearRect(0, 23, 48, 4); for (let x = 2; x < 32; x++) { const y = 17 + (x < 6 ? 1 : 0); R(q, x % 4 === 0 ? '#b8c8cc' : '#eef2ec', x, y, 1, 23 - y); } R(q, '#c8d4d4', 3, 22, 28, 1); });
  R(g, T[0], 2, 16, 13, 1); R(g, OUT, 10, 12, 3, 1); R(g, OUT, 9, 11, 1, 1); R(g, OUT, 13, 11, 1, 1); R(g, '#f0a0a0', 7, 14, 2, 1); ccL(g, (q) => dbLimb(q, [[21, 17], [25, 22]], 4, 3, T));
  for (const [x, y] of [[20, 8], [26, 10], [30, 14]]) R(g, T[4], x, y, 2, 1); if (f < 2) { R(g, '#c4ecf4', 17, 2 - f, 1, 3); R(g, '#c4ecf4', 15 - f, 1, 1, 1); R(g, '#c4ecf4', 19 + f, 1, 1, 1); }
}, 0);
CCD.FH_WHALE.sn = true;
ccDef('BS3_MOUTH', 0, (g) => {   // 百獸窟：木框門洞，上頭一張半狼半虎的臉
  const W = CCT.wd, S = ramp('#8a6a54'); ccL(g, (q) => { for (let y = 6; y < 40; y++) { const k = y < 12 ? Math.round((12 - y) * .8) : 0; R(q, S[1], k, y, 32 - k * 2, 1); } for (const [x, y] of [[3, 12], [26, 13], [1, 20], [28, 24], [2, 29]]) { R(q, S[3], x, y, 3, 1); R(q, S[0], x, y + 2, 4, 1); } });
  ccArch(g, 5, 13, 22, 27, OUT); ccArch(g, 6, 14, 20, 26, '#17101a'); ccL(g, (q) => { ccCyl(q, 4, 17, 4, 23, W); ccCyl(q, 24, 17, 4, 23, W); ccLog(q, 2, 13, 28, 5, W); });
  for (const x of [8, 13, 18, 23]) ccL(g, (q) => { R(q, CCT.bn[3], x, 17, 2, 4); R(q, CCT.bn[1], x + 1, 18, 1, 4); });
  const G = ramp('#8e98a8'), Y = ramp('#eaa03c'); ccL(g, (q) => { dbBall(q, 10, 3, 2.6, 3, G); dbBall(q, 22, 3, 2.6, 3, Y); dbBall(q, 16, 9, 8, 7, G); ccMask(q, (m) => dbBall(m, 16, 9, 8, 7, Y), (x) => x > 15); });
  PX(g, ['.........k..k.', '..........kk..', '.wk......kw...', '.ww......ww.k.', '.....nnn....k.', 'k....nnn...k..', '...kwk.kwk....'], { k: '#2a2024', w: '#fff8dc', n: '#3a2a30' }, 9, 5); R(g, '#fff4e0', 15, 2, 1, 7);
}, 1);
// 冰柱：圓滑的冰，裡頭凍著小氣泡
ccDef('HYN_PILLAR', 0, (g, v) => {
  const T = ['#5a9cc4', '#8cc4e0', '#b4e0f0', '#dcf4fc', '#ffffff']; ccSh(g, 1, 37, 14);
  ccL(g, (q) => { for (let y = 1; y < 37; y++) { const hw = 3.4 + Math.abs(Math.sin(y * .17 + v * 1.3)) * 2 + (y > 31 ? (y - 31) * .4 : 0) + (y < 4 ? (4 - y) * .6 : 0), a = Math.round(8 - hw), w = Math.round(hw * 2); for (let i = 0; i < w; i++) R(q, T[ccTone((i + .5) / w)], a + i, y, 1, 1); } }, '#3a6a94');
  for (const [x, y, r] of [[8, 9, 2], [6, 18, 1], [9, 24, 2], [7, 31, 1]]) { R(g, '#ffffff', x + v - 1, y, r, 1); R(g, '#7ab8d8', x + v - 1, y + 1, r, 1); }
}, 0);
ccDef('HYN_DAIS', 420, (g, v, f) => {   // 議事的冰台：圓背冰椅、兩盞冰燈一明一暗
  const T = ['#4a8cb8', '#7cbcdc', '#aadcf0', '#d8f2fb', '#ffffff']; ccSh(g, 1, 37, 46);
  for (const [x, y, w, h] of [[4, 24, 40, 6], [1, 29, 46, 8]]) ccL(g, (q) => { ccBox(q, x, y, w, h, T); R(q, T[3], x + 1, y + 1, w - 2, 1); for (let i = 5; i < w - 3; i += 8) { R(q, T[1], x + i, y + 3, 4, 1); } q.clearRect(x, y, 1, 1); q.clearRect(x + w - 1, y, 1, 1); }, '#2e5a84');
  ccL(g, (q) => { ccArch(q, 15, 3, 18, 22, T[2]); for (let y = 6; y < 25; y++) { R(q, T[3], 15, y, 2, 1); R(q, T[1], 31, y, 2, 1); } ccBox(q, 13, 16, 4, 9, T); ccBox(q, 31, 16, 4, 9, T); }, '#2e5a84'); ccArch(g, 18, 7, 12, 11, T[1]); R(g, '#e8eef4', 17, 18, 14, 4); R(g, '#ffffff', 17, 18, 13, 1); R(g, '#c0d0de', 17, 22, 14, 2);
  PX(g, ['..w..', 'w.w.w', '.www.', 'wwwww', '.www.', 'w.w.w', '..w..'], { w: '#ffffff' }, 21, 9);
  for (const [x, k] of [[8, 0], [39, 2]]) { const o = (f + k) % 4 < 2; ccL(g, (q) => { dbLimb(q, [[x, 23], [x, 18]], 2, 2, T); dbBall(q, x, 14, 3, 3.6, o ? ['#7cbcdc', '#aadcf0', '#e4faff', '#ffffff', '#ffffff'] : T); }, '#2e5a84'); }
}, 0);

/* ---------- 南山 ---------- */
// 朱雀柱：紅柱金箍，柱頂一隻胖朱雀拍翅膀
ccDef('NK_PHOENIX', 260, (g, v, f) => {
  const RD = ramp('#d0503a'), Y = CCT.gd, O2 = ramp('#ec7a34'), u = [0, 1, 2, 1][f]; ccSh(g, 2, 57, 20);
  ccL(g, (q) => { ccBox(q, 3, 46, 18, 4, CCT.st); ccBox(q, 1, 50, 22, 8, CCT.st); R(q, CCT.st[1], 3, 53, 18, 1); R(q, Y[3], 9, 53, 6, 2); ccCyl(q, 7, 20, 10, 26, RD); for (const y of [23, 32, 41]) { ccCyl(q, 7, y, 10, 3, Y); R(q, '#c2402e', 11, y + 1, 2, 1); } });
  ccL(g, (q) => { ccBox(q, 4, 17, 16, 3, Y); for (let x = 5; x < 20; x += 3) R(q, RD[2], x, 20, 2, 1); });
  ccL(g, (q) => { for (const d of [-1, 1]) for (let i = 0; i < 4; i++) dbLimb(q, [[12 + d * 4, 12], [12 + d * (6 + i), 8 + i - u], [12 + d * (9 + (i < 2 ? 1 : 0) - (i > 2 ? 1 : 0)), 2 + i * 3 - u + (u ? 1 : 0)]], 3, 1, i % 2 ? O2 : Y); });
  ccL(g, (q) => { dbBall(q, 12, 12, 5, 5.4, O2); dbBall(q, 12, 6, 3.6, 3.6, O2); R(q, '#ffdc78', 9, 12, 5, 3); R(q, Y[4], 11, 1, 1, 2); R(q, Y[3], 13, 1, 1, 2); }); R(g, OUT, 10, 5, 1, 2); R(g, OUT, 13, 5, 1, 2); R(g, '#ffe08a', 11, 7, 2, 2);
}, 1);
ccDef('NK_FIRECOL', 220, (g, v, f) => {   // 長明火柱：黑石柱嵌火紋，大銅盆裡一把大火
  const T = CCT.bk, Y = CCT.gd, e = ['#e87a34', '#f8a848', '#e87a34', '#d0602c'][f]; ccSh(g, 2, 61, 20);
  ccL(g, (q) => { ccBox(q, 3, 51, 18, 4, T); ccBox(q, 1, 55, 22, 7, T); for (const x of [4, 11, 18]) R(q, e, x, 58, 2, 2); ccCyl(q, 6, 27, 12, 24, T); });
  for (let y = 31; y < 48; y += 7) PX(g, ['..e..', '.ee..', '.eee.', 'ee.e.', '.eee.'], { e }, 10, y);
  ccFire(g, 12, 23, 19, 21, f); ccFire(g, 6, 23, 7, 9, (f + 1) % 4); ccFire(g, 18, 23, 7, 9, (f + 2) % 4);
  ccL(g, (q) => { for (let y = 0; y < 6; y++) { const hw = [11, 11, 10, 9, 8, 7][y]; for (let x = -hw; x < hw; x++) R(q, Y[y === 0 ? 4 : ccTone((x + hw + .5) / hw / 2)], 12 + x, 21 + y, 1, 1); } R(q, '#c2402e', 5, 23, 14, 1); });
}, 0);
// 金羽殘柱：一根豎著的大金羽，羽軸亮、羽片一節一節
ccDef('NH_PILLAR', 420, (g, v, f) => {
  const top = [3, 15, 8][v], T = ramp('#e0a838'), lean = v === 2 ? 1 : 0, cx = (y) => 7 + (lean ? Math.round((38 - y) / 8) : 0); ccSh(g, 2, 38, 12);
  ccL(g, (q) => { for (let y = top; y < 38; y++) { const u = (y - top) / (38 - top), w = Math.max(1, Math.round((v === 1 ? 2.4 : 0) + Math.pow(Math.sin(Math.min(1, u * 1.15 + .08) * Math.PI * .72), .7) * 5)); if (v === 1 && y === top) continue; const c = cx(y); for (let i = -w; i <= w; i++) { const n = (y + Math.abs(i)) % 4; if (Math.abs(i) === w && (y + 1) % 4 === 0) continue; R(q, T[i < 0 ? (n === 0 ? 2 : n === 1 ? 4 : 3) : n === 0 ? 0 : n === 1 ? 2 : 1], c + i, y, 1, 1); } R(q, '#fff2b8', c, y, 1, 1); } });
  if (v === 1) for (const [x, y] of [[5, 14], [8, 13], [10, 15]]) R(g, '#fff2b8', x, y, 1, 2);
  const y = top + 3 + ((f * 9) % 27); if (y < 36) { R(g, '#ffffff', cx(y), y, 1, 2); R(g, '#fff8d8', cx(y) - 1, y, 3, 1); } for (const [x, yy] of [[1, 36], [12, 36]]) { R(g, T[2], x, yy, 3, 1); R(g, T[4], x, yy - 1, 2, 1); }
}, 0);
CCD.NH_PILLAR.sn = true;
ccDef('YZU_CHECK', 360, (g, v, f) => {
  ccSh(g, 0, 27, 32); ccL(g, (q) => { for (const x of [1, 27]) { ccCyl(q, x, 13, 4, 12, CCT.wd); ccBox(q, x - 1, 24, 6, 4, CCT.st); dbBall(q, x + 2, 12, 2.6, 2.4, CCT.gd); } });
  ccL(g, (q) => { ccCyl(q, 8, 3, 2, 15, CCT.wd); R(q, CCT.gd[3], 8, 1, 2, 2); }); ccL(g, (q) => dbCloth(q, 10, 3, 11, 9, DB_CL.red, f, 1, dbRows(11, 9, 'bird', 0), DB_PAL));
  ccL(g, (q) => { for (let i = 0; i < 28; i++) { const T = (i / 4 | 0) % 2 ? DB_CL.wht : DB_CL.red; for (let j = 0; j < 4; j++) R(q, T[[4, 3, 2, 1][j]], 2 + i, 17 + j, 1, 1); } });
}, 1);
ccDef('YZU_CAKESTALL', 380, (g, v, f) => {   // 灰餅攤：炭火上的鐵板、一疊圓餅
  ccSh(g, 1, 21, 30); ccL(g, (q) => { for (const x of [3, 25]) ccCyl(q, x, 14, 4, 8, CCT.wd); dbShelf(q, 10, 32, 7, CCT.wd, 721); });
  ccL(g, (q) => { ccBox(q, 3, 6, 15, 5, CCT.ir); R(q, ['#f08038', '#f8b04c', '#f08038', '#d8602c'][f], 4, 9, 13, 1); }); for (const [x, k] of [[4, 0], [9, 1], [14, 2]]) ccL(g, (q) => { const y = k === f ? 3 : 4; R(q, '#f4d49a', x, y, 3, 1); R(q, '#dca860', x - 0, y + 1, 4, 2); R(q, '#a8703c', x + 1, y + 1, 1, 1); });
  ccL(g, (q) => { for (let i = 0; i < 4; i++) { R(q, '#f4d49a', 21, 9 - i * 2, 7, 1); R(q, '#c88c4c', 21, 10 - i * 2, 7, 1); } R(q, '#8a5a34', 23, 3, 3, 1); }); ccWisp(g, 10, 3, f);
}, 0);
CCD.YZU_CAKESTALL.sn = true;
ccDef('NK_CARGO', 0, (g, v) => {
  ccSh(g, 1, 31, 30); const S = '#e8b848';
  if (!v) { dbCrate(g, 1, 21, 10, 10, CCT.wd, S); dbCrate(g, 11, 21, 10, 10, CCT.wd, S); dbCrate(g, 21, 22, 10, 9, CCT.wd, S); dbCrate(g, 5, 11, 10, 10, ramp('#b07a48'), S); dbCrate(g, 16, 11, 11, 10, ramp('#b07a48'), S); dbCrate(g, 10, 2, 11, 9, CCT.wd, '#d04a36'); }
  else { dbCrate(g, 21, 21, 10, 10, CCT.wd, S); for (const [x, y] of [[1, 23], [11, 23], [6, 15]]) dbSack(g, x, y, 10, 8); dbCrate(g, 18, 11, 11, 10, ramp('#b07a48'), S); ccL(g, (q) => { const T = ramp('#5a90c8'); dbBall(q, 10, 9, 8, 4.4, T); R(q, S, 6, 5, 2, 8); R(q, S, 13, 5, 2, 8); R(q, '#fff0b0', 6, 5, 1, 4); }); }
}, 1);

/* ---------- 海內外 ---------- */
ccDef('ZY_STALL', 420, (g, v, f) => {
  ccSh(g, 1, 23, 30); ccL(g, (q) => { ccPosts(q, 2, 28, 6, 17, v ? CCT.dk : CCT.wd); dbShelf(q, 16, 32, 8, v ? CCT.dk : CCT.wd, 731); }); R(g, 'rgba(30,20,40,.3)', 4, 8, 24, 2);
  if (!v) { [['#8ad0e0', 3], ['#f08a68', 12], ['#8ad0e0', 21]].forEach(([c, x]) => ccL(g, (q) => { const T = ramp(c); for (let i = 0; i < 3; i++) { const X = x + i * 2, y = 10 + (i % 2); R(q, T[3], X, y, 4, 2); R(q, T[1], X, y + 2, 4, 1); R(q, OUT, X + 1, y, 1, 1); } R(q, CC_STRAW[4], x, 13, 8, 1); R(q, CC_STRAW[2], x, 14, 8, 2); })); }   // 三籃魚
  else { ccL(g, (q) => dbCrate(q, 4, 11, 8, 6, CCT.wd)); ccL(g, (q) => { dbBall(q, 17, 14, 3, 2.6, ramp('#9a70c0')); R(q, CCT.gd[3], 16, 11, 3, 1); }); ccL(g, (q) => { R(q, '#f4ead0', 24, 14, 2, 3); }); ccFire(g, 25, 14, 3, 4, f); }
  ccL(g, (q) => ccAwn(q, 0, 0, 32, v ? '#4a4460' : '#4a80b8', v ? '#6a6484' : '#f8f2e2', 4)); if (!v) for (let i = 0; i < 4; i++) if ((f + i) % 4 === 0) R(g, '#ffffff', 5 + i * 7, 2, 2, 1);
}, 1);
ccDef('ZY_GUI', 0, (g, v) => {   // 桂樹：圓圓的大樹冠，秋天開滿金桂
  const T = [['#1e4a30', '#2c6a3c', '#418c4a', '#64ac58', '#94cc70'], ['#204c2c', '#307038', '#4a9446', '#70b454', '#a0d26c'], ['#1c4834', '#286844', '#3c8a54', '#5caa64', '#8cc87c']][v], B = ramp('#8a6248'); ccSh(g, 6, 37, 20);
  ccL(g, (q) => { dbLimb(q, [[16, 22], [16, 36]], 5, 6, B); dbLimb(q, [[14, 35], [10, 37]], 2, 2, B); dbLimb(q, [[18, 35], [22, 37]], 2, 2, B); });
  ccL(g, (q) => { dbCrown(q, 8, 18, 6.6, 6, T, 101 + v); dbCrown(q, 24, 17, 6.6, 6.4, T, 104 + v); dbCrown(q, 16, 13, 13, 11.4, T, 107 + v); }, T[0]);
  const n = SEASON === 2 ? 34 : SEASON === 3 ? 0 : 8; for (let i = 0; i < n; i++) { const x = 5 + (h2(i, v, 3877) * 21 | 0), y = 4 + (h2(i, v, 3878) * 18 | 0); if (Math.hypot(x - 15, (y - 13) * 1.1) < 11) { R(g, '#e89a2c', x, y + 1, 2, 1); R(g, '#ffd860', x, y, 2, 1); } }
}, 1);
ccDef('ZY_CRANE', 420, (g, v, f) => {   // 吊貨架：滑輪吊著一網圓鼓鼓的貨
  const W = CCT.wd, d = [0, 1, 2, 1][f]; ccSh(g, 3, 41, 26); ccL(g, (q) => { for (const x of [4, 25]) { ccCyl(q, x, 7, 3, 31, W); ccBox(q, x - 1, 37, 5, 5, CCT.st); } for (let i = 0; i < 6; i++) { R(q, W[1], 7 + i, 13 - i, 1, 2); R(q, W[1], 24 - i, 13 - i, 1, 2); } ccLog(q, 2, 4, 28, 4, W); });
  dbWheel(g, 16, 12, 4, f * .39); R(g, CCT.cl[3], 15, 16, 1, 9 + d); R(g, CCT.cl[1], 16, 16, 1, 9 + d); R(g, CCT.cl[2], 19, 12, 1, 22);
  ccL(g, (q) => { dbBall(q, 16, 30 + d, 6.4, 5.4, ramp('#d08a50')); R(q, CCT.ir[3], 15, 23 + d, 2, 2); for (let y = 25 + d; y < 36 + d; y++) for (let x = 10; x < 23; x++) if (((x + y) % 4 === 0 || (x - y + 40) % 4 === 0) && Math.hypot((x + .5 - 16) / 6.4, (y + .5 - 30 - d) / 5.4) < 1) R(q, CCT.cl[x < 16 ? 4 : 2], x, y, 1, 1); });
}, 1);
// 海棕：彎彎的幹、七片大葉、兩顆椰子
ccDef('QG_PALM', 480, (g, v, f) => {
  const m = v ? -1 : 1, B = ramp('#b08458'), L = ['#1f5a3c', '#2f7e48', '#4aa454', '#78c462', '#b0e07c'], tx = 15 + m * 3, ty = 14; ccSh(g, 9, 41, 14);
  ccL(g, (q) => { dbLimb(q, [[15 - m, 41], [15 - m, 34], [15 + m, 24], [tx, ty]], 5, 3, B); for (let y = 18; y < 41; y += 4) R(q, B[0], 13 + Math.round(y < 24 ? m * 2 : y < 32 ? m : -m * .5), y, 4, 1); });
  const leaf = (a, len, k) => ccL(g, (q) => { for (let s = 0; s <= len; s++) { const u = s / len, w = (f + k) % 4 === 1 && u > .5 ? 1 : 0, x = Math.round(tx + Math.cos(a) * s), y = Math.round(ty + Math.sin(a) * s * .8 + u * u * 9) + w, h = Math.max(1, Math.round(Math.sin(Math.min(1, u * .85 + .12) * Math.PI) * 5)); R(q, L[2], x, y - 1, 1, h); R(q, L[s % 3 === 0 ? 4 : 3], x, y - 1, 1, 1); if (h > 2) R(q, L[s % 2 ? 0 : 1], x, y + h - 2, 1, 1); } }, '#1a3c34');
  [[-1.57, 9], [-2.7, 13], [-.45, 13], [-2.15, 12], [-1, 12], [3, 12], [.14, 12]].forEach(([a, n], k) => leaf(a, n, k));
  for (const x of [tx - 3, tx + 1]) ccL(g, (q) => dbBall(q, x + 1, ty + 4, 2.2, 2.2, B));
}, 0);
CCD.QG_PALM.sn = true;
ccDef('QG_CRANE', 420, (g, v, f) => {   // 機關臂：銅臂圓關節，吊著一只木箱上下
  const C = ramp('#cc8448'), s = [0, 1, 2, 1][f], tx = 23 + s, ty = 5 + s, cy = 15 + [0, 3, 6, 3][f]; ccSh(g, 1, 41, 18);
  ccL(g, (q) => { ccBox(q, 2, 34, 15, 8, CCT.ir); ccBox(q, 3, 31, 13, 4, CCT.ir); }); dbGear(g, 9, 37, 4, f, C);
  ccL(g, (q) => dbLimb(q, [[9, 31], [9, 17]], 4, 4, C)); ccL(g, (q) => dbLimb(q, [[9, 16], [16, 8], [tx, ty]], 4, 2, C)); for (const [x, y, r] of [[9, 16, 3.4], [tx, ty, 2.6]]) ccL(g, (q) => { dbBall(q, x, y, r, r, ramp('#58a898')); R(q, '#ffffff', x - 1, y - 1, 1, 1); });
  R(g, CCT.cl[3], tx, ty + 3, 1, cy - ty - 3); dbCrate(g, Math.min(22, tx - 4), cy, 9, 8, CCT.wd, '#e8b848');
}, 1);
// 齒輪：圓齒、銅轂，f 轉半齒
function dbGear(g, cx, cy, r, f, T, n = 8) {
  const a = f / 4 * Math.PI * 2 / n; ccL(g, (q) => { for (let i = 0; i < n; i++) { const t = a + i / n * Math.PI * 2, x = Math.round(cx - .5 + Math.cos(t) * r), y = Math.round(cy - .5 + Math.sin(t) * r); const b = r > 4 ? 2 : 1; R(q, T[x + y < cx + cy ? 3 : 1], x - (b > 1 && x >= cx ? 0 : b - 1), y - (b > 1 && y >= cy ? 0 : b - 1), b, b); } dbBall(q, cx, cy, r - (r > 4 ? 1.2 : .6), r - (r > 4 ? 1.2 : .6), T); });
  if (r > 3) { dbBall(g, cx, cy, r * .5, r * .5, [T[0], T[0], T[0], T[0], T[0]]); R(g, T[4], cx - 1, cy - 1, 1, 1); R(g, T[3], cx, cy, 1, 1); }
}
ccDef('QG_TOWER', 260, (g, v, f) => {   // 大齒輪柱：五只齒輪咬著轉，頂上一盞燈
  const C = ramp('#d08a4c'), P = ramp('#58a898'); ccSh(g, 2, 48, 28);
  ccL(g, (q) => { ccCyl(q, 12, 9, 8, 38, CCT.ir); for (const y of [14, 30, 45]) ccBand(q, 12, y, 8, CCT.gd); ccBox(q, 9, 46, 14, 4, CCT.st); });
  for (let i = 0; i < 5; i++) dbGear(g, i % 2 ? 23 : 9, 13 + i * 8, i % 2 ? 5 : 6, i % 2 ? 3 - f : f, i % 2 ? P : C, i % 2 ? 7 : 8);
  ccL(g, (q) => { ccBox(q, 11, 7, 10, 2, CCT.gd); dbBall(q, 16, 5, 4, 4, ['#e8983c', '#f8c050', f & 1 ? '#fff0b0' : '#ffe08c', '#fff8dc', '#ffffff']); R(q, CCT.gd[3], 15, 0, 2, 1); });
}, 1);
const dbFish = (q, x, y, c) => { const T = ramp(c); R(q, T[2], x, y, 5, 3); R(q, T[4], x + 1, y, 3, 1); R(q, T[1], x + 1, y + 2, 4, 1); R(q, T[2], x + 5, y + 1, 1, 1); R(q, T[3], x + 6, y, 1, 3); R(q, OUT, x + 1, y + 1, 1, 1); };
ccDef('HS2_FSTALL', 420, (g, v, f) => {   // 魚攤：冰上兩排魚、一盆貝，尾巴會拍一下
  ccSh(g, 1, 27, 30); ccL(g, (q) => { ccPosts(q, 2, 28, 8, 19, CCT.wd); dbShelf(q, 17, 32, 9, CCT.wd, 741); }); R(g, 'rgba(30,20,40,.3)', 4, 9, 24, 2);
  ccL(g, (q) => { R(q, '#dff2f8', 2, 14, 20, 4); R(q, '#a8d0e0', 2, 17, 20, 1); }); for (const [x, y, c, k] of [[3, 12, '#6a9ab8', 0], [12, 12, '#e8906a', 2], [7, 14, '#88b0a0', 1], [15, 14, '#6a9ab8', 3]]) ccL(g, (q) => dbFish(q, x, y - (f === k ? 1 : 0), c));
  ccL(g, (q) => { dbBall(q, 26, 13, 3, 2, ramp('#4e5a78')); R(q, '#a8b4d0', 25, 12, 1, 1); R(q, CCT.wd[3], 23, 14, 7, 1); R(q, CCT.wd[1], 23, 15, 7, 2); });
  ccL(g, (q) => ccAwn(q, 0, 2, 32, '#4a8a98', '#e8f0e4', 4));
}, 1);
ccDef('HS2_HSTALL', 380, (g, v, f) => {   // 藥攤：六只玻璃瓶，藥水顏色各不同、冒小泡
  ccSh(g, 1, 21, 30); ccL(g, (q) => { for (const x of [3, 25]) ccCyl(q, x, 16, 4, 5, CCT.dk); dbShelf(q, 11, 32, 8, ramp('#7a8a5a'), 742); });
  ['#68c0a0', '#e88aa0', '#88b8e8', '#f0c850', '#b088d8', '#98d060'].forEach((c, i) => { const x = 2 + i * 5; ccL(g, (q) => { const T = ramp(c); dbBall(q, x + 2, 9, 2.1, 2.4, T); R(q, '#e8f4f4', x + 1, 4, 2, 3); R(q, '#b07a4a', x + 1, 3, 2, 1); }); R(g, '#ffffff', x + 1, 8, 1, 1); if ((f + i) % 4 === 0) R(g, '#ffffff', x + 2, 5, 1, 1); });
  for (let i = 0; i < 5; i++) { R(g, '#4a6a3a', 5 + i * 5, 14, 3, 3); R(g, '#8ab85c', 5 + i * 5, 14, 2, 1); }
}, 1);
ccDef('HS2_YSTALL', 0, (g, v) => {   // 異國貨攤：貝簾／香料罐／一捲捲竹蓆
  const T = ramp(['#b8a8e0', '#e0b070', '#a880b8'][v]); ccSh(g, 1, 27, 30);
  ccL(g, (q) => { for (let i = 0; i < 28; i++) { const k = i % 6; R(q, T[k === 0 ? 3 : k === 5 ? 1 : 2], 2 + i, 17, 1, 8 + (k === 0 || k === 5 ? 0 : 1)); } R(q, T[4], 1, 16, 30, 1); R(q, T[3], 1, 17, 30, 1); for (let x = 4; x < 28; x += 6) R(q, CCT.gd[3], x, 22, 2, 1); });
  if (v === 0) { ccL(g, (q) => { ccPosts(q, 2, 28, 3, 13, CCT.wd); ccLog(q, 1, 2, 30, 2, CCT.wd); }); for (let i = 0; i < 6; i++) { const x = 6 + i * 4 - (i > 2 ? 1 : 0), L = 9 - Math.abs(i - 2.5) | 0; ccL(g, (q) => { for (let j = 0; j < L; j += 2) { R(q, ['#fff8f0', '#f0c0d0', '#c0dcf0'][(i + (j >> 1)) % 3], x, 4 + j, 2, 2); R(q, '#ffffff', x, 4 + j, 1, 1); } }, '#5a4a68'); } }
  else if (v === 1) ['#c86048', '#e8b040', '#8a5a3a', '#d87a50', '#a8a040'].forEach((c, i) => ccL(g, (q) => { const x = 2 + i * 6, C = ramp('#b87450'); dbBall(q, x + 2.5, 12, 2.6, 3.6, C); dbBall(q, x + 2.5, 8, 2.4, 1.8, ramp(c)); }));
  else for (const [x, y] of [[3, 11], [16, 11], [9, 6]]) ccL(g, (q) => { for (let i = 0; i < 13; i++) for (let j = 0; j < 5; j++) R(q, CC_STRAW[[4, 3, 2, 2, 1][j] - (i % 3 === 2 && j > 1 ? 1 : 0)], x + i, y + j, 1, 1); R(q, CCT.rd[3], x + 3, y, 1, 5); R(q, CCT.rd[3], x + 9, y, 1, 5); dbBall(q, x + .5, y + 2.5, 1.6, 2.5, [CC_STRAW[1], CC_STRAW[2], CC_STRAW[4], CC_STRAW[4], CC_STRAW[4]]); });
}, 1);
// 鬼市的船艙：掀開的圓艙口，貨在燈下亮晶晶
ccDef('HS2_HULK', 420, (g, v, f) => {
  const W = ramp('#8a5c44'); ccSh(g, 0, 28, 32); ccL(g, (q) => { for (let y = 0; y < 21; y++) { const k = y < 14 ? 0 : (y - 13) * (y - 13) * .16 | 0; for (let x = 1 + k; x < 31 - k; x++) R(q, W[y % 4 === 3 ? 0 : y % 4 === 0 ? 3 : x < 9 ? 2 : x > 23 ? 1 : 2], x, 8 + y, 1, 1); } R(q, W[4], 1, 8, 30, 1); });
  ccL(g, (q) => { ccLog(q, 3, 4, 26, 4, W); }); ccL(g, (q) => { for (let y = 0; y < 12; y++) { const k = y === 0 || y === 11 ? 1 : 0; R(q, '#2a1e30', 4 + k, 11 + y, 24 - k * 2, 1); } }); R(g, '#4a3250', 5, 20, 22, 2);
  ccL(g, (q) => { R(q, CCT.ir[1], 15, 10, 2, 2); dbBall(q, 16, 14, 2, 2.4, ['#e8983c', '#f8c050', f & 1 ? '#fff0b0' : '#ffe08c', '#fff8dc', '#ffffff']); });
  if (!v) { dbCrate(g, 5, 15, 7, 6, CCT.wd, '#e8b848'); ccL(g, (q) => { dbBall(q, 22, 18, 3, 3, ramp('#a060b0')); R(q, CCT.gd[3], 21, 14, 3, 1); }); ccL(g, (q) => { R(q, '#8ad0a0', 26, 15, 1, 5); R(q, '#58a878', 25, 17, 2, 4); }); }
  else { ccL(g, (q) => { dbBall(q, 8, 18, 3, 3, ramp('#58a0c0')); R(q, '#ffffff', 7, 16, 1, 1); }); ccL(g, (q) => { R(q, '#f4ead0', 11, 17, 3, 4); }); dbCrate(g, 20, 15, 7, 6, ramp('#c05a48'), '#e8b848'); }
  if ((f + v) % 4 === 1) R(g, '#ffffff', 24, 15, 1, 1); for (const x of [3, 13, 23]) { R(g, DB_MOSS[1], x, 26, 4, 1); R(g, DB_MOSS[2], x + 1, 26, 1, 1); }
}, 1);
// 擱淺的舊船：船殼破一個大圓洞，露出弓起的船肋
function dbHulk(q, W, y0, y1) { for (let x = 1; x < 31; x++) { const u = (x - 16) / 15, t = Math.round(y0 + u * u * -4 + 3), b = Math.round(y1 - Math.pow(Math.abs(u), 3) * 8); for (let y = t; y <= b; y++) R(q, W[y === t ? 4 : (y - y0) % 4 === 3 ? 0 : (y - y0) % 4 === 0 ? 3 : u > .4 ? 1 : 2], x, y, 1, 1); } }
ccDef('HS2_WRECK', 0, (g, v) => {
  const W = ramp('#8e765c'); ccSh(g, 2, 24, 28); if (v) ccL(g, (q) => dbLimb(q, [[22, 9], [26, 2]], 3, 2, W)); ccL(g, (q) => dbHulk(q, W, 6, 24));
  ccL(g, (q) => { for (let y = 0; y < 12; y++) { const hw = Math.round(Math.sqrt(1 - ((y - 5.5) / 6.4) ** 2) * 7); R(q, '#241a24', 14 - hw, 10 + y, hw * 2, 1); } }, W[0]); for (const x of [9, 13, 17]) ccL(g, (q) => dbLimb(q, [[x, 20], [x - 1, 15], [x + 1, 11]], 2, 1, CCT.bn));
  for (const [x, y, w] of [[3, 20, 5], [21, 21, 5], [9, 23, 6], [24, 14, 3]]) { R(g, DB_MOSS[1], x, y, w, 2); R(g, DB_MOSS[2], x, y, w - 2, 1); } for (const [x, y] of [[4, 14], [26, 18]]) { R(g, '#f4ead8', x, y, 2, 2); R(g, '#b8a898', x + 1, y + 1, 1, 1); }
}, 1);
ccDef('NSB_WRECK', 480, (g, v, f) => {   // 沉船：斷桅掛著破帆，漲潮時水一波一波
  const W = ramp('#9a7050'), w = [0, 1, 0, 0][f]; ccSh(g, 2, 23, 28); ccL(g, (q) => { ccCyl(q, 7, 1, 3, 11, W); }); ccL(g, (q) => { const T = DB_CL.crm; for (let i = 0; i < 9; i++) R(q, T[i < 3 ? 3 : i < 6 ? 2 : 1], 10 + i, 2 + (i > 5 ? w : 0), 1, 6 - (i * 5) % 3); });
  ccL(g, (q) => dbHulk(q, W, 7, 23)); ccL(g, (q) => { for (let y = 0; y < 8; y++) { const hw = Math.round(Math.sqrt(1 - ((y - 3.5) / 4.6) ** 2) * 5); R(q, '#241a24', 17 - hw, 12 + y, hw * 2, 1); } }, W[0]);
  for (const [x, y] of [[4, 17], [8, 20], [25, 16], [23, 20]]) { ccL(g, (q) => { R(q, '#f8f0e4', x, y, 2, 2); R(q, '#d8a0a0', x + 1, y + 1, 1, 1); }, '#6a5a60'); }
  if (v) { for (let x = 0; x < 32; x++) { const y = 17 + (Math.sin(x * .6 + f * Math.PI / 2) > .3 ? 0 : 1); R(g, 'rgba(58,124,180,.82)', x, y, 1, 26 - y); R(g, '#d8f0f8', x, y, 1, 1); } ccWake(g, 3, 21, 26, f); }
}, 0);
CCD.NSB_WRECK.sn = true;
ccDef('NSB_ALTAR', 380, (g, v, f) => {   // 祭海台：紅布、小豬頭、一條魚、三炷香
  const P = ramp('#f0a8a0'); ccSh(g, 1, 23, 30); ccL(g, (q) => { for (let i = 0; i < 30; i++) { const k = i % 6; R(q, DB_CL.red[k === 0 ? 3 : k === 5 ? 1 : 2], 1 + i, 13, 1, 8 + (k === 0 || k === 5 ? 0 : 1)); } R(q, DB_CL.red[4], 0, 11, 32, 1); R(q, DB_CL.red[3], 0, 12, 32, 1); for (let x = 1; x < 31; x += 2) R(q, CCT.gd[3], x, 18, 1, 1); }); PX(g, ['.y.y.y.', 'yyyyyyy', '.y.y.y.'], { y: '#f6cc50' }, 12, 14);
  ccL(g, (q) => { dbBall(q, 6, 8, 4.4, 4, P); R(q, P[1], 2, 3, 2, 2); R(q, P[1], 8, 3, 2, 2); }); R(g, OUT, 4, 7, 1, 1); R(g, OUT, 8, 7, 1, 1); R(g, '#d8787a', 5, 9, 3, 2); R(g, OUT, 5, 9, 1, 1); R(g, OUT, 7, 9, 1, 1);
  ccL(g, (q) => dbFish(q, 22, 8, '#78a8c0')); ccL(g, (q) => { ccBox(q, 12, 7, 8, 4, CCT.gd); R(q, CCT.gd[1], 13, 11, 1, 1); R(q, CCT.gd[1], 18, 11, 1, 1); });
  [13, 15, 17].forEach((x, i) => { R(g, '#b86a4a', x + 1, 2, 1, 5); R(g, (f + i) % 4 < 2 ? '#ff8a3a' : '#ffe08a', x + 1, 2, 1, 1); }); R(g, 'rgba(236,236,240,.6)', 14 + f, f & 1, 2, 1);
}, 1);
ccDef('NSB_AUCT', 0, (g) => {   // 拍賣台：藍絨布、金星屏、一把木槌
  const T = ramp('#4a78c0'), Y = CCT.gd; ccSh(g, 1, 27, 30);
  ccL(g, (q) => { ccArch(q, 9, 1, 14, 15, Y[2]); R(q, Y[4], 9, 7, 1, 8); }); ccArch(g, 10, 2, 12, 13, T[1]); PX(g, ['...y...', '..yyy..', 'yyywyyy', '.ywwwy.', '..yyy..', '.yy.yy.', '.y...y.'], { y: '#f6cc50', w: '#fff4c8' }, 13, 5);
  ccL(g, (q) => { for (const x of [3, 25]) ccCyl(q, x, 23, 4, 5, CCT.dk); for (let i = 0; i < 30; i++) { const k = i % 6; R(q, T[k === 0 ? 3 : k === 5 ? 1 : 2], 1 + i, 16, 1, 9 + (k === 0 || k === 5 ? 0 : 1)); } R(q, T[4], 0, 14, 32, 1); R(q, T[3], 0, 15, 32, 1); for (let x = 1; x < 31; x += 2) R(q, Y[3], x, 23, 1, 1); });
  ccL(g, (q) => { ccLog(q, 24, 10, 6, 3, CCT.wd); R(q, CCT.wd[2], 26, 13, 1, 2); });
}, 0);
// 船屋：黑瓦簷下一圈漩渦徽，兩扇暖窗、兩盞燈
ccDef('HST_CABIN', 480, (g, v, f) => {
  const W = ramp('#5e4e58'), Y = f & 1 ? '#ffd878' : '#f8c860'; ccSh(g, 2, 45, 60);
  ccL(g, (q) => { ccPlank(q, 4, 15, 56, 30, W, 6, 751); for (const x of [4, 24, 38, 57]) ccCyl(q, x, 14, 3, 31, CCT.dk); R(q, W[0], 4, 42, 56, 1); ccBox(q, 3, 43, 58, 3, CCT.sl); });
  for (const x of [11, 43]) { ccL(g, (q) => { ccBox(q, x, 21, 11, 12, CCT.wd); R(q, Y, x + 1, 22, 9, 10); R(q, '#fff4c8', x + 2, 23, 3, 3); R(q, CCT.wd[1], x + 5, 22, 1, 10); R(q, CCT.wd[1], x + 1, 27, 9, 1); R(q, CCT.wd[4], x - 1, 33, 13, 1); }); }
  ccL(g, (q) => { ccArch(q, 26, 22, 12, 23, CCT.wd[2]); }); ccArch(g, 27, 23, 10, 22, '#7a4a34'); for (const x of [29, 32, 34]) R(g, '#5a3428', x, 25, 1, 20); R(g, CCT.gd[4], 34, 34, 2, 2); R(g, Y, 28, 24, 8, 3); R(g, '#7a4a34', 31, 24, 2, 3);
  ccL(g, (q) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 62; x++) R(q, CCT.sl[y === 0 ? 4 : y > 5 ? (x % 4 < 2 ? 1 : 0) : x % 4 === 0 ? 1 : x % 4 === 1 ? 3 : 2], 1 + x, 7 + y, 1, 1); R(q, CCT.sl[3], 0, 5, 4, 3); R(q, CCT.sl[3], 60, 5, 4, 3); });
  for (const [x, k] of [[8, 0], [55, 2]]) ccL(g, (q) => { R(q, CCT.ir[1], x, 15, 1, 2); dbBall(q, x + .5, 19, 2.6, 2.8, ['#e07a34', '#f0a040', (f + k) % 4 < 2 ? '#ffe08c' : '#f8c860', '#fff4c8', '#ffffff']); });
  ccL(g, (q) => { dbBall(q, 32, 8, 7.4, 7.4, CCT.gd); dbBall(q, 32, 8, 6.2, 6.2, ['#24222e', '#24222e', '#2e2c3a', '#343240', '#484656']); }); PX(g, DB_EMB.eye, DB_PAL, 28, 4);
}, 1);
ccDef('ZD_DOLE', 380, (g, v, f) => {   // 施粥桌：一鍋粥冒熱氣、一疊碗、一把勺
  ccSh(g, 1, 19, 30); ccL(g, (q) => { for (const x of [3, 25]) ccCyl(q, x, 15, 4, 5, CCT.wd); dbShelf(q, 10, 32, 7, CCT.wd, 752); });
  ccL(g, (q) => { for (let y = 0; y < 6; y++) { const hw = [7, 7, 7, 6, 5, 4][y]; for (let x = -hw; x < hw; x++) R(q, CCT.ir[y === 0 ? 4 : ccTone((x + hw + .5) / hw / 2)], 10 + x, 6 + y, 1, 1); } R(q, '#fbf2da', 5, 5, 10, 2); dbLimb(q, [[14, 6], [17, 1]], 1, 1, CCT.wd); }); ccWisp(g, 8, 4, f);
  for (const x of [20, 26]) ccL(g, (q) => { for (let i = 0; i < (x > 22 ? 2 : 3); i++) { R(q, '#ffffff', x, 9 - i * 2, 5, 1); R(q, '#90b0d0', x, 10 - i * 2, 5, 1); } });
}, 1);
// 長夜的大火：圓木搭的火堆；燒弱了（v 1）只剩矮矮的火
ccDef('BSX_FIRE', 200, (g, v, f) => {
  ccSh(g, 2, 33, 28); for (let i = 0; i < 7; i++) ccL(g, (q) => dbBall(q, 4 + i * 4, 32 - (i % 2), 2.6, 2.2, CCT.st));
  ccL(g, (q) => { dbLimb(q, [[5, 30], [20, 23]], 4, 4, CCT.wd); dbLimb(q, [[27, 30], [12, 23]], 4, 4, CCT.wd); });
  if (v) { ccFire(g, 16, 28, 15, 10, f); ccFire(g, 9, 29, 6, 5, (f + 1) % 4); } else { ccFire(g, 16, 29, 24, 26, f); ccFire(g, 7, 29, 8, 12, (f + 1) % 4); ccFire(g, 25, 29, 8, 11, (f + 2) % 4); for (let i = 0; i < 4; i++) R(g, '#ffe08a', 5 + i * 7 + (f & 1), 2 + (i * 5 + (3 - f) * 2) % 9, 1, 1); }
  ccL(g, (q) => { ccLog(q, 4, 29, 24, 3, CCT.wd); dbBall(q, 5, 30.5, 1.6, 2, [CCT.wd[1], CCT.wd[3], CCT.wd[4], CCT.wd[4], CCT.wd[4]]); });
}, 0);
ccDef('BSX_LAMPS', 420, (g, v, f) => {   // 冰燈陣：八盞圓冰燈輪流亮
  const lamp = (x, y, on) => { R(g, 'rgba(40,70,110,.3)', x - 2, y + 3, 5, 1); ccL(g, (q) => { dbBall(q, x + .5, y, 2.7, 2.9, on ? ['#6ab8dc', '#9cdcf4', '#e4faff', '#ffffff', '#ffffff'] : ['#4a88b0', '#74b0d0', '#a4d4e8', '#cceaf4', '#ffffff']); R(q, '#ffd878', x, y, 1, 2); }, '#2e5a84'); };
  for (const i of [6, 5, 7, 4, 0, 3, 1, 2]) { const a = i / 8 * 6.283; lamp(16 + Math.round(Math.cos(a) * 11.4), 12 + Math.round(Math.sin(a) * 7.4), (i + f) % 4 < 2); if (i === 4 && v) lamp(16, 11, 1); }
}, 0);
// 泊著的大船：圓船身，三道捲起來的帆，桅頂一面小旗
ccDef('HS2_MAST', 450, (g, v, f) => {
  const b = CC_BOB[f], mx = v ? 13 : 17; R(g, 'rgba(14,40,60,.28)', 3, 60, 26, 2);
  ccL(g, (q) => ccHull(q, 1, 30, 49 + b, 5, 8, ramp(v ? '#6a5462' : '#8e6242'), ramp('#b08458'), 1)); for (let x = 6; x < 27; x += 5) R(g, CCT.gd[3], x, 56 + b, 2, 1); ccWake(g, 3, 61, 26, f);
  for (let i = 0; i < 9; i++) { R(g, '#5e4a34', mx - 2 - i, 30 + i * 2 + b, 1, 2); R(g, '#5e4a34', mx + 3 + i, 30 + i * 2 + b, 1, 2); }
  ccL(g, (q) => ccCyl(q, mx, 4 + b, 3, 46, CCT.wd)); for (const [y, w] of [[10, 14], [19, 18], [28, 20]]) ccL(g, (q) => ccFurl(q, mx + 1 - (w >> 1), y + b, w + 1));
  ccL(g, (q) => dbCloth(q, mx + 3, 2 + b, 8, 5, v ? DB_CL.blk : DB_CL.blu, f, 1, [], {})); ccL(g, (q) => dbCrate(q, v ? 20 : 5, 45 + b, 6, 5, CCT.wd));
}, 1);
// 霧宮：三層翹角的紅樓浮在粉色的霧裡，門裡透著光
ccDef('WG3_GATE', 520, (g, v, f) => {
  const W = ramp('#a03c54'), D = ramp('#6a3a58');
  const eave = (cy, hw) => ccL(g, (q) => { for (let x = -hw; x <= hw; x++) { const k = Math.abs(x) / hw, y = cy - Math.round(Math.pow(k, 3) * 4); R(q, D[4], 16 + x - (x > 0 ? 1 : 0), y, 1, 1); R(q, D[x % 3 === 0 ? 1 : x < 0 ? 3 : 2], 16 + x - (x > 0 ? 1 : 0), y + 1, 1, 3); } });
  ccL(g, (q) => { R(q, CCT.gd[3], 15, 2, 2, 7); R(q, CCT.gd[4], 14, 4, 3, 2); ccPlank(q, 11, 10, 10, 9, W, 5, 761); }); eave(8, 9); ccL(g, (q) => ccPlank(q, 8, 24, 16, 10, W, 4, 762)); eave(22, 12); ccL(g, (q) => { ccPlank(q, 4, 40, 24, 15, W, 6, 763); for (const x of [4, 25]) ccCyl(q, x, 39, 3, 16, CCT.rd); }); eave(38, 15);
  const L = f & 1 ? '#ffe0b0' : '#ffd098'; for (const [x, y] of [[13, 13], [17, 13], [10, 28], [15, 28], [20, 28]]) { R(g, W[0], x - 1, y - 1, 4, 5); R(g, L, x, y, 2, 3); }
  ccL(g, (q) => ccArch(q, 10, 43, 12, 13, CCT.gd[2])); ccArch(g, 11, 44, 10, 12, '#f0909c'); ccArch(g, 13, 47, 6, 9, L);
  for (const [cx, y, r, k] of [[6, 53, 4.6, 0], [2, 54, 3, 0], [26, 53, 4.6, 2], [29, 54, 3, 2], [16, 55, 4, 1], [5, 34, 3.6, 3], [25, 18, 3.6, 1]]) { const d = [0, 1, 2, 1][(f + k) % 4]; for (let j = -3; j <= 2; j++) { const w = Math.round(Math.sqrt(Math.max(0, 1 - (j / 3.4) ** 2)) * r); R(g, j < -1 ? 'rgba(255,214,224,.8)' : 'rgba(240,170,190,.72)', cx - w + d - 1, y + j, w * 2, 1); } }
}, 0);
CCD.WG3_GATE.sn = true;

/* ---------- V2-7F 掃尾：洞口、長桌、台子、旗與各區剩下的大件 ---------- */
// 32 寬的長桌：圓角桌面、四腳；front 畫在桌面下（桌圍），桌面占 y…y+7
function efTable(g, y, by, W, front) {
  ccSh(g, 1, by, 30);
  ccL(g, (q) => { for (const x of [3, 27]) ddLeg(q, x, y + 5, by - y - 4, W); if (front) front(q); else R(q, W[1], 5, y + 6, 22, 2); ddTop(q, 1, y, 30, 7, W); R(q, W[4], 2, y, 28, 1); });
}
// 桌圍：一幅布，下緣一道一道的弧
const efSkirt = (q, x, y, w, h, T, trim) => { for (let i = 0; i < w; i++) { const k = i % 6; R(q, T[k === 0 ? 1 : k < 3 ? 3 : 2], x + i, y, 1, h - (k === 0 || k === 5 ? 1 : 0)); if (trim) R(q, trim, x + i, y + h - 2 - (k === 0 || k === 5 ? 1 : 0), 1, 1); } };
// 洞口（從裡往外看）：一圈圓石、外頭的天光、遠山、一條亮的路；sky [上、下]、hill [遠、近]、way 路
function efExit(g, T, sky, hill, way) {
  const H = g.canvas.height;
  ccL(g, (q) => { for (const [x, y] of [[4, H - 3], [28, H - 3], [3.6, H - 10], [28.4, H - 10], [6, H - 17], [26, H - 17]]) ddBall(q, x, y, 4.4, 4.6, T); for (const [x, y] of [[11, 4.6], [21, 4.6], [16, 3.8]]) ddBall(q, x, y, 5, 4, T); R(q, T[1], 7, 6, 18, H - 6); });
  ccArch(g, 6, 5, 20, H - 5, T[0]); ccArch(g, 7, 6, 18, H - 6, sky[0]);
  R(g, sky[1], 7, 13, 18, H - 13); for (let x = 7; x < 25; x++) { const a = Math.round(3 + Math.sin(x * .55) * 1.6), b = Math.round(1.5 + Math.sin(x * .8 + 2) * 1.2); R(g, hill[0], x, H - 9 - a, 1, a + 9); R(g, hill[1], x, H - 7 - b, 1, b + 7); }
  for (let j = 0; j < 7; j++) { const w = 2 + j * 2; R(g, way, 16 - w / 2, H - 7 + j, w, 1); } R(g, '#ffe27a', 13, H - 2, 6, 1); R(g, '#fff6d0', 14, H - 3, 4, 1);
}
const EF_BLK = ['#17151f', '#26242e', '#363440', '#4c4a58', '#6e6c7c'], EF_WHT = ['#8a96a0', '#b8c4c8', '#dde6e4', '#f2f6f4', '#ffffff'];
// 紙張、瓶罐這些擺在桌上的小東西
const efBook = (q, x, y, w, n, T) => { for (let i = 0; i < n; i++) { const X = x + (i % 2), Y = y - i * 2; R(q, T[i % 2 ? 2 : 3], X, Y, w, 2); R(q, CCT.cl[4], X + w - 1, Y, 1, 1); R(q, T[0], X, Y + 1, w, 1); } };
const efSkull = (g, x, y) => { ccL(g, (q) => { ddBall(q, x + 4, y + 3, 4.2, 3.6, CCT.bn); R(q, CCT.bn[3], x + 2, y + 6, 4, 2); }); for (const k of [1, 5]) { R(g, OUT, x + k, y + 2, 2, 3); R(g, '#6a5048', x + k, y + 4, 2, 1); } R(g, OUT, x + 4, y + 5, 1, 1); R(g, CCT.bn[1], x + 3, y + 7, 1, 1); };

ccDef('DESCORT', 220, (g, v, f) => {   // 翻倒的鏢車：輪子空轉、箱子摔開、紅旗歪著
  ccSh(g, 1, 19, 30); dbWheel(g, 10, 6, 6, f * Math.PI / 8);
  ccL(g, (q) => { ddBox(q, 1, 9, 20, 9, CCT.wd); R(q, CCT.wd[3], 2, 10, 18, 2); for (const y of [12, 15]) R(q, CCT.wd[0], 2, y, 18, 1); for (const x of [5, 15]) { R(q, CCT.ir[3], x, 9, 2, 9); R(q, CCT.ir[4], x, 9, 1, 3); } });
  ccL(g, (q) => { for (let i = 0; i < 8; i++) R(q, CCT.wd[3], 19 + i, 7 - (i >> 1), 1, 2); }); ccL(g, (q) => { const d = f & 1; R(q, CCT.rd[3], 25, 1 + d, 6, 3); R(q, CCT.rd[2], 25, 4 + d, 5, 2); R(q, CCT.rd[1], 25, 6 + d, 3, 1); R(q, CCT.gd[4], 27, 2 + d, 2, 2); });
  ccL(g, (q) => { ddBox(q, 22, 9, 9, 4, CCT.dk); }); ccL(g, (q) => { ddBox(q, 21, 13, 10, 6, CCT.wd); R(q, CCT.gd[3], 25, 14, 2, 3); }); R(g, '#2a1c1e', 22, 12, 8, 1); for (const x of [22, 25, 28]) { R(g, CCT.ws[3], x, 11, 2, 2); R(g, '#ffffff', x, 11, 1, 1); }
  ccL(g, (q) => { ddBox(q, 9, 17, 9, 3, CCT.rd); R(q, CCT.rd[4], 10, 17, 6, 1); ddBall(q, 18.5, 18.5, 1.8, 1.8, CCT.rd); }); for (const [x, y] of [[3, 20], [24, 20], [6, 19]]) { R(g, CCT.gd[4], x, y, 2, 1); R(g, CCT.gd[1], x, y + 1, 2, 1); }
}, 1);
ccDef('FL_SSCALE', 480, (g, v, f) => {   // 開秤的鹽台：大桿秤、一盤白鹽、三袋鹽
  ccSh(g, 0, 31, 32); const d = [0, 1, 0, -1][f];
  ccL(g, (q) => { for (const x of [3, 17]) ccCyl(q, x, 3, 2, 21, CCT.wd); ccLog(q, 1, 1, 20, 3, CCT.wd); });
  ccL(g, (q) => { ccBox(q, 1, 22, 30, 9, CCT.wd); ccPlank(q, 1, 24, 30, 7, CCT.wd, 6, 91); R(q, CCT.wd[4], 1, 22, 30, 1); });
  R(g, CCT.ir[3], 10, 4, 1, 3); ccL(g, (q) => { for (let i = 0; i < 18; i++) R(q, CCT.gd[i < 6 ? 4 : 3], 2 + i, 7 + Math.round((i - 9) * d * .1), 1, 1); });
  ccL(g, (q) => { R(q, CCT.ir[3], 16, 9 - (d > 0 ? 0 : 1) + 1, 1, 1); ddPot(q, 17, 10 + (d > 0 ? 1 : 0), [2, 4, 4, 4], CCT.ir); });
  for (const x of [3, 9]) R(g, CCT.ir[2], x, 8, 1, 8); ccL(g, (q) => { ddBall(q, 6.5, 15 - (d > 0 ? 1 : 0), 3.6, 3, EF_WHT); ddPot(q, 6.5, 16 - (d > 0 ? 1 : 0), [10, 8, 4], CCT.gd); });
  ccL(g, (q) => { ddSack(q, 22, 23, 7, 8, CCT.cl); ddSack(q, 28, 23, 6, 7, CCT.cl); }); ccL(g, (q) => ddSack(q, 25, 15, 7, 7, CCT.cl)); for (const [x, y] of [[21, 18], [24, 10]]) { R(g, '#ffffff', x, y, 2, 2); R(g, CCT.ic[2], x + 1, y + 1, 1, 1); }
  ccL(g, (q) => ddPaper(q, 11, 18, 7, 5, 1));
});
ccDef('M2_FLAG', 260, (g, v, f) => {   // 比箭的風旗：桿子固定，紅布照風向與風力伸長
  const { lv, d } = m2WindOf(v), T = DB_CL.red; dbPole(g, 7, 9, 38, CCT.wd, 0);
  ccL(g, (q) => {
    if (!lv) { for (let j = 0; j < 11; j++) { const w = j < 9 ? 4 : 11 - j, s = j > 4 && f === 1 ? 1 : 0; for (let i = 0; i < w; i++) R(q, T[i < 1 ? 3 : i < 3 ? 2 : 1], 9 + i + s, 11 + j, 1, 1); } }
    else if (d[1] === 0) { const w = 1 + lv * 2; dbCloth(q, d[0] > 0 ? 9 : 6, 11 + (lv < 2 ? 1 : 0), w, 7, T, f, d[0], [], {}); }
    else { const h = (d[1] < 0 ? 3 : 6) + lv * 2; for (let j = 0; j < h; j++) { const s = j > 2 ? Math.round(Math.sin(j * .7 - f * Math.PI / 2) * .8) : 0, y = d[1] < 0 ? 11 - j : 11 + j; for (let i = 0; i < (j === h - 1 ? 3 : 5); i++) R(q, T[s > 0 ? 3 : s < 0 ? 1 : 2], 9 + i + Math.max(0, s), y, 1, 1); } }
  });
  const [ex, ey] = !lv ? [10, 14] : d[1] === 0 ? [d[0] > 0 ? (lv < 2 ? 9 : 11) : lv < 2 ? 4 : 3, 13] : d[1] < 0 ? [11, 8] : [11, 14]; R(g, CCT.gd[4], ex, ey, 2, 2); R(g, '#fff6d0', ex, ey, 1, 1);
});
ccDef('ZX_DESK', 0, (g) => {   // 大案：烏木、紅桌圍、令箭筒、印匣、公文
  efTable(g, 8, 18, DDT.dl, (q) => efSkirt(q, 5, 14, 22, 5, CCT.rd, CCT.gd[3]));
  ccL(g, (q) => { for (const [x, c] of [[5, 3], [7, 1], [9, 3]]) { R(q, c > 2 ? DB_CL.red[3] : CCT.cl[4], x, c > 2 ? 0 : 1, 1, 5); } ddPot(q, 7.5, 4, [6, 6, 6, 6, 6], DDT.wb); R(q, CCT.gd[3], 5, 6, 5, 1); });
  ccL(g, (q) => { ddBox(q, 13, 5, 7, 5, CCT.gd); R(q, CCT.gd[4], 14, 5, 5, 1); R(q, CCT.gd[0], 13, 7, 7, 1); R(q, CCT.rd[2], 16, 7, 1, 2); }); ccL(g, (q) => { ddPaper(q, 22, 5, 7, 6, 1); });
});
ccDef('KL_VIEW', 420, (g, v, f) => {   // 望台石：圓圓的大石、鑿出三級踏腳、插一面小紅旗
  ccSh(g, 1, 19, 30); const T = ramp('#9a9088');
  ccL(g, (q) => { ddBall(q, 7, 15, 6.5, 5, T); ddBall(q, 25, 15.5, 6, 4.6, T); ddBall(q, 16, 12.6, 11, 7.4, T); R(q, T[4], 9, 7, 13, 1); R(q, T[3], 8, 8, 16, 2); R(q, T[1], 8, 10, 16, 1); });
  for (const [x, y] of [[11, 13], [13, 16]]) { R(g, T[4], x, y, 7, 1); R(g, T[0], x, y + 1, 7, 1); } R(g, '#6cae62', 4, 12, 3, 1); R(g, '#4a7a4a', 5, 13, 3, 1); R(g, '#6cae62', 25, 12, 2, 1);
  ccL(g, (q) => { ccCyl(q, 22, 1, 2, 9, CCT.wd); dbCloth(q, 24, 1, 6, 5, DB_CL.red, f, 1, [], {}); });
});
/* 屍傀門：黑漆、白紙、一點紅；白面具是記號 */
const efMask = (g, x, y) => PX(g, ['..oooooooo..', '.owwwwwwwwo.', 'owwwwwwwwwso', 'owkkwwwwkkso', 'owkkwwwwkkso', 'owwwwwwwwwso', 'orrwwwwwwrro', 'owrwrwwrwrso', '.owwrrrrwso.', '..owwwwsso..', '...oooooo...'], { o: OUT, w: '#fbf6ea', s: '#d4ccc4', k: '#2a2233', r: '#d8483a' }, x, y);
ccDef('YZH_EXIT', 0, (g) => {   // 大門：兩扇黑漆門、金釘、門環，門楣上一張白面具，門縫透進光
  const T = EF_BLK; R(g, OUT, 0, 0, 32, 40); ccBox(g, 1, 1, 30, 12, T); R(g, T[0], 1, 13, 30, 2);
  for (const x of [2, 17]) { ccBox(g, x, 15, 13, 24, T); for (const X of [3, 9]) for (const y of [18, 22, 34]) { R(g, CCT.gd[2], x + X - 1, y, 2, 2); R(g, CCT.gd[4], x + X - 1, y, 1, 1); } }
  for (const x of [10, 18]) { ccL(g, (q) => { R(q, CCT.gd[3], x, 26, 4, 1); R(q, CCT.gd[2], x, 27, 1, 3); R(q, CCT.gd[1], x + 3, 27, 1, 3); R(q, CCT.gd[2], x + 1, 30, 2, 1); }); }
  R(g, '#fff0b0', 15, 15, 2, 24); R(g, '#ffd870', 15, 15, 1, 24); R(g, '#ffe27a', 13, 37, 6, 2); R(g, '#fff6d0', 14, 37, 4, 1); efMask(g, 10, 1);
});
ccDef('YZH_ALTAR', 300, (g, v, f) => {   // 家人牌位：七塊白牌位站一排，兩支白燭，桌圍上一張小面具
  ccSh(g, 1, 28, 30); const T = EF_BLK;
  for (const i of [0, 6, 1, 5, 2, 4, 3]) { const x = 4 + i * 3.6 | 0, h = 11 - Math.abs(i - 3) * 1.4 | 0; ccL(g, (q) => { ddBox(q, x, 13 - h, 4, h + 2, DB_CL.wht); }); R(g, '#4a4252', x + 1, 15 - h, 1, 2); R(g, '#4a4252', x + 1, 18 - h, 1, 1); }
  ccL(g, (q) => { ddBox(q, 1, 14, 30, 4, T); efSkirt(q, 2, 18, 28, 10, T, DB_CL.red[3]); }); R(g, T[4], 2, 14, 27, 1);
  PX(g, ['.wwwwww.', 'wkkwwkkw', 'wwwwwwww', 'rwrwwrwr', '.wwrrww.'], { w: '#fbf6ea', k: OUT, r: '#d8483a' }, 12, 20);
  for (const x of [1, 29]) ddWick(g, x, 9, 5, f);
});
ccDef('YZH_SEAT', 0, (g) => {   // 太師椅：圓背、捲扶手、白緞墊
  ccSh(g, 5, 26, 22); const W = DDT.dl;
  ccL(g, (q) => { ddBox(q, 7, 1, 18, 16, W, 3); R(q, W[4], 10, 1, 12, 1); ddBox(q, 10, 4, 12, 8, EF_BLK, 2); }); ccL(g, (q) => { for (const [x, y, w] of [[12, 7, 3], [17, 7, 3], [15, 6, 2], [14, 9, 4]]) R(q, '#f0eadc', x, y, w, 1); }, EF_BLK[2]);
  ccL(g, (q) => { for (const x of [6, 23]) ddLeg(q, x + (x > 9 ? 1 : 0), 17, 10, W); ddBox(q, 7, 21, 18, 4, W); });
  ccL(g, (q) => { ddBox(q, 8, 14, 16, 8, DB_CL.wht, 2); R(q, '#ffffff', 10, 15, 10, 2); R(q, DB_CL.wht[1], 9, 19, 14, 1); }); R(g, '#d8483a', 15, 17, 2, 2);
  for (const x of [3, 24]) ccL(g, (q) => { ddBox(q, x, 12, 5, 4, W); R(q, W[4], x + 1, 12, 3, 1); R(q, W[3], x + 1, 16, 2, 6); R(q, W[1], x + 3, 16, 1, 6); });
});
ccDef('YZH_STITCH', 0, (g) => {   // 石台：白布平平蓋著，旁邊針線與一盆藥水
  ccSh(g, 1, 20, 30); ccL(g, (q) => { ddBox(q, 2, 9, 28, 11, CCT.st, 2); R(q, CCT.st[4], 4, 9, 24, 1); R(q, CCT.st[1], 3, 16, 26, 1); });
  ccL(g, (q) => { ddBox(q, 2, 5, 23, 9, DB_CL.wht, 2); R(q, '#ffffff', 4, 6, 17, 2); R(q, DB_CL.wht[1], 4, 11, 20, 1); for (const x of [5, 10, 16, 21]) R(q, DB_CL.wht[1], x, 13, 2, 2); });
  ccL(g, (q) => { ddPot(q, 28, 4, [6, 6, 4, 4], DDT.cu); }); R(g, '#5ab4a0', 26, 4, 4, 1); ccL(g, (q) => { ddBall(q, 27.5, 13, 1.8, 1.8, EF_BLK); }); R(g, '#e4ecf2', 23, 17, 5, 1); R(g, '#4a4252', 22, 16, 1, 1);
});
ccDef('YZH_CRAFT', 0, (g) => {   // 紙紮案：糊到一半的紙馬、竹架、一張面具
  efTable(g, 9, 20, DDT.dl); const T = DB_CL.wht;
  ccL(g, (q) => { ddBall(q, 8, 6, 4.4, 2.8, T); ddBall(q, 4.2, 3, 2.4, 2, T); R(q, T[2], 4, 4, 3, 3); for (const x of [5, 7, 10]) R(q, T[1], x, 8, 1, 3); R(q, T[3], 5, 0, 1, 2); }); R(g, OUT, 3, 2, 1, 1); R(g, '#e88a90', 4, 4, 1, 1); R(g, '#d8483a', 7, 4, 3, 3); R(g, '#f6cc50', 8, 5, 1, 1);
  ccL(g, (q) => { for (const x of [14, 18]) R(q, CC_STRAW[3], x, 1, 1, 9); for (const y of [2, 6]) R(q, CC_STRAW[4], 13, y, 7, 1); });
  PX(g, ['.oooooo.', 'owwwwwwo', 'owkwwkwo', 'orwwwwro', 'owwrrwwo', '.oooooo.'], { o: OUT, w: '#fbf6ea', k: OUT, r: '#e2705e' }, 22, 4); R(g, '#d8483a', 14, 11, 3, 1); R(g, '#4a86c0', 17, 11, 2, 1);
});
/* 北山 */
ccDef('ZB_SAND', 0, (g) => {   // 沙盤：木框裡一道冰牆、三座小烽燧、兩面小旗
  ccSh(g, 1, 18, 30); const W = CCT.wd;
  ccL(g, (q) => { for (const x of [3, 27]) ddLeg(q, x, 14, 5, W); ddBox(q, 1, 2, 30, 14, W); R(q, W[0], 2, 15, 28, 1); }); R(g, CCT.cl[1], 3, 4, 26, 9); R(g, CCT.cl[2], 3, 5, 26, 8); for (const [x, y, w] of [[5, 11, 6], [15, 12, 8], [23, 10, 4]]) R(g, CCT.cl[3], x, y, w, 1);
  ccL(g, (q) => { for (let x = 3; x < 29; x++) { const h = 3 + (x % 5 < 3 ? 1 : 0); R(q, CCT.ic[2], x, 7 - h, 1, h); R(q, '#ffffff', x, 7 - h, 1, 1); R(q, CCT.ic[1], x, 6, 1, 1); } }, '#4a6a88');
  for (const x of [6, 15, 24]) { ccL(g, (q) => { ddBox(q, x, 3, 3, 5, CCT.sl, 0); }); R(g, '#f8b03c', x + 1, 2, 1, 1); R(g, '#e8662a', x + 1, 3, 1, 1); }
  for (const [x, y, c] of [[11, 8, '#d8483a'], [20, 9, '#4a86c0']]) { R(g, OUT, x, y - 1, 1, 4); R(g, c, x + 1, y - 1, 3, 2); }
});
ccDef('HYN_RIFT', 320, (g, v, f) => {   // 裂口：黑縫鑲一圈冰，三根木樁拉黃繩，底下幽幽一點光
  ccL(g, (q) => { for (let x = 2; x < 46; x++) { const w = Math.round(6 - Math.abs(x - 24) * .2 + Math.sin(x * .8) * 1.1); if (w > 0) { R(q, CCT.ic[4], x, 11 - w, 1, w * 2 + 2); R(q, CCT.ic[2], x, 12 + w - 2, 1, 2); } } }, '#5a86a8');
  for (let x = 3; x < 45; x++) { const w = Math.round(4.4 - Math.abs(x - 24) * .18 + Math.sin(x * .8) * 1.1); if (w > 0) { R(g, '#141a2c', x, 12 - w, 1, w * 2); R(g, '#28406a', x, 12 - w, 1, 1); } }
  const e = f === 2 ? 0 : 1; for (const x of [20, 27]) { R(g, '#6ac8e8', x, 11, 2, 1 + e); R(g, '#d8f6ff', x, 11, 1, 1); } R(g, '#3a78a8', 12 + f, 13, 2, 1); R(g, '#3a78a8', 36 - f, 11, 2, 1);
  ccL(g, (q) => { for (const x of [5, 23, 41]) { ccCyl(q, x, 2, 3, 15, CCT.wd); R(q, '#ffffff', x, 1, 3, 2); } }); for (let x = 8; x < 41; x++) if (x < 23 || x > 25) { const y = 4 + Math.round(Math.abs(Math.sin((x - 7) / 18 * Math.PI)) * 3); R(g, OUT, x, y + 1, 1, 1); R(g, '#f0cc60', x, y, 1, 1); }
  for (const [x, y] of [[14, 8], [33, 8]]) { R(g, '#d8483a', x, y, 2, 3); }
});
ccDef('HYN_DEN', 0, (g) => {   // 雪窩：鼓鼓的雪堆，一個圓洞，洞口兩隻眼睛
  R(g, 'rgba(40,60,90,.22)', 2, 18, 28, 2); const T = ['#8aa6c4', '#b8cede', '#dbe8f0', '#f2f8fb', '#ffffff'];
  ccL(g, (q) => { ddBall(q, 7, 14, 6.5, 4.6, T); ddBall(q, 25, 14, 6.4, 4.6, T); ddBall(q, 16, 10.5, 11, 8.6, T); }, '#7090b0');
  ccL(g, (q) => { ddBall(q, 16, 14, 5.4, 4.6, ['#1c2438', '#1c2438', '#28324a', '#28324a', '#28324a']); }, '#8aa6c4'); for (const x of [13, 17]) { R(g, '#ffe27a', x, 13, 2, 2); R(g, OUT, x + 1, 13, 1, 2); } R(g, '#ffffff', 10, 4, 6, 1); for (const [x, y] of [[4, 17], [27, 17], [22, 18]]) R(g, '#c8d8e6', x, y, 2, 1);
});
ccDef('HYN_SLED', 0, (g) => {   // 扣下的鯨脂橇：三隻封箱、骨頭滑板、蓋著雪
  ccSh(g, 1, 20, 29); ccL(g, (q) => { for (const y of [18]) { R(q, CCT.bn[3], 3, y, 27, 2); R(q, CCT.bn[1], 4, y + 1, 26, 1); R(q, CCT.bn[4], 1, y - 3, 2, 3); R(q, CCT.bn[3], 2, y - 1, 2, 2); } ccLog(q, 3, 15, 26, 2, CCT.wd); });
  for (const x of [4, 12, 20]) { dbCrate(g, x, 6, 8, 9, CCT.wd); R(g, '#3a7ab0', x + 2, 9, 4, 4); R(g, '#bfe4f6', x + 3, 10, 2, 2); } ccL(g, (q) => { for (let x = 4; x < 28; x++) R(q, CC_SNW[3], x, 4 + (h2(x, 1, 91) < .3 ? 1 : 0), 1, 3); }, '#8aa0b4'); R(g, '#d8483a', 11, 11, 2, 3); R(g, '#d8483a', 19, 11, 2, 3);
});
ccDef('HYN_CEXIT', 0, (g) => { efExit(g, ramp('#7fb4d0'), ['#bfe4f6', '#e6f4fa'], ['#a8c8dc', '#f6fbfd'], '#ffffff'); ccIce(g, 9, 7, 14, 7); ccDrift(g, 9, 1, 14, 3); });
ccDef('HYN_BENCH', 0, (g) => {   // 骨器台：骨頭腳的台子，磨到一半的骨針、骨梳、小刀
  const B = CCT.bn; efTable(g, 8, 19, B); for (const x of [3, 27]) ccL(g, (q) => { ddBall(q, x + 1, 19, 2, 1.6, B); });
  ccL(g, (q) => { R(q, B[4], 4, 8, 8, 1); R(q, B[2], 4, 9, 8, 1); for (const x of [3, 11]) { R(q, B[4], x, 7, 2, 1); R(q, B[3], x, 9, 2, 1); } }); ccL(g, (q) => { R(q, B[4], 15, 5, 7, 2); for (let x = 15; x < 22; x += 2) R(q, B[3], x, 7, 1, 3); });
  ccL(g, (q) => { ddBox(q, 24, 7, 6, 3, CCT.st); }); ccL(g, (q) => { R(q, CCT.ws[4], 26, 2, 1, 5); R(q, CCT.ws[2], 27, 3, 1, 4); R(q, CCT.wd[2], 26, 7, 2, 2); });
});
ccDef('BS3_EXIT', 0, (g) => {   // 洞口：粗木門框、兩顆獸骨、外頭的亮光
  const W = CCT.dk; R(g, OUT, 0, 0, 32, 32); R(g, CCT.sl[1], 1, 1, 30, 31); ccBrick(g, 1, 1, 30, 31, ramp('#7a5a4c'), 5, 8, 7);
  ccArch(g, 5, 7, 22, 25, OUT); ccArch(g, 7, 9, 18, 23, '#cfe8ee'); R(g, '#f4f0d4', 7, 18, 18, 14); for (let x = 7; x < 25; x++) { const a = Math.round(3 + Math.sin(x * .55) * 1.6); R(g, '#9ab884', x, 22 - a, 1, a + 10); R(g, '#7aa060', x, 26 - (a >> 1), 1, 8); }
  for (let j = 0; j < 8; j++) R(g, '#f0dcae', 15 - j, 24 + j, 2 + j * 2, 1); R(g, '#ffe27a', 13, 30, 6, 1); R(g, '#fff6d0', 14, 29, 4, 1);
  ccL(g, (q) => { ccCyl(q, 2, 5, 4, 27, W); ccCyl(q, 26, 5, 4, 27, W); ccLog(q, 0, 2, 32, 5, W); }); efSkull(g, 2, 4); efSkull(g, 22, 4); R(g, CCT.rd[3], 14, 3, 4, 3);
});
ccDef('BS3_ALTAR', 220, (g, v, f) => {   // 合獸台：石台、紅台布，半虎半狼的徽，兩盆火
  ccSh(g, 1, 24, 30); const T = ramp('#8a6454'); ccL(g, (q) => { ddBox(q, 3, 12, 26, 12, T, 1); ccBrick(q, 3, 15, 26, 9, T, 4, 8, 5); ddBox(q, 1, 9, 30, 5, T); R(q, T[4], 2, 9, 28, 1); efSkirt(q, 9, 11, 14, 10, CCT.rd, CCT.gd[3]); }); R(g, CCT.gd[4], 14, 14, 4, 3); R(g, CCT.gd[1], 15, 15, 2, 1);
  for (const x of [5, 27]) { ccL(g, (q) => ddPot(q, x, 7, [6, 6, 4], CCT.ir)); ccFire(g, x, 7, 5, 7, f + (x > 9 ? 2 : 0)); }
  PX(g, BS3_EMB[0].slice(3, 13).map(r => r.slice(2, 14)), BS3_EMB[1], 10, 0);
});
const efPestle = (g, x, y, T = CCT.st) => { ccL(g, (q) => { R(q, CCT.wd[4], x + 4, y - 4, 1, 5); R(q, CCT.wd[2], x + 5, y - 4, 1, 5); }); ccL(g, (q) => ddPot(q, x + 3, y, [7, 7, 6, 4], T)); };
ccDef('BS3_BENCH', 0, (g) => {   // 藥案：藥箱、一堆紅果、石臼
  efTable(g, 9, 20, CCT.wd); ccL(g, (q) => { ddBox(q, 4, 3, 9, 8, DDT.wb); R(q, DDT.wb[0], 4, 6, 9, 1); }); for (const x of [5, 9]) { R(g, DDT.wb[1], x, 8, 3, 2); R(g, CCT.gd[4], x + 1, 8, 1, 1); } R(g, CCT.gd[3], 8, 4, 1, 2);
  ccL(g, (q) => { for (const [x, y] of [[16, 9], [19, 9.4], [21, 8.6], [17.6, 7], [20, 6.8]]) ddBall(q, x, y, 1.8, 1.8, CCT.rd); }); R(g, '#6cae62', 18, 4, 2, 1); efPestle(g, 23, 6);
});
ccDef('BEI_CROWB', 420, (g, v, f) => {   // 放鴉賽名次板：六根彩羽、粉筆名次、板頂一隻老鴉
  ccSh(g, 1, 24, 30); const W = CCT.wd;
  ccL(g, (q) => { for (const x of [3, 27]) ddLeg(q, x, 10, 15, W); ddBox(q, 0, 8, 32, 14, W); }); R(g, '#24382f', 2, 10, 28, 10); R(g, '#32503f', 2, 10, 28, 1);
  ['#e0503c', '#fbf4e2', '#4a86c0', '#f0c048', '#58b060', '#9a6ac8'].forEach((c, i) => { const x = 4 + (i % 3) * 9, y = 12 + (i / 3 | 0) * 4; R(g, c, x, y, 3, 1); R(g, c, x - 1, y + 1, 3, 1); R(g, '#e4e0d0', x + 4, y, 1, 2); R(g, '#e4e0d0', x + 4 + (i % 2), y + 1, 2, 1); });
  const T = ramp('#4a4a68'), h = f === 1 ? 1 : 0, s = f === 3 ? -1 : 1; ccL(g, (q) => { ddBall(q, 16 - s, 5.8, 4, 2.6, T); ddBall(q, 16 + s * 2, 3 + h, 2.6, 2.4, T); R(q, T[1], 16 - s * 6, 6, 2, 1); R(q, DDT.yl[3], s > 0 ? 20 : 10, 3 + h, 2, 1); }); R(g, '#ffffff', s > 0 ? 18 : 13, 2 + h, 1, 1);
}, 1);
/* 南山 */
ccDef('DS_INCBENCH', 0, (g) => {   // 香案：一盆香泥、一把竹芯、紮好的線香
  efTable(g, 7, 18, CCT.wd); ccL(g, (q) => ddPot(q, 7, 3, [9, 9, 8, 6], DDT.po)); ccL(g, (q) => { ddBall(q, 7, 3, 3.6, 1.8, DDT.py); });
  ccL(g, (q) => { for (let i = 0; i < 8; i++) R(q, CC_STRAW[i % 2 ? 4 : 2], 13 + i, 4 + (i % 3 === 0 ? 1 : 0), 1, 5); R(q, CCT.rd[2], 13, 6, 8, 1); }); for (const x of [23, 27]) ccL(g, (q) => { for (let i = 0; i < 3; i++) { R(q, DDT.gn[i ? 2 : 3], x + i, 2, 1, 5); R(q, CCT.rd[3], x + i, 7, 1, 2); } R(q, CCT.gd[4], x, 4, 3, 1); });
});
ccDef('YZU_BRIDGE', 0, (g) => {   // 斷橋：兩頭石橋，斷口的石塊往下掉
  const T = ramp('#6e6470');
  for (const [x0, w, s] of [[0, 18, 1], [30, 18, -1]]) { ccL(g, (q) => { ccBrick(q, x0, 9, w, 9, T, 3, 6, 21); R(q, T[4], x0, 5, w, 1); R(q, T[3], x0, 6, w, 3); for (let x = x0 + 2; x < x0 + w - 1; x += 5) R(q, T[1], x, 6, 1, 3); const e = s > 0 ? x0 + w : x0 - 2; R(q, T[3], e, 7, 2, 2); R(q, T[2], e, 9, 2, 4); R(q, T[1], s > 0 ? e : e + 1, 13, 1, 3); }); }
  ccL(g, (q) => { ddBall(q, 23, 13, 1.8, 1.5, T); ddBall(q, 26.5, 18, 1.5, 1.4, T); ddBall(q, 21, 19, 1.4, 1.2, T); }); ccL(g, (q) => { for (const x of [3, 43]) { ddBox(q, x, 1, 3, 6, T); } }); R(g, '#e8662a', 13, 16, 2, 1); R(g, '#e8662a', 34, 15, 1, 2);
});
ccDef('YZU_DIVINE', 180, (g, v, f) => {   // 火卜台：圓石台，龜甲擺中間，一盆小火
  ccSh(g, 2, 23, 28); const T = ramp('#7a6a74'); ccL(g, (q) => { ddBall(q, 16, 18, 14.5, 5.6, T); ddBall(q, 16, 14, 14, 5.4, T); ddBall(q, 16, 13.4, 12.4, 4.2, [T[2], T[2], T[3], T[3], T[4]]); });
  ccL(g, (q) => { ddBall(q, 10.5, 12, 4.6, 3.6, CCT.bn); }); for (const [x, y, w, h] of [[10, 9, 1, 6], [7, 11, 7, 1], [8, 13, 2, 1], [12, 10, 1, 1]]) R(g, CCT.bn[0], x, y, w, h); R(g, '#e0503c', 12, 13, 1, 1);
  ccL(g, (q) => ddPot(q, 22, 11, [9, 9, 7, 5], DDT.cu)); ccFire(g, 22, 11, 7, 9, f);
});
ccDef('GC_EXIT', 0, (g) => {   // 洞口：紫石、垂藤、兩朵小菇
  efExit(g, ramp('#7a5688'), ['#cfe6c8', '#eef4d8'], ['#a4c49a', '#7aa878'], '#f0ecc8'); for (const [x, h] of [[9, 5], [12, 3], [20, 3], [23, 6]]) { R(g, '#4f8f4c', x, 6, 1, h); R(g, '#8ac86a', x, 6 + h, 1, 1); R(g, '#8ac86a', x - 1, 7 + (h >> 1), 1, 1); }
  for (const [x, c] of [[3, '#e08ab0'], [27, '#f0c048']]) ccL(g, (q) => { R(q, CCT.cl[4], x, 22, 2, 3); R(q, c, x - 1, 20, 4, 2); R(q, '#ffffff', x, 20, 1, 1); });
});
ccDef('GC_CURTAIN', 360, (g, v, f) => {   // 簾子：紫布一褶一褶慢慢晃，後頭一個圓圓的人影，金流蘇
  const T = ramp('#8a5aa0');
  for (let x = 1; x < 31; x++) { const w = Math.sin(x / 1.9 + f * Math.PI / 2); R(g, T[w > .55 ? 3 : w > -.2 ? 2 : 1], x, 3, 1, 29); }
  g.fillStyle = 'rgba(34,12,44,.42)'; for (let y = 6; y < 30; y++) { const w = y < 14 ? Math.round(Math.sqrt(Math.max(0, 20 - (y - 10) * (y - 10))) * 1.1) : Math.min(9, 4 + (y - 14)); g.fillRect(16 - w, y, w * 2, 1); } R(g, 'rgba(34,12,44,.42)', 11, 4, 2, 3); R(g, 'rgba(34,12,44,.42)', 19, 4, 2, 3);
  R(g, OUT, 0, 0, 1, 34); R(g, OUT, 31, 0, 1, 34); for (let x = 1; x < 31; x++) { const y = 30 + (x % 6 < 3 ? 1 : 0); R(g, CCT.gd[x % 6 < 2 ? 4 : 2], x, y, 1, 1); if (x % 3 === 1) R(g, CCT.gd[3], x, y + 1, 1, 1 + (x & 1)); }
  ccL(g, (q) => { ccLog(q, 1, 1, 30, 3, CCT.wd); }); for (const x of [0, 28]) ccL(g, (q) => ddBall(q, x + 2, 2.4, 2, 2, CCT.gd));
});
ccDef('GC_BENCH', 0, (g) => {   // 毒案：三只彩蓋小罐、一隻綠蟾蜍、石臼
  efTable(g, 8, 18, DDT.dl); [['#6cae62', 2], ['#f0c048', 9], ['#c86aa0', 16]].forEach(([c, x]) => { ccL(g, (q) => { ddPot(q, x + 3, 4, [4, 6, 6, 6, 4], CCT.cl); const T = ramp(c); R(q, T[3], x + 1, 3, 4, 1); R(q, T[2], x + 1, 4, 4, 1); R(q, T[2], x + 2, 2, 2, 1); }); R(g, c, x + 2, 6, 2, 2); });
  ccL(g, (q) => { ddBall(q, 26.5, 7, 3.6, 2.8, DDT.gn); ddBall(q, 24.6, 4.4, 1.4, 1.4, DDT.gn); ddBall(q, 28.4, 4.4, 1.4, 1.4, DDT.gn); }); R(g, OUT, 24, 4, 1, 1); R(g, OUT, 28, 4, 1, 1); R(g, '#e8a0a8', 25, 7, 3, 1);
});
ccDef('QQ3_EXIT', 0, (g) => {   // 洞口：黃石、頂上兩道爪痕、一排獸牙
  efExit(g, ramp('#a87a50'), ['#f0dca4', '#f8eec8'], ['#d8b47a', '#b88a54'], '#fff0c4'); for (const x of [10, 13, 18, 21]) { R(g, CCT.bn[4], x, 7, 2, 2); R(g, CCT.bn[2], x, 9, 1, 1); } for (const x of [13, 16, 19]) { R(g, '#5a3626', x, 1, 1, 3); }
});
ccDef('QQ3_MURAL', 0, (g) => {   // 窮奇大畫：軸畫上一隻長翅膀的胖老虎
  R(g, 'rgba(20,16,30,.28)', 2, 30, 44, 2); ccL(g, (q) => { ddBox(q, 3, 2, 42, 27, CCT.cl, 0); R(q, CCT.cl[3], 4, 3, 40, 24); for (const x of [3, 44]) R(q, CCT.cl[1], x, 2, 1, 27); }); R(g, '#c8503e', 5, 4, 38, 1); R(g, '#c8503e', 5, 26, 38, 1);
  const Y = ramp('#ec9e34'), N = ramp('#9a6236');
  ccL(g, (q) => { ddBall(q, 17, 9.5, 6, 3.8, N); ddBall(q, 12, 7.6, 4, 2.4, N); ddBall(q, 24, 8.6, 4, 3.6, N); }); ccL(g, (q) => { for (const [x, y] of [[13, 21], [18, 22], [26, 22], [31, 21]]) ddBox(q, x, y - 2, 4, 5, Y); ddBall(q, 21, 17.4, 10, 5.4, Y); R(q, Y[2], 8, 12, 2, 6); R(q, Y[1], 9, 17, 4, 2); R(q, Y[3], 7, 11, 2, 2); ddBall(q, 31.6, 9.4, 1.9, 1.9, Y); ddBall(q, 38.6, 9.4, 1.9, 1.9, Y); ddBall(q, 35, 14, 6, 5.4, Y); });
  for (const [x, y, h] of [[15, 14, 5], [19, 13, 5], [23, 14, 4], [27, 15, 4]]) R(g, '#3a2430', x, y, 1, h); R(g, '#3a2430', 34, 9, 2, 3); R(g, '#3a2430', 30, 13, 2, 1); R(g, '#3a2430', 39, 13, 2, 1);
  for (const x of [32, 37]) { R(g, '#fff6c0', x, 12, 2, 2); R(g, OUT, x + (x < 34 ? 1 : 0), 12, 1, 2); } R(g, '#fbf4e2', 33, 15, 5, 3); R(g, OUT, 34, 15, 2, 1); R(g, '#a8302a', 34, 17, 3, 1); R(g, '#ffffff', 33, 18, 1, 1); R(g, '#ffffff', 37, 18, 1, 1); for (let i = 0; i < 4; i++) R(g, N[1], 11 + i * 4, 9 + (i % 2), 2, 1);
  ccL(g, (q) => { for (const y of [0, 28]) { ccLog(q, 1, y, 46, 3, CCT.dk); R(q, CCT.gd[3], 0, y, 2, 3); R(q, CCT.gd[2], 46, y, 2, 3); } });
});
ccDef('QQ3_DICE', 300, (g, v, f) => {   // 賭桌：圓桌、綠氈、骰盅與骰子、一串銅錢
  ccSh(g, 2, 20, 28); ccL(g, (q) => { ddBox(q, 7, 15, 18, 5, CCT.dk); ddBall(q, 16, 12, 14.6, 6.4, CCT.wd); ddBall(q, 16, 10, 14.6, 6.8, CCT.wd); }); ddBall(g, 16, 9.8, 12.4, 5.2, [DDT.gn[0], DDT.gn[0], DDT.gn[1], DDT.gn[1], DDT.gn[2]]);
  ccL(g, (q) => { ddPot(q, 10.5, 3 - (f === 1 ? 1 : 0), [5, 7, 7, 8, 8, 8], CCT.dk); R(q, CCT.gd[3], 7, 7 - (f === 1 ? 1 : 0), 8, 1); });
  [[18, 6], [22, 9], [17, 11]].forEach(([x, y], i) => { const k = (f + i) & 1; ccL(g, (q) => { R(q, '#fdf8ec', x, y, 3, 3); R(q, '#d0c4b4', x + 2, y + 1, 1, 2); }); R(g, i ? '#2a2233' : '#d8483a', x + 1, y + (k ? 1 : 0), 1, 1); }); for (let i = 0; i < 5; i++) { R(g, CCT.gd[4], 5 + i * 2, 12 + (i % 2), 2, 1); R(g, CCT.gd[1], 5 + i * 2, 13 + (i % 2), 2, 1); }
});
ccDef('QQ3_TABLE', 0, (g) => {   // 長桌：帶骨大肉、倒了的碗、插在桌上的刀
  efTable(g, 7, 18, CCT.wd); ccL(g, (q) => ddBox(q, 3, 6, 13, 3, DDT.wh)); ccL(g, (q) => { ddBall(q, 7.4, 4.6, 4.2, 3.4, DDT.po); R(q, CCT.bn[4], 11, 4, 4, 1); R(q, CCT.bn[2], 11, 5, 3, 1); R(q, CCT.bn[4], 14, 3, 2, 1); R(q, CCT.bn[3], 14, 5, 2, 1); });
  ccL(g, (q) => { ddPot(q, 20, 6, [5, 5, 3], DDT.bl); }); R(g, '#c8785a', 17, 9, 3, 1); ccL(g, (q) => { R(q, CCT.ws[4], 26, 3, 2, 6); R(q, CCT.ws[2], 28, 3, 1, 6); R(q, CCT.gd[3], 25, 2, 5, 1); R(q, CCT.wd[2], 26, 0, 2, 2); }); R(g, CCT.wd[0], 25, 9, 5, 1);
});
ccDef('QQ3_BENCH', 0, (g) => {   // 石灰案：兩隻石灰罐、一疊紙包、小秤，灑了一點白粉
  efTable(g, 8, 18, CCT.wd); for (const x of [6, 13]) { ccL(g, (q) => ddPot(q, x, 2, [4, 6, 7, 7, 7, 7, 5], CCT.st)); R(g, '#ffffff', x - 2, 1, 4, 1); R(g, '#e8e6e0', x - 2, 2, 4, 1); R(g, CCT.cl[4], x - 1, 5, 2, 2); }
  for (const [x, y] of [[18, 7], [21, 7], [19, 4]]) ccL(g, (q) => { ddBox(q, x, y, 4, 3, DDT.wh, 0); R(q, CCT.rd[2], x + 1, y, 1, 3); }); ccL(g, (q) => { R(q, CCT.gd[3], 25, 3, 5, 1); R(q, CCT.gd[2], 27, 2, 1, 7); ddPot(q, 27.5, 8, [5, 3], CCT.gd); }); for (const [x, y, w] of [[8, 10, 5], [15, 11, 3], [9, 16, 4]]) R(g, '#f4f2ea', x, y, w, 1);
});
ccDef('ZN2_BRAWL', 200, (g, v, f) => {   // 吵架的人：兩個大頭小人揪著領子，頭上冒氣
  ccSh(g, 6, 21, 20); const L = [0, 1, 0, -1][f];
  const man = (x, T, hair, d) => { const S = ramp('#f0c49c'); ccL(g, (q) => { for (const k of [1, 5]) R(q, CCT.dk[2], x + k, 19, 2, 3); ddBox(q, x + 1, 14, 6, 6, T); R(q, CCT.gd[3], x + 1, 17, 6, 1); }); ccL(g, (q) => { ddBox(q, x - 1, 6, 10, 9, S, 2); R(q, hair, x, 5, 8, 3); R(q, hair, d > 0 ? x - 1 : x + 7, 6, 2, 5); R(q, hair, x + 3, 3, 3, 2); }); const e = d > 0 ? x + 4 : x + 1; R(g, OUT, e, 10, 1, 2); R(g, OUT, e + 3, 10, 1, 2); R(g, OUT, e - (d > 0 ? 1 : 0), 9 - (d > 0 ? 1 : 0) + 0, 2, 1); R(g, OUT, e + 2, 9 - (d > 0 ? 0 : 1), 2, 1); R(g, '#a8302a', e + 1, 13, 2, 1); R(g, '#f09a7a', d > 0 ? x + 1 : x + 6, 12, 1, 1); };
  man(6 + (L > 0 ? 1 : 0), ramp('#e08038'), '#3a2a2c', 1); man(18 - (L < 0 ? 1 : 0), ramp('#4a86c0'), '#5a3a2a', -1); ccL(g, (q) => { R(q, '#f0c49c', 14, 16, 5, 2); });
  const a = f & 1; for (const x of [7, 23]) { R(g, '#e8483a', x, 1 - a + 1, 1, 2); R(g, '#e8483a', x + 2, 1 - a + 1, 1, 2); R(g, '#ff9a80', x + 1, 3 - a, 1, 1); } R(g, '#fff0b4', 15, 4 + a, 2, 2); R(g, '#f8b03c', 14, 5 + a, 1, 1); R(g, '#f8b03c', 17, 3 + a, 1, 1);
  for (const [x, y] of [[4, 20], [26, 20], [15, 21]]) ddBall(g, x + a, y, 2, 1.4, ['#c8b8a0', '#d8ccb4', '#e8dcc8', '#f4ecdc', '#ffffff']);
});
const EF_WINE = ramp('#9a3446'), EF_PNK = ramp('#e8909c');
ccDef('WG3_EXIT', 0, (g) => {   // 霧門：左右兩幅紅幔拉開，中間粉紅的霧光，頂上一只盃
  R(g, OUT, 0, 0, 32, 36); for (let x = 1; x < 31; x++) { const u = Math.abs(x - 15.5), t = u < 4 ? 4 : u < 6 ? 3 : 2; R(g, EF_PNK[t], x, 4, 1, 32); } for (const [x, y, w] of [[12, 12, 5], [14, 19, 6], [11, 26, 7]]) R(g, '#fff0f0', x, y, w, 1);
  for (const s of [0, 1]) for (let y = 4; y < 36; y++) { const w = Math.round(12 - Math.sin(Math.min(1, y / 24) * Math.PI) * 3 - (y > 24 ? 0 : 0) + (y > 24 ? 1 : 0)); for (let i = 0; i < w; i++) { const k = (i + (y >> 3)) % 5; R(g, i === w - 1 ? OUT : EF_WINE[k === 0 ? 1 : k < 3 ? 3 : 2], s ? 30 - i : 1 + i, y, 1, 1); } }
  for (const x of [2, 22]) { R(g, CCT.gd[3], x, 24, 8, 1); R(g, CCT.gd[1], x, 25, 8, 1); } ccL(g, (q) => { ddBox(q, 0, 0, 32, 6, EF_WINE); R(q, CCT.gd[3], 1, 5, 30, 1); }); for (let x = 2; x < 30; x += 4) R(g, CCT.gd[2], x, 6, 2, 2);
  PX(g, WG3_EMB[0].slice(5, 15).map(r => r.slice(3, 13)), Object.assign({}, WG3_EMB[1], { R: '#d04a5c' }), 11, 1); R(g, '#ffe27a', 13, 33, 6, 2); R(g, '#fff6d0', 14, 33, 4, 1);
});
ccDef('WG3_PILLAR', 0, (g) => {   // 細柱：紅漆、金箍、圓石礎
  ccSh(g, 3, 38, 10); ccL(g, (q) => { ccCyl(q, 6, 0, 4, 35, EF_WINE); for (const y of [3, 28]) ccBand(q, 6, y, 4, CCT.gd); }); ccL(g, (q) => ddPot(q, 8, 34, [6, 8, 10, 10], CCT.st)); R(g, EF_PNK[3], 7, 6, 1, 18);
});
ccDef('WG3_SEAT', 380, (g, v, f) => {   // 宗主座：紗簾後一個人影，簾前掛一只紅玉盃，底下紅台階
  ccSh(g, 1, 38, 30); ccL(g, (q) => { ddBox(q, 1, 30, 30, 8, EF_WINE); R(q, CCT.gd[3], 2, 32, 28, 1); ddBox(q, 4, 26, 24, 5, EF_WINE); });
  R(g, '#5a2236', 6, 5, 20, 22); ddBall(g, 16, 15, 5, 5, ['#2c1220', '#2c1220', '#3c1a2c', '#3c1a2c', '#4a2236']); ddBall(g, 16, 25, 8, 6, ['#2c1220', '#2c1220', '#3c1a2c', '#3c1a2c', '#4a2236']); R(g, '#3c1a2c', 14, 8, 4, 3); R(g, CCT.gd[2], 12, 11, 8, 1);
  for (let x = 2; x < 30; x++) { const k = Math.sin(x * 1.05 + f * Math.PI / 2); if (k > -.1) R(g, k > .6 ? 'rgba(255,236,240,.62)' : 'rgba(246,204,214,.42)', x, 4, 1, 25 + (x % 4 < 2 ? 1 : 0)); }
  for (const x of [1, 27]) ccL(g, (q) => { for (let i = 0; i < 4; i++) R(q, EF_WINE[[3, 2, 3, 1][i]], x + i, 3, 1, 27); R(q, CCT.gd[3], x, 20, 4, 2); }); ccL(g, (q) => { ddBox(q, 0, 0, 32, 4, EF_WINE); R(q, CCT.gd[3], 1, 3, 30, 1); }); for (const x of [0, 29]) ccL(g, (q) => ddBall(q, x + 1.5, 1.6, 1.6, 1.6, CCT.gd));
  PX(g, WG3_EMB[0].slice(5, 15).map(r => r.slice(4, 12)), Object.assign({}, WG3_EMB[1], { R: '#d04a5c' }), 12, 2 + (f === 1 ? 1 : 0));
});
ccDef('WG3_BENCH', 380, (g, v, f) => {   // 釀霧案：四支管子、銅漏斗、一碟紅珠，管口冒霧
  efTable(g, 11, 22, EF_WINE); ccL(g, (q) => { ccLog(q, 2, 7, 16, 2, CCT.gd); }); for (let i = 0; i < 4; i++) { const x = 3 + i * 4; ccL(g, (q) => { R(q, '#fdf0f2', x, 3, 2, 9); R(q, EF_PNK[2], x, 6 + (i % 2), 2, 6 - (i % 2)); R(q, EF_PNK[4], x, 7, 1, 3); }); if ((i + f) % 4 < 2) R(g, 'rgba(255,200,212,.75)', x + ((i + f) & 1), 1 - ((i + f) % 4), 2, 1); }
  ccL(g, (q) => { ddPot(q, 22.5, 3, [8, 7, 5, 3, 2, 2], CCT.gd); ddPot(q, 22.5, 9, [4, 6, 5], EF_PNK); }); ccL(g, (q) => ddPot(q, 28, 9, [6, 4], DB_CL.wht)); for (const x of [26, 28]) { R(g, '#e0384a', x, 8, 2, 1); R(g, '#ff98a0', x, 8, 1, 1); }
});
ccDef('NK_BOOM', 0, (g, v, f) => {   // 試炮的火光：一團圓滾滾的煙、一朵星形的火
  const S = ['#6e6878', '#8a8494', '#a8a2ae', '#c8c4cc', '#e4e2e6']; ccL(g, (q) => { ddBall(q, 9 - f, 14 - f, 6.4, 5.6, S); ddBall(q, 23 + f, 13 - f, 6.4, 5.6, S); ddBall(q, 16, 9 - f * 2, 7.6, 6.6, S); }, '#5a5464');
  const r = 11 - f * 1.5; for (const [k, c] of [[1, CCF[0]], [.84, CCF[1]], [.62, CCF[2]], [.38, CCF[3]]]) for (let y = -12; y <= 12; y++) for (let x = -14; x <= 14; x++) { const a = Math.atan2(y, x), d = Math.hypot(x, y); if (d <= r * k * (.8 + .22 * Math.cos(a * 8 + f * .8))) R(g, c, 16 + x, 28 + y, 1, 1); }
  for (const [x, y] of [[3, 22], [28, 20], [5, 36], [27, 35], [16, 15]]) { const X = x + (f ? (x < 16 ? -1 : 1) : 0), Y = y - f; R(g, CCF[2], X, Y, 2, 2); R(g, CCF[3], X, Y, 1, 1); }
});
/* 東山 */
ccDef('BSX_ZALTAR', 420, (g, v, f) => {   // 子神台：黑布台，一顆圓圓的鼠頭骨，兩點紅眼一明一暗，兩支小燭
  ccSh(g, 2, 22, 28); const T = EF_BLK; ccL(g, (q) => { efSkirt(q, 3, 12, 26, 10, T, CCT.gd[2]); ddBox(q, 2, 9, 28, 4, T); R(q, T[4], 3, 9, 25, 1); });
  ccL(g, (q) => { ddBall(q, 11.4, 2.8, 2.2, 2.2, CCT.bn); ddBall(q, 20.6, 2.8, 2.2, 2.2, CCT.bn); ddBall(q, 16, 5.4, 5.4, 4.2, CCT.bn); R(q, CCT.bn[4], 15, 9, 1, 2); R(q, CCT.bn[2], 16, 9, 1, 2); }); for (const x of [12, 18]) { R(g, OUT, x, 4, 3, 3); R(g, ['#e8483a', '#ff8a6a', '#e8483a', '#8a2a2a'][f], x + 1, 5, 1, 1); } R(g, CCT.bn[0], 15, 7, 2, 1);
  for (const x of [5, 26]) ddWick(g, x, 6, 4, f);
});
ccDef('BSX_CONVOY', 0, (g) => {   // 陷住的糧隊：篷車半埋在雪裡，兩袋糧、一只箱
  ccSh(g, 0, 22, 32); const C = ramp('#8a9a78'); for (const x of [7, 19]) dbWheel(g, x, 17, 4);
  ccL(g, (q) => { ddBox(q, 2, 12, 22, 4, CCT.wd); for (let x = 3; x < 23; x++) { const u = (x - 12.5) / 10, t = 3 + Math.round(u * u * 4); R(q, C[u < -.5 ? 3 : u < .4 ? (x % 5 ? 2 : 1) : 1], x, t, 1, 12 - t); } }); dbCrate(g, 25, 10, 6, 8, CCT.wd); ccL(g, (q) => ddSack(q, 21, 14, 6, 6, CCT.cl));
  ccL(g, (q) => { for (let x = 4; x < 22; x++) { const u = (x - 12.5) / 10; R(q, CC_SNW[3], x, 2 + Math.round(u * u * 4), 1, 2 + (x % 3 === 0 ? 1 : 0)); } R(q, CC_SNW[3], 25, 9, 6, 2); }, '#8aa0b4'); ccL(g, (q) => { for (const [x, r] of [[4, 4], [11, 5], [19, 5], [26, 5]]) ddBall(q, x, 21, r, 2.8, ['#b8c8d8', '#cfdce6', '#e6eef3', '#f6fbfd', '#ffffff']); }, '#8aa0b4');
});
ccDef('KLX_DOOR', 420, (g, v, f) => {   // 下都青銅門：白玉門框、青銅門扇、獸面門環，門縫一道紅光慢慢爬
  R(g, 'rgba(20,10,10,.3)', 1, 34, 30, 2); const J = ['#8a9890', '#b4c0b6', '#d8e0d4', '#f0f4ea', '#ffffff'], B = CC_BRZ;
  ccL(g, (q) => { ddBox(q, 1, 4, 30, 30, J); for (const x of [1, 27]) { R(q, J[3], x + 1, 9, 1, 24); for (const y of [14, 21, 28]) R(q, J[1], x, y, 4, 1); } ddBox(q, 0, 1, 32, 6, J); for (let x = 3; x < 29; x += 5) { R(q, J[1], x, 3, 3, 2); R(q, J[4], x, 3, 1, 1); } });
  R(g, OUT, 5, 7, 22, 27); for (const x of [6, 17]) { ccBox(g, x, 8, 9, 26, B); for (const y of [11, 26]) { R(g, CCT.gd[3], x + 2, y, 5, 1); R(g, CCT.gd[2], x + 4, y + 1, 1, 3); R(g, CCT.gd[2], x + 2, y + 1, 1, 2); R(g, CCT.gd[2], x + 6, y + 1, 1, 2); } ccL(g, (q) => ddBall(q, x + 4.5, 20, 2.6, 2.6, CCT.gd)); R(g, OUT, x + 3, 19, 1, 1); R(g, OUT, x + 5, 19, 1, 1); R(g, CCT.gd[0], x + 3, 21, 3, 1); }
  for (let y = 8; y < 34; y++) { const k = (y + f * 4) % 16; R(g, k < 4 ? '#ff9a78' : k < 9 ? '#e0483c' : '#9a2a30', 15, y, 2, 1); }
});
ccDef('HWX_ARENA', 260, (g, v, f) => {   // 機關鬥台：木台、銅釘圍欄，一紅一青兩個小機關人對撞
  ccSh(g, 0, 20, 32); const C = DDT.cu; ccL(g, (q) => { ccPlank(q, 0, 13, 32, 7, CCT.wd, 5, 33); ddBox(q, 0, 5, 32, 10, DDT.wh); R(q, C[3], 0, 13, 32, 1); R(q, C[1], 0, 14, 32, 1); }); R(g, DDT.wh[3], 2, 6, 28, 6); R(g, '#e8c890', 11, 6, 10, 6);
  ccL(g, (q) => { for (const x of [0, 30]) { ccCyl(q, x, 1, 2, 13, C); } }); for (const x of [2, 28]) { R(g, C[4], x, 3, 2, 1); }
  const d = [0, 1, 2, 1][f]; for (const [x, T, s] of [[6 + d, ramp('#d8603c'), 1], [20 - d, DDT.tl, -1]]) { ccL(g, (q) => { R(q, T[1], x + 1, 11, 2, 2); R(q, T[1], x + 4, 11, 2, 2); ddBox(q, x, 7, 7, 5, T); ddBox(q, x + 1, 2, 5, 5, T); R(q, T[3], s > 0 ? x + 7 : x - 2, 8, 2, 2); }); R(g, '#fff4c0', s > 0 ? x + 3 : x + 2, 4, 2, 1); R(g, OUT, s > 0 ? x + 4 : x + 2, 4, 1, 1); R(g, CCT.gd[4], x + 3, 9, 1, 1); }
  if (d === 2) for (const [x, y] of [[16, 6], [15, 7], [16, 8], [17, 7]]) R(g, '#fff4c0', x, y, 1, 1);
});
ccDef('FDM_PALAN', 420, (g, v, f) => {   // 神轎：紅漆小龕、金頂寶珠、龕裡一塊神位，五色布條輕輕擺
  ccSh(g, 2, 28, 28); ccL(g, (q) => { for (const x of [9, 21]) ddLeg(q, x, 24, 4, DDT.lq); ccLog(q, 0, 21, 32, 3, CC_STRAW); }); for (const x of [2, 28]) R(g, CCT.rd[2], x, 21, 2, 3);
  ccL(g, (q) => { ddBox(q, 8, 8, 16, 17, DDT.lq); R(q, CCT.gd[3], 9, 22, 14, 1); }); ccArch(g, 11, 10, 10, 12, '#4a1a20'); ccL(g, (q) => { ddBox(q, 14, 12, 4, 8, CCT.gd); R(q, CCT.dk[2], 13, 20, 6, 1); }); for (const y of [14, 16, 18]) R(g, '#7a2a1c', 15, y, 2, 1);
  ccL(g, (q) => { ddBox(q, 5, 5, 22, 4, CCT.gd); ddBox(q, 9, 3, 14, 3, DDT.lq); ddBall(q, 16, 2, 2, 2, CCT.gd); }); for (const [x, y] of [[4, 4], [26, 4]]) ccL(g, (q) => R(q, CCT.gd[4], x, y, 2, 2));
  DB_FIVE.concat(DB_FIVE[0]).forEach((c, i) => dbRib(g, [6, 8, 10, 20, 22, 25][i], 9, 6 + (i % 3) * 2, c, f * Math.PI / 2 + i, 1));
}, 1);
ccDef('BXD_FLYB', 320, (g, v, f) => {   // 飛車賽押注的棚子：藍白桌圍、賠率黑板、小飛車模型、風袋
  ccSh(g, 1, 23, 30); efTable(g, 11, 23, CCT.wd, (q) => { for (let x = 3; x < 29; x++) { const T = ((x - 3) / 4 | 0) % 2 ? DB_CL.wht : DDT.bl; R(q, T[(x - 3) % 4 === 3 ? 1 : 3], x, 17, 1, 6 - ((x - 3) % 4 === 3 ? 1 : 0)); } });
  ccL(g, (q) => { ddBox(q, 3, 4, 13, 9, CCT.wd); }); R(g, '#24382f', 4, 6, 11, 6); for (const y of [7, 9]) { R(g, '#fbf4e2', 5, y, 4, 1); R(g, '#f6cc50', 11, y, 3, 1); }
  ccL(g, (q) => { ddBox(q, 18, 9, 8, 3, DDT.cu); R(q, DDT.br[3], 26, 10, 1, 1); }); R(g, f & 1 ? '#fbf4e2' : '#d8ccb4', 17 + (f & 1), 7, 10 - (f & 1) * 2, 1); for (const x of [19, 23]) R(g, OUT, x, 12, 2, 1);
  ccL(g, (q) => { ccCyl(q, 29, 1, 2, 14, CCT.st); for (let i = 0; i < 9; i++) { const d = Math.round(Math.sin(i * .7 - f * Math.PI / 2) * .8 * Math.min(1, i / 3)), T = (i >> 1) % 2 ? DB_CL.wht : DB_CL.org; const h = i < 3 ? 4 : i < 7 ? 3 : 2; for (let j = 0; j < h; j++) R(q, T[j ? 2 : 3], 28 - i, 2 + d + j, 1, 1); } });
}, 1);
/* 海外 */
ccDef('QG_HULK', 0, (g, v) => {   // 倒下的大木人：圓頭、獨眼、胸口的齒輪（或空掉的洞），長了青苔
  ccSh(g, 1, 19, 30); const W = CCT.wd, C = DDT.cu;
  ccL(g, (q) => { for (const y of [6, 13]) { ddBox(q, 23, y, 9, 4, W); R(q, C[3], 25, y, 1, 4); } R(q, C[3], 12, 1, 2, 5); R(q, C[1], 14, 2, 1, 4); ddBall(q, 13, 1.6, 2, 1.8, C); R(q, C[2], 17, 17, 6, 2); ddBall(q, 23.4, 18.4, 1.8, 1.6, C); });
  ccL(g, (q) => { ddBox(q, 9, 4, 16, 14, W, 2); for (const x of [13, 21]) R(q, W[1], x, 5, 1, 12); R(q, C[3], 9, 16, 16, 1); }); ccL(g, (q) => ddBall(q, 17, 11, 4.6, 4.6, ['#2a1a1e', '#2a1a1e', '#3a2428', '#3a2428', '#3a2428'])); if (!v) dbGear(g, 17, 11, 3.4, 0, DDT.br, 6); else { R(g, C[3], 15, 12, 2, 1); R(g, C[2], 18, 10, 1, 3); }
  ccL(g, (q) => { ddBall(q, 5, 10.6, 5, 5, W); R(q, C[3], 4, 5, 3, 1); }); ccL(g, (q) => ddBall(q, 4.4, 10.6, 2.2, 2.2, v ? CCT.ir : DDT.yl)); if (!v) R(g, '#ffffff', 3, 9, 1, 1); else R(g, OUT, 3, 10, 3, 1); R(g, OUT, 3, 14, 4, 1);
  for (const [x, y, w] of [[9, 4, 4], [20, 4, 3], [26, 6, 3], [2, 6, 2], [11, 17, 5]]) { R(g, '#6cae62', x, y, w, 1); R(g, '#4a7a4a', x + 1, y + 1, w - 1, 1); }
});
ccDef('QG_BENCH', 0, (g) => {   // 工作台：台鉗、齒輪、鎚子、沒裝完的小弩
  efTable(g, 7, 18, CCT.wd); dbGear(g, 6, 6, 3.6, 0, DDT.cu, 6); ccL(g, (q) => { R(q, CCT.wd[3], 12, 8, 6, 1); R(q, CCT.wd[1], 12, 9, 6, 1); ddBox(q, 17, 6, 3, 5, CCT.ir); }); ccL(g, (q) => { R(q, DDT.wh[3], 22, 6, 8, 2); R(q, DDT.wh[1], 22, 8, 7, 1); R(q, DDT.cu[3], 27, 3, 1, 8); R(q, DDT.cu[2], 26, 2, 1, 2); R(q, DDT.cu[2], 26, 10, 1, 1); }); R(g, '#fbf4e2', 22, 4, 4, 1); R(g, CCT.ws[3], 11, 5, 4, 1); R(g, CCT.ws[1], 14, 4, 1, 1);
});
ccDef('QG_STALL', 280, (g, v, f) => {   // 鋪子的檯子：轉的齒輪／會跳的機關雀／青粽子似的油罐與銅管
  ccSh(g, 1, 20, 30); ccL(g, (q) => { ccPlank(q, 2, 13, 28, 7, CCT.wd, 5, 77); ddBox(q, 1, 9, 30, 5, DDT.wh); R(q, DDT.cu[3], 2, 17, 28, 1); R(q, DDT.cu[1], 2, 18, 28, 1); });
  if (v === 0) for (let i = 0; i < 4; i++) dbGear(g, 5 + i * 7.4 | 0, 6, 3.4, i % 2 ? 3 - f : f, i % 2 ? DDT.tl : DDT.cu, 6);
  else if (v === 1) for (let i = 0; i < 4; i++) { const x = 5 + i * 7, y = 6 - ((f + i) % 4 === 1 ? 2 : (f + i) % 4 === 2 ? 1 : 0), T = i % 2 ? DDT.tl : DDT.cu; ccL(g, (q) => { ddBall(q, x, y, 2.8, 2.4, T); ddBall(q, x + 1.6, y - 2, 1.8, 1.6, T); R(q, T[1], x - 4, y - 1, 2, 1); R(q, DDT.yl[3], x + 3, y - 2, 1, 1); R(q, DDT.br[2], x - 1, y + 2, 1, 1); R(q, DDT.br[2], x + 1, y + 2, 1, 1); }); R(g, OUT, x + 2, y - 3, 1, 1); }
  else { for (let i = 0; i < 3; i++) { ccL(g, (q) => ddPot(q, 5.5 + i * 6, 4, [2, 4, 5, 5, 5, 5], [DDT.gn, DDT.tl, DDT.og][i])); R(g, DDT.wh[3], 5 + i * 6, 3, 1, 1); } ccL(g, (q) => { for (const y of [4, 7]) { ccLog(q, 21, y, 9, 3, DDT.cu); R(q, DDT.cu[0], 29, y, 1, 3); } }); }
});
ccDef('SS3_TABLE', 0, (g, v) => {   // 蓋著布的台子：白布垂到底，布上淡淡的褶
  ccSh(g, 1, 20, 30); const T = EF_WHT; ccL(g, (q) => { for (const x of [3, 27]) ddLeg(q, x, 15, 6, DDT.tl); for (let x = 1; x < 31; x++) { const k = (x - 1) % 6; R(q, T[k === 0 ? 1 : k < 3 ? 3 : 2], x, 9, 1, k === 0 || k === 5 ? 8 : 9); } ddBox(q, 1, 5, 30, 6, T, 2); });
  R(g, T[4], 3, 5, 26, 2); if (v) ccL(g, (q) => { ddBall(q, 13, 6, 6, 2.6, T); }, T[0]); for (const x of [6, 18, 24]) R(g, T[1], x, 8, 3, 1); R(g, DDT.tl[3], 2, 15, 28, 1);
});
ccDef('SS3_DESK', 0, (g, v) => {   // 白木桌：小冊與鏡／算盤與紙／一只玻璃杯
  efTable(g, 7, 18, EF_WHT); R(g, DDT.tl[3], 3, 13, 26, 1);
  if (v === 0) { ccL(g, (q) => { ddBox(q, 5, 7, 9, 4, DDT.tl); R(q, '#fbf8ec', 6, 10, 7, 1); }); R(g, '#c8f0e4', 8, 8, 3, 1); ccL(g, (q) => { ddBall(q, 23, 4, 3.4, 3.4, CCT.ws); R(q, CCT.ws[2], 22, 7, 2, 2); ddPot(q, 23, 9, [6], CCT.ws); }); ddBall(g, 23, 4, 2.2, 2.2, ['#8ac4d8', '#a8dcea', '#c8f0f8', '#e8fbff', '#ffffff']); }
  else if (v === 1) { ccL(g, (q) => ddBox(q, 4, 6, 12, 5, DDT.wb)); R(g, '#4a3230', 5, 7, 10, 3); for (let i = 0; i < 5; i++) { R(g, i % 2 ? '#f0c048' : '#fbf4e2', 6 + i * 2, 7 + (i % 3), 1, 1); R(g, '#e8a0a8', 6 + i * 2, 9 - (i % 2), 1, 1); } ccL(g, (q) => ddPaper(q, 19, 6, 8, 6, 1)); ccL(g, (q) => { R(q, DDT.tl[3], 28, 4, 1, 5); }); }
  else { ccL(g, (q) => { ddPot(q, 16, 3, [5, 5, 5, 5, 5, 3], ['#8ac4d0', '#a8dce2', '#c8f0f2', '#e8fbfb', '#ffffff']); }); R(g, '#7accc0', 14, 6, 4, 2); R(g, '#ffffff', 14, 4, 1, 3); }
});
ccDef('SS3_STALL', 0, (g, v) => {   // 檯子：三盤吃食／五包紅封白紙包／木盒、白瓷盆、卷布
  const T = EF_WHT; ccSh(g, 1, 20, 30); ccL(g, (q) => { ddBox(q, 2, 13, 28, 7, T); ddBox(q, 1, 9, 30, 5, T); R(q, DDT.tl[3], 2, 17, 28, 1); R(q, DDT.tl[2], 2, 18, 28, 1); });
  if (v === 0) for (let i = 0; i < 3; i++) { const x = 6.5 + i * 9.4; ccL(g, (q) => { for (const [a, b] of [[-2, 6.6], [2, 6.6], [0, 4.6]]) ddBall(q, x + a, b, 2.2, 1.9, [DDT.wt, DDT.st, DDT.pk][i]); ddPot(q, x, 8, [8, 5], CCT.ws); }); }
  else if (v === 1) for (let i = 0; i < 5; i++) { const x = 2 + i * 6; ccL(g, (q) => { ddBox(q, x, 5, 5, 6, DB_CL.wht); R(q, CCT.rd[3], x + 2, 5, 1, 6); R(q, CCT.rd[2], x, 7, 5, 1); }); R(g, CCT.rd[4], x + 2, 7, 1, 1); }
  else { ccL(g, (q) => { ddBox(q, 3, 4, 7, 7, DDT.wb); R(q, DDT.br[3], 6, 6, 1, 2); R(q, DDT.wb[0], 3, 6, 3, 1); }); ccL(g, (q) => ddPot(q, 16, 5, [9, 8, 7, 5], CCT.ws)); R(g, '#a8dcea', 13, 5, 6, 1); ccL(g, (q) => { for (const [x, y, c] of [[22, 8, DDT.tl], [26, 8, DDT.pk], [24, 5, DDT.yl]]) ddBall(q, x + 1.4, y + 1, 2, 1.9, c); }); }
});
ccDef('HST_EXIT', 0, (g) => {   // 總壇大門：船板厚門、青綠的眼徽、金門環
  const W = CCT.dk; R(g, OUT, 0, 0, 32, 36); ccBox(g, 1, 1, 30, 35, CCT.sl); for (const x of [3, 17]) { ccPlank(g, x, 4, 12, 31, W, 4, 41 + x); for (const y of [15, 30]) ccBand(g, x, y, 12, CCT.ir); }
  R(g, '#fff0b0', 15, 4, 2, 31); R(g, '#ffd870', 15, 4, 1, 31); for (const x of [11, 18]) ccL(g, (q) => { ddBall(q, x + 1.5, 22, 2, 2, CCT.gd); }); for (const x of [11, 18]) R(g, OUT, x + 1, 22, 1, 1);
  ccL(g, (q) => { ddBall(q, 16, 7.4, 6.8, 6.4, CCT.gd); ddBall(q, 16, 7.4, 5.6, 5.2, ['#16302e', '#16302e', '#1e403c', '#1e403c', '#285048']); }); PX(g, DB_EMB.eye, DB_PAL, 11, 3); R(g, '#ffe27a', 13, 33, 6, 2); R(g, '#fff6d0', 14, 33, 4, 1);
});
ccDef('HST_ABACUS', 700, (g, v, f) => {   // 算盤牆：四層兩排大算盤，珠子自己上上下下
  ccSh(g, 0, 38, 32); const W = CCT.dk; ccL(g, (q) => { ddBox(q, 0, 0, 32, 39, W); R(q, W[4], 1, 0, 30, 1); });
  for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) { const x = 2 + c * 15, y = 2 + r * 9; ccBox(g, x, y, 13, 8, DDT.wb); R(g, '#2e2028', x + 1, y + 1, 11, 6); R(g, DDT.wb[3], x + 1, y + 3, 11, 1);
    for (let i = 0; i < 4; i++) { const bx = x + 2 + i * 3 - (i > 2 ? 1 : 0), up = h2(r, c * 5 + i, 3120 + f) < .5, T = (i + r) % 3 ? DDT.og : DDT.tl; R(g, DDT.wb[1], bx, y + 1, 1, 6); R(g, T[3], bx, y + (up ? 1 : 2), 2, 1); R(g, T[4], bx, y + (up ? 4 : 5), 2, 1); R(g, T[2], bx, y + (up ? 5 : 6), 2, 1); } }
});
ccDef('HST_DESK', 0, (g) => {   // 賬桌：三摞賬本壓著水紋鎮紙、銅燈、硯台
  efTable(g, 10, 20, CCT.dk); ccL(g, (q) => efBook(q, 3, 9, 6, 3, DDT.tl)); ccL(g, (q) => efBook(q, 10, 9, 5, 2, DDT.nb)); ccL(g, (q) => efBook(q, 16, 9, 6, 4, DDT.lq)); R(g, CCT.gd[4], 5, 4, 2, 1); R(g, CCT.gd[4], 12, 6, 2, 1);
  ccL(g, (q) => { ddPot(q, 25, 7, [3, 3, 5], CCT.gd); }); ddFlm(g, 25, 7, 0); ccL(g, (q) => { ddBox(q, 28, 10, 3, 3, CCT.sl, 0); });
});
ccDef('NSB_SKYT', 380, (g, v, f) => {   // 天燈案：三盞糊好的天燈輪流亮，一張寫願的紙與筆
  efTable(g, 12, 24, DDT.lq); for (let i = 0; i < 3; i++) { const x = 3 + i * 7, y = 2 + (i % 2), on = (f + i) % 4 < 2; ccL(g, (q) => { ddBox(q, x, y, 6, 10, ['#d89a50', '#f0b860', on ? '#ffe098' : '#f4d8a4', on ? '#fff0c0' : '#fbe8c4', '#fff8e4'], 2); R(q, DDT.lq[2], x + 1, y + 9, 4, 1); }); R(g, on ? '#ffb040' : '#e89a58', x + 2, y + 6, 2, 3); R(g, on ? '#fff8dc' : '#ffd890', x + 2, y + 7, 1, 1); R(g, '#d8483a', x + 2, y + 3, 2, 1); }
  ccL(g, (q) => ddPaper(q, 24, 11, 6, 5)); ccL(g, (q) => { for (let i = 0; i < 6; i++) R(q, i > 4 ? OUT : CCT.wd[3], 29 - (i >> 1), 5 + i, 1, 1); });
});
ccDef('NSB_DBOAT', 200, (g, v, f) => {   // 龍舟：圓眼大龍頭、鱗紋船身，六個大頭小人划槳，船尾一面鼓
  const T = [ramp('#d84a34'), ramp('#3f9a74'), ramp('#eaa83a')][v], b = f & 1; ccWake(g, 0, 18, 48, f, 'rgba(216,240,248,.75)');
  for (let i = 0; i < 6; i++) { const x = 8 + i * 5, S = [CCT.rd, DDT.bl, DDT.yl][(i + v) % 3]; ccL(g, (q) => { R(q, S[2], x, 8 + b, 4, 3); R(q, '#f4c8a0', x, 4 + b, 4, 4); R(q, '#3a2a30', x, 3 + b, 4, 2); R(q, S[3], x, 5 + b, 4, 1); }); R(g, OUT, x + 2, 6 + b, 1, 1); }
  ccL(g, (q) => { for (let x = 3; x < 43; x++) { const u = (x - 23) / 20, t = 10 + b - Math.round(Math.pow(Math.abs(u), 4) * 2), h = 7 - Math.round(u * u * 3); for (let j = 0; j < h; j++) R(q, j === 0 ? DDT.yl[4] : T[j < 3 ? ((x + j) % 4 ? 3 : 4) : j > h - 2 ? 1 : (x + j) % 4 ? 2 : 1], x, t + j, 1, 1); } R(q, T[3], 1, 4 + b, 2, 6); R(q, DDT.yl[3], 0, 3 + b, 2, 3); R(q, T[2], 3, 8 + b, 2, 3); });
  ccL(g, (q) => { ddPot(q, 39, 6 + b, [5, 5, 5], CCT.rd); R(q, CCT.cl[4], 37, 5 + b, 5, 1); });
  ccL(g, (q) => { ddBox(q, 40, 6 + b, 4, 6, T); ddBox(q, 40, 2 + b, 7, 6, T); R(q, T[3], 45, 5 + b, 3, 2); R(q, DDT.yl[4], 40, 0 + b, 1, 3); R(q, DDT.yl[4], 43, 0 + b, 1, 2); R(q, DDT.yl[3], 39, 5 + b, 1, 5); }); R(g, '#ffffff', 43, 3 + b, 2, 2); R(g, OUT, 44, 4 + b, 1, 1); R(g, '#fff', 45, 7 + b, 2, 1);
  for (let i = 0; i < 6; i++) { const x = 9 + i * 5 + [2, 0, -2, 0][f]; R(g, OUT, x + 1, 11 + b, 1, 6); R(g, DDT.wh[3], x, 11 + b, 1, 5); R(g, DDT.wh[4], x - 1, 16, 3, 2); }
});
