/* 《山海錄》v2 大關② redoA2（A 線第二輪；?art=3e，66×54，(a) 那一段不帶 3e）（Node + Playwright，headless Chromium／SwiftShader，1280×720）。
 * 用法：node tests/e2e-v2redoA2.js [--shots]   （--shots：截圖與量測寫到 docs/evidence/v2-redoA2/）
 * 依據：redoA1 結束留言（PR #58 issuecomment-7367479928）、GATE2-REDO-PLAN.md、pr58-review.md L2；製作人／mumi 11:52 A5、12:21 (d)。
 * 涵蓋：(a) 不帶 3e：灰窯鎮那 5 個畫面＝main 6b3a9a6 套上刪除提交 e943e5d 的 js（逐像素一樣，25 個場景也一樣）；
 *   (b) 建築命中框＝門的螢幕矩形：立面前的街道地板點了是點地、點門矩形是點門、E 目標框只涵蓋門；
 *   (c) A5：撞到路人推開或換位、零停頓幀（6 個測試路人：迎面、側面、停著、同向慢走）；守衛照舊擋路；真的街上直線走；
 *   (d) 說書人、乞兒留下的 c_geo 與閒話、一文錢傳聞暫掛老礦工：拿得到、每一句都講得到、原文一字不改、沒有沒人講的閒話。 */
'use strict';
const fs = require('fs'), os = require('os'), http = require('http'), path = require('path');
const { execSync } = require('child_process');
const { chromium } = require('playwright');
const { serve, ROOT } = require('./lib-serve');
const OUT = path.join(ROOT, 'docs/evidence/v2-redoA2'), SHOTS = process.argv.includes('--shots');
const BASE = '6b3a9a6269ae516c0076908026ccc5170fb6d9e7', RM = 'e943e5d', PREV = '27582abb884528506016a20fc77ecb774f038124';
const results = [];
const check = (name, ok, detail) => { results.push(!!ok); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : '')); };
const noProbe = () => { let v; Object.defineProperty(window, 'SHL_STAGE3D', { configurable: true, get: () => v, set: (x) => { x.probe = () => {}; v = x; } }); };
const git = (a) => execSync('git ' + a, { cwd: ROOT, maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'ignore'] });
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.json': 'application/json' };
const serveBy = (get) => new Promise((res) => { const cache = {}; const s = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; const rel = p.slice(1);
  try { if (!(rel in cache)) cache[rel] = get(rel); } catch (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(cache[rel]); }); s.listen(0, '127.0.0.1', () => res(s)); });

(async () => {
  if (SHOTS) fs.mkdirSync(OUT, { recursive: true });
  const srv = await serve(), browser = await chromium.launch(), errs = [];
  const open = async (s, q, h) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }); await ctx.addInitScript(noProbe);
    const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    await p.goto('http://127.0.0.1:' + s.address().port + '/index.html?seed=7&fresh=1&origin=drifter' + q); await p.waitForSelector('[data-testid=town]');
    await p.waitForFunction(() => window.SHL_LOCAL3D.on(), null, { timeout: 30000 });
    if (h !== undefined) { await p.evaluate((h) => { const S = window.SHL.state; S.t = Math.floor(S.t / 1440) * 1440 + Math.round(h * 60); window.SHL_TIME._force({ wx: 'clear' }); window.SHL._k.emit(); }, h); await p.waitForTimeout(500); }
    return p;
  };
  const ev = (p, f, a) => p.evaluate(f, a);
  const tp = (p, c, r) => ev(p, ([c, r]) => window.SHL_LOCAL3D._move.teleport(c, r), [c, r]);
  const setT = (p, h) => ev(p, (h) => { const S = window.SHL.state; S.t = Math.floor(S.t / 1440) * 1440 + Math.round(h * 60); window.SHL._k.emit(); }, h);
  const shot = async (p, n) => { if (SHOTS) await p.screenshot({ path: path.join(OUT, n + '.png') }); };

  // ===== (a) 不帶 3e：HEAD＝main＋刪除提交（逐像素）=====
  {
    const MM = fs.mkdtempSync(path.join(os.tmpdir(), 'shl-a2-'));
    git('worktree add -q --detach ' + MM + ' ' + BASE);
    execSync('git diff ' + RM + '^ ' + RM + ' -- js | git -C ' + MM + ' apply --exclude=js/stage3d_e3_hint.js --exclude=js/stage3d_e3_town.js', { cwd: ROOT, shell: '/bin/bash' });
    const sMM = await serveBy((rel) => fs.readFileSync(path.join(MM, rel)));
    const pa = await open(sMM, '&art=3&fx=0'), pb = await open(srv, '&art=3&fx=0');
    const at = (page, hour) => page.evaluate((hour) => { const G = window.SHL, S = G.state; S.t = Math.floor(S.t / 1440) * 1440 + hour * 60; window.SHL_TIME._force({ wx: 'clear' }); S.loc = 'huiyao'; S.townTab = null; S.street = null; S.overlay = null; S.scene = 'town'; G._k.emit(); }, hour);
    const canvas = (page) => page.evaluate(() => { window.SHL_LOCAL3D._t.draw(); return document.querySelector('[data-testid=stage3d]').toDataURL(); });
    const same = [];
    for (const h of [10, 22]) { await at(pa, h); await at(pb, h); await pa.waitForTimeout(300); await pb.waitForTimeout(300); same.push((await pa.screenshot()).equals(await pb.screenshot()), await canvas(pa) === await canvas(pb)); }
    const areas = await pb.evaluate(() => Object.keys(window.SHL_STAGE3D_DATA.AREA)), diff = [];
    for (const id of areas) for (const [h, wx] of [[10, 'clear'], [22, 'rain']]) { const s = (q) => q.evaluate(([id, h, wx]) => { window.SHL_LOCAL3D._t.preview(id, undefined, h, wx); return document.querySelector('[data-testid=stage3d]').toDataURL(); }, [id, h, wx]); if (await s(pa) !== await s(pb)) diff.push(id + '@' + h); }
    check('(a) 不帶 3e・灰窯鎮白天／夜裡整頁與畫布（4 個）＝main 套上刪除提交 e943e5d 的 js，逐像素一樣（差異全來自刪除本身）', same.every(Boolean), same);
    check('(a) 不帶 3e・' + areas.length + ' 個場景（白天晴、夜裡雨）的畫布＝main 套上刪除提交，逐像素一樣', areas.length >= 25 && !diff.length, { n: areas.length, diff });
    await pa.context().close(); await pb.context().close(); sMM.close(); git('worktree remove --force ' + MM);
  }

  // ===== (b) 建築命中框＝門 =====
  const p = await open(srv, '&art=3e', 10);
  await ev(p, () => window.SHL_LOCAL3D._move.cancel()); await tp(p, 69, 48); await p.waitForTimeout(800);   // 鐵鋪門前格（門面南）
  const B = await ev(p, () => {
    const L = window.SHL_LOCAL3D, X = L._x, C = X.cur(), W = C.W, er = C.el.getBoundingClientRect(), out = { doors: [], bad: [], noDoor: [] };
    C.el.querySelectorAll('[data-testid^="bld-"]').forEach((e) => {
      const id = e.getAttribute('data-testid').slice(4), r = e.getBoundingClientRect(), d = X.doorBox(W, id); if (!d) { out.noDoor.push(id); return; }   // 牌樓（gate）不是房子、沒有門：框＝牌樓本身
      const q = X.rectOf(W, d), b = W.boxes[id], f = X.rectOf(W, [b[0], b[1], (b[2] + b[5]) / 2, b[3], b[4], b[5]]);
      const o = { id, hit: [r.left - er.left, r.top - er.top, r.width, r.height].map(Math.round), door: [q.x, q.y, q.w, q.h].map(Math.round), facade: [f.x, f.y, f.w, f.h].map(Math.round) };
      out.doors.push(o); if (Math.abs(o.hit[0] - o.door[0]) > 1 || Math.abs(o.hit[1] - o.door[1]) > 1 || Math.abs(o.hit[2] - o.door[2]) > 1 || Math.abs(o.hit[3] - o.door[3]) > 1) out.bad.push(id);
    });
    return out;
  });
  const sm = B.doors.find((q) => q.id === 'hy_smith');
  check('(b) 畫面上每一棟房子的 .bld 命中框＝那棟門的螢幕矩形（doorBox 投影，差 ≤1 px），不是整棟前半盒（沒有門的只有牌樓）', B.doors.length >= 5 && !B.bad.length && B.noDoor.every((id) => id === 'gate'), { n: B.doors.length, bad: B.bad, noDoor: B.noDoor, smith: sm });
  check('(b) 鐵鋪：命中框寬 ≤64 px（門 1 格寬），整棟前半盒原本 ' + (sm && sm.facade[2]) + ' px 寬', sm && sm.hit[2] <= 64 && sm.facade[2] > 3 * sm.hit[2], sm);
  // 立面前的街道地板：在舊的整棟框裡、門框外、可走的格
  const fl = await ev(p, () => {
    const L = window.SHL_LOCAL3D, X = L._x, M = L._move, E = L._e3, C = X.cur(), W = C.W, cv = C.el.querySelector('[data-testid=stage3d]').getBoundingClientRect(), er = C.el.getBoundingClientRect();
    const b = W.boxes.hy_smith, f = X.rectOf(W, [b[0], b[1], (b[2] + b[5]) / 2, b[3], b[4], b[5]]), d = X.rectOf(W, X.doorBox(W, 'hy_smith'));
    for (let r = 48; r <= 53; r++) for (let c = 62; c <= 76; c++) {
      if (!M.okCell(c, r)) continue; const q = E.cellPt(c, r), x = cv.left - er.left + q[0], y = cv.top - er.top + q[1], sc = E.screenCell(q[0], q[1]); if (!sc || sc.join() !== c + ',' + r || Math.abs(c - 69) < 2 || !M.astar(M.pcCell(), [[c, r]])) continue;
      if (x > f.x + 4 && x < f.x + f.w - 4 && y > f.y + 4 && y < f.y + f.h - 4 && !(x >= d.x - 4 && x <= d.x + d.w + 4 && y >= d.y - 4 && y <= d.y + d.h + 4)) {
        const t = document.elementFromPoint(er.left + x, er.top + y); return { cell: [c, r], x: er.left + x, y: er.top + y, under: t && (t.getAttribute('data-testid') || t.className), bld: !!(t && t.closest('.bld')) };
      }
    }
    return null;
  });
  if (fl) { await p.mouse.move(fl.x, fl.y); await p.waitForTimeout(250); await p.mouse.down(); await p.mouse.up(); await p.waitForTimeout(150); }   // M2：游標停 ≥150 ms 再按
  const fl2 = await ev(p, () => { const s = window.SHL_LOCAL3D._move.state(); return { dest: s.dest, intent: s.intent, moving: s.moving, shop: window.SHL_LOCAL3D._shop.state().open }; });
  check('(b) 點鐵鋪立面前的街道地板（舊的整棟框裡、門框外）＝點地：滑鼠下不是 .bld，目的地＝那一格、沒有「開門」意圖', fl && !fl.bld && fl2.dest && fl2.dest.join() === fl.cell.join() && fl2.intent !== '開門', { fl, fl2 });
  await ev(p, () => window.SHL_LOCAL3D._move.cancel()); await tp(p, fl ? fl.cell[0] : 50, fl ? fl.cell[1] : 40); await p.waitForTimeout(500);
  const dc = await ev(p, () => { const r = document.querySelector('[data-testid=bld-hy_smith]').getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, t = document.elementFromPoint(x, y); return { x, y, under: t && t.closest('.bld') && t.closest('.bld').getAttribute('data-testid') }; });
  await p.mouse.move(dc.x, dc.y); await p.waitForTimeout(250); await p.mouse.down(); await p.mouse.up(); await p.waitForTimeout(150);
  const dc2 = await ev(p, () => { const s = window.SHL_LOCAL3D._move.state(); return { dest: s.dest, intent: s.intent }; });
  check('(b) 點門矩形的中心＝點門：滑鼠下是 bld-hy_smith、目的地＝門前格 (69,48)、意圖「開門」', dc.under === 'bld-hy_smith' && dc2.dest && dc2.dest.join() === '69,48' && dc2.intent === '開門', { dc, dc2 });
  await until(p, () => !window.SHL_LOCAL3D._move.state().moving, 5000); await ev(p, () => window.SHL.setTab && window.SHL.state.townTab && window.SHL.setTab(null));
  // E 目標框、hover 框
  await setT(p, 20 + 10 / 60); await ev(p, () => window.SHL_LOCAL3D._move.cancel()); await tp(p, 69, 48); await p.waitForTimeout(500); await ev(p, () => window.SHL_LOCAL3D._move.drawMarks());
  const kt = await ev(p, () => { const L = window.SHL_LOCAL3D, X = L._x, C = X.cur(), er = C.el.getBoundingClientRect(), k = document.querySelector('[data-testid=e3m-kt]'), r = k.getBoundingClientRect(), d = X.rectOf(C.W, X.doorBox(C.W, 'hy_smith')), cs = getComputedStyle(k);
    return { v: k.dataset.v, show: k.style.display, kt: [r.left - er.left, r.top - er.top, r.width, r.height].map(Math.round), door: [d.x, d.y, d.w, d.h].map(Math.round), line: cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0 }; });
  const inside = (a, d, m) => a[0] >= d[0] - m && a[1] >= d[1] - m && a[0] + a[2] <= d[0] + d[2] + m && a[1] + a[3] <= d[1] + d[3] + m;
  check('(b)／L2 夜裡（20:10 打烊）站門前：E 目標框是 door:hy_smith、只涵蓋門矩形（差 ≤4 px）、畫成門框線', kt.v === 'door:hy_smith' && kt.show === 'block' && inside(kt.kt, kt.door, 4) && kt.kt[2] <= kt.door[2] + 8 && kt.line, kt);
  await shot(p, 'b_L2_night_smith_after');
  await tp(p, 69, 51); await p.waitForTimeout(400);
  const hv0 = await ev(p, () => { const r = document.querySelector('[data-testid=bld-hy_smith]').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * 0.4]; });   // layout80：門下 40% 被戶外爐棚的點擊框（o3-forge）蓋住（PR 留言列為待決），hover 點改門的上半
  await p.mouse.move(hv0[0], hv0[1]); await p.waitForTimeout(300);
  const hv = await ev(p, () => { const L = window.SHL_LOCAL3D, X = L._x, C = X.cur(), er = C.el.getBoundingClientRect(), g = document.querySelector('.e3h g[data-k=door][data-mode=p1]'), d = X.rectOf(C.W, X.doorBox(C.W, 'hy_smith'));
    if (!g) return null; const r = g.getBoundingClientRect(); return { key: g.dataset.key, g: [r.left - er.left, r.top - er.top, r.width, r.height].map(Math.round), door: [d.x, d.y, d.w, d.h].map(Math.round) }; });
  check('(b)／L2 hover 鐵鋪門：hover 框（門框＋門檻線）只在門矩形外擴 ≤16 px 之內，寬 ≤80 px（不是整棟立面）', hv && hv.key === 'door:hy_smith' && inside(hv.g, hv.door, 16) && hv.g[2] <= 80, hv);
  await shot(p, 'b_L2_hover_smith_after');
  // V10：神廟門前黃昏（同 docs/evidence/v2-move2/V10_dusk_tintc.png 的站位 (18,32)；layout80 神廟門前＝(13,41)）
  await p.mouse.move(5, 5); await setT(p, 18); await tp(p, 13, 41); await p.waitForTimeout(1500);   /* layout80：西緣鏡頭緩動較長，等它停 */ await ev(p, () => window.SHL_LOCAL3D._move.drawMarks());
  const v10 = await ev(p, () => { const L = window.SHL_LOCAL3D, X = L._x, C = X.cur(), er = C.el.getBoundingClientRect(), k = document.querySelector('[data-testid=e3m-kt]'), r = k.getBoundingClientRect(), d = X.rectOf(C.W, X.doorBox(C.W, 'hy_shrine')); return { v: k.dataset.v, kt: [r.left - er.left, r.top - er.top, r.width, r.height].map(Math.round), door: [d.x, d.y, d.w, d.h].map(Math.round) }; });
  check('(b)／L2 黃昏站神廟門前 (13,41)：E 目標框是 door:hy_shrine、只涵蓋門矩形', v10.v === 'door:hy_shrine' && inside(v10.kt, v10.door, 4), v10);
  await shot(p, 'b_L2_V10_dusk_shrine_after');

  // ===== (c) A5：路人推開或換位，守衛照舊擋路 =====
  await setT(p, 10); await p.mouse.move(5, 5); await ev(p, () => window.SHL_LOCAL3D._move.cancel()); await tp(p, 10, 34); await p.waitForTimeout(600);
  const walk = (goal, people, sample) => ev(p, async ([goal, people, sample]) => {
    const L = window.SHL_LOCAL3D, M = L._move, W = L._x.cur().W; if (people) M.testPeople(people);
    const pos = () => (M.testPeople() || []).map((q) => [q[0], q[1]]);
    const smp = []; M.track(true); M.goTo([goal]); const t0 = performance.now();
    while (M.state().moving && performance.now() - t0 < 20000) { await new Promise((r) => setTimeout(r, 40)); if (sample) smp.push(pos()); }
    const tr = M.track(false), v = [];
    for (let i = 1; i < tr.length; i++) { const dt = (tr[i][0] - tr[i - 1][0]) / 1000, d = Math.hypot(tr[i][1] - tr[i - 1][1], tr[i][2] - tr[i - 1][2]); if (dt > 0) v.push(d / dt); }
    const gaps = tr.slice(1).map((q, i) => q[0] - tr[i][0]);
    const tp2 = people ? M.testPeople() : null; if (people) M.testPeople([]);
    return { frames: tr.length, T: +((tr[tr.length - 1][0] - tr[0][0]) / 1000).toFixed(3), zero: v.filter((x) => x < 1e-6).length, minV: +Math.min(...v).toFixed(2), avg: +(Math.hypot(tr[tr.length - 1][1] - tr[0][1], tr[tr.length - 1][2] - tr[0][2]) / ((tr[tr.length - 1][0] - tr[0][0]) / 1000)).toFixed(2),
      maxGapMs: +Math.max(...gaps).toFixed(1), end: M.pcCell(), blocked: M.state().blocked, track: tr.map((q) => [Math.round(q[0]), +(q[1] + 40).toFixed(3), +(q[2] + 48).toFixed(3)]), smp, people: tp2 };
  }, [goal, people, sample]);
  const PEOPLE = [{ at: [14, 34], v: [0.8, 0], t: 3, k: '同向慢走' }, { at: [18, 35], v: [0, -0.5], t: 3, k: '側面橫穿' }, { at: [24, 34], v: [-0.75, 0], t: 3, k: '迎面' }, { at: [28, 34], k: '停著不動' }, { at: [33, 34], k: '停著不動' }, { at: [39, 34], v: [-0.75, 0], t: 3, k: '迎面' }];
  const b0 = (await ev(p, () => window.SHL_LOCAL3D._move.state().blocked));
  const c1 = await walk([42, 34], PEOPLE, true);
  const wallBad = await ev(p, (smp) => { const M = window.SHL_LOCAL3D._move; let bad = 0, stack = 0; smp.forEach((s) => { s.forEach((q, i) => { if (!M.okCell(Math.floor(q[0]), Math.floor(q[1]))) bad++; s.forEach((w, j) => { if (j > i && Math.hypot(w[0] - q[0], w[1] - q[1]) < 0.3) stack++; }); }); }); return { bad, stack, n: smp.length }; }, c1.smp.map((s) => s.slice(0, 6)));
  const pushedN = c1.people ? c1.people.filter((q) => q[2] > 0).length : 0;
  check('(c) 直線走過 6 個路人（同向慢走、側面橫穿、迎面×2、停著×2）：到終點、零停頓幀（逐幀速度 0 的幀 0）、沒有「被擋住了」', c1.end.join() === '42,34' && c1.zero === 0 && c1.blocked === b0, { T: c1.T, frames: c1.frames, zero: c1.zero, minV: c1.minV, avg: c1.avg, maxGapMs: c1.maxGapMs, blocked: c1.blocked - b0 });
  check('(c) 6 個路人都被推開或換位過（讓開了再回原路線）', pushedN === 6, c1.people);
  check('(c) 推開的路人每 40 ms 取樣都站在可走格（不進牆、不進屋），兩兩不疊在同一點（<0.3 單位）', wallBad.bad === 0 && wallBad.stack === 0 && wallBad.n > 20, wallBad);
  check('(c) 平均速度跟沒有人時一樣（4.55 格/秒 ±5%）', Math.abs(c1.avg - 4.55) / 4.55 < 0.05, c1.avg);
  // 守衛：擋路（鍵盤直推推不過去；點地的路徑繞開他那一格）
  await tp(p, 22, 34); await p.waitForTimeout(300);
  await ev(p, () => window.SHL_LOCAL3D._move.testPeople([{ at: [26, 34], firm: true }]));
  const g1 = await ev(p, () => { const M = window.SHL_LOCAL3D._move, q = M.push(1, 0, 2, true); return { x: +(q[0] + 40).toFixed(3), cell: M.pcCell(), firm: M.firm() }; });
  check('(c) 守衛照舊擋路：往東直推 2 秒停在他前面（x <26，沒進他那一格）', g1.x < 26 && g1.firm.includes('26,34'), g1);
  await tp(p, 22, 34); await p.waitForTimeout(200);
  const g2 = await walk([30, 34], null, false);
  const thru = g2.track.filter((q) => Math.floor(q[1]) === 26 && Math.floor(q[2]) === 27).length;
  check('(c) 點地走過守衛：路徑繞開他那一格（沒有一幀在 (26,34)）、照樣走到', g2.end.join() === '30,34' && thru === 0, { thru, end: g2.end, T: g2.T });
  await ev(p, () => window.SHL_LOCAL3D._move.testPeople([]));
  // 真的街上：白天沿主街直線走 45 格
  await tp(p, 8, 34); await p.waitForTimeout(800);
  const real0 = await ev(p, () => window.SHL_LOCAL3D._x.cur().W.walkers.map((m) => m.userData.shoved || 0).reduce((a, b) => a + b, 0));
  const shots = []; let k = 0;
  const realP = walk([53, 34], null, false);
  if (SHOTS) { for (; k < 8; k++) { await p.waitForTimeout(1200); shots.push(await p.screenshot()); } }
  const c3 = await realP;
  const real1 = await ev(p, () => window.SHL_LOCAL3D._x.cur().W.walkers.map((m) => m.userData.shoved || 0).reduce((a, b) => a + b, 0));
  check('(c) 真的街上（白天 10:00）沿主街直線走 45 格：到終點、零停頓幀、沒有被擋住', c3.end.join() === '53,34' && c3.zero === 0 && c3.blocked === b0, { T: c3.T, zero: c3.zero, minV: c3.minV, avg: c3.avg, pushes: real1 - real0 });
  if (SHOTS) {
    shots.forEach((b, i) => fs.writeFileSync(path.join(OUT, 'c_street_' + (i + 1) + '.png'), b));
    fs.writeFileSync(path.join(OUT, 'c_tracks.json'), JSON.stringify({ people6: { people: PEOPLE, result: Object.assign({}, c1, { smp: undefined }) }, guard: g1, guardWalk: Object.assign({}, g2), street: Object.assign({}, c3, { pushes: real1 - real0 }) }));
  }

  // ===== (d) 暫掛老礦工 =====
  const OLD = git('show ' + RM + '^:js/lore.js').toString(), chatOf = (who) => { const i = OLD.indexOf('    ' + who + ': {'), j = OLD.indexOf('chat: [', i), k = OLD.indexOf('],', j); return OLD.slice(j + 7, k).split('\n').map((s) => s.trim()).filter((s) => s.startsWith("'")).map((s) => s.slice(1, s.lastIndexOf("'"))); };
  const MOVED = chatOf('np_story').concat(chatOf('np_aman'));
  const d1 = await ev(p, (MOVED) => {
    const G = window.SHL, S = G.state, D = window.SHL_DATA, L = window.SHL_LORE, chat = L.NPC.np_miner.chat;
    S.t = Math.floor(S.t / 1440) * 1440 + 18 * 60; S.townTab = null; G._k.emit();   // 黃昏：老礦工在街上（春天白天下礦）
    const codex0 = S.codex.includes('c_geo'); G.streetTalk('np_miner'); const said = [], gotAt = [];
    for (let i = 0; i < chat.length; i++) { G.talk('np_miner'); said.push(S.say && S.say.text); if (S.codex.includes('c_geo') && !gotAt.length) gotAt.push(i + 1); }
    const re = (t) => new RegExp('^' + t.split(/\{np:\w+\}/).map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.+?') + '$');   // {np:…}＝當時那個人的名字（npName）
    return { codex0, got: S.codex.includes('c_geo'), gotAt: gotAt[0], entry: !!L.CODEX.c_geo, title: L.CODEX.c_geo && L.CODEX.c_geo.title, verbatim: MOVED.every((t) => chat.includes(t)), reached: MOVED.filter((t) => said.some((x) => re(t).test(x || ''))).length, n: MOVED.length, chatN: chat.length, codex: D.NPCS.np_miner.codex };
  }, MOVED);
  check('(d) c_geo 拿得到：黃昏跟老礦工說話，第 ' + d1.gotAt + ' 句記入見聞錄（〈' + d1.title + '〉），見聞錄狀態有 c_geo', !d1.codex0 && d1.got && d1.entry && d1.codex.includes('c_geo'), d1);
  check('(d) 搬過來的 ' + d1.n + ' 句閒話（說書人 4、乞兒 4）原文一字不改（跟刪除前 e943e5d^ 的 lore.js 比）、輪一圈每一句都講到', d1.n === 8 && d1.verbatim && d1.reached === 8, d1);
  const d2 = await ev(p, () => { const G = window.SHL, S = G.state; S.silver = Math.max(S.silver, 5); const n0 = S.rumors.length, s0 = S.silver; G.streetTalk('np_miner'); G.cheapRumor(); const log = (S.log || []).slice(-3).map((q) => (q.text || q[0] || q) + ''); return { n: S.rumors.length - n0, pay: s0 - S.silver, log, say: S.say && S.say.npc }; });
  check('(d) 一文錢傳聞：老礦工收一文、講一則（記進傳聞）', d2.n === 1 && d2.pay === 1 && d2.say === 'np_miner', d2);
  const d3 = await ev(p, () => { const D = window.SHL_DATA; return { act: D.NPCS.np_miner.act, give: D.SEATS.seat_hy_miner.relGive }; });
  check('(d) 熟人每日多一則免費傳聞（原說書人、乞兒的 inform: rumor）掛在老礦工的位子上', d3.act === 'rumor' && d3.give && d3.give.inform === 'rumor', d3);
  // 掃描：閒話／傳聞資料每條都有提供者、提供者在世界上
  const JS = fs.readdirSync(path.join(ROOT, 'js')).filter((f) => f.endsWith('.js') && f !== 'lore.js').map((f) => fs.readFileSync(path.join(ROOT, 'js', f), 'utf8')).join('\n');
  const scan = await ev(p, (JS) => {
    const D = window.SHL_DATA, L = window.SHL_LORE, world = new Set(); Object.values(D.PLACES).forEach((P) => (P.street || []).forEach((n) => world.add(n))); Object.values(D.BUILDINGS).forEach((B) => B.npc && world.add(B.npc));
    const lore = Object.keys(L.NPC).map((n) => ({ n, lines: (L.NPC[n].chat || []).length, inWorld: world.has(n) }));
    const rumor = Object.keys(D.NPCS).filter((n) => D.NPCS[n].act === 'rumor').map((n) => ({ n, inWorld: world.has(n) }));
    const inform = Object.keys(D.SEATS).filter((k) => D.SEATS[k].relGive && D.SEATS[k].relGive.inform === 'rumor').map((k) => ({ seat: k, n: D.SEATS[k].npc, inWorld: world.has(D.SEATS[k].npc) }));
    const byNpc = new Set(); Object.keys(D.NPCS).forEach((n) => world.has(n) && (D.NPCS[n].codex || []).forEach((c) => byNpc.add(c)));
    const codex = Object.keys(L.CODEX).map((c) => ({ c, npc: byNpc.has(c), other: new RegExp("['\"]" + c + "['\"]").test(JS) }));
    return { lore, rumor, inform, codexOrphan: codex.filter((q) => !q.npc && !q.other).map((q) => q.c), codexN: codex.length, c_geo: codex.find((q) => q.c === 'c_geo') };
  }, JS);
  const deadLore = scan.lore.filter((q) => !q.inWorld), deadR = scan.rumor.filter((q) => !q.inWorld).concat(scan.inform.filter((q) => !q.inWorld));
  check('(d) 沒有死閒話：' + scan.lore.length + ' 個人的台詞（lore.js NPC）、' + scan.rumor.length + ' 個一文錢傳聞、' + scan.inform.length + ' 個熟人傳聞，每一條的提供者都在世界上（街上名單或建築主人）', !deadLore.length && !deadR.length && scan.rumor.length >= 1, { deadLore, deadR, rumor: scan.rumor, inform: scan.inform });
  check('(d) 見聞錄掃描：c_geo 有提供者（老礦工）；' + scan.codexN + ' 條裡沒有提供者的列出來', scan.c_geo && scan.c_geo.npc, { c_geo: scan.c_geo, noProvider: scan.codexOrphan });
  if (SHOTS) fs.writeFileSync(path.join(OUT, 'd_scan.json'), JSON.stringify({ moved: MOVED, d1, d2, d3, scan }, null, 1));

  // ===== 修前／修後截圖（(b)：同一個鎮畫面、同一格，27582ab vs HEAD；點擊框描紅、立面前地板那一點描藍） =====
  if (SHOTS && fl) {
    const sPrev = await serveBy((rel) => git('show ' + PREV + ':' + rel));
    for (const [nm, s] of [['before_27582ab', sPrev], ['after', srv]]) {
      const q = await open(s, '&art=3e', 10); await tp(q, 69, 48); await q.waitForTimeout(900);
      const info = await ev(q, (fl) => { const r = document.querySelector('[data-testid=bld-hy_smith]').getBoundingClientRect(), t = document.elementFromPoint(fl.x, fl.y);
        const mk = (x, y, w, h, c) => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;z-index:99999;pointer-events:none;left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;height:' + h + 'px;border:2px solid ' + c; document.body.appendChild(d); };
        mk(r.left, r.top, r.width, r.height, '#ff3030'); mk(fl.x - 5, fl.y - 5, 10, 10, '#30a0ff');
        return { hit: [r.left, r.top, r.width, r.height].map(Math.round), under: t && t.closest('.bld') ? t.closest('.bld').getAttribute('data-testid') : (t && (t.getAttribute('data-testid') || t.className)) }; }, fl);
      fs.writeFileSync(path.join(OUT, 'b_hitbox_' + nm + '.json'), JSON.stringify(info)); await q.screenshot({ path: path.join(OUT, 'b_hitbox_' + nm + '.png') }); await q.context().close();
    }
    sPrev.close();
  }

  check('console 0 error', errs.length === 0, errs.slice(0, 5));
  const n = results.filter(Boolean).length;
  console.log('\n' + n + '/' + results.length + ' passed'); await browser.close(); srv.close(); process.exit(n === results.length ? 0 : 1);

  async function until(page, f, ms) { const t0 = Date.now(); while (Date.now() - t0 < (ms || 5000)) { if (await page.evaluate(f)) return true; await page.waitForTimeout(50); } return false; }
})().catch((e) => { console.error(e); process.exit(1); });
