/* 《山海錄》v2 大關② 第三輪（PR #58；TA ta.md §11.10、light-shadow-spec v1.6）：uFigGain、V10b 的 vFx.x、亮圈後製前色參數、P6 著色空間量法。
 * 第四輪（TA 02:59、light-shadow-spec v1.7、stage1-params v1.2）：B＝min(1, max(S×T×uTint, 0.35)×uFigGain)；CFG 的 uFigGain／亮圈 k／#e6b045 從 params 讀。
 * 用法：node tests/e2e-v2move3.js   （Node + Playwright，headless Chromium／SwiftShader，1280×720、?art=3e）
 * 3e 關閉與 main 逐像素一致由 tests/e2e-stage0cam.js 的 switch-off 比對負責。 */
'use strict';
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const { serve } = require('./lib-serve');
const ROOT = path.resolve(__dirname, '..');
const results = [];
const check = (name, ok, detail) => { results.push(!!ok); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : '')); };
const noProbe = () => { let v; Object.defineProperty(window, 'SHL_STAGE3D', { configurable: true, get: () => v, set: (x) => { x.probe = () => {}; v = x; } }); };
const near = (a, b, e) => Math.abs(a - b) <= (e || 1e-3);

(async () => {
  const srv = await serve(), base = 'http://127.0.0.1:' + srv.address().port + '/index.html?seed=7&fresh=1&origin=drifter&art=3e';
  const browser = await chromium.launch(), errs = [];
  const open = async (q) => { const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }); await ctx.addInitScript(noProbe); const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(String(e)));
    await p.goto(base + (q || '')); await p.waitForSelector('[data-testid=town]'); await p.waitForFunction(() => window.SHL_LOCAL3D.on() && window.SHL_LOCAL3D._sun, null, { timeout: 30000 }); return p; };
  const at = async (p, h) => { await p.evaluate((h) => { const S = window.SHL.state; S.t = Math.floor(S.t / 1440) * 1440 + h * 60; window.SHL_TIME._force({ wx: 'clear' }); window.SHL._k.emit(); }, h); await p.waitForTimeout(400); };

  // ---- 參數（具名常數）＋原始碼裡不再有 #edcd95 ----
  const p = await open('&fx=0');
  const C = await p.evaluate(() => { const c = window.SHL_LOCAL3D._sun.CFG; return { g: c.FIG_GAIN, w: c.TINTC_WARM, ring: c.RING.color, fin: c.RING.final, floor: c.FLOOR, k: c.RING.k }; });
  check('uFigGain 參數：黃昏 1.86、黎明／白天／夜 1.00', C.g && C.g.dusk === 1.86 && C.g.dawn === 1 && C.g.day === 1 && C.g.night === 1, C.g);
  check('TINTC_WARM 黃昏維持 0.40', C.w.dusk === 0.4, C.w);
  check('亮圈後製前色（實作參數）＝#e6b045、最終色 #b9ac95', C.ring === 0xe6b045 && C.fin === 0xb9ac95, '#' + C.ring.toString(16));
  // ---- params：data/stage1/stage1-params.json＝TA 1.2.5（layout80c，17c1023）逐位元；CFG 的 uFigGain／k／後製前色從 params 讀，原始碼不另寫一份 ----
  // layout80c 改：原本比對 9232eed 的 v1.2；1.2.5 只新增鍵（decor_unlit、plank_dark…），遊戲讀的鍵跟 v1.2 一樣——兩件都驗
  const PJ = fs.readFileSync(path.join(ROOT, 'data/stage1/stage1-params.json')), FL = JSON.parse(PJ).figure_light_v2, sh = (c) => { try { return require('child_process').execSync('git show ' + c, { cwd: ROOT, maxBuffer: 1 << 24 }); } catch (e) { return null; } };
  // tafix 改：釘從 1.2.5（17c1023）改到 1.2.6（37e6c3e）；1.2.6 只新增 performance.shader_programs*、改 decor_unlit.table_top_slot 文字（遊戲不讀）
  const TA125 = sh('37e6c3e8ea51a6166563673c4428b07bf44846e2:tools/stage1/tafix/stage1-params-v1.2.6.json'), TA12 = sh('9232eed7b4cb4a60911f6f65b287a9d76bb72eb4:tools/stage1/params/stage1-params-v1.2.json');
  check('data/stage1/stage1-params.json 與 TA stage1-params-v1.2.6.json（37e6c3e）逐位元相同', TA125 && Buffer.compare(TA125, PJ) === 0, TA125 ? PJ.length + ' bytes' : '讀不到 37e6c3e（先 git fetch origin assets/stage1-ta-2026-12-02）');
  { const a = TA12 && JSON.parse(TA12), b = JSON.parse(PJ), J = JSON.stringify, ms = (o) => J(Object.fromEntries(Object.entries(o.material_slots).filter(([k]) => k !== 'plank_dark')));
    check('遊戲讀的 params 鍵跟 TA v1.2（9232eed）相同：uFigGain、night_ring、shadow_rules.R4_east_door、material_slots（plank_dark 是新槽）', a && J(a.figure_light_v2.uFigGain) === J(FL.uFigGain) && J(a.figure_light_v2.night_ring) === J(FL.night_ring) && J(a.shadow_rules.R4_east_door) === J(b.shadow_rules.R4_east_door) && ms(a) === ms(b)); }
  check('CFG 從 params 讀：FIG_GAIN＝figure_light_v2.uFigGain、RING.k＝night_ring.k、RING.color＝night_ring.color_prepost', ['dawn', 'day', 'dusk', 'night'].every((k) => C.g[k] === FL.uFigGain[k]) && C.k === FL.night_ring.k && '#' + C.ring.toString(16).padStart(6, '0') === FL.night_ring.color_prepost.toLowerCase(), { g: C.g, k: C.k, ring: '#' + C.ring.toString(16) });
  const SRC = fs.readFileSync(path.join(ROOT, 'js/stage3d_e3_sun.js'), 'utf8');
  check('js/stage3d_e3_sun.js 沒有另寫 uFigGain 1.86、k 0.30、0xe6b045', !/1\.86/.test(SRC.replace(/\/\/.*|\/\*[\s\S]*?\*\//g, '')) && !/e6b045/i.test(SRC) && !/k: 0\.3/.test(SRC), '');
  const scan = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? scan(path.join(d, e.name)) : /\.(js|json|html)$/.test(e.name) ? [path.join(d, e.name)] : []));
  const bad = scan(path.join(ROOT, 'js')).concat(scan(path.join(ROOT, 'data')), [path.join(ROOT, 'index.html')]).filter((f) => /edcd95/i.test(fs.readFileSync(f, 'utf8').replace(/"color_prepost_note": "[^"]*#edcd95 作廢"/g, '')));   // 第四輪：TA params v1.2 自己在 color_prepost_note 寫「#edcd95 作廢」（逐位元複本不能改），只略過這一句
  check('程式與 params 裡沒有 #edcd95（已作廢）', bad.length === 0, bad.map((f) => path.relative(ROOT, f)));

  // ---- 黃昏：V10b (−0.5,1.5)（S＝1，但 T＜1：S×T×0.49＜0.35）＝暗格 0.35×1.86；(−0.5,3.5) 亮燈格 S×T＝1＝亮格 0.49×1.86 ----
  await at(p, 18);
  const D = await p.evaluate(() => { const L = window.SHL_LOCAL3D, X = L._x, W = L._t.W(), G = L._sun.grid(), [OX, OZ] = window.SHL_STAGE3D_DATA.AREA.huiyao.gO, S = (x, z) => G.g[(Math.floor(z + OZ) - G.r0) * G.w + Math.floor(x + OX) - G.c0];
    const one = (x, z) => { L._t.place(x, z, 0); L._t.draw(); return { S: S(x, z), fx: Array.from(X.sun.shadeOf(W, x, z)), vfx: W.pc.material.uniforms.uFx.value.x, alpha: W.pc.material.uniforms.uFx.value.y }; };
    return { st: L._sun.state(), dark: one(-0.5, 1.5), lit: one(-0.5, 3.5) }; });
  check('黃昏 uFigGain＝1.86', near(D.st.figGain, 1.86), D.st.figGain);
  check('V10b 暗格：S＝1、alpha＝1、S×T＜1（暗格）', D.dark.S === 1 && D.dark.alpha === 1 && D.dark.fx[7] < 0.99, D.dark);
  check('V10b 暗格 vFx.x＝0.35×1.86（0.651）', near(D.dark.vfx, 0.651), D.dark.vfx);
  check('亮格 (−0.5,3.5)：S×T＝1、vFx.x＝0.49×1.86（0.911）', near(D.lit.fx[7], 1) && near(D.lit.vfx, 0.9114), D.lit);
  check('黃昏亮格÷暗格 ≥1.3（預期 1.40）', D.lit.vfx / D.dark.vfx >= 1.3, D.lit.vfx / D.dark.vfx);
  const M = await p.evaluate(() => { const L = window.SHL_LOCAL3D, W = L._t.W(), g = W.figGain; W.figGain = 5; const b = L._x.sun.shadeOf(W, -0.5, 3.5)[0]; W.figGain = g; return b; });
  check('B 上限 1（min(1, …)）：uFigGain 5 時亮格 B＝1', M === 1, M);

  // ---- 其他時段 uFigGain＝1.00；夜裡地板仍 0.35 ----
  for (const [h, n] of [[6, '黎明'], [10, '白天'], [22, '夜']]) { await at(p, h); const s = await p.evaluate(() => { const L = window.SHL_LOCAL3D, W = L._t.W(), st = L._sun.state(); return { st, b: [[-0.5, 1.5], [-0.5, 3.5], [-20.5, -11]].map(([x, z]) => { const f = L._x.sun.shadeOf(W, x, z); return [f[0], Math.max(f[7] * st.tint, 0.35)]; }) }; });
    check(n + ' uFigGain＝1.00、B＝max(S×T×uTint, 0.35)（不變）', near(s.st.figGain, 1) && s.b.every((q) => near(q[0], q[1], 1e-6)), s.b); }
  const N = await p.evaluate(() => { const L = window.SHL_LOCAL3D, W = L._t.W(); L._t.place(-20.5, -11, 0); L._t.draw(); return { fx: Array.from(L._x.sun.shadeOf(W, -20.5, -11)), vfx: W.pc.material.uniforms.uFx.value.x }; });
  check('夜 V06 暗格：B＝0.35（地板沒被抬）', near(N.vfx, 0.35) && N.fx[7] < 0.3, N);

  // ---- 不乘燈光加色、輪廓、亮圈 ----
  const R = await p.evaluate(() => { const L = window.SHL_LOCAL3D, X = L._x, W = L._t.W(), a = W.figI.bm.geometry.getAttribute('rg');
    const ring = (g) => { W.figGain = g; L._t.place(-20.5, -11, 0); for (let i = 0; i < 3; i++) L._t.draw(); const n = W.figI.bm.count - 1; return [a.getX(n), a.getY(n), a.getZ(n), a.getW(n), W.ringK]; };
    const r1 = ring(1), r2 = ring(1.86); W.figGain = 1; L._t.draw();
    // 燈光加色：夜裡找一格 vAdd 不是 0 的可走格，比較 uFigGain 1 與 1.86 的 out[4..6]
    const [OX, OZ] = window.SHL_STAGE3D_DATA.AREA.huiyao.gO; let q = null;
    for (let r = 5; r < 50 && !q; r++) for (let c = 5; c < 60 && !q; c++) { const x = c - OX + 0.5, z = r - OZ + 0.5, f = X.sun.shadeOf(W, x, z); if (L._e3.walkable(c, r) && f[4] + f[5] + f[6] > 0.1) q = [x, z]; }
    const add = (g) => { W.figGain = g; return Array.from(X.sun.shadeOf(W, q[0], q[1])); }, a1 = add(1), a2 = add(1.86); W.figGain = 1;
    return { r1, r2, q, a1, a2 }; });
  check('亮圈不乘 uFigGain（夜 V06 亮圈 rg 一樣）', R.r1[4] === 1 && R.r1.every((v, i) => v === R.r2[i]), R);
  check('燈光加色 vAdd 不乘 uFigGain', R.q && [4, 5, 6].every((i) => R.a1[i] === R.a2[i]) && R.a1[4] > 0, { q: R.q, add1: R.a1.slice(4, 7), add2: R.a2.slice(4, 7) });
  await at(p, 18);
  const O = await p.evaluate(() => { const L = window.SHL_LOCAL3D, X = L._x, W = L._t.W(), cv = document.querySelector('[data-testid=stage3d]');
    const grab = () => { L._t.draw(); const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; const g = c.getContext('2d'); g.drawImage(cv, 0, 0); return g.getImageData(0, 0, c.width, c.height).data; };
    const line = (g) => { W.figGain = g; L._t.place(-0.5, 1.5, 0); X.noPcLine = false; const A = grab(); X.noPcLine = true; const B = grab(); X.noPcLine = false; const px = new Map(); for (let i = 0; i < A.length; i += 4) if (A[i] !== B[i] || A[i + 1] !== B[i + 1] || A[i + 2] !== B[i + 2]) { const k = A[i] + ',' + A[i + 1] + ',' + A[i + 2]; px.set(k, (px.get(k) || 0) + 1); } return Array.from(px.entries()).sort((a, b) => b[1] - a[1]); };
    const o1 = line(1), o2 = line(1.86), body = (g) => { W.figGain = g; L._t.draw(); return W.pc.material.uniforms.uFx.value.x; }, b1 = body(1), b2 = body(1.86); W.figGain = 1.86; L._t.draw(); return { o1: o1.slice(0, 3), o2: o2.slice(0, 3), n1: o1.reduce((s, q) => s + q[1], 0), n2: o2.reduce((s, q) => s + q[1], 0), b1, b2 }; });
  check('主角常駐描邊不乘 uFigGain（黃昏描邊像素 1.00 與 1.86 同色同數）', O.n1 > 0 && O.n1 === O.n2 && JSON.stringify(O.o1) === JSON.stringify(O.o2) && O.o1[0][0] === '13,12,10', O);
  check('人物 B 有乘 uFigGain（同一格 0.35→0.651）', near(O.b1, 0.35) && near(O.b2, 0.651), [O.b1, O.b2]);

  // ---- P6：著色空間量法（地板片不收影時，牆／地＝場景燈的 Lambert 預測；線性空間會差一個 gamma） ----
  await at(p, 10);
  const P6 = await p.evaluate(() => { const L = window.SHL_LOCAL3D, X = L._x, T = X.T(), W = L._t.W(), R = window.SHL_STAGE3D.renderer();
    const m = X.phong({ color: 0x808080 }), cx = -0.5, cz = 22.5, y0 = X.hAt(W, cx, cz) || 0, box = new T.Mesh(new T.BoxGeometry(3, 3, 3), m), pad = new T.Mesh(new T.BoxGeometry(3, 0.04, 3), m);
    box.position.set(cx, y0 + 1.5, cz); pad.position.set(cx + 6, y0 + 0.02, cz); W.scene.add(box); W.scene.add(pad); L._t.draw();
    const rt = new T.WebGLRenderTarget(64, 64), read = (pos, look) => { const c = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 50); c.position.set(...pos); c.lookAt(...look); c.updateProjectionMatrix(); c.updateMatrixWorld(); R.setRenderTarget(rt); R.render(W.scene, c); const b = new Uint8Array(256); R.readRenderTargetPixels(rt, 28, 28, 8, 8, b); R.setRenderTarget(null); const s = [0, 0, 0]; for (let i = 0; i < 64; i++) for (let j = 0; j < 3; j++) s[j] += b[i * 4 + j] / 64 / 255; return s; };
    const Ysh = (s) => 0.2126 * s[0] + 0.7152 * s[1] + 0.0722 * s[2], lin = (v) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)), Ylin = (s) => Ysh(s.map(lin));
    const yc = y0 + 1.5, Nf = read([cx, yc, cz + 10], [cx, yc, cz]), G = read([cx + 6, y0 + 10, cz + 0.001], [cx + 6, y0, cz]); W.scene.remove(box); W.scene.remove(pad); rt.dispose(); L._t.draw();
    const d = W.sun.position.clone().sub(W.sun.target.position).normalize(), pred = (n) => { const nv = new T.Vector3(...n), h = W.hemi.groundColor.clone().lerp(W.hemi.color, 0.5 * nv.y + 0.5).multiplyScalar(W.hemi.intensity).add(W.sun.color.clone().multiplyScalar(W.sun.intensity * Math.max(0, nv.dot(d)))); return Ysh([h.r, h.g, h.b]); };
    return { sh: Ysh(Nf) / Ysh(G), lin: Ylin(Nf) / Ylin(G), pred: pred([0, 0, 1]) / pred([0, 1, 0]) }; });
  check('P6 著色空間：白天北牆／地與場景燈 Lambert 預測差 ≤0.02（線性空間會偏離）', near(P6.sh, P6.pred, 0.02) && !near(P6.lin, P6.pred, 0.05), P6);
  await p.context().close();

  // ---- 過場：黃昏→夜 3.0 s，uFigGain 與 TINTC_WARM 同步插值 ----
  const f = await open(); await at(f, 18);
  await f.evaluate(() => { const S = window.SHL.state; S.t = Math.floor(S.t / 1440) * 1440 + 21 * 60; window.SHL._k.emit(); });
  await f.waitForTimeout(1200); const m = await f.evaluate(() => window.SHL_LOCAL3D._sun.state());
  check('過場中 uFigGain 在 1.00 與 1.86 之間、與 TINTC_WARM 同一個進度', m.fading && m.figGain > 1.01 && m.figGain < 1.85 && near((1.86 - m.figGain) / 0.86, (m.warm - 0.4) / 0.6, 0.01), [m.t, m.figGain, m.warm]);
  await f.waitForTimeout(2500); const e = await f.evaluate(() => window.SHL_LOCAL3D._sun.state());
  check('過場結束：夜 uFigGain＝1.00', !e.fading && near(e.figGain, 1), e.figGain);
  await f.context().close();

  check('沒有 page error', errs.length === 0, errs.slice(0, 3));
  await browser.close(); srv.close();
  const pass = results.filter(Boolean).length; console.log('\n' + pass + '/' + results.length + ' passed');
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
