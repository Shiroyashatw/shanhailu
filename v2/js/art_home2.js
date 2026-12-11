'use strict';
/* 第 38 批 8B 通用家具的畫（規則在 home_furn2.js）。物件編號 6820–6879（api_8A.md）。
 * 寬的家具照 art_home.js 的規矩：本體在左下格，圖從那格往右、往上畫（ox 0）；變體 0 是家具表的方向，1 是轉過的。
 * 能借的借現成物件（hmAlias）：藥爐＝藥鋪的小藥爐、鞣皮架＝皮架、曬架＝曬架、工作桌＝擺著紙筆的桌、燭台＝燭台。
 * 架子上擺的東西（show）不畫在這裡的圖上：drawObj 畫完架子再疊上去（兵器、甲畫物品圖示，書畫書脊）。 */
Object.assign(O, { HM_BED_CARVE: 6820, HM_CABINET: 6821, HM_MEDCAB: 6822, HM_YAOLU: 6823, HM_TANRACK: 6824, HM_DRY: 6825, HM_WORKBENCH: 6826, HM_FORGE: 6827,
  HM_BENCH: 6828, HM_COUCH: 6829, HM_WRACK: 6830, HM_ARACK: 6831, HM_SHELF: 6832, HM_POT: 6833, HM_CANDLE: 6834, HM_LANTERN: 6835,
  HM_SCREEN: 6836, HM_PAINT: 6837, HM_VASE: 6838, HM_TR_ZHUHUAI: 6839, HM_TR_FEI: 6840, HM_TR_TURTLE: 6841, HM_TR_HUODOU: 6842 });
hmAlias(O.HM_YAOLU, O.FURNACE, 2); hmAlias(O.HM_TANRACK, O.HIDERACK, 0); hmAlias(O.HM_DRY, O.DRY_RACK, 0); hmAlias(O.HM_WORKBENCH, O.TABLE, 2); hmAlias(O.HM_CANDLE, O.CANDLE, 0);

function hmSprites2() {
  const sh = (g, x, y, w) => { R(g, 'rgba(20,16,30,.2)', x + 1, y - 1, w - 2, 1); R(g, 'rgba(20,16,30,.26)', x, y, w, 2); };
  const WD = ['#3d2a3a', '#6e4a33', '#8a6145', '#a87a52', '#c99a68'], LQ = ['#4a1a18', '#7a2a22', '#9a3a2c', '#c8a050', '#e8c45a'];
  const box = (g, c, x, y, w, h) => { R(g, OUT, x, y, w, h); R(g, c, x + 1, y + 1, w - 2, h - 2); };
  // 雕花大床：朱漆床架、四角立柱、金線，紅底金團花的被。直放（佔上下兩格）、橫放（佔左右兩格）
  defObj(O.HM_BED_CARVE, 32, 38, 2, 1, (g, v) => {
    if (!v) {
      sh(g, 1, 37, 14); box(g, LQ[1], 0, 4, 16, 33); R(g, LQ[2], 1, 5, 14, 3); for (const x of [0, 14]) { R(g, OUT, x, 0, 2, 37); R(g, LQ[0], x, 1, 2, 35); R(g, LQ[4], x, 1, 2, 1); }
      R(g, LQ[3], 3, 6, 10, 1); for (const x of [4, 7, 10]) R(g, LQ[4], x, 5, 1, 1);
      R(g, '#c9bfa8', 3, 9, 10, 5); R(g, '#f1ead8', 3, 9, 9, 4);
      R(g, '#a8302a', 2, 14, 12, 21); R(g, '#c8483a', 2, 14, 12, 1); R(g, '#801e1c', 11, 15, 3, 20);
      for (const [x, y] of [[5, 18], [8, 24], [5, 30]]) { R(g, LQ[4], x, y, 3, 1); R(g, LQ[4], x + 1, y - 1, 1, 3); }
      return;
    }
    sh(g, 1, 37, 30); box(g, LQ[1], 0, 17, 32, 20); for (const y of [15, 35]) { R(g, OUT, 0, y - 1, 32, 3); R(g, LQ[0], 1, y, 30, 1); }
    R(g, LQ[2], 1, 18, 4, 18); R(g, LQ[3], 5, 18, 1, 18);
    R(g, '#c9bfa8', 6, 20, 6, 12); R(g, '#f1ead8', 6, 20, 5, 11);
    R(g, '#a8302a', 12, 19, 18, 16); R(g, '#c8483a', 12, 19, 1, 16); R(g, '#801e1c', 13, 32, 17, 3);
    for (const [x, y] of [[16, 24], [23, 28]]) { R(g, LQ[4], x, y, 3, 1); R(g, LQ[4], x + 1, y - 1, 1, 3); }
  });
  OBJSPR[O.HM_BED_CARVE].ox = 0;
  // 大櫃：兩扇門的衣櫃，銅合頁、銅鎖。橫放（佔左右兩格）、轉過來是側立（佔上下兩格）
  defObj(O.HM_CABINET, 32, 42, 2, 1, (g, v) => {
    const w = v ? 16 : 32, y0 = v ? 6 : 16, h = 42 - y0 - 1;
    sh(g, 1, 41, w - 2); box(g, WD[1], 0, y0, w, h); R(g, WD[3], 1, y0 + 1, w - 2, 2); R(g, WD[0], 1, y0 + 3, w - 2, 1);
    if (!v) { R(g, WD[2], 2, y0 + 4, 13, h - 7); R(g, WD[2], 17, y0 + 4, 13, h - 7); R(g, OUT, 15, y0 + 4, 2, h - 7); R(g, '#d9b45a', 13, y0 + 12, 2, 3); R(g, '#d9b45a', 17, y0 + 12, 2, 3); }
    else { R(g, WD[2], 2, y0 + 4, 12, h - 7); R(g, '#d9b45a', 11, y0 + 14, 2, 3); }
    R(g, WD[0], 1, 41 - 3, w - 2, 1);
  });
  OBJSPR[O.HM_CABINET].ox = 0;
  // 藥櫃：一格一格的小抽屜（藥斗），每格一點銅環
  defObj(O.HM_MEDCAB, 16, 24, 1, 1, (g) => {
    sh(g, 1, 23, 14); box(g, '#6a4a2e', 0, 1, 16, 22); R(g, '#8a6445', 1, 2, 14, 1);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) { const x = 2 + i * 4, y = 4 + j * 4; R(g, '#a87a52', x, y, 3, 3); R(g, '#d9b45a', x + 1, y + 1, 1, 1); }
    R(g, '#f4e6c8', 6, 20, 4, 1);
  });
  // 鍛爐與鐵砧：左邊磚砌的鍛爐，右邊鐵砧（佔左右兩格）
  defObj(O.HM_FORGE, 32, 36, 1, 2, (g, v, f) => {
    const F = OBJSPR[O.FURNACE] && OBJSPR[O.FURNACE].v[0][f], A = OBJSPR[O.ANVIL] && OBJSPR[O.ANVIL].v[0][0];
    if (F) g.drawImage(F, -3, 0); if (A) g.drawImage(A, 16, 20);
  });
  OBJSPR[O.HM_FORGE].ox = 0;
  // 長凳、矮榻：佔兩格；轉過來是直放
  const seat = (o, top, hi, cushion) => {
    defObj(o, 32, 32, 2, 1, (g, v) => {
      const w = v ? 16 : 32, h = v ? 28 : 12, y0 = 31 - h;
      sh(g, 1, 31, w - 2); for (const [x, y] of v ? [[2, y0 + 2], [11, y0 + 2], [2, 28], [11, 28]] : [[1, 25], [w - 4, 25]]) R(g, WD[0], x, y, 3, 4);
      box(g, top, 0, y0, w, h - 3); R(g, hi, 1, y0 + 1, w - 2, 1);
      if (cushion) { R(g, OUT, 2, y0 + 2, w - 4, h - 7); R(g, cushion[0], 3, y0 + 3, w - 6, h - 9); R(g, cushion[1], 3, y0 + 3, w - 6, 1); if (!v) R(g, cushion[2], 4, y0 + 3, 3, h - 9); }
    });
    OBJSPR[o].ox = 0;
  };
  seat(O.HM_BENCH, WD[3], WD[4], null);
  seat(O.HM_COUCH, LQ[1], LQ[2], ['#3a6a5a', '#5a9a80', '#2a4a40']);
  // 兵器架：兩根立柱、兩道橫木（擺上去的兵器另外畫）
  defObj(O.HM_WRACK, 16, 26, 1, 1, (g) => {
    sh(g, 1, 25, 14); for (const x of [1, 12]) { R(g, OUT, x, 3, 3, 22); R(g, WD[2], x + 1, 4, 1, 20); }
    for (const y of [8, 18]) { R(g, OUT, 1, y, 14, 3); R(g, WD[3], 2, y + 1, 12, 1); }
    R(g, OUT, 0, 23, 16, 2); R(g, WD[1], 1, 23, 14, 1);
  });
  // 甲架：一根立柱、一道肩木（擺上去的甲另外畫）
  defObj(O.HM_ARACK, 16, 26, 1, 1, (g) => {
    sh(g, 2, 25, 12); R(g, OUT, 6, 2, 4, 22); R(g, WD[2], 7, 3, 2, 20); R(g, OUT, 1, 6, 14, 3); R(g, WD[3], 2, 7, 12, 1);
    R(g, OUT, 3, 22, 10, 3); R(g, WD[1], 4, 23, 8, 1); R(g, OUT, 6, 0, 4, 3); R(g, WD[3], 7, 1, 2, 1);
  });
  // 書架：兩層空架（擺上去的書另外畫書脊），佔左右兩格
  defObj(O.HM_SHELF, 32, 30, 1, 1, (g) => {
    sh(g, 1, 29, 30); box(g, WD[1], 0, 1, 32, 28); R(g, WD[3], 1, 2, 30, 1);
    for (const y of [3, 15]) { R(g, '#2e2028', 2, y, 28, 10); R(g, WD[3], 2, y + 10, 28, 2); }
    R(g, WD[0], 15, 3, 2, 24);
  });
  OBJSPR[O.HM_SHELF].ox = 0;
  // 燈籠：木樁上掛一盞紅紙燈籠，燈芯兩格閃
  defObj(O.HM_LANTERN, 16, 28, 1, 2, (g, v, f) => {
    sh(g, 4, 27, 8); R(g, OUT, 7, 2, 3, 25); R(g, WD[2], 8, 2, 1, 24); R(g, OUT, 8, 3, 6, 2); R(g, WD[2], 9, 3, 4, 1);
    R(g, OUT, 8, 6, 7, 10); R(g, f ? '#e84a32' : '#d03a2a', 9, 7, 5, 8); R(g, f ? '#ffb070' : '#f08a50', 10, 8, 3, 6); R(g, '#e8c45a', 9, 6, 5, 1); R(g, '#e8c45a', 9, 15, 5, 1);
    R(g, OUT, 4, 25, 9, 2); R(g, WD[1], 5, 25, 7, 1);
  });
  // 屏風：四扇，絹面上淡墨山水。橫放（佔左右兩格），轉過來直放
  defObj(O.HM_SCREEN, 32, 40, 2, 1, (g, v) => {
    if (!v) { sh(g, 1, 39, 30); for (let i = 0; i < 4; i++) { const x = i * 8; box(g, LQ[1], x, 14, 8, 25); R(g, '#e8dcc0', x + 1, 16, 6, 20); }
      R(g, '#7a8a8a', 3, 27, 9, 2); R(g, '#7a8a8a', 6, 24, 4, 3); R(g, '#5a6a6a', 18, 25, 8, 4); R(g, '#5a6a6a', 20, 22, 4, 3); R(g, '#9aaa9a', 12, 31, 14, 1); R(g, '#c8402a', 26, 19, 2, 2); return; }
    sh(g, 1, 39, 14); for (let i = 0; i < 4; i++) { const y = 6 + i * 8; box(g, LQ[1], 5, y, 6, 9); R(g, '#e8dcc0', 6, y + 1, 4, 7); }
    R(g, LQ[4], 5, 6, 6, 1);
  });
  OBJSPR[O.HM_SCREEN].ox = 0;
  // 掛畫：小木架上掛一幅立軸，畫的是遠山與月
  defObj(O.HM_PAINT, 16, 28, 1, 1, (g) => {
    sh(g, 2, 27, 12); R(g, OUT, 1, 1, 14, 2); R(g, WD[2], 2, 1, 12, 1); for (const x of [1, 13]) R(g, WD[1], x, 3, 2, 23);
    R(g, OUT, 3, 3, 10, 20); R(g, '#c8b890', 4, 4, 8, 18); R(g, '#ece2c8', 5, 5, 6, 15);
    R(g, '#7a8a8a', 5, 14, 6, 3); R(g, '#5a6a6a', 6, 12, 3, 2); R(g, '#f6dc6a', 9, 7, 2, 2); R(g, '#c8402a', 9, 18, 1, 1);
    R(g, OUT, 4, 22, 8, 2); R(g, WD[0], 5, 22, 6, 1); R(g, OUT, 0, 25, 16, 2);
  });
  // 花瓶：青花瓶插兩枝花
  defObj(O.HM_VASE, 16, 22, 1, 1, (g) => {
    sh(g, 4, 21, 8); R(g, '#3a7a3a', 6, 2, 1, 8); R(g, '#3a7a3a', 9, 4, 1, 6); R(g, '#e86a8a', 5, 1, 3, 3); R(g, '#f6dc6a', 8, 3, 3, 2);
    R(g, OUT, 6, 9, 4, 3); R(g, OUT, 4, 11, 8, 10); R(g, '#e8eef4', 5, 12, 6, 8); R(g, '#e8eef4', 7, 10, 2, 2);
    R(g, '#3a5aa8', 5, 14, 6, 1); R(g, '#3a5aa8', 6, 16, 1, 2); R(g, '#3a5aa8', 9, 16, 1, 2); R(g, '#3a5aa8', 5, 19, 6, 1);
  });
  // 獸首：木牌上掛一顆打過的頭目的頭（諸懷四角、蜚獨眼白頭、旋龜的殼、禍斗吐火的黑犬）
  const trophy = (o, draw) => defObj(o, 16, 24, 1, 1, (g) => { sh(g, 2, 23, 12); R(g, OUT, 7, 12, 2, 11); R(g, OUT, 1, 1, 14, 14); R(g, WD[1], 2, 2, 12, 12); R(g, WD[2], 2, 2, 12, 1); draw(g); });
  trophy(O.HM_TR_ZHUHUAI, (g) => { R(g, OUT, 4, 5, 8, 9); R(g, '#8a6a4a', 5, 6, 6, 7); R(g, '#e8dcc0', 2, 2, 2, 4); R(g, '#e8dcc0', 12, 2, 2, 4); R(g, '#e8dcc0', 4, 1, 1, 4); R(g, '#e8dcc0', 11, 1, 1, 4); R(g, '#c8402a', 6, 8, 1, 1); R(g, '#c8402a', 9, 8, 1, 1); R(g, '#5a3a2a', 6, 11, 4, 2); });
  trophy(O.HM_TR_FEI, (g) => { R(g, OUT, 4, 4, 8, 10); R(g, '#e8e4dc', 5, 5, 6, 8); R(g, '#c8c0b0', 3, 3, 2, 3); R(g, '#c8c0b0', 11, 3, 2, 3); R(g, OUT, 7, 7, 2, 2); R(g, '#8ac83a', 7, 7, 1, 1); R(g, '#a8a090', 6, 11, 4, 2); });
  trophy(O.HM_TR_TURTLE, (g) => { R(g, OUT, 3, 4, 10, 9); R(g, '#3a6a5a', 4, 5, 8, 7); for (const [x, y] of [[5, 6], [8, 6], [6, 9], [9, 9]]) R(g, '#7ab0a0', x, y, 2, 2); R(g, '#e8c45a', 7, 7, 2, 2); });
  trophy(O.HM_TR_HUODOU, (g) => { R(g, OUT, 4, 5, 8, 8); R(g, '#2a2228', 5, 6, 6, 6); R(g, '#2a2228', 4, 3, 2, 3); R(g, '#2a2228', 10, 3, 2, 3); R(g, '#f6b23c', 6, 8, 1, 1); R(g, '#f6b23c', 9, 8, 1, 1); R(g, '#e8672e', 6, 12, 4, 2); R(g, '#f6dc6a', 7, 12, 2, 1); });
}
{ const b0 = buildObjSprites; buildObjSprites = function () { b0(); hmSprites2(); }; }

// 盆栽：照田的那幾個階段畫（田的圖縮小放進陶盆），變體跟田一樣（farm.js fmVar）
let HM_POTV = null, HM_POTF = null;
Object.defineProperty(OBJSPR, O.HM_POT, { configurable: true, get: () => {
  const F = OBJSPR[O.FARM]; if (!F) return null;
  if (HM_POTF !== F) { HM_POTF = F; HM_POTV = F.v.map(fr => fr.map(im => { const [c, g] = mkc(16, 22); g.imageSmoothingEnabled = false;
    R(g, 'rgba(20,16,30,.24)', 3, 20, 10, 2); g.drawImage(im, 0, 4, 16, 20, 3, 0, 10, 13);
    R(g, OUT, 2, 11, 12, 3); R(g, '#c0603a', 3, 12, 10, 1); R(g, OUT, 3, 14, 10, 7); R(g, '#a8502e', 4, 14, 8, 6); R(g, '#c8704a', 4, 14, 2, 6); return c; })); }
  return { ox: 0, oy: -6, v: HM_POTV };
} });

// 架子上擺的東西：架子畫完再疊（home_furn2.js hmShowItems 給這一格擺了什麼）
{ const d0 = drawObj; drawObj = function (o, x, y, k, fr) {
  d0(o, x, y, k, fr);
  const L = typeof hmShowItems === 'function' && hmShowItems(o, k); if (!L) return;
  const [D, items, r] = L, sx = x * 16 - camx, sy = y * 16 - camy, [w] = r ? [D.size[1], D.size[0]] : D.size, W = w * 16;
  if (D.showKind === 'book') {   // 書脊：兩層，一層排一半
    const per = Math.ceil(D.show / 2), col = ['#8a2f2a', '#2f4f8f', '#3a6a3a', '#b0903e', '#5a3a6a', '#7a5a3a'];
    items.forEach((it, i) => { const row = i < per ? 0 : 1, j = row ? i - per : i, bx = sx + 3 + j * Math.floor((W - 6) / per), by = sy - 10 + row * 12;
      R(vg, OUT, bx, by, 4, 9); R(vg, col[strH(it.id) % col.length], bx + 1, by + 1, 2, 8); R(vg, '#e8d8a8', bx + 1, by + 3, 2, 1); });
    return;
  }
  const n = D.show; items.forEach((it, i) => { const ic = itemIcon(it.id); if (!ic) return; vg.drawImage(ic, sx + Math.round(W / (n + 1) * (i + 1)) - 4, sy - (D.showKind === 'armor' ? 6 : 8) - (n > 1 ? 0 : 0)); });
}; }
