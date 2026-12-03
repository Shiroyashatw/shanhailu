/* 《山海錄》v2 大關② layout80b（PR #58；?art=3e、80×96）驗收：鐵鋪 v2.2 視線／偷竊 C-1…C-7、鐵鏟貨位、經濟修正、出口收斂（Node＋Playwright，headless Chromium／SwiftShader，1280×720）。
 * 用法：node tests/e2e-v2layout80b.js　（SHL_EVID=1 另把鐵鋪被發現機率表、套利列舉寫進 docs/evidence/v2-layout80b/）
 * 依據：ask-producer-smith-v22-code.txt（C-1…C-7）、SMITH-SIGHT-METHOD.md §3A、ALIGN-v2 §13.2／§17.7、mumi 13:40 經濟決定、製作人／數值 15:0x 補充 A–D。 */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const { execSync } = require('child_process');
const { chromium } = require('playwright');
const { serve, ROOT } = require('./lib-serve');
const PRE = '97fc83c898fe2bed118356c1f5ff2dfd159a80f0', OLD = '978a60e99b3ee9dec854d72231f227e13a4f8159';
const EV = path.join(ROOT, 'docs/evidence/v2-layout80b'), EVID = !!process.env.SHL_EVID;
if (EVID) fs.mkdirSync(EV, { recursive: true });
const results = [];
const check = (name, ok, detail) => { results.push(!!ok); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : '')); };
const noProbe = () => { let v; Object.defineProperty(window, 'SHL_STAGE3D', { configurable: true, get: () => v, set: (x) => { x.probe = () => {}; v = x; } }); };

// SMITH-SIGHT-METHOD §3A.3 手算表（白天；神偷／高手／中等／熟手／新手，%）
const HAND = { '6,1': [15.3, 22.3, 40.2, 52.2, 70.6], '7,1': [15.9, 22.8, 40.6, 52.5, 72.1], '8,1': [16.5, 23.3, 41.0, 52.8, 73.4], '9,1': [15.0, 22.0, 40.0, 52.0, 70.0], '10,1': [15.0, 22.0, 40.0, 52.0, 70.0],
  '1,2': [16.7, 23.6, 41.2, 53.5, 74.0], '1,3': [16.9, 23.8, 41.4, 53.1, 74.5], '1,4': [15.4, 22.4, 40.3, 52.2, 70.9], '1,5': [15.3, 22.2, 40.2, 52.1, 70.6], '10,5': [17.2, 24.0, 41.6, 53.2, 75.2], '10,6': [16.8, 23.7, 41.3, 53.0, 74.3], '11,7': [15.0, 22.0, 40.0, 52.0, 70.0] };
const TIERS = ['神偷', '高手', '中等', '熟手', '新手'];

// ===================== (2) 經濟（不開瀏覽器；tools/audit_lib.js＋地方好感）=====================
{
  process.env.AUDIT_FAVOR = '1';
  const WT = { pre: fs.mkdtempSync(path.join(os.tmpdir(), 'shl-l80b-')), old: fs.mkdtempSync(path.join(os.tmpdir(), 'shl-l80b-')) };
  execSync('git worktree add -q --detach ' + WT.pre + ' ' + PRE, { cwd: ROOT, stdio: 'ignore' }); execSync('git worktree add -q --detach ' + WT.old + ' ' + OLD, { cwd: ROOT, stdio: 'ignore' });
  try {
    Object.defineProperty(global, 'location', { configurable: true, get: () => ({ search: '?art=3e' }), set() {} });
    const lib = (root) => require(path.join(root, 'tools/audit_lib'));
    // (a) 背簍：b 1.4、平民、名望 0、天星
    { const { G, W } = lib(ROOT).fresh(7), S = G.state, D = W.SHL_DATA; S.attr.kou = 50; S.scene = 'town'; S.loc = 'huiyao'; S.townTab = 'hy_market';
      const row = G.shopRows().find((r) => r.it.k === 'eq' && r.it.eq.base === 'bag_trade'), buy = G.buyPrice(row), eq = JSON.parse(JSON.stringify(row.it.eq)), sell = G.sellPrice({ k: 'eq', eq }), tax = Math.floor(sell * D.WORLD.TRADE_TAX);
      // 玩家自帶的同款同品級（不同編號、沒在這家買過）也受限
      const mine = Object.assign(JSON.parse(JSON.stringify(eq)), { uid: 987654 }), sellMine = G.sellPrice({ k: 'eq', eq: mine });
      check('(2a) 天星背簍（係數 1.4、平民、名望 0）：買 69、封頂 floor(69×0.8)＝55、稅 2、實得 53；玩家自帶同款同品級（另一個編號）也封頂 55', buy === 69 && sell === 55 && tax === 2 && sell - tax === 53 && sellMine === 55, { buy, sell, tax, net: sell - tax, sellMine }); }
    // (b) 偷竊：種子 1–12 × 身法 10／40；成敗、發現與改前（97fc83c、978a60e）一樣；沒被發現：善惡、好感不變、law.deed(steal, seen:false) 照發；被發現照扣
    const steal = (root, seed, shen) => {
      const { G, W } = lib(root).fresh(seed), S = G.state, C = W.SHL_DATA.BLACK.STEAL, L = W.SHL_LAW, TM = W.SHL_TIME, F = W.SHL_FAVOR;
      G._debug.calmWx(true); G._debug.forceWeather('clear'); S.t = Math.floor(S.t / 1440) * 1440 + 600; S.loc = 'huiyao'; S.scene = 'town'; S.townTab = 'hy_market'; S.attr.shen = shen;
      const deeds = [], acts = [], a0 = L.act; L.act = function (k) { acts.push(k); return a0.apply(this, arguments); }; TM.on('law.deed', (e) => { if (e.id === 'steal') deeds.push(!!e.seen); });
      const fv = () => JSON.stringify((S.favor && S.favor.v) || {}), k0 = S.karma.k, f0 = fv();
      const i = G.shopRows().findIndex((r) => r.stock > 0 && G.buyPrice(r) <= C.maxPrice && !G.rowLocked(r)), r = W.SHL_BLACK.uiAct('steal:' + i);
      return { ok: !!(r && r.ok), det: !!(r && r.det), act: acts.filter((k) => k === 'steal').length, deeds, dk: +(S.karma.k - k0).toFixed(2), fav: fv() !== f0, F: !!F };
    };
    const runs = []; for (let sd = 1; sd <= 12; sd++) for (const shen of [10, 40]) runs.push({ sd, shen, now: steal(ROOT, sd, shen), pre: steal(WT.pre, sd, shen), old: steal(WT.old, sd, shen) });
    const und = runs.filter((q) => q.now.ok && !q.now.det), det = runs.filter((q) => q.now.det);
    check('(2b) 種子 1–12 × 身法 10／40（24 局）：成敗、發現與 97fc83c、978a60e 一樣', runs.every((q) => q.now.ok === q.pre.ok && q.now.det === q.pre.det && q.now.ok === q.old.ok && q.now.det === q.old.det), runs.map((q) => [q.sd, q.shen, q.now.ok ? 1 : 0, q.now.det ? 1 : 0].join('')).join(' '));
    check('(2b) 沒被發現（' + und.length + ' 局）：善惡不變、地方好感不變、不叫 L.act；law.deed(steal, seen:false) 照發 1 次（evil.js 誓約／世界計數照算）。對照 97fc83c：連 law.deed 都沒發', und.length > 0 && und.every((q) => q.now.dk === 0 && !q.now.fav && q.now.act === 0 && q.now.deeds.join() === 'false' && q.pre.deeds.length === 0 && q.old.dk < 0), und.slice(0, 2));
    check('(2b) 被發現（' + det.length + ' 局）：照舊 L.act(steal) 1 次、善惡扣、好感扣、law.deed seen:true（與 978a60e 同扣法）', det.length > 0 && det.every((q) => q.now.act === 1 && q.now.dk < 0 && q.now.dk === q.old.dk && q.now.fav && q.now.deeds.join() === 'true'), det.slice(0, 2));
  } finally { execSync('git worktree remove --force ' + WT.pre, { cwd: ROOT, stdio: 'ignore' }); execSync('git worktree remove --force ' + WT.old, { cwd: ROOT, stdio: 'ignore' }); delete process.env.AUDIT_FAVOR; }
}

// (4) 稅卡路徑長：從 JSON occupancy／heightmap 照 move_rule 做 4 向 BFS（t 格可踩上、不能穿過）；path_notes 寫 47
function tollPath() {
  const LY = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/stage1/town-v2-80x96.json'), 'utf8')), O = LY.occupancy, H = LY.heightmap;
  const bfs = (s) => { const d = new Map([[s.join(), 0]]), q = [s]; while (q.length) { const [c, r] = q.shift(); if (O[r][c] === 't') continue; for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = [c + dc, r + dr], k = n.join(); if (n[0] < 0 || n[1] < 0 || n[0] >= O[0].length || n[1] >= O.length || d.has(k) || !'.st'.includes(O[n[1]][n[0]])) continue; const h0 = H[r][c], h1 = H[n[1]][n[0]]; if (h0 !== h1 && h0 !== 's' && h1 !== 's') continue; d.set(k, d.get(c + ',' + r) + 1); q.push(n); } } return d; };
  const bar = LY.triggers.find((t) => t.id === 'toll_exit').cells, out = {};
  for (const s of [[39, 73], [72, 86]]) { const d = bfs(s); out[s] = bar.map((c) => d.get(c.join())); }
  console.log('INFO  (4) 稅卡橫木最短步數（4 向 BFS）：(39,73)→(74,85／86／87)＝' + out['39,73'].join('／') + '；(72,86)→' + out['72,86'].join('／'));
  check('(4) 進城點 (39,73) 到最近橫木格 (74,85) ＝ 47 步（JSON path_notes.gate_to_toll_bar.bfs_enter_trigger）', Math.min(...out['39,73']) === 47 && LY.path_notes.gate_to_toll_bar.bfs_enter_trigger === 47, out);
  return out;
}

(async () => {
  tollPath();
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
  const open44 = async (h) => {   // &lay=44：沒有 80×96 的走路模組（_move），只等立體場景
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }); await ctx.addInitScript(noProbe);
    const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(String(e)));
    await p.goto('http://127.0.0.1:' + srv.address().port + '/index.html?seed=7&fresh=1&origin=drifter&art=3e&lay=44'); await p.waitForSelector('[data-testid=town]');
    await p.waitForFunction(() => window.SHL_LOCAL3D.on(), null, { timeout: 30000 });
    await p.evaluate((h) => { const S = window.SHL.state; S.t = Math.floor(S.t / 1440) * 1440 + Math.round(h * 60); window.SHL._k.emit(); }, h); await p.waitForTimeout(500);
    return p;
  };
  const until = async (p, f, ms, a) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await p.evaluate(f, a)) return true; await p.waitForTimeout(100); } return false; };
  const tp = (p, c, r) => ev(p, ([c, r]) => window.SHL_LOCAL3D._move.teleport(c, r), [c, r]);
  const enterSmith = async (p) => { await tp(p, 69, 48); await p.waitForTimeout(200); await ev(p, () => window.SHL_LOCAL3D._move.goTo([[69, 45]])); await until(p, () => !window.SHL_LOCAL3D._move.state().moving && window.SHL_LOCAL3D._shop.state().open, 8000); await p.waitForTimeout(400); };

  // ===================== (1) 鐵鋪 v2.2 視線與偷竊 C-1…C-7 ＋ (5B) 鐵鏟 =====================
  const s = await open(10); await enterSmith(s);
  // C-1 (a)：長跑取樣（營業時段每段 1 次，600 日）四向比例；打烊照 JSON facing_default
  const c1 = await ev(s, () => {
    const Sh = window.SHL_LOCAL3D._shop, G = window.SHL, n = { W: 0, S: 0, E: 0, N: 0 }, seg = Sh.appCfg.segMin; let tot = 0, closedOther = 0, d0 = Math.floor(G.state.t / 1440);
    for (let d = d0; d < d0 + 600; d++) for (let m = 0; m < 1440; m += seg) { const t = d * 1440 + m, f = Sh.appFace(t); if (G.isOpen('hy_smith', t)) { n[f]++; tot++; } else if (f !== 'N') closedOther++; }
    return { pct: Object.fromEntries(Object.entries(n).map(([k, v]) => [k, +(100 * v / tot).toFixed(2)])), tot, closedOther, seg, AL: Sh.appCfg.AL };
  });
  const want = { W: 65, S: 25, E: 7, N: 3 };
  check('(1) C-1(a)：學徒朝向長跑（營業時段、每 ' + c1.seg + ' 遊戲分一段、' + c1.tot + ' 段）西／南／東／北落在 65／25／7／3 ±3 個百分點；打烊時一律 N（facing_default）', Object.keys(want).every((k) => Math.abs(c1.pct[k] - want[k]) <= 3) && c1.closedOther === 0 && c1.seg >= 3 && c1.seg <= 6, c1);
  check('(1) C-1：AL 學徒 1.0、掌櫃 1.2（掛在目擊者上）', c1.AL.apprentice === 1 && c1.AL.keeper === 1.2 && (await ev(s, () => window.SHL_LOCAL3D._shop.witnesses([69, 45]).filter((w) => w.al).map((w) => w.id + ':' + w.al).join())) === 'keeper:1.2,apprentice:1');
  // C-1 (b)：面南／西／東／北時各格 F（用遊戲的 sight()）
  const STAND12 = ['6,1', '7,1', '8,1', '9,1', '10,1', '1,2', '1,3', '1,4', '1,5', '10,5', '10,6', '11,7'];
  const Fap = await ev(s, (cells) => { const Sh = window.SHL_LOCAL3D._shop, ap = Sh.witnesses([69, 45]).find((w) => w.id === 'apprentice'), o = {};
    ['W', 'S', 'E', 'N'].forEach((f) => { o[f] = {}; cells.forEach((k) => { const [i, j] = k.split(',').map(Number); o[f][k] = Sh.sight(Object.assign({}, ap, { face: f }), [63 + i, 38 + j], 'open').F; }); }); return o; }, STAND12);
  const nz = (f) => STAND12.filter((k) => Fap[f][k] > 0).map((k) => k + '=' + Fap[f][k]).join(' ');
  check('(1) C-1(b)：學徒面南 (1,3)(1,4)(1,5) F＝0.6；面西 (1,2)(1,3) 0.6；面東 (6,1)(7,1)(8,1) 0.6（磨刀石半擋）＋(9,1) 0.6；面北全無', nz('S') === '1,3=0.6 1,4=0.6 1,5=0.6' && nz('W') === '1,2=0.6 1,3=0.6' && nz('E') === '6,1=0.6 7,1=0.6 8,1=0.6 9,1=0.6' && nz('N') === '', { S: nz('S'), W: nz('W'), E: nz('E'), N: nz('N') });
  // crime-formula 量測鉤子：F 用遊戲的 sight()、掌櫃轉向用遊戲的 witnesses()；D＝1−d/6（歐氏）、L＝0.75＋0.25×lit（lit_map.day）、X＝0.6、AL 從目擊者讀；A＝0.15B（熟手 max(0.15B, B−0.155)、新手 A＝B）
  const tab = await ev(s, (cells) => {
    const Sh = window.SHL_LOCAL3D._shop, IN = Sh.data, lit = IN.lit_map.day, X6 = 0.6, FAIL = [0.15, 0.22, 0.40, 0.52, 0.70], R = 6;
    const At = (B) => [0.15 * B, 0.15 * B, 0.15 * B, Math.max(0.15 * B, B - 0.155), B];
    const out = {};
    cells.forEach((k) => {
      const [i, j] = k.split(',').map(Number), at = [63 + i, 38 + j], L = 0.75 + 0.25 * lit[j][i], ws = Sh.witnesses(at), per = [];
      const one = (w, face) => { const r = Sh.sight(Object.assign({}, w, face ? { face } : {}), at, 'open'), dx = (w.cell[0] - at[0]), dz = (w.cell[1] - at[1]), D = Math.max(0, 1 - Math.hypot(dx, dz) / R); return { F: r.F, r: r.r, D, B: r.F * D * L * X6 * (w.al || 1) }; };
      const A = [0, 1, 2, 3, 4].map(() => []);
      ws.forEach((w) => {
        if (w.id === 'apprentice') { const Ab = [0, 0, 0, 0, 0], fx = {}; Sh.appCfg.P.forEach(([f, p]) => { const o = one(w, f); fx[f] = o; At(o.B).forEach((a, t) => (Ab[t] += p * a)); }); Ab.forEach((a, t) => A[t].push(a)); per.push({ id: w.id, faces: fx, A: Ab[0] }); }
        else { const o = one(w); At(o.B).forEach((a, t) => A[t].push(a)); per.push({ id: w.id, face: w.face, F: o.F, r: o.r, D: o.D, A: At(o.B)[0] }); }
      });
      out[k] = { L, per, whole: A.map((L0, t) => 100 * (FAIL[t] + (1 - FAIL[t]) * (1 - L0.reduce((m, a) => m * (1 - a), 1)))) };
    });
    return { out, slots: IN.goods.map((g) => ({ id: g.id, item: g.item, cell: g.cell_grid, pick: Sh.pick(g.id), loose: (IN.sight_v22.stand_cells[g.on] || []).map((q) => q.grid) })) };
  }, STAND12);
  const dif = STAND12.map((k) => [k, tab.out[k].whole.map((v, t) => +(v - HAND[k][t]).toFixed(2))]), big = dif.filter((q) => q[1].some((d) => Math.abs(d) > 1));
  const st = (k) => +tab.out[k].whole[0].toFixed(1);
  check('(1) C-1(c)：神偷整次被發現 (1,5) 約 15.3%、(10,5) 約 17.2%（白天；遊戲 sight()＋§3A 公式）', st('1,5') === 15.3 && st('10,5') === 17.2, { '1,5': st('1,5'), '10,5': st('10,5') });
  check('(1) 證據：12 站位 × 5 熟練檔與 §3A.3 手算表逐格差 ≤ 1 個百分點', !big.length, { maxAbs: Math.max(...dif.flatMap((q) => q[1].map(Math.abs))), big });
  // C-2：8 個貨位；T1／T2 旁站位選不到偷的目標
  const c2 = await ev(s, () => { const Sh = window.SHL_LOCAL3D._shop, IN = Sh.data, T = IN.furniture.filter((f) => f.id === 'T1' || f.id === 'T2'), adj = [];
    T.forEach((f) => f.cells_grid.forEach((q) => [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([a, b]) => { const c = [q[0] + a, q[1] + b]; if (Sh.standable(c[0], c[1])) adj.push(c); })));
    const ids = IN.goods.map((g) => g.id), hit = IN.goods.filter((g) => Sh.pick(g.id).some((p) => adj.some((c) => c[0] === p[0] && c[1] === p[1]))).map((g) => g.id);
    return { ids: ids.slice().sort().join(' '), adj: adj.length, hit, onT: IN.goods.filter((g) => /^T/.test(g.on)).length };
  });
  check('(1) C-2：貨位 8 個＝C1 N1-a N1-b N1-c N2-a N2-b W1-a W2；T1／T2 上沒有貨位，站在 T1／T2 旁（' + c2.adj + ' 格）選不到任何偷的目標', c2.ids === 'C1 N1-a N1-b N1-c N2-a N2-b W1-a W2' && c2.onT === 0 && c2.adj > 0 && !c2.hit.length, c2);
  // C-4：掌櫃只在玩家站 (10,5)(10,6) 轉南
  const c4 = await ev(s, () => { const Sh = window.SHL_LOCAL3D._shop; return [[73, 43], [73, 44], [74, 45], [72, 43]].map((q) => Sh.witnesses(q).find((w) => w.id === 'keeper').face).join(''); });
  check('(1) C-4：掌櫃預設面西；玩家站 (10,5)(10,6) 轉南；(11,7)、(9,5) 不轉', c4 === 'SSWW', c4);
  // C-5：視錐外＝Chebyshev 6；(9,1) 學徒面東 F 0.6 但 D＝0 → A＝0；(10,1) 錐外
  const ap91 = tab.out['9,1'].per.find((q) => q.id === 'apprentice').faces.E, c5 = await ev(s, () => { const Sh = window.SHL_LOCAL3D._shop, ap = Sh.witnesses([69, 45]).find((w) => w.id === 'apprentice'); return Sh.sight(Object.assign({}, ap, { face: 'E' }), [73, 39], 'open').r; });
  check('(1) C-5：(9,1) 對學徒面東 F 0.6、D＝0 → A＝0；(10,1) 面東＝視錐外（Chebyshev 7 > 6）', ap91.F === 0.6 && ap91.D === 0 && ap91.B === 0 && c5 === '視錐外', { ap91, c5 });
  // C-6：gdtown（數值 16:23）嚴格站位作廢，改照 JSON pick_cells；layout80c：室內 v2.2.1 的 N1／N2 pick_cells 改成架前格（製作人／數值 17:3x），N 也照 JSON
  const pk = Object.fromEntries(tab.slots.map((q) => [q.id, q.pick.map((c) => (c[0] - 63) + ',' + (c[1] - 38)).join(' ')]));
  check('(1) C-6（16:23 改）：可偷站位照 JSON pick_cells：C1 (10,5)(10,6)(11,7)、W1-a／W2 (1,2)…(1,5)；N1-a／b／c (6,1)(7,1)(8,1)、N2-a／b (9,1)(10,1)（v2.2.1 架前格）', ['N1-a', 'N1-b', 'N1-c'].every((id) => pk[id] === '6,1 7,1 8,1') && ['N2-a', 'N2-b'].every((id) => pk[id] === '9,1 10,1') && pk['W1-a'] === '1,2 1,3 1,4 1,5' && pk['W2'] === '1,2 1,3 1,4 1,5' && pk['C1'] === '10,5 10,6 11,7', pk);
  // C-7：窗外路人只算 (11,9) 開口；12 站位都看不到
  const c7 = await ev(s, (cells) => { const Sh = window.SHL_LOCAL3D._shop, w = Object.assign({ id: 'window', out: 'window' }, Sh.cfg.witness.window, { cell: Sh.data.window.outside_grid, face: 'W' }); return cells.filter((k) => { const [i, j] = k.split(',').map(Number); return Sh.sight(w, [63 + i, 38 + j], 'open').F > 0; }); }, STAND12);
  check('(1) C-7：窗外路人（(12,9) 面西、只開 (11,9) 窗）12 站位全看不到', !c7.length, c7);
  // (5B)＋C-3：鐵鏟 3 件＝N1-a N1-b N2-a 三位有鏟；降級 3→2 空 N2-a；偷一件空被偷的位；00:00 補回
  const c3 = await ev(s, async () => {
    const L = window.SHL_LOCAL3D, Sh = L._shop, G = window.SHL, S = G.state, row = () => S.shops.hy_smith.find((r) => r.it.k === 'shovel'), shown = () => Sh.goods().filter((g) => g.shown).map((g) => g.id).join(' ');
    const r = { item: !!window.SHL_DATA.ITEMS.shovel, stock0: row() && row().stock, all8: shown() };
    row().stock = 2; r.degrade = shown();
    row().stock = 3; return r;
  });
  check('(5B) 鐵鏟：js/grave_data.js 的 shovel 在 hy_smith 庫存 3；N1-a、N1-b、N2-a 三位有鏟，8 位全有貨', c3.item && c3.stock0 === 3 && c3.all8 === 'C1 N1-a N1-b N1-c N2-a N2-b W1-a W2', c3);
  check('(5B)／C-3：降級 3→2（非裝備 ×0.7 取整）＝空 N2-a（最後一個鐵鏟位），其他 7 位不變', c3.degrade === 'C1 N1-a N1-b N1-c N2-b W1-a W2', c3.degrade);
  // 偷鐵鏟兩次：用遊戲的偷竊（steal66 → 確認條 → doSteal66）；目擊擲骰改成不命中、手不滑，只驗庫存與貨位
  const stealOnce = (id) => ev(s, async (id) => {
    const L = window.SHL_LOCAL3D, Sh = L._shop, K = window.SHL._k, o = Math.random, cu = K.crimeU; Math.random = () => 0; K.crimeU = (a, b, n) => Array(n).fill(0.9999);
    try { Sh.steal66(id); const t0 = performance.now(); while (performance.now() - t0 < 8000 && !document.querySelector('.e3m-confirm, [data-testid=e3m-confirm]')) await new Promise((r) => setTimeout(r, 50));
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' })); await new Promise((r) => setTimeout(r, 300)); } finally { Math.random = o; K.crimeU = cu; }
    const S = window.SHL.state, row = S.shops.hy_smith.find((r) => r.it.k === 'shovel');
    return { last: Sh.state().last, stock: row ? row.stock : 0, shown: Sh.goods().filter((g) => g.shown).map((g) => g.id).join(' '), taken: Sh.taken(), pack: S.pack.filter((x) => x && x.k === 'shovel').reduce((a, x) => a + x.n, 0) };
  }, id);
  await ev(s, () => { const S = window.SHL.state; S.shops.hy_smith.find((r) => r.it.k === 'shovel').stock = 2; });   // 降級後
  const t1 = await stealOnce('N1-a'), t2 = await stealOnce('N1-b');
  check('(5B)／C-3：降級後（庫存 2）仍可偷 2 次；偷 N1-a 那一位變空（N2-a 仍空）、庫存 2→1；再偷 N1-b → 庫存 0、三位全空', t1.pack === 1 && t1.stock === 1 && t1.shown === 'C1 N1-b N1-c N2-b W1-a W2' && t1.taken.join() === 'N1-a' && t2.stock === 0 && t2.shown === 'C1 N1-c N2-b W1-a W2' && t2.pack === 2, { t1, t2 });
  const rs = await ev(s, () => { const G = window.SHL, S = G.state; S.t = Math.floor(S.t / 1440) * 1440 + 1430; G._debug.passTime(10.5); G._k.emit(); return null; });
  await s.waitForTimeout(300);
  const rs2 = await ev(s, () => { const Sh = window.SHL_LOCAL3D._shop, S = window.SHL.state; return { day: S.shopDay, shown: Sh.goods().filter((g) => g.shown).map((g) => g.id).join(' '), stock: (S.shops.hy_smith.find((r) => r.it.k === 'shovel') || {}).stock, taken: Sh.taken() }; });
  check('(5B)／C-3：過 00:00 補貨＝鐵鏟庫存回 3、三位補回、被偷紀錄清掉', rs2.stock === 3 && rs2.shown === 'C1 N1-a N1-b N1-c N2-a N2-b W1-a W2' && !rs2.taken.length, rs2);
  check('(5B)：沒有新增物品、沒有換貨（hy_smith 店貨＝data.js 五件裝備＋grave_data.js 鐵鏟）', (await ev(s, () => window.SHL_DATA.BUILDINGS.hy_smith.stock.map((q) => q[0]).join())) === 'blade_short,hammer,spear,buckler,leather,shovel');
  // ===================== (3) 鐵鋪 2D 裝飾 =====================
  await until(s, () => { const d = window.SHL_LOCAL3D._shop.decor(); return d && d.loaded >= 11 && d.a6; }, 8000);
  const d3 = await ev(s, () => {
    const L = window.SHL_LOCAL3D, X = L._x, W = X.cur().W, Sh = L._shop, d = Sh.decor(); let g = null; W.scene.traverse((o) => { if (!g && o.isGroup && o.userData.inU && o.children.some((m) => m.isInstancedMesh)) g = o; });
    let calls = 0, tris = 0, dm = 0; g.traverse((m) => { if (!m.isMesh || !m.visible) return; calls++; if (m.userData.decor) dm++; const geo = m.geometry, n = geo.index ? geo.index.count : geo.attributes.position.count; tris += n / 3 * (m.isInstancedMesh ? m.count : 1); });
    let mat = null; g.traverse((m) => { if (m.userData.decor) mat = m.material; });   // layout80c：v1.11 改 ShaderMaterial，alpha 0.5 在 shader 裡 discard、貼圖在 uniforms.map
    const q = d.quads.map((q) => { const s = q.P.map((v) => X.scr(W, v[0], v[1], v[2])), xs = s.map((p) => p[0]); return { id: q.id, img: q.img, px: q.px, colW: +((Math.max(...xs) - Math.min(...xs)) / 3).toFixed(2), vH: +(Math.hypot(s[1][0] - s[2][0], s[1][1] - s[2][1]) / 3).toFixed(2), P: q.P }; });
    const hitA7 = d.quads.filter((x) => /^A7/.test(x.id)).map((x) => { const c = X.scr(W, (x.P[0][0] + x.P[2][0]) / 2, (x.P[0][1] + x.P[2][1]) / 2, (x.P[0][2] + x.P[2][2]) / 2); return Sh.hit(c[0], c[1]); });
    return { loaded: d.loaded, a6: d.a6, a1: d.a1, calls, tris, dm, alphaTest: mat.alphaTest || (/c\.a < 0\.5 \) discard/.test(mat.fragmentShader || '') ? 0.5 : 0), depthWrite: mat.depthWrite, nearest: (mat.map || mat.uniforms.map.value).magFilter === X.T().NearestFilter, q, hitA7, ids: d.quads.map((x) => x.id) };
  });
  check('(3) 2D 裝飾 10 片（A1 一款、A2、A5、A4、T1／T2 各 3 件 A7）併成一個 mesh；atlas 11 張（含 A1 兩款）＋A6 鐵鏟都載入；A1 只掛一款', d3.dm === 1 && d3.q.length === 10 && d3.loaded === 11 && d3.a6 && d3.ids.filter((x) => x === 'A1').length === 1 && /smith_a1_tools_[12]/.test(d3.a1), { ids: d3.ids, a1: d3.a1, loaded: d3.loaded });
  check('(3) 材質：alphaTest 0.5、NearestFilter、depthWrite 開', d3.alphaTest === 0.5 && d3.nearest && d3.depthWrite !== false, d3);
  check('(3) 室內 draw call ≤ 12、三角形 ≤ 1,500（含貨品一批與 2D 裝飾）', d3.calls <= 12 && d3.tris <= 1500, { calls: d3.calls, tris: d3.tris });
  const off = d3.q.map((x) => [x.id, +(x.colW - x.px[0]).toFixed(2), +(x.vH - x.px[1]).toFixed(2)]);
  check('(3) 1:1（低解析 px＝螢幕 px÷3）：每片螢幕水平寬＝畫布寬、垂直高＝畫布高（±0.5 px）', off.every((o) => Math.abs(o[1]) <= 0.5 && Math.abs(o[2]) <= 0.5), off);
  check('(3) A7 半成品不可點、不可買、不可偷：片中心點到的是展示台家具框（不是貨品框）', d3.hitA7.every((h) => /^furn-T[12]$/.test(h || '')), d3.hitA7);
  if (EVID) fs.writeFileSync(path.join(EV, 'decor_quads.json'), JSON.stringify(d3, null, 1));

  if (EVID) {
    const H = ['stand_local', 'stand_grid', 'slot', 'item', 'strict_ok', 'loose_ok', ...TIERS.map((t) => 'engine_' + t), ...TIERS.map((t) => 'hand_' + t), ...TIERS.map((t) => 'diff_pp_' + t)], rows = [H.join(',')];
    STAND12.forEach((k) => { const [i, j] = k.split(',').map(Number), g = [63 + i, 38 + j]; tab.slots.forEach((sl) => { const has = (L) => L.some((c) => c[0] === g[0] && c[1] === g[1]) ? 1 : 0;
      rows.push(['"(' + k + ')"', '"(' + g + ')"', sl.id, sl.item, has(sl.pick), has(sl.loose), ...tab.out[k].whole.map((v) => v.toFixed(2)), ...HAND[k].map(String), ...tab.out[k].whole.map((v, t) => (v - HAND[k][t]).toFixed(2))].join(',')); }); });
    fs.writeFileSync(path.join(EV, 'smith_sight_12x8.csv'), rows.join('\n') + '\n');
    const fr = ['stand_local,face,F_apprentice,keeper_face,F_keeper,D_keeper,A_keeper_shentou,L'];
    STAND12.forEach((k) => { const o = tab.out[k], kp = o.per.find((q) => q.id === 'keeper'), ap = o.per.find((q) => q.id === 'apprentice'); ['W', 'S', 'E', 'N'].forEach((f) => fr.push(['"(' + k + ')"', f, ap.faces[f].F, kp.face, kp.F, kp.D.toFixed(3), kp.A.toFixed(4), o.L].join(','))); });
    fs.writeFileSync(path.join(EV, 'smith_sight_faces.csv'), fr.join('\n') + '\n');
  }
  await s.context().close();

  // (2b) 實機：沒被發現的偷店會讓 evil.js 的誓約計數 +1（暫時把某派入門誓約加一條 do.steal：99，不會做完）；善惡、好感不變
  const o2 = await open(10);
  const ev2 = await ev(o2, () => {
    const W = window, G = W.SHL, S = G.state, D = W.SHL_DATA, E = W.SHL_EVIL, f = Object.keys(D.ROUTES).find((f) => D.ROUTES[f].evil && D.ROUTES[f].gates && D.ROUTES[f].gates[0].trial && D.ROUTES[f].gates[0].trial.kind === 'oath');
    const tr = D.ROUTES[f].gates[0].trial, d0 = tr.do; tr.do = Object.assign({}, d0, { steal: 99 }); E.XW().oath = { f, alt: false, done: {}, deadline: 1e9 };
    let r = null, n = 0, k0, f0; S.attr.shen = 60;
    try { for (; n < 40; n++) { S.scene = 'town'; S.loc = 'huiyao'; S.overlay = null; S.event = null; G.setTab('hy_market'); k0 = S.karma.k; f0 = JSON.stringify((S.favor && S.favor.v) || {}); const i = G.shopRows().findIndex((q) => q.stock > 0 && G.buyPrice(q) <= D.BLACK.STEAL.maxPrice && !G.rowLocked(q)); const d1 = (E.X().oath.done.steal || 0); r = W.SHL_BLACK.uiAct('steal:' + i); if (r && r.ok && !r.det) return { f, n, done: (E.X().oath.done.steal || 0) - d1, dk: S.karma.k - k0, fav: JSON.stringify((S.favor && S.favor.v) || {}) === f0 }; if (S.overlay) { S.overlay = null; S.event = null; } } }
    finally { tr.do = d0; }
    return { f, n, none: true };
  });
  check('(2b) 實機：沒被發現的偷店＝誓約計數 +1（evil.js）、善惡 0、地方好感不變', ev2.done === 1 && ev2.dk === 0 && ev2.fav, ev2);
  await o2.context().close();

  // ===================== (5A) 灰窯巡邏固定 2 人 =====================
  // 種子 7 的灰窯 Geff＝1（不改 Geff）；P＝客棧門前格 (69,31) 18 格內有巡邏員的時間比例，路人時鐘快轉 40× 量 15 秒（約 2.7 圈）
  const pa = await open(22);
  const PA = {};
  for (const h of [2, 6, 10, 14, 18, 22]) {
    PA[h] = await ev(pa, async (h) => {
      const G = window.SHL, S = G.state, F = window.SHL_FOLK, D = window.SHL_DATA, X = window.SHL_LOCAL3D._x, IN = [69 - 40 + 0.5, 31 - 48 + 0.5], R = 18;
      S.t = Math.floor(S.t / 1440) * 1440 + h * 60; window.SHL_TIME._force({ wx: 'clear' }); S.scene = 'map'; G._k.emit(); await new Promise((r) => setTimeout(r, 400)); S.scene = 'town'; G._k.emit(); await new Promise((r) => setTimeout(r, 1500));
      const C = G.crowd('huiyao'), sts = () => (X.cur().W.fkw.els || []).map((e) => e._fk).filter((st) => st && st.kind === 'patrol');
      const ends = (st) => { const w = st.legs.filter((L) => L.k === 'walk'); return [w[0].P.pts[0], w[w.length - 1].P.pts[w[w.length - 1].P.pts.length - 1]]; };
      F.speed(40); let n = 0, hit = 0, gap = 0, loops = 0, jump = 0, prev = null; const c0 = new Map(), e0 = new Map(), dph = [], t0 = performance.now();
      while (performance.now() - t0 < 15000) {
        const w = F.state().walkers.filter((q) => q.kind === 'patrol'), now = performance.now(); n++; if (w.some((q) => Math.hypot(q.x - IN[0], q.z - IN[1]) <= R)) hit++;
        { const ps = sts(); if (ps.length === 2 && ps[0].c === ps[1].c) dph.push(Math.abs(ps[0].t0 - ps[1].t0) / ps[0].T); }   // 相位差用兩人這一圈的起點時刻（state().ph 用沒快轉的時鐘，speed(40) 下不準）
        if (prev && w.length === prev.w.length) w.forEach((q, k) => { jump = Math.max(jump, Math.hypot(q.x - prev.w[k].x, q.z - prev.w[k].z) / ((now - prev.t) * 40 / 1000)); });
        prev = { w, t: now };
        sts().forEach((st) => { if (c0.has(st) && st.c !== c0.get(st)) { loops++; const s0 = ends(st)[0], e = e0.get(st); gap = Math.max(gap, Math.hypot(s0[0] - e[0], s0[1] - e[1])); } c0.set(st, st.c); e0.set(st, ends(st)[1]); });
        await new Promise((r) => setTimeout(r, 50));
      }
      F.speed(1);
      return { h, Geff: C.Geff, patrol: C.patrol, n, P: +(hit / n).toFixed(3), dph: dph.length ? [Math.min(...dph), Math.max(...dph)].map((v) => +v.toFixed(3)) : null, loops, gap: +gap.toFixed(3), jump: +jump.toFixed(2), fixed: D.WORLD.PATROL_FIXED };
    }, h);
  }
  console.log('INFO  (5A) 巡邏各時辰：' + Object.values(PA).map((q) => q.h + ':00 人數 ' + q.patrol + '（Geff ' + q.Geff + '）P＝' + q.P + ' 相位差 ' + (q.dph || []).join('–') + ' 換圈 ' + q.loops + ' 次、圈頭圈尾差 ' + q.gap + ' 格、最快 ' + q.jump + ' 格／秒').join('；'));
  check('(5A) 種子 7（灰窯 Geff＝1）：每個時辰巡邏都是 2 人（G.crowd patrol＝2，不跟 Geff）', Object.values(PA).every((q) => q.patrol === 2 && q.Geff === 1), Object.values(PA).map((q) => [q.h, q.patrol, q.Geff]));
  check('(5A) 種子 7 夜間 22:00 吹哨覆蓋 P ≥ 0.40', PA[22].P >= 0.4, PA[22]);
  check('(5A) 2 人相差半圈（同一圈的起點時刻差÷圈長＝0.5 ± 0.05，全程）', Object.values(PA).every((q) => q.dph && Math.abs(q.dph[0] - 0.5) <= 0.05 && Math.abs(q.dph[1] - 0.5) <= 0.05), Object.values(PA).map((q) => q.dph));
  check('(5A) 「每圈跳一格」的修正還在：換圈時新一圈的起點＝上一圈的終點（差 < 0.01 格；換圈 ≥ 4 次），全程速度 ≤ 2 格／秒', Object.values(PA).every((q) => q.loops >= 4 && q.gap < 0.01 && q.jump <= 2), Object.values(PA).map((q) => [q.h, q.loops, q.gap, q.jump]));
  const P44 = await (async () => { const q = await open44(22); const r = await ev(q, () => ({ patrol: window.SHL.crowd('huiyao').patrol, Geff: window.SHL.state.world.towns.huiyao.Geff, fixed: window.SHL_DATA.WORLD.PATROL_FIXED || null })); await q.context().close(); return r; })();
  check('(5A) &lay=44 照舊：巡邏人數＝Geff（不設固定人數）', P44.patrol === P44.Geff && !P44.fixed, P44);
  if (EVID) fs.writeFileSync(path.join(EV, 'patrol_seed7.json'), JSON.stringify(PA, null, 1) + '\n');
  await pa.context().close();

  // ===================== (4) 點鐵鋪門下緣＝進鐵鋪（爐棚框不蓋門） =====================
  const dd = await open(10); await tp(dd, 69, 52); await dd.waitForTimeout(1200);
  const dq = await ev(dd, () => { const d = document.querySelector('[data-testid=bld-hy_smith]').getBoundingClientRect(), f = document.querySelector('[data-testid^=o3-][data-o3for=bld-hy_smith]'), fr = f && f.getBoundingClientRect(), x = d.left + d.width / 2, y = d.bottom - 2, top = document.elementFromPoint(x, y);
    return { door: [d.left, d.top, d.width, d.height].map(Math.round), forge: fr && [fr.left, fr.top, fr.width, fr.height].map(Math.round), forgeId: f && f.getAttribute('data-testid'), at: [Math.round(x), Math.round(y)], top: top && (top.getAttribute('data-testid') || top.className) }; });
  await dd.mouse.click(dq.at[0], dq.at[1]);
  const dIn = await until(dd, () => window.SHL_LOCAL3D._shop.state().open, 10000);
  check('(4) 鐵鋪門下緣（門框底上 2 px）點下去最上層是鐵鋪門、不是爐棚框；點了走到門口進鐵鋪', dq.top === 'bld-hy_smith' && dIn && (!dq.forge || dq.forge[1] >= dq.door[1] + dq.door[3] - 1), Object.assign(dq, { open: dIn }));
  await dd.context().close();

  // ===================== (5D) 出口：只有稅卡橫木 =====================
  const xd = await open(10);
  const btn = async () => ev(xd, () => ({ scene: window.SHL.state.scene, leave: !!document.querySelector('[data-testid=btn-leave]'), txt: document.body.innerText.includes('離開・地圖'), gateA: (document.querySelector('[data-testid=bld-gate]') || {}).getAttribute ? document.querySelector('[data-testid=bld-gate]').getAttribute('data-a') : 'none' }));
  const b0 = await btn();
  check('(5D-i) 80×96 灰窯街上沒有「離開・地圖」（按鈕、字都沒有）；牌樓的 DOM 不帶 toMap', b0.scene === 'town' && !b0.leave && !b0.txt && !b0.gateA, b0);
  const gt = await ev(xd, () => { const W = window.SHL_LOCAL3D._x.cur().W, b = W.boxes.gate; return { b, c: [Math.floor((b[0] + b[3]) / 2 + 40), Math.floor(b[5] + 48 + 1)] }; });
  await tp(xd, gt.c[0], gt.c[1]); await xd.waitForTimeout(600);
  const gp = await ev(xd, () => { const X = window.SHL_LOCAL3D._x, W = X.cur().W, b = W.boxes.gate, r = X.rectOf(W, b), er = X.cur().el.getBoundingClientRect(); return [er.left + r.x + r.w / 2, er.top + r.y + r.h * 0.4]; });
  await xd.mouse.click(gp[0], gp[1]); await xd.waitForTimeout(2500);
  const b1 = await btn(), ht = await ev(xd, () => Array.from(document.querySelectorAll('[data-o3]')).map((e) => e.getAttribute('data-testid')).filter((t) => /gate/.test(t || '')));
  check('(5D-ii) 走到牌樓下（' + gt.c + '）、點牌樓：場景不換（還在鎮上），也沒有牌樓的點擊框', b1.scene === 'town' && !ht.length, { b1, gp, ht });
  for (const r of [85, 86, 87]) {
    await ev(xd, () => { const S = window.SHL.state; S.scene = 'town'; S.loc = 'huiyao'; window.SHL._k.emit(); }); await xd.waitForTimeout(800);
    await tp(xd, 73, r); await xd.waitForTimeout(300); await ev(xd, (r) => window.SHL_LOCAL3D._move.goTo([[74, r]]), r);
    await until(xd, () => window.SHL.state.scene === 'map', 6000);
    const b2 = await btn();
    check('(5D-iii) 從 (73,' + r + ') 踩上稅卡橫木 (74,' + r + ')：換到世界地圖', b2.scene === 'map', b2);
  }
  await xd.context().close();

  check('整段沒有頁面錯誤', !errs.length, errs.slice(0, 5));
  await browser.close(); srv.close();
  const fail = results.filter((r) => !r).length;
  console.log((results.length - fail) + '/' + results.length + ' 通過');
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
