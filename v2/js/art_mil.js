'use strict';
/* V2-EA 破曉營的畫：望樓、轅門、帆布圍子（頂掀開）、點將台、木人樁、箭靶、隊列的腳印、大鍋、長桌、糧袋、甲架、藥爐、晾布條、軍令牌、旗杆、
 * 木籠、巡點的小旗、倒下的兵、柴堆、押軍需的騾車；畫面特效：旗杆上的旭日旗照風向飄、兵對著木人樁操練（木屑）、兩兩對打、射箭。
 * 畫法照 art.js（俯視、16×16、左上受光、不畫頂）。色調：營的木頭、帆布米白、破曉赭紅。 */
Object.assign(O, { MCART: 276, KA_CRATE: 780 });
ODEF[O.MCART] = { n: '軍需騾車', b: true, s: false, l: 0, t: '' };
ODEF[O.KA_CRATE] = { n: '撬開的軍需箱', b: false, s: false, l: 0, t: '箱蓋被撬開扔在一邊，破曉的火漆封條斷成兩截，箱裡空了。',
  use() { UI.info(this.n, this.t); }, hint() { return { how: '撞上去', act: '看', t: '', st: '', off: false }; } };   // V2-KA 拆箱留下的（mil_dark.js）
function buildMilSprites() {
  const shadow = (g, x, y, w) => { R(g, 'rgba(20,16,30,.2)', x + 1, y, w - 2, 1); R(g, 'rgba(20,16,30,.26)', x, y + 1, w, 1); };
  const wood = ['#4a3322', '#6e4a33', '#8a6145', '#a87a54'], cv = ['#8a7a5a', '#b0a07a', '#c8b898', '#e0d4b4'], red = ['#5a2418', '#7a3a2a', '#a8482a', '#c8642e'], iron = ['#2a2830', '#4a4854', '#6a6878', '#9a9ca6'];
  const brazier = (g, x, y, f) => { R(g, OUT, x, y, 6, 4); R(g, iron[1], x + 1, y + 1, 4, 2); R(g, iron[2], x + 1, y + 1, 4, 1); flame(g, x + 1, y + 1, f, false); };
  // 望樓：架高的木台，外側一角一盆火；0／3 有火盆（0 西側左半、3 東側右半），1／2 是另一半（守夜站的地方）
  defObj(O.MTOWER, 16, 21, 4, 2, (g, v, f) => {
    const left = v === 0 || v === 2;
    R(g, 'rgba(20,16,30,.3)', left ? 3 : 0, 17, 13 + (left ? 0 : 0), 4);   // 台下的影子（往右下）
    R(g, OUT, 0, 1, 16, 16); R(g, wood[2], 0, 2, 16, 13);
    for (let y = 3; y < 15; y += 3) R(g, wood[1], 0, y, 16, 1);
    R(g, wood[3], 0, 2, 16, 1); R(g, wood[0], 0, 14, 16, 2);   // 台緣的厚度
    for (const x of left ? [1] : [14]) { R(g, OUT, x - 1, 0, 3, 17); R(g, wood[1], x, 1, 1, 15); }   // 外側欄杆
    R(g, wood[1], 0, 1, 16, 1); R(g, wood[1], 0, 15, 16, 1);
    for (const x of left ? [1, 8] : [7, 14]) { R(g, OUT, x - 1, 15, 3, 6); R(g, wood[0], x, 16, 1, 5); }   // 腳
    if (v === 0) brazier(g, 2, 3, f); if (v === 3) brazier(g, 8, 3, f);
  });
  OBJSPR[O.MTOWER].oy = -3;
  // 轅門：粗木柱，柱頭綁赭紅布條，一面小旗往門裡垂
  defObj(O.MGATE, 16, 36, 2, 2, (g, v, f) => {
    shadow(g, 3, 33, 10);
    R(g, OUT, 4, 2, 8, 33); R(g, wood[1], 5, 3, 6, 31); R(g, wood[2], 5, 3, 2, 31); R(g, wood[0], 10, 4, 1, 30);
    R(g, OUT, 3, 0, 10, 3); R(g, wood[3], 4, 1, 8, 1);
    R(g, red[2], 5, 7, 6, 3); R(g, red[3], 5, 7, 6, 1);
    const dx = v ? -1 : 1, x0 = v ? 0 : 11;
    for (let y = 10; y < 22; y++) { const w = 5 - (y > 18 ? 1 : 0) - (f && y > 14 ? 1 : 0); R(g, OUT, v ? x0 + 5 - w : x0, y, w, 1); R(g, y < 12 ? red[3] : red[2], v ? x0 + 6 - w : x0, y, w - 1, 1); }
    R(g, '#f0d080', v ? 2 : 12, 14, 2, 2); if (dx) R(g, wood[0], 5, 33, 6, 1);
  });
  // 帆布圍子：齊腰的帆布繃在木樁上，頂掀開；0 橫的（看得到布面）、1 直的（看得到布邊）、2 轉角的樁
  defObj(O.CANVAS, 16, 18, 3, 1, (g, v) => {
    if (v === 0) {
      shadow(g, 0, 15, 16);
      R(g, OUT, 0, 4, 16, 12); R(g, cv[2], 0, 5, 16, 9); R(g, cv[3], 0, 5, 16, 2); R(g, cv[1], 0, 12, 16, 2);
      for (const x of [5, 11]) R(g, cv[1], x, 7, 1, 5);   // 布的接縫
      R(g, '#8a7448', 0, 4, 16, 1);   // 頂上的繩
      R(g, OUT, 7, 1, 3, 15); R(g, wood[2], 8, 2, 1, 13); R(g, wood[3], 8, 1, 1, 1);
    } else if (v === 1) {
      R(g, 'rgba(20,16,30,.22)', 10, 2, 2, 16);
      R(g, OUT, 5, 0, 6, 18); R(g, cv[2], 6, 0, 4, 18); R(g, cv[3], 6, 0, 1, 18); R(g, cv[1], 9, 0, 1, 18);
      for (const y of [4, 12]) { R(g, OUT, 5, y, 6, 3); R(g, wood[2], 6, y + 1, 4, 1); }
    } else {
      shadow(g, 3, 15, 10);
      R(g, OUT, 3, 4, 10, 12); R(g, cv[2], 4, 5, 8, 9); R(g, cv[3], 4, 5, 8, 2);
      R(g, OUT, 6, 0, 4, 16); R(g, wood[2], 7, 1, 2, 14); R(g, wood[3], 7, 1, 1, 14);
      R(g, '#8a7448', 2, 2, 3, 1); R(g, '#8a7448', 11, 2, 3, 1);
    }
  });
  // 點將台：墊高的木板台；變體是四邊（1 左、2 右、4 上、8 下）哪幾邊是台緣
  defObj(O.DAIS, 16, 19, 16, 1, (g, v) => {
    R(g, wood[2], 0, 0, 16, 16); for (let y = 1; y < 16; y += 4) R(g, wood[1], 0, y, 16, 1);
    for (let y = 0; y < 16; y += 4) R(g, wood[1], (y * 3) % 13 + 1, y + 1, 1, 3);
    if (v & 4) { R(g, OUT, 0, 0, 16, 1); R(g, wood[3], 0, 1, 16, 1); }
    if (v & 1) { R(g, OUT, 0, 0, 1, 16); R(g, wood[3], 1, 1, 1, 15); }
    if (v & 2) { R(g, OUT, 15, 0, 1, 16); R(g, wood[1], 14, 1, 1, 15); R(g, 'rgba(20,16,30,.25)', 16, 1, 0, 0); }
    if (v & 8) { R(g, wood[0], 0, 16, 16, 2); R(g, OUT, 0, 18, 16, 1); for (const x of [3, 9, 14]) R(g, '#3a2618', x, 16, 1, 2); }
    if ((v & 4) && (v & 1)) { R(g, red[2], 1, 1, 4, 2); }   // 台角的紅布
  });
  // 木人樁：木樁上綁稻草的軀幹、兩根木臂；0／1 兩種舊法
  defObj(O.DUMMY, 16, 26, 2, 1, (g, v) => {
    shadow(g, 3, 23, 10);
    R(g, OUT, 6, 2, 4, 23); R(g, wood[2], 7, 3, 2, 21); R(g, wood[3], 7, 3, 1, 21);
    R(g, OUT, 3, 7, 10, 10); R(g, '#c8b060', 4, 8, 8, 8); R(g, '#e0cc80', 4, 8, 3, 7); R(g, '#9a8440', 11, 9, 1, 7);
    for (let y = 9; y < 16; y += 2) R(g, '#8a7438', 4, y, 8, 1);
    R(g, OUT, 0, 9, 16, 3); R(g, wood[1], 1, 10, 14, 1); R(g, wood[3], 1, 10, 3, 1);
    R(g, OUT, 5, 2, 6, 5); R(g, '#c8b060', 6, 3, 4, 3); R(g, '#e0cc80', 6, 3, 2, 1);
    if (v) { R(g, '#6a5a30', 9, 11, 2, 1); R(g, '#6a5a30', 6, 13, 1, 2); } else R(g, red[2], 4, 16, 8, 1);
  });
  // 箭靶：木架撐著草靶，三圈，插著兩支箭
  defObj(O.TARGET, 16, 24, 1, 1, (g) => {
    shadow(g, 2, 21, 12);
    for (const x of [3, 11]) { R(g, OUT, x, 12, 3, 11); R(g, wood[2], x + 1, 13, 1, 9); }
    for (let y = 0; y < 14; y++) for (let x = 0; x < 14; x++) { const r = Math.hypot(x - 6.5, y - 6.5); if (r > 7) continue; R(g, r > 6 ? OUT : r > 4.5 ? '#d8c890' : r > 3 ? red[2] : r > 1.6 ? '#e8dcc0' : red[1], 1 + x, 1 + y, 1, 1); }
    R(g, wood[3], 3, 3, 3, 1); R(g, '#e8e4dc', 2, 3, 1, 1); R(g, wood[3], 9, 9, 3, 1); R(g, '#e8e4dc', 12, 9, 1, 1);
  });
  // 隊列的空位：地上白灰畫的一雙腳印、一個框
  defObj(O.FOOT, 16, 16, 1, 1, (g) => {
    const c = 'rgba(240,236,220,.8)';
    R(g, c, 1, 1, 14, 1); R(g, c, 1, 14, 14, 1); R(g, c, 1, 1, 1, 14); R(g, c, 14, 1, 1, 14);
    for (const x of [4, 9]) { R(g, c, x, 4, 3, 5); R(g, c, x, 10, 3, 2); R(g, 'rgba(240,236,220,.5)', x + 1, 9, 1, 1); }
  });
  // 大鍋：石頭架著的鐵鍋，底下的柴火，鍋上冒白氣
  defObj(O.CAULDRON, 16, 22, 1, 2, (g, v, f) => {
    shadow(g, 0, 20, 16);
    for (const [x, y] of [[0, 15], [12, 15], [6, 17]]) { R(g, OUT, x, y, 4, 4); R(g, '#6a6c74', x + 1, y + 1, 2, 2); }
    R(g, '#2a1a14', 4, 16, 8, 3); R(g, f ? '#f6b23c' : '#e8672e', 5, 16, 6, 2); R(g, '#fff1b0', 7, 16 + f, 2, 1);
    R(g, OUT, 0, 6, 16, 11); R(g, iron[1], 1, 7, 14, 9); R(g, iron[2], 1, 7, 4, 8); R(g, iron[0], 13, 8, 2, 8);
    R(g, OUT, 1, 5, 14, 3); R(g, '#c8b080', 2, 6, 12, 1); R(g, '#a89060', 3, 6, 4, 1);   // 鍋裡的粥
    R(g, 'rgba(240,240,240,.55)', 5 + f, 1, 1, 4); R(g, 'rgba(240,240,240,.4)', 9 - f, 0, 1, 4); R(g, 'rgba(240,240,240,.3)', 12, 2 - f, 1, 3);
  });
  // 長桌：三格一張（0 左端、1 中間、2 右端），桌上碗筷
  defObj(O.LTABLE, 16, 18, 3, 1, (g, v) => {
    shadow(g, 0, 15, 16);
    R(g, OUT, 0, 3, 16, 12); R(g, wood[2], 0, 4, 16, 8); R(g, wood[3], 0, 4, 16, 1); R(g, wood[1], 0, 12, 16, 2);
    if (v === 0) { R(g, OUT, 0, 3, 1, 12); R(g, OUT, 1, 14, 2, 4); } if (v === 2) { R(g, OUT, 15, 3, 1, 12); R(g, OUT, 13, 14, 2, 4); }
    for (const x of v === 1 ? [3, 10] : [6]) { R(g, OUT, x, 6, 4, 3); R(g, '#e8e0d0', x + 1, 6, 2, 2); R(g, '#c8b080', x + 1, 7, 2, 1); R(g, wood[0], x + 4, 5, 1, 4); }
  });
  // 糧袋：鼓鼓的麻袋，蓋朱印
  defObj(O.SACKS, 16, 18, 2, 1, (g, v) => {
    shadow(g, 0, 15, 16);
    for (const [x, y, w] of v ? [[0, 6, 8], [7, 4, 9]] : [[0, 4, 9], [8, 6, 8]]) {
      R(g, OUT, x, y, w, 11); R(g, '#b8a070', x + 1, y + 1, w - 2, 9); R(g, '#d0bc8a', x + 1, y + 1, 3, 7); R(g, '#9a8458', x + w - 2, y + 2, 1, 8);
      R(g, OUT, x + (w >> 1) - 1, y - 2, 3, 3); R(g, '#8a7448', x + (w >> 1), y - 1, 1, 2); R(g, red[2], x + 2, y + 5, 2, 2);
    }
  });
  // 甲架：木架上掛皮甲，頂上一頂鐵盔
  defObj(O.ARMOR, 16, 28, 1, 1, (g) => {
    shadow(g, 2, 25, 12);
    R(g, OUT, 7, 4, 3, 23); R(g, wood[2], 8, 5, 1, 21); R(g, OUT, 2, 24, 12, 3); R(g, wood[1], 3, 25, 10, 1);
    R(g, OUT, 2, 9, 12, 12); R(g, '#7a5232', 3, 10, 10, 10); R(g, '#9a6a42', 3, 10, 3, 9); for (let y = 12; y < 20; y += 2) R(g, '#5a3a22', 4, y, 8, 1);
    R(g, OUT, 1, 8, 14, 3); R(g, '#8a5a36', 2, 9, 12, 1);
    R(g, OUT, 4, 1, 8, 7); R(g, iron[2], 5, 2, 6, 5); R(g, iron[3], 5, 2, 2, 2); R(g, red[2], 7, 0, 2, 2);
  });
  // 藥爐：泥爐坐著黑陶藥罐，火口一點火
  defObj(O.MSTOVE, 16, 22, 1, 2, (g, v, f) => {
    shadow(g, 1, 20, 14);
    R(g, OUT, 2, 10, 12, 11); R(g, '#8a5a3a', 3, 11, 10, 9); R(g, '#a87050', 3, 11, 3, 9); R(g, '#6a4028', 12, 11, 1, 9);
    R(g, '#2a1a14', 5, 15, 6, 4); R(g, f ? '#f6b23c' : '#e8672e', 6, 16, 4, 3);
    R(g, OUT, 4, 3, 8, 8); R(g, '#3a3036', 5, 4, 6, 6); R(g, '#5a4e56', 5, 4, 2, 4); R(g, OUT, 6, 2, 4, 2); R(g, '#8a6a4a', 7, 2, 2, 1);
    R(g, 'rgba(200,220,190,.55)', 7 + f, 0, 1, 2);
  });
  // 晾布條：兩根竹竿一條繩，掛著洗過的布條
  defObj(O.CLOTH, 16, 26, 1, 1, (g) => {
    shadow(g, 0, 23, 16);
    for (const x of [0, 14]) { R(g, OUT, x, 2, 2, 23); R(g, '#8a8a5a', x + 1, 3, 1, 21); }
    R(g, '#6a5a40', 1, 4, 14, 1);
    for (const [x, h, c] of [[3, 9, '#e8e0d0'], [6, 12, '#d8ccb0'], [9, 8, '#e8e0d0'], [12, 10, '#d0b8a0']]) { R(g, OUT, x - 1, 4, 3, h + 1); R(g, c, x, 5, 1, h - 1); if (c === '#d0b8a0') R(g, '#8a5a3a', x, 9, 1, 2); }
  });
  // 軍令牌：木牌架，牌上釘著一條條軍令與名冊；1 你的名字被圈起來（紅圈）
  defObj(O.ORDERS, 16, 30, 2, 1, (g, v) => {
    shadow(g, 1, 27, 14);
    for (const x of [2, 12]) { R(g, OUT, x, 12, 3, 17); R(g, wood[2], x + 1, 13, 1, 15); }
    R(g, OUT, 0, 2, 16, 15); R(g, wood[1], 1, 3, 14, 13); R(g, wood[2], 1, 3, 14, 1); R(g, red[2], 1, 2, 14, 1);
    for (const [x, y, w, h] of [[2, 5, 3, 9], [6, 5, 3, 9], [10, 5, 4, 5]]) { R(g, '#e8dcc0', x, y, w, h); for (let yy = y + 1; yy < y + h - 1; yy += 2) R(g, '#5a5040', x + 1, yy, w - 2, 1); }
    R(g, red[2], 11, 11, 3, 3); R(g, '#f0d080', 12, 12, 1, 1);   // 破曉的令印
    if (v) { R(g, '#e03a2a', 5, 8, 5, 1); R(g, '#e03a2a', 5, 12, 5, 1); R(g, '#e03a2a', 5, 9, 1, 3); R(g, '#e03a2a', 9, 9, 1, 3); }
  });
  // 旗杆：石座上的高杆，旗在畫面特效裡照風向畫
  defObj(O.FLAGPOLE, 16, 52, 1, 1, (g) => {
    shadow(g, 2, 49, 12);
    R(g, OUT, 2, 44, 12, 7); R(g, '#62646e', 3, 45, 10, 5); R(g, '#80828c', 3, 45, 10, 1);
    R(g, OUT, 6, 2, 4, 44); R(g, wood[2], 7, 3, 2, 42); R(g, wood[3], 7, 3, 1, 42); R(g, '#d9b45a', 6, 0, 4, 3);
    R(g, '#8a7448', 9, 6, 1, 38);
  });
  // 木籠：籠裡一層爛稻草；籠條：0 一般、1 籠門（大鎖）
  defObj(O.CAGE, 16, 16, 1, 1, (g) => { R(g, '#6e5a3a', 0, 0, 16, 16); for (let i = 0; i < 14; i++) R(g, '#a89060', (i * 7) % 15, (i * 5) % 15, 3, 1); R(g, 'rgba(20,16,30,.3)', 0, 0, 16, 3); });
  defObj(O.BARS, 16, 22, 2, 1, (g, v) => {
    shadow(g, 0, 19, 16);
    R(g, OUT, 0, 3, 16, 3); R(g, wood[1], 0, 4, 16, 1); R(g, OUT, 0, 16, 16, 3); R(g, wood[1], 0, 17, 16, 1);
    for (const x of [1, 5, 9, 13]) { R(g, OUT, x, 1, 3, 19); R(g, wood[2], x + 1, 2, 1, 17); }
    if (v) { R(g, OUT, 6, 9, 5, 5); R(g, iron[3], 7, 10, 3, 3); R(g, iron[1], 8, 12, 1, 1); }
  });
  // 巡點的小旗：竹竿插在路邊；0 待巡（褪色的白旗）、1 巡過（換上破曉的紅旗）
  defObj(O.PFLAG, 16, 28, 2, 2, (g, v, f) => {
    shadow(g, 5, 25, 6); R(g, OUT, 6, 1, 3, 26); R(g, '#8a8a5a', 7, 2, 1, 24);
    const c = v ? [red[2], red[3]] : ['#b8b0a0', '#d8d0c0'];
    for (let y = 2; y < 10; y++) { const w = 6 - (f && y > 6 ? 1 : 0); R(g, OUT, 9, y, w, 1); R(g, y < 4 ? c[1] : c[0], 9, y, w - 1, 1); }
    if (v) R(g, '#f0d080', 11, 5, 2, 2);
    R(g, OUT, 4, 24, 7, 3); R(g, '#6a6c74', 5, 25, 5, 1);
  });
  // 倒下的兵：仰躺在地上，頭盔滾在一邊，長槍斷了
  defObj(O.MFALLEN, 16, 16, 2, 1, (g, v) => {
    R(g, 'rgba(60,20,20,.35)', 2, 11, 12, 3);
    R(g, OUT, 2, 5, 12, 7); R(g, MIL_RED, 3, 6, 9, 5); R(g, '#9a4a36', 3, 6, 4, 2); R(g, '#5a4a3a', 3, 9, 9, 1);
    R(g, OUT, 11, 5, 5, 6); R(g, '#c8a080', 12, 6, 3, 4); R(g, '#3a3028', 14, 6, 1, 4);
    R(g, OUT, v ? 0 : 1, v ? 0 : 12, 5, 4); R(g, iron[2], v ? 1 : 2, v ? 1 : 13, 3, 2);
    R(g, wood[2], 1, 3, 9, 1); R(g, iron[3], 0, 3, 2, 1);
  });
  // 柴堆
  defObj(O.WOODPILE, 16, 18, 1, 1, (g) => {
    shadow(g, 0, 15, 16);
    for (const [x, y] of [[0, 10], [5, 10], [10, 10], [2, 6], [7, 6], [4, 2]]) { R(g, OUT, x, y, 6, 5); R(g, wood[2], x + 1, y + 1, 4, 3); R(g, '#c8a070', x + 1, y + 1, 2, 2); R(g, wood[0], x + 2, y + 2, 1, 1); }
  });
  // 押軍需的騾車（人物：照 drawEnt 畫在車的位置，朝走的方向）：騾子拉一輛板車，車上木箱、糧袋，插破曉小旗
  defObj(O.MCART, 32, 26, 1, 2, (g, v, f) => {
    shadow(g, 2, 23, 28);
    R(g, OUT, 10, 10, 21, 10); R(g, wood[2], 11, 11, 19, 7); R(g, wood[3], 11, 11, 19, 1); R(g, wood[1], 11, 17, 19, 1);
    R(g, OUT, 18, 15, 9, 10); R(g, '#3a2a1e', 19, 16, 7, 8); R(g, wood[3], 22, 16, 1, 8); R(g, wood[3], 19, 19, 7, 1);   // 輪子
    R(g, OUT, 12, 4, 8, 8); R(g, '#8a6a42', 13, 5, 6, 6); R(g, '#a8845a', 13, 5, 6, 1); R(g, red[2], 15, 7, 2, 2);   // 木箱
    R(g, OUT, 20, 6, 8, 6); R(g, '#c8b48a', 21, 7, 6, 4); R(g, '#e0cea4', 21, 7, 3, 2);   // 糧袋
    R(g, OUT, 27, 0, 2, 10); R(g, OUT, 29, 1 + f, 3, 4); R(g, red[2], 29, 2 + f, 2, 2);   // 小旗
    R(g, OUT, 6, 14, 6, 2); R(g, wood[1], 6, 14, 6, 1);   // 車轅
    // 騾子（朝左）
    R(g, OUT, 1, 9, 9, 7); R(g, '#6a5040', 2, 10, 7, 5); R(g, '#8a6a52', 2, 10, 7, 1);
    R(g, OUT, 0, 5, 4, 6); R(g, '#6a5040', 1, 6, 2, 4); R(g, '#3a2a20', 0, 9, 2, 1); R(g, OUT, 1, 3, 1, 3); R(g, OUT, 3, 3, 1, 3);
    for (const x of [2, 7]) { R(g, OUT, x, 15, 2, 5 - (f && x === 2 ? 1 : 0)); }
  });
  // V2-KA 撬開的軍需箱：空木箱斜倒、箱蓋扔在旁邊，斷掉的紅封條
  defObj(O.KA_CRATE, 16, 16, 1, 1, (g) => {
    shadow(g, 1, 13, 14);
    R(g, OUT, 1, 5, 10, 9); R(g, wood[2], 2, 6, 8, 7); R(g, wood[0], 3, 7, 6, 4); R(g, wood[3], 2, 6, 8, 1);   // 空箱（裡頭是暗的）
    R(g, OUT, 9, 9, 7, 5); R(g, wood[1], 10, 10, 5, 3); R(g, wood[3], 10, 10, 5, 1);   // 箱蓋
    R(g, red[3], 4, 12, 3, 1); R(g, red[2], 11, 8, 2, 2); R(g, '#e8d8a0', 5, 6, 1, 1);
  });
  if (SEASON === 3) for (const id of [O.MTOWER, O.MGATE, O.CANVAS, O.DUMMY, O.TARGET, O.LTABLE, O.SACKS, O.ORDERS, O.WOODPILE, O.BARS]) for (const fs of OBJSPR[id].v) for (const c of fs) snowCap(c, id);
}
{ const br0 = buildRoadSprites; buildRoadSprites = function () { br0(); buildMilSprites(); }; }

/* ---------- 畫面特效（接在 roadFx 前後） ---------- */
const MIL_PT = [];   // 木屑、箭：{ x, y（畫面上的地圖像素）, vx, vy, t0, dur, c, arrow }
let MIL_DRILL = null;   // 你在操練的木人樁 [x, y]（mil.js 跑條時設）
function milChips(x, y, n, now) { for (let i = 0; i < n; i++) MIL_PT.push({ x: x * 16 + 8, y: y * 16 + 2, vx: (Math.random() - .5) * .09, vy: -.05 - Math.random() * .05, t0: now, dur: 420 + Math.random() * 200, c: Math.random() < .5 ? '#e0cc80' : '#a87a54' }); }
function milFx(now, x0, y0, x1, y1, na, post) {
  if (post) return;
  if (x1 < 58 || y0 > 30) return;   // 營在畫面外
  // 旗杆上的旭日旗：風向 E／W 往左右飄、N／S 縮短；風越大越長、抖得越快
  const w = SHL_TIME.windAt(S.t), lv = w.level, sx = 73 * 16 + 9 - camx, sy = 18 * 16 - 34 - camy;
  const dir = { E: 1, W: -1, N: 1, S: -1 }[w.dir] || 1, len = lv ? 10 + lv * 2 : 6, hh = lv ? 8 : 9, short = w.dir === 'N' || w.dir === 'S';
  for (let i = 0; i < len; i++) {
    const wave = lv ? Math.round(Math.sin(now / (260 - lv * 50) - i * .6) * (i / len) * (1 + lv * .4)) : 0, droop = lv ? 0 : Math.round(i * .7);
    const x = sx + (short ? Math.round(i * .6) : i) * dir, y = sy + wave + droop, h = hh - (short ? 1 : 0);
    R(vg, OUT, x, y - 1, 1, h + 2); R(vg, i < 2 ? '#c8642e' : '#a8482a', x, y, 1, h);
    if (i >= 3 && i <= 6) R(vg, '#f0d080', x, y + 3, 1, 3);   // 半個日頭
  }
  // 兵的操練：站在操練位上、醒著的兵，隔一陣朝木人樁（或對手、箭靶）出手；木屑飛
  const h = hour();
  for (const e of S.ents) {
    if (e.dead || e.k !== 'npc' || e.st === 's' || e.x < x0 - 2 || e.x > x1 + 2 || e.y < y0 - 2 || e.y > y1 + 2) continue;
    const d = DEF[e.def]; if (!d.drill || e.x !== d.drill[0] || e.y !== d.drill[1] || ![7, 9, 10, 11, 13, 14, 15, 16].includes(h)) continue;
    const per = 650 + (e._seed || 0) % 300; if (now - (e._dr || 0) < per) continue; e._dr = now;
    if (OB[K(e.x, e.y - 1)] === O.DUMMY) { UI.bump(e, 0, -1); milChips(e.x, e.y - 1, 3, now); }
    else if (e.x === 78) { MIL_PT.push({ x: e.x * 16 + 12, y: e.y * 16 + 2, vx: .32, vy: 0, t0: now, dur: 190, c: '#d8c8a0', arrow: 1 }); }
    else { const o = S.ents.find(x => !x.dead && x !== e && x.y === e.y && Math.abs(x.x - e.x) === 1); if (o) { UI.bump(e, Math.sign(o.x - e.x), 0); if (Math.random() < .5) UI.float(o.x, o.y, '鏘', '#dfe6ee'); } else UI.bump(e, e.fx || 1, 0); }
  }
  if (MIL_DRILL && ACT && ACT.label === '操練' && now - (P._dr || 0) > 380) { P._dr = now; UI.bump(P, Math.sign(MIL_DRILL[0] - P.x), Math.sign(MIL_DRILL[1] - P.y)); milChips(MIL_DRILL[0], MIL_DRILL[1], 4, now); }
  for (let i = MIL_PT.length - 1; i >= 0; i--) {
    const p = MIL_PT[i], t = now - p.t0; if (t > p.dur) { MIL_PT.splice(i, 1); continue; }
    const x = Math.round(p.x + p.vx * t - camx), y = Math.round(p.y + p.vy * t + .0004 * t * t * (p.arrow ? 0 : 1) - camy);
    if (p.arrow) { R(vg, OUT, x - 4, y - 1, 7, 3); R(vg, p.c, x - 3, y, 5, 1); R(vg, '#e8e4dc', x + 1, y, 1, 1); } else R(vg, p.c, x, y, 2, 1);
  }
}
{ const f0 = MAPS.guandao.fx; MAPS.guandao.fx = function (now, x0, y0, x1, y1, na, post) { if (!post) { f0(now, x0, y0, x1, y1, na, post); milFx(now, x0, y0, x1, y1, na, post); } else { milFx(now, x0, y0, x1, y1, na, post); f0(now, x0, y0, x1, y1, na, post); } }; }
// 押軍需的騾車：人物當車畫（朝走的方向）
{ const de0 = drawEnt; drawEnt = function (e, p, now) {
  if (e.def !== 'px_cart') return de0(e, p, now);
  const s = OBJSPR[O.MCART]; if (!s) return; const im = s.v[0][((now / 300) | 0) % 2], sx = Math.round(p[0] * 16 - camx), sy = Math.round(p[1] * 16 - camy);
  vg.save(); if (e.fx > 0) { vg.translate(sx + 16, 0); vg.scale(-1, 1); vg.drawImage(im, -8, sy - 10); } else vg.drawImage(im, sx - 8, sy - 10); vg.restore();
}; }
