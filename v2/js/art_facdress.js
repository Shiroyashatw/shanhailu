'use strict';
/* V2-9C 勢力建築共用件的圖：每家一組——旗（兩格隨風擺；起風、下大雨雪擺得大）、門額（畫在門楣上）、立牌（沒有門的地方用）、
 * 門口標誌物（兩種，v0／v1）、專屬的燈（夜裡的光色照這家）、地上的徽紋（畫進地表）。套用在 facdress.js。
 * 物件編號 7100–7199：第 i 家（FDS_ORDER 的順序）佔 7100+i*5 起的四個：旗、燈、標誌物、立牌。
 * 顏色：cloth 旗面、trim 鑲邊；light 夜裡燈光（'r,g,b'）。徽記照各家現成的（facOpen 的 emblem、舊版 f_*），黑水盟與窯幫沒有，在這裡畫。 */
const FDS_EMB_HS = [['................', '.....oooooo.....', '...oobbbbbboo...', '..obbbbbbbbbbo..', '.obbccbbbccbbbo.', '.obccbccbccbccbo', '.obbbbbbbbbbbbo.', 'obbbccbbbccbbbbo',
  'obbccbccbccbccbo', 'obbbbbbbbbbbbbbo', '.obbbccbbbccbbo.', '.obbccbccbccbbo.', '..obbbbbbbbbbo..', '...oobbbbbboo...', '.....oooooo.....', '................'],
  { o: '#0e1418', b: '#1c2a34', c: '#5ec8d0' }];   // 黑水盟：黑底三道水紋
const FDS_EMB_YB = [['................', '................', '.....oooooo.....', '...oorrrrrroo...', '..orrrrrrrrrro..', '..orrooooooorro.', '.orroyyyyyyorro.', '.orroyYYYYyorro.',
  '.orroyYwwYyorro.', '.orroyYwwYyorro.', '.orroooooooorro.', '.orrrrrrrrrrrro.', '.oddddddddddddo.', '.oooooooooooooo.', '................', '................'],
  { o: '#2a1a14', r: '#b0603a', d: '#7a3a22', y: '#e86a2a', Y: '#f6b23c', w: '#fff1b0' }];   // 窯幫：磚砌的窯口，裡頭一團火
// 每家一組：n 名稱、emb 徽記（SHL_ICONS 的代號或 [列, 色盤]）、cloth／trim、flag 旗形（rect 方旗、tri 尖旗、swallow 燕尾、fan 長幡）、
// lamp 燈的樣子（lantern 提燈桿、brazier 火盆、stone 石燈、torch 火把）、light 光色、mk 標誌物的畫法（見下面 FDS_MARK）
const FDS_SET = {
  dawn: { n: '破曉營', emb: 'f_dawn', cloth: '#a8382a', trim: '#f2c04a', flag: 'rect', lamp: 'brazier', light: '255,150,60', glow: '#f6b23c' },
  star: { n: '天星商號', emb: 'f_star', cloth: '#2a4a8a', trim: '#f2d040', flag: 'tri', lamp: 'lantern', light: '150,200,255', glow: '#cfe6ff' },
  heishui: { n: '黑水盟', emb: FDS_EMB_HS, cloth: '#12181e', trim: '#5ec8d0', flag: 'swallow', lamp: 'lantern', light: '90,200,210', glow: '#7ae0e6' },
  warlord: { n: '白虎軍', emb: 'f_bh', cloth: '#1c1c24', trim: '#e8ecf2', flag: 'rect', lamp: 'lantern', light: '235,240,255', glow: '#f4f6fa' },
  xuanwu: { n: '玄武軍', emb: 'f_xuanwu', cloth: '#16222a', trim: '#6ab89a', flag: 'rect', lamp: 'brazier', light: '140,220,200', glow: '#a8f0d8' },
  zhuque: { n: '朱雀軍', emb: 'f_zhuque', cloth: '#b5382c', trim: '#f2c04a', flag: 'swallow', lamp: 'brazier', light: '255,90,50', glow: '#ff7a4a' },
  qinglong: { n: '青龍軍', emb: 'f_qinglong', cloth: '#1e5a4a', trim: '#a8e0c8', flag: 'rect', lamp: 'lantern', light: '110,230,180', glow: '#9af0c8' },
  yanzhu: { n: '炎祝部', emb: 'f_yanzhu', cloth: '#2a1a1a', trim: '#e07a2a', flag: 'fan', lamp: 'torch', light: '255,120,30', glow: '#ff9a3a' },
  sheri: { n: '射日宗', emb: (typeof GY2_EMB !== 'undefined' && GY2_EMB) || 'ui_rep', cloth: '#f0e6c8', trim: '#c84a2a', flag: 'tri', lamp: 'brazier', light: '255,210,120', glow: '#ffe08a' },
  qianji: { n: '千機閣', emb: (typeof QG_EMBLEM !== 'undefined' && QG_EMBLEM) || 'ui_rep', cloth: '#5a3a24', trim: '#e8a050', flag: 'rect', lamp: 'lantern', light: '255,190,110', glow: '#ffc878' },
  wanshen: { n: '萬神教', emb: 'f_wanshen', cloth: '#e8dcb8', trim: '#8a4aa8', flag: 'fan', lamp: 'lantern', light: '255,230,180', glow: '#fff0c8' },
  beihai: { n: '北海冰部', emb: 'f_beihai', cloth: '#2a4a5a', trim: '#e8f4f8', flag: 'swallow', lamp: 'stone', light: '170,220,255', glow: '#d8f0ff' },
  crow: { n: '鴉衛', emb: 'f_crow', cloth: '#2a2234', trim: '#b9a6d8', flag: 'swallow', lamp: 'lantern', light: '180,150,240', glow: '#c8b0f8' },
  huangu: { n: '換骨樓', emb: 'f_huangu', cloth: '#e8ecec', trim: '#3a4a5a', flag: 'fan', lamp: 'stone', light: '220,240,255', glow: '#f0f8ff' },
  yaobang: { n: '窯幫', emb: FDS_EMB_YB, cloth: '#7a3a22', trim: '#e8c070', flag: 'rect', lamp: 'brazier', light: '255,140,60', glow: '#ffa050' },
  shikui: { n: '屍傀門', emb: 'f_shikui', cloth: '#ece8dc', trim: '#b5382c', flag: 'fan', lamp: 'lantern', light: '255,240,220', glow: '#fff4e0' },
  gumu: { n: '蠱母堂', emb: 'f_gumu', cloth: '#3a2a3a', trim: '#8ad06a', flag: 'fan', lamp: 'stone', light: '150,240,110', glow: '#b8ff8a' },
  qiongqi: { n: '窮奇寨', emb: 'f_qiongqi', cloth: '#4a2a14', trim: '#e0a030', flag: 'swallow', lamp: 'torch', light: '255,170,60', glow: '#ffc060' },
  heshou: { n: '合獸門', emb: 'f_heshou', cloth: '#5a2414', trim: '#d8c8a8', flag: 'tri', lamp: 'torch', light: '255,130,80', glow: '#ff9a6a' },
  yinwu: { n: '飲霧宗', emb: 'f_yinwu', cloth: '#3a1a24', trim: '#e86a7a', flag: 'fan', lamp: 'stone', light: '255,90,110', glow: '#ff8090' }
};
const FDS_ORDER = Object.keys(FDS_SET), FDS_PIECES = ['flag', 'lamp', 'mark', 'post'];
const FDS_ID = {};
FDS_ORDER.forEach((f, i) => { const S0 = FDS_SET[f], id = {}; FDS_PIECES.forEach((p, j) => { id[p] = 7100 + i * 5 + j; O['FDS_' + f.toUpperCase() + '_' + p.toUpperCase()] = id[p]; }); FDS_ID[f] = id;
  ODEF[id.flag] = { n: S0.n + '的旗', b: true, s: false, l: 0, t: `${S0.n}的旗。`, mini: S0.cloth };
  ODEF[id.lamp] = { n: S0.n + '的燈', b: true, s: false, l: 3.4, t: `${S0.n}門口的燈，夜裡老遠就認得出這家的光。` };
  ODEF[id.mark] = { n: S0.n + '的擺設', b: true, s: false, l: 0, t: '' };   // 名稱與說明照變體（FDS_MK_TXT），facdress.js 的 objName 鉤子換
  ODEF[id.post] = { n: S0.n + '的牌子', b: true, s: false, l: 0, t: `立在路邊的牌子，上頭是${S0.n}的徽。` };
});
const FDS_OF = (o) => (o >= 7100 && o < 7100 + FDS_ORDER.length * 5 && (o - 7100) % 5 < 4) ? [FDS_ORDER[((o - 7100) / 5) | 0], FDS_PIECES[(o - 7100) % 5]] : null;

/* ---------- 徽記：16 格的原圖、縮小的版本 ---------- */
function fdsEmbRaw(f) { const e = FDS_SET[f].emb; if (Array.isArray(e)) return { rows: e[0], palette: e[1] }; return SHL_ICONS.raw(e) || SHL_ICONS.raw('ui_rep'); }
const FDS_EMBC = new Map();
// n 格見方（16 原樣；小於 16 取最近的那一格，不糊）
function fdsEmb(f, n) {
  const key = f + ':' + n; if (FDS_EMBC.has(key)) return FDS_EMBC.get(key);
  const raw = fdsEmbRaw(f), [c, g] = mkc(n, n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const sy = Math.min(15, Math.floor((y + .5) * 16 / n)), sx = Math.min(15, Math.floor((x + .5) * 16 / n)), ch = (raw.rows[sy] || '')[sx], col = ch && raw.palette[ch]; if (col) R(g, col, x, y, 1, 1); }
  FDS_EMBC.set(key, c); return c;
}

/* ---------- 門額（16×14）：門楣上的徽牌 ---------- */
const FDS_PLQ = new Map();
function fdsPlaque(f) {
  if (FDS_PLQ.has(f)) return FDS_PLQ.get(f);
  const S0 = FDS_SET[f], [c, g] = mkc(16, 14);
  R(g, OUT, 0, 0, 16, 14); R(g, S0.trim, 1, 1, 14, 12); R(g, S0.cloth, 2, 2, 12, 10); R(g, shade(S0.trim, 1.25), 1, 1, 14, 1);
  g.drawImage(fdsEmb(f, 10), 3, 2); R(g, 'rgba(20,16,30,.35)', 1, 12, 14, 1);
  FDS_PLQ.set(f, c); return c;
}

/* ---------- 旗面（12 寬）：旗形各家不同，徽在上半 ---------- */
function fdsCloth(f, wind) {
  const S0 = FDS_SET[f], st = S0.flag, H = st === 'fan' ? 22 : 16, W = st === 'fan' ? 9 : 10, [c, g] = mkc(W, H), dk = shade(S0.cloth, .7);
  for (let y = 0; y < H; y++) {
    let w = W, x0 = 0;
    if (st === 'tri') w = Math.max(1, Math.round(W - y * (W - 1) / (H - 1)));
    if (st === 'swallow' && y >= H - 5) { const n = y - (H - 6); R(g, OUT, 0, y, W, 1); R(g, S0.cloth, 0, y, 4 - (n >> 1), 1); R(g, S0.cloth, 6 + (n >> 1), y, 4 - (n >> 1), 1); continue; }
    if (st === 'fan' && y >= H - 3) { for (let x = 1; x < W; x += 2) R(g, S0.trim, x, y, 1, 1); continue; }   // 幡腳的穗子
    R(g, OUT, x0, y, w, 1); R(g, y < 2 ? shade(S0.cloth, 1.2) : S0.cloth, x0, y, w - 1, 1); R(g, dk, x0 + w - 2, y, 1, 1);
  }
  R(g, S0.trim, 0, 0, W, 1);   // 上緣鑲邊
  if (st !== 'tri' && st !== 'fan') R(g, S0.trim, 0, st === 'swallow' ? H - 6 : H - 1, W - 1, 1);
  const n = st === 'fan' ? 7 : 8; g.drawImage(fdsEmb(f, n), st === 'fan' ? 1 : 1, 3);
  if (wind) R(g, 'rgba(255,255,255,.12)', 0, 1, W, 2);
  return c;
}
// 旗：石墩、旗杆、橫桿、旗面一列一列照風偏
function fdsFlag(g, f, wind, fr) {
  const S0 = FDS_SET[f];
  R(g, 'rgba(20,16,30,.22)', 1, 29, 8, 2); R(g, OUT, 0, 26, 7, 5); R(g, '#62646e', 1, 27, 5, 3); R(g, '#9a9ca6', 1, 27, 5, 1);
  R(g, OUT, 2, 0, 3, 27); R(g, '#8a6145', 3, 1, 1, 25); R(g, S0.trim, 2, 0, 3, 2);
  R(g, OUT, 3, 2, 13, 2); R(g, '#6e4a33', 4, 2, 11, 1);   // 橫桿
  const cl = fdsCloth(f, wind), H = cl.height;
  for (let y = 0; y < H; y++) {
    const t = y / H, dx = wind ? Math.round((Math.sin(t * 6 + fr * Math.PI) + 1) * (.6 + t)) : (fr && y > H * .55 ? 1 : 0);
    g.drawImage(cl, 0, y, cl.width, 1, 4 + Math.min(dx, 12 - cl.width), 4 + y, cl.width, 1);
  }
}

/* ---------- 燈 ---------- */
function fdsLamp(g, f, fr) {
  const S0 = FDS_SET[f], gl = S0.glow, dk = shade(S0.trim, .55);
  switch (S0.lamp) {
    case 'lantern':   // 木桿、挑出去的橫木、吊一盞燈籠；燈籠上是這家的徽色
      R(g, 'rgba(20,16,30,.22)', 3, 29, 9, 2); R(g, OUT, 3, 27, 6, 4); R(g, '#62646e', 4, 28, 4, 2);
      R(g, OUT, 5, 2, 3, 26); R(g, '#6e4a33', 6, 3, 1, 24); R(g, OUT, 5, 2, 10, 2); R(g, '#8a6145', 6, 2, 8, 1);
      R(g, OUT, 12, 4, 1, 2); R(g, OUT, 9, 6, 7, 10); R(g, S0.cloth, 10, 7, 5, 8); R(g, gl, 11, 8, 3, 6); R(g, '#fffbe6', 12, 9 + fr, 1, 3);
      R(g, S0.trim, 9, 6, 7, 1); R(g, S0.trim, 9, 15, 7, 1); R(g, S0.trim, 12, 16, 1, 2);
      break;
    case 'brazier':   // 三腳鐵火盆
      R(g, 'rgba(20,16,30,.22)', 2, 29, 12, 2);
      R(g, OUT, 3, 18, 2, 12); R(g, OUT, 11, 18, 2, 12); R(g, OUT, 7, 19, 2, 10); R(g, '#4a4854', 4, 19, 1, 10); R(g, '#4a4854', 11, 19, 1, 10);
      R(g, OUT, 1, 13, 14, 7); R(g, '#3a3a44', 2, 14, 12, 5); R(g, S0.trim, 2, 14, 12, 1); R(g, dk, 2, 18, 12, 1);
      R(g, gl, 3, 9 - fr, 10, 5 + fr); R(g, '#fff1b0', 5, 10, 6, 3); R(g, gl, 4 + fr * 4, 5, 3, 4); R(g, '#fff1b0', 7, 8 - fr, 2, 3);
      break;
    case 'stone':   // 石燈籠：方座、燈室開窗、寶頂
      R(g, 'rgba(20,16,30,.22)', 2, 29, 12, 2);
      R(g, OUT, 3, 25, 10, 6); R(g, '#8a8894', 4, 26, 8, 4); R(g, '#b0aeb8', 4, 26, 8, 1);
      R(g, OUT, 6, 17, 4, 9); R(g, '#9a98a4', 7, 18, 2, 7);
      R(g, OUT, 2, 9, 12, 9); R(g, '#a8a6b0', 3, 10, 10, 7); R(g, gl, 5, 11, 6, 5); R(g, '#fffbe6', 7, 12 + fr, 2, 2);
      R(g, OUT, 1, 5, 14, 5); R(g, '#c8c6ce', 2, 6, 12, 3); R(g, S0.trim, 2, 8, 12, 1); R(g, OUT, 6, 2, 4, 4); R(g, '#c8c6ce', 7, 3, 2, 2);
      break;
    default:   // torch：插在石堆裡的大火把
      R(g, 'rgba(20,16,30,.22)', 3, 29, 10, 2); R(g, OUT, 3, 25, 10, 6); R(g, '#6a6670', 4, 26, 8, 4); R(g, '#8a8690', 5, 26, 3, 2);
      R(g, OUT, 6, 9, 4, 17); R(g, '#6e4a33', 7, 10, 2, 15); R(g, S0.trim, 6, 12, 4, 2); R(g, dk, 6, 18, 4, 1);
      R(g, gl, 5, 3 + fr, 6, 7 - fr); R(g, '#fff1b0', 7, 5 + fr, 2, 4); R(g, gl, 6 + fr * 3, 0, 2, 3);
  }
}

/* ---------- 立牌（沒有門楣可掛的地方）：兩根木樁頂著門額 ---------- */
function fdsPost(g, f) {
  R(g, 'rgba(20,16,30,.22)', 1, 29, 14, 2);
  for (const x of [2, 12]) { R(g, OUT, x, 12, 3, 19); R(g, '#8a6145', x + 1, 13, 1, 17); }
  g.drawImage(fdsPlaque(f), 0, 1); R(g, OUT, 1, 0, 14, 1);
}

/* ---------- 門口標誌物：每家兩種（v0、v1），一看就知道這家做什麼 ---------- */
// [寬, 高]、名稱與說明 [v0, v1]、畫法 (g, v, S0)
const W9 = ['#3d2a3a', '#674233', '#8f6040', '#b5804f', '#dcae72'], I9 = ['#2e2b3a', '#4a4758', '#6c6a7c', '#9c9aac', '#d8d4cc'], ST9 = ['#4a4a54', '#6a6a74', '#8a8a94', '#acacb4', '#cacad0'];
const sh9 = (g, x, y, w) => R(g, 'rgba(20,16,30,.22)', x, y, w, 2);
const FDS_MARK = {
  dawn: [16, 24, [['拒馬', '削尖的木樁交叉綁成的拒馬，破曉營的門口一定有。'], ['兵器架', '長槍、腰刀一字排開，擦得發亮。']], (g, v) => {
    sh9(g, 0, 22, 16);
    if (!v) { for (const [x0, d] of [[1, 1], [14, -1]]) for (let i = 0; i < 16; i++) { R(g, OUT, x0 + d * (i * .8 | 0) - 1, 21 - i, 3, 1); R(g, W9[3], x0 + d * (i * .8 | 0), 21 - i, 1, 1); }
      R(g, OUT, 0, 14, 16, 3); R(g, W9[2], 1, 15, 14, 1); R(g, I9[3], 0, 5, 2, 2); R(g, I9[3], 14, 5, 2, 2); R(g, '#a8382a', 6, 14, 4, 3); return; }
    R(g, OUT, 1, 6, 2, 17); R(g, OUT, 13, 6, 2, 17); R(g, OUT, 1, 9, 14, 2); R(g, OUT, 1, 18, 14, 2); R(g, W9[2], 2, 9, 12, 1); R(g, W9[2], 2, 18, 12, 1);
    for (const x of [4, 7, 10]) { R(g, OUT, x, 1, 2, 21); R(g, W9[3], x, 4, 1, 17); R(g, I9[4], x, 1, 2, 3); }
    R(g, '#a8382a', 4, 4, 2, 1); R(g, '#a8382a', 10, 4, 2, 1); }],
  star: [16, 22, [['貨箱堆', '一疊貼著金星封條的貨箱，天星商號的貨。'], ['麻包與秤', '一落麻包，旁邊一桿大秤；天星的秤，童叟無欺。']], (g, v) => {
    sh9(g, 0, 20, 16);
    if (!v) { for (const [x, y, w, h] of [[0, 12, 9, 9], [8, 13, 8, 8], [3, 4, 9, 9]]) { R(g, OUT, x, y, w, h); R(g, W9[3], x + 1, y + 1, w - 2, h - 2); R(g, W9[4], x + 1, y + 1, w - 2, 1); R(g, W9[2], x + 1, y + (h >> 1), w - 2, 1); R(g, '#f2d040', x + (w >> 1) - 1, y + (h >> 1) - 1, 3, 3); R(g, '#2a4a8a', x + (w >> 1), y + (h >> 1), 1, 1); } return; }
    for (const [x, y] of [[0, 12], [6, 13], [2, 7]]) { R(g, OUT, x, y, 8, 8); R(g, '#c8b080', x + 1, y + 1, 6, 6); R(g, '#e0cc9c', x + 1, y + 1, 6, 1); R(g, '#a89060', x + 3, y, 2, 2); }
    R(g, OUT, 12, 1, 2, 20); R(g, W9[3], 12, 2, 1, 18); R(g, OUT, 10, 4, 6, 1); R(g, '#f2d040', 9, 5, 3, 2); R(g, I9[3], 14, 5, 2, 4); }],
  heishui: [16, 24, [['黑篷', '一頂黑油布篷子，底下堆著不說來路的貨。'], ['纜樁', '拴船的木樁，纏著浸過黑油的纜繩。']], (g, v) => {
    sh9(g, 0, 22, 16);
    if (!v) { R(g, OUT, 1, 6, 2, 17); R(g, OUT, 13, 6, 2, 17); R(g, W9[1], 2, 7, 1, 15); R(g, W9[1], 13, 7, 1, 15);
      R(g, OUT, 0, 2, 16, 7); R(g, '#12181e', 1, 3, 14, 5); R(g, '#2a343c', 1, 3, 14, 1); for (let x = 1; x < 15; x += 3) R(g, '#5ec8d0', x, 7, 2, 1);
      R(g, OUT, 4, 15, 8, 7); R(g, '#5a5040', 5, 16, 6, 5); R(g, '#12181e', 5, 18, 6, 1); return; }
    R(g, OUT, 5, 4, 6, 19); R(g, W9[1], 6, 5, 4, 17); R(g, W9[2], 6, 5, 1, 17); R(g, OUT, 4, 3, 8, 2);
    for (let y = 9; y < 17; y += 2) { R(g, '#2a2420', 4, y, 8, 1); R(g, '#4a4038', 5, y, 6, 1); } R(g, '#5ec8d0', 6, 6, 4, 1); }],
  warlord: [16, 24, [['石虎', '蹲坐的石虎，張口露牙，白虎軍的門神。'], ['石虎', '另一隻石虎，爪下按著一顆石球。']], (g, v) => {
    sh9(g, 1, 22, 14); R(g, OUT, 1, 18, 14, 5); R(g, ST9[1], 2, 19, 12, 3); R(g, ST9[3], 2, 19, 12, 1);
    const m = v ? (x) => 15 - x : (x) => x, P2 = (c, x, y, w, h) => R(g, c, v ? 16 - x - w : x, y, w, h);
    P2(OUT, 3, 6, 10, 13); P2(ST9[3], 4, 7, 8, 11); P2(ST9[4], 4, 7, 3, 9); P2(OUT, 9, 2, 6, 7); P2(ST9[4], 10, 3, 4, 5);
    P2(OUT, 11, 4, 1, 1); P2(OUT, 13, 4, 1, 1); P2('#b5382c', 11, 7, 3, 1); P2(ST9[1], 5, 10, 1, 1); P2(ST9[1], 7, 12, 2, 1); P2(ST9[1], 5, 14, 2, 1);
    P2(OUT, 3, 15, 4, 3); P2(ST9[2], 4, 16, 2, 2); if (v) { P2(OUT, 9, 14, 5, 5); P2(ST9[4], 10, 15, 3, 3); } void m; }],
  xuanwu: [16, 32, [['龜趺碑', '石龜馱著一塊碑，碑上刻著玄武軍的軍規。'], ['龜趺碑', '石龜馱碑，碑面刻著戍邊陣亡者的名字。']], (g, v) => {
    sh9(g, 0, 30, 16); R(g, OUT, 0, 22, 16, 9); R(g, '#3a4a44', 1, 23, 14, 7); R(g, '#5a6a60', 2, 23, 12, 2); for (const [x, y] of [[3, 26], [7, 25], [11, 26], [5, 28], [9, 28]]) R(g, '#2a3430', x, y, 2, 1);
    R(g, OUT, 13, 24, 3, 4); R(g, '#5a6a60', 14, 25, 2, 2); R(g, OUT, 3, 2, 10, 22); R(g, '#62646e', 4, 3, 8, 20); R(g, '#8a8c96', 4, 3, 2, 20); R(g, '#3a3c44', 4, 1, 8, 3);
    for (let y = 7; y < 21; y += 3) R(g, '#3a3c44', 6, y, v ? 2 : 4, 1); if (v) for (let y = 7; y < 21; y += 3) R(g, '#3a3c44', 9, y, 2, 1); }],
  zhuque: [16, 32, [['火盆柱', '石柱頂上一盆不熄的火，朱雀軍的門柱。'], ['試火的銅炮', '一門短身銅炮，炮口塞著布，朱雀營試火器用的。']], (g, v, f) => {
    if (!v) { sh9(g, 2, 30, 12); R(g, OUT, 2, 26, 12, 5); R(g, ST9[2], 3, 27, 10, 3); R(g, OUT, 4, 10, 8, 17); R(g, '#8a3a2a', 5, 11, 6, 15); R(g, '#b5584a', 5, 11, 2, 15); R(g, '#f2c04a', 4, 16, 8, 1);
      R(g, OUT, 1, 6, 14, 5); R(g, I9[1], 2, 7, 12, 3); R(g, '#ff7a4a', 3, 1 + f, 10, 6 - f); R(g, '#ffd070', 5, 3 + f, 6, 4 - f); R(g, '#fff1b0', 7, 4, 2, 2); return; }
    sh9(g, 0, 30, 16); R(g, OUT, 1, 24, 14, 7); R(g, W9[2], 2, 25, 12, 4); for (const x of [2, 11]) { R(g, OUT, x, 22, 4, 9); R(g, W9[1], x + 1, 23, 2, 7); R(g, I9[3], x + 1, 26, 2, 1); }
    R(g, OUT, 3, 10, 10, 15); R(g, '#a87a3a', 4, 11, 8, 13); R(g, '#d8a85a', 5, 11, 2, 13); R(g, '#8a5a24', 4, 15, 8, 1); R(g, '#8a5a24', 4, 20, 8, 1); R(g, OUT, 4, 8, 8, 3); R(g, '#e8dcc0', 5, 9, 6, 1); }],
  qinglong: [16, 32, [['水紋石柱', '青石柱上纏著一條刻出來的龍，龍身底下是一圈圈水紋。'], ['經幢', '八角的石經幢，刻滿了經文，青龍軍守的。']], (g, v) => {
    sh9(g, 2, 30, 12); R(g, OUT, 2, 26, 12, 5); R(g, '#4a6a62', 3, 27, 10, 3); R(g, '#7aa89a', 3, 27, 10, 1);
    if (!v) { R(g, OUT, 4, 2, 8, 25); R(g, '#5a8a7a', 5, 3, 6, 23); R(g, '#8ac0ae', 5, 3, 2, 23); for (let y = 4; y < 25; y += 4) { R(g, '#2e5a4c', 5, y, 6, 1); R(g, '#a8e0c8', 5 + ((y >> 2) % 2) * 3, y + 1, 3, 1); } R(g, OUT, 3, 1, 10, 2); return; }
    R(g, OUT, 3, 4, 10, 23); R(g, '#7a8a84', 4, 5, 8, 21); R(g, '#a8b8b0', 4, 5, 2, 21); for (let y = 7; y < 24; y += 2) R(g, '#4a5a54', 7, y, 4, 1);
    R(g, OUT, 2, 1, 12, 4); R(g, '#5a8a7a', 3, 2, 10, 2); R(g, OUT, 6, 0, 4, 1); }],
  yanzhu: [16, 24, [['火盆', '黑鐵大火盆，炎祝部的祝火，一年到頭不讓它滅。'], ['黑石', '一塊火山口抬下來的黑石，摸上去還有點溫。']], (g, v, f) => {
    sh9(g, 0, 22, 16);
    if (!v) { R(g, OUT, 2, 15, 12, 8); R(g, '#2a2228', 3, 16, 10, 6); R(g, '#4a3a3a', 3, 16, 10, 1); R(g, '#e07a2a', 3, 19, 10, 1);
      R(g, OUT, 1, 11, 14, 5); R(g, '#3a3036', 2, 12, 12, 3); R(g, '#ff7a2a', 2, 3 + f, 12, 9 - f); R(g, '#ffc060', 4, 5 + f, 8, 6 - f); R(g, '#fff1b0', 6, 7, 4, 3); return; }
    R(g, OUT, 1, 6, 14, 17); R(g, '#1a161c', 2, 7, 12, 15); R(g, '#3a3440', 3, 7, 5, 3); R(g, '#3a3440', 9, 12, 3, 2);
    R(g, '#e07a2a', 5, 14, 1, 4); R(g, '#e07a2a', 6, 17, 3, 1); R(g, '#ff9a3a', 10, 9, 1, 3); }],
  sheri: [16, 24, [['箭垛', '草紮的箭垛，正中一圈紅心，插滿了白羽箭。'], ['弓架', '一排長弓掛在架上，弓弦都鬆著。']], (g, v) => {
    sh9(g, 0, 22, 16);
    if (!v) { R(g, OUT, 2, 16, 2, 7); R(g, OUT, 12, 16, 2, 7); R(g, OUT, 0, 1, 16, 17); R(g, '#c8b070', 1, 2, 14, 15); for (let y = 3; y < 17; y += 2) R(g, '#a89050', 1, y, 14, 1);
      R(g, '#f0e6c8', 3, 4, 10, 11); R(g, '#c84a2a', 5, 6, 6, 7); R(g, '#f0e6c8', 7, 8, 2, 3); for (const [x, y] of [[4, 5], [10, 7], [7, 12]]) { R(g, W9[1], x, y, 1, 1); R(g, '#f4f0e4', x + 1, y - 1, 2, 1); } return; }
    R(g, OUT, 0, 3, 2, 20); R(g, OUT, 14, 3, 2, 20); R(g, OUT, 0, 3, 16, 2); R(g, W9[2], 1, 3, 14, 1);
    for (const x of [3, 7, 11]) { for (let y = 5; y < 21; y++) R(g, '#7a4a24', x + Math.round(Math.sin((y - 5) / 15 * Math.PI) * 2), y, 1, 1); R(g, '#d8d0c0', x, 5, 1, 16); R(g, '#d9b45a', x + 2, 12, 1, 2); } }],
  qianji: [16, 24, [['齒輪座', '石座上豎著一個大銅齒輪，會自己慢慢轉。'], ['機關木人', '一具半拆開的機關木人，胸口露出發條。']], (g, v, f) => {
    sh9(g, 0, 22, 16);
    if (!v) { R(g, OUT, 2, 18, 12, 5); R(g, ST9[2], 3, 19, 10, 3);
      for (let a = 0; a < 8; a++) { const t = a / 8 * Math.PI * 2 + f * .4, x = Math.round(8 + Math.cos(t) * 6.5), y = Math.round(10 + Math.sin(t) * 6.5); R(g, OUT, x - 1, y - 1, 3, 3); R(g, '#c8843e', x, y, 1, 1); }
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = Math.hypot(x + .5 - 8, y + .5 - 10); if (d < 6) R(g, d > 4.8 ? OUT : d < 1.6 ? '#3a2a1a' : d < 2.6 ? '#f0c070' : '#c8843e', x, y, 1, 1); }
      return; }
    R(g, OUT, 4, 1, 8, 7); R(g, W9[3], 5, 2, 6, 5); R(g, '#f0c070', 6, 4, 1, 1); R(g, '#f0c070', 9, 4, 1, 1); R(g, OUT, 3, 8, 10, 10); R(g, W9[2], 4, 9, 8, 8);
    R(g, OUT, 6, 10, 4, 4); R(g, '#c8843e', 7, 11, 2, 2); R(g, '#f0c070', 7 + f, 11, 1, 1); R(g, OUT, 1, 9, 3, 7); R(g, W9[3], 2, 10, 1, 5); R(g, OUT, 12, 9, 3, 4); R(g, OUT, 4, 17, 3, 6); R(g, OUT, 9, 17, 3, 6); R(g, W9[3], 5, 18, 1, 4); }],
  wanshen: [16, 28, [['布條架', '竹架上掛滿了各色布條，一條一個願，萬神教替人掛的。'], ['施粥鍋', '大鐵鍋架在灶上，萬神教每天早上在這裡施粥。']], (g, v, f) => {
    if (!v) { sh9(g, 0, 26, 16); R(g, OUT, 1, 2, 2, 25); R(g, OUT, 13, 2, 2, 25); R(g, '#a89a6a', 2, 3, 1, 23); R(g, '#a89a6a', 13, 3, 1, 23); R(g, OUT, 0, 2, 16, 2); R(g, '#c8b888', 1, 2, 14, 1);
      const C = ['#e2574c', '#f2c94d', '#f4f0e6', '#8a4aa8', '#6fa8e8', '#7fb04a']; for (let i = 0; i < 6; i++) { const x = 3 + i * 2 - (i > 2 && f ? 1 : 0); R(g, C[i], x, 4, 1, 6 + (i * 5) % 7); }
      R(g, OUT, 0, 12, 16, 1); for (let i = 0; i < 5; i++) R(g, C[(i + 2) % 6], 3 + i * 2 + f, 13, 1, 4 + (i * 3) % 5); return; }
    sh9(g, 0, 26, 16); R(g, OUT, 0, 18, 16, 9); R(g, '#8a6a4a', 1, 19, 14, 7); R(g, '#a88a6a', 1, 19, 14, 1); R(g, '#1d1622', 5, 23, 6, 3); R(g, '#ff8a3a', 6, 24, 4, 2);
    R(g, OUT, 1, 12, 14, 7); R(g, I9[1], 2, 13, 12, 5); R(g, '#e8dcb8', 3, 13, 10, 2); R(g, '#c8b888', 4, 14, 3, 1);
    R(g, 'rgba(240,240,240,.55)', 5 + f, 6, 2, 5); R(g, 'rgba(240,240,240,.4)', 9 - f, 4, 2, 6); }],
  beihai: [16, 32, [['鯨骨', '一對彎彎的鯨肋骨插在雪裡，冰部的人說這是海給的門。'], ['冰磚垛', '鑿得方方正正的冰磚疊成一垛，底下凍著幾尾大魚。']], (g, v) => {
    sh9(g, 0, 30, 16);
    if (!v) { for (let y = 2; y < 31; y++) { const t = (y - 2) / 28, x = Math.round(3 + Math.sin(t * Math.PI * .9) * 9); R(g, OUT, x - 1, y, 4, 1); R(g, '#e8e4d8', x, y, 2, 1); R(g, '#b8b0a0', x + 1, y, 1, 1); }
      for (let y = 6; y < 31; y++) { const t = (y - 6) / 24, x = Math.round(1 + Math.sin(t * Math.PI * .9) * 7); R(g, OUT, x - 1, y, 3, 1); R(g, '#d8d4c8', x, y, 1, 1); } return; }
    for (const [x, y] of [[0, 22], [8, 22], [4, 14], [0, 6], [8, 6]]) { if (y === 6 && x === 0) continue; R(g, OUT, x, y, 8, 8); R(g, '#b8dcec', x + 1, y + 1, 6, 6); R(g, '#e8f6fc', x + 1, y + 1, 6, 1); R(g, '#8ab8d0', x + 6, y + 2, 1, 5); }
    R(g, '#5a7a8a', 2, 25, 4, 2); R(g, '#5a7a8a', 10, 26, 4, 2); R(g, '#e8f6fc', 6, 9, 2, 1); }],
  crow: [16, 28, [['鴉架', '一根橫木架子，上面停著兩隻黑鴉，歪著頭看人。'], ['鴉架', '鴉架底下一個小木箱，是給線人塞字條的。']], (g, v, f) => {
    sh9(g, 2, 26, 12); R(g, OUT, 6, 4, 3, 23); R(g, W9[1], 7, 5, 1, 21); R(g, OUT, 0, 4, 16, 3); R(g, W9[2], 1, 5, 14, 1);
    for (const [x, d] of [[2, 1], [10, -1]]) { R(g, '#141018', x, 0 + (x === 2 ? f : 0), 4, 4); R(g, '#141018', x + (d > 0 ? 3 : -1), -1 + 1, 2, 2); R(g, '#d8c070', x + (d > 0 ? 5 : -2), 1, 1, 1); R(g, '#b9a6d8', x + 1, 1, 1, 1); }
    R(g, OUT, 4, 24, 7, 3); if (v) { R(g, OUT, 2, 14, 11, 8); R(g, W9[2], 3, 15, 9, 6); R(g, '#141018', 5, 17, 5, 1); R(g, '#b9a6d8', 7, 19, 1, 1); } }],
  huangu: [16, 28, [['白石燈', '一盞白石刻的燈，燈室裡沒點火，供著一節骨頭。'], ['義肢架', '木架上掛著幾隻木手木腳，關節是銅的；換骨樓的招牌貨。']], (g, v) => {
    sh9(g, 1, 26, 14);
    if (!v) { R(g, OUT, 3, 21, 10, 6); R(g, '#d8dcd8', 4, 22, 8, 4); R(g, OUT, 6, 13, 4, 9); R(g, '#e8ecec', 7, 14, 2, 7); R(g, OUT, 2, 6, 12, 8); R(g, '#e8ecec', 3, 7, 10, 6); R(g, '#3a4a5a', 5, 8, 6, 4); R(g, '#e8e4d8', 6, 9, 4, 1); R(g, '#e8e4d8', 6, 11, 4, 1);
      R(g, OUT, 1, 2, 14, 5); R(g, '#f4f6f6', 2, 3, 12, 3); R(g, OUT, 6, 0, 4, 3); return; }
    R(g, OUT, 1, 3, 2, 24); R(g, OUT, 13, 3, 2, 24); R(g, OUT, 1, 3, 14, 2); R(g, W9[2], 2, 3, 12, 1);
    R(g, OUT, 4, 5, 3, 10); R(g, W9[3], 5, 6, 1, 8); R(g, '#c8843e', 4, 9, 3, 1); R(g, OUT, 3, 14, 4, 3); R(g, W9[4], 4, 15, 2, 1);
    R(g, OUT, 9, 5, 3, 16); R(g, W9[3], 10, 6, 1, 14); R(g, '#c8843e', 9, 12, 3, 1); R(g, OUT, 9, 20, 5, 3); R(g, W9[4], 10, 21, 3, 1); }],
  yaobang: [16, 24, [['窯磚垛', '剛出窯的青磚碼成一垛，磚上都蓋著窯幫的戳。'], ['煤筐', '兩筐煤，扁擔橫在上頭；窯幫的人挑了一輩子。']], (g, v) => {
    sh9(g, 0, 22, 16);
    if (!v) { for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) { const x = c * 5 + (r % 2 ? 2 : 0), y = 19 - r * 4; if (x > 11) continue; R(g, OUT, x, y, 6, 5); R(g, r % 2 ? '#8a8a94' : '#a0a0aa', x + 1, y + 1, 4, 3); R(g, '#c0c0c8', x + 1, y + 1, 4, 1); }
      R(g, '#b0603a', 7, 12, 2, 2); return; }
    for (const x of [0, 8]) { R(g, OUT, x, 12, 8, 11); R(g, '#8a6a3a', x + 1, 13, 6, 9); for (let y = 14; y < 22; y += 2) R(g, '#6a4a24', x + 1, y, 6, 1); R(g, '#1a1418', x + 1, 12, 6, 3); R(g, '#3a3036', x + 2, 12, 2, 1); }
    R(g, OUT, 0, 5, 16, 2); R(g, W9[3], 1, 5, 14, 1); for (const x of [3, 11]) R(g, '#5a4a3a', x, 7, 1, 5); }],
  shikui: [16, 32, [['紙幡', '一根竹竿挑著長長的白紙幡，風一吹沙沙響。'], ['紙人', '一個紙紮的小人立在門邊，臉上兩團硃砂。']], (g, v, f) => {
    sh9(g, 3, 30, 10);
    if (!v) { R(g, OUT, 3, 0, 2, 31); R(g, '#8a8a5a', 4, 1, 1, 29); for (let y = 2; y < 26; y++) { const dx = f && y > 12 ? 1 : 0, w = y % 6 === 5 ? 3 : 5; R(g, OUT, 5 + dx, y, w + 1, 1); R(g, '#ece8dc', 5 + dx, y, w, 1); } R(g, '#b5382c', 6, 8, 3, 1); R(g, '#b5382c', 6, 16, 3, 1); return; }
    R(g, OUT, 4, 4, 8, 8); R(g, '#ece8dc', 5, 5, 6, 6); R(g, '#1a1a1e', 6, 7, 1, 1); R(g, '#1a1a1e', 9, 7, 1, 1); R(g, '#dc6350', 5, 9, 2, 1); R(g, '#dc6350', 9, 9, 2, 1);
    R(g, OUT, 3, 12, 10, 15); R(g, '#d8d0c0', 4, 13, 8, 13); R(g, '#b5382c', 4, 16, 8, 1); R(g, OUT, 5, 26, 2, 5); R(g, OUT, 9, 26, 2, 5); }],
  gumu: [16, 22, [['陶甕', '一口封了泥的大陶甕，甕身畫著扭來扭去的紋；別靠太近。'], ['蠱罐', '三個小陶罐疊著，罐口紮著油紙，裡頭有東西在動。']], (g, v, f) => {
    sh9(g, 0, 20, 16);
    if (!v) { for (let y = 2; y < 21; y++) { const t = (y - 2) / 18, w = Math.round(6 + Math.sin(t * Math.PI) * 6); R(g, OUT, 8 - w, y, w * 2, 1); R(g, '#7a4a3a', 9 - w, y, w * 2 - 2, 1); R(g, '#9a6a4a', 9 - w, y, 2, 1); }
      R(g, OUT, 4, 0, 8, 3); R(g, '#5a4a3a', 5, 1, 6, 1); for (let x = 3; x < 13; x++) R(g, '#8ad06a', x, 10 + Math.round(Math.sin(x * 1.2) * 1.5), 1, 1); R(g, '#b48ab8', 7, 14, 2, 2); return; }
    for (const [x, y, s] of [[0, 12, 8], [8, 13, 7], [4, 4, 8]]) { R(g, OUT, x, y, s, s); R(g, '#6a4a5a', x + 1, y + 1, s - 2, s - 2); R(g, '#8a6a7a', x + 1, y + 1, 2, s - 2); R(g, '#e8dcb8', x + 1, y, s - 2, 2); R(g, '#8ad06a', x + 2 + f, y + s - 3, 1, 1); } }],
  qiongqi: [16, 32, [['獸骨門柱', '獸骨綁成的門柱，頂上掛一顆帶角的頭骨；窮奇寨的人才走這種門。'], ['骨堆', '一堆啃乾淨的獸骨，上頭插一面破旗。']], (g, v) => {
    sh9(g, 1, 30, 14);
    if (!v) { R(g, OUT, 5, 8, 6, 23); R(g, '#e8e0c8', 6, 9, 4, 21); R(g, '#c8bca0', 8, 9, 2, 21); for (let y = 12; y < 30; y += 4) R(g, '#5a3a1a', 5, y, 6, 1);
      R(g, OUT, 3, 1, 10, 8); R(g, '#e8e0c8', 4, 2, 8, 6); R(g, '#1a1418', 5, 4, 2, 2); R(g, '#1a1418', 9, 4, 2, 2); R(g, '#1a1418', 7, 7, 2, 1); R(g, OUT, 0, 0, 4, 2); R(g, OUT, 12, 0, 4, 2); R(g, '#e0a030', 1, 0, 2, 1); R(g, '#e0a030', 13, 0, 2, 1); return; }
    for (const [x, y, w] of [[0, 26, 7], [6, 27, 9], [2, 23, 8], [8, 22, 6], [4, 19, 7]]) { R(g, OUT, x, y, w, 3); R(g, '#e8e0c8', x + 1, y + 1, w - 2, 1); }
    R(g, OUT, 7, 2, 2, 18); R(g, '#6a4a24', 7, 3, 1, 16); for (let y = 3; y < 10; y++) { R(g, OUT, 9, y, 6 - ((y * 3) % 4), 1); R(g, '#4a2a14', 9, y, 5 - ((y * 3) % 4), 1); } R(g, '#e0a030', 10, 5, 2, 2); }],
  heshou: [16, 24, [['鐵籠', '粗鐵條的籠子，裡頭黑黑的，只看得到一雙眼。'], ['馴獸樁', '一根磨得發亮的木樁，拴著粗鐵鏈，地上都是爪痕。']], (g, v, f) => {
    sh9(g, 0, 22, 16);
    if (!v) { R(g, OUT, 0, 3, 16, 20); R(g, '#1a1418', 1, 4, 14, 18); R(g, '#d8c070', 5 + f, 11, 1, 1); R(g, '#d8c070', 9 + f, 11, 1, 1);
      for (const x of [1, 4, 7, 10, 13]) { R(g, I9[2], x, 4, 2, 18); R(g, I9[3], x, 4, 1, 18); } R(g, OUT, 0, 2, 16, 3); R(g, I9[3], 1, 3, 14, 1); R(g, OUT, 0, 20, 16, 3); R(g, I9[2], 1, 21, 14, 1); R(g, '#b5502c', 6, 2, 4, 2); return; }
    R(g, OUT, 5, 1, 6, 22); R(g, W9[3], 6, 2, 4, 20); R(g, W9[4], 6, 2, 1, 20); R(g, I9[2], 5, 8, 6, 2);
    for (let i = 0; i < 6; i++) { R(g, OUT, 10 + i, 10 + i * 2, 2, 2); R(g, I9[3], 10 + i, 10 + i * 2, 1, 1); }
    for (const [x, y] of [[1, 18], [2, 20], [12, 21]]) { R(g, '#5a4434', x, y, 3, 1); R(g, '#5a4434', x + 1, y - 1, 3, 1); } }],
  yinwu: [16, 24, [['霧爐', '銅爐裡燒著不知道什麼，冒出來的煙帶一點紅。'], ['紅霧瓶', '一個大肚子的琉璃瓶，裡頭關著一團轉來轉去的紅霧。']], (g, v, f) => {
    sh9(g, 0, 22, 16);
    if (!v) { R(g, OUT, 2, 12, 12, 10); R(g, '#8a5a3a', 3, 13, 10, 8); R(g, '#b07a4a', 3, 13, 3, 8); R(g, '#e86a7a', 3, 16, 10, 1); for (const x of [3, 11]) R(g, OUT, x, 21, 2, 2); R(g, OUT, 1, 10, 14, 3); R(g, '#b07a4a', 2, 11, 12, 1);
      R(g, 'rgba(232,106,122,.55)', 5 + f, 4, 3, 6); R(g, 'rgba(232,106,122,.4)', 8 - f, 1, 3, 7); R(g, 'rgba(255,200,210,.5)', 6, 6 - f, 2, 2); return; }
    for (let y = 4; y < 22; y++) { const t = (y - 4) / 17, w = Math.round(3 + Math.sin(t * Math.PI) * 4); R(g, OUT, 8 - w - 1, y, w * 2 + 2, 1); R(g, 'rgba(200,220,230,.85)', 8 - w, y, w * 2, 1); }
    R(g, OUT, 6, 1, 4, 4); R(g, '#8a5a3a', 7, 2, 2, 2); R(g, '#e86a7a', 5 + f, 10, 5, 4); R(g, '#ffb0bc', 6 + f, 11, 2, 2); R(g, '#c84a5a', 7 - f, 15, 3, 3); }]
};
function buildFacDressSprites() {
  for (const f of FDS_ORDER) {
    const id = FDS_ID[f], mk = FDS_MARK[f];
    defObj(id.flag, 16, 32, 2, 2, (g, v, fr) => XGD.FDS_FLAG(g, f, v, fr));   // v0 平常、v1 起風（facdress.js 照風換）
    defObj(id.lamp, 16, 32, 1, 2, (g, v, fr) => XGD.FDS_LAMP(g, f, fr));
    defObj(id.post, 16, 32, 1, 1, (g) => XGD.FDS_POST(g, f));
    defObj(id.mark, mk[0], mk[1], 2, 2, (g, v, fr) => { if (!XGD.FDS_MARK(g, v, fr, f)) mk[3](g, v, fr, FDS_SET[f]); });
    ODEF[id.lamp].mini = FDS_SET[f].glow; ODEF[id.mark].mini = FDS_SET[f].trim;
  }
}
{ const b0 = buildObjSprites; buildObjSprites = function () { b0.apply(this, arguments); buildFacDressSprites(); }; }
