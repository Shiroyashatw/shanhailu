'use strict';
/* V2-8P 外區鎮上動靜的擺設（stir3b.js 用）：秤、皮捆、塌下的布棚、麻雀、賴著不走的駱駝、陷住的車、雪堆與雪人、帳冊、散落的紙與魚、
 * 貓、墨漬、霧燈、斷掉的燈籠繩、香料罐、獅頭、銅鏡、花炮箱……。畫法接在 art_land2.js（cc…）與 art_prop2.js（dd…）後面，光從左上。物件編號 8860–8896。 */
Object.assign(O, { XP_SCALE: 8860, XP_PELT: 8861, XP_AWN: 8862, XP_SPAR: 8863, XP_CAMEL: 8864, XP_CART: 8865, XP_PACK: 8866, XP_DRIFT: 8867, XP_SMAN: 8868, XP_HOLE: 8869,
  XP_ICE: 8870, XP_BOOK: 8871, XP_FISH: 8872, XP_PAPER: 8873, XP_STAND: 8874, XP_CAT: 8875, XP_INK: 8876, XP_LAMP: 8877, XP_NOTE: 8878, XP_BASK: 8879,
  XP_ROPE: 8880, XP_LAN: 8881, XP_PEP: 8882, XP_GONG: 8883, XP_LION: 8884, XP_DRIP: 8885, XP_MIRR: 8886, XP_FBOX: 8887, XP_BOX: 8888, XP_MUD: 8889,
  XP_SEAL: 8890, XP_JAR: 8891, XP_BELL: 8892, XP_GRAIN: 8893, XP_CLOTH: 8894, XP_GLOVE: 8895, XP_TEA: 8896 });
const XP_OBJ = Object.keys(O).filter(k => /^XP_/.test(k)).map(k => O[k]);
const XP_W32 = [O.XP_AWN, O.XP_CAMEL, O.XP_CART, O.XP_DRIFT, O.XP_ROPE];
// 會發光的：'v' 點亮了（樣子 1）才算
const XP_LIT = { [O.XP_LAMP]: 'v', [O.XP_LAN]: 1 };
(function () {
  const d = (id, n, b, t, mini) => { ODEF[id] = { n, b: !!b, s: false, l: 0, t, mini }; };
  d(O.XP_SCALE, '攤上的秤', 1, '一桿秤掛在木架上，秤盤擦得發亮。', '#d8a848'); d(O.XP_PELT, '淋濕的皮捆', 0, '一捆剛硝好的皮，再淋就硬了。', '#b88a5a');
  d(O.XP_AWN, '塌下的布棚', 1, '桿子斷了一根，布棚整片蓋在攤子上。', '#d8bc78'); d(O.XP_SPAR, '麻雀', 0, '圓滾滾的麻雀，低頭啄得正高興。', '#9a6844');
  d(O.XP_CAMEL, '賴著的駱駝', 1, '牠跪在路中間嚼草，眼皮都不抬。', '#c89a62'); d(O.XP_CART, '走不動的車', 1, '輪子卡住了，貨還在車上。', '#8a5c34');
  d(O.XP_PACK, '收到一半的攤', 1, '布攤開著，貨還沒捆。', '#a85a6a'); d(O.XP_DRIFT, '滑下來的雪', 1, '棚頂的雪整片滑下來，堵在市口。', '#eef3f6');
  d(O.XP_SMAN, '雪人', 1, '兩顆炭當眼睛，頭上扣著一只破碗。', '#eef3f6'); d(O.XP_HOLE, '踩亂的雪窩', 1, '雪被踩得亂七八糟，底下好像埋著東西。', '#dfe8ee');
  d(O.XP_ICE, '凍住的水管', 1, '竹水管外頭結了一大坨冰。', '#9ccbe0'); d(O.XP_BOOK, '小桌', 1, '桌上攤著一本冊子。', '#e8dcc0');
  d(O.XP_FISH, '滑走的凍魚', 0, '凍得硬梆梆，一碰就溜出去。', '#8fb4c8'); d(O.XP_PAPER, '吹散的紙', 0, '白淨的桑皮紙，翻了個身。', '#f0e8d0');
  d(O.XP_STAND, '說書桌', 1, '一張小桌，一塊醒木，一把扇子。', '#a8382c'); d(O.XP_CAT, '等魚的貓', 1, '尾巴一下一下拍著地，眼睛只看著乾貨。', '#e08a3c');
  d(O.XP_INK, '一灘墨', 0, '墨潑了一地，還沒乾。', '#3a3448'); d(O.XP_LAMP, '霧燈', 1, '插在地上的長桿燈，起霧時給人認路。', '#e8b84a');
  d(O.XP_NOTE, '糊掉的榜文', 1, '雨把字泡開了，只看得清半句。', '#e8dcc0'); d(O.XP_BASK, '翻倒的茶簍', 1, '茶葉撒了半條街，香倒是很香。', '#5a9a52');
  d(O.XP_ROPE, '斷掉的燈籠繩', 1, '繩子斷在中間，兩頭垂在地上。', '#b0402e'); d(O.XP_LAN, '掉下來的燈籠', 0, '燭火還亮著，滾到腳邊。', '#e8662a');
  d(O.XP_PEP, '開著蓋的香料罐', 1, '蓋子掀了，紅粉還在往外飄。', '#d8482e'); d(O.XP_GONG, '新打的大銅鑼', 1, '一人高的架子掛著一面鑼，亮得照人。', '#d8a848');
  d(O.XP_LION, '破了的獅頭', 1, '鬃毛掉了一撮，左邊耳朵垂著。', '#e0503a'); d(O.XP_DRIP, '漏雨的地方', 0, '棚頂漏下來的水，滴滴答答。', '#8fb4d8');
  d(O.XP_MIRR, '晃眼的銅鏡', 1, '半人高的銅鏡，把日頭整個折到街上。', '#f0d070'); d(O.XP_FBOX, '花炮箱', 1, '貼著紅紙的木箱，裡頭是今晚要放的花。', '#c8402e');
  d(O.XP_BOX, '點貨的箱子', 1, '釘好的貨箱，角上貼著紅條。', '#a87446'); d(O.XP_MUD, '泥坑', 0, '車輪壓出來的坑，一腳下去沒到腳踝。', '#6e543c');
  d(O.XP_SEAL, '行商的貨', 1, '一綑綁得結實的貨。', '#7a6a4a'); d(O.XP_JAR, '酒罈', 1, '封泥一模一樣的酒罈。', '#b86238');
  d(O.XP_BELL, '路口的銅鐘', 1, '關口的老銅鐘，霧天敲給趕路的聽。', '#c8983c'); d(O.XP_GRAIN, '撒出來的糧', 0, '袋子破了個口，一路撒過來。', '#e8c86a');
  d(O.XP_CLOTH, '潑到墨的白布', 1, '曬著的白布濺滿了墨點。', '#e8e4dc'); d(O.XP_GLOVE, '皮手套小攤', 1, '一塊布上排著幾雙皮手套，針腳很密。', '#b5804f');
  d(O.XP_TEA, '茶桶', 1, '一桶熱茶，旁邊疊著碗。', '#8a5c34');
})();
function buildXpSprites() {
  const W2 = (id, h, v, f, fn) => { defObj(id, 32, h, v, f, fn); OBJSPR[id].ox = 0; }, ms = (fn, n) => { fn.ms = n; return fn; };
  const SN = ramp('#dfe8ee'), PEL = [ramp('#b88a5a'), ramp('#e0d0b0'), ramp('#8a8a94')], CAM = ramp('#d0a468'), FUR = [ramp('#e89a48'), ramp('#6a6478'), ramp('#e8e0d0')], WH = ramp('#efe8d8');
  const wheel = (g, x, y, r) => { ccL(g, (q) => { ddBall(q, x, y, r, r, CCT.dk); ddBall(q, x, y, r - 1.6, r - 1.6, CCT.wd); }); R(g, CCT.dk[1], x - r + 2 | 0, y - .5 | 0, r * 2 - 4, 1); R(g, CCT.dk[1], x - .5 | 0, y - r + 2 | 0, 1, r * 2 - 4); R(g, CCT.ir[4], x - 1 | 0, y - 1 | 0, 2, 2); };

  defObj(O.XP_SCALE, 16, 28, 3, 2, ms((g, v, f) => { const T = [DDT.lq, DDT.bl, DDT.gn][v]; ccSh(g, 1, 25, 14);
    ccL(g, (q) => { ddBox(q, 1, 17, 14, 9, CCT.wd); R(q, T[2], 1, 19, 14, 5); R(q, T[4], 1, 19, 14, 1); for (let i = 1; i < 15; i += 4) R(q, T[1], i, 23, 2, 2); });
    ccL(g, (q) => { ddLeg(q, 7, 4, 13, CCT.dk); ddBall(q, 8, 3, 2, 2, DDT.br); });
    const s = f ? 1 : 0; ccL(g, (q) => { ccLog(q, 1, 6, 14, 2, DDT.br); }); for (const [x, y] of [[2, 11 + s], [12, 12 - s]]) { R(g, CCT.cl[2], x, 8, 1, y - 8); R(g, CCT.cl[2], x + 2, 8, 1, y - 8); ccL(g, (q) => { ddPot(q, x + 1.5, y, [5, 3], DDT.br); }); }
    R(g, '#f6f8fa', 1, 10 + s, 3, 1); }, 620));
  defObj(O.XP_PELT, 16, 14, 3, 1, (g, v) => { const T = PEL[v]; ccSh(g, 1, 11, 14); ccL(g, (q) => { ccLog(q, 1, 4, 14, 8, T); ddBall(q, 13, 8, 3, 4, T); }); R(g, T[1], 12, 7, 2, 2); for (const x of [4, 9]) { R(g, DDT.lq[2], x, 4, 1, 8); R(g, DDT.lq[4], x, 5, 1, 1); } R(g, '#bfe0f0', 6, 5, 1, 2); R(g, '#bfe0f0', 2, 8, 1, 1); });
  W2(O.XP_AWN, 30, 1, 1, (g) => { ccSh(g, 1, 27, 30); ccL(g, (q) => { ddBox(q, 5, 16, 20, 11, CCT.wd); });
    ccL(g, (q) => { for (let i = 0; i < 18; i++) R(q, CCT.wd[i & 3 ? 3 : 2], 24 - (i * .35 | 0), 2 + i, 2, 1); });
    ccL(g, (q) => { for (let i = 0; i < 30; i++) { const t = i / 29, y = Math.round(20 - Math.sin(t * 2.6) * 12 + t * 4), C = (i / 5 | 0) & 1 ? DDT.lq : WH, h = 8 + ((i * 7) % 5 > 2 ? 1 : 0); R(q, C[2], 1 + i, y, 1, h); R(q, C[4], 1 + i, y, 1, 1); R(q, C[3], 1 + i, y + 1, 1, 2); R(q, C[1], 1 + i, y + h - 1, 1, 1); } }); });
  defObj(O.XP_SPAR, 16, 12, 2, 2, ms((g, v, f) => { const T = CCT.wd, x = v ? 9 : 7, y = 6; ccSh(g, 3, 9, 9); ccL(g, (q) => { ddBall(q, x, y, 3.8, 3.4, T); ddBall(q, x + (v ? -3 : 3), y - 2 + (f ? 3 : 0), 2.4, 2.2, T); R(q, T[1], v ? x + 3 : x - 5, y - 1, 3, 2); });
    const hx = x + (v ? -3 : 3), hy = y - 2 + (f ? 3 : 0); R(g, WH[4], x - 1, y + 1, 3, 2); R(g, OUT, hx + (v ? -1 : 0), hy - 1, 1, 1); R(g, DDT.yl[2], v ? hx - 4 : hx + 2, hy, 2, 1); }, 300));
  W2(O.XP_CAMEL, 34, 1, 2, ms((g, v, f) => { ccSh(g, 1, 31, 30);
    ccL(g, (q) => { ddBall(q, 18, 24, 12, 7.5, CAM); ddBall(q, 14, 16, 4.5, 5, CAM); ddBall(q, 22, 16, 4.5, 5, CAM); ddBox(q, 7, 28, 8, 3, CAM); ddBox(q, 20, 28, 8, 3, CAM); R(q, CAM[1], 29, 22, 2, 6); });
    ccL(g, (q) => { ddBox(q, 3, 10, 5, 16, CAM); ddBall(q, 6, 8, 5.5, 4.6, CAM); ddBall(q, 2.8, 10, 2.8, 2.6, CAM); R(q, CAM[1], 8, 3, 2, 2); R(q, CAM[3], 5, 3, 2, 2); });
    ccL(g, (q) => { ddBox(q, 14, 15, 9, 9, DDT.lq); R(q, DDT.yl[3], 14, 17, 9, 1); R(q, DDT.yl[3], 14, 22, 9, 1); });
    R(g, OUT, 4, 7, 3, 1); R(g, CAM[4], 4, 6, 3, 1); R(g, OUT, 1, 10, 1, 1); R(g, OUT, 1 + f, 12, 3, 1); R(g, DDT.gn[3], f ? 0 : -1, 12, 2, 1); R(g, DDT.lq[3], 3, 15, 5, 2); R(g, DDT.br[4], 5, 17, 2, 2); }, 520));
  // 車：0 炭、1 熟果、2 貨箱、3 斷了軸
  W2(O.XP_CART, 34, 4, 1, (g, v) => { ccSh(g, 1, 31, 30); const t = v === 3 ? 3 : 0;
    const top = [() => { for (const [x, y] of [[8, 10], [15, 8], [22, 10], [11, 13], [19, 13], [26, 13], [5, 14]]) ccL(g, (q) => ddBall(q, x, y, 4, 3.6, XC_COAL)); },
      () => { for (const [x, y, T] of [[7, 12, DDT.og], [14, 9, DDT.yl], [21, 11, DDT.og], [11, 14, DDT.lq], [18, 14, DDT.yl], [25, 13, DDT.gn], [4, 15, DDT.yl]]) { ccL(g, (q) => ddBall(q, x, y, 3.6, 3.4, T)); R(g, DDT.lf[2], x, y - 4, 2, 1); } for (const [x, y] of [[8, 13], [19, 15], [15, 10]]) R(g, '#7a4a2a', x, y, 2, 1); },
      () => { for (const [x, y, T] of [[4, 8, CCT.wd], [15, 9, DDT.wh], [9, 2, DDT.wb]]) ccL(g, (q) => { ddBox(q, x, y, 11, 9, T); R(q, T[1], x + 1, y + 4, 9, 1); R(q, '#d0402e', x + 7, y + 1, 2, 4); }); },
      () => { ccL(g, (q) => { ddSack(q, 10, 18, 10, 9, DDT.sk, 1); ddSack(q, 20, 19, 10, 9, DDT.sk); }); }][v]; top();
    ccL(g, (q) => { ccPlank(q, 2, 16 + t, 27, 7, CCT.wd, 6, 3); R(q, CCT.wd[4], 2, 16 + t, 27, 1); ccLog(q, 26, 18 + t, 6, 2, CCT.dk); });
    if (v === 3) { wheel(g, 8, 27, 5); ccL(g, (q) => { ddPot(q, 23, 28, [8, 12, 12, 8], CCT.dk); }); R(g, CCT.wd[3], 19, 29, 8, 1); R(g, CCT.wd[4], 15, 25, 4, 1); R(g, CCT.wd[2], 16, 26, 3, 1); } else { wheel(g, 8, 26, 5.5); wheel(g, 22, 26, 5.5); }
    if (v === 0) { ccL(g, (q) => { ddBall(q, 7, 32, 7, 4, SN); ddBall(q, 23, 32, 8, 4.4, SN); q.clearRect(0, 33, 32, 1); }, SN[1]); }
    if (v === 1) for (const [x, c] of [[1, DDT.og], [29, DDT.lq]]) ccL(g, (q) => ddBall(q, x + 1, 30, 2, 2, c)); });
  defObj(O.XP_PACK, 16, 20, 2, 1, (g, v) => { const T = DDT.pk; ccSh(g, 0, 17, 16);
    if (v) { ccL(g, (q) => { ddBall(q, 8, 12, 7, 6, T); ddBall(q, 6, 4, 2.6, 2, T); ddBall(q, 10, 4, 2.6, 2, T); R(q, T[1], 7, 5, 2, 2); }); for (const [x, y] of [[4, 10], [9, 12], [6, 14], [11, 9]]) R(g, WH[4], x, y, 1, 1); return; }
    ccL(g, (q) => { ddBox(q, 0, 11, 16, 7, T, 2); }); ccL(g, (q) => { ddJar(q, 2, 7, DDT.bl); ddBox(q, 6, 6, 5, 6, DDT.yl); ddBall(q, 13, 10, 2, 2.4, DDT.gn); }); for (const x of [2, 6, 10, 13]) R(g, WH[4], x, 15, 1, 1); });
  W2(O.XP_DRIFT, 24, 1, 1, (g) => { ccSh(g, 1, 21, 30); ccL(g, (q) => { ddBall(q, 8, 17, 8, 8, SN); ddBall(q, 23, 17, 8.5, 9, SN); ddBall(q, 15, 12, 9, 9, SN); q.clearRect(0, 22, 32, 2); }, SN[0]); R(g, '#fff', 10, 6, 5, 1); R(g, '#fff', 19, 10, 3, 1);
    ccL(g, (q) => { for (let i = 0; i < 9; i++) R(q, CCT.wd[3], 25 - (i >> 1), 1 + i, 2, 1); ddBox(q, 18, 9, 6, 6, CCT.wd); }); });
  defObj(O.XP_SMAN, 16, 28, 1, 1, (g) => { ccSh(g, 1, 25, 14); ccL(g, (q) => { ddBall(q, 8, 20, 7, 6, SN); ddBall(q, 8, 11, 5.2, 5, SN); }, SN[0]); ccL(g, (q) => { ddPot(q, 8, 3, [4, 8, 10, 10], DDT.bl); }); for (const x of [5, 9]) R(g, OUT, x, 10, 2, 2); ccL(g, (q) => R(q, DDT.og[2], 7, 13, 3, 1)); R(g, '#e89aa0', 4, 13, 1, 1); R(g, '#e89aa0', 11, 13, 1, 1); ccL(g, (q) => { R(q, DDT.lq[2], 4, 15, 9, 2); R(q, DDT.lq[3], 10, 17, 2, 4); }); });
  defObj(O.XP_HOLE, 16, 14, 1, 1, (g) => { ccSh(g, 1, 11, 14); ccL(g, (q) => { ddBall(q, 8, 8, 7.5, 5, SN); q.clearRect(0, 13, 16, 1); }, SN[0]); ccL(g, (q) => ddBall(q, 8, 7, 3.6, 2, SN), SN[1]); R(g, SN[0], 6, 7, 4, 1); for (const [x, y] of [[2, 9], [12, 10]]) { R(g, SN[0], x, y, 2, 1); R(g, SN[0], x + 1, y + 1, 1, 1); } });
  defObj(O.XP_ICE, 16, 24, 1, 1, (g) => { ccSh(g, 1, 21, 14); ccL(g, (q) => { for (const x of [0, 6, 12]) ddBox(q, x, 4, 7, 4, DDT.gn, 0); ddLeg(q, 7, 8, 13, CCT.wd); }); ccL(g, (q) => { ddBall(q, 8, 8, 6.5, 6, CCT.ic); ddPot(q, 8, 12, [11, 10, 9, 8, 6, 5, 4, 2], CCT.ic); R(q, CCT.ic[3], 3, 12, 1, 6); R(q, CCT.ic[3], 12, 12, 1, 5); }); R(g, '#f4fcff', 5, 5, 3, 1); R(g, '#f4fcff', 4, 6, 1, 3); R(g, '#f4fcff', 9, 11, 1, 2); });
  // 小桌上的冊子：0 帳冊、1 孤本、2 通關文書
  defObj(O.XP_BOOK, 16, 22, 3, 1, (g, v) => { ccSh(g, 1, 19, 14); ccL(g, (q) => { ddLeg(q, 2, 13, 7, DDT.wb); ddLeg(q, 12, 13, 7, DDT.wb); ddTop(q, 0, 9, 16, 6, DDT.wb); });
    if (v === 1) { ccL(g, (q) => { ddBox(q, 3, 4, 10, 8, DDT.nb); R(q, WH[4], 5, 5, 3, 6); R(q, WH[2], 13, 5, 1, 7); }); R(g, OUT, 6, 6, 1, 1); R(g, OUT, 6, 8, 1, 2); R(g, DDT.yl[3], 10, 5, 1, 6); return; }
    ccL(g, (q) => { ddPaper(q, 2, 5, 6, 7, 0, WH); ddPaper(q, 8, 5, 6, 7, 1, WH); }); if (v === 2) ccL(g, (q) => { ddBall(q, 13, 5, 2, 2, DDT.lq); }); else { R(g, DDT.br[2], 13, 3, 1, 6); R(g, OUT, 13, 9, 1, 2); } });
  defObj(O.XP_FISH, 16, 12, 2, 1, (g, v) => { const T = XC_ICEF, m = v ? (x, w) => 16 - x - w : (x) => x; ccSh(g, 2, 9, 12); ccL(g, (q) => { ddBall(q, v ? 9 : 7, 6, 5.6, 3.2, T); for (const [x, y, h] of [[12, 3, 7], [13, 2, 9]]) R(q, T[2], m(x, 1), y, 1, h); R(q, T[3], 7, 2, 3, 1); }); R(g, OUT, m(3, 1), 5, 1, 1); R(g, '#f4fafd', m(5, 4), 4, 4, 1); R(g, T[4], m(6, 2), 7, 2, 1); });
  defObj(O.XP_PAPER, 16, 12, 3, 2, ms((g, v, f) => { const s = f ? 1 : 0; ccSh(g, 2, 9, 12); ccL(g, (q) => { for (let j = 0; j < 7; j++) { const o = Math.round(Math.sin((j + v * 2) * .8) * 1.2) + (j < 3 ? s : 0); R(q, WH[j < 1 ? 4 : j > 5 ? 2 : 4], 3 + o, 2 + j, 10, 1); R(q, WH[2], 12 + o, 2 + j, 1, 1); } R(q, WH[3], v === 1 ? 3 : 10, 2 - s, 3, 2); }); R(g, '#c8b898', 5, 4, 5, 1); R(g, '#c8b898', 5, 6, 4, 1); }, 460));
  defObj(O.XP_STAND, 16, 24, 1, 1, (g) => { ccSh(g, 0, 21, 16); ccL(g, (q) => { ddBox(q, 1, 10, 14, 12, DDT.lq); R(q, DDT.yl[3], 1, 13, 14, 1); for (const x of [2, 6, 10, 13]) R(q, DDT.yl[2], x, 21, 1, 1); ddTop(q, 0, 7, 16, 5, DDT.wb); }); ccL(g, (q) => { ddBox(q, 3, 5, 4, 3, CCT.dk); }); ccL(g, (q) => { for (let i = 0; i < 6; i++) R(q, WH[i & 1 ? 3 : 4], 9 + i, 3 + Math.abs(i - 3), 1, 6 - Math.abs(i - 3)); }); xcGlyph(g, 1, 4, 14, DDT.yl[4]); });
  defObj(O.XP_CAT, 16, 20, 3, 2, ms((g, v, f) => { const T = FUR[v]; ccSh(g, 2, 17, 12); ccL(g, (q) => { for (let i = 0; i < 6; i++) R(q, T[2], 12 + (i > 3 ? (f ? 2 : 0) : 1), 16 - i, 2, 1); ddPot(q, 7.5, 9, [7, 8, 9, 10, 10, 11, 11, 11, 10], T); });
    ccL(g, (q) => { ddBall(q, 7.5, 6, 5.6, 4.6, T); for (const x of [2, 10]) { R(q, T[2], x, 1, 3, 2); R(q, T[2], x + 1, 0, 1, 1); } }); for (const x of [3, 11]) R(g, '#f0a0a8', x, 2, 1, 1); for (const x of [4, 9]) { R(g, OUT, x, 5, 2, 2); R(g, '#fff', x, 5, 1, 1); } R(g, '#e87a80', 7, 8, 1, 1); R(g, WH[4], 6, 12, 3, 4); if (v !== 2) for (const y of [2, 3]) R(g, T[0], 6, y, 1, 1), R(g, T[0], 8, y, 1, 1); else R(g, FUR[0][2], 9, 2, 3, 2); }, 560));
  defObj(O.XP_INK, 16, 14, 2, 1, (g, v) => { const T = ramp('#3f3a56'); ddBall(g, 8, 7, 7, 4.6, T); ddBall(g, v ? 3 : 13, 10, 2.6, 2, T); ddBall(g, v ? 13 : 2.5, 3, 1.8, 1.4, T); R(g, '#8a86b0', 5, 5, 4, 1); R(g, '#8a86b0', 4, 6, 1, 1); });
  // 霧燈：0 沒點、1 點了
  defObj(O.XP_LAMP, 16, 40, 2, 4, ms((g, v, f) => { ccSh(g, 4, 37, 8); ccL(g, (q) => { ddLeg(q, 7, 6, 31, CCT.wd); ddPot(q, 8, 34, [4, 6, 8], CCT.st); ccLog(q, 4, 5, 9, 2, CCT.wd); }); if (v) return ddLantern(g, 8, 9, 10, 11, DDT.og, f); ccL(g, (q) => { ddBall(q, 8, 14.5, 5, 5.5, CCT.st2); R(q, DDT.br[2], 6, 8, 5, 1); R(q, DDT.br[1], 6, 20, 5, 1); }); R(g, CCT.st2[0], 7, 12, 2, 5); }, 300));
  defObj(O.XP_NOTE, 16, 30, 1, 1, (g) => { ccSh(g, 1, 27, 14); ccL(g, (q) => { for (const x of [2, 12]) ddLeg(q, x, 6, 22, CCT.wd); ddBox(q, 0, 6, 16, 15, CCT.wd); }); ccL(g, (q) => ddBox(q, 0, 3, 16, 3, DDT.lq)); ccL(g, (q) => { R(q, WH[4], 3, 8, 10, 11); R(q, WH[2], 12, 9, 1, 10); R(q, WH[3], 11, 18, 2, 2); }); for (const y of [9, 11]) R(g, '#6a6478', 4, y, 7, 1); for (const [x, y, w, h] of [[4, 13, 3, 3], [8, 13, 3, 4], [6, 15, 3, 3]]) R(g, '#9a94a8', x, y, w, h); R(g, '#6a6478', 5, 16, 1, 3); R(g, '#d0402e', 10, 17, 2, 2); });
  defObj(O.XP_BASK, 16, 18, 2, 1, (g, v) => { ccSh(g, 0, 15, 16); ccL(g, (q) => { ddWeave(q, v ? 0 : 5, 4, 11, 10, DDT.st, 3); ddBall(q, v ? 11 : 5, 9, 2.6, 5, DDT.st); }); ddBall(g, v ? 11 : 5, 9, 1.6, 3.8, ramp('#4a3a2a')); ccL(g, (q) => { ddBall(q, v ? 13 : 3, 14, 3, 2, DDT.lf); }); for (let i = 0; i < 6; i++) R(g, DDT.lf[i & 1 ? 3 : 1], (v ? 9 : 0) + (i * 5) % 7, 13 + (i % 4), 2, 1); });
  W2(O.XP_ROPE, 40, 1, 2, ms((g, v, f) => { for (const x of [0, 26]) ccSh(g, x, 37, 6); ccL(g, (q) => { for (const x of [1, 28]) { ccCyl(q, x, 4, 3, 34, DDT.lf); for (const y of [12, 21, 30]) R(q, DDT.lf[0], x, y, 3, 1); ddBall(q, x + 1.5, 4, 2.4, 2, DDT.lq); } });
    const s = f ? 1 : 0; for (let i = 0; i < 26; i++) { R(g, DDT.lq[i & 1 ? 3 : 2], 4 + (i * .28 | 0) + (i > 18 ? s : 0), 6 + i, 1, 1); R(g, DDT.lq[i & 1 ? 3 : 2], 27 - (i * .24 | 0) - (i > 18 ? s : 0), 6 + i, 1, 1); } ddLantern(g, 9, 22, 7, 7, DDT.lq, 0); R(g, DDT.lq[4], 11, 33, 5, 1); R(g, DDT.lq[2], 15, 34, 4, 1); }, 480));
  defObj(O.XP_LAN, 16, 16, 2, 2, ms((g, v, f) => { ccSh(g, 2, 13, 12); ccL(g, (q) => { ddBall(q, 8, 8, 6, 5, v ? DDT.og : DDT.lq); R(q, DDT.br[3], v ? 13 : 1, 6, 2, 4); R(q, DDT.br[2], v ? 1 : 13, 6, 2, 4); }); R(g, f ? '#ffe8a0' : '#ffd070', 5, 7, 6, 3); R(g, '#fff6d0', 7, 7, 2, 2); }, 360));
  // 香料罐：0 開著（紅粉往上飄）、1 蓋好了
  defObj(O.XP_PEP, 16, 26, 2, 4, ms((g, v, f) => { ccSh(g, 2, 23, 12); ccL(g, (q) => { ddPot(q, 8, 11, [8, 10, 12, 13, 13, 13, 13, 12, 12, 10, 8], DDT.po); R(q, WH[3], 5, 15, 6, 5); }); R(g, '#d0402e', 6, 16, 4, 3); if (v) return ccL(g, (q) => { ddBox(q, 3, 8, 11, 3, WH); ddBall(q, 8, 7, 1.8, 1.8, DDT.lq); });
    ccL(g, (q) => { ddBall(q, 8, 10, 4.5, 2.4, ramp('#d8482e')); ddBox(q, 0, 21, 6, 2, WH); }); for (let i = 0; i < 5; i++) { const t = ((i + f / 4) / 5); R(g, i & 1 ? '#f0805a' : '#e0563a', 5 + ((i * 5 + f) % 7), Math.round(8 - t * 8), 2, 2); } }, 260));
  defObj(O.XP_GONG, 16, 30, 1, 2, ms((g, v, f) => { ccSh(g, 0, 27, 16); ccL(g, (q) => { for (const x of [0, 14]) ddLeg(q, x, 3, 25, DDT.lq); ccLog(q, 0, 2, 16, 2, DDT.lq); }); for (const x of [5, 10]) R(g, DDT.lq[3], x, 5, 1, 4); ccL(g, (q) => { ddBall(q, 8, 15, 6.2, 6.6, DDT.br); }); ddBall(g, 8, 15, 2.4, 2.6, DDT.yl); R(g, '#fff6d0', f ? 5 : 4, f ? 10 : 11, 2, 2); }, 700));
  defObj(O.XP_LION, 16, 26, 1, 2, ms((g, v, f) => { ccSh(g, 0, 23, 16); ccL(g, (q) => { ddBall(q, 8, 14, 8, 8.5, DDT.lq); for (let i = 0; i < 9; i++) { const a = i / 8 * Math.PI; ddBall(q, 8 - Math.cos(a) * 6.6, 12 - Math.sin(a) * 7, 2, 2, i & 1 ? WH : DDT.yl); } }); ccL(g, (q) => { ddBox(q, 3, 17, 10, 5, DDT.yl, 2); }); R(g, '#7a1a22', 4, 19, 8, 2); for (const x of [5, 8, 10]) R(g, '#fff', x, 19, 1, 1); for (const x of [2, 9]) { ccL(g, (q) => ddBall(q, x + 2.5, 11.5, 2.6, 2.8, WH)); R(g, OUT, x + 2, f && x === 2 ? 12 : 11, 2, 2); } ccL(g, (q) => { ddBall(q, 8, 15.5, 2, 1.6, DDT.gn); ddBall(q, 13.5, 6, 1.8, 2, DDT.lq); R(q, DDT.lq[2], 0, 12, 2, 5); }); R(g, WH[4], 6, 8, 1, 3); }, 900));
  // 漏雨：0 一灘水、1 接了桶
  defObj(O.XP_DRIP, 16, 18, 2, 4, ms((g, v, f) => { if (v) { ccSh(g, 2, 15, 12); ccL(g, (q) => { ddPot(q, 8, 6, [12, 12, 12, 11, 11, 11, 10, 10, 9], CCT.wd); ddHoop(q, 2, 9, 12); }); R(g, '#8fc4e8', 3, 7, 10, 1); } else { ddBall(g, 8, 13, 7, 3, ramp('#7aa8cc')); R(g, '#d8f0fc', 4 + f, 12, 4, 1); }
    R(g, '#d8f0fc', 8, f * 2, 1, 3); if (f === 3) { R(g, '#fff', 5, v ? 5 : 11, 1, 1); R(g, '#fff', 11, v ? 5 : 11, 1, 1); } }, 200));
  // 銅鏡：0 朝左、1 朝前、2 朝右（亮的那一邊就是照出去的方向）、3 蓋上布
  defObj(O.XP_MIRR, 16, 32, 4, 2, ms((g, v, f) => { ccSh(g, 1, 29, 14); ccL(g, (q) => { ddLeg(q, 7, 20, 9, DDT.lq); ddBox(q, 2, 27, 12, 3, DDT.lq); }); ccL(g, (q) => { ddBall(q, 8, 11, 8, 9, DDT.br); }); if (v === 3) return ccL(g, (q) => { ddQuilt(q, 1, 3, 14, 17, DDT.bl, [[3, 5], [8, 11]]); });
    ddBall(g, 8, 11, 5.8, 6.8, ramp('#f0d890')); const x = [3, 6, 9][v]; for (let j = 0; j < 9; j++) R(g, '#fffbe8', x + (j < 2 || j > 6 ? 1 : 0), 7 + j, 3, 1); if (f) for (const [a, b] of [[x + 1, 4], [x + 1, 17], [x - 1, 11], [x + 4, 11]]) R(g, '#fff', a, b, 1, 1); }, 340));
  defObj(O.XP_FBOX, 16, 22, 3, 1, (g, v) => { ccSh(g, 0, 19, 16); for (const [x, T] of [[2, DDT.lq], [6, DDT.yl], [10, [DDT.gn, DDT.bl, DDT.pu][v]]]) ccL(g, (q) => { ddBox(q, x, 2, 4, 9, T); R(q, WH[3], x + 1, 0, 1, 2); }); ccL(g, (q) => { ccPlank(q, 0, 8, 16, 12, CCT.wd, 5, 4 + v); R(q, CCT.wd[4], 0, 8, 16, 1); ddBox(q, 4, 11, 8, 7, DDT.lq); }); xcGlyph(g, 1, 4, 11, DDT.yl[4]); });
  defObj(O.XP_BOX, 16, 20, 2, 1, (g, v) => { const T = v ? DDT.wh : CCT.wd; ccSh(g, 0, 17, 16); ccL(g, (q) => { ddBox(q, 1, 3, 14, 15, T); R(q, T[4], 1, 3, 14, 4); R(q, T[3], 2, 4, 12, 2); for (const x of [1, 13]) R(q, T[1], x, 8, 2, 9); }); R(g, T[0], 3, 12, 10, 1); ccL(g, (q) => { R(q, '#d0402e', 6, 3, 4, 8); R(q, '#f07a5a', 6, 3, 1, 8); }); R(g, WH[4], 7, 5, 2, 1); R(g, WH[4], 7, 8, 2, 1); });
  // 泥坑：0 泥、1 鋪了板
  defObj(O.XP_MUD, 16, 14, 2, 1, (g, v) => { const T = ramp('#7a5a40'); ddBall(g, 8, 7, 8, 5.6, T); ddBall(g, 8, 7.5, 5.4, 3.4, ramp('#5e4632')); R(g, '#b8d0dc', 5, 6, 4, 1); R(g, '#b8d0dc', 8, 9, 2, 1); if (v) for (const y of [2, 6, 10]) ccL(g, (q) => { ccLog(q, 1, y, 14, 3, CCT.wd); }); });
  // 行商的貨：0 沒貼紅條、1 貼了紅條（已經繳過）、2 只剩半截紅條
  defObj(O.XP_SEAL, 16, 20, 3, 1, (g, v) => { ccSh(g, 0, 17, 16); ccL(g, (q) => { ddSack(q, 5, 18, 10, 11, DDT.sk); ddSack(q, 11, 18, 9, 9, ramp('#a89878')); }); ccL(g, (q) => { ddBox(q, 4, 2, 9, 7, [DDT.bl, DDT.gn, DDT.pu][v]); R(q, CCT.cl[3], 8, 2, 1, 7); }); if (v) ccL(g, (q) => { R(q, '#d0402e', 3, 11, 4, v === 1 ? 6 : 3); R(q, WH[4], 4, 12, 2, 1); }); });
  defObj(O.XP_JAR, 16, 24, 3, 1, (g, v) => { ccSh(g, 1, 21, 14); ddWineJar(g, 8, 3, 13, 17, DDT.po); ccL(g, (q) => ddBox(q, 4, 9, 8, 7, DDT.lq)); const c = DDT.yl[4]; R(g, c, 6, 11 , 4, 1); if (v) R(g, c, 6, 13, 4, 1); if (v === 2) R(g, c, 6, 15, 4, 1); });
  defObj(O.XP_BELL, 16, 34, 1, 2, ms((g, v, f) => { ccSh(g, 0, 31, 16); ccL(g, (q) => { for (const x of [0, 14]) ddLeg(q, x, 5, 27, CCT.wd); ddBox(q, 0, 3, 16, 3, DDT.lq); }); const s = f ? 1 : 0; ccL(g, (q) => { R(q, CCT.ir[2], 7, 6, 2, 3); ddPot(q, 8 + s, 9, [4, 7, 8, 9, 9, 9, 10, 10, 11, 12, 12], DDT.br); }); R(g, DDT.br[0], 4 + s, 14, 9, 1); R(g, OUT, 7 + s, 20, 2, 2); }, 800));
  defObj(O.XP_GRAIN, 16, 12, 2, 1, (g, v) => { ccL(g, (q) => { ddBall(q, 8, 7, 5.5, 2.8, DDT.yl); }, DDT.yl[0]); for (let i = 0; i < 12; i++) R(g, DDT.yl[i & 1 ? 4 : 2], (i * 7 + v * 3) % 15, 2 + (i * 5) % 9, 1, 1); });
  // 白布：0 濺了墨、1 畫成了花樣
  defObj(O.XP_CLOTH, 16, 30, 2, 2, ms((g, v, f) => { ccSh(g, 0, 27, 16); ccL(g, (q) => { for (const x of [0, 14]) ddLeg(q, x, 3, 25, CCT.wd); ccLog(q, 0, 3, 16, 2, CCT.wd); }); ccL(g, (q) => { ddBox(q, 2, 5, 12, 19 + f, WH, 0); R(q, WH[2], 6, 6, 1, 17); R(q, WH[2], 11, 6, 1, 17); }); const I = '#4a4468';
    if (!v) { for (const [x, y, r] of [[5, 10, 2], [10, 15, 2.4], [6, 20, 1.6], [11, 8, 1.2]]) ddBall(g, x, y, r, r, ramp('#4a4468')); R(g, I, 10, 17, 1, 4); } else { for (const [x, y] of [[4, 8], [8, 14], [4, 19]]) ddFlower(g, x, y, I, '#d0402e'); for (let i = 0; i < 12; i++) R(g, I, 11 - (i & 3 ? 0 : 1), 8 + i, 1, 1); } }, 700));
  defObj(O.XP_GLOVE, 16, 20, 1, 1, (g) => { ccSh(g, 0, 17, 16); ccL(g, (q) => { ddBox(q, 0, 6, 16, 12, WH, 2); R(q, DDT.lq[2], 0, 16, 16, 1); });
    for (const [x, y, T] of [[1, 6, DDT.wb], [9, 6, DDT.og], [5, 12, ramp('#7a7a88')]]) ccL(g, (q) => { ddBox(q, x + 1, y, 4, 4, T); for (const i of [1, 3]) R(q, T[3], x + i, y - 2, 1, 2); R(q, T[2], x, y + 1, 1, 2); R(q, WH[4], x + 1, y + 3, 4, 1); }); });
  defObj(O.XP_TEA, 16, 24, 1, 4, ms((g, v, f) => { ddKeg(g, 21, 14, CCT.wd, CCT.ir); ccL(g, (q) => { for (const y of [6, 4]) ddBowl(q, 1, y, DDT.wt, WH[4]); }); ccWisp(g, 11, 6, f); }, 260));
}
