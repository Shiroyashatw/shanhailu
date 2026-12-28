'use strict';
/* V2-R2a 三族祭典的畫（race_fest.js）：大鼓、日出石、木杖、水桶、大鍋、節旗、節攤、洗獸木槽、草料堆、燈籠竿、放羽高台、羽民的船、木樁、羽串、門口掛物、
 * 牽著走的披彩牲口與空小轎、飛出去的羽毛；九樣物品與圖示（物品要排在 tune50_eco.js 之前登記，race_fest.js 用得到 folk_act.js 所以排在後面）。物件 9920–9935。畫法照 art.js：16 格、外框 OUT、左上來光三階、地上橢圓影。 */
Object.assign(O, { WNR_DRUM: 9920, WNR_SUNST: 9921, WNR_ZHANG: 9922, WNR_WATER: 9923, WNR_POT: 9924, WNR_FLAG: 9925, WNR_STALL: 9926, WNR_TUB: 9927, WNR_HAY: 9928, WNR_LAMP: 9929,
  WNR_TAI: 9930, WNR_BOAT: 9931, WNR_PILE: 9932, WNR_FSTR: 9933, WNR_HOME: 9934, WNR_PREP: 9935 });
(function () {
  const d = (id, n, b, l, t, mini) => { ODEF[id] = { n, b: !!b, s: false, l: l || 0, t, mini }; };
  d(O.WNR_DRUM, '迎日大鼓', 1, 0, '一人高的牛皮大鼓，鼓面畫著一輪紅日。', '#c8402e');
  d(O.WNR_SUNST, '日出石', 1, 0, '一塊圓頂的大石頭，朝東那一面磨得發亮，太陽一出來就先照到它。', '#e8a040');
  d(O.WNR_ZHANG, '木杖', 1, 0, '插在地上的一根木杖，頂上留著兩三片葉子，繫著布條。', '#8ab050');
  d(O.WNR_WATER, '遞水的木桶', 1, 0, '滿滿一桶涼水，桶邊掛著木勺。', '#6ab0d8');
  d(O.WNR_POT, '大鍋', 1, 3.2, '抬得動一頭牛的大鍋，底下燒著柴，湯滾得咕嘟響。', '#e8672e');
  d(O.WNR_FLAG, '節旗', 1, 0, '竹竿上飄著的旗。', '#e8a040');
  d(O.WNR_STALL, '節攤', 1, 0, '節裡才擺的攤。', '#c8a870');
  d(O.WNR_TUB, '洗獸的木槽', 1, 0, '長木槽裡裝滿井水，漂著幾片草葉，旁邊擺著刷子。', '#6ab0d8');
  d(O.WNR_HAY, '草料堆', 1, 0, '一堆剛割的草料，聞起來是甜的。', '#d8b850');
  d(O.WNR_LAMP, '燈籠竿', 1, 2.8, '節裡立的燈籠竿。', '#f0c050');
  d(O.WNR_TAI, '放羽台', 1, 0, '碼頭上最高的木台子，風從西北邊來，往海上去。', '#a87a54');
  d(O.WNR_BOAT, '羽民的船', 1, 0, '船身窄、船頭翹，帆是一片一片羽毛的樣子。', '#e8ecf4');
  d(O.WNR_PILE, '踏竿的木樁', 1, 0, '立在水裡的木樁，頂上只放得下一隻腳。', '#a87a54');
  d(O.WNR_FSTR, '羽串與風鈴', 1, 0, '一串串白羽毛和小風鈴，風一來就輕輕響。', '#d8e8f4');
  d(O.WNR_HOME, '門口的掛物', 1, 0, '', '#d8b870');
  d(O.WNR_PREP, '堆著的節貨', 1, 0, '備節用的木料、麻繩和布，還沒搭起來。', '#a87a54');
})();

const WNW = ['#5a3a26', '#7a5236', '#a07048', '#c8986a'], WNC5 = ['#e85a4a', '#f0b83a', '#5ab06a', '#4a9ad8', '#b070c8'];
const wnrSh = (g, x, y, w) => { R(g, 'rgba(20,16,30,.18)', x + 2, y, w - 4, 1); R(g, 'rgba(20,16,30,.28)', x, y + 1, w, 1); R(g, 'rgba(20,16,30,.18)', x + 2, y + 2, w - 4, 1); };
// 外框＋三階的圓角塊
const wnrBox = (g, x, y, w, h, c) => { R(g, OUT, x + 1, y, w - 2, h); R(g, OUT, x, y + 1, w, h - 2); R(g, c[1], x + 1, y + 1, w - 2, h - 2); R(g, c[2], x + 1, y + 1, w - 3, 1); R(g, c[2], x + 1, y + 1, 1, h - 3); R(g, c[0], x + 1, y + h - 2, w - 2, 1); R(g, c[0], x + w - 2, y + 2, 1, h - 3); };
const wnrDisc = (g, cx, cy, r, c) => { for (let y = -r; y <= r; y++) { const w = Math.round(Math.sqrt(r * r - y * y + r * .6)); R(g, c, cx - w, cy + y, w * 2 + 1, 1); } };
// 一根羽毛（6×9），tilt 搖一格
function wnrFeather(g, x, y, c, t) {
  R(g, OUT, x + 1 + t, y + 7, 1, 3); R(g, OUT, x + t, y, 4, 8); R(g, OUT, x - 1 + t, y + 2, 6, 4);
  R(g, c, x + 1 + t, y + 1, 2, 6); R(g, c, x + t, y + 2, 4, 4); R(g, '#ffffff', x + 1 + t, y + 1, 1, 5);
}
function buildRaceFestSprites() {
  // 大鼓：紅鼓身、鼓面一輪日
  defObj(O.WNR_DRUM, 30, 32, 1, 1, (g) => {
    wnrSh(g, 2, 28, 26); R(g, OUT, 4, 20, 4, 10); R(g, OUT, 22, 20, 4, 10); R(g, WNW[2], 5, 21, 2, 8); R(g, WNW[1], 23, 21, 2, 8);
    wnrDisc(g, 15, 14, 12, OUT); wnrDisc(g, 15, 14, 11, '#a82e24'); wnrDisc(g, 14, 13, 10, '#d04a38'); wnrDisc(g, 15, 14, 9, OUT); wnrDisc(g, 15, 14, 8, '#f4e4c0'); wnrDisc(g, 14, 13, 6, '#fff4dc');
    wnrDisc(g, 15, 14, 4, '#e8622e'); wnrDisc(g, 14, 13, 2, '#f8a040');
    for (const [x, y] of [[15, 7], [15, 21], [8, 14], [22, 14]]) R(g, '#e8622e', x, y, 1, 1);
    for (const [x, y] of [[6, 7], [23, 7], [6, 21], [23, 21]]) R(g, '#f0c850', x, y, 2, 2);
  });
  // 日出石：圓頂大石、金色的日紋
  defObj(O.WNR_SUNST, 30, 36, 1, 1, (g) => {
    wnrSh(g, 1, 32, 28);
    const row = [6, 9, 11, 12, 13, 13, 14, 14]; for (let y = 0; y < 31; y++) { const w = row[Math.min(7, y >> 1)]; R(g, OUT, 15 - w, 2 + y, w * 2, 1); }
    for (let y = 1; y < 30; y++) { const w = row[Math.min(7, y >> 1)] - 1; R(g, '#8a8290', 15 - w, 2 + y, w * 2, 1); R(g, '#aaa4b0', 15 - w, 2 + y, w * 2 - 6, 1); R(g, '#ccc8d0', 15 - w + 1, 2 + y, Math.max(2, w - 5), 1); R(g, '#6a6474', 15 + w - 3, 2 + y, 3, 1); }
    wnrDisc(g, 14, 16, 7, '#d88a2a'); wnrDisc(g, 14, 16, 5, '#f8c040'); wnrDisc(g, 13, 15, 2, '#fff0a8');
    for (const [x, y] of [[13, 6], [13, 25], [4, 15], [23, 15], [7, 9], [20, 9], [7, 22], [20, 22]]) R(g, '#f8c040', x, y, 2, 2);
    R(g, '#6a9a4a', 4, 31, 6, 2); R(g, '#8ab85a', 5, 31, 3, 1);
  });
  // 木杖 0–3 顏色不同的布條，4 是玩家插的（金穗）
  defObj(O.WNR_ZHANG, 16, 32, 5, 2, (g, v, f) => {
    const c = ['#e85a4a', '#f0b83a', '#4a9ad8', '#5ab06a', '#ffd860'][v], h = [1, 4, 2, 5, 0][v];
    wnrSh(g, 3, 28, 10); R(g, '#b09060', 5, 28, 6, 2); R(g, OUT, 6, h + 4, 4, 26 - h); R(g, WNW[2], 7, h + 5, 2, 24 - h); R(g, WNW[3], 7, h + 5, 1, 22 - h); R(g, WNW[1], 7, h + 14, 2, 1);
    for (const [x, y] of [[2, h + 3], [8, h + 1]]) { R(g, OUT, x + 1, y, 5, 5); R(g, OUT, x, y + 1, 7, 3); R(g, '#5a9a40', x + 1, y + 1, 5, 3); R(g, '#8ac858', x + 1, y + 1, 3, 1); R(g, '#8ac858', x + 1, y + 2, 1, 1); }
    R(g, OUT, 5, h + 10, 6, 4); R(g, c, 6, h + 11, 4, 2); R(g, OUT, 9 + f, h + 12, 4, 8); R(g, c, 10 + f, h + 13, 2, 6); R(g, '#ffffff', 10 + f, h + 13, 1, 2);
    if (v === 4) { R(g, OUT, 4, h + 12, 3, 6); R(g, '#e85a4a', 5, h + 13, 1, 4); }
  });
  // 水桶
  defObj(O.WNR_WATER, 18, 18, 1, 2, (g, v, f) => {
    wnrSh(g, 1, 14, 16); wnrBox(g, 2, 4, 14, 12, [WNW[1], WNW[2], WNW[3]]); for (const x of [6, 11]) R(g, WNW[1], x, 6, 1, 8);
    R(g, '#8a92a0', 3, 11, 12, 1); R(g, OUT, 2, 3, 14, 5); R(g, '#4a9ad8', 3, 4, 12, 3); R(g, '#a8e0f8', 4 + f * 3, 4, 4, 1); R(g, '#7cc4ec', 9 - f, 6, 4, 1);
    R(g, OUT, 12, 0, 3, 6); R(g, WNW[3], 13, 1, 1, 5);
  });
  // 大鍋：三塊石頭、火、黑鐵鍋、湯與蘿蔔片、熱氣
  defObj(O.WNR_POT, 32, 34, 1, 4, (g, v, f) => {
    wnrSh(g, 1, 30, 30); for (const x of [2, 24]) { R(g, OUT, x, 25, 7, 6); R(g, '#8a8290', x + 1, 26, 5, 4); R(g, '#b0aab8', x + 1, 26, 3, 1); }
    for (let i = 0; i < 4; i++) { const h = 4 + ((i + f) % 3) * 2, x = 8 + i * 4; R(g, '#e8522a', x, 31 - h, 4, h); R(g, '#f8a030', x + 1, 32 - h, 2, h - 1); R(g, '#fff0a0', x + 1, 29, 2, 2); }
    R(g, OUT, 3, 13, 26, 10); R(g, OUT, 5, 22, 22, 4); R(g, OUT, 8, 25, 16, 2); R(g, '#4a4654', 4, 14, 24, 8); R(g, '#4a4654', 6, 22, 20, 3); R(g, '#6e6a7c', 5, 16, 4, 6); R(g, '#8e8a9c', 5, 16, 2, 4); R(g, '#34303e', 23, 16, 4, 7);
    R(g, OUT, 2, 10, 28, 6); R(g, OUT, 4, 9, 24, 1); R(g, '#6e6a7c', 3, 11, 26, 4); R(g, '#d89048', 5, 11, 22, 3); R(g, '#f0b868', 6, 11, 14, 1);
    for (const [x, y, c] of [[8, 12, '#fff4dc'], [14, 13, '#f08a4a'], [19, 12, '#fff4dc'], [23, 13, '#7ab850'], [11, 13, '#7ab850']]) R(g, c, x + (f & 1), y, 2, 1);
    for (let i = 0; i < 3; i++) R(g, 'rgba(255,255,255,.5)', 9 + i * 6 + ((f + i) & 1), 1 + ((i * 3 + 8 - f * 2) % 8), 3, 2);
  });
  // 節旗：0 紅日旗 1 五彩繩 2 白羽旗；布在桿頂右側，飄兩格
  defObj(O.WNR_FLAG, 26, 38, 3, 2, (g, v, f) => {
    wnrSh(g, 8, 34, 10); R(g, OUT, 10, 1, 4, 35); R(g, WNW[2], 11, 2, 2, 33); R(g, WNW[3], 11, 2, 1, 31); R(g, '#f0c850', 10, 0, 4, 3);
    if (v === 1) { for (let i = 0; i < 5; i++) { const x = 13 + i * 2, y = 4 + ((i + f) & 1); R(g, OUT, x, y, 3, 15 - i); R(g, WNC5[i], x + 1, y + 1, 1, 12 - i); } R(g, '#f0c850', 13, 17, 3, 3); R(g, OUT, 14, 20, 1, 1); return; }
    const c = v ? ['#a8bccc', '#e4eef6', '#ffffff'] : ['#b83a2a', '#e8603a', '#f8a058'];
    for (let i = 0; i < 12; i++) { const y = 3 + ((((i + f * 2) >> 2) & 1)); R(g, OUT, 13 + i, y, 1, 14); R(g, i > 8 ? c[0] : c[1], 13 + i, y + 1, 1, 12); R(g, c[2], 13 + i, y + 1, 1, 1); }
    if (v) wnrFeather(g, 16, 5, '#7ab8e0', 0); else { wnrDisc(g, 18, 10, 3, '#fff0a0'); wnrDisc(g, 18, 10, 1, '#f8c040'); }
  });
  // 節攤：0 夸父（肉串、冰果）1 白民（彩繩、麥餅）2 羽民（羽織、羽扇）
  defObj(O.WNR_STALL, 24, 34, 3, 1, (g, v) => {
    const A = [['#c8402e', '#f0b050'], ['#4a86b8', '#fff4dc'], ['#7ab8c8', '#ffffff']][v];
    wnrSh(g, 1, 30, 22); for (const x of [2, 20]) { R(g, OUT, x, 8, 3, 23); R(g, WNW[2], x + 1, 9, 1, 21); }
    wnrBox(g, 1, 20, 22, 11, [WNW[1], WNW[2], WNW[3]]); R(g, '#f4e4c0', 2, 21, 20, 2);
    R(g, OUT, 0, 2, 24, 8); for (let i = 0; i < 6; i++) { R(g, A[i & 1], 1 + i * 4 - (i ? 1 : 0), 3, 4, 6); R(g, OUT, 1 + i * 4, 9, 3, 2); R(g, A[i & 1], 1 + i * 4, 9, 2, 1); } R(g, 'rgba(255,255,255,.4)', 1, 3, 22, 1);
    if (v === 0) { for (let i = 0; i < 3; i++) { const x = 4 + i * 3; R(g, WNW[3], x, 14, 1, 8); R(g, OUT, x - 1, 13, 3, 6); R(g, '#b85a34', x, 14, 1, 4); R(g, '#e89058', x, 14, 1, 1); } R(g, OUT, 13, 16, 8, 5); R(g, '#c8ecfc', 14, 17, 6, 3); R(g, '#e85a6a', 15, 17, 2, 2); R(g, '#e85a6a', 18, 18, 1, 1); }
    if (v === 1) { for (let i = 0; i < 5; i++) R(g, WNC5[i], 4 + i * 2, 12, 1, 7); for (const x of [5, 9]) { R(g, OUT, x - 1, 17, 3, 3); R(g, '#f8d050', x, 18, 1, 1); } R(g, OUT, 14, 16, 7, 5); R(g, '#d89a4a', 15, 17, 5, 3); R(g, '#f8d088', 15, 17, 4, 1); }
    if (v === 2) { R(g, OUT, 3, 12, 8, 9); R(g, '#dcebf6', 4, 13, 6, 7); R(g, '#ffffff', 4, 13, 2, 6); for (const y of [15, 17]) R(g, '#9ac0dc', 4, y, 6, 1); wnrFeather(g, 13, 12, '#f8c8d8', 0); wnrFeather(g, 17, 12, '#b8e0d0', 0); }
  });
  // 洗獸木槽
  defObj(O.WNR_TUB, 28, 18, 1, 2, (g, v, f) => {
    wnrSh(g, 1, 14, 26); wnrBox(g, 1, 4, 26, 12, [WNW[1], WNW[2], WNW[3]]); R(g, OUT, 2, 3, 24, 6); R(g, '#4a9ad8', 3, 4, 22, 4); R(g, '#8ad0f4', 5 + f * 2, 5, 6, 1); R(g, '#c8f0fc', 15 - f, 4, 5, 1); R(g, '#8ac858', 20, 6, 2, 1);
    for (const x of [8, 18]) R(g, WNW[1], x, 10, 1, 5); for (const [x, y] of [[4, 2], [7, 3], [21, 2]]) { R(g, '#ffffff', x, y + f, 2, 2); }
  });
  // 草料堆
  defObj(O.WNR_HAY, 20, 18, 1, 1, (g) => {
    wnrSh(g, 1, 14, 18); for (let y = 0; y < 13; y++) { const w = Math.min(9, 3 + y); R(g, OUT, 10 - w, 3 + y, w * 2, 1); if (y) { R(g, '#c89a38', 11 - w, 3 + y, w * 2 - 2, 1); R(g, '#e8c058', 11 - w, 3 + y, w, 1); } }
    for (let i = 0; i < 14; i++) R(g, i % 3 ? '#f8e08a' : '#a87a28', 3 + (i * 5) % 13, 7 + (i * 3) % 8, 2, 1); R(g, '#8ab850', 8, 4, 2, 2);
  });
  // 燈籠竿：0 橘 1 金 2 青白
  defObj(O.WNR_LAMP, 18, 34, 3, 2, (g, v, f) => {
    const c = [['#d8502a', '#f88a3a', '#ffe088'], ['#c88a20', '#f4c040', '#fff0a8'], ['#5aa0c0', '#a8dcf0', '#ffffff']][v];
    wnrSh(g, 4, 30, 10); R(g, OUT, 7, 3, 4, 29); R(g, WNW[2], 8, 4, 2, 27); R(g, WNW[3], 8, 4, 1, 25); R(g, OUT, 5, 5, 8, 2);
    for (const x of [0, 10]) { const y = 7 + (f && x ? 1 : 0); R(g, OUT, x + 1, y, 6, 9); R(g, OUT, x, y + 2, 8, 5); R(g, c[0], x + 2, y + 1, 4, 7); R(g, c[1], x + 1, y + 2, 6, 5); R(g, c[2], x + 2, y + 3, 3, 3); R(g, '#f0c850', x + 3, y + 9, 2, 2); }
  });
  // 放羽台：高腳木台、梯子、頂上插羽
  defObj(O.WNR_TAI, 34, 52, 1, 2, (g, v, f) => {
    wnrSh(g, 2, 48, 30); for (const x of [4, 26]) { R(g, OUT, x, 18, 4, 32); R(g, WNW[2], x + 1, 19, 2, 30); R(g, WNW[3], x + 1, 19, 1, 28); }
    for (const y of [28, 38]) { R(g, OUT, 6, y, 22, 3); R(g, WNW[1], 7, y + 1, 20, 1); }
    R(g, OUT, 12, 20, 10, 30); R(g, '#8a7460', 14, 20, 6, 29); for (let y = 22; y < 49; y += 4) { R(g, WNW[3], 13, y, 8, 2); R(g, WNW[1], 13, y + 1, 8, 1); } R(g, WNW[2], 12, 20, 2, 29); R(g, WNW[2], 20, 20, 2, 29);
    wnrBox(g, 1, 15, 32, 6, [WNW[1], WNW[2], WNW[3]]); for (const x of [2, 30]) { R(g, OUT, x - 1, 5, 4, 11); R(g, WNW[3], x, 6, 2, 9); } R(g, OUT, 3, 7, 28, 3); R(g, '#f4f0e8', 4, 8, 26, 1);
    for (let i = 0; i < 4; i++) wnrFeather(g, 6 + i * 6, 9, ['#ffffff', '#b8dcf0', '#f8d0dc', '#c8ecd8'][i], f && i & 1 ? 1 : 0);
  });
  // 羽民的船：窄身翹頭、羽帆
  defObj(O.WNR_BOAT, 72, 66, 1, 2, (g, v, f) => {
    R(g, 'rgba(20,40,70,.35)', 6, 60, 58, 3); R(g, 'rgba(255,255,255,.55)', 4 + f * 2, 62, 14, 1); R(g, 'rgba(255,255,255,.55)', 44 - f * 2, 63, 18, 1);
    R(g, OUT, 34, 2, 4, 46); R(g, WNW[2], 35, 3, 2, 44); R(g, WNW[3], 35, 3, 1, 44);
    for (let i = 0; i < 6; i++) { const y = 5 + i * 6, w = [14, 20, 24, 26, 26, 22][i], x = 38 + f; R(g, OUT, x, y, w, 7); R(g, OUT, x, y + 1, w + 2, 5); R(g, i & 1 ? '#cfe2f0' : '#ffffff', x, y + 1, w, 5); R(g, '#a8c8e0', x + 2, y + 5, w - 3, 1); R(g, '#e8f4fc', x + 1, y + 2, w - 6, 1); }
    for (let i = 0; i < 4; i++) { const y = 11 + i * 7, w = [8, 13, 17, 19][i]; R(g, OUT, 33 - w, y, w, 7); R(g, i & 1 ? '#dcebf6' : '#ffffff', 34 - w, y + 1, w - 1, 5); R(g, '#a8c8e0', 34 - w, y + 5, w - 2, 1); }
    R(g, OUT, 2, 38, 6, 8); R(g, OUT, 62, 38, 7, 8); R(g, OUT, 4, 45, 64, 6); R(g, OUT, 7, 50, 58, 5); R(g, OUT, 12, 54, 48, 5);
    R(g, WNW[3], 3, 39, 4, 6); R(g, WNW[3], 63, 39, 5, 6); R(g, WNW[2], 5, 46, 62, 4); R(g, WNW[3], 5, 46, 60, 1); R(g, WNW[2], 8, 50, 56, 4); R(g, WNW[1], 13, 54, 46, 4); R(g, '#7ab8e0', 8, 49, 56, 2); R(g, '#ffffff', 8, 49, 40, 1);
    R(g, '#ffffff', 60, 52, 2, 2); R(g, '#2a2233', 61, 52, 1, 1);
    for (const x of [2, 65]) wnrFeather(g, x, 30, '#f8d0dc', 0);
  });
  // 踏竿的木樁：0 低 1 中 2 高
  defObj(O.WNR_PILE, 16, 26, 3, 2, (g, v, f) => {
    const y = [11, 7, 3][v]; R(g, 'rgba(20,40,70,.35)', 1, 21, 14, 3); R(g, OUT, 3, y + 1, 10, 22 - y); R(g, OUT, 4, y, 8, 1); R(g, WNW[2], 4, y + 4, 8, 18 - y); R(g, WNW[3], 4, y + 4, 2, 17 - y); R(g, WNW[1], 10, y + 4, 2, 18 - y);
    R(g, '#e8c898', 4, y + 1, 8, 3); R(g, '#f8e4c0', 5, y + 1, 4, 1); R(g, WNW[2], 7, y + 2, 2, 1); R(g, WNC5[[2, 1, 0][v]], 4, y + 6, 8, 2);
    R(g, 'rgba(255,255,255,.7)', 1 + f, 22, 5, 1); R(g, 'rgba(255,255,255,.7)', 10 - f, 23, 5, 1);
  });
  // 羽串與風鈴：兩根細竿拉一條繩
  defObj(O.WNR_FSTR, 32, 30, 1, 2, (g, v, f) => {
    wnrSh(g, 1, 26, 6); wnrSh(g, 25, 26, 6); for (const x of [2, 27]) { R(g, OUT, x, 2, 3, 26); R(g, WNW[3], x + 1, 3, 1, 24); }
    R(g, OUT, 4, 5, 24, 1); for (let i = 0; i < 3; i++) wnrFeather(g, 5 + i * 9, 6, ['#ffffff', '#b8dcf0', '#f8d0dc'][i], (f + i) & 1);
    for (const x of [11, 20]) { R(g, OUT, x, 6, 1, 3); R(g, OUT, x - 1, 9, 4, 4); R(g, '#f0c850', x, 9, 2, 3); R(g, OUT, x, 13, 1, 2 + f); }
  });
  // 外地同族人門口掛的：0 小木杖 1 彩繩鈴鐺 2 羽與風鈴
  defObj(O.WNR_HOME, 16, 24, 3, 2, (g, v, f) => {
    wnrSh(g, 4, 20, 8); R(g, OUT, 7, 2, 3, 20); R(g, WNW[2], 8, 3, 1, 18); R(g, OUT, 7, 2, 7, 3); R(g, WNW[3], 8, 3, 5, 1);
    if (v === 0) { R(g, OUT, 11, 5, 3, 11); R(g, WNW[3], 12, 5, 1, 10); R(g, '#8ac858', 10, 5, 2, 2); R(g, '#5a9a40', 13, 6, 2, 2); R(g, '#e85a4a', 11 + f, 10, 3, 2); }
    if (v === 1) { for (let i = 0; i < 4; i++) R(g, WNC5[i], 10 + i, 5, 1, 7 + ((i + f) & 1)); R(g, OUT, 10, 12, 4, 4); R(g, '#f8d050', 11, 13, 2, 2); }
    if (v === 2) wnrFeather(g, 10, 5, '#ffffff', f);
  });
  // 節前節後：木料、麻繩、布捲
  defObj(O.WNR_PREP, 22, 18, 1, 1, (g) => {
    wnrSh(g, 1, 14, 20); for (const [x, y] of [[1, 9], [8, 9], [4, 4]]) { R(g, OUT, x, y, 13, 6); R(g, WNW[2], x + 1, y + 1, 11, 4); R(g, WNW[3], x + 1, y + 1, 9, 1); R(g, '#f0d0a0', x + 9, y + 1, 3, 4); R(g, WNW[1], x + 10, y + 2, 1, 2); }
    R(g, OUT, 15, 2, 6, 8); R(g, '#e8603a', 16, 3, 4, 6); R(g, '#f8a058', 16, 3, 2, 5);
  });
  if (SEASON === 3) for (const id of [O.WNR_HOME]) for (const fs of OBJSPR[id].v) for (const c of fs) snowCap(c, id);
}
{ const B0 = buildRoadSprites; buildRoadSprites = function () { B0(); buildRaceFestSprites(); }; }

/* ---------- 牽著走的牲口與空小轎（DEF 的 wnrB） ---------- */
const WNR_BS = new Map();
function wnrBeastCv(b, d, fr, deco) {
  const key = b + d + fr + deco; let c = WNR_BS.get(key); if (c) return c; let g; [c, g] = mkc(28, 26);
  if (b === 'jiao') {   // 空小轎：紅頂金穗，簾子開著，裡頭一塊黃墊子
    R(g, OUT, 0, 17, 28, 3); R(g, WNW[3], 1, 18, 26, 1); R(g, OUT, 5, 5, 18, 18); R(g, '#d04a38', 6, 6, 16, 16); R(g, '#5a2a30', 9, 9, 10, 10); R(g, '#f8d050', 9, 16, 10, 3); R(g, '#fff0a8', 10, 16, 6, 1); R(g, '#f08058', 6, 6, 2, 15); R(g, '#a02e24', 20, 6, 2, 16);
    R(g, OUT, 3, 3, 22, 4); R(g, OUT, 7, 1, 14, 3); R(g, '#f0b83a', 4, 4, 20, 2); R(g, '#d04a38', 8, 2, 12, 2); R(g, '#f0b83a', 12, 0, 4, 2); for (let i = 0; i < 5; i++) R(g, '#f8d050', 5 + i * 4, 7 + ((i + fr) & 1), 1, 3);
  } else {
    if (b === 's3cow' || b === 's3sheep') { const im = charSprite({ spr: b, fur: b === 's3cow' ? '#a8743a' : '#3a3430' }); g.save(); if (!d) { g.translate(28, 0); g.scale(-1, 1); } g.drawImage(im, 6, 25 - im.height + (fr & 1 ? -1 : 0)); g.restore(); }
    else g.drawImage(mtFrame(b, d, 0, fr < 2 ? 's' + fr : 'w' + (fr - 2), 1), 2, 4);
    if (deco) {   // 背上搭一條五彩繩，頸下一顆鈴
      const px = g.getImageData(0, 0, 28, 26).data, solid = (x, y) => px[(y * 28 + x) * 4 + 3] > 200, mid = 14;
      for (let i = 0; i < 6; i++) { const x = mid - 5 + i * 2; let y = 0; while (y < 25 && !solid(x, y)) y++; if (y < 20) R(g, WNC5[i % 5], x, y + 1, 2, 3); }
      const nx = d ? 19 : 8; let y = 8; while (y < 20 && !solid(nx, y)) y++; if (y < 20) { R(g, OUT, nx - 1, y + 5, 4, 4); R(g, '#f8d050', nx, y + 6, 2, 2); }
    }
  }
  WNR_BS.set(key, c); return c;
}
{ const D0 = drawEnt; drawEnt = function (e, p, now) {
  const d = e.k !== 'mon' && DEF[e.def], b = d && d.wnrB; if (!b) return D0(e, p, now);
  const sx = Math.round(p[0] * 16 - camx), sy = Math.round(p[1] * 16 - camy), mv = ANIM.get(e.id), go = mv && mv.type === 'move';
  const fr = b === 'jiao' ? ((now / 300) | 0) % 2 : go ? 2 + ((now / 140) | 0) % 4 : ((now / 600 + (strH(e.id) % 3)) | 0) % 2;
  wnrSh(vg, sx + 1, sy + 12, 15); vg.drawImage(wnrBeastCv(b, e.fx > 0 ? 1 : 0, fr, S.t % 1440 >= 660 || !wnrWashing() ? 1 : 0), sx - 6, sy - 10 - (b === 'jiao' ? 1 : 0));
}; }
/* ---------- 飛出去的羽毛：放羽那一刻起，一片片往東南 ---------- */
let WNR_FLY = [];   // [x 格, y 格, 起飛 ms, 色]
const wnrFly = (x, y, n) => { const t = performance.now(); for (let i = 0; i < n; i++) WNR_FLY.push([x + (i % 3) * .3, y - 2, t + i * 260, ['#ffffff', '#b8dcf0', '#f8d0dc', '#fff0c0'][i % 4]]); };
{ const F0 = MAPS.heishui.fx; MAPS.heishui.fx = function (now, x0, y0, x1, y1, na, ph) {
  if (F0) F0.apply(this, arguments); if (ph || !WNR_FLY.length) return; WNR_FLY = WNR_FLY.filter(f => now - f[2] < 7000);
  for (const [x, y, t0, c] of WNR_FLY) { const t = (now - t0) / 1000; if (t < 0) continue; const px = Math.round((x + t * 1.6 + Math.sin(t * 2.2) * .5) * 16 - camx), py = Math.round((y + t * .9 - Math.sin(t * 1.3) * .8) * 16 - camy), s = Math.sin(t * 3) > 0 ? 1 : 0;
    vg.globalAlpha = Math.min(1, 7 - t); R(vg, OUT, px, py, 5, 3 + s); R(vg, c, px + 1, py, 3, 2 + s); R(vg, '#f4e4c0', px + 2, py + 3 + s, 2, 2); vg.globalAlpha = 1; }
}; }

/* ---------- 圖示 ---------- */
{ const w = '#ffffff', f = (L) => (() => { const [c, g] = mkc(16, 16); L(g); return c; });
  Object.assign(ICON_FIX, {
    wn_paizi: f((g) => { R(g, OUT, 7, 0, 2, 4); wnrBox(g, 2, 3, 12, 12, [WNW[1], WNW[2], WNW[3]]); wnrDisc(g, 8, 9, 3, '#e8622e'); wnrDisc(g, 7, 8, 1, '#ffd060'); }),
    wn_rou: f((g) => { for (let i = 0; i < 13; i++) R(g, WNW[3], 2 + i, 14 - i, 1, 1); for (const [x, y] of [[8, 1], [5, 5], [2, 8]]) { wnrBox(g, x, y, 6, 6, ['#8a3a20', '#c0683a', '#f0a060']); } }),
    wn_bingguo: f((g) => { R(g, OUT, 1, 8, 14, 5); R(g, OUT, 3, 12, 10, 3); R(g, '#7cc4ec', 2, 9, 12, 3); R(g, '#4a9ad8', 4, 12, 8, 2); for (const [x, c] of [[2, '#e8505a'], [6, '#f0b83a'], [10, '#e8505a']]) { wnrBox(g, x, 4, 5, 5, [shade(c, .8), c, w]); } R(g, '#c8f0fc', 3, 9, 4, 1); }),
    wn_xiaozhang: f((g) => { R(g, OUT, 6, 4, 4, 11); R(g, WNW[2], 7, 5, 2, 9); R(g, WNW[3], 7, 5, 1, 9); wnrBox(g, 2, 1, 6, 5, ['#4a8a38', '#6ab048', '#a0d868']); wnrBox(g, 8, 0, 6, 5, ['#4a8a38', '#6ab048', '#a0d868']); R(g, '#e85a4a', 5, 8, 6, 2); R(g, '#e85a4a', 10, 9, 2, 5); }),
    wn_caisheng: f((g) => { for (let i = 0; i < 5; i++) { R(g, WNC5[i], 2 + i, 2 + i, 2, 2); R(g, WNC5[(i + 2) % 5], 12 - i, 2 + i, 2, 2); } R(g, OUT, 5, 7, 6, 8); R(g, OUT, 4, 9, 8, 5); R(g, '#e8a830', 5, 9, 6, 4); R(g, '#f8d050', 6, 8, 4, 4); R(g, '#fff0a8', 6, 8, 2, 2); R(g, OUT, 7, 13, 2, 1); }),
    wn_maibing: f((g) => { wnrDisc(g, 7, 8, 6, OUT); wnrDisc(g, 7, 8, 5, '#c88838'); wnrDisc(g, 6, 7, 4, '#f0b860'); for (const [x, y] of [[5, 5], [8, 7], [5, 9], [9, 10]]) R(g, '#fff0c8', x, y, 2, 1); }),
    wn_yushi: f((g) => { R(g, '#e8c050', 3, 1, 10, 1); wnrFeather(g, 3, 3, '#b8dcf0', 0); wnrFeather(g, 9, 3, '#f8d0dc', 0); wnrFeather(g, 6, 5, w, 0); R(g, OUT, 6, 1, 4, 4); R(g, '#5ac0b0', 7, 2, 2, 2); }),
    wn_yushan: f((g) => { for (let i = 0; i < 5; i++) wnrFeather(g, 1 + i * 2 + (i > 2 ? 1 : 0), [4, 2, 1, 2, 4][i], i & 1 ? '#b8dcf0' : w, 0); R(g, OUT, 6, 10, 4, 6); R(g, WNW[3], 7, 11, 2, 4); }),
    wn_yubi: f((g) => { wnrFeather(g, 8, 0, w, 0); wnrFeather(g, 7, 3, '#dcebf6', 0); for (let i = 0; i < 4; i++) R(g, OUT, 7 - i, 11 + i, 2, 2); R(g, '#4a9ad8', 1, 13, 3, 2); })
  });
}

/* ---------- 物品 ---------- */
Object.assign(ITEMS, {
  wn_paizi: { n: '逐日牌', t: 'valuable', v: 18, w: 0, ic: 'wn_paizi', gift: 6, desc: '逐日跑前三名才有的木牌，正面一輪紅日，背面燒著年份。' },
  wn_rou: { n: '大肉串', t: 'food', v: 6, w: 1, ic: 'wn_rou', sat: 40, desc: '夸父的一串肉，三塊，一塊頂別人一頓。' },
  wn_bingguo: { n: '冰鎮果子', t: 'food', v: 4, w: 0, ic: 'wn_bingguo', sat: 14, desc: '埋在雪裡一夜的野果，咬下去會響。' },
  wn_xiaozhang: { n: '小木杖', t: 'goods', v: 8, w: 0, ic: 'wn_xiaozhang', gift: 5, desc: '巴掌長的木杖掛飾，頂上刻兩片葉子。夸父人掛在門口。' },
  wn_caisheng: { n: '彩繩鈴鐺', t: 'goods', v: 9, w: 0, ic: 'wn_caisheng', gift: 5, desc: '五色線編的繩，掛一顆響聲很輕的鈴。對著身上用一下，給跟著的寵物或坐騎玩，牠跟你親近一點。' },
  wn_maibing: { n: '麥餅', t: 'food', v: 4, w: 0, ic: 'wn_maibing', sat: 24, desc: '白民烙的厚麥餅，沒放鹽，人和馬都能吃。' },
  wn_yushan: { n: '羽扇', t: 'goods', v: 14, w: 0, ic: 'wn_yushan', gift: 8, desc: '五根白羽紮的扇子，扇兩下就涼。' },
  wn_yubi: { n: '羽毛筆', t: 'goods', v: 7, w: 0, ic: 'wn_yubi', gift: 5, desc: '羽根削尖了沾墨就能寫，字會飄一點。' }
});
xxItem('wn_yushi', '羽鈴墜', { slot: 'amulet', t: 'valuable', gift: 8 }, 30, 0, '踏完十根木樁的人才有的墜子，三片羽、一顆青珠。戴著，腳下輕一點。', { xx: { dod: 2 }, tr: xxTxt({ dod: 2 }) });
