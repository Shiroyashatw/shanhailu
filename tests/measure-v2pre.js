/* 《山海錄》v2 前置：合批前後同一量法（同 tests/e2e-stage1b2b.js --shots／--measure，SwiftShader 無頭）。
 * 用法：node tests/measure-v2pre.js [輸出資料夾] [--root <要量的 repo 根>]（--root 給舊 commit 的 worktree 用；預設本 repo）
 * 量：V01–V12（TA README §5）、全鎮俯瞰、鐵鋪室內（室內開／關差幾個 draw call）、白天東西大街走 20 秒的 FPS；
 *   V01→V12 走兩圈，第二圈記 textures，看是否單調增加。寫 <輸出>/measure.txt、fps.txt、截圖。 */
'use strict';
const fs = require('fs'), http = require('http'), path = require('path');
const { chromium } = require('playwright');
const ai = process.argv.indexOf('--root');
const ROOT = ai > 0 ? path.resolve(process.argv[ai + 1]) : path.resolve(__dirname, '..');
const OUT = path.resolve(process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : path.join(__dirname, '../docs/evidence/v2-pre'));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.json': 'application/json' };
const serve = () => new Promise((res) => { const s = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; const f = path.join(ROOT, p); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); }); s.listen(0, '127.0.0.1', () => res(s)); });
const noProbe = () => { let v; Object.defineProperty(window, 'SHL_STAGE3D', { configurable: true, get: () => v, set: (x) => { x.probe = () => {}; v = x; } }); };
const at = (page, hour) => page.evaluate((hour) => { const G = window.SHL, S = G.state; S.t = Math.floor(S.t / 1440) * 1440 + hour * 60; window.SHL_TIME._force({ wx: 'clear' }); S.loc = 'huiyao'; S.townTab = null; S.street = null; S.overlay = null; S.scene = 'town'; G._k.emit(); }, hour);

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = await serve(), url = 'http://127.0.0.1:' + srv.address().port + '/index.html?seed=7&fresh=1&origin=drifter&art=3e';
  const browser = await chromium.launch();
  const open = async (u) => { const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }); await ctx.addInitScript(noProbe); const p = await ctx.newPage(); await p.goto(u); await p.waitForSelector('[data-testid=town]'); await p.waitForFunction(() => window.SHL_LOCAL3D.on(), null, { timeout: 30000 }); return p; };
  const q = await open(url + '&fx=0'), LY = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/stage1/huiyao-44x36-layout.json'), 'utf8'));
  const info = () => q.evaluate(() => { const L = window.SHL_LOCAL3D, R = window.SHL_STAGE3D.renderer(); L._t.draw(); L._t.draw(); R.info.autoReset = false; R.info.reset(); L._t.draw(); const o = { calls: R.info.render.calls, tris: R.info.render.triangles, tex: R.info.memory.textures, geo: R.info.memory.geometries }; R.info.autoReset = true; L._t.draw(); return o; });
  const HOUR = { day: 10, dusk: 18, night: 22 }, rows = [], lap2 = [];
  const shot = async (v, png) => {
    const tw = v.target_world, hour = v.id === 'V04' ? 22 : HOUR[v.mood] || 10;
    await at(q, hour); await q.waitForTimeout(200);
    await q.evaluate(([x, z]) => { const L = window.SHL_LOCAL3D, E = L._e3, IN = L._shop.data, C = [];
      IN.walk.cells.forEach(([i, j]) => C.push([31 + i, 21 + j])); for (let r = 0; r < 36; r++) for (let c = 0; c < 44; c++) if (E.walkable(c, r)) C.push([c, r]);
      const b = C.map((q) => [q[0] - 21.5, q[1] - 17.5]).sort((a, b) => Math.hypot(a[0] - x, a[1] - z) - Math.hypot(b[0] - x, b[1] - z))[0];
      L._t.place(b[0], b[1], 0); L._t.W().pcAt = { loc: 'huiyao', p: b }; L._e3.settle(); L._shop.sync(); window.__pcAt = b; }, [tw[0], tw[2]]);
    if (v.id === 'V04') await q.evaluate(() => window.SHL_LOCAL3D._e3.door('half'));
    await q.waitForTimeout(150); const o = await info(); o.pc = await q.evaluate(() => window.__pcAt);
    if (png) await q.screenshot({ path: path.join(OUT, v.id + '_' + v.mood + '.png') });
    if (v.id === 'V04') await q.evaluate(() => window.SHL_LOCAL3D._e3.door(null));
    return o;
  };
  for (const v of LY.camera_shots) rows.push([v.id, await shot(v, true)]);
  for (const v of LY.camera_shots) lap2.push((await shot(v, false)).tex);
  await at(q, 10);
  await q.evaluate(() => { const A = window.SHL_STAGE3D_DATA.AREA.huiyao; A._o = A.cam.ortho; A._b = A.camBox; A.cam.ortho = 22; A.camBox = null; window.SHL_LOCAL3D._t.place(-1, 0.5, 0); });
  const ov = await info(); await q.screenshot({ path: path.join(OUT, 'town_day_overview.png') }); rows.push(['全鎮俯瞰', ov]);
  await q.evaluate(() => { const A = window.SHL_STAGE3D_DATA.AREA.huiyao; A.cam.ortho = A._o; A.camBox = A._b; window.SHL_LOCAL3D._t.place(2.5, 1.5, 0); });
  // 室內：走進石記鐵鋪站定；室內開／關的 draw call 差＝室內自己的 call
  await at(q, 14);
  await q.evaluate(() => { const L = window.SHL_LOCAL3D, sh = L._e3.shell(); L._t.place(sh.inPt[0], sh.inPt[1], 0); L._t.W().pcAt = { loc: 'huiyao', p: sh.inPt }; L._e3.settle(); L._shop.sync(); });
  await q.waitForTimeout(150); const io = await info();
  io.inner = await q.evaluate(() => { const L = window.SHL_LOCAL3D, R = window.SHL_STAGE3D.renderer(), I = L._t.W().shell.inner, m = () => { R.info.autoReset = false; R.info.reset(); L._t.draw(); const k = R.info.render.calls; R.info.autoReset = true; return k; }; const a = m(); I.visible = false; const b = m(); I.visible = true; L._t.draw(); let n = 0; I.traverse((o) => { if (o.isMesh) n++; }); return { diff: a - b, meshes: n }; });
  await q.screenshot({ path: path.join(OUT, 'interior_smith.png') }); rows.push(['室內（鐵鋪）', io]);
  await q.context().close();
  // FPS：白天沿東西大街（z＝1.5、x −9..9）來回走 20 秒、每趟 4 秒
  const m = await open(url + '&fps=1'); await at(m, 10); await m.waitForTimeout(1500);
  const ft = await m.evaluate(() => new Promise((res) => { const t0 = performance.now(); window.SHL_FPS.reset();
    const X = window.SHL_LOCAL3D._x, leg = (k) => { if ((performance.now() - t0) / 1000 >= 20) return res(window.SHL_FPS.text()); X.walkPts(k % 2 ? [[9, 1.5], [-9, 1.5]] : [[-9, 1.5], [9, 1.5]], 4, () => leg(k + 1)); };
    window.SHL_LOCAL3D._t.place(-9, 1.5, 0); leg(0); }));
  const walkTex = await m.evaluate(() => window.SHL_STAGE3D.renderer().info.memory.textures);
  await m.context().close();
  let txt = '※ 雲端 headless Chromium（' + (await browser.version()) + '）、SwiftShader（無顯卡）、畫布 796×520、視窗 1280×720；renderer.info 是整幀各 pass 加總，站定後第三幀（量法同 tests/e2e-stage1b2b.js --shots）。\n' +
    '| 鏡位 | 主角站 | draw call | 三角形 | textures | geometries |\n|---|---|---|---|---|---|\n';
  rows.forEach(([id, o]) => { txt += '| ' + id + ' | ' + (o.pc ? o.pc.join(', ') : '—') + ' | ' + o.calls + ' | ' + o.tris + ' | ' + o.tex + ' | ' + o.geo + ' |\n'; });
  txt += '\n室內（鐵鋪）：室內自己的 draw call（室內開－關）＝' + io.inner.diff + '；室內 mesh 數＝' + io.inner.meshes + '\n';
  txt += 'textures 第一圈 V01→V12：' + rows.slice(0, 12).map((r) => r[1].tex).join(' → ') + '\n';
  txt += 'textures 第二圈 V01→V12：' + lap2.join(' → ') + '\n';
  txt += '走路 20 秒後 textures：' + walkTex + '\n';
  fs.writeFileSync(path.join(OUT, 'measure.txt'), txt);
  fs.writeFileSync(path.join(OUT, 'fps.txt'), '※ 灰窯鎮白天，主角沿東西大街（z＝1.5、x −9..9）來回走 20 秒，每趟 4 秒，鏡頭跟著、每幀重畫（量法同 tests/e2e-stage1b2b.js --measure）。\n' + ft + '\n');
  console.log(txt + '\n' + ft);
  await browser.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
