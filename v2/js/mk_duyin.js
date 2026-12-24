'use strict';
/* V2-8B 渡陰關「關前市」：關城北邊的山壁鑿開一塊石板場子（map_guandao.js DY_EXT 多一塊），從關市廣場往北的巷子走進來。
 * 貨棧、車馬店、拴馬的院子、三間民居、十個攤位的空地。介面與共用的接法在 mk_huiyao.js，畫在 art_mk_hd.js。 */
const XBK_PASS_YARD = [20, 1, 46, 18];
DY_EXT.push(XBK_PASS_YARD);
{ const home = (id, x) => ({ id, n: '民居', x, y: 14, w: 5, h: 4, wall: O.WALL_S, floor: G.WOOD, doors: [[x + 2, 14, { night: 1 }]], wins: [], house: 1 });
  for (const b of [
    { id: 'dy_xbcang', n: '關前貨棧', x: 21, y: 2, w: 10, h: 6, wall: O.WALL_S, floor: G.TAMP, doors: [[25, 7, { night: 2 }]], wins: [[23, 7], [28, 7]] },
    { id: 'dy_xbche', n: '關前車馬店', x: 30, y: 2, w: 9, h: 6, wall: O.WALL_H, floor: G.WOOD, doors: [[34, 7, { night: 2 }]], wins: [[32, 7], [36, 7]] },
    home('dy_xbh1', 21), home('dy_xbh2', 25), home('dy_xbh3', 41)
  ]) { b.map = 'guandao'; BIDX[b.id] = BLD.length; BLD.push(b); DY_BLD.push(b); } }
MAPS.guandao.town.market = {
  rect: XBK_PASS_YARD,
  slots: [[29, 12, 1, 'food'], [37, 12, 1, 'goods'], [31, 12, 2, 'any'], [39, 12, 2, 'fresh'], [27, 10, 2, 'goods'], [31, 16, 3, 'food'], [40, 10, 3, 'any'], [37, 16, 3, 'fresh'], [21, 10, 4, 'goods'], [43, 10, 4, 'any']],
  spots: [[34, 10], [35, 13], [24, 9], [30, 10], [33, 9], [37, 9], [36, 14], [25, 12], [42, 12], [30, 14], [39, 14], [34, 16], [42, 8], [23, 12]],
  night: [0, 1, 2, 5, 6, 9]
};
// buildGuandao 推東牆那一段之後叫一次（map_guandao.js）；房子已經照 DY_BLD 蓋好
function xbkDuyin() {
  xbkRect(21, 2, 45, 17, (x, y, k) => { if (BIN[k] >= 0) return; OB[k] = 0; GR[k] = x >= 39 && y <= 8 ? G.TAMP : G.FLAG; });
  xbkRect(34, 18, 35, 29, (x, y, k) => { OB[k] = 0; GR[k] = G.FLAG; });   // 往南接關市廣場的巷子
  SIGNS[K(35, 41)] += '\n關市廣場往北的巷子：關前市（貨棧、車馬店、攤子）';
  xbkPut([
    [33, 18, O.XBK_ARCH, 1], [36, 18, O.XBK_PIL],
    // 拴馬的院子：木樁、水槽、草料、等過關的騾車
    [39, 2, O.XBK_HITCH, 0, 1], [41, 2, O.TROUGH], [42, 2, O.XBK_HITCH, 0, 1], [44, 2, O.HAY, 1], [45, 2, O.HAY, 0], [45, 3, O.HAY, 1], [39, 6, O.MULECART, 0, 1], [43, 6, O.MULECART, 0, 1], [45, 8, O.XBK_LAMP, 1], [38, 8, O.XBK_LAMP, 1],
    [21, 8, O.XBK_LOAD, 0], [22, 8, O.XBK_BOXES, 0, 1], [28, 8, O.XBK_BOXES, 1, 1], [30, 8, O.XBK_LOAD, 0], [27, 8, O.XBK_FLAG, 3], [36, 8, O.XBK_FLAG, 2], [31, 8, O.XBK_LOAD, 1],
    [33, 13, O.XBK_PASS, 0], [21, 13, O.XBK_LOAD, 1], [36, 17, O.XBK_LAMP, 1], [26, 12, O.XBK_LAMP, 1], [40, 15, O.XBK_LAMP, 1], [45, 12, O.XBK_BOXES, 1],
    // 貨棧：貨架、大秤、櫃台、箱籠；車馬店：貨架、櫃台、給車把式睡的鋪、桌凳
    [22, 3, O.XBK_SHELF, 3], [23, 3, O.XBK_SHELF, 3], [24, 3, O.XBK_SHELF, 3], [26, 3, O.XBK_SCALE], [22, 5, O.COUNTER], [23, 5, O.COUNTER], [28, 3, O.XBK_BOXES, 0, 1], [29, 5, O.XBK_LOAD, 0], [29, 6, O.XBK_LOAD, 1],
    [31, 3, O.XBK_SHELF, 2], [32, 3, O.XBK_SHELF, 2], [31, 5, O.COUNTER], [32, 5, O.COUNTER], [35, 3, O.BED, 0], [36, 3, O.BED, 2], [37, 3, O.BED, 0], [37, 6, O.TABLE, 4], [36, 6, O.STOOL, 0],
    [22, 16, O.BED, 3], [24, 16, O.TABLE, 1], [26, 16, O.BED, 1], [28, 16, O.TABLE, 3], [42, 16, O.BED, 0], [44, 16, O.TABLE, 4]
  ]);
}
{ const w0 = MAPS.guandao.town.where; MAPS.guandao.town.where = (x, y) => (floInRect(XBK_PASS_YARD, x, y) ? '關前市' : w0(x, y)); }
TW_PAT.duyin.splice(3, 0, [15, 35, 12, 4]);          // 加派的巡邏下午走一趟
DEF.dy_p1.sched.splice(1, 0, [21, 35, 11, 3]);       // 夜巡的先看關前市再往南

xbkShop('dy_xbche', '關前車馬店', 'duyin', 'market', [360, 1230], [['waterskin', 4, 8], ['wi_an', 1, 25], ['lantern', 2, 24], ['bedroll', 2, 15], ['xsb_chaomian', 6, 3], ['zq_lasso', 1, 25]], { buys: 'all', only: ['wood', 'waterskin', 'lantern'] }, 180, ['馬', '走長路用的東西，收柴']);
xbkShop('dy_xbcang', '關前貨棧', 'duyin', 'market', [420, 1140], [['salt', 6, 4], ['dry_fish', 5, 5], ['veg_oil', 4, 3], ['jiang', 4, 3], ['fsg_paper', 4, 7], ['ink', 3, 2]], { buys: ['beast', 'crop', 'herb'] }, 320, ['貨', '鹽油乾貨，收皮毛、藥材、作物']);
xbkNpc('xbk_che', 'guandao', '車馬店掌櫃', 'trader', 'm', 'frank', { head: 'hat', hair: '#4a3a2e', skin: 3, body: 'tunic', cloth: '#7a5a3a', hat: '#b08a4a' },
  { shop: 'dy_xbche', pos: [32, 4], bed: [22, 16], sleep: [22, 5], sched: [[5, 32, 4, 0], [21, 24, 13, 1]],
    lines: ['車軸響不響，十丈外我就聽得出來。', '號沒叫到先別套車，牲口白站著累。', '水囊灌滿再上路，前頭三十里沒井。', '上一趟鎮西回來，光輪子就換了兩只。', '後頭三張鋪是給車把式歇腳的。'],
    warm: ['你的牲口我多抓一把豆子。', '繩結我教你一個，跑再遠也不鬆。'] });
xbkNpc('xbk_cang', 'guandao', '貨棧掌櫃', 'trader', 'f', 'alert', { head: 'bun', hair: '#2a2630', skin: 1, body: 'robe', cloth: '#7a3a4a', trim: '#d9b45a' },
  { shop: 'dy_xbcang', pos: [23, 4], bed: [26, 16], sleep: [22, 6], sched: [[6, 23, 4, 0], [19, 28, 13, 1]],
    lines: ['箱子貼紅條的有主，別坐上去。', '一箱一條帳，少一兩鹽我都睡不著。', '紙怕潮，油怕曬，鹽兩樣都怕。', '關一封，貨就堆到門口來了。', '秤砣你自己看，我這兒不玩那套。'],
    warm: ['你的貨放我這兒，不收你倉錢。', '有好皮子先給我看，價錢好說。'] });
xbkNpc('xbk_tuo', 'guandao', '貨棧扛貨的', 'drifter', 'm', 'mild', { head: 'short', hair: '#2e2a26', skin: 2, body: 'tunic', cloth: '#5a7a6a', pants: '#4a4038' },
  { pos: [27, 6], bed: [42, 16], sleep: [21, 5], sched: [[6, 27, 6, 1], [10, 42, 8, 2], [14, 27, 6, 1], [18, 35, 13, 3]],
    lines: ['扛箱子靠腿，靠腰的都躺在家裡。', '那堆布綑看著軟，壓下來也疼。', '掌櫃的字我認不得，紅條我認得。', '上午去院子裝車，下午回來碼貨。'],
    warm: ['重的給我，你拿那包紙就好。', '等你下回來，我請你吃碗麵。'] });
