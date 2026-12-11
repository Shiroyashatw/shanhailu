'use strict';
/* V2-SF 礦石再打磨：礦＝深色有稜角的岩座上嵌著亮色礦脈（粗鐵＝鋼藍白切面＋鏽紅條紋、赤銅＝金橘塊＋青綠銅鏽、玄石＝紫晶柱），
 * 腳邊散幾顆同色碎礦；赤岩上是一條斜穿岩面的礦脈帶；挖過的岩座還在、礦脈挖空成暗凹口與灰碎石，不帶亮色。
 * 圖 20×28（左右各多 2 格、往上多出去），採集點 GN_FE／GN_CU／GN_XS 六個變體（gather.js nodeVar、art_regrow.js）：v0 赤岩上、v1 赤岩上挖過、v2 地上、v3 地上挖過、
 * v4 赤岩上挖過快長回來、v5 地上挖過快長回來。挖過的（V2-UB）：凹口裡剩灰碎石與一點礦色的殘脈，看得出還會再長；快長回來的那天殘脈多冒幾塊。
 * 赤銅（V2-UB）：金塊外圍一圈青綠銅鏽亮邊、大片銅綠，崖面上的礦脈帶上下各一道淺色亮邊，跟紅褐崖面分得開。
 * 古窯的粗鐵礦脈 VEIN_FE（v0 可挖、v1 挖空，挖空就不再長，不留殘脈）用地上那套。另有：礦脈上掠過的四角星反光（render.js drawSparks 叫 oreGlints）、
 * 6 格內看得到的礦頭上的鎬子記號（render.js draw 叫 oreTags，避開名牌與人）、看過的礦在小地圖的色點（see.js miniMarks）。
 * 畫在 buildWildSprites、buildDunSprites 之後（換季重畫時也跟著重畫）。 */
const ORE_PAL = {   // o 輪廓、d 暗、m 中、l 亮、h 高光、a／A 重點（鏽紅、銅綠、紫光）、dot 小地圖色點
  fe: { o: '#0c1424', d: '#3a5a84', m: '#7eaad6', l: '#c4e4ff', h: '#ffffff', a: '#c44a2a', A: '#f08a50', dot: '#8fd0ff' },
  cu: { o: '#2a1204', d: '#c06a10', m: '#ffb432', l: '#ffe070', h: '#fffbe0', a: '#14806c', A: '#4ee0bc', rim: '#5ee0bc', dot: '#ff9a3a' },   // rim：銅鏽亮邊
  xs: { o: '#14082a', d: '#5a2aa8', m: '#9a5cf0', l: '#d2acff', h: '#ffffff', a: '#b080ff', A: '#efe0ff', dot: '#c07aff' }
};
const ORE_KEY = () => ({ [O.GN_FE]: 'fe', [O.GN_CU]: 'cu', [O.GN_XS]: 'xs' });
const ORE_ROCK = ['#0d0b10', '#1e1b24', '#2c2833', '#3b3644', '#544e5e', '#6e6878'];   // 岩座：輪廓、最暗面…受光面、稜線
// 礦脈帶上的礦塊：[cx, cy, 大小]；地上的斜穿岩座、赤岩上的斜穿岩面（反光也照這幾點）
const ORE_SPOT = { ground: [[4, 14, 4], [8, 16, 5], [13, 19, 5], [16, 22, 3]], cliff: [[3, 6, 5], [8, 9, 5], [13, 12, 5], [17, 14, 4]] };

// 多邊形填色（像素中心落在裡面才畫）
function orePoly(g, col, pts) {
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]); g.fillStyle = col;
  for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) for (let x = Math.floor(Math.min(...xs)); x <= Math.max(...xs); x++) {
    const px = x + .5, py = y + .5; let ins = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > py) !== (yj > py) && px < (xj - xi) * (py - yi) / (yj - yi) + xi) ins = !ins; }
    if (ins) g.fillRect(x, y, 1, 1);
  }
}
// 岩座（20×21）：兩個尖頂的稜角岩塊，左上受光、右下背光，外緣一圈最暗；畫一次留著
let ORE_ROCKC = null;
function oreRock() {
  if (ORE_ROCKC) return ORE_ROCKC;
  const [c, g] = mkc(20, 21), C = [10, 11], r = ORE_ROCK;
  orePoly(g, r[3], [[1, 21], [0, 15], [2, 8], [5, 3], [8, 0], [11, 2], [13, 4], [15, 3], [18, 7], [20, 12], [20, 21]]);
  orePoly(g, r[4], [[2, 8], [5, 3], [8, 0], C]);
  orePoly(g, r[2], [[8, 0], [11, 2], [13, 4], [15, 3], C]);
  orePoly(g, r[2], [[15, 3], [18, 7], [20, 12], C]);
  orePoly(g, r[1], [[20, 12], [20, 21], [14, 21], C]);
  const im = g.getImageData(0, 0, 20, 21), d = im.data, a = (x, y) => x >= 0 && y >= 0 && x < 20 && y < 21 && d[(y * 20 + x) * 4 + 3];
  const edge = []; for (let y = 0; y < 21; y++) for (let x = 0; x < 20; x++) if (a(x, y) && DIRS.some(([dx, dy]) => !a(x + dx, y + dy))) edge.push([x, y]);
  for (const [x, y] of edge) R(g, r[0], x, y, 1, 1);
  for (let i = 0; i <= 4; i++) R(g, r[5], 7 - i, 1 + Math.round(i * 1.5), 1, 1);   // 左上稜線的受光
  return (ORE_ROCKC = c);
}
// 一塊礦：鐵＝方切面（左上白、右下暗）、銅＝圓塊、玄石＝往上長的晶柱
function oreChunk(g, key, cx, cy, s) {
  const c = ORE_PAL[key], x = cx - (s >> 1), y = cy - (s >> 1);
  if (key === 'xs') {
    const w = s > 3 ? 3 : 2, h = s * 2, top = cy - h + 1;
    R(g, c.o, x - 1, top, w + 2, h + 1); R(g, c.m, x, top, w, h); R(g, c.l, x, top, 1, h - 1); R(g, c.d, x + w - 1, top + 1, 1, h - 1);
    R(g, c.h, x, top, 1, 1); R(g, c.o, x + w - 1, top, 1, 1);
    return;
  }
  if (c.rim) { R(g, c.rim, x - 1, y - 2, s + 2, s + 3); R(g, c.rim, x - 2, y - 1, s + 4, s + 1); }   // 銅鏽亮邊：外框外再一圈青綠
  R(g, c.o, x - 1, y - 1, s + 2, s + 1);
  if (key === 'cu') { R(g, c.o, x - 1, y - 1, 1, 1); R(g, c.o, x + s, y - 1, 1, 1); }   // 銅塊切掉兩角，圓一點
  R(g, c.m, x, y, s, s - 1); R(g, c.l, x, y, s - 1, 1); R(g, c.l, x, y, 1, s - 2); R(g, c.h, x, y, 1, 1); R(g, c.d, x + s - 1, y + 1, 1, s - 2);
  if (key === 'fe') R(g, c.h, x + 1, y + 1, 1, 1);   // 金屬亮點
}
// 一條礦脈帶：暗縫、礦塊、鐵的鏽紋或銅的銅綠。lv：0 可挖、1 挖過（凹口＋灰碎石＋一點殘脈）、2 挖過快長回來（殘脈多冒幾塊）、3 挖空（不再長，只剩暗凹口）
function oreVein(g, key, spots, lv) {
  const c = ORE_PAL[key], dug = lv > 0;
  for (let i = 0; i < spots.length - 1; i++) {   // 礦塊之間的暗縫
    const [x0, y0] = spots[i], [x1, y1] = spots[i + 1], n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let j = 0; j <= n; j++) R(g, dug ? ORE_ROCK[0] : c.o, Math.round(x0 + (x1 - x0) * j / n), Math.round(y0 + (y1 - y0) * j / n), 1, 2);
  }
  if (dug) {
    spots.forEach(([x, y, s], i) => {
      const x0 = x - (s >> 1), y0 = y - (s >> 1);
      R(g, ORE_ROCK[0], x0 - 1, y0, s + 1, s); R(g, '#060508', x0, y0 + 1, s - 1, s - 2); R(g, ORE_ROCK[5], x0, y + (s >> 1), s - 1, 1);
      if (lv === 3) return;
      R(g, '#5e5866', x0, y0 + s - 2, 2, 1); R(g, '#7e7888', x0 + s - 2, y0 + s - 3, 1, 1);   // 凹口底的灰碎石
      if (lv && i % 2 === 1) { R(g, c.d, x0 + 1, y0 + 1, 2, 1); R(g, c.m, x0 + 1, y0 + 1, 1, 1); }   // 殘脈：一點礦色
      if (lv === 2 && i % 2 === 0) oreChunk(g, key, x0 + 1, y0 + s - 2, 3);   // 冒出新的小礦塊
    });
    return;
  }
  for (const [x, y, s] of spots) {
    if (key === 'fe') { R(g, c.a, x, y + 2, 4, 1); R(g, c.A, x, y + 2, 1, 1); R(g, c.a, x - 4, y + 1, 3, 1); R(g, c.a, x + 2, y + 3, 2, 1); }   // 鏽紅條紋，順著礦脈走
    if (key === 'cu') { R(g, c.a, x - 3, y + 1, 3, 2); R(g, c.A, x - 3, y + 1, 2, 1); R(g, c.a, x + 2, y - 2, 2, 2); R(g, c.A, x + 2, y - 2, 1, 1); }   // 銅綠
    if (key === 'xs') R(g, 'rgba(176,128,255,.35)', x - 3, y - s * 2, 6, s * 2);   // 晶柱的冷光
  }
  for (const [x, y, s] of spots) { oreChunk(g, key, x, y, s); if (key === 'cu') { R(g, c.a, x - (s >> 1), y + (s >> 1) - 2, 2, 2); R(g, c.A, x - (s >> 1), y + (s >> 1) - 2, 1, 1); } }   // 銅塊左下長著銅綠
}
// 腳邊的碎礦（2×2）；lv 挖過：灰碎石（挖過還會再長的，其中一顆帶點礦色）
function oreBits(g, key, pts, lv) {
  const c = ORE_PAL[key];
  pts.forEach(([x, y], i) => {
    if (lv && !(lv < 3 && i === 0)) { R(g, '#4a4652', x, y, 1, 1); R(g, '#2c2833', x + 1, y, 1, 1); R(g, '#2c2833', x, y + 1, 2, 1); return; }
    R(g, c.l, x, y, 1, 1); R(g, c.m, x + 1, y, 1, 1); R(g, c.d, x, y + 1, 2, 1);
  });
}
// 地上的礦（地城礦脈同一張）：底在畫布 y 27；lv 同 oreVein
function oreGround(g, key, lv) {
  R(g, 'rgba(20,16,30,.32)', 1, 25, 18, 3);
  g.drawImage(oreRock(), 0, 6);
  oreVein(g, key, ORE_SPOT.ground, lv);
  if (!lv) for (const [x, y] of [[8, 9], [4, 20], [15, 14]]) { R(g, ORE_PAL[key].o, x, y, 2, 2); R(g, ORE_PAL[key].l, x, y, 1, 1); }   // 岩座上零星的礦點
  oreBits(g, key, [[0, 25], [17, 25], [12, 26]], lv);
}
const ORE_V = [[1, 0], [1, 1], [0, 0], [0, 1], [1, 2], [0, 2]];   // 變體 → [赤岩上, lv]
function oreSprites() {
  for (const [id, key] of Object.entries(ORE_KEY())) defObj(+id, 20, 28, ORE_V.length, 1, (g, v) => {
    const [cliff, lv] = ORE_V[v];
    if (!cliff) { oreGround(g, key, lv); return; }
    g.drawImage(OBJSPR[O.CLIFF].v[1][0], 2, 0);   // 赤岩上：岩面上半看得到（下半被下一排赤岩蓋住），一條暗色的礦脈帶斜穿過去（只畫在岩面上）
    g.globalCompositeOperation = 'source-atop';
    for (let x = 0; x < 20; x++) {
      const y = 2 + Math.round(x * .55);
      R(g, '#a8a2b4', x, y - 2, 1, 1); R(g, ORE_ROCK[0], x, y - 1, 1, 1); R(g, ORE_ROCK[lv ? 1 : 3], x, y, 1, 2); R(g, ORE_ROCK[lv ? 1 : 2], x, y + 2, 1, 4); R(g, ORE_ROCK[0], x, y + 6, 1, 1); R(g, '#8a8494', x, y + 7, 1, 1);   // 上下一道淺色亮邊，跟紅褐崖面隔開
    }
    g.globalCompositeOperation = 'source-over';
    oreVein(g, key, ORE_SPOT.cliff, lv);
    if (!lv) for (const [x, y] of [[6, 3], [11, 6], [2, 11], [16, 8]]) { R(g, ORE_PAL[key].o, x, y, 2, 2); R(g, ORE_PAL[key].l, x, y, 1, 1); }   // 礦脈兩旁零星的礦點
    oreBits(g, key, [[0, 1], [15, 0]], lv);
  });
  if (SEASON === 3) for (const id of Object.keys(ORE_KEY())) ORE_V.forEach(([cliff], v) => { if (!cliff) snowCap(OBJSPR[id].v[v][0], +id); });
}
function veinSprite() { defObj(O.VEIN_FE, 20, 28, 2, 1, (g, v) => oreGround(g, 'fe', v ? 3 : 0)); }
{ const W0 = buildWildSprites; buildWildSprites = function () { W0(); oreSprites(); }; }
{ const D0 = buildDunSprites; buildDunSprites = function () { D0(); veinSprite(); }; }

/* ---------- 地圖上：哪一格是什麼礦、看不看得到、反光、鎬子記號、小地圖色點 ---------- */
const oreKeyAt = (k) => NODE_AT[k] ? ORE_KEY()[NODE_AT[k].o] || null : OB[k] === O.VEIN_FE ? 'fe' : null;
// 玩家現在看不看得到這一格（照 see.js seeVis：地城看視野，戶外夜裡、起霧只到看得到的距離）
function oreVisible(k) {
  if (!outdoors()) return !!VIS[k];
  const x = k % MW, y = (k / MW) | 0;
  return (nightAlpha() < .3 && !/fog/.test(wxNow())) || (Math.abs(x - P.x) + Math.abs(y - P.y) <= Math.max(seeRange(), 3 + lightVal()) && los(P.x, P.y, x, y));
}
let ORE_ON = [];   // 這一格畫面上看得到、還能挖的礦（drawSparks 前收集；鎬子記號用）
// 反光：每處礦每 1.5–2.1 秒，沿著礦脈輪到下一塊閃一顆四角星（礦的顏色）；順便記下看過的礦
function oreGlints(now, dn) {
  ORE_ON = []; let fresh = false;
  for (const k of SPARKS) {
    const key = oreKeyAt(k); if (!key || (dn && !VIS[k]) || !oreVisible(k)) continue;
    ORE_ON.push(k);
    const seen = S.oreSeen || (S.oreSeen = {}), sk = mapId() + ':' + k; if (!dn && !seen[sk]) { seen[sk] = 1; fresh = true; }
    const per = 1500 + (k % 7) * 100, t = now + (k * 397) % per, ph = t % per; if (ph > 400) continue;
    const spots = NODE_AT[k] && NODE_AT[k].cliff ? ORE_SPOT.cliff : ORE_SPOT.ground, sp = spots[((t / per) | 0) % spots.length], c = ORE_PAL[key];
    const L = [1, 2, 3, 2, 1][(ph / 80) | 0], x = (k % MW) * 16 - camx - 2 + sp[0], y = ((k / MW) | 0) * 16 - camy - 12 + sp[1] - (key === 'xs' ? sp[2] : 0);
    R(vg, c.l, x - L, y, L * 2 + 1, 1); R(vg, c.l, x, y - L, 1, L * 2 + 1); R(vg, c.h, x, y, 1, 1);
    if (L > 2) { R(vg, '#ffffff', x - 1, y, 3, 1); R(vg, '#ffffff', x, y - 1, 1, 3); }
  }
  if (fresh) drawMini();   // 新看到的礦馬上點到小地圖上（see.js 包的 drawMini 會重畫色點）
}
// 鎬子記號（12×12）：沒帶礦鎬是灰的
// 柄從左下斜到右上，鎬頭是一道彎月橫在右上、兩頭尖朝左下；先描一圈深色再上色
const ORE_PICK_HEAD = [[1, 2], [2, 1], [3, 1], [4, 1], [5, 1], [6, 2], [7, 3], [8, 4], [9, 5], [9, 6], [10, 7]], ORE_PICK_STICK = [[6, 4], [5, 5], [4, 6], [3, 7], [2, 8], [1, 9]];
const ORE_PICKC = {};
function orePickSpr(has) {
  if (ORE_PICKC[has]) return ORE_PICKC[has];
  const [c, g] = mkc(12, 12), all = ORE_PICK_HEAD.concat(ORE_PICK_STICK);
  for (const [x, y] of all) R(g, '#0d141a', x - 1, y - 1, 3, 3);
  for (const [x, y] of ORE_PICK_STICK) R(g, has ? '#d0904a' : '#6a6a72', x, y, 1, 1);
  for (const [x, y] of ORE_PICK_HEAD) R(g, has ? '#e6eef8' : '#8a8a92', x, y, 1, 1);
  R(g, has ? '#ffffff' : '#a4a4aa', 3, 1, 2, 1);
  return (ORE_PICKC[has] = c);
}
let ORE_TAGS = [];   // 上一格畫了哪些鎬子記號（測試用）：[格子, 有沒有鎬]
// render.js draw 在名牌之後叫：6 格內看得到的礦頭上一個鎬子；擋到名牌、人、別的記號就改放右邊、左邊，都擋就不畫
function oreTags(now) {
  ORE_TAGS = []; if (!S || S.over) return;
  const has = countItem('pickaxe') > 0, spr = orePickSpr(has), Z = zoom, sz = 12 * Z, bob = ((now / 500) | 0) % 2;
  const boxes = (typeof TAG_RECTS !== 'undefined' ? TAG_RECTS : []).slice();
  for (const e of S.ents.concat([P])) { if (e.dead && e !== P) continue; const p = rpos(e, now); boxes.push([(p[0] * 16 - camx + 1) * Z, (p[1] * 16 - camy - 6) * Z, 14 * Z, 26 * Z]); }
  for (const k of ORE_ON) {
    const x = k % MW, y = (k / MW) | 0; if (Math.abs(x - P.x) + Math.abs(y - P.y) > SEE_NEAR) continue;
    const sx = x * 16 - camx, sy = y * 16 - camy, top = sy + (NODE_AT[k] && NODE_AT[k].cliff ? -13 : -7) - bob;
    const spot = [[sx + 2, top - 13], [sx + 17, top - 6], [sx - 13, top - 6]].map(([a, b]) => [a * Z, b * Z]).find(([a, b]) => !boxes.some(r => a < r[0] + r[2] && r[0] < a + sz && b < r[1] + r[3] && r[1] < b + sz));
    if (!spot) continue;
    ctx.drawImage(spr, spot[0], spot[1], sz, sz); boxes.push([spot[0], spot[1], sz, sz]); ORE_TAGS.push([k, has]);
  }
}
// 小地圖色點：看過、今天還能挖的礦（地城：照小地圖見過的格子）→ [格子 x, y, 顏色]
function oreMiniDots() {
  const out = [], dn = !outdoors(), id = mapId();
  // 戶外只有採集點（NODE_AT）有礦，不必每一步掃全圖（7L）；地城的粗鐵礦脈擺在 OB 上，照舊掃（地城小）
  for (const k of dn ? Array.from({ length: MW * MH }, (_, i) => i) : Object.keys(NODE_AT).map(Number)) {
    const key = (NODE_AT[k] || OB[k] === O.VEIN_FE) && oreKeyAt(k); if (!key || !canGather(k)) continue;
    if (dn ? !SEEN[k] : !(S.oreSeen && S.oreSeen[id + ':' + k])) continue;
    out.push([k % MW, (k / MW) | 0, ORE_PAL[key].dot]);
  }
  return out;
}

/* ---------- 背包圖示（16×16）：三種不同的形，配色跟地圖上的礦一樣 ---------- */
const ORE_ICONS = {
  ore_fe: { palette: Object.assign({}, ORE_PAL.fe), rows: [
    '................',
    '................',
    '.....ooooo......',
    '...oolhhllo.....',
    '..olhllmmmdooo..',
    '..ollmmmAmdolmo.',
    '.olhlmmmaAddmmdo',
    '.ollmmmmmaddmddo',
    '.olmmmaAmddddddo',
    '.olmmmmamdddoddo',
    '.oommmmddddoohdo',
    '..oddmmddddolddo',
    '...oodddddoodoo.',
    '.....oooooo.oo..',
    '................',
    '................'] },
  ore_cu: { palette: Object.assign({}, ORE_PAL.cu), rows: [
    '................',
    '................',
    '......oooo......',
    '....oolhhlo.....',
    '...olhllllmoo...',
    '..ollllmmAmmmo..',
    '..olllmmaAmmddo.',
    '.olhlmmmmmmdddo.',
    '.ollmmAammmddddo',
    '.olmmmaammdAdddo',
    '.oommmmmmdaaddo.',
    '..oddmmmddddddo.',
    '...ooddddddooo..',
    '.....oooooo.....',
    '................',
    '................'] },
  ore_xs: { palette: Object.assign({}, ORE_PAL.xs, { k: '#36333e', K: '#4a4654', g: 'rgba(176,128,255,.5)' }), rows: [
    '.......A........',
    '......oho.......',
    '..g..ohlmo...A..',
    '.....olmmo......',
    '..oh.olmmo.oh...',
    '.ohlooolmmoohlo.',
    '.olmolmolmmolmo.',
    '.olmolmolmmolmdo',
    '.olmdlmdlmmolmdo',
    '.olmdlmdlmdolmdo',
    '.olmdolmdlmdlmdo',
    'ookkkkkkkkkkkkoo',
    'oKKkkkkkkkkkkkko',
    '.ooookkkkkkoooo.',
    '.....oooooo.....',
    '................'] }
};
{ const RAW0 = SHL_ICONS.raw; SHL_ICONS.raw = (id) => ORE_ICONS[id] ? { rows: ORE_ICONS[id].rows.slice(), palette: Object.assign({}, ORE_ICONS[id].palette), size: 16 } : RAW0(id);
  const HAS0 = SHL_ICONS.has; SHL_ICONS.has = (id) => !!ORE_ICONS[id] || HAS0(id); }
for (const id in ORE_ICONS) if (ITEMS[id]) ITEMS[id].ic = id;
