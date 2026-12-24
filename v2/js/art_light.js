'use strict';
/* V2-8W 光影的貼圖（light.js 用）與勢力門額（art_facdress.js 的 fdsPlaque 用）。每一張只畫一次，之後只貼。 */
const XW_SPR = new Map();
function xwSpr(key, w, h, fn) {
  let c = XW_SPR.get(key);
  if (!c) { if (XW_SPR.size > 400) XW_SPR.clear(); let g; [c, g] = mkc(w, h); fn(g); XW_SPR.set(key, c); }
  return c;
}
// 一圈光：中間亮、邊緣柔；c 是 'r,g,b'，r 是半徑（像素）
const xwGlow = (c, r) => xwSpr('g' + c + '/' + r, r * 2, r * 2, (g) => {
  const gr = g.createRadialGradient(r, r, 0, r, r, r);
  for (const [t, a] of [[0, 1], [.25, .84], [.5, .46], [.75, .15], [1, 0]]) gr.addColorStop(t, `rgba(${c},${a})`);
  g.fillStyle = gr; g.fillRect(0, 0, r * 2, r * 2);
});
// 窗光落地：離窗越遠越寬、越淡，中間一道窗櫺的影；dir 是窗外那一邊 n s e w
const XW_WIN = 26;
const xwWinPatch = (c, dir) => xwSpr('w' + c + dir, XW_WIN, XW_WIN, (g) => {
  const L = 22;
  for (let i = 0; i < L; i++) {
    const hw = 5 + (i * .34 | 0), a = (1 - i / L) * .95, m = i > 13 ? 1 : 0, q = dir === 'n' || dir === 'w' ? XW_WIN - 1 - i : i;
    for (const [s, n, k] of [[-hw, 1, .5], [1 - hw, hw - 1 - m, 1], [1, hw - 1 - m, 1], [hw - m, 1, .5]]) {
      g.fillStyle = `rgba(${c},${(a * k).toFixed(3)})`;
      if (dir === 'n' || dir === 's') g.fillRect(XW_WIN / 2 + s, q, n, 1); else g.fillRect(q, XW_WIN / 2 + s, 1, n);
    }
  }
});
// 腳下的軟影：兩階的橢圓
const xwOval = (w, h) => xwSpr('o' + w + '/' + h, w, h, (g) => {
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const d = Math.hypot((x + .5) / w * 2 - 1, (y + .5) / h * 2 - 1); if (d < 1) R(g, `rgba(30,22,48,${d < .72 ? 1 : .5})`, x, y, 1, 1); }
});
// 門額（16×14）：跟立牌（art_small_g.js xgFacPost）同一塊圓角徽牌，矮一格，掛在門楣上
function xwPlaque(g, f) {
  ccL(g, (q) => ddBox(q, 0, 0, 16, 14, xgFc(f).t, 2));
  ddBox(g, 2, 2, 12, 10, Array(5).fill(FDS_SET[f].cloth), 1); g.drawImage(fdsEmb(f, 10), 3, 2);
}
