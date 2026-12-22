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
function ccL(g, fn, ol = OUT) {
  const W = g.canvas.width, H = g.canvas.height, [c, q] = mkc(W, H); fn(q);
  const d = q.getImageData(0, 0, W, H).data, a = (x, y) => x >= 0 && y >= 0 && x < W && y < H && d[(y * W + x) * 4 + 3] > 200;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!a(x, y) && (a(x - 1, y) || a(x + 1, y) || a(x, y - 1) || a(x, y + 1))) R(g, ol, x, y, 1, 1);
  g.drawImage(c, 0, 0);
}
// 只留 test(x,y) 為真的像素
function ccMask(q, paint, test) {
  const W = q.canvas.width, H = q.canvas.height, [c, m] = mkc(W, H); paint(m);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!test(x, y)) m.clearRect(x, y, 1, 1);
  q.drawImage(c, 0, 0);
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
