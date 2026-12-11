'use strict';
/* V2-SB 甘淵與射日崖的畫：地（米白帶金的崖石、短草、雲海、深谷、石階、浴日潭、白石板、村裡的土；草四季照常變，崖石不變），
 * 物件（矮松、白樺、欄杆、落石、山壁、九日石柱、靶、風旗、射位樁、晾弓架、熬膠鍋、箭台、鵝、鵝欄、巨弓、日晷、羲和像、射日旗、浴日石階、鵰巢、
 * 茶爐、看不見的擋格（雲海、深谷、潭），採集點：箭竹、日晷石、野牛角），白牆（WALL_H 在這張圖換成白灰牆、木柱），
 * 四種敵人（瞿如、虎蛟、大鵰；山賊是人形，畫在 map 檔的 FOE_SPR）、物品圖示（16×16）、射日宗的徽記，
 * 畫面特效（雲海慢慢流、破曉整張圖偏金、浴日潭清晨冒金霧、夜裡潭面的微光）。
 * 物件編號 3300–3349；地 170–177（第 33 批分好的號段）。 */
Object.assign(G, { GY2_ROCK: 170, GY2_GRASS: 171, GY2_CLOUD: 172, GY2_CHASM: 173, GY2_STEP: 174, GY2_POOL: 175, GY2_PAVE: 176, GY2_SOIL: 177 });
Object.assign(GC, { [G.GY2_ROCK]: '#d8cdb0', [G.GY2_GRASS]: '#86a652', [G.GY2_CLOUD]: '#f2f4f8', [G.GY2_CHASM]: '#2e3442', [G.GY2_STEP]: '#cfc2a4', [G.GY2_POOL]: '#c8a85a', [G.GY2_PAVE]: '#ebe4d2', [G.GY2_SOIL]: '#b89a70' });
Object.assign(O, { GY2_PINE: 3300, GY2_BIRCH: 3301, GY2_RAIL: 3302, GY2_FALLEN: 3303, GY2_CLIFF: 3304, GY2_PILLAR: 3305, GY2_TARGET: 3306, GY2_FLAG: 3307,
  GY2_LANE: 3308, GY2_RACK: 3309, GY2_GLUE: 3310, GY2_FLETCH: 3311, GY2_GOOSE: 3312, GY2_PEN: 3313, GY2_BIGBOW: 3314, GY2_SUNDIAL: 3315, GY2_STATUE: 3316,
  GY2_BANNER: 3317, GY2_BATH: 3318, GY2_NEST: 3319, GY2_KETTLE: 3320, GY2_VOID: 3321, GN_GY2_BAMBOO: 3322, GN_GY2_SUN: 3323, GN_GY2_HORN: 3324 });
(function () {
  const d = (id, n, b, l, t, mini) => { ODEF[id] = { n, b: !!b, s: false, l: l || 0, t: t || '' }; if (mini) ODEF[id].mini = mini; };
  d(O.GY2_PINE, '矮松', 1, 0, '崖上的松長不高，枝子被風壓得往一邊倒。', '#3e5a3a');
  d(O.GY2_BIRCH, '白樺', 1, 0, '樹皮白得像紙，一圈一圈的黑眼。', '#d8d8cc');
  d(O.GY2_RAIL, '欄杆', 1, 0, '粗木欄杆，釘得很牢。底下是看不見底的深谷。', '#8a6a44');
  d(O.GY2_FALLEN, '落石', 1, 0, '山壁上滾下來的石頭。抬頭看看，上面還掛著幾塊。', '#a89a80');
  d(O.GY2_CLIFF, '山壁', 1, 0, '米白的岩壁，往上望不到頂。', '#b8aa88');
  d(O.GY2_PILLAR, '九日石柱', 1, 0, '', '#e0c860');
  d(O.GY2_TARGET, '靶', 1, 0, '', '#d84a3a');
  d(O.GY2_FLAG, '風旗', 1, 0, '', '#f0e8d0');
  d(O.GY2_LANE, '射位樁', 1, 0, '', '#c8a040');
  d(O.GY2_RACK, '晾弓架', 1, 0, '一排還沒上弦的弓胎掛著晾，弓臂貼著牛角，一股魚膠味。', '#9a7a4a');
  d(O.GY2_GLUE, '熬膠鍋', 1, 2, '大鍋裡熬著魚鰾，黏糊糊的，冒著腥氣。', '#8a6a3a');
  d(O.GY2_FLETCH, '箭台', 1, 0, '', '#a8844a');
  d(O.GY2_GOOSE, '白鵝', 1, 0, '', '#f4f0e6');
  d(O.GY2_PEN, '鵝欄', 1, 0, '竹片圍的鵝欄，高一點，防的是天上的東西。', '#a89a5a');
  d(O.GY2_BIGBOW, '巨弓', 1, 0, '', '#c8a040');
  d(O.GY2_SUNDIAL, '日晷', 1, 0, '', '#d8cca8');
  d(O.GY2_STATUE, '羲和像', 1, 0, '', '#e0b860');
  d(O.GY2_BANNER, '射日旗', 1, 0, '白底金邊的旗，一張拉滿的弓、一個被箭穿過的日輪。', '#f0e8d0');
  d(O.GY2_BATH, '浴日石階', 0, 0, '', '#e8c870');
  d(O.GY2_NEST, '鵰巢', 1, 0, '', '#6a4a2a');
  d(O.GY2_KETTLE, '茶爐', 1, 3, '紅泥小爐上坐一把銅壺，水一直是滾的。', '#c85a3a');
  d(O.GY2_VOID, '雲海', 1, 0, '');
  d(O.GN_GY2_BAMBOO, '箭竹', 1); d(O.GN_GY2_SUN, '日晷石', 1); d(O.GN_GY2_HORN, '野牛骨', 1);
})();
// 看不見的擋格：撞上去照底下的地說是什麼
Object.assign(ODEF[O.GY2_VOID], { use(x, y) { const g = GR[K(x, y)]; UI.info(g === G.GY2_CLOUD ? '雲海' : g === G.GY2_POOL ? '浴日潭' : '深谷', g === G.GY2_CLOUD ? '崖邊再過去就是雲。白茫茫一片，慢慢地流，底下什麼也看不見。' : g === G.GY2_POOL ? '潭水溫的，深得發黑。要泡，從石階那邊下去。' : '欄杆外是深谷，丟一顆石子下去，聽不到落地。'); },
  hint() { return { how: '撞上去', act: '看', t: '', st: '過不去', off: true }; } });

/* ---------- 地 ---------- */
const GY2C = {
  rock: ['#c4b48e', '#d2c4a0', '#ddd2b4', '#e8dfc4', '#f0e8d0'],
  grass: [['#6a8a40', '#7a9a4a', '#86a652', '#94b25c'], ['#527a32', '#5e8a3a', '#6a9642', '#78a24a'], ['#968a40', '#a89a4a', '#b8a654', '#c4b060'], ['#8e9084', '#a0a294', '#b2b4a6', '#c4c6ba']],
  cloud: ['#d4dae6', '#e2e6ee', '#eef0f4', '#f8f8fa'],
  chasm: ['#1a1e28', '#222836', '#2e3442', '#3a4050'],
  pave: ['#d8cfb8', '#e4dcc8', '#ece6d6'], soil: ['#a88a62', '#b89a70', '#c4a67a'],
  pool: ['#2e5a5e', '#3e6e6e', '#527e78', '#6a9a90']
};
const gy2Own = (t) => t >= G.GY2_ROCK && t <= G.GY2_SOIL;
function ganyuanGround(g) {
  const W = MW * 16, H = MH * 16, img = g.getImageData(0, 0, W, H), dd = img.data, cache = {};
  const col = (h) => cache[h] || (cache[h] = rgb(h));
  const gr = GY2C.grass[SEASON] || GY2C.grass[0], winter = SEASON === 3;
  const hard = (t) => t === G.GY2_CLOUD || t === G.GY2_CHASM || t === G.GY2_POOL || t === G.GY2_STEP || t === G.GY2_PAVE;
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
    const t0 = GR[K(px >> 4, py >> 4)]; if (!gy2Own(t0)) continue;
    // 軟的地（石、草、土）之間交界抖一抖；雲、谷、潭、石階、石板邊緣是直的
    let t = t0;
    if (!hard(t0)) { const jx = Math.round((vnoise(px / 8, py / 8, 3301) - .5) * 10), jy = Math.round((vnoise(px / 8, py / 8, 3302) - .5) * 10), tq = GR[K(clamp((px + jx) >> 4, 0, MW - 1), clamp((py + jy) >> 4, 0, MH - 1))]; if (gy2Own(tq) && !hard(tq)) t = tq; }
    const o = (py * W + px) * 4, X = px / 16, Y = py / 16, n = vnoise(X / 1.4, Y / 1.4, 3303) * .6 + h2(px, py, 3304) * .4;
    let c;
    if (t === G.GY2_ROCK) {   // 崖石：米白、一層一層的橫紋，偶爾一點金
      const band = vnoise(X * .7, Y * 3.2, 3305); c = GY2C.rock[n < .25 ? 0 : n < .5 ? 1 : n < .75 ? 2 : n < .92 ? 3 : 4];
      if (band > .66 && band < .7) c = '#b0a07c'; if (h2(px, py, 3306) > .994) c = '#e8c870';
    } else if (t === G.GY2_GRASS) {
      c = gr[n < .3 ? 0 : n < .55 ? 1 : n < .8 ? 2 : 3];
      if (vnoise(X * 2, Y * 2, 3307) > .74) c = GY2C.rock[1];   // 草間露出的石頭
      if (winter && h2(px, py, 3308) > .82) c = '#e4e8ec';
    } else if (t === G.GY2_CLOUD) {   // 雲海：白，一團一團的陰影
      const v = vnoise(X / 2.2, Y / 1.4, 3309) * .7 + vnoise(X / .8, Y / .6, 3310) * .3; c = GY2C.cloud[v < .35 ? 0 : v < .55 ? 1 : v < .78 ? 2 : 3];
    } else if (t === G.GY2_CHASM) {   // 深谷：越往裡越暗，偶爾一縷霧
      const v = vnoise(X / 1.5, Y / 2, 3311); c = GY2C.chasm[v < .3 ? 0 : v < .55 ? 1 : v < .8 ? 2 : 3]; if (vnoise(X * 1.5, Y / 3, 3312) > .8) c = '#4a5262';
    } else if (t === G.GY2_STEP) {   // 石階：橫的長條，一階一道影
      const ly = py % 6; c = ly === 5 ? '#8a7e64' : ly === 0 ? '#ece2c8' : GY2C.rock[1 + ((h2(px >> 3, py / 6 | 0, 3313) * 3) | 0)];
    } else if (t === G.GY2_POOL) {   // 浴日潭：深綠的溫水，水紋帶金
      const v = vnoise(X / 1.2, Y / 1.2, 3314); c = GY2C.pool[v < .3 ? 0 : v < .55 ? 1 : v < .8 ? 2 : 3];
      if (Math.sin(px / 3 + Math.sin(py / 5) * 2) > .93) c = '#d8b860';
    } else if (t === G.GY2_PAVE) {   // 白石板：方的，縫細
      const lx = px % 16, ly = py % 12; c = lx === 0 || ly === 0 ? '#b4a88c' : GY2C.pave[(h2(px >> 4, py / 12 | 0, 3315) * 3) | 0]; if (lx === 1 || ly === 1) c = shade(c, 1.04);
    } else {   // 村裡的土：踩實的黃土，有車轍
      c = GY2C.soil[n < .35 ? 0 : n < .7 ? 1 : 2]; if (h2(px >> 1, py >> 1, 3316) > .96) c = '#8a7050';
    }
    const q = col(c); dd[o] = q[0]; dd[o + 1] = q[1]; dd[o + 2] = q[2]; dd[o + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  // 崖邊（石、草貼著雲或谷）：一道暗線加一排亮邊，看得出是斷崖
  for (let ty = 0; ty < MH; ty++) for (let tx = 0; tx < MW; tx++) {
    const t = GR[K(tx, ty)]; if (t !== G.GY2_CLOUD && t !== G.GY2_CHASM) continue;
    const px = tx * 16, py = ty * 16, land = (x, y) => inb(x, y) && gy2Own(GR[K(x, y)]) && GR[K(x, y)] !== G.GY2_CLOUD && GR[K(x, y)] !== G.GY2_CHASM && GR[K(x, y)] !== G.GY2_POOL;
    if (land(tx - 1, ty)) { R(g, '#8a7a5a', px, py, 2, 16); R(g, t === G.GY2_CHASM ? '#3a3e48' : '#c8ccd8', px + 2, py, 2, 16); }
    if (land(tx, ty - 1)) { R(g, '#8a7a5a', px, py, 16, 3); R(g, t === G.GY2_CHASM ? '#4a4e58' : '#cdd2dc', px, py + 3, 16, 3); }
    if (land(tx + 1, ty)) R(g, '#8a7a5a', px + 14, py, 2, 16);
    if (land(tx, ty + 1)) R(g, '#ece4cc', px, py + 14, 16, 2);
  }
  // 草地上幾簇小花（春夏）
  if (SEASON < 2) for (let ty = 0; ty < MH; ty++) for (let tx = 0; tx < MW; tx++) if (GR[K(tx, ty)] === G.GY2_GRASS && h2(tx, ty, 3317) < .08) { const x = tx * 16 + 3 + (h2(tx, ty, 3318) * 10 | 0), y = ty * 16 + 3 + (h2(tx, ty, 3319) * 10 | 0); R(g, '#f4e8a0', x, y, 1, 1); R(g, '#f4e8a0', x + 2, y + 1, 1, 1); R(g, '#e8f0f4', x + 1, y + 2, 1, 1); }
}

/* ---------- 白牆：WALL_H 在這張圖換成白灰牆、木柱（線條直、不掛東西） ---------- */
const GY2_WALL = { top: '#5a4a3a', top2: '#6e5c48', top3: '#3e3228', face: '#f4f0e4', face2: '#ddd6c4', beam: '#8a6a44', kind: 'tile', tile: '#7a7468' };
{ const dw = drawWall; drawWall = function (g, type, sx, sy, tx, ty, southWall, win) {
  if (CUR_MAP !== 'ganyuan' || (type !== O.WALL_H && type !== O.WIN_H)) return dw(g, type, sx, sy, tx, ty, southWall, win);
  const P0 = WALLPAL[O.WALL_H]; WALLPAL[O.WALL_H] = GY2_WALL;
  try { dw(g, type, sx, sy, tx, ty, southWall, win); } finally { WALLPAL[O.WALL_H] = P0; }
  if (southWall || type !== O.WALL_H) return;
  if (tx % 4 === 0) { R(g, '#8a6a44', sx + 7, sy - 2, 2, 14); R(g, '#a8844e', sx + 7, sy - 2, 1, 14); }   // 每四格一根木柱
}; }

/* ---------- 徽記：白底一張拉滿的弓、一個被箭穿過的日輪（16×16，聲望卡、旗、柱上都用這一張） ---------- */
const GY2_EMB = (function () {
  const rows = []; for (let y = 0; y < 16; y++) { let r = ''; for (let x = 0; x < 16; x++) {
    let ch = (x === 0 || y === 0 || x === 15 || y === 15) ? 'o' : (x === 1 || y === 1 || x === 14 || y === 14) ? 'g' : 'w';
    if (ch === 'w') {
      const ds = Math.hypot(x - 10.5, y - 7.5);
      if (ds < 2.2) ch = 'r'; else if (ds < 3.6) ch = 'g';
      const bx = 2 + Math.round(Math.abs(y - 7.5) * Math.abs(y - 7.5) / 9);   // 弓臂：往左拱
      if (y >= 2 && y <= 13 && x === bx) ch = 'b';
      const sx = 4 + Math.round((6.5 - Math.abs(y - 7.5)) * .45);   // 弓弦：拉到中間
      if (y >= 2 && y <= 13 && x === sx && ch === 'w') ch = 's';
      if ((y === 7 || y === 8) && x >= 5 && x <= 13 && ch !== 'b') ch = y === 7 ? 'a' : ch;   // 箭
      if (y === 7 && x === 14) ch = 'm';
    }
    r += ch; } rows.push(r); }
  rows[6] = rows[6].slice(0, 13) + 'm' + rows[6].slice(14); rows[8] = rows[8].slice(0, 13) + 'm' + rows[8].slice(14);   // 箭頭
  return [rows, { o: '#2a2418', g: '#d9b45a', w: '#f4f0e4', r: '#e86a2a', b: '#7a4a24', s: '#8a8a8a', a: '#5a3a1e', m: '#9aa0aa' }];
})();
function gy2Emblem(g, ox, oy, s) { const [rows, pal] = GY2_EMB; for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const c = pal[rows[y][x]]; if (c) R(g, c, ox + x * s, oy + y * s, s, s); } }

/* ---------- 物件 ---------- */
function buildGanyuanSprites() {
  const shadow = (g, x, y, w) => { R(g, 'rgba(40,30,10,.18)', x + 1, y, w - 2, 1); R(g, 'rgba(40,30,10,.24)', x, y + 1, w, 1); };
  const wood = ['#3e2a1a', '#5e4228', '#7a5a36', '#9a7a4a'], gold = '#d9b45a';
  const PINE = [['#1e3020', '#2a4228', '#3a5a34', '#4e7244'], ['#1e2e22', '#284030', '#36563c', '#4a6e4c'], ['#24321e', '#30462a', '#405e36', '#567644']];
  // 矮松：粗短的幹，樹冠被風壓成一邊倒的幾層
  defObj(O.GY2_PINE, 22, 26, 3, 1, (g, v) => {
    shadow(g, 3, 23, 16); R(g, OUT, 9, 14, 4, 11); R(g, '#5a4430', 10, 14, 2, 10); R(g, '#3a2c20', 11, 16, 1, 8);
    const C = SEASON === 3 ? PINE[v].map(c => shade(c, 1.05)) : PINE[v];
    blob(g, 12, 15, 9, 4, 3330 + v, C, 1); blob(g, 13, 10, 7.5, 3.5, 3333 + v, C, 1); blob(g, 14, 5.5, 5, 3, 3336 + v, C, 1);
    if (SEASON === 3) for (const [x, y, w] of [[6, 11, 6], [9, 6, 5], [11, 2, 4]]) { R(g, '#eef2f4', x + v, y, w, 1); R(g, '#d8e0e6', x + v + 1, y + 1, w - 2, 1); }
  });
  // 白樺：細高的白幹，黑眼；樹冠四季換色（秋黃、冬光禿）
  defObj(O.GY2_BIRCH, 18, 34, 2, 1, (g, v) => {
    shadow(g, 4, 31, 10); R(g, OUT, 7, 10, 4, 22); R(g, '#ece8dc', 8, 10, 2, 21); for (let y = 12; y < 30; y += 4) R(g, '#3a3430', 8 + ((y >> 2) % 2), y + v, 1 + ((y >> 3) % 2), 1);
    if (SEASON === 3) { for (const [x, y, dx] of [[9, 12, -1], [9, 9, 1], [9, 6, -1]]) for (let i = 0; i < 5; i++) R(g, '#6a5a4a', x + dx * i, y - (i >> 1), 1, 1); return; }
    const C = [['#2e5a26', '#3e7430', '#5a9440', '#7ab050'], ['#2e5a26', '#3e7430', '#5a9440', '#7ab050'], ['#8a6a18', '#b8901e', '#d8b030', '#f0d060'], null][SEASON] || ['#2e5a26', '#3e7430', '#5a9440', '#7ab050'];
    blob(g, 9, 9, 7, 8, 3340 + v, C, 1);
  });
  // 欄杆：兩根柱、兩道橫木（只有東西向的）
  defObj(O.GY2_RAIL, 16, 16, 1, 1, (g) => {
    for (const x of [1, 13]) { R(g, OUT, x, 3, 3, 13); R(g, wood[2], x + 1, 4, 1, 11); }
    for (const y of [5, 10]) { R(g, OUT, 0, y - 1, 16, 3); R(g, wood[3], 0, y, 16, 1); }
  });
  // 落石：兩種
  defObj(O.GY2_FALLEN, 16, 14, 2, 1, (g, v) => { shadow(g, 1, 11, 14); blob(g, 8, 8, v ? 6.5 : 5.5, v ? 4.5 : 5, 3345 + v, ['#7a6e58', '#a89a80', '#c8bca0', '#e0d6bc']); if (!v) blob(g, 12, 10, 3, 2.5, 3347, ['#7a6e58', '#a89a80', '#c8bca0', '#e0d6bc']); });
  // 山壁：一塊一塊往上疊的米白岩，三種
  defObj(O.GY2_CLIFF, 16, 26, 3, 1, (g, v) => {
    blob(g, 8, 16, 8.5, 10, 3350 + v, ['#8a7a5a', '#b4a482', '#d2c4a0', '#e8dec4']);
    for (let i = 0; i < 3; i++) R(g, '#8a7a5a', 2 + (h2(i, v, 3353) * 10 | 0), 10 + i * 5, 5, 1);
    if (v === 1) { R(g, '#4e7244', 3, 6, 3, 2); R(g, '#3a5a34', 4, 5, 1, 1); }
  });
  // 九日石柱：高三格的石柱，上下九個日輪，八個被箭穿過
  defObj(O.GY2_PILLAR, 16, 48, 1, 1, (g) => {
    R(g, 'rgba(40,30,10,.3)', 1, 44, 14, 3); R(g, OUT, 2, 40, 12, 7); R(g, '#a89a7c', 3, 41, 10, 5);
    R(g, OUT, 3, 2, 10, 39); R(g, '#e0d6bc', 4, 3, 8, 37); R(g, '#c8bca0', 10, 3, 2, 37); R(g, '#f2eada', 4, 3, 1, 37);
    R(g, OUT, 1, 0, 14, 4); R(g, '#c8bca0', 2, 1, 12, 2);
    for (let i = 0; i < 9; i++) { const y = 5 + i * 4; R(g, '#8a5a1e', 6, y, 4, 3); R(g, gold, 6, y, 3, 2); if (i < 8) R(g, '#3a2a1a', 4, y + 1, 8, 1); else R(g, '#f8e080', 7, y, 1, 1); }
  });
  OBJSPR[O.GY2_PILLAR].oy = 16 - 48;
  // 靶：草捆圓靶，紅心；近靶小架、中靶高架、遠靶立在崖上（大一點、架子長）
  defObj(O.GY2_TARGET, 16, 26, 3, 1, (g, v) => {
    shadow(g, 3, 23, 10); const y0 = [8, 5, 2][v];
    for (const x of [4, 11]) { R(g, OUT, x, y0 + 8, 2, 25 - y0 - 8); R(g, wood[1], x, y0 + 8, 1, 24 - y0 - 8); }
    for (let r = 6; r >= 0; r--) { const c = ['#e8dcc0', '#d84a3a', '#e8dcc0', '#d84a3a', '#e8dcc0', '#d84a3a', '#f8f0d8'][6 - r]; for (let y = -r; y <= r; y++) { const w = Math.round(Math.sqrt(r * r - y * y)); R(g, r === 6 ? OUT : c, 8 - w, y0 + 6 + y, w * 2, 1); } }
    R(g, gold, 7, y0 + 5, 2, 2);
  });
  // 風旗：細竿上一面長條旗（兩格擺動）；旗往哪邊飄由特效另外畫
  defObj(O.GY2_FLAG, 16, 32, 1, 2, (g, v, f) => {
    shadow(g, 5, 30, 5); R(g, OUT, 6, 2, 2, 29); R(g, '#c8b898', 6, 3, 1, 27);
  });
  // 射位樁：一根短樁，頂上漆金，地上一道白線
  defObj(O.GY2_LANE, 16, 18, 1, 1, (g) => {
    R(g, '#f4f0e4', 0, 15, 16, 2); R(g, OUT, 5, 4, 6, 12); R(g, wood[2], 6, 5, 4, 10); R(g, wood[3], 6, 5, 1, 10); R(g, gold, 6, 5, 4, 2); R(g, '#f8e080', 6, 5, 1, 1);
  });
  // 晾弓架：兩根柱一根橫桿，掛三張彎弓胎
  defObj(O.GY2_RACK, 16, 22, 2, 1, (g, v) => {
    shadow(g, 0, 19, 16); for (const x of [0, 14]) { R(g, OUT, x, 3, 2, 18); R(g, wood[1], x, 4, 1, 16); }
    R(g, OUT, 0, 2, 16, 3); R(g, wood[2], 0, 3, 16, 1);
    for (let i = 0; i < 3; i++) { const x = 3 + i * 4; for (let y = 0; y < 12; y++) { const dx = Math.round(Math.sin(y / 11 * Math.PI) * 2); R(g, OUT, x + dx - 1, 5 + y, 3, 1); R(g, (i + v) % 2 ? '#c8a070' : '#e0d0a0', x + dx, 5 + y, 1, 1); } }
  });
  // 熬膠鍋：三腳架下一團火，鍋裡黃濁（兩格：冒泡、冒氣）
  defObj(O.GY2_GLUE, 16, 22, 1, 2, (g, v, f) => {
    shadow(g, 1, 19, 14); R(g, OUT, 1, 4, 2, 17); R(g, OUT, 13, 4, 2, 17); R(g, OUT, 1, 3, 14, 2); R(g, wood[1], 2, 3, 12, 1);
    R(g, '#e05a2a', 5, 17, 6, 3); R(g, '#f0a040', 6 + f, 17, 3, 2);
    R(g, OUT, 3, 10, 10, 8); R(g, '#3a3632', 4, 11, 8, 6); R(g, '#c8a050', 4, 11, 8, 2); R(g, '#e8c870', 5 + f * 3, 11, 2, 1);
    R(g, 'rgba(230,230,220,.5)', 6 + f, 6, 2, 3); R(g, 'rgba(230,230,220,.35)', 8 - f, 3, 2, 3);
  });
  // 箭台：木桌上一捆箭桿、一盤鵝羽、一排箭鏃
  defObj(O.GY2_FLETCH, 16, 18, 1, 1, (g) => {
    shadow(g, 0, 15, 16); R(g, OUT, 0, 7, 16, 5); R(g, wood[2], 1, 8, 14, 3); R(g, wood[3], 1, 8, 14, 1);
    for (const x of [1, 13]) { R(g, OUT, x, 11, 2, 6); R(g, wood[1], x, 11, 1, 5); }
    for (let i = 0; i < 5; i++) R(g, '#d8c890', 2 + i, 3 + (i % 2), 1, 5); R(g, '#f4f0e6', 9, 5, 4, 2); R(g, '#d8d4c8', 10, 6, 3, 1); R(g, '#9aa0aa', 9, 8, 5, 1);
  });
  // 白鵝：兩種站姿，兩格（低頭、抬頭）
  defObj(O.GY2_GOOSE, 16, 16, 2, 2, (g, v, f) => {
    R(g, 'rgba(40,30,10,.2)', 3, 14, 10, 2);
    const hx = v ? 3 : 10, up = f ? 0 : 3;
    blob(g, 8, 10, 5, 3.5, 3360 + v, ['#b8b4a8', '#d8d4c8', '#f0ece2', '#ffffff']);
    R(g, OUT, hx, 3 + up, 3, 7 - up); R(g, '#f4f0e6', hx + 1, 4 + up, 1, 6 - up); R(g, OUT, hx - (v ? 1 : -1), 3 + up, 3, 3); R(g, '#f4f0e6', hx + (v ? 0 : 1), 4 + up, 1, 1);
    R(g, '#e8902a', v ? hx - 2 : hx + 3, 4 + up, 2, 1); R(g, OUT, hx + 1, 4 + up, 1, 1);
    R(g, '#e8902a', 6, 13, 1, 2); R(g, '#e8902a', 9, 13, 1, 2);
  });
  // 鵝欄：竹片
  defObj(O.GY2_PEN, 16, 16, 1, 1, (g) => { R(g, 'rgba(40,30,10,.2)', 0, 14, 16, 2); for (let x = 0; x < 16; x += 3) { R(g, OUT, x, 2, 3, 13); R(g, '#c8b870', x + 1, 3, 1, 11); } for (const y of [5, 11]) { R(g, OUT, 0, y - 1, 16, 3); R(g, '#9a8a50', 0, y, 16, 1); } });
  // 巨弓：寬三格，供在木架上的一張大弓（弓背金漆）
  defObj(O.GY2_BIGBOW, 48, 34, 1, 1, (g) => {
    R(g, 'rgba(40,30,10,.3)', 2, 31, 44, 3); R(g, OUT, 2, 24, 44, 8); R(g, wood[1], 3, 25, 42, 6); R(g, wood[2], 3, 25, 42, 1);
    for (let x = 0; x < 44; x++) { const y = Math.round(18 - Math.sin(x / 43 * Math.PI) * 16); R(g, OUT, 2 + x, y - 1, 1, 4); R(g, x % 7 < 2 ? '#8a5a1e' : gold, 2 + x, y, 1, 2); }
    R(g, '#c8c4b8', 2, 18, 44, 1); R(g, OUT, 21, 22, 6, 4); R(g, '#c83a2a', 22, 23, 4, 2);
  });
  OBJSPR[O.GY2_BIGBOW].ox = -16;
  // 日晷：石座上一片圓盤，一根斜針
  defObj(O.GY2_SUNDIAL, 16, 20, 1, 1, (g) => {
    shadow(g, 2, 17, 12); R(g, OUT, 4, 10, 8, 8); R(g, '#c8bca0', 5, 11, 6, 6);
    blob(g, 8, 8, 7, 4, 3365, ['#a89a7c', '#cfc4a8', '#e8dfc4', '#f8f0dc']); for (let i = 0; i < 6; i++) R(g, '#6a5a40', 2 + i * 2.4 | 0, 8 - Math.round(Math.sin(i / 5 * Math.PI) * 2.5), 1, 1);
    R(g, OUT, 7, 2, 2, 7); R(g, gold, 8, 3, 1, 5);
  });
  // 羲和像：駕車的女神，手捧日輪（泥塑上彩）
  defObj(O.GY2_STATUE, 16, 32, 1, 1, (g) => {
    R(g, 'rgba(40,30,10,.3)', 1, 29, 14, 3); R(g, OUT, 1, 24, 14, 7); R(g, '#a89a7c', 2, 25, 12, 5);
    R(g, OUT, 4, 10, 8, 15); R(g, '#e8dcc0', 5, 11, 6, 13); R(g, '#c85a3a', 5, 16, 6, 2);
    R(g, OUT, 5, 4, 6, 7); R(g, '#f0c8a0', 6, 5, 4, 5); R(g, '#2a2228', 6, 4, 4, 2);
    R(g, OUT, 9, 0, 7, 7); R(g, '#e86a2a', 10, 1, 5, 5); R(g, '#f8d060', 11, 2, 3, 3);
  });
  // 射日旗：旗面畫徽記（兩格擺動）
  defObj(O.GY2_BANNER, 16, 36, 1, 2, (g, v, f) => {
    shadow(g, 3, 34, 6); R(g, OUT, 3, 0, 3, 35); R(g, '#8a6a44', 4, 1, 1, 33); R(g, gold, 3, 0, 3, 2);
    const [c, gg] = mkc(10, 14); R(gg, gold, 0, 0, 10, 14); gy2Emblem(gg, 0, 0, 0.625);
    for (let y = 0; y < 14; y++) { const sw = Math.round(Math.sin(y / 3 + f * 1.4) * .8); g.drawImage(c, 0, y, 10, 1, 6 + sw, 3 + y, 10, 1); }
  });
  // 浴日石階：入水的三級石階，水面泛金
  defObj(O.GY2_BATH, 16, 16, 1, 1, (g) => { for (let i = 0; i < 3; i++) { R(g, '#8a7e64', 0, 4 + i * 4, 16, 1); R(g, GY2C.rock[3 - i], 0, 1 + i * 4, 16, 3); } R(g, 'rgba(232,200,112,.5)', 0, 12, 16, 4); });
  // 鵰巢：崖縫裡一團枯枝，兩顆白蛋
  defObj(O.GY2_NEST, 16, 12, 1, 1, (g) => { blob(g, 8, 7, 7, 4, 3367, ['#3a2a1a', '#5a4028', '#7a5a36', '#9a7a4a']); R(g, OUT, 5, 3, 7, 4); R(g, '#f0ece2', 6, 4, 2, 2); R(g, '#e0dccc', 9, 4, 2, 2); });
  // 茶爐：紅泥爐、銅壺（三格：火光快閃）
  defObj(O.GY2_KETTLE, 16, 20, 1, 3, (g, v, f) => {
    shadow(g, 2, 17, 12); R(g, OUT, 3, 9, 10, 9); R(g, '#a84a2a', 4, 10, 8, 7); R(g, '#c85a3a', 4, 10, 8, 1); R(g, ['#f08a2e', '#f6dc6a', '#e05a2a'][f], 6, 14, 4, 2);
    R(g, OUT, 4, 3, 8, 7); R(g, '#c8903a', 5, 4, 6, 5); R(g, '#e8b860', 5, 4, 2, 2); R(g, OUT, 11, 5, 3, 2); R(g, 'rgba(240,240,235,.5)', 7 + (f % 2), 0, 2, 3);
  });
  // 採集點：箭竹（細直的一叢）、日晷石（帶金紋的扁石）、野牛骨（一副牛角半埋在土裡）
  defObj(O.GN_GY2_BAMBOO, 16, 24, 2, 1, (g, v) => { shadow(g, 2, 21, 12); for (let i = 0; i < (v % 2 ? 2 : 5); i++) { const x = 3 + i * 2 + (i % 2); R(g, OUT, x - 1, 4 + i % 3, 3, 19 - i % 3); R(g, '#6a9a4a', x, 5 + i % 3, 1, 17 - i % 3); R(g, '#3e6a2a', x, 10 + i, 1, 1); } if (!(v % 2)) { R(g, '#5a8a3a', 1, 6, 4, 1); R(g, '#5a8a3a', 11, 9, 4, 1); } });
  defObj(O.GN_GY2_SUN, 16, 14, 2, 1, (g, v) => { blob(g, 8, 9, 6.5, 3.5, 3370, ['#8a7a5a', '#b4a482', '#d2c4a0', '#e8dec4']); if (v % 2) return; R(g, OUT, 4, 6, 8, 5); R(g, '#e8dcc0', 5, 7, 6, 3); R(g, gold, 6, 8, 4, 1); R(g, '#f8e080', 7, 7, 1, 1); });
  defObj(O.GN_GY2_HORN, 16, 14, 2, 1, (g, v) => { blob(g, 8, 10, 6, 3, 3372, ['#6a5a40', '#8a7a5a', '#a89a7c', '#c8bca0']); if (v % 2) return; for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { R(g, OUT, 7 + s * (2 + i) - 1, 7 - Math.round(i * i / 6) - 1, 3, 3); R(g, '#e8dcc0', 7 + s * (2 + i), 7 - Math.round(i * i / 6), 1, 1); } R(g, '#d8ccb0', 6, 7, 4, 3); });
}
{ const BR0 = buildRoadSprites; buildRoadSprites = function () { BR0(); buildGanyuanSprites(); }; }

/* ---------- 三種異獸（16×16，朝右）：瞿如、虎蛟、大鵰 ---------- */
const GY2_SPR = {
  // 瞿如：狀如鵁而白首，三足，人面
  qu: [[
    '................',
    '..........ooo...',
    '.........owwwo..',
    '........owssswo.',
    '........osesesoo',
    '........osssmso.',
    '.oo......owsso..',
    'obbooo..obbo....',
    'obbbbbooobbbo...',
    '.obBbbbbbbbbo...',
    '..obBBbbbbBbo...',
    '...oobbbbbbo....',
    '.....oyoyoyo....',
    '.....oy.oy.oy...',
    '....yy..yy..yy..',
    '................'], [
    '..o.............',
    '.obo......ooo...',
    '.obbo....owwwo..',
    '..obbo..owssswo.',
    '...obbo.osesesoo',
    '....obbbosssmso.',
    '.....obbbowsso..',
    '......obbbbbo...',
    '......obBbbbbo..',
    '.......obBbbbbo.',
    '........oobbbo..',
    '.........oyoyoyo',
    '.........oy.oy.o',
    '........yy.yy.yy',
    '................',
    '................']],
  // 虎蛟：魚身蛇尾，頭似虎
  jiao: [[
    '................',
    '................',
    '................',
    '...........ooo..',
    '..........oyyyo.',
    '.........oyyeyko',
    'oo.......oykyyyo',
    'osoo....ogggggyo',
    '.osssoooggGgGggo',
    '..ossssgggGgGgo.',
    '...oSsSgggggggo.',
    '....oooofoofooo.',
    '.......o..o.....',
    '................',
    '................',
    '................'], [
    '................',
    '................',
    '................',
    '...........ooo..',
    '..........oyyyo.',
    'oo.......oyyeyko',
    'osoo.....oykyyyo',
    '.osssoooogggggyo',
    '..oSsssgggGgGggo',
    '...ossSgggGgGgo.',
    '....oooggggggo..',
    '.......oofoofo..',
    '........o..o....',
    '................',
    '................',
    '................']],
  // 大鵰：深褐，翅膀張開，黃喙黃爪
  diao: [[
    '................',
    '................',
    '...........ooo..',
    'o.........owwwyo',
    'bo.......owewwyy',
    'bbo......obbwwo.',
    '.bbo....obbbbo..',
    '.obbooooobbbbo..',
    '..obbbbbbbBbbo..',
    '...obBbbbbBbbo..',
    '....oobbbbbbo...',
    '......oobbbo....',
    '.......oyoyo....',
    '.......y..y.....',
    '................',
    '................'], [
    '................',
    '.o..............',
    '.bo.......ooo...',
    '.bbo.....owwwyo.',
    '..bbo...owewwyy.',
    '..obbo..obbwwo..',
    '...obboobbbbo...',
    '....obbbbbbbo...',
    '....obBbbbBbbo..',
    '....obbBbbbbbo..',
    '.....oobbbbbo...',
    '.......obbbo....',
    '.......oyoyo....',
    '.......y..y.....',
    '................',
    '................']]
};
const GY2_PAL = {
  qu: { o: OUT, w: '#f4f0e6', s: '#e8c0a0', e: '#2a1a1a', m: '#a83a3a', b: '#8a8070', B: '#6a6050', y: '#d8a040' },
  jiao: { o: OUT, y: '#d8a040', e: '#2a1a1a', k: '#3a2a1a', g: '#4a8a7a', G: '#2e6a5a', s: '#c8b070', S: '#3a3a2a', f: '#6aa89a' },
  diao: { o: OUT, b: '#5a3a22', B: '#3e2816', w: '#e8dcc0', e: '#1a1a1a', y: '#e0b040' }
};
const GY2_SPRC = {};
function gy2Sprite(id, now) {
  const fs = GY2_SPR[id], f = fs.length > 1 ? ((now / 380) | 0) % fs.length : 0, key = id + f;
  if (!GY2_SPRC[key]) { const [c, g] = mkc(16, 16); PX(g, fs[f].map(r => r.padEnd(16, '.').slice(0, 16)), GY2_PAL[id], 0, 0); GY2_SPRC[key] = c; }
  return GY2_SPRC[key];
}
{ const CS0 = charSprite; charSprite = function (look, back) { return look && look.gy2 ? gy2Sprite(look.gy2, performance.now()) : CS0(look, back); }; }

/* ---------- 物品圖示（16×16，直接畫） ---------- */
const GY2_IC = {
  gy2_bow(g) { for (let y = 0; y < 14; y++) { const x = 3 + Math.round(Math.sin(y / 13 * Math.PI) * -1 + 1) + Math.round(Math.abs(y - 6.5) * Math.abs(y - 6.5) / 8); R(g, OUT, x - 1, y + 1, 3, 1); R(g, y % 5 ? '#d9b45a' : '#7a4a24', x, y + 1, 1, 1); } R(g, '#c8c4b8', 3, 1, 1, 14); R(g, '#e8e0cc', 11, 6, 2, 4); R(g, '#c83a2a', 6, 7, 2, 2); },
  gy2_arrow(g) { for (let i = 0; i < 11; i++) R(g, '#c8a868', 3 + i, 12 - i, 1, 1); R(g, OUT, 13, 1, 2, 3); R(g, '#c8ccd8', 13, 2, 1, 1); R(g, '#9aa0aa', 14, 1, 1, 2); for (let i = 0; i < 3; i++) { R(g, '#f8f6f0', 1 + i, 12 - i, 1, 3); R(g, '#d8d4c8', 2 + i, 14 - i, 1, 1); } },
  gy2_pierce(g) { for (let i = 0; i < 10; i++) R(g, '#5a3a1e', 3 + i, 12 - i, 1, 1); R(g, OUT, 11, 1, 4, 4); R(g, '#6a7080', 12, 2, 2, 2); R(g, '#c8ccd8', 13, 1, 2, 1); R(g, '#c83a2a', 2, 12, 2, 2); R(g, '#3a3a3a', 1, 13, 2, 2); },
  gy2_whistle(g) { for (let i = 0; i < 9; i++) R(g, '#c8a868', 2 + i, 13 - i, 1, 1); R(g, OUT, 9, 2, 6, 6); R(g, '#d8c8a0', 10, 3, 4, 4); R(g, OUT, 11, 4, 2, 2); R(g, '#f8f0d8', 10, 3, 1, 1); for (const [x, y] of [[13, 9], [14, 11], [6, 1], [4, 3]]) R(g, '#9ad8f0', x, y, 1, 1); },
  gy2_wax(g) { R(g, OUT, 3, 5, 10, 9); R(g, '#e8c870', 4, 6, 8, 7); R(g, '#f8e8a8', 4, 6, 8, 2); R(g, '#c8a040', 4, 11, 8, 2); R(g, '#9a9a9a', 2, 2, 12, 1); R(g, '#c8c8c8', 2, 3, 1, 3); R(g, '#c8c8c8', 13, 3, 1, 3); },
  gy2_goose(g) { for (let i = 0; i < 11; i++) { R(g, OUT, 3 + i - 1, 12 - i - 1, 3, 3); } for (let i = 0; i < 11; i++) { R(g, '#ffffff', 3 + i, 12 - i, 1, 1); R(g, '#e0dcd0', 3 + i, 13 - i, 1, 1); } R(g, '#c8b890', 2, 13, 2, 1); },
  gy2_water(g) { R(g, OUT, 5, 1, 6, 3); R(g, '#8a6a44', 6, 1, 4, 2); R(g, OUT, 3, 3, 10, 12); R(g, '#a8c8c0', 4, 4, 8, 10); R(g, '#d8b860', 4, 8, 8, 6); R(g, '#f0d880', 5, 9, 2, 2); R(g, '#ffffff', 5, 5, 1, 2); },
  gy2_sun(g) { blob(g, 8, 9, 6.5, 5, 3380, ['#8a7a5a', '#c8bca0', '#e0d6bc', '#f4ecd8']); R(g, '#d9b45a', 4, 9, 8, 1); R(g, '#d9b45a', 8, 5, 1, 8); R(g, '#f8e080', 7, 8, 3, 3); },
  gy2_bamboo(g) { for (const x of [4, 7, 10]) { R(g, OUT, x - 1, 1, 3, 14); R(g, '#7aaa4a', x, 2, 1, 12); R(g, '#3e6a2a', x, 6, 1, 1); R(g, '#3e6a2a', x, 10, 1, 1); } },
  gy2_head(g) { for (const [x, y] of [[2, 4], [7, 8], [10, 2]]) { R(g, OUT, x, y, 5, 6); R(g, '#9aa0aa', x + 1, y + 1, 3, 4); R(g, '#d8dce4', x + 2, y + 1, 1, 2); } },
  gy2_horn(g) { for (let i = 0; i < 12; i++) { const y = 12 - Math.round(i * i / 14); R(g, OUT, 2 + i - 1, y - 1, 3, 4); } for (let i = 0; i < 12; i++) { const y = 12 - Math.round(i * i / 14); R(g, i > 8 ? '#5a4a3a' : '#e8dcc0', 2 + i, y, 1, 2); } },
  gy2_glue(g) { R(g, OUT, 2, 5, 12, 9); R(g, '#c8a050', 3, 6, 10, 7); R(g, '#e8c870', 3, 6, 10, 2); R(g, '#a07a30', 5, 10, 3, 2); R(g, OUT, 4, 3, 8, 3); R(g, '#8a6a44', 5, 3, 6, 2); },
  gy2_order(g) { R(g, OUT, 1, 3, 14, 11); R(g, '#e8dcc0', 2, 4, 12, 9); R(g, '#c8a868', 2, 4, 12, 1); for (let y = 0; y < 8; y++) R(g, '#7a4a24', 4 + Math.round(Math.abs(y - 3.5) * Math.abs(y - 3.5) / 5), 5 + y, 1, 1); R(g, '#c83a2a', 10, 6, 3, 3); R(g, '#c83a2a', 2, 8, 12, 1); },
  gy2_cake(g) { blob(g, 8, 9, 6.5, 5, 3382, ['#8a5a2a', '#c8904a', '#e0b060', '#f0d088']); R(g, '#d9b45a', 6, 7, 4, 4); R(g, '#f8e080', 7, 8, 2, 2); for (const [x, y] of [[4, 10], [11, 8], [9, 12]]) R(g, '#3a2a1a', x, y, 1, 1); }
};
{ const I0 = itemIcon16, QC = new Map(); itemIcon16 = function (id) {
  const ic = ITEMS[id] && ITEMS[id].ic; if (!ic || !GY2_IC[ic]) return I0(id);
  if (!QC.has(ic)) { const [c, g] = mkc(16, 16); GY2_IC[ic](g); QC.set(ic, c); }
  return QC.get(ic);
}; }

/* ---------- 畫面特效 ---------- */
// 光影前：雲海慢慢往南流（一團一團的白）；光影後：破曉金光、浴日潭清晨的金霧、夜裡潭面的微光、茶爐與熬膠鍋的火光
const gy2Dawn = (t) => { const m = (t === undefined ? S.t : t) % 1440; return m >= 300 && m < 420; };   // 破曉那一個時辰（05:00–06:59）
const gy2DawnK = () => { const m = S.t % 1440; if (m < 300 || m >= 420) return 0; return Math.sin((m - 300) / 120 * Math.PI); };   // 0→1→0
function ganyuanFx(now, x0, y0, x1, y1, na, post) {
  if (!post) {
    for (let i = 0; i < 40; i++) {
      const T = 90000 + h2(i, 1, 3390) * 60000, u = ((now + h2(i, 2, 3390) * T) % T) / T, tx = 76 + h2(i, 3, 3390) * 36, ty = -6 + u * (MH + 12);
      if (tx < x0 - 3 || tx > x1 + 3 || ty < y0 - 3 || ty > y1 + 3) continue;
      if (GR[K(clamp(tx | 0, 0, MW - 1), clamp(ty | 0, 0, MH - 1))] !== G.GY2_CLOUD) continue;
      const sx = tx * 16 - camx, sy = ty * 16 - camy, r = 18 + h2(i, 4, 3390) * 26, gr = vg.createRadialGradient(sx, sy, 0, sx, sy, r);
      gr.addColorStop(0, `rgba(255,255,255,${.55 - na * .3})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); vg.fillStyle = gr; vg.fillRect(sx - r, sy - r, r * 2, r * 2);
    }
    return;
  }
  const glow = (sx, sy, r, c, a) => { if (a <= 0) return; const gr = vg.createRadialGradient(sx, sy, 0, sx, sy, r); gr.addColorStop(0, `rgba(${c},${a})`); gr.addColorStop(1, `rgba(${c},0)`); vg.fillStyle = gr; vg.fillRect(sx - r, sy - r, r * 2, r * 2); };
  const k = gy2DawnK(), m = S.t % 1440;
  if (k > 0) {   // 破曉：整張圖染金，東邊雲海上一輪剛出來的日頭
    vg.globalCompositeOperation = 'overlay'; vg.fillStyle = `rgba(255,170,60,${.55 * k})`; vg.fillRect(0, 0, VW, VH);
    vg.globalCompositeOperation = 'lighter'; vg.fillStyle = `rgba(120,70,10,${.22 * k})`; vg.fillRect(0, 0, VW, VH);
    const sx = 104 * 16 - camx, sy = (30 - (m - 300) / 120 * 10) * 16 - camy; glow(sx, sy, 220, '255,190,90', .55 * k); glow(sx, sy, 40, '255,240,190', .9 * k);
    vg.globalCompositeOperation = 'source-over';
  }
  vg.globalCompositeOperation = 'lighter';
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const o = OB[K(x, y)], sx = x * 16 + 8 - camx, sy = y * 16 - camy;
    if (o === O.GY2_KETTLE) glow(sx, sy + 8, 20, '255,150,70', .45 * na);
    else if (o === O.GY2_GLUE) glow(sx, sy + 10, 22, '255,140,60', .5 * na);
    else if (GR[K(x, y)] === G.GY2_POOL && h2(x, y, 3391) < .25) {
      if (m >= 300 && m < 540) { const a = (m < 420 ? 1 : 1 - (m - 420) / 120) * .35, bob = Math.sin(now / 900 + x) * 4; glow(sx, sy - 6 + bob, 26, '255,210,120', a); }   // 清晨潭面冒金霧
      else if (na > .2) glow(sx, sy + 6, 14, '150,220,200', .18 * na);   // 夜裡潭面微微發光
    }
  }
  vg.globalCompositeOperation = 'source-over';
  // 風旗：旗往風吹去的那邊飄（箭場的風，見 map_ganyuan.js gy2Wind）
  const w = typeof gy2Wind === 'function' ? gy2Wind() : 0;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (OB[K(x, y)] === O.GY2_FLAG) {
    const sx = x * 16 + 7 - camx, sy = y * 16 - 14 - camy, len = 3 + Math.round(Math.abs(w) * 9), dir = w < 0 ? -1 : 1;
    for (let i = 0; i < len; i++) { const yy = sy + Math.round(Math.sin(now / 160 + i * .9) * (1 + i * .15)) + Math.round((1 - Math.abs(w)) * i * .6); R(vg, OUT, sx + dir * i, yy - 1, 1, 6); R(vg, i % 4 < 2 ? '#f0e8d0' : '#d84a3a', sx + dir * i, yy, 1, 4); }
  }
}
// 護臂（look.arm = 'gy2guard'）：射日宗與弓戶的人左前臂纏一截皮護臂
CH_ARM.gy2guard = (g) => { R(g, OUT, 1, 11, 3, 4); R(g, '#7a5434', 2, 12, 1, 2); R(g, '#a87a4a', 2, 12, 1, 1); };
