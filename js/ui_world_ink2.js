/* 《山海錄》DEV-ART2-g 水墨輿圖的地貌畫法：整張大陸照地形分塊撒的筆畫（js/ink_land.js 算資料）在這裡畫。須在 js/ui_world_ink.js 之後載入。
 * 每一種地形自己的筆法：山（尖峰、圓丘、斷崖、平頂、石林、禿嶺、雪峰；近山濃墨皴擦、中山淡墨、遠山只留輪廓與一抹青）、山腳的丘、
 * 林（松、雜木、竹、枯林、柳；遠看是成片的樹團）、平野（旱田與水田、樹籬、小溪、古道舊痕、荒村、放牧）、水（浪、礁、湖的水紋、沙洲）、
 * 沼（泥灘、瘴氣）、荒漠的沙紋、雪原的雪痕、熔岩的裂、灰燼的乾擦、虛空的漩渦，還有路上的地景（亭、碑、殘旗、骨架、怪樹、古道、石堆、烽台、渡、廟）。
 * X、Y 是螢幕座標，z 是倍率；m 是一筆的資料（大小 s、w、h 是水墨格）。全部程式畫、固定種子。 */
'use strict';

(function () {
  const I = window.SHL_WMAP_INK, K = I && I._k;
  if (!K) return;
  const { DRAW, brush, dab, puff, poly, line, quad, rnd, C, INKC, GREEN, OCHRE, WATER, VERM, PAPERC, BROWN } = K;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const TEAL = C(70, 112, 112), SAND = C(170, 128, 70), ASHC = C(96, 92, 86), SNOWC = C(250, 251, 253), COLD = C(110, 124, 138), BAMBOO = C(64, 96, 64), LEAFR = C(150, 52, 36);

  // ---- 山：輪廓（u －1..1 → 高 0..1） ----
  const PROF = {
    sharp: (u, r) => { const a = Math.max(0, 1 - Math.abs(u - r.o)) ** 1.35, b = Math.max(0, 1 - Math.abs(u - r.o2) / 0.5) ** 1.5 * 0.55; return Math.max(a, b); },
    round: (u) => Math.sqrt(Math.max(0, 1 - u * u)) * (1 - 0.06 * Math.cos(u * 9)),
    bald: (u) => Math.pow(Math.max(0, 1 - u * u), 0.75),
    snow: (u, r) => Math.max(0, 1 - Math.abs(u - r.o)) ** 1.2,
    cliff: (u) => (u < 0.3 ? Math.pow((u + 1) / 1.3, 1.25) : u < 0.42 ? 1 : u < 0.48 ? 1 - (u - 0.42) / 0.06 * 0.72 : 0.28 * Math.max(0, (1 - u) / 0.52)),
    mesa: (u) => (Math.abs(u) < 0.5 ? 1 : Math.max(0, 1 - (Math.abs(u) - 0.5) / 0.22) ** 0.7 * (Math.abs(u) < 0.72 ? 1 : 0.3 * (1 - Math.abs(u)) / 0.28)),
  };
  function outline(X, Y, Wd, Hh, shape, R) {
    const n = clamp(Math.round(Wd / 3), 10, 56), pts = [], r = { o: (R() - 0.5) * 0.3, o2: (R() < 0.5 ? -1 : 1) * (0.4 + R() * 0.2) }, f = PROF[shape] || PROF.sharp;
    for (let i = 0; i <= n; i++) { const u = -1 + 2 * i / n; let h = f(u, r) * (1 - Math.pow(Math.abs(u), 8)) * (1 + 0.05 * Math.sin(u * 15 + r.o * 40) + (R() - 0.5) * 0.04); pts.push([X + u * Wd / 2, Y - Math.max(0, h) * Hh]); }
    return pts;
  }
  DRAW.mtn = function (g, X, Y, m, z) {
    const Wd = m.w * z, Hh = m.h * z; if (Hh < 1.4) return;
    const R = rnd(m.seed), L = m.layer, sh = m.shape;
    if (sh === 'pillar') return pillars(g, X, Y, Wd, Hh, L, R);
    const pts = outline(X, Y, Wd, Hh, sh, R), base = pts.concat([[X + Wd / 2, Y], [X - Wd / 2, Y]]), top = Y - Hh;
    const ink = sh === 'bald' ? OCHRE : INKC;
    if (L < 2) { g.save(); g.globalCompositeOperation = 'destination-out'; const gr = g.createLinearGradient(0, top, 0, Y); gr.addColorStop(0, 'rgba(0,0,0,.95)'); gr.addColorStop(0.7, 'rgba(0,0,0,.85)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; poly(g, base, true); g.fill(); g.restore(); }
    let gr = g.createLinearGradient(0, top, 0, Y);
    if (sh === 'snow') { gr.addColorStop(0, SNOWC(0.95)); gr.addColorStop(1, COLD(0.15)); }
    else if (L === 2) { gr.addColorStop(0, TEAL(0.34)); gr.addColorStop(1, TEAL(0)); }
    else { const a = L ? 0.22 : 0.4; gr.addColorStop(0, ink(a)); gr.addColorStop(0.55, ink(a * 0.42)); gr.addColorStop(1, ink(0)); }
    g.fillStyle = gr; poly(g, base, true); g.fill();
    // 背光面（東側）
    if (L < 2) { const si = pts.reduce((b, q, i) => (q[1] < pts[b][1] ? i : b), 0), shp = pts.slice(si).concat([[X + Wd * 0.05, Y]]); gr = g.createLinearGradient(0, top, 0, Y); gr.addColorStop(0, (sh === 'snow' ? COLD : INKC)(L ? 0.1 : 0.2)); gr.addColorStop(1, INKC(0)); g.fillStyle = gr; poly(g, shp, true); g.fill(); }
    const wl = clamp(0.6 + Hh * (L ? 0.018 : 0.03), 0.7, L ? 2.2 : 4), oc = L === 2 ? INKC(0.38) : sh === 'snow' ? COLD(0.85) : INKC(L ? 0.55 : 0.88);
    brush(g, pts, wl, 'both', oc);
    if (sh === 'mesa' && Hh > 10) for (let k = 1; k < 4; k++) { const y = Y - Hh * k / 4.2; line(g, [[X - Wd * (0.36 - k * 0.02), y], [X + Wd * (0.36 - k * 0.03), y + (R() - 0.5) * 2]], Math.max(0.6, wl * 0.35), INKC(L ? 0.25 : 0.4)); }   // 平頂的岩層
    if (sh === 'cliff' && Hh > 10) for (let k = 0; k < 5; k++) { const x = X + Wd * (0.21 + k * 0.012), y = Y - Hh * (0.95 - k * 0.12); line(g, [[x, y], [x + (R() - 0.5) * 2, y + Hh * 0.22]], Math.max(0.7, wl * 0.5), INKC(L ? 0.4 : 0.75)); }   // 斷崖的直皴
    if (L === 0 && Hh > 16) {   // 近山：皴擦與苔點
      const cnt = Math.min(36, Math.floor(Hh / 3.5)), ww = clamp(Math.sqrt(Hh / 50), 0.5, 1.5), si = pts.reduce((b, q, i) => (q[1] < pts[b][1] ? i : b), 0);
      for (let j = 0; j < cnt; j++) {
        const i = 1 + Math.floor(R() * (pts.length - 2)), q = pts[i], right = i >= si, hh = Y - q[1]; if (hh < 5) continue;
        if (sh === 'bald') { const L2 = hh * (0.15 + R() * 0.25), a = (right ? 0.5 : -0.5) + (R() - 0.5) * 1.4, sx = q[0] + (R() - 0.5) * 3, sy = q[1] + 2 + R() * hh * 0.4; brush(g, [[sx, sy], [sx + Math.sin(a) * L2, sy + Math.cos(a) * L2]], ww * 1.2, 'head', BROWN(right ? 0.5 : 0.32)); }
        else { const L2 = hh * (0.3 + R() * 0.4), dx = (right ? 1 : -1) * L2 * (0.12 + R() * 0.25), sx = q[0] + (right ? -1 : 1) * 1.5, sy = q[1] + 2; brush(g, quad(sx, sy, sx + dx * 0.2, sy + L2 * 0.5, sx + dx, sy + L2, 5), ww, 'head', INKC(right ? 0.5 : 0.3)); }
      }
      if (sh !== 'bald' && sh !== 'snow') for (let j = 0; j < 6; j++) { const q = pts[Math.floor(pts.length * (0.2 + R() * 0.6))]; dab(g, q[0] + (R() - 0.5) * 3, q[1] + 1 + R() * 2, 1.2 + R(), 0.8 + R() * 0.5, 0, INKC(0.7)); }
    }
  };
  function pillars(g, X, Y, Wd, Hh, L, R) {   // 石林：幾根細高的石柱，頂上一點苔
    const n = 2 + Math.floor(R() * 3);
    for (let i = 0; i < n; i++) {
      const cx = X + (i / (n - 1 || 1) - 0.5) * Wd * 0.7 + (R() - 0.5) * Wd * 0.1, w = Wd * (0.12 + R() * 0.08), h = Hh * (0.55 + R() * 0.45);
      const p = [[cx - w / 2, Y], [cx - w * 0.45, Y - h * 0.7], [cx - w * 0.3, Y - h], [cx + w * 0.25, Y - h * 0.97], [cx + w * 0.5, Y - h * 0.6], [cx + w / 2, Y]];
      if (L < 2) { g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = 'rgba(0,0,0,.9)'; poly(g, p, true); g.fill(); g.restore(); }
      const gr = g.createLinearGradient(cx - w / 2, 0, cx + w / 2, 0); gr.addColorStop(0, (L === 2 ? TEAL : INKC)(L ? 0.18 : 0.34)); gr.addColorStop(1, INKC(L ? 0.08 : 0.12)); g.fillStyle = gr; poly(g, p, true); g.fill();
      brush(g, p.slice(0, 5), clamp(w * 0.12, 0.6, 2.4), 'both', INKC(L === 2 ? 0.35 : L ? 0.55 : 0.85));
      if (h > 14) dab(g, cx - w * 0.05, Y - h + 1, w * 0.3, Math.max(0.8, w * 0.1), 0, GREEN(0.6));
    }
  }
  DRAW.hill = function (g, X, Y, m, z) {   // 山腳的丘、平野的土丘
    const S = m.s * z; if (S < 4) return;
    const R = rnd(m.seed), h = S * (0.22 + R() * 0.12), pts = quad(X - S / 2, Y, X + (R() - 0.5) * S * 0.2, Y - h * 2, X + S / 2, Y, 10), col = m.ochre ? OCHRE : INKC;
    const gr = g.createLinearGradient(0, Y - h, 0, Y); gr.addColorStop(0, col((m.fill ? 0.32 : 0.22) * m.tone)); gr.addColorStop(1, col(0)); g.fillStyle = gr; poly(g, pts, true); g.fill();
    brush(g, pts.slice(0, 8), clamp(S * 0.035, 0.6, 2.2), 'head', INKC(0.55 * m.tone));
    if (m.fill && S > 14) brush(g, pts.slice(9), clamp(S * 0.02, 0.5, 1.4), 'head', INKC(0.3 * m.tone));
    if (S > 18) for (let j = 0; j < 4; j++) { const q = pts[3 + j]; line(g, [[q[0], q[1] + 2], [q[0] + 1, q[1] + 2 + h * (0.3 + R() * 0.3)]], 0.7, INKC(0.25)); }
  };
  DRAW.cun = function (g, X, Y, m, z) {   // 山身上的皴（只是幾筆斜擦）
    const S = m.s * z; if (S < 7) return; const R = rnd(m.seed);
    for (let j = 0; j < 4; j++) { const sx = X + (R() - 0.5) * S, sy = Y + (R() - 0.5) * S * 0.4, L = S * (0.25 + R() * 0.3), a = 0.5 + (R() - 0.5) * 0.6; brush(g, [[sx, sy], [sx + Math.cos(a) * L * 0.5, sy + Math.sin(a) * L * 0.5], [sx + Math.cos(a) * L, sy + Math.sin(a) * L]], clamp(S * 0.05, 0.5, 1.6), 'head', (m.ochre ? BROWN : INKC)(0.3 * m.tone)); }
  };

  // ---- 林 ----
  const SPC = { pine: GREEN, leaf: GREEN, bamboo: BAMBOO, dead: INKC, willow: C(70, 96, 70) };
  DRAW.grove = function (g, X, Y, m, z) {   // 遠看的樹團：照樹種不同的形
    const S = m.s * z; if (S < 3) return; const R = rnd(m.seed), t = m.t, col = SPC[t] || GREEN, n = 3 + Math.floor(R() * 3);
    if (S > 16) {   // 近看：一團擠在一起的樹（後排淡、前排濃），不是一塊色
      const L = []; for (let i = 0; i < n + 1; i++) L.push([X + (R() - 0.5) * S * 0.9, Y + (R() - 0.5) * S * 0.32, 0.55 + R() * 0.35]);
      L.sort((a, b) => a[1] - b[1]).forEach((q, i) => DRAW.tree(g, q[0], q[1], { t: t === 'mass' ? 'leaf' : t, s: m.s * q[2] * 0.62, seed: m.seed + i * 31, tone: m.tone * (0.75 + 0.25 * i / n) }, z));
      return;
    }
    for (let i = 0; i < n; i++) {
      const x = X + (R() - 0.5) * S, y = Y + (R() - 0.5) * S * 0.35, r = S * (0.16 + R() * 0.1);
      if (t === 'pine') { g.fillStyle = col(0.62 * m.tone); poly(g, [[x, y - r * 2.2], [x + r, y], [x - r, y]], true); g.fill(); }
      else if (t === 'bamboo') { for (let k = 0; k < 3; k++) line(g, [[x + k * r * 0.4, y], [x + k * r * 0.4 + r * 0.2, y - r * 2.4]], Math.max(0.6, r * 0.18), col(0.6 * m.tone)); }
      else if (t === 'dead') { line(g, [[x, y], [x, y - r * 2]], Math.max(0.6, r * 0.2), col(0.55 * m.tone)); line(g, [[x, y - r * 1.2], [x + r * 0.7, y - r * 1.9]], Math.max(0.5, r * 0.14), col(0.5 * m.tone)); line(g, [[x, y - r], [x - r * 0.6, y - r * 1.6]], Math.max(0.5, r * 0.14), col(0.5 * m.tone)); }
      else if (t === 'willow') dab(g, x, y - r, r * 1.1, r * 1.3, 0, col(0.45 * m.tone));
      else dab(g, x, y - r * 0.9, r * 1.15, r * 0.85, 0, col(0.5 * m.tone));
    }
  };
  const treeOld = DRAW.tree;
  DRAW.tree = function (g, X, Y, m, z) {
    const t = m.t; if (t === 'pine' || t === 'leaf' || t === 'mass') return treeOld(g, X, Y, m, z);
    const S = m.s * z; if (S < 2.5) return; const R = rnd(m.seed);
    if (t === 'willow') return DRAW.willow(g, X, Y, m, z);
    if (t === 'dead') return DRAW.snag(g, X, Y, { s: m.s * 0.9, seed: m.seed, tone: m.tone * 0.85 }, z);
    // 竹：幾根細竿＋斜的竹葉
    const n = 3 + Math.floor(R() * 3);
    for (let i = 0; i < n; i++) {
      const x = X + (i - n / 2) * S * 0.12 + (R() - 0.5) * S * 0.06, h = S * (0.7 + R() * 0.35), lean = (R() - 0.5) * S * 0.12;
      line(g, [[x, Y], [x + lean, Y - h]], Math.max(0.6, S * 0.03), BAMBOO(0.8 * m.tone));
      if (S > 8) for (let k = 0; k < 3; k++) { const yy = Y - h * (0.55 + k * 0.15), d = R() < 0.5 ? -1 : 1; brush(g, [[x + lean * 0.7, yy], [x + lean * 0.7 + d * S * 0.18, yy + S * 0.05]], Math.max(0.6, S * 0.04), 'head', BAMBOO(0.75 * m.tone)); }
      else dab(g, x + lean, Y - h, S * 0.12, S * 0.05, 0, BAMBOO(0.7 * m.tone));
    }
  };
  DRAW.trail = function (g, X, Y, m, z) {   // 林間小徑：一道斷續的淡墨點
    const L = m.s * z; if (L < 30) return; const R = rnd(m.seed), a = m.a;
    for (let t = -0.5; t <= 0.5; t += 0.035) { const x = X + Math.cos(a) * t * L + Math.sin(t * 7 + m.seed % 5) * L * 0.04, y = Y + Math.sin(a) * t * L + Math.cos(t * 6) * L * 0.03; if (R() < 0.75) dab(g, x, y, 1.1, 0.6, a, BROWN(0.35 * m.tone)); }
  };

  // ---- 平野 ----
  DRAW.fields = function (g, X, Y, m, z) {   // 遠看的田：幾塊不規則的格，水田帶一點水色
    const S = m.s * z; if (S < 5) return; const R = rnd(m.seed), ca = Math.cos(m.a), sa = Math.sin(m.a);
    const at = (u, v) => [X + (u * ca - v * sa * 0.55) * S / 2, Y + (u * sa + v * ca * 0.55) * S / 2];
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { if (R() < 0.3) continue; const c = m.wet ? WATER : R() < 0.5 ? OCHRE : GREEN; g.fillStyle = c(m.wet ? 0.16 : 0.1); poly(g, [at(-1 + i, -1 + j), at(i, -1 + j), at(i, j), at(-1 + i, j)], true); g.fill(); }
    line(g, [at(-1, 0), at(1, 0)], 0.6, INKC(0.22 * m.tone)); line(g, [at(0, -1), at(0, 1)], 0.6, INKC(0.2 * m.tone));
  };
  DRAW.paddy = function (g, X, Y, m, z) {   // 水田：田埂格子、格裡一層水色與一道水光
    const P = m.s * z; if (P < 12) return; const R = rnd(m.seed), ca = Math.cos(m.a), sa = Math.sin(m.a);
    const at = (u, v) => [X + (u * ca - v * sa * 0.55) * P / 2, Y + (u * sa + v * ca * 0.55) * P / 2];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { if (R() < 0.2) continue; const q = [at(-1 + i * 2 / 3, -1 + j), at(-1 + (i + 1) * 2 / 3, -1 + j), at(-1 + (i + 1) * 2 / 3, j), at(-1 + i * 2 / 3, j)]; g.fillStyle = (R() < 0.6 ? WATER : GREEN)(0.13 + R() * 0.06); poly(g, q, true); g.fill(); if (P > 22 && R() < 0.6) { const c = [(q[0][0] + q[2][0]) / 2, (q[0][1] + q[2][1]) / 2]; line(g, [[c[0] - P * 0.08, c[1]], [c[0] + P * 0.08, c[1] + 0.3]], 0.9, 'rgba(250,249,244,.7)'); } }
    const w = Math.max(0.6, Math.min(1.5, z * 0.04));
    [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1], [-1 / 3, -1, -1 / 3, 1], [1 / 3, -1, 1 / 3, 1], [-1, 0, 1, 0]].forEach((s, k) => { if (k > 3 && R() < 0.3) return; line(g, [at(s[0], s[1]), at(s[2], s[3])], w, INKC(0.28 * m.tone)); });
  };
  DRAW.hedge = function (g, X, Y, m, z) {   // 樹籬：一排小點葉，順著田邊
    const L = m.s * z; if (L < 14) return; const R = rnd(m.seed), ca = Math.cos(m.a), sa = Math.sin(m.a), n = Math.round(L / 5);
    for (let i = 0; i <= n; i++) { const t = i / n - 0.5, x = X + ca * t * L, y = Y + sa * t * L; dab(g, x, y - 1.5, 1.6 + R() * 1.2, 1.1 + R() * 0.6, 0, GREEN((0.45 + R() * 0.25) * m.tone)); }
  };
  DRAW.creek = function (g, X, Y, m, z) {   // 小溪：彎曲的細水線，岸邊幾叢草
    const L = m.s * z; if (L < 30) return; const R = rnd(m.seed), a = m.a, pts = [];
    for (let i = 0; i <= 24; i++) { const t = i / 24 - 0.5, b = Math.sin(t * 9 + m.seed % 7) * L * 0.07 + Math.sin(t * 23) * L * 0.015; pts.push([X + Math.cos(a) * t * L - Math.sin(a) * b, Y + Math.sin(a) * t * L + Math.cos(a) * b]); }
    line(g, pts, Math.max(1.4, z * 0.12), WATER(0.35)); line(g, pts, Math.max(0.6, z * 0.03), INKC(0.45));
    for (let k = 0; k < 3; k++) { const q = pts[4 + Math.floor(R() * 16)]; DRAW.grass(g, q[0] + 2, q[1] - 1, { s: 0.3, seed: m.seed + k, tone: 0.7 }, z); }
  };
  DRAW.trace = function (g, X, Y, m, z) {   // 古道的舊痕：兩道斷續淡線
    const L = m.s * z; if (L < 24) return; const a = m.a, ca = Math.cos(a), sa = Math.sin(a), w = Math.max(1.2, z * 0.06);
    for (let t = -0.5; t < 0.5; t += 0.06) { if (Math.sin(t * 40 + m.seed) < -0.3) continue; const x0 = X + ca * t * L, y0 = Y + sa * t * L, x1 = x0 + ca * L * 0.04, y1 = y0 + sa * L * 0.04; line(g, [[x0 - sa * w, y0 + ca * w], [x1 - sa * w, y1 + ca * w]], 0.7, BROWN(0.3 * m.tone)); line(g, [[x0 + sa * w, y0 - ca * w], [x1 + sa * w, y1 - ca * w]], 0.7, BROWN(0.3 * m.tone)); }
  };
  function roof(g, x, y, w, h, broken, tone) {   // 一個小屋：屋頂一筆、牆一抹
    g.fillStyle = PAPERC(0.9); g.fillRect(x - w * 0.4, y - h * 0.5, w * 0.8, h * 0.5);
    line(g, [[x - w * 0.4, y], [x - w * 0.4, y - h * 0.5]], 0.8, INKC(0.6 * tone)); line(g, [[x + w * 0.4, y], [x + w * 0.4, y - h * 0.5]], 0.8, INKC(0.6 * tone));
    if (broken) { brush(g, [[x - w * 0.55, y - h * 0.45], [x - w * 0.1, y - h * 0.9], [x + w * 0.05, y - h * 0.75]], Math.max(1, h * 0.14), 'both', INKC(0.8 * tone)); line(g, [[x + w * 0.1, y - h * 0.7], [x + w * 0.45, y - h * 0.55]], 0.8, INKC(0.5 * tone)); }
    else brush(g, [[x - w * 0.6, y - h * 0.45], [x, y - h * 0.95], [x + w * 0.6, y - h * 0.45]], Math.max(1, h * 0.15), 'both', INKC(0.85 * tone));
  }
  DRAW.hamlet = function (g, X, Y, m, z) {   // 荒村：兩三間塌了的屋、一段矮牆
    const S = m.s * z; if (S < 8) return; const R = rnd(m.seed), n = 2 + Math.floor(R() * 2);
    for (let i = 0; i < n; i++) roof(g, X + (i - (n - 1) / 2) * S * 0.38, Y - (i % 2) * S * 0.12, S * 0.32, S * 0.32, R() < 0.6, m.tone);
    line(g, [[X - S * 0.6, Y + S * 0.08], [X + S * 0.1, Y + S * 0.1]], Math.max(0.8, S * 0.04), INKC(0.4));
  };
  DRAW.herd = function (g, X, Y, m, z) {   // 放牧：一群小點（羊）、一根趕羊的竿
    const S = m.s * z; if (S < 10) return; const R = rnd(m.seed), n = 4 + Math.floor(R() * 4);
    for (let i = 0; i < n; i++) { const x = X + (R() - 0.5) * S, y = Y + (R() - 0.5) * S * 0.35; dab(g, x, y, 1.6, 1, 0, 'rgba(244,240,228,.95)'); g.strokeStyle = INKC(0.6); g.lineWidth = 0.6; g.beginPath(); g.ellipse(x, y, 1.6, 1, 0, 0, Math.PI * 2); g.stroke(); dab(g, x + 1.7, y - 0.4, 0.5, 0.4, 0, INKC(0.8)); }
    line(g, [[X + S * 0.55, Y + 2], [X + S * 0.6, Y - S * 0.3]], 0.8, INKC(0.7));
  };

  DRAW.meadow = function (g, X, Y, m, z) {   // 草坡：一抹淡綠赭的地色，上面一叢叢短草
    const S = m.s * z; if (S < 8) return; const R = rnd(m.seed);
    puff(g, X, Y, S * 0.55, S * 0.2, C(120, 128, 84)(0.14), C(120, 128, 84)(0));
    const n = Math.min(9, 3 + Math.floor(S / 10));
    for (let i = 0; i < n; i++) DRAW.grass(g, X + (R() - 0.5) * S * 0.9, Y + (R() - 0.5) * S * 0.3, { s: 0.3, seed: m.seed + i, tone: m.tone }, z);
  };
  DRAW.copse = function (g, X, Y, m, z) {   // 平野上成叢的樹（三到六棵，同一種）
    const S = m.s * z; if (S < 3) return; const R = rnd(m.seed), n = 3 + Math.floor(R() * 4), L = [];
    for (let i = 0; i < n; i++) L.push([X + (R() - 0.5) * S * 1.6, Y + (R() - 0.5) * S * 0.5, 0.7 + R() * 0.5]);
    L.sort((a, b) => a[1] - b[1]).forEach((q, i) => DRAW.tree(g, q[0], q[1], { t: m.t, s: m.s * q[2], seed: m.seed + i * 13, tone: m.tone }, z));
  };
  DRAW.wash = function (g, X, Y, m, z) {   // 地色的淡染：黃土（灰窯原、南山）或淡綠，讓平野不是一張白紙
    const S = m.s * z; if (S < 10) return; const c = m.c ? C(176, 140, 86) : C(130, 140, 96);
    puff(g, X, Y, S * 0.5, S * 0.18, c(0.1), c(0));
  };
  const poolOld = DRAW.pool;
  DRAW.pool = function (g, X, Y, m, z) {   // 死水塘：不規則的形，岸是一道會斷的墨，水面一道亮
    const rx = m.s * z; if (rx < 3) return; if (rx < 6) return poolOld(g, X, Y, m, z);
    const R = rnd(m.seed), n = 14, ry = rx * (0.28 + R() * 0.12), ph = R() * 6, pts = [];
    for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, k = 1 + 0.18 * Math.sin(a * 3 + ph) + 0.1 * Math.sin(a * 5 + ph * 1.7); pts.push([X + Math.cos(a) * rx * k, Y + Math.sin(a) * ry * k]); }
    g.fillStyle = WATER(0.28); poly(g, pts, true); g.fill();
    const c0 = Math.floor(R() * n); brush(g, pts.slice(c0, c0 + 6).concat(c0 + 6 > n ? pts.slice(1, c0 + 6 - n) : []), Math.max(0.7, rx * 0.06), 'both', INKC(0.5));
    if (rx > 10) line(g, [[X - rx * 0.4, Y - ry * 0.1], [X + rx * 0.2, Y - ry * 0.05]], 1, 'rgba(250,249,244,.7)');
  };

  // ---- 水 ----
  DRAW.reef = function (g, X, Y, m, z) { const S = m.s * z; if (S < 4) return; const R = rnd(m.seed); for (let i = 0; i < 3; i++) { const x = X + (R() - 0.5) * S, y = Y + (R() - 0.5) * S * 0.3, r = S * (0.08 + R() * 0.08); dab(g, x, y, r * 1.3, r * 0.8, 0, INKC(0.65)); g.strokeStyle = 'rgba(250,249,244,.8)'; g.lineWidth = 0.8; g.beginPath(); g.arc(x, y + r * 0.2, r * 2, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); } };
  DRAW.ripple = function (g, X, Y, m, z) { const S = m.s * z; if (S < 5) return; for (let k = 0; k < 3; k++) { g.strokeStyle = WATER(0.5 - k * 0.12); g.lineWidth = 0.8; g.beginPath(); g.ellipse(X, Y, S * (0.3 + k * 0.22), S * (0.08 + k * 0.05), 0, Math.PI * 0.05, Math.PI * 0.95); g.stroke(); } };
  DRAW.brook = (g, X, Y, m, z) => DRAW.river(g, X, Y, m, z);   // 支流：畫法同河（窄）
  DRAW.bar = function (g, X, Y, m, z) {   // 沙洲：順著河的一塊淡赭，邊上一道斷的墨
    const S = m.s * z; if (S < 6) return; g.save(); g.translate(X, Y); g.rotate(m.a); dab(g, 0, 0, S * 0.5, S * 0.16, 0, SAND(0.4)); g.strokeStyle = INKC(0.4); g.lineWidth = 0.8; g.beginPath(); g.ellipse(0, 0, S * 0.5, S * 0.16, 0, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); g.restore();
  };

  // ---- 沼 ----
  DRAW.reedfar = function (g, X, Y, m, z) { const S = m.s * z; if (S < 3) return; const R = rnd(m.seed); for (let i = 0; i < 4; i++) { const x = X + (R() - 0.5) * S; line(g, [[x, Y], [x + S * 0.08, Y - S * (0.5 + R() * 0.4)]], Math.max(0.5, S * 0.05), INKC(0.5 * m.tone)); } };
  DRAW.mud = function (g, X, Y, m, z) { const L = m.s * z; if (L < 6) return; const R = rnd(m.seed); for (let k = 0; k < 2; k++) { const y = Y + k * L * 0.12, pts = []; for (let i = 0; i <= 5; i++) pts.push([X - L / 2 + L * i / 5, y + (R() - 0.5) * L * 0.05]); brush(g, pts, Math.max(1, L * 0.07), 'head', BROWN((0.18 + R() * 0.12) * m.tone)); } };
  DRAW.miasma = function (g, X, Y, m, z) { const S = m.s * z; puff(g, X, Y, S, S * 0.35, 'rgba(110,140,96,.24)', 'rgba(110,140,96,0)'); };

  // ---- 荒漠、雪、熔岩、灰燼、虛空 ----
  DRAW.dune = function (g, X, Y, m, z) { const S = m.s * z; if (S < 5) return; const R = rnd(m.seed); for (let k = 0; k < 2 + Math.floor(R() * 2); k++) { const y = Y + k * S * 0.16, x = X + (R() - 0.5) * S * 0.2; brush(g, quad(x - S / 2, y, x, y - S * 0.22, x + S / 2, y + S * 0.04, 8), Math.max(0.7, S * 0.045), 'head', SAND((0.4 + R() * 0.2) * m.tone)); } };
  DRAW.stone = function (g, X, Y, m, z) {
    const S = m.s * z; if (S < 3) return; const R = rnd(m.seed);
    if (m.odd) { const p = [[X - S * 0.2, Y], [X - S * 0.3, Y - S * 0.5], [X - S * 0.05, Y - S * 0.9], [X + S * 0.25, Y - S * 0.6], [X + S * 0.1, Y - S * 0.35], [X + S * 0.22, Y]]; g.fillStyle = INKC(0.18); poly(g, p, true); g.fill(); brush(g, p, Math.max(0.7, S * 0.05), 'both', INKC(0.75)); dab(g, X - S * 0.02, Y - S * 0.6, S * 0.07, S * 0.1, 0, PAPERC(1)); return; }
    const p = []; for (let i = 0; i <= 6; i++) { const a = Math.PI + i / 6 * Math.PI; p.push([X + Math.cos(a) * S * 0.4 * (0.8 + R() * 0.3), Y + Math.sin(a) * S * 0.3 * (0.8 + R() * 0.3)]); }
    g.fillStyle = INKC(0.2); poly(g, p, true); g.fill(); brush(g, p, Math.max(0.6, S * 0.06), 'both', INKC(0.7));
  };
  DRAW.drift = function (g, X, Y, m, z) { const S = m.s * z; if (S < 5) return; const R = rnd(m.seed); for (let k = 0; k < 2; k++) { const y = Y + k * S * 0.15; brush(g, quad(X - S / 2, y, X, y - S * 0.12, X + S / 2, y, 6), Math.max(0.7, S * 0.06), 'both', COLD(0.35 + R() * 0.15)); } };
  DRAW.lava = function (g, X, Y, m, z) {   // 熔岩地：焦墨裂紋，中間透朱
    const S = m.s * z; if (S < 5) return; const R = rnd(m.seed), a = m.a, pts = [];
    for (let i = 0; i <= 6; i++) { const t = i / 6 - 0.5, j = i % 6 ? (R() - 0.5) * S * 0.18 : 0; pts.push([X + Math.cos(a) * t * S - Math.sin(a) * j, Y + Math.sin(a) * t * S + Math.cos(a) * j]); }
    if (S > 16) puff(g, X, Y, S * 0.6, S * 0.3, VERM(0.22), VERM(0));
    brush(g, pts, clamp(S * 0.07, 1, 6), 'both', 'rgba(16,11,9,.9)'); brush(g, pts.slice(1, 6), clamp(S * 0.02, 0.6, 2), 'both', VERM(0.85));
  };
  DRAW.ash = function (g, X, Y, m, z) { const L = m.s * z; if (L < 5) return; const R = rnd(m.seed); let x = X - L / 2; while (x < X + L / 2) { const l = L * (0.15 + R() * 0.2), y = Y + (R() - 0.5) * L * 0.1; brush(g, [[x, y], [x + l * 0.5, y + (R() - 0.5)], [x + l, y]], Math.max(0.6, Math.min(2.2, z * 0.05)) * (0.6 + R() * 0.7), 'head', ASHC((0.25 + R() * 0.2) * (m.tone || 1))); x += l + L * (0.05 + R() * 0.1); } if (L > 20) for (let i = 0; i < 4; i++) dab(g, X + (R() - 0.5) * L, Y + (R() - 0.5) * L * 0.2, 0.8, 0.6, 0, INKC(0.4)); };
  DRAW.swirl = function (g, X, Y, m, z) {   // 虛空：一道漩渦，中間留白
    const S = m.s * z; if (S < 8) return; const pts = []; for (let t = 0; t < 1; t += 0.03) { const a = t * Math.PI * 4 + m.seed % 6, r = S * 0.5 * (1 - t) ; pts.push([X + Math.cos(a) * r, Y + Math.sin(a) * r * 0.45]); }
    brush(g, pts, Math.max(0.8, S * 0.035), 'both', COLD(0.32)); dab(g, X, Y, S * 0.08, S * 0.04, 0, 'rgba(252,251,248,.9)');
  };
  DRAW.redmist = function (g, X, Y, m, z) { const S = m.s * z; puff(g, X, Y, S, S * 0.4, VERM(0.16), VERM(0)); };
  DRAW.shrine = function (g, X, Y, m, z) {   // 廢廟：台基、柱、翹角的屋頂
    const S = m.s * z; if (S < 6) return;
    g.fillStyle = PAPERC(0.95); g.fillRect(X - S * 0.32, Y - S * 0.36, S * 0.64, S * 0.36);
    line(g, [[X - S * 0.42, Y], [X + S * 0.42, Y]], Math.max(0.8, S * 0.05), INKC(0.7));
    line(g, [[X - S * 0.26, Y], [X - S * 0.26, Y - S * 0.36]], Math.max(0.7, S * 0.04), VERM(0.75)); line(g, [[X + S * 0.26, Y], [X + S * 0.26, Y - S * 0.36]], Math.max(0.7, S * 0.04), VERM(0.75));
    brush(g, [[X - S * 0.55, Y - S * 0.32], [X - S * 0.3, Y - S * 0.42], [X, Y - S * 0.62], [X + S * 0.3, Y - S * 0.42], [X + S * 0.55, Y - S * 0.32]], Math.max(1, S * 0.08), 'both', INKC(0.85));
  };

  // ---- 路上的地景（t＝種類） ----
  const LM = {
    pavilion(g, X, Y, S) { for (const dx of [-0.3, 0.3]) line(g, [[X + dx * S, Y], [X + dx * S, Y - S * 0.5]], Math.max(0.8, S * 0.05), INKC(0.8)); brush(g, [[X - S * 0.55, Y - S * 0.46], [X - S * 0.2, Y - S * 0.6], [X, Y - S * 0.85], [X + S * 0.2, Y - S * 0.6], [X + S * 0.55, Y - S * 0.46]], Math.max(1, S * 0.09), 'both', INKC(0.9)); line(g, [[X - S * 0.45, Y], [X + S * 0.45, Y]], Math.max(0.7, S * 0.04), INKC(0.5)); },
    stele(g, X, Y, S) { g.fillStyle = PAPERC(0.95); g.fillRect(X - S * 0.14, Y - S * 0.7, S * 0.28, S * 0.6); g.strokeStyle = INKC(0.85); g.lineWidth = Math.max(0.8, S * 0.04); g.beginPath(); g.moveTo(X - S * 0.14, Y - S * 0.1); g.lineTo(X - S * 0.14, Y - S * 0.62); g.quadraticCurveTo(X, Y - S * 0.8, X + S * 0.14, Y - S * 0.62); g.lineTo(X + S * 0.14, Y - S * 0.1); g.stroke(); dab(g, X, Y - S * 0.05, S * 0.26, S * 0.08, 0, INKC(0.55)); for (let k = 0; k < 3; k++) line(g, [[X - S * 0.05, Y - S * (0.55 - k * 0.12)], [X + S * 0.05, Y - S * (0.55 - k * 0.12)]], 0.7, INKC(0.4)); },
    banner(g, X, Y, S) { line(g, [[X, Y], [X + S * 0.12, Y - S * 0.85]], Math.max(0.8, S * 0.04), INKC(0.85)); g.fillStyle = VERM(0.75); poly(g, [[X + S * 0.11, Y - S * 0.82], [X + S * 0.5, Y - S * 0.72], [X + S * 0.32, Y - S * 0.66], [X + S * 0.46, Y - S * 0.56], [X + S * 0.09, Y - S * 0.6]], true); g.fill(); line(g, [[X - S * 0.35, Y], [X - S * 0.05, Y - S * 0.55]], Math.max(0.6, S * 0.03), INKC(0.7)); line(g, [[X + S * 0.4, Y], [X + S * 0.25, Y - S * 0.4]], Math.max(0.6, S * 0.03), INKC(0.7)); dab(g, X - S * 0.2, Y + 1, S * 0.18, S * 0.05, 0, INKC(0.4)); },
    skeleton(g, X, Y, S) { line(g, [[X - S * 0.6, Y - S * 0.1], [X + S * 0.55, Y - S * 0.2]], Math.max(1, S * 0.05), INKC(0.8)); for (let k = 0; k < 6; k++) { const x = X - S * 0.35 + k * S * 0.14; g.strokeStyle = INKC(0.75); g.lineWidth = Math.max(0.8, S * 0.035); g.beginPath(); g.moveTo(x, Y - S * 0.14); g.quadraticCurveTo(x + S * 0.1, Y - S * 0.55, x + S * 0.04, Y - S * 0.62); g.stroke(); } dab(g, X + S * 0.65, Y - S * 0.24, S * 0.14, S * 0.1, 0, 'rgba(236,230,214,.95)'); g.strokeStyle = INKC(0.8); g.beginPath(); g.ellipse(X + S * 0.65, Y - S * 0.24, S * 0.14, S * 0.1, 0, 0, Math.PI * 2); g.stroke(); dab(g, X + S * 0.69, Y - S * 0.25, S * 0.03, S * 0.03, 0, INKC(0.9)); },
    oddtree(g, X, Y, S, R) { brush(g, quad(X, Y, X - S * 0.25, Y - S * 0.4, X + S * 0.05, Y - S * 0.75, 8), Math.max(1.2, S * 0.1), 'head', INKC(0.9)); for (let k = 0; k < 6; k++) { const a = -Math.PI / 2 + (k / 5 - 0.5) * 2.4, L = S * (0.3 + R() * 0.2), x0 = X + S * 0.05, y0 = Y - S * 0.72; brush(g, quad(x0, y0, x0 + Math.cos(a) * L * 0.6, y0 + Math.sin(a) * L * 0.3, x0 + Math.cos(a) * L, y0 + Math.sin(a) * L, 5), Math.max(0.7, S * 0.04), 'head', INKC(0.8)); dab(g, x0 + Math.cos(a) * L, y0 + Math.sin(a) * L, S * 0.08, S * 0.06, 0, (k % 2 ? LEAFR : GREEN)(0.7)); } },
    oldroad(g, X, Y, S) { for (let i = -3; i <= 3; i++) { dab(g, X + i * S * 0.18, Y + Math.sin(i) * S * 0.04, S * 0.07, S * 0.04, 0, INKC(0.55)); } line(g, [[X - S * 0.6, Y - S * 0.1], [X + S * 0.6, Y - S * 0.06]], 0.7, BROWN(0.4)); line(g, [[X - S * 0.6, Y + S * 0.1], [X + S * 0.6, Y + S * 0.12]], 0.7, BROWN(0.4)); },
    cairn(g, X, Y, S) { [[0, 0, 0.3], [0.04, -0.2, 0.22], [-0.02, -0.36, 0.15], [0.02, -0.48, 0.1]].forEach((q) => { dab(g, X + q[0] * S, Y + q[1] * S, q[2] * S, q[2] * S * 0.55, 0, 'rgba(232,226,210,.95)'); g.strokeStyle = INKC(0.8); g.lineWidth = Math.max(0.7, S * 0.03); g.beginPath(); g.ellipse(X + q[0] * S, Y + q[1] * S, q[2] * S, q[2] * S * 0.55, 0, 0, Math.PI * 2); g.stroke(); }); },
    shrine(g, X, Y, S) { DRAW.shrine(g, X, Y, { s: 1 }, S); },
    beacon(g, X, Y, S) { const p = [[X - S * 0.28, Y], [X - S * 0.18, Y - S * 0.7], [X + S * 0.05, Y - S * 0.74], [X + S * 0.12, Y - S * 0.62], [X + S * 0.2, Y - S * 0.7], [X + S * 0.28, Y]]; g.fillStyle = OCHRE(0.3); poly(g, p, true); g.fill(); brush(g, p, Math.max(0.8, S * 0.05), 'both', INKC(0.85)); for (let k = 1; k < 4; k++) line(g, [[X - S * 0.24 + k * 0.02 * S, Y - S * k * 0.17], [X + S * 0.24 - k * 0.02 * S, Y - S * k * 0.17]], 0.6, INKC(0.35)); },
    ridge(g, X, Y, S) { [[-0.4, 0.55], [0.1, 0.85], [0.5, 0.5]].forEach((q, i) => DRAW.mtn(g, X + q[0] * S, Y, { w: 0.6, h: q[1] * 0.6, shape: i === 1 ? 'sharp' : 'round', layer: i === 1 ? 0 : 1, seed: 77 + i }, S)); },
    ford(g, X, Y, S) { dab(g, X, Y, S * 0.6, S * 0.16, 0, WATER(0.3)); for (let i = -2; i <= 2; i++) dab(g, X + i * S * 0.2, Y + (i % 2) * S * 0.03, S * 0.06, S * 0.04, 0, INKC(0.75)); line(g, [[X - S * 0.65, Y - S * 0.25], [X - S * 0.65, Y + S * 0.05]], Math.max(0.8, S * 0.04), BROWN(0.8)); line(g, [[X + S * 0.65, Y - S * 0.25], [X + S * 0.65, Y + S * 0.05]], Math.max(0.8, S * 0.04), BROWN(0.8)); },
    pond(g, X, Y, S, R) { DRAW.pool(g, X, Y, { s: 0.45, seed: 5 }, S); DRAW.reed(g, X + S * 0.5, Y, { s: 0.5, seed: 9, tone: 0.9 }, S); void R; },
    grave(g, X, Y, S) { DRAW.mound(g, X, Y, { s: 0.6, seed: 3 }, S); LM.stele(g, X + S * 0.45, Y + S * 0.05, S * 0.6); },
    redmist(g, X, Y, S) { puff(g, X, Y - S * 0.2, S * 0.9, S * 0.35, VERM(0.3), VERM(0)); line(g, [[X - S * 0.5, Y], [X + S * 0.5, Y]], 0.8, VERM(0.6)); },
  };
  DRAW.lm = function (g, X, Y, m, z) { const S = clamp(m.s * z, 10, 34), f = LM[m.t] || LM.cairn; f(g, X, Y, S, rnd(m.seed)); };
})();
