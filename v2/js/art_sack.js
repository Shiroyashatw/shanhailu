'use strict';
/* V2-MA 麻布袋的畫：地上躺著的袋子（裡頭是個人：一頭圓圓的是頭、中間兩道繩、另一頭紮口）、醒著時袋子在扭、
 * 背在身上（四個方向）、板車（空／一袋／兩袋／蓋草）、物品格的小圖。袋子裡的人不畫，只畫袋子。
 * 畫法照 art.js（俯視、16×16、左上受光、外框 OUT）。規則在 sack.js。
 * 共用接口：sackDrawFlat(ctx, px, py, awake) 在 (px, py) 畫一只橫放的袋子（18×11，醒著會扭；V2-MB 畫馬背上的袋子用這個）、sackSprite(kind, f) 拿圖（'lie' 躺著、'carry' 扛著；f=1 扭的那一格）、sackDrawAt(g, x, y, kind, f) 畫在任何畫布上、
 * sackCarryDraw(e, sx, dy, now) 把袋子畫在某人肩上——別的系統（之後的九幽殿押人）在人物身上設 e.sackCarry = 1 就會畫。 */
const SACK_COL = { base: '#b8a070', lite: '#d0b888', dark: '#8a7454', weave: '#a08a60', rope: '#5a4030', ropeL: '#7a5a40' };
ICONS.sk_sack = [['...rr...', '..obbo..', '.obbbbo.', 'obbwbbbo', 'obbbbbbo', 'obwbbbbo', 'obbbbbdo', '.oooooo.'], { b: SACK_COL.base, w: SACK_COL.lite, d: SACK_COL.dark, r: SACK_COL.rope }];
const SKSPR = {};
// 幾個橢圓疊成一塊遮罩，上亮下暗、外圈描邊、撒一點麻布紋；回傳遮罩讓呼叫的人再加繩子
function skBlob(g, w, h, ells) {
  const m = [];
  for (let y = 0; y < h; y++) { m[y] = []; for (let x = 0; x < w; x++) m[y][x] = ells.some(([cx, cy, rx, ry]) => ((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2 <= 1); }
  const at = (x, y) => y >= 0 && y < h && x >= 0 && x < w && m[y][x];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (m[y][x]) {
      const top = !at(x, y - 1), bot = !at(x, y + 1) || !at(x, y + 2);
      R(g, top ? SACK_COL.lite : bot ? SACK_COL.dark : (x * 3 + y * 5) % 7 === 0 ? SACK_COL.weave : SACK_COL.base, x, y, 1, 1);
    } else if (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1)) R(g, OUT, x, y, 1, 1);
  }
  return at;
}
// 一道繩子：沿著 x 這一直行、只畫在袋子上
const skRope = (g, at, x, h) => { for (let y = 0; y < h; y++) if (at(x, y)) R(g, (y & 1) ? SACK_COL.rope : SACK_COL.ropeL, x, y, 1, 1); };
function buildSackSprites() {
  // 躺著（18×11）：左邊圓的是頭、右邊收窄紮口、口外翻出一撮麻布；f1：頭抬一下、膝蓋頂起來
  for (const f of [0, 1]) {
    const [c, g] = mkc(18, 11);
    R(g, 'rgba(20,16,30,.26)', 2, 9, 14, 2);
    const at = skBlob(g, 18, 10, f ? [[4, 4.2, 3.3, 3.2], [9, 5.6, 5.3, 3], [11, 3.6, 2, 2], [14, 5.6, 1.8, 2]] : [[4.2, 5, 3.3, 3.3], [9, 5.6, 5.3, 3], [14, 5.6, 1.8, 2]]);
    skRope(g, at, 7, 10); skRope(g, at, 11, 10);
    R(g, OUT, 15, 4, 1, 4); R(g, SACK_COL.rope, 15, 5, 1, 2);   // 紮口的繩
    R(g, OUT, 16, 3, 2, 6); R(g, SACK_COL.lite, 16, 4, 1, 1); R(g, SACK_COL.base, 16, 5, 1, 2); R(g, SACK_COL.dark, 16, 7, 1, 1); R(g, SACK_COL.base, 17, 4, 1, 1); R(g, SACK_COL.dark, 17, 6, 1, 1);   // 翻出來的袋口
    SKSPR['lie' + f] = c;
  }
  // 車上的小袋（11×6）：車板窄，另畫一只小的，像素對齊（不用縮放，免得糊）
  { const [c, g] = mkc(11, 6); const at = skBlob(g, 11, 6, [[2.4, 3, 2.3, 2.6], [6.4, 3.2, 4, 2.2]]); skRope(g, at, 4, 6); skRope(g, at, 7, 6); R(g, SACK_COL.rope, 10, 2, 1, 2); SKSPR.mini0 = SKSPR.mini1 = c; }
  // 扛著（16×9）：比躺著瘦一點，兩頭往下垂（搭在肩上）
  for (const f of [0, 1]) {
    const [c, g] = mkc(16, 9);
    const at = skBlob(g, 16, 9, [[3.2, 5 - f, 2.8, 3], [8, 3.6, 5, 2.4], [13, 5, 2.4, 2.8 + f * .3]]);
    skRope(g, at, 5, 9); skRope(g, at, 11, 9);
    R(g, OUT, 15, 6, 1, 3); R(g, SACK_COL.rope, 14, 7, 1, 1);
    SKSPR['carry' + f] = c;
  }
}
const sackSprite = (kind, f) => { if (!SKSPR.lie0) buildSackSprites(); return SKSPR[kind + (f ? 1 : 0)]; };
function sackDrawAt(g, x, y, kind, f) { g.drawImage(sackSprite(kind, f), Math.round(x), Math.round(y)); }
function sackDrawFlat(ctx, px, py, awake) { ctx.drawImage(sackSprite('lie', awake && skWig(performance.now(), 0)), Math.round(px), Math.round(py)); }
const skWig = (now, seed) => (((now + (seed || 0) * 131) / 260) | 0) % 3 === 0 ? 1 : 0;   // 醒著：袋子一陣一陣扭
// 板車（俯視、把手朝下）：空車用 art_evt 的板車，車板上放 n 袋；蓋草的話整車一堆乾草
function sackCartDraw(g, x, y, n, hay, now) {
  pgCartDraw(g, x, y, 0);
  if (hay) {
    R(g, OUT, x + 3, y + 2, 10, 12); R(g, '#b89a58', x + 4, y + 3, 8, 10); R(g, '#d4b870', x + 4, y + 3, 8, 2);
    for (let i = 0; i < 10; i++) R(g, i % 2 ? '#8a7040' : '#e0c880', x + 4 + ((i * 5) % 8), y + 5 + ((i * 3) % 7), 1, 2);
    R(g, '#d4b870', x + 2, y + 6, 1, 3); R(g, '#d4b870', x + 13, y + 8, 1, 3);   // 草從兩邊掉出來
    return;
  }
  for (let i = 0; i < n; i++) {   // 一袋橫躺在車板上（小袋 11×6），兩袋就上下疊
    g.drawImage(sackSprite('mini', 0), x + 3, y + (n > 1 ? 3 + i * 5 : 5));
  }
}
// 扛在肩上：朝下時袋子在背後、兩頭從肩膀露出來；朝上時整個蓋在背上；朝左右時橫在肩上往背後伸
function sackCarryDraw(e, sx, dy, now, f) {
  const up = e.up, side = !up && e === P && P.face && P.face[0] && !P.face[1], fl = e.fx < 0 ? -1 : 1, spr = sackSprite('carry', f);
  if (side) { vg.save(); vg.translate(sx + 8 - fl * 3, dy + 3); vg.scale(-fl, 1); vg.drawImage(spr, -8, 0); vg.restore(); }
  else vg.drawImage(spr, sx, dy + (up ? 4 : 2));
}
{ const de0 = drawEnt; drawEnt = function (e, p, now) {
  if (e.sk) {
    const sx = Math.round(p[0] * 16 - camx), sy = Math.round(p[1] * 16 - camy);
    if (e.sk[0] === 'b') { const b = typeof sackRec === 'function' && sackRec(+e.sk.slice(1)); vg.drawImage(sackSprite('lie', b && b.awake && skWig(now, b.id)), sx - 1, sy + 4); return actMarks(e, sx, sy, now); }
    if (e.sk === 'cart') { const X = S.sack; sackCartDraw(vg, sx, sy, X && X.cart ? sackOn('cart').length : 0, X && X.cart && X.cart.hay, now); return actMarks(e, sx, sy, now); }
    return de0(e, p, now);
  }
  if (e === P && S.sack) {
    const X = S.sack, back = sackOf('back')[0], c = X.cart && X.cart.pull ? X.cart : null;
    const sx = Math.round(p[0] * 16 - camx), sy = Math.round(p[1] * 16 - camy), dy = sy - 3 - Math.round(p[2]);
    if (c) {   // 拉著的車在背後那一格，把手朝著人
      const f = P.face || [P.fx || 1, 0], fx = f[1] ? 0 : (f[0] || 1), fy = f[1] || 0, a = fy > 0 ? 0 : fy < 0 ? Math.PI : fx > 0 ? -Math.PI / 2 : Math.PI / 2;
      vg.save(); vg.translate(sx - fx * 14 + 8, sy - fy * 14 + 8); vg.rotate(a); sackCartDraw(vg, -8, -8, sackOn('cart').length, c.hay, now); vg.restore();
    }
    const wig = back && back.awake && skWig(now, back.id), behind = back && !P.up && !(P.face && P.face[0] && !P.face[1]);
    if (behind) sackCarryDraw(P, sx, dy, now, wig);
    de0(e, p, now);
    if (back && !behind) sackCarryDraw(P, sx, dy, now, wig);
    return;
  }
  de0(e, p, now);
  if (e.sackCarry && !e.dead) { const sx = Math.round(p[0] * 16 - camx), sy = Math.round(p[1] * 16 - camy); sackCarryDraw(e, sx, sy - 3, now, 0); }   // 別人扛著袋子（NPC 押人共用）
}; }
