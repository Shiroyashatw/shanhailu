/* 《山海錄》layout80c 效能證據（PR #58；由 tests/evidence-v2gdtown.js 複製，只換對照 1de5e6b、輸出位置，分區多量 T2 台基南緣，鐵鋪室內多記 shader programs 數）。
 * 用法：node tests/evidence-v2layout80c-perf.js <1de5e6b 的 worktree>   → docs/evidence/v2-layout80c/perf.txt、perf.json
 * ・對照：97fc83c（layout80 結束、80×96）3 次；HEAD（layout80b）3 次；兩邊都走 80×96 主街 r34（z −13.5）。
 * ・鐵鋪室內（layout80b 新加 2D 裝飾一個 mesh）：兩邊各進鐵鋪一次，站定第 3 幀 renderer.info＋站 10 秒 ?fps=1。量法同 tests/evidence-v2redoA1.js：
 *   站定第 3 幀 renderer.info；主角沿主街來回走 20 秒（66×54 主街 z＝0.5；80×96 主街 r34＝z −13.5），?fps=1 的平均／最低／1% low。
 *   另在頁面裡逐幀記時間戳，最慢那一幀記下：第幾秒、主角位置、遊戲時刻、前後 300 ms 內有沒有 30 分鐘批次結算（passTime）、陰影重畫次數。
 * ・HEAD 分區：北坡、稅卡、採集區各站一次（站定 draw calls／三角形）＋各走 6 格（走路中 draw call 最多）；陰影重畫一幀的耗時（同一幀有／沒有 shadowMap 更新，各 10 次取中位數差）。
 * ・燈：uLamp（lampMap）建場景耗時；強制重烘 5 次（關店重烘同一函式；灰窯沒有 A.shut，遊戲裡關店不重烘，見 PR 留言）；uLit（litUpd）耗時記錄。 */
'use strict';
const fs = require('fs'), http = require('http'), path = require('path');
const { chromium } = require('playwright');
const HERE = path.resolve(__dirname, '..'), OUT = path.join(HERE, 'docs/evidence/v2-layout80c'), OLD = path.resolve(process.argv[2] || '.');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.json': 'application/json' };
const serve = (root) => new Promise((res) => { const s = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; fs.readFile(path.join(root, p), (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); }); s.listen(0, '127.0.0.1', () => res(s)); });
const noProbe = () => { let v; Object.defineProperty(window, 'SHL_STAGE3D', { configurable: true, get: () => v, set: (x) => { x.probe = () => {}; v = x; } }); };
const Q = '/index.html?seed=7&fresh=1&origin=drifter&art=3e&fps=1';
const med = (a) => { const b = a.slice().sort((x, y) => x - y); return b[Math.floor(b.length / 2)]; };

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch(), sNew = await serve(HERE), sOld = await serve(OLD), J = { runs: [], zones: [], lamp: null, shadow: null, smith: [] };
  const open = async (srv) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }); await ctx.addInitScript(noProbe);
    const p = await ctx.newPage(); await p.goto('http://127.0.0.1:' + srv.address().port + Q); await p.waitForSelector('[data-testid=town]'); await p.waitForFunction(() => window.SHL_LOCAL3D.on(), null, { timeout: 30000 });
    await p.evaluate(() => { const S = window.SHL.state; S.t = Math.floor(S.t / 1440) * 1440 + 600; window.SHL_TIME._force({ wx: 'clear' }); window.SHL._k.emit(); });
    await p.waitForTimeout(1500); return p;
  };
  const info = (p) => p.evaluate(async () => { const R = window.SHL_STAGE3D.renderer(), X = window.SHL_LOCAL3D._x; for (let i = 0; i < 3; i++) { X.redraw(); await new Promise((r) => requestAnimationFrame(r)); } return { calls: R.info.render.calls, tris: R.info.render.triangles, tex: R.info.memory.textures, geo: R.info.memory.geometries, prog: R.info.programs.length, level: window.SHL_STAGE3D.level(), div: window.SHL_STAGE3D.divNow() }; });
  // 走 20 秒；逐幀記（時間、主角位置、遊戲時刻），批次結算的時間戳另記
  const walk20 = (p, z) => p.evaluate((z) => new Promise((res) => {
    const t0 = performance.now(), X = window.SHL_LOCAL3D._x, K = window.SHL._k, fr = [], pt = [], sun = X.sun && X.sun.stats; window.SHL_FPS.reset();
    const pt0 = K.passTime; K.passTime = function () { pt.push(performance.now() - t0); return pt0.apply(this, arguments); };
    let last = 0; const rec = (now) => { if (last) { const q = X.cur() && X.cur().W.pc.position; fr.push([now - t0, now - last, q ? +q.x.toFixed(1) : null, q ? +q.z.toFixed(1) : null, window.SHL.state.t, sun ? sun.redraw : 0]); } last = now; if (performance.now() - t0 < 20000) requestAnimationFrame(rec); };
    requestAnimationFrame(rec);
    const leg = (k) => { if ((performance.now() - t0) / 1000 >= 20) { K.passTime = pt0; const w = fr.reduce((a, b) => (b[1] > a[1] ? b : a), [0, 0]), near = pt.filter((t) => Math.abs(t - w[0]) < 300); return res({ txt: window.SHL_FPS.text(), worst: { atMs: Math.round(w[0]), dtMs: Math.round(w[1]), x: w[2], z: w[3], gameT: w[4], shRedrawSoFar: w[5], batchNear: near.map(Math.round) }, batches: pt.map(Math.round), frames: fr.length }); } X.walkPts(k % 2 ? [[9, z], [-9, z]] : [[-9, z], [9, z]], 4, () => leg(k + 1)); };
    leg(0);
  }), z);
  const clock = (gt) => { const m = ((gt % 1440) + 1440) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(Math.floor(m % 60)).padStart(2, '0'); };
  let txt = 'layout80c 效能（SwiftShader 無頭 Chromium、1280×720、?art=3e、灰窯鎮白天 10:00；同一台雲端機器、依序量；量法同 docs/evidence/v2-redoA2/perf.txt，路線改走各自的主街）\n';
  for (const [name, srv, z, n] of [['1de5e6b（gdtown 結束，80×96）', sOld, -13.5, 3], ['HEAD（layout80c，80×96）', sNew, -13.5, 3]]) for (let run = 1; run <= n; run++) {
    const wall = new Date().toISOString(), p = await open(srv), I = await info(p), W = await walk20(p, z), I2 = await p.evaluate(() => window.SHL_STAGE3D.renderer().info.memory.textures), g = (re) => (W.txt.match(re) || [])[1];
    const r = { name, run, wall, calls: I.calls, tris: I.tris, tex: I.tex, tex2: I2, geo: I.geo, avg: +g(/平均 FPS：([\d.]+)/), min: +g(/最低 FPS：([\d.]+)/), low1: +g(/1% low：([\d.]+)/), walkMax: +g(/draw call（整幀合計）：\d+（最多 (\d+)）/), level: I.level, div: I.div, worst: W.worst, batches: W.batches, frames: W.frames };
    J.runs.push(r);
    txt += '\n[' + name + '] 第 ' + run + ' 次（' + wall + '）：draw calls ' + r.calls + '、triangles ' + r.tris + '、textures ' + r.tex + '（走完 ' + r.tex2 + '）、geometries ' + r.geo + '；FPS 平均 ' + r.avg + '、最低 ' + r.min + '、1% low ' + r.low1 + '；走路中 draw call 最多 ' + r.walkMax + '；畫質降級 level ' + r.level + '（DIV ' + r.div + '）'
      + '\n    最慢一幀：第 ' + (r.worst.atMs / 1000).toFixed(2) + ' 秒、' + r.worst.dtMs + ' ms、主角 (' + r.worst.x + ', ' + r.worst.z + ')、遊戲時刻 ' + clock(r.worst.gameT) + '；前後 300 ms 內的 30 分批次結算：' + (r.worst.batchNear.length ? r.worst.batchNear.join('、') + ' ms' : '無') + '（這 20 秒共 ' + r.batches.length + ' 次批次，在 ' + r.batches.join('、') + ' ms）\n';
    console.log(name, run, r.avg, r.min, r.low1, r.worst); await p.context().close();
  }
  // ===== 分區（1de5e6b 與 HEAD 各一次）=====
  let p = null;
  for (const [tree, srv] of [['1de5e6b', sOld], ['HEAD', sNew]]) { if (p) await p.context().close(); p = await open(srv);
  for (const [zn, c, r, to] of [['北坡（窯場）', 39, 10, [45, 10]], ['稅卡', 68, 86, [62, 86]], ['採集區', 17, 82, [23, 82]], ['gd12 棚戶營地', 7, 11, [13, 11]], ['gd11 稅卡營地', 70, 88, [64, 88]], ['T2 台基南緣（欄杆）', 9, 45, [15, 45]]]) {
    await p.evaluate(([c, r]) => window.SHL_LOCAL3D._move.teleport(c, r), [c, r]); await p.waitForTimeout(1500);
    const I = await info(p);
    const wk = await p.evaluate(async (to) => { window.SHL_FPS.reset(); const M = window.SHL_LOCAL3D._move; M.goTo([to]); while (M.state().moving) await new Promise((r) => setTimeout(r, 50)); await new Promise((r) => setTimeout(r, 200)); return window.SHL_FPS.text(); }, to);
    const z = { zone: zn, at: [c, r], calls: I.calls, tris: I.tris, walkMax: +(wk.match(/draw call（整幀合計）：\d+（最多 (\d+)）/) || [])[1], walkTrisMax: +(wk.match(/三角形（整幀合計）：\d+（最多 (\d+)）/) || [])[1] || null };
    z.tree = tree; J.zones.push(z); console.log(z);
  } }
  // 陰影重畫一幀的耗時（同一幀有／沒有 shadowMap.needsUpdate）＋燈烘圖
  const SH = await p.evaluate(async () => {
    const S3 = window.SHL_STAGE3D, R = S3.renderer(), L = window.SHL_LOCAL3D, gl = R.getContext(), px = new Uint8Array(4), one = (sh) => { if (sh) S3.shadowNow(); const t = performance.now(); L._t.draw(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - t; };
    const a = [], b = []; for (let i = 0; i < 10; i++) { a.push(one(true)); b.push(one(false)); }
    const W = L._t.W(), X = L._x, re = []; for (let i = 0; i < 5; i++) { const t = performance.now(); const tx = X.lampMap(W); re.push(performance.now() - t); tx.dispose(); }
    return { withSh: a, noSh: b, lampBuild: W.lampMs, lampRebake: re, lit: (X.sun && X.sun.stats.litMs) || [], lights: W.A.lights.length };
  });
  await p.context().close();
  J.shadow = { withMed: med(SH.withSh), noMed: med(SH.noSh), diffMed: med(SH.withSh) - med(SH.noSh), withSh: SH.withSh, noSh: SH.noSh };
  J.lamp = { lights: SH.lights, buildMs: SH.lampBuild, rebakeMs: SH.lampRebake, litMs: SH.lit };
  txt += '\n--- 分區（站定第 3 幀 renderer.info；走 6 格時 ?fps=1 的整幀最多；上限 76）---\n' + J.zones.map((z) => z.tree + '・' + z.zone + ' (' + z.at + ')：站定 draw calls ' + z.calls + '、triangles ' + z.tris + '；走路中 draw call 最多 ' + z.walkMax + (z.walkTrisMax ? '、三角形最多 ' + z.walkTrisMax : '')).join('\n') + '\n';
  txt += '\n--- 陰影重畫（同一幀有／沒有 shadowMap 更新，各 10 次）---\n有：中位數 ' + J.shadow.withMed.toFixed(1) + ' ms；沒有：中位數 ' + J.shadow.noMed.toFixed(1) + ' ms；差＝陰影重畫約 ' + J.shadow.diffMed.toFixed(1) + ' ms\n';
  txt += '\n--- 燈（' + J.lamp.lights + ' 盞進 A.lights）---\nuLamp（lampMap）建場景：' + J.lamp.buildMs.map((v) => v.toFixed(1)).join('、') + ' ms；強制重烘 5 次（＝關店重烘同一函式）：' + J.lamp.rebakeMs.map((v) => v.toFixed(1)).join('、') + ' ms\nuLit（litUpd）：' + (J.lamp.litMs.length ? J.lamp.litMs.map((q) => q[0] + '/' + q[1] + ' ' + q[2].toFixed(2) + ' ms').join('、') : '本輪沒有觸發（只在鐵鋪室內 shell 有）') + '\n';
  // ===== 鐵鋪室內（兩邊各一次）=====
  for (const [name, srv] of [['1de5e6b', sOld], ['HEAD', sNew]]) {
    const q = await open(srv);
    await q.evaluate(() => window.SHL_LOCAL3D._move.teleport(69, 48)); await q.waitForTimeout(300);
    await q.evaluate(() => window.SHL_LOCAL3D._move.goTo([[69, 45]]));
    await q.waitForFunction(() => window.SHL_LOCAL3D._shop && window.SHL_LOCAL3D._shop.state().open, null, { timeout: 15000 }); await q.waitForTimeout(1500);
    const I = await info(q), f = await q.evaluate(async () => { window.SHL_FPS.reset(); await new Promise((r) => setTimeout(r, 10000)); return window.SHL_FPS.text(); }), g = (re) => +(f.match(re) || [])[1];
    const r = { name, calls: I.calls, tris: I.tris, tex: I.tex, geo: I.geo, prog: I.prog, avg: g(/平均 FPS：([\d.]+)/), min: g(/最低 FPS：([\d.]+)/), low1: g(/1% low：([\d.]+)/) };
    J.smith.push(r); console.log(r); await q.context().close();
  }
  txt += '\n--- 鐵鋪室內（站定第 3 幀 renderer.info；站 10 秒 ?fps=1）---\n' + J.smith.map((r) => r.name + '：draw calls ' + r.calls + '、triangles ' + r.tris + '、textures ' + r.tex + '、geometries ' + r.geo + '、shader programs ' + r.prog + '；FPS 平均 ' + r.avg + '、最低 ' + r.min + '、1% low ' + r.low1).join('\n') + '\n';
  fs.writeFileSync(path.join(OUT, 'perf.txt'), txt); fs.writeFileSync(path.join(OUT, 'perf.json'), JSON.stringify(J, null, 1)); console.log(txt);
  await browser.close(); sNew.close(); sOld.close();
})().catch((e) => { console.error(e); process.exit(1); });
