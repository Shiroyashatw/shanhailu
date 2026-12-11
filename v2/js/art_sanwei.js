'use strict';
/* V2-TF 崑崙丘・三危與鴉衛祖地的畫：地（灰白的雪岩、碎石、腳下翻動的紅雲海、峰與峰之間的深谷、三座針峰、吊橋木板、石樑、鳥道、祖地的黑苔、石室地板；
 * 終年薄雪，冬天更厚），物件（矮松、黑羽石堆、崖壁、吊橋樁、三青鳥巢、青羽、供台、鴉樁樹屋、岩縫、鴉架、卷宗架、觀霧儀、望霧石、風鈴竿、祖師龕、
 * 停鴉的枯樹、採集點：雪茶、崖蜜、看不見的擋格），石屋的牆（WALL_S 在這張圖換成青黑的石），三種異獸（鴟、披蓑獸、雪豹；拜裂教朝聖客是人形，畫在 map 檔），
 * 物品圖示、肩上的鴉與臂上的黑羽（look.arm），畫面特效（紅雲海往東流、大風吹雪、三青鳥繞中峰、祖地的鴉被走近驚飛、橋頭的風鈴）。
 * 物件編號 4300–4349；地 270–279（第 34 批分好的號段）。 */
Object.assign(G, { SW3_SNOW: 270, SW3_SCREE: 271, SW3_SEA: 272, SW3_CHASM: 273, SW3_SPIRE: 274, SW3_BRIDGE: 275, SW3_BEAM: 276, SW3_PATH: 277, SW3_MOSS: 278, SW3_FLOOR: 279 });
Object.assign(GC, { [G.SW3_SNOW]: '#d8dce2', [G.SW3_SCREE]: '#9a9ea6', [G.SW3_SEA]: '#b8484a', [G.SW3_CHASM]: '#4a1e24', [G.SW3_SPIRE]: '#5a5e6a', [G.SW3_BRIDGE]: '#8a6a44', [G.SW3_BEAM]: '#aaa69c', [G.SW3_PATH]: '#a09484', [G.SW3_MOSS]: '#4a4c42', [G.SW3_FLOOR]: '#6a6872' });
Object.assign(O, { SW3_VOID: 4300, SW3_PINE: 4301, SW3_CAIRN: 4302, SW3_CLIFF: 4303, SW3_ROPE: 4304, SW3_NEST: 4305, SW3_BFEATHER: 4306, SW3_ALTAR: 4307, SW3_POST: 4308,
  SW3_CRACK: 4309, SW3_ROOST: 4310, SW3_SCROLLS: 4311, SW3_SCOPE: 4312, SW3_LOOKOUT: 4313, SW3_CHIME: 4314, SW3_FOUNDER: 4315, SW3_CROWTREE: 4316,
  GN_SW3_TEA: 4317, GN_SW3_HONEY: 4318, SW3_TOMB: 4319 });
(function () {
  const d = (id, n, b, l, t, mini) => { ODEF[id] = { n, b: !!b, s: false, l: l || 0, t: t || '' }; if (mini) ODEF[id].mini = mini; };
  d(O.SW3_VOID, '崖外', 1, 0, '');
  d(O.SW3_PINE, '矮松', 1, 0, '貼著岩長的松，針葉上一層霜。', '#4a5e4e');
  d(O.SW3_CAIRN, '黑羽石堆', 1, 0, '', '#2a2630');
  d(O.SW3_CLIFF, '崖壁', 1, 0, '青灰的岩壁，結著冰。', '#7a7e88');
  d(O.SW3_ROPE, '橋樁', 1, 0, '', '#7a5a3a');
  d(O.SW3_NEST, '三青鳥巢', 1, 0, '', '#4aa8b8');
  d(O.SW3_BFEATHER, '青羽', 1, 0, '', '#5ac8d8');
  d(O.SW3_ALTAR, '供台', 1, 0, '', '#a8a49a');
  d(O.SW3_POST, '三危鴉樁', 1, 0, '', '#3a3030');
  d(O.SW3_CRACK, '岩縫', 0, 0, '', '#3a3440');
  d(O.SW3_ROOST, '鴉架', 1, 0, '', '#2a2630');
  d(O.SW3_SCROLLS, '卷宗架', 1, 0, '', '#a88a5a');
  d(O.SW3_SCOPE, '觀霧儀', 1, 0, '', '#b8903a');
  d(O.SW3_LOOKOUT, '望霧石', 1, 0, '', '#c8c4bc');
  d(O.SW3_CHIME, '風鈴竿', 1, 0, '', '#8a8a9a');
  d(O.SW3_FOUNDER, '祖師龕', 1, 0, '', '#6a6670');
  d(O.SW3_CROWTREE, '停鴉的枯樹', 1, 0, '枯了不知多少年的樹，枝上蹲滿了鴉。', '#3a3434');
  d(O.SW3_TOMB, '鴉塚', 1, 0, '一塊無字的石頭，底下壓著一根黑羽。鴉衛死了不立名字。', '#5a5662');
  d(O.GN_SW3_TEA, '雪茶', 1); d(O.GN_SW3_HONEY, '崖蜜', 1);
})();
Object.assign(ODEF[O.SW3_VOID], { use(x, y) { const g = GR[K(x, y)]; UI.info(g === G.SW3_SPIRE ? '三危峰' : g === G.SW3_CHASM ? '深谷' : '紅雲海', g === G.SW3_SPIRE ? '針一樣的岩柱直插上去，冰掛在縫裡。爬不上去。' : g === G.SW3_CHASM ? '兩峰之間一道深谷，往下看是翻著的紅霧，丟一顆石子下去，什麼也聽不見。' : '崖外就是紅霧。從這裡看下去，整個崑崙丘的霧都在腳下翻，像一片紅的海。'); },
  hint() { return { how: '撞上去', act: '看', t: '', st: '過不去', off: true }; } });

/* ---------- 三座針峰的形狀（地與畫共用）：每一列的半寬，頂細底寬 ---------- */
const SW3_PEAKS = [{ cx: 40, top: 3, base: 25, w: 4.6, n: '西峰' }, { cx: 60, top: 1, base: 21, w: 5.6, n: '中峰' }, { cx: 84, top: 4, base: 23, w: 5 }];
SW3_PEAKS[2].n = '東峰';
const sw3PeakHW = (p, y) => (y < p.top || y > p.base ? -1 : 0.7 + (p.w - 0.7) * Math.pow((y - p.top) / (p.base - p.top), 1.5));
function sw3PeakAt(x, y) { for (const p of SW3_PEAKS) { const hw = sw3PeakHW(p, y); if (hw >= 0 && Math.abs(x + .5 - (p.cx + .5)) <= hw) return p; } return null; }

/* ---------- 地 ---------- */
const SW3C = {
  snow: [['#c4c8d0', '#d2d6dc', '#dee2e8', '#eaedf2', '#f6f8fa'], ['#c4c8d0', '#d2d6dc', '#dee2e8', '#eaedf2', '#f6f8fa'], ['#b8bcc4', '#c8ccd2', '#d6dae0', '#e4e8ec', '#f2f4f6'], ['#d6dae2', '#e4e8ee', '#eef2f6', '#f6f8fb', '#ffffff']],
  scree: ['#7e838c', '#8e939c', '#9ea3ac', '#b0b4bc'],
  sea: ['#7a2228', '#962e32', '#b0403e', '#c8584e', '#de7a66'],
  chasm: ['#1e0e14', '#2c141a', '#3e1c22', '#5a262a'],
  moss: ['#3a3c34', '#44463c', '#4e5044', '#5a5c4e'],
  floor: ['#5e5c66', '#68666f', '#727079'], path: ['#8a8070', '#968c7c', '#a29886', '#b0a694']
};
const sw3Own = (t) => t >= G.SW3_SNOW && t <= G.SW3_FLOOR;
function sanweiGround(g) {
  const W = MW * 16, H = MH * 16, img = g.getImageData(0, 0, W, H), dd = img.data, cache = {};
  const col = (h) => cache[h] || (cache[h] = rgb(h)), sn = SW3C.snow[SEASON] || SW3C.snow[0], winter = SEASON === 3;
  const soft = (t) => t === G.SW3_SNOW || t === G.SW3_SCREE || t === G.SW3_MOSS || t === G.SW3_PATH;
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
    const t0 = GR[K(px >> 4, py >> 4)]; if (!sw3Own(t0)) continue;
    let t = t0;
    if (soft(t0)) { const jx = Math.round((vnoise(px / 8, py / 8, 4301) - .5) * 10), jy = Math.round((vnoise(px / 8, py / 8, 4302) - .5) * 10), tq = GR[K(clamp((px + jx) >> 4, 0, MW - 1), clamp((py + jy) >> 4, 0, MH - 1))]; if (soft(tq)) t = tq; }
    const o = (py * W + px) * 4, X = px / 16, Y = py / 16, n = vnoise(X / 1.3, Y / 1.3, 4303) * .6 + h2(px, py, 4304) * .4;
    let c;
    if (t === G.SW3_SNOW) {   // 雪岩：灰白，岩的層理斜著走，雪一塊一塊
      c = sn[n < .22 ? 0 : n < .45 ? 1 : n < .7 ? 2 : n < .9 ? 3 : 4];
      const band = vnoise(X * .9 + Y * .5, Y * 2.6, 4305); if (band > .64 && band < .68) c = '#9aa0aa';
      if (vnoise(X / 1.8, Y / 1.8, 4306) > (winter ? .45 : .62)) c = n > .5 ? '#fafcfe' : '#eef2f6';
    } else if (t === G.SW3_SCREE) {
      c = SW3C.scree[n < .3 ? 0 : n < .55 ? 1 : n < .8 ? 2 : 3]; if (h2(px >> 1, py >> 1, 4307) > .93) c = '#5e636c'; if (winter && vnoise(X / 1.1, Y / 1.1, 4308) > .48 && c !== '#5e636c') c = n > .6 ? '#eef2f6' : '#dfe3ea';   // 冬天碎石坡上一塊塊積雪（原本逐點撒白，看起來像雜訊）
    } else if (t === G.SW3_SEA) {   // 紅雲海：一團一團的紅霧，亮處偏橘
      const v = vnoise(X / 2.6, Y / 1.6, 4309) * .7 + vnoise(X / .9, Y / .7, 4310) * .3; c = SW3C.sea[v < .3 ? 0 : v < .48 ? 1 : v < .66 ? 2 : v < .84 ? 3 : 4];
    } else if (t === G.SW3_CHASM) {   // 深谷：黑裡透紅，往下看是霧
      const v = vnoise(X / 1.4, Y / 1.4, 4311); c = SW3C.chasm[v < .3 ? 0 : v < .55 ? 1 : v < .8 ? 2 : 3]; if (vnoise(X * 1.3, Y / 2, 4312) > .78) c = '#7a3030';
    } else if (t === G.SW3_SPIRE) {   // 針峰：西邊受光、東邊背光，直的裂紋，頂上有雪
      const p = sw3PeakAt(px >> 4, py >> 4) || SW3_PEAKS[0], hw = Math.max(.7, sw3PeakHW(p, Y)), u = (X - (p.cx + .5)) / hw;
      const lit = u < -.35 ? 3 : u < .1 ? 2 : u < .55 ? 1 : 0, crack = vnoise(X * 4, Y / 3, 4313 + p.cx) > .72;
      c = ['#3e414c', '#545866', '#6e7280', '#8e929e'][lit]; if (crack) c = '#2e303a';
      if (Math.abs(Math.abs(u) - 1) < .12) c = '#2a2c34';
      const snowLine = p.top + (p.base - p.top) * (winter ? .5 : .32); if (Y < snowLine && lit >= 1 && vnoise(X * 2, Y * 2, 4314) > .38) c = lit >= 2 ? '#f4f6fa' : '#c8ccd6';
      if (vnoise(X * 3, Y * 6, 4315) > .8 && lit >= 1) c = '#e8ecf2';   // 岩棚上積的雪
    } else if (t === G.SW3_BRIDGE) {   // 吊橋：一片一片的木板，兩邊是繩
      const lx = px % 16, ly = py % 4; c = ly === 3 ? '#3a2a1e' : ['#7a5a3a', '#8a6a44', '#9a7a4e'][(h2(px >> 4, py >> 2, 4316) * 3) | 0]; if (lx <= 1 || lx >= 14) c = lx === 0 || lx === 15 ? '#c8b890' : '#1e1612';
    } else if (t === G.SW3_BEAM) {   // 石樑：一整條長石，邊上崩了口
      const lx = px % 16; c = ['#9a968c', '#aaa69c', '#b8b4aa'][n < .4 ? 0 : n < .75 ? 1 : 2]; if (lx === 0 || lx === 15) c = '#6a665e'; if (h2(px >> 1, py >> 1, 4317) > .95) c = '#e8ecf0';
    } else if (t === G.SW3_PATH) {   // 鳥道：踩出來的碎石路
      c = SW3C.path[n < .3 ? 0 : n < .6 ? 1 : n < .85 ? 2 : 3]; if (h2(px >> 1, py >> 1, 4318) > .95) c = '#6a6258';
    } else if (t === G.SW3_MOSS) {   // 祖地：岩縫後的小谷，背陰，黑苔，鴉糞一點一點白
      c = SW3C.moss[n < .3 ? 0 : n < .6 ? 1 : n < .85 ? 2 : 3]; if (h2(px, py, 4319) > .985) c = '#e8e4dc'; if (vnoise(X * 2, Y * 2, 4320) > .78) c = '#2e2a30';
    } else {   // 石室地板：方石，縫深
      const lx = px % 16, ly = py % 16; c = lx === 0 || ly === 0 ? '#45434c' : SW3C.floor[(h2(px >> 4, py >> 4, 4321) * 3) | 0]; if (lx === 1 || ly === 1) c = shade(c, 1.08);
    }
    const q = col(c); dd[o] = q[0]; dd[o + 1] = q[1]; dd[o + 2] = q[2]; dd[o + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  // 崖邊（地貼著紅雲海、深谷）：一道暗線、一排冰白的邊，看得出是斷崖
  const land = (x, y) => inb(x, y) && sw3Own(GR[K(x, y)]) && ![G.SW3_SEA, G.SW3_CHASM, G.SW3_SPIRE].includes(GR[K(x, y)]);
  for (let ty = 0; ty < MH; ty++) for (let tx = 0; tx < MW; tx++) {
    const t = GR[K(tx, ty)]; if (t !== G.SW3_SEA && t !== G.SW3_CHASM) continue;
    const px = tx * 16, py = ty * 16;
    if (land(tx, ty - 1)) { R(g, '#4a4e58', px, py, 16, 3); R(g, '#6a6e7a', px, py + 3, 16, 2); R(g, 'rgba(40,10,14,.5)', px, py + 5, 16, 4); }
    if (land(tx - 1, ty)) { R(g, '#4a4e58', px, py, 2, 16); R(g, 'rgba(40,10,14,.4)', px + 2, py, 2, 16); }
    if (land(tx + 1, ty)) R(g, '#4a4e58', px + 14, py, 2, 16);
    if (land(tx, ty + 1)) R(g, '#f0f2f6', px, py + 14, 16, 2);
  }
  // 針峰的腳：底下一圈碎石、陰影
  for (let ty = 0; ty < MH; ty++) for (let tx = 0; tx < MW; tx++) if (GR[K(tx, ty)] === G.SW3_SPIRE && inb(tx, ty + 1) && GR[K(tx, ty + 1)] !== G.SW3_SPIRE) { R(g, 'rgba(30,30,44,.35)', tx * 16, ty * 16 + 16, 16, 5); R(g, '#5a5e6a', tx * 16 + 2, ty * 16 + 13, 4, 3); R(g, '#7a7e8a', tx * 16 + 9, ty * 16 + 14, 3, 2); }
}

/* ---------- 牆：WALL_S 在這張圖換成青黑的石（鴉衛的石屋、採蜜人的石屋都一樣，不掛招牌） ---------- */
const SW3_WALL = { top: '#2e2c36', top2: '#3e3c48', top3: '#22202a', face: '#6a6874', face2: '#54525e' };
{ const dw = drawWall; drawWall = function (g, type, sx, sy, tx, ty, southWall, win) {
  if (CUR_MAP !== 'sanwei' || (type !== O.WALL_S && type !== O.WIN_S)) return dw(g, type, sx, sy, tx, ty, southWall, win);
  const P0 = WALLPAL[O.WALL_S]; WALLPAL[O.WALL_S] = SW3_WALL;
  try { dw(g, type, sx, sy, tx, ty, southWall, win); } finally { WALLPAL[O.WALL_S] = P0; }
  if (!southWall && type === O.WALL_S && (tx * 7 + ty) % 5 === 0) { R(g, '#f0f2f6', sx + 2, sy - 1, 5, 1); R(g, '#dfe3ea', sx + 9, sy - 1, 4, 1); }   // 牆頭積雪
}; }

/* ---------- 物件 ---------- */
function buildSanweiSprites() {
  const shadow = (g, x, y, w) => { R(g, 'rgba(30,30,50,.2)', x + 1, y, w - 2, 1); R(g, 'rgba(30,30,50,.26)', x, y + 1, w, 1); };
  const wood = ['#2e2218', '#4a3624', '#665036', '#82684a'], rock = ['#5a5e6a', '#7a7e8a', '#9a9ea8', '#c0c4cc'], crowC = ['#121016', '#24202c', '#3a3446'];
  const crow = (g, x, y, f) => { R(g, OUT, x, y + 1, 4, 2); R(g, crowC[1], x + 1, y + 1, 2, 1); R(g, OUT, x + (f ? 3 : 0), y, 1, 1); R(g, '#e0b040', x + (f ? 4 : -1), y + 1, 1, 1); R(g, crowC[2], x + 1, y + 2, 1, 1); };
  // 矮松：貼岩的松，被風吹得一邊倒，針上一層霜
  defObj(O.SW3_PINE, 20, 22, 3, 1, (g, v) => {
    shadow(g, 3, 19, 14); R(g, OUT, 8, 12, 4, 9); R(g, '#4a3a2c', 9, 12, 2, 8);
    const C = [['#1e2e26', '#2a3e32', '#3a5242', '#4e6a56'], ['#1e2a2a', '#283a38', '#36504a', '#4a6a62'], ['#22302a', '#2e4236', '#3e5846', '#52705a']][v];
    blob(g, 11, 13, 9, 3.5, 4330 + v, C, 1); blob(g, 12, 8, 6.5, 3, 4333 + v, C, 1); blob(g, 13, 4.5, 4, 2.5, 4336 + v, C, 1);
    for (const [x, y, w] of [[4, 11, 7], [8, 6, 5], [11, 2, 3]]) { R(g, '#f2f4f8', x + v, y, w, 1); R(g, '#d6dce4', x + v + 1, y + 1, w - 2, 1); }
  });
  // 黑羽石堆：一堆扁石，縫裡插著黑羽
  defObj(O.SW3_CAIRN, 16, 22, 2, 2, (g, v, f) => {
    shadow(g, 2, 19, 12); blob(g, 8, 16, 6, 3.5, 4340, rock); blob(g, 8, 11, 4.5, 3, 4341, rock); blob(g, 8, 7.5, 3, 2, 4342, rock);
    for (const [x, y, h] of (v ? [[5, 1, 7], [10, 3, 6], [8, 0, 5]] : [[6, 0, 8], [11, 2, 7]])) { const sw = f && h > 6 ? 1 : 0; R(g, OUT, x + sw - 1, y, 3, h); R(g, crowC[1], x + sw, y + 1, 1, h - 2); R(g, crowC[2], x + sw, y + 1, 1, 1); }
  });
  // 崖壁：一層一層的青灰岩，結冰
  defObj(O.SW3_CLIFF, 16, 26, 3, 1, (g, v) => {
    blob(g, 8, 16, 8.5, 10, 4344 + v, ['#4a4e58', '#666a76', '#868a96', '#a8acb6']);
    for (let i = 0; i < 3; i++) R(g, '#3a3e48', 2 + (h2(i, v, 4347) * 10 | 0), 10 + i * 5, 5, 1);
    R(g, '#eef2f6', 3 + v * 2, 6, 6, 1); R(g, '#dfe4ec', 4 + v * 2, 7, 4, 1); if (v === 2) { R(g, '#c8e0f0', 11, 12, 1, 5); R(g, '#e8f4fa', 11, 12, 1, 2); }
  });
  // 橋樁：粗木樁，繩子纏三圈，一頭往橋那邊拉
  defObj(O.SW3_ROPE, 16, 24, 1, 1, (g) => {
    shadow(g, 3, 21, 10); R(g, OUT, 5, 2, 6, 20); R(g, wood[2], 6, 3, 4, 18); R(g, wood[3], 6, 3, 1, 18); R(g, '#f0f2f6', 5, 1, 6, 2);
    for (const y of [6, 9, 12]) { R(g, OUT, 4, y, 8, 2); R(g, '#c8b890', 5, y, 6, 1); }
  });
  // 三青鳥巢：中峰山腰上一團巨大的巢，枯枝、青羽、一顆青白的蛋
  defObj(O.SW3_NEST, 48, 30, 1, 1, (g) => {
    R(g, 'rgba(30,30,50,.3)', 3, 25, 42, 4);
    blob(g, 24, 18, 22, 9, 4350, ['#2a1e16', '#4a3626', '#6a5034', '#8a6c48']);
    for (let i = 0; i < 26; i++) { const a = h2(i, 1, 4351) * Math.PI * 2, r = 14 + h2(i, 2, 4351) * 8, x = 24 + Math.cos(a) * r, y = 18 + Math.sin(a) * r * .4; R(g, '#7a5a3a', x | 0, y | 0, 3 + (i % 3), 1); }
    blob(g, 24, 15, 14, 5, 4352, ['#3a2a1e', '#4e3a28', '#5e4832', '#6e563c']);
    R(g, OUT, 21, 9, 7, 7); R(g, '#d8ecee', 22, 10, 5, 5); R(g, '#f4fafa', 23, 10, 2, 2); R(g, '#a8c8cc', 25, 13, 2, 2);
    for (const [x, y] of [[12, 13], [34, 12], [17, 20], [30, 21], [8, 17], [39, 18]]) { R(g, OUT, x - 1, y, 6, 2); R(g, '#3ab0c8', x, y, 4, 1); R(g, '#8ae0ee', x, y, 1, 1); }
  });
  OBJSPR[O.SW3_NEST].ox = -16;
  // 青羽：地上一根青得發亮的長羽
  defObj(O.SW3_BFEATHER, 16, 12, 2, 2, (g, v, f) => {
    const l = v ? 10 : 12; for (let i = 0; i < l; i++) { const x = 2 + i, y = 8 - Math.round(i * .45) + (v ? 1 : 0); R(g, OUT, x, y - 1, 1, 3); R(g, i > l - 3 ? '#a8f0f8' : '#3ab0c8', x, y, 1, 1); if (i % 2) R(g, '#2a8aa8', x, y + 1, 1, 1); }
    if (f) R(g, '#ffffff', 6 + v, 6, 1, 1);
  });
  // 供台：巢下一塊平石，上面一只陶碗
  defObj(O.SW3_ALTAR, 16, 16, 2, 1, (g, v) => {
    shadow(g, 1, 13, 14); R(g, OUT, 1, 7, 14, 7); R(g, '#a8a49a', 2, 8, 12, 5); R(g, '#c8c4ba', 2, 8, 12, 1);
    R(g, OUT, 5, 3, 6, 5); R(g, '#8a5a3a', 6, 4, 4, 3); R(g, '#a87a4a', 6, 4, 4, 1); if (v) { R(g, '#e8b840', 6, 3, 4, 1); R(g, '#f8d870', 7, 3, 1, 1); }
  });
  // 三危鴉樁：一棵枯樹，枝杈上一間小木屋（觀察用），繩梯垂下來；鴉停在枝上
  defObj(O.SW3_POST, 40, 56, 1, 2, (g, v, f) => {
    R(g, 'rgba(30,30,50,.3)', 10, 52, 22, 4);
    R(g, OUT, 17, 18, 7, 36); R(g, '#3a3030', 18, 18, 5, 35); R(g, '#4e4242', 18, 18, 2, 35);
    for (const [x0, y0, dx] of [[20, 26, -1], [21, 22, 1], [20, 34, 1]]) for (let i = 0; i < 12; i++) { R(g, OUT, x0 + dx * i - 1, y0 - (i >> 1) - 1, 3, 3); R(g, '#3a3030', x0 + dx * i, y0 - (i >> 1), 1, 1); }
    R(g, OUT, 8, 4, 26, 16); R(g, '#3e3226', 9, 5, 24, 14); for (let y = 6; y < 18; y += 3) R(g, '#2e241a', 9, y, 24, 1); R(g, '#5a4a36', 9, 5, 24, 1);
    R(g, OUT, 6, 2, 30, 4); R(g, '#2a2420', 7, 3, 28, 2); R(g, '#eef2f6', 7, 2, 28, 1);
    R(g, OUT, 22, 9, 6, 5); R(g, '#1a1418', 23, 10, 4, 3); R(g, '#e8c870', 24, 11, 1, 1);   // 觀察窗：裡面有人
    for (let y = 20; y < 50; y += 3) { R(g, '#c8b890', 13, y, 1, 2); R(g, '#c8b890', 16, y, 1, 2); R(g, '#a89870', 13, y + 1, 4, 1); }
    crow(g, 3 + f, 15, f); crow(g, 31, 19 - f, 1 - f); crow(g, 26, 31, f);
  });
  OBJSPR[O.SW3_POST].ox = -12;
  // 岩縫：沒開的時候就是一塊崖壁（細看有一道縫）；開了是一道黑口子，裡面透出一點光
  defObj(O.SW3_CRACK, 16, 26, 2, 1, (g, v) => {
    blob(g, 8, 16, 8.5, 10, 4344, ['#4a4e58', '#666a76', '#868a96', '#a8acb6']); R(g, '#eef2f6', 3, 6, 6, 1);
    if (!v) { for (let y = 9; y < 24; y++) R(g, '#3a3e48', 7 + ((y >> 2) % 2), y, 1, 1); return; }
    for (let y = 7; y < 26; y++) { const w = 2 + Math.round(Math.sin((y - 7) / 19 * Math.PI) * 2.5); R(g, OUT, 8 - w - 1, y, w * 2 + 2, 1); R(g, '#100c14', 8 - w, y, w * 2, 1); }
    R(g, 'rgba(200,180,120,.35)', 7, 18, 2, 6);
  });
  // 鴉架：兩根柱一排橫桿，蹲著三隻鴉（兩格：換頭）
  defObj(O.SW3_ROOST, 16, 24, 2, 2, (g, v, f) => {
    shadow(g, 0, 21, 16); for (const x of [1, 13]) { R(g, OUT, x, 6, 2, 15); R(g, wood[1], x, 7, 1, 13); }
    for (const y of [7, 14]) { R(g, OUT, 0, y, 16, 2); R(g, wood[2], 0, y, 16, 1); }
    crow(g, 2, 4, f); crow(g, 9, 4 + v, 1 - f); if (!v) crow(g, 6, 11, f); R(g, '#e8e4dc', 4, 20, 1, 1); R(g, '#e8e4dc', 10, 21, 1, 1);
  });
  // 卷宗架：一格一格的木架，插滿竹筒，筒口封著黑蠟
  defObj(O.SW3_SCROLLS, 16, 26, 2, 1, (g, v) => {
    shadow(g, 0, 23, 16); R(g, OUT, 0, 2, 16, 22); R(g, wood[1], 1, 3, 14, 20);
    for (let r = 0; r < 4; r++) { R(g, wood[3], 1, 3 + r * 5, 14, 1); for (let c = 0; c < 4; c++) { const x = 2 + c * 3, y = 4 + r * 5; if (h2(c + v * 5, r, 4355) < .15) continue; R(g, '#c8a868', x, y, 2, 4); R(g, '#a88848', x + 1, y, 1, 4); R(g, '#2a2228', x, y, 2, 1); } }
  });
  // 觀霧儀：石座上三道銅環套著一根窺管，旁邊一面銅鏡
  defObj(O.SW3_SCOPE, 16, 26, 1, 1, (g) => {
    shadow(g, 2, 23, 12); R(g, OUT, 4, 17, 8, 7); R(g, '#7a7884', 5, 18, 6, 5);
    for (const [rx, ry] of [[6, 6], [6, 3], [3, 6]]) for (let a = 0; a < 40; a++) { const t = a / 40 * Math.PI * 2; R(g, '#b8903a', Math.round(8 + Math.cos(t) * rx), Math.round(10 + Math.sin(t) * ry), 1, 1); }
    for (let i = 0; i < 9; i++) R(g, '#5a4a2a', 4 + i, 14 - i, 1, 1); R(g, '#e8c870', 12, 5, 2, 2);
  });
  // 望霧石：崖邊一塊平頂的大石，頂上刻著一圈方位，鑿了一道細槽對著霧
  defObj(O.SW3_LOOKOUT, 16, 18, 1, 1, (g) => {
    shadow(g, 1, 15, 14); blob(g, 8, 11, 7.5, 5.5, 4357, rock); R(g, OUT, 3, 6, 10, 5); R(g, '#d0d4dc', 4, 7, 8, 3);
    for (let a = 0; a < 8; a++) { const t = a / 8 * Math.PI * 2; R(g, '#5a5e6a', Math.round(8 + Math.cos(t) * 3.4), Math.round(8.5 + Math.sin(t) * 1.4), 1, 1); } R(g, '#b84a3a', 8, 8, 4, 1);
  });
  // 風鈴竿：竿頂一串骨片風鈴、一條黑布；布往哪飄由特效畫
  defObj(O.SW3_CHIME, 16, 32, 1, 1, (g) => { shadow(g, 5, 30, 6); R(g, OUT, 6, 2, 3, 29); R(g, '#7a6a56', 7, 3, 1, 27); R(g, OUT, 4, 2, 7, 2); R(g, '#d8d4c8', 5, 4, 1, 3); R(g, '#d8d4c8', 9, 4, 1, 4); });
  // 祖師龕：石壁上鑿的龕，坐著一個戴兜帽的石像，肩上一隻石鴉，獨眼
  defObj(O.SW3_FOUNDER, 16, 30, 1, 1, (g) => {
    R(g, 'rgba(30,30,50,.3)', 1, 27, 14, 3); R(g, OUT, 0, 0, 16, 28); R(g, '#4a4852', 1, 1, 14, 26); R(g, '#24222a', 3, 3, 10, 22);
    R(g, OUT, 4, 12, 8, 12); R(g, '#7a7884', 5, 13, 6, 10); R(g, OUT, 5, 6, 6, 7); R(g, '#8a8894', 6, 7, 4, 5); R(g, '#6a6874', 5, 6, 6, 2); R(g, '#24222a', 6, 9, 1, 1); R(g, '#3a3842', 8, 9, 2, 1);
    R(g, OUT, 10, 10, 4, 3); R(g, '#5a5864', 11, 10, 2, 2); R(g, '#a89a6a', 14, 11, 1, 1); R(g, '#3a2a20', 4, 25, 8, 2); R(g, '#e8c870', 7, 24, 2, 1);
  });
  // 停鴉的枯樹：兩三根枯枝，枝上蹲著鴉
  defObj(O.SW3_CROWTREE, 20, 32, 2, 2, (g, v, f) => {
    shadow(g, 4, 29, 12); R(g, OUT, 8, 10, 4, 20); R(g, '#3a3434', 9, 10, 2, 19);
    for (const [x0, y0, dx] of [[10, 16, -1], [10, 12, 1], [10, 20, 1]]) for (let i = 0; i < 7; i++) { R(g, OUT, x0 + dx * i - 1, y0 - (i >> 1) - 1, 3, 3); R(g, '#3a3434', x0 + dx * i, y0 - (i >> 1), 1, 1); }
    crow(g, 2, 9, f); crow(g, 14, 5 + v, 1 - f); if (v) crow(g, 14, 14, f);
  });
  // 鴉塚：無字的石頭
  defObj(O.SW3_TOMB, 16, 16, 1, 1, (g) => { shadow(g, 3, 13, 10); R(g, OUT, 4, 3, 8, 11); R(g, '#6a6874', 5, 4, 6, 9); R(g, '#8a8894', 5, 4, 2, 9); R(g, OUT, 8, 11, 3, 2); R(g, '#24202c', 8, 11, 3, 1); });
  // 採集點：雪茶（雪線上的矮叢，葉子厚、帶白絨）、崖蜜（岩縫底下掛著黑褐的蜂巢）
  defObj(O.GN_SW3_TEA, 16, 14, 2, 1, (g, v) => { shadow(g, 2, 11, 12); blob(g, 8, 8, 6.5, 4.5, 4360 + v, ['#1e3a2a', '#2e5a3a', '#467a4e', '#6a9a66']); if (v % 2) return; for (const [x, y] of [[4, 6], [8, 4], [11, 7], [6, 9]]) { R(g, '#e8f0e8', x, y, 2, 1); R(g, '#a8d0a0', x, y + 1, 1, 1); } });
  defObj(O.GN_SW3_HONEY, 16, 20, 2, 1, (g, v) => { shadow(g, 1, 17, 14); blob(g, 8, 10, 7.5, 8, 4362, rock); if (v % 2) return; R(g, OUT, 4, 12, 8, 7); R(g, '#6a3e14', 5, 13, 6, 5); for (let i = 0; i < 3; i++) R(g, '#a8641e', 5 + i * 2, 14 + (i % 2), 1, 2); R(g, '#e8a838', 7, 17, 1, 2); });
}
{ const BR0 = buildRoadSprites; buildRoadSprites = function () { BR0(); buildSanweiSprites(); }; }

/* ---------- 三種異獸（16×16，朝右）：鴟、披蓑獸、雪豹 ---------- */
const SW3_SPR = {
  // 鴟：一首而三身，其狀如䳂——一個頭，底下疊著三個身子、三副爪
  chi: [[
    '................',
    '..........ooo...',
    '.........obbbo..',
    '........obebbyo.',
    '........obbbbyy.',
    '....ooo.obbbo...',
    '...obbboobbbo...',
    '..obBbbbbbbbbo..',
    '.obBbobBbobBbo..',
    '.obbbbobbbbobbo.',
    'oobbbboobbbboboo',
    '.oBBo..oBBo..oBo',
    '..yo....yo...yo.',
    '.y.y...y.y..y.y.',
    '................',
    '................'], [
    '..........ooo...',
    '.o.......obbbo..',
    'obo.....obebbyo.',
    'obbo....obbbbyy.',
    '.obboo..obbbo...',
    '..obbbooobbbo...',
    '...obBbbbbbbbo..',
    '..obBbobBbobBbo.',
    '..obbbbobbbbobbo',
    '.oobbbboobbbbobo',
    '..oBBo..oBBo..o.',
    '...yo....yo..yo.',
    '..y.y...y.y.y.y.',
    '................',
    '................',
    '................']],
  // 披蓑獸：其狀如牛，白身四角，其毫如披蓑
  ao: [[
    '................',
    '.m...m..........',
    '.mm.mm..........',
    '..mmmmmm........',
    '.ommmmmmo.......',
    'owwwwwwwwoooo...',
    'owewwwwwfffffo..',
    'ovwwwwwfffffffo.',
    '.owwwfFfFfFfFfo.',
    '..offFfFfFfFfFfo',
    '..oFfFfFfFfFfFo.',
    '..ofFfFfFfFfFfo.',
    '...ofo.ofo.ofo..',
    '...oko.oko.oko..',
    '................',
    '................'], [
    '................',
    '..m...m.........',
    '..mm.mm.........',
    '...mmmmmm.......',
    '..ommmmmmo......',
    '.owwwwwwwwoooo..',
    '.owewwwwwfffffo.',
    '.ovwwwwwfffffffo',
    '..owwwfFfFfFfFfo',
    '..offFfFfFfFfFfo',
    '..oFfFfFfFfFfFo.',
    '..ofFfFfFfFfFfo.',
    '..ofo..ofo.ofo..',
    '..oko..oko..oko.',
    '................',
    '................']],
  // 雪豹：灰白，黑色的環斑，尾巴又粗又長
  bao: [[
    '................',
    '................',
    '...........oo.o.',
    '..........owwow.',
    '.........owewwwo',
    '..o......owwwkwo',
    '.ogo.....owwwwo.',
    '.ogo..ooowgwwo..',
    '..ogooggwgwggo..',
    '...owgwgggwgwgo.',
    '....ogwgwgwggwo.',
    '....owwwwwwwwwo.',
    '.....owo..owo...',
    '.....oo...oo....',
    '................',
    '................'], [
    '................',
    '................',
    '...........oo.o.',
    '..........owwow.',
    '..o......owewwwo',
    '.ogo.....owwwkwo',
    '.ogo.....owwwwo.',
    '..ogo.ooowgwwo..',
    '...ogoggwgwggo..',
    '...owgwgggwgwgo.',
    '....ogwgwgwggwo.',
    '....owwwwwwwwwo.',
    '....owo...owo...',
    '....oo.....oo...',
    '................',
    '................']]
};
const SW3_PAL = {
  chi: { o: OUT, b: '#2e2a36', B: '#1a1820', e: '#e8c040', y: '#c8a040' },
  ao: { o: OUT, m: '#e8e0cc', w: '#f0eee6', e: '#3a1a1a', v: '#c86a6a', f: '#c8bc98', F: '#9a8e6a', k: '#3a3430' },
  bao: { o: OUT, w: '#d8dce2', g: '#5a5e6a', e: '#7ac0a0', k: '#3a3a42' }
};
const SW3_SPRC = {};
function sw3Sprite(id, now) {
  const fs = SW3_SPR[id], f = fs.length > 1 ? ((now / 400) | 0) % fs.length : 0, key = id + f;
  if (!SW3_SPRC[key]) { const [c, g] = mkc(16, 16); PX(g, fs[f].map(r => r.padEnd(16, '.').slice(0, 16)), SW3_PAL[id], 0, 0); SW3_SPRC[key] = c; }
  return SW3_SPRC[key];
}
{ const CS0 = charSprite; charSprite = function (look, back) { return look && look.sw3 ? sw3Sprite(look.sw3, performance.now()) : CS0(look, back); }; }

// 肩上的鴉（鴉首）、臂上一束黑羽（鴉衛）
CH_ARM.sw3crow = (g) => { R(g, OUT, 0, 7, 5, 4); R(g, '#24202c', 1, 8, 3, 2); R(g, OUT, -1, 6, 3, 3); R(g, '#24202c', 0, 7, 1, 1); R(g, '#e0b040', -2, 7, 1, 1); R(g, '#3a3446', 3, 8, 1, 1); };
CH_ARM.sw3feather = (g) => { R(g, OUT, 1, 10, 3, 5); R(g, '#24202c', 2, 11, 1, 3); R(g, '#4a3a5e', 2, 11, 1, 1); };

/* ---------- 物品圖示（16×16） ---------- */
const SW3_IC = {
  sw3_feather(g) { for (let i = 0; i < 12; i++) { R(g, OUT, 2 + i - 1, 13 - i - 1, 3, 3); } for (let i = 0; i < 12; i++) { R(g, i > 9 ? '#5a4a7a' : '#24202c', 2 + i, 13 - i, 1, 1); R(g, '#3a3446', 3 + i, 13 - i, 1, 1); } R(g, '#a8a4b0', 1, 14, 2, 1); },
  sw3_ink(g) { R(g, OUT, 6, 1, 4, 3); R(g, '#3a2a1e', 7, 1, 2, 2); R(g, OUT, 3, 3, 10, 12); R(g, '#c8d0d8', 4, 4, 8, 10); R(g, '#d8dce4', 4, 8, 8, 6); R(g, '#f0f4f8', 5, 5, 1, 3); R(g, '#b8c0cc', 10, 9, 1, 4); },
  sw3_tea(g) { R(g, OUT, 2, 5, 12, 10); R(g, '#c8c0a8', 3, 6, 10, 8); R(g, '#a89878', 3, 12, 10, 2); R(g, '#7a9a6a', 4, 7, 8, 4); R(g, '#a8c8a0', 5, 8, 3, 1); R(g, '#e8f0e8', 9, 7, 2, 1); R(g, OUT, 5, 2, 6, 3); R(g, '#8a7a5a', 6, 3, 4, 1); },
  sw3_whistle(g) { for (let i = 0; i < 10; i++) { R(g, OUT, 3 + i - 1, 11 - (i >> 1) - 1, 3, 4); } for (let i = 0; i < 10; i++) R(g, i < 2 ? '#a89a7a' : '#e8e0cc', 3 + i, 11 - (i >> 1), 1, 2); for (const x of [7, 10]) R(g, OUT, x, 9 - (x - 3 >> 1) + 1, 1, 1); R(g, '#3a2a1e', 1, 12, 3, 1); for (const [x, y] of [[13, 3], [14, 5], [12, 1]]) R(g, '#9ad8f0', x, y, 1, 1); },
  sw3_honey(g) { R(g, OUT, 3, 4, 10, 11); R(g, '#c8781e', 4, 5, 8, 9); R(g, '#e8a838', 4, 5, 8, 3); R(g, '#f8d070', 5, 6, 2, 2); R(g, OUT, 4, 1, 8, 4); R(g, '#e8e0cc', 5, 2, 6, 2); R(g, '#a85a1a', 9, 10, 2, 3); },
  sw3_cake(g) { blob(g, 8, 9, 6.5, 4.5, 4370, ['#8a5a2a', '#b8803e', '#d8a858', '#ecc880']); R(g, '#c8781e', 5, 7, 6, 2); R(g, '#f0b040', 6, 7, 3, 1); R(g, '#f4f0e6', 4, 11, 2, 1); R(g, '#f4f0e6', 10, 10, 2, 1); },
  sw3_pelt(g) { blob(g, 8, 8, 7, 6, 4371, ['#8a8e98', '#b8bcc4', '#d4d8de', '#e8ecf0']); for (const [x, y] of [[4, 5], [9, 4], [6, 9], [11, 8], [8, 12]]) { R(g, '#3a3e48', x, y, 2, 1); R(g, '#3a3e48', x, y + 1, 1, 1); R(g, '#3a3e48', x + 2, y + 1, 1, 1); } R(g, OUT, 13, 12, 3, 2); },
  sw3_cloak(g) { R(g, OUT, 3, 1, 10, 14); R(g, '#24202c', 4, 2, 8, 12); R(g, '#3a3446', 4, 2, 2, 12); R(g, '#4a3a5e', 7, 2, 2, 3); for (let y = 5; y < 14; y += 2) for (let x = 4; x < 12; x += 3) R(g, '#121016', x + (y >> 1) % 2, y, 2, 1); R(g, '#a89a6a', 7, 4, 2, 1); },
  sw3_raven(g) { R(g, OUT, 2, 5, 10, 7); R(g, '#24202c', 3, 6, 8, 5); R(g, '#3a3446', 4, 7, 4, 2); R(g, OUT, 9, 2, 5, 5); R(g, '#24202c', 10, 3, 3, 3); R(g, '#e8c040', 11, 4, 1, 1); R(g, '#c8a040', 14, 4, 2, 1); R(g, OUT, 0, 7, 3, 3); R(g, '#1a1820', 1, 8, 2, 1); R(g, '#c8a040', 5, 12, 1, 3); R(g, '#c8a040', 8, 12, 1, 3); R(g, '#e8e0cc', 5, 13, 1, 1); },
  sw3_badge(g) { R(g, OUT, 3, 1, 10, 14); R(g, '#3a2e22', 4, 2, 8, 12); R(g, '#5a4a36', 4, 2, 8, 1); R(g, OUT, 5, 5, 6, 5); R(g, '#24202c', 6, 6, 4, 3); R(g, '#e8c040', 9, 6, 1, 1); R(g, '#a89a6a', 7, 11, 2, 2); R(g, '#c8b890', 7, 0, 2, 2); },
  sw3_vial(g) { R(g, OUT, 6, 1, 4, 3); R(g, '#5a2a2a', 7, 1, 2, 2); R(g, OUT, 4, 3, 8, 11); R(g, '#c8b0b0', 5, 4, 6, 9); R(g, '#a82a2e', 5, 11, 6, 2); R(g, '#e8d8d8', 6, 5, 1, 4); R(g, '#8a1a1e', 6, 12, 2, 1); },
  sw3_token(g) { R(g, OUT, 4, 1, 8, 14); R(g, '#8a6a44', 5, 2, 6, 12); R(g, '#a8844e', 5, 2, 1, 12); for (const [x, y, l] of [[6, 3, 4], [9, 5, 5], [7, 8, 5], [6, 10, 3]]) for (let i = 0; i < l; i++) R(g, '#2a1a14', x + (i % 2), y + i, 1, 1); R(g, '#c8282e', 5, 2, 6, 1); }
};
{ const I0 = itemIcon16, QC = new Map(); itemIcon16 = function (id) {
  const ic = ITEMS[id] && ITEMS[id].ic; if (!ic || !SW3_IC[ic]) return I0(id);
  if (!QC.has(ic)) { const [c, g] = mkc(16, 16); SW3_IC[ic](g); QC.set(ic, c); }
  return QC.get(ic);
}; }

/* ---------- 畫面特效 ---------- */
// 祖地的鴉：每一處停鴉的地方記被驚飛的時刻（不存檔；離開一陣子會飛回來）
const SW3_SCARE = {};
function sanweiFx(now, x0, y0, x1, y1, na, post) {
  if (!post) {   // 紅雲海：一團一團的紅雲往東流；深谷裡的霧往上翻
    for (let i = 0; i < 70; i++) {
      const T = 70000 + h2(i, 1, 4380) * 50000, u = ((now + h2(i, 2, 4380) * T) % T) / T, tx = -6 + u * (MW + 12), ty = h2(i, 3, 4380) * MH;
      if (tx < x0 - 3 || tx > x1 + 3 || ty < y0 - 3 || ty > y1 + 3) continue;
      const gg = GR[K(clamp(tx | 0, 0, MW - 1), clamp(ty | 0, 0, MH - 1))]; if (gg !== G.SW3_SEA && gg !== G.SW3_CHASM) continue;
      const sx = tx * 16 - camx, sy = ty * 16 - camy, r = 16 + h2(i, 4, 4380) * 30, gr = vg.createRadialGradient(sx, sy, 0, sx, sy, r);
      gr.addColorStop(0, gg === G.SW3_SEA ? `rgba(240,140,120,${.42 - na * .2})` : `rgba(200,80,80,${.35 - na * .15})`); gr.addColorStop(1, 'rgba(240,140,120,0)'); vg.fillStyle = gr; vg.fillRect(sx - r, sy - r, r * 2, r * 2);
    }
    return;
  }
  const gale = typeof sw3Gale === 'function' && sw3Gale();
  // 天很藍、很亮：白天整張圖淡淡提亮
  if (na < .5) { vg.fillStyle = `rgba(200,220,255,${.07 * (1 - na * 2)})`; vg.fillRect(0, 0, VW, VH); }
  // 夜裡紅雲海微微發光
  if (na > .2) { vg.globalCompositeOperation = 'lighter'; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (GR[K(x, y)] === G.SW3_SEA && h2(x, y, 4381) < .12) { const sx = x * 16 + 8 - camx, sy = y * 16 + 8 - camy, gr = vg.createRadialGradient(sx, sy, 0, sx, sy, 22); gr.addColorStop(0, `rgba(180,50,40,${.22 * na})`); gr.addColorStop(1, 'rgba(180,50,40,0)'); vg.fillStyle = gr; vg.fillRect(sx - 22, sy - 22, 44, 44); } vg.globalCompositeOperation = 'source-over'; }
  // 三青鳥：大、青色，繞著中峰飛；偶爾落回巢上
  const pk = SW3_PEAKS[1];
  for (let i = 0; i < 3; i++) {
    const per = 26000 + i * 4000, ph = ((now + i * 9000) % per) / per, land = ((now / 60000 + i * .31) % 1) < .18;
    let bx, by; if (land) { bx = (pk.cx - 1 + i) * 16 + 8; by = 22.6 * 16; } else { const a = ph * Math.PI * 2 + i * 2.1; bx = (pk.cx + .5 + Math.cos(a) * (9 + i * 3)) * 16; by = (12 + Math.sin(a) * (5 + i)) * 16; }
    const sx = bx - camx, sy = by - camy; if (sx < -30 || sx > VW + 30 || sy < -30 || sy > VH + 30) continue;
    const flap = land ? 0 : Math.sin(now / 260 + i) > 0 ? 1 : 0, dir = land ? 1 : Math.sin(ph * Math.PI * 2 + i * 2.1) < 0 ? 1 : -1;
    if (!land) { vg.fillStyle = 'rgba(20,30,50,.18)'; vg.fillRect(sx - 8, sy + 26, 16, 3); }
    R(vg, OUT, sx - 4, sy - 2, 9, 5); R(vg, '#3ab0c8', sx - 3, sy - 1, 7, 3); R(vg, '#8ae0ee', sx - 2, sy - 1, 2, 1);
    R(vg, OUT, sx + dir * 4 - 1, sy - 4, 4, 4); R(vg, '#3ab0c8', sx + dir * 4, sy - 3, 2, 2); R(vg, '#e8c040', sx + dir * 7, sy - 2, 2, 1);
    for (let k = 0; k < 9; k++) { const wy = flap ? -2 - (k >> 1) : 1 + (k >> 2); R(vg, '#2a8aa8', sx - dir * 2 - 4 + k, sy + wy, 1, 1); R(vg, '#2a8aa8', sx - dir * 2 - 4 + k, sy - wy - 2, 1, 1); }
    R(vg, '#5ac8d8', sx - dir * 7, sy, 3, 1); R(vg, '#5ac8d8', sx - dir * 9, sy + 1, 3, 1);
  }
  // 祖地的鴉：停鴉的地方附近你一走近（兩格內）就驚飛，十秒後才回來
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const o = OB[K(x, y)]; if (o !== O.SW3_ROOST && o !== O.SW3_CROWTREE && o !== O.SW3_POST) continue;
    const k = K(x, y); if (Math.abs(P.x - x) + Math.abs(P.y - y) <= 2 && !(SW3_SCARE[k] > now - 10000)) SW3_SCARE[k] = now;
    const t = now - (SW3_SCARE[k] || -99999); if (t > 2500) continue;
    for (let i = 0; i < 6; i++) { const a = h2(k, i, 4382) * Math.PI - Math.PI, sp = .05 + h2(k, i + 9, 4382) * .05, sx = x * 16 + 8 - camx + Math.cos(a) * t * sp, sy = y * 16 - 10 - camy - t * (.04 + h2(i, k, 4383) * .04); R(vg, OUT, sx - 2, sy, 5, 2); R(vg, '#24202c', sx - 1, sy, 3, 1); R(vg, OUT, sx - 3 + ((now / 90 | 0) % 2) * 6, sy - 2, 1, 2); }
  }
  // 風鈴竿：黑布往東扯（大風扯得直，平時垂著飄）
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (OB[K(x, y)] === O.SW3_CHIME) {
    const sx = x * 16 + 9 - camx, sy = y * 16 - 13 - camy, len = gale ? 12 : 6;
    for (let i = 0; i < len; i++) { const yy = sy + Math.round(Math.sin(now / (gale ? 60 : 200) + i * .9) * (gale ? 1 : 1 + i * .2)) + (gale ? 0 : Math.round(i * .7)); R(vg, OUT, sx + i, yy - 1, 1, 4); R(vg, '#24202c', sx + i, yy, 1, 2); }
  }
  // 大風：一陣一陣橫著掃過的雪
  if (gale) for (let i = 0; i < 90; i++) {
    const sp = .5 + h2(i, 5, 4384) * .5, x = ((h2(i, 6, 4384) * VW + now * sp) % (VW + 60)) - 30, y = (h2(i, 7, 4384) * VH + Math.sin(now / 700 + i) * 6) % VH;
    vg.fillStyle = `rgba(250,252,255,${.35 + h2(i, 8, 4384) * .4})`; vg.fillRect(x, y, 6 + sp * 10, 1);
  }
}
