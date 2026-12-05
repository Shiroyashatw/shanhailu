/* 《山海錄》v2 大關② gdtown2（PR #58；?art=3e、80×96）驗收：版面 v2.0.6、稅卡灶台／藥爐（3D、擋格、鎮內烹食面板／藥爐面板）、營地 8 件讀 JSON、營地光源靜態、與 layout80c 不衝突。
 * 用法：node tests/e2e-v2gdtown2.js　（SHL_EVID=1 另寫 docs/evidence/v2-gdtown2/：wild_vs_town.json／.txt、截圖、gdtown2_out.json）
 * 依據：town-v2-80x96.json v2.0.6、HANDOFF-engineer.md §0-gdtown、製作人 2026-12-03 18:5x 範圍。 */
'use strict';
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const { serve, ROOT } = require('./lib-serve');
const GT = require('./lib-gdtown'), LL = require('./lib-layout80c');
const EV = path.join(ROOT, 'docs/evidence/v2-gdtown2'), EVID = !!process.env.SHL_EVID;
if (EVID) fs.mkdirSync(EV, { recursive: true });
const results = [], OUT = {};
const check = (name, ok, detail) => { results.push(!!ok); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : '')); };
const noProbe = () => { let v; Object.defineProperty(window, 'SHL_STAGE3D', { configurable: true, get: () => v, set: (x) => { x.probe = () => {}; v = x; } }); };
const J = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8')), eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// tafix：data 換成 v2.0.7；這支測的是 gdtown2 那次同步（2.0.5→2.0.6），改讀 v2.0.6 複本（ae8a9ec 逐位元），斷言不動
const LY = J('docs/handoff/gdtown2/ref/town-v2-80x96.json'), OLD = J('docs/handoff/layout80c/ref/town-v2-80x96.json');
const IA = (id) => LY.interactables.find((q) => q.id === id), PRP = (id) => LY.props.find((q) => q.id === id);
const CAMP8 = ['gd12', 'gd11'].flatMap((s) => ['fire', 'wood', 'look', 'track0'].map((k) => s + ':' + k));
const STOVES = [['gd11:cookstove', 'gd11_cookstove', [70, 89], [70, 88], 0.78, 68], ['gd11:medstove', 'gd11_medstove', [67, 92], [68, 92], 0.92, 124]];
const H_TOL = 0.05;   // 高度容差（世界單位）

// ===================== (1) 版面同步 v2.0.6（Node）=====================
{
  check('(1) data/stage1/town-v2-80x96.json version 2.0.6；ref 舊版 2.0.5', LY.version === '2.0.6' && OLD.version === '2.0.5');
  const diff = []; const walk = (a, b, p) => { if (eq(a, b)) return; if (a && b && typeof a === 'object' && typeof b === 'object' && Array.isArray(a) === Array.isArray(b)) new Set(Object.keys(a).concat(Object.keys(b))).forEach((k) => walk(a[k], b[k], p + '/' + k)); else diff.push(p); };
  walk(OLD, LY, ''); OUT.diffTop = Array.from(new Set(diff.map((p) => p.split('/')[1])));
  check('(1) v2.0.5→2.0.6 只差 version、generated、basis、camp_3d、interactables、props、occupancy、shadow（casters）', OUT.diffTop.every((k) => ['version', 'generated', 'basis', 'camp_3d', 'interactables', 'props', 'occupancy', 'shadow'].includes(k)), OUT.diffTop);
  const occ = []; OLD.occupancy.forEach((row, r) => [...row].forEach((ch, c) => { if (LY.occupancy[r][c] !== ch) occ.push([c, r, ch, LY.occupancy[r][c]]); }));
  check('(1) occupancy 只變 2 格：(70,89)、(67,92) 由「.」變「p」', eq(occ, [[70, 89, '.', 'p'], [67, 92, '.', 'p']]), occ);
  const oldIds = OLD.interactables.map((q) => q.id), keep = OLD.interactables.every((q) => { const n = IA(q.id); return n && eq(n.cell, q.cell) && eq(n.world, q.world) && n.name === q.name; });
  check('(1) 既有 interactables 全部還在、cell／world／名字不變（含 gd11:act_look (72,84)）；新增只有 gd11:cookstove、gd11:medstove', keep && eq(LY.interactables.map((q) => q.id).filter((id) => !oldIds.includes(id)), ['gd11:cookstove', 'gd11:medstove']) && eq(IA('gd11:act_look').cell, [72, 84]));
  const F = ['footprint', 'height', 'cast_shadow', 'blocks_move', 'scale', 'mesh_size', 'tris_unlit'];
  check('(1) 營地 8 件補了 ' + F.join('／'), CAMP8.every((id) => F.every((f) => IA(id)[f] !== undefined)));
  const sh = Object.keys(LY.shadow).filter((k) => !eq(LY.shadow[k], OLD.shadow[k])), cAdd = LY.shadow.casters.filter((q) => !OLD.shadow.casters.some((o) => o.id === q.id)).map((q) => q.id);
  OUT.shadowDiff = { keys: sh, casterAdds: cAdd };
  check('(1)(6) shadow 只多了 casters 10 筆（營地 8＋灶台、藥爐；舊的 casters 與其他欄位不變）——任務說 shadow 應無差，列為矛盾', eq(sh, ['casters']) && cAdd.length === 10 && OLD.shadow.casters.every((o) => eq(o, LY.shadow.casters.find((q) => q.id === o.id))), OUT.shadowDiff);
  const wk = LL.walkable(LY), d0 = LL.bfs(LY, LY.spawn[0].cell); let unreach = 0; LY.occupancy.forEach((row, r) => [...row].forEach((ch, c) => { if ('.s'.includes(ch) && !d0.has(c + ',' + r)) unreach++; }));
  OUT.walk = { occupancy: wk, selfCheck: LY.self_check.walkable, validate: J('docs/handoff/gdtown2/town-v2-validate.json').checks.walkable_cells, unreach };
  check('(1) 可走格（occupancy 的 . 與 s）6161→6159；town-v2-validate walkable_cells 6159；從出生點不可達 0', wk === 6159 && LL.walkable(OLD) === 6161 && OUT.walk.validate === 6159 && unreach === 0, OUT.walk);
  console.log('INFO  (1) JSON self_check.walkable 仍寫 ' + LY.self_check.walkable + '（v2.0.6 沒更新）；驗收照 occupancy 實數 6159');
  check('(1) 巡邏環線圈長 184', LL.patrolLen(LY) === 184 && LY.guards.patrol.loop_cells === 184);
  const csv = fs.readFileSync(path.join(ROOT, 'docs/handoff/gdtown2/town-v2-paths.csv'), 'utf8').trim().split(/\r?\n/).map((l) => l.split(',')), got = LL.paths(LY, csv);
  const bad = got.filter((r, i) => r.join() !== csv[i + 1].join()), old = fs.readFileSync(path.join(ROOT, 'docs/handoff/layout80c/town-v2-paths.csv'), 'utf8').trim().split(/\r?\n/);
  OUT.paths = { rows: got.length, bad, got };
  check('(1) town-v2-paths.csv：4 向最短路重算 48 列 × 8 起點，逐格與 docs/handoff/gdtown2 的 csv 相同', got.length === 48 && !bad.length, bad.slice(0, 3));
  const nw = csv.filter((r) => /stove$/.test(r[0]));
  check('(1) 既有 46 列與 layout80c 的 csv 逐格相同；新增兩列＝灶台、藥爐（出生點 4／10、進城點 46／48）', eq(csv.filter((r) => !/stove$/.test(r[0])).map((r) => r.join()), old) && eq(nw.map((r) => r.slice(0, 3)), [['gd11:cookstove', '4', '46'], ['gd11:medstove', '10', '48']]), nw.map((r) => r.join()));
  for (const k of ['terraces', 'lamps', 'heightmap', 'guards', 'buildings', 'stairs', 'gather_zones']) check('(6) v2.0.5→2.0.6 ' + k + ' 沒有差異', eq(OLD[k], LY[k]));
  check('(6) terraces.T2.edge_treatment 沒有差異；JSON 沒有 interior 欄（兩版都沒有）', eq(OLD.terraces.find((t) => t.id === 'T2').edge_treatment, LY.terraces.find((t) => t.id === 'T2').edge_treatment) && !('interior' in LY) && !('interior' in OLD));
}

// ===================== (2) 灶台、藥爐的版面（Node）=====================
{
  for (const [iid, pid, fp, ap, h] of STOVES) {
    const I = IA(iid), P = PRP(pid);
    check('(2) ' + pid + '：佔 (' + fp + ') 1×1、occupancy「p」、blocks_move；互動格＝approach (' + ap + ') 可走、面南、高 ' + h + '、投影開', eq([P.footprint.c0, P.footprint.r0, P.footprint.w, P.footprint.d], fp.concat([1, 1])) && LY.occupancy[fp[1]][fp[0]] === 'p' && P.blocks_move && I.blocks_move
      && eq(I.cell, ap) && eq(P.approach, ap) && '.s'.includes(LY.occupancy[ap[1]][ap[0]]) && P.facing === 'S' && P.height === h && I.height === h && P.castShadow && I.cast_shadow);
  }
  const occ = (c, r) => LY.occupancy[r][c], pf = LY.props.filter((q) => /stove$/.test(q.id)).map((q) => q.footprint);
  check('(2) 官道 r85–87：兩件都不佔格；r85–87 的 occupancy 跟 v2.0.5 一樣', pf.every((f) => f.r0 > 87 || f.r0 + f.d - 1 < 85) && [85, 86, 87].every((r) => LY.occupancy[r] === OLD.occupancy[r]));
  const r88 = [...LY.occupancy[88]].map((ch, c) => c).filter((c) => '.s'.includes(OLD.occupancy[88][c])), w2 = r88.filter((c) => !'.s'.includes(occ(c, 87)) && !'.s'.includes(occ(c, 89)));
  check('(2) r88：v2.0.5 可走的格全部仍可走（' + r88.length + ' 格）；每格往北（r87）或往南（r89）至少再一格可走＝寬 ≥2', r88.every((c) => '.s'.includes(occ(c, 88))) && !w2.length, w2);
  const d = LL.bfs(LY, LY.spawn[0].cell), gat = LY.gather_zones.flatMap((z) => z.gather_points.map((g) => g.approach));
  check('(2) 採集格 ' + gat.length + ' 個、營地 8 件互動格、灶台／藥爐站位：都可走、從出生點走得到', gat.concat(CAMP8.map((id) => IA(id).cell), STOVES.map((s) => s[3])).every((q) => d.has(q.join())));
}

// ===================== (3) 荒野 vs 鎮內：gdtown 19 動作＋灶台／藥爐 11 動作，種子 1–12（Node）=====================
const SEEDS = Array.from({ length: 12 }, (_, i) => i + 1);
{
  const all = [];
  GT.acts().concat(GT.acts2()).forEach((a) => {
    const rs = SEEDS.map((sd) => GT.compare(a, sd)); all.push(...rs);
    if (!/cookstove|medstove/.test(a.id)) return;   // 舊 19 動作的逐條在 e2e-v2gdtown；這裡只彙整
    const backOk = rs.every((r) => r.end.town[0] === 'town' && r.end.town[1] === 'huiyao' && r.end.wild[1] === a.site);
    // stoveC：C 之後鎮內＝設施（不用火、藥爐、水囊），這 4 項鎮內本來就跟野外不同；逐項（野外對 f06b75e、鎮內扣項）在 e2e-v2stoveC
    if (a.c) return check('(3) ' + a.id + '：stoveC 後鎮內與野外不同（鎮內能用）；種子 1–12 鎮內入口成功、關面板後回到灰窯街上', rs.every((r) => r.ok && (!r.logSame || r.diff.length)) && backOk, { wild: rs[0].logs.join(' / '), town: rs[0].townLogs.join(' / '), diff: rs[0].diff.map((d) => d.k).slice(0, 4) });
    const bad = rs.filter((r) => !(r.ok && r.logSame && r.rngSame && !r.diff.length));
    check('(3) ' + a.id + '：種子 1–12 荒野＝鎮內（日誌字、狀態差、S.rng 取值序列；排除 ' + GT.EXCL.join('／') + '）；關面板後回到灰窯街上', !bad.length && backOk, bad.length ? bad.map((r) => ({ seed: r.seed, ok: r.ok, log: r.logSame, rng: r.rngSame, diff: r.diff.slice(0, 3) })) : { rng: rs.map((r) => r.nRng[0]).join(','), changed: rs[0].changed, log: rs[0].logs.join(' / ').slice(0, 120) });
  });
  const old = all.filter((r) => !/cookstove|medstove/.test(r.id)), exK = new Set(all.flatMap((r) => r.excluded.map((x) => x.k)));
  check('(3) gdtown 既有動作 ' + old.length + ' 次（19 動作 × 12）仍全部一致', old.length === 228 && old.every((r) => r.ok && r.logSame && r.rngSame && !r.diff.length));
  // stoveC：舊斷言「全部 360 次」→ 扣掉 C 刻意不同的 4 項 × 12＝312 次
  const cIds = new Set(GT.acts2().filter((a) => a.c).map((a) => a.id)), same = all.filter((r) => !cIds.has(r.id));
  check('(3) C 不影響的 ' + same.length + ' 次只有排除欄位有差（' + Array.from(exK).sort().join('、') + '）', same.length === 312 && same.every((r) => !r.diff.length) && Array.from(exK).every((k) => GT.EXCL.some((e) => k === e || k.startsWith(e + '.'))));
  if (EVID) {
    fs.writeFileSync(path.join(EV, 'wild_vs_town.json'), JSON.stringify(all.map((r) => ({ id: r.id, seed: r.seed, ok: r.ok, logSame: r.logSame, rngSame: r.rngSame, nRng: r.nRng, fought: r.fought, diff: r.diff, excluded: r.excluded, end: r.end, changed: r.changed, logs: r.logs })), null, 1));
    const L = ['# 荒野 vs 鎮內（tests/lib-gdtown.js acts＋acts2；種子 1–12；起始第 1 日 18:00、晴；排除 ' + GT.EXCL.join('、') + '）', '# 欄：動作｜種子｜鎮內入口成功｜日誌一樣｜亂數序列一樣（荒野／鎮內取值次數）｜非排除欄位差｜狀態變了幾欄｜結束場景（荒野→鎮內）｜日誌'];
    all.forEach((r) => L.push([r.id, r.seed, r.ok ? 1 : 0, r.logSame ? 1 : 0, (r.rngSame ? 1 : 0) + '(' + r.nRng.join('/') + ')', r.diff.length, r.changed, r.end.wild.join(',') + '→' + r.end.town.join(','), r.logs.join(' / ').replace(/\|/g, '｜')].join('|')));
    const ids = Array.from(new Set(all.map((r) => r.id)));
    L.push('', '# 彙整（動作｜一致次數／12）'); ids.forEach((id) => { const rs = all.filter((r) => r.id === id); L.push(id + '|' + rs.filter((r) => r.ok && r.logSame && r.rngSame && !r.diff.length).length + '/' + rs.length); });
    fs.writeFileSync(path.join(EV, 'wild_vs_town.txt'), L.join('\n') + '\n');
  }
  // 面板開著時不回鎮；關了才回（sites.js back）
  const { W, G } = require(path.join(ROOT, 'tools/audit_lib')).fresh(5), S = G.state; S.scene = 'town'; S.loc = 'huiyao'; S.townTab = null;
  const ok = W.SHL_SITES.atSite('gd11', (g) => g.openCraft('peng')), held = [S.scene, S.loc, S.overlay, !!S.siteHome];
  G.setOverlay(S.overlay); const back = [S.scene, S.loc, S.overlay, S.siteHome];
  check('(3) 灶台：烹食面板開著時留在稅卡情境（wild、gd11）；關面板就回灰窯街上', ok && eq(held, ['wild', 'gd11', 'cook', true]) && eq(back, ['town', 'huiyao', null, null]), { held, back });
  S.overlay = 'bag'; W.SHL_SITES.atSite('gd11', (g) => g.gatherWood()); const other = [S.scene, S.loc]; S.overlay = null;
  check('(3) 只有烹食／藥爐（工作台）面板會留住；其他浮層開著做完動作照舊回鎮', eq(other, ['town', 'huiyao']), other);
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
  const setH = async (p, h) => { await ev(p, (h) => { const S = window.SHL.state; S.t = Math.floor(S.t / 1440) * 1440 + Math.round(h * 60); window.SHL_TIME._force({ wx: 'clear' }); window.SHL._k.emit(); }, h); await p.waitForTimeout(500); };
  const until = async (p, f, ms, a) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await p.evaluate(f, a)) return true; await p.waitForTimeout(100); } return false; };
  const tp = async (p, c, r) => { await ev(p, ([c, r]) => { window.SHL_LOCAL3D._move.teleport(c, r); window.SHL._k.emit(); }, [c, r]); await p.waitForTimeout(400); };
  const shot = async (p, name) => { if (EVID) await p.screenshot({ path: path.join(EV, name.replace(/:/g, '-') + '.png') }); };
  const p = await open(10);

  // ===================== (2) 3D、碰撞、三角形 =====================
  const E1 = await ev(p, () => { const E = window.SHL_LOCAL3D._e3, A = window.SHL_STAGE3D_DATA.AREA.huiyao; let n = 0; for (let r = 0; r < 96; r++) for (let c = 0; c < 80; c++) if (E.walkable(c, r)) n++;
    return { n, cfg: window.SHL_LOCAL3D._x.v2.CFG.map.walkable, w: [E.walkable(70, 89), E.walkable(67, 92), E.walkable(70, 88), E.walkable(68, 92)], props: A.props.filter((q) => /stove$/.test(q[0])) }; });
  check('(2) 遊戲可走格 6159＋稅卡換場景格 3＝6162；CFG.map.walkable 6159；(70,89)、(67,92) 不可走，站位可走', E1.n === 6162 && E1.cfg === 6159 && eq(E1.w, [false, false, true, true]), E1);
  check('(2) 兩件擺在 JSON 佔地中心：灶台 (30.5, 41.5)、藥爐 (27.5, 44.5)', eq(E1.props, [['cookstove', 30.5, 41.5], ['medstove', 27.5, 44.5]]), E1.props);
  // 碰撞：從站位往家具那格走＝走不進去（點地、WASD 都只看 occupancy）
  for (const [, , fp, ap] of STOVES) {
    await tp(p, ap[0], ap[1]);
    const r = await ev(p, (fp) => { const M = window.SHL_LOCAL3D._move, ok = M.goTo([fp]); return { ok: !!ok, cell: M.pcCell() }; }, fp); await p.waitForTimeout(1200);
    const c2 = await ev(p, () => window.SHL_LOCAL3D._move.pcCell());
    check('(2) 碰撞：站 (' + ap + ') 叫主角走進 (' + fp + ')＝走不進去', !eq(c2, fp), { r, after: c2 });
  }
  // 三角形、高、投影：用遊戲同一個擺件函式（SD.PROPS）單獨建一份來數
  const T3 = await ev(p, () => { const X = window.SHL_LOCAL3D._x, T = X.T(), SD = window.SHL_STAGE3D_DATA, out = {};
    ['cookstove', 'medstove'].forEach((k) => { const G = new T.Group(), M = {}, kit = { T, W: { fires: [] }, add: (m, x, y, z) => { m.position.set(x || 0, y || 0, z || 0); G.add(m); return m; }, mesh: (g, mt, cs) => { const m = new T.Mesh(g, mt); m.castShadow = cs !== false; return m; },
      matC: (key, f) => M[key] || (M[key] = f()), phong: (o) => new T.MeshPhongMaterial(o), rep: () => null, boxU: X.boxU, wood: null, dark: null };
      SD.PROPS[k](kit, [k, 0, 0], 1); let tris = 0, cast = 0, noCast = []; G.traverse((m) => { if (!m.isMesh) return; const g = m.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; if (m.castShadow) cast++; else noCast.push(m.material.emissive ? m.material.emissive.getHexString() : '?'); });
      const bb = new T.Box3().setFromObject(G); out[k] = { tris, cast, noCast, h: +(bb.max.y - bb.min.y).toFixed(3), y0: +bb.min.y.toFixed(3), fires: kit.W.fires.length }; });
    return out; });
  OUT.tris = T3;
  check('(2) 灶台三角形 ' + T3.cookstove.tris + '（TA 算 68，差 ' + (T3.cookstove.tris - 68) + '）、藥爐 ' + T3.medstove.tris + '（TA 算 124，差 ' + (T3.medstove.tris - 124) + '）', T3.cookstove.tris === 68 && T3.medstove.tris === 124, T3);
  check('(2) 高：灶台 ' + T3.cookstove.h + '（JSON 0.78）、藥爐 ' + T3.medstove.h + '（JSON 0.92），容差 ' + H_TOL + '；火口 emissive ff6a20、不投影，其他零件投影', Math.abs(T3.cookstove.h - 0.78) <= H_TOL && Math.abs(T3.medstove.h - 0.92) <= H_TOL && T3.cookstove.y0 === 0 && eq(T3.cookstove.noCast, ['ff6a20']) && eq(T3.medstove.noCast, ['ff6a20']) && T3.cookstove.cast === 3 && T3.medstove.cast === 4);
  // 場景裡真的畫了、有投影：在佔地格中心正上方的 mesh（含併批後的大 mesh 的 parts）
  const inScene = await ev(p, () => { const C = window.SHL_LOCAL3D._x.cur(), T = window.SHL_LOCAL3D._x.T(), out = {}; C.W.scene.updateMatrixWorld(true);
    [['cookstove', 30.5, 41.5], ['medstove', 27.5, 44.5]].forEach(([k, x, z]) => { let n = 0, cast = 0; const bb = new T.Box3(), c = new T.Vector3();
      C.W.scene.traverse((m) => { if (!m.isMesh || m.isInstancedMesh) return; const parts = m.geometry.userData.parts; if (parts) parts.forEach((pt) => { bb.min.set(pt[2], pt[3], pt[4]); bb.max.set(pt[5], pt[6], pt[7]); bb.applyMatrix4(m.matrixWorld); bb.getCenter(c); if (Math.abs(c.x - x) < 0.5 && Math.abs(c.z - z) < 0.5 && c.y < 1.2) { n++; if (m.castShadow) cast++; } }); });
      out[k] = { n, cast }; }); return out; });
  check('(2) 場景裡兩件都在：併批 mesh 裡落在佔地格內的零件（一個材質一段）各 3 段（磚／鍋／火口、陶／鍋／火口），投影的 2 段（火口不投）', eq(inScene, { cookstove: { n: 3, cast: 2 }, medstove: { n: 3, cast: 2 } }), inScene);
  // 日、夜：走到站位（主角會擋住家具一點，再拍一張站開 3 格的）
  if (EVID) for (const [ph, h] of [['day', 10], ['night', 22]]) { await setH(p, h); for (const [iid, , , ap] of STOVES) { const n = iid.split(':')[1]; await tp(p, ap[0], ap[1]); await p.waitForTimeout(400); await shot(p, 'stove_' + n + '_' + ph); await tp(p, ap[0] + 3, ap[1]); await p.waitForTimeout(400); await shot(p, 'stove_' + n + '_' + ph + '_view'); } }
  await setH(p, 10);

  // ===================== (4) 營地 8 件讀 JSON =====================
  const g4 = await ev(p, () => { const C = window.SHL_LOCAL3D._x.cur(), H = C.W.hit, T = window.SHL_LOCAL3D._x.T(), E = window.SHL_LOCAL3D._e3, LY = C.W.A.lay44, o = {};
    ['gd12', 'gd11'].forEach((s) => ['fire', 'wood', 'look', 'track0'].forEach((k) => { const q = H.town3[s][k], j = LY.interactables.find((x) => x.id === s + ':' + k), f = j.footprint; let cast = 0; q.g.traverse((m) => { if (m.isMesh && m.castShadow) cast++; });
      const bb = new T.Box3().setFromObject(q.g);
      o[s + ':' + k] = { cast, json: j.cast_shadow, boxH: +(q.box[4] - q.box[1]).toFixed(3), h: j.height, dx: +(q.g.position.x - (f.c0 - LY.O[0] + 0.5)).toFixed(3), dz: +(q.g.position.z - (f.r0 - LY.O[1] + 0.5)).toFixed(3), walk: E.walkable(f.c0, f.r0), blk: j.blocks_move, mesh: [+(bb.max.x - bb.min.x).toFixed(2), +(bb.max.y - bb.min.y).toFixed(2), +(bb.max.z - bb.min.z).toFixed(2)], jmesh: j.mesh_size }; }));
    return o; });
  OUT.camp8 = g4;
  for (const id of CAMP8) { const q = g4[id];
    check('(4) ' + id + '：投影 ' + (q.cast > 0) + '＝JSON cast_shadow ' + q.json + '；點擊框高 ' + q.boxH + '＝JSON height ' + q.h + '（容差 ' + H_TOL + '）；位置＝footprint 格心；不擋路（可走＝!blocks_move）', (q.cast > 0) === q.json && Math.abs(q.boxH - q.h) <= H_TOL && q.dx === 0 && q.dz === 0 && q.walk === !q.blk, q); }
  console.log('INFO  (4) mesh 外框（不強制；含火光池、柴堆溢出）：' + CAMP8.map((id) => id + ' ' + g4[id].mesh.join('×') + '（JSON ' + g4[id].jmesh.join('×') + '）').join('；'));

  // ===================== (5) 營地光源靜態 =====================
  const L5 = async () => ev(p, () => { const C = window.SHL_LOCAL3D._x.cur(), W = C.W, H = W.hit; let pl = 0, plv = 0; W.scene.traverse((o) => { if (o.isPointLight) { pl++; if (o.visible) plv++; } });
    return { camp: H.camp ? H.camp.key : null, same: H.camp ? H.camp === H.town3.gd11.fire || H.camp === H.town3.gd12.fire : null, fs: H.town3.gd11.fire.flame.scale.y, smoke: H.fx.smoke.visible, fl: W.fireLight.intensity, lights: W.A.lights.length, pl, plv, lampMs: (W.lampMs || []).length }; });
  const l0 = await L5();
  check('(5) 沒生火：H.camp 空、煙不顯示、W.fireLight 0；燈 48 盞、PointLight 全 visible=false', l0.camp === null && !l0.smoke && l0.fl === 0 && l0.lights === 48 && l0.plv === 0, l0);
  await ev(p, () => { const D = window.SHL._debug; D.addItem({ k: 'wood', n: 6 }); D.addItem({ k: 'tinder', n: 2 }); }); await tp(p, 68, 90);
  await ev(p, () => { window.SHL_LOCAL3D._camp.last = null; window.SHL_LOCAL3D._camp.go('gd11:fire', 'lightFire'); }); await until(p, () => window.SHL_LOCAL3D._camp.last, 15000); await p.waitForTimeout(800);
  const l1 = await L5(); await p.waitForTimeout(3000); const l2 = await L5();
  check('(5) 稅卡生火：H.camp＝稅卡火塘（gd11:fire）、火苗在動（' + l1.fs.toFixed(3) + '→' + l2.fs.toFixed(3) + '）、煙顯示；W.fireLight 仍 0（不開 uP1）', l1.camp === 'gd11:fire' && l1.same && l1.fs !== l2.fs && l2.smoke && l1.fl === 0 && l2.fl === 0, { l1, l2 });
  check('(5) 生火後：燈仍 48 盞、PointLight 仍全 visible=false、uLamp 沒有重烘（3 秒內 lampMs 次數 ' + l1.lampMs + '→' + l2.lampMs + '）', l2.lights === 48 && l2.plv === 0 && l2.pl === l0.pl && l2.lampMs === l0.lampMs, l2);
  OUT.light = { l0, l1, l2 };   // uP1 的強度＝W.fireLight.intensity×0.6（js/ui_local3d.js shade），上面 fl＝0 即 uP1＝0

  // ===================== (3) 鎮內灶台、藥爐：真的點框、走過去、開面板、做、關面板 =====================
  await ev(p, () => { const D = window.SHL._debug; D.addItem({ k: 'meat', n: 2 }); D.addItem({ k: 'stove', n: 1 }); D.addItem({ k: 'herb_zx', n: 2 }); D.addItem({ k: 'waterskin', n: 1 }); });
  check('(3) 鎮上點擊框 13 個（gdtown 11＋灶台、藥爐）', (await ev(p, () => document.querySelectorAll('[data-testid^="gdt-"]').length)) === 13);
  for (const [iid, , , ap, , , ov, doIt, want] of [['gd11:cookstove', 0, 0, [70, 88], 0, 0, 'cook', (G) => { G.Craft.fill('peng', 'r_ra'); G.Craft.brew('peng'); }, /製成烤肉乾糧/], ['gd11:medstove', 0, 0, [68, 92], 0, 0, 'furnace', (G) => { G.furnaceFill('r_hp'); G.furnaceBrew(); }, /製成金創藥水/]]) {
    const n = iid.split(':')[1];
    await tp(p, ap[0] + 3, ap[1]); await shot(p, 'town_' + n + '_1before');
    const box = await p.locator('[data-testid="gdt-' + iid + '"]').boundingBox();
    await ev(p, () => { window.SHL_LOCAL3D._camp.last = null; }); await p.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await until(p, () => window.SHL_LOCAL3D._camp.last, 20000); await p.waitForTimeout(800); await shot(p, 'town_' + n + '_2open');
    const o = await ev(p, () => { const S = window.SHL.state; return { last: window.SHL_LOCAL3D._camp.last, scene: S.scene, loc: S.loc, ov: S.overlay, bench: !!document.querySelector('.bench') }; });
    await ev(p, (s) => { const G = window.SHL; (0, eval)('(' + s + ')')(G); }, doIt.toString()); await p.waitForTimeout(3500); await shot(p, 'town_' + n + '_3made');
    const pre = await ev(p, () => window.SHL.state.log.map((x) => x.text));
    await ev(p, () => window.SHL.setOverlay(window.SHL.state.overlay)); await p.waitForTimeout(800); await shot(p, 'town_' + n + '_4closed');
    const c = await ev(p, () => { const S = window.SHL.state; return { scene: S.scene, loc: S.loc, ov: S.overlay, home: S.siteHome || null, cell: window.SHL_LOCAL3D._move.pcCell() }; });
    check('(3) ' + iid + '：真的點框（3 格外）→ 走到 (' + ap + ') → 打開野外的' + (ov === 'cook' ? '烹食面板' : '藥爐面板') + '（稅卡情境）→ 做出來 → 關面板回灰窯街上、主角在 (' + ap + ')',
      o.last.ok && o.scene === 'wild' && o.loc === 'gd11' && o.ov === ov && o.bench && pre.some((t) => want.test(t)) && c.scene === 'town' && c.loc === 'huiyao' && !c.ov && !c.home && eq(c.cell, ap), { o, c, log: pre.slice(-2) });
  }

  // ===================== (6) layout80c 的東西還在 =====================
  const l6 = await ev(p, () => ({ lights: window.SHL_LOCAL3D._x.cur().W.A.lights.length }));
  console.log('INFO  (6) 欄杆、貼片、室內 pick_cells 的斷言在 e2e-v2layout80c（整套原樣跑）；這裡只看燈數 ' + l6.lights);
  check('(6) 燈 48 盞（JSON lamps 沒變）', l6.lights === 48 && LY.lamps.length === 48);

  if (EVID) fs.writeFileSync(path.join(EV, 'gdtown2_out.json'), JSON.stringify(OUT, null, 1));
  check('沒有頁面錯誤', !errs.length, errs.slice(0, 5));
  await browser.close(); srv.close();
  const pass = results.filter(Boolean).length;
  console.log('\n' + pass + '/' + results.length + ' PASS');
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
