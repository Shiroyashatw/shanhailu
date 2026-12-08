'use strict';
/* V2-FD 白虎軍的畫：東門外的稅箱、關樓前的白虎旗；勢力徽記（黑底白虎頭，16 格，畫法照舊版 SHL_ICONS 的格子與色盤）。 */
// 徽記：黑盾上一顆白虎頭，額上「王」字紋；舊版圖示沒有這一個，接在 SHL_ICONS.raw 上（icoURL、飄字都讀這裡）
const BH_EMBLEM = [
  '................',
  '..000000000000..',
  '.02222222222220.',
  '.02W5.2222.5W20.',
  '.025W5WWWW5W520.',
  '.0255WW0WW0W5520',
  '.02WW0W0W00WW20.',
  '.02W00WWWW0WW20.',
  '.02WWr0WW0rWW20.',
  '.025W0WddW0W520.',
  '.0225W0WW0W5220.',
  '..02255WW55220..',
  '...0222552220...',
  '....00222200....',
  '......0000......',
  '................'
];
{ const r0 = SHL_ICONS.raw; SHL_ICONS.raw = (id) => (id === 'f_bh' ? Object.assign(r0('f_dawn'), { rows: BH_EMBLEM.slice(), size: 16 }) : r0(id)); }
function buildBhSprites() {
  const shadow = (g, x, y, w) => { R(g, 'rgba(20,16,30,.2)', x + 1, y, w - 2, 1); R(g, 'rgba(20,16,30,.26)', x, y + 1, w, 1); };
  const iron = ['#2a2830', '#4a4854', '#6a6878', '#9a9ca6'], wood = ['#4a3322', '#6e4a33', '#8a6145', '#a87a54'];
  // 稅箱：包鐵皮的木箱，蓋上一道投錢縫，正面貼白虎軍的封條
  defObj(O.TAXBOX, 16, 16, 1, 1, (g) => {
    shadow(g, 1, 14, 14);
    R(g, OUT, 1, 3, 14, 12); R(g, wood[1], 2, 4, 12, 10); R(g, wood[2], 2, 4, 12, 3); R(g, wood[3], 2, 4, 12, 1);
    R(g, iron[1], 2, 7, 12, 1); R(g, iron[1], 2, 12, 12, 1); R(g, iron[2], 3, 4, 1, 9); R(g, iron[2], 12, 4, 1, 9);
    R(g, OUT, 5, 5, 6, 1); R(g, '#1a1410', 6, 5, 4, 1);   // 投錢縫
    R(g, '#e8e4dc', 6, 8, 4, 4); R(g, '#b5382c', 7, 9, 2, 2); R(g, '#c8c4bc', 6, 11, 4, 1);   // 封條
    R(g, '#d9b45a', 7, 13, 2, 1);
  });
  // 白虎旗：石墩上的旗杆，黑旗上一隻白虎（兩格擺動）
  defObj(O.BHFLAG, 16, 40, 1, 2, (g, v, f) => {
    shadow(g, 3, 38, 10);
    R(g, OUT, 4, 34, 8, 5); R(g, '#62646e', 5, 35, 6, 3); R(g, '#a0a2aa', 5, 35, 6, 1);
    R(g, OUT, 6, 1, 3, 35); R(g, wood[2], 7, 2, 1, 33); R(g, '#e8ecf2', 6, 0, 3, 2);
    for (let y = 3; y < 16; y++) { const w = 8 - (f ? (y > 10 ? 1 : 0) : (y < 6 ? 1 : 0)), dx = f && y > 9 ? 1 : 0; R(g, OUT, 9 + dx, y, w, 1); R(g, y < 5 ? '#2a2a34' : '#1c1c24', 9 + dx, y, w - 1, 1); }
    R(g, '#e8ecf2', 10 + f, 7, 4, 3); R(g, '#e8ecf2', 11 + f, 6, 1, 1); R(g, '#e8ecf2', 13 + f, 6, 1, 1); R(g, '#1c1c24', 11 + f, 8, 1, 1); R(g, '#1c1c24', 13 + f, 8, 1, 1);   // 虎頭
    R(g, '#e8ecf2', 10 + f, 11, 5, 1); R(g, '#9aa2ae', 10 + f, 13, 3, 1);   // 虎身、尾
  });
  if (SEASON === 3) for (const id of [O.TAXBOX, O.BHFLAG]) for (const fs of OBJSPR[id].v) for (const c of fs) snowCap(c, id);
  const raw = SHL_ICONS.raw('f_bh'), [c, g] = mkc(16, 16); PX(g, raw.rows, raw.palette, 0, 0); ICON16.set('fac_warlord', c);
}
{ const br0 = buildRoadSprites; buildRoadSprites = function () { br0(); buildBhSprites(); }; }
ODEF[O.TAXBOX].mini = '#8a6145'; ODEF[O.BHFLAG].mini = '#dfe6ee';
