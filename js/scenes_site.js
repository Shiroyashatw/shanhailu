/* 山海錄 — 地點模板的場景組裝器（DEV-NODE；SPEC-NODE 3.4）。須在 js/sites.js 之後、js/ui.js 之前載入；本檔自足。
 * 一個地點的場景＝分區底圖（5 張）＋擺件組（14 組，依 D.SITES 的 look），兩層疊成 .sc-site_<id>：
 *   底圖 398×202 不透明；擺件是同尺寸的透明層，擺在固定格位上（格位與 js/sites.js 的 BSLOT／GSLOT 對齊：
 *   擺件格 1、2 是建築的點擊範圍，採集格與篝火位要留空地）。
 * 作法同 scenes_map.js：整數矩形填色、種子亂數、網點過渡，無漸層、無外部圖檔；以 2× pixelated 顯示。
 * 有手畫 wild_<id> 的地點不用這裡（ui.js 先找 wild_<id>）。 */
(function () {
'use strict';
if (typeof document === 'undefined') return;
var now = function () { return (typeof performance !== 'undefined') ? performance.now() : Date.now(); };
var T0 = now();
var W = 398, H = 202, D = null, CC = {}, URLS = {};
var fl = Math.floor, rd = Math.round, sin = Math.sin, cos = Math.cos, PI = Math.PI, abs = Math.abs, sqrt = Math.sqrt, min = Math.min, max = Math.max;
var KK = '#0a0908';
var WD0 = '#1f1610', WD1 = '#2b1f16', WD2 = '#3b2a1c', WD3 = '#4d3724', WD4 = '#634a30', WD5 = '#7d6040';
var RD1 = '#8c2c22', RD2 = '#5e1f19', RED = '#b5382c';
var BN0 = '#4e493d', BN1 = '#6f6858', BN2 = '#8f8672', BN3 = '#aea48f';
var ST = ['#141310', '#24221e', '#35322c', '#4a463e', '#625d53'];   // 石：暗→亮

/* ---------- 基礎繪圖（含透明度：擺件層從全透明開始，疊色照 over 合成） ---------- */
function rgb(c) { var v = CC[c]; if (!v) { var n = parseInt(c.slice(1), 16); v = CC[c] = [n >> 16 & 255, n >> 8 & 255, n & 255]; } return v; }
function R(x, y, w, h, c, a) {
  x = rd(x); y = rd(y); w = rd(w); h = rd(h);
  var x1 = x + w, y1 = y + h; if (x < 0) x = 0; if (y < 0) y = 0; if (x1 > W) x1 = W; if (y1 > H) y1 = H;
  if (x1 <= x || y1 <= y) return;
  var v = rgb(c), i, xx, yy;
  if (a === undefined) a = 1;
  for (yy = y; yy < y1; yy++) {
    i = (yy * W + x) * 4;
    for (xx = x; xx < x1; xx++) {
      if (a >= 1) { D[i] = v[0]; D[i + 1] = v[1]; D[i + 2] = v[2]; D[i + 3] = 255; }
      else {
        var da = D[i + 3] / 255, oa = a + da * (1 - a);
        D[i] = (v[0] * a + D[i] * da * (1 - a)) / oa; D[i + 1] = (v[1] * a + D[i + 1] * da * (1 - a)) / oa; D[i + 2] = (v[2] * a + D[i + 2] * da * (1 - a)) / oa; D[i + 3] = oa * 255;
      }
      i += 4;
    }
  }
}
function P(x, y, c, a) { R(x, y, 1, 1, c, a); }
function rng(s) { return function () { s |= 0; s = s + 0x6D2B79F5 | 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function Dz(x, y, w, h, c, m, a) {
  x = rd(x); y = rd(y); w = rd(w); h = rd(h);
  for (var j = y; j < y + h; j++) for (var i = x; i < x + w; i++) {
    var q = (j & 1) ? ((i & 3) === 2) : ((i & 3) === 0);
    if (m === 2 ? ((i + j) & 1) === 0 : m === 1 ? q : !q) R(i, j, 1, 1, c, a);
  }
}
function bands(x, y, w, h, cols) {
  var n = cols.length, bh = h / n;
  for (var k = 0; k < n; k++) {
    var y0 = rd(y + k * bh), y1 = rd(y + (k + 1) * bh);
    R(x, y0, w, y1 - y0, cols[k]);
    if (k > 0) { Dz(x, y0 - 2, w, 1, cols[k], 1); Dz(x, y0 - 1, w, 1, cols[k], 2); Dz(x, y0, w, 1, cols[k - 1], 1); }
  }
}
function E(cx, cy, rx, ry, c, a, m) {
  cx = rd(cx); cy = rd(cy); rx = rd(rx); ry = rd(ry);
  for (var dy = -ry; dy <= ry; dy++) {
    var hw = fl(rx * sqrt(max(0, 1 - (dy * dy) / ((ry + 0.5) * (ry + 0.5)))) + 0.5);
    if (m) Dz(cx - hw, cy + dy, 2 * hw + 1, 1, c, m, a); else R(cx - hw, cy + dy, 2 * hw + 1, 1, c, a);
  }
}
function L(x0, y0, x1, y1, c, t, a) {
  x0 = rd(x0); y0 = rd(y0); x1 = rd(x1); y1 = rd(y1); t = t || 1;
  var dx = abs(x1 - x0), dy = abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, e = dx - dy, e2;
  for (;;) { R(x0, y0, t, t, c, a); if (x0 === x1 && y0 === y1) break; e2 = 2 * e; if (e2 > -dy) { e -= dy; x0 += sx; } if (e2 < dx) { e += dx; y0 += sy; } }
}
function T(y0, y1, l0, r0, l1, r1, c, a) { var n = y1 - y0; for (var j = 0; j <= n; j++) { var t = n ? j / n : 0, l = rd(l0 + (l1 - l0) * t), r = rd(r0 + (r1 - r0) * t); R(l, y0 + j, r - l, 1, c, a); } }
function prof(r, n, base, amp, rough) {
  var a = [], p1 = r() * 7, p2 = r() * 7, p3 = r() * 7, w = 0;
  for (var i = 0; i < n; i++) { w = (w + (r() - 0.5) * rough) * 0.9; a.push(rd(base + sin(i / 37 + p1) * amp + sin(i / 13 + p2) * amp * 0.4 + sin(i / 5 + p3) * amp * 0.12 + w)); }
  return a;
}
function hill(pf, yb, c, edge) { for (var x = 0; x < W; x++) { R(x, pf[x], 1, yb - pf[x], c); if (edge) P(x, pf[x], edge); } }
function mist(r, y, h, c, a) {
  for (var j = 0; j < h; j++) {
    var d = abs(j - (h - 1) / 2) / (h / 2), al = a * (d < 0.45 ? 0.55 : 0.28), x = -fl(r() * 30);
    while (x < W) { var len = 24 + fl(r() * 80), xs = max(x, 0); R(xs, y + j, min(x + len, W) - xs, 1, c, al); x += len + fl(r() * 30 * (d + 0.2)); }
  }
}
function rock(cx, yb, w, h, pal) {               // 平頂稜角岩：pal=[暗, 中, 亮]
  cx = rd(cx); yb = rd(yb); w = max(2, rd(w)); h = max(1, rd(h));
  for (var j = 0; j < h; j++) {
    var t = (j + 1) / h, hw = max(1, rd(w / 2 * min(1, 0.32 + 0.75 * Math.pow(t, 0.7)))), l = cx - hw - rd((1 - t) * w * 0.1), y = yb - h + j;
    var bx = rd(l + hw * 1.35 + (j - h / 2) * 0.35);
    R(l, y, 2 * hw, 1, pal[1]);
    if (bx < l + 2 * hw) R(bx, y, l + 2 * hw - bx, 1, pal[0]);
    if (j < h * 0.3) R(l, y, max(1, min(bx, l + 2 * hw) - l), 1, pal[2]); else P(l, y, pal[2]);
  }
}
function dtree(r, x, y, len, ang, th, c, depth) {
  var x2 = x + cos(ang) * len, y2 = y + sin(ang) * len; L(x, y, x2, y2, c, th);
  if (depth > 0) { var n = 2 + (r() < 0.3 ? 1 : 0); for (var i = 0; i < n; i++) dtree(r, x + (x2 - x) * (0.6 + r() * 0.4), y + (y2 - y) * (0.6 + r() * 0.4), len * (0.55 + r() * 0.25), ang + (r() - 0.5) * 1.5, max(1, th - 1), c, depth - 1); }
}
function shadow(cx, yb, rx) { E(cx, yb, rx, 2, KK, 0.45); }
function tuft(x, y, h, c, c2) { L(x, y, x - 1, y - h, c); L(x + 1, y, x + 2, y - h + 1, c2); L(x + 2, y, x + 4, y - h + 2, c); }

/* 格位（原生座標）：擺件格 1–6 的地面中心；採集格與篝火只用來避開 */
var SL = { 1: [279, 100], 2: [111, 100], 3: [195, 84], 4: [360, 92], 5: [24, 198], 6: [390, 130] };
var GS = [[60, 131], [150, 150], [235, 131], [310, 150], [362, 161]];
function clear(x, y) { for (var i = 0; i < GS.length; i++) if (abs(x - GS[i][0]) < 16 && y > GS[i][1] - 14 && y < GS[i][1] + 26) return false; return true; }

/* ================= 5 張分區底圖 ================= */
function ground(r, cols, speck, horizonY) {
  bands(0, horizonY, W, H - horizonY, cols);
  for (var i = 0; i < 700; i++) { var x = fl(r() * W), y = horizonY + 2 + fl(r() * (H - horizonY - 2)); P(x, y, speck[fl(r() * speck.length)]); }
}
function baseGd(r) {          // 官道帶：黃土與官道邊
  bands(0, 0, W, 76, ['#0d0c0e', '#121114', '#191618', '#221c19', '#2c2219', '#38291a', '#45311c']);
  hill(prof(r, W, 50, 9, 2), 78, '#1c1a1a'); mist(r, 60, 5, '#4a3e30', 0.3);
  hill(prof(r, W, 64, 5, 2), 78, '#231d16', '#30281d');
  ground(r, ['#2e2516', '#2a2214', '#251e12', '#201a10', '#1b160e', '#16120c'], ['#3a2f1c', '#141009', '#33291a'], 76);
  // 官道：自左遠方斜到右前方，兩側車轍
  for (var y = 80; y < H; y++) { var t = (y - 80) / (H - 80), c = 150 + 120 * t, hw = 14 + 60 * t; R(c - hw, y, hw * 2, 1, y < 120 ? '#3a301d' : '#362c1b'); Dz(c - hw, y, 3, 1, '#211a10', 2); Dz(c + hw - 3, y, 3, 1, '#211a10', 2); if (y % 2) { P(rd(c - hw * 0.4), y, '#2a2114'); P(rd(c + hw * 0.35), y, '#2a2114'); } }
  for (var i = 0; i < 40; i++) { var x = fl(r() * W), yy = 82 + fl(r() * 110); if (clear(x, yy)) tuft(x, yy, 3 + fl(r() * 3), '#3d3a22', '#2a2817'); }
}
function baseYj(r) {          // 野徑藥林：林下
  bands(0, 0, W, 80, ['#0a0c0b', '#0c0f0d', '#0f1310', '#131813', '#171d16', '#1b2219']);
  for (var x = 4; x < W; x += 14 + fl(r() * 18)) { var w = 3 + fl(r() * 5), c = r() < 0.5 ? '#0b0d0b' : '#101410'; R(x, 0, w, 84, c); P(x, 20 + fl(r() * 40), '#1d241b'); R(x, 0, 1, 84, '#171d16'); }
  for (var k = 0; k < 26; k++) E(fl(r() * W), fl(r() * 20), 18 + r() * 20, 8 + r() * 8, r() < 0.5 ? '#0e130e' : '#121a12', 1, 2);
  mist(r, 50, 8, '#5d7a68', 0.18); mist(r, 72, 6, '#5d7a68', 0.14);
  ground(r, ['#182016', '#161d14', '#141a12', '#121710', '#10140e', '#0d110c'], ['#22301d', '#0a0d09', '#2c3b22'], 80);
  for (var i = 0; i < 70; i++) { var gx = fl(r() * W), gy = 84 + fl(r() * 116); if (clear(gx, gy)) tuft(gx, gy, 3 + fl(r() * 4), '#2c3d22', '#1d2a17'); }
}
function baseYk(r) {          // 窯礦坡：赭石坡與礦渣
  bands(0, 0, W, 72, ['#0e0b0a', '#140f0d', '#1c1410', '#271a12', '#342014', '#432716']);
  var pf = []; for (var x = 0; x < W; x++) pf.push(rd(30 + x * 0.09 + sin(x / 23) * 4 + sin(x / 7) * 1.5));
  hill(pf.map(function (v) { return W - v > 0 ? v + 10 : v; }), 80, '#2b1a10', '#3f2716');
  for (var y = 30; y < 80; y += 4) for (var xx = 0; xx < W; xx += 9) if (pf[xx] + 10 < y && r() < 0.3) R(xx, y, 5, 1, '#22150d');
  ground(r, ['#33200f', '#2e1d0e', '#29190d', '#23160c', '#1e130a', '#191009'], ['#46301a', '#141110', '#2a2726', '#3a3633'], 78);
  for (var i = 0; i < 46; i++) { var sx = fl(r() * W), sy = 84 + fl(r() * 112); if (clear(sx, sy)) rock(sx, sy, 3 + r() * 4, 1 + r() * 2, ['#151413', '#242220', '#3a3633']); }
}
function baseFz(r) {          // 腐沼塚地：黑水與枯樹
  bands(0, 0, W, 78, ['#0a0b0b', '#0d0f0f', '#111413', '#151917', '#1a1f1b', '#1e231e']);
  hill(prof(r, W, 60, 6, 2), 80, '#141815', '#1d221d');
  for (var k = 0; k < 7; k++) { var tx = 14 + fl(r() * 370), tb = 70 + fl(r() * 8); L(tx, tb, tx + (r() - 0.5) * 4, tb - 30 - r() * 20, '#0b0c0b', 2); dtree(r, tx, tb - 30, 10 + r() * 8, -PI / 2 + (r() - 0.5), 1, '#0b0c0b', 2); }
  mist(r, 58, 10, '#6d7a70', 0.2);
  ground(r, ['#191c16', '#171a14', '#151712', '#121410', '#10120e', '#0d0f0c'], ['#232a1d', '#0a0b09', '#2a2f22'], 78);
  for (var i = 0; i < 9; i++) { var px = fl(r() * W), py = 86 + fl(r() * 104), rx = 12 + r() * 26; if (!clear(px, py)) continue; E(px, py, rx, 2 + r() * 3, '#07090a'); R(px - rx * 0.5, py - 1, rx * 0.6, 1, '#1c2628'); P(px + rx * 0.3, py, '#2a3436'); }
  for (var j = 0; j < 30; j++) { var rx2 = fl(r() * W), ry2 = 84 + fl(r() * 114); if (clear(rx2, ry2)) { P(rx2, ry2, '#2e3a24'); P(rx2, ry2 - 1, '#2e3a24'); P(rx2, ry2 - 2, '#3e4b2c'); P(rx2 + 2, ry2, '#2e3a24'); P(rx2 + 2, ry2 - 1, '#3e4b2c'); } }
}
function baseSj(r) {          // 獸徑裂口：碎石與紅霧
  bands(0, 0, W, 74, ['#0e0909', '#140b0b', '#1c0e0d', '#26110f', '#311512', '#3a1813']);
  hill(prof(r, W, 46, 12, 3), 80, '#1d1110', '#2b1714'); mist(r, 40, 10, '#8c2230', 0.18);
  hill(prof(r, W, 62, 7, 2), 80, '#170f0e', '#22140f'); mist(r, 66, 8, '#8c2230', 0.16);
  ground(r, ['#241815', '#211613', '#1d1411', '#19110f', '#150f0d', '#120d0b'], ['#3a2a25', '#0c0908', '#4a3a33', '#2d211d'], 78);
  for (var i = 0; i < 60; i++) { var sx = fl(r() * W), sy = 82 + fl(r() * 114); if (clear(sx, sy)) rock(sx, sy, 2 + r() * 5, 1 + r() * 3, ['#120d0c', '#2a201c', '#45372f']); }
  mist(r, 120, 6, '#8c2230', 0.06);
}
function baseAlley(r) {       // DEV-BLACK 第 6 張：巷弄（渡陰關後巷）：兩側高牆、窄天、石板地
  bands(0, 0, W, 40, ['#08080a', '#0b0b0e', '#0e0e12']);
  R(0, 0, 110, 150, '#17140f'); R(288, 0, 110, 150, '#15120e');
  for (var y = 6; y < 150; y += 9) { for (var x = 0; x < 110; x += 18) R(x + (y % 2) * 9, y, 16, 1, '#0d0b08'); for (var x2 = 288; x2 < W; x2 += 18) R(x2 + (y % 2) * 9, y, 16, 1, '#0c0a07'); }
  T(40, 150, 110, 288, 60, 338, '#1a1712');
  ground(r, ['#23201a', '#1f1c17', '#1b1914', '#181611', '#14120e', '#100f0b'], ['#2c2820', '#0d0c09', '#34302a'], 150);
  for (var j = 0; j < 9; j++) R(0, 152 + j * 6, W, 1, '#15130f');
}
var BASES = { gd: [baseGd, 1701], yj: [baseYj, 1702], yk: [baseYk, 1703], fz: [baseFz, 1704], sj: [baseSj, 1705], alley: [baseAlley, 1706] };

/* ================= 14 組擺件 ================= */
function herbClump(x, y, s, hi) {   // 藥叢：一團葉子帶亮葉
  E(x, y - 4 * s, 7 * s, 4 * s, '#1a2a17'); E(x - 1, y - 5 * s, 5 * s, 3 * s, '#2b4223');
  for (var i = -3; i <= 3; i++) { L(x + i * 2 * s, y, x + i * 3 * s, y - (6 + abs(i % 2) * 3) * s, i < 0 ? '#3f5f2c' : '#2b4223'); P(x + i * 3 * s, y - (6 + abs(i % 2) * 3) * s - 1, hi); }
  shadow(x, y + 1, 8 * s);
}
function lookHerb(r) {
  var a = SL[1], b = SL[2], c = SL[3], d = SL[4];
  for (var i = 0; i < 14; i++) tuft(c[0] - 46 + i * 7, c[1] + (i % 3), 7 + (i % 2) * 3, '#33482a', '#22321d');   // 草叢
  herbClump(a[0], a[1], 2.4, '#9a3a2e'); herbClump(a[0] - 34, a[1] + 3, 1.6, '#98b85a'); herbClump(a[0] + 30, a[1] + 1, 1.3, '#9a3a2e'); herbClump(d[0], d[1], 1.6, '#98b85a');   // 藥叢
  rock(b[0], b[1], 44, 20, ST.slice(1)); rock(b[0] + 26, b[1] + 3, 18, 9, ST); shadow(b[0] + 4, b[1] + 1, 18);           // 石塊
}
// DEV-ART2-d：岩壁礦脈、坑口木架、礦渣拆成三件（lookOre 照舊三件疊起來；地方場景各取一件當立牌）
function oreWall(c, r) {   // 岩壁礦脈：背景一面赭岩，銅綠與鐵鏽的脈
  var x, y;
  rock(c[0], c[1], 120, 48, ['#22150d', '#3a2416', '#5a3a22']); rock(c[0] + 44, c[1] + 2, 50, 26, ['#1d120c', '#33200f', '#4d3220']);
  for (y = c[1] - 40; y < c[1] - 2; y += 6) for (x = c[0] - 44; x < c[0] + 36; x += 11) if (r() < 0.5) R(x + (y % 4), y, 6, 1, '#22150d');
  L(c[0] - 30, c[1] - 34, c[0] + 10, c[1] - 8, '#b26a3a'); L(c[0] - 26, c[1] - 34, c[0] + 14, c[1] - 9, '#6b3a1f'); L(c[0] + 6, c[1] - 30, c[0] + 26, c[1] - 14, '#5f9a7a');
  for (x = 0; x < 8; x++) P(c[0] - 28 + x * 5, c[1] - 32 + x * 3, '#dd9a5e');
}
function pitFrame(a) {     // 坑口木架
  R(a[0] - 22, a[1] - 40, 44, 40, '#0a0807'); E(a[0], a[1] - 40, 22, 6, '#0a0807');
  R(a[0] - 26, a[1] - 42, 5, 42, WD3); R(a[0] - 26, a[1] - 42, 1, 42, WD5); R(a[0] + 21, a[1] - 42, 5, 42, WD2);
  R(a[0] - 30, a[1] - 46, 60, 5, WD3); R(a[0] - 30, a[1] - 46, 60, 1, WD5); R(a[0] - 30, a[1] - 42, 60, 1, WD1);
  L(a[0] - 21, a[1] - 41, a[0] - 8, a[1] - 28, WD2, 2); P(a[0] + 10, a[1] - 20, '#e0863a'); P(a[0] + 10, a[1] - 21, '#f2c46a');   // 斜撐、坑裡一點燈
  R(a[0] - 18, a[1] - 3, 36, 3, '#1d1713'); L(a[0] - 40, a[1] + 2, a[0] + 40, a[1] + 2, '#2b2420');                                   // 軌枕
}
function slag(b, r) {      // 礦渣
  for (var x = 0; x < 30; x++) { var px = b[0] - 22 + fl(r() * 44), py = b[1] - fl(r() * (12 - abs(px - b[0]) * 0.45)); rock(px, py + 2, 3 + r() * 4, 2 + r() * 2, ['#131211', '#262321', '#3d3935']); }
  shadow(b[0], b[1] + 2, 24);
}
function lookOre(r) { oreWall(SL[3], r); pitFrame(SL[1]); slag(SL[2], r); }
function bonePile(x, y, n, r) { for (var i = 0; i < n; i++) { var a = r() * PI, l = 4 + r() * 8, bx = x + (r() - 0.5) * n * 1.4, by = y - r() * n * 0.5; L(bx, by, bx + cos(a) * l, by - sin(a) * l * 0.5, r() < 0.5 ? BN2 : BN1); P(bx, by, BN3); } }
function lookBone(r) {
  var a = SL[1], b = SL[2];
  E(a[0], a[1] - 4, 30, 9, '#2a2620'); E(a[0] - 4, a[1] - 7, 22, 6, '#3a352c'); bonePile(a[0], a[1] - 2, 46, r); bonePile(a[0] - 10, a[1] - 6, 20, r); shadow(a[0], a[1] + 2, 32);
  R(a[0] - 4, a[1] - 18, 7, 6, BN3); R(a[0] - 3, a[1] - 15, 2, 2, KK); R(a[0] + 1, a[1] - 15, 2, 2, KK); R(a[0] - 3, a[1] - 12, 5, 1, BN1);   // 一顆頭骨
  for (var i = 0; i < 4; i++) { var x = b[0] - 30 + i * 18, h = 20 + fl(r() * 14), lean = (r() - 0.5) * 6; L(x, b[1], x + lean, b[1] - h, '#5a5f64', 2); L(x, b[1], x + lean, b[1] - h, '#8a9096'); P(x + lean, b[1] - h, '#b8bec2'); R(x - 3, b[1] - 4, 7, 1, WD3); shadow(x, b[1] + 1, 4); }   // 斷刃
}
function reeds(x, y, n, r) { for (var i = 0; i < n; i++) { var rx = x + (r() - 0.5) * n * 2, h = 10 + r() * 14; L(rx, y, rx + (r() - 0.5) * 3, y - h, r() < 0.5 ? '#4a5a2e' : '#33421f'); if (r() < 0.5) { R(rx, y - h - 3, 2, 4, '#6b5a30'); P(rx, y - h - 3, '#93803f'); } } }
function lookWater(r) {
  var c = SL[3];
  E(c[0], c[1] + 22, 120, 12, '#0b1214'); E(c[0], c[1] + 21, 110, 9, '#122024');
  for (var i = 0; i < 14; i++) { var x = c[0] - 90 + fl(r() * 180), y = c[1] + 14 + fl(r() * 14); R(x, y, 6 + fl(r() * 14), 1, '#2c4448'); }
  for (var k = 0; k < 6; k++) E(c[0] - 70 + k * 28, c[1] + 22 + (k % 2) * 3, 3, 1, '#5e1f19');   // 水裡一團團暗紅（沼蛭）
  reeds(SL[1][0], SL[1][1], 12, r); reeds(SL[2][0], SL[2][1], 10, r); reeds(SL[4][0], SL[4][1], 6, r);
}
function hut(x, y, w, h, r, smoke) {   // 矮棚：草頂、土牆、門
  shadow(x, y + 1, w * 0.6);
  R(x - w / 2, y - h, w, h, '#3a2a1a'); R(x - w / 2, y - h, 2, h, '#4d3724'); R(x + w / 2 - 6, y - h, 6, h, '#2b1f16');
  for (var j = 0; j < 4; j++) R(x - w / 2, y - h + 5 + j * 6, w, 1, '#2b1f16');
  R(x - 6, y - h * 0.65, 12, h * 0.65, '#0d0a08'); R(x - 7, y - h * 0.65 - 1, 14, 1, WD4);
  P(x - w / 2 + 8, y - h + 8, '#e0863a'); P(x - w / 2 + 9, y - h + 8, '#f2c46a');   // 窗裡的火光
  for (var k = 0; k < 10; k++) T(y - h - 12 + k, y - h - 11 + k, x - w / 2 + 10 - k * 1.6, x + w / 2 - 10 + k * 1.6, x - w / 2 + 10 - k * 1.6 - 1, x + w / 2 - 10 + k * 1.6 + 1, k < 3 ? '#93803f' : k < 7 ? '#6b5a30' : '#4a3d22');
  for (var t = 0; t < 12; t++) P(x - w / 2 + 6 + fl(r() * (w - 12)), y - h - 8 + fl(r() * 8), '#2e2616');
  if (smoke) { var sx = x + w / 2 - 14; R(sx, y - h - 18, 5, 8, '#24221e'); R(sx, y - h - 18, 5, 1, '#35322c'); for (var s = 0; s < 18; s++) E(sx + 2 + sin(s / 3) * 3 + s * 0.6, y - h - 22 - s * 2.4, 2 + s * 0.25, 1.5, '#6f7566', 0.18); }
}
function lookHut(r) {
  hut(SL[1][0], SL[1][1], 70, 30, r, true);
  hut(SL[2][0] + 18, SL[2][1], 44, 22, r, false);
  rack(SL[2][0] - 28, SL[2][1]);
}
function rack(x, y) {   // 晾架：竹竿上晾著布與草
  R(x - 14, y - 26, 2, 26, WD4); R(x + 14, y - 26, 2, 26, WD3); R(x - 16, y - 27, 34, 2, WD5);
  R(x - 11, y - 25, 7, 12, '#6f7566'); R(x - 2, y - 25, 6, 9, '#a59c88'); R(x + 6, y - 25, 6, 14, '#5e1f19'); shadow(x, y + 1, 16);
}
function lookPavilion(r) {
  var x = SL[1][0], y = SL[1][1];
  shadow(x, y + 1, 40);
  R(x - 36, y - 4, 72, 4, ST[2]); R(x - 36, y - 4, 72, 1, ST[4]);
  [-30, -10, 10, 28].forEach(function (o) { R(x + o, y - 34, 3, 30, WD3); P(x + o, y - 34, WD5); });
  R(x - 26, y - 14, 52, 3, WD4); R(x - 26, y - 14, 52, 1, WD5);   // 長凳
  for (var k = 0; k < 9; k++) R(x - 44 + k * 0.5 - (k > 6 ? (k - 6) * 3 : 0), y - 42 + k, 88 - k + (k > 6 ? (k - 6) * 6 : 0), 1, k < 2 ? '#46515a' : k < 6 ? '#323b44' : '#222930');
  P(x - 48, y - 33, '#46515a'); P(x + 46, y - 33, '#323b44'); R(x - 2, y - 46, 4, 4, '#323b44');
}
function stele(x, y, w, h) {
  shadow(x, y + 1, w);
  R(x - w / 2 - 4, y - 6, w + 8, 6, ST[1]); R(x - w / 2 - 4, y - 6, w + 8, 1, ST[3]);
  R(x - w / 2, y - h, w, h - 6, ST[2]); R(x - w / 2, y - h, 2, h - 6, ST[4]); R(x + w / 2 - 3, y - h, 3, h - 6, ST[1]);
  E(x, y - h, w / 2, 3, ST[2]); P(x - w / 2 + 2, y - h - 1, ST[4]);
  for (var j = 0; j < 4; j++) R(x - 3, y - h + 6 + j * 5, 6, 1, ST[1]);   // 刮花的字
}
function lookStone(r) {
  stele(SL[1][0], SL[1][1], 22, 56);
  var x = SL[2][0], y = SL[2][1];
  rock(x, y, 50, 26, ST.slice(1)); shadow(x, y + 1, 28);
  L(x - 8, y - 9, x + 6, y - 9, ST[0], 2); L(x + 6, y - 9, x + 2, y - 13, ST[0]); L(x + 6, y - 9, x + 2, y - 5, ST[0]);   // 刻著的箭頭
  for (var i = 0; i < 5; i++) tuft(SL[1][0] - 20 + i * 9, SL[1][1] + 1, 4, '#3d3a22', '#2a2817');
}
function lookBridge(r) {
  var y0 = SL[3][1] + 6;
  R(0, y0, W, 16, '#0c1214'); R(0, y0, W, 1, '#24343a'); R(0, y0 + 15, W, 1, '#1a2326');
  for (var i = 0; i < 30; i++) R(fl(r() * W), y0 + 3 + fl(r() * 11), 5 + fl(r() * 12), 1, r() < 0.5 ? '#2b3c40' : '#3e3626');   // 混濁的水
  var x = SL[3][0];
  R(x - 46, y0 - 6, 92, 6, ST[2]); R(x - 46, y0 - 6, 92, 1, ST[4]); R(x - 46, y0 - 1, 92, 1, ST[1]);
  for (var k = -46; k <= 46; k += 2) { var dh = rd(8 * (1 - (k / 46) * (k / 46))); if (dh > 0) R(x + k, y0, 2, 16 - dh * 1.4, ST[2]); }
  E(x, y0 + 16, 24, 9, '#0a0e10'); R(x - 46, y0 - 12, 3, 6, ST[3]); R(x + 43, y0 - 12, 3, 6, ST[1]); R(x - 46, y0 - 11, 92, 1, ST[2]);
}
function lookBeacon(r) {
  var x = SL[1][0], y = SL[1][1];
  shadow(x, y + 1, 30);
  T(y - 48, y, x - 18, x + 18, x - 26, x + 26, ST[2]); T(y - 48, y, x - 18, x - 10, x - 26, x - 18, ST[3]); T(y - 48, y, x + 10, x + 18, x + 18, x + 26, ST[1]);
  for (var j = 0; j < 9; j++) { R(x - 24 + j, y - 6 - j * 5, 48 - j * 2, 1, ST[1]); for (var k = 0; k < 6; k++) P(x - 20 + k * 8 + (j % 2) * 4, y - 8 - j * 5, ST[0]); }
  R(x - 20, y - 54, 40, 6, '#1a1210'); R(x - 20, y - 54, 40, 1, '#3a2a1c'); for (var i = 0; i < 8; i++) P(x - 18 + i * 5, y - 55 - (i % 3), '#0a0807');   // 燒焦的台頂
  R(x - 4, y - 14, 8, 14, '#0d0a08');
}
function pole(x, y, h, r) {
  R(x, y - h, 2, h, WD4); P(x, y - h, WD5); shadow(x, y + 1, 5);
  for (var i = 0; i < 3; i++) { var yy = y - h + 3 + i * 4; for (var k = 0; k < 12 + i * 3; k++) P(x + 2 + k, yy + rd(sin(k / 2 + i) * 1.2), k > 9 ? '#a59c88' : '#d8cfbd', k > 12 ? 0.6 : 1); }
}
function lookPole(r) { pole(SL[1][0], SL[1][1], 56, r); pole(SL[3][0], SL[3][1], 34, r); pole(SL[4][0], SL[4][1], 26, r); pole(SL[2][0] + 20, SL[2][1], 40, r); }
function lookTrail(r) {
  var c = SL[4];
  rock(c[0], c[1], 90, 54, ['#1a1513', '#2e2622', '#4a3e37']);   // 刮痕岩壁
  for (var i = 0; i < 4; i++) { L(c[0] - 24 + i * 5, c[1] - 40, c[0] - 16 + i * 5, c[1] - 18, '#0a0807', 2); L(c[0] - 23 + i * 5, c[1] - 40, c[0] - 15 + i * 5, c[1] - 18, '#5a4a40'); }
  var b = SL[2]; rock(b[0], b[1], 40, 20, ST.slice(1)); for (var j = 0; j < 3; j++) L(b[0] - 10 + j * 5, b[1] - 16, b[0] - 4 + j * 5, b[1] - 4, '#0a0807');
  for (var k = 0; k < 16; k++) { var x = 30 + k * 22 + fl(r() * 6), y = 108 + rd(sin(k / 2) * 6) + (k % 2) * 4; if (!clear(x, y)) continue; P(x, y, '#0d0a09'); P(x + 2, y, '#0d0a09'); P(x, y + 1, '#0d0a09'); P(x + 2, y + 1, '#0d0a09'); P(x + 1, y - 2, '#0d0a09'); }   // 往東的獸蹄痕
}
function lookMistwall(r) {
  for (var x = 0; x < W; x++) { var top = 6 + rd(sin(x / 17) * 5 + sin(x / 5) * 2), bot = 98 + rd(sin(x / 11) * 3); R(x, top, 1, bot - top, '#8c2230', 0.28); if ((x + top) % 3 === 0) P(x, top, '#f2543a', 0.6); }
  for (var k = 0; k < 40; k++) { var cx = fl(r() * W), cy = 20 + fl(r() * 70); E(cx, cy, 14 + r() * 26, 1 + r() * 2, r() < 0.5 ? '#b5382c' : '#3a1014', 0.1, 2); }
  for (var j = 0; j < 5; j++) R(0, 100 + j, W, 1, '#8c2230', 0.2 - j * 0.035);
  pole(SL[2][0], SL[2][1], 30, r);
}
function lookShrine(r) {
  var x = SL[1][0], y = SL[1][1];
  shadow(x, y + 1, 30);
  R(x - 22, y - 6, 44, 6, ST[2]); R(x - 22, y - 6, 44, 1, ST[4]);
  R(x - 16, y - 30, 32, 24, '#2a2622'); R(x - 16, y - 30, 2, 24, '#3d3a36'); R(x - 8, y - 26, 16, 20, '#0a0908');
  E(x, y - 14, 4, 6, '#4f4b45'); P(x - 1, y - 18, '#857f75');   // 神像
  for (var k = 0; k < 8; k++) R(x - 26 + k * 0.5, y - 40 + k, 52 - k, 1, k < 2 ? RED : k < 5 ? RD1 : RD2);
  R(x - 2, y - 44, 4, 4, RD1);
  var b = SL[2];   // 供桌與野果
  shadow(b[0], b[1] + 1, 20); R(b[0] - 18, b[1] - 12, 36, 3, WD4); R(b[0] - 18, b[1] - 12, 36, 1, WD5); R(b[0] - 16, b[1] - 9, 3, 9, WD2); R(b[0] + 13, b[1] - 9, 3, 9, WD2);
  [[-8, '#b5382c'], [-3, '#c9a24a'], [2, '#b5382c'], [7, '#64873a']].forEach(function (f) { E(b[0] + f[0], b[1] - 14, 2, 2, f[1]); });
  R(b[0] + 12, b[1] - 18, 1, 6, '#a59c88'); P(b[0] + 12, b[1] - 19, '#e0863a');
}
function lookGate(r) {
  bar(SL[3]);
  hut(SL[1][0] + 10, SL[1][1], 50, 26, r, false);   // 哨棚
  flag(SL[2]);
}
function bar(c) {    // 橫木
  R(c[0] - 4, c[1] - 22, 6, 22, WD3); R(c[0] - 4, c[1] - 22, 1, 22, WD5); R(c[0] + 88, c[1] - 22, 6, 22, WD2);
  R(c[0] - 6, c[1] - 18, 100, 4, '#d8cfbd'); for (var i = 0; i < 6; i++) R(c[0] + 4 + i * 16, c[1] - 18, 8, 4, RD1); R(c[0] - 6, c[1] - 15, 100, 1, '#5e1f19');
  shadow(c[0] + 44, c[1] + 1, 50);
}
function flag(b) {   // 旗
  R(b[0], b[1] - 64, 2, 64, WD4); shadow(b[0], b[1] + 1, 6);
  for (var y = 0; y < 16; y++) R(b[0] + 2, b[1] - 62 + y, 22 + rd(sin(y / 3) * 2), 1, y < 2 ? RED : RD1);
  R(b[0] + 8, b[1] - 57, 8, 6, '#d8cfbd'); R(b[0] + 10, b[1] - 55, 4, 2, RD2);   // 白虎軍的旗號
}
function lantern(x, y) { R(x, y - 18, 1, 8, WD2); E(x, y - 6, 4, 6, '#8c2c22'); E(x, y - 6, 2, 4, '#e0863a'); P(x, y - 7, '#f2c46a'); }
function lookAlley(r) {        // DEV-BLACK：暗燈與幾扇門（鬼市的門沒有招牌）
  [[150, 96], [205, 100], [260, 96]].forEach(function (d, i) { R(d[0] - 14, d[1] - 40, 28, 40, '#0a0908'); R(d[0] - 15, d[1] - 41, 30, 1, WD3); if (i !== 1) R(d[0] - 10, d[1] - 52, 20, 8, WD2); });
  lantern(120, 70); lantern(238, 64); lantern(300, 76);
  for (var i = 0; i < 5; i++) { var x = 40 + fl(r() * 320); R(x, 150, 6, 4, WD1); P(x + 1, 150, WD3); }   // 貨箱
}
var LOOKS = { alley: lookAlley, herb: lookHerb, ore: lookOre, bone: lookBone, water: lookWater, hut: lookHut, pavilion: lookPavilion, stone: lookStone, bridge: lookBridge, beacon: lookBeacon, pole: lookPole, trail: lookTrail, mistwall: lookMistwall, shrine: lookShrine, gate: lookGate };

/* ---------- 產出 ---------- */
function make(fn, seed, opaque) {
  var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  var ctx = cv.getContext('2d'), img = ctx.createImageData(W, H);
  D = img.data;
  if (opaque) R(0, 0, W, H, '#0f0e0c');
  fn(rng(seed));
  ctx.putImageData(img, 0, 0); D = null;
  return cv.toDataURL('image/png');
}
var SITES = window.SHL_SITES, DATA = window.SHL_DATA;
var css = '', ids = [];
if (SITES && DATA) {
  var used = {}, bases = {}, looks = {};
  // DEV-REGION2（F6）：SITES.SCENE＝小地點＋有 look 的各大區野外主節點；底圖查大區的 base，還沒畫的退回腐沼塚地
  Object.keys(SITES.SCENE).forEach(function (id) { var I = SITES.SCENE[id]; if (I.base && LOOKS[I.look]) used[id] = I; });
  var baseOf = function (I) { return BASES[I.look] ? I.look : BASES[I.base] ? I.base : 'fz'; }; // DEV-BLACK：巷弄自帶底圖
  Object.keys(used).forEach(function (id) {
    var I = used[id];
    var bk = baseOf(I); if (!bases[bk]) bases[bk] = make(BASES[bk][0], BASES[bk][1], true);
    if (!looks[I.look]) looks[I.look] = make(LOOKS[I.look], 1800 + Object.keys(LOOKS).indexOf(I.look), false);
    css += '.sc-site_' + id + '{background-image:url(' + looks[I.look] + '),url(' + bases[bk] + ');background-size:100% 100%;image-rendering:pixelated}\n';
    ids.push('site_' + id);
  });
}
var st = document.createElement('style'); st.id = 'shl-scenes-site'; st.textContent = css;
(document.head || document.documentElement).appendChild(st);

/* ---------- 擴充登錄表 ---------- */
var base = window.SHL_SCENES || {}, own = Object.prototype.hasOwnProperty, out = {}, key;
for (key in base) if (own.call(base, key)) out[key] = base[key];
out.has = function (id) { return ids.indexOf(id) >= 0 || (typeof base.has === 'function' ? !!base.has(id) : false); };
out.list = function () { var a = (typeof base.list === 'function') ? base.list().slice() : []; for (var i = 0; i < ids.length; i++) if (a.indexOf(ids[i]) < 0) a.push(ids[i]); return a; };
out.size = function (id) { return ids.indexOf(id) >= 0 ? [W * 2, H * 2] : (typeof base.size === 'function' ? base.size(id) : null); };
/* DEV-ART2-d（SPEC-ART2 5.4）：擺件拆成立牌。每件畫進自己的透明層、裁到外框，腳底（F）在畫布底邊的正中 */
var F = [199, 190], PROPS = {
  pit: function (r) { slag([F[0] + 40, F[1] + 2], r); pitFrame(F); },                                       // 廢礦主坑：坑口加一堆礦渣
  pitOld: function (r) { pitFrame(F); for (var i = 0; i < 9; i++) rock(F[0] - 14 + i * 4 + fl(r() * 3), F[1] - 1 - (i % 3) * 3, 8 + r() * 6, 5 + r() * 5, ['#141310', '#2b2420', '#4a3e37']); },   // 北坑：塌了一半，石塊堵住坑口
  pitNew: function (r) { pitFrame(F); R(F[0] - 26, F[1] - 42, 5, 42, WD4); R(F[0] - 30, F[1] - 46, 60, 2, WD5); R(F[0] + 30, F[1] - 10, 14, 3, WD4); R(F[0] + 32, F[1] - 13, 10, 3, WD5); },   // 南坑：木架是新的、旁邊一疊新木料
  vein: function (r) { oreWall([F[0], F[1] + 2], r); },
  hut: function (r) { hut(F[0] + 10, F[1], 56, 26, r, true); rack(F[0] - 34, F[1]); },                      // 礦戶：矮屋冒煙、晾架
  shack: function (r) { hut(F[0] + 12, F[1], 64, 28, r, true); hut(F[0] - 34, F[1] + 2, 36, 18, r, false); },   // 窯工棚戶：兩間棚
  toll: function (r) { bar([F[0] - 44, F[1]]); flag([F[0] - 52, F[1] - 2]); },
};
var PC = {};
function prop(id) {
  if (PC[id] !== undefined) return PC[id];
  var fn = PROPS[id]; if (!fn) return (PC[id] = null);
  var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  var ctx = cv.getContext('2d'), img = ctx.createImageData(W, H), x, y, x0 = W, x1 = -1, y0 = H, y1 = -1;
  D = img.data; fn(rng(2600 + Object.keys(PROPS).indexOf(id)));
  for (y = 0; y < H; y++) for (x = 0; x < W; x++) if (D[(y * W + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  D = null; ctx.putImageData(img, 0, 0);
  var hw = max(F[0] - x0, x1 + 1 - F[0]), out = document.createElement('canvas'); out.width = hw * 2; out.height = y1 + 1 - y0;
  out.getContext('2d').drawImage(cv, F[0] - hw, y0, hw * 2, out.height, 0, 0, hw * 2, out.height);
  return (PC[id] = out);
}
out.prop = prop;
out.siteRenderMs = now() - T0;
window.SHL_SCENES = out;
})();
