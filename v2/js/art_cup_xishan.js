'use strict';
/* V2-0E 西山兩場大賽的獎盃（家具，也是背包裡的物品圖）。規則在 cup_xishan.js。
 * 物件 7720–7759：7720 白虎盃銅馬、7721 金雞籠；其餘留著。 */
Object.assign(O, { CX_T_HORSE: 7720, CX_T_CAGE: 7721 });

function buildCxSprites() {
  const shadow = (g, x, y, w) => { R(g, 'rgba(20,16,30,.22)', x + 1, y, w - 2, 1); R(g, 'rgba(20,16,30,.28)', x, y + 1, w, 1); };
  // 銅馬：一匹揚起前蹄的銅馬，立在木座上
  defObj(O.CX_T_HORSE, 16, 20, 1, 1, XGD.CX_T_HORSE);
  // 金雞籠：金漆竹籠，籠頂立一隻銅雞
  defObj(O.CX_T_CAGE, 16, 20, 1, 1, XGD.CX_T_CAGE);
}
{ const br0 = buildRoadSprites; buildRoadSprites = function () { br0(); buildCxSprites(); }; }
ODEF[O.CX_T_HORSE] = { n: '白虎盃銅馬', b: true, s: false, l: 0, t: '', mini: '#a8682c' };
ODEF[O.CX_T_CAGE] = { n: '金雞籠', b: true, s: false, l: 0, t: '', mini: '#e8c040' };
Object.assign(ICON_FIX, { cup_t_cxbh: cupIcon(O.CX_T_HORSE), cup_t_cxck: cupIcon(O.CX_T_CAGE) });
