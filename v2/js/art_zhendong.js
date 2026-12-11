'use strict';
/* 第 34 批 TC 東山・鎮東城的畫：地（青石板街、屋裡的青磚、水田、營裡耙過的細砂院、石拱橋、矮石板橋、蜚走過的枯草、海邊卵石灘；
 * 草地在這張圖換成濕綠帶青苔，四季照換）、物件（經文碑、鐘架、蒲團、經閣書架、抄書案、青龍旗、柳、水車、瞭望台、淹了的矮橋、石燈籠、
 * 老井、石欄、義莊的白布幡、萬神教神龕、稗草、木牌、東山驛茶棚、路障、香爐、長廊的柱子、小漁船），
 * 五種敵人的圖、物品圖示、青龍軍的徽記；城牆換成青灰石、牆面一格一格刻著字，屋子是粉牆黑木（包 drawWall，照 art_zhenbei.js 的做法）。
 * 物件編號 3900–3949；地 240–249。雨天的水渠漣漪、石板反光、拜裂教搶神像那一路的畫面特效在 map_zhendong.js 的 zdFx。 */
Object.assign(G, { ZD_SLAB: 240, ZD_FLOOR: 241, ZD_PADDY: 242, ZD_YARD: 243, ZD_ARCH: 244, ZD_LOWBR: 245, ZD_DEAD: 246, ZD_SHORE: 247 });
Object.assign(GC, { [G.ZD_SLAB]: '#5e7470', [G.ZD_FLOOR]: '#4a5652', [G.ZD_PADDY]: '#6a9a6a', [G.ZD_YARD]: '#c8c4b0', [G.ZD_ARCH]: '#8a9690', [G.ZD_LOWBR]: '#7a8a84', [G.ZD_DEAD]: '#9a8a60', [G.ZD_SHORE]: '#b8b09a' });
Object.assign(O, { ZD_STELE: 3900, ZD_BELL: 3901, ZD_MAT: 3902, ZD_SHELF: 3903, ZD_DESK: 3904, ZD_FLAG: 3905, ZD_WILLOW: 3906, ZD_WHEEL: 3907, ZD_TOWER: 3908,
  ZD_FLOOD: 3909, ZD_LANTERN: 3910, ZD_WELL: 3911, ZD_RAIL: 3912, ZD_CLOTH: 3913, ZD_SHRINE: 3914, ZD_WEED: 3915, ZD_BOARD: 3916, ZD_TEA: 3917, ZD_BLOCK: 3918,
  ZD_CENSER: 3919, ZD_PILLAR: 3920, ZD_BOAT: 3921, ZD_DOLE: 3922, GN_ZDTEA: 3923 });
(function () {
  const d = (id, n, b, l, t, mini) => { ODEF[id] = { n, b: !!b, s: false, l: l || 0, t: t || '' }; if (mini) ODEF[id].mini = mini; };
  d(O.ZD_STELE, '經文碑', 1, 0, '', '#a8b8b4'); d(O.ZD_BELL, '鐘架', 1, 0, '木架上吊著一口青銅鐘，鐘身鑄著一圈盤龍。晨昏各撞一回。', '#6a5438');
  d(O.ZD_MAT, '蒲團', 0, 0, '草編的蒲團，一排一排擺得筆直。兵坐在上頭念經，也聽講。', '#b89a5a'); d(O.ZD_SHELF, '書架', 1, 0, '', '#6a5038');
  d(O.ZD_DESK, '抄書案', 1, 0, '', '#7a5a3a'); d(O.ZD_FLAG, '青龍旗', 1, 0, '青底的旗，鑲白邊，當中一條盤起來的龍，龍鱗用金線描。', '#2e7a78');
  d(O.ZD_WILLOW, '柳', 1, 0, '水渠邊的老柳，枝條垂到水面。', '#5a8a4a'); d(O.ZD_WHEEL, '水車', 1, 0, '木輪一圈十二個竹筒，水渠一推就轉，把水倒進田裡。', '#7a6248');
  d(O.ZD_TOWER, '瞭望台', 1, 2, '木搭的瞭望台，台頂插著一面小青龍旗。屯田的兵輪班站上去看。', '#6a5438'); d(O.ZD_FLOOD, '淹了的矮橋', 1, 0, '', '#3f86bf');
  d(O.ZD_LANTERN, '石燈籠', 1, 3, '青石鑿的燈籠，天一黑巡街的兵就點上。', '#8a9690'); d(O.ZD_WELL, '老井', 1, 0, '', '#5a6a66');
  d(O.ZD_RAIL, '石欄', 1, 0, '矮矮的青石欄，欄頭磨得發亮。', '#9aa49e'); d(O.ZD_CLOTH, '白布幡', 1, 0, '竹竿上掛著長長的白布，風一吹就獵獵地響。', '#eeeee6');
  d(O.ZD_SHRINE, '萬神神龕', 1, 2, '', '#c8a848'); d(O.ZD_WEED, '稗草', 0, 0, '', '#8aa84a');
  d(O.ZD_BOARD, '木牌', 1, 0, '', '#5a4630'); d(O.ZD_TEA, '茶棚', 1, 0, '路邊的茶棚，一張矮桌、一把長嘴銅壺、兩條板凳。', '#8a6a48');
  d(O.ZD_BLOCK, '路障', 1, 0, '', '#2e7a78'); d(O.ZD_CENSER, '香爐', 1, 1.5, '三足銅香爐，香灰積得半滿，一縷青煙。', '#8a7a4a');
  d(O.ZD_PILLAR, '長廊的柱子', 1, 0, '漆成黑色的木柱，一根一根排過去。柱子之間掛著寫了字的木牌。', '#3a3a34'); d(O.ZD_BOAT, '小漁船', 1, 0, '無皋村的小漁船，船底抹著桐油，網晾在船幫上。', '#7a5a3a');
  d(O.ZD_DOLE, '施粥桌', 1, 0, '', '#8a6a48'); d(O.GN_ZDTEA, '東山茶樹', 1);
})();

/* ---------- 地 ---------- */
const ZDG = { slab: ['#4e605c', '#566a66', '#5e7470', '#687e7a'], floor: ['#3e4a46', '#44504c', '#4a5652', '#525e5a'], yard: ['#b4b09c', '#bcb8a4', '#c4c0ac', '#ccc8b4'],
  arch: ['#7a8680', '#848e88', '#8e9892', '#98a29c'], shore: ['#a8a08a', '#b0a892', '#b8b09a', '#c4bca6'], dead: ['#8a7a52', '#968658', '#a29262', '#ae9e6c'] };
// 各季的草：春嫩綠、夏濃綠、秋黃綠、冬灰綠（東山不怎麼下雪）
const ZD_GRASS = [['#4a8a4a', '#559a52', '#62a85a', '#78b86a'], ['#2e6a3e', '#367644', '#3e824c', '#4a9056'], ['#6a7a3a', '#7a8640', '#8a9248', '#9a9a52'], ['#4e5e50', '#566656', '#5e6e5c', '#687662']];
const ZD_PAD = [['#7aa0a8', '#86aab0', '#5e8a5a', '#6e9a62'], ['#3e7a3e', '#4a8a44', '#56984a', '#62a452'], ['#b8982e', '#c8a83a', '#d4b448', '#a88a2a'], ['#7a8a8e', '#86949a', '#8a7a52', '#6a6a5a']];
function zdGround(g) {
  const W = MW * 16, H = MH * 16, img = g.getImageData(0, 0, W, H), dd = img.data, cache = {};
  const col = (h) => cache[h] || (cache[h] = rgb(h));
  const put = (o, c) => { dd[o] = c[0]; dd[o + 1] = c[1]; dd[o + 2] = c[2]; dd[o + 3] = 255; };
  const own = (t) => (t >= G.ZD_SLAB && t <= G.ZD_SHORE) || t === G.GRASS || t === G.DGRASS || t === G.DEEP;
  const gr = ZD_GRASS[SEASON], pd = ZD_PAD[SEASON];
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
    const tx = px >> 4, ty = py >> 4, t = GR[K(tx, ty)]; if (!own(t)) continue;
    const o = (py * W + px) * 4, n = vnoise(px / 7, py / 7, 3901) * .6 + h2(px, py, 3902) * .4, i = px & 15, j = py & 15, q = n < .3 ? 0 : n < .55 ? 1 : n < .8 ? 2 : 3;
    if (t === G.GRASS || t === G.DGRASS) {   // 濕綠的草，石頭上青苔
      let c = gr[t === G.DGRASS ? Math.max(0, q - 1) : q];
      if (h2(px >> 1, py >> 1, 3903) > .985) c = SEASON === 0 ? '#e8d870' : SEASON === 2 ? '#c87a3a' : '#2a5a3a';
      if (vnoise(px / 20, py / 20, 3904) > .72 && h2(px, py, 3905) > .6) c = '#3a6a4a';
      put(o, col(c)); continue;
    }
    if (t === G.ZD_SLAB) {   // 青石板：長方的石板錯縫，縫裡長著青苔
      const row = py >> 3, off = (row % 2) * 8, seam = (j % 8 === 0) || ((px + off) % 16 === 0);
      let c = ZDG.slab[q]; if (seam) c = h2(px >> 2, py >> 2, 3906) < .35 ? '#3e6a46' : '#3a4a46';
      if (!seam && h2(px >> 1, py >> 1, 3907) > .99) c = '#7a908a';
      put(o, col(c)); continue;
    }
    if (t === G.ZD_FLOOR) { let c = ZDG.floor[q]; if (i === 0 || j === 0 || (j === 8 && (i + (ty % 2) * 8) % 16 < 8)) c = '#323c38'; put(o, col(c)); continue; }   // 屋裡：方青磚
    if (t === G.ZD_YARD) {   // 營裡的細砂院：耙出一道道橫紋
      let c = ZDG.yard[q]; if (j % 4 === 1) c = '#a8a490'; if (h2(px >> 1, py >> 1, 3908) > .985) c = '#8a8674'; put(o, col(c)); continue;
    }
    if (t === G.ZD_PADDY) {   // 水田：春水汪汪插秧、夏綠、秋黃、冬剩稻茬
      const row = j % 4; let c = pd[row < 2 ? (n < .5 ? 0 : 1) : (n < .5 ? 2 : 3)];
      if (SEASON === 0 && row >= 2 && (i % 4) !== 1) c = pd[n < .5 ? 0 : 1];
      const pdN = (dx, dy) => GR[K(clamp(tx + dx, 0, MW - 1), clamp(ty + dy, 0, MH - 1))] === G.ZD_PADDY;   // 田埂只圍在一塊田的四邊（每四格一塊），不是每一格都畫成磚縫
      const bund = (i <= 1 && (tx % 4 === 0 || !pdN(-1, 0))) || (i >= 14 && !pdN(1, 0)) || (j <= 1 && (ty % 4 === 0 || !pdN(0, -1))) || (j >= 14 && !pdN(0, 1));
      if (bund) c = (i === 1 || j === 1 || i === 14 || j === 14) ? (SEASON === 3 ? '#4a4434' : '#4a5a30') : (SEASON === 3 ? '#6a6250' : '#6e7e48');
      put(o, col(c)); continue;
    }
    if (t === G.ZD_ARCH) {   // 石拱橋：橫鋪的條石，兩邊石欄
      let c = ZDG.arch[q]; if (j % 4 === 0) c = '#6a7470'; if (i <= 1 || i >= 14) c = '#b4bcb6'; if (i === 2 || i === 13) c = '#4a5450'; put(o, col(c)); continue;
    }
    if (t === G.ZD_LOWBR) {   // 矮石板橋：貼著水面，邊上長青苔
      let c = ZDG.arch[Math.max(0, q - 1)]; if (j % 5 === 0) c = '#5a6662'; if (i === 0 || i === 15) c = '#3e6a46'; put(o, col(c)); continue;
    }
    if (t === G.ZD_DEAD) { let c = ZDG.dead[q]; if (h2(px >> 1, py, 3909) > .9) c = '#6a5a3a'; if (h2(px, py, 3910) > .993) c = '#e8e0c8'; put(o, col(c)); continue; }   // 蜚走過：草全枯了，地上偶爾一根白骨
    if (t === G.DEEP) { const w = vnoise(px / 11, py / 4, 3913); let c = ['#1a4468', '#1e4e76', '#235a86', '#2a6694'][q]; if (w > .7 && (py + (px >> 3)) % 6 === 0) c = w > .8 ? '#d8e8f0' : '#5a8ab0'; put(o, col(c)); continue; }   // 東海：深藍，一道道白浪
    if (t === G.ZD_SHORE) { let c = ZDG.shore[q]; if (h2(px >> 1, py >> 1, 3911) > .9) c = h2(px, py, 3912) > .5 ? '#8a9690' : '#d8d0bc'; put(o, col(c)); }   // 卵石灘
  }
  g.putImageData(img, 0, 0);
  // 水渠：城裡的渠兩岸砌青石（一格寬的石沿）
  for (let ty = 0; ty < MH; ty++) for (let tx = 0; tx < MW; tx++) {
    if (GR[K(tx, ty)] !== G.WATER || !inTown(tx, ty)) continue; const px = tx * 16, py = ty * 16;
    const dry = (dx, dy) => { const x = tx + dx, y = ty + dy; return inb(x, y) && GR[K(x, y)] !== G.WATER && GR[K(x, y)] !== G.ZD_ARCH && GR[K(x, y)] !== G.ZD_LOWBR; };
    if (dry(0, -1)) { R(g, '#8a9690', px, py, 16, 3); R(g, '#5a6662', px, py + 3, 16, 1); }
    if (dry(0, 1)) { R(g, '#2a4a5a', px, py + 12, 16, 1); R(g, '#8a9690', px, py + 13, 16, 3); }
    if (dry(-1, 0)) { R(g, '#8a9690', px, py, 3, 16); }
    if (dry(1, 0)) { R(g, '#8a9690', px + 13, py, 3, 16); }
  }
}

/* ---------- 城牆、屋子：青灰石城牆刻滿字；營與經閣是灰綠石；民房粉牆黑木 ---------- */
const ZD_WALLS = { [O.WALL_S]: { top: '#4a5652', top2: '#5e6a66', top3: '#3a4442', face: '#7a8682', face2: '#5e6a66' },
  [O.WALL_T]: { top: '#3e4a48', top2: '#52605c', top3: '#2e3836', face: '#6a7874', face2: '#4e5c58', kind: 'tower' },
  [O.WALL_H]: { top: '#2e3634', top2: '#46504c', top3: '#222826', face: '#e0e2da', face2: '#c8ccc2', beam: '#34403c', kind: 'tile', tile: '#3a4644' } };
{ const dw = drawWall; drawWall = function (g, type, sx, sy, tx, ty, southWall, win) {
  const base = type === O.WIN_S ? O.WALL_S : type === O.WIN_H ? O.WALL_H : type;
  if (CUR_MAP !== 'zhendong' || !ZD_WALLS[base]) return dw(g, type, sx, sy, tx, ty, southWall, win);
  const P0 = WALLPAL[base]; WALLPAL[base] = ZD_WALLS[base];
  try { dw(g, type, sx, sy, tx, ty, southWall, win); } finally { WALLPAL[base] = P0; }
  // 牆頂一排青瓦
  R(g, '#2e4a46', sx, sy - 8, 16, 2); for (let x = 0; x < 16; x += 4) { R(g, '#3e5e58', sx + x, sy - 9, 3, 2); R(g, '#1e3430', sx + x + 3, sy - 8, 1, 2); }
  if (southWall || base !== O.WALL_T) return;
  // 城牆面：一格一格的刻字（遠看是紋理，站近按 F 讀碑）
  for (let y = 2; y < 14; y += 3) for (let x = 2; x < 15; x += 3) if (h2(tx * 16 + x, ty * 16 + y, 3920) < .78) { R(g, '#a8b8b4', sx + x, sy + y, 2, 2); R(g, '#4e5c58', sx + x + 1, sy + y + 1, 1, 1); }
}; }

/* ---------- 物件 ---------- */
const ZD_EMB = [   // 青龍徽記：青底，一條盤起來的龍（金頭、綠身），白邊
  '.wwwwwwwwwwwwww.', 'wttttttttttttttw', 'wttttttyyytttttw', 'wtttttyGkGyttttw', 'wttttttyGGGytttw', 'wtttGGGttyGGyttw', 'wttGyyGGttGGtttw', 'wtGyttyGGGGytttw',
  'wtGyttttyyyttttw', 'wttGGtttttttGttw', 'wttyGGGtttGGyttw', 'wttttyGGGGGytttw', 'wttttttyyyytGttw', 'wtttttttttttyGtw', 'wttttttttttttttw', '.wwwwwwwwwwwwww.'];
const ZD_EMB_PAL = { w: '#e8eee8', t: '#1e5a58', y: '#d8b040', G: '#5ab88a', k: '#1a1a1a' };
function buildZhendongSprites() {
  const sh = (g, x, y, w) => { R(g, 'rgba(20,40,40,.2)', x + 1, y, w - 2, 1); R(g, 'rgba(20,40,40,.26)', x, y + 1, w, 1); };
  const emb = (g, x, y, s) => { for (let r = 0; r < 16; r += s) for (let c = 0; c < 16; c += s) { const ch = ZD_EMB[r][c]; if (ch !== '.') R(g, ZD_EMB_PAL[ch], x + c / s, y + r / s, 1, 1); } };
  const leaf = [['#3a6a2a', '#5a9a3a', '#7ab84a', '#a8d870'], ['#1e4a2a', '#2e6a36', '#3e8240', '#5a9a4a'], ['#6a6a20', '#9a9a2a', '#c8b83a', '#e0c848'], ['#5a4a3a', '#6a5a44', '#7a6a50', '#8a7a5a']][SEASON];
  // 經文碑：青石碑身，一格一格的淺色刻字，碑頭圓角、碑座
  defObj(O.ZD_STELE, 16, 30, 1, 1, (g) => {
    sh(g, 1, 27, 14); R(g, OUT, 1, 22, 14, 7); R(g, '#6a7874', 2, 23, 12, 5); R(g, '#8a9894', 2, 23, 12, 1);
    R(g, OUT, 2, 2, 12, 21); R(g, '#5e6e6a', 3, 3, 10, 19); R(g, '#7a8a86', 3, 3, 10, 1); R(g, OUT, 3, 1, 10, 2); R(g, '#7a8a86', 4, 1, 8, 1);
    for (let y = 5; y < 21; y += 2) for (let x = 4; x < 12; x += 2) if (h2(x, y, 3921) < .85) R(g, '#c8d4d0', x, y, 1, 1);
    R(g, '#3e4c48', 12, 4, 1, 18);
  });
  // 鐘架：兩根柱子一根橫樑，吊一口青銅鐘
  defObj(O.ZD_BELL, 32, 40, 1, 2, (g, v, f) => {
    R(g, 'rgba(20,40,40,.22)', 2, 37, 28, 3);
    for (const x of [3, 26]) { R(g, OUT, x, 4, 4, 34); R(g, '#5a4430', x + 1, 5, 2, 32); R(g, '#7a5e40', x + 1, 5, 1, 32); }
    R(g, OUT, 1, 3, 30, 5); R(g, '#6a5038', 2, 4, 28, 3); R(g, '#8a6a48', 2, 4, 28, 1); R(g, '#2e4a46', 0, 1, 32, 2);
    R(g, '#3a3020', 15, 8, 2, 4);
    const sw = f ? 1 : 0;
    R(g, OUT, 9 + sw, 11, 14, 20); R(g, '#3a6a5a', 10 + sw, 12, 12, 18); R(g, '#4e8a72', 10 + sw, 12, 4, 18); R(g, '#2a4a42', 19 + sw, 12, 3, 18);
    R(g, OUT, 8 + sw, 29, 16, 3); R(g, '#4e8a72', 9 + sw, 29, 14, 2);
    for (let y = 16; y < 27; y += 5) R(g, '#c8a840', 11 + sw, y, 10, 1);
    R(g, '#c8a840', 14 + sw, 20, 4, 3);
  });
  OBJSPR[O.ZD_BELL].ox = 0;
  // 蒲團
  defObj(O.ZD_MAT, 16, 12, 1, 1, (g) => { blob(g, 8, 7, 6, 4, 3922, ['#6a5428', '#c8aa6a', '#b89a5a', '#9a7e44']); for (let a = 0; a < 3; a++) R(g, '#8a6e3a', 4 + a * 3, 6, 2, 1); });
  // 書架：一格一格的書卷、書函
  defObj(O.ZD_SHELF, 16, 28, 2, 1, (g, v) => {
    sh(g, 1, 25, 14); R(g, OUT, 1, 2, 14, 24); R(g, '#5a4430', 2, 3, 12, 22);
    for (let r = 0; r < 4; r++) { const y = 4 + r * 5; R(g, '#3a2c20', 2, y + 4, 12, 1);
      for (let x = 3; x < 13; x += 2) { const k = h2(x, r + v * 7, 3923); R(g, k < .4 ? '#e8dcc0' : k < .7 ? '#c8b080' : k < .85 ? '#2e5a58' : '#8a3a2a', x, y, 2, 4); if (k < .4) R(g, '#8a6a40', x, y + 1, 2, 1); } }
  });
  // 抄書案：矮案，一疊紙、硯、筆架
  defObj(O.ZD_DESK, 16, 18, 1, 1, (g) => {
    sh(g, 1, 15, 14); R(g, OUT, 1, 6, 14, 8); R(g, '#7a5a3a', 2, 7, 12, 6); R(g, '#9a7a52', 2, 7, 12, 1); for (const x of [2, 12]) R(g, OUT, x, 13, 2, 3);
    R(g, '#f0eadc', 3, 4, 6, 5); R(g, '#3a3a40', 4, 5, 4, 1); R(g, '#3a3a40', 4, 7, 3, 1); R(g, '#1a1a1e', 10, 5, 3, 2); R(g, '#c8a840', 11, 2, 1, 4);
  });
  // 青龍旗：青底白邊，盤龍；兩格交替飄
  defObj(O.ZD_FLAG, 16, 34, 1, 2, (g, v, f) => {
    sh(g, 2, 32, 8); R(g, OUT, 2, 2, 3, 31); R(g, '#5a4a3a', 3, 3, 1, 29); R(g, '#d8b040', 2, 1, 3, 2);
    for (let x = 0; x < 12; x++) { const dy = Math.round(Math.sin(x * .5 + f * 1.6) * 1.2); R(g, OUT, 4 + x, 3 + dy, 1, 13); R(g, x === 11 ? '#e8eee8' : '#1e5a58', 4 + x, 4 + dy, 1, 11); R(g, '#e8eee8', 4 + x, 4 + dy, 1, 1); R(g, '#e8eee8', 4 + x, 14 + dy, 1, 1); }
    for (let i = 0; i < 9; i++) { const a = i * .8, x = 10 + Math.round(Math.cos(a) * (3 - i * .25)), y = 9 + Math.round(Math.sin(a) * (3 - i * .25)) + Math.round(Math.sin(x * .5 + f * 1.6) * 1.2); R(g, i < 2 ? '#d8b040' : '#5ab88a', x, y, 1, 1); }
  });
  // 柳：枝條垂下來；冬天只剩細枝
  defObj(O.ZD_WILLOW, 28, 40, 2, 2, (g, v, f) => {
    R(g, 'rgba(20,40,40,.22)', 5, 36, 18, 4);
    R(g, OUT, 12, 18, 5, 21); R(g, '#5a4430', 13, 19, 3, 20); R(g, '#7a5e40', 13, 19, 1, 20); R(g, OUT, 9, 14, 3, 6); R(g, OUT, 17, 13, 3, 6);
    blob(g, 14, 12, 11, 9, 3924 + v, SEASON === 3 ? ['rgba(0,0,0,0)', '#6a5a44', '#5a4a3a', '#7a6a50'] : [OUT, leaf[0], leaf[1], leaf[2]], SEASON !== 3);
    for (let i = 0; i < 9; i++) { const x = 4 + i * 2.6 + v, len = 10 + (h2(i, v, 3925) * 14 | 0), sw = f ? (i % 2 ? 1 : 0) : 0;
      for (let y = 0; y < len; y++) R(g, SEASON === 3 ? '#6a5a44' : y % 3 ? leaf[1] : leaf[3], Math.round(x + sw * (y / len)), 14 + y, 1, 1); }
  });
  OBJSPR[O.ZD_WILLOW].oy = -24;
  // 水車：大木輪、竹筒；兩格交替轉
  defObj(O.ZD_WHEEL, 32, 34, 1, 2, (g, v, f) => {
    for (const x of [3, 26]) { R(g, OUT, x, 14, 3, 20); R(g, '#5a4430', x + 1, 15, 1, 18); }
    for (let a = 0; a < 12; a++) { const t = a / 12 * Math.PI * 2 + f * Math.PI / 12; for (let r = 2; r < 13; r++) R(g, '#6a5038', 16 + Math.round(Math.cos(t) * r), 17 + Math.round(Math.sin(t) * r), 1, 1);
      const bx = 16 + Math.round(Math.cos(t) * 13), by = 17 + Math.round(Math.sin(t) * 13); R(g, OUT, bx - 1, by - 1, 3, 3); R(g, '#8aa84a', bx, by, 1, 1); }
    for (let a = 0; a < 48; a++) { const t = a / 48 * Math.PI * 2; R(g, '#7a6248', 16 + Math.round(Math.cos(t) * 11), 17 + Math.round(Math.sin(t) * 11), 1, 1); }
    R(g, OUT, 14, 15, 5, 5); R(g, '#3a2c20', 15, 16, 3, 3);
    R(g, 'rgba(200,230,240,.7)', 22 + f, 6, 2, 4);
  });
  OBJSPR[O.ZD_WHEEL].ox = 0;
  // 瞭望台：四根木腳、台面、小旗、梯子
  defObj(O.ZD_TOWER, 16, 46, 1, 2, (g, v, f) => {
    sh(g, 0, 43, 16); for (const x of [1, 13]) { R(g, OUT, x, 14, 2, 31); R(g, '#6a5038', x, 15, 1, 29); }
    for (let y = 20; y < 44; y += 8) { for (let i = 0; i < 12; i++) R(g, '#5a4430', 2 + i, y + Math.round(i * .5) % 2, 1, 1); }
    for (let y = 18; y < 44; y += 3) R(g, '#8a6a48', 6, y, 4, 1); R(g, '#5a4430', 6, 16, 1, 28); R(g, '#5a4430', 9, 16, 1, 28);
    R(g, OUT, 0, 10, 16, 5); R(g, '#7a5e40', 1, 11, 14, 3); R(g, '#9a7a52', 1, 11, 14, 1); for (const x of [0, 15]) R(g, OUT, x, 6, 1, 5); R(g, '#7a5e40', 0, 6, 16, 1);
    R(g, OUT, 12, 0, 1, 7); for (let x = 0; x < 4; x++) R(g, '#1e5a58', 13 + x, 1 + Math.round(Math.sin(x + f * 2)), 1, 3);
  });
  OBJSPR[O.ZD_TOWER].oy = -30;
  // 淹了的矮橋：渾水漫過石板，只看得見兩邊的青苔石沿
  defObj(O.ZD_FLOOD, 16, 16, 1, 2, (g, v, f) => {
    R(g, '#4a7a84', 0, 0, 16, 16); R(g, '#5a8a92', 0, 4 + f, 16, 2); R(g, '#3a6a74', 0, 10 - f, 16, 2);
    R(g, '#3e6a46', 0, 0, 1, 16); R(g, '#3e6a46', 15, 0, 1, 16); R(g, '#c8dce0', 3 + f * 4, 7, 4, 1); R(g, '#c8dce0', 10 - f * 3, 12, 3, 1);
  });
  // 石燈籠
  defObj(O.ZD_LANTERN, 16, 26, 1, 2, (g, v, f) => {
    sh(g, 3, 23, 10); R(g, OUT, 5, 16, 6, 8); R(g, '#7a8682', 6, 17, 4, 6); R(g, OUT, 3, 13, 10, 4); R(g, '#8a9690', 4, 14, 8, 2);
    R(g, OUT, 4, 6, 8, 8); R(g, '#7a8682', 5, 7, 6, 6); R(g, '#f2c060', 6, 8 + f, 4, 3); R(g, OUT, 2, 3, 12, 4); R(g, '#5e6a66', 3, 4, 10, 2); R(g, '#3e5e58', 5, 1, 6, 3);
  });
  // 老井：青石井欄、轆轤、木桶
  defObj(O.ZD_WELL, 16, 24, 1, 1, (g) => {
    sh(g, 1, 21, 14); blob(g, 8, 16, 7, 5, 3926, [OUT, '#7a8682', '#9aa49e', '#5e6a66']); blob(g, 8, 16, 4.4, 3, 3927, ['#0e1e22', '#14282c', '#1a3236', '#203c40']); R(g, '#3e6a46', 3, 19, 3, 1);
    for (const x of [2, 13]) { R(g, OUT, x, 2, 2, 14); R(g, '#6a5038', x, 3, 1, 12); } R(g, OUT, 2, 3, 13, 3); R(g, '#8a6a48', 3, 4, 11, 1);
    R(g, '#c8c0b0', 8, 6, 1, 6); R(g, OUT, 6, 10, 5, 4); R(g, '#6a5038', 7, 11, 3, 2);
  });
  // 石欄：0 橫、1 直、2 轉角
  defObj(O.ZD_RAIL, 16, 16, 3, 1, (g, v) => {
    const post = (x, y) => { R(g, OUT, x, y, 4, 8); R(g, '#9aa49e', x + 1, y + 1, 2, 6); R(g, '#c4ccc6', x + 1, y + 1, 2, 1); };
    if (v === 0) { R(g, OUT, 0, 7, 16, 4); R(g, '#9aa49e', 0, 8, 16, 2); R(g, '#c4ccc6', 0, 8, 16, 1); post(6, 5); }
    else if (v === 1) { R(g, OUT, 6, 0, 4, 16); R(g, '#9aa49e', 7, 0, 2, 16); R(g, '#c4ccc6', 7, 0, 1, 16); post(6, 6); }
    else post(6, 5);
  });
  // 白布幡：竹竿上的長白布，兩格交替飄
  defObj(O.ZD_CLOTH, 16, 36, 1, 2, (g, v, f) => {
    sh(g, 2, 34, 6); R(g, OUT, 2, 1, 2, 34); R(g, '#a8a060', 2, 2, 1, 32);
    for (let y = 0; y < 22; y++) { const dx = Math.round(Math.sin(y * .4 + f * 2.2) * 2), w = 6 - Math.floor(y / 8); R(g, OUT, 4 + dx, 3 + y, w + 1, 1); R(g, y % 6 ? '#f4f4ec' : '#d8d8cc', 4 + dx, 3 + y, w, 1); }
  });
  // 萬神教神龕：小木龕，一排小神像、一碗米、兩根香
  defObj(O.ZD_SHRINE, 16, 26, 1, 2, (g, v, f) => {
    sh(g, 1, 23, 14); R(g, OUT, 1, 6, 14, 18); R(g, '#7a5a3a', 2, 7, 12, 16); R(g, '#3a2a1e', 3, 8, 10, 9);
    for (let i = 0; i < 4; i++) { R(g, ['#c8a848', '#2e7a78', '#a83a2a', '#e8e0c8'][i], 4 + i * 2, 12, 1, 4); R(g, '#e0c890', 4 + i * 2, 11, 1, 1); }
    R(g, '#e8dcb8', 4, 18, 8, 1); R(g, OUT, 5, 19, 6, 3); R(g, '#e8e0d0', 6, 19, 4, 2);
    for (const x of [3, 12]) { R(g, '#8a3a2a', x, 1, 1, 6); R(g, 'rgba(220,220,220,.6)', x + (f ? 1 : -1), 0, 1, 2); }
  });
  // 稗草：水田裡比稻高一截的雜草（拔掉）
  defObj(O.ZD_WEED, 16, 16, 1, 2, (g, v, f) => {
    for (let i = 0; i < 5; i++) { const x = 4 + i * 2, h = 9 + (i % 3) * 2; for (let y = 0; y < h; y++) R(g, y < 3 ? '#a8b84a' : '#6a8a3a', x + (y < 4 && f ? 1 : 0), 15 - y, 1, 1); }
    R(g, '#c8c070', 6, 2, 2, 3); R(g, '#c8c070', 10, 4, 2, 3);
  });
  // 木牌：兩根腳、一塊黑漆木板、白字、角上一條青龍
  defObj(O.ZD_BOARD, 16, 26, 1, 1, (g) => {
    sh(g, 2, 23, 12); for (const x of [3, 11]) { R(g, OUT, x, 8, 2, 16); R(g, '#5a4430', x, 9, 1, 14); }
    R(g, OUT, 0, 2, 16, 13); R(g, '#2a2a26', 1, 3, 14, 11); for (let y = 5; y < 13; y += 2) R(g, '#d8d8cc', 3, y, 8 - (y % 4), 1); R(g, '#2e7a78', 11, 10, 3, 3); R(g, '#d8b040', 12, 11, 1, 1);
  });
  // 茶棚：矮桌、長嘴銅壺、板凳、一面「茶」字小旗
  defObj(O.ZD_TEA, 32, 32, 1, 2, (g, v, f) => {
    R(g, 'rgba(20,40,40,.2)', 2, 29, 28, 3);
    R(g, OUT, 25, 0, 2, 30); R(g, '#8a7a4a', 25, 1, 1, 28); for (let x = 0; x < 5; x++) R(g, '#e8e0c8', 27 + x, 2 + Math.round(Math.sin(x + f * 2)), 1, 6); R(g, '#2e5a58', 28, 4 + f, 2, 2);
    R(g, OUT, 4, 16, 18, 6); R(g, '#8a6a48', 5, 17, 16, 4); R(g, '#a8845a', 5, 17, 16, 1); for (const x of [5, 19]) R(g, OUT, x, 22, 2, 5);
    R(g, OUT, 2, 26, 22, 3); R(g, '#6a5038', 3, 27, 20, 1);
    R(g, OUT, 8, 11, 6, 6); R(g, '#b8863a', 9, 12, 4, 4); R(g, '#d8a84a', 9, 12, 2, 1); R(g, '#b8863a', 13, 12, 3, 1); R(g, OUT, 10, 10, 2, 1);
    for (const x of [16, 18]) { R(g, OUT, x, 14, 2, 3); R(g, '#e8e0d0', x, 14, 2, 2); }
    R(g, 'rgba(240,240,240,.5)', 10 + f, 6, 2, 4);
  });
  OBJSPR[O.ZD_TEA].ox = 0;
  // 路障：拒馬、青龍小旗
  defObj(O.ZD_BLOCK, 32, 24, 1, 1, (g) => {
    R(g, 'rgba(20,40,40,.2)', 1, 21, 30, 3);
    for (let i = 0; i < 4; i++) { const x = 3 + i * 7; for (let y = 0; y < 16; y++) { R(g, '#6a5038', x + Math.round(y * .4), 5 + y, 2, 1); R(g, '#6a5038', x + 6 - Math.round(y * .4), 5 + y, 2, 1); } R(g, '#d8c8a0', x, 4, 2, 1); }
    R(g, OUT, 0, 12, 32, 3); R(g, '#7a5e40', 0, 13, 32, 1); R(g, OUT, 28, 0, 1, 13); R(g, '#1e5a58', 29, 1, 3, 4);
  });
  OBJSPR[O.ZD_BLOCK].ox = 0;
  // 香爐：三足銅爐，一縷青煙
  defObj(O.ZD_CENSER, 16, 22, 1, 2, (g, v, f) => {
    sh(g, 2, 19, 12); for (const x of [4, 7, 11]) R(g, OUT, x, 16, 2, 4); R(g, OUT, 2, 10, 12, 7); R(g, '#8a7a4a', 3, 11, 10, 5); R(g, '#a8985a', 3, 11, 10, 1); R(g, '#c8c0a8', 4, 10, 8, 1);
    for (const x of [6, 9]) R(g, '#a83a2a', x, 5, 1, 5); R(g, 'rgba(220,226,230,.55)', 6 + f, 0, 2, 5); R(g, 'rgba(220,226,230,.4)', 9 - f, 1, 2, 4);
  });
  // 長廊的柱子：黑木柱、青石柱礎、柱上一塊木牌
  defObj(O.ZD_PILLAR, 16, 34, 1, 1, (g) => {
    sh(g, 3, 31, 10); R(g, OUT, 3, 27, 10, 5); R(g, '#8a9690', 4, 28, 8, 3); R(g, OUT, 5, 0, 6, 28); R(g, '#2e2e2a', 6, 1, 4, 27); R(g, '#4a4a42', 6, 1, 1, 27);
    R(g, OUT, 4, 8, 8, 12); R(g, '#c8b890', 5, 9, 6, 10); for (let y = 10; y < 18; y += 2) R(g, '#3a3a34', 7, y, 2, 1);
  });
  // 小漁船：兩格寬，網晾在船幫上
  defObj(O.ZD_BOAT, 32, 16, 1, 2, (g, v, f) => {
    R(g, 'rgba(10,30,40,.3)', 2, 12, 28, 3);
    for (let x = 1; x < 31; x++) { const d = Math.round(Math.abs(x - 16) * .18); R(g, OUT, x, 4 + d - f, 1, 10 - d * 2); R(g, x % 5 ? '#7a5a3a' : '#5a4028', x, 5 + d - f, 1, 8 - d * 2); }
    R(g, '#3a2c20', 5, 7 - f, 22, 3); for (let x = 8; x < 22; x += 2) R(g, '#c8c0a0', x, 4 - f, 1, 4);
  });
  OBJSPR[O.ZD_BOAT].ox = 0;
  // 施粥桌：兩格寬的長桌、一口大鍋、一摞碗
  defObj(O.ZD_DOLE, 32, 22, 1, 2, (g, v, f) => {
    R(g, 'rgba(20,40,40,.2)', 1, 19, 30, 3); R(g, OUT, 1, 9, 30, 8); R(g, '#8a6a48', 2, 10, 28, 6); R(g, '#a8845a', 2, 10, 28, 1); for (const x of [2, 27]) R(g, OUT, x, 17, 2, 4);
    blob(g, 9, 8, 6, 4, 3928, [OUT, '#3a3a40', '#4a4a52', '#5a5a64']); R(g, '#e8e0c8', 5, 6, 8, 2); R(g, 'rgba(240,240,240,.5)', 7 + f, 0, 2, 5);
    for (let i = 0; i < 3; i++) { R(g, OUT, 19, 7 - i * 2, 7, 2); R(g, '#e8e0d0', 20, 7 - i * 2, 5, 1); }
  });
  OBJSPR[O.ZD_DOLE].ox = 0;
  // 東山茶樹（採集點）：一叢矮茶，枝頭一點嫩芽；採過只剩老葉
  defObj(O.GN_ZDTEA, 16, 18, 2, 1, (g, v) => {
    sh(g, 2, 15, 12); blob(g, 8, 10, 7, 6, 3929, [OUT, '#2e5a2e', '#3e7a3a', '#4e8a44'], 1);
    if (!v) for (const [a, b] of [[4, 5], [9, 4], [12, 8], [6, 9]]) { R(g, '#a8d870', a, b, 2, 1); R(g, '#c8e890', a, b - 1, 1, 1); }
  });
}
{ const BR0 = buildRoadSprites; buildRoadSprites = function () { BR0(); buildZhendongSprites(); }; }

/* ---------- 敵人（借瘴澤的 zz 路子：名字帶 zd_ 的獸由這裡畫） ---------- */
// 蜚：狀如牛而白首，一目而蛇尾；軨軨：狀如牛而虎文；峳峳：狀如馬而羊目、四角、牛尾
const ZD_SPR = {
  fei: [[
    '.oo.............',
    'oWWo..oo........',
    'oWWWooWWo.......',
    'oWkEkWWWWo......',
    'oWWWWWWWWoooooo.',
    '.oWmmWWbbbbbbbbo',
    '..oWWbbbbbbbbbbo',
    '...obbbbbbbbbbbo',
    '...obBbbbbbbBbbo',
    '...obbbbbbbbbbsso',
    '....ohho.ohho..os',
    '....ohho.ohho..os',
    '....ohho.ohho.os.',
    '....oHHo.oHHo.s..',
    '....ooo..ooo.....',
    '................'], [
    '.oo.............',
    'oWWo..oo........',
    'oWWWooWWo.......',
    'oWkEkWWWWo......',
    'oWWWWWWWWoooooo.',
    '.oWmMWWbbbbbbbbo',
    '..oWWbbbbbbbbbbo',
    '...obbbbbbbbbbbo',
    '...obBbbbbbbBbbo',
    '...obbbbbbbbbbbso',
    '....ohho.ohho..s.',
    '....ohho..ohho.s.',
    '....ohho..ohhoos.',
    '....oHHo..oHHo.s.',
    '....ooo...ooo..s.',
    '................']],
  ling: [[
    '................',
    '.oo.........oo..',
    '.oho.......oho..',
    '..oYYoooooYYo...',
    '..oYkYYYYkYYo...',
    '..oYYYYYYYYYo...',
    '...oYmmmmYYoooo.',
    '.ooYYKYYKYYKYYYo',
    'oYYKYYKYYKYYKYYo',
    'oYKYYKYYKYYKYYYo',
    'oyyyyyyyyyyyyyyo',
    '.ohhoohhoohhoho.',
    '.ohhoohhoohhoho.',
    '.oHHo.oHHooHHo..',
    '.ooo..ooo.ooo...',
    '................'], [
    '................',
    '.oo.........oo..',
    '.oho.......oho..',
    '..oYYoooooYYo...',
    '..oYkYYYYkYYo...',
    '..oYYYYYYYYYo...',
    '...oYmMMmYYoooo.',
    '.ooYYKYYKYYKYYYo',
    'oYYKYYKYYKYYKYYo',
    'oYKYYKYYKYYKYYYo',
    'oyyyyyyyyyyyyyyo',
    '.ohhoohho.ohhoo.',
    '.ohho.ohho.ohho.',
    '.oHHo.oHHo.oHHo.',
    '.ooo..ooo..ooo..',
    '................']],
  you: [[
    '.o.o.o.o........',
    '.hohohoh........',
    '..ohhhho........',
    '..oaaaaao.......',
    '..oaYkaaao......',
    '..oaaaaaaao.....',
    '...oamaaaaoooooo',
    '....oaaaaaaaaaaso',
    '....oaaaaaaaaaaos',
    '....oaAaaaaaAao.s',
    '....oaaaaaaaaao.s',
    '....oao.oao.oao.',
    '....oao.oao.oao.',
    '....ooo.ooo.ooo.',
    '................',
    '................'], [
    '.o.o.o.o........',
    '.hohohoh........',
    '..ohhhho........',
    '..oaaaaao.......',
    '..oaYkaaao......',
    '..oaaaaaaao.....',
    '...oamaaaaoooooo',
    '....oaaaaaaaaaaso',
    '....oaaaaaaaaaaos',
    '....oaAaaaaaAao.s',
    '....oaaaaaaaaao.s',
    '...oao..oao.oao.',
    '..oao...oao..oao',
    '..ooo...ooo..ooo',
    '................',
    '................']]
};
const ZD_PAL = {
  fei: { o: OUT, W: '#f0eee6', k: '#1a1a1a', E: '#c83a2a', m: '#6a3a32', M: '#2a1414', b: '#5a4a44', B: '#3a2e2a', h: '#4a3a34', H: '#2a2420', s: '#6a8a4a' },
  ling: { o: OUT, Y: '#d89a3a', y: '#a8702a', K: '#2a1e14', k: '#1a1a1a', h: '#8a5a2a', H: '#2a2420', m: '#8a3a32', M: '#2a1414' },
  you: { o: OUT, a: '#8a6a4a', A: '#6a4e34', Y: '#e8d870', k: '#1a1a1a', m: '#5a3a2a', h: '#d8ccb0', s: '#3a2a1e' }
};
const ZD_SPRC = {};
function zdSprite(id, now) {
  const fs = ZD_SPR[id], sp = id === 'you' ? 240 : id === 'fei' ? 620 : 420, f = ((now / sp) | 0) % fs.length, key = id + f;
  if (!ZD_SPRC[key]) { const [c, g] = mkc(16, 16); PX(g, fs[f].map(r => r.slice(0, 16)), ZD_PAL[id], 0, 0); ZD_SPRC[key] = c; }
  return ZD_SPRC[key];
}
Object.assign(FOE_SPR, { zd_fei: { zz: 'zd_fei' }, zd_ling: { zz: 'zd_ling' }, zd_you: { zz: 'zd_you' },
  zd_pirate: { head: 'band', hair: '#1e1e1a', skin: 3, body: 'short', cloth: '#3a4a3a', pants: '#2a2e28', hand: 'rod', back: 'pole', build: 'stout', scar: 1, wet: 1 },
  zd_thief: { head: 'kerchief', hat: '#3a3a34', hair: '#2a2420', skin: 2, body: 'rag', cloth: '#5a5440', pants: '#3a3630', hand: 'club', back: 'bundle', build: 'thin' } });
{ const ZS0 = zzSprite; zzSprite = function (id, now) { return /^zd_/.test(id) ? zdSprite(id.slice(3), now) : ZS0(id, now); }; }

/* ---------- 物品圖示（16×16，接 icons_fix.js 的 ICON_FIX） ---------- */
const ZD_ICON = {
  zd_lin: [['................', '................', '.....oooooo.....', '....oGGgGGGo....', '...oGgGGGgGGo...', '...oGGGgGGGgo...', '...oGgGGGgGGo...', '...oGGGgGGGgo...', '....oGGgGGGo....', '.....oGGgGo.....', '......oGGo......', '.......oo.......', '................', '................', '................', '................'], { G: '#3e8a72', g: '#d8b040' }],
  zd_jia: [['................', '....ooo..ooo....', '...oGGGooGGGo...', '..oGgGGGGGgGGo..', '.oGGGgGGGgGGGGo.', 'oGGoGGgGGGgGoGGo', 'oGGoGgGGgGGGoGGo', 'oWWoGGGgGGGgoWWo', 'oWWoGgGGGgGGoWWo', '.oo.GGGgGGgG.oo.', '....GgGGGgGG....', '....GGgGGGgG....', '....oWWWWWWo....', '....oooooooo....', '................', '................'], { G: '#2e6a5e', g: '#d8b040', W: '#e8eee8' }],
  zd_suoyi: [['................', '.......oo.......', '......oYYo......', '.....oYYYYo.....', '...ooYYYYYYoo...', '.oYYYYYYYYYYYYo.', 'oyyyyyyyyyyyyyyo', '.ooooKKKKKKoooo.', '....oyKkkKyo....', '...oyyyyyyyyo...', '..oyyYyyyYyyyo..', '..oyyyyyyyyyyo..', '.oyyYyyyyyYyyyo.', '.oyyyyyyyyyyyyo.', '.oooooooooooooo.', '................'], { Y: '#c8a860', y: '#8a7a48', K: '#e0b894', k: '#1a1a1a' }],
  zd_tuo: [['................', '..oooooooooooo..', '..oKKKKKKKKKKo..', '..oKwKwwKwKKKo..', '..oKKKKKKKKKKo..', '..oKwwKwKwwKKo..', '..oKKKKKKKKKKo..', '..oKwKwwwKwKKo..', '..oKKKKKKKKKKo..', '..oKwwKwKKwKKo..', '..oKKKKKKKKKKo..', '..oKKKKKKKRRKo..', '..oKKKKKKKRRKo..', '..oooooooooooo..', '................', '................'], { K: '#1a1e22', w: '#e8eee8', R: '#b8322a' }],
  zd_cha: [['................', '................', '......oooo......', '.....oGGGGo.....', '....oGgGGgGo....', '....oGGGGGGo....', '.....oGGGGo.....', '................', '...oooooooooo...', '..oCCCCCCCCCCo..', '..oCccccccccCo..', '..oCcGGGGGGcCo..', '...oCCCCCCCCo...', '....oooooooo....', '................', '................'], { G: '#4a8a3a', g: '#8ac85a', C: '#7ab0a0', c: '#c8dcd4' }],
  zd_xiang: [['................', '..s.....s....s..', '...s...s....s...', '..s.....s....s..', '...R....R...R...', '...r....r...r...', '...r....r...r...', '...r....r...r...', '...r....r...r...', '...r....r...r...', '..oooooooooooo..', '..oYYYYYYYYYYo..', '..oYyyyyyyyyYo..', '..oYYYYYYYYYYo..', '..oooooooooooo..', '................'], { s: '#c8ccd0', R: '#f6b23c', r: '#a83a2a', Y: '#c8a848', y: '#8a7030' }],
  zd_mi: [['................', '.....oooooo.....', '....oWWWWWWo....', '...oWwWWwWWWo...', '..oWWWWWwWWWWo..', '..oWwWWWWWwWWo..', '..oyyyyyyyyyyo..', '..oYYYYYYYYYYo..', '..oYyYYYYYyYYo..', '..oYYYYYYYYYYo..', '..oYYyYYYYYYYo..', '..oYYYYYYyYYYo..', '...oYYYYYYYYo...', '....oooooooo....', '................', '................'], { W: '#f4f0e6', w: '#d8d0bc', Y: '#a88a5a', y: '#6a5438' }],
  zd_ci: [['................', '................', '................', '.oooooooooooooo.', 'oCCCCCCCCCCCCCCo', 'oCccccccccccccCo', 'oCcCCCCCCCCCCcCo', '.oCCCcCCCcCCCCo.', '.oCCCCCCCCCCCCo.', '..oCCCCCCCCCCo..', '...oCCCCCCCCo...', '....oooooooo....', '.....oCCCCo.....', '.....oooooo.....', '................', '................'], { C: '#7ab8a8', c: '#c8e8dc' }],
  zd_tuan: [['................', '................', '................', '.....oooooo.....', '...ooGGGGGGoo...', '..oGGgGGGGGGGo..', '..oGGGGGGgGGGo..', '.oGGGGGGGGGGGGo.', '.oGgGGGGGGGgGGo.', '.oGGGGGGGGGGGGo.', '..oGGGGgGGGGGo..', '...ooGGGGGGoo...', '.....oooooo.....', '................', '................', '................'], { G: '#5a8a4a', g: '#8ab86a' }],
  zd_pai: [['................', '......oooo......', '.....o.oo.o.....', '....oKKKKKKo....', '...oKttttttKo...', '...oKtyGGytKo...', '...oKtGGGGtKo...', '...oKtyGGytKo...', '...oKttttttKo...', '...oKttttttKo...', '....oKKKKKKo....', '.....oooooo.....', '.......oo.......', '.......GG.......', '......G..G......', '................'], { K: '#d8b040', t: '#1e5a58', y: '#d8b040', G: '#5ab88a' }]
};
for (const id in ZD_ICON) ICON_FIX[id] = () => fixPX(ZD_ICON[id][0].map(r => r.slice(0, 16).padEnd(16, '.')), Object.assign({ o: '#0d0c0a' }, ZD_ICON[id][1]));
