'use strict';
/* V2-0G 南山三場大賽的獎盃（家具，也是背包裡的物品圖）。規則在 cup_nanshan.js。
 * 物件 7760–7799：7760 番攤銅碗、7761 小金弓、7762 描金蟋蟀罐；其餘留著。 */
Object.assign(O, { CN_T_BOWL: 7760, CN_T_BOW: 7761, CN_T_JAR: 7762 });

function buildCnSprites() {
  const shadow = (g, x, y, w) => { R(g, 'rgba(20,16,30,.22)', x + 1, y, w - 2, 1); R(g, 'rgba(20,16,30,.28)', x, y + 1, w, 1); };
  // 番攤銅碗：紅墊四門上倒扣一只銅碗，碗邊露兩枚銅錢
  defObj(O.CN_T_BOWL, 16, 16, 1, 1, (g) => {
    shadow(g, 1, 14, 14);
    R(g, OUT, 0, 9, 16, 6); R(g, '#8a2a20', 1, 10, 14, 4); R(g, '#c8402e', 1, 10, 7, 2); R(g, '#c8402e', 8, 12, 7, 2);
    R(g, OUT, 3, 3, 10, 9); R(g, OUT, 2, 6, 12, 5); R(g, '#b8862a', 3, 6, 10, 5); R(g, '#d8a838', 4, 4, 8, 6); R(g, '#f2d27a', 5, 4, 3, 2); R(g, '#8a6420', 4, 10, 8, 1);
    R(g, OUT, 6, 1, 4, 3); R(g, '#e8c040', 7, 2, 2, 1);
    R(g, OUT, 0, 11, 3, 3); R(g, '#e8c040', 1, 12, 1, 1); R(g, OUT, 13, 11, 3, 3); R(g, '#e8c040', 14, 12, 1, 1);
  });
  // 小金弓：一張金漆小弓架在木座上，弦是白的
  defObj(O.CN_T_BOW, 16, 20, 1, 1, (g) => {
    shadow(g, 1, 18, 14); R(g, OUT, 1, 15, 14, 4); R(g, '#5a3c26', 2, 16, 12, 2); R(g, '#9a7048', 2, 16, 12, 1);
    R(g, OUT, 7, 9, 3, 7); R(g, '#7a5434', 8, 10, 1, 5);
    for (const [x, y] of [[3, 2], [4, 1], [5, 1], [6, 2], [9, 2], [10, 1], [11, 1], [12, 2], [2, 3], [13, 3], [2, 4], [13, 4]]) R(g, OUT, x, y - 1, 1, 3);
    R(g, '#e8c040', 3, 2, 3, 1); R(g, '#e8c040', 10, 2, 3, 1); R(g, '#f8e080', 4, 1, 2, 1); R(g, '#f8e080', 10, 1, 2, 1); R(g, '#c89a30', 2, 3, 1, 2); R(g, '#c89a30', 13, 3, 1, 2);
    R(g, OUT, 6, 2, 4, 2); R(g, '#b8302a', 7, 2, 2, 1);   // 握把纏紅
    R(g, '#efe6cf', 3, 5, 10, 1); R(g, OUT, 2, 5, 1, 1); R(g, OUT, 13, 5, 1, 1);
    R(g, '#efe6cf', 8, 5, 1, 4);
  });
  // 描金蟋蟀罐：青黑瓦罐，罐身描一隻金蟋蟀、蓋上一顆金鈕
  defObj(O.CN_T_JAR, 16, 18, 1, 1, (g) => {
    shadow(g, 2, 16, 12);
    R(g, OUT, 3, 4, 10, 13); R(g, OUT, 2, 6, 12, 9); R(g, '#2a3434', 3, 6, 10, 9); R(g, '#3a4a4a', 4, 5, 8, 11); R(g, '#5a6a6a', 4, 6, 1, 8);
    R(g, OUT, 3, 2, 10, 3); R(g, '#4a3a2a', 4, 3, 8, 1); R(g, OUT, 7, 0, 2, 2); R(g, '#e8c040', 7, 1, 2, 1);
    R(g, '#e8c040', 6, 9, 4, 2); R(g, '#e8c040', 10, 9, 1, 1); R(g, '#e8c040', 5, 8, 1, 1); R(g, '#e8c040', 5, 11, 1, 1); R(g, '#f8e080', 7, 9, 1, 1);
    R(g, '#c89a30', 4, 14, 8, 1);
  });
}
{ const br0 = buildRoadSprites; buildRoadSprites = function () { br0(); buildCnSprites(); }; }
(function () {
  const d = (id, n, mini) => { ODEF[id] = { n, b: true, s: false, l: 0, t: '', mini }; };
  d(O.CN_T_BOWL, '番攤銅碗', '#d8a838'); d(O.CN_T_BOW, '小金弓', '#e8c040'); d(O.CN_T_JAR, '描金蟋蟀罐', '#3a4a4a');
})();
Object.assign(ICON_FIX, { cup_t_cnft: cupIcon(O.CN_T_BOWL), cup_t_cnsr: cupIcon(O.CN_T_BOW), cup_t_cnqx: cupIcon(O.CN_T_JAR) });
