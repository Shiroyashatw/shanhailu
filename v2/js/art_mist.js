'use strict';
/* V2-CC 紅霧潮的畫：紅霧妖（一團人形的紅霧、沒有腳、邊緣會散，三格飄動）、祭窟巫祝（骨面、羽冠、持骷髏杖），
 * 紅霧潮過後的血苔、霧蘭採集點。物件編號 220–229。敵人的畫不走 charSprite 的色盤：FOE_SPR 給 { mist: 代號 }，
 * render.js drawEnt 換成 mistSprite(代號, 時間)。 */
Object.assign(O, { GN_MOSS: 220, GN_ORCHID: 221 });
[[O.GN_MOSS, '血苔叢'], [O.GN_ORCHID, '霧蘭']].forEach(([id, n]) => { ODEF[id] = { n, b: true, s: false, l: 0, t: '' }; });
Object.assign(FOE_SPR, { wraith: { mist: 'wraith' }, shaman: { mist: 'shaman' } });

const MIST_SPR = {};
// f：時間（每 240 毫秒一格，可帶小數）；回傳 16×16 的畫布
function mistSprite(id, f) {
  const fr = MIST_SPR[id] || (MIST_SPR[id] = id === 'wraith' ? [0, 1, 2].map(wraithFrame) : [0, 1].map(shamanFrame));
  return fr[Math.floor(f || 0) % fr.length];
}
// 紅霧妖：頭、肩、垂著的兩臂、往下收成一縷的霧尾（隨格擺動）。越靠形體中心越濃，邊緣半透明、零星散開的霧點
function wraithFrame(f) {
  const [c, g] = mkc(16, 16), sw = [0, 1, 0][f], tail = [-1, 0, 1][f];
  const blob = (x, y, cx, cy, rx, ry) => 1 - Math.hypot((x - cx) / rx, (y - cy) / ry);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const px = x + .5, py = y + .5;
    let v = Math.max(blob(px, py, 8, 4.6 + sw * .3, 3.1, 3), blob(px, py, 8, 9.6, 4.4, 3.4),
      blob(px, py, 3.6, 9.6 + sw * .5, 1.4, 3), blob(px, py, 12.4, 9.6 + sw * .5, 1.4, 3));   // 頭、身、兩臂
    if (y >= 11) { const w = 3.6 - (y - 11) * .75, cx = 8 + tail * (y - 10) * .35; v = Math.max(v, 1 - Math.abs(px - cx) / Math.max(.6, w)); }   // 霧尾
    const n = h2(x, y, 300 + f);
    if (v <= 0) { if (v > -.35 && n > .78) R(g, 'rgba(214,72,84,.35)', x, y, 1, 1); continue; }   // 散在外面的霧點
    if (v < .22 && n < .35) continue;   // 邊緣被風吹缺的地方
    const lit = (16 - x) + (16 - y) > 17 ? 1 : 0, a = Math.min(1, .45 + v * 1.4);
    const col = v < .22 ? [150, 30, 46] : v < .5 ? (lit ? [214, 70, 78] : [176, 44, 58]) : (lit ? [242, 120, 112] : [210, 64, 72]);
    g.fillStyle = `rgba(${col},${a})`; g.fillRect(x, y, 1, 1);
  }
  const ey = 4 + sw;   // 兩個發亮的眼窩
  for (const ex of [6, 9]) { R(g, '#3a0812', ex, ey, 2, 2); R(g, '#ffe27a', ex + (ex < 8 ? 1 : 0), ey, 1, 1); }
  R(g, 'rgba(58,8,18,.7)', 7, ey + 3, 2, 1);   // 張開的嘴
  return c;
}
// 祭窟巫祝：駝著背的暗紅長袍、骨白面具（眼洞透紅光）、黑羽冠、腰間一串金珠；右手拄著頂上插骷髏的杖。兩格：杖頭骷髏的眼一明一暗
function shamanFrame(f) {
  const [c, g] = mkc(16, 16);
  PX(g, [
    '..f.f.f.f...bbb.',
    '..ofofofo...kbk.',
    '..ommmmmo....b..',
    '.ommmmmmmo...s..',
    '.omkemekmo...s..',
    '.oMmmmmmMo...s..',
    '..oMmMmMo....s..',
    '..orRtRtro...s..',
    '.ordrrRrrrohhs..',
    '.odrrrRrrRro.s..',
    'odrrrrRrrrRo.s..',
    'odrrrrRrrrRo.s..',
    'odrrrrRrrrRRos..',
    'odrrrrRrrrRRRs..',
    'oRdrRrRrRrRRRs..',
    '.o.oRo.oRo.o.s..'], { o: OUT, f: '#2a2a3a', m: '#e8e0c8', M: '#b8ac90', k: '#1a0f14', e: '#ff4a3a', r: '#6a2a30', R: '#4a1a22', d: '#8a3a3a', t: '#d8b04a', h: '#8a6a5a', s: '#6a4a2a', b: '#d8d0bc' }, 0, 0);
  if (f) { R(g, '#ff6a4a', 12, 1, 1, 1); R(g, '#ff6a4a', 14, 1, 1, 1); R(g, '#ffd0a0', 4, 4, 1, 1); R(g, '#ffd0a0', 6, 4, 1, 1); }   // 杖頭骷髏的眼亮起來、面具的眼光一閃
  R(g, '#9a4a4a', 3, 9, 1, 1); R(g, '#9a4a4a', 2, 11, 1, 2);   // 袍子左上的受光
  return c;
}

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
