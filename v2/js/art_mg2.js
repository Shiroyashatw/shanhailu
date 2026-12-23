'use strict';
/* V2-7E 小遊戲與賽事的場景、道具：共用的底圖與零件（製作小遊戲、賭局、賽事、節慶、馴服的 draw 都叫這裡的）。
 * 只管畫：判定的位置、時間、亂數都在各檔自己的 draw 裡，這裡不讀也不改。
 * 大面板（canvas.casv，寬 880）的底圖用一半的解析度畫、放大兩倍貼；製作的小畫布（120×40）照原尺寸畫。
 * 底圖與零件第一次用到才畫、存在 EE_C，每一格只貼圖；會動的東西拿 now 挑第幾格。圍觀的人只用 EE_FOLK 這批大人。 */
const EE_C = new Map();
function eeCv(key, w, h, fn) {
  let c = EE_C.get(key); if (c) return c;
  if (EE_C.size > 500) EE_C.clear();
  let q; [c, q] = mkc(w, h); q.imageSmoothingEnabled = false; fn(q, w, h); EE_C.set(key, c); return c;
}
function eePut(g, c, x, y, s, flip) {
  g.imageSmoothingEnabled = false;
  if (!flip) return void g.drawImage(c, x, y, c.width * s, c.height * s);
  g.save(); g.translate(x + c.width * s, y); g.scale(-1, 1); g.drawImage(c, 0, 0, c.width * s, c.height * s); g.restore();
}
// 大面板的底圖：fn(q, w, h) 用一半的座標畫
const eeBg = (g, key, W, H, fn) => eePut(g, eeCv(key + '|' + W + 'x' + H, W >> 1, H >> 1, fn), 0, 0, 2);
// 小畫布的底圖
const eeLo = (x, key, fn) => x.drawImage(eeCv('mg|' + key, MGW, MGH, fn), 0, 0);
const eeF = (now, ms, n) => Math.floor(now / ms) % n;

/* ---------- 共用零件 ---------- */
// 橢圓（一列一列畫，邊是像素）
function eeEll(q, cx, cy, rx, ry, col) { for (let y = -Math.floor(ry); y <= ry; y++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - y * y / (ry * ry)))); if (w) R(q, col, cx - w, cy + y, w * 2, 1); } }
// 圓角方塊，帶外框；edge 是框裡再描一圈的色
function eeTile(g, x, y, w, h, col, edge) {
  const a = Math.round(w / 2), b = Math.round(h / 2);
  eePut(g, eeCv(`tile${a}_${b}${col}${edge || ''}`, a, b, (q) => {
    const box = (c, d) => { R(q, c, d + 1, d, a - d * 2 - 2, b - d * 2); R(q, c, d, d + 1, a - d * 2, b - d * 2 - 2); }, T = ramp(col);
    box(OUT, 0); if (edge) box(edge, 1); const d = edge ? 2 : 1; box(T[1], d); R(q, col, d, d + 1, a - d * 2, b - d * 2 - 3); R(q, T[3], d + 1, d, a - d * 2 - 2, 1);
  }), x, y, 2);
}
// 字墊一塊深底再寫：壓在熱鬧的圖上也看得清
function eeSay(g, s, x, y, o) {
  o = o || {}; const sz = o.sz || 14; g.font = `${o.b ? 700 : 500} ${sz}px ${FONT}`;
  const w = Math.ceil((g.measureText(s).width + 20) / 4) * 4, h = sz + 12, x0 = o.al === 'center' ? x - w / 2 : o.al === 'right' ? x - w + 10 : x - 10;
  g.fillStyle = 'rgba(20,14,24,.82)'; g.fillRect(x0 + 2, y - h / 2, w - 4, h); g.fillRect(x0, y - h / 2 + 2, w, h - 4); ctext(g, s, x, y, o);
}
// 進度條、力道條的底
function eeBar(g, x, y, w, h) { eeTile(g, x - 4, y - 4, w + 8, h + 8, '#241c2c', '#c8a860'); }
// 游標：白身、深邊、上面一個箭頭
function eeCur(g, x, y, h) { R(g, OUT, x - 4, y - 5, 8, h + 10); R(g, '#fffbe0', x - 2, y - 3, 4, h + 6); R(g, OUT, x - 8, y - 13, 16, 4); R(g, OUT, x - 6, y - 9, 12, 4); R(g, '#ffd84a', x - 6, y - 11, 12, 2); R(g, '#ffd84a', x - 4, y - 9, 8, 2); R(g, '#ffd84a', x - 2, y - 7, 4, 2); }
// 木板地、木桌面：橫的長板
function eeWood(q, x, y, w, h, T, bh, s) {
  for (let j = 0; j < h; j += bh) { const t = h2(j, s, 81) < .35 ? 1 : 2, hh = Math.min(bh, h - j); R(q, T[t], x, y + j, w, hh); R(q, T[t + 1], x, y + j, w, 1); R(q, T[0], x, y + j + hh - 1, w, 1);
    for (let i = (h2(j, s, 82) * 60 | 0) - 20; i < w; i += 70) { if (i > 0) R(q, T[0], x + i, y + j, 1, hh); for (let k = 0; k < 3; k++) { const a = i + 8 + k * 20; if (a > 0 && a < w - 8 && hh > 4) R(q, T[t - 1], x + a, y + j + 2 + (h2(a, j, 83) * (hh - 4) | 0), 5 + (h2(a, j, 84) * 6 | 0), 1); } } }
}
// 直的牆板
const eeWall = (q, x, y, w, h, T, s) => { for (let i = 0; i < w; i += 14) { const t = h2(i, s, 85) < .4 ? 0 : 1; R(q, T[t], x + i, y, 14, h); R(q, T[t + 1], x + i, y, 1, h); R(q, OUT, x + i + 13, y, 1, h); } };
// 一串彩旗
function eeBunt(q, x0, x1, y, cols) { for (let x = x0, i = 0; x < x1; x += 11, i++) { const d = Math.round(Math.sin(i * .9) * 1.4 + 1.4), T = ramp(cols[i % cols.length]); R(q, OUT, x, y + d, 11, 1); for (let j = 0; j < 5; j++) { R(q, T[2], x + 2 + (j >> 1), y + d + 1 + j, 6 - (j >> 1) * 2, 1); R(q, T[3], x + 2 + (j >> 1), y + d + 1 + j, 1, 1); } } }
const EE_FLAG = ['#d84a3a', '#f0c040', '#3a8ac0', '#5aa858'];
// 圍觀的人：全是大人（賭局、賽事旁邊不畫孩子）
const EE_FOLK = [
  { head: 'hat', hat: '#8a6a3a', body: 'tunic', cloth: '#b8483a' }, { head: 'topknot', hair: '#2a2420', body: 'robe', cloth: '#3a6a9a', trim: '#e8dcc0' }, { head: 'beard', hair: '#6a5a4a', skin: 1, body: 'tunic', cloth: '#6a7a3a' }, { head: 'bun', hair: '#2a2024', body: 'dress', cloth: '#c86a8a', fem: 1 },
  { head: 'bald', skin: 2, body: 'vest', cloth: '#c89a3a', beardStyle: 'full', hair: '#4a3a30' }, { head: 'cap', body: 'robe', cloth: '#5a4a7a' }, { head: 'band', hair: '#3a2a20', skin: 1, body: 'tunic', cloth: '#d8b060' }, { head: 'douli', body: 'tunic', cloth: '#4a8a7a' },
  { head: 'futou', body: 'robe', cloth: '#8a3a3a' }, { head: 'kerchief', hair: '#3a3030', body: 'dress', cloth: '#5a9ab0', fem: 1 }, { head: 'short', hair: '#b8b0a4', skin: 1, body: 'robe', cloth: '#7a6a5a', wrinkle: 1 }, { head: 'pony', hair: '#5a3020', body: 'leather', cloth: '#8a5a34' }
];
const EE_SNOWFOLK = ['#6a5a4a', '#8a3a34', '#3a5a7a', '#5a6a52'].map((c, i) => ({ head: 'furcap', hat: ['#d8d0c0', '#6a5040', '#a89880', '#4a4040'][i], hair: '#2a2624', skin: i % 3, body: 'furcoat', cloth: c, trim: '#e8e0d0' }));
const EE_ARMY = ['#6a7a8a', '#5a6a7a', '#7a7a8a'].map((c, i) => ({ head: 'helmet', skin: i % 2 + 1, body: 'armor', cloth: c }));
// 一排人；up 1 的那一格有三成的人跳一下
function eeCrowd(q, x0, x1, y, s, up, set, dir) {
  set = set || EE_FOLK;
  for (let x = x0, i = 0; x < x1; i++) { q.drawImage(charSprite(set[(h2(i, s, 86) * set.length) | 0], dir || 0), x, y + (h2(i, s, 87) * 3 | 0) - (up && h2(i, s, 88) < .34 ? 2 : 0)); x += 11 + (h2(i, s, 89) * 5 | 0); }
}
// 看台：後排、前排、欄板、彩旗
function eeStand(q, w, h, s, up, set) {
  R(q, '#3a2a3a', 0, 0, w, h); for (let y = 6; y < h; y += 8) R(q, '#54404a', 0, y, w, 1);
  eeCrowd(q, -4, w, h - 23, s, up, set); R(q, 'rgba(42,26,52,.42)', 0, 0, w, h); eeCrowd(q, -9, w, h - 13, s + 5, up, set);
  R(q, OUT, 0, h - 4, w, 4); R(q, CCT.wd[3], 0, h - 3, w, 1); R(q, CCT.wd[1], 0, h - 2, w, 1);
  eeBunt(q, 0, w, 0, EE_FLAG);
}
// 白欄杆
function eeRail(q, w, y) { R(q, OUT, 0, y - 1, w, 4); R(q, '#fbf8ee', 0, y, w, 1); R(q, '#c8c4cc', 0, y + 1, w, 1); for (let x = 6; x < w; x += 22) { R(q, OUT, x - 1, y - 2, 4, 8); R(q, '#fbf8ee', x, y - 1, 1, 6); R(q, '#c8c4cc', x + 1, y - 1, 1, 6); } }
// 草地、泥地
function eeGrass(q, x, y, w, h, T, s) { R(q, T[2], x, y, w, h); for (let i = 0; i < w * h / 34; i++) { const a = h2(i, s, 90) * w | 0, b = h2(i, s, 91) * h | 0, t = h2(i, s, 92); R(q, T[t < .5 ? 1 : 3], x + a, y + b, 1, 2); R(q, T[t < .5 ? 1 : 3], x + a + 1, y + b + 1, 1, 1); } }
function eeDirt(q, x, y, w, h, T, s, mud) {
  R(q, T[2], x, y, w, h);
  for (let i = 0; i < w * h / 120; i++) { const a = h2(i, s, 93) * (w - 8) | 0, b = h2(i, s, 94) * (h - 2) | 0, t = h2(i, s, 95); R(q, T[t < .55 ? 1 : 3], x + a, y + b, 3 + (t * 5 | 0), 1); if (t > .9) { R(q, T[4], x + a, y + b, 2, 1); R(q, T[0], x + a, y + b + 1, 2, 1); } }
  if (mud) for (let i = 0; i < w * h / 1600; i++) { const a = h2(i, s, 96) * w | 0, b = 4 + h2(i, s, 97) * (h - 8) | 0, r = 7 + h2(i, s, 98) * 9; eeEll(q, x + a, y + b, r, 2.6, T[0]); eeEll(q, x + a, y + b, r - 2, 1.6, '#7e8a9a'); R(q, '#c8d8e4', x + a - (r >> 1), y + b - 1, 4, 1); }
}
// 終點：地上黑白格子線，頂上一面紅旗
function eeGoal(q, x, y0, y1, flag) { for (let y = y0; y < y1; y += 3) for (let i = 0; i < 2; i++) R(q, ((y - y0) / 3 + i) % 2 ? '#2a2233' : '#fbf6e8', x - 1 + i * 2, y, 2, Math.min(3, y1 - y)); if (flag) { R(q, OUT, x - 1, y0 - 13, 3, 14); R(q, CCT.gd[3], x, y0 - 12, 1, 12); ccL(q, (p) => ccFlag(p, x + 1, y0 - 12, 13, 8, ramp('#d8402e'), 1)); } }
// 天：一條一條的色，交界一列疏點；cols 由上到下
function eeSky(q, w, h, cols) { const n = cols.length, bh = Math.ceil(h / n); cols.forEach((c, i) => { R(q, c, 0, i * bh, w, bh); if (i) for (let x = i % 2; x < w; x += 2) R(q, cols[i - 1], x, i * bh, 1, 1); }); }
// 一朵雲：圓圓的三團，底是平的
const eeCloud = (k) => eeCv('cloud' + k, 46, 20, (q) => { const T = ['#b4c8dc', '#d4e2ee', '#eef5fa', '#fcfeff', '#ffffff']; for (const [x, y, r] of k ? [[12, 13, 7], [23, 9, 9], [34, 13, 7]] : [[11, 14, 6], [20, 11, 7], [32, 13, 7]]) ddBall(q, x, y, r, r * .8, T); q.clearRect(0, 16, 46, 4); R(q, T[0], 8, 15, 30, 1); });
// 遠山
function eeHills(q, w, y, amp, col, s, hi) { for (let x = 0; x < w; x++) { const h = Math.round(amp * (.5 + .3 * Math.sin(x / 31 + s) + .2 * Math.sin(x / 13 + s * 2))); R(q, col, x, y - h, 1, h); if (hi) R(q, hi, x, y - h, 1, 1); } }
// 一圈會亮的燈籠、火把的光只用一塊淡色
const eeLamp = (q, x, y, s) => { R(q, OUT, x, 0, 1, y); ddLantern(q, x, y, 11, 10, CCT.rd, s || 0); };
// 賭桌：深色地板上一張圓角木框桌，桌面鋪布；回布面的範圍
function eeTable(q, w, h, felt, wood) {
  const W = wood || CCT.wd, F = ramp(felt), rr = (c, d, r) => { for (let y = d; y < h - d; y++) { const e = Math.min(y - d, h - d - 1 - y), k = e < r ? Math.round(r - Math.sqrt(r * r - (r - e - .5) * (r - e - .5))) : 0; R(q, c, d + k, y, w - (d + k) * 2, 1); } };
  R(q, '#1c1420', 0, 0, w, h); rr(OUT, 1, 9); rr(W[1], 2, 8); rr(W[3], 3, 8); rr(W[2], 4, 7); rr(OUT, 8, 5); rr(F[1], 9, 5); rr(F[2], 11, 4);
  for (let x = 16; x < w - 16; x += 34) { R(q, W[1], x, 5, 12, 1); R(q, W[1], x + 9, h - 6, 12, 1); }
  for (const x of [15, w - 17]) for (const y of [4, h - 7]) { R(q, OUT, x - 1, y - 1, 5, 5); R(q, CCT.gd[3], x, y, 3, 3); R(q, '#fff0b0', x, y, 1, 1); }
  for (const x of [w >> 1]) for (const y of [4, h - 7]) { R(q, OUT, x - 5, y - 1, 11, 5); R(q, CCT.gd[2], x - 4, y, 9, 3); R(q, CCT.gd[4], x - 4, y, 9, 1); }
  for (let x = 18; x < w - 18; x += 8) for (let y = 17; y < h - 14; y += 8) if ((x + y) % 16 === 3) R(q, F[1], x, y, 2, 1);
}
// 銅錢（11×8，斜著看）
const eeCoin = (hot) => eeCv('coin' + (hot ? 1 : 0), 11, 8, (q) => { const T = hot ? ['#a86a10', '#e0a020', '#ffd84a', '#ffee90', '#fffbd8'] : ramp('#c89a3a'); eeEll(q, 5, 4, 5, 3.4, OUT); eeEll(q, 5, 4, 4, 2.4, T[1]); eeEll(q, 5, 3, 4, 2, T[2]); R(q, T[4], 3, 1, 3, 1); R(q, OUT, 4, 3, 3, 1); });

/* ---------- 骰寶：碟子與竹盅 ---------- */
const eeDish = () => eeCv('dish', 100, 34, (q) => { eeEll(q, 50, 18, 49, 15, OUT); eeEll(q, 50, 17, 48, 14, '#b8b4c4'); eeEll(q, 50, 16, 48, 13, '#f6f2ea'); eeEll(q, 50, 16, 43, 10.5, '#4a78b8'); eeEll(q, 50, 16, 41, 9.5, '#f6f2ea'); eeEll(q, 50, 17, 36, 7.5, '#dcd8d8'); R(q, '#ffffff', 14, 10, 16, 1); R(q, '#ffffff', 10, 12, 8, 1); });
const eeCup = () => eeCv('cup', 84, 50, (q) => ccL(q, (p) => {
  const T = ramp('#d8a850'), D = ramp('#a86a34'); const pr = []; for (let j = 0; j < 36; j++) pr.push(j < 3 ? 64 + j * 4 : j > 32 ? 78 : 76);
  ddPot(p, 42, 12, pr, T);
  for (let j = 4; j < 34; j++) for (let i = 0; i < 74; i++) { const m = (i + (j >> 2) * 4) % 8; if (j % 4 === 3) R(p, T[i < 20 ? 2 : 1], 5 + i, 12 + j, 1, 1); else if (m === 0) R(p, T[i > 54 ? 0 : 1], 5 + i, 12 + j, 1, 1); }
  for (const y of [17, 40]) { R(p, D[1], 4, y, 76, 4); R(p, D[3], 4, y, 76, 1); R(p, D[4], 10, y, 14, 1); }
  eeEll(p, 42, 12, 34, 6, T[1]); eeEll(p, 42, 11, 34, 5.4, T[3]); eeEll(p, 42, 11, 28, 3.6, T[2]); ddPot(p, 42, 1, [10, 14, 14, 12, 10, 10, 12], D);
}));

/* ---------- 搖錢匣、齒輪匣：機櫃 ---------- */
// 機櫃的底圖：x0 y0 w h（一半的座標）、櫃身色 C、鑲邊 M；wins 是輪窗 [x, y, w, h]
function eeCab(q, x0, y0, w, h, C, M, wins, topper) {
  const T = ramp(C);
  ccL(q, (p) => { ddBox(p, x0, y0, w, h, T, 4); R(p, T[3], x0 + 2, y0 + 4, 2, h - 9); R(p, T[1], x0 + w - 5, y0 + 4, 3, h - 7); for (const x of [x0 + 5, x0 + w - 17]) ddBox(p, x, y0 + h - 1, 12, 4, ramp('#4a3428')); if (topper) topper(p); });
  R(q, M[1], x0 + 3, y0 + 3, w - 6, 2); R(q, M[3], x0 + 3, y0 + 2, w - 6, 1);
  for (let x = x0 + 7; x < x0 + w - 6; x += 12) { R(q, OUT, x, y0 + h - 5, 3, 3); R(q, M[4], x, y0 + h - 5, 2, 2); }
  for (const [x, y, a, b] of wins) { R(q, OUT, x - 4, y - 4, a + 8, b + 8); R(q, M[2], x - 3, y - 3, a + 6, b + 6); R(q, M[4], x - 3, y - 3, a + 5, 1); R(q, M[4], x - 3, y - 3, 1, b + 5); R(q, M[0], x - 3, y + b + 2, a + 6, 1); R(q, OUT, x - 1, y - 1, a + 2, b + 2); R(q, '#f8f0dc', x, y, a, b); }
}
// 輪窗的彎面：上下兩道暗，蓋在轉的圖上面
function eeReelSh(g, x, y, w, h) { R(g, 'rgba(70,44,60,.42)', x, y, w, 8); R(g, 'rgba(70,44,60,.2)', x, y + 8, w, 8); R(g, 'rgba(70,44,60,.2)', x, y + h - 16, w, 8); R(g, 'rgba(70,44,60,.42)', x, y + h - 8, w, 8); }
// 中線：兩頭各一個紅箭頭，中間細線
function eePayline(g, x0, x1, y) { R(g, 'rgba(216,64,46,.75)', x0, y - 1, x1 - x0, 2); for (const [x, d] of [[x0 - 4, 1], [x1 + 4, -1]]) for (let i = 0; i < 5; i++) { R(g, OUT, x + d * i * 2 - (d < 0 ? 2 : 0), y - 12 + i * 2, 2, 24 - i * 4); R(g, '#ff5a40', x + d * i * 2 - (d < 0 ? 2 : 0), y - 10 + i * 2, 2, Math.max(2, 20 - i * 4)); } }
function eeDenBack(q, w, h, s) { eeWall(q, 0, 0, w, h - 24, ramp('#4a3040'), s); R(q, OUT, 0, h - 25, w, 1); eeWood(q, 0, h - 24, w, 24, ramp('#6a4434'), 8, s); R(q, 'rgba(24,14,26,.4)', 0, 0, w, h); }
function eeTray(q, x, y, w, gold) { ccL(q, (p) => ddBox(p, x, y, w, 12, CCT.gd, 2)); R(q, '#2a1a20', x + 3, y + 2, w - 6, 7); for (let i = 0; i < w / 7 - 2; i++) q.drawImage(eeCoin(0), x + 4 + i * 7, y + 1 + (i % 3)); if (gold) R(q, '#fff', x + 6, y + 2, 2, 1); }
// 搖錢匣；v 櫃色、cop 赤銅（鎮南的火輪匣，頂上一圈銅火焰）
function eeSlotBg(g, W, H, v, cop, now) {
  eeBg(g, 'slot' + v + (cop ? 'c' + eeF(now, 170, 4) : ''), W, H, (q, w, h) => {
    eeDenBack(q, w, h, 3); eeTile2(q, 6, 4, 92, 141, '#2c1e2e');
    const C = cop ? '#c06a34' : ['#9a4a34', '#3a7470', '#76508a'][v % 3];
    if (cop) for (let i = 0; i < 9; i++) ccFire(q, 137 + i * 21, 13, 13, 11 + (i % 2) * 2, (eeF(now, 170, 4) + i) % 4);
    eeCab(q, 125, 8, 190, 134, C, CCT.gd, [0, 1, 2].map(i => [145 + i * 52, 40, 46, 63]));
    R(q, OUT, 144, 13, 152, 20); R(q, CCT.gd[2], 145, 14, 150, 18); R(q, CCT.gd[4], 145, 14, 150, 1); R(q, '#2a1620', 147, 16, 146, 14);
    for (let i = 0; i < 24; i++) R(q, i % 2 ? '#ffe08a' : '#e8604a', 146 + i * 6.3 | 0, 15, 2, 1);
    eeTray(q, 176, 118, 88, 1); ddBox(q, 143, 118, 22, 9, ramp(C)); ddBox(q, 275, 118, 22, 9, ramp(C));
    ccL(q, (p) => ddBox(p, 316, 78, 14, 24, CCT.ir, 2));
  });
}
function eeTile2(q, x, y, w, h, col) { R(q, OUT, x + 1, y, w - 2, h); R(q, OUT, x, y + 1, w, h - 2); R(q, col, x + 1, y + 1, w - 2, h - 2); R(q, ramp(col)[3], x + 2, y + 1, w - 4, 1); }
// 拉桿：桿身與紅球
const eeKnob = () => eeCv('knob', 16, 16, (q) => ccL(q, (p) => ddBall(p, 8, 8, 6.5, 6.5, ramp('#e0402e'))));
// 齒輪匣後面會轉的大銅齒輪，八格一圈
const eeGear = (f) => eeCv('gear' + f, 46, 46, (q) => { eeCog(q, 23, 23, 21, 12, f / 8 * Math.PI / 6, ramp('#c07a3a')); ccL(q, (p) => ddBall(p, 23, 23, 5, 5, CCT.gd)); for (let i = 0; i < 5; i++) { const a = i * 1.257 + f * .13; ccL(q, (p) => R(p, '#5a3424', Math.round(22 + Math.cos(a) * 11), Math.round(22 + Math.sin(a) * 11), 3, 3)); } });

/* ---------- 番攤 ---------- */
const eeBowl = () => eeCv('bowl', 96, 50, (q) => ccL(q, (p) => { const T = ramp('#d09a3a'), pr = []; for (let j = 0; j < 36; j++) pr.push(Math.round(88 * Math.sqrt(1 - Math.pow((36 - j) / 37, 2)) / 2) * 2); ddPot(p, 48, 6, pr, T); ddPot(p, 48, 1, [16, 20, 20, 16, 16], T); R(p, T[4], 2, 42, 92, 1); R(p, T[2], 1, 43, 94, 3); R(p, T[0], 2, 46, 92, 1); for (let i = 0; i < 8; i++) R(p, T[1], 12 + i * 10, 33, 6, 1); R(p, T[4], 20, 16, 9, 5); R(p, '#fff8d0', 20, 15, 6, 3); }));

/* ---------- 蟋蟀：俯視、頭朝右（38×26，底是 19×13 的兩倍細） ---------- */
function eeCric(col, hd, f, open) {
  return eeCv(`cric${col}${hd}${f}${open}`, 40, 28, (q) => {
    const T = ramp(col), H = ramp(hd);
    ccL(q, (p) => {
      for (const s of [-1, 1]) { const y = (v) => 14 + s * v - (s < 0 ? 1 : 0), L = (x, v, w) => R(p, T[1], x, y(v), w, 1); for (let i = 0; i < 6; i++) { L(12 - i, 5 + i, 5); L(12 - i, 6 + i, 4); } for (let i = 0; i < 7; i++) L(7 - i, 11 + (f ? 1 : 0) - (i >> 1), 2); L(0, 7 + (f ? 1 : 0), 2); for (let i = 0; i < 4; i++) { L(16 + i + (f ? 1 : 0), 6 + i, 1); L(22 + i - (f ? 1 : 0), 5 + i, 1); } }
      ddBall(p, 12, 14, 11, 5, T); R(p, T[0], 4, 14, 17, 1); for (const y of [11, 16]) R(p, T[1], 6, y, 12, 1); R(p, T[4], 7, 10, 10, 1);
    });
    ccL(q, (p) => { ddBall(p, 26, 14, 6, 6, H); R(p, T[2], 20, 10, 3, 8); R(p, T[3], 20, 10, 3, 1); });
    const m = open ? 3 : 1; for (const s of [-1, 1]) { const y = 14 + s * m - (s < 0 ? 1 : 0); R(q, OUT, 31, y - 1, 5, 3); R(q, '#f0c060', 31, y, 4, 1); }
    for (const y of [9, 17]) { R(q, OUT, 28, y - 1, 3, 3); R(q, '#fffbe0', 29, y - (y > 12 ? 0 : 1), 1, 1); }
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) R(q, OUT, 29 + i, 14 + s * (6 + Math.round(Math.sqrt(i) * 2)) - (s < 0 ? 1 : 0), 1, 1);
  });
}
// 鬥盆：青灰瓦盆、鋪沙，擺在木桌上
function eeBasin(g, W, H) {
  eeBg(g, 'basin', W, H, (q, w, h) => {
    const cx = w >> 1, cy = (h >> 1) + 3; eeWood(q, 0, 0, w, h, ramp('#6a4634'), 20, 5); R(q, 'rgba(24,14,26,.42)', 0, 0, w, h);
    eeEll(q, cx + 3, cy + 6, 108, 59, 'rgba(16,10,20,.45)'); eeEll(q, cx, cy, 106, 60, OUT); eeEll(q, cx, cy, 104, 58, '#5c6c74'); eeEll(q, cx, cy - 2, 104, 56, '#8fa4a8'); eeEll(q, cx, cy - 1, 100, 53, '#728890'); eeEll(q, cx, cy, 94, 50, OUT); eeEll(q, cx, cy + 1, 93, 48, '#b89a6a'); eeEll(q, cx, cy + 3, 91, 46, '#dcc490');
    for (let i = 0; i < 90; i++) { const a = h2(i, 7, 99) * 6.28, r = Math.sqrt(h2(i, 8, 99)); R(q, h2(i, 9, 99) < .5 ? '#c4a872' : '#f0dcac', cx + Math.cos(a) * r * 84 | 0, cy + 3 + Math.sin(a) * r * 41 | 0, 2, 1); }
    for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28; R(q, '#4a5a64', cx + Math.cos(a) * 99 - 1 | 0, cy - 1 + Math.sin(a) * 54 | 0, 3, 1); }
  });
}

/* ---------- 一團會變色的火：八格 ---------- */
function eeBlaze(cols, f) { return eeCv('blaze' + cols[0] + f, 110, 100, (q) => cdFlames(q, [[55, 100, 92, 58, 0], [30, 100, 58, 34, 1.7], [80, 100, 60, 34, 3.9], [44, 100, 74, 34, 5], [67, 100, 70, 34, 2.6]], f / 8, cols)); }

/* ---------- 投壺的銅壺（56×64，壺底中心在 28, 62；壺口在 28, 5、兩耳在 ±10.5） ---------- */
const eePot = () => eeCv('thpot', 56, 66, (q) => {
  eeEll(q, 28, 62, 22, 3.5, 'rgba(16,10,20,.4)');
  ccL(q, (p) => { const T = ramp('#c07c3c'); for (const x of [14, 35]) { ddPot(p, x + 3.5, 12, [6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6], T); R(p, T[2], x < 28 ? 20 : 32, 17, 4, 2); } ddPot(p, 28, 6, [14, 14, 10].concat(Array(26).fill(9), [12, 18, 24, 28, 31, 33, 34, 35, 36, 36, 36, 36, 35, 34, 33, 31, 29, 26, 22, 18, 20, 22, 22]), T); for (const y of [20, 30]) { R(p, T[4], 24, y, 6, 1); R(p, T[0], 24, y + 1, 8, 1); } for (let i = 0; i < 6; i++) { R(p, T[0], 14 + i * 5, 45, 3, 1); R(p, T[4], 14 + i * 5, 44, 3, 1); } });
  R(q, OUT, 22, 6, 12, 1); for (const x of [15, 36]) R(q, OUT, x, 12, 4, 1);
});
// 投壺用的箭（直的）
const eeDart = () => eeCv('dart', 7, 25, (q) => { R(q, OUT, 2, 0, 3, 25); R(q, '#c89a5a', 3, 1, 1, 24); ccL(q, (p) => { R(p, '#fff8e4', 1, 1, 5, 6); R(p, '#e8483a', 1, 5, 5, 2); R(p, '#e8483a', 1, 1, 5, 1); R(p, '#c89a5a', 3, 1, 1, 7); }); });
function eeHall(g, W, H) {
  eeBg(g, 'hall', W, H, (q, w, h) => {
    eeWall(q, 0, 0, w, 98, ramp('#7a5444'), 9); R(q, OUT, 0, 0, w, 7); R(q, CCT.wd[2], 0, 0, w, 5); R(q, CCT.wd[4], 0, 4, w, 1);
    for (const x of [196, 236]) { R(q, OUT, x, 40, 34, 36); R(q, CCT.wd[3], x + 1, 41, 32, 34); R(q, '#f0e0b0', x + 3, 43, 28, 30); for (let i = 0; i < 4; i++) { R(q, CCT.wd[1], x + 8 + i * 6, 43, 1, 30); R(q, CCT.wd[1], x + 3, 48 + i * 7, 28, 1); } }
    ccL(q, (p) => { R(p, '#f4ecd8', 400, 22, 22, 54); R(p, '#8a4a34', 398, 20, 26, 3); R(p, '#8a4a34', 398, 75, 26, 3); }); for (let i = 0; i < 3; i++) { const y = 34 + i * 15; for (let k = 0; k < 16; k++) R(q, i ? '#5a6478' : '#8a94a8', 403 + k, y - Math.round(5 * Math.sin(k / 16 * 3.14) + 2 * Math.sin(k)), 1, 2); } R(q, '#d8402e', 416, 66, 3, 4);
    eeLamp(q, 214, 14); eeLamp(q, 380, 14);
    R(q, 'rgba(30,18,32,.38)', 0, 7, w, 91);
    R(q, OUT, 0, 97, w, 2); eeWood(q, 0, 99, w, h - 99, ramp('#8a6044'), 9, 4); R(q, 'rgba(30,18,32,.3)', 0, 99, w, h - 99); eeEll(q, 320, 100, 40, 6, 'rgba(255,220,150,.16)');
    for (const [k, x] of [[1, 198], [10, 234]]) { eeEll(q, x + 16, 105, 13, 2, 'rgba(16,10,20,.4)'); q.drawImage(charSprite(EE_FOLK[k], 0), x, 74, 32, 32); }
  });
}

/* ---------- 射覆：書齋的石桌與黑陶碗 ---------- */
function eeStudy(g, W, H) {
  eeBg(g, 'study', W, H, (q, w, h) => {
    R(q, '#262a34', 0, 0, w, h); for (let y = 0; y < h; y += 6) R(q, '#2c313c', 0, y, w, 1);
    ccL(q, (p) => { ddBox(p, 8, 8, 154, h - 16, ramp('#6a4a38'), 3); }); R(q, OUT, 11, 11, 148, h - 22);
    for (let r = 0; r < 2; r++) { for (let i = 0; i < 20; i++) { const c = ['#a8483a', '#4a6a94', '#c8a050', '#5a8a5a', '#8a6a9a'][(h2(i, r, 100) * 5) | 0], T = ramp(c), b = 18 + (h2(i, r, 101) * 6 | 0); if (h2(i, r, 102) < .15) continue; R(q, T[1], 13 + i * 7, 13 + r * 29 + 26 - b, 6, b); R(q, T[2], 13 + i * 7, 13 + r * 29 + 26 - b, 4, b); R(q, '#e8dcc0', 14 + i * 7, 13 + r * 29 + 30 - b, 3, 3); } R(q, CCT.wd[2], 11, 39 + r * 29, 148, 3); R(q, CCT.wd[4], 11, 39 + r * 29, 148, 1); }
    R(q, 'rgba(24,18,34,.5)', 11, 11, 148, 60);
    const S0 = ramp('#8a96a0'); ccL(q, (p) => { ddBox(p, 14, 78, 142, h - 90, S0, 3); R(p, S0[3], 17, 79, 136, 22); R(p, S0[4], 17, 78, 136, 1); }); for (let i = 0; i < 26; i++) R(q, S0[i % 2 ? 2 : 4], 20 + (h2(i, 3, 103) * 128 | 0), 82 + (h2(i, 4, 103) * 17 | 0), 4, 1); R(q, S0[0], 15, 102, 140, 1);
  });
}
const eeJarBowl = () => eeCv('blackbowl', 96, 54, (q) => { eeEll(q, 48, 47, 46, 5, 'rgba(16,10,20,.4)'); ccL(q, (p) => { const T = ramp('#54505e'), pr = []; for (let j = 0; j < 36; j++) pr.push(Math.round(84 * Math.sqrt(1 - Math.pow((38 - j) / 40, 2)) / 2) * 2); ddPot(p, 48, 10, pr, T); ddPot(p, 48, 4, [22, 26, 24, 22, 22, 24], T); R(p, T[3], 3, 45, 90, 1); R(p, T[1], 2, 46, 92, 2); R(p, '#c8d0e0', 22, 18, 8, 4); for (let i = 0; i < 9; i++) R(p, '#b8502e', 10 + i * 9, 38, 5, 1); }); });

/* ---------- 飛車 ---------- */
const EE_DAY = ['#5a9ad0', '#70acdc', '#88bee6', '#a2d0ee', '#bee0f4'];
function eeFlyBg(g, W, H, now, x1) {
  eeBg(g, 'fly' + eeF(now, 260, 2), W, H, (q, w, h) => {
    eeSky(q, w, h - 14, EE_DAY); eeHills(q, w, h - 13, 26, '#8abccc', 1, '#a8d4dc'); eeHills(q, w, h - 13, 15, '#74ac8a', 4, '#94c49a');
    eeGrass(q, 0, h - 14, w, 14, CCT.gr, 6); eeCrowd(q, -4, w, h - 15, 21, eeF(now, 260, 2)); R(q, OUT, 0, h - 4, w, 4); R(q, CCT.wd[3], 0, h - 3, w, 2);
  });
  for (let i = 0; i < 5; i++) { const x = ((i * 211 + now / 40) % (W + 200)) - 100; eePut(g, eeCloud(i % 2), Math.round(x), 4 + (i * 37) % 60, 2); }
  eePut(g, eeCv('flygoal' + H, 24, (H >> 1) - 12, (q, w, h) => { ccL(q, (p) => { ccCyl(p, 4, 2, 4, h - 2, ramp('#f0e4d0')); for (let y = 8; y < h; y += 14) R(p, '#d8402e', 4, y, 4, 7); ccFlag(p, 8, 3, 13, 8, ramp('#e8483a'), 1); }); }), x1 - 12, 10, 2);
}
// 機關飛車（朝右 28×16，機頭在右）：圓肚銅身、布翅、尾舵是車號色；f 翅膀上下、螺旋轉
function eeCart(col, f) {
  const [c, g] = mkc(28, 16), T = ramp(col === '#2a2a30' ? '#4a4a5a' : col), U = ramp('#c07c44');
  ccL(g, (q) => { R(q, T[2], 1, 4, 4, 7); R(q, T[4], 1, 4, 3, 1); R(q, T[1], 4, 5, 1, 6); });
  R(g, OUT, 0, f ? 3 : 6, 2, f ? 9 : 3); R(g, '#e8f0f4', 0, f ? 4 : 7, 1, f ? 7 : 1);
  ccL(g, (q) => { ddPot(q, 13, 7, [16, 20, 20, 18, 14], U); R(q, T[2], 5, 10, 18, 1); R(q, U[3], 22, 8, 4, 3); R(q, '#fff0b0', 25, 8, 1, 2); });
  ccL(g, (q) => { R(q, '#e8b890', 15, 3, 4, 3); R(q, T[2], 15, 2, 4, 1); R(q, '#4a3a34', 15, 5, 4, 2); });
  R(g, '#bfe8f4', 17, 4, 2, 1); R(g, OUT, 18, 4, 1, 1);
  ccL(g, (q) => { const y = f ? 2 : 6; for (let i = 0; i < 11; i++) { R(q, i % 3 === 2 ? '#c8bca0' : '#f8f0dc', 4 + i, y - (f ? (10 - i) >> 2 : -((10 - i) >> 2)), 1, 4); } R(q, T[2], 4, y + (f ? 1 : 3), 11, 1); });
  R(g, OUT, 8, 13, 3, 3); R(g, '#9aa0b0', 9, 14, 1, 1); R(g, OUT, 18, 13, 3, 3); R(g, '#9aa0b0', 19, 14, 1, 1);
  return c;
}

/* ---------- 押魚：黑水渡的夜 ---------- */
function eeRiver(g, W, H, now) {
  eeBg(g, 'river' + eeF(now, 420, 4), W, H, (q, w, h) => {
    const f = eeF(now, 420, 4); eeSky(q, w, 75, ['#222a44', '#2a3654', '#344464']); for (let i = 0; i < 26; i++) R(q, '#e8eef8', h2(i, 1, 104) * w | 0, h2(i, 2, 104) * 50 | 0, 1, 1); eeEll(q, 404, 20, 11, 11, '#f8f0c8'); eeEll(q, 400, 17, 3, 3, '#e4d8a4');
    eeHills(q, w, 75, 18, '#1e2840', 2, '#2c3a58'); R(q, '#16283c', 0, 75, w, h - 75); for (let i = 0; i < 70; i++) { const x = (h2(i, 3, 104) * w + f * 2) | 0, y = 77 + (h2(i, 4, 104) * (h - 78) | 0); R(q, i % 3 ? '#24405a' : '#3a6480', x, y, 6 + (y - 75 >> 3), 1); } for (let y = 78; y < h; y += 4) R(q, '#c8c08c', 398 + ((y + f) % 3) * 2, y, 9 - (y % 3) * 2, 1);
    for (const x of [14, 60, 106]) { R(q, OUT, x - 1, 66, 7, 40); ccCyl(q, x, 66, 5, 40, CCT.dk); }
    ccL(q, (p) => { ccPlank(p, 0, 64, 130, 12, CCT.wd, 9, 6); R(p, CCT.wd[4], 0, 64, 130, 1); }); R(q, OUT, 30, 30, 2, 35); R(q, CCT.wd[3], 30, 30, 1, 34); R(q, OUT, 30, 30, 12, 2); ddLantern(q, 40, 34, 9, 9, CCT.rd, f);
    const m = { head: 'douli', body: 'suoyi', cloth: '#8a7a4a', skin: 1 }; q.drawImage(charSprite(m, 2), 74, 33, 32, 32);
  });
}
const eeNet = () => eeCv('net', 88, 34, (q) => { ccL(q, (p) => { for (let y = 0; y < 26; y++) { const k = Math.round(y * y / 38); for (let x = 4 + k; x < 84 - k; x++) if ((x + y) % 5 === 0 || (x - y + 100) % 5 === 0) R(p, '#a8c0b4', x, 5 + y, 1, 1); } }, 'rgba(20,28,40,.55)'); ccL(q, (p) => { ccLog(p, 2, 3, 84, 3, CCT.wd); }); for (let i = 0; i < 6; i++) { R(q, OUT, 8 + i * 14, 0, 5, 4); R(q, '#e88a3a', 9 + i * 14, 1, 3, 2); } });

/* ---------- 鬥雞的竹圈 ---------- */
function eeRing(g, W, H, now, flags) {
  const up = eeF(now, 300, 2);
  eeBg(g, 'ckring' + up + (flags ? 'f' : ''), W, H, (q, w, h) => {
    R(q, '#54404a', 0, 0, w, h); eeDirt(q, 0, 26, w, h - 26, ramp('#8a6a4a'), 3);
    eeCrowd(q, -4, w, 0, 31, up); R(q, 'rgba(42,26,52,.38)', 0, 0, w, 26); eeCrowd(q, -9, w, 10, 36, up); if (flags) eeBunt(q, 0, w, 0, EE_FLAG);
    const cx = w >> 1, cy = (h >> 1) + 17, post = (a0, a1) => { for (let a = a0; a < a1; a++) { const t = a / 44 * Math.PI * 2, x = Math.round(cx + Math.cos(t) * 189), y = Math.round(cy + Math.sin(t) * 54); R(q, OUT, x - 2, y - 10, 5, 12); R(q, CC_BAM[3], x - 1, y - 9, 1, 10); R(q, CC_BAM[2], x, y - 9, 1, 10); R(q, CC_BAM[1], x + 1, y - 9, 1, 10); R(q, CC_BAM[0], x - 1, y - 5, 3, 1); } };
    post(22, 45); eeEll(q, cx, cy, 190, 55, OUT); eeEll(q, cx, cy, 188, 53, '#b8905a'); eeEll(q, cx, cy + 2, 184, 50, '#dcb878'); eeEll(q, cx - 10, cy, 130, 30, '#e8c88c');
    for (let i = 0; i < 80; i++) { const a = h2(i, 5, 105) * 6.28, r = Math.sqrt(h2(i, 6, 105)); R(q, i % 3 ? '#c49c60' : '#f4dca4', cx + Math.cos(a) * r * 176 | 0, cy + Math.sin(a) * r * 46 | 0, 4, 1); }
  });
  // 前面的竹樁單獨一張，蓋在雞的前面
  return () => eePut(g, eeCv('ckfront' + W + H, W >> 1, H >> 1, (q, w, h) => { const cx = w >> 1, cy = (h >> 1) + 17; for (let a = 0; a <= 22; a++) { const t = a / 44 * Math.PI * 2, x = Math.round(cx + Math.cos(t) * 189), y = Math.round(cy + Math.sin(t) * 54); R(q, OUT, x - 2, y - 10, 5, 12); R(q, CC_BAM[3], x - 1, y - 9, 1, 10); R(q, CC_BAM[2], x, y - 9, 1, 10); R(q, CC_BAM[1], x + 1, y - 9, 1, 10); R(q, CC_BAM[0], x - 1, y - 5, 3, 1); } }), 0, 0, 2);
}

/* ---------- 划拳：酒館 ---------- */
function eeTavern(g, W, H) {
  eeBg(g, 'tavern', W, H, (q, w, h) => {
    eeWall(q, 0, 0, w, 76, ramp('#7a5040'), 8); for (const y of [30, 60]) { R(q, OUT, 100, y, 240, 5); R(q, CCT.wd[3], 100, y + 1, 240, 1); R(q, CCT.wd[1], 100, y + 2, 240, 2); }
    for (let i = 0; i < 15; i++) for (const y of [30, 60]) { const c = ['#8a5236', '#54607a', '#b86238', '#6a7a5a'][(h2(i, y, 106) * 4) | 0]; ccL(q, (p) => { ddPot(p, 110 + i * 16, y - 14, [7, 9, 11, 12, 12, 12, 11, 10, 9, 8, 8, 8, 8], ramp(c)); R(p, '#c8402e', 107 + i * 16, y - 16, 6, 3); }); }
    eeLamp(q, 92, 10); eeLamp(q, 350, 10); R(q, 'rgba(30,18,32,.5)', 0, 0, w, 76);
    R(q, OUT, 0, 74, w, 2); eeWood(q, 0, 76, w, h - 76, ramp('#a06c46'), 16, 2); R(q, ramp('#a06c46')[4], 0, 76, w, 1); R(q, 'rgba(30,18,32,.28)', 0, 80, w, h - 80);
  });
}
// 一只酒碗：n 有沒有酒
const eeBowlS = (n) => eeCv('bowls' + n, 11, 8, (q) => ccL(q, (p) => { const T = ramp('#e8e4dc'); eeEll(p, 5, 2, 4.4, 1.6, n ? '#f0b040' : '#8a8494'); R(p, T[4], 1, 2, 2, 1); ddPot(p, 5.5, 3, [9, 8, 6, 4], T); }));
// 伸出 n 根手指的手（18×22，手腕在下、大拇指在右）
const eeHand = (n) => eeCv('hand' + n, 22, 26, (q) => ccL(q, (p) => {
  const T = caSkin('#f0c49c'), F = [[3, 6], [7, 3], [11, 4], [15, 7]];
  R(p, '#3a6a9a', 5, 22, 12, 3); R(p, '#5a8aba', 5, 22, 12, 1); ddBox(p, 3, 11, 16, 11, [T[0], T[0], T[1], T[2], T[2]], 3);
  for (let i = 0; i < 4; i++) { const [x, y] = F[i]; if (i < Math.min(n, 4)) { R(p, T[1], x, y, 3, 11 - y + 2); R(p, T[2], x, y + 1, 1, 9 - y + 2); R(p, T[0], x + 2, y + 1, 1, 11 - y); if (i) R(p, OUT, x - 1, Math.max(y, F[i - 1][1]) + 1, 1, 11 - y); } else { R(p, T[1], x, 9, 3, 5); R(p, T[2], x, 9, 2, 1); R(p, T[0], x, 13, 3, 1); if (i) R(p, T[0], x - 1, 10, 1, 4); } }
  if (n === 5) { R(p, T[1], 18, 12, 3, 4); R(p, T[2], 18, 12, 3, 1); } else { R(p, T[2], 6, 16, 9, 1); R(p, T[1], 6, 17, 9, 2); R(p, T[0], 6, 19, 9, 1); }
}));

/* ---------- 腳夫、驛傳的路 ---------- */
function eeRoad(g, W, H, y0, y1, X0, X1, now) {
  eeBg(g, `road${y0}_${y1}_${X0}_${X1}_${eeF(now, 300, 2)}`, W, H, (q, w, h) => {
    eeGrass(q, 0, 0, w, h, CCT.gr, 11); const a = y0 >> 1, b = y1 >> 1; eeCrowd(q, 74, w - 74, a - 16, 51, eeF(now, 300, 2)); R(q, OUT, 0, a - 2, w, 2); eeDirt(q, 0, a, w, b - a, ramp('#a07c50'), 12); R(q, OUT, 0, b, w, 1); R(q, ramp('#a07c50')[1], 0, b - 2, w, 2);
    for (let i = 0; i < 24; i++) ddFlower(q, h2(i, 1, 107) * w | 0, b + 2 + (h2(i, 2, 107) * Math.max(1, h - b - 6) | 0), ['#f8f0dc', '#f0a0b0', '#ffd84a'][i % 3]);
    for (const [x, c] of [[X0 >> 1, '#f4ecd8'], [X1 >> 1, '#e04a36']]) { for (let y = a; y < b; y += 4) { R(q, c, x, y, 2, 2); R(q, OUT, x, y + 2, 2, 2); } }
    for (const x of [4, w - 46]) { ccL(q, (p) => { ddLeg(p, x + 6, 14, 8, CCT.wd); ddLeg(p, x + 34, 14, 8, CCT.wd); ddBox(p, x, 5, 42, 13, CCT.wd, 2); }); R(q, '#3a2630', x + 3, 8, 36, 8); }
  });
}
// 挑擔的腳夫（朝右 22×20）：地圖上的小人側身、肩上一根扁擔；load 越大擔子越滿，−1 不挑
function eePorter(cloth, f, load) {
  const [c, g] = mkc(22, 20), L = { head: 'band', hair: '#2a2420', skin: 1, body: 'tunic', cloth, pants: '#4a4048' };
  g.drawImage(charSprite(L, f ? 2 + 4 : 2 + 12), 3, 3);
  const y = f ? 13 : 12; R(g, OUT, 0, y - 1, 22, 3); R(g, '#e0b068', 0, y, 22, 1);
  for (const x of [0, 15]) { ccL(g, (q) => ddPot(q, x + 3.5, y + 3, [6, 6, 5, 4], DDT.sk)); if (load > 0) { R(g, OUT, x, y + 1, 7, 2); R(g, x ? '#ffa840' : '#8ac85a', x + 1, y + 2, 5, 1); if (load > 1) R(g, x ? '#ffa840' : '#8ac85a', x + 2, y + 1, 3, 1); } }
  return c;
}

/* ---------- 三危的針峰、放鴉 ---------- */
function eePeaks(g, W, H, now) {
  eeBg(g, 'peaks', W, H, (q, w, h) => {
    eeSky(q, w, h, ['#5a4a78', '#7a5682', '#a86478', '#d07a62', '#eca05a', '#f8c474']); eeEll(q, 384, 104, 15, 15, '#ffe8a8'); eeHills(q, w, h, 38, '#8a4a62', 3, '#a85a68');
    const cx = w >> 1, T = ramp('#6a5c7c');
    for (const [x, ph, pw] of [[cx - 60, 75, 21], [cx + 60, 82, 22], [cx, 100, 25]]) ccL(q, (p) => { for (let j = 0; j < ph; j++) { const u = j / ph, k = Math.max(1, Math.round(pw * Math.pow(u, .8) + (h2(j >> 2, x, 108) - .5) * 3 * u)), y = h - 15 - ph + j; for (let i = -k; i < k; i++) { const v = i / k; R(p, T[v < -.45 ? 3 : v < .1 ? 2 : v < .6 ? 1 : 0], x + i, y, 1, 1); } if (j % 11 === 5) R(p, T[0], x - k + 2, y, k, 1); if (j % 11 === 6) R(p, T[4], x - k + 1, y, k >> 1, 1); } });
    for (let i = 0; i < 9; i++) eeEll(q, i * 54 + 8, h - 2, 34, 13, i % 2 ? '#c04a44' : '#d05a48'); for (let i = 0; i < 9; i++) eeEll(q, i * 54 - 10, h + 2, 30, 11, '#e87a5a');
    ccL(q, (p) => { ccCyl(p, cx - 2, h - 34, 4, 28, CCT.wd); ccLog(p, cx - 45, h - 37, 86, 4, CCT.wd); });
  });
}
// 鴉（22×16，朝右，身子中心在 10, 9）：圓身、黃嘴、腳上色帶
const eeCrow = (band, f) => eeCv('crow' + band + f, 24, 18, (q) => {
  const T = ['#1c1a2a', '#2a2838', '#3a3850', '#565478', '#8886b0'];
  ccL(q, (p) => { R(p, T[1], 1, 9, 5, 2); R(p, T[0], 0, 11, 5, 1); ddBall(p, 10, 10, 6, 4, T); ddBall(p, 16, 8, 3.6, 3.6, T); R(p, '#f0b83a', 19, 8, 3, 1); R(p, '#c88a24', 19, 9, 2, 1); });
  R(q, '#fffbe0', 17, 7, 1, 1);
  if (f === 1) ccL(q, (p) => { for (let i = 0; i < 6; i++) R(p, T[i < 2 ? 3 : 2], 5 + i, 1 + i, 7 - (i >> 1), 1); R(p, T[1], 11, 7, 3, 2); });
  else if (f === 2) ccL(q, (p) => { for (let i = 0; i < 5; i++) R(p, T[i < 1 ? 3 : 1], 7 - i, 10 + i, 6, 1); });
  else ccL(q, (p) => { R(p, T[2], 5, 9, 7, 3); R(p, T[3], 6, 9, 5, 1); });
  R(q, OUT, 9, 13, 5, 4); R(q, band, 10, 14, 3, 2);
});

/* ---------- 鎮北校場的角抵 ---------- */
function eeYard(g, W, H, now) {
  eeBg(g, 'yard' + eeF(now, 340, 2), W, H, (q, w, h) => {
    eeSky(q, w, 50, ['#4a5a78', '#5c6e8e', '#7084a2']); const S0 = ramp('#7c8496'); ccBrick(q, 0, 38, w, 46, S0, 7, 16, 4); for (let x = 2; x < w; x += 26) { R(q, OUT, x - 1, 31, 16, 8); ccBox(q, x, 32, 14, 7, S0); R(q, '#f4f8fc', x, 31, 14, 2); }
    R(q, 'rgba(30,26,52,.42)', 0, 0, w, 84); for (const x of [58, 370]) { ccL(q, (p) => { ccCyl(p, x, 32, 3, 52, CCT.dk); ccFlag(p, x + 3, 34, 16, 22, ramp('#2a4a8a'), 1); }); R(q, '#e8ecf4', x + 7, 39, 7, 6); R(q, '#2a4a8a', x + 9, 41, 3, 2); }
    R(q, '#dfe8f2', 0, 84, w, h - 84); for (let i = 0; i < 60; i++) R(q, i % 2 ? '#c4d2e4' : '#f8fcff', h2(i, 1, 109) * w | 0, 86 + (h2(i, 2, 109) * (h - 88) | 0), 6, 1);
    eeCrowd(q, 4, 150, 72, 61, eeF(now, 340, 2), EE_ARMY.concat(EE_SNOWFOLK)); eeCrowd(q, 292, w - 8, 72, 67, eeF(now, 340, 2), EE_ARMY.concat(EE_SNOWFOLK));
    eeEll(q, w >> 1, 118, 166, 27, OUT); eeEll(q, w >> 1, 118, 164, 25, '#c89a5c'); eeEll(q, w >> 1, 119, 158, 22, '#e4c080'); eeEll(q, (w >> 1) - 15, 116, 110, 12, '#f0d298'); for (let i = 0; i < 26; i++) { const a = i / 26 * 6.28; ccL(q, (p) => R(p, i % 2 ? '#d8402e' : '#f4ecd8', (w >> 1) + Math.cos(a) * 163 - 3 | 0, 117 + Math.sin(a) * 25 | 0, 7, 3)); }
  });
}
// 摔跤的人（26×32，朝右，腳底中心在 11, 31）；cr 壓低
const eeWres = (cloth, skin, hair, cr) => eeCv(`wres${cloth}${skin}${hair}${cr ? 1 : 0}`, 30, 32, (q) => {
  const K0 = caSkin(skin), K = [K0[0], K0[0], K0[1], K0[2], K0[2]], C = ramp(cloth), H = ramp(hair), d = cr ? 3 : 0;
  ccL(q, (p) => { for (const [x, o] of [[14, 1], [6, 0]]) { ddBox(p, x, 20 + d, 6, 10 - d, ramp('#4a4458'), 1); R(p, '#2a2430', x, 28, 7, 3); R(p, '#e8dcc0', x, 27, 6, 1); } });
  ccL(q, (p) => { ddBox(p, 4, 10 + d, 15, 11, K, 3); R(p, K[1], 9, 15 + d, 7, 1); R(p, C[2], 4, 19 + d, 15, 4); R(p, C[4], 5, 19 + d, 12, 1); R(p, CCT.gd[3], 9, 20 + d, 4, 3); R(p, C[1], 12, 23 + d, 4, 4); });
  ccL(q, (p) => { ddBox(p, 13, 12 + d, 13, 4, K, 1); R(p, K[3], 24, 11 + d, 4, 5); });
  ccL(q, (p) => { ddBox(p, 6, 1 + d, 12, 11, K, 4); R(p, H[2], 7, 1 + d, 10, 3); R(p, H[2], 6, 3 + d, 3, 6); R(p, H[3], 8, 1 + d, 6, 1); ddBall(p, 9, 1 + d, 3, 2, H); R(p, '#e04a36', 6, 4 + d, 12, 1); });
  R(q, OUT, 15, 6 + d, 1, 2); R(q, OUT, 14, 5 + d, 3, 1); R(q, '#e88a7a', 12, 9 + d, 2, 1); R(q, OUT, 15, 10 + d, 2, 1);
});

/* ---------- 冰道、冰洞 ---------- */
function eeSnowEdge(q, x, y, w, s) { for (let i = 0; i < w; i++) { const k = 1 + Math.round(1.5 + 1.5 * Math.sin((i + s) / 9) + h2(i >> 2, s, 110)); R(q, '#ffffff', x + i, y - k, 1, k); R(q, '#b8cce0', x + i, y, 1, 1); } }
function eeIce(q, x, y, w, h, s) { R(q, '#a4d6ea', x, y, w, h); for (let i = 0; i < w * h / 150; i++) { const a = h2(i, s, 111) * (w - 14) | 0, b = h2(i, s, 112) * h | 0, n = 4 + (h2(i, s, 113) * 9 | 0); R(q, i % 3 ? '#c4e8f4' : '#8cc4de', x + a, y + b, n, 1); if (i % 5 === 0) for (let k = 0; k < 7; k++) R(q, '#e8f8fc', x + a + k, y + Math.max(0, b - k), 2, 1); } }
// 冰上的圈：半徑照規則給（畫面上的像素），用細的像素畫正圓
const eeHouse = (r) => eeCv('house' + Math.round(r), Math.ceil(r) + 2, Math.ceil(r) + 2, (q, w) => { const c = w >> 1, k = r / 2, L = [[k, OUT], [k - .8, '#2f6ab8'], [k * .66 + .5, OUT], [k * .66, '#f6fafc'], [k * .33 + .5, OUT], [k * .33, '#e0402e'], [2, '#fff4d0']]; for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const d = Math.hypot(x + .5 - c, y + .5 - c); let col = null; for (const [a, b] of L) if (d <= a) col = b; if (col) R(q, col, x, y, 1, 1); } });
const eeStoneCv = (r, mine) => eeCv(`cstone${Math.round(r)}_${mine ? 1 : 0}`, Math.round(r) + 5, Math.round(r) + 6, (q, w) => { const c = w >> 1, k = r / 2; eeEll(q, c + 1, c + 2, k + 1, k, 'rgba(30,50,80,.35)'); ccL(q, (p) => ddBall(p, c, c, k, k, ramp('#9aa2b0'))); const T = ramp(mine ? '#2f6ab8' : '#e0402e'); ccL(q, (p) => { ddBall(p, c, c, k * .6, k * .6, T); }); R(q, T[4], c - 2, c - 1, 4, 1); });
const eeHole = () => eeCv('hole', 74, 30, (q) => { eeEll(q, 37, 15, 36, 14, '#ffffff'); eeEll(q, 37, 16, 35, 13, '#c0d6e8'); eeEll(q, 37, 15, 31, 11, OUT); eeEll(q, 37, 16, 29, 9.5, '#16486a'); eeEll(q, 37, 18, 24, 6.5, '#1e6088'); R(q, '#7ac0dc', 22, 17, 10, 1); R(q, '#7ac0dc', 40, 21, 8, 1); });
// 冰鱒：身長照寸數
const eeTrout = (len) => eeCv('trout' + len, 26 + Math.round(len * 2.5), 12 + Math.round(len / 2), (q, w, h) => ccL(q, (p) => { const T = ramp('#6ea0b8'), cy = h / 2, rx = (w - 10) / 2, ry = (h - 4) / 2, cx = w - rx - 2; for (let i = 0; i < 7; i++) R(p, T[i < 4 ? 2 : 1], 1 + i, Math.round(cy - 5 + i * .7), 1, Math.round(10 - i * 1.4)); ddBall(p, cx, cy, rx, ry, T); eeEll(p, Math.round(cx) + 1, Math.round(cy + ry * .5), rx * .72, Math.max(1.2, ry * .36), '#f4f8f4'); R(p, T[1], cx - 3, cy - ry - 1, 7, 2); for (let x = cx - rx + 5; x < cx + rx - 7; x += 4) R(p, '#e8787a', x, cy - 1, 2, 1); R(p, T[1], cx + rx - 7, cy - 2, 1, 5); R(p, '#ffffff', cx + rx - 5, cy - 2, 2, 2); R(p, OUT, cx + rx - 4, cy - 2, 1, 2); }));

/* ---------- 跑馬場 ---------- */
// 直道的底圖：看台 y 0–46、白欄、跑道 y 54 起；n 條道、每條高 lane；mud 泥地
function eeTurf(g, W, H, now, o) {
  eeBg(g, `turf${o.n}_${o.mud ? 1 : 0}_${o.X1}_${o.set ? 1 : 0}_${eeF(now, 280, 2)}`, W, H, (q, w, h) => {
    eeStand(q, w, 23, 71, eeF(now, 280, 2), o.set); eeGrass(q, 0, 23, w, 6, CCT.gr, 3); const y1 = (H - 24) >> 1, T = ramp(o.mud ? '#7a5844' : '#a87648');
    eeDirt(q, 0, 27, w, y1 - 27, T, 8, o.mud); for (let i = 1; i < o.n; i++) { const y = Math.round((58 + i * o.lane - 1) / 2); for (let x = 0; x < w; x += 10) R(q, T[4], x, y, 6, 1); }
    eeGrass(q, 0, y1, w, h - y1, CCT.gr, 4); eeRail(q, w, 25); eeRail(q, w, y1); eeGoal(q, (o.X1 >> 1) + 1, 28, y1 - 1); R(q, OUT, 28, 28, 1, y1 - 29);
    const X = o.X1 >> 1; ccL(q, (p) => { ccCyl(p, X, 11, 3, 18, CCT.gd); ccFlag(p, X + 3, 12, 14, 9, ramp('#e0402e'), 1); });
  });
}
// 馬加騎手（朝右 26×26，馬鼻在右邊）；cloth 號衣的色
function eeRider(coat, mane, cloth, f, skin) {
  return eeCv('rider' + coat.join() + mane + cloth + f + (skin | 0), 26, 27, (q) => {
    const h = bxHorse(coat, mane, cloth, f); q.save(); q.translate(25, 6); q.scale(-1, 1); q.drawImage(h, 0, 0); q.restore();
    const L = { head: 'band', hair: '#2a2420', skin: skin | 0, body: 'tunic', cloth: cloth === '#2a2a30' ? '#4a4a5a' : cloth, pants: '#f0e8d8' }; q.drawImage(charSprite(L, 2), 0, 0, 16, 13, 4 - (f ? 0 : 1), 0 + (f ? 1 : 0), 16, 13);
  });
}

/* ---------- 湊廿一的桌 ---------- */
function eeBjBg(g, W, H) {
  eeBg(g, 'bj', W, H, (q, w, h) => {
    eeDenBack(q, w, h, 6); const cx = w >> 1, F = ramp('#9a2e34'), arc = (d, c) => { for (let y = 0; y < h; y++) { const u = (y + 210 + d) / 360; if (u < 1) { const k = Math.round(660 * Math.sqrt(1 - u * u)); if (k > 0) R(q, c, cx - k, y, k * 2, 1); } } };
    for (const [d, c] of [[-8, OUT], [-7, CCT.wd[1]], [-3, CCT.wd[3]], [-1, CCT.wd[2]], [3, OUT], [4, CCT.gd[3]], [5, F[1]], [8, F[2]]]) arc(d, c);
    for (let x = 6; x < w; x += 12) for (let y = 4; y < 128; y += 12) { const u = (y + 220) / 360; if (Math.abs(x - cx) < 660 * Math.sqrt(Math.max(0, 1 - u * u)) - 8 && (x / 12 + y / 12 | 0) % 2) { R(q, F[1], x, y, 3, 1); R(q, F[1], x + 1, y - 1, 1, 3); } }
    for (let a = 0; a < 60; a++) { const t = .12 + a / 60 * 2.9, x = cx + Math.cos(t) * 190, y = -30 + Math.sin(t) * 110; R(q, CCT.gd[2], x | 0, y | 0, 3, 1); }
    for (const [x] of BJPOS) { const u = x / 2; R(q, F[3], u - 37, 97, 74, 1); R(q, F[3], u - 37, 128, 74, 1); R(q, F[3], u - 38, 98, 1, 30); R(q, F[3], u + 37, 98, 1, 30); }
  });
}

/* ---------- 鬥坑：名冊牆、坑邊、生死狀 ---------- */
function eeBoards(g, W, H) { eeBg(g, 'boards', W, H, (q, w, h) => { eeWall(q, 0, 0, w, h, ramp('#4a3038'), 12); R(q, 'rgba(20,12,24,.35)', 0, 0, w, h); R(q, OUT, 0, 0, w, 5); R(q, CCT.rd[2], 0, 0, w, 3); R(q, CCT.rd[4], 0, 0, w, 1); }); }
function eePit(g, W, H, now) {
  const f = eeF(now, 160, 4);
  eeBg(g, 'pit' + f, W, H, (q, w, h) => {
    R(q, '#33222e', 0, 0, w, h); eeCrowd(q, -4, w, 6, 81, f >> 1); R(q, 'rgba(42,22,44,.5)', 0, 0, w, 24); eeCrowd(q, -8, w, 16, 85, f >> 1); R(q, 'rgba(42,22,44,.3)', 0, 0, w, 34);
    R(q, OUT, 0, 32, w, 2); ccPlank(q, 0, 34, w, 26, CCT.dk, 11, 3); R(q, OUT, 0, 60, w, 1); eeDirt(q, 0, 61, w, h - 61, ramp('#9a7048'), 14); R(q, 'rgba(42,22,44,.3)', 0, 34, w, h - 34);
    for (const x of [172, 268]) ccTorch(q, x, 34, f);
  });
}
function eeOath(g, W, H) {
  eeBg(g, 'oath', W, H, (q, w, h) => {
    eeWood(q, 0, 0, w, h, ramp('#6a4634'), 18, 7); R(q, 'rgba(24,14,26,.35)', 0, 0, w, h); R(q, 'rgba(16,10,20,.45)', 84, 11, 280, h - 16);
    ccL(q, (p) => { R(p, '#f0e2be', 80, 8, 280, h - 18); for (let x = 80; x < 360; x += 3) { if (h2(x, 1, 114) < .4) p.clearRect(x, 8, 3, 1); if (h2(x, 2, 114) < .4) p.clearRect(x, h - 11, 3, 1); } }); R(q, '#d8c498', 82, h - 13, 276, 2); R(q, '#d8c498', 356, 10, 3, h - 22); R(q, '#c8402e', 88, 14, 264, 1); for (let i = 0; i < 30; i++) R(q, '#e4d2a4', 90 + (h2(i, 3, 114) * 254 | 0), 18 + (h2(i, 4, 114) * (h - 40) | 0), 7, 1);
    ccL(q, (p) => { ccLog(p, 372, 40, 58, 4, CCT.wd); R(p, '#e8dcc0', 366, 40, 7, 4); R(p, '#2a2233', 362, 41, 5, 2); }); ccL(q, (p) => ddBox(p, 376, 100, 44, 26, ramp('#54505e'), 3)); R(q, '#1c1824', 381, 105, 34, 14); R(q, '#6a6880', 384, 107, 8, 1);
  });
}
// 榜：木框、紅布
function eeBoardBg(g, W, H, col) { eeBg(g, 'board' + col, W, H, (q, w, h) => { const T = ramp(col); R(q, OUT, 0, 0, w, h); ccL(q, (p) => ddBox(p, 1, 1, w - 2, h - 2, CCT.wd, 3)); for (let x = 10; x < w - 14; x += 30) { R(q, CCT.wd[1], x, 3, 10, 1); R(q, CCT.wd[1], x + 6, h - 4, 10, 1); } R(q, OUT, 6, 6, w - 12, h - 12); R(q, T[2], 7, 7, w - 14, h - 14); R(q, T[3], 7, 7, w - 14, 1); R(q, T[1], 7, h - 9, w - 14, 2); for (let x = 12; x < w - 10; x += 12) for (let y = 14; y < h - 10; y += 12) if (((x / 12 | 0) + (y / 12 | 0)) % 2) { R(q, T[1], x, y, 3, 1); R(q, T[1], x + 1, y - 1, 1, 3); } for (const x of [3, w - 6]) for (const y of [3, h - 6]) { R(q, OUT, x - 1, y - 1, 5, 5); R(q, CCT.gd[4], x, y, 3, 3); } }); }

/* ---------- 猜火色：石屋的火盆 ---------- */
const EE_BLAZE = { red: ['#a8281e', '#e8402a', '#ff8a3a', '#ffd060', '#fff4c8'], cyan: ['#1a4a9a', '#2a8ad8', '#50c0f0', '#a8ecff', '#f4ffff'], purple: ['#4a208a', '#8a3ad0', '#b86af0', '#e4b0ff', '#fff0ff'] };
const eeFirepan = () => eeCv('firepan', 116, 40, (q) => ccL(q, (p) => { const T = ramp('#c07c3c'); for (const x of [22, 54, 86]) ddPot(p, x + 4, x === 54 ? 26 : 20, [10, 10, 9, 9, 8, 8, 8, 9, 10, 11], T); ddPot(p, 58, 6, [108, 110, 110, 108, 106, 104, 100, 96, 90, 82, 74, 64], T); R(p, T[4], 5, 5, 106, 1); R(p, '#3a2028', 8, 6, 100, 2); for (let i = 0; i < 12; i++) R(p, i % 3 ? '#e8662a' : '#ffc050', 10 + i * 8, 5, 5, 2); for (let i = 0; i < 9; i++) { R(p, T[4], 16 + i * 10, 11, 5, 1); R(p, T[0], 16 + i * 10, 12, 5, 1); } }));
function eeForge(g, W, H) { eeBg(g, 'forge', W, H, (q, w, h) => { ccBrick(q, 0, 0, w, h - 24, ramp('#5a4658'), 9, 22, 5); R(q, 'rgba(24,14,30,.5)', 0, 0, w, h - 24); eeWood(q, 0, h - 24, w, 24, ramp('#6a4a40'), 8, 3); R(q, OUT, 0, h - 25, w, 1); eeEll(q, w >> 1, h - 10, 84, 9, 'rgba(255,190,110,.16)'); R(q, OUT, 10, 5, 122, 88); R(q, '#2c1e2e', 11, 6, 120, 86); R(q, CCT.wd[2], 11, 6, 120, 1); }); }

/* ---------- 鎮東：輪上的符號（24×24）、一網的東西（16×16）、摔車的煙 ---------- */
const eePuff = () => eeCv('puff', 24, 18, (q) => cdBlobs(q, 24, 18, [[7, 11, 6], [14, 8, 6], [18, 12, 5]], ['#8a8a9a', '#b0b0bc', '#d0d0d8', '#ececf0'], 5));
function eeSym(k) {
  const [c, g] = mkc(24, 24), U = ramp('#c87c3c'), S0 = ramp('#aab2c2');
  if (k === 'gear') eeCog(g, 12, 12, 10, 8, 0, U);
  else if (k === 'spring') { ccL(g, (q) => { for (let i = 0; i < 6; i++) { const y = 4 + i * 3; R(q, S0[3], 5, y, 14, 1); R(q, S0[1], 5, y + 1, 14, 1); R(q, S0[4], 7, y, 4, 1); } R(q, S0[2], 4, 2, 16, 2); R(q, S0[2], 4, 20, 16, 2); R(q, S0[4], 4, 2, 12, 1); R(q, '#d8402e', 10, 1, 4, 1); }); }
  else if (k === 'bird') { ccL(g, (q) => { for (let i = 0; i < 5; i++) R(q, U[1], 1 + i, 9 + i, 4, 2); ddBall(q, 11, 14, 7, 5, U); ddBall(q, 17, 9, 4, 4, U); R(q, '#ffd84a', 20, 9, 3, 2); R(q, U[1], 9, 19, 1, 3); R(q, U[1], 13, 19, 1, 3); }); ccL(g, (q) => { for (let i = 0; i < 6; i++) R(q, i % 2 ? '#e8dcc0' : '#fffaf0', 6 + i, 5 + i, 7, 1); }); R(g, '#fffbe0', 17, 7, 2, 2); R(g, OUT, 18, 7, 1, 2); }
  else if (k === 'eye') { ccL(g, (q) => ddBall(q, 12, 12, 10, 9, ramp('#f0c49c'))); for (const [x, y] of [[4, 11], [15, 11], [9, 5]]) { eeEll(g, x + 3, y + 2, 3, 2.6, OUT); eeEll(g, x + 3, y + 2, 2, 1.8, '#fffdf4'); R(g, '#2a7aa8', x + 2, y + 1, 2, 2); } R(g, '#b8503c', 9, 17, 6, 1); }
  else if (k === 'cart') g.drawImage(bxdCart('#d8402e', 0), 2, 0, 26, 16, 0, 4, 24, 16);
  else { ccL(g, (q) => ddBall(q, 12, 12, 7, 7, ramp('#6a6a7a'))); eeEll(g, 12, 12, 4, 4, OUT); eeEll(g, 12, 12, 3, 3, '#3a3444'); }
  return c;
}
function eeCatch(i) {
  const [c, g] = mkc(16, 16), fish = (T, x, y, rx, ry) => ccL(g, (q) => { for (let k = 0; k < 4; k++) R(q, T[1], x + rx + k - 1, y - k, 1, k * 2 + 1); ddBall(q, x, y, rx, ry, T); R(q, T[1], x - 1, y - ry - 1, 3, 1); });
  if (i === 0) { for (const [x, y, k] of [[8, 11, '#a8c0b8'], [6, 5, '#c0d0c8']]) { fish(ramp(k), x, y, 4.6, 2.6); R(g, OUT, x - 3, y - 1, 1, 1); } }
  else if (i === 1) { fish(ramp('#3a5a80'), 7, 8, 6, 3.6); for (let x = 5; x < 11; x += 2) { R(g, '#7ab8d8', x, 8, 1, 1); R(g, '#7ab8d8', x + 1, 10, 1, 1); } R(g, '#fffbe0', 2, 6, 2, 2); R(g, OUT, 2, 7, 1, 1); }
  else if (i === 2) { ccL(g, (q) => ddBall(q, 8, 9, 6.6, 5, ramp('#6a6a86'))); for (let x = 3; x < 13; x += 3) R(g, '#48486a', x, 7 + Math.abs(x - 8) / 3 | 0, 1, 5); R(g, OUT, 6, 13, 4, 1); }
  else { ccL(g, (q) => { eeEll(q, 8, 4, 6, 3, '#6a6a86'); eeEll(q, 8, 5, 5, 2, '#f0e4ec'); eeEll(q, 8, 11, 6, 3, '#6a6a86'); eeEll(q, 8, 10, 5, 2, '#f0e4ec'); }); ccL(g, (q) => ddBall(q, 8, 9, 3, 3, ['#14101e', '#241c34', '#342a4a', '#6a5a90', '#e8e0ff'])); }
  return c;
}

/* ---------- 小零件：體力條、籌碼賽底下的座位、牌靴 ---------- */
function eePower(g, x, y, e, h) { eeBar(g, x, y, 210, h || 18); const w = 206 * e, b = (h || 18) - 4; R(g, e > .25 ? '#58c850' : '#ee5a48', x + 2, y + 2, w, b); R(g, e > .25 ? '#b4f08a' : '#ffa890', x + 2, y + 2, w, 3); }
const eeSeats = (g, W, H, top) => eePut(g, eeCv('seats' + W + '_' + (H - top), W >> 1, (H - top) >> 1, (q, w, h) => { R(q, OUT, 0, 0, w, h); eeWood(q, 0, 2, w, h - 2, ramp('#5a3e3a'), 14, 3); R(q, CCT.gd[2], 0, 1, w, 1); R(q, 'rgba(24,14,26,.4)', 0, 2, w, h); }), 0, top, 2);
const eeShoe = () => eeCv('shoe', 36, 26, (q) => { ccL(q, (p) => { ddBox(p, 2, 3, 31, 20, ramp('#8a5638'), 2); R(p, CCT.gd[3], 3, 4, 28, 1); R(p, CCT.gd[3], 3, 21, 28, 1); }); R(q, OUT, 6, 6, 18, 14); q.drawImage(DKART.back(), 0, 0, 24, 18, 7, 7, 16, 12); });

/* ====================== 製作與節慶的小畫布（120×40） ====================== */
// 判定用的圈：外、裡各墊一圈深色，壓在什麼上面都看得清
function eeRingT(x, cx, cy, r, col) { mgRing(x, cx, cy, r + 1, 0, 1, OUT); if (r > 2) mgRing(x, cx, cy, r - 1, 0, 1, OUT); mgRing(x, cx, cy, r, 0, 1, col); }
// 現在要按的那一格：深底加亮框
function eeMgSpot(x, px, py, col, n, bg) { n = n || 20; R(x, col, px + 1, py, n - 2, n); R(x, col, px, py + 1, n, n - 2); R(x, bg || '#33202e', px + 1, py + 1, n - 2, n - 2); }
const eeMgFl = (n, f) => eeCv('mgfl' + n + f, n * 3 + 3, 9, (q) => cdFlames(q, Array.from({ length: n }, (_, i) => [2 + i * 3, 9, 6 + (i % 2) * 2, 5, i * 1.7]), f / 8, ['#c8342a', '#f07a2e', '#ffb03a', '#ffe070', '#fff8d0']));
// 暗的室內底：磚牆加地
function eeMgRoom(q, wall, floor) { ccBrick(q, 0, 0, MGW, 33, ramp(wall), 6, 13, 7); R(q, 'rgba(20,12,28,.45)', 0, 0, MGW, 33); eeWood(q, 0, 33, MGW, 7, ramp(floor), 4, 2); R(q, OUT, 0, 32, MGW, 1); }
function eeMgFire(q) {
  eeMgRoom(q, '#3e3448', '#5a4038'); const T = ramp('#b8604a'), P2 = ramp('#6a7c90');
  ccL(q, (p) => { ddBox(p, 3, 15, 26, 22, T, 4); for (let j = 0; j < 5; j++) { R(p, T[0], 4, 18 + j * 4, 24, 1); for (let i = 0; i < 4; i++) R(p, T[0], 8 + i * 6 + (j % 2) * 3, 15 + j * 4, 1, 3); } R(p, T[3], 5, 16, 18, 1); });
  eeEll(q, 16, 27, 8, 4, OUT); R(q, OUT, 8, 27, 16, 9); R(q, '#4a1c1e', 9, 28, 14, 7);
  ccL(q, (p) => { ddPot(p, 16, 6, [16, 18, 20, 20, 20, 20, 18, 16, 14], P2); R(p, P2[4], 7, 6, 18, 1); R(p, P2[3], 7, 7, 18, 1); for (const a of [4, 25]) R(p, P2[1], a, 9, 3, 3); }); R(q, '#e8f0f8', 9, 9, 2, 3);
}
function eeMgFlip(q) {
  eeMgRoom(q, '#40343e', '#5a4038'); const T = ramp('#8a5a4a');
  for (const [x, c, h] of [[10, '#7a8a5a', 12], [23, '#a8603a', 14], [97, '#5a6a8a', 13], [109, '#a88a4a', 11]]) ccL(q, (p) => { ddPot(p, x, 33 - h, Array.from({ length: h }, (_, j) => j < 2 ? 6 : j < 4 ? 8 : 10), ramp(c)); R(p, '#c8402e', x - 3, 32 - h, 6, 2); }); R(q, 'rgba(24,14,30,.35)', 0, 0, 38, 34); R(q, 'rgba(24,14,30,.35)', 84, 0, 36, 34);
  ccL(q, (p) => ddBox(p, 48, 35, 24, 5, T, 2)); R(q, '#4a1c1e', 51, 36, 18, 4);
}
const eeMgWok = () => eeCv('wok', 40, 16, (q) => ccL(q, (p) => { const T = ramp('#6a7488'); ddPot(p, 16, 3, [28, 28, 27, 26, 24, 20, 14], T); R(p, T[4], 2, 2, 28, 1); R(p, T[3], 2, 3, 28, 1); ccLog(p, 30, 3, 8, 3, CCT.wd); }));
function eeMgAnvil(q) {
  eeMgRoom(q, '#3a3240', '#54403c'); const T = ramp('#7c8698');
  ccL(q, (p) => { ccCyl(p, 64, 35, 21, 5, CCT.wd); });
  ccL(q, (p) => { R(p, T[1], 66, 33, 17, 3); R(p, T[2], 67, 32, 15, 2); R(p, T[1], 68, 30, 12, 3); ddBox(p, 56, 27, 36, 5, T, 1); for (let i = 0; i < 8; i++) R(p, T[i < 4 ? 2 : 1], 49 + i, 28, 1, 1 + (i >> 1)); R(p, T[4], 50, 27, 41, 1); R(p, T[3], 57, 28, 30, 1); });
  ccL(q, (p) => { R(p, '#e8682a', 62, 25, 24, 2); R(p, '#ffc040', 64, 25, 20, 1); R(p, '#fff4b0', 69, 25, 9, 1); R(p, CCT.wd[2], 87, 25, 6, 2); }, '#7a2420');
  ccL(q, (p) => { ccBox(p, 101, 24, 15, 11, CCT.wd); }); R(q, '#3a5a78', 102, 24, 13, 2); R(q, '#7ab0cc', 104, 24, 5, 1);
}
const eeMgHam = (s) => eeCv('ham' + s, 13, 20, (q) => ccL(q, (p) => { const T = ramp(s === undefined ? '#6a7486' : ['#e8483a', '#e8b030', '#4ec24a'][s]); R(p, CCT.wd[2], 5, 7, 2, 11); R(p, CCT.wd[4], 5, 7, 1, 11); ddBox(p, 1, 2, 11, 6, T, 1); R(p, T[4], 2, 2, 7, 1); }));
function eeMgHide(q) {
  eeWood(q, 0, 0, MGW, MGH, ramp('#4a3638'), 10, 5); R(q, 'rgba(20,12,28,.3)', 0, 0, MGW, MGH); const T = ramp('#cc9258');
  ccL(q, (p) => { for (let y = 0; y < 36; y++) { const a = y < 5 || y > 30 ? 2 : 6 + Math.round(1.5 * Math.sin(y / 3)); R(p, T[2], a, 2 + y, MGW - a * 2, 1); R(p, T[3], a, 2 + y, 2, 1); R(p, T[1], MGW - a - 2, 2 + y, 2, 1); } R(p, T[4], 6, 2, 80, 1); R(p, T[1], 4, 37, 112, 1); for (let i = 0; i < 26; i++) R(p, T[i % 2 ? 1 : 3], 9 + (h2(i, 1, 117) * 98 | 0), i % 3 ? 8 : 31, 3, 1); });
  for (let i = 12; i < 108; i += 5) for (const y of [6, 33]) { R(q, T[0], i, y, 3, 1); R(q, '#fff0d0', i, y - 1, 3, 1); }
}
function eeMgFu(q) {
  eeWood(q, 0, 0, MGW, MGH, ramp('#4e3a44'), 10, 6); R(q, 'rgba(20,12,28,.3)', 0, 0, MGW, MGH); const Y = ramp('#ecc85a'), K = ramp('#54505e');
  R(q, 'rgba(16,10,20,.4)', 17, 4, 91, 36); ccL(q, (p) => { R(p, Y[2], 15, 2, 90, 36); R(p, Y[4], 15, 2, 90, 1); R(p, Y[1], 15, 37, 90, 1); });
  R(q, '#c0382c', 17, 4, 86, 1); R(q, '#c0382c', 17, 35, 86, 1); R(q, '#c0382c', 17, 4, 1, 32); R(q, '#c0382c', 102, 4, 1, 32);
  ccL(q, (p) => ddBox(p, 1, 24, 11, 12, K, 2)); R(q, '#c0241e', 3, 27, 7, 6); R(q, '#ff7a60', 4, 27, 3, 1);
  ccL(q, (p) => { ccCyl(p, 111, 13, 3, 24, CCT.wd); R(p, '#fff4dc', 111, 7, 3, 6); R(p, '#c0241e', 111, 4, 3, 4); R(p, '#c0241e', 112, 2, 1, 2); });
}
/* ---------- 節慶 ---------- */
function eeMgLift(q) { eeSky(q, MGW, 26, ['#2c3654', '#384566']); ccBrick(q, 0, 14, MGW, 20, ramp('#4e566c'), 5, 11, 4); R(q, 'rgba(24,20,44,.35)', 0, 0, MGW, 34); for (let x = 0; x < MGW; x += 12) { R(q, OUT, x, 10, 8, 5); R(q, '#3e4660', x + 1, 11, 6, 4); R(q, '#e8f0f8', x + 1, 10, 6, 1); } R(q, '#dfe9f4', 0, 34, MGW, 6); for (let i = 0; i < 14; i++) R(q, '#b8cadf', h2(i, 1, 119) * MGW | 0, 35 + (h2(i, 2, 119) * 5 | 0), 5, 1); q.drawImage(charSprite(EE_ARMY[0], 0), 100, 20); q.drawImage(charSprite(EE_ARMY[1], 0), 42, 20); }
// 舉石鎖的人（正面，32×39）：0 蹲著抓、1 提到胸口、2 舉過頭
const eeMgLifter = (n) => eeCv('lifter' + n, 32, 39, (q) => {
  const S0 = ramp('#8c94a6'), d = n ? 0 : 5, ly = [27, 21, 5][n], K0 = caSkin('#e0b088'), K = [K0[0], K0[0], K0[1], K0[2], K0[2]];
  ccL(q, (p) => { for (const x of [10, 17]) { R(p, '#54506a', x, 29, 5, 6); R(p, '#2a2430', x - (x < 16 ? 1 : 0), 34, 6, 3); } ddBox(p, 9, 18 + d, 14, 12 - (d >> 1), K, 2); R(p, '#a8382e', 9, 27 + (d >> 1), 14, 3); R(p, '#ffd84a', 14, 27 + (d >> 1), 4, 2); });
  if (n === 2) ccL(q, (p) => { for (const x of [6, 23]) R(p, K[2], x, 9, 3, 13); });
  ccL(q, (p) => { ddBox(p, 9, 9 + d, 14, 10, K, 3); R(p, '#2a2420', 9, 8 + d, 14, 4); R(p, '#2a2420', 14, 6 + d, 4, 2); R(p, '#e8402e', 9, 11 + d, 14, 1); }); for (const x of [12, 18]) R(q, OUT, x, 14 + d, 2, 2); R(q, '#e88a7a', 11, 16 + d, 2, 1); R(q, '#e88a7a', 19, 16 + d, 2, 1);
  ccL(q, (p) => { ddBox(p, 7, ly, 18, 8, S0, 1); R(p, S0[4], 8, ly, 15, 1); if (n !== 2) { R(p, S0[1], 11, ly - 3, 10, 2); R(p, S0[1], 11, ly - 3, 2, 4); R(p, S0[1], 19, ly - 3, 2, 4); } }); R(q, S0[0], 14, ly + 3, 4, 3);
  if (n < 2) ccL(q, (p) => { for (const x of [6, 23]) { R(p, K[2], x, 19 + d, 3, ly - 17 - d + 3); R(p, K[3], x, ly + 1, 3, 3); } }); else ccL(q, (p) => { for (const x of [6, 23]) R(p, K[3], x, ly + 6, 3, 3); });
});
function eeMgTea(q) { eeWood(q, 0, 0, MGW, MGH, ramp('#54403c'), 13, 4); R(q, 'rgba(20,12,28,.35)', 0, 0, MGW, MGH); }
// 鬥茶三道：炭爐煮水、茶餅碾末、茶筅擊拂
const eeMgTeaI = (i, on) => eeCv('teai' + i + on, 12, 12, (q) => {
  if (i === 0) ccL(q, (p) => { ddPot(p, 6, 3, [4, 7, 8, 8, 7], ramp('#a8604a')); R(p, '#e8a070', 4, 1, 4, 1); R(p, '#a8604a', 10, 4, 1, 2); ddBox(p, 2, 8, 8, 3, ramp('#6a5a5a'), 0); R(p, '#ff9a3a', 4, 9, 4, 1); });
  else if (i === 1) ccL(q, (p) => { ddBall(p, 6, 6, 4.5, 4.5, ramp('#5a8a4a')); R(p, '#2a4a2a', 5, 5, 2, 2); });
  else ccL(q, (p) => { ddPot(p, 6, 6, [10, 10, 8, 6, 4], ramp('#4a5a7a')); R(p, '#a8e070', 2, 6, 8, 1); R(p, '#e8c880', 6, 1, 2, 5); });
  if (!on) R(q, 'rgba(30,20,36,.5)', 0, 0, 12, 12); if (!on) { q.globalCompositeOperation = 'destination-in'; q.fillRect(0, 0, 12, 12); }
});
function eeMgSea(q) { eeSky(q, MGW, 36, ['#4a90cc', '#5ca2d8', '#74b4e2', '#92c8ec']); eeHills(q, MGW, 36, 8, '#6aa8bc', 1, '#8ac4cc'); R(q, '#2a6a94', 0, 35, MGW, 5); R(q, '#7cc8dc', 0, 35, MGW, 1); for (let i = 0; i < 16; i++) R(q, i % 2 ? '#4a94b8' : '#1e5078', h2(i, 1, 120) * MGW | 0, 37 + (i % 3), 6, 1); }
const eeMgCloud = () => eeCv('mgcloud', 14, 6, (q) => { eeEll(q, 4, 3, 3, 2, '#d8eaf6'); eeEll(q, 9, 3, 4, 2.6, '#d8eaf6'); eeEll(q, 4, 2, 2, 1.4, '#ffffff'); eeEll(q, 9, 2, 3, 2, '#ffffff'); q.clearRect(0, 5, 14, 1); });
// 門柱：空的那段照規則（上到 y−5、下從 y+6 起），竹節色由過沒過決定
function eeMgGate(x, gx, y, col) { const T = ramp(col); for (const [a, b] of [[0, y - 5], [y + 6, MGH]]) { if (b <= a) continue; R(x, OUT, gx - 1, a, 4, b - a); R(x, T[3], gx, a, 1, b - a); R(x, T[1], gx + 1, a, 1, b - a); } for (const v of [y - 7, y + 6]) { R(x, OUT, gx - 3, v, 8, 2); R(x, '#fff4d0', gx - 2, v + (v < y ? 1 : 0), 6, 1); } }
const eeMgCar = (f) => eeCv('mgcar' + f, 16, 10, (q) => ccL(q, (p) => { R(p, '#e8402e', 1, 3, 2, 4); R(p, '#c07c44', 3, 5, 9, 3); R(p, '#f0b070', 3, 5, 8, 1); R(p, '#e8b890', 8, 3, 2, 2); R(p, '#e8402e', 8, 2, 2, 1); R(p, '#fff4dc', 3, f ? 1 : 6, 6, f ? 2 : 1); R(p, '#ffe070', 12, 6, 1, 1); R(p, '#f4f8fc', 13, f ? 4 : 6, 1, f ? 5 : 1); }));
// 靶場：0 草地靶道、1 遠靶（雪地沙地）、2 射日祭的雪坡
function eeMgRange(q, k) {
  if (k === 2) { eeSky(q, MGW, 28, ['#5a7aa8', '#6c8cb6', '#809ec2']); eeHills(q, MGW, 28, 12, '#8aa0c4', 2, '#e8f0fa'); R(q, '#ccd8e8', 0, 28, MGW, 12); R(q, '#f4f8fc', 0, 28, MGW, 1); for (let i = 0; i < 12; i++) R(q, '#a8bcd4', h2(i, 1, 121) * MGW | 0, 30 + (h2(i, 2, 121) * 9 | 0), 6, 1); }
  else { eeGrass(q, 0, 0, MGW, MGH, ramp('#5c8a48'), 9); R(q, '#6e9a54', 0, 12, MGW, 17); for (let i = 0; i < 20; i++) R(q, i % 2 ? '#7eaa60' : '#608c4a', h2(i, 3, 121) * MGW | 0, 13 + (h2(i, 4, 121) * 15 | 0), 4, 1); R(q, '#4a7040', 0, 11, MGW, 1); R(q, '#4a7040', 0, 29, MGW, 1); }
  if (k === 1) { R(q, '#c8d4e4', 84, 0, 36, MGH); R(q, '#b0a07c', 97, 5, 16, 30); R(q, '#c4b48c', 98, 6, 14, 28); R(q, OUT, 83, 0, 3, MGH); R(q, '#a87a4a', 84, 0, 1, MGH); }
  for (const y of [2, 38]) { R(q, OUT, 0, y - 1, MGW, 3); R(q, '#b88a54', 0, y, MGW, 1); }
  R(q, OUT, 9, 1, 3, 38); R(q, '#fffbe8', 10, 2, 1, 36);
}
// 射手（朝右，弓在 x 8）：手的高度就是瞄準的高度
function eeMgArcher(x, ay, nock) {
  x.drawImage(eeCv('archer', 11, 16, (q) => { ccL(q, (p) => { R(p, '#4a4458', 2, 11, 2, 3); R(p, '#4a4458', 5, 11, 2, 3); R(p, '#f0ead8', 1, 7, 6, 5); R(p, '#c83a30', 1, 10, 6, 1); R(p, '#e8b890', 7, 7, 2, 1); R(p, '#e8b890', 2, 2, 5, 5); R(p, '#2a2420', 1, 1, 6, 2); R(p, '#2a2420', 1, 3, 2, 2); R(p, '#c83a30', 2, 3, 5, 1); }); R(q, OUT, 6, 4, 1, 1); }), -1, ay - 7);
  for (const [px, py, h] of [[7, -6, 2], [8, -5, 3], [9, -2, 5], [8, 3, 3], [7, 5, 2]]) R(x, OUT, px - 1, ay + py - 1, 3, h + 2); for (const [px, py, h] of [[7, -6, 2], [8, -5, 3], [9, -2, 5], [8, 3, 3], [7, 5, 2]]) R(x, '#ffd070', px, ay + py, 1, h);
  if (nock) { R(x, '#fffbe8', 6, ay, 7, 1); }
}
function eeMgRiver(q) { eeSky(q, MGW, 20, ['#1c3452', '#24446a']); eeHills(q, MGW, 20, 7, '#2c5a5a', 3, '#3c7468'); R(q, '#245c84', 0, 20, MGW, 20); for (let i = 0; i < 30; i++) R(q, i % 2 ? '#2e6e98' : '#1c4a70', h2(i, 1, 122) * MGW | 0, 21 + (h2(i, 2, 122) * 18 | 0), 7, 1); eeBunt(q, 66, MGW, 13, EE_FLAG); R(q, OUT, 24, 1, MGW - 24, 15); R(q, '#152a44', 24, 2, MGW - 24, 13); }
// 龍舟：五個划手、一面鼓；up 1 槳提起來
const eeMgBoat = (up) => eeCv('dboat' + up, 80, 26, (q) => {
  const B = ramp('#d8402e'), G0 = ramp('#e8b83a');
  for (let i = 0; i < 5; i++) { const x = 9 + i * 10, L = { head: 'band', hair: '#2a2420', skin: i % 3, body: 'vest', cloth: ['#e8b83a', '#4a9ac0', '#e8b83a', '#4a9ac0', '#e8b83a'][i] }; q.drawImage(charSprite(L, 2), 0, 0, 16, 13, x - 3 + (up ? 1 : 0), 1, 16, 13); }
  ccL(q, (p) => { for (let i = 0; i < 58; i++) R(p, B[2], 5 + i, 12, 1, 6 - (i < 4 ? 4 - i : i > 54 ? i - 54 : 0)); R(p, G0[3], 4, 12, 60, 1); R(p, B[1], 8, 16, 50, 1); for (let i = 8; i < 60; i += 4) R(p, G0[2], i, 14, 2, 1); for (let i = 0; i < 6; i++) R(p, i % 2 ? '#4ab088' : '#2f8a70', 4 - (i >> 1), 11 - i, 3, 1); });
  ccL(q, (p) => { const D = ramp('#3aa07a'); R(p, D[2], 62, 9, 5, 6); ddBox(p, 64, 5, 10, 7, D, 2); R(p, D[1], 66, 10, 8, 2); R(p, '#ffd84a', 65, 2, 2, 3); R(p, '#ffd84a', 69, 2, 1, 3); R(p, '#ff6a50', 73, 11, 3, 1); R(p, '#fff4dc', 71, 9, 2, 1); R(p, '#e8402e', 61, 6, 2, 6); }); R(q, '#fffbe0', 69, 6, 3, 2); R(q, OUT, 71, 6, 1, 2);
  for (let i = 0; i < 5; i++) { const x = 13 + i * 10; if (up) ccL(q, (p) => { for (let j = 0; j < 6; j++) R(p, '#d8a860', x + j, 13 + (j >> 1), 1, 1); R(p, '#f0c880', x + 5, 14, 4, 2); }); else ccL(q, (p) => { for (let j = 0; j < 8; j++) R(p, '#d8a860', x - (j >> 2), 13 + j, 1, 1); R(p, '#f0c880', x - 3, 20, 3, 4); }); }
});
// 鼓點：中心在 px
const eeMgDrum = () => eeCv('mgdrum', 9, 11, (q) => ccL(q, (p) => { ddBox(p, 1, 1, 7, 9, ramp('#e8402e'), 2); R(p, '#fff0c8', 2, 1, 5, 2); R(p, '#ffd84a', 1, 4, 7, 1); R(p, '#ffd84a', 1, 8, 7, 1); }));
function eeMgMeadow(q) { eeSky(q, MGW, 26, ['#2a3a5a', '#34486c']); eeHills(q, MGW, 26, 12, '#2c4a56', 2, '#3c6068'); eeGrass(q, 0, 25, MGW, 15, ramp('#4a7048'), 5); R(q, '#6a9458', 0, 25, MGW, 1); for (const x of [6, 26, 94, 112]) { R(q, OUT, x - 1, 19, 4, 10); R(q, CCT.wd[3], x, 20, 1, 8); R(q, CCT.wd[1], x + 1, 20, 1, 8); } for (const [a, b] of [[0, 29], [91, 29]]) { R(q, OUT, a, 21, b, 3); R(q, CCT.wd[2], a, 22, b, 1); } }

// 齒輪：n 齒，圓心在 cx, cy；a 轉的角度
function eeCog(g, cx, cy, r, n, a, T) { ccL(g, (q) => { for (let y = -r; y < r; y++) for (let x = -r; x < r; x++) { const d = Math.hypot(x + .5, y + .5), t = Math.cos((Math.atan2(y + .5, x + .5) - a) * n); if (d < r * .28 || d > (t > -.1 ? r : r * .78)) continue; const v = (x + y) / r; R(q, T[v < -.75 ? 4 : v < -.2 ? 3 : v < .6 ? 2 : 1], cx + x, cy + y, 1, 1); } }); }
// 放鴉日挑鴉的圖（48×48）：羽 0 有光／1 暗／2 亂、眼 0 亮／1 濁、站 0 穩／1 縮／2 單腳，三樣線索都要一眼看得出
const eeKlxCrow = (f, e, s) => eeCv(`klx${f}${e}${s}`, 48, 48, (g) => {
  const T = f === 0 ? ['#16142a', '#24223e', '#343458', '#5a64a0', '#94a8e8'] : f === 1 ? ['#18161c', '#24222a', '#302e36', '#3a3840', '#46444c'] : ['#16141c', '#24222c', '#34323e', '#4a4856', '#5e5c6a'], d = s === 1 ? 5 : 0;
  R(g, '#d8c8a8', 0, 0, 48, 48); R(g, '#e8dcc0', 1, 1, 46, 30); ccL(g, (q) => ccLog(q, 3, 40, 42, 4, CCT.wd));
  ccL(g, (q) => { R(q, '#6a5a5a', 20, 35, 2, 6); R(q, '#6a5a5a', 18, 40, 5, 1); if (s !== 2) { R(q, '#6a5a5a', 28, 35, 2, 6); R(q, '#6a5a5a', 26, 40, 5, 1); } else { R(q, '#6a5a5a', 29, 33, 7, 2); R(q, '#6a5a5a', 34, 35, 2, 2); } });
  ccL(g, (q) => { for (let i = 0; i < 9; i++) R(q, T[i < 4 ? 2 : 1], 2 + i, 26 + d + (i >> 2), 9, 3); ddBall(q, 23, 27 + d / 2, 12, 9 - d / 3, T); ddBall(q, 33, 18 + d, 7, 7, T); R(q, '#e8b040', 39, 17 + d, 6, 2); R(q, '#b07820', 39, 19 + d, 5, 1); });
  ccL(g, (q) => { for (let i = 0; i < 6; i++) R(q, T[i < 2 ? 3 : 2], 12 + i, 23 + d + i, 14 - i, 1); });
  if (f === 0) { R(g, '#c8d8ff', 16, 24 + d, 7, 1); R(g, '#94a8e8', 29, 13 + d, 5, 1); }
  if (f === 2) for (const [x, y, w] of [[13, 17, 2], [18, 15, 2], [23, 14, 2], [7, 21, 2], [28, 9, 2], [20, 35, 2], [14, 33, 2]]) { R(g, OUT, x - 2, y + d - 1, w + 1, 2); R(g, OUT, x - 1, y + d + 1, w + 2, 3); R(g, T[4], x - 1, y + d, w, 1); R(g, T[3], x, y + d + 1, w, 3); }
  R(g, OUT, 34, 14 + d, 5, 5); R(g, e === 0 ? '#ffe070' : '#a8a298', 35, 15 + d, 3, 3); if (e === 0) { R(g, OUT, 36, 16 + d, 1, 2); R(g, '#ffffff', 35, 15 + d, 1, 1); } else R(g, '#c8c2b8', 35, 15 + d, 3, 1);
});
