'use strict';
/* V2-SD 各地的節的畫（物件 1220–1229，fest_local.js）：節攤（0 開窯餅紅棚、1 香囊綠棚、2 炙肉皮棚、3 小旗黑白棚）、開窯的火（紅布、火盆）、煤筐、
 * 旗（0 合獸門灰旗、1 紅幡）、秤架、獵物架、藥堆（綠煙，兩格）、門口的蠱草、蠱草叢、觀禮的木欄；物品小圖（8×8）。畫法照 art.js（俯視、16 格、左上受光）。 */
function buildFestlocSprites() {
  const shadow = (g, x, y, w) => { R(g, 'rgba(20,16,30,.2)', x + 1, y, w - 2, 1); R(g, 'rgba(20,16,30,.26)', x, y + 1, w, 1); };
  const wood = ['#4a3322', '#6e4a33', '#8a6145', '#a87a54'], red = ['#5a2418', '#8f2a26', '#b8392f', '#d9584a'], grn = ['#2f4a2a', '#4a6a3a', '#6f8f4a', '#9aa852'];
  // 節攤：兩根柱撐一張條紋棚，攤上擺著那個節的貨
  const AW = [[red[2], '#d9b45a'], [grn[2], '#c8c86a'], ['#8a5c34', '#c99562'], ['#1c1c24', '#e8ecf2'], ['#4a6a8a', '#e6e2d6'], ['#c8a040', '#e8dcb0'], ['#5a5048', '#b9b2a3'], ['#7a3a2a', '#d9b45a']];
  defObj(O.FL_STALL, 16, 28, 8, 1, (g, v) => {
    shadow(g, 0, 25, 16); R(g, wood[1], 0, 8, 2, 18); R(g, wood[1], 14, 8, 2, 18);
    R(g, OUT, 0, 0, 16, 1); for (let i = 0; i < 4; i++) { R(g, AW[v][i % 2], i * 4, 1, 4, 7); R(g, shade(AW[v][i % 2], .7), i * 4, 8, 4, 2); }
    R(g, wood[2], 0, 16, 16, 10); R(g, wood[3], 0, 16, 16, 2); R(g, wood[0], 0, 21, 16, 1);
    if (v === 0) for (const x of [2, 6, 10]) { R(g, OUT, x, 12, 4, 4); R(g, '#e8c48a', x + 1, 12, 2, 3); R(g, '#3a2a22', x + 1, 13, 1, 1); }   // 芝麻餅
    if (v === 1) for (const x of [2, 7, 11]) { R(g, OUT, x, 11, 3, 5); R(g, grn[3], x, 12, 3, 3); R(g, red[2], x + 1, 11, 1, 1); }       // 香囊
    if (v === 2) { R(g, OUT, 2, 11, 12, 5); R(g, '#7a3a22', 3, 12, 10, 3); for (let x = 4; x < 13; x += 3) R(g, '#c87a4a', x, 12, 2, 1); }   // 炙肉條
    if (v === 4) for (const x of [1, 6, 11]) { R(g, OUT, x, 11, 5, 5); R(g, '#a8843a', x + 1, 13, 3, 2); R(g, '#e6e2d6', x + 1, 11, 3, 2); R(g, '#fff', x + 1, 11, 1, 1); }   // 竹筐粗鹽
    if (v === 5) { R(g, OUT, 2, 10, 6, 6); R(g, '#e8e0d0', 3, 11, 4, 4); R(g, red[2], 6, 9, 2, 2); R(g, '#d9a040', 2, 13, 1, 1); for (const x of [10, 13]) { R(g, OUT, x - 1, 12, 4, 4); R(g, '#6a8ab0', x, 13, 2, 2); R(g, '#a8c8e0', x, 13, 1, 1); } }   // 祭雞、淨水碗
    if (v === 6) for (const x of [2, 6, 10]) { R(g, OUT, x, 10, 4, 6); R(g, '#8a6145', x + 1, 12, 2, 3); R(g, '#d8d0c0', x + 1, 10, 1, 2); R(g, '#d8d0c0', x + 2, 9, 1, 2); }   // 香筒
    if (v === 7) for (const x of [2, 9]) { R(g, OUT, x, 9, 6, 7); R(g, '#6a4a2e', x + 1, 10, 4, 5); R(g, '#8a6a44', x + 1, 10, 1, 5); R(g, red[2], x + 1, 9, 4, 2); }   // 酒罈
    if (v === 3) for (const x of [3, 8, 12]) { R(g, '#a87a54', x, 9, 1, 7); R(g, OUT, x + 1, 9, 3, 4); R(g, '#1c1c24', x + 1, 10, 2, 2); R(g, '#e8ecf2', x + 1, 10, 1, 1); }   // 小旗
  });
  // 開窯的火：窯口前一盆旺火，火盆前披一條紅布
  defObj(O.FL_FIRE, 16, 22, 1, 2, (g, v, f) => {
    shadow(g, 1, 19, 14);
    R(g, OUT, 2, 12, 12, 8); R(g, '#3a3a44', 3, 13, 10, 6); R(g, '#5a5a66', 3, 13, 10, 1);
    flame(g, 4, 13, f, 1); flame(g, 9, 13, 1 - f, 1);
    R(g, OUT, 1, 15, 14, 1); R(g, red[2], 1, 16, 14, 2); R(g, red[3], 1, 16, 5, 1); R(g, red[1], 2, 18, 3, 2); R(g, red[1], 11, 18, 3, 2); R(g, '#d9b45a', 7, 16, 2, 2);
  });
  // 煤筐：三隻竹筐裝滿煤，一根扁擔靠在旁邊
  defObj(O.FL_COAL, 16, 16, 1, 1, (g) => {
    shadow(g, 0, 14, 16);
    for (const [x, y] of [[1, 6], [8, 7], [4, 1]]) { R(g, OUT, x, y, 7, 7); R(g, '#a8843a', x + 1, y + 2, 5, 4); R(g, '#c8a450', x + 1, y + 2, 5, 1); R(g, '#1a1820', x + 1, y + 1, 5, 2); R(g, '#3a3844', x + 2, y + 1, 2, 1); }
    R(g, wood[2], 13, 1, 2, 13); R(g, wood[3], 13, 1, 1, 13);
  });
  // 旗：0 合獸門（灰旗上一隻縫過的獸頭）、1 紅幡（寫著字）、2 祈雨的黃紙幡（綁柳枝）、3 破曉的旭日大旗，兩格會飄
  defObj(O.FL_FLAG, 16, 36, 4, 2, (g, v, f) => {
    shadow(g, 4, 34, 8); R(g, OUT, 6, 2, 3, 33); R(g, wood[2], 7, 3, 1, 31); R(g, wood[3], 7, 3, 1, 4); R(g, wood[0], 5, 33, 5, 2);
    const c = [['#4a4a48', '#6a6a64', '#8a8a80'], [red[1], red[2], red[3]], ['#a8843a', '#d9c070', '#f0e0a0'], ['#5a2418', '#7a3a2a', '#a8482a']][v];
    for (let y = 4; y < (v === 3 ? 18 : 20); y++) { const dx = f && y > 12 ? 1 : 0, w = v === 3 ? 7 : v ? 6 : 7 - (y > 15 ? y - 15 : 0); R(g, OUT, 9 + dx, y, w + 1, 1); R(g, y < 6 ? c[2] : c[1], 9 + dx, y, w, 1); }
    if (v === 1) for (let y = 7; y < 17; y += 3) R(g, '#e8c870', 11 + (f && y > 12 ? 1 : 0), y, 2, 2);
    else if (v === 2) { for (let y = 7; y < 18; y += 4) R(g, '#3a3028', 11 + (f && y > 12 ? 1 : 0), y, 3, 1); R(g, grn[2], 4, 3, 2, 1); R(g, grn[3], 3, 4, 1, 4); R(g, grn[2], 5, 5, 1, 4); }   // 符字、柳枝
    else if (v === 3) { R(g, '#e8b040', 11 + f, 10, 4, 3); R(g, '#f6d070', 12 + f, 9, 2, 1); R(g, '#e8b040', 10 + f, 13, 6, 1); }   // 半個金色的日頭
    else { R(g, '#d8d0b8', 10 + f, 8, 5, 4); R(g, '#1a1820', 11 + f, 9, 1, 1); R(g, '#1a1820', 13 + f, 9, 1, 1); R(g, red[2], 12 + f, 8, 1, 4); }   // 獸頭與縫線
  });
  // 秤架：三根木頭搭成架子，吊一桿大秤，秤鉤上掛著一隻野兔
  defObj(O.FL_SCALE, 16, 32, 1, 1, (g) => {
    shadow(g, 1, 29, 14);
    R(g, OUT, 1, 3, 3, 28); R(g, wood[2], 2, 4, 1, 26); R(g, OUT, 12, 3, 3, 28); R(g, wood[1], 13, 4, 1, 26); R(g, OUT, 1, 2, 14, 3); R(g, wood[3], 2, 3, 12, 1);
    R(g, '#8a8a90', 8, 5, 1, 4); R(g, OUT, 3, 8, 11, 2); R(g, '#c9a45a', 4, 8, 9, 1); R(g, '#3a3a44', 11, 9, 2, 3);   // 秤桿、秤砣
    R(g, '#8a8a90', 5, 10, 1, 3); R(g, OUT, 3, 13, 5, 9); R(g, '#9a7a5a', 4, 13, 3, 8); R(g, '#c8a882', 4, 14, 1, 6); R(g, '#e6dfcf', 5, 20, 1, 1);   // 野兔
  });
  // 獵物架：橫桿上吊著三塊肉與一張皮，各貼一張名牌
  defObj(O.FL_GAME, 16, 28, 1, 1, (g) => {
    shadow(g, 0, 25, 16);
    R(g, OUT, 0, 2, 3, 24); R(g, wood[2], 1, 3, 1, 22); R(g, OUT, 13, 2, 3, 24); R(g, wood[1], 14, 3, 1, 22); R(g, OUT, 0, 2, 16, 2); R(g, wood[3], 1, 2, 14, 1);
    for (const [x, c, h] of [[3, '#a8443a', 9], [7, '#c99562', 11], [10, '#8a3a2a', 8]]) { R(g, '#8a8a90', x + 1, 4, 1, 2); R(g, OUT, x, 6, 3, h); R(g, c, x, 7, 2, h - 2); R(g, '#f0e8d0', x, 7 + h - 4, 2, 1); }
  });
  // 藥堆：一堆草與艾燒著，冒綠煙（兩格飄）
  defObj(O.FL_SMOKE, 16, 34, 1, 2, (g, v, f) => {
    shadow(g, 0, 31, 16);
    R(g, OUT, 1, 24, 14, 8); R(g, grn[1], 2, 25, 12, 6); R(g, grn[2], 3, 25, 8, 2); R(g, '#5a4a2a', 2, 29, 12, 2);
    R(g, '#e8672e', 5, 24, 2, 2); R(g, '#f6b23c', 9, 25, 2, 1);
    for (let i = 0; i < 6; i++) { const y = 20 - i * 3, x = 6 + ((i + f) % 2 ? 1 : -1) * (i > 2 ? 2 : 1); R(g, i < 3 ? 'rgba(140,190,90,.75)' : 'rgba(160,200,110,.5)', x, y, 4 + (i >> 1), 3); }
  });
  // 門口的蠱草：一根短竿上倒吊一把曬乾的草，綁紅繩
  defObj(O.FL_GUCAO, 16, 24, 1, 1, (g) => {
    shadow(g, 5, 21, 6); R(g, OUT, 6, 2, 3, 21); R(g, wood[2], 7, 3, 1, 19); R(g, OUT, 7, 3, 7, 2); R(g, wood[3], 8, 3, 5, 1);
    R(g, red[2], 11, 5, 2, 1); R(g, OUT, 9, 6, 6, 10); R(g, grn[2], 10, 6, 4, 9); R(g, grn[3], 10, 6, 1, 8); R(g, grn[1], 13, 8, 1, 7); R(g, '#c8c86a', 11, 14, 1, 1);
  });
  // 蠱草叢：一叢細長的葉子，頂上幾點黃白的小花
  defObj(O.FL_GUBUSH, 16, 16, 1, 1, (g) => {
    shadow(g, 2, 14, 12);
    for (const [x, h] of [[3, 8], [5, 11], [7, 13], [9, 10], [11, 12], [13, 7]]) { R(g, OUT, x - 1, 15 - h, 3, h); R(g, grn[2], x, 15 - h, 1, h); }
    R(g, grn[3], 5, 5, 1, 3); R(g, grn[3], 7, 3, 1, 4);
    for (const [x, y] of [[5, 3], [7, 1], [11, 2]]) R(g, '#e6e0a0', x, y, 2, 1);
  });
  // 觀禮的木欄：兩根樁、兩道橫木
  defObj(O.FL_RAIL, 16, 18, 1, 1, (g) => {
    shadow(g, 0, 16, 16);
    for (const x of [1, 12]) { R(g, OUT, x, 2, 3, 15); R(g, wood[2], x + 1, 3, 1, 13); }
    for (const y of [5, 10]) { R(g, OUT, 0, y, 16, 3); R(g, wood[3], 1, y + 1, 14, 1); }
  });
  // 秤台：兩格寬的木板台，三腳架吊一桿大秤，秤盤上一堆白鹽，台上疊著鹽袋、一本帳
  defObj(O.FL_SSCALE, 32, 34, 1, 1, (g) => {
    shadow(g, 0, 31, 32);
    R(g, OUT, 0, 22, 32, 10); R(g, wood[2], 1, 23, 30, 6); R(g, wood[3], 1, 23, 30, 1); R(g, wood[0], 1, 29, 30, 1); for (const x of [8, 16, 24]) R(g, wood[1], x, 23, 1, 6);
    R(g, OUT, 3, 2, 3, 21); R(g, wood[2], 4, 3, 1, 19); R(g, OUT, 16, 2, 3, 21); R(g, wood[1], 17, 3, 1, 19); R(g, OUT, 3, 1, 16, 3); R(g, wood[3], 4, 2, 14, 1);
    R(g, '#8a8a90', 10, 4, 1, 3); R(g, OUT, 2, 6, 18, 2); R(g, '#c9a45a', 3, 6, 16, 1); R(g, OUT, 16, 7, 4, 5); R(g, '#3a3a44', 17, 8, 2, 3);   // 秤桿、秤砣
    R(g, '#8a8a90', 5, 8, 1, 7); R(g, '#8a8a90', 9, 8, 1, 7); R(g, OUT, 3, 15, 9, 3); R(g, '#8a8a90', 4, 16, 7, 1); R(g, OUT, 4, 11, 7, 5); R(g, '#e6e2d6', 5, 12, 5, 3); R(g, '#fff', 5, 12, 2, 1);   // 秤盤與鹽
    for (const [x, y] of [[21, 15], [26, 15], [23, 9]]) { R(g, OUT, x, y, 6, 8); R(g, '#c8b890', x + 1, y + 1, 4, 6); R(g, '#e6dcc0', x + 1, y + 1, 1, 6); R(g, '#8a7a5a', x + 2, y, 2, 1); }   // 鹽袋
    R(g, OUT, 12, 18, 6, 5); R(g, '#e6dcc0', 13, 19, 4, 3); R(g, '#3a3028', 14, 20, 2, 1);   // 帳本
  });
  // 鹽擔：兩只竹筐裝滿粗鹽，扁擔橫在上面
  defObj(O.FL_SALTLOAD, 16, 16, 1, 1, (g) => {
    shadow(g, 0, 14, 16);
    for (const x of [0, 9]) { R(g, OUT, x, 6, 7, 8); R(g, '#a8843a', x + 1, 9, 5, 4); R(g, '#c8a450', x + 1, 9, 5, 1); R(g, '#e6e2d6', x + 1, 6, 5, 3); R(g, '#fff', x + 2, 6, 2, 1); }
    R(g, OUT, 0, 3, 16, 2); R(g, wood[3], 1, 3, 14, 1); for (const x of [3, 12]) R(g, '#6a5a40', x, 5, 1, 1);
  });
  // 祈雨壇：夯土台、供桌上一碗清水、柳枝插在瓶裡、三炷香
  defObj(O.FL_RALTAR, 16, 26, 1, 2, (g, v, f) => {
    shadow(g, 0, 23, 16);
    R(g, OUT, 0, 16, 16, 8); R(g, '#a8884a', 1, 17, 14, 5); R(g, '#c8a86a', 1, 17, 14, 1); R(g, '#7a6034', 1, 21, 14, 1);
    R(g, OUT, 2, 11, 12, 6); R(g, wood[2], 3, 12, 10, 3); R(g, wood[3], 3, 12, 10, 1);
    R(g, OUT, 3, 9, 5, 3); R(g, '#e6e2d6', 4, 10, 3, 1); R(g, '#8ab0d0', 4, 9, 3, 1);   // 水碗
    R(g, OUT, 10, 7, 3, 5); R(g, '#5a7a8a', 11, 8, 1, 3); R(g, grn[3], 11, 2, 1, 6); R(g, grn[2], 10, 3, 1, 3); R(g, grn[2], 12, 4, 1, 4);   // 柳枝
    for (const x of [7, 8, 9]) { R(g, red[1], x, 7, 1, 4); R(g, '#f6b23c', x, 6, 1, 1); }
    R(g, 'rgba(220,220,220,.5)', 8 + f, 2, 1, 3); R(g, 'rgba(220,220,220,.35)', 7 + f, 0, 1, 2);
  });
  // 骨塔：兩格寬，枯枝與白骨一層層交疊成塔，塔頂一顆頭骨，底下燒著（三幀火）
  defObj(O.FL_BTOWER, 28, 44, 1, 3, (g, v, f) => {
    shadow(g, 0, 41, 28);
    R(g, OUT, 1, 34, 26, 8); R(g, '#3a2a22', 2, 35, 24, 5); R(g, '#5a3a22', 3, 35, 22, 1);
    for (let i = 0; i < 8; i++) { const y = 32 - i * 4, w = 24 - i * 3, x = 2 + Math.round(i * 1.5); R(g, OUT, x, y, w, 4);
      if (i % 2) { R(g, '#d8d0c0', x + 1, y + 1, w - 2, 2); R(g, '#f0e8d8', x + 1, y + 1, w - 4, 1); for (let k = x + 3; k < x + w - 2; k += 4) R(g, '#a8a090', k, y + 2, 1, 1); }
      else { R(g, wood[1], x + 1, y + 1, w - 2, 2); R(g, wood[2], x + 1, y + 1, w - 4, 1); } }
    R(g, OUT, 10, 0, 8, 6); R(g, '#e8e0d0', 11, 1, 6, 4); R(g, '#fff', 11, 1, 3, 1); R(g, '#2a2420', 12, 3, 1, 1); R(g, '#2a2420', 15, 3, 1, 1);   // 頭骨
    flame(g, 3, 35, f === 1, 1); flame(g, 11, 34, f !== 1, 1); flame(g, 19, 35, f === 2, 1); flame(g, 7, 30, f === 0, 0); flame(g, 17, 29, f === 2, 0);
  });
  // 祭桌：長桌、兩罈酒、一個豬頭、一碗血
  defObj(O.FL_QTABLE, 16, 20, 1, 1, (g) => {
    shadow(g, 0, 17, 16);
    R(g, OUT, 0, 9, 16, 9); R(g, wood[1], 1, 10, 14, 4); R(g, wood[2], 1, 10, 14, 1); R(g, wood[0], 2, 14, 2, 3); R(g, wood[0], 12, 14, 2, 3);
    R(g, red[2], 1, 13, 14, 1);   // 桌圍
    for (const x of [1, 12]) { R(g, OUT, x, 3, 4, 7); R(g, '#6a4a2e', x + 1, 4, 2, 5); R(g, red[2], x + 1, 3, 2, 2); }
    R(g, OUT, 5, 5, 6, 5); R(g, '#d9a090', 6, 6, 4, 3); R(g, '#f0c0b0', 6, 6, 2, 1); R(g, '#3a2a22', 7, 7, 1, 1); R(g, '#8a4a40', 9, 8, 1, 1);   // 豬頭
  });
  if (SEASON === 3) for (const id of [O.FL_SSCALE, O.FL_QTABLE, O.FL_STALL, O.FL_FLAG, O.FL_SCALE, O.FL_GAME, O.FL_RAIL]) for (const fs of OBJSPR[id].v) for (const c of fs) snowCap(c, id);
}
{ const br0 = buildRoadSprites; buildRoadSprites = function () { br0(); buildFestlocSprites(); }; }
for (const [id, c] of [[O.FL_STALL, '#c8a870'], [O.FL_FIRE, '#e8672e'], [O.FL_COAL, '#2a2830'], [O.FL_FLAG, '#b8392f'], [O.FL_SCALE, '#8a6145'], [O.FL_GAME, '#a8443a'],
  [O.FL_SMOKE, '#9aa852'], [O.FL_GUCAO, '#6f8f4a'], [O.FL_GUBUSH, '#6f8f4a'], [O.FL_RAIL, '#a87a54']]) ODEF[id].mini = c;

/* ---------- 物品小圖（8×8） ---------- */
Object.assign(ICONS, {
  fl_kcake: [['........', '..oooo..', '.oyyyyo.', 'oyywywyo', 'oyyrryyo', 'oywyyyyo', '.oyyyyo.', '..oooo..'], { y: '#e8c48a', w: '#f6ecd0', r: '#b8392f' }],
  fl_jerky: [['........', '.....oo.', '....orro', '...orrro', '..orrro.', '.orrro..', 'orrro...', '.oo.....'], { r: '#a8443a' }],
  fl_bhflag: [['h.......', 'hoooooo.', 'hkkkkko.', 'hkwkwko.', 'hkwwwko.', 'hkkkko..', 'hoooo...', 'h.......'], { h: '#a87a54', k: '#1c1c24', w: '#e8ecf2' }],
  fl_sachet: [['...rr...', '...rr...', '..oooo..', '.oggggo.', 'oggyyggo', 'oggyyggo', '.oggggo.', '..oooo..'], { r: '#b8392f', g: '#6f8f4a', y: '#e8c870' }],
  fl_gucao: [['..y..y..', '..g.yg..', '.gg.g.g.', '..gGg.g.', '...gGg..', '...rr...', '...gg...', '..g..g..'], { g: '#6f8f4a', G: '#9aa852', y: '#e6e0a0', r: '#b8392f' }],
  fl_hen: [['...rr...', '..orro..', '.owwwo..', '.owywwoo', '..owwwwo', '..owwwo.', '...y.y..', '...y.y..'], { w: '#e8e0d0', r: '#b8392f', y: '#d9a040' }],
  fl_water: [['........', '........', 'oooooooo', 'owbbbbwo', '.owwwwo.', '.owwwwo.', '..oooo..', '........'], { w: '#c8c0b0', b: '#8ab0d0' }],
  fl_hunxiang: [['.w..w...', '.w.w..w.', '..w..w..', '.rr.rr.r', '.bb.bb.b', '.bb.bb.b', '.bb.bb.b', 'oooooooo'], { w: '#d8d0c0', r: '#e8672e', b: '#8a6145' }],
  fl_qijiu: [['..rrrr..', '..oooo..', '.obbbbo.', 'obbBbbbo', 'obbrrbbo', 'obbbbbbo', '.obbbbo.', '..oooo..'], { b: '#6a4a2e', B: '#8a6a44', r: '#b8392f' }],
  fl_trapmap: [['........', 'oooooooo', 'owwwwwwo', 'owbwwrwo', 'owwbwwwo', 'owwwbbwo', 'owwwwwwo', 'oooooooo'], { w: '#e6dcc0', b: '#5a4a3a', r: '#b8392f' }]
});
