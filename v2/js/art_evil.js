'use strict';
/* V2-FB 邪派與窮奇寨的畫：岔口路障（拒馬、掀到坡上的拒馬、被掀翻在溝裡的拒馬、刺叢坡、守卡棚、獨眼旗、篝火）、
 * 斷路幫窩（刺叢、藏著的灌木口、當家的棚屋、贓物堆、兵器架、吊鍋、草蓆）、埋伏的草窩、盯梢的石頭，寨旗的小圖示。
 * 畫法照 art.js（俯視、16×16、左上受光、外框 OUT）。色調：焦褐的木頭、灰綠的刺叢、髒紅的布。物件編號 380–399（V2-FB）。規則在 evil.js、evil_qq.js。 */
Object.assign(O, { QQ_SLOPE: 380, QQ_BAR: 381, QQ_BARUP: 382, QQ_BARDOWN: 383, QQ_SHED: 384, QQ_FLAG: 385, QQ_FIRE: 386, QQ_THICK: 387, QQ_HBUSH: 388,
  QQ_HUT: 389, QQ_HUTW: 390, QQ_LOOT: 391, QQ_POT: 392, QQ_MAT: 393, QQ_AMB: 394, QQ_WATCH: 395, QQ_RACK: 396 });
(function () {
  const d = (id, n, b, t) => { ODEF[id] = { n, b: !!b, s: false, l: 0, t: t || '' }; };
  d(O.QQ_SLOPE, '刺叢坡', 1, '路兩邊的土坡長滿了刺叢，人鑽不過去。'); d(O.QQ_BAR, '拒馬', 1, '兩副木架夾一根釘滿鐵蒺藜的橫木，橫在路中間。');
  d(O.QQ_BARUP, '掀開的拒馬', 1, '拒馬掀起來靠在坡上，路是通的。'); d(O.QQ_BARDOWN, '翻倒的拒馬', 1, '拒馬被掀翻在路邊的溝裡，蒺藜散了一地。');
  d(O.QQ_SHED, '守卡棚', 1, '幾根木頭撐一片茅草，底下擱著酒罈和一捆刀。'); d(O.QQ_FLAG, '獨眼旗', 1, '竹竿上一面髒紅的布旗，畫著一隻獨眼。窮奇寨的旗。');
  d(O.QQ_FIRE, '篝火', 1, '守夜的人圍著烤火的地方。'); d(O.QQ_THICK, '刺叢', 1, '密密的刺叢，比人還高。'); d(O.QQ_HBUSH, '刺叢', 1, '密密的刺叢，比人還高。');
  d(O.QQ_HUT, '當家的棚屋', 1, '木頭搭的矮棚屋，門口掛一張獸皮。'); d(O.QQ_HUTW, '當家的棚屋', 1, '木頭搭的矮棚屋，門口掛一張獸皮。'); ODEF[O.QQ_HUT].l = 2.6;
  d(O.QQ_LOOT, '贓物堆', 1, '搶來的貨箱、麻袋、鍋碗，堆成一座小山。'); d(O.QQ_POT, '吊鍋', 1, '三根木頭吊一口黑鍋，鍋裡燉著不知道什麼肉。');
  d(O.QQ_MAT, '草蓆', 0, '嘍囉睡覺的草蓆，一股汗酸味。'); d(O.QQ_AMB, '草窩', 0, '路邊壓倒的一片長草，蹲下去從路上看不見。');
  d(O.QQ_WATCH, '大石頭', 0, '路邊一塊大石頭，躲在後面看得見官道。'); d(O.QQ_RACK, '兵器架', 1, '架上插著缺口的刀、生鏽的叉，還有幾根削尖的竹槍。');
})();
// 寨旗的小圖（物品格、面板）：竹竿、紅布、白色獨眼
ICONS.qq_flag = [['o.......', 'oooooo..', 'orrrrro.', 'orwwrro.', 'orwkrro.', 'orrrro..', 'ooooo...', 'o.......'], { r: '#a8322a', w: '#f4ecd8', k: '#1a1218', o: '#5a3a1e' }];

function buildEvilSprites() {
  const shadow = (g, x, y, w) => { R(g, 'rgba(20,16,30,.2)', x + 1, y - 1, w - 2, 1); R(g, 'rgba(20,16,30,.24)', x, y, w, 2); };
  const WOOD = ['#3e2a1a', '#5a3c24', '#7a5434', '#9a6e44'], THORN = ['#2a3a24', '#3e5232', '#56703e', '#7a8e4a'], RED = ['#5a1a18', '#8a2a24', '#a8322a', '#c8503a'];
  const snow = SEASON === 3, aut = SEASON === 2;
  // 刺叢（坡、窩的外圍）：一團團深綠帶刺，枝頭冒尖刺；坡的底下多一道黃土
  const thorn = (g, v, slope) => {
    if (slope) { R(g, '#7a6040', 0, 11, 16, 5); R(g, '#9a7a50', 0, 11, 16, 1); for (let x = 1; x < 16; x += 4) R(g, '#5a4430', x, 13 + (x % 3), 2, 1); }
    const blobs = [[2, 6, 6], [8, 4, 7], [5, 9, 6], [11, 9, 5]];
    for (const [x, y, r] of blobs) {
      R(g, OUT, x - 1, y - 1, r + 2, r); for (let j = 0; j < r - 1; j++) for (let i = 0; i < r; i++) {
        const n = h2(x + i, y + j, 380 + v); R(g, aut && n > .7 ? '#8a6a2a' : n > .8 ? THORN[0] : (i + j < r) ? THORN[2 + (n > .55 ? 1 : 0)] : THORN[1], x + i, y + j, 1, 1);
      }
    }
    for (let i = 0; i < 9; i++) { const x = (h2(i, v, 381) * 15) | 0, y = 3 + ((h2(v, i, 382) * 10) | 0); R(g, '#d8d0b0', x, y, 1, 1); }   // 尖刺
    if (snow) { R(g, '#eef3f6', 3, 5, 4, 1); R(g, '#eef3f6', 9, 3, 5, 1); R(g, '#c4d0da', 6, 8, 3, 1); }
  };
  defObj(O.QQ_SLOPE, 16, 16, 3, 1, DDD.QQ_SLOPE);
  defObj(O.QQ_THICK, 16, 18, 3, 1, DDD.QQ_THICK);
  // 藏著的灌木口：跟刺叢一樣，只有中間枝子被壓斷過、底下一條磨亮的土（知道的人才看得出）
  defObj(O.QQ_HBUSH, 16, 18, 1, 1, XGD.QQ_HBUSH);
  // 拒馬：兩副交叉的木架夾一根橫木，橫木上一排鐵蒺藜
  const bar = (g, y) => {
    for (const x of [2, 12]) { R(g, OUT, x - 1, y - 6, 3, 10); R(g, WOOD[2], x, y - 5, 1, 8); R(g, OUT, x + 1, y - 6, 1, 1); R(g, OUT, x - 2, y + 3, 1, 1); R(g, WOOD[1], x - 1, y + 2, 1, 1); R(g, WOOD[1], x + 1, y + 2, 1, 1); }
    R(g, OUT, 0, y - 2, 16, 4); R(g, WOOD[2], 0, y - 1, 16, 2); R(g, WOOD[3], 0, y - 1, 16, 1);
    for (let x = 1; x < 16; x += 3) { R(g, '#3a3a44', x, y - 4, 1, 2); R(g, '#8e92a3', x - 1, y - 3, 3, 1); R(g, '#c3c7d4', x, y - 4, 1, 1); R(g, '#3a3a44', x + 1, y + 1, 1, 2); }
  };
  defObj(O.QQ_BAR, 16, 16, 1, 1, XGD.QQ_BAR);
  // 掀開的拒馬：斜靠在坡上（一頭著地、一頭翹起）
  defObj(O.QQ_BARUP, 16, 22, 1, 1, XGD.QQ_BARUP);
  // 翻倒的拒馬：四腳朝天躺在溝裡，蒺藜散一地
  defObj(O.QQ_BARDOWN, 16, 16, 1, 1, XGD.QQ_BARDOWN);
  // 守卡棚：四根木柱撐一片茅草頂（寬兩格），棚下一只酒罈、一捆刀
  defObj(O.QQ_SHED, 32, 30, 1, 1, CCD.QQ_SHED);
  OBJSPR[O.QQ_SHED].ox = 0;
  // 獨眼旗：竹竿、髒紅布上一隻白眼（風吹兩格）；v1 撕爛了、眼睛只剩半隻
  defObj(O.QQ_FLAG, 16, 30, 2, 2, XGD.QQ_FLAG);
  // 篝火：v0 燒著（三格）、v1 白天剩一堆灰和幾根焦木
  defObj(O.QQ_FIRE, 16, 18, 2, 3, XGD.QQ_FIRE);
  // 當家的棚屋：三格寬、兩格深；木板牆、茅草頂、門口掛一張獸皮、門邊一盞風燈
  defObj(O.QQ_HUT, 48, 40, 1, 4, CCD.QQ_HUT);
  OBJSPR[O.QQ_HUT].ox = -16;
  // 贓物堆：貨箱、麻袋、一只銅鍋、一卷布
  defObj(O.QQ_LOOT, 16, 20, 1, 1, XGD.QQ_LOOT);
  // 吊鍋：三根木頭交叉吊一口黑鍋；v0 底下燒著火（三格）、v1 熄了
  defObj(O.QQ_POT, 16, 24, 2, 3, XGD.QQ_POT);
  // 草蓆：攤平的一張，捲起一角
  defObj(O.QQ_MAT, 16, 12, 1, 1, DDD.QQ_MAT);
  // 埋伏的草窩：一片壓倒的長草
  defObj(O.QQ_AMB, 16, 16, 1, 1, XGD.QQ_AMB);
  // 盯梢的大石頭：半人高、長著苔
  defObj(O.QQ_WATCH, 16, 16, 1, 1, XGD.QQ_WATCH);
  // 兵器架：兩根柱子一根橫木，插著缺口的刀、生鏽的叉、竹槍
  defObj(O.QQ_RACK, 16, 26, 1, 1, XGD.QQ_RACK);
}
{ const BT0 = buildTownSprites; buildTownSprites = function () { BT0(); buildEvilSprites(); }; }

// 寨裡的人的樣子（charSprite 的 look）：頭巾、褪色短打、腰上一條紅布
const QQ_LOOK = {
  tou: { head: 'short', hair: '#1a1410', skin: 2, body: 'tunic', cloth: '#5a3a2a', pants: '#2a2420', trim: '#a8322a' },
  lou: { head: 'short', hair: '#2a2018', skin: 3, body: 'tunic', cloth: '#6a5a40', pants: '#3a3028', trim: '#a8322a' },
  boss: { head: 'hat', hair: '#1a1410', skin: 2, body: 'robe', cloth: '#3a2a22', trim: '#a8322a', hat: '#1a1418' },
  herb: { head: 'hat', hair: '#4a3a2a', skin: 3, body: 'tunic', cloth: '#5a7a4a', pants: '#4a4038', hat: '#a8885a' },
  poor: { head: 'short', hair: '#5a4a3a', skin: 1, body: 'tunic', cloth: '#7a7060', pants: '#5a5048' },
  salt: { head: 'hat', hair: '#3a3028', skin: 2, body: 'tunic', cloth: '#8a8070', pants: '#4a4038', hat: '#6a6050' },
  patrol: { head: 'short', hair: '#2a2622', skin: 2, body: 'armor', cloth: '#3a4a6a', pants: '#2a3040' }
};
