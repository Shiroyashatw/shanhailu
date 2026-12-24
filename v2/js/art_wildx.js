'use strict';
/* V2-JC 野外地點的吸引力：物件 710–739 的定義與貼圖、兩樣新物品的圖示（獸王牙、霧心芝）。規則在 wildx.js。
 * 畫法照 art.js（俯視、16×16、左上受光、外框 OUT）。 */
Object.assign(O, { WJ_PAW: 710, WJ_CARCASS: 711, WJ_PREY: 712, WJ_ZHI: 713, WJ_BONEBED: 714, WJ_WAGON: 715, WJ_MULE: 716, WJ_RUT: 717, WJ_WQB: 718,
  WJ_FIND: 719, GN_MARK: 720, GN_TRAIL: 721, WJ_BASKET: 722, WJ_LOG: 723, WJ_SCOUT: 724 });
(function () {
  const d = (id, n, b, l, t) => { ODEF[id] = { n, b: !!b, s: false, l: l || 0, t: t || '' }; };
  d(O.WJ_PAW, '大爪痕', 0, 0, '一個比人手掌還大的爪印，踩得很深，往林子深處去。');
  d(O.WJ_CARCASS, '被咬死的狼', 0, 0, '一頭灰髯狼倒在路中間，喉嚨被一口咬開。咬牠的東西比牠大得多。');
  d(O.WJ_PREY, '撕開的獵物', 1, 0, '');
  d(O.WJ_ZHI, '霧心芝', 1, 2.4, '');
  d(O.WJ_BONEBED, '露出的骨層', 1, 0, '');
  d(O.WJ_WAGON, '商隊的大車', 1, 0, '篷布蓋得嚴嚴實實的大車，車轅上插著商號的小旗。');
  d(O.WJ_MULE, '騾子', 1, 0, '拉車的騾子低頭啃著路邊的草，耳朵一抖一抖的。');
  d(O.WJ_RUT, '新車轍', 0, 0, '路上壓出幾道又深又寬的新車轍，不是一兩輛車壓得出來的。');
  d(O.WJ_WQB, '小木牌', 1, 0, '');
  d(O.WJ_FIND, '可疑的痕跡', 1, 0, '');
  d(O.GN_MARK, '暗記', 1, 0, ''); d(O.GN_TRAIL, '暗徑', 1, 0, '');
  d(O.WJ_BASKET, '藥簍', 1, 0, '藥農的竹簍被翻倒了，草藥撒了一地。');
  d(O.WJ_LOG, '橫木', 1, 0, '一根粗木頭橫在路邊，綁著蒺藜。');
  d(O.WJ_SCOUT, '插著的竹竿', 1, 0, '路邊插了一根竹竿，頂上綁著一塊褪色的布條——探路的人留的記號。');
})();

function buildWjSprites() {
  const sh = (g, x, y, w) => { R(g, 'rgba(20,16,30,.2)', x + 1, y - 1, w - 2, 1); R(g, 'rgba(20,16,30,.24)', x, y, w, 2); };
  const paw = (g, x, y, c) => { R(g, c, x + 1, y + 2, 3, 3); R(g, c, x, y, 1, 2); R(g, c, x + 2, y - 1, 1, 2); R(g, c, x + 4, y, 1, 2); };
  // 大爪痕：兩個深陷的爪印
  defObj(O.WJ_PAW, 16, 16, 2, 1, DDD.WJ_PAW);
  // 被咬死的狼：灰毛側躺，喉嚨一灘血
  defObj(O.WJ_CARCASS, 16, 12, 1, 1, (g) => {
    sh(g, 1, 9, 14); R(g, '#6a1c1c', 1, 8, 6, 3); R(g, '#8a2a24', 2, 8, 3, 2);
    R(g, OUT, 2, 3, 13, 6); R(g, '#8e8c9a', 3, 4, 11, 4); R(g, '#b0aebb', 4, 4, 8, 1); R(g, '#66647a', 3, 7, 11, 1);
    R(g, OUT, 0, 4, 4, 4); R(g, '#8e8c9a', 1, 5, 2, 2); R(g, '#c03a30', 2, 7, 2, 1);   // 頭
    for (const x of [5, 7, 10, 12]) R(g, OUT, x, 9, 1, 2);
  });
  // 撕開的獵物：一頭鹿被撕開，骨架露出，地上大爪印
  defObj(O.WJ_PREY, 16, 14, 1, 1, (g) => {
    sh(g, 1, 11, 14); R(g, '#5a1a18', 1, 9, 14, 3); R(g, '#7a2a22', 3, 10, 8, 1);
    R(g, OUT, 2, 4, 12, 6); R(g, '#9a6a44', 3, 5, 10, 4); R(g, '#b8885a', 3, 5, 6, 1);
    for (const x of [5, 7, 9, 11]) { R(g, '#e8e0cc', x, 5, 1, 4); }   // 肋骨
    R(g, '#a02a24', 4, 7, 8, 1); R(g, OUT, 12, 1, 3, 4); R(g, '#9a6a44', 13, 2, 1, 2); R(g, '#d8cfb8', 14, 0, 1, 2);
  });
  // 霧心芝：一株發光的白綠靈芝，菌蓋一層層，邊緣透光；兩格亮暗交替
  defObj(O.WJ_ZHI, 16, 20, 1, 2, DDD.WJ_ZHI);
  // 露出的骨層：泥裡拱出幾根巨骨、一塊脊椎
  defObj(O.WJ_BONEBED, 16, 18, 1, 1, (g) => {
    sh(g, 0, 15, 16); R(g, '#3a2c20', 0, 13, 16, 3);
    for (const [x, h] of [[2, 10], [6, 13], [11, 9]]) { R(g, OUT, x - 1, 15 - h, 4, h); R(g, '#e6dcc4', x, 16 - h, 2, h - 2); R(g, '#c8bca0', x + 1, 17 - h, 1, h - 3); R(g, '#f6eedc', x, 16 - h, 1, 2); }
    R(g, OUT, 3, 10, 11, 3); R(g, '#d8ccb0', 4, 11, 9, 1); for (const x of [5, 8, 11]) R(g, '#8a7e66', x, 11, 1, 1);
  });
  // 商隊的大車：篷布、兩個輪子、車轅（寬兩格，右半 O.WIDE）
  defObj(O.WJ_WAGON, 32, 28, 2, 4, CCD.WJ_WAGON);
  // 騾子：側身，馱著鞍
  defObj(O.WJ_MULE, 16, 16, 1, 2, DDD.WJ_MULE);
  // 新車轍：路上兩道深溝
  defObj(O.WJ_RUT, 16, 16, 2, 1, DDD.WJ_RUT);
  // 小木牌：一根樁上釘一塊板；0 空、1 貼著單、2 貼著沒看過的新單（紅籤）
  defObj(O.WJ_WQB, 16, 22, 3, 1, DDD.WJ_WQB);
  // 可疑的痕跡：壓倒的草、翻過的土、一角布
  defObj(O.WJ_FIND, 16, 14, 1, 1, DDD.WJ_FIND);
  // 暗記：石頭上刻著三道斜痕，石縫裡塞著東西；1 挖過
  defObj(O.GN_MARK, 16, 14, 2, 1, DDD.GN_MARK);
  // 暗徑：灌木下一道被踩出的窄路，巨大的蹄印；1 追過
  defObj(O.GN_TRAIL, 16, 16, 2, 1, DDD.GN_TRAIL);
  // 藥簍：翻倒的竹簍，草藥撒出來
  defObj(O.WJ_BASKET, 16, 14, 1, 1, DDD.WJ_BASKET);
  // 橫木：一根粗木頭，綁著蒺藜
  defObj(O.WJ_LOG, 16, 12, 1, 1, DDD.WJ_LOG);
  // 探路的竹竿：細竹竿頂上一塊布條
  defObj(O.WJ_SCOUT, 16, 26, 1, 2, DDD.WJ_SCOUT);
  if (SEASON === 3) for (const id of [O.WJ_WAGON, O.WJ_WQB, O.GN_MARK]) for (const fs of OBJSPR[id].v) for (const c of fs) snowCap(c, id);
}

/* ---------- 物品圖示（16×16）：獸王牙、霧心芝。舊版借用爪痕與赤芝的圖，第二版另畫 ---------- */
const WJ_ICONS = {
  wj_kingfang: { size: 16, palette: { o: OUT, w: '#f4ecd8', W: '#d8ccb0', s: '#b0a488', r: '#8a2a24', y: '#e3b84a' }, rows: [
    '................', '.........oo.....', '........owwo....', '........owwo....', '.......owwWo....', '.......owwWo....', '......owwWso....', '......owwWso....',
    '.....owwWWso....', '.....owWWsso....', '....owWWsso.....', '...oyWsssoo.....', '..oyyysoo.......', '..orryyo........', '..orrro.........', '...ooo..........'] },
  wj_wuxin: { size: 16, palette: { o: OUT, a: '#4aa080', b: '#7ad0b0', c: '#c8ffe8', w: '#ffffff', s: '#d8d0b0', g: '#a8f0d0' }, rows: [
    '....g......g....', '.....oooooo.....', '...oobbbbbboo...', '..obcccbbbbbbo..', '..obbbwbbbbbbo..', '...oooaaaaooo...', '.g...oaaaao...g.', '....obbccbbo....',
    '...obbbwbbbbo...', '....oooaaooo....', '......osso......', '......osso......', '......osso......', '.....ossso......', '....oaaaaao.....', '.....ooooo......'] }
};
{ const RAW0 = SHL_ICONS.raw; SHL_ICONS.raw = (id) => WJ_ICONS[id] ? { rows: WJ_ICONS[id].rows.slice(), palette: Object.assign({}, WJ_ICONS[id].palette), size: 16 } : RAW0(id);
  const HAS0 = SHL_ICONS.has; SHL_ICONS.has = (id) => !!WJ_ICONS[id] || HAS0(id); }
ITEMS.king_fang.ic = 'wj_kingfang'; ITEMS.wu_xin_zhi.ic = 'wj_wuxin';
