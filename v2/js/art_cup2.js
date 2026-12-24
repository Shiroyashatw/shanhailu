'use strict';
/* V2-8Y 年度積分榜的獎盃「年度金杯」（家具，也是背包裡的物品圖）。規則在 cup2.js。物件 7605（art_cup.js 留的那一段）。 */
O.XY_T_YEAR = 7605;
// 金杯：兩耳高腳杯，杯身一顆紅寶，頂上一顆星
function buildXySprites() {
  defObj(O.XY_T_YEAR, 16, 24, 1, 1, (g) => {
    xgPlinth(g, 22); const G = CCT.gd;
    for (const x of [0, 12]) { ccL(g, (q) => ddBox(q, x, 6, 4, 6, G, 1)); R(g, OUT, x + 1, 8, 2, 2); }
    ccL(g, (q) => { ddPot(q, 8, 5, [12, 12, 11, 11, 10, 8, 6, 3, 3, 3, 5, 7], G); });
    ccL(g, (q) => { ddBall(q, 8, 2.4, 2.2, 2, DDT.yl); });
    R(g, G[4], 4, 6, 1, 5); ccL(g, (q) => ddBall(q, 8, 9, 1.7, 1.7, CCT.rd), G[1]);
  });
}
{ const B0 = buildRoadSprites; buildRoadSprites = function () { B0(); buildXySprites(); }; }
ODEF[O.XY_T_YEAR] = { n: '年度金杯', b: true, s: false, l: 0, t: '', mini: '#e8c040' };
ICON_FIX.xy_t_year = cupIcon(O.XY_T_YEAR);
