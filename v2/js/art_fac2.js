'use strict';
/* V2-9E 勢力加深的畫：各家據點裡屬於你的那一件（一家一樣，16×24，兩格）。物件 9300；規則、文字、位置在 fac2.js。
 * 零件用 art_land2.js（cc*）、art_prop2.js（dd*），標準照 art_small_g.js。每一件上面都有一塊你的小銅牌。 */
O.YE_KEEP = 9300;
ODEF[O.YE_KEEP] = { n: '你的東西', b: true, s: false, l: 0, t: '' };
const YE_KEEP_V = ['dawn', 'star', 'crow', 'warlord', 'yanzhu', 'zhuque', 'wanshen', 'tiangong', 'xuanwu', 'shikui', 'gumu', 'qiongqi', 'huangu', 'qinglong', 'beihai', 'heshou', 'yinwu', 'hs'];
// 小銅牌：紅繩、刻了兩道字
const yeTag = (g, x, y) => { R(g, '#d8503c', x + 2, y - 2, 1, 2); ccL(g, (q) => { ddBox(q, x, y, 5, 5, DDT.br, 0); }); R(g, '#6a4418', x + 1, y + 1, 3, 1); R(g, '#6a4418', x + 1, y + 3, 2, 1); };
const YE_DRAW = {
  // 破曉：木樁上掛一頂留給你的盔
  dawn(g) { ccSh(g, 2, 21, 12); ccL(g, (q) => { ddLeg(q, 7, 8, 14, DDT.wb); ddBox(q, 3, 20, 10, 3, CCT.st, 1); });
    ccL(g, (q) => { ddBall(q, 8, 7, 5.5, 5, DDT.gl); R(q, DDT.gl[1], 3, 8, 11, 2); R(q, CCT.gd[3], 3, 8, 10, 1); R(q, '#e0402e', 7, 0, 2, 3); R(q, '#ff7a5a', 7, 0, 1, 2); }); yeTag(g, 6, 14); },
  // 天星：藍墊子的靠背椅，椅背一顆金星
  star(g) { ccSh(g, 2, 21, 12); ccL(g, (q) => { ddLeg(q, 3, 15, 8, DDT.lq); ddLeg(q, 11, 15, 8, DDT.lq); ddBox(q, 3, 2, 10, 12, DDT.lq, 2); ddBox(q, 5, 4, 6, 8, DDT.nb, 1); ddBox(q, 2, 13, 12, 5, DDT.bl, 1); });
    R(g, '#ffe27a', 7, 5, 2, 5); R(g, '#ffe27a', 5, 7, 6, 1); R(g, '#fff6c0', 7, 7, 1, 1); yeTag(g, 10, 17); },
  // 鴉衛：橫木上一隻記得你的鴉
  crow(g, f) { ccSh(g, 3, 21, 10); ccL(g, (q) => { ddLeg(q, 7, 9, 13, DDT.wb); ccLog(q, 1, 8, 14, 3, DDT.wb); ddBox(q, 4, 20, 8, 3, CCT.st, 1); }); ddCrow(g, 5, 2, f); yeTag(g, 10, 13); },
  // 白虎軍：兵器架上空出來的一格，掛著你的牌
  warlord(g) { ccSh(g, 0, 21, 16); ccL(g, (q) => { ddLeg(q, 2, 4, 18, DDT.wb); ddLeg(q, 12, 4, 18, DDT.wb); ccLog(q, 0, 6, 16, 3, DDT.lq); ccLog(q, 0, 15, 16, 3, DDT.lq); });
    ccL(g, (q) => { R(q, CCT.ws[4], 5, 1, 1, 13); R(q, CCT.ws[2], 6, 2, 1, 12); R(q, CCT.gd[3], 4, 14, 4, 1); R(q, DDT.dl[2], 5, 15, 2, 4); }); yeTag(g, 9, 9); },
  // 炎祝：石座上一盞你的火
  yanzhu(g, f) { ccSh(g, 2, 21, 12); ccL(g, (q) => { ddPot(q, 8, 14, [12, 12, 10, 6, 6, 8, 10, 12], CCT.bk); R(q, '#e8672e', 3, 15, 10, 1); }); ddFlm(g, 8, 14, f, 1); yeTag(g, 6, 17); },
  // 朱雀軍：城樓的鼓，鼓邊刻了一行字
  zhuque(g) { ccSh(g, 1, 21, 14); ccL(g, (q) => { ddLeg(q, 2, 14, 8, DDT.wb); ddLeg(q, 12, 14, 8, DDT.wb); ddBall(q, 8, 10, 7.5, 7.5, DDT.lq); ddBall(q, 8, 10, 5.6, 5.6, CCT.cl); });
    ccL(g, (q) => { R(q, '#e0602e', 6, 7, 4, 2); R(q, '#e0602e', 5, 9, 6, 1); R(q, '#f6b23c', 7, 10, 2, 3); }, '#8a3a26'); for (const [x, y] of [[2, 6], [13, 6], [2, 14], [13, 14]]) R(g, CCT.gd[4], x, y, 1, 1); yeTag(g, 6, 17); },
  // 萬神教：神木枝架上你的平安牌，五色布條
  wanshen(g, f) { ccSh(g, 1, 21, 14); ccL(g, (q) => { ddLeg(q, 2, 4, 18, DDT.wb); ddLeg(q, 12, 4, 18, DDT.wb); ccLog(q, 0, 2, 16, 3, DDT.wb); });
    ['#d8503c', '#f2c04a', '#f4ead4', '#4a78b8', '#5a9a52'].forEach((c, i) => { R(g, c, 4 + i * 2 - (f && i % 2), 5, 1, 4 + i % 2 * 2); }); ccL(g, (q) => { ddBox(q, 5, 10, 7, 9, DDT.wh, 1); }); R(g, '#7a3a2a', 7, 12, 3, 1); R(g, '#7a3a2a', 8, 12, 1, 5); R(g, '#7a3a2a', 7, 15, 3, 1); R(g, '#8a4aa8', 8, 9, 1, 2); },
  // 天工盟：牆板上的齒輪，中間那一枚刻了你的字
  tiangong(g, f) { ccSh(g, 1, 21, 14); ccL(g, (q) => { ddLeg(q, 3, 16, 7, DDT.wb); ddLeg(q, 11, 16, 7, DDT.wb); ddBox(q, 0, 2, 16, 15, DDT.py, 1); }); ddGear(g, 8, 9, 5.2, f, DDT.br); for (const [x, y] of [[1, 4], [13, 4], [1, 13], [13, 13]]) R(g, DDT.cu[3], x, y, 2, 2); ccL(g, (q) => { ddBox(q, 6, 7, 5, 4, CCT.ws, 0); }); R(g, '#3a4a5a', 7, 8, 3, 1); R(g, '#3a4a5a', 7, 10, 2, 1); },
  // 玄武軍：牆磚，磚上刻著你守過的夜
  xuanwu(g) { ccSh(g, 1, 21, 14); ccL(g, (q) => { ccBrick(q, 1, 6, 14, 17, CCT.sl, 5, 7, 3); ddBox(q, 0, 4, 16, 3, CCT.st, 1); }); for (const [x, y] of [[4, 1], [8, 0], [11, 2]]) R(g, '#ffffff', x, y + 2, 3, 1);
    ccL(g, (q) => { ddBox(q, 4, 9, 8, 8, ramp('#3e6a5e'), 1); }, '#16222a'); for (let i = 0; i < 4; i++) R(g, '#a8f0d8', 5 + i * 2 - (i > 2 ? 0 : 0), 11, 1, 4); R(g, '#a8f0d8', 5, 13, 6, 1); },
  // 屍傀門：立著的空棺，棺頭繫一條紅線
  shikui(g) { ccSh(g, 2, 21, 12); ccL(g, (q) => { ddPot(q, 8, 1, [6, 8, 10, 12, 12, 12, 12, 12, 12, 12, 10, 10, 10, 10, 10, 10, 8, 8, 8, 8, 8, 8], DDT.dl); }); ccL(g, (q) => { ddPot(q, 8, 4, [4, 6, 8, 8, 8, 8, 8, 6, 6, 6, 6, 6, 6, 4, 4, 4], DDT.wt); }, '#2a1418'); R(g, '#d8503c', 4, 9, 8, 1); R(g, '#d8503c', 9, 10, 1, 4); yeTag(g, 6, 12); },
  // 蠱母堂：一口封著紅布的罐，罐裡透綠光
  gumu(g, f) { ccSh(g, 1, 21, 14); ccL(g, (q) => { ddPot(q, 8, 8, [8, 8, 10, 12, 14, 14, 14, 14, 14, 14, 12, 12, 10, 8], DDT.ink); }); ccL(g, (q) => { ddPot(q, 8, 5, [8, 10, 10], CCT.rd); R(q, CCT.gd[3], 4, 8, 8, 1); });
    for (const [x, y] of [[4, 12], [11, 13], [5, 18]]) { R(g, f ? '#d8ffb0' : '#8ad06a', x, y, 2, 2); R(g, '#f4ffe0', x, y, 1, 1); } yeTag(g, 7, 14); },
  // 窮奇寨：鋪了獸皮的交椅
  qiongqi(g) { ccSh(g, 1, 21, 14); ccL(g, (q) => { ddLeg(q, 2, 14, 9, DDT.wb); ddLeg(q, 12, 14, 9, DDT.wb); ddBox(q, 2, 1, 12, 14, DDT.wb, 1); }); ccL(g, (q) => { ddBox(q, 3, 2, 10, 17, ramp('#d88a34'), 2); });
    for (let i = 0; i < 4; i++) { const y = 4 + i * 4; R(g, '#3a2218', 4, y, 3, 1); R(g, '#3a2218', 9, y, 3, 1); R(g, '#3a2218', 6, y + 1, 1, 1); R(g, '#3a2218', 9, y + 1, 1, 1); } yeTag(g, 6, 14); },
  // 換骨樓：白漆藥櫃，一格抽屜是你的
  huangu(g) { ccSh(g, 1, 21, 14); ccL(g, (q) => { ddBox(q, 1, 3, 14, 20, DDT.wt, 1); }); for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) { ddBox(g, 2 + c * 6, 5 + r * 4, 6, 4, CCT.ws, 0); R(g, '#3a4a5a', 4 + c * 6, 7 + r * 4, 2, 1); }
    ccL(g, (q) => { ddBox(q, 7, 12, 8, 6, DDT.wt, 0); }); R(g, '#3a4a5a', 9, 16, 4, 1); ccL(g, (q) => { R(q, CCT.bn[4], 5, 0, 6, 2); R(q, CCT.bn[3], 4, 0, 1, 3); R(q, CCT.bn[3], 11, 0, 1, 3); }); yeTag(g, 8, 12); },
  // 青龍軍：經閣外借你用的小書桌
  qinglong(g) { ddDesk(g, 9, 21, DDT.wb, (q) => { ddBox(q, 1, 7, 6, 3, ramp('#2e7a64'), 0); ddBox(q, 2, 4, 6, 3, DDT.nb, 0); }); ddPaper(g, 9, 7, 6, 6, 1); ccL(g, (q) => { R(q, DDT.wb[2], 12, 1, 1, 6); R(q, '#2a2430', 12, 6, 1, 2); }); yeTag(g, 6, 15); },
  // 冰部：鯨骨撐的皮凳
  beihai(g) { ccSh(g, 1, 21, 14); ccL(g, (q) => { ddPot(q, 3, 12, [3, 3, 3, 3, 3, 3, 3, 4, 4, 5], CCT.bn); ddPot(q, 13, 12, [3, 3, 3, 3, 3, 3, 3, 4, 4, 5], CCT.bn); }); ccL(g, (q) => { ddBall(q, 8, 12, 7.5, 4, DDT.wt); R(q, CCT.ic[3], 3, 14, 10, 1); R(q, '#ffffff', 4, 9, 5, 1); });
    ccL(g, (q) => { ddBox(q, 5, 2, 7, 7, CCT.ic, 1); }); R(g, '#ffe27a', 7, 5, 3, 3); R(g, '#fff6d0', 8, 4, 1, 3); R(g, '#ffffff', 6, 3, 1, 2); yeTag(g, 6, 16); },
  // 合獸門：繃在架上的皮，按了一枚掌印
  heshou(g) { ccSh(g, 0, 21, 16); ccL(g, (q) => { ddLeg(q, 1, 1, 21, DDT.wb); ddLeg(q, 13, 1, 21, DDT.wb); ccLog(q, 0, 2, 16, 2, DDT.wb); ccLog(q, 0, 18, 16, 2, DDT.wb); }); ccL(g, (q) => { ddPot(q, 8, 5, [8, 10, 9, 8, 8, 8, 9, 10, 10, 9, 8, 6], ramp('#b88458')); });
    for (const [x, y, w, h] of [[6, 11, 4, 3], [5, 8, 1, 2], [7, 7, 1, 3], [9, 7, 1, 3], [11, 9, 1, 2]]) R(g, '#8a2a20', x, y, w, h); yeTag(g, 10, 15); },
  // 飲霧宗：蒲團，上頭浮一縷紅霧
  yinwu(g, f) { ccSh(g, 1, 20, 14); ccL(g, (q) => { ddBall(q, 8, 18, 7.5, 4, DDT.st); ddBall(q, 8, 16.5, 5.5, 2.6, ramp('#a03a4a')); }); for (const [x, y] of [[3, 17], [12, 17], [7, 20]]) R(g, DDT.st[1], x, y, 2, 1);
    for (let i = 0; i < 5; i++) R(g, i % 2 ? '#e86a7a' : '#ff9aa4', 7 + Math.round(Math.sin(i * 1.3 + f * 1.6) * 2), 13 - i * 2, 2, 2); yeTag(g, 10, 17); },
  // 黑水盟：你的貨箱，箱上一盞蓋著罩的燈
  hs(g, f) { ccSh(g, 1, 21, 14); ddWood(g, 2, 11, 12, DDT.gl); ddLantern(g, 5, 3, 6, 7, ramp('#2a8a94'), f); R(g, '#5ec8d0', 9, 14, 4, 1); R(g, '#5ec8d0', 9, 19, 4, 1); yeTag(g, 9, 14); }
};
defObj(O.YE_KEEP, 16, 24, YE_KEEP_V.length, 2, Object.assign((g, v, f) => YE_DRAW[YE_KEEP_V[v]](g, f), { ms: 520 }));
