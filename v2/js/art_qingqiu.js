'use strict';
/* V2-RB 青丘的畫：地（落滿紅葉的林地、苔綠的小徑、鎮上的青石板；四季都是紅葉，冬天葉上一層薄霜），
 * 物件（紅葉樹、紅葉矮叢、燈籠柱、狐市的矮桌攤、狐火、九尾石、供品、竹籬笆、棪木果樹、封路的灰堆木牌、酒甕、磨玉的砣、朱雀旗、流民、南口關的關門、
 * 採集點：紅葉、水玉、灌灌羽、野棪木），白牆（WALL_H 在這張圖換成白灰牆、暗紅木樑，窗是木格窗，牆面每三格簷下掛一盞紙燈），
 * 四種敵人（九尾狐幼、白猿、灌灌、赤鱬）、狐面（戴在人臉上）、八樣物品圖示（16×16），
 * 畫面特效（白天飄落的紅葉；夜裡簷下燈籠的暖光、狐市攤上青白的燈、林間遊走的藍色狐火、狐商腳下多一條尾巴的影子）。
 * 物件編號 2200–2229；地 120–122（第 32 批五區同時做，避開別人可能接著往下編的號）。 */
Object.assign(G, { QK_LEAF: 120, QK_MOSS: 121, QK_SLATE: 122 });
Object.assign(GC, { [G.QK_LEAF]: '#9a3424', [G.QK_MOSS]: '#5e7a3c', [G.QK_SLATE]: '#6a7a80' });   // 小地圖的地色
Object.assign(O, { QK_MAPLE: 2200, QK_MAPLES: 2201, QK_LANTERN: 2202, QK_STALL: 2203, QK_WISP: 2204, QK_STONE9: 2205, QK_OFFER: 2206, QK_FENCE: 2207,
  QK_YAN: 2208, QK_SEALED: 2209, QK_WINEJAR: 2210, QK_JADEWHEEL: 2211, QK_ZQFLAG: 2212, QK_REFUGEE: 2213, QK_PASSGATE: 2214,
  GN_QKLEAF: 2215, GN_QKJADE: 2216, GN_QKFEATHER: 2217, GN_QKYAN: 2218 });
(function () {
  const d = (id, n, b, l, t, mini) => { ODEF[id] = { n, b: !!b, s: false, l: l || 0, t: t || '' }; if (mini) ODEF[id].mini = mini; };
  d(O.QK_MAPLE, '紅葉樹', 1, 0, '一年四季都是紅的。鎮上的人說，是狐住在林子裡的緣故。', '#6a1a16');
  d(O.QK_MAPLES, '紅葉矮叢', 1, 0, '矮矮的一叢，葉子紅得發亮。', '#b8401e');
  d(O.QK_LANTERN, '燈籠柱', 1, 3, '木柱頂上掛一盞紙燈籠，入夜就點上。', '#e8a040');
  d(O.QK_STALL, '狐市的攤子', 1, 2, '', '#cfe4f0');
  d(O.QK_WISP, '狐火', 1, 0, '', '#7ac8ff');
  d(O.QK_STONE9, '九尾石', 1, 0, '', '#9a9488');
  d(O.QK_OFFER, '供品', 1, 0, '', '#d8a040');
  d(O.QK_FENCE, '竹籬笆', 1, 0, '竹子劈開編的籬笆，有幾處被扒開又補上。', '#9a8a4a');
  d(O.QK_YAN, '棪木', 1, 0, '果樹不高，枝上掛著紅紫色的果子，像小棗。', '#7a3a4a');
  d(O.QK_SEALED, '封路的木牌', 1, 0, '', '#8a8a8a');
  d(O.QK_WINEJAR, '酒甕', 1, 0, '一排封著紅布的大甕，桂花的甜味從泥封裡滲出來。');
  d(O.QK_JADEWHEEL, '磨玉的砣', 1, 0, '踩著踏板轉的石砣，旁邊一碗水，水裡沉著磨下來的玉粉。');
  d(O.QK_ZQFLAG, '朱雀旗', 1, 0, '紅底的旗，上頭一隻展翅的朱雀。南邊來的兵插的。', '#c83a2a');
  d(O.QK_REFUGEE, '流民', 1, 0, '', '#a08a6a');
  d(O.QK_PASSGATE, '南口關', 1, 0, '', '#5a4a3a');
  d(O.GN_QKLEAF, '紅葉', 0); d(O.GN_QKJADE, '水玉', 1); d(O.GN_QKFEATHER, '灌灌羽', 0); d(O.GN_QKYAN, '野棪木', 1);
})();

/* ---------- 地 ---------- */
const QK_LEAFC = ['#6e2418', '#8a2a1e', '#a8361f', '#c4502a', '#d87a34', '#e8a040', '#b8322a'];
const qkSoil = ['#4a281c', '#56301f', '#603624', '#4e2c22'];
const QKG = { slate: ['#56666c', '#62727a', '#6e8088', '#7a8c92'], moss: ['#44602e', '#4e6a34', '#5a7a3c', '#688a44'] };
function qingqiuGround(g) {
  const W = MW * 16, H = MH * 16, img = g.getImageData(0, 0, W, H), dd = img.data, cache = {};
  const col = (h) => cache[h] || (cache[h] = rgb(h));
  const own = (t) => t === G.QK_LEAF || t === G.QK_MOSS || t === G.QK_SLATE;
  const frost = SEASON === 3;
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
    const t0 = GR[K(px >> 4, py >> 4)]; if (!own(t0)) continue;
    // 邊界抖一抖：照雜訊偏幾格去取地，交界一團一團地咬進去，不是方塊（只在自己的三種地之間）
    const jx = Math.round((vnoise(px / 9, py / 9, 2201) - .5) * 12), jy = Math.round((vnoise(px / 9, py / 9, 2202) - .5) * 12);
    const qx = clamp((px + jx) >> 4, 0, MW - 1), qy = clamp((py + jy) >> 4, 0, MH - 1), tq = GR[K(qx, qy)], t = own(tq) ? tq : t0;
    const o = (py * W + px) * 4, X = px / 16, Y = py / 16, n = vnoise(X / 1.3, Y / 1.3, 2203) * .6 + h2(px, py, 2204) * .4;
    let c;
    if (t === G.QK_SLATE) {   // 青石板：錯縫的長條石，縫裡長一點苔
      const row = Math.floor(py / 7), off = (row % 2) * 6, sx = Math.floor((px + off) / 12), lx = (px + off) % 12, ly = py % 7;
      const tone = QKG.slate[(h2(sx, row, 2205) * 4) | 0];
      c = lx === 0 || ly === 0 ? (h2(px, py, 2206) > .7 ? '#4a5e36' : '#3e484e') : ly === 1 || lx === 1 ? shade(tone, 1.08) : tone;
      if (lx > 1 && ly > 1 && h2(px >> 1, py >> 1, 2207) > .93) c = shade(tone, .9);
    } else if (t === G.QK_MOSS) {   // 苔徑：踩實的土上一層苔
      c = QKG.moss[n < .3 ? 0 : n < .55 ? 1 : n < .8 ? 2 : 3];
      if (vnoise(X * 2.2, Y * 2.2, 2208) > .72) c = '#6a5438';   // 露出來的土
    } else c = qkSoil[n < .3 ? 0 : n < .6 ? 1 : n < .85 ? 2 : 3];   // 紅葉林地的底：深褐的土，上面再撒葉子
    const q = col(c); dd[o] = q[0]; dd[o + 1] = q[1]; dd[o + 2] = q[2]; dd[o + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  // 落葉：林地鋪得密、苔徑稀、石板只在邊上幾片；一片葉 2–3 像素，左上亮、右下暗
  for (let ty = 0; ty < MH; ty++) for (let tx = 0; tx < MW; tx++) {
    const t = GR[K(tx, ty)]; if (!own(t)) continue;
    const n = t === G.QK_LEAF ? 22 : t === G.QK_MOSS ? 5 : 2, px = tx * 16, py = ty * 16;
    for (let i = 0; i < n; i++) {
      const x = px + (h2(tx * 31 + i, ty, 2210) * 15 | 0), y = py + (h2(tx, ty * 31 + i, 2211) * 15 | 0), c = QK_LEAFC[(h2(tx + i, ty - i, 2212) * QK_LEAFC.length) | 0], s = h2(i, tx + ty, 2213);
      if (s < .4) { R(g, c, x, y, 2, 1); R(g, shade(c, .75), x + 1, y + 1, 1, 1); }
      else if (s < .75) { R(g, c, x, y, 1, 2); R(g, shade(c, 1.15), x, y, 1, 1); R(g, shade(c, .7), x + 1, y + 1, 1, 1); }
      else { R(g, c, x, y, 2, 2); R(g, shade(c, 1.2), x, y, 1, 1); R(g, shade(c, .65), x + 1, y + 1, 1, 1); }
      if (frost && h2(x, y, 2214) < .45) R(g, '#e4ecf0', x, y, 1, 1);   // 冬天：葉上一點白霜
    }
    if (t === G.QK_LEAF && h2(tx, ty, 2215) < .12) { const x = px + 3 + (h2(tx, ty, 2216) * 9 | 0), y = py + 3 + (h2(tx, ty, 2217) * 9 | 0); R(g, '#3a2418', x, y, 4, 1); R(g, '#5a3a24', x, y - 1, 3, 1); }   // 枯枝
    if (frost && t !== G.QK_SLATE) for (let i = 0; i < 6; i++) R(g, 'rgba(228,236,242,.55)', px + (h2(tx, ty * 7 + i, 2218) * 16 | 0), py + (h2(tx * 7 + i, ty, 2219) * 16 | 0), 1, 1);
  }
}

/* ---------- 白牆：WALL_H 在這張圖換成白灰牆、暗紅木樑；窗換成木格窗；牆面每三格簷下掛一盞紙燈 ---------- */
const QK_WALL = { top: '#3a3036', top2: '#4e4448', top3: '#2a2228', face: '#f0ece2', face2: '#d8d2c4', beam: '#6a2e22', kind: 'tile', tile: '#3e3a40' };
const qkEave = (tx, ty) => tx % 3 === 1 && OB[K(tx, ty)] === O.WALL_H && !(ty < MH - 1 && isWallObj(OB[K(tx, ty + 1)]));   // 掛燈的那幾格牆面（朝南的牆面）
{ const dw = drawWall; drawWall = function (g, type, sx, sy, tx, ty, southWall, win) {
  if (CUR_MAP !== 'qingqiu' || (type !== O.WALL_H && type !== O.WIN_H)) return dw(g, type, sx, sy, tx, ty, southWall, win);
  const P0 = WALLPAL[O.WALL_H]; WALLPAL[O.WALL_H] = QK_WALL;
  try { dw(g, type, sx, sy, tx, ty, southWall, win); } finally { WALLPAL[O.WALL_H] = P0; }
  if (southWall) return;
  if (type === O.WIN_H) {   // 木格窗：糊紙，夜裡有人就透黃光
    const paper = win === 1 ? '#ffd88a' : win === 2 ? '#4a4258' : '#efe6cc';
    R(g, OUT, sx + 2, sy + 1, 12, 12); R(g, '#6a2e22', sx + 3, sy + 2, 10, 10); R(g, paper, sx + 4, sy + 3, 8, 8);
    for (const i of [6, 9]) { R(g, '#6a2e22', sx + i, sy + 3, 1, 8); R(g, '#6a2e22', sx + 4, sy + i - 1, 8, 1); }
    R(g, '#8a4a34', sx + 3, sy + 12, 10, 1);
    return;
  }
  if (qkEave(tx, ty)) {   // 簷下的紙燈：一根細繩、圓肚的紅燈、上下兩道黑邊、底下一撮穗
    R(g, '#2a2018', sx + 7, sy - 2, 1, 3);
    R(g, OUT, sx + 4, sy + 1, 7, 7); R(g, '#c8402a', sx + 5, sy + 2, 5, 5); R(g, '#e8703a', sx + 5, sy + 2, 2, 4); R(g, '#ffc860', sx + 6, sy + 3, 1, 2);
    R(g, '#2a2018', sx + 5, sy + 1, 5, 1); R(g, '#2a2018', sx + 5, sy + 7, 5, 1); R(g, '#e8b040', sx + 7, sy + 8, 1, 2);
  }
}; }

/* ---------- 物件 ---------- */
const QK_CROWN = [['#4a1014', '#7a1a1c', '#a82c22', '#d4502e'], ['#5a2010', '#94381a', '#c85a24', '#ec9838'], ['#3e1018', '#6a1822', '#962828', '#c8463a']];
function qkFrost(c, seed) {   // 冬天：受光的葉尖一層薄霜（比雪輕）
  if (SEASON !== 3) return;
  const g = c.getContext('2d'), w = c.width, h = c.height, im = g.getImageData(0, 0, w, h), d = im.data, a = (x, y) => y < 0 ? 0 : d[(y * w + x) * 4 + 3];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (a(x, y) === 255 && a(x, y - 1) < 255 && h2(x, y, seed) < .5) { const o = (y * w + x) * 4; d[o] = 226; d[o + 1] = 234; d[o + 2] = 240; }
  g.putImageData(im, 0, 0);
}
function buildQingqiuSprites() {
  const shadow = (g, x, y, w) => { R(g, 'rgba(30,10,10,.2)', x + 1, y, w - 2, 1); R(g, 'rgba(30,10,10,.26)', x, y + 1, w, 1); };
  const wood = ['#3e2418', '#5e3422', '#7a4a30', '#9a6440'];
  // 紅葉樹：灰褐的樹幹，樹冠一大團紅葉，邊上幾片往外翹；三種紅
  defObj(O.QK_MAPLE, 24, 34, 3, 1, (g, v) => {
    shadow(g, 4, 31, 16); R(g, OUT, 9, 19, 6, 14); R(g, '#5a4438', 10, 19, 4, 13); R(g, '#76604e', 10, 21, 1, 10); R(g, '#3e2e26', 13, 19, 1, 13); R(g, '#5a4438', 8, 30, 2, 2); R(g, '#5a4438', 14, 30, 2, 2);
    blob(g, 12, 12, 11, 10.5, 2230 + v, QK_CROWN[v], 1);
    blob(g, 7, 9, 5, 4.5, 2233 + v, QK_CROWN[v], 1); blob(g, 17, 10, 5, 4.5, 2236 + v, QK_CROWN[v], 1);
    for (const [x, y] of [[1, 12], [22, 13], [5, 2], [18, 3], [12, 0]]) { R(g, QK_CROWN[v][2], x, y, 2, 1); R(g, QK_CROWN[v][1], x + 1, y + 1, 1, 1); }
    for (let i = 0; i < 7; i++) R(g, '#f0b050', 4 + (h2(i, v, 2239) * 15 | 0), 4 + (h2(v, i, 2239) * 12 | 0), 1, 1);   // 透光的葉尖
  });
  // 紅葉矮叢
  defObj(O.QK_MAPLES, 16, 14, 2, 1, (g, v) => { shadow(g, 2, 11, 12); blob(g, 8, 7, 7.5, 5.8, 2240 + v, QK_CROWN[v + 1], 1); R(g, '#f0b050', 5 + v, 4, 1, 1); });
  // 燈籠柱：木柱、橫桿、一盞紅紙燈（兩格：燭火晃）
  defObj(O.QK_LANTERN, 16, 34, 1, 2, (g, v, f) => {
    shadow(g, 4, 32, 8); R(g, OUT, 6, 4, 3, 29); R(g, wood[2], 7, 5, 1, 27); R(g, OUT, 5, 4, 9, 2); R(g, wood[3], 6, 4, 7, 1);
    R(g, '#2a2018', 11, 6, 1, 2);
    R(g, OUT, 8, 8, 7, 9); R(g, '#c8402a', 9, 9, 5, 7); R(g, f ? '#f08a44' : '#e8703a', 9, 10, 2, 5); R(g, '#ffd070', 10, 11, 1, 3);
    R(g, '#2a2018', 9, 8, 5, 1); R(g, '#2a2018', 9, 16, 5, 1); R(g, '#e8b040', 11, 17, 1, 2);
  });
  // 狐市的攤子：一張矮桌鋪青布，擺著幾樣貨，桌角一盞青白的燈（兩格）
  defObj(O.QK_STALL, 16, 20, 3, 2, (g, v, f) => {
    R(g, 'rgba(10,10,30,.3)', 0, 18, 16, 2);
    R(g, OUT, 0, 9, 16, 5); R(g, '#2e4a5a', 1, 10, 14, 3); R(g, '#3e6070', 1, 10, 14, 1); R(g, '#1e3040', 1, 12, 14, 1);
    for (const x of [1, 13]) { R(g, OUT, x, 13, 2, 6); R(g, wood[1], x, 13, 1, 5); }
    const goods = [[['#d8d0b0', 3, 7, 3, 3], ['#6a9a7a', 8, 6, 3, 4]], [['#c8a040', 3, 6, 4, 4], ['#b8b8c8', 8, 8, 4, 2]], [['#a85a3a', 3, 7, 3, 3], ['#9ac8b0', 8, 7, 2, 3]]][v];
    for (const [c, x, y, w, h] of goods) { R(g, OUT, x - 1, y - 1, w + 2, h + 2); R(g, c, x, y, w, h); R(g, shade(c, 1.25), x, y, w, 1); }
    R(g, OUT, 12, 2, 4, 8); R(g, '#e8f4ff', 13, 3, 2, 6); R(g, f ? '#a8d8ff' : '#c8e8ff', 13, 4, 2, 3); R(g, '#ffffff', 13, 4, 1, 1); R(g, '#2a2a3a', 13, 2, 2, 1);
  });
  // 狐火：一團藍火（亮光另外在特效裡畫）
  defObj(O.QK_WISP, 16, 16, 1, 2, (g, v, f) => {
    const y = f ? 4 : 5;
    R(g, '#3a7ad8', 6, y + 2, 5, 5); R(g, '#6ab0ff', 7, y + 1, 3, 5); R(g, '#bfe4ff', 7, y + 3, 2, 3); R(g, '#ffffff', 8, y + 4, 1, 1); R(g, '#6ab0ff', 8 - f, y - 1, 1, 2);
  });
  // 九尾石：寬兩格；一塊灰白的大石，九道裂縫從頂上往下散開，石腳長苔
  defObj(O.QK_STONE9, 32, 36, 1, 1, (g) => {
    R(g, 'rgba(30,10,10,.3)', 2, 32, 28, 3);
    blob(g, 16, 20, 14, 14, 2250, ['#4a4640', '#7a746a', '#9a9488', '#bab4a8']);
    for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i - 4) * .3; for (let s = 2; s < 13; s++) { const x = Math.round(16 + Math.cos(a) * s * .95), y = Math.round(8 + Math.sin(a) * -1 + s * .95 + Math.abs(i - 4) * s * .05); R(g, '#3a3630', x, y, 1, 1); if (s % 4 === 0) R(g, '#d0cabe', x + 1, y, 1, 1); } }
    R(g, '#5a7a3c', 4, 28, 6, 2); R(g, '#6e8a44', 5, 27, 3, 1); R(g, '#5a7a3c', 22, 29, 7, 2); R(g, '#c83a2a', 13, 30, 6, 1);   // 苔、繫在石腳的一截紅繩
    R(g, '#e8e2d0', 11, 10, 3, 1); R(g, '#e8e2d0', 9, 13, 2, 1);
  });
  OBJSPR[O.QK_STONE9].ox = 0;
  // 供品：一只粗碗盛著棪木果、一盞小酒、一炷香（兩格：香頭的火一明一暗）
  defObj(O.QK_OFFER, 16, 18, 1, 2, (g, v, f) => {
    R(g, 'rgba(30,10,10,.25)', 2, 15, 12, 2);
    R(g, OUT, 1, 9, 9, 6); R(g, '#c8b898', 2, 10, 7, 4); R(g, '#e0d4b8', 2, 10, 7, 1);
    for (const [x, y] of [[3, 8], [5, 7], [6, 9]]) { R(g, OUT, x - 1, y - 1, 4, 4); R(g, '#8a2a4a', x, y, 2, 2); R(g, '#c85a7a', x, y, 1, 1); }
    R(g, OUT, 10, 10, 5, 5); R(g, '#d8d0c0', 11, 11, 3, 3); R(g, '#e8c060', 11, 11, 3, 1);
    R(g, '#6a4a2a', 12, 2, 1, 8); R(g, f ? '#ffb040' : '#e05a2a', 12, 1, 1, 1); R(g, 'rgba(220,220,230,.5)', 12 + f, 0, 1, 1);
  });
  // 竹籬笆：一排劈開的竹片，兩道橫的
  // 竹籬笆：0、1 橫的一段（竹樁一根根並排、兩道橫竹）；2、3 直的一段（從上往下看是一排樁頭、一道直竹）
  defObj(O.QK_FENCE, 16, 18, 4, 1, (g, v) => {
    const B = ['#7a6a32', '#a89a5a', '#c8b870', '#e0d090'];
    if (v < 2) {
      R(g, 'rgba(30,10,10,.2)', 0, 16, 16, 2);
      for (let x = 0; x < 16; x += 3) { const h = 11 + ((x + v) % 2) * 2; R(g, B[0], x, 17 - h, 1, h); R(g, B[1], x + 1, 17 - h, 1, h); R(g, B[2], x + 1, 17 - h, 1, 1); R(g, B[3], x + 1, 18 - h, 1, 1); }
      for (const y of [8, 13]) { R(g, B[0], 0, y + 1, 16, 1); R(g, B[2], 0, y, 16, 1); }
    } else {
      R(g, 'rgba(30,10,10,.2)', 9, 2, 2, 16);
      R(g, B[0], 8, 0, 1, 18); R(g, B[2], 7, 0, 1, 18);   // 直竹
      for (const y of [2 + (v - 2) * 2, 10 + (v - 2) * 2]) { R(g, B[0], 5, y, 6, 5); R(g, B[1], 6, y, 4, 4); R(g, B[3], 6, y, 2, 1); R(g, B[0], 6, y + 2, 4, 1); }   // 樁頭與竹節
    }
  });
  // 棪木：矮果樹，綠葉裡掛著紅紫的果子（青丘的紅葉不長在果樹上）
  defObj(O.QK_YAN, 20, 28, 2, 1, (g, v) => {
    shadow(g, 3, 25, 14); R(g, OUT, 8, 16, 4, 11); R(g, '#5a4030', 9, 16, 2, 10);
    blob(g, 10, 10, 9, 8, 2260 + v, ['#24401e', '#2e5a26', '#3e7430', '#5a9440'], 1);
    for (let i = 0; i < 8; i++) { const x = 3 + (h2(i, v, 2262) * 13 | 0), y = 5 + (h2(v, i, 2262) * 10 | 0); R(g, OUT, x - 1, y - 1, 3, 3); R(g, '#8a2a4a', x, y, 1, 1); R(g, '#c8507a', x, y, 1, 1); }
  });
  // 封路的木牌：一堆灰白的火山灰埋了半截路，插一塊木牌
  defObj(O.QK_SEALED, 16, 30, 1, 1, (g) => {
    blob(g, 8, 24, 8, 5, 2264, ['#5a5654', '#7a7672', '#9a9690', '#b8b4ae']);
    R(g, OUT, 7, 8, 3, 18); R(g, wood[2], 8, 8, 1, 17); R(g, OUT, 1, 2, 14, 9); R(g, '#9a7a50', 2, 3, 12, 7); R(g, '#b08e60', 2, 3, 12, 1);
    for (const y of [5, 7]) R(g, '#3a2a1a', 4, y, 8, 1);
  });
  // 酒甕：三只封紅布的大甕
  defObj(O.QK_WINEJAR, 16, 18, 1, 1, (g) => {
    shadow(g, 1, 15, 14);
    for (const [x, y] of [[1, 7], [8, 6]]) { blob(g, x + 3.5, y + 5, 3.8, 4.5, 2266 + x, ['#3a2418', '#6a3e24', '#8a5430', '#a8703e']); R(g, OUT, x + 1, y - 1, 5, 3); R(g, '#c83a2a', x + 2, y - 1, 3, 2); R(g, '#e8604a', x + 2, y - 1, 1, 1); }
  });
  // 磨玉的砣：木架上一片圓石砣，一碗水
  defObj(O.QK_JADEWHEEL, 16, 20, 1, 2, (g, v, f) => {
    shadow(g, 1, 17, 14); R(g, OUT, 1, 10, 14, 4); R(g, wood[2], 2, 11, 12, 2); for (const x of [2, 12]) { R(g, OUT, x, 13, 2, 6); R(g, wood[1], x, 13, 1, 5); }
    R(g, OUT, 3, 2, 8, 9); R(g, '#8a8a92', 4, 3, 6, 7); R(g, '#b0b0b8', 4, 3, 6, 2); R(g, '#5a5a62', 6 + f, 5, 2, 2);
    R(g, OUT, 11, 7, 5, 4); R(g, '#7aa8a0', 12, 8, 3, 2); R(g, '#c8e8e0', 12, 8, 1, 1);
  });
  // 朱雀旗：紅底、一隻展翅的鳥（兩格擺動）
  defObj(O.QK_ZQFLAG, 16, 34, 1, 2, (g, v, f) => {
    shadow(g, 4, 32, 6); R(g, OUT, 4, 2, 3, 31); R(g, '#8a6a44', 5, 3, 1, 29);
    for (let y = 3; y < 17; y++) { const sw = Math.round(Math.sin(y / 3 + f * 1.4)); R(g, OUT, 7 + sw, y, 9, 1); R(g, y < 5 || y > 14 ? '#8a2018' : '#c83a2a', 7 + sw, y, 8, 1); }
    PX(g, ['..y.y..', '.yyyyy.', 'yyYYyyy', '..yyy..', '.y.y.y.'], { y: '#f0c040', Y: '#fff0a0' }, 8 + f, 7);
  });
  // 流民：四種（背包袱站著、坐在包袱上、抱孩子的婦人、拄杖的老人），兩格（站著的偶爾晃一下）
  const ppl = [['#8a7a5a', '#4a3a2a', 2], ['#6a6a5a', '#2a2420', 1], ['#7a5a4a', '#3a3028', 0], ['#5a5a50', '#c8c4b8', 2]];
  defObj(O.QK_REFUGEE, 16, 20, 4, 2, (g, v, f) => {
    const [cl, hair, sk] = ppl[v], skin = ['#f0c8a0', '#d8a878', '#b88458'][sk], sit = v === 1, y0 = sit ? 7 : 3 + (f && v !== 3 ? 1 : 0);
    R(g, 'rgba(30,10,10,.25)', 3, 18, 10, 2);
    if (sit) { R(g, OUT, 2, 13, 12, 6); R(g, '#b0986a', 3, 14, 10, 4); R(g, '#8a7448', 3, 17, 10, 1); }   // 坐的包袱
    R(g, OUT, 4, y0 + 5, 8, sit ? 7 : 11); R(g, cl, 5, y0 + 6, 6, sit ? 5 : 9); R(g, shade(cl, .8), 9, y0 + 6, 2, sit ? 5 : 9);   // 身子
    R(g, OUT, 5, y0, 6, 6); R(g, skin, 6, y0 + 1, 4, 4); R(g, hair, 6, y0, 4, 2); R(g, OUT, 7, y0 + 3, 1, 1); R(g, OUT, 9, y0 + 3, 1, 1);   // 頭
    if (v === 0) { R(g, OUT, 9, y0 + 4, 6, 7); R(g, '#c8a870', 10, y0 + 5, 4, 5); R(g, '#a08048', 10, y0 + 8, 4, 1); }   // 背上的包袱
    if (v === 2) { R(g, OUT, 3, y0 + 7, 5, 5); R(g, '#d8c8a0', 4, y0 + 8, 3, 3); R(g, '#f0c8a0', 4, y0 + 8, 2, 2); }   // 懷裡的孩子
    if (v === 3) { R(g, OUT, 12, y0 + 3, 2, 14); R(g, '#8a6a44', 12, y0 + 4, 1, 12); }   // 杖
  });
  // 南口關：寬三格；兩根門柱撐一道橫樑，樑上掛匾「南口」，門洞底下就是路
  defObj(O.QK_PASSGATE, 64, 44, 1, 1, (g) => {
    for (const x of [4, 54]) { R(g, 'rgba(30,10,10,.3)', x - 1, 41, 9, 3); R(g, OUT, x, 6, 6, 36); R(g, '#6a4a32', x + 1, 7, 4, 34); R(g, '#8a6444', x + 1, 7, 1, 34); R(g, OUT, x - 1, 36, 8, 6); R(g, '#7a7680', x, 37, 6, 4); }
    R(g, OUT, 1, 2, 62, 7); R(g, '#5a3a26', 2, 3, 60, 5); R(g, '#7a5236', 2, 3, 60, 1);
    R(g, OUT, 24, 0, 16, 10); R(g, '#2a2a36', 25, 1, 14, 8); R(g, '#e0c060', 27, 3, 3, 4); R(g, '#e0c060', 34, 3, 3, 4); R(g, '#e0c060', 30, 5, 4, 1);
  });
  OBJSPR[O.QK_PASSGATE].ox = 0;
  // 採集點：紅葉（一攤特別紅的落葉）、水玉（溪灘上一顆半透明的青石）、灌灌羽（一根灰藍帶白斑的羽毛）、野棪木（矮叢上幾顆果）
  defObj(O.GN_QKLEAF, 16, 12, 1, 1, (g) => { for (let i = 0; i < 9; i++) { const x = 2 + (h2(i, 1, 2270) * 11 | 0), y = 2 + (h2(1, i, 2270) * 8 | 0), c = ['#e0402a', '#f06a30', '#c82a22'][i % 3]; R(g, OUT, x - 1, y - 1, 4, 3); R(g, c, x, y, 2, 1); R(g, shade(c, .7), x + 1, y + 1, 1, 1); } });
  defObj(O.GN_QKJADE, 16, 14, 2, 1, (g, v) => {
    blob(g, 8, 9, 6, 3.5, 2272, ['#6a645a', '#8a8478', '#a8a296', '#c0baae']);
    if (v % 2) return;
    R(g, OUT, 5, 4, 7, 6); R(g, '#5aa89a', 6, 5, 5, 4); R(g, '#8ad8c8', 6, 5, 3, 2); R(g, '#e0fff8', 7, 5, 1, 1); R(g, '#3a8070', 9, 8, 2, 1);
  });
  defObj(O.GN_QKFEATHER, 16, 12, 1, 1, (g) => {
    for (let i = 0; i < 10; i++) { R(g, OUT, 3 + i, 8 - (i >> 1) - 1, 2, 3); }
    for (let i = 0; i < 10; i++) { R(g, i % 3 ? '#6a7a9a' : '#e8ecf0', 3 + i, 8 - (i >> 1), 1, 1); R(g, '#4a5a7a', 3 + i, 9 - (i >> 1), 1, 1); }
    R(g, '#d8d0b8', 2, 9, 2, 1);
  });
  defObj(O.GN_QKYAN, 16, 14, 2, 1, (g, v) => {
    shadow(g, 2, 11, 12); blob(g, 8, 7, 7, 5.5, 2274, ['#24401e', '#2e5a26', '#3e7430', '#5a9440'], 1);
    if (v % 2) return; for (const [x, y] of [[4, 5], [9, 4], [11, 8], [6, 9]]) { R(g, OUT, x - 1, y - 1, 4, 4); R(g, '#8a2a4a', x, y, 2, 2); R(g, '#d0608a', x, y, 1, 1); }
  });
  for (const id of [O.QK_MAPLE, O.QK_MAPLES, O.QK_YAN, O.QK_STONE9, O.QK_FENCE]) for (const fs of OBJSPR[id].v) for (const c of fs) qkFrost(c, id);
}
{ const BR0 = buildRoadSprites; buildRoadSprites = function () { BR0(); buildQingqiuSprites(); }; }

/* ---------- 四種敵人（16×16，朝右）：九尾狐（幼）、白猿、灌灌、赤鱬 ---------- */
const QK_SPR = {
  fox: [[
    '................', '................',
    '.oo.............',
    'owwo.......oo.o.',
    'owwwo.....owoowo',
    '.owWwo....owwwwo',
    '.oowWwo..oweweo.',
    'owwwwWwoowwwwwpo',
    'owWwwwwwwwwwwwo.',
    '.owwwWwwwwwwwo..',
    '..oowwwwwwwwwo..',
    '...owwwwwwwwo...',
    '...owwo.owwo....',
    '...oko..oko.....',
    '................', '................'], [
    '................',
    '.oo.............',
    'owwo........oo.o',
    'owwwo......owoowo',
    '.owWwo.....owwwwo',
    '.oowWwo...oweweo.',
    '..owwWwo.owwwwwpo',
    'owwwwwWwowwwwwwo.',
    'owWwwwwwwwwwwwo..',
    '.owwwWwwwwwwwo...',
    '..oowwwwwwwwwo...',
    '...owwwwwwwwo....',
    '..owwo..owwo.....',
    '..oko...oko......',
    '................', '................']],
  ape: [[
    '................',
    '.......ooooo....',
    '......owwwwwo...',
    '.....owwsssswo..',
    '.....owsesesso..',
    '.....owssssso...',
    '....oowwssswo...',
    '...owwwwwwwwwo..',
    '..owwWwwwwwwWwo.',
    '..owo.owwwwo.owo',
    '..owo.owwwwo.owo',
    '..oso.oWwwWo.oso',
    '...o..owoowo..o.',
    '.....owo..owo...',
    '.....oso..oso...',
    '.....oo....oo...']],
  guan: [[
    '................', '................', '................', '................',
    '.........ooo....',
    '........obbbo...',
    '.......obbebyo..',
    '..oo...obbbbo...',
    '.obbooobbwbbo...',
    '.obbbbbbwwbbo...',
    '..obBbbwwbbo....',
    '...obBbbbbo.....',
    '....ooooyo......',
    '.......y.y......',
    '................', '................'], [
    '................', '................', '................',
    '..oo............',
    '.obbo....ooo....',
    '.obbbo..obbbo...',
    '..obbbooobbebyo.',
    '...obbbbbbbbo...',
    '....obbbwbbbo...',
    '....obbwwbbbo...',
    '.....obwwbbo....',
    '......obbbo.....',
    '.......oyo......',
    '.......y.y......',
    '................', '................']],
  ru: [[
    '................', '................', '................', '................',
    '..........ooo...',
    '.oo......osssso.',
    'orro....osesesso',
    'orrroooorsssssso',
    '.orrrrrrrssmmso.',
    '.orRrrrrrrsssso.',
    'orrrRRrrrrrsso..',
    'orro.oooooooo...',
    '.oo.............',
    '................', '................', '................'], [
    '................', '................', '................',
    '..........ooo...',
    '.........osssso.',
    'oo......osesesso',
    'orroooooorsssssso',
    '.orrrrrrrrssmmso.',
    '.orRrrrrrrrsssso.',
    'orrrRRrrrrrrsso..',
    'orro..ooooooo....',
    '.oo.............',
    '................', '................', '................', '................']]
};
const QK_PAL = {
  fox: { o: OUT, w: '#f4f0e6', W: '#d8d0c0', e: '#c83a2a', p: '#e88aa0', k: '#2a2233' },
  ape: { o: OUT, w: '#ece8de', W: '#c8c2b6', s: '#c89a88', e: '#2a1a1a' },
  guan: { o: OUT, b: '#7a8aa8', B: '#5a6a88', w: '#e8ecf0', e: '#1a1a22', y: '#e0a040' },
  ru: { o: OUT, r: '#c8402a', R: '#e8704a', s: '#e8c8a8', e: '#2a1a1a', m: '#a83a3a' }
};
const QK_SPRC = {};
function qkSprite(id, now) {
  const fs = QK_SPR[id], f = fs.length > 1 ? ((now / 420) | 0) % fs.length : 0, key = id + f;
  if (!QK_SPRC[key]) { const [c, g] = mkc(16, 16); PX(g, fs[f].map(r => r.slice(0, 16)), QK_PAL[id], 0, 0); QK_SPRC[key] = c; }
  return QK_SPRC[key];
}
Object.assign(FOE_SPR, { qq2_fox: { qk: 'fox' }, qq2_ape: { qk: 'ape' }, qq2_guan: { qk: 'guan' }, qq2_ru: { qk: 'ru' } });
// 狐面：戴在人臉上的白狐面（尖耳、兩道紅紋、細長的眼縫）；畫在原本的人上面
const QK_MASKC = new Map();
{ const CS0 = charSprite; charSprite = function (look, back) {
  if (look && look.qk) return qkSprite(look.qk, performance.now());
  if (!look || !look.qqfox) return CS0(look, back);
  const key = (back ? 'B' : 'F') + JSON.stringify(look); if (QK_MASKC.has(key)) return QK_MASKC.get(key);
  const base = CS0(Object.assign({}, look, { qqfox: 0 }), back), [c, g] = mkc(16, 16); g.drawImage(base, 0, 0); c.legs = base.legs;
  const hy = look.kid ? 3 : 0;
  if (!back) {
    R(g, OUT, 3, 3 + hy, 10, 6); R(g, '#f4f0e6', 4, 4 + hy, 8, 4); R(g, OUT, 3, 1 + hy, 2, 3); R(g, OUT, 11, 1 + hy, 2, 3); R(g, '#f4f0e6', 4, 2 + hy, 1, 2); R(g, '#f4f0e6', 11, 2 + hy, 1, 2);
    R(g, OUT, 5, 5 + hy, 2, 1); R(g, OUT, 9, 5 + hy, 2, 1); R(g, '#c83a2a', 4, 4 + hy, 1, 2); R(g, '#c83a2a', 11, 4 + hy, 1, 2); R(g, '#c83a2a', 7, 7 + hy, 2, 1);
  } else { R(g, '#c83a2a', 3, 5 + hy, 10, 1); }   // 背面只看得到繫面具的紅繩
  QK_MASKC.set(key, c); return c;
}; }

/* ---------- 物品圖示（16×16，照 icons_fix.js 的寫法：字母用舊版調色盤） ---------- */
const QK_IC = {
  // 水玉（生）：灰石皮裹著一角青綠的玉
  qk_jade_raw: ['................', '................', '.....qqqqq......', '...qqaAaaaqq....', '..qaAaaaaaaaq...', '..qAaaajgGaaq...', '.qaaaajgGGgaaq..', '.qaaajgGWGgaaq..', '.qaaajggGGgaq...', '.qaaaajjggaaaq..', '..qaaaaajjaaq...', '..qqaaaaaaaqq...', '....qqqqqqq.....', '................', '................', '................'],
  // 水玉：磨好的一塊圓潤青玉，透光
  qk_jade: ['................', '................', '......jjjj......', '....jjgGGgjj....', '...jgGGWWGGgj...', '..jgGWWWGGGggj..', '..jgGWGGGGggjj..', '..jgGGGGGgggjj..', '..jggGGGggggjj..', '..jjgggggggjjj..', '...jjgggggjjj...', '....jjjjjjjj....', '......jjjj......', '................', '................', '................'],
  // 桂酒：一只封紅布的小酒罈，罈身貼「桂」字紅紙
  qk_wine: ['................', '.....rrrrr......', '....rRRrrrr.....', '.....nnnnn......', '....nbBbbbn.....', '...nbBbbbbbn....', '..nbBbrrrbbbn...', '..nbBrYyYrbbn...', '..nbBryYyrbbn...', '..nbBbrrrbbbn...', '..nbbbbbbbbbn...', '...nbbbbbbbn....', '....nnnnnnn.....', '................', '................', '................'],
  // 棪木果：兩顆紅紫的小果，連著一片綠葉
  qk_fruit: ['................', '........kl......', '.......klLk.....', '......kLlk......', '.....d.lk.......', '....dRd.l.......', '...dRrrd.l......', '...drrrd.ddd....', '...drrrddRrrd...', '....ddddrRrrd...', '........drrrd...', '........drrrd...', '.........ddd....', '................', '................', '................'],
  // 紅葉：一片五尖的紅楓葉
  qk_leaf: ['................', '.......r........', '......rRr.......', '..r...rRr...r...', '..rr.rrRrr.rr...', '...rrRrRrRrr....', '.rrrrrRRRrrrrr..', '..rrRrrRrrRrr...', '...rrrrRrrrr....', '....rrrRrrr.....', '...rrr.d.rrr....', '.......d........', '.......d........', '................', '................', '................'],
  // 灌灌羽：一根灰藍、帶白斑的長羽
  qk_feather: ['................', '............ss..', '...........sSs..', '..........sSWs..', '.........sSzs...', '........sSWzs...', '.......sSzzs....', '......sWSzs.....', '.....sSzWs......', '....sSzzs.......', '...sWzzs........', '...szzs.........', '..tss...........', '.t..............', '................', '................'],
  // 赤鱬：人臉的紅魚
  qk_ru: ['................', '................', '................', '..........hhh...', '.rr......hHhhh..', 'rRrr....hx0x0h..', '.rRrrrrrhhhhhh..', '..rrRrrrrhdddh..', '.rrrrRrrrrhhh...', 'rRrr.rrrrrrr....', '.rr.............', '................', '................', '................', '................', '................'],
  // 狐面：白狐面，尖耳、紅紋、細眼
  qk_mask: ['................', '..00........00..', '..0W0......0W0..', '..0WW000000WW0..', '..0WWWWWWWWWW0..', '.0rWWWWWWWWWWr0.', '.0rW00WWWW00Wr0.', '.0WWWWWWWWWWWW0.', '..0WWWWWWWWWW0..', '...0WWWWWWWW0...', '....0WWrrWW0....', '.....0WWWW0.....', '......0000......', '................', '................', '................']
};
{ const I0 = itemIcon16, QC = new Map(); itemIcon16 = function (id) {
  const ic = ITEMS[id] && ITEMS[id].ic; if (!ic || !QK_IC[ic]) return I0(id);
  if (!QC.has(ic)) { const [c, g] = mkc(16, 16); PX(g, QK_IC[ic], SHL_ICONS.raw('herb_zx').palette, 0, 0); QC.set(ic, c); }
  return QC.get(ic);
}; }

/* ---------- 畫面特效 ---------- */
// 光影前：白天飄落的紅葉；光影後：簷下燈籠與燈籠柱的暖光、狐市攤上青白的燈、狐火的藍光、林間遊走的小藍火、狐商腳下多一條尾巴的影子
function qingqiuFx(now, x0, y0, x1, y1, na, post) {
  if (!post) {
    const n = 26, SW = VW + 40, SH = VH + 40;
    for (let i = 0; i < n; i++) {
      const sp = .018 + h2(i, 2, 2280) * .02, fy = h2(i, 1, 2280) * SH + now * sp, y = Math.round(((fy % SH) + SH) % SH - 20);
      const x = Math.round((((h2(i, 3, 2280) * SW - fy * .25 + Math.sin(now / 700 + i) * 10) % SW) + SW) % SW - 20), c = QK_LEAFC[i % QK_LEAFC.length], flip = ((now / 260 + i) | 0) % 2;
      const a = 1 - na * .6; vg.globalAlpha = a;
      if (flip) { R(vg, c, x, y, 2, 1); R(vg, shade(c, .7), x + 1, y + 1, 1, 1); } else { R(vg, c, x, y, 1, 2); R(vg, shade(c, 1.2), x, y, 1, 1); }
      vg.globalAlpha = 1;
    }
    return;
  }
  if (na < .05) return;
  const glow = (sx, sy, r, rgbS, a) => { const gr = vg.createRadialGradient(sx, sy, 0, sx, sy, r); gr.addColorStop(0, `rgba(${rgbS},${a})`); gr.addColorStop(1, `rgba(${rgbS},0)`); vg.fillStyle = gr; vg.fillRect(sx - r, sy - r, r * 2, r * 2); };
  vg.globalCompositeOperation = 'lighter';
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const o = OB[K(x, y)], sx = x * 16 + 8 - camx, sy = y * 16 - camy;
    if (o === O.WALL_H && qkEave(x, y)) glow(sx, sy - 7, 14, '255,170,80', .45 * na);
    else if (o === O.QK_LANTERN) glow(sx + 3, sy - 5, 22, '255,170,80', .5 * na);
    else if (o === O.QK_STALL) glow(sx + 6, sy - 2, 18 + Math.sin(now / 200 + x) * 2, '170,215,255', .55 * na);
    else if (o === O.QK_WISP) { const bob = Math.sin(now / 380 + x * 2) * 3; glow(sx, sy + bob, 40, '60,130,255', .75 * na); glow(sx, sy + bob, 14, '160,210,255', .8 * na); glow(sx, sy + bob, 5, '240,250,255', .9 * na); }
  }
  // 狐火林裡的小藍火：一點一點飄起又滅（只是好看，撞不到）
  for (let i = 0; i < 14; i++) {
    const T = 5200, u = now + i * 611, c = Math.floor(u / T), t = (u % T) / T, x = 2 + Math.floor(h2(i, c, 2281) * (MW - 4)), y = 2 + Math.floor(h2(i, c, 2282) * (MH - 4));
    if (x < x0 || x > x1 || y < y0 || y > y1 || GR[K(x, y)] !== G.QK_LEAF) continue;
    const a = Math.sin(t * Math.PI) * na, sx = Math.round(x * 16 + 8 + Math.sin(t * 5 + i) * 8 - camx), sy = Math.round(y * 16 + 4 - t * 10 - camy);
    glow(sx, sy, 9, '100,170,255', a * .6); R(vg, `rgba(200,230,255,${a})`, sx, sy, 1, 1);
  }
  vg.globalCompositeOperation = 'source-over';
  // 狐商腳下：走近（或提著燈）才看得出影子多一條尾巴
  for (const e of S.ents) {
    if (e.dead || !e.qqFox || e.x < x0 || e.x > x1 || e.y < y0 || e.y > y1) continue;
    const d = mdist(e, P); if (d > (lightVal() ? 4 : 2)) continue;
    const [ex, ey] = rpos(e, now), sx = Math.round(ex * 16 - camx), sy = Math.round(ey * 16 - camy) + 14, sw = Math.round(Math.sin(now / 300) * 2);
    vg.fillStyle = 'rgba(10,8,20,.5)'; vg.beginPath(); vg.moveTo(sx + 8, sy); vg.quadraticCurveTo(sx + 18, sy + 2 + sw, sx + 26, sy - 3 + sw); vg.quadraticCurveTo(sx + 20, sy + 4, sx + 9, sy + 2); vg.fill();
  }
}
