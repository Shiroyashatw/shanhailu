'use strict';
/* V2-CC 紅霧潮的畫：紅霧妖（一團人形的紅霧、沒有腳、邊緣會散，三格飄動）、祭窟巫祝（骨面、羽冠、持骷髏杖），
 * 紅霧潮過後的血苔、霧蘭採集點。物件編號 220–229。敵人的畫不走 charSprite 的色盤：FOE_SPR 給 { mist: 代號 }，
 * render.js drawEnt 換成 mistSprite(代號, 時間)。 */
Object.assign(O, { GN_MOSS: 220, GN_ORCHID: 221 });
[[O.GN_MOSS, '血苔叢'], [O.GN_ORCHID, '霧蘭']].forEach(([id, n]) => { ODEF[id] = { n, b: true, s: false, l: 0, t: '' }; });
Object.assign(FOE_SPR, { wraith: { mist: 'wraith' }, shaman: { mist: 'shaman' } });

// f：時間（每 240 毫秒一格，可帶小數）；回傳 16×16 的畫布。畫在 art_beast2.js 的 CB['mist:…']，水裡的倒影、洞口坐著的巫祝從這裡拿
const mistSprite = (id, f) => cbImg({ mist: id }, Math.floor(f || 0) % 2 ? 's1' : 's0');

/* ---------- 採集點：血苔叢（骨頭上一團暗紅的苔，冒著細絲）、霧蘭（細莖頂上一朵白裡透紅的蘭） ---------- */
function buildMistSprites() {
  const shadow = (g, x, y, w) => { R(g, 'rgba(20,16,30,.18)', x + 1, y, w - 2, 1); R(g, 'rgba(20,16,30,.22)', x, y + 1, w, 1); };
  defObj(O.GN_MOSS, 16, 16, 2, 1, (g, v) => {
    shadow(g, 2, 13, 12);
    PX(g, ['..BWWWWWWWWWB...', '.BWWWWWWWWWWWB..', '..SSSSSSSSSSS...'], { W: '#d8d0bc', B: '#b0a690', S: '#8a806c' }, 1, 11);   // 半埋的獸骨
    if (v) { for (const [x, y] of [[4, 11], [8, 10], [11, 11]]) R(g, '#5a1a22', x, y, 2, 1); return; }   // 採過：只剩幾塊暗紅的印子
    PX(g, [
      '.....t....t.....',
      '....t.t..t..t...',
      '.....t..t..t.t..',
      '...rRrr.rRr.t...',
      '..rRRRrrRRRrr...',
      '.rRRpRRRRpRRRr..',
      '.rRRRRRRRRRRRr..',
      'rdRRRRpRRRRRRdr.',
      '.dddrRRRRRRdddr.',
      '..ddddddddddd...'], { r: '#a8323e', R: '#c84450', p: '#f07a80', d: '#6a1a26', t: '#e0606a' }, 1, 2);
  });
  defObj(O.GN_ORCHID, 16, 16, 2, 1, (g, v) => {
    shadow(g, 3, 13, 10);
    if (v) { R(g, 'rgba(84,60,36,.5)', 4, 12, 8, 2); R(g, '#4a6a4a', 7, 10, 1, 3); R(g, '#d8c8a0', 7, 10, 1, 1); return; }
    PX(g, [
      '.....wWw........',
      '....wWpWw.......',
      '...wWpkpWw......',
      '....wWpWw.......',
      '.....wsw........',
      '......s...wWw...',
      '......s..wWpWw..',
      '......s...wsw...',
      '...l..s....s....',
      '..lL..s...s.....',
      '..lLL.s..s..L...',
      '...lLLs.s..LL...',
      '....lLsss.LLl...'], { w: '#e8dcf0', W: '#fff4fa', p: '#e07a9a', k: '#a8324a', s: '#5a7a4a', l: '#4a6a3a', L: '#6a8a4a' }, 1, 1);
  });
}
