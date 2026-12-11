'use strict';
/* V2-TB 南山・招搖鎮的畫：地（亮藍的海、浪線、白沙、棧橋木板、坡上的石階、白牆小樓的磚地、坡草、濃綠的招搖山林（秋天滿山金桂）、黑紋的迷穀林地、山頂的岩、祝餘草坡、倉房後的貨場）、
 * 物件（大船、渡船、行情牌樓、漁網架、曬魚架、桂樹、迷穀樹、礁岩、望海石、魚攤／鬼市攤、私銅貨箱、旗（天星、朱雀）、燈籠桿、狌狌石（放了酒罈）、繫船樁、吊貨架、驛站馬棚、海邊矮叢、
 *   祝餘、迷穀花、曬鹽盤、鹿蜀鬃），白牆（WALL_H 在這張圖換成白灰牆、藍窗框、牆上掛桂枝），
 * 敵人（旋龜、海盜、野蜂群），狌狌與鹿蜀（不是敵人：畫在特效層），物品圖示，畫面特效（海面亮光、海鷗、秋天飄桂花、鬼市的燈）。
 * 畫法照 art.js（俯視、16×16、左上受光、不畫屋頂）。物件號段 3850–3899，地表 230–239（第 34 批分配）。 */
Object.assign(G, { ZY_SAND: 230, ZY_STEP: 231, ZY_PLANK: 232, ZY_GRASS: 233, ZY_FOREST: 234, ZY_MIGU: 235, ZY_ROCK: 236, ZY_FLOOR: 237, ZY_YARD: 238, ZY_HERB: 239 });
Object.assign(GC, { [G.ZY_SAND]: '#f0e8d2', [G.ZY_STEP]: '#cfcabc', [G.ZY_PLANK]: '#b88e5e', [G.ZY_GRASS]: '#86b058', [G.ZY_FOREST]: '#2e6a34', [G.ZY_MIGU]: '#24302a', [G.ZY_ROCK]: '#9a968a', [G.ZY_FLOOR]: '#d8c8a8', [G.ZY_YARD]: '#a89878', [G.ZY_HERB]: '#5aa070' });
Object.assign(O, { ZY_SHIP: 3850, ZY_FERRY: 3851, ZY_BOARD: 3852, ZY_NET: 3853, ZY_RACK: 3854, ZY_GUI: 3855, ZY_MIGUT: 3856, ZY_ROCK: 3857, ZY_SEASTONE: 3858, ZY_STALL: 3859,
  ZY_CRATE: 3860, ZY_FLAG: 3861, ZY_LAMP: 3862, ZY_JAR: 3863, ZY_POST: 3864, ZY_CRANE: 3865, ZY_STABLE: 3866, ZY_SHRUB: 3867, GN_ZY_ZHUYU: 3868, GN_ZY_MIGU: 3869, GN_ZY_SALT: 3870, ZY_MANE: 3871 });
(function () {
  const d = (id, n, b, l, t, mini) => { ODEF[id] = { n, b: !!b, s: false, l: l || 0, t: t || '' }; if (mini) ODEF[id].mini = mini; };
  d(O.ZY_SHIP, '大船', 1, 0, '三根桅的大海船，帆收著，船舷上漆著船行的記號。水手在甲板上捲纜繩。', '#7a5434');
  d(O.ZY_FERRY, '往黑水的渡船', 1, 0, '', '#a87a4a');
  d(O.ZY_BOARD, '行情牌樓', 1, 2.6, '', '#c8402e');
  d(O.ZY_NET, '晾著的漁網', 1, 0, '一張大網攤在竹架上曬，網眼裡卡著小貝殼和海草。', '#8a8a6a');
  d(O.ZY_RACK, '曬魚架', 1, 0, '竹竿上一排排剖開的魚，海風一吹，整條村子都是鹹香。', '#b8a070');
  d(O.ZY_GUI, '桂樹', 1, 0, '招搖山的桂，葉子又厚又亮。秋天一開花，香得船上都聞得到。', '#2e6a34');
  d(O.ZY_MIGUT, '迷穀樹', 1, 0, '樹皮上一道道黑紋，像穀樹。花開起來四面都亮——帶著它，人就不會迷路。', '#1e2a24');
  d(O.ZY_ROCK, '岩石', 1, 0, '被海風磨圓的灰岩，縫裡長著一撮撮硬草。', '#8a867a');
  d(O.ZY_SEASTONE, '望海石', 1, 0, '', '#b8b4a8');
  d(O.ZY_STALL, '攤子', 1, 0, '');
  d(O.ZY_CRATE, '貨箱', 1, 0, '一排釘死的木箱，箱角包著銅皮。有的箱子底下滲出一點綠鏽。', '#8a6a44');
  d(O.ZY_FLAG, '旗', 1, 0, '');
  d(O.ZY_LAMP, '燈籠桿', 1, 3.2, '竹竿上掛一盞紅燈籠，入夜就點上，照著石階。', '#e8603a');
  d(O.ZY_JAR, '狌狌石', 1, 0, '', '#9a8a6a');
  d(O.ZY_POST, '繫船樁', 1, 0, '粗木樁，纜繩一圈圈磨出了亮痕。', '#6a4a2a');
  d(O.ZY_CRANE, '吊貨架', 1, 0, '三根木頭紮成的架子，一個大滑輪，苦力喊一聲號子，一箱貨就上了岸。', '#7a5a36');
  d(O.ZY_STABLE, '驛站馬棚', 1, 0, '長長一排茅棚，拴著幾匹驛馬，槽裡是曬乾的海草和豆餅。', '#9a7a4a');
  d(O.ZY_SHRUB, '海邊矮叢', 1, 0, '貼著沙長的硬葉叢，開著小小的紫花。');
  d(O.GN_ZY_ZHUYU, '祝餘', 1);
  d(O.GN_ZY_MIGU, '迷穀花', 1);
  d(O.GN_ZY_SALT, '曬鹽盤', 1);
  d(O.ZY_MANE, '鹿蜀鬃', 0, 0, '', '#e8e0d0');
})();
const ZY_SEA = ['#1e7ab0', '#2a96c8'], ZY_WAVE = '#bfe8f4';
const ZY_WD = ['#3e2a1a', '#6a4a2a', '#8e6a40', '#b48c5a'];
const ZY_GOLD = ['#a8781e', '#e0b030', '#f8dc6a'];

/* ---------- 地：整張逐像素畫 ---------- */
function zhaoyaoGround(g) {
  const W = MW * 16, H = MH * 16, img = g.getImageData(0, 0, W, H), dd = img.data, cache = {};
  const col = (h) => cache[h] || (cache[h] = rgb(h));
  const put = (o, c) => { dd[o] = c[0]; dd[o + 1] = c[1]; dd[o + 2] = c[2]; dd[o + 3] = 255; };
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const pick4 = (n, a) => col(a[n < .3 ? 0 : n < .55 ? 1 : n < .8 ? 2 : 3]);
  const fall = SEASON === 2, win = SEASON === 3;
  const soft = (v) => v === G.ZY_GRASS || v === G.ZY_FOREST, EDGE = new Uint8Array(MW * MH);   // 只有挨著別種軟地的格子才逐像素偏移取地（省時間）
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { const t = GR[K(x, y)]; if (soft(t)) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const u = inb(x + dx, y + dy) ? GR[K(x + dx, y + dy)] : t; if (u !== t && soft(u)) EDGE[K(x, y)] = 1; } }
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
    const tx = px >> 4, ty = py >> 4, k = K(tx, ty), o = (py * W + px) * 4, i = px & 15, j = py & 15;
    let t = GR[k];
    if (EDGE[k]) {   // 草地與林地的交界照雜訊咬進去，不是方塊
      const tj = GR[K(clamp((px + Math.round((vnoise(px / 10, py / 10, 3870) - .5) * 26)) >> 4, 0, MW - 1), clamp((py + Math.round((vnoise(px / 10, py / 10, 3871) - .5) * 26)) >> 4, 0, MH - 1))];
      if (soft(tj)) t = tj;
    }
    const n = vnoise(px / 9, py / 9, 3850) * .6 + vnoise(px / 3, py / 3, 3851) * .3 + h2(px, py, 3852) * .1;
    if (t === G.DEEP) {   // 亮藍的海：大塊深淺、橫的浪線
      let c = mix(col(ZY_SEA[0]), col(ZY_SEA[1]), vnoise(px / 46, py / 30, 3853));
      const w = vnoise(px / 26, py / 2.2, 3854); if (w > .82) c = mix(c, col(ZY_WAVE), .55); else if (w > .76) c = mix(c, col('#5ab8dc'), .4);
      put(o, c); continue;
    }
    if (t === G.SHALLOW) {   // 淺水：翠綠透底，岸邊一道白浪
      let c = mix(col('#3ab8c0'), col('#7ad8d0'), n);
      if (vnoise(px / 12, py / 3, 3855) > .74) c = mix(c, col('#f4fbf8'), .6);
      put(o, c); continue;
    }
    if (t === G.ZY_SAND) {
      let c = pick4(n, ['#e2d6b8', '#ebe1c6', '#f2ead4', '#f8f3e4']);
      if (h2(px, py, 3856) > .994) c = col('#f0b8a8'); else if (h2(px, py, 3857) > .996) c = col('#7ab0c8');
      put(o, c); continue;
    }
    if (t === G.ZY_STEP) {   // 石階：一級一級橫的長條石，前緣亮、底下一道陰影
      const v = h2(tx * 3 + (i >> 3), ty * 2 + (j >> 3), 3858);
      let c = col(['#c2bdae', '#cac5b6', '#d2cdbf', '#dad6c9'][(v * 4) | 0]);
      if (j % 8 === 7) c = col('#9a9688'); else if (j % 8 === 0) c = col('#ece8dc'); else if ((i + (j >> 3) * 5) % 16 === 0) c = col('#aaa698');
      if (h2(px, py, 3859) > .993) c = col('#8a8a7e');
      put(o, c); continue;
    }
    if (t === G.ZY_PLANK) {   // 棧橋：直的板子（往海裡伸），釘頭、板縫
      const p = i >> 2, v = h2(tx * 4 + p, ty, 3860);
      let c = col(['#9e7446', '#ac8252', '#b88e5e', '#c49a68'][(v * 4) | 0]);
      if (i % 4 === 3) c = col('#5e4228'); else if ((j + p * 5) % 16 === 0) c = col('#7a5a38');
      if (i % 4 === 1 && (j === 2 || j === 13)) c = col('#4a3a2e');
      put(o, c); continue;
    }
    if (t === G.ZY_GRASS) {   // 坡草：亮綠，冬天黃一點，偶爾一朵小白花
      let c = pick4(n, ['#5e8e3a', '#6ea044', '#80b050', '#94c05c']);
      if (vnoise(px / 18, py / 18, 3861) > .72) c = mix(c, col('#e8dcb8'), .45);
      if (win) c = mix(c, col('#b8a878'), .25);
      if (h2(px >> 1, py >> 1, 3862) > .988) c = col(SEASON < 2 ? '#f8f4e8' : '#e8d070');
      put(o, c); continue;
    }
    if (t === G.ZY_FOREST) {   // 招搖山：濃綠的桂林，地上落著黃點；秋天整片偏金
      let c = pick4(n, ['#1e4a26', '#28582e', '#326a36', '#3e7a40']);
      if (vnoise(px / 14, py / 14, 3863) > .7) c = mix(c, col('#4e6a2a'), .5);
      const gd = h2(px >> 1, py >> 1, 3864); if (gd > (fall ? .9 : .985)) c = col(fall ? ZY_GOLD[1 + (gd > .96 ? 1 : 0)] : ZY_GOLD[1]);
      if (fall) c = mix(c, col('#b8a030'), .18);
      put(o, c); continue;
    }
    if (t === G.ZY_MIGU) {   // 迷穀林：黑紋的落葉地，零星發白光的落花
      let c = pick4(n, ['#18221c', '#1e2a22', '#24302a', '#2c3a30']);
      const st = Math.abs(vnoise(px / 5, py / 12, 3865) - .5); if (st < .03) c = col('#0e1410');
      if (h2(px >> 1, py >> 1, 3866) > .99) c = col('#e8f0d8');
      put(o, c); continue;
    }
    if (t === G.ZY_ROCK) {
      let c = pick4(n, ['#7a766a', '#8a867a', '#9a968a', '#aeaa9e']);
      const cr = Math.abs(vnoise(px / 7, py / 7, 3867) - .5); if (cr < .025) c = col('#5a5850');
      if (h2(px >> 1, py >> 1, 3868) > .985) c = col('#6a8a4a');
      put(o, c); continue;
    }
    if (t === G.ZY_FLOOR) {   // 屋裡：方磚，淡赭
      const v = h2(tx * 2 + (i >> 3), ty * 2 + (j >> 3), 3869);
      let c = col(['#cdbc9a', '#d4c3a2', '#dacaa8', '#e0d0b0'][(v * 4) | 0]);
      if (i % 8 === 7 || j % 8 === 7) c = col('#a89878');
      put(o, c); continue;
    }
    if (t === G.ZY_YARD) {   // 倉房後的貨場：踩實的灰褐土，車轍、繩頭
      let c = pick4(n, ['#8e7e60', '#9a8a6a', '#a69676', '#b2a282']);
      if (Math.abs(((py + (px >> 3)) % 24) - 12) < 1 && vnoise(px / 30, py / 30, 3870) > .5) c = col('#7a6a50');
      if (h2(px, py, 3871) > .995) c = col('#4a9a7a');   // 銅鏽
      put(o, c); continue;
    }
    if (t === G.ZY_HERB) {   // 祝餘草坡：一片青綠的細長葉，開青花
      let c = pick4(n, ['#3a7a50', '#468a5c', '#54a068', '#64b276']);
      if ((i + (h2(tx, ty, 3872) * 4 | 0)) % 4 === 0 && j % 5 < 3) c = mix(c, col('#2a5a3a'), .4);
      if (h2(px >> 1, py >> 1, 3873) > .985) c = col('#6ab8e0');
      put(o, c); continue;
    }
  }
  g.putImageData(img, 0, 0);
}

/* ---------- 白牆：WALL_H 在這張圖換成白灰牆、藍木框；窗框漆藍；牆上偶爾掛一把桂枝或一張小網 ---------- */
const ZY_WALL = { top: '#4a6a8a', top2: '#5e82a4', top3: '#344e6a', face: '#f6f4ee', face2: '#e2ded2', beam: '#3a6a9a', kind: 'tile', tile: '#5a7a9a' };
{ const dw = drawWall; drawWall = function (g, type, sx, sy, tx, ty, southWall, win) {
  if (CUR_MAP !== 'zhaoyao' || (type !== O.WALL_H && type !== O.WIN_H)) return dw(g, type, sx, sy, tx, ty, southWall, win);
  const P0 = WALLPAL[O.WALL_H]; WALLPAL[O.WALL_H] = ZY_WALL;
  try { dw(g, type, sx, sy, tx, ty, southWall, win); } finally { WALLPAL[O.WALL_H] = P0; }
  if (southWall) return;
  if (type === O.WIN_H) { R(g, '#2e5e8e', sx + 3, sy + 2, 10, 1); R(g, '#2e5e8e', sx + 3, sy + 11, 10, 1); R(g, '#2e5e8e', sx + 3, sy + 2, 1, 10); R(g, '#2e5e8e', sx + 12, sy + 2, 1, 10); R(g, '#2e5e8e', sx + 7, sy + 3, 2, 8); return; }
  const v = h2(tx, ty, 3874);
  if (v < .12) { R(g, '#5a3a1e', sx + 5, sy + 2, 6, 1); for (const [x, y, c] of [[5, 3, '#2e6a34'], [7, 4, '#3e7a40'], [9, 3, '#2e6a34'], [6, 5, ZY_GOLD[1]], [8, 6, ZY_GOLD[2]], [10, 5, ZY_GOLD[1]], [7, 7, '#2e6a34']]) R(g, c, sx + x, sy + y, 2, 2); }   // 桂枝
  else if (v < .2) { for (let y = 0; y < 6; y++) for (let x = 0; x < 8; x++) if ((x + y) % 2 === 0) R(g, '#8a8a6a', sx + 4 + x, sy + 2 + y, 1, 1); R(g, '#5a5a44', sx + 4, sy + 2, 8, 1); }   // 小網
}; }

/* ---------- 物件 ---------- */
function buildZhaoyaoSprites() {
  const shadow = (g, x, y, w) => { R(g, 'rgba(10,30,50,.2)', x + 1, y, w - 2, 1); R(g, 'rgba(10,30,50,.26)', x, y + 1, w, 1); };
  const ell = (g, cx, cy, rx, ry, c) => { for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) if ((x / rx) ** 2 + (y / ry) ** 2 <= 1) R(g, c, cx + x, cy + y, 1, 1); };
  // 大船：俯視的船身（尖頭朝右）、甲板、三根桅與收著的帆、纜繩；兩種漆色
  defObj(O.ZY_SHIP, 64, 40, 2, 2, (g, v, f) => {
    const hull = v ? ['#5a2e1e', '#7a3e26', '#9a5634'] : ['#2e3e5a', '#3e5476', '#5a7094'], bob = f;
    for (let x = 2; x < 62; x++) { const w = x < 48 ? 11 : Math.max(1, Math.round(11 * (62 - x) / 14)); R(g, OUT, x, 26 - w + bob, 1, w * 2); R(g, hull[1], x, 27 - w + bob, 1, w * 2 - 2); }
    for (let x = 4; x < 58; x++) { const w = x < 46 ? 8 : Math.max(0, Math.round(8 * (58 - x) / 12)); if (w) { R(g, ZY_WD[2], x, 26 - w + bob, 1, w * 2); if (x % 4 === 0) R(g, ZY_WD[1], x, 26 - w + bob, 1, w * 2); } }
    R(g, hull[2], 3, 16 + bob, 44, 1); R(g, hull[0], 3, 36 + bob, 44, 1);
    for (const mx of [14, 28, 42]) {   // 桅：一根直柱往上，帆捲在橫桁上
      R(g, OUT, mx - 1, 2 + bob, 3, 25); R(g, ZY_WD[1], mx, 3 + bob, 1, 23);
      R(g, OUT, mx - 7, 7 + bob, 15, 4); R(g, '#e8dcc0', mx - 6, 8 + bob, 13, 2); R(g, '#c8b898', mx - 6, 9 + bob, 13, 1);
      R(g, '#8a7a5a', mx - 6, 11 + bob, 1, 14); R(g, '#8a7a5a', mx + 6, 11 + bob, 1, 14);
    }
    R(g, v ? '#f2d040' : '#c8402e', 27, 0 + bob, 5, 3);   // 桅頂的小旗
    R(g, OUT, 6, 22 + bob, 6, 8); R(g, ZY_WD[3], 7, 23 + bob, 4, 6);   // 艙口
  });
  OBJSPR[O.ZY_SHIP].ox = -8; OBJSPR[O.ZY_SHIP].oy = 16 - 34;
  // 渡船：中等的帆船，一根桅
  defObj(O.ZY_FERRY, 48, 34, 1, 2, (g, v, f) => {
    for (let x = 1; x < 47; x++) { const w = x < 36 ? 8 : Math.max(1, Math.round(8 * (47 - x) / 11)); R(g, OUT, x, 22 - w + f, 1, w * 2); R(g, '#8a5a32', x, 23 - w + f, 1, w * 2 - 2); }
    for (let x = 3; x < 43; x++) { const w = x < 34 ? 6 : Math.max(0, Math.round(6 * (43 - x) / 9)); if (w) { R(g, '#c49a68', x, 22 - w + f, 1, w * 2); if (x % 4 === 0) R(g, '#9e7446', x, 22 - w + f, 1, w * 2); } }
    R(g, OUT, 21, 1 + f, 3, 22); R(g, ZY_WD[1], 22, 2 + f, 1, 20); R(g, OUT, 14, 5 + f, 17, 4); R(g, '#f4ecd8', 15, 6 + f, 15, 2);
    R(g, '#2e5e8e', 22, 0 + f, 4, 2);
  });
  OBJSPR[O.ZY_FERRY].ox = 0;
  // 行情牌樓：兩根朱紅柱、一塊大牌（三排木籤，寫著各地的收價）、頂上一道藍瓦
  defObj(O.ZY_BOARD, 48, 60, 1, 2, (g, v, f) => {
    shadow(g, 2, 57, 44);
    for (const x of [3, 41]) { R(g, OUT, x, 10, 5, 49); R(g, '#c8402e', x + 1, 11, 3, 47); R(g, '#e86a4a', x + 1, 11, 1, 47); R(g, OUT, x - 1, 54, 7, 5); R(g, '#8a8a7e', x, 55, 5, 3); }
    R(g, OUT, 0, 2, 48, 9); R(g, '#3a6a9a', 1, 3, 46, 7); R(g, '#5a8aba', 1, 3, 46, 2); for (let x = 2; x < 46; x += 4) R(g, '#2a4e74', x, 5, 1, 5);
    R(g, OUT, 7, 12, 34, 34); R(g, '#3a2418', 8, 13, 32, 32);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) { const x = 10 + c * 10, y = 15 + r * 7; R(g, '#efe2c0', x, y, 8, 5); R(g, '#2a2233', x + 1, y + 2, 3, 1); R(g, (r + c + f) % 3 ? '#c8402e' : '#2e6a34', x + 5, y + 1, 2, 3); }
    R(g, ZY_GOLD[1], 21, 12, 6, 2);
  });
  OBJSPR[O.ZY_BOARD].ox = 0;
  // 漁網架：兩根竹竿一根橫桿，網垂下來
  defObj(O.ZY_NET, 16, 28, 2, 1, (g, v) => {
    shadow(g, 1, 26, 14);
    R(g, OUT, 1, 4, 2, 23); R(g, OUT, 13, 4, 2, 23); R(g, '#b8a060', 1, 5, 1, 21); R(g, '#b8a060', 13, 5, 1, 21); R(g, OUT, 0, 3, 16, 2); R(g, '#c8b070', 1, 3, 14, 1);
    for (let y = 5; y < 22 - v * 3; y++) for (let x = 3; x < 13; x++) if ((x + y) % 2 === 0) R(g, v ? '#6a8a8a' : '#8a8a6a', x, y, 1, 1);
    R(g, '#e8d870', 5, 10, 1, 1); R(g, '#f0a0a0', 9, 14, 1, 1); R(g, '#2e6a4a', 7, 17, 2, 1);
  });
  // 曬魚架：竹竿上掛一排剖開的魚
  defObj(O.ZY_RACK, 16, 26, 2, 1, (g, v) => {
    shadow(g, 1, 24, 14);
    R(g, OUT, 1, 6, 2, 19); R(g, OUT, 13, 6, 2, 19); R(g, '#b8a060', 1, 7, 1, 17); R(g, '#b8a060', 13, 7, 1, 17); R(g, OUT, 0, 5, 16, 2); R(g, '#c8b070', 1, 5, 14, 1);
    for (let i = 0; i < 4; i++) { const x = 3 + i * 3; R(g, OUT, x, 7, 3, 9 - (i + v) % 2 * 2); R(g, i % 2 ? '#d8b088' : '#c8a070', x + 1, 8, 1, 7 - (i + v) % 2 * 2); R(g, '#e8c8a0', x + 1, 8, 1, 2); }
    R(g, OUT, 2, 15, 12, 1); for (let i = 0; i < 3; i++) R(g, '#c8a070', 4 + i * 3, 16, 2, 3);
  });
  // 桂樹：圓圓一蓬濃綠，夏天點點綠，秋天開滿金黃的小花；三種
  defObj(O.ZY_GUI, 32, 40, 3, 1, (g, v) => {
    shadow(g, 6, 37, 20);
    R(g, OUT, 14, 24, 5, 14); R(g, '#6a4a2a', 15, 24, 3, 13); R(g, '#4a321e', 17, 26, 1, 10);
    const C = [['#16401e', '#1e5226', '#286630', '#3a7a3e'], ['#184420', '#22582a', '#2e6c34', '#428244'], ['#1a3e22', '#24522c', '#30663a', '#468048']][v];
    for (let y = 2; y < 30; y++) for (let x = 2; x < 30; x++) {
      const dx = (x - 16) / (12 + v), dy = (y - 15) / 12, dd = Math.sqrt(dx * dx + dy * dy) + (h2(x >> 1, y >> 1, 3875 + v) - .5) * .25;
      if (dd > 1) continue; const lit = (x - 16) + (y - 15) < -4;
      R(g, dd > .9 ? OUT : C[lit ? 3 : dd > .7 ? 0 : h2(x, y, 3876) < .5 ? 1 : 2], x, y, 1, 1);
    }
    const n = SEASON === 2 ? 34 : SEASON === 3 ? 0 : 6;
    for (let i = 0; i < n; i++) { const x = 6 + (h2(i, v, 3877) * 20 | 0), y = 5 + (h2(i, v, 3878) * 20 | 0); if (Math.hypot(x - 16, y - 15) < 11) { R(g, ZY_GOLD[1], x, y, 2, 1); R(g, ZY_GOLD[2], x, y, 1, 1); } }
  });
  // 迷穀樹：細長的黑紋樹幹，葉子暗，枝頭的花發著白光（四照）
  defObj(O.ZY_MIGUT, 16, 34, 3, 2, (g, v, f) => {
    shadow(g, 3, 32, 10);
    R(g, OUT, 6, 14, 4, 19); R(g, '#5a5a48', 7, 14, 2, 18); for (let y = 15; y < 32; y += 3) R(g, '#1a1a14', 7, y, 2, 1);
    for (let y = 0; y < 18; y++) for (let x = 0; x < 16; x++) {
      const dx = (x - 8) / 7, dy = (y - 8) / 8, dd = Math.sqrt(dx * dx + dy * dy) + (h2(x, y, 3879 + v) - .5) * .3;
      if (dd <= 1) R(g, dd > .88 ? OUT : ['#16241c', '#1e2e24', '#283a2e'][(h2(x >> 1, y >> 1, 3880 + v) * 3) | 0], x, y, 1, 1);
    }
    for (let i = 0; i < 4; i++) { const x = 3 + (h2(i, v, 3881) * 9 | 0), y = 2 + (h2(i, v, 3882) * 10 | 0), b = (i + f) % 2;
      R(g, b ? '#ffffff' : '#f4f8d8', x, y, 2, 2); if (b) { R(g, 'rgba(255,255,220,.55)', x - 1, y, 1, 2); R(g, 'rgba(255,255,220,.55)', x + 2, y, 1, 2); R(g, 'rgba(255,255,220,.55)', x, y - 1, 2, 1); R(g, 'rgba(255,255,220,.55)', x, y + 2, 2, 1); } }
  });
  // 岩石：灰的、生苔的
  defObj(O.ZY_ROCK, 16, 16, 2, 1, (g, v) => {
    shadow(g, 1, 14, 14);
    ell(g, 8, 9, 7, 5, OUT); ell(g, 8, 9, 6, 4, v ? '#7a766a' : '#8a867a'); ell(g, 6, 7, 3, 2, v ? '#9a968a' : '#aeaa9e');
    if (v) { R(g, '#5a7a3a', 9, 11, 3, 1); R(g, '#6a8a4a', 11, 10, 2, 1); }
  });
  // 望海石：山頂一塊斜立的大白石，刻著三個字
  defObj(O.ZY_SEASTONE, 32, 40, 1, 1, (g) => {
    shadow(g, 3, 37, 26);
    for (let y = 4; y < 38; y++) { const w = Math.round(9 + (y - 4) * .3), x0 = 16 - w + Math.round((38 - y) * .15); R(g, OUT, x0, y, w * 2, 1); R(g, y < 8 ? '#e8e4d8' : '#c8c4b8', x0 + 1, y, w * 2 - 2, 1); }
    R(g, '#e8e4d8', 10, 8, 4, 26); R(g, '#a8a498', 22, 10, 3, 26);
    for (let i = 0; i < 3; i++) { const y = 12 + i * 7; R(g, '#5a4a3a', 14, y, 5, 1); R(g, '#5a4a3a', 16, y, 1, 5); R(g, '#5a4a3a', 14, y + 4, 5, 1); }
  });
  // 攤子：0 魚攤（藍布棚、竹籃裡的魚）、1 鬼市的攤（黑布、一盞小油燈、蓋著的貨）
  defObj(O.ZY_STALL, 32, 26, 2, 2, (g, v, f) => {
    shadow(g, 1, 23, 30);
    R(g, OUT, 1, 12, 30, 12); R(g, v ? '#2a2733' : '#9a7a50', 2, 13, 28, 10); R(g, v ? '#3a3448' : '#b48c5a', 2, 13, 28, 2);
    R(g, OUT, 0, 2, 32, 8); for (let x = 1; x < 31; x++) R(g, v ? (x % 4 < 2 ? '#1e1a26' : '#2e2838') : (x % 4 < 2 ? '#3a6a9a' : '#f4f0e4'), x, 3, 1, 6);
    R(g, OUT, 2, 9, 2, 5); R(g, OUT, 28, 9, 2, 5);
    if (!v) { for (let i = 0; i < 3; i++) { const x = 5 + i * 8; R(g, OUT, x, 15, 6, 5); R(g, '#c8b070', x + 1, 16, 4, 3); R(g, i === 1 ? '#e87a5a' : '#8ab8c8', x + 1, 15, 4, 1); R(g, '#e8e8f0', x + 2, 16, 2, 1); } }
    else { R(g, OUT, 4, 15, 10, 6); R(g, '#4a3a2a', 5, 16, 8, 4); R(g, '#3a7a5a', 6, 17, 3, 2); R(g, OUT, 17, 16, 9, 5); R(g, '#5a4a6a', 18, 17, 7, 3);
      R(g, OUT, 27, 12, 3, 4); R(g, f ? '#ffd27a' : '#f0a040', 28, 12 - f, 1, 2); }
  });
  OBJSPR[O.ZY_STALL].ox = 0;
  // 貨箱：一排釘死的木箱（私銅道），有的箱縫滲著銅鏽
  defObj(O.ZY_CRATE, 16, 22, 3, 1, (g, v) => {
    shadow(g, 1, 20, 14);
    R(g, OUT, 1, 8, 14, 13); R(g, ZY_WD[2], 2, 9, 12, 11); R(g, ZY_WD[3], 2, 9, 12, 2); R(g, ZY_WD[1], 2, 14, 12, 1); R(g, ZY_WD[1], 7, 9, 1, 11);
    R(g, '#b87a44', 2, 9, 2, 2); R(g, '#b87a44', 12, 9, 2, 2); R(g, '#b87a44', 2, 18, 2, 2); R(g, '#b87a44', 12, 18, 2, 2);
    if (v >= 1) { R(g, OUT, 3, 1, 10, 8); R(g, ZY_WD[2], 4, 2, 8, 6); R(g, ZY_WD[3], 4, 2, 8, 1); R(g, ZY_WD[1], 8, 2, 1, 6); }
    if (v === 2) { R(g, '#4a9a7a', 5, 20, 3, 1); R(g, '#6ac0a0', 6, 19, 1, 1); }
  });
  // 旗：0 天星（深藍底、金星）、1 朱雀（朱紅底、黑鳥）；風往西吹
  defObj(O.ZY_FLAG, 16, 42, 2, 2, (g, v, f) => {
    shadow(g, 5, 40, 6);
    R(g, OUT, 7, 2, 2, 39); R(g, '#8a6a44', 7, 3, 1, 37); R(g, ZY_GOLD[1], 6, 1, 4, 2);
    const bg = v ? '#c8402e' : '#2f4a7a';
    for (let x = 0; x < 7; x++) { const y0 = 4 + ((x + f) % 3 === 0 ? 1 : 0); R(g, OUT, x, y0 - 1, 1, 14); R(g, bg, x, y0, 1, 12); }
    if (!v) { R(g, '#f2d040', 2, 9, 3, 1); R(g, '#f2d040', 3, 8, 1, 3); R(g, '#f2d040', 1, 9, 1, 1); R(g, '#f2d040', 5, 9, 1, 1); }
    else { R(g, '#1e1a26', 2, 8, 3, 2); R(g, '#1e1a26', 1, 10, 2, 1); R(g, '#f2a040', 4, 8, 1, 1); }
  });
  // 燈籠桿：竹竿、一盞紅燈籠（夜裡亮）
  defObj(O.ZY_LAMP, 16, 34, 1, 2, (g, v, f) => {
    shadow(g, 5, 32, 6);
    R(g, OUT, 7, 6, 2, 27); R(g, '#b8a060', 7, 7, 1, 25); R(g, OUT, 6, 5, 7, 2);
    R(g, OUT, 9, 7, 6, 9); R(g, '#c8402e', 10, 8, 4, 7); R(g, f ? '#ffb070' : '#f08a50', 11, 9, 2, 5); R(g, '#1e1a26', 10, 8, 4, 1); R(g, '#1e1a26', 10, 14, 4, 1); R(g, ZY_GOLD[1], 11, 16, 2, 2);
  });
  // 狌狌石：0 一塊平頂石；1 石上放著一罈酒
  defObj(O.ZY_JAR, 16, 22, 2, 1, (g, v) => {
    shadow(g, 1, 20, 14);
    ell(g, 8, 16, 7, 4, OUT); ell(g, 8, 16, 6, 3, '#9a8a6a'); ell(g, 7, 15, 4, 2, '#b8a888');
    if (v) { R(g, OUT, 5, 3, 7, 12); R(g, '#8a5a32', 6, 5, 5, 9); R(g, '#a8744a', 6, 5, 2, 8); R(g, OUT, 6, 1, 5, 3); R(g, '#c8402e', 6, 2, 5, 2); R(g, '#f2d040', 7, 8, 3, 3); }
  });
  // 繫船樁
  defObj(O.ZY_POST, 16, 18, 1, 1, (g) => { shadow(g, 4, 16, 8); R(g, OUT, 5, 4, 6, 13); R(g, '#6a4a2a', 6, 5, 4, 11); R(g, '#8a6a40', 6, 5, 1, 11); R(g, '#c8b070', 5, 8, 6, 2); R(g, '#a89050', 5, 10, 6, 1); });
  // 吊貨架：三根木頭、滑輪、吊著一個網兜
  defObj(O.ZY_CRANE, 32, 44, 1, 2, (g, v, f) => {
    shadow(g, 4, 41, 24);
    R(g, OUT, 5, 8, 3, 34); R(g, ZY_WD[2], 6, 9, 1, 32); R(g, OUT, 24, 8, 3, 34); R(g, ZY_WD[2], 25, 9, 1, 32); R(g, OUT, 4, 6, 24, 4); R(g, ZY_WD[3], 5, 7, 22, 2);
    R(g, OUT, 14, 9, 5, 5); R(g, '#8a8a7e', 15, 10, 3, 3); R(g, '#c8b070', 16, 14, 1, 12 + f);
    R(g, OUT, 12, 26 + f, 9, 8); for (let y = 0; y < 6; y++) for (let x = 0; x < 7; x++) if ((x + y) % 2 === 0) R(g, '#c8b070', 13 + x, 27 + f + y, 1, 1); R(g, ZY_WD[2], 14, 28 + f, 4, 3);
  });
  OBJSPR[O.ZY_CRANE].ox = -8;
  // 驛站馬棚：茅草的長棚（不畫頂：看得到槽與一匹馬）
  defObj(O.ZY_STABLE, 48, 30, 1, 2, (g, v, f) => {
    shadow(g, 1, 27, 46);
    for (const x of [1, 23, 45]) { R(g, OUT, x, 4, 3, 25); R(g, ZY_WD[2], x + 1, 5, 1, 23); }
    R(g, OUT, 0, 3, 48, 3); R(g, '#c8b070', 1, 3, 46, 2);
    R(g, OUT, 4, 22, 40, 5); R(g, ZY_WD[1], 5, 23, 38, 3); R(g, '#6a8a4a', 6, 23, 36, 1);
    // 一匹馬（側面）
    R(g, OUT, 8, 11, 12, 7); R(g, '#8a5a32', 9, 12, 10, 5); R(g, OUT, 19 + f, 7, 5, 6); R(g, '#8a5a32', 20 + f, 8, 3, 4); R(g, '#2a1a10', 9, 11, 3, 1);
    for (const x of [9, 12, 15, 18]) R(g, OUT, x, 17, 2, 5);
    R(g, OUT, 28, 13, 12, 7); R(g, '#d8d0c0', 29, 14, 10, 5); R(g, OUT, 39, 9 - f, 5, 6); R(g, '#d8d0c0', 40, 10 - f, 3, 4); for (const x of [29, 32, 35, 38]) R(g, OUT, x, 19, 2, 4);
  });
  OBJSPR[O.ZY_STABLE].ox = 0;
  // 海邊矮叢
  defObj(O.ZY_SHRUB, 16, 14, 2, 1, (g, v) => {
    for (let y = 2; y < 13; y++) for (let x = 1; x < 15; x++) { const dd = Math.hypot((x - 8) / 7, (y - 8) / 5) + (h2(x, y, 3883 + v) - .5) * .3; if (dd <= 1) R(g, dd > .85 ? OUT : ['#3a6a3a', '#4a7a42', '#5a8a4a'][(h2(x >> 1, y >> 1, 3884 + v) * 3) | 0], x, y, 1, 1); }
    if (SEASON < 3) for (let i = 0; i < 3; i++) R(g, '#b898d8', 3 + (h2(i, v, 3885) * 9 | 0), 4 + (h2(i, v, 3886) * 6 | 0), 1, 1);
  });
  // 祝餘：一叢像韭菜的細長葉，開青花
  defObj(O.GN_ZY_ZHUYU, 16, 16, 2, 1, (g, v) => {
    for (let i = 0; i < 6; i++) { const x = 3 + i * 2, h = 7 + ((i * 3 + v) % 4); R(g, OUT, x, 15 - h, 2, h); R(g, i % 2 ? '#4a9a5a' : '#5ab06a', x, 16 - h, 1, h - 1); }
    for (const [x, y] of [[4, 5], [8, 3], [12, 6]]) { R(g, OUT, x - 1, y - 1, 4, 3); R(g, '#6ac8f0', x, y, 2, 1); R(g, '#b8ecff', x, y, 1, 1); }
  });
  // 迷穀花：一根黑紋的枝，頂上一朵發光的白花
  defObj(O.GN_ZY_MIGU, 16, 16, 1, 2, (g, v, f) => {
    R(g, OUT, 7, 6, 2, 10); R(g, '#5a5a48', 7, 7, 1, 8); R(g, '#1a1a14', 7, 9, 1, 1); R(g, '#1a1a14', 7, 12, 1, 1);
    R(g, OUT, 4, 7, 4, 2); R(g, '#2e4a36', 5, 7, 2, 1); R(g, OUT, 9, 9, 4, 2); R(g, '#2e4a36', 9, 9, 2, 1);
    R(g, OUT, 5, 1, 6, 6); R(g, '#ffffff', 6, 2, 4, 4); R(g, '#f8e890', 7, 3, 2, 2);
    if (f) { R(g, 'rgba(255,255,220,.6)', 3, 3, 2, 2); R(g, 'rgba(255,255,220,.6)', 11, 3, 2, 2); R(g, 'rgba(255,255,220,.6)', 7, 0, 2, 1); }
  });
  // 曬鹽盤：一方淺淺的泥盤，結著白鹽
  defObj(O.GN_ZY_SALT, 16, 14, 2, 1, (g, v) => {
    R(g, OUT, 1, 3, 14, 10); R(g, '#8a7a60', 2, 4, 12, 8); R(g, v ? '#d8e8f0' : '#f8f8f4', 3, 5, 10, 6); for (let i = 0; i < 6; i++) R(g, '#ffffff', 3 + (h2(i, v, 3887) * 9 | 0), 5 + (h2(i, v, 3888) * 5 | 0), 1, 1);
  });
  // 鹿蜀鬃：地上一撮白中帶紅的長毛
  defObj(O.ZY_MANE, 16, 12, 1, 2, (g, v, f) => {
    for (let i = 0; i < 5; i++) { R(g, '#f4f0e8', 3 + i * 2, 4 + (i % 2), 1, 6); R(g, '#d8402e', 3 + i * 2, 9 + (i % 2), 1, 2); }
    if (f) R(g, '#ffffff', 5, 2, 1, 1);
  });
}
{ const BR0 = buildRoadSprites; buildRoadSprites = function () { BR0(); buildZhaoyaoSprites(); }; }

/* ---------- 敵人（16×16，朝右） ---------- */
const ZY_SPR = {
  // 旋龜：龜身、鳥頭（尖喙）、蛇尾
  turtle: ['................', '................', '................', '.....oooooo.....', '...ooGgGgGgoo.oo', '..oGgGGGgGGGgooHo', '.oGGgGgGgGgGGoHHk', 'ooGgGGGgGGgGGoHyo', 'stoGGgGGGgGGgGoo.', '.stoGGgGgGGGGo...', '..sooggggggoo....', '...oLo.oLo.oLo...', '...ooo.ooo.ooo...', '................', '................', '................'].map(r => r.slice(0, 16)),
  // 海盜：紅頭巾、黑短褂、彎刀
  pirate: ['.....oooooo.....', '....orrrrrro.....', '...orRrrrrrrro...', '....osssssso.....', '....osesseso...m.', '....ossssss...om.', '.....oooooo..om..', '...oookkkkooo.o..', '..osokkKkkkoso...', '..osokkkkkkoso...', '...oobbbbbboo....', '....okkokkko.....', '....okko.kko.....', '....okko.kko.....', '...oooo..oooo....', '................'],
  // 野蜂：一個掛在枝上的蜂窩（蜂群另外畫）
  bees: ['................', '......oooo......', '.......oo.......', '.....oooooo.....', '....oyYyyyyo....', '...oyyooooyyo...', '...oYyyyyyyyo...', '...oyoooooyyo...', '...oyyyyyYyyo...', '...oyyooooyyo...', '....oyyyyyyo....', '.....ooKKoo.....', '......oooo......', '................', '................', '................']
};
const ZY_PAL = {
  turtle: { o: OUT, G: '#5a7a4a', g: '#3e5a34', H: '#c8a060', y: '#f2d040', k: '#1a1a1a', s: '#6a8a5a', t: '#4a6a3a', L: '#7a8a6a' },
  pirate: { o: OUT, r: '#c8302e', R: '#e86a5a', s: '#b07a50', e: '#1a1a1a', k: '#2a2733', K: '#4a4458', b: '#8a6a3a', m: '#c3c7d4' },
  bees: { o: OUT, y: '#c8a050', Y: '#e8c870', K: '#1a1a1a' }
};
const ZY_SPRC = {};
function zySprite(id) {
  if (!ZY_SPRC[id]) { const [c, g] = mkc(16, 16), rows = ZY_SPR[id].map(r => (r + '................').slice(0, 16)); PX(g, rows, ZY_PAL[id], 0, 0); c.legs = 0; ZY_SPRC[id] = c; }
  return ZY_SPRC[id];
}
Object.assign(FOE_SPR, { zy_turtle: { zy: 'turtle' }, zy_pirate: { zy: 'pirate' }, zy_bees: { zy: 'bees' } });
{ const CS0 = charSprite; charSprite = function (look, back) { return look && look.zy ? zySprite(look.zy) : CS0(look, back); }; }
// 野蜂群：一圈黃黑的小點繞著蜂窩飛
{ const DE0 = drawEnt; drawEnt = function (e, p, now) {
  DE0(e, p, now);
  if (e.k !== 'mon' || e.mon !== 'zy_bees' || e.dead) return;
  const sx = Math.round(p[0] * 16 - camx), sy = Math.round(p[1] * 16 - camy - (p[2] || 0));
  for (let i = 0; i < 7; i++) { const a = now / (260 - i * 14) + i * .9, x = Math.round(sx + 8 + Math.cos(a) * (4 + i % 3 * 2)), y = Math.round(sy + 7 + Math.sin(a * 1.3) * (3 + i % 2 * 2)); R(vg, '#1a1a1a', x, y, 2, 1); R(vg, '#f2d040', x, y, 1, 1); }
}; }

/* ---------- 狌狌、鹿蜀（不是敵人：畫在特效層） ---------- */
const ZY_BEAST = {
  // 狌狌：狀如禺而白耳，伏行人走——四腳趴著的猴，兩隻白耳朵
  xing: [['................', '................', '..ww.ww.........', '.owwowwo........', '.obbbbbo........', '.obeebbo........', '.obbnbbooooooo..', '..oobbobbbbbbbo.', '....obbbbbbbbbbo', '....obbBbbbBbbo.', '....obboboobbo..', '....oko.oko.ko..', '....ooo.ooo.oo..', '................', '................', '................'],
    { o: OUT, w: '#f8f4ec', b: '#8a6a4a', B: '#6a4e34', e: '#1a1a1a', n: '#d8a888', k: '#4a3424' }],
  // 鹿蜀：狀如馬而白首，其文如虎而赤尾
  lushu: [['................', '.oo.............', 'owwo............', 'owewo...........', 'owwwoooooooooo..', '.oowyykyykyyyyoo', '...oyykyykyyyyorr', '...oykyykyykyyorR', '...oyyyyyyyyyyo.r', '....oyyoooooyyo..', '....oyo.....oyo..', '....oko.....oko..', '....ooo.....ooo..', '................', '................', '................'],
    { o: OUT, w: '#f8f4ec', e: '#1a1a1a', y: '#e0a040', k: '#3a2a1a', r: '#d8302e', R: '#ff6a4a' }]
};
const ZY_BEASTC = {};
function zyBeastImg(id) { if (!ZY_BEASTC[id]) { const [c, g] = mkc(16, 16); PX(g, ZY_BEAST[id][0].map(r => (r + '................').slice(0, 16)), ZY_BEAST[id][1], 0, 0); ZY_BEASTC[id] = c; } return ZY_BEASTC[id]; }

/* ---------- 物品圖示（16×16） ---------- */
const ZY_ICP = { o: OUT, g: '#2e6a34', G: '#4a9a4a', l: '#8ac870', y: '#e0b030', Y: '#f8dc6a', b: '#6a4a2a', B: '#9a6a3a', r: '#c8402e', R: '#e86a4a', w: '#f4f0e4', W: '#ffffff',
  c: '#5ab06a', C: '#6ac8f0', k: '#1a1a14', K: '#3a3a30', s: '#c8b8a0', S: '#e8dcc0', t: '#d8a868', T: '#f0c890', u: '#b87a44', U: '#e0a868', v: '#3a7a5a', m: '#8e92a3', M: '#c3c7d4',
  n: '#5a7a4a', N: '#7a9a5a', p: '#3a6a9a', P: '#6a9aca' };
const ZY_ICONS = {
  zy_gui: ['................', '..........oo....', '.........ogGo...', '....oo..ogGo....', '...oGGo.ogo.oo..', '..oGgGGoobo.oYo.', '...ooGGobo.oyYo.', '..oYo.oboooyyo..', '.oyYyooboGGoo...', '.oyyo.oboGgGo...', '..oo.obo.ooo....', '....obo.oYo.....', '...obo.oyYyo....', '..obo...oyo.....', '..oo.....o......', '................'],
  zy_wine: ['................', '......oooo......', '.....orrrro.....', '......oSSo......', '.....oSSSSo.....', '....obbbbbbo....', '...obBBbbbbbo...', '..obBBbwwwbbbo..', '..obBbwrrrwbbo..', '..obBbwyYywbbo..', '..obBbwrrrwbbo..', '..obbbbwwwbbbo..', '...obbbbbbbbo...', '....obbbbbbo....', '.....oooooo.....', '................'],
  zy_zhuyu: ['................', '...oo...oo..oo..', '..oCCo.oCCooCCo.', '..oCWo.oCWooCWo.', '...oo.o.oo.ooo..', '...oco.oco.oco..', '...oco.oco.oco..', '..ocGo.ocGoocGo.', '..ocGo.ocGoocGo.', '..ocGooocGoocGo.', '...ocGoocGoocGo.', '...ocGGocGGcGo..', '....oGGGGGGGo...', '.....ogggggo....', '......ooooo.....', '................'],
  zy_migu: ['.......oo.......', '..o...oWWo...o..', '...o.oWYYWo.o...', '....oWYYYYWo....', '.oooWYYYYYYWooo.', '....oWYYYYWo....', '...o.oWYYWo.o...', '..o...oKKo...o..', '.......oKo......', '......oKko......', '..oo..oKo.......', '.ovvooKko.......', '..oovoKo........', '....ooKko.......', '......oo........', '................'],
  zy_salt: ['................', '......oooo......', '.....osssso.....', '......oKKo......', '.....osssso.....', '....osssssso....', '...osssWWsssso..', '...ossWWWWsssso.', '..ossWWWWWWsso..', '..osssWWWWssso..', '..ossssssssssso.', '..osssssssssso..', '...osssssssso...', '....oooooooo....', '................', '................'],
  zy_scallop: ['................', '................', '...oooo..oooo...', '..otTTto.otTTo..', '.otTTTTtotTTTto.', '.otTtTTtotTtTto.', '.otTTTTtotTTTto.', '..otTTto.otTTo..', '...oooooooooo...', '....otTTTTto....', '...otTTtTTTto...', '...otTTTTtTto...', '...otTtTTTTto...', '....otTTTTto....', '.....oooooo.....', '................'],
  zy_shell: ['................', '.....oooooo.....', '...ooNnNnNnoo...', '..oNnNNNnNNNno..', '.oNNnNnNnNnNNo..', '.onNNnNNNnNNno..', 'oNnNNoooooNNnNo.', 'oNNnoKkkkKonNNo.', 'onNNoKkkkKoNNno.', 'oNnNNoooooNnNNo.', '.oNNnNNNnNNnNo..', '.onNNnNnNnNNno..', '..oNnNNNnNNno...', '...ooNnNnNoo....', '.....oooooo.....', '................'],
  zy_mane: ['................', '...o.o.o.o......', '..oWoWoWoWo.....', '..oWoWoWoWWo....', '..oWWoWoWoWo....', '...oWWoWWoWWo...', '...oWWoWWoWWo...', '....oWWoWWoWWo..', '....oSWoSWoSWo..', '.....orRorRorRo.', '.....orRorRorRo.', '......orRorRor..', '.......oro.oro..', '........o...o...', '................', '................'],
  zy_copper: ['................', '................', '................', '................', '.....oooooooo...', '....oUUUUUUUUo..', '...oUUuUUUUUuo..', '..ouuuuuuuuuuo..', '..ouUuuuuuUuuo..', '..ouuuuuuuuuuo..', '..ouuuuvuuuuo...', '..oooooooooo....', '................', '................', '................', '................'],
  zy_hook: ['.........oooo...', '........oMMMMo..', '........oMooMo..', '.........o.oMo..', '...........oMo..', '..........oMMo..', '.........oBbo...', '........oBbo....', '.......oBbo.....', '......oBbo......', '.....oBbo.......', '....oBbo........', '...oBbo.........', '..oBbo..........', '..ooo...........', '................'],
  zy_sachet: ['................', '.......oo.......', '......oyyo......', '.....oyooyo.....', '....oo....oo....', '...orrrrrrrro...', '..orRrrrrrrrro..', '..orRrYyYrrrro..', '..orrrYYYrrrro..', '..orrrrYrrrrro..', '...orrrrrrrro...', '....oooooooo....', '......oyo.......', '......oyYo......', '.....oyYyo......', '......ooo.......']
};
{ const RAW0 = SHL_ICONS.raw; SHL_ICONS.raw = (id) => ZY_ICONS[id] ? { rows: ZY_ICONS[id].map(r => (r + '................').slice(0, 16)), palette: Object.assign({}, ZY_ICP), size: 16 } : RAW0(id);
  const HAS0 = SHL_ICONS.has; SHL_ICONS.has = (id) => !!ZY_ICONS[id] || HAS0(id); }
// 抬頭按鈕的小圖（48×48）
{ const mk = (id, rows, pal) => { const [c, g] = mkc(48, 48), [s, sg] = mkc(16, 16); PX(sg, rows.map(r => (r + '................').slice(0, 16)), pal || ZY_ICP, 0, 0); g.imageSmoothingEnabled = false; g.drawImage(s, 0, 0, 48, 48); ICOURL.set(id, c.toDataURL()); };
  mk('zy_ic_board', ['................', '.oooooooooooooo.', '.oppppppppppppo.', '..or.oooooo.ro..', '..or.owwwwo.ro..', '..or.owrwwo.ro..', '..or.owwwwo.ro..', '..or.owwgwo.ro..', '..or.owwwwo.ro..', '..or.owrwwo.ro..', '..or.oooooo.ro..', '..or........ro..', '..or........ro..', '.oooo......oooo.', '.oKKo......oKKo.', '................']);
  mk('zy_ic_ship', ['.......oo.......', '.......oo.......', '....ooooooooo...', '....owwwwwwwo...', '....owwwwwwwo...', '....ooooooooo...', '.......oo.......', '.......oo.......', '.ooooooooooooooo', '.oBBBBBBBBBBBBo.', '..oBbbbbbbbbbo..', '...oBBBBBBBBo...', '....oooooooo....', '..PPP..PPP..PPP.', '.P...PP...PP....', '................']);
  mk('zy_ic_net', ['................', '.oooooooooooooo.', '.oKoKoKoKoKoKoo.', '.ooKoKoKoKoKoKo.', '.oKoKoKoKoKoKoo.', '.ooKoKoKoKoKoKo.', '.oKoKotTtoKoKoo.', '.ooKoKtTtKoKoKo.', '.oKoKoKoKoKoKoo.', '.ooKoKoKoKoKoKo.', '..oKoKoKoKoKoo..', '...ooKoKoKoKo...', '.....ooooooo....', '................', '................', '................']);
  mk('zy_ic_crate', ['................', '................', '...oooooooooo...', '...oBBBBBBBBo...', '...oBbbobbbBo...', '...oUBBoBBBUo...', '...oBbbobbbBo...', '...oooooooooo...', '..oBBBBBBBBBBo..', '..oBbbbobbbbBo..', '..oUBBBoBBBBUo..', '..oBbbbobbbbBo..', '..oUBBBoBBBvUo..', '..oooooooooooo..', '................', '................']);
  mk('zy_ic_follow', ZY_BEAST.xing[0], ZY_BEAST.xing[1]);
  mk('zy_ic_herb', ZY_ICONS.zy_zhuyu); mk('zy_ic_jar', ZY_ICONS.zy_wine); }

/* ---------- 畫面特效：海面亮光、海鷗；秋天飄桂花；狌狌、鹿蜀；夜裡燈籠與鬼市的燈 ---------- */
function zhaoyaoFx(now, x0, y0, x1, y1, na, post) {
  if (!post) {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {   // 海面：一閃一閃的亮光
      const k = K(x, y); if (GR[k] !== G.DEEP || OB[k] || h2(x, y, 3910) > .16) continue;
      const a = Math.pow(Math.max(0, Math.sin(now / 1100 + h2(x, y, 3911) * 6.28)), 3) * (1 - na * .7); if (a < .1) continue;
      const sx = x * 16 - camx + (h2(x, y, 3912) * 10 | 0), sy = y * 16 - camy + 2 + (h2(x, y, 3913) * 11 | 0);
      vg.fillStyle = `rgba(240,252,255,${a.toFixed(2)})`; vg.fillRect(sx, sy, 4, 1); vg.fillRect(sx + 1, sy - 1, 2, 1);
    }
    if (na < .5) for (let i = 0; i < 4; i++) {   // 海鷗：兩筆的 V，慢慢往西飄
      const T = 26000 + i * 3100, t = (now % T) / T, xx = (x1 + 4 - t * (x1 - x0 + 10)) * 16 - camx, yy = (y0 + 2 + h2(i, 0, 3914) * (y1 - y0 - 4)) * 16 - camy + Math.sin(now / 500 + i) * 6, w = ((now / 220 + i) | 0) % 2;
      vg.fillStyle = 'rgba(250,250,250,.9)'; vg.fillRect(xx, yy, 3, 1); vg.fillRect(xx + 4, yy, 3, 1); vg.fillRect(xx + 3, yy + 1 - w, 1, 1); vg.fillStyle = 'rgba(40,40,50,.5)'; vg.fillRect(xx, yy + w, 1, 1); vg.fillRect(xx + 6, yy + w, 1, 1);
    }
    if (SEASON === 2) for (let i = 0; i < 26; i++) {   // 秋天：海風吹著桂花往東飄
      const p = (now / (9000 + i * 300) + h2(i, 1, 3915)) % 1, sx = ((h2(i, 2, 3916) * VW + p * 260) % VW), sy = ((h2(i, 3, 3917) * VH + p * 90 + Math.sin(now / 700 + i) * 6) % VH);
      vg.fillStyle = i % 3 ? '#f2c840' : '#f8e08a'; vg.fillRect(sx | 0, sy | 0, 2, 1);
    }
    const s = S && S.zy;
    if (s && typeof zyXing === 'function' && zyXing()) {   // 狌狌：趴在狌狌石邊抱著酒罈，一下一下點頭
      const sx = (ZY_JAR_AT[0] + 1) * 16 - camx, sy = ZY_JAR_AT[1] * 16 - camy - (((now / 400) | 0) % 2);
      vg.drawImage(zyBeastImg('xing'), sx, sy);
    }
    if (s && typeof zyLushuHere === 'function' && zyLushuHere() && Math.abs(ZY_GLADE[0] - (x0 + x1) / 2) < 30) {   // 鹿蜀：在空地那頭低頭吃草
      const sx = (ZY_GLADE[0] - 1) * 16 - camx, sy = (ZY_GLADE[1] - 1) * 16 - camy + (((now / 700) | 0) % 2);
      vg.drawImage(zyBeastImg("lushu"), sx, sy);
    }
    return;
  }
  if (na < .2) return;
  // 夜裡：燈籠在石階上一圈紅光；鬼市開了，倉房一圈綠火
  vg.globalCompositeOperation = 'lighter';
  for (const L of LIGHTS) {
    if ((L.o !== O.ZY_LAMP && L.o !== O.ZY_BOARD) || L.x < x0 - 3 || L.x > x1 + 3 || L.y < y0 - 3 || L.y > y1 + 3) continue;
    const cx = L.x * 16 + 8 - camx, cy = L.y * 16 + 8 - camy, gr = vg.createRadialGradient(cx, cy, 0, cx, cy, 42);
    gr.addColorStop(0, `rgba(255,140,90,${.22 * na})`); gr.addColorStop(1, 'rgba(255,140,90,0)'); vg.fillStyle = gr; vg.fillRect(cx - 42, cy - 42, 84, 84);
  }
  if (typeof zyGhostOpen === 'function' && zyGhostOpen()) for (const [x, y] of [[74, 60], [82, 60], [78, 63]]) {
    const cx = x * 16 + 8 - camx, cy = y * 16 + 4 - camy, a = .25 + Math.sin(now / 300 + x) * .06, gr = vg.createRadialGradient(cx, cy, 0, cx, cy, 30);
    gr.addColorStop(0, `rgba(120,255,190,${a * na})`); gr.addColorStop(1, 'rgba(120,255,190,0)'); vg.fillStyle = gr; vg.fillRect(cx - 30, cy - 30, 60, 60);
  }
  vg.globalCompositeOperation = 'source-over';
}
