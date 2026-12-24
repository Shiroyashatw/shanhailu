'use strict';
/* V2-8A 市集的畫：六個鎮各一套攤子（棚、柱、台面跟著鎮走）× 十六種貨、六個鎮的空攤架、八樣市集小吃與小玩意的圖示。
 * 攤子 32×46、站兩格寬：台面在 y 30–42，攤主站在攤子上面那一格（頭在 y 14–23，左半邊的貨壓低讓他露臉），棚在 y 0–11。
 * 物件代號 O.XAM_S0…5（一個鎮一種，變體＝XAM_TYPES 的順序）、O.XAM_RACK（變體＝第幾個鎮）；右半格放 O.WIDE。
 * 畫法接在 art_land2.js、art_prop2.js 後面（ccL、ccAwn、ddPot、ddBall…），光從左上。放在 icons_cute1.js 後面（用它的 eaPen）。 */
Object.assign(O, { XAM_S0: 8410, XAM_S1: 8411, XAM_S2: 8412, XAM_S3: 8413, XAM_S4: 8414, XAM_S5: 8415, XAM_RACK: 8416 });
const XAM_TOWNS = ['huiyao', 'duyin', 'zhenxi', 'zhenbei', 'zhendong', 'zhennan'];
const XAM_TYPES = ['bing', 'mian', 'tang', 'kao', 'guo', 'yu', 'rou', 'cai', 'bu', 'tao', 'zhu', 'tie', 'yao', 'shu', 'pi', 'yan'];
const XAM_W = 32, XAM_H = 46;
const XAM_BM = ramp('#a8b85a'), XAM_FUR = ramp('#e6dcc8'), XAM_LEAF = ramp('#4f9a48'), XAM_MAT = ramp('#c8b070');
// 每個鎮的棚布配色：同一個鎮的攤子在這幾組裡輪，遠看是一家、近看不一樣
const XAM_AWN = [
  [['#c05a3c', '#f0e0c0'], ['#d89040', '#f0e0c0'], ['#a8483a', '#e8b868']],
  [['#5a7a9a'], ['#7a86a0'], ['#4a7a7a']],
  [['#efe0ba', '#c8503a'], ['#efe0ba', '#d89a38'], ['#efe0ba', '#3f8a90']],
  [['#3f5a94', '#e8b850'], ['#8a3a4a', '#e8d8b8'], ['#4a6a6a', '#e8b850']],
  [['#f1efe6', '#3f6aa8'], ['#f1efe6', '#4a8a7a'], ['#f1efe6', '#6a5a9a']],
  [['#4f9a48', '#d8483a'], ['#6aa048', '#e8a838'], ['#3f8a5a', '#d8483a']]
];

/* ---------- 柱、棚、台：六個鎮六套 ---------- */
// 竹竿：兩像素寬，隔幾格一個節
function xamBam(q, x, y, h) { ddLeg(q, x, y, h, XAM_BM); for (let j = y + 4; j < y + h; j += 7) { R(q, XAM_BM[4], x, j, 2, 1); R(q, XAM_BM[0], x, j + 1, 2, 1); } }
function xamPost(q, t, y = 6) {
  for (const x of [1, 29]) {
    if (t >= 4) { xamBam(q, x, y, XAM_H - 3 - y); continue; }
    ddLeg(q, x, y, XAM_H - 3 - y, [CCT.wd, CCT.dk, DDT.wh, CCT.dk][t]);
    if (t === 1) for (const j of [13, 23]) ddHoop(q, x, j, 2);
    if (t === 0) { ccBrick(q, x - 1, 38, 4, 5, CCT.br, 3, 4, x); R(q, CCT.br[4], x - 1, 38, 3, 1); }
  }
}
// 台面以下的正面
function xamCounter(q, t) {
  const top = (T) => { R(q, T[4], 0, 27, 32, 1); R(q, T[3], 0, 28, 32, 1); R(q, T[0], 1, 29, 30, 1); };
  if (t === 0) { ccBrick(q, 2, 30, 28, 13, CCT.br, 4, 7, 3); top(DDT.wb); }
  if (t === 1) {
    for (const x of [1, 16]) { ccPlank(q, x, 30, 15, 13, DDT.wh, 5, x); R(q, DDT.wb[1], x, 30, 15, 1); R(q, DDT.wb[1], x, 42, 15, 1); for (const [a, b] of [[x, 30], [x + 12, 30], [x, 40], [x + 12, 40]]) { R(q, CCT.ir[3], a, b, 3, 3); R(q, CCT.ir[4], a, b, 1, 1); } }
    top(CCT.dk); R(q, DDT.wh[4], 0, 27, 32, 1);
  }
  if (t === 2) {
    ddBox(q, 1, 32, 30, 9, CCT.rd, 0);
    for (let i = 0; i < 4; i++) for (let j = -2; j <= 2; j++) R(q, Math.abs(j) < 2 ? '#3f8a90' : DDT.yl[3], 2 + i * 7 + Math.abs(j), 36 + j, 7 - Math.abs(j) * 2, 1);
    R(q, DDT.yl[3], 1, 32, 30, 1); R(q, DDT.yl[2], 1, 40, 30, 1); for (let x = 1; x < 31; x += 2) R(q, DDT.yl[3], x, 41, 1, 2);
    R(q, DDT.wh[4], 0, 30, 32, 1); R(q, DDT.wh[2], 0, 31, 32, 1);
  }
  if (t === 3) {
    const T = DDT.nb; ddBox(q, 1, 29, 30, 14, T, 0);
    for (let x = 1; x < 31; x += 6) { R(q, T[1], x + 5, 32, 1, 10); R(q, T[3], x, 32, 1, 10); }
    for (let x = 4; x < 31; x += 6) R(q, DDT.yl[3], x, 36, 1, 1);
    R(q, XAM_FUR[4], 0, 27, 32, 2); R(q, XAM_FUR[3], 0, 29, 32, 2); for (let x = 0; x < 32; x += 3) { R(q, XAM_FUR[2], x, 30, 1, 2); R(q, XAM_FUR[1], x + 1, 31, 1, 1); }
  }
  if (t === 4) {
    R(q, '#4a4a3a', 2, 30, 28, 12);
    for (let x = 2; x < 30; x += 3) { R(q, XAM_BM[3], x, 30, 1, 13); R(q, XAM_BM[1], x + 1, 30, 1, 13); }
    for (const y of [31, 39]) { R(q, XAM_BM[4], 1, y, 30, 1); R(q, XAM_BM[1], 1, y + 1, 30, 1); }
    R(q, XAM_BM[4], 0, 27, 32, 1); R(q, XAM_BM[2], 0, 28, 32, 1); R(q, XAM_BM[0], 1, 29, 30, 1);
  }
  if (t === 5) { ddWeave(q, 1, 30, 30, 13, XAM_MAT, 0); R(q, '#c8503a', 1, 37, 30, 1); R(q, '#e8b850', 1, 38, 30, 1); R(q, XAM_BM[4], 0, 27, 32, 1); R(q, XAM_BM[2], 0, 28, 32, 1); R(q, XAM_BM[0], 1, 29, 30, 1); }
}
// 台面要低，攤主的臉才露得出來：上面那套（毯子除外）抽掉中間三列，整個往下坐
function xamFront(q, t) {
  if (t === 2) return xamCounter(q, t);
  const [c, k] = mkc(XAM_W, XAM_H); xamCounter(k, t);
  q.drawImage(c, 0, 27, 32, 6, 0, 30, 32, 6); q.drawImage(c, 0, 36, 32, 10, 0, 36, 32, 10);
}
// 棚：窯鎮條紋布篷、關前單片帆布、西市尖頂氈棚、暖市棉被簾、東市竹蓆加印花布、南市大葉加燈籠
function xamAwn(g, t, c) {
  const [a, b] = XAM_AWN[t][c % 3], A = ramp(a), B = ramp(b || a);
  if (t === 0) return ccL(g, (q) => { ccAwn(q, 0, 2, 32, a, b, 4); R(q, A[3], 0, 1, 32, 2); R(q, A[4], 1, 1, 30, 1); });
  if (t === 1) return ccL(g, (q) => {
    for (let x = 0; x < 32; x++) { const s = Math.round(Math.sin(x / 31 * Math.PI) * 2), y = 1 + (x >> 4); R(q, A[2], x, y, 1, 8 + s); R(q, A[4], x, y, 1, 1); R(q, A[3], x, y + 1, 1, 2 + (s >> 1)); R(q, A[1], x, y + 6 + s, 1, 2); }
    R(q, CCT.cl[2], 7, 4, 5, 4); R(q, CCT.cl[4], 7, 4, 5, 1); R(q, A[1], 6, 5, 1, 1); R(q, A[1], 12, 6, 1, 1); R(q, A[1], 9, 8, 1, 1);
    for (const x of [0, 30]) { R(q, CCT.cl[3], x, 8, 1, 5); R(q, CCT.cl[1], x + 1, 9, 1, 4); }
  });
  if (t === 2) return ccL(g, (q) => {
    for (let x = 0; x < 32; x++) { const h = Math.min(x, 31 - x), y = 5 - Math.round(h * h / 48), u = x / 32; R(q, A[u < .35 ? 3 : u < .7 ? 2 : 1], x, y, 1, 9 - y); R(q, A[4], x, y, 1, 1); if (x % 8 === 7) R(q, A[1], x, y + 2, 1, 7 - y); }
    R(q, B[2], 0, 6, 32, 1); R(q, B[3], 0, 5, 32, 1);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) R(q, (i & 1 ? A : B)[j === 0 ? 3 : 2], i * 8 + j, 8 + j, 8 - j * 2, 1);
    R(q, DDT.yl[3], 15, 0, 2, 2);
  });
  if (t === 3) return ccL(g, (q) => {
    ddBox(q, 0, 1, 32, 10, A, 1);
    for (let x = 0; x < 32; x += 6) { R(q, A[1], x + 5, 3, 1, 8); R(q, A[3], x, 3, 1, 7); } for (let x = 3; x < 32; x += 6) { R(q, B[3], x, 5, 1, 1); R(q, B[3], x - 1, 8, 1, 1); }
    ddBox(q, 28, 10, 4, 13, A, 0); R(q, B[3], 30, 13, 1, 1); R(q, B[3], 30, 17, 1, 1);
    R(q, XAM_FUR[4], 28, 21, 4, 1); R(q, XAM_FUR[2], 28, 22, 4, 1); R(q, XAM_FUR[4], 0, 10, 27, 1); R(q, XAM_FUR[2], 0, 11, 27, 1);
    for (let x = 0; x < 32; x++) { const n = 1 + (h2(x >> 1, c, 88) * 2 | 0); R(q, '#eef3f6', x, 0, 1, n); if (n > 1) R(q, '#c4d0da', x, n, 1, 1); }
  });
  if (t === 4) return ccL(g, (q) => {
    ddWeave(q, 0, 0, 32, 6, XAM_MAT, 1); R(q, XAM_BM[4], 0, 5, 32, 1); R(q, XAM_BM[1], 0, 6, 32, 1);
    for (let i = 0; i < 4; i++) { const x = i * 8; R(q, B[2], x, 7, 8, 5); R(q, B[3], x, 7, 1, 5); R(q, B[3], x, 7, 8, 1); R(q, B[1], x + 7, 7, 1, 5); R(q, A[4], x + 3, 8, 2, 3); R(q, A[4], x + 2, 9, 4, 1); R(q, B[2], x + 3, 9, 2, 1); }
  });
  ccL(g, (q) => {
    R(q, A[1], 1, 1, 30, 6);
    for (let i = 0; i < 6; i++) { const x = -1 + i * 6, T = i & 1 ? A : XAM_LEAF; for (let j = 0; j < 10; j++) { const w = [3, 5, 6, 7, 7, 7, 6, 5, 3, 1][j]; R(q, T[j < 3 ? 3 : 2], x + (7 - w >> 1), j, w, 1); R(q, T[1], x + (7 + w >> 1) - 1, j, 1, 1); } R(q, T[4], x + 3, 0, 1, 8); R(q, T[3], x + 1, 4, 2, 1); }
  });
  ccL(g, (q) => { for (const [x, T] of [[2, B], [10, DDT.yl], [23, B]]) { ddBall(q, x + 1.5, 11, 2, 2, T); R(q, DDT.br[3], x + 1, 13, 1, 1); } });
}
// 每個攤子右上掛一盞小燈（夜裡亮的是 LIGHTS；南市自己有燈籠串）
function xamLamp(g, t, f) { if (t === 5) return; const x = t === 3 ? 22 : 25; ccL(g, (q) => { R(q, DDT.br[2], x, 11, 3, 1); R(q, f & 1 ? '#ffd878' : '#ffe8a0', x, 12, 3, 3); R(q, DDT.og[2], x + 2, 13, 1, 2); R(q, DDT.br[2], x, 15, 3, 1); }); }

/* ---------- 十六種貨：左半（x 2–14）壓低，右半（x 15–28）可以高；畫的時候整組往下移 3 ---------- */
const xamSteam = (g, x, y, f) => { const d = f & 1; R(g, 'rgba(250,250,255,.75)', x + d, y, 1, 2); R(g, 'rgba(250,250,255,.55)', x + 1 - d, y - 3, 1, 2); R(g, 'rgba(250,250,255,.75)', x + 4 - d, y - 1, 1, 2); R(g, 'rgba(250,250,255,.45)', x + 3 + d, y - 4, 1, 2); };
const xamTray = (q, x, w, T = DDT.wh) => { R(q, T[3], x, 25, w, 1); R(q, T[1], x, 26, w, 1); };
const xamFish = (q, x, y, T) => { ddBall(q, x + 3, y + 1.5, 3, 1.8, T); R(q, T[2], x + 6, y, 1, 3); R(q, T[1], x + 7, y - 1, 1, 1); R(q, T[1], x + 7, y + 3, 1, 1); R(q, OUT, x + 1, y + 1, 1, 1); };
const XAM_GOODS = {
  // 餅：平底鐺上一疊芝麻餅，右邊一座泥烤爐
  bing: (g, f, t) => {
    ccL(g, (q) => { xamTray(q, 3, 12); for (const [x, y] of [[4, 23], [9, 23], [6, 21]]) { ddBall(q, x + 2, y + 1, 2.6, 1.6, DDT.yl); R(q, DDT.wt[4], x + 1, y, 1, 1); R(q, DDT.py[2], x + 3, y + 1, 1, 1); } });
    ddOven(g, 17, 17, 10, 10, DDT.po, f * 2, 6, 5); if (t !== 3) xamSteam(g, 19, 14, f);
  },
  // 湯麵：大鐵鍋、一疊碗、一碗麵
  mian: (g, f) => {
    ccL(g, (q) => { ddBowl(q, 3, 23, DDT.wt, DDT.yl[3]); ddBowl(q, 9, 23, DDT.wt, DDT.yl[3]); });
    ccL(g, (q) => { ddPot(q, 21.5, 19, [12, 13, 13, 12, 11, 10, 8], CCT.ir); R(q, DDT.yl[4], 16, 18, 11, 2); R(q, DDT.yl[2], 18, 19, 3, 1); R(q, DDT.gn[3], 23, 18, 1, 1); R(q, DDT.wh[3], 25, 14, 1, 5); });
    xamSteam(g, 18, 15, f);
  },
  // 糖人：草把上插滿糖葫蘆、兩個糖人
  tang: (g, f) => {
    ccL(g, (q) => { ddBox(q, 3, 24, 12, 3, DDT.wh); });
    for (const [x, c] of [[4, DDT.og], [10, DDT.yl]]) ccL(g, (q) => { ddBall(q, x + 1.5, 20.5, 2, 2, c); R(q, c[3], x - 1, 22, 5, 1); R(q, DDT.wh[4], x + 1, 23, 1, 2); });
    ccL(g, (q) => { ddPot(q, 21, 18, [4, 5, 6, 6, 6, 6, 5, 4, 4], DDT.st); });
    for (const [x, y] of [[16, 15], [20, 13], [24, 15], [17, 20], [24, 20]]) ccL(g, (q) => { for (let j = 0; j < 3; j++) { R(q, CCT.rd[3], x, y + j * 2, 2, 2); R(q, '#ffd8c8', x, y + j * 2, 1, 1); } });
  },
  // 烤串：炭槽上一排肉串
  kao: (g, f) => {
    ccL(g, (q) => { xamTray(q, 3, 11); for (const x of [4, 7, 10]) { R(q, DDT.po[3], x, 22, 2, 3); R(q, DDT.po[1], x + 1, 23, 1, 2); R(q, DDT.wh[4], x, 21, 1, 1); } });
    ccL(g, (q) => { ddBox(q, 15, 22, 13, 5, CCT.ir); });
    for (let i = 0; i < 6; i++) R(g, (i + f) & 1 ? '#f8a03c' : '#d84a2a', 16 + i * 2, 22, 2, 1);
    ccL(g, (q) => { for (const x of [16, 19, 22, 25]) { R(q, DDT.po[3], x, 17, 2, 4); R(q, DDT.og[4], x, 17, 1, 1); R(q, DDT.po[1], x + 1, 19, 1, 1); R(q, DDT.wh[4], x, 15, 1, 2); } });
    xamSteam(g, 20, 13, f);
  },
  // 果子：斜擺的果筐，紅黃綠三色堆尖
  guo: (g, f, t) => {
    const F = [[CCT.rd, DDT.yl, DDT.og], [DDT.yl, CCT.rd, DDT.gn], [DDT.og, DDT.gn, CCT.rd], [DDT.nb, CCT.rd, DDT.sn], [DDT.pu, DDT.og, DDT.gn], [DDT.yl, DDT.pk, DDT.og]][t];
    ccL(g, (q) => { ddWeave(q, 2, 24, 13, 3, DDT.sk); for (const x of [4, 7.5, 11]) ddBall(q, x, 23, 1.9, 1.8, F[0]); });
    ccL(g, (q) => { ddWeave(q, 16, 23, 12, 4, DDT.sk); for (const x of [18, 22, 26]) ddBall(q, x, 21.5, 2.2, 2, F[1]); for (const x of [20, 24]) ddBall(q, x, 18.5, 2.2, 2, F[2]); ddBall(q, 22, 15.8, 2, 1.8, F[1]); R(q, DDT.lf[3], 22, 13, 2, 1); });
  },
  // 魚：木盆裡兩尾，右邊竿上吊三尾
  yu: (g, f, t) => {
    const T = t === 3 ? CCT.ic : t === 5 ? CCT.rd : DDT.bl;
    ccL(g, (q) => { ddBox(q, 2, 23, 13, 4, DDT.wh); R(q, t === 3 ? '#e8f4fa' : DDT.bl[4], 3, 23, 11, 1); });
    ccL(g, (q) => xamFish(q, 4, 21, T));
    ccL(g, (q) => { R(q, DDT.wh[3], 15, 15, 13, 1); R(q, DDT.wh[1], 15, 16, 13, 1); });
    for (const [x, c] of [[17, T], [21, DDT.wt], [25, T]]) ccL(g, (q) => { ddBall(q, x + .5, 20, 1.6, 3, c); R(q, c[2], x - 1, 24, 3, 1); R(q, OUT, x, 18, 1, 1); });
  },
  // 肉：案上一塊帶骨肉，右邊掛臘肉、香腸
  rou: (g) => {
    ccL(g, (q) => { ddBox(q, 2, 24, 13, 3, DDT.wh); }); ccL(g, (q) => { ddBall(q, 7, 22.5, 4, 2.4, CCT.rd); ddBall(q, 6.5, 22, 1.8, 1, DDT.pk); R(q, DDT.wt[4], 11, 21, 3, 2); });
    ccL(g, (q) => { R(q, DDT.wh[3], 15, 15, 13, 1); R(q, DDT.wh[1], 15, 16, 13, 1); });
    ccL(g, (q) => { ddBox(q, 16, 18, 4, 7, CCT.rd, 1); R(q, DDT.wt[3], 17, 19, 1, 5); });
    for (const x of [22, 25]) ccL(g, (q) => { for (let j = 0; j < 3; j++) ddBall(q, x + 1, 18.5 + j * 2.6, 1.5, 1.4, DDT.po); });
  },
  // 菜：青菜、蘿蔔、南瓜
  cai: (g) => {
    ccL(g, (q) => { ddWeave(q, 2, 24, 13, 3, DDT.sk); for (const x of [4, 8, 12]) { R(q, DDT.wt[4], x - 1, 23, 2, 2); ddBall(q, x, 21.6, 2.2, 1.7, DDT.lf); } });
    ccL(g, (q) => { ddWeave(q, 16, 23, 12, 4, DDT.sk); ddBall(q, 24.5, 20.5, 3.4, 3, DDT.og); R(q, DDT.og[1], 24, 18, 1, 5); R(q, DDT.lf[1], 24, 16, 1, 2); });
    ccL(g, (q) => { for (const x of [16, 19]) { ddBall(q, x + 1, 21.5, 1.4, 2.4, DDT.wt); R(q, DDT.lf[3], x, 16, 1, 3); R(q, DDT.lf[2], x + 2, 17, 1, 2); R(q, DDT.lf[4], x + 1, 15, 1, 4); } });
  },
  // 布：平放的布捲，右邊掛三幅布
  bu: (g, f, t) => {
    const C = t === 4 ? [DDT.nb, DDT.wt, DDT.pu] : t === 3 ? [CCT.rd, DDT.nb, DDT.og] : [DDT.pk, DDT.bl, DDT.yl];
    ccL(g, (q) => { ccLog(q, 2, 24, 12, 3, C[0]); ccLog(q, 3, 21, 10, 3, C[1]); R(q, DDT.wt[4], 13, 25, 1, 1); });
    ccL(g, (q) => { R(q, DDT.wh[3], 15, 14, 13, 1); });
    ccL(g, (q) => { C.forEach((T, i) => { const x = 16 + i * 4, h = [10, 8, 11][i]; R(q, T[2], x, 15, 4, h); R(q, T[4], x, 15, 1, h); R(q, T[1], x + 3, 15, 1, h); for (let j = 2; j < h - 1; j += 3) R(q, T[4], x + 1 + (j & 1), 15 + j, 1, 1); }); });
  },
  // 陶：碗一疊、花瓶、大肚罐
  tao: (g, f, t) => {
    const A = t === 4 ? DDT.cd : DDT.po, B = t === 4 ? DDT.wt : DDT.py;
    ccL(g, (q) => { for (let i = 0; i < 3; i++) { R(q, DDT.wt[4 - i], 3 + (i & 1), 21 + i * 2, 5, 1); R(q, DDT.bl[2], 3 + (i & 1), 22 + i * 2, 5, 1); } ddPot(q, 11.5, 22, [3, 5, 5, 4, 3], A); });
    ccL(g, (q) => { ddPot(q, 19, 16, [4, 3, 5, 7, 8, 8, 8, 7, 6, 5, 5], A); R(q, A[4], 17, 16, 4, 1); });
    ccL(g, (q) => { ddPot(q, 26, 19, [2, 2, 4, 5, 5, 4, 3, 4], B); });
  },
  // 竹編：斗笠、提籃、風車
  zhu: (g, f) => {
    ccL(g, (q) => { ddWeave(q, 2, 23, 7, 4, DDT.sk); R(q, DDT.sk[1], 3, 20, 1, 3); R(q, DDT.sk[1], 7, 20, 1, 3); R(q, DDT.sk[3], 4, 19, 3, 1); });
    ccL(g, (q) => { ddWeave(q, 10, 24, 5, 3, DDT.wh); });
    ccL(g, (q) => { for (let j = 0; j < 4; j++) { R(q, DDT.st[4 - (j >> 1)], 19 - j * 2, 22 + j, 3 + j * 4, 1); } R(q, DDT.st[2], 14, 26, 14, 1); });
    ccL(g, (q) => { R(q, DDT.wh[3], 23, 17, 1, 9); const p = f & 1 ? [[21, 14], [25, 14], [21, 18], [25, 18]] : [[23, 13], [26, 16], [23, 19], [20, 16]]; p.forEach(([x, y], i) => R(q, [CCT.rd[3], DDT.yl[3], DDT.bl[3], DDT.gn[3]][i], x, y, 2, 2)); R(q, DDT.wt[4], 23, 16, 2, 2); });
  },
  // 鐵器（南市是銅器）：掛著的鍋、鏟，案上刀與釘
  tie: (g, f, t) => {
    const T = t === 5 ? DDT.cu : CCT.ir, H = t === 5 ? '#ffe0a0' : '#eef0f4';
    ccL(g, (q) => { R(q, T[3], 3, 25, 7, 2); R(q, T[4], 3, 24, 6, 1); R(q, DDT.wb[2], 10, 25, 3, 2); }); ccL(g, (q) => { ddPot(q, 6, 20, [3, 5, 4], T); });
    ccL(g, (q) => { R(q, DDT.wh[3], 15, 14, 13, 1); });
    ccL(g, (q) => { ddBall(q, 19, 20, 3.6, 3.6, T); ddBall(q, 19, 20, 2.2, 2.2, T.slice(0, 3).concat(T[2], T[3])); R(q, T[3], 18, 15, 2, 2); R(q, H, 17, 18, 1, 1); });
    ccL(g, (q) => { R(q, DDT.wb[3], 25, 15, 1, 5); ddBox(q, 24, 20, 4, 5, T, 1); R(q, H, 25, 21, 1, 1); });
  },
  // 藥材：小抽屜櫃、一束乾草、研缽
  yao: (g) => {
    ccL(g, (q) => { ddPot(q, 6, 23, [6, 6, 5, 4], CCT.st); R(q, DDT.gn[3], 4, 22, 4, 1); R(q, DDT.wh[3], 8, 20, 1, 3); }); ccL(g, (q) => { ddPaper(q, 10, 24, 4, 3, 0); R(q, DDT.lf[2], 11, 23, 2, 1); });
    ccL(g, (q) => { ddBox(q, 16, 17, 12, 10, DDT.wb, 0); for (const y of [18, 21, 24]) for (const x of [17, 21, 25]) { R(q, DDT.wh[3], x, y, 2, 2); R(q, DDT.br[4], x + 1, y + 1, 1, 1); } });
    ccL(g, (q) => { for (const x of [18, 21, 24]) { ddBall(q, x + .5, 15, 1.6, 1.8, x === 21 ? CCT.rd : DDT.lf); } });
  },
  // 舊書：平攤的冊頁、疊高的書、一卷字
  shu: (g) => {
    ccL(g, (q) => { ddPaper(q, 3, 23, 5, 4, 1); ddPaper(q, 9, 23, 5, 4, 0); });
    ccL(g, (q) => { [DDT.nb, CCT.rd, DDT.tl, DDT.yl, DDT.nb].forEach((T, i) => { const x = 16 + (i % 2), y = 25 - i * 2; R(q, T[2], x, y, 7, 1); R(q, T[4], x, y, 1, 1); R(q, CCT.cl[4], x, y + 1, 7, 1); }); });
    ccL(g, (q) => { R(q, CCT.cl[4], 25, 15, 3, 10); R(q, CCT.cl[2], 27, 15, 1, 10); R(q, OUT, 26, 17, 1, 2); R(q, OUT, 26, 20, 1, 3); R(q, DDT.wb[2], 24, 14, 5, 1); R(q, DDT.wb[2], 24, 25, 5, 1); });
  },
  // 皮貨：疊著的毛皮、撐開掛著的一張皮
  pi: (g) => {
    ccL(g, (q) => { ddBox(q, 2, 24, 12, 3, DDT.py); ddBox(q, 3, 21, 10, 3, XAM_FUR); R(q, DDT.py[3], 5, 21, 2, 2); });
    ccL(g, (q) => { R(q, DDT.wh[3], 15, 14, 13, 1); });
    ccL(g, (q) => { const T = DDT.po; ddBall(q, 21.5, 19.5, 4.6, 4.4, T); for (const [x, y] of [[16, 15], [25, 15], [16, 23], [25, 23]]) R(q, T[2], x, y, 2, 2); R(q, T[1], 21, 24, 2, 3); ddBall(q, 21.5, 19.5, 2.4, 2.6, DDT.sk); });
  },
  // 鹽與香料：敞口布袋堆尖，小秤
  yan: (g, f, t) => {
    const C = [DDT.wt, DDT.po, DDT.yl];
    ccL(g, (q) => { for (const [x, i] of [[5, 0], [11, 1]]) { ddPot(q, x, 23, [5, 6, 6, 5], DDT.sk); ddBall(q, x, 22.4, 2.4, 1.4, C[i]); } });
    ccL(g, (q) => { ddPot(q, 19.5, 20, [7, 8, 8, 8, 8, 7, 7], DDT.sk); ddBall(q, 19.5, 19, 3.4, 2.4, t === 5 ? CCT.rd : DDT.wt); });
    ccL(g, (q) => { ddPot(q, 26, 22, [4, 5, 5, 5, 4], DDT.sk); ddBall(q, 26, 21.4, 2, 1.6, C[2]); });
  }
};
function xamStall(g, t, v, f) {
  const k = XAM_TYPES[v];
  ccSh(g, 0, 42, 32);
  ccL(g, (q) => { xamPost(q, t); xamFront(q, t); });
  g.translate(0, 3); XAM_GOODS[k](g, f, t); g.translate(0, -3); xamLamp(g, t, f);
  const [c, a] = mkc(XAM_W, XAM_H); xamAwn(a, t, v); if (SEASON === 3 && t !== 3) snowCap(c, 8410 + t);
  g.drawImage(c, 0, 0);
}
// 雪只積在棚上，不積在貨上
// 空攤架：柱、光溜溜的台板、捲起來綁好的棚布
function xamRack(g, t) {
  ccSh(g, 0, 42, 32);
  const T = t >= 4 ? XAM_BM : t === 1 || t === 3 ? CCT.dk : DDT.wb, A = ramp(XAM_AWN[t][0][t === 4 ? 1 : 0]);
  ccL(g, (q) => {
    xamPost(q, t, 11);
    for (const x of [5, 25]) ddLeg(q, x, 32, 11, T);
    R(q, T[4], 1, 30, 30, 1); R(q, T[3], 1, 31, 30, 2); R(q, T[1], 1, 33, 30, 1); R(q, T[0], 9, 31, 1, 2); R(q, T[0], 20, 31, 1, 2); R(q, T[2], 7, 38, 18, 1); R(q, T[1], 7, 39, 18, 1);
  });
  ccL(g, (q) => { ccLog(q, 0, 9, 32, 4, A); for (const x of [6, 15, 24]) { R(q, CCT.cl[4], x, 9, 1, 4); R(q, CCT.cl[2], x + 1, 9, 1, 4); R(q, CCT.cl[3], x, 13, 1, 2); } });
  if (SEASON === 3) snowCap(g.canvas, 8416);
}
{ const F = (t) => { const fn = (g, v, f) => xamStall(g, t, v, f); fn.ms = 420; fn.sn = 1; return fn; };
  for (let t = 0; t < 6; t++) defObj(O['XAM_S' + t], XAM_W, XAM_H, XAM_TYPES.length, 2, F(t));
  const r = (g, v) => xamRack(g, v); r.sn = 1; defObj(O.XAM_RACK, XAM_W, XAM_H, 6, 1, r);
  for (const id of [8410, 8411, 8412, 8413, 8414, 8415, 8416]) OBJSPR[id].ox = 0; }

/* ---------- 八樣新貨的圖示（畫法同 icons_cute1.js） ---------- */
const XAM_ICON = {
  // 芝麻燒餅：圓鼓鼓一個，咬了一口
  xam_bing: (p) => p.e(8, 8.5, 6.6, 5.6, 'u').x(13.6, 4.6, 2.6, 2.4).o().d('w4', '5,6 8,5 7,8 10,8 4,9 9,11 6,11').d('K', '6,7 11,10').d('u4', '4,6 5,5').f(),
  // 熱湯麵：碗、麵、蔥、蛋
  xam_mian: (p) => p.bowl('r', 'y').d('y4', '3,7x3 8,7x4 5,8x5').d('g', '7,7 11,8').e(11, 6.4, 1.8, 1.4, 'W').f().d('o', '11,6').st(5, 0),
  // 糖葫蘆：一串三顆，亮亮的糖衣
  xam_hulu: (p) => p.L(3, 14, 13, 2, 'k').o().pill(5.8, 11, 2.7, 'r').pill(8.6, 7.8, 2.7, 'r').pill(11.4, 4.6, 2.7, 'r').f(),
  // 羊肉串：兩支
  xam_chuan: (p) => { for (const y of [0, 5]) p.L(1, 14 - y, 13, 6 - y, 'c').o().e(4.6, 11.6 - y, 1.9, 1.8, 'K').e(7.6, 9.6 - y, 1.9, 1.8, 'm').e(10.6, 7.6 - y, 1.9, 1.8, 'K').o().d('o4', `4,${10 - y} 7,${8 - y} 10,${6 - y}`).f(); return p; },
  // 果脯：紙上一小堆
  xam_guofu: (p) => p.e(8, 12, 7, 2.5, 'w').o().e(4.8, 10.4, 2.3, 1.9, 'o').o().e(10.8, 10.4, 2.4, 2, 'r').o().e(7.8, 7.4, 2.4, 2, 'y').o().d('W', '4,9 10,9 7,6').f(),
  // 風車：四色葉、一根竿
  xam_fengche: (p) => p.L(8, 7, 8, 15, 'k').o().e(5.4, 3.8, 2.6, 2, 'r', 30).e(11.2, 4.6, 2, 2.6, 'y', 30).e(10.4, 10.2, 2.6, 2, 'b', 30).e(4.6, 9.4, 2, 2.6, 'g', 30).o().e(8, 7, 1.4, 1.4, 'W').o(),
  // 撥浪鼓：紅鼓、兩顆彈珠
  xam_bolang: (p) => p.L(8, 10, 8, 15, 'k').L(2, 7, 14, 7, 'c').o().e(8, 5.8, 4.8, 4.6, 'r').o().e(8, 5.8, 3.2, 3, 'c').f().d('r', '8,4 7,5x3 8,6 8,7').f().e(1.8, 8.6, 1.4, 1.4, 'y').o().e(14, 8.6, 1.4, 1.4, 'y').o(),
  // 花布荷包：束口、一朵花、流蘇
  xam_hebao: (p) => p.b(5, 2, 6, 3, 'P').e(8, 9, 5.6, 4.8, 'P').o().b(5, 4, 6, 1, 'y').f().d('W', '7,8x2 6,9x4 7,10x2').d('y', '7,9x2').L(8, 13, 8, 15, 'r').f()
};
{ const I0 = itemIcon16, C = {}; itemIcon16 = function (id) { return XAM_ICON[id] ? C[id] || (C[id] = XAM_ICON[id](new eaPen()).cv()) : I0(id); }; }
