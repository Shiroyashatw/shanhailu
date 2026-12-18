'use strict';
/* V2-0J 東山與海外的大賽的畫：兩座獎（家具，也是背包裡的物品圖）。規則在 cup_dongshan.js。
 * 物件 7840–7879：7840 描金投壺（曬經雅集冠軍）、7841 飛車會模型（押中飛車會大賽冠軍另送；四格，翼上的小螺旋一直轉）；其餘留著。 */
Object.assign(O, { CD_T_POT: 7840, CD_T_FCM: 7841 });

function buildCdSprites() {
  const shadow = (g, x, y, w) => { R(g, 'rgba(20,16,30,.22)', x + 1, y, w - 2, 1); R(g, 'rgba(20,16,30,.28)', x, y + 1, w, 1); };
  // 描金投壺：細頸的黑漆壺，頸兩邊各一隻耳，肚上一圈金紋，插著兩支箭，立在紅木座上
  defObj(O.CD_T_POT, 16, 24, 1, 1, (g) => {
    shadow(g, 2, 22, 12); R(g, OUT, 2, 19, 12, 4); R(g, '#7a2a20', 3, 20, 10, 2); R(g, '#a83a2a', 3, 20, 10, 1);
    R(g, OUT, 3, 11, 10, 9); R(g, '#2a2224', 4, 12, 8, 7); R(g, '#4a3e40', 4, 12, 2, 6); R(g, '#e8c040', 4, 15, 8, 1); R(g, '#f8e080', 5, 15, 2, 1);
    R(g, OUT, 6, 4, 4, 8); R(g, '#2a2224', 7, 5, 2, 7); R(g, '#e8c040', 6, 4, 4, 1);
    for (const x of [3, 10]) { R(g, OUT, x, 6, 3, 4); R(g, '#e8c040', x + 1, 7, 1, 2); }
    for (const [x, c] of [[7, '#8a6a3a'], [8, '#7a5a30']]) { R(g, c, x, 0, 1, 5); R(g, '#efe6cf', x, 0, 1, 1); }
  });
  // 飛車會模型：木座上一根銅柱撐著一架小飛車，尾上的小螺旋四格轉一圈
  defObj(O.CD_T_FCM, 16, 22, 1, 4, (g, v, f) => {
    shadow(g, 2, 20, 12); R(g, OUT, 2, 17, 12, 4); R(g, '#5a3c26', 3, 18, 10, 2); R(g, '#9a7048', 3, 18, 10, 1);
    R(g, OUT, 7, 10, 2, 8); R(g, '#d8984c', 7, 10, 1, 7);
    R(g, OUT, 2, 7, 12, 4); R(g, '#b0722e', 3, 8, 10, 2); R(g, '#e8b868', 3, 8, 10, 1); R(g, OUT, 13, 8, 3, 2); R(g, '#e8c040', 13, 8, 2, 1);
    R(g, OUT, 4, 3, 8, 4); R(g, '#efe6cf', 5, 4, 6, 2); R(g, '#c8302a', 5, 4, 6, 1);   // 布翅
    const P4 = [[0, 5, 1, 5], [0, 7, 3, 1], [1, 6, 1, 3], [0, 6, 3, 2]][f];   // 尾上的螺旋：直、橫、斜，轉起來
    R(g, OUT, P4[0], P4[1], P4[2] + 1, P4[3] + 1); R(g, '#d8dde2', P4[0], P4[1], P4[2], P4[3]);
  });
}
{ const br0 = buildRoadSprites; buildRoadSprites = function () { br0(); buildCdSprites(); }; }
(function () {
  const d = (id, n, mini) => { ODEF[id] = { n, b: true, s: false, l: 0, t: '', mini }; };
  d(O.CD_T_POT, '描金投壺', '#e8c040');
  d(O.CD_T_FCM, '飛車會模型', '#b0722e');
})();
Object.assign(ICON_FIX, { cup_t_cdsj: cupIcon(O.CD_T_POT), cup_t_cdfc: cupIcon(O.CD_T_FCM) });
