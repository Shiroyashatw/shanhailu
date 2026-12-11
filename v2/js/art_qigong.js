'use strict';
/* V2-SE 海外・奇肱國的畫：地（亮的藍綠海、細白沙、青黑礁石、淺色石板街、銅色齒輪紋的同心圓地面、碼頭木板、飛車場跑道、機關林的鏽土）、
 * 物件（門口的小風車、牆上的大齒輪、吊貨的機關臂、驗貨木人、海船、飛車、風袋、刀樁、機關踏板、倒下的大木人、廢機關、棕櫚、灌木、礁石、
 * 陳列台、圖紙庫的齒輪門、議事廳的三把椅子、工作台、發條路燈、千機旗、圖紙架、鋪子的攤、文玉、廢零件堆、總閣中央的大齒輪柱）、
 * 敵人（巡的木人、轉刀木人、冒煙木人、試機木人、機關鳥群、鮨魚、並封）、物品圖示、本地人的機關臂與護目鏡、畫面特效（海面的亮光、天上飛過的飛車影子）。
 * 畫法照 art.js（俯視、16×16、左上受光、不畫屋頂）。物件號段 3600–3649，地表 200–207（第 33 批分配）。 */
Object.assign(G, { QG_SAND: 200, QG_SLATE: 201, QG_COPPER: 202, QG_REEF: 203, QG_GRASS: 204, QG_PLANK: 205, QG_RUNWAY: 206, QG_FOREST: 207 });
Object.assign(GC, { [G.QG_SAND]: '#e6dcc0', [G.QG_SLATE]: '#bdb8aa', [G.QG_COPPER]: '#b87a44', [G.QG_REEF]: '#34444a', [G.QG_GRASS]: '#7f9e4c', [G.QG_PLANK]: '#b4946a', [G.QG_RUNWAY]: '#cfc8b2', [G.QG_FOREST]: '#57543a' });
Object.assign(O, { QG_MILL: 3600, QG_WHEEL: 3601, QG_CRANE: 3602, QG_INSPECT: 3603, QG_FERRY: 3604, QG_FLYER: 3605, QG_SOCK: 3606, QG_BLADE: 3607, QG_PLATE: 3608,
  QG_HULK: 3609, QG_JUNK: 3610, QG_PALM: 3611, QG_SHRUB: 3612, QG_ROCK: 3613, QG_DISPLAY: 3614, QG_LOCK: 3615, QG_CHAIR: 3616, QG_BENCH: 3617, QG_LAMP: 3618,
  QG_FLAG: 3619, QG_SHELF: 3620, QG_STALL: 3621, GN_QG_JADE: 3622, GN_QG_SCRAP: 3623, QG_TOWER: 3624 });
(function () {
  const d = (id, n, b, l, t, mini) => { ODEF[id] = { n, b: !!b, s: false, l: l || 0, t: t || '' }; if (mini) ODEF[id].mini = mini; };
  d(O.QG_MILL, '門口的小風車', 1, 0, '每戶門口一架。風一來就轉，轉的是屋裡的磨、風箱，有一家轉的是搖籃。', '#d8d0b8');
  d(O.QG_WHEEL, '牆上的大齒輪', 1, 0, '比人還高的齒輪嵌在牆上，一格一格地轉，屋裡傳出敲打聲。', '#b87a44');
  d(O.QG_CRANE, '吊貨的機關臂', 1, 0, '三節的銅臂，自己把貨從船上吊起來，放到岸上，再擺回去。沒人扳它。', '#8a6a44');
  d(O.QG_INSPECT, '驗貨的木人', 1, 0, '', '#a8845a');
  d(O.QG_FERRY, '奇肱的海船', 1, 0, '', '#a8844e');
  d(O.QG_FLYER, '飛車', 1, 0, '', '#c8a46a');
  d(O.QG_SOCK, '風袋', 1, 0, '紅白兩色的布袋，鼓著風指向西。車師說，風袋垂下來的天不飛。', '#d84a3a');
  d(O.QG_BLADE, '刀樁', 1, 0, '', '#8e92a3');
  d(O.QG_PLATE, '機關踏板', 0, 0, '');
  d(O.QG_HULK, '倒下的大木人', 1, 0, '', '#7a5a3a');
  d(O.QG_JUNK, '廢機關', 1, 0, '鏽成一團的齒輪與連桿，有一根還在慢慢抖。', '#6a5a4a');
  d(O.QG_PALM, '海棕', 1, 0, '細長的樹幹，頂上一蓬大葉子，被海風吹得往一邊倒。', '#3e7a3a');
  d(O.QG_SHRUB, '海邊的矮灌木', 1, 0, '貼著地長的硬葉灌木，鹹味很重。');
  d(O.QG_ROCK, '礁石', 1, 0, '青黑的礁石，縫裡卡著貝殼。浪打上來，碎成白沫。', '#2a3438');
  d(O.QG_DISPLAY, '陳列台', 1, 0, '', '#c8a46a');
  d(O.QG_LOCK, '圖紙庫的齒輪門', 0, 0, '', '#e8c45a');
  d(O.QG_CHAIR, '議事廳的椅子', 1, 0, '');
  d(O.QG_BENCH, '工作台', 1, 0, '台上散著鉗子、銼刀、一把沒裝完的小弩。', '#8a6a44');
  d(O.QG_LAMP, '發條路燈', 1, 3.4, '燈罩上有一顆小齒輪在轉，天黑了自己會亮。', '#f0d070');
  d(O.QG_FLAG, '千機旗', 1, 0, '');
  d(O.QG_SHELF, '圖紙架', 1, 0, '');
  d(O.QG_STALL, '鋪子的檯子', 1, 0, '');
  d(O.GN_QG_JADE, '文玉', 1);
  d(O.GN_QG_SCRAP, '廢零件堆', 1);
  d(O.QG_TOWER, '大齒輪柱', 1, 2, '總閣正中的柱子，十二層齒輪疊著轉，整座樓的機關都靠它帶。', '#e0a060');
})();
const QG_CU = ['#5a3418', '#8a5428', '#b87a44', '#e0a868'];   // 銅：暗到亮
const QG_PAT = ['#2e6a5e', '#4a9a8a', '#7cc4b0'];                // 銅鏽的青綠
const QG_WD = ['#3a2a1c', '#5e4630', '#86684a', '#a88a62'];      // 木
const QG_CENTER = [[60, 40, 10], [60, 17, 7]];                   // 同心圓地面的圓心（總閣、議事廳）與半徑

/* ---------- 地：整張逐像素畫（海、沙、礁、草、林、石板、銅地、碼頭、跑道） ---------- */
function qigongGround(g) {
  const W = MW * 16, H = MH * 16, img = g.getImageData(0, 0, W, H), dd = img.data, cache = {};
  const col = (h) => cache[h] || (cache[h] = rgb(h));
  const put = (o, c) => { dd[o] = c[0]; dd[o + 1] = c[1]; dd[o + 2] = c[2]; dd[o + 3] = 255; };
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const SEA = [col('#1c6a82'), col('#2486a0')], SHA = [col('#46a6ae'), col('#6cc6c0')];
  const wet = SEASON === 1 ? 0 : SEASON === 3 ? .08 : .04;   // 四季變化小：冬天草色淡一點
  const soft = (v) => v === G.QG_SAND || v === G.QG_GRASS || v === G.QG_FOREST, EDGE = new Uint8Array(MW * MH);   // 只有挨著別種軟地的格子才逐像素偏移取地（省時間）
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { const t = GR[K(x, y)]; if (soft(t)) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const u = inb(x + dx, y + dy) ? GR[K(x + dx, y + dy)] : t; if (u !== t && soft(u)) EDGE[K(x, y)] = 1; } }
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
    const tx = px >> 4, ty = py >> 4, k = K(tx, ty), o = (py * W + px) * 4, i = px & 15, j = py & 15;
    let t = GR[k];
    if (EDGE[k]) {   // 沙、草、林地的交界照雜訊咬進去，不是方塊
      const tj = GR[K(clamp((px + Math.round((vnoise(px / 10, py / 10, 4140) - .5) * 26)) >> 4, 0, MW - 1), clamp((py + Math.round((vnoise(px / 10, py / 10, 4141) - .5) * 26)) >> 4, 0, MH - 1))];
      if (soft(tj)) t = tj;
    }
    const n = vnoise(px / 9, py / 9, 3601) * .6 + vnoise(px / 3, py / 3, 3602) * .3 + h2(px, py, 3603) * .1;
    if (t === G.DEEP) {   // 亮的藍綠海：深淺斑塊、橫的浪光
      let c = mix(SEA[0], SEA[1], vnoise(px / 40, py / 26, 3604));
      if (vnoise(px / 22, py / 2.5, 3605) > .8) c = mix(c, col('#7ad0d8'), .45);
      put(o, c); continue;
    }
    if (t === G.SHALLOW) {   // 淺海：看得見底下的沙
      let c = mix(SHA[0], SHA[1], n); if (vnoise(px / 14, py / 3, 3606) > .78) c = mix(c, col('#e8f4ee'), .5);
      put(o, c); continue;
    }
    if (t === G.QG_SAND) {
      let c = col(['#d8ccae', '#e2d8bc', '#ebe3cb', '#f3eddb'][n < .35 ? 0 : n < .55 ? 1 : n < .8 ? 2 : 3]);
      if (h2(px, py, 3607) > .994) c = col('#f8c8b8'); else if (h2(px, py, 3608) > .995) c = col('#8ab8c0');   // 碎貝殼
      put(o, c); continue;
    }
    if (t === G.QG_REEF) {
      let c = col(['#26323a', '#2e3c44', '#3a4a50', '#4a5c62'][n < .3 ? 0 : n < .55 ? 1 : n < .8 ? 2 : 3]);
      const cr = Math.abs(vnoise(px / 6, py / 6, 3609) - .5); if (cr < .02) c = col('#1a2228');
      if (h2(px >> 1, py >> 1, 3610) > .985) c = col('#e8f0ec');   // 藤壺
      put(o, c); continue;
    }
    if (t === G.QG_GRASS) {
      let c = col(['#5e7e3a', '#6e8e42', '#7f9e4c', '#92ae58'][n < .3 ? 0 : n < .55 ? 1 : n < .8 ? 2 : 3]);
      if (vnoise(px / 16, py / 16, 3611) > .7) c = mix(c, col('#d8ccae'), .55);   // 沙從草裡透出來
      if (wet) c = mix(c, col('#b0a888'), wet);
      if (h2(px >> 1, py >> 1, 3612) > .985) c = col('#e8d860');
      put(o, c); continue;
    }
    if (t === G.QG_FOREST) {   // 機關林：黑褐的土，鏽屑、掉下來的螺栓
      let c = col(['#3e3c2a', '#4a4732', '#57543a', '#635e42'][n < .3 ? 0 : n < .55 ? 1 : n < .8 ? 2 : 3]);
      if (h2(px >> 1, py >> 1, 3613) > .975) c = col('#8a4a2a'); else if (h2(px, py, 3614) > .996) c = col('#c3c7d4');
      if (vnoise(px / 12, py / 12, 3615) > .74) c = mix(c, col('#3e5a30'), .5);   // 苔
      put(o, c); continue;
    }
    if (t === G.QG_SLATE) {   // 石板：兩排錯開的長方石，灰縫
      const row = j >> 3, off = row ? 6 : 0, cx = ((i + off) % 16) >> 3, seam = j % 8 === 7 || (i + off) % 8 === 7;
      const v = h2(tx * 2 + cx + row * 7, ty * 2 + row, 3616);
      let c = col(['#b0ab9c', '#bab5a6', '#c4bfb0', '#cdc9bb'][(v * 4) | 0]);
      if (seam) c = col('#8c887c'); else if (i % 8 === 0 || j % 8 === 0) c = mix(c, col('#e0dcd0'), .5);
      if (h2(px, py, 3617) > .993) c = col('#9a968a');
      put(o, c); continue;
    }
    if (t === G.QG_COPPER) {   // 銅地：以總閣（議事廳）中心一圈圈的同心圓，每圈帶齒，青綠的鏽斑
      const C = QG_CENTER.reduce((a, b) => (Math.hypot(tx - a[0], ty - a[1]) <= Math.hypot(tx - b[0], ty - b[1]) ? a : b));
      const dx = px - C[0] * 16 - 8, dy = py - C[1] * 16 - 8, r = Math.hypot(dx, dy) / 16, a = Math.atan2(dy, dx), band = Math.floor(r * 1.5);
      const teeth = Math.max(8, band * 10), tooth = ((a / (Math.PI * 2) + 1) * teeth) % 1 < .5, fr = r * 1.5 - band;
      let c = col(band % 2 ? QG_CU[1] : QG_CU[2]);
      if (fr < .1 || (fr > .9 && tooth)) c = col(QG_CU[3]); else if (fr > .82 && !tooth) c = col(QG_CU[0]);
      if (vnoise(px / 10, py / 10, 3618) > .76) c = mix(c, col(QG_PAT[1]), .6);
      if (r < .7) c = col(QG_CU[3]);
      put(o, c); continue;
    }
    if (t === G.QG_PLANK) {   // 碼頭木板：橫的板子、釘頭
      const p = j >> 2, v = h2(tx, ty * 4 + p, 3619);
      let c = col(['#9a7c54', '#a88a60', '#b4966a', '#c0a274'][(v * 4) | 0]);
      if (j % 4 === 3) c = col('#6a5238'); else if ((i + p * 5) % 16 === 0) c = col('#7a5e40');
      if (j % 4 === 1 && (i === 2 || i === 13)) c = col('#5a4a3a');
      put(o, c); continue;
    }
    if (t === G.QG_RUNWAY) {   // 跑道：灰白的大石，中間一道虛線
      let c = col(['#bcb49e', '#c6bea8', '#cfc8b2', '#d8d2bd'][n < .3 ? 0 : n < .55 ? 1 : n < .8 ? 2 : 3]);
      if (i === 0 || j === 0) c = col('#aaa28c');
      if (ty === 12 && j >= 7 && j <= 8 && tx % 2 === 0) c = col('#f4f0e0');
      if (ty === 12 && j >= 7 && j <= 8 && tx % 2 === 1 && i < 6) c = col('#f4f0e0');
      put(o, c); continue;
    }
  }
  g.putImageData(img, 0, 0);
}

/* ---------- 物件 ---------- */
function buildQigongSprites() {
  const shadow = (g, x, y, w) => { R(g, 'rgba(14,30,34,.22)', x + 1, y, w - 2, 1); R(g, 'rgba(14,30,34,.28)', x, y + 1, w, 1); };
  // 齒輪：圓心 (cx, cy)、半徑 r、轉了幾格 f（齒的位置跟著轉）
  const gear = (g, cx, cy, r, f, c, n) => {
    n = n || 8;
    for (let y = -r - 1; y <= r + 1; y++) for (let x = -r - 1; x <= r + 1; x++) {
      const d = Math.hypot(x, y), a = (Math.atan2(y, x) / (Math.PI * 2) + 1 + f / (n * 4)) % 1, th = (a * n) % 1 < .5;
      if (d <= r - 1) R(g, d < r * .35 ? c[0] : (x + y < 0 ? c[3] : c[2]), cx + x, cy + y, 1, 1);
      else if (d <= r) R(g, c[1], cx + x, cy + y, 1, 1);
      else if (d <= r + 1.2 && th) R(g, c[1], cx + x, cy + y, 1, 1);
    }
    R(g, OUT, cx, cy, 1, 1);
  };
  // 門口的小風車：一根桿、四片葉，四格動畫轉一圈
  defObj(O.QG_MILL, 16, 32, 1, 4, (g, v, f) => {
    shadow(g, 4, 30, 8);
    R(g, OUT, 7, 10, 3, 21); R(g, QG_WD[2], 8, 11, 1, 19); R(g, OUT, 5, 26, 7, 4); R(g, QG_WD[1], 6, 27, 5, 2);
    const cx = 8, cy = 9, a0 = f * Math.PI / 8;
    for (let b = 0; b < 4; b++) { const a = a0 + b * Math.PI / 2;
      for (let s = 2; s <= 7; s++) { const x = Math.round(cx + Math.cos(a) * s), y = Math.round(cy + Math.sin(a) * s * .8); R(g, OUT, x - 1, y - 1, 3, 3); }
      for (let s = 2; s <= 7; s++) { const x = Math.round(cx + Math.cos(a) * s), y = Math.round(cy + Math.sin(a) * s * .8); R(g, b % 2 ? '#e8e0c8' : '#d84a3a', x, y, 1, 1); R(g, b % 2 ? '#c8bea0' : '#a83428', x + (s % 2), y, 1, 1); } }
    R(g, OUT, cx - 1, cy - 1, 3, 3); R(g, QG_CU[3], cx, cy, 1, 1);
  });
  // 牆上的大齒輪：木架上一大一小兩顆咬著轉
  defObj(O.QG_WHEEL, 16, 28, 1, 4, (g, v, f) => {
    shadow(g, 1, 26, 14);
    R(g, OUT, 1, 6, 2, 21); R(g, OUT, 13, 6, 2, 21); R(g, QG_WD[2], 1, 7, 1, 19); R(g, QG_WD[2], 13, 7, 1, 19);
    gear(g, 8, 12, 6, f, QG_CU, 10); gear(g, 11, 22, 3, -f * 2, [QG_PAT[0], QG_PAT[0], QG_PAT[1], QG_PAT[2]], 6);
  });
  // 吊貨的機關臂（寬兩格）：底座、三節銅臂，吊著一口箱子上上下下
  defObj(O.QG_CRANE, 32, 44, 1, 4, (g, v, f) => {
    shadow(g, 2, 42, 14);
    R(g, OUT, 2, 32, 14, 10); R(g, '#5a5a62', 3, 33, 12, 8); R(g, '#7a7a84', 3, 33, 12, 1); gear(g, 9, 37, 3, f, QG_CU, 6);
    const sw = [0, 1, 2, 1][f], tip = [22 + sw * 2, 6 + sw];
    const seg = (x0, y0, x1, y1) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let s = 0; s <= n; s++) { const x = Math.round(x0 + (x1 - x0) * s / n), y = Math.round(y0 + (y1 - y0) * s / n); R(g, OUT, x - 1, y - 1, 3, 3); } for (let s = 0; s <= n; s++) { const x = Math.round(x0 + (x1 - x0) * s / n), y = Math.round(y0 + (y1 - y0) * s / n); R(g, QG_CU[2], x, y, 1, 1); } };
    seg(9, 32, 10, 16); seg(10, 16, tip[0], tip[1]);
    R(g, OUT, 9, 15, 3, 3); R(g, QG_CU[3], 10, 16, 1, 1); R(g, OUT, tip[0] - 1, tip[1] - 1, 3, 3); R(g, QG_CU[3], tip[0], tip[1], 1, 1);
    const cy = 14 + [0, 4, 8, 4][f]; R(g, '#d8d0b8', tip[0], tip[1] + 1, 1, cy - tip[1]);
    R(g, OUT, tip[0] - 4, cy, 9, 8); R(g, QG_WD[2], tip[0] - 3, cy + 1, 7, 6); R(g, QG_WD[3], tip[0] - 3, cy + 1, 7, 1); R(g, QG_WD[1], tip[0] - 3, cy + 4, 7, 1);
  });
  // 驗貨的木人：方頭一隻亮眼，胸口一本帳；兩格動畫眼光左右掃
  defObj(O.QG_INSPECT, 16, 26, 1, 2, (g, v, f) => {
    shadow(g, 3, 24, 10);
    R(g, OUT, 4, 2, 9, 8); R(g, QG_WD[2], 5, 3, 7, 6); R(g, QG_WD[3], 5, 3, 7, 1); R(g, '#1a1a1a', 5, 5, 7, 2); R(g, '#ffd86a', 6 + f * 4, 5, 2, 2);
    R(g, OUT, 3, 10, 11, 10); R(g, QG_WD[1], 4, 11, 9, 8); R(g, '#e8e0c8', 6, 12, 5, 5); R(g, '#8a7a5a', 7, 13, 3, 1); R(g, '#8a7a5a', 7, 15, 3, 1);
    R(g, OUT, 5, 20, 2, 5); R(g, OUT, 10, 20, 2, 5); R(g, QG_CU[1], 1, 11, 2, 6); R(g, QG_CU[1], 14, 11, 2, 6);
  });
  // 奇肱的海船（寬三格）：尖頭的海船，一面竹篾帆上畫著齒輪
  defObj(O.QG_FERRY, 48, 40, 1, 2, (g, v, f) => {
    const hull = ['#3a2616', '#5e3e22', '#7e5632', '#a07444'];
    for (let x = 2; x < 46; x++) { const e = Math.min(x - 2, 45 - x), hh = Math.min(7, 1 + e * .5) | 0, top = 28 - hh, bot = 28 + hh;
      R(g, OUT, x, top - 1, 1, bot - top + 2); R(g, hull[2], x, top, 1, bot - top); R(g, hull[3], x, top, 1, 1); R(g, hull[0], x, bot - 1, 1, 1); if (e > 3) R(g, hull[1], x, top + 2, 1, bot - top - 4); }
    for (let x = 10; x < 40; x += 7) R(g, hull[0], x, 24, 1, 9);
    R(g, OUT, 23, 1, 3, 28); R(g, QG_WD[2], 24, 2, 1, 26);
    R(g, OUT, 14, 3, 21, 18); for (let y = 4; y < 20; y++) R(g, y % 3 ? '#e8dcc0' : '#c8b898', 15, y, 19, 1);
    gear(g, 24, 11, 4, f, [QG_CU[0], QG_CU[1], QG_CU[1], QG_CU[2]], 8);
    R(g, 'rgba(160,220,220,.45)', 2, 36 + f, 44, 1); R(g, 'rgba(160,220,220,.25)', 6, 38 - f, 36, 1);
  });
  OBJSPR[O.QG_FERRY].ox = 0;
  // 飛車（寬四格）：一隻大木鳥，竹骨布翼，背上一個坐人的木斗，尾巴是一把風扇
  defObj(O.QG_FLYER, 64, 48, 1, 2, (g, v, f) => {
    R(g, 'rgba(14,30,34,.2)', 10, 40, 44, 5);
    const wy = f ? 1 : 0;
    for (const s of [-1, 1]) for (let i = 0; i < 26; i++) { const x = 32 + s * (4 + i), y0 = 16 - Math.round(i * .25) + wy * (i > 12 ? 1 : 0), h = Math.max(3, 14 - Math.round(i * .4));
      R(g, OUT, x, y0 - 1, 1, h + 2); R(g, i % 5 === 0 ? QG_WD[1] : '#e8dcc0', x, y0, 1, h); R(g, '#c8b898', x, y0 + h - 2, 1, 2); }
    R(g, OUT, 26, 10, 12, 30); R(g, QG_WD[2], 27, 11, 10, 28); R(g, QG_WD[3], 27, 11, 3, 28); R(g, QG_WD[1], 27, 36, 10, 2);
    R(g, OUT, 27, 4, 10, 8); R(g, QG_WD[2], 28, 5, 8, 6); R(g, '#1a1a1a', 30, 6, 2, 2); R(g, '#ffd86a', 30, 6, 1, 1); R(g, '#e0a868', 36, 7, 3, 2);   // 鳥頭、嘴
    R(g, OUT, 28, 18, 8, 8); R(g, '#5e4630', 29, 19, 6, 6);   // 木斗
    for (let i = 0; i < 4; i++) { const a = f * .8 + i * Math.PI / 2; R(g, '#c3c7d4', 32 + Math.round(Math.cos(a) * 4), 42 + Math.round(Math.sin(a) * 2), 2, 1); }
    R(g, OUT, 31, 41, 3, 3); R(g, QG_CU[3], 32, 42, 1, 1);
  });
  OBJSPR[O.QG_FLYER].ox = -24;
  // 風袋：桿頂一條紅白的布袋，四格動畫抖
  defObj(O.QG_SOCK, 16, 36, 1, 4, (g, v, f) => {
    shadow(g, 3, 34, 6); R(g, OUT, 3, 2, 3, 33); R(g, '#c3c7d4', 4, 3, 1, 31);
    for (let x = 0; x < 10; x++) { const y = 4 + Math.round(Math.sin(x / 2 + f * 1.6) * 1) + (x >> 2), h = 5 - (x >> 2); R(g, OUT, 6 + x, y - 1, 1, h + 2); R(g, (x >> 1) % 2 ? '#f0ece0' : '#d84a3a', 6 + x, y, 1, h); }
  });
  // 刀樁：一根樁、兩把刀；v0 收著、v1 轉起來（四格）
  defObj(O.QG_BLADE, 16, 26, 2, 4, (g, v, f) => {
    shadow(g, 3, 24, 10);
    R(g, OUT, 6, 6, 5, 18); R(g, QG_WD[1], 7, 7, 3, 16); R(g, QG_WD[2], 7, 7, 1, 16); R(g, OUT, 4, 21, 9, 4); R(g, '#5a5a62', 5, 22, 7, 2);
    const cy = 10, a0 = v ? f * Math.PI / 4 : Math.PI / 2;
    for (const s of [0, Math.PI]) for (let r = 2; r <= 7; r++) { const a = a0 + s, x = Math.round(8 + Math.cos(a) * r), y = Math.round(cy + Math.sin(a) * r * .6); R(g, OUT, x - 1, y - 1, 2, 3); R(g, r > 5 ? '#e8ecf4' : '#a8acb8', x, y, 1, 1); }
    R(g, OUT, 6, cy - 2, 5, 5); R(g, v ? '#d84a3a' : QG_CU[2], 7, cy - 1, 3, 3);
    if (v) R(g, 'rgba(232,236,244,.35)', 1, cy - 4, 15, 8);
  });
  // 機關踏板：v0 看不出來（不畫）、v1 看出來了（一塊鐵板、四顆鉚釘、縫裡的箭孔）
  defObj(O.QG_PLATE, 16, 16, 2, 1, (g, v) => {
    if (!v) return;
    R(g, OUT, 2, 2, 12, 12); R(g, '#6a6e78', 3, 3, 10, 10); R(g, '#8a8e98', 3, 3, 10, 1);
    for (const [x, y] of [[4, 4], [11, 4], [4, 11], [11, 11]]) R(g, '#c3c7d4', x, y, 1, 1);
    R(g, '#2a2233', 6, 7, 4, 1); R(g, '#d84a3a', 7, 6, 2, 1);
  });
  // 倒下的大木人（寬兩格）：仰躺，胸口的蓋子開著；v1 拆過了
  defObj(O.QG_HULK, 32, 22, 2, 1, (g, v) => {
    R(g, 'rgba(14,20,14,.3)', 1, 18, 30, 3);
    R(g, OUT, 1, 6, 9, 9); R(g, QG_WD[2], 2, 7, 7, 7); R(g, '#1a1a1a', 3, 9, 5, 2); R(g, v ? '#3a3a3a' : '#ffb040', 4, 9, 1, 1);   // 頭
    R(g, OUT, 9, 4, 16, 14); R(g, QG_WD[1], 10, 5, 14, 12); R(g, QG_WD[2], 10, 5, 14, 2);
    R(g, OUT, 13, 7, 8, 8); R(g, '#1a1410', 14, 8, 6, 6); if (!v) gear(g, 17, 11, 2, 0, QG_CU, 6);
    R(g, OUT, 24, 6, 7, 4); R(g, QG_WD[2], 25, 7, 5, 2); R(g, OUT, 24, 12, 7, 4); R(g, QG_WD[2], 25, 13, 5, 2);   // 腿
    R(g, OUT, 11, 0, 3, 5); R(g, QG_CU[1], 12, 1, 1, 4); R(g, OUT, 18, 17, 6, 3); R(g, QG_CU[1], 19, 18, 4, 1);   // 手
    for (let i = 0; i < 5; i++) R(g, '#3e5a30', 2 + (h2(i, 1, 3630) * 26 | 0), 15 + (h2(i, 2, 3630) * 4 | 0), 2, 1);
  });
  OBJSPR[O.QG_HULK].ox = 0;
  // 廢機關：v0 一堆齒輪、v1 一隻斷了的機關臂、v2 翻倒的輪子
  defObj(O.QG_JUNK, 16, 18, 3, 1, (g, v) => {
    shadow(g, 1, 16, 14);
    if (v === 0) { gear(g, 6, 11, 4, 1, ['#3a2a1c', '#6a4a2a', '#8a5a34', '#a8744a'], 8); gear(g, 11, 8, 3, 0, ['#2e4a44', '#3a6a5e', '#4a8a7a', '#6aa898'], 6); }
    else if (v === 1) { for (let i = 0; i < 10; i++) { R(g, OUT, 2 + i, 12 - (i >> 1), 3, 3); R(g, i % 3 ? '#8a5a34' : '#a8744a', 3 + i, 13 - (i >> 1), 1, 1); } R(g, OUT, 12, 5, 4, 4); R(g, '#6a6e78', 13, 6, 2, 2); }
    else { R(g, OUT, 2, 6, 12, 10); R(g, '#5a4632', 3, 7, 10, 8); R(g, '#7a5e42', 3, 7, 10, 1); R(g, '#2a2233', 7, 10, 2, 2); for (let i = 0; i < 4; i++) R(g, '#3a2a1c', 4 + i * 3, 9, 1, 5); }
  });
  // 海棕：細長彎的幹、頂上一蓬大葉
  defObj(O.QG_PALM, 32, 44, 2, 1, (g, v) => {
    shadow(g, 10, 41, 12);
    const lean = v ? -1 : 1;
    for (let y = 16; y < 42; y++) { const x = 15 + Math.round(lean * (42 - y) * (42 - y) / 180); R(g, OUT, x - 1, y, 4, 1); R(g, y % 3 ? '#8a6a44' : '#6a4e30', x, y, 2, 1); }
    const tx = 15 + Math.round(lean * 26 * 26 / 180), ty = 15;
    for (let b = 0; b < 7; b++) { const a = -Math.PI / 2 + (b - 3) * .55; for (let s = 1; s <= 13; s++) { const x = Math.round(tx + Math.cos(a) * s), y = Math.round(ty + Math.sin(a) * s * .7 + s * s * .045); R(g, OUT, x - 1, y - 1, 3, 3); } }
    for (let b = 0; b < 7; b++) { const a = -Math.PI / 2 + (b - 3) * .55; for (let s = 1; s <= 13; s++) { const x = Math.round(tx + Math.cos(a) * s), y = Math.round(ty + Math.sin(a) * s * .7 + s * s * .045); R(g, s < 6 ? '#4a8a3a' : '#3a7a34', x, y, 1, 1); if (s % 3 === 0) R(g, '#6aaa4a', x, y - 1, 1, 1); } }
    R(g, OUT, tx - 2, ty - 1, 5, 4); R(g, '#7a5a2a', tx - 1, ty, 3, 2);
  });
  OBJSPR[O.QG_PALM].ox = -8;
  defObj(O.QG_SHRUB, 16, 14, 2, 1, (g, v) => {
    shadow(g, 1, 12, 14);
    for (let i = 0; i < 9; i++) { const x = 2 + (h2(i, v, 3631) * 10 | 0), y = 3 + (h2(i, v + 2, 3631) * 7 | 0); R(g, OUT, x - 1, y - 1, 5, 4); }
    for (let i = 0; i < 9; i++) { const x = 2 + (h2(i, v, 3631) * 10 | 0), y = 3 + (h2(i, v + 2, 3631) * 7 | 0); R(g, i % 2 ? '#5a7a3a' : '#6e9244', x, y, 3, 2); R(g, '#8aae5a', x, y, 1, 1); }
  });
  defObj(O.QG_ROCK, 16, 16, 2, 1, (g, v) => {
    R(g, 'rgba(230,246,240,.5)', 0, 13, 16, 2);   // 浪的白沫
    const pts = v ? [[2, 6, 12, 8], [5, 3, 7, 4]] : [[1, 5, 9, 9], [8, 7, 7, 7]];
    for (const [x, y, w, h] of pts) { R(g, OUT, x, y, w, h); R(g, '#3a4a50', x + 1, y + 1, w - 2, h - 2); R(g, '#5a6c72', x + 1, y + 1, w - 2, 1); R(g, '#e8f0ec', x + 2, y + h - 2, 1, 1); }
  });
  // 陳列台：石座上一件機巧；v0 機關鳥、v1 連弩、v2 一座小齒輪塔、v3 小飛車
  defObj(O.QG_DISPLAY, 16, 24, 4, 2, (g, v, f) => {
    shadow(g, 2, 22, 12);
    R(g, OUT, 3, 14, 10, 9); R(g, '#c8c0a8', 4, 15, 8, 7); R(g, '#e0d8c4', 4, 15, 8, 1); R(g, QG_CU[2], 4, 18, 8, 1);
    if (v === 0) { R(g, OUT, 4, 6 - f, 9, 6); R(g, QG_CU[2], 5, 7 - f, 7, 4); R(g, QG_CU[3], 5, 7 - f, 3, 1); R(g, '#1a1a1a', 10, 8 - f, 1, 1); R(g, '#e8dcc0', 3 + f, 5 - f, 3, 2); R(g, '#e8dcc0', 10 - f, 5 - f, 3, 2); }
    else if (v === 1) { R(g, OUT, 3, 8, 11, 3); R(g, QG_WD[2], 4, 9, 9, 1); R(g, OUT, 7, 4, 3, 11); R(g, '#c3c7d4', 8, 5, 1, 9); R(g, '#e8e0c8', 4, 10, 8, 1); }
    else if (v === 2) { gear(g, 8, 11, 3, f, QG_CU, 6); gear(g, 8, 6, 2, -f, [QG_PAT[0], QG_PAT[0], QG_PAT[1], QG_PAT[2]], 6); }
    else { R(g, OUT, 2, 8, 12, 3); R(g, '#e8dcc0', 3, 9, 10, 1); R(g, OUT, 6, 6, 4, 7); R(g, QG_WD[2], 7, 7, 2, 5); R(g, '#c3c7d4', 7 + f, 12, 2, 1); }
  });
  // 圖紙庫的齒輪門：v0 鎖著（大齒輪卡住門）、v1 開了（齒輪轉到一邊）
  defObj(O.QG_LOCK, 16, 28, 2, 1, (g, v) => {
    R(g, OUT, 0, 0, 16, 28); R(g, '#4a4a52', 1, 1, 14, 6); R(g, '#6a6a74', 1, 1, 14, 1);
    if (v) { R(g, '#1a1410', 2, 7, 12, 21); gear(g, 2, 16, 4, 0, QG_CU, 8); }
    else { R(g, '#3a2a1c', 2, 7, 12, 21); R(g, '#5a4232', 3, 8, 10, 19); gear(g, 8, 17, 5, 0, QG_CU, 10); R(g, '#1a1a1a', 7, 16, 3, 3); }
  });
  // 議事廳的椅子：v0 射日宗（朱紅椅背、金日）、v1 千機閣（銅齒輪椅背）、v2 換骨樓（黑鐵椅、轉過去背對大家：看到的是椅背的後面與骨白的鉚釘）
  defObj(O.QG_CHAIR, 16, 24, 3, 1, (g, v) => {
    shadow(g, 2, 22, 12);
    const c = [['#7a2a22', '#a83a2e', '#d85a44'], [QG_CU[0], QG_CU[1], QG_CU[2]], ['#1e1e24', '#2e2e36', '#44444e']][v];
    R(g, OUT, 2, 14, 12, 4); R(g, c[1], 3, 15, 10, 2); R(g, OUT, 3, 18, 2, 5); R(g, OUT, 11, 18, 2, 5);
    if (v < 2) { R(g, OUT, 2, 1, 12, 14); R(g, c[1], 3, 2, 10, 12); R(g, c[2], 3, 2, 10, 1);
      if (v === 0) { R(g, '#f2d040', 6, 5, 4, 4); R(g, '#f2d040', 7, 4, 2, 6); R(g, '#f2d040', 5, 6, 6, 2); }
      else gear(g, 8, 7, 3, 0, [QG_CU[1], QG_PAT[0], QG_CU[3], QG_CU[3]], 8); }
    else { R(g, OUT, 2, 6, 12, 9); R(g, c[0], 3, 7, 10, 7); for (const x of [4, 7, 10]) { R(g, '#e8e0d0', x, 8, 1, 1); R(g, '#e8e0d0', x, 12, 1, 1); } R(g, c[2], 3, 7, 10, 1); }
  });
  // 工作台（寬兩格）
  defObj(O.QG_BENCH, 32, 20, 1, 1, (g) => {
    shadow(g, 1, 18, 30);
    R(g, OUT, 1, 6, 30, 9); R(g, QG_WD[2], 2, 7, 28, 6); R(g, QG_WD[3], 2, 7, 28, 1); R(g, OUT, 2, 15, 3, 4); R(g, OUT, 27, 15, 3, 4);
    gear(g, 7, 9, 2, 0, QG_CU, 6); R(g, '#c3c7d4', 12, 8, 6, 1); R(g, '#c3c7d4', 13, 10, 1, 3); R(g, OUT, 20, 8, 8, 3); R(g, QG_WD[1], 21, 9, 6, 1); R(g, '#e8e0c8', 22, 10, 4, 1);
  });
  OBJSPR[O.QG_BENCH].ox = 0;
  // 發條路燈：銅桿、燈罩上一顆小齒輪
  defObj(O.QG_LAMP, 16, 36, 1, 2, (g, v, f) => {
    shadow(g, 4, 34, 8);
    R(g, OUT, 7, 8, 3, 27); R(g, QG_CU[1], 8, 9, 1, 25); R(g, QG_CU[3], 8, 9, 1, 3);
    R(g, OUT, 4, 2, 9, 8); R(g, '#f6dc7a', 5, 3, 7, 6); R(g, '#fff4c0', 6, 4, 3, 3 + f); R(g, QG_CU[2], 5, 8, 7, 1);
    gear(g, 12, 3, 2, f, QG_CU, 5);
  });
  // 千機旗：銅色的桿、米白的旗、旗上三個咬著的齒輪（缺一齒）
  defObj(O.QG_FLAG, 16, 42, 1, 2, (g, v, f) => {
    shadow(g, 3, 40, 6);
    R(g, OUT, 3, 2, 3, 39); R(g, QG_CU[2], 4, 3, 1, 37); R(g, OUT, 3, 1, 3, 2); R(g, QG_CU[3], 4, 1, 1, 1);
    for (let y = 4; y < 20; y++) { const sw = Math.round(Math.sin(y / 3 + f * 2) * .8); R(g, OUT, 6 + sw, y, 10, 1); R(g, '#efe6cf', 6 + sw, y, 9, 1); }
    const sx = Math.round(Math.sin(f * 2) * .5);
    for (const [x, y, c] of [[9, 9, QG_CU[2]], [12, 9, QG_PAT[1]], [10, 13, QG_CU[1]]]) { R(g, OUT, x - 1 + sx, y - 1, 4, 4); R(g, c, x + sx, y, 2, 2); }
    R(g, '#efe6cf', 13 + sx, 8, 1, 1);
  });
  // 圖紙架：一格一格捲起來的圖紙
  defObj(O.QG_SHELF, 16, 26, 1, 1, (g) => {
    shadow(g, 1, 24, 14);
    R(g, OUT, 1, 1, 14, 23); R(g, QG_WD[1], 2, 2, 12, 21);
    for (let r = 0; r < 4; r++) { R(g, QG_WD[3], 2, 6 + r * 5, 12, 1); for (let c = 0; c < 4; c++) { R(g, h2(r, c, 3632) < .3 ? '#a8c4d8' : '#efe6cf', 3 + c * 3, 3 + r * 5, 2, 3); R(g, '#8a7a5a', 3 + c * 3, 4 + r * 5, 2, 1); } }
  });
  // 鋪子的檯子（寬兩格）：v0 零件（一盤盤齒輪發條）、v1 機關鳥（一排銅鳥）、v2 食肆（海藻餅、烤魚）
  defObj(O.QG_STALL, 32, 22, 3, 2, (g, v, f) => {
    shadow(g, 1, 20, 30);
    R(g, OUT, 1, 10, 30, 9); R(g, QG_WD[2], 2, 11, 28, 6); R(g, QG_WD[3], 2, 11, 28, 1); R(g, QG_CU[2], 2, 16, 28, 1);
    if (v === 0) for (let i = 0; i < 4; i++) gear(g, 5 + i * 7, 8, 2, f + i, i % 2 ? [QG_PAT[0], QG_PAT[0], QG_PAT[1], QG_PAT[2]] : QG_CU, 6);
    else if (v === 1) for (let i = 0; i < 4; i++) { const x = 3 + i * 7, y = 5 - ((f + i) % 2); R(g, OUT, x, y, 6, 5); R(g, QG_CU[2], x + 1, y + 1, 4, 3); R(g, QG_CU[3], x + 1, y + 1, 2, 1); R(g, '#1a1a1a', x + 4, y + 2, 1, 1); R(g, '#e0a868', x + 5, y + 2, 1, 1); }
    else { for (let i = 0; i < 3; i++) { R(g, OUT, 3 + i * 6, 6, 5, 5); R(g, '#2e4a2a', 4 + i * 6, 7, 3, 3); R(g, '#4a6a3a', 4 + i * 6, 7, 1, 1); } R(g, OUT, 21, 6, 9, 4); R(g, '#c8844a', 22, 7, 7, 2); R(g, '#e8dcc0', 27, 7, 1, 2); }
  });
  OBJSPR[O.QG_STALL].ox = 0;
  // 文玉：礁石縫裡露出一角青白的玉（ore：v2 可採、v3 採過；v0/v1 同畫）
  defObj(O.GN_QG_JADE, 16, 14, 4, 1, (g, v) => {
    R(g, OUT, 1, 4, 14, 10); R(g, '#3a4a50', 2, 5, 12, 8); R(g, '#5a6c72', 2, 5, 12, 1);
    if (v % 2) { R(g, '#2a3438', 6, 7, 4, 3); return; }
    for (const [x, y] of [[5, 6], [9, 8]]) { R(g, OUT, x - 1, y - 1, 4, 4); R(g, '#c8e8d8', x, y, 2, 2); R(g, '#f0fff8', x, y, 1, 1); }
  });
  // 廢零件堆：一小堆鏽齒輪、彈簧；採過剩幾顆螺栓
  defObj(O.GN_QG_SCRAP, 16, 14, 2, 1, (g, v) => {
    if (v) { R(g, '#6a6e78', 5, 10, 2, 1); R(g, '#8a5a34', 9, 11, 2, 1); return; }
    gear(g, 6, 8, 3, 1, ['#3a2a1c', '#6a4a2a', '#8a5a34', '#c8844a'], 6);
    for (let i = 0; i < 4; i++) R(g, i % 2 ? '#c3c7d4' : '#8e92a3', 10 + i, 7 + (i % 2) * 2, 1, 2);
    R(g, OUT, 9, 11, 6, 2); R(g, '#c3c7d4', 10, 11, 4, 1);
  });
  // 總閣中央的大齒輪柱（寬兩格、三格高）：疊著轉的齒輪，頂上一盞燈
  defObj(O.QG_TOWER, 32, 52, 1, 4, (g, v, f) => {
    R(g, 'rgba(20,14,8,.3)', 2, 48, 28, 4);
    R(g, OUT, 12, 6, 8, 44); R(g, '#4a4a52', 13, 7, 6, 42); R(g, '#6a6a74', 13, 7, 2, 42);
    for (let i = 0; i < 5; i++) gear(g, 16 + (i % 2 ? 6 : -6), 12 + i * 8, i % 2 ? 4 : 5, i % 2 ? -f : f, i % 2 ? [QG_PAT[0], QG_PAT[0], QG_PAT[1], QG_PAT[2]] : QG_CU, i % 2 ? 7 : 9);
    R(g, OUT, 11, 0, 10, 7); R(g, '#f6dc7a', 12, 1, 8, 5); R(g, '#fff4c0', 14, 2, 4, 2 + (f & 1));
  });
  OBJSPR[O.QG_TOWER].ox = 0;
}
{ const BR0 = buildRoadSprites; buildRoadSprites = function () { BR0(); buildQigongSprites(); }; }

/* ---------- 敵人（16×16，朝右） ---------- */
const QG_SPR = {
  // 巡的木人：方頭獨眼、胸口一顆齒輪、手上一根木槍
  patrol: ['......oooo......', '.....owwWwo.....', '.....oeEwwo.....', '.....owwwwo...m.', '......oooo...om.', '....oooooooo.o..', '...owwwggwwwoo..', '..oWowgGGgwoWo..', '..oWowggggwo.o..', '...owwwggwwwo...', '....oooooooo....', '.....oWo.oWo....', '.....oWo.oWo....', '.....oWo.oWo....', '....ooWo.oWoo...', '....oooo.oooo...'],
  // 轉刀木人：圓桶身，兩邊伸出長刀
  blade: ['......oooo......', '.....owwwwo.....', '.....oeEEwo.....', '......oooo......', '.mm..oooooo..mm.', '..mmowwwwwwomm..', '...mowWggWwom...', '....owggggwo....', '...mowWggWwom...', '..mmowwwwwwomm..', '.mm..oooooo..mm.', '......oWWo......', '......oWWo......', '.....ooWWoo.....', '.....oooooo.....', '................'],
  // 冒煙木人：胸口一個裂開的爐膛，紅光，背後冒煙
  boom: ['.ss..oooo.......', 'ss..owwwwo......', '.s..oeEwwo......', '....owwwwo......', '...oooooooo.....', '..owwwwwwwwo....', '..owoorrrowo....', '..owoRrRrowo....', '..owoorrrowo....', '..owwwwwwwwo....', '...oooooooo.....', '....oWo.oWo.....', '....oWo.oWo.....', '....oWo.oWo.....', '...ooWo.oWoo....', '...oooo.oooo....'],
  // 鮨魚：魚身、狗頭（經文：其狀如魚而犬首，其音如嬰兒）
  yi: ['................', '................', '................', '..oo.......oo...', '.obo......obbo..', '.obbo....obbbo..', '..obbooooobbbbo.', '...oSSSSSSobeSbo', '..oSsSsSsSSbbbbo', '.ooSSSSSSSSoBnbo', 'oFfoSSSSSSSobbo.', '.oFooSSSSSoooo..', '..o..ooooo......', '................', '................', '................'],
  // 並封：像豬，前後都有頭
  bing: ['................', '................', '................', '................', '..oo........oo..', '.okko......okko.', 'okeko.oooo.okeko', 'onkkooppppookkno', 'onkkopppppppkkno', '.okkoppPpPppokko', '..oooppppppppoo.', '....oppppppppo..', '....oppooooppo..', '....oko....oko..', '....ooo....ooo..', '................']
};
const QG_PAL = {
  patrol: { o: OUT, w: '#a8845a', W: '#7a5a3a', e: '#1a1a1a', E: '#ffb040', g: '#b87a44', G: '#e0a868', m: '#c3c7d4' },
  spar: { o: OUT, w: '#c8b088', W: '#9a7a52', e: '#1a1a1a', E: '#7cc4b0', g: '#4a9a8a', G: '#7cc4b0', m: '#e8dcc0' },
  blade: { o: OUT, w: '#8a6a44', W: '#5e4630', e: '#1a1a1a', E: '#ff5a4a', g: '#b87a44', G: '#e0a868', m: '#e8ecf4' },
  boom: { o: OUT, w: '#7a6248', W: '#5a4632', e: '#1a1a1a', E: '#ff8a40', r: '#d84a2a', R: '#ffd060', s: '#8a8a8a' },
  yi: { o: OUT, b: '#8a6a4a', B: '#5a4030', e: '#1a1a1a', n: '#2a1a1a', S: '#5a8a9a', s: '#8ab8c4', F: '#3a6a7a', f: '#6a9aa8' },
  bing: { o: OUT, k: '#3a2a2a', e: '#e8d060', n: '#c88a8a', p: '#6a4a4a', P: '#8a6a6a' }
};
const QG_SPRC = {};
function qgSprite(id) {
  if (!QG_SPRC[id]) { const [c, g] = mkc(16, 16), rows = QG_SPR[id === 'spar' ? 'patrol' : id]; if (rows) PX(g, rows, QG_PAL[id], 0, 0); c.legs = 0; QG_SPRC[id] = c; }
  return QG_SPRC[id];
}
Object.assign(FOE_SPR, { qg_patrol: { qg: 'patrol' }, qg_blade: { qg: 'blade' }, qg_boom: { qg: 'boom' }, qg_spar: { qg: 'spar' }, qg_birds: { qg: 'birds' }, qg_yi: { qg: 'yi' }, qg_bing: { qg: 'bing' } });
{ const CS0 = charSprite; charSprite = function (look, back) { return look && look.qg ? qgSprite(look.qg) : CS0(look, back); }; }
// 機關鳥群：幾隻銅鳥繞著飛；本地人：一邊是銅色的機關臂、另一邊袖子打結，戴護目鏡（閣主兩隻都是機關臂）；轉刀木人的刀光
{ const DE0 = drawEnt; drawEnt = function (e, p, now) {
  DE0(e, p, now);
  const sx = Math.round(p[0] * 16 - camx), sy = Math.round(p[1] * 16 - camy - (p[2] || 0));
  if (e.k === 'mon' && e.mon === 'qg_birds' && !e.dead) return qgBirds(e, sx, sy, now);
  if (e.k === 'mon' && e.mon === 'qg_blade' && !e.dead && e.aw) { const a = now / 90; for (let i = 0; i < 6; i++) { const b = a + i * Math.PI / 3; R(vg, 'rgba(232,236,244,.35)', sx + 8 + Math.round(Math.cos(b) * 8), sy + 8 + Math.round(Math.sin(b) * 5), 2, 1); } return; }
  const d = e.k === 'npc' && !e.down && e.st !== 's' && DEF[e.def]; if (!d || !d.qgx) return;
  const fl = e.fx < 0, X = (x) => sx + (fl ? 15 - x : x);
  const arm = (x) => { R(vg, OUT, X(x) - (fl ? 1 : 0), sy + 9, 2, 6); R(vg, QG_CU[2], X(x) - (fl ? 1 : 0), sy + 10, 1, 4); R(vg, QG_CU[3], X(x) - (fl ? 1 : 0), sy + 11, 1, 1); R(vg, '#e8ecf4', X(x) - (fl ? 1 : 0), sy + 14, 1, 1); };
  arm(13); if (d.qgx === 'arm2') arm(2); else { R(vg, OUT, X(2) - (fl ? 1 : 0), sy + 11, 2, 2); R(vg, '#d8cfb8', X(2) - (fl ? 1 : 0), sy + 11, 1, 1); }   // 另一邊：空袖子打個結
  if (d.qgGog !== 0) { const lk = typeof lookOf === 'function' ? lookOf(e) : d.look, H = lk && CH_HEADS[lk.head], ey = H ? H.f.findIndex(r => r.includes('e')) - (H.top || 0) : 7;
    if (ey > 0) { R(vg, '#5a3418', sx + 3, sy + ey, 10, 1); for (const x of [5, 10]) { R(vg, OUT, X(x) - 1, sy + ey - 1, 3, 3); R(vg, '#9ad8e0', X(x), sy + ey, 1, 1); } } }
}; }
function qgBirds(e, sx, sy, now) {
  for (let i = 0; i < 5; i++) {
    const a = now / (420 - i * 25) + i * 1.25 + (e._seed || 0), x = Math.round(sx + 8 + Math.cos(a) * (3 + i % 3 * 2)), y = Math.round(sy + 6 + Math.sin(a * 1.4) * 3), w = ((now / 120 + i) | 0) % 2;
    R(vg, OUT, x - 2, y - 1, 5, 3); R(vg, QG_CU[2], x - 1, y, 3, 1); R(vg, '#e8dcc0', x - 2 + (w ? 0 : 1), y - 1 - w, 1, 1); R(vg, '#e8dcc0', x + 2 - (w ? 0 : 1), y - 1 - w, 1, 1);
  }
}

/* ---------- 物品圖示（16×16） ---------- */
const QG_ICP = { o: OUT, c: '#8a5428', C: '#b87a44', h: '#e0a868', p: '#2e6a5e', P: '#4a9a8a', q: '#7cc4b0', w: '#efe6cf', W: '#ffffff', m: '#8e92a3', M: '#c3c7d4', k: '#1a1a1a', y: '#f6dc7a', Y: '#fff4c0', b: '#5e4630', B: '#86684a',
  g: '#2e4a2a', G: '#4a6a3a', j: '#a8d8c4', J: '#e0fff0', r: '#d84a3a', s: '#6a5238', S: '#a88a60' };
const QG_ICONS = {
  qg_gear: ['................', '.......oo.......', '...oo.oCCo.oo...', '..oCCooCCooCCo..', '..oChCCCCCChCo..', '...oCCCooCCCo...', '.ooCCCoppoCCCoo.', 'oCCCCoppppoCCCCo', 'oCCCCoppppoCCCCo', '.ooCCCoppoCCCoo.', '...oCCCooCCCo...', '..oCcCCCCCCcCo..', '..oCcoocCoocCo..', '...oo.occo.oo...', '.......oo.......', '................'],
  qg_spring: ['................', '.......oo.......', '......oMMo......', '....oooMMooo....', '...oMMMMMMMMo...', '...ooooooooo....', '....oMMMMMMMMo..', '....ooooooooo...', '...oMMMMMMMMo...', '...ooooooooo....', '....oMMMMMMMMo..', '....ooooooooo...', '...oMMMMMMMMo...', '....oooooooo....', '......oMMo......', '.......oo.......'],
  qg_bird: ['................', '................', '..oo........oo..', '.owwo......owwo.', '.owwwo....owwwo.', '..owwwooooowwo..', '...owCCCCCCo.oo.', '..oCChCCCCCCokCo', '..oCCCCCCCCCCCho', '...oCCCcCCCCCoo.', '....ooCCCCCoo...', '......oCCo......', '.....oppppo.....', '......oooo......', '................', '................'],
  qg_xbow: ['................', '.......oo.......', '......oMMo......', '.....oooMooo....', '..ooo.oSSo.ooo..', '.oBBBooSSooBBBo.', 'o..oBBBSSBBBo..o', 'w...ooBSSBoo...w', '.w....oSSo....w.', '..ww..oSSo..ww..', '....wwoCCoww....', '......oCCo......', '......obbo......', '......obbo......', '.......oo.......', '................'],
  qg_lamp: ['................', '.......oo.......', '......oCCo......', '.....oooooo.....', '....oCCCCCCo..o.', '...oyyyyyyyyoohC', '...oyYYYYYYyo.oC', '...oyYWWWWYyo...', '...oyYWWWWYyo...', '...oyYYYYYYyo...', '...oyyyyyyyyo...', '....oCCCCCCo....', '.....occcco.....', '....oCCCCCCo....', '.....oooooo.....', '................'],
  qg_dict: ['................', '...oooooooooo...', '..oBBBBBBBBBBo..', '..oBwwwwwwwwBo..', '..oBwkwkkwkwBo..', '..oBwwwwwwwwBo..', '..oBwkkwwkkwBo..', '..oBwwwwwwwwBo..', '..oBwCCwwkkwBo..', '..oBwChCwwwwBo..', '..oBwCCwwkwwBo..', '..oBwwwwwwwwBo..', '..oBBBBBBBBBBo..', '..ossssssssssso.', '...oooooooooooo.', '................'],
  qg_cake: ['................', '................', '................', '....oooooooo....', '...oGGGGGGGGo...', '..oGgSSgSSgGGo..', '.oGgSSSSSSSSgGo.', '.oGSSSSgSSSSSGo.', '.oGSSgSSSSgSSGo.', '.oGgSSSSSSSSgGo.', '..oGGgSSgSSgGo..', '...ooGGGGGGoo...', '.....oooooo.....', '................', '................', '................'],
  qg_jade: ['................', '................', '.......oo.......', '......ojjo......', '.....ojJJjo.....', '....ojJWJjjo....', '...ojjJJjjjjo...', '...ojjjjjjqjo...', '...ojjjjjqqjo...', '....ojjjqqjo....', '.....ojqqjo.....', '......ojjo......', '.......oo.......', '................', '................', '................'],
  qg_core: ['................', '....oooooooo....', '...oCCCCCCCCo...', '..oCoooooooCCo..', '..oCoppPPpoCCo..', '..oCopPqqPoCCo..', '..oCoPqyyqoCCo..', '..oCoPqyyqoCCo..', '..oCopPqqPoCCo..', '..oCoppPPpoCCo..', '..oCoooooooCCo..', '..oCCCCCCCCCCo..', '...occcccccco...', '....oooooooo....', '................', '................'],
  qg_plan: ['................', '................', '..oooooooooooo..', '.owwwwwwwwwwwwo.', 'oSwPPPwwwPPPwwSo', 'oSwPwPwwwPwPwwSo', 'oSwPPPwPwPPPwwSo', 'oSwwwwPwPwwwwwSo', 'oSwwwPwwwPwwwwSo', 'oSwwPwwwwwPwwwSo', 'oSwwwwwrrwwwwwSo', '.owwwwwrrwwwwwo.', '..oooooooooooo..', '................', '................', '................'],
  qg_planw: ['................', '................', '..oooooooooooo..', '.owqwwqwwwwqwwo.', 'oSqPPqwwwqPPwwSo', 'oSwqqqqwqqqPqwSo', 'oSqPPqwqqPqqwwSo', 'oSwqqqqqqqqqqwSo', 'oSqqqqqqqwqqqqSo', 'oSwqqqqqqqqqqwSo', 'oSqwwwqqrqwwwqSo', '.owqqwqrrwqwwo..', '..oooooooooooo..', '...q.....q......', '......q......q..', '................'],
  qg_snare: ['................', '................', '................', '..oo.oo..oo.oo..', '..oMoMo..oMoMo..', '..oMMMooooMMMo..', '..oMoooCCoooMo..', '..oMooCppCooMo..', '..oMooCppCooMo..', '..oMoooCCoooMo..', '..oMMMooooMMMo..', '..oMoMo..oMoMo..', '..oo.oo..oo.oo..', '................', '................', '................'],
  qg_cog: ['................', '................', '.......oo.......', '......oCCo......', '...ooooCCoooo...', '...oCCCCCCCCo...', '...oCCoooCCCo...', '..oCCCoppoCCCo..', '..oCCCoppoCCCo..', '...oCCCooCCCo...', '...oCCCCCCCCo...', '...ooooCCoooo...', '......o..o......', '................', '................', '................']
};
{ const RAW0 = SHL_ICONS.raw; SHL_ICONS.raw = (id) => QG_ICONS[id] ? { rows: QG_ICONS[id].slice(), palette: Object.assign({}, QG_ICP), size: 16 } : RAW0(id);
  const HAS0 = SHL_ICONS.has; SHL_ICONS.has = (id) => !!QG_ICONS[id] || HAS0(id); }
// 抬頭按鈕的小圖（48×48）
{ const mk = (id, rows) => { const [c, g] = mkc(48, 48), [s, sg] = mkc(16, 16); PX(sg, rows, QG_ICP, 0, 0); g.imageSmoothingEnabled = false; g.drawImage(s, 0, 0, 48, 48); ICOURL.set(id, c.toDataURL()); };
  mk('qg_ic_fix', QG_ICONS.qg_gear); mk('qg_ic_plan', QG_ICONS.qg_plan); mk('qg_ic_core', QG_ICONS.qg_core); mk('qg_ic_order', QG_ICONS.qg_bird); mk('qg_ic_tongue', QG_ICONS.qg_dict); mk('qg_ic_cog', QG_ICONS.qg_cog);
  mk('qg_ic_spar', ['................', '......oooo......', '.....owwwwo.....', '.....okyCwo.....', '......oooo......', '....oooooooo....', '...owwwCCwwwo...', '..owowCCCCwowo..', '..owowwCCwwowo..', '...owwwwwwwwo...', '....oooooooo....', '.....owo.owo....', '.....owo.owo....', '....oowo.owoo...', '....oooo.oooo...', '................']);
  mk('qg_ic_sky', ['................', '................', '...ww......ww...', '..wwwww..wwwww..', '.....oooooo.....', '.wwwoBBBBBBowww.', 'wwwoBBBkkBBBowww', '.wwoBBBBBBBBoww.', '....ooBBBBoo....', '......oCCo......', '.......oo.......', '.........w......', '..ww....www..ww.', '.wwww........www', '................', '................']);
  mk('qg_ic_learn', QG_ICONS.qg_snare); }
// 天工盟的徽記：三個互咬的齒輪（射日宗朱紅、千機閣銅、換骨樓鐵灰），鐵灰那個缺了一齒
const QG_EMBLEM = [['................', '...o.o..........', '..orrro.o.o.....', '.orrRrrooCCCo...', '..orrrro.CCCCo..', '.orRrrroCCcCCo..', '..orrro.CCCCCo..', '...o.o.ooCCCo...', '......omoooo.o..', '.....ommmmo.....', '....ommMmmmo....', '.....ommmmmo....', '....ommmmmo.....', '.....omomoo.....', '......o.........', '................'],
  { o: '#2a2233', r: '#c8402e', R: '#f2a060', C: '#c8843e', c: '#f0c070', m: '#6a7078', M: '#a8b0b8' }];
// 地圖物件的說明卡用的小圖（v0）也照 OBJSPR 畫

/* ---------- 畫面特效：海面的亮光、浪打礁石；天上偶爾飛過飛車的影子；機關鳥飛出去時的探查圈 ---------- */
function qigongFx(now, x0, y0, x1, y1, na, post) {
  if (!post) {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {   // 海面：一閃一閃的亮光
      const k = K(x, y); if (GR[k] !== G.DEEP || OB[k] || h2(x, y, 3640) > .14) continue;
      const a = Math.pow(Math.max(0, Math.sin(now / 1300 + h2(x, y, 3641) * 6.28)), 3) * (1 - na * .6); if (a < .1) continue;
      const sx = x * 16 - camx + (h2(x, y, 3642) * 10 | 0), sy = y * 16 - camy + 2 + (h2(x, y, 3643) * 11 | 0);
      R(vg, `rgba(220,250,250,${a * .7})`, sx, sy, 4, 1); R(vg, `rgba(255,255,255,${a})`, sx + 1, sy, 1, 1);
    }
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {   // 淺海邊緣：一道浪來回推
      const k = K(x, y); if (GR[k] !== G.SHALLOW) continue;
      const land = DIRS.find(([dx, dy]) => inb(x + dx, y + dy) && !wetGround(GR[K(x + dx, y + dy)])); if (!land) continue;
      const t = (Math.sin(now / 900 + x * .7 + y * .3) + 1) / 2, sx = x * 16 - camx, sy = y * 16 - camy;
      if (land[1]) R(vg, `rgba(240,252,248,${.25 + t * .35})`, sx, sy + (land[1] < 0 ? Math.round(t * 5) : 15 - Math.round(t * 5)), 16, 1);
      else R(vg, `rgba(240,252,248,${.25 + t * .35})`, sx + (land[0] < 0 ? Math.round(t * 5) : 15 - Math.round(t * 5)), sy, 1, 16);
    }
    // 飛車的影子：五十秒一次，一隻大鳥的影子從天上滑過
    const T = 50000, c = Math.floor(now / T), t = (now % T) / T;
    if (t < .16) {
      const ys = (y0 + 2 + Math.floor(h2(c, 1, 3644) * Math.max(1, y1 - y0 - 4))) * 16 - camy, span = (x1 - x0 + 12) * 16, hx = (x0 - 6) * 16 + t / .16 * span - camx;
      vg.fillStyle = 'rgba(10,30,30,.22)';
      vg.beginPath(); vg.moveTo(hx + 18, ys); vg.lineTo(hx - 10, ys - 26); vg.lineTo(hx - 4, ys); vg.lineTo(hx - 10, ys + 26); vg.closePath(); vg.fill();
      vg.fillRect(hx - 22, ys - 3, 40, 6);
    }
    // 機關鳥飛出去時：放的地方一圈淡淡的銅色圈
    const B = typeof qgBirdOut === 'function' && qgBirdOut();
    if (B) { vg.strokeStyle = `rgba(224,168,104,${.35 + Math.sin(now / 300) * .1})`; vg.lineWidth = 1; vg.beginPath(); vg.arc(B.x * 16 + 8 - camx, B.y * 16 + 8 - camy, QG_BIRD_R * 16, 0, Math.PI * 2); vg.stroke(); }
    return;
  }
  if (na < .2) return;
  // 夜裡：發條路燈在石板上一圈暖光，海上一點月光
  vg.globalCompositeOperation = 'lighter';
  for (const L of LIGHTS) {
    if (L.o !== O.QG_LAMP || L.x < x0 - 3 || L.x > x1 + 3 || L.y < y0 - 3 || L.y > y1 + 3) continue;
    const cx = L.x * 16 + 8 - camx, cy = L.y * 16 + 10 - camy, gr = vg.createRadialGradient(cx, cy, 0, cx, cy, 40);
    gr.addColorStop(0, `rgba(255,200,110,${.2 * na})`); gr.addColorStop(1, 'rgba(255,200,110,0)'); vg.fillStyle = gr; vg.fillRect(cx - 40, cy - 40, 80, 80);
  }
  vg.globalCompositeOperation = 'source-over';
}
