'use strict';
/* V2-0G 南山三場大賽的獎盃（家具，也是背包裡的物品圖）。規則在 cup_nanshan.js。
 * 物件 7760–7799：7760 番攤銅碗、7761 小金弓、7762 描金蟋蟀罐；其餘留著。 */
Object.assign(O, { CN_T_BOWL: 7760, CN_T_BOW: 7761, CN_T_JAR: 7762 });

function buildCnSprites() {
  const shadow = (g, x, y, w) => { R(g, 'rgba(20,16,30,.22)', x + 1, y, w - 2, 1); R(g, 'rgba(20,16,30,.28)', x, y + 1, w, 1); };
  // 番攤銅碗：紅墊四門上倒扣一只銅碗，碗邊露兩枚銅錢
  defObj(O.CN_T_BOWL, 16, 16, 1, 1, XGD.CN_T_BOWL);
  // 小金弓：一張金漆小弓架在木座上，弦是白的
  defObj(O.CN_T_BOW, 16, 20, 1, 1, XGD.CN_T_BOW);
  // 描金蟋蟀罐：青黑瓦罐，罐身描一隻金蟋蟀、蓋上一顆金鈕
  defObj(O.CN_T_JAR, 16, 18, 1, 1, XGD.CN_T_JAR);
}
{ const br0 = buildRoadSprites; buildRoadSprites = function () { br0(); buildCnSprites(); }; }
(function () {
  const d = (id, n, mini) => { ODEF[id] = { n, b: true, s: false, l: 0, t: '', mini }; };
  d(O.CN_T_BOWL, '番攤銅碗', '#d8a838'); d(O.CN_T_BOW, '小金弓', '#e8c040'); d(O.CN_T_JAR, '描金蟋蟀罐', '#3a4a4a');
})();
Object.assign(ICON_FIX, { cup_t_cnft: cupIcon(O.CN_T_BOWL), cup_t_cnsr: cupIcon(O.CN_T_BOW), cup_t_cnqx: cupIcon(O.CN_T_JAR) });
