'use strict';
/* V2-9I 攤位差異化：十六種貨十六種攤型（剪影不同），鎮的味道留在材料與布色；貨照存貨分四段；幌子是那樣貨的道具圖示；空攤架、自己的攤、捐修的棚飾也跟著換。
 * 圖 32×54，站兩格寬，底貼地（地面線 y 50）。攤主的臉在 x 4–12、y 22–28，那一塊每一攤都留空（tests/stall2.js 會量）；上緣 y 0＝攤子那格往上 38 像素，碰不到再後面一排的臉。
 * 接在 art_market.js（六鎮的順序、十六種貨的順序）、market.js、market2.js 後面；OVAR 仍然只記貨種，存貨、布色、小東西、晴雨、日夜由 yiVar 每幀算成編號，用到才畫。 */
const YI_H = 54, YI_G = 50;
// 每鎮四組布色：[主色, 配色]，同一排錯開用
const YI_CL = [
  [['#d2553c', '#f6e6c8'], ['#e09a3c', '#fbeccc'], ['#5f8a5a', '#f2e4c0'], ['#8a4a6a', '#f0d8b0']],
  [['#4f7ab0', '#dfe6ee'], ['#8a78b0', '#e8e0f0'], ['#3f8a80', '#dcece0'], ['#b06a4a', '#f0e0c8']],
  [['#d04a34', '#f4e4bc'], ['#e2a030', '#f6e8c4'], ['#2f8f94', '#f4e4bc'], ['#7a5aa0', '#f2dcb4']],
  [['#3f62a8', '#f0c860'], ['#a83c4c', '#f4e4c4'], ['#3f8068', '#f0c860'], ['#7a4a90', '#f4dcc0']],
  [['#3f74b8', '#f6f4ec'], ['#4a9a80', '#f6f4ec'], ['#7a68b0', '#f6f4ec'], ['#c86a7a', '#f6f0e8']],
  [['#e05040', '#ffe0a0'], ['#f0a83c', '#fff0c0'], ['#d85a8a', '#ffe4d0'], ['#3f9a8a', '#f8f0c0']]
].map(L => L.map(p => p.map(ramp)));
const YI_POSTT = [CCT.wd, CCT.dk, DDT.wh, CCT.dk, XAM_BM, XAM_BM];
const YI_CLAY = ['#b8623c', '#8c8494', '#d0a060', '#7a7486', '#c8b498', '#c4683c'].map(ramp);
const YI_STRAW = ['#c8a050', '#b09a68', '#dcbc70', '#a89058', '#c8b070', '#7aa84a'].map(ramp);
const YI_ICO = { bing: 'xam_bing', mian: 'xam_mian', tang: 'xam_hulu', kao: 'xam_chuan', guo: 'berry', yu: 'river_fish', rou: 'meat', cai: 'cabbage', bu: 'fsg_silk', tao: 'se_jar', zhu: 'hat', tie: 'hoe', yao: 'herb_zx', shu: 'bk_ying_yu', pi: 'boots', yan: 'salt' };

/* ---------- 零件 ---------- */
// 道具圖示縮成 n×n：每一塊取最多的那個顏色，外框的深色讓一點，縮了還認得
const YI_IC = new Map();
function yiIcon(id, n = 12) {
  const key = id + n; if (YI_IC.has(key)) return YI_IC.get(key);
  const d = itemIcon16(id).getContext('2d').getImageData(0, 0, 16, 16).data, [c, g] = mkc(n, n), u = 16 / n;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const m = {}; let no = 0, all = 0, top = null;
    for (let j = Math.floor(y * u); j < Math.ceil((y + 1) * u); j++) for (let i = Math.floor(x * u); i < Math.ceil((x + 1) * u); i++) {
      const k = (j * 16 + i) * 4; all++; if (d[k + 3] < 128) { no++; continue; }
      const s = `rgb(${d[k]},${d[k + 1]},${d[k + 2]})`; m[s] = (m[s] || 0) + (d[k] + d[k + 1] + d[k + 2] < 160 ? .4 : 1); if (!top || m[s] > m[top]) top = s;
    }
    if (top && no <= all / 2) R(g, top, x, y, 1, 1);
  }
  YI_IC.set(key, c); return c;
}
// 柱：每鎮一種料（紅磚腳、鐵箍、土墩、毛邊、竹節、紮紅繩）
function yiPost(q, C, x, y, b = YI_G) {
  const t = C.t; if (t >= 4) { xamBam(q, x, y, b + 1 - y); if (t === 5) R(q, '#d8483a', x, y + 5, 2, 2); return; }
  ddLeg(q, x, y, b + 1 - y, C.P); R(q, C.P[4], x, y, 2, 1);
  if (t === 1) for (let j = y + 5; j < b - 4; j += 12) ddHoop(q, x, j, 2);
  if (b < YI_G) return;
  if (t === 0) { ccBrick(q, x - 1, b - 4, 4, 5, CCT.br, 3, 4, x); R(q, CCT.br[4], x - 1, b - 4, 3, 1); }
  if (t === 2) ddBox(q, x - 1, b - 3, 4, 4, YI_CLAY[2], 1);
  if (t === 3) { R(q, XAM_FUR[3], x, y + 3, 2, 2); R(q, XAM_FUR[1], x, y + 5, 2, 1); }
}
const yiBar = (q, C, x, y, w) => { R(q, C.P[4], x, y, w, 1); R(q, C.P[2], x, y + 1, w, 1); if (C.t >= 4) for (let i = x + 4; i < x + w; i += 7) R(q, C.P[0], i, y, 1, 2); };
// 台面與正面
function yiLip(q, C, x, y, w) {
  const T = [DDT.wb, CCT.dk, DDT.wh, XAM_FUR, XAM_BM, XAM_BM][C.t]; R(q, T[4], x, y, w, 1); R(q, T[3], x, y + 1, w, 1); R(q, T[1], x, y + 2, w, 1);
  if (C.t === 3) for (let i = x; i < x + w; i += 3) R(q, T[2], i, y + 2, 1, 2);
}
function yiFront(q, C, x, y, w, h) {
  const t = C.t; ccMask(q, (m) => {
    if (t === 0) ccBrick(m, x, y, w, h, CCT.br, 4, 7, 3);
    if (t === 1) { ccPlank(m, x, y, w, h, DDT.wh, 5, x); for (const a of [x, x + w - 3]) for (const b of [y, y + h - 3]) { R(m, CCT.ir[3], a, b, 3, 3); R(m, CCT.ir[4], a, b, 1, 1); } }
    if (t === 2) { ddBox(m, x, y, w, h, CCT.rd, 0); for (let i = 0; i < w; i++) { const d = Math.abs(i % 7 - 3); R(m, '#3f9a9a', x + i, y + (h >> 1) - 2 + d, 1, Math.max(1, 5 - d * 2)); } R(m, DDT.yl[3], x, y, w, 1); for (let i = 0; i < w; i += 2) R(m, DDT.yl[3], x + i, y + h - 1, 1, 1); }
    if (t === 3) { ddBox(m, x, y, w, h, DDT.nb, 0); for (let i = 0; i < w; i += 6) { R(m, DDT.nb[1], x + i + 5, y, 1, h); R(m, DDT.yl[3], x + i + 2, y + (h >> 1), 1, 1); } }
    if (t === 4) { R(m, XAM_BM[0], x, y, w, h); for (let i = 0; i < w; i += 3) { R(m, XAM_BM[3], x + i, y, 1, h); R(m, XAM_BM[2], x + i + 1, y, 1, h); } R(m, XAM_BM[4], x, y + 2, w, 1); R(m, XAM_BM[1], x, y + 3, w, 1); }
    if (t === 5) { ddWeave(m, x, y, w, h, XAM_MAT, 0); R(m, '#d8483a', x, y + (h >> 1), w, 1); R(m, '#f0c04c', x, y + (h >> 1) + 1, w, 1); }
  }, (i, j) => i >= x && i < x + w && j >= y && j < y + h);
}
const yiTable = (q, C, x, y, w) => { yiFront(q, C, x + 1, y + 3, w - 2, YI_G - y - 2); yiLip(q, C, x, y, w); };
// 布：fn(x, y) 給 0–4 的明暗（-1 不畫），花紋照鎮：條紋、素帆布帶補丁、氈毯菱花、棉被絎線、藍印花、大葉
function yiCloth(q, C, x0, y0, w, h, fn) {
  const { t, A, B } = C;
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
    let s = fn(x, y), T = A; if (s < 0 || s === undefined) continue; const u = x + 64, v = y + 64;
    if (t === 0) T = (u >> 2) & 1 ? A : B;
    if (t === 1) { if (u % 11 === 0) s--; if (u % 22 > 5 && u % 22 < 10 && v % 14 > 3 && v % 14 < 8) T = B; }
    if (t === 2) { T = B; if (Math.abs(u % 8 - 4) + Math.abs(v % 8 - 4) < 3) T = A; }
    if (t === 3) { if (u % 6 === 5) s--; if (u % 6 === 2 && v % 6 === (u % 12 < 6 ? 2 : 5)) T = B; }
    if (t === 4) { const i = u % 8, j = v % 7; if ((i === 3 && j > 1 && j < 5) || (j === 3 && i > 1 && i < 5)) T = B; }
    if (t === 5) { const i = u % 6; T = (u / 6 | 0) & 1 ? A : XAM_LEAF; if (i === 2) s++; if (i === 5) s--; }
    R(q, T[Math.max(0, Math.min(4, s))], x, y, 1, 1);
  }
}
// 六種遮的：條紋棚、大傘、平頂、茅草、車篷、斜篷
const yiAwn = (q, C, x, y, w, h = 9) => { yiCloth(q, C, x, y, w, h + 2, (i, j) => { const r = j - y, k = (i - x) % 4; return r >= h + (k === 0 || k === 3 ? 0 : 1) ? -1 : r === 0 ? 4 : r < 3 ? 3 : r < h - 1 ? 2 : 1; }); R(q, C.A[4], x + 1, y, w - 2, 1); };
function yiUmb(q, C, cx, y, rx, h) {
  yiCloth(q, C, cx - rx, y, rx * 2, h + 3, (i, j) => { const u = (i + .5 - cx) / rx, top = y + 1 + h * .72 * u * u, seg = Math.abs(((u + 1) * 3) % 1 - .5) * 2, bot = y + h - Math.abs(u) * 1 + (1 - seg) * 2.4; return j < top || j > bot ? -1 : j < top + 1.4 ? 4 : seg > .84 ? 1 : (u < -.3 ? 3 : u < .35 ? 2 : 1) + (j < top + 4 ? 1 : 0); });
  R(q, C.P[1], cx - 1, y - 1, 2, 2); R(q, DDT.br[3], cx - 1, y, 2, 1);
}
const yiFlat = (q, C, x, y, w, top = 5, drop = 5) => { yiCloth(q, C, x, y, w, top + drop, (i, j) => { const r = j - y, ins = r < top ? Math.max(0, 2 - r) : 0; return i < x + ins || i >= x + w - ins ? -1 : r === 0 ? 4 : r < top ? 3 : r === top ? 4 : r === top + drop - 1 ? 1 : 2; }); R(q, C.B[3], x, y + top + drop - 2, w, 1); };
function yiThatch(q, C, x, y, w, h) {   // 中間高、兩邊垂：像一頂大斗笠
  const T = YI_STRAW[C.t], mid = (w - 1) / 2;
  for (let i = 0; i < w; i++) { const u = Math.abs(i - mid) / mid, a = Math.round(u * h * .74), b = h - Math.round((1 - u) * 1.5) + Math.round(h2(i, 0, 91) * 2); for (let j = a; j < b; j++) R(q, T[j < a + 1 ? 4 : j > b - 3 ? 1 : j < a + 3 ? 3 : h2(i, j >> 2, 92) < .3 ? 3 : (i + 1) % 3 ? 2 : 1], x + i, y + j, 1, 1); if (u < .8) R(q, C.A[2], x + i, y + a + 4, 1, 2); }
  R(q, C.A[3], x + (w >> 1) - 2, y - 1, 4, 3); R(q, C.A[4], x + (w >> 1) - 2, y - 1, 3, 1);
}
const yiHood = (q, C, x, y, w, h, b) => { yiCloth(q, C, x, y, w, b - y, (i, j) => { const u = Math.abs((i + .5 - x) / w * 2 - 1), top = y + Math.round((1 - Math.sqrt(1 - Math.pow(u, 3.2))) * h), inn = u > .86 ? 99 : y + h * .62 + u * u * 4; return j < top || (j > inn) ? -1 : j <= top ? 4 : j > inn - 1 ? 0 : (i - x) % 8 === 7 ? 1 : j < top + 3 ? 3 : u > .86 && i > x + w / 2 ? 1 : 2; }); };
const yiSlant = (q, C, x, w, y0, y1, h = 8) => { yiCloth(q, C, x, Math.min(y0, y1), w, Math.abs(y1 - y0) + h + 2, (i, j) => { const t = Math.round(y0 + (y1 - y0) * (i - x) / (w - 1)), r = j - t; return r < 0 || r >= h + (i % 4 < 2 ? 1 : 0) ? -1 : r === 0 ? 4 : r < 3 ? 3 : r < h - 1 ? 2 : 1; }); };
// 吊著的燈：天黑才掛出來
const yiLamp = (g, C, x, y) => { if (C.nt) ddLantern(g, x, y, 6, 6, C.t === 5 ? CCT.rd : DDT.og, C.f); };
// 熱氣、煙：四格往上飄，圓圓一團
function yiPuff(g, C, x, y, n = 3, h = 12, c = '#fbf6ee') { for (let i = 0; i < n; i++) { const u = ((i + C.f / 4) / n) % 1, r = u < .3 ? 1 : 2; g.globalAlpha = .85 - u * .6; R(g, c, Math.round(x + Math.sin(u * 6 + i) * 1.6) - r + 1, Math.round(y - u * h) - r, r * 2, r * 2 - 1); if (r > 1) R(g, c, Math.round(x + Math.sin(u * 6 + i) * 1.6), Math.round(y - u * h) - r - 1, 2, r * 2 + 1); } g.globalAlpha = 1; }
// 幌子的板：cx、cy 是中心，每種貨一個形狀，圖示 12×12 貼在上面
const YI_PAPER = ramp('#f4ead0');
const YI_SIGN = {
  bing: (q, x, y, C) => { ddBall(q, x, y, 7.5, 7.5, CCT.rd); ddBall(q, x, y, 6, 6, YI_PAPER); },
  mian: (q, x, y, C) => { R(q, C.B[3], x - 7, y - 7, 14, 13); R(q, C.A[3], x - 7, y - 7, 14, 2); for (let i = 0; i < 7; i++) R(q, C.A[2], x - 7 + i * 2, y + 6, 1, 2); },
  tang: (q, x, y, C) => { for (let j = 0; j < 14; j++) { const w = 15 - Math.max(0, j - 5); R(q, C.B[j ? 3 : 4], x - 7, y - 7 + j, w, 1); } R(q, C.A[2], x - 7, y - 7, 1, 14); },
  kao: (q, x, y) => { const T = YI_PAPER; ddBall(q, x, y - .5, 8, 7, ramp('#9ab05a')); ddBall(q, x, y - .5, 6.8, 6, T); for (let i = -6; i < 7; i += 3) R(q, T[1], x + i, y - 5, 1, 10); R(q, DDT.wb[2], x - 1, y + 5, 2, 5); },
  guo: (q, x, y, C) => { ddBox(q, x - 7, y - 6, 14, 12, C.B, 2); for (const i of [-5, -1, 3]) R(q, C.A[2], x + i, y + 6, 2, 1); },
  yu: (q, x, y) => { const T = DDT.wh; ddBall(q, x - 1, y, 7.5, 5.5, T); for (let i = 0; i < 4; i++) R(q, T[2], x + 5 + i, y - 2 - i, 1, 4 + i * 2); },
  rou: (q, x, y) => { ddBox(q, x - 7, y - 6, 14, 12, DDT.wh, 0); for (const i of [-6, 5]) for (const j of [-5, 4]) R(q, CCT.ir[2], x + i, y + j, 1, 1); },
  cai: (q, x, y) => { ddBall(q, x, y, 7.5, 6.5, ramp('#e8dca0')); R(q, DDT.lf[2], x + 5, y - 6, 3, 3); R(q, DDT.lf[3], x + 5, y - 6, 2, 1); },
  bu: (q, x, y, C) => { R(q, DDT.tl[2], x - 7, y - 7, 14, 13); for (let i = 0; i < 4; i++) R(q, DDT.tl[1], x - 6 + i * 4, y + 6, 2, 1); R(q, DDT.tl[4], x - 7, y - 7, 14, 1); },
  tao: (q, x, y) => { ddPot(q, x, y - 8, [8, 7, 10, 13, 15, 16, 16, 16, 16, 15, 14, 13, 11, 9], ramp('#ecd8a8')); },
  zhu: (q, x, y) => { ddBall(q, x, y, 8.5, 8.5, XAM_BM); ddBall(q, x, y, 7, 7, YI_PAPER); },
  tie: (q, x, y) => { for (let j = 0; j < 14; j++) { const w = j < 8 ? 14 : 14 - (j - 7) * 2; R(q, CCT.ws[j ? 2 : 4], x - (w >> 1), y - 7 + j, w, 1); } },
  yao: (q, x, y, C) => { for (let j = -8; j <= 8; j++) { const w = 9 - Math.abs(j); R(q, C.B[j < 0 ? 4 : 3], x - w, y + j, w * 2, 1); R(q, DDT.gn[2], x - w, y + j, 1, 1); R(q, DDT.gn[1], x + w - 1, y + j, 1, 1); } },
  shu: (q, x, y) => { R(q, CCT.cl[4], x - 6, y - 7, 12, 14); R(q, DDT.wb[2], x - 8, y - 8, 16, 2); R(q, DDT.wb[2], x - 8, y + 6, 16, 2); R(q, DDT.br[3], x - 8, y - 8, 1, 2); R(q, DDT.br[3], x + 7, y + 6, 1, 2); },
  pi: (q, x, y) => { const T = XAM_FUR; ddBall(q, x, y, 6.5, 7, T); for (const [i, j] of [[-7, -6], [4, -6], [-7, 4], [4, 4]]) R(q, T[2], x + i, y + j, 3, 3); },
  yan: (q, x, y, C) => { for (let j = -8; j < 8; j++) { const w = 9 - Math.round(Math.abs(j + .5)); R(q, DDT.nb[j < 0 ? 3 : 2], x - w, y + j, w * 2, 1); } }
};
function yiSign(g, C, x, y, k = C.k) { ccL(g, (q) => YI_SIGN[k](q, x, y, C)); if (k === 'kao') return ccL(g, (q) => { for (const [i, T] of [[-3, DDT.po], [1, DDT.og]]) { R(q, DDT.wh[1], x + i + 1, y - 6, 1, 11); for (let j = 0; j < 3; j++) { R(q, T[2], x + i, y - 5 + j * 3, 3, 2); R(q, T[4], x + i, y - 5 + j * 3, 1, 1); } } }, DDT.po[0]);
  const c = yiIcon(YI_ICO[k]); if (k === 'zhu') g.drawImage(c, 0, 0, 12, 9, x - 6, y - 5, 12, 9); else g.drawImage(c, x - 6, y - 6);   // 斗笠的紅帶子貼在圓板上像一張嘴，不畫
}
// 躺著看得到口的器皿：上面一圈橢圓的口，下面圓肚收窄
function yiTub(q, x, y, w, h, T, inn) {
  const r = Math.max(2, w / 6 | 0); ddPot(q, x + w / 2, y + r, [...Array(h - r)].map((_, j) => Math.round(w - Math.max(0, j - 1) * w / h / 4)), T);
  ddBall(q, x + w / 2, y + r, w / 2, r + .5, [T[3], T[3], T[4], T[4], T[4]]); ddBall(q, x + w / 2, y + r, w / 2 - 1.5, r - .5, inn);
}
// 斜擺的淺筐：口是一塊橢圓，前緣一圈編紋
function yiBask(q, x, y, w, h, T = DDT.sk) { ddBall(q, x + w / 2, y + 3, w / 2, 3.4, [T[1], T[1], T[1], T[2], T[2]]); ddWeave(q, x, y + 3, w, h - 3, T, 1); R(q, T[4], x, y + 3, w, 1); }
// 直掛的魚
const yiHang = (q, x, y, T) => { ddBall(q, x, y + 5, 2.4, 4.6, T); R(q, T[2], x - 2, y + 10, 4, 1); R(q, T[1], x - 3, y + 11, 2, 1); R(q, T[1], x + 1, y + 11, 2, 1); R(q, OUT, x - 1, y + 2, 1, 1); R(q, T[4], x - 1, y + 5, 1, 2); };
const yiHulu = (q, x, y, dx = 0) => { R(q, DDT.wh[4], x + 1 + dx, y - 1, 1, 1); for (let j = 0; j < 3; j++) { R(q, CCT.rd[3], x + dx * (1 - j), y + j * 3, 3, 3); R(q, '#ffd8c8', x + dx * (1 - j), y + j * 3, 1, 1); R(q, CCT.rd[1], x + 2 + dx * (1 - j), y + j * 3 + 2, 1, 1); } R(q, DDT.wh[3], x + 1 - dx, y + 9, 1, 2); };

/* ---------- 十六種攤型：g 主體、a 會積雪會淋濕的那一層（棚、傘、架頂）；C.n(k) 照存貨剩幾樣 ---------- */
const YI_BREAD = ramp('#e8b45c'), YI_NOOD = ramp('#f2dc9c');
const YI_FORM = {
  // 餅：半邊小布篷；一座圓肚泥爐，鐵鏊上的餅疊得比人高
  bing: (g, a, C) => {
    ccL(g, (q) => { yiPost(q, C, 0, 12); yiLip(q, C, 0, 36, 16); ddLeg(q, 13, 39, 12, C.P); });
    ccL(g, (q) => { ddPot(q, 24, 30, [12, 14, 15, 16, 16, 16, 16, 16, 16, 16, 16, 16, 16, 16, 16, 15, 15, 14, 14, 13, 13], YI_CLAY[C.t]); R(q, CCT.ir[3], 16, 28, 16, 1); R(q, CCT.ir[1], 16, 29, 16, 1); R(q, CCT.ir[4], 17, 28, 5, 1); });
    ccArch(g, 19, 37, 10, 12, OUT); ccArch(g, 20, 38, 8, 11, '#3a1620'); ccFire(g, 24, 49, 7, 9, C.f);
    for (const [x, n, k] of [[27, 5, 2], [20, 3, 1]]) for (let i = 0; i < C.n(n); i++) ccL(g, (q) => { const X = x - (k > 1 && i % 3 === 1 ? 1 : 0), Y = 26 - i * 3; R(q, YI_BREAD[4], X - 3, Y - 1, 6, 1); R(q, YI_BREAD[3], X - 4, Y, 8, 1); R(q, YI_BREAD[1], X - 3, Y + 1, 7, 1); R(q, DDT.wt[4], X - 1 + i % 2, Y - 1, 1, 1); });
    ccL(g, (q) => { R(q, DDT.wh[3], 3, 35, 12, 1); for (let i = 0; i < C.n(3); i++) { ddBall(q, 4.5 + i * 4.4, 34, 2.4, 1.9, YI_BREAD); R(q, DDT.py[2], 4 + i * 4, 33, 1, 1); } });
    yiPuff(g, C, 19, 20, 3, 13); yiSign(g, C, 7, 46);
    ccL(a, (q) => yiAwn(q, C, 0, 7, 19, 8));
  },
  // 麵：挑擔的麵攤：左邊碗櫃、右邊爐上一口大鍋，竹架上掛著一排麵，前面一條長凳
  mian: (g, a, C) => {
    ccL(g, (q) => { ddBox(q, 0, 35, 14, 15, DDT.wb, 1); R(q, DDT.wb[0], 1, 38, 12, 1); });
    ccL(g, (q) => { for (let i = 0; i < C.n(4); i++) { ddBowl(q, 1 + (i & 1) * 6, 33 - (i >> 1) * 2, i & 1 ? CCT.rd : DDT.wt, DDT.yl[3]); } });
    ccL(g, (q) => { ddPot(q, 23, 36, [12, 13, 14, 14, 14, 14, 13, 13, 12, 12, 12], YI_CLAY[C.t]); }); ccArch(g, 19, 40, 8, 7, '#3a1620'); ccFire(g, 23, 47, 6, 6, C.f);
    ccL(g, (q) => { ddPot(q, 23, 28, [16, 17, 17, 16, 15, 13, 10, 8], CCT.ir); R(q, CCT.ir[4], 15, 28, 16, 1); R(q, C.s > 2 ? CCT.ir[1] : DDT.yl[4], 16, 29, 14, 1); });
    ccL(a, (q) => { for (let j = 0; j < 22; j++) { const x = Math.round(14 - Math.sqrt(1 - (1 - j / 22) ** 2) * 14); R(q, C.P[3], x, 5 + j, 2, 1); } R(q, C.P[3], 0, 27, 1, 9); yiBar(q, C, 12, 4, 20); yiPost(q, C, 30, 2, 36); R(q, C.P[2], 14, 4, 2, 22); });
    for (let i = 0; i < C.n(6); i++) ccL(g, (q) => { const x = 17 + i * 2, h = 13 + (i * 5 % 3); R(q, YI_NOOD[i & 1 ? 3 : 4], x, 5, 1, h); R(q, YI_NOOD[2], x + 1, 5, 1, h - 1); }, YI_NOOD[1]);
    yiPuff(g, C, 20, 27, 4, 22); yiPuff(g, C, 27, 26, 3, 16);
    yiSign(g, C, 7, 42);
    ccL(g, (q) => { R(q, DDT.wh[4], 10, 45, 22, 1); R(q, DDT.wh[2], 10, 46, 22, 1); R(q, DDT.wh[1], 10, 47, 22, 1); for (const x of [12, 28]) ddLeg(q, x, 48, 4, DDT.wh); });
  },
  // 糖：沒有棚，一根高高的草把子插滿糖葫蘆；小桌上吹好的糖人
  tang: (g, a, C) => {
    ccL(g, (q) => { ddLeg(q, 22, 2, 48, DDT.wh); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) R(q, DDT.wh[s < 0 ? 3 : 1], 22 + s * (i + 1), 45 + i, 2, 1); });
    for (const [x, y, d] of [[14, 5, -1], [28, 4, 1], [13, 14, -1], [29, 13, 1]].slice(0, C.n(4))) ccL(g, (q) => yiHulu(q, x, y, d));
    ccL(a, (q) => { ddPot(q, 23, 3, [8, 10, 11, 12, 12, 12, 11, 12, 12, 12, 12, 11, 11, 12, 12, 12, 12, 11, 10, 8], DDT.st); for (const y of [9, 17]) { R(q, C.A[3], 17, y, 11, 1); R(q, C.A[1], 17, y + 1, 11, 1); } for (let i = 0; i < 6; i++) R(q, DDT.st[1], 18 + i * 2, 4 + i % 3, 1, 3); });
    for (const [x, y] of [[21, 0], [17, 10], [25, 9], [21, 13]].slice(0, C.n(4))) ccL(g, (q) => yiHulu(q, x, y)); C.over = [[21, 0], [17, 10], [25, 9], [21, 13]].slice(0, C.n(4));
    ccL(g, (q) => { R(q, C.P[4], 1, 37, 14, 1); R(q, C.P[2], 1, 38, 14, 2); for (const x of [2, 12]) ddLeg(q, x, 40, 11, C.P); R(q, C.P[1], 3, 45, 10, 1); });
    const Z = DDT.og; [[1, (q) => { ddBall(q, 4, 34, 2.6, 2, Z); ddBall(q, 2.4, 32.6, 1.3, 1.3, Z); R(q, Z[3], 6, 32, 1, 2); }], [2, (q) => { ddBall(q, 11, 34, 2.8, 1.7, DDT.yl); R(q, DDT.yl[3], 13, 32, 2, 1); R(q, DDT.yl[4], 9, 32, 1, 1); }]].slice(0, C.n(2)).forEach(([, f]) => ccL(g, (q) => { f(q); R(q, DDT.wh[4], 4, 36, 1, 1); R(q, DDT.wh[4], 11, 36, 1, 1); }));
    yiSign(g, C, 25, 35);
  },
  // 烤串：長長的炭槽架在細腳上，一排肉串，煙往上冒；斜拉的單片布篷；幌子是大蒲扇
  kao: (g, a, C) => {
    ccL(g, (q) => { yiPost(q, C, 29, 3); });
    ccL(g, (q) => { for (const x of [4, 15, 27]) { R(q, CCT.ir[2], x, 41, 1, 10); R(q, CCT.ir[1], x + 1, 41, 1, 10); } R(q, CCT.ir[1], 5, 47, 23, 1); ddBox(q, 0, 36, 32, 6, CCT.ir, 1); });
    for (let i = 0; i < 14; i++) { const h = (i * 7 + C.f * 3) % 5; R(g, h < 2 ? '#ffb84a' : h < 4 ? '#ee6a30' : '#a8342a', 2 + i * 2, 37, 2, 1); R(g, h < 1 ? '#ffe6a0' : '#8a2a28', 2 + i * 2, 38, 2, 1); }
    for (let i = 0; i < C.n(7); i++) ccL(g, (q) => { const x = 29 - i * 4, y = x < 14 ? 33 : 26; if (x < 14) { ddBox(q, x - 1, 33, 3, 3, DDT.po, 1); return; } R(q, DDT.wh[4], x, y - 2, 1, 12); for (let j = 0; j < 3; j++) { ddBox(q, x - 1, y + j * 3, 3, 3, j === 1 ? DDT.og : DDT.po, 0); R(q, j === 1 ? DDT.gn[3] : DDT.po[4], x - 1, y + j * 3, 1, 1); } });
    if (C.s < 3) { yiPuff(g, C, 19, 26, 4, 20, '#e8e2e0'); yiPuff(g, C, 25, 24, 3, 16, '#f4eeea'); }
    yiSign(g, C, 9, 43);
    ccL(a, (q) => yiSlant(q, C, 0, 32, 12, 0, 7));
  },
  // 果子：一把大油紙傘；右邊一大筐堆成尖，左邊地上一只淺筐
  guo: (g, a, C) => {
    const F = [[CCT.rd, DDT.yl, DDT.og], [DDT.gn, DDT.og, CCT.rd], [DDT.og, DDT.gn, DDT.pu], [CCT.rd, DDT.sn, DDT.pu], [DDT.og, DDT.pu, DDT.gn], [DDT.yl, DDT.pk, DDT.og]][C.t];
    ccL(g, (q) => { ddLeg(q, 15, 8, 43, C.P); });
    const heap = (x, y, w, h, T, n, U = T) => { ccL(g, (q) => yiBask(q, x, y, w, h)); const L = [], m = Math.floor(w / 4.8); for (let r = 0; r < m; r++) for (let i = 0; i < m - r; i++) L.push([x + w / 2 + (i - (m - r - 1) / 2) * 4.8, y + 2 - r * 3.6, r]); L.slice(0, C.n(n)).forEach(([X, Y, r]) => ccL(g, (q) => { ddBall(q, X, Y, 2.8, 2.7, r & 1 ? U : T); R(q, DDT.lf[2], Math.round(X), Math.round(Y) - 3, 1, 1); })); };
    heap(16, 36, 16, 15, F[1], 6, F[2]); heap(0, 43, 14, 8, F[0], 2);
    yiSign(g, C, 24, 45);
    ccL(a, (q) => yiUmb(q, C, 16, 1, 16, 12));
  },
  // 魚：茅草披；竹竿上掛著魚乾，地上一大一小兩只木盆，看得到水
  yu: (g, a, C) => {
    const T = [DDT.bl, DDT.gl, DDT.og, CCT.ic, DDT.tl, DDT.og][C.t], W = [DDT.bl[4], '#dff2fa', DDT.bl[4], DDT.bl[3], DDT.bl[3]];
    ccL(g, (q) => { yiPost(q, C, 0, 16); yiPost(q, C, 30, 16); yiBar(q, C, 15, 20, 16); });
    [[17.5, T], [22.5, DDT.wt], [27.5, T]].slice(0, C.n(3)).forEach(([x, c]) => ccL(g, (q) => yiHang(q, x, 21, c)));
    const swim = (x, y, c, k) => ccL(g, (q) => { const d = (C.f + k) & 2 ? 1 : 0; ddBall(q, x + d, y, 3.2, 1.7, c); R(q, c[2], Math.round(x) + 3 + d, y - 2, 1, 3); R(q, OUT, Math.round(x) - 2 + d, y - 1, 1, 1); });
    ccL(g, (q) => { yiTub(q, 1, 44, 9, 7, DDT.wh, W); ddHoop(q, 2, 48, 7); }); if (C.n(2) > 0) swim(5, 45, DDT.wt, 2);
    ccL(g, (q) => { yiTub(q, 13, 35, 19, 16, DDT.wb, W); ddHoop(q, 14, 42, 17); ddHoop(q, 15, 47, 15); });
    for (const [x, y, k] of [[18, 37, 0], [25, 39, 1]].slice(0, C.n(2))) swim(x, y, T, k);
    R(g, '#fff', 16 + C.f, 39, 3, 1); R(g, '#fff', 26 - C.f, 36, 2, 1);
    ccL(a, (q) => yiThatch(q, C, 0, 1, 32, 17)); C.sign = [16, 13];
  },
  // 肉：平頂布篷；粗橫樑上掛滿火腿、臘肉、香腸；一截樹墩當砧板
  rou: (g, a, C) => {
    ccL(g, (q) => { yiPost(q, C, 0, 12); yiPost(q, C, 30, 12); ccLog(q, 0, 17, 32, 3, C.P); });
    const ham = (x) => (q) => { R(q, CCT.cl[3], x, 20, 1, 2); R(q, DDT.wt[4], x - 1, 22, 3, 2); ddPot(q, x + .5, 24, [4, 6, 7, 8, 8, 8, 7, 5], CCT.rd); R(q, DDT.pk[3], x - 2, 27, 2, 3); }, la = (x, h) => (q) => { ddBox(q, x, 20, 4, h, CCT.rd, 0); R(q, DDT.wt[4], x + 1, 21, 1, h - 2); R(q, DDT.po[1], x, 19 + h, 4, 1); };
    [ham(19), la(24, 17), (q) => { for (let j = 0; j < 4; j++) ddBall(q, 29.4, 22 + j * 3.8, 1.8, 2.1, DDT.po); }, la(15, 9)].slice(0, C.n(4)).forEach(f => ccL(g, f));
    ccL(g, (q) => { ddPot(q, 8, 37, [16, 16, 16, 16, 15, 15, 15, 15, 15, 15, 15, 16, 16, 16], CCT.wd); ddBall(q, 8, 36.6, 8, 2.8, [DDT.wh[2], DDT.wh[3], DDT.wh[3], DDT.wh[4], DDT.wh[4]]); ccBand(q, 0, 46, 16, CCT.ir); });
    if (C.n(2) > 0) ccL(g, (q) => { ddBall(q, 6, 34.6, 4.2, 2.6, CCT.rd); ddBall(q, 5.4, 34, 1.8, 1, DDT.pk); R(q, DDT.wt[4], 9, 34, 3, 2); });
    ccL(g, (q) => { R(q, CCT.ws[3], 12, 32, 3, 4); R(q, CCT.ws[4], 12, 32, 1, 4); R(q, DDT.wb[2], 13, 29, 1, 3); });
    ccL(a, (q) => yiFlat(q, C, 0, 3, 32, 6, 6)); C.sign = [16, 9];
  },
  // 菜：板車，後面撐著車篷，菜堆得冒尖
  cai: (g, a, C) => {
    ccL(g, (q) => { ccPlank(q, 1, 37, 30, 7, DDT.wb, 6, 2); R(q, DDT.wb[4], 0, 36, 32, 1); R(q, DDT.wb[1], 0, 43, 32, 1); });
    const cab = (x, y) => (q) => { ddBall(q, x, y, 4, 3.4, DDT.lf); ddBall(q, x, y + 1, 2, 2.2, ramp('#e8f0c8')); R(q, DDT.lf[4], x - 3, y - 2, 2, 1); }, rad = (x, y) => (q) => { ddBall(q, x, y, 2, 3.2, DDT.wt); R(q, DDT.lf[3], x - 2, y - 6, 1, 3); R(q, DDT.lf[2], x + 1, y - 6, 1, 3); R(q, DDT.lf[4], x, y - 7, 1, 4); }, pum = (x, y) => (q) => { ddBall(q, x, y, 4.4, 3.4, DDT.og); R(q, DDT.og[1], x - 2, y - 2, 1, 5); R(q, DDT.og[1], x + 1, y - 2, 1, 5); R(q, DDT.lf[1], x, y - 4, 1, 2); };
    [cab(27, 33), cab(4, 34), pum(19, 33), cab(11, 34.5), rad(23, 31), pum(25, 28), rad(16, 33), cab(20, 27.5)].slice(0, C.n(8)).sort((p, q) => 0).forEach(f => ccL(g, f));
    ccL(g, (q) => { R(q, DDT.wb[4], 0, 36, 32, 1); R(q, DDT.wb[2], 0, 37, 32, 1); });
    ccL(g, (q) => { const T = CCT.wd; for (let y = 0; y < 14; y++) for (let x = 0; x < 14; x++) { const d = Math.hypot(x - 6.5, y - 6.5); if (d < 7 && d > 4.6) R(q, T[d > 6 ? 3 : 1], x + 1, y + 38, 1, 1); } R(q, T[2], 7, 39, 2, 12); R(q, T[2], 2, 44, 12, 2); ddBall(q, 8, 45, 2.2, 2.2, CCT.gd); });
    ccL(g, (q) => ddLeg(q, 28, 44, 7, DDT.wb));
    ccL(a, (q) => yiHood(q, C, 0, 1, 32, 22, 36)); C.sign = [16, 10];
  },
  // 布：比人高的架子，三幅長布從頂上一路垂到地
  bu: (g, a, C) => {
    const L = [C.A, DDT.yl, DDT.pk];
    ccL(a, (q) => { yiPost(q, C, 15, 1); yiPost(q, C, 30, 1); yiBar(q, C, 0, 2, 32); });
    [[24, 44, 0], [14, 38, 1], [19, 47, 2]].slice(0, C.n(3)).forEach(([x, h, i]) => ccL(g, (q) => { const T = L[i]; for (let u = 0; u < 6; u++) { const k = [3, 4, 2, 2, 3, 1][u], w = Math.round(Math.sin(u * 1.4 + i + (C.f & 2)) * 1); R(q, T[k], x + u, 4, 1, h + w); } for (let j = 5; j < h - 2; j += 6) { R(q, i === 1 ? CCT.rd[2] : DDT.wt[4], x + 1 + (j & 1), 4 + j, 2, 2); R(q, i === 1 ? CCT.rd[2] : DDT.wt[4], x + 4 - (j & 1), 7 + j, 1, 1); } R(q, T[4], x, 2, 6, 2); }));
    if (C.n(2) > 0) ccL(g, (q) => { ddBox(q, 3, 45, 8, 6, DDT.og, 1); R(q, DDT.wt[4], 5, 47, 4, 2); R(q, DDT.og[1], 6, 47, 2, 1); });
    yiSign(g, C, 7, 11);
  },
  // 陶：地攤：草蓆上擺罐子、一摞碗盤，矮矮一片；一根竹竿高高挑著罐子幌子
  tao: (g, a, C) => {
    const A = C.t === 4 ? DDT.cd : C.t === 1 ? DDT.gl : DDT.po, B = [DDT.tl, DDT.py, DDT.yl, DDT.nb, DDT.wt, DDT.tl][C.t];
    ccL(g, (q) => { for (let j = 0; j < 11; j++) for (let x = 2 - (j >> 2); x < 30 + (j >> 2); x++) R(q, XAM_MAT[(x + j) % 4 ? 3 : 2], x, 40 + j, 1, 1); R(q, C.A[2], 0, 50, 32, 1); });
    ccL(a, (q) => { yiPost(q, C, 30, 0, 42); yiBar(q, C, 20, 1, 12); });
    [[23, 35, [9, 8, 11, 13, 14, 14, 14, 14, 14, 13, 12, 10, 9], A, 1], [22, 26, [5, 4, 7, 8, 8, 8, 7, 6, 5], B, 1], [14, 41, [5, 4, 7, 8, 8, 8, 7, 6], B, 0]].slice(0, C.n(3)).forEach(([x, y, p, T, k]) => ccL(g, (q) => { ddPot(q, x, y, p, T); const h = p.length >> 1, x0 = Math.round(x - p[0] / 2); R(q, T[4], x0, y, p[0] - 1, 1); R(q, OUT, x0 + 1, y, p[0] - 2, k ? 1 : 0); R(q, '#f4e0b8', Math.round(x - p[h] / 2) + 1, y + h, p[h] - 2, 1); }));
    for (let i = 0; i < C.n(4); i++) ccL(g, (q) => { const y = 46 - i * 3; R(q, DDT.wt[4], 0, y, 10, 1); R(q, i & 1 ? DDT.wt[2] : DDT.bl[4], 1, y + 1, 8, 1); R(q, DDT.wt[3], 2, y + 2, 6, 1); });
    if (C.n(2) > 0) ccL(g, (q) => { ddPot(q, 28, 46, [5, 6, 5, 4], DDT.yl); });
    ccL(g, (q) => { R(q, CCT.cl[2], 21, 2, 1, 2); R(q, CCT.cl[2], 25, 2, 1, 2); }); yiSign(g, C, 23, 10);
  },
  // 竹器：細腳的高竹架，從頭頂掛到腰邊全是籃子、篩子；頂上插著轉的風車
  zhu: (g, a, C) => {
    ccL(a, (q) => { for (const x of [0, 15, 30]) { xamBam(q, x, 2, 49); } for (const [x, y, w] of [[0, 3, 32], [15, 20, 17]]) { R(q, XAM_BM[4], x, y, w, 1); R(q, XAM_BM[1], x, y + 1, w, 1); } });
    if (C.n(4) > 0) for (const [x, y] of [[8, -1], [14, 0]].slice(0, C.n(2))) ccL(g, (q) => { const P = C.f & 1 ? [[-2, -1], [1, -1], [-2, 2], [1, 2]] : [[0, -2], [2, 0], [0, 3], [-3, 0]]; P.forEach(([i, j], n) => R(q, [CCT.rd[3], DDT.yl[3], DDT.bl[3], DDT.gn[3]][n], x + i, y + 3 + j, 2, 2)); R(q, DDT.wt[4], x, y + 3, 1, 1); });
    const bk = (x, y, w, h, T, k = 4) => (q) => { for (let i = 0; i < w - 2; i++) R(q, T[1], x + 1 + i, y - Math.round(Math.sin((i + .5) / (w - 2) * Math.PI) * k), 1, 2); ddWeave(q, x, y, w, h, T, 1); R(q, T[4], x, y, w, 1); if (w > 9) R(q, C.A[2], x, y + (h >> 1), w, 1); };
    [bk(3, 9, 11, 7, DDT.sk, 5), bk(16, 26, 7, 8, DDT.wh), bk(24, 26, 7, 8, DDT.sk)].slice(0, C.n(3)).forEach(f => ccL(g, f));
    yiSign(g, C, 23, 11);
  },
  // 鐵器：立在兩隻腳上的板牆，掛滿鍋鏟刀鋤；左邊樹墩上一座小砧
  tie: (g, a, C) => {
    const T = C.t === 5 ? DDT.cu : CCT.ws, K = C.t === 5 ? DDT.cu : CCT.ir;
    ccL(a, (q) => { for (const x of [15, 29]) yiPost(q, C, x, 28); ccPlank(q, 14, 12, 18, 17, C.t >= 4 ? XAM_BM : DDT.wb, 6, 3); R(q, C.P[4], 13, 10, 19, 1); R(q, C.P[2], 13, 11, 19, 2); R(q, C.P[1], 14, 28, 18, 1); });
    [(q) => { ddBall(q, 20, 23, 4.6, 4.6, K); ddBall(q, 20.5, 23.5, 2.8, 2.8, [K[1], K[2], K[1], K[1], K[0]]); R(q, K[3], 19, 18, 2, 2); }, (q) => { R(q, DDT.wh[3], 28, 17, 1, 7); ddBox(q, 26, 23, 5, 6, T, 1); }, (q) => { ddBox(q, 18, 31, 4, 7, T, 0); R(q, T[4], 18, 31, 1, 7); R(q, DDT.po[1], 19, 28, 2, 3); }, (q) => { for (let i = 0; i < 7; i++) R(q, T[i < 3 ? 4 : 2], 24 + Math.round(Math.sin(i / 6 * 3.1) * 3), 33 + i, 2, 1); R(q, DDT.wh[2], 24, 29, 2, 4); }].slice(0, C.n(4)).forEach(f => ccL(g, f));
    yiSign(g, C, 23, 9);
    ccL(g, (q) => { ddPot(q, 7, 41, [11, 12, 12, 12, 12, 12, 12, 13, 13, 13], CCT.wd); ddBall(q, 7, 41, 5.5, 1.6, [DDT.wh[3], DDT.wh[3], DDT.wh[3], DDT.wh[4], DDT.wh[4]]); });
    ccL(g, (q) => { const I = CCT.ir; R(q, I[4], 1, 33, 13, 1); R(q, I[3], 0, 34, 14, 2); R(q, I[2], 3, 36, 8, 1); R(q, I[1], 4, 37, 6, 2); R(q, I[2], 3, 39, 9, 2); });
    if (C.n(2) > 0) { ccL(g, (q) => { R(q, '#ff8a3a', 3, 31, 6, 2); R(q, '#ffd070', 3 + (C.f & 1), 31, 3, 1); }); if (C.f === 1) for (const [x, y] of [[1, 29], [12, 31]]) R(g, '#ffe08a', x, y, 1, 1); }
  },
  // 藥：比人高的多抽屜藥櫃連著一整面矮櫃；櫃頂兩只大葫蘆，櫃上掛菱形的藥幌
  yao: (g, a, C) => {
    ccL(a, (q) => { yiPost(q, C, 0, 1, 40); yiBar(q, C, 0, 2, 18); });
    const W = [DDT.lq, DDT.nb, DDT.tl, CCT.dk, DDT.gn, DDT.lq][C.t], dr = (q, x, y, w, o) => { ddBox(q, x, y, w, 5, DDT.wb, 0); R(q, DDT.br[4], x + (w >> 1) - 1, y + 2, 2, 1); if (o) { R(q, o[3], x + 1, y - 1, w - 2, 2); R(q, o[1], x + w - 3, y, 2, 1); } };
    [22, 28].slice(0, C.n(2)).forEach((x) => ccL(g, (q) => { ddBall(q, x, 3.4, 1.8, 1.8, DDT.og); ddBall(q, x, 7, 2.6, 2.6, DDT.og); R(q, CCT.rd[3], x - 1, 4, 2, 1); }));
    ccL(a, (q) => { ddBox(q, 19, 9, 13, 29, W, 1); R(q, W[4], 18, 9, 14, 1); R(q, W[2], 18, 10, 14, 1); });
    for (let r = 0; r < 4; r++) for (let i = 0; i < 2; i++) dr(g, 20 + i * 5, 13 + r * 6, 6, C.n(6) > r * 2 + i - 2 && r ? [DDT.lf, DDT.yl, CCT.rd, DDT.wt, DDT.po, DDT.gn][r * 2 + i - 2] : 0);
    ccL(g, (q) => { ddBox(q, 18, 36, 14, 15, W, 1); ddBox(q, 0, 36, 19, 7, W, 1); R(q, W[4], 0, 35, 32, 1); R(q, W[3], 0, 36, 32, 1); ddLeg(q, 1, 43, 8, W); }); for (let i = 0; i < 5; i++) dr(g, 1 + i * 6, 38, 6, 0); for (let i = 0; i < 2; i++) dr(g, 19 + i * 6, 44, 6, 0);
    if (C.n(3) > 0) ccL(g, (q) => { ddPaper(q, 2, 33, 5, 3, 0); R(q, DDT.lf[3], 3, 33, 3, 1); }); if (C.n(3) > 1) ccL(g, (q) => { ddPot(q, 11, 31, [5, 5, 4, 3], CCT.st2); R(q, DDT.gn[3], 9, 31, 4, 1); });
    yiSign(g, C, 8, 11);
  },
  // 書：右邊一座塞滿書的小書架，架頂插著一捲捲字畫；左邊掀開的書箱
  shu: (g, a, C) => {
    [[18, DDT.yl, 5], [22, CCT.rd, 8], [26, C.A, 6]].slice(0, C.n(3)).forEach(([x, T, h]) => ccL(g, (q) => { R(q, CCT.cl[4], x, 17 - h, 3, h); R(q, CCT.cl[2], x + 2, 17 - h, 1, h); R(q, T[2], x, 14, 3, 1); R(q, DDT.wb[1], x + 1, 16 - h, 1, 1); }));
    ccL(a, (q) => { ddBox(q, 15, 16, 17, 35, DDT.wb, 1); R(q, C.A[3], 15, 17, 17, 2); R(q, C.B[4], 15, 17, 17, 1); for (let i = 0; i < 4; i++) R(q, C.A[2], 16 + i * 4, 19, 3, 1); }); let left = C.n(12);
    for (let r = 0; r < 3; r++) { R(g, '#3a2430', 17, 21 + r * 10, 13, 8); R(g, DDT.wb[4], 16, 29 + r * 10, 15, 1); for (let i = 0; i < 4; i++) if (left-- > 0) { const T = [C.A, DDT.yl, DDT.tl, CCT.rd, DDT.pu, DDT.gn][(r * 4 + i * 3) % 6], h = 6 + (i + r) % 2, x = 17 + i * 3; R(g, T[3], x, 29 + r * 10 - h, 3, h); R(g, T[1], x + 2, 29 + r * 10 - h, 1, h); R(g, CCT.cl[4], x, 31 + r * 10 - h, 2, 1); } }
    ccL(g, (q) => { ddBox(q, 0, 38, 15, 13, DDT.dl, 1); R(q, DDT.dl[4], 0, 37, 15, 1); });
    [[1, CCT.rd, 4], [5, DDT.bl, 5], [9, DDT.gn, 4]].slice(0, C.n(3)).forEach(([x, T, h]) => ccL(g, (q) => { R(q, CCT.cl[4], x, 37 - h, 4, h); R(q, T[2], x, 38 - h, 4, h); R(q, T[4], x, 38 - h, 1, h); }));
    yiSign(g, C, 7, 44);
  },
  // 皮：木框繃開一整張大皮；前面疊著毛皮，搭一條尾巴
  pi: (g, a, C) => {
    ccL(a, (q) => { ccLog(q, 11, 7, 21, 2, C.P); ccLog(q, 11, 39, 21, 2, C.P); for (const x of [14, 29]) ddLeg(q, x, 5, 46, C.P); });
    if (C.s < 3) ccL(g, (q) => { const T = C.s ? DDT.py : DDT.po, H = ['.##........##.', '.###.####.###.', '.############.', '..##########..', '..##########..', '.############.', '.############.', '##############', '##############', '.############.', '.############.', '..##########..', '.############.', '.###.####.###.', '.##...##...##.', '......##......']; H.forEach((r, j) => { for (let h = 0; h < 2; h++) for (let i = 0; i < 14; i++) if (r[i] === '#') R(q, T[i < 4 ? 3 : i < 10 ? 2 : 1], 15 + i, 8 + j * 2 + h, 1, 1); }); ddBall(q, 22, 23, 3.6, 8, [T[2], T[3], T[3], T[4], T[4]]); R(q, T[4], 17, 10, 2, 1); });
    for (const [x, y] of [[15, 11], [28, 11], [15, 36], [28, 36], [15, 23], [28, 23]]) R(g, CCT.cl[3], x, y, 2, 1);
    const FU = [DDT.py, XAM_FUR, DDT.og]; FU.slice(0, C.n(3)).forEach((T, i) => ccL(g, (q) => { const y = 46 - i * 4; ddBox(q, 14 + (i & 1), y, 17 - (i & 1), 5, T, 2); for (let x = 15; x < 30; x += 3) { R(q, T[3], x, y + 1, 1, 2); R(q, T[1], x + 1, y + 3, 1, 2); } }));
    if (C.n(2) > 0) g.drawImage(yiIcon('boots', 10), 2, 41); yiSign(g, C, 23, 44);
  },
  // 鹽香：整幅條紋大棚；三只敞口大袋堆尖，篷下長長吊著一副大秤
  yan: (g, a, C) => {
    const K = [C.t === 5 ? CCT.rd : DDT.wt, DDT.po, DDT.yl];
    ccL(g, (q) => { yiPost(q, C, 1, 14); yiPost(q, C, 29, 14); });
    ccL(g, (q) => { R(q, CCT.cl[3], 22, 15, 1, 6); R(q, DDT.wb[3], 15, 21, 15, 1); R(q, DDT.wb[1], 15, 22, 15, 1); ddBall(q, 17, 26, 2, 2.4, CCT.ir); R(q, CCT.ir[2], 17, 23, 1, 2); for (let j = 0; j < 12; j++) { R(q, CCT.cl[2], 25 - (j >> 2), 23 + j, 1, 1); R(q, CCT.cl[2], 26 + (j >> 2), 23 + j, 1, 1); } ddBall(q, 26, 36, 4, 2, DDT.br); R(q, DDT.br[4], 22, 35, 8, 1); if (C.s < 2) ddBall(q, 26, 34, 2.4, 1.4, K[2]); });
    [[14, 40, 10, 11, 2], [7, 39, 10, 12, 1], [0, 38, 11, 13, 0]].forEach(([x, y, w, h, i]) => { const n = C.s; ccL(g, (q) => { ddPot(q, x + w / 2, y + 1, [...Array(h)].map((_, j) => w - (j < 2 ? 0 : j < 4 ? 2 : j > h - 2 ? 1 : j < 6 ? 1 : 0)), DDT.sk); R(q, DDT.sk[4], x, y + 1, w, 2); R(q, DDT.sk[1], x, y + 3, w, 1); if (n > 1) R(q, '#6a5238', x + 2, y + 1, w - 4, 1); });
      if (n < 3) ccL(g, (q) => { const r = [6, 3.4, 1.6][n]; yiMound(q, x + w / 2, y + 2, w / 2 - .6 - n, r, K[i]); }); R(g, C.A[2], x + 3, y + 6, 4, 4); R(g, C.B[4], x + 4, y + 7, 2, 2); });
    ccL(a, (q) => yiAwn(q, C, 0, 2, 32, 12)); C.sign = [16, 9];
  },
  // 你自己的攤：平頂布篷、一面大銅錢招牌；台上擺什麼由 market2.js 貼真的貨
  my: (g, a, C) => {
    ccL(g, (q) => { yiPost(q, C, 1, 12); yiPost(q, C, 29, 12); yiTable(q, C, 0, 38, 32); });
    ccL(g, (q) => { ddBall(q, 16, 46, 5, 4.6, DDT.br); R(q, DDT.br[0], 15, 45, 2, 2); });
    ccL(a, (q) => { yiFlat(q, C, 0, 3, 32, 6, 6); }); C.after = (g) => ccL(g, (q) => { R(q, C.P[3], 25, 0, 1, 6); ccFlag(q, 26, 0, 6, 7, DDT.pk, C.f); });
  },
  // 空攤位：光桿的架子，捲起來綁好的棚布，台板上倒扣一張凳
  rack: (g, a, C) => {
    ccL(a, (q) => { yiPost(q, C, 1, 14); yiPost(q, C, 29, 14); for (const x of [6, 24]) ddLeg(q, x, 40, 11, C.P); R(q, C.P[1], 7, 46, 18, 1); });
    ccL(a, (q) => { ccLog(q, 0, 12, 32, 5, C.A); for (const x of [6, 15, 24]) { R(q, C.B[4], x, 12, 1, 5); R(q, C.B[2], x + 1, 12, 1, 5); R(q, C.B[3], x, 17, 1, 3); } });
    ccL(g, (q) => yiLip(q, C, 0, 38, 32));
    ccL(g, (q) => { R(q, DDT.wh[3], 19, 36, 9, 2); for (const x of [20, 25]) ddLeg(q, x, 31, 5, DDT.wh); });
  }
};
function yiMound(q, cx, by, rx, h, T) { for (let j = 0; j < h; j++) { const w = Math.round(rx * Math.sqrt(1 - (j / h) ** 2)); R(q, T[2], cx - w, by - j, w * 2, 1); R(q, T[4], cx - w, by - j, Math.max(1, w), 1); R(q, T[1], cx + w - 1, by - j, 1, 1); } }

/* ---------- 攤主自己的小東西：掛的四種、擺在腳邊的四種，照攤主固定 ---------- */
const YI_OWN = [
  (g, x, y) => ccL(g, (q) => { R(q, CCT.rd[3], x - 1, y, 3, 4); R(q, DDT.yl[3], x, y + 1, 1, 2); R(q, CCT.rd[1], x, y + 4, 1, 3); }),
  (g, x, y) => ccL(g, (q) => { ddBall(q, x + .5, y + 2, 2, 2.2, DDT.br); R(q, DDT.br[1], x - 1, y + 4, 4, 1); R(q, CCT.bl[3], x, y + 5, 1, 2); }),
  (g, x, y) => ccL(g, (q) => { R(q, CCT.rd[2], x, y, 1, 9); for (const j of [1, 4]) { ddBall(q, x + .5, y + j + 1, 2, 1.6, DDT.br); R(q, DDT.br[0], x, y + j, 1, 1); } }),
  (g, x, y) => ccL(g, (q) => { ddBall(q, x + .5, y + 1, 1.3, 1.3, DDT.gn); ddBall(q, x + .5, y + 4, 2.2, 2, DDT.gn); R(q, CCT.rd[3], x, y + 2, 2, 1); })
];
const YI_FEET = [
  (g, x) => ccL(g, (q) => { R(q, DDT.wh[4], x, 47, 8, 1); R(q, DDT.wh[2], x, 48, 8, 1); for (const i of [1, 5]) ddLeg(q, x + i, 49, 3, DDT.wh); }),
  (g, x) => ccL(g, (q) => { ddPot(q, x + 4, 46, [3, 5, 6, 6, 5], DDT.tl); R(q, DDT.tl[3], x, 47, 1, 2); R(q, DDT.br[3], x + 3, 45, 2, 1); R(q, DDT.tl[1], x + 7, 47, 1, 3); }),
  (g, x) => { ccL(g, (q) => { ddPot(q, x + 4, 48, [6, 6, 5, 4], DDT.po); ddBall(q, x + 4, 46, 3, 2, DDT.lf); }); ddFlower(g, x + 2, 43, '#ff9ab4'); R(g, '#fff0f0', x + 6, 45, 1, 1); },
  (g, x) => ccL(g, (q) => { ddBall(q, x + 4.5, 49.5, 3.8, 2.2, DDT.og); ddBall(q, x + 1.8, 48.6, 2, 1.8, DDT.og); R(q, DDT.og[2], x, 46, 1, 1); R(q, DDT.og[2], x + 2, 46, 1, 1); R(q, OUT, x + 1, 49, 2, 1); R(q, DDT.og[1], x + 5, 48, 1, 2); })
];
// 每一種攤型的定點：own 掛小東西、feet 擺腳邊、lamp 吊燈、rim＝捐修的花邊與夜裡的燈泡掛在哪 [x, 寬, y]、top＝小彩旗掛在哪 [x, 寬, y]、rope＝燈串兩頭 [左 x, y, 右 x, y]
const YI_AT = {
  rack: { own: [0, 0], feet: 0, lamp: [0, 0] },
  bing: { own: [17, 17], feet: 22, lamp: [17, 18], rim: [0, 19, 15], top: [0, 19, 9], rope: [1, 8, 27, 8] },
  mian: { own: [12, 10], feet: 1, lamp: [28, 8], rim: [14, 18, 6], top: [14, 18, 0], rope: [13, 5, 30, 4] },
  tang: { own: [16, 40], feet: 4, lamp: [31, 26], rim: [1, 14, 40], top: [15, 16, 43], rope: [22, 3, 23, 3] },
  kao: { own: [26, 12], feet: 20, lamp: [18, 13], rim: [0, 32, 15], top: [2, 28, 9], rope: [1, 13, 30, 2], sl: -12 },
  guo: { own: [19, 15], feet: 6, lamp: [18, 15], rim: [1, 30, 13], top: [4, 24, 7], rope: [15, 1, 16, 1] },
  yu: { own: [31, 22], feet: 9, lamp: [17, 20], rim: [0, 32, 15], top: [3, 26, 9], rope: [2, 13, 30, 13] },
  rou: { own: [31, 36], feet: 20, lamp: [17, 20], rim: [0, 32, 14], top: [1, 30, 5], rope: [1, 4, 30, 4] },
  cai: { own: [17, 15], feet: 24, lamp: [15, 13], rim: [3, 26, 14], top: [3, 26, 6], rope: [3, 7, 28, 7] },
  bu: { own: [31, 40], feet: 12, lamp: [15, 6], rim: [0, 32, 4], top: [1, 30, -2], rope: [1, 2, 30, 2] },
  tao: { own: [18, 4], feet: 11, lamp: [17, 25], rim: [0, 32, 48], top: [18, 13, -2], rope: [21, 1, 31, 1] },
  zhu: { own: [29, 38], feet: 3, lamp: [17, 21], rim: [0, 32, 4], top: [15, 16, 18], rope: [1, 3, 30, 3] },
  tie: { own: [28, 38], feet: 3, lamp: [17, 16], rim: [13, 19, 12], top: [13, 19, 0], rope: [18, 2, 28, 2] },
  yao: { own: [31, 10], feet: 0, lamp: [17, 7], rim: [18, 14, 10], top: [0, 32, 34], rope: [15, 8, 30, 8] },
  shu: { own: [31, 22], feet: 20, lamp: [17, 18], rim: [15, 17, 17], top: [15, 17, 5], rope: [16, 16, 30, 16] },
  pi: { own: [31, 42], feet: 3, lamp: [12, 12], rim: [11, 21, 40], top: [11, 21, 5], rope: [12, 8, 30, 8] },
  yan: { own: [29, 15], feet: 23, lamp: [15, 15], rim: [0, 32, 13], top: [1, 30, 4], rope: [1, 4, 30, 4] },
  my: { own: [31, 18], feet: 21, lamp: [28, 16], rim: [0, 32, 14], top: [1, 30, 5], rope: [1, 4, 30, 4] }
};

/* ---------- 一攤：四格、照編號快取 ---------- */
function yiWet(c) { const g = c.getContext('2d'), [m, q] = mkc(c.width, c.height); q.drawImage(c, 0, 0); g.globalCompositeOperation = 'multiply'; g.fillStyle = '#a9a6d2'; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'destination-in'; g.drawImage(m, 0, 0); g.globalCompositeOperation = 'source-over'; }
// 積雪：每一直行最上面那一段，鼓鼓的一層，底下一道淺藍
function yiSnow(c) {
  const g = c.getContext('2d'), d = g.getImageData(0, 0, c.width, c.height).data;
  for (let x = 0; x < c.width; x++) { let y = 0; while (y < c.height && d[(y * c.width + x) * 4 + 3] < 200) y++; if (y >= 34) continue; const n = 3 + Math.round(Math.sin(x * .9) + h2(x >> 2, 3, 95)); R(g, '#f6fafc', x, y, 1, n); R(g, '#bccfe0', x, y + n, 1, 1); }
}
// 緊挨著攤子後面有人站著時，攤頂那一截變淡，露出他的臉
function yiFade(g, h) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-out'; g.fillStyle = 'rgba(0,0,0,.72)'; g.fillRect(0, 0, 40, h); g.restore(); }
function yiPaint(g, t, k, f, o = {}) {   // o：s 存貨 0 滿 1 半 2 快完 3 空、c 布色、e 攤主的小東西 0–15、wet、nt 天黑、bh 後面有人
  const s = o.s || 0, [A, B] = YI_CL[t][o.c || 0], C = { t, k, f, s, A, B, P: YI_POSTT[t], nt: o.nt, n: (m) => [m, Math.ceil(m / 2), Math.ceil(m / 5), 0][s] };
  ccSh(g, 0, YI_G, 32); const [c, a] = mkc(XAM_W, YI_H), at = YI_AT[k], m = mkc(XAM_W, YI_H), roof = /^(bing|kao|guo|yu|rou|cai|yan|my)$/.test(k);
  YI_FORM[k](m[1], a, C); if (SEASON === 3) yiSnow(c); if (o.wet && roof) yiWet(c);
  // 有遮的蓋在貨上面，架子在貨後面
  if (roof) { g.drawImage(m[0], 0, 0); g.drawImage(c, 0, 0); } else { g.drawImage(c, 0, 0); g.drawImage(m[0], 0, 0); }
  if (C.over) for (const [x, y] of C.over) ccL(g, (q) => yiHulu(q, x, y));
  if (C.after) C.after(g); if (C.sign) yiSign(g, C, ...C.sign);
  if (k === 'rack') return;
  yiLamp(g, C, ...at.lamp); const e = o.e || 0; YI_OWN[e & 3](g, ...at.own); YI_FEET[e >> 2](g, at.feet); if (o.bh) yiFade(g, 16);
}
const YI_V = {}, YI_SZ = [16, 4, 4, 16, 2, 2, 2];   // 編號＝貨種＋16×(存貨＋4×(布色＋4×(小東西＋16×(濕＋2×(夜＋2×後面有人)))))
let YI_N = 0;
function yiFrames(t, n) {
  let M = YI_V[t]; if (!M || M.sn !== SEASON || YI_N > 160) { if (M) YI_N -= M.size; M = YI_V[t] = new Map(); M.sn = SEASON; if (YI_N > 160) { for (const i in YI_V) if (+i !== t) delete YI_V[i]; YI_N = 0; } }
  let v = M.get(n); if (v) return v; const d = []; let r = n; for (const z of YI_SZ) { d.push(r % z); r = r / z | 0; }
  v = [0, 0, 0, 0]; const sn = SEASON;   // 輪到那一格才畫：天黑、下雨時一排攤子一起換圖不會頓一下
  for (let f = 0; f < 4; f++) Object.defineProperty(v, f, { configurable: true, get() { const [c, g] = mkc(XAM_W, YI_H), S1 = SEASON; SEASON = sn; try { yiPaint(g, t, XAM_TYPES[d[0]], f, { s: d[1], c: d[2], e: d[3], wet: d[4], nt: d[5], bh: d[6] }); } finally { SEASON = S1; } Object.defineProperty(v, f, { value: c }); return c; } });
  M.set(n, v); YI_N++; return v;
}
for (let t = 0; t < 6; t++) OBJSPR[O.XAM_S0 + t] = { ox: 0, oy: 16 - YI_H, w: XAM_W, ms: 260, v: new Proxy({}, { get: (o, n) => (n === 'length' ? 32768 : typeof n === 'string' && n >= 0 ? yiFrames(t, +n) : undefined) }) };
{ const F = (k) => { const fn = (g, t, f) => yiPaint(g, t % 6, k, f, { e: t % 6 * 5 % 16, bh: t > 5 }); fn.sn = 1; fn.ms = 420; return fn; };
  defObj(O.XAM_RACK, XAM_W, YI_H, 6, 1, F('rack')); defObj(O.XV_MY, XAM_W, YI_H, 12, 4, F('my')); OBJSPR[O.XAM_RACK].ox = OBJSPR[O.XV_MY].ox = 0; }

/* ---------- 這一格的攤子今天是哪一張：存貨、布色（相鄰的錯開）、攤主的小東西、晴雨、日夜 ---------- */
let YI_K = null, YI_NOW = -1, YI_SKY = 0;
const YI_SLOT = new Map(), YI_FULL = new Map();
// 今天一早擺了多少：照原本補貨的那一套重算一次（同一天同一攤算出來都一樣），算完把現在的貨放回去
function yiFull(sh) {
  const key = sh + day(); if (YI_FULL.has(key)) return YI_FULL.get(key); if (YI_FULL.size > 200) YI_FULL.clear();
  const X = xamS(), now = S.shops[sh], sd = X.sd[sh], cash = S.cash && S.cash[sh];
  delete S.shops[sh]; delete X.sd[sh]; xamStock(sh, true); const n = S.shops[sh].reduce((a, q) => a + q.n, 0);
  if (now) { S.shops[sh] = now; X.sd[sh] = sd; if (S.cash && cash !== undefined) S.cash[sh] = cash; }
  YI_FULL.set(key, n); return n;
}
const yiStage = (sh) => { const L = S.shops[sh]; if (!L) return 0; const u = L.reduce((a, q) => a + q.n, 0) / Math.max(1, yiFull(sh)); return u > .6 ? 0 : u > .25 ? 1 : u > 0 ? 2 : 3; };
// 相鄰的兩攤：左右或上下，中間塞不下第三攤
const yiAdj = (a, b) => { const x = Math.abs(a[0] - b[0]), y = Math.abs(a[1] - b[1]); return (y <= 2 && x <= 4) || (x <= 2 && y <= 4); };
function yiMark(T) {
  YI_SLOT.clear(); const M = T.market, pl = xamPlan(T.id, M), col = [];
  M.slots.forEach((s, i) => {
    if (!pl[i]) return; const v = XAM_TYPES.indexOf(pl[i].slice(0, -1)), sh = `xam_${T.id}_${pl[i]}`;
    col[i] = (v + i) % 4; YI_SLOT.set(K(s[0], s[1]), { sh, c: col[i], e: Math.floor(wr(sh, 1, 7) * 16) });
  });
  // 每一攤挑附近最少用的布色，貼著的那幾攤算得最重；輪幾遍到沒有人要換為止
  for (let r = 0, ch = 1; ch && r < 12; r++) { ch = 0; M.slots.forEach((s, i) => {
    if (col[i] === undefined) return; const near = [0, 0, 0, 0]; M.slots.forEach((q, j) => { if (j !== i && col[j] !== undefined) near[col[j]] += yiAdj(s, q) ? 100 : xamNear(s, q) ? 1 : 0; });
    let c = col[i]; for (let n = 1; n < 4; n++) if (near[(col[i] + n) % 4] < near[c]) c = (col[i] + n) % 4; if (c !== col[i]) { ch = 1; YI_SLOT.get(K(s[0], s[1])).c = col[i] = c; }
  }); }
}
{ const X0 = xamSync; xamSync = function () { X0(); if (YI_K === XAM_K) return; YI_K = XAM_K; const T = xvHere(); if (T) yiMark(T); else YI_SLOT.clear(); }; }
const YI_ON = new Set();   // 這一格畫面裡，哪些格子站著人
function yiTick() { if (YI_NOW === NOW) return; YI_NOW = NOW; const h = hour(); YI_SKY = (/rain|downpour/.test(wxNow()) ? 1 : 0) + (h >= XAM_HOURS[1] || h < 6 ? 2 : 0); YI_ON.clear(); YI_ON.add(K(P.x, P.y)); for (const e of S.ents) if (!e.dead) YI_ON.add(K(e.x, e.y)); }
const yiBehind = (k) => { yiTick(); return YI_ON.has(k - MW * 2) || YI_ON.has(k - MW * 2 + 1) ? 1 : 0; };
function yiVar(k, v) {
  const q = YI_SLOT.get(k); if (!q) return v; const bh = yiBehind(k);
  return v + 16 * (yiStage(q.sh) + 4 * (q.c + 4 * (q.e + 16 * (YI_SKY + 4 * bh))));
}
{ const V0 = variantOf; variantOf = function (o, x, y, k) { return o >= O.XAM_S0 && o <= O.XAM_S5 ? yiVar(k, OVAR[k] || 0) : o === O.XV_MY ? V0(o, x, y, k) % 6 + 6 * yiBehind(k) : V0(o, x, y, k); }; }

/* ---------- 捐修的棚飾、夜裡的燈泡、燈串：照攤型掛在對的地方 ---------- */
const yiAt = (k) => YI_AT[OB[k] === O.XV_MY ? 'my' : XAM_TYPES[OVAR[k] || 0]];
const YI_TR = new Map();
function yiTrim(t, lv, k) {   // 圖 34×58，貼在攤圖左上角往左 1、往上 4
  const at = yiAt(k), bh = yiBehind(k), key = t * 8 + lv * 2 + bh, L = YI_TR.get(at) || (YI_TR.set(at, []), YI_TR.get(at)); if (L[key]) return L[key];
  const [c, g] = mkc(34, 58), A = [DDT.tl, DDT.og, DDT.pk, DDT.og, DDT.pk, DDT.bl][t], F = [DDT.yl, DDT.pk, DDT.gn, DDT.og, DDT.bl], [x0, w, y0] = at.rim, [tx, tw, ty] = at.top, sl = at.sl || 0, Y = (x) => y0 + 4 + Math.round(sl * (x - x0) / w);
  ccL(g, (q) => { for (let i = 0; i < w >> 2; i++) { const x = x0 + 1 + i * 4, y = Y(x); R(q, DDT.br[4], x, y, 4, 1); R(q, A[3], x, y + 1, 4, 2); R(q, A[2], x, y + 3, 4, 1); R(q, A[2], x + 1, y + 4, 2, 1); R(q, '#fff4e0', x + 1, y + 1, 2, 1); } });
  if (lv > 1) ccL(g, (q) => { const n = Math.floor(tw / 6); for (let i = 0; i < n; i++) { const x = tx + 1 + Math.round(i * tw / n), T = F[(i + t) % 5], y = ty + 4 + Math.round(Math.sin((i + .5) / n * Math.PI) * 2) + Math.round(sl * i / n); for (let j = 0; j < 4; j++) R(q, T[j ? 2 : 4], x + (j >> 1), y + j, 5 - (j >> 1) * 2, 1); } });
  if (lv > 2) { ccL(g, (q) => { R(q, DDT.br[4], tx + 1, ty + 2 + sl / 2, tw, 1); R(q, DDT.br[2], tx + 1, ty + 3 + sl / 2, tw, 1); }); for (const x of [tx + 3, tx + tw - 2]) ccL(g, (q) => { const y = ty + 3 + Math.round(sl * (x - tx) / tw); ddBall(q, x, y, 2.6, 2.6, CCT.rd); R(q, DDT.yl[3], x - 1, y + 3, 2, 3); }); }
  if (bh) yiFade(g, 20); return (L[key] = c);
}
// 燈串從哪裡拉：side 0 左頭、1 右頭，回世界像素
const yiRope = ([x, y], side) => { const r = yiAt(K(x, y)).rope; return [x * 16 + r[side * 2], y * 16 + 16 - YI_H + r[side * 2 + 1]]; };

/* ---------- 挑擔、提籃、背架：照他賣的東西畫 ---------- */
{
  const yo = (g) => { R(g, OUT, 0, 7, 16, 3); R(g, WOOD[2], 0, 8, 16, 1); }, two = (f) => (g) => { yo(g); f(g, 0); f(g, 11); };
  const back = (n, f, side) => { CH_BACK[n] = f; if (side) CA_BACKS[n] = side; };
  // 挑水的：兩只木桶，水面亮亮的
  back('yi_water', { all: two((g, x) => { R(g, '#3a2a1a', x + 2, 9, 1, 2); R(g, OUT, x, 10, 5, 6); R(g, '#8a5c34', x, 12, 5, 3); R(g, '#b5804f', x + 1, 12, 1, 3); R(g, '#7ad0f0', x + 1, 11, 3, 1); R(g, '#5c606c', x, 13, 5, 1); }) });
  // 賣花的：兩籃花開得比肩高
  back('yi_flower', { all: two((g, x) => { R(g, OUT, x, 2, 5, 14); R(g, CH_FIX.t, x, 12, 5, 3); R(g, CH_FIX.T, x, 14, 5, 1); R(g, '#4c8a48', x, 8, 5, 4); for (const [i, j, c] of [[0, 3, '#ff8ab0'], [3, 3, '#ffd860'], [1, 6, '#ffffff'], [3, 7, '#ff6a7a'], [0, 9, '#ffd860'], [2, 10, '#ff8ab0']]) { R(g, c, x + i, j, 2, 2); R(g, '#fff6e0', x + i, j, 1, 1); } }) });
  // 疊木箱的：兩落箱籠
  back('yi_crate', { all: two((g, x) => { R(g, OUT, x, 3, 5, 13); for (const [y, c, l] of [[4, '#c8503a', '#e8886a'], [8, '#d8a848', '#f0d080'], [12, '#3f8a90', '#6ab8b8']]) { R(g, c, x, y, 5, 3); R(g, l, x, y, 5, 1); R(g, OUT, x + 2, y + 1, 1, 1); } }) });
  // 貨郎架：背在背上、高過頭的架子，掛滿風車、鼓、扇、荷包
  const HL = (g, x, w) => { R(g, OUT, x, -6, w, 20); R(g, '#7a5232', x + 1, -5, w - 2, 18); R(g, '#d8483a', x, -6, w, 2); R(g, '#ffd860', x + 1, -5, w - 2, 1); for (let i = 0; i * 3 < w - 3; i++) for (let j = 0; j < 5; j++) { R(g, ['#e8604a', '#f4c84a', '#5aa0e0', '#6abf6a', '#f08ab0', '#fff0d0'][(i * 2 + j * 5) % 6], x + 1 + i * 3, -3 + j * 3, 2, 2); } };
  back('yi_huolang', { bk: (g) => HL(g, 0, 16), bb: (g) => HL(g, 1, 14), fw: (g) => { R(g, '#5a3a22', 5, 10, 1, 3); R(g, '#5a3a22', 10, 10, 1, 3); } }, (g) => HL(g, 0, 7));
  Object.assign(CH_HAND, {
    // 抱著一捲花布、撐一把油紙傘、舉一串糖葫蘆、拿一支風車、提一籃青菜、捧一疊紙包
    yi_bolt: (g) => { R(g, OUT, 1, 10, 14, 5); R(g, '#e07a9a', 2, 11, 12, 3); R(g, '#f8b0c4', 2, 11, 12, 1); for (const x of [4, 8, 12]) R(g, '#fff4e0', x, 12, 1, 1); R(g, '#b04a6a', 2, 13, 12, 1); R(g, '#fff4e0', 13, 11, 1, 2); },
    yi_umb: (g, s) => { chPole(g, 14, 0, 12, WOOD[2], WOOD[1]); for (let j = 0; j < 5; j++) { const w = [4, 8, 12, 14, 16][j]; R(g, OUT, 16 - w - (j < 4 ? 1 : 0), -6 + j, w + 1, 1); } for (let j = 0; j < 4; j++) { const w = [3, 7, 11, 14][j]; for (let i = 0; i < w; i++) R(g, (i >> 1) & 1 ? '#f0685a' : j < 2 ? '#ffb0a0' : '#f8d8b8', 16 - w + i - 1, -5 + j, 1, 1); } R(g, OUT, 0, -1, 16, 1); chFist(g, 14, 11, s); },
    yi_hulu: (g, s) => { chPole(g, 13, 1, 12, WOOD[2]); for (const y of [1, 4, 7]) { R(g, OUT, 11, y - 1, 5, 5); } for (const y of [1, 4, 7]) { R(g, '#d8382e', 12, y, 3, 3); R(g, '#ffc8b8', 12, y, 1, 1); } chFist(g, 13, 12, s); },
    yi_wind: (g, s) => { chPole(g, 13, 4, 13, WOOD[2]); R(g, OUT, 10, 0, 6, 7); for (const [x, y, c] of [[11, 1, '#e8503a'], [13, 1, '#f4c84a'], [11, 4, '#5aa0e0'], [13, 4, '#6abf6a']]) R(g, c, x, y, 2, 2); R(g, '#fff', 12, 3, 2, 1); chFist(g, 13, 12, s); },
    yi_veg: (g, s) => { R(g, OUT, 9, 7, 7, 9); R(g, '#5a9a52', 10, 8, 5, 3); R(g, '#a4d870', 10, 8, 2, 2); R(g, '#f4f0e0', 13, 8, 2, 2); R(g, CH_FIX.t, 10, 11, 5, 4); R(g, CH_FIX.T, 10, 13, 5, 1); R(g, '#efd488', 10, 11, 5, 1); chFist(g, 12, 7, s); },
    yi_parcel: (g) => { R(g, OUT, 3, 7, 10, 7); for (const [y, c, l] of [[8, '#e8d0a0', '#fff0c8'], [11, '#c8503a', '#e8886a']]) { R(g, c, 4, y, 8, 2); R(g, l, 4, y, 8, 1); R(g, '#a8342a', 7, y, 1, 2); } }
  });
  const W = (n, o) => Object.assign(XAM_WALK.find(q => q[0] === n)[1], o);
  W('提籃大嬸', { hand: 'yi_veg' }); W('挑水漢子', { back: 'yi_water' }); W('愛俏姑娘', { hand: 'yi_umb' }); W('下工的', { hand: 'hoe' }); W('嚐鮮的', { hand: 'yi_hulu' }); W('抱布大娘', { hand: 'yi_bolt' }); W('夥計', { hand: 'yi_parcel' }); W('閒逛的', { build: 'stout', back: 'pack' });
  W('收工的', { back: 'basket' }); W('看熱鬧的', { hand: 'yi_wind' }); W('宵夜客', { hand: 'bowl', build: 'stout' }); W('換班的', { back: 'pack' }); W('繡娘', { hand: 'yi_bolt' });
  const H0 = xamHawkDef; xamHawkDef = function (town, i) { const nw = !DEF[`xam_${town}_h${i}`], D = H0(town, i); if (nw && i < 3) D.look.back = ['yi_huolang', 'yi_crate', 'yi_flower'][i]; return D; };
  // 肉攤的老攤主：一圈黑鬍子擠在小臉上看不到眼睛，換成頭巾配八字鬍
  XAM.rou.L[0] = { head: 'band', hat: '#d8583a', skin: 2, body: 'apron', cloth: '#a8483a', beardStyle: 'mustache', build: 'stout' };
  BST_DESC.splice(BST_DESC.findIndex(d => d[1] === '挑著扁擔'), 0, [k => /^yi_/.test(k.back), '挑著擔子']);
}
