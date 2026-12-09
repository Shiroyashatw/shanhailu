/* 《山海錄》layout80b 截圖與量測證據（PR #58；SwiftShader 無頭 Chromium、1280×720）→ docs/evidence/v2-layout80b/
 * 用法：node tests/evidence-v2layout80b-shots.js　（SHOTS_OUT＝別的輸出資料夾；gdtown 用 SHOTS_ONLY=base SHOTS_OUT=docs/evidence/v2-gdtown 重量基準）
 * (A) 基準：不帶 3e（&art=3&fx=0）灰窯鎮 5 個時刻，HEAD 對新基準（tests/lib-base.js）逐像素數差 → baseline.txt（要 0 px）。
 * (4) 影子：7 棟 × 晨 6:00／白天 10:00／黃昏 18:12／夜 22:00 → shadow_<棟>_<時段>.png；數字量法見 shadowGap()（只在這支腳本暫時換材質與燈，量完還原）。
 * (4) 全鎮俯瞰：只在這支腳本裡把正交鏡頭放大（ortho 64、拿掉 camBox、關霧、near −300）→ overview_{day,dusk,night}.png；遊戲裡玩家不能拉遠。
 * (4) instancing：HANDOFF §4 列的各類（營地件、窯／灰堆／柴堆、樹／枯樹／石／草叢、採集點、燈柱、木柵）各落在哪幾個 mesh（合批 bake／InstancedMesh／單件）→ instancing.json。
 * (3) 鐵鋪室內：白天 10:00、夜 19:30（營業中）、打烊（20:30，人在店裡）→ smith_{day,night,closed}.png；各張與 TA 預覽圖並排 → smith_vs_preview_*.png；
 *     2D 裝飾每片的位置／大小對預覽圖（俯視 70 px／格）的偏差 → smith_decor_dev.txt。 */
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const { execSync, execFileSync } = require('child_process');
const { chromium } = require('playwright');
const { baseTree } = require('./lib-base');
const ROOT = path.resolve(__dirname, '..'), OUT = process.env.SHOTS_OUT ? path.resolve(process.env.SHOTS_OUT) : path.join(ROOT, 'docs/evidence/v2-layout80b'), PREV = path.join(ROOT, 'docs/handoff/layout80/interior-smith-dressing-12x10-v2.2.png');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.json': 'application/json' };
const serve = (rev) => new Promise((res) => { const cache = {}; const s = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/old.html'; const rel = p.slice(1);
  try { if (!(rel in cache)) cache[rel] = rev ? execSync('git show ' + rev + ':' + rel.replace(/^old\.html$/, 'index.html'), { cwd: ROOT, maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'ignore'] }) : fs.readFileSync(path.join(ROOT, rel)); } catch (e) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(cache[rel]); }); s.listen(0, '127.0.0.1', () => res(s)); });
const noProbe = () => { let v; Object.defineProperty(window, 'SHL_STAGE3D', { configurable: true, get: () => v, set: (x) => { x.probe = () => {}; v = x; } }); };
const LY = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/stage1/town-v2-80x96.json'), 'utf8'));
const BLDS = ['hy_market', 'hy_house_h1', 'hy_smith', 'hy_house_h6', 'kiln_1', 'kiln_3', 'forgeshed'];   // layout80 那 7 棟（HANDOFF §5）
const PHASES = [[6, 'dawn'], [10, 'day'], [18.2, 'dusk'], [22, 'night']];
const ONLY = process.env.SHOTS_ONLY || '', on = (k) => !ONLY || ONLY === k;   // SHOTS_ONLY＝base／shadow／view／inst／smith：只重跑那一段
const GAP = { step: 0.04, max: 1.0, nT: 7 };   // 取樣步長（世界單位）、最遠、沿牆取幾點

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch(), sH = await serve(), sB = await serve(baseTree());
  const open = async (srv, q) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }); await ctx.addInitScript(noProbe);
    const p = await ctx.newPage(); await p.goto('http://127.0.0.1:' + srv.address().port + '/old.html?seed=7&fresh=1&origin=drifter' + q); await p.waitForSelector('[data-testid=town]');
    await p.waitForFunction(() => window.SHL_LOCAL3D.on(), null, { timeout: 30000 }); return p;
  };
  const setT = (p, h, wx) => p.evaluate(([h, wx]) => { const G = window.SHL, S = G.state; S.t = Math.floor(S.t / 1440) * 1440 + Math.round(h * 60); window.SHL_TIME._force({ wx: wx || 'clear' }); S.loc = 'huiyao'; S.townTab = null; S.overlay = null; S.scene = 'town'; G._k.emit(); }, [h, wx]);
  const pd = await (await browser.newContext()).newPage();
  const ndiff = (a, b) => pd.evaluate(async ([a, b]) => { const ld = (s) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = 'data:image/png;base64,' + s; }); const [x, y] = await Promise.all([ld(a), ld(b)]);
    const g = (i) => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const k = c.getContext('2d'); k.drawImage(i, 0, 0); return k.getImageData(0, 0, i.width, i.height).data; }; const A = g(x), B = g(y); let n = 0; for (let j = 0; j < A.length; j += 4) if (A[j] !== B[j] || A[j + 1] !== B[j + 1] || A[j + 2] !== B[j + 2] || A[j + 3] !== B[j + 3]) n++; return n; }, [a.toString('base64'), b.toString('base64')]);

  // ===== (A) 基準 =====
  if (on('base')) {
  let txt = '(A) 像素基準：不帶 3e（&art=3&fx=0）灰窯鎮整頁 1280×720；新基準 tree ' + baseTree() + '（tests/lib-base.js，與 layout80 同一棵）\n時刻 | HEAD 對新基準（差幾 px）\n';
  const [pH, pB] = [await open(sH, '&art=3&fx=0'), await open(sB, '&art=3&fx=0')];
  for (const [h, wx, nm] of [[6, 'clear', 'dawn'], [10, 'clear', 'day'], [18, 'clear', 'dusk'], [22, 'clear', 'night'], [10, 'rain', 'rain']]) {
    const s = []; for (const p of [pH, pB]) { await setT(p, h, wx); await p.waitForTimeout(400); s.push(await p.screenshot()); }
    const d = await ndiff(s[0], s[1]); txt += nm + '（' + h + ':00 ' + wx + '）| ' + d + '\n'; console.log('baseline', nm, d);
  }
  for (const p of [pH, pB]) await p.context().close();
  fs.writeFileSync(path.join(OUT, 'baseline.txt'), txt);
  }

  // ===== (4) 影子 =====
  const p = await open(sH, '&art=3e');
  const tp = async (c, r, h) => { await setT(p, h); await p.evaluate(([c, r]) => { const M = window.SHL_LOCAL3D._move; M.cancel(); let best = null; for (let d = 0; d < 8 && !best; d++) for (let dz = -d; dz <= d && !best; dz++) for (let dx = -d; dx <= d && !best; dx++) if (M.okCell(c + dx, r + dz)) best = [c + dx, r + dz]; M.teleport(best[0], best[1]); }, [c, r]); await p.waitForTimeout(1500); };
  const shadowGap = (box) => p.evaluate(([box, G]) => {
    const L = window.SHL_LOCAL3D, X = L._x, W = X.cur().W, R = window.SHL_STAGE3D.renderer(), gl = R.getContext(), cv = R.domElement, T = X.T();
    const read = () => { L._t.draw(); const b = new Uint8Array(cv.width * cv.height * 4); gl.readPixels(0, 0, cv.width, cv.height, gl.RGBA, gl.UNSIGNED_BYTE, b); return b; };
    const kx = cv.width / X.VW, ky = cv.height / W.h, lum = (b, q) => { const x = Math.round(q[0] * kx), y = cv.height - 1 - Math.round(q[1] * ky); if (x < 0 || y < 0 || x >= cv.width || y >= cv.height) return null; const i = (y * cv.width + x) * 4; return 0.299 * b[i] + 0.587 * b[i + 1] + 0.114 * b[i + 2]; };
    const sd = new T.Vector3().subVectors(W.sun.position, W.sun.target.position).normalize(), s = [-sd.x, -sd.z], sl = Math.hypot(s[0], s[1]) || 1; s[0] /= sl; s[1] /= sl;
    const cd = [W.cam.position.x - W.tgt[0], W.cam.position.z - W.tgt[1]];
    const [x0, z0, x1, z1] = box, faces = [[[-1, 0], [x0, z0], [x0, z1]], [[1, 0], [x1, z0], [x1, z1]], [[0, -1], [x0, z0], [x1, z0]], [[0, 1], [x0, z1], [x1, z1]]].filter((f) => f[0][0] * cd[0] + f[0][1] * cd[1] > 0);
    const f = faces.sort((a, b) => (b[0][0] * s[0] + b[0][1] * s[1]) - (a[0][0] * s[0] + a[0][1] * s[1]))[0], ns = f[0][0] * s[0] + f[0][1] * s[1];
    // 射線：鏡頭→地面點（被屋簷等擋住＝看不到，不算）；地面點→太陽（打到東西＝照理該在影子裡）。人、燈籠這種會動的一批不算
    const objs = []; W.scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && o.visible && o.layers.test(W.cam.layers) && !o.userData.o3ov) objs.push(o); });
    const rc = new T.Raycaster(), ndc = new T.Vector2(), v = new T.Vector3();
    const seen = (P) => { v.copy(P).project(W.cam); ndc.set(v.x, v.y); rc.setFromCamera(ndc, W.cam); const h = rc.intersectObjects(objs, false)[0]; return !h || h.point.distanceTo(P) < 0.06; };
    const shade = (P) => { rc.set(P.clone().add(new T.Vector3(0, 0.03, 0)), sd); rc.far = 80; const h = rc.intersectObjects(objs, false)[0]; rc.far = Infinity; return !!h; };
    // 只在這支腳本：全場換白色 Lambert、半球光與其他燈關掉、太陽白光強度 1、霧推遠 → 地面亮＝太陽 N·L×陰影，貼圖、燈圖、夜色都不進來（夜裡對比低也量得到）
    const sv = { ov: W.scene.overrideMaterial, nf: W.fogNF, fog: W.scene.fog && [W.scene.fog.near, W.scene.fog.far], si: W.sun.intensity, sc: W.sun.color.getHex(), li: [] };
    W.scene.traverse((o) => { if (o.isLight && o !== W.sun) { sv.li.push([o, o.intensity]); o.intensity = 0; } });
    W.scene.overrideMaterial = new T.MeshLambertMaterial({ color: 0xffffff }); W.sun.intensity = 1; W.sun.color.setHex(0xffffff); if (W.fogNF) W.fogNF = [1e4, 2e4]; if (W.scene.fog) { W.scene.fog.near = 1e4; W.scene.fog.far = 2e4; }
    const on = read();
    W.scene.overrideMaterial.dispose(); W.scene.overrideMaterial = sv.ov; W.fogNF = sv.nf; if (sv.fog) { W.scene.fog.near = sv.fog[0]; W.scene.fog.far = sv.fog[1]; } W.sun.intensity = sv.si; W.sun.color.setHex(sv.sc); sv.li.forEach(([o, i]) => { o.intensity = i; }); L._t.draw();
    // 亮的參考：平地被太陽直照（sRGB 輸出）的亮度；有影＝不到它的一半
    const lit = 255 * Math.pow(Math.max(0.02, sd.y), 1 / 2.2), thr = lit * 0.5;
    let vis = 0, exp = 0, leak = 0, leakNear = 0, extra = 0, maxRun = 0; const rows = [];
    for (let k = 0; k < G.nT; k++) {
      const t = 0.15 + 0.7 * k / (G.nT - 1), bx = f[1][0] + (f[2][0] - f[1][0]) * t, bz = f[1][1] + (f[2][1] - f[1][1]) * t; let run = 0, started = false, row = '';
      for (let d = 0.02; d <= G.max + 1e-6; d += G.step) {
        const x = bx + f[0][0] * d, z = bz + f[0][1] * d, P = new T.Vector3(x, X.hAt(W, x, z) + 0.01, z);
        if (!seen(P)) { row += '·'; continue; }
        const q = X.scr(W, P.x, P.y, P.z), a = lum(on, q); if (a === null) { row += ' '; continue; }
        vis++; const e = shade(P), r = a < thr; if (e) exp++;
        if (e && !r) { leak++; if (d <= 0.3) leakNear++; if (!started) run = d + G.step / 2; } else if (r && !e) extra++;
        if (e) started = started || r;
        row += e ? (r ? '■' : '□') : (r ? '▲' : '.');
      }
      maxRun = Math.max(maxRun, started ? run : 0); rows.push(row);
    }
    return { lit: +lit.toFixed(1), face: f[0], ns: +ns.toFixed(2), sun: [+sd.x.toFixed(2), +sd.y.toFixed(2), +sd.z.toFixed(2)], phase: W.phase, cast: W.sun.castShadow, bias: W.sun.shadow.bias, nb: W.sun.shadow.normalBias, vis, exp, leak, leakNear, extra, gap: +maxRun.toFixed(2), gapPx: +(maxRun * 15.057).toFixed(1), rows };
  }, [box, GAP]);
  if (on('shadow')) {
  const SG = [];
  for (const id of BLDS) {
    const c = LY.shadow.casters.find((q) => q.id === id), [c0, r0, w, d] = c.box, box = [c0 - 40, r0 - 48, c0 + w - 40, r0 + d - 48];
    for (const [h, ph] of PHASES) {
      await tp(Math.round(c0 + w / 2), r0 + d + 2, h);
      await p.screenshot({ path: path.join(OUT, 'shadow_' + id + '_' + ph + '.png') });
      const g = await shadowGap(box); SG.push(Object.assign({ id, ph, h }, g)); console.log('shadow', id, ph, JSON.stringify(g));
    }
  }
  let st = '(4) 影子浮空／漏光量測（量法見 tests/evidence-v2layout80b-shots.js 開頭與 shadowGap()）。bias ' + SG[0].bias + '、normalBias ' + SG[0].nb + '（JSON shadow：bias ' + LY.shadow.bias + '、normalBias ' + LY.shadow.normalBias + '）\n'
    + '每棟只量「鏡頭看得到、又最朝影子方向」的那一面；牆腳往外 0.02–1.0 單位、每 0.04 取地面點，沿牆 7 條。看得到＝鏡頭射線第一個打到的就是這點；該有影＝這點往太陽的射線打到東西；有影＝量測時全場換白色 Lambert、只留太陽（白光、強度 1），地面亮度不到平地直照（255×sunY^(1/2.2)）的一半。\n'
    + '浮空間隙＝每條從牆腳起「該有影卻沒影」連續的長度取最大（世界單位；×15.057＝低解析 px）。漏光＝該有影卻沒影的點數（其中 ≤0.3 單位的）；多出的影＝不該有影卻暗。\n'
    + '棟 | 時段 | 面（外法線）| n·s | 看得到的點 | 該有影 | 漏光（≤0.3）| 多出的影 | 浮空間隙（單位／低解析 px）\n';
  SG.forEach((g) => { st += [g.id, g.ph + ' ' + g.h + ':00', g.face.join(','), g.ns, g.vis, g.exp, g.leak + '（' + g.leakNear + '）', g.extra, g.gap + '／' + g.gapPx].join(' | ') + '\n'; });
  st += '\n各條逐點（■ 該有影也有影、□ 該有影卻沒影、▲ 不該有影卻暗、. 都沒影、· 看不到）：\n' + SG.map((g) => g.id + ' ' + g.ph + '\n' + g.rows.map((r) => '  ' + r).join('\n')).join('\n') + '\n';
  fs.writeFileSync(path.join(OUT, 'shadow_gap.txt'), st); fs.writeFileSync(path.join(OUT, 'shadow_gap.json'), JSON.stringify(SG, null, 1));

  }
  // ===== (4) 全鎮俯瞰（只在測試裡）=====
  if (on('view')) {
  for (const [h, nm] of [[10, 'day'], [18.2, 'dusk'], [22, 'night']]) {
    await tp(39, 48, h);
    await p.evaluate(() => { const L = window.SHL_LOCAL3D, W = L._x.cur().W, A = W.A; W._dev = { o: A.cam.ortho, box: A.camBox, near: W.cam.near, far: W.cam.far, nf: W.fogNF }; A.cam.ortho = 64; A.camBox = null; W.camT = null; if (W.fogNF) W.fogNF = [1e4, 2e4]; W.cam.near = -300; W.cam.far = 600; L._t.place(0, 0); });
    await p.waitForTimeout(600); await p.screenshot({ path: path.join(OUT, 'overview_' + nm + '.png') });
    await p.evaluate(() => { const L = window.SHL_LOCAL3D, W = L._x.cur().W, A = W.A, d = W._dev; A.cam.ortho = d.o; A.camBox = d.box; W.cam.near = d.near; W.cam.far = d.far; W.fogNF = d.nf; W.camT = null; delete W._dev; });
  }

  }
  // ===== (4) instancing =====
  if (on('inst')) {
  await tp(39, 48, 10);
  const cats = {
    '營地件（interactables camp）': LY.interactables.filter((q) => q.kind === 'camp').map((q) => q.cell),
    '窯': LY.props.filter((q) => q.kind === 'kiln').map((q) => [q.footprint.c0 + q.footprint.w / 2 - 0.5, q.footprint.r0 + q.footprint.d / 2 - 0.5]),
    '灰堆': LY.props.filter((q) => q.kind === 'ashheap').map((q) => [q.footprint.c0 + q.footprint.w / 2 - 0.5, q.footprint.r0 + q.footprint.d / 2 - 0.5]),
    '柴堆': LY.props.filter((q) => q.kind === 'woodpile').map((q) => [q.footprint.c0 + q.footprint.w / 2 - 0.5, q.footprint.r0 + q.footprint.d / 2 - 0.5]),
    '樹（裝飾）': LY.props.filter((q) => q.kind === 'tree').map((q) => [q.footprint.c0 + q.footprint.w / 2 - 0.5, q.footprint.r0 + q.footprint.d / 2 - 0.5]),
    '枯樹': LY.props.filter((q) => q.kind === 'deadtree').map((q) => [q.footprint.c0, q.footprint.r0]),
    '石': LY.props.filter((q) => q.kind === 'rock').map((q) => [q.footprint.c0, q.footprint.r0]),
    '草叢': LY.props.filter((q) => q.kind === 'tuft').map((q) => [q.footprint.c0, q.footprint.r0]),
    '採集點（gather 的 prop 外框中心）': LY.interactables.filter((q) => q.kind === 'gather').map((q) => { const b = LY.shadow.casters.find((c) => c.id === q.prop).box; return [b[0] + b[2] / 2 - 0.5, b[1] + b[3] / 2 - 0.5]; }),
    '燈柱（lamps post:true）': LY.lamps.filter((q) => q.post).map((q) => q.cell),
    '木柵（每 20 格取 1）': LY.fences[0].cells.filter((q, i) => i % 20 === 0),
  };
  const INS = await p.evaluate((cats) => {
    const X = window.SHL_LOCAL3D._x, W = X.cur().W, T = X.T(), R = window.SHL_STAGE3D.renderer(), ms = [], v = new T.Vector3(), m4 = new T.Matrix4();
    W.scene.traverse((o) => { if ((o.isMesh || o.isInstancedMesh) && o.layers.test(W.cam.layers) && o.visible) ms.push(o); });
    const name = (o) => (o.isInstancedMesh ? 'InstancedMesh×' + o.count : o.geometry.userData.parts ? 'bake 合批（' + o.geometry.userData.parts.length + ' 件）' : '單件 mesh');
    const find = (c, rr) => { const x = c[0] - 40 + 0.5, z = c[1] - 48 + 0.5, out = new Set(), pad = rr || 0.3;
      ms.forEach((o) => {
        if (o.isInstancedMesh) { for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m4); v.setFromMatrixPosition(m4).applyMatrix4(o.matrixWorld); if (Math.hypot(v.x - x, v.z - z) < 1.2) { out.add(o); break; } } return; }
        const P = o.geometry.userData.parts;
        if (P) { const mw = o.matrixWorld; if (P.some((q) => { const a = new T.Vector3(q[2], q[3], q[4]).applyMatrix4(mw), b = new T.Vector3(q[5], q[6], q[7]).applyMatrix4(mw); return x >= Math.min(a.x, b.x) - pad && x <= Math.max(a.x, b.x) + pad && z >= Math.min(a.z, b.z) - pad && z <= Math.max(a.z, b.z) + pad && Math.max(a.y, b.y) - Math.min(a.y, b.y) > 0.05; })) out.add(o); return; }
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); const bb = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld); if (bb.max.x - bb.min.x < 12 && bb.max.z - bb.min.z < 12 && x >= bb.min.x - 0.3 && x <= bb.max.x + 0.3 && z >= bb.min.z - 0.3 && z <= bb.max.z + 0.3) out.add(o);
      }); return Array.from(out); };
    const res = {}; Object.entries(cats).forEach(([k, list]) => { const per = list.map((c) => find(c, /營地/.test(k) ? 1.0 : 0.3)), all = new Set(); per.forEach((a) => a.forEach((o) => all.add(o))); res[k] = { n: list.length, found: per.filter((a) => a.length).length, meshes: all.size, kinds: Array.from(new Set(Array.from(all).map(name))), single: Array.from(all).filter((o) => !o.isInstancedMesh && !o.geometry.userData.parts).length }; });
    return { cats: res, scene: { meshes: ms.length, inst: ms.filter((o) => o.isInstancedMesh).length, baked: ms.filter((o) => !o.isInstancedMesh && o.geometry.userData.parts).length } };
  }, cats);
  // 營地件：任何 3D 物件（不限 mesh）在 1.5 格內的都列出來（找不到＝80×96 沒畫）
  INS.campAny = await p.evaluate((cs) => { const W = window.SHL_LOCAL3D._x.cur().W, T = window.SHL_LOCAL3D._x.T(), v = new T.Vector3(), out = {}; cs.forEach(([id, c]) => { const x = c[0] - 40 + 0.5, z = c[1] - 48 + 0.5, hit = []; W.scene.traverse((o) => { if (o === W.scene || o.isLight) return; o.getWorldPosition(v); if (Math.hypot(v.x - x, v.z - z) < 1.5) hit.push(o.type + (o.name ? ':' + o.name : '')); }); out[id] = hit; }); return out; }, LY.interactables.filter((q) => q.kind === 'camp').map((q) => [q.id, q.cell]));
  fs.writeFileSync(path.join(OUT, 'instancing.json'), JSON.stringify(INS, null, 1)); console.log(JSON.stringify(INS));

  }
  // ===== (3) 鐵鋪室內 =====
  if (on('smith')) {
  await tp(69, 48, 10); await p.evaluate(() => window.SHL_LOCAL3D._move.goTo([[69, 45]]));
  for (let i = 0; i < 100 && !(await p.evaluate(() => !window.SHL_LOCAL3D._move.state().moving && window.SHL_LOCAL3D._shop.state().open)); i++) await p.waitForTimeout(100);
  const sm = {};
  for (const [h, nm] of [[10, 'day'], [19.5, 'night'], [20.5, 'closed']]) {
    await p.evaluate((h) => { const S = window.SHL.state; S.t = Math.floor(S.t / 1440) * 1440 + Math.round(h * 60); window.SHL._k.emit(); }, h); await p.waitForTimeout(1200);
    await p.screenshot({ path: path.join(OUT, 'smith_' + nm + '.png') });
    sm[nm] = await p.evaluate(() => ({ open: window.SHL_LOCAL3D._shop.state().open, isOpen: window.SHL.isOpen('hy_smith'), phase: window.SHL_LOCAL3D._x.cur().W.phase, decor: window.SHL_LOCAL3D._shop.decor() }));
  }
  // 並排：左遊戲截圖、右預覽圖（縮到同高 720）
  for (const nm of ['day', 'night', 'closed']) execFileSync('python3', ['-I', '-c', 'import sys\nfrom PIL import Image\na=Image.open(sys.argv[1]).convert("RGB");b=Image.open(sys.argv[2]).convert("RGB");b=b.resize((round(b.width*a.height/b.height),a.height));c=Image.new("RGB",(a.width+b.width,a.height),(255,255,255));c.paste(a,(0,0));c.paste(b,(a.width,0));c.save(sys.argv[3])', path.join(OUT, 'smith_' + nm + '.png'), PREV, path.join(OUT, 'smith_vs_preview_' + nm + '.png')]);
  // 2D 裝飾對預覽圖：預覽圖俯視格（70 px／格，局部 (0,0) 格的左上角在 (130,216)），粉紅牆貼條＝A1（北牆）、A2／A5（西牆）
  const pink = JSON.parse(execFileSync('python3', ['-I', '-c', 'import sys,json\nfrom PIL import Image\nim=Image.open(sys.argv[1]).convert("RGB");px=im.load();W,H=im.size\nk=lambda c:abs(c[0]-214)<25 and abs(c[1]-110)<25 and abs(c[2]-170)<25\nP=[(x,y) for y in range(150,960) for x in range(100,1000) if k(px[x,y])]\nt=[p for p in P if p[1]<215];w=[p for p in P if p[0]<130]\nf=lambda s:[min(p[0] for p in s),max(p[0] for p in s)+1,min(p[1] for p in s),max(p[1] for p in s)+1]\nprint(json.dumps({"N":f(t),"W":f(w)}))', PREV]).toString());
  const IN = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/stage1/interior-smith-v2.2.json'), 'utf8')), O = IN.coords.world_origin, CELL = 70, X0 = 130, Y0 = 216, pv = (u) => +(u * CELL).toFixed(1);
  const Q = sm.day.decor.quads, lo = (q, k) => Math.min(...q.P.map((v) => v[k])), hi = (q, k) => Math.max(...q.P.map((v) => v[k]));
  let dv = '(3) 鐵鋪 2D 裝飾每片 對 TA 預覽圖 interior-smith-dressing-12x10-v2.2.png（俯視示意，70 px／格；局部 i＝x−' + O[0] + '、j＝z−(' + O[2] + ')）\n'
    + '預覽圖的粉紅牆貼條（像素量）：北牆 x ' + pink.N[0] + '–' + pink.N[1] + '（＝局部 i ' + ((pink.N[0] - X0) / CELL).toFixed(2) + '–' + ((pink.N[1] - X0) / CELL).toFixed(2) + '）；西牆 y ' + pink.W[2] + '–' + pink.W[3] + '（＝局部 j ' + ((pink.W[2] - Y0) / CELL).toFixed(2) + '–' + ((pink.W[3] - Y0) / CELL).toFixed(2) + '）\n'
    + '片 | 遊戲裡的範圍（局部格） | 換成預覽圖 px | 對預覽圖的偏差（起點／終點，px）| 長（格）遊戲／預覽\n';
  Q.forEach((q) => {
    if (q.id === 'A1') { const a = lo(q, 0) - O[0], b = hi(q, 0) - O[0], pa = X0 + a * CELL, pb = X0 + b * CELL; dv += ['A1（北牆，' + q.img + '）', 'i ' + a.toFixed(3) + '–' + b.toFixed(3), 'x ' + pa.toFixed(1) + '–' + pb.toFixed(1), (pa - pink.N[0]).toFixed(1) + '／' + (pb - pink.N[1]).toFixed(1), (b - a).toFixed(3) + '／' + ((pink.N[1] - pink.N[0]) / CELL).toFixed(3)].join(' | ') + '\n'; }
    else if (q.id === 'A2' || q.id === 'A5') { const a = lo(q, 2) - O[2], b = hi(q, 2) - O[2], pa = Y0 + a * CELL, pb = Y0 + b * CELL; dv += [q.id + '（西牆）', 'j ' + a.toFixed(3) + '–' + b.toFixed(3), 'y ' + pa.toFixed(1) + '–' + pb.toFixed(1), (pa - pink.W[2]).toFixed(1) + '／' + (pb - pink.W[3]).toFixed(1) + (q.id === 'A5' ? '（預覽圖 A2／A5 共用一條，A5 對 JSON z_range ' + IN.decor_2d.find((d) => d.id === 'A5').z_range_local.join('–') + '：' + pv(a - IN.decor_2d.find((d) => d.id === 'A5').z_range_local[0]) + '／' + pv(b - IN.decor_2d.find((d) => d.id === 'A5').z_range_local[1]) + ' px）' : ''), (b - a).toFixed(3) + '／' + ((pink.W[3] - pink.W[2]) / CELL).toFixed(3)].join(' | ') + '\n'; }
    else { const cx = (lo(q, 0) + hi(q, 0)) / 2 - O[0], cz = (lo(q, 2) + hi(q, 2)) / 2 - O[2]; dv += [q.id, '中心 i ' + cx.toFixed(2) + '、j ' + cz.toFixed(2), '(' + (X0 + cx * CELL).toFixed(0) + ',' + (Y0 + cz * CELL).toFixed(0) + ')', '預覽圖沒畫這片（' + (q.id === 'A4' ? 'A4 只在 JSON：櫃檯 C (11,5)(11,6)' : 'A7：預覽圖寫「展示台不擺貨」，AD 定稿後才加') + '）', '畫布 ' + (DECPX[q.img] || '')].join(' | ') + '\n'; }
  });
  dv += '\n時段狀態：' + Object.entries(sm).map(([k, v]) => k + '＝店內 ' + v.open + '、營業 ' + v.isOpen + '、phase ' + v.phase + '、A1 ' + v.decor.a1).join('；') + '\n';
  fs.writeFileSync(path.join(OUT, 'smith_decor_dev.txt'), dv); console.log(dv);
  fs.copyFileSync(PREV, path.join(OUT, 'smith_preview_v2.2.png'));
  }
  await p.context().close(); await pd.context().close();
  await browser.close(); sH.close(); sB.close();
})().catch((e) => { console.error(e); process.exit(1); });
const DECPX = { smith_a4_ledger_abacus: '9×6', smith_a7_t1_bar_bundle: '10×6', smith_a7_t1_blade_blank: '12×5', smith_a7_t1_sword_blank: '12×4', smith_a7_t2_bar_bundle: '10×6', smith_a7_t2_blade_blank: '12×5', smith_a7_t2_sword_blank: '12×4' };
