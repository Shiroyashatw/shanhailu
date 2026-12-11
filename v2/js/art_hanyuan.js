'use strict';
/* 第 34 批 TD 北山・寒淵與冰窟的畫：
 * 地（比單狐更藍更暗的雪、踩實的雪路、岸邊一圈冰、寒淵的黑水（G.DEEP，只在這張圖照這裡畫）、凍土、屋裡的獸皮地；冰窟磨平的冰地、深層的暗冰），
 * 物件（冰窟口、山岩、祭壇、北海神像、淵邊的冰石、子神裂口、冰下獵的冰洞、雪窩、供冰台、冰部旗、鯨骨門柱、熬脂鍋、曬皮架、東關的木欄、扣下的鯨脂橇；
 *   冰窟裡的冰壁、洞口、冰柱、冰燈、議事冰台、冰室的存糧、骨器台、冰階、冰裡的影子、獸皮鋪），
 * 五種敵人的圖、物品圖示、北海冰部的徽記（白底，一條銜尾的魚）；村裡的屋子是雪磚砌的矮屋（包 drawWall）。
 * 物件編號 3950–3999；地 250–257。畫面特效（極光、淵上的白氣、守夜時淵裡浮上來的東西）在 map_hanyuan.js 的 hynFx。 */
Object.assign(G, { HYN_SNOW: 250, HYN_PACK: 251, HYN_RIM: 252, HYN_FLOOR: 253, HYN_SOIL: 254, HYN_CICE: 255, HYN_DEEPICE: 256 });
Object.assign(GC, { [G.HYN_SNOW]: '#c2d0dc', [G.HYN_PACK]: '#8e9cab', [G.HYN_RIM]: '#d8eef6', [G.HYN_FLOOR]: '#5a4e44', [G.HYN_SOIL]: '#4e5258', [G.HYN_CICE]: '#7ab8d4', [G.HYN_DEEPICE]: '#3a6a88' });
Object.assign(O, { HYN_MOUTH: 3950, HYN_CLIFF: 3951, HYN_ALTAR: 3952, HYN_STATUE: 3953, HYN_VIGIL: 3954, HYN_RIFT: 3955, HYN_HOLE: 3956, HYN_DEN: 3957,
  HYN_OFFER: 3958, HYN_BANNER: 3959, HYN_RIB: 3960, HYN_FATPOT: 3961, HYN_RACKS: 3962, HYN_BAR: 3963, HYN_SLED: 3964,
  HYN_CWALL: 3966, HYN_CEXIT: 3967, HYN_PILLAR: 3968, HYN_ILAMP: 3969, HYN_DAIS: 3970, HYN_STORE: 3971, HYN_BENCH: 3972, HYN_STAIR: 3973, HYN_STAIRUP: 3974,
  HYN_FROZEN: 3975, HYN_HIDE: 3976, GN_HYN_STONE: 3977 });
(function () {
  const d = (id, n, b, l, t, mini, s) => { ODEF[id] = { n, b: !!b, s: !!s, l: l || 0, t: t || '' }; if (mini) ODEF[id].mini = mini; };
  d(O.HYN_MOUTH, '冰窟', 1, 2, '', '#7ac8e8'); d(O.HYN_CLIFF, '山岩', 1, 0, '黑青的山岩，雪壓在每一道岩縫裡。', '#2e3640');
  d(O.HYN_ALTAR, '寒淵祭壇', 1, 0, '', '#e8f4fa'); d(O.HYN_STATUE, '北海神像', 1, 0, '', '#cfe8f4');
  d(O.HYN_VIGIL, '淵邊的冰石', 1, 0, '', '#a8d0e4'); d(O.HYN_RIFT, '子神裂口', 1, 0, '', '#0a0c12');
  d(O.HYN_HOLE, '冰下獵的冰洞', 1, 0, '', '#1a3448'); d(O.HYN_DEN, '雪窩', 1, 0, '', '#e8f0f6');
  d(O.HYN_OFFER, '供冰台', 1, 0, '', '#cfe4ee'); d(O.HYN_BANNER, '冰部旗', 1, 0, '白底的旗，畫著一條咬住自己尾巴的魚。北海冰部的旗。', '#eef4f8');
  d(O.HYN_RIB, '鯨骨門柱', 1, 0, '一根比人高的鯨肋骨插在冰裡，彎彎地朝外。另一根在門那頭。', '#e8e0cc');
  d(O.HYN_FATPOT, '熬脂鍋', 1, 3, '', '#e8672e'); d(O.HYN_RACKS, '曬皮架', 1, 0, '木架上繃著一張張海獸皮，油亮發黑，凍得像鐵板。', '#4a4a44');
  d(O.HYN_BAR, '東關的木欄', 0, 0, '', '#6a5440'); d(O.HYN_SLED, '扣下的鯨脂橇', 1, 0, '', '#8a7a5a');
  d(O.HYN_CWALL, '冰壁', 1, 0, '', '#1a3a52', 1); d(O.HYN_CEXIT, '洞口', 1, 0, '', '#e8f4fa');
  d(O.HYN_PILLAR, '冰柱', 1, 0, '從地上長到洞頂的一根冰柱，裡頭凍著一串串氣泡。', '#bfe2f0');
  d(O.HYN_ILAMP, '冰燈', 1, 4, '鑿空的冰塊裡點著鯨脂燈，冷白的光從冰裡透出來。', '#dff4ff');
  d(O.HYN_DAIS, '議事的冰台', 1, 0, '', '#e8f4fa'); d(O.HYN_STORE, '冰室的存糧', 1, 0, '凍魚、海獸肉一層一層碼在冰架上，硬得敲得響。冰部一冬的口糧。', '#8aa8b8');
  d(O.HYN_BENCH, '骨器台', 1, 0, '', '#d8ccb0'); d(O.HYN_STAIR, '往下的冰階', 1, 0, '', '#5a8aa8'); d(O.HYN_STAIRUP, '往上的冰階', 1, 0, '', '#8ac0d8');
  d(O.HYN_FROZEN, '冰裡的影子', 1, 0, '', '#3a5a72'); d(O.HYN_HIDE, '獸皮鋪', 0, 0, '冰地上鋪了三層海獸皮，睡在上頭不冷。');
  d(O.GN_HYN_STONE, '寒淵黑石', 1);
})();

/* ---------- 地 ---------- */
const HYG = { snow: ['#9fb2c4', '#afc0d0', '#bfcedb', '#cfdbe6', '#dde7ef'], pack: ['#7c8a99', '#8896a4', '#94a2af', '#a0acb8'], rim: ['#b4dcea', '#c6e6f1', '#d8eff7', '#e8f6fb'],
  deep: ['#05090c', '#081016', '#0b151c', '#0f1b24'], soil: ['#3e4248', '#484c52', '#52565c', '#5c6066'], floor: ['#4a4038', '#54483e', '#5e5246', '#685a4c'],
  cice: ['#5a9ab8', '#6aa8c4', '#7ab6d0', '#8ac4dc'], dice: ['#24445a', '#2c5068', '#345c74', '#3e6880'] };
function hynGround(g) {
  const W = MW * 16, H = MH * 16, img = g.getImageData(0, 0, W, H), dd = img.data, cache = {};
  const col = (h) => cache[h] || (cache[h] = rgb(h));
  const put = (o, c) => { dd[o] = c[0]; dd[o + 1] = c[1]; dd[o + 2] = c[2]; dd[o + 3] = 255; };
  const own = (t) => (t >= G.HYN_SNOW && t <= G.HYN_SOIL) || t === G.DEEP;
  const deepAt = (x, y) => inb(x, y) && GR[K(x, y)] === G.DEEP;
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
    const tx = px >> 4, ty = py >> 4, t = GR[K(tx, ty)]; if (!own(t)) continue;
    const o = (py * W + px) * 4, n = vnoise(px / 9, py / 9, 3951) * .6 + vnoise(px / 3, py / 3, 3952) * .3 + h2(px, py, 3953) * .1;
    if (t === G.HYN_SNOW) {   // 藍灰的雪：風吹出的斜紋更深，偶爾露一點黑石屑
      const drift = vnoise((px + py * .5) / 24, (py - px * .25) / 5, 3954);
      let c = HYG.snow[n < .3 ? 1 : n < .55 ? 2 : n < .8 ? 3 : 4]; if (drift > .74) c = HYG.snow[0]; else if (drift > .67) c = HYG.snow[1];
      if (h2(px >> 1, py >> 1, 3955) > .993) c = '#3a4450';
      put(o, col(c)); continue;
    }
    if (t === G.HYN_PACK) {   // 踩實的雪路：灰藍、雪橇的兩道轍
      let c = HYG.pack[n < .35 ? 0 : n < .6 ? 1 : n < .85 ? 2 : 3]; const i = px & 15, j = py & 15;
      const vert = ROAD[K(tx, Math.max(0, ty - 1))] && ROAD[K(tx, Math.min(MH - 1, ty + 1))] && !(ROAD[K(Math.max(0, tx - 1), ty)] && ROAD[K(Math.min(MW - 1, tx + 1), ty)]);
      if (vert ? (i === 3 || i === 12) : (j === 4 || j === 12)) c = '#6e7c8a';
      if (h2(px >> 1, py >> 1, 3956) > .975) c = '#dde6ee';
      put(o, col(c)); continue;
    }
    if (t === G.HYN_RIM) {   // 岸邊的冰：白、亮，挨著黑水的那一圈最白；細裂紋
      let c = HYG.rim[n < .3 ? 0 : n < .55 ? 1 : n < .8 ? 2 : 3];
      const cr = Math.abs(vnoise(px / 10, py / 10, 3957) - .5); if (cr < .014) c = '#86b8cc';
      if (vnoise(px / 26, py / 3, 3958) > .8) c = '#f4fbfd';
      put(o, col(c)); continue;
    }
    if (t === G.DEEP) {   // 寒淵的黑水：近乎全黑，偶爾一道墨綠的反光
      let c = HYG.deep[n < .35 ? 0 : n < .6 ? 1 : n < .85 ? 2 : 3];
      if (vnoise(px / 40, py / 4, 3959) > .82) c = '#12242c';
      put(o, col(c)); continue;
    }
    if (t === G.HYN_SOIL) {   // 凍土：黑灰，殘雪一塊一塊
      let c = HYG.soil[n < .35 ? 0 : n < .6 ? 1 : n < .85 ? 2 : 3]; if (vnoise(px / 8, py / 8, 3960) > .66) c = HYG.snow[2];
      put(o, col(c)); continue;
    }
    if (t === G.HYN_FLOOR) {   // 屋裡：夯實的土地鋪著獸皮，皮與皮的縫
      let c = HYG.floor[n < .35 ? 0 : n < .6 ? 1 : n < .85 ? 2 : 3]; const i = px & 15, j = py & 15; if ((i + j * 3) % 17 === 0 || j === 0) c = '#3a322c';
      put(o, col(c));
    }
  }
  g.putImageData(img, 0, 0);
  // 黑水的岸：挨著冰的那一格冰邊一道白唇，水那邊一道墨綠
  for (let ty = 0; ty < MH; ty++) for (let tx = 0; tx < MW; tx++) {
    const t = GR[K(tx, ty)], px = tx * 16, py = ty * 16;
    if (t === G.DEEP) {
      if (inb(tx, ty + 1) && !deepAt(tx, ty + 1)) { R(g, '#1a3a44', px, py + 13, 16, 1); R(g, '#2a5260', px, py + 14, 16, 2); }
      if (inb(tx - 1, ty) && !deepAt(tx - 1, ty)) R(g, '#1a3a44', px, py, 2, 16);
      if (inb(tx + 1, ty) && !deepAt(tx + 1, ty)) R(g, '#1a3a44', px + 14, py, 2, 16);
      continue;
    }
    if (t === G.HYN_RIM && deepAt(tx, ty - 1)) { R(g, '#ffffff', px, py, 16, 2); R(g, '#e8f6fb', px, py + 2, 16, 1); for (let x = 0; x < 16; x += 5) if (h2(tx * 4 + x, ty, 3961) < .5) R(g, '#ffffff', px + x, py - 1, 3, 1); }
  }
}
// 冰窟：磨平的冰地（斜斜的反光）、深層的暗冰；冰壁頂面深藍、南面透亮，冰裡有光有影
function hynCaveGround(g) {
  sflPaint(g, { wall: O.HYN_CWALL, void: '#03070c',
    floor: {
      [G.HYN_CICE]: (g, px, py, tx, ty) => {
        for (let j = 0; j < 16; j += 2) for (let i = 0; i < 16; i += 2) { const n = vnoise((px + i) / 9, (py + j) / 9, 3970); R(g, HYG.cice[Math.min(3, (n * 4) | 0)], px + i, py + j, 2, 2); }
        for (let i = 0; i < 16; i++) { const y = (i + (tx * 7 + ty * 3) % 16) % 16; if (((px + py + i) >> 3) % 5 === 0) R(g, 'rgba(240,250,255,.35)', px + i, py + y, 1, 1); }   // 斜斜的反光
        if (h2(tx, ty, 3971) < .1) R(g, '#c8eaf6', px + 3 + (h2(tx, ty, 3972) * 9 | 0), py + 5, 4, 1);
      },
      [G.HYN_DEEPICE]: (g, px, py, tx, ty) => {
        for (let j = 0; j < 16; j += 2) for (let i = 0; i < 16; i += 2) { const n = vnoise((px + i) / 7, (py + j) / 7, 3973); R(g, HYG.dice[Math.min(3, (n * 4) | 0)], px + i, py + j, 2, 2); }
        if (h2(tx, ty, 3974) < .12) { const x = px + 2 + (h2(tx, ty, 3975) * 10 | 0); R(g, '#0e1c26', x, py + 6, 3, 4); R(g, '#0e1c26', x + 1, py + 4, 1, 2); }   // 冰下的黑影
      }
    },
    top: (g, px, py, tx, ty) => { for (let j = 0; j < 16; j += 4) for (let i = 0; i < 16; i += 4) R(g, ['#0e2436', '#14304a', '#0a1c2c'][(h2(tx * 4 + i, ty * 4 + j, 3976) * 3) | 0], px + i, py + j, 4, 4); },
    face: (g, px, py, tx, ty) => {   // 南面：直的冰紋，一道亮一道暗，偶爾凍著一團影子
      for (let i = 0; i < 16; i++) { const v = vnoise((tx * 16 + i) / 5, ty, 3977); R(g, v < .35 ? '#3a7a9c' : v < .6 ? '#5a9cbc' : v < .8 ? '#8ac4dc' : '#c8eaf6', px + i, py, 1, 14); }
      R(g, 'rgba(255,255,255,.5)', px, py, 16, 1);
      if (h2(tx, ty, 3978) < .18) { const x = px + 3 + (h2(tx, ty, 3979) * 8 | 0); R(g, 'rgba(14,28,40,.55)', x, py + 3, 4, 8); R(g, 'rgba(14,28,40,.55)', x + 1, py + 1, 2, 2); }
      R(g, '#1a3a52', px, py + 14, 16, 2);
    }
  });
}

/* ---------- 村裡的屋：雪磚砌的矮屋（WALL_S 換色），窗是一道小縫透著火光 ---------- */
const HYN_WALLS = { [O.WALL_S]: { top: '#8ea2b2', top2: '#a8bac8', top3: '#6e8294', face: '#9cb0c0', face2: '#7a8ea0' } };
{ const dw = drawWall; drawWall = function (g, type, sx, sy, tx, ty, southWall, win) {
  const base = type === O.WIN_S ? O.WALL_S : type;
  if (CUR_MAP !== 'hanyuan' || !HYN_WALLS[base]) return dw(g, type, sx, sy, tx, ty, southWall, win);
  const P0 = WALLPAL[base]; WALLPAL[base] = HYN_WALLS[base];
  try { dw(g, base, sx, sy, tx, ty, southWall, win); } finally { WALLPAL[base] = P0; }
  R(g, '#f2f7fa', sx, sy - 8, 16, 3); R(g, '#dce6ee', sx, sy - 5, 16, 1);   // 牆頭厚厚的雪
  if (southWall) return;
  for (let y = 2; y < 14; y += 4) R(g, '#7a8ea0', sx, sy + y, 16, 1);   // 雪磚的橫縫
  if (type === O.WIN_S) { R(g, OUT, sx + 4, sy + 4, 8, 3); R(g, win === 1 ? '#f0a84a' : '#2a3440', sx + 5, sy + 5, 6, 1); }
}; }

/* ---------- 徽記：白底，一條咬住自己尾巴的藍魚，圈中一粒冰晶 ---------- */
const HYN_EMB = ['.bbbbbbbbbbbbbb.', 'bwwwwwwwwwwwwwwb', 'bwwwwwFFFFwwwwwb', 'bwwwFFllllFFwwwb', 'bwwFlwwwwwwFFwwb', 'bwwFwwwwwwwFkFwb', 'bwFlwwwwwwwwFFFb', 'bwFlwwwiwwwwwFwb',
  'bwFlwwiiiwwwfFwb', 'bwFlwwwiwwwffwwb', 'bwwFlwwwwwwFfwwb', 'bwwFFlwwwwFFwwwb', 'bwwwFFFllFFwwwwb', 'bwwwwwFFFFwwwwwb', 'bwwwwwwwwwwwwwwb', '.bbbbbbbbbbbbbb.'];
const HYN_EMB_PAL = { b: '#3a5a7a', w: '#eef4f8', F: '#2e6a9a', l: '#7ab0d0', k: '#0e1a24', f: '#9cc8e0', i: '#a8d4ea' };

/* ---------- 物件 ---------- */
function buildHanyuanSprites() {
  const sh = (g, x, y, w) => { R(g, 'rgba(20,34,52,.22)', x + 1, y, w - 2, 1); R(g, 'rgba(20,34,52,.28)', x, y + 1, w, 1); };
  const ice = (k) => k < .2 ? '#e6f4fa' : k < .45 ? '#bfe2f0' : k < .7 ? '#8cc4dc' : '#5a9cbc';
  const emb = (g, x, y, s) => { for (let r = 0; r < 16; r += s) for (let c = 0; c < 16; c += s) { const ch = HYN_EMB[r][c]; if (ch !== '.') R(g, HYN_EMB_PAL[ch], x + c / s, y + r / s, 1, 1); } };
  const rock = (g, x, y, w, h, s) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const n = vnoise((x + i) / 4, (y + j) / 4, s); R(g, n < .35 ? '#232a32' : n < .6 ? '#2e3640' : n < .82 ? '#3a4450' : '#4a5562', x + i, y + j, 1, 1); } };
  // 冰窟口：黑青的岩壁上一道藍冰的拱，裡頭冷光；三格寬
  defObj(O.HYN_MOUTH, 48, 40, 1, 2, (g, v, f) => {
    rock(g, 0, 4, 48, 36, 3990); R(g, '#eef3f6', 0, 2, 48, 4); for (let x = 0; x < 48; x += 3) if (h2(x, 1, 3991) < .6) R(g, '#f8fbfd', x, 1, 2, 2);
    for (let y = 10; y < 40; y++) { const w = Math.round(15 - Math.max(0, 20 - y) * .55); R(g, OUT, 24 - w - 2, y, w * 2 + 4, 1); R(g, ice((y - 10) / 40), 24 - w - 1, y, w * 2 + 2, 1); }
    for (let y = 14; y < 40; y++) { const w = Math.round(10 - Math.max(0, 22 - y) * .5); if (w > 0) R(g, y < 26 ? '#2a6a8e' : '#3a86aa', 24 - w, y, w * 2, 1); }
    R(g, f ? 'rgba(220,246,255,.55)' : 'rgba(220,246,255,.4)', 18, 24, 12, 16);
    for (const x of [13, 20, 28, 34]) R(g, '#e6f8ff', x, 10 + (x % 3), 1, 5 + (x % 4));   // 洞口垂的冰柱
    R(g, OUT, 20, 4, 8, 7); R(g, '#eef4f8', 21, 5, 6, 5); emb(g, 22, 5, 4);
  });
  OBJSPR[O.HYN_MOUTH].ox = 0; OBJSPR[O.HYN_MOUTH].oy = -24;
  // 山岩：黑青的大石，頂上壓雪
  defObj(O.HYN_CLIFF, 16, 26, 3, 1, (g, v) => {
    const top = [6, 3, 9][v]; rock(g, 0, top, 16, 26 - top, 3992 + v); R(g, OUT, 0, top - 1, 16, 1);
    for (let x = 0; x < 16; x++) { const h = 2 + Math.round(Math.sin(x * .7 + v) * 1.2); R(g, '#e6eef4', x, top - 1, 1, h); R(g, '#ffffff', x, top - 1, 1, 1); }
    if (v === 1) R(g, '#dbe6ee', 4, 14, 6, 1);
  });
  // 寒淵祭壇：冰磚砌的方壇，壇上一隻石碗盛著凍住的魚
  defObj(O.HYN_ALTAR, 32, 24, 1, 2, (g, v, f) => {
    sh(g, 1, 21, 30); R(g, OUT, 2, 8, 28, 14); for (let y = 9; y < 21; y++) R(g, ice((y - 9) / 14), 3, y, 26, 1); for (let x = 3; x < 29; x += 6) R(g, '#8cc4dc', x, 9, 1, 12); R(g, '#8cc4dc', 3, 15, 26, 1);
    R(g, '#f8fbfd', 2, 7, 28, 2); R(g, OUT, 10, 3, 12, 5); R(g, '#3a4450', 11, 4, 10, 3); R(g, '#9cb8c8', 13, 3, 6, 2); R(g, '#e8eef2', 14, 2, 4, 1);
    if (f) R(g, 'rgba(240,248,252,.5)', 15, 0, 2, 2);
  });
  OBJSPR[O.HYN_ALTAR].ox = 0;
  // 北海神像：半身的冰雕，臉是一團磨不平的霧
  defObj(O.HYN_STATUE, 24, 44, 1, 1, (g) => {
    sh(g, 2, 41, 20); R(g, OUT, 4, 30, 16, 12); R(g, '#a8d0e4', 5, 31, 14, 10);
    for (let y = 8; y < 31; y++) { const w = Math.round(4 + Math.min(y - 8, 14) * .5); R(g, OUT, 12 - w - 1, y, w * 2 + 2, 1); R(g, ice((y - 8) / 30 + .15), 12 - w, y, w * 2, 1); }
    blob(g, 12, 7, 5, 6, 3993, [OUT, '#c8e4f0', '#dff0f8', '#f2fafd']);
    R(g, 'rgba(230,240,246,.9)', 9, 4, 6, 6); R(g, 'rgba(180,200,212,.7)', 10, 6, 4, 2);   // 臉：一團霧
    for (const x of [6, 17]) R(g, '#7ab0c8', x, 18, 1, 10);
  });
  // 淵邊的冰石：一塊比人矮的冰，上頭被人站出兩個腳窩
  defObj(O.HYN_VIGIL, 16, 18, 1, 1, (g) => {
    sh(g, 1, 15, 14); blob(g, 8, 11, 7, 5.6, 3994, [OUT, '#8cc4dc', '#bfe2f0', '#e6f4fa']); R(g, '#6aa0bc', 5, 9, 2, 1); R(g, '#6aa0bc', 9, 9, 2, 1); R(g, '#ffffff', 4, 7, 5, 1);
  });
  // 子神裂口：冰面上一道黑口，邊上釘著三根封樁、拉著草繩
  defObj(O.HYN_RIFT, 48, 24, 1, 2, (g, v, f) => {
    for (let x = 2; x < 46; x++) { const w = Math.round(5 - Math.abs(x - 24) * .18 + Math.sin(x * .9) * 1.2); if (w <= 0) continue; R(g, '#cfe4ee', x, 12 - w - 1, 1, w * 2 + 2); R(g, '#000000', x, 12 - w, 1, w * 2); if (x % 7 === 3) R(g, '#1a2a3a', x, 12 - w, 1, 2); }
    for (const x of [6, 24, 42]) { R(g, OUT, x, 1, 3, 16); R(g, '#6a5440', x + 1, 2, 1, 14); R(g, '#e8e0cc', x, 1, 3, 1); }
    for (let x = 7; x < 43; x++) R(g, '#c8a860', x, 4 + Math.round(Math.abs(Math.sin((x - 7) / 18 * Math.PI)) * 3), 1, 1);
    if (f) R(g, 'rgba(120,150,180,.35)', 22, 9, 4, 4);
  });
  OBJSPR[O.HYN_RIFT].ox = 0;
  // 冰下獵的冰洞：鑿開的圓洞，旁邊插一根骨樁、拴著繩；v1 有人用過（線下著）
  defObj(O.HYN_HOLE, 16, 20, 2, 2, (g, v, f) => {
    blob(g, 8, 14, 7, 4.6, 3995, ['#cfe4ee', '#e6f4fa', '#d8ecf4', '#ffffff']); blob(g, 8, 14, 4.8, 3, 3996, ['#02060a', '#061018', '#0a1822', '#0e2030']);
    R(g, '#3a6a86', 6 + f, 14, 3, 1); R(g, OUT, 13, 2, 2, 14); R(g, '#e8e0cc', 13, 3, 1, 12);
    for (let i = 0; i < 6; i++) R(g, '#a89870', 12 - i, 6 + i, 1, 1);
    if (v) R(g, '#c8c0b0', 8, 8, 1, 6);
  });
  // 雪窩：雪堆裡挖出的一個洞口，背風
  defObj(O.HYN_DEN, 32, 20, 1, 1, (g) => {
    blob(g, 16, 12, 15, 8, 3997, ['#9fb2c4', '#dde7ef', '#cfdbe6', '#f4f8fb']); blob(g, 16, 14, 5, 3.6, 3998, ['#24303c', '#1a2430', '#2e3a48', '#3a4858']);
    R(g, '#ffffff', 6, 5, 12, 1);
  });
  OBJSPR[O.HYN_DEN].ox = 0;
  // 供冰台：冰上一圈小石，v1 擺著一碗供品
  defObj(O.HYN_OFFER, 16, 16, 2, 1, (g, v) => {
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; R(g, '#3a4450', 7 + Math.round(Math.cos(a) * 5), 9 + Math.round(Math.sin(a) * 3), 2, 2); }
    if (v) { R(g, OUT, 5, 6, 6, 4); R(g, '#8a6a48', 6, 7, 4, 2); R(g, '#c8b090', 6, 6, 4, 1); }
  });
  // 冰部旗：白底，銜尾的魚，旗桿是一根骨
  defObj(O.HYN_BANNER, 16, 34, 1, 2, (g, v, f) => {
    sh(g, 2, 32, 8); R(g, OUT, 2, 2, 3, 31); R(g, '#e8e0cc', 3, 3, 1, 29); R(g, '#e8e0cc', 1, 1, 5, 2);
    for (let x = 0; x < 12; x++) { const dy = Math.round(Math.sin(x * .5 + f * 1.6) * 1.2); R(g, OUT, 4 + x, 3 + dy, 1, 14); R(g, '#eef4f8', 4 + x, 4 + dy, 1, 12); if (x % 2 === 0) for (let r = 0; r < 16; r += 2) { const ch = HYN_EMB[r][x + 2]; if (ch && ch !== '.' && ch !== 'w' && ch !== 'b') R(g, HYN_EMB_PAL[ch], 4 + x, 4 + dy + r * 12 / 16, 2, 1); } }
  });
  // 鯨骨門柱：0 左、1 右（彎向門外）
  defObj(O.HYN_RIB, 16, 36, 2, 1, (g, v) => {
    sh(g, 2, 33, 12);
    for (let y = 2; y < 34; y++) { const x = (v ? 4 : 9) + Math.round((v ? 1 : -1) * Math.sin((y - 2) / 32 * Math.PI) * 4); R(g, OUT, x - 1, y, 4, 1); R(g, '#e8e0cc', x, y, 2, 1); R(g, '#c8bca4', x + (v ? 1 : 0), y, 1, 1); }
    R(g, '#f6f8fa', v ? 3 : 8, 1, 4, 2);
  });
  // 熬脂鍋：石灶上一口大鐵鍋，鍋裡黃油翻滾
  defObj(O.HYN_FATPOT, 16, 22, 1, 3, (g, v, f) => {
    sh(g, 1, 19, 14); R(g, OUT, 1, 12, 14, 8); R(g, '#3a4450', 2, 13, 12, 6); flame(g, 5, 19, f % 2, 0);
    R(g, OUT, 2, 7, 12, 6); R(g, '#24282e', 3, 8, 10, 4); R(g, '#e0b860', 3, 8, 10, 2); R(g, '#f6d890', 4 + f * 2, 8, 2, 1);
    R(g, 'rgba(240,240,230,.4)', 5 + f, 2, 4, 4);
  });
  // 曬皮架
  defObj(O.HYN_RACKS, 16, 28, 2, 1, (g, v) => {
    sh(g, 1, 25, 14); for (const x of [1, 13]) { R(g, OUT, x, 4, 2, 22); R(g, '#6a5440', x, 5, 1, 20); }
    R(g, OUT, 1, 4, 14, 2); R(g, '#7a6248', 2, 4, 12, 1);
    R(g, OUT, 3, 6, 10, v ? 15 : 12); R(g, v ? '#4a4a44' : '#5a5448', 4, 7, 8, v ? 13 : 10); R(g, '#6a6458', 5, 8, 2, 4); R(g, '#3a3a34', 9, 12, 2, 3); R(g, '#eef3f6', 3, 6, 10, 1);
  });
  // 東關的木欄：一根抬起來的橫木（走得過，玄武兵會攔）
  defObj(O.HYN_BAR, 16, 28, 1, 1, (g) => {
    sh(g, 5, 25, 6); R(g, OUT, 6, 8, 4, 18); R(g, '#3a3a40', 7, 9, 2, 16);
    for (let i = 0; i < 12; i++) { R(g, OUT, 6 + i, 8 - i, 3, 3); R(g, i % 4 < 2 ? '#c8442a' : '#e8eef2', 7 + i, 8 - i, 1, 1); }
    R(g, '#eef3f6', 6, 7, 4, 1);
  });
  // 扣下的鯨脂橇：雪橇上綁著三個木桶，桶上烙著銜尾魚
  defObj(O.HYN_SLED, 32, 22, 1, 1, (g) => {
    R(g, 'rgba(30,40,60,.22)', 1, 19, 30, 3);
    for (let x = 2; x < 30; x++) R(g, '#e8e0cc', x, 18 - (x < 5 ? 5 - x : 0), 1, 1); R(g, OUT, 2, 15, 26, 3); R(g, '#6a5440', 3, 15, 24, 2);
    for (const x of [4, 12, 20]) { R(g, OUT, x, 5, 8, 11); R(g, '#8a6a48', x + 1, 6, 6, 9); R(g, '#4a3a2a', x + 1, 8, 6, 1); R(g, '#4a3a2a', x + 1, 12, 6, 1); R(g, '#2e6a9a', x + 3, 9, 2, 2); }
    R(g, '#eef3f6', 4, 4, 24, 1);
  });
  OBJSPR[O.HYN_SLED].ox = 0;
  /* ---- 冰窟裡 ---- */
  // 洞口（裡面看）：一道冰縫，外頭是雪光
  defObj(O.HYN_CEXIT, 32, 26, 1, 1, (g) => {
    R(g, OUT, 3, 2, 26, 24); for (let y = 3; y < 26; y++) { const w = Math.round(11 - Math.abs(y - 16) * .35); R(g, y < 8 ? '#ffffff' : '#dce8f0', 16 - w, y, w * 2, 1); }
    R(g, '#a8c8d8', 5, 20, 22, 6); R(g, '#8ac4dc', 13, 23, 6, 2);
  });
  OBJSPR[O.HYN_CEXIT].ox = 0;
  // 冰柱：一根到頂的透明冰柱，裡頭氣泡
  defObj(O.HYN_PILLAR, 16, 40, 2, 1, (g, v) => {
    sh(g, 2, 37, 12); for (let y = 0; y < 38; y++) { const w = 4 + Math.round(Math.abs(Math.sin(y * .15 + v)) * 1.5) + (y > 32 ? 1 : 0); R(g, OUT, 8 - w - 1, y, w * 2 + 2, 1); R(g, ice(.2 + (y % 9) / 18), 8 - w, y, w * 2, 1); R(g, '#ffffff', 8 - w + 1, y, 1, 1); }
    for (let i = 0; i < 6; i++) R(g, '#e8f8ff', 6 + (h2(i, v, 3999) * 4 | 0), 4 + i * 5, 1, 1);
  });
  // 冰燈：冰塊裡一點冷白的火
  defObj(O.HYN_ILAMP, 16, 22, 1, 3, (g, v, f) => {
    sh(g, 2, 19, 12); R(g, OUT, 3, 6, 10, 14); R(g, '#a8d8ec', 4, 7, 8, 12); R(g, '#d8f0fa', 4, 7, 3, 12);
    R(g, f === 1 ? '#ffffff' : '#e8f8ff', 7, 10 - (f % 2), 2, 4); R(g, 'rgba(255,255,255,.6)', 6, 9, 4, 6); R(g, '#f6fbfd', 3, 5, 10, 2);
  });
  // 議事的冰台：三格寬的冰階台，正中一張鋪著白皮的冰座，背後立著銜尾魚
  defObj(O.HYN_DAIS, 48, 40, 1, 2, (g, v, f) => {
    sh(g, 1, 37, 46); R(g, OUT, 1, 22, 46, 16); for (let y = 23; y < 37; y++) R(g, ice((y - 23) / 16 + .1), 2, y, 44, 1); for (const y of [27, 32]) R(g, '#ffffff', 2, y, 44, 1);
    R(g, OUT, 16, 6, 16, 18); R(g, '#bfe2f0', 17, 7, 14, 16); R(g, '#e8e4d8', 18, 15, 12, 7); R(g, '#c8c0b0', 18, 20, 12, 2);
    R(g, OUT, 18, 0, 12, 8); R(g, '#eef4f8', 19, 1, 10, 6); emb(g, 20, 0, 2);
    for (const x of [6, 39]) { R(g, OUT, x, 14, 4, 9); R(g, '#a8d8ec', x + 1, 15, 2, 7); R(g, f ? '#ffffff' : '#e8f8ff', x + 1, 15 + f, 2, 2); }
  });
  OBJSPR[O.HYN_DAIS].ox = 0; OBJSPR[O.HYN_DAIS].oy = -24;
  // 冰室的存糧：冰架上碼著凍魚與肉塊
  defObj(O.HYN_STORE, 16, 26, 2, 1, (g, v) => {
    sh(g, 1, 23, 14); R(g, OUT, 1, 3, 14, 21); R(g, '#8cc4dc', 2, 4, 12, 19); for (const y of [9, 15, 21]) R(g, '#5a9cbc', 2, y, 12, 1);
    for (let r = 0; r < 3; r++) for (let i = 0; i < 3; i++) { const x = 3 + i * 4, y = 5 + r * 6; if (v && r === 1) { R(g, '#8a3a32', x, y + 1, 3, 3); R(g, '#e8d0c0', x, y + 1, 3, 1); } else { R(g, '#9aa8b0', x, y + 1, 3, 2); R(g, '#5a6870', x + 2, y + 1, 1, 2); } }
  });
  // 骨器台：一塊鯨骨案，上頭擺著骨矛頭、刮刀、半張皮
  defObj(O.HYN_BENCH, 32, 22, 1, 1, (g) => {
    sh(g, 1, 19, 30); R(g, OUT, 1, 8, 30, 10); R(g, '#e8e0cc', 2, 9, 28, 8); R(g, '#c8bca4', 2, 15, 28, 2);
    for (const x of [4, 26]) { R(g, OUT, x, 17, 3, 4); R(g, '#c8bca4', x + 1, 17, 1, 3); }
    R(g, '#f6f2e8', 5, 7, 8, 2); R(g, '#3a4450', 12, 7, 2, 2); R(g, '#5a5448', 17, 6, 9, 5); R(g, '#6a6458', 18, 7, 3, 2); R(g, '#9aa2ac', 27, 5, 1, 4);
  });
  OBJSPR[O.HYN_BENCH].ox = 0;
  // 冰階：往下（黑）、往上（亮）
  defObj(O.HYN_STAIR, 16, 16, 1, 1, (g) => { for (let i = 0; i < 5; i++) { R(g, ['#8ac4dc', '#5a9cbc', '#3a7a9c', '#1a4a6a', '#0a1c2c'][i], 1 + i, 2 + i * 3, 14 - i * 2, 3); R(g, 'rgba(255,255,255,.4)', 1 + i, 2 + i * 3, 14 - i * 2, 1); } });
  defObj(O.HYN_STAIRUP, 16, 16, 1, 1, (g) => { for (let i = 0; i < 5; i++) { R(g, ['#0a1c2c', '#1a4a6a', '#3a7a9c', '#5a9cbc', '#bfe2f0'][i], 5 - i, 2 + i * 3, 6 + i * 2, 3); R(g, 'rgba(255,255,255,.45)', 5 - i, 2 + i * 3, 6 + i * 2, 1); } });
  // 冰裡的影子：一塊大冰，裡頭凍著一個看不清的東西（v 三種）
  defObj(O.HYN_FROZEN, 16, 30, 3, 1, (g, v) => {
    sh(g, 1, 27, 14); R(g, OUT, 1, 2, 14, 26); for (let y = 3; y < 27; y++) R(g, ice(.35 + (y % 11) / 30), 2, y, 12, 1);
    const S = [[[6, 8, 4, 12], [5, 6, 6, 3]], [[4, 12, 8, 6], [9, 9, 3, 4]], [[7, 6, 2, 16], [4, 10, 8, 2]]][v];
    for (const [x, y, w, h] of S) R(g, 'rgba(10,20,30,.7)', x, y, w, h);
    R(g, 'rgba(255,255,255,.6)', 3, 4, 1, 20);
  });
  // 寒淵黑石（採集點）：冰上露出一塊黑得發亮的石頭
  defObj(O.GN_HYN_STONE, 16, 16, 1, 2, (g, v, f) => {
    blob(g, 8, 11, 6, 4.4, 3980, ['#0a0e12', '#2a3644', '#14181e', '#0e1216']); R(g, '#5a7a90', 5, 9, 2, 1); if (f) R(g, '#c8e8ff', 10, 8, 1, 1);
  });
}
{ const BR0 = buildRoadSprites; buildRoadSprites = function () { BR0(); buildHanyuanSprites(); }; }

/* ---------- 敵人（朝右，16×16；名字帶 hyn_ 的由這裡畫） ---------- */
// 孰湖：馬身而鳥翼，人面蛇尾；狕：狀如豹而文首；淵影：從黑水裡上來的影子；凍醒的東西：冰殼裡的人形；冰中影：深層的首領
const HYN_SPR = {
  shuhu: [['......oo........', '.....owwo....oo.', '....owwWwo..ohho', '...owwWWwo.ohffo', '..owwWWWwo.offko', '.owwWWWWwoboffo.', '.oowWWWoobbbfo..', 'tt.oooobbbbbo...',
    'tTt.obbbbbbbo...', '.tTobBbbbbBbo...', '..tobbBBBBbbo...', '...obo.ooo.obo..', '...obo.....obo..', '...ouo.....ouo..', '...oo......oo...', '................'],
  ['................', '.............oo.', '............ohho', '...........ohffo', '..........offko.', '.....oooooboffo.', '..owwwwwbbbbfo..', 'tt.owWWWbbbbo...',
    'tTtowWWWWbbbo...', '.tTobWWWWWBbo...', '..tobbBBBBbbo...', '...obo.ooo.obo..', '..obo......obo..', '..ouo......ouo..', '..oo........oo..', '................']],
  yao: [['................', '................', '...........oo.o.', '..........opspo.', '.........opsppso', '.........osppkso', '.ooooooooyspppo.', 'oyysyysyyyysoo..',
    'oyyyyyyyyyyyo...', '.osYyysYyysYo...', '.oYYYYYYYYYYo...', '.oyo.oyo.oyoyo..', '.oyo.oyo..oyyo..', '.ooo.ooo...ooo..', '................', '................'],
  ['................', '...........oo.o.', '..........opspo.', '.........opsppso', '.........osppkso', '.ooooooooyspppo.', 'oyysyysyyyysoo..', 'oyyyyyyyyyyyo...',
    '.osYyysYyysYo...', '.oYYYYYYYYYYo...', '..oyo.oyooyo....', '.oyo...oyo.oyo..', '.ooo...ooo.ooo..', '................', '................', '................']],
  yuan: [['.....DDDDD......', '....DddddDD.....', '...DdwdddwdD....', '...DdddddddD....', '..DDdddddddDD...', '.DdDdddddddDdD..', 'Dd.DdddddddD.dD.', 'Dd.DdddddddD.dD.',
    'r..DdddddddD..r.', '...DdddddddD....', '...DddDDDddD....', '...DdD...DdD....', '..sDdD...DdDs...', '.sssDsssssDsss..', '..ssssssssssss..', '....r....r......'],
  ['......DDDDD.....', '.....DddddDD....', 'Dd..DdwdddwdD.dD', 'Dd..DdddddddD.dD', '.DdDDdddddddDDd.', '..DDdddddddddD..', '....DdddddddD...', '....DdddddddD...',
    '...rDdddddddD...', '....DdddddddD..r', '....DddDDDddD...', '....DdD...DdD...', '...sDdD...DdDs..', '..sssDsssssDsss.', '...ssssssssssss.', '.......r.....r..']],
  frozen: [['......iii.......', '.....iIIIi..i...', '....iIbbbIi.iI..', '....iIbebIi.iI..', '...iiIbbbIii.i..', '..iIIbbbbbIIi...', '.iIbbbBBBbbbIi..', '.iIbBbBBBbBbIi..',
    '..iIbbBBBbbIi...', '...iIbbbbbIi....', '...iIbbIbbIi....', '...iIbbiibbIi...', '..iIbbi..ibbIi..', '..iIIi....iIIi..', '..iii......iii..', '................'],
  ['................', '......iii.......', '.....iIIIi..i...', '....iIbbbIi.iI..', '....iIbebIi.iI..', '..iiiIbbbIiii...', '.iIIbbbbbbbIIi..', 'iIbbbBBBBBbbbIi.',
    '.iIbBbBBBbBbIi..', '..iIbbBBBbbIi...', '...iIbbbbbIi....', '...iIbbIbbIi....', '..iIbbi..ibbIi..', '..iIIi....iIIi..', '..iii......iii..', '................']]
};
HYN_SPR.lord = HYN_SPR.frozen;
const HYN_PAL = {
  shuhu: { o: OUT, b: '#c8c0b0', B: '#9a9284', w: '#e8eef2', W: '#a8b8c4', f: '#e0c0a0', k: '#1a1a1a', h: '#2a2a30', t: '#5a7a6a', T: '#3a5a4a', u: '#3a3430' },
  yao: { o: OUT, y: '#d8a040', Y: '#a87020', s: '#3a2a1a', p: '#f0e0b0', k: '#1a1a1a' },
  yuan: { D: '#1c3240', d: '#0a141a', w: '#d8f0f8', r: '#3a6a80', s: 'rgba(20,40,52,.55)' },
  frozen: { i: '#bfe2f0', I: '#7ab8d4', b: '#4a5a6a', B: '#2a3440', e: '#e8f8ff' },
  lord: { i: '#e0f4ff', I: '#3a7aa8', b: '#1a2a3a', B: '#0a1018', e: '#ff6a5a' }
};
const HYN_SPRC = {};
function hynSprite(id, now) {
  const fs = HYN_SPR[id], sp = id === 'yao' ? 220 : id === 'yuan' ? 640 : id === 'shuhu' ? 300 : 520, f = ((now / sp) | 0) % fs.length, key = id + f;
  if (!HYN_SPRC[key]) { const [c, g] = mkc(16, 16); PX(g, fs[f], HYN_PAL[id], 0, 0); HYN_SPRC[key] = c; }
  return HYN_SPRC[key];
}
const HYN_FOEZZ = { hyn_shuhu: 'shuhu', hyn_yao: 'yao', hyn_yuan: 'yuan', hyn_frozen: 'frozen', hyn_lord: 'lord' };
for (const m in HYN_FOEZZ) FOE_SPR[m] = { zz: m };
// 冰部的戰士（冰窟翻臉時）：海獸皮、白紋、骨矛
FOE_SPR.hyn_warrior = { head: 'furcap', hat: '#d8d4c8', hair: '#1a1a1e', skin: 2, body: 'furcoat', cloth: '#5a5a52', trim: '#eef2f4', pants: '#3a3830', paint: '#eef2f4', earring: 1, hand: 'spear', build: 'stout' };
{ const ZS0 = zzSprite; zzSprite = function (id, now) { return HYN_FOEZZ[id] ? hynSprite(HYN_FOEZZ[id], now) : ZS0(id, now); }; }

/* ---------- 物品圖示（16×16，接 icons_fix.js 的 ICON_FIX） ---------- */
const HYN_ICON = {
  hyn_coat: [['................', '....ooo..ooo....', '...oWWWooWWWo...', '..oggggWWggggo..', '.oggggGWWGggggo.', 'oggGgggWWgggGggo', 'oggogggWWgggoggo', 'oWWogggWWgggoWWo', 'oWWogGgWWgGgoWWo', '.oo.gggWWggg.oo.', '....gggWWggg....', '....gGgWWgGg....', '....oWWWWWWo....', '....oooooooo....', '................', '................'], { W: '#eef2f4', g: '#5a5a52', G: '#3a3a34' }],
  hyn_fat: [['................', '................', '.....oooooo.....', '....oWWWWWWo....', '...oYYYYYYYYo...', '...oYyyyyyyYo...', '...oYyWyyyyYo...', '...oYyyyyyyYo...', '...oYyyyyWyYo...', '...oYyyyyyyYo...', '...oYYYYYYYYo...', '...okkkkkkkko...', '....oooooooo....', '................', '................', '................'], { W: '#f6eecc', Y: '#c8a050', y: '#e8c870', k: '#6a5440' }],
  hyn_lamp: [['................', '......oooo......', '.....oWWWWo.....', '....oWiiiiWo....', '...oWiiFFiiWo...', '...oWiFYYFiWo...', '...oWiFYYFiWo...', '...oWiiFFiiWo...', '...oWiiiiiiWo...', '...oWiiiiiiWo...', '....oWiiiiWo....', '....oooooooo....', '.....okkkko.....', '................', '................', '................'], { W: '#e6f4fa', i: '#a8d8ec', F: '#e8f8ff', Y: '#ffffff', k: '#6a5440' }],
  hyn_spear: [['..............o.', '.............oSo', '............oSSo', '...........oSSo.', '..........oWWo..', '.........oWWo...', '........oWWo....', '.......oWWo.....', '......oWWo......', '.....oWWo.......', '....oWWo........', '...oWWo.........', '..oWWo..........', '.oWWo...........', '.oWo............', '..o.............'], { S: '#f6f2e8', W: '#c8bca4' }],
  hyn_stone: [['................', '................', '................', '.....ooooo......', '....okkkkko.....', '...okkBkkkkko...', '..okkBWkkkkkko..', '..okkkkkkkBkko..', '..okkkkkkkkkko..', '..okkkBkkkkko...', '...okkkkkkko....', '....ooooooo.....', '................', '................', '................', '................'], { k: '#14181e', B: '#3a5a72', W: '#c8e8ff' }],
  hyn_urchin: [['................', '....o..o..o.....', '..o..oSoSo..o...', '...oSSSSSSSo....', '.o.SSPPPPPSS.o..', '..oSPPPPPPPSo...', '.oSSPPpPPPPSSo..', '..oSPPPPPpPSo...', '.o.SSPPPPPSS.o..', '...oSSSSSSSo....', '..o..oSoSo..o...', '....o..o..o.....', '................', '................', '................', '................'], { S: '#3a2a4a', P: '#c8a8d8', p: '#e8f0f8' }],
  hyn_hide: [['................', '..oo........oo..', '.oggo......oggo.', '..oggggggggggo..', '...ogGggggGgo...', '...oggggggggo...', '..oggggGgggggo..', '..oggggggggggo..', '..ogGgggggGggo..', '...oggggggggo...', '...oggggggggo...', '..oggo....oggo..', '.oggo......oggo.', '..oo........oo..', '................', '................'], { g: '#5a5a52', G: '#7a7468' }],
  hyn_seal: [['................', '................', '...........ooo..', '..........ogggo.', '.........ogkgggo', '.........oggggWo', '..oooooooggggo..', '.oggggggggggo...', 'ogGgggGggggo....', 'ogggggggggo.....', '.oggggggggo.....', 'o.ooooooo.......', 'oo..............', '................', '................', '................'], { g: '#6a6a62', G: '#8a8478', k: '#0a0a0a', W: '#e8e8e0' }],
  hyn_token: [['................', '......oooo......', '.....o.oo.o.....', '....oWWWWWWo....', '...oWwwwwwwWo...', '...oWwFFFFwWo...', '...oWFwwwwFWo...', '...oWFwiwwFWo...', '...oWFwwwfFWo...', '...oWwFFFFwWo...', '....oWWWWWWo....', '.....oooooo.....', '.......oo.......', '.......bb.......', '......b..b......', '................'], { W: '#e8e0cc', w: '#f6f2e8', F: '#2e6a9a', i: '#a8d4ea', f: '#9cc8e0', b: '#3a5a7a' }],
  hyn_offer: [['................', '................', '......oooo......', '.....oWWWWo.....', '....oWfffWWo....', '...oWffkffWWo...', '..oooooooooooo..', '..oBBBBBBBBBBo..', '...oBbbbbbbBo...', '....oBBBBBBo....', '.....oooooo.....', '................', '................', '................', '................', '................'], { W: '#e6f4fa', f: '#9aa8b0', k: '#3a4450', B: '#8a6a48', b: '#6a5440' }],
  hyn_cargo: [['................', '.....oooooo.....', '....oBBBBBBo....', '...oBbbbbbbBo...', '...okkkkkkkko...', '...oBbbFFbbBo...', '...oBbFbbFbBo...', '...oBbbFFbbBo...', '...okkkkkkkko...', '...oBbbbbbbBo...', '...oBBBBBBBBo...', '....oooooooo....', '................', '................', '................', '................'], { B: '#8a6a48', b: '#6a5440', k: '#3a2a1e', F: '#2e6a9a' }]
};
for (const id in HYN_ICON) ICON_FIX[id] = () => fixPX(HYN_ICON[id][0].map(r => r.slice(0, 16)), Object.assign({ o: '#0d0c0a' }, HYN_ICON[id][1]));
