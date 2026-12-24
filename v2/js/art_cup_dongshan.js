'use strict';
/* V2-0J 東山與海外的大賽的畫：兩座獎（家具，也是背包裡的物品圖）。規則在 cup_dongshan.js。
 * 物件 7840–7879：7840 描金投壺（曬經雅集冠軍）、7841 飛車會模型（押中飛車會大賽冠軍另送；四格，翼上的小螺旋一直轉）；其餘留著。 */
Object.assign(O, { CD_T_POT: 7840, CD_T_FCM: 7841 });

function buildCdSprites() {
  const shadow = (g, x, y, w) => { R(g, 'rgba(20,16,30,.22)', x + 1, y, w - 2, 1); R(g, 'rgba(20,16,30,.28)', x, y + 1, w, 1); };
  // 描金投壺：細頸的黑漆壺，頸兩邊各一隻耳，肚上一圈金紋，插著兩支箭，立在紅木座上
  defObj(O.CD_T_POT, 16, 24, 1, 1, XGD.CD_T_POT);
  // 飛車會模型：木座上一根銅柱撐著一架小飛車，尾上的小螺旋四格轉一圈
  defObj(O.CD_T_FCM, 16, 22, 1, 4, XGD.CD_T_FCM);
}
{ const br0 = buildRoadSprites; buildRoadSprites = function () { br0(); buildCdSprites(); }; }
(function () {
  const d = (id, n, mini) => { ODEF[id] = { n, b: true, s: false, l: 0, t: '', mini }; };
  d(O.CD_T_POT, '描金投壺', '#e8c040');
  d(O.CD_T_FCM, '飛車會模型', '#b0722e');
})();
Object.assign(ICON_FIX, { cup_t_cdsj: cupIcon(O.CD_T_POT), cup_t_cdfc: cupIcon(O.CD_T_FCM) });
