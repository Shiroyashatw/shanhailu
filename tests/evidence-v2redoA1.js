/* 《山海錄》v2 大關② redoA1 效能證據：FPS／draw calls 各兩次（HEAD 與 0f59618 同環境；量法同 tests/evidence-v2move3.js：站定第 3 幀 renderer.info；?fps=1，主角沿主街 x −9..9 來回走 20 秒）
 * 用法：node tests/evidence-v2redoA1.js <0f59618 的 worktree>   → docs/evidence/v2-redoA1/perf.txt
 *       node tests/evidence-v2redoA1.js <舊版 worktree> <輸出目錄> <舊版標籤> <新版標籤>（redoA2 起沿用同一量法）
 * SwiftShader 無頭、1280×720、?art=3e。 */
'use strict';
const fs = require('fs'), http = require('http'), path = require('path');
const { chromium } = require('playwright');
const HERE = path.resolve(__dirname, '..'), OUT = path.resolve(process.argv[3] || path.join(HERE, 'docs/evidence/v2-redoA1')), OLD = path.resolve(process.argv[2] || '.');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.json': 'application/json' };
const serve = (root) => new Promise((res) => { const s = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; fs.readFile(path.join(root, p), (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); }); s.listen(0, '127.0.0.1', () => res(s)); });
const noProbe = () => { let v; Object.defineProperty(window, 'SHL_STAGE3D', { configurable: true, get: () => v, set: (x) => { x.probe = () => {}; v = x; } }); };
const Q = '/index.html?seed=7&fresh=1&origin=drifter&art=3e&fps=1';

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch(), sNew = await serve(HERE), sOld = await serve(OLD);
  const open = async (srv) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }); await ctx.addInitScript(noProbe);
    const p = await ctx.newPage(); await p.goto('http://127.0.0.1:' + srv.address().port + Q); await p.waitForSelector('[data-testid=town]'); await p.waitForFunction(() => window.SHL_LOCAL3D.on(), null, { timeout: 30000 });
    await p.evaluate(() => { const S = window.SHL.state; S.t = Math.floor(S.t / 1440) * 1440 + 600; window.SHL_TIME._force({ wx: 'clear' }); window.SHL._k.emit(); });
    await p.waitForTimeout(1500); return p;
  };
  const info = (p) => p.evaluate(async () => { const R = window.SHL_STAGE3D.renderer(), X = window.SHL_LOCAL3D._x; for (let i = 0; i < 3; i++) { X.redraw(); await new Promise((r) => requestAnimationFrame(r)); } return { calls: R.info.render.calls, tris: R.info.render.triangles, tex: R.info.memory.textures, geo: R.info.memory.geometries, level: window.SHL_STAGE3D.level(), div: window.SHL_STAGE3D.divNow() }; });
  const walk20 = (p) => p.evaluate(() => new Promise((res) => { const t0 = performance.now(); window.SHL_FPS.reset(); const X = window.SHL_LOCAL3D._x, leg = (k) => { if ((performance.now() - t0) / 1000 >= 20) return res(window.SHL_FPS.text()); X.walkPts(k % 2 ? [[9, 0.5], [-9, 0.5]] : [[-9, 0.5], [9, 0.5]], 4, () => leg(k + 1)); }; leg(0); }));
  let txt = path.basename(OUT).replace('v2-', '') + ' 效能（SwiftShader 無頭 Chromium、1280×720、?art=3e、灰窯鎮白天 10:00；同一台雲端機器、依序量、每組 2 次；量法同 docs/evidence/v2-move3/perf.txt）\n';
  for (const [name, srv] of [[process.argv[4] || '0f59618（PR #58 前一個 HEAD）', sOld], [process.argv[5] || 'HEAD（redoA1）', sNew]]) for (let run = 1; run <= 2; run++) {
    const p = await open(srv), I = await info(p), ft = await walk20(p), I2 = await p.evaluate(() => window.SHL_STAGE3D.renderer().info.memory.textures), g = (re) => (ft.match(re) || [])[1];
    txt += '\n[' + name + '] 第 ' + run + ' 次：draw calls ' + I.calls + '、triangles ' + I.tris + '、textures ' + I.tex + '（走完 ' + I2 + '）、geometries ' + I.geo + '；FPS 平均 ' + g(/平均 FPS：([\d.]+)/) + '、最低 ' + g(/最低 FPS：([\d.]+)/) + '、1% low ' + g(/1% low：([\d.]+)/) + '；走路中 draw call 最多 ' + g(/draw call（整幀合計）：\d+（最多 (\d+)）/) + '；畫質降級 level ' + I.level + '（DIV ' + I.div + '）\n';
    console.log(name, run, I, g(/平均 FPS：([\d.]+)/), g(/1% low：([\d.]+)/)); await p.context().close();
  }
  fs.writeFileSync(path.join(OUT, 'perf.txt'), txt); console.log(txt);
  await browser.close(); sNew.close(); sOld.close();
})().catch((e) => { console.error(e); process.exit(1); });
