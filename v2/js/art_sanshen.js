'use strict';
/* V2-TE 海外・三身國的畫：地（灰藍的靜海、灰白沙、白石板街、白磁磚的醫館地、冷灰的工坊地、巨像腳下的暖色老石、灰木碼頭、外村與廢料場的灰土、淡色鹽草）、
 * 物件（一首三身的石巨像、驗身台、冷白燈、門牌、蓋布的台子、玻璃缸、器械牆、候診長椅、問診桌、藥浴池、換骨樓旗、沖上岸的東西、白礁、外村矮屋、
 * 要找回的失敗品、藥櫃、鋪子的檯子、白皮樹、白石、骨渣堆、海船）、敵人（多手的失敗品、走不直的失敗品、骨機關、白殼海蟹、海鳥、三足龜）、物品圖示、
 * 本地人一處不對稱（一隻手特別長、一隻眼睛反光、一條腿上箍著鐵）與白手套、白石牆（換掉 WALL_H 的畫法）、畫面特效（白霧、冷白的燈）。
 * 畫法照 art.js（俯視、16×16、左上受光、不畫屋頂）。物件號段 4010–4059，地表 260–269（第 34 批分配）。前綴 ss3_／SS3_。 */
Object.assign(G, { SS3_STONE: 260, SS3_SAND: 261, SS3_GRASS: 262, SS3_TILE: 263, SS3_WORK: 264, SS3_WARM: 265, SS3_PLANK: 266, SS3_DIRT: 267 });
Object.assign(GC, { [G.SS3_STONE]: '#e6e8e4', [G.SS3_SAND]: '#d0c6a8', [G.SS3_GRASS]: '#aab49c', [G.SS3_TILE]: '#eef2f0', [G.SS3_WORK]: '#9ea4a8', [G.SS3_WARM]: '#b89a72', [G.SS3_PLANK]: '#9a968a', [G.SS3_DIRT]: '#8e8e84' });
Object.assign(O, { SS3_COLOSSUS: 4010, SS3_FERRY: 4011, SS3_CHECK: 4012, SS3_LAMP: 4013, SS3_NUM: 4014, SS3_TABLE: 4015, SS3_TANK: 4016, SS3_RACK: 4017, SS3_PEW: 4018,
  SS3_DESK: 4019, SS3_POOL: 4020, SS3_FLAG: 4021, SS3_WRECK: 4022, SS3_ROCK: 4023, SS3_HUT: 4024, SS3_STRAY: 4025, SS3_SHELF: 4026, SS3_STALL: 4027, SS3_TREE: 4028,
  GN_SS3_STONE: 4029, GN_SS3_BONE: 4030 });
(function () {
  const d = (id, n, b, l, t, mini) => { ODEF[id] = { n, b: !!b, s: false, l: l || 0, t: t || '' }; if (mini) ODEF[id].mini = mini; };
  d(O.SS3_COLOSSUS, '三身巨像', 1, 0, '', '#c4a67c');
  d(O.SS3_FERRY, '三身國的海船', 1, 0, '', '#8a8478');
  d(O.SS3_CHECK, '驗身台', 1, 0, '', '#d8dcd8');
  d(O.SS3_LAMP, '冷白燈', 1, 3, '白瓷的燈罩，燈光是冷的，照在白石上像月光。', '#f0f8f8');
  d(O.SS3_NUM, '門牌', 1, 0, '');
  d(O.SS3_TABLE, '蓋著布的台子', 1, 0, '一張長台，白布蓋得平平整整。布底下的形狀看不清楚，你也沒打算掀。', '#e8ecea');
  d(O.SS3_TANK, '玻璃缸', 1, 0, '', '#9cc8c0');
  d(O.SS3_RACK, '器械牆', 1, 0, '一整面牆的器械，鉗、鋸、細細的鉤子，照大小排得一絲不差，每一把都擦得發亮。', '#b8c0c4');
  d(O.SS3_PEW, '候診的長椅', 1, 0, '白漆的長椅。坐過的人不少，椅面卻乾淨得像沒人坐過。');
  d(O.SS3_DESK, '白木桌', 1, 0, '');
  d(O.SS3_POOL, '藥浴池', 1, 0, '', '#7ab8b0');
  d(O.SS3_FLAG, '換骨樓旗', 1, 0, '', '#f0f0ec');
  d(O.SS3_WRECK, '沖上岸的東西', 1, 0, '');
  d(O.SS3_ROCK, '白礁', 1, 0, '灰白的礁石，被浪磨得很圓。縫裡卡著碎貝殼。', '#c8ccc8');
  d(O.SS3_HUT, '外村的矮屋', 1, 0, '低低的白石屋，門關著，窗也關著。裡頭有人，但沒有聲音。', '#c8c8c0');
  d(O.SS3_STRAY, '縮在灘上的東西', 1, 0, '', '#d8d4c8');
  d(O.SS3_SHELF, '藥櫃', 1, 0, '一格一格的小抽屜，每格貼著編號，沒有字。', '#d8dcd8');
  d(O.SS3_STALL, '檯子', 1, 0, '');
  d(O.SS3_TREE, '白皮樹', 1, 0, '樹皮白得像刷過灰，枝子修得左右一樣長。', '#c8d0c0');
  d(O.GN_SS3_STONE, '白石', 1);
  d(O.GN_SS3_BONE, '骨渣堆', 1);
})();
const SS3_ST = ['#c8ccc8', '#dcdfdb', '#eceeea', '#f8f9f6'];   // 白石：暗到亮
const SS3_WM = ['#7a5e42', '#9a7a56', '#b89a72', '#d4b890'];   // 巨像的暖石
const SS3_TEAL = ['#4a8a84', '#7ab8b0', '#a8dcd4'];             // 消毒藥水的青綠
const SS3_MT = ['#5a626a', '#8e96a0', '#c0c8d0', '#e8eef4'];   // 冷鐵
const ss3Pad = (rows) => rows.map(r => (r + '................').slice(0, 16));

/* ---------- 地：整張逐像素畫 ---------- */
function sanshenGround(g) {
  const W = MW * 16, H = MH * 16, img = g.getImageData(0, 0, W, H), dd = img.data, cache = {};
  const col = (h) => cache[h] || (cache[h] = rgb(h));
  const put = (o, c) => { dd[o] = c[0]; dd[o + 1] = c[1]; dd[o + 2] = c[2]; dd[o + 3] = 255; };
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const pick = (arr, n) => col(arr[n < .3 ? 0 : n < .55 ? 1 : n < .8 ? 2 : 3]);
  const SEA = [col('#2c5664'), col('#36626e')], SHA = [col('#5e8e94'), col('#7aa4a6')];
  const dry = SEASON === 1 ? .1 : SEASON === 3 ? .18 : 0;   // 夏、冬鹽草更淡；四季變化小（海外）
  const soft = (v) => v === G.SS3_SAND || v === G.SS3_GRASS, EDGE = new Uint8Array(MW * MH);   // 只有挨著別種軟地的格子才逐像素偏移取地（省時間）
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { const t = GR[K(x, y)]; if (soft(t)) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const u = inb(x + dx, y + dy) ? GR[K(x + dx, y + dy)] : t; if (u !== t && soft(u)) EDGE[K(x, y)] = 1; } }
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
    const tx = px >> 4, ty = py >> 4, k = K(tx, ty), o = (py * W + px) * 4, i = px & 15, j = py & 15;
    let t = GR[k];
    if (EDGE[k]) {   // 沙與鹽草的交界照雜訊咬進去，不是方塊
      const tj = GR[K(clamp((px + Math.round((vnoise(px / 10, py / 10, 4040) - .5) * 26)) >> 4, 0, MW - 1), clamp((py + Math.round((vnoise(px / 10, py / 10, 4041) - .5) * 26)) >> 4, 0, MH - 1))];
      if (soft(tj)) t = tj;
    }
    const n = vnoise(px / 9, py / 9, 4011) * .6 + vnoise(px / 3, py / 3, 4012) * .3 + h2(px, py, 4013) * .1;
    if (t === G.DEEP) {   // 灰藍、很靜的海：大片的深淺，偶爾一道細浪
      let c = mix(SEA[0], SEA[1], vnoise(px / 48, py / 30, 4014));
      if (vnoise(px / 30, py / 2, 4015) > .86) c = mix(c, col('#9ab8bc'), .3);
      put(o, c); continue;
    }
    if (t === G.SHALLOW) { let c = mix(SHA[0], SHA[1], n); if (vnoise(px / 16, py / 3, 4016) > .8) c = mix(c, col('#dce8e6'), .4); put(o, c); continue; }
    if (t === G.SS3_SAND) {
      let c = pick(['#c4b898', '#ccc1a2', '#d4caac', '#dad1b6'], n);
      if (h2(px, py, 4017) > .995) c = col('#ece6d4'); else if (h2(px, py, 4018) > .997) c = col('#8a8478');
      put(o, c); continue;
    }
    if (t === G.SS3_GRASS) {
      let c = pick(['#7e8e6a', '#889876', '#93a280', '#9dab8a'], n);
      if (vnoise(px / 14, py / 14, 4019) > .8) c = mix(c, col('#c8c8b8'), .3);
      if (dry) c = mix(c, col('#c8c4b0'), dry);
      if (h2(px >> 1, py >> 1, 4020) > .994) c = col('#c8d0b4');
      put(o, c); continue;
    }
    if (t === G.SS3_STONE) {   // 白石板：大方石，縫是細細的淡灰，對得一絲不差
      const seam = i === 15 || j === 15, v = h2(tx, ty, 4021);
      let c = col(SS3_ST[1 + ((v * 3) | 0)]);
      if (seam) c = col(SS3_ST[0]); else if (i === 0 || j === 0) c = col(SS3_ST[3]);
      if (!seam && h2(px, py, 4022) > .996) c = col('#d0d6d2');
      put(o, c); continue;
    }
    if (t === G.SS3_TILE) {   // 醫館的白磁磚：八格一塊，青綠的灰縫
      let c = col((((i >> 3) + (j >> 3)) & 1) ? '#f2f5f3' : '#e8eeeb');
      if (i % 8 === 7 || j % 8 === 7) c = col(SS3_TEAL[2]);
      put(o, c); continue;
    }
    if (t === G.SS3_WORK) {   // 工坊：冷灰的地，每隔一段一道排水溝
      let c = pick(['#8e949a', '#989ea2', '#a2a8ac', '#aab0b4'], n);
      if (ty % 3 === 0 && j >= 7 && j <= 8) c = col(j === 7 ? '#6a7076' : '#7e848a');
      if (ty % 3 === 0 && j === 7 && i % 4 === 1) c = col('#4a5056');
      put(o, c); continue;
    }
    if (t === G.SS3_WARM) {   // 巨像腳下：暖色的老石，裂縫、苔——全圖唯一舊的東西
      const row = j >> 2, off = (row & 1) ? 8 : 0, seam = j % 4 === 3 || (i + off) % 8 === 7;
      let c = col(SS3_WM[1 + ((h2(tx * 2 + ((i + off) >> 3), ty * 4 + row, 4023) * 3) | 0)]);
      if (seam) c = col(SS3_WM[0]);
      if (Math.abs(vnoise(px / 7, py / 7, 4024) - .5) < .02) c = col('#5a4632');
      if (vnoise(px / 10, py / 10, 4025) > .76) c = mix(c, col('#6a7a4a'), .45);
      put(o, c); continue;
    }
    if (t === G.SS3_PLANK) {
      const p = j >> 2, v = h2(tx, ty * 4 + p, 4026);
      let c = col(['#8a867a', '#949084', '#9e9a8e', '#a8a498'][(v * 4) | 0]);
      if (j % 4 === 3) c = col('#64625a'); else if ((i + p * 5) % 16 === 0) c = col('#77746a');
      put(o, c); continue;
    }
    if (t === G.SS3_DIRT) {
      let c = pick(['#7e7e74', '#88887e', '#929288', '#9c9c92'], n);
      if (h2(px >> 1, py >> 1, 4027) > .996) c = col('#c8c4b8');
      put(o, c); continue;
    }
  }
  g.putImageData(img, 0, 0);
}

/* ---------- 白石牆：這張圖的 WALL_H 換成白石砌的牆（沒有木樑），牆腳一道青綠的漆；窗是封死的，只留一條縫 ---------- */
const SS3_WALL = { top: '#c8ccc8', top2: '#e4e6e2', top3: '#a8aca8', face: '#eef0ec', face2: '#d6dad6' };
{ const dw = drawWall; drawWall = function (g, type, sx, sy, tx, ty, southWall, win) {
  if (CUR_MAP !== 'sanshen' || (type !== O.WALL_H && type !== O.WIN_H)) return dw(g, type, sx, sy, tx, ty, southWall, win);
  const P0 = WALLPAL[O.WALL_H]; WALLPAL[O.WALL_H] = SS3_WALL;
  try { dw(g, O.WALL_H, sx, sy, tx, ty, southWall, win); } finally { WALLPAL[O.WALL_H] = P0; }
  if (southWall) return;
  R(g, SS3_TEAL[1], sx, sy + 13, 16, 2); R(g, SS3_TEAL[0], sx, sy + 15, 16, 1);
  if (type === O.WIN_H) { R(g, '#a8aca8', sx + 4, sy + 3, 8, 9); R(g, '#dfe2de', sx + 5, sy + 4, 6, 7); R(g, win === 1 ? '#f4ffff' : win === 2 ? '#3a4448' : '#5a6468', sx + 7, sy + 4, 2, 7); }
}; }

/* ---------- 物件 ---------- */
function buildSanshenSprites() {
  const shadow = (g, x, y, w) => { R(g, 'rgba(20,30,34,.18)', x + 1, y, w - 2, 1); R(g, 'rgba(20,30,34,.24)', x, y + 1, w, 1); };
  // 一首三身的石巨像（寬三格、五格高）：暖色老石，一個頭、三副身子並肩，六隻手；底座裂了、長了苔
  defObj(O.SS3_COLOSSUS, 48, 84, 1, 1, (g) => {
    R(g, 'rgba(30,20,10,.28)', 2, 80, 44, 4);
    R(g, OUT, 3, 66, 42, 15); R(g, SS3_WM[1], 4, 67, 40, 13); R(g, SS3_WM[3], 4, 67, 40, 2); R(g, SS3_WM[0], 4, 77, 40, 3);   // 底座
    for (let x = 6; x < 42; x += 7) R(g, SS3_WM[0], x, 70, 1, 7);
    R(g, '#5a4632', 30, 69, 1, 4); R(g, '#5a4632', 31, 72, 1, 3); R(g, '#6a7a4a', 6, 76, 6, 2); R(g, '#6a7a4a', 36, 75, 5, 2);
    const body = (cx, top, lean) => {   // 一副身子：腿、軀幹、兩隻手
      R(g, OUT, cx - 5, top + 22, 4, 12); R(g, OUT, cx + 1, top + 22, 4, 12); R(g, SS3_WM[1], cx - 4, top + 23, 2, 10); R(g, SS3_WM[1], cx + 2, top + 23, 2, 10);
      R(g, OUT, cx - 7, top, 14, 24); R(g, SS3_WM[2], cx - 6, top + 1, 12, 22); R(g, SS3_WM[3], cx - 6, top + 1, 3, 22); R(g, SS3_WM[0], cx + 4, top + 1, 2, 22);
      R(g, SS3_WM[0], cx - 6, top + 14, 12, 1);   // 腰帶的刻痕
      R(g, OUT, cx - 9 + lean, top + 3, 3, 16); R(g, SS3_WM[2], cx - 8 + lean, top + 4, 1, 14); R(g, OUT, cx + 6 + lean, top + 3, 3, 16); R(g, SS3_WM[1], cx + 7 + lean, top + 4, 1, 14);
    };
    body(10, 34, -1); body(38, 34, 1); body(24, 30, 0);
    // 三副身子的肩膀合到一條頸子上
    R(g, OUT, 9, 28, 30, 8); R(g, SS3_WM[2], 10, 29, 28, 6); R(g, SS3_WM[3], 10, 29, 28, 1);
    R(g, OUT, 20, 22, 8, 8); R(g, SS3_WM[2], 21, 23, 6, 6);
    // 頭：低著，眼睛閉著，表情很平
    R(g, OUT, 16, 4, 16, 20); R(g, SS3_WM[2], 17, 5, 14, 18); R(g, SS3_WM[3], 17, 5, 4, 18); R(g, SS3_WM[0], 29, 5, 2, 18);
    R(g, SS3_WM[0], 19, 13, 4, 1); R(g, SS3_WM[0], 25, 13, 4, 1); R(g, SS3_WM[0], 23, 15, 2, 4); R(g, SS3_WM[0], 21, 20, 6, 1);
    R(g, OUT, 15, 2, 18, 4); R(g, SS3_WM[1], 16, 3, 16, 2);   // 冠
    R(g, '#5a4632', 18, 8, 1, 5); R(g, '#5a4632', 19, 12, 1, 3);   // 頭上的裂
    R(g, '#6a7a4a', 17, 21, 3, 2); R(g, '#6a7a4a', 30, 44, 2, 6);
  });
  OBJSPR[O.SS3_COLOSSUS].ox = 0;
  // 海船（寬三格）：灰木的船、白帆，帆上沒有圖案
  defObj(O.SS3_FERRY, 48, 40, 1, 2, (g, v, f) => {
    for (let x = 2; x < 46; x++) { const e = Math.min(x - 2, 45 - x), hh = Math.min(7, 1 + e * .5) | 0, top = 28 - hh, bot = 28 + hh;
      R(g, OUT, x, top - 1, 1, bot - top + 2); R(g, '#7a766c', x, top, 1, bot - top); R(g, '#9a968a', x, top, 1, 1); R(g, '#4a4840', x, bot - 1, 1, 1); }
    R(g, OUT, 23, 1, 3, 28); R(g, '#8a867a', 24, 2, 1, 26);
    R(g, OUT, 14, 3, 21, 18); for (let y = 4; y < 20; y++) R(g, y % 4 ? '#f2f2ee' : '#dcdeda', 15, y, 19, 1);
    R(g, 'rgba(200,220,224,.35)', 2, 36 + f, 44, 1);
  });
  OBJSPR[O.SS3_FERRY].ox = 0;
  // 驗身台：白石的高台，上面一本冊子、一枝筆；台邊刻著三道杠（一條命一道）
  defObj(O.SS3_CHECK, 16, 24, 1, 1, (g) => {
    shadow(g, 1, 22, 14);
    R(g, OUT, 1, 8, 14, 14); R(g, SS3_ST[2], 2, 9, 12, 12); R(g, SS3_ST[3], 2, 9, 12, 2); R(g, SS3_ST[0], 2, 19, 12, 2);
    R(g, OUT, 3, 4, 10, 6); R(g, '#f8f8f4', 4, 5, 8, 4); R(g, '#8a9094', 5, 6, 6, 1); R(g, '#8a9094', 5, 8, 4, 1); R(g, '#2a2a2a', 12, 3, 1, 5);
    for (const x of [5, 8, 11]) R(g, SS3_TEAL[0], x, 13, 1, 5);
  });
  // 冷白燈：細白瓷桿、白燈罩
  defObj(O.SS3_LAMP, 16, 34, 1, 2, (g, v, f) => {
    shadow(g, 5, 32, 6);
    R(g, OUT, 7, 9, 3, 24); R(g, SS3_ST[2], 8, 10, 1, 22);
    R(g, OUT, 4, 2, 9, 8); R(g, '#e8f4f4', 5, 3, 7, 6); R(g, '#ffffff', 6, 4, 3, 3 + f); R(g, SS3_TEAL[1], 5, 8, 7, 1);
  });
  // 門牌：白石上刻一個數；v 是第幾號（只畫刻痕的條數，字寫在說明裡）
  defObj(O.SS3_NUM, 16, 20, 6, 1, (g, v) => {
    shadow(g, 4, 18, 8);
    R(g, OUT, 4, 4, 8, 12); R(g, SS3_ST[3], 5, 5, 6, 10); R(g, SS3_ST[0], 5, 14, 6, 1);
    for (let i = 0; i <= v; i++) R(g, '#5a6064', 6 + (i % 3) * 2, 7 + ((i / 3) | 0) * 3, 1, 2);
    R(g, OUT, 7, 16, 2, 3);
  });
  // 蓋著布的台子（寬兩格）：白布平平地蓋著，底下的形狀看不清
  defObj(O.SS3_TABLE, 32, 22, 2, 1, (g, v) => {
    shadow(g, 1, 20, 30);
    R(g, OUT, 2, 16, 2, 5); R(g, OUT, 28, 16, 2, 5);
    R(g, OUT, 1, 4, 30, 14); R(g, '#e8ecea', 2, 5, 28, 12); R(g, '#f8faf8', 2, 5, 28, 2); R(g, '#c8d0cc', 2, 15, 28, 2);
    if (v) { R(g, '#d6dcd8', 8, 7, 10, 4); R(g, '#f4f6f4', 8, 7, 10, 1); } else { R(g, '#d6dcd8', 6, 8, 18, 3); R(g, '#f4f6f4', 6, 8, 18, 1); }
    for (let x = 3; x < 30; x += 4) R(g, '#d0d8d4', x, 17, 2, 1);
  });
  OBJSPR[O.SS3_TABLE].ox = 0;
  // 玻璃缸：青綠的藥水，裡面一團看不清的影子慢慢浮
  defObj(O.SS3_TANK, 16, 28, 1, 4, (g, v, f) => {
    shadow(g, 2, 26, 12);
    R(g, OUT, 2, 1, 12, 26); R(g, SS3_MT[1], 3, 2, 10, 3); R(g, SS3_MT[2], 3, 2, 10, 1);
    R(g, '#6aa8a0', 3, 5, 10, 18); R(g, '#8cc4bc', 3, 5, 2, 18);
    const y = 12 + [0, 1, 2, 1][f]; R(g, 'rgba(30,50,50,.55)', 6, y - 3, 5, 6); R(g, 'rgba(30,50,50,.35)', 5, y - 1, 7, 3);
    R(g, '#e8fffc', 11, 7 + f * 3, 1, 1); R(g, SS3_MT[1], 3, 23, 10, 3); R(g, SS3_MT[0], 3, 25, 10, 1);
  });
  // 器械牆：一排排的鉗、鋸、鉤，照大小排好
  defObj(O.SS3_RACK, 16, 28, 1, 1, (g) => {
    shadow(g, 1, 26, 14);
    R(g, OUT, 1, 1, 14, 25); R(g, '#d8dcd8', 2, 2, 12, 23); R(g, SS3_ST[3], 2, 2, 12, 1);
    for (let r = 0; r < 3; r++) { R(g, SS3_MT[1], 2, 8 + r * 7, 12, 1); for (let c = 0; c < 4; c++) { const h = 2 + c; R(g, SS3_MT[2], 3 + c * 3, 7 + r * 7 - h, 1, h); R(g, SS3_MT[3], 3 + c * 3, 7 + r * 7 - h, 1, 1); } }
  });
  // 候診的長椅（寬兩格）
  defObj(O.SS3_PEW, 32, 16, 1, 1, (g) => {
    shadow(g, 1, 14, 30);
    R(g, OUT, 1, 2, 30, 6); R(g, '#f0f2ee', 2, 3, 28, 4); R(g, OUT, 1, 7, 30, 4); R(g, '#e0e4e0', 2, 8, 28, 2); R(g, OUT, 3, 11, 2, 3); R(g, OUT, 27, 11, 2, 3);
  });
  OBJSPR[O.SS3_PEW].ox = 0;
  // 白木桌（寬兩格）：v0 問診桌（脈枕、一盞小燈）、v1 帳桌（算盤、帳冊）、v2 靜室的矮几（一杯水）
  defObj(O.SS3_DESK, 32, 20, 3, 1, (g, v) => {
    shadow(g, 1, 18, 30);
    R(g, OUT, 1, 6, 30, 10); R(g, '#e4e2da', 2, 7, 28, 8); R(g, '#f4f2ec', 2, 7, 28, 1); R(g, OUT, 2, 15, 3, 4); R(g, OUT, 27, 15, 3, 4);
    if (v === 0) { R(g, OUT, 6, 8, 8, 4); R(g, SS3_TEAL[1], 7, 9, 6, 2); R(g, OUT, 20, 2, 5, 9); R(g, '#f4ffff', 21, 3, 3, 5); }
    else if (v === 1) { R(g, OUT, 5, 8, 10, 5); R(g, '#6a5a4a', 6, 9, 8, 3); for (let x = 7; x < 14; x += 2) R(g, '#e8e4d8', x, 10, 1, 1); R(g, OUT, 18, 8, 9, 5); R(g, '#f8f8f4', 19, 9, 7, 3); }
    else { R(g, OUT, 14, 6, 4, 5); R(g, '#cfe8e8', 15, 7, 2, 3); }
  });
  OBJSPR[O.SS3_DESK].ox = 0;
  // 藥浴池（寬三格）：白石池，青綠的藥水冒熱氣
  defObj(O.SS3_POOL, 48, 24, 1, 2, (g, v, f) => {
    R(g, OUT, 1, 4, 46, 18); R(g, SS3_ST[2], 2, 5, 44, 16); R(g, SS3_ST[3], 2, 5, 44, 1);
    R(g, OUT, 5, 8, 38, 10); R(g, '#5a9a92', 6, 9, 36, 8); R(g, '#7ab8b0', 6, 9, 36, 2);
    for (let i = 0; i < 4; i++) R(g, 'rgba(240,255,252,.5)', 10 + i * 9, 2 - ((f + i) % 2), 2, 5);
  });
  OBJSPR[O.SS3_POOL].ox = 0;
  // 換骨樓旗：白桿、白旗，旗上一節骨、一枚螺絲（徽記）
  defObj(O.SS3_FLAG, 16, 42, 1, 2, (g, v, f) => {
    shadow(g, 3, 40, 6);
    R(g, OUT, 3, 2, 3, 39); R(g, SS3_ST[2], 4, 3, 1, 37);
    for (let y = 4; y < 20; y++) { const sw = Math.round(Math.sin(y / 3 + f * 2) * .6); R(g, OUT, 6 + sw, y, 10, 1); R(g, '#f8f8f4', 6 + sw, y, 9, 1); }
    const sx = Math.round(Math.sin(f * 2) * .5);
    R(g, '#d8d0b8', 8 + sx, 8, 5, 2); R(g, '#d8d0b8', 7 + sx, 7, 2, 4); R(g, '#d8d0b8', 12 + sx, 7, 2, 4);   // 骨
    R(g, SS3_MT[1], 9 + sx, 13, 3, 3); R(g, SS3_MT[3], 10 + sx, 13, 1, 1); R(g, SS3_MT[0], 10 + sx, 16, 1, 2);   // 螺絲
  });
  // 沖上岸的東西：v0 半截船板、v1 一口泡爛的木箱、v2 一捆纏著海草的白布、v3 一隻斷了的木手
  defObj(O.SS3_WRECK, 16, 16, 4, 1, (g, v) => {
    shadow(g, 1, 14, 14);
    if (v === 0) { R(g, OUT, 1, 7, 14, 6); R(g, '#7a766c', 2, 8, 12, 4); R(g, '#9a968a', 2, 8, 12, 1); R(g, '#4a4840', 6, 9, 1, 3); }
    else if (v === 1) { R(g, OUT, 3, 4, 10, 10); R(g, '#8a7a62', 4, 5, 8, 8); R(g, '#6a5a46', 4, 8, 8, 1); R(g, '#3e5a40', 3, 12, 4, 2); }
    else if (v === 2) { R(g, OUT, 2, 7, 12, 7); R(g, '#e4e4dc', 3, 8, 10, 5); R(g, '#3e5a40', 5, 9, 1, 4); R(g, '#3e5a40', 9, 8, 1, 5); }
    else { R(g, OUT, 3, 9, 9, 4); R(g, '#b89a72', 4, 10, 7, 2); for (let i = 0; i < 3; i++) R(g, OUT, 11, 8 + i * 2, 3, 1); }
  });
  defObj(O.SS3_ROCK, 16, 16, 2, 1, (g, v) => {
    R(g, 'rgba(240,248,248,.5)', 0, 13, 16, 2);
    const pts = v ? [[2, 6, 12, 8], [5, 3, 7, 4]] : [[1, 5, 9, 9], [8, 7, 7, 7]];
    for (const [x, y, w, h] of pts) { R(g, OUT, x + 1, y, w - 2, h); R(g, OUT, x, y + 1, w, h - 2); R(g, '#b0b4b0', x + 1, y + 1, w - 2, h - 2); R(g, '#d0d4d0', x + 2, y + 1, w - 4, 2); R(g, '#949894', x + 2, y + h - 2, w - 3, 1); }
  });
  // 外村的矮屋（寬兩格）：低低的白石屋，門窗都關著；v1 門口擺一雙鞋
  defObj(O.SS3_HUT, 32, 30, 2, 1, (g, v) => {
    shadow(g, 1, 28, 30);
    R(g, OUT, 1, 6, 30, 23); R(g, '#d8d8d0', 2, 7, 28, 21); R(g, '#c0c0b8', 2, 7, 28, 4); R(g, '#e8e8e0', 2, 11, 28, 1);
    R(g, OUT, 12, 16, 8, 12); R(g, '#8a8a82', 13, 17, 6, 11); R(g, OUT, 4, 15, 5, 5); R(g, '#9a9a92', 5, 16, 3, 3);
    if (v) { R(g, '#4a4a44', 21, 26, 2, 1); R(g, '#4a4a44', 24, 26, 2, 1); }
  });
  OBJSPR[O.SS3_HUT].ox = 0;
  // 縮在灘上的東西：蓋著一塊白布，布底下一動一動
  defObj(O.SS3_STRAY, 16, 18, 1, 2, (g, v, f) => {
    R(g, 'rgba(20,30,34,.22)', 1, 15, 14, 2);
    R(g, OUT, 2, 5 + f, 12, 11 - f); R(g, '#d8d4c8', 3, 6 + f, 10, 9 - f); R(g, '#ecebe4', 3, 6 + f, 10, 1);
    R(g, OUT, 12, 13, 3, 3); R(g, '#b8a898', 13, 14, 1, 1); R(g, OUT, 1, 12, 3, 3); R(g, '#b8a898', 2, 13, 1, 1);
  });
  defObj(O.SS3_SHELF, 16, 26, 1, 1, (g) => {
    shadow(g, 1, 24, 14);
    R(g, OUT, 1, 1, 14, 23); R(g, '#e8e8e2', 2, 2, 12, 21);
    for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) { R(g, '#c8ccc8', 2 + c * 4, 6 + r * 4, 4, 1); R(g, SS3_MT[1], 3 + c * 4, 4 + r * 4, 2, 1); }
  });
  // 鋪子的檯子（寬兩格）：v0 義肢鋪（護腕、腿架擺得整整齊齊）、v1 藥局（一包包白紙包）、v2 當鋪（什麼都有：一隻鞋、一面鏡、一節木手）
  defObj(O.SS3_STALL, 32, 22, 3, 1, (g, v) => {
    shadow(g, 1, 20, 30);
    R(g, OUT, 1, 10, 30, 9); R(g, '#e4e6e2', 2, 11, 28, 6); R(g, '#f6f7f4', 2, 11, 28, 1); R(g, SS3_TEAL[1], 2, 16, 28, 1);
    if (v === 0) { for (let i = 0; i < 3; i++) { R(g, OUT, 3 + i * 9, 4, 7, 6); R(g, SS3_MT[2], 4 + i * 9, 5, 5, 4); R(g, '#d8c8a8', 4 + i * 9, 7, 5, 1); } }
    else if (v === 1) { for (let i = 0; i < 5; i++) { R(g, OUT, 3 + i * 6, 5, 5, 5); R(g, '#f8f8f4', 4 + i * 6, 6, 3, 3); R(g, '#c84a3a', 5 + i * 6, 6, 1, 3); } }
    else { R(g, OUT, 3, 5, 6, 5); R(g, '#5a4a3a', 4, 6, 4, 3); R(g, OUT, 12, 3, 7, 7); R(g, '#c8d8e0', 13, 4, 5, 5); R(g, OUT, 21, 6, 9, 4); R(g, '#b89a72', 22, 7, 7, 2); }
  });
  OBJSPR[O.SS3_STALL].ox = 0;
  // 白皮樹：直直的白幹、修得左右一樣的樹冠
  defObj(O.SS3_TREE, 16, 36, 1, 1, (g) => {
    shadow(g, 3, 34, 10);
    R(g, OUT, 6, 16, 4, 19); R(g, '#e8ece4', 7, 17, 2, 17); R(g, '#a8aca4', 8, 20, 1, 3);
    R(g, OUT, 1, 2, 14, 16); R(g, '#8a9a7a', 2, 3, 12, 14); R(g, '#a4b494', 2, 3, 6, 6); R(g, '#7a8a6a', 8, 10, 6, 7);
  });
  // 白石（ore：v2 可採、v3 採過）
  defObj(O.GN_SS3_STONE, 16, 14, 4, 1, (g, v) => {
    R(g, OUT, 1, 4, 14, 10); R(g, '#b8bcb8', 2, 5, 12, 8); R(g, '#d8dcd8', 2, 5, 12, 1);
    if (v % 2) { R(g, '#a0a4a0', 6, 7, 4, 3); return; }
    for (const [x, y] of [[5, 6], [9, 8]]) { R(g, OUT, x - 1, y - 1, 4, 4); R(g, '#ffffff', x, y, 2, 2); R(g, '#f0f4f0', x, y, 1, 1); }
  });
  // 骨渣堆：工坊倒出來的白骨渣（採過剩幾片）
  defObj(O.GN_SS3_BONE, 16, 14, 2, 1, (g, v) => {
    if (v) { R(g, '#e8e2d0', 5, 10, 2, 1); R(g, '#d8d0b8', 9, 11, 2, 1); return; }
    R(g, OUT, 2, 6, 12, 8); R(g, '#d8d0b8', 3, 7, 10, 6); R(g, '#f0ead8', 3, 7, 10, 1);
    for (let i = 0; i < 4; i++) R(g, '#b8b098', 4 + i * 2, 9 + (i % 2), 1, 2);
    R(g, SS3_MT[1], 10, 8, 2, 1);
  });
}
{ const BR0 = buildRoadSprites; buildRoadSprites = function () { BR0(); buildSanshenSprites(); }; }

/* ---------- 敵人（16×16，朝右） ---------- */
const SS3_SPR = {
  // 多手的失敗品：白布纏著的身子，兩邊各多了一隻手
  arms: ['......oooo', '.....owwwwo', '.....oekwwo', '......owwo', '.oo.oooooooo.oo', 'oaaoowwwwwwooaao', '.oaawwmwwmwwaao', '.oaoowwwwwwooao', 'oaa.owwmmwwo.aao', '.o..owwwwwwo..o', '...oowwWWwwoo', '..oaowwwwwwoao', '..oa.owWWwo.ao', '.....ow..wo', '....oWo..oWo', '....ooo..ooo'],
  // 走不直的失敗品：身子歪著，一條腿長一條腿短，拄著一根鐵棍
  limp: ['', '.......oooo', '......owwwwo', '......oweEwo', '.......owwo', '.....oooooooo', '....owwwwwwwwo', '...owwmwwwwwwoo', '...oo.owwwwwo.om', '......owwwwwo.om', '.....owWWWWwo.om', '.....ow.oWwo..om', '....oWo..oWo..om', '....oWo...oWo.om', '...oWo....ooo.om', '...ooo.........o'],
  // 骨機關：骨白的骨架、冷鐵的關節，一隻青綠的鏡眼
  guard: ['.....oooooo', '....oMMMMMMo', '....oMoLLoMo', '....oMMMMMMo', '.....oobboo', '..ooobbbbbbooo', '.obbobobbobobbo', '.omo.obbbbo.omo', '.omo.obobbo.omo', '.obo.obbbbo.obo', '.oo..oMMMMo..oo', '.....oMooMo', '.....obo.obo', '.....obo.obo', '....oMMo.oMMo', '....oooo.oooo'],
  // 白殼海蟹
  crab: ['', '', '.oo..........oo', 'oCco........occo', 'oCo..........oCo', '.oCo.oe..eo.oCo', '..oCoooooooooCo', '...oCCCCCCCCCo', '..oCCcCCCCcCCCo', '..oCCCCCCCCCCCo', '...oCCCcCCcCCo', '....ooooooooo', '...oo.o..o.oo', '..o..o....o..o', '', ''],
  // 海鳥：灰白的鳥，翅膀張開
  gull: ['', '', '', 'oo..........oo', 'owoo......oowo', '.owwoo..oowwo', '..owwwoowwwo', '...owwwwwwo.oo', '....owwwwwooyo', '...oGwwwwwwwko', '..oGo.owwwoo', '..o....ooo', '', '', '', ''],
  // 三足龜：圓殼、一個頭，前兩腳、後一腳（經文：三足龜，食之無大疾）
  turtle: ['', '', '', '', '..oooooooo', '.oSsSSsSSSo.ooo', 'oSSSSsSSSsSoohho', 'oSsSSSSSsSSohheo', 'oSSSsSSSSSSoohho', '.oSSSsSSsSSo.ooo', '..oooooooooo', '.oho......oho', '.ooo..oho.ooo', '......ooo', '', '']
};
const SS3_PAL = {
  arms: { o: OUT, w: '#d8d4c8', W: '#b8b4a8', e: '#2a2a2a', k: '#7ce0d0', a: '#c8b8a8', m: '#8e96a0' },
  limp: { o: OUT, w: '#d0ccc0', W: '#a8a498', e: '#2a2a2a', E: '#7ce0d0', m: '#8e96a0' },
  guard: { o: OUT, b: '#e8e2d0', M: '#8e96a0', L: '#7ce0d0' },
  crab: { o: OUT, C: '#e8e4dc', c: '#b8b0a4', e: '#1a1a1a' },
  gull: { o: OUT, w: '#eef0ee', G: '#8a9094', k: '#1a1a1a', y: '#e8c050' },
  turtle: { o: OUT, S: '#8a7a5a', s: '#b8a478', h: '#9a9a7a', e: '#1a1a1a' }
};
const SS3_SPRC = {};
function ss3Sprite(id) {
  if (!SS3_SPRC[id]) { const [c, g] = mkc(16, 16), rows = SS3_SPR[id]; if (rows) PX(g, ss3Pad(rows), SS3_PAL[id], 0, 0); c.legs = 0; SS3_SPRC[id] = c; }
  return SS3_SPRC[id];
}
Object.assign(FOE_SPR, { ss3_arms: { ss3: 'arms' }, ss3_limp: { ss3: 'limp' }, ss3_guard: { ss3: 'guard' }, ss3_crab: { ss3: 'crab' }, ss3_gull: { ss3: 'gull' }, ss3_turtle: { ss3: 'turtle' } });
{ const CS0 = charSprite; charSprite = function (look, back) { return look && look.ss3 ? ss3Sprite(look.ss3) : CS0(look, back); }; }
// 本地人：白手套；一處不對稱（ss3x：arm 一隻手特別長、eye 一隻眼睛反光、brace 一條腿箍著鐵）。用剪影上的小差異，點到為止
{ const DE0 = drawEnt; drawEnt = function (e, p, now) {
  DE0(e, p, now);
  const d = e.k === 'npc' && !e.down && e.st !== 's' && DEF[e.def]; if (!d || !d.ss3x) return;
  const sx = Math.round(p[0] * 16 - camx), sy = Math.round(p[1] * 16 - camy - (p[2] || 0)), fl = e.fx < 0, X = (x) => sx + (fl ? 15 - x : x);
  R(vg, '#f4f6f4', X(2), sy + 13, 1, 1); R(vg, '#f4f6f4', X(13), sy + 13, 1, 1);   // 白手套
  if (d.ss3x === 'arm') { R(vg, OUT, X(13) - (fl ? 1 : 0), sy + 13, 2, 4); R(vg, '#e8e6de', X(13) - (fl ? 1 : 0) + (fl ? 1 : 0), sy + 14, 1, 2); }
  else if (d.ss3x === 'eye') { const lk = typeof lookOf === 'function' ? lookOf(e) : d.look, H = lk && CH_HEADS[lk.head], ey = H ? H.f.findIndex(r => r.includes('e')) - (H.top || 0) : 7;
    if (ey > 0 && ((now / 700) | 0) % 3) R(vg, SS3_TEAL[2], X(9), sy + ey, 1, 1); }
  else if (d.ss3x === 'brace') { R(vg, SS3_MT[1], X(5), sy + 13, 2, 1); R(vg, SS3_MT[2], X(5), sy + 15, 2, 1); }
}; }

/* ---------- 物品圖示（16×16） ---------- */
const SS3_ICP = { o: OUT, w: '#f4f4f0', W: '#ffffff', g: '#d8dcd8', G: '#b8bcb8', b: '#e8e0c8', B: '#c8b898', t: '#7ab8b0', T: '#4a8a84', q: '#a8dcd4', m: '#8e96a0', M: '#c0c8d0', k: '#2a2a2a',
  r: '#c84a3a', y: '#e8c870', Y: '#d8a848', s: '#8a7a5a', S: '#b8a478', h: '#9a9a7a', n: '#6a5a4a', c: '#c4a67c', C: '#e0c8a0' };
const SS3_ICONS = {
  ss3_glue: ['', '......oooo', '.....oMMMMo', '.....oooooo', '....obbbbbbo', '...obBbbbbbBo', '...obbbbbbbbo', '...obbWbbbbbo', '...obbWbbbbbo', '...obbbbbbbbo', '...obBbbbbbBo', '...obbbbbbbbo', '....obbbbbbo', '.....oooooo'],
  ss3_numb: ['', '', '....oooooooo', '...owwwwwwwwo', '..owwwwwwwwwwo', '..owwwrrwwwwwo', '..owwrwwrwwwwo', '..owwwrrwwwwwo', '..oTTTTTTTTTTo', '..owwwwwwwwwwo', '...owwwwwwwwo', '....oooooooo'],
  ss3_brace: ['', '', '....oooooooo', '...oMMMMMMMMo', '..oMmggggggmMo', '..oMgwwwwwwgMo', '..oMgwwwwwwgMo', '..oMgwwwwwwgMo', '..oMgwwwwwwgMo', '..oMmggggggmMo', '...oMMMMMMMMo', '....oooooooo', '.....oto..oto', '.....ooo..ooo'],
  ss3_legbrace: ['', '.....oooo', '....oMMMMo', '....oMggMo', '....oMggMo', '.....oMMo', '.....omgo', '.....omgo', '....oMMMMo', '....oMggMo', '....oMggMo', '.....oMMo', '.....omgo', '....oMMMMoo', '....oMMMMMMo', '....oooooooo'],
  ss3_stone: ['', '', '', '.....oooooo', '...ooWWwwwwoo', '..oWWwwwwwgggo', '..oWwwwwwgggGo', '..owwwwwggggGo', '..owwwwgggGGGo', '...ogggggGGGo', '....oooooooo'],
  ss3_bath: ['', '....o.o.o', '...o.o.o', '', '...oooooooooo', '..owwwwwwwwwwo', '..owtttttttwwo', '..owtqqqqqtwwo', '..owttttttttwo', '..owwwwwwwwwwo', '..oTTTTTTTTTTo', '..owwwwwwwwwwo', '...oooooooooo'],
  ss3_shell: ['', '', '.....oooooo', '...ooSsSSsSoo', '..oSSsSSSSsSSo', '.oSsSSSsSSSSsSo', '.oSSSsSSSsSSSSo', '.oSSSSSSSSSsSSo', '..oSsSSSsSSSSo', '...ooooooooooo', '...oho....oho', '...ooo.oho.ooo', '.......ooo'],
  ss3_congee: ['', '', '', '....oooooooo', '...owwwwwwwwo', '..owWWwwwwwwwo', '..owwwwbwwwwwo', '..oGwwwwwwwwGo', '...oGggggggGo', '....oGGGGGGo', '.....oooooo'],
  ss3_parcel: ['', '', '.......oo', '......oyyo', '...oooooyoooo', '..owwwwwywwwwo', '..owwwwwywwwwo', '..oyyyyyyyyyyo', '..owwwwwywwwwo', '..owwwwwywwwwo', '..owwwwwywwwwo', '...oooooooooo'],
  ss3_tag: ['', '', '.....oooooo', '....owwwwwwo', '...owbbwwwwwo', '...owbwbwmwwo', '...owwbbwmmwo', '...owwwwwmwwo', '...owwwwwwwwo', '...owwwwwwwwo', '....owwwwwwo', '.....oooooo', '.......oo', '......oTTo', '.......oo'],
  // 換骨四樣的小圖（面板用）
  ss3m_iron: ['', '.....ooo', '....oMMMo', '....oMmMo', '....oMMMo', '...oMMMMMo', '...oMmMmMo', '...oMMMMMo', '....oMMMo', '....oMmMo', '....oMMMo', '...oMMMMMo', '..oMMoMoMMo', '..oMo.o.oMo', '...o.....o'],
  ss3m_leg: ['', '.....oooo', '.....oMMo', '.....oMMo', '.....omgo', '.....oMMo', '.....oMMo', '.....omgo', '.....oMMo', '.....oMMo', '.....omgo', '.....oMMo', '....oMMMMooo', '....oMMMMMMMo', '....ooooooooo'],
  ss3m_eye: ['', '', '', '....oooooooo', '..ooggggggggoo', '.ogggoooooggggo', 'oggoTTqqTTogggo', 'oggoTqkkqTogggo', 'oggoTqkkqTogggo', 'oggoTTqqTTogggo', '.ogggoooooggggo', '..ooggggggggoo', '....oooooooo'],
  ss3m_hide: ['', '', '...oooooooooo', '..ocCCCCCCCCco', '..oCcCCCCCCcCo', '..oCCMMMMMMCCo', '..oCCMmmmmMCCo', '..oCCMmmmmMCCo', '..oCCMMMMMMCCo', '..oCcCCCCCCcCo', '..ocCCCCCCCCco', '...oooooooooo']
};
{ const RAW0 = SHL_ICONS.raw; SHL_ICONS.raw = (id) => SS3_ICONS[id] ? { rows: ss3Pad(SS3_ICONS[id]), palette: Object.assign({}, SS3_ICP), size: 16 } : RAW0(id);
  const HAS0 = SHL_ICONS.has; SHL_ICONS.has = (id) => !!SS3_ICONS[id] || HAS0(id); }
// 抬頭按鈕的小圖（48×48）
{ const mk = (id, rows) => { const [c, g] = mkc(48, 48), [s, sg] = mkc(16, 16); PX(sg, ss3Pad(rows), SS3_ICP, 0, 0); g.imageSmoothingEnabled = false; g.drawImage(s, 0, 0, 48, 48); ICOURL.set(id, c.toDataURL()); };
  mk('ss3_ic_bone', SS3_ICONS.ss3m_iron); mk('ss3_ic_ask', SS3_ICONS.ss3_numb); mk('ss3_ic_parcel', SS3_ICONS.ss3_parcel); mk('ss3_ic_glue', SS3_ICONS.ss3_glue); mk('ss3_ic_tag', SS3_ICONS.ss3_tag);
  mk('ss3_ic_stray', ['', '', '', '', '...oooooooooo', '..owwwwwwwwwwo', '..owggwwwwggwo', '..owwwwwwwwwwo', '..owwwwwwwwwwo', '.oooooooooooooo', '.ob..........bo', '.oo..........oo']);
  mk('ss3_ic_reg', ['', '..oooooooooo', '..owwwwwwwwo', '..owkkkwkkwo', '..owwwwwwwwo', '..owkkwkkkwo', '..owwwwwwwwo', '..owTwTwTwwo', '..owTwTwTwwo', '..owwwwwwwwo', '..oooooooooo']); }
// 換骨樓的徽記：白底，一節骨、一枚螺絲
const SS3_EMBLEM = [['................', '.oooooooooooooo.', '.owwwwwwwwwwwwo.', '.owoowwwwwwoowo.', '.obbbooooooobbo.', '.owbbbbbbbbbbwo.', '.obbbooooooobbo.', '.owoowwwwwwoowo.', '.owwwwwoowwwwwo.', '.owwwwoMMowwwwo.', '.owwwwoMmowwwwo.', '.owwwwwoMowwwwo.', '.owwwwwoMowwwwo.', '.owwwwwwowwwwwo.', '.oooooooooooooo.', '................'],
  { o: '#2a2233', w: '#f4f4f0', b: '#e0d6bc', M: '#a8b0b8', m: '#6a7078' }];

/* ---------- 畫面特效：早上白霧貼著地飄；白天整張圖淡淡發白；夜裡冷白的燈 ---------- */
function sanshenFx(now, x0, y0, x1, y1, na, post) {
  if (!post) {
    const hh = (S.t % 1440) / 60;
    if (hh >= 4.5 && hh < 9.5) {   // 晨霧：幾道白帶慢慢往東飄
      const a = .16 * (1 - Math.abs(hh - 7) / 2.5);
      for (let i = 0; i < 6; i++) { const y = (y0 + 2 + ((h2(i, 1, 4040) * (y1 - y0)) | 0)) * 16 - camy, x = ((now / 90 + h2(i, 2, 4040) * 2000) % ((x1 - x0 + 20) * 16)) - 160;
        vg.fillStyle = `rgba(244,248,248,${a})`; vg.fillRect(x, y, 220, 10); vg.fillRect(x + 30, y - 4, 140, 4); }
    }
    if (na < .5) { vg.fillStyle = `rgba(246,250,250,${.07 * (1 - na * 2)})`; vg.fillRect(0, 0, VW, VH); }
    return;
  }
  if (na < .2) return;
  vg.globalCompositeOperation = 'lighter';
  for (const L of LIGHTS) {
    if (L.o !== O.SS3_LAMP || L.x < x0 - 3 || L.x > x1 + 3 || L.y < y0 - 3 || L.y > y1 + 3) continue;
    const cx = L.x * 16 + 8 - camx, cy = L.y * 16 + 6 - camy, gr = vg.createRadialGradient(cx, cy, 0, cx, cy, 44);
    gr.addColorStop(0, `rgba(200,240,244,${.22 * na})`); gr.addColorStop(1, 'rgba(200,240,244,0)'); vg.fillStyle = gr; vg.fillRect(cx - 44, cy - 44, 88, 88);
  }
  vg.globalCompositeOperation = 'source-over';
}
