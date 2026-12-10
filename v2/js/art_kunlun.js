'use strict';
/* V2-RD 崑崙丘的畫：地（灰褐碎石坡、裂地、踩實的營地土、山路、遺址的白玉、亡卒踩出的一圈痕、最西的血霧底；越往西越紅，冬天地上一層髒雪），
 * 物件（驅霧火盆、三色縫成的破曉旗、哨塔、石壘、丘口石柱、裂紋木杖、霧原的遺物、玉階、殘柱、殘碑、枯樹、擔架、望台石、名冊箱、三種採集點），
 * 四種敵人（亡卒、土螻、欽原、合獸）、纏繃帶的兵、物品圖示，畫面特效（流動的紅霧、越濃看得越近、北崖後的三危、整片暗紅的天）。
 * 物件編號 2140–2159；地 140–146。 */
Object.assign(G, { KLSCREE: 140, KLCRACK: 141, KLCAMP: 142, KLPATH: 143, KLJADE: 144, KLDEEP: 145, KLTRACK: 146 });
Object.assign(GC, { [G.KLSCREE]: '#6e6258', [G.KLCRACK]: '#5e5048', [G.KLCAMP]: '#7e6a4e', [G.KLPATH]: '#9a8a70', [G.KLJADE]: '#d6dccc', [G.KLDEEP]: '#5a1a16', [G.KLTRACK]: '#584a42' });
Object.assign(O, { KL_MIST: 2140, KL_BRAZIER: 2141, KL_FLAG: 2142, KL_TOWER: 2143, KL_RAMPART: 2144, KL_GATE: 2145, KL_STAFF: 2146, KL_RELIC: 2147, KL_STEP: 2148,
  KL_COLUMN: 2149, KL_STELE: 2150, KL_DEADTREE: 2151, KL_LITTER: 2152, KL_VIEW: 2153, KL_ROLLS: 2154, GN_KLJADE: 2155, GN_KLGEM: 2156, GN_KLFEATHER: 2157 });
(function () {
  const d = (id, n, b, l, t, mini) => { ODEF[id] = { n, b: !!b, s: false, l: l || 0, t: t || '' }; if (mini) ODEF[id].mini = mini; };
  d(O.KL_MIST, '血霧', 1, 0, '紅霧濃得像一堵牆，伸手進去就看不見手。再往前一步就回不來了。', '#6a1a16');
  d(O.KL_BRAZIER, '驅霧火盆', 1, 4, '鐵盆裡燒著霧晶粉拌的柴，火苗發白，霧碰到火光就往後縮。', '#f0a040');
  d(O.KL_FLAG, '破曉軍旗', 1, 0, '', '#c84a3a');
  d(O.KL_TOWER, '哨塔', 1, 0, '四根木柱撐起一個小台子，台上掛著一面銅鑼。', '#6a5038');
  d(O.KL_RAMPART, '石壘', 1, 0, '從山上搬下來的石頭一塊塊壘起來，縫裡塞著泥。朝西那面被霧燻得發黑。', '#6a6660');
  d(O.KL_GATE, '崑崙丘口', 1, 0, '', '#b8b0a0');
  d(O.KL_STAFF, '裂紋木杖', 1, 0, '', '#8a5a3a');
  d(O.KL_RELIC, '遺物', 1, 0, '', '#e8c890');
  d(O.KL_STEP, '玉階', 1, 0, '', '#e8ece0');
  d(O.KL_COLUMN, '半截石柱', 1, 0, '白玉的柱子斷成半截，斷口被霧蝕得發紅。柱身刻的雲紋還看得出來。', '#d8dcd0');
  d(O.KL_STELE, '殘碑', 1, 0, '', '#c8ccc0');
  d(O.KL_DEADTREE, '枯樹', 1, 0, '樹皮一片片翹起來，枝上一片葉子也沒有。樹身上有幾個針眼大的小洞。');
  d(O.KL_LITTER, '擔架', 0, 0, '', '#c8b898');
  d(O.KL_VIEW, '望台石', 1, 0, '', '#8a8278');
  d(O.KL_ROLLS, '名冊箱', 1, 0, '一只木箱，塞滿捲起來的名冊。每一捲的封口都寫著一個營的番號。', '#8a6a44');
  d(O.GN_KLJADE, '玉屑', 1); d(O.GN_KLGEM, '霧晶', 1); d(O.GN_KLFEATHER, '青鳥羽', 1);
})();

/* ---------- 地：整張逐像素畫 ---------- */
const KLC = {
  [G.KLSCREE]: ['#5e544a', '#6a5e52', '#76695c', '#82756a', '#8e8274'], [G.KLCRACK]: ['#4e4440', '#5a4e48', '#665850', '#70625a', '#7a6c62'],
  [G.KLCAMP]: ['#6a5640', '#766046', '#826c50', '#8c7656', '#98825e'], [G.KLPATH]: ['#7e705c', '#8a7c66', '#968870', '#a2947a', '#ae9f84'],
  [G.KLJADE]: ['#b8beb0', '#c8cec0', '#d6dccc', '#e2e6da', '#eef0e6'], [G.KLDEEP]: ['#3a1210', '#4a1814', '#561c18', '#62221c', '#6e281e'],
  [G.KLTRACK]: ['#4a3e38', '#52463e', '#5a4c44', '#62544a', '#6a5a50']
};
// 到亡卒巡行路線（KL_ROUTE 繞一圈的折線，格心座標）的距離
function klRouteD(X, Y) { let m = 99; for (let i = 0; i < KL_ROUTE.length; i++) { const a = KL_ROUTE[i], b = KL_ROUTE[(i + 1) % KL_ROUTE.length], ax = a[0] + .5, ay = a[1] + .5, dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy, u = clamp(((X - ax) * dx + (Y - ay) * dy) / L, 0, 1), ex = X - ax - u * dx, ey = Y - ay - u * dy; m = Math.min(m, ex * ex + ey * ey); } return Math.sqrt(m); }
function klGround(g) {
  const W = MW * 16, H = MH * 16, img = g.getImageData(0, 0, W, H), dd = img.data, cache = {};
  const col = (h) => cache[h] || (cache[h] = rgb(h));
  const tAt = (px, py) => GR[K(clamp(px >> 4, 0, MW - 1), clamp(py >> 4, 0, MH - 1))];
  const MF = new Float32Array(MW * MH); for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) MF[K(x, y)] = Math.min(4.5, klMistF(x, y));
  const mf = (X, Y) => { const x0 = clamp(Math.floor(X - .5), 0, MW - 2), y0 = clamp(Math.floor(Y - .5), 0, MH - 2), u = clamp(X - .5 - x0, 0, 1), v = clamp(Y - .5 - y0, 0, 1);
    return (MF[K(x0, y0)] * (1 - u) + MF[K(x0 + 1, y0)] * u) * (1 - v) + (MF[K(x0, y0 + 1)] * (1 - u) + MF[K(x0 + 1, y0 + 1)] * u) * v; };
  const winter = SEASON === 3;
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
    const o = (py * W + px) * 4, X = px / 16, Y = py / 16;
    const jx = (vnoise(X * 1.6, Y * 1.6, 2170) - .5) * 9, jy = (vnoise(X * 1.6, Y * 1.6, 2171) - .5) * 9;
    let t = tAt(px + jx | 0, py + jy | 0); const t0 = tAt(px, py);
    if (t0 === G.KLTRACK || t === G.KLTRACK) t = t0 === G.KLTRACK ? G.KLSCREE : t0;   // 亡卒踩出的一圈：照路線的折線畫，不照格子（下面）
    if (t0 === G.KLDEEP || t === G.KLDEEP) t = t0;
    if ((t === G.KLSCREE || t === G.KLCRACK) && (t0 === G.KLSCREE || t0 === G.KLCRACK)) t = vnoise((X - .5) / 5, (Y - .5) / 5, 2143) + (h2(px >> 1, py >> 1, 2185) - .5) * .02 > .66 ? G.KLCRACK : G.KLSCREE;   // 裂地的邊照雜訊畫圓，不照格子
    const n = vnoise(X / 1.4, Y / 1.4, 2172) * .6 + h2(px, py, 2173) * .4, P5 = KLC[t] || KLC[G.KLSCREE];
    let c = P5[n < .3 ? 0 : n < .48 ? 1 : n < .68 ? 2 : n < .88 ? 3 : 4];
    if (t === G.KLSCREE || t === G.KLCRACK) {   // 碎石：一顆顆亮面、暗面的小石子
      const s = h2(px >> 1, py >> 1, 2174); if (s > .96) c = P5[4]; else if (h2(px >> 1, (py - 1) >> 1, 2174) > .96) c = P5[0];
    }
    if (t === G.KLCRACK) { const v = vnoise(X * 1.3, Y * 1.3, 2175), w = vnoise(X * .6, Y * .6, 2176); if (Math.abs(v - .5) < .03 && w > .45) c = '#2e2624'; else if (Math.abs(v - .5) < .06 && w > .45) c = P5[0]; }   // 裂開的地：細碎的裂紋，一片片斷開
    if (t === G.KLJADE) { const bx = (px + ((py >> 3) % 2) * 4) % 8, by = py % 8; if (bx === 0 || by === 0) c = '#a8ae9e'; else if (bx === 1 || by === 1) c = '#f4f6ee'; if (h2(px >> 2, py >> 2, 2177) > .93) c = '#8a8e80'; }   // 玉磚縫、碎角
    if (t === G.KLCAMP && h2(px >> 1, py >> 1, 2178) > .985) c = '#4e3e2e';   // 腳印、炭屑
    if (t === G.KLPATH && Math.abs(((py + jy * .3) % 16) - 8) > 5 && h2(px >> 1, py >> 1, 2179) > .55) c = P5[1];
    if (t === G.KLDEEP) { const w = vnoise(X / 2, Y / 3, 2180); c = w > .6 ? P5[3] : w > .4 ? P5[2] : P5[1]; }
    if (winter && t !== G.KLDEEP && t !== G.KLPATH) { const sn = vnoise((px + py) / 13, (px - py) / 13, 2181) * .7 + h2(px, py, 2182) * .3; if (sn > .62) c = sn > .7 ? '#b8b4ac' : '#9a948a'; }   // 髒雪：灰白，被霧染過
    if (t !== G.KLPATH && t !== G.KLDEEP && t !== G.KLJADE) { const dr = klRouteD(X + jx * .02, Y + jy * .02); if (dr < 1.1) { const tr = KLC[G.KLTRACK]; c = dr < .7 ? tr[n < .45 ? 1 : n < .8 ? 2 : 3] : (h2(px, py, 2186) > .5 ? tr[2] : c); if (dr < .7 && h2(px >> 1, py >> 1, 2187) > .93) c = tr[0]; } }
    let q = col(c), r = q[0], gg = q[1], b = q[2];
    const f = t === G.KLDEEP ? 0 : mf(X, Y), a = clamp(f / 4.5, 0, 1) * .3;   // 越往西越紅
    r += (128 - r) * a; gg += (34 - gg) * a; b += (30 - b) * a;
    dd[o] = r; dd[o + 1] = gg; dd[o + 2] = b; dd[o + 3] = 255;
  }
  g.putImageData(img, 0, 0);
}

/* ---------- 物件 ---------- */
function buildKunlunSprites() {
  const shadow = (g, x, y, w) => { R(g, 'rgba(20,10,10,.22)', x + 1, y, w - 2, 1); R(g, 'rgba(20,10,10,.28)', x, y + 1, w, 1); };
  const JADE = ['#9a9e90', '#c4c8ba', '#dfe3d6', '#f2f4ec'], WD = ['#3a2a1e', '#5a4230', '#7a5a40', '#9a7652'], IRON = ['#2a2628', '#45403e', '#625c58'];
  // 驅霧火盆：三腳鐵架托一只鐵盆，白黃的火（三格）
  defObj(O.KL_BRAZIER, 16, 26, 1, 3, (g, v, f) => {
    shadow(g, 2, 24, 12);
    for (const [x0, x1] of [[4, 2], [11, 13], [8, 8]]) chLine(g, x0, 15, x1, 24, IRON[1]);
    R(g, OUT, 1, 11, 14, 6); R(g, IRON[1], 2, 12, 12, 4); R(g, IRON[2], 2, 12, 12, 1); R(g, IRON[0], 3, 15, 10, 1); for (const x of [4, 8, 11]) R(g, '#a85a2a', x, 13, 2, 1);
    const h = [9, 11, 10][f]; R(g, '#e8672e', 4, 12 - h + 2, 8, h - 1); R(g, '#f6b23c', 5, 12 - h + 4, 6, h - 3); R(g, '#fff4c8', 6 + (f % 2), 12 - h + 6, 3, h - 5);
    R(g, '#e8672e', 3 + f * 3, 12 - h, 1, 2); R(g, '#f6b23c', 7, 12 - h - 1 - (f === 1 ? 1 : 0), 2, 2);
    for (let i = 0; i < 3; i++) R(g, `rgba(255,230,180,${.5 - i * .15})`, 6 + ((f + i) % 3), 1 + i * 0 + (2 - i), 1, 1);
  });
  // 破曉軍旗：三面舊旗縫成一面（紅、青、土黃），縫線歪扭；兩格飄
  defObj(O.KL_FLAG, 16, 38, 1, 2, (g, v, f) => {
    shadow(g, 3, 36, 8); R(g, OUT, 2, 1, 3, 36); R(g, WD[2], 3, 2, 1, 34); R(g, '#d8b050', 2, 0, 3, 2);
    const C = ['#b83a2e', '#3a6a7a', '#b8924a'], D = ['#8a2a22', '#2a4a5a', '#8a6a32'];
    for (let y = 3; y < 19; y++) { const sw = Math.round(Math.sin(y / 3.5 + f * 2) * 1.2);
      R(g, OUT, 5, y, 11, 1);
      for (let x = 5; x < 15; x++) { const s = x < 8 ? 0 : x < 11 ? 1 : 2; R(g, (y + x) % 5 === 0 ? D[s] : C[s], x, y + (x > 9 ? sw : 0), 1, 1); }
      if (y % 2) { R(g, '#e8dcc0', 8, y, 1, 1); R(g, '#e8dcc0', 11, y + sw, 1, 1); } }
    R(g, OUT, 5, 19, 11, 1); R(g, '#f0e6cc', 9, 9, 2, 3); R(g, '#f0e6cc', 8, 10, 4, 1);
  });
  // 哨塔：四根木柱、斜撐，台上一圈欄杆、一面銅鑼
  defObj(O.KL_TOWER, 24, 46, 1, 1, (g) => {
    R(g, 'rgba(20,10,10,.25)', 2, 43, 20, 3);
    for (const x of [3, 19]) { R(g, OUT, x - 1, 14, 4, 31); R(g, WD[2], x, 15, 2, 29); R(g, WD[3], x, 15, 1, 29); }
    for (const x of [8, 14]) { R(g, OUT, x - 1, 16, 3, 27); R(g, WD[1], x, 17, 1, 25); }
    chLine(g, 4, 20, 19, 40, WD[1]); chLine(g, 19, 20, 4, 40, WD[1]); chLine(g, 4, 30, 19, 30, WD[2]);
    R(g, OUT, 0, 10, 24, 6); R(g, WD[2], 1, 11, 22, 4); R(g, WD[3], 1, 11, 22, 1); for (let x = 3; x < 22; x += 4) R(g, WD[0], x, 12, 1, 3);
    for (const x of [1, 22]) { R(g, OUT, x - 1, 2, 3, 9); R(g, WD[2], x, 3, 1, 7); } R(g, OUT, 0, 2, 24, 3); R(g, WD[3], 1, 3, 22, 1);
    R(g, OUT, 9, 4, 7, 7); R(g, '#c8a040', 10, 5, 5, 5); R(g, '#f0d070', 11, 6, 2, 2); R(g, '#8a6a20', 14, 8, 1, 2);
  });
  OBJSPR[O.KL_TOWER].ox = -4;
  // 石壘：一塊塊灰石壘起來，朝西那面燻黑
  defObj(O.KL_RAMPART, 16, 22, 3, 1, (g, v) => {
    shadow(g, 0, 20, 16); R(g, OUT, 0, 5, 16, 16);
    const rows = [[6, 4], [10, 4], [14, 4], [18, 3]];
    rows.forEach(([y, h], j) => { let x = (j + v) % 2 ? -3 : 0; while (x < 16) { const w = 5 + ((h2(x, j, 2190 + v) * 4) | 0), c = ['#6a6660', '#7a766e', '#5e5a54'][(x + j + v + 9) % 3];
      R(g, c, Math.max(0, x) + 1, y, Math.min(w - 1, 15 - Math.max(0, x)), h - 1); R(g, shade(c, 1.2), Math.max(0, x) + 1, y, Math.min(w - 1, 15 - Math.max(0, x)), 1); x += w; } });
    R(g, 'rgba(40,12,10,.35)', 0, 5, 3, 16);
  });
  // 丘口石柱：方柱、柱頭一塊石帽，柱身刻的字蝕得只剩一個「崑」；柱間一條麻繩掛紅布
  defObj(O.KL_GATE, 16, 46, 2, 2, (g, v, f) => {
    R(g, 'rgba(20,10,10,.3)', 1, 43, 14, 3);
    R(g, OUT, 3, 6, 10, 39); R(g, '#a8a090', 4, 7, 8, 37); R(g, '#c4bcac', 4, 7, 2, 37); R(g, '#8a8274', 10, 7, 2, 37);
    for (let y = 12; y < 42; y += 6) R(g, '#7a7264', 4, y, 8, 1);
    R(g, OUT, 1, 1, 14, 7); R(g, '#b8b0a0', 2, 2, 12, 4); R(g, '#d8d0c0', 2, 2, 12, 1); R(g, '#8a8274', 2, 6, 12, 1);
    if (!v) { R(g, '#3a3028', 6, 15, 4, 1); R(g, '#3a3028', 7, 14, 1, 6); R(g, '#3a3028', 5, 18, 6, 1); R(g, '#3a3028', 6, 20, 1, 3); R(g, '#3a3028', 9, 20, 1, 3); }
    R(g, 'rgba(120,30,24,.35)', 3, 30, 10, 15);   // 腳下被霧染紅
    const ry = v ? 24 : 28; chLine(g, v ? 3 : 13, ry, v ? 0 : 15, ry + 6, '#a89060', 0);
    R(g, '#c83a2a', v ? 1 : 13, ry + 4 + f, 2, 4);
  });
  // 裂紋木杖：插在地上，刻滿裂紋，頂上一撮紅布
  defObj(O.KL_STAFF, 16, 30, 2, 2, (g, v, f) => {
    shadow(g, 5, 28, 6); R(g, OUT, 6, 3, 4, 26); R(g, WD[2], 7, 4, 2, 24); R(g, WD[3], 7, 4, 1, 24);
    for (let y = 6; y < 27; y += 3) { R(g, '#2a1a12', 7 + (y % 2), y, 1, 2); R(g, '#2a1a12', 8 - (y % 2), y + 1, 1, 1); }
    R(g, OUT, 5, 1, 6, 4); R(g, WD[1], 6, 2, 4, 2);
    for (let i = 0; i < 6; i++) R(g, i % 2 ? '#e05040' : '#a82a22', 9 + (v ? 0 : 1), 3 + i + (i > 2 ? f : 0), 2 + (i > 3 ? f : 0), 1);
  });
  // 遺物：木名牌（繫著麻繩）、插在土裡的斷刃、油紙包的家書
  defObj(O.KL_RELIC, 16, 16, 4, 1, (g, v) => {
    shadow(g, 3, 13, 10);
    if (v <= 1) { const x = v ? 5 : 4; R(g, OUT, x, 6, 8, 8); R(g, '#a8845a', x + 1, 7, 6, 6); R(g, '#c8a070', x + 1, 7, 6, 1); for (const yy of [9, 11]) R(g, '#5a3a22', x + 2, yy, 4, 1); R(g, '#3a2a1a', x + 3, 8, 1, 1);
      chLine(g, x + 3, 6, x + 1 + v * 4, 2, '#c8b890', 0); return; }
    if (v === 2) { R(g, OUT, 6, 1, 4, 13); R(g, '#b8bcc8', 7, 2, 2, 10); R(g, '#eef0f4', 7, 2, 1, 6); R(g, '#8a5a3a', 7, 8, 2, 2); R(g, OUT, 7, 0, 2, 2); R(g, '#4a3a2a', 4, 12, 8, 2); return; }
    R(g, OUT, 2, 6, 12, 8); R(g, '#c8b080', 3, 7, 10, 6); R(g, '#a8905c', 3, 12, 10, 1); chLine(g, 3, 7, 8, 10, '#8a7448', 0); chLine(g, 12, 7, 8, 10, '#8a7448', 0); R(g, '#b83a2e', 7, 9, 2, 2);
  });
  // 玉階：一塊白玉階石；第五階有一道承光的凹槽；按開後滑開半寸、底下空了
  defObj(O.KL_STEP, 16, 18, 3, 1, (g, v) => {
    R(g, 'rgba(20,10,10,.25)', 0, 15, 16, 3);
    R(g, OUT, 0, 3, 16, 14); R(g, JADE[2], 1, 4, 14, 8); R(g, JADE[3], 1, 4, 14, 2); R(g, JADE[1], 1, 12, 14, 4); R(g, JADE[0], 1, 15, 14, 1);
    for (const x of [3, 12]) R(g, JADE[1], x, 7, 1, 3); R(g, JADE[0], 6, 13, 4, 1);
    if (h2(v, 3, 2191) > .3) R(g, OUT, 13, 4, 2, 2);
    if (v === 2) { R(g, '#a8ae9e', 4, 7, 8, 2); R(g, '#8a8e80', 4, 8, 8, 1); }
    if (v === 1) { R(g, OUT, 4, 5, 9, 6); R(g, '#3a3832', 5, 6, 7, 4); R(g, JADE[2], 2, 4, 3, 7); }
  });
  // 半截石柱：白玉柱，雲紋，斷口發紅（三種高低）
  defObj(O.KL_COLUMN, 16, 36, 3, 1, (g, v) => {
    const top = [8, 16, 22][v]; R(g, 'rgba(20,10,10,.25)', 1, 33, 14, 3);
    R(g, OUT, 3, top, 10, 35 - top); R(g, JADE[2], 4, top + 1, 8, 33 - top); R(g, JADE[3], 4, top + 1, 2, 33 - top); R(g, JADE[1], 10, top + 1, 2, 33 - top);
    for (let y = top + 4; y < 30; y += 5) { R(g, JADE[0], 5, y, 3, 1); R(g, JADE[0], 7, y + 1, 3, 1); }
    R(g, OUT, 1, 31, 14, 4); R(g, JADE[1], 2, 32, 12, 2);
    for (let x = 4; x < 12; x++) R(g, x % 3 ? '#b86a5a' : OUT, x, top + (x % 2), 1, 1);
  });
  // 殘碑：白玉碑斷了上半截，字刻得淺
  defObj(O.KL_STELE, 16, 30, 1, 1, (g) => {
    R(g, 'rgba(20,10,10,.25)', 1, 27, 14, 3); R(g, OUT, 2, 6, 12, 22); R(g, JADE[2], 3, 7, 10, 20); R(g, JADE[3], 3, 7, 2, 20); R(g, JADE[1], 11, 7, 2, 20);
    for (let y = 10; y < 25; y += 3) for (let x = 5; x < 11; x += 2) if (h2(x, y, 2192) > .3) R(g, '#8a8e80', x, y, 1, 2);
    R(g, OUT, 2, 5, 4, 1); R(g, OUT, 6, 4, 4, 1); R(g, OUT, 10, 6, 4, 1);
    R(g, OUT, 0, 26, 16, 3); R(g, '#8a8278', 1, 27, 14, 1);
  });
  // 枯樹：灰黑、裂皮，枝全朝東彎
  defObj(O.KL_DEADTREE, 22, 34, 2, 1, (g, v) => {
    if (v) { g.translate(22, 0); g.scale(-1, 1); }
    R(g, 'rgba(20,10,10,.22)', 5, 32, 12, 2); const T = '#4a423c', D = '#2a2420', L = '#6a6058';
    for (let y = 12; y < 33; y++) { const x = 9 + Math.round(Math.sin(y / 6) * 1.2); R(g, OUT, x - 1, y, 5, 1); R(g, T, x, y, 3, 1); R(g, L, x, y, 1, 1); R(g, D, x + 2, y, 1, 1); if (y % 5 === 0) R(g, D, x + 1, y, 1, 2); }
    for (const [x0, y0, dx, n] of [[10, 14, 1, 9], [10, 18, 1, 7], [9, 12, 0, 8], [9, 20, -1, 5], [11, 11, 1, 6]]) for (let i = 0; i < n; i++) { const x = x0 + dx * i + (i > n / 2 ? 1 : 0), y = y0 - Math.round(i * (dx ? .6 : 1)); R(g, OUT, x, y - 1, 1, 3); R(g, i > n - 3 ? D : T, x, y, 1, 1); }
    R(g, OUT, 6, 31, 9, 3); R(g, D, 7, 32, 7, 1);
  });
  // 擔架：兩根竹竿繃一塊帆布；有人的蓋著軍毯，頭上纏著繃帶
  defObj(O.KL_LITTER, 16, 16, 2, 1, (g, v) => {
    R(g, 'rgba(20,10,10,.2)', 1, 13, 14, 2);
    for (const y of [3, 12]) { R(g, OUT, 0, y - 1, 16, 3); R(g, '#a8a070', 0, y, 16, 1); }
    R(g, OUT, 1, 3, 14, 10); R(g, '#c8b898', 2, 4, 12, 8); R(g, '#a8987a', 2, 11, 12, 1); R(g, '#8a3a2a', 9, 6, 3, 2);
    if (!v) return;
    R(g, OUT, 1, 4, 5, 7); R(g, '#c89a7a', 2, 5, 3, 5); R(g, '#f0ece0', 2, 5, 3, 2); R(g, '#c83a2a', 3, 6, 1, 1);   // 頭、繃帶
    R(g, OUT, 5, 3, 10, 10); R(g, '#5a5a4a', 6, 4, 8, 8); R(g, '#6e6e5a', 6, 4, 8, 2); R(g, '#4a4a3a', 6, 9, 8, 1); R(g, '#7a3a2e', 6, 6, 8, 1);
  });
  // 望台石：兩格寬的一塊平頂大石，邊上插一根量方位的木樁
  defObj(O.KL_VIEW, 32, 22, 1, 1, (g) => {
    R(g, 'rgba(20,10,10,.25)', 1, 19, 30, 3);
    blob(g, 16, 13, 14.5, 7.5, 2193, ['#4a4440', '#6a625a', '#867c72', '#a29888']);
    R(g, '#b0a698', 6, 8, 18, 2); R(g, '#8a8076', 6, 10, 18, 1);
    R(g, OUT, 25, 1, 3, 12); R(g, WD[2], 26, 2, 1, 10); R(g, '#c83a2a', 26, 2, 3, 2);
    for (const [x, y] of [[9, 9], [14, 8], [19, 9]]) R(g, '#5a524a', x, y, 2, 1);
  });
  OBJSPR[O.KL_VIEW].ox = 0;
  // 名冊箱：一只木箱，塞滿捲起來的名冊
  defObj(O.KL_ROLLS, 16, 20, 1, 1, (g) => {
    shadow(g, 1, 18, 14); R(g, OUT, 1, 8, 14, 11); R(g, WD[2], 2, 9, 12, 9); R(g, WD[3], 2, 9, 12, 1); R(g, WD[1], 2, 13, 12, 1);
    for (const [x, y] of [[3, 4], [6, 3], [9, 5], [11, 3], [4, 6], [8, 6]]) { R(g, OUT, x - 1, y - 1, 4, 5); R(g, '#e8dcc0', x, y, 2, 3); R(g, '#c8b890', x, y + 2, 2, 1); R(g, '#b83a2e', x, y + 1, 2, 1); }
  });
  // 採集點：玉屑（白玉碎片堆）、霧晶（地裡冒出的紅色晶簇）、青鳥羽（石上一根青羽）。礦類：0、2 可採，1、3 採過
  defObj(O.GN_KLJADE, 16, 16, 4, 1, (g, v) => {
    if (v % 2) { blob(g, 8, 11, 6, 3, 2194, ['#4a4440', '#5a524a', '#625a52', '#6a6258']); R(g, JADE[2], 5, 10, 2, 1); return; }
    shadow(g, 1, 13, 14); blob(g, 8, 10, 6.5, 4, 2195, JADE);
    for (const [x, y] of [[4, 8], [9, 6], [11, 10], [6, 11]]) { R(g, OUT, x - 1, y - 1, 4, 3); R(g, JADE[3], x, y, 2, 1); R(g, JADE[1], x, y + 1, 2, 1); }
  });
  defObj(O.GN_KLGEM, 16, 18, 4, 2, (g, v, f) => {
    if (v % 2) { blob(g, 8, 13, 6, 3, 2196, ['#2a1210', '#3a1a16', '#4a201a', '#56261e']); R(g, '#8a2a22', 7, 12, 2, 1); return; }
    shadow(g, 2, 15, 12);
    for (const [x, h, w] of [[3, 7, 3], [6, 12, 4], [10, 9, 3], [12, 5, 2]]) { const y = 16 - h; R(g, OUT, x - 1, y - 1, w + 2, h + 1); R(g, '#a82a22', x, y, w, h); R(g, '#e8503a', x, y, 1, h); R(g, '#6a1410', x + w - 1, y + 1, 1, h - 1); R(g, f ? '#ffc0a0' : '#ff8a6a', x, y, 1, 1); }
  });
  defObj(O.GN_KLFEATHER, 16, 16, 2, 2, (g, v, f) => {
    shadow(g, 2, 13, 12); blob(g, 8, 11, 6, 3, 2197, ['#4a4440', '#6a625a', '#7a7068', '#8a8076']);
    if (v) return;
    chLine(g, 3, 11, 12, 4 - f, '#e8f4f0', 1);
    for (let i = 0; i < 8; i++) { const x = 4 + i, y = 10 - Math.round(i * .7) - (i > 5 ? f : 0); R(g, '#3aa8b8', x, y - 2, 1, 2); R(g, '#5ad0e0', x, y + 1, 1, 1); R(g, '#2a7a8a', x + 1, y - 2, 1, 1); }
  });
  for (const id of [O.KL_TOWER, O.KL_RAMPART, O.KL_GATE, O.KL_COLUMN, O.KL_STELE, O.KL_DEADTREE, O.KL_FLAG, O.KL_VIEW]) if (SEASON === 3) for (const fs of OBJSPR[id].v) for (const c of fs) snowCap(c, id);
}
{ const BR0 = buildRoadSprites; buildRoadSprites = function () { BR0(); buildKunlunSprites(); }; }

/* ---------- 敵人（16×16，朝右）：亡卒（霧裡的黑影，破甲、長槍、眼窩兩點紅）、土螻（四角的羊）、欽原（大如鴛鴦的蜂）、合獸（狼身、鹿角、一條蛇尾） ---------- */
const KL_SPR = {
  dead: [[
    '..........s.....',
    '....oooo..s.....',
    '...oddddo.s.....',
    '...odrdrdos.....',
    '...oddddoos.....',
    '..ooaaaaoso.....',
    '.oaAaaaAaso.....',
    '.oaRRRRRaso.....',
    '.oaAaaaAa.s.....',
    '..oaaaaao.s.....',
    '..oaaaaao.s.....',
    '...oaoaao.s.....',
    '...oaooao.......',
    '...oaooao.......',
    '...ooo.oo.......',
    '................'], [
    '..........s.....',
    '....oooo..s.....',
    '...oddddo.s.....',
    '...odrdrdos.....',
    '...oddddoos.....',
    '..ooaaaaoso.....',
    '.oaAaaaAaso.....',
    '.oaRRRRRaso.....',
    '.oaAaaaAa.s.....',
    '..oaaaaao.s.....',
    '..oaaaaao.s.....',
    '...oaoaao.s.....',
    '...oaoaao.......',
    '..oaoo.oao......',
    '..ooo...oo......',
    '................']],
  tulou: [[
    '................',
    '..........h..h..',
    '.........hHohHo.',
    '........hoowwoh.',
    '........owwwwwo.',
    '.......owwewwwwo',
    '.ooooooowwwwwKKo',
    'owwwwwwwwwwwwoo.',
    'owWwwWwwWwwwwo..',
    'owwwwwwwwwwwwo..',
    '.oWwwWwwWwwwo...',
    '..owwwwwwwwo....',
    '..okoo..okoo....',
    '..oko...oko.....',
    '..ooo...ooo.....',
    '................'], [
    '................',
    '..........h..h..',
    '.........hHohHo.',
    '........hoowwoh.',
    '........owwwwwo.',
    '.......owwewwwwo',
    '.ooooooowwwwwKKo',
    'owwwwwwwwwwwwoo.',
    'owWwwWwwWwwwwo..',
    'owwwwwwwwwwwwo..',
    '.oWwwWwwWwwwo...',
    '..owwwwwwwwo....',
    '..okoo.okoo.....',
    '.oko....oko.....',
    '.ooo....ooo.....',
    '................']],
  qin: [[
    '................',
    '................',
    '....ll....ll....',
    '...lLLl..lLLl...',
    '...lLLLllLLLl...',
    '....lLLooLLl....',
    '.....oyyyoo.....',
    '...ooyKyKyeo....',
    '..oyKyKyKyyyo...',
    '.oKyKyKyKyyyeo..',
    '..oyKyKyKyyyo...',
    's..ooyyyyoo.....',
    '.ss..oooo.......',
    '................',
    '................',
    '................'], [
    '................',
    '................',
    '................',
    '................',
    '..lLLl....lLLl..',
    '.lLLLLlllLLLLl..',
    '..ll.oyyyoo.ll..',
    '...ooyKyKyeo....',
    '..oyKyKyKyyyo...',
    '.oKyKyKyKyyyeo..',
    '..oyKyKyKyyyo...',
    's..ooyyyyoo.....',
    '.ss..oooo.......',
    '................',
    '................',
    '................']],
  chim: [[
    '...........h.h..',
    '..........hoh.h.',
    '...........hho..',
    '..........ooo...',
    '.........oaaao..',
    '........oAaeaaoo',
    'gg......oaaaaawo',
    'gGg.oooooaaaaoo.',
    '.ggoaaabbbbaaao.',
    '..oaAaabbbbaaao.',
    '..oaaaabbbbaaao.',
    '...oaAaaaaaaao..',
    '...oao.oo.oaoo..',
    '...oao.....oao..',
    '...ooo.....ooo..',
    '................'], [
    '...........h.h..',
    '..........hoh.h.',
    '...........hho..',
    '..........ooo...',
    '.........oaaao..',
    '........oAaeaaoo',
    '.g......oaaaaawo',
    'gGg.oooooaaaaoo.',
    'g.goaaabbbbaaao.',
    '..oaAaabbbbaaao.',
    '..oaaaabbbbaaao.',
    '...oaAaaaaaaao..',
    '...oao..o.oaoo..',
    '..oao.....oao...',
    '..ooo.....ooo...',
    '................']]
};
const KL_PAL = {
  dead: { o: 'rgba(12,4,4,.9)', d: '#2a1e1e', r: '#ff4a3a', a: '#3a2e2e', A: '#5a4440', R: '#8a2a22', s: '#8a8a94' },
  tulou: { o: OUT, w: '#a89c8a', W: '#857868', h: '#e0d8c0', H: '#b8ac90', e: '#e84a2a', k: '#3a3028', K: '#6a3a2a' },
  qin: { o: OUT, l: 'rgba(220,236,244,.75)', L: 'rgba(170,200,220,.6)', y: '#d8a020', K: '#2a2018', e: '#e83a2a', s: '#d8d0c0' },
  chim: { o: OUT, a: '#7a7480', A: '#5a5462', e: '#f2c94d', w: '#f4f0e6', h: '#c8a878', b: '#8a5a3a', g: '#4a7a3a', G: '#2a4a22' }
};
const KL_SPRC = {};
function klSprite(id, now) {
  const fs = KL_SPR[id], sp = id === 'qin' ? 90 : 420, f = fs.length > 1 ? ((now / sp) | 0) % fs.length : 0, key = id + f;
  if (!KL_SPRC[key]) { const [c, g] = mkc(16, 16); PX(g, fs[f], KL_PAL[id], 0, 0); KL_SPRC[key] = c; }
  return KL_SPRC[key];
}
// 借瘴澤的 zz 路子（各處都認得 zz：不加人形的頭、不換樣子），名字帶 kl_ 的由這裡畫
Object.assign(FOE_SPR, { kl_dead: { zz: 'kl_dead' }, kl_tulou: { zz: 'kl_tulou' }, kl_qinyuan: { zz: 'kl_qin' }, kl_chimera: { zz: 'kl_chim' } });
{ const ZS0 = zzSprite; zzSprite = function (id, now) { return /^kl_/.test(id) ? klSprite(id.slice(3), now) : ZS0(id, now); }; }
// 纏繃帶的兵：頭上一圈白布、滲一點紅
{ const CS0 = charSprite, KLB = new Map(); charSprite = function (look, back) {
  const c = CS0(look, back); if (!look || !look.klband || look.spr) return c;
  let o = KLB.get(c); if (!o) { const [d, g] = mkc(16, 16); g.drawImage(c, 0, 0); const top = look.head === 'helmet' ? 6 : 4;
    R(g, '#f0ece0', 3, top, 10, 1); R(g, '#d8d4c8', 3, top + 1, 2, 1); if (!back) R(g, '#c83a2a', 10, top, 2, 1); else R(g, '#f0ece0', 6, top + 1, 2, 2);
    d.legs = c.legs; o = d; KLB.set(c, o); }
  return o;
}; }
// 亡卒：霧裡的黑影，身子半透明、腳下拖著紅霧
{ const DE0 = drawEnt; drawEnt = function (e, p, now) {
  if (e.k !== 'mon' || e.mon !== 'kl_dead' || e.dead) return DE0(e, p, now);
  const sx = p[0] * 16 - camx, sy = p[1] * 16 - camy, a = e.aw ? 1 : .78;
  vg.save(); vg.globalAlpha = a; DE0(e, p, now); vg.restore();
  const gr = vg.createRadialGradient(sx + 8, sy + 15, 0, sx + 8, sy + 15, 10); gr.addColorStop(0, 'rgba(180,40,30,.35)'); gr.addColorStop(1, 'rgba(180,40,30,0)'); vg.fillStyle = gr; vg.fillRect(sx - 2, sy + 5, 20, 20);
}; }

/* ---------- 物品圖示（16×16，ICON_FIX 登記；顏色自帶） ---------- */
const KL_IPAL = { o: '#1e1a1c', j: '#a8ae9e', J: '#dfe3d6', W: '#f6f8f0', r: '#a82a22', R: '#e8503a', p: '#ffb0a0', b: '#2a7a8a', B: '#3aa8b8', c: '#6ad0e0', w: '#8a6a44', h: '#c8a070', H: '#e0c090', k: '#5a3a22', x: '#c83a2a', g: '#6a6a5a', G: '#8a8a72', t: '#e8dcc0', T: '#c8b890', y: '#d8b050', s: '#8a8274', n: '#3a3028' };
Object.assign(ICON_FIX, {
  kl_jade: () => fixPX(['................', '................', '.....oooooo.....', '....oJJWWJJo....', '...oJWWJJJJjo...', '..oJWJJJJJJJjo..', '..oJJJJJJJJJjo..', '..oJJJJJjJJJjo..', '..oJJJJjjJJjjo..', '..ojJJJJJJJjjo..', '...ojJJJJJjjo...', '....ojjjjjjo....', '.....oooooo.....', '................', '................', '................'], KL_IPAL),
  kl_jadebit: () => fixPX(['................', '................', '................', '.......oo.......', '......oWJo......', '...oo.oJjo..oo..', '..oWJo.oo..oJWo.', '..oJjo.....ojjo.', '...oo..ooo..oo..', '......oWJJo.....', '..oo..oJJjo.oo..', '.oWJo..ojo.oJjo.', '.oJjo...o..ojo..', '..oo........o...', '................', '................'], KL_IPAL),
  kl_feather: () => fixPX(['................', '............oo..', '...........oco..', '..........ocBo..', '.........ocBBo..', '........ocBBbo..', '.......ocBBbo...', '......ocBBbo....', '.....ocBBbo.....', '....ocBBbo......', '...ocBbbo.......', '...oBbbo........', '..oWoo..........', '.oWo............', '.oo.............', '................'], KL_IPAL),
  kl_mistgem: () => fixPX(['................', '.......o........', '......oRo.......', '......oRro...o..', '..o..oRrro.oRo..', '.oRo.oRrro.oRro.', '.oRro.oRrrooRro.', '.oRrro.oRrroRrro', '..oRrroRrrooRro.', '..oRrroRrro.oo..', '...oRrorRro.....', '....oooooo......', '...osssssso.....', '....oooooo......', '................', '................'], KL_IPAL),
  kl_ration: () => fixPX(['................', '................', '...oooooooooo...', '..ohHHHHHHHHho..', '..oHhhhhxhhhho..', '..oHhhhhxhhhho..', '..oHxxxxxxxxxo..', '..oHhhhhxhhhho..', '..oHhhhhxhhhho..', '..ohhhhhxhhhho..', '..owwwwwwwwwwo..', '...oooooooooo...', '................', '................', '................', '................'], KL_IPAL),
  kl_incense: () => fixPX(['..........p.....', '.........p......', '..........p.....', '.........R......', '........oRo.....', '........oro.....', '.......oro......', '.......oro......', '......oro.......', '......oro.......', '.....oro........', '.....oro........', '....oro.........', '...ooro.........', '..ossso.........', '...ooo..........'], KL_IPAL),
  kl_mask: () => fixPX(['................', '................', 'k..............k', '.k............k.', '..koooooooooook.', '..oGGGGGGGGGGGo.', '..oGggggggggGGo.', '..oGgnnggnnggGo.', '..oGgnnggnnggGo.', '..oGggggggggGGo.', '...oGgggggggGo..', '....oGGGGGGGo...', '.....ooooooo....', '................', '................', '................'], KL_IPAL),
  kl_tag: () => fixPX(['......tTt.......', '.....t...t......', '......t.t.......', '...oooooooooo...', '...ohHHHHHHho...', '...oHkkhhkkho...', '...oHhkhhkhho...', '...oHkkhhkkho...', '...oHhhhhhhho...', '...oHkkkkkkho...', '...oHhhhhhhho...', '...oHkkhkkhho...', '...ohhhhhhhho...', '...oooooooooo...', '................', '................'], KL_IPAL),
  kl_letter: () => fixPX(['................', '................', '................', '.oooooooooooooo.', '.otTTTTTTTTTTto.', '.oTtTTTTTTTTtTo.', '.oTTtTTTTTTtTTo.', '.oTTTtTTTTtTTTo.', '.oTTTTtxxtTTTTo.', '.oTTTTTxxTTTTTo.', '.oTTTTTTTTTRRTo.', '.oTTTTTTTTRrrTo.', '.oooooooooooooo.', '................', '................', '................'], KL_IPAL)
});

/* ---------- 畫面特效：流動的紅霧（越往西越濃）、北崖後的三危、霧越濃看得越近、整片暗紅的天 ---------- */
let KL_MISTC = null;
// 霧的濃度在格與格之間抹平（格子中心取值、雙線性內插）
function klMistS(X, Y) { const x0 = Math.floor(X - .5), y0 = Math.floor(Y - .5), u = X - .5 - x0, v = Y - .5 - y0, f = (x, y) => Math.min(5, klMistF(clamp(x, 0, MW - 1), clamp(y, 0, MH - 1)));
  return (f(x0, y0) * (1 - u) + f(x0 + 1, y0) * u) * (1 - v) + (f(x0, y0 + 1) * (1 - u) + f(x0 + 1, y0 + 1) * u) * v; }
function klFx(now, x0, y0, x1, y1, na, post) {
  if (!post) {
    // 三危：北崖後三座針一樣的山峰，霧裡淡淡的
    if (y0 < 7) for (const [cx, h, w] of [[49.5, 60, 9], [54, 76, 11], [59, 56, 8]]) {
      const bx = cx * 16 - camx, by = 3.4 * 16 - camy; if (bx < -40 || bx > VW + 40) continue;
      vg.fillStyle = `rgba(52,34,38,${.82 - na * .2})`; vg.beginPath(); vg.moveTo(bx - w, by); vg.lineTo(bx - 1.5, by - h); vg.lineTo(bx + 1.5, by - h); vg.lineTo(bx + w, by); vg.fill();
      vg.fillStyle = 'rgba(120,96,100,.5)'; vg.beginPath(); vg.moveTo(bx - 1.5, by - h); vg.lineTo(bx - w * .55, by - h * .3); vg.lineTo(bx - .5, by - h * .4); vg.fill();
      const gr = vg.createLinearGradient(0, by - 22, 0, by + 2); gr.addColorStop(0, 'rgba(150,60,50,0)'); gr.addColorStop(1, 'rgba(150,60,50,.75)'); vg.fillStyle = gr; vg.fillRect(bx - w - 2, by - 22, w * 2 + 4, 24);
    }
    // 紅霧：每格兩點的小圖，濃度照 klMistF，雜訊往東流；放大抹平
    const gx0 = x0 - 1, gy0 = y0 - 1, bw = (x1 - gx0 + 3) * 2, bh = (y1 - gy0 + 3) * 2;
    if (!KL_MISTC || KL_MISTC[0].width !== bw || KL_MISTC[0].height !== bh) KL_MISTC = mkc(bw, bh);
    const g = KL_MISTC[1], im = g.createImageData(bw, bh), dd = im.data, tt = now / 4000;
    for (let j = 0; j < bh; j++) for (let i = 0; i < bw; i++) {
      const tx = gx0 + i / 2 + .25, ty = gy0 + j / 2 + .25, f = klMistS(tx, ty); if (f <= .05) continue;
      const n = vnoise(tx / 3 - tt * 1.6, ty / 2.4 + Math.sin(tt * .7) * .4, 2183) * .7 + vnoise(tx / 1.2 - tt * 3, ty / 1.2, 2184) * .3, o = (j * bw + i) * 4;
      const a = f >= 4.6 ? .9 : clamp(f / 4.5 * (.15 + n * .7), 0, .72) * (1 - na * .25);
      dd[o] = 150 + n * 70; dd[o + 1] = 34 + n * 30; dd[o + 2] = 28 + n * 16; dd[o + 3] = 255 * a;
    }
    g.putImageData(im, 0, 0); vg.imageSmoothingEnabled = true; vg.drawImage(KL_MISTC[0], gx0 * 16 - camx, gy0 * 16 - camy, bw * 8, bh * 8); vg.imageSmoothingEnabled = false;
    return;
  }
  // 天是暗紅的
  R(vg, `rgba(110,24,20,${.1 + na * .06})`, 0, 0, VW, VH);
  // 霧越濃看得越近：以你為中心，外圈壓一層濃紅
  const lv = Math.min(4, klMistLv(P.x, P.y)); if (!lv) return;
  const pp = rpos(P, now), cx = pp[0] * 16 + 8 - camx, cy = pp[1] * 16 + 8 - camy, r0 = [0, 150, 90, 56, 30][lv] * (1 + Math.sin(now / 1800) * .04), r1 = r0 + [0, 120, 80, 56, 40][lv];
  const gr = vg.createRadialGradient(cx, cy, r0, cx, cy, r1), A = [0, .45, .7, .86, .95][lv];
  gr.addColorStop(0, 'rgba(96,20,16,0)'); gr.addColorStop(1, `rgba(96,20,16,${A})`); vg.fillStyle = gr; vg.fillRect(0, 0, VW, VH);
}
