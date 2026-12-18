'use strict';
/* V2-0H 北山與崑崙的大賽的畫：三座獎盃（家具，也是背包裡的物品圖）。規則在 cup_beishan.js。
 * 物件 7800–7839：7800 金腰帶（掛在木架上）、7801 浪紋冰石、7802 烏木鴉架（插一根冠軍鴉的尾羽）；其餘留著。 */
Object.assign(O, { CB_T_BELT: 7800, CB_T_STONE: 7801, CB_T_PERCH: 7802 });

function buildCbSprites() {
  const shadow = (g, x, y, w) => { R(g, 'rgba(20,16,30,.22)', x + 1, y, w - 2, 1); R(g, 'rgba(20,16,30,.28)', x, y + 1, w, 1); };
  const wood = ['#3a2618', '#5a3c26', '#7a5434', '#9a7048'];
  // 金腰帶：兩根柱一根橫木，掛一條寬腰帶，正中一塊金扣（刻龜蛇）
  defObj(O.CB_T_BELT, 16, 24, 1, 1, (g) => {
    shadow(g, 1, 22, 14);
    for (const x of [1, 13]) { R(g, OUT, x, 2, 3, 21); R(g, wood[2], x + 1, 3, 1, 19); }
    R(g, OUT, 0, 1, 16, 3); R(g, wood[1], 1, 2, 14, 1);
    R(g, OUT, 3, 4, 10, 12); R(g, '#7a2a24', 4, 5, 8, 10); R(g, '#9a3a2e', 4, 5, 8, 1);
    for (const y of [7, 12]) R(g, '#c89a30', 4, y, 8, 1);
    R(g, OUT, 5, 8, 6, 4); R(g, '#e8c040', 6, 9, 4, 2); R(g, '#f8e080', 6, 9, 1, 1); R(g, '#1e1e26', 8, 10, 1, 1);
  });
  // 浪紋冰石：一顆擲石（石頭做的，不會化），面上刻三道浪，放在毛氈墊上
  defObj(O.CB_T_STONE, 16, 16, 1, 1, (g) => {
    shadow(g, 1, 14, 14); R(g, OUT, 1, 11, 14, 4); R(g, '#5a4a3a', 2, 12, 12, 2); R(g, '#7a6a50', 2, 12, 12, 1);
    R(g, OUT, 3, 3, 10, 10); R(g, OUT, 2, 5, 12, 6); R(g, '#8a929a', 3, 5, 10, 6); R(g, '#8a929a', 4, 4, 8, 8); R(g, '#b8c0c8', 4, 4, 4, 3);
    for (const [x, y] of [[4, 7], [6, 9], [8, 7]]) { R(g, '#2a5a9a', x, y, 2, 1); R(g, '#2a5a9a', x + 2, y - 1, 1, 1); }
    R(g, OUT, 6, 1, 4, 3); R(g, '#c8302a', 7, 2, 2, 1);   // 把手
  });
  // 烏木鴉架：一根烏木架，橫木上插一根紫黑的長尾羽，底座一塊三危石
  defObj(O.CB_T_PERCH, 16, 24, 1, 1, (g) => {
    shadow(g, 2, 22, 12); R(g, OUT, 2, 19, 12, 4); R(g, '#8e8c96', 3, 20, 10, 2); R(g, '#aaa8b2', 3, 20, 10, 1);
    R(g, OUT, 7, 6, 3, 14); R(g, '#2a2228', 8, 7, 1, 12); R(g, OUT, 3, 8, 11, 3); R(g, '#2a2228', 4, 9, 9, 1);
    R(g, OUT, 10, 0, 4, 9); R(g, '#3a2a4a', 11, 1, 2, 7); R(g, '#6a4a8a', 11, 1, 1, 5);   // 尾羽
    R(g, '#c8a058', 4, 9, 1, 1); R(g, '#c8a058', 12, 9, 1, 1);
  });
}
{ const br0 = buildRoadSprites; buildRoadSprites = function () { br0(); buildCbSprites(); }; }
(function () {
  const d = (id, n, mini) => { ODEF[id] = { n, b: true, s: false, l: 0, t: '', mini }; };
  d(O.CB_T_BELT, '金腰帶', '#e8c040'); d(O.CB_T_STONE, '浪紋冰石', '#8a929a'); d(O.CB_T_PERCH, '烏木鴉架', '#3a2a4a');
})();
Object.assign(ICON_FIX, { cup_t_cbjd: cupIcon(O.CB_T_BELT), cup_t_cbcu: cupIcon(O.CB_T_STONE), cup_t_cbcy: cupIcon(O.CB_T_PERCH) });
