'use strict';
/* V2-0H 北山與崑崙的大賽的畫：三座獎盃（家具，也是背包裡的物品圖）。規則在 cup_beishan.js。
 * 物件 7800–7839：7800 金腰帶（掛在木架上）、7801 浪紋冰石、7802 烏木鴉架（插一根冠軍鴉的尾羽）；其餘留著。 */
Object.assign(O, { CB_T_BELT: 7800, CB_T_STONE: 7801, CB_T_PERCH: 7802 });

function buildCbSprites() {
  const shadow = (g, x, y, w) => { R(g, 'rgba(20,16,30,.22)', x + 1, y, w - 2, 1); R(g, 'rgba(20,16,30,.28)', x, y + 1, w, 1); };
  const wood = ['#3a2618', '#5a3c26', '#7a5434', '#9a7048'];
  // 金腰帶：兩根柱一根橫木，掛一條寬腰帶，正中一塊金扣（刻龜蛇）
  defObj(O.CB_T_BELT, 16, 24, 1, 1, XGD.CB_T_BELT);
  // 浪紋冰石：一顆擲石（石頭做的，不會化），面上刻三道浪，放在毛氈墊上
  defObj(O.CB_T_STONE, 16, 16, 1, 1, XGD.CB_T_STONE);
  // 烏木鴉架：一根烏木架，橫木上插一根紫黑的長尾羽，底座一塊三危石
  defObj(O.CB_T_PERCH, 16, 24, 1, 1, XGD.CB_T_PERCH);
}
{ const br0 = buildRoadSprites; buildRoadSprites = function () { br0(); buildCbSprites(); }; }
(function () {
  const d = (id, n, mini) => { ODEF[id] = { n, b: true, s: false, l: 0, t: '', mini }; };
  d(O.CB_T_BELT, '金腰帶', '#e8c040'); d(O.CB_T_STONE, '浪紋冰石', '#8a929a'); d(O.CB_T_PERCH, '烏木鴉架', '#3a2a4a');
})();
Object.assign(ICON_FIX, { cup_t_cbjd: cupIcon(O.CB_T_BELT), cup_t_cbcu: cupIcon(O.CB_T_STONE), cup_t_cbcy: cupIcon(O.CB_T_PERCH) });
