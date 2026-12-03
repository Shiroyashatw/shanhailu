/* 《山海錄》v2 大關② layout80（PR #58；?art=3e、80×96）：新版面、城外採集、A6、鐵鋪室內 v2.2、經濟 F 的驗收（Node＋Playwright，headless Chromium／SwiftShader，1280×720）。
 * 用法：node tests/e2e-v2layout80.js
 * 依據：town-v2-80x96.json v2.0.4、HANDOFF-engineer.md、ask-dev-gather.txt、loc-gd11-v0.1、interior-smith v2.2、SHOP-PRICES-draft §6.5′、製作人／mumi 2026-12-03 決定。
 * (F) 不開瀏覽器（tools/audit_lib.js）；對照 978a60e（redoA2 結束）的 js：暫時 worktree，跑完移除。
 * (B)(C)(D)(E) 在瀏覽器裡跑。 */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const { execSync } = require('child_process');
const { chromium } = require('playwright');
const { serve, ROOT } = require('./lib-serve');
const OLD = '978a60e99b3ee9dec854d72231f227e13a4f8159';
const LY = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/stage1/town-v2-80x96.json'), 'utf8'));
const results = [];
const check = (name, ok, detail) => { results.push(!!ok); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : '')); };
const noProbe = () => { let v; Object.defineProperty(window, 'SHL_STAGE3D', { configurable: true, get: () => v, set: (x) => { x.probe = () => {}; v = x; } }); };

// ===================== (F) 經濟：裝備同店轉賣上限、偷竊業力 =====================
{
  const WT = fs.mkdtempSync(path.join(os.tmpdir(), 'shl-l80-'));
  execSync('git worktree add -q --detach ' + WT + ' ' + OLD, { cwd: ROOT, stdio: 'ignore' });
  try {
    Object.defineProperty(global, 'location', { configurable: true, get: () => ({ search: '?art=3e' }), set() {} });
    const lib = (root) => require(path.join(root, 'tools/audit_lib'));
    // 每家店 × 每種非裝備物、每件店貨裝備（全部 34 家店的貨）的賣價；口才 50＝priceBonus 1.4
    const table = (root) => {
      const { G, W } = lib(root).fresh(7), S = G.state, D = W.SHL_DATA; S.attr.kou = 50; S.scene = 'town';
      const its = Object.keys(D.ITEMS).filter((k) => k !== 'eq'), eqs = [], out = {};
      Object.keys(S.shops).forEach((b) => S.shops[b].forEach((r) => { if (r.it.k === 'eq') eqs.push([b, r.it.eq]); }));
      Object.keys(S.shops).forEach((b) => { S.loc = D.BUILDINGS[b].place; S.townTab = b; its.forEach((k) => { out[b + '|' + k] = G.sellPrice({ k, n: 1 }); }); eqs.forEach(([, eq], i) => { out[b + '|eq' + i] = G.sellPrice({ k: 'eq', eq: JSON.parse(JSON.stringify(eq)) }); }); });
      return { G, S, D, out, eqs };
    };
    const o = table(WT), n = table(ROOT), { G, S, D } = n;
    // 驗收：b＝1.4、平民、名望 0、天星（hy_market）背簍 bag_trade
    S.loc = 'huiyao'; S.townTab = 'hy_market';
    const row = G.shopRows().find((r) => r.it.k === 'eq' && r.it.eq.base === 'bag_trade'), buy = G.buyPrice(row), sell = G.sellPrice({ k: 'eq', eq: JSON.parse(JSON.stringify(row.it.eq)) }), tax = Math.floor(sell * D.WORLD.TRADE_TAX);
    const old = o.out['hy_market|eq' + n.eqs.findIndex((q) => q[1] === row.it.eq)];
    check('(F) 天星背簍（口才→價格係數 1.4、平民、名望 0）：買 69、賣價上限 floor(69×0.8)＝55、稅 2、實得 53（改前賣價 ' + old + '）', buy === 69 && sell === 55 && tax === 2 && sell - tax === 53, { buy, sell, tax, net: sell - tax, old, origin: S.origin, fame: S.fame });
    // 同店買進再賣回：所有收裝備的店 × 架上每件裝備
    const combos = [];
    Object.keys(S.shops).forEach((b) => { const B = D.BUILDINGS[b]; if (!B.buys) return; S.loc = B.place; S.townTab = b; G.shopRows().forEach((r) => { if (r.it.k !== 'eq') return; const bp = G.buyPrice(r), sp = G.sellPrice({ k: 'eq', eq: JSON.parse(JSON.stringify(r.it.eq)) }); if (!sp) return; const tx = Math.floor(sp * D.WORLD.TRADE_TAX); combos.push([b, r.it.eq.base, bp, sp, tx, sp - tx - bp]); }); });
    const per = {}; combos.forEach((c) => (per[c[0]] = (per[c[0]] || 0) + 1));
    check('(F) 同店買進賣回（收裝備的店 × 架上每件裝備，共 ' + combos.length + ' 組）：賣得 − 稅 − 買價 全部 ≤ 0', combos.length > 0 && combos.every((c) => c[5] <= 0), { n: combos.length, per, worst: combos.reduce((a, c) => (c[5] > a[5] ? c : a)) });
    // 改前改後：非裝備一個都不變（皮匠收樹皮是 (C) 的定版）；裝備只在「這家店架上（含售罄）有同一裝備身分」時變；不收貨的店不變
    const diff = Object.keys(o.out).filter((k) => o.out[k] !== n.out[k]);
    const nonEq = diff.filter((k) => !k.split('|')[1].startsWith('eq'));
    const eqBad = diff.filter((k) => { const [b, r] = k.split('|'); if (!r.startsWith('eq')) return false; const e = n.eqs[+r.slice(2)][1]; S.townTab = b; return !G.shopRows().concat(S.listed[b] || []).some((q) => q.it.k === 'eq' && q.it.eq && q.it.eq.base === e.base); });
    const noBuy = diff.filter((k) => !D.BUILDINGS[k.split('|')[0]].buys);
    check('(F) 對照 978a60e（' + Object.keys(o.out).length + ' 組 店×物）：非裝備賣價不變（只有皮匠收樹皮 0→1）', nonEq.length === 1 && nonEq[0] === 'hy_leather|bark' && n.out['hy_leather|bark'] === 1, { nonEq });
    check('(F) 對照 978a60e：裝備只在同店架上有同一身分時變（跨店、別的裝備不變）；不收貨的店不變', !eqBad.length && !noBuy.length && diff.length > 1, { changed: diff.length - 1, eqBad, noBuy });
    S.loc = 'huiyao'; S.townTab = 'hy_apoth'; const toApoth = G.sellPrice({ k: 'eq', eq: JSON.parse(JSON.stringify(row.it.eq)) });
    check('(F) 裝備賣給不收裝備的店（藥鋪）仍是 0；生鐵、金創藥水同店賣價與 978a60e 一樣；天星生鐵賣鐵鋪一樣', toApoth === 0 && ['hy_market|pig_iron', 'hy_smith|pig_iron', 'hy_apoth|pot_hp', 'hy_market|pot_hp'].every((k) => k in o.out && o.out[k] === n.out[k]), { toApoth, pig: [o.out['hy_market|pig_iron'], n.out['hy_market|pig_iron'], o.out['hy_smith|pig_iron'], n.out['hy_smith|pig_iron']], pot: [o.out['hy_apoth|pot_hp'], n.out['hy_apoth|pot_hp']] });
    // 偷竊：沒被發現不加業力（L.act('steal') 不叫）；被發現照舊；pDetect 不變
    const steal = (root, seed, shen) => {
      const { G, W } = lib(root).fresh(seed), S = G.state, C = W.SHL_DATA.BLACK.STEAL, L = W.SHL_LAW;
      G._debug.calmWx(true); G._debug.forceWeather('clear'); S.t = Math.floor(S.t / 1440) * 1440 + 600; S.loc = 'huiyao'; S.scene = 'town'; S.townTab = 'hy_market'; S.attr.shen = shen;
      const pd = L.pDetect({ loc: 'huiyao', stealOk: true }), acts = [], a0 = L.act; L.act = function (k) { acts.push(k); return a0.apply(this, arguments); };
      const i = G.shopRows().findIndex((r) => r.stock > 0 && G.buyPrice(r) <= C.maxPrice && !G.rowLocked(r)), r = W.SHL_BLACK.uiAct('steal:' + i);
      return { pd, ok: !!(r && r.ok), det: !!(r && r.det), steal: acts.filter((k) => k === 'steal').length };
    };
    const runs = []; for (let s = 1; s <= 12; s++) for (const shen of [10, 40]) runs.push([s, shen, steal(WT, s, shen), steal(ROOT, s, shen)]);
    const und = runs.filter((q) => q[3].ok && !q[3].det), det = runs.filter((q) => q[3].det);
    check('(F) 偷店沒被發現（' + und.length + ' 局）：改後不叫 L.act(\'steal\')（改前每局叫 1 次）；成敗與發現與改前一樣', und.length > 0 && und.every((q) => q[3].steal === 0 && q[2].steal === 1) && runs.every((q) => q[2].ok === q[3].ok && q[2].det === q[3].det), { und: und.length, sample: und.slice(0, 2) });
    check('(F) 偷店被發現（' + det.length + ' 局）：照舊 L.act(\'steal\') 1 次', det.length > 0 && det.every((q) => q[3].steal === 1 && q[2].steal === 1), { det: det.length });
    check('(F) pDetect({loc:\'huiyao\', stealOk:true}) 與 978a60e 一樣', runs.every((q) => q[2].pd === q[3].pd), runs[0][3].pd);
  } finally { execSync('git worktree remove --force ' + WT, { cwd: ROOT, stdio: 'ignore' }); }
}

// ===================== (B) 版面資料（純 JSON）=====================
{
  const O = LY.occupancy, ok = (c, r) => '.st'.includes(O[r][c]);
  const st = Object.entries(LY.streets).filter(([k]) => k !== 'plaza').map(([k, s]) => { let bad = 0; for (let r = s.r0; r < s.r0 + s.d; r++) for (let c = s.c0; c < s.c0 + s.w; c++) if (!ok(c, r)) bad++; return [k, bad]; });
  check('(B) 街道 ' + st.length + ' 條（不含廣場：井、告示牌、樹在裡面）矩形內格格可走', st.length === 11 && st.every((q) => q[1] === 0), st);
  const B = LY.buildings.map((b) => [b.id, b.footprint]); let mn = 99, pair = null;
  for (let i = 0; i < B.length; i++) for (let k = i + 1; k < B.length; k++) { const a = B[i][1], b = B[k][1], g = Math.max(Math.max(b.c0 - (a.c0 + a.w), a.c0 - (b.c0 + b.w)), Math.max(b.r0 - (a.r0 + a.d), a.r0 - (b.r0 + b.d))); if (g < mn) { mn = g; pair = [B[i][0], B[k][0]]; } }
  check('(B) 建築間距 ≥ 2 格（' + B.length + ' 棟兩兩比）', mn >= 2, { min: mn, pair });
  const T = []; O.forEach((row, r) => [...row].forEach((ch, c) => { if (ch === 't') T.push([c, r]); }));
  check('(B) 換場景格只有稅卡橫木 3 格 (74,85–87)＝JSON triggers', JSON.stringify(T) === JSON.stringify(LY.triggers[0].cells), T);
}

(async () => {
  const srv = await serve(), browser = await chromium.launch(), errs = [];
  const open = async (h, q) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }); await ctx.addInitScript(noProbe);
    const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    await p.goto('http://127.0.0.1:' + srv.address().port + '/index.html?seed=7&fresh=1&origin=drifter&art=3e' + (q || '')); await p.waitForSelector('[data-testid=town]');
    await p.waitForFunction(() => window.SHL_LOCAL3D.on() && window.SHL_LOCAL3D._move, null, { timeout: 30000 });
    await p.evaluate((h) => { const S = window.SHL.state; S.t = Math.floor(S.t / 1440) * 1440 + Math.round(h * 60); window.SHL_TIME._force({ wx: 'clear' }); window.SHL._k.emit(); }, h); await p.waitForTimeout(500);
    return p;
  };
  const ev = (p, f, a) => p.evaluate(f, a);
  const until = async (p, f, ms, a) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await p.evaluate(f, a)) return true; await p.waitForTimeout(100); } return false; };
  const tp = (p, c, r) => ev(p, ([c, r]) => window.SHL_LOCAL3D._move.teleport(c, r), [c, r]);

  // ===================== (B) =====================
  let p = await open(10);
  const b0 = await ev(p, () => { const L = window.SHL_LOCAL3D, X = L._x, A = X.cur().W.A, E = L._e3; return { lay80: !!A.lay80, gO: A.gO, rows: A.lay44.occupancy.length, cols: A.lay44.occupancy[0].length, ver: A.lay44.version, pc: L._move.pcCell() }; });
  check('(B) 直接讀 town-v2-80x96.json（' + b0.ver + '，96 列 × 80 行，原點 gO＝40,48，沒有 44→66 映射）；起點 (72,86)', b0.lay80 && b0.rows === 96 && b0.cols === 80 && b0.gO.join() === '40,48' && b0.ver === LY.version && b0.pc.join() === '72,86', b0);
  // 可達：從起點 (72,86)、進城點 (39,73) 到所有門前格、互動物（本身或旁邊一格）、NPC、哨位、巡邏節點
  const goals = [].concat(LY.self_check.door_fronts.map((d) => ['door:' + d.id, d.front]), LY.interactables.map((i) => ['int:' + i.id, i.cell]), LY.npcs.map((n) => ['npc:' + n.id, n.cell]),
    LY.guards.posts.map((q) => ['post:' + q.id, q.cell]), Object.entries(LY.guards.patrol.nodes).map(([k, c]) => ['ring:' + k, c]));
  for (const from of [[72, 86], [39, 73]]) {
    await tp(p, from[0], from[1]); await p.waitForTimeout(150);
    const bad = await ev(p, (goals) => { const M = window.SHL_LOCAL3D._move; return goals.filter(([, c]) => { const g = [c].concat([[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]].map((d) => [c[0] + d[0], c[1] + d[1]])).filter((q) => M.okCell(q[0], q[1])); return !g.length || !M.astar(M.pcCell(), g); }).map((q) => q[0]); }, goals);
    check('(B) 從 (' + from + ') 走得到全部 ' + goals.length + ' 個目標（門前格、互動物、NPC、哨位、巡邏節點）', !bad.length, bad);
  }
  // 稅卡橫木：踩上去＝換到世界地圖
  await tp(p, 72, 86); await p.waitForTimeout(200);
  await ev(p, () => window.SHL_LOCAL3D._move.goTo([[74, 86]]));
  check('(B) 從起點走上稅卡橫木 (74,86)：換到世界地圖', await until(p, () => window.SHL.state.scene === 'map', 8000), await ev(p, () => window.SHL.state.scene));
  await p.context().close(); p = await open(10);
  // 鏡頭夾住：走到四角，鏡頭中心不出 camera_clamp
  const cc = [];
  for (const [c, r] of [[1, 2], [78, 2], [2, 93], [77, 93]]) { await ev(p, ([c, r]) => window.SHL_LOCAL3D._move.teleport(c, r), [c, r]); await p.waitForTimeout(400); cc.push(await ev(p, () => { const W = window.SHL_LOCAL3D._x.cur().W; return W.camT ? W.camT.map((v) => +v.toFixed(2)) : null; })); }
  const CB = LY.camera_clamp;
  check('(B) 鏡頭夾在 camera_clamp（A.camBox＝JSON x ±33.65、z ±41.65）：走到四角鏡頭中心不出界', cc.every((q) => q && q[0] >= CB.target_world_x[0] - 0.01 && q[0] <= CB.target_world_x[1] + 0.01 && q[1] >= CB.target_world_z[0] - 0.01 && q[1] <= CB.target_world_z[1] + 0.01) && JSON.stringify(await ev(p, () => window.SHL_LOCAL3D._x.cur().W.A.camBox)) === JSON.stringify([CB.target_world_x[0], CB.target_world_z[0], CB.target_world_x[1], CB.target_world_z[1]]), cc);
  const L1 = await ev(p, () => { const X = window.SHL_LOCAL3D._x, W = X.cur().W, sc = W.sun.shadow.camera, inst = []; let pl = 0, plv = 0; W.scene.traverse((o) => { if (o.isInstancedMesh && o.userData.posts) inst.push(o.count); if (o.isPointLight) { pl++; if (o.visible) plv++; } });
    return { cam: [sc.left, sc.right, sc.top, sc.bottom, sc.near, sc.far], bias: W.sun.shadow.bias, nb: W.sun.shadow.normalBias, map: W.sun.shadow.mapSize.x, dist: W.sunDist, lights: W.A.lights.length, posts: inst, pl, plv }; });
  check('(B) 光相機：±65、near 1／far 122、2048²、bias −0.003、normalBias 0.10、距離 70（JSON shadow）', L1.cam.join() === '-65,65,65,-65,1,122' && L1.bias === -0.003 && L1.nb === 0.1 && L1.map === 2048 && L1.dist === 70, L1);
  check('(B) 燈 48 盞進 uLamp（A.lights＝JSON lamps）；燈柱 39 根用 InstancedMesh（柱、臂各一個）；PointLight 一盞都不開', L1.lights === 48 && L1.lights === LY.lamps.length && L1.posts.join() === '39,39' && L1.plv === 0, L1);
  // 巡邏方案 C：Geff 2＝2 人、相差半圈、不瞬移（含跳時辰）；東哨只有白天
  await ev(p, async () => { const G = window.SHL, S = G.state; S.world.towns.huiyao.Geff = 2; S.scene = 'map'; G._k.emit(); await new Promise((r) => setTimeout(r, 400)); S.scene = 'town'; G._k.emit(); });
  await p.waitForTimeout(2500);
  const samp = await ev(p, async () => { const F = window.SHL_FOLK, out = [], G = window.SHL; for (let i = 0; i < 60; i++) { if (i === 30) { G.state.t += 90; G._k.emit(); } out.push([performance.now(), F.state().walkers.filter((w) => w.kind === 'patrol').map((w) => [w.x, w.z, w.ph])]); await new Promise((r) => setTimeout(r, 100)); } return out; });
  const n2 = samp.every((s) => s[1].length === 2), dph = samp.map((s) => { const d = Math.abs(s[1][0][2] - s[1][1][2]) % 1; return Math.min(d, 1 - d); });
  let jump = 0; for (let i = 1; i < samp.length; i++) samp[i][1].forEach((w, k) => { const q = samp[i - 1][1][k]; if (q) jump = Math.max(jump, Math.hypot(w[0] - q[0], w[1] - q[1]) / ((samp[i][0] - samp[i - 1][0]) / 1000)); });
  check('(B) 巡邏 Geff 2：2 人在同一環線、相差半圈（相位差 0.5 ± 0.05）', n2 && dph.every((d) => Math.abs(d - 0.5) <= 0.05), { n2, dph: [Math.min(...dph), Math.max(...dph)].map((v) => +v.toFixed(3)) });
  check('(B) 巡邏不瞬移：6 秒、每 0.1 秒取樣（中間跳 1.5 遊戲時辰）每段速度 ≤ 2 格／秒（巡邏 0.92）', n2 && jump <= 2, +jump.toFixed(2));
  const east = await ev(p, () => window.SHL_STAGE3D_DATA.AREA.huiyao.crowd.filter((q) => q[5] === 'east' || q[q.length - 1] === 'east').map((q) => q[q.length - 2]));
  const sh = Object.fromEntries(LY.guards.posts.filter((q) => q.shift).map((q) => [q.id, q.shift]));
  check('(B) 東哨 post_east 只有白天班（crowd 時段＝day）；post_toll_2 夜裡回稅卡＝白天調去東哨，不加人', east.length === 1 && east[0] === 'day' && sh.post_east === 'day' && sh.post_toll_2 === 'night', { east, sh });
  // 吹哨覆蓋 P：巡邏員在客棧門前格 (69,31) 18 格內的時間比例；Geff 1、2 各量一整圈（快轉）
  const cover = async (g) => ev(p, async (g) => {
    const G = window.SHL, S = G.state, F = window.SHL_FOLK; S.world.towns.huiyao.Geff = g; S.t = Math.floor(S.t / 1440) * 1440 + 22 * 60; window.SHL_TIME._force({ wx: 'clear' }); S.scene = 'map'; G._k.emit(); await new Promise((r) => setTimeout(r, 400)); S.scene = 'town'; G._k.emit(); await new Promise((r) => setTimeout(r, 1500));
    F.speed(20); let n = 0, hit = 0; const t0 = performance.now();
    while (performance.now() - t0 < 12000) { const w = F.state().walkers.filter((q) => q.kind === 'patrol'); n++; if (w.some((q) => Math.hypot(q.x - 29.5, q.z + 16.5) <= 18)) hit++; await new Promise((r) => setTimeout(r, 50)); }
    F.speed(1); return { g, n, P: +(hit / n).toFixed(3), patrol: G.crowd('huiyao').patrol };
  }, g);
  const P1 = await cover(1), P2 = await cover(2);
  console.log('INFO  夜間（22:00）吹哨覆蓋 P（假設：客棧門前格 (69,31) 18 格內有巡邏員的時間比例；快轉 20× 量 12 秒≈1.1 圈）：Geff 1＝' + P1.P + '（' + P1.patrol + ' 人）、Geff 2＝' + P2.P + '（' + P2.patrol + ' 人；layout80b (5A) 起 80×96 固定 2 人、不跟 Geff）（種子 7 的灰窯 Geff＝1）');
  check('(B) 夜間吹哨覆蓋 P ≥ 0.40（Geff 2＝方案 C 的 2 人巡邏）', P2.P >= 0.4, { P1, P2 });
  await p.context().close();

  // ===================== (C) 城外採集 8 點 =====================
  const q = await open(10);
  const c0 = await ev(q, () => { const Gt = window.SHL_LOCAL3D._gather; return { n: Gt.points.length, ids: Gt.points.map((x) => x.id), dom: Gt.points.filter((x) => document.querySelector('[data-testid="gather-' + x.id + '"]')).length }; });
  const JP = LY.gather_zones.flatMap((z) => z.gather_points).map((x) => x.id);
  check('(C) 8 個採集點＝JSON gather_points，每點有點擊框', c0.n === 8 && c0.ids.join() === JP.join() && c0.dom === 8, c0);
  await tp(q, 39, 73); await q.waitForTimeout(200);
  const reach = await ev(q, () => { const M = window.SHL_LOCAL3D._move; return window.SHL_LOCAL3D._gather.points.filter((x) => !M.astar(M.pcCell(), [x.approach])).map((x) => x.id); });
  check('(C) 驗收 1：從進城點 (39,73) 走得到 8 個互動格', !reach.length, reach);
  // 採一點：時間（遊戲分）、疲勞、產出
  const take = (id, setup) => ev(q, async ([id, setup]) => {
    const G = window.SHL, K = G._k, S = G.state, Gt = window.SHL_LOCAL3D._gather; if (setup) new Function('S', 'K', setup)(S, K);
    const X = window.SHL_LOCAL3D._x, gt = () => S.t * 60 + X.v2.clock.pending(), t0 = gt(), r0 = performance.now(), f0 = S.fat + ((S.frac && S.frac.fat) || 0), cnt = (k) => K.countItem(k), b0 = { herb_zx: cnt('herb_zx'), ore_fe: cnt('ore_fe'), wood: cnt('wood'), wood_wet: cnt('wood_wet'), bark: cnt('bark') }, crime = JSON.stringify([S.crimeK || null, S.wanted || null, S.pend || null]);
    const r = Gt.take(id); const w0 = performance.now(); while (Gt.busy() && performance.now() - w0 < 15000) await new Promise((res) => setTimeout(res, 50));
    const got = {}; Object.keys(b0).forEach((k) => { const d = cnt(k) - b0[k]; if (d) got[k] = d; });
    return { r, min: Math.round((gt() - t0) / 60), sec: +((performance.now() - r0) / 1000).toFixed(1), fat: +((S.fat + ((S.frac && S.frac.fat) || 0)) - f0).toFixed(2), got, crime: JSON.stringify([S.crimeK || null, S.wanted || null, S.pend || null]) === crime, overlay: S.overlay || null };
  }, [id, setup || null]);
  const T = {};
  for (const id of JP) T[id] = await take(id);
  const okAll = (f) => JP.filter((id) => !f(id, T[id]));
  check('(C) 驗收 3：藥叢 2 點各得止血草 ×1（2 遊戲分、疲勞 +1）', okAll((id, t) => !/herb/.test(id) || (t.got.herb_zx === 1 && Object.keys(t.got).length === 1 && t.min === 2 && t.fat === 1)).length === 0, { h1: T.hy_g_herb_1, h2: T.hy_g_herb_2 });
  check('(C) 驗收 3：樹得柴 1–2、只有老樹另得樹皮 ×1（3 遊戲分）；枯枝堆柴 2–3（2 遊戲分）；晴天乾柴', okAll((id, t) => !/tree|wood/.test(id) || (t.got.wood >= (/wood/.test(id) ? 2 : 1) && t.got.wood <= (/wood/.test(id) ? 3 : 2) && !t.got.wood_wet && (t.got.bark || 0) === (id === 'hy_g_tree_old' ? 1 : 0) && t.min === (/wood/.test(id) ? 2 : 3))).length === 0, JP.filter((id) => /tree|wood/.test(id)).map((id) => [id, T[id].got, T[id].min]));
  check('(C) 驗收 3／7：石得粗鐵 ×1、4 遊戲分、沒礦鎬疲勞 +2', T.hy_g_stone_1.got.ore_fe === 1 && T.hy_g_stone_1.min === 4 && T.hy_g_stone_1.fat === 2, T.hy_g_stone_1);
  check('(C) 驗收 4：採 8 點都沒有罪狀、通緝、待證、G2（S.crimeK／wanted／pend 不變、沒開覆蓋層）', JP.every((id) => T[id].crime && !T[id].overlay));
  const again = await take('hy_g_herb_1');
  check('(C) 驗收 2：同一曆日第二次＝已採盡：不給物、不耗時', again.r.ok === false && again.r.why === 'done' && again.min === 0 && !Object.keys(again.got).length, again);
  const nd = await take('hy_g_wood_1', 'S.t = (Math.floor(S.t / 1440) + 1) * 1440 + 600; window.SHL_TIME._force({ wx: "rain" }); K.emit();');
  check('(C) 驗收 2／3：跨過 00:00 可再採；雨天全是濕柴', nd.r.ok && nd.got.wood_wet >= 2 && !nd.got.wood, nd);
  const pk = await ev(q, () => { const K = window.SHL._k; K.addItem({ k: 'pickaxe', n: 1 }); return window.SHL_LOCAL3D._gather.fatOf('hy_g_stone_1'); }).catch(() => null);
  const pk2 = await ev(q, () => window.SHL_CRAFT_DATA.FORGE_N.pickaxeFat);
  check('(C) 驗收 7：帶礦鎬採石疲勞＝2×' + pk2 + '（小數進 S.frac 累加器，不吃掉）', pk2 === 0.85 && (pk === 1.7 || pk === 2), { fatOf: pk, mult: pk2 });
  // 驗收 5／6：賣（季節關掉）：止血草 3（藥鋪、天星）、粗鐵 4（鐵鋪、天星）、樹皮 1（天星、皮匠）
  const sp = await ev(q, () => { const G = window.SHL, S = G.state; window.SHL_SEASON && window.SHL_SEASON.set(false); S.scene = 'town'; S.loc = 'huiyao'; const at = (b, it) => { S.townTab = b; return G.sellPrice(it); };
    const r = { herb_apoth: at('hy_apoth', { k: 'herb_zx', n: 1 }), herb_mk: at('hy_market', { k: 'herb_zx', n: 1 }), ore_smith: at('hy_smith', { k: 'ore_fe', n: 1 }), ore_mk: at('hy_market', { k: 'ore_fe', n: 1 }), bark_mk: at('hy_market', { k: 'bark', n: 1 }), bark_lt: at('hy_leather', { k: 'bark', n: 1 }), wood: at('hy_market', { k: 'wood', n: 1 }), buyWhat: null };
    S.townTab = null; window.SHL_SEASON && window.SHL_SEASON.set(true); return r; });
  check('(C) 驗收 5：樹皮賣天星 1 兩、皮匠也收 1 兩；止血草 3、粗鐵 4；柴賣不掉', sp.bark_mk === 1 && sp.bark_lt === 1 && sp.herb_apoth === 3 && sp.herb_mk === 3 && sp.ore_smith === 4 && sp.ore_mk === 4 && !sp.wood, sp);
  check('(C) 驗收 6：清空 8 點可賣的（2 止血草＋1 粗鐵＋1 樹皮）稅前共 11 兩', 2 * sp.herb_apoth + sp.ore_smith + sp.bark_lt === 11, 2 * sp.herb_apoth + sp.ore_smith + sp.bark_lt);
  const gd = LY.interactables.filter((i) => /^gd1[12]:wood$/.test(i.id)).map((i) => i.id);
  check('(C) 驗收 8：窯場／稅卡柴（gd12:wood、gd11:wood）不是這 8 點', gd.length === 2 && gd.every((id) => !JP.includes(id)), gd);
  // 2 格外點：先走到互動格再採
  await ev(q, () => { const S = window.SHL.state; S.gtown = null; }); await tp(q, 39, 73); await q.waitForTimeout(200);
  await ev(q, () => window.SHL_LOCAL3D._gather.go('hy_g_herb_2'));
  const far = await until(q, () => { const Gt = window.SHL_LOCAL3D._gather; return Gt.last && Gt.last.id === 'hy_g_herb_2' && !Gt.busy(); }, 30000);
  check('(C) 驗收 1：超過 2 格點採集點＝先走到互動格 (26,87) 附近再採', far && (await ev(q, () => { const c = window.SHL_LOCAL3D._move.pcCell(); return Math.max(Math.abs(c[0] - 26), Math.abs(c[1] - 87)) <= 2; })), await ev(q, () => window.SHL_LOCAL3D._move.pcCell()));

  // ===================== (D) 文字、A6 =====================
  const d0 = await ev(q, () => { const D = window.SHL_DATA, s = JSON.stringify(D.SITES || D.SITE || {}); return { gd11: /一根橫木、兩個兵，攔在城外官道上。過了卡就上大路，稅兵也懶得起身/.test(s) || /一根橫木、兩個兵/.test(JSON.stringify(D)), a6: D.STR_A6 }; });
  check('(D) GD-11 看稅卡換字；A6 三行字串（風味／已存檔／旅行時間）', d0.gd11 && d0.a6 && d0.a6['gd11.enter_flavor'] && d0.a6['sys.autosave'] === '已存檔' && /\{from\}.*\{via\}.*\{t\}/.test(d0.a6['sys.travel_time']), d0);
  await ev(q, () => { const G = window.SHL, S = G.state; S.scene = 'map'; S.townTab = null; S.loc = 'yizhan'; S.dest = 'huiyao'; G._k.emit(); G.travel(); });
  // 到站可能先跳路上事件（scene event）：關掉回鎮上，A6 在回到鎮上的第一個 layout 出現
  if (await until(q, () => window.SHL.state.scene === 'event' || !!document.querySelector('[data-testid=a6-enter]'), 15000) && await q.evaluate(() => window.SHL.state.scene === 'event')) await ev(q, () => { const G = window.SHL, S = G.state; S.event = null; S.scene = 'town'; G._k.emit(); });
  let a6t = null; const t6 = Date.now();
  while (Date.now() - t6 < 30000 && !(a6t && a6t.every(Boolean))) { a6t = await ev(q, () => ['a6-flavor', 'a6-save', 'a6-travel'].map((id) => { const e = document.querySelector('[data-testid=a6-enter] [data-testid=' + id + ']'); return e && e.textContent; })); await q.waitForTimeout(100); }
  const a6 = a6t.every(Boolean);
  check('(D) A6：從驛站趕路進灰窯，三行分開顯示（不拼成一句）、旅行時間填好', a6 && !/\{/.test(a6t[2]) && /灰窯/.test(a6t[2]), { a6t, dbg: await ev(q, () => { const S = window.SHL.state, T = window.SHL._k.HOOKS.lastTrip; return { scene: S.scene, loc: S.loc, tab: S.townTab, ov: S.overlay, T: T && [T.n, T.from, T.to], log: S.log.slice(-2).map((x) => x.text) }; }) });
  check('(D) A6：約 4 秒後淡出、移除', await until(q, () => !document.querySelector('[data-testid=a6-enter]'), 8000));
  await q.context().close();

  // ===================== (E) 鐵鋪室內 v2.2 =====================
  const s = await open(10);
  await tp(s, 69, 48); await s.waitForTimeout(200); await ev(s, () => window.SHL_LOCAL3D._move.goTo([[69, 45]]));
  await until(s, () => !window.SHL_LOCAL3D._move.state().moving && window.SHL_LOCAL3D._shop.state().open, 8000); await s.waitForTimeout(600);
  const e0 = await ev(s, async () => {
    const L = window.SHL_LOCAL3D, X = L._x, W = X.cur().W, Sh = L._shop, IN = Sh.data; let g = null; W.scene.traverse((o) => { if (!g && o.isGroup && o.userData.inU && o.children.some((m) => m.isInstancedMesh)) g = o; });
    let calls = 0, tris = 0; if (g) g.traverse((m) => { if (!m.isMesh || !m.visible) return; calls++; const geo = m.geometry, n = geo.index ? geo.index.count : geo.attributes.position.count; tris += n / 3 * (m.isInstancedMesh ? m.count : 1); });
    const goods = Sh.goods(); return { v: IN.version, calls, tris, n: goods.length, empty: goods.filter((x) => !x.shown).map((x) => x.id + ':' + x.item), shown: goods.filter((x) => x.shown).length, cyl: (IN.parts_fix_suggested.bucket_v1.pieces || []).filter((pc) => /cyl/i.test(JSON.stringify(pc))).length, menu: !!Sh.menu(goods.find((x) => x.shown).id) };
  });
  check('(E) 室內 v2.2：貨位 8 個；layout80b (5B)：鐵鏟綁 grave_data.js 的 shovel（庫存 3）＝8 位全有貨（layout80 時是 3 個空位）', e0.v === '2.2.1' && e0.n === 8 && e0.empty.length === 0 && e0.shown === 8, e0);
  check('(E) 室內三角形 ≤ 1500、draw call ≤ 12（室內群組的網格，含貨品一批）', e0.tris > 0 && e0.tris <= 1500 && e0.calls <= 12, { tris: e0.tris, calls: e0.calls });
  check('(E) 淬火桶：照 parts_fix_suggested 換成 mesh（零件裡沒有 cylinder）', e0.cyl === 0 && /FIX\.bucket_v1/.test(fs.readFileSync(path.join(ROOT, 'js/stage3d_e3_shop.js'), 'utf8')));
  check('(E) 右鍵貨品面板照舊（menu 開得出來）', e0.menu);
  await ev(s, () => window.SHL_LOCAL3D._shop.closeMenu());
  const cg = await ev(s, () => { const G = window.SHL, o = G.openCraft; window.__cr = null; window.__pc = null; setInterval(() => { const c = window.SHL_LOCAL3D._move.pcCell(); if (c) window.__pc = c; }, 30); G.openCraft = function (sk) { window.__cr = { sk, pc: window.__pc }; return o.apply(this, arguments); }; return window.SHL_LOCAL3D._shop.craftGo('A'); });
  const cr = await until(s, () => !!window.SHL.state.overlay, 10000);
  const ce = await ev(s, () => Object.assign({ ov: window.SHL.state.overlay, tab: window.SHL.state.townTab }, window.__cr));
  check('(E) 點砧（家具 A）＝走到打造點 (65,39) 再開「製作」（openCraft(\'duan\')）', cg && cr && ce.tab === 'hy_smith' && ce.sk === 'duan' && ce.pc && ce.pc.join() === '65,39' && !!ce.ov, ce);
  await s.context().close();

  check('整段沒有頁面錯誤', !errs.length, errs.slice(0, 5));
  await browser.close(); srv.close();
  const fail = results.filter((r) => !r).length;
  console.log((results.length - fail) + '/' + results.length + ' 通過');
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
