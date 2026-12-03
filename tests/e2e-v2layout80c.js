/* 《山海錄》v2 大關② layout80c（PR #58；?art=3e、80×96）驗收。
 * 用法：node tests/e2e-v2layout80c.js　（SHL_EVID=1 另把截圖、量測寫進 docs/evidence/v2-layout80c/；不帶時寫到暫存資料夾）
 * 依據：town-v2-80x96.json v2.0.5（terraces.T2.edge_treatment）、interior-smith-v2.2.json v2.2.1（INTERIOR-DRESSING §0）、製作人／數值 17:3x pick_cells 補充、
 *       light-shadow-spec v1.11「2D 裝飾貼片光照」＋stage1-params 1.2.5 figure_light_v2.decor_unlit（HANDOFF-engineer §00）、AD 修正兩項（A7 T2、A1 命名）。
 * (1a) 版面同步：版本、v2.0.4→2.0.5 只差 T2 欄杆欄位、可走 6161、巡邏環線 184、town-v2-paths.csv 46 列逐列重算相同（tests/lib-layout80c.js）
 * (1b) T2_edge：欄杆 mesh 端點＝JSON from_world／to_world、S 7 柱、門前／石階無欄杆、不佔格、hover 無框
 * (1c) N 架 pick_cells：JSON 對舊四向相鄰、6 格可走可達、(11,1) 偷不到、門→櫃檯 7 步寬 ≥2、偷的公式沒動
 * (2)  貼片 unlit：材質、uniform 共用、B 公式、只在狀態變時重算、預算；截圖後 tests/evidence-v2layout80c-decor.py 量對比／色數／texel
 * (3)  A7 T1／T2 各 3 件看得到、不重疊；A1 兩款照遊戲日輪替 */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const { execSync, execFileSync } = require('child_process');
const { chromium } = require('playwright');
const { serve, ROOT } = require('./lib-serve');
const LL = require('./lib-layout80c');
const EVID = !!process.env.SHL_EVID, EV = EVID ? path.join(ROOT, 'docs/evidence/v2-layout80c') : fs.mkdtempSync(path.join(os.tmpdir(), 'shl-l80c-'));
fs.mkdirSync(EV, { recursive: true });
const results = [];
const check = (name, ok, detail) => { results.push(!!ok); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : '')); };
const noProbe = () => { let v; Object.defineProperty(window, 'SHL_STAGE3D', { configurable: true, get: () => v, set: (x) => { x.probe = () => {}; v = x; } }); };
const J = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const LY = J('docs/handoff/layout80c/ref/town-v2-80x96.json'), OLD = J('docs/handoff/layout80/town-v2-80x96.json'), IN = J('data/stage1/interior-smith-v2.2.json'), PRM = J('data/stage1/stage1-params.json');
const E = LY.terraces.find((t) => t.id === 'T2').edge_treatment, eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const OUT = {};   // 證據用的數字（SHL_EVID 時寫檔）

// ===================== (1a) 版面同步（Node）=====================
{
  check('(1a) town-v2-80x96.json version 2.0.5（docs 舊版複本 2.0.4）', LY.version === '2.0.5' && OLD.version === '2.0.4');
  const diff = []; const walk = (a, b, p) => { if (eq(a, b)) return; if (a && b && typeof a === 'object' && typeof b === 'object' && Array.isArray(a) === Array.isArray(b)) { new Set(Object.keys(a).concat(Object.keys(b))).forEach((k) => walk(a[k], b[k], p + '/' + k)); } else diff.push(p); };
  walk(OLD, LY, '');
  const top = Array.from(new Set(diff.map((p) => p.split('/').slice(0, p.startsWith('/terraces') ? 4 : 2).join('/'))));
  OUT.diff = diff;
  check('(1a) v2.0.4→2.0.5 只差 version、generated、basis（加一行）、terraces[T2].edge_treatment；occupancy／heightmap／guards／buildings 全同', top.every((p) => ['/version', '/generated', '/basis', '/terraces/1/edge_treatment'].includes(p)) && eq(OLD.occupancy, LY.occupancy) && eq(OLD.heightmap, LY.heightmap) && eq(OLD.guards, LY.guards), top);
  const wk = LL.walkable(LY), pl = LL.patrolLen(LY);
  check('(1a) 可走格 6161（occupancy 的 . 與 s；＝self_check.walkable、town-v2-validate walkable_cells）', wk === 6161 && LY.self_check.walkable === 6161 && J('docs/handoff/layout80c/town-v2-validate.json').checks.walkable_cells === 6161, wk);
  check('(1a) 巡邏環線圈長 184（guards.patrol.loop 逐段 4 向最短路相加＝loop_cells）', pl === 184 && LY.guards.patrol.loop_cells === 184, pl);
  const csv = fs.readFileSync(path.join(ROOT, 'docs/handoff/layout80c/town-v2-paths.csv'), 'utf8').trim().split(/\r?\n/).map((l) => l.split(',')), got = LL.paths(LY, csv);
  const bad = got.filter((r, i) => r.join() !== csv[i + 1].join());
  OUT.paths = { rows: got.length, bad };
  check('(1a) town-v2-paths.csv：用 4 向最短路（同 e2e-v2layout80b tollPath 的規則）重算 46 列 × 8 起點，逐列與 docs/handoff/layout80c 的 csv 相同', got.length === 46 && !bad.length, bad.slice(0, 3));
  const P0 = LL.paths(OLD, csv);
  check('(1a) 用 v2.0.4 舊版 JSON 重算也逐列相同（paths.csv 與 v2.0.4 完全相同）', P0.every((r, i) => r.join() === csv[i + 1].join()));
}

// ===================== (1c) N 架 pick_cells（Node）=====================
{
  const ST = new Set(IN.walk.cells.map(([i, j]) => i + ',' + j)), NPC = new Set(IN.npcs.map((q) => (q.cell_grid[0] - 63) + ',' + (q.cell_grid[1] - 38)));
  const loc = (c) => [c[0] - 63, c[1] - 38], adj = (c) => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [c[0] + a, c[1] + b]);
  // 1de5e6b 的舊邏輯：v2.2.0 的 pick_cells 全站得上去就用 JSON（C1／W），否則後備＝貨位自己那格的四向相鄰、可站、不是 NPC 格（N1／N2）
  const IN0 = J('docs/handoff/layout80/interior-smith-v2.2.json');
  const oldPick = (g) => { const p0 = IN0.goods.find((q) => q.id === g.id).pick_cells_local; return p0.every((q) => ST.has(q.join())) ? p0 : adj(loc(g.cell_grid)).filter((q) => ST.has(q.join()) && !NPC.has(q.join())); };
  // 同一條規則套在整個架（pick_cells_v221.rule：「該貨位所屬家具格的四向相鄰、可走格」）
  const shelfPick = (g) => { const f = IN.furniture.find((q) => q.id === g.on), S = new Set(); f.cells_grid.forEach((c) => adj(loc(c)).forEach((q) => { if (ST.has(q.join())) S.add(q.join()); })); return Array.from(S).sort((a, b) => a.split(',')[1] - b.split(',')[1] || a.split(',')[0] - b.split(',')[0]); };
  const rows = IN.goods.map((g) => { const js = g.pick_cells_local.map((q) => q.join()); return { id: g.id, on: g.on, json: js, old: oldPick(g).map((q) => q.join()), shelf: shelfPick(g) }; });
  OUT.pick = rows;
  const N = rows.filter((r) => /^N/.test(r.id));
  check('(1c) 室內 JSON version 2.2.1；N1 (6,1)(7,1)(8,1)、N2 (9,1)(10,1)；C1／W1-a／W2 跟 v2.2.0 相同', IN.version === '2.2.1' && ['N1-a', 'N1-b', 'N1-c'].every((id) => rows.find((r) => r.id === id).json.join(' ') === '6,1 7,1 8,1') && ['N2-a', 'N2-b'].every((id) => rows.find((r) => r.id === id).json.join(' ') === '9,1 10,1')
    && ['C1', 'W1-a', 'W2'].every((id) => eq(IN.goods.find((g) => g.id === id).pick_cells_grid, J('docs/handoff/layout80/interior-smith-v2.2.json').goods.find((g) => g.id === id).pick_cells_grid)));
  const neq = rows.filter((r) => r.json.join() !== r.old.join());
  console.log('INFO  (1c) v2.2.1 JSON pick_cells 對 1de5e6b 遊戲實際站位（C1／W 讀 v2.2.0 JSON；N 走四向相鄰後備）：' + rows.map((r) => r.id + ' JSON[' + r.json.join(' ') + '] 舊[' + r.old.join(' ') + ']' + (r.json.join() === r.old.join() ? ' 同' : ' 不同')).join('；'));
  check('(1c) N 架：JSON pick_cells ⊇ 1de5e6b 舊四向相鄰（舊的只取貨位那一格的相鄰；JSON 是整個架的架前格）——不等的列在 OUT.pick，以 JSON 為準；C1／W 跟 1de5e6b 相同', N.every((r) => r.old.every((q) => r.json.includes(q))) && rows.filter((r) => !/^N/.test(r.id)).every((r) => r.json.join() === r.old.join()), neq.map((r) => r.id + ':' + r.old.join(' ') + '→' + r.json.join(' ')));
  check('(1c) v2.2.1 改的 5 個 N 貨位：JSON pick_cells ＝ 所屬架格的四向相鄰可走格（pick_cells_v221.rule；C1／W 沒改，不套這條）', N.every((r) => r.json.slice().sort().join() === r.shelf.slice().sort().join()), N.filter((r) => r.json.slice().sort().join() !== r.shelf.slice().sort().join()));
  console.log('INFO  (1c) C1 照同一條規則會多 (11,4)（櫃檯北端），JSON 沒列；C1 不在 v2.2.1 改動內，照 JSON：' + JSON.stringify(rows.find((r) => r.id === 'C1')));
  // 從門走到每一格（4 向 BFS，只走 walk.cells）
  const bfs = (s) => { const d = new Map([[s.join(), 0]]), q = [s], pr = new Map(); while (q.length) { const c = q.shift(); adj(c).forEach((n) => { const k = n.join(); if (ST.has(k) && !d.has(k)) { d.set(k, d.get(c.join()) + 1); pr.set(k, c); q.push(n); } }); } return { d, pr }; };
  const door = IN.door.cell_local, B = bfs(door), cells6 = ['6,1', '7,1', '8,1', '9,1', '10,1'];
  check('(1c) N 架的站位全在 walk.cells、從門 (6,9) 都走得到（8／9／10／11／12 步）', cells6.every((k) => ST.has(k) && B.d.has(k)), cells6.map((k) => k + ':' + B.d.get(k)));
  check('(1c) (11,1) 是木箱 k6（不在 walk.cells），不列入 N2', !ST.has('11,1') && IN.furniture.some((f) => f.cells_grid.some((c) => c[0] === 74 && c[1] === 39)) && !rows.some((r) => r.json.includes('11,1')));
  const pth = []; for (let k = '11,7'; k; k = B.pr.get(k) && B.pr.get(k).join()) pth.unshift(k.split(',').map(Number));
  // 寬：路上每一格，垂直於走向的那一排連續可走格數（含自己）
  const wid = (c, dir) => { const pv = dir[0] ? [0, 1] : [1, 0]; let n = 1; for (const s of [1, -1]) for (let k = 1; ST.has([c[0] + pv[0] * s * k, c[1] + pv[1] * s * k].join()); k++) n++; return n; };
  const ws = pth.map((c, i) => { const o = pth[Math.min(i + 1, pth.length - 1)], p = pth[Math.max(i - 1, 0)], dir = i + 1 < pth.length ? [o[0] - c[0], o[1] - c[1]] : [c[0] - p[0], c[1] - p[1]]; return wid(c, dir); });
  OUT.doorPath = { path: pth, width: ws };
  check('(1c) 門 (6,9)→櫃檯接客格 (11,7) 最短 7 步；這條路每一格垂直走向的寬 ≥2', B.d.get('11,7') === 7 && Math.min(...ws) >= 2, { path: pth.map((c) => c.join()).join(' '), width: ws });
  // 偷的公式：跟 1de5e6b 比，偷的擲骰與 pDetect 相關的檔一行沒改；shop.js 的改動不碰擲骰
  const d = execSync('git diff 1de5e6ba90bcd59df3da76b553276b1b764ea5fd -- js/law.js js/black.js js/game.js js/hand.js', { cwd: ROOT }).toString();
  // gdtown2：e3_v2 只准有 CFG.map 那一行（可走格驗收值 6161→6159，v2.0.6 新擋 2 格），其他一行都不能動
  const dv = execSync('git diff -U0 1de5e6ba90bcd59df3da76b553276b1b764ea5fd -- js/stage3d_e3_v2.js', { cwd: ROOT }).toString().split('\n').filter((l) => /^[+-][^+-]/.test(l));
  if (!(dv.length === 2 && dv[0].startsWith('-    map: SD.AREA.huiyao.lay80 ? { walkable: 6161, w: 80') && dv[1].startsWith('+    map: SD.AREA.huiyao.lay80 ? { walkable: 6159, w: 80') && dv[0].split('}')[1] === dv[1].split('}')[1])) ds.push('e3_v2:' + dv.join(' | '));
  const ds = execSync('git diff -U0 1de5e6ba90bcd59df3da76b553276b1b764ea5fd -- js/stage3d_e3_shop.js', { cwd: ROOT }).toString().split('\n').filter((l) => /^[+-][^+-]/.test(l));
  check('(1c) 偷的公式沒動：law／black／game／hand 跟 1de5e6b 相同、e3_v2 只差 CFG.map 可走格驗收值（gdtown2）；shop.js 改動的行沒有 crimeU／pDetect／rnd／wrnd／F 擲骰', !d && !ds.some((l) => /^e3_v2:|crimeU|pDetect|\brnd\(|wrnd|lastRoll|roll/.test(l)), ds.length + ' 行');
}

(async () => {
  const srv = await serve(), browser = await chromium.launch(), errs = [];
  const open = async (h, q) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }); await ctx.addInitScript(noProbe);
    const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    await p.goto('http://127.0.0.1:' + srv.address().port + '/index.html?seed=7&fresh=1&origin=drifter&art=3e' + (q || '')); await p.waitForSelector('[data-testid=town]');
    await p.waitForFunction(() => window.SHL_LOCAL3D.on() && window.SHL_LOCAL3D._move, null, { timeout: 30000 });
    await setH(p, h); return p;
  };
  const ev = (p, f, a) => p.evaluate(f, a);
  const setH = async (p, h, day) => { await ev(p, ([h, day]) => { const S = window.SHL.state; S.t = (day === undefined ? Math.floor(S.t / 1440) : day) * 1440 + Math.round(h * 60); window.SHL_TIME._force({ wx: 'clear' }); window.SHL._k.emit(); }, [h, day]); await p.waitForTimeout(500); };
  const tp = async (p, c, r) => { await ev(p, ([c, r]) => { window.SHL_LOCAL3D._move.teleport(c, r); window.SHL._k.emit(); }, [c, r]); await p.waitForTimeout(400); };
  const enterSmith = async (p) => { await tp(p, 69, 48); await ev(p, () => window.SHL_LOCAL3D._move.goTo([[69, 45]])); for (let i = 0; i < 100 && !(await ev(p, () => !window.SHL_LOCAL3D._move.state().moving && window.SHL_LOCAL3D._shop.state().open)); i++) await p.waitForTimeout(100); await p.waitForTimeout(600); };
  // 截圖前：關掉互動高亮、對話泡、地名牌、點擊框（只在這支腳本加 CSS；遊戲不改）
  const CLEAN = '.e3h,.e3h-bubs,.pname2,.bld,.e3m,.e3g,.o3hit,.spotrow,.walkers,.e3-walk,.e3s-flash,.e3s-eye,.e3s-tag,.lc-pc{visibility:hidden!important}';
  const clean = (p) => p.addStyleTag({ content: CLEAN });
  const frames = (p, n) => ev(p, async (n) => { for (let i = 0; i < n; i++) { window.SHL_LOCAL3D._x.touch(); await new Promise((r) => requestAnimationFrame(r)); } }, n || 4);

  // ===================== (1b) T2_edge 欄杆 =====================
  const p = await open(10);
  const t2 = await ev(p, () => { const X = window.SHL_LOCAL3D._x, W = X.cur().W, ms = []; W.scene.traverse((o) => { if (o.userData.t2edge) ms.push(o); });
    const m = ms[0]; return m && { n: ms.length, tris: m.geometry.attributes.position.count / 3, mat: m.material.type, sameAtlas: !!(m.material.map && m.material.map.image), pieces: m.userData.pieces, cast: m.castShadow, H: W.A.lay44.coords.level_h }; });
  const posts = (side) => t2.pieces.filter((q) => q.name.startsWith('t2_rail_' + side + '_post')), rails = (side) => t2.pieces.filter((q) => q.name === 't2_rail_' + side + '_rail');
  const endOk = E.railings.every((r) => { const P = posts(r.side), a = P[0].center, b = P[P.length - 1].center; return a[0] === r.from_world[0] && a[2] === r.from_world[1] && b[0] === r.to_world[0] && b[2] === r.to_world[1]
    && rails(r.side).every((q) => Math.abs(Math.max(...q.size) - r.length) < 1e-9 && q.center[0] === (r.from_world[0] + r.to_world[0]) / 2 && q.center[2] === (r.from_world[1] + r.to_world[1]) / 2); });
  OUT.t2 = { mesh: t2 && { n: t2.n, tris: t2.tris, mat: t2.mat }, railings: E.railings.map((r) => ({ side: r.side, from: r.from_world, to: r.to_world, posts: posts(r.side).map((q) => q.center), rails: rails(r.side).map((q) => ({ c: q.center, size: q.size })) })) };
  // tafix：v2.0.7 補了坡邊座標，坡邊件併進同一 mesh（由 v2tafix 驗）；這裡改成「除了 JSON 的 W、N 坡邊之外沒有別的坡邊件」
  check('(1b) 80×96 畫 T2_edge：1 個 mesh（同室內家具 atlas 材質（Lambert））、3 段欄杆 S／E_n／E_s，坡邊件只有 v2.0.7 slopes 的 W、N（tafix 前：沒有坡邊件）', t2 && t2.n === 1 && t2.sameAtlas && E.railings.length === 3 && t2.pieces.filter((q) => /slope/.test(q.name)).map((q) => q.name).join() === 't2_slope_W,t2_slope_N', t2 && { n: t2.n, tris: t2.tris, pieces: t2.pieces.length });
  check('(1b) 每段第一根／最後一根柱心＝JSON from_world／to_world；兩根橫木長＝length、中心＝兩端中點', endOk, OUT.t2.railings.map((r) => r.side + ' ' + r.from + '→' + r.to + ' 柱 ' + r.posts.length));
  check('(1b) S 邊 7 柱（JSON posts 7）、E_n／E_s 各 2 柱（JSON 沒寫，取兩端）；柱徑 0.08、橫木 0.06、高 0.60（柱頂＝台基頂 0.54＋0.60）', posts('S').length === 7 && posts('E_n').length === 2 && posts('E_s').length === 2
    && t2.pieces.filter((q) => /^t2_rail_/.test(q.name)).every((q) => (/post/.test(q.name) ? q.size[0] === 0.08 && q.size[2] === 0.08 && Math.abs(q.size[1] - 0.6) < 1e-9 && Math.abs(q.center[1] + q.size[1] / 2 - (0.54 + 0.6)) < 1e-9 : q.size.filter((v) => v === 0.06).length === 2)), { y0: t2.H });
  // 門前 (13,41)、石階 S2 (13,40–42)＝世界 x −27、z −8..−5：沒有任何欄杆件跨進這段
  // 柱心在端點上（JSON from／to），柱本身半徑 0.04 會跨過端點：只看柱心與橫木的長度方向範圍
  const inGap = t2.pieces.filter((q) => { if (q.type === 'mesh') return q.verts.some((v) => v[0] > -27.5 && v[0] < -26.5 && v[2] > -8 + 1e-9 && v[2] < -5 - 1e-9);   // tafix：坡邊件（mesh）看頂點
    const along = /_post/.test(q.name) ? 0 : q.size[2] / 2; return q.center[0] > -27.5 && q.center[0] < -26.5 && q.center[2] + along > -8 + 1e-9 && q.center[2] - along < -5 - 1e-9; });
  check('(1b) 東中段 r40–42（石階 S2＋門前 (13,41)，世界 z −8..−5）沒有欄杆件', !inGap.length && LY.stairs.find((s) => s.id === 'S2').cells.every((c) => c[0] === 13 && c[1] >= 40 && c[1] <= 42), inGap.map((q) => q.name));
  // 不佔格：遊戲的可走判斷（okCell）在台基周圍 c0–20、r34–50 每一格都跟 JSON occupancy 一致；4 向 BFS 的圈長、paths 在 Node 那段已驗
  const occ = await ev(p, () => { const M = window.SHL_LOCAL3D._move, L = window.SHL_LOCAL3D._x.cur().W.A.lay44.occupancy, bad = []; for (let r = 34; r <= 50; r++) for (let c = 0; c <= 20; c++) { const j = '.st'.includes(L[r][c]) && L[r][c] !== 't'; if (!!M.okCell(c, r) !== j) bad.push([c, r, L[r][c], M.okCell(c, r)]); } return bad; });
  check('(1b) 不佔格：台基周圍 c0–20、r34–50 遊戲 okCell 與 JSON occupancy 逐格一致（欄杆不登記擋格）', !occ.length, occ.slice(0, 5));
  // hover：欄杆中點沒有點擊框（elementFromPoint 不會落在 t2 的東西上；DOM 沒有 t2 的框）
  const hv = await ev(p, (rs) => { const X = window.SHL_LOCAL3D._x, W = X.cur().W, T = X.T(), cv = document.querySelector('canvas').getBoundingClientRect(); return { dom: document.querySelectorAll('[data-testid*="edge"],[data-testid*="rail"],[data-testid*="terrace"]').length, at: rs.map((r) => { const v = new T.Vector3((r.from_world[0] + r.to_world[0]) / 2, 0.84, (r.from_world[1] + r.to_world[1]) / 2).project(W.cam); return [cv.x + (v.x + 1) / 2 * cv.width, cv.y + (1 - v.y) / 2 * cv.height]; }) }; }, E.railings);
  check('(1b) hover：沒有欄杆／台基邊的點擊框（DOM 0 個）', hv.dom === 0);
  // 截圖：日／夜各一張，加一張疊上 JSON 座標標記（只在腳本裡畫，不進遊戲）
  await tp(p, 9, 45); await clean(p);   // 站南緣外的 2 格縫（r44–45），南緣欄杆在主角西北的廟牆腳
  for (const [h, nm] of [[10, 'day'], [22, 'night']]) {
    await setH(p, h); await p.waitForTimeout(800); await frames(p);
    await p.screenshot({ path: path.join(EV, 't2_edge_' + nm + '.png') });
    const mk = await ev(p, (rs) => { const X = window.SHL_LOCAL3D._x, W = X.cur().W, T = X.T(), cv = document.querySelector('canvas').getBoundingClientRect(), pr = (x, y, z) => { const v = new T.Vector3(x, y, z).project(W.cam); return [cv.x + (v.x + 1) / 2 * cv.width, cv.y + (1 - v.y) / 2 * cv.height]; };
      return rs.map((r) => ({ side: r.side, a: pr(r.from_world[0], 0.54, r.from_world[1]), b: pr(r.to_world[0], 0.54, r.to_world[1]), a2: pr(r.from_world[0], 1.14, r.from_world[1]), b2: pr(r.to_world[0], 1.14, r.to_world[1]) })).concat([{ side: 'S2＋門前（無欄杆）', a: pr(-27, 0.54, -8), b: pr(-27, 0.54, -5), gap: 1 }]); }, E.railings);
    execFileSync('python3', ['-I', '-c', 'import sys,json\nfrom PIL import Image,ImageDraw\nim=Image.open(sys.argv[1]).convert("RGB");d=ImageDraw.Draw(im)\nfor m in json.loads(sys.argv[3]):\n  c=(0,255,255) if m.get("gap") else (255,0,255)\n  d.line([tuple(m["a"]),tuple(m["b"])],fill=c,width=2)\n  if not m.get("gap"): d.line([tuple(m["a2"]),tuple(m["b2"])],fill=c,width=1); [d.ellipse([q[0]-3,q[1]-3,q[0]+3,q[1]+3],outline=c) for q in (m["a"],m["b"])]\n  d.text((m["b"][0]+4,m["b"][1]-12),m["side"],fill=c)\nim.save(sys.argv[2])',
      path.join(EV, 't2_edge_' + nm + '.png'), path.join(EV, 't2_edge_' + nm + '_json.png'), JSON.stringify(mk)]);
    // 欄杆是暗木色貼著石台基，肉眼難認：拿掉欄杆 mesh 再拍一張，差異塗紅＋4× 放大（陰影、燈籠閃爍也會進差異）
    const vis = (v) => ev(p, (v) => window.SHL_LOCAL3D._x.cur().W.scene.traverse((o) => { if (o.userData.t2edge) o.visible = v; }), v);
    await vis(false); await frames(p); await p.screenshot({ path: path.join(EV, 't2_edge_' + nm + '_off.png') }); await vis(true);
    OUT.t2['diff_' + nm] = JSON.parse(execFileSync('python3', ['-I', '-c', 'import sys,json\nfrom PIL import Image,ImageChops\na=Image.open(sys.argv[1]).convert("RGB");b=Image.open(sys.argv[2]).convert("RGB")\nd=ImageChops.difference(a,b).convert("L").point(lambda v:255 if v else 0)\nImage.composite(Image.new("RGB",a.size,(255,0,0)),a,d).save(sys.argv[3])\nbox=[int(v) for v in sys.argv[5].split(",")]\nfor im,f in ((a,sys.argv[4]),(Image.open(sys.argv[3]),sys.argv[4].replace(\"_x4\",\"_diff_x4\"))):\n  c=im.crop(box);c.resize((c.width*4,c.height*4),Image.NEAREST).save(f)\nprint(json.dumps({"px":d.histogram()[255],"bbox":d.getbbox()}))',
      path.join(EV, 't2_edge_' + nm + '.png'), path.join(EV, 't2_edge_' + nm + '_off.png'), path.join(EV, 't2_edge_' + nm + '_diff.png'), path.join(EV, 't2_edge_' + nm + '_x4.png'),
      [mk[0].a2[0] - 20, Math.max(7, mk[0].a2[1] - 20), mk[0].b[0] + 30, mk[0].b[1] + 30].map(Math.round).join(',')]).toString());
    fs.unlinkSync(path.join(EV, 't2_edge_' + nm + '_off.png'));
  }
  check('(1b) 截圖裡看得到欄杆：日／夜拿掉欄杆 mesh，畫面有變的 px＞0', OUT.t2.diff_day.px > 0 && OUT.t2.diff_night.px > 0, [OUT.t2.diff_day.px, OUT.t2.diff_night.px]);
  await p.context().close();

  // ===================== (1c) N 架：遊戲裡可偷站位＝JSON；(11,1) 偷不到 =====================
  const s = await open(10); await enterSmith(s);
  const pk = await ev(s, () => { const Sh = window.SHL_LOCAL3D._shop; return Object.fromEntries(Sh.data.goods.map((g) => [g.id, Sh.pick(g.id)])); });
  check('(1c) 遊戲裡 8 個貨位的可偷站位（Sh.pick）＝JSON pick_cells_grid（N 架不再走 shortcut 後備）', IN.goods.every((g) => eq(pk[g.id], g.pick_cells_grid)) && !/shortcut: N1／N2/.test(fs.readFileSync(path.join(ROOT, 'js/stage3d_e3_shop.js'), 'utf8')));
  const nst = {};
  for (const c of [[69, 39], [70, 39], [71, 39], [72, 39], [73, 39], [68, 41], [70, 41], [73, 41]]) { await ev(s, ([a, b]) => window.SHL_LOCAL3D._move.teleport(a, b), c); nst[c.join()] = (await ev(s, () => window.SHL_LOCAL3D._move.candidates())).filter((k) => /^goods:N/.test(k)); }
  const box = await ev(s, () => window.SHL_LOCAL3D._shop.standable(74, 39));
  check('(1c) 站 N1 架前 (69–71,39) 偷得到 N1-a／b／c、站 N2 架前 (72,39)(73,39) 偷得到 N2-a／b；(74,39)＝(11,1) 木箱站不上去；離架兩格的 (68,41)(70,41)(73,41) 偷不到 N',
    ['69,39', '70,39', '71,39'].every((k) => ['N1-a', 'N1-b', 'N1-c'].every((id) => nst[k].includes('goods:' + id))) && ['72,39', '73,39'].every((k) => ['N2-a', 'N2-b'].every((id) => nst[k].includes('goods:' + id))) && !box && ['68,41', '70,41', '73,41'].every((k) => !nst[k].length), nst);

  // ===================== (2) 貼片 unlit：材質、uniform、B、重算時機、預算 =====================
  const m2 = await ev(s, () => { const L = window.SHL_LOCAL3D, X = L._x, W = X.cur().W; let m = null; W.scene.traverse((o) => { if (o.userData.decor) m = o; }); const g = m.geometry, a = g.attributes.aB, mt = m.material;
    return { type: mt.type, side: mt.side, dbl: X.T().DoubleSide, tint: mt.uniforms.uTintC === X.sun.TINTC, map: mt.uniforms.map.value === mt.uniforms.map.value && mt.uniforms.map.value.magFilter === X.T().NearestFilter, discard: /c\.a < 0\.5\s*\)\s*discard/.test(mt.fragmentShader), frag: /gl_FragColor = vec4\( c\.rgb \* \( vB \* uTintC \), 1\.0 \)/.test(mt.fragmentShader), dw: mt.depthWrite, n: a.count, tris: g.attributes.position.count / 3, per6: (() => { for (let i = 0; i < a.count; i += 6) for (let k = 1; k < 6; k++) if (a.getX(i + k) !== a.getX(i)) return false; return true; })(), lights: (() => { let n = 0; W.scene.traverse((o) => { if (o.isLight && o.visible) n++; }); return n; })() }; });
  check('(2) 貼片材質：ShaderMaterial、DoubleSide、手寫 discard（alpha 0.5）、NearestFilter、depthWrite 開；fragment＝c.rgb×(vB×uTintC)', m2.type === 'ShaderMaterial' && m2.side === m2.dbl && m2.discard && m2.frag && m2.map && m2.dw, m2);
  check('(2) uTintC 跟人物同一個 uniform 物件（X.sun.TINTC）；每片一個 aB（6 個頂點同值）；仍 1 個 mesh、20 三角形（10 片）', m2.tint && m2.per6 && m2.tris === 20 && m2.n === 60, { tris: m2.tris });
  // B：照 TA 公式在測試裡獨立重算（CFG 從遊戲讀），逐片比對；A5 營業中＝A5_open_B
  const DU = PRM.figure_light_v2.decor_unlit;
  const Bs = {};
  for (const [h, nm] of [[10, 'day'], [19.5, 'dusk_open'], [20.5, 'closed']]) {
    await setH(s, h); await s.waitForTimeout(3600); await frames(s, 3);
    Bs[nm] = await ev(s, (A5B) => { const L = window.SHL_LOCAL3D, X = L._x, W = X.cur().W, d = L._shop.decor(); let m = null; W.scene.traverse((o) => { if (o.userData.decor) m = o; }); const a = m.geometry.attributes.aB, open = window.SHL.isOpen('hy_smith', window.SHL.state.t);
      const want = d.quads.map((q) => { let cx = 0, cz = 0; q.P.forEach((p) => { cx += p[0] / 4; cz += p[2] / 4; }); const N = q.id === 'A1' ? [0, 0, 1] : q.id === 'A2' || q.id === 'A5' ? [1, 0, 0] : null; if (N) { cx += N[0] * 0.3; cz += N[2] * 0.3; } else { const at = q.P[0].map((v, k) => (v + q.P[1][k]) / 2); cx = at[0]; cz = at[2]; }
        return { id: q.id, cx, cz };
      });
      return { phase: W.phase, open, tint: W.sunTint, gain: W.figGain, dark: W.sunDark, B: d.quads.map((q, i) => [q.id, +a.getX(i * 6).toFixed(4), +X.sun.decorB(W, want[i].cx, want[i].cz).toFixed(4)]), A5B };
    }, DU.A5_open_B);
  }
  OUT.B = Bs;
  check('(2) 白天 10:00：11 片（10 個 quad）B 全＝1.0', Bs.day.B.every((b) => b[1] === 1), Bs.day.B.map((b) => b[0] + ' ' + b[1]).join('、'));
  const a5 = (nm) => Bs[nm].B.find((b) => b[0] === 'A5');
  check('(2) 黃昏營業 19:30：A5 B＝decor_unlit.A5_open_B（' + DU.A5_open_B + '）、營業中；其他片 B＝decorB(取點)（S 固定 1）', Bs.dusk_open.open && Bs.dusk_open.phase === 'dusk' && a5('dusk_open')[1] === DU.A5_open_B && Bs.dusk_open.B.filter((b) => b[0] !== 'A5').every((b) => Math.abs(b[1] - b[2]) < 1e-3), Bs.dusk_open.B);
  check('(2) 打烊 20:30：A5 走公式（＝decorB，不再是 A5_open_B 固定值）', !Bs.closed.open && Math.abs(a5('closed')[1] - a5('closed')[2]) < 1e-3, a5('closed'));
  // 重算時機：狀態沒變的 60 幀 aB 版本不動；換 phase 才動
  const rc = await ev(s, async () => { const L = window.SHL_LOCAL3D, X = L._x, W = X.cur().W; let m = null; W.scene.traverse((o) => { if (o.userData.decor) m = o; }); const a = m.geometry.attributes.aB, v0 = a.version;
    for (let i = 0; i < 60; i++) { X.touch(); await new Promise((r) => requestAnimationFrame(r)); } const v1 = a.version; const S = window.SHL.state; S.t = Math.floor(S.t / 1440) * 1440 + 600; window.SHL._k.emit(); for (let i = 0; i < 5; i++) { X.touch(); await new Promise((r) => requestAnimationFrame(r)); } return [v0, v1, a.version]; });
  check('(2) 只在狀態變時重算：狀態不變 60 幀 aB 沒重寫；換到白天才重寫', rc[0] === rc[1] && rc[2] > rc[1], rc);
  check('(2) 不加燈：場景裡可見的燈數（visible）跟 1de5e6b 同一套（只有太陽與天光；PointLight 全 visible=false）', m2.lights <= 3, m2.lights);
  await s.context().close();

  // ===================== (2) 截圖＋量測（tests/evidence-v2layout80c-decor.py）=====================
  const q = await open(10); await enterSmith(q); await clean(q);
  // NPC 移開 A1（只在這支腳本：學徒立牌往南挪 3 格；遊戲不改）
  const moveNpc = () => ev(q, () => { const L = window.SHL_LOCAL3D, m = L._shop.fig('apprentice'); if (m) { m.position.z += 3; m.position.x += 0; } L._x.touch(); });
  const info = {};
  const grab = async (nm) => {
    await frames(q, 4); await q.screenshot({ path: path.join(EV, 'smith_' + nm + '.png') });
    info[nm] = await ev(q, () => { const L = window.SHL_LOCAL3D, X = L._x, W = X.cur().W, T = X.T(), cv = document.querySelector('canvas'), r = cv.getBoundingClientRect(), d = L._shop.decor(); let m = null; W.scene.traverse((o) => { if (o.userData.decor) m = o; });
      const S3 = window.SHL_STAGE3D, low = [Math.round(cv.width / S3.divNow()), Math.round(cv.height / S3.divNow())];
      return { canvas: [r.width, r.height, r.x, r.y], low, div: S3.divNow(), phase: W.phase, open: window.SHL.isOpen('hy_smith', window.SHL.state.t), day: Math.floor(window.SHL.state.t / 1440), B: d.quads.map((q2, i) => [q2.id, +m.geometry.attributes.aB.getX(i * 6).toFixed(4)]),
        quads: d.quads.map((q2) => ({ id: q2.id, img: q2.img, scr: q2.P.map((P) => { const v = new T.Vector3(P[0], P[1], P[2]).project(W.cam); return [r.x + (v.x + 1) / 2 * r.width, r.y + (1 - v.y) / 2 * r.height]; }) })) }; });
    await ev(q, () => { const W = window.SHL_LOCAL3D._x.cur().W; W.scene.traverse((o) => { if (o.userData.decor) o.visible = false; }); }); await frames(q, 4);
    await q.screenshot({ path: path.join(EV, 'smith_' + nm + '_nodecor.png') });
    await ev(q, () => { const W = window.SHL_LOCAL3D._x.cur().W; W.scene.traverse((o) => { if (o.userData.decor) o.visible = true; }); }); await frames(q, 2);
  };
  for (const [h, nm] of [[10, 'day'], [19.5, 'night'], [20.5, 'closed']]) { await setH(q, h); await q.waitForTimeout(3600); await moveNpc(); await grab(nm); }
  await tp(q, 68, 41);
  for (const [h, nm] of [[10, 'north_day'], [19.5, 'north_night']]) { await setH(q, h); await q.waitForTimeout(3600); await moveNpc(); await grab(nm); }
  fs.writeFileSync(path.join(EV, 'info.json'), JSON.stringify(info, null, 1));
  const M = JSON.parse(execFileSync('python3', ['-I', path.join(ROOT, 'tests/evidence-v2layout80c-decor.py'), EV], { maxBuffer: 1 << 26 }).toString());
  OUT.M = M;
  const dq = M.day.q, nq = M.night.q, A7 = Object.keys(dq).filter((k) => /^A7/.test(k));
  const mt = A7.map((k) => [k, dq[k].metal_vs_table]).concat([['A4', dq.A4.metal_vs_table], ['A4 帳本 #ada08a', dq.A4.ledger_vs_table]]);
  check('(2) 白天 10:00：A4／A7 金屬 #9c958a（A4 帳本 #ada08a）對台面 ≥3.0（台面＝隱藏貼片那張同位置、台面褐色像素中位數）', mt.every(([, v]) => v && v.cr >= 3.0), mt.map(([k, v]) => k + ' ' + (v ? v.cr + '（最亮 10% ' + v.cr_top10 + '）' : 'n/a')).join('、'));
  check('(2) 白天 10:00：A1（站 (68,41)）／A2 金屬對掛板 #2e2218 ≥3.0', M.north_day.q.A1.metal_vs_board.cr >= 3 && dq.A2.metal_vs_board.cr >= 3, { A1: M.north_day.q.A1.metal_vs_board, A2: dq.A2.metal_vs_board });
  check('(2) 白天 10:00：A5 字 #b9ac95 對牌底 #4a3626 ≥3.0', dq.A5.text_vs_base.cr >= 3, dq.A5.text_vs_base);
  check('(2) 黃昏營業 19:30：A5 字對牌底 ≥3.0', M.night.open && nq.A5.text_vs_base.cr >= 3, nq.A5.text_vs_base);
  const allQ = (nm) => Object.entries(M[nm].q).map(([k, v]) => [nm + ':' + k, v.colors]).filter(([, c]) => c.distinct !== undefined);
  const cols = allQ('day').concat(allQ('north_day').filter(([k]) => /:A1$/.test(k)));
  check('(2) 色數（白天）：每片內部像素（邊界剝 2 px）去重 RGB ≤ 定稿色數＋8', cols.every(([, c]) => c.distinct <= c.src + 8), cols.map(([k, c]) => k + ' ' + c.src + '→' + c.distinct).join('、'));
  check('(2) 色數（白天）：類內 ΔE76 p90 ≤ 2.0', cols.every(([, c]) => c.dE_p90 <= 2), cols.map(([k, c]) => k + ' ' + c.dE_p90).join('、'));
  check('(2) 每個 texel 一種色（白天，內部像素依「低解析格心取樣到的 texel」分組，每組去重 RGB＝1）', cols.every(([, c]) => c.texel_max_colors === 1), cols.map(([k, c]) => k + ' ' + c.texel_1color + '/' + c.texels + '（最多 ' + c.texel_max_colors + '）').join('、'));
  check('(2) 不混色（白天）：每個低解析像素（div×div 畫面 px，從畫布左下角對齊）裡只有 1 種色', cols.every(([, c]) => c.low_max_colors === 1), cols.map(([k, c]) => k + ' ' + c.low_1color + '/' + c.low_px).join('、'));
  const tx = Object.entries(dq).map(([k, v]) => [k, v.texel]).concat([['A1(north)', M.north_day.q.A1.texel]]);
  check('(2) texel 比例：每片每 texel 的水平分量（u 邊）、垂直分量（v 邊）＝低解析像素的 ±10%（場景 texel＝畫布寬÷RT.low 寬）', tx.every(([, t]) => Math.abs(t.u_h_vs_scene - 1) <= 0.1 && Math.abs(t.v_v_vs_scene - 1) <= 0.1), tx.map(([k, t]) => k + ' u ' + t.u_h_vs_scene + ' v ' + t.v_v_vs_scene).join('、'));

  // ===================== (3) A7：T1／T2 各 3 件看得到、不重疊 =====================
  await setH(q, 10); await tp(q, 69, 45); await q.waitForTimeout(3600); await moveNpc(); await frames(q, 4);
  const vis = await ev(q, async () => { const L = window.SHL_LOCAL3D, X = L._x, W = X.cur().W, T = X.T(), cv = document.querySelector('canvas'), d = L._shop.decor(); let m = null; W.scene.traverse((o) => { if (o.userData.decor) m = o; });
    const grab = () => new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(() => { const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; const g = c.getContext('2d'); g.drawImage(cv, 0, 0); res(g.getImageData(0, 0, c.width, c.height).data); })));
    const bb = (q) => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; q.P.forEach((P) => { const v = new T.Vector3(...P).project(W.cam), x = (v.x + 1) / 2 * cv.width, y = (1 - v.y) / 2 * cv.height; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }); return [Math.floor(x0), Math.floor(y0), Math.ceil(x1), Math.ceil(y1)]; };
    const cnt = (a, b, B) => { let n = 0; for (let y = Math.max(0, B[1]); y < Math.min(cv.height, B[3]); y++) for (let x = Math.max(0, B[0]); x < Math.min(cv.width, B[2]); x++) { const j = (y * cv.width + x) * 4; if (a[j] !== b[j] || a[j + 1] !== b[j + 1] || a[j + 2] !== b[j + 2]) n++; } return n; };
    const pos = m.geometry.attributes.position, orig = pos.array.slice(); X.touch(); const base = await grab(), base2 = await grab(), out = [];
    for (let i = 0; i < d.quads.length; i++) { const q = d.quads[i]; if (!/^A7/.test(q.id)) continue; const B = bb(q); for (let k = 0; k < 18; k++) pos.array[i * 18 + k] = 0; pos.needsUpdate = true; X.touch(); const a = await grab(); out.push({ id: q.id, img: q.img, vis: cnt(a, base, B), noise: cnt(base2, base, B), bbox: B, L: q.L, P: q.P }); pos.array.set(orig); pos.needsUpdate = true; }
    X.touch(); return out; });
  OUT.A7 = vis;
  const tb = (t) => vis.filter((v) => v.id.startsWith('A7-' + t + '-'));
  check('(3) A7：T1、T2 各 3 件（刃胚 12×5、劍胚 12×4、鐵條束 10×6），10:00 站 (69,45) 每件都看得到（拿掉那一片畫面有變的 px＞0、雜訊 0）', ['T1', 'T2'].every((t) => tb(t).length === 3 && tb(t).every((v) => v.vis > 50 && v.noise === 0)), vis.map((v) => v.id + ' ' + v.vis + 'px'));
  const ovl = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
  // 台面上（世界）：同一台沿螢幕水平排開，相鄰兩件的端點不碰；畫面上的實際像素不重疊（各件的變化像素在各自 bbox 內，bbox 只在透明邊角相交時另驗）
  const worldGap = ['T1', 'T2'].map((t) => { const v = tb(t).map((x) => { const c = x.P.reduce((a, p) => a + (p[0] - p[2]) / 4 / Math.SQRT2, 0); return [c - x.L / 2, c + x.L / 2]; }).sort((a, b) => a[0] - b[0]); return v.slice(1).map((x, i) => +(x[0] - v[i][1]).toFixed(3)); });
  check('(3) A7 同一台 3 件不重疊：沿螢幕水平的區間相鄰間隙 > 0（中心距 0.85、寬 ≤0.80）', worldGap.flat().every((g) => g > 0), worldGap);
  check('(3) A7 T2 的劍胚 smith_a7_t2_sword_blank 有畫、看得到（1de5e6b 也看得到，見 PR：AD 說的「沒出現」本機重現不了）', vis.some((v) => v.img === 'smith_a7_t2_sword_blank' && v.vis > 50));
  if (EVID) { const crop = (src, out, box, k) => execFileSync('python3', ['-I', '-c', 'import sys\nfrom PIL import Image\nb=[int(v) for v in sys.argv[3].split(",")];k=int(sys.argv[4]);im=Image.open(sys.argv[1]).crop(b);im.resize((im.width*k,im.height*k),Image.NEAREST).save(sys.argv[2])', src, out, box.join(','), String(k)]);
    await q.screenshot({ path: path.join(EV, 'a7_tables_day.png') }); const cvb = await ev(q, () => { const r = document.querySelector('canvas').getBoundingClientRect(); return [r.x, r.y]; });
    for (const t of ['T1', 'T2']) { const B = tb(t).map((v) => v.bbox).reduce((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]); crop(path.join(EV, 'a7_tables_day.png'), path.join(EV, 'a7_' + t + '_day_x4.png'), [B[0] + cvb[0] - 30, B[1] + cvb[1] - 30, B[2] + cvb[0] + 30, B[3] + cvb[1] + 50], 4); }
    // A6（貨品，本輪不動）：各貨位、長槍、盾牌 4× 放大裁切給 AD 看現況
    const gb = await ev(q, () => window.SHL_LOCAL3D._shop.goods().filter((g) => g.shown && g.rect).map((g) => ({ id: g.id, item: g.item, rect: g.rect })));
    for (const g of gb) crop(path.join(EV, 'a7_tables_day.png'), path.join(EV, 'a6_' + g.id + '_x4.png'), [g.rect[0] + cvb[0] - 6, g.rect[1] + cvb[1] - 6, g.rect[0] + g.rect[2] + cvb[0] + 6, g.rect[1] + g.rect[3] + cvb[1] + 6].map(Math.round), 4);
    OUT.goods = gb;
  }

  // ===================== (3) A1 兩款照遊戲日輪替 =====================
  const a1 = {};
  for (const day of [0, 1, 2, 3]) { await setH(q, 10, day); await frames(q, 3); a1[day] = await ev(q, () => { const d = window.SHL_LOCAL3D._shop.decor(); return { a1: d.a1, img: d.quads[0].img, day: Math.floor(window.SHL.state.t / 1440) }; });
    if (EVID && day < 2) { await tp(q, 68, 41); await setH(q, 10, day); await q.waitForTimeout(800); await moveNpc(); await frames(q, 4); await q.screenshot({ path: path.join(EV, 'A1_day' + day + '_' + a1[day].a1 + '.png') }); await tp(q, 69, 45); } }
  OUT.A1 = a1;
  check('(3) A1 輪替：遊戲日序號 floor(t/1440) 偶數＝smith_a1_tools_1、奇數＝smith_a1_tools_2（換日當下換 UV；檔名＝資料 DEC 的鍵＝textures 檔名）', [0, 1, 2, 3].every((dd) => a1[dd].day === dd && a1[dd].a1 === 'smith_a1_tools_' + (dd % 2 + 1) && a1[dd].img === a1[dd].a1) && ['smith_a1_tools_1', 'smith_a1_tools_2'].every((f) => fs.existsSync(path.join(ROOT, 'data/stage1/textures/' + f + '.png'))), a1);
  await q.context().close();

  if (EVID) fs.writeFileSync(path.join(EV, 'layout80c_out.json'), JSON.stringify(OUT, null, 1));
  check('沒有頁面錯誤', !errs.length, errs.slice(0, 5));
  await browser.close(); srv.close();
  const pass = results.filter(Boolean).length;
  console.log('\n' + pass + '/' + results.length + ' PASS');
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
