'use strict';
/* V2-0E 西山兩場大賽的獎盃（家具，也是背包裡的物品圖）。規則在 cup_xishan.js。
 * 物件 7720–7759：7720 白虎盃銅馬、7721 金雞籠；其餘留著。 */
Object.assign(O, { CX_T_HORSE: 7720, CX_T_CAGE: 7721 });

function buildCxSprites() {
  const shadow = (g, x, y, w) => { R(g, 'rgba(20,16,30,.22)', x + 1, y, w - 2, 1); R(g, 'rgba(20,16,30,.28)', x, y + 1, w, 1); };
  // 銅馬：一匹揚起前蹄的銅馬，立在木座上
  defObj(O.CX_T_HORSE, 16, 20, 1, 1, (g) => {
    shadow(g, 1, 18, 14); R(g, OUT, 1, 15, 14, 4); R(g, '#5a3c26', 2, 16, 12, 2); R(g, '#9a7048', 2, 16, 12, 1);
    const b = '#a8682c', hi = '#d8984c', lo = '#7a4a1e';
    R(g, OUT, 4, 6, 8, 6); R(g, b, 5, 7, 6, 4); R(g, hi, 5, 7, 6, 1);             // 身子
    R(g, OUT, 10, 2, 4, 6); R(g, b, 11, 3, 2, 4); R(g, hi, 11, 3, 1, 3);          // 脖子與頭（朝右上）
    R(g, OUT, 12, 1, 3, 3); R(g, b, 13, 2, 1, 1); R(g, lo, 10, 2, 1, 3);          // 嘴、鬃
    R(g, OUT, 4, 11, 3, 5); R(g, lo, 5, 12, 1, 3); R(g, OUT, 8, 11, 2, 5); R(g, lo, 8, 12, 1, 3);   // 後腿著地
    R(g, OUT, 11, 8, 4, 2); R(g, b, 12, 8, 2, 1); R(g, OUT, 13, 9, 2, 3); R(g, lo, 13, 10, 1, 1);    // 前腿揚起
    R(g, OUT, 2, 6, 3, 5); R(g, lo, 3, 7, 1, 3);                                   // 尾巴
  });
  // 金雞籠：金漆竹籠，籠頂立一隻銅雞
  defObj(O.CX_T_CAGE, 16, 20, 1, 1, (g) => {
    shadow(g, 1, 18, 14);
    R(g, OUT, 1, 7, 14, 12); R(g, '#7a5a18', 2, 8, 12, 10); R(g, '#3a2a14', 3, 9, 10, 8);
    for (let x = 2; x < 14; x += 2) R(g, '#e8c040', x, 8, 1, 10);
    R(g, '#f8e080', 2, 8, 12, 1); R(g, '#c89a30', 2, 17, 12, 1);
    R(g, '#c8302a', 6, 12, 3, 3); R(g, '#efe6cf', 7, 13, 1, 1);                    // 籠裡的雞
    R(g, OUT, 5, 1, 6, 7); R(g, '#d8984c', 6, 3, 4, 4); R(g, '#c8302a', 7, 1, 2, 2); R(g, '#a8682c', 6, 6, 4, 1); R(g, '#e8c040', 10, 4, 1, 1);
  });
}
{ const br0 = buildRoadSprites; buildRoadSprites = function () { br0(); buildCxSprites(); }; }
ODEF[O.CX_T_HORSE] = { n: '白虎盃銅馬', b: true, s: false, l: 0, t: '', mini: '#a8682c' };
ODEF[O.CX_T_CAGE] = { n: '金雞籠', b: true, s: false, l: 0, t: '', mini: '#e8c040' };
Object.assign(ICON_FIX, { cup_t_cxbh: cupIcon(O.CX_T_HORSE), cup_t_cxck: cupIcon(O.CX_T_CAGE) });
