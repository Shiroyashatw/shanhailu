/* 《山海錄》v2 前置（?art=3e）：E1 合批＋畫面外裁切、E2 貼圖建立與回收、合批後 hover 照常（Node + Playwright，headless Chromium）。
 * 用法：node tests/e2e-v2pre.js [--shots]（--shots：hover 截圖到 docs/evidence/v2-pre/）
 * 涵蓋：V01–V12 每個 ≤115 draw call、全鎮俯瞰 ≤150、室內自己 ≤8；textures 任何鏡位 ≤150、第二圈 V01→V12 不再增加；
 *   全鎮靜態（房子、牌樓、井、擺件）併成一個群組、圖集一張；畫面外的 mesh 不畫（三角形 frustum：俯瞰比 V01 多）；
 *   13 棟 hover：加亮的是那一棟自己（hit-proxy 只含外框中心在那一棟裡的段、比合併的大 mesh 小），同一時間只亮一棟；
 *   離開灰窯鎮到別的立體場景、再回來：舊的那一區整個回收（worlds 只剩一個）、textures 來回三趟不增加；console 0 error。 */
'use strict';
const fs = require('fs'), http = require('http'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..'), OUT = path.join(ROOT, 'docs/evidence/v2-pre');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.json': 'application/json' };
const results = [];
const check = (name, ok, detail) => { results.push(!!ok); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : '')); };
const serve = () => new Promise((res) => { const s = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; const f = path.join(ROOT, p); if (!f.startsWith(ROOT)) { r.writeHead(404); return r.end(); } fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); }); s.listen(0, '127.0.0.1', () => res(s)); });
const noProbe = () => { let v; Object.defineProperty(window, 'SHL_STAGE3D', { configurable: true, get: () => v, set: (x) => { x.probe = () => {}; v = x; } }); };
const at = (page, hour, loc) => page.evaluate(([hour, loc]) => { const G = window.SHL, S = G.state; S.t = Math.floor(S.t / 1440) * 1440 + hour * 60; window.SHL_TIME._force({ wx: 'clear' }); S.loc = loc || 'huiyao'; S.townTab = null; S.street = null; S.overlay = null; S.scene = window.SHL_DATA.PLACES[S.loc] ? 'town' : 'wild'; G._k.emit(); }, [hour, loc]);

(async () => {
  const srv = await serve(), url = 'http://127.0.0.1:' + srv.address().port + '/index.html?seed=7&fresh=1&origin=drifter&art=3e&lay=44&fx=0';   // v2 大關②：釘在 44×36（斷言綁舊座標）
  const browser = await chromium.launch(), errs = [];
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }); await ctx.addInitScript(noProbe);
  const p = await ctx.newPage(); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto(url); await p.waitForSelector('[data-testid=town]'); await p.waitForFunction(() => window.SHL_LOCAL3D.on(), null, { timeout: 30000 });
  const info = () => p.evaluate(() => { const L = window.SHL_LOCAL3D, R = window.SHL_STAGE3D.renderer(); L._t.draw(); L._t.draw(); R.info.autoReset = false; R.info.reset(); L._t.draw(); const o = { calls: R.info.render.calls, tris: R.info.render.triangles, tex: R.info.memory.textures }; R.info.autoReset = true; return o; });
  const LY = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/stage1/huiyao-44x36-layout.json'), 'utf8')), HOUR = { day: 10, dusk: 18, night: 22 };
  const stand = async (v) => { await at(p, v.id === 'V04' ? 22 : HOUR[v.mood] || 10); await p.evaluate(([x, z]) => { const L = window.SHL_LOCAL3D, E = L._e3, IN = L._shop.data, C = [];
    IN.walk.cells.forEach(([i, j]) => C.push([31 + i, 21 + j])); for (let r = 0; r < 36; r++) for (let c = 0; c < 44; c++) if (E.walkable(c, r)) C.push([c, r]);
    const b = C.map((q) => [q[0] - 21.5, q[1] - 17.5]).sort((a, b) => Math.hypot(a[0] - x, a[1] - z) - Math.hypot(b[0] - x, b[1] - z))[0];
    L._t.place(b[0], b[1], 0); L._t.W().pcAt = { loc: 'huiyao', p: b }; E.settle(); L._shop.sync(); }, [v.target_world[0], v.target_world[2]]); return info(); };

  // ===== E1／E2：各鏡位 =====
  const lap1 = [], lap2 = [];
  for (const v of LY.camera_shots) lap1.push([v.id, await stand(v)]);
  for (const v of LY.camera_shots) lap2.push((await stand(v)).tex);
  check('E1 V01–V12 每個鏡位 ≤115 draw call', lap1.every(([, o]) => o.calls <= 115), lap1.map(([id, o]) => id + ':' + o.calls).join(' '));
  check('E2 textures 任何鏡位 ≤150', lap1.every(([, o]) => o.tex <= 150), lap1.map(([, o]) => o.tex).join(' '));
  check('E2 走完 V01→V12 再走一圈：textures 不再增加', lap2.every((t) => t <= lap1[11][1].tex) && lap2[11] === lap2[0], lap2.join(' '));
  await at(p, 10);
  const ov = await p.evaluate(() => { const A = window.SHL_STAGE3D_DATA.AREA.huiyao; A._o = A.cam.ortho; A._b = A.camBox; A.cam.ortho = 22; A.camBox = null; window.SHL_LOCAL3D._t.place(-1, 0.5, 0); return 0; }).then(info);
  await p.evaluate(() => { const A = window.SHL_STAGE3D_DATA.AREA.huiyao; A.cam.ortho = A._o; A.camBox = A._b; window.SHL_LOCAL3D._t.place(2.5, 1.5, 0); });
  check('E1 全鎮俯瞰 ≤150 draw call、textures ≤150', ov.calls <= 150 && ov.tex <= 150, ov);
  check('E1 畫面外裁切：近看 V01 畫的三角形比全鎮俯瞰少（離開畫面的 mesh 不畫）', lap1[0][1].tris < ov.tris, { V01: lap1[0][1].tris, overview: ov.tris });
  const st = await p.evaluate(() => { const W = window.SHL_LOCAL3D._t.W(), out = { big: 0, atlas: new Set(), parts: 0 };
    W.scene.children.forEach((g) => { if (!g.isGroup) return; const ms = g.children.filter((m) => m.isMesh && m.geometry.userData.parts); if (ms.length > out.big) { out.big = ms.length; out.parts = ms.reduce((s, m) => s + m.geometry.userData.parts.length, 0); out.atlas = new Set(ms.filter((m) => m.material.map && m.material.map.userData.atl).map((m) => m.material.map.uuid)).size; } });
    return out; });
  check('E1 全鎮靜態（房子、牌樓、井、擺件）併成一個群組：≤40 個 mesh、背後 ≥200 段原件、圖集 1 張', st.big > 0 && st.big <= 40 && st.parts >= 200 && st.atlas === 1, st);
  // 室內 ≤8
  await at(p, 14);
  const inn = await p.evaluate(() => { const L = window.SHL_LOCAL3D, sh = L._e3.shell(); L._t.place(sh.inPt[0], sh.inPt[1], 0); L._t.W().pcAt = { loc: 'huiyao', p: sh.inPt }; L._e3.settle(); L._shop.sync();
    const R = window.SHL_STAGE3D.renderer(), I = L._t.W().shell.inner, m = () => { R.info.autoReset = false; R.info.reset(); L._t.draw(); const k = R.info.render.calls; R.info.autoReset = true; return k; }; const a = m(); I.visible = false; const b = m(); I.visible = true; L._t.draw(); return a - b; });
  check('E1 室內（石記鐵鋪）自己 ≤8 draw call', inn <= 8, inn);

  // ===== 合批後 hover：hit-proxy 只亮那一棟 =====
  await at(p, 10); await p.evaluate(() => { window.SHL_LOCAL3D._t.place(-1, 1.5, 0); });
  const ids = await p.evaluate(() => [...document.querySelectorAll('[data-testid^="bld-"]')].map((e) => e.getAttribute('data-testid').slice(4)));
  const hov = [];
  for (const id of ids) {
    const pt = await p.evaluate((id) => { const e = document.querySelector('[data-testid="bld-' + id + '"]'), r = e.getBoundingClientRect(); for (let j = 2; j < 12; j++) for (let i = 1; i < 10; i++) { const x = r.left + r.width * i / 10, y = r.top + r.height * j / 13, q = document.elementFromPoint(x, y), t = q && q.closest('[data-testid]'); if (t === e) return [x, y]; } return null; }, id);
    if (!pt) { hov.push({ id, skip: '畫面外' }); continue; }
    await p.mouse.move(pt[0], pt[1]); await p.waitForTimeout(60);
    hov.push(await p.evaluate((id) => { const H = window.SHL_LOCAL3D._hit, o = H.objs()['bld:' + id], s = H.state();
      if (!o || !o.ov) return { id, hl: s.hl, none: true };
      const shown = o.ov.filter((m) => m.visible).length, big = o.meshes.filter((m) => m.layers.mask === 0 && m.parent && m.parent.isMesh), small = big.every((m) => m.geometry.attributes.position.count < m.parent.geometry.attributes.position.count);
      const all = Object.values(H.objs()).filter((q) => q !== o && q.ov && q.ov.some((m) => m.visible)).length;
      return { id, hl: s.hl, meshes: o.meshes.length, proxies: big.length, shown, small, others: all }; }, id));
  }
  const live = hov.filter((h) => !h.skip);
  check('hover 合批後的房子：滑鼠移上去亮的是那一棟（hl＝bld:id、加亮層都打開、至少一個 hit-proxy（石記鐵鋪會淡出、沒併：不用 proxy）、proxy 比合併的大 mesh 小、別棟不亮）', live.length >= 3 && live.every((h) => h.hl === 'bld:' + h.id && h.meshes > 0 && h.shown === h.meshes && (h.proxies > 0 || h.id === 'hy_smith') && h.small && h.others === 0), hov);
  if (process.argv.includes('--shots')) {
    fs.mkdirSync(OUT, { recursive: true }); const h = live[0]; const pt = await p.evaluate((id) => { const r = document.querySelector('[data-testid="bld-' + id + '"]').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * 0.6]; }, h.id);
    await p.mouse.move(pt[0], pt[1]); await p.waitForTimeout(80); await p.screenshot({ path: path.join(OUT, 'hover_merged_' + h.id + '.png') });
  }
  await p.mouse.move(5, 700);

  // ===== 離開要回收 =====
  const other = 'chishi';   // 赤石廢礦（野外的立體場景）
  const trips = [];
  for (let k = 0; k < 3; k++) {
    await at(p, 10, other); await p.waitForTimeout(100); const o1 = await p.evaluate(() => ({ on: window.SHL_LOCAL3D.on(), w: window.SHL_LOCAL3D._x.worlds() ? Object.keys(window.SHL_LOCAL3D._x.worlds()) : [] }));
    await at(p, 10); await p.waitForTimeout(100); const i2 = await info(); const o2 = await p.evaluate(() => Object.keys(window.SHL_LOCAL3D._x.worlds()));
    trips.push({ there: o1, back: o2, tex: i2.tex });
  }
  check('離開灰窯鎮到 ' + other + '、再回來（三趟）：舊的那一區回收（worlds 只剩目前這一區）、textures 不增加', other && trips.every((t) => t.there.w.length === 1 && t.back.length === 1 && t.back[0] === 'huiyao') && trips[2].tex <= trips[0].tex, trips);
  check('console 0 error', errs.length === 0, errs.slice(0, 3));
  await browser.close(); srv.close();
  const fail = results.filter((r) => !r).length;
  console.log((results.length - fail) + '/' + results.length + ' 通過');
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
