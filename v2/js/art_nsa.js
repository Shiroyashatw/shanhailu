'use strict';
/* V2-UB 南山北半的畫（地城、節、活動、事件共用）：
 * 塗山狐塚（朱土的墓道、暗紅方磚的墓室、紅土牆、紙門、朱柱、白紙燈、倒了的石狐、供台、林子裡的塚門與門邊石狐）、
 * 熔道（玄武岩地、低處的黑殼地縫、高處的焦岩台、鐵軌、黑岩牆帶紅脈、岩漿、礦車、沉成橋的車、風口、木架、出口梯）、
 * 七種怪（狐影、守塚石狐、九尾塚主、火蜥、熔渣人、灰蝠、禍斗）、五樣物品圖示，
 * 畫面特效（看得出幻時，幻門、幻箱、幻身邊上發顫；熔道的岩漿在黑裡也亮、要漲時低處的縫一陣一陣紅）。
 * 物件 6100–6199（本檔 6100–6117，節與事件的在 nsa_fest／nsa_evt 自己的畫段）；地 315–329。 */
Object.assign(G, { NSA_TZF: 315, NSA_TZC: 316, NSA_LBAS: 317, NSA_LLOW: 318, NSA_LHI: 319, NSA_LRAIL: 320 });
Object.assign(GC, { [G.NSA_TZF]: '#6a3430', [G.NSA_TZC]: '#5a3a2a', [G.NSA_LBAS]: '#3a3436', [G.NSA_LLOW]: '#2a1a16', [G.NSA_LHI]: '#5a4a40', [G.NSA_LRAIL]: '#4a4040' });
Object.assign(O, { NSA_TZW: 6100, NSA_LDW: 6101, NSA_PDOOR: 6102, NSA_FDOOR: 6103, NSA_FCHEST: 6104, NSA_TZPIL: 6105, NSA_TZLAMP: 6106, NSA_SFOXD: 6107,
  NSA_TZALTAR: 6108, NSA_TZMOUTH: 6109, NSA_TZFOX: 6110, NSA_MAGMA: 6111, NSA_LPOOL: 6112, NSA_CART: 6113, NSA_CARTB: 6114, NSA_VENT: 6115, NSA_SCAF: 6116, NSA_LDEXIT: 6117 });
(function () {
  const d = (id, n, b, l, t, mini) => { ODEF[id] = { n, b: !!b, s: false, l: l || 0, t: t || '' }; if (mini) ODEF[id].mini = mini; };
  d(O.NSA_TZW, '紅土牆', 1, 0, '', '#3a2228'); d(O.NSA_LDW, '黑岩', 1, 0, '', '#1e1a1c');
  d(O.NSA_PDOOR, '紙門', 1, 0, '', '#e8e0cc'); d(O.NSA_FDOOR, '紙門', 1, 0, '', '#e8e0cc'); d(O.NSA_FCHEST, '箱子', 1, 0, '', '#9a653f');
  d(O.NSA_TZPIL, '朱柱', 1, 0, '朱漆的木柱，漆皮一片一片翹起來，底下是黑的。', '#b83a2a');
  d(O.NSA_TZLAMP, '白紙燈', 1, 2, '白紙糊的燈，燈芯是誰點的？', '#f0ece0');
  d(O.NSA_SFOXD, '倒了的石狐', 1, 0, '一尊石狐倒在牆根，耳朵缺了一隻。', '#8a867c');
  d(O.NSA_TZALTAR, '供台', 1, 1.5, '', '#b83a2a'); d(O.NSA_TZMOUTH, '塗山狐塚', 1, 1.5, '', '#b83a2a'); d(O.NSA_TZFOX, '塚門的石狐', 1, 0, '', '#a8a49a');
  d(O.NSA_MAGMA, '漲上來的岩漿', 0, 2.2, '', '#ff6a1a'); d(O.NSA_LPOOL, '岩漿', 1, 2.6, '', '#ff7a2a');
  d(O.NSA_CART, '礦車', 1, 0, '', '#6a5a4a'); d(O.NSA_CARTB, '沉在岩漿裡的礦車', 0, 1.2, '車斗朝上沉在岩漿溝裡，底下還在冒煙，踩上去是熱的。', '#5a4a3a');
  d(O.NSA_VENT, '風口', 0, 0, '岩縫裡吹出一股涼風，帶著水氣。站上去，身上的熱退得快。', '#7ab0c8');
  d(O.NSA_SCAF, '木架', 1, 0, '礦工搭的木架，一半燒黑了。', '#6a4a2a'); d(O.NSA_LDEXIT, '礦道口', 1, 1.5, '', '#d9b45a');
})();

/* ---------- 地 ---------- */
const NSAC = {
  tzf: ['#4a2420', '#5a2c28', '#6a3430', '#7a3c34', '#8a4a3a'], tzc: ['#4a3022', '#5a3a2a', '#6a4632', '#7a523a'], tzmort: '#2a1614',
  bas: ['#2a2628', '#343032', '#3e3a3a', '#4a4442'], low: ['#1a1210', '#241814', '#2a1a16', '#3a2420'], hi: ['#4a3c34', '#5a4a40', '#6a584a', '#7a6654'],
  crack: ['#a83a10', '#e8641a', '#ffb040']
};
function nsaPaintTiles(g, pick) {
  const W = MW * 16, H = MH * 16, img = g.getImageData(0, 0, W, H), dd = img.data, cache = {};
  const col = (h) => cache[h] || (cache[h] = rgb(h.slice(0, 7)));
  for (let ty = 0; ty < MH; ty++) for (let tx = 0; tx < MW; tx++) {
    const k = K(tx, ty), t = GR[k]; if (t < G.NSA_TZF || t > G.NSA_LRAIL) continue;
    const ob = OB[k]; if (ob === O.NSA_TZW || ob === O.NSA_LDW) {   // 牆底下不畫（看不到），只塗一層暗
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const o = ((ty * 16 + y) * W + tx * 16 + x) * 4; dd[o] = 14; dd[o + 1] = 10; dd[o + 2] = 12; dd[o + 3] = 255; }
      continue;
    }
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const c = col(pick(t, tx * 16 + x, ty * 16 + y, x, y, tx, ty)), o = ((ty * 16 + y) * W + tx * 16 + x) * 4;
      dd[o] = c[0]; dd[o + 1] = c[1]; dd[o + 2] = c[2]; dd[o + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
}
// 狐塚：墓室 8×8 的暗紅方磚、黑縫；墓道是朱土，偶有狐爪印、落下的紅葉、白狐毛
function nsaTzGround(g) {
  nsaPaintTiles(g, (t, px, py, x, y, tx, ty) => {
    if (t === G.NSA_TZF) {
      if (x % 8 === 0 || y % 8 === 0) return NSAC.tzmort;
      const v = h2((px >> 3), (py >> 3), 6131), c = NSAC.tzf, m = vnoise(px / 5, py / 5, 6132);
      const base = v < .3 ? c[1] : v < .7 ? c[2] : v < .9 ? c[3] : c[0];
      if (x % 8 === 1 || y % 8 === 1) return shade(base, 1.12);
      return m > .7 ? shade(base, .86) : base;
    }
    const m = vnoise(px / 6, py / 6, 6133) * .7 + h2(px, py, 6134) * .3, c = NSAC.tzc;
    // 狐爪印：一格裡偶有一行四個小點
    if (h2(tx, ty, 6135) < .22) { const ox = 3 + (h2(tx, ty, 6136) * 6 | 0); for (const [a, b] of [[0, 4], [3, 2], [6, 5], [9, 3]]) if ((x === ox + a || x === ox + a + 1) && (y === b + 2 || y === b + 3) && ox + a < 15) return '#2e1c14'; }
    if (h2(tx, ty, 6137) < .12) { const lx = 4 + (h2(tx, ty, 6138) * 7 | 0), ly = 4 + (h2(tx, ty, 6139) * 7 | 0); if (Math.abs(x - lx) + Math.abs(y - ly) <= 1) return x === lx && y === ly ? '#e8743a' : '#b83a2a'; }
    if (h2(tx, ty, 6140) < .1 && y === 9 && x >= 5 && x <= 9) return '#e8e4dc';
    return m < .36 ? c[0] : m < .62 ? c[1] : m < .84 ? c[2] : c[3];
  });
}
// 熔道：玄武岩地；低處黑殼帶紅縫；高處焦岩台的邊亮一點；鐵軌兩條、枕木一根根
function nsaLdGround(g) {
  nsaPaintTiles(g, (t, px, py, x, y, tx, ty) => {
    const m = vnoise(px / 6, py / 6, 6141) * .7 + h2(px, py, 6142) * .3;
    if (t === G.NSA_LLOW) {
      const v = vnoise(px / 4, py / 4, 6143), cr = Math.abs(v - .5) < .035;
      if (cr) return vnoise(px / 9, py / 9, 6144) > .5 ? NSAC.crack[1] : NSAC.crack[0];
      if (Math.abs(v - .5) < .06) return '#5a2418';
      return m < .4 ? NSAC.low[0] : m < .75 ? NSAC.low[2] : NSAC.low[3];
    }
    if (t === G.NSA_LHI) {
      const c = NSAC.hi, up = ty > 0 && GR[K(tx, ty - 1)] !== G.NSA_LHI && OB[K(tx, ty - 1)] !== O.NSA_LDW;
      if (up && y < 2) return c[3];
      if (y % 6 === 5 && h2(tx, ty * 3 + (y / 6 | 0), 6145) < .5) return c[0];
      return m < .4 ? c[1] : m < .78 ? c[2] : c[3];
    }
    const c = NSAC.bas;
    let b = m < .35 ? c[0] : m < .65 ? c[1] : m < .88 ? c[2] : c[3];
    if (vnoise(px / 11, py / 11, 6146) > .72) b = '#3a3634';   // 落灰
    if (t === G.NSA_LRAIL) {
      if (x % 5 === 2) b = y >= 3 && y <= 12 ? (y === 3 ? '#7a5a3a' : '#5a4028') : b;   // 枕木
      if (y === 5 || y === 10) return '#8a8a90';
      if (y === 6 || y === 11) return '#4a4a52';
    }
    return b;
  });
}

/* ---------- 牆：狐塚的紅土牆（白灰抹過、根鬚垂下）、熔道的黑岩（紅脈） ---------- */
const NSA_WALLP = {
  [6100]: { top: '#1a0e10', top2: '#2e1a1c', face: '#6a3a30', face2: '#5a302a', line: '#3a1e1a', lime: 'rgba(232,224,204,.5)', root: '#2a1a12' },
  [6101]: { top: '#0e0c0e', top2: '#1c1818', face: '#2e2a2c', face2: '#3a3436', line: '#141012', vein: '#d8501a', vein2: '#ff9a3a' }
};
function nsaWall(o, sx, sy, tx, ty, k) {
  const W = (kk) => OB[kk] === O.NSA_TZW || OB[kk] === O.NSA_LDW;
  const floor = (kk) => kk >= 0 && kk < MW * MH && !W(kk);
  let near = false; for (const d of [-MW - 1, -MW, -MW + 1, -1, 1, MW - 1, MW, MW + 1]) if (floor(k + d)) { near = true; break; }
  if (!near) return;
  const p = NSA_WALLP[o], g = vg, south = ty < MH - 1 && !floor(k + MW);
  const top = (h) => { R(g, p.top, sx, sy - 8, 16, h); if (floor(k - MW)) R(g, p.top2, sx, sy - 8, 16, 2); if (floor(k - 1)) R(g, p.top2, sx, sy - 8, 2, h); };
  if (south) { top(24); return; }
  top(8);
  if (o === O.NSA_TZW) {   // 夯土一層層，白灰抹的痕，偶有樹根從上面垂下
    for (let r = 0; r < 4; r++) R(g, h2(tx, ty * 4 + r, 6150) < .5 ? p.face : p.face2, sx, sy + r * 4, 16, 4);
    for (let r = 1; r < 4; r++) R(g, p.line, sx, sy + r * 4, 16, 1);
    if (h2(tx, ty, 6151) < .5) { const lx = sx + 1 + (h2(tx, ty, 6152) * 9 | 0); R(g, p.lime, lx, sy + 5, 5, 1); R(g, p.lime, lx + 1, sy + 9, 4, 1); R(g, p.lime, lx + 2, sy + 13, 3, 1); }
    if (h2(tx, ty, 6153) < .3) { const rx = sx + 3 + (h2(tx, ty, 6154) * 10 | 0); R(g, p.root, rx, sy, 1, 7); R(g, p.root, rx + 1, sy + 6, 1, 4); }
  } else {   // 黑岩：斜的裂面，裂縫裡紅
    for (let r = 0; r < 4; r++) for (let q = 0; q < 2; q++) R(g, h2(tx * 2 + q, ty * 4 + r, 6155) < .5 ? p.face : p.face2, sx + q * 8, sy + r * 4, 8, 4);
    if (h2(tx, ty, 6156) < .45) { const vx = 2 + (h2(tx, ty, 6157) * 10 | 0), pulse = .6 + Math.sin(NOW / 400 + tx + ty) * .4; g.globalAlpha = pulse; for (let i = 0; i < 6; i++) R(g, i % 2 ? p.vein2 : p.vein, sx + vx + (i >> 1), sy + 3 + i * 2, 1, 2); g.globalAlpha = 1; }
  }
  R(g, 'rgba(8,6,8,.5)', sx, sy, 16, 3);
}
{ const DO0 = drawObj; drawObj = function (o, x, y, k, fr) {
  if (o === O.NSA_TZW || o === O.NSA_LDW) return nsaWall(o, x * 16 - camx, y * 16 - camy, x, y, k);
  return DO0(o, x, y, k, fr);
}; }

/* ---------- 物件 ---------- */
function buildNsaSprites() {
  const shadow = (g, x, y, w) => { R(g, 'rgba(20,10,10,.22)', x + 1, y, w - 2, 1); R(g, 'rgba(20,10,10,.26)', x, y + 1, w, 1); };
  // 紙門：朱紅框、白紙格；真的假的長一樣
  const door = (g) => { R(g, OUT, 0, 0, 16, 24); R(g, '#8a2a20', 1, 1, 14, 22); R(g, '#efe8d6', 2, 2, 12, 20); for (const x of [5, 9]) R(g, '#a8382a', x, 2, 1, 20); for (const y of [7, 12, 17]) R(g, '#a8382a', 2, y, 12, 1); R(g, '#d8cfb8', 2, 18, 12, 4); R(g, '#d9b45a', 12, 11, 1, 3); };
  defObj(O.NSA_PDOOR, 16, 24, 1, 1, door); defObj(O.NSA_FDOOR, 16, 24, 1, 1, door);
  const ch = OBJSPR[O.CHEST]; if (ch) OBJSPR[O.NSA_FCHEST] = { ox: ch.ox, oy: ch.oy, v: [ch.v[0]] };
  // 朱柱：漆皮翹起、柱礎是石的
  defObj(O.NSA_TZPIL, 12, 30, 1, 1, (g) => { shadow(g, 1, 27, 10); R(g, OUT, 2, 0, 8, 28); R(g, '#b83a2a', 3, 1, 6, 24); R(g, '#d85a3a', 3, 1, 2, 24); R(g, '#7a2418', 8, 1, 1, 24); for (const [x, y] of [[5, 6], [6, 14], [4, 19]]) R(g, '#2a1410', x, y, 2, 2); R(g, '#8a867c', 1, 24, 10, 4); R(g, '#a8a49a', 1, 24, 10, 1); });
  // 白紙燈：竹架上一盞紙燈，火光一閃一閃
  defObj(O.NSA_TZLAMP, 12, 22, 1, 2, (g, v, f) => { shadow(g, 2, 19, 8); R(g, '#5a4028', 5, 10, 2, 10); R(g, OUT, 1, 1, 10, 10); R(g, f ? '#fff8e0' : '#f4ecd0', 2, 2, 8, 8); R(g, '#e8d8a8', 2, 5, 8, 1); R(g, '#e8d8a8', 2, 8, 8, 1); R(g, f ? '#ffd870' : '#f6c050', 5, 5, 2, 3); R(g, '#3a2a1a', 4, 0, 4, 1); });
  // 倒了的石狐：坐著缺一耳／橫倒
  defObj(O.NSA_SFOXD, 16, 14, 2, 1, (g, v) => {
    shadow(g, 2, 11, 12);
    if (!v) { R(g, OUT, 4, 1, 8, 12); R(g, '#a8a49a', 5, 2, 6, 10); R(g, '#78746c', 9, 2, 2, 10); R(g, OUT, 5, 0, 1, 2); R(g, '#c83a3a', 5, 6, 6, 1); R(g, OUT, 6, 4, 1, 1); R(g, OUT, 9, 4, 1, 1); }
    else { R(g, OUT, 1, 5, 14, 7); R(g, '#a8a49a', 2, 6, 12, 5); R(g, '#78746c', 2, 10, 12, 1); R(g, OUT, 13, 3, 2, 3); R(g, '#c83a3a', 9, 6, 1, 5); R(g, '#8a867c', 5, 12, 3, 1); }
  });
  // 供台：朱漆矮台，空碗、冷燈、台後一束紅繩
  defObj(O.NSA_TZALTAR, 18, 16, 1, 2, (g, v, f) => { shadow(g, 1, 13, 16); R(g, OUT, 1, 5, 16, 9); R(g, '#a8382a', 2, 6, 14, 7); R(g, '#d05a3a', 2, 6, 14, 1); R(g, '#5a1a14', 3, 12, 2, 2); R(g, '#5a1a14', 13, 12, 2, 2); R(g, OUT, 4, 2, 5, 4); R(g, '#e8e0cc', 5, 3, 3, 2); R(g, '#5a4a3a', 12, 1, 2, 5); R(g, f ? '#9ad8ff' : '#6ab0e0', 12, 0, 2, 1); });
  // 塚門：紅葉堆裡半埋的圓土丘，朱紅的石門，兩盞白紙燈
  defObj(O.NSA_TZMOUTH, 36, 30, 1, 2, (g, v, f) => {
    shadow(g, 3, 27, 30); blob(g, 18, 17, 16.5, 11, 6160, ['#3a2a1e', '#5a4028', '#6e5030', '#86643a'], 1);
    for (let i = 0; i < 26; i++) { const x = 4 + (h2(i, 1, 6161) * 28 | 0), y = 8 + (h2(i, 2, 6161) * 18 | 0); R(g, h2(i, 3, 6161) < .5 ? '#c84a2a' : '#e8843a', x, y, 2, 1); }
    R(g, OUT, 11, 10, 14, 18); R(g, '#7a2418', 12, 11, 12, 17); R(g, '#a8382a', 12, 11, 12, 2); R(g, '#1a0e0c', 14, 14, 8, 14); R(g, '#5a1a14', 17, 14, 1, 14);
    R(g, '#e8e0cc', 13, 12, 10, 1);
    for (const x of [6, 27]) { R(g, '#5a4028', x + 1, 18, 1, 9); R(g, OUT, x - 1, 12, 5, 7); R(g, f ? '#fff8e0' : '#f4ecd0', x, 13, 3, 5); R(g, '#f6c050', x + 1, 15, 1, 2); }
  });
  // 門邊石狐：繫紅繩、腳邊一只碗
  defObj(O.NSA_TZFOX, 16, 22, 1, 1, (g) => { shadow(g, 2, 19, 12); R(g, OUT, 4, 3, 9, 17); R(g, '#a8a49a', 5, 4, 7, 15); R(g, '#78746c', 10, 4, 2, 15); R(g, OUT, 4, 0, 2, 4); R(g, OUT, 11, 0, 2, 4); R(g, '#a8a49a', 5, 1, 1, 3); R(g, '#a8a49a', 11, 1, 1, 3); R(g, OUT, 6, 6, 1, 1); R(g, OUT, 9, 6, 1, 1); R(g, '#c83a3a', 5, 9, 7, 1); R(g, '#c83a3a', 8, 10, 1, 2); R(g, OUT, 0, 16, 5, 4); R(g, '#c8b898', 1, 17, 3, 2); });
  // 岩漿（池、漲上來的）：三格動，黑殼在上面漂
  const lava = (g, f, crust) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const v = vnoise((x + f * 2) / 4, (y + f) / 4, 6162); R(g, v > .68 ? '#ffd060' : v > .5 ? '#ff8a2a' : v > .3 ? '#e8501a' : '#a82a10', x, y, 1, 1); } for (let i = 0; i < crust; i++) { const x = (h2(i, f, 6163) * 13) | 0, y = (h2(i, 9, 6163) * 13) | 0; R(g, '#2a1a14', x, y, 3, 2); R(g, '#4a2a1e', x, y, 3, 1); } };
  defObj(O.NSA_LPOOL, 16, 16, 1, 3, (g, v, f) => { lava(g, f, 3); R(g, 'rgba(30,14,10,.5)', 0, 0, 16, 1); R(g, 'rgba(30,14,10,.5)', 0, 0, 1, 16); });
  defObj(O.NSA_MAGMA, 16, 16, 1, 3, (g, v, f) => { lava(g, f, 1); g.clearRect(0, 0, 16, 1); g.clearRect(0, 15, 16, 1); });
  // 礦車：鐵框木斗，裝著幾塊紅礦
  defObj(O.NSA_CART, 16, 16, 1, 1, (g) => { shadow(g, 1, 13, 14); R(g, OUT, 1, 3, 14, 10); R(g, '#6a5a4a', 2, 4, 12, 8); R(g, '#8a7a64', 2, 4, 12, 2); R(g, '#4a4048', 2, 8, 12, 1); for (const x of [4, 8, 11]) R(g, '#b85a3a', x, 2, 2, 2); R(g, OUT, 2, 12, 4, 3); R(g, OUT, 10, 12, 4, 3); R(g, '#8a8a90', 3, 13, 2, 1); R(g, '#8a8a90', 11, 13, 2, 1); });
  defObj(O.NSA_CARTB, 16, 16, 1, 3, (g, v, f) => { lava(g, f, 0); R(g, OUT, 1, 2, 14, 12); R(g, '#3a3036', 2, 3, 12, 10); R(g, '#5a4a40', 2, 3, 12, 1); for (const x of [4, 8, 12]) R(g, '#2a2228', x, 3, 1, 10); R(g, 'rgba(255,140,40,.35)', 2, 12, 12, 1); });
  // 風口：岩縫裡冒白氣
  defObj(O.NSA_VENT, 16, 16, 1, 2, (g, v, f) => { R(g, '#1a1416', 3, 9, 10, 3); R(g, '#2e4a58', 4, 10, 8, 1); for (let i = 0; i < 4; i++) { const x = 4 + i * 2 + (f ? 1 : 0), y = 7 - (i % 2) * 2 - f; R(g, 'rgba(200,230,245,.55)', x, y, 2, 2); R(g, 'rgba(220,240,250,.35)', x + 1, y - 3, 2, 2); } });
  // 木架：一半燒黑
  defObj(O.NSA_SCAF, 16, 24, 2, 1, (g, v) => { shadow(g, 1, 21, 14); const w = v ? '#3a2a1e' : '#6a4a2a'; R(g, OUT, 1, 2, 3, 20); R(g, OUT, 12, 2, 3, 20); R(g, w, 2, 3, 1, 18); R(g, '#2a1e16', 13, 3, 1, 18); R(g, OUT, 1, 6, 14, 3); R(g, w, 2, 7, 12, 1); R(g, OUT, 1, 15, 14, 3); R(g, '#2a1e16', 2, 16, 12, 1); for (let i = 0; i < 6; i++) R(g, w, 3 + i * 2, 9 + i, 1, 1); });
  // 出口：上礦場的繩梯，頂上透進一點天光
  defObj(O.NSA_LDEXIT, 16, 26, 1, 1, (g) => { R(g, 'rgba(240,220,160,.35)', 3, 0, 10, 26); R(g, '#8a6a44', 4, 0, 1, 26); R(g, '#8a6a44', 11, 0, 1, 26); for (let y = 2; y < 26; y += 4) R(g, '#c8a060', 4, y, 8, 1); });
}
{ const BR0 = buildRoadSprites; buildRoadSprites = function () { BR0(); buildNsaSprites(); }; }

/* ---------- 怪（16×16，各自的色盤；會發光的兩格輪流） ---------- */
const NSA_SPR = {
  foxsh: ['................', '................', '................', '..o.o...........', '.oaoao..........', '.oaaaao.........', 'oaeaaao.........', 'oaaaaaao....ooo.', '.ooaaaaoooooaaao', '...oaaaaaaaaaaao', '...oaaaaaaaaAAo.', '...oaaAAAAAAAo..', '...oaoAo.oaoAo..', '...oaoo..oaoo...', '...oo....oo.....', '................'],
  sfox: ['................', '....o....o......', '...oao..oao.....', '...oaaooaao.....', '...oaeaaeao.....', '...oaaaaaao.....', '....oaAAao......', '....orrrro......', '...oaaaaaaoo....', '...oaaaaaaaAo...', '..oaaAaaaaaAAo..', '..oaaAaaaaAAAo..', '..oaaAaaaaAAo...', '..oaaaoaaoAAAo..', '..oooooooooooo..', '................'],
  tzlord: ['o..o..o.........', 'yo.yo.yo........', 'yyoyyoyyo.......', '.yyyYyyYyo...o.o', 'o.yyyyyyyyo.oaoa', 'yyoyyYyyyyyoaaao', '.yyyyyyyyyyoeaeo', '..ooyyyyyyoaaaao', '....oaaaaaaaaaoo', '....oaaaaaaaaao.', '....oaaaaaaaaAo.', '....oaAAAAAAAAo.', '....oaoAo..oaoAo', '....oao.o..oao.o', '....oo.....oo...', '................'],
  lizard: ['................', '................', '................', '................', '................', '..y.............', '.yry......oooo..', '.oyro....oaaaeo.', '..oraooooaaaaaao', '...oaaaaaaaaaoo.', '...oAaAaAaAaao..', '....oaAAAAAAao..', '....oao.oao.oo..', '....oo..oo......', '................', '................'],
  slag: ['................', '.....oooooo.....', '....oaaraaao....', '....oaeaaeao....', '....oaaarraao...', '...ooaaaaaaoo...', '..oaaoarrraoaao.', '.oaaroaaaaaoraao', '.oaaoaraaraoaao.', '..ooaaaaaaaaoo..', '....oaaraaaao...', '....oaaoaaraao..', '....oaao.oaao...', '...oaaao.oaaao..', '...ooooo.ooooo..', '................'],
  bat: ['................', '................', '................', '.o............o.', 'oao..........oao', 'oaao...oo...oaao', 'oaaaooaeaoooaaao', '.oaaaaaaaaaaaao.', '.oaAaaaaaaaaAao.', '..oAoaAaaAaoAo..', '..oo.oAAAAo.oo..', '......oaao......', '.......oo.......', '................', '................', '................'],
  huodou: ['................', '..........o..o..', '..........oaoao.', '.........oaaaao.', '.........oaeaaoo', 'o........oaaaarr', 'oao.....oaaaaayr', '.oaoooooaaaaaoo.', '..oaaaaaaaaaao..', '..oaaaaaaaaaao..', '..oarrAAAAArao..', '..oaoaoo.oaoao..', '..oaoao..oaoao..', '..oo.oo..oo.oo..', '................', '................']
};
const NSA_SPAL = {
  foxsh: [{ o: '#3a4068', a: '#c8d4f0', A: '#8a9ac8', e: '#7af0ff' }, { o: '#3a4068', a: '#d8e2f8', A: '#9aaad4', e: '#c8faff' }],
  sfox: [{ o: OUT, a: '#a8a49a', A: '#78746c', e: '#e05050', r: '#c83a3a' }],
  tzlord: [{ o: '#3a2420', a: '#f8f4ec', A: '#c8c0b0', e: '#e83a3a', y: '#f4e0a0', Y: '#d8b060' }, { o: '#3a2420', a: '#f8f4ec', A: '#c8c0b0', e: '#ff6a5a', y: '#fff0c0', Y: '#f0c870' }],
  lizard: [{ o: OUT, a: '#d85a2a', A: '#8a2a1a', e: '#ffe060', r: '#f08a2e', y: '#f6dc6a' }, { o: OUT, a: '#d85a2a', A: '#8a2a1a', e: '#ffe060', r: '#f6dc6a', y: '#fff6c0' }],
  slag: [{ o: '#120c0c', a: '#3a3234', r: '#ff7a2a', e: '#ffd040' }, { o: '#120c0c', a: '#3a3234', r: '#c84a1a', e: '#ffb020' }],
  bat: [{ o: OUT, a: '#8a8690', A: '#5a5660', e: '#ff5040' }],
  huodou: [{ o: '#0c0808', a: '#2a2226', A: '#46383a', e: '#ff8a2a', r: '#ff5a1a', y: '#ffe070' }, { o: '#0c0808', a: '#2a2226', A: '#46383a', e: '#ffb04a', r: '#ffe070', y: '#ff5a1a' }]
};
const NSA_SPRC = {};
function nsaSprite(id, now) {
  const ps = NSA_SPAL[id] || NSA_SPAL.bat, f = ps.length > 1 ? ((now / 320) | 0) % ps.length : 0, key = id + f;
  if (!NSA_SPRC[key]) { const [c, g] = mkc(16, 16); PX(g, NSA_SPR[id].map(r => r.padEnd(16, '.').slice(0, 16)), ps[f], 0, 0); NSA_SPRC[key] = c; }
  return NSA_SPRC[key];
}
{ const CS0 = charSprite; charSprite = function (look, back) { return look && look.nsa && NSA_SPR[look.nsa] ? nsaSprite(look.nsa, performance.now()) : CS0(look, back); }; }

/* ---------- 物品圖示（16×16） ---------- */
const NSA_IC = {
  nsa_fur(g) { R(g, OUT, 2, 3, 12, 11); R(g, '#e8a050', 3, 4, 10, 9); R(g, '#f8d8a0', 3, 4, 10, 3); R(g, '#c87a30', 3, 10, 10, 3); for (let i = 0; i < 4; i++) R(g, '#f8f0e0', 4 + i * 2, 11, 1, 2); R(g, OUT, 12, 1, 3, 4); R(g, '#f8f0e0', 13, 2, 1, 2); },
  nsa_pearl(g) { blob(g, 8, 8, 5.5, 5.5, 6170, ['#8a9ab8', '#c8d4ec', '#e8eef8', '#ffffff']); R(g, '#ffffff', 5, 5, 2, 2); R(g, 'rgba(240,180,220,.6)', 9, 9, 2, 2); R(g, 'rgba(160,220,255,.6)', 6, 10, 2, 1); },
  nsa_cujing(g) { for (const [x, y, w, h] of [[6, 2, 4, 12], [3, 6, 3, 8], [10, 5, 3, 9]]) { R(g, OUT, x - 1, y - 1, w + 2, h + 2); } for (const [x, y, w, h] of [[6, 2, 4, 12], [3, 6, 3, 8], [10, 5, 3, 9]]) { R(g, '#c8502a', x, y, w, h); R(g, '#f0905a', x, y, 1, h); R(g, '#8a2a14', x + w - 1, y, 1, h); } R(g, '#ffd0a0', 7, 3, 1, 2); },
  nsa_dihuo(g) { R(g, OUT, 3, 8, 10, 7); R(g, '#8a5a3a', 4, 9, 8, 5); R(g, '#a8704a', 4, 9, 8, 1); R(g, '#e8501a', 5, 5, 6, 4); R(g, '#ff9a3a', 6, 4, 4, 4); R(g, '#ffe070', 7, 5, 2, 2); R(g, '#ff9a3a', 8, 2, 1, 2); },
  nsa_glove(g) { R(g, OUT, 3, 2, 10, 13); R(g, '#d8d4cc', 4, 6, 8, 8); for (let i = 0; i < 4; i++) R(g, '#d8d4cc', 4 + i * 2, 3, 1, 4); R(g, '#d8d4cc', 12, 7, 1, 3); R(g, '#2a2226', 4, 12, 8, 2); R(g, '#e8641a', 4, 12, 8, 1); R(g, '#a8a49a', 5, 8, 6, 1); }
};
{ const I0 = itemIcon16, QC = new Map(); itemIcon16 = function (id) {
  const ic = ITEMS[id] && ITEMS[id].ic; if (!ic || !NSA_IC[ic]) return I0(id);
  if (!QC.has(ic)) { const [c, g] = mkc(16, 16); NSA_IC[ic](g); QC.set(ic, c); }
  return QC.get(ic);
}; }

/* ---------- 特效：疊在地城的黑上 ---------- */
// 幻的東西邊上發顫（看得出幻的時候）；熔道的岩漿在黑裡照樣亮，要漲時低處的縫一陣一陣紅
{ const DD0 = dunDark; dunDark = function (now, pp, x0, y0, x1, y1) {
  DD0(now, pp, x0, y0, x1, y1);
  if (typeof CUR_MAP !== 'string') return;
  if (CUR_MAP.startsWith('nsatz') && typeof nsaSee === 'function' && nsaSee()) {
    const shake = (x, y) => { const sx = x * 16 - camx, sy = y * 16 - camy, j = Math.round(Math.sin(now / 60 + x * 7) * 1.5); vg.strokeStyle = `rgba(200,230,255,${.55 + Math.sin(now / 90) * .25})`; vg.strokeRect(sx + 1.5 + j, sy - 2.5, 13, 17); vg.strokeRect(sx + 2.5 - j, sy - 1.5, 11, 15); };
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const k = K(x, y); if (VIS[k] && (OB[k] === O.NSA_FDOOR || OB[k] === O.NSA_FCHEST)) shake(x, y); }
    for (const e of S.ents) if (!e.dead && VIS[K(e.x, e.y)] && FOE[e.mon] && FOE[e.mon].nsaIll) shake(e.x, e.y);
  }
  if (CUR_MAP === 'nsald') {
    const warn = typeof nsaTide === 'function' && nsaTide() === 1, pulse = .5 + Math.sin(now / 160) * .5;
    vg.globalCompositeOperation = 'lighter';
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const k = K(x, y), o = OB[k]; if (!SEEN[k]) continue;
      const sx = x * 16 - camx, sy = y * 16 - camy;
      if (o === O.NSA_LPOOL || o === O.NSA_MAGMA) { R(vg, `rgba(255,${90 + (pulse * 40 | 0)},30,${VIS[k] ? .22 : .5})`, sx, sy, 16, 16); continue; }
      if (warn && GR[k] === G.NSA_LLOW && o !== O.NSA_CARTB) R(vg, `rgba(255,60,20,${.12 + pulse * .28})`, sx, sy, 16, 16);
    }
    vg.globalCompositeOperation = 'source-over';
  }
}; }

/* ========== 節、活動、事件的物件（6130–6159） ========== */
Object.assign(O, { NSA_HJLAN: 6130, NSA_HJFEAST: 6131, NSA_ZBRAZ: 6132, NSA_PSUN: 6133, NSA_YSBOARD: 6134,
  NSA_ASHPILE: 6140, NSA_FLOW: 6141, NSA_CARGO: 6142, NSA_GUIZHI: 6143, NSA_LURE: 6144, NSA_TIANGOU: 6145, NSA_PRAYALT: 6146, NSA_COPPER: 6147, NSA_OLDFOX: 6148, NSA_ARROW: 6149 });
(function () {
  const d = (id, n, b, mini, l) => { ODEF[id] = { n, b: !!b, s: false, l: l || 0, t: '', mini }; };
  d(O.NSA_HJLAN, '紅紙燈', 1, '#d83a2a'); d(O.NSA_HJFEAST, '喜宴桌', 1, '#b8302a'); d(O.NSA_ZBRAZ, '祝火盆', 1, '#e8672e'); d(O.NSA_PSUN, '紙日', 1, '#f0c040'); d(O.NSA_YSBOARD, '月射的分數板', 1, '#c8a868');
  d(O.NSA_ASHPILE, '灰堆', 0, '#8a8680'); d(O.NSA_FLOW, '漫過路的岩漿', 1, '#ff6a1a', 2.4); d(O.NSA_CARGO, '一擔救急的貨', 1, '#a87a4a'); d(O.NSA_GUIZHI, '林口的木樁', 1, '#7a9a3a');
  d(O.NSA_LURE, '引路的狐火', 1, '#ff9ab0', 2); d(O.NSA_TIANGOU, '崖上的黑影', 1, '#1a1418'); d(O.NSA_PRAYALT, '祈福壇', 1, '#a8382a', 1.4); d(O.NSA_COPPER, '困在礦道口的礦車', 1, '#b85a3a');
  d(O.NSA_OLDFOX, '老狐', 1, '#a8a49a'); d(O.NSA_ARROW, '插在地上的箭', 1, '#c8a868');
})();
function buildNsaSprites2() {
  const shadow = (g, x, y, w) => { R(g, 'rgba(20,10,10,.22)', x + 1, y, w - 2, 1); R(g, 'rgba(20,10,10,.26)', x, y + 1, w, 1); };
  // 紅紙燈：竹竿挑一盞紅燈；節後的褪了色、破了一角
  defObj(O.NSA_HJLAN, 14, 28, 2, 2, (g, v, f) => {
    shadow(g, 3, 25, 8); R(g, '#6a5a2a', 6, 6, 1, 20); R(g, '#8a7a3a', 6, 4, 5, 1);
    const c = v ? ['#8a4038', '#b86a5a'] : ['#c8302a', f ? '#ff6a4a' : '#ff5a3a'];
    R(g, OUT, 7, 6, 7, 10); R(g, c[0], 8, 7, 5, 8); R(g, c[1], 9, 8, 3, 6); R(g, '#3a2420', 8, 6, 5, 1); R(g, '#3a2420', 8, 15, 5, 1); R(g, '#f0c040', 10, 16, 1, 3);
    if (!v) R(g, f ? '#fff0a0' : '#ffe070', 10, 10, 1, 2); else R(g, 'rgba(0,0,0,0)', 12, 7, 1, 2);
  });
  // 喜宴桌：紅漆矮桌、酒壺、杯、一盤喜糖
  defObj(O.NSA_HJFEAST, 20, 16, 1, 1, (g) => { shadow(g, 1, 13, 18); R(g, OUT, 1, 6, 18, 7); R(g, '#b8302a', 2, 7, 16, 5); R(g, '#e05a3a', 2, 7, 16, 1); R(g, '#5a1a14', 3, 12, 2, 3); R(g, '#5a1a14', 15, 12, 2, 3);
    R(g, OUT, 4, 2, 4, 5); R(g, '#f0ece0', 5, 3, 2, 3); for (const x of [10, 13]) { R(g, OUT, x, 4, 3, 3); R(g, '#f0e0a0', x + 1, 5, 1, 1); } R(g, '#e8c040', 15, 5, 2, 1); R(g, '#d83a2a', 15, 4, 1, 1); });
  // 祝火盆：三腳銅盆；冷的一盆灰、點著的火（三格動）
  defObj(O.NSA_ZBRAZ, 16, 22, 2, 3, (g, v, f) => {
    shadow(g, 2, 19, 12); R(g, OUT, 3, 12, 2, 8); R(g, OUT, 11, 12, 2, 8); R(g, '#8a5a2a', 4, 13, 1, 6); R(g, '#8a5a2a', 11, 13, 1, 6);
    R(g, OUT, 1, 9, 14, 5); R(g, '#b8783a', 2, 10, 12, 3); R(g, '#e0a050', 2, 10, 12, 1); R(g, '#6a3a1a', 2, 12, 12, 1);
    if (!v) { R(g, '#8a8680', 3, 8, 10, 2); R(g, '#6a6660', 5, 8, 6, 1); return; }
    flame(g, 4, 9, f % 2, 1); flame(g, 9, 9, (f + 1) % 2, 0); R(g, '#fff1b0', 7, 3 + (f === 2 ? 1 : 0), 2, 3);
  });
  // 紙日：竹竿頂上一個金紙圓；射下來的折了掛著
  defObj(O.NSA_PSUN, 16, 30, 2, 2, (g, v, f) => {
    shadow(g, 5, 27, 6); R(g, '#7a5a2a', 7, 10, 2, 18); R(g, '#9a7a4a', 7, 10, 1, 18);
    if (v) { R(g, OUT, 8, 12, 7, 6); R(g, '#c89a30', 9, 13, 5, 4); R(g, '#806020', 11, 13, 1, 4); R(g, '#3a2a1a', 10, 15, 1, 1); return; }
    const cy = 6 + (f ? 1 : 0); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; R(g, '#f0c040', Math.round(8 + Math.cos(a) * 7), Math.round(cy + Math.sin(a) * 6), 1, 1); }
    blob(g, 8, cy, 5, 5, 6180, ['#a87a20', '#e0b030', '#f0c840', '#f8e080']); R(g, '#d84a3a', 7, cy - 1, 2, 2);
  });
  // 分數板
  defObj(O.NSA_YSBOARD, 16, 24, 1, 1, (g) => { shadow(g, 2, 21, 12); R(g, '#5a4028', 3, 14, 2, 8); R(g, '#5a4028', 11, 14, 2, 8); R(g, OUT, 1, 1, 14, 14); R(g, '#d8c8a0', 2, 2, 12, 12); for (let i = 0; i < 5; i++) { R(g, '#3a3030', 3, 3 + i * 2, 4 + (i * 3) % 5, 1); R(g, '#3a3030', 10, 3 + i * 2, 2, 1); } R(g, '#c83a2a', 2, 2, 12, 1); });
  // 節攤 15–17（狐面、祝火、日餅）：照節攤的樣子，自己的棚色與貨
  const st = OBJSPR[O.FL_STALL]; if (st) {
    for (let i = st.v.length; i < 15; i++) st.v[i] = st.v[i % 8];
    const AW = [['#c8302a', '#f4ecd8'], ['#2a2226', '#e8641a'], ['#d9b45a', '#f8f4e8']], wood = ['#4a3322', '#6e4a33', '#8a6145', '#a87a54'];
    for (let v = 0; v < 3; v++) { const [c, g] = mkc(16, 28);
      R(g, 'rgba(20,16,30,.22)', 0, 25, 16, 2); R(g, wood[1], 0, 8, 2, 18); R(g, wood[1], 14, 8, 2, 18);
      R(g, OUT, 0, 0, 16, 1); for (let i = 0; i < 4; i++) { R(g, AW[v][i % 2], i * 4, 1, 4, 7); R(g, shade(AW[v][i % 2], .7), i * 4, 8, 4, 2); }
      R(g, wood[2], 0, 16, 16, 10); R(g, wood[3], 0, 16, 16, 2); R(g, wood[0], 0, 21, 16, 1);
      if (v === 0) for (const x of [2, 7, 11]) { R(g, OUT, x, 12, 4, 5); R(g, '#f4f0e6', x + 1, 12, 2, 4); R(g, '#d83a2a', x + 1, 14, 2, 1); R(g, OUT, x + 1, 13, 1, 1); R(g, '#f4f0e6', x, 11, 1, 1); R(g, '#f4f0e6', x + 3, 11, 1, 1); }
      if (v === 1) { for (const x of [2, 7]) { R(g, OUT, x, 13, 5, 3); R(g, '#c89050', x + 1, 13, 3, 2); R(g, '#d8501a', x + 2, 13, 1, 1); } for (const x of [12, 13]) { R(g, '#5a3a2a', x, 10, 1, 6); R(g, '#e8641a', x, 9, 1, 1); } }
      if (v === 2) { blob(g, 5, 13, 3, 3, 6181, ['#a87a20', '#e0b030', '#f0c840', '#f8e080']); R(g, '#d84a3a', 4, 12, 2, 2); for (const x of [10, 12]) { R(g, OUT, x, 13, 3, 3); R(g, '#e8b860', x, 13, 2, 2); } }
      st.v[15 + v] = [c];
    }
  }
  // ----- 事件 -----
  defObj(O.NSA_ASHPILE, 16, 10, 2, 1, (g, v) => { blob(g, 8, 6, v ? 7 : 5.5, 3.5, 6182 + v, ['#5a5654', '#7a7672', '#9a9690', '#b8b4ae']); R(g, '#c8c4be', 6, 3, 3, 1); });
  defObj(O.NSA_FLOW, 16, 16, 1, 3, (g, v, f) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const n = vnoise((x + f * 2) / 4, (y - f) / 4, 6183); R(g, n > .7 ? '#ffd060' : n > .52 ? '#ff8a2a' : n > .34 ? '#e8501a' : '#3a2018', x, y, 1, 1); } R(g, '#1a1010', 0, 0, 16, 2); R(g, '#1a1010', 0, 14, 16, 2); for (const x of [2, 9, 13]) R(g, '#2a1a14', x, 2 + (x % 3), 3, 2); });
  defObj(O.NSA_CARGO, 16, 14, 1, 1, (g) => { shadow(g, 1, 11, 14); R(g, OUT, 1, 3, 6, 9); R(g, '#a87a4a', 2, 4, 4, 7); R(g, OUT, 8, 5, 7, 7); R(g, '#c8a070', 9, 6, 5, 5); R(g, '#6a4a2a', 1, 7, 14, 1); R(g, '#e8e0cc', 3, 5, 2, 2); R(g, '#3a7aa8', 10, 7, 3, 2); });
  defObj(O.NSA_GUIZHI, 16, 24, 2, 1, (g, v) => { shadow(g, 4, 21, 8); R(g, OUT, 6, 4, 4, 18); R(g, '#6a4a2a', 7, 5, 2, 16); R(g, '#8a6a3a', 7, 5, 1, 16);
    if (v) { blob(g, 8, 6, 5, 3.5, 6184, ['#2a4a20', '#3a6a2a', '#4e8a36', '#6aa84a'], 1); for (const [x, y] of [[5, 5], [9, 4], [11, 7], [7, 8]]) R(g, '#f6d050', x, y, 1, 1); R(g, '#d83a2a', 7, 9, 2, 1); } });
  defObj(O.NSA_LURE, 16, 18, 1, 3, (g, v, f) => { const y = 7 + [0, -1, 1][f]; R(g, 'rgba(255,140,170,.25)', 3, y - 4, 10, 10); blob(g, 8, y, 3.5, 4.5, 6185 + f, ['#e86a8a', '#ff9ab0', '#ffc8d8', '#fff0f4']); R(g, '#ff9ab0', 7 + (f - 1), y + 4, 2, 3); R(g, '#fff', 7, y - 1, 2, 2); });
  defObj(O.NSA_TIANGOU, 26, 20, 1, 2, (g, v, f) => {
    const rows = ['..........oo....o.o......', '.........oaao..oaoao.....', '........oaaaaoooaaao.....', '.......oaaaaaaaaaaeao....', 'o.....oaaaaaaaaaaaaaaoo..', 'oo...oaaaaaaaaaaaaaarrro.', '.oaooaaaaaaaaaaaaaaoooo..', '..oaaaaaaaaaaaaaaaao.....', '...oaaaaaaaaaaaaaao......', '...oaaoooooooooaao.......', '...oao.......oaao........', '...oo.........oo.........'];
    PX(g, rows, { o: '#000000', a: f ? '#1a1418' : '#221a20', e: '#ff3a2a', r: '#a8202a' }, 0, 4);
  });
  defObj(O.NSA_PRAYALT, 18, 18, 1, 2, (g, v, f) => { shadow(g, 1, 15, 16); R(g, OUT, 2, 8, 14, 8); R(g, '#7a6a5a', 3, 9, 12, 6); R(g, '#9a8a7a', 3, 9, 12, 1); R(g, '#a8382a', 3, 11, 12, 1); for (const x of [6, 9, 12]) { R(g, '#5a3a2a', x, 3, 1, 6); R(g, f ? '#ff8a3a' : '#ffb04a', x, 2, 1, 1); R(g, 'rgba(220,220,220,.5)', x + (f ? 1 : 0), 0, 1, 2); } });
  defObj(O.NSA_COPPER, 16, 14, 1, 1, (g) => { shadow(g, 1, 11, 14); R(g, OUT, 1, 4, 12, 8); R(g, '#6a5a4a', 2, 5, 10, 6); R(g, '#4a3a30', 2, 9, 10, 1); for (const [x, y] of [[11, 9], [13, 10], [12, 7], [3, 3], [6, 2]]) { R(g, OUT, x - 1, y - 1, 3, 3); R(g, '#c8502a', x, y, 1, 1); R(g, '#f0905a', x, y, 1, 1); } R(g, OUT, 3, 11, 3, 3); R(g, '#8a8a90', 4, 12, 1, 1); });
  defObj(O.NSA_OLDFOX, 16, 12, 1, 2, (g, v, f) => { shadow(g, 1, 9, 14); R(g, OUT, 2, 3, 12, 7); R(g, '#a8a49a', 3, 4, 10, 5); R(g, '#c8c4ba', 3, 4, 10, 1); R(g, OUT, 11, 1, 4, 5); R(g, '#b8b4aa', 12, 2, 2, 3); R(g, OUT, 12, 3 - f, 1, 1); R(g, '#e8e4dc', 1, 6, 4, 3); });
  defObj(O.NSA_ARROW, 12, 18, 1, 1, (g) => { R(g, 'rgba(20,10,10,.22)', 3, 16, 6, 1); R(g, '#c8a868', 5, 2, 1, 15); R(g, '#f8f6f0', 4, 1, 3, 3); R(g, '#d8d4c8', 4, 3, 1, 1); R(g, OUT, 6, 7, 5, 5); R(g, '#f0e8d0', 7, 8, 3, 3); R(g, '#c83a2a', 6, 9, 5, 1); });
}
{ const BR0 = buildRoadSprites; buildRoadSprites = function () { BR0(); buildNsaSprites2(); }; }
// 狐嫁女的人：狐面紅衣（16×16）；打燈的手上一盞紅燈；喜婆頭上一朵紅花；新娘蓋紅蓋頭
Object.assign(NSA_SPR, {
  hjfox: ['................', '...o......o.....', '..owo....owo....', '..owwoooowwo....', '..owwwwwwwwo....', '..owrwwwwrwo....', '..owwewwewwo....', '...owwwwwwo.....', '....orrrro......', '...occcccco.....', '..occcyycccco...', '..occcyycccoo...', '..ocCcccccCo....', '...occcccco.....', '...oCo..oCo.....', '...oo....oo.....'],
  hjlamp: ['..........ooo...', '...o......oro..o', '..owo....owo.orro', '..owwoooowwo.oyro', '..owwwwwwwwo.oro.', '..owrwwwwrwo..o..', '..owwewwewwo..o..', '...owwwwwwo...o..', '....orrrro....o..', '...occcccco..oo..', '..occcyycccooo...', '..occcyycccoo....', '..ocCcccccCo.....', '...occcccco......', '...oCo..oCo......', '...oo....oo......'],
  hjpo: ['....ooo.........', '...orrro........', '...oro.ooo..o...', '..owo.owwwoowo..', '..owwoowwwwwwo..', '..owwwwwwwwwwo..', '..owrwwwwwrwwo..', '..owwewwwewwwo..', '...owwwwwwwwo...', '....orrrrrro....', '...occcccccco...', '..occcyyyyccco..', '..ocCccccccCco..', '...occcccccco...', '...oCCo..oCCo...', '...ooo....ooo...'],
  hjbride: ['.....oooooo.....', '....orrrrrro....', '...orrrrrrrro...', '...orryrryrro...', '...orrrrrrrro...', '...orrrrrrrro...', '...orrrrrrrro...', '....orrrrrro....', '....occcccco....', '...occyyyycco...', '..occcyyyyccco..', '..occcccccccco.w', '..ocCccccccCcowo', '...occcccccco.wo', '...oCo....oCo.o.', '...oo......oo...']
});
Object.assign(NSA_SPAL, {
  hjfox: [{ o: OUT, w: '#f4f0e6', r: '#d83a2a', e: '#2a1a14', c: '#c8302a', C: '#8a2018', y: '#f0c040' }],
  hjlamp: [{ o: OUT, w: '#f4f0e6', r: '#d83a2a', e: '#2a1a14', c: '#c8302a', C: '#8a2018', y: '#ffe070' }, { o: OUT, w: '#f4f0e6', r: '#ff5a3a', e: '#2a1a14', c: '#c8302a', C: '#8a2018', y: '#fff6c0' }],
  hjpo: [{ o: OUT, w: '#f4f0e6', r: '#e83a3a', e: '#2a1a14', c: '#a83028', C: '#6a1a14', y: '#f0c040' }],
  hjbride: [{ o: OUT, w: '#f8f6f0', r: '#e8302a', y: '#f0c040', c: '#e83a2a', C: '#a8201a' }]
});
Object.assign(NSA_IC, {
  nsa_mask(g) { R(g, OUT, 2, 2, 12, 12); R(g, '#f4f0e6', 3, 3, 10, 10); R(g, OUT, 2, 0, 3, 4); R(g, OUT, 11, 0, 3, 4); R(g, '#f4f0e6', 3, 1, 1, 3); R(g, '#f4f0e6', 12, 1, 1, 3); R(g, '#d83a2a', 4, 6, 3, 1); R(g, '#d83a2a', 9, 6, 3, 1); R(g, OUT, 5, 7, 1, 1); R(g, OUT, 10, 7, 1, 1); R(g, '#d83a2a', 7, 10, 2, 2); R(g, '#d83a2a', 7, 3, 2, 2); },
  nsa_candy(g) { R(g, OUT, 4, 5, 8, 6); R(g, '#d83a2a', 5, 6, 6, 4); R(g, '#f0c040', 7, 7, 2, 2); R(g, OUT, 1, 6, 4, 4); R(g, '#d83a2a', 2, 7, 2, 2); R(g, OUT, 11, 6, 4, 4); R(g, '#d83a2a', 12, 7, 2, 2); },
  nsa_zhcake(g) { blob(g, 8, 9, 6.5, 5, 6186, ['#6a4a2a', '#a87a4a', '#c89a60', '#e0b880']); R(g, '#d8501a', 7, 6, 2, 6); R(g, '#d8501a', 5, 8, 6, 2); R(g, '#ffb04a', 7, 8, 2, 2); for (const [x, y] of [[4, 11], [11, 7]]) R(g, '#7a7670', x, y, 1, 1); },
  nsa_fxiang(g) { for (let i = 0; i < 3; i++) { R(g, '#5a3a2a', 4 + i * 3, 4, 1, 11); R(g, '#c83a2a', 4 + i * 3, 9, 1, 1); R(g, '#ff8a3a', 4 + i * 3, 3, 1, 1); R(g, 'rgba(200,200,200,.7)', 5 + i * 3, 0, 1, 3); } R(g, OUT, 2, 13, 11, 3); R(g, '#8a6a44', 3, 14, 9, 1); },
  nsa_suncake(g) { blob(g, 8, 8, 6.5, 6.5, 6187, ['#a87a20', '#e0b030', '#f0c840', '#f8e080']); for (let i = 0; i < 9; i++) { const a = i * Math.PI * 2 / 9; R(g, '#a87a20', Math.round(8 + Math.cos(a) * 4), Math.round(8 + Math.sin(a) * 4), 1, 1); } R(g, '#d84a3a', 7, 7, 2, 2); },
  nsa_papersun(g) { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; R(g, '#f0c040', Math.round(8 + Math.cos(a) * 7), Math.round(8 + Math.sin(a) * 7), 1, 1); } blob(g, 8, 8, 5, 5, 6188, ['#a87a20', '#e0b030', '#f0c840', '#f8e080']); R(g, '#3a2a1a', 8, 7, 1, 2); R(g, '#7a5a2a', 2, 13, 12, 1); },
  nsa_torch(g) { for (let i = 0; i < 10; i++) R(g, '#6a4a2a', 4 + i, 14 - i, 2, 1); R(g, OUT, 10, 2, 5, 5); R(g, '#e8501a', 11, 2, 3, 4); R(g, '#ffb04a', 12, 3, 1, 2); R(g, '#ffe070', 12, 1, 1, 1); },
  nsa_guizhi(g) { for (let i = 0; i < 11; i++) R(g, '#6a4a2a', 3 + i, 13 - i, 1, 1); blob(g, 9, 6, 5, 3.5, 6189, ['#2a4a20', '#3a6a2a', '#4e8a36', '#6aa84a'], 1); for (const [x, y] of [[6, 5], [10, 4], [12, 7], [8, 8], [5, 8]]) R(g, '#f6d050', x, y, 1, 1); },
  nsa_cargo(g) { R(g, OUT, 2, 4, 12, 10); R(g, '#a87a4a', 3, 5, 10, 8); R(g, '#6a4a2a', 3, 8, 10, 1); R(g, '#6a4a2a', 8, 5, 1, 8); R(g, '#e8e0cc', 4, 6, 3, 1); R(g, '#3a7aa8', 10, 10, 2, 2); },
  nsa_letter(g) { R(g, OUT, 2, 3, 12, 10); R(g, '#f0e8d0', 3, 4, 10, 8); for (let i = 0; i < 3; i++) R(g, '#5a4a3a', 4, 6 + i * 2, 6 + (i % 2) * 2, 1); R(g, '#c83a2a', 10, 9, 2, 2); R(g, '#c8a868', 0, 2, 16, 1); },
  nsa_foxtail(g) { for (let i = 0; i < 12; i++) { const y = 12 - Math.round(Math.sin(i / 11 * Math.PI) * 6); R(g, OUT, 1 + i, y - 1, 2, 4); } for (let i = 0; i < 12; i++) { const y = 12 - Math.round(Math.sin(i / 11 * Math.PI) * 6); R(g, i > 9 ? '#f4f0e6' : '#d88a40', 1 + i, y, 1, 2); } },
  nsa_sunstone(g) { blob(g, 8, 9, 5.5, 5, 6190, ['#3a2a1a', '#6a4a20', '#a87a30', '#e0b050']); R(g, '#1a1010', 6, 7, 4, 4); R(g, '#f8e080', 5, 6, 1, 1); R(g, '#f8e080', 10, 11, 1, 1); }
});
