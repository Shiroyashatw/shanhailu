'use strict';
/* 第 36 批 VI：西山本區二的吃的的畫：物品圖示（16×16 接 icons_fix.js 的 ICON_FIX；地上與舊介面用的 8×8 從 16×16 每 2×2 取一格縮出來）、
 * 五種採集點（薰草叢、旱麥、沙瓜藤、蕨叢、溪邊蝦簍；採過換成採剩的樣子）。物件編號 6740–6759。 */
Object.assign(O, { GN_XSB_XUN: 6740, GN_XSB_MAI: 6741, GN_XSB_GUA: 6742, GN_XSB_JUE: 6743, GN_XSB_XIA: 6744 });
(function () {
  const d = (id, n) => { ODEF[id] = { n, b: true, s: false, l: 0, t: '' }; };
  d(O.GN_XSB_XUN, '薰草叢'); d(O.GN_XSB_MAI, '旱麥'); d(O.GN_XSB_GUA, '沙瓜藤'); d(O.GN_XSB_JUE, '蕨叢'); d(O.GN_XSB_XIA, '蝦簍');
})();

/* ---------- 物品圖示 16×16（o 是外框） ---------- */
const XSB_ICON = {
  // 蠃魚：青黑的長身，背鰭張得像鳥翅
  xsb_sao: [['................', '.......oo.......', '......oWWo......', '.....oWwwWo.....', '....oowwwwoo....', '..ooddddddddoo.o', '.odkddddddddddoo', 'oddddddddddddodo', '.oLLLLLLLLLLddoo', '..ooLLLLLLLLoo.o', '....oooooooo....', '................', '................', '................', '................', '................'],
    { d: '#3e5a56', L: '#8aa6a0', W: '#c8d4d0', w: '#6a8a84', k: '#f0e8c0' }],
  // 冉遺魚：粉紅的魚身、蛇一樣的頭，肚下六隻小腳
  xsb_ranyi: [['................', '................', '................', '.oo.............', 'oppo..oooooo..oo', 'opkpoopppppppopo', '.oppppppppppppo.', '..oPPPPPPPPPPpo.', '.oPPPPPPPPPPPPoo', '..oooooooooooo.o', '...f.f..f.f.f.f.', '..f.f..f.f.f.f..', '................', '................', '................', '................'],
    { p: '#d87a8a', P: '#f0b8c0', k: '#20182a', f: '#a85a6a' }],
  // 溪石斑：褐黃的身子，一身黑斑
  xsb_shiban: [['................', '................', '................', '................', '......oooo......', '....ooyyyyoo...o', '..ooykyyyyyyo.oo', '.oykyybyyybyyooo', '.oyyyyyyyyyyyyo.', '.oYYbYYYbYYYyooo', '..ooYYYYYYYYo.oo', '....oooooooo...o', '................', '................', '................', '................'],
    { y: '#b89850', Y: '#e0c888', b: '#3a2a1a', k: '#101010' }],
  // 溪蝦：彎成一個鉤，透著青灰
  xsb_xia: [['................', '................', '..a.........a...', '...a.......a....', '....oooooo......', '...osssssso.....', '..osSsSsSsso....', '..osssssssso....', '...ooooosssso...', '.......osssso...', '......osssso....', '.....osSsso.....', '....ottto.......', '....ooooo.......', '................', '................'],
    { s: '#8aa0a8', S: '#b8ccd0', t: '#c87a5a', a: '#6a7a80' }],
  // 蟾腿：剝了皮的一對後腿，粉白的肉
  xsb_chantui: [['................', '................', '.....oooo.......', '....ommmmo......', '....ommMmo......', '.....ommmo......', '.....ommmmo.....', '......ommmo.....', '......ommmmo....', '.......ommmo....', '.......ommmmo...', '......oommmoo...', '.....omo.omomo..', '.....oo..oo.oo..', '................', '................'],
    { m: '#e0b0a0', M: '#f8d8cc' }],
  // 薰草：細長的葉，頂上一串紫花
  xsb_xuncao: [['................', '.......vv.......', '......vVvv......', '......vvVv......', '.......vv.......', '.......gg.......', '...g...gg...g...', '...gg..gg..gg...', '....gg.gg.gg....', '.....gggggg.....', '...gg.gggg.gg...', '......gggg......', '.......gg.......', '......bbbb......', '................', '................'],
    { v: '#8a5aa8', V: '#c8a0e0', g: '#5a8a4a', b: '#6a5040' }],
  // 旱麥：兩支麥穗
  xsb_mai: [['................', '......y...y.....', '.....yYy.yYy....', '.....yyy.yyy....', '.....yYy.yYy....', '.....yyy.yyy....', '.....yYy.yYy....', '......y...y.....', '......c...c.....', '......c..c......', '.......cc.......', '.......c........', '......cc........', '.....c..........', '................', '................'],
    { y: '#d8b050', Y: '#f0d890', c: '#a88a40' }],
  // 沙瓜：一顆綠皮黃紋的小瓜
  xsb_gua: [['................', '................', '........bb......', '.......b........', '.....oooooo.....', '...ooGgGgGgoo...', '..oGgGgGgGgGgo..', '..ogGgGgGgGgGo..', '.oGgGgGgGgGgGgo.', '.ogGgGgGgGgGgGo.', '.oGgGgGgGgGgGgo.', '..ogGgGgGgGgGo..', '..ooGgGgGgGgoo..', '....oooooooo....', '................', '................'],
    { G: '#5a8a3a', g: '#d8c060', b: '#6a5a30' }],
  // 蕨菜：三根捲起頭的嫩芽
  xsb_jue: [['................', '..ggg...ggg.....', '.g...g.g...g....', '.g.gg..g.gg..ggg', '..gg....gg..g..g', '...g.....g..g.gg', '...g.....g...gg.', '...g.....g....g.', '...G.....G....G.', '...G.....G....G.', '...G.....G....G.', '....G...G....G..', '.....GGGG...G...', '.......GGGGG....', '................', '................'],
    { g: '#7ab848', G: '#4a7a30' }],
  // 關後燒：一口黑陶酒罈，紅布封口
  xsb_jiu: [['................', '......rrrr......', '.....rRRRRr.....', '......oooo......', '.....okkkko.....', '....okkkkkko....', '...okkKkkkkko...', '..okkKkkkkkkko..', '..okKkkwwwkkko..', '..okKkkwkwkkko..', '..okkkkwwwkkko..', '...okkkkkkkko...', '....okkkkkko....', '.....oooooo.....', '................', '................'],
    { r: '#a82a22', R: '#d84a3a', k: '#3a3230', K: '#6a6260', w: '#e8d8b8' }],
  // 白虎酥：圓餅，金黃的皮上烙著三道黑紋
  xsb_subing: [['................', '................', '................', '.....oooooo.....', '...ooyyyyyyoo...', '..oyyYyyyyYyyo..', '..oyybyybyybyo..', '.oyyybyybyybyyo.', '.oyyyybyybyyyyo.', '.oyYyybyybyyYyo.', '..oyyyyyyyyyyo..', '..oYyyyyyyyyYo..', '...ooyyyyyyoo...', '.....oooooo.....', '................', '................'],
    { y: '#e0b060', Y: '#f8e0a0', b: '#4a2a1a' }],
  // 炒麵：一個束口的布袋，口上灑出一點麵
  xsb_chaomian: [['................', '................', '.......ww.......', '......wwww......', '......oCCo......', '.....oCttCo.....', '....oCCCCCCo....', '...occCCCCCCo...', '..occCCCCCCCCo..', '..occCCCCCCCCo..', '..occCCCCCCCCo..', '..occcCCCCCCCo..', '...occcccCCCo...', '....ooooooooo...', '................', '................'],
    { C: '#b8a080', c: '#8a7458', t: '#5a4030', w: '#f0e0b8' }],
  // 鹽焗魚：白鹽堆裡露出一條烤黃的魚
  r_xsb_yanji: [['................', '................', '................', '................', '.........oo.....', '...ooooooyyo..o.', '..oyyyyyyyyyooo.', '..okyyyyyyyyyyo.', '...oYYYYYYYYoooo', '.wwwooooooooowww', 'wWwwwWwwwwWwwwWw', 'wwwwwwwWwwwwwwww', '.wwWwwwwwwWwwww.', '..wwwwwwwwwwww..', '................', '................'],
    { y: '#d8a050', Y: '#f0d090', k: '#101010', w: '#e8e8e0', W: '#ffffff' }],
  // 冉遺魚羹：白瓷碗裡一碗粉白的羹，浮著蔥花
  r_xsb_ranyi: [['................', '.......w...w....', '......w...w.....', '.......w...w....', '................', '..oooooooooooo..', '.oPPPgPPPPgPPPo.', '.oPpPPPPgPPpPPo.', '.oWWWWWWWWWWWWo.', '..oWWWbWWbWWWo..', '..oWWWWWWWWWWo..', '...oWWWWWWWWo...', '....oooooooo....', '.....oWWWWo.....', '.....oooooo.....', '................'],
    { P: '#f0c8c8', p: '#d89098', g: '#5fa04a', W: '#e8eef0', b: '#5a7aa8', w: '#d8e0e8' }],
  // 白虎大鍋燴：黑鐵大鍋，肉塊與菜
  r_xsb_daguo: [['................', '.....w....w.....', '......w....w....', '.....w....w.....', '..oo........oo..', '.okoooooooooooko', '.okmmgMmmgmmMko.', '.okmMmmrmmMmrko.', '..okgmmmMmmgko..', '..okkkkkkkkkkko.', '...okkkkkkkkko..', '....okkkkkkko...', '.....ooooooo....', '......o...o.....', '................', '................'],
    { k: '#3a3640', m: '#a86a4a', M: '#d89a6a', g: '#6aa04a', r: '#e8e0d0', w: '#d8e0e8' }],
  // 豆麥飯：粗陶碗，麥飯上點著黃豆
  r_xsb_maifan: [['................', '................', '.......w..w.....', '......w..w......', '....oooooooo....', '..ooyyyyyyyyoo..', '.oyyByyyyByyyyo.', '.oyyyyyByyyyByo.', '.ocyyByyyyyyyyo.', '..occcccccccco..', '..occcccccccco..', '...occcccccco...', '....oocccccoo...', '.....oooooo.....', '................', '................'],
    { y: '#e0c890', B: '#e8b030', c: '#8a5a3a', w: '#d8e0e8' }],
  // 蕨菜溪蝦湯：青花碗，清湯裡兩隻紅蝦、一段綠蕨
  r_xsb_xiatang: [['................', '.......w..w.....', '......w..w......', '................', '..oooooooooooo..', '.oaaaaraaaaaaao.', '.oaarrraagggaao.', '.oaaaraaaagaaao.', '.oWWWWWWWWWWWWo.', '..oWbWWWbWWWbo..', '..oWWWWWWWWWWo..', '...oWWWWWWWWo...', '....oooooooo....', '.....oWWWWo.....', '.....oooooo.....', '................'],
    { a: '#c8d8c0', r: '#e05a3a', g: '#5fa04a', W: '#e8eef0', b: '#3a6aa8', w: '#d8e0e8' }],
  // 壕溝亂燉：一隻凹了的鐵飯盒，裡頭糊成一團
  r_xsb_luan: [['................', '......w...w.....', '.....w...w......', '................', '.ooooooooooooo..', '.oCcmCCcmCCco...', '.occCmCCcCmCco..', '.oCmCCcmCCcCco..', '.osssssssssssso.', '.ossSssssssSsso.', '.osssssssssssso.', '..ossssssssssso.', '...ooooooooooo..', '................', '................', '................'],
    { C: '#b89a70', c: '#8a6a48', m: '#a85a3a', s: '#7a7e86', S: '#a8acb4', w: '#d8e0e8' }]
};
for (const id in XSB_ICON) {
  const [rows, pal] = XSB_ICON[id], ic = id.replace('r_', '');
  ICON_FIX[id] = () => fixPX(rows, Object.assign({ o: '#1e1a22' }, pal));
  // 8×8：每 2×2 取第一個不透明的格子
  ICONS[ic] = [Array.from({ length: 8 }, (_, y) => Array.from({ length: 8 }, (_, x) => [rows[y * 2][x * 2], rows[y * 2][x * 2 + 1], rows[y * 2 + 1][x * 2], rows[y * 2 + 1][x * 2 + 1]].find(ch => ch !== '.') || '.').join('')), id === 'xsb_jue' ? Object.assign({}, pal, { G: '#3e6a28' }) : pal];   // 蕨菜的小圖剛好縮得跟新圖一樣，深一點分得出
}

/* ---------- 採集點：採過的變體 1 剩根或空簍 ---------- */
const XSB_GN_PX = {
  [O.GN_XSB_XUN]: [XSB_ICON.xsb_xuncao[0], ['................', '................', '................', '................', '................', '................', '................', '................', '................', '................', '.......g........', '......ggg.......', '.....g.g.g......', '......bbbb......', '................', '................'], XSB_ICON.xsb_xuncao[1]],
  [O.GN_XSB_MAI]: [['..y...y...y.....', '.yYy.yYy.yYy....', '.yyy.yyy.yyy..y.', '.yYy.yYy.yYy.yYy', '..y...y...y..yyy', '..c...c...c..yYy', '..c...c...c...y.', '..c..c....c...c.', '...c.c...c....c.', '...cc....c...c..', '....c...cc...c..', '....c..c....c...', '...cc..c...cc...', '..bbbbbbbbbbbb..', '................', '................'],
    ['................', '................', '................', '................', '................', '................', '................', '................', '................', '..c...c...c...c.', '..c...c...c...c.', '..c...c...c...c.', '..c...c...c...c.', '..bbbbbbbbbbbbb.', '................', '................'], Object.assign({ b: '#7a6040' }, XSB_ICON.xsb_mai[1])],
  [O.GN_XSB_GUA]: [['................', '................', '..l.....l.......', '.lLl...lLl...l..', '..lvvvvvlvvvvLl.', '.....v.....v.l..', '....oooo...v....', '...oGgGgo.oooo..', '..oGgGgGgoGgGgo.', '..ogGgGgGogGgGo.', '..oGgGgGgoGgGgo.', '...oGgGgo.oooo..', '....oooo........', '................', '................', '................'],
    ['................', '................', '..l.....l.......', '.lLl...lLl...l..', '..lvvvvvlvvvvLl.', '.....v.....v.l..', '................', '................', '................', '................', '................', '................', '................', '................', '................', '................'], Object.assign({ l: '#6a9a3a', L: '#8ac050', v: '#4a6a2a' }, XSB_ICON.xsb_gua[1])],
  [O.GN_XSB_JUE]: [XSB_ICON.xsb_jue[0], ['................', '................', '................', '................', '................', '................', '................', '................', '................', '...G.....G....G.', '...G.....G....G.', '....G...G....G..', '.....GGGG...G...', '.......GGGGG....', '................', '................'], XSB_ICON.xsb_jue[1]],
  [O.GN_XSB_XIA]: [['................', '................', '................', '....nnnnnnn.....', '...nbnbnbnbn....', '..nbbnbnbnbbn...', '..nbsnbnbnsbn...', '.wnbbnbnbnbbnw..', 'wwnbnbsnbnbbnww.', 'wwwnbnbnbnbnwwww', 'wwwwnnnnnnnwwWww', 'wwWwwwwwwwwwwwww', 'wwwwwwWwwwwwwWww', '.wwwwwwwwwwwwww.', '................', '................'],
    ['................', '................', '................', '....nnnnnnn.....', '...nbnbnbnbn....', '..nbbnbnbnbbn...', '..nbbnbnbnbbn...', '.wnbbnbnbnbbnw..', 'wwnbnbbnbnbbnww.', 'wwwnbnbnbnbnwwww', 'wwwwnnnnnnnwwWww', 'wwWwwwwwwwwwwwww', 'wwwwwwWwwwwwwWww', '.wwwwwwwwwwwwww.', '................', '................'],
    { n: '#6a4a2a', b: '#a8844e', s: '#c87a5a', w: '#5a8ab0', W: '#a8c8e0' }]
};
{ const BR0 = buildRoadSprites; buildRoadSprites = function () {
  BR0();
  for (const id in XSB_GN_PX) { const [a, b, pal] = XSB_GN_PX[id]; defObj(+id, 16, 16, 2, 1, (g, v) => PX(g, v ? b : a, Object.assign({ o: OUT }, pal), 0, 0)); }
}; }
