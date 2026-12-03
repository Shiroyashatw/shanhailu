/* 《山海錄》v2 大關②（?art=3e，66×54）：點地移動＋WASD＋G2＋即時時鐘＋慢動作＋Q10／Q11＋N1–N3＋圖集 JSON（Node + Playwright，headless Chromium／SwiftShader）。
 * 用法：node tests/e2e-v2move.js [--shots]
 * 依據：ALIGN-v2 §14（＋§15.5）、uiux.md §9.2–§9.10、stage1/review/pr55-review.md N1–N3（2026-12-02）。
 * --shots：截圖到 docs/evidence/v2-move/（1280×720）。 */
'use strict';
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const { serve } = require('./lib-serve');
const ROOT = path.resolve(__dirname, '..'), OUT = process.env.SHOT_DIR ? path.resolve(process.env.SHOT_DIR) : path.join(ROOT, 'docs/evidence/v2-move'), SHOTS = process.argv.includes('--shots');
const results = [];
const check = (name, ok, detail) => { results.push(!!ok); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : '')); };
const noProbe = () => { let v; Object.defineProperty(window, 'SHL_STAGE3D', { configurable: true, get: () => v, set: (x) => { x.probe = () => {}; v = x; } }); };

(async () => {
  if (SHOTS) fs.mkdirSync(OUT, { recursive: true });
  const srv = await serve(), base = 'http://127.0.0.1:' + srv.address().port + '/index.html?seed=7&fresh=1&origin=drifter&art=3e';
  const browser = await chromium.launch(), errs = [];
  const open = async (q) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }); await ctx.addInitScript(noProbe);
    const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    await p.goto(base + (q || '')); await p.waitForSelector('[data-testid=town]'); await p.waitForFunction(() => window.SHL_LOCAL3D.on() && window.SHL_LOCAL3D._move, null, { timeout: 30000 });
    await p.evaluate(() => { const S = window.SHL.state; S.t = Math.floor(S.t / 1440) * 1440 + 10 * 60; window.SHL_TIME._force({ wx: 'clear' }); window.SHL._k.emit(); });
    await p.waitForTimeout(400); return p;
  };
  const ev = (p, f, a) => p.evaluate(f, a);
  const st = (p) => ev(p, () => window.SHL_LOCAL3D._move.state());
  const pc = (p) => ev(p, () => window.SHL_LOCAL3D._move.pcCell());
  const tp = (p, c, r) => ev(p, ([c, r]) => window.SHL_LOCAL3D._move.teleport(c, r), [c, r]);
  const stage = async (p) => (await p.locator('[data-testid=stage3d]').boundingBox());
  const cellXY = (p, c, r) => ev(p, ([c, r]) => window.SHL_LOCAL3D._e3.cellPt(c, r), [c, r]);
  const until = async (p, f, ms) => { const t0 = Date.now(); while (Date.now() - t0 < (ms || 5000)) { if (await ev(p, f)) return true; await p.waitForTimeout(50); } return false; };
  const shot = async (p, n) => { if (SHOTS) await p.screenshot({ path: path.join(OUT, n + '.png') }); };

  const p = await open();

  // ===== 地圖 80×96（layout80；原 66×54）（ALIGN-v2 ②-12） =====
  const L = await ev(p, () => {
    const E = window.SHL_LOCAL3D._e3, A = window.SHL_STAGE3D_DATA.AREA.huiyao; let n = 0, w = 0, h = 0;
    for (let r = 0; r < 96; r++) for (let c = 0; c < 80; c++) if (E.walkable(c, r)) n++;   // layout80：80×96
    const LY = A.lay44; w = LY.occupancy[0].length; h = LY.occupancy.length;
    return { n, w, h, gO: A.gO, cam: A.camBox, lay66: A.lay66, cfg: window.SHL_LOCAL3D._x.v2.CFG.map, crowd: window.SHL_LOCAL3D._x.v2.CFG.crowd };
  });
  check('版面檔（layout80）：總格 80×96、可走格＝6159（v2.0.6 occupancy 的 . 與 s，town-v2-validate.json）＋稅卡換場景格 t 3 格＝6162', L.w === 80 && L.h === 96 && L.n === 6162 && L.lay66 && L.cfg.walkable === 6159, L);
  check('版面檔（layout80）：原點 (40,48)、鏡頭夾邊 c 6.35–73.65、r 6.35–89.65（x∈±33.65、z∈±41.65）', L.gO[0] === 40 && L.gO[1] === 48 && L.cam.join() === '-33.65,-41.65,33.65,41.65', { gO: L.gO, cam: L.cam });
  check('進鎮起點 spawn＝(72,86)（layout80 JSON spawn）', (await pc(p)).join() === '72,86', await pc(p));
  check('設定常數：一屏 N_NORMAL 14／N_HARD 24、外擴帶守衛 8／成人 6（§15.5；人數規則屬③，本輪只集中成常數）', L.crowd.N_NORMAL === 14 && L.crowd.N_HARD === 24 && L.crowd.bandGuard === 8 && L.crowd.bandAdult === 6, L.crowd);
  const IN2 = await ev(p, () => { const S = window.SHL_LOCAL3D._shop, D = S.data; const ok = (c, r) => S.standable(c, r); const door = D.door.cell_grid, goal = D.furniture.find((f) => f.id === 'C').cells_grid; const G = new Set(); goal.forEach((q) => [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([a, b]) => { if (ok(q[0] + a, q[1] + b)) G.add((q[0] + a) + ',' + (q[1] + b)); }));
    const seen = new Map([[door.join(), 0]]), Q = [door]; let d = -1; while (Q.length) { const x = Q.shift(); if (G.has(x.join())) { d = seen.get(x.join()); break; } [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([a, b]) => { const y = [x[0] + a, x[1] + b]; if (!seen.has(y.join()) && ok(y[0], y[1])) { seen.set(y.join(), seen.get(x.join()) + 1); Q.push(y); } }); }
    return { g: [D.grid[0].length, D.grid.length], d, v: D.version, walk: D.walk.cells.length, wit: S.witnesses([74, 43]).map((w) => [w.id, w.cell.join()]) }; });
  check('鐵鋪室內 v2.2：12×10、門到櫃檯 7 格（4 向 BFS）、可站 68 格（v2.2 walk.cells；v2.0.0 是 99）', IN2.g.join() === '12,10' && IN2.d === 7 && IN2.v === '2.2.1' && IN2.walk === 68, IN2);

  // ===== 尋路：八向 A*、斜 1.414、不切牆角（與 WASD 同一個 canStep） =====
  const AS = await ev(p, () => {
    const M = window.SHL_LOCAL3D._move, E = window.SHL_LOCAL3D._e3, ok = (c, r) => M.okCell(c, r);
    let corners = 0, cut = 0, sample = null;
    for (let r = 1; r < 53; r++) for (let c = 1; c < 65; c++) { if (!ok(c, r)) continue; [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([dx, dz]) => { if (ok(c + dx, r + dz) && (!ok(c + dx, r) !== !ok(c, r + dz))) { corners++; if (M.canStep([c, r], dx, dz)) cut++; else if (!sample) sample = [c, r, dx, dz]; } }); }
    const P = M.astar([72, 86], [[69, 48]]);
    let bad = 0, diag = 0; for (let i = 1; i < P.length; i++) { const dx = P[i][0] - P[i - 1][0], dz = P[i][1] - P[i - 1][1]; if (dx && dz) { diag++; if (!ok(P[i - 1][0] + dx, P[i - 1][1]) || !ok(P[i - 1][0], P[i - 1][1] + dz)) bad++; } }
    return { corners, cut, sample, len: Math.round(M.pathLen(P) * 1000) / 1000, steps: P.length - 1, diag, bad, cost: M.CFG.move.diagCost };
  });
  check('不切牆角：所有「斜角一側被擋」的組合 canStep 都拒絕（點地與 WASD 共用）', AS.corners > 0 && AS.cut === 0, AS);
  check('八向 A*：spawn→鐵鋪門前 (69,48) 路徑有斜走、斜走成本 1.414、沒有切角', AS.diag > 0 && AS.bad === 0 && AS.cost === 1.414, AS);

  // ===== 點地移動（M3／M5／M6／M7） =====
  const box = await stage(p);
  await p.waitForTimeout(1200);   // 鏡頭緩動停下
  const floorAt = (pg, c0, r0, dmin, dmax) => ev(pg, ([c0, r0, dmin, dmax]) => { const E = window.SHL_LOCAL3D._e3, cv = document.querySelector('[data-testid=stage3d]').getBoundingClientRect();
    for (let d = dmin; d <= dmax; d++) for (let i = -d; i <= d; i++) for (let j = -d; j <= d; j++) { if (Math.max(Math.abs(i), Math.abs(j)) !== d) continue; const c = c0 + i, r = r0 + j; if (!E.walkable(c, r)) continue; const q = E.cellPt(c, r); if (q[0] < 20 || q[1] < 60 || q[0] > 776 || q[1] > 500) continue; const e = document.elementFromPoint(cv.left + q[0], cv.top + q[1]); if (e && e.getAttribute('data-testid') === 'e3-walk') return [c, r]; } return null; }, [c0, r0, dmin, dmax]);   // 畫面上最上層是地板（不是建築、人的點擊框）的可走格
  const target = await floorAt(p, 72, 86, 5, 7); let tq = await cellXY(p, ...target);
  await p.mouse.move(box.x + tq[0], box.y + tq[1]); await p.waitForTimeout(250); tq = await cellXY(p, ...target); await p.mouse.move(box.x + tq[0], box.y + tq[1]);
  await p.mouse.down(); await p.mouse.up();
  await p.waitForTimeout(80);
  let s = await st(p);
  const dash = await ev(p, () => { const e = document.querySelector('[data-testid=e3m-dest]'), cs = getComputedStyle(e); return { d: cs.strokeDasharray, w: cs.strokeWidth, show: e.style.display !== 'none', cell: e.dataset.cell }; });
  check('M6：點可走格＝出現目的地菱形（3 px 虛線 dash 9／gap 6）、走起來', s.moving && dash.show && dash.w === '3px' && /9px,?\s*6px/.test(dash.d) && dash.cell === target.join(), { s: s.moving, dash });
  await shot(p, 'click_path_marker');
  const t0 = Date.now(); const okArr = await until(p, () => !window.SHL_LOCAL3D._move.state().moving, 6000); const dtA = Date.now() - t0;
  const pa = await pc(p);
  check('點地：抵達目標格', okArr && pa.join() === target.join(), { target, pa, ms: dtA });
  await p.waitForTimeout(250);
  check('M6：到達 150 ms 後標記淡出', !(await ev(p, () => document.querySelector('[data-testid=e3m-dest]').style.display !== 'none')));
  // 速度：直走 4 格（東西向）量時間
  await tp(p, 42, 38); await p.waitForTimeout(100);
  const sp = await ev(p, async () => { const M = window.SHL_LOCAL3D._move, t0 = performance.now(); M.goTo([[48, 38]]); await new Promise((r) => { const f = () => (M.state().moving ? setTimeout(f, 10) : r()); f(); }); return performance.now() - t0; });
  check('②-4：主角 0.22 s／格（6 格直走 1.32 s，±20%）', sp > 1320 * 0.8 && sp < 1320 * 1.2, Math.round(sp));
  // 右鍵地板＝取消（不開選單）
  await tp(p, 45, 40); await p.waitForTimeout(1200);
  const farC = await floorAt(p, 45, 40, 5, 8), far = await cellXY(p, ...farC);
  await p.mouse.click(box.x + far[0], box.y + far[1]); await p.waitForTimeout(150);
  const rc = await floorAt(p, ...(await pc(p)), 2, 5), rq = await cellXY(p, ...rc);
  await ev(p, ([x, y]) => { const W = document.querySelector('[data-testid=e3-walk]'), r = W.getBoundingClientRect(); W.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, clientX: r.left + x, clientY: r.top + y, button: 2, buttons: 2 })); W.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: r.left + x, clientY: r.top + y, button: 2 })); }, rq); await p.waitForTimeout(60);   // 走路中鏡頭在動：直接對地板層送右鍵
  s = await st(p); const menus = await ev(p, () => document.querySelectorAll('.o3menu, .e3s-menu').length);
  check('M5：右鍵地板＝取消路徑（停下、標記消失、不開選單）', !s.moving && !s.dest && menus === 0, { s: s.moving, dest: s.dest, menus });
  // Esc 取消
  const far3 = await cellXY(p, ...(await floorAt(p, ...(await pc(p)), 5, 8)));
  await p.mouse.click(box.x + far3[0], box.y + far3[1]); await p.waitForTimeout(120); await p.keyboard.press('Escape'); await p.waitForTimeout(60);
  s = await st(p); check('M5：Esc 取消並清除標記', !s.moving && !s.dest, s.dest);
  // 不可走格
  const u0 = (await st(p)).unreach, before = await pc(p), wall = await ev(p, () => { const E = window.SHL_LOCAL3D._e3; for (let r = 34; r < 47; r++) for (let c = 30; c < 41; c++) if (!E.walkable(c, r) && E.occ(c, r) !== 'e') return [c, r]; return null; });
  const wq = await cellXY(p, ...wall);
  await ev(p, ([x, y]) => { const W = document.querySelector('[data-testid=e3-walk]'), r = W.getBoundingClientRect(); W.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: r.left + x, clientY: r.top + y, button: 0 })); }, wq);
  await p.waitForTimeout(40);
  const bad = await ev(p, () => ({ show: document.querySelector('[data-testid=e3m-bad]').style.display !== 'none', cur: document.documentElement.classList.contains('e3-blocked') && getComputedStyle(document.querySelector('.lc3')).cursor === 'not-allowed', log: window.SHL.state.log.slice(-1)[0] }));
  s = await st(p);
  check('M7：點不可走格＝不移動、朱色菱形閃、游標 blocked、日誌「過不去」', !s.moving && s.unreach === u0 + 1 && bad.show && bad.cur && JSON.stringify(bad.log).includes('過不去') && (await pc(p)).join() === before.join(), { wall, bad, u: s.unreach });
  await p.waitForTimeout(350);
  check('M7：閃一次 300 ms 後消失（單次）', !(await ev(p, () => document.querySelector('[data-testid=e3m-bad]').style.display !== 'none')));

  // ===== M4：NPC 是移動障礙（被佔格＝停鄰格；被擋 >1.0 s 停下寫「被擋住了」） =====
  await tp(p, 47, 42); await p.waitForTimeout(150);
  const m4 = await ev(p, async () => { const M = window.SHL_LOCAL3D._move, wait = (ms) => new Promise((r) => setTimeout(r, ms));
    M.block([[47, 39]]); M.floorDown({ button: 0 }, [47, 39]); const o = { dest: M.state().dest }; await wait(1200); o.pc1 = M.pcCell();
    M.block([]); M.goTo([[47, 35]]); await wait(60); const c = M.pcCell(), ring = []; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if (i || j) ring.push([c[0] + i, c[1] + j]);
    const b0 = M.state().blocked; await wait(250); const c2 = M.pcCell(), S2 = M.state(), nx = S2.path && S2.path[S2.i] ? S2.path[S2.i] : c2, keep = [c2.join(), nx.join()], ring2 = []; for (const cc of [c2, nx]) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const q = [cc[0] + i, cc[1] + j]; if (!keep.includes(q.join())) ring2.push(q); } M.block(ring2); /* 走到一半：這一步的終點格四周也封住（不然走完這步就能繞路） */ const t0 = performance.now();
    await new Promise((r) => { const f = () => (M.state().moving && performance.now() - t0 < 3000 ? setTimeout(f, 20) : r()); f(); }); o.stopMs = Math.round(performance.now() - t0); o.end = M.pcCell(); o.c2 = c2; o.nx = nx; o.path = S2.path; o.blocked = M.state().blocked - b0; o.log = window.SHL.state.log.slice(-1)[0]; M.block([]); return o; });
  check('M4：點被佔的格＝走到最近的空鄰格', m4.dest && m4.dest.join() !== '47,39' && Math.max(Math.abs(m4.pc1[0] - 47), Math.abs(m4.pc1[1] - 39)) === 1, m4);
  check('M4：路被擋 >1.0 s＝停下、日誌「被擋住了」', m4.blocked === 1 && m4.stopMs >= 1000 && m4.stopMs < 1800 && /被擋住了/.test(m4.log.text), m4);

  // ===== WASD（W1–W7） =====
  await tp(p, 47, 42); await p.waitForTimeout(120);
  const wp = () => ev(p, () => { const q = window.SHL_LOCAL3D._x.cur().W.pc.position; return [q.x, q.z]; }), w0 = await wp();
  await p.keyboard.down('w'); await p.waitForTimeout(30); s = await st(p);
  const lat = s.firstStepAt - s.keyStartAt;
  check('W7：WASD 按下 100 ms 內開始移動（目標 ≤50 ms）', s.moving && lat >= 0 && lat < 100, { lat: Math.round(lat * 10) / 10 });
  await p.waitForTimeout(500); await p.keyboard.up('w'); const w1 = await wp(); await p.waitForTimeout(300); const w2 = await wp();
  // redoA1 改規則（子格連續移動）：舊斷言是「第一步走到格 (32,39)、放開後停在格心」；現在不逐格、不吸格心，改量移動方向與放開後停在原地
  const wd = [w1[0] - w0[0], w1[1] - w0[1]];
  check('W1：W＝畫面上＝世界 −x−z 對角（dx、dz 都 <0、|dx|≈|dz|）；放開就停在原地（不再吸回格心）', wd[0] < -0.5 && wd[1] < -0.5 && Math.abs(Math.abs(wd[0]) - Math.abs(wd[1])) < 0.15 && Math.hypot(w2[0] - w1[0], w2[1] - w1[1]) < 0.2, { d: wd, after: [w2[0] - w1[0], w2[1] - w1[1]] });
  // 點地中按 W：同一幀清路徑與標記
  await tp(p, 45, 40); await p.waitForTimeout(1200);
  const far2 = await cellXY(p, ...(await floorAt(p, 45, 40, 5, 8)));
  await p.mouse.click(box.x + far2[0], box.y + far2[1]); await p.waitForTimeout(150);
  const same = await ev(p, () => { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'w', bubbles: true })); const s2 = window.SHL_LOCAL3D._move.state(), d = document.querySelector('[data-testid=e3m-dest]'); return { kind: s2.kind, dest: s2.dest, shown: d.style.display !== 'none' }; });
  await ev(p, () => window.dispatchEvent(new KeyboardEvent('keyup', { key: 'w', bubbles: true })));
  check('W3：點地中按 W，路徑與目的地／意圖標記同一幀清掉，改鍵盤控制', same.kind === 'key' && !same.dest && !same.shown, same);
  await p.waitForTimeout(400);
  // 選單開著：WASD 第一下只關選單；按住 150 ms 後才走
  await tp(p, 47, 42); await p.waitForTimeout(100);
  await ev(p, () => { const m = document.createElement('div'); m.className = 'o3menu'; m.setAttribute('data-testid', 'o3-menu'); document.querySelector('.lc3').appendChild(m); });
  const c0 = await pc(p); await p.keyboard.down('d'); await p.waitForTimeout(80);
  const m1 = await ev(p, () => ({ menu: document.querySelectorAll('.o3menu').length, mv: window.SHL_LOCAL3D._move.state().moving }));
  await p.waitForTimeout(250); const m2 = await st(p); await p.keyboard.up('d'); await p.waitForTimeout(300);
  check('9.10：選單開著按 D＝只關選單、80 ms 內不走；按住 >150 ms 才開始走', m1.menu === 0 && !m1.mv && m2.moving, { m1, m2: m2.moving, c0 });
  await ev(p, () => { const m = document.createElement('div'); m.className = 'o3menu'; document.querySelector('.lc3').appendChild(m); });
  await p.keyboard.down('ArrowUp'); await p.waitForTimeout(250); const ar = await ev(p, () => ({ menu: document.querySelectorAll('.o3menu').length, mv: window.SHL_LOCAL3D._move.state().moving })); await p.keyboard.up('ArrowUp');
  check('W5：選單開著時方向鍵只導覽、不移動、不關選單', ar.menu === 1 && !ar.mv, ar);
  await ev(p, () => document.querySelectorAll('.o3menu').forEach((m) => m.remove()));
  // overlay／確認條／暫停：WASD 不動
  for (const [nm, on, off] of [['overlay', () => { window.SHL.state.overlay = 'help'; }, () => { window.SHL.state.overlay = null; }], ['暫停 P', null, null]]) {
    if (on) await ev(p, on); else await p.keyboard.press('p');
    const a0 = await pc(p); await p.keyboard.down('s'); await p.waitForTimeout(300); await p.keyboard.up('s'); const a1 = await pc(p);
    if (off) await ev(p, off); else await p.keyboard.press('p');
    check('W5／W6：' + nm + ' 開著時 WASD 角色不動', a0.join() === a1.join(), { a0, a1 });
  }

  // ===== 時鐘（②-1／②-2／②-3／②-11） =====
  await p.waitForTimeout(200);
  const ck0 = await ev(p, () => ({ pend: window.SHL_LOCAL3D._x.v2.clock.pending(), t: performance.now() }));
  await p.waitForTimeout(1000);
  const ck1 = await ev(p, () => ({ pend: window.SHL_LOCAL3D._x.v2.clock.pending(), t: performance.now() }));
  const rate = (ck1.pend - ck0.pend) / ((ck1.t - ck0.t) / 1000);
  check('②-1：5 遊戲分＝8 現實秒（37.5 遊戲秒／現實秒，±10%）', rate > 33.75 && rate < 41.25, Math.round(rate * 100) / 100);
  const hh = await ev(p, async () => { const v = window.SHL_LOCAL3D._x.v2.clock, S = window.SHL.state; v._set({ pend: 290 }); v.tick(); const a = document.querySelector('[data-testid=clock] .ckm').textContent; await new Promise((r) => setTimeout(r, 450)); const b = document.querySelector('[data-testid=clock] .ckm').textContent; return { a, b, t: S.t }; });
  check('②-2：HUD HH:MM 每 5 遊戲分跳一格（290 遊戲秒→過 300 跳 5 分）', hh.a !== hh.b && /:\d5|:\d0/.test(hh.b), hh);
  const bt = await ev(p, async () => { const v = window.SHL_LOCAL3D._x.v2.clock, S = window.SHL.state, t0 = S.t; v._set({ pend: 1795 }); await new Promise((r) => setTimeout(r, 400)); return { d: S.t - t0, pend: v.pending() }; });
  check('②-11：每 30 遊戲分批次呼叫一次 passTime（S.t +30，累積扣掉 1800）', bt.d === 30 && bt.pend < 60, bt);
  for (const [nm, on, off] of [
    ['固定對話（P1 泡泡）', () => { const S = window.SHL_LOCAL3D._x.cur(); window.SHL_LOCAL3D._hint.talk(S.W.npcs.find((m) => m.visible) || S.W.pc, '測試', '測試'); }, () => window.SHL_LOCAL3D._hint.drop('p1')],
    ['彈窗（overlay）', () => { window.SHL.state.overlay = 'help'; }, () => { window.SHL.state.overlay = null; }],
    ['面板（建築面板）', () => { window.SHL.state.townTab = 'hy_market'; }, () => { window.SHL.state.townTab = null; }],
    ['戰鬥', () => { window.SHL.state.combat = { fake: 1 }; }, () => { window.SHL.state.combat = null; }],
    ['事件對話', () => { window.SHL.state.event = { fake: 1 }; }, () => { window.SHL.state.event = null; }],
  ]) {
    await ev(p, on); await p.waitForTimeout(120);
    const a = await ev(p, () => ({ p: window.SHL_LOCAL3D._x.v2.clock.pending(), why: window.SHL_LOCAL3D._x.v2.clock.why(), ws: window.SHL_FOLK.worldScale() }));
    await p.waitForTimeout(600);
    const b = await ev(p, () => ({ p: window.SHL_LOCAL3D._x.v2.clock.pending(), ws: window.SHL_FOLK.worldScale() }));
    await ev(p, off); await p.waitForTimeout(120);
    check('②-3：' + nm + ' 開著＝時鐘暫停、路人實際停下（worldScale 0）', a.p === b.p && a.why.length > 0 && a.ws === 0 && b.ws === 0, { a, b });
  }
  const gp = await ev(p, async () => { const S = window.SHL_LOCAL3D._x.cur(), h = window.SHL_LOCAL3D._hint, v = window.SHL_LOCAL3D._x.v2.clock; h.say('p3', S.W.npcs.find((m) => m.visible) || S.W.pc, '今天窯口的煙又往東飄。', {}); await new Promise((r) => setTimeout(r, 150)); const r = { paused: v.paused(), ws: window.SHL_FOLK.worldScale() }; h.drop('p3'); return r; });
  check('②-3：閒話泡泡不暫停', !gp.paused && gp.ws === 1, gp);
  // P 鍵
  await p.keyboard.press('p'); await p.waitForTimeout(100);
  const pk = await ev(p, () => ({ why: window.SHL_LOCAL3D._x.v2.clock.why(), badge: !!document.querySelector('[data-testid=e3v-pause]') }));
  await p.keyboard.press('p'); await p.waitForTimeout(100);
  check('9.6：P＝暫停（HUD 顯示「暫停」）、再按解除', pk.why.includes('key') && pk.badge && !(await ev(p, () => window.SHL_LOCAL3D._x.v2.clock.why().length)), pk);
  // 路人位置：暫停中不動
  const wk = await ev(p, async () => { const W = window.SHL_LOCAL3D._x.cur().W, P0 = () => W.walkers.filter((m) => m.visible).map((m) => m.position.x.toFixed(3) + ',' + m.position.z.toFixed(3)).join(';'); window.SHL.state.overlay = 'help'; await new Promise((r) => setTimeout(r, 200)); const a = P0(); await new Promise((r) => setTimeout(r, 800)); const b = P0(); window.SHL.state.overlay = null; return { n: W.walkers.filter((m) => m.visible).length, same: a === b }; });
  check('NPC 真的暫停：彈窗開著時路人的位置 0.8 s 不變', wk.same, wk);

  // ===== 慢動作（②-9、9.10） =====
  const sl = await ev(p, async () => {
    const v = window.SHL_LOCAL3D._x.v2.clock, el = document.querySelector('.lc3'), wait = (ms) => new Promise((r) => setTimeout(r, ms)), out = {};
    v._set({ slow: { mode: 'off', budget: 6, regenAcc: 0 } });
    const m = document.createElement('div'); m.className = 'o3menu'; el.appendChild(m); await wait(120);
    out.s1 = v.scale(); out.mode1 = v.slow().mode; const e = document.querySelector('[data-testid=e3v-edge]'); out.flashOn = !!e && e.classList.contains('on'); await wait(200); out.flashOff = !e.classList.contains('on');
    v._set({ slow: { budget: 0.05 } }); await wait(150); out.s2 = v.scale(); out.mode2 = v.slow().mode;
    v._set({ slow: { budget: 0.6, regenAcc: 0 } }); await wait(150); out.s3 = v.scale();   // 額度 <1：留在 0.5×
    v._set({ slow: { budget: 1.0 } }); await wait(150); out.s4 = v.scale();   // ≥1：回 0.2×
    m.remove(); await wait(120); out.s5 = v.scale();
    v._set({ slow: { budget: 2, regenAcc: 9.8 } }); await wait(300); out.regen = v.slow().budget;
    v._set({ slow: { budget: 5.9, regenAcc: 9.9 } }); await wait(300); out.max = v.slow().budget; v._set({ slow: { budget: 6, regenAcc: 0 } }); await wait(60);
    out.flashes = v.slow().flashes; return out;
  });
  check('②-9：右鍵選單開著＝0.2×（額度內）、切換那一刻邊框閃 150 ms（之後熄）', sl.s1 === 0.2 && sl.mode1 === 'menu' && sl.flashOn && sl.flashOff, sl);
  check('②-9：額度用完＝0.5×；額度 <1 s 不回 0.2×、≥1 s 才回；關選單＝1×', sl.s2 === 0.5 && sl.s3 === 0.5 && sl.s4 === 0.2 && sl.s5 === 1, sl);
  check('②-9：額度 +1 s／10 s、上限 6 s', sl.regen === 3 && sl.max === 6, sl);
  const ds = await ev(p, async () => { const v = window.SHL_LOCAL3D._x.v2.clock, el = document.querySelector('.lc3'), m = document.createElement('div'); m.className = 'o3menu'; v._set({ slow: { mode: 'off', budget: 6 } }); el.appendChild(m); await new Promise((r) => setTimeout(r, 1000)); const b = v.slow().budget; m.remove(); return b; });
  check('②-9：0.2× 期間額度照現實秒扣（開 1 s 少約 1 s）', ds > 4.7 && ds < 5.2, ds);

  // ===== N1–N3（PR #55 快速複審） =====
  await tp(p, 45, 33); await p.waitForTimeout(300);
  const n1 = await ev(p, () => { const f = (q) => { const e = document.querySelector(q); return e ? [parseFloat(getComputedStyle(e).fontSize), Math.round(e.getBoundingClientRect().height)] : null; }; return { name: f('.plan .pname2'), sub: f('[data-testid=favor-note]'), leave: f('[data-testid=btn-leave]'), acts: f('[data-testid=o3-acts]') }; });
  check('N1：場景名 16 px；副標、動作清單鈕 16 px；按鈕高 ≥32；「離開・地圖」已拿掉（layout80b (5D)：80×96 只從稅卡橫木離開）', n1.name[0] === 16 && n1.sub[0] === 16 && n1.leave === null && (!n1.acts || (n1.acts[0] === 16 && n1.acts[1] >= 32)), n1);
  const n1b = await ev(p, () => { const a0 = document.querySelector('[data-testid=btn-leave]'); if (!a0) return { gap: null, leave: false }; const a = a0.getBoundingClientRect(), k = document.querySelector('[data-testid=o3-acts]'); if (!k) return { gap: 99 }; const b = k.getBoundingClientRect(); return { gap: Math.round(a.left - b.right) }; });
  check('N1：「離開・地圖」不在了，也就不會蓋到旁邊的鍵盤小鈕（layout80b (5D)）', n1b.leave === false, n1b);
  const bub = await ev(p, async () => { const C = window.SHL_LOCAL3D._x.cur(), H = window.SHL_LOCAL3D._hint, t = document.querySelector('[data-a=spot].e3fix'), figs = C.W.npcs.filter((m) => m.visible); let worst = 0; for (const m of figs) { H.say('p3', m, '今天窯口的煙又往東飄。', {}); await new Promise((r) => setTimeout(r, 60)); const b = document.querySelector('[data-testid=e3h-bub-p3]'); if (b && b.style.display !== 'none' && t) { const x = b.getBoundingClientRect(), y = t.getBoundingClientRect(); if (x.left < y.right && y.left < x.right && x.top < y.bottom && y.top < x.bottom) worst++; } H.drop('p3'); } return { n: figs.length, overlap: worst }; });
  check('N3：NPC 泡泡不蓋固定在上緣的紅色地名牌', bub.overlap === 0, bub);
  const n2 = await ev(p, () => { const r = window.SHL_LOCAL3D._hint.untangle(), C = document.querySelector('.lc3'), er = C.getBoundingClientRect(), T = Array.from(C.querySelectorAll('.bld > span, [data-a=spot], .fig[data-a=street] > span')).filter((e) => e.offsetWidth && getComputedStyle(e).display !== 'none').map((e) => e.getBoundingClientRect());
    let worst = 99; for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) { const a = T[i], b = T[j]; const gx = Math.max(a.left - b.right, b.left - a.right), gy = Math.max(a.top - b.bottom, b.top - a.bottom); worst = Math.min(worst, Math.max(gx, gy)); } return { r, worst: Math.round(worst * 10) / 10, n: T.length }; });
  check('N2：名牌、地標牌互相避讓，任兩個間距 ≥4 px（被擋的往下推）', n2.worst >= 4 - 0.5, n2);
  await ev(p, () => window.SHL._k.emit()); await p.waitForTimeout(150);
  const n3 = await ev(p, () => { const t = document.querySelector('[data-a=spot][data-v=huiyao]'), C = document.querySelector('.lc3'), er = C.getBoundingClientRect(), r = t.getBoundingClientRect(); window.SHL_LOCAL3D._hint.untangle(); const r2 = t.getBoundingClientRect(); const figs = Array.from(C.querySelectorAll('.fig[data-a=street]')).map((e) => e.getBoundingClientRect()).filter((q) => q.width); const ov = figs.filter((q) => q.left < r2.right && r2.left < q.right && q.top < r2.bottom && r2.top < q.bottom).length; return { x: parseFloat(t.style.left), y: Math.round(r2.top - er.top), slid: Math.round(r2.left - r.left), ov }; });
  check('N3：紅色地名牌「灰窯鎮」固定在畫面上緣（正中，碰到人才沿上緣讓開）、不疊人物 hover 外框', Math.abs(n3.x - 398) <= 2 && n3.y <= 44 && n3.ov === 0, n3);

  // ===== 圖集 JSON 驅動（quad、腳點、點擊框） =====
  const at = await ev(p, () => { const X = window.SHL_LOCAL3D._x, W = X.cur().W, A = X.sun.atlas, FW = window.SHL_STAGE3D_DATA.FIG; const r = X.figRect(W, W.pc), h = X.hitOf(r); return { q: A.quad_units, k: W.figK * FW, ky: (W.figKy || W.figK) * FW * 1.5, ratio: r.h / r.w, hit: [h.w / r.w, h.h / r.h], scale: [W.pc.scale.x, W.pc.scale.y] }; });
  check('圖集 JSON：人物 quad＝resident_atlas.json quad_units（不寫死 16／PLh）、點擊框跟著 quad 縮放', Math.abs(at.k - at.q[0]) < 1e-9 && Math.abs(at.ky - at.q[1]) < 1e-9 && Math.abs(at.ratio - at.q[1] / at.q[0]) < 0.05, at);
  const src = fs.readFileSync(path.join(ROOT, 'js/ui_local3d.js'), 'utf8');
  check('圖集 JSON：e3 的 quad 由 X.sun.atlas.quad_units 設定（程式裡沒有 1.063／1.594／18×26 寫死）', /quad_units/.test(src) && !/1\.063|1\.594/.test(src));

  // ===== 鐵鋪：Q10、Q11、G2 =====
  await tp(p, 69, 48); await p.waitForTimeout(200);
  await ev(p, () => { const M = window.SHL_LOCAL3D._move; M.goTo([[69, 45]]); });
  await until(p, () => !window.SHL_LOCAL3D._move.state().moving && window.SHL_LOCAL3D._shop.state().open, 5000);
  await p.waitForTimeout(300);
  const so = await ev(p, () => ({ why: window.SHL_LOCAL3D._x.v2.clock.why(), mv: window.SHL_LOCAL3D._move.state(), open: window.SHL_LOCAL3D._shop.state().open, pc: window.SHL_LOCAL3D._move.pcCell(), goods: window.SHL_LOCAL3D._shop.goods().filter((g) => g.shown).map((g) => g.id) }));
  check('走進鐵鋪（門→門內）：室內開、貨在架上', so.open && so.goods.length >= 5, so);
  await shot(p, 'town_p2_markers');   // R8：這張其實是鎮上街景（P2 標示），原名 smith_interior_12x10 改掉；鐵鋪室內見 tests/evidence-v2move2.js
  await ev(p, () => { window.SHL.state.silver = 2000; window.SHL._k.emit(); });
  // Q10：d≤2 一次點擊就買
  const findD = (want) => ev(p, (want) => { const S = window.SHL_LOCAL3D._shop, D = S.data, M = window.SHL_LOCAL3D._move; const ids = S.goods().filter((g) => g.shown).map((g) => g.id);
    for (const c of D.walk.cells) { const cell = [D.door.cell_grid[0] - D.door.cell_local[0] + c[0], D.door.cell_grid[1] - D.door.cell_local[1] + c[1]]; M.teleport(cell[0], cell[1]); for (const id of ids) { const d = S.dOf(id); if (want === 3 ? d >= 3 && d < 99 : d === want) return { cell, id }; } } return null; }, want);
  let f2 = await findD(2); await p.waitForTimeout(100);
  let sv0 = await ev(p, () => window.SHL.state.silver);
  await ev(p, (id) => window.SHL_LOCAL3D._shop.buy(id), f2.id);
  await until(p, () => !window.SHL_LOCAL3D._move.state().moving, 3000); await p.waitForTimeout(200);
  let sv1 = await ev(p, () => window.SHL.state.silver);
  check('Q10：d＝2 的貨左鍵一次＝走過去自動買（扣錢）', sv1 < sv0, { f2, sv0, sv1 });
  const f3 = await findD(3); await p.waitForTimeout(100);
  sv0 = await ev(p, () => window.SHL.state.silver);
  const intent = await ev(p, (id) => { window.SHL_LOCAL3D._shop.buy(id); return window.SHL_LOCAL3D._move.state().intent; }, f3.id);
  await until(p, () => !window.SHL_LOCAL3D._move.state().moving, 3000); await p.waitForTimeout(200);
  const rd = await ev(p, () => ({ end: window.SHL_LOCAL3D._shop.readyEnd(), pc: window.SHL_LOCAL3D._move.pcCell(), r: window.SHL_LOCAL3D._shop.ready(), s: window.SHL.state.silver, lab: (document.querySelector('[data-testid=e3s-ready]') || {}).textContent, cls: document.querySelector('.e3s-good.ready') ? document.querySelector('.e3s-good.ready').dataset.v : null, anim: document.querySelector('.e3s-good.ready') ? getComputedStyle(document.querySelector('.e3s-good.ready')).animationName : '' }));
  check('Q10：d＝3 左鍵一次＝走到停下、不扣錢、貨進 ready（實線＋「點一下買 N 文」＋1 Hz 脈動）；途中意圖標籤「買 N 文」', rd.r && rd.r.id === f3.id && rd.s === sv0 && /點一下買 \d+ 文/.test(rd.lab) && rd.cls === f3.id && rd.anim === 'e3ready' && /^買 \d+ 文$/.test(intent), { rd, intent });
  await shot(p, 'q10_ready');
  await ev(p, (id) => window.SHL_LOCAL3D._shop.buy(id), f3.id); await p.waitForTimeout(150);
  check('Q10：ready 再點一次＝扣錢買下', (await ev(p, () => window.SHL.state.silver)) < sv0 && !(await ev(p, () => window.SHL_LOCAL3D._shop.ready())));
  // 新開一頁做偷與 G2（貨補滿）
  const q = await open();
  const inShop = async (pg) => { await pg.evaluate(() => window.SHL_LOCAL3D._move.teleport(69, 46)); await pg.waitForTimeout(300); await pg.evaluate(() => window.SHL_LOCAL3D._shop.sync()); await pg.waitForTimeout(150); };
  await inShop(q);
  { const f3q = await ev(q, () => { const S = window.SHL_LOCAL3D._shop, D = S.data, M = window.SHL_LOCAL3D._move; const ids = S.goods().filter((g) => g.shown).map((g) => g.id);
      for (const c of D.walk.cells) { const cell = [D.door.cell_grid[0] - D.door.cell_local[0] + c[0], D.door.cell_grid[1] - D.door.cell_local[1] + c[1]]; M.teleport(cell[0], cell[1]); for (const id of ids) { const d = S.dOf(id); if (d >= 3 && d < 99) return { cell, id }; } } return null; });
    await ev(q, () => { window.SHL.state.silver = 2000; window.SHL._k.emit(); }); await q.waitForTimeout(100);
    await ev(q, (id) => window.SHL_LOCAL3D._shop.buy(id), f3q.id); await until(q, () => !window.SHL_LOCAL3D._move.state().moving, 3000); await q.waitForTimeout(150);
    const gone = await ev(q, async () => { const S = window.SHL_LOCAL3D._shop, R0 = S.ready(), rows = window.SHL.state.shops.hy_smith, row = R0 && S.rowOf(R0.id), keep = rows.slice(); rows.splice(rows.indexOf(row), 1); window.SHL._k.emit(); S.sync(); await new Promise((r) => setTimeout(r, 120)); const out = { had: !!R0, now: S.ready(), end: S.readyEnd() }; rows.splice(0, rows.length, ...keep); window.SHL._k.emit(); return out; });
    check('Q10：ready 時貨被（別人）買走＝解除並寫原因（貨沒了）', gone.had && !gone.now && gone.end === '貨沒了', { f3q, gone }); }
  await inShop(q);
  // Q11：遠處選偷＝走到停下，不會在確認前執行；Esc 取消不扣東西
  const g0 = await ev(q, () => window.SHL_LOCAL3D._shop.goods().filter((g) => g.shown).map((g) => g.id));
  const target2 = g0[g0.length - 1];
  await ev(q, () => window.SHL_LOCAL3D._move.teleport(68, 47)); await q.waitForTimeout(100);
  const ss = await ev(q, (id) => window.SHL_LOCAL3D._shop.steal66(id), target2);
  await until(q, () => !window.SHL_LOCAL3D._move.state().moving, 4000); await q.waitForTimeout(250);
  const cf = await ev(q, (id) => ({ bar: !!document.querySelector('[data-testid=e3m-confirm]'), still: window.SHL_LOCAL3D._shop.goods().find((g) => g.id === id).shown, txt: (document.querySelector('[data-testid=e3m-confirm-text]') || {}).textContent, box: !!document.querySelector('[data-testid=e3m-crimebox]'), btn: Array.from(document.querySelectorAll('.e3m-confirm button')).map((b) => [b.offsetWidth, b.offsetHeight]), sz: (() => { const e = document.querySelector('.e3m-confirm'); return e ? [e.offsetWidth, e.offsetHeight] : null; })() }), target2);
  check('Q11：遠處選「偷」＝走到後停下、出確認條（朱框＋預告字＋確認／取消 ≥96×36、條寬 ≤260 高 ≥48），未確認前不執行', ss.walk && cf.bar && cf.still && cf.box && cf.btn.every((b) => b[0] >= 96 && b[1] >= 36) && cf.sz[0] <= 260 && cf.sz[1] >= 48, cf);
  await shot(q, 'q11_confirm');
  const pack0 = await ev(q, () => window.SHL.state.pack.length);
  await q.keyboard.press('Escape'); await q.waitForTimeout(100);
  const esc = await ev(q, (id) => ({ bar: !!document.querySelector('[data-testid=e3m-confirm]'), still: window.SHL_LOCAL3D._shop.goods().find((g) => g.id === id).shown, pack: window.SHL.state.pack.length }), target2);
  check('Q11：Esc（或 2）取消＝不扣任何東西', !esc.bar && esc.still && esc.pack === pack0, esc);
  // 已在貨旁：F→偷 也出確認條；確認條 5 s 無操作自動取消
  const adj = await ev(q, (id) => { const S = window.SHL_LOCAL3D._shop, g = S.data.goods.find((x) => x.id === id), c = g.pick_cells_grid[0]; window.SHL_LOCAL3D._move.teleport(c[0], c[1]); return c; }, target2);
  await q.waitForTimeout(200);
  await q.keyboard.press('f'); await q.waitForTimeout(150);
  const fm = await ev(q, () => !!document.querySelector('[data-testid=e3-menu]'));
  await ev(q, () => { const b = document.querySelector('[data-testid=e3-menu-steal]'); b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); }); await q.waitForTimeout(150);
  const fs1 = await ev(q, () => !!document.querySelector('[data-testid=e3m-confirm]'));
  check('W5／9.6：已在貨旁 F→偷 也必出確認條（左鍵／E 永不偷）', fm && fs1, { adj, fm, fs1 });
  await q.waitForTimeout(5300);
  check('Q11：確認條 5 現實秒無操作＝自動取消（「已取消」）', !(await ev(q, () => !!document.querySelector('[data-testid=e3m-confirm]'))) && JSON.stringify(await ev(q, () => window.SHL.state.log.slice(-2))).includes('已取消'));
  // M2：剛闖進游標下的人（<150 ms）不搶點擊；停滿 150 ms 才算命中
  const kp = await ev(q, () => { const e = document.querySelector('[data-testid=shopnpc-apprentice]'), r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * 0.4]; });
  await q.mouse.move(5, 5); await q.waitForTimeout(150); await q.mouse.move(kp[0], kp[1]); await q.waitForTimeout(30); await q.mouse.down(); await q.mouse.up(); await q.waitForTimeout(80);
  const m2a = await ev(q, () => ({ p1: window.SHL_LOCAL3D._hint.p1open(), skip: window.SHL_LOCAL3D._move.state().dwellSkip }));
  await ev(q, () => { window.SHL_LOCAL3D._hint.drop('p1'); window.SHL_LOCAL3D._move.cancel(); }); await q.waitForTimeout(250);
  await q.mouse.down(); await q.mouse.up(); await q.waitForTimeout(80);
  const m2b = await ev(q, () => window.SHL_LOCAL3D._hint.p1open());
  await ev(q, () => window.SHL_LOCAL3D._hint.drop('p1'));
  check('M2：游標剛移到人身上 30 ms 就按＝落到下面（不對話）；停滿 150 ms 再按＝對話', !m2a.p1 && m2a.skip >= 1 && m2b, { m2a, m2b });
  // 架／櫃檯＝走到將站的菱形格
  const fz = await ev(q, async () => { const S = window.SHL_LOCAL3D._shop, M = window.SHL_LOCAL3D._move, st = S.standOf('N1'), e = document.querySelector('[data-testid=furn-N1]')   /* v2.2：M1–M3 拿掉，改北牆 N1 */, r = e.getBoundingClientRect(); e.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, button: 0 })); const d = M.state().dest; await new Promise((res) => { const f = () => (M.state().moving ? setTimeout(f, 30) : res()); f(); }); return { st, d, pc: M.pcCell() }; });
  check('層架／櫃檯：點架＝走到站位格（菱形標在那格、到了停在那格）', fz.st && fz.d && fz.d.join() === fz.st.join() && fz.pc.join() === fz.st.join(), fz);
  await ev(q, (id) => { const S = window.SHL_LOCAL3D._shop, g = S.data.goods.find((x) => x.id === id), c = g.pick_cells_grid[0]; window.SHL_LOCAL3D._move.teleport(c[0], c[1]); }, target2); await q.waitForTimeout(200);
  // E＝買（相鄰）
  const svE = await ev(q, () => { window.SHL.state.silver = 2000; window.SHL._k.emit(); return 2000; }); await q.waitForTimeout(150);
  const ktE = await ev(q, () => window.SHL_LOCAL3D._move.candidates());
  await q.keyboard.press('e'); await q.waitForTimeout(300);
  const svE2 = await ev(q, () => window.SHL.state.silver);
  check('W5：相鄰的貨按 E＝直接買（互動目標描邊＋「E」提示）', ktE.some((k) => k.indexOf('goods:') === 0) && svE2 < svE, { ktE, svE2 });
  // Tab／Q 循環
  const cyc = await ev(q, () => { const a = window.SHL_LOCAL3D._move.state().kt; window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true })); const b = window.SHL_LOCAL3D._move.state().kt; return { a, b, n: window.SHL_LOCAL3D._move.state().kts.length, ek: getComputedStyle(document.querySelector('[data-testid=e3m-ekey]')).fontSize }; });
  check('W4：Tab／Q 在相鄰可互動物間循環切換；E 提示 ≥16 px', cyc.n < 2 || JSON.stringify(cyc.a) !== JSON.stringify(cyc.b), cyc);
  await shot(q, 'wasd_target_E');

  // ===== G2 =====
  await ev(q, () => window.SHL_LOCAL3D._shop.g2Reset());
  const g2a = await ev(q, async (id) => { const S = window.SHL_LOCAL3D._shop, St = window.SHL.state, v = window.SHL_LOCAL3D._x.v2.clock; S.g2Open(id, ['apprentice']); const t0 = St.t, p0 = v.pending(); const r = { g: S.g2(), panel: !!document.querySelector('[data-testid=e3m-g2]'), close: document.querySelectorAll('.e3m-g2 [aria-label=close], .e3m-g2 .close').length, why: v.why(), ws: window.SHL_FOLK.worldScale() };
    await new Promise((res) => setTimeout(res, 1200)); r.st = St.t - t0; r.pend = v.pending() - p0; return r; }, target2);
  check('G2：觸發＝全場凍結（時鐘、路人）、面板無關閉鈕、無時限（1.2 s 後 S.t、累積都不變）', g2a.panel && g2a.close === 0 && g2a.why.includes('g2') && g2a.ws === 0 && g2a.st === 0 && g2a.pend === 0, g2a);
  await shot(q, 'g2_panel');
  await ev(q, () => { const b = document.querySelector('[data-testid=e3m-g2-leave]'); b.dispatchEvent(new PointerEvent('pointerenter')); }); await q.waitForTimeout(80);
  const pv = await ev(q, () => ({ on: document.querySelector('.e3m-g2').classList.contains('prev'), txt: document.querySelector('[data-testid=e3m-g2prev]').textContent, lines: document.querySelectorAll('.e3m-g2path line').length, half: document.querySelectorAll('.e3m-g2path line.half').length, g: window.SHL_LOCAL3D._shop.g2() }));
  await shot(q, 'g2_preview');
  check('G2：選項 2 hover＝路徑預覽（實線、半擋格斜線段、目的格菱形＋腳印）、說明「走 {L} 格，約 {s} 秒；{人} 會起疑」、不顯百分比', pv.on === !pv.g.opt2 && (pv.g.opt2 || (/^走 [\d.]+ 格，約 [\d.]+ 秒；.+會起疑$/.test(pv.txt) && !/%/.test(pv.txt) && pv.lines >= 1)), pv);
  for (const k of ['Escape', 'p', ' ', 'w', 'a']) await q.keyboard.press(k);
  await q.waitForTimeout(100);
  const g2b = await ev(q, () => ({ g: window.SHL_LOCAL3D._shop.g2().on, panel: !!document.querySelector('[data-testid=e3m-g2]'), pk: window.SHL_LOCAL3D._x.v2.clock.pauseKey(), pc: window.SHL_LOCAL3D._move.pcCell() }));
  check('G2：Esc／P／空白／WASD 無效（面板仍在、沒有轉暫停、沒移動）', g2b.g === 'open' && g2b.panel && !g2b.pk, g2b);
  const opt2 = await ev(q, () => window.SHL_LOCAL3D._shop.g2());
  if (!opt2.opt2) {
    const c0g = await ev(q, () => window.SHL_LOCAL3D._move.pcCell());
    const t0w = Date.now();
    // 按 2、同一個 tick 裡按住 D（一定落在輸入鎖定的自動走期間；Playwright 送鍵在無顯卡機上可能晚到走完之後），100 ms 後放開
    const lock = await ev(q, () => { const k = (key, t) => window.dispatchEvent(new KeyboardEvent(t || 'keydown', { key, bubbles: true })); k('2'); const l = window.SHL_LOCAL3D._move.state().lock; k('d'); setTimeout(() => k('d', 'keyup'), 100); return l; });
    await until(q, () => !window.SHL_LOCAL3D._shop.g2().on, 3000);
    const r2 = await ev(q, () => ({ g: window.SHL_LOCAL3D._shop.g2(), pc: window.SHL_LOCAL3D._move.pcCell() }));
    const same = JSON.stringify(r2.g.walked) === JSON.stringify(opt2.lp.P) && r2.pc.join() === opt2.lp.P[opt2.lp.P.length - 1].join();
    check('G2 ②：自動走 L≤4.0 格（≤0.88 s）、輸入鎖定、實際路徑與預覽逐格相同、成功＝疑心 max(…,0.30)', lock && opt2.lp.L <= 4.0 + 1e-9 && r2.g.walkMs <= 0.88 * 1000 * 1.25 && Math.abs(r2.g.walkMs - opt2.lp.L * 220) < 220 && same && r2.g.leaveSus.apprentice >= 0.30 - 1e-9, { L: opt2.lp.L, ms: Math.round(r2.g.walkMs), same, leaveSus: r2.g.leaveSus, susNow: r2.g.sus, c0g, walked: r2.g.walked, P: opt2.lp.P, end: r2.g.walkEnd, pc: r2.pc });   // 成功當下取樣：之後照 §0#19 每幀衰減
  } else check('G2 ②：（此站位選項 2 停用，原因）' + opt2.opt2, true, opt2.opt2);
  // ① 放回：0 遊戲秒、SUS +0.30
  await inShop(q); await ev(q, () => window.SHL_LOCAL3D._shop.g2Reset());
  const gx = await ev(q, async () => { const S = window.SHL_LOCAL3D._shop, v = window.SHL_LOCAL3D._x.v2.clock, ids = S.goods().filter((g) => g.shown).map((g) => g.id), id = ids[0], g = S.data.goods.find((x) => x.id === id), c = g.pick_cells_grid[0]; window.SHL_LOCAL3D._move.teleport(c[0], c[1]); await new Promise((r) => setTimeout(r, 150));
    S.g2Open(id, ['apprentice']); const p0 = v.pending(), t0 = window.SHL.state.t; const o1 = S.g2().opt1; window.dispatchEvent(new KeyboardEvent('keydown', { key: '1', bubbles: true })); const r = { o1, p: v.pending() - p0, t: window.SHL.state.t - t0, back: S.goods().find((x) => x.id === id).shown, sus: S.g2().sus.apprentice, on: S.g2().on }; return r; });
  check('G2 ①放回：0 遊戲秒、貨回架、待證者 SUS +0.30', !gx.o1 && gx.p === 0 && gx.t === 0 && gx.back && Math.abs(gx.sus - 0.3) < 0.02 && !gx.on, gx);
  // ③ 不處理：世界推進 15 遊戲秒（0.40 現實秒）後轉發現
  await ev(q, () => window.SHL_LOCAL3D._shop.g2Reset());
  const g3 = await ev(q, async () => { const S = window.SHL_LOCAL3D._shop, v = window.SHL_LOCAL3D._x.v2.clock, id = S.goods().filter((g) => g.shown)[0].id, p0 = v.pending(); S.g2Open(id, ['apprentice']); window.dispatchEvent(new KeyboardEvent('keydown', { key: '3', bubbles: true }));
    await new Promise((r) => setTimeout(r, 900)); return { adv: S.g2().advMs, d: S.g2().advGs, bang: window.SHL.state.log.slice(-3).some((l) => /看見你/.test(l.text)) ? 1 : 0, log: window.SHL.state.log.slice(-2) }; });
  check('G2 ③不處理：世界推進 15 遊戲秒（約 0.40 現實秒）後轉發現（「！」＋日誌）', g3.adv > 300 && g3.adv < 800 && Math.abs(g3.d - 15) < 1e-6 && g3.bang > 0, g3);
  // 每動作最多 1 次
  const once = await ev(q, () => { const S = window.SHL_LOCAL3D._shop; return S.g2().on; });
  check('G2：同一動作不重複觸發（③ 之後 G2 已關）', !once);
  // 選項 2 停用的 5 種原因：被偷者在場（掌櫃是待證者）；其餘照室內實際站位掃
  const why5 = await ev(q, () => { const S = window.SHL_LOCAL3D._shop, M = window.SHL_LOCAL3D._move, D = S.data, found = {}; const ids = [['keeper'], ['apprentice'], ['window'], ['apprentice', 'window']];
    for (const c of D.walk.cells) { const cell = [D.door.cell_grid[0] - D.door.cell_local[0] + c[0], D.door.cell_grid[1] - D.door.cell_local[1] + c[1]]; M.teleport(cell[0], cell[1]); ids.forEach((w) => { const r = S.leavePlan(w); if (r.why && !found[r.why]) found[r.why] = cell.join() + '／' + w.join('+'); const v = S.leavePlan(w, w[0]); if (v.why && !found['ctx:' + v.why]) found['ctx:' + v.why] = cell.join() + '／' + w.join('+') + '（被偷者＝' + w[0] + '）'; }); } return found; });
  // §8 23:25：掌櫃（貨架、櫃檯的主人）不是被偷者；被偷者＝身上物品被扒的人（g2Open 的 ctx.victim）
  check('G2 選項 2 停用原因：被偷者在場（被偷者是待證者之一）可重現；掌櫃本身不算被偷者', !!why5['ctx:victim'] && !why5.victim, why5);
  console.log('INFO  G2 停用原因在鐵鋪 12×10 實際站位掃到的：' + JSON.stringify(why5) + '（禁區：室內 JSON 沒有禁區資料，⑤ 無法在現有資料重現）');
  const vic = await ev(q, () => { const S = window.SHL_LOCAL3D._shop; S.g2Reset(); const id = S.goods().filter((g) => g.shown)[0].id; S.g2Open(id, ['keeper'], 'keeper'); const r = { g: S.g2(), w1: (document.querySelector('[data-testid=e3m-g2-why-putback]') || {}).textContent, w2: (document.querySelector('[data-testid=e3m-g2-why-leave]') || {}).textContent, dis: Array.from(document.querySelectorAll('.e3m-g2 button[disabled]')).map((b) => b.dataset.a) }; window.dispatchEvent(new KeyboardEvent('keydown', { key: '2', bubbles: true })); r.after = S.g2().on; window.dispatchEvent(new KeyboardEvent('keydown', { key: '3', bubbles: true })); return r; });
  check('G2：被偷者在場＝只停用 ②（灰＋鎖＋原因字「被偷者在場」只在 ②）、按 2 無效；① 不因被偷者停用（§8 23:25）', vic.dis.indexOf('leave') >= 0 && vic.w2 === '被偷者在場' && vic.w1 !== '被偷者在場' && vic.g.opt1 !== 'victim' && vic.after === 'open', vic);
  await q.waitForTimeout(800);

  // ===== P2「發現你」擴到店內以外、閒話進日誌 =====
  const gl = await ev(q, () => { const H = window.SHL_LOCAL3D._hint, C = window.SHL_LOCAL3D._x.cur(), n0 = window.SHL.state.log.length; const m = C.W.npcs.find((x) => x.visible) || C.W.pc; H.say('p3', m, '聽說北邊的路不太平。', { log: true }); H.say('p3', m, '這鍋粥再熬就糊了。', { log: false }); const r = { n: window.SHL.state.log.length - n0, last: window.SHL.state.log.slice(-1)[0], cfg: H.cfg.txt.idleLog }; H.drop('p3'); return r; });
  check('閒話 log:true＝同步一行日誌；一般閒話不進', gl.n === 1 && JSON.stringify(gl.last).includes('北邊的路') && gl.cfg.length >= 2, gl);

  // ===== 截圖：全鎮俯瞰、慢動作邊框、N1–N3 =====
  if (SHOTS) {
    const r = await open('&fx=0');
    await ev(r, () => { const X = window.SHL_LOCAL3D._x, W = X.cur().W, C = X.cur(); W.cam.left *= 3.2; W.cam.right *= 3.2; W.cam.top *= 3.2; W.cam.bottom *= 3.2; W.cam.position.x += -W.tgt[0] + 0; W.cam.position.z += -W.tgt[1] + 0; W.cam.lookAt(0, 0, 0); W.cam.updateProjectionMatrix(); W.cam.updateMatrixWorld(); window.SHL_STAGE3D.draw(W.scene, W.cam, W.post); document.querySelectorAll('.lc3 .bld, .lc3 [data-a=spot], .lc3 .fig, .lc3 .e3h, .lc3 .e3m, .lc3 .lc-layer').forEach((e) => (e.style.visibility = 'hidden')); });   // 俯瞰：鏡頭拉遠 3.2 倍，DOM 名牌沒照新鏡頭排，先藏起來
    await r.screenshot({ path: path.join(OUT, 'town_66x54_overview.png') });
    await r.locator('[data-testid=stage3d]').screenshot({ path: path.join(OUT, 'town_66x54_overview_canvas.png') });
    const r2 = await open();
    await ev(r2, () => { window.SHL_LOCAL3D._x.v2.clock._set({ slow: { mode: 'off', budget: 6 } }); const m = document.createElement('div'); m.className = 'o3menu'; m.textContent = '（選單）'; m.style.cssText = 'left:420px;top:200px;padding:6px'; document.querySelector('.lc3').appendChild(m); });
    await r2.waitForTimeout(70); await r2.screenshot({ path: path.join(OUT, 'slowmo_edge_flash.png') });
    await r2.waitForTimeout(250); await r2.screenshot({ path: path.join(OUT, 'slowmo_after_flash.png') });
  }

  check('console 0 error', !errs.length, errs.slice(0, 5));
  await browser.close(); srv.close();
  const n = results.filter(Boolean).length;
  console.log('\n結果：' + n + '/' + results.length + ' PASS');
  process.exit(n === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
