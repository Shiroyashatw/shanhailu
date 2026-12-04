/* 《山海錄》v2 大關②證據：效能兩次對照、66×54 俯視疊圖（對 TA tanyao-66x54-layout.png）、N1–N3 修前／修後、點地＋WASD 短影片。
 * 用法：node tests/evidence-v2move.js <738c707 的 worktree> <修前（#53＋#55 合併 239773e）的 worktree>
 * 寫到 docs/evidence/v2-move/。SwiftShader 無頭、1280×720。 */
'use strict';
const fs = require('fs'), http = require('http'), path = require('path');
const { chromium } = require('playwright');
const HERE = path.resolve(__dirname, '..'), OUT = path.join(HERE, 'docs/evidence/v2-move');
const [OLD, PRE] = process.argv.slice(2).map((p) => path.resolve(p));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.json': 'application/json' };
const serve = (root) => new Promise((res) => { const s = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; fs.readFile(path.join(root, p), (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); }); s.listen(0, '127.0.0.1', () => res(s)); });
const noProbe = () => { let v; Object.defineProperty(window, 'SHL_STAGE3D', { configurable: true, get: () => v, set: (x) => { x.probe = () => {}; v = x; } }); };
const Q = '/index.html?seed=7&fresh=1&origin=drifter&art=3e';

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const open = async (srv, q, vid) => {
    const ctx = await browser.newContext(Object.assign({ viewport: { width: 1280, height: 720 } }, vid ? { recordVideo: { dir: OUT, size: { width: 1280, height: 720 } } } : {})); await ctx.addInitScript(noProbe);
    const p = await ctx.newPage(); await p.goto('http://127.0.0.1:' + srv.address().port + Q + q); await p.waitForSelector('[data-testid=town]'); await p.waitForFunction(() => window.SHL_LOCAL3D.on(), null, { timeout: 30000 });
    await p.evaluate(() => { const S = window.SHL.state; S.t = Math.floor(S.t / 1440) * 1440 + 10 * 60; window.SHL_TIME._force({ wx: 'clear' }); window.SHL._k.emit(); });
    await p.waitForTimeout(1500); return p;
  };
  const sNew = await serve(HERE), sOld = await serve(OLD), sPre = await serve(PRE);

  // ===== 效能：站定第三幀 renderer.info＋沿主街來回走 20 秒的 FPS（兩次） =====
  const SETS = [['738c707（#53，44×36）', sOld, '', 1.5], ['HEAD（66×54，預設）', sNew, '', 0.5], ['HEAD（&lay=44 回歸模式）', sNew, '&lay=44', 1.5]];
  let txt = '大關② 效能（SwiftShader 無頭 Chromium、1280×720、灰窯鎮白天 10:00；同一台雲端機器、依序量、每組 2 次）\n量法：站定後第 3 幀 renderer.info（draw calls、triangles、textures）；FPS＝?fps=1 面板，主角沿主街 x −9..9 來回走 20 秒（X.walkPts，兩邊同一個方法）。\n';
  for (const [name, srv, q, z] of SETS) for (let run = 1; run <= 2; run++) {
    const p = await open(srv, q + '&fps=1');
    const info = await p.evaluate(async () => { const R = window.SHL_STAGE3D.renderer(), X = window.SHL_LOCAL3D._x; for (let i = 0; i < 3; i++) { X.redraw(); await new Promise((r) => requestAnimationFrame(r)); } return { calls: R.info.render.calls, tris: R.info.render.triangles, tex: R.info.memory.textures, geo: R.info.memory.geometries }; });
    const ft = await p.evaluate((z) => new Promise((res) => { const t0 = performance.now(); window.SHL_FPS.reset(); const X = window.SHL_LOCAL3D._x, leg = (k) => { if ((performance.now() - t0) / 1000 >= 20) return res(window.SHL_FPS.text()); X.walkPts(k % 2 ? [[9, z], [-9, z]] : [[-9, z], [9, z]], 4, () => leg(k + 1)); }; leg(0); }), z);
    const g = (re) => (ft.match(re) || [])[1];
    txt += '\n[' + name + '] 第 ' + run + ' 次：draw calls ' + info.calls + '、triangles ' + info.tris + '、textures ' + info.tex + '、geometries ' + info.geo + '；FPS 平均 ' + g(/平均 FPS：([\d.]+)/) + '、最低 ' + g(/最低 FPS：([\d.]+)/) + '、1% low ' + g(/1% low：([\d.]+)/) + '；走路中 draw call 最多 ' + g(/draw call（整幀合計）：\d+（最多 (\d+)）/) + '\n';
    console.log(name, run, info, g(/平均 FPS：([\d.]+)/));
    await p.context().close();
  }
  fs.writeFileSync(path.join(OUT, 'perf.txt'), txt);

  // ===== 66×54 俯視疊圖：遊戲畫面（俯視正交、12 px／格）疊在 TA 預覽上；逐棟列建築框與門的差 =====
  const p = await open(sNew, '&fx=0');
  const top = await p.evaluate(() => {
    const X = window.SHL_LOCAL3D._x, W = X.cur().W, T = X.T(), R = window.SHL_STAGE3D.renderer(), A = W.A, LY = A.lay44, [OX, OZ] = A.gO, PX = 12, w = 66 * PX, h = 54 * PX;
    const cam = new T.OrthographicCamera(-33, 33, 27, -27, 0.1, 200); cam.position.set(0, 100, 0); cam.up.set(0, 0, -1); cam.lookAt(0, 0, 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const rt = new T.WebGLRenderTarget(w, h); R.setRenderTarget(rt); R.render(W.scene, cam); const b = new Uint8Array(w * h * 4); R.readRenderTargetPixels(rt, 0, 0, w, h, b); R.setRenderTarget(null);
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'), im = g.createImageData(w, h);
    for (let y = 0; y < h; y++) im.data.set(b.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); g.putImageData(im, 0, 0);
    const pxX = (x) => (x + OX) * PX, pxZ = (z) => (z + OZ) * PX, rows = [];
    LY.buildings.forEach((bd) => {
      const bx = W.boxes[bd.id], B = A.blds[bd.id], f = bd.footprint, E = bd.facing === 'E';
      const lay = [f.c0 * PX, f.r0 * PX, (f.c0 + f.w) * PX, (f.r0 + f.d) * PX], got = bx ? [pxX(bx[0]), pxZ(bx[2]), pxX(bx[3]), pxZ(bx[5])] : null;
      const dw = E ? [B.x + B.d / 2, B.z - B.dx] : [B.x + B.dx, B.z + B.d / 2], dl = bd.door.world_center;
      rows.push({ id: bd.id, name: bd.name, lay, got, dBox: got ? got.map((v, i) => Math.round((v - lay[i]) * 10) / 10) : null, door: [Math.round((pxX(dw[0]) - pxX(dl[0])) * 10) / 10, Math.round((pxZ(dw[1]) - pxZ(dl[1])) * 10) / 10] });
    });
    const gm = A.gmat === LY.ground_material, st = LY.streets;
    return { png: cv.toDataURL(), rows, gmSame: gm, streets: Object.keys(st).map((k) => [k, st[k]]) };
  });
  fs.writeFileSync(path.join(OUT, 'overlay_topdown_game.png'), Buffer.from(top.png.split(',')[1], 'base64'));
  // 疊圖：TA 預覽的地圖區＝(16,36) 起 792×648（12 px／格）；遊戲俯視半透明疊上去，並畫出每棟的佈局框（黃）
  const comp = await p.evaluate(async ([ta, game, rows]) => {
    const ld = (s) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = s; });
    const a = await ld(ta), b = await ld(game), cv = document.createElement('canvas'); cv.width = a.width; cv.height = a.height; const g = cv.getContext('2d');
    g.drawImage(a, 0, 0); g.globalAlpha = 0.5; g.drawImage(b, 16, 36); g.globalAlpha = 1; g.strokeStyle = '#ffe000'; g.lineWidth = 1;
    rows.forEach((r) => { if (r.got) g.strokeRect(16 + r.got[0] + 0.5, 36 + r.got[1] + 0.5, r.got[2] - r.got[0] - 1, r.got[3] - r.got[1] - 1); });
    return cv.toDataURL();
  }, ['data:image/png;base64,' + fs.readFileSync(path.join(HERE, 'data/stage1/tanyao-66x54-layout.png')).toString('base64'), top.png, top.rows]);
  fs.writeFileSync(path.join(OUT, 'overlay_vs_layout.png'), Buffer.from(comp.split(',')[1], 'base64'));
  let ov = '66×54 疊圖：遊戲俯視（正交、正上方、12 px／格＝TA 預覽同比例）疊在 data/stage1/tanyao-66x54-layout.png 的地圖區（左上 (16,36)）。\n檔案：overlay_topdown_game.png（遊戲單獨）、overlay_vs_layout.png（疊合 50%；黃框＝遊戲裡建築的點擊／碰撞框 W.boxes）。\n';
  ov += '逐棟：佈局框＝JSON footprint×12；遊戲框＝W.boxes（世界座標→同一個 px）；差＝遊戲−佈局（左、上、右、下，px）；門＝遊戲門中心−JSON door.world_center（x、z，px）。\n';
  top.rows.forEach((r) => { ov += r.id + '（' + r.name + '）：框差 ' + JSON.stringify(r.dBox) + '；門差 ' + JSON.stringify(r.door) + '\n'; });
  ov += '道路：地面材質逐格＝JSON ground_material（' + (top.gmSame ? '同一份陣列，差 0 px' : '不同') + '）；街道矩形 ' + JSON.stringify(top.streets) + '。\n';
  ov += '直式 390×844 版面：無（主畫面只有桌機 1280×720）。\n';
  fs.writeFileSync(path.join(OUT, 'overlay.txt'), ov);
  await p.context().close();

  // ===== N1–N3 修前（239773e：#53＋#55 合併）／修後（HEAD &lay=44，同一畫面） =====
  const side = async (pa, pb, name) => {
    const a = await pa.screenshot(), b = await pb.screenshot();
    const d = await pb.evaluate(async ([a, b]) => { const ld = (s) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = s; }); const x = await ld(a), y = await ld(b), cv = document.createElement('canvas'); cv.width = 1600; cv.height = 560; const g = cv.getContext('2d'); g.fillStyle = '#111'; g.fillRect(0, 0, 1600, 560); g.drawImage(x, 253, 0, 796, 540, 0, 20, 796, 540); g.drawImage(y, 253, 0, 796, 540, 804, 20, 796, 540); g.fillStyle = '#fff'; g.font = '16px serif'; g.fillText('修前 239773e（#53＋#55）', 8, 16); g.fillText('修後 HEAD（&lay=44）', 812, 16); return cv.toDataURL(); }, ['data:image/png;base64,' + a.toString('base64'), 'data:image/png;base64,' + b.toString('base64')]);
    fs.writeFileSync(path.join(OUT, name), Buffer.from(d.split(',')[1], 'base64'));
  };
  const pa = await open(sPre, '&fx=0'), pb = await open(sNew, '&lay=44&fx=0');
  for (const pg of [pa, pb]) await pg.evaluate(() => { window.SHL_LOCAL3D._hint.p2(true); });
  await pa.waitForTimeout(300); await pb.waitForTimeout(300);
  await side(pa, pb, 'n1n3_town_before_after.png');
  for (const pg of [pa, pb]) await pg.evaluate(() => { const f = document.querySelector('.fig[data-a=street]'); if (f) window.SHL_LOCAL3D._hint.hover(f); });
  await pa.waitForTimeout(200); await pb.waitForTimeout(200);
  await side(pa, pb, 'n3_hover_before_after.png');
  const fonts = await pb.evaluate(() => ['.plan .pname2', '[data-testid=favor-note]', '[data-testid=btn-leave]', '[data-testid=o3-acts]'].map((q) => { const e = document.querySelector(q); return q + '：' + (e ? getComputedStyle(e).fontSize + '，高 ' + Math.round(e.getBoundingClientRect().height) + ' px' : '無'); }).join('\n'));
  const fonts0 = await pa.evaluate(() => ['.plan .pname2', '[data-testid=favor-note]', '[data-testid=btn-leave]', '[data-testid=o3-acts]'].map((q) => { const e = document.querySelector(q); return q + '：' + (e ? getComputedStyle(e).fontSize + '，高 ' + Math.round(e.getBoundingClientRect().height) + ' px' : '無'); }).join('\n'));
  fs.writeFileSync(path.join(OUT, 'n1_fonts.txt'), 'N1 字級（computed）\n修前 239773e：\n' + fonts0 + '\n\n修後 HEAD：\n' + fonts + '\n');
  await pa.context().close(); await pb.context().close();

  // ===== 短影片：點地移動 → 中途改按 WASD =====
  const v = await open(sNew, '', true);
  await v.evaluate(async () => { const M = window.SHL_LOCAL3D._move; M.goTo([[32, 40]]); await new Promise((r) => setTimeout(r, 1500)); });
  await v.keyboard.down('d'); await v.waitForTimeout(900); await v.keyboard.up('d'); await v.keyboard.down('w'); await v.waitForTimeout(900); await v.keyboard.up('w'); await v.waitForTimeout(400);
  const vp = await v.video().path(); await v.context().close(); fs.renameSync(vp, path.join(OUT, 'click_then_wasd.webm'));

  await browser.close(); [sNew, sOld, sPre].forEach((s) => s.close());
  console.log('done');
})().catch((e) => { console.error(e); process.exit(2); });
