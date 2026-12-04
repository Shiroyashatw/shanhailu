/* 《山海錄》v2 大關② redoA1（A 線工程修正；?art=3e，66×54）（Node + Playwright，headless Chromium／SwiftShader，1280×720）。
 * 用法：node tests/e2e-v2redoA1.js [--shots]   （--shots：截圖與量測寫到 docs/evidence/v2-redoA1/）
 * 依據：scale-eval/GATE2-REDO-PLAN.md（製作人 2026-12-03 11:10／11:20、mumi 11:09 拍板）、pr55-review.md 快速複審 N1–N3、pr58-review.md 複審 L1／L3。
 * 涵蓋：1 小地點不再「點了才走過去／生成／換場景」；2 命中框＝立牌／貨品實際螢幕矩形、拿掉紫線、貨 ≥24×24；3 鐵鋪外牆只有門格過得去（四面各試一次）；
 *   4 子格連續移動（直線 20 格逐幀量速度與間隙、WASD、斜走、滑牆）；5 擋路的人都畫得出來；6 說書人、乞兒不存在；7 &zoom=k 三檔；8 字級 ≥16、名牌避讓（N2／N3／L1／L3）。 */
'use strict';
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const { serve, ROOT } = require('./lib-serve');
const OUT = path.join(ROOT, 'docs/evidence/v2-redoA1'), SHOTS = process.argv.includes('--shots');
const results = [], notes = [];
const check = (name, ok, detail) => { results.push(!!ok); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : '')); };
const noProbe = () => { let v; Object.defineProperty(window, 'SHL_STAGE3D', { configurable: true, get: () => v, set: (x) => { x.probe = () => {}; v = x; } }); };
const FOOT = { c0: 63, r0: 38, c1: 74, r1: 47 }, inFoot = (q) => q[0] >= FOOT.c0 && q[0] <= FOOT.c1 && q[1] >= FOOT.r0 && q[1] <= FOOT.r1;

(async () => {
  if (SHOTS) fs.mkdirSync(OUT, { recursive: true });
  const srv = await serve(), base = 'http://127.0.0.1:' + srv.address().port + '/index.html?seed=7&fresh=1&origin=drifter&art=3e';
  const browser = await chromium.launch(), errs = [];
  const open = async (q, h) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }); await ctx.addInitScript(noProbe);
    const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    await p.goto(base + (q || '')); await p.waitForSelector('[data-testid=town]'); await p.waitForFunction(() => window.SHL_LOCAL3D.on() && window.SHL_LOCAL3D._move, null, { timeout: 30000 });
    await p.evaluate((h) => { const S = window.SHL.state; S.t = Math.floor(S.t / 1440) * 1440 + Math.round(h * 60); window.SHL_TIME._force({ wx: 'clear' }); window.SHL._k.emit(); }, h || 10);
    await p.waitForTimeout(500); return p;
  };
  const ev = (p, f, a) => p.evaluate(f, a);
  const tp = (p, c, r) => ev(p, ([c, r]) => window.SHL_LOCAL3D._move.teleport(c, r), [c, r]);
  const pc = (p) => ev(p, () => window.SHL_LOCAL3D._move.pcCell());
  const pos = (p) => ev(p, () => { const q = window.SHL_LOCAL3D._x.cur().W.pc.position; return [q.x + 40, q.z + 48]; });   // 格座標（含小數）
  const until = async (p, f, ms) => { const t0 = Date.now(); while (Date.now() - t0 < (ms || 5000)) { if (await ev(p, f)) return true; await p.waitForTimeout(50); } return false; };
  const shot = async (p, n) => { if (SHOTS) await p.screenshot({ path: path.join(OUT, n + '.png') }); };
  const inShop = async (p) => { await tp(p, 69, 46); await p.waitForTimeout(400); await ev(p, () => window.SHL_LOCAL3D._shop.sync()); await p.waitForTimeout(300); };

  const p = await open();
  await shot(p, 'a1_enter_town');

  // ===== 1 小地點：不再「點地點 → 走到舊定位點 → 才生成物件／切場景」 =====
  const s1 = await ev(p, () => {
    const G = window.SHL, S = G.state, C = window.SHL_LOCAL3D._x.cur(), el = C.el, W = C.W; let toMap = 0; const tm = G.toMap; G.toMap = function () { toMap++; return tm.apply(this, arguments); };
    const p0 = [W.pc.position.x, W.pc.position.z], spots = Array.from(el.querySelectorAll('[data-a=spot]')).map((e) => [e.getAttribute('data-v'), getComputedStyle(e).pointerEvents]);
    const gpt0 = el.querySelectorAll('.gpt').length;
    window.SHL_SITES.goSpot('gd11'); window.SHL_SITES.goSpot('gd12');
    const out = { loc: S.loc, scene: S.scene, toMap, moved: Math.hypot(W.pc.position.x - p0[0], W.pc.position.z - p0[1]), spots, o3spot: el.querySelectorAll('[class*=o3-spot], [data-testid^=o3-spot]').length, gpt0, props: Object.keys(W.spotTop).sort(), root: el.className.includes('plan') || !!el.closest('.plan') };
    G.toMap = tm; return out;
  });
  check('1：呼叫 goSpot(稅卡 gd11／棚戶 gd12)＝不改 S.loc、不換場景（仍 town）、不呼叫 toMap、主角不被拉走', s1.loc === 'huiyao' && s1.scene === 'town' && s1.toMap === 0 && s1.moved < 1e-6, s1);
  check('1：小地點名牌只剩地標牌（pointer-events none）、沒有「點＝走過去」的 o3-spot 框', s1.spots.filter((q) => q[0] !== 'huiyao').every((q) => q[1] === 'none') && s1.o3spot === 0, s1.spots);
  check('1：稅卡、棚戶的立體物件一進鎮就在圖上（spotTop gd11／gd12）、鎮上沒有「到了才生成」的採集點 .gpt', s1.props.includes('gd11') && s1.props.includes('gd12') && s1.gpt0 === 0, s1.props);
  const s1b = await ev(p, () => { const e = document.querySelector('[data-testid=spot-gd11]'), r = e.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { hit: t && (t.getAttribute('data-testid') || t.className), x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await p.mouse.click(s1b.x, s1b.y); await p.waitForTimeout(1200);
  const s1c = await ev(p, () => ({ loc: window.SHL.state.loc, scene: window.SHL.state.scene, wild: !!document.querySelector('.wildscene'), plan: !!document.querySelector('.plan.lc3, .plan .lc3') }));
  check('1：滑鼠點「灰礦坡稅卡」名牌＝點不到它（點到底下的東西），1.2 s 後仍在鎮上同一張圖（沒有 .wildscene）', s1b.hit !== 'spot-gd11' && s1c.loc === 'huiyao' && s1c.scene === 'town' && !s1c.wild && s1c.plan, Object.assign({ under: s1b.hit }, s1c));
  await ev(p, () => window.SHL_LOCAL3D._move.cancel()); await tp(p, 72, 86);

  // ===== 2 命中框 =====
  const AT = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/stage1/atlas/resident_atlas.json'), 'utf8'));
  await tp(p, 39, 37); await p.waitForTimeout(800);
  const h2 = await ev(p, (Q) => {
    const L = window.SHL_LOCAL3D, X = L._x, C = X.cur(), W = C.W, st = C.el.querySelector('[data-testid=stage3d]').getBoundingClientRect(), FW = 1, out = { quad: null, bad: [], n: 0 };
    const fr = X.figRect(W, W.pc), ppu = Math.round(796 / 3) / (2 * W.A.cam.ortho) * 3; out.quad = [Math.round(fr.w / ppu * 1000) / 1000, Math.round(fr.h / ppu * 1000) / 1000, Math.round(fr.w * 10) / 10, Math.round(fr.h * 10) / 10];
    const near = (a, b) => Math.abs(a.left - st.left - b.x) <= 1.5 && Math.abs(a.top - st.top - b.y) <= 1.5 && Math.abs(a.width - b.w) <= 1.5 && Math.abs(a.height - b.h) <= 1.5;
    C.el.querySelectorAll('.fig[data-a=street], .walker').forEach((e) => { const m = e._m3 || e._w3; if (!m || !m.visible || getComputedStyle(e).display === 'none') return; out.n++; const r = e.getBoundingClientRect(), f = X.figRect(W, m); if (!near(r, f)) out.bad.push([e.getAttribute('data-v') || e.className, [r.left - st.left, r.top - st.top, r.width, r.height].map(Math.round), [f.x, f.y, f.w, f.h].map(Math.round)]); });
    const bl = []; C.el.querySelectorAll('.bld[data-testid^=bld-]').forEach((e) => { const id = e.getAttribute('data-testid').slice(4), b = W.boxes[id]; if (!b || getComputedStyle(e).display === 'none') return; const d = X.doorBox(W, id), f = X.rectOf(W, d || [b[0], b[1], (b[2] + b[5]) / 2, b[3], b[4], b[5]]), r = e.getBoundingClientRect();   /* redoA2 (b)：有門的房子＝門矩形；沒有門的（牌樓）照舊 */ if (!near(r, f)) bl.push([id, [r.left - st.left, r.top - st.top, r.width, r.height].map(Math.round), [f.x, f.y, f.w, f.h].map(Math.round)]); });
    out.bld = bl; return out;
  });
  check('2：人物立牌（quad）螢幕大小÷每單位像素＝ resident_atlas.json quad_units（' + AT.quad_units.join('×') + '），沒有寫死', Math.abs(h2.quad[0] - AT.quad_units[0]) < 0.02 && Math.abs(h2.quad[1] - AT.quad_units[1]) < 0.02, h2.quad);
  check('2：鎮上每個看得到的人（街上的人、路人）點擊框＝立牌的螢幕矩形（±1.5 px；不再縮成 16×24 裡的 12×20）', h2.n >= 3 && h2.bad.length === 0, { n: h2.n, bad: h2.bad.slice(0, 4) });
  check('2：建築點擊框＝門的螢幕矩形（redoA2 (b) 改規則：原本是整棟前半盒，會吃掉街上的點地；沒有門的牌樓照舊用前半盒；layout80b (5D) 起 80×96 牌樓藏起來、不算）', h2.bld.length === 0, h2.bld);
  await inShop(p); await p.waitForTimeout(1500);
  const g2 = await ev(p, () => { const S = window.SHL_LOCAL3D._shop, st = document.querySelector('[data-testid=stage3d]').getBoundingClientRect(); return { goods: S.goods().filter((g) => g.shown).map((g) => { const e = document.querySelector('[data-testid="good-' + g.id + '"]'), r = e.getBoundingClientRect(); return { id: g.id, dom: [r.left - st.left, r.top - st.top, r.width, r.height].map((v) => Math.round(v * 10) / 10), sprite: g.sprite.map((v) => Math.round(v * 10) / 10), clip: getComputedStyle(e).clipPath }; }),
    npcs: S.figs().map((f) => { const e = document.querySelector('[data-testid="shopnpc-' + f.id + '"]'), r = e.getBoundingClientRect(), m = S.fig(f.id), q = window.SHL_LOCAL3D._x.figRect(window.SHL_LOCAL3D._x.cur().W, m); return { id: f.id, ok: Math.abs(r.left - st.left - q.x) <= 1.5 && Math.abs(r.top - st.top - q.y) <= 1.5 && Math.abs(r.width - q.w) <= 1.5 && Math.abs(r.height - q.h) <= 1.5 }; }) }; });
  const inside = (o, i) => o[0] <= i[0] + 0.6 && o[1] <= i[1] + 0.6 && o[0] + o[2] >= i[0] + i[2] - 0.6 && o[1] + o[3] >= i[1] + i[3] - 0.6;
  check('2：貨架上每件貨的點擊框 ≥24×24 px、包住貨品實際畫出來那張片的螢幕矩形（可大於圖、沒有 clip）', g2.goods.length >= 5 && g2.goods.every((g) => g.dom[2] >= 23.9 && g.dom[3] >= 23.9 && inside(g.dom, g.sprite) && g.clip === 'none'), g2.goods);
  check('2：靠牆的人（掌櫃、學徒）點擊框＝立牌螢幕矩形', g2.npcs.length === 2 && g2.npcs.every((q) => q.ok), g2.npcs);
  const pur = await ev(p, () => { const S = window.SHL_LOCAL3D._shop, id = S.goods().find((g) => g.shown).id; S.hover(id); const e = document.querySelector('[data-testid="good-' + id + '"]'), kt = document.querySelector('[data-testid=e3m-kt]'), cs = getComputedStyle(e), ck = kt && getComputedStyle(kt); const o = { hl: e.classList.contains('hl'), outline: cs.outlineStyle, shadow: cs.boxShadow, kt: ck && [ck.outlineStyle, ck.boxShadow] }; S.hover(null); return o; });
  check('2：拿掉洋紅／紫色線：貨 hover 與 E 鍵互動目標框都沒有 outline／box-shadow 矩形', pur.hl && pur.outline === 'none' && pur.shadow === 'none' && (!pur.kt || (pur.kt[0] === 'none' && pur.kt[1] === 'none')), pur);
  await shot(p, 'a2_shop_hitboxes');

  // ===== 3 鐵鋪外牆：只有門格過得去 =====
  const w3 = await ev(p, (F) => {
    const M = window.SHL_LOCAL3D._move; let pairs = 0; const open = [];
    for (let r = F.r0 - 1; r <= F.r1 + 1; r++) for (let c = F.c0 - 1; c <= F.c1 + 1; c++) {
      const a = [c, r], ain = c >= F.c0 && c <= F.c1 && r >= F.r0 && r <= F.r1; if (!M.okCell(c, r)) continue;
      [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([dx, dz]) => { const b = [c + dx, r + dz], bin = b[0] >= F.c0 && b[0] <= F.c1 && b[1] >= F.r0 && b[1] <= F.r1; if (ain === bin || !M.okCell(b[0], b[1])) return; pairs++; if (M.canStep(a, dx, dz)) open.push(a.join() + '→' + b.join()); });
    }
    return { pairs, open };
  }, FOOT);
  check('3：外框內外相鄰的可站格對（含斜）全部列舉，只有門 (69,48)↔(69,47) 走得過', w3.pairs > 20 && w3.open.length === 2 && w3.open.every((s) => /^69,4[78]→69,4[78]$/.test(s)), w3);
  const WALLS = [['西牆', [62, 43], [1, 0]], ['東牆', [75, 45], [-1, 0]], ['北牆', [68, 37], [0, 1]], ['南牆（門旁 c66）', [66, 48], [0, -1]], ['南牆（門旁 c72）', [72, 48], [0, -1]]];
  const w3r = [];
  for (const [n, st, d] of WALLS) { await ev(p, () => window.SHL_LOCAL3D._move.cancel()); await tp(p, st[0], st[1]); await p.waitForTimeout(150); const e = await ev(p, ([vx, vz]) => window.SHL_LOCAL3D._move.push(vx, vz, 2.0, true), d); w3r.push([n, st, e.map((v) => Math.round((v + (e.indexOf(v) ? 48 : 40)) * 100) / 100), await pc(p)]); }
  check('3：從外面往四面牆各推 2 秒（WASD 同一個 slide，含門框邊自動靠格心）都進不去', w3r.every((q) => !inFoot(q[3])), w3r);
  await tp(p, 69, 49); await p.waitForTimeout(150); await ev(p, () => window.SHL_LOCAL3D._move.push(0, -1, 2.0, true)); const dIn = await pc(p);
  await ev(p, () => window.SHL_LOCAL3D._move.teleport(69, 49)); await ev(p, () => { const W = window.SHL_LOCAL3D._x.cur().W; window.SHL_LOCAL3D._x.pcPose(W.pc.position.x - 0.3, W.pc.position.z, 0, -1, null, 0); }); await ev(p, () => window.SHL_LOCAL3D._move.push(0, -1, 2.0, true)); const dIn2 = await pc(p);
  check('3：門格走得進去：從 (69,49) 往北推 2 秒進到室內；偏西 0.3 格也會靠向門心進去', inFoot(dIn) && inFoot(dIn2), { dIn, dIn2 });
  // 真鍵盤：西牆外按住 D（畫面右＝世界 +x−z 方向）2 秒
  await ev(p, () => window.SHL_LOCAL3D._move.cancel()); await tp(p, 62, 44); await p.waitForTimeout(200);
  await p.keyboard.down('d'); await p.waitForTimeout(1500); await p.keyboard.down('s'); await p.waitForTimeout(800); await p.keyboard.up('s'); await p.keyboard.up('d'); await p.waitForTimeout(150);
  const kb = await pc(p);
  check('3：真的按鍵（D、D＋S）貼著西牆走：沒進鐵鋪', !inFoot(kb), kb);
  await tp(p, 66, 49); await p.waitForTimeout(150); const sl0 = await pos(p); await ev(p, () => window.SHL_LOCAL3D._move.push(0.7071, -0.7071, 0.8, false)); const sl1 = await pos(p);
  check('3／4：斜著推向南牆＝沿牆滑（x 增加、z 不越過牆線 r48）', sl1[0] - sl0[0] > 1.5 && sl1[1] >= 48 - 1e-6, { from: sl0, to: sl1 });
  await shot(p, 'a3_smith_front');

  // ===== 4 子格連續移動 =====
  await ev(p, (h) => { const S = window.SHL.state; S.t = Math.floor(S.t / 1440) * 1440 + h * 60; window.SHL._k.emit(); }, 10);
  const run = await ev(p, () => { const M = window.SHL_LOCAL3D._move, ok = (c, r) => M.okCell(c, r) && M.okCell(c, r - 1) && M.okCell(c, r + 1), C = [];
    for (let r = 5; r < 50; r++) for (let c = 2; c + 20 < 64; c++) { let k = 0; while (k <= 20 && ok(c + k, r)) k++; if (k > 20) C.push([c, r]); }
    for (const [c, r] of C) { const a = M.astar([39, 36], [[c, r]]), b = M.astar([c, r], [[c + 20, r]]); if (a && b && b.length === 21) return [c, r, C.length]; } return null; });   // 跟廣場連通、A* 剛好 21 格（直線）的最上面一列
  const straight = async () => {
    await ev(p, () => window.SHL_LOCAL3D._move.cancel()); await tp(p, run[0], run[1]); await p.waitForTimeout(300);
    await ev(p, () => window.SHL_LOCAL3D._move.track(true));
    await ev(p, ([c, r]) => window.SHL_LOCAL3D._move.goTo([[c + 20, r]]), run);
    await until(p, () => !window.SHL_LOCAL3D._move.state().moving, 9000);
    const tr = await ev(p, () => window.SHL_LOCAL3D._move.track(false)), end = await pc(p), bl = await ev(p, () => window.SHL_LOCAL3D._move.state().blocked);
    const sp = [], gaps = []; let dev = 0;
    for (let i = 1; i < tr.length; i++) { const dt = (tr[i][0] - tr[i - 1][0]) / 1000, ds = Math.hypot(tr[i][1] - tr[i - 1][1], tr[i][2] - tr[i - 1][2]); gaps.push(dt * 1000); if (dt > 0) sp.push(ds / dt); dev = Math.max(dev, Math.abs(tr[i][2] - tr[0][2])); }
    const mid = sp.slice(1, -1), T = (tr[tr.length - 1][0] - tr[0][0]) / 1000, D = Math.hypot(tr[tr.length - 1][1] - tr[0][1], tr[tr.length - 1][2] - tr[0][2]);
    return { end, frames: tr.length, T: Math.round(T * 1000) / 1000, D: Math.round(D * 1000) / 1000, avg: Math.round(D / T * 100) / 100, minV: Math.round(Math.min(...mid) * 100) / 100, maxV: Math.round(Math.max(...mid) * 100) / 100, zeroFrames: mid.filter((v) => v < 1e-3).length, maxGapMs: Math.round(Math.max(...gaps) * 10) / 10, medGapMs: Math.round(gaps.slice().sort((a, b) => a - b)[gaps.length >> 1] * 10) / 10, lateral: Math.round(dev * 1000) / 1000, blocked: bl, track: tr };
  };
  let s4 = await straight(); if (s4.end[0] !== run[0] + 20 && s4.blocked) s4 = await straight();   // 路人剛好擋路＝重走一次（照實記在 tests.txt）
  const s4o = Object.assign({}, s4); delete s4o.track;
  check('4：點地直線走 20 格（列 r' + run[1] + '，c' + run[0] + '→' + (run[0] + 20) + '）一次走到、不中斷（中段沒有速度 0 的幀）', s4.end[0] === run[0] + 20 && s4.end[1] === run[1] && s4.zeroFrames === 0 && s4.minV > 0, s4o);
  check('4：速度 0.22 s／格＝4.55 格／秒（平均 ±10%）、全程用時 ≈ 20×0.22 s（±15%）、橫向偏移 <0.05 格', Math.abs(s4.avg - 1 / 0.22) <= 0.455 && Math.abs(s4.T - 4.4) <= 0.66 && s4.lateral < 0.05, s4o);
  check('4：逐幀最小速度 ≥ 平均的 50%（不再每格停一下；SwiftShader 掉幀照現實時間補）', s4.minV >= s4.avg * 0.5, { minV: s4.minV, avg: s4.avg, maxGapMs: s4.maxGapMs });
  notes.push('直線 20 格（點地）：' + JSON.stringify(s4o));
  if (SHOTS) fs.writeFileSync(path.join(OUT, 'straight20_track.json'), JSON.stringify({ run, metrics: s4o, track: s4.track }));
  // WASD：按住 D 2 秒（廣場開闊處）
  await ev(p, () => window.SHL_LOCAL3D._move.cancel()); const dg = await ev(p, () => { const M = window.SHL_LOCAL3D._move; for (let r = 12; r < 50; r++) for (let c = 2; c < 56; c++) { let ok = !!M.astar([39, 36], [[c, r]]); for (let i = 0; ok && i <= 6; i++) for (const [a, b] of [[0, 0], [1, 0], [0, -1]]) if (!M.canStep([c + i + a, r - i + b], 1, -1)) ok = false; if (ok) return [c, r]; } return null; });   // 往畫面右（世界 +x−z）一路 6 格斜帶都空的起點
  await tp(p, dg[0], dg[1]); await p.waitForTimeout(300);
  await ev(p, () => window.SHL_LOCAL3D._move.track(true)); await p.keyboard.down('d'); await p.waitForTimeout(1500); await p.keyboard.up('d'); await p.waitForTimeout(100);
  const kt = await ev(p, () => window.SHL_LOCAL3D._move.track(false));
  const kv = []; for (let i = 1; i < kt.length; i++) { const dt = (kt[i][0] - kt[i - 1][0]) / 1000; if (dt > 0) kv.push(Math.hypot(kt[i][1] - kt[i - 1][1], kt[i][2] - kt[i - 1][2]) / dt); }
  const kmid = kv.slice(1, -1), kd = [kt[kt.length - 1][1] - kt[0][1], kt[kt.length - 1][2] - kt[0][2]], kT = (kt[kt.length - 1][0] - kt[0][0]) / 1000;
  const k4 = { frames: kt.length, avg: Math.round(Math.hypot(kd[0], kd[1]) / kT * 100) / 100, minV: Math.round(Math.min(...kmid) * 100) / 100, dir: kd.map((v) => Math.round(v * 100) / 100) };
  check('4：WASD 按住 D＝每幀連續移動（中段最小速度 >0、平均 4.55 格／秒 ±10%）、斜向（畫面右＝世界 +x−z，|dx|≈|dz|）', k4.minV > 0 && Math.abs(k4.avg - 1 / 0.22) <= 0.455 && kd[0] > 0 && kd[1] < 0 && Math.abs(Math.abs(kd[0]) - Math.abs(kd[1])) < 0.2, k4);
  notes.push('WASD 按住 D 1.5 s：' + JSON.stringify(k4));
  // 斜走不穿牆角：往鐵鋪西南外角 (63,47) 斜推
  await tp(p, 62, 48); await p.waitForTimeout(150); await ev(p, () => window.SHL_LOCAL3D._move.push(0.7071, -0.7071, 1.5, false)); const cn = await pc(p);
  check('4：斜走不穿牆角（從 (62,48) 往外角 (63,47) 斜推 1.5 s 不進鐵鋪）', !inFoot(cn), cn);

  // ===== 5 隱形路人：擋路的都畫得出來；沒有圖的不算 =====
  await tp(p, 39, 39); await p.waitForTimeout(400);
  const inv = [];
  for (let k = 0; k < 6; k++) { await p.waitForTimeout(800); inv.push(await ev(p, () => { const L = window.SHL_LOCAL3D, M = L._move, C = L._x.cur(), W = C.W, O = window.SHL_STAGE3D_DATA.AREA.huiyao.gO, cell = (m) => Math.floor(m.position.x + O[0]) + ',' + Math.floor(m.position.z + O[1]);
    const all = (W.npcs || []).concat(W.walkers || []), drawnCells = new Set(all.filter((m) => M.drawn(W, m)).map(cell)), dyn = Array.from(M.dyn()), vis = all.filter((m) => m.visible);
    return { dyn: dyn.length, orphan: dyn.filter((c) => !drawnCells.has(c)), visNotDrawn: vis.filter((m) => !M.drawn(W, m)).length, vis: vis.length }; })); }
  check('5：連續 6 次取樣（4.8 s）：每個擋路格都有畫出來的人；可見的人都真的畫得出來（在人那一批、有圖）', inv.every((q) => q.orphan.length === 0 && q.visNotDrawn === 0) && inv.some((q) => q.dyn > 0), inv);
  const inv2 = await ev(p, () => { const L = window.SHL_LOCAL3D, M = L._move, C = L._x.cur(), W = C.W, O = window.SHL_STAGE3D_DATA.AREA.huiyao.gO, m = (W.walkers || []).concat(W.npcs || []).find((q) => M.drawn(W, q)); if (!m) return null;
    const cell = Math.floor(m.position.x + O[0]) + ',' + Math.floor(m.position.z + O[1]), others = (W.walkers || []).concat(W.npcs || []).filter((q) => q !== m && M.drawn(W, q)).map((q) => Math.floor(q.position.x + O[0]) + ',' + Math.floor(q.position.z + O[1]));
    const before = M.dyn().has(cell), L0 = W.figI.list, i = L0.indexOf(m), mp = m.material.map; L0.splice(i, 1); m.material.map = null; const after = M.dyn().has(cell); L0.splice(i, 0, m); m.material.map = mp; return { cell, before, after, shared: others.includes(cell) }; });
  check('5：把一個人的圖拿掉（不在人那一批、沒有貼圖）＝不再算擋路（碰撞不留）', inv2 && inv2.before && (inv2.shared || !inv2.after), inv2);

  // ===== 6 說書人、乞兒 =====
  const n6 = await ev(p, () => { const D = window.SHL_DATA; return { npcs: ['np_story', 'np_aman'].filter((k) => D.NPCS[k]), street: D.PLACES.huiyao.street, dom: document.querySelectorAll('[data-testid=npc-np_story], [data-testid=npc-np_aman]').length, text: /說書|乞兒|糖葫蘆/.test(document.querySelector('.lc3').textContent) }; });
  check('6：灰窯說書人、賣傳聞的乞兒不存在（資料、街上名單、畫面、名牌都沒有）', n6.npcs.length === 0 && !n6.street.some((k) => k === 'np_story' || k === 'np_aman') && n6.dom === 0 && !n6.text, n6);

  // ===== 8 字級、名牌避讓 =====
  const FONTS = () => { const lc = document.querySelector('.lc3'), er = lc.getBoundingClientRect(), bad = []; let n = 0;
    const roots = [lc].concat(Array.from(document.querySelectorAll('.o3menu, .o3card, .e3s-menu')).filter((e) => !lc.contains(e)));
    roots.forEach((R) => { const w = document.createTreeWalker(R, NodeFilter.SHOW_TEXT); let t; while ((t = w.nextNode())) { if (!t.textContent.trim()) continue; const e = t.parentElement, cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) continue; const r = e.getBoundingClientRect(); if (!r.width || !r.height || r.right < er.left || r.left > er.right || r.bottom < er.top || r.top > er.bottom) continue; let a = e, hid = false; while (a && a !== document.body) { const s = getComputedStyle(a); if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity === 0) { hid = true; break; } a = a.parentElement; } if (hid) continue; n++; const fsz = parseFloat(cs.fontSize); if (fsz < 16) bad.push([t.textContent.trim().slice(0, 12), fsz, e.className || e.tagName]); } });
    return { n, bad }; };
  const fontsAll = [];
  const scan = async (label) => { const r = await ev(p, FONTS); fontsAll.push([label, r.n, r.bad]); return r; };
  await ev(p, () => window.SHL_LOCAL3D._move.cancel()); await tp(p, 39, 36); await p.waitForTimeout(600); await scan('鎮上白天');
  await ev(p, () => { window.SHL._debug.season(false); window.SHL._k.emit(); }); await p.waitForTimeout(600);   // 鎮上有名字的只剩老礦工（春天白天在下礦）：量 hover／右鍵選單時季節暫關
  const fig = await ev(p, () => { const e = Array.from(document.querySelectorAll('.lc3 .fig[data-a=street]')).find((q) => q._m3 && q._m3.visible && getComputedStyle(q).display !== 'none'); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
  if (fig) { await p.mouse.move(fig[0], fig[1]); await p.waitForTimeout(400); await scan('hover 街上的人（說明卡）'); await p.mouse.click(fig[0], fig[1], { button: 'right' }); await p.waitForTimeout(400); await scan('右鍵選單'); await shot(p, 'a8_town_menu'); await p.keyboard.press('Escape'); await ev(p, () => document.querySelectorAll('.o3menu').forEach((m) => m.remove())); }
  await ev(p, () => { window.SHL._debug.season(true); window.SHL._k.emit(); });
  await inShop(p); await scan('鐵鋪室內');
  const gid = await ev(p, () => { const S = window.SHL_LOCAL3D._shop; const g = S.goods().find((q) => q.shown); S.hover(g.id, true); return g.id; }); await p.waitForTimeout(400); await scan('貨品大圖'); await ev(p, () => window.SHL_LOCAL3D._shop.hover(null));
  const last = await ev(p, () => { const S = window.SHL_LOCAL3D._shop, ids = S.goods().filter((g) => g.shown).map((g) => g.id); return ids[ids.length - 1]; });
  await ev(p, (id) => window.SHL_LOCAL3D._shop.steal66(id), last); await until(p, () => !!document.querySelector('[data-testid=e3m-confirm]'), 6000); await p.waitForTimeout(300);
  await ev(p, () => window.SHL_LOCAL3D._hint.untangle()); await scan('偷：確認條');
  const l1 = await ev(p, () => { const lc = document.querySelector('.lc3'), er = lc.getBoundingClientRect(), R = (s) => Array.from(lc.querySelectorAll(s)).filter((e) => getComputedStyle(e).display !== 'none' && e.offsetWidth).map((e) => { const r = e.getBoundingClientRect(); return { t: e.textContent.trim().slice(0, 8), x: r.left - er.left, y: r.top - er.top, w: r.width, h: r.height }; });
    const tags = R('.bld > span, .fig[data-a=street] > span, [data-a=spot]:not(.e3fix)').filter((q) => q.x + q.w > 0 && q.x < 796 && q.y + q.h > 0 && q.y < 520), tg = R('.e3m-crimebox, .e3m-kt'), gap = (a, b) => Math.max(b.x - (a.x + a.w), a.x - (b.x + b.w), b.y - (a.y + a.h), a.y - (b.y + b.h));
    let worst = 99, pair = null; tags.forEach((a) => tg.forEach((b) => { const g = gap(a, b); if (g < worst) { worst = g; pair = [a.t, b.t]; } })); return { worst: Math.round(worst * 10) / 10, pair, top: Math.min(...tags.map((q) => q.y)), n: tags.length, tg: tg.length }; });
  await shot(p, 'a8_l1_confirm');
  check('8 L1：名牌與目標框（確認條的目標框、E 鍵目標）間距 ≥4 px；名牌上緣 ≥8', l1.tg >= 1 && l1.worst >= 4 - 0.5 && l1.top >= 8 - 0.5, l1);
  await ev(p, () => { const b = document.querySelector('[data-testid=e3m-no]'); if (b) b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); }); await p.waitForTimeout(200);
  // L3：鐵鋪室內，學徒（與掌櫃）的泡泡不蓋名牌
  const l3 = [];
  for (const at of [[65, 39], [73, 44], [69, 46]]) {
    await tp(p, at[0], at[1]); await p.waitForTimeout(1200); await ev(p, () => window.SHL_LOCAL3D._shop.sync()); await p.waitForTimeout(200);
    for (const who of ['apprentice', 'keeper']) for (const kind of ['p2', 'p3']) l3.push(await ev(p, ([who, kind, at]) => { const H = window.SHL_LOCAL3D._hint, m = window.SHL_LOCAL3D._shop.fig(who); H.say(kind, m, kind === 'p2' ? '喂！你手裡拿的是什麼？' : '鐵鋪的火一夜沒熄。', {}); const lc = document.querySelector('.lc3'), b = document.querySelector('[data-testid=e3h-bub-' + kind + ']');
      const out = { at, who, kind, shown: !!(b && b.style.display !== 'none'), hit: [] }; if (out.shown) { const x = b.getBoundingClientRect(); lc.querySelectorAll('.bld > span, .fig[data-a=street] > span, [data-a=spot]').forEach((e) => { if (getComputedStyle(e).display === 'none' || !e.offsetWidth) return; const y = e.getBoundingClientRect(); if (x.left < y.right && y.left < x.right && x.top < y.bottom && y.top < x.bottom) out.hit.push(e.textContent.trim().slice(0, 8)); }); }
      H.drop(kind); return out; }, [who, kind, at]));
    if (at[0] === 65) { await ev(p, () => { const H = window.SHL_LOCAL3D._hint; H.say('p2', window.SHL_LOCAL3D._shop.fig('apprentice'), '喂！你手裡拿的是什麼？', {}); }); await p.waitForTimeout(200); await shot(p, 'a8_l3_apprentice_bubble'); await ev(p, () => window.SHL_LOCAL3D._hint.drop('p2')); }
  }
  check('8 L3：鐵鋪室內三個站位，學徒／掌櫃的 P2、P3 泡泡都不蓋名牌（往上疊 +26 px 或翻側；擠不下就淡出）', l3.every((q) => q.hit.length === 0) && l3.some((q) => q.shown), l3.filter((q) => q.hit.length || !q.shown));
  // N2／N3：鎮上幾個站位
  const n23 = [];
  for (const at of [[39, 36], [69, 50], [66, 33], [10, 36], [72, 86]]) {
    await tp(p, at[0], at[1]); await p.waitForTimeout(1300);
    n23.push(await ev(p, (at) => { const H = window.SHL_LOCAL3D._hint; H.untangle(); const lc = document.querySelector('.lc3'), er = lc.getBoundingClientRect();
      const T = Array.from(lc.querySelectorAll('.bld > span, [data-a=spot], .fig[data-a=street] > span')).filter((e) => e.offsetWidth && getComputedStyle(e).display !== 'none').map((e) => e.getBoundingClientRect()).filter((r) => r.right > er.left && r.left < er.right && r.bottom > er.top && r.top < er.bottom);
      let worst = 99; for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) { const a = T[i], b = T[j]; worst = Math.min(worst, Math.max(a.left - b.right, b.left - a.right, a.top - b.bottom, b.top - a.bottom)); }
      const fx = lc.querySelector('[data-a=spot].e3fix'), figs = Array.from(lc.querySelectorAll('.fig[data-a=street]')).filter((e) => e._m3 && e._m3.visible && getComputedStyle(e).display !== 'none'); let n3 = 0;
      figs.forEach((e) => { H.hover(e); H.fixTag(); const a = fx.getBoundingClientRect(), b = e.getBoundingClientRect(); if (!fx.classList.contains('e3fade') && a.left < b.right + 4 && b.left < a.right + 4 && a.top < b.bottom + 4 && b.top < a.bottom + 4) n3++; }); H.hover(null);
      return { at, tags: T.length, worst: Math.round(worst * 10) / 10, n3hits: n3, figs: figs.length }; }, at));
  }
  check('8 N2：鎮上 5 個站位，畫面內名牌／地標牌兩兩間距 ≥4 px', n23.every((q) => q.worst >= 3.5), n23);
  check('8 N3：hover 每個街上的人時，紅色地名牌「灰窯鎮」不與人的框相疊（間距 ≥4 px，讓不開就淡出）', n23.every((q) => q.n3hits === 0), n23.map((q) => [q.at, q.figs, q.n3hits]));
  const fbad = fontsAll.filter((q) => q[2].length);
  check('8 N1：所有可見文字 ≥16 px（鎮上、hover 說明卡、右鍵選單、鐵鋪室內、貨品大圖、偷的確認條；共 ' + fontsAll.reduce((s, q) => s + q[1], 0) + ' 段文字）', fbad.length === 0 && fontsAll.length === 6 && fontsAll.every((q) => q[1] > 0), fbad.length ? fbad : fontsAll.map((q) => [q[0], q[1]]));
  if (SHOTS) fs.writeFileSync(path.join(OUT, 'fonts.txt'), 'redoA1 N1 字級掃描（tests/e2e-v2redoA1.js；1280×720、?art=3e、66×54；每段可見文字的 computed font-size，<16 列出）\n' + fontsAll.map((q) => q[0] + '：' + q[1] + ' 段' + (q[2].length ? '，<16：' + JSON.stringify(q[2]) : '，全部 ≥16')).join('\n') + '\n');
  await p.context().close();

  // ===== 7 鏡頭三檔（&zoom=k；預設不變） =====
  const z7 = [];
  for (const k of [1, 1.25, 1.5, 2]) {
    const q = await open(k === 1 ? '' : '&zoom=' + k); await tp(q, 39, 39); await q.waitForTimeout(1500);
    const r = await ev(q, () => { const L = window.SHL_LOCAL3D, X = L._x, W = X.cur().W, f = X.figRect(W, W.pc); return { ortho: W.A.cam.ortho, w: Math.round(f.w * 10) / 10, h: Math.round(f.h * 10) / 10, pcCell: L._move.pcCell() }; });
    z7.push(Object.assign({ k }, r)); if (SHOTS) await q.screenshot({ path: path.join(OUT, 'zoom_' + String(k).replace('.', '_') + '.png') });
    await q.context().close();
  }
  const z1 = z7[0];
  check('7：不帶 &zoom＝原本鏡頭（正交半高 8.8）', Math.abs(z1.ortho - 8.8) < 1e-9, z1);
  check('7：&zoom=1.25／1.5／2＝正交半高 ×k、立牌螢幕大小 ÷k（±1 px）', z7.slice(1).every((q) => Math.abs(q.ortho - 8.8 * q.k) < 1e-9 && Math.abs(q.h - z1.h / q.k) <= 1 && Math.abs(q.w - z1.w / q.k) <= 1), z7);
  notes.push('鏡頭三檔：' + JSON.stringify(z7));

  check('console 0 error', errs.length === 0, errs.slice(0, 5));
  if (SHOTS) fs.writeFileSync(path.join(OUT, 'measure.txt'), notes.join('\n') + '\n');
  await browser.close(); srv.close();
  const n = results.filter(Boolean).length; console.log('\n' + n + '/' + results.length + ' passed'); process.exit(n === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
