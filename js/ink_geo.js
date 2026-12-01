/* 《山海錄》DEV-ART2-f 水墨輿圖的顯示座標：整張拉開、地點照規模畫。須在 js/stage_data.js 之後載入（資料在 SHL_STAGE_DATA.GEO）。
 * 只管「畫在哪、畫多大」，不碰路網與時數；?art=0 的像素輿圖不經過這裡（on() 為 false 時 js/sites.js、js/ui_world.js 照舊用 D.NODES 的 x、y、at）。
 * ・pos(id)：輿圖上的點用表（GEO.AT），其他節點（插在路上的小地點）用 xy(原座標)。
 * ・xy(x, y)：原座標 → 水墨座標。每一軸一條單調折線（WX、WY），再加上表裡各點的偏差（高斯權重淡出），
 *   所以河、官道的折點、只能看的點、動態點都跟著附近的地點一起挪。inv(x, y)：只反算折線（底圖取地形格、判斷在哪一區用）。
 * ・tier(id)：規模分級（0 大城 … 4 單一地標）；mult(id)：小景放大幾倍；patch(id)：大片地方的範圍（多邊形，水墨格）。 */
'use strict';

(function () {
  const SD = window.SHL_STAGE_DATA, GEO = SD && SD.GEO;
  if (!GEO) return;
  const on = () => !!(window.SHL_WMAP_INK && window.SHL_WMAP_INK.on());
  // 單調折線：T 是 [a, b] 的表，由 a 查 b（i=0）或由 b 查 a（i=1）
  function pl(T, v, i) {
    const j = 1 - i;
    if (v <= T[0][i]) return T[0][j] + (v - T[0][i]);
    for (let k = 1; k < T.length; k++) if (v <= T[k][i]) { const a = T[k - 1], b = T[k], u = (v - a[i]) / ((b[i] - a[i]) || 1); return a[j] + (b[j] - a[j]) * u; }
    const L = T[T.length - 1]; return L[j] + (v - L[i]);
  }
  const wx = (x) => pl(GEO.WX, x, 0), wy = (y) => pl(GEO.WY, y, 0);
  const inv = (x, y) => [pl(GEO.WX, x, 1), pl(GEO.WY, y, 1)];
  // 表裡各點：原座標經折線換算後，跟表上的位置差多少（第一次用到才算；D.NODES 載入後才有）
  let RES = null;
  function res() {
    if (RES) return RES;
    const D = window.SHL_DATA; if (!D) return [];
    const T = Object.assign({}, GEO.AT, GEO.PIN || {});   // PIN：不上輿圖、但河要對準的點（官道河橋）
    RES = Object.keys(T).filter((id) => D.NODES[id]).map((id) => { const n = D.NODES[id], p = [wx(n.x), wy(n.y)]; return [p[0], p[1], T[id][0] - p[0], T[id][1] - p[1], GEO.AT[id] ? 1 : 8]; });   // 釘子的權重大：附近的河一定過那一點
    return RES;
  }
  const S2 = GEO.SIGMA * GEO.SIGMA;
  function xy(x, y) {
    const X = wx(x), Y = wy(y), R = res(); let sx = 0, sy = 0, sw = 0.12;   // 0.12：離所有點都遠的地方，偏差淡到 0
    for (let i = 0; i < R.length; i++) { const d2 = (R[i][0] - X) * (R[i][0] - X) + (R[i][1] - Y) * (R[i][1] - Y); if (d2 > S2 * 9) continue; const w = Math.exp(-d2 / S2) * R[i][4]; sx += w * R[i][2]; sy += w * R[i][3]; sw += w; }
    return [X + sx / sw, Y + sy / sw];
  }
  // 動態地點（有近點、離近點 h 小時）：畫在近點旁邊，方向照原座標，距離照時數（至少離開小景，最多不到一個鄰居那麼遠）
  function beside(near, x, y, h) {
    const n = window.SHL_DATA && window.SHL_DATA.NODES[near], p = pos(near); if (!n || !p) return xy(x, y);
    const dx = x - n.x, dy = y - n.y, l = Math.hypot(dx, dy); if (l < 0.05) return p;
    const d = Math.max(7, Math.min(15, (h || 1) * 10)) + (patch(near) ? 6 : 0); return [p[0] + dx / l * d, p[1] + dy / l * d];
  }
  // 傳聞範圍（以近點為圓心）要蓋住這個近點所有空位畫出來的位置
  function nearR(near) {
    const SL = window.SHL_DYN_SLOTS || {}, p = pos(near); let m = 0;
    Object.keys(SL).forEach((k) => { const L = SL[k]; if (L.near !== near) return; const q = beside(near, L.x, L.y, L.h); m = Math.max(m, Math.hypot(q[0] - p[0], q[1] - p[1])); });
    return m + 3;
  }
  function pos(id) { if (GEO.AT[id]) return GEO.AT[id].slice(); const n = window.SHL_DATA && window.SHL_DATA.NODES[id]; return n ? xy(n.x, n.y) : null; }
  // 某處折線拉開了幾倍（兩軸平均）：原座標的半徑換成水墨格用
  const stretch = (x, y) => ((wx(x + 1) - wx(x - 1)) + (wy(y + 1) - wy(y - 1))) / 4;
  const tier = (id) => (GEO.TIER[id] === undefined ? 4 : GEO.TIER[id]);
  const mult = (id) => GEO.TIERS[tier(id)].mult;
  // 大片的地方：中心、兩個半徑、轉角，邊緣用兩道正弦扭成不規則的形（固定種子）
  const PC = {};
  function patch(id) {
    const P = GEO.PATCH[id]; if (!P) return null;
    if (PC[id]) return PC[id];
    const c = pos(id); if (!c) return null;
    let h = 0; for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 997;
    const ph = h / 997 * 6.28, cx = c[0] + P.dx, cy = c[1] + P.dy, ca = Math.cos(P.a), sa = Math.sin(P.a), poly = [];
    for (let i = 0; i < 18; i++) {
      const t = i / 18 * Math.PI * 2, r = 1 + 0.11 * Math.sin(3 * t + ph) + 0.06 * Math.sin(5 * t + ph * 2.3), ex = Math.cos(t) * P.rx * r, ey = Math.sin(t) * P.ry * r;
      poly.push([cx + ex * ca - ey * sa, cy + ex * sa + ey * ca]);
    }
    const xs = poly.map((q) => q[0]), ys = poly.map((q) => q[1]);
    return (PC[id] = { k: P.k, cx, cy, poly, box: [Math.min.apply(null, xs), Math.min.apply(null, ys), Math.max.apply(null, xs), Math.max.apply(null, ys)] });
  }
  function inPoly(poly, x, y) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
  // 點到多邊形邊的距離（格；裡面為負）
  function polyDist(poly, x, y) {
    let m = 1e9;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[j], b = poly[i], dx = b[0] - a[0], dy = b[1] - a[1], u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); m = Math.min(m, Math.hypot(a[0] + dx * u - x, a[1] + dy * u - y)); }
    return inPoly(poly, x, y) ? -m : m;
  }
  window.SHL_INKGEO = { on, xy, inv, pos, beside, nearR, stretch, tier, mult, patch, inPoly, polyDist, patches: () => Object.keys(GEO.PATCH), art: (id) => GEO.ART[id] || null, TIERS: GEO.TIERS };
})();
