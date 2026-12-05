/* 《山海錄》v2 大關② gdtown（PR #58；?art=3e、80×96）驗收：棚戶 GD-12、稅卡 GD-11 的 site 動作搬進灰窯鎮、營地件 3D、鐵鋪可偷站位照 pick_cells。
 * 用法：node tests/e2e-v2gdtown.js　（SHL_EVID=1 另寫 docs/evidence/v2-gdtown/：wild_vs_town.json／.txt、截圖、smith_pick_cells.csv）
 * 依據：製作人 2026-12-03 15:04（gd11／gd12 互動搬進鎮內、同種子比結果與狀態差）、layout80b 延後 8（營地件 3D）、數值 2026-12-03 16:23（pick_cells）。 */
'use strict';
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const { serve, ROOT } = require('./lib-serve');
const GT = require('./lib-gdtown');
const EV = path.join(ROOT, 'docs/evidence/v2-gdtown'), EVID = !!process.env.SHL_EVID;
if (EVID) fs.mkdirSync(EV, { recursive: true });
const results = [];
const check = (name, ok, detail) => { results.push(!!ok); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : '')); };
const noProbe = () => { let v; Object.defineProperty(window, 'SHL_STAGE3D', { configurable: true, get: () => v, set: (x) => { x.probe = () => {}; v = x; } }); };
const LY = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/stage1/town-v2-80x96.json'), 'utf8')), IN = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/stage1/interior-smith-v2.2.json'), 'utf8'));
const IDS = ['gd12:fire', 'gd12:wood', 'gd12:look', 'gd12:track0', 'hut_gd12_stall:market', 'hut_gd12:bone', 'gd11:fire', 'gd11:wood', 'gd11:look', 'gd11:track0', 'gd11:act_look'];

// ===================== (1) 荒野 vs 鎮內：每個動作、種子 1–12，同起始狀態（Node，不開瀏覽器）=====================
const SEEDS = Array.from({ length: 12 }, (_, i) => i + 1);
{
  const all = [];
  GT.acts().forEach((a) => {
    const rs = SEEDS.map((sd) => GT.compare(a, sd)); all.push(...rs);
    const bad = rs.filter((r) => !(r.ok && r.logSame && r.rngSame && !r.diff.length));
    const fought = rs.filter((r) => r.fought).map((r) => r.seed), backOk = rs.every((r) => r.end.town[0] === 'town' && r.end.town[1] === 'huiyao' && r.end.wild[1] === a.site);
    check('(1) ' + a.id + '：種子 1–12 荒野＝鎮內（日誌字、狀態差、S.rng 取值序列；排除 ' + GT.EXCL.join('／') + '）；鎮內做完回到灰窯街上' + (fought.length ? '（打完仗才回：種子 ' + fought.join('、') + '）' : ''),
      !bad.length && backOk, bad.length ? bad.map((r) => ({ seed: r.seed, ok: r.ok, log: r.logSame, rng: r.rngSame, diff: r.diff.slice(0, 3) })) : { rng: rs.map((r) => r.nRng[0]).join(','), changed: rs[0].changed, log: rs[0].logs.join(' / ').slice(0, 80) });
  });
  const exK = new Set(all.flatMap((r) => r.excluded.map((x) => x.k)));
  check('(1) 只有排除欄位有差（' + Array.from(exK).sort().join('、') + '），沒有其他欄位不同', all.every((r) => !r.diff.length) && Array.from(exK).every((k) => GT.EXCL.some((e) => k === e || k.startsWith(e + '.'))), Array.from(exK));
  if (EVID) {
    fs.writeFileSync(path.join(EV, 'wild_vs_town.json'), JSON.stringify(all.map((r) => ({ id: r.id, seed: r.seed, ok: r.ok, logSame: r.logSame, rngSame: r.rngSame, nRng: r.nRng, fought: r.fought, diff: r.diff, excluded: r.excluded, end: r.end, changedFields: r.changed, log: r.logs })), null, 1));
    const L = ['# 荒野 vs 鎮內（tests/lib-gdtown.js；種子 1–12；起始第 1 日 18:00、晴；排除 ' + GT.EXCL.join('、') + '）', '# 欄：動作｜種子｜鎮內入口成功｜日誌一樣｜亂數序列一樣（荒野／鎮內取值次數）｜非排除欄位差｜狀態變了幾個欄位｜結束（荒野 scene,loc → 鎮內 scene,loc）｜荒野日誌'];
    all.forEach((r) => L.push([r.id, r.seed, r.ok ? 1 : 0, r.logSame ? 1 : 0, (r.rngSame ? 1 : 0) + '(' + r.nRng.join('/') + ')', r.diff.length, r.changed, r.end.wild.join(',') + '→' + r.end.town.join(','), r.logs.join(' / ').replace(/\|/g, '｜')].join(' | ')));
    fs.writeFileSync(path.join(EV, 'wild_vs_town.txt'), L.join('\n') + '\n');
  }
  // 荒野路徑沒動：沒有 siteHome 時 back() 什麼都不做（emit 照舊重畫）
  const { W, G } = require(path.join(ROOT, 'tools/audit_lib')).fresh(7), S = G.state; let n = 0; G.on(() => n++); S.scene = 'wild'; S.loc = 'gd12'; G._k.emit();
  check('(1) 荒野：back() 沒有 siteHome 時不改場景、emit 照舊重畫', S.scene === 'wild' && S.loc === 'gd12' && n === 1 && W.SHL_SITES.back() === false);
  // 入口條件：只有在錨點鎮的街上（沒進建築、沒在打仗）
  S.scene = 'town'; S.loc = 'duyin'; S.townTab = null; const a1 = W.SHL_SITES.atSite('gd12', (g) => g.gatherWood());
  S.loc = 'huiyao'; S.townTab = 'hy_market'; const a2 = W.SHL_SITES.atSite('gd12', (g) => g.gatherWood());
  S.townTab = null; const a3 = W.SHL_SITES.atSite('gd12', (g) => g.gatherWood());
  check('(1) 入口條件：在別的鎮、在店裡都不行；在灰窯街上可以', !a1 && !a2 && a3 && S.scene === 'town' && S.loc === 'huiyao', [a1, a2, a3]);
  // 營火只算生的那一處：棚戶生的火，到稅卡添柴＝那邊沒火
  G._debug.addItem({ k: 'wood', n: 4 }); G._debug.addItem({ k: 'tinder', n: 1 }); W.SHL_TIME._force({ wx: 'clear' });
  W.SHL_SITES.atSite('gd12', (g) => g.lightFire()); const f1 = [S.fire, S.fireAt];
  W.SHL_SITES.atSite('gd11', (g) => g.addWood(1)); const f2 = [S.fire, S.log[S.log.length - 1].text];
  check('(1) 營火只算在生的那一處：棚戶生火 → 稅卡那邊添柴＝還沒生火', f1[0] === true && f1[1] === 'gd12' && f2[0] === false && /還沒生火/.test(f2[1]), { f1, f2 });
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
  const tp = async (p, c, r) => { await ev(p, ([c, r]) => { window.SHL_LOCAL3D._move.teleport(c, r); window.SHL._k.emit(); }, [c, r]); await p.waitForTimeout(400); };
  const shot = async (p, name) => { if (EVID) await p.screenshot({ path: path.join(EV, name.replace(/:/g, '-') + '.png') }); };
  const cellOf = (id) => LY.interactables.find((q) => q.id === id).cell;

  // ===================== (1) 鎮上的點擊框：走到 JSON 互動格、借地點情境做、回到街上 =====================
  const p = await open(10);
  check('(1) 11 個互動格都在 JSON interactables、occupancy 都是「.」（可走）', IDS.every((id) => { const c = cellOf(id); return LY.occupancy[c[1]][c[0]] === '.'; }), IDS.map((id) => id + '@' + cellOf(id).join(',')).join(' '));
  check('(1) 鎮上有 13 個點擊框（gdt-*；gdtown2 加灶台、藥爐），&lay=44 與 art 關不載', (await ev(p, () => document.querySelectorAll('[data-testid^="gdt-"]').length)) === 13);
  // 一次真的點：從 4 格外點柴的框 → 走過去 → 撿柴 → 還在灰窯街上、主角站在柴的格
  const w0 = cellOf('gd12:wood'); await tp(p, w0[0] + 3, w0[1]);
  await ev(p, () => { const S = window.SHL.state; S.t = Math.floor(S.t / 1440) * 1440 + 600; window.SHL._k.emit(); });
  await shot(p, 'town_gd12:wood_1before');   // 主角在 3 格外，真的點框
  const box = await p.locator('[data-testid="gdt-gd12:wood"]').boundingBox(); await p.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await until(p, () => window.SHL_LOCAL3D._camp.last, 20000); await p.waitForTimeout(500); await shot(p, 'town_gd12:wood_3after');
  const r0 = await ev(p, () => { const S = window.SHL.state; return { last: window.SHL_LOCAL3D._camp.last, scene: S.scene, loc: S.loc, cell: window.SHL_LOCAL3D._move.pcCell(), log: S.log[S.log.length - 1].text, siteHome: S.siteHome || null }; });
  check('(1) 真的點柴的框：走到 (' + w0.join(',') + ') 才撿；做完 scene town、loc huiyao、主角留在那一格', r0.last.ok && r0.scene === 'town' && r0.loc === 'huiyao' && r0.cell.join() === w0.join() && /撿了 \d 根/.test(r0.log) && !r0.siteHome, r0);
  // 逐件：站上互動格（前）→ 觸發（後）；截圖
  const plan = [['gd12:look'], ['gd12:track0'], ['hut_gd12_stall:market'], ['gd12:fire', 'lightFire'], ['gd12:fire', 'addWood'], ['gd12:fire', 'cook'], ['gd12:fire', 'campSleep'], ['hut_gd12:bone'], ['gd11:wood'], ['gd11:look'], ['gd11:track0'], ['gd11:fire', 'lightFire'], ['gd11:act_look']];   // 小攤 07:00–白天才開：排在露宿之前
  await ev(p, () => { const D = window.SHL._debug; D.addItem({ k: 'wood', n: 6 }); D.addItem({ k: 'tinder', n: 2 }); D.addItem({ k: 'meat', n: 1 }); window.SHL.state.silver = 80; });
  const seen = {};
  for (const [id, k] of plan) {
    const c = cellOf(id); await tp(p, c[0], c[1]);
    if (id.endsWith(':fire')) { await ev(p, (id) => window.SHL_LOCAL3D._camp.open(id), id); await p.waitForTimeout(250); }
    const tag = id + (k ? '_' + k : '');
    if (!seen[id]) await shot(p, 'town_' + id + '_1before'); seen[id] = 1;
    if (k) await shot(p, 'town_' + tag + '_2menu');
    const pre = await ev(p, () => window.SHL.state.log.length);
    await ev(p, ([id, k]) => { window.SHL_LOCAL3D._camp.last = null; if (k) document.querySelector('[data-testid="gdt-m-' + k + '"]').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 })); else window.SHL_LOCAL3D._camp.go(id); }, [id, k]);
    await until(p, () => window.SHL_LOCAL3D._camp.last, 8000); await p.waitForTimeout(700);
    if (k === 'campSleep') { await ev(p, (id) => { const S = window.SHL.state; if (S.scene === 'town' && !S.siteHome) { window.SHL_LOCAL3D._camp.last = null; window.SHL_LOCAL3D._camp.act(window.SHL_LOCAL3D._camp.items.find((q) => q.id === id), 'campSleep'); } }, id); await p.waitForTimeout(700); }   // 第一次只提示（柴不夠撐到天亮），再按一次照睡
    const r = await ev(p, (pre) => { const S = window.SHL.state; return { last: window.SHL_LOCAL3D._camp.last, scene: S.scene, loc: S.loc, tab: S.townTab, fire: S.fire, fireAt: S.fireAt, log: S.log.slice(pre).map((x) => x.text) }; }, pre);
    await shot(p, 'town_' + tag + '_3after');
    // 小攤、通鋪：打開的是那棟的建築面板（跟荒野一樣）；面板裡買一樣、睡一晚，關掉回到街上
    if (id === 'hut_gd12_stall:market') {
      const okPanel = r.scene === 'town' && r.loc === 'gd12' && r.tab === 'gd12_0' && (await ev(p, () => !!document.querySelector('[data-testid=town]')));
      const b = await ev(p, () => { const G = window.SHL, i = G.shopRows().findIndex((q) => q.it.k === 'salt'); G.selectShop(i); G.buy(); const t = G.state.log[G.state.log.length - 1].text; G.setTab(null); const S = G.state; return { t, scene: S.scene, loc: S.loc }; });
      await p.waitForTimeout(400); await shot(p, 'town_' + id + '_4closed');
      check('(1) ' + id + '：站 (' + c.join(',') + ') 打開棚戶小攤（gd12_0）面板；買粗鹽 4 兩；關掉回灰窯街上', okPanel && /買下粗鹽 ×1，4 兩/.test(b.t) && b.scene === 'town' && b.loc === 'huiyao', { r, b });
    } else if (id === 'hut_gd12:bone') {
      const okPanel = r.scene === 'town' && r.loc === 'gd12' && r.tab === 'gd12_1';
      const b = await ev(p, () => { const G = window.SHL, pre = G.state.log.length; G.service('lodge'); const t = G.state.log.slice(pre).map((x) => x.text).join(' / '); G.setTab(null); const S = G.state; return { t, scene: S.scene, loc: S.loc }; });
      await p.waitForTimeout(400); await shot(p, 'town_' + id + '_4closed');
      check('(1) ' + id + '：站 (' + c.join(',') + ') 打開棚戶通鋪（gd12_1）面板；借宿一晚；關掉回灰窯街上', okPanel && /老窯工在棚戶通鋪裡給你讓出一個鋪位/.test(b.t) && b.scene === 'town' && b.loc === 'huiyao', { r: r.tab, b });
    } else {
      const want = { 'gd12:look': /探查窯工棚戶/, 'gd11:look': /探查灰礦坡稅卡/, 'gd12:track0': /附近已無獸跡/, 'gd11:track0': /附近已無獸跡/, 'gd11:wood': /撿了 \d 根/, 'gd11:act_look': /一根橫木、兩個兵/ }[id]
        || { lightFire: /生起營火/, addWood: /添了 1 根柴/, cook: /製成烤肉乾糧/, campSleep: /露宿 [\d.]+ 小時/ }[k];
      const inTown = r.scene === 'town' && r.loc === 'huiyao' || r.scene === 'combat' || r.scene === 'event';
      check('(1) ' + tag + '：站 (' + c.join(',') + ') 觸發；日誌「' + String(want).slice(1, -1) + '」；做完還在灰窯街上' + (k === 'lightFire' ? '；火算在 ' + id.split(':')[0] : ''), r.last && r.last.ok && inTown && r.log.some((t) => want.test(t)) && (k !== 'lightFire' || r.fireAt === id.split(':')[0]), r);
    }
  }
  // 營地件的 3D：跟荒野同一個物件（同 key）、位置＝JSON interactables 的 world、火只在生的那一處亮
  const g3 = await ev(p, () => { const C = window.SHL_LOCAL3D._x.cur(), H = C.W.hit, LY = C.W.A.lay44, o = {};
    ['gd12', 'gd11'].forEach((s) => ['fire', 'wood', 'look', 'track0'].forEach((k) => { const q = H.town3[s][k], j = LY.interactables.find((x) => x.id === s + ':' + k); o[s + ':' + k] = { same: q === H.objs[s + ':' + k], dx: +(q.g.position.x - j.world[0]).toFixed(4), dz: +(q.g.position.z - j.world[1]).toFixed(4), vis: q.g.visible, scale: q.g.scale.x, meshes: q.meshes.length }; }));
    const lit = (s) => H.town3[s].fire.flame.visible; return { o, lit12: lit('gd12'), lit11: lit('gd11'), S: [window.SHL.state.fire, window.SHL.state.fireAt] }; });
  check('(2) 8 件營地 3D 件：跟荒野同一個物件（同 key、同模型）、位置＝JSON interactables world（差 0）、看得見、大小同荒野（INTER scale 1.3）', Object.values(g3.o).every((q) => q.same && q.dx === 0 && q.dz === 0 && q.vis && q.scale === 1.3), g3.o);
  check('(2) 火只在生的那一處亮（最後在稅卡生火：稅卡亮、棚戶不亮）', g3.lit11 === (g3.S[0] && g3.S[1] === 'gd11') && !g3.lit12, g3);
  // 3D 件不擋路：互動格本身就站得上去（上面站上去、真的點柴的框走過去都過了）；走路只看 JSON occupancy（3D 件不登記擋格）

  // 日、夜：每件 3D 件各一張（證據）
  if (EVID) for (const ph of [['day', 10], ['night', 22]]) {
    await ev(p, (h) => { const S = window.SHL.state; S.t = Math.floor(S.t / 1440) * 1440 + h * 60; window.SHL._k.emit(); }, ph[1]);
    for (const s of ['gd12', 'gd11']) for (const k of ['fire', 'wood', 'look', 'track0']) { const c = cellOf(s + ':' + k); await tp(p, c[0], c[1] + 2); await p.waitForTimeout(300); await shot(p, '3d_' + s + '_' + k + '_' + ph[0]); }
  }

  // ===================== (3) 鐵鋪可偷站位照 JSON pick_cells（數值 16:23） =====================
  const s = await open(10);
  await tp(s, 69, 48); await ev(s, () => window.SHL_LOCAL3D._move.goTo([[69, 45]])); await until(s, () => !window.SHL_LOCAL3D._move.state().moving && window.SHL_LOCAL3D._shop.state().open, 8000); await s.waitForTimeout(400);
  const pk = await ev(s, () => { const Sh = window.SHL_LOCAL3D._shop; return Object.fromEntries(Sh.data.goods.map((g) => [g.id, Sh.pick(g.id)])); });
  const J = Object.fromEntries(IN.goods.map((g) => [g.id, g.pick_cells_grid]));
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  check('(3) C1、W1-a、W2 的可偷站位＝JSON pick_cells（C1 (10,5)(10,6)(11,7)；W (1,2)…(1,5)）', ['C1', 'W1-a', 'W2'].every((id) => eq(pk[id], J[id])), { C1: pk.C1, W2: pk.W2 });
  check('(3) N1／N2 的可偷站位＝JSON pick_cells（layout80c：v2.2.1 改成架前可走格，N1 (6–8,1)、N2 (9,1)(10,1)）', ['N1-a', 'N1-b', 'N1-c', 'N2-a', 'N2-b'].every((id) => eq(pk[id], J[id]) && J[id].every((q) => IN.walk.cells.some(([i, j]) => i + 63 === q[0] && j + 38 === q[1]))), { N: ['N1-a', 'N1-b', 'N1-c', 'N2-a', 'N2-b'].map((id) => id + ':' + pk[id].map((q) => (q[0] - 63) + ',' + (q[1] - 38)).join(' ')).join(' ') });
  // 站在每一格：互動目標（E 鍵、選單用的同一份 candidates）裡有沒有那件貨；不在 pick 也不在貨旁＝偷不到
  const STD = IN.walk.cells.map(([i, j]) => [63 + i, 38 + j]), rows = [], gids = IN.goods.map((g) => g.id), near = (g, c) => Math.max(Math.abs(g.cell_grid[0] - c[0]), Math.abs(g.cell_grid[1] - c[1])) <= 1 && !(g.cell_grid[0] === c[0] && g.cell_grid[1] === c[1]);
  let okIn = true, okOut = true, c11 = null;
  for (const c of STD) {
    await ev(s, ([a, b]) => window.SHL_LOCAL3D._move.teleport(a, b), c);
    const cand = await ev(s, () => window.SHL_LOCAL3D._move.candidates());
    const row = gids.map((id) => (pk[id].some((q) => q[0] === c[0] && q[1] === c[1]) ? 1 : 0));
    gids.forEach((id, i) => { const has = cand.includes('goods:' + id), g = IN.goods.find((q) => q.id === id); if (row[i] && !has) okIn = false; if (!row[i] && !near(g, c) && has) okOut = false; });
    if (c[0] === 74 && c[1] === 45) c11 = cand;
    rows.push(['"(' + (c[0] - 63) + ',' + (c[1] - 38) + ')"', '"(' + c.join(',') + ')"'].concat(row).join(','));
  }
  check('(3) (11,7) 可以偷 C1：站 (74,45) 時互動目標有 goods:C1（layout80b 時沒有）', c11 && c11.includes('goods:C1'), c11);
  check('(3) pick_cells 內每個站位：互動目標有那件貨（可偷）；不在 pick_cells、也不在貨旁的站位：沒有（偷不到）', okIn && okOut, { okIn, okOut, cells: STD.length });
  const c2 = await ev(s, () => { const Sh = window.SHL_LOCAL3D._shop, IN = Sh.data, adj = []; IN.furniture.filter((f) => f.id === 'T1' || f.id === 'T2').forEach((f) => f.cells_grid.forEach((q) => [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([a, b]) => { const c = [q[0] + a, q[1] + b]; if (Sh.standable(c[0], c[1])) adj.push(c); })));
    return { ids: IN.goods.map((g) => g.id).sort().join(' '), onT: IN.goods.filter((g) => /^T/.test(g.on)).length, hit: IN.goods.filter((g) => Sh.pick(g.id).some((p) => adj.some((c) => c[0] === p[0] && c[1] === p[1]))).map((g) => g.id) }; });
  check('(3) C-2：8 個貨位 id 不變；T1／T2 上沒有貨位、T1／T2 旁的站位選不到任何偷的目標', c2.ids === 'C1 N1-a N1-b N1-c N2-a N2-b W1-a W2' && c2.onT === 0 && !c2.hit.length, c2);
  if (EVID) fs.writeFileSync(path.join(EV, 'smith_pick_cells.csv'), ['# 鐵鋪 v2.2：每個可站格（walk.cells）× 8 貨位，1＝這格在那件貨的可偷站位（遊戲 Sh.pick，照 JSON pick_cells；layout80c 起 N1／N2 也照 JSON v2.2.1）', 'local,grid,' + gids.join(',')].concat(rows).join('\n') + '\n');

  check('沒有頁面錯誤', !errs.length, errs.slice(0, 5));
  await browser.close(); srv.close();
  const pass = results.filter(Boolean).length;
  console.log('\n' + pass + '/' + results.length + ' PASS');
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
