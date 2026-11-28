/* 山海錄 v0.3 — 世界地圖與新增場景背景（須於 js/scenes.js 之後載入；本檔自足，不相依其內部）。
 * 作法同 scenes.js：載入時以程式繪成低解析度像素畫（整數矩形填色、種子亂數、色階網點，無漸層、無外部圖檔），
 * 轉成 data URL 後注入一張 <style id="shl-scenes-map">：.sc-<id>{background-image:…}，以 2× pixelated 顯示。
 *   wild_fuzhao / wild_chakou  398×202  荒野背景
 *   dg_liekou / dg_guzhong     398×250  戰鬥背景
 * 並擴充 window.SHL_SCENES：保留既有全部屬性，has()/list()/size() 涵蓋新舊場景。
 * （區域圖與大陸圖已移到 js/scenes_world.js 的三層世界地圖。） */
(function () {
'use strict';
if (typeof document === 'undefined') return;          // 非瀏覽器環境直接略過
var now = function () { return (typeof performance !== 'undefined') ? performance.now() : Date.now(); };
var T0 = now();
var W = 0, H = 0, D = null, CC = {}, URLS = {}, SIZES = {}, M = null;
var fl = Math.floor, rd = Math.round, sin = Math.sin, cos = Math.cos, PI = Math.PI, abs = Math.abs, sqrt = Math.sqrt, min = Math.min, max = Math.max;

/* ---------- 調色盤（與 scenes.js 同系） ---------- */
var K0 = '#0f0e0c', KK = '#0a0908',
    A0 = '#2e2c29', A1 = '#3d3a36', A2 = '#4f4b45', A3 = '#66615a', A4 = '#857f75',
    WD0 = '#1f1610', WD1 = '#2b1f16', WD2 = '#3b2a1c', WD3 = '#4d3724', WD4 = '#634a30', WD5 = '#7d6040',
    RED = '#b5382c', RD1 = '#8c2c22', RD2 = '#5e1f19',
    GOLD = '#c9a24a', GD1 = '#8a6c2e', GD2 = '#5c4a22',
    JADE = '#5f9a7a', JD1 = '#3f6d57', JD2 = '#2a4a3c', JD3 = '#1a2e26',
    PAR = '#d8cfbd', PA1 = '#a59c88', PA2 = '#7b735f',
    BZ0 = '#2e2616', BZ1 = '#4a3d22', BZ2 = '#6b5a30', BZ3 = '#93803f',
    EMB = '#e0863a', EMH = '#f2c46a',
    BN0 = '#4e493d', BN1 = '#6f6858', BN2 = '#8f8672', BN3 = '#aea48f',
    SL = ['#14181c', '#222930', '#323b44', '#46515a'];

/* ---------- 基礎繪圖 ---------- */
function rgb(c) { var v = CC[c]; if (!v) { var n = parseInt(c.slice(1), 16); v = CC[c] = [n >> 16 & 255, n >> 8 & 255, n & 255]; } return v; }
function R(x, y, w, h, c, a) {
  x = rd(x); y = rd(y); w = rd(w); h = rd(h);
  var x1 = x + w, y1 = y + h; if (x < 0) x = 0; if (y < 0) y = 0; if (x1 > W) x1 = W; if (y1 > H) y1 = H;
  if (x1 <= x || y1 <= y) return;
  var v = rgb(c), r = v[0], g = v[1], b = v[2], i, xx, yy;
  if (a === undefined || a >= 1) {
    for (yy = y; yy < y1; yy++) { i = (yy * W + x) * 4; for (xx = x; xx < x1; xx++) { D[i] = r; D[i + 1] = g; D[i + 2] = b; i += 4; } }
  } else {
    var ia = 1 - a; r *= a; g *= a; b *= a;
    for (yy = y; yy < y1; yy++) { i = (yy * W + x) * 4; for (xx = x; xx < x1; xx++) { D[i] = D[i] * ia + r; D[i + 1] = D[i + 1] * ia + g; D[i + 2] = D[i + 2] * ia + b; i += 4; } }
  }
}
function P(x, y, c, a) { R(x, y, 1, 1, c, a); }
function rng(s) { return function () { s |= 0; s = s + 0x6D2B79F5 | 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function Dz(x, y, w, h, c, m, a) {               // 網點：m=1 25%、m=2 50%、m=3 75%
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
function T(y0, y1, l0, r0, l1, r1, c, a, m) {     // 梯形：列 y0..y1，左緣 l0→l1，右緣 r0→r1（右緣不含）
  var n = y1 - y0;
  for (var j = 0; j <= n; j++) {
    var t = n ? j / n : 0, l = rd(l0 + (l1 - l0) * t), r = rd(r0 + (r1 - r0) * t);
    if (m) Dz(l, y0 + j, r - l, 1, c, m, a); else R(l, y0 + j, r - l, 1, c, a);
  }
}
function S(x, y, rows, pal) { for (var j = 0; j < rows.length; j++) for (var i = 0; i < rows[j].length; i++) { var c = pal[rows[j][i]]; if (c) P(x + i, y + j, c); } }
function prof(r, n, base, amp, rough) {
  var a = [], p1 = r() * 7, p2 = r() * 7, p3 = r() * 7, w = 0;
  for (var i = 0; i < n; i++) { w = (w + (r() - 0.5) * rough) * 0.9; a.push(rd(base + sin(i / 37 + p1) * amp + sin(i / 13 + p2) * amp * 0.4 + sin(i / 5 + p3) * amp * 0.12 + w)); }
  return a;
}
function hill(pf, yb, c, edge) { for (var x = 0; x < W; x++) { R(x, pf[x], 1, yb - pf[x], c); if (edge) P(x, pf[x], edge); } }
function glow(cx, cy, r, c, a) { E(cx, cy, r, rd(r * 0.8), c, a); E(cx, cy, rd(r * 0.62), rd(r * 0.5), c, a); E(cx, cy, rd(r * 0.3), rd(r * 0.25), c, a * 1.5); }
function mist(r, y, h, c, a, x0, x1) {
  x0 = x0 || 0; x1 = x1 || W;
  for (var j = 0; j < h; j++) {
    var d = abs(j - (h - 1) / 2) / (h / 2), al = a * (d < 0.45 ? 0.55 : 0.28), x = x0 - fl(r() * 30);
    while (x < x1) { var len = 24 + fl(r() * 80), xs = max(x, x0); R(xs, y + j, min(x + len, x1) - xs, 1, c, al); x += len + fl(r() * 30 * (d + 0.2)); }
  }
}
function rock(cx, yb, w, h, pal) {               // 平頂稜角岩：頂面受光、右面背光
  cx = rd(cx); yb = rd(yb); w = max(2, rd(w)); h = max(1, rd(h));
  for (var j = 0; j < h; j++) {
    var t = (j + 1) / h, hw = max(1, rd(w / 2 * min(1, 0.32 + 0.75 * Math.pow(t, 0.7)))), l = cx - hw - rd((1 - t) * w * 0.1), y = yb - h + j;
    var bx = rd(l + hw * 1.35 + (j - h / 2) * 0.35);
    R(l, y, 2 * hw, 1, pal[1]);
    if (bx < l + 2 * hw) R(bx, y, l + 2 * hw - bx, 1, pal[0]);
    if (j < h * 0.3) R(l, y, max(1, min(bx, l + 2 * hw) - l), 1, pal[2]); else P(l, y, pal[2]);
  }
}
function crag(r, cx, yb, w, h, pal) {             // 大塊稜岩：折線輪廓，左斜面受光、右斜面背光
  var n = 3 + fl(r() * 3 + w / 40), pts = [[0, 0.1]], i, k = 0;
  for (i = 1; i < n; i++) pts.push([i / n + (r() - 0.5) * 0.5 / n, 0.5 + r() * 0.5]);
  pts.push([1, 0.08]); w = rd(w);
  for (var x = 0; x < w; x++) {
    var u = x / (w - 1); while (k < pts.length - 2 && u > pts[k + 1][0]) k++;
    var a = pts[k], b = pts[k + 1], hh = rd(h * (a[1] + (b[1] - a[1]) * (u - a[0]) / (b[0] - a[0]))), up = b[1] > a[1], X = rd(cx - w / 2) + x, top = rd(yb) - hh;
    if (hh < 1) continue;
    R(X, top, 1, hh, pal[1]);
    if (up) { R(X, top, 1, max(1, rd(hh * 0.28)), pal[2]); if ((X + top) & 1) P(X, top + rd(hh * 0.28), pal[2]); }
    else { R(X, top + 1, 1, rd(hh * 0.7), pal[0]); P(X, top, pal[1]); }
    if (x > 0 && rd((w - 1) * a[0]) === x) R(X, top + 1, 1, rd(hh * 0.8), pal[0]);
    R(X, rd(yb) - min(hh, 2), 1, 2, pal[0]);
  }
}
function hsh(a, b) { var h = (Math.imul(a, 73856093) ^ Math.imul(b, 19349663)) >>> 0; return (h % 97) / 97; }
function dtree(r, x, y, len, ang, th, c, depth, ends) {     // 遞迴枯枝；ends 收集梢點
  var x2 = x + cos(ang) * len, y2 = y + sin(ang) * len; L(x, y, x2, y2, c, th);
  if (depth > 0) { var n = 2 + (r() < 0.3 ? 1 : 0); for (var i = 0; i < n; i++) dtree(r, x + (x2 - x) * (0.6 + r() * 0.4), y + (y2 - y) * (0.6 + r() * 0.4), len * (0.55 + r() * 0.25), ang + (r() - 0.5) * 1.5, max(1, th - 1), c, depth - 1, ends); }
  else if (ends) ends.push([x2, y2]);
}
function bone(x, y, len, ang) { var x2 = x + cos(ang) * len, y2 = y + sin(ang) * len; L(x, y, x2, y2, BN1); P(x, y - 1, BN2); P(rd(x2), rd(y2) + 1, BN1); P(x - 1, y, BN2); P(rd(x2) + 1, rd(y2), BN2); }
function calmOf(pts) { return function (x, y, pad) { pad = pad || 0; for (var i = 0; i < pts.length; i++) if (abs(x - pts[i][0]) < 22 + pad && y > pts[i][1] - 15 - pad && y < pts[i][1] + 24 + pad) return true; return false; }; }

/* ---------- 雜訊、網點矩陣、地貌遮罩 ---------- */
var NG = (function () { var r = rng(977), g = new Float32Array(4096); for (var i = 0; i < 4096; i++) g[i] = r(); return g; })();
function vn(x, y) {
  var xi = fl(x), yi = fl(y), fx = x - xi, fy = y - yi; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  var x0 = xi & 63, x1 = (xi + 1) & 63, y0 = (yi & 63) << 6, y1 = ((yi + 1) & 63) << 6, a = NG[x0 + y0], b = NG[x1 + y0], c = NG[x0 + y1], d = NG[x1 + y1];
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
function vnp(x, y, per) {                         // 週期為 per 格的值雜訊
  var xi = fl(x), yi = fl(y), fx = x - xi, fy = y - yi; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  var x0 = (xi % per) & 63, x1 = ((xi + 1) % per) & 63, y0 = ((yi % per) & 63) << 6, y1 = (((yi + 1) % per) & 63) << 6, a = NG[x0 + y0], b = NG[x1 + y0], c = NG[x0 + y1], d = NG[x1 + y1];
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
var FT = (function () {                           // 256×256 可接續的三層雜訊圖（基準尺度 16 px），供 fbm 內插取樣
  var t = new Float32Array(65536), x, y;
  for (y = 0; y < 256; y++) for (x = 0; x < 256; x++) t[(y << 8) + x] = vnp(x / 16, y / 16, 16) * 0.55 + vnp(x / 8 + 17.3, y / 8 + 5.7, 32) * 0.3 + vnp(x / 4 + 41.1, y / 4 + 29.9, 64) * 0.15;
  return t;
})();
function fbm(x, y, s) {
  x = x * 16 / s; y = y * 16 / s;
  var xi = fl(x), yi = fl(y), fx = x - xi, fy = y - yi, x0 = xi & 255, x1 = (xi + 1) & 255, y0 = (yi & 255) << 8, y1 = ((yi + 1) & 255) << 8, a = FT[x0 + y0], b = FT[x1 + y0], c = FT[x0 + y1], d = FT[x1 + y1];
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
var BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
function bay(x, y) { return (BAY[(x & 3) + ((y & 3) << 2)] + 0.5) / 16; }
function mE(cx, cy, rx, ry, b) {                 // 在遮罩 M 上塗橢圓
  for (var dy = -ry; dy <= ry; dy++) {
    var y = rd(cy + dy); if (y < 0 || y >= H) continue;
    var hw = rx * sqrt(max(0, 1 - (dy * dy) / (ry * ry + 0.01))), x0 = max(0, rd(cx - hw)), x1 = min(W - 1, rd(cx + hw));
    for (var x = x0; x <= x1; x++) M[y * W + x] = b;
  }
}
function mLn(pts, t, b) { for (var i = 1; i < pts.length; i++) { var a = pts[i - 1], c = pts[i], n = max(abs(c[0] - a[0]), abs(c[1] - a[1])); for (var k = 0; k <= n; k++) mE(a[0] + (c[0] - a[0]) * k / n, a[1] + (c[1] - a[1]) * k / n, t, t * 0.8, b); } }
function lerpP(pts, x) { for (var i = 1; i < pts.length; i++) if (x <= pts[i][0]) { var a = pts[i - 1], b = pts[i]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); } return pts[pts.length - 1][1]; }
function pals(list) { return list.map(function (p) { return p.map(rgb); }); }
function scatter(r, x0, y0, x1, y1, step, fn) {     // 抖動格點，依 y 由遠而近呼叫
  var pts = [], x, y;
  for (y = y0; y < y1; y += step) for (x = x0; x < x1; x += step) pts.push([x + fl(r() * step), y + fl(r() * step), r()]);
  pts.sort(function (a, b) { return a[1] - b[1] || a[0] - b[0]; });
  for (var i = 0; i < pts.length; i++) fn(pts[i][0], pts[i][1], pts[i][2]);
}
function vignette(dp, st) {                        // 四緣網點壓暗
  for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
    var d = min(x, W - 1 - x, y, H - 1 - y); if (d >= dp) continue;
    var q = min(4, fl((1 - d / dp) * 4 + bay(x, y))); if (q <= 0) continue;
    var m = 1 - q * st / 4, i = (y * W + x) * 4; D[i] *= m; D[i + 1] *= m; D[i + 2] *= m;
  }
}

/* ---------- 地圖記號 ---------- */
function mtn(cx, yb, h, pal, wob) {              // 山形：左坡受光、右坡背光，[暗, 中, 亮, 峰]
  cx = rd(cx); yb = rd(yb); h = max(2, rd(h));
  for (var j = 0; j < h; j++) {
    var y = yb - h + j, l = rd((j + 1) * 0.95), rr = rd((j + 1) * 0.8), s = ((j * 5 + wob) % 7 === 3) ? 1 : 0;
    R(cx - l, y, l + s, 1, j < h * 0.34 ? pal[3] : pal[2]);
    R(cx + s, y, rr + 1 - s, 1, pal[0]);
    if (j > 1 && (j + wob) % 3 === 0) P(cx - fl(l * 0.55), y, pal[1]);
    if (j > 2 && (j + wob) % 4 === 1) P(cx - l, y, pal[1]);
  }
}
function peak(r, cx, yb, h, pal) {               // 大峰：不規則輪廓、偏移稜線、坡面皴紋
  cx = rd(cx); yb = rd(yb); h = max(3, rd(h));
  var l = 0, rr = 0, rg = 0;
  for (var j = 0; j < h; j++) {
    var y = yb - h + j, q = r();
    l += q < 0.72 ? 1 : q < 0.86 ? 0 : 2; q = r(); rr += q < 0.66 ? 1 : q < 0.84 ? 0 : 2;
    if (j > 1) { q = r(); rg += q < 0.28 ? -1 : q < 0.5 ? 1 : 0; } rg = max(1 - l, min(rr - 1, rg)); if (j < 2) rg = 0;
    R(cx - l, y, l + rg, 1, (j < h * 0.3 || (j < h * 0.3 + 2 && ((cx + y) & 1))) ? pal[3] : pal[2]);
    R(cx + rg, y, rr - rg + 1, 1, pal[0]);
    if (j > 2 && r() < 0.6) { var sx = cx - l + 1 + fl(r() * max(1, l + rg - 1)); P(sx, y, pal[1]); if (r() < 0.5) P(sx + 1, y + 1, pal[1]); }
    if (j > 3 && r() < 0.3) P(cx + rg + 1 + fl(r() * max(1, rr - rg - 1)), y, pal[1]);
  }
}
function tree(x, y, pal, big) {                  // 樹冠：[暗, 中, 亮, 幹]
  if (big) { R(x - 1, y - 5, 3, 1, pal[1]); R(x - 2, y - 4, 5, 3, pal[1]); R(x - 1, y - 1, 3, 1, pal[0]); R(x + 1, y - 4, 2, 3, pal[0]); P(x - 1, y - 5, pal[2]); P(x - 2, y - 4, pal[2]); P(x - 1, y - 4, pal[2]); P(x - 2, y - 3, pal[2]); P(x, y, pal[3]); }
  else { R(x - 1, y - 3, 3, 1, pal[1]); R(x - 2, y - 2, 4, 2, pal[1]); P(x + 1, y - 2, pal[0]); P(x + 1, y - 1, pal[0]); P(x, y - 1, pal[0]); P(x - 1, y - 3, pal[2]); P(x - 2, y - 2, pal[2]); P(x - 1, y, pal[3]); }
}
function snag(r, x, y, h, c, c2) {               // 枯木記號
  R(x, y - h, 1, h, c); P(x, y - 1, c2);
  var k = fl(r() * 2); P(x - 1, y - h + 1 + k, c); P(x - 2, y - h + k, c); P(x + 1, y - h + 2 - k, c); P(x + 2, y - h + 1 - k, c);
  if (h > 4) { P(x - 1, y - h - 1, c); P(x + 1, y - h + 4, c2); }
}
function mound(x, y, w, h, pal) {                // 圓丘：[暗, 中, 亮]
  for (var j = 0; j < h; j++) { var hw = rd(w / 2 * sqrt(1 - Math.pow((h - 1 - j) / h, 2))); R(x - hw, y - h + j + 1, hw * 2 + 1, 1, pal[1]); R(x + fl(hw * 0.4), y - h + j + 1, hw - fl(hw * 0.4) + 1, 1, pal[0]); if (j < h - 1) P(x - hw, y - h + j + 1, pal[2]); }
  R(x - fl(w / 4), y - h + 1, max(1, fl(w / 3)), 1, pal[2]);
}
function hillock(x, y, w, pal) {                 // 矮丘弧線
  for (var i = -w; i <= w; i++) { var hh = rd(sqrt(1 - (i / (w + 0.5)) * (i / (w + 0.5))) * w * 0.5); if (hh < 1) continue; R(x + i, y - hh + 1, 1, hh, i > w * 0.3 ? pal[0] : pal[1]); P(x + i, y - hh, i < w * 0.2 ? pal[2] : pal[1]); }
}
function mesa(x, yb, w, h, pal) {                // 赤岩臺地：[暗, 面, 頂, 亮]
  for (var j = 0; j < h; j++) { var o = j > h * 0.5 ? 1 : 0, y = yb - h + j, sp = x + fl(w * 0.6) + (j & 1); R(x - o, y, w + 2 * o, 1, pal[1]); R(sp, y, x + w + o - sp, 1, pal[0]); }
  R(x, yb - h - 1, w, 1, pal[2]); R(x, yb - h - 1, fl(w * 0.55), 1, pal[3]); R(x + 1, yb - h, w - 1, 1, pal[2]);
  if (h > 3) R(x, yb - fl(h / 2), fl(w * 0.6), 1, pal[0]);
  R(x - 1, yb, w + 3, 1, KK, 0.45);
}
function reed(x, y, c, c2) { P(x, y, c); P(x, y - 1, c); P(x, y - 2, c2); P(x - 1, y, c); P(x + 2, y, c); P(x + 2, y - 1, c2); }
function jag(r, pts, step, amp) {                // 折線加鋸齒（中點位移）
  var out = [pts[0]];
  for (var i = 1; i < pts.length; i++) {
    var a = pts[i - 1], b = pts[i], dx = b[0] - a[0], dy = b[1] - a[1], len = sqrt(dx * dx + dy * dy), n = max(1, rd(len / step));
    for (var k = 1; k <= n; k++) { var t = k / n, o = k < n ? (r() - 0.5) * 2 * amp : 0; out.push([rd(a[0] + dx * t - dy / len * o), rd(a[1] + dy * t + dx / len * o)]); }
  }
  return out;
}
function crack(pts, cols) {                      // 折線（裂隙），cols=[色, 透明度, 粗細] 由外而內
  for (var k = 0; k < cols.length; k++) for (var i = 1; i < pts.length; i++) {
    var th = cols[k][2] || 1, o = fl(th / 2);
    L(pts[i - 1][0] - o, pts[i - 1][1] - o, pts[i][0] - o, pts[i][1] - o, cols[k][0], th, cols[k][1]);
  }
}

/* 區域行旅圖 map_region 與大陸全圖 map_continent 已於第 4 期（DEV-10）由 js/scenes_world.js 的三層世界地圖取代：
 * 地形改以美術定稿的分類圖為骨架，取消區域圖的水平鏡像（地點座標直接對 points_v1）。 */

/* ================= 荒野：腐骨沼 ================= */
function mangrove(r, x, yb, h, lean, c, hl, nroot, spr, moss) {     // 扭幹枯樹：支柱根、垂蘚
  var crown = yb - h * 0.24, top = yb - h, i, k, t, y, cx = x, hw, sd, th = h > 90 ? 2 : 1, ph = r() * 6, ends = [];
  for (i = 0; i < nroot; i++) {
    sd = (i % 2) ? 1 : -1; var sp = (3 + (i >> 1) * spr + r() * 3) * sd, sy = crown + (i >> 1) * h * 0.03 + r() * 3, px0 = null, py0 = 0;
    for (k = 0; k <= 16; k++) { t = k / 16; var px = x + sp * sin(t * PI / 2), py = sy + (yb + abs(sp) * 0.1 - sy) * (1 - cos(t * PI / 2)); if (px0 !== null) L(px0, py0, px, py, c, th); px0 = px; py0 = py; }
    if (hl && sd < 0) { P(x + sp * 0.7, sy + (yb - sy) * 0.28, hl); P(x + sp * 0.9, sy + (yb - sy) * 0.55, hl); }
  }
  for (y = rd(crown + h * 0.06); y >= top; y--) {
    t = (crown - y) / (crown - top); cx = x + lean * (crown - y) + sin(y / (5 + h * 0.07) + ph) * h * 0.035; hw = max(0.6, h * 0.05 * (1 - t * 0.75));
    R(cx - hw, y, hw * 2 + 1, 1, c); if (hl && y % 3) P(rd(cx - hw), y, hl); if (hl && hw > 4 && y % 6 === 0) R(cx - hw * 0.2, y, 1, 4, hl, 0.5);
    if (t > 0.3 && r() < (h > 90 ? 0.07 : 0.16)) { sd = r() < 0.5 ? -1 : 1; dtree(r, cx, y, h * (0.16 + r() * 0.14), -PI / 2 + sd * (0.7 + r() * 0.7), th + (t < 0.6 ? 1 : 0), c, h > 60 ? 3 : 2, ends); }
  }
  dtree(r, cx, top, h * 0.14, -PI / 2 - 0.6, th, c, 2, ends); dtree(r, cx, top, h * 0.12, -PI / 2 + 0.7, th, c, 2, ends);
  if (moss) for (i = 0; i < ends.length; i++) if (r() < 0.55) { k = 3 + fl(r() * h * 0.09); for (y = 0; y < k; y++) if (y % 3 !== 2) P(ends[i][0], ends[i][1] + y, moss); }
}
function wisp(x, y, s) {                          // 磷火
  glow(x, y, 5 + s * 3, '#6fbf96', 0.07); P(x, y, '#d6f2dd'); P(x, y - 1, '#9fdcb8'); P(x - 1, y, '#7fc9a0', 0.8); P(x + 1, y, '#7fc9a0', 0.8); P(x, y + 1, '#7fc9a0', 0.6); if (s) { P(x, y - 2, '#7fc9a0', 0.7); P(x + 1, y - 3, '#5fa884', 0.5); }
}
function wildFuzhao() {
  var r = rng(1303), i, x, y, t, k, n, q, pts = [[75, 115], [165, 135], [260, 105], [320, 145], [183, 160]], calm = calmOf(pts);
  bands(0, 0, W, 64, ['#080a09', '#0b0e0b', '#0f130e', '#151a11', '#1d2213', '#282a15', '#343117']);
  E(128, 60, 17, 5, '#403b1a'); E(128, 61, 9, 3, '#51491f');
  for (i = 0; i < 8; i++) { x = fl(r() * W); y = 10 + fl(r() * 40); k = 30 + fl(r() * 70); R(x, y, k, 1, '#0a0d0a'); R(x + 7, y + 1, k - 12, 1, '#0a0d0a'); if (y > 36) R(x + 4, y + 2, k * 0.5, 1, '#3a3518', 0.5); }
  hill(prof(r, W, 59, 3, 1.5), 66, '#0b0f0b');
  for (i = 0; i < 28; i++) { x = fl(r() * W); k = 5 + r() * 12; L(x, 64, x + (r() - 0.5) * 3, 64 - k, '#0a0d0a'); dtree(r, x, 64 - k * 0.6, k * 0.6, -PI / 2 + (r() - 0.5) * 1.4, 1, '#0a0d0a', 2); }
  mist(r, 54, 9, '#56703a', 0.2);
  /* 泥灘與黑水：透視雜訊分水陸，標記處保留泥洲 */
  var WT = new Uint8Array(W * H), MUD = ['#161a10', '#13170e', '#10140c', '#0d110a', '#0b0e09', '#090b08'].map(rgb), WAT = rgb('#05080a'), WR = rgb('#171b10'), WR2 = rgb('#0e130f');
  for (y = 64; y < H; y++) {
    t = (y - 64) / 138;
    for (x = 0; x < W; x++) {
      n = fbm((x - 199) / (0.3 + t * 1.1) + 500, 96 / (t + 0.15), 26);
      for (k = 0; k < 5; k++) { var ddx = (x - pts[k][0]) / (k === 4 ? 38 : 30), ddy = (y - pts[k][1] - 3) / (k === 4 ? 14 : 11), d2 = ddx * ddx + ddy * ddy; if (d2 < 1) n += 0.34 * (1 - d2); }
      ddx = (x - 258) / 46; ddy = (y - 185) / 12; d2 = ddx * ddx + ddy * ddy; if (d2 < 1) n -= 0.4 * (1 - d2);
      ddx = (x - 98) / 26; ddy = (y - 186) / 9; d2 = ddx * ddx + ddy * ddy; if (d2 < 1) n -= 0.4 * (1 - d2);
      var wet = n < 0.5 - (t < 0.05 ? 0.1 : 0); WT[y * W + x] = wet ? 1 : 0; q = (y * W + x) * 4;
      var p = wet ? ((t < 0.2 && ((y & 1) || hsh(x >> 2, y) > 0.5) && n < 0.44) ? WR : (hsh(x >> 3, y) > 0.9 && (y & 1)) ? WR2 : WAT) : MUD[min(5, max(0, fl(t * 6 + (n - 0.5) * 2 + (bay(x, y) - 0.5) * 0.4)))];
      D[q] = p[0]; D[q + 1] = p[1]; D[q + 2] = p[2];
    }
  }
  function wt(px, py) { px = rd(px); py = rd(py); return px < 0 || px >= W || py < 64 || py >= H ? 0 : WT[py * W + px]; }
  for (y = 65; y < H - 1; y++) for (x = 0; x < W; x++) {
    var me = WT[y * W + x], up = WT[(y - 1) * W + x], dn = WT[(y + 1) * W + x];
    if (!me && up) P(x, y, '#232a1a'); else if (!me && dn) P(x, y, '#060806'); else if (me && !up) P(x, y, '#020303');
    else if (!me && hsh(x, y) > 0.9) P(x, y, hsh(y, x) > 0.5 ? '#1c2214' : '#080a07');
  }
  for (k = 0; k < 5; k++) E(pts[k][0], pts[k][1] + 2, k === 4 ? 22 : 16, k === 4 ? 6 : 4, '#191e12', 0.6, 2);
  /* 遠處小樹與殘骨 */
  mangrove(r, 18, 90, 34, 0.05, '#090c09', null, 6, 3, '#121a10'); mangrove(r, 122, 96, 48, 0.1, '#080b08', null, 6, 3.4, '#121a10'); mangrove(r, 186, 80, 22, -0.05, '#0a0d0a', null, 4, 2, null);
  mangrove(r, 228, 86, 36, -0.08, '#090c09', null, 6, 2.6, '#121a10'); mangrove(r, 304, 94, 44, 0.06, '#080b08', null, 6, 3, '#121a10'); mangrove(r, 354, 84, 28, -0.04, '#0a0d0a', null, 4, 2.4, '#121a10');
  for (i = 0; i < 5; i++) { x = 204 + i * 4; for (k = 0; k <= 8; k++) { t = PI - k / 8 * PI * 0.8; P(x + 2 + cos(t) * 2, 95 - sin(t) * (4 + (i === 2 ? 2 : i % 2)), k < 5 ? BN1 : BN0); } } R(203, 95, 22, 1, '#3d4435');
  mist(r, 70, 8, '#56703a', 0.17); mist(r, 96, 5, '#6f8a48', 0.08);
  /* 蘆葦 */
  scatter(r, 0, 70, W, H + 6, 5, function (px, py, qq) {
    if (py >= H || wt(px, py) || calm(px, py, -5) || qq > 0.62) return;
    if (!(wt(px - 5, py) || wt(px + 5, py) || wt(px, py + 3) || wt(px, py - 3))) { if (qq > 0.12) return; }
    var tt = (py - 64) / 138, nn = 2 + fl(tt * 3 + qq * 2);
    for (var j = 0; j < nn; j++) { var x0 = px + j * 2 - nn + fl(r() * 2), hg = 3 + tt * 13 * (0.6 + r() * 0.7), ln = (r() - 0.5) * 3; L(x0, py, x0 + ln, py - hg, r() < 0.3 ? '#34401f' : '#1f2916'); if (r() < 0.35) R(x0 + ln, py - hg - 1, 1, 2 + tt * 2, '#4d3c22'); }
  });
  /* 半沉的巨獸肋骨（右前） */
  var wl = 187;
  for (k = 0; k < 2; k++) for (i = 0; i < 8; i++) {
    var bx = 226 + i * 8.5 + (k ? 0 : 4), hh = (15 + sin(i / 7 * PI) * 13) * (k ? 1 : 0.82), by = wl - (k ? 0 : 2);
    for (var a = 0; a <= 26; a++) { t = PI - a / 26 * PI * 0.84; x = bx + 5.5 + cos(t) * 5.5; y = by - sin(t) * hh; R(x, y, (k && a < 9) ? 2 : 1, 1, !k ? BN0 : a < 5 ? '#4a4f3c' : a < 16 ? BN2 : BN1); if (k && a > 8 && a < 14) P(x, y, BN3); }
    if (k) for (a = 1; a < 7; a += 2) P(bx + (a > 3 ? 1 : 0), wl + a, '#2c3027');
  }
  for (i = 0; i < 9; i++) { R(224 + i * 8.5, wl - 1, 5, 2, BN0); P(225 + i * 8.5, wl - 2, BN1); }
  R(220, wl + 1, 78, 1, '#1a2019'); for (i = 0; i < 14; i++) R(218 + r() * 80, wl + 2 + fl(r() * 6), 3 + r() * 8, 1, '#12181a');
  /* 半沉的獸顱（左前） */
  E(96, 181, 13, 8, BN0); E(95, 180, 12, 7, BN1); E(92, 178, 7, 4, BN2); T(180, 186, 76, 90, 72, 92, BN1); T(180, 183, 76, 88, 74, 88, BN2);
  E(100, 181, 3, 3, '#0a0c09'); P(99, 179, BN0); R(77, 184, 3, 1, '#0a0c09');
  for (i = 0; i <= 14; i++) { t = i / 14; R(106 + t * 15, 176 - sin(t * PI * 0.62) * 17, 3 - rd(t * 2), 3 - rd(t * 2), i % 4 ? BN1 : BN0); }
  R(70, 186, 46, 4, '#05080a'); for (i = 0; i < 6; i++) R(70 + i * 8 + (i % 2) * 3, 186 + (i % 3), 5, 1, i % 2 ? '#2c3027' : '#171d1a'); for (i = 0; i < 5; i++) P(74 + i * 4, 185, BN2);
  /* 散顱與碎骨 */
  S(300, 170, ['.lll.', 'lllll', 'ldldl', 'lllll', '.lml.'], { l: BN1, d: '#0a0c09', m: BN0 }); S(40, 142, ['.ll.', 'llll', 'ldld'], { l: BN1, d: '#0a0c09' }); R(39, 145, 6, 1, '#05080a');
  S(214, 128, ['.ll.', 'llll', 'ldld', '.lm.'], { l: BN0, d: '#0a0c09', m: '#3a362d' }); S(352, 126, ['.ll.', 'llll', 'ldld'], { l: BN0, d: '#0a0c09' });
  var bsn = [[128, 150, 6, 0.3], [226, 150, 5, 2.7], [286, 132, 5, 0.4], [118, 112, 4, 0.2], [346, 176, 7, 2.9], [150, 186, 6, 0.5], [206, 108, 3, 0.1]];
  for (i = 0; i < bsn.length; i++) if (!wt(bsn[i][0], bsn[i][1])) bone(bsn[i][0], bsn[i][1], bsn[i][2], bsn[i][3]);
  /* 前景兩側的大樹 */
  mangrove(r, 28, 184, 196, 0.03, '#060906', '#172018', 8, 9, '#101810'); mangrove(r, 376, 192, 204, -0.03, '#060906', '#172018', 8, 9, '#101810');
  /* 磷火與瘴霧 */
  var ws = [[140, 84, 0], [214, 112, 1], [286, 126, 1], [52, 152, 1], [340, 104, 0], [108, 132, 1], [246, 72, 0], [16, 118, 0], [384, 140, 1]];
  for (i = 0; i < ws.length; i++) { wisp(ws[i][0], ws[i][1], ws[i][2]); for (k = 2; k < 12; k += 2) if (wt(ws[i][0], ws[i][1] + 8 + k)) P(ws[i][0], ws[i][1] + 8 + k, '#3f6d57', 0.5); }
  mist(r, 124, 7, '#6f8a48', 0.07); mist(r, 150, 6, '#56703a', 0.06);
  /* 前景葦叢剪影 */
  for (x = -2; x < W; x += 2 + fl(r() * 3)) { if (x > 126 && x < 246) continue; var e2 = min(1, min(abs(x - 126), abs(x - 246)) / 40), hg2 = (6 + r() * 16) * (0.4 + 0.6 * e2); L(x, H, x + (r() - 0.5) * 5, H - hg2, '#050705'); if (r() < 0.3) R(x, H - hg2 - 2, 1, 3, '#1c1810'); }
  for (i = 0; i < 5; i++) Dz(0, i * 2, W, 2, '#070908', 2, 0.5 - i * 0.1);
}

/* ================= 荒野：野徑岔口 ================= */
function crow(x, y, f) { S(x - 2, y - 3, f ? ['.kk..', 'bkkk.', '.kkkk', '..k..'] : ['..kk.', '.kkkb', 'kkkk.', '..k..'], { k: '#060606', b: '#2e2c29' }); }
function wildChakou() {
  var r = rng(1404), i, x, y, t, k, q, calm = calmOf([[80, 130], [300, 120], [183, 160]]);
  bands(0, 0, W, 72, ['#0b0c10', '#0e0f14', '#121319', '#18171b', '#201b1b', '#2a201b', '#35271c', '#402e1d']);
  for (i = 0; i < 10; i++) { x = fl(r() * W) - 20; y = 8 + fl(r() * 46); k = 30 + fl(r() * 70); R(x, y, k, 1, '#0f1015'); R(x + 8, y + 1, k - 14, 1, '#0f1015'); if (y > 34) R(x + 4, y + 2, k * 0.5, 1, '#4a3220', 0.5); }
  hill(prof(r, W, 42, 11, 2), 78, '#1a1d24'); mist(r, 55, 6, '#3a3f48', 0.4);
  hill(prof(r, W, 59, 6, 2), 78, '#14171c', '#1d2026'); mist(r, 66, 5, '#343841', 0.35);
  var gl = [], wv = 0;
  for (x = 0; x < W; x++) { wv = (wv + (r() - 0.5) * 1.6) * 0.88; gl[x] = rd(75 - 15 * Math.exp(-Math.pow((x - 34) / 58, 2)) - 7 * Math.exp(-Math.pow((x - 372) / 46, 2)) + wv); R(x, gl[x], 1, 80 - gl[x], '#12110f'); P(x, gl[x], '#25221d'); if (x & 1) P(x, gl[x] + 1, '#1a1815'); }
  bands(0, 77, W, 125, ['#1c1a14', '#191712', '#161410', '#13120e', '#100f0c', '#0e0d0b']);
  for (x = 0; x < W; x++) if (gl[x] < 77) { R(x, gl[x] + 2, 1, 77 - gl[x], '#17150f'); if (hsh(x, 5) > 0.6) P(x, gl[x] + 3 + fl(hsh(x, 8) * 8), '#221f17'); }
  for (i = 0; i < 520; i++) { x = fl(r() * W); y = 79 + fl(r() * 123); P(x, y, r() < 0.5 ? '#26221a' : '#0c0b09'); }
  /* 山徑：自前景而上，於中左分岔 */
  M = new Uint8Array(W * H);
  function path(pts, w0, w1) { var tot = 0, i, a, b, n, kk, acc = 0; for (i = 1; i < pts.length; i++) tot += abs(pts[i][0] - pts[i - 1][0]) + abs(pts[i][1] - pts[i - 1][1]); for (i = 1; i < pts.length; i++) { a = pts[i - 1]; b = pts[i]; n = abs(b[0] - a[0]) + abs(b[1] - a[1]); for (kk = 0; kk <= n; kk++) { var hw = w0 + (w1 - w0) * Math.pow((acc + kk) / tot, 0.75); mE(a[0] + (b[0] - a[0]) * kk / n, a[1] + (b[1] - a[1]) * kk / n, hw, max(1, hw * 0.3), 1); } acc += n; } }
  path([[198, 214], [190, 176], [174, 140], [160, 117]], 66, 9); path([[160, 117], [136, 103], [104, 91], [78, 81], [58, 72]], 9, 2); path([[160, 117], [198, 105], [242, 94], [292, 84], [336, 77], [364, 74]], 9, 2);
  for (y = 70; y < H; y++) for (x = 0; x < W; x++) if (M[y * W + x]) {
    var edge = !M[(y - 1) * W + x] || !M[min(H - 1, y + 1) * W + x] || !M[y * W + max(0, x - 2)] || !M[y * W + min(W - 1, x + 2)];
    if (edge) { if ((x + y) & 1) P(x, y, '#231f18'); } else P(x, y, y < 110 ? '#2b271d' : y < 150 ? '#28241b' : '#252119');
    if (!edge && hsh(x >> 2, y) > 0.86) P(x, y, hsh(x, y) > 0.5 ? '#322d22' : '#1b1813');
  }
  for (y = 120; y < H; y++) { t = (y - 117) / 85; var c0 = 160 + (198 - 160) * Math.pow(t, 1.25), hw2 = 9 + 57 * Math.pow(t, 1.3); Dz(c0 - hw2 * 0.42, y, 2 + hw2 / 22, 1, '#1a1712', (y & 3) ? 3 : 1); Dz(c0 + hw2 * 0.34, y, 2 + hw2 / 22, 1, '#1a1712', (y & 2) ? 3 : 1); }
  /* 左丘上的大枯樹與群鴉 */
  var ends = [], tb = gl[32] + 2, cx = 32;
  for (y = tb; y >= 22; y--) { t = (tb - y) / (tb - 22); cx = 32 + (tb - y) * 0.09 + sin(y / 8) * 1.5; var hw3 = 0.8 + (1 - t) * 3.4 + (t < 0.1 ? (0.1 - t) * 30 : 0); R(cx - hw3, y, hw3 * 2, 1, '#0b0a09'); if (y % 3) P(rd(cx - hw3), y, '#1f1b16'); if (t > 0.28 && r() < 0.16) { var sd = r() < 0.5 ? -1 : 1; dtree(r, cx, y, 9 + r() * 10, -PI / 2 + sd * (0.7 + r() * 0.6), t < 0.6 ? 2 : 1, '#0b0a09', 3, ends); } }
  dtree(r, cx, 22, 10, -PI / 2 - 0.5, 2, '#0b0a09', 2, ends); dtree(r, cx, 22, 9, -PI / 2 + 0.5, 2, '#0b0a09', 2, ends);
  ends.sort(function (a, b) { return a[1] - b[1] || a[0] - b[0]; });
  for (i = 0, k = 0; i < ends.length && k < 4; i += 5) if (ends[i][0] > 6 && ends[i][1] > 6) { crow(ends[i][0], ends[i][1], k % 2); k++; }
  var fc = [[72, 26], [86, 38], [58, 14], [104, 30]]; for (i = 0; i < fc.length; i++) { x = fc[i][0]; y = fc[i][1]; P(x - 2, y, '#060606'); P(x - 1, y - 1, '#060606'); P(x, y, '#060606'); P(x + 1, y - 1, '#060606'); P(x + 2, y, '#060606'); if (i % 2) P(x, y + 1, '#060606'); }
  /* 灌叢、石、枯草 */
  var RP = ['#0c0b0a', '#201e1a', '#34312a'];
  function scrub(px, py, w, h) { E(px, py - h / 2, w / 2, h / 2, '#11130d', 1, 3); E(px - 1, py - h / 2 + 1, w / 2 - 1, h / 2 - 1, '#12140e'); for (var j = 0; j < w * 0.7; j++) P(px - w / 2 + r() * w * 0.75, py - h + 1 + r() * h * 0.6, r() < 0.3 ? '#2c3220' : '#1e2317'); R(px - w / 2 + 1, py, w - 1, 1, KK, 0.4); }
  for (x = 0; x < W; x += 5 + fl(r() * 9)) if (r() < 0.6) scrub(x, gl[x] + 2, 5 + r() * 6, 3 + r() * 3);
  scatter(r, 0, 82, W, H, 13, function (px, py, qq) {
    if (calm(px, py, 2) || M[py * W + px] || M[py * W + min(W - 1, px + 8)] || M[py * W + max(0, px - 8)]) return;
    var s = 0.5 + (py - 78) / 124;
    if (qq < 0.34) scrub(px, py, (8 + qq * 20) * s, (4 + qq * 9) * s); else if (qq < 0.55) rock(px, py, (5 + qq * 12) * s, (3 + qq * 6) * s, RP);
    else if (qq < 0.9) { var g = 2 + s * 4; L(px, py, px - 1, py - g, '#2f2b20'); L(px + 1, py, px + 2, py - g + 1, '#211e17'); L(px + 2, py, px + 4, py - g + 1, '#2f2b20'); }
  });
  /* 路標 */
  E(166, 111, 9, 2, KK, 0.4);
  for (y = 110; y >= 76; y--) { x = 164 + rd((110 - y) * 0.06); R(x, y, 3, 1, WD1); P(x, y, WD3); if (y % 5 === 0) P(x + 1, y, WD0); } P(166, 75, WD3); P(167, 75, WD1);
  T(80, 84, 149, 166, 149, 166, WD2); R(149, 80, 17, 1, WD4); R(149, 84, 17, 1, WD0); P(148, 81, WD2); P(148, 82, WD2); P(148, 83, WD2); P(147, 82, WD3); P(146, 82, WD2); R(153, 82, 2, 1, WD0); R(157, 81, 1, 3, WD0); R(160, 82, 3, 1, WD0); P(163, 81, WD0);
  R(168, 87, 9, 5, WD1); R(177, 86, 9, 5, WD1); R(168, 87, 9, 1, WD3); R(177, 86, 9, 1, WD3); R(168, 91, 9, 1, WD0); R(177, 90, 9, 1, WD0); P(186, 87, WD1); P(186, 88, WD1); P(186, 89, WD1); P(187, 88, WD2); P(188, 88, WD1); R(171, 89, 3, 1, WD0); R(176, 88, 1, 2, WD0); R(180, 88, 3, 1, WD0);
  L(165, 95, 159, 103, WD0, 2); L(165, 95, 160, 102, WD2); P(166, 94, A2);
  R(167, 96, 1, 6, RD2); P(168, 99, RD2); P(167, 96, RD1);
  rock(160, 112, 7, 3, RP); rock(169, 113, 6, 4, RP); rock(165, 110, 4, 2, RP); L(172, 111, 174, 106, '#2f2b20'); L(157, 111, 155, 107, '#2f2b20');
  crow(165, 75, 1);
  /* 路旁殘祠與獸首石像 */
  var sx = 258, sy = 119;
  E(sx, sy + 1, 20, 3, KK, 0.4);
  R(sx - 16, sy - 6, 32, 6, '#262422'); R(sx - 16, sy - 6, 32, 1, '#403d38'); R(sx - 14, sy - 8, 28, 2, '#2e2c29'); R(sx - 14, sy - 8, 28, 1, '#45423d'); R(sx + 6, sy - 6, 10, 6, '#1a1917');
  for (i = 0; i < 5; i++) P(sx - 14 + i * 6 + (i % 2), sy - 3 + (i % 3), '#151412');
  R(sx - 10, sy - 30, 20, 22, '#090807'); R(sx - 12, sy - 30, 3, 22, '#35322e'); P(sx - 12, sy - 30, '#4f4b45'); R(sx - 12, sy - 30, 1, 22, '#45423d'); R(sx + 9, sy - 26, 3, 18, '#211f1d'); R(sx + 9, sy - 26, 1, 18, '#2e2c29');
  for (i = 0; i < 9; i++) { var rl = sx - 17 + i * 2, rr2 = sx + 17 - i * 2 - (i < 5 ? (5 - i) * 3 : 0); if (rr2 > rl) { R(rl, sy - 31 - i, rr2 - rl, 1, SL[1]); for (x = rl + (i % 2); x < rr2; x += 3) P(x, sy - 31 - i, SL[0]); P(rl, sy - 31 - i, SL[3]); if (i % 2 === 0) for (x = rl + 1; x < rl + (rr2 - rl) * 0.5; x += 3) P(x, sy - 31 - i, SL[2]); } }
  R(sx - 18, sy - 30, 30, 1, SL[2]); P(sx - 19, sy - 31, SL[2]); P(sx - 20, sy - 32, SL[3]); R(sx - 1, sy - 41, 3, 2, SL[2]);
  L(sx + 13, sy - 28, sx + 19, sy - 9, SL[1], 2); L(sx + 13, sy - 28, sx + 19, sy - 9, SL[2]); R(sx + 15, sy - 4, 5, 2, SL[1]); P(sx + 22, sy - 1, SL[0]); R(sx + 20, sy - 1, 4, 1, SL[1]);
  R(sx - 5, sy - 19, 10, 11, A1); R(sx - 6, sy - 19, 12, 3, A1); R(sx - 6, sy - 19, 3, 11, A2); R(sx + 3, sy - 18, 3, 10, A0); R(sx - 3, sy - 12, 6, 1, A0); R(sx - 6, sy - 9, 12, 1, A2);      // 坐像身
  R(sx - 3, sy - 26, 6, 7, A1); R(sx - 3, sy - 26, 2, 7, A2); R(sx - 6, sy - 23, 3, 2, A2); P(sx - 7, sy - 22, A1); P(sx - 1, sy - 24, '#090807');                                        // 禽首與喙
  P(sx - 2, sy - 27, RD2); P(sx - 1, sy - 28, RD2); P(sx, sy - 27, RD2); P(sx - 4, sy - 20, RD2);                                                                                  // 殘冠與垂肉
  R(sx + 1, sy - 27, 3, 4, '#090807'); P(sx, sy - 24, '#090807'); P(sx + 1, sy - 23, '#090807'); P(sx + 2, sy - 22, '#090807'); L(sx - 2, sy - 18, sx + 3, sy - 13, '#151412');           // 崩裂
  R(sx + 11, sy - 11, 4, 3, A1); P(sx + 11, sy - 11, A2); P(sx + 14, sy - 12, A1);                                                                                                // 落地的殘首
  R(sx - 13, sy - 24, 1, 7, RD1); P(sx - 14, sy - 18, RD2); P(sx - 13, sy - 17, RD2); R(sx - 9, sy - 10, 4, 1, BZ2); R(sx - 8, sy - 9, 2, 1, BZ1); P(sx - 7, sy - 12, RD1); P(sx - 7, sy - 11, A2);
  P(sx - 15, sy - 9, JD2); P(sx - 14, sy - 10, JD3); P(sx + 12, sy - 7, JD3); P(sx - 2, sy - 33, JD3); P(sx - 8, sy - 32, JD2);
  L(sx - 18, sy, sx - 20, sy - 5, '#2f2b20'); L(sx - 17, sy, sx - 16, sy - 4, '#211e17'); L(sx + 17, sy, sx + 19, sy - 4, '#2f2b20');
  /* 前景岩與暗叢 */
  crag(r, 16, H + 2, 86, 40, ['#090908', '#151412', '#23211d']); crag(r, 386, H + 2, 74, 36, ['#090908', '#141312', '#211f1c']); crag(r, 74, H + 2, 30, 13, ['#090908', '#161514', '#24221e']);
  for (i = 0; i < 10; i++) { x = i < 5 ? fl(r() * 110) : 300 + fl(r() * 98); E(x, H + 2, 9 + r() * 8, 5 + r() * 6, '#080907', 1, 3); E(x, H + 3, 8 + r() * 6, 4 + r() * 4, '#080907'); }
  mist(r, 80, 6, '#4a4238', 0.14); mist(r, 112, 5, '#4a4238', 0.06);
  for (i = 0; i < 5; i++) Dz(0, i * 2, W, 2, '#0a0908', 2, 0.5 - i * 0.1);
}

/* ================= 戰鬥背景：酉神裂口 ================= */
function quill(r, x0, y0, x1, y1, wid, pal, cut) {     // 巨羽：羽軸＋兩側羽枝，cut<1 為折斷；pal=[暗, 中, 亮, 軸, 底光]
  var dx = x1 - x0, dy = y1 - y0, len = sqrt(dx * dx + dy * dy), ux = dx / len, uy = dy / len, nx = -uy, ny = ux, n = fl(len * (cut || 1)), gap = 0, i, s, t, px, py, cv;
  for (i = 0; i < n; i++) {
    t = i / len; cv = sin(t * PI) * len * 0.05; px = x0 + ux * i + nx * cv; py = y0 + uy * i + ny * cv;
    var pf = t < 0.13 ? 0 : min(1, (t - 0.13) / 0.16) * Math.pow(max(0, 1 - max(0, (t - 0.45) / 0.55)), 0.55);
    if (gap > 0) { gap--; continue; } if (r() < 0.04) { gap = 1 + fl(r() * 3); continue; }
    if (pf <= 0) continue;
    for (s = -1; s <= 1; s += 2) {
      var upper = ny * s < 0, bl = wid * pf * (upper ? 1 : 0.78) * (0.82 + r() * 0.25), bx = px + (nx * s * 0.78 + ux * 0.62) * bl, by = py + (ny * s * 0.78 + uy * 0.62) * bl;
      L(px, py, bx, by, upper ? ((i & 1) ? pal[1] : pal[2]) : ((i & 1) ? pal[0] : pal[1]));
      if (!upper && (i % 3) === 0) L(px + (bx - px) * 0.55, py + (by - py) * 0.55, bx, by, pal[4]);
      P(bx, by, upper ? pal[1] : pal[0]);
    }
  }
  for (i = 0; i < n; i++) {
    t = i / len; cv = sin(t * PI) * len * 0.05; px = x0 + ux * i + nx * cv; py = y0 + uy * i + ny * cv;
    var th = t < 0.35 ? 3 : t < 0.75 ? 2 : 1; R(px - (th >> 1), py - (th >> 1), th, th, pal[3]); if (th > 1) P(px - (th >> 1), py + th - 1 - (th >> 1), pal[1]);
  }
  if (cut && cut < 1) { P(px + ux * 2 + nx, py + uy * 2 + ny, pal[3]); P(px + ux * 3 - nx, py + uy * 3 - ny, pal[2]); P(px + ux, py + uy - 1, pal[3]); }
}
function strataOf(r, n, kinds) { var a = [], k = 0, c = 0; for (var y = 0; y < n; y++) { if (k-- <= 0) { k = 1 + fl(r() * 7); c = fl(r() * kinds); } a.push(c); } return a; }
function wallPlane(r, side, baseFn, amp, pal, rim, st, tilt, dark) {     // 一層崖壁：水平地層＋內緣血光
  var off = 0, k = 0, ph = r() * 6, e = [], rc = rgb(rim);
  for (var y = 0; y < H; y++) {
    if (k-- <= 0) { k = 3 + fl(r() * 11); off = (r() - 0.5) * amp; }
    var xe = rd(baseFn(y) + off + sin(y / 17 + ph) * 3); e.push(xe);
    for (var i = 0; i < xe && i < W; i++) {
      var x = side < 0 ? i : W - 1 - i, dd = xe - 1 - i, seg = fl((i + ph * 9) / 15), yy = y + rd(sin(i / 21 + ph) * 2.5 + dd * tilt) + 60;
      var s = st[yy % st.length], c = pal[s], m = dark * (hsh(seg, 7) > 0.55 ? 0.84 : 1) * (s !== st[(yy + 1) % st.length] ? 0.6 : 1) * ((i + ph * 9) % 15 < 1 ? 0.7 : 1);
      if (hsh(x, y) > 0.9) m *= 1.18;
      var q = (y * W + x) * 4;
      if (dd === 0 || (dd === 1 && (y & 1))) { D[q] = rc[0]; D[q + 1] = rc[1]; D[q + 2] = rc[2]; }
      else if (dd < 5 && ((x + y) & 1)) { D[q] = c[0] * m * 0.6 + rc[0] * 0.4; D[q + 1] = c[1] * m * 0.6 + rc[1] * 0.4; D[q + 2] = c[2] * m * 0.6 + rc[2] * 0.4; }
      else { D[q] = c[0] * m; D[q + 1] = c[1] * m; D[q + 2] = c[2] * m; }
    }
  }
  return e;
}
function dgLiekou() {
  var r = rng(1505), x, y, i, k, t;
  R(0, 0, W, H, '#080607');
  /* 深淵血光 */
  E(199, 150, 124, 132, '#0d0708'); E(199, 160, 94, 106, '#130809'); E(199, 170, 68, 82, '#1a0a0a'); E(199, 182, 44, 58, '#210c0b'); E(199, 192, 26, 36, '#2a0e0c');
  /* 極高處的天裂 */
  for (x = 118; x < 284; x++) { var d = abs(x - 203) / 80, hh = rd(36 * (1 - d * d) + sin(x / 5) * 2 + (hsh(x, 9) - 0.5) * 5); if (hh > 0) { R(x, 0, 1, hh, '#1c0a0a'); R(x, 0, 1, hh * 0.72, '#2b0d0c'); R(x, 0, 1, hh * 0.44, '#45120f'); R(x, 0, 1, hh * 0.2, '#6e1c16'); } }
  var sk = jag(r, [[146, 4], [176, 8], [204, 3], [230, 9], [264, 3]], 5, 2.6); crack(sk, [[RD1, 1, 3], [RED, 1, 1]]); crack(sk.slice(4, sk.length - 4), [[EMB, 1, 1]]);
  /* 深處的巨門 */
  var DR = '#2c1210', DR2 = '#421a15';
  T(96, 184, 160, 198, 171, 198, '#150909', 0.6); T(96, 184, 200, 239, 200, 228, '#150909', 0.6);
  R(148, 92, 103, 3, DR); R(144, 89, 111, 3, DR); R(141, 87, 6, 2, DR); R(252, 87, 6, 2, DR); P(140, 86, DR); P(258, 86, DR); R(152, 95, 4, 3, DR); R(243, 95, 4, 3, DR);
  for (y = 95; y < 186; y++) {
    t = (y - 95) / 91; var l = rd(159 + t * 12), rr = rd(239 - t * 12);
    P(l, y, DR); P(l + 1, y, DR, 0.5); P(rr, y, DR); P(rr - 1, y, DR, 0.5); if (y % 2) P(199, y, RD1, 0.85 - t * 0.5); else P(199, y, RD2, 0.6);
    if ((y - 101) % 13 === 0) for (x = l + 7; x < rr - 5; x += 9) if (abs(x - 199) > 4) P(x, y, DR2);
  }
  R(198, 95, 3, 90, RD2, 0.22); E(191, 142, 2, 2, DR2); E(207, 142, 2, 2, DR2); P(191, 142, '#150909'); P(207, 142, '#150909');
  /* 三層崖壁（遠→近） */
  var S1 = strataOf(r, 173, 4), S2 = strataOf(r, 211, 6), S3 = strataOf(r, 257, 9);
  var P1 = pals([['#130b0a', '#180d0b', '#1d0f0c', '#150a09']])[0], P2 = pals([['#160e0c', '#1e130f', '#261812', '#2c1a13', '#1a1412', '#2e1511']])[0];
  var P3 = pals([['#17100d', '#221610', '#2e1d13', '#3a251a', '#2a2420', '#40201a', '#44341f', '#100d0c', '#4c4638']])[0];
  function b1(y) { return 146 + 10 * Math.pow(max(0, (64 - y) / 64), 1.4) + (y > 150 ? (y - 150) * 0.3 : 0); }
  function b2(y) { return 106 + 20 * Math.pow(max(0, (62 - y) / 62), 1.5) + (y > 150 ? (y - 150) * 0.5 : 0); }
  function b3(y) { return 56 + 30 * Math.pow(max(0, (72 - y) / 72), 1.5) + (y > 168 ? (y - 168) * 0.9 : 0); }
  wallPlane(r, -1, b1, 8, P1, '#3a1512', S1, 0.05, 1); wallPlane(r, 1, b1, 8, P1, '#3a1512', S1, 0.05, 1);
  mist(r, 40, 9, RD1, 0.12, 110, 290); mist(r, 120, 8, RD1, 0.08, 120, 280);
  wallPlane(r, -1, b2, 12, P2, '#5e1f19', S2, 0.07, 0.95); wallPlane(r, 1, b2, 12, P2, '#5e1f19', S2, 0.07, 0.95);
  /* 上湧的赤霧 */
  for (i = 0; i < 34; i++) { x = 104 + r() * 190; var y0 = 150 + r() * 34, len = 60 + r() * 120, w = 2 + fl(r() * 6), ph = r() * 6; for (y = y0; y > y0 - len && y >= 0; y--) { t = (y0 - y) / len; R(x + sin(y / 17 + ph) * 5 * t - w / 2, y, w * (1 + t), 1, RD1, 0.055 * (1 - t) + 0.012); } }
  var QP = ['#3d382f', '#5e5848', '#807863', '#a59c88', '#5a3028'], QD = ['#2c2823', '#443f35', '#5c5647', '#756e5c', '#40221d'];
  quill(r, 124, -6, 146, 44, 9, QD, 0.8); quill(r, 300, -8, 276, 50, 10, QD, 0.85);
  var eL = wallPlane(r, -1, b3, 16, P3, '#8c2c22', S3, 0.1, 1), eR = wallPlane(r, 1, b3, 16, P3, '#8c2c22', S3, 0.1, 1);
  for (i = 0; i < 40; i++) { x = r() < 0.5 ? fl(r() * 60) : W - 1 - fl(r() * 60); y = fl(r() * 180); k = 4 + fl(r() * 16); R(x, y, 1, k, '#0c0908', 0.7); if (r() < 0.4) R(x + 1, y + 1, 1, k - 2, '#4a3324', 0.4); }
  for (i = 0; i < 16; i++) { x = r() < 0.5 ? 4 + fl(r() * 44) : W - 5 - fl(r() * 44); y = 20 + fl(r() * 150); P(x, y, BN1); P(x + 1, y, BN0); if (i % 3 === 0) { P(x + 1, y - 1, BN2); P(x + 2, y - 1, BN0); } }
  /* 自崖壁刺出的巨羽殘骸 */
  quill(r, 6, 108, 134, 36, 18, QP, 1); quill(r, -6, 160, 86, 122, 12, QP, 0.74); quill(r, 30, 30, 96, 4, 9, QD, 0.9);
  quill(r, 392, 84, 258, 26, 20, QP, 1); quill(r, 404, 176, 318, 138, 12, QP, 0.7); quill(r, 372, 22, 322, -4, 8, QD, 1);
  for (i = 0; i < 6; i++) { var qb = [[6, 108], [0, 158], [30, 30], [392, 84], [397, 174], [372, 22]][i]; E(qb[0], qb[1], 7, 6, '#0c0908'); E(qb[0], qb[1], 5, 4, '#17100d', 1, 2); }
  /* 立足的岩臺 */
  var ft = [], wv = 0;
  for (x = 0; x < W; x++) { wv = (wv + (r() - 0.5) * 2.4) * 0.85; ft[x] = rd(183 - max(0, abs(x - 199) - 112) * 0.24 + sin(x / 31) * 2.5 + wv); R(x, ft[x], 1, H - ft[x], '#100c0a'); P(x, ft[x], hsh(x, 3) > 0.45 ? '#5e1f19' : '#2a1512'); P(x, ft[x] + 1, '#21140f'); if (x & 1) P(x, ft[x] + 2, '#1a100d'); }
  Dz(0, 204, W, 2, '#0c0908', 2); R(0, 206, W, 20, '#0c0908'); Dz(0, 226, W, 2, '#090707', 2); R(0, 228, W, 22, '#090707');
  for (i = 0; i < 420; i++) { x = fl(r() * W); y = ft[x] + 3 + fl(r() * (H - ft[x] - 3)); P(x, y, r() < 0.5 ? '#1c130f' : '#060505'); }
  for (i = 0; i < 30; i++) { x = fl(r() * W); y = ft[x] + 6 + fl(r() * 50); R(x, y, 6 + fl(r() * 16), 1, '#19110e'); }
  var fc = [[[20, 206], [58, 214], [96, 210]], [[300, 212], [340, 206], [384, 216]], [[120, 236], [160, 242]], [[236, 240], [282, 234]]];
  for (i = 0; i < fc.length; i++) { var cj = jag(r, fc[i], 5, 2); crack(cj, [['#050404', 1, 1]]); if (i < 2) for (k = 2; k < cj.length - 1; k += 3) P(cj[k][0], cj[k][1], RD2); }
  var FRK = ['#070505', '#17100e', '#2a1a15'];
  for (i = 0; i < 14; i++) { x = i % 2 ? 4 + r() * 70 : W - 4 - r() * 70; rock(x, ft[rd(x)] + 4 + r() * 54, 6 + r() * 12, 3 + r() * 6, FRK); }
  quill(r, 10, 238, 96, 224, 8, QP, 0.82); quill(r, 394, 230, 334, 240, 7, QP, 0.6);
  for (i = 0; i < 12; i++) { x = i % 2 ? 20 + r() * 90 : 300 + r() * 90; y = 212 + r() * 34; L(x, y, x + 3 + r() * 3, y - 1 - r() * 2, QP[1]); P(x, y, QP[2]); }
  S(52, 208, ['.lll.', 'lllll', 'ldldl', '.lml.'], { l: BN0, d: '#070505', m: '#34302a' }); bone(338, 222, 6, 0.3); bone(64, 232, 5, 2.8);
  /* 崖緣翻湧的霧與餘燼 */
  mist(r, 174, 12, RD1, 0.16, 50, 350); mist(r, 168, 6, RED, 0.06, 90, 310);
  for (i = 0; i < 70; i++) { x = 60 + r() * 280; y = r() * 180; P(x, y, r() < 0.25 ? EMB : RD1, 0.35 + r() * 0.4); }
  crag(r, 10, H + 2, 70, 30, ['#060505', '#120d0b', '#231612']); crag(r, 390, H + 2, 74, 32, ['#060505', '#120d0b', '#231612']);
  vignette(9, 0.6);
}

/* ================= 戰鬥背景：無名古塚 ================= */
function warrior(cx, yb, h, w, s, pal, broken) {       // 俑：s 為受光側（朝墓室中央）；pal=[暗, 中, 亮, 綠緣]
  for (var j = 0; j < h; j++) {
    var t = j / h, hw, off = 0, gap = 0;
    if (t < 0.045) { hw = 0.1; off = -0.1 * s; }
    else if (t < 0.16) hw = 0.19 * sqrt(max(0.05, 1 - Math.pow((t - 0.1) / 0.062, 2))) + 0.02;
    else if (t < 0.19) hw = 0.12;
    else if (t < 0.25) hw = 0.26 + (t - 0.19) / 0.06 * 0.24;
    else if (t < 0.56) hw = 0.5 - (t - 0.25) * 0.12;
    else if (t < 0.76) hw = 0.42 + (t - 0.56) * 0.5;
    else if (t < 0.95) { hw = 0.36; gap = 0.07; }
    else hw = 0.46;
    if (broken === 1 && t < 0.175) continue;
    if (broken === 2 && t > 0.25 && t < 0.5) hw *= 0.78;
    var y = yb - h + j, half = hw * w, l = rd(cx + off * w - half), rr = rd(cx + off * w + half), ww = max(1, rr - l), lw = max(1, rd(ww * 0.22)), dw = rd(ww * 0.3);
    R(l, y, ww, 1, pal[1]);
    if (s > 0) { R(rr - lw, y, lw, 1, pal[2]); R(l, y, dw, 1, pal[0]); if (j % 2) P(rr - 1, y, pal[3]); } else { R(l, y, lw, 1, pal[2]); R(rr - dw, y, dw, 1, pal[0]); if (j % 2) P(l, y, pal[3]); }
    if (gap) R(rd(cx - gap * w), y, max(1, rd(gap * 2 * w)), 1, '#050404');
    if (t > 0.26 && t < 0.56 && ww > 5 && (j % max(2, rd(h / 24))) === 0) R(l + 1, y, ww - 2, 1, pal[0]);
    if (abs(t - 0.56) < 0.012 || abs(t - 0.19) < 0.01) R(l, y, ww, 1, pal[0]);
  }
  if (h > 70 && broken !== 1) { var hy = rd(yb - h + h * 0.1); R(cx - 0.11 * w, hy, 0.22 * w, max(1, h * 0.014), pal[0]); R(cx - 0.02 * w, hy + h * 0.014, max(1, 0.04 * w), h * 0.022, pal[0]); }
  R(cx - w * 0.56, yb, w * 1.12, max(1, h * 0.035), pal[0]);
}
function glamp(x, y, h, lit) {                        // 青焰銅燈：x 中心、y 腳底
  if (lit) { glow(x, y - h - 4, 16 + lit * 8, '#4f9a6a', 0.035 + lit * 0.02); glow(x, y - h - 3, 6 + lit * 2, '#7fd08a', 0.08); }
  R(x - 4, y - 1, 9, 1, BZ0); R(x - 3, y - 2, 7, 1, BZ1); R(x - 1, y - h, 2, h - 2, BZ0); R(x - 1, y - h, 1, h - 2, BZ1); R(x - 2, y - rd(h * 0.5), 4, 2, BZ1); P(x - 2, y - rd(h * 0.5), BZ2);
  R(x - 4, y - h - 1, 9, 2, BZ1); R(x - 4, y - h - 1, 4, 1, BZ3); R(x - 3, y - h + 1, 7, 1, BZ0);
  if (lit) { R(x - 1, y - h - 3, 3, 2, '#3f8d57'); P(x, y - h - 3, '#d8f2c8'); P(x, y - h - 4, '#7fd08a'); if (lit > 0.5) { P(x, y - h - 5, '#7fd08a'); P(x + 1, y - h - 6, '#3f8d57'); P(x - 1, y - h - 4, '#3f8d57'); P(x, y - h - 2, '#d8f2c8'); } }
  else P(x, y - h - 2, '#2a4a3c');
}
function dgGuzhong() {
  var r = rng(1606), x, y, i, k, q, c, VX = 199, VY = 110, BW = 62, BT = 40, BB = 38;
  var SP = pals([['#090807', '#131210', '#1a1815', '#22201c', '#2b2823', '#34302a']])[0], NI = [[0.31, 0.42], [0.49, 0.6], [0.67, 0.78], [0.85, 0.96]];
  var MO = rgb('#3a2e18'), MR = rgb('#3d1a15'), MT = rgb('#17322b'), NB = rgb('#050404'), CE = [rgb('#080706'), rgb('#0e0d0b')];
  for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
    var dx = x - VX, dy = y - VY, kx = abs(dx) / BW, ky = dy > 0 ? dy / BB : -dy / BT, kk = max(kx, ky), lv, v, w, u, jt, m = 1;
    c = null;
    if (kk <= 1) {                                             // 後壁
      var by = y - (VY - BT), bx = x - (VX - BW), row = fl(by / 13), ox = bx + (row & 1) * 10;
      lv = (by % 13 === 12 || ox % 21 === 20) ? 0 : 2 + (hsh(fl(ox / 21), row + 40) > 0.65 ? 1 : 0); m = 0.62;
    } else if (kx >= ky) {                                     // 側壁：w=深度(1=後壁)，v=高度
      w = 1 / kx; v = dy / kx; var inN = -1;
      for (k = 0; k < 4; k++) if (w > NI[k][0] && w < NI[k][1]) inN = k;
      if (inN >= 0 && v > -23 && v < 30) {
        if (w > NI[inN][1] - 0.022) { lv = 3; m = 0.5 + 0.5 * min(1, (kx - 1) / 1.6); } else if (v > 27.5) { lv = 2; m = 0.8; } else c = NB;
      } else {
        var cs = v < -28 ? 0 : v < -8 ? 1 : v < 12 ? 2 : v < 31 ? 3 : 4, ww = w * 9 + (cs & 1) * 0.5;
        jt = (ww - fl(ww)) < 11 / (BW * kx * kx) || abs(v + 28) < 0.5 / kx + 0.3 || abs(v + 8) < 0.5 / kx + 0.3 || abs(v - 12) < 0.5 / kx + 0.3 || abs(v - 31) < 0.5 / kx + 0.3;
        lv = jt ? 0 : 2 + (hsh(fl(ww), cs + 9) > 0.6 ? 1 : 0) + (cs === 4 ? -1 : 0);
        m = 0.5 + 0.5 * min(1, (kx - 1) / 1.6);
        if (!jt && v > -38.5 && v < -29.5 && hsh(fl(w * 120), fl(v * 2)) > 0.38) c = (v < -37 || v > -31) ? MO : (((fl(w * 44) & 1) ^ (v > -34 ? 1 : 0)) ? MR : MT);     // 壁頂彩繪帶
        else if (!jt && cs > 0 && cs < 4 && inN < 0) { var pg = fbm(w * 420, v * 4 + 300, 16); if (pg > 0.64 && hsh(x, y) > 0.3) c = MR; else if (pg < 0.3 && hsh(x, y) > 0.4) c = MT; else if (abs(v - 2) < 1.2 && hsh(x >> 1, 3) > 0.3) c = MO; }
      }
    } else if (dy > 0) {                                       // 地面
      w = 1 / ky; u = dx / ky + 62; var col = fl(u / 20.67), wz = w * 6 + (col & 1) * 0.5;
      jt = (u - col * 20.67) < 1.15 / ky || (wz - fl(wz)) < 7.5 / (BB * ky * ky);
      lv = jt ? 0 : 2 + (hsh(col, fl(wz) + 70) > 0.6 ? 1 : 0); m = 0.45 + 0.4 * min(1, (ky - 1) / 1.9);
    } else {                                                   // 頂
      w = 1 / ky; u = dx / ky; c = ((w * 5 - fl(w * 5)) < 0.2 || abs(((u + 300) % 31) - 15) > 13.6) ? CE[1] : CE[0];
    }
    q = (y * W + x) * 4;
    if (c && (c === NB || c === CE[0] || c === CE[1])) { D[q] = c[0]; D[q + 1] = c[1]; D[q + 2] = c[2]; continue; }
    m = min(1, fl(m * 7 + bay(x, y) * 0.9) / 7);
    if (!c) c = SP[max(0, min(5, lv))];
    D[q] = c[0] * m; D[q + 1] = c[1] * m; D[q + 2] = c[2] * m;
  }
  /* 後壁：壁畫殘帶、龕、石槨臺 */
  for (x = 138; x < 261; x++) for (y = 72; y < 80; y++) if (hsh(x, y) > 0.42) P(x, y, (y < 73 || y > 78) ? '#2a2112' : (((x >> 2) & 1) ^ (y > 75 ? 1 : 0)) ? '#2a1310' : '#11241f');
  for (i = 0; i < 2; i++) for (x = 0; x < 20; x++) for (y = 86; y < 140; y++) { var mx = (i ? 239 : 141) + x; if (hsh(mx, y) > 0.5) { k = fl((y - 86) / 6); P(mx, y, (x < 2 || x > 17) ? '#2a2112' : (k % 3 === 0) ? '#2a1310' : (k % 3 === 1 && (x + k) % 6 < 3) ? '#11241f' : '#1a1815'); } }
  R(163, 82, 73, 66, '#0e0d0b'); R(165, 84, 69, 64, '#080706'); R(163, 82, 73, 1, '#24221e'); R(163, 82, 1, 66, '#1c1a17');
  for (y = 86; y < 116; y++) for (x = 184; x < 215; x++) { var rr = sqrt((x - 199) * (x - 199) + (y - 101) * (y - 101)); if (hsh(x, y) > 0.4) { if (rr < 14 && rr >= 11) P(x, y, '#2a1310'); else if (rr < 8 && rr >= 5) P(x, y, '#2a2112'); else if (rr < 2.5) P(x, y, '#2a1310'); } }
  for (i = 0; i < 4; i++) for (x = 170; x < 229; x++) if (hsh(x, i) > 0.35 && abs(x - 199) > 16 - i * 4) P(x, 96 + i * 4, i % 2 ? '#11241f' : '#2a1310');
  R(164, 141, 70, 7, '#151311'); R(164, 141, 70, 1, '#2b2823'); R(170, 136, 58, 5, '#181614'); R(170, 136, 58, 1, '#2e2b26'); R(204, 137, 24, 4, '#100f0d'); R(210, 142, 24, 6, '#0e0d0b');
  R(178, 124, 42, 12, '#14120f'); R(178, 124, 14, 12, '#1c1a16'); T(119, 124, 183, 216, 177, 221, '#1d1a16'); R(183, 119, 33, 1, '#38342c'); R(179, 123, 40, 1, '#2a2620'); R(206, 120, 12, 4, '#141210');
  R(186, 119, 2, 17, BZ0); R(210, 119, 2, 17, BZ0); P(186, 119, BZ2); P(210, 119, BZ1); P(186, 124, BZ1); R(197, 128, 4, 4, '#1f0f0d'); P(198, 129, RD2); P(199, 130, RD2);
  /* 側龕中的陶俑 */
  var WP = ['#0d0907', '#1d1510', '#2b1f17', '#2c4436'];
  for (i = 3; i >= 0; i--) for (k = -1; k <= 1; k += 2) {
    var xa = VX + k * BW / NI[i][0], xb = VX + k * BW / NI[i][1], wcx = (xa + xb) / 2, kc = abs(wcx - VX) / BW;
    warrior(wcx + k * abs(xa - xb) * 0.04, VY + 28.5 * kc, 45 * kc, abs(xa - xb) * 0.6, -k, WP, (k > 0 && i === 2) ? 1 : (k < 0 && i === 1) ? 2 : 0);
  }
  R(250, 150, 4, 3, WP[1]); P(250, 150, WP[2]);                                   // 墮地的俑首
  /* 燈：懸燈、槨前小燈、前景立燈 */
  for (k = -1; k <= 1; k += 2) for (y = 0; y < 27; y++) P(199 + k * 11 + ((y >> 1) & 1), y, (y & 1) ? '#3a3020' : '#1d180f');
  R(186, 27, 27, 2, BZ1); R(186, 27, 12, 1, BZ3); R(187, 29, 25, 1, BZ0); R(198, 29, 3, 3, BZ0);
  glow(199, 24, 26, '#4f9a6a', 0.04);
  for (k = -1; k <= 1; k++) { x = 199 + k * 10; glow(x, 24, 5, '#7fd08a', 0.08); R(x - 1, 24, 3, 2, '#3f8d57'); P(x, 24, '#d8f2c8'); P(x, 23, '#7fd08a'); if (k) P(x, 22, '#3f8d57'); }
  glamp(157, 149, 10, 0.3); glamp(241, 149, 10, 0);
  glamp(64, 238, 58, 1); glamp(334, 240, 60, 0.45);
  /* 地面：塵、碎陶、殘俑 */
  for (i = 0; i < 260; i++) { x = fl(r() * W); y = 150 + fl(r() * 100); if (abs(x - VX) / BW < (y - VY) / BB) P(x, y, r() < 0.5 ? '#24211d' : '#070605'); }
  for (i = 0; i < 16; i++) { x = i % 2 ? 6 + r() * 96 : 296 + r() * 96; y = 214 + r() * 32; R(x, y, 2 + fl(r() * 4), 1 + fl(r() * 2), WP[1]); P(x, y, WP[2]); }
  E(26, 240, 9, 7, WP[1]); E(24, 238, 6, 4, WP[2]); R(22, 239, 3, 1, WP[0]); R(28, 240, 2, 1, WP[0]); R(20, 232, 5, 3, WP[1]); R(17, 246, 20, 2, KK, 0.5);
  T(232, 246, 352, 372, 346, 392, WP[1]); T(232, 246, 352, 358, 346, 362, WP[2]); R(346, 247, 46, 2, KK, 0.5); for (y = 235; y < 246; y += 3) R(350, y, 36, 1, WP[0]);
  vignette(9, 0.62);
}

/* ---------- 產出 ---------- */
function scene(id, w, h, fn) {
  var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  var ctx = cv.getContext('2d'), img = ctx.createImageData(w, h);
  W = w; H = h; D = img.data;
  for (var i = 3; i < D.length; i += 4) D[i] = 255;
  R(0, 0, w, h, K0); fn();
  ctx.putImageData(img, 0, 0);
  URLS[id] = cv.toDataURL('image/png'); SIZES[id] = [w * 2, h * 2];
  D = null; M = null;
}
scene('wild_fuzhao', 398, 202, wildFuzhao);
scene('wild_chakou', 398, 202, wildChakou);
scene('dg_liekou', 398, 250, dgLiekou);
scene('dg_guzhong', 398, 250, dgGuzhong);

var css = '', ids = Object.keys(URLS);
for (var n = 0; n < ids.length; n++) css += '.sc-' + ids[n] + '{background-image:url(' + URLS[ids[n]] + ');background-size:100% 100%;image-rendering:pixelated}\n';
var st = document.createElement('style'); st.id = 'shl-scenes-map'; st.textContent = css;
(document.head || document.documentElement).appendChild(st);

/* ---------- 擴充登錄表（不改動其他檔案） ---------- */
var base = window.SHL_SCENES || {}, own = Object.prototype.hasOwnProperty, out = {}, key;
for (key in base) if (own.call(base, key)) out[key] = base[key];
if (!out.buildings) out.buildings = {};
out.has = function (id) { return own.call(URLS, id) || (typeof base.has === 'function' ? !!base.has(id) : false); };
out.list = function () { var a = (typeof base.list === 'function') ? base.list().slice() : []; for (var i = 0; i < ids.length; i++) if (a.indexOf(ids[i]) < 0) a.push(ids[i]); return a; };
out.size = function (id) { return SIZES[id] ? SIZES[id].slice() : (typeof base.size === 'function' ? base.size(id) : null); };   // 顯示尺寸 [w, h]
out.mapRenderMs = now() - T0;
window.SHL_SCENES = out;
})();
