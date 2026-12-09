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
  defObj(O.WJ_PAW, 16, 16, 2, 1, (g, v) => {
    const c = SEASON === 3 ? '#8a93a0' : '#3a2c22';
    paw(g, 2 + v * 2, 9, c); paw(g, 9 - v, 4 + v * 3, c);
  });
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
  defObj(O.WJ_ZHI, 16, 20, 1, 2, (g, v, f) => {
    sh(g, 2, 17, 12);
    R(g, f ? 'rgba(200,255,230,.22)' : 'rgba(200,255,230,.12)', 0, 2, 16, 15);
    R(g, OUT, 7, 9, 3, 9); R(g, '#d8d0b0', 8, 10, 1, 7);
    for (const [y, w, c, l] of [[4, 12, '#7ad0b0', '#c8ffe8'], [8, 9, '#5ab894', '#a8f0d0'], [12, 6, '#4aa080', '#90e0c0']]) {
      const x = 8 - (w >> 1); R(g, OUT, x - 1, y - 1, w + 2, 4); R(g, c, x, y, w, 2); R(g, l, x, y, w - 2, 1); R(g, f ? '#ffffff' : l, x + 1, y + 1, 1, 1);
    }
    if (f) { R(g, '#ffffff', 2, 3, 1, 1); R(g, '#e8fff4', 13, 7, 1, 1); R(g, '#e8fff4', 4, 13, 1, 1); }
  });
  // 露出的骨層：泥裡拱出幾根巨骨、一塊脊椎
  defObj(O.WJ_BONEBED, 16, 18, 1, 1, (g) => {
    sh(g, 0, 15, 16); R(g, '#3a2c20', 0, 13, 16, 3);
    for (const [x, h] of [[2, 10], [6, 13], [11, 9]]) { R(g, OUT, x - 1, 15 - h, 4, h); R(g, '#e6dcc4', x, 16 - h, 2, h - 2); R(g, '#c8bca0', x + 1, 17 - h, 1, h - 3); R(g, '#f6eedc', x, 16 - h, 1, 2); }
    R(g, OUT, 3, 10, 11, 3); R(g, '#d8ccb0', 4, 11, 9, 1); for (const x of [5, 8, 11]) R(g, '#8a7e66', x, 11, 1, 1);
  });
  // 商隊的大車：篷布、兩個輪子、車轅（寬兩格，右半 O.WIDE）
  defObj(O.WJ_WAGON, 32, 28, 2, 1, (g, v) => {
    sh(g, 2, 25, 28);
    const cl = v ? ['#a8946a', '#c8b48a', '#8a7650'] : ['#7a8a9a', '#9aaabb', '#5a6a7a'];
    R(g, OUT, 3, 4, 24, 15); R(g, cl[0], 4, 5, 22, 13); R(g, cl[1], 4, 5, 22, 2); R(g, cl[2], 4, 16, 22, 1);
    for (const x of [9, 15, 21]) R(g, cl[2], x, 5, 1, 12);
    R(g, OUT, 2, 17, 26, 4); R(g, '#7a5232', 3, 18, 24, 2); R(g, '#9a6a42', 3, 18, 24, 1);
    for (const x of [5, 20]) { R(g, OUT, x, 19, 7, 7); R(g, '#4a3424', x + 1, 20, 5, 5); R(g, '#8a6a4a', x + 3, 22, 1, 1); R(g, '#6a4a32', x + 1, 22, 5, 1); }
    R(g, OUT, 27, 18, 5, 2); R(g, '#7a5232', 28, 18, 4, 1);   // 車轅
    R(g, OUT, 6, 0, 1, 5); R(g, v ? '#b03a3a' : '#3a5ab0', 7, 0, 4, 3);   // 小旗
  });
  // 騾子：側身，馱著鞍
  defObj(O.WJ_MULE, 16, 16, 1, 2, (g, v, f) => {
    sh(g, 2, 14, 12);
    const a = '#6a5a4a', A = '#4e4236';
    R(g, OUT, 2, 6, 11, 6); R(g, a, 3, 7, 9, 4); R(g, '#8a7a66', 3, 7, 9, 1);
    R(g, OUT, 11, 2 + f, 5, 6); R(g, a, 12, 3 + f, 3, 4); R(g, OUT, 12, 0 + f, 1, 3); R(g, OUT, 14, 0 + f, 1, 3); R(g, '#d8c8b0', 14, 6 + f, 1, 1);
    for (const x of [3, 5, 9, 11]) { R(g, OUT, x, 11, 2, 4); R(g, A, x, 11, 1, 3); }
    R(g, '#8a3a2a', 5, 6, 4, 3); R(g, '#b85a3a', 5, 6, 4, 1);   // 鞍
    R(g, OUT, 1, 7, 1, 4);
  });
  // 新車轍：路上兩道深溝
  defObj(O.WJ_RUT, 16, 16, 2, 1, (g, v) => {
    const c = 'rgba(60,40,24,.55)', l = 'rgba(200,170,120,.35)';
    for (const y of [4 + v, 11 + v]) { R(g, c, 0, y, 16, 2); R(g, l, 0, y + 2, 16, 1); }
  });
  // 小木牌：一根樁上釘一塊板；0 空、1 貼著單、2 貼著沒看過的新單（紅籤）
  defObj(O.WJ_WQB, 16, 22, 3, 1, (g, v) => {
    sh(g, 4, 19, 8); R(g, OUT, 7, 8, 3, 13); R(g, '#6b4424', 8, 9, 1, 11);
    R(g, OUT, 2, 2, 13, 9); R(g, '#a87446', 3, 3, 11, 7); R(g, '#c9a070', 3, 3, 11, 1); R(g, '#7a5232', 3, 9, 11, 1);
    if (v) { R(g, '#efe6cf', 4, 4, 4, 5); R(g, '#efe6cf', 9, 4, 4, 4); for (const y of [5, 7]) { R(g, '#5a5040', 5, y, 2, 1); R(g, '#5a5040', 10, y, 2, 1); } }
    if (v === 2) { R(g, OUT, 11, 0, 4, 5); R(g, '#d8433b', 12, 1, 2, 3); }
  });
  // 可疑的痕跡：壓倒的草、翻過的土、一角布
  defObj(O.WJ_FIND, 16, 14, 1, 1, (g) => {
    sh(g, 1, 11, 14); R(g, '#4a3a2c', 2, 8, 12, 4); R(g, '#6a5440', 3, 8, 9, 1);
    for (const x of [1, 4, 12, 14]) R(g, '#5a7a3a', x, 5, 1, 4);
    R(g, OUT, 7, 5, 5, 4); R(g, '#b8a47a', 8, 6, 3, 2); R(g, '#f2c94d', 10, 2, 1, 2);
  });
  // 暗記：石頭上刻著三道斜痕，石縫裡塞著東西；1 挖過
  defObj(O.GN_MARK, 16, 14, 2, 1, (g, v) => {
    sh(g, 1, 11, 14); R(g, OUT, 2, 3, 12, 9); R(g, '#7a7a82', 3, 4, 10, 7); R(g, '#9a9aa2', 3, 4, 8, 1); R(g, '#5a5a62', 3, 10, 10, 1);
    for (let i = 0; i < 3; i++) { R(g, '#3a3a40', 5 + i * 2, 5, 1, 1); R(g, '#3a3a40', 6 + i * 2, 6, 1, 1); R(g, '#3a3a40', 7 + i * 2, 7, 1, 1); }
    if (!v) { R(g, OUT, 10, 8, 5, 5); R(g, '#4a6a9a', 11, 9, 3, 3); R(g, '#7898c8', 11, 9, 2, 1); } else R(g, 'rgba(84,60,36,.6)', 9, 11, 6, 2);
  });
  // 暗徑：灌木下一道被踩出的窄路，巨大的蹄印；1 追過
  defObj(O.GN_TRAIL, 16, 16, 2, 1, (g, v) => {
    R(g, 'rgba(70,50,34,.55)', 5, 0, 6, 16);
    const c = v ? '#6a5a4a' : '#2e221a';
    for (const [x, y] of [[5, 2], [8, 7], [5, 12]]) { R(g, c, x, y, 2, 3); R(g, c, x + 3, y, 2, 3); }
    R(g, OUT, 11, 4, 4, 3); R(g, '#4e3a33', 12, 5, 2, 1);   // 刮在枝上的鬃毛
  });
  // 藥簍：翻倒的竹簍，草藥撒出來
  defObj(O.WJ_BASKET, 16, 14, 1, 1, (g) => {
    sh(g, 1, 11, 14); R(g, OUT, 2, 4, 9, 8); R(g, '#b89a5a', 3, 5, 7, 6); for (let y = 5; y < 11; y += 2) R(g, '#8a7040', 3, y, 7, 1);
    for (const [x, y] of [[11, 9], [13, 7], [12, 11], [14, 10]]) { R(g, '#3f8a4a', x, y, 2, 1); R(g, '#7fc97a', x, y - 1, 1, 1); }
  });
  // 橫木：一根粗木頭，綁著蒺藜
  defObj(O.WJ_LOG, 16, 12, 1, 1, (g) => {
    sh(g, 0, 9, 16); R(g, OUT, 0, 3, 16, 6); R(g, '#6b4424', 0, 4, 16, 4); R(g, '#8a5c34', 0, 4, 16, 1); R(g, '#c9a070', 0, 4, 2, 4);
    for (const x of [4, 9, 13]) { R(g, '#3a3430', x, 2, 1, 2); R(g, '#3a3430', x - 1, 3, 3, 1); R(g, '#3a3430', x, 8, 1, 2); }
  });
  // 探路的竹竿：細竹竿頂上一塊布條
  defObj(O.WJ_SCOUT, 16, 26, 1, 2, (g, v, f) => {
    sh(g, 5, 23, 6); R(g, OUT, 7, 2, 3, 22); R(g, '#a8a050', 8, 3, 1, 20);
    R(g, OUT, 9, 2, 6 + f, 5); R(g, '#c8503a', 10, 3, 4 + f, 3); R(g, '#e07a5a', 10, 3, 3, 1);
  });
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
