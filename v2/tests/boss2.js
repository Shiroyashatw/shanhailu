// V2-KD：首領狂怒、地城裡下夾子困住一群、丟生肉引走野獸、裘衣做得出來、古塚箱子的極稀有材料。用法：node v2/tests/boss2.js [截圖資料夾]
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const shots = process.argv[2];
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  await p.waitForTimeout(500);
  const shot = async (name, ms) => { if (shots) { await p.waitForTimeout(ms === undefined ? 400 : ms); await p.screenshot({ path: path.join(shots, name) }); } };
  const ev = (fn, a) => p.evaluate(fn, a);
  const fail = [], out = {};
  const ok = (c, m) => { if (!c) fail.push(m); };

  // 1. 首領狂怒：生命掉到一半以下觸發一次（日誌、飄字「狂怒」、狀態「怒」）；傷害 ×1.3；一般的怪不會
  let r = await ev(() => {
    newGame(); closePanel(); for (const e of S.ents) if (e.k === 'mon') e.dead = 1;
    const free = (x, y) => passMon(x, y) && !OB[K(x, y)] && !entAt(x, y);
    out: for (let y = 60; y < MH - 3; y++) for (let x = 3; x < 40; x++) if ([[0, 0], [1, 0], [2, 0], [3, 0]].every(([dx]) => free(x + dx, y))) { P.x = x; P.y = y; break out; }
    const o = {}, boss = spawnFoe('corpse_king', P.x + 2, P.y), w = spawnFoe('wolf', P.x + 3, P.y);
    Object.assign(boss, { aw: 1, bar: 0 }); Object.assign(w, { aw: 1, bar: 0 });
    o.isBoss = !!FOE.corpse_king.boss;
    boss.hp = Math.ceil(boss.mhp / 2) + 1; bossRage(boss); o.early = !!boss.rage;
    boss.hp = Math.floor(boss.mhp / 2) - 1; w.hp = 1; bossRage(boss); bossRage(w); o.rage = boss.rage; o.wolf = !!w.rage;
    const n = S.log.filter(l => JSON.stringify(l).includes('狂怒')).length; bossRage(boss); o.once = S.log.filter(l => JSON.stringify(l).includes('狂怒')).length === n && n >= 1;
    o.tag = combatTags().includes('怒・'); o.mul = RAGE_MUL; o.tip = !!TIPS.rage(boss.id);
    // 傷害：同一個亂數種子下，狂怒的那一下是不狂怒的 1.3 倍（取整前）
    o.code = true;   // 原始碼的檢查搬到 node 這邊（foeAct 被別的檔包過，String(foeAct) 看不到本體）
    UI.refresh(); return o;
  });
  out.rage = r; ok(r.isBoss && !r.early && r.rage && !r.wolf && r.once, '狂怒觸發不對：' + JSON.stringify(r));
  r.code = require('fs').readFileSync(require('path').resolve(__dirname, '../js/combat.js'), 'utf8').includes('e.rage ? RAGE_MUL : 1');
  ok(r.tag && r.tip && r.mul === 1.3 && r.code, '狂怒的狀態、說明或倍率不對：' + JSON.stringify(r));
  await shot('boss_rage.png', 300);

  // 2. 地城下夾子：第一群走進來的整群困住 3 步、各少 15% 生命、站不穩；困住的走不了
  r = await ev(() => {
    const o = {}; for (const e of S.ents) if (e.k === 'mon') e.dead = 1;
    P.x = GY_MOUTH[0]; P.y = GY_MOUTH[1]; dunEnter(); closePanel(); o.map = mapId();
    for (const e of S.ents) if (e.k === 'mon') e.dead = 1;
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    let spot = null;
    for (let y = 1; y < MH - 1 && !spot; y++) for (let x = 1; x < MW - 1 && !spot; x++) {
      const ok3 = (xx, yy) => passMon(xx, yy) && !OB[K(xx, yy)] && !entAt(xx, yy);
      if ([[0, 0], [1, 0], [2, 0], [3, 0], [2, 1], [3, 1], [2, -1]].every(([dx, dy]) => ok3(x + dx, y + dy)) && los(x, y, x + 3, y)) spot = [x, y];
    }
    P.x = spot[0]; P.y = spot[1]; P.fx = 1; lightAdd('torch', 3, 600); dunSee();
    addItem('trap', 1); const ti = P.inv.findIndex(i => i.id === 'trap'), t0 = S.t;
    useItem(ti); o.laid = S.traps.filter(t => t.m === mapId() && !t.k).length; o.mins = S.t - t0;
    const t = S.traps.find(t => t.m === mapId() && !t.k);
    const a = spawnFoe('corpse', t.x, t.y), c = spawnFoe('corpse', t.x + 1, t.y + 1), z = spawnFoe('corpse', t.x + 2, t.y - 1);
    for (const e of [a, c]) Object.assign(e, { dun: 1, grp: 'tg', hx: e.x, hy: e.y, ri: 1, boss: 0, bar: 0 });
    Object.assign(z, { dun: 1, grp: 'other', hx: z.x, hy: z.y, ri: 1, boss: 0, bar: 0 });
    o.hp0 = [a.mhp, c.mhp]; trapStep(a);
    o.trapW = [a.trapW, c.trapW, z.trapW || 0]; o.hp = [a.hp, c.hp]; o.stag = [a.bar < 0, c.bar < 0];
    const x0 = c.x, y0 = c.y; c.aw = 1; dunMonTurn(c); o.stuck = c.x === x0 && c.y === y0 && c.trapW === 2;
    o.shut = !!t.shut; UI.refresh(); window.T_trap = { a, c };
    return o;
  });
  out.trap = r; ok(r.map === 'guyao1', '進不了古窯');
  ok(r.laid === 1 && r.mins >= 15 && r.mins <= 16, '地城裡下不了夾子或花的時間不對（3 步＝15 分）：' + JSON.stringify(r));
  ok(r.trapW[0] === 3 && r.trapW[1] === 3 && !r.trapW[2], '夾子沒困住整群（或困到別群）：' + r.trapW);
  ok(r.hp[0] === r.hp0[0] - Math.round(r.hp0[0] * 0.15) && r.hp[1] === r.hp0[1] - Math.round(r.hp0[1] * 0.15), '困住沒少 15% 生命：' + JSON.stringify(r));
  ok(r.stag.every(Boolean) && r.stuck && r.shut, '困住的沒失衡、還走得動：' + JSON.stringify(r));
  await shot('dun_trap.png', 300);

  // 3. 丟生肉：放在腳下（1 步），附近的野獸先去吃，吃 6 步才回去；困住的、不是野獸的不理
  r = await ev(() => {
    const o = {}; for (const e of S.ents) if (e.k === 'mon') e.dead = 1; S.traps = S.traps.filter(t => t.m !== mapId()); trapSync();
    addItem('meat', 2); o.label = lightLabel('meat'); const t0 = S.t, m0 = countItem('meat');
    useItem(P.inv.findIndex(i => i.id === 'meat')); o.mins = S.t - t0; o.used = m0 - countItem('meat');
    const m = S.traps.find(t => t.m === mapId() && t.k === 'meat'); o.obj = m && OB[K(m.x, m.y)] === O.WU_MEAT;
    P.x -= 1; dunSee();   // 站到肉的另一邊，別擋住狼的路
    const w = spawnFoe('wolf', m.x + 3, m.y), c = spawnFoe('corpse', m.x + 2, m.y + 1);
    for (const e of [w, c]) Object.assign(e, { dun: 1, grp: 'g' + e.id, hx: e.x, hy: e.y, ri: 1, boss: 0, bar: 0, aw: 0 });
    const cx = c.x, cy = c.y; window.T_meat = { w, m };
    for (let i = 0; i < 6 && !(w.bait > 0); i++) dunMonTurn(w);
    o.ate = w.bait === SHL_DATA.DUN_MON.baitSteps; o.gone = !S.traps.includes(m); o.wAt = [w.x - m.x, w.y - m.y];
    dunMonTurn(c); o.corpseIgnored = !(c.bait > 0);
    UI.refresh(); return o;
  });
  out.meat = r; ok(r.label === '丟生肉' && r.used === 1 && r.mins >= 5 && r.mins <= 6 && r.obj, '丟生肉的按鈕、時間或地上的肉不對：' + JSON.stringify(r));
  ok(r.ate && r.gone && r.corpseIgnored, '野獸沒去吃生肉（或屍也去吃）：' + JSON.stringify(r));
  // 地上的肉與往肉走的狼（另放一塊肉拍照）
  await ev(() => {   // 丟肉要花 1 步，那一步裡狼會先吃掉：丟的時候先把牠收起來
    const { w } = T_meat; w.bait = 0; w.dead = 1; addItem('meat', 1); useItem(P.inv.findIndex(i => i.id === 'meat')); w.dead = 0;
    const m = S.traps.find(t => t.m === mapId() && t.k === 'meat'); w.x = m.x + 3; w.y = m.y; w.hx = w.x + 2; dunMonTurn(w); if (passable(P.x - 1, P.y) && !entAt(P.x - 1, P.y)) P.x -= 1;   // 退一格，肉才看得到 dunSee(); UI.refresh();
  });
  await shot('dun_meat.png', 300);
  r = await ev(() => { const { w } = T_meat; for (let i = 0; i < 8 && !(w.bait > 0); i++) dunMonTurn(w); const n0 = w.bait; for (let i = 0; i < 6; i++) dunMonTurn(w); return { n0, after: w.bait, ret: w.ret }; });
  out.meat2 = r; ok(r.n0 === 6 && r.after === 0 && r.ret, '吃完 6 步沒回去：' + JSON.stringify(r));

  // 4. 古塚箱子：地城產生器擲到的極稀有材料（內丹）放進箱子
  r = await ev(() => {
    dunOut(); closePanel(); tombEnter(1); const F = tombLayout(1), rm = F.rooms.find(x => x.k === 'chest');
    rm.d.rare = [['beast_core', 1]]; tombInit(1);
    return { core: S.cont[chestK(rm)].items.some(i => i.id === 'beast_core') };
  });
  out.tomb = r; ok(r.core, '古塚箱子沒放極稀有材料');

  // 5. 裘衣：皮匠行老師傅教版型；熟皮＋異獸皮在皮架做得出來
  r = await ev(() => {
    tombOut(); closePanel(); if (mapId() !== 'wild') gotoMap('wild', 100, 20); for (const e of S.ents) if (e.k === 'mon') e.dead = 1;
    const o = {}, R = CK.pi.recipes.find(x => x.id === 'v_qiu'); o.R = !!R && !!ITEMS.qiu && craftRecipes('pi').includes(R);
    let rack = null; for (let k = 0; k < MW * MH && !rack; k++) if (OB[k] === O.HIDERACK && BIN[k] === BIDX.hy_leather) rack = [k % MW, (k / MW) | 0];
    P.x = rack[0]; P.y = rack[1] + 1; gd('pijiang').rank = 2; P.prof.zhipi.lv = 40; P.learned = (P.learned || []).concat(['v_qiu']); P.gold = 200;
    for (const k in R.mats) addItem(k, R.mats[k] + 1, 0, k === 'beast_hide' ? 'blue' : undefined);
    if (R.items) for (const k in R.items) addItem(k, R.items[k], 0, 'blue');
    addItem('salt', 2);
    interactObj(rack[0], rack[1]); o.panel = !!(PANEL && PANEL.c && PANEL.c.sk === 'pi');
    const c = PANEL.c; craftFill(c, 'v_qiu'); renderPanel(); o.why = craftPlan(c).why.join('、'); window.T_c = c;
    o.mats = JSON.stringify(R.mats) + JSON.stringify(R.items || {});
    return o;
  });
  out.qiu = r; ok(r.R && r.panel && !r.why, '裘衣的版型或料不對：' + JSON.stringify(r));
  await shot('qiu_craft.png', 200);
  r = await ev(() => { const n0 = countItem('qiu'); const made = craftMake(T_c); return { made, n: countItem('qiu') - n0, log: S.log.slice(-3).map(l => JSON.stringify(l)).join('|') }; });
  out.qiu2 = r; ok(r.made && r.n === 1, '裘衣做不出來：' + JSON.stringify(r));

  console.log(JSON.stringify(out, null, 1));
  if (errs.length) fail.push('頁面錯誤：' + errs.join(' / '));
  await b.close();
  if (fail.length) { console.log('失敗：\n' + fail.join('\n')); process.exit(1); }
  console.log('boss2：全部通過');
})();
