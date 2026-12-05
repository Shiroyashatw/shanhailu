/* 《山海錄》v2 大關② 第二輪證據：FPS 兩次（HEAD 與 be93681 同環境）＋1% low 逐幀紀錄、自動降級探針、N2／N3 修前修後、R7 慢動作邊框閃、
 * R8 鐵鋪 12×10 室內＋格線、uPcC.w＝0 檢查圖、P6 50% 灰牆。
 * 用法：node tests/evidence-v2move2.js <be93681 的 worktree> <239773e 的 worktree（N2／N3 修前）> [--only=fps,n3,r7,r8,pc,p6]
 * 寫到 docs/evidence/v2-move2/。SwiftShader 無頭、1280×720、?art=3e。 */
'use strict';
const fs = require('fs'), http = require('http'), path = require('path');
const { chromium } = require('playwright');
const HERE = path.resolve(__dirname, '..'), OUT = path.join(HERE, 'docs/evidence/v2-move2');
const OLD = path.resolve(process.argv[2] || '.'), PRE = path.resolve(process.argv[3] && !process.argv[3].startsWith('--') ? process.argv[3] : OLD), ONLY = ((process.argv.find((a) => a.startsWith('--only=')) || '').slice(7) || 'fps,n3,r7,r8,pc,p6').split(',');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.json': 'application/json' };
const serve = (root) => new Promise((res) => { const s = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; fs.readFile(path.join(root, p), (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); }); s.listen(0, '127.0.0.1', () => res(s)); });
const noProbe = () => { let v; Object.defineProperty(window, 'SHL_STAGE3D', { configurable: true, get: () => v, set: (x) => { x.probe = () => {}; v = x; } }); };
const Q = '/index.html?seed=7&fresh=1&origin=drifter&art=3e';

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const open = async (srv, q, o) => {
    o = o || {}; const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }); if (!o.probe) await ctx.addInitScript(noProbe);
    const p = await ctx.newPage(); await p.goto('http://127.0.0.1:' + srv.address().port + Q + (q || '')); await p.waitForSelector('[data-testid=town]'); await p.waitForFunction(() => window.SHL_LOCAL3D.on(), null, { timeout: 30000 });
    await p.evaluate((h) => { const S = window.SHL.state; S.t = Math.floor(S.t / 1440) * 1440 + Math.round(h * 60); window.SHL_TIME._force({ wx: 'clear' }); window.SHL._k.emit(); }, o.h || 10);
    await p.waitForTimeout(1500); return p;
  };
  const sNew = await serve(HERE), sOld = await serve(OLD);
  const notes = [];

  // ===== FPS 兩次（同一方法：站定第 3 幀 renderer.info；?fps=1 面板，主角沿主街 x −9..9 來回走 20 秒）＋逐幀紀錄（1% low 調查） =====
  if (ONLY.includes('fps')) {
    let txt = '大關② 第二輪效能（SwiftShader 無頭 Chromium、1280×720、灰窯鎮白天 10:00；同一台雲端機器、依序量、每組 2 次；量法同 docs/evidence/v2-move/perf.txt）\n';
    let low = '1% low 調查：逐幀紀錄（每個 rAF 間隔、那個間隔裡 draw() 的 CPU 毫秒、陰影圖重畫次數、textures 數變化、JS heap 變化、排版 layout() 次數）\n';
    for (const [name, srv] of [['be93681（第一輪 HEAD）', sOld], ['HEAD（第二輪）', sNew]]) for (let run = 1; run <= 2; run++) {
      const p = await open(srv, '&fps=1');
      const info = await p.evaluate(async () => { const R = window.SHL_STAGE3D.renderer(), X = window.SHL_LOCAL3D._x; for (let i = 0; i < 3; i++) { X.redraw(); await new Promise((r) => requestAnimationFrame(r)); } return { calls: R.info.render.calls, tris: R.info.render.triangles, tex: R.info.memory.textures, geo: R.info.memory.geometries, level: window.SHL_STAGE3D.level(), div: window.SHL_STAGE3D.divNow() }; });
      // 逐幀儀器：包 draw、shadowNow、layout（只記數，不改行為）
      await p.evaluate(() => { const S3 = window.SHL_STAGE3D, R = S3.renderer(), L = window.SHL_LOCAL3D, LOG = window.__F = { fr: [], dr: [] }; let sh = 0, lay = 0;
        const d0 = S3.draw; S3.draw = function () { const t = performance.now(), tx = R.info.memory.textures, s0 = sh; const r = d0.apply(this, arguments); LOG.dr.push([t, performance.now() - t, sh - s0, R.info.memory.textures - tx, performance.memory ? performance.memory.usedJSHeapSize : 0]); return r; };
        const s0 = S3.shadowNow; S3.shadowNow = function () { sh++; return s0.apply(this, arguments); };
        const l0 = L._t.layout; window.__lay = () => lay;
        const f = (t) => { LOG.fr.push(t); if (LOG.fr.length < 100000) requestAnimationFrame(f); }; requestAnimationFrame(f); });
      const ft = await p.evaluate(() => new Promise((res) => { const t0 = performance.now(); window.SHL_FPS.reset(); window.__F.fr.length = 0; window.__F.dr.length = 0; const X = window.SHL_LOCAL3D._x, leg = (k) => { if ((performance.now() - t0) / 1000 >= 20) return res(window.SHL_FPS.text()); X.walkPts(k % 2 ? [[9, 0.5], [-9, 0.5]] : [[-9, 0.5], [9, 0.5]], 4, () => leg(k + 1)); }; leg(0); }));
      const F = await p.evaluate(() => { const F = window.__F, out = []; for (let i = 1; i < F.fr.length; i++) { const a = F.fr[i - 1], b = F.fr[i], ds = F.dr.filter((d) => d[0] >= a - 1 && d[0] < b); out.push({ dt: b - a, n: ds.length, ms: ds.reduce((s, d) => s + d[1], 0), sh: ds.reduce((s, d) => s + d[2], 0), tex: ds.reduce((s, d) => s + d[3], 0), heap: ds.length ? ds[ds.length - 1][4] - (ds[0][4] || 0) : 0 }); } return out; });
      const g = (re) => (ft.match(re) || [])[1];
      txt += '\n[' + name + '] 第 ' + run + ' 次：draw calls ' + info.calls + '、triangles ' + info.tris + '、textures ' + info.tex + '、geometries ' + info.geo + '；FPS 平均 ' + g(/平均 FPS：([\d.]+)/) + '、最低 ' + g(/最低 FPS：([\d.]+)/) + '、1% low ' + g(/1% low：([\d.]+)/) + '；走路中 draw call 最多 ' + g(/draw call（整幀合計）：\d+（最多 (\d+)）/) + '；畫質降級 level ' + info.level + '（DIV ' + info.div + '）\n';
      // 1% low：最慢 1% 幀的組成
      const s = F.slice().sort((a, b) => b.dt - a.dt), k = Math.max(1, Math.ceil(F.length / 100)), worst = s.slice(0, k), med = F.map((x) => x.dt).sort((a, b) => a - b)[Math.floor(F.length / 2)], medMs = F.filter((x) => x.n).map((x) => x.ms / x.n).sort((a, b) => a - b);
      const r1 = (v) => Math.round(v * 10) / 10;
      low += '\n[' + name + ' 第 ' + run + ' 次] 幀數 ' + F.length + '、幀間隔中位數 ' + r1(med) + ' ms、draw() 中位數 ' + r1(medMs[Math.floor(medMs.length / 2)] || 0) + ' ms；最慢 ' + k + ' 幀：\n';
      worst.forEach((x) => { low += '  間隔 ' + r1(x.dt) + ' ms：draw ' + x.n + ' 次共 ' + r1(x.ms) + ' ms、陰影重畫 ' + x.sh + '、textures 變化 ' + x.tex + '、heap 變化 ' + Math.round(x.heap / 1024) + ' KB\n'; });
      const noDraw = worst.filter((x) => !x.n).length, shW = worst.filter((x) => x.sh).length, txW = worst.filter((x) => x.tex).length, gcW = worst.filter((x) => x.heap < -256 * 1024).length, dbl = worst.filter((x) => x.n >= 2).length;
      low += '  歸類：draw 0 次 ' + noDraw + '、一個間隔裡 draw ≥2 次 ' + dbl + '、有陰影重畫 ' + shW + '、有貼圖上傳 ' + txW + '、heap 掉 >256 KB（GC）' + gcW + '；全段陰影重畫 ' + F.reduce((q, x) => q + x.sh, 0) + ' 次、textures 變化 ' + F.reduce((q, x) => q + Math.abs(x.tex), 0) + '\n';
      console.log(name, run, info, g(/平均 FPS：([\d.]+)/), g(/1% low：([\d.]+)/));
      await p.context().close();
    }
    // 自動降級探針照常跑（不擋 probe）時選到哪一級
    for (const [name, srv] of [['be93681', sOld], ['HEAD', sNew]]) { const p = await open(srv, '&fps=1', { probe: 1 }); const r = await p.evaluate(() => ({ level: window.SHL_STAGE3D.level(), div: window.SHL_STAGE3D.divNow(), bench: window.SHL_STAGE3D.bench ? null : null, txt: (window.SHL_FPS.text().match(/畫質降級：(.*)/) || [])[1] })); txt += '\n[探針照常跑：' + name + '] 畫質降級 level ' + r.level + '（DIV ' + r.div + '）；面板「' + r.txt + '」\n'; console.log('probe', name, r); await p.context().close(); }
    fs.writeFileSync(path.join(OUT, 'perf.txt'), txt); fs.writeFileSync(path.join(OUT, 'fps_1pct_low_frames.txt'), low);
  }

  // ===== N2／N3：修前（be93681）／修後（HEAD）同一鎮畫面、紅色地名牌確實和人物 hover 框相疊的那一格 =====
  if (ONLY.includes('n3')) {
    const sPre = await serve(PRE);
    const OVL = () => { const lc = document.querySelector('.lc3'), er = lc.getBoundingClientRect(), fx = document.querySelector('[data-testid=spot-huiyao]'); if (!fx || getComputedStyle(fx).opacity === '0') return null; const a = fx.getBoundingClientRect();
      const boxes = Array.from(document.querySelectorAll('.e3h-p1 > g, .lc3 .fig[data-a=street]')).map((e) => e.getBoundingClientRect()).filter((r) => r.width);
      return boxes.some((r) => r.left < a.right && a.left < r.right && r.top < a.bottom && a.top < r.bottom); };
    const pa = await open(sPre, '&fx=0');
    // 在修前版找：主角站哪一格、hover 哪個人時，地名牌與 hover 框（腳下環＋立牌點擊框）相疊
    const found = await pa.evaluate((ovs) => { const OVL = new Function('return (' + ovs + ')()'), H = window.SHL_LOCAL3D._hint, E = window.SHL_LOCAL3D._e3, [OX, OZ] = window.SHL_STAGE3D_DATA.AREA.huiyao.gO || [22, 18];
      for (let r = 0; r < 36; r++) for (let c = 0; c < 44; c++) { if (!E.walkable(c, r)) continue; window.SHL_LOCAL3D._t.place(c - OX + 0.5, r - OZ + 0.5, 0);
        const figs = Array.from(document.querySelectorAll('.lc3 .fig[data-a=street]')).filter((e) => { const b = e.getBoundingClientRect(), lc = document.querySelector('.lc3').getBoundingClientRect(); return b.width && b.top - lc.top < 90 && b.bottom - lc.top > 0 && e._m3 && e._m3.visible; });
        for (const f of figs) { H.hover(f); if (OVL()) return { cell: [c, r], at: [c - OX + 0.5, r - OZ + 0.5], fig: f.getAttribute('data-v') }; H.hover(null); } }
      return null; }, OVL.toString());
    notes.push('N2／N3 搜尋（修前 239773e，#53＋#55 合併、N3 修之前）：' + JSON.stringify(found));
    if (found) {
      const pb = await open(sNew, '&lay=44&fx=0');   // 同一個鎮畫面：修前 239773e 是 44×36，修後用 &lay=44（同 docs/evidence/v2-move 的 N1–N3 對照）
      const setup = (pg) => pg.evaluate((f) => { window.SHL_LOCAL3D._t.place(f.at[0], f.at[1], 0); const e = document.querySelector('.lc3 .fig[data-a=street][data-v="' + f.fig + '"]'); window.SHL_LOCAL3D._hint.hover(e); if (window.SHL_LOCAL3D._hint.untangle) window.SHL_LOCAL3D._hint.untangle(); if (window.SHL_LOCAL3D._hint.fixTag) window.SHL_LOCAL3D._hint.fixTag(); }, found);
      await setup(pa); await setup(pb); await pa.waitForTimeout(300); await pb.waitForTimeout(300); await setup(pa); await setup(pb);
      const ovA = await pa.evaluate(OVL), ovB = await pb.evaluate(OVL);
      await pa.screenshot({ path: path.join(OUT, 'n2n3_town_hover_before.png') }); await pb.screenshot({ path: path.join(OUT, 'n2n3_town_hover_after.png') });
      const n3b = await pb.evaluate(() => window.SHL_LOCAL3D._hint.n3());
      notes.push('N2／N3 前後：格 (' + found.cell.join(',') + ')、hover ' + found.fig + '；修前相疊＝' + ovA + '、修後相疊＝' + ovB + '（修後地名牌處理：' + JSON.stringify(n3b) + '）；檔案 n2n3_town_hover_before.png（239773e）／n2n3_town_hover_after.png（HEAD &lay=44）');
      await pb.context().close();
    }
    await pa.context().close();
  }

  // ===== R7：慢動作切換當幀起 ≤50 ms 內截圖（真實右鍵選單） =====
  if (ONLY.includes('r7')) {
    const p = await open(sNew);
    await p.evaluate(() => window.SHL_LOCAL3D._move.teleport(30, 29)); await p.waitForTimeout(1500);
    const at = await p.evaluate(() => { const f = Array.from(document.querySelectorAll('.fig[data-a=street]')).find((e) => { const r = e.getBoundingClientRect(); return r.width && r.left > 300 && r.right < 1000 && r.top > 40 && r.bottom < 500 && e._m3 && e._m3.visible; }); const r = f.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
    await p.mouse.move(at[0], at[1]); await p.waitForTimeout(250);
    const cdp = await p.context().newCDPSession(p);
    await p.evaluate(() => { window.__fl = 0; const v = window.SHL_LOCAL3D._x.v2.clock; const t = setInterval(() => { const s = v.slow(); if (s.flashes && !window.__fl) { window.__fl = s.lastFlash; clearInterval(t); } }, 1); });
    await p.mouse.down(); await p.mouse.up();
    await p.waitForFunction(() => window.__fl > 0, null, { timeout: 3000 });
    const t1 = await p.evaluate(() => performance.now() - window.__fl);
    const shot = await cdp.send('Page.captureScreenshot', { format: 'png' });
    const t2 = await p.evaluate(() => ({ since: performance.now() - window.__fl, on: document.querySelector('[data-testid=e3v-edge]').classList.contains('on'), menu: document.querySelector('.o3menu') && document.querySelector('.o3menu').innerText.split('\n').slice(0, 6) }));
    fs.writeFileSync(path.join(OUT, 'slowmo_edge_flash.png'), Buffer.from(shot.data, 'base64'));
    await p.waitForTimeout(300); await p.screenshot({ path: path.join(OUT, 'slowmo_after_flash.png') });
    notes.push('R7：切到慢動作（右鍵選單開）那一刻到開始截圖 ' + Math.round(t1) + ' ms、截完 ' + Math.round(t2.since) + ' ms（邊框 on＝' + t2.on + '）；選單真實項目：' + JSON.stringify(t2.menu) + '；slowmo_edge_flash.png（CDP 直接截）、slowmo_after_flash.png（+300 ms）');
    await p.context().close();
  }

  // ===== R8：鐵鋪 12×10 室內整間（跟隨鏡頭兩張）＋格線疊圖 =====
  if (ONLY.includes('r8')) {
    const p = await open(sNew);
    const grid = () => p.evaluate(() => { const S = window.SHL_LOCAL3D._shop, D = S.data, c0 = D.door.cell_grid[0] - D.door.cell_local[0], r0 = D.door.cell_grid[1] - D.door.cell_local[1], H = D.grid.length, Wd = D.grid[0].length;
      let sv = document.getElementById('r8grid'); if (sv) sv.remove(); sv = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); sv.id = 'r8grid'; sv.setAttribute('width', 796); sv.setAttribute('height', 520); sv.style.cssText = 'position:absolute;left:0;top:0;z-index:30;pointer-events:none';
      let h = ''; for (let r = 0; r < H; r++) for (let c = 0; c < Wd; c++) { const P = [[0, 0], [1, 0], [1, 1], [0, 1]].map((q) => S.cellPt(c0 + c + q[0] - 0.5, r0 + r + q[1] - 0.5)); h += '<polygon points="' + P.map((q) => q[0].toFixed(1) + ',' + q[1].toFixed(1)).join(' ') + '" fill="none" stroke="#00e5ff" stroke-width="1" opacity=".8"/>'; if (!c || !r) { const m = S.cellPt(c0 + c, r0 + r); h += '<text x="' + m[0].toFixed(1) + '" y="' + (m[1] + 4).toFixed(1) + '" fill="#00e5ff" font-size="10" text-anchor="middle">' + (!r ? c : r) + '</text>'; } }
      sv.innerHTML = h; document.querySelector('.lc3').appendChild(sv); return { c0, r0, Wd, H }; });
    const ins = [[48, 30], [57, 35]];
    for (let i = 0; i < ins.length; i++) {
      await p.evaluate((c) => window.SHL_LOCAL3D._move.teleport(c[0], c[1]), ins[i]); await p.waitForTimeout(1500); await p.evaluate(() => window.SHL_LOCAL3D._shop.sync()); await p.waitForTimeout(300);
      await p.screenshot({ path: path.join(OUT, 'smith_interior_12x10_' + (i ? 'east' : 'west') + '.png') });
      const g = await grid(); await p.waitForTimeout(100); await p.screenshot({ path: path.join(OUT, 'smith_interior_12x10_' + (i ? 'east' : 'west') + '_grid.png') }); await p.evaluate(() => document.getElementById('r8grid').remove());
      if (!i) notes.push('R8：鐵鋪 12×10（格 c' + g.c0 + '–' + (g.c0 + g.Wd - 1) + '、r' + g.r0 + '–' + (g.r0 + g.H - 1) + '）跟隨鏡頭兩張：主角站 ' + JSON.stringify(ins) + '；smith_interior_12x10_west／east.png ＋ _grid.png（青色＝室內格，邊上數字＝本地欄／列）；原 v2-move/smith_interior_12x10.png 改名 town_p2_markers.png');
    }
    await p.context().close();
  }

  // ===== uPcC.w＝0 檢查圖：夜、主角在建築後面（被擋）、腳下暗格有亮圈；淡出圈開／關各一張 =====
  if (ONLY.includes('pc')) {
    const p = await open(sNew, '&fx=0', { h: 22 });
    const spot = await p.evaluate(() => { const L = window.SHL_LOCAL3D, X = L._x, E = L._e3, W = L._t.W(), [OX, OZ] = window.SHL_STAGE3D_DATA.AREA.huiyao.gO;
      for (let r = 8; r <= 50; r++) for (let c = 6; c <= 60; c++) { if (!E.walkable(c, r)) continue; const x = c - OX + 0.5, z = r - OZ + 0.5; if (X.sun.shadeOf(W, x, z)[7] >= 0.30) continue; L._t.place(x, z, 0); const v = L._t.vis(); if (v.frac > 0.15 && v.frac < 0.7 && L._sun.state().ringK > 0.99) return { cell: [c, r], x, z, vis: v }; } return null; });
    if (spot) {
      await p.evaluate((s) => { const L = window.SHL_LOCAL3D; L._t.place(s.x, s.z, 0); L._x.pcFadeOff = false; L._t.draw(); }, spot); await p.waitForTimeout(200);
      await p.evaluate(() => window.SHL_LOCAL3D._t.draw()); await p.screenshot({ path: path.join(OUT, 'uPcC_w1_fade_on.png') });
      await p.evaluate(() => { const L = window.SHL_LOCAL3D; L._x.pcFadeOff = true; L._t.draw(); }); await p.screenshot({ path: path.join(OUT, 'uPcC_w0_fade_off.png') });
      const u = await p.evaluate(() => { const L = window.SHL_LOCAL3D, W = L._t.W(); const U = L._x.U(); const r = { w: U.uPcC.value.w, R: [U.uPcR.value.x, U.uPcR.value.y] }; L._x.pcFadeOff = false; L._t.draw(); return r; });
      notes.push('uPcC.w＝0 檢查圖：夜 22:00、主角站 (' + spot.cell.join(',') + ')（看得到 ' + Math.round(spot.vis.frac * 100) + '%、腳下暗格亮圈 ringK 1）；uPcC_w1_fade_on.png（淡出圈開，uPcR＝(' + u.R.map((v) => Math.round(v * 10) / 10).join(', ') + ') 低解析 px）、uPcC_w0_fade_off.png（uPcC.w＝0：建築不淡，看亮圈被蓋多少）');
    } else notes.push('uPcC.w＝0 檢查圖：找不到「被擋 15–70% 且腳下有亮圈」的格（未拍）');
    await p.context().close();
  }

  // ===== P6：50% 灰牆（無貼圖、不淡出）4 時段各拍 RT.low（後製前）；牆／地比對 ta.md §10.4 牆面倍率表（掀頂不投影那一欄） =====
  if (ONLY.includes('p6')) {
    const p = await open(sNew, '&fx=0');
    const TABLE = { dawn: { N: 0.67, W: 1.04, E: 0.46 }, day: { N: 0.53, W: 0.35, E: 0.84 }, dusk: { N: 0.66, W: 0.29, E: 1.3 }, night: { N: 0.53, W: 0.2, E: 0.49 } };
    let txt = 'P6 50% 灰牆（ta.md §10.4 驗收：「P6 用純 50% 灰測試牆（不淡出、無貼圖）在 4 時段各拍 RT.low（後製前），牆／地比與表差 ≤0.05」；這裡只跑這一項）\n';
    txt += '做法：鎮外空地（世界 (−0.5, 22)，牌坊南邊）放一個 3×3×3 的 50% 灰方塊（X.phong，sRGB #808080，跟牆同一套受光著色、無貼圖、不進淡出）＋一塊 50% 灰的水平地板片（同材質、頂面朝上）；\n';
    txt += '各面用自己的正交探測鏡頭（正對該面、只畫場景本體、不經後製）讀回中心 8×8 的線性 RGB，取亮度；牆／地＝面亮度÷受光地板片亮度（同時段）。北牆內面（朝南）＝方塊 +z 面、西牆內面（朝東）＝+x 面、東牆內面（朝西）＝−x 面。夜不含爐火。\n\n';
    const ph = { dawn: 6, day: 10, dusk: 18, night: 22 };
    for (const k of ['dawn', 'day', 'dusk', 'night']) {
      await p.evaluate((h) => { const S = window.SHL.state; S.t = Math.floor(S.t / 1440) * 1440 + h * 60; window.SHL._k.emit(); }, ph[k]); await p.waitForTimeout(400);
      const r = await p.evaluate(() => { const L = window.SHL_LOCAL3D, X = L._x, T = X.T(), W = L._t.W(), R = window.SHL_STAGE3D.renderer();
        const m = X.phong({ color: 0x808080 }), cx = -0.5, cz = 22.5, y0 = X.hAt(W, cx, cz) || 0;
        const box = new T.Mesh(new T.BoxGeometry(3, 3, 3), m); box.position.set(cx, y0 + 1.5, cz); box.castShadow = box.receiveShadow = true; W.scene.add(box);
        const pad = new T.Mesh(new T.BoxGeometry(3, 0.04, 3), m); pad.position.set(cx + 6, y0 + 0.02, cz); pad.receiveShadow = true; W.scene.add(pad);
        window.SHL_STAGE3D.shadowNow(); L._t.draw();
        const rt = new T.WebGLRenderTarget(64, 64); const read = (pos, look) => { const c = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 50); c.position.set(...pos); c.lookAt(...look); c.updateProjectionMatrix(); c.updateMatrixWorld(); R.setRenderTarget(rt); R.render(W.scene, c); const b = new Uint8Array(64 * 64 * 4); R.readRenderTargetPixels(rt, 28, 28, 8, 8, b.subarray(0, 256)); R.setRenderTarget(null); let s = [0, 0, 0]; for (let i = 0; i < 64; i++) for (let j = 0; j < 3; j++) s[j] += b[i * 4 + j] / 64; return s; };
        const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }, lum = (s) => 0.2126 * lin(s[0]) + 0.7152 * lin(s[1]) + 0.0722 * lin(s[2]);
        const yc = y0 + 1.5, N = read([cx, yc, cz + 10], [cx, yc, cz]), Wf = read([cx + 10, yc, cz], [cx, yc, cz]), E = read([cx - 10, yc, cz], [cx, yc, cz]), G = read([cx + 6, y0 + 10, cz + 0.001], [cx + 6, y0, cz]);
        W.scene.remove(box); W.scene.remove(pad); rt.dispose(); window.SHL_STAGE3D.shadowNow(); L._t.draw();
        return { N: lum(N) / lum(G), W: lum(Wf) / lum(G), E: lum(E) / lum(G), raw: { N, W: Wf, E, G }, enc: R.outputEncoding, ph: L._sun.state().phase };
      });
      const R2 = (v) => Math.round(v * 100) / 100, T0 = TABLE[k], d = { N: R2(r.N - T0.N), W: R2(r.W - T0.W), E: R2(r.E - T0.E) };
      txt += k + '（' + r.ph + '）：北牆內面 ' + R2(r.N) + '（表 ' + T0.N + '，差 ' + d.N + '）、西牆內面 ' + R2(r.W) + '（表 ' + T0.W + '，差 ' + d.W + '）、東牆內面 ' + R2(r.E) + '（表 ' + T0.E + '，差 ' + d.E + '）→ ' + (Object.values(d).every((v) => Math.abs(v) <= 0.05) ? '三面都 ≤0.05' : '有面 >0.05') + '；讀回 RGB ' + JSON.stringify(Object.fromEntries(Object.entries(r.raw).map(([a, b]) => [a, b.map(Math.round)]))) + '\n';
    }
    txt += '\n注意：讀回的是 render target 的 8 位元值（three r147、outputEncoding 照預設），已照 sRGB 轉線性再算亮度；表的前提是 Lambert（無 AO、無燈光圖、無地面反光／輪廓光），本專案的立面著色還有貼地 AO（uLK.z）、地面反光（uBounce）、輪廓光（uRim）與薄霧，差值會含這幾項。\n';
    fs.writeFileSync(path.join(OUT, 'p6_gray_wall.txt'), txt); console.log(txt);
    await p.context().close();
  }

  if (notes.length) { const f = path.join(OUT, 'evidence_notes.txt'), old = fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : ''; fs.writeFileSync(f, old + notes.join('\n') + '\n'); console.log(notes.join('\n')); }
  await browser.close(); [sNew, sOld].forEach((s) => s.close());
  console.log('done');
})().catch((e) => { console.error(e); process.exit(2); });
