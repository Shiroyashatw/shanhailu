'use strict';
/* V2-SD 北山・鎮北城的畫：地（黑石板路、屋裡的黑石地、牆頭木棧、校場踩實的雪、烽燧台面；雪地與凍土沿用單狐的）、
 * 物件（冰牆的牆面與階梯、中關的鐵門、牆頭的冰垛、瞭望口、弩台、玄武旗、火盆、烽燧的女牆與烽火盆、路邊的小烽燧、城門樓、鼓樓、
 * 夜裡關上的城門、糧車、澡盆、偷糧案的線索、鑿冰取水的冰窟窿、黑甲架、糧袋、東路的路障、告示牌、掃到路邊的雪堆、將軍府的沙盤），
 * 三種敵人的圖、物品圖示、玄武的徽記；城牆與石屋在這張圖換成黑石（包 drawWall，照 art_xibei.js 的做法），窗小而高。
 * 物件編號 3550–3599；地 190–194。畫面特效（烽燧上看見的動靜、出兵、山𤟤的大風、澡堂的熱氣、牆外的霧）在 zbFx。 */
Object.assign(G, { ZB_SLAB: 190, ZB_FLOOR: 191, ZB_PLANK: 192, ZB_YARD: 193, ZB_PLAT: 194 });
Object.assign(GC, { [G.ZB_SLAB]: '#4a4e58', [G.ZB_FLOOR]: '#3a3c44', [G.ZB_PLANK]: '#7a6248', [G.ZB_YARD]: '#b8c2cc', [G.ZB_PLAT]: '#7a7e88' });
Object.assign(O, { ZB_WALLF: 3550, ZB_MERLON: 3551, ZB_LOOK: 3552, ZB_BALLISTA: 3553, ZB_STAIR: 3554, ZB_MGATE: 3555, ZB_FLAG: 3556, ZB_BRAZIER: 3557,
  ZB_PARA: 3558, ZB_FPOT: 3559, ZB_SIGNAL: 3560, ZB_GCART: 3561, ZB_TUB: 3562, ZB_CLUE: 3563, ZB_ICEHOLE: 3564, ZB_ARMOR: 3565, ZB_GRAIN: 3566,
  ZB_BLOCK: 3567, ZB_BOARD: 3568, ZB_SNOWPILE: 3569, ZB_GATE: 3570, ZB_GTOWER: 3571, ZB_DRUM: 3572, ZB_SAND: 3573 });
(function () {
  const d = (id, n, b, l, t, mini) => { ODEF[id] = { n, b: !!b, s: false, l: l || 0, t: t || '' }; if (mini) ODEF[id].mini = mini; };
  d(O.ZB_WALLF, '冰牆', 1, 0, '', '#e8f4fa'); d(O.ZB_MERLON, '冰垛', 1, 0, '', '#dcecf4');
  d(O.ZB_LOOK, '瞭望口', 1, 0, '', '#8a9aa8'); d(O.ZB_BALLISTA, '弩台', 1, 0, '木架上一張比人還長的大弩，弦上著一根鐵頭的弩矢，對著牆外。', '#5a4a38');
  d(O.ZB_STAIR, '上牆的階梯', 0, 0, '', '#9aa8b4'); d(O.ZB_MGATE, '冰牆中關', 1, 0, '', '#2a2e36');
  d(O.ZB_FLAG, '玄武旗', 1, 0, '黑底的旗，白邊，當中一隻龜，背上纏一條蛇。', '#14141a'); d(O.ZB_BRAZIER, '火盆', 1, 4, '三腳鐵盆裡燒著松柴。這座城的每個街口都有一盆，天一黑就點起來。', '#e8672e');
  d(O.ZB_PARA, '烽燧的女牆', 1, 0, '黑石砌的矮牆，齊腰高，頂上結著冰。', '#3a3c44'); d(O.ZB_FPOT, '烽火盆', 1, 3, '', '#c8442a');
  d(O.ZB_SIGNAL, '烽燧', 1, 0, '一座接一座的小烽燧，沿著雪道往西排過去。天晴時站在這座看得見下一座。', '#4a4c54');
  d(O.ZB_GCART, '糧車', 1, 0, '', '#6a5440'); d(O.ZB_TUB, '熱水池', 1, 0, '', '#8a6a48');
  d(O.ZB_CLUE, '可疑的痕跡', 1, 0, '', '#c8a840'); d(O.ZB_ICEHOLE, '取水的冰窟窿', 1, 0, '', '#2a4a6a');
  d(O.ZB_ARMOR, '黑甲架', 1, 0, '木架上掛著一副黑漆的鐵甲，甲片一片壓一片，擦得發亮。', '#1e1e26');
  d(O.ZB_GRAIN, '糧袋', 1, 0, '麻袋口用麻繩紮緊，袋上蓋著一個黑色的龜蛇印。', '#a89270');
  d(O.ZB_BLOCK, '路障', 1, 0, '', '#5a4a38'); d(O.ZB_BOARD, '告示牌', 1, 0, '', '#2a2a30');
  d(O.ZB_SNOWPILE, '雪堆', 0, 0, '街上的雪一早就被掃到路邊，堆成一溜。', '#eef3f6');
  d(O.ZB_GATE, '城門', 1, 0, '', '#2a2a30'); d(O.ZB_GTOWER, '門樓', 1, 3, '城門兩邊的黑石門樓，樓頂有兵，夜裡點著火。', '#2a2c34');
  d(O.ZB_DRUM, '鼓樓', 1, 5, '', '#2a2c34'); d(O.ZB_SAND, '沙盤', 1, 0, '一張大木案，上面用沙和冰塊堆出整道冰牆，一座烽燧一面小旗。', '#8a7a5a');
})();

/* ---------- 地 ---------- */
const ZBG = { slab: ['#3a3e48', '#444852', '#4e525c', '#585c66'], floor: ['#2e3038', '#34363e', '#3a3c44', '#42444c'], plank: ['#5e4a36', '#6e5640', '#7e644a', '#8a7054'],
  yard: ['#a4aeb8', '#b0bac4', '#bcc6d0', '#c8d0d8'], plat: ['#646872', '#6e727c', '#7a7e88', '#868a94'] };
function zbGround(g) {
  if (typeof dhGround === 'function') dhGround(g);   // 雪地、凍土、冰面跟單狐同一片北山
  const W = MW * 16, H = MH * 16, img = g.getImageData(0, 0, W, H), dd = img.data, cache = {};
  const col = (h) => cache[h] || (cache[h] = rgb(h));
  const put = (o, c) => { dd[o] = c[0]; dd[o + 1] = c[1]; dd[o + 2] = c[2]; dd[o + 3] = 255; };
  const own = (t) => t >= G.ZB_SLAB && t <= G.ZB_PLAT;
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
    const tx = px >> 4, ty = py >> 4, t = GR[K(tx, ty)]; if (!own(t)) continue;
    const o = (py * W + px) * 4, n = vnoise(px / 7, py / 7, 1901) * .6 + h2(px, py, 1902) * .4, i = px & 15, j = py & 15;
    if (t === G.ZB_SLAB) {   // 黑石板：一塊塊方石，縫裡塞著白雪；路中間踩得發亮
      const row = (py >> 3), off = (row % 2) * 6, seam = (j % 8 === 0) || ((px + off) % 12 === 0);
      let c = ZBG.slab[n < .3 ? 0 : n < .55 ? 1 : n < .8 ? 2 : 3]; if (seam) c = h2(px >> 2, py >> 2, 1903) < .5 ? '#d8e0e6' : '#2a2c34';
      if (!seam && h2(px >> 1, py >> 1, 1904) > .985) c = '#eef3f6';
      put(o, col(c)); continue;
    }
    if (t === G.ZB_FLOOR) { let c = ZBG.floor[n < .35 ? 0 : n < .6 ? 1 : n < .85 ? 2 : 3]; if (i === 0 || j === 0) c = '#24262c'; put(o, col(c)); continue; }   // 屋裡：方磚
    if (t === G.ZB_PLANK) {   // 牆頭的木棧：橫鋪的木板，板縫積雪
      let c = ZBG.plank[n < .35 ? 0 : n < .6 ? 1 : n < .85 ? 2 : 3]; if (j % 5 === 0) c = '#3e3024'; if (j % 5 === 1 && h2(px >> 2, py, 1905) < .35) c = '#e8eef2';
      if ((px + (py / 5 | 0) * 7) % 23 === 0) c = '#4a3a2a'; put(o, col(c)); continue;
    }
    if (t === G.ZB_YARD) {   // 校場：踩實的雪，一圈圈腳印
      let c = ZBG.yard[n < .3 ? 0 : n < .55 ? 1 : n < .8 ? 2 : 3]; if (h2(px >> 1, py >> 1, 1906) > .96) c = '#8a96a2'; put(o, col(c)); continue;
    }
    if (t === G.ZB_PLAT) {   // 烽燧台面：大方石，盆邊燻黑
      let c = ZBG.plat[n < .35 ? 0 : n < .6 ? 1 : n < .85 ? 2 : 3]; if (i === 0 || j === 0) c = '#4a4c54'; if (h2(px >> 2, py >> 2, 1907) > .93) c = '#3a3a40';
      put(o, col(c));
    }
  }
  g.putImageData(img, 0, 0);
  // 黑石板路邊：掃起來的雪壓在路沿（兩格寬的白邊）
  for (let ty = 0; ty < MH; ty++) for (let tx = 0; tx < MW; tx++) {
    if (GR[K(tx, ty)] !== G.ZB_SLAB) continue; const px = tx * 16, py = ty * 16;
    const nb = (dx, dy) => { const x = tx + dx, y = ty + dy; return !inb(x, y) || GR[K(x, y)] === G.ZB_SLAB || ZN[K(x, y)] >= 0; };
    if (!nb(0, -1)) { R(g, '#eef3f6', px, py, 16, 2); R(g, '#c8d2da', px, py + 2, 16, 1); }
    if (!nb(0, 1)) { R(g, '#c8d2da', px, py + 13, 16, 1); R(g, '#eef3f6', px, py + 14, 16, 2); }
    if (!nb(-1, 0)) { R(g, '#eef3f6', px, py, 2, 16); }
    if (!nb(1, 0)) { R(g, '#eef3f6', px + 14, py, 2, 16); }
  }
}

/* ---------- 城牆、石屋：黑石、牆頭壓雪；窗小而高 ---------- */
const ZB_WALLS = { [O.WALL_S]: { top: '#2e3038', top2: '#40424c', top3: '#22242a', face: '#3e4048', face2: '#2c2e36' },
  [O.WALL_T]: { top: '#262830', top2: '#363842', top3: '#1a1c22', face: '#34363e', face2: '#24262e', kind: 'tower' } };
{ const dw = drawWall; drawWall = function (g, type, sx, sy, tx, ty, southWall, win) {
  const base = type === O.WIN_S ? O.WALL_S : type;
  if (CUR_MAP !== 'zhenbei' || !ZB_WALLS[base]) return dw(g, type, sx, sy, tx, ty, southWall, win);
  const P0 = WALLPAL[base]; WALLPAL[base] = ZB_WALLS[base];
  try { dw(g, base, sx, sy, tx, ty, southWall, win); } finally { WALLPAL[base] = P0; }
  const H = (i) => h2(tx, ty, 1910 + i);
  // 牆頂一層雪：中間厚、邊上薄，偶爾垂一根冰柱
  R(g, '#eef3f6', sx, sy - 8, 16, 2); R(g, '#dce4ea', sx, sy - 6, 16, 1); for (let x = 0; x < 16; x += 3) if (H(x) < .5) R(g, '#f8fafc', sx + x, sy - 9, 2, 1);
  if (base === O.WALL_T) for (const x of [0, 8]) R(g, '#f4f8fa', sx + x, sy - 10, 3, 1);
  if (southWall) return;
  if (H(20) < .3) { const x = sx + 2 + (H(21) * 12 | 0); R(g, '#cfe4ee', x, sy, 1, 3); R(g, '#eef6fa', x, sy, 1, 1); }
  if (type === O.WIN_S) {   // 窗：小、高，裡頭是火盆的光
    const F = ZB_WALLS[O.WALL_S]; R(g, F.face, sx + 3, sy + 2, 10, 11); R(g, F.face2, sx + 3, sy + 7, 10, 1);
    R(g, OUT, sx + 5, sy + 1, 6, 5);
    R(g, win === 1 ? '#f0a84a' : win === 2 ? '#1a1e2a' : '#4a5a6a', sx + 6, sy + 2, 4, 3); R(g, '#1a1a1e', sx + 7, sy + 2, 1, 3);
    R(g, '#eef3f6', sx + 5, sy + 1, 6, 1);
  }
}; }

/* ---------- 物件 ---------- */
const ZB_EMB = [   // 玄武徽記：黑底，一隻龜，背上纏一條金蛇（照單狐玄武旗的圖案），白邊
  '.wwwwwwwwwwwwww.', 'wkkkkkkkkkkkkkkw', 'wkkkkkyykkkkkkkw', 'wkkkkyykyykkkkkw', 'wkkkkkkkkyykkkkw', 'wkkkgGGGGgyykkkw', 'wkkgGgGgGGgykkkw',
  'wkgGgGGGgGGgykkw', 'whgGGgGgGGGgyykw', 'wkgGgGGGgGgGkykw', 'wkkgGGgGGGgkkykw', 'wkkkhkkkkkhkyykw', 'wkkhhkkkkhhyykkw', 'wkkkkkyyyyykkkkw', 'wkkkkkkkkkkkkkkw', '.wwwwwwwwwwwwww.'];
const ZB_EMB_PAL = { w: '#e8eef2', k: '#14141a', y: '#c8a840', g: '#2a4a2a', G: '#4a7a42', h: '#6a8a5a' };
function buildZhenbeiSprites() {
  const sh = (g, x, y, w) => { R(g, 'rgba(30,40,60,.2)', x + 1, y, w - 2, 1); R(g, 'rgba(30,40,60,.26)', x, y + 1, w, 1); };
  const ice = (k) => k < .15 ? '#e6f3f9' : k < .45 ? '#c6e1ee' : k < .75 ? '#a5cde0' : '#86b6cc';
  const emb = (g, x, y, s) => { for (let r = 0; r < 16; r += s) for (let c = 0; c < 16; c += s) { const ch = ZB_EMB[r][c]; if (ch !== '.') R(g, ZB_EMB_PAL[ch], x + c / s, y + r / s, 1, 1); } };
  // 冰牆的牆面（兩格高：0 上半、1 下半，下半腳下堆雪）
  defObj(O.ZB_WALLF, 16, 16, 2, 1, (g, v) => {
    for (let y = 0; y < 16; y++) R(g, ice((v * 16 + y) / 32), 0, y, 16, 1);
    if (!v) { R(g, '#f6fbfd', 0, 0, 16, 2); R(g, '#ffffff', 0, 0, 16, 1); for (let x = 1; x < 16; x += 4) { R(g, '#d8ecf4', x, 2, 1, 3 + x % 3); } }
    for (let i = 0; i < 2; i++) { const x = 2 + i * 7, y0 = 3 + v * 2; for (let j = 0; j < 8; j++) R(g, '#6f9fb6', x + Math.round(Math.sin(j * .8 + i + v) * 1.2), y0 + j, 1, 1); }
    if (v) for (let x = 0; x < 16; x++) { const h = 3 + Math.round(Math.sin(x * .6) * 1.5); R(g, '#e9eff4', x, 16 - h, 1, h); R(g, '#f7fafc', x, 16 - h, 1, 1); }
  });
  // 牆頭的冰垛：冰磚砌的垛口，頂上壓雪；v 錯開
  defObj(O.ZB_MERLON, 16, 20, 2, 1, (g, v) => {
    for (const [x, w] of v ? [[0, 7], [9, 7]] : [[1, 6], [9, 6]]) { R(g, OUT, x, 2, w, 14); R(g, '#b8dcea', x + 1, 3, w - 2, 12); R(g, '#e2f2f8', x + 1, 3, w - 2, 2); R(g, '#8fbcd0', x + w - 2, 5, 1, 10); R(g, '#f8fbfd', x, 1, w, 2); }
    R(g, '#a8cfe0', 0, 14, 16, 6); R(g, '#d8ecf4', 0, 14, 16, 1);
  });
  // 瞭望口：垛口之間一個木框，往外看是白茫茫的霧，霧裡偶爾一個影子
  defObj(O.ZB_LOOK, 16, 20, 1, 2, (g, v, f) => {
    R(g, OUT, 1, 2, 14, 14); R(g, '#5a4a38', 2, 3, 12, 12);
    for (let y = 0; y < 10; y++) R(g, y < 4 ? '#e4ecf0' : y < 7 ? '#cdd8de' : '#b8c6ce', 3, 4 + y, 10, 1);
    if (f) { R(g, '#6a7480', 8, 7, 1, 4); R(g, '#7a8490', 7, 8, 3, 1); }
    R(g, '#f8fbfd', 1, 1, 14, 2); R(g, '#a8cfe0', 0, 16, 16, 4);
  });
  // 弩台：兩格寬的木架，大弩朝北
  defObj(O.ZB_BALLISTA, 32, 24, 1, 1, (g) => {
    sh(g, 2, 21, 28); R(g, OUT, 4, 12, 24, 10); R(g, '#6a5440', 5, 13, 22, 8); for (let x = 7; x < 27; x += 5) R(g, '#4e3c2c', x, 13, 1, 8); R(g, '#f2f6f9', 5, 12, 22, 1);
    R(g, OUT, 15, 1, 3, 14); R(g, '#8a6a48', 16, 2, 1, 12);   // 弩身
    for (let x = 4; x < 29; x++) { const y = 6 + Math.round(Math.abs(x - 16) * .25); R(g, OUT, x, y, 1, 2); R(g, '#7a5a3a', x, y, 1, 1); }   // 弩臂
    R(g, '#c8c8d0', 6, 9, 21, 1);   // 弦
    R(g, '#2a2a30', 16, 0, 1, 3); R(g, '#9aa2ac', 15, 0, 3, 1);   // 弩矢的鐵頭
  });
  OBJSPR[O.ZB_BALLISTA].ox = 0;
  // 上牆的階梯：冰裡鑿出的石階，兩邊木欄
  defObj(O.ZB_STAIR, 16, 16, 2, 1, (g, v) => {
    for (let y = 0; y < 16; y++) R(g, ice((v * 16 + y) / 32), 0, y, 16, 1);
    for (let y = 1; y < 16; y += 3) { R(g, '#8a8e98', 3, y, 10, 2); R(g, '#b4b8c0', 3, y, 10, 1); R(g, '#e8eef2', 4, y, 3, 1); }
    for (const x of [1, 13]) { R(g, OUT, x, 0, 2, 16); R(g, '#7a5a3a', x, 0, 1, 16); }
  });
  // 冰牆中關：嵌在冰裡的鐵門，門額上一塊龜蛇
  defObj(O.ZB_MGATE, 48, 32, 1, 2, (g, v, f) => {
    for (let y = 0; y < 32; y++) R(g, ice(y / 32), 0, y, 48, 1);
    R(g, '#f6fbfd', 0, 0, 48, 2);
    R(g, OUT, 7, 9, 34, 23); R(g, '#2a2e36', 8, 10, 32, 22); R(g, '#363b44', 8, 10, 15, 22); R(g, '#30353e', 25, 10, 15, 22); R(g, OUT, 23, 10, 2, 22);
    for (let y = 13; y < 32; y += 6) { R(g, '#5a616a', 8, y, 32, 1); for (let x = 11; x < 40; x += 5) R(g, '#9aa2ac', x, y, 1, 1); }
    for (const y of [17, 25]) for (let x = 6; x < 42; x += 2) { R(g, OUT, x, y - 1, 2, 3); R(g, (x / 2) % 2 ? '#9aa2ac' : '#6a727c', x, y, 2, 1); }
    R(g, OUT, 18, 1, 12, 9); R(g, '#14141a', 19, 2, 10, 7); emb(g, 20, 2, 2);
    for (const x of [3, 43]) { R(g, OUT, x - 1, 10, 3, 8); R(g, '#5a4a38', x, 11, 1, 7); flame(g, x - 1, 11 - f, f, 0); }
  });
  OBJSPR[O.ZB_MGATE].ox = 0; OBJSPR[O.ZB_MGATE].oy = -16;
  // 玄武旗：黑底白邊，龜蛇；兩格交替飄
  defObj(O.ZB_FLAG, 16, 34, 1, 2, (g, v, f) => {
    sh(g, 2, 32, 8); R(g, OUT, 2, 2, 3, 31); R(g, '#5a4a3a', 3, 3, 1, 29); R(g, '#c8a840', 2, 1, 3, 2);
    for (let x = 0; x < 12; x++) { const dy = Math.round(Math.sin(x * .5 + f * 1.6) * 1.2); R(g, OUT, 4 + x, 3 + dy, 1, 13); R(g, x === 11 ? '#e8eef2' : '#14141a', 4 + x, 4 + dy, 1, 11); R(g, '#e8eef2', 4 + x, 4 + dy, 1, 1); R(g, '#e8eef2', 4 + x, 14 + dy, 1, 1); }
    blob(g, 10, 9 + Math.round(Math.sin(3 + f * 1.6) * 1.2), 2.8, 2.2, 1920, ['#2a4a2a', '#3e6a3a', '#5a8a46', '#7aa85a']);
    for (let i = 0; i < 6; i++) R(g, '#c8a840', 7 + i, 7 + Math.round(Math.sin(i * .9) * 2) + 2 + Math.round(Math.sin((7 + i) * .5 + f * 1.6) * 1.2), 1, 1);
  });
  // 火盆：三腳鐵盆
  defObj(O.ZB_BRAZIER, 16, 22, 1, 3, (g, v, f) => {
    sh(g, 2, 19, 12); for (const [x0, x1] of [[4, 2], [8, 8], [12, 14]]) for (let i = 0; i < 9; i++) R(g, '#2a2a30', Math.round(x0 + (x1 - x0) * i / 8), 12 + i, 1, 1);
    R(g, OUT, 2, 9, 12, 5); R(g, '#3a3a44', 3, 10, 10, 3); R(g, '#5a5a66', 3, 10, 10, 1); R(g, '#c8442a', 4, 9, 8, 1);
    flame(g, 5, 9, f % 2, 1); if (f === 2) R(g, '#fff1b0', 8, 1, 1, 1);
  });
  // 烽燧的女牆：0 橫（南北邊）、1 直（東西邊）、2 轉角
  defObj(O.ZB_PARA, 16, 20, 3, 1, (g, v) => {
    const st = (x, y, w, h) => { R(g, OUT, x, y, w, h); R(g, '#3e4048', x + 1, y + 1, w - 2, h - 2); R(g, '#4e505a', x + 1, y + 1, w - 2, 1); for (let yy = y + 4; yy < y + h - 1; yy += 4) R(g, '#2c2e36', x + 1, yy, w - 2, 1); R(g, '#eef3f6', x, y, w, 2); };
    if (v === 0) st(0, 6, 16, 12); else if (v === 1) st(4, 0, 8, 18); else { st(2, 0, 12, 18); R(g, '#f8fafc', 3, 0, 10, 1); }
    sh(g, 1, 18, 14);
  });
  // 烽火盆：0 沒點、1–3 點了幾把（三根柴束一字排開）
  defObj(O.ZB_FPOT, 16, 26, 4, 3, (g, v, f) => {
    sh(g, 1, 23, 14); R(g, OUT, 1, 14, 14, 9); R(g, '#3a3a44', 2, 15, 12, 7); R(g, '#5a5a66', 2, 15, 12, 1); R(g, '#24242a', 2, 20, 12, 2);
    for (let i = 0; i < 3; i++) { const x = 3 + i * 4; R(g, OUT, x, 9, 3, 6); R(g, '#8a6a42', x + 1, 10, 1, 5); if (i < v) { flame(g, x - 1, 10 - (f + i) % 2, (f + i) % 2, 1); R(g, '#fff1b0', x + 1, 3 + (f + i) % 3, 1, 1); } }
    if (!v) R(g, '#eef3f6', 3, 9, 10, 1);
  });
  // 路邊的小烽燧：石砌的方墩，頂上一盆柴；v 1 點著
  defObj(O.ZB_SIGNAL, 16, 36, 2, 2, (g, v, f) => {
    sh(g, 1, 33, 14); R(g, OUT, 3, 10, 10, 24); R(g, '#3e4048', 4, 11, 8, 22); R(g, '#4e505a', 4, 11, 2, 22); for (let y = 15; y < 33; y += 4) R(g, '#2c2e36', 4, y, 8, 1);
    R(g, OUT, 2, 7, 12, 4); R(g, '#5a5c66', 3, 8, 10, 2); R(g, '#eef3f6', 2, 7, 12, 1);
    R(g, OUT, 5, 3, 6, 4); R(g, '#3a2e28', 6, 4, 4, 2); if (v) flame(g, 6, 5 - f, f, 0); else R(g, '#eef3f6', 6, 3, 4, 1);
  });
  // 糧車：兩格寬，麻袋上蓋龜蛇印
  defObj(O.ZB_GCART, 32, 24, 1, 1, (g) => {
    R(g, 'rgba(30,40,60,.22)', 1, 21, 30, 3);
    R(g, OUT, 2, 12, 24, 7); R(g, '#6a5440', 3, 13, 22, 5); for (let x = 6; x < 24; x += 5) R(g, '#4a3a2a', x, 13, 1, 5);
    R(g, OUT, 26, 14, 6, 2); R(g, '#7a6248', 26, 14, 6, 1);
    for (const [x, y] of [[4, 6], [11, 5], [18, 6], [8, 1], [15, 1]]) { blob(g, x + 3, y + 4, 3.6, 3, 1921 + x, [OUT, '#8a7458', '#a89270', '#c4ae8a']); R(g, '#14141a', x + 2, y + 3, 2, 2); }
    for (const x of [6, 21]) { blob(g, x, 19, 3.2, 3.2, 1930 + x, [OUT, '#3a2e22', '#5a4632', '#6a5440']); R(g, '#2a2018', x - 1, 18, 2, 2); }
    R(g, '#eef3f6', 4, 5, 20, 1);
  });
  OBJSPR[O.ZB_GCART].ox = 0;
  // 熱水池：兩格寬的木池，熱氣騰騰
  defObj(O.ZB_TUB, 32, 20, 1, 2, (g, v, f) => {
    R(g, OUT, 1, 4, 30, 15); R(g, '#8a6a48', 2, 5, 28, 13); R(g, '#a8845a', 2, 5, 28, 1); for (const x of [9, 16, 23]) R(g, '#6a4e34', x, 5, 1, 13);
    R(g, OUT, 4, 7, 24, 8); R(g, '#5a9ab0', 5, 8, 22, 6); R(g, '#8ac4d4', 6 + f * 3, 9, 6, 1); R(g, '#8ac4d4', 16 - f * 2, 11, 7, 1);
    R(g, 'rgba(240,244,248,.55)', 8 + f, 1, 5, 4); R(g, 'rgba(240,244,248,.45)', 18 - f, 0, 6, 5);
  });
  OBJSPR[O.ZB_TUB].ox = 0;
  // 偷糧案的線索：0 糧袋拖過的痕、1 撒了一路的糧粒、2 床底下露出的糧袋角
  defObj(O.ZB_CLUE, 16, 16, 3, 2, (g, v, f) => {
    if (v === 0) { for (let x = 0; x < 16; x++) { R(g, '#8a96a2', x, 7 + Math.round(Math.sin(x * .4)), 1, 2); } R(g, '#c8a840', 3, 6, 1, 1); R(g, '#c8a840', 11, 8, 1, 1); }
    else if (v === 1) for (let i = 0; i < 12; i++) R(g, i % 3 ? '#d8c07a' : '#b8a060', (h2(i, 1, 1940) * 14 | 0) + 1, (h2(i, 2, 1940) * 12 | 0) + 2, 1, 1);
    else { blob(g, 8, 11, 5, 3.5, 1941, [OUT, '#8a7458', '#a89270', '#c4ae8a']); R(g, '#14141a', 6, 10, 2, 2); }
    if (f) R(g, '#ffe08a', 7, 1, 2, 2);   // 一閃：這裡有東西
  });
  // 取水的冰窟窿：鑿開的洞、一根木架、吊桶
  defObj(O.ZB_ICEHOLE, 16, 22, 1, 2, (g, v, f) => {
    blob(g, 8, 16, 6, 4.4, 1942, ['#e8f3f7', '#f6fbfd', '#dbeaf0', '#ffffff']); blob(g, 8, 16, 4.2, 3, 1943, ['#0e1e2a', '#14283a', '#1a3448', '#20405a']); R(g, '#5a88a6', 6 + f, 16, 3, 1);
    for (const x of [2, 13]) { R(g, OUT, x, 2, 2, 14); R(g, '#6a5440', x, 3, 1, 12); } R(g, OUT, 2, 2, 13, 2); R(g, '#7a6248', 3, 2, 11, 1);
    R(g, '#c8c0b0', 8, 4, 1, 6); R(g, OUT, 6, 9, 5, 4); R(g, '#6a5440', 7, 10, 3, 2);
  });
  // 黑甲架
  defObj(O.ZB_ARMOR, 16, 26, 1, 1, (g) => {
    sh(g, 2, 23, 12); R(g, OUT, 7, 4, 2, 21); R(g, '#5a4a38', 7, 5, 1, 19); R(g, OUT, 2, 8, 12, 2);
    R(g, OUT, 3, 9, 10, 11); for (let y = 10; y < 19; y += 2) for (let x = 4; x < 12; x += 2) R(g, (x + y) % 4 ? '#24242c' : '#34343e', x, y, 2, 2); R(g, '#c8a840', 7, 11, 2, 2);
    R(g, OUT, 5, 1, 6, 5); R(g, '#24242c', 6, 2, 4, 3); R(g, '#4a4a56', 6, 2, 4, 1);
  });
  // 糧袋：堆起來的麻袋，蓋著龜蛇印
  defObj(O.ZB_GRAIN, 16, 20, 2, 1, (g, v) => {
    sh(g, 1, 17, 14); const S = v ? [[4, 13], [11, 13], [8, 7]] : [[5, 13], [11, 12]];
    for (const [x, y] of S) { blob(g, x, y, 4, 3.6, 1944 + x + y, [OUT, '#8a7458', '#a89270', '#c4ae8a']); R(g, '#14141a', x - 1, y - 1, 2, 2); R(g, '#6a5a40', x - 1, y - 4, 2, 1); }
  });
  // 路障：原木、尖樁、壓著雪
  defObj(O.ZB_BLOCK, 32, 22, 1, 1, (g) => {
    R(g, 'rgba(30,40,60,.2)', 1, 19, 30, 3);
    for (const [x, y] of [[3, 10], [17, 12], [10, 4]]) { R(g, OUT, x - 2, y, 16, 6); R(g, '#6a5440', x - 1, y + 1, 14, 4); R(g, '#8a6e50', x - 1, y + 1, 14, 1); R(g, '#c4ae8a', x - 2, y + 1, 2, 3); R(g, '#eef3f6', x - 1, y, 13, 1); }
    for (const x of [2, 12, 22, 29]) { R(g, OUT, x, 2, 2, 17); R(g, '#7a6248', x, 3, 1, 15); R(g, '#c4ae8a', x, 1, 1, 2); }
  });
  OBJSPR[O.ZB_BLOCK].ox = 0;
  // 告示牌：黑木牌、白紙、紅印
  defObj(O.ZB_BOARD, 16, 26, 1, 1, (g) => {
    sh(g, 2, 23, 12); for (const x of [2, 12]) { R(g, OUT, x, 6, 2, 18); R(g, '#3a2e24', x, 7, 1, 16); }
    R(g, OUT, 0, 2, 16, 14); R(g, '#24242c', 1, 3, 14, 12); R(g, '#e8e6de', 2, 4, 12, 10);
    for (let y = 6; y < 13; y += 2) R(g, '#5a5a62', 3, y, 9 - (y % 4), 1); R(g, '#b8322a', 10, 11, 3, 2); R(g, '#eef3f6', 0, 1, 16, 2);
  });
  // 雪堆（走得過去：鬆雪）
  defObj(O.ZB_SNOWPILE, 16, 12, 3, 1, (g, v) => {
    const s = [[8, 8, 7, 3.4], [6, 8, 5, 3], [9, 7, 6, 3.8]][v];
    blob(g, s[0], s[1], s[2], s[3], 1950 + v, ['#b8c4ce', '#d4dde4', '#e8eef2', '#f8fafc']); if (v === 2) R(g, '#8a7458', 5, 6, 1, 3);
  });
  // 城門（夜裡關上）：0 南北門（橫）、1 東西門（直）
  defObj(O.ZB_GATE, 16, 28, 2, 1, (g, v) => {
    if (!v) { R(g, OUT, 0, 4, 16, 24); R(g, '#2a2a30', 1, 5, 14, 22); for (let x = 1; x < 15; x += 4) R(g, '#1e1e24', x, 5, 1, 22); for (const y of [9, 17, 24]) { R(g, '#4a4c56', 1, y, 14, 1); for (let x = 3; x < 15; x += 4) R(g, '#9aa2ac', x, y, 1, 1); } }
    else { R(g, OUT, 4, 0, 8, 28); R(g, '#2a2a30', 5, 1, 6, 26); for (let y = 4; y < 27; y += 5) { R(g, '#4a4c56', 5, y, 6, 1); R(g, '#9aa2ac', 7, y, 1, 1); } }
    R(g, '#eef3f6', v ? 4 : 0, v ? 0 : 4, v ? 8 : 16, 1);
  });
  OBJSPR[O.ZB_GATE].oy = -12;
  // 門樓：黑石的方墩，頂上垛口與一盆火
  defObj(O.ZB_GTOWER, 16, 44, 1, 3, (g, v, f) => {
    sh(g, 0, 41, 16); R(g, OUT, 0, 10, 16, 32); R(g, '#34363e', 1, 11, 14, 30); R(g, '#40424c', 1, 11, 3, 30); R(g, '#24262e', 12, 11, 3, 30); for (let y = 15; y < 41; y += 5) R(g, '#24262e', 1, y, 14, 1);
    R(g, OUT, 5, 26, 6, 6); R(g, '#c8a840', 6, 27, 4, 4); R(g, '#14141a', 7, 28, 2, 2);   // 小銅牌
    for (const x of [0, 6, 12]) { R(g, OUT, x, 6, 4, 5); R(g, '#40424c', x + 1, 7, 2, 3); R(g, '#eef3f6', x, 5, 4, 2); }
    flame(g, 5, 9, f % 2, 1); R(g, '#3a3a44', 4, 8, 7, 2);
  });
  OBJSPR[O.ZB_GTOWER].oy = -28;
  // 鼓樓：三格見方的黑石台，台上一面大鼓、四角火盆（不畫屋頂）
  defObj(O.ZB_DRUM, 48, 60, 1, 3, (g, v, f) => {
    R(g, 'rgba(30,40,60,.24)', 2, 56, 44, 4);
    R(g, OUT, 1, 22, 46, 36); R(g, '#34363e', 2, 23, 44, 34); for (let y = 28; y < 57; y += 6) { R(g, '#24262e', 2, y, 44, 1); for (let x = (y % 12 ? 4 : 10); x < 46; x += 12) R(g, '#24262e', x, y - 5, 1, 5); }
    R(g, OUT, 17, 40, 14, 17); R(g, '#14141a', 18, 41, 12, 16);   // 拱門洞
    R(g, OUT, 0, 6, 48, 18); R(g, '#5a5e68', 1, 7, 46, 16); R(g, '#6a6e78', 1, 7, 46, 2); for (let x = 1; x < 47; x += 6) R(g, '#4a4e58', x, 9, 1, 14);   // 台面
    for (let x = 0; x < 48; x += 6) { R(g, OUT, x, 2, 4, 6); R(g, '#40424c', x + 1, 3, 2, 4); R(g, '#eef3f6', x, 1, 4, 2); }   // 垛口
    blob(g, 24, 14, 9, 6.5, 1960, [OUT, '#6a2a22', '#8a3a2a', '#a84a32']); blob(g, 24, 13, 7, 4.8, 1961, ['#c8b090', '#d8c4a4', '#e8d8bc', '#f4ead4']); R(g, '#c8a840', 15, 14, 18, 1);   // 大鼓
    for (const x of [21, 26]) { R(g, OUT, x, 4 + (f === 1 && x === 21 ? 1 : 0), 2, 7); R(g, '#8a6a48', x, 5, 1, 5); }
    for (const x of [4, 41]) { R(g, '#3a3a44', x, 18, 5, 3); flame(g, x, 18, (f + x) % 2, 0); }
    R(g, OUT, 18, 26, 12, 10); R(g, '#14141a', 19, 27, 10, 8); emb(g, 20, 27, 2);
  });
  OBJSPR[O.ZB_DRUM].ox = 0; OBJSPR[O.ZB_DRUM].oy = -44;
  // 沙盤：大木案上堆著冰牆的模型
  defObj(O.ZB_SAND, 32, 20, 1, 1, (g) => {
    R(g, 'rgba(30,40,60,.2)', 1, 17, 30, 3); R(g, OUT, 1, 3, 30, 14); R(g, '#8a6a48', 2, 4, 28, 12); R(g, '#d8c8a0', 3, 5, 26, 10);
    R(g, '#c6e1ee', 3, 5, 26, 2); R(g, '#86b6cc', 3, 7, 26, 1); for (const x of [6, 13, 20, 26]) { R(g, '#3e4048', x, 9, 2, 3); R(g, '#c8442a', x, 8, 2, 1); }
    for (const [x, y] of [[9, 12], [17, 11], [23, 13]]) { R(g, '#14141a', x, y - 3, 1, 4); R(g, '#14141a', x + 1, y - 3, 2, 2); }
    for (const x of [3, 27]) { R(g, OUT, x, 16, 2, 4); }
  });
  OBJSPR[O.ZB_SAND].ox = 0;
}
{ const BR0 = buildRoadSprites; buildRoadSprites = function () { BR0(); buildZhenbeiSprites(); }; }

/* ---------- 敵人（借瘴澤的 zz 路子：名字帶 zb_ 的由這裡畫） ---------- */
// 窫窳：狀如牛而赤身、人面、馬足；山𤟤：狀如犬而人面，見人則笑；霧影：牆外翻過來的東西，一團黑霧裡兩點白
const ZB_SPR = {
  yayu: [[
    '................',
    '..oo........oo..',
    '..oRo......oRo..',
    '...oRRoooooRo...',
    '...oRffffffRo...',
    '...offkffkffo...',
    '...offffffffo...',
    '....ofmmmmfoooo.',
    '..ooRRRRRRRRRRRo',
    '.oRRRRRRRRRRRRRo',
    '.oRrRRRRRRRRrRRo',
    '.orrrrrrrrrrrrro',
    '..ohhoohhoohhoho',
    '..ohhoohhoohhoho',
    '..oHHo.oHHooHHo.',
    '..ooo..ooo.ooo..'], [
    '................',
    '..oo........oo..',
    '..oRo......oRo..',
    '...oRRoooooRo...',
    '...oRffffffRo...',
    '...offkffkffo...',
    '...offffffffo...',
    '....ofmMMmfoooo.',
    '..ooRRRRRRRRRRRo',
    '.oRRRRRRRRRRRRRo',
    '.oRrRRRRRRRRrRRo',
    '.orrrrrrrrrrrrro',
    '..ohhoohho.ohhoo',
    '..ohho.ohho.ohho',
    '..oHHo.oHHo.oHHo',
    '..ooo..ooo..ooo.']],
  shanhui: [[
    '................',
    '................',
    '..o.o...........',
    '.oaoao..........',
    '.offffo.........',
    '.ofkfkfo........',
    '.offffff........',
    '.ofmmmmfoooooo..',
    '..offffaaaaaaao.',
    '...oaaaaaaaaaaao',
    '...oaAaaaaaaAao.',
    '...oaaaaaaaaaao.',
    '...oao.oao.oao..',
    '...oao.oao.oao..',
    '...ooo.ooo.ooo..',
    '................'], [
    '................',
    '..o.o...........',
    '.oaoao..........',
    '.offffo.........',
    '.ofkfkfo........',
    '.offffff........',
    '.ofmMMmfoooooo..',
    '..offffaaaaaaao.',
    '...oaaaaaaaaaaao',
    '...oaAaaaaaaAao.',
    '...oaaaaaaaaaao.',
    '..oao..oao..oao.',
    '..oao...oao.oao.',
    '..ooo...ooo.ooo.',
    '................',
    '................']],
  shadow: [[
    '......ssss......',
    '....ssddddss....',
    '...sddddddddss..',
    '...sdwdddwddds..',
    '..sddddddddddds.',
    '..sdddddddddds..',
    '.sddddddddddds..',
    '.sdddddddddddds.',
    '..sddddddddddds.',
    '..sddddddddddds.',
    '...sdddddddddds.',
    '...sddsdddsddds.',
    '....sd.sdd.sdds.',
    '.....s..sd..ss..',
    '.........s......',
    '................'], [
    '.......ssss.....',
    '.....ssddddss...',
    '....sddddddddss.',
    '....sdwdddwddds.',
    '...sddddddddddds',
    '...sdddddddddds.',
    '..sddddddddddds.',
    '..sdddddddddddds',
    '.sddddddddddds..',
    '.sddddddddddds..',
    '..sdddddddddds..',
    '..sddsdddsddds..',
    '...sd.sdd.sdds..',
    '....s..sd..ss...',
    '........s.......',
    '................']]
};
const ZB_PAL = {
  yayu: { o: OUT, R: '#b8322a', r: '#7a1e1a', f: '#e0b894', k: '#1a1a1a', m: '#8a3a32', M: '#2a1414', h: '#6a2a22', H: '#2a2420' },
  shanhui: { o: OUT, a: '#8a8a7a', A: '#6a6a5a', f: '#d8b894', k: '#1a1a1a', m: '#f4f0e6', M: '#8a3a32' },
  shadow: { s: 'rgba(40,46,60,.55)', d: 'rgba(16,18,26,.88)', w: '#eef6fa' }
};
const ZB_SPRC = {};
function zbSprite(id, now) {
  const fs = ZB_SPR[id], sp = id === 'shanhui' ? 260 : id === 'shadow' ? 700 : 460, f = ((now / sp) | 0) % fs.length, key = id + f;
  if (!ZB_SPRC[key]) { const [c, g] = mkc(16, 16); PX(g, fs[f], ZB_PAL[id], 0, 0); ZB_SPRC[key] = c; }
  return ZB_SPRC[key];
}
Object.assign(FOE_SPR, { zb_yayu: { zz: 'zb_yayu' }, zb_shanhui: { zz: 'zb_shanhui' }, zb_shadow: { zz: 'zb_shadow' },
  zb_desert: { head: 'band', hair: '#2a2420', skin: 2, body: 'leather', cloth: '#2a2a34', pants: '#1e1e24', hand: 'saber', back: 'bundle', build: 'thin', scar: 1, snowy: 1 } });
{ const ZS0 = zzSprite; zzSprite = function (id, now) { return /^zb_/.test(id) ? zbSprite(id.slice(3), now) : ZS0(id, now); }; }

/* ---------- 物品圖示（16×16，接 icons_fix.js 的 ICON_FIX） ---------- */
const ZB_ICON = {
  zb_coat: [['................', '....ooo..ooo....', '...oWWWooWWWo...', '..okkkkWWkkkko..', '.okkkkkWWkkkkko.', 'okkKkkkWWkkkKkko', 'okkokkkWWkkkokko', 'oWWokkkWWkkkoWWo', 'oWWokkkWWkkkoWWo', '.oo.kkkWWkkk.oo.', '....kkkWWkkk....', '....kBkWWkBk....', '....oWWWWWWo....', '....oooooooo....', '................', '................'], { W: '#e8eef2', k: '#24304a', K: '#34405a', B: '#c8a840' }],
  zb_nu: [['................', '.......oo.......', '......oSSo......', 'oo...ooSSoo...oo', 'obo.obbSSbbo.obo', '.obobbbSSbbbobo.', '..obbooSSoobbo..', '...oo..SS..oo...', '.......SS.......', '......oSSo......', '......obbo......', '......obbo......', '......obbo......', '.......oo.......', '................', '................'], { S: '#9aa2ac', b: '#6a5440' }],
  zb_bolt: [['................', '..o.............', '.oSo............', '..oSo...........', '...obo..........', '....obo.........', '.....obo........', '......obo.......', '.......obo......', '........obo.....', '.........oWo....', '........oWoWo...', '.........oWo....', '..........o.....', '................', '................'], { S: '#c6ccd4', b: '#7a6248', W: '#e8eef2' }],
  zb_yao: [['................', '.......oo.......', '......oRRo......', '.......oo.......', '.....oooooo.....', '....oKKKKKKo....', '...oKKKKKKKKo...', '...oKkkkkkKKo...', '...oKkRRRkKKo...', '...oKkRYRkKKo...', '...oKkRRRkKKo...', '...oKkkkkkKKo...', '...oKKKKKKKKo...', '....oooooooo....', '................', '................'], { K: '#3a3a44', k: '#24242c', R: '#c8442a', Y: '#f6b23c' }],
  zb_yan: [['................', '................', '...oooooooooo...', '..oKKKKKKKKKKo..', '..oKkkkkkkkkKo..', '..oKkWkkkkkkKo..', '..oKkkkkkkkkKo..', '..oKKKKKKKKKKo..', '..oKKKkkkkKKKo..', '..oKKkbbbbkKKo..', '..oKKkbbbbkKKo..', '..oKKKkkkkKKKo..', '..oKKKKKKKKKKo..', '...oooooooooo...', '................', '................'], { K: '#3a3c44', k: '#1a1c22', W: '#8a96a2', b: '#0e0e12' }],
  zb_li: [['................', '.......o........', '......oGo.......', '.......oo.......', '.....oooooo.....', '....oYYYYYYo....', '...oYYWYYYYYo...', '...oYWYYYYYYo...', '..oYYYYYYYYYYo..', '..oYYYYYYYYYYo..', '..oYYYYYYYYyYo..', '..oYYYYYYYYyYo..', '...oYYYYYYyyo...', '....oyyyyyyo....', '.....oooooo.....', '................'], { Y: '#8a6a3a', y: '#5a4428', W: '#d8e4ec', G: '#4a6a3a' }],
  zb_zhuan: [['................', '................', '................', '...oooooooooo...', '..oYYYYYYYYYYo..', '.oYyYYYYYYyYYYo.', '.oYYYYkkYYYYYYo.', '.oYYYkkkkYYYyYo.', '.oYyYYkkYYYYYYo.', '.oYYYYYYYYyYYYo.', '.oyyyyyyyyyyyyo.', '..oyyyyyyyyyyo..', '...oooooooooo...', '................', '................', '................'], { Y: '#c4a46a', y: '#8a7046', k: '#24242c' }],
  zb_jiu: [['................', '......oooo......', '......oRRo......', '.......oo.......', '......oWWo......', '.....oWWWWo.....', '....oWWWWWWo....', '...oWWWWWWWWo...', '...oWkkkkkkWo...', '...oWkWWWWkWo...', '...oWkkkkkkWo...', '...oWWWWWWWWo...', '...owWWWWWWwo...', '....owwwwwwo....', '.....oooooo.....', '................'], { W: '#d8dce2', w: '#9aa2ac', k: '#24242c', R: '#b5382c' }],
  zb_pai: [['................', '.....oooooo.....', '....oBBBBBBo....', '....oBkkkkBo....', '....oyyyyyyo....', '....oykkkkyo....', '....oyk..kyo....', '....oykkkkyo....', '....oyyyyyyo....', '....oyykkyyo....', '....oyyyyyyo....', '....oyyyyyyo....', '.....oooooo.....', '................', '................', '................'], { y: '#c4a46a', k: '#24242c', B: '#4b4640' }],
  zb_yaopai: [['................', '......oooo......', '.....o.oo.o.....', '....oKKKKKKo....', '...oKkkkkkkKo...', '...oKkgGGgkKo...', '...oKgGyGGgKo...', '...oKkGGGgyKo...', '...oKkkhkhkKo...', '...oKkkkkkkKo...', '....oKKKKKKo....', '.....oooooo.....', '.......oo.......', '.......RR.......', '......R..R......', '................'], { K: '#c8a840', k: '#14141a', g: '#2a4a2a', G: '#4a7a42', y: '#c8a840', h: '#6a8a5a', R: '#b8322a' }],
  zb_ling: [['................', '..oooooooooooo..', '..oWWWWWWWWWWo..', '..oWkWkkWkkWWo..', '..oWWWWWWWWWWo..', '..oWkkWkWkkWWo..', '..oWWWWWWWWWWo..', '..oWkWkkkWWWWo..', '..oWWWWWWWWWWo..', '..oWWWWWRRRRWo..', '..oWWWWWRRRRWo..', '..oWWWWWWWWWWo..', '..oooooooooooo..', '.....oKKKKo.....', '................', '................'], { W: '#e8e6de', k: '#3a3a40', R: '#b8322a', K: '#14141a' }],
  zb_tiao: [['................', '................', '...oooooooooo...', '...oWWWWWWWWo...', '...oWkkkWkkWo...', '...oWWWWWWWWo...', '...oWkkWkkkWo...', '...oWWWWWWWWo...', '...oWkkkkWWWo...', '...oWWWWWRRWo...', '...oWWWWWRRWo...', '...oooooooooo...', '................', '................', '................', '................'], { W: '#e8e0cc', k: '#5a5048', R: '#b8322a' }]
};
for (const id in ZB_ICON) ICON_FIX[id] = () => fixPX(ZB_ICON[id][0].map(r => r.slice(0, 16)), Object.assign({ o: '#0d0c0a' }, ZB_ICON[id][1]));
