'use strict';
/* V2-SD 各地的節的畫（物件 1220–1229，fest_local.js）：節攤（0 開窯餅紅棚、1 香囊綠棚、2 炙肉皮棚、3 小旗黑白棚）、開窯的火（紅布、火盆）、煤筐、
 * 旗（0 合獸門灰旗、1 紅幡）、秤架、獵物架、藥堆（綠煙，兩格）、門口的蠱草、蠱草叢、觀禮的木欄；物品小圖（8×8）。畫法照 art.js（俯視、16 格、左上受光）。 */
function buildFestlocSprites() {
  const shadow = (g, x, y, w) => { R(g, 'rgba(20,16,30,.2)', x + 1, y, w - 2, 1); R(g, 'rgba(20,16,30,.26)', x, y + 1, w, 1); };
  const wood = ['#4a3322', '#6e4a33', '#8a6145', '#a87a54'], red = ['#5a2418', '#8f2a26', '#b8392f', '#d9584a'], grn = ['#2f4a2a', '#4a6a3a', '#6f8f4a', '#9aa852'];
  // 節攤：兩根柱撐一張條紋棚，攤上擺著那個節的貨
  const AW = [[red[2], '#d9b45a'], [grn[2], '#c8c86a'], ['#8a5c34', '#c99562'], ['#1c1c24', '#e8ecf2']];
  defObj(O.FL_STALL, 16, 28, 4, 1, (g, v) => {
    shadow(g, 0, 25, 16); R(g, wood[1], 0, 8, 2, 18); R(g, wood[1], 14, 8, 2, 18);
    R(g, OUT, 0, 0, 16, 1); for (let i = 0; i < 4; i++) { R(g, AW[v][i % 2], i * 4, 1, 4, 7); R(g, shade(AW[v][i % 2], .7), i * 4, 8, 4, 2); }
    R(g, wood[2], 0, 16, 16, 10); R(g, wood[3], 0, 16, 16, 2); R(g, wood[0], 0, 21, 16, 1);
    if (v === 0) for (const x of [2, 6, 10]) { R(g, OUT, x, 12, 4, 4); R(g, '#e8c48a', x + 1, 12, 2, 3); R(g, '#3a2a22', x + 1, 13, 1, 1); }   // 芝麻餅
    if (v === 1) for (const x of [2, 7, 11]) { R(g, OUT, x, 11, 3, 5); R(g, grn[3], x, 12, 3, 3); R(g, red[2], x + 1, 11, 1, 1); }       // 香囊
    if (v === 2) { R(g, OUT, 2, 11, 12, 5); R(g, '#7a3a22', 3, 12, 10, 3); for (let x = 4; x < 13; x += 3) R(g, '#c87a4a', x, 12, 2, 1); }   // 炙肉條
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
  // 旗：0 合獸門（灰旗上一隻縫過的獸頭）、1 紅幡（寫著字），兩格會飄
  defObj(O.FL_FLAG, 16, 36, 2, 2, (g, v, f) => {
    shadow(g, 4, 34, 8); R(g, OUT, 6, 2, 3, 33); R(g, wood[2], 7, 3, 1, 31); R(g, wood[3], 7, 3, 1, 4); R(g, wood[0], 5, 33, 5, 2);
    const c = v ? [red[1], red[2], red[3]] : ['#4a4a48', '#6a6a64', '#8a8a80'];
    for (let y = 4; y < 20; y++) { const dx = f && y > 12 ? 1 : 0, w = v ? 6 : 7 - (y > 15 ? y - 15 : 0); R(g, OUT, 9 + dx, y, w + 1, 1); R(g, y < 6 ? c[2] : c[1], 9 + dx, y, w, 1); }
    if (v) for (let y = 7; y < 17; y += 3) R(g, '#e8c870', 11 + (f && y > 12 ? 1 : 0), y, 2, 2);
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
  if (SEASON === 3) for (const id of [O.FL_STALL, O.FL_FLAG, O.FL_SCALE, O.FL_GAME, O.FL_RAIL]) for (const fs of OBJSPR[id].v) for (const c of fs) snowCap(c, id);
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
  fl_trapmap: [['........', 'oooooooo', 'owwwwwwo', 'owbwwrwo', 'owwbwwwo', 'owwwbbwo', 'owwwwwwo', 'oooooooo'], { w: '#e6dcc0', b: '#5a4a3a', r: '#b8392f' }]
});
