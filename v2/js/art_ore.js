'use strict';
/* V2-RE 礦石重畫：粗鐵（深灰鐵塊、鏽紅、斷面金屬亮點）、赤銅（銅橘帶綠鏽）、玄石（近黑稜角晶體、紫藍冷光）。
 * 採集點 GN_FE／GN_CU／GN_XS 四個變體照舊（gather.js nodeVar）：v0 長在赤岩上、v1 岩上挖過、v2 地上露頭、v3 地上挖過；
 * 古窯的粗鐵礦脈 VEIN_FE（v0 可挖、v1 挖空）用同一套畫法；行囊裡三種礦石的 16×16 圖示接在 SHL_ICONS.raw 上蓋掉舊版。
 * 畫在 buildWildSprites、buildDunSprites 之後（換季重畫時也跟著重畫）。 */
const ORE_PAL = {   // o 外輪廓、d 暗、m 中、l 亮、h 斷面高光、a／A 重點色（鏽、綠鏽、冷光）
  fe: { o: '#141218', d: '#3a3740', m: '#5e5a66', l: '#948f9c', h: '#f2f6ff', a: '#9a4020', A: '#e0743a' },
  cu: { o: '#2e1408', d: '#7c3a18', m: '#b8622c', l: '#e48c44', h: '#ffd696', a: '#2f8a68', A: '#79d4ae' },
  xs: { o: '#06040c', d: '#1c1534', m: '#3a2e78', l: '#7a66e8', h: '#f0ecff', a: '#9a8cff', A: '#cfc8ff' }
};
const ORE_KEY = () => ({ [O.GN_FE]: 'fe', [O.GN_CU]: 'cu', [O.GN_XS]: 'xs' });

// 一塊礦（中心 cx, cy、半寬 rx、半高 ry）：外輪廓一圈、左上亮右下暗，左上切一塊平的斷面（亮面＋一兩點高光）
function oreLump(g, cx, cy, rx, ry, seed, c) {
  blob(g, cx, cy, rx, ry, seed, [c.o, c.d, c.m, c.l]);
  const fx = Math.round(cx - rx * .45), fy = Math.round(cy - ry * .45), fw = Math.max(2, Math.round(rx * .7)), fh = Math.max(1, Math.round(ry * .4));
  R(g, c.l, fx, fy, fw, fh); R(g, c.h, fx, fy, 1, 1); if (fw > 2) R(g, c.h, fx + fw - 1, fy + fh - 1, 1, 1);
}
// 鏽斑、綠鏽：右下半的幾點
function oreSpots(g, cx, cy, rx, ry, seed, c) {
  for (let i = 0; i < 5; i++) {
    const x = Math.round(cx - rx * .2 + h2(i, 1, seed) * rx * .9), y = Math.round(cy - ry * .1 + h2(i, 2, seed) * ry * .8);
    R(g, c.a, x, y, 2, 1); if (i % 2 === 0) R(g, c.A, x, y, 1, 1);
  }
}
// 玄石：一根稜柱（左面亮、右面暗、頂上尖），w 寬（2 或 3）、h 高；底在 (x, yb)
function prism(g, x, yb, w, h, c) {
  const top = yb - h;
  R(g, c.o, x - 1, top + 1, w + 2, h); R(g, c.o, x, top - 1, w, 2);
  R(g, c.m, x, top + 1, w, h - 1); R(g, c.l, x, top + 1, 1, h - 2); R(g, c.d, x + w - 1, top + 2, 1, h - 2);
  R(g, c.h, x, top, 1, 1); R(g, c.a, x + (w > 2 ? 1 : 0), top + 1, 1, 1); R(g, c.l, x + w - 1, top, w > 2 ? 1 : 0, 1);
}
// 一叢礦：kind fe／cu／xs，底的中心 (cx, yb)，big＝主塊大小
function oreCluster(g, key, cx, yb, big) {
  const c = ORE_PAL[key];
  if (key === 'xs') {
    blob(g, cx, yb - 2, big * .95, 2.6, 401, ['#0a0910', '#25222c', '#36333e', '#4a4654']);   // 黑岩座
    R(g, 'rgba(150,134,255,.30)', cx - 7, yb - 13, 14, 11); R(g, 'rgba(150,134,255,.25)', cx - 5, yb - 15, 10, 2);   // 冷光（一層淡紫藍）
    prism(g, cx - 5, yb - 1, 3, 8, c); prism(g, cx - 1, yb - 1, 3, 12, c); prism(g, cx + 3, yb - 1, 3, 9, c);
    R(g, c.A, cx - 6, yb - 9, 1, 1); R(g, c.A, cx + 6, yb - 7, 1, 1); R(g, c.a, cx + 5, yb - 11, 1, 1);
    return;
  }
  oreLump(g, cx + 2.5, yb - 3.2, big * .55, big * .42, 405, c);   // 後面一塊小的
  oreLump(g, cx - 1, yb - 4.5, big, big * .8, 403, c);
  oreSpots(g, cx - 1, yb - 4.5, big, big * .8, key === 'fe' ? 7 : 9, c);
  if (key === 'fe') { R(g, c.h, cx - 3, yb - 6, 1, 1); R(g, c.h, cx + 3, yb - 3, 1, 1); }   // 斷面上的金屬亮點
}
// 挖過：坑與碎石；fleck 留一兩點原本的顏色，看得出挖的是什麼
function orePit(g, cx, cy, rx, ry, key, rock) {
  const c = ORE_PAL[key];
  blob(g, cx, cy, rx, ry, 409, ['#120c0c', '#1e1614', '#2a201c', '#3a2c26']);
  R(g, '#0c0808', cx - rx + 2, cy - 1, rx * 2 - 4, 2);
  for (const [dx, dy] of [[-rx - 1, ry - 1], [rx - 1, ry], [-2, ry + 1], [2, ry + 1]]) { R(g, OUT, cx + dx, cy + dy, 3, 2); R(g, rock, cx + dx, cy + dy, 2, 1); }
  R(g, c.l, cx - rx, cy + ry, 1, 1); R(g, c.m, cx + rx, cy + ry + 1, 1, 1);
}
function oreSprites() {
  const sh = (g, x, y, w) => { R(g, 'rgba(20,16,30,.28)', x + 1, y, w - 2, 1); R(g, 'rgba(20,16,30,.34)', x, y + 1, w, 2); };
  for (const [id, key] of Object.entries(ORE_KEY())) defObj(+id, 16, 28, 4, 1, (g, v) => {
    if (v < 2) {   // 赤岩上：岩面上半看得到（下半被下一排赤岩蓋住），礦從岩面凸出來，底下壓一道影
      g.drawImage(OBJSPR[O.CLIFF].v[1][0], 0, 0);
      if (v) { orePit(g, 8, 9, 5, 3.4, key, '#8f5540'); return; }
      R(g, 'rgba(30,8,6,.55)', 2, 13, 12, 2); R(g, 'rgba(30,8,6,.35)', 3, 15, 10, 1);
      oreCluster(g, key, 8, 15, 7);
      return;
    }
    if (v === 3) { orePit(g, 8, 21, 5.5, 2.6, key, '#7a7480'); return; }
    sh(g, 1, 25, 14);
    oreCluster(g, key, 8, 26, 7.2);
  });
  if (SEASON === 3) for (const id of Object.keys(ORE_KEY())) for (const c of [OBJSPR[id].v[2][0]]) snowCap(c, +id);
}
// 古窯的粗鐵礦脈（16×16）：地上露頭的粗鐵；挖空了是坑
function veinSprite() {
  defObj(O.VEIN_FE, 16, 16, 2, 1, (g, v) => {
    if (v) { orePit(g, 8, 10, 5.5, 2.6, 'fe', '#5a5050'); return; }
    R(g, 'rgba(20,16,30,.3)', 1, 13, 14, 2);
    oreCluster(g, 'fe', 8, 14, 6.4);
  });
}
{ const W0 = buildWildSprites; buildWildSprites = function () { W0(); oreSprites(); }; }
{ const D0 = buildDunSprites; buildDunSprites = function () { D0(); veinSprite(); }; }

/* ---------- 行囊圖示（16×16）：舊版三種礦同一個輪廓換色，玄石在深色格子裡幾乎看不見；改成三種不同的形 ---------- */
const ORE_ICONS = {
  ore_fe: { palette: Object.assign({}, ORE_PAL.fe), rows: [
    '................',
    '................',
    '.....ooooo......',
    '...oolhhllo.....',
    '..olhllmmmdooo..',
    '..ollmmmAmdolmo.',
    '.olhlmmmaAddmmdo',
    '.ollmmmmmaddmddo',
    '.olmmmaAmddddddo',
    '.olmmmmamdddoddo',
    '.oommmmddddoohdo',
    '..oddmmddddolddo',
    '...oodddddoodoo.',
    '.....oooooo.oo..',
    '................',
    '................'] },
  ore_cu: { palette: Object.assign({}, ORE_PAL.cu), rows: [
    '................',
    '................',
    '......oooo......',
    '....oolhhlo.....',
    '...olhllllmoo...',
    '..ollllmmAmmmo..',
    '..olllmmaAmmddo.',
    '.olhlmmmmmmdddo.',
    '.ollmmAammmddddo',
    '.olmmmaammdAdddo',
    '.oommmmmmdaaddo.',
    '..oddmmmddddddo.',
    '...ooddddddooo..',
    '.....oooooo.....',
    '................',
    '................'] },
  ore_xs: { palette: Object.assign({}, ORE_PAL.xs, { k: '#36333e', K: '#4a4654', g: 'rgba(134,118,255,.45)' }), rows: [
    '.......A........',
    '......oho.......',
    '..g..ohlmo...A..',
    '.....olmmo......',
    '..oh.olmmo.oh...',
    '.ohlooolmmoohlo.',
    '.olmolmolmmolmo.',
    '.olmolmolmmolmdo',
    '.olmdlmdlmmolmdo',
    '.olmdlmdlmdolmdo',
    '.olmdolmdlmdlmdo',
    'ookkkkkkkkkkkkoo',
    'oKKkkkkkkkkkkkko',
    '.ooookkkkkkoooo.',
    '.....oooooo.....',
    '................'] }
};
{ const RAW0 = SHL_ICONS.raw; SHL_ICONS.raw = (id) => ORE_ICONS[id] ? { rows: ORE_ICONS[id].rows.slice(), palette: Object.assign({}, ORE_ICONS[id].palette), size: 16 } : RAW0(id);
  const HAS0 = SHL_ICONS.has; SHL_ICONS.has = (id) => !!ORE_ICONS[id] || HAS0(id); }
for (const id in ORE_ICONS) if (ITEMS[id]) ITEMS[id].ic = id;
