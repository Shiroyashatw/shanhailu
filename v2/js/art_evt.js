'use strict';
/* V2-HA 大事件・時疫的畫法（俯視、左上受光、不畫屋頂；照 art.js、art_work.js 的筆法）：
 * 物件 520 藥箱、521 蓋著草蓆的屍首、522 板車（變體＝車上幾具）；蒙口鼻的人（look.yimask，包 charSprite）；
 * 疫棚的布簾與竿子、新墳、門上的艾草、井邊的嘔吐、拉板車的人身後那輛車：pgFx 在光影前畫（evt_plague.js 叫）。 */
Object.assign(O, { YIBOX: 520, YICORPSE: 521, YICART: 522 });
ODEF[O.YIBOX] = { n: '疫棚藥箱', b: true, s: false, l: 0, t: '釘著木蓋的藥箱，箱上用硃砂寫了個「藥」字。' };
ODEF[O.YICORPSE] = { n: '蓋著草蓆的屍首', b: true, s: false, l: 0, t: '草蓆底下露出一雙光腳。' };
ODEF[O.YICART] = { n: '板車', b: true, s: false, l: 0, t: '收屍用的板車，車板上鋪著石灰。' };
function buildEvtSprites() {
  const sh = (g, x, y, w) => R(g, 'rgba(20,16,30,.24)', x, y, w, 2);
  defObj(O.YIBOX, 16, 14, 1, 1, (g) => {
    sh(g, 1, 12, 14); R(g, OUT, 1, 2, 14, 11); R(g, '#8a5c34', 2, 3, 12, 9); R(g, '#a87446', 2, 3, 12, 2); R(g, '#6b4424', 2, 8, 12, 1);
    R(g, '#e8e0c8', 5, 4, 6, 4); R(g, '#b03a3a', 7, 4, 2, 4); R(g, '#b03a3a', 5, 5, 6, 1); R(g, '#b03a3a', 6, 7, 4, 1);   // 貼的紅紙「藥」
    R(g, '#c9a070', 3, 10, 1, 1); R(g, '#c9a070', 12, 10, 1, 1);
  });
  defObj(O.YICORPSE, 16, 12, 2, 1, (g, v) => {
    sh(g, 0, 10, 16); R(g, OUT, 1, 2, 13, 9); R(g, '#a89060', 2, 3, 11, 7);
    for (let y = 4; y < 10; y += 2) R(g, '#8a7448', 2, y, 11, 1);
    R(g, '#c9b78a', 2, 3, 11, 1);   // 草蓆的上緣受光
    const sk = v ? '#c79a7a' : '#a8826a'; R(g, OUT, 13, 4 + v, 3, 2); R(g, sk, 14, 4 + v, 2, 1); R(g, OUT, 13, 7, 3, 2); R(g, sk, 14, 7, 2, 1);   // 露出來的腳
  });
  defObj(O.YICART, 16, 16, 4, 1, (g, v) => pgCartDraw(g, 0, 0, v));
}
// 板車（俯視）：兩個輪子在左右、車板、往右伸的兩根把手；n 具蓋著布的屍首
function pgCartDraw(g, x, y, n) {
  R(g, 'rgba(20,16,30,.24)', x + 1, y + 14, 14, 2);
  R(g, OUT, x + 2, y + 1, 3, 14); R(g, '#3a2c24', x + 3, y + 2, 1, 12); R(g, OUT, x + 11, y + 1, 3, 14); R(g, '#3a2c24', x + 12, y + 2, 1, 12);   // 輪
  R(g, OUT, x + 3, y + 3, 10, 10); R(g, '#8a5c34', x + 4, y + 4, 8, 8); R(g, '#a87446', x + 4, y + 4, 8, 1); R(g, '#e6e0d0', x + 4, y + 11, 8, 1);   // 車板、撒的石灰
  for (let i = 0; i < Math.min(3, n); i++) { R(g, OUT, x + 4, y + 4 + i * 3, 8, 3); R(g, '#d8d0bc', x + 5, y + 4 + i * 3, 6, 2); R(g, '#b8ae98', x + 5, y + 5 + i * 3, 6, 1); }
  R(g, OUT, x + 7, y + 13, 1, 3); R(g, OUT, x + 9, y + 13, 1, 3);   // 把手往下伸
}
// 蒙口鼻：臉下半截一塊灰白布，兩邊綁到耳後
{ const CS0 = charSprite; charSprite = function (look, back) {
  const q = caDir(back); if (!look || !look.yimask || (q & 3) === 1) return CS0(look, back);
  const key = 'M' + q + JSON.stringify(look); if (SPRC.has(key)) return SPRC.get(key);
  const base = CS0(Object.assign({}, look, { yimask: 0 }), q), [c, g] = mkc(16, 16), hy = (look.kid ? 3 : 0) + xjrDy(look);
  g.drawImage(base, 0, 0); if (q & 2) { R(g, OUT, 7, 7 + hy, 7, 3); R(g, '#d8d0bc', 7, 7 + hy, 6, 2); R(g, '#b8ae98', 7, 8 + hy, 5, 1); R(g, '#d8d0bc', 4, 7 + hy, 3, 1); } else R(g, OUT, 4, 7 + hy, 8, 3), R(g, '#d8d0bc', 5, 7 + hy, 6, 2), R(g, '#b8ae98', 5, 8 + hy, 6, 1), R(g, '#d8d0bc', 3, 7 + hy, 1, 1), R(g, '#d8d0bc', 12, 7 + hy, 1, 1);
  c.legs = base.legs; SPRC.set(key, c); return c;
}; }

/* ---------- 光影前的特效（座標都是地圖格；vis 已經篩過看得到的） ---------- */
// 疫棚：草蓆北邊一排竿子撐的布簾（不蓋住人，只在格子上緣），兩頭插竿；half＝拆了一半，拆下的竿子堆在地上
function pgShedDraw(cells, half) {
  if (!cells.length) return;
  const keep = half ? cells.slice(0, Math.ceil(cells.length / 2)) : cells, gone = half ? cells.slice(keep.length) : [];
  for (const [x, y] of keep) {
    const sx = x * 16 - camx, sy = y * 16 - camy;
    R(vg, OUT, sx - 1, sy - 6, 18, 5); R(vg, '#d8d0bc', sx, sy - 5, 16, 3); R(vg, '#efe8d6', sx, sy - 5, 16, 1);
    for (let i = 2; i < 16; i += 5) R(vg, '#b8ae98', sx + i, sy - 3, 2, 2);   // 布簾下緣一折一折
  }
  for (const [x, y] of [keep[0], keep[keep.length - 1]]) {
    const sx = x * 16 - camx, sy = y * 16 - camy, px = x === keep[0][0] ? sx - 1 : sx + 15;
    R(vg, OUT, px - 1, sy - 8, 3, 22); R(vg, '#8a5c34', px, sy - 7, 1, 20); R(vg, 'rgba(20,16,30,.24)', px, sy + 13, 3, 2);
  }
  if (gone.length) { const [x, y] = gone[0], sx = x * 16 - camx, sy = y * 16 - camy; for (let i = 0; i < 3; i++) { R(vg, OUT, sx + 1, sy + 9 + i * 2, 14, 2); R(vg, '#8a5c34', sx + 2, sy + 9 + i * 2, 12, 1); } R(vg, OUT, sx + 3, sy + 4, 9, 5); R(vg, '#d8d0bc', sx + 4, sy + 5, 7, 3); }
}
// 新墳：一抔新土、插一根木牌
function pgMoundDraw(x, y, i) {
  const sx = x * 16 - camx, sy = y * 16 - camy;
  R(vg, 'rgba(20,16,30,.22)', sx + 2, sy + 13, 12, 2); R(vg, OUT, sx + 2, sy + 6, 12, 8); R(vg, '#5e4a3a', sx + 3, sy + 7, 10, 6); R(vg, '#76604a', sx + 3, sy + 7, 7, 2);
  R(vg, OUT, sx + 7, sy + 1, 3, 8); R(vg, '#c9a070', sx + 8, sy + 2, 1, 6); if (i % 3 === 0) R(vg, '#e6e0d0', sx + 4, sy + 12, 3, 1);   // 撒的紙錢
}
// 門上掛艾草：門邊一束綠
function pgMugwort(x, y) {
  const sx = x * 16 - camx, sy = y * 16 - camy;
  R(vg, OUT, sx + 12, sy - 2, 4, 9); R(vg, '#5a8a4a', sx + 13, sy - 1, 2, 7); R(vg, '#7aa85a', sx + 13, sy - 1, 1, 4); R(vg, '#b03a3a', sx + 12, sy, 4, 1);   // 紅繩綁著
}
// 井邊的一灘：發黃的水漬
function pgVomit(x, y) { const sx = x * 16 - camx, sy = y * 16 - camy; R(vg, 'rgba(160,150,70,.7)', sx + 3, sy + 11, 7, 3); R(vg, 'rgba(190,180,90,.8)', sx + 4, sy + 12, 4, 1); R(vg, 'rgba(160,150,70,.6)', sx + 10, sy + 13, 2, 1); }
// 拉板車的人：車在他身後（往哪走就拖在反方向）
function pgPuller(e, p, n) {
  const dx = e.fx < 0 ? 1 : -1, sx = Math.round((p[0] + dx * .9) * 16 - camx), sy = Math.round(p[1] * 16 - camy) + 1;
  pgCartDraw(vg, sx, sy, n);
}
