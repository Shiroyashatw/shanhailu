'use strict';
/* 第 38 批 8F：東山與海內海外的五處宅子——鎮東城（大宅）、黑水渡、招搖鎮、奇肱國、三身國（中宅）。
 * 骨架照 8A（home.js、home_furn.js、art_home.js；介面 docs/specs/batch38/api_8A.md）。這支只登記宅地、樣式、十樣當地家具，
 * 鎮東城把城牆往東南推出去一塊（town.ext），其餘四處把門口接到街上。物件 6940–6949，地面 430（鎮東城舊廟的暗紅方磚）。
 * 存檔：家具自己的狀態寫在擺著的那一筆家具的第 5 格（S.home.s[宅].f[i][4]）——十二神小龕供第幾座、機關燈關著；
 *   宅子那一筆多兩個欄位：bath 哪一天泡過藥浴、chime 自鳴鐘上一次報時（舊存檔沒有＝沒泡過、沒報過）。
 *   魚架掛的魚照現成的曬架存（S.dry.racks，own 'home'）。 */

Object.assign(G, { HM_ZD_BRICK: 430 }); GC[G.HM_ZD_BRICK] = '#6a3a30';
Object.assign(O, { HM_ZD_SHRINE: 6940, HM_ZD_LAMP: 6941, HM_HS_FISH: 6942, HM_HS_LAMP: 6943, HM_ZY_TREE: 6944, HM_ZY_CHART: 6945,
  HM_QG_CLOCK: 6946, HM_QG_LAMP: 6947, HM_SS_MIRROR: 6948, HM_SS_TUB: 6949 });

/* ---------- 樣式：牆五色＋pat（牆面的花樣，下面 drawWall 畫）、屋裡地板、院子 ---------- */
Object.assign(HOME_STYLE, {
  zd: { wall: { top: '#4a5652', top2: '#5e6a66', top3: '#3a4442', face: '#7a8682', face2: '#5e6a66' }, floor: G.HM_ZD_BRICK, yard: G.ZD_SLAB },   // 鎮東城：跟城裡民居同一種青灰石牆
  hs: { wall: { top: '#2e2620', top2: '#40342a', top3: '#201a16', face: '#5a4636', face2: '#3e3026' }, pat: 'plank', floor: G.BOARD, yard: G.BOARD },   // 黑水渡：泡過水的深色木板
  zy: { wall: { top: '#4a6a8a', top2: '#5e82a4', top3: '#344e6a', face: '#d8a850', face2: '#b8863a' }, pat: 'plank', floor: G.WOOD, yard: G.DIRT },   // 招搖鎮：桂木板牆，屋頂跟鎮上一樣藍瓦
  qg: { wall: { top: '#3e6a5a', top2: '#4e7e6a', top3: '#2e4e42', face: '#8a6a48', face2: '#6a5038', band: '#5a9a82', rivet: '#e0b070' }, pat: 'rivet', floor: G.WOOD, yard: G.QG_SLATE },   // 奇肱國：木板外包一道道銅皮（銅綠、鉚釘）
  ss: { wall: { top: '#c8ccc8', top2: '#e4e6e2', top3: '#a8aca8', face: '#b8604a', face2: '#d8b870', face3: '#6a8a9a' }, pat: 'tri', floor: G.SS3_STONE, yard: G.SS3_STONE }   // 三身國：紅、黃、青三色磚，牆頭白石
});
// 牆面花樣：照原本的畫完，再把正面（不含頂上那一排與最底一排）蓋成木板、包銅、三色磚。窗、南側只露頂的牆不畫
function hdsWallPat(g, st, sx, sy, tx, ty) {
  const w = st.wall, y0 = sy + 1, H = 14;
  if (st.pat === 'tri') {
    const C = [w.face, w.face2, w.face3];
    R(g, w.top3, sx, y0, 16, H);
    for (let r = 0; r < 4; r++) { const yy = y0 + r * 4 - (r === 3 ? 1 : 0), hh = r === 3 ? 2 : 3, off = (ty + r) % 2 ? 4 : 0;
      for (let bx = -off; bx < 16; bx += 8) { const x = Math.max(0, bx + 1), ww = Math.min(16, bx + 8) - x; if (ww <= 0) continue; const c = C[(h2(tx * 4 + ((bx + off) >> 3), ty * 4 + r, 6941) * 3) | 0];
        R(g, c, sx + x, yy, ww, hh); R(g, shade(c, 1.18), sx + x, yy, ww, 1); } }
    R(g, SS3_TEAL[1], sx, sy + 13, 16, 2);   // 牆腳一道青綠的漆，跟三身國的白石牆一樣
    return;
  }
  R(g, w.face, sx, y0, 16, H);
  for (let x = 0; x < 16; x += 4) { R(g, w.top3, sx + x, y0, 1, H); R(g, shade(w.face, 1.15), sx + x + 1, y0, 1, H); }
  for (let i = 0; i < 2; i++) { const gx = sx + 2 + ((h2(tx, ty, 6942 + i) * 3) | 0) * 4, gy = y0 + 2 + ((h2(tx, ty, 6944 + i) * 9) | 0); R(g, w.face2, gx, gy, 1, 3); }   // 木紋、節
  if (st.pat === 'rivet') for (const yy of [y0 + 3, y0 + 10]) { R(g, w.top3, sx, yy - 1, 16, 1); R(g, w.band, sx, yy, 16, 2); R(g, shade(w.band, 1.25), sx, yy, 16, 1); for (let x = 2; x < 16; x += 5) R(g, w.rivet, sx + x, yy, 1, 1); }
  R(g, w.face2, sx, sy + 14, 16, 1);
}
{ const dw = drawWall; drawWall = function (g, type, sx, sy, tx, ty, southWall, win) {
  const st = !southWall && type === O.WALL_S && homeStyleAt(tx, ty), r = dw(g, type, sx, sy, tx, ty, southWall, win);
  if (st && st.pat) hdsWallPat(g, st, sx, sy, tx, ty);
  return r;
}; }
// 鎮東城的屋裡：舊廟拆下來的暗紅方磚，磚縫深、偶爾一塊缺角
function hdsBrick(g) {
  for (let ty = 0; ty < MH; ty++) for (let tx = 0; tx < MW; tx++) {
    if (GR[K(tx, ty)] !== G.HM_ZD_BRICK) continue; const px = tx * 16, py = ty * 16;
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const c = ['#6a3a30', '#74423a', '#5e342c', '#7a4a3e'][(h2(tx * 2 + i, ty * 2 + j, 6946) * 4) | 0];
      R(g, '#3a221e', px + i * 8, py + j * 8, 8, 8); R(g, c, px + i * 8 + 1, py + j * 8 + 1, 7, 7); R(g, shade(c, 1.15), px + i * 8 + 1, py + j * 8 + 1, 7, 1);
      if (h2(tx * 2 + i, ty * 2 + j, 6947) > .9) R(g, '#4a2a24', px + i * 8 + 5, py + j * 8 + 5, 3, 3); }
  }
}
{ const g0 = MAPS.zhendong.ground; MAPS.zhendong.ground = function (g) { g0.apply(this, arguments); hdsBrick(g); }; }

/* ---------- 家具的圖 ---------- */
const HDS_GODC = ['#4a5a8a', '#8a6a4a', '#d8902a', '#e8e0d0', '#3a8a6a', '#6a9a3a', '#a8402a', '#d8d0b0', '#b87a3a', '#c83a2a', '#9a7a5a', '#3a3a4a'];   // 子鼠到亥豬
function hdsSprites() {
  const sh = (g, x, y, w) => { R(g, 'rgba(20,16,30,.2)', x + 1, y - 1, w - 2, 1); R(g, 'rgba(20,16,30,.26)', x, y, w, 2); };
  const WD = ['#3d2a3a', '#6e4a33', '#8a6145', '#a87a52', '#c99a68'], ST = ['#4a5652', '#5e6a66', '#7a8682', '#8a9690', '#b4bcb6'];
  // 十二神小龕（鎮東城）：青灰瓦頂、紅漆的龕，供著一尊小神像；十二個變體＝十二座，像的顏色與頭上的記號不同
  defObj(O.HM_ZD_SHRINE, 16, 24, 12, 1, (g, v) => {
    sh(g, 2, 22, 12); R(g, OUT, 2, 18, 12, 5); R(g, WD[1], 3, 19, 10, 3); R(g, WD[2], 3, 19, 10, 1);
    R(g, OUT, 2, 6, 12, 13); R(g, '#7a2a22', 3, 7, 10, 11); R(g, '#9a3a2e', 3, 7, 1, 11); R(g, '#2a1a14', 5, 9, 6, 8);
    R(g, OUT, 0, 3, 16, 5); R(g, ST[1], 1, 4, 14, 3); R(g, ST[3], 1, 4, 14, 1); R(g, OUT, 6, 0, 4, 4); R(g, ST[2], 7, 1, 2, 2);
    const c = HDS_GODC[v]; R(g, c, 7, 11, 2, 2); R(g, c, 6, 13, 4, 4); R(g, shade(c, 1.3), 6, 13, 1, 3); R(g, '#e8c45a', 6, 16, 4, 1);
    if (v % 3 === 0) { R(g, c, 6, 10, 1, 1); R(g, c, 9, 10, 1, 1); } else if (v % 3 === 1) R(g, c, 7, 10, 2, 1); else { R(g, c, 6, 11, 1, 1); R(g, c, 9, 11, 1, 1); }   // 耳、角、鬚
    R(g, '#f6b23c', 4, 16, 1, 1); R(g, '#f6b23c', 11, 16, 1, 1); R(g, '#e8c45a', 4 + (v % 6), 8, 1, 1);
  });
  // 石燈（鎮東城）：跟城裡的石燈籠同一路，小一號；燈窗兩格閃
  defObj(O.HM_ZD_LAMP, 16, 24, 1, 2, (g, v, f) => {
    sh(g, 2, 22, 12); R(g, OUT, 3, 19, 10, 4); R(g, ST[1], 4, 20, 8, 2); R(g, ST[3], 4, 20, 8, 1);
    R(g, OUT, 6, 13, 4, 7); R(g, ST[2], 7, 13, 2, 7); R(g, ST[3], 7, 13, 1, 7);
    R(g, OUT, 3, 7, 10, 7); R(g, ST[2], 4, 8, 8, 5); R(g, '#3a2a1a', 6, 9, 4, 3); R(g, f ? '#ffd76a' : '#f6b23c', 6, 9, 4, 3); R(g, '#fff1b0', 7, 10, 2, 1);
    R(g, OUT, 1, 4, 14, 4); R(g, ST[1], 2, 5, 12, 2); R(g, ST[3], 2, 5, 12, 1); R(g, OUT, 6, 1, 4, 4); R(g, ST[2], 7, 2, 2, 2);
  });
  // 魚架（黑水渡）：兩根樁一根橫竿；0 空的、1 掛著魚
  defObj(O.HM_HS_FISH, 16, 24, 2, 1, (g, v) => {
    sh(g, 0, 22, 16); for (const x of [1, 12]) { R(g, OUT, x, 4, 3, 19); R(g, WD[1], x + 1, 4, 1, 19); }
    R(g, OUT, 0, 3, 16, 3); R(g, WD[2], 1, 4, 14, 1);
    for (const x of [4, 7, 10]) { R(g, '#c9bfa8', x + 1, 6, 1, 2); if (!v) continue;
      R(g, OUT, x, 8, 3, 9); R(g, '#8a9aa0', x + 1, 8, 1, 8); R(g, '#b8c4c8', x + 1, 9, 1, 3); R(g, OUT, x - 1 + (x % 2), 16, 4, 2); R(g, '#6a7a80', x, 16, 2, 1); }
  });
  // 黑水燈（黑水渡）：鐵架上一盞黑玻璃燈，燒的是冷藍的火
  defObj(O.HM_HS_LAMP, 16, 22, 1, 2, (g, v, f) => {
    sh(g, 4, 21, 8); R(g, OUT, 4, 19, 9, 2); R(g, '#3a4048', 5, 19, 7, 1); R(g, OUT, 7, 14, 3, 6); R(g, '#4a5460', 8, 14, 1, 6);
    R(g, OUT, 3, 5, 10, 10); R(g, '#1e2830', 4, 6, 8, 8); R(g, f ? '#9ad8ff' : '#6ab8f0', 6, 8, 4, 5); R(g, '#e8f8ff', 7, 10 - f, 2, 2);
    R(g, OUT, 2, 3, 12, 3); R(g, '#4a5460', 3, 4, 10, 1); R(g, OUT, 7, 0, 3, 4); R(g, '#3a4048', 8, 1, 1, 2);
  });
  // 桂樹盆景（招搖鎮）：青花盆裡一棵小桂樹，開著碎碎的黃花
  defObj(O.HM_ZY_TREE, 16, 22, 1, 1, (g) => {
    sh(g, 3, 21, 10); R(g, OUT, 3, 15, 10, 6); R(g, '#e8ecf0', 4, 16, 8, 4); R(g, '#4a6a8a', 4, 17, 8, 1); R(g, '#4a6a8a', 6, 18, 1, 1); R(g, '#4a6a8a', 9, 18, 1, 1);
    R(g, OUT, 7, 9, 3, 7); R(g, WD[1], 8, 9, 1, 7); R(g, WD[1], 9, 11, 2, 1);
    for (let y = 1; y < 12; y++) for (let x = 1; x < 15; x++) { const dx = (x + .5 - 8) / 7, dy = (y + .5 - 6.5) / 5.5; if (dx * dx + dy * dy > 1) continue;
      R(g, dx * dx + dy * dy > .8 ? '#2a4a2e' : h2(x, y, 6948) > .8 ? '#e8c040' : dx + dy < -.3 ? '#5a8a4a' : '#3e6a3a', x, y, 1, 1); }
  });
  // 海圖桌（招搖鎮，佔兩格）：0 橫放、1 直放；桌上攤著一張海圖，紅線是航路
  defObj(O.HM_ZY_CHART, 32, 34, 2, 1, (g, v) => {
    const paper = (x, y, w, h) => { R(g, '#e8dcb0', x, y, w, h); R(g, '#d4c494', x, y + h - 1, w, 1);
      for (let i = 0; i < h - 2; i++) R(g, '#5a8ab0', x + 2 + Math.round(Math.sin(i * .9) * 2) + (i > h / 2 ? 2 : 0), y + 1 + i, 2, 1);
      for (let i = 0; i < 4; i++) R(g, '#c8402a', x + w - 4 - i * ((w - 6) / 4 | 0), y + 2 + (i * (h - 4) / 4 | 0), 1, 1); };
    if (!v) { sh(g, 1, 33, 30); R(g, OUT, 1, 26, 3, 7); R(g, OUT, 28, 26, 3, 7); R(g, WD[1], 2, 26, 1, 6); R(g, WD[1], 29, 26, 1, 6);
      R(g, OUT, 0, 16, 32, 11); R(g, WD[2], 1, 17, 30, 9); R(g, WD[3], 1, 17, 30, 1); R(g, WD[1], 1, 25, 30, 1); paper(4, 18, 24, 6); R(g, '#3d2a3a', 26, 19, 2, 3); return; }
    sh(g, 1, 33, 14); R(g, OUT, 1, 28, 3, 5); R(g, OUT, 12, 28, 3, 5); R(g, WD[1], 2, 28, 1, 4); R(g, WD[1], 13, 28, 1, 4);
    R(g, OUT, 0, 4, 16, 25); R(g, WD[2], 1, 5, 14, 22); R(g, WD[3], 1, 5, 14, 1); R(g, WD[1], 1, 27, 14, 1); paper(3, 7, 10, 18);
  });
  OBJSPR[O.HM_ZY_CHART].ox = 0;
  // 自鳴鐘（奇肱國）：木殼包銅，錶盤、擺錘兩格來回擺
  defObj(O.HM_QG_CLOCK, 16, 30, 1, 2, (g, v, f) => {
    sh(g, 2, 29, 12); R(g, OUT, 2, 2, 12, 27); R(g, WD[1], 3, 3, 10, 25); R(g, WD[2], 3, 3, 1, 25); R(g, '#b87a44', 3, 3, 10, 2); R(g, '#3e6a5a', 3, 26, 10, 2);
    R(g, OUT, 6, 0, 4, 3); R(g, '#d8a050', 7, 1, 2, 1);
    R(g, OUT, 4, 6, 8, 8); R(g, '#b87a44', 4, 6, 8, 8); R(g, '#f0e6c8', 5, 7, 6, 6); R(g, OUT, 7, 8, 1, 3); R(g, OUT, 8, 10, 2, 1); for (const [x, y] of [[7, 7], [10, 10], [7, 12], [5, 10]]) R(g, '#8a6a48', x, y, 1, 1);
    R(g, OUT, 4, 15, 8, 10); R(g, '#2a1a14', 5, 16, 6, 8); R(g, '#b87a44', 7 + (f ? -1 : 1), 16, 1, 5); R(g, '#e8b44a', (f ? 5 : 8), 21, 3, 2); R(g, '#3e6a5a', 2, 14, 12, 1);
  });
  // 機關燈（奇肱國）：銅柱上一顆玻璃燈泡，旁邊一個齒輪；0 亮、1 關著
  defObj(O.HM_QG_LAMP, 16, 24, 2, 2, (g, v, f) => {
    sh(g, 3, 23, 10); R(g, OUT, 3, 20, 10, 3); R(g, '#3e6a5a', 4, 21, 8, 1); R(g, OUT, 7, 10, 3, 11); R(g, '#b87a44', 8, 10, 1, 11);
    R(g, OUT, 10, 13, 5, 5); R(g, '#a8743a', 11, 14, 3, 3); R(g, '#3a2a1a', 12, 15, 1, 1); R(g, '#d8a050', (v ? 11 : 11 + f * 2), 13, 1, 1);
    R(g, OUT, 4, 1, 9, 10); R(g, v ? '#4a5a5a' : f ? '#ffe68a' : '#ffd060', 5, 2, 7, 8); R(g, v ? '#7a8a8a' : '#fffbe0', 6, 3, 2, 2);
    R(g, '#3e6a5a', 8, 1, 1, 10); R(g, '#3e6a5a', 4, 6, 9, 1);
  });
  // 三面鏡（三身國）：中間一面、兩邊各一面斜著，青綠漆框，白石座
  defObj(O.HM_SS_MIRROR, 16, 24, 1, 1, (g) => {
    sh(g, 2, 23, 12); R(g, OUT, 3, 17, 10, 3); R(g, '#e4e6e2', 4, 18, 8, 1); R(g, OUT, 4, 19, 2, 4); R(g, OUT, 10, 19, 2, 4); R(g, '#c8ccc8', 4, 19, 1, 3); R(g, '#c8ccc8', 11, 19, 1, 3);
    R(g, OUT, 5, 1, 6, 16); R(g, SS3_TEAL[0], 5, 1, 6, 16); R(g, '#c8d8e0', 6, 2, 4, 14); R(g, '#eef6fa', 6, 2, 1, 7);
    for (const x of [0, 11]) { R(g, OUT, x, 4, 5, 12); R(g, SS3_TEAL[0], x + 1, 4, 3, 12); R(g, '#a8bcc8', x + 1, 5, 3, 10); R(g, '#d8e6ee', x + (x ? 3 : 1), 5, 1, 5); }
  });
  // 藥浴桶（三身國，佔兩格）：0 橫放、1 直放；木桶、兩道鐵箍，青綠的藥水冒著熱氣
  defObj(O.HM_SS_TUB, 32, 34, 2, 2, (g, v, f) => {
    const st = (x, y) => { R(g, 'rgba(240,248,246,.55)', x, y - f, 1, 2); };
    if (!v) { sh(g, 1, 33, 30); R(g, OUT, 0, 20, 32, 13); R(g, WD[2], 1, 22, 30, 10); for (let x = 4; x < 31; x += 4) R(g, WD[1], x, 22, 1, 10);
      R(g, '#55586a', 1, 24, 30, 1); R(g, '#55586a', 1, 29, 30, 1); R(g, OUT, 0, 13, 32, 9); R(g, WD[3], 1, 14, 30, 7); R(g, WD[4], 1, 14, 30, 1);
      R(g, SS3_TEAL[0], 3, 15, 26, 5); R(g, SS3_TEAL[1], 4, 15, 12, 1); R(g, SS3_TEAL[2], 7, 17, 3, 1); R(g, SS3_TEAL[2], 19, 18, 4, 1); R(g, '#7a9a4a', 22, 16, 2, 1);
      st(8, 10); st(16, 9); st(23, 10); return; }
    sh(g, 1, 33, 14); R(g, OUT, 0, 24, 16, 9); R(g, WD[2], 1, 25, 14, 7); for (let x = 4; x < 15; x += 4) R(g, WD[1], x, 25, 1, 7); R(g, '#55586a', 1, 28, 14, 1);
    R(g, OUT, 0, 2, 16, 24); R(g, WD[3], 1, 3, 14, 22); R(g, WD[4], 1, 3, 14, 1); R(g, SS3_TEAL[0], 3, 5, 10, 18); R(g, SS3_TEAL[1], 4, 5, 3, 10); R(g, SS3_TEAL[2], 8, 12, 2, 1); R(g, '#7a9a4a', 9, 18, 1, 2);
    st(6, 0); st(10, 1);
  });
  OBJSPR[O.HM_SS_TUB].ox = 0;
}
{ const b0 = buildObjSprites; buildObjSprites = function () { b0(); hdsSprites(); }; }

/* ---------- 家具：作用都接現成的系統 ---------- */
const HDS_GODS = ['zi', 'chou', 'yin', 'mao', 'chen', 'si', 'wu', 'wei', 'shen', 'you', 'xu', 'hai'];   // 十二神（map_miaoqun.js DS_GOD）從子鼠排起
const HDS_SHI = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
const HDS_CHIME = [5, 11, 17, 23];   // 自鳴鐘在家報的四個時點：卯、午、酉、子的頭一刻
const hdsShi = () => HDS_SHI[Math.floor(((hour() + 1) % 24) / 2)];
const hdsAt = (k) => { const a = HM_AT.get(k), R = a && homeRec(a.sid); return R && R.f[a.i] ? { a, R, f: R.f[a.i] } : null; };
const hdsH = (act, st) => ({ how: '撞上去', act, t: '', st: st || '', off: false });
// 撞第一下先說要做什麼、多久（跟 home.js 在家睡一樣：同一格、同一刻、人沒動再撞一下，F 直接做）
let HDS_ASK = null;
function hdsAsk(k, x, y, t) {
  const a = HDS_ASK; HDS_ASK = null;
  if (BUMP_F || (a && a.k === k && a.t === S.t && a.x === P.x && a.y === P.y)) return true;
  HDS_ASK = { k, t: S.t, x: P.x, y: P.y }; stopHold(); say([x, y], `再撞一下或按 F：${t}`, { info: 1 }); return false;
}
// 魚架：現成的曬架（dry.js），一座 own 'home' 的架子記在擺魚架那一格；第一次撞才建
const hdsRack = (x, y) => dryAt(mapId(), x, y);
function hdsRackMake(x, y) { let r = hdsRack(x, y); if (!r) { r = { m: mapId(), x, y, own: 'home', slots: [], news: [] }; dryS().racks.push(r); } return r; }
// 藥浴：照三身國醫館的泡藥浴（map_sanshen.js ss3Soak：1 小時、疲累 −40、寒意歸零），在家不收錢、一天一次
function hdsSoak(x, y, k) {
  const s = homeSiteAt(x, y), R = s && homeRec(s.id); if (!R) return;
  if (R.bath === day()) return log('今天已經泡過藥浴了，藥性要隔一天再泡才有用。');
  if (dangerNear()) return log('附近有敵人，泡不下去。', 'bad');
  if (!hdsAsk(k, x, y, '泡藥浴・1 小時')) return;
  const d0 = day(); for (const q of SAYS.slice()) sayDrop(q);
  if (!passTime(60, {})) { if (!S.over && !S.arrest) log('你被打斷了，沒泡成。', 'bad'); return; }
  R.bath = d0; P.fat = Math.max(0, P.fat - 40); P.cold = 0;
  log('你泡進自家桶裡青綠的藥水，水溫溫的，1 小時後出來，筋骨都鬆了。（疲累 −40、寒意歸零）', 'good'); UI.refresh();
}
function hdsLampOff(f, k, s) { if (!f[4]) return; for (let i = LIGHTS.length - 1; i >= 0; i--) { const L = LIGHTS[i]; if (L.hm === s.id && K(L.x, L.y) === k) LIGHTS.splice(i, 1); } }

homeFurn({ id: 'zd_shrine', n: '十二神小龕', o: O.HM_ZD_SHRINE, price: 120, comfort: 7, cat: 'decor', local: true, t: '舊廟拆下來的小神龕，十二座輪著供',
  use(x, y, k) { const q = hdsAt(k); if (!q) return; q.f[4] = ((q.f[4] || 0) + 1) % 12; homeSync(); log(`你把小龕裡的神像換成了${dsGodName(HDS_GODS[q.f[4]])}，點了一炷香。`); },
  hint(k) { const q = hdsAt(k); return hdsH('換一座供', `現在供${dsGodName(HDS_GODS[(q && q.f[4]) || 0])}`); },
  state(f, k) { OVAR[k] = (f[4] || 0) % 12; } });
homeFurn({ id: 'zd_lamp', n: '石燈', o: O.HM_ZD_LAMP, price: 60, comfort: 3, cat: 'light', where: 'any', local: true, light: 3.5, t: '小一號的石燈籠，屋裡院子都擺得，夜裡亮' });
homeFurn({ id: 'hs_fish', n: '魚架', o: O.HM_HS_FISH, price: 70, comfort: 2, cat: 'craft', local: true, t: '掛魚肉曬乾的架子，跟野外的曬架一樣曬（看天氣），不會被野獸叼走',
  use(x, y) { dryPanel(hdsRackMake(x, y)); },
  hint(k, x, y) { const r = hdsRack(x, y); return hdsH(r ? dryLine(r) : '空的・掛魚肉'); },
  state(f, k, s) { const r = dryAt(s.map, k % MW, (k / MW) | 0); OVAR[k] = r && r.slots.length ? 1 : 0; } });
homeFurn({ id: 'hs_lamp', n: '黑水燈', o: O.HM_HS_LAMP, price: 50, comfort: 3, cat: 'light', local: true, light: 3.5, t: '黑玻璃罩著冷藍的火，渡口人家夜裡點的燈' });
homeFurn({ id: 'zy_tree', n: '桂樹盆景', o: O.HM_ZY_TREE, price: 110, comfort: 8, cat: 'decor', local: true, t: '招搖山的桂樹壓成的盆景，開花時一屋子香' });
homeFurn({ id: 'zy_chart', n: '海圖桌', o: O.HM_ZY_CHART, size: [2, 1], rot: true, price: 150, comfort: 4, cat: 'table', local: true, t: '桌上攤著船行畫的海圖，撞了看天下圖',
  use() { mapPanel(1); }, hint() { return hdsH('看天下圖'); } });
homeFurn({ id: 'qg_clock', n: '自鳴鐘', o: O.HM_QG_CLOCK, price: 160, comfort: 4, cat: 'decor', local: true, t: '奇肱國的機關鐘，撞了說現在幾時；人在家裡，卯、午、酉、子四個時點會響',
  use() { log(`自鳴鐘：現在是${hdsShi()}時（${clockOf(S.t)}）。`); }, hint() { return hdsH('看幾時', `${hdsShi()}時`); } });
homeFurn({ id: 'qg_lamp', n: '機關燈', o: O.HM_QG_LAMP, price: 90, comfort: 3, cat: 'light', local: true, light: 3.5, t: '銅柱上的玻璃燈，撞一下開、再撞一下關',
  use(x, y, k) { const q = hdsAt(k); if (!q) return; q.f[4] = q.f[4] ? 0 : 1; homeSync(); log(q.f[4] ? '你扳了一下齒輪，機關燈滅了。' : '你扳了一下齒輪，機關燈喀一聲亮了。'); },
  hint(k) { const q = hdsAt(k); return hdsH(q && q.f[4] ? '打開' : '關掉', q && q.f[4] ? '關著' : '亮著'); },
  state(f, k, s) { OVAR[k] = f[4] ? 1 : 0; hdsLampOff(f, k, s); } });
homeFurn({ id: 'ss_mirror', n: '三面鏡', o: O.HM_SS_MIRROR, price: 140, comfort: 5, cat: 'decor', local: true, t: '三面鏡子照得到前後左右，撞了重新打理樣貌',
  use() { plPanel(0, () => log('你對著三面鏡把自己從頭到腳重新打理了一番。')); }, hint() { return hdsH('換樣貌', '髮式、膚色、身形、衣色'); } });
homeFurn({ id: 'ss_tub', n: '藥浴桶', o: O.HM_SS_TUB, size: [2, 1], rot: true, price: 200, comfort: 4, cat: 'decor', local: true, t: '換骨樓配的藥浴，一天泡一次：1 小時、疲累 −40、寒意歸零，不收錢',
  use: hdsSoak, hint(k, x, y) { const s = homeSiteAt(x, y), R = s && homeRec(s.id), done = R && R.bath === day();
    return { how: '撞上去', act: done ? '今天泡過了' : '泡藥浴', t: done ? '' : '1 小時', st: done ? '明天再泡' : '疲累 −40、寒意歸零', off: !!done }; } });

// 擺上去之後照家具自己的狀態改樣子（小龕供哪座、魚架有沒有魚、機關燈關了沒光）
{ const hb0 = homeBuildSite; homeBuildSite = function (s) {
  const r = hb0(s), R = homeRec(s.id); if (!R) return r;
  for (const f of R.f) { const D = HOME_FURN[f[0]]; if (D && D.state) D.state(f, homeRoot(homeFoot(D, s.x + f[1], s.y + f[2], f[3])), s); }
  return r;
}; }
// 魚架：曬架寫回地圖時（dry.js dryPut）家裡那幾座不換成野外的曬架，留著魚架的圖；夜裡野獸進不了屋、不擲叼走與引狼
{ const p0 = dryPut; dryPut = function (id) { p0(id); if (!S) return; for (const r of dryS().racks) if (r.own === 'home' && r.m === id) { const k = K(r.x, r.y); if (OB[k] === O.DRY_RACK) { OB[k] = O.HM_HS_FISH; OVAR[k] = r.slots.length ? 1 : 0; } } }; }
{ const n0 = dryNight; dryNight = function (r, t) { if (r.own !== 'home') return n0(r, t); }; }
// 收魚架：上面還掛著東西不收；收了把那座架子的紀錄一起拿掉
{ const t0 = homeTake; homeTake = function (sid, i) {
  const s = HOME_BY[sid], R = homeRec(sid), f = R && R.f[i]; if (!f || f[0] !== 'hs_fish') return t0(sid, i);
  const D = dryS(), r = D.racks.find(q => q.own === 'home' && q.m === s.map && q.x === s.x + f[1] && q.y === s.y + f[2]);
  if (r && r.slots.length) return '魚架上還掛著東西，先收下來才收得起來';
  const why = t0(sid, i); if (!why && r) D.racks.splice(D.racks.indexOf(r), 1); return why;
}; }
// 自鳴鐘：人在自己家（擺著自鳴鐘的那一處），卯、午、酉、子的頭一刻報一次
function hdsChime() {
  const s = homeHere(), R = s && homeRec(s.id); if (!R || !R.f.some(f => f[0] === 'qg_clock')) return;
  const h = hour(); if (!HDS_CHIME.includes(h) || S.t % 60 >= 15) return;
  const key = day() * 24 + h; if (R.chime === key) return; R.chime = key;
  log(`自鳴鐘噹噹響了幾下：${HDS_SHI[Math.floor(((h + 1) % 24) / 2)]}時到了。`, 'sys');
}
{ const TP0 = tickPlayer; tickPlayer = function (o) { TP0(o); if (S && P && !P._away && !S.over) hdsChime(); }; }
// 黑水燈：夜裡在燈的周圍再疊一圈冷藍的光（現成的燈光一律是暖黃，render.js lighting）
{ const fx0 = MAPS.heishui.fx; MAPS.heishui.fx = function (now, x0, y0, x1, y1, na, post) {
  const r = fx0.apply(this, arguments); if (!post || na < .02) return r;
  vg.globalCompositeOperation = 'lighter';
  for (const L of LIGHTS) { if (L.o !== O.HM_HS_LAMP || L.x < x0 - 4 || L.x > x1 + 4 || L.y < y0 - 4 || L.y > y1 + 4) continue;
    const cx = L.x * 16 + 8 - camx, cy = L.y * 16 + 2 - camy, rr = L.r * 16 * .8, gr = vg.createRadialGradient(cx, cy, 0, cx, cy, rr);
    gr.addColorStop(0, `rgba(110,190,255,${(.32 * na).toFixed(3)})`); gr.addColorStop(1, 'rgba(110,190,255,0)'); vg.fillStyle = gr; vg.fillRect(cx - rr, cy - rr, rr * 2, rr * 2); }
  vg.globalCompositeOperation = 'source-over'; return r;
}; }

/* ---------- 鎮東城：城牆往東南推出去一塊（貧民坊東邊、無皋村的南半），宅子在裡面 ---------- */
// 推出去的那一塊（含城牆）：北牆 y46–47、東牆 x98–99、南牆 y62–63、西牆 x79–80（y57 以下；y48–54 原本的東牆拆開，接貧民坊的街）
const HDS_ZD_EXT = [79, 46, 99, 63];
MAPS.zhendong.town.ext = [HDS_ZD_EXT];
function hdsZdBuild() {
  const [X0, Y0, X1, Y1] = HDS_ZD_EXT, rect = (x0, y0, x1, y1, fn) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) fn(x, y, K(x, y)); };
  const slab = (x, y, k) => { GR[k] = G.ZD_SLAB; ROAD[k] = 1; };
  rect(88, 44, 89, 45, (x, y, k) => { GR[k] = G.WATER; ROAD[k] = 0; });   // 無皋村南北兩半之間的石拱橋：南岸成了城牆，拆掉
  rect(X0, Y0, X1, Y1, (x, y, k) => {
    OB[k] = 0; delete OVAR[k]; delete NODE_AT[k];
    const gate = x >= 92 && x <= 93 && y >= Y1 - 1, wall = !gate && ((x <= X0 + 1 && (y <= Y0 + 1 || y >= 55)) || x >= X1 - 1 || y <= Y0 + 1 || y >= Y1 - 1);
    if (wall) { OB[k] = O.WALL_T; GR[k] = G.GRASS; ROAD[k] = 0; } else slab(x, y, k);
  });
  rect(92, 64, 93, 64, (x, y, k) => { GR[k] = G.PATH; ROAD[k] = 1; OB[k] = 0; });   // 南門洞出去接青溪的矮石板橋
  for (const [x, y] of [[81, 48], [81, 61], [91, 61]]) OB[K(x, y)] = O.ZD_LANTERN;
  OB[K(97, 61)] = O.ZD_WELL; OB[K(97, 60)] = O.ZD_WILLOW; OVAR[K(97, 60)] = 1;
  for (let i = LIGHTS.length - 1; i >= 0; i--) { const L = LIGHTS[i]; if (inR4(HDS_ZD_EXT, L.x, L.y) && OB[K(L.x, L.y)] !== L.o) LIGHTS.splice(i, 1); }
  for (const [x, y] of [[81, 48], [81, 61], [91, 61]]) LIGHTS.push({ x, y, r: ODEF[O.ZD_LANTERN].l, o: O.ZD_LANTERN });
}
{ const B0 = MAPS.zhendong.build; MAPS.zhendong.build = function () { const r = B0.apply(this, arguments); hdsZdBuild(); return r; }; }

/* ---------- 另外四處：清出宅地、把門口接到街上 ---------- */
// 黑水渡：中央棧台南緣，苦力棚東邊；屋子後半伸到水上（兩邊立木樁），門口正對碼頭棧道
// 招搖鎮：主街北邊、招搖驛西邊的空地，門口鋪一格石階接主街
// 奇肱國：零件鋪南邊、試機場東邊，門口鋪石板接東邊的巷子；原本巷口那盞燈挪到試機場的柵角
// 三身國：藥局南邊，門口一格白石
const HDS_PREP = {
  heishui(s) { for (const [x, y] of [[45, 56], [45, 57], [56, 56], [56, 57]]) { OB[K(x, y)] = O.HS2_PILE; OVAR[K(x, y)] = 0; } },
  zhaoyao() { const k = K(37, 39); GR[k] = G.ZY_STEP; ROAD[k] = 1; OB[k] = 0; },
  qigong() { for (const x of [76, 77, 78]) { const k = K(x, 60); GR[k] = G.QG_SLATE; ROAD[k] = 1; OB[k] = 0; }
    const k0 = K(70, 51); if (OB[k0] === O.QG_LAMP) { OB[k0] = 0; for (let i = LIGHTS.length - 1; i >= 0; i--) if (LIGHTS[i].x === 70 && LIGHTS[i].y === 51) LIGHTS.splice(i, 1); }
    OB[K(68, 52)] = O.QG_LAMP; if (ODEF[O.QG_LAMP].l) LIGHTS.push({ x: 68, y: 52, r: ODEF[O.QG_LAMP].l, o: O.QG_LAMP }); },
  sanshen() { const k = K(41, 52); GR[k] = G.SS3_STONE; ROAD[k] = 1; OB[k] = 0; }
};
function hdsClear(s) {   // 宅地外框與木牌那一格：拿掉原本的草木、採集點、燈
  const T = homeTier(s), ks = [K(s.sign[0], s.sign[1])];
  for (let y = s.y; y < s.y + T.h; y++) for (let x = s.x; x < s.x + T.w; x++) ks.push(K(x, y));
  for (const k of ks) { OB[k] = 0; delete NODE_AT[k]; ROAD[k] = 0; }
  for (let i = LIGHTS.length - 1; i >= 0; i--) if (!LIGHTS[i].hm && ks.includes(K(LIGHTS[i].x, LIGHTS[i].y))) LIGHTS.splice(i, 1);
}
for (const m in HDS_PREP) { const B0 = MAPS[m].build; MAPS[m].build = function () { const r = B0.apply(this, arguments); for (const s of homeOnMap(m)) hdsClear(s); HDS_PREP[m](); return r; }; }

/* ---------- 宅地 ---------- */
homeAdd({ id: 'zd', map: 'zhendong', town: 'zhendong', fac: 'qinglong', place: '鎮東城', tier: 'big', x: 83, y: 48, style: 'zd', local: ['zd_shrine', 'zd_lamp'], fields: [[11, 9], [12, 9], [11, 10], [12, 10]] });
homeAdd({ id: 'hs', map: 'heishui', place: '黑水渡', tier: 'mid', x: 46, y: 50, style: 'hs', local: ['hs_fish', 'hs_lamp'] });
homeAdd({ id: 'zy', map: 'zhaoyao', fac: 'zhuque', place: '招搖鎮', tier: 'mid', x: 30, y: 31, style: 'zy', local: ['zy_tree', 'zy_chart'] });
homeAdd({ id: 'qg', map: 'qigong', fac: 'tiangong', place: '奇肱國', tier: 'mid', x: 69, y: 52, style: 'qg', local: ['qg_clock', 'qg_lamp'], sign: [75, 60] });
homeAdd({ id: 'ss', map: 'sanshen', fac: 'huangu', place: '三身國', tier: 'mid', x: 34, y: 44, style: 'ss', local: ['ss_mirror', 'ss_tub'] });
