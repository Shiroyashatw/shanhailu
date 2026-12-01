/* 《山海錄》DEV-ART2-e 輿圖地點的水墨小景與水墨趕路小人（取代水墨輿圖上的像素立牌與像素小人；像素那套留在 js/icons_stand.js 給 ?art=0、沒有 WebGL 時用）。
 * 須在 js/icons_stand.js 之後載入（哪個點用哪一幅沿用 SHL_STAND.artFor：灰窯原 15 區各一幅、關卡一款、暗路點一款，第二區借同類型的）。
 * ・畫法：Canvas 2D 程式畫，墨線（兩頭尖的筆）、乾筆、淡彩渲染；墨五色＋赭石、花青、少量朱砂，跟底圖（js/ui_world_ink.js）同一套顏色。
 *   城鎮級的多一點朱（旗、燈），野外收斂。每幅腳下一抹淡墨的地，接到底圖上（不畫方框、不畫描邊）。
 * ・單位：每幅在 W×H 的格裡畫（約等於原本立牌的像素格），canvas(art, k, opt) 依螢幕倍率 k（每格幾個 CSS 像素）與解析度重畫一張，快取。
 *   opt.lit：黃昏與夜裡窗與燈點亮（暖色）。lit(art)：亮的地方（格座標，給光暈用）。
 * ・小人：fig(方向, 幀, 提燈) 戴斗笠的行人剪影（方向 0 下 1 左 2 右 3 上；幀 0 站、1、2 跨步），figUrl 同一幀的 data URL（DOM 小人用）。
 * 只用 Canvas 2D，不靠 PixiJS。 */
'use strict';

(function () {
  const C = (r, g, b) => (a) => 'rgba(' + r + ',' + g + ',' + b + ',' + Math.max(0, Math.min(1, a)).toFixed(3) + ')';
  const INK = C(24, 22, 20), OCH = C(150, 92, 52), BLUE = C(64, 96, 104), GRN = C(38, 60, 56), VER = C(182, 52, 36), PAPER = C(240, 234, 220), WARM = C(255, 196, 96), BONE = C(232, 226, 206);
  function rnd(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  // ---------------- 筆（g 已經縮放到格座標；K＝每格幾個裝置像素，細線至少 0.9 像素） ----------------
  let g = null, K = 1, R = Math.random;
  const lw = (w) => Math.max(w, 0.9 / K);
  function path(pts, close) { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); if (close) g.closePath(); }
  function ln(pts, w, col) { g.strokeStyle = col; g.lineWidth = lw(w); g.lineCap = 'round'; g.lineJoin = 'round'; path(pts); g.stroke(); }
  function fill(pts, col) { g.fillStyle = col; path(pts, true); g.fill(); }
  // 有粗細的一筆：'both' 兩頭尖、'head' 起筆重收筆尖
  function br(pts, wmax, col, prof) {
    const n = pts.length; if (n < 2) return; const L = [], Rt = []; wmax = Math.max(wmax * 1.2, 1.1 / K);   // 小景的墨線比底圖重一點：它是畫面的主角
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)]; let dx = b[0] - a[0], dy = b[1] - a[1]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
      const w = wmax * (prof === 'head' ? (1 - 0.75 * t) * Math.min(1, 0.4 + t * 5) : Math.pow(Math.sin(Math.PI * (0.08 + t * 0.84)), 0.6)) / 2;
      L.push([pts[i][0] - dy * w, pts[i][1] + dx * w]); Rt.push([pts[i][0] + dy * w, pts[i][1] - dx * w]);
    }
    fill(L.concat(Rt.reverse()), col);
  }
  function quad(x0, y0, cx, cy, x1, y1, n) { const o = []; n = n || 6; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; o.push([u * u * x0 + 2 * u * t * cx + t * t * x1, u * u * y0 + 2 * u * t * cy + t * t * y1]); } return o; }
  function dab(x, y, rx, ry, rot, col) { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, Math.max(0.2, rx), Math.max(0.2, ry), rot || 0, 0, Math.PI * 2); g.fill(); }
  function wash(x, y, rx, ry, c0, c1) { const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, c0); gr.addColorStop(1, c1); g.save(); g.translate(x, y); g.scale(Math.max(0.3, rx), Math.max(0.3, ry)); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 1, 0, Math.PI * 2); g.fill(); g.restore(); }
  // 腳下一抹地：淡墨（或赭、花青）橫著擦過去，再幾筆乾筆，讓小景落在底圖上
  function ground(W, H, col, a) { const y = H - 2; wash(W / 2, y, W * 0.52, 2.2, (col || INK)(a || 0.2), (col || INK)(0)); for (let i = 0; i < 3; i++) { const x = W * (0.12 + R() * 0.6), l = W * (0.12 + R() * 0.18); br([[x, y + 0.6 + R()], [x + l / 2, y + 0.3 + R() * 0.8], [x + l, y + 0.8 + R()]], 0.5, INK(0.35 + R() * 0.2), 'head'); } }
  // 瓦頂：屋脊一道濃墨、兩頭簷角上翹、瓦壟幾道淡墨
  function roof(x0, x1, top, eave, a) {
    const d = (x1 - x0) * 0.14, mid = (x0 + x1) / 2;
    fill([[x0 - 1.2, eave - 1], [x0 + 0.6, eave], [x1 - 0.6, eave], [x1 + 1.2, eave - 1], [x1 - d, top + 0.5], [mid, top], [x0 + d, top + 0.5]], INK(0.78 * a));
    br([[x0 + d - 0.8, top + 0.2], [mid, top - 0.3], [x1 - d + 0.8, top + 0.2]], 1, INK(0.95 * a), 'both');
    br([[x0 - 1.4, eave - 1.2], [x0 + 1, eave + 0.1], [x1 - 1, eave + 0.1], [x1 + 1.4, eave - 1.2]], 0.7, INK(0.9 * a), 'both');
    for (let x = x0 + d + 1.2; x < x1 - d - 0.6; x += 1.6) ln([[x, top + 0.8], [x - (x - mid) * 0.12, eave - 0.6]], 0.25, PAPER(0.35));
  }
  // 一間屋：牆（紙白＋一層淡赭）、門、窗；lit 時窗是暖色
  function house(x0, x1, base, wallH, roofH, lit, a) {
    a = a || 1; const top = base - wallH;
    fill([[x0, base], [x0, top], [x1, top], [x1, base]], PAPER(0.96)); fill([[x0, base], [x0, top], [x1, top], [x1, base]], OCH(0.16 * a));
    ln([[x0, top], [x0, base]], 0.35, INK(0.7 * a)); ln([[x1, top], [x1, base]], 0.35, INK(0.7 * a)); br([[x0 - 0.3, base], [x1 + 0.3, base]], 0.6, INK(0.6 * a), 'both');
    const mid = (x0 + x1) / 2; fill([[mid - 0.9, base], [mid - 0.9, base - wallH * 0.62], [mid + 0.9, base - wallH * 0.62], [mid + 0.9, base]], INK(0.82 * a));
    [[x0 + (mid - x0) * 0.45], [x1 - (x1 - mid) * 0.45]].forEach((q) => { if (x1 - x0 < 7) return; const wx = q[0]; fill([[wx - 0.8, top + wallH * 0.28], [wx + 0.8, top + wallH * 0.28], [wx + 0.8, top + wallH * 0.62], [wx - 0.8, top + wallH * 0.62]], lit ? WARM(0.95) : INK(0.7 * a)); });
    roof(x0, x1, top - roofH, top + 0.4, a);
  }
  function flag(x, base, h, col, a) { br([[x, base], [x + 0.1, base - h]], 0.55, INK(0.9 * (a || 1)), 'head'); fill(quad(x + 0.2, base - h, x + 2.2, base - h + 0.2, x + 3.8, base - h + 1.2, 4).concat([[x + 2.6, base - h + 2.4], [x + 0.2, base - h + 2.6]]), col); }
  function lantern(x, y, lit) { ln([[x, y - 1.6], [x, y - 0.7]], 0.2, INK(0.8)); dab(x, y, 0.75, 0.95, 0, lit ? WARM(1) : VER(0.85)); }
  function pine(x, y, s, a) {
    const lean = (R() - 0.5) * 0.8;
    br(quad(x, y, x + lean * 0.3, y - s * 0.5, x + lean, y - s, 5), s * 0.09, INK(0.9 * a), 'head');
    for (let k = 0; k < 4; k++) { const cy = y - s * (0.42 + 0.17 * k), hw = s * (0.36 - 0.06 * k) * (0.85 + R() * 0.3), cx = x + lean * (0.45 + 0.15 * k); dab(cx, cy, hw, s * 0.08, (R() - 0.5) * 0.2, GRN(0.72 * a)); br([[cx - hw, cy + 0.2], [cx, cy - s * 0.05], [cx + hw, cy + 0.3]], s * 0.05, INK(0.6 * a), 'both'); }
  }
  function snag(x, y, s, a) { const b = (x0, y0, ang, L, w, d) => { const x1 = x0 + Math.sin(ang) * L, y1 = y0 - Math.cos(ang) * L; br([[x0, y0], [(x0 + x1) / 2 + (R() - 0.5) * L * 0.2, (y0 + y1) / 2], [x1, y1]], w, INK(0.9 * a), 'head'); if (d > 0) { b(x1, y1, ang - 0.4 - R() * 0.35, L * 0.62, w * 0.6, d - 1); b(x1, y1, ang + 0.35 + R() * 0.35, L * 0.58, w * 0.6, d - 1); } }; b(x, y, (R() - 0.5) * 0.25, s * 0.42, s * 0.09, 3); }
  function reeds(x, y, s, n) { for (let j = 0; j < n; j++) { const bx = x + (R() - 0.5) * s * 0.8, lean = (R() - 0.5) * 0.6 + 0.15, L = s * (0.6 + R() * 0.4); br(quad(bx, y, bx + lean * L * 0.2, y - L * 0.5, bx + lean * L, y - L, 4), 0.35, INK(0.7), 'head'); } }
  function smoke(x, y, h, a) { const pts = []; for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push([x + Math.sin(t * 5) * 0.9 + t * h * 0.35, y - t * h]); } br(pts, 1.8, INK(0.13 * a), 'head'); br(pts, 0.5, INK(0.22 * a), 'head'); }
  function crowB(x, y, s) { ln([[x - s, y - s * 0.3], [x - s * 0.3, y], [x, y - s * 0.2], [x + s * 0.3, y], [x + s, y - s * 0.35]], s * 0.28, INK(0.85)); }

  // ---------------- 每一幅（W×H 格；地面在 H-2） ----------------
  const ART = {
    // 灰窯鎮：前後兩重瓦頂、石灰窯冒白煙、鎮口一盞朱燈與旗
    st_town: { W: 32, H: 23, lit: [[11.6, 15.2], [19.6, 15.2], [26, 10.5]], draw(W, H, o) {
      ground(W, H, OCH, 0.22); const b = H - 2;
      house(13, 25, b - 4.5, 4, 3.2, o.lit, 0.55);                             // 後一重（淡）
      // 石灰窯：饅頭窯、窯口一點火、煙
      const kx = 26.5; fill(quad(kx - 4, b, kx, b - 9, kx + 4, b, 8), OCH(0.5)); br(quad(kx - 4, b, kx, b - 9, kx + 4, b, 8), 0.7, INK(0.85), 'both');
      fill(quad(kx - 1.2, b, kx, b - 2.8, kx + 1.2, b, 4), o.lit ? WARM(0.95) : INK(0.9)); smoke(kx + 0.4, b - 8.6, 8, 1);
      house(4, 17, b, 5, 3.6, o.lit, 1);
      house(17.5, 23.5, b + 0.2, 4, 2.8, o.lit, 0.95);
      flag(2.2, b, 12, VER(0.85)); lantern(24.6, b - 6.2, o.lit);
    } },
    // 官道驛站：驛亭（四柱、翹角）、高竿朱旗、拴馬的橫木
    st_station: { W: 26, H: 22, lit: [[10, 14.2]], draw(W, H, o) {
      ground(W, H, OCH, 0.18); const b = H - 2;
      house(9.5, 18.5, b - 1.4, 4, 2.8, o.lit, 0.75);   // 亭後一間驛舍
      [5.2, 8.2, 11.8, 14.8].forEach((x) => br([[x, b], [x, b - 6]], 0.6, INK(0.85), 'head'));
      ln([[4.5, b - 2.2], [15.5, b - 2.2]], 0.35, INK(0.6)); roof(3.4, 16.6, b - 9.6, b - 5.6, 1);
      lantern(10, b - 4.2, o.lit);
      flag(20, b, 17, VER(0.9)); br([[18.4, b - 2.4], [24.2, b - 2.4]], 0.7, INK(0.75), 'both'); [18.8, 23.8].forEach((x) => ln([[x, b], [x, b - 2.6]], 0.4, INK(0.75)));
    } },
    // 破曉營：三頂營帳（赭石淡染、墨邊）、前排木柵、帥旗
    st_camp: { W: 28, H: 20, lit: [[14, 13.5]], draw(W, H, o) {
      ground(W, H, OCH, 0.2); const b = H - 3;
      const tent = (cx, w, h, a) => { fill([[cx - w / 2, b], [cx, b - h], [cx + w / 2, b]], OCH(0.58 * a)); fill([[cx, b - h], [cx + w / 2, b], [cx + w * 0.1, b]], INK(0.18 * a)); br([[cx - w / 2 - 0.4, b], [cx, b - h], [cx + w / 2 + 0.4, b]], 0.85, INK(0.9 * a), 'both'); fill([[cx - 0.9, b], [cx, b - h * 0.42], [cx + 0.9, b]], INK(0.85 * a)); };
      tent(14, 10, 8, 0.6); tent(7, 10, 7.4, 1); tent(21, 9.4, 7, 1);
      for (let x = 1; x < W - 0.5; x += 1.3) { if (x > 12.6 && x < 15.6) continue; br([[x, b + 2], [x + (R() - 0.5) * 0.3, b - 0.2 - R() * 0.5]], 0.5, INK(0.8), 'head'); }
      ln([[1, b + 0.9], [12.4, b + 0.9]], 0.3, INK(0.6)); ln([[15.8, b + 0.9], [W - 1, b + 0.9]], 0.3, INK(0.6));
      flag(14, b - 7.6, 6.5, VER(0.9)); if (o.lit) dab(14, b - 1.5, 0.9, 0.7, 0, WARM(0.95));
    } },
    // 渡陰關：城牆（垛口）、門洞、城樓（朱柱翹角）、兩面小旗
    st_gate: { W: 28, H: 21, lit: [[11.8, 7.4], [16.2, 7.4]], draw(W, H, o) {
      ground(W, H, INK, 0.2); const b = H - 2, wt = b - 8;
      fill([[1, b], [1.6, wt], [W - 1.6, wt], [W - 1, b]], INK(0.2)); fill([[1, b], [1.6, wt], [W - 1.6, wt], [W - 1, b]], PAPER(0.35));
      br([[1.6, wt], [W - 1.6, wt]], 0.7, INK(0.85), 'both'); ln([[1, b], [1.6, wt]], 0.4, INK(0.7)); ln([[W - 1, b], [W - 1.6, wt]], 0.4, INK(0.7));
      for (let x = 2.2; x < W - 2; x += 2.2) fill([[x, wt], [x, wt - 1.1], [x + 1.1, wt - 1.1], [x + 1.1, wt]], INK(0.7));
      for (let y = wt + 2; y < b; y += 2) ln([[2, y], [W - 2, y + 0.2]], 0.2, INK(0.18));
      fill(quad(11.6, b, 14, b - 6.6, 16.4, b, 6), INK(0.9));
      const ty = wt - 1.2; fill([[8.6, ty], [8.6, ty - 3.4], [19.4, ty - 3.4], [19.4, ty]], PAPER(0.9)); [8.9, 19.1].forEach((x) => br([[x, ty], [x, ty - 3.4]], 0.6, VER(0.8), 'head'));
      [[11.8], [16.2]].forEach((q) => fill([[q[0] - 0.8, ty - 2.6], [q[0] + 0.8, ty - 2.6], [q[0] + 0.8, ty - 0.9], [q[0] - 0.8, ty - 0.9]], o.lit ? WARM(0.95) : INK(0.75)));
      roof(7.4, 20.6, ty - 6.6, ty - 3.2, 1);
      flag(3, wt - 1, 5, VER(0.75)); flag(W - 4, wt - 1, 5, VER(0.75));
    } },
    // 青霧藥林：一叢松、山腳一道霧、樹下藥簍
    st_grove: { W: 28, H: 22, draw(W, H) {
      ground(W, H, GRN, 0.25); const b = H - 2;
      pine(8, b - 2, 12, 0.6); pine(19, b - 3, 12, 0.55);
      pine(3.5, b, 13, 1); pine(11, b + 0.2, 16, 1); pine(25, b, 11, 0.95);
      wash(13, b - 4.5, 13, 1.6, PAPER(0.85), PAPER(0)); wash(9, b - 9, 6, 1, PAPER(0.6), PAPER(0));
      // 採藥人的草寮：茅頂（赭、乾筆）、竹牆、門前藥簍
      fill([[16.4, b], [16.4, b - 3.4], [21.6, b - 3.4], [21.6, b]], PAPER(0.95)); ln([[16.4, b], [16.4, b - 3.4]], 0.3, INK(0.7)); ln([[21.6, b], [21.6, b - 3.4]], 0.3, INK(0.7)); fill([[18.4, b], [18.4, b - 2.2], [19.6, b - 2.2], [19.6, b]], INK(0.85));
      fill([[15, b - 3], [19, b - 6.6], [23, b - 3]], OCH(0.7)); br([[14.6, b - 2.9], [19, b - 6.9], [23.4, b - 2.9]], 0.8, INK(0.85), 'both'); for (let i = 0; i < 5; i++) ln([[16 + i * 1.5, b - 3.2], [17.6 + i * 0.7, b - 5.2]], 0.2, C(66, 46, 30)(0.6));
      fill([[22.6, b + 0.3], [22.9, b - 1.5], [24.7, b - 1.5], [25, b + 0.3]], OCH(0.6)); dab(23.8, b - 1.9, 0.9, 0.45, 0, GRN(0.8));
    } },
    // 赤石廢礦：赭石禿嶺（亂柴皴）、坑口（坑木框）、井架與一條軌道
    st_mine: { W: 30, H: 22, draw(W, H) {
      ground(W, H, OCH, 0.3); const b = H - 2;
      const ridge = [[0.5, b], [3.6, b - 7], [6.6, b - 11.5], [8.6, b - 9.8], [12, b - 17], [14.4, b - 13.6], [16.6, b - 14.6], [19.6, b - 8.6], [23.4, b - 4], [27, b]];
      fill(ridge, OCH(0.62)); fill([[12, b - 17], [14.4, b - 13.6], [16.6, b - 14.6], [19.6, b - 8.6], [23.4, b - 4], [27, b], [14, b]], C(96, 56, 30)(0.32));
      br(ridge.slice(0, 6), 1, INK(0.88), 'both'); br(ridge.slice(5), 0.9, INK(0.8), 'both');
      for (let i = 0; i < 9; i++) { const x = 4 + R() * 15, y = b - 2 - R() * 10, a = (R() - 0.5) * 1.8, L = 1.6 + R() * 2; br([[x, y], [x + Math.sin(a) * L, y + Math.cos(a) * L]], 0.5, C(66, 46, 30)(0.6), 'head'); }
      fill([[7.4, b], [7.4, b - 3.6], [8.8, b - 5], [10.6, b - 5], [12, b - 3.6], [12, b]], INK(0.95));
      br([[6.8, b + 0.2], [6.9, b - 5.2]], 0.7, C(66, 46, 30)(0.95), 'head'); br([[12.6, b + 0.2], [12.5, b - 5.2]], 0.7, C(66, 46, 30)(0.95), 'head'); br([[6.2, b - 5.4], [13.2, b - 5.6]], 0.9, C(66, 46, 30)(0.95), 'both');
      // 井架：A 字形的木架、頂上滑輪
      const hx = 22; br([[hx - 3, b], [hx, b - 11]], 0.6, INK(0.9), 'head'); br([[hx + 3, b], [hx, b - 11]], 0.6, INK(0.9), 'head'); ln([[hx - 2, b - 4], [hx + 2, b - 4]], 0.35, INK(0.75)); ln([[hx - 1.2, b - 7], [hx + 1.2, b - 7]], 0.35, INK(0.75));
      g.strokeStyle = INK(0.9); g.lineWidth = lw(0.35); g.beginPath(); g.arc(hx, b - 11, 0.9, 0, Math.PI * 2); g.stroke(); ln([[hx + 0.9, b - 11], [hx + 0.9, b - 5]], 0.2, INK(0.6));
      ln([[12.6, b + 0.6], [27, b + 0.2]], 0.25, INK(0.6)); for (let x = 13.5; x < 26.5; x += 1.6) ln([[x, b + 0.1], [x - 0.3, b + 1.1]], 0.3, C(66, 46, 30)(0.7));
      for (let i = 0; i < 6; i++) dab(24 + R() * 4, b - 0.5 - R() * 1.6, 0.4, 0.3, 0, INK(0.6));
    } },
    // 腐骨沼：一片死水（花青、水光）、歪斜的枯樹、蘆葦
    st_marsh: { W: 28, H: 18, draw(W, H) {
      const b = H - 2.5;
      wash(14, b, 13.5, 3.2, BLUE(0.6), BLUE(0.08)); wash(16, b + 0.4, 9, 1.8, C(30, 48, 42)(0.55), C(30, 48, 42)(0));
      for (let i = 0; i < 5; i++) { const x = 4 + R() * 18, y = b - 1.4 + i * 0.7, l = 3 + R() * 4; br([[x, y], [x + l / 2, y - 0.2], [x + l, y]], 0.4, INK(0.45), 'both'); ln([[x + 1, y + 0.5], [x + l - 1, y + 0.5]], 0.3, PAPER(0.8)); }
      snag(10, b - 0.4, 17, 1); snag(19.5, b - 0.2, 8, 0.6);
      reeds(4, b + 0.5, 4.5, 6); reeds(24, b + 0.3, 4, 5);
    } },
    // 亂葬古窯：崩了一角的饅頭窯、黑窯口、窯旁兩塊碑與墳丘
    st_kiln: { W: 26, H: 18, draw(W, H) {
      ground(W, H, OCH, 0.24); const b = H - 2;
      const dome = quad(3, b, 11, b - 15, 19, b, 10); dome.splice(4, 2, [10.2, b - 8.4], [12, b - 9.2]);   // 頂上崩掉一塊
      fill(dome, OCH(0.5)); fill([[11, b - 12], [19, b], [12, b]], INK(0.14)); br(dome, 0.9, INK(0.85), 'both');
      for (let y = b - 2.4; y > b - 8; y -= 2) { ln([[5, y], [7.8, y - 0.2]], 0.25, C(66, 46, 30)(0.55)); ln([[14.6, y], [17.2, y + 0.1]], 0.25, C(66, 46, 30)(0.55)); }
      fill(quad(9, b, 11, b - 6.4, 13, b, 6), INK(0.95)); dab(11, b - 1.2, 0.6, 0.4, 0, VER(0.7));
      br(quad(18.5, b, 21, b - 3, 23.6, b, 6), 0.6, INK(0.7), 'both'); [[21, 2.8], [24.4, 2.2]].forEach((q) => { fill([[q[0] - 0.6, b], [q[0] - 0.6, b - q[1]], [q[0] + 0.6, b - q[1] - 0.3], [q[0] + 0.6, b]], INK(0.75)); });
    } },
    // 沉淵祭窟：灰岩斷崖、深黑窟口、口上懸一條朱布、深處兩點紅光
    st_cave: { W: 26, H: 18, lit: [[12.5, 11.5]], draw(W, H, o) {
      ground(W, H, INK, 0.24); const b = H - 2;
      const rock = [[1, b], [2.5, b - 8], [6, b - 13], [11, b - 15], [16, b - 14], [21, b - 11], [24.5, b - 5], [25, b]];
      fill(rock, INK(0.3)); fill([[16, b - 14], [21, b - 11], [24.5, b - 5], [25, b], [17, b]], INK(0.2)); br(rock, 1, INK(0.85), 'both');
      for (let i = 0; i < 7; i++) { const x = 3 + R() * 20, y = b - 2 - R() * 9; br([[x, y], [x + 0.6, y + 2.4]], 0.45, INK(0.55), 'head'); }
      fill([[7.6, b], [8.4, b - 6.4], [12.5, b - 8.4], [16.6, b - 6.4], [17.4, b]], INK(0.97));
      br(quad(8.2, b - 7.2, 12.5, b - 8.6, 16.8, b - 7.2, 6), 0.9, VER(0.9), 'both'); fill([[10.2, b - 7.6], [10.8, b - 7.6], [10.6, b - 4.6], [10, b - 4.2]], VER(0.85));
      dab(11.2, b - 3.6, 0.45, 0.35, 0, VER(0.95)); dab(13.8, b - 3.6, 0.45, 0.35, 0, VER(0.95)); if (o.lit) dab(12.5, b - 0.8, 1.6, 0.6, 0, WARM(0.8));
    } },
    // 古塚：長草的大土丘、丘前一塊碑、石列
    st_mound: { W: 26, H: 16, draw(W, H) {
      ground(W, H, OCH, 0.22); const b = H - 2;
      const m = quad(1.5, b, 13, b - 17, 24.5, b, 12); fill(m, OCH(0.36)); fill([[13, b - 8.5], [24.5, b], [14, b]], GRN(0.18)); br(m, 0.9, INK(0.85), 'both');
      for (let i = 0; i < 10; i++) { const x = 4 + R() * 18, y = b - 1 - R() * 5; br([[x, y], [x + (R() - 0.5) * 1.2, y - 1.4]], 0.35, GRN(0.8), 'head'); }
      fill([[11.6, b + 0.3], [11.8, b - 5.4], [14.2, b - 5.6], [14.4, b + 0.3]], PAPER(0.95)); br([[11.6, b - 5.4], [12.2, b - 6], [13.8, b - 6], [14.4, b - 5.4]], 0.5, INK(0.85), 'both'); ln([[11.6, b + 0.3], [11.8, b - 5.4]], 0.35, INK(0.8)); ln([[14.4, b + 0.3], [14.2, b - 5.6]], 0.35, INK(0.8));
      for (let k = 0; k < 3; k++) ln([[12.4, b - 4.4 + k * 1.3], [13.6, b - 4.4 + k * 1.3]], 0.25, INK(0.6));
      [5, 8, 18, 21].forEach((x) => br([[x, b + 0.8], [x, b - 1]], 0.7, INK(0.75), 'head'));
    } },
    // 枯骨獸徑：長角的獸頭骨、一截肋骨、亂草與一行獸蹄印
    st_bones: { W: 26, H: 15, draw(W, H) {
      ground(W, H, C(150, 132, 100), 0.35); const b = H - 2;
      dab(8.5, b - 4.4, 3, 2.4, 0, BONE(0.98)); g.strokeStyle = INK(0.85); g.lineWidth = lw(0.5); g.beginPath(); g.ellipse(8.5, b - 4.4, 3, 2.4, 0, 0, Math.PI * 2); g.stroke();
      fill([[6.6, b - 3], [10.4, b - 3], [9.6, b - 0.6], [7.4, b - 0.6]], BONE(0.98)); ln([[6.6, b - 3], [7.4, b - 0.6], [9.6, b - 0.6], [10.4, b - 3]], 0.4, INK(0.8));
      dab(7.4, b - 4.6, 0.75, 0.6, 0, INK(0.92)); dab(9.6, b - 4.6, 0.75, 0.6, 0, INK(0.92));
      br(quad(6, b - 5.6, 2.4, b - 7, 2.6, b - 11, 6), 1, INK(0.85), 'head'); br(quad(11, b - 5.6, 14.6, b - 7, 14.4, b - 11, 6), 1, INK(0.85), 'head');
      for (let i = 0; i < 4; i++) { const x = 15 + i * 2; br(quad(x, b, x + 1.6, b - 4.4, x + 2.4, b - 1.2, 4), 0.7, INK(0.8), 'both'); }
      ln([[14.6, b - 0.4], [23.6, b - 0.6]], 0.6, INK(0.7));
      for (let i = 0; i < 5; i++) dab(3 + i * 1.6, b + 0.8 + (i & 1) * 0.5, 0.35, 0.25, 0, INK(0.6));
      for (let i = 0; i < 6; i++) { const x = 1 + R() * 24; br([[x, b + 0.6], [x + (R() - 0.5), b - 1.6]], 0.3, INK(0.55), 'head'); }
    } },
    // 撿骨師營地：麻布斜棚、一堆篝火、一堆撿來的骨頭
    st_bonecamp: { W: 26, H: 17, lit: [[17.4, 12]], draw(W, H, o) {
      ground(W, H, OCH, 0.22); const b = H - 2;
      fill([[2, b], [8.5, b - 10], [14, b]], INK(0.24)); fill([[8.5, b - 10], [14, b], [11, b]], INK(0.16)); br([[1.4, b + 0.2], [8.5, b - 10.4], [14.6, b + 0.2]], 0.8, INK(0.85), 'both');
      br([[8.5, b - 10.4], [7.6, b - 12.4]], 0.5, INK(0.85), 'head'); br([[8.5, b - 10.4], [9.6, b - 12.2]], 0.5, INK(0.85), 'head'); fill([[7, b], [8.5, b - 4.6], [10, b]], INK(0.88));
      const fx = 17.4; ln([[fx - 1.8, b], [fx + 1.8, b - 1]], 0.5, C(66, 46, 30)(0.9)); ln([[fx - 1.8, b - 1], [fx + 1.8, b]], 0.5, C(66, 46, 30)(0.9));
      fill(quad(fx - 1.2, b - 0.4, fx - 0.2, b - 4.8, fx + 1.2, b - 0.4, 5), VER(0.85)); fill(quad(fx - 0.5, b - 0.6, fx, b - 2.8, fx + 0.5, b - 0.6, 4), o.lit ? WARM(1) : C(240, 180, 80)(0.9)); smoke(fx + 0.2, b - 5, 5, 0.8);
      for (let i = 0; i < 6; i++) { const x = 20.5 + R() * 3.6, y = b - 0.4 - R() * 1.8, a = R() * 3; br([[x - Math.cos(a), y - Math.sin(a) * 0.5], [x + Math.cos(a), y + Math.sin(a) * 0.5]], 0.55, BONE(1), 'both'); }
      br(quad(19.6, b, 22.4, b - 3.2, 25, b, 5), 0.4, INK(0.6), 'both');
    } },
    // 酉神裂口：地上一道焦墨的裂縫、縫裡透一線朱、旁支、紅霧
    st_rift: { W: 26, H: 15, lit: [[13, 9]], draw(W, H) {
      const b = H - 2.5; wash(13, b - 1.6, 12.5, 4.4, VER(0.34), VER(0)); ground(W, H, INK, 0.2);
      const pts = []; for (let i = 0; i <= 10; i++) pts.push([2 + i * 2.2, b - 2.8 + Math.sin(i * 1.7) * 0.9 + (i - 5) * 0.28]);
      br(pts, 3, C(14, 10, 9)(0.96), 'both'); br(pts.slice(2, 9), 0.7, VER(0.95), 'both');
      for (let k = 0; k < 4; k++) { const q = pts[2 + k * 2], s = k & 1 ? 1 : -1; br([q, [q[0] + 1.2, q[1] + s * 1.4], [q[0] + 2.6, q[1] + s * 2.2]], 0.6, INK(0.85), 'head'); }
      for (let k = 0; k < 3; k++) { const q = pts[3 + k * 2]; br(quad(q[0], q[1] - 1, q[0] + 2, q[1] - 4, q[0] - 0.6, q[1] - 7, 6), 0.7, VER(0.13), 'both'); }
    } },
    // 鴉巢：一棵枯樹、樹杈上一個大巢、三隻烏鴉
    st_crow: { W: 20, H: 20, draw(W, H) {
      ground(W, H, INK, 0.2); const b = H - 2;
      snag(9, b, 20, 1); dab(9.6, b - 9.8, 2.8, 1.2, 0, C(66, 46, 30)(0.85)); for (let i = 0; i < 7; i++) { const x = 7 + R() * 5, y = b - 10.2 + R() * 1.2; ln([[x - 1, y], [x + 1, y + (R() - 0.5)]], 0.25, INK(0.85)); }
      crowB(14, b - 15, 1.4); crowB(16.8, b - 12.6, 1.1); crowB(4.6, b - 13.4, 1);
    } },
    // 野徑岔口：一根木路標、三塊指向不同方向的牌子、腳下的路分岔
    st_cross: { W: 20, H: 20, draw(W, H) {
      ground(W, H, OCH, 0.16); const b = H - 2;
      br([[1, b + 1], [8, b - 0.2], [10, b]], 0.7, C(150, 120, 80)(0.55), 'both'); br([[10, b], [13, b - 0.6], [19, b - 1.6]], 0.6, C(150, 120, 80)(0.5), 'both'); br([[10, b], [14, b + 0.8], [19, b + 1]], 0.6, C(150, 120, 80)(0.5), 'both');
      br([[10, b], [10.2, b - 15]], 0.9, INK(0.9), 'head');
      const sign = (y, d, l) => { const x0 = d > 0 ? 10.4 : 9.8, x1 = x0 + d * l; fill([[x0, y - 1], [x1 - d * 1, y - 1], [x1, y], [x1 - d * 1, y + 1], [x0, y + 1]], PAPER(0.92)); fill([[x0, y - 1], [x1 - d * 1, y - 1], [x1, y], [x1 - d * 1, y + 1], [x0, y + 1]], OCH(0.4)); ln([[x0, y - 1], [x1 - d * 1, y - 1], [x1, y], [x1 - d * 1, y + 1], [x0, y + 1]], 0.35, INK(0.8)); ln([[x0 + d * 1.2, y], [x1 - d * 1.6, y]], 0.25, INK(0.6)); };
      sign(b - 13, -1, 7); sign(b - 10, 1, 7.5); sign(b - 6.6, -1, 5.5);
    } },
    // DEV-ART2-f 鎮西城（大城）：一圈城牆（前牆有垛口、正中城門與兩層城樓，兩角角樓）、牆裡三重坊市的屋頂由近而遠、正中一座鼓樓
    st_city: { W: 74, H: 44, lit: [[37, 31.6], [20, 22.2], [52, 22.2], [30, 14.4], [46, 14.4]], draw(W, H, o) {
      ground(W, H, OCH, 0.26); const b = H - 2, wt = b - 8, back = b - 27;
      // 側牆與後牆（淡）
      fill([[3, wt], [11, back], [W - 11, back], [W - 3, wt]], OCH(0.1));
      br([[11, back], [W - 11, back]], 0.6, INK(0.45), 'both'); br([[3, wt], [11, back]], 0.6, INK(0.5), 'both'); br([[W - 3, wt], [W - 11, back]], 0.6, INK(0.5), 'both');
      for (let x = 12; x < W - 12; x += 2.4) fill([[x, back], [x, back - 0.8], [x + 1, back - 0.8], [x + 1, back]], INK(0.4));
      // 坊市：三重屋頂（遠淡近濃）
      const row = (base, x0, x1, wd, wh, rh, a, gap) => { for (let x = x0; x + wd <= x1; x += wd + gap) house(x, x + wd, base, wh, rh, o.lit && a > 0.6, a); };
      row(back + 5, 13, W - 13, 5.4, 2.2, 1.8, 0.42, 1.2);
      row(back + 11, 9, W - 9, 6.4, 2.6, 2.2, 0.62, 1.4);
      // 鼓樓（正中，高）
      const tx = 37; fill([[tx - 4, wt - 7], [tx - 4, back - 2], [tx + 4, back - 2], [tx + 4, wt - 7]], PAPER(0.95)); fill([[tx - 4, wt - 7], [tx - 4, back - 2], [tx + 4, back - 2], [tx + 4, wt - 7]], OCH(0.2));
      ln([[tx - 4, wt - 7], [tx - 4, back - 2]], 0.35, INK(0.75)); ln([[tx + 4, wt - 7], [tx + 4, back - 2]], 0.35, INK(0.75));
      roof(tx - 6, tx + 6, back - 5.6, back - 1.6, 1); roof(tx - 5, tx + 5, back - 9.6, back - 6.2, 1); fill([[tx - 1, back + 1], [tx + 1, back + 1], [tx + 1, back - 0.8], [tx - 1, back - 0.8]], o.lit ? WARM(0.95) : INK(0.75));
      row(wt - 0.4, 5, W - 5, 7.6, 3.2, 2.8, 0.9, 1.6);
      // 前牆：牆面、垛口、磚縫、正中門洞
      fill([[2, b], [3, wt], [W - 3, wt], [W - 2, b]], PAPER(0.92)); fill([[2, b], [3, wt], [W - 3, wt], [W - 2, b]], INK(0.16));
      br([[3, wt], [W - 3, wt]], 0.8, INK(0.88), 'both'); ln([[2, b], [3, wt]], 0.45, INK(0.75)); ln([[W - 2, b], [W - 3, wt]], 0.45, INK(0.75));
      for (let x = 3.6; x < W - 4; x += 2.2) fill([[x, wt], [x, wt - 1.2], [x + 1.1, wt - 1.2], [x + 1.1, wt]], INK(0.75));
      for (let y = wt + 2; y < b; y += 2) ln([[3, y], [W - 3, y + 0.2]], 0.2, INK(0.16));
      fill(quad(33.4, b, 37, b - 6.8, 40.6, b, 6), INK(0.92)); if (o.lit) dab(37, b - 1, 1.6, 0.7, 0, WARM(0.7));
      // 城樓（兩層）與角樓
      const gy = wt - 1; fill([[29, gy], [29, gy - 4], [45, gy - 4], [45, gy]], PAPER(0.95)); [29.3, 44.7].forEach((x) => br([[x, gy], [x, gy - 4]], 0.7, VER(0.8), 'head'));
      [[33.4], [40.6]].forEach((q) => fill([[q[0] - 0.9, gy - 3.2], [q[0] + 0.9, gy - 3.2], [q[0] + 0.9, gy - 1.2], [q[0] - 0.9, gy - 1.2]], o.lit ? WARM(0.95) : INK(0.75)));
      roof(27.4, 46.6, gy - 7.6, gy - 3.8, 1); roof(30.6, 43.4, gy - 11.2, gy - 8, 1);
      [[4.5], [W - 4.5]].forEach((q) => { fill([[q[0] - 3, wt], [q[0] - 3, wt - 4], [q[0] + 3, wt - 4], [q[0] + 3, wt]], PAPER(0.92)); ln([[q[0] - 3, wt], [q[0] - 3, wt - 4]], 0.35, INK(0.7)); ln([[q[0] + 3, wt], [q[0] + 3, wt - 4]], 0.35, INK(0.7)); roof(q[0] - 4, q[0] + 4, wt - 7, wt - 3.8, 1); });
      flag(27, gy - 1, 9, VER(0.88)); flag(46, gy - 1, 9, VER(0.88)); lantern(33.4, b - 7.6, o.lit); lantern(40.6, b - 7.6, o.lit);
      smoke(15, back + 6, 8, 0.8); smoke(60, back + 9, 7, 0.7);
      br([[37, b + 1.2], [37.5, b + 2], [36.4, H]], 1.2, C(150, 120, 80)(0.4), 'both');   // 出城的路
    } },
    // DEV-ART2-f 村：兩間茅屋（赭色茅頂、乾筆）、一棵樹、一段竹籬、炊煙
    st_village: { W: 24, H: 16, lit: [[7.2, 11.4]], draw(W, H, o) {
      ground(W, H, OCH, 0.18); const b = H - 2;
      const hut = (x0, x1, wh, rh, a) => {
        fill([[x0, b], [x0, b - wh], [x1, b - wh], [x1, b]], PAPER(0.95)); ln([[x0, b], [x0, b - wh]], 0.3, INK(0.7 * a)); ln([[x1, b], [x1, b - wh]], 0.3, INK(0.7 * a));
        const m = (x0 + x1) / 2; fill([[m - 0.7, b], [m - 0.7, b - wh * 0.65], [m + 0.7, b - wh * 0.65], [m + 0.7, b]], INK(0.85 * a));
        fill([[x0 - 1.4, b - wh + 0.3], [m, b - wh - rh], [x1 + 1.4, b - wh + 0.3]], OCH(0.66 * a)); br([[x0 - 1.8, b - wh + 0.4], [m, b - wh - rh - 0.3], [x1 + 1.8, b - wh + 0.4]], 0.7, INK(0.85 * a), 'both');
        for (let i = 0; i < 4; i++) ln([[x0 + i * (x1 - x0) / 3.5, b - wh], [m - 0.5 + i * 0.4, b - wh - rh + 0.8]], 0.18, C(66, 46, 30)(0.55));
      };
      hut(13, 19, 2.6, 2.6, 0.6); hut(3.6, 11, 3.4, 3.4, 1);
      if (o.lit) dab(7.2, b - 1.8, 0.7, 0.6, 0, WARM(0.95));
      pine(21.5, b + 0.2, 9, 0.85);
      for (let x = 12; x < 20; x += 1.1) br([[x, b + 1.4], [x, b - 0.6]], 0.35, INK(0.6), 'head'); ln([[12, b + 0.4], [20, b + 0.4]], 0.2, INK(0.5));
      smoke(5.5, b - 6.4, 5, 0.8);
    } },
    // DEV-ART2-f 渡口：一灣水、伸進水裡的棧板、繫著的小船、掛燈的樁、蘆葦
    st_ferry: { W: 26, H: 15, lit: [[6.6, 5]], draw(W, H, o) {
      const b = H - 2.5;
      wash(15, b + 0.2, 12, 2.6, BLUE(0.5), BLUE(0.05)); for (let i = 0; i < 3; i++) { const x = 9 + i * 4.6, y = b - 0.4 + i * 0.6; br([[x, y], [x + 2.4, y - 0.2], [x + 4, y]], 0.35, INK(0.4), 'both'); }
      ground(W * 0.45, H, OCH, 0.2);
      for (let i = 0; i < 7; i++) { const x = 4 + i * 1.3; ln([[x, b - 1.2], [x + 0.4, b + 0.4]], 0.45, C(66, 46, 30)(0.85)); } ln([[3.6, b - 1.2], [13.6, b - 1]], 0.3, C(66, 46, 30)(0.8));
      br([[6.6, b + 0.6], [6.6, b - 8]], 0.55, INK(0.9), 'head'); lantern(7.6, b - 6.6, o.lit);
      const bx = 18.4, by = b - 0.4; fill(quad(bx - 5, by - 1.2, bx, by + 1.2, bx + 5, by - 1.4, 6).concat([[bx + 4, by - 0.4], [bx - 4, by - 0.2]]), INK(0.8)); fill([[bx - 2, by - 1], [bx - 1.4, by - 3], [bx + 1.6, by - 3], [bx + 2.2, by - 1]], OCH(0.5));
      dab(bx + 3.2, by - 2.8, 0.5, 0.5, 0, INK(0.9)); br([[bx + 3.2, by - 2.3], [bx + 3.2, by - 0.9]], 0.6, INK(0.9), 'head'); br([[bx + 3.6, by - 2.2], [bx + 5.8, by - 5.2]], 0.25, INK(0.85), 'both');
      reeds(23.6, b + 0.4, 4, 5); reeds(1.6, b + 0.4, 3.4, 4);
    } },
    // 路上關卡（稅卡、路障）：一道橫杆（朱墨相間）、杆邊小棚與旗
    st_toll: { W: 20, H: 15, lit: [[5, 9]], draw(W, H, o) {
      ground(W, H, INK, 0.2); const b = H - 2;
      fill([[1.4, b], [1.4, b - 4.6], [7, b - 4.6], [7, b]], PAPER(0.9)); ln([[1.4, b], [1.4, b - 4.6]], 0.35, INK(0.7)); ln([[7, b], [7, b - 4.6]], 0.35, INK(0.7)); roof(0.6, 7.8, b - 7.4, b - 4.4, 1);
      fill([[4.2, b - 1.8], [5.8, b - 1.8], [5.8, b - 3.6], [4.2, b - 3.6]], o.lit ? WARM(0.95) : INK(0.75));
      br([[9, b], [9, b - 5.6]], 0.8, INK(0.9), 'head'); br([[W - 1.5, b], [W - 1.5, b - 4]], 0.7, INK(0.9), 'head');
      for (let k = 0; k < 5; k++) ln([[9 + k * 2, b - 4.4], [11 + k * 2, b - 4.4]], 0.7, k & 1 ? PAPER(0.95) : VER(0.9));
      ln([[9, b - 3.9], [19, b - 3.9]], 0.25, INK(0.7)); ln([[9, b - 4.9], [19, b - 4.9]], 0.25, INK(0.7)); flag(9, b - 5.4, 4, VER(0.85));
    } },
    // 暗路點：一塊歪斜的界石、石上一點朱記、旁邊一盞將熄的燈
    st_dark: { W: 12, H: 13, lit: [[8.6, 4.6]], draw(W, H, o) {
      ground(W, H, INK, 0.25); const b = H - 2;
      fill([[2, b], [2.4, b - 5], [3.6, b - 6], [5.4, b - 5.4], [5.6, b]], INK(0.55)); br([[2, b], [2.4, b - 5], [3.6, b - 6], [5.4, b - 5.4], [5.6, b]], 0.5, INK(0.9), 'both'); dab(3.8, b - 3.6, 0.6, 0.5, 0, VER(0.9));
      br([[8.6, b], [8.6, b - 8.4]], 0.5, INK(0.85), 'head'); ln([[8.6, b - 8.2], [9.8, b - 8]], 0.3, INK(0.8)); lantern(9.8, b - 6.4, o.lit);
    } },
  };

  // ---------------- 轉成畫布（快取：圖 × 倍率 × 解析度 × 點燈與否） ----------------
  const CACHE = {}, PAD = 2;
  function make(w, h, res, k, f) { const c = document.createElement('canvas'); c.width = Math.ceil(w * res); c.height = Math.ceil(h * res); g = c.getContext('2d'); K = k * res; g.setTransform(K, 0, 0, K, 0, 0); f(); g = null; return c; }
  function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; }
  // 一幅小景：CSS 大小 (W+2·PAD)·k × (H+PAD)·k，底邊中點是腳底（多出來的邊給乾筆與地面渲染）
  function canvas(id, k, opt) {
    const A = ART[id] || ART.st_cross, res = (opt && opt.res) || 1, lit = !!(opt && opt.lit), key = id + ':' + k + ':' + res + (lit ? ':l' : '');
    if (CACHE[key]) return CACHE[key];
    const c = make((A.W + 2 * PAD) * k, (A.H + PAD) * k, res, k, () => { g.translate(PAD, 0); R = rnd(hash(id)); A.draw(A.W, A.H, { lit }); });
    c._css = [(A.W + 2 * PAD) * k, (A.H + PAD) * k];
    return (CACHE[key] = c);
  }
  // 小景在 CSS 像素裡的大小（畫布可以先不畫）
  const size = (id, k) => { const A = ART[id] || ART.st_cross; return [(A.W + 2 * PAD) * k, (A.H + PAD) * k]; };
  const lit = (id) => (ART[id] && ART[id].lit ? ART[id].lit.map((q) => [q[0] + PAD, q[1]]) : []);

  // ---------------- 水墨小人：戴斗笠的行人剪影，16×24 格（跟像素小人同一格），四向 × 三幀 × 提燈 ----------------
  function figDraw(dir, k, lamp) {
    const side = dir === 1 || dir === 2, s = dir === 2 ? -1 : 1, b = 23, st = [0, 1, -1][k];
    if (dir === 2) { g.translate(16, 0); g.scale(-1, 1); }   // 右＝左翻面
    dab(8, b + 0.2, 4.6, 0.9, 0, INK(0.25));
    // 腿：側面前後跨、正背面左右交替
    if (side) { br([[7.4, b - 5], [7.4 - st * 2.4, b]], 1.4, INK(0.92), 'head'); br([[8.6, b - 5], [8.6 + st * 2.4, b]], 1.4, INK(0.7), 'head'); }
    else { br([[6.9, b - 5], [6.7, b - (st > 0 ? 1.2 : 0)]], 1.5, INK(0.9), 'head'); br([[9.1, b - 5], [9.3, b - (st < 0 ? 1.2 : 0)]], 1.5, INK(0.9), 'head'); }
    // 袍：上窄下寬的一塊淡墨（走路時下襬擺一點）、墨線收邊、腰帶；背後的包袱（赭）
    const sw = st * 0.7, robe = side ? [[4.8 + sw, b - 4.4], [6.4, b - 13.6], [9.8, b - 13.6], [11.2 + sw, b - 4.6]] : [[4.2, b - 4.4], [6, b - 13.6], [10, b - 13.6], [11.8, b - 4.4]];
    fill(robe, INK(0.7)); fill([robe[0], robe[1], [8, b - 13.6], [7.6 + sw, b - 4.5]], INK(0.18));
    br([robe[0], robe[1]], 1, INK(0.95), 'both'); br([robe[2], robe[3]], 1, INK(0.95), 'both'); br([[robe[0][0] - 0.3, robe[0][1]], [robe[3][0] + 0.3, robe[3][1]]], 0.7, INK(0.9), 'both');
    ln([[5.6, b - 10], [10.4, b - 10]], 0.45, C(66, 46, 30)(0.9));
    if (dir === 3) { fill([[5.4, b - 12.6], [10.6, b - 12.6], [10.2, b - 8], [5.8, b - 8]], OCH(0.85)); ln([[5.4, b - 12.6], [10.6, b - 12.6], [10.2, b - 8], [5.8, b - 8]], 0.4, INK(0.8)); }
    if (side) { fill([[10, b - 13], [12.4, b - 12.4], [12, b - 8.4], [10.2, b - 8.6]], OCH(0.85)); ln([[10, b - 13], [12.4, b - 12.4], [12, b - 8.4], [10.2, b - 8.6]], 0.4, INK(0.8)); }
    // 手：正面兩側、側面往前擺
    if (side) br([[6.4, b - 12.4], [5.6 - st * 1.2, b - 8.6]], 1, INK(0.85), 'head');
    else { br([[5.6, b - 12.8], [4.6, b - 8.8]], 1, INK(0.85), 'head'); br([[10.4, b - 12.8], [11.4, b - 8.8]], 1, INK(0.85), 'head'); }
    // 頭與斗笠：寬簷的淡赭笠、墨邊、笠尖
    dab(8, b - 14.6, 1.6, 1.4, 0, side ? C(200, 160, 120)(0.95) : INK(0.75));
    fill([[0.6, b - 15.2], [8, b - 18.8], [15.4, b - 15.2], [8, b - 14.4]], OCH(0.6)); br([[0.2, b - 15.1], [8, b - 14.6], [15.8, b - 15.1]], 1, INK(0.95), 'both'); br([[0.8, b - 15.2], [8, b - 19], [15.2, b - 15.2]], 0.7, INK(0.9), 'both');
    if (lamp) {   // 提燈：一根短桿伸到身前，燈籠一點暖光
      const lx = side ? 3 : dir === 3 ? 12.6 : 12.4, ly = b - 7.2;
      br([[side ? 5.6 : 11.2, b - 9.6], [lx, ly - 2.8]], 0.5, INK(0.9), 'head'); ln([[lx, ly - 2.8], [lx, ly - 1.4]], 0.25, INK(0.9));
      wash(lx, ly, 3.4, 3.4, WARM(0.55), WARM(0)); dab(lx, ly, 1.1, 1.4, 0, C(255, 210, 120)(1)); dab(lx, ly + 0.2, 0.5, 0.7, 0, C(255, 246, 210)(1));
    }
  }
  const FIG = {}, URLS = {};
  function fig(dir, k, lamp) { const key = dir + ':' + k + ':' + (lamp ? 1 : 0); if (!FIG[key]) FIG[key] = make(16, 24, 4, 1, () => { R = rnd(7); figDraw(dir, k, lamp); }); return FIG[key]; }
  function figUrl(dir, k, lamp) { const key = dir + ':' + k + ':' + (lamp ? 1 : 0); if (!URLS[key]) { try { URLS[key] = fig(dir, k, lamp).toDataURL('image/png'); } catch (e) { URLS[key] = ''; } } return URLS[key]; }

  window.SHL_INKVIG = { canvas, size, lit, fig, figUrl, list: () => Object.keys(ART) };
})();
