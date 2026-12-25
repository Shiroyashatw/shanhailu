'use strict';
/* V2-9W 洪爐會、皮匠行分會的牌子：牌身跟 art_guild2.js 同一塊；樣子 0 洪爐會（暖黃牌面、深紅邊、鐵砧上一朵火）、1 皮匠行（米白牌面、褐邊、一張攤開的皮釘著四顆銅釦）。擺在哪在 guild3.js。 */
Object.assign(O, { YW_SIGN: 9910 });
ODEF[O.YW_SIGN] = { n: '行會分會', b: true, s: false, l: 0, t: '' };
{ const b0 = buildObjSprites; buildObjSprites = function () { b0();
  const fn = (g, v) => {
    xzBoard(g, v ? '#f0dcb0' : '#f0b850', v ? '#8a5a34' : '#a83a34');
    if (v) {
      // 攤開的皮：四隻腳、一條背線、四角銅釦
      const H = ramp('#a85a30');
      R(g, H[2], 6, 8, 8, 6); R(g, H[2], 4, 7, 3, 2); R(g, H[2], 13, 7, 3, 2); R(g, H[2], 4, 13, 3, 2); R(g, H[2], 13, 13, 3, 2); R(g, H[2], 9, 7, 2, 1);
      R(g, H[3], 7, 8, 5, 2); R(g, H[3], 7, 10, 2, 2); R(g, H[1], 13, 9, 1, 4); R(g, H[1], 7, 13, 6, 1); R(g, H[3], 9, 12, 2, 1);
      for (const [x, y] of [[5, 7], [14, 7], [5, 14], [14, 14]]) R(g, '#ffe27a', x, y, 1, 1);
    } else {
      // 鐵砧：左尖角、細腰、寬底；上頭一朵火
      const A = ramp('#5a6478');
      R(g, '#e0502e', 9, 7, 3, 3); R(g, '#ff9a3a', 10, 7, 1, 3); R(g, '#fff0a0', 10, 9, 1, 1);
      R(g, A[2], 6, 10, 9, 2); R(g, A[4], 6, 10, 9, 1); R(g, A[2], 5, 10, 1, 1); R(g, A[1], 9, 12, 3, 1); R(g, A[1], 7, 13, 7, 2); R(g, A[3], 7, 13, 7, 1);
    }
    if (SEASON === 3) snowCap(g.canvas, O.YW_SIGN);
  };
  fn.sn = true;
  defObj(O.YW_SIGN, 20, 25, 2, 1, fn);
}; }
