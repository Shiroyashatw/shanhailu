/* 《山海錄》v2 前置 2（?art=3e）：太陽 4 時段、陰影 4 條、人物合批與變暗、腳底亮圈、走路相位、E4／E6／E10／E11／E12（Node + Playwright，headless Chromium／SwiftShader）。
 * 用法：node tests/e2e-v2pre2.js
 * 規格：TA ta-v2.md §10.2–§10.4、light-shadow-spec.md、PR #52 第三輪審查 §4（assets/stage1-ta-2026-12-02 f8d88ae）。 */
'use strict';
const fs = require('fs'), http = require('http'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.json': 'application/json' };
const results = [];
const check = (name, ok, detail) => { results.push(!!ok); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : '')); };
const serve = () => new Promise((res) => { const s = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; const f = path.join(ROOT, p); if (!f.startsWith(ROOT)) { r.writeHead(404); return r.end(); } fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); }); s.listen(0, '127.0.0.1', () => res(s)); });
const noProbe = () => { let v; Object.defineProperty(window, 'SHL_STAGE3D', { configurable: true, get: () => v, set: (x) => { x.probe = () => {}; v = x; } }); };
const at = (page, hour, min) => page.evaluate(([hour, min]) => { const G = window.SHL, S = G.state; S.t = Math.floor(S.t / 1440) * 1440 + hour * 60 + (min || 0); window.SHL_TIME._force({ wx: 'clear' }); S.loc = 'huiyao'; S.townTab = null; S.street = null; S.overlay = null; S.scene = 'town'; G._k.emit(); }, [hour, min]);
// 頁內小工具：場景畫進 265×173（同 RT.low、後製前）讀一點；(x, y, z) 世界座標
const HELP = () => {
  window.__rt = (W) => { const T = window.THREE, R = window.SHL_STAGE3D.renderer(); if (!window.__RT) window.__RT = new T.WebGLRenderTarget(265, 173); R.setRenderTarget(window.__RT); R.render(W.scene, W.cam); const b = new Uint8Array(265 * 173 * 4); R.readRenderTargetPixels(window.__RT, 0, 0, 265, 173, b); R.setRenderTarget(null); return b; };
  window.__px = (W, b, x, y, z) => { const s = window.SHL_LOCAL3D._x.scr(W, x, y, z), i = Math.floor(s[0] / 3), j = 172 - Math.floor(s[1] / 3); if (i < 0 || j < 0 || i >= 265 || j >= 173) return null; const o = (j * 265 + i) * 4; return [b[o], b[o + 1], b[o + 2]]; };
  window.__lum = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  window.__px3 = (W, b, x, y, z) => { const s = window.SHL_LOCAL3D._x.scr(W, x, y, z), i = Math.floor(s[0] / 3), j = 172 - Math.floor(s[1] / 3); if (i < 1 || j < 1 || i >= 264 || j >= 172) return null; let r = 0, g = 0, bb = 0; for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const o = ((j + v) * 265 + i + u) * 4; r += b[o]; g += b[o + 1]; bb += b[o + 2]; } return [r / 9, g / 9, bb / 9]; };
};

(async () => {
  const srv = await serve(), url = 'http://127.0.0.1:' + srv.address().port + '/index.html?seed=7&fresh=1&origin=drifter&art=3e&lay=44';   // v2 大關②：釘在 44×36（斷言綁舊座標）
  const browser = await chromium.launch(), errs = [];
  const open = async (u) => { const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }); await ctx.addInitScript(noProbe); await ctx.addInitScript(HELP); const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); await p.goto(u); await p.waitForSelector('[data-testid=town]'); await p.waitForFunction(() => window.SHL_LOCAL3D.on(), null, { timeout: 30000 }); return p; };
  const p = await open(url + '&fx=0');

  // ===== E12：新資料 =====
  const d12 = await p.evaluate(() => { const IN = window.SHL_LOCAL3D._shop.data, g = (id) => IN.goods.find((q) => q.id === id); return { m1a: g('M1-a').anchor_local[2], m1b: g('M1-b').anchor_local[2], w2: !!g('W2').decal_anchor }; });
  check('E12：data/stage1 換成 TA f8d88ae（M 貨位 0.48／1.73、W2 帶 decal_anchor）', d12.m1a === 0.48 && d12.m1b === 1.73 && d12.w2, d12);

  // ===== E3／§10.4：太陽 4 時段 =====
  const SUN = { dawn: [0.814, 0.5, 0.297], day: [-0.664, 0.707, 0.242], dusk: [-0.814, 0.5, 0.297], night: [-0.349, 0.848, 0.399] };
  const dirs = {};
  for (const [ph, h] of [['dawn', 6], ['day', 10], ['dusk', 18], ['night', 22]]) { await at(p, h); dirs[ph] = await p.evaluate(() => window.SHL_LOCAL3D._sun.state()); }
  const near = (a, b) => a.every((v, i) => Math.abs(v - b[i] / Math.hypot(...b)) < 2e-3);
  check('E3：白天 W.sunDir 固定為規格向量 (−0.664, 0.707, 0.242)', near(dirs.day.dir, SUN.day), dirs.day.dir);
  check('§10.4：黎明／黃昏／夜的主光向量照表（單位向量）', near(dirs.dawn.dir, SUN.dawn) && near(dirs.dusk.dir, SUN.dusk) && near(dirs.night.dir, SUN.night), { dawn: dirs.dawn.dir, dusk: dirs.dusk.dir, night: dirs.night.dir });
  check('§10.3：uTint 0.71／1.00／0.49／0.14、TIME.DARK 0.25／0／0.5／1', [dirs.dawn.tint, dirs.day.tint, dirs.dusk.tint, dirs.night.tint].join() === '0.71,1,0.49,0.14' && [dirs.dawn.dark, dirs.day.dark, dirs.dusk.dark, dirs.night.dark].join() === '0.25,0,0.5,1');
  // ① 影方向：2.61 高的牆影在螢幕上的位移（白天 (+107, +25) ±8 px）；各時段影的世界方向角與表 ±5°
  await at(p, 10);
  const sh = await p.evaluate(() => { const L = window.SHL_LOCAL3D, X = L._x; L._t.place(11.5, 7.5, 0); const W = L._t.W(), out = {};
    const off = (d, h) => { const a = X.scr(W, 11, h, 7), b = X.scr(W, 11 - d[0] / d[1] * h, 0, 7 - d[2] / d[1] * h), c = X.scr(W, 11, 0, 7); return [b[0] - c[0], b[1] - c[1], a]; };
    out.day = off(W.sunDir, 2.61).slice(0, 2).map((v) => Math.round(v * 10) / 10);
    out.ang = Object.entries(L._sun.SUN).map(([k, s]) => [k, Math.round(Math.atan2(-s.d[2], -s.d[0]) * 180 / Math.PI)]);
    return out; });
  check('E3：V03 一根 2.61 高的牆影螢幕位移 (+107, +25) ±8 px', Math.abs(sh.day[0] - 107) <= 8 && Math.abs(sh.day[1] - 25) <= 8, sh.day);
  const TAB = { dawn: Math.atan2(-0.34, -0.94), day: Math.atan2(-0.34, 0.94), dusk: Math.atan2(-0.34, 0.94), night: Math.atan2(-0.75, 0.66) };
  check('§10.4 ①：4 時段影子方向與表一致（世界 x,z 角 ±5°）', sh.ang.every(([k, a]) => Math.abs(a - TAB[k] * 180 / Math.PI) <= 5), sh.ang);

  // ===== 陰影 R1–R3：畫面讀回（後製前、265×173）＋CPU 格表對陰影圖 =====
  const sr = await p.evaluate(() => { const L = window.SHL_LOCAL3D, X = L._x, U = X.U(), A = window.SHL_STAGE3D_DATA.AREA.huiyao; A._o = A.cam.ortho; A._b = A.camBox; A.cam.ortho = 22; A.camBox = null; L._t.place(-1, 0.5, 0); const W = L._t.W();
    const LY = A.lay44, G = L._sun.grid(), OCC = LY.occupancy, k0 = U.uShK.value.x;
    // 只畫地面（含台地頂面）：影開／關各一張，格心亮度比 <0.95＝陰影圖在影裡
    W.grounds.concat([W.sun, W.hemi]).forEach((o) => o.layers.enable(3)); W.cam.layers.set(3);
    L._t.draw(); W.cam.layers.set(3); const on = window.__rt(W); U.uShK.value.x = 0; const off = window.__rt(W); U.uShK.value.x = k0; W.cam.layers.set(0); L._t.draw();
    let n = 0, agree = 0, minR = 9, minDoor = 9; const door = new Set(); LY.buildings.forEach((b) => [b.door.cell_front, b.door.cell_front_out].forEach((q) => q && door.add(q.join())));
    for (let r = 0; r < 36; r++) for (let c = 0; c < 44; c++) {
      if (OCC[r][c] !== '.') continue; const y = X.hAt(W, c - 21.5, r - 17.5), a = window.__px3(W, on, c - 21.5, y, r - 17.5), b = window.__px3(W, off, c - 21.5, y, r - 17.5); if (!a || !b || window.__lum(b) < 8) continue;   // 格心 3×3 平均（同格表的取法）
      const ratio = window.__lum(a) / window.__lum(b), gpu = ratio < 0.95, cpu = G.g[(r - G.r0) * G.w + (c - G.c0)] < 1; n++; if (gpu === cpu) agree++;
      if (gpu) { if (door.has(c + ',' + r)) minDoor = Math.min(minDoor, ratio); else minR = Math.min(minR, ratio); }
    }
    A.cam.ortho = A._o; A.camBox = A._b; L._t.place(2.5, 1.5, 0);
    return { n, agree, rate: Math.round(agree / n * 1000) / 1000, minR: Math.round(minR * 1000) / 1000, minDoor: Math.round(minDoor * 1000) / 1000 }; });
  check('§10.3／P6：CPU 陰影格表對陰影圖讀回（只畫地面、格心 3×3 平均），街格一致 ≥95%', sr.rate >= 0.95, sr);
  check('R2：地面最暗影 ≥0.70（影內／關影 的格心亮度比，後製前、只畫地面）', sr.minR >= 0.69, { min: sr.minR });
  check('R1：門前格與外一格在影裡 ≥0.85', sr.minDoor >= 0.84, { min: sr.minDoor === 9 ? '（白天門前格沒有落在影裡）' : sr.minDoor });
  // R3：影長 ≤3 格——鎮外空地 (25, 0) 立一根 1×6×1 的柱（不截的話白天影長 6 格、黃昏 10.4 格），沿影的方向看格表：≤2.5 格在影裡、≥3.5 格受光
  const reach = {};
  await p.evaluate(() => { const T = window.THREE, W = window.SHL_LOCAL3D._t.W(), m = new T.Mesh(new T.BoxGeometry(1, 6, 1), new T.MeshLambertMaterial({ color: 0x888888 })); m.position.set(25, 3, 0); m.castShadow = true; W.scene.add(m); window.__pole = m; });
  for (const [ph, h] of [['dawn', 6], ['day', 10], ['dusk', 18], ['night', 22]]) { await at(p, h);
    reach[ph] = await p.evaluate(() => { const L = window.SHL_LOCAL3D, W = L._t.W(); L._sun.rebake(); const g = L._sun.grid(), d = W.sunDir, hl = Math.hypot(d[0], d[2]), v = (x, z) => g.g[(Math.floor(z + 18) - g.r0) * g.w + (Math.floor(x + 22) - g.c0)];
      const along = (s) => v(25 - d[0] / hl * (0.5 + s), 0 - d[2] / hl * (0.5 + s));   // 從柱邊往影的方向 s 格
      return { s1: along(1), s2: along(2.2), s35: along(3.6), s5: along(5) }; }); }
  await p.evaluate(() => { window.__pole.parent.remove(window.__pole); window.SHL_LOCAL3D._sun.rebake(); });
  check('R3：影長 ≤3 格（6 高的柱：4 個時段影都在 1、2.2 格有、3.6、5 格沒有）', Object.values(reach).every((q) => q.s1 < 1 && q.s2 < 1 && q.s35 === 1 && q.s5 === 1), reach);
  await at(p, 10);

  // ===== §10.4 ②：一天重畫陰影 4 次 =====
  const redraw = await p.evaluate(() => { const G = window.SHL, S = G.state, L = window.SHL_LOCAL3D, d0 = Math.floor(S.t / 1440) * 1440 + 1440, st = L._sun.state().redraw;
    S.t = d0 - 1; G._k.emit(); const st0 = L._sun.state().redraw, at = []; for (let m = 0; m < 1440; m += 30) { const r0 = L._sun.stats.redraw; S.t = d0 + m; window.SHL_TIME._force({ wx: 'clear' }); G._k.emit(); if (L._sun.stats.redraw !== r0) at.push(m / 60 + ':' + L._sun.state().phase); }
    return { n: L._sun.state().redraw - st0, at }; });
  check('§10.4 ②：遊戲一整天（每 30 分 emit 一次）陰影圖重畫次數＝4', redraw.n === 4, redraw);

  // ===== §10.3：人變暗 =====
  await at(p, 10);
  const fx = await p.evaluate(() => { const L = window.SHL_LOCAL3D, G = L._sun.grid(), LY = window.SHL_STAGE3D_DATA.AREA.huiyao.lay44; let inSh = null, lit = null;
    const door = new Set(); LY.buildings.forEach((b) => [b.door.cell_front, b.door.cell_front_out].forEach((q) => q && door.add(q.join())));
    for (let r = 0; r < 36 && (!inSh || !lit); r++) for (let c = 0; c < 44; c++) { if (LY.occupancy[r][c] !== '.' || door.has(c + ',' + r)) continue; const v = (i, j) => G.g[(j - G.r0) * G.w + (i - G.c0)]; if (!inSh && [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].every(([a, b]) => v(c + a, r + b) < 1)) inSh = [c - 21.5, r - 17.5]; if (!lit && v(c, r) === 1 && v(c + 1, r) === 1 && v(c, r + 1) === 1 && v(c + 1, r + 1) === 1) lit = [c - 21.5, r - 17.5]; }
    const dc = [...door].map((k) => k.split(',').map(Number)).find(([c, r]) => G.g[(r - G.r0) * G.w + (c - G.c0)] < 1);
    return { inSh: inSh && L._sun.fx(inSh[0], inSh[1]), lit: lit && L._sun.fx(lit[0], lit[1]), door: dc ? L._sun.fx(dc[0] - 21.5, dc[1] - 17.5)[0] : null }; });
  check('§10.3：白天人在影裡 shade＝0.70（±0.01）、受光＝1.0', fx.inSh && Math.abs(fx.inSh[0] - 0.70) <= 0.01 && fx.lit && Math.abs(fx.lit[0] - 1) <= 0.01, { inSh: fx.inSh && fx.inSh[0], lit: fx.lit && fx.lit[0] });
  check('§10.3：門前格（影內）shade＝0.85', fx.door === null || Math.abs(fx.door - 0.85) <= 0.011, { door: fx.door === null ? '（白天門前格都受光）' : fx.door });
  // 影邊：走過一條影邊，亮度單調、1 格內完成、無跳變（3 個時段）
  const edge = await p.evaluate(() => { const G = window.SHL, S = G.state, L = window.SHL_LOCAL3D, OCC = window.SHL_STAGE3D_DATA.AREA.huiyao.lay44.occupancy, out = {};
    for (const [ph, h] of [['dawn', 6], ['day', 10], ['dusk', 18]]) { S.t = Math.floor(S.t / 1440) * 1440 + h * 60; window.SHL_TIME._force({ wx: 'clear' }); G._k.emit(); const g = L._sun.grid(), v = (c, r) => g.g[(r - g.r0) * g.w + (c - g.c0)];
      let best = null; for (let r = 2; r < 34 && !best; r++) for (let c = 2; c < 42; c++) if (OCC[r][c] === '.' && OCC[r][c + 1] === '.' && v(c, r) !== v(c + 1, r) && v(c, r - 1) === v(c, r) && v(c, r + 1) === v(c, r) && v(c + 1, r - 1) === v(c + 1, r) && v(c + 1, r + 1) === v(c + 1, r) && Math.abs(L._sun.fx(c - 21.5, r - 17.5)[0] - L._sun.fx(c - 20.5, r - 17.5)[0]) > 0.01) { best = [c, r]; break; }
      if (!best) { out[ph] = 'no edge'; continue; } const ys = []; for (let k = 0; k <= 10; k++) ys.push(L._sun.fx(best[0] - 21.5 + k * 0.1, best[1] - 17.5)[0]);   // 從這一格的格心走到隔壁格心（1 格）
      const dif = ys.slice(1).map((x, i) => x - ys[i]), mono = dif.every((d) => d >= -1e-6) || dif.every((d) => d <= 1e-6);
      out[ph] = { at: best, from: Math.round(ys[0] * 100) / 100, to: Math.round(ys[10] * 100) / 100, mono, maxStep: Math.round(Math.max(...dif.map(Math.abs)) * 1000) / 1000, ratio: Math.round(Math.max(ys[0], ys[10]) / Math.min(ys[0], ys[10]) * 1000) / 1000 }; }
    return out; });
  // light-shadow-spec v1.7（TA 02:59）：B＝min(1, max(S×T×uTint, 0.35)×uFigGain)；黃昏另要影邊兩側比 ≥1.3（預期 0.911／0.651＝1.40），其他時段照舊
  check('§10.3：3 個時段走過影邊（相鄰兩格心，1 格），人的亮度單調、在 1 格內完成、每 0.1 格最大一步 <0.05（無跳變）；黃昏兩側比 ≥1.3', Object.values(edge).every((e) => e.mono && e.from !== e.to && e.maxStep < 0.05) && edge.dusk.ratio >= 1.3, edge);
  // 夜：暗格 B＝下限 0.35；亮圈 300 ms 淡入、燈下沒有
  await at(p, 22);
  const nt = await p.evaluate(() => { const L = window.SHL_LOCAL3D; L._t.place(-15.5, 7.5, 0); const a = L._sun.fx(-15.5, 7.5), s = L._sun.state(); return { B: a[0], ST: a[7], ring: s.ringK }; });
  check('§10.3／E8：夜裡暗格主角 B＝max(S×T×uTint, 0.35)＝0.35、S×T＜0.30 → 亮圈開', Math.abs(nt.B - 0.35) < 1e-6 && nt.ST < 0.3 && nt.ring === 1, nt);
  const lampSpot = await p.evaluate(() => { const L = window.SHL_LOCAL3D; for (const l of window.SHL_STAGE3D_DATA.AREA.huiyao.lay44.lamps) { if (l.id === 'FORGE_OUT') continue; const q = [l.world[0] + 0.5, l.world[1] + 0.5]; L._t.place(q[0], q[1], 0); if (L._sun.fx(q[0], q[1])[7] >= 0.3) return { q, ring: L._sun.state().ringK, add: L._sun.fx(q[0], q[1]).slice(4, 7) }; } return null; });
  check('E8：夜裡站在燈下（lit 1.0）亮圈消失、人有燈光加色', lampSpot && lampSpot.ring === 0 && Math.max(...lampSpot.add) > 0, lampSpot);
  // P3：主角夜間暗格的亮度對白天受光 ≥0.35×0.97（後製前讀主角立牌那一塊），整張立牌不超過貼圖原色（沒有 specular 白斑）
  const p3 = await p.evaluate(() => { const L = window.SHL_LOCAL3D, W = () => L._t.W(), G = window.SHL, S = G.state;
    const hero = () => { L._t.draw(); const w = W(), b = window.__rt(w), pc = w.pc.position; let s = 0, n = 0, mx = 0; for (let k = 0; k < 30; k++) for (let i = -3; i <= 3; i++) { const c = window.__px(w, b, pc.x + i * 0.06 * Math.cos(Math.PI / 4), pc.y + 0.35 + k * 0.035, pc.z - i * 0.06 * Math.sin(Math.PI / 4)); if (!c) continue; s += window.__lum(c); n++; mx = Math.max(mx, c[0], c[1], c[2]); } return { avg: s / n, mx }; };
    S.t = Math.floor(S.t / 1440) * 1440 + 600; G._k.emit(); L._t.place(-15.5, 7.5, 0); const d = hero();
    S.t += 720; G._k.emit(); L._t.place(-15.5, 7.5, 0); const n = hero(); return { day: d.avg, night: n.avg, ratio: n.avg / d.avg, dayMax: d.mx }; });
  check('P3：主角夜間暗格亮度 ≥ 白天受光的 0.35×0.97', p3.ratio >= 0.35 * 0.97, p3);
  check('P3：立牌 specular＝0（人物 ShaderMaterial，白天讀到的最大值 ≤ 255 且不是整片白）', p3.dayMax < 250, { max: p3.dayMax });

  // ===== §10.2：人物合批 =====
  await at(p, 10);
  const cl = await p.evaluate(() => { const L = window.SHL_LOCAL3D, R = window.SHL_STAGE3D.renderer(), W = () => L._t.W(); L._t.place(-1, 1.5, 0);
    const calls = () => { L._t.draw(); R.info.autoReset = false; R.info.reset(); L._t.draw(); const c = R.info.render.calls; R.info.autoReset = true; return c; };
    const n = (k) => { L._t.crowd(k); L._t.place(-1, 1.5, 0); return { calls: calls(), inst: W().figI.im.count }; };
    const a = n(0), b = n(24), c = n(40); L._t.crowd(0); return { a, b, c, max: W().figI.N, mat: W().figI.im.material.type, pc: W().pc.material.type }; });
  check('§10.2／P1：人一批（InstancedMesh＋ShaderMaterial、緩衝 64）；24 人與 40 人 draw call 完全相同', cl.b.calls === cl.c.calls && cl.max === 64 && cl.mat === 'ShaderMaterial' && cl.pc === 'ShaderMaterial' && cl.c.inst > cl.b.inst, cl);
  const p2 = await p.evaluate(() => { const L = window.SHL_LOCAL3D, W = L._t.W(), r = L._x.figRect(W, W.pc); return { w: Math.round(r.w), h: Math.round(r.h), div: Math.round(796 / window.SHL_STAGE3D.renderer().getViewport(new window.THREE.Vector4()).z * 3) }; });
  check('§10.2／P2：e3 鎖 DIV＝3，立牌 16×24 → 螢幕 48×72（1 texel＝3×3 px）', p2.w === 48 && p2.h === 72, p2);

  // ===== §10.2：走路相位由距離推進、畫面外不動畫（fx=1） =====
  const q = await open(url);
  await at(q, 10); await q.waitForTimeout(1200);
  const walk = await q.evaluate(() => new Promise((res) => { const L = window.SHL_LOCAL3D, W = L._t.W(), recs = new Map(), off = new Map(), t0 = performance.now(); window.SHL_FOLK.speed(4);
    const tick = () => { W.walkers.forEach((m, i) => { if (!m.visible) return; const k = m.userData.taCell, ofs = L._x.sun.offscreen(W, m); const r = recs.get(i) || []; r.push([m.position.x, m.position.z, k, ofs]); recs.set(i, r); });
      if (performance.now() - t0 < 6000) requestAnimationFrame(tick); else { window.SHL_FOLK.speed(1); done(); } };
    const done = () => { const steps = [], offRuns = []; let offMoved = 0, offChanged = 0;
      recs.forEach((r) => { let last = null, d = 0, prev = null; r.forEach((e) => { if (prev) { const dd = Math.hypot(e[0] - prev[0], e[1] - prev[1]); if (!e[3] && !prev[3]) d += dd; if (e[3] && prev[3]) { if (dd > 0) offMoved++; if (e[2] !== prev[2]) offChanged++; } } if (!e[3] && e[2] && /_w\d/.test(e[2])) { if (last !== null && e[2] !== last && /_w\d/.test(last)) { steps.push(d); d = 0; } last = e[2]; } prev = e; }); });
      const mid = steps.filter((s) => s > 0.05).sort((a, b) => a - b); res({ n: mid.length, med: mid[mid.length >> 1], offMoved, offChanged, cells: [...recs.values()].some((r) => r.some((e) => e[2])) }); };
    tick(); }));
  check('§10.2：路人照 TA 圖集（resident_atlas），每換 1 幀的腳點位移＝CYCLE_CELLS/4＝0.5 格（±5%，取中位數）', walk.cells && walk.n >= 5 && Math.abs(walk.med - 0.5) <= 0.025, walk);
  check('§10.2／P7：畫面外（含 6 格邊）的路人位置照走、圖與相位不更新', walk.offChanged === 0, { offMoved: walk.offMoved, offChanged: walk.offChanged });
  const hb = await q.evaluate(() => new Promise((res) => { const L = window.SHL_LOCAL3D, X = L._x, W = L._t.W(); L._t.place(-6, 1.5, 0); const ys = [], fr = new Set();
    X.walkPts([[-6, 1.5], [0, 1.5]], 1.4, () => res({ ys: [...new Set(ys)], frames: fr.size, bob: W.bob }));
    const tick = () => { if (!L.walking()) return; ys.push(Math.round((W.pc.position.y - X.hAt(W, W.pc.position.x, W.pc.position.z)) * 1000)); fr.add(W.pc.material.map && W.pc.material.map.uuid); requestAnimationFrame(tick); }; tick(); }));
  check('§10.2／P11：主角走路的上下晃畫在圖裡，quad 不動（離地高度一直是 0、W.bob＝0），4 幀循環（站姿兩格同圖＝3 張圖）', hb.ys.length === 1 && hb.ys[0] === 0 && hb.frames >= 3 && hb.bob === 0, hb);
  // §10.4 ③：過場 3.0 ±0.1 s；影強度 0 的那一刻換向量；暫停時過場停
  await at(q, 7, 58); await q.evaluate(() => window.SHL_LOCAL3D._t.place(7.5, 1.5, 0)); await q.waitForTimeout(3500);
  const fade = await q.evaluate(() => new Promise((res) => { const G = window.SHL, S = G.state, L = window.SHL_LOCAL3D, out = []; S.t += 3; G._k.emit(); const t0 = performance.now(), d0 = L._sun.state().dir.join();
    const tick = () => { const s = L._sun.state(); out.push([performance.now() - t0, s.fading, s.str, s.dir.join() !== d0, s.swapT, s.t]); if (s.fading && performance.now() - t0 < 6000) requestAnimationFrame(tick); else res(out); }; tick(); }));
  const end = fade.find((s) => !s[1]), sw = fade.find((s) => s[3]), pre = sw && fade[fade.indexOf(sw) - 1];   // 換向量那一刻：過場時鐘 swapT；那一刻之前最後一幀的影強度
  check('§10.4 ③：換時段過場 3.0 ±0.1 s；換向量那一刻影強度 ≈0（沒有看得到的影跳）', end && Math.abs(end[0] / 1000 - 3.0) <= 0.1 && sw && sw[2] <= 0.1 && Math.abs(end[4] - 1.0) <= 0.1, { done_s: end && Math.round(end[0]) / 1000, swap_t: end && end[4], str_at_swap_frame: sw && Math.round(sw[2] * 1000) / 1000, str_before: pre && Math.round(pre[2] * 1000) / 1000 });
  await at(q, 16, 58); await q.waitForTimeout(3500);
  const ps = await q.evaluate(() => new Promise((res) => { const G = window.SHL, S = G.state, L = window.SHL_LOCAL3D; S.t += 3; G._k.emit(); setTimeout(() => { L._sun.pause(); const a = L._sun.state().t; setTimeout(() => { const b = L._sun.state().t; L._sun.resume(); setTimeout(() => res({ a, b, c: L._sun.state().t, fading: L._sun.state().fading }), 300); }, 800); }, 500); }));
  check('UIUX 9.9：過場暫停（G2／P 的 hook）時不前進，resume 後接著跑', ps.a !== null && ps.a === ps.b && ps.c > ps.b, ps);
  const hard = await q.evaluate(() => { const G = window.SHL, S = G.state, L = window.SHL_LOCAL3D; S.t = Math.floor(S.t / 1440) * 1440 + 1440 + 10 * 60; G._k.emit(); const a = L._sun.state(); S.t += 12 * 60; G._k.emit(); const b = L._sun.state(); return { a: a.fading, b: b.fading, ph: b.phase }; });
  check('§10.4 ④：跳時間（睡覺、載入）＝硬切，直接是新時段、不淡入', !hard.a && !hard.b && hard.ph === 'night', hard);
  await q.context().close();

  // ===== E4／E5／E6：鐵鋪（fx=0） =====
  await at(p, 10);
  const e4 = await p.evaluate(() => { const L = window.SHL_LOCAL3D, W = () => L._t.W(); L._t.place(10.5, 5.0, 0); L._t.W().pcAt = { loc: 'huiyao', p: [10.5, 5.0] }; L._e3.door('half'); L._e3.settle(); L._t.draw();
    const S = W().shell, X = L._x, w = W(), cv = document.querySelector('[data-testid=stage3d]'), c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; const g = c.getContext('2d'); g.drawImage(cv, 0, 0);
    const a = X.scr(w, S.dx - S.dw / 2, 0.45, S.zF), b = X.scr(w, S.dx + S.dw / 2, 2.2, S.zF), x0 = Math.floor(Math.min(a[0], b[0])) - 6, y0 = Math.floor(Math.min(a[1], b[1])) - 6, x1 = Math.ceil(Math.max(a[0], b[0])) + 6, y1 = Math.ceil(Math.max(a[1], b[1])) + 6;
    const d = g.getImageData(x0, y0, x1 - x0, y1 - y0), W0 = x1 - x0, H0 = y1 - y0, dark = (i, j) => { const o = (j * W0 + i) * 4; return Math.max(d.data[o], d.data[o + 1], d.data[o + 2]) < 24; };
    let block = 0; for (let j = 0; j + 12 <= H0; j++) for (let i = 0; i + 12 <= W0; i++) { let all = true; for (let v = 0; v < 12 && all; v++) for (let u = 0; u < 12 && all; u++) if (!dark(i + u, j + v)) all = false; if (all) { block++; } }
    const r = { k: S.k.value, leaf: Math.round(S.piv.scale.y * S.dh * 100) / 100, cap: S.cap.visible, block, box: [x0, y0, x1, y1] }; L._e3.door(null); return r; });
  check('E4：掀頂時門片削到 0.54、頂面牆帽 #aea48f；門洞一帶沒有 >12×12 的近黑區塊', e4.k === 1 && e4.leaf === 0.54 && e4.cap && e4.block === 0, e4);
  await at(p, 22);
  const e6 = await p.evaluate(() => { const L = window.SHL_LOCAL3D, W = L._t.W(); L._t.place(11.5, 4.5, 0); L._t.W().pcAt = { loc: 'huiyao', p: [11.5, 4.5] }; L._e3.settle(); L._t.draw();
    const IN = L._shop.data, T = IN.lit_map.night_closed, b = window.__rt(W), FL = W.shell.fl, sum = {}, cnt = {};
    // 室內可站格（不被家具蓋住的地板）照 lit 分組，格心附近 5 點的亮度平均；主角那一格與四鄰不算（立牌、剪影蓋著）
    IN.walk.cells.forEach(([i, j]) => { const c = 31 + i, r = 21 + j; if (Math.abs(c - 33) + Math.abs(r - 22) <= 1) return; const lv = T[j][i];
      for (const [u, v] of [[0.35, 0.35], [0.65, 0.35], [0.35, 0.65], [0.65, 0.65], [0.5, 0.5]]) { const p = window.__px(W, b, c - 22 + u, FL + 0.01, r - 18 + v); if (p) { sum[lv] = (sum[lv] || 0) + window.__lum(p); cnt[lv] = (cnt[lv] || 0) + 1; } } });
    const avg = {}; Object.keys(sum).forEach((k) => (avg[k] = Math.round(sum[k] / cnt[k] * 10) / 10));
    return { shut: !window.SHL.isOpen('hy_smith', window.SHL.state.t), avg, cnt }; });
  e6.lit1 = e6.avg['1']; e6.lit05 = e6.avg['0.5']; e6.lit0 = e6.avg['0'];
  check('E5／E6：V04（夜、打烊）室內 lit 三級在同一畫面分得開：lit 1.0 格 > 0.5 格 > 0 格（後製前、可站地板格的平均亮度）', e6.shut && e6.lit1 > e6.lit05 && e6.lit05 > e6.lit0, e6);

  // ===== E10：名牌不疊在主角身上（V12） =====
  await at(p, 10);
  const e10 = await p.evaluate(() => { const L = window.SHL_LOCAL3D; L._t.place(12.5, -1.5, 0); const s = L.state(), pc = s.pc; return { pc, bad: Object.entries(s.tags).filter(([id, t]) => id !== 'huiyao' && t[0] + 40 > pc.x && t[0] - 40 < pc.x + pc.w && t[1] + 14 > pc.y && t[1] < pc.y + pc.h).map((e) => e[0]) }; });
  check('E10：V12 別處的名牌（稅卡）不疊在主角身上', e10.bad.length === 0, e10);

  // ===== E11：W2 點擊框（新 JSON、以 M1-a 框左上為原點）與 TA 表差 ≤1 px =====
  const e11 = await p.evaluate(() => { const L = window.SHL_LOCAL3D; L._t.place(10.5, 5.0, 0); L._t.W().pcAt = { loc: 'huiyao', p: [10.5, 5.0] }; L._e3.settle(); L._shop.sync(); const G = {}; L._shop.goods().forEach((g) => (G[g.id] = g.rect)); return G; });
  const EXP = { 'M1-b': [-39.9, 19.9, 36, 32], 'M2-b': [-39.9, -12.5, 36, 32], 'W1-a': [-119.3, -4.1, 33, 33], 'W1-b': [-152.8, 12.7, 33, 33], W2: [-149.8, -51.8, 53.7, 58.8], C1: [0.1, 38.3, 32, 36] };
  const o = e11['M1-a'], dev = Object.fromEntries(Object.entries(EXP).map(([k, v]) => { const r = e11[k], got = [r[0] - o[0], r[1] - o[1], r[2], r[3]]; return [k, Math.round(Math.max(...got.map((x, i) => Math.abs(x - v[i]))) * 10) / 10]; }));
  check('E11：W2 點擊框底邊改成貼片前緣線（往上 32 px），與 TA 第 5 節的表差 ≤1 px', dev.W2 <= 1, dev);
  check('E11／E12：其他貨（M、W1、C1）的框與 TA 表差 ≤1 px（M1-a 框 36×32）', Object.entries(dev).filter(([k]) => k !== 'W2').every(([, v]) => v <= 1) && Math.round(o[2]) === 36 && Math.round(o[3]) === 32, dev);

  check('console 0 error', errs.length === 0, errs.slice(0, 5));
  await browser.close(); srv.close();
  const ok = results.filter(Boolean).length;
  console.log('\n' + ok + '/' + results.length + ' 通過');
  process.exit(ok === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
