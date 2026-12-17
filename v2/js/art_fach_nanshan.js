'use strict';
/* 第 39 批 9K 南山的勢：朱雀軍、炎祝部、射日宗、招搖貨棧與南山鬼市的畫（物件 7410–7459）。規則在 fach_nanshan.js。
 * 畫法照 art.js（俯視、16×16 一格、左上受光、外框 OUT、建築不畫屋頂）。
 * 大件地標：朱雀柱（鎮南城南門外，石柱頂一隻赤銅朱雀）、長明火柱（炎州祝火大殿前）、貨堆（招搖貨棧兩側）、水紋燈（後碼頭水面）；
 * 定時的事：試炮的火光（朱雀營試射場）、火卜牌（炎州火卜台，四種火色）。另外補：差事牌三家的樣子、九日石柱的日光、地上的點綴（floorPass）。 */
Object.assign(O, { NK_PHOENIX: 7410, NK_FIRECOL: 7411, NK_BUBOARD: 7412, NK_CARGO: 7413, NK_WLAMP: 7414, NK_BOOM: 7415 });
(function () {
  const d = (id, n, b, l) => { ODEF[id] = { n, b: !!b, s: false, l: l || 0, t: '' }; };
  d(O.NK_PHOENIX, '朱雀柱', 1); d(O.NK_FIRECOL, '長明火柱', 1); d(O.NK_BUBOARD, '火卜牌', 1); d(O.NK_CARGO, '貨堆', 1); d(O.NK_WLAMP, '水紋燈', 0); d(O.NK_BOOM, '試炮的火光', 0, 4);
  ODEF[O.NK_PHOENIX].mini = '#f2c04a'; ODEF[O.NK_FIRECOL].mini = '#ff7a2a'; ODEF[O.NK_CARGO].mini = '#c9a070';
})();
// 火卜的四種火色（fach_nanshan.js 照這個說吉凶）
const NK_BU_COL = [['#ff5a2a', '#ffb060'], ['#3ac0b0', '#a8f0e0'], ['#e8e8f0', '#ffffff'], ['#2a2026', '#6a4a5a']];
function nkFlame(g, x, y, w, h, f, c1, c2) {   // 一團上尖下圓的火，兩格搖
  for (let i = 0; i < h; i++) { const t = i / h, ww = Math.max(1, Math.round(w * Math.sin(Math.PI * (0.15 + 0.85 * t) / 1.05))), dx = Math.round((f ? 1 : -1) * (1 - t) * 1.2); R(g, c1, x + ((w - ww) >> 1) + dx, y + i, ww, 1); }
  for (let i = Math.floor(h * .35); i < h; i++) { const t = i / h, ww = Math.max(1, Math.round(w * .5 * Math.sin(Math.PI * t))); R(g, c2, x + ((w - ww) >> 1), y + i, ww, 1); }
  R(g, '#fff6d0', x + (w >> 1) - 1, y + h - 4, 2, 3);
}
function buildNkSprites() {
  const sh = (g, x, y, w) => { R(g, 'rgba(20,16,30,.2)', x + 1, y - 1, w - 2, 1); R(g, 'rgba(20,16,30,.26)', x, y, w, 2); };
  // 朱雀柱：三層石座、赤漆柱身纏金帶、頂上蓮花盤、赤銅朱雀展翅（兩格：翅尖與尾羽的火苗）
  defObj(O.NK_PHOENIX, 24, 60, 1, 2, (g, v, f) => {
    sh(g, 2, 57, 20);
    R(g, OUT, 2, 50, 20, 9); R(g, '#7a7484', 3, 51, 18, 7); R(g, '#9c96a6', 3, 51, 18, 1); R(g, '#5a5462', 3, 57, 18, 1);
    R(g, OUT, 4, 45, 16, 6); R(g, '#8a8494', 5, 46, 14, 4); R(g, '#aaa4b4', 5, 46, 14, 1);
    R(g, OUT, 8, 18, 8, 28); R(g, '#a8382a', 9, 19, 6, 26); R(g, '#c8503a', 9, 19, 2, 26); R(g, '#7a2418', 14, 19, 1, 26);
    for (const y of [22, 30, 38]) { R(g, OUT, 8, y, 8, 3); R(g, '#f2c04a', 9, y + 1, 6, 1); }
    R(g, OUT, 5, 15, 14, 4); R(g, '#c88a3a', 6, 16, 12, 2); R(g, '#f2c04a', 6, 16, 12, 1);
    // 朱雀：正面展翅，兩翼往上張成 V 字、翅尖一點火；頭上冠羽、金喙，尾羽從蓮花盤上垂下（左半邊畫好，右半邊鏡像）
    const HALF = ['.w..........', 'wdo.........', 'odco........', 'obcco......d', '.oacco....od', '.obbcco..obb', '..oabcco.oeb', '..obbaccoobd',
      '...oabbccobb', '....oabbcobb', '.....oaabbbc', '......ooabbc', '........obbb', '.........obb', '........obdo', '.......odo.o'];
    const PAL = { o: OUT, a: '#8a3a1e', b: '#c8602a', c: '#e8883a', d: '#f6c060', e: '#1a1418', w: f ? '#f6c060' : '#fff1b0' };
    HALF.forEach((row, y) => { const full = row + row.split('').reverse().join(''); for (let x = 0; x < 24; x++) { const ch = full[x]; if (ch !== '.') R(g, f && ch === 'd' && y < 2 ? '#fff1b0' : PAL[ch], x, y, 1, 1); } });
  });
  // 長明火柱：黑石方柱、刻火紋、頂上一口大銅盆，火燒得比人高
  defObj(O.NK_FIRECOL, 24, 64, 1, 2, (g, v, f) => {
    sh(g, 2, 61, 20);
    R(g, OUT, 2, 54, 20, 9); R(g, '#3a3434', 3, 55, 18, 7); R(g, '#5a5250', 3, 55, 18, 1); for (const x of [6, 12, 18]) R(g, '#e07a2a', x, 58, 1, 2);
    R(g, OUT, 6, 26, 12, 29); R(g, '#2e2a2c', 7, 27, 10, 27); R(g, '#4a4446', 7, 27, 3, 27);
    for (let y = 30; y < 52; y += 7) { R(g, '#e07a2a', 10, y, 4, 1); R(g, '#e07a2a', 11, y + 1, 2, 2); R(g, '#ffb060', 11, y + 1, 1, 1); }
    R(g, OUT, 2, 20, 20, 7); R(g, '#8a5a2a', 3, 21, 18, 5); R(g, '#b07a3a', 3, 21, 18, 1); R(g, '#e07a2a', 3, 25, 18, 1);
    nkFlame(g, 3, 0 + f, 18, 21 - f, f, '#e8572a', '#ffb040');
    R(g, '#ffd27a', 5 + f * 9, 5, 2, 2);   // 竄起來的火星
  });
  // 火卜牌：木框黑板，正中畫今天的火色（v：0–3 火色，4 還沒卜）
  defObj(O.NK_BUBOARD, 16, 28, 5, 2, (g, v, f) => {
    sh(g, 1, 26, 14); R(g, OUT, 3, 14, 3, 13); R(g, OUT, 10, 14, 3, 13); R(g, '#6b4424', 4, 15, 1, 11); R(g, '#6b4424', 11, 15, 1, 11);
    R(g, OUT, 0, 1, 16, 16); R(g, '#8a6038', 1, 2, 14, 14); R(g, '#2a2026', 2, 3, 12, 12); R(g, '#e07a2a', 1, 2, 14, 1);
    if (v < 4) { const [c1, c2] = NK_BU_COL[v]; nkFlame(g, 4, 5 + f, 8, 9 - f, f, c1, c2); if (v === 3) R(g, '#8a6a7a', 5, 10, 6, 1); }
    else { R(g, '#5a4a4a', 5, 9, 6, 1); R(g, '#5a4a4a', 7, 7, 2, 5); }
  });
  // 貨堆：天星的箱子、麻包、捆好的貨，一層壓一層（32×32，佔兩格，右邊那格是 O.WIDE）
  defObj(O.NK_CARGO, 32, 34, 2, 1, (g, v) => {
    sh(g, 1, 32, 30);
    const box = (x, y, w, h) => { R(g, OUT, x, y, w, h); R(g, '#b5804f', x + 1, y + 1, w - 2, h - 2); R(g, '#dcae72', x + 1, y + 1, w - 2, 1); R(g, '#8f6040', x + 1, y + (h >> 1), w - 2, 1); R(g, '#f2d040', x + (w >> 1) - 1, y + (h >> 1) - 1, 3, 3); R(g, '#2a4a8a', x + (w >> 1), y + (h >> 1), 1, 1); };
    const bag = (x, y) => { R(g, OUT, x, y, 9, 8); R(g, '#c8b080', x + 1, y + 1, 7, 6); R(g, '#e0cc9c', x + 1, y + 1, 7, 1); R(g, '#a89060', x + 3, y, 3, 2); };
    if (!v) { box(1, 20, 12, 12); box(12, 21, 11, 11); box(22, 22, 9, 10); box(5, 9, 11, 12); box(15, 10, 10, 11); box(9, 0, 10, 10); }
    else { bag(1, 24); bag(9, 25); bag(17, 24); box(24, 20, 8, 12); bag(4, 17); bag(12, 17); box(20, 9, 10, 11); bag(8, 10);
      R(g, OUT, 2, 4, 14, 7); R(g, '#3a6ea8', 3, 5, 12, 5); R(g, '#7fb6f0', 3, 5, 12, 1); R(g, '#f2d040', 8, 6, 2, 2); }   // 捆好的藍布貨包
    R(g, '#2a4a8a', 0, 31, 32, 1);
  });
  // 水紋燈：浮在水上的荷葉燈，一圈一圈水紋（v0 沒點、v1 點著）
  defObj(O.NK_WLAMP, 16, 16, 2, 2, (g, v, f) => {
    const rc = v ? 'rgba(126,224,230,.55)' : 'rgba(200,220,230,.25)', r = 5 + f;
    for (let a = 0; a < 24; a++) { const t = a / 24 * Math.PI * 2, x = Math.round(8 + Math.cos(t) * (r + 1)), y = Math.round(10 + Math.sin(t) * (r * .45)); R(g, rc, x, y, 1, 1); }
    R(g, OUT, 3, 8, 10, 5); R(g, '#3a7a4a', 4, 9, 8, 3); R(g, '#5aa060', 4, 9, 8, 1);
    R(g, OUT, 5, 4, 6, 6); R(g, v ? '#f2c060' : '#8a7a6a', 6, 5, 4, 4); if (v) { R(g, '#fff1b0', 7, 6, 2, 2); R(g, '#5ec8d0', 6, 5, 4, 1); }
    R(g, '#e8dcb8', 7, 2 + (v ? f : 0), 2, 2);
  });
  // 試炮的火光：一團火球帶著黑煙往上冒（兩格）
  defObj(O.NK_BOOM, 32, 40, 1, 2, (g, v, f) => {
    for (const [x, y, r, c] of [[16, 10 - f * 2, 9, 'rgba(60,50,56,.55)'], [9 + f, 14, 7, 'rgba(80,70,74,.5)'], [23 - f, 13, 7, 'rgba(70,62,66,.5)']]) for (let yy = -r; yy <= r; yy++) for (let xx = -r; xx <= r; xx++) if (xx * xx + yy * yy <= r * r) R(g, c, x + xx, y + yy, 1, 1);
    for (let yy = -8; yy <= 8; yy++) for (let xx = -9; xx <= 9; xx++) { const d = Math.hypot(xx, yy * 1.2); if (d <= 8.5 - f) R(g, d < 3 ? '#fff6d0' : d < 5.5 ? '#ffc050' : '#f06a2a', 16 + xx, 28 + yy, 1, 1); }
    for (const [x, y] of [[4, 22], [27, 20], [6, 33], [26, 34], [16, 17]]) R(g, '#ffd27a', x + (f ? 1 : -1), y - f, 2, 2);
  });
}
{ const b0 = buildObjSprites; buildObjSprites = function () { b0.apply(this, arguments); buildNkSprites(); nkPillarSpr(); }; }
buildNkSprites();

/* ---------- 九日石柱：日出、日落時柱頂那個完好的日輪亮起來（兩格閃） ---------- */
function nkPillarSpr() {
  const s = OBJSPR[O.GY2_PILLAR]; if (!s || s.nk) return; const W = s.v[0][0].width, H = s.v[0][0].height;
  const nv = s.v.map(fs => [0, 1].map(f => { const [c, g] = mkc(W, H); g.drawImage(fs[0], 0, 0);
    // 柱身最底下那個日輪（沒被射穿的）描一圈金光
    const cx = W >> 1, cy = H - 14; for (let a = 0; a < 16; a++) { const t = a / 16 * Math.PI * 2 + f * .2, r = 4 + f; R(g, f ? 'rgba(255,224,138,.85)' : 'rgba(255,200,90,.6)', Math.round(cx + Math.cos(t) * r), Math.round(cy + Math.sin(t) * r), 1, 1); }
    return c; }));
  defObj(O.GY2_PILLAR, W, H, nv.length, 2, (g, v, f) => g.drawImage(nv[v][f], 0, 0)); OBJSPR[O.GY2_PILLAR].nk = 1;
}
nkPillarSpr();

// 差事牌的樣子由主線照 FDS_SET 統一給；這個 clone 裡還沒有時先借預設那張（合併後主線的值不會被蓋）
for (const f of ['zhuque', 'yanzhu', 'sheri']) if (FQ_BOARD_V[f] == null) FQ_BOARD_V[f] = 0;

/* ---------- 地上的點綴（renderGround 一次） ---------- */
// 朱雀柱四周一片赤磚人字地、試射場的靶下一圈焦痕；祝壇黑石地裡的岩漿細縫；觀日台從日晷往外放的金紋
function nkFloor(g) {
  const m = CUR_MAP;
  if (m === 'zhennan' && typeof NK_ZQ !== 'undefined') {
    const [px, py] = NK_ZQ.pillar;
    for (let y = py - 2; y <= py + 2; y++) for (let x = px - 2; x <= px + 2; x++) {
      if (!inb(x, y) || ZN[K(x, y)] >= 0 || Math.abs(x - px) + Math.abs(y - py) > 3) continue;
      for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) R(g, (i + j + x + y) % 2 ? '#a8462e' : '#c8603a', x * 16 + i * 4, y * 16 + j * 4, 4, 4);
      R(g, 'rgba(242,192,74,.55)', x * 16, y * 16, 16, 1); R(g, 'rgba(60,20,16,.35)', x * 16, y * 16 + 15, 16, 1);
    }
    for (const [tx, ty] of NK_ZQ.scorch) for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) { const d = Math.hypot(x, y); if (d > 2.4 || !inb(tx + x, ty + y) || ZN[K(tx + x, ty + y)] >= 0) continue;
      g.fillStyle = `rgba(30,20,20,${(.45 - d * .15).toFixed(2)})`; g.fillRect((tx + x) * 16, (ty + y) * 16, 16, 16); }
  }
  if (m === 'yanzhou') {
    for (let y = 34; y <= 43; y++) for (let x = 78; x <= 105; x++) { const k = K(x, y); if (GR[k] !== G.YZU_BASALT || ROAD[k] || h2(x, y, 7411) > .35) continue;
      const r = h2(x, y, 7412), sx = x * 16 + (r * 9 | 0), sy = y * 16 + 3 + (r * 37 % 9 | 0);
      for (let i = 0; i < 7; i++) { const yy = sy + Math.round(Math.sin(i * 1.3 + r * 6) * 1.5); R(g, '#7a2a14', sx + i, yy, 1, 2); R(g, i % 3 ? '#e8601a' : '#ffb040', sx + i, yy, 1, 1); } }
  }
  if (m === 'ganyuan') {
    const cx = 80 * 16 + 8, cy = 11 * 16 + 8;
    for (let a = 0; a < 12; a++) { const t = a / 12 * Math.PI * 2; for (let r = 14; r < 52; r += 2) { const x = Math.round(cx + Math.cos(t) * r), y = Math.round(cy + Math.sin(t) * r * .8), tx = x >> 4, ty = y >> 4;
      if (tx < 77 || tx > 83 || ty < 9 || ty > 14 || OB[K(tx, ty)] === O.GY2_RAIL) continue; R(g, r % 6 ? 'rgba(240,196,90,.55)' : 'rgba(255,230,150,.8)', x, y, 2, 1); } }
  }
}
{ const F0 = floorPass; floorPass = function (g) { const r = F0.apply(this, arguments); nkFloor(g); return r; }; }
ICON_FIX.nk_powder = () => { const c = document.createElement('canvas'); c.width = c.height = 16; c.getContext('2d').drawImage(itemIcon16('zn_bomb'), 0, 0); return c; };   // 火藥桶：借朱雀營火藥罐的圖
