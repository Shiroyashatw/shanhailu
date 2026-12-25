'use strict';
/* V2-8Z 行會外區分會的牌子：一塊圓角的木牌立在門旁，屋簷似的一條色邊；樣子 0 懸壺社（青牌、葫蘆）、1 山獵盟（赭牌、掌印）。擺在哪、撞了說什麼在 guild2.js。 */
Object.assign(O, { XZ_SIGN: 8990 });
ODEF[O.XZ_SIGN] = { n: '行會分會', b: true, s: false, l: 0, t: '' };
// 牌身：兩腳、木框、上緣色邊、中間一塊牌面（b 牌面色、c 色邊）；art_guild3.js 也用
function xzBoard(g, b, c) {
  const B = ramp(b), C = ramp(c), W = DDT.wh;
  ccSh(g, 3, 22, 14);
  ccL(g, (q) => { ddLeg(q, 5, 15, 8, W); ddLeg(q, 13, 15, 8, W); });
  ccL(g, (q) => { ddBox(q, 2, 4, 16, 13, W, 2); });
  ccL(g, (q) => { ddBox(q, 1, 2, 18, 4, C, 1); });
  R(g, B[2], 4, 7, 12, 8); R(g, B[3], 4, 7, 12, 1); R(g, B[3], 4, 7, 1, 8); R(g, B[1], 15, 8, 1, 7); R(g, B[1], 5, 14, 11, 1);
}
{ const b0 = buildObjSprites; buildObjSprites = function () { b0();
  const fn = (g, v) => {
    xzBoard(g, v ? '#d89a4a' : '#4f9a86', v ? '#9a4a34' : '#2f6a66');
    if (v) {
      // 掌印：一大四小
      const c = '#5a2c22';
      R(g, c, 8, 11, 4, 3); R(g, c, 7, 12, 6, 2); R(g, c, 6, 9, 2, 2); R(g, c, 8, 8, 2, 2); R(g, c, 11, 8, 2, 2); R(g, c, 13, 10, 1, 2);
    } else {
      // 葫蘆：小肚、大肚、紅繩
      const G = ramp('#f0c860');
      R(g, '#8a6a30', 10, 6, 1, 2);
      R(g, G[3], 9, 8, 3, 2); R(g, '#d0402e', 9, 10, 3, 1); R(g, G[2], 8, 11, 5, 3); R(g, G[3], 8, 11, 3, 2); R(g, G[4], 9, 8, 1, 1); R(g, G[4], 9, 11, 1, 1); R(g, G[1], 12, 12, 1, 2); R(g, G[1], 9, 14, 3, 1);
    }
    if (SEASON === 3) snowCap(g.canvas, O.XZ_SIGN);
  };
  fn.sn = true;
  defObj(O.XZ_SIGN, 20, 25, 2, 1, fn);
}; }
