/* 《山海錄》世界地圖三層的地形繪製（大陸 Z0／區域 Z1 9 頁／地方 Z2 27 頁），須在 js/world_data.js、js/world.js 之後載入。
 * 作法照 .claude/skills/shanhai-pixel-art/references/scenes.md：在 398×280 低解析度像素緩衝上畫，2× pixelated 顯示，
 * 整數像素、固定種子、網點過渡，不用漸層與反鋸齒；沒有外部圖檔（最終地形 PNG 不存在，第 4 期製作人取值：由程式畫）。
 *   骨架：美術定稿的地形分類圖 terrain_class_398x280（10 類）、海陸遮罩、地盤索引圖、河道與道路折線（js/world_data.js）。
 *   細節：Z1／Z2 是同一塊大陸的局部放大，所有雜訊都在「世界座標」上取樣，倍率越高加的八度越多，所以相鄰頁海岸、河、山稜一致，
 *         而且不是把 Z0 放大成馬賽克。光從左上來（高程算坡度做明暗）。
 *   色票：地形只用美術 MAP_PAL 裡的顏色（season_remap_v1 的 palette_class_table），季節換色＝同一張表的索引重映射（WORLD-MAP-SPEC §10）。
 * 效能：37 頁都不在載入時畫。第一次看到某頁（某季）才畫並快取成 CSS class（每頁約 100–200ms）；
 *       載入後只在閒置時一小步一小步預算 Z0 欄位（每步幾毫秒），不造成長幀。
 * 對外：window.SHL_WORLDMAP = { ensure(頁, 季) → CSS class, layout(頁) → 圖示位置, ... }；並擴充 window.SHL_SCENES。 */
(function () {
'use strict';
if (typeof document === 'undefined') return;
var WO = window.SHL_WORLD, WD = window.SHL_WORLD_DATA;
if (!WO || !WD) return;
var W = 398, H = 280, GW = 398, GH = 280;
var fl = Math.floor, rd = Math.round, abs = Math.abs, min = Math.min, max = Math.max, sqrt = Math.sqrt;
var D = null, CC = {}, DBG = window.SHL_WM_DEBUG || {};   // 除錯：跳過某些圖層
var now = function () { return (typeof performance !== 'undefined') ? performance.now() : Date.now(); };

/* ---------- 基礎繪圖（同 scenes.js，本檔自足） ---------- */
function rgb(c) { var v = CC[c]; if (!v) { var n = parseInt(c.slice(1), 16); v = CC[c] = [n >> 16 & 255, n >> 8 & 255, n & 255]; } return v; }
function P(x, y, c) { x = rd(x); y = rd(y); if (x < 0 || y < 0 || x >= W || y >= H) return; var v = rgb(c), i = (y * W + x) * 4; D[i] = v[0]; D[i + 1] = v[1]; D[i + 2] = v[2]; }
function R(x, y, w, h, c) { for (var j = 0; j < h; j++) for (var i = 0; i < w; i++) P(x + i, y + j, c); }
function S(x, y, rows, pal) { for (var j = 0; j < rows.length; j++) for (var i = 0; i < rows[j].length; i++) { var c = pal[rows[j][i]]; if (c) P(x + i, y + j, c); } }
var BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
function bay(x, y) { return (BAY[(x & 3) + ((y & 3) << 2)] + 0.5) / 16; }

/* ---------- 世界座標雜訊（值雜訊＋平滑；整數雜湊，跨頁一致） ---------- */
function hh(ix, iy, sd) { var h = (Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(sd, 1442695041)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
function vn(x, y, sd) {
  var ix = fl(x), iy = fl(y), fx = x - ix, fy = y - iy;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  var a = hh(ix, iy, sd), b = hh(ix + 1, iy, sd), c = hh(ix, iy + 1, sd), d = hh(ix + 1, iy + 1, sd);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
// 週期 per（Z0 px）起算，oct 個八度
function fbm(x, y, per, oct, sd) { var s = 0, a = 0.5, t = 0, f = 1 / per; for (var o = 0; o < oct; o++) { s += a * vn(x * f, y * f, sd + o * 31); t += a; a *= 0.5; f *= 2.03; } return s / t; }
function ridge(x, y, per, sd) { return 1 - abs(2 * vn(x / per, y / per, sd) - 1); }
// 山峰：抖動格點上的錐體取最大值（相鄰錐體之間自然成鞍部與稜線），打光後是一座座左亮右暗的山
function peaks(x, y, per, sd) {
  var gx = x / per, gy = y / per, ix = fl(gx), iy = fl(gy), best = 0;
  for (var j = -1; j <= 1; j++) for (var i = -1; i <= 1; i++) {
    var cx = ix + i, cy = iy + j, px = cx + 0.15 + hh(cx, cy, sd) * 0.7, py = cy + 0.15 + hh(cx, cy, sd + 1) * 0.7;
    var hgt = 0.45 + hh(cx, cy, sd + 2) * 0.55, dx = gx - px, dy = (gy - py) * 1.15, d = (0.55 * sqrt(dx * dx + dy * dy) + 0.45 * (abs(dx) + abs(dy)) * 0.8) / (0.62 + hgt * 0.45);
    var v = hgt * max(0, 1 - d); if (v > best) best = v;
  }
  return best;
}
// 裂紋：Worley 的 F2−F1 很小處＝多邊形龜裂（熔岩殼）
function cracks(x, y, per, sd) {
  var gx = x / per, gy = y / per, ix = fl(gx), iy = fl(gy), f1 = 9, f2 = 9;
  for (var j = -1; j <= 1; j++) for (var i = -1; i <= 1; i++) {
    var cx = ix + i, cy = iy + j, dx = gx - (cx + hh(cx, cy, sd)), dy = gy - (cy + hh(cx, cy, sd + 1)), d = sqrt(dx * dx + dy * dy);
    if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d;
  }
  return f2 - f1;
}
// 脊狀多重分形：每層取 (1−|2n−1|)²，上一層高的地方下一層權重大 → 山稜成網、不成迷宮紋
function rmf(x, y, per, oct, sd) {
  var sum = 0, amp = 0.5, f = 1 / per, w = 1, tot = 0;
  for (var o = 0; o < oct; o++) {
    var n = 1 - abs(2 * vn(x * f + o * 5.3, y * f - o * 3.1, sd + o * 17) - 1); n *= n; n *= w;
    sum += n * amp; tot += amp; w = min(1, n * 1.6); amp *= 0.5; f *= 2.1;
  }
  return sum / tot;
}

/* ---------- Z0 欄位（第一次畫圖時才算） ---------- */
var CL = { water: 0, void: 1, plain: 2, forest: 3, swamp: 4, desert: 5, rock: 6, snow_ice: 7, lava: 8, ash_waste: 9 };
var F = null;
function boxBlur(src, r) {
  var tmp = new Float32Array(GW * GH), out = new Float32Array(GW * GH), x, y, k, s, n;
  for (y = 0; y < GH; y++) for (x = 0; x < GW; x++) { s = 0; n = 0; for (k = -r; k <= r; k++) { var xx = x + k; if (xx >= 0 && xx < GW) { s += src[y * GW + xx]; n++; } } tmp[y * GW + x] = s / n; }
  for (y = 0; y < GH; y++) for (x = 0; x < GW; x++) { s = 0; n = 0; for (k = -r; k <= r; k++) { var yy = y + k; if (yy >= 0 && yy < GH) { s += tmp[yy * GW + x]; n++; } } out[y * GW + x] = s / n; }
  return out;
}
// 拆成小步（每步幾毫秒）：閒置時一步一步預算，不擋畫面；真的要畫圖時把剩下的一次算完
var FS = null, FT = 0;
function fieldSteps() {
  var N = GW * GH, o = {}, steps = [];
  steps.push(function () {
    var src = WO.grid('terrain'), i, c;
    var sea = WD.masks && WD.masks.sea ? WO.grid('m_sea') : null, vd = WD.masks && WD.masks.void ? WO.grid('m_void') : null;
    var reg0 = WO.grid('regions');
    // 分類圖是依調色盤色分的：山脈的暗藍灰陰影（北山冰脈、崑崙丘、東山長脊、中山）被分成 water。
    // 海陸以美術的海／大荒遮罩為準；陸地上的 water 當成高山（北山＝冰雪，其餘＝岩），也給最高的高程。
    var cls = new Uint8Array(N), peak = new Float32Array(N);
    for (i = 0; i < N; i++) {
      c = src[i];
      if (sea || vd) {
        if (vd && vd[i]) c = CL.void; else if (sea && sea[i]) c = CL.water;
        else if (c === CL.water || c === CL.void) { c = reg0[i] === 5 ? CL.snow_ice : CL.rock; peak[i] = 1; }
      }
      cls[i] = c;
    }
    o.cls = cls; o.peak = peak; o.reg0 = reg0; o.blur = [];
  });
  var oneHot = function (k) { var m = new Float32Array(N); for (var q = 0; q < N; q++) m[q] = o.cls[q] === k ? 1 : 0; return m; };
  for (var c = 0; c < 10; c++) (function (k) { steps.push(function () { o.blur[k] = boxBlur(boxBlur(oneHot(k), 1), 1); }); })(c);
  steps.push(function () {
    var N2 = N, land = new Float32Array(N2), voidf = new Float32Array(N2), mtn = new Float32Array(N2), cls = o.cls;
    for (var i = 0; i < N2; i++) {
      land[i] = (cls[i] === CL.water || cls[i] === CL.void) ? 0 : 1;
      voidf[i] = cls[i] === CL.void ? 1 : 0;
      mtn[i] = (cls[i] === CL.rock ? 0.8 : 0) + (cls[i] === CL.snow_ice ? 0.9 : 0) + (cls[i] === CL.lava ? 0.7 : 0) + o.peak[i] * 0.6;
    }
    o.land = land; o.voidf = voidf; o.mtn = mtn;
  });
  steps.push(function () { o.landB = boxBlur(boxBlur(o.land, 1), 1); o.voidB = boxBlur(boxBlur(o.voidf, 2), 1); });
  steps.push(function () { o.mtnB = boxBlur(boxBlur(o.mtn, 2), 2); o.mtnS = boxBlur(o.mtn, 1); });
  steps.push(function () { o.lavaB = boxBlur(boxBlur(oneHot(CL.lava), 3), 2); o.ter = WO.grid('territory'); o.terB = []; });
  // 地盤：每個勢力一張平滑遮罩（Z1／Z2 取樣用）
  for (var t = 1; t <= 6; t++) (function (k) { steps.push(function () { var m = new Float32Array(N); for (var q = 0; q < N; q++) m[q] = o.ter[q] === k ? 1 : 0; o.terB[k] = boxBlur(boxBlur(m, 1), 1); }); })(t);
  // 區域風味（平滑遮罩，放大後邊緣不成方塊）：中山、崑崙丘、北山；灰窯原分區：野徑藥林、窯礦坡、腐沼塚地
  var soft = function (grid, val) { var m = new Float32Array(N); for (var q = 0; q < N; q++) m[q] = grid[q] === val ? 1 : 0; return boxBlur(boxBlur(m, 1), 1); };
  [['zs', 'regions', 1], ['kl', 'regions', 2], ['bs', 'regions', 5], ['yj', 'huiyao', 2], ['yk', 'huiyao', 3], ['fz', 'huiyao', 4]].forEach(function (a) { steps.push(function () { (o.flav = o.flav || {})[a[0]] = soft(WO.grid(a[1]), a[2]); }); });
  steps.push(function () { o.reg = WO.grid('regions'); o.hz = WO.grid('huiyao'); });
  return { o: o, steps: steps, k: 0 };
}
function fieldStep() {                       // 算一步；回傳是否還有下一步
  if (F) return false;
  if (!FS) FS = fieldSteps();
  var t0 = now(); FS.steps[FS.k++](); FT += now() - t0;
  if (FS.k >= FS.steps.length) { F = FS.o; F.ms = FT; FS = null; return false; }
  return true;
}
function fields() {
  while (fieldStep()) { /* 剩下的一次算完 */ }
  return F;
}
// 雙線性取樣（Z0 座標；像素中心在 +0.5）
var BW = [0, 0, 0, 0], BI = [0, 0, 0, 0];
function bw(X, Y) {
  var x = X - 0.5, y = Y - 0.5, ix = fl(x), iy = fl(y), fx = x - ix, fy = y - iy;
  var x0 = min(GW - 1, max(0, ix)), x1 = min(GW - 1, max(0, ix + 1)), y0 = min(GH - 1, max(0, iy)), y1 = min(GH - 1, max(0, iy + 1));
  BI[0] = y0 * GW + x0; BI[1] = y0 * GW + x1; BI[2] = y1 * GW + x0; BI[3] = y1 * GW + x1;
  BW[0] = (1 - fx) * (1 - fy); BW[1] = fx * (1 - fy); BW[2] = (1 - fx) * fy; BW[3] = fx * fy;
}
function smp(a) { return a[BI[0]] * BW[0] + a[BI[1]] * BW[1] + a[BI[2]] * BW[2] + a[BI[3]] * BW[3]; }
function nearest(a, X, Y) { var x = min(GW - 1, max(0, fl(X))), y = min(GH - 1, max(0, fl(Y))); return a[y * GW + x]; }

/* ---------- 色票（全部取自 MAP_PAL；季節表以這些色為鍵） ---------- */
var RAMP = {};
RAMP[CL.water] = ['#070a0f', '#0b1118', '#14181c', '#222930', '#2a333b'];
RAMP[CL.void] = ['#060507', '#060507', '#0a0908', '#100f13', '#15120f'];
RAMP[CL.plain] = ['#1a1814', '#1f1610', '#2b1f16', '#3b2a1c', '#4d3724', '#634a30', '#7d6040'];
RAMP[CL.forest] = ['#0d1813', '#0e160e', '#121c12', '#162a20', '#1a2e26', '#2a4a3c', '#3f6d57'];
RAMP[CL.swamp] = ['#0b1118', '#14181c', '#222930', '#2a333b', '#323b44', '#38434c'];
RAMP[CL.desert] = ['#2b1f16', '#4a3d22', '#5c4a22', '#6b5a30', '#7a5a24', '#8a6c2e', '#93803f'];
RAMP[CL.rock] = ['#0a0908', '#0f0e0c', '#15120f', '#2e2c29', '#3d3a36', '#4f4b45', '#66615a', '#857f75'];
RAMP[CL.snow_ice] = ['#14181c', '#222930', '#2a333b', '#38434c', '#48545e', '#66747e', '#7d8b94', '#aea48f'];
var VOLC = ['#0a0908', '#0f0e0c', '#170d0b', '#2a1410', '#2e2c29', '#3d1512', '#5e1f19', '#857f75'];   // 崑崙丘：紅黑火山岩
var DARK = ['#0a0908', '#100f13', '#15120f', '#1b1820', '#2e2c29', '#3d3a36', '#4f4b45'];   // 中山：紫黑
var REDE = ['#1a1814', '#1f1610', '#2b1f16', '#2a1410', '#311913', '#3d1512', '#4d3724'];   // 窯礦坡：赤石土
RAMP[CL.lava] = ['#0f0e0c', '#170d0b', '#2a1410', '#3d1512', '#5e1f19', '#8c2c22'];
RAMP[CL.ash_waste] = ['#1a1814', '#201b15', '#2a2720', '#312d25', '#39332a', '#4e493d', '#6f6858'];
var BROWN = ['#1a1814', '#1f1610', '#2b1f16', '#3b2a1c', '#4d3724', '#634a30', '#7d6040'];   // 灰燼地裡的褐土塊
var SWAMP_LAND = ['#0e160e', '#121c12', '#162013', '#1c2415', '#2a2720', '#34481f'];
var INK = '#0d0c0a';
// 季節：0 春 1 夏 2 秋 3 冬（game.js seasonOf）→ season_remap_v1 的鍵
var SEASON_KEY = ['spring', 'summer', 'autumn', 'winter'];
var CLS_NAME = ['water', 'void', 'plain', 'forest', 'swamp', 'desert', 'rock', 'snow_ice', 'lava', 'ash_waste'];

/* ---------- 圖示（手寫像素格；1px 墨框；Z1 小、Z2 大，尺寸照 WORLD-MAP-SPEC §9、§12） ---------- */
var IP = { k: INK, w: '#f3ecdb', W: '#c6bfb1', g: '#8f8672', G: '#736d64', d: '#4b4640', r: '#b5382c', R: '#dc6350', o: '#e07a2a', y: '#f4c552', e: '#ecd684', b: '#7d6040', B: '#cfa878', n: '#40291a', u: '#587888', U: '#8fb0bc', j: '#5f9a7a', J: '#64873a', s: '#a59c88', p: '#6e2018' };
var SP = {
  // ---- Z1（小） ----
  city15: ['.k.k.k...k.k.k.', 'kWkWkk.k.kkWkWk', 'kWWWWkkrkkWWWWk', 'kWgWWWkrkWWWgWk', 'kWWWWWWWWWWWWWk', 'kWgWWkkkkkWWgWk', 'kWWWWkdddkWWWWk', 'kGGGGkdddkGGGGk', 'kkkkkkkkkkkkkkk'],
  city11: ['.k.k...k.k.', 'kWkWkkkWkWk', 'kWWWkrkWWWk', 'kWgWWWWWgWk', 'kWWWkkkWWWk', 'kGGGkdkGGGk', 'kkkkkkkkkkk'],
  town9: ['...kk....', '..kBBk...', '.kBBBBkk.', 'kkkkkkBBk', 'kWWWkkkkk', 'kWdWkWWWk', 'kkkkkWdWk', '....kkkkk'],
  station7: ['.kkrr..', '.k.rr..', 'kkkkkkk', 'kBBBBBk', 'kWWWWWk', 'kWdWdWk', 'kkkkkkk'],
  gate7: ['kkkkkkk', 'kwwwwwk', 'kkkkkkk', '.kWkWk.', '.kWkWk.', '.kWkWk.', '.kk.kk.'],
  ferry7: ['...k...', '..kwk..', '..kwk..', '...k...', 'kkkkkkk', 'kbBBBbk', '.kkkkk.'],
  village5: ['.kkk.', 'kBBBk', 'kwwwk', 'kwdwk', 'kkkkk'],
  rift7: ['...k...', '..kok..', '.korok.', 'koryrok', '.korok.', '..kok..', '...k...'],
  mark5: ['.kk..', 'kWWk.', 'kWgk.', 'kWgk.', 'kkkk.'],
  // ---- Z2（大） ----
  city22: ['..k.k.k........k.k.k..', '..kWkWk...kk...kWkWk..', '..kWWWk..krRk..kWWWk..', '..kWgWk..krkk..kWgWk..', 'k.kWWWkk.krk..kkWWWk.k', 'kWkWWWkWkkkkkWkWWWWkWk', 'kWWWWWWWWWWWWWWWWWWWWk', 'kWgWWgWWWgWWWgWWgWWgWk', 'kWWWWWWWWWWWWWWWWWWWWk', 'kWWWWWWWkkkkkkWWWWWWWk', 'kWgWWgWkkddddkkWgWWgWk', 'kWWWWWWkddddddkWWWWWWk', 'kGGGGGGkddddddkGGGGGGk', 'kGGGGGGkddddddkGGGGGGk', 'kkkkkkkkkkkkkkkkkkkkkk'],
  town16: ['.....kk.........', '....kBBk........', '...kBBBBk..kk...', '..kBBBBBBkkBBk..', '.kkkkkkkkkBBBBk.', '.kWWWWWWkkkkkkkk', '.kWddWdWkWWWWWWk', '.kWddWWWkWdWWdWk', '.kkkkkkkkWdWWWWk', 'kkBBk....kkkkkkk', 'kBBBBk..........', 'kkkkkk..........', 'kWWWWk..........', 'kWdWWk..........', 'kkkkkk..........'],
  fort16: ['......krRR......', '......krRR......', '......kr........', '.k.k.kkkk.k.k...', '.kWkWkWWkWkWk...', '.kWWWWWWWWWWk...', '.kWgWWWWWWgWk...', '.kWWWWkkWWWWk...', '.kWWWkddkWWWk...', '.kGGGkddkGGGk...', '.kkkkkkkkkkkk...'],
  station14: ['.....krRR.....', '.....kr.......', '...kkkkkkkk...', '..kBBBBBBBBk..', '.kBBBBBBBBBBk.', 'kkkkkkkkkkkkkk', '.kWWWWWWWWWWk.', '.kWddWWWWddWk.', '.kWddWkkWddWk.', '.kWWWWkdWWWWk.', '.kkkkkkkkkkkk.'],
  village12: ['....kkkk....', '...kBBBBk...', '..kBBBBBBk..', '.kBBBBBBBBk.', 'kkkkkkkkkkkk', '.kwwwwwwwwk.', '.kwddwwkwwk.', '.kwddwkdkwk.', '.kwwwwkdkwk.', '.kkkkkkkkkk.'],
  dungeon11: ['...kkkkk...', '..kGgggGk..', '.kGgkkkgGk.', 'kGgkdddkgGk', 'kGkdnnndkGk', 'kGkdnnndkGk', 'kGkdnnndkGk', 'kkkkkkkkkkk'],
  shrine11: ['kkkkkkkkkkk', 'krrrrrrrrrk', 'kkkkkkkkkkk', '..krk.krk..', '.kkrkkkrkk.', '..krk.krk..', '..krk.krk..', '..krk.krk..', '..kkk.kkk..'],
  fence9: ['..kkkkk..', '.kbBBBbk.', 'kbBBBBBbk', 'kbbbbbbbk', 'kbnnnnnbk', 'kbnyyynbk', 'kbnnnnnbk', 'kkkkkkkkk'],
  wild9: ['.........', '...kkk...', '..kWWgk..', '.kWWWggk.', '.kWWgggk.', 'kkkkkkkkk', 'J.J..J.J.', '.J..J..J.'],
  gate11: ['kkkkkkkkkkk', 'kwwwwwwwwwk', 'kkkkkkkkkkk', '..kWk.kWk..', '.kkkkkkkkk.', '..kWk.kWk..', '..kWk.kWk..', '..kWk.kWk..', '..kWk.kWk..', '..kkk.kkk..'],
  ferry11: ['....k......', '...kwk.....', '...kwwk....', '...kwwwk...', '...kk......', '...k.......', 'kkkkkkkkkkk', 'kbBBBBBBBbk', '.kbbbbbbbk.', '..kkkkkkk..'],
  rift11: ['.....k.....', '....kpk....', '...kpokk...', '..kpoRok...', '.kporyRok..', 'kpoyeyyopk.', '.kpoyRok...', '..kporok...', '...kpok....', '....kk.....'],
  mark9: ['...kkk...', '..kWWgk..', '..kWWgk..', '..kWggk..', '..kWggk..', '.kkWggkk.', 'kddddddgk', 'kkkkkkkkk'],
  gate7z0: ['kkkkkkk', 'kwwwwwk', 'kkkkkkk', '.kwkwk.', '.kwkwk.', '.kk.kk.'],
};
// 點位類型 → 圖示（[Z1, Z2]）
var KIND = {
  '大城': ['city15', 'city22'], '城': ['city11', 'city22'], '鎮': ['town9', 'town16'], '村': ['village5', 'village12'], '聚落': ['village5', 'village12'],
  '驛站': ['station7', 'station14'], '關口': ['gate7', 'gate11'], '渡口': ['ferry7', 'ferry11'], '據點': ['mark5', 'fort16'], '總壇': ['seal', 'seal'],
  '廟壇': ['mark5', 'shrine11'], '地城': ['mark5', 'dungeon11'], '收贓點': ['mark5', 'fence9'], '野外': ['mark5', 'wild9'], '裂口': ['rift7', 'rift11'], '地標': ['mark5', 'mark9'],
};
function spriteSize(id) { if (id === 'seal') return [9, 9]; var s = SP[id]; return [s[0].length, s.length]; }
function seal(x, y, c, big) {           // 總壇印：菱形、勢力色、墨框
  var r = big ? 5 : 4;
  for (var j = -r; j <= r; j++) for (var i = -r; i <= r; i++) { var d = abs(i) + abs(j); if (d === r) P(x + i, y + j, INK); else if (d < r) P(x + i, y + j, d <= 1 ? '#f3ecdb' : (i + j < 0 ? c : shade(c))); }
}
function shade(c) { var v = rgb(c); return '#' + [v[0], v[1], v[2]].map(function (q) { return ('0' + fl(q * 0.7).toString(16)).slice(-2); }).join(''); }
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
    if (lv === 1 && !(p.zoom === 'Z0' || p.zoom === 'Z1')) return;
    if (lv === 2 && !(p.zoom === 'Z0' || p.zoom === 'Z1' || p.zoom === 'Z2')) return;
    var u = (p.x - f.x0) * f.s, v = (p.y - f.y0) * f.s;
    if (u < 2 || v < 2 || u > W - 3 || v > H - 3) return;
    var own = lv === 1 ? p.z1 === pid : p.z2 === pid;
    var sp = (KIND[p.type] || ['mark5', 'mark9'])[lv === 1 ? 0 : 1];
    if (lv === 2 && p.type === '總壇') sp = 'seal';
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
      var dx = rr ? rd(Math.cos(a * Math.PI / 4) * rr) : 0, dy = rr ? rd(Math.sin(a * Math.PI / 4) * rr) : 0;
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

/* ================= 繪製一頁 ================= */
function render(pid, season) {
  var t0 = now(), Fd = fields(), Pg = WO.PAGES[pid], f = WO.frame(pid), s = f.s, lv = Pg.lv;
  var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  var ctx = cv.getContext('2d'), img = ctx.createImageData(W, H); D = img.data;
  for (var q = 3; q < D.length; q += 4) D[q] = 255;
  var N = W * H, FLV = new Uint8Array(N), CLS = new Uint8Array(N), EL = new Float32Array(N), AUX = new Float32Array(N), u, v, i, X, Y;
  var oct = 2 + max(0, Math.ceil(Math.log(s) / Math.LN2));            // 倍率越高，八度越多
  var warpA = s === 1 ? 0 : 0.55 + 0.25 / s;
  var rockBoost = 1.7, BL = Fd.blur;
  /* 1. 每格：世界座標 → 類別、高程 */
  var regA = Fd.reg;
  for (v = 0; v < H; v++) for (u = 0; u < W; u++) {
    i = v * W + u; X = f.x0 + (u + 0.5) / s; Y = f.y0 + (v + 0.5) / s;
    var c, e, mt, ms, mm;
    if (s === 1) {
      c = Fd.cls[i]; bw(X, Y); mt = smp(Fd.mtnB); ms = smp(Fd.mtnS);
      e = mt * 0.9 + ms * 0.45 + (fbm(X, Y, 4, 2, 7) - 0.5) * 0.1;
      bw(X, Y); AUX[i] = smp(Fd.landB);
    } else {
      var wx = X + (fbm(X, Y, 5, oct, 11) - 0.5) * warpA * 2, wy = Y + (fbm(X + 91, Y - 37, 5, oct, 13) - 0.5) * warpA * 2;
      bw(wx, wy);
      var lnd = smp(Fd.landB) + (fbm(X, Y, 2.2, oct, 17) - 0.5) * 0.22;
      if (lnd < 0.5) { c = smp(Fd.voidB) > 0.5 ? CL.void : CL.water; }
      else {
        var best = -1, bv = -1;
        for (var k = 2; k < 10; k++) { var wv = smp(BL[k]) * (k === CL.rock ? rockBoost : k === CL.snow_ice ? 1.6 : k === CL.lava ? 1.4 : 1); if (wv > bv) { bv = wv; best = k; } }
        c = best;
        var Fl = Fd.flav;
        if (c === CL.ash_waste || c === CL.plain) {                    // 灰窯原分區的地貌（對上遊戲：腐骨沼＝沼、青霧藥林＝林）
          var zf = smp(Fl.fz), zy = smp(Fl.yj), zn = fbm(X, Y, 2.4, oct, 19);
          if (zf > 0.35 && zn + zf * 0.3 > 0.62) c = CL.swamp;
          else if (zy > 0.35 && zn + zy * 0.3 > 0.58) c = CL.forest;
        }
        FLV[i] = smp(Fl.zs) > 0.5 ? 1 : smp(Fl.kl) > 0.5 ? 2 : s >= 8 && smp(Fl.yk) > 0.4 + (fbm(X, Y, 3, 2, 27) - 0.5) * 0.4 ? 3 : 0;
      }
      AUX[i] = lnd;
      mt = smp(Fd.mtnB); ms = smp(Fd.mtnS);
      e = mt * 0.7 + ms * 0.25;
      mm = min(1, mt * 1.5 + ms * 0.4);
      // 山稜：脊線雜訊乘上山體包絡，倍率越高加越細的一層
      // 細的一層只在顯示夠大（週期 ≥ 7 原生 px）時才加，避免皺紙感
      if (mm > 0.04) e += mm * (0.85 * peaks(X, Y, 3.2, 21) + (1.3 * s >= 8 ? 0.35 * peaks(X, Y, 1.3, 25) : 0) + (0.5 * s >= 8 ? 0.12 * peaks(X, Y, 0.5, 27) : 0) + 0.15 * (fbm(X, Y, 1.2, 2, 23) - 0.5));
      e += (fbm(X, Y, 2.6, oct, 31) - 0.5) * 0.16;                     // 平地起伏
      if (s >= 5) e += (fbm(X, Y, 1.1, oct - 1, 35) - 0.5) * 0.2 + ridge(X + 3, Y - 9, 2.2, 37) * 0.1;   // 地方層：小丘與乾溝
      var lv0 = smp(Fd.lavaB); e += lv0 * lv0 * 3;                    // 火山錐（平方：只在熔岩密處隆起，邊緣連續）
    }
    CLS[i] = c; EL[i] = e;
  }
  /* 2. 上色：坡面受光（光從左上）＋網點抖動；海依離岸深淺 */
  var sk = SEASON_KEY[season] || null, remap = sk && WD.seasonRemap[sk] ? WD.seasonRemap[sk] : null;
  var KZ = s === 1 ? 5 : 2.2;                                          // 高程→坡度的放大（每 Z0 px）
  var LN = 1 / Math.sqrt(1 + 1 + 1.4 * 1.4), FLAT = 1.4 * LN;
  for (v = 0; v < H; v++) for (u = 0; u < W; u++) {
    i = v * W + u; var c2 = CLS[i], col, rp = RAMP[c2], n = rp.length;
    X = f.x0 + (u + 0.5) / s; Y = f.y0 + (v + 0.5) / s;
    var el = EL[i];
    var gx = ((u < W - 1 ? EL[i + 1] : el) - (u > 0 ? EL[i - 1] : el)) * s * 0.5 * KZ, gy = ((v < H - 1 ? EL[i + W] : el) - (v > 0 ? EL[i - W] : el)) * s * 0.5 * KZ;
    var lit = (gx + gy + 1.4) * LN / Math.sqrt(1 + gx * gx + gy * gy) - FLAT;   // 受光差：正＝向光
    var bj = bay(u, v) - 0.5, nz = fbm(X, Y, 3.5, 3, 41) - 0.5, idx;
    if (c2 === CL.water) {
      var depth = AUX[i];
      idx = depth > 0.4 ? 3 : depth > 0.26 ? 2 : depth > 0.1 ? 1 : 0;
      idx = max(0, min(n - 1, rd(idx + bj * 0.8 + nz * 0.5)));
      col = rp[idx];
    } else if (c2 === CL.void) {
      idx = hh(u + fl(f.x0 * s), v + fl(f.y0 * s), 3) > 0.985 ? 4 : hh(u, v, 5) > 0.93 ? 2 : 0; col = rp[idx];
    } else if (c2 === CL.swamp) {
      var pool = fbm(X, Y, 1.4, oct, 51);
      if (pool > 0.53) { idx = max(0, min(5, rd(1.6 + (pool - 0.6) * 6 + bj + lit * 2))); col = RAMP[CL.swamp][idx]; }
      else { idx = max(0, min(SWAMP_LAND.length - 1, rd(1.6 + lit * 5 + nz * 2 + bj))); col = SWAMP_LAND[idx]; }
    } else {
      var fv = FLV[i];
      if ((c2 === CL.rock || c2 === CL.lava) && fv === 2) { rp = VOLC; n = rp.length; }
      else if (c2 === CL.rock && fv === 1) { rp = DARK; n = rp.length; }
      else if ((c2 === CL.ash_waste || c2 === CL.plain) && fv === 3) { rp = REDE; n = rp.length; }
      var base = (fv === 2 && c2 !== CL.lava) ? 2.4 : c2 === CL.rock ? 3.0 : c2 === CL.snow_ice ? 2.0 : c2 === CL.lava ? 1.6 : c2 === CL.desert ? 2.0 : c2 === CL.forest ? 2.0 : c2 === CL.ash_waste ? 2.6 : 2.4;
      if (c2 === CL.plain && regA[min(GH - 1, max(0, fl(Y))) * GW + min(GW - 1, max(0, fl(X)))] === 2) base = 1.8;   // 崑崙丘的平地偏暗
      var gain = c2 === CL.rock ? 9 : c2 === CL.snow_ice ? 12 : c2 === CL.lava ? 6 : 7;
      idx = base + lit * gain + nz * (c2 === CL.rock ? 0.6 : 1.3) + bj * 0.9;
      idx = max(0, min(n - 1, rd(idx)));
      col = rp[idx];
      if (c2 === CL.ash_waste && fv !== 3 && fbm(X, Y, 7, 3, 45) < 0.47) col = BROWN[idx];   // 灰與褐土成片交錯
      if (c2 === CL.snow_ice && lit > 0.24) col = lit > 0.32 ? '#d8cfbd' : '#aea48f';   // 向光雪坡
      if (fv === 2 && (c2 === CL.rock || c2 === CL.lava) && s > 1) {     // 崑崙丘熔岩脈
        var vr = cracks(X, Y, s >= 6 ? 1.1 : 1.8, 63), vm = fbm(X, Y, 3, 2, 65);   // 區域層的脈少一點，不成雜點
        if (vm > (s < 6 ? 0.6 : 0.56) && EL[i] > 0.55) { var tk = 0.04 * (vm - 0.5) * 5 / max(1, s / 5) * (s < 6 ? 0.6 : 1); if (vr < tk * 0.45) col = '#e0863a'; else if (vr < tk) col = '#b5382c'; else if (vr < tk * 1.6) col = '#5e1f19'; }
      }
      if (c2 === CL.lava) {                                             // 熔岩縫：細的亮線
        var cr = ridge(X, Y, s >= 5 ? 1.4 : 2.6, 61);                    // 熔岩河：沿脊線的亮線
        if (cr > 0.93) col = cr > 0.975 ? '#e0863a' : '#b5382c';
      }
      if (c2 === CL.desert && s > 1) {                                  // 沙丘紋
        var du = Math.sin((X * 1.3 + Y * 0.45) * 2.2 + fbm(X, Y, 3, 2, 71) * 6);
        if (du > 0.82) col = rp[min(n - 1, idx + 1)]; else if (du < -0.9) col = rp[max(0, idx - 1)];
      }
    }
    if (remap && remap[CLS_NAME[c2]] && remap[CLS_NAME[c2]][col]) col = remap[CLS_NAME[c2]][col];
    var cc = rgb(col), di = i * 4; D[di] = cc[0]; D[di + 1] = cc[1]; D[di + 2] = cc[2];
  }
  /* 3. 海岸：陸地上緣亮、下緣暗；水面貼岸一圈淺色 */
  var isW = function (k) { return k === CL.water || k === CL.void; };
  for (v = 1; v < H - 1; v++) for (u = 1; u < W - 1; u++) {
    i = v * W + u; var a = CLS[i];
    if (!isW(a)) { if (isW(CLS[i - W]) || isW(CLS[i - 1])) P(u, v, CLS[i] === CL.snow_ice ? '#7d8b94' : '#4f4b45'); else if (isW(CLS[i + W]) || isW(CLS[i + 1])) P(u, v, '#0a0908'); }
    else if (a === CL.water && (!isW(CLS[i - W]) || !isW(CLS[i + W]) || !isW(CLS[i - 1]) || !isW(CLS[i + 1]))) P(u, v, '#2a333b');
  }
  /* 4. 地貌細節：樹、峰、沼草、雪光、大荒碎石、灰燼 */
  if (!DBG.details) details(pid, f, s, lv, CLS, EL);
  /* 5. 霧：崑崙丘紅霧、北山雲（Bayer 網點覆蓋，不用透明） */
  if (lv >= 1) rifts(f, s, CLS);
  if (!DBG.mist) mist(f, s, CLS);
  /* 6. 河 */
  if (!DBG.rivers) rivers(f, s, lv);
  /* 7. 道路（Z1／Z2） */
  if (lv >= 1 && !DBG.roads) roads(f, s, lv, CLS);
  /* 8. 地盤虛線 */
  if (!DBG.territory) territory(f, s, lv, CLS);
  /* 9. 圖示與記號 */
  if (lv === 0) z0Marks(); else icons(pid, lv);
  /* 10. 四緣收邊 */
  edge();
  ctx.putImageData(img, 0, 0); D = null;
  return { url: cv.toDataURL('image/png'), ms: now() - t0 };
}

function details(pid, f, s, lv, CLS, EL) {
  var u, v, i, X, Y, step;
  if (lv === 0) {
    // 大陸：小山形（左坡亮、右坡暗）放在山體密處
    for (v = 4; v < H - 2; v += 4) for (u = 3 + ((v >> 2) & 1) * 2; u < W - 3; u += 5) {
      var jx = u + fl(hh(u, v, 81) * 3) - 1, jy = v + fl(hh(u, v, 83) * 3) - 1; i = jy * W + jx;
      var c = CLS[i]; if (c !== CL.rock && c !== CL.snow_ice && c !== CL.lava) continue;
      var nb = 0; for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) { var cc = CLS[(jy + dy) * W + jx + dx]; if (cc === CL.rock || cc === CL.snow_ice || cc === CL.lava) nb++; }
      if (nb < 13 || hh(jx, jy, 85) < 0.35) continue;
      var lit = c === CL.snow_ice ? '#aea48f' : c === CL.lava ? '#8c2c22' : '#66615a', dk = c === CL.lava ? '#170d0b' : '#0f0e0c', top = c === CL.snow_ice ? '#d8cfbd' : c === CL.lava ? '#e0863a' : '#857f75';
      P(jx, jy - 2, top); P(jx - 1, jy - 1, lit); P(jx, jy - 1, lit); P(jx + 1, jy - 1, dk); P(jx - 2, jy, lit); P(jx - 1, jy, lit); P(jx + 1, jy, dk); P(jx + 2, jy, dk); P(jx, jy, '#3d3a36');
    }
    // 林：亮綠點
    for (v = 1; v < H - 1; v += 2) for (u = (v >> 1) & 1; u < W - 1; u += 2) { i = v * W + u; if (CLS[i] === CL.forest && hh(u, v, 87) > 0.55) { P(u, v, '#2a4a3c'); P(u + 1, v + 1, '#0d1813'); } }
    return;
  }
  // 林：樹冠（世界座標格點，倍率越高樹越大、越疏）
  var tr = s >= 8 ? 3 : s >= 4 ? 2 : 1, gap = s >= 8 ? 6 : s >= 4 ? 4 : 3;
  for (v = 0; v < H + gap; v += gap) for (u = 0; u < W + gap; u += gap) {
    var gx = u + fl(f.x0 * s) % gap, gy = v + fl(f.y0 * s) % gap;
    var ju = u + fl(hh(gx, gy, 91) * gap) - (fl(f.x0 * s) % gap), jv = v + fl(hh(gx, gy, 93) * gap) - (fl(f.y0 * s) % gap);
    if (ju < 1 || jv < 1 || ju >= W - 1 || jv >= H - 1) continue;
    i = jv * W + ju; var cl = CLS[i];
    if (cl === CL.forest || (cl === CL.swamp && hh(gx, gy, 95) > 0.6) || ((cl === CL.plain || cl === CL.ash_waste) && s >= 4 && fbm((ju / s + f.x0), (jv / s + f.y0), 4, 2, 97) > 0.62 && hh(gx, gy, 98) > 0.35)) {
      var dead = cl !== CL.forest, r0 = tr + (hh(gx, gy, 99) > 0.6 ? 1 : 0) - (dead ? 1 : 0);
      if (dead && cl === CL.swamp && s >= 6 && hh(gx, gy, 96) > 0.7) { snag(ju, jv, rd(3 + s * 0.25)); continue; }
      canopy(ju, jv, max(1, r0), cl === CL.forest ? (CLS[i] === CL.forest && EL[i] > 0.5 ? 1 : 0) : 2);
    }
  }
  // 山：峰頂高光（高程局部極大）
  if (s >= 3) for (v = 2; v < H - 2; v++) for (u = 2; u < W - 2; u++) {
    i = v * W + u; var ccl = CLS[i]; if (ccl !== CL.rock && ccl !== CL.snow_ice) continue;
    var e0 = EL[i]; if (e0 < 0.75 || e0 < EL[i - 1] || e0 < EL[i + 1] || e0 < EL[i - W] || e0 < EL[i + W] || e0 < EL[i - W - 1]) continue;
    P(u, v, ccl === CL.snow_ice ? '#d8cfbd' : '#857f75'); if (ccl === CL.snow_ice) P(u - 1, v + 1, '#aea48f');
  }
  // 灰窯原灰燼地：碎骨與石
  if (s >= 6) for (v = 1; v < H - 1; v += 3) for (u = 1; u < W - 1; u += 3) {
    X = fl(f.x0 * s) + u; Y = fl(f.y0 * s) + v; i = v * W + u;
    if (CLS[i] === CL.ash_waste && hh(X, Y, 101) > 0.975) { P(u, v, '#66615a'); P(u + 1, v, '#1a1814'); }
    else if (CLS[i] === CL.plain && hh(X, Y, 103) > 0.95) { P(u, v, '#34481f'); P(u + 1, v - 1, '#162013'); }
    else if (CLS[i] === CL.swamp && hh(X, Y, 105) > 0.9) { P(u, v, '#3f443a'); P(u, v - 1, '#3f443a'); P(u + 1, v - 2, '#6f7566'); }
  }
  // 大荒碎石
  for (v = 0; v < H; v += 2) for (u = 0; u < W; u += 2) { i = v * W + u; if (CLS[i] === CL.void && hh(u + fl(f.x0 * s), v + fl(f.y0 * s), 107) > 0.985) { P(u, v, '#2e2c29'); P(u + 1, v + 1, '#0a0908'); } }
}
function canopy(x, y, r, kind) {           // kind 0 林、1 高處林（偏暗）、2 沼林
  var pal = kind === 2 ? ['#0e160e', '#1c2415', '#3f443a'] : kind === 1 ? ['#0d1813', '#121c12', '#162a20'] : ['#0d1813', '#162013', '#2a4a3c'];
  for (var j = -r; j <= r; j++) for (var i = -r; i <= r; i++) { if (i * i + j * j > r * r + r * 0.6) continue; P(x + i + 1, y + j + 1, '#0a0908'); }
  for (j = -r; j <= r; j++) for (i = -r; i <= r; i++) { var d = i * i + j * j; if (d > r * r + r * 0.6) continue; P(x + i, y + j, (i + j < -r * 0.6) ? pal[2] : (i + j > r * 0.5) ? pal[0] : pal[1]); }
}
function snag(x, y, h) { for (var k = 0; k < h; k++) P(x, y - k, '#1a1814'); P(x - 1, y - h + 1, '#1a1814'); P(x + 1, y - h + 2, '#1a1814'); P(x + 2, y - h + 1, '#1a1814'); P(x + 1, y + 1, '#0a0908'); }

function rifts(f, s, CLS) {
  // 裂口：點位四周一圈紅橙裂紋（全頁最亮、最戲劇化的地方），越近越密；只在陸地上
  WO.PLIST.forEach(function (p) {
    if (p.type !== '裂口' || !WO.visiblePoint(p)) return;
    var cu = (p.x - f.x0) * s, cv = (p.y - f.y0) * s, Rr = min(46, max(7, 1.6 * s));
    if (cu < -Rr || cv < -Rr || cu > W + Rr || cv > H + Rr) return;
    for (var v = fl(cv - Rr); v <= cv + Rr; v++) for (var u = fl(cu - Rr); u <= cu + Rr; u++) {
      if (u < 0 || v < 0 || u >= W || v >= H) continue;
      var d = sqrt((u - cu) * (u - cu) + (v - cv) * (v - cv)) / Rr; if (d >= 1) continue;
      var k = CLS[v * W + u]; if (k === CL.water || k === CL.void) continue;
      var X = f.x0 + (u + 0.5) / s, Y = f.y0 + (v + 0.5) / s, c = cracks(X, Y, 0.55, 171), t = 0.16 * (1 - d) * (1 - d) * min(1, 6 / s + 0.4);
      if (c < t * 0.3) P(u, v, d < 0.3 ? '#f2c46a' : '#e0863a');
      else if (c < t * 0.7) P(u, v, '#b5382c');
      else if (c < t * 1.3) P(u, v, '#5e1f19');
      else if (bay(u, v) < (1 - d) * 0.35) P(u, v, '#2a1410');
    }
  });
}
function mist(f, s, CLS) {
  // 雲：崑崙丘（紅霧最濃處的雲團）與北山。實心雲塊＋左上受光、右下陰影，邊緣一圈 50% 網點（不用透明）
  var kl = F.flav.kl, bs = F.flav.bs, oc = 3 + (s > 3 ? 1 : 0) + (s > 8 ? 1 : 0), d = 0.9;
  for (var v = 0; v < H; v++) for (var u = 0; u < W; u++) {
    var X = f.x0 + (u + 0.5) / s, Y = f.y0 + (v + 0.5) / s; bw(X, Y);
    var wk = smp(kl), wb = smp(bs); if (wk < 0.25 && wb < 0.25) continue;
    var bias = wk * 0.05 - (wb > wk ? 0.04 : 0);
    var m = fbm(X + 40, Y * 1.5, 8, oc, 121) + bias, T = 0.655;
    if (m < T - 0.025) continue;
    if (m < T && bay(u, v) < 0.5) continue;
    var mu = fbm(X + 40 - d, (Y - d) * 1.5, 8, oc, 121) + bias;
    var col = mu < m - 0.012 ? (m > T + 0.05 ? '#7d8b94' : '#66747e') : mu > m + 0.012 ? '#2a333b' : '#46515a';
    if (m < T) col = '#38434c';
    P(u, v, col);
  }
}
function rivers(f, s, lv) {
  WD.rivers.forEach(function (rv) {
    if (rv.z === 'Z1' && lv === 0) return;
    var pts = chaikin(pairs(rv.p), 3), main = rv.name === '黑水';
    var wpx = lv === 0 ? (main ? 1 : 1) : main ? max(2, 0.38 * s) : max(1, 0.18 * s);
    var smp2 = walk(pts, 0.25 / s);
    var amp = lv === 0 ? 0 : 0.7;
    var col = '#2a3944', hi = '#3f5866', bank = '#0b1118';
    smp2.forEach(function (q, k) {
      var off = amp ? (fbm(q[2] * 1.0, k * 0 + 3.3, 2.5, 3, 131) - 0.5) * amp * 2 + (s >= 6 ? (fbm(q[2] * 4, 7.7, 1, 2, 133) - 0.5) * 0.25 : 0) : 0;
      var X = q[0] + q[3] * off, Y = q[1] + q[4] * off, u = (X - f.x0) * s, v = (Y - f.y0) * s, r = wpx / 2;
      if (u < -wpx || v < -wpx || u > W + wpx || v > H + wpx) return;
      for (var j = fl(-r - 1); j <= r + 1; j++) for (var i = fl(-r - 1); i <= r + 1; i++) { var d = sqrt(i * i + j * j); if (d <= r + 0.6 && d > r - 0.4 && wpx >= 2) P(u + i, v + j, bank); }
    });
    smp2.forEach(function (q, k) {
      var off = amp ? (fbm(q[2] * 1.0, 3.3, 2.5, 3, 131) - 0.5) * amp * 2 + (s >= 6 ? (fbm(q[2] * 4, 7.7, 1, 2, 133) - 0.5) * 0.25 : 0) : 0;
      var X = q[0] + q[3] * off, Y = q[1] + q[4] * off, u = (X - f.x0) * s, v = (Y - f.y0) * s, r = wpx / 2;
      if (u < -wpx || v < -wpx || u > W + wpx || v > H + wpx) return;
      if (wpx < 2) { P(u, v, col); return; }
      for (var j = fl(-r); j <= r; j++) for (var i = fl(-r); i <= r; i++) if (sqrt(i * i + j * j) <= r - 0.3) P(u + i, v + j, (i + j < -r * 0.5 && wpx >= 3) ? hi : col);
    });
  });
}

function roads(f, s, lv, CLS) {
  WD.roads.forEach(function (rd0) {
    var main = rd0.k === '官道', pts = chaikin(pairs(rd0.p).map(function (a) { return [a[0], a[1]]; }), 2);
    var sm = walk(pts, 0.5 / s), col = main ? '#a59c88' : '#7b735f';
    var wid = lv === 2 && main ? 2 : 1;
    sm.forEach(function (q, k) {
      var wob = lv === 2 ? (fbm(q[2], 5.5, 1.5, 2, 141) - 0.5) * 0.35 : 0;
      var u = fl((q[0] + q[3] * wob - f.x0) * s), v = fl((q[1] + q[4] * wob - f.y0) * s);
      var dash = main ? true : lv === 2 ? ((fl(q[2] * s) % 4) < 3) : ((fl(q[2] * s) % 3) < 2);
      if (!dash) return;
      if (u < 0 || v < 0 || u >= W || v >= H || CLS[v * W + u] === CL.water || CLS[v * W + u] === CL.void) return;   // 不畫在海上
      P(u + 1, v + 1, INK); if (wid === 2) { P(u + 2, v + 1, INK); P(u + 1, v + 2, INK); }
      P(u, v, col); if (wid === 2) { P(u + 1, v, col); P(u, v + 1, col); P(u + 1, v + 1, col); }
    });
  });
}

function territory(f, s, lv, CLS) {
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
    if (m.kind === 'rift') { R(m.x - 1, m.y - 1, 3, 3, INK); P(m.x, m.y, '#f4c552'); P(m.x - 1, m.y, '#e07a2a'); P(m.x + 1, m.y, '#b5382c'); P(m.x, m.y - 1, '#e07a2a'); }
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
function edge() {
  for (var v = 0; v < H; v++) for (var u = 0; u < W; u++) {
    var d = min(u, v, W - 1 - u, H - 1 - v); if (d > 3) continue;
    var b = bay(u, v), th = d === 0 ? 1 : d === 1 ? 0.75 : d === 2 ? 0.5 : 0.25;
    if (b < th) P(u, v, '#0a0908');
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
// 只預算 Z0 欄位、一步一個閒置回呼（每步幾毫秒，不造成長幀）；頁面本身等第一次看到才畫
var idle = window.requestIdleCallback || function (fn) { return setTimeout(function () { fn({ timeRemaining: function () { return 8; } }); }, 50); };
function warm(dl) { try { while (fieldStep()) { if (!dl || dl.timeRemaining() < 12) { idle(warm); return; } } } catch (e) { /* 預算失敗不影響遊戲，畫圖時會再算 */ } }
idle(warm);

window.SHL_WORLDMAP = { ensure: ensure, layout: layout, spriteSize: spriteSize, stats: function () { var o = {}; for (var k in STATS) o[k] = STATS[k]; if (F) o.fields = rd(F.ms); return o; }, cached: function () { return Object.keys(CACHE); } };

/* ---------- 擴充場景登錄表 ---------- */
var base = window.SHL_SCENES || {}, own = Object.prototype.hasOwnProperty, out = {}, key;
for (key in base) if (own.call(base, key)) out[key] = base[key];
var WIDS = Object.keys(WO.PAGES).map(function (p) { return 'wm_' + p.replace(/[^A-Za-z0-9]/g, '_'); });
out.has = function (id) { return WIDS.indexOf(id) >= 0 || own.call(CACHE, id) || (typeof base.has === 'function' ? !!base.has(id) : false); };
out.list = function () { var a = (typeof base.list === 'function') ? base.list().slice() : []; WIDS.forEach(function (w) { if (a.indexOf(w) < 0) a.push(w); }); return a; };
out.size = function (id) { return WIDS.indexOf(id) >= 0 ? [796, 560] : (typeof base.size === 'function' ? base.size(id) : null); };
window.SHL_SCENES = out;
})();
