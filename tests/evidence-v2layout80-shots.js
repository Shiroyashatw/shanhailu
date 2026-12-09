/* 《山海錄》layout80 截圖證據（PR #58；SwiftShader 無頭 Chromium、1280×720）→ docs/evidence/v2-layout80/
 * 用法：node tests/evidence-v2layout80-shots.js
 * (A) 基準：不帶 3e（&art=3&fx=0）灰窯鎮 5 個時刻，各截 新基準（main＋e943e5d，tests/lib-base.js）與 HEAD → base_*.png、head_*.png（10 張）；
 *     逐像素數差：HEAD 對新基準、HEAD 對 main（6b3a9a6）→ baseline.txt。
 * (B)–(E) ?art=3e：鎮上白天／黃昏／夜、稅卡、採集帶（白天、夜、夜灰階）、鐵鋪室內（對照 v2.2 預覽圖）、夜裡 7 棟影子、巡邏（4 幀＋軌跡）。 */
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const { execSync } = require('child_process');
const { chromium } = require('playwright');
const { baseTree, MAIN } = require('./lib-base');
const ROOT = path.resolve(__dirname, '..'), OUT = path.join(ROOT, 'docs/evidence/v2-layout80');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.json': 'application/json' };
const serve = (rev) => new Promise((res) => { const cache = {}; const s = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/old.html'; const rel = p.slice(1);
  try { if (!(rel in cache)) cache[rel] = rev ? execSync('git show ' + rev + ':' + rel.replace(/^old\.html$/, 'index.html'), { cwd: ROOT, maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'ignore'] }) : fs.readFileSync(path.join(ROOT, rel)); } catch (e) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(cache[rel]); }); s.listen(0, '127.0.0.1', () => res(s)); });
const noProbe = () => { let v; Object.defineProperty(window, 'SHL_STAGE3D', { configurable: true, get: () => v, set: (x) => { x.probe = () => {}; v = x; } }); };

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch(), sH = await serve(), sB = await serve(baseTree()), sM = await serve(MAIN);
  const open = async (srv, q) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }); await ctx.addInitScript(noProbe);
    const p = await ctx.newPage(); await p.goto('http://127.0.0.1:' + srv.address().port + '/old.html?seed=7&fresh=1&origin=drifter' + q); await p.waitForSelector('[data-testid=town]');
    await p.waitForFunction(() => window.SHL_LOCAL3D.on(), null, { timeout: 30000 }); return p;
  };
  const setT = (p, h, wx) => p.evaluate(([h, wx]) => { const G = window.SHL, S = G.state; S.t = Math.floor(S.t / 1440) * 1440 + Math.round(h * 60); window.SHL_TIME._force({ wx: wx || 'clear' }); S.loc = 'huiyao'; S.townTab = null; S.overlay = null; S.scene = 'town'; G._k.emit(); }, [h, wx]);
  // 逐像素數差（在頁面裡畫兩張圖比 RGBA）
  const pd = await (await browser.newContext()).newPage();
  const ndiff = (a, b) => pd.evaluate(async ([a, b]) => { const ld = (s) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = 'data:image/png;base64,' + s; }); const [x, y] = await Promise.all([ld(a), ld(b)]);
    const g = (i) => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const k = c.getContext('2d'); k.drawImage(i, 0, 0); return k.getImageData(0, 0, i.width, i.height).data; }; const A = g(x), B = g(y); let n = 0; for (let j = 0; j < A.length; j += 4) if (A[j] !== B[j] || A[j + 1] !== B[j + 1] || A[j + 2] !== B[j + 2] || A[j + 3] !== B[j + 3]) n++; return n; }, [a.toString('base64'), b.toString('base64')]);

  // ===== (A) 基準 =====
  let txt = '(A) 像素基準：不帶 3e（&art=3&fx=0）灰窯鎮整頁 1280×720；新基準＝main 6b3a9a6 ＋ e943e5d 的 js（不含 stage3d_e3_hint.js、stage3d_e3_town.js；tree ' + baseTree() + '）\n時刻 | HEAD 對新基準（差幾 px） | HEAD 對 main（差幾 px）\n';
  const [pH, pB, pM] = [await open(sH, '&art=3&fx=0'), await open(sB, '&art=3&fx=0'), await open(sM, '&art=3&fx=0')];
  for (const [h, wx, nm] of [[6, 'clear', 'dawn'], [10, 'clear', 'day'], [18, 'clear', 'dusk'], [22, 'clear', 'night'], [10, 'rain', 'rain']]) {
    const s = []; for (const p of [pH, pB, pM]) { await setT(p, h, wx); await p.waitForTimeout(400); s.push(await p.screenshot()); }
    fs.writeFileSync(path.join(OUT, 'head_' + nm + '.png'), s[0]); fs.writeFileSync(path.join(OUT, 'base_' + nm + '.png'), s[1]);
    const dB = await ndiff(s[0], s[1]), dM = await ndiff(s[0], s[2]); txt += nm + '（' + h + ':00 ' + wx + '）| ' + dB + ' | ' + dM + '\n'; console.log(nm, dB, dM);
  }
  for (const p of [pH, pB, pM]) await p.context().close();
  fs.writeFileSync(path.join(OUT, 'baseline.txt'), txt);

  // ===== (B)–(E) ?art=3e =====
  const p = await open(sH, '&art=3e');
  const tp = async (c, r, h, wx) => { await setT(p, h, wx); await p.evaluate(([c, r]) => { const M = window.SHL_LOCAL3D._move; M.cancel(); let best = null; for (let d = 0; d < 8 && !best; d++) for (let dz = -d; dz <= d && !best; dz++) for (let dx = -d; dx <= d && !best; dx++) if (M.okCell(c + dx, r + dz)) best = [c + dx, r + dz]; M.teleport(best[0], best[1]); }, [c, r]); await p.waitForTimeout(1500); };
  const shot = (n) => p.screenshot({ path: path.join(OUT, n + '.png') });
  for (const [h, n] of [[10, 'town_day'], [18.2, 'town_dusk'], [22, 'town_night']]) { await tp(39, 40, h); await shot(n); }
  await tp(70, 86, 10); await shot('toll_day'); await tp(70, 86, 22); await shot('toll_night');
  await tp(17, 85, 10); await shot('gather_day'); await tp(17, 85, 22); await shot('gather_night');
  await p.evaluate(() => { document.documentElement.style.filter = 'grayscale(1)'; }); await p.waitForTimeout(200); await shot('gather_night_gray'); await p.evaluate(() => { document.documentElement.style.filter = ''; });
  for (const [id, c, r] of [['hy_market', 10, 34], ['H1', 10, 67], ['hy_smith', 69, 50], ['H6', 69, 67], ['kiln_1', 22, 9], ['kiln_3', 64, 9], ['forgeshed', 71, 54]]) { await tp(c, r, 22); await shot('night_shadow_' + id); }
  // 鐵鋪室內（白天、開店）＋預覽圖
  await tp(69, 48, 10); await p.evaluate(() => window.SHL_LOCAL3D._move.goTo([[69, 45]]));
  for (let i = 0; i < 80 && !(await p.evaluate(() => !window.SHL_LOCAL3D._move.state().moving && window.SHL_LOCAL3D._shop.state().open)); i++) await p.waitForTimeout(100);
  await p.waitForTimeout(800); await shot('smith_interior');
  fs.copyFileSync(path.join(ROOT, 'docs/handoff/layout80/interior-smith-dressing-12x10-v2.2.png'), path.join(OUT, 'smith_preview_v2.2.png'));
  await p.context().close();
  // 巡邏：Geff 2，4 幀（各隔 1.5 秒）＋ 10 秒軌跡（每 0.1 秒）
  const q = await open(sH, '&art=3e'); await q.evaluate(async () => { const G = window.SHL, S = G.state; S.t = Math.floor(S.t / 1440) * 1440 + 600; window.SHL_TIME._force({ wx: 'clear' }); S.world.towns.huiyao.Geff = 2; S.scene = 'map'; G._k.emit(); await new Promise((r) => setTimeout(r, 400)); S.scene = 'town'; G._k.emit(); });
  await q.waitForTimeout(1500);
  const trace = [];
  for (let k = 0; k < 4; k++) {
    const w = await q.evaluate(() => window.SHL_FOLK.state().walkers.filter((x) => x.kind === 'patrol')[0]);
    await q.evaluate(([x, z]) => window.SHL_LOCAL3D._move.teleport(Math.round(x + 40 + 3), Math.round(z + 48)), [w.x, w.z]).catch(() => {});
    await q.waitForTimeout(300); await q.screenshot({ path: path.join(OUT, 'patrol_' + (k + 1) + '.png') });
    for (let i = 0; i < 15; i++) { trace.push(await q.evaluate(() => [Math.round(performance.now()), window.SHL_FOLK.state().walkers.filter((x) => x.kind === 'patrol').map((x) => [x.x, x.z, x.ph && +x.ph.toFixed(3)])])); await q.waitForTimeout(100); }
  }
  let vmax = 0; for (let i = 1; i < trace.length; i++) trace[i][1].forEach((w, k) => { const a = trace[i - 1][1][k]; if (a) vmax = Math.max(vmax, Math.hypot(w[0] - a[0], w[1] - a[1]) / ((trace[i][0] - trace[i - 1][0]) / 1000)); });
  fs.writeFileSync(path.join(OUT, 'patrol_trace.json'), JSON.stringify({ note: '巡邏 2 人（Geff 2）每 0.1 秒的位置（世界座標 x,z）與環線相位 ph；最大速度（格／秒）', vmax: +vmax.toFixed(2), trace }));
  console.log('patrol vmax', vmax.toFixed(2));
  await q.context().close(); await pd.context().close();
  await browser.close(); sH.close(); sB.close(); sM.close();
})().catch((e) => { console.error(e); process.exit(1); });
