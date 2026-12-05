/* 《山海錄》v2 前置 2：截圖與量測（同 tests/measure-v2pre.js 的量法：SwiftShader 無頭、1280×720、站定後第三幀的 renderer.info、白天東西大街走 20 秒）。
 * 用法：node tests/measure-v2pre2.js [輸出資料夾] [--root <要量的 repo 根>] [--no-shots]
 *   --root 給舊 commit 的 worktree 用（before/after 對照；舊版沒有的東西〔太陽時段、亮圈〕自動略過）。
 * 量兩圈（V01–V12＋全鎮俯瞰＋鐵鋪室內，各兩次）、FPS 兩次（各開一頁、各走 20 秒）。寫 measure.txt、fps.txt、fps-run2.txt。
 * 截圖（--no-shots 不拍）：V01–V12（E5：V04 主角 (11.5, 4.5) 夜、打烊、門半開；V05 主角 (10.5, 5.0) 日、10 件滿庫存；E7：V10 對準窯神廟台基）、
 *   全鎮俯瞰、4 時段 ×（街上＋鐵鋪室內）、E13（牌坊柱擋主角、V09 東門近拍、視野格 V）、夜間主角亮圈（暗格／燈下）、太陽過場影片 sun_fade.webm。 */
'use strict';
const fs = require('fs'), http = require('http'), path = require('path');
const { chromium } = require('playwright');
const ai = process.argv.indexOf('--root');
const ROOT = ai > 0 ? path.resolve(process.argv[ai + 1]) : path.resolve(__dirname, '..');
const OUT = path.resolve(process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : path.join(__dirname, '../docs/evidence/v2-pre2'));
const SHOTS = !process.argv.includes('--no-shots');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.json': 'application/json' };
const serve = () => new Promise((res) => { const s = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; const f = path.join(ROOT, p); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); }); s.listen(0, '127.0.0.1', () => res(s)); });
const noProbe = () => { let v; Object.defineProperty(window, 'SHL_STAGE3D', { configurable: true, get: () => v, set: (x) => { x.probe = () => {}; v = x; } }); };
const at = (page, hour, min) => page.evaluate(([hour, min]) => { const G = window.SHL, S = G.state; S.t = Math.floor(S.t / 1440) * 1440 + hour * 60 + (min || 0); window.SHL_TIME._force({ wx: 'clear' }); S.loc = 'huiyao'; S.townTab = null; S.street = null; S.overlay = null; S.scene = 'town'; G._k.emit(); }, [hour, min]);
// 主角站到 (x, z)（exact＝不找最近的可站格）
const stand = (page, x, z, exact) => page.evaluate(([x, z, exact]) => {
  const L = window.SHL_LOCAL3D, E = L._e3, IN = L._shop.data, C = [];
  let b = [x, z];
  if (!exact) { IN.walk.cells.forEach(([i, j]) => C.push([31 + i, 21 + j])); for (let r = 0; r < 36; r++) for (let c = 0; c < 44; c++) if (E.walkable(c, r)) C.push([c, r]); b = C.map((q) => [q[0] - 21.5, q[1] - 17.5]).sort((a, b) => Math.hypot(a[0] - x, a[1] - z) - Math.hypot(b[0] - x, b[1] - z))[0]; }
  L._t.place(b[0], b[1], 0); L._t.W().pcAt = { loc: 'huiyao', p: b }; L._e3.settle(); L._shop.sync(); return b;
}, [x, z, !!exact]);
// 10 件滿庫存（E5／V05）：照 JSON 的 10 個貨位各補一列（拿店裡現有的一列裝備來改種類）
const fullStock = (page) => page.evaluate(() => {
  const S = window.SHL.state, IN = window.SHL_LOCAL3D._shop.data, K = { '鐵鎚': 'hammer', '短刃': 'blade_short', '木盾': 'buckler', '皮甲': 'leather', '長槍': 'spear', '鐵鎚（直）': 'hammer' }, D = window.SHL_DATA;
  const rows = S.shops.hy_smith || (S.shops.hy_smith = []), proto = rows.find((r) => r.it && r.it.k === 'eq'); if (!proto) return 0;
  S.shops.hy_smith = IN.goods.map((g) => { const r = JSON.parse(JSON.stringify(proto)); r.it.eq.base = K[g.item]; r.it.eq.name = (D.BASES[K[g.item]] || {}).name || g.item; r.stock = 1; return r; });
  window.SHL._k.emit(); window.SHL_LOCAL3D._shop.sync(); return S.shops.hy_smith.length;
});

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = await serve(), url = 'http://127.0.0.1:' + srv.address().port + '/index.html?seed=7&fresh=1&origin=drifter&art=3e';
  const browser = await chromium.launch(), errs = [];
  const open = async (u, o) => { const ctx = await browser.newContext(Object.assign({ viewport: { width: 1280, height: 720 } }, o || {})); await ctx.addInitScript(noProbe); const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); await p.goto(u); await p.waitForSelector('[data-testid=town]'); await p.waitForFunction(() => window.SHL_LOCAL3D.on(), null, { timeout: 30000 }); return p; };
  const LY = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/stage1/huiyao-44x36-layout.json'), 'utf8'));
  const q = await open(url + '&fx=0'), NEW = await q.evaluate(() => !!window.SHL_LOCAL3D._sun);
  // renderer.info（站定後第三幀）＋靜態鎮 mesh 數（畫得出來、不是人／腳影／剪影／實例／粒子的 mesh）
  const info = () => q.evaluate(() => { const L = window.SHL_LOCAL3D, R = window.SHL_STAGE3D.renderer(), W = L._t.W(); L._t.draw(); L._t.draw(); R.info.autoReset = false; R.info.reset(); L._t.draw();
    const o = { calls: R.info.render.calls, tris: R.info.render.triangles, tex: R.info.memory.textures, geo: R.info.memory.geometries }; R.info.autoReset = true; L._t.draw();
    const figs = new Set([W.pc, W.ghost].concat(W.npcs, W.walkers, W.decor || [], W.fkFigs || []));
    let all = 0, st = 0; W.scene.traverseVisible((m) => { if (!(m.isMesh || m.isPoints || m.isLine) || !m.layers.test(W.cam.layers)) return; all++; if (!m.isInstancedMesh && !m.isPoints && !m.isLine && !figs.has(m) && !(m.material && m.material.transparent)) st++; });
    o.objs = all; o.statik = st; return o; });
  const HOUR = { day: 10, dusk: 18, night: 22 };
  // E7：V10 對準窯神廟台基 T2（c7–11、r20–24）——找一格可站、台基四角都在畫面內、沒有別棟在淡出的位置
  const v10Spot = () => q.evaluate(() => { const L = window.SHL_LOCAL3D, E = L._e3, X = L._x, W = L._t.W();
    const cand = []; for (let r = 17; r <= 30; r++) for (let c = 4; c <= 16; c++) if (E.walkable(c, r)) cand.push([c - 21.5, r - 17.5]);
    const P = [[-15, 2], [-10, 2], [-15, 7], [-10, 7]], mid = [-12.5, 4.5];
    cand.sort((a, b) => Math.hypot(a[0] - mid[0], a[1] - mid[1]) - Math.hypot(b[0] - mid[0], b[1] - mid[1]));
    for (const p of cand) { L._t.place(p[0], p[1], 0); const ok = P.every((q) => { const s = X.scr(W, q[0], 0.54, q[1]); return s[0] > 20 && s[0] < 776 && s[1] > 20 && s[1] < 500; }); const U = X.U && X.U(); if (ok && (!U || (U.uFdK.value.x === 0 && U.uFdK.value.y === 0))) return p; }   // 舊版沒有 X.U：只看四角
    return [-9.5, 4.5]; });
  const lap = async (png) => {
    const rows = [];
    for (const v of LY.camera_shots) {
      const hour = v.id === 'V04' ? 22 : HOUR[v.mood] || 10; await at(q, hour); await q.waitForTimeout(200);
      let pc;
      if (v.id === 'V04') pc = await stand(q, 11.5, 4.5, true);   // E5：主角 (11.5, 4.5)、夜、打烊、門半開
      else if (v.id === 'V05') { await fullStock(q); pc = await stand(q, 10.5, 5.0, true); }   // E5：主角 (10.5, 5.0)、日、10 件滿庫存
      else if (v.id === 'V10') { const p = await v10Spot(); pc = await stand(q, p[0], p[1], true); }
      else pc = await stand(q, v.target_world[0], v.target_world[2]);
      if (v.id === 'V04') await q.evaluate(() => window.SHL_LOCAL3D._e3.door('half'));
      await q.waitForTimeout(150); const o = await info(); o.pc = pc;
      if (png) await q.screenshot({ path: path.join(OUT, v.id + '_' + v.mood + '.png') });
      if (v.id === 'V04') await q.evaluate(() => window.SHL_LOCAL3D._e3.door(null));
      rows.push([v.id, o]);
    }
    await at(q, 10);
    await q.evaluate(() => { const A = window.SHL_STAGE3D_DATA.AREA.huiyao; A._o = A.cam.ortho; A._b = A.camBox; A.cam.ortho = 22; A.camBox = null; window.SHL_LOCAL3D._t.place(-1, 0.5, 0); });
    rows.push(['全鎮俯瞰', await info()]); if (png) await q.screenshot({ path: path.join(OUT, 'town_day_overview.png') });
    await q.evaluate(() => { const A = window.SHL_STAGE3D_DATA.AREA.huiyao; A.cam.ortho = A._o; A.camBox = A._b; window.SHL_LOCAL3D._t.place(2.5, 1.5, 0); });
    await at(q, 14);
    await q.evaluate(() => { const L = window.SHL_LOCAL3D, sh = L._e3.shell(); L._t.place(sh.inPt[0], sh.inPt[1], 0); L._t.W().pcAt = { loc: 'huiyao', p: sh.inPt }; L._e3.settle(); L._shop.sync(); });
    await q.waitForTimeout(150); const io = await info();
    io.inner = await q.evaluate(() => { const L = window.SHL_LOCAL3D, R = window.SHL_STAGE3D.renderer(), I = L._t.W().shell.inner, m = () => { R.info.autoReset = false; R.info.reset(); L._t.draw(); const k = R.info.render.calls; R.info.autoReset = true; return k; }; const a = m(); I.visible = false; const b = m(); I.visible = true; L._t.draw(); let n = 0; I.traverse((o) => { if (o.isMesh) n++; }); return { diff: a - b, meshes: n }; });
    if (png) await q.screenshot({ path: path.join(OUT, 'interior_smith.png') });
    rows.push(['室內（鐵鋪）', io]);
    return rows;
  };
  const lap1 = await lap(SHOTS), lap2 = await lap(false);
  const extra = {};
  if (SHOTS && NEW) {
    // 4 時段 ×（街上＋鐵鋪室內）
    for (const [ph, h] of [['dawn', 6], ['day', 10], ['dusk', 18], ['night', 22]]) {
      await at(q, h); await q.waitForTimeout(150); await stand(q, 7.5, 1.5); await q.screenshot({ path: path.join(OUT, 'phase_' + ph + '_street.png') });
      await stand(q, 10.5, 5.0, true); await q.waitForTimeout(100); await q.screenshot({ path: path.join(OUT, 'phase_' + ph + '_smith.png') });
      extra[ph] = await q.evaluate(() => window.SHL_LOCAL3D._sun.state());
    }
    // E13 ①牌坊柱擋主角（剪影）：牌坊北側一排找主角被擋 20–90% 的那一格
    await at(q, 10);
    extra.pillar = await q.evaluate(() => { const L = window.SHL_LOCAL3D, E = L._e3; let best = null;
      for (let r = 29; r <= 31; r++) for (let c = 17; c <= 24; c++) { if (!E.walkable(c, r)) continue; L._t.place(c - 21.5, r - 17.5, 0); const v = L._t.vis(); if (v.frac > 0.2 && v.frac < 0.9 && (!best || Math.abs(v.frac - 0.55) < Math.abs(best.frac - 0.55))) best = { p: [c - 21.5, r - 17.5], frac: v.frac, ghost: L._t.ghost() }; }
      if (best) L._t.place(best.p[0], best.p[1], 0); return best; });
    await q.screenshot({ path: path.join(OUT, 'E13_pillar_silhouette.png') });
    // ② V09 東門近拍（H6 東門 (18, 10.5)：畫布裁 120×90、放大 ×4 最近取樣）
    await stand(q, 15.65, 10.0);
    const zoom = await q.evaluate(() => { const L = window.SHL_LOCAL3D, X = L._x, W = L._t.W(); L._t.draw(); const p = X.scr(W, 18, 1.0, 10.5), cv = document.querySelector('[data-testid=stage3d]'), w = 120, h = 90, x0 = Math.round(p[0] - w / 2), y0 = Math.round(p[1] - h / 2);
      const o = document.createElement('canvas'); o.width = w * 4; o.height = h * 4; const g = o.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(cv, x0, y0, w, h, 0, 0, w * 4, h * 4); return { url: o.toDataURL('image/png'), at: [x0, y0, w, h] }; });
    fs.writeFileSync(path.join(OUT, 'E13_V09_eastdoor_zoom4x.png'), Buffer.from(zoom.url.split(',')[1], 'base64')); extra.eastZoom = zoom.at;
    await q.screenshot({ path: path.join(OUT, 'E13_V09_eastdoor.png') });
    // ③ 視野格（屋裡按 V）
    await stand(q, 10.5, 5.0, true); await q.keyboard.press('v'); await q.waitForTimeout(150); await q.screenshot({ path: path.join(OUT, 'E13_vision_V.png') }); await q.keyboard.press('v');
    // 夜間主角：暗格（亮圈）與燈下（亮圈消失）
    await at(q, 22); await q.waitForTimeout(150);
    extra.ringDark = await q.evaluate(() => { const L = window.SHL_LOCAL3D, E = L._e3; for (const p of [[-12.5, -6.0], [-15.65, 8.0]]) { L._t.place(p[0], p[1], 0); L._t.draw(); const s = L._sun.state(); if (s.ringK > 0.99) return { p, s }; } return null; });
    await q.screenshot({ path: path.join(OUT, 'night_hero_ring_dark.png') });
    // 亮圈對比（WCAG 相對亮度）：V06／V08 主角站位，圈內 6 點（腳邊、避開立牌）對圈外 4 點（1.3 格外）；主角輪廓（立牌中段）對圈內
    extra.ringWCAG = await q.evaluate(() => { const L = window.SHL_LOCAL3D, X = L._x, out = {}, cv = document.querySelector('[data-testid=stage3d]');
      const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
      for (const [k, p] of [['V06', [-12.5, -7.5]], ['V08', [-15.5, 7.5]]]) { L._t.place(p[0], p[1], 0); L._t.draw(); const W = L._t.W(), c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; const g = c.getContext('2d'); g.drawImage(cv, 0, 0);
        const at = (dx, dz, dy) => { const s = X.scr(W, p[0] + dx, (dy || 0) + W.pc.position.y, p[1] + dz); return lum(g.getImageData(Math.round(s[0]), Math.round(s[1]), 1, 1).data); }, av = (a) => a.reduce((x, y) => x + y, 0) / a.length;
        const inn = av([[0.5, 0.15], [-0.5, -0.15], [0.35, 0.4], [-0.35, -0.4], [0.45, -0.3], [-0.45, 0.3]].map((q) => at(q[0], q[1]))), outer = av([[1.3, 0], [-1.3, 0], [0, 1.3], [0, -1.3]].map((q) => at(q[0], q[1]))), hero = av([0.6, 0.8, 1.0].map((y) => at(0, 0, y)));
        out[k] = { ring: L._sun.state().ringK, inOut: Math.round((inn + 0.05) / (outer + 0.05) * 100) / 100, heroIn: Math.round((Math.max(hero, inn) + 0.05) / (Math.min(hero, inn) + 0.05) * 100) / 100 }; }
      return out; });
    extra.ringLamp = await q.evaluate(() => { const L = window.SHL_LOCAL3D, X = L._x, W = L._t.W(); for (const l of window.SHL_STAGE3D_DATA.AREA.huiyao.lay44.lamps) { if (l.id === 'FORGE_OUT') continue; L._t.place(l.world[0] + 0.5, l.world[1] + 0.5, 0); L._t.draw(); const s = L._sun.state(); if (s.ringK === 0) return { p: [l.world[0] + 0.5, l.world[1] + 0.5], s }; } return null; });
    await q.screenshot({ path: path.join(OUT, 'night_hero_ring_lamp.png') });
  }
  await q.context().close();
  // 太陽過場影片（fx=1：07:58 → 08:01，黎明→白天，3.0 秒）
  if (SHOTS && NEW) {
    const vd = path.join(OUT, '_video'); fs.mkdirSync(vd, { recursive: true });
    const p = await open(url, { recordVideo: { dir: vd, size: { width: 1280, height: 720 } } });
    await at(p, 7, 58); await p.evaluate(() => window.SHL_LOCAL3D._t.place(7.5, 1.5, 0)); await p.waitForTimeout(1200);
    const samp = await p.evaluate(() => new Promise((res) => { const G = window.SHL, S = G.state, out = []; S.t += 3; G._k.emit(); const t0 = performance.now();
      const tick = () => { const s = window.SHL_LOCAL3D._sun.state(); out.push([Math.round(performance.now() - t0), s.fading, s.str, s.dir.map((v) => Math.round(v * 1000) / 1000).join(',')]); if (performance.now() - t0 < 4200) requestAnimationFrame(tick); else res(out); }; tick(); }));
    await p.waitForTimeout(300); const vp = await p.video().path(); await p.context().close();
    fs.renameSync(vp, path.join(OUT, 'sun_fade.webm')); fs.rmSync(vd, { recursive: true, force: true });
    const end = samp.find((s) => !s[1]), swap = samp.find((s) => s[3] !== samp[0][3]);
    extra.fade = { ms_until_done: end && end[0], ms_dir_swap: swap && swap[0], str_at_swap: swap && swap[2], samples: samp.length };
  }
  // FPS：白天沿東西大街（z＝1.5、x −9..9）來回走 20 秒、每趟 4 秒；兩次各開一頁
  const fpsRun = async () => { const m = await open(url + '&fps=1'); await at(m, 10); await m.waitForTimeout(1500);
    const ft = await m.evaluate(() => new Promise((res) => { const t0 = performance.now(); window.SHL_FPS.reset();
      const X = window.SHL_LOCAL3D._x, leg = (k) => { if ((performance.now() - t0) / 1000 >= 20) return res(window.SHL_FPS.text()); X.walkPts(k % 2 ? [[9, 1.5], [-9, 1.5]] : [[-9, 1.5], [9, 1.5]], 4, () => leg(k + 1)); };
      window.SHL_LOCAL3D._t.place(-9, 1.5, 0); leg(0); }));
    const tex = await m.evaluate(() => window.SHL_STAGE3D.renderer().info.memory.textures); await m.context().close(); return [ft, tex]; };
  const f1 = await fpsRun(), f2 = await fpsRun();
  const hd = '※ 雲端 headless Chromium（' + (await browser.version()) + '）、SwiftShader（無顯卡）、畫布 796×520、視窗 1280×720；renderer.info 是整幀各 pass 加總，站定後第三幀（量法同 tests/measure-v2pre.js）。\n';
  let txt = hd + '| 鏡位 | 主角站 | draw call（第 1／2 次） | 三角形 | textures | geometries | 畫得出來的物件 | 靜態鎮 mesh 數 |\n|---|---|---|---|---|---|---|---|\n';
  lap1.forEach(([id, o], i) => { const b = lap2[i][1]; txt += '| ' + id + ' | ' + (o.pc ? o.pc.join(', ') : '—') + ' | ' + o.calls + '／' + b.calls + ' | ' + o.tris + ' | ' + o.tex + '／' + b.tex + ' | ' + o.geo + ' | ' + o.objs + ' | ' + o.statik + ' |\n'; });
  const io = lap1[lap1.length - 1][1];
  txt += '\n室內（鐵鋪）：室內自己的 draw call（室內開－關）＝' + io.inner.diff + '；室內 mesh 數＝' + io.inner.meshes + '\n';
  txt += 'textures 第一圈 V01→V12：' + lap1.slice(0, 12).map((r) => r[1].tex).join(' → ') + '\n';
  txt += 'textures 第二圈 V01→V12：' + lap2.slice(0, 12).map((r) => r[1].tex).join(' → ') + '\n';
  txt += '走路 20 秒後 textures：' + f1[1] + '／' + f2[1] + '\n';
  txt += '靜態鎮 mesh 數（全鎮俯瞰那一格）：' + lap1[12][1].statik + '（定義：場景裡畫得出來、不是人／腳影／剪影／InstancedMesh／粒子／半透明的 mesh）\n';
  if (Object.keys(extra).length) txt += '\n其他：' + JSON.stringify(extra) + '\n';
  if (errs.length) txt += '\nconsole／page error：' + JSON.stringify(errs.slice(0, 10)) + '\n';
  fs.writeFileSync(path.join(OUT, 'measure.txt'), txt);
  const fh = '※ 灰窯鎮白天，主角沿東西大街（z＝1.5、x −9..9）來回走 20 秒，每趟 4 秒，鏡頭跟著、每幀重畫（量法同 tests/measure-v2pre.js）。\n';
  fs.writeFileSync(path.join(OUT, 'fps.txt'), fh + f1[0] + '\n'); fs.writeFileSync(path.join(OUT, 'fps-run2.txt'), fh + f2[0] + '\n');
  console.log(txt + '\n' + f1[0] + '\n---\n' + f2[0]);
  await browser.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
