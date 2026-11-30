/* 《山海錄》世界地圖的地形繪製（大陸 Z0／區域 Z1 9 頁／灰窯原全圖 HY／地方 Z2 27 頁），須在 js/world_data.js、js/world.js 之後載入。
 * DEV-10b 重畫：作法照 .claude/skills/shanhai-pixel-art/references/scenes.md——398×280 低解析度像素緩衝、2× pixelated 顯示、
 * 整數像素、固定種子、光從左上、不反鋸齒、不用漸層（過渡一律用 4×4 Bayer 網點，且只在色階交界的窄帶裡出現）。
 *   地理骨架照資料不動：地形分類圖、海陸遮罩、大區／灰窯原分區、地盤、河道、道路、358 點（js/world_data.js）。
 *   山：由山地遮罩算距離場（離山腳越遠越高）→ 主稜線落在距離場的脊上；沿坡向的各向異性脊狀雜訊做支稜；山外一圈丘陵。
 *       用高程算法向做明暗（左上受光），色階量化，稜線受光側加一道高光。北山高處積雪、崑崙丘與南山熔岩裂紋、中山紫黑。
 *   地表：每種地貌 4–7 階色，成片的明暗（大尺度起伏打光）＋有方向的筆觸紋理（草紋、土紋），網點只在交界。
 *   細節分層：倍率越高細節越多。Z1 有成片林、山體、河；灰窯原全圖（7.5×）與 Z2（12–16×）才有單棵樹、田、屋、墳、窯、骨堆。
 *   季節：每個像素記下「材質類別」，最後整張依 seasonRemap（美術的換色表）換色；表裡沒有的新細節色，依材質做季節色偏。
 * 效能：載入時不畫任何頁；第一次看到某頁（某季）才畫並快取成 CSS class。Z0 欄位在閒置時一小步一小步預算（每步幾毫秒）。
 * 對外：window.SHL_WORLDMAP = { ensure(頁, 季) → CSS class, layout(頁) → 圖示位置, spriteUrl(id) → 圖例用小圖, ... }。 */
(function () {
'use strict';
if (typeof document === 'undefined') return;
var WO = window.SHL_WORLD, WD = window.SHL_WORLD_DATA;
if (!WO || !WD) return;
var W = 398, H = 280, GW = 398, GH = 280;
var fl = Math.floor, rd = Math.round, abs = Math.abs, min = Math.min, max = Math.max, sqrt = Math.sqrt, PI = Math.PI;
var D = null, MATB = null, MAT = 0, DBG = window.SHL_WM_DEBUG || {};
var now = function () { return (typeof performance !== 'undefined') ? performance.now() : Date.now(); };

/* ---------- 顏色（整數 0xRRGGBB）與基礎繪圖 ---------- */
var CI = {};
function ci(c) { if (typeof c === 'number') return c; var v = CI[c]; if (v === undefined) v = CI[c] = parseInt(c.slice(1), 16); return v; }
function hex(n) { return '#' + ('00000' + n.toString(16)).slice(-6); }
// 材質類別（季節換色用）：0–9 同地形分類；10＝不換色（疊層、圖示、熔岩光）
var M_FIXED = 10;
function PI_(i, c) { var di = i * 4; D[di] = c >> 16 & 255; D[di + 1] = c >> 8 & 255; D[di + 2] = c & 255; MATB[i] = MAT; }
function P(x, y, c) { x = fl(x); y = fl(y); if (x < 0 || y < 0 || x >= W || y >= H) return; PI_(y * W + x, ci(c)); }
function S(x, y, rows, pal) { for (var j = 0; j < rows.length; j++) for (var i = 0; i < rows[j].length; i++) { var c = pal[rows[j][i]]; if (c) P(x + i, y + j, c); } }
var BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
function bay(x, y) { return (BAY[(x & 3) + ((y & 3) << 2)] + 0.5) / 16; }
// 色階量化：t 為連續索引；小數部分壓縮後才跟 Bayer 比 → 網點只出現在交界的窄帶，色塊本身乾淨
var DK = 3;
function qz(t, u, v, n) { var f = fl(t), r = (t - f - 0.5) * DK + 0.5; var k = f + (r > bay(u, v) ? 1 : 0); return k < 0 ? 0 : k >= n ? n - 1 : k; }
function qz2(t, u, v, n) { var f = fl(t), r = (t - f - 0.5) * 4 + 0.5; var k = f + (r > bay(u, v) ? 1 : 0); return k < 0 ? 0 : k >= n ? n - 1 : k; }   // 山：網點帶更窄
function smoothstep(a, b, x) { var t = (x - a) / (b - a); t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }

/* ---------- 世界座標雜訊（整數雜湊，跨頁一致） ---------- */
function hh(ix, iy, sd) { var h = (Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(sd, 1442695041)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
function vn(x, y, sd) {
  var ix = fl(x), iy = fl(y), fx = x - ix, fy = y - iy;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  var a = hh(ix, iy, sd), b = hh(ix + 1, iy, sd), c = hh(ix, iy + 1, sd), d = hh(ix + 1, iy + 1, sd);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
function fbm(x, y, per, oct, sd) { var s = 0, a = 0.5, t = 0, f = 1 / per; for (var o = 0; o < oct; o++) { s += a * vn(x * f, y * f, sd + o * 31); t += a; a *= 0.5; f *= 2.03; } return s / t; }
function ridge(x, y, per, sd) { return 1 - abs(2 * vn(x / per, y / per, sd) - 1); }
// 裂紋：Worley 的 F2−F1 很小處＝多邊形龜裂
function cracks(x, y, per, sd) {
  var gx = x / per, gy = y / per, ix = fl(gx), iy = fl(gy), f1 = 9, f2 = 9;
  for (var j = -1; j <= 1; j++) for (var i = -1; i <= 1; i++) {
    var cx = ix + i, cy = iy + j, dx = gx - (cx + hh(cx, cy, sd)), dy = gy - (cy + hh(cx, cy, sd + 1)), d = sqrt(dx * dx + dy * dy);
    if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d;
  }
  return f2 - f1;
}

// 沖溝（仿侵蝕）：每個抖動格點各自沿「坡向」產生一道餘弦波（波峰＝支稜、波谷＝沖溝），以距離權重混合。
// 相鄰格點相位不同，混合後支稜會分岔、彎曲，不會變成平行條紋。回傳 [值 −1..1, 沿 t 方向的斜率]。
var GU = [0, 0];
function gully(X, Y, nx, ny, cell, sd) {
  var gx = X / cell, gy = Y / cell, ix = rd(gx), iy = rd(gy), sw = 0, sv = 0, sdv = 0, tx = -ny, ty = nx;
  for (var j = -1; j <= 1; j++) for (var i = -1; i <= 1; i++) {
    var cx = ix + i, cy = iy + j, px = cx + (hh(cx, cy, sd) - 0.5) * 0.9, py = cy + (hh(cx, cy, sd + 1) - 0.5) * 0.9;
    var dx = gx - px, dy = gy - py, d2 = dx * dx + dy * dy; if (d2 > 4) continue;
    var w0 = 1 - d2 * 0.25, w = w0 * w0 * w0 * w0, ph = (dx * tx + dy * ty) * PI * 2 + hh(cx, cy, sd + 2) * 6.283;
    sw += w; sv += w * Math.cos(ph); sdv -= w * Math.sin(ph);
  }
  if (sw < 1e-6) { GU[0] = 0; GU[1] = 0; return GU; }
  GU[0] = sv / sw; GU[1] = sdv / sw * PI * 2 / cell; return GU;
}

/* ---------- Z0 欄位（閒置時分小步預算；畫圖時把剩下的算完） ---------- */
var CL = { water: 0, void: 1, plain: 2, forest: 3, swamp: 4, desert: 5, rock: 6, snow_ice: 7, lava: 8, ash_waste: 9 };
var OPEN_REGION = WO.OPEN_REGION || 4;   // DEV-MAP2：可前往的大區（灰窯原）在大區格圖裡的編號
var OPENS = WO.openRegions ? WO.openRegions() : [OPEN_REGION];   // DEV-REGION2（F2）：可前往的大區清單
var F = null;
function boxBlur(src, r) {
  var tmp = new Float32Array(GW * GH), out = new Float32Array(GW * GH), x, y, k, s, n;
  for (y = 0; y < GH; y++) for (x = 0; x < GW; x++) { s = 0; n = 0; for (k = -r; k <= r; k++) { var xx = x + k; if (xx >= 0 && xx < GW) { s += src[y * GW + xx]; n++; } } tmp[y * GW + x] = s / n; }
  for (y = 0; y < GH; y++) for (x = 0; x < GW; x++) { s = 0; n = 0; for (k = -r; k <= r; k++) { var yy = y + k; if (yy >= 0 && yy < GH) { s += tmp[yy * GW + x]; n++; } } out[y * GW + x] = s / n; }
  return out;
}
// 倒角距離（3-4 chamfer，單位 Z0 px）：mask 內每格到最近「mask 外」的距離；cap 為上限
function chamfer(mask, cap) {
  var N = GW * GH, d = new Float32Array(N), x, y, i, v;
  for (i = 0; i < N; i++) d[i] = mask[i] ? cap : 0;
  for (y = 0; y < GH; y++) for (x = 0; x < GW; x++) {
    i = y * GW + x; if (!d[i]) continue; v = d[i];
    if (x > 0) v = min(v, d[i - 1] + 1); else v = min(v, 1);
    if (y > 0) { v = min(v, d[i - GW] + 1); if (x > 0) v = min(v, d[i - GW - 1] + 1.4142); if (x < GW - 1) v = min(v, d[i - GW + 1] + 1.4142); } else v = min(v, 1);
    d[i] = v;
  }
  for (y = GH - 1; y >= 0; y--) for (x = GW - 1; x >= 0; x--) {
    i = y * GW + x; if (!d[i]) continue; v = d[i];
    if (x < GW - 1) v = min(v, d[i + 1] + 1); else v = min(v, 1);
    if (y < GH - 1) { v = min(v, d[i + GW] + 1); if (x < GW - 1) v = min(v, d[i + GW + 1] + 1.4142); if (x > 0) v = min(v, d[i + GW - 1] + 1.4142); } else v = min(v, 1);
    d[i] = v;
  }
  return d;
}
var FS = null, FT = 0;
function fieldSteps() {
  var N = GW * GH, o = {}, steps = [];
  steps.push(function () {
    var src = WO.grid('terrain'), i, c;
    var sea = WD.masks && WD.masks.sea ? WO.grid('m_sea') : null, vd = WD.masks && WD.masks.void ? WO.grid('m_void') : null, inl = WD.masks && WD.masks.inland ? WO.grid('m_inland') : null;
    var reg0 = WO.grid('regions');
    // 分類圖是依調色盤色分的：山脈的暗藍灰陰影（北山冰脈、崑崙丘、東山長脊、中山）被分成 water。
    // 海陸以美術的海／大荒／海內遮罩為準；陸地上的 water 當成高山（北山＝冰雪，其餘＝岩），也給最高的高程。
    var cls = new Uint8Array(N), peak = new Float32Array(N);
    for (i = 0; i < N; i++) {
      c = src[i];
      if (sea || vd) {
        if (vd && vd[i]) c = CL.void; else if ((sea && sea[i]) || (inl && inl[i] && c === CL.water)) c = CL.water;
        else if (c === CL.water || c === CL.void) { c = reg0[i] === 5 ? CL.snow_ice : CL.rock; peak[i] = 1; }
      }
      cls[i] = c;
    }
    o.cls = cls; o.peak = peak; o.reg0 = reg0; o.blur = [];
  });
  var oneHot = function (k) { var m = new Float32Array(N); for (var q = 0; q < N; q++) m[q] = o.cls[q] === k ? 1 : 0; return m; };
  for (var c = 0; c < 10; c++) (function (k) { steps.push(function () { o.blur[k] = boxBlur(boxBlur(oneHot(k), 1), 1); }); })(c);
  steps.push(function () {
    var land = new Float32Array(N), voidf = new Float32Array(N), mt = new Uint8Array(N), cls = o.cls;
    for (var i = 0; i < N; i++) {
      land[i] = (cls[i] === CL.water || cls[i] === CL.void) ? 0 : 1;
      voidf[i] = cls[i] === CL.void ? 1 : 0;
      mt[i] = (cls[i] === CL.rock || cls[i] === CL.snow_ice || cls[i] === CL.lava || o.peak[i]) ? 1 : 0;
    }
    o.land = land; o.voidf = voidf; o.mt = mt;
  });
  steps.push(function () { o.landB = boxBlur(boxBlur(o.land, 1), 1); o.voidB = boxBlur(boxBlur(o.voidf, 2), 1); });
  // 山：距離場（山內＝離山腳多遠、山外＝離山多遠），平滑後取梯度（坡向；支稜沿坡向走）
  steps.push(function () {
    var nm = new Uint8Array(N); for (var i = 0; i < N; i++) nm[i] = o.mt[i] ? 0 : (o.land[i] ? 1 : 0);
    o.dIn = boxBlur(chamfer(o.mt, 40), 1); o.dOut = boxBlur(chamfer(nm, 12), 1);
  });
  steps.push(function () {
    var d = o.dIn, gx = new Float32Array(N), gy = new Float32Array(N);
    for (var y = 1; y < GH - 1; y++) for (var x = 1; x < GW - 1; x++) { var i = y * GW + x; gx[i] = (d[i + 1] - d[i - 1]) * 0.5; gy[i] = (d[i + GW] - d[i - GW]) * 0.5; }
    o.mgx = boxBlur(gx, 1); o.mgy = boxBlur(gy, 1);
  });
  // 海：離岸距離（深淺色帶）；林：林內距離（林緣稀、林心密）
  steps.push(function () {
    var w = new Uint8Array(N); for (var i = 0; i < N; i++) w[i] = o.cls[i] === CL.water ? 1 : 0;
    o.dSea = boxBlur(chamfer(w, 24), 1);
  });
  steps.push(function () { o.lavaB = boxBlur(boxBlur(oneHot(CL.lava), 3), 2); o.ter = WO.grid('territory'); o.terB = []; });
  for (var t = 1; t <= 6; t++) (function (k) { steps.push(function () { var m = new Float32Array(N); for (var q = 0; q < N; q++) m[q] = o.ter[q] === k ? 1 : 0; o.terB[k] = boxBlur(boxBlur(m, 1), 1); }); })(t);
  // 區域風味（平滑遮罩）：中山、崑崙丘、瘴澤、北山、東山、南山；灰窯原分區：官道帶、野徑藥林、窯礦坡、腐沼塚地、獸徑裂口
  var soft = function (grid, val) { var m = new Float32Array(N); for (var q = 0; q < N; q++) m[q] = grid[q] === val ? 1 : 0; return boxBlur(boxBlur(m, 1), 1); };
  [['zs', 'regions', 1], ['kl', 'regions', 2], ['zz', 'regions', 3], ['hy', 'regions', 4], ['bs', 'regions', 5], ['ds', 'regions', 6], ['ns', 'regions', 7],
    ['gd', 'huiyao', 1], ['yj', 'huiyao', 2], ['yk', 'huiyao', 3], ['fz', 'huiyao', 4], ['sj', 'huiyao', 5]].forEach(function (a) { steps.push(function () { (o.flav = o.flav || {})[a[0]] = soft(WO.grid(a[1]), a[2]); }); });
  steps.push(function () { o.reg = WO.grid('regions'); o.hz = WO.grid('huiyao'); });
  steps.push(function () { bridgeList(); });   // DEV-MAP2：橋的位置（路與河的交點）也先算好，畫瓦片時不用一次算
  // DEV-MAP2：可前往的範圍（灰窯原）平滑遮罩——瓦片上「開放區亮、未開放區暗」的交界
  steps.push(function () { var m = new Float32Array(N), rg = WO.grid('regions'); for (var q = 0; q < N; q++) m[q] = OPENS.indexOf(rg[q]) >= 0 ? 1 : 0; o.openB = boxBlur(boxBlur(m, 2), 1); });
  return { o: o, steps: steps, k: 0 };
}
function fieldStep() {
  if (F) return false;
  if (!FS) FS = fieldSteps();
  var t0 = now(); FS.steps[FS.k++](); FT += now() - t0;
  if (FS.k >= FS.steps.length) { F = FS.o; F.ms = FT; FS = null; return false; }
  return true;
}
function fields() { while (fieldStep()) { /* 剩下的一次算完 */ } return F; }
// 雙線性取樣（Z0 座標；像素中心在 +0.5）
var BW = [0, 0, 0, 0], BI = [0, 0, 0, 0];
function bw(X, Y) {
  var x = X - 0.5, y = Y - 0.5, ix = fl(x), iy = fl(y), fx = x - ix, fy = y - iy;
  var x0 = min(GW - 1, max(0, ix)), x1 = min(GW - 1, max(0, ix + 1)), y0 = min(GH - 1, max(0, iy)), y1 = min(GH - 1, max(0, iy + 1));
  BI[0] = y0 * GW + x0; BI[1] = y0 * GW + x1; BI[2] = y1 * GW + x0; BI[3] = y1 * GW + x1;
  BW[0] = (1 - fx) * (1 - fy); BW[1] = fx * (1 - fy); BW[2] = (1 - fx) * fy; BW[3] = fx * fy;
}
function smp(a) { return a[BI[0]] * BW[0] + a[BI[1]] * BW[1] + a[BI[2]] * BW[2] + a[BI[3]] * BW[3]; }
function at(a, X, Y) { var x = min(GW - 1, max(0, fl(X))), y = min(GH - 1, max(0, fl(Y))); return a[y * GW + x]; }

/* ---------- 色階（暗→亮）。以美術 MAP_PAL 為主，少數補色；季節換色見 seasonMap() ---------- */
var R_ = function (a) { return a.map(ci); };
var RAMP = {};
RAMP[CL.water] = R_(['#060a10', '#0a121c', '#0e1a26', '#132431', '#1a3041', '#244155']);   // DEV-10c：海帶一點藍青
RAMP[CL.void] = R_(['#060507', '#0a0908', '#100f13', '#15120f', '#1b1820']);
RAMP[CL.plain] = R_(['#1a1814', '#1f1610', '#2b1f16', '#3b2a1c', '#4d3724', '#634a30', '#7d6040']);
RAMP[CL.forest] = R_(['#0a0f0b', '#0d1510', '#121c12', '#17241a', '#1e2e1f', '#2a3d27', '#3a5232']);
RAMP[CL.swamp] = R_(['#0e160e', '#121c12', '#162013', '#1c2415', '#262d1a', '#34481f']);
RAMP[CL.desert] = R_(['#2b1f16', '#3e3120', '#4f3f24', '#5f4c2a', '#6e5832', '#7e663a', '#8f7646', '#a58a58']);
RAMP[CL.rock] = R_(['#0a0908', '#0f0e0c', '#15120f', '#22201d', '#2e2c29', '#3d3a36', '#4f4b45', '#66615a', '#857f75']);
RAMP[CL.snow_ice] = R_(['#14181c', '#222930', '#2a333b', '#38434c', '#48545e', '#66747e', '#8a979e', '#aea48f', '#d8cfbd', '#ece4d2']);
RAMP[CL.lava] = R_(['#0f0e0c', '#170d0b', '#2a1410', '#3d1512', '#5e1f19', '#8c2c22']);
RAMP[CL.ash_waste] = R_(['#1a1814', '#201b15', '#2a2720', '#312d25', '#39332a', '#4e493d', '#6f6858']);
var VOLC = R_(['#0a0908', '#0f0e0c', '#170d0b', '#22120f', '#2e1612', '#3d1d17', '#4f2a22', '#66403a', '#80584e']);   // 崑崙丘／南山：紅黑火山岩
var DARK = R_(['#08070a', '#0d0b10', '#15121a', '#1b1820', '#26222c', '#332e3a', '#443e4c', '#5a5262', '#736a7a']);   // 中山：紫黑
var REDE = R_(['#1a1814', '#221812', '#2c1a13', '#3a2117', '#4a2b1d', '#5c3824', '#71472e']);   // 窯礦坡：赤石土
var BROWN = RAMP[CL.plain];
var MARSH = R_(['#0b1118', '#0e161c', '#14202a', '#1c2a35', '#2a3944', '#3f5866']);   // 沼水
/* DEV-10c：各大區自己的主色（暗部可以暗，但一眼分得出區）＋一個亮的重點色。
 *   東山＝青綠的林與青黛峽谷；北山＝冰藍白；南山＝赤紅與沙金；瘴澤＝墨綠；灰窯原＝煤褐；中山＝紫黑；崑崙丘＝紅黑火山岩。 */
var QROCK = R_(['#070b0c', '#0a1213', '#0f1b1b', '#152523', '#1c302c', '#264036', '#325244', '#456a56', '#5f8a6c', '#86ad8a']);   // 東山：青黛岩
var IROCK = R_(['#0a0d14', '#0e1420', '#141c2c', '#1b2638', '#243246', '#2f4056', '#3e5268', '#536a80', '#6f879c']);   // 北山：冷藍岩
var MROCK = R_(['#090c0a', '#0d120e', '#131a13', '#1a2318', '#222e1e', '#2d3b25', '#3b4b2f', '#4f603b']);   // 瘴澤：墨綠岩
var CROCK = R_(['#0b0908', '#110d0b', '#18130f', '#221b15', '#2d241c', '#3a2f24', '#4b3e30', '#625240', '#7e6c56']);   // 灰窯原：煤褐岩
var SNOW = R_(['#1c2738', '#2a3a52', '#3a5070', '#52708e', '#7292ae', '#98b4ca', '#c2d4e0', '#e2ebf0', '#f6f8f6']);   // 北山雪：陰面冷藍、陽面白
var PLN = {   // 平地：依區
  10: R_(['#10160e', '#151e11', '#1b2714', '#223219', '#2b3f1e', '#365026', '#43632e', '#557a3a', '#6c9248']),     // 東山：青綠草坡
  6: R_(['#11151a', '#161c22', '#1d252a', '#252f32', '#2f3a3b', '#3b4746', '#4a5853', '#5d6c64', '#76857a']),      // 北山：凍原灰綠
  9: R_(['#190f0c', '#24140f', '#311a12', '#402116', '#52291a', '#66331f', '#7c4026', '#94502e', '#ad6437']),      // 南山：赤土
  7: R_(['#0c110c', '#10170f', '#151e12', '#1b2616', '#22301a', '#2b3c1f', '#364a25', '#435a2c', '#526c34']),      // 瘴澤：墨綠
  1: R_(['#110e14', '#16121a', '#1d1822', '#251f2c', '#2f2737', '#3a3144', '#473c52', '#574a62', '#6a5b76']),      // 中山：紫灰
  2: R_(['#140e0d', '#1b1311', '#231815', '#2d1e1a', '#382520', '#462d26', '#55372e', '#684338', '#7d5244']),      // 崑崙丘：紅灰
  0: R_(['#15110d', '#1d1710', '#261d14', '#302418', '#3c2c1d', '#4a3622', '#5a4229', '#6e5232', '#85653e'])       // 灰窯原與其他：煤褐土
};
var FOR = {   // 林地：依區
  10: R_(['#08100d', '#0b1612', '#0f1e17', '#14281d', '#1a3323', '#21402b', '#2b5035', '#386441']),
  6: R_(['#0a0f12', '#0d151a', '#111c21', '#152429', '#1b2d31', '#22383a', '#2c4645']),
  7: R_(['#080c09', '#0b110c', '#0f170f', '#131d12', '#182516', '#1f2f1b', '#283c21'])
};
var MOSS = R_(['#0c130c', '#111a10', '#172314', '#1e2d18', '#26381d', '#304522', '#3c542a', '#4c6833']);   // 沼：苔地
var MUD = R_(['#100c0a', '#16110d', '#1d1711', '#251d15', '#2f251a', '#3a2e20', '#483927']);   // 沼：泥地
var POOLW = R_(['#070d12', '#0b151c', '#0f1d27', '#152733', '#1d3341', '#284352', '#365666']);   // 沼水：深→淺
var GDPL = R_(['#15130d', '#1c1910', '#252014', '#2f2918', '#3b331d', '#483f23', '#574c2a', '#6a5d33', '#80713e']);   // 官道帶：黃褐草原
var DESERT = R_(['#2a1a12', '#3a2416', '#4e321c', '#634322', '#7a552a', '#926a34', '#ab8141', '#c49a52', '#dbb466', '#eccd86']);   // 沙：暗面帶紫褐、亮面沙金
var GRAVEL = R_(['#1d1a17', '#2a2520', '#38322a', '#474036', '#5a5144', '#706553']);   // 礫石灘
var ACC = { 10: '#9ccaa0', 6: '#f6f8f6', 1: '#9d84b8', 7: '#9cb054', 9: '#e0863a', 2: '#e0863a', 0: '#a59c88' };   // 稜線高光（各區的亮重點色）
var INK = ci('#0d0c0a');
var SEASON_KEY = ['spring', 'summer', 'autumn', 'winter'];
var CLS_NAME = ['water', 'void', 'plain', 'forest', 'swamp', 'desert', 'rock', 'snow_ice', 'lava', 'ash_waste'];

/* ---------- 季節換色：先查美術換色表，表裡沒有的色依材質做季節色偏（新加的地表細節也會跟著換） ---------- */
var SMAP = {};
function shiftColor(c, mat, se) {
  var r = c >> 16 & 255, g = c >> 8 & 255, b = c & 255, L = (r * 3 + g * 6 + b) / 10;
  var green = mat === CL.plain || mat === CL.forest || mat === CL.swamp || mat === CL.ash_waste;
  if (se === 0 && green) { g = g * 1.1 + 2; r *= 0.96; }
  else if (se === 1 && (mat === CL.forest || mat === CL.plain)) { g = g * 1.06 + 1; b *= 0.95; }
  else if (se === 2 && (mat === CL.forest || mat === CL.plain || mat === CL.swamp)) { r = r * 1.16 + 3; g = g * 1.0; b *= 0.8; }
  else if (se === 3 && mat !== CL.lava && mat !== CL.void && mat !== CL.snow_ice && mat !== M_FIXED) {
    var k = mat === CL.water ? 0.25 : 0.55; r = r + (L - r) * k; g = g + (L - g) * k; b = b + (L - b) * k + 2; var lift = mat === CL.water ? 1.06 : 1.14; r *= lift; g *= lift; b *= lift;
  } else return c;
  r = min(255, max(0, rd(r))); g = min(255, max(0, rd(g))); b = min(255, max(0, rd(b)));
  return (r << 16) | (g << 8) | b;
}
function seasonMap(se) {
  if (SMAP[se]) return SMAP[se];
  var tb = WD.seasonRemap && WD.seasonRemap[SEASON_KEY[se]], m = [];
  for (var k = 0; k <= M_FIXED; k++) {
    var t = {}, src = tb && k < 10 ? tb[CLS_NAME[k]] : null;
    if (src) for (var c in src) t[ci(c)] = ci(src[c]);
    m[k] = t;
  }
  return (SMAP[se] = m);
}
function applySeason(se) {
  if (!se) return;                                     // 春季底圖＝常態，換色表的春天只動綠地
  var M = seasonMap(se), N = W * H;
  for (var i = 0; i < N; i++) {
    var mt = MATB[i]; if (mt === M_FIXED) continue;
    var di = i * 4, c = (D[di] << 16) | (D[di + 1] << 8) | D[di + 2], t = M[mt], o = t[c];
    if (o === undefined) o = t[c] = shiftColor(c, mt, se);
    if (o !== c) { D[di] = o >> 16 & 255; D[di + 1] = o >> 8 & 255; D[di + 2] = o & 255; }
  }
}

/* ---------- 圖示（手寫像素格；1px 墨框；Z1 小、Z2 大，尺寸照 WORLD-MAP-SPEC §9、§12） ---------- */
var IP = { k: '#0d0c0a', w: '#f3ecdb', W: '#c6bfb1', g: '#8f8672', G: '#736d64', d: '#4b4640', r: '#b5382c', R: '#dc6350', o: '#e07a2a', y: '#f4c552', e: '#ecd684', b: '#7d6040', B: '#cfa878', n: '#40291a', u: '#587888', U: '#8fb0bc', j: '#5f9a7a', J: '#64873a', s: '#a59c88', p: '#6e2018', a: '#4a3d22', A: '#a57a4a', T: '#6e685e', M: '#4a4540', t: '#2a2724', x: '#070605' };   // DEV-10c 補：屋瓦三階（T 受光、M 中、t 背光）、x 落影
var SP = {
  // ---- 大陸 Z0 的城記號（overlay_v1 的位置與大小，不改） ----
  city15: ['.k.k.k...k.k.k.', 'kWkWkk.k.kkWkWk', 'kWWWWkkrkkWWWWk', 'kWgWWWkrkWWWgWk', 'kWWWWWWWWWWWWWk', 'kWgWWkkkkkWWgWk', 'kWWWWkdddkWWWWk', 'kGGGGkdddkGGGGk', 'kkkkkkkkkkkkkkk'],
  town9: ['...kk....', '..kBBk...', '.kBBBBkk.', 'kkkkkkBBk', 'kWWWkkkkk', 'kWdWkWWWk', 'kkkkkWdWk', '....kkkkk'],
  gate7z0: ['kkkkkkk', 'kwwwwwk', 'kkkkkkk', '.kwkwk.', '.kwkwk.', '.kk.kk.'],
  dot3: ['.k.', 'kgk', '.k.'],
  // ---- DEV-10c 區域圖 Z1（小版）：每類輪廓都不同——城＝垛牆圍屋、鎮＝大屋＋小屋、村＝茅屋、驛站＝長屋＋旗、關口＝門樓、
  //      渡口＝帆船、據點＝木柵＋望樓、廟壇＝紅頂殿、地城＝土丘石門、收贓點＝棚、野外＝石丘草叢、地標＝石碑。光從左上、右下落影。
  c1L: ['k.k.k.k.k.k.k.k', 'kWWWWWWWWWWWWgk', 'kWkkkkdddkkkkgk', 'kWkTMkdrdkTMkgk', 'kWkWgkdddkWgkgk', 'kWkkkkdddkkkkgk', 'kkkkkkkkkkkkkkk', 'kWWWWWkxkWWWWgk', 'kGGGGGkxkGGGGgk', 'kkkkkkkkkkkkkkk', '.xxxxxxxxxxxxxx'],
  c1: ['k.k.k.k.k.k', 'kWWWWWWWWgk', 'kWkkkdkkkgk', 'kWkTkdkTkgk', 'kkkkkkkkkkk', 'kWWWkxkWWgk', 'kGGGkxkGGgk', 'kkkkkkkkkkk', '.xxxxxxxxxx'],
  t1: ['.kkkkk.....', 'kTTTTMk.kk.', 'kMMMMtkkBbk', 'kWyWWgkkbnk', 'kWnWWgkkWgk', 'kkkkkkkkkkk', '.xxxxxxxxxx'],
  s1: ['.....kRRn', '.....krpn', '.kkkkk..n', 'kBBBBbk.n', 'kWyWWgk.n', 'kWWnWgk.n', 'kkkkkkkkn', '.xxxxxxx.'],
  g1: ['..kkkkk..', '.kTTTTMk.', 'kMMMMMMtk', 'kkkkkkkkk', 'kWWkxkWgk', 'kGGkxkGgk', 'kkkkkkkkk', '.xxxxxxxx'],
  f1: ['...k.....', '...kwk...', '...kwwk..', '...k.....', 'kkkkkkkkk', 'kbBBBBBbk', '.kkkkkkk.', 'uU..Uu.uU'],
  v1: ['.kkkk.', 'kBBBbk', 'kbbbnk', 'kWnWgk', 'kkkkkk', '.xxxxx'],
  fo1: ['......nRr', '......nrp', 'B.B.B.kkk', 'bnbnbnkyk', 'bnbnbnkbk', 'kkkkkkkkk', '.xxxxxxxx'],
  sh1: ['k.kkk.k', 'kkRRrkk', '.kpppk.', '.krxrk.', 'kkkkkkk', 'kWWWWgk', '.xxxxxx'],
  m1: ['.kkk.', 'kWWgk', 'kWGgk', 'kWWgk', 'kkkkk', 'kGGdk', 'kkkkk'],
  d1: ['..kkk..', '.kBbbk.', 'kBkkkbk', 'kbWxgbk', 'kbWxgnk', 'kkkkkkk'],
  x1: ['.kkkkk.', 'kAAAAak', 'kkkkkkk', 'okxxxk.', 'rkBnbk.', 'kkkkkk.'],
  w1: ['..kkk..', '.kWWgk.', 'kWWggGk', 'kkkkkkk', 'J.jJ.J.', '.J..jJ.'],
  rift7: ['...k...', '..kok..', '.korok.', 'koryrok', '.korok.', '..kok..', '...k...'],
  // ---- DEV-10c 地方圖 Z2（大版）：城與鎮畫成一小群屋舍＋城牆／木柵 ----
  c2L: ['.kWk.kWk.kWk.kWk.kWk.kWk..', '.kWWWWWWWWWWWWWWWWWWWWWgk.', '.kGGGGGGGGGGGGGGGGGGGGGGkx',
    '.kWdkkkkdddkkkkdddkkkkdgkx', '.kWkTTTMkdkRRRrkdkTTMMkgkx', '.kWkMMMtkdkrrrpkdkMMttkgkx', '.kWkWnWgkdkWyWgkdkWWnGkgkx', '.kWkkkkkkdkkkkkkdkkkkkkgkx',
    '.kWgggggggggggggggggggggkx',
    '.kWdkkkkddddggddddkkkkdgkx', '.kWkTTTMkdjdggdjdkTTMMkgkx', '.kWkWnWgkdJdggdJdkWWnGkgkx', '.kWkkkkkkdddggdddkkkkkkgkx',
    '.kWkWkWkkkkkkkkkkkWkWkgkx.', '.kWWWWWWkTTTTTTMMkWWWWWgkx', '.kGGGGGGkMMMMMMttkGGGGGGkx', '.kGGGGGGkWWWxxWWgkGGGGGGkx', '.kGGGGGGkWWWxxWWgkGGGGGGkx',
    '.kkkkkkkkkkkkkkkkkkkkkkkkx', '..xxxxxxxxxxxxxxxxxxxxxxxx'],
  c2: ['.kWk.kWk.kWk.kWk.kWk..', '.kWWWWWWWWWWWWWWWWWgk.', '.kGGGGGGGGGGGGGGGGGGkx',
    '.kWdkkkkkddddkkkkkdgkx', '.kWkTTTTMkddkRRRRrkgkx', '.kWkMMMMtkddkrrrrpkgkx', '.kWkWnWWgkddkWyWWgkgkx', '.kWkkkkkkkggkkkkkkkgkx', '.kWddjddddggddddJddgkx',
    '.kWkWkWkkkkkkkkWkWkgkx', '.kWWWWWkTTTTTMkWWWWgkx', '.kGGGGGkMMMMMtkGGGGGkx', '.kGGGGGkWWxxWgkGGGGGkx', '.kGGGGGkWWxxWgkGGGGGkx',
    '.kkkkkkkkkkkkkkkkkkkkx', '..xxxxxxxxxxxxxxxxxxxx'],
  t2: ['..........kkkk....', '.........kBBBbk...', '..kkkkkk.kbbbnk...', '.kTTTTTMkkWnWgkx..', '.kMMMMMtkkkkkkkx..', '.kWWyWWgk.xxxxxx..', '.kWnnWWgkx...kkkk.', '.kkkkkkkkx..kBBBbk',
    '..xxxxxxxx..kbbbnk', '...j........kWnWgk', '..jJJ.......kkkkkk', '...n.........xxxxx', 'b.b.b.b.b.b.b.b.b.', 'bnbnbnbnbnbnbnbnbn'],
  s2: ['.........kRRRn', '.........krrpn', '..kkkkkkkkk..n', '.kBBBBBBBBbk.n', 'kbbbbbbbbbbnkn', 'kWWyWWWWyWWgkn', 'kWWWWnnWWWWgkn', 'kkkkkkkkkkkkkn', '.xxxxxxxxxxxxn'],
  g2: ['...kkkkkkkk...', '..kTTTTTTMMk..', '.kMMMMMMMMttk.', 'kkkkkkkkkkkkkk', 'kWWWWWWWWWWWgk', 'kWWWWkkkkWWWgk', 'kWWWkxxxxkWWgk', 'kGGGkxxxxkGGgk', 'kGGGkxxxxkGGgk', 'kkkkkkkkkkkkkk', '.xxxxxxxxxxxxx'],
  f2: ['.....k.......', '.....kwk.....', '.....kwwk....', '.....kwwwk...', '.....kWWWWk..', '.....k.......', 'kkkkkkkkkkkkk', 'kbBBBBBBBBBbk', '.kbbbbbbbbbk.', '..kkkkkkkkk..', 'uU...Uu...uU.'],
  v2: ['.kkkk.......', 'kBBBbk..kkk.', 'kbbbnkxkBBbk', 'kWnWgkxkbbnk', 'kWnWgkxkWngk', 'kkkkkkxkkkkk', '.xxxxxx.xxxx'],
  sh2: ['......y......', 'k..kkkkkkk..k', 'kkkRRRRRrrkkk', '.kRRRRRrrrrk.', 'kpppppppppppk', '..krxxoxxrk..', '..krxxxxxrk..', '.kkkkkkkkkkk.', '.kWWWWWWWWgk.', 'kkkkkkkkkkkkk', '.xxxxxxxxxxxx'],
  fo2: ['..........nRRr.', '..........nrrp.', '.........kkkkk.', '........kBBBbk.', '........kbbbbkx', 'B.B.B.B.kbybbkx', 'bnbnbnbnkbbbbkx', 'bnbnbnbnkbnnbkx', 'bnbnbnbnkbnnbkx', 'kkkkkkkkkkkkkkx', '.xxxxxxxxxxxxxx'],
  r2: ['.....k.......', '....kpk......', '....kopk.....', '.....koRk....', '....kpoyok...', '...kpoyeyok..', '..kpoyeeyopk.', '...kpoyeyok..', '....kpoyRk...', '....kRopk....', '...kpok......', '...kpk.......', '....k........'],
  m2: ['..kkkk...', '.kWWWgk..', '.kWGGgk..', '.kWWWgk..', '.kWGGgk..', '.kWWWgk..', '.kWggGk..', 'kkkkkkkk.', 'kGGGGGGdk', 'kkkkkkkkk', '.xxxxxxxx'],
  d2: ['....kkkkk....', '..kkbbbbbkk..', '.kBBkkkkkbbk.', '.kBkWWWWgkbk.', 'kBbkWkkkgkbnk', 'kbbWkxxxkgbnk', 'kbbWkxxxkgnnk', 'kbnWkxxxkgnnk', 'kkkkkkkkkkkkk', '.xxxxxxxxxxxx'],
  x2: ['...kkkkk...', '..kAAAAak..', '.kAAAAAaak.', 'kkkkkkkkkkk', 'okxxxxxxxk.', 'rkxBbxnbxk.', 'kkkkkkkkkkk', '.xxxxxxxxxx'],
  w2: ['...kkk.....', '..kWWgk....', '.kWWWggk...', '.kWWgggkkk.', 'kWWggGGkgGk', 'kkkkkkkkkkk', 'J.jJ..J.jJ.', '.J.J.jJ..J.'],
  // ---- 灰窯原全圖（HY）上「尚未開放」的小記號：小而淡 ----
  hdot: ['.k.', 'kgk', '.k.'],
  hdot2: ['.kk.', 'kWgk', 'kgGk', '.kk.'],
};
// 點位類型 → 圖示（[Z1, Z2]）
var KIND = {
  '大城': ['c1L', 'c2L'], '城': ['c1', 'c2'], '鎮': ['t1', 't2'], '村': ['v1', 'v2'], '聚落': ['v1', 'v2'],
  '驛站': ['s1', 's2'], '關口': ['g1', 'g2'], '渡口': ['f1', 'f2'], '據點': ['fo1', 'fo2'], '總壇': ['seal', 'seal'],
  '廟壇': ['sh1', 'sh2'], '地城': ['d1', 'd2'], '收贓點': ['x1', 'x2'], '野外': ['w1', 'w2'], '裂口': ['rift7', 'r2'], '地標': ['m1', 'm2'],
};
function spriteSize(id) { if (id === 'seal') return [9, 9]; var s = SP[id]; return [s[0].length, s.length]; }
function seal(x, y, c, big) {           // 總壇印：菱形、勢力色、墨框
  var r = big ? 5 : 4, c1 = ci(c), c2 = shade(c1);
  for (var j = -r; j <= r; j++) for (var i = -r; i <= r; i++) { var d = abs(i) + abs(j); if (d === r) P(x + i, y + j, INK); else if (d < r) P(x + i, y + j, d <= 1 ? '#f3ecdb' : (i + j < 0 ? c1 : c2)); }
}
function shade(c) { return (fl((c >> 16 & 255) * 0.7) << 16) | (fl((c >> 8 & 255) * 0.7) << 8) | fl((c & 255) * 0.7); }
var SEAL_COLOR = {};
WD.markers.forEach(function (m) { if (m.kind === 'seal') SEAL_COLOR[m.id] = m.color; });

/* ---------- 頁面版面：哪些點要畫在這頁、圖示放哪（渲染與介面共用） ---------- */
var LAYOUT = {};
function layout(pid) {
  if (LAYOUT[pid]) return LAYOUT[pid];
  var Pg = WO.PAGES[pid], f = WO.frame(pid), out = [], lv = Pg.lv;
  var game = WO.GAME_NODE_OF;
  WO.PLIST.forEach(function (p) {
    if (!WO.visiblePoint(p)) return;
    if (lv === 0) return;                                   // Z0 另用 overlay_v1 的記號
    if (lv === 1 && !(p.zoom === 'Z0' || p.zoom === 'Z1')) return;   // 區域圖只標區域層級的點
    if (lv >= 1.5 && !(p.zoom === 'Z0' || p.zoom === 'Z1' || p.zoom === 'Z2')) return;
    var u = (p.x - f.x0) * f.s, v = (p.y - f.y0) * f.s;
    if (u < 2 || v < 2 || u > W - 3 || v > H - 3) return;
    var own = lv === 1 ? p.z1 === pid : lv === 1.5 ? /^Z2-A[1-4]$/.test(p.z2) : p.z2 === pid;
    var sp;
    if (lv === 1.5) sp = (p.type === '大城' || p.type === '城' || p.type === '鎮' || p.type === '關口') ? 'hdot2' : 'hdot';   // 全圖：未開放點一律小而淡
    else { sp = (KIND[p.type] || ['m1', 'm2'])[lv === 1 ? 0 : 1]; if (lv === 2 && p.type === '總壇') sp = 'seal'; }
    var sz = spriteSize(sp);
    out.push({ id: p.id, p: p, u: u, v: v, sp: sp, w: sz[0], h: sz[1], own: own, game: game[p.id] || null });
  });
  // 碰撞：大的先放，小的以螺旋搜尋找空位（間距 1px；位移上限 6px，超過就放原位）
  out.sort(function (a, b) { return (b.w * b.h) - (a.w * a.h) || (a.own === b.own ? 0 : a.own ? -1 : 1); });
  var placed = [];
  out.forEach(function (o) {
    if (o.game) { o.x = rd(o.u - o.w / 2); o.y = rd(o.v - o.h / 2); return; }   // 旅行點由介面畫，不佔畫布
    var best = null;
    for (var rr = 0; rr <= 6 && !best; rr++) for (var a = 0; a < 8 && !best; a++) {
      var dx = rr ? rd(Math.cos(a * PI / 4) * rr) : 0, dy = rr ? rd(Math.sin(a * PI / 4) * rr) : 0;
      var x = rd(o.u - o.w / 2) + dx, y = rd(o.v - o.h / 2) + dy, ok = true;
      for (var q = 0; q < placed.length; q++) { var b = placed[q]; if (x < b.x + b.w + 1 && x + o.w + 1 > b.x && y < b.y + b.h + 1 && y + o.h + 1 > b.y) { ok = false; break; } }
      if (ok) best = [x, y];
      if (!rr) break;
    }
    if (!best) best = [rd(o.u - o.w / 2), rd(o.v - o.h / 2)];
    o.x = max(1, min(W - o.w - 1, best[0])); o.y = max(1, min(H - o.h - 1, best[1]));
    placed.push(o);
  });
  LAYOUT[pid] = out;
  return out;
}

/* ---------- 折線工具 ---------- */
function chaikin(pts, n) {
  for (var k = 0; k < n; k++) {
    var o = [pts[0]];
    for (var i = 0; i < pts.length - 1; i++) { var a = pts[i], b = pts[i + 1]; o.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); }
    o.push(pts[pts.length - 1]); pts = o;
  }
  return pts;
}
function pairs(flat) { var o = []; for (var i = 0; i < flat.length; i += 2) o.push([flat[i], flat[i + 1]]); return o; }
// 沿折線等距取樣（Z0 座標，step 為 Z0 px），回傳 [x, y, 累計長, 法向 x, 法向 y]
function walk(pts, step) {
  var o = [], acc = 0;
  for (var i = 0; i < pts.length - 1; i++) {
    var a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], L = sqrt(dx * dx + dy * dy) || 1e-6, nx = -dy / L, ny = dx / L;
    for (var t = 0; t < L; t += step) o.push([a[0] + dx * t / L, a[1] + dy * t / L, acc + t, nx, ny]);
    acc += L;
  }
  var e = pts[pts.length - 1]; o.push([e[0], e[1], acc, o.length ? o[o.length - 1][3] : 0, o.length ? o[o.length - 1][4] : 0]);
  return o;
}
// 一串顯示座標 → 4 連通像素路徑，去掉「L 形轉角」→ 乾淨的 1px 線（不鋸齒、不加粗）
function pixPath(pts) {
  var out = [], lx = null, ly = null;
  for (var k = 0; k < pts.length; k++) {
    var x = fl(pts[k][0]), y = fl(pts[k][1]);
    if (x === lx && y === ly) continue;
    if (lx !== null && abs(x - lx) + abs(y - ly) > 1) {           // 補中間格
      var n = max(abs(x - lx), abs(y - ly));
      for (var t = 1; t < n; t++) { var ix = rd(lx + (x - lx) * t / n), iy = rd(ly + (y - ly) * t / n); var q = out[out.length - 1]; if (!q || q[0] !== ix || q[1] !== iy) out.push([ix, iy, pts[k][2]]); }
    }
    out.push([x, y, pts[k][2]]); lx = x; ly = y;
  }
  var o2 = [];
  for (var i = 0; i < out.length; i++) {
    if (o2.length && i < out.length - 1) { var a = o2[o2.length - 1], b = out[i + 1]; if (abs(a[0] - b[0]) === 1 && abs(a[1] - b[1]) === 1) continue; }
    o2.push(out[i]);
  }
  return o2;
}

/* ================= 繪製（DEV-MAP2：改成可以分小步跑的「工作」；舊的整頁與新的瓦片都走這裡） ================= */
var CLS = null, EL = null, LIT = null, LVB = null, SNC = null, WET = null;
// 緩衝左上角在「這個倍率下整張世界」裡的像素位置。網點、筆觸、雜點一律用 (u+OX, v+OY) 算，相鄰瓦片的接縫才對得上
var OX = 0, OY = 0;
// 把一個工作的緩衝接到模組變數上（畫圖的輔助函式都讀這些）。同一時間只跑一個工作的一步，所以不會互相干擾
function bindJob(J) { W = J.W; H = J.H; D = J.D; MATB = J.MATB; CLS = J.CLS; EL = J.EL; LIT = J.LIT; LVB = J.LVB; SNC = J.SNC; WET = J.WET; OX = J.OX; OY = J.OY; f0x = J.f.x0; MAT = 0; }
function unbindJob() { D = null; MATB = null; CLS = null; EL = null; LIT = null; LVB = null; SNC = null; WET = null; W = 398; H = 280; OX = 0; OY = 0; }
// f＝{x0, y0, s}（世界原生座標的左上角與倍率）；bw×bh＝緩衝大小。
// opt.tile＝瓦片模式：不畫框、羅盤、圖示、地盤虛線（都改由介面層處理）；道路只畫極淡的一層；尚未開放的地方壓暗、降飽和
function makeJob(f, lv, season, bwid, bhei, opt) {
  var s = f.s, N = bwid * bhei, J = { f: f, s: s, lv: lv, se: season | 0, W: bwid, H: bhei, opt: opt || {}, k: 0, ms: 0, done: false };
  J.OX = rd(f.x0 * s); J.OY = rd(f.y0 * s);
  J.D = new Uint8ClampedArray(N * 4); for (var q = 3; q < J.D.length; q += 4) J.D[q] = 255;
  J.MATB = new Uint8Array(N); J.CLS = new Uint8Array(N); J.EL = new Float32Array(N); J.LIT = new Float32Array(N); J.LVB = new Float32Array(N); J.SNC = new Float32Array(N); J.WET = new Uint8Array(N);
  J.FLV = new Uint8Array(N); J.AUX = new Float32Array(N); J.MTN = new Float32Array(N);
  var st = [], rows = max(1, fl(1300 / bwid)), r;   // 逐格的步驟一步約 1300 格（約 3–10ms）
  var chunk = function (fn) { for (r = 0; r < bhei; r += rows) (function (a, b) { st.push(function () { fn(a, b); }); })(r, min(bhei, r + rows)); };
  st.push(function () { return fieldStep(); });   // Z0 欄位還沒算完就一步算一塊（回傳 true＝這步再來一次）
  st.push(function () { prepJob(J); });
  chunk(function (a, b) { pass1(J, a, b); });
  chunk(function (a, b) { pass2(J, a, b); });
  chunk(function (a, b) { pass3(J, a, b); });
  st.push(function () { coast(s); });
  st.push(function () { if (!DBG.details) details(null, f, s, lv, J.FLV); });
  st.push(function () { rifts(f, s); });
  if (!DBG.mist) chunk(function (a, b) { mist(f, s, a, b); });
  st.push(function () { applySeason(J.se); MAT = M_FIXED; if (!DBG.rivers) rivers(f, s, lv, J.se); });
  if (J.opt.tile) {
    st.push(function () { MAT = M_FIXED; if (s >= 3 && !DBG.roads) roadsFaint(f, s); if (lv >= 1 && !DBG.rivers) bridges(f, s); });
    if (!DBG.open) chunk(function (a, b) { dimClosed(f, s, a, b); });
  } else {
    st.push(function () { MAT = M_FIXED; if (lv >= 1 && !DBG.roads) roads(f, s, lv); if (lv >= 1 && !DBG.rivers) bridges(f, s); if (!DBG.territory) territory(f, s, lv); });
    st.push(function () { if (lv === 0) z0Marks(); else icons(J.pid, lv); frameDeco(lv); });
  }
  J.steps = st;
  return J;
}
// 跑一步；回傳 true＝整個工作畫完了
function stepJob(J) {
  if (J.done) return true;
  var t0 = now(), again = false;
  bindJob(J);
  try { again = J.steps[J.k]() === true; } finally { unbindJob(); J.ms += now() - t0; }
  if (!again) J.k++;
  if (J.k >= J.steps.length) { J.done = true; J.FLV = J.AUX = J.MTN = J.MATB = J.CLS = J.EL = J.LIT = J.LVB = J.SNC = J.WET = null; }
  return J.done;
}
function prepJob(J) {
  var f = J.f, s = J.s;
  J.oct = 2 + max(0, Math.ceil(Math.log(s) / Math.LN2));
  J.warpA = s === 1 ? 0 : 0.55 + 0.25 / s;
  J.IDN = s >= 4 ? IDENT.map(function (a) { var p = WO.POINTS[a[0]]; return p ? [p.x, p.y, a[1], a[2]] : null; }).filter(function (a) { var mg = a ? a[3] * 1.3 * s + 8 : 0; return a && (a[0] - f.x0) * s > -mg && (a[1] - f.y0) * s > -mg && (a[0] - f.x0) * s < W + mg && (a[1] - f.y0) * s < H + mg; }) : [];   // 範圍＝地貌半徑（瓦片外的地點，地貌伸進來也要畫）
}
/* 1. 每格：世界座標 → 類別、高程 */
function pass1(J, v0, v1) {
  var Fd = F, f = J.f, s = J.s, FLV = J.FLV, AUX = J.AUX, MTN = J.MTN, IDN = J.IDN, oct = J.oct, warpA = J.warpA, BL = Fd.blur, Fl = Fd.flav, u, v, i, X, Y;
  for (v = v0; v < v1; v++) for (u = 0; u < W; u++) {
    i = v * W + u; X = f.x0 + (u + 0.5) / s; Y = f.y0 + (v + 0.5) / s;
    var c, wx = X, wy = Y;
    if (s === 1) {
      var gx0 = fl(X), gy0 = fl(Y);
      c = (gx0 < 0 || gy0 < 0 || gx0 >= GW || gy0 >= GH) ? CL.void : Fd.cls[gy0 * GW + gx0];
      bw(X, Y); AUX[i] = smp(Fd.landB); FLV[i] = flavor(X, Y, c, s);
    } else {
      var wo = min(oct, 4); wx = X + (fbm(X, Y, 5, wo, 11) - 0.5) * warpA * 2; wy = Y + (fbm(X + 91, Y - 37, 5, wo, 13) - 0.5) * warpA * 2;
      bw(wx, wy);
      var lnd = smp(Fd.landB) + (fbm(X, Y, 2.2, oct, 17) - 0.5) * 0.22;
      if (lnd < 0.5) c = smp(Fd.voidB) > 0.5 ? CL.void : CL.water;
      else {
        var best = -1, bv = -1;
        for (var k = 2; k < 10; k++) { var wv = smp(BL[k]) * (k === CL.rock ? 1.7 : k === CL.snow_ice ? 1.6 : k === CL.lava ? 1.4 : 1); if (wv > bv) { bv = wv; best = k; } }
        c = best;
        // DEV-10c：冰雪與岩的分界來自資料的大區邊（直線），在這裡用大幅扭曲的取樣重新判斷，邊界才不會是一條直線
        if (c === CL.snow_ice || c === CL.rock) {
          bw(X + (fbm(X, Y, 6, 3, 237) - 0.5) * 7, Y + (fbm(X + 17, Y, 6, 3, 239) - 0.5) * 7);
          var rs = smp(BL[CL.rock]) * 1.7, ss = smp(BL[CL.snow_ice]) * 1.6; if (rs > 0.08 && ss > 0.08) c = ss + (fbm(X, Y, 2.2, 3, 245) - 0.5) * 3 > rs ? CL.snow_ice : CL.rock;
          bw(wx, wy);
        }
        if (c === CL.ash_waste || c === CL.plain) {                    // 灰窯原分區的地貌（腐骨沼＝沼、青霧藥林＝林）
          var zf = smp(Fl.fz), zy = smp(Fl.yj), zn = fbm(X, Y, 2.4, oct, 19);
          if (zf > 0.35 && zn + zf * 0.3 > 0.62) c = CL.swamp;
          else if (zy > 0.35 && zn + zy * 0.3 > 0.58) c = CL.forest;
        }
        // 區域風味每 2×2 格算一次（省時；邊界仍是 2px 精度）。用世界像素的奇偶，瓦片之間才一致
        FLV[i] = ((u + OX) & 1) && u > 0 ? FLV[i - 1] : ((v + OY) & 1) && v > 0 ? FLV[i - W] : flavor(X, Y, c, s);
        // 地點本身的地貌（地點附近要看得出「這裡是什麼」）：藥林有林、沼有沼、礦有赤石、獸徑有骨
        if (c !== CL.rock && c !== CL.snow_ice && c !== CL.lava) for (var q2 = 0; q2 < IDN.length; q2++) {
          var id0 = IDN[q2], ddx = X - id0[0], ddy = Y - id0[1], dd2 = ddx * ddx + ddy * ddy; if (dd2 > id0[3] * id0[3] * 1.6) continue;
          var edge = id0[3] * (0.75 + 0.5 * fbm(X, Y, 1.3, 2, 231)); if (dd2 > edge * edge) continue;
          if (id0[2] === 'forest') { c = CL.forest; FLV[i] = 8; } else if (id0[2] === 'swamp') { c = CL.swamp; FLV[i] = 4; } else if (id0[2] === 'red') FLV[i] = 3; else if (id0[2] === 'bone') FLV[i] = 5;
        }
      }
      AUX[i] = lnd;
    }
    CLS[i] = c;
    if (c === CL.water || c === CL.void) { EL[i] = 0; continue; }
    // ---- 高程（Z0 px 為單位）----（倍率高時取樣座標多扭一點，Z0 的方格不會被放大成圓角方塊）
    if (s >= 5) { wx += (fbm(X, Y, 2.2, 2, 217) - 0.5) * 1.6; wy += (fbm(X + 17, Y, 2.2, 2, 219) - 0.5) * 1.6; }
    bw(wx, wy);
    var dIn = smp(Fd.dIn), dOut = smp(Fd.dOut), e = 0, m = 0;
    if (dIn > 0.05) {
      // 山體：距離場＝主稜線；量體高低沿山脈緩變；支稜沿坡向（各向異性脊狀雜訊）
      var gx = smp(Fd.mgx), gy = smp(Fd.mgy), gl = sqrt(gx * gx + gy * gy) + 1e-6, nx = gx / gl, ny = gy / gl;
      var amp = 0.75 + 0.6 * fbm(X, Y, 16, 2, 201);
      var core = amp * 2.3 * sqrt(dIn); SNC[i] = core;
      // 支稜與沖溝：兩層仿侵蝕（第二層的坡向含第一層的起伏 → 分岔）。寬度以畫面上看得出來為準，倍率低時拉寬
      // FIX-MAP：北山（6）的支稜減半、加寬——雪坡上一明一暗的細條會像虎斑；東山（10）的支稜加寬、細的第二層減弱——原本太密
      var fv0 = FLV[i], cellK = fv0 === 10 ? 1.9 : fv0 === 6 ? 1.6 : 1, spurK = fv0 === 6 ? 0.65 : 1, sub = fv0 === 10 ? 0.4 : fv0 === 6 ? 0.3 : 1;
      var cell = (2.2 + 8 / s) * cellK, spurA = min(1, dIn / 1.2) * min(1, gl * 1.8) * (0.8 + sqrt(dIn) * 0.45) * spurK;
      var g1 = gully(X, Y, nx, ny, cell, 207), h1 = g1[0], d1 = g1[1];
      e = core + h1 * spurA * 0.9;
      if (s >= 2) {
        var mx = nx * 1 - ny * d1 * spurA * 0.9 * 0.5, my = ny * 1 + nx * d1 * spurA * 0.9 * 0.5, ml = sqrt(mx * mx + my * my) + 1e-6;
        var g2 = gully(X, Y, mx / ml, my / ml, cell * 0.45, 211); e += g2[0] * spurA * 0.32 * sub;
      }
      if (s >= 10) e += (fbm(X, Y, 0.5, 2, 213) - 0.5) * 0.2;
      m = min(1, dIn / 1.2);
    }
    if (dOut > 0 && dOut < 6) e += max(0, (fbm(X, Y, 1.6, 2, 215) - 0.35)) * 1.6 * (1 - dOut / 6);   // 山腳丘陵
    e += (fbm(X, Y, 9, 3, 31) - 0.5) * 2.2 * (1 - 0.8 * m);                                        // 大尺度起伏：平地成片明暗
    if (s >= 4) e += (fbm(X, Y, 3.4, 2, 33) - 0.5) * 1.6 * (1 - m);                                   // DEV-10c：平地的緩丘（成片明暗）
    if (s >= 5) { var rr = 1 - abs(2 * vn(X / 2.6 + fbm(X, Y, 3, 2, 37), Y / 1.7, 39) - 1); e += (fbm(X, Y, 1.4, 2, 35) - 0.5) * 0.45 + rr * rr * 0.45 * (1 - m) * smoothstep(0.35, 0.7, fbm(X, Y, 5, 2, 41)); }   // 地方層：起伏的土稜與乾溝
    // FIX-MAP：窯礦坡（3）原本幾乎是平的——加一層赤石台地（一階一階的平台，階緣短而陡，打光後有明暗）
    if (FLV[i] === 3 && m < 0.2 && s >= 2) { var tq = fbm(X, Y, 4.5, 2, 251) * 5, tf = tq - fl(tq); e += (fl(tq) + smoothstep(0.78, 1, tf)) * 0.9; }
    var lv0 = smp(Fd.lavaB); e += lv0 * lv0 * 10; LVB[i] = lv0;
    if (c === CL.desert && s > 1) { var dph = (X * 0.9 + Y * 0.35) / (2 + 10 / s) + fbm(X, Y, 5, 2, 71) * 2.2 + fbm(X, Y, 1.6, 2, 73) * 0.5, dfr = dph - fl(dph); e += (dfr < 0.75 ? dfr / 0.75 : (1 - dfr) / 0.25) * (0.7 + 3 / s) * (0.55 + 0.6 * fbm(X, Y, 3, 2, 75)); }   // 沙丘：迎風緩坡、背風陡坡（打光後自然成弧；DEV-10c 拉長間距、高低不一）
    EL[i] = e; MTN[i] = m;
  }
}
/* 2. 打光（法向・左上受光）：要等整張高程都有了才能算，所以排在第 1 步全部做完之後 */
function pass2(J, v0, v1) {
  var s = J.s, LN = 1 / sqrt(1 + 1 + 1.3 * 1.3), FLAT = 1.3 * LN;
  for (var v = v0; v < v1; v++) for (var u = 0; u < W; u++) {
    var i = v * W + u, el = EL[i];
    var gx2 = ((u < W - 1 ? EL[i + 1] : el) - (u > 0 ? EL[i - 1] : el)) * s * 0.5, gy2 = ((v < H - 1 ? EL[i + W] : el) - (v > 0 ? EL[i - W] : el)) * s * 0.5;
    LIT[i] = (gx2 + gy2 + 1.3) * LN / sqrt(1 + gx2 * gx2 + gy2 * gy2) - FLAT;
  }
}
/* 3. 上色 */
function pass3(J, v0, v1) {
  var f = J.f, s = J.s, FLV = J.FLV, AUX = J.AUX, MTN = J.MTN;
  for (var v = v0; v < v1; v++) for (var u = 0; u < W; u++) {
    var i = v * W + u, X = f.x0 + (u + 0.5) / s, Y = f.y0 + (v + 0.5) / s;
    MAT = CLS[i]; PI_(i, groundColor(i, u + OX, v + OY, X, Y, s, CLS[i], FLV[i], LIT[i], EL[i], MTN[i], AUX[i], F));
  }
}
// 舊的整頁繪製（398×280；大陸、區域、地方頁）。DEV-MAP2 之後介面不再用，保留給除錯與舊的場景登錄表
function render(pid, season) {
  var Pg = WO.PAGES[pid], f0 = WO.frame(pid), J = makeJob({ x0: f0.x0, y0: f0.y0, s: f0.s }, Pg.lv, season, 398, 280, {});
  J.pid = pid;
  while (!stepJob(J)) { /* 一次畫完 */ }
  var cv = document.createElement('canvas'); cv.width = 398; cv.height = 280;
  cv.getContext('2d').putImageData(new ImageData(J.D, 398, 280), 0, 0);
  return { url: cv.toDataURL('image/png'), ms: J.ms };
}
// 地點的地貌：[點, 地貌, 半徑（Z0 px）]
var IDENT = [['YJ-10', 'forest', 3.4], ['YJ-01', 'forest', 1.6], ['YJ-08', 'forest', 1.4], ['FZ-01', 'swamp', 3.2], ['FZ-09', 'swamp', 1.6], ['YK-04', 'red', 2.6], ['YK-01', 'red', 2], ['SJ-01', 'bone', 2.4], ['SJ-08', 'bone', 1.6]];
var REGK = ['zs', 'kl', 'zz', 'hy', 'bs', 'ds', 'ns'], REGV = [1, 2, 7, 0, 6, 10, 9], REGC = [], REGS = [];
for (var rk = 0; rk < 7; rk++) { REGC[rk] = Math.cos(rk * 2.4); REGS[rk] = Math.sin(rk * 2.4); }
// 區域風味：1 中山、2 崑崙丘、3 窯礦坡、4 腐沼塚地、5 獸徑裂口、6 北山、7 瘴澤、8 野徑藥林、9 南山、10 東山、11 官道帶
function flavor(X, Y, c, s) {
  var Fl = F.flav;
  if (s > 1) { var X0 = X; X += (fbm(X, Y, 6, 2, 233) - 0.5) * 6.5; Y += (fbm(X0 + 31, Y, 6, 2, 235) - 0.5) * 6.5; }   // 分區邊界扭一扭，不成直線（DEV-10c 加大：資料的分區邊是直線，各區換了主色後很顯眼）
  bw(X, Y);
  // 大區：取遮罩最大的那一區，各區加上不同的中尺度雜訊 → 交界參差、帶小塊飛地（資料的分區邊是直線，各區換了主色後很顯眼）
  var n1 = 0, n2 = 0, bv = 0.3, best = -1;
  if (s > 1) { n1 = (fbm(X, Y, 2.2, 2, 241) - 0.5) * 2.4; n2 = (fbm(X, Y, 2.2, 2, 243) - 0.5) * 2.4; }
  for (var k = 0; k < 7; k++) { var m0 = smp(Fl[REGK[k]]), w = m0 + (n1 * REGC[k] + n2 * REGS[k]) * min(m0, 1 - m0) * 2; if (w > bv) { bv = w; best = k; } }   // 雜訊只在交界帶起作用
  if (best < 0) return 0;
  if (best !== 3) return REGV[best];
  // 灰窯原：五個分區
  var Tz = 0.5 + n1 * 0.2;
  if (smp(Fl.yk) > 0.45 + (s > 1 ? (fbm(X, Y, 3, 2, 27) - 0.5) * 0.4 : 0)) return 3;
  if (smp(Fl.fz) > Tz) return 4;
  if (smp(Fl.sj) > Tz) return 5;
  if (smp(Fl.yj) > Tz) return 8;
  if (smp(Fl.gd) > Tz) return 11;
  return 0;
}
// 地表一格的顏色：色階索引＝基準＋受光×增益＋大片色調＋方向筆觸，最後網點量化
function groundColor(i, u, v, X, Y, s, c, fv, lit, el, mtn, aux, Fd) {
  var rp, base, gain, idx, n;
  // 大片色調（不是逐格雜點）＋有方向的筆觸（以螢幕尺度定粗細：橫向約 5px、順向約 20px）
  var tone = (fbm(X, Y, 7, 2, 41) - 0.5) * 1.5;
  var stroke = 0;
  if (s > 1) {
    var ang = fbm(X, Y, 20, 2, 43) * PI * 2.2, ca = Math.cos(ang), sa = Math.sin(ang);
    var a = (X * ca + Y * sa) * s, b = (-X * sa + Y * ca) * s;
    var sv = vn(a / 4.5, b / 18, 45 + (fv << 3)); stroke = sv > 0.7 ? 0.75 : sv < 0.3 ? -0.6 : 0;
  }
  if (c === CL.water) {
    bw(X, Y); var dsea = smp(Fd.dSea) + (s > 1 ? (fbm(X, Y, 3, 2, 47) - 0.5) * 2.2 : 0);
    rp = RAMP[CL.water]; idx = dsea < 1.4 ? 4.2 : dsea < 3.5 ? 3.3 : dsea < 7 ? 2.2 : dsea < 13 ? 1.3 : 0.4;
    idx += tone * 0.4;
    var col = rp[qz(idx, u, v, rp.length)];
    // 少量波紋：中等深度帶、稀疏的短橫筆
    if (s > 1 && dsea > 2 && dsea < 11) { var wv = hh(fl(u / 6), fl(v / 3), 49); if (wv > 0.93 && ((u % 6) > 1 && (u % 6) < 5) && (v % 3) === 0) col = rp[min(rp.length - 1, qz(idx, u, v, rp.length) + 2)]; }
    return col;
  }
  if (c === CL.void) {
    rp = RAMP[CL.void]; var hv = hh(fl(X * s), fl(Y * s), 3);
    return hv > 0.992 ? rp[4] : hv > 0.97 ? rp[2] : rp[0];
  }
  if (c === CL.swamp || (fv === 4 && (c === CL.plain || c === CL.ash_waste))) {
    // 沼（DEV-10c）：水窪有層次——岸緣一圈（受光亮、背光黑）、由淺到深、橫向的天光反光、浮萍；陸地是苔地與泥地成片交錯
    var pool = fbm(X, Y, s >= 5 ? 1.5 : 2.6, 3, 51) + stroke * 0.02 - (c === CL.swamp ? 0 : 0.03);
    MAT = CL.swamp;
    if (pool > 0.55) {
      var dp = pool - 0.55; WET[i] = 1;
      if (dp < 0.009) return ci(lit > -0.02 ? '#4f6b78' : '#080c0e');
      if (s >= 4 && dp > 0.018) { var rf = vn(u / 9, v / 1.3, 75 + (fv << 1)); if (rf > 0.8) return ci(rf > 0.88 && dp > 0.03 ? '#93acb4' : '#5a7886'); }
      if (s >= 5) { var dk = fbm(X, Y, 0.6, 2, 77); if (dk > 0.72) return ci(dk > 0.77 ? '#4c6630' : '#2e4020'); }
      idx = 3.6 - dp * 26 + lit * 2.5 + tone * 0.3; return POOLW[qz(idx, u, v, POOLW.length)];
    }
    var mm = fbm(X + 7, Y, s >= 5 ? 1.4 : 3, 2, 79);
    rp = mm > 0.5 ? MOSS : MUD;
    idx = (rp === MOSS ? 2.9 : 2.6) + lit * 6 + tone * 0.6 + stroke * 0.7 + (pool > 0.5 ? -1.3 : 0);
    return rp[qz(idx, u, v, rp.length)];
  }
  rp = RAMP[c]; base = 2.4; gain = s >= 5 ? 5 : 6;
  var n0 = rp.length, lift = 0;
  if ((c === CL.rock || c === CL.lava) && (fv === 2 || fv === 9)) rp = VOLC;
  else if (c === CL.rock && fv === 1) rp = DARK;
  else if (c === CL.rock && fv === 10) { rp = QROCK; lift = 0.5; }
  else if (c === CL.rock && fv === 6) { rp = IROCK; lift = 0.4; }
  else if (c === CL.rock && fv === 7) rp = MROCK;
  else if (c === CL.rock && (fv === 0 || fv >= 3 && fv <= 5 || fv === 8 || fv === 11)) rp = CROCK;
  else if ((c === CL.ash_waste || c === CL.plain) && fv === 3) rp = REDE;
  else if ((c === CL.plain || c === CL.ash_waste) && fv === 11 && fbm(X, Y, 6, 2, 54) > 0.36) { rp = GDPL; n0 = 7; lift = 0.6; }
  else if (c === CL.plain && PLN[fv]) { rp = PLN[fv]; lift = fv === 10 ? 0.7 : fv === 9 ? 0.5 : 0.3; }
  else if (c === CL.plain) { rp = PLN[0]; lift = 0.5; }
  else if (c === CL.forest && FOR[fv]) { rp = FOR[fv]; lift = fv === 10 ? 0.6 : 0.2; }
  else if (c === CL.desert) { rp = DESERT; lift = 0.4; }
  else if (c === CL.ash_waste && fbm(X, Y, 8, 2, 53) < 0.47 + (bay(u, v) - 0.5) * 0.04) { rp = PLN[0]; n0 = 7; lift = 0.4; }   // 灰與褐土成片交錯
  // 礫石灘（沙漠、灰窯原的乾地）：成片的灰褐碎石
  if ((c === CL.desert || (c === CL.ash_waste && fv === 5)) && s > 1) { var gv = fbm(X + 13, Y * 1.7, 4.5, 3, 57); if (gv > 0.62) { rp = GRAVEL; lift = 0.3 + (s >= 5 && hh(fl(X * s), fl(Y * s), 59) > 0.86 ? 0.9 : 0); } }
  n = rp.length;
  if (c === CL.rock) { base = 2.6 + min(2, el * 0.12); gain = 8; }
  else if (c === CL.snow_ice) { base = 3.2 + min(3.5, el * 0.2); gain = 10; }
  else if (c === CL.lava) { base = 1.4; gain = 6; }
  else if (c === CL.desert) { base = 2.5 + tone * 0.5; gain = 5; }
  else if (c === CL.forest) { base = 2.2; gain = 7; }
  else if (c === CL.ash_waste) base = s >= 5 ? 3 : 2.6;
  else if (c === CL.plain && fv === 2) base = 1.6;
  else if (c === CL.plain && s >= 5) base = 2.8;
  if (mtn > 0 && c !== CL.rock && c !== CL.snow_ice && c !== CL.lava) gain = 10;
  idx = base + lit * gain + tone * (c === CL.rock || c === CL.snow_ice ? 0.25 : 0.9) + stroke * (mtn > 0.5 ? 0.12 : (c === CL.plain || c === CL.ash_waste) && s >= 4 ? 0.3 : 1);
  if (n !== n0) idx = idx * (n - 1) / (n0 - 1);
  idx += lift;
  var q = mtn > 0.3 ? qz2(idx, u, v, n) : qz(idx, u, v, n), col2 = rp[q];
  // 北山：高處積雪（雪線隨雜訊起伏），向光雪坡最亮
  // DEV-10c：雪原成片——雪線用平滑的山體量（不含支稜）判斷，邊緣乾淨；陰面冷藍、陽面白
  if ((fv === 6 && (c === CL.rock || c === CL.snow_ice || (c === CL.forest && SNC[i] > 2.4))) || c === CL.snow_ice) {
    var snl = SNC[i] + (fbm(X, Y, 3.5, 2, 55) - 0.5) * 2.2;
    if (c === CL.snow_ice || snl > 3.1) { rp = SNOW; MAT = CL.snow_ice; q = qz2(5 + lit * (s >= 5 ? 6.5 : 8) + tone * 0.3, u, v, rp.length); q = max(3, min(rp.length - (s < 3 ? 2 : 1), q)); col2 = rp[q]; n = rp.length; }
  }
  // DEV-10c：田地與休耕地（官道帶、灰窯原其他平地、東山與南山的低地）：成片出現，一塊一塊的色塊，有田埂、壟溝
  if (s >= 2 && mtn < 0.12 && (c === CL.plain || c === CL.ash_waste) && FARM[fv] !== undefined) {
    var fc = farm(u, v, X, Y, s, fv, lit);
    if (fc >= 0) { MAT = CL.plain; WET[i] = 2; return fc; }
  }
  // 沙漠的沙丘弧線由高程（迎風緩坡、背風陡坡）打光而來，見第 1 步
  // DEV-10c：綠洲——沙漠裡零星一汪水，外圈一環綠
  if (c === CL.desert && s >= 2) { var oz = oasis(X, Y, s); if (oz) { if (oz === 1) { MAT = CL.water; WET[i] = 1; return ci(lit > 0.02 ? '#5d8a92' : '#1f3c48'); } if (oz === 2) { MAT = CL.water; WET[i] = 1; return ci(hh(u >> 2, v, 607) > 0.8 ? '#7fa8ae' : '#2a4f5c'); } MAT = CL.plain; return ci(lit > 0.03 ? '#557a30' : lit < -0.05 ? '#2c4419' : '#3f5c24'); } }
  // 火山口：熔岩最密處（火山錐頂）一圈發光，往外是暗紅的焦岩
  var lvb = LVB[i];
  if (lvb > 0.5 && s > 1) { var lk = lvb + (fbm(X, Y, 0.8, 2, 69) - 0.5) * 0.12; if (lk > 0.66) { MAT = M_FIXED; return ci(lk > 0.74 ? '#f4c552' : lk > 0.7 ? '#e0863a' : '#b5382c'); } if (lk > 0.6 && bay(u, v) < (lk - 0.6) * 8) { MAT = M_FIXED; return ci('#5e1f19'); } }
  // 熔岩：沿脊線的發光細縫
  if (c === CL.lava && s > 1) { var cr = ridge(X, Y, s >= 5 ? 2.2 : 3.6, 61); if (cr > 0.965 && fbm(X, Y, 4, 2, 62) > 0.5) { MAT = M_FIXED; col2 = ci(cr > 0.988 ? '#e0863a' : '#8c2c22'); } }
  // 崑崙丘、南山火山岩：熔岩裂脈（DEV-10c 減量）——主裂（亮芯＋暗紅邊，寬約 1–2px）稀疏成網，細裂只是暗紅細線；其餘留給岩面
  if ((fv === 2 || fv === 9) && (c === CL.rock || c === CL.lava) && s > 1 && el > 3) {
    var vm = fbm(X, Y, 4, 2, 65);
    if (vm > 0.56) {
      var per = s >= 6 ? 2.6 : 4.2, cX = X + (fbm(X, Y, per * 0.7, 2, 66) - 0.5) * per * 0.6, cY = Y + (fbm(X + 9, Y, per * 0.7, 2, 67) - 0.5) * per * 0.6;   // 扭一扭，裂紋不是直線
      var vr = cracks(cX, cY, per, 63) * per * s, wk = (vm - 0.56) * 6;   // 螢幕上的距離（px）
      if (vr < 0.55 * min(1, wk)) { MAT = M_FIXED; col2 = ci(vm > 0.66 ? '#e0863a' : '#b5382c'); }
      else if (vr < 1.5 * min(1, wk)) { MAT = M_FIXED; col2 = ci('#5e1f19'); }
      else if (vm > 0.64 && s >= 4) { var per2 = per * 0.42, vf = cracks(cX, cY, per2, 64) * per2 * s; if (vf < 0.5) col2 = ci('#2a1410'); }
    }
  }
  // 窯礦坡：赤石台地的階緣（等高線一階一階）
  if (fv === 3 && s >= 5 && mtn < 0.2) { var tz = el * 1.6 + fbm(X, Y, 2, 2, 67) * 0.8; var fr = tz - fl(tz); if (fr < 0.12) col2 = rp[max(0, q - 2)]; else if (fr < 0.2) col2 = rp[min(n - 1, q + 1)]; }
  // 稜線高光：受光面緊鄰背光面處亮一格（只在山上）
  if (mtn > 0.4 && lit > 0.12 && i + 1 < LIT.length && LIT[i + 1] < -0.08 && (c === CL.rock || c === CL.snow_ice || fv === 6)) col2 = rp === SNOW ? SNOW[SNOW.length - 1] : (fv === 10 || fv === 1 || fv === 7) && hh(u >> 1, v, 61) > 0.35 ? ci(ACC[fv]) : rp[min(n - 1, q + 2)];
  return col2;
}
// 田：farm 群聚門檻（越低越多）；色塊三階（背光、平、受光）
var FARM = { 11: 0.5, 0: 0.56, 10: 0.55, 9: 0.6, 6: 0.64, 7: 0.62 };
var CROP = [R_(['#46382a', '#574733', '#6a573d']), R_(['#2a3b1c', '#344a22', '#40592a']), R_(['#574826', '#6a582e', '#806a38']), R_(['#22170f', '#2c1e14', '#38271a'])];   // 休耕、青苗、熟穗、新翻土
var BUND = ci('#1a140e'), FANG = { 11: 0.16, 0: -0.32, 10: 0.42, 9: -0.12, 6: 0.3, 7: 0.55 };
function farm(u, v, X, Y, s, fv, lit) {
  var thr = FARM[fv], cl = fbm(X, Y, 6, 2, 81); if (cl < thr) return -1;
  var ang = FANG[fv] || 0.2, ca = Math.cos(ang), sa = Math.sin(ang);   // 同一區的田向一致（角度若隨位置變，遠處會被放大成細條紋）
  var cw = (s >= 5 ? 15 : 7) / s, ch = cw * 0.6;
  var b = (-X * sa + Y * ca) / ch, pb = fl(b), a = (X * ca + Y * sa) / cw + hh(7, pb, 85) * 0.7, pa = fl(a);
  var t = hh(pa, pb, 87);
  if (t < 0.18 + max(0, thr + 0.06 - cl) * 5) return -1;                 // 群聚邊緣的地塊較稀，留空地
  var fa = (a - pa) * cw * s, fb = (b - pb) * ch * s, k = lit > 0.04 ? 2 : lit < -0.06 ? 0 : 1;
  if (s >= 4 && (fa < 1 || fb < 1)) return BUND;
  var ty = fv === 6 ? (t < 0.6 ? 0 : 3) : t < 0.36 ? 0 : t < 0.6 ? 1 : t < 0.8 ? 2 : 3;
  if (s >= 10 && ty !== 0 && (fl(fb) % 3) === 2) k = max(0, k - 1);         // 壟溝（地方頁才看得到）
  return CROP[ty][k];
}
function oasis(X, Y, s) {
  var cs = 9, ix = fl(X / cs), iy = fl(Y / cs); if (hh(ix, iy, 601) < 0.72) return 0;
  var cx = (ix + 0.25 + hh(ix, iy, 603) * 0.5) * cs, cy = (iy + 0.25 + hh(ix, iy, 604) * 0.5) * cs;
  var dx = X - cx, dy = (Y - cy) * 1.5, d = sqrt(dx * dx + dy * dy) + (fbm(X, Y, 0.6, 2, 605) - 0.5) * 0.35;
  var r = max(0.3 + hh(ix, iy, 606) * 0.35, 2.2 / s), ring = max(0.4, 3 / s);
  return d < r * 0.8 ? 2 : d < r ? 1 : d < r + ring ? 3 : 0;
}
var f0x = 0;
function coast(s) {
  var isW = function (k) { return k === CL.water || k === CL.void; };
  for (var v = 1; v < H - 1; v++) for (var u = 1; u < W - 1; u++) {
    var i = v * W + u, a = CLS[i];
    if (!isW(a)) {
      MAT = a;
      if (isW(CLS[i - W]) || isW(CLS[i - 1])) P(u, v, a === CL.snow_ice ? '#aea48f' : a === CL.desert ? '#93803f' : '#66615a');
      else if (isW(CLS[i + W]) || isW(CLS[i + 1])) P(u, v, '#0a0908');
    } else if (a === CL.water) {
      MAT = CL.water;
      var n4 = (!isW(CLS[i - W]) ? 1 : 0) + (!isW(CLS[i + W]) ? 1 : 0) + (!isW(CLS[i - 1]) ? 1 : 0) + (!isW(CLS[i + 1]) ? 1 : 0);
      if (n4) P(u, v, '#3f5866');
      else if (s > 1) {                                          // 第二圈：50% 網點的淺水
        var n8 = (!isW(CLS[i - 2 * W > 0 ? i - 2 * W : i]) ? 1 : 0) + (!isW(CLS[min(W * H - 1, i + 2 * W)]) ? 1 : 0) + (!isW(CLS[i - 2]) ? 1 : 0) + (!isW(CLS[i + 2]) ? 1 : 0);
        if (n8 && ((u + v) & 1)) P(u, v, '#2a3944');
      }
    }
  }
}

/* ---------- 細節精靈（小；光從左上） ---------- */
function canopy(x, y, r, pal) {           // 闊葉樹冠：圓、左上亮右下暗、右下落影
  var rr = r * r + r * 0.6, j, i;
  for (j = -r; j <= r; j++) for (i = -r; i <= r; i++) { if (i * i + j * j > rr) continue; P(x + i + 1, y + j + 1, '#060807'); }
  for (j = -r; j <= r; j++) for (i = -r; i <= r; i++) {
    var d = i * i + j * j; if (d > rr) continue;
    var k = i + j; P(x + i, y + j, k < -r * 0.7 ? pal[3] : k < 0 ? pal[2] : k <= r * 0.6 ? pal[1] : pal[0]);
  }
}
function conifer(x, y, h, pal) {          // 針葉：三角、左亮右暗、樹幹
  for (var j = 0; j < h; j++) { var w = fl(j * 0.55) + 0; for (var i = -w; i <= w; i++) P(x + i, y - h + j, i < 0 ? pal[2] : i === 0 ? pal[1] : pal[0]); P(x + w + 1, y - h + j + 1, '#060807'); }
  P(x, y, '#1f1610'); P(x + 1, y, '#060807');
}
// 枯樹：樹幹左亮右暗、兩三根斜枝、右下落影（在暗沼上也要看得到）
function snag(x, y, h) {
  for (var k = 0; k < h; k++) { P(x, y - k, '#4f4b45'); P(x + 1, y - k, '#1a1814'); }
  P(x - 1, y - h + 2, '#66615a'); P(x - 2, y - h + 1, '#66615a'); P(x + 2, y - h + 3, '#3d3a36'); P(x + 3, y - h + 2, '#3d3a36'); P(x, y - h, '#66615a'); P(x - 1, y - h + 4, '#4f4b45');
  P(x + 2, y + 1, '#0a0908'); P(x + 1, y + 1, '#0a0908'); P(x - 1, y + 1, '#0a0908');
}
var PAL_BROAD = R_(['#0b130d', '#1c2c1a', '#2a3d24', '#40562f']), PAL_BROAD2 = R_(['#0a100b', '#152318', '#1f3022', '#2d4430']);
var PAL_PINE = R_(['#0a120d', '#1a3326', '#2f5544']), PAL_SWAMPT = R_(['#0e160e', '#1c2415', '#2c3a1e', '#3f4a2a']), PAL_DEAD = R_(['#15120f', '#2a2720', '#3d3a36', '#4f4b45']);
var PAL_AUT = R_(['#1f1610', '#4a2416', '#7a4026', '#93803f']);
function details(pid, f, s, lv, FLV) {
  var u, v, i, X, Y;
  var ox = OX, oy = OY;
  f0x = f.x0;
  if (lv === 0) {
    // 大陸：林是暗綠斑塊上的亮點（2×2 樹團）；不放其他細節，保持乾淨
    MAT = CL.forest;
    for (v = 1; v < H - 1; v += 2) for (u = (v >> 1) & 1; u < W - 1; u += 2) { i = v * W + u; if (CLS[i] === CL.forest && hh(u + OX, v + OY, 87) > 0.5) { P(u, v, '#2a4a3c'); P(u + 1, v + 1, '#0a120d'); } }
    return;
  }
  /* 林：網格抖動放樹；密度＝林地平滑遮罩（林緣稀、林心密）× 林間空地雜訊；樹種依區域 */
  var gap = s < 3 ? 2 : s < 5 ? 3 : s < 9 ? 4 : s < 13 ? 5 : 6;
  var tr = s < 3 ? 1 : s < 5 ? 1 : s < 9 ? 2 : 3;
  var BLF = F.blur[CL.forest], BLS = F.blur[CL.swamp];
  for (v = -gap; v < H + gap; v += gap) for (u = -gap; u < W + gap; u += gap) {
    var gx = fl((u + ox) / gap), gy = fl((v + oy) / gap);
    var ju = gx * gap - ox + fl(hh(gx, gy, 91) * gap), jv = gy * gap - oy + fl(hh(gx, gy, 93) * gap);
    if (ju < 1 || jv < 2 || ju >= W - 1 || jv >= H - 1) continue;
    i = jv * W + ju; var cl = CLS[i]; if (cl === CL.water || cl === CL.void || cl === CL.rock || cl === CL.snow_ice || cl === CL.lava || cl === CL.desert) continue;
    X = f.x0 + (ju + 0.5) / s; Y = f.y0 + (jv + 0.5) / s; bw(X, Y);
    var dens = smp(BLF), fv = FLV[i];
    if (cl === CL.forest) dens = max(dens, 0.8);
    var clear = fbm(X, Y, 3.2, 2, 95); if (clear < 0.4) dens *= 0.15; else if (clear < 0.46) dens *= 0.55;
    var swampT = cl === CL.swamp || fv === 4 || fv === 7;
    if (swampT) dens = max(dens, smp(BLS) * (s >= 5 ? 0.45 : 0.22));
    if (cl !== CL.forest && s >= 5 && (cl === CL.plain || cl === CL.ash_waste) && fv !== 3 && fv !== 11) dens = max(dens, fv === 10 ? 0.06 : 0.032);   // 平地零星孤樹
    var pr = hh(gx, gy, 97);
    if (pr > dens * 1.05) continue;
    MAT = CL.forest;
    if (fv === 6) { conifer(ju, jv, tr * 2 + 2 + (pr < 0.3 ? 1 : 0), PAL_PINE); continue; }
    if (swampT) { if (s >= 5 && hh(gx, gy, 99) > 0.55) { MAT = CL.swamp; snag(ju, jv, rd(2 + s * 0.22)); } else canopy(ju, jv, max(1, tr - 1), PAL_SWAMPT); continue; }
    if (fv === 2 || fv === 5) { if (s >= 5) { MAT = CL.ash_waste; snag(ju, jv, rd(2 + s * 0.2)); } else canopy(ju, jv, 1, PAL_DEAD); continue; }
    var r0 = max(1, tr + (hh(gx, gy, 98) > 0.7 ? 1 : 0) - (dens < 0.4 ? 1 : 0));
    canopy(ju, jv, r0, (EL[i] > 4 || hh(gx, gy, 96) > 0.6) ? PAL_BROAD2 : PAL_BROAD);
    if (r0 >= 3) { P(ju, jv + r0 + 1, '#1f1610'); }
  }
  /* 區域特色（灰窯原全圖與地方頁） */
  if (s >= 2) groundDetails(f, s, FLV);
  if (s >= 5) features(f, s, FLV);
  /* 草叢與灌木（全圖、地方頁）：成叢出現（群聚雜訊），每叢是有明暗的小簇，不是單點 */
  if (s >= 5) for (v = 3; v < H - 2; v += 3) for (u = 2 + (v % 2); u < W - 3; u += 3) {
    i = v * W + u; var ck = CLS[i]; if (ck !== CL.plain && ck !== CL.ash_waste) continue;
    var Xt = f.x0 + (u + 0.5) / s, Yt = f.y0 + (v + 0.5) / s, cl0 = fbm(Xt, Yt, 2.2, 2, 251);
    if (cl0 < 0.64 || hh(u + ox, v + oy, 253) > (cl0 - 0.64) * 3) continue;
    MAT = ck; var fz0 = FLV[i];
    var tl = fz0 === 3 ? '#4a2b1d' : ck === CL.ash_waste ? '#39332a' : '#34481f', td = fz0 === 3 ? '#1a1814' : ck === CL.ash_waste ? '#15120f' : '#121c12';
    P(u, v, td); P(u - 1, v - 1, tl); P(u + 1, v - 1, td); P(u, v - 2, tl);
  }
  /* 平地碎石（地方頁） */
  if (s >= 8) for (v = 2; v < H - 2; v += 3) for (u = 2; u < W - 2; u += 3) {
    i = v * W + u; var hv = hh(u + ox, v + oy, 101); if (hv < 0.99) continue;
    var cc = CLS[i]; if (cc !== CL.ash_waste && cc !== CL.plain && cc !== CL.desert) continue;
    MAT = cc; P(u, v, '#66615a'); P(u + 1, v, '#3d3a36'); P(u, v + 1, '#2e2c29'); P(u + 1, v + 1, '#0a0908');
  }
}
// 一個點位附近：田畦、屋舍、煙（地方頁）；窯口、礦渣、墳丘、骨堆、水窪、蘆葦
function features(f, s, FLV) {
  var ox = OX, oy = OY, u, v, i, X, Y;
  var land = function (k) { return k === CL.plain || k === CL.ash_waste || k === CL.forest || k === CL.swamp; };
  /* 聚落周圍：田畦（依點位類型決定大小）、屋舍群、炊煙 */
  WO.PLIST.forEach(function (p) {
    if (!WO.visiblePoint(p)) return;
    var big = { '大城': 3.4, '城': 3, '鎮': 2.6, '村': 1.8, '聚落': 1.5, '驛站': 1.2, '據點': 0.9 }[p.type]; if (!big) return;
    var cu = (p.x - f.x0) * s, cv = (p.y - f.y0) * s, R1 = big * s, R0 = 0.55 * s;
    if (cu < -R1 || cv < -R1 || cu > W + R1 || cv > H + R1) return;
    var ang = hh(fl(p.x), fl(p.y), 301) * PI, ca = Math.cos(ang), sa = Math.sin(ang), cell = max(4, rd(s * 0.45));
    for (v = fl(cv - R1); v <= cv + R1; v++) for (u = fl(cu - R1); u <= cu + R1; u++) {
      if (u < 1 || v < 1 || u >= W - 1 || v >= H - 1) continue;
      var dx = u - cu, dy = v - cv, d = sqrt(dx * dx + dy * dy); if (d < R0 || d > R1 * (0.75 + 0.35 * hh(fl((u + OX) / 9), fl((v + OY) / 9), 303))) continue;
      i = v * W + u; var k = CLS[i]; if (!land(k) || k === CL.swamp || FLV[i] === 1 || FLV[i] === 2) continue;
      var a = dx * ca + dy * sa, b = -dx * sa + dy * ca, pa = fl(a / (cell * 1.6)), pb = fl(b / cell), hv = hh(pa + fl(p.x) * 13, pb + fl(p.y) * 7, 305);
      if (hv < 0.28) continue;                                                  // 空的地塊
      var fa = a - pa * cell * 1.6, fb = b - pb * cell;
      MAT = CL.plain;
      if (fa < 1 || fb < 1) { P(u, v, '#1f1610'); continue; }                   // 田埂
      var crop = hv < 0.55 ? ['#3b2a1c', '#2b1f16'] : hv < 0.8 ? ['#34481f', '#24331a'] : ['#634a30', '#4d3724'];
      P(u, v, (fl(b) % 2) ? crop[0] : crop[1]);                                 // 壟溝
    }
    // 屋舍（地方頁才畫）：點位周圍幾間小屋，點位本身由圖示蓋住
    if (s >= 10) {
      var nH = { '大城': 9, '城': 8, '鎮': 7, '村': 4, '聚落': 3, '驛站': 2, '據點': 2 }[p.type];
      for (var hI = 0; hI < nH; hI++) {
        var aa = hh(hI, fl(p.x * 7 + p.y), 307) * PI * 2, rr = (0.9 + hh(hI, fl(p.y * 5), 309) * 1.2) * s * 0.6;
        var hx = rd(cu + Math.cos(aa) * rr), hy = rd(cv + Math.sin(aa) * rr * 0.8);
        if (hx < 2 || hy < 4 || hx > W - 7 || hy > H - 4 || !land(CLS[hy * W + hx])) continue;
        MAT = M_FIXED; hut(hx, hy, hh(hI, 3, fl(p.x)) > 0.5);
      }
      var sx = rd(cu + s * 0.9), sy = rd(cv - s * 0.5);                         // 炊煙：細細一縷、往右上飄
      MAT = M_FIXED;
      for (var t = 0; t < 7; t++) { var px = sx + fl(t * 0.6 + Math.sin(t * 0.9) * 1.2), py = sy - t * 2; if (bay(px, py) < 0.6 - t * 0.06) { P(px, py, t < 3 ? '#8f8672' : '#66615a'); } }
    }
  });
  /* 各分區的點綴：用世界座標格點撒（跨頁一致） */
  var gap = s < 9 ? 7 : 9;
  for (v = 0; v < H + gap; v += gap) for (u = 0; u < W + gap; u += gap) {
    var gx = fl((u + ox) / gap), gy = fl((v + oy) / gap), hv = hh(gx, gy, 311);
    var ju = gx * gap - ox + fl(hh(gx, gy, 313) * gap), jv = gy * gap - oy + fl(hh(gx, gy, 315) * gap);
    if (ju < 3 || jv < 4 || ju >= W - 6 || jv >= H - 4) continue;
    i = jv * W + ju; var k = CLS[i], fv = FLV[i];
    if (k === CL.water || k === CL.void) continue;
    if (fv === 3) {                                       // 窯礦坡：窯口、礦渣堆
      if (hv > 0.95 && s >= 5) { MAT = M_FIXED; kiln(ju, jv, s >= 10); }
      else if (hv > 0.88) { MAT = CL.rock; slag(ju, jv, s >= 10 ? 3 : 2); }
    } else if (fv === 4) {                                // 腐沼塚地：墳丘、水窪、蘆葦
      if (WET[i] === 1) continue;
      if (hv > (s >= 10 ? 0.84 : 0.88)) { MAT = CL.plain; mound(ju, jv, s >= 10); }
      else if (hv > 0.8) { MAT = CL.swamp; puddle(ju, jv, s >= 10 ? 3 : 2); }
      else if (hv > 0.6) { MAT = CL.swamp; reeds(ju, jv); reeds(ju + 3, jv + 1); }
    } else if (fv === 5) {                                // 獸徑：骨堆
      if (hv > 0.88) { MAT = M_FIXED; bones(ju, jv, s >= 10); }
    } else if (fv === 7 && k === CL.swamp) {              // 瘴澤：蘆葦
      if (hv > 0.7) { MAT = CL.swamp; reeds(ju, jv); }
    } else if (fv === 6 && k === CL.snow_ice && s >= 5) { // 北山：冰裂
      if (hv > 0.85) { MAT = M_FIXED; P(ju, jv, '#ece4d2'); P(ju + 1, jv + 1, '#66747e'); P(ju + 2, jv + 1, '#66747e'); P(ju + 3, jv + 2, '#66747e'); }
    }
  }
  /* 獸徑：幾條彎曲的獸道（點線），從裂口往外散 */
  WO.PLIST.forEach(function (p) {
    if (p.block !== '灰窯原・獸徑裂口' || !WO.visiblePoint(p) || p.type === '裂口') return;
    var x = p.x, y = p.y; MAT = CL.plain;
    for (var t = 0; t < 70; t++) {
      var a = fbm(x, y, 3, 2, 321) * PI * 4, nx = x + Math.cos(a) * 0.12, ny = y + Math.sin(a) * 0.12;
      var uu = fl((nx - f.x0) * s), vv = fl((ny - f.y0) * s);
      if (uu > 1 && vv > 1 && uu < W - 1 && vv < H - 1 && (t & 1) && CLS[vv * W + uu] !== CL.water) P(uu, vv, '#634a30');
      x = nx; y = ny;
    }
  });
  /* 北山：凍湖（寒淵、冰部漁場） */
  ['BS-14', 'BS-25'].forEach(function (id) {
    var p = WO.POINTS[id]; if (!p) return;
    var cu = (p.x - f.x0) * s, cv = (p.y - f.y0) * s, rx = 2.2 * s, ry = 1.4 * s;
    if (cu < -rx || cv < -ry || cu > W + rx || cv > H + ry) return;
    MAT = CL.snow_ice;
    for (v = fl(cv - ry - 1); v <= cv + ry + 1; v++) for (u = fl(cu - rx - 1); u <= cu + rx + 1; u++) {
      if (u < 0 || v < 0 || u >= W || v >= H) continue;
      var X0 = f.x0 + (u + 0.5) / s, Y0 = f.y0 + (v + 0.5) / s, w = (fbm(X0, Y0, 1.2, 2, 331) - 0.5) * 0.5;
      var d = ((u - cu) / rx) * ((u - cu) / rx) + ((v - cv) / ry) * ((v - cv) / ry) + w; if (d > 1) continue;
      var cr = cracks(X0, Y0, 0.6, 333);
      P(u, v, d > 0.85 ? '#aea48f' : cr < 0.06 ? '#d8cfbd' : (u + OX + v + OY) % 7 === 0 ? '#8a979e' : '#66747e');
    }
  });
}
/* DEV-10c：平地與沼地的細節（灰窯原全圖、地方頁；倍率 ≥4）——乾河溝、碎石帶、大石、沼邊蘆葦、枯樹、磷火 */
function mulPx(i, k) { var di = i * 4; D[di] = min(255, rd(D[di] * k)); D[di + 1] = min(255, rd(D[di + 1] * k)); D[di + 2] = min(255, rd(D[di + 2] * k)); }
function groundDetails(f, s, FLV) {
  var N = W * H, G = new Float32Array(N), LN = new Uint8Array(N), u, v, i, X, Y, k;
  var ox = OX, oy = OY;
  var dry = function (k) { return k === CL.plain || k === CL.ash_waste || k === CL.desert; };
  /* 乾河溝：雜訊的零值等高線（1px 彎曲細線），只留一段一段；溝底暗、下緣再暗一格 */
  if (s >= 4) for (v = 0; v < H; v++) for (u = 0; u < W; u++) {
    i = v * W + u; k = CLS[i];
    if (!dry(k) || WET[i] || FLV[i] === 1 || MATB[i] === M_FIXED) { G[i] = 9; continue; }
    X = f.x0 + (u + 0.5) / s; Y = f.y0 + (v + 0.5) / s; G[i] = fbm(X * 0.8, Y, 3.2, 1, 85) - 0.5;
  }
  if (s >= 4) for (v = 1; v < H - 1; v++) for (u = 1; u < W - 1; u++) {
    i = v * W + u; var g = G[i], r = G[i + 1], d = G[i + W]; if (g === 9 || r === 9 || d === 9) continue;
    if ((g < 0) === (r < 0) && (g < 0) === (d < 0)) continue;
    X = f.x0 + (u + 0.5) / s; Y = f.y0 + (v + 0.5) / s; if (fbm(X, Y, 5, 2, 87) < 0.6) continue;
    LN[i] = 1;
  }
  for (i = W + 1; i < N - W - 1; i++) if (LN[i]) { mulPx(i, 0.55); if (!LN[i + W] && G[i + W] !== 9) mulPx(i + W, 0.8); }
  /* 碎石帶：細長的帶狀範圍裡撒小石（亮點＋右下暗點） */
  if (s >= 5) for (v = 1; v < H - 2; v++) for (u = 1; u < W - 2; u++) {
    i = v * W + u; k = CLS[i]; if (!dry(k) || WET[i] === 1 || MATB[i] === M_FIXED) continue;
    if (hh(u + ox, v + oy, 91) < 0.965) continue;
    X = f.x0 + (u + 0.5) / s; Y = f.y0 + (v + 0.5) / s; if (fbm(X, Y, 1.6, 2, 89) < 0.68) continue;
    MAT = k; P(u, v, k === CL.desert ? '#a08458' : '#7a705e'); P(u + 1, v + 1, '#14110e');
  }
  /* 大石、沼邊蘆葦、枯樹、磷火：世界座標格點（跨頁一致） */
  var gp = s >= 10 ? 12 : s >= 4 ? 10 : 8;
  for (v = 0; v < H + gp; v += gp) for (u = 0; u < W + gp; u += gp) {
    var gx = fl((u + ox) / gp), gy = fl((v + oy) / gp), hv = hh(gx, gy, 341);
    var ju = gx * gp - ox + fl(hh(gx, gy, 343) * gp), jv = gy * gp - oy + fl(hh(gx, gy, 345) * gp);
    if (ju < 4 || jv < 6 || ju >= W - 6 || jv >= H - 4) continue;
    i = jv * W + ju; k = CLS[i]; var fv = FLV[i];
    if (MATB[i] === M_FIXED) continue;
    if (k === CL.desert && WET[i] !== 1) { if (hv > 0.91) { MAT = CL.desert; mesa(ju, jv, s >= 6); } continue; }   // 風蝕岩
    if (s < 4) continue;
    var swampy = k === CL.swamp || fv === 4;
    if (swampy) {
      if (WET[i] === 1) { if (hv > 0.95 && (fv === 4 || fv === 7)) { MAT = M_FIXED; wisp(ju, jv, true); } continue; }
      if (hv > 0.96) { MAT = M_FIXED; wisp(ju, jv - 2, false); }
      else if (hv > 0.86) { MAT = CL.swamp; snag(ju, jv, rd(3 + s * 0.2)); }
    } else if (dry(k) && WET[i] !== 1 && hv > 0.955 && FLV[i] !== 1) { MAT = CL.rock; boulder(ju, jv, s >= 10); }
  }
  /* 沼邊蘆葦：水窪岸邊一叢一叢 */
  if (s >= 4) for (v = 3; v < H - 2; v += 2) for (u = 2 + (v & 2); u < W - 3; u += 3) {
    i = v * W + u; if (WET[i] === 1 || MATB[i] === M_FIXED) continue;
    if (!(WET[i + 2] === 1 || WET[i - 2] === 1 || WET[i + 2 * W] === 1 || WET[i - W] === 1)) continue;
    if (hh(u + ox, v + oy, 347) < 0.45) continue;
    MAT = CL.swamp; reeds(u, v);
  }
}
// 風蝕岩：平頂、層層的岩紋、左面受光右面背光、右下落影（沙漠）
var MSP = { t: '#d8b06a', T: '#b48a4a', m: '#8a5a30', s: '#6a4226', d: '#4a2c1a', x: '#140c08' };
function mesa(x, y, big) {
  if (big) S(x - 4, y - 5, ['.tTTT...', 'tttTTT..', 'msmmsdd.', 'mmmmsddd', 'msmmsddd', '.xxxxxxx'], MSP);
  else S(x - 2, y - 3, ['tTT.', 'mmsd', 'mmdd', '.xxx'], MSP);
}
// 大石：左上受光、右下落影
function boulder(x, y, big) {
  if (big) S(x - 2, y - 2, ['.lmm.', 'lmmmd', 'mmmdd', '.xxxx'], BP); else S(x - 1, y - 1, ['lm.', 'mmd', '.xx'], BP);
}
var BP = { l: '#8a8270', m: '#5a5448', d: '#2e2b26', x: '#0a0908' };
// 磷火：一點青白亮光＋十字微光（沼地上的小亮點）；在水上多一道倒影
function wisp(x, y, onWater) {
  P(x, y, '#effde0'); P(x - 1, y, '#7fd6a2'); P(x + 1, y, '#7fd6a2'); P(x, y - 1, '#7fd6a2'); P(x, y + 1, '#5fae86');
  P(x - 1, y - 1, '#2f6a52'); P(x + 1, y + 1, '#2f6a52'); P(x + 1, y - 1, '#24503f'); P(x - 1, y + 1, '#24503f'); P(x, y - 2, '#3f8a68');
  if (onWater) { P(x, y + 3, '#5fae86'); P(x, y + 4, '#2f6a52'); }
}
function hut(x, y, alt) { S(x, y - 3, alt ? ['.kk..', 'kBBk.', 'kWWWk', 'kWdWk'] : ['.kkk.', 'kbbbk', 'kWWWk', 'kWdWk'], IP); P(x + 5, y, '#060807'); }
function kiln(x, y, big) { S(x - 3, y - 4, big ? ['..kkk..', '.kWgGk.', 'kWggGGk', 'kgkkkGk', 'kgkokGk', 'kkkkkkk'] : ['.kkk.', 'kgGGk', 'kkokk', 'kkkkk'], IP); if (big) { P(x - 1, y - 6, '#66615a'); P(x, y - 8, '#4f4b45'); } }
function slag(x, y, r) { for (var j = 0; j <= r; j++) for (var i = -j; i <= j; i++) P(x + i, y - r + j, i < 0 ? '#3d3a36' : i === 0 ? '#2e2c29' : '#15120f'); P(x + r + 1, y, '#0a0908'); }
var MP = { k: '#0d0c0a', b: '#3b2a1c', B: '#634a30', n: '#1f1610' };   // 墳丘：暗土色，不搶眼
function mound(x, y, big) { S(x - 3, y - 2, big ? ['..kkk..', '.kBBbk.', 'kBbbbnk', 'kkkkkkk'] : ['.kkk.', 'kBbnk', 'kkkkk'], MP); if (big) { P(x + 2, y - 5, '#a59c88'); P(x + 2, y - 4, '#8f8672'); P(x + 2, y - 3, '#66615a'); P(x + 3, y - 4, '#0d0c0a'); P(x + 3, y - 3, '#0d0c0a'); } }
function puddle(x, y, r) { for (var j = -1; j <= 1; j++) for (var i = -r; i <= r; i++) { if (abs(j) === 1 && abs(i) === r) continue; P(x + i, y + j, j < 0 ? '#0b1118' : '#14202a'); } P(x - r + 1, y, '#3f5866'); P(x - r + 2, y, '#2a3944'); }
function reeds(x, y) { P(x, y, '#2c3a1e'); P(x, y - 1, '#3a4a22'); P(x, y - 2, '#5a6236'); P(x + 2, y, '#2c3a1e'); P(x + 2, y - 1, '#3a4a22'); P(x + 1, y + 1, '#0a100b'); }
function bones(x, y, big) { P(x, y, '#d8cfbd'); P(x + 2, y + 1, '#aea48f'); P(x + 1, y + 1, '#0d0c0a'); P(x - 1, y + 1, '#aea48f'); if (big) { P(x + 1, y - 1, '#f3ecdb'); P(x + 3, y, '#c6bfb1'); P(x + 4, y + 1, '#0d0c0a'); P(x - 2, y, '#8f8672'); } }

function rifts(f, s) {
  // 裂口：紅光由裡往外漸淡（網點越來越疏），中心一圈亮裂紋；全頁最亮、最戲劇化的地方
  WO.PLIST.forEach(function (p) {
    if (p.type !== '裂口' || !WO.visiblePoint(p)) return;
    var cu = (p.x - f.x0) * s, cv = (p.y - f.y0) * s, Rg = min(90, max(5, 4.2 * s)), Rc = min(40, max(4, 1.8 * s));
    if (cu < -Rg || cv < -Rg || cu > W + Rg || cv > H + Rg) return;
    for (var v = fl(cv - Rg); v <= cv + Rg; v++) for (var u = fl(cu - Rg); u <= cu + Rg; u++) {
      if (u < 0 || v < 0 || u >= W || v >= H) continue;
      var k = CLS[v * W + u]; if (k === CL.water || k === CL.void) continue;
      var dx = u - cu, dy = v - cv, d = sqrt(dx * dx + dy * dy), X = f.x0 + (u + 0.5) / s, Y = f.y0 + (v + 0.5) / s;
      var g = 1 - d / Rg; if (g <= 0) continue;
      g = g * g * (0.85 + 0.3 * fbm(X, Y, 1.5, 2, 341));
      MAT = M_FIXED;
      var dc = d / Rc;
      if (dc < 1) {
        var c = cracks(X, Y, s >= 6 ? 0.45 : 0.9, 171), t = 0.2 * (1 - dc) * (1 - dc) + 0.02;
        if (c < t * 0.3) { P(u, v, dc < 0.35 ? '#f4c552' : '#e0863a'); continue; }
        if (c < t * 0.65) { P(u, v, '#b5382c'); continue; }
        if (c < t) { P(u, v, '#6e2018'); continue; }
      }
      // DEV-10c：紅光改成三圈平塗混色（邊緣用細雜訊咬碎），不再用 Bayer 網點
      var gb = g + (vn((u + OX) / 2.2, (v + OY) / 2.2, 343) - 0.5) * 0.12;
      if (gb > 0.5) tint(v * W + u, '#b5382c', 0.5); else if (gb > 0.26) tint(v * W + u, '#8c2c22', 0.36); else if (gb > 0.1) tint(v * W + u, '#5e1f19', 0.26);
    }
  });
}
function mist(f, s, v0, v1) {
  if (v0 === undefined) { v0 = 0; v1 = H; }
  // 雲、紅霧、瘴氣、青霧：不用透明，改用 4×4 Bayer 網點「蓋一層紗」——密度越高網點越密，外緣只剩稀疏網點，自然化開。
  // 瘴氣、紅霧、青霧最多蓋 50%（永遠透得到地面）；北山的雲雲芯才實心，雲芯上緣受光、下緣背光。
  var Fl = F.flav, oc = 3 + (s > 3 ? 1 : 0);
  var KIND = [
    { T: 0.63, cov: 0.62, c1: '#c0604a', c3: '#e2906e', solid: false, per: 7 },    // 0 崑崙丘紅霧
    { T: 0.66, cov: 0.9, c1: '#7d8b94', c3: '#b4c0c6', solid: true, per: 9 },      // 1 北山雲
    { T: 0.655, cov: 0.5, c1: '#76864a', c3: '#98a862', solid: false, per: 5 },    // 2 瘴氣
    { T: 0.67, cov: 0.4, c1: '#7c8a80', c3: '#a6b4a8', solid: false, per: 4 },     // 3 青霧（淡）
  ];
  for (var v = v0; v < v1; v++) for (var u = 0; u < W; u++) {
    var X = f.x0 + (u + 0.5) / s, Y = f.y0 + (v + 0.5) / s; bw(X, Y);
    var wk = smp(Fl.kl), wb = smp(Fl.bs), wz = smp(Fl.zz) * (s >= 2 ? 1 : 0), wy = smp(Fl.yj) * (s >= 5 ? 1 : 0);
    if (wk < 0.3 && wb < 0.3 && wz < 0.3 && wy < 0.3) continue;
    var kind = wk >= 0.3 ? 0 : wb >= 0.3 ? 1 : wz >= 0.3 ? 2 : 3, K = KIND[kind];
    // DEV-10c：不再用 Bayer 網點（會看出棋盤格）。霧改成「兩層平塗的紗」：橫向拉長的雜訊＝成條的霧帶，
    // 邊緣再用螢幕尺度的細雜訊咬碎；薄紗＝地面色往霧色混 K.cov×45%，濃紗＝混 K.cov×80%，濃紗上緣受光亮一線。
    var m = fbm(X * 0.6 + 40, Y * 1.8, K.per, oc, 121 + kind) - (kind === 1 ? 0.01 : 0);
    var brk = (vn((u + OX) / 2.3, (v + OY) / 1.2, 401 + kind) - 0.5) * 0.06 + (vn((u + OX) / 6, (v + OY) / 2.5, 403 + kind) - 0.5) * 0.05;
    var a = (m + brk - (K.T - 0.05)) / 0.12; if (a <= 0.22) continue; if (a > 1) a = 1;
    a *= smoothstep(0.3, 0.6, kind === 0 ? wk : kind === 1 ? wb : kind === 2 ? wz : wy); if (a <= 0.22) continue;   // 霧區邊緣淡出，不切成直邊
    if (kind !== 1) { var sb = vn(X * 0.22 * s / 4 + 9, Y * 1.5 * s / 4, 131 + kind) + brk; a *= smoothstep(0.42, 0.62, sb); if (a <= 0.22) continue; }   // 成條的霧帶（細長、有斷口）
    MAT = M_FIXED;
    if (K.solid && a > 0.75) {                      // 雲芯：實心＋明暗
      var mu = fbm((X - 0.6) * 0.6 + 40, (Y - 0.6) * 1.8, K.per, oc, 121 + kind);
      P(u, v, mu < m - 0.008 ? '#9aa4aa' : mu > m + 0.008 ? '#38434c' : K.c1);
      continue;
    }
    var dense = a > 0.62, top = false;
    if (dense && v > 0) { var Ya = f.y0 + (v - 0.5) / s; var ma = fbm(X * 0.6 + 40, Ya * 1.8, K.per, oc, 121 + kind) + (vn((u + OX) / 2.3, (v + OY - 1) / 1.2, 401 + kind) - 0.5) * 0.06 + (vn((u + OX) / 6, (v + OY - 1) / 2.5, 403 + kind) - 0.5) * 0.05; top = (ma - (K.T - 0.05)) / 0.12 <= 0.62; }
    tint(v * W + u, top ? K.c3 : K.c1, K.cov * (dense ? 0.8 : 0.45));
  }
}
// 平塗混色（一整片同一個比例＝不是漸層）：把一格往指定色混 a
function tint(i, c, a) {
  c = ci(c); var di = i * 4;
  D[di] = rd(D[di] + ((c >> 16 & 255) - D[di]) * a); D[di + 1] = rd(D[di + 1] + ((c >> 8 & 255) - D[di + 1]) * a); D[di + 2] = rd(D[di + 2] + ((c & 255) - D[di + 2]) * a); MATB[i] = M_FIXED;
}
// 河：寬度隨流程變化（下游較寬）、兩岸暗邊、受光側一道亮紋；與道路交會處架橋
var BRIDGES = null;
function bridgeList() {
  if (BRIDGES) return BRIDGES;
  BRIDGES = [];
  var segs = function (pts) { var o = []; for (var i = 0; i < pts.length - 1; i++) o.push([pts[i], pts[i + 1]]); return o; };
  var RV = WD.rivers.map(function (rv) { return segs(chaikin(pairs(rv.p), 3)); });
  WD.roads.forEach(function (r) {
    var rs = segs(chaikin(pairs(r.p), 2));
    RV.forEach(function (rv) {
      rs.forEach(function (a) { rv.forEach(function (b) {
        var p = a[0], q = a[1], r0 = b[0], s0 = b[1], d1x = q[0] - p[0], d1y = q[1] - p[1], d2x = s0[0] - r0[0], d2y = s0[1] - r0[1], den = d1x * d2y - d1y * d2x;
        if (abs(den) < 1e-9) return;
        var t = ((r0[0] - p[0]) * d2y - (r0[1] - p[1]) * d2x) / den, w = ((r0[0] - p[0]) * d1y - (r0[1] - p[1]) * d1x) / den;
        if (t >= 0 && t <= 1 && w >= 0 && w <= 1) { var L = sqrt(d1x * d1x + d1y * d1y) || 1; BRIDGES.push({ x: p[0] + d1x * t, y: p[1] + d1y * t, dx: d1x / L, dy: d1y / L, main: r.k === '官道' }); }
      }); });
    });
  });
  return BRIDGES;
}
function rivers(f, s, lv, se) {
  var winter = se === 3;
  WD.rivers.forEach(function (rv) {
    if (rv.z === 'Z1' && lv === 0) return;
    if (!nearBox(rv.p, f, s, 4)) return;                 // DEV-MAP2：瓦片碰不到的河不算（省時）
    var pts = chaikin(pairs(rv.p), 3), main = rv.name === '黑水';
    var w0 = lv === 0 ? 1 : main ? max(2, 0.36 * s) : s >= 5 ? max(2, 0.17 * s) : max(1, 0.17 * s);
    var smp2 = walk(pts, 0.3 / s), total = smp2.length ? smp2[smp2.length - 1][2] : 1;
    var amp = lv === 0 ? 0 : 0.7;
    var col = winter ? '#48545e' : '#1c2a35', mid = winter ? '#66747e' : '#2a3944', hi = winter ? '#8a979e' : '#3f5866', bank = '#0a0908', sand = '#4d3724';
    var path = smp2.map(function (q) {
      var off = amp ? (fbm(q[2], 3.3, 2.5, 3, 131) - 0.5) * amp * 2 + (s >= 6 ? (fbm(q[2] * 4, 7.7, 1, 2, 133) - 0.5) * 0.25 : 0) : 0;
      var wd = w0 * (0.75 + 0.45 * (q[2] / total) + (lv ? (fbm(q[2], 9.1, 6, 2, 135) - 0.5) * 0.5 : 0));
      return [(q[0] + q[3] * off - f.x0) * s, (q[1] + q[4] * off - f.y0) * s, wd];
    });
    if (lv === 0 || w0 < 1.6) {
      pixPath(path.map(function (p) { return [p[0], p[1], 0]; })).forEach(function (p) { if (p[0] >= 0 && p[1] >= 0 && p[0] < W && p[1] < H) { var k = CLS[p[1] * W + p[0]]; if (k !== CL.water) P(p[0], p[1], lv === 0 ? '#2a3944' : mid); } });
      return;
    }
    var pass = function (grow, fn) {
      path.forEach(function (p) {
        var r = p[2] / 2 + grow; if (p[0] < -r - 2 || p[1] < -r - 2 || p[0] > W + r + 2 || p[1] > H + r + 2) return;
        for (var j = fl(-r - 1); j <= r + 1; j++) for (var i = fl(-r - 1); i <= r + 1; i++) { var d = sqrt(i * i + j * j); if (d <= r) fn(fl(p[0] + i), fl(p[1] + j), i, j, r); }
      });
    };
    pass(1.2, function (x, y, i, j) { if (x < 0 || y < 0 || x >= W || y >= H) return; var k = CLS[y * W + x]; if (k === CL.water) return; P(x, y, (i + j < 0 && s >= 5 && ((x + y) & 1)) ? sand : bank); });
    pass(0, function (x, y, i, j, r) { if (x < 0 || y < 0 || x >= W || y >= H) return; P(x, y, (i + j < -r * 0.9) ? hi : (i + j < -r * 0.2) ? mid : col); });
  });
}
// 橋：道路過河處（板面順著路、兩側欄杆、右下落影）；畫在道路之後，蓋過路面
function bridges(f, s) {
  bridgeList().forEach(function (b) {
    var cu = (b.x - f.x0) * s, cv = (b.y - f.y0) * s; if (cu < -8 || cv < -8 || cu > W + 8 || cv > H + 8) return;
    var L = max(4, rd((b.main ? 0.7 : 0.5) * s)), wd = s >= 8 ? 2 : 1, nx = -b.dy, ny = b.dx;
    for (var t = -L; t <= L; t++) for (var k = -wd - 1; k <= wd + 1; k++) {
      var x = fl(cu + b.dx * t + nx * k), y = fl(cv + b.dy * t + ny * k);
      if (abs(k) === wd + 1) P(x, y, abs(t) % 3 === 0 ? '#2b1f16' : '#4d3724'); else P(x, y, (t & 1) ? '#7d6040' : '#634a30');
    }
    for (var t2 = -L; t2 <= L; t2++) P(fl(cu + b.dx * t2 + nx * (wd + 2)) + 1, fl(cv + b.dy * t2 + ny * (wd + 2)) + 1, '#0a0908');
  });
}
// 道路：官道＝實線（地方層 2px、淡石色，兩側墨邊）；驛路＝細點線、較暗。都先轉成乾淨的像素路徑再畫
function roads(f, s, lv) {
  var big = s >= 5;
  var mask = new Uint8Array(W * H), LINES = [];
  WD.roads.forEach(function (r) {
    var main = r.k === '官道', pts = chaikin(pairs(r.p), 3);
    var wl = walk(pts, 0.25 / s).map(function (q) {
      var wob = s >= 8 ? (fbm(q[2], 5.5, 1.5, 2, 141) - 0.5) * 0.3 : 0;
      return [(q[0] + q[3] * wob - f.x0) * s, (q[1] + q[4] * wob - f.y0) * s, q[2]];
    });
    LINES.push([main, pixPath(wl)]);
  });
  var inside = function (x, y) { return x >= 0 && y >= 0 && x < W && y < H; };
  var sea = function (x, y) { var k = CLS[y * W + x]; return k === CL.water || k === CL.void; };
  // 先畫驛路（被官道壓在下面）
  LINES.forEach(function (L) {
    if (L[0]) return;
    var pp = L[1];
    pp.forEach(function (p, k) {
      var x = p[0], y = p[1]; if (!inside(x, y) || sea(x, y)) return;
      // DEV-10c：地方頁的驛路畫成土路——兩道車轍（暗）夾一條被踩亮的路心，偶爾斷開
      if (s >= 10) {
        var a = pp[max(0, k - 2)], b = pp[min(pp.length - 1, k + 2)], hz = abs(b[0] - a[0]) >= abs(b[1] - a[1]);
        if ((k % 11) === 10) return;
        var ox2 = hz ? 0 : 1, oy2 = hz ? 1 : 0;
        if (inside(x - ox2, y - oy2) && !sea(x - ox2, y - oy2)) P(x - ox2, y - oy2, '#241a12');
        if (inside(x + ox2, y + oy2) && !sea(x + ox2, y + oy2)) P(x + ox2, y + oy2, '#241a12');
        P(x, y, (k % 3) ? '#7b6a4c' : '#5e5038');
        return;
      }
      if ((k % (big ? 5 : 4)) >= (big ? 3 : 2)) return;
      P(x + 1, y + 1, INK); P(x, y, big ? '#8f8672' : '#7b735f');
    });
  });
  LINES.forEach(function (L) {
    if (!L[0]) return;
    L[1].forEach(function (p) {
      var x = p[0], y = p[1]; if (!inside(x, y) || sea(x, y)) return;
      mask[y * W + x] = 1; if (big) { if (x + 1 < W) mask[y * W + x + 1] = 1; if (y + 1 < H) mask[(y + 1) * W + x] = 1; if (x + 1 < W && y + 1 < H) mask[(y + 1) * W + x + 1] = 1; }
    });
  });
  for (var y = 1; y < H - 1; y++) for (var x = 1; x < W - 1; x++) {
    var i = y * W + x;
    if (mask[i]) { P(x, y, big ? ((!mask[i - W] || !mask[i - 1]) ? '#c6bfb1' : '#a59c88') : '#a59c88'); continue; }
    if (mask[i - W] || mask[i - 1] || mask[i - W - 1]) P(x, y, INK);                       // 右下墨邊（落影）
    else if (big && (mask[i + W] || mask[i + 1])) P(x, y, '#2b271f');                      // 左上暗邊
  }
}
function territory(f, s, lv) {
  var cols = WD.territoryColors, M = new Uint8Array(W * H), u, v, i, X, Y;
  if (lv === 0) { var T = F.ter; for (i = 0; i < W * H; i++) M[i] = T[i]; }
  else for (v = 0; v < H; v++) for (u = 0; u < W; u++) {
    X = f.x0 + (u + 0.5) / s; Y = f.y0 + (v + 0.5) / s; bw(X, Y);
    var best = 0, bv = 0.5 - (fbm(X, Y, 1.8, 3, 151) - 0.5) * 0.3;
    for (var k = 1; k <= 6; k++) { var w = smp(F.terB[k]); if (w > bv) { bv = w; best = k; } }
    M[v * W + u] = best;
  }
  var land = function (k) { return k !== CL.water && k !== CL.void; };
  for (v = 1; v < H - 1; v++) for (u = 1; u < W - 1; u++) {
    i = v * W + u; var t = M[i]; if (!t || !land(CLS[i])) continue;
    var nb = [i - 1, i + 1, i - W, i + W], border = false;
    for (var q = 0; q < 4; q++) { var j = nb[q]; if (M[j] !== t && land(CLS[j])) { border = true; break; } }
    if (!border) continue;
    if (((u + v) >> 1) & 1) continue;                                  // 2 實 2 空
    P(u + 1, v + 1, INK); P(u, v, cols[t - 1]);
  }
}
function z0Marks() {
  WD.markers.forEach(function (m) {
    if (m.kind === 'rift') { for (var j = -1; j <= 1; j++) for (var i = -1; i <= 1; i++) P(m.x + i, m.y + j, INK); P(m.x, m.y, '#f4c552'); P(m.x - 1, m.y, '#e07a2a'); P(m.x + 1, m.y, '#b5382c'); P(m.x, m.y - 1, '#e07a2a'); }
    else if (m.kind === 'city15' || m.kind === 'city9') S(m.x, m.y, SP[m.kind === 'city15' ? 'city15' : 'town9'], IP);
    else if (m.kind === 'seal') seal(m.x + 4, m.y + 4, m.color, false);
    else if (m.kind === 'outer_ring_event') S(m.x, m.y, SP.gate7z0, IP);
  });
}
function icons(pid, lv) {
  layout(pid).forEach(function (o) {
    if (o.game) return;
    if (o.sp === 'seal') { seal(o.x + 4, o.y + 4, SEAL_COLOR[o.id] || '#c9a24a', lv === 2); return; }
    S(o.x, o.y, SP[o.sp], IP);
  });
}
// 框：外緣墨色、內一道舊金細線、四角回紋；右上角一個小羅盤（北＝朱紅針）
var COMPASS = ['......k......', '.....krk.....', '.....kRk.....', '....kkrkk....', '.k..kWrWk..k.', 'kgkkkWkWkkkgk', '.kgWWkykWWgk.', 'kgkkkWkWkkkgk', '.k..kWgWk..k.', '....kkgkk....', '.....kgk.....', '.....kGk.....', '......k......'];
function frameDeco(lv) {
  var gold = '#736d64', dk = '#0a0908';
  for (var v = 0; v < H; v++) for (var u = 0; u < W; u++) {
    var d = min(u, v, W - 1 - u, H - 1 - v); if (d > 3) continue;
    if (d <= 1) P(u, v, dk); else if (d === 2) P(u, v, gold); else if (bay(u, v) < 0.5) P(u, v, dk);
  }
  var corner = ['kkkkkkk', 'kgggggk', 'kgkkkgk', 'kgkgggk', 'kgkkkkk', 'kgk....', 'kkk....'];
  var flip = function (rows, fx, fy) { var r = rows.slice(); if (fy) r.reverse(); return fx ? r.map(function (s) { return s.split('').reverse().join(''); }) : r; };
  S(1, 1, corner, IP); S(W - 8, 1, flip(corner, 1, 0), IP); S(1, H - 8, flip(corner, 0, 1), IP); S(W - 8, H - 8, flip(corner, 1, 1), IP);
  // DEV-10c：羅盤底下墊一塊圓形暗底（雪地、沙地這些亮底上也看得清），外圈一道舊金細環
  var ccx = W - 15, ccy = 28;
  for (var j = -9; j <= 9; j++) for (var i = -9; i <= 9; i++) { var dd = i * i + j * j; if (dd <= 72) tint((ccy + j) * W + ccx + i, '#0a0908', 0.6); else if (dd <= 90 && (i + j) < 0) P(ccx + i, ccy + j, '#4a4540'); else if (dd <= 90) P(ccx + i, ccy + j, '#0a0908'); }
  S(W - 21, 22, COMPASS, IP);
}

/* ================= DEV-MAP2：瓦片（一張連續縮放的地圖） =================
 * 整個大陸分成幾個離散倍率（TIERS，原生的 1×–16×；顯示時再放大 2 倍），每個倍率切成 168×168 的瓦片，
 * 第一次看到才畫、畫完快取（最久沒用的先丟，上限 TMAX 張）。中間的縮放由介面用 CSS 補間，停下來才換成該倍率的清晰瓦片。
 * 畫一塊瓦片要幾十到一百多毫秒，所以拆成很多小步（stepJob），用訊息迴圈一小片一小片跑：
 * 平常一片最多約 20ms、使用者正在拖曳或縮放時一片約 6ms，畫面不會出現長幀。 */
var TILE = 168, APRON = 12;   // 核心 168（12 的倍數：網點與撒點的格距 2、3、4 都對齊）；四周多畫 12 格再切掉，接縫上的打光與小樹才接得起來
var TIERS = [1, 1.5, 2, 3, 4, 6, 8, 12, 16];
var TMAX = 180;               // 瓦片快取上限（張）；一張 168×168×4 ≈ 110KB，上限約 20MB
var TC = new Map(), JOBS = new Map(), TQ = [], TCB = null, TBUSY = false, TPIN = {}, TPOST = false;
var TST = { rendered: 0, evicted: 0, maxStep: 0, maxSlice: 0, ms: 0 };
function tierLv(s) { return s === 1 ? 0 : s < 5 ? 1 : s < 10 ? 1.5 : 2; }
function tkey(s, tx, ty, se) { return s + '/' + tx + '/' + ty + '/' + (se | 0); }
function tilesAcross(s) { return [Math.ceil(398 * s / TILE), Math.ceil(280 * s / TILE)]; }
function tileJob(s, tx, ty, se) {
  var B = TILE + APRON * 2, J = makeJob({ x0: (tx * TILE - APRON) / s, y0: (ty * TILE - APRON) / s, s: s }, tierLv(s), se, B, B, { tile: true });
  J.OX = tx * TILE - APRON; J.OY = ty * TILE - APRON; J.key = tkey(s, tx, ty, se); J.ts = [s, tx, ty, se | 0];
  return J;
}
function tileFinish(J) {
  var cv = document.createElement('canvas'); cv.width = TILE; cv.height = TILE;
  cv.getContext('2d').putImageData(new ImageData(J.D, J.W, J.H), -APRON, -APRON, APRON, APRON, TILE, TILE);
  cv.className = 'wtile';
  TC.set(J.key, { cv: cv, s: J.ts[0], tx: J.ts[1], ty: J.ts[2], se: J.ts[3], t: now() });
  TST.rendered++; TST.ms += J.ms;
  if (TC.size > TMAX) {                                     // 丟掉最久沒用、而且現在沒在畫面上的
    var arr = []; TC.forEach(function (o, k) { if (!TPIN[k]) arr.push([o.t, k]); });
    arr.sort(function (a, b) { return a[0] - b[0]; });
    for (var i = 0; i < arr.length && TC.size > TMAX; i++) { var o = TC.get(arr[i][1]); if (o.cv.parentNode) o.cv.parentNode.removeChild(o.cv); TC.delete(arr[i][1]); TST.evicted++; }
  }
  return cv;
}
function tileGet(s, tx, ty, se) { var o = TC.get(tkey(s, tx, ty, se)); if (o) o.t = now(); return o ? o.cv : null; }
// 介面告訴這裡「現在想要哪些瓦片」（依優先序；已快取的會略過）。pin＝畫面上看得到的（不會被丟掉）
function tileWant(list, cb, pin) {
  TQ = list.filter(function (a) { return !TC.has(tkey(a[0], a[1], a[2], a[3])); });
  TCB = cb || TCB; TPIN = {};
  (pin || list).forEach(function (a) { TPIN[tkey(a[0], a[1], a[2], a[3])] = 1; });
  // 做到一半的工作：不在新清單裡的先擱著（最多留 4 個，之後再看到可以接著畫）
  if (JOBS.size > 4) { var keep = {}; TQ.slice(0, 8).forEach(function (a) { keep[tkey(a[0], a[1], a[2], a[3])] = 1; }); JOBS.forEach(function (J, k) { if (!keep[k] && JOBS.size > 4) JOBS.delete(k); }); }
  kick();
}
function tileBusy(b) { TBUSY = !!b; }
var MC = typeof MessageChannel !== 'undefined' ? new MessageChannel() : null;
function kick() { if (TPOST || !TQ.length) return; TPOST = true; if (MC) MC.port2.postMessage(0); else setTimeout(slice, 0); }
if (MC) MC.port1.onmessage = function () { slice(); };
function slice() {
  TPOST = false;
  var t0 = now(), budget = TBUSY ? 6 : 16, last = 0;
  try {
    while (TQ.length && now() - t0 + last * 0.8 < budget) {   // 下一步大概要多久（看上一步）也算進去，一片才不會超時太多
      var a = TQ[0], k = tkey(a[0], a[1], a[2], a[3]);
      if (TC.has(k)) { TQ.shift(); continue; }
      var J = JOBS.get(k); if (!J) { J = tileJob(a[0], a[1], a[2], a[3]); JOBS.set(k, J); }
      var ts = now(), k0 = J.k, done = stepJob(J), dt = now() - ts; last = dt; if (dt > TST.maxStep) { TST.maxStep = dt; TST.maxAt = k0 + '/' + J.steps.length + '@' + J.ts[0]; }
      if (done) { JOBS.delete(k); TQ.shift(); var cv = tileFinish(J); if (TCB) TCB(a, cv); }
    }
  } catch (e) { TQ.shift(); if (typeof console !== 'undefined') console.warn('地圖瓦片繪製失敗', e); }
  var dt2 = now() - t0; if (dt2 > TST.maxSlice) TST.maxSlice = dt2;
  kick();
}
// 閒置時先畫好（例如城裡時先把「打開地圖的預設視野」畫起來）；只在沒有正事時跑，一步一個閒置回呼
var PRE = [];
function tilePrewarm(list) { PRE = list.slice(); idle(preStep); }
function preStep(dl) {
  try {
    while (PRE.length && !TQ.length && dl && dl.timeRemaining() > 9) {
      var a = PRE[0], k = tkey(a[0], a[1], a[2], a[3]);
      if (TC.has(k)) { PRE.shift(); continue; }
      var J = JOBS.get(k); if (!J) { J = tileJob(a[0], a[1], a[2], a[3]); JOBS.set(k, J); }
      if (stepJob(J)) { JOBS.delete(k); PRE.shift(); tileFinish(J); }
    }
  } catch (e) { PRE.shift(); }
  if (PRE.length) idle(preStep);
}

// 一條折線（扁平座標陣列）的外框有沒有碰到這個緩衝（pad＝原生 px）
function nearBox(flat, f, s, pad) {
  var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (var i = 0; i < flat.length; i += 2) { if (flat[i] < x0) x0 = flat[i]; if (flat[i] > x1) x1 = flat[i]; if (flat[i + 1] < y0) y0 = flat[i + 1]; if (flat[i + 1] > y1) y1 = flat[i + 1]; }
  return !(x1 + pad < f.x0 || y1 + pad < f.y0 || x0 - pad > f.x0 + W / s || y0 - pad > f.y0 + H / s);
}
// 瓦片上的道路：只畫極淡的一層點線（拉近才看得到）。能走的路由介面層另外畫
function roadsFaint(f, s) {
  var gap = s >= 8 ? 4 : 3, a = s >= 8 ? 0.3 : 0.22;
  WD.roads.forEach(function (r) {
    if (!nearBox(r.p, f, s, 2)) return;
    var pts = chaikin(pairs(r.p), 3);
    var pp = pixPath(walk(pts, 0.25 / s).map(function (q) { return [(q[0] - f.x0) * s, (q[1] - f.y0) * s, q[2]]; }));
    for (var k = 0; k < pp.length; k += gap) {
      var x = pp[k][0], y = pp[k][1]; if (x < 0 || y < 0 || x >= W || y >= H) continue;
      var c = CLS[y * W + x]; if (c === CL.water || c === CL.void) continue;
      tint(y * W + x, '#cfc4a8', a);
    }
  });
}
// 尚未開放的地方：降飽和、壓暗、偏一點冷灰（像隔著一層薄霧）；交界用 4×4 網點咬一條窄帶，開放區一眼分得出來
function dimClosed(f, s, v0, v1) {
  var OB = F.openB;
  for (var v = v0; v < v1; v++) for (var u = 0; u < W; u++) {
    var X = f.x0 + (u + 0.5) / s, Y = f.y0 + (v + 0.5) / s; bw(X, Y);
    var o = smp(OB); if (o > 0.75) continue;
    o += (fbm(X, Y, 1.6, 2, 503) - 0.5) * 0.22;
    if (o > 0.53) continue;
    var di = (v * W + u) * 4, r = D[di], g = D[di + 1], b = D[di + 2], l = r * 0.3 + g * 0.59 + b * 0.11;
    if (o > 0.47 && bay(u + OX, v + OY) < (o - 0.47) / 0.06) { D[di] = r * 0.82; D[di + 1] = g * 0.82; D[di + 2] = b * 0.82; continue; }   // 交界：網點的半暗
    var k = l * 0.52 > 66 ? (66 + (l * 0.52 - 66) * 0.25) / l : 0.52;   // 亮的地方（雪、沙）多壓一點，未開放區整片不會比開放區亮
    D[di] = (l + (r - l) * 0.3) * k; D[di + 1] = (l + (g - l) * 0.3) * k * 1.03; D[di + 2] = (l + (b - l) * 0.3) * k * 1.16 + 3;
  }
}

/* ================= 快取與 CSS ================= */
var CACHE = {}, STYLE = null, STATS = {};
function cssId(pid, season) { return 'wm_' + pid.replace(/[^A-Za-z0-9]/g, '_') + '_' + (season | 0); }
function ensure(pid, season) {
  season = season | 0;
  var id = cssId(pid, season);
  if (CACHE[id]) return 'sc-' + id;
  if (!WO.PAGES[pid]) return '';
  var r = render(pid, season);
  if (!STYLE) { STYLE = document.createElement('style'); STYLE.id = 'shl-scenes-world'; (document.head || document.documentElement).appendChild(STYLE); }
  STYLE.appendChild(document.createTextNode('.sc-' + id + '{background-image:url(' + r.url + ');background-size:100% 100%;image-rendering:pixelated}\n'));
  CACHE[id] = true; STATS[id] = rd(r.ms);
  return 'sc-' + id;
}
// 圖例用的小圖（把一個圖示精靈畫成 data URL，介面以 2× pixelated 顯示）
var SURL = {};
function spriteUrl(id) {
  if (SURL[id]) return SURL[id];
  var sz = spriteSize(id), cv = document.createElement('canvas'); cv.width = sz[0]; cv.height = sz[1];
  var g = cv.getContext('2d'), rows = SP[id];
  for (var j = 0; j < rows.length; j++) for (var i = 0; i < rows[j].length; i++) { var c = IP[rows[j][i]]; if (c) { g.fillStyle = c; g.fillRect(i, j, 1, 1); } }
  return (SURL[id] = cv.toDataURL('image/png'));
}
// 只預算 Z0 欄位、一步一個閒置回呼（每步幾毫秒，不造成長幀）；頁面本身等第一次看到才畫
var idle = window.requestIdleCallback || function (fn) { return setTimeout(function () { fn({ timeRemaining: function () { return 8; } }); }, 50); };
function warm(dl) { try { while (fieldStep()) { if (!dl || dl.timeRemaining() < 12) { idle(warm); return; } } } catch (e) { /* 預算失敗不影響遊戲，畫圖時會再算 */ } }
idle(warm);

window.SHL_WORLDMAP = {
  // DEV-MAP2 瓦片
  TILE: TILE, TIERS: TIERS, TMAX: TMAX, tilesAcross: tilesAcross, tileGet: tileGet, tileWant: tileWant, tileBusy: tileBusy, tilePrewarm: tilePrewarm,
  tileStats: function () { return { cached: TC.size, max: TMAX, rendered: TST.rendered, evicted: TST.evicted, maxStep: rd(TST.maxStep * 10) / 10, maxSlice: rd(TST.maxSlice * 10) / 10, maxAt: TST.maxAt, avgMs: TST.rendered ? rd(TST.ms / TST.rendered) : 0, queue: TQ.length, fields: !!F }; },
  tileKeys: function () { return Array.from(TC.keys()); },
  // 除錯：畫任意一塊（左上角＝該倍率的世界像素 gx, gy），回傳 RGBA；用來檢查瓦片接縫
  _rect: function (s, gx, gy, w, h, se) { var J = makeJob({ x0: gx / s, y0: gy / s, s: s }, tierLv(s), se, w, h, { tile: true }); J.OX = gx; J.OY = gy; while (!stepJob(J)) { /* 一次畫完 */ } return J.D; },
  // 舊的整頁 API（介面不再用）
  ensure: ensure, layout: layout, spriteSize: spriteSize, spriteUrl: spriteUrl, KIND: KIND, stats: function () { var o = {}; for (var k in STATS) o[k] = STATS[k]; if (F) o.fields = rd(F.ms); return o; }, cached: function () { return Object.keys(CACHE); } };

/* ---------- 擴充場景登錄表 ---------- */
var base = window.SHL_SCENES || {}, own = Object.prototype.hasOwnProperty, out = {}, key;
for (key in base) if (own.call(base, key)) out[key] = base[key];
var WIDS = Object.keys(WO.PAGES).map(function (p) { return 'wm_' + p.replace(/[^A-Za-z0-9]/g, '_'); });
out.has = function (id) { return WIDS.indexOf(id) >= 0 || own.call(CACHE, id) || (typeof base.has === 'function' ? !!base.has(id) : false); };
out.list = function () { var a = (typeof base.list === 'function') ? base.list().slice() : []; WIDS.forEach(function (w) { if (a.indexOf(w) < 0) a.push(w); }); return a; };
out.size = function (id) { return WIDS.indexOf(id) >= 0 ? [796, 560] : (typeof base.size === 'function' ? base.size(id) : null); };
window.SHL_SCENES = out;
})();
