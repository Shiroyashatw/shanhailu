/* 《山海錄》第 1 段 B2b（?art=3e）：灰窯鎮連續地圖、6 棟原地開面板、貨品大圖彈窗（D 案）、TA v2.1（d384f9c）資料（Node + Playwright，headless Chromium）。
 * 用法：node tests/e2e-stage1b2b.js [--shots] [--measure]
 *   --measure  白天沿東西大街走 20 秒量 FPS（?fps=1），寫 docs/evidence/stage1-b2b/fps.txt
 *   --shots  1280×720 截圖與 renderer.info 到 docs/evidence/stage1-b2b/（TA README §5 的 V01–V12＋白天全鎮俯瞰，measure.txt）
 * 涵蓋：點稅卡 gd11 不呼叫 toMap、不卸下立體場景，走過去再走回鎮中心；6 棟走到門口原地開面板、3D 一直掛著、按鈕與 Esc 關、關了接著走；
 *   彈窗時序（200 ms 出現、鄰件立刻換、離開 150 ms 關）、彈窗出現前左鍵照買、點擊穿透、96×48、品名 ≥16 px、買不起朱色＋差 N 文、釘住、離貨 ≥8 px、夾在框內；
 *   occupancy e 不可走（走格 hover 不亮、點了不走、最短路繞開）；地面每格一種材質、沒有互疊的地面平面；點擊框底邊貼層板；室內 ≤8 draw call；T2 欄杆坡邊；console 0 error。 */
'use strict';
const fs = require('fs');
const http = require('http');
const path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'docs/evidence/stage1-b2b');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.json': 'application/json' };
const results = [];
const check = (name, ok, detail) => { results.push(!!ok); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : '')); };

function serve() {
  return new Promise((res) => {
    const srv = http.createServer((req, resp) => {
      let p = decodeURIComponent(req.url.split('?')[0]); if (p === '/') p = '/index.html';
      const f = path.join(ROOT, p); if (!f.startsWith(ROOT)) { resp.writeHead(404); return resp.end('404'); }
      fs.readFile(f, (e, b) => { if (e) { resp.writeHead(404); return resp.end('404'); } resp.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); resp.end(b); });
    });
    srv.listen(0, '127.0.0.1', () => res(srv));
  });
}
const noProbe = () => { let v; Object.defineProperty(window, 'SHL_STAGE3D', { configurable: true, get: () => v, set: (x) => { x.probe = () => {}; v = x; } }); };
const Q = '?seed=7&fresh=1&origin=drifter&art=3e&lay=44';   // v2 大關②：3e 預設改 66×54；這份的斷言綁 44×36 → &lay=44（同 &lay=b1 的做法）
const at = (page, hour) => page.evaluate((hour) => { const G = window.SHL, S = G.state; S.t = Math.floor(S.t / 1440) * 1440 + hour * 60; window.SHL_TIME._force({ wx: 'clear' }); S.loc = 'huiyao'; S.townTab = null; S.street = null; S.overlay = null; S.scene = 'town'; G._k.emit(); }, hour);
const enter = (page) => page.evaluate(() => { const L = window.SHL_LOCAL3D, sh = L._e3.shell(); L._t.place(sh.inPt[0], sh.inPt[1], 0); L._t.W().pcAt = { loc: 'huiyao', p: sh.inPt }; L._e3.settle(); L._shop.sync(); return L._shop.state(); });
const toPage = (page, x, y) => page.evaluate(([x, y]) => { const r = document.querySelector('[data-testid=stage3d]').getBoundingClientRect(); return [r.left + x, r.top + y]; }, [x, y]);
// 建築框上真的點得到的那一點（框可能一部分在畫面外、被別的框蓋住）
const bldPt = (page, id) => page.evaluate((id) => { const e = document.querySelector('[data-testid="bld-' + id + '"]'); if (!e) return null; const r = e.getBoundingClientRect();
  for (let j = 2; j < 12; j++) for (let i = 1; i < 10; i++) { const x = r.left + r.width * i / 10, y = r.top + r.height * j / 13, q = document.elementFromPoint(x, y), t = q && q.closest('[data-testid]'); if (t === e) return [x, y]; } return null; }, id);
// 數 toMap 與立體場景卸下（S3.unmount）的次數
const spy = (page) => page.evaluate(() => { const G = window.SHL, S3 = window.SHL_STAGE3D; window.__n = { toMap: 0, unmount: 0, off: 0 }; const tm = G.toMap; G.toMap = function () { window.__n.toMap++; return tm.apply(this, arguments); };
  const um = S3.unmount; S3.unmount = function () { window.__n.unmount++; return um.apply(this, arguments); }; });
const n = (page) => page.evaluate(() => Object.assign({}, window.__n, { on: window.SHL_LOCAL3D.on(), loc: window.SHL.state.loc, scene: window.SHL.state.scene, tab: window.SHL.state.townTab }));

(async () => {
  const srv = await serve(), url = 'http://127.0.0.1:' + srv.address().port + '/index.html' + Q;
  const browser = await chromium.launch(), errs = [];
  const open = async (u) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }); await ctx.addInitScript(noProbe);
    const page = await ctx.newPage(); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); page.on('pageerror', (e) => errs.push(String(e)));
    await page.goto(u); await page.waitForSelector('[data-testid=town]');
    await page.waitForFunction(() => window.SHL_LOCAL3D.on(), null, { timeout: 30000 });
    return page;
  };

  // ===== A. 灰窯鎮是一整張地圖：點稅卡走過去、再走回鎮中心（fx=1，真的走） =====
  {
    const p = await open(url); await at(p, 10); await spy(p);
    const b = await p.$('[data-testid=spot-gd11]'), bb = await b.boundingBox(); await p.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2);
    const mid = []; for (let i = 0; i < 8; i++) { await p.waitForTimeout(150); mid.push(await p.evaluate(() => { const s = window.SHL_LOCAL3D.state(); return { on: window.SHL_LOCAL3D.on(), walk: !!(s && s.walk), map: window.SHL.state.scene === 'map' }; })); }
    await p.waitForTimeout(800); const a1 = await n(p);
    check('點稅卡 gd11：不呼叫 toMap、不卸下立體場景、途中一直掛著（沒有閃到輿圖）、用區內走動（startWalk）走過去', a1.toMap === 0 && a1.unmount === 0 && mid.every((q) => q.on && !q.map) && mid.some((q) => q.walk) && a1.loc === 'gd11' && a1.on, { a1, walked: mid.filter((q) => q.walk).length });
    const ppl = await p.evaluate(() => { const W = window.SHL_LOCAL3D._t.W(); return { blds: Object.keys(W.boxes).length, npcs: W.npcs.filter((m) => m.visible).length, walkers: W.walkers.filter((m) => m.visible).length }; });
    check('在稅卡：鎮上的建築與人留著（同一個立體場景）', ppl.blds >= 13 && ppl.npcs + ppl.walkers > 0, ppl);
    const back = await p.evaluate(() => { const e = document.querySelector('[data-testid=spot-huiyao]'), r = e.getBoundingClientRect(), q = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { x: r.left + r.width / 2, y: r.top + r.height / 2, top: q && q.closest('[data-testid]') && q.closest('[data-testid]').getAttribute('data-testid') }; });
    check('在稅卡：「灰窯鎮」回鎮的鈕看得到、點得到（不被別的框蓋住）', back.top === 'spot-huiyao', back);
    await p.mouse.click(back.x, back.y); await p.waitForTimeout(2200); const a2 = await n(p);
    const pc = await p.evaluate(() => { const W = window.SHL_LOCAL3D._t.W(); return [Math.round(W.pc.position.x * 10) / 10, Math.round(W.pc.position.z * 10) / 10]; });
    check('走回鎮中心：loc 灰窯鎮、街景、仍不呼叫 toMap、不卸下', a2.toMap === 0 && a2.unmount === 0 && a2.loc === 'huiyao' && a2.scene === 'town' && a2.on, { a2, pc });
    // 城門、「離開・地圖」仍去輿圖
    await p.click('[data-testid=btn-leave]'); await p.waitForTimeout(200); const a3 = await n(p);
    check('「離開・地圖」照舊去輿圖', a3.toMap === 1 && a3.scene === 'map', a3);
    await p.context().close();
  }
  {   // 不帶 3e：點稅卡照舊先回輿圖（js/sites.js goSpot 只在 3e 走鎮內）
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }), p = await ctx.newPage();
    await p.goto(url.replace('&art=3e', '') + '&fx=0'); await p.waitForSelector('[data-testid=town]');
    const r = await p.evaluate(() => { const G = window.SHL; let k = 0; const tm = G.toMap; G.toMap = function () { k++; return tm.apply(this, arguments); }; window.SHL_SITES.goSpot('gd11'); return { k, loc: G.state.loc }; });
    check('不帶 3e：點稅卡照舊呼叫 toMap（行為不變）', r.k === 1 && r.loc === 'gd11', r); await ctx.close();
  }

  // ===== B. 6 棟：走到門口、面板原地打開，3D 一直掛著 =====
  {
    const p = await open(url); await at(p, 10); await spy(p);
    const out = [];
    for (const id of ['hy_market', 'hy_inn', 'hy_apoth', 'hy_board', 'hy_shrine', 'hy_leather']) {
      await p.evaluate((id) => { const d = window.SHL_STAGE3D_DATA.FOLK.huiyao.doors[id].at; window.SHL_LOCAL3D._t.place(d[0], d[1] + 1.2, 0); window.SHL_LOCAL3D._t.W().pcAt = { loc: 'huiyao', p: [d[0], d[1] + 1.2] }; }, id);
      const q = await bldPt(p, id); if (!q) { out.push({ id, err: 'no point' }); continue; }
      await p.mouse.click(q[0], q[1]); await p.waitForTimeout(1600);
      const o = await p.evaluate((id) => { const W = window.SHL_LOCAL3D._t.W(), d = window.SHL_STAGE3D_DATA.FOLK.huiyao.doors[id].at; return { id, tab: window.SHL.state.townTab, win: !!document.querySelector('[data-testid=e3-bldwin] [data-testid=bp-body]'), canvas: !!document.querySelector('.plan [data-testid=stage3d]'), on: window.SHL_LOCAL3D.on(), atDoor: Math.hypot(W.pc.position.x - d[0], W.pc.position.z - d[1]) < 0.3 }; }, id);
      if (id === 'hy_inn') { await p.click('[data-testid=e3-bldwin-close]'); await p.waitForTimeout(200); o.closeBtn = await p.evaluate(() => window.SHL.state.townTab); }
      else { await p.keyboard.press('Escape'); await p.waitForTimeout(150); let t = await p.evaluate(() => window.SHL.state.townTab); if (t) { await p.keyboard.press('Escape'); await p.waitForTimeout(150); t = await p.evaluate(() => window.SHL.state.townTab); } o.esc = t; }
      out.push(o);
    }
    const nn = await n(p);
    check('6 棟：走到門口、面板在原地打開（街景與立體場景留在底下）', out.every((o) => o.tab === o.id && o.win && o.canvas && o.on && o.atDoor), out);
    check('6 棟：關閉＝按鈕（客棧）或 Esc（其他 5 棟）；整段 3D 沒卸下過、沒呼叫 toMap', out.every((o) => (o.id === 'hy_inn' ? o.closeBtn === null : o.esc === null)) && nn.unmount === 0 && nn.toMap === 0, nn);
    const go = await p.evaluate(() => { const E = window.SHL_LOCAL3D._e3, W = window.SHL_LOCAL3D._t.W(), a = [W.pc.position.x, W.pc.position.z]; const path = E.walkTo([20, 21]); return { path: !!path, moved: Math.hypot(W.pc.position.x - a[0], W.pc.position.z - a[1]) > 0.5 || (W.pcAt && W.pcAt.p.join() === [20 - 21.5, 21 - 17.5].join()) }; });
    check('關了之後接著走（點格走路）', go.path && go.moved, go);
    await p.context().close();
  }

  // ===== D. occupancy e、地面、點擊框、室內 draw call、T2 =====
  const p = await open(url + '&fx=0'); await at(p, 10);
  {
    const e = await p.evaluate(() => {
      const L = window.SHL_LOCAL3D, E = L._e3, LY = window.SHL_STAGE3D_DATA.AREA.huiyao.lay44, ecells = [];
      LY.occupancy.forEach((row, r) => { for (let c = 0; c < row.length; c++) if (row[c] === 'e') ecells.push([c, r]); });
      L._t.place(-15.5, 6.5, 0);   // 窯神廟台基西南角外
      const notWalk = ecells.every((q) => !E.walkable(q[0], q[1])), hov = ecells.map((q) => { const pt = E.cellPt(q[0], q[1]); return E.hoverAt(pt[0], pt[1]); });
      const pa = E.path([6, 24], [12, 24]), cross = pa && pa.some((q) => LY.occupancy[q[1]][q[0]] === 'e');
      const W = L._t.W(), before = [W.pc.position.x, W.pc.position.z], r0 = E.walkTo(ecells[0]);
      return { n: ecells.length, notWalk, hovShown: hov.filter((h) => h.shown).length, hovSame: hov.filter((h, i) => h.cell.join() === ecells[i].join()).length, pa: pa && pa.length, cross, r0, stay: W.pc.position.x === before[0] && W.pc.position.z === before[1] };
    });
    check('occupancy e：13 格都不可走；走格 hover 不亮；點了不走；最短路繞開', e.n === 13 && e.notWalk && e.hovShown === 0 && e.hovSame === 13 && e.r0 === null && e.stay && e.pa > 0 && !e.cross, e);
    const ok = await p.evaluate(() => { const E = window.SHL_LOCAL3D._e3, pt = E.cellPt(20, 26); return E.hoverAt(pt[0], pt[1]); });
    check('走格：一般格 hover 亮', ok.shown && ok.cell.join() === '20,26', ok);
    // 真的用滑鼠點一格：最低優先序的那一層接到
    { const pt = await p.evaluate(() => window.SHL_LOCAL3D._e3.cellPt(20, 26)), q = await toPage(p, pt[0], pt[1]);
      const top = await p.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return e && e.closest('[data-testid]').getAttribute('data-testid'); }, q);
      await p.mouse.click(q[0], q[1]); await p.waitForTimeout(80);
      const c = await p.evaluate(() => { const W = window.SHL_LOCAL3D._t.W(); return [Math.floor(W.pc.position.x + 22), Math.floor(W.pc.position.z + 18)]; });
      check('點腳下格（鎮上）：走到那一格', top === 'e3-walk' && c.join() === '20,26', { top, c }); }
    const gr = await p.evaluate(() => {
      const L = window.SHL_LOCAL3D, W = L._t.W(), A = W.A, T = L._x.T(), flat = [];
      W.scene.traverse((m) => { if (!m.isMesh || !m.visible || !m.geometry || m.userData.o3ov) return;   // o3ov＝滑鼠移上去的半透明加亮圈（互動層，不是地面材質）
 m.geometry.computeBoundingBox(); const b = new T.Box3().copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld); if (b.max.y - b.min.y < 0.02 && b.max.y < 0.06 && (b.max.x - b.min.x) * (b.max.z - b.min.z) > 4) flat.push(m.name || m.uuid.slice(0, 6)); });
      const kinds = new Set(A.gmat.join('')), one = A.gmat.length === 36 && A.gmat.every((row) => row.length === 44);
      return { flat, kinds: [...kinds].sort().join(''), one, ground: W.ground && W.ground.material && !!W.ground.material.map };
    });
    check('地面：讀 ground_material（44×36、每格一個字 . m l p）；地面只有一張平面，沒有互疊的街／廣場平面', gr.one && gr.kinds === '.lmp' && gr.flat.length === 1 && gr.ground, gr);
    const t2 = await p.evaluate(() => { const W = window.SHL_LOCAL3D._t.W(); let tris = 0, k = 0; W.scene.traverse((m) => { if (m.isMesh && m.userData.t2edge) { k++; tris += m.geometry.attributes.position.count / 3; } }); return { k, tris }; });
    check('T2 台基邊：欄杆＋坡邊照 furniture-parts.json extra.T2_edge（一個 mesh、146 三角形左右）', t2.k === 1 && t2.tris >= 120 && t2.tris <= 170, t2);
  }
  await at(p, 14); await enter(p);
  {
    const ck = await p.evaluate(() => {
      const P = window.SHL_LOCAL3D._shop, IN = P.data, L = window.SHL_LOCAL3D, W = L._t.W(), sh = W.shell, FL = sh.fl, X = L._x;
      const g = P.goods(), bad = [], pairs = [];
      g.forEach((q) => { const d = IN.goods.find((x) => x.id === q.id), a = d.anchor_world, s = X.scr(W, a[0], FL + a[1], a[2]); if (d.kind === 'billboard') { if (Math.abs(q.rect[1] + q.rect[3] - s[1]) > 1) bad.push([q.id, 'bottom', q.rect, s]); if (q.rect[2] !== Math.max(32, d.sprite_px[0]) || q.rect[3] !== Math.max(32, d.sprite_px[1])) bad.push([q.id, 'size', q.rect]); } if (q.rect[2] < 32 || q.rect[3] < 32) bad.push([q.id, '<32']); });
      // 框＝凸多邊形（矩形或長槍的平行四邊形）；分離軸判重疊（只碰邊不算）
      const polyOf = (q) => q.poly || [[q.rect[0], q.rect[1]], [q.rect[0] + q.rect[2], q.rect[1]], [q.rect[0] + q.rect[2], q.rect[1] + q.rect[3]], [q.rect[0], q.rect[1] + q.rect[3]]];
      const sep = (A, B) => [A, B].some((P) => P.some((p0, i) => { const p1 = P[(i + 1) % P.length], nx = p1[1] - p0[1], ny = p0[0] - p1[0], pr = (Q) => Q.map((q) => q[0] * nx + q[1] * ny); const a = pr(A), b = pr(B); return Math.max(...a) <= Math.min(...b) + 1e-6 || Math.max(...b) <= Math.min(...a) + 1e-6; }));
      const ctr = (P) => [P.reduce((s, q) => s + q[0], 0) / P.length, P.reduce((s, q) => s + q[1], 0) / P.length];
      for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) { const A = polyOf(g[i]), B = polyOf(g[j]), ca = ctr(A), cb = ctr(B); pairs.push([g[i].id, g[j].id, Math.round(Math.hypot(ca[0] - cb[0], ca[1] - cb[1]) * 10) / 10, !sep(A, B)]); }
      const R = window.SHL_STAGE3D.renderer(), I = sh.inner, m = () => { R.info.autoReset = false; R.info.reset(); L._t.draw(); const k = R.info.render.calls; R.info.autoReset = true; return k; };
      const a = m(); I.visible = false; const b = m(); I.visible = true; L._t.draw(); let meshes = 0; I.traverse((o) => { if (o.isMesh) meshes++; });
      return { bad, minD: pairs.reduce((mm, q) => Math.min(mm, q[2]), 1e9), overlaps: pairs.filter((q) => q[3]), a, b, meshes };
    });
    check('貨品點擊框：max(32, 圖寬)×max(32, 圖高)、底邊貼層板（直立貨）', !ck.bad.length, ck.bad);
    check('貨品點擊框（10 件，含沒庫存的位子；長槍＝平行四邊形）：兩兩不重疊、中心距 ≥32', !ck.overlaps.length && ck.minD >= 32, { minD: ck.minD, overlaps: ck.overlaps });
    check('鐵鋪室內 ≤8 個 draw call（地板、北牆、西牆、atlas、自發光、貨品；開關室內差幾個）', ck.meshes <= 8 && ck.a - ck.b <= 8, { meshes: ck.meshes, diff: ck.a - ck.b });
  }

  // ===== C. 貨品大圖彈窗（D 案） =====
  {
    const G = async () => p.evaluate(() => window.SHL_LOCAL3D._shop.goods());
    const pop = () => p.evaluate(() => window.SHL_LOCAL3D._shop.pop());
    const ctr = async (id) => { const r = (await G()).find((q) => q.id === id).rect; return toPage(p, r[0] + r[2] / 2, r[1] + r[3] / 2); };
    const away = async () => { const q = await toPage(p, 40, 470); await p.mouse.move(q[0], q[1]); await p.waitForTimeout(300); };
    await away();
    const m3 = await ctr('M3-a'), m2 = await ctr('M2-a');
    await p.mouse.move(m3[0], m3[1]); await p.waitForTimeout(120); const t120 = await pop(); await p.waitForTimeout(130); const t250 = await pop();
    check('彈窗：停 200 ms 才出現（120 ms 沒有、250 ms 有）', !t120.on && t250.on && t250.g === 'M3-a', [t120.on, t250.g]);
    const look = await p.evaluate(() => { const t = document.querySelector('[data-testid=e3-tag]'), im = t.querySelector('[data-testid=e3-pop-img]'), nm = t.querySelector('[data-testid=e3-pop-name]'); return { img: [im.width, im.height, im.naturalWidth, im.naturalHeight], name: parseFloat(getComputedStyle(nm).fontSize), price: t.querySelector('[data-testid=e3-price]').textContent, pe: getComputedStyle(t).pointerEvents, eye: !!t.querySelector('[data-testid=e3-pop-eye]') }; });
    check('彈窗內容：48×24 圖 2× 顯示（96×48）、品名 ≥16 px、價格；平常沒有小眼睛；不接點擊', look.img.join() === '96,48,48,24' && look.name >= 16 && /\d+ 兩/.test(look.price) && look.pe === 'none' && !look.eye, look);
    const geo = await p.evaluate(() => { const P = window.SHL_LOCAL3D._shop, o = P.pop(), r = P.goods().find((q) => q.id === o.g).rect, a = o.rect, gap = Math.max(r[0] - (a[0] + a[2]), a[0] - (r[0] + r[2]), r[1] - (a[1] + a[3]), a[1] - (r[1] + r[3])); return { side: o.side, gap, inside: a[0] >= 8 && a[1] >= 8 && a[0] + a[2] <= 788 && a[1] + a[3] <= 512, a, r }; });
    check('彈窗位置：離貨的點擊框 ≥8 px、夾在場景框內縮 8 px（上方放不下就翻面）', geo.gap >= 8 && geo.inside, geo);
    await p.mouse.move(m2[0], m2[1]); await p.waitForTimeout(16); const sw = await pop();
    check('彈窗：移到相鄰貨品立刻換（不等 200 ms）', sw.on && sw.g === 'M2-a', sw);
    const thru = await p.evaluate(() => { const t = document.querySelector('[data-testid=e3-tag]').getBoundingClientRect(), e = document.elementFromPoint(t.left + t.width / 2, t.top + t.height / 2); return e && e.closest('[data-testid]') && e.closest('[data-testid]').getAttribute('data-testid'); });
    check('彈窗點擊穿透：彈窗中央最上面的是底下的框，不是彈窗', thru && thru !== 'e3-tag', thru);
    await away(); const t1 = await pop();   // 300 ms 後
    await p.mouse.move(m2[0], m2[1]); await p.waitForTimeout(250); const q0 = await toPage(p, 40, 470); await p.mouse.move(q0[0], q0[1]); await p.waitForTimeout(90); const h90 = await pop(); await p.waitForTimeout(120); const h210 = await pop();
    check('彈窗：游標離開 150 ms 後才關（90 ms 還在、210 ms 關了）', !t1.on && h90.on && !h210.on, [t1.on, h90.on, h210.on]);
    // 彈窗出現前就左鍵：照買
    await p.evaluate(() => { window.SHL.state.silver = 300; window.SHL._k.emit(); window.SHL_LOCAL3D._shop.sync(); });
    const s0 = await p.evaluate(() => window.SHL.state.silver);
    const w1 = await ctr('M1-a'); await p.mouse.move(w1[0], w1[1]); await p.waitForTimeout(30); const pre = await pop(); await p.mouse.click(w1[0], w1[1]); await p.waitForTimeout(150);   // W1-a 的中心被學徒的框蓋住（人優先），用 M1-a
    const bought = await p.evaluate((s0) => ({ cost: s0 - window.SHL.state.silver, has: window.SHL.state.pack.some((q) => q && q.k === 'eq' && q.eq.name === '鐵鎚'), last: window.SHL_LOCAL3D._shop.state().last }), s0);
    check('彈窗還沒出現就左鍵：照樣買（不用「第一下開窗、第二下才買」）', !pre.on && bought.cost > 0 && bought.has && bought.last.kind === 'buy', { pre: pre.on, bought });
    await away();
    // 買不起
    await p.evaluate(() => { window.SHL.state.silver = 5; window.SHL._k.emit(); window.SHL_LOCAL3D._shop.sync(); });
    const m1 = await ctr('W2'); await p.mouse.move(m1[0], m1[1]); await p.waitForTimeout(250);
    const sh = await p.evaluate(() => { const e = document.querySelector('[data-testid=e3-tag] [data-testid=e3-price]'); return { cls: e.className, color: getComputedStyle(e).color, txt: e.textContent }; });
    check('買不起：價格改朱、加「差 N 文」', /short/.test(sh.cls) && sh.color === 'rgb(226, 85, 63)' && /差 \d+ 文/.test(sh.txt), sh);
    if (process.argv.includes('--shots')) { fs.mkdirSync(OUT, { recursive: true }); await p.screenshot({ path: path.join(OUT, 'popup_cant_afford.png') }); }
    await p.evaluate(() => { window.SHL.state.silver = 300; window.SHL._k.emit(); window.SHL_LOCAL3D._shop.sync(); });
    await away();
    // 右鍵選單開著時留在原位、犯罪視野下有小眼睛；「檢視」釘住
    const m2b = await ctr('M2-a');   // 買過一次、主角走動過：框的位置重新取
    await p.mouse.move(m2b[0], m2b[1]); await p.waitForTimeout(250); await p.mouse.click(m2b[0], m2b[1], { button: 'right' }); await p.waitForTimeout(60);
    const q1 = await toPage(p, 40, 470); await p.mouse.move(q1[0], q1[1]); await p.waitForTimeout(250);
    const mo = await p.evaluate(() => ({ pop: window.SHL_LOCAL3D._shop.pop(), eye: (document.querySelector('[data-testid=e3-pop-eye]') || {}).dataset, vis: getComputedStyle(document.querySelector('[data-testid=e3-vision]')).display, cells: document.querySelectorAll('[data-testid=e3-vision] g').length }));
    check('右鍵選單開著：大圖留在原位；犯罪視野顯示中：彈窗加小眼睛＋一行字、畫視野格', mo.pop.on && mo.pop.g === 'M2-a' && mo.eye && /^(open|closed)$/.test(mo.eye.state) && mo.vis === 'block' && mo.cells > 0, mo);
    const lk = await p.$('.e3s-menu button[data-a=look]'), lb = await lk.boundingBox(); await p.mouse.click(lb.x + 10, lb.y + 6); await p.waitForTimeout(50);
    await p.mouse.move(q1[0], q1[1] - 30); await p.waitForTimeout(300); const pin = await pop();
    check('「檢視」釘住：移開游標也不關', pin.on && pin.pin && pin.g === 'M2-a', pin);
    if (process.argv.includes('--shots')) await p.screenshot({ path: path.join(OUT, 'popup_pinned.png') });
    await p.keyboard.press('Escape'); await p.waitForTimeout(50); const pe = await pop();
    check('釘住後 Esc：只關彈窗', !pe.on, pe);
    // 釘住後點另一件貨：關掉、同一下照樣做（右鍵＝開選單）
    await p.evaluate(() => window.SHL_LOCAL3D._shop.hover('M2-a', true)); const m3b = await ctr('M3-a');
    await p.mouse.click(m3b[0], m3b[1], { button: 'right' }); await p.waitForTimeout(60);
    const sw2 = await p.evaluate(() => ({ pop: window.SHL_LOCAL3D._shop.pop(), menu: window.SHL_LOCAL3D._shop.state().menu }));
    check('釘住後點另一件貨：關掉釘住的那件，同一下照樣開右鍵選單', !(sw2.pop.on && sw2.pop.g === 'M2-a' && sw2.pop.pin) && sw2.menu, sw2);
    await p.keyboard.press('Escape');
    // 釘住後點非貨處：只關，不走
    await p.evaluate(() => window.SHL_LOCAL3D._shop.hover('M2-a', true));
    { const c0 = await p.evaluate(() => window.SHL_LOCAL3D._t.W().pc.position.toArray().join()), cp = await p.evaluate(() => window.SHL_LOCAL3D._shop.cellPt(33, 23)), q = await toPage(p, cp[0], cp[1]);
      await p.mouse.click(q[0], q[1]); await p.waitForTimeout(80); const r = await p.evaluate((c0) => ({ pop: window.SHL_LOCAL3D._shop.pop().on, moved: window.SHL_LOCAL3D._t.W().pc.position.toArray().join() !== c0 }), c0);
      check('釘住後點非貨處（地板）：只關彈窗、不走路', !r.pop && !r.moved, r); }
    // 被看見時不關、眼睛轉紅
    await p.evaluate(() => { const P = window.SHL_LOCAL3D._shop; P.cfg.steal.ok_rate = 1; P.hover('M2-a'); P.steal('M2-a'); });
    const seen = await p.evaluate(() => ({ pop: window.SHL_LOCAL3D._shop.pop(), eye: (document.querySelector('[data-testid=e3-pop-eye]') || {}).dataset }));
    check('被看見：彈窗不關、小眼睛轉開眼紅', seen.pop.on && seen.eye && seen.eye.state === 'open', seen);
    await p.waitForTimeout(450); const after = await pop();
    check('偷結束（罰）之後關', !after.on, after);
  }
  if (process.argv.includes('--shots')) {
    await at(p, 14); await enter(p); await p.evaluate(() => window.SHL_LOCAL3D._shop.hover('M3-a')); await p.screenshot({ path: path.join(OUT, 'popup_normal.png') });
    await p.evaluate(() => window.SHL_LOCAL3D._shop.hover(null));
  }
  await p.context().close();

  // ===== 截圖與 renderer.info（TA README §5） =====
  if (process.argv.includes('--shots')) {
    fs.mkdirSync(OUT, { recursive: true });
    const q = await open(url + '&fx=0'), LY = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/stage1/huiyao-44x36-layout.json'), 'utf8'));
    const HOUR = { day: 10, dusk: 18, night: 22 }, rows = [];
    const info = () => q.evaluate(() => { const L = window.SHL_LOCAL3D, R = window.SHL_STAGE3D.renderer(); L._t.draw(); L._t.draw(); R.info.autoReset = false; R.info.reset(); L._t.draw(); const o = { calls: R.info.render.calls, tris: R.info.render.triangles, tex: R.info.memory.textures, geo: R.info.memory.geometries }; R.info.autoReset = true; L._t.draw(); return o; });
    const shot = async (id, name, hour, x, z, extra) => {
      await at(q, hour); await q.waitForTimeout(200);
      // 鏡頭中心照 TA target_world；主角站在離它最近、站得上去的格心（鎮上走格、鐵鋪 12 個可站格）——target 可能落在家具裡（V04 在 M 架上）
      await q.evaluate(([x, z]) => { const L = window.SHL_LOCAL3D, E = L._e3, IN = L._shop.data, C = [];
        IN.walk.cells.forEach(([i, j]) => C.push([31 + i, 21 + j])); for (let r = 0; r < 36; r++) for (let c = 0; c < 44; c++) if (E.walkable(c, r)) C.push([c, r]);
        const b = C.map((q) => [q[0] - 21.5, q[1] - 17.5]).sort((a, b) => Math.hypot(a[0] - x, a[1] - z) - Math.hypot(b[0] - x, b[1] - z))[0];
        L._t.place(b[0], b[1], 0); L._t.W().pcAt = { loc: 'huiyao', p: b }; L._e3.settle(); L._shop.sync(); window.__pcAt = b; }, [x, z]);
      if (extra) await extra(); await q.waitForTimeout(150);
      const o = await info(); o.pc = await q.evaluate(() => window.__pcAt); await q.screenshot({ path: path.join(OUT, name + '.png') }); rows.push([id, name, hour, o]); return o;
    };
    for (const v of LY.camera_shots) {
      const tw = v.target_world, hour = v.id === 'V04' ? 22 : HOUR[v.mood] || 10;
      await shot(v.id, v.id + '_' + v.mood, hour, tw[0], tw[2], v.id === 'V04' ? () => q.evaluate(() => { window.SHL_LOCAL3D._e3.door('half'); }) : null);
      if (v.id === 'V04') await q.evaluate(() => window.SHL_LOCAL3D._e3.door(null));
    }
    // 貨品點擊框對 TA 參考值（interior.goods[].click_poly_px，V04／V05 鏡位下）：鏡頭中心不同會整片平移，所以都以 M1-a 的框左上角為原點比
    await at(q, 10); await enter(q);
    const cmp = await q.evaluate(() => { const P = window.SHL_LOCAL3D._shop, IN = P.data, g = P.goods(), bb = (poly) => { const xs = poly.map((v) => v[0]), ys = poly.map((v) => v[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)]; };
      const ta = {}; IN.goods.forEach((d) => { ta[d.id] = bb(d.click_poly_px); }); const o1 = g.find((q) => q.id === 'M1-a').rect, t1 = ta['M1-a'];
      return g.map((q) => { const t = ta[q.id], me = [q.rect[0] - o1[0], q.rect[1] - o1[1], q.rect[2], q.rect[3]], tt = [t[0] - t1[0], t[1] - t1[1], t[2], t[3]]; return [q.id, me.map((v) => Math.round(v * 10) / 10), tt.map((v) => Math.round(v * 10) / 10), me.map((v, i) => Math.round((v - tt[i]) * 10) / 10)]; }); });
    // 全鎮俯瞰（白天）：只把正交鏡頭拉遠來拍；拍完還原
    await at(q, 10);
    await q.evaluate(() => { const A = window.SHL_STAGE3D_DATA.AREA.huiyao; A._o = A.cam.ortho; A._b = A.camBox; A.cam.ortho = 22; A.camBox = null; window.SHL_LOCAL3D._t.place(-1, 0.5, 0); });
    const ov = await info(); await q.screenshot({ path: path.join(OUT, 'town_day_overview.png') }); rows.push(['全鎮', 'town_day_overview', 10, ov]);
    await q.evaluate(() => { const A = window.SHL_STAGE3D_DATA.AREA.huiyao; A.cam.ortho = A._o; A.camBox = A._b; window.SHL_LOCAL3D._t.place(2.5, 1.5, 0); });
    // 地面（廣場與街口近看）：每格一種材質，沒有黑方塊
    await shot('地面', 'ground_plaza_streets', 10, -1.5, 3.0);
    // 6 棟之一的面板原地打開、看得到城鎮
    await at(q, 10); await q.evaluate(() => { const d = window.SHL_STAGE3D_DATA.FOLK.huiyao.doors.hy_inn.at; window.SHL_LOCAL3D._t.place(d[0], d[1], 0); window.SHL_LOCAL3D._t.W().pcAt = { loc: 'huiyao', p: d }; window.SHL.setTab('hy_inn'); });
    await q.waitForTimeout(200); await q.screenshot({ path: path.join(OUT, 'building_panel_inplace.png') }); await q.evaluate(() => window.SHL.setTab(null));
    let txt = '※ 環境：雲端 headless Chromium（' + (await browser.version()) + '）、SwiftShader（無顯卡）、畫布 796×520、視窗 1280×720。renderer.info 是整幀各 pass 加總（場景＋陰影＋後製），站定後第三幀。\n※ 位置與時段照 TA README §5（layout.camera_shots 的 target_world、mood；V04＝夜、打烊、門半開）。白天 10:00、黃昏 18:00、夜 22:00。\n\n' +
      '| 鏡位 | 檔 | 時 | 主角站（世界 x, z） | draw call | 三角形 | textures | geometries |\n|---|---|---|---|---|---|---|---|\n';
    rows.forEach(([id, nm, h, o]) => { txt += '| ' + id + ' | ' + nm + '.png | ' + h + ':00 | ' + (o.pc ? o.pc.join(', ') : '—') + ' | ' + o.calls + ' | ' + o.tris + ' | ' + o.tex + ' | ' + o.geo + ' |\n'; });
    txt += '\n貨品點擊框 vs TA click_poly_px（外接框；以 M1-a 左上為原點；[x, y, w, h] px）\n| 貨 | 實測 | TA | 差 |\n|---|---|---|---|\n';
    cmp.forEach(([id, me, ta, d]) => { txt += '| ' + id + ' | ' + me.join(', ') + ' | ' + ta.join(', ') + ' | ' + d.join(', ') + ' |\n'; });
    fs.writeFileSync(path.join(OUT, 'measure.txt'), txt); console.log(txt);
    await q.context().close();
    // 走去稅卡再走回來（fx=1：截途中與到了）
    const w = await open(url); await at(w, 10);
    { const b = await w.$('[data-testid=spot-gd11]'), bb = await b.boundingBox(); await w.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2); await w.waitForTimeout(500); await w.screenshot({ path: path.join(OUT, 'walk_to_gd11_mid.png') }); await w.waitForTimeout(1500); await w.screenshot({ path: path.join(OUT, 'walk_at_gd11.png') });
      const r = await w.evaluate(() => { const e = document.querySelector('[data-testid=spot-huiyao]').getBoundingClientRect(); return [e.left + e.width / 2, e.top + e.height / 2]; }); await w.mouse.click(r[0], r[1]); await w.waitForTimeout(500); await w.screenshot({ path: path.join(OUT, 'walk_back_mid.png') }); await w.waitForTimeout(1500); await w.screenshot({ path: path.join(OUT, 'walk_back_center.png') }); }
    await w.context().close();
  }

  // ===== FPS（--measure）：白天沿東西大街來回走 20 秒（同 B2 的量法），寫 docs/evidence/stage1-b2b/fps.txt =====
  if (process.argv.includes('--measure')) {
    fs.mkdirSync(OUT, { recursive: true });
    const m = await open(url + '&fps=1'); await at(m, 10); await m.waitForTimeout(1500);
    const t = await m.evaluate(() => new Promise((res) => {
      const t0 = performance.now(); window.SHL_FPS.reset();
      const X = window.SHL_LOCAL3D._x, leg = (k) => { if ((performance.now() - t0) / 1000 >= 20) return res(window.SHL_FPS.text()); X.walkPts(k % 2 ? [[9, 1.5], [-9, 1.5]] : [[-9, 1.5], [9, 1.5]], 4, () => leg(k + 1)); };
      window.SHL_LOCAL3D._t.place(-9, 1.5, 0); leg(0);
    }));
    const head = '※ 雲端 headless Chromium（' + (await browser.version()) + '）、SwiftShader（無顯卡）；灰窯鎮白天，主角沿東西大街（z＝1.5、x −9..9）來回走 20 秒，每趟 4 秒，鏡頭跟著、每幀重畫；畫質固定最高。真顯卡：未量到。\n';
    fs.writeFileSync(path.join(OUT, 'fps.txt'), head + t + '\n'); console.log(head + t);
    await m.context().close();
  }

  check('console 0 error', errs.length === 0, errs.slice(0, 3));
  await browser.close(); srv.close();
  const fail = results.filter((r) => !r).length;
  console.log((results.length - fail) + '/' + results.length + ' 通過');
  process.exit(fail ? 1 : 0);
})();
