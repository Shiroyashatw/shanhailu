'use strict';
/* V2-9G 外區大事與區事件的擺設、圖示、地面上鋪的一層（雪堆、落灰、積水、退潮的灘面）；玩法在 evt_out.js。
 * 畫法接在 art_land2.js（cc…）與 art_prop2.js（dd…）後面，光從左上。物件編號 9400–9447。 */
Object.assign(O, { YG_DRIFT: 9400, YG_BOARD: 9401, YG_FIRE: 9402, YG_HAY: 9403, YG_PUD: 9404, YG_TEA: 9405, YG_MUSH: 9406, YG_ASH: 9407, YG_WELL: 9408, YG_GLASS: 9409,
  YG_MUG: 9410, YG_POT: 9411, YG_ORCH: 9412, YG_FLAG: 9413, YG_STALL: 9414, YG_JADE: 9415, YG_SHELL: 9416, YG_BOAT: 9417, YG_POLE: 9418,
  YG_ICE: 9419, YG_AURO: 9420, YG_ANTL: 9421, YG_FUR: 9422, YG_CRACK: 9423, YG_CRANE: 9424, YG_SILK: 9425, YG_DYE: 9426, YG_MOSS: 9427, YG_SHOOT: 9428,
  YG_HONEY: 9429, YG_BELL: 9430, YG_CANAL: 9431, YG_ROCK: 9432, YG_TARGET: 9433, YG_BOOK: 9434, YG_CROW: 9435,
  YG_SQUID: 9436, YG_NET: 9437, YG_CAT: 9438, YG_CLAP: 9439, YG_CRATE: 9440, YG_LANT: 9441,
  YG_KITE: 9442, YG_CRAB: 9443, YG_WBIRD: 9444, YG_BATH: 9445, YG_TURTLE: 9446, YG_LOGS: 9447 });
(function () {
  const d = (k, n, t, mini, b = 1, l = 0) => { ODEF[O[k]] = { n, b: !!b, s: false, l, t, mini }; };
  d('YG_DRIFT', '堵路的雪堆', '一夜堆起來的雪，插著誰留下的木鏟。', '#eef3f6'); d('YG_BOARD', '救急棚', '棚上釘著告示：缺什麼、收什麼，一條條寫著。', '#a87446');
  d('YG_FIRE', '守夜的火盆', '鐵腳火盆，夜裡有人輪著看。', '#e8662a', 1, 4); d('YG_HAY', '壓在雪下的草捆', '乾草捆埋了半截，牲口在旁邊等著。', '#d8bc78');
  d('YG_PUD', '爛泥路段', '踩下去沒到腳踝，得鋪幾塊石頭。', '#6e543c'); d('YG_TEA', '烘茶的焙籠', '竹焙籠架在小爐上，茶葉還潮著。', '#5a9a52');
  d('YG_MUSH', '雨後的菇', '一夜之間冒出來的，帽子上還有水珠。', '#d8503c', 0); d('YG_ASH', '落灰堆', '火山灰堆得像小丘，得一鏟一鏟運走。', '#8a8690');
  d('YG_WELL', '沒蓋的井', '灰一直往井裡飄，井繩都白了。', '#6a7484'); d('YG_GLASS', '灰裡的亮東西', '灰底下露出一角青綠的光。', '#5ac8b0', 0);
  d('YG_MUG', '艾草盆', '瓦盆裡塞滿乾艾草，點著了能驅瘴。', '#5a9a52'); d('YG_POT', '熬藥的大鍋', '鍋裡滾著青綠的藥湯，苦味飄了半條街。', '#a4543c', 1, 3);
  d('YG_ORCH', '夜裡開的蘭', '紫色的小花，瘴氣越濃開得越盛。', '#8a6ab0', 0); d('YG_FLAG', '風馬旗', '旗繩斷了一截，彩旗拖在地上。', '#4a78b8');
  d('YG_STALL', '要掀的棚子', '棚布被風扯得啪啪響，樁子快拔起來了。', '#b0402e'); d('YG_JADE', '風吹出來的石頭', '沙土吹走了，露出一塊潤潤的石頭。', '#dfe8d8', 0);
  d('YG_SHELL', '灘上的螺', '平常在水底的大螺，擱在濕沙上。', '#e89a80', 0); d('YG_BOAT', '擱淺的船', '水退得太快，船歪在沙上動不了。', '#9a6844');
  d('YG_POLE', '潮標', '紅白相間的木桿，看水漲到哪一格。', '#d8503c'); d('YG_ICE', '拖冰的雪橇', '一方剛鋸下來的湖冰，綁在木橇上。', '#9ccbe0');
  d('YG_AURO', '畫天光的畫架', '有人把昨夜天上的綠光畫了下來，還差一角。', '#4ad0a0'); d('YG_ANTL', '雪上的鹿角', '開春換下來的角，整整齊齊一對。', '#e8dcc0', 0);
  d('YG_FUR', '晾皮的架子', '三張皮毛並排掛著，等人來分等。', '#b88a5a'); d('YG_CRACK', '開裂的冰面', '冰上裂了幾道紋，旁邊插著黃牌子。', '#9ccbe0');
  d('YG_CRANE', '田邊的白鶴', '牠單腳站著，歪頭看你。', '#f4f4f0'); d('YG_SILK', '蠶匾', '一匾白胖的蠶，桑葉快吃光了。', '#e8e4d0');
  d('YG_DYE', '開缸的染桶', '一桶新染料，旁邊晾著試色的布。', '#b0402e'); d('YG_MOSS', '長苔的石階', '青苔厚厚一層，踩上去直打滑。', '#5a9a52');
  d('YG_SHOOT', '冒頭的春筍', '一夜頂破土，再兩天就老了。', '#8a9a4a', 0); d('YG_HONEY', '滿出來的蜜罈', '野蜂把罈子當成了家，蜜從口上淌下來。', '#e8a83c');
  d('YG_BELL', '霧鐘', '起霧時敲給船和趕路的人聽。', '#d8a848'); d('YG_CANAL', '淤住的水渠', '雪水流到這裡就慢了，渠底都是石子。', '#4a78b8');
  d('YG_ROCK', '擋路的落石', '半人高的石頭，從坡上滾下來的。', '#8a8690'); d('YG_TARGET', '比箭的靶', '靶心插著一支歪箭，旁邊排著隊。', '#d8503c');
  d('YG_BOOK', '曬著的書', '風一吹就翻頁，得有人壓著。', '#e8dcc0'); d('YG_CROW', '占了信籠的烏鴉', '牠蹲在籠蓋上，誰來都不讓。', '#4a4a68');
  d('YG_SQUID', '裝滿的墨魚簍', '一簍墨魚，最上面那隻還瞪著你。', '#e89aa8'); d('YG_NET', '破了的漁網', '網子破了一個大洞，浮子還好好的。', '#5aa09a');
  d('YG_CAT', '挑船的貓', '牠坐在箱子上，一條一條船看過去。', '#e08a3c'); d('YG_CLAP', '霧裡的木梆', '棧橋頭的梆子，霧天敲給回航的船聽。', '#9a6844');
  d('YG_CRATE', '漂上岸的箱子', '兩口木箱卡在樁子中間，封條還在。', '#a87446'); d('YG_LANT', '一船小燈', '小船上擠滿紙燈，等著下水。', '#e8a83c');
  d('YG_KITE', '試風的紙鳶', '紙鳶飄在半空，線拴在石頭上。', '#d8503c'); d('YG_CRAB', '鑽進桶裡的蟹', '一隻大寄居蟹把藥桶當成新殼，不肯出來。', '#e08a3c');
  d('YG_WBIRD', '不肯飛的木鳥', '發條上滿了，翅膀就是不動。', '#b5804f'); d('YG_BATH', '藥草浴桶', '熱騰騰的一桶，水面浮著花。', '#5aac7a');
  d('YG_TURTLE', '上灘的老龜', '背殼長滿青苔，走三步歇一會兒。', '#3f8a80'); d('YG_LOGS', '漂來的木料', '一排上好的木頭，被海水泡得發亮。', '#9a6844', 1);
})();

const YG_SNOW = ramp('#e4ecf2'), YG_ASHC = ramp('#8f8a96'), YG_WAX = ramp('#efe8d8');
function ygSprites() {
  const D = (k, w, h, v, f, fn, ms) => { if (ms) fn.ms = ms; defObj(O[k], w, h, v, f, fn); };
  const ball = (g, x, y, rx, ry, T) => ccL(g, (q) => ddBall(q, x, y, rx, ry, T));
  const shovel = (g, x, y, dir) => ccL(g, (q) => { for (let i = 0; i < 11; i++) R(q, CCT.wd[i % 3 ? 3 : 2], x + Math.round(i * .4 * dir), y - i, 2, 1); R(q, CCT.wd[4], x + Math.round(4 * dir) - 1, y - 12, 4, 2); });
  const steam = (g, x, y, f) => { for (let i = 0; i < 4; i++) R(g, 'rgba(255,255,255,.75)', x + ((i + f) % 2), y - i * 2, 1, 2); };
  // 一堆軟的（雪、灰）：三團疊起來，底收平
  const heap = (g, T, H) => { ccSh(g, 1, H - 3, 30); ccL(g, (q) => { ddBall(q, 23.5, H - 6, 7, 5.5, T); ddBall(q, 8, H - 7, 6.5, 6, T); ddBall(q, 15, H - 10, 8.5, 8, T); q.clearRect(0, H - 2, 32, 2); }, T[0]); };

  D('YG_DRIFT', 32, 28, 2, 1, (g, v) => { shovel(g, v ? 6 : 24, 16, v ? -1 : 1); heap(g, YG_SNOW, 28); for (const [x, y, w] of [[10, 12, 5], [5, 18, 3], [21, 19, 4]]) R(g, '#ffffff', x, y, w, 1); });
  // 救急棚：公告板＋下面一排缺的東西；樣子＝哪一件大事（0 白災 1 霉雨 2 落灰 3 瘴潮 4 罡風 5 大退潮）
  D('YG_BOARD', 32, 32, 6, 1, (g, v) => { const T = [DDT.wt, DDT.og, DDT.gl, DDT.gn, DDT.yl, DDT.bl][v];
    ccSh(g, 2, 29, 28); ccL(g, (q) => { ddLeg(q, 4, 8, 22, CCT.dk); ddLeg(q, 26, 8, 22, CCT.dk); ddBox(q, 3, 5, 26, 11, CCT.wd); ccLog(q, 1, 2, 30, 3, CCT.rd); });
    ddPaper(g, 6, 7, 10, 8, 0); R(g, DDT.lq[2], 13, 12, 2, 2); ball(g, 22, 10.5, 3.2, 3.2, T); R(g, T[4], 20, 9, 1, 1);
    const goods = [() => { for (const x of [7, 13, 19]) ddLogEnd(g, x + 1.5, 20, 3.2); ddLogEnd(g, 25, 20.5, 2.6); }, () => { for (const x of [8, 14, 20]) { ball(g, x, 20, 3.2, 3, ddCoal); R(g, DDT.og[3], x - 1, 19, 2, 1); } ball(g, 25, 21, 2.4, 2.4, DDT.og); },
      () => { for (const x of [8, 15, 22]) ccL(g, (q) => { ddPot(q, x + 1, 17, [3, 5, 6, 6, 6], DDT.bl); R(q, CCT.wd[2], x, 16, 2, 1); }); }, () => { for (const x of [7, 12, 17, 22]) { ball(g, x + 1, 20, 2.8, 3.2, DDT.lf); R(g, DDT.lf[4], x, 18, 1, 3); } },
      () => { for (const [x, y] of [[8, 21], [14, 20], [20, 21], [25, 21]]) ball(g, x, y, 3.2, 2.6, CCT.wd); for (const x of [7, 13, 19]) R(g, DDT.yl[3], x, 19, 2, 1); }, () => { for (const x of [9, 17, 24]) { ball(g, x, 20, 3.6, 3.2, DDT.st); R(g, DDT.st[0], x - 1, 19, 2, 2); } }][v]; goods();
    ccL(g, (q) => { ddWeave(q, 4, 22, 24, 8, DDT.st, 2); R(q, DDT.st[4], 5, 22, 22, 1); }); });
  D('YG_FIRE', 16, 28, 2, 4, (g, v, f) => { ccSh(g, 2, 25, 12); ccL(g, (q) => { for (const x of [4, 10]) ddLeg(q, x, 18, 8, CCT.bk); ddPot(q, 8, 14, [14, 14, 12, 10], CCT.ir); R(q, CCT.ir[4], 1, 14, 9, 1); }); if (v) { ccFire(g, 8, 14, 10, 12, f); } else ccFire(g, 8, 14, 5, 5, f); }, 160);
  D('YG_HAY', 24, 20, 1, 1, (g) => { ccSh(g, 2, 17, 20); ccL(g, (q) => { ddBox(q, 3, 7, 18, 11, DDT.st, 3); for (let i = 0; i < 9; i++) R(q, DDT.st[i % 2 ? 1 : 4], 5 + (i * 5) % 14, 9 + (i * 3) % 8, 3, 1); R(q, DDT.lq[2], 8, 7, 2, 11); R(q, DDT.lq[2], 15, 7, 2, 11); });
    ccL(g, (q) => { ddBall(q, 9, 6, 6, 3.4, YG_SNOW); ddBall(q, 16, 7, 5, 3, YG_SNOW); ddBall(q, 21, 17, 3, 2.4, YG_SNOW); }, YG_SNOW[0]); });
  D('YG_PUD', 28, 16, 1, 1, (g) => { const M = ramp('#7a5a3e'); ccL(g, (q) => { ddBall(q, 14, 9, 13, 6, M); }, M[0]); ccL(g, (q) => { ddBall(q, 13, 10, 8, 3, ramp('#8aa2ac')); }, M[1]); R(g, '#e4f0f4', 8, 9, 4, 1); R(g, '#e4f0f4', 14, 11, 3, 1); for (const [x, y] of [[4, 7], [22, 6], [19, 12]]) R(g, M[4], x, y, 2, 1); });
  D('YG_TEA', 16, 30, 2, 2, (g, v, f) => { ccSh(g, 2, 27, 12); ccL(g, (q) => { ddPot(q, 8, 19, [12, 12, 12, 10, 10, 10, 10, 8], DDT.po); }); R(g, OUT, 5, 22, 6, 3); R(g, DDT.og[3], 6, 23, 4, 2); R(g, DDT.yl[3], f ? 7 : 8, 23, 1, 1); ccL(g, (q) => { ddWeave(q, 1, 11, 14, 8, DDT.st, 1); ddBall(q, 8, 10, 7, 3.6, v ? DDT.gn : CCT.gr); });
    for (const [x, y] of [[4, 9], [8, 8], [11, 10]]) R(g, DDT.lf[4], x, y, 2, 1); if (v) steam(g, 8, 6, f); }, 500);
  D('YG_MUSH', 16, 16, 2, 1, (g, v) => { const T = v ? DDT.og : DDT.lq; ccSh(g, 2, 13, 12); const m = (x, y, r) => { ccL(g, (q) => { ddPot(q, x, y, [3, 3, 4, 4, 4], YG_WAX); }); ccL(g, (q) => { ddBall(q, x, y, r, r * .85, T); q.clearRect(0, Math.round(y + r * .4), 16, 9); ddPot(q, x, Math.round(y + r * .4), [3, 4, 4], YG_WAX); }); R(g, '#fff6ea', x - 2 | 0, y - 2, 2, 1); R(g, '#fff6ea', x + 1 | 0, y - 1, 1, 1); }; m(11.5, 9, 3.4); m(5.5, 7, 4.6); });
  D('YG_ASH', 32, 24, 2, 1, (g, v) => { if (v) shovel(g, 23, 13, 1); heap(g, YG_ASHC, 24); for (const [x, y] of [[11, 9], [19, 12], [6, 15], [25, 18]]) R(g, '#f09040', x, y, 1, 1); R(g, YG_ASHC[4], 10, 7, 5, 1); });
  D('YG_WELL', 32, 32, 2, 1, (g, v) => { ccSh(g, 3, 29, 26); ccL(g, (q) => { ddPot(q, 16, 18, [24, 26, 26, 26, 26, 26, 26, 26, 26, 24, 22], CCT.st); for (const [x, y] of [[6, 21], [14, 24], [21, 21], [10, 27], [18, 27]]) { R(q, CCT.st[1], x, y, 5, 1); R(q, CCT.st[4], x, y + 1, 4, 1); } });
    if (v) ccL(g, (q) => { ddBall(q, 16, 18, 13, 5, CCT.wd); for (const y of [16, 19]) R(q, CCT.wd[1], 5, y, 22, 1); R(q, DDT.lq[2], 15, 13, 2, 10); ddBall(q, 16, 15, 2.6, 2.2, CCT.st); }); else { ccL(g, (q) => { ddBall(q, 16, 18, 12, 4.4, CCT.st); }); ccL(g, (q) => { ddBall(q, 16, 18.4, 9, 3, CCT.bl); }); for (const [x, y] of [[10, 18], [17, 17], [20, 19]]) R(g, YG_ASHC[4], x, y, 3, 1); }
    ccL(g, (q) => { ddLeg(q, 5, 4, 15, CCT.dk); ddLeg(q, 25, 4, 15, CCT.dk); ccLog(q, 2, 2, 28, 3, CCT.wd); }); if (!v) { R(g, CCT.cl[3], 15, 5, 1, 4); ccL(g, (q) => { ddPot(q, 16, 9, [6, 6, 6, 5], CCT.wd); R(q, CCT.ir[3], 13, 10, 6, 1); }); } });
  D('YG_GLASS', 16, 12, 2, 1, (g, v) => { ccL(g, (q) => { ddBall(q, 8, 9.5, 6.6, 2, YG_ASHC); }, YG_ASHC[0]); const T = ramp('#5ac8b0'); ccL(g, (q) => { ddPot(q, v ? 8 : 6, 2, [2, 4, 5, 6, 6, 5], T); if (!v) ddPot(q, 11.5, 4, [2, 4, 4, 4, 3], T); }); R(g, '#ffffff', v ? 6 : 5, 4, 1, 2); });
  D('YG_MUG', 16, 24, 2, 2, (g, v, f) => { ccSh(g, 2, 21, 12); ccL(g, (q) => { ddPot(q, 8, 15, [14, 13, 12, 12, 10, 10, 8], DDT.po); }); ccL(g, (q) => { ddLeaf(q, 8, 11, 7, DDT.lf, 0); ddBall(q, 8, 10, 6, 4.4, DDT.lf); }); for (const [x, y] of [[4, 9], [8, 7], [11, 10], [6, 12]]) R(g, DDT.lf[4], x, y, 2, 1);
    if (v) { R(g, DDT.og[3], 6, 9, 2, 1); R(g, DDT.yl[3], 10, 11, 1, 1); for (const [x, y, r] of [[9, 6, 1.6], [f ? 7 : 8, 3.4, 1.8], [f ? 9 : 7, 1.4, 1.3]]) ddBall(g, x, y, r, r, ramp('#d4dcd0')); } }, 500);
  D('YG_POT', 32, 32, 1, 4, (g, v, f) => { ccSh(g, 3, 29, 26); ccL(g, (q) => { ddPot(q, 16, 20, [24, 26, 26, 26, 26, 26, 26, 26, 24, 24], CCT.br); for (let i = 0; i < 4; i++) R(q, CCT.br[1], 5 + i * 6, 23 + (i % 2) * 3, 4, 1); }); R(g, OUT, 11, 23, 10, 7); ccFire(g, 16, 30, 8, 6, f);
    ccL(g, (q) => { for (let i = 0; i < 12; i++) R(q, CCT.wd[i % 3 ? 3 : 2], 22 + (i >> 1), 12 - i, 2, 1); }); ccL(g, (q) => { ddPot(q, 16, 12, [28, 28, 26, 24, 22, 18], CCT.bk); }); ccL(g, (q) => { ddBall(q, 16, 12, 12, 3.4, ramp('#8ab45a')); }); R(g, '#d8ec9a', 9, 11, 4, 1); R(g, '#d8ec9a', 18, 13, 3, 1); steam(g, 10, 7, f & 1); steam(g, 17, 8, (f + 1) & 1); }, 180);
  D('YG_ORCH', 16, 18, 2, 2, (g, v, f) => { ccSh(g, 3, 15, 10); ccL(g, (q) => { for (const [x, h] of [[4, 8], [7, 10], [11, 7]]) R(q, DDT.lf[2], x, 16 - h, 2, h); for (const [x, y] of [[2, 11], [9, 10], [12, 12]]) R(q, DDT.lf[3], x, y, 3, 2); });
    for (const [x, y] of v ? [[5, 6], [11, 4]] : [[4, 7], [8, 4], [12, 8]]) { ccL(g, (q) => { ddBall(q, x, y, 2.8, 2.6, DDT.pu); R(q, DDT.pu[4], x - 2, y - 2, 2, 1); }); R(g, f ? '#fff6b0' : '#ffe27a', x - 1, y, 2, 1); } }, 700);
  // 風馬旗：0 斷的 1 掛好的
  D('YG_FLAG', 32, 38, 2, 2, (g, v, f) => { const C = [DDT.bl, DDT.wt, DDT.lq, DDT.gn, DDT.yl]; ccSh(g, 1, 35, 9); ccSh(g, 22, 35, 9);
    for (const x of [4, 26]) ccL(g, (q) => { ddPot(q, x + 1, 32, [6, 8, 9, 8], CCT.st); ccCyl(q, x, 5, 3, 28, CCT.dk); ddBall(q, x + 1.5, 3.5, 2.6, 2.6, DDT.br); });
    const fl = (x, y, T) => ccL(g, (q) => { R(q, T[2], x, y, 4, 5); R(q, T[4], x, y, 4, 1); R(q, T[1], x + 3, y + 1, 1, 4); });
    if (v) for (const y0 of [8, 18]) for (let i = 0; i < 5; i++) fl(7 + i * 4, y0 + [0, 1, 2, 1, 0][i] + (f && i % 2 ? 1 : 0), C[(i + (y0 > 10 ? 2 : 0)) % 5]);
    else { fl(7, 9, C[0]); fl(9, 15 + f, C[1]); fl(11, 22, C[2]); fl(13, 29, C[3]); fl(21, 12, C[4]); } }, 420);
  D('YG_STALL', 32, 34, 2, 2, (g, v, f) => { ccSh(g, 2, 31, 28); ccL(g, (q) => { ddLeg(q, 4, 12, 20, CCT.dk); ddLeg(q, 26, 12, 20, CCT.dk); }); ddWood(g, 8, 20, 10); ddWood(g, 18, 23, 8);
    ccL(g, (q) => { for (let i = 0; i < 30; i++) { const y = v ? 5 - Math.round(Math.sin(i / 29 * Math.PI) * 2) + 2 : 11 - Math.round(i * .3) + (f && i > 20 ? -1 : 0), T = (i / 5 | 0) & 1 ? DDT.lq : DDT.wt; R(q, T[2], 1 + i, y, 1, 8); R(q, T[4], 1 + i, y, 1, 2); R(q, T[1], 1 + i, y + 7, 1, 1); } });
    if (v) for (const x of [3, 28]) { R(g, CCT.cl[3], x, 13, 1, 16); ball(g, x + .5, 30, 2.6, 2.2, CCT.st); } }, 240);
  D('YG_JADE', 16, 12, 2, 1, (g, v) => { ccSh(g, 2, 9, 12); const T = v ? ramp('#8ac8a0') : ramp('#e4e8d4'); ccL(g, (q) => { ddBall(q, 8, 6.4, 5.6, 4.2, T); }); R(g, '#ffffff', 5, 4, 3, 1); R(g, T[1], 9, 7, 3, 1); R(g, DDT.br[2], 3, 9, 3, 1); });
  D('YG_SHELL', 16, 16, 2, 1, (g, v) => { const T = v ? ramp('#8aa4dc') : ramp('#f0a084'); ccSh(g, 2, 13, 12); ccL(g, (q) => { ddBall(q, 6.6, 9.5, 5.4, 4.4, T); ddBall(q, 10.5, 6.6, 3.6, 3, T); ddBall(q, 13, 4, 1.8, 1.8, T); }); ccL(g, (q) => { ddBall(q, 5, 10.8, 2.8, 2, YG_WAX); }); for (const [x, y] of [[8, 6], [10, 9], [11, 4]]) R(g, T[1], x, y, 1, 2); R(g, '#ffffff', 5, 6, 2, 1); });
  D('YG_BOAT', 32, 28, 2, 1, (g, v) => { ccSh(g, 2, 25, 28); ccL(g, (q) => { ddLeg(q, 15, 3, 13, CCT.dk); ddBox(q, 17, 4, 8, 7, CCT.cl); R(q, DDT.lq[2], 19, 6, 3, 3); });
    ccL(g, (q) => { for (let i = 0; i < 30; i++) { const t = Math.abs(i - 14.5) / 14.5, y = Math.round(16 - t * t * 5) + (v ? 0 : Math.round((14 - i) * .12)), h = Math.round(9 * Math.sqrt(1 - t * t * .9)) + 1; R(q, CCT.wd[2], 1 + i, y, 1, h); R(q, CCT.wd[4], 1 + i, y, 1, 1); R(q, DDT.lq[2], 1 + i, y + 2, 1, 2); R(q, CCT.wd[1], 1 + i, y + h - 1, 1, 1); } });
    if (v) for (const x of [9, 22]) ddLogEnd(g, x, 25, 2.6); else ccL(g, (q) => { ddBall(q, 5, 25, 4.6, 2, ramp('#e0cc98')); ddBall(q, 26, 25.4, 5, 2, ramp('#e0cc98')); }, '#b89a68'); });
  D('YG_POLE', 32, 38, 2, 2, (g, v, f) => { if (!v) { ccSh(g, 2, 34, 28); ccL(g, (q) => { for (let i = 0; i < 26; i++) { const T = (i / 5 | 0) & 1 ? DDT.lq : DDT.wt; R(q, T[4], 2 + i, 31, 1, 1); R(q, T[2], 2 + i, 32, 1, 2); R(q, T[1], 2 + i, 34, 1, 1); } }); ball(g, 28, 30, 2.8, 2.8, DDT.br); return; }
    ccSh(g, 9, 35, 14); ccL(g, (q) => { ddPot(q, 16, 32, [8, 12, 12, 10], CCT.st); for (let j = 0; j < 28; j++) { const T = (j / 5 | 0) & 1 ? DDT.lq : DDT.wt; R(q, T[3], 14, 5 + j, 1, 1); R(q, T[2], 15, 5 + j, 2, 1); R(q, T[1], 17, 5 + j, 1, 1); } ccLog(q, 14, 3, 13, 2, CCT.dk); });
    ccL(g, (q) => ddBox(q, 5 + f, 3, 9, 6, DDT.lq)); ccL(g, (q) => { ddPot(q, 25, 7, [3, 5, 6, 7], DDT.br); }); }, 520);

  /* ---------- 區事件 ---------- */
  D('YG_ICE', 32, 26, 1, 1, (g) => { ccSh(g, 1, 23, 30); ccL(g, (q) => { ccLog(q, 1, 20, 29, 3, CCT.wd); R(q, CCT.wd[3], 28, 15, 3, 5); for (const x of [6, 22]) ddLeg(q, x, 17, 4, CCT.dk); }); ccL(g, (q) => { ddBox(q, 4, 3, 22, 14, CCT.ic, 2); R(q, CCT.ic[4], 6, 5, 9, 1); R(q, '#ffffff', 6, 6, 2, 5); R(q, CCT.ic[3], 19, 5, 5, 9); for (let i = 0; i < 5; i++) R(q, '#ffffff', 22 - i, 6 + i, 1, 1); }); for (const x of [13]) { R(g, DDT.lq[3], x, 3, 1, 14); R(g, DDT.lq[1], x + 1, 3, 1, 14); } });
  D('YG_AURO', 32, 32, 1, 2, (g, v, f) => { ccSh(g, 4, 29, 24); ccL(g, (q) => { ddLeg(q, 6, 18, 12, CCT.dk); ddLeg(q, 24, 18, 12, CCT.dk); ddBox(q, 1, 3, 30, 18, CCT.wd, 2); }); R(g, '#1e2a4c', 4, 6, 24, 12);
    for (let i = 0; i < 22; i++) { const y = 9 + Math.round(Math.sin(i * .55 + f) * 2); R(g, '#48e0a4', 4 + i, y, 1, 3); R(g, '#a8f4c8', 4 + i, y, 1, 1); R(g, '#7a6ad8', 4 + i, y + 3, 1, 2); } for (const [x, y] of [[6, 7], [15, 7], [24, 8], [20, 16], [9, 16]]) R(g, '#ffffff', x, y, 1, 1); R(g, '#f0e8d0', 24, 13, 4, 5); }, 900);
  D('YG_ANTL', 28, 24, 1, 1, (g) => { ccSh(g, 4, 21, 20); ccL(g, (q) => { ddBall(q, 14, 20, 9, 3, YG_SNOW); }, YG_SNOW[0]); ccL(g, (q) => { for (const s of [-1, 1]) for (const [a, b, h] of [[3, 11, 9], [5, 9, 3], [7, 6, 5], [9, 2, 6], [5, 4, 4], [4, 5, 2]]) R(q, CCT.bn[s < 0 ? 4 : 3], 14 + s * a - (s < 0 ? 0 : 1), b, 2, h); }); });
  D('YG_FUR', 32, 28, 1, 1, (g) => { ccSh(g, 1, 25, 30); ccL(g, (q) => { ddLeg(q, 1, 4, 22, CCT.dk); ddLeg(q, 29, 4, 22, CCT.dk); ccLog(q, 0, 2, 32, 3, CCT.wd); }); [ramp('#c08a50'), YG_WAX, ramp('#8a8a98')].forEach((T, i) => { const x = 8 + i * 8; ccL(g, (q) => { ddPot(q, x, 5, [4, 5, 7, 7, 7, 7, 7, 7, 7, 7, 6, 5, 4], T); R(q, T[1], x - 1, 18, 2, 4); }); R(g, T[4], x - 2, 8, 1, 5); }); });
  D('YG_CRACK', 32, 28, 1, 1, (g) => { ccL(g, (q) => { ddBall(q, 15, 20, 15, 7, CCT.ic); }, CCT.ic[1]); for (const [x, y, w] of [[6, 18, 5], [10, 19, 1], [11, 20, 6], [16, 18, 1], [17, 17, 4], [13, 22, 5]]) R(g, CCT.bl[1], x, y, w, 1); R(g, '#ffffff', 7, 15, 6, 1); ccL(g, (q) => { ddLeg(q, 22, 9, 12, CCT.dk); ddBox(q, 15, 1, 16, 9, DDT.yl, 2); }); R(g, OUT, 22, 3, 2, 3); R(g, OUT, 22, 7, 2, 1); });
  D('YG_CRANE', 28, 32, 1, 2, (g, v, f) => { const T = ramp('#f0efe6'); ccSh(g, 7, 29, 14); R(g, DDT.og[2], 13, 23, 2, 7); if (!f) R(g, DDT.og[2], 17, 23, 2, 7); else R(g, DDT.og[2], 17, 23, 3, 2);
    ccL(g, (q) => { ddBall(q, 16, 19, 8, 5.4, T); ddBox(q, 7, 7, 3, 12, T); ddBall(q, 8.5, 5.5, 3.6, 3.4, T); R(q, T[2], 9, 16, 4, 4); }); ccL(g, (q) => { ddBall(q, 23.5, 19, 3.6, 3, CCT.bk); }); R(g, DDT.lq[3], 7, 2, 3, 1); ccL(g, (q) => R(q, DDT.og[3], 1, 5, 4, 2)); R(g, OUT, 7, 5, 1, 2); R(g, '#f0a8a0', 9, 7, 1, 1); R(g, T[1], 14, 20, 6, 1); }, 800);
  D('YG_SILK', 30, 22, 1, 2, (g, v, f) => { ccSh(g, 1, 19, 28); ccL(g, (q) => { ddWeave(q, 1, 3, 28, 16, DDT.st, 3); }); ccL(g, (q) => { ddBox(q, 4, 6, 22, 10, DDT.lf, 2); }, DDT.st[1]); for (const [x, y] of [[9, 8], [17, 7], [22, 11], [12, 12], [18, 13]]) { ccL(g, (q) => { ddBall(q, x, y, 3.4, 2, YG_WAX); ddBall(q, x + 2, y - (f ? 1 : 0), 1.8, 1.6, YG_WAX); }, DDT.lf[0]); R(g, OUT, x + 2, y - (f ? 1 : 0), 1, 1); } }, 600);
  D('YG_DYE', 32, 30, 1, 1, (g) => { ccSh(g, 1, 27, 30); ccL(g, (q) => { ddLeg(q, 19, 5, 23, CCT.dk); ddLeg(q, 29, 5, 23, CCT.dk); ccLog(q, 18, 3, 14, 3, CCT.wd); }); ccL(g, (q) => { ddBox(q, 21, 6, 8, 16, DDT.lq); R(q, DDT.yl[3], 21, 9, 8, 2); R(q, DDT.yl[3], 21, 17, 8, 2); }); ccL(g, (q) => { ddPot(q, 10, 14, [18, 18, 18, 18, 18, 18, 18, 17, 16, 16, 14, 14], CCT.wd); }); ddHoop(g, 1, 18, 18); ddHoop(g, 2, 23, 16); ccL(g, (q) => { ddBall(q, 10, 14, 8.6, 3, DDT.lq); }); R(g, DDT.lq[4], 5, 13, 5, 1); });
  D('YG_MOSS', 32, 26, 1, 1, (g) => { ccSh(g, 1, 23, 30); ccL(g, (q) => { ddBox(q, 7, 3, 18, 7, CCT.st); ddBox(q, 4, 9, 24, 7, CCT.st); ddBox(q, 1, 15, 30, 8, CCT.st); }); for (const [x, y, w] of [[8, 3, 8], [20, 3, 4], [5, 9, 5], [15, 9, 10], [2, 15, 9], [18, 15, 12]]) { R(g, DDT.gn[3], x, y, w, 2); R(g, DDT.gn[4], x + 1, y, w >> 1, 1); R(g, DDT.gn[2], x + 1, y + 2, w >> 1, 1); } });
  D('YG_SHOOT', 24, 22, 1, 1, (g) => { const T = ramp('#b8924a'); ccSh(g, 2, 19, 20); for (const [x, y, k] of [[6, 7, 0], [18, 9, 1], [12, 2, 0]]) { ccL(g, (q) => { const p = []; for (let j = 0; j < 18 - y; j++) p.push(Math.min(8, 1 + Math.round(j * .7) + 1)); ddPot(q, x, y, p, T); R(q, DDT.gn[3], x - 1, y - 1, 2, 2); }); for (let j = 4; j < 16 - y; j += 4) { R(g, T[1], x - 2, y + j, 4, 1); R(g, DDT.gn[3], x - 1 + k, y + j - 1, 1, 1); } } });
  D('YG_HONEY', 28, 30, 1, 2, (g, v, f) => { ccSh(g, 4, 27, 20); ccL(g, (q) => { ddPot(q, 14, 8, [14, 16, 20, 22, 23, 24, 24, 24, 23, 22, 21, 20, 18, 17, 16, 15, 14, 14, 14], DDT.po); }); ccL(g, (q) => { ddBall(q, 14, 7, 9, 3.6, DDT.yl); for (const [x, h] of [[8, 7], [13, 11], [18, 6]]) R(q, DDT.yl[3], x, 8, 3, h); }, DDT.yl[0]); R(g, '#fff4c0', 9, 5, 5, 1); R(g, '#fff4c0', 13, 11, 1, 5);
    for (const [x, y] of f ? [[2, 5], [24, 2], [25, 14]] : [[4, 3], [22, 4], [24, 11]]) { R(g, OUT, x, y, 3, 2); R(g, DDT.yl[3], x + 1, y, 1, 2); R(g, '#ffffff', x, y - 1, 2, 1); } }, 260);
  D('YG_BELL', 24, 34, 1, 1, (g) => { ccSh(g, 3, 31, 18); ccL(g, (q) => { ddLeg(q, 3, 5, 27, CCT.dk); ddLeg(q, 19, 5, 27, CCT.dk); ccLog(q, 1, 2, 22, 4, CCT.rd); }); ccL(g, (q) => { R(q, CCT.ir[3], 11, 6, 2, 3); ddPot(q, 12, 9, [6, 8, 10, 10, 10, 10, 11, 11, 12, 13, 13], DDT.br); R(q, CCT.dk[2], 11, 20, 2, 3); }); R(g, DDT.br[1], 7, 15, 10, 1); });
  D('YG_CANAL', 32, 28, 1, 2, (g, v, f) => { ccL(g, (q) => { ddBox(q, 1, 13, 30, 13, ramp('#8a6a48'), 3); }); ccL(g, (q) => { ddBox(q, 3, 16, 26, 7, DDT.bl, 3); }, '#5e4630'); for (let i = 0; i < 4; i++) R(g, '#bfe0f4', 6 + ((i * 6 + f * 3) % 20), 17 + (i % 3) * 2, 4, 1); for (const [x, y, r] of [[8, 14, 3.6], [23, 23, 3.4], [27, 15, 2.6]]) ball(g, x, y, r, r * .8, CCT.st); shovel(g, 16, 18, 1); ccL(g, (q) => { ddBox(q, 13, 17, 7, 6, CCT.ir); }); }, 420);
  D('YG_ROCK', 32, 28, 1, 1, (g) => { ccSh(g, 1, 25, 30); ccL(g, (q) => { ddBall(q, 13, 14, 12, 11.5, CCT.st); q.clearRect(0, 26, 32, 2); }); ball(g, 25, 21, 5.6, 5, CCT.st); for (const [x, y, w] of [[14, 6, 1], [15, 8, 1], [14, 10, 2], [16, 13, 1]]) R(g, CCT.st[0], x, y, w, 2); R(g, '#dcdae4', 7, 6, 5, 1); R(g, DDT.gn[3], 3, 22, 7, 2); });
  D('YG_TARGET', 28, 32, 1, 1, (g) => { ccSh(g, 4, 29, 20); ccL(g, (q) => { ddLeg(q, 6, 18, 12, CCT.dk); ddLeg(q, 20, 18, 12, CCT.dk); }); ddBull(g, 14, 13, 11.5); ccL(g, (q) => { for (let i = 0; i < 9; i++) R(q, CCT.wd[3], 15 + i, 12 - (i >> 1), 1, 2); ddBox(q, 23, 4, 4, 5, DDT.wt); }); });
  D('YG_BOOK', 24, 24, 1, 2, (g, v, f) => { ccSh(g, 3, 21, 18); ccL(g, (q) => { ddLeg(q, 4, 13, 9, CCT.dk); ddLeg(q, 18, 13, 9, CCT.dk); ddTop(q, 1, 10, 22, 6, CCT.wd); }); ccL(g, (q) => { R(q, YG_WAX[4], 3, 4, 8, 8); R(q, YG_WAX[3], 12, 4, 8, 8); R(q, YG_WAX[1], 11, 5, 1, 7); if (f) R(q, YG_WAX[4], 9, 2, 5, 3); }); for (const y of [6, 8, 10]) { R(g, '#6a5c50', 4, y, 5, 1); R(g, '#6a5c50', 14, y, 5, 1); } R(g, DDT.lq[2], 17, 9, 2, 5); }, 700);
  D('YG_CROW', 28, 30, 1, 2, (g, v, f) => { const T = ramp('#565478'); ccSh(g, 2, 27, 24); ccL(g, (q) => { ddWeave(q, 2, 16, 24, 11, CCT.wd, 2); }); for (const x of [6, 11, 16, 21]) { R(g, OUT, x, 19, 3, 5); R(g, YG_WAX[3], x, 21, 2, 3); }
    ccL(g, (q) => { ddBall(q, 15, 10, 7, 5.2, T); for (let i = 0; i < 6; i++) R(q, T[1], 19 + i, 9 + (i >> 1), 2, 3); ddBall(q, 9, 5.5 + f, 4.4, 4.2, T); }); ccL(g, (q) => { R(q, DDT.yl[2], 2, 6 + f, 3, 2); }); R(g, '#ffffff', 8, 4 + f, 2, 2); R(g, OUT, 8, 5 + f, 1, 1); R(g, T[4], 12, 7, 5, 1); }, 650);
  D('YG_SQUID', 28, 30, 1, 2, (g, v, f) => { const T = ramp('#f0a0b0'); ccSh(g, 2, 27, 24); ccL(g, (q) => { ddPot(q, 14, 2, [4, 8, 14, 12, 11, 12, 12, 12, 12, 12, 12], T); for (const x of [8, 11, 14, 17]) R(q, T[f && x % 2 ? 3 : 2], x, 13, 2, 4); }); ddEyes(g, 10, 16, 8); R(g, '#f8d0d8', 10, 5, 2, 2); ccL(g, (q) => { ddWeave(q, 1, 16, 26, 11, DDT.st, 2); R(q, DDT.st[4], 2, 16, 24, 1); }); for (const x of [6, 18]) { R(g, OUT, x, 21, 5, 2); R(g, '#5a5480', x, 21, 4, 1); } }, 700);
  D('YG_NET', 32, 30, 1, 1, (g) => { const c = '#3f9a94'; ccSh(g, 1, 27, 30); ccL(g, (q) => { ddLeg(q, 1, 4, 24, CCT.dk); ddLeg(q, 29, 4, 24, CCT.dk); ccLog(q, 0, 2, 32, 3, CCT.wd); }); for (let y = 5; y < 24; y++) for (let x = 3; x < 29; x++) { const h = ((x - 19) ** 2) / 34 + ((y - 14) ** 2) / 26; if (h < 1) continue; if ((x + y) % 5 === 0 || (x - y + 40) % 5 === 0) R(g, h < 1.5 ? '#2a6a6a' : c, x, y, 1, 1); } for (const x of [5, 11, 17, 23, 28]) ball(g, x, 24, 2.2, 2, DDT.og); });
  D('YG_CAT', 20, 32, 1, 2, (g, v, f) => { const T = ramp('#ee9c4c'); ccSh(g, 2, 29, 16); ddWood(g, 3, 17, 13); R(g, DDT.lq[2], 8, 20, 3, 4); ccL(g, (q) => { ddPot(q, 10, 10, [7, 8, 9, 10, 10, 10, 10, 9], T); ddBall(q, 10, 7, 5.6, 4.6, T); R(q, T[3], 5, 1, 2, 3); R(q, T[2], 13, 1, 2, 3); R(q, T[2], 15, 14 - f, 2, 4 + f); }); for (const x of [7, 10, 13]) R(g, T[0], x - 1, 3, 1, 2); ddEyes(g, 7, 11, 6); R(g, '#e07a80', 9, 9, 2, 1); R(g, YG_WAX[4], 8, 12, 4, 4); }, 800);
  D('YG_CLAP', 24, 32, 1, 1, (g) => { ccSh(g, 5, 29, 14); ccL(g, (q) => { ddPot(q, 12, 27, [8, 10, 10], CCT.st); ddLeg(q, 11, 3, 25, CCT.dk); ccLog(q, 3, 3, 18, 3, CCT.wd); }); ccL(g, (q) => { ddBox(q, 3, 9, 8, 13, CCT.wd, 2); }); R(g, OUT, 5, 14, 4, 3); R(g, CCT.cl[3], 6, 6, 1, 3); R(g, CCT.cl[3], 18, 6, 1, 4); ccL(g, (q) => { ddLeg(q, 17, 10, 8, CCT.wd); ddBall(q, 18, 19, 2.8, 2.6, DDT.lq); }); });
  D('YG_CRATE', 32, 26, 1, 1, (g) => { ccSh(g, 1, 23, 30); ddWood(g, 2, 5, 14, CCT.wd); ddWood(g, 16, 9, 14, DDT.wh); for (const [x, y] of [[8, 5], [22, 9]]) { R(g, DDT.lq[2], x, y, 3, 9); R(g, DDT.lq[4], x, y, 1, 9); R(g, '#ffe8c0', x + 1, y + 3, 1, 2); } R(g, DDT.lf[2], 3, 17, 5, 1); R(g, DDT.lf[3], 5, 18, 4, 1); });
  D('YG_LANT', 32, 32, 1, 2, (g, v, f) => { ccSh(g, 2, 29, 28); for (const [x, y, T] of [[8, 12, DDT.og], [24, 13, DDT.pk], [16, 8, DDT.yl]]) { R(g, `rgba(255,220,120,${f ? .22 : .14})`, x - 8, y - 6, 16, 13); ccL(g, (q) => { ddBall(q, x, y, 5.4, 6, T); R(q, CCT.wd[2], x - 2, y - 7, 4, 2); R(q, CCT.wd[2], x - 2, y + 5, 4, 1); }); R(g, '#fff4c0', x - 2, y - 2, 3, 4); }
    ccL(g, (q) => { for (let i = 0; i < 30; i++) { const t = Math.abs(i - 14.5) / 14.5, y = Math.round(21 - t * t * 5), h = Math.round(9 * Math.sqrt(1 - t * t * .9)); R(q, DDT.lq[2], 1 + i, y, 1, h); R(q, DDT.lq[4], 1 + i, y, 1, 1); R(q, DDT.yl[3], 1 + i, y + 2, 1, 1); } }); }, 600);
  D('YG_KITE', 32, 38, 1, 2, (g, v, f) => { ccSh(g, 12, 35, 8); ball(g, 16, 33, 3.6, 2.8, CCT.st); const dy = f; for (let i = 0; i < 8; i++) R(g, '#f0e8d0', 16 + Math.round(Math.sin(i) * 1.5), 22 + i, 1, 2); ccL(g, (q) => { for (let j = 0; j < 20; j++) { const w = j < 8 ? j * 3 : Math.max(1, Math.round(24 - (j - 8) * 2)); R(q, DDT.lq[j < 5 ? 3 : 2], 16 - (w >> 1), 2 + j + dy, w, 1); } R(q, DDT.yl[3], 15, 3 + dy, 2, 18); R(q, DDT.yl[3], 5, 10 + dy, 22, 1); }); ddEyes(g, 10, 20, 7 + dy); for (const [x, y, T] of [[13, 23, DDT.bl], [18, 26, DDT.yl], [13, 29, DDT.gn]]) ccL(g, (q) => R(q, T[3], x, y + dy, 4, 2)); }, 520);
  D('YG_CRAB', 32, 28, 1, 2, (g, v, f) => { ccSh(g, 1, 25, 30); ccL(g, (q) => { ddPot(q, 12, 4, [18, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 19, 18, 18], DDT.tl); }); ddHoop(g, 2, 9, 20); ddHoop(g, 2, 19, 20); const x = 23 + f; ccL(g, (q) => { ddBall(q, x, 17, 5.4, 4.6, DDT.og); ddBall(q, x + 4, 22, 3.4, 2.8, DDT.og); for (const a of [-3, 0, 3]) R(q, DDT.og[1], x + a, 22, 2, 3); }); for (const a of [-2, 2]) { ccL(g, (q) => R(q, '#ffffff', x + a - 1, 10, 3, 3)); R(g, OUT, x + a, 11, 1, 1); } }, 700);
  D('YG_WBIRD', 32, 30, 1, 1, (g) => { const T = ramp('#d0a064'); ccSh(g, 5, 27, 22); ccL(g, (q) => { ddLeg(q, 12, 20, 8, DDT.br); ddLeg(q, 19, 20, 8, DDT.br); }); ccL(g, (q) => { ddBall(q, 17, 16, 9.5, 6.6, T); ddBall(q, 9, 8, 6, 5.6, T); for (let i = 0; i < 6; i++) R(q, T[2], 24 + i, 12 - (i >> 1), 2, 4); }); ccL(g, (q) => { ddBall(q, 19, 15, 6, 4, CCT.wd); }); for (const y of [13, 16]) R(g, CCT.wd[1], 15, y, 8, 1); ddGear(g, 20, 20, 3, 0, DDT.br); ccL(g, (q) => R(q, DDT.yl[2], 1, 8, 4, 2)); ddEyes(g, 7, 7, 6); });
  D('YG_BATH', 32, 30, 1, 2, (g, v, f) => { ccSh(g, 1, 27, 30); ccL(g, (q) => { ddPot(q, 16, 12, [30, 30, 30, 30, 30, 30, 30, 29, 28, 28, 27, 26, 26, 25, 24, 24], CCT.wd); }); ddHoop(g, 1, 17, 30, DDT.br); ddHoop(g, 3, 23, 26, DDT.br); ccL(g, (q) => { ddBall(q, 16, 12, 14.4, 4, DDT.jd); }); for (const [x, y] of [[8, 11], [20, 13], [15, 10]]) ddFlower(g, x, y - 1, '#f8c0d4'); steam(g, 9, 7, f); steam(g, 21, 6, 1 - f); }, 500);
  D('YG_TURTLE', 32, 24, 1, 2, (g, v, f) => { const T = ramp('#4a9a8a'); ccSh(g, 2, 21, 28); ccL(g, (q) => { ddBall(q, 9, 20, 3.6, 2.6, DDT.lf); ddBall(q, 25, 20, 3.6, 2.6, DDT.lf); ddBall(q, 4.5 + f, 12, 4, 4.2, DDT.lf); }); ccL(g, (q) => { ddBall(q, 18, 12, 12, 9, T); }); for (const [x, y] of [[12, 8], [19, 6], [24, 11], [16, 13]]) { R(g, T[1], x, y, 5, 1); R(g, T[1], x, y, 1, 4); R(g, T[4], x + 1, y + 1, 3, 1); } R(g, DDT.gn[4], 13, 4, 6, 1); R(g, '#ffffff', 3 + f, 10, 2, 2); R(g, OUT, 3 + f, 11, 1, 1); R(g, OUT, 2 + f, 14, 3, 1); }, 900);
  D('YG_LOGS', 32, 22, 1, 1, (g) => { ccSh(g, 1, 19, 30); for (const y of [2, 8, 14]) { ccL(g, (q) => { ccLog(q, 4, y, 26, 6, CCT.wd); }); ddLogEnd(g, 4, y + 3, 3); } R(g, DDT.lf[3], 18, 13, 6, 1); for (const x of [10, 24]) { R(g, DDT.st[3], x, 2, 1, 18); R(g, DDT.st[1], x + 1, 2, 1, 18); } });
}
ygSprites();

/* ---------- 物品圖示 ---------- */
const YG_ICON = {
  yg_bing: (p) => p.e(8, 13, 6.6, 2.4, 'W').o().e(8, 9, 4.6, 4.4, 'b').e(8, 5, 2.6, 3, 'b').e(8, 2.4, 1.2, 1.6, 'b').o().d('W', '6,6 5,8y3 7,4').d('b4', '8,10x2 9,11').f(),
  yg_gu: (p) => p.b(6, 9, 4, 6, 'w').o().clip(0, 10).e(8, 8, 7, 6.4, 'r').clip().o().d('W', '4,5x2 9,3x2 11,7x2 6,8').f(),
  yg_li: (p) => p.e(6.6, 10, 5.4, 4.6, 't').e(11, 6, 3.4, 4, 't').o().d('W', '4,8 5,7 10,4 10,5').d('t4', '6,10x3 7,11x2').d('o', '9,12x2').f(),
  yg_lan: (p) => p.L(8, 9, 8, 15, 'G').e(11, 12.5, 2.6, 1.4, 'G', -20).o().e(8, 2.8, 2.2, 2.4, 'p').e(3.4, 6.4, 2.6, 2, 'p').e(12.6, 6.4, 2.6, 2, 'p').e(5.4, 10, 2.2, 1.8, 'p').e(10.6, 10, 2.2, 1.8, 'p').e(8, 6.6, 3, 2.8, 'p').o().e(8, 7, 1.6, 1.4, 'y').f(),
  yg_mian: (p) => p.L(1, 2, 4, 5, 'w').L(1, 12, 4, 10, 'w').L(14, 2, 11, 5, 'w').L(14, 12, 11, 10, 'w').b(3, 4, 10, 8, 'l').o().d('l1', '4,6x8 4,8x8 4,10x8').d('W', '4,5x3').d('G', '10,9x2 9,8x2 10,10').f(),
  yg_bei: (p) => p.e(6.4, 10.4, 5.4, 4.4, 'o').e(10.8, 6.4, 3.4, 3, 'o').e(13.4, 3, 1.6, 1.8, 'o').o().e(5, 11.6, 2.8, 2, 'w').o().d('W', '5,7x2 10,4').d('o1', '9,7y3 11,8').f()
};
// 登記方式跟 icons_cute1.js 一樣（ICON_FIX＋EA_FIX），圖示面板、商店、背包走同一條路
for (const id in YG_ICON) { let c = null; ICON_FIX[id] = EA_FIX[id] = () => c || (c = YG_ICON[id](new eaPen()).cv()); ICONC.delete(id); ICONURL.delete(id); }

/* ---------- 地上鋪的一層：每種四個樣子，16×16 ---------- */
const YG_TILE = {};
function ygTile(k, i) {
  const id = k + i; if (YG_TILE[id]) return YG_TILE[id]; const [c, g] = mkc(16, 16), H = (a) => h2(i, a, 9400);
  if (k === 'snow') for (let n = 0; n < 3; n++) ddBall(g, 3 + H(n) * 10, 5 + H(n + 5) * 7, 3 + H(n + 9) * 3, 2 + H(n + 13) * 2, [YG_SNOW[1], YG_SNOW[2], YG_SNOW[3], YG_SNOW[3], YG_SNOW[4]]);
  // 灰是薄薄一層：扁扁幾片半透明，邊上散著細點
  if (k === 'ash') { for (let n = 0; n < 3; n++) { const x = H(n) * 6 | 0, y = 2 + n * 5 + H(n + 5) * 2 | 0, w = 7 + H(n + 9) * 4 | 0; R(g, 'rgba(176,172,182,.5)', x, y, w, 3); R(g, 'rgba(176,172,182,.38)', x + 1, y - 1, w - 3, 1); R(g, 'rgba(176,172,182,.38)', x + 2, y + 3, w - 3, 1); R(g, 'rgba(214,210,218,.5)', x + 1, y, w - 5, 1); } for (let n = 0; n < 5; n++) R(g, 'rgba(90,86,98,.6)', H(n + 20) * 15 | 0, H(n + 26) * 15 | 0, 1, 1); }
  // 積水：貼著地的一灘，倒映天光，沒有厚度
  if (k === 'wet') { const w = 9 + H(1) * 4 | 0, x = (16 - w) >> 1, y = 5 + H(2) * 4 | 0; for (const [a, b, c2] of [[2, 0, .3], [0, 1, .42], [0, 2, .42], [1, 3, .42], [3, 4, .3]]) R(g, `rgba(74,110,140,${c2})`, x + a, y + b, w - a * 2, 1); R(g, 'rgba(210,232,244,.7)', x + 3, y + 1, 3, 1); R(g, 'rgba(210,232,244,.45)', x + 5 + (H(3) * 3 | 0), y + 3, 2, 1); }
  return YG_TILE[id] = c;
}
// 開頭那幾天天上飛過的一群鳥；罡風的風絲；落灰的灰片；瘴氣一團一團；退潮的亮點
function ygSky(k, now, x0, y0, x1, y1) {
  const W = VW, H = VH, t = now / 1000;
  if (k === 'bird') { const x = (t * 34) % (W + 220) - 110, y = 40 + Math.sin(t * .4) * 14; for (let i = 0; i < 9; i++) { const a = i - 4, bx = x - Math.abs(a) * 11 | 0, by = y + a * 8 | 0, f = (now / 180 + i | 0) % 2; R(vg, '#2a2a3a', bx, by, 3, 1); R(vg, '#2a2a3a', bx - 2, by - (f ? 1 : -1), 2, 1); R(vg, '#2a2a3a', bx + 3, by - (f ? 1 : -1), 2, 1); } return; }
  for (let i = 0; i < 26; i++) { const a = h2(i, 1, 9401), b = h2(i, 2, 9401), c = h2(i, 3, 9401);
    if (k === 'wind') { const x = (a * W + t * (180 + b * 160)) % (W + 80) - 40 | 0, y = b * H + Math.sin(t * 2 + i) * 6 | 0; R(vg, 'rgba(255,255,255,.34)', x, y, 14 + c * 22 | 0, 1); if (i < 7) R(vg, i & 1 ? '#c89a5a' : '#8aa85a', x + 20, y + 5 + Math.sin(t * 9 + i) * 3 | 0, 2, 1); }
    if (k === 'ash') { const x = (a * W + Math.sin(t + i) * 12 + t * 8) % W | 0, y = (b * H + t * (14 + c * 14)) % H | 0; R(vg, i & 1 ? 'rgba(200,196,204,.85)' : 'rgba(110,106,116,.8)', x, y, 2, i % 3 ? 1 : 2); }
    if (k === 'mist' && i < 12) { const gx = Math.floor(a * MW * 16 + t * 5) % (MW * 16) - camx, gy = Math.floor(b * MH * 16 + Math.sin(t * .3 + i) * 10) - camy; ygPuff(((gx % (W + 160)) + W + 160) % (W + 160) - 80, ((gy % (H + 100)) + H + 100) % (H + 100) - 50, 26 + c * 22); }
  }
}
let YG_PUFF = null;   // 一團瘴氣：中間濃、邊上散開，畫一次存著
function ygPuff(x, y, r) {
  if (!YG_PUFF) { const [c, g] = mkc(96, 48), q = g.createRadialGradient(48, 48, 0, 48, 48, 48); q.addColorStop(0, 'rgba(160,128,186,.4)'); q.addColorStop(.5, 'rgba(156,130,180,.22)'); q.addColorStop(1, 'rgba(156,130,180,0)'); g.scale(1, .5); g.fillStyle = q; g.fillRect(0, 0, 96, 96); YG_PUFF = c; }
  vg.drawImage(YG_PUFF, Math.round(x - r * 1.6), Math.round(y - r * .8), Math.round(r * 3.2), Math.round(r * 1.6));
}
