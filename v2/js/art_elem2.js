'use strict';
/* V2-8N 元素加深的畫：地城五種物件（油桶、火藥桶、積水、冰門、火盆）、亮招與將炸時標在地上的格子、招搖濕地。只畫，規則在 elem2.js。
 * 照 46–47 批定案的「可愛」：圓、亮、乾淨，外框 OUT，左上來光、三階色。 */
Object.assign(O, { XN_OIL: 8500, XN_POW: 8501, XN_PUD: 8502, XN_ICED: 8503, XN_BRAZ: 8504 });
ODEF[O.XN_OIL] = { n: '油桶', b: true, s: false, l: 0, t: '一桶燈油。撞翻了流一地，碰到火整片燒起來。', mini: '#c8902e' };
ODEF[O.XN_POW] = { n: '火藥桶', b: true, s: false, l: 0, t: '紅漆木桶，頂上一截引線。點著了過一會兒就炸，旁邊兩格都躲不掉。', mini: '#e0503a' };
ODEF[O.XN_PUD] = { n: '積水', b: false, s: false, l: 0, t: '地上一灘水。踩了會濕、會導雷；凍得成冰。', mini: '#4a9ae8' };
ODEF[O.XN_ICED] = { n: '冰門', b: true, s: false, l: 0, t: '整面冰把路封住了。火烤得化；不然就繞路。', mini: '#bfe6ff' };
ODEF[O.XN_BRAZ] = { n: '火盆', b: true, s: false, l: 0, t: '三腳銅火盆，炭燒得正旺。往前一推，火會潑成一排。', mini: '#ffb040' };

/* ---------- 桶：圓肚、兩道鐵箍、蓋子受光 ---------- */
const XN_BW = [4, 6, 6, 7, 7, 7, 7, 7, 7, 7, 7, 7, 7, 6, 6, 4];   // 每一列的半寬
function xnBarrel(g, y0, W, L, mark, mp) {
  R(g, 'rgba(20,16,30,.24)', 1, y0 + 15, 14, 2);
  XN_BW.forEach((w, j) => {
    const y = y0 + j, x0 = 8 - w; R(g, OUT, x0, y, w * 2, 1); if (j === 0 || j === 15) return;
    if (j < 4) { R(g, L[j === 1 ? 2 : 1], x0 + 1, y, w * 2 - 2, 1); if (j === 3) R(g, L[0], x0 + 2, y, w * 2 - 4, 1); return; }
    for (let x = x0 + 1; x < x0 + w * 2 - 1; x++) { const u = (x - x0) / (w * 2); R(g, u < .16 ? W[1] : u < .4 ? W[2] : u < .74 ? W[1] : W[0], x, y, 1, 1); }
    if (j === 5 || j === 12) { R(g, '#5a6472', x0 + 1, y, w * 2 - 2, 1); R(g, '#c8d4e0', x0 + 2, y, 3, 1); R(g, '#8c98a8', x0 + 5, y, 3, 1); }
  });
  PX(g, mark, mp, 5, y0 + 6);
}
const XN_DROP = ['..k...', '.kk...', '.kwkk.', 'kwkkk.', 'kkkkk.', '.kkk..'], XN_FIRE8 = ['..r...', '.rr.r.', '.ryrr.', 'ryyyr.', 'rywyr.', '.rrr..'];
defObj(O.XN_OIL, 16, 20, 1, 1, (g) => {
  xnBarrel(g, 3, ['#7a4a28', '#a86c38', '#d49a54'], ['#8a5a30', '#c08a4c', '#f0c888'], XN_DROP, { k: '#2e2438', w: '#f0d080' });
  R(g, OUT, 6, 1, 5, 3); R(g, '#d8a860', 7, 1, 3, 2); R(g, '#fff0c0', 7, 1, 1, 1);   // 木塞
  R(g, '#2e2438', 12, 9, 1, 5); R(g, '#8a70a8', 12, 9, 1, 1); R(g, '#2e2438', 11, 18, 4, 1); R(g, '#d0a850', 12, 18, 1, 1);   // 桶邊漏的一線油
});
// 0 沒點、1 引線燒著（四格）、2 澆濕了
{ const f = (g, v, i) => {
  xnBarrel(g, 7, v === 2 ? ['#6a2a30', '#8c3c40', '#aa5852'] : ['#8c2430', '#cc3c34', '#f07050'], ['#7a2c2c', '#b04a3c', '#f4b088'], XN_FIRE8, { r: '#ffd84a', y: '#fff0a0', w: '#ffffff' });
  const n = v === 1 ? 4 - i : 5; for (let j = 0; j < n; j++) { const x = 8 + (j > 2 ? j - 2 : 0), y = 7 - j; R(g, OUT, x - 1, y, 3, 1); R(g, j & 1 ? '#e8dcb8' : '#b89a68', x, y, 1, 1); }
  if (v === 1) { const x = 8 + (n > 2 ? n - 3 : 0), y = 7 - n, a = i & 1; R(g, '#ff7a2e', x - 1, y - 1, 3, 3); R(g, '#fff8d4', x, y, 1, 1); for (const [p, q] of a ? [[-3, 0], [3, 0], [0, -3], [0, 3]] : [[-2, -2], [2, -2], [2, 2], [-2, 2]]) if (y + q >= 0) R(g, '#ffde5c', x + p, y + q, 1, 1); }
  if (v === 2) { R(g, '#8fccf8', 4, 12, 1, 3); R(g, '#8fccf8', 11, 16, 1, 3); R(g, '#d8f0ff', 6, 9, 2, 1); R(g, '#4a9ae8', 3, 22, 10, 1); }
}; f.ms = 130; defObj(O.XN_POW, 16, 24, 3, 4, f); }
// 冰門：一整塊圓角的冰，裡頭凍著兩道斜光、頂上掛霜、腳邊碎冰
defObj(O.XN_ICED, 16, 26, 1, 1, (g) => {
  R(g, 'rgba(20,16,30,.24)', 0, 24, 16, 2);
  for (let y = 0; y < 25; y++) {
    const c = [5, 3, 2, 1, 1][y] || 0, w = 16 - c * 2; R(g, OUT, c, y, w, 1); if (!y || y === 24) continue;
    for (let x = c + 1; x < c + w - 1; x++) { const d = x * .9 + y * .62; R(g, x === c + 1 || y < 3 ? '#f4fcff' : x >= c + w - 3 ? '#5ea6d0' : y > 21 ? '#6cb2d8' : d % 9 < 2 ? '#dcf4ff' : d % 9 < 3 ? '#b4e2f8' : '#8fd0f0', x, y, 1, 1); }
  }
  for (const [x, y] of [[4, 9], [11, 6], [7, 15], [11, 17]]) { R(g, '#ffffff', x, y - 1, 1, 3); R(g, '#ffffff', x - 1, y, 3, 1); }   // 四顆霜花
  for (const [x, h] of [[2, 4], [5, 6], [9, 3], [12, 5]]) { R(g, '#ffffff', x, 1, 2, h - 1); R(g, '#d8f2ff', x, h, 1, 1); }
  for (const [x, h] of [[2, 7], [6, 4], [10, 6], [13, 3]]) for (let j = 0; j < h; j++) R(g, j > h - 2 ? '#6cb2d8' : '#ffffff', x, 21 - j, j > h - 3 ? 1 : 2, 1);   // 腳邊往上長的冰筍
  for (const [x, w] of [[0, 3], [6, 4], [12, 4]]) { R(g, OUT, x, 22, w, 1); R(g, '#f4fcff', x, 23, w, 1); R(g, '#a8dcf4', x, 24, w, 1); }
});
// 火盆：0 燒著、1 熄了
{ const f = (g, v, i) => {
  R(g, 'rgba(20,16,30,.24)', 1, 24, 14, 2);
  if (!v) cdFlames(g, [[4.5, 15, 8, 5, 1.4], [11.5, 15, 9, 5, 4], [8, 16, 14, 8, 0]], i / 4);
  else { R(g, '#8a9298', 7, 9 - i, 2, 1); R(g, '#aab2b8', 8 - (i & 1), 11 - i, 1, 1); R(g, OUT, 4, 13, 8, 2); R(g, '#4a4450', 5, 13, 6, 1); }
  for (const [x, d] of [[3, -1], [11, 1]]) for (let j = 0; j < 6; j++) { const q = x + Math.round(d * j / 3); R(g, OUT, q - 1, 19 + j, 4, 1); R(g, j === 5 ? '#ffd070' : '#b8742c', q, 19 + j, 1, 1); R(g, '#8a5224', q + 1, 19 + j, 1, 1); }   // 外八的獸腳
  R(g, OUT, 6, 22, 4, 4); R(g, '#b8742c', 7, 22, 1, 3); R(g, '#8a5224', 8, 22, 1, 3);
  [[0, 16], [0, 16], [1, 14], [1, 14], [2, 12], [3, 10], [5, 6]].forEach(([x, w], j) => { const y = 15 + j; R(g, OUT, x, y, w, 1); if (j < 6) { R(g, ['#ffe28a', '#c8843a', '#e8a448', '#c47c34', '#a86428', '#8a5224'][j], x + 1, y, w - 2, 1); R(g, ['#fff8d8', '#f0b860', '#ffd890', '#eeb058', '#d08a3c', '#b06c2c'][j], x + 2, y, 3, 1); } });   // 圓肚銅盆
  for (const x of [5, 8, 11]) R(g, '#7a3c20', x, 17, 1, 2);   // 盆身的紋
}; f.ms = 130; defObj(O.XN_BRAZ, 16, 26, 2, 4, f); }
defObj(O.XN_PUD, 16, 16, 1, 1, () => {});   // 積水貼地畫（xnDrawPud），物件本身不畫

/* ---------- 積水：貼地一灘，連著的接成一片，水光慢慢晃 ---------- */
function xnDrawPud(g, sx, sy, k, now) {
  const m = cdMask(k, (n) => EL_PUD.has(n)), f = ((now / 420) | 0) % 4;
  g.drawImage(cdSpr('xp' + k + '.' + m + '.' + f, 16, 16, (h) => {
    const ox = (k % MW) * 16, oy = ((k / MW) | 0) * 16;
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const d = cdDepth(x, y, m, k, 1.6, 2); if (d < 0) { if (d > -1) R(h, '#1e2c44', x, y, 1, 1); continue; }
      const n = vnoise((ox + x) / 8 + f * .16, (oy + y) / 3.2, 8501); R(h, d < 1.2 ? '#a8dcfa' : n > .7 ? '#c8ecff' : n > .5 ? '#5cacec' : '#3f8cd8', x, y, 1, 1);
    }
  }), sx, sy);
}
// 招搖濕地：草間一窪一窪的淺水，不蓋住草
function xnDrawBog(g, sx, sy, k, now) {
  const f = ((now / 600 + k) | 0) % 3;
  g.drawImage(cdSpr('xb' + (k % 97) + '.' + f, 16, 16, (h) => {
    const x = (h2(k % 97, 1, 8502) * 4) | 0, y = 1 + ((h2(k % 97, 2, 8503) * 7) | 0), w = 9 + ((h2(k % 97, 3, 8504) * 4) | 0), D = 'rgba(58,72,64,.38)', W = 'rgba(96,176,196,.62)';
    R(h, D, x + 2, y, w - 3, 1); R(h, D, x, y + 1, w, 5); R(h, D, x + 1, y + 6, w - 4, 1);
    R(h, W, x + 2, y + 2, w - 5, 1); R(h, W, x + 1, y + 3, w - 2, 2); R(h, 'rgba(236,250,252,.75)', x + 3 + f, y + 3, 3, 1);
  }), sx, sy);
}

/* ---------- 標在地上的格子：四角框＋那個元素的小圖 ---------- */
const XN_TC = { fire: ['#ff7a3a', '#ffd84a', 'rgba(255,90,40,.22)', 'fire'], ice: ['#8fd8ff', '#ffffff', 'rgba(120,210,255,.24)', 'chill'], water: ['#4aa0f0', '#c8ecff', 'rgba(60,150,250,.24)', 'wet'], thunder: ['#ffe23a', '#ffffff', 'rgba(255,226,60,.22)', 'shock'] };
function xnTile(g, x, y, now, el) {
  const T = XN_TC[el], c = T[((now / 220) | 0) % 2]; x = Math.round(x); y = Math.round(y);
  R(g, T[2], x + 1, y + 1, 14, 14);
  for (const [u, v, su, sv] of [[1, 1, 1, 1], [14, 1, -1, 1], [1, 14, 1, -1], [14, 14, -1, -1]]) for (const [o, w] of [[OUT, 1], [c, 0]]) { R(g, o, x + u + (su < 0 ? -3 : 0) + w * su, y + v + w * sv, 4, 1); R(g, o, x + u + w * su, y + v + (sv < 0 ? -3 : 0) + w * sv, 1, 4); }
  g.drawImage(elIco(T[3]), x + 3, y + 3);
}
// 寒淵的岸冰本來就畫成冰（跟單狐冰湖一樣）：不再疊一層
{ const D0 = elDrawIce; elDrawIce = function (g, sx, sy, k) { if (CUR_MAP === 'hanyuan' && !EL_AT.has(k) && EL_NAT.has(k)) return; return D0.apply(this, arguments); }; }
