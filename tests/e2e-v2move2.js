/* 《山海錄》v2 大關② 第二輪（PR #58 UIUX 第一輪 R1–R6、R8、R10、R11、P1 答覆、M10、路人進出門凍結、g2Open 單一入口；
 * ALIGN-v2 §8／②-6／②-7 23:25 數值答覆；light-shadow-spec v1.3／ta.md §11.7 的亮圈、染色、淡出圈、主角常駐描邊）。
 * 用法：node tests/e2e-v2move2.js [--shots]   （--shots：截圖到 docs/evidence/v2-move2/，1280×720、?art=3e）
 * Node + Playwright，headless Chromium／SwiftShader。 */
'use strict';
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const { serve } = require('./lib-serve');
const ROOT = path.resolve(__dirname, '..'), OUT = path.join(ROOT, 'docs/evidence/v2-move2'), SHOTS = process.argv.includes('--shots');
const results = [];
const check = (name, ok, detail) => { results.push(!!ok); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : '')); };
const noProbe = () => { let v; Object.defineProperty(window, 'SHL_STAGE3D', { configurable: true, get: () => v, set: (x) => { x.probe = () => {}; v = x; } }); };

// 頁面裡：舞台座標的矩形
const RECTS = (sel) => { const lc = document.querySelector('.lc3'), er = lc.getBoundingClientRect(); return Array.from(lc.querySelectorAll(sel)).filter((e) => { const cs = getComputedStyle(e); return cs.display !== 'none' && cs.visibility !== 'hidden' && +cs.opacity > 0; }).map((e) => { const r = e.getBoundingClientRect(); return { t: (e.textContent || '').trim().slice(0, 10), c: String(e.className && e.className.baseVal === undefined ? e.className : e.tagName), x: r.left - er.left, y: r.top - er.top, w: r.width, h: r.height }; }).filter((r) => r.w > 0); };

(async () => {
  if (SHOTS) fs.mkdirSync(OUT, { recursive: true });
  const srv = await serve(), base = 'http://127.0.0.1:' + srv.address().port + '/index.html?seed=7&fresh=1&origin=drifter&art=3e';
  const browser = await chromium.launch(), errs = [];
  const open = async (q, h) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }); await ctx.addInitScript(noProbe);
    const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    await p.goto(base + (q || '')); await p.waitForSelector('[data-testid=town]'); await p.waitForFunction(() => window.SHL_LOCAL3D.on() && window.SHL_LOCAL3D._move, null, { timeout: 30000 });
    await p.evaluate((h) => { const S = window.SHL.state; S.t = Math.floor(S.t / 1440) * 1440 + Math.round(h * 60); window.SHL_TIME._force({ wx: 'clear' }); window.SHL._k.emit(); }, h || 10);
    await p.waitForTimeout(400); return p;
  };
  const ev = (p, f, a) => p.evaluate(f, a);
  const st = (p) => ev(p, () => window.SHL_LOCAL3D._move.state());
  const pc = (p) => ev(p, () => window.SHL_LOCAL3D._move.pcCell());
  const tp = (p, c, r) => ev(p, ([c, r]) => window.SHL_LOCAL3D._move.teleport(c, r), [c, r]);
  const until = async (p, f, ms, a) => { const t0 = Date.now(); while (Date.now() - t0 < (ms || 5000)) { if (await ev(p, f, a)) return true; await p.waitForTimeout(40); } return false; };
  const shot = async (p, n) => { if (SHOTS) await p.screenshot({ path: path.join(OUT, n + '.png') }); };
  const inShop = async (pg) => { await tp(pg, 69, 46); await pg.waitForTimeout(300); await ev(pg, () => window.SHL_LOCAL3D._shop.sync()); await pg.waitForTimeout(200); };
  const setT = (p, h) => ev(p, (h) => { const S = window.SHL.state; S.t = Math.floor(S.t / 1440) * 1440 + Math.round(h * 60); window.SHL._k.emit(); }, h);
  const relayout = (p) => ev(p, () => { window.SHL_LOCAL3D._t.layout(); window.SHL_LOCAL3D._hint.untangle(); window.SHL_LOCAL3D._hint.fixTag(); });
  // 舞台上的牌：R1 不碰固定 UI（間距 ≥4）、R3 上緣 ≥8、R4 x∈[8, 788−寬]（只看有一部分在舞台上的牌）
  const TAGS = '.bld > span, [data-a=spot], .fig[data-a=street] > span', CHROME = '.pname2, [data-testid=btn-leave], [data-testid=black-acts], [data-testid=o3-acts], .e3s-eye';
  const tagCheck = (p) => ev(p, ([TAGS, CHROME, RS]) => {
    const R = new Function('return ' + RS)(), tags = R(TAGS).filter((r) => r.x + r.w > 0 && r.x < 796 && r.y + r.h > 0 && r.y < 520), ch = R(CHROME), bad = [];
    const gap = (a, b) => Math.max(b.x - (a.x + a.w), a.x - (b.x + b.w), b.y - (a.y + a.h), a.y - (b.y + b.h));
    tags.forEach((t) => { if (t.y < 8 - 0.5) bad.push(['top', t.t, Math.round(t.y)]); if (t.x < 8 - 0.5 || t.x + t.w > 788 + 0.5) bad.push(['x', t.t, Math.round(t.x), Math.round(t.w)]); ch.forEach((c) => { if (!/e3fix/.test(t.c) && gap(t, c) < 4 - 0.5) bad.push(['chrome', t.t, c.t || c.c, Math.round(gap(t, c))]); }); });
    return { n: tags.length, chrome: ch.length, bad };
  }, [TAGS, CHROME, RECTS.toString()]);

  // ======================= 鎮上 =======================
  const p = await open();
  await p.waitForTimeout(1200);
  // R1／R3／R4：幾個站位（起點、廣場、東邊稅卡附近、鐵鋪門前）
  const spots = [[72, 86], [32, 44], [66, 86], [69, 48], [30, 10]];   // layout80：起點、老礦工旁廣場、稅卡西側、鐵鋪門前、北坡
  let tagBad = [], tagN = 0;
  for (const s0 of spots) { await tp(p, ...s0); await p.waitForTimeout(900); await relayout(p); const r = await tagCheck(p); tagN += r.n; tagBad = tagBad.concat(r.bad.map((b) => [s0.join(',')].concat(b))); }
  check('R1／R3／R4：鎮上 5 個站位，地標牌／名牌不碰標題列、右上鈕、HUD 眼睛（間距 ≥4）、上緣 ≥8、x 夾在 [8, 796−8−牌寬]', tagN > 10 && !tagBad.length, { tagN, bad: tagBad.slice(0, 6) });
  await tp(p, 66, 86); await p.waitForTimeout(900); await relayout(p);
  const gd11 = await ev(p, () => { const e = document.querySelector('[data-testid=spot-gd11]'), lc = document.querySelector('.lc3').getBoundingClientRect(), r = e.getBoundingClientRect(); return { x: r.left - lc.left, w: r.width, right: r.right - lc.left }; });
  check('R4：「灰礦坡稅卡」不被右緣切（右緣 ≤788）', gd11.right <= 788.5, gd11);

  // R6：鎮上舊右鍵選單（人、路人）16 px、項高 ≥32、項間距 4；.lc 內所有可見文字 ≥16
  const SCAN = () => { const bad = []; document.querySelectorAll('.lc *').forEach((e) => { const t = Array.from(e.childNodes).filter((n) => n.nodeType === 3 && n.textContent.trim()).map((n) => n.textContent.trim()).join(''); if (!t) return; let a = e; while (a) { const c = getComputedStyle(a); if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity === 0) return; a = a.parentElement; } const r = e.getBoundingClientRect(); if (!r.width) return; const f = parseFloat(getComputedStyle(e).fontSize); if (f < 16) bad.push([String(e.className && e.className.baseVal === undefined ? e.className : e.tagName), f, t.slice(0, 8)]); }); return bad; };
  // redoA1-6：說書人、乞兒拿掉後，鎮上有名字的只剩老礦工（春天白天在下礦）：這一段季節關掉，讓他站上街
  await ev(p, () => { window.SHL._debug.season(false); window.SHL._k.emit(); });
  await tp(p, 32, 44); await p.waitForTimeout(1200);
  const menus = [];
  for (const sel of ['.fig[data-a=street]', '.walker.o3w']) {
    const at = await ev(p, (sel) => { const f = Array.from(document.querySelectorAll(sel)).find((e) => { const r = e.getBoundingClientRect(); return r.width && r.left > 300 && r.right < 1000 && r.top > 40 && r.bottom < 500 && e._m3 && e._m3.visible; }); if (!f) return null; const r = f.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, sel);
    if (!at) { menus.push({ sel, none: 1 }); continue; }
    await p.mouse.move(at[0], at[1]); await p.waitForTimeout(250); await p.mouse.down(); await p.mouse.up(); await p.waitForTimeout(250);
    const m = await ev(p, () => { const m = document.querySelector('.o3menu'); if (!m) return null; const its = Array.from(m.querySelectorAll('.o3mi')).map((b) => [parseFloat(getComputedStyle(b).fontSize), Math.round(b.getBoundingClientRect().height * 10) / 10]); return { its, gap: parseFloat(getComputedStyle(m).rowGap || getComputedStyle(m).gap), text: m.innerText.split('\n').slice(0, 4) }; });
    const scan = await ev(p, SCAN);
    menus.push({ sel, m, scan: scan.slice(0, 5) });
    if (sel === '.fig[data-a=street]') await shot(p, 'r6_town_menu_npc');
    await p.keyboard.press('Escape'); await ev(p, () => document.querySelectorAll('.o3menu').forEach((m) => m.remove()));
  }
  check('R6：鎮上右鍵選單（人／路人）每項 16 px、高 ≥32、項間距 4；開著時 .lc 內所有可見文字 ≥16 px', menus.every((q) => q.m && q.m.its.length && q.m.its.every((i) => i[0] === 16 && i[1] >= 32) && q.m.gap === 4 && !q.scan.length), menus);
  const scanTown = await ev(p, SCAN);
  check('R6：鎮上 .lc 內所有可見文字 ≥16 px（掃整個 .lc，不只 .plan）', !scanTown.length, scanTown.slice(0, 6));
  await ev(p, () => { window.SHL._debug.season(true); window.SHL._k.emit(); });

  // .e3m-dest：真的 3 px 暗外環＋填 12%；R10：點下去那一幀藏 hover 菱形、換格才重現；hover 菱形 3 px／9 6／0.6／無填色
  await tp(p, 45, 40); await p.waitForTimeout(1200);
  const cv = await p.locator('[data-testid=stage3d]').boundingBox();
  const cellXY = (c, r) => ev(p, ([c, r]) => window.SHL_LOCAL3D._e3.cellPt(c, r), [c, r]);
  const floorAt = (c0, r0, dmin, dmax) => ev(p, ([c0, r0, dmin, dmax]) => { const E = window.SHL_LOCAL3D._e3, cv = document.querySelector('[data-testid=stage3d]').getBoundingClientRect();
    for (let d = dmin; d <= dmax; d++) for (let i = -d; i <= d; i++) for (let j = -d; j <= d; j++) { if (Math.max(Math.abs(i), Math.abs(j)) !== d) continue; const c = c0 + i, r = r0 + j; if (!E.walkable(c, r)) continue; const q = E.cellPt(c, r); if (q[0] < 20 || q[1] < 60 || q[0] > 776 || q[1] > 500) continue; const e = document.elementFromPoint(cv.left + q[0], cv.top + q[1]); if (e && e.getAttribute('data-testid') === 'e3-walk') return [c, r]; } return null; }, [c0, r0, dmin, dmax]);
  const tgt = await floorAt(32, 45, 4, 6), tq = await cellXY(...tgt);
  await p.mouse.move(cv.x + tq[0], cv.y + tq[1]); await p.waitForTimeout(150);
  const hv = await ev(p, () => { const w = document.querySelector('[data-testid=e3-walk]'), sv = w.querySelector('svg'), pg = sv.querySelector('polygon'), cs = getComputedStyle(pg); return { show: sv.style.display === 'block', cell: w.dataset.cell, sw: cs.strokeWidth, dash: cs.strokeDasharray, op: cs.opacity, fill: cs.fill }; });
  await p.mouse.down(); await p.mouse.up(); await p.waitForTimeout(40);
  const afterClick = await ev(p, () => { const w = document.querySelector('[data-testid=e3-walk]'), d = document.querySelector('[data-testid=e3m-dest]'), o = document.querySelector('[data-testid=e3m-dest-o]'), cd = getComputedStyle(d), co = getComputedStyle(o);
    return { hover: w.querySelector('svg').style.display === 'block', dest: d.style.display !== 'none', ring: o.style.display !== 'none' && o.getAttribute('points') === d.getAttribute('points'), ringStroke: co.stroke, ringW: co.strokeWidth, dashW: cd.strokeWidth, fillOp: cd.fillOpacity, op: cd.opacity, dark: getComputedStyle(document.documentElement).getPropertyValue('--hl-dest-dark').trim() }; });
  await shot(p, 'r10_click_marker_after');
  check('R10（P1 答覆 2）：鎮上地板 hover 菱形＝3 px、dash 9／gap 6、不透明度 0.6、無填色', hv.show && hv.sw === '3px' && /9px,?\s*6px/.test(hv.dash) && hv.op === '0.6' && hv.fill === 'none', hv);
  check('R10（P1 答覆 3）：點下去那一幀 hover 菱形藏起來、只剩目的地標記', !afterClick.hover && afterClick.dest, afterClick);
  check('目的地標記：填 12%、不透明度 1；墊一圈暗外環（--hl-dest-dark，線寬 9＝虛線 3＋兩側各 3 px）', afterClick.fillOp === '0.12' && afterClick.op === '1' && afterClick.ring && afterClick.ringW === '9px' && /rgb\(17, 17, 17\)/.test(afterClick.ringStroke), afterClick);
  // 暗外環像素：沿虛線往外 3 px 那一圈是暗的（量目的地菱形頂點往上 4 px）
  await until(p, () => !window.SHL_LOCAL3D._move.state().moving, 5000); await ev(p, (c) => window.SHL_LOCAL3D._move.setDest(c), [tgt[0] - 2, tgt[1]]); await p.waitForTimeout(100);
  const darkPx = await ev(p, () => { const d = document.querySelector('[data-testid=e3m-dest]'), pts = d.getAttribute('points').split(' ').map((q) => q.split(',').map(Number)), top = pts.reduce((a, b) => (b[1] < a[1] ? b : a)); return top; });
  const png = await p.screenshot({ clip: { x: cv.x + darkPx[0] - 1, y: cv.y + darkPx[1] - 4, width: 3, height: 3 } });
  const dpx = await ev(p, async (u) => { const i = new Image(); await new Promise((r) => { i.onload = r; i.src = u; }); const c = document.createElement('canvas'); c.width = 3; c.height = 3; const g = c.getContext('2d'); g.drawImage(i, 0, 0); const d = g.getImageData(1, 1, 1, 1).data; return [d[0], d[1], d[2]]; }, 'data:image/png;base64,' + png.toString('base64'));
  check('目的地標記：頂點外 3 px（暗環 1.5–4.5 px 的中間）是暗外環的像素（各通道 ≤60）', dpx.every((v) => v <= 60), dpx);
  await ev(p, () => window.SHL_LOCAL3D._move.clearDest());
  // 換格才重現
  const tgt2 = await floorAt(tgt[0], tgt[1], 2, 3), tq2 = await cellXY(...tgt2); await p.mouse.move(cv.x + tq2[0], cv.y + tq2[1]); await p.waitForTimeout(150);
  const back = await ev(p, () => document.querySelector('[data-testid=e3-walk] svg').style.display === 'block');
  check('R10：滑鼠移到別格 hover 菱形才重現', back, back);
  // P1 答覆 4：被佔的格＝hover 畫在最近空鄰格；四周都被佔＝不畫、游標 blocked
  const occ = await ev(p, ([c, r]) => { const M = window.SHL_LOCAL3D._move, E = window.SHL_LOCAL3D._e3; M.block([[c, r]]); const q = E.cellPt(c, r), cv = document.querySelector('[data-testid=stage3d]').getBoundingClientRect(); const h1 = E.hoverAt(q[0], q[1]);
    const ring = []; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) ring.push([c + i, r + j]); M.block(ring); const h2 = E.hoverAt(q[0], q[1]); M.block([]); return { c, r, h1, h2 }; }, tgt);
  check('R10（P1 答覆 4）：hover 被佔格＝菱形畫在最近空鄰格（不是滑鼠下那格）；九宮格全佔＝不畫（游標 blocked）', occ.h1.shown && occ.h1.drawn && occ.h1.drawn !== tgt.join() && !occ.h2.shown, occ);

  // M10 打烊鎖：點鐵鋪門時已打烊（20:10）＝走到門前停、標記灰、日誌「打烊了」、沒進門
  await setT(p, 20 + 10 / 60); await tp(p, 66, 51); await p.waitForTimeout(1000);
  const clickBld = (id) => ev(p, (id) => { const b = document.querySelector('[data-testid="bld-' + id + '"]'); b.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); }, id);
  await clickBld('hy_smith');
  const m10a = await until(p, () => { const s = window.SHL_LOCAL3D._move.state(); return !s.moving && s.dest === null || (!s.moving && document.querySelector('[data-testid=e3m-dest]').classList.contains('void')); }, 6000);
  const m10 = await ev(p, () => ({ pc: window.SHL_LOCAL3D._move.pcCell(), void: document.querySelector('[data-testid=e3m-dest]').classList.contains('void'), stroke: getComputedStyle(document.querySelector('[data-testid=e3m-dest]')).stroke, voidC: getComputedStyle(document.documentElement).getPropertyValue('--hl-void').trim(), lab: document.querySelector('[data-testid=e3m-lab]').textContent, log: window.SHL.state.log.slice(-1)[0], shop: window.SHL_LOCAL3D._shop.state().open, hit: window.SHL_LOCAL3D._move.closedHit() }));
  await shot(p, 'm10_closed_door');
  check('M10：點門時店已打烊（20:10）＝走到門前格 (69,48) 停下、標記轉 --hl-void、寫「打烊了」、沒進門', m10a && m10.pc.join() === '69,48' && m10.void && /打烊了/.test(m10.lab) && JSON.stringify(m10.log).includes('打烊了') && !m10.shop && m10.hit === 1, m10);
  // 走路途中轉打烊（19:59 點、途中設 20:01）＝到門前停、同樣處理
  await setT(p, 19 + 58 / 60); await tp(p, 64, 53); await p.waitForTimeout(900);
  await clickBld('hy_smith'); await p.waitForTimeout(200);
  const mid = await st(p); await setT(p, 20 + 1 / 60);
  await until(p, () => !window.SHL_LOCAL3D._move.state().moving, 6000); await p.waitForTimeout(100);
  const m10b = await ev(p, () => ({ pc: window.SHL_LOCAL3D._move.pcCell(), void: document.querySelector('[data-testid=e3m-dest]').classList.contains('void'), shop: window.SHL_LOCAL3D._shop.state().open, hit: window.SHL_LOCAL3D._move.closedHit() }));
  check('M10：走路途中轉打烊＝到門前停、標記灰、不進門', mid.moving && m10b.pc.join() === '69,48' && m10b.void && !m10b.shop && m10b.hit === 2, { mid: mid.moving, m10b });
  // 開著的時候照常走進門內
  await setT(p, 10); await tp(p, 66, 51); await p.waitForTimeout(800); await clickBld('hy_smith');
  await until(p, () => window.SHL_LOCAL3D._shop.state().open && !window.SHL_LOCAL3D._move.state().moving, 8000);
  const m10c = await ev(p, () => ({ pc: window.SHL_LOCAL3D._move.pcCell(), shop: window.SHL_LOCAL3D._shop.state().open }));
  check('M10：營業時間點門＝經門前格走進門內一格', m10c.shop && m10c.pc.join() === '69,46', m10c);

  // 路人進出門的短場景：P 暫停 1.2 s 內位置與計時不變（7:50 → 8:00 觸發進出）
  await tp(p, 32, 44); await p.waitForTimeout(600);
  const startActs = async (pg) => { await setT(pg, 7 + 50 / 60); await pg.waitForTimeout(150); await setT(pg, 8); return until(pg, () => window.SHL_FOLK.state().acts.some((a) => !a.done && a.u < 0.4), 2000); };
  const snapA = (pg) => ev(pg, () => { const f = window.SHL_FOLK.state(); return { acts: f.acts.filter((a) => !a.done).map((a) => [a.id, a.k, a.u, a.x, a.z]), doors: f.doors, doorT: f.doorT, ws: window.SHL_FOLK.worldScale() }; });
  const okA = await startActs(p);
  await p.keyboard.press('p'); await p.waitForTimeout(80);
  const pa0 = await snapA(p); await p.waitForTimeout(1200); const pa1 = await snapA(p);
  await shot(p, 'folk_pause_P');
  await p.keyboard.press('p'); await p.waitForTimeout(300); const pa2 = await snapA(p);
  check('路人進出門：P 暫停 1.2 s 內演出位置、進度、門洞亮光計時都不變（worldScale 0）；解除後接著走', okA && pa0.acts.length && pa0.ws === 0 && JSON.stringify(pa0) === JSON.stringify(pa1) && JSON.stringify(pa2.acts) !== JSON.stringify(pa1.acts), { okA, pa0, pa1, pa2: pa2.acts });
  await p.context().close();

  // ======================= 鐵鋪室內 =======================
  const q = await open();
  await inShop(q); await q.waitForTimeout(1500);
  // R1：店裡 HUD 眼睛（舞台 (10,46)）不蓋地標牌
  await relayout(q); const tagShop = await tagCheck(q);
  check('R1：鐵鋪室內，地標牌／名牌不碰 HUD 眼睛、標題列、右上鈕（間距 ≥4），上緣 ≥8、x 夾邊', tagShop.chrome >= 3 && !tagShop.bad.length, tagShop);
  // G2 路人凍結：店裡開 G2 時，鎮上正在演的進出門場景 1.2 s 不變
  const okB = await startActs(q);
  const gid = await ev(q, () => { const S = window.SHL_LOCAL3D._shop; S.g2Reset(); const ids = S.goods().filter((g) => g.shown).map((g) => g.id), M = window.SHL_LOCAL3D._move, D = S.data; for (const id of ids) { const g = D.goods.find((x) => x.id === id), c = g.pick_cells_grid[0]; M.teleport(c[0], c[1]); return id; } return null; });
  await ev(q, (id) => window.SHL_LOCAL3D._shop.g2Open(id, ['apprentice']), gid);
  const ga0 = await snapA(q); await q.waitForTimeout(1200); const ga1 = await snapA(q);
  check('路人進出門：G2 開著 1.2 s 內演出位置、進度、門洞亮光計時都不變', okB && ga0.acts.length && ga0.ws === 0 && JSON.stringify(ga0) === JSON.stringify(ga1), { okB, ga0, ga1 });
  // R11：預覽字「{who}會起疑」沒有空格
  const prev = await ev(q, () => { const b = document.querySelector('[data-testid=e3m-g2-leave]'); b.dispatchEvent(new PointerEvent('pointerenter')); return { t: document.querySelector('[data-testid=e3m-g2prev]').textContent, cfg: window.SHL_LOCAL3D._x.v2.CFG.txt.grace.leavePrev, opt2: window.SHL_LOCAL3D._shop.g2().opt2 }; });
  check('R11：G2 預覽「…；{who}會起疑」人名與「會起疑」之間沒有空格', /\{who\}會起疑/.test(prev.cfg) && (prev.opt2 || (/學徒會起疑$/.test(prev.t) && !/ 會起疑/.test(prev.t))), prev);
  // R13：G2 開著時視線格（扇形）保留
  const fan = await ev(q, () => { const v = document.querySelector('.e3s-vis'); return { show: v && getComputedStyle(v).display !== 'none', cells: v ? v.querySelectorAll('g.v-zhu, g.v-amber').length : 0 }; });
  check('R13：G2 開著時待證者的視線格（犯罪視野）保留在畫面上', fan.show && fan.cells > 0, fan);
  await shot(q, 'r13_g2_sight_fan');
  await ev(q, () => window.dispatchEvent(new KeyboardEvent('keydown', { key: '1', bubbles: true }))); await q.waitForTimeout(200);

  // §8 23:25：掌櫃是一般目擊者（貨架的貨沒有被偷者）
  const kp = await ev(q, () => { const S = window.SHL_LOCAL3D._shop; S.g2Reset(); const g = S.goods().filter((x) => x.shown)[0], D = S.data, c = D.goods.find((x) => x.id === g.id).pick_cells_grid[0]; window.SHL_LOCAL3D._move.teleport(c[0], c[1]); S.g2Open(g.id, ['keeper']); const r = { g: S.g2(), dis: Array.from(document.querySelectorAll('.e3m-g2 button[disabled]')).map((b) => b.dataset.a), plan: S.leavePlan(['keeper']).why || null }; window.dispatchEvent(new KeyboardEvent('keydown', { key: '1', bubbles: true })); r.after = S.g2(); return r; });
  check('G2（§8 23:25）：掌櫃待證＝一般目擊者：①②都不因「被偷者」停用、按 1 放回成功、SUS +0.30', kp.g.opt1 === null && kp.g.opt2 !== 'victim' && kp.plan !== 'victim' && !kp.dis.includes('putback') && kp.after.pick === 'putback' && !kp.after.on && Math.abs((kp.after.sus.keeper || 0) - 0.3) < 0.02, kp);
  // 被偷者在場（扒竊對象＝待證者之一；g2Open(kind, ctx.victim)）：只停用 ②、原因只在 ② 上；① 可用
  const vic = await ev(q, () => { const S = window.SHL_LOCAL3D._shop; S.g2Reset(); const g = S.goods().filter((x) => x.shown)[0], c = S.data.goods.find((x) => x.id === g.id).pick_cells_grid[0]; window.SHL_LOCAL3D._move.teleport(c[0], c[1]); S.g2Open(g.id, ['apprentice', 'keeper'], 'apprentice');
    const r = { g: S.g2(), dis: Array.from(document.querySelectorAll('.e3m-g2 button[disabled]')).map((b) => b.dataset.a), w1: !!document.querySelector('[data-testid=e3m-g2-why-putback]'), w2: (document.querySelector('[data-testid=e3m-g2-why-leave]') || {}).textContent, w2fs: document.querySelector('[data-testid=e3m-g2-why-leave]') ? getComputedStyle(document.querySelector('[data-testid=e3m-g2-why-leave]')).fontSize : null };
    const b = document.querySelector('[data-testid=e3m-g2-leave]').getBoundingClientRect(), s = document.querySelector('[data-testid=e3m-g2-why-leave]').getBoundingClientRect(); r.inBtn = s.left >= b.left - 0.5 && s.right <= b.right + 0.5 && s.top >= b.top - 0.5 && s.bottom <= b.bottom + 0.5;
    window.dispatchEvent(new KeyboardEvent('keydown', { key: '2', bubbles: true })); r.after2 = S.g2().on; return r; });
  await shot(q, 'r13_g2_opt2_victim');
  check('G2：被偷者在場＝只停用 ②（灰＋鎖＋原因字 16 px「被偷者在場」只在 ② 按鈕內）、① 可用、按 2 無效', vic.dis.join() === 'leave' && !vic.w1 && vic.w2 === '被偷者在場' && vic.w2fs === '16px' && vic.inBtn && vic.g.opt1 === null && vic.after2 === 'open', vic);
  const v1 = await ev(q, () => { window.dispatchEvent(new KeyboardEvent('keydown', { key: '1', bubbles: true })); return window.SHL_LOCAL3D._shop.g2(); });
  check('G2：被偷者在場時 ① 放回照常可用（按 1＝放回）', v1.pick === 'putback' && !v1.on, { pick: v1.pick, on: v1.on });
  // g2Open 單一入口
  const src = fs.readFileSync(path.join(ROOT, 'js/stage3d_e3_shop.js'), 'utf8');
  const one = await ev(q, () => typeof window.SHL_LOCAL3D._x.g2Open === 'function' && window.SHL_LOCAL3D._x.g2Open.length === 2);
  check('G2 觸發單一入口 g2Open(kind, ctx)：對外 X.g2Open；面板只在這一個函式裡建（e3m-g2 建立 1 處、g2Open 定義 1 處）', one && (src.match(/el\('div', 'e3m-g2', 'e3m-g2'\)/g) || []).length === 1 && (src.match(/function g2Open\(/g) || []).length === 1 && /g2Open\('steal', \{ C, g, I2, hits \}\)/.test(src), { one });

  // 疑心衰減：斷視線 −0.04／遊戲分 → 「？」在 3.75 遊戲分（±1 幀）消失；視線內 −0.02（0.30→0.15 約 7.5 遊戲分）
  const cells = await ev(q, () => { const S = window.SHL_LOCAL3D._shop, D = S.data, M = window.SHL_LOCAL3D._move; let hid = null, seen = null;
    for (const c of D.walk.cells) { const cell = [D.door.cell_grid[0] - D.door.cell_local[0] + c[0], D.door.cell_grid[1] - D.door.cell_local[1] + c[1]]; M.teleport(cell[0], cell[1]); const v = S.inSight('apprentice'); if (!v && !hid) hid = cell; if (v && !seen) seen = cell; if (hid && seen) break; } return { hid, seen }; });
  const decay = async (cell) => { await tp(q, ...cell); await q.waitForTimeout(150);
    return ev(q, () => new Promise((res) => { const S = window.SHL_LOCAL3D._shop, v = window.SHL_LOCAL3D._x.v2.clock, fr = []; let last = performance.now(), q0 = false, t0 = performance.now(); S.susSet('apprentice', 0.30);
      const f = (t) => { fr.push(t - last); last = t; if (!q0 && document.querySelector('[data-testid=e3s-sus-apprentice]')) q0 = true; const g = S.qGone().apprentice; if (g) { const gone = !document.querySelector('[data-testid=e3s-sus-apprentice]'); res({ ms: g - t0, gm: (g - t0) / 1000 * v.scale() * 37.5 / 60, shown: q0, gone, fmax: Math.max(...fr.slice(2)), fmed: fr.slice(2).sort((a, b) => a - b)[Math.floor((fr.length - 2) / 2)], scale: v.scale(), seen: S.inSight('apprentice') }); return; } if (performance.now() - t0 > 20000) { res({ timeout: 1 }); return; } requestAnimationFrame(f); }; requestAnimationFrame(f); })); };
  const dOut = await decay(cells.hid), tolOut = dOut.fmax / 1000 * 37.5 / 60;
  check('SUS：離開視線、不回來＝「？」在 3.75 遊戲分（±1 幀）消失（−0.04／遊戲分）', dOut.shown && dOut.gone && !dOut.seen && Math.abs(dOut.gm - 3.75) <= tolOut + 1e-6, { cell: cells.hid, gm: dOut.gm && Math.round(dOut.gm * 10000) / 10000, tolGm: Math.round(tolOut * 10000) / 10000, ms: dOut.ms && Math.round(dOut.ms), frameMaxMs: dOut.fmax && Math.round(dOut.fmax), frameMedMs: dOut.fmed && Math.round(dOut.fmed) });
  const dIn = await decay(cells.seen), tolIn = dIn.fmax / 1000 * 37.5 / 60;
  check('SUS：在視線內＝−0.02／遊戲分（0.30→0.15 約 7.5 遊戲分）', dIn.shown && dIn.seen && Math.abs(dIn.gm - 7.5) <= tolIn + 1e-6, { cell: cells.seen, gm: dIn.gm && Math.round(dIn.gm * 10000) / 10000, tolGm: Math.round(tolIn * 10000) / 10000, ms: dIn.ms && Math.round(dIn.ms) });

  // R2：Q11 確認條／目標框開著時，紅色地名牌間距 ≥4 或淡出；R5：泡泡不蓋就緒標籤、意圖標籤、確認條
  await inShop(q);
  const g2t = await ev(q, () => { const S = window.SHL_LOCAL3D._shop, ids = S.goods().filter((g) => g.shown).map((g) => g.id); return ids[ids.length - 1]; });
  await ev(q, (id) => window.SHL_LOCAL3D._shop.steal66(id), g2t);
  await until(q, () => !!document.querySelector('[data-testid=e3m-confirm]'), 6000); await q.waitForTimeout(150); await ev(q, () => window.SHL_LOCAL3D._hint.fixTag());
  const r2 = await ev(q, (RS) => { const R = new Function('return ' + RS)(), fx = R('[data-a=spot].e3fix')[0], faded = !!document.querySelector('[data-a=spot].e3fix.e3fade'), box = R('.e3m-crimebox, .e3m-confirm, .e3m-kt, .e3m-ekey, .e3s-good.hl');
    const gap = (a, b) => Math.max(b.x - (a.x + a.w), a.x - (b.x + b.w), b.y - (a.y + a.h), a.y - (b.y + b.h)); return { faded, fx, min: fx ? Math.min(...box.map((b) => gap(fx, b))) : null, n3: window.SHL_LOCAL3D._hint.n3() }; }, RECTS.toString());
  await shot(q, 'r2_q11_confirm');
  check('R2：確認條／目標框開著時，紅色地名牌與它們的外矩形間距 ≥4，讓不開就淡出（opacity 0）', r2.faded || (r2.fx && r2.min >= 4 - 0.5), r2);
  const zf = await ev(q, () => { const e = document.querySelector('[data-a=spot].e3fix'), z = (el) => { let a = el, v = 0; while (a && a !== document.body) { const s = getComputedStyle(a).zIndex; if (s !== 'auto') v = +s; a = a.parentElement; } return v; }; return { fx: z(e), crime: z(document.querySelector('.e3m-crimebox')), conf: z(document.querySelector('.e3m-confirm')) }; });
  check('R2：地名牌層級在目標框、確認條之下', zf.fx < zf.crime && zf.fx < zf.conf, zf);
  await q.keyboard.press('Escape'); await q.waitForTimeout(150);
  const r5 = await ev(q, async (RS) => { const R = new Function('return ' + RS)(), H = window.SHL_LOCAL3D._hint, S = window.SHL_LOCAL3D._shop, m = S.fig('apprentice');
    const lc = document.querySelector('.e3s') || document.querySelector('.lc3'), f = window.SHL_LOCAL3D._x.figRect(window.SHL_LOCAL3D._t.W(), m), lab = document.createElement('div'); lab.className = 'e3s-ready'; lab.textContent = '點一下買 40 文'; lab.style.left = Math.round(f.x - 20) + 'px'; lab.style.top = Math.round(f.y - 60) + 'px'; lc.appendChild(lab);
    H.resetIdle(); H.say('p3', m, '這鍋粥再熬就糊了。', {}); await new Promise((r) => setTimeout(r, 120)); H.render();
    const b = R('[data-testid=e3h-bub-p3]')[0], l = R('.e3s-ready')[0], ov = b && l && b.x < l.x + l.w && b.x + b.w > l.x && b.y < l.y + l.h && b.y + b.h > l.y; const out = { b, l, ov, hidden: !b }; H.drop('p3'); lab.remove(); return out; }, RECTS.toString());
  check('R5：泡泡不蓋就緒標籤（.e3s-ready）——往上疊／翻側／讓位，標籤不動', !r5.ov, r5);

  // R10：店裡架／地板 hover 菱形 3 px／9 6／0.6、點下去藏；主角在走時 ≤100 ms 重算
  await inShop(q); await q.waitForTimeout(300);
  const furn = await ev(q, () => { const f = document.querySelector('.e3s-furn'), r = f.getBoundingClientRect(); return { id: f.dataset.v, x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await q.mouse.move(furn.x, furn.y); await q.mouse.move(furn.x + 1, furn.y); await q.waitForTimeout(150);
  const fh = await ev(q, () => { const g = document.querySelector('.e3h-p1 g.k-dest polygon'); if (!g) return null; return { sw: g.getAttribute('stroke-width'), dash: g.getAttribute('stroke-dasharray'), op: g.getAttribute('opacity'), fill: g.getAttribute('fill'), cell: window.SHL_LOCAL3D._hint.state().p1 }; });
  check('R10（P1 答覆 1–2）：架 hover＝將站格的菱形（3 px、dash 9 6、0.6、無填色），架本身不描邊', fh && fh.sw === '3' && fh.dash === '9 6' && fh.op === '0.6' && fh.fill === 'none' && !(await ev(q, () => document.querySelector('.e3s-furn.hl'))), fh);
  // 主角走動、滑鼠不動：站位格每 ≤100 ms 重算
  const re = await ev(q, async (id) => { const S = window.SHL_LOCAL3D._shop, H = window.SHL_LOCAL3D._hint, M = window.SHL_LOCAL3D._move, D = S.data; const a = H.state().p1; let moved = null;
    for (const c of D.walk.cells) { const cell = [D.door.cell_grid[0] - D.door.cell_local[0] + c[0], D.door.cell_grid[1] - D.door.cell_local[1] + c[1]]; M.teleport(cell[0], cell[1]); const st = S.standOf(id); if (st && 'dest:' + st.join(',') !== a) { moved = cell; break; } }
    const t0 = performance.now(); return await new Promise((res) => { const sv = document.querySelector('.e3h-p1'), ob = new MutationObserver(() => { if (H.state().p1 !== a) { ob.disconnect(); res({ a, b: H.state().p1, ms: Math.round(performance.now() - t0), moved }); } }); ob.observe(sv, { childList: true, subtree: true }); setTimeout(() => { ob.disconnect(); res({ a, b: H.state().p1, ms: null, moved }); }, 400); }); }, furn.id);
  check('R10（P1 答覆 5）：主角換位置、滑鼠沒動＝站位菱形 ≤100 ms 內重算', re.ms !== null && re.ms <= 100, re);
  await q.mouse.down(); await q.mouse.up(); await q.waitForTimeout(40);
  const fClick = await ev(q, () => !document.querySelector('.e3h-p1 g.k-dest'));
  check('R10（P1 答覆 3）：點架那一幀 hover 菱形藏起來', fClick, fClick);
  await q.context().close();

  // ======================= WASD 輸入延遲（W7：≤100 ms，目標 ≤50 ms） =======================
  const w = await open();
  const lat = [];
  for (let i = 0; i < 12; i++) {
    await tp(w, 33, 40 + (i % 2)); await w.waitForTimeout(250);
    await ev(w, () => { window.__w7 = new Promise((res) => { const M = window.SHL_LOCAL3D._move, W = window.SHL_LOCAL3D._t.W(), p0 = [W.pc.position.x, W.pc.position.z]; const t0 = performance.now();
      setTimeout(() => res({ logic: null, frame: null, timeout: 1 }), 3000); window.addEventListener('keydown', function h(e) { if (e.key !== 'w') return; window.removeEventListener('keydown', h, true); const ts = e.timeStamp; const f = () => { const p = W.pc.position; if (Math.abs(p.x - p0[0]) + Math.abs(p.z - p0[1]) > 1e-4) { res({ logic: M.state().firstStepAt - ts, frame: performance.now() - ts }); return; } if (performance.now() - t0 > 1500) { res({ logic: null, frame: null }); return; } requestAnimationFrame(f); }; requestAnimationFrame(f); }, true); }); });
    await w.waitForTimeout(50); await w.keyboard.down('w'); const r1 = await ev(w, () => window.__w7); await w.waitForTimeout(60); await w.keyboard.up('w'); await w.waitForTimeout(300);
    lat.push(r1);
  }
  const med = (a) => { const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; }, L1 = lat.map((x) => x.logic), L2 = lat.map((x) => x.frame);
  const W7 = { n: lat.length, logicMed: Math.round(med(L1) * 10) / 10, logicMax: Math.round(Math.max(...L1) * 10) / 10, frameMed: Math.round(med(L2) * 10) / 10, frameMax: Math.round(Math.max(...L2) * 10) / 10, all: lat.map((x) => [Math.round(x.logic * 10) / 10, Math.round(x.frame * 10) / 10]) };
  check('W7：WASD 按鍵事件 → 開始移動 ≤100 ms（12 次：邏輯起步＝keydown 事件時間到第一步開始；畫面起步＝到主角位置第一次改變的那一幀）', L1.every((v) => v !== null && v <= 100) && L2.every((v) => v !== null && v <= 100), W7);
  console.log('INFO  W7 ' + JSON.stringify(W7));
  if (SHOTS) fs.writeFileSync(path.join(OUT, 'w7_latency.json'), JSON.stringify(W7, null, 1));

  // ======================= TA ②後續 =======================
  const T = await ev(w, () => { const X = window.SHL_LOCAL3D._x, C = X.sun.CFG, U = X.U ? X.U() : null; return { k: C.RING.k, col: C.RING.color.toString(16), warm: C.TINTC_WARM, pf: C.PC_FADE, div: window.SHL_STAGE3D.divNow(), pcLine: window.SHL_LOCAL3D._hint.state().pcLine }; });
  check('亮圈 k＝0.30、最終色鎖 #b9ac95（後製前色另由實機反推）；TINTC_WARM 黃昏 0.40、其他 1.00；淡出圈 (2.0, 2.4) 單位、+13 低解析 px', T.k === 0.3 && T.warm.dusk === 0.4 && T.warm.day === 1 && T.warm.night === 1 && T.warm.dawn === 1 && T.pf.r.join() === '2,2.4' && T.pf.up === 13, T);
  check('主角常駐 1 低解析 px 深色外圈描邊（66×54）', T.pcLine, T.pcLine);
  await setT(w, 18); await w.waitForTimeout(400);
  const tw = await ev(w, () => { const s = window.SHL_LOCAL3D._sun.state(); return { warm: s.warm, sc: s.tintScene, fig: s.tintFig, phase: s.phase }; });
  const lerpOk = tw.sc && tw.fig && tw.fig.every((v, i) => Math.abs(v - (1 + (tw.sc[i] - 1) * 0.4)) < 1e-6);
  check('黃昏立牌染色：uTintC_fig＝lerp((1,1,1), uTintC_scene, 0.40)', tw.phase === 'dusk' && tw.warm === 0.4 && lerpOk, tw);
  const fadeR = await ev(w, () => { const L = window.SHL_LOCAL3D; L._t.draw(); const u = L._x.U(); return u && { r: [u.uPcR.value.x, u.uPcR.value.y], c: [u.uPcC.value.x, u.uPcC.value.y], div: window.SHL_STAGE3D.divNow() }; });
  check('uPcR＝(2.0, 2.4)×45.17／DIV（DIV3＝(30.1, 36.1) 低解析 px）', fadeR && Math.abs(fadeR.r[0] - 2 * 45.17 / fadeR.div) < 1e-6 && Math.abs(fadeR.r[1] - 2.4 * 45.17 / fadeR.div) < 1e-6, fadeR);
  await w.context().close();

  check('console 0 error', !errs.length, errs.slice(0, 5));
  await browser.close(); srv.close();
  const n = results.filter(Boolean).length;
  console.log('\n結果：' + n + '/' + results.length + ' PASS');
  process.exit(n === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
