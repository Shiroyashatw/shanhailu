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
  defObj(O.HM_BED_CARVE, 32, 38, 2, 1, DDD.HM_BED_CARVE);
  OBJSPR[O.HM_BED_CARVE].ox = 0;
  // 大櫃：兩扇門的衣櫃，銅合頁、銅鎖。橫放（佔左右兩格）、轉過來是側立（佔上下兩格）
  defObj(O.HM_CABINET, 32, 42, 2, 1, DDD.HM_CABINET);
  OBJSPR[O.HM_CABINET].ox = 0;
  // 藥櫃：一格一格的小抽屜（藥斗），每格一點銅環
  defObj(O.HM_MEDCAB, 16, 24, 1, 1, DDD.HM_MEDCAB);
  // 鍛爐與鐵砧：左邊磚砌的鍛爐，右邊鐵砧（佔左右兩格）
  defObj(O.HM_FORGE, 32, 36, 1, 2, (g, v, f) => {
    const F = OBJSPR[O.FURNACE] && OBJSPR[O.FURNACE].v[0][f], A = OBJSPR[O.ANVIL] && OBJSPR[O.ANVIL].v[0][0];
    if (F) g.drawImage(F, -3, 0); if (A) g.drawImage(A, 16, 20);
  });
  OBJSPR[O.HM_FORGE].ox = 0;
  // 長凳、矮榻：佔兩格；轉過來是直放
  defObj(O.HM_BENCH, 32, 32, 2, 1, DDD.HM_BENCH);
  OBJSPR[O.HM_BENCH].ox = 0;
  defObj(O.HM_COUCH, 32, 32, 2, 1, DDD.HM_COUCH);
  OBJSPR[O.HM_COUCH].ox = 0;
  // 兵器架：兩根立柱、兩道橫木（擺上去的兵器另外畫）
  defObj(O.HM_WRACK, 16, 26, 1, 1, DDD.HM_WRACK);
  // 甲架：一根立柱、一道肩木（擺上去的甲另外畫）
  defObj(O.HM_ARACK, 16, 26, 1, 1, DDD.HM_ARACK);
  // 書架：兩層空架（擺上去的書另外畫書脊），佔左右兩格
  defObj(O.HM_SHELF, 32, 30, 1, 1, DDD.HM_SHELF);
  OBJSPR[O.HM_SHELF].ox = 0;
  // 燈籠：木樁上掛一盞紅紙燈籠，燈芯兩格閃
  defObj(O.HM_LANTERN, 16, 28, 1, 4, DDD.HM_LANTERN);
  // 屏風：四扇，絹面上淡墨山水。橫放（佔左右兩格），轉過來直放
  defObj(O.HM_SCREEN, 32, 40, 2, 1, DDD.HM_SCREEN);
  OBJSPR[O.HM_SCREEN].ox = 0;
  // 掛畫：小木架上掛一幅立軸，畫的是遠山與月
  defObj(O.HM_PAINT, 16, 28, 1, 1, DDD.HM_PAINT);
  // 花瓶：青花瓶插兩枝花
  defObj(O.HM_VASE, 16, 22, 1, 1, DDD.HM_VASE);
  // 獸首：木牌上掛一顆打過的頭目的頭（諸懷四角、蜚獨眼白頭、旋龜的殼、禍斗吐火的黑犬）
  defObj(O.HM_TR_ZHUHUAI, 16, 24, 1, 1, DDD.HM_TR_ZHUHUAI);
  defObj(O.HM_TR_FEI, 16, 24, 1, 1, DDD.HM_TR_FEI);
  defObj(O.HM_TR_TURTLE, 16, 24, 1, 1, DDD.HM_TR_TURTLE);
  defObj(O.HM_TR_HUODOU, 16, 24, 1, 1, DDD.HM_TR_HUODOU);
}
{ const b0 = buildObjSprites; buildObjSprites = function () { b0(); hmSprites2(); }; }

// 盆栽：照田的那幾個階段畫（田的圖縮小放進陶盆），變體跟田一樣（farm.js fmVar）
let HM_POTV = null, HM_POTF = null;
Object.defineProperty(OBJSPR, O.HM_POT, { configurable: true, get: () => {
  const F = OBJSPR[O.FARM]; if (!F) return null;
  if (HM_POTF !== F) { HM_POTF = F; HM_POTV = F.v.map((fr, v) => fr.map(im => ddPotted(im, v))); }
  return { ox: 0, oy: -6, v: HM_POTV };
} });

// 架子上擺的東西：架子畫完再疊（home_furn2.js hmShowItems 給這一格擺了什麼）
{ const d0 = drawObj; drawObj = function (o, x, y, k, fr) {
  d0(o, x, y, k, fr);
  const L = typeof hmShowItems === 'function' && hmShowItems(o, k); if (!L) return;
  const [D, items, r] = L, sx = x * 16 - camx, sy = y * 16 - camy, [w] = r ? [D.size[1], D.size[0]] : D.size, W = w * 16;
  if (D.showKind === 'book') {   // 書脊：兩層，一層排一半
    const per = Math.ceil(D.show / 2);
    items.forEach((it, i) => { const row = i < per ? 0 : 1, j = row ? i - per : i, c = strH(it.id), T = [YKT.red, YKT.blu, YKT.grn, YKT.yel, YKT.pur, YKT.teal][c % 6], h = 8 + c % 2, bx = sx + 4 + j * Math.floor((W - 6) / per), by = sy + 2 + row * 12 - h;
      R(vg, OUT, bx - 1, by - 1, 7, h + 1); R(vg, T[2], bx, by, 5, h); R(vg, T[4], bx, by, 1, h); R(vg, T[1], bx + 4, by, 1, h); R(vg, '#fff0b0', bx, by + 2, 5, 1); R(vg, '#fff8ec', bx + 1, by + 4, 3, 2); });
    return;
  }
  const n = D.show; items.forEach((it, i) => { const big = n === 1 && (D.showKind === 'armor' || D.showKind === 'weapon'), ic = big ? itemIcon16(it.id) : itemIcon(it.id); if (!ic) return;   // 一架一件的擺原大
    if (big) vg.drawImage(ic, sx, sy - 7, 16, 16); else vg.drawImage(ic, sx + Math.round(W / (n + 1) * (i + 1)) - 4, sy - (D.showKind === 'armor' ? 6 : 8)); });
}; }
