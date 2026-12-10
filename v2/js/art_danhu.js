'use strict';
/* V2-RA 北山・單狐與冰牆的畫：地（雪地、踩實的雪路、冰面、薄冰、凍土、冰牆頂；四季都是雪，夏天雪薄、露出凍土與黑石），
 * 物件（冰牆的牆面與烽台、冰牆西關、掛雪的針葉樹、禿枝、黑石、掛凍魚的橫桿、冰洞、兩邊的旗、獸皮圓帳、冰雕、火炕、火塘、石堆路標、
 * 埋了一半的車、醃缸、難民棚的皮牆與冰磚、雪蓮、扣押棚、偷釣的人、天星貨攤、拴著的矮馬），三種敵人的圖、物品圖示，
 * 畫面特效（冰面的閃光、晴天雪地發亮、屋頂煙囪的白煙、薄冰裂開的冰窟窿）。
 * 物件編號 3100–3139；地 150–155。 */
Object.assign(G, { DH_SNOW: 150, DH_PACK: 151, DH_ICE: 152, DH_THIN: 153, DH_SOIL: 154, DH_WALLTOP: 155 });   // 120–122 是青丘的，合併時挪到 150–155
Object.assign(GC, { [G.DH_SNOW]: '#dfe6ec', [G.DH_PACK]: '#a9b1b8', [G.DH_ICE]: '#a9d2e0', [G.DH_THIN]: '#5d8fa8', [G.DH_SOIL]: '#6a6662', [G.DH_WALLTOP]: '#cfe6f2' });
Object.assign(O, { DH_WALL: 3100, DH_WALLB: 3101, DH_BEACON: 3102, DH_WGATE: 3103, DH_SPRUCE: 3104, DH_BARE: 3105, DH_BROCK: 3106, DH_RACK: 3107,
  DH_HOLE: 3108, DH_FLAG: 3109, DH_YURT: 3110, DH_CARVE: 3111, DH_KANG: 3112, DH_HEARTH: 3113, DH_CAIRN: 3114, DH_CART: 3115, DH_VAT: 3116,
  DH_HIDEW: 3117, DH_ICEB: 3118, GN_DH_LIAN: 3119, DH_SEIZE: 3120, DH_POACHER: 3121, DH_STALL: 3122, DH_PONY: 3123, DH_BRINE: 3124 });
(function () {
  const d = (id, n, b, l, t, mini) => { ODEF[id] = { n, b: !!b, s: false, l: l || 0, t: t || '' }; if (mini) ODEF[id].mini = mini; };
  d(O.DH_WALL, '冰牆', 1, 0, '', '#e8f4fa'); d(O.DH_WALLB, '冰牆', 1, 0, '', '#e8f4fa');
  d(O.DH_BEACON, '烽台', 1, 5, '', '#e8672e'); d(O.DH_WGATE, '冰牆西關', 1, 0, '', '#3a4450');
  d(O.DH_SPRUCE, '掛雪的雲杉', 1, 0, '枝上壓著厚厚一層雪，一碰就簌簌往下掉。'); d(O.DH_BARE, '禿樹', 1, 0, '葉子掉光了，枝椏上結著一層冰殼。');
  d(O.DH_BROCK, '黑石', 1, 0, '一塊黑石頭從雪裡拱出來，頂上蓋著雪帽。');
  d(O.DH_RACK, '掛凍魚的橫桿', 1, 0, '兩根木樁架一根橫桿，一串串凍魚掛在上頭，硬得像木頭，風一吹叮噹響。', '#8a6a4a');
  d(O.DH_HOLE, '冰洞', 1, 0, '', '#2a4a6a'); d(O.DH_FLAG, '漁場的旗', 1, 0, '', '#2a2a30');
  d(O.DH_YURT, '獸皮圓帳', 1, 0, '獸皮一張壓一張縫起來的圓帳，頂上留個煙孔，冒著一縷白煙。', '#8a7a62');
  d(O.DH_CARVE, '冰雕', 1, 0, '', '#cfeaf4'); d(O.DH_KANG, '火炕', 1, 3, '磚砌的炕，底下燒著火，炕面燙手。在屋裡靠著它，身子暖得快。', '#a85a3a');
  d(O.DH_HEARTH, '火塘', 1, 4, '石頭圍一圈，中間燒著松柴。這張圖上唯一暖色的東西。', '#e8672e');
  d(O.DH_CAIRN, '石堆路標', 1, 0, '石頭一塊疊一塊，頂上綁一條褪色的紅布。雪大的時候，就靠這些認路。', '#5a5a5a');
  d(O.DH_CART, '埋了一半的車', 1, 0, '一輛板車翻在路邊，雪埋到車轅。車上的東西早被人搬光了。', '#6a5a4a');
  d(O.DH_VAT, '醃缸', 1, 0, '半人高的大缸，裡面是醃魚的濃鹽水，水面結著一層薄冰。', '#7a6a5a');
  d(O.DH_BRINE, '鹽水池', 1, 0, '木框圍起的鹽水池，凍魚先在這裡泡上一天。', '#8aa8b0');
  d(O.DH_HIDEW, '獸皮棚牆', 1, 0, '幾張獸皮繃在木棍上，擋得住風，擋不住冷。', '#7a6a52'); d(O.DH_ICEB, '冰磚牆', 1, 0, '冰塊一塊塊砌起來的矮牆，縫裡塞著雪。', '#cfe4ee');
  d(O.GN_DH_LIAN, '雪蓮', 1);
  d(O.DH_SEIZE, '扣押棚', 1, 0, '', '#5a5048'); d(O.DH_POACHER, '偷釣的人', 1, 0, '', '#c8c0b0');
  d(O.DH_STALL, '天星貨攤', 1, 0, '', '#2f4a7a'); d(O.DH_PONY, '拴著的矮馬', 1, 0, '毛又長又亂的矮馬，鼻子噴著白氣。單狐驛的馬，跑得慢，不怕冷。', '#6a5040');
})();

/* ---------- 地 ---------- */
const DHG = {
  snow: ['#bcc8d3', '#cdd7e0', '#dce4eb', '#e9eff4', '#f5f8fa'], pack: ['#98a2ab', '#a8b1b9', '#b7bfc6', '#c4cbd1'],
  ice: ['#94c3d4', '#a6cfdd', '#b6d9e5', '#c8e4ed'], thin: ['#4f8199', '#5a8ea6', '#6699b0'], soil: ['#4e4a46', '#5c5853', '#6a6560', '#78726b'],
  wtop: ['#b8d6e6', '#cbe3ef', '#dceef6', '#eef7fb']
};
function dhGround(g) {
  const W = MW * 16, H = MH * 16, img = g.getImageData(0, 0, W, H), dd = img.data, cache = {};
  const col = (h) => cache[h] || (cache[h] = rgb(h));
  const put = (o, c) => { dd[o] = c[0]; dd[o + 1] = c[1]; dd[o + 2] = c[2]; dd[o + 3] = 255; };
  const thinSnow = SEASON === 1 ? .6 : SEASON === 0 || SEASON === 2 ? .8 : 2;   // 夏天雪薄：凍土露出來的地方多；冬天全白
  const own = (t) => t >= G.DH_SNOW && t <= G.DH_WALLTOP;
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
    const tx = px >> 4, ty = py >> 4, t = GR[K(tx, ty)]; if (!own(t)) continue;
    const o = (py * W + px) * 4, n = vnoise(px / 9, py / 9, 951) * .6 + vnoise(px / 3, py / 3, 952) * .3 + h2(px, py, 953) * .1;
    if (t === G.DH_SNOW) {
      const bare = vnoise(px / 14, py / 14, 954) * .7 + vnoise(px / 4, py / 4, 955) * .3;
      if (bare > thinSnow) { put(o, col(DHG.soil[n < .4 ? 0 : n < .6 ? 1 : n < .8 ? 2 : 3])); continue; }
      const drift = vnoise((px + py * .4) / 22, (py - px * .2) / 6, 956);   // 風吹出來的雪紋：斜斜的一道道
      let c = DHG.snow[n < .3 ? 1 : n < .55 ? 2 : n < .8 ? 3 : 4]; if (drift > .72) c = DHG.snow[0]; else if (drift > .66) c = DHG.snow[1];
      if (bare > thinSnow - .05) c = DHG.snow[0];
      put(o, col(c)); continue;
    }
    if (t === G.DH_PACK) {   // 踩實的雪路：灰白、兩道車轍、零星的腳印
      let c = DHG.pack[n < .35 ? 0 : n < .6 ? 1 : n < .85 ? 2 : 3]; const i = px & 15, j = py & 15;
      const vert = ROAD[K(tx, ty - 1 < 0 ? ty : ty - 1)] && ROAD[K(tx, Math.min(MH - 1, ty + 1))];
      if (vert ? (i === 4 || i === 11) : (j === 5 || j === 11)) c = '#8c959e';
      if (h2(px >> 1, py >> 1, 957) > .97) c = '#eef2f5';
      put(o, col(c)); continue;
    }
    if (t === G.DH_ICE) {   // 冰面：淺青，白色的雪痕、一道道細裂紋
      let c = DHG.ice[n < .35 ? 0 : n < .6 ? 1 : n < .85 ? 2 : 3];
      const sw = vnoise(px / 30, py / 4, 958); if (sw > .74) c = sw > .8 ? '#eef6f9' : '#d8ebf2';
      const cr = Math.abs(vnoise(px / 11, py / 11, 959) - .5); if (cr < .012) c = '#7aa6ba';
      put(o, col(c)); continue;
    }
    if (t === G.DH_THIN) {   // 薄冰：顏色深，看得見底下的黑水；冰裡凍著一顆顆氣泡
      let c = DHG.thin[n < .4 ? 0 : n < .75 ? 1 : 2];
      if (h2(px >> 1, py >> 1, 960) > .975) c = '#a8d4e4';
      const cr = Math.abs(vnoise(px / 7, py / 7, 961) - .5); if (cr < .015) c = '#9cc6d6';
      put(o, col(c)); continue;
    }
    if (t === G.DH_SOIL) { let c = DHG.soil[n < .35 ? 0 : n < .6 ? 1 : n < .85 ? 2 : 3]; if (h2(px, py, 962) > .93) c = '#c9d1d8'; put(o, col(c)); continue; }   // 凍土：黑褐，結著白霜
    if (t === G.DH_WALLTOP) {   // 冰牆頂：往北越來越亮，一格一格的雉堞影子
      let c = DHG.wtop[n < .35 ? 0 : n < .6 ? 1 : n < .85 ? 2 : 3]; if ((px & 15) < 2 && (py & 15) > 10) c = '#9fc2d4';
      put(o, col(c));
    }
  }
  g.putImageData(img, 0, 0);
  // 冰面靠岸的一圈：白色的冰脊；薄冰的邊：一圈細白線，遠遠就看得出顏色不一樣
  for (let ty = 0; ty < MH; ty++) for (let tx = 0; tx < MW; tx++) {
    const t = GR[K(tx, ty)], px = tx * 16, py = ty * 16;
    const nb = (dx, dy) => { const x = tx + dx, y = ty + dy; return inb(x, y) ? GR[K(x, y)] : t; };
    if (t === G.DH_ICE || t === G.DH_THIN) {
      const land = (q) => q !== G.DH_ICE && q !== G.DH_THIN;
      if (land(nb(0, -1))) { R(g, '#f2f8fb', px, py, 16, 2); R(g, '#d2e6ee', px, py + 2, 16, 1); }
      if (land(nb(0, 1))) R(g, '#7fa9bb', px, py + 15, 16, 1);
      if (land(nb(-1, 0))) R(g, '#e8f2f6', px, py, 2, 16);
      if (land(nb(1, 0))) R(g, '#8fb4c4', px + 15, py, 1, 16);
    }
    if (t === G.DH_THIN) for (const [dx, dy, x, y, w, h] of [[0, -1, 0, 0, 16, 1], [0, 1, 0, 15, 16, 1], [-1, 0, 0, 0, 1, 16], [1, 0, 15, 0, 1, 16]]) if (nb(dx, dy) === G.DH_ICE) R(g, 'rgba(240,250,255,.75)', px + x, py + y, w, h);
    if (t === G.DH_SNOW && h2(tx, ty, 963) < .08 && SEASON !== 1) { const x = px + 2 + (h2(tx, ty, 964) * 10 | 0), y = py + 3 + (h2(tx, ty, 965) * 9 | 0); R(g, '#c2ccd6', x, y, 2, 1); R(g, '#c2ccd6', x + 3, y + 2, 2, 1); }   // 雪上的小腳印
  }
}

/* ---------- 物件 ---------- */
function buildDanhuSprites() {
  const sh = (g, x, y, w) => { R(g, 'rgba(60,80,110,.18)', x + 1, y, w - 2, 1); R(g, 'rgba(60,80,110,.24)', x, y + 1, w, 1); };
  const snowCap = (g, x, y, w) => { R(g, OUT, x, y - 1, w, 3); R(g, '#f4f8fb', x + 1, y - 1, w - 2, 2); R(g, '#dce6ee', x + 1, y + 1, w - 2, 1); };
  // 冰牆的牆面：高四格，藍白的冰，越往下越深，冰縫、垂下的冰柱、牆腳的雪堆
  const wallFace = (g, v, top) => {
    for (let y = top; y < 64; y++) { const k = (y - top) / (64 - top), c = k < .15 ? '#e6f3f9' : k < .45 ? '#c6e1ee' : k < .75 ? '#a5cde0' : '#86b6cc'; R(g, c, 0, y, 16, 1); }
    R(g, '#f6fbfd', 0, top, 16, 3); R(g, '#ffffff', 0, top, 16, 1);
    for (let i = 0; i < 4; i++) { const x = (h2(v, i, 966) * 14) | 0, y0 = top + 6 + ((h2(v, i, 967) * 30) | 0), L = 6 + ((h2(v, i, 968) * 12) | 0);
      for (let j = 0; j < L; j++) { R(g, '#6f9fb6', x + Math.round(Math.sin(j * .7 + i) * 1.2), y0 + j, 1, 1); R(g, '#e2f1f7', x + 1 + Math.round(Math.sin(j * .7 + i) * 1.2), y0 + j, 1, 1); } }
    for (let x = 0; x < 16; x += 3) { const L = 2 + ((h2(v, x, 969) * 5) | 0); R(g, '#d8ecf4', x + 1, 50, 1, L); R(g, '#f4fafc', x + 1, 50, 1, 1); }
    for (let x = 0; x < 16; x++) { const h = 3 + Math.round(Math.sin((x + v * 5) * .6) * 1.5); R(g, '#e9eff4', x, 64 - h, 1, h); R(g, '#f7fafc', x, 64 - h, 1, 1); }
  };
  defObj(O.DH_WALL, 16, 64, 4, 1, (g, v) => wallFace(g, v, 12));
  OBJSPR[O.DH_WALL].oy = -48;
  defObj(O.DH_WALLB, 16, 16, 1, 1, () => {});
  // 烽台：牆面上頂著一座石砌的台，台上一盆火
  defObj(O.DH_BEACON, 16, 80, 1, 2, (g, v, f) => {
    { const [c, gg] = mkc(16, 64); wallFace(gg, 1, 12); g.drawImage(c, 0, 16); }
    R(g, OUT, 1, 10, 14, 19); R(g, '#5a5e66', 2, 11, 12, 17); R(g, '#6e737c', 2, 11, 3, 17); R(g, '#464a52', 11, 11, 3, 17);
    for (let y = 14; y < 28; y += 4) R(g, '#3e4248', 2, y, 12, 1);
    R(g, OUT, 0, 8, 16, 3); R(g, '#7a7e86', 1, 8, 14, 2);
    R(g, OUT, 4, 4, 8, 5); R(g, '#3a2e28', 5, 5, 6, 3);
    flame(g, 5, 6 - (f ? 1 : 0), f, 1); R(g, '#f6b23c', 7, 1 + f, 2, 2);
  });
  OBJSPR[O.DH_BEACON].oy = -64;
  // 冰牆西關：嵌在冰裡的兩扇鐵皮大門，三道鐵鍊橫著鎖死
  defObj(O.DH_WGATE, 48, 64, 1, 1, (g) => {
    for (let i = 0; i < 3; i++) { const [c, gg] = mkc(16, 64); wallFace(gg, i + 1, 12); g.drawImage(c, i * 16, 0); }
    R(g, OUT, 7, 22, 34, 42); R(g, '#2e333a', 8, 23, 32, 41); R(g, '#3e444c', 8, 23, 15, 41); R(g, '#363b42', 25, 23, 15, 41);
    R(g, OUT, 23, 23, 2, 41);
    for (let y = 28; y < 62; y += 8) { R(g, '#5a616a', 8, y, 32, 1); for (let x = 11; x < 40; x += 6) R(g, '#8a929c', x, y, 1, 1); }
    for (const y of [34, 44, 54]) for (let x = 6; x < 42; x += 2) { R(g, OUT, x, y - 1, 2, 3); R(g, (x / 2) % 2 ? '#9aa2ac' : '#6a727c', x, y, 2, 1); }
    R(g, OUT, 21, 41, 6, 7); R(g, '#a8842e', 22, 42, 4, 5); R(g, '#ecc85a', 22, 42, 1, 2);
    R(g, '#e8f4fa', 6, 20, 36, 2); for (let x = 9; x < 40; x += 4) R(g, '#d0e8f2', x, 22, 1, 3 + (x % 3));
  });
  OBJSPR[O.DH_WGATE].ox = 0; OBJSPR[O.DH_WGATE].oy = -48;
  // 掛雪的雲杉：三層深綠的枝，每層頂上壓著雪
  defObj(O.DH_SPRUCE, 22, 36, 2, 1, (g, v) => {
    sh(g, 4, 33, 14); R(g, OUT, 9, 28, 4, 7); R(g, '#4a3626', 10, 28, 2, 6);
    const L = v ? ['#1f3a30', '#2a4a3c', '#355a48'] : ['#1c3328', '#264235', '#30523f'];
    for (const [y, w] of [[19, 20], [11, 15], [4, 9]]) {
      const x0 = 11 - w / 2;
      for (let j = 0; j < 10; j++) { const ww = Math.round(w * (j + 2) / 11); R(g, OUT, 11 - ww / 2 - 1, y + j, ww + 2, 1); R(g, j < 3 ? L[2] : j < 6 ? L[1] : L[0], 11 - ww / 2, y + j, ww, 1); }
      for (let i = 0; i < w; i += 2) { const sx = Math.round(x0 + i), sy = y + 1 + Math.round(Math.abs(i - w / 2) * .7); R(g, '#f2f6f9', sx, sy, 2, 2); R(g, '#d4dee7', sx, sy + 2, 2, 1); }
    }
    R(g, '#ffffff', 10, 3, 2, 2);
  });
  // 禿樹：灰黑的枝椏，枝上一層冰殼與雪
  defObj(O.DH_BARE, 22, 32, 2, 1, (g, v) => {
    if (v) { g.translate(22, 0); g.scale(-1, 1); }
    sh(g, 5, 30, 12); const T = '#4a4650', D = '#2e2c34';
    for (let y = 12; y < 31; y++) { const x = 10 + Math.round(Math.sin(y / 6)); R(g, OUT, x - 1, y, 4, 1); R(g, T, x, y, 2, 1); R(g, D, x + 1, y, 1, 1); }
    for (const [x0, y0, dx, n] of [[10, 14, -1, 7], [11, 12, 1, 8], [11, 18, 1, 5], [10, 21, -1, 5], [11, 9, 0, 6]]) for (let i = 0; i < n; i++) { const x = x0 + dx * i, y = y0 - Math.round(i * (dx ? .8 : 1)); R(g, OUT, x, y - 1, 1, 3); R(g, T, x, y, 1, 1); if (i % 2 === 0) R(g, '#eef4f8', x, y - 1, 1, 1); }
  });
  // 黑石：三種形狀，頂上一頂雪帽
  defObj(O.DH_BROCK, 16, 16, 3, 1, (g, v) => {
    sh(g, 1, 13, 14); const s = [[8, 9, 6.5, 4.5], [8, 10, 7, 3.6], [7.5, 8.5, 5, 5.2]][v];
    blob(g, s[0], s[1], s[2], s[3], 970 + v, [OUT, '#2a2a30', '#3c3c44', '#55555f']);
    blob(g, s[0] - .5, s[1] - s[3] * .55, s[2] * .75, s[3] * .4, 973 + v, ['#c8d4de', '#dfe8ef', '#f1f6f9', '#ffffff']);
  });
  // 掛凍魚的橫桿：兩根木樁，一根橫桿，一排硬邦邦的凍魚
  defObj(O.DH_RACK, 16, 28, 2, 1, (g, v) => {
    sh(g, 0, 26, 16);
    for (const x of [0, 14]) { R(g, OUT, x, 4, 2, 24); R(g, '#7a5a3e', x, 5, 1, 22); }
    R(g, OUT, 0, 4, 16, 3); R(g, '#8e6c4a', 1, 5, 14, 1); R(g, '#f2f6f9', 1, 4, 14, 1);
    // 兩條魚，尾巴朝上綁在桿上、頭朝下：每列 [左, 寬]，背深灰、肚銀白、鰭帶點黃
    const SH = [[0, 5], [1, 3], [2, 1], [1, 3], [0, 5], [0, 5], [0, 5], [0, 5], [0, 5], [1, 3], [1, 3], [1, 3], [2, 1]];
    for (const [i, x0] of [[0, 2], [1, 9]]) {
      const n = SH.length - (v + i) % 2, y0 = 7;
      R(g, '#5a4a3a', x0 + 2, 6, 1, 2);
      for (let r = 0; r < n; r++) { const [l, w] = SH[r]; R(g, OUT, x0 + l - 1, y0 + r, w + 2, 1); }
      R(g, OUT, x0 + 1, y0 + n, 3, 1);
      for (let r = 0; r < n; r++) { const [l, w] = SH[r]; for (let c = 0; c < w; c++) { const xx = x0 + l + c, rel = c / Math.max(1, w - 1);
        R(g, r < 2 ? '#c49a62' : rel < .34 ? '#4e5c66' : rel < .67 ? '#aab8c2' : '#e8eef2', xx, y0 + r, 1, 1); } }
      R(g, '#141418', x0 + 1, y0 + n - 3, 1, 1); R(g, '#c49a62', x0 + 4, y0 + 7, 1, 2);
    }
  });
  // 冰洞：0 凍上了（一圈鑿痕、一層白冰）、1 鑿開了（黑水，冰沿一圈白，水面晃）
  defObj(O.DH_HOLE, 16, 16, 2, 2, (g, v, f) => {
    if (!v) { blob(g, 8, 9, 6.5, 4.8, 979, ['#3e6478', '#4f7a8e', '#5a889c', '#6a97aa']); blob(g, 8, 9, 5, 3.6, 976, ['#9cc4d4', '#c4e0ea', '#d8ecf2', '#eef7fa']); for (const [x, y] of [[4, 8], [11, 7], [7, 12], [10, 11]]) R(g, '#6f98ab', x, y, 2, 1); return; }
    blob(g, 8, 9, 6, 4.4, 977, ['#e8f3f7', '#f6fbfd', '#dbeaf0', '#ffffff']);
    blob(g, 8, 9, 4.2, 3, 978, ['#0e1e2a', '#14283a', '#1a3448', '#20405a']);
    R(g, '#5a88a6', 5 + f, 8, 3, 1); R(g, '#3a6a88', 8 - f, 10, 3, 1);
  });
  // 旗：0 玄武軍（黑底，龜背纏一條蛇）、1 北海冰部（白底，一根藍色的魚骨）；兩格交替飄
  defObj(O.DH_FLAG, 16, 34, 2, 2, (g, v, f) => {
    sh(g, 2, 32, 8); R(g, OUT, 2, 2, 3, 31); R(g, v ? '#c8c0b0' : '#5a4a3a', 3, 3, 1, 29);
    const c = v ? ['#e8eef2', '#c4d0da'] : ['#24242c', '#14141a'], fw = 12;
    for (let x = 0; x < fw; x++) { const dy = Math.round(Math.sin(x * .5 + f * 1.6) * 1.2); R(g, OUT, 4 + x, 3 + dy, 1, 12); R(g, x % 4 === 3 ? c[1] : c[0], 4 + x, 4 + dy, 1, 10); }
    if (v) { R(g, '#3a6a9a', 7, 8, 7, 1); for (const x of [8, 10, 12]) { R(g, '#3a6a9a', x, 6, 1, 2); R(g, '#3a6a9a', x, 9, 1, 2); } R(g, '#3a6a9a', 14, 7, 1, 3); }
    else { blob(g, 10, 9, 3.2, 2.4, 979, ['#2a4a2a', '#3e6a3a', '#5a8a46', '#7aa85a']); R(g, '#c8a840', 6, 7, 1, 1); for (let i = 0; i < 7; i++) R(g, '#c8a840', 7 + i, 7 + Math.round(Math.sin(i * .9) * 2) + 2, 1, 1); }
  });
  // 獸皮圓帳：兩格寬，獸皮一張壓一張，煙孔、門簾、拉繩
  defObj(O.DH_YURT, 32, 30, 2, 1, (g, v) => {
    R(g, 'rgba(60,80,110,.22)', 2, 27, 28, 3);
    for (let y = 4; y < 28; y++) { const k = (y - 4) / 24, hw = Math.round(5 + Math.sqrt(k) * 10), x0 = 16 - hw;
      R(g, OUT, x0 - 1, y, hw * 2 + 2, 1); R(g, k < .3 ? '#a8957a' : '#8e7a60', x0, y, hw * 2, 1); R(g, '#6e5c46', 16 + hw - 3, y, 3, 1); R(g, '#b8a688', x0, y, 2, 1); }
    for (const y of [10, 16, 22]) { const hw = Math.round(5 + Math.sqrt((y - 4) / 24) * 10); for (let x = 16 - hw; x < 16 + hw; x += 3) R(g, '#5a4a38', x, y, 2, 1); }
    R(g, OUT, 12, 2, 8, 3); R(g, '#3a2e24', 13, 3, 6, 1);
    R(g, OUT, 12, 17, 8, 11); R(g, v ? '#5a3a2a' : '#4a4a3a', 13, 18, 6, 10); R(g, '#c8b48a', 13, 18, 6, 1);
    for (const [x, y] of [[3, 26], [28, 26]]) { R(g, '#3a2e24', x, y - 8, 1, 9); }
    R(g, '#f2f6f9', 9, 4, 14, 2);
  });
  OBJSPR[O.DH_YURT].ox = 0;
  // 冰雕：0 一尾立起來的魚、1 一頭熊、2 一根刻滿人臉的冰柱
  defObj(O.DH_CARVE, 16, 28, 3, 1, (g, v) => {
    sh(g, 2, 26, 12); R(g, OUT, 2, 22, 12, 5); R(g, '#c8dce6', 3, 23, 10, 3);
    const I = ['#8fc0d4', '#b8dcea', '#dff0f7', '#ffffff'];
    if (v === 0) { blob(g, 8, 13, 4, 8.5, 980, [OUT, I[0], I[1], I[2]]); R(g, OUT, 4, 3, 8, 3); R(g, I[1], 5, 3, 2, 2); R(g, I[1], 9, 3, 2, 2); R(g, '#3a6a88', 9, 10, 1, 1); R(g, I[3], 6, 9, 1, 6); }
    else if (v === 1) { blob(g, 8, 15, 5.5, 7, 981, [OUT, I[0], I[1], I[2]]); blob(g, 8, 7, 4, 3.6, 982, [OUT, I[0], I[1], I[2]]); R(g, I[2], 4, 3, 2, 2); R(g, I[2], 10, 3, 2, 2); R(g, '#3a6a88', 6, 7, 1, 1); R(g, '#3a6a88', 9, 7, 1, 1); }
    else { R(g, OUT, 4, 1, 8, 22); R(g, I[1], 5, 2, 6, 20); R(g, I[3], 5, 2, 1, 20); for (const y of [4, 11, 18]) { R(g, '#3a6a88', 6, y, 1, 1); R(g, '#3a6a88', 9, y, 1, 1); R(g, '#5a8aa6', 7, y + 2, 2, 1); } }
  });
  // 火炕：兩格寬的磚炕，炕面鋪著毛氈，炕口紅紅的火
  defObj(O.DH_KANG, 32, 18, 1, 2, (g, v, f) => {
    R(g, OUT, 0, 2, 32, 16); R(g, '#8a4a32', 1, 3, 30, 14);
    for (let y = 6; y < 17; y += 3) { R(g, '#6a3424', 1, y, 30, 1); for (let x = (y % 2) * 4 + 1; x < 31; x += 8) R(g, '#6a3424', x, y - 2, 1, 2); }
    R(g, '#a86a4a', 1, 3, 30, 1);
    R(g, OUT, 2, 1, 28, 6); R(g, '#7a5a7a', 3, 2, 26, 4); R(g, '#9a7a9a', 3, 2, 26, 1); for (let x = 5; x < 28; x += 5) R(g, '#c8a840', x, 4, 2, 1);
    R(g, OUT, 12, 10, 8, 7); R(g, '#1a0e0a', 13, 11, 6, 6); flame(g, 14, 16, f, 0); R(g, '#f6b23c', 15, 13 + f, 2, 3);
  });
  OBJSPR[O.DH_KANG].ox = 0;
  // 火塘：一圈黑石，中間燒著松柴
  defObj(O.DH_HEARTH, 16, 18, 1, 3, (g, v, f) => {
    sh(g, 1, 15, 14);
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, x = Math.round(8 + Math.cos(a) * 5.5), y = Math.round(13 + Math.sin(a) * 3); R(g, OUT, x - 1, y - 1, 3, 3); R(g, '#4a4a52', x, y, 1, 1); R(g, '#6a6a74', x, y - 1, 1, 1); }
    R(g, '#2a1a12', 5, 12, 7, 3); R(g, '#6a4a2a', 4, 13, 8, 1); R(g, '#5a3a20', 6, 11, 5, 1);
    flame(g, 6, 12, f % 2, 1); if (f === 2) R(g, '#fff1b0', 8, 4, 1, 1);
  });
  // 石堆路標：一塊疊一塊，頂上綁一條紅布
  defObj(O.DH_CAIRN, 16, 22, 1, 2, (g, v, f) => {
    sh(g, 2, 20, 12);
    for (const [cx, cy, rx, ry] of [[8, 18, 5.5, 3], [7.5, 13, 4.5, 2.6], [8.5, 8.5, 3.5, 2.2], [8, 4.5, 2.4, 1.8]]) blob(g, cx, cy, rx, ry, 983 + cy, [OUT, '#4a4a52', '#626270', '#7e7e8c']);
    R(g, '#f2f6f9', 5, 6, 6, 1); R(g, '#f2f6f9', 4, 11, 4, 1); R(g, '#f2f6f9', 4, 16, 5, 1);
    R(g, '#b8322a', 9, 3, 2, 2); R(g, '#d8433b', 11, 3 + f, 3, 1); R(g, '#b8322a', 12, 4 + f, 2, 1);
  });
  // 埋了一半的車：兩格寬，車板斜著露出雪面，一個輪子
  defObj(O.DH_CART, 32, 20, 1, 1, (g) => {
    R(g, 'rgba(60,80,110,.2)', 1, 17, 30, 3);
    R(g, OUT, 3, 6, 24, 7); R(g, '#6a5440', 4, 7, 22, 5); for (let x = 7; x < 26; x += 5) R(g, '#4a3a2a', x, 7, 1, 5);
    R(g, OUT, 24, 3, 2, 6); R(g, '#7a6248', 24, 4, 1, 4);
    blob(g, 20, 12, 5, 5, 987, [OUT, '#4a3a2a', '#6a5440', '#7a6248']); blob(g, 20, 12, 2, 2, 988, [OUT, '#2a2018', '#3a2e22', '#4a3a2a']);
    blob(g, 16, 15, 15, 4.2, 989, ['#c8d4de', '#dfe8ef', '#eef3f7', '#fafcfd']);
  });
  OBJSPR[O.DH_CART].ox = 0;
  // 醃缸：0 敞口，鹽水結著薄冰；1 蓋著木蓋、壓著石頭
  defObj(O.DH_VAT, 16, 20, 2, 1, (g, v) => {
    sh(g, 1, 18, 14); R(g, OUT, 2, 5, 12, 14); R(g, '#6a5a4c', 3, 6, 10, 12); R(g, '#8a7a6a', 3, 6, 2, 12); R(g, '#4a3e34', 11, 6, 2, 12);
    R(g, '#5a4c40', 3, 10, 10, 1); R(g, '#5a4c40', 3, 15, 10, 1);
    if (v) { R(g, OUT, 1, 3, 14, 4); R(g, '#8e6c4a', 2, 4, 12, 2); blob(g, 8, 3, 3, 2, 990, [OUT, '#4a4a52', '#626270', '#7e7e8c']); }
    else { R(g, OUT, 1, 4, 14, 3); R(g, '#9fc4d2', 2, 5, 12, 1); R(g, '#d8ecf2', 4, 5, 5, 1); }
  });
  // 鹽水池：木框的一格水池
  defObj(O.DH_BRINE, 16, 16, 1, 2, (g, v, f) => {
    R(g, OUT, 0, 2, 16, 14); R(g, '#6a5440', 1, 3, 14, 12); R(g, '#7fa0aa', 3, 5, 10, 8); R(g, '#a8c4cc', 4 + f, 6, 4, 1); R(g, '#e8f0f2', 3, 5, 10, 1);
  });
  // 難民棚：獸皮繃在棍上的牆、冰磚牆
  defObj(O.DH_HIDEW, 16, 22, 2, 1, (g, v) => {
    sh(g, 0, 20, 16); for (const x of [0, 14]) { R(g, OUT, x, 2, 2, 19); R(g, '#5a4a38', x, 3, 1, 17); }
    R(g, OUT, 1, 5, 14, 15); R(g, v ? '#8a7458' : '#7a6650', 2, 6, 12, 13); R(g, '#a08a6a', 2, 6, 12, 2); for (let y = 9; y < 18; y += 4) R(g, '#5e4c3a', 3, y, 10, 1);
    R(g, '#f2f6f9', 1, 4, 14, 2);
  });
  defObj(O.DH_ICEB, 16, 20, 2, 1, (g, v) => {
    sh(g, 0, 18, 16);
    for (let r = 0; r < 3; r++) for (let i = -1; i < 3; i++) { const x = i * 7 + (r % 2 ? 3 : 0) + v, y = 13 - r * 5; R(g, OUT, x, y, 8, 6); R(g, '#b8dcea', x + 1, y + 1, 6, 4); R(g, '#e2f2f8', x + 1, y + 1, 6, 1); R(g, '#8fbcd0', x + 6, y + 1, 1, 4); }
    R(g, '#f4f9fb', 0, 2, 16, 2);
  });
  // 雪蓮：雪裡一朵白裡透青的花，外圈幾片肥厚的葉；採過只剩葉
  defObj(O.GN_DH_LIAN, 16, 16, 2, 1, (g, v) => {
    sh(g, 2, 13, 12);
    for (const [x, y, w] of [[2, 10, 4], [10, 10, 4], [5, 12, 6]]) { R(g, OUT, x - 1, y - 1, w + 2, 3); R(g, '#5a7a5a', x, y, w, 1); R(g, '#7a9a6a', x, y, w - 1, 1); }
    if (v) return;
    blob(g, 8, 7, 4.2, 4, 991, [OUT, '#b8c8e0', '#e0e8f4', '#ffffff']);
    R(g, '#d8c050', 7, 6, 2, 2); R(g, '#a8b8d8', 5, 4, 1, 3); R(g, '#a8b8d8', 10, 4, 1, 3);
  });
  // 扣押棚：油布蓋著一堆漁網、竿子，掛著一塊木牌；0 滿的、1 搬空了
  defObj(O.DH_SEIZE, 16, 22, 2, 1, (g, v) => {
    sh(g, 0, 20, 16); for (const x of [0, 14]) { R(g, OUT, x, 3, 2, 18); R(g, '#5a4a38', x, 4, 1, 16); }
    R(g, OUT, 0, 2, 16, 4); R(g, '#4a5a4a', 1, 3, 14, 2); R(g, '#f2f6f9', 1, 2, 14, 1);
    if (!v) { blob(g, 8, 16, 6, 3.5, 992, [OUT, '#5a5048', '#7a6e60', '#9a8e7a']); for (let x = 4; x < 13; x += 2) R(g, '#3a3028', x, 14, 1, 4); R(g, OUT, 10, 7, 2, 10); R(g, '#c8b48a', 10, 8, 1, 8); }
    R(g, OUT, 3, 7, 5, 4); R(g, '#c8b48a', 4, 8, 3, 2);
  });
  // 偷釣的人：縮著身子坐在冰洞邊，一根短竿
  defObj(O.DH_POACHER, 16, 24, 1, 2, (g, v, f) => {
    const c = charSprite({ head: 'furcap', hat: '#e8e4d8', hair: '#2a2420', skin: 2, body: 'furcoat', cloth: '#8a7a62', pants: '#4a4034' });
    g.drawImage(c, 0, 24 - c.height);
    R(g, OUT, 12, 6 + f, 1, 12); R(g, '#c8b48a', 13, 6 + f, 3, 1); R(g, '#e8f0f2', 15, 7 + f, 1, 8);
  });
  // 天星貨攤：兩格寬，藍布棚、貨箱
  defObj(O.DH_STALL, 32, 26, 1, 1, (g) => {
    R(g, 'rgba(60,80,110,.22)', 1, 23, 30, 3);
    for (const x of [1, 29]) { R(g, OUT, x, 4, 2, 20); R(g, '#6a5440', x, 5, 1, 18); }
    R(g, OUT, 0, 2, 32, 6); R(g, '#2f4a7a', 1, 3, 30, 4); for (let x = 1; x < 31; x += 6) R(g, '#3a5a8a', x, 3, 3, 4); R(g, '#f2f6f9', 1, 2, 30, 1);
    R(g, OUT, 3, 14, 26, 9); R(g, '#7a5a3e', 4, 15, 24, 7); R(g, '#9a7a52', 4, 15, 24, 1);
    for (const [x, c] of [[6, '#d9b45a'], [12, '#c8d4de'], [18, '#8a5a3a'], [23, '#b8322a']]) { R(g, OUT, x - 1, 10, 5, 5); R(g, c, x, 11, 3, 3); }
  });
  OBJSPR[O.DH_STALL].ox = 0;
  // 拴著的矮馬：毛又長又亂，噴白氣
  defObj(O.DH_PONY, 16, 18, 1, 2, (g, v, f) => {
    sh(g, 1, 16, 14);
    R(g, OUT, 1, 2, 2, 15); R(g, '#5a4a38', 1, 3, 1, 13);
    PX(g, ['.....oo.........', '....oMMo........', '...oMmmmoooooo..', '..oemmmmmmmmmmo.', '..ommmmmmmmmmmmo', '...oommmMMMMmmmo', '....ommmmmmmmmo.', '....omMoomMoomMo', '....oMo..oMo.oMo', '....oo...oo..oo.'],
      { o: OUT, m: '#7a5a42', M: '#4a3628', e: '#1a1a1a' }, 0, 6);
    if (f) { R(g, 'rgba(240,246,250,.8)', 0, 7, 2, 1); R(g, 'rgba(240,246,250,.5)', 0, 6, 1, 1); }
  });
}
{ const BR0 = buildRoadSprites; buildRoadSprites = function () { BR0(); buildDanhuSprites(); }; }

/* ---------- 敵人 ---------- */
// 雪狼：照灰髯狼的身形，換成白毛
BEAST.dhwolf = BEAST.wolf;
// 諸懷：狀如牛而四角、人目、彘耳；冰屍：凍僵的逃兵（人形，臉發青、身上掛霜）
const DH_SPR = {
  zhuhuai: [[
    '..o.o....o.o....',
    '.oho.o..o.oho...',
    '..ohoho.ohoho...',
    '...oohhhhhoo....',
    '..opobbbbbbopo..',
    '..oobwkbbwkboo..',
    '...obbbbbbbbo...',
    '...oBnnnnnnBoooo',
    '..obbbbbbbbbbbbo',
    '.obbbbbbbbbbbbbo',
    '.obBbbbbbbbbBbbo',
    '.oBBBBBBBBBBBBBo',
    '..oBBoBBooBBoBo.',
    '..obboobboobbo..',
    '..oddo.oddoddo..',
    '..oooo.oooooo...'], [
    '..o.o....o.o....',
    '.oho.o..o.oho...',
    '..ohoho.ohoho...',
    '...oohhhhhoo....',
    '..opobbbbbbopo..',
    '..oobwkbbwkboo..',
    '...obbbbbbbbo...',
    '...oBnnnnnnBoooo',
    '..obbbbbbbbbbbbo',
    '.obbbbbbbbbbbbbo',
    '.obBbbbbbbbbBbbo',
    '.oBBBBBBBBBBBBBo',
    '..oBBoBBooBBoBo.',
    '..obbo.obboobbo.',
    '..oddo.oddo.oddo',
    '..oooo.oooo.ooo.']]
};
const DH_PAL = { zhuhuai: { o: OUT, h: '#e8dcc0', b: '#5a4a44', B: '#3a302c', w: '#f4f0e6', k: '#1a1a1a', p: '#c88a8a', n: '#8a6a5a', d: '#2a2420' } };
const DH_SPRC = {};
function dhSprite(id, now) {
  const fs = DH_SPR[id], f = fs.length > 1 ? ((now / 460) | 0) % fs.length : 0, key = id + f;
  if (!DH_SPRC[key]) { const [c, g] = mkc(16, 16); PX(g, fs[f], DH_PAL[id], 0, 0); DH_SPRC[key] = c; }
  return DH_SPRC[key];
}
Object.assign(FOE_SPR, {
  dh_wolf: { spr: 'dhwolf', fur: '#b9c4cd' },
  dh_zhuhuai: { dh: 'zhuhuai' },
  dh_frozen: { head: 'wild', hair: '#c8d4dc', skin: 3, pale: 1, body: 'armor', cloth: '#56606a', pants: '#3a4048', snowy: 1, hand: 'spear', beardStyle: 'stubble' }
});
{ const CS0 = charSprite; charSprite = function (look, back) { return look && look.dh ? dhSprite(look.dh, performance.now()) : CS0(look, back); }; }

/* ---------- 物品圖示（16×16，接 icons_fix.js 的 ICON_FIX） ---------- */
const DH_ICON = {
  dh_zun: [['................', '................', '................', '..........oo....', '.o.......oSSo...', '.oo...oooSWWSo..', '.oSooosSSWWWWSo.', '..oSSsSSSWWWkSSo', '..oSSsSSSSSSSSSo', '.oSooossSSSsSso.', '.oo...ooosssso..', '.o.......oooo...', '................', '................', '................', '................'], { S: '#8fb0bc', s: '#587888', W: '#d8e8ee', k: '#0d0c0a' }],
  dh_huang: [['................', '................', '...........oo...', '.o.......ooSSo..', 'oSo...oooSSSSSo.', 'oSSoooSSSWWWSSSo', '.oSSSSSSWWWWWkSo', '.oSSSSSSSSSSSSSo', '.oSSsSsSsSsSsSo.', 'oSSoooosssssoo..', 'oSo....ooooo....', '.o..............', '................', '................', '................', '................'], { S: '#c6bfb1', s: '#736d64', W: '#f3ecdb', k: '#0d0c0a' }],
  dh_heluo: [['................', '.......ooo......', '......oRRRo.....', '.....oRkRRRo....', '.....oRRRRRo....', '......oRRRo.....', '..o.o.ooRoo.o.o.', '.oRoRoRRRRRoRoRo', '..oRRRRRRRRRRRo.', '.oRoRoRRRRRoRoRo', '..o.o.oRRRo.o.o.', '.....oRoRoRo....', '....oRo.o.oRo...', '....oo.....oo...', '................', '................'], { R: '#dc6350', k: '#0d0c0a' }],
  dh_dongyu: [['................', '.......oo.......', '......obbo......', '.....ooSSoo.....', '....oSWSSSWo....', '...oSWWSSWWSo...', '...oSWSSSSWSo...', '...oSWSSSSWSo...', '...oSWSSSSWSo...', '...osWSSSSWso...', '...osWSssSWso...', '...oskSssSksso..', '....osSooSso....', '.....oso.oso....', '......o...o.....', '................'], { S: '#8fa6b2', s: '#5c7482', W: '#eef6fa', k: '#0d0c0a', b: '#a57a4a' }],
  dh_pelt: [['................', '..o..o....o..o..', '..oWWo....oWWo..', '...oWWWWWWWWo...', '..oWWWWWWWWWWo..', '.oWWWSWWWWSWWWo.', '.oWWWWWWWWWWWWo.', '..oWWSWWWWWSWo..', '..oWWWWWWWWWWo..', '.oWWWWWWSWWWWWo.', '.oWWSWWWWWWSWWo.', '..oWWo....oWWo..', '..o..o....o..o..', '........oo......', '.........oo.....', '................'], { W: '#eef2f5', S: '#b8c4ce' }],
  dh_lian: [['................', '.......o........', '......oWo.......', '....o.oWo.o.....', '...oWooWooWo....', '...oWWoYoWWo....', '..ooWWYYYWWoo...', '.oWWWWYYYWWWWo..', '..oWWWWWWWWWo...', '...ooWWWWWoo....', '..kLLoooooLLk...', '.kLLLLkLkLLLLk..', '..kkLLLkLLLkk...', '....kkkkkkk.....', '................', '................'], { W: '#e8eef8', Y: '#ecd684', L: '#64873a', k: '#34481f' }],
  dh_jiu: [['................', '.......oo.......', '......oRRo......', '......oyyo......', '.....oyyyyo.....', '....ooooooo.....', '...oWWWWWWWo....', '..oWWwWWWWWWo...', '..oWwWWWWWWWo...', '..oWWWrrrWWWo...', '..oWWWrWrWWWo...', '..oWWWrrrWWWo...', '..oWWWWWWWWWo...', '...owWWWWWWo....', '....ooooooo.....', '................'], { W: '#f3ecdb', w: '#c6bfb1', R: '#b5382c', r: '#b5382c', y: '#c9a24a' }],
  dh_bone: [['................', '......oooo......', '.....oWWWWo.....', '....oWkWWkWo....', '....oWWWWWWo....', '....oWWkkWWo....', '.....oWWWWo.....', '......oWWo......', '.....oWWWWo.....', '....oWoWWoWo....', '....oWoWWoWo....', '.....oWWWWo.....', '......oWWo......', '.....oWWWWo.....', '.....oooooo.....', '................'], { W: '#f3ecdb', k: '#4b4640' }],
  dh_hat: [['................', '................', '.....oooooo.....', '....oBbbbbBo....', '...oBbbbbbbBo...', '...obbbbbbbbo...', '..oWWWWWWWWWWo..', '.oWWWwWWWwWWWWo.', '.oWwWWWWWWWwWWo.', '.oWWo......oWWo.', '.oWWo......oWWo.', '..oWo......oWo..', '...o........o...', '................', '................', '................'], { B: '#a57a4a', b: '#75502f', W: '#eee6d4', w: '#c8bca4' }],
  dh_coat: [['................', '....ooo..ooo....', '...oWWWooWWWo...', '..oWbbbWWbbbWo..', '.obbbbbWWbbbbbo.', 'obbBbbbWWbbbBbbo', 'obbobbbWWbbbobbo', 'oWWobbbWWbbboWWo', 'oWWobbbWWbbboWWo', '.oo.bbbWWbbb.oo.', '....bbbWWbbb....', '....bBbWWbBb....', '....oWWWWWWo....', '....oooooooo....', '................', '................'], { W: '#eee6d4', b: '#75502f', B: '#a57a4a' }],
  dh_boots: [['................', '................', '...oooo..oooo...', '..oWWWWooWWWWo..', '..oaaaao.oaaaao.', '..oaAaao.oaAaao.', '..oaaaao.oaaaao.', '..oaaaao.oaaaao.', '..oaaaao.oaaaao.', '..oaaaaoooaaaaoo', '..oaaaaaaoaaaaaao', '..oaaaaaaoaaaaaao', '...ooooooooooooo', '................', '................', '................'], { W: '#eee6d4', a: '#6f7566', A: '#a3a894' }],
  dh_pick: [['................', '..........o.....', '.........o5o....', '........o5o.....', '.......o5o......', '......o4o.......', '.....obo........', '....obo.........', '...obo..........', '..obo...........', '.obo............', '.oo.............', '................', '................', '................', '................'], { b: '#75502f', '4': '#9c958a', '5': '#c6bfb1' }],
  dh_tag: [['................', '.....oooooo.....', '....o2222222o...', '....o2kkkkk2o...', '....oyyyyyyyo...', '....oyGgGgGyo...', '....oyggGggyo...', '....oyGgggGyo...', '....oyygGgyyo...', '....oyyyyyyyo...', '....oyyyyyyyo...', '.....ooooooo....', '................', '................', '................', '................'], { y: '#c9a24a', G: '#93c9a8', g: '#2f5a45', k: '#2b2723', '2': '#4b4640' }]
};
for (const id in DH_ICON) ICON_FIX[id] = () => fixPX(DH_ICON[id][0].map(r => r.slice(0, 16)), Object.assign({ o: '#0d0c0a' }, DH_ICON[id][1]));

/* ---------- 畫面特效：冰面閃光、晴天雪地發亮、屋子與帳的煙、薄冰裂開的窟窿 ---------- */
function danhuFx(now, x0, y0, x1, y1, na, post) {
  if (post) return;
  // 踩裂的薄冰：一圈白邊的黑水（天亮前凍回去）
  for (const k of dhBrkList()) { const x = k % MW, y = (k / MW) | 0; if (x < x0 - 1 || x > x1 + 1 || y < y0 - 1 || y > y1 + 1) continue;
    const sx = x * 16 - camx, sy = y * 16 - camy; R(vg, '#e8f3f7', sx + 1, sy + 2, 14, 12); R(vg, '#14283a', sx + 2, sy + 3, 12, 10); R(vg, '#2a4a62', sx + 4 + ((now / 400) | 0) % 3, sy + 6, 4, 1); R(vg, '#7aa6ba', sx, sy + 7, 2, 1); R(vg, '#7aa6ba', sx + 14, sy + 5, 2, 1); }
  const wx = SHL_TIME.weatherHere(S.t), clear = wx === 'clear';
  // 冰面上一閃一閃的光點（晴天白天多）
  const tw = clear ? .05 : .015;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const t = GR[K(x, y)]; if (t !== G.DH_ICE && t !== G.DH_SNOW) continue; if (h2(x, y, 993) > (t === G.DH_ICE ? tw : tw * .4)) continue;
    const a = Math.pow(Math.max(0, Math.sin(now / 900 + h2(x, y, 994) * 6.28)), 6) * (1 - na); if (a < .1) continue;
    const sx = x * 16 - camx + 3 + (h2(x, y, 995) * 10 | 0), sy = y * 16 - camy + 3 + (h2(x, y, 996) * 10 | 0);
    R(vg, `rgba(255,255,255,${a})`, sx, sy, 1, 1); R(vg, `rgba(255,255,255,${a * .6})`, sx - 1, sy, 3, 1); R(vg, `rgba(255,255,255,${a * .6})`, sx, sy - 1, 1, 3);
  }
  // 屋頂、圓帳的白煙：慢慢往上飄、散開
  for (const [x, y] of DH_SMOKE) {
    if (x < x0 - 3 || x > x1 + 3 || y < y0 - 2 || y > y1 + 6) continue;
    for (let i = 0; i < 6; i++) {
      const T = 5200, u = (now + i * (T / 6) + x * 97) % T / T, sx = x * 16 + 8 - camx + Math.sin(u * 5 + i) * 3 + u * 10, sy = y * 16 - camy - u * 42, r = 3 + u * 7;
      vg.fillStyle = `rgba(236,240,244,${(1 - u) * .45})`; vg.beginPath(); vg.arc(sx, sy, r, 0, 6.29); vg.fill();
    }
  }
  if (clear && na < .3) R(vg, `rgba(255,255,255,${.07 * (1 - na * 3)})`, 0, 0, VW, VH);   // 晴天白天：雪地亮得刺眼
  else R(vg, `rgba(150,180,210,${.04 + na * .04})`, 0, 0, VW, VH);   // 其餘：整片罩一層冷藍
}
