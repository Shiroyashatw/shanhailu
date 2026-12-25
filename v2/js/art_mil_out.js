'use strict';
/* V2-9T 外區三軍的擺設與軍服：三座營門、三面軍旗、軍令牌、大灶，十二件軍令在地上用到的東西；玩法在 mil_out.js。
 * 畫法接在 art_land2.js（cc…）與 art_prop2.js（dd…）後面，光從左上。物件編號 9770–9787。
 * 三軍一眼分得開：玄武＝黑布青邊、方旗、黑木包鐵的門；青龍＝青綠布、長條燕尾旗、青瓦色圓柱的門；朱雀＝朱紅布金邊、三角旗、紅柱銅箍的門。 */
Object.assign(O, { YT_FLAG: 9770, YT_GATE: 9771, YT_POST: 9772, YT_BOARD: 9773, YT_POT: 9774, YT_STAKE: 9775, YT_SIG: 9776, YT_DESK: 9777, YT_SNOW: 9778, YT_SEEP: 9779,
  YT_GEAR: 9780, YT_SHED: 9781, YT_HULL: 9782, YT_WELL: 9783, YT_LAMP: 9784, YT_NOISE: 9785, YT_DRUM: 9786, YT_DEPOT: 9787 });
const YT_KEY = ['xw', 'ql', 'zq'];
const YT_CLO = { xw: ['#2c2c3a', '#7ac8a8', '#4a4a5a'], ql: ['#2f8a76', '#d8f0dc', '#3a7a6a'], zq: ['#d0442e', '#f2c04a', '#b04a30'] };   // 布、邊、門柱
const YT_MAIL = { xw: ['#5a5a72', '#34344a', '#7ac8a8'], ql: ['#3a9a84', '#1f5e52', '#a8e8cc'], zq: ['#d0442e', '#8a2a1e', '#f2a060'] };   // 甲片：中、暗、亮
const YT_FAC = { xw: 'xuanwu', ql: 'qinglong', zq: 'zhuque' };
(function () {
  const d = (k, n, t, mini, b = 1, l = 0) => { ODEF[O[k]] = { n, b: !!b, s: false, l, t, mini, use(x, y) { ytUse(k.slice(3), x, y); }, hint(kk, x, y) { return ytHint(k.slice(3), x, y); } }; };
  d('YT_FLAG', '軍旗', '', '#d8503c'); d('YT_GATE', '營門', '', '#6e4a33'); d('YT_POST', '營門', '', '#6e4a33');
  d('YT_BOARD', '軍令牌', '', '#a87446'); d('YT_POT', '大灶', '', '#a4543c', 1, 3);
  d('YT_STAKE', '巡樁', '', '#e8e4d0'); d('YT_SIG', '火號盆', '', '#e8662a', 1, 3); d('YT_DESK', '值夜的桌子', '', '#a87446', 1, 2);
  d('YT_SNOW', '城頭的雪', '', '#eef3f6'); d('YT_SEEP', '海堤', '', '#8a8690'); d('YT_GEAR', '沒收的器械', '', '#5a7a8a');
  d('YT_SHED', '收械棚', '', '#a87446'); d('YT_HULL', '船貨', '', '#9a6844'); d('YT_WELL', '營裡的井', '', '#6a7484');
  d('YT_LAMP', '守倉的燈', '', '#e8a83c', 1, 4); d('YT_NOISE', '有動靜的角落', '', '#e8a83c'); d('YT_DRUM', '操練鼓', '', '#d8503c'); d('YT_DEPOT', '卸糧處', '', '#d8bc78');
})();

// 徽記貼在布上：16 格的門派徽縮成 n 格
const ytEmb = (g, a, n, x, y) => g.drawImage(fdsEmb(YT_FAC[a], n), x, y);
const ytT = (a) => ({ c: ramp(YT_CLO[a][0]), t: ramp(YT_CLO[a][1]), p: ramp(YT_CLO[a][2]) });
// 兩色的小旗布：x 起、寬 w、高 h，跟著 f 飄；cut：out 'rect'｜'tail'（燕尾）｜'tri'
function ytCloth(q, x, y, w, h, a, f, cut) {
  const K0 = ytT(a);
  for (let i = 0; i < w; i++) {
    const ph = i * .75 - f * Math.PI / 2, dy = Math.round(Math.sin(ph) * Math.min(1, i / 4)), s = Math.cos(ph), t = s > .4 ? 3 : s < -.4 ? 1 : 2;
    let y0 = 0, y1 = h;
    if (cut === 'tri') { const k = i / w; y0 = Math.round(h * .5 * k); y1 = h - y0; }
    if (cut === 'tail' && i > w - 6) { const k = i - (w - 6), m = h >> 1; R(q, K0.c[t], x + i, y + dy, 1, m - k + 1); R(q, K0.c[t], x + i, y + dy + m + k - 1, 1, h - m - k + 1); R(q, K0.t[t], x + i, y + dy, 1, 1); R(q, K0.t[t], x + i, y + dy + h - 1, 1, 1); continue; }
    if (y1 <= y0) continue;
    R(q, K0.c[t], x + i, y + dy + y0, 1, y1 - y0); R(q, K0.t[t], x + i, y + dy + y0, 1, 1); R(q, K0.t[Math.max(1, t - 1)], x + i, y + dy + y1 - 1, 1, 1);
    if (cut === 'rect' && i === w - 1) R(q, K0.t[2], x + i, y + dy, 1, h);
  }
}
const YT_ART = {
  // 軍旗：石座、粗桿、桿頭各一樣（龜甲球、青珠、火焰）
  FLAG(g, v, f) {
    const a = YT_KEY[v], K0 = ytT(a); ccSh(g, 2, 45, 13);
    ccL(g, (q) => ytCloth(q, 7, 7, v === 1 ? 24 : 22, v === 1 ? 13 : v === 2 ? 20 : 18, a, f, ['rect', 'tail', 'tri'][v]));
    ytEmb(g, a, v === 1 ? 10 : 12, v === 2 ? 8 : 10, [10, 9, 11][v] + (f & 1));
    ccL(g, (q) => { ccCyl(q, 5, 5, 3, 37, CCT.wd); ddHoop(q, 4, 24, 5, CCT.gd); ddBox(q, 2, 40, 10, 5, CCT.st, 1);
      if (v === 0) ddBall(q, 6.5, 3.5, 3, 3, K0.t); else if (v === 1) ddBall(q, 6.5, 3.5, 2.6, 3.2, DDT.gl || K0.t); else { R(q, K0.t[2], 5, 2, 3, 4); R(q, K0.t[4], 6, 0, 1, 4); R(q, K0.t[3], 5, 3, 1, 2); } });
  },
  // 營門：兩根柱、一道橫額，中間空兩格；右柱站在第四格
  GATE(g, v, f) {
    const a = YT_KEY[v], K0 = ytT(a); ccSh(g, 1, 61, 14); ccSh(g, 49, 61, 14);
    ccL(g, (q) => {
      for (const x of [4, 52]) {
        if (v === 0) { ddBox(q, x, 16, 8, 45, ramp('#5a5668'), 0); for (const y of [22, 36, 50]) { R(q, CCT.st2 ? CCT.st2[3] : '#9a9ca6', x, y, 8, 2); R(q, '#d8dce4', x + 1, y, 2, 1); } }
        else { ccCyl(q, x, 16, 8, 45, v === 1 ? ramp('#3f9a84') : ramp('#cc4a34')); for (const y of v === 1 ? [20, 54] : [22, 40, 54]) { R(q, K0.t[2], x, y, 8, 2); R(q, K0.t[4], x + 1, y, 2, 1); } }
        ddBox(q, x - 2, 57, 12, 5, CCT.st, 1);
      }
      ccLog(q, 0, 12, 64, 6, v === 0 ? ramp('#5a5668') : v === 1 ? ramp('#3f9a84') : ramp('#cc4a34'));
      if (v === 0) { for (const x of [2, 14, 46, 58]) { R(q, '#5a5668', x, 7, 4, 5); R(q, '#8a869a', x, 7, 4, 1); R(q, '#8a869a', x, 7, 1, 5); } }
      if (v === 1) { for (const [x, s] of [[0, 1], [63, -1]]) { R(q, K0.p[3], x, 8, 1, 5); R(q, K0.p[3], x + s, 7, 1, 4); R(q, K0.t[3], x + s * 2, 7, 1, 2); } ddBall(q, 6, 9, 2.4, 2.4, K0.t); ddBall(q, 58, 9, 2.4, 2.4, K0.t); }
      if (v === 2) { for (const x of [2, 56]) { R(q, K0.t[2], x + 1, 8, 4, 4); R(q, K0.t[4], x + 2, 5, 2, 5); R(q, K0.t[3], x + 1, 7, 1, 3); } }
    });
    ccL(g, (q) => { ddBox(q, 22, 5, 20, 18, K0.c, 1); R(q, K0.t[3], 23, 6, 18, 1); R(q, K0.t[2], 23, 21, 18, 1); R(q, K0.t[3], 23, 6, 1, 16); R(q, K0.t[1], 40, 6, 1, 16); });
    ytEmb(g, a, 14, 25, 7);
    // 兩邊各垂一條小布
    ccL(g, (q) => { for (const x of [14, 45]) for (let i = 0; i < 5; i++) { const s = (f + i) & 3; R(q, K0.c[s === 0 ? 3 : s === 2 ? 1 : 2], x + i, 18, 1, 9 - Math.abs(2 - i)); R(q, K0.t[3], x + i, 18, 1, 1); } });
  },
  POST() { },
  // 軍令牌：一塊木牌掛四張單子，牌頭一條軍色布
  BOARD(g, v) {
    const K0 = ytT(YT_KEY[v]); ccSh(g, 2, 29, 20);
    ccL(g, (q) => { ddLeg(q, 4, 10, 19, CCT.wd); ddLeg(q, 18, 10, 19, CCT.wd); ddBox(q, 1, 6, 22, 17, CCT.wd, 1); R(q, CCT.wd[1], 3, 9, 18, 12); ddBox(q, 0, 2, 24, 6, K0.c, 1); R(q, K0.t[3], 2, 6, 20, 1); });
    ddPaper(g, 4, 10, 5, 6, 1); ddPaper(g, 10, 9, 5, 7, 0); ddPaper(g, 16, 11, 4, 6, 1); ddPaper(g, 9, 17, 6, 4, 0);
    ytEmb(g, YT_KEY[v], 6, 9, 1);
  },
  // 大灶：磚灶上一口大鍋，鍋裡一軍一色
  POT(g, v, f) {
    ccSh(g, 1, 25, 22);
    ccL(g, (q) => { ccBrick(q, 2, 14, 20, 11, CCT.br, 4, 7, 9770 + v); R(q, OUT, 8, 18, 8, 7); });
    ccFire(g, 12, 25, 7, 6, f);
    ccL(g, (q) => { ddPot(q, 12, 9, [20, 20, 18, 16, 12], CCT.ir); });
    const s = [['#f0e8d0', '#c8b890'], ['#a8d8a0', '#5a9a6a'], ['#f08a4a', '#c8482a']][v]; R(g, OUT, 4, 9, 16, 1); R(g, s[1], 4, 10, 16, 1); R(g, s[0], 5, 10, 9, 1); R(g, '#ffffff', 7 + f * 2, 10, 1, 1);
    for (let i = 0; i < 3; i++) { const p = (f + i) & 3; R(g, 'rgba(255,255,255,.55)', 7 + i * 4 + (p & 1), 7 - p * 2, 2, 2); }
  },
  // 巡樁：v = 軍 × 2 +（換過旗沒有）
  STAKE(g, v, f) {
    const a = YT_KEY[v >> 1], done = v & 1; ccSh(g, 3, 29, 10);
    ccL(g, (q) => { ccCyl(q, 6, 6, 4, 23, done ? CCT.wd : ramp('#a89a88')); ddBall(q, 8, 28.5, 5, 2.6, a === 'xw' ? ramp('#e4ecf4') : a === 'zq' ? ramp('#c87a48') : CCT.st); });
    if (done) { ccL(g, (q) => ytCloth(q, 9, 7, 11, 9, a, f, 'tri')); ccL(g, (q) => ddBall(q, 8, 5, 2.4, 2.4, ramp(YT_CLO[a][1]))); }
    else ccL(g, (q) => { for (let i = 0; i < 7; i++) { const dy = Math.round(Math.sin(i * .9 - f * 1.57) * .8); R(q, i & 1 ? '#e8e4d8' : '#d0cabc', 10 + i, 9 + dy, 1, i > 4 ? 4 : 6); } R(q, '#b0a898', 6, 5, 4, 1); });
  },
  // 火號盆：0 滅、1 亮、2 霧裡只剩一團光
  SIG(g, v, f) {
    ccSh(g, 2, 27, 12);
    ccL(g, (q) => { ddLeg(q, 3, 17, 10, CCT.ir); ddLeg(q, 11, 17, 10, CCT.ir); ddPot(q, 8, 13, [14, 14, 12, 8], CCT.ir); });
    if (v === 1) { ccFire(g, 8, 15, 11, 13, f); }
    else if (v === 0) { R(g, CCT.bk ? CCT.bk[1] : '#2a2a30', 3, 13, 10, 1); R(g, '#8a7a70', 5, 12, 3, 1); }
    else for (const [r, al] of [[7, .28], [5, .4], [3, .6]]) { g.fillStyle = `rgba(236,232,240,${al})`; g.beginPath(); g.arc(8 + (f & 1), 9, r, 0, 7); g.fill(); }
  },
  // 桌：0 值夜看火號（望遠筒、燈、冊子），1 對船稅（算盤、帳冊、印）
  DESK(g, v, f) {
    ccSh(g, 1, 23, 22);
    ccL(g, (q) => { ddLeg(q, 3, 13, 10, CCT.wd); ddLeg(q, 19, 13, 10, CCT.wd); ddTop(q, 1, 9, 22, 7, CCT.wd); });
    ddPaper(g, 4, 9, 8, 4, 1);
    if (!v) { ddFlm(g, 18, 9, f); ccL(g, (q) => { R(q, CCT.gd[2], 16, 9, 5, 3); R(q, CCT.gd[4], 16, 9, 2, 1); }); ccL(g, (q) => { ccLog(q, 9, 5, 5, 3, DDT.br); R(q, DDT.br[4], 13, 4, 2, 5); }); }
    else ccL(g, (q) => { R(q, CCT.wd[1], 13, 6, 9, 6); R(q, CCT.wd[3], 13, 6, 9, 1); for (let i = 0; i < 4; i++) { R(q, '#e8a83c', 14 + i * 2, 7 + (i & 1), 1, 2); R(q, '#d0442e', 14 + i * 2, 10, 1, 1); } });
  },
  SNOW(g, v) {
    ccSh(g, 1, 14, 14); const T = ramp('#e4eef8');
    ccL(g, (q) => { ddBall(q, 8, 10, 7.4, 5, T); ddBall(q, v ? 5 : 10, 6, 4, 4, T); R(q, '#ffffff', v ? 3 : 8, 4, 2, 1); });
    R(g, '#b8cce0', 4, 12, 3, 1); R(g, '#b8cce0', 10, 11, 3, 1);
  },
  // 海堤：0 沒看過、1 滲水、2 堵上了、3 記過了
  SEEP(g, v, f) {
    ccSh(g, 0, 21, 24); const T = ramp('#a4a8b4');
    ccL(g, (q) => { ccBrick(q, 1, 9, 22, 12, T, 4, 8, 9779); ddBox(q, 0, 7, 24, 3, T, 1); });
    R(g, '#6aa05a', 2, 8, 4, 1); R(g, '#8ac070', 3, 7, 2, 1);
    if (v === 1) { const w = ['#5ab0dc', '#a8e0f4']; R(g, OUT, 10, 12, 5, 3); R(g, w[0], 11, 13, 3, 8); R(g, w[1], 11 + (f % 3), 13 + f, 1, 4); R(g, w[0], 7, 20, 11, 3); R(g, w[1], 8 + f, 21, 4, 1); R(g, w[1], 15 - f, 20, 2, 1); }
    if (v === 2) ccL(g, (q) => { const B = ramp('#d8b878'); for (const [x, y] of [[8, 19], [15, 19], [11.5, 15]]) { ddBall(q, x, y, 4.4, 2.8, B); R(q, B[1], x | 0, y | 0, 1, 2); } });
    if (v === 3) { ddPaper(g, 14, 10, 6, 7, 1); }
  },
  // 沒收的器械八樣：旗捆、長槍捆、鼓、盾、盔、弓、鑼、帳布
  GEAR(g, v) {
    const K0 = ytT('ql'), S1 = CCT.st2 || CCT.st; ccSh(g, 1, 21, 14);
    ccL(g, (q) => {
      if (v === 0) { ccLog(q, 1, 15, 14, 3, CCT.wd); ddBox(q, 3, 11, 11, 8, K0.c, 2); R(q, K0.t[3], 4, 13, 9, 1); R(q, K0.t[2], 4, 16, 9, 1); }
      if (v === 1) { for (const x of [5, 8, 11]) { R(q, CCT.wd[x === 8 ? 3 : 2], x, 6, 1, 15); R(q, S1[3], x - 1, 3, 3, 3); R(q, S1[4], x, 1, 1, 3); } R(q, K0.t[2], 4, 13, 9, 2); }
      if (v === 2) { ddPot(q, 8, 9, [12, 14, 14, 14, 14, 14, 14, 14, 12, 10], ramp('#c8503a')); R(q, '#f4e8c8', 2, 8, 12, 2); R(q, '#ffffff', 3, 8, 5, 1); for (let x = 3; x < 14; x += 3) R(q, CCT.gd[3], x, 11, 1, 1); }
      if (v === 3) { ddBall(q, 8, 13, 6.6, 7, K0.c); ddBall(q, 8, 13, 2.4, 2.4, CCT.gd); R(q, K0.t[3], 4, 8, 3, 1); }
      if (v === 4) { ddBall(q, 8, 14, 6, 6, S1); R(q, S1[1], 2, 16, 12, 3); R(q, S1[3], 2, 16, 8, 1); R(q, K0.c[3], 7, 4, 2, 5); R(q, K0.t[4], 7, 3, 1, 2); }
      if (v === 5) { for (let i = 0; i < 14; i++) { const x = 11 - Math.round(Math.sin(i / 13 * Math.PI) * 7); R(q, CCT.wd[i < 6 ? 4 : 2], x, 6 + i, 2, 1); } R(q, '#f0ece0', 12, 6, 1, 14); }
      if (v === 6) { ddLeg(q, 2, 5, 16, CCT.wd); ddLeg(q, 12, 5, 16, CCT.wd); ccLog(q, 1, 4, 14, 2, CCT.wd); ddBall(q, 8, 12, 4.6, 4.6, CCT.gd); R(q, CCT.gd[1], 7, 12, 2, 1); }
      if (v === 7) { ddBox(q, 1, 12, 14, 8, CCT.cl, 2); R(q, CCT.cl[1], 3, 15, 10, 1); R(q, CCT.wd[2], 5, 11, 2, 10); R(q, CCT.wd[2], 10, 11, 2, 10); }
    });
    R(g, '#8ad0f0', 12, 3, 1, 2); R(g, '#8ad0f0', 1, 7, 1, 2);
  },
  // 收械棚：斜撐的油布下面兩層架子（背後開著，沒有屋頂遮住人）
  SHED(g, v) {
    const K0 = ytT('ql'); ccSh(g, 1, 29, 30);
    ccL(g, (q) => { ddLeg(q, 2, 6, 23, CCT.wd); ddLeg(q, 28, 6, 23, CCT.wd); ccLog(q, 2, 14, 28, 2, CCT.wd); ccLog(q, 2, 24, 28, 3, CCT.wd); });
    ccL(g, (q) => { for (let i = 0; i < 32; i++) { const b = Math.abs(((i / 8) % 1) - .5) < .25; R(q, (b ? K0.c : K0.t)[i < 8 ? 4 : i < 22 ? 3 : 2], i, 3, 1, 6 + ((i % 8) > 1 && (i % 8) < 6 ? 1 : 0)); } R(q, K0.t[4], 0, 2, 32, 1); });
    if (v) ccL(g, (q) => { ddBall(q, 8, 21, 3.4, 3.4, K0.c); ddPot(q, 16, 18, [8, 8, 8, 8, 6], ramp('#c8503a')); ddBox(q, 21, 18, 7, 6, CCT.cl, 1); });
  },
  // 船貨：一條平底小船，船上的貨 0 鹹魚簍、1 茶包、2 瓷罈
  HULL(g, v) {
    ccSh(g, 3, 28, 34);
    ccL(g, (q) => {
      if (v === 0) for (const x of [12, 21, 30]) { ddPot(q, x, 11, [7, 8, 8, 8, 7], CCT.bn); R(q, '#8ab4c8', x - 3, 9, 3, 3); R(q, '#c0dce8', x, 10, 3, 2); }
      if (v === 1) for (const [x, y] of [[11, 14], [20, 14], [29, 14], [16, 9], [25, 9]]) { ddBall(q, x, y, 5, 3.6, ramp('#6a9a5a')); R(q, '#e8e0c0', x - 1, y - 3, 2, 6); }
      if (v === 2) for (const x of [11, 20, 29]) { ddPot(q, x, 7, [4, 6, 9, 9, 9, 7, 6], ramp('#c8d8e8')); R(q, '#4a78b8', x - 4, 10, 8, 1); R(q, '#d0442e', x - 2, 6, 4, 1); }
      for (let j = 0; j < 10; j++) { const k = j < 2 ? 0 : (j - 2) * .9 | 0; R(q, CCT.wd[j === 0 ? 4 : j < 4 ? 3 : j < 7 ? 2 : 1], 1 + k, 17 + j, 38 - k * 2, 1); }
      R(q, CCT.wd[1], 6, 21, 28, 1); R(q, CCT.wd[3], 0, 14, 3, 4); R(q, CCT.wd[2], 37, 14, 3, 4);
    });
    ddPaper(g, 17, 19, 6, 6, 1);
  },
  // 井：0 沒驗、1 黃泥、2 綠膜、3 蓋上了（好了）、4 飄灰沒蓋、5 清的
  WELL(g, v, f) {
    ccSh(g, 1, 29, 22); const T = CCT.st;
    ccL(g, (q) => { ddLeg(q, 3, 5, 17, CCT.wd); ddLeg(q, 19, 5, 17, CCT.wd); ccLog(q, 1, 3, 22, 3, CCT.wd); });
    R(g, '#d8c8a0', 12, 6, 1, 10);
    ccL(g, (q) => { ccBrick(q, 2, 18, 20, 11, T, 4, 6, 9783); for (let x = 1; x < 23; x++) { const h = Math.round(Math.sqrt(1 - ((x - 11.5) / 11.5) ** 2) * 4); R(q, T[x < 9 ? 4 : 3], x, 18 - h, 1, h * 2); } });
    const w = ['#4a90c0', '#b08a4a', '#7ac050', '', '#a8a4a8', '#58b8e0'][v];
    if (v === 3) ccL(g, (q) => { ddBox(q, 2, 13, 20, 7, CCT.wd, 2); R(q, CCT.wd[1], 8, 14, 1, 5); R(q, CCT.wd[1], 15, 14, 1, 5); R(q, YT_CLO.zq[1], 10, 13, 4, 2); });
    else { for (let x = 4; x < 20; x++) { const h = Math.round(Math.sqrt(1 - ((x - 11.5) / 8.5) ** 2) * 2.6); if (h > 0) R(g, OUT, x, 17 - h, 1, h * 2 + 1); if (h > 1) R(g, w, x, 18 - h, 1, h * 2 - 1); } R(g, 'rgba(255,255,255,.7)', 7 + f, 17, 3, 1); if (v === 0) { R(g, OUT, 10, 9, 5, 5); R(g, CCT.wd[3], 11, 10, 3, 3); } }
    if (v === 5) { R(g, '#ffffff', 16, 12 + (f & 1), 1, 3); R(g, '#ffffff', 15, 13 + (f & 1), 3, 1); }
  },
  LAMP(g, v, f) {
    ccSh(g, 2, 29, 12); ccL(g, (q) => { ccCyl(q, 4, 5, 3, 24, CCT.wd); ccLog(q, 4, 5, 9, 2, CCT.wd); ddBox(q, 2, 26, 8, 3, CCT.st, 1); });
    ddLantern(g, 11, 9, 8, 9, ytT('zq').c, f);
  },
  // 有動靜的角落：0 貓、1 風吹開的油布、2 老鼠、3 翻牆的黑影（只露出一雙眼）
  NOISE(g, v, f) {
    ccSh(g, 1, 21, 14);
    ccL(g, (q) => { ddBox(q, 1, 10, 9, 11, CCT.wd, 1); R(q, CCT.wd[1], 5, 11, 1, 9); ddBox(q, 8, 14, 7, 7, CCT.bn, 1); });
    if (v === 0) ccL(g, (q) => { const T = ramp('#e8944a'); ddBall(q, 5, 7, 4, 3.4, T); R(q, T[2], 2, 2, 2, 3); R(q, T[2], 6, 2, 2, 3); R(q, OUT, 3, 7, 1, 1); R(q, OUT, 6, 7, 1, 1); R(q, T[3], 9 + (f & 1), 4, 1, 5); });
    if (v === 1) ccL(g, (q) => { for (let i = 0; i < 12; i++) R(q, CCT.cl[(i + f) & 2 ? 4 : 2], 2 + i, 6 - Math.round(Math.abs(Math.sin(i * .5 + f * 1.57)) * 3), 1, 8); });
    if (v === 2) ccL(g, (q) => { const T = ramp('#9a94a4'); ddBall(q, 11, 11.5, 3.4, 2.8, T); ddBall(q, 8.5, 9, 1.4, 1.4, T); R(q, OUT, 9, 11, 1, 1); R(q, '#e8a0a8', 7, 12, 1, 1); R(q, '#e8a0a8', 14, 12 + (f & 1), 2, 1); });
    if (v === 3) { ccL(g, (q) => ddBall(q, 8, 7, 5, 5, ramp('#4a4468'))); if (f !== 3) { R(g, '#ffe88a', 5, 7, 2, 2); R(g, '#ffe88a', 9, 7, 2, 2); } }
    R(g, OUT, 12, 0, 3, 7); R(g, '#ffd84a', 13, 1, 1, 3); R(g, '#ffd84a', 13, 5, 1, 1);
  },
  DRUM(g) {
    const T = ramp('#d0442e'); ccSh(g, 1, 27, 22);
    ccL(g, (q) => { ddLeg(q, 4, 16, 11, CCT.wd); ddLeg(q, 18, 16, 11, CCT.wd); ccLog(q, 2, 21, 20, 2, CCT.wd); ddPot(q, 12, 6, [18, 20, 22, 22, 22, 22, 22, 20, 18], T); });
    for (let x = 3; x < 22; x += 3) { R(g, CCT.gd[4], x, 9, 1, 1); R(g, CCT.gd[2], x, 14, 1, 1); }
    ccL(g, (q) => { for (let x = 3; x < 21; x++) { const h = Math.round(Math.sqrt(1 - ((x - 11.5) / 9.5) ** 2) * 3); R(q, x < 9 ? '#fff4d8' : '#f0dcb0', x, 7 - h, 1, h * 2); } });
    ytEmb(g, 'zq', 6, 9, 3); ccL(g, (q) => { ccLog(q, 14, 1, 8, 2, CCT.wd); ddBall(q, 14, 2, 1.8, 1.8, CCT.cl); });
  },
  // 卸糧處：木台上一塊牌、兩袋糧
  DEPOT(g, v) {
    ccSh(g, 1, 27, 30); ccL(g, (q) => { ddBox(q, 1, 19, 30, 8, CCT.wd, 1); for (let x = 8; x < 30; x += 7) R(q, CCT.wd[1], x, 20, 1, 6); });
    ccL(g, (q) => { const B = ramp('#e0c488'); for (const [x, y] of v ? [[7, 17], [15, 17], [11, 12], [23, 17]] : [[23, 17]]) { ddBall(q, x, y, 4.4, 3.8, B); R(q, '#b5382c', x - 1, y - 3, 2, 1); } });
    ccL(g, (q) => { ddLeg(q, 27, 4, 16, CCT.wd); ytCloth(q, 15, 3, 12, 8, 'xw', 0, 'rect'); });
  }
};
function buildYtSprites() {
  const def = (k, w, h, v, f, ms) => { const fn = YT_ART[k]; fn.ms = ms || 0; defObj(O['YT_' + k], w, h, v, f, fn); };
  def('FLAG', 32, 48, 3, 4, 320); def('GATE', 64, 64, 3, 4, 340); def('POST', 16, 16, 1, 1); def('BOARD', 24, 32, 3, 1); def('POT', 24, 28, 3, 4, 220);
  def('STAKE', 22, 32, 6, 4, 300); def('SIG', 16, 30, 3, 4, 160); def('DESK', 24, 26, 2, 4, 200); def('SNOW', 16, 16, 2, 1); def('SEEP', 24, 24, 4, 4, 240);
  def('GEAR', 16, 24, 8, 1); def('SHED', 32, 32, 2, 1); def('HULL', 40, 30, 3, 1); def('WELL', 24, 32, 6, 4, 420); def('LAMP', 16, 32, 1, 4, 220);
  def('NOISE', 16, 24, 4, 4, 260); def('DRUM', 24, 30, 1, 1); def('DEPOT', 32, 30, 2, 1);
  OBJSPR[O.YT_GATE].ox = 0; OBJSPR[O.YT_FLAG].ox = 0;   // 營門錨在左柱那格、軍旗的桿就在那一格
}
{ const br0 = buildRoadSprites; buildRoadSprites = function () { br0(); buildYtSprites(); }; }

/* ---------- 押糧車：跟押軍需同一台騾車（art_mil.js），車尾多插一面玄武小旗 ---------- */
let YT_PEN = null;
function ytPen() { if (!YT_PEN) YT_PEN = [0, 1, 2, 3].map(f => { const [c, g] = mkc(18, 22); ccL(g, (q) => { ccCyl(q, 2, 1, 2, 20, CCT.wd); ytCloth(q, 4, 3, 11, 8, 'xw', f, 'tri'); }); return c; }); return YT_PEN; }
{ const de0 = drawEnt; drawEnt = function (e, p, now) {
  if (e.def !== 'yt_cart') return de0(e, p, now);
  const s = OBJSPR[O.MCART]; if (!s) return; const sx = Math.round(p[0] * 16 - camx), sy = Math.round(p[1] * 16 - camy);
  vg.drawImage(ytPen()[(now / 280 | 0) % 4], e.fx > 0 ? sx - 10 : sx + 8, sy - 18);
  e.def = 'px_cart'; de0(e, p, now); e.def = 'yt_cart';
}; }

/* ---------- 你的軍服：在外區三軍當值的時候，身上換成那一軍的甲衣（盔、兵器、背的照原樣） ---------- */
let YT_PLK = null, YT_PL0 = null, YT_PLF = '';
{ const p0 = plook; plook = function () {
  const L = p0(), f = typeof S !== 'undefined' && S && S.mil && S.mil.svc ? S.mil.f : ''; if (!YT_CLO[f]) return L;
  if (L !== YT_PL0 || f !== YT_PLF) { YT_PL0 = L; YT_PLF = f; YT_PLK = Object.assign({}, L, { body: L.body === 'suoyi' ? 'suoyi' : 'armor', mail: YT_MAIL[f], cloth: YT_CLO[f][0], trim: YT_CLO[f][1], sash: YT_CLO[f][1], pants: ramp(YT_CLO[f][0])[1] }); }
  return YT_PLK;
}; }
