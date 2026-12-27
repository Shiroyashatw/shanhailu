// V2-D 人物模型、背包、角色。用法：node v2/tests/char.js [截圖資料夾]
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; });   // 跑條立刻完成（act.js）
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  await p.waitForTimeout(500);
  const r = await p.evaluate(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); }, out = {};
    newGame(); closePanel();
    // 開局：七素質 10、鏽刃與布衣穿在身上
    ok(SHL_DATA.ATTRS.every(a => attrVal(a.id) === 10), '開局素質不是 10');
    ok(P.eq.main === 'blade_rust' && P.eq.chest === 'robe' && maxHp() === 80, '開局裝備或生命上限不對');
    ok(countItem('bread') === 4 && countItem('pot_hp') === 2, '開局不是乾餅 4、金創藥水 2');   // V2-AB：舊版開局藥水 2；乾餅 2 撐不過第二天
    // 揮刀：刀劍會升
    const wolf = S.ents.find(e => e.k === 'mon');
    for (let i = 0; i < 40; i++) { wolf.hp = 999; attack(P, wolf); }
    out.dao = profLv('dao'); ok(out.dao > 0, '揮刀後刀劍沒升');
    // 挨打：閃躲會升
    for (let i = 0; i < 20; i++) { P.hp = 80; attack(wolf, P); }
    out.shan = profLv('shan'); ok(out.shan > 0, '挨打後閃躲沒升');
    // 負重：沉重、蹣跚時每步時間變長（V2-PH：空手一步 1 分鐘，30 步 30 分）
    let x = 0, y = 0;
    for (let k = 0; k < MW * MH && !x; k++) { const a = k % MW, c = (k / MW) | 0; if (inTown(a, c) && passable(a, c) && passable(a + 1, c) && !OB[K(a, c)] && !OB[K(a + 1, c)] && !entAt(a, c) && !entAt(a + 1, c)) { x = a; y = c; } }
    const walk = () => { S.ents.forEach(e => { if (Math.abs(e.x - x) < 3 && Math.abs(e.y - y) < 2) e.dead = 1; }); P.x = x; P.y = y; P.pace = 0; const t0 = S.t; for (let i = 0; i < 30; i++) tryMove(i % 2 ? -1 : 1, 0); return S.t - t0; };
    const base = walk(); out.tiers = [loadTier()];
    addItem('mail', Math.ceil(carryCap() * 0.8 / ITEMS.mail.w) - 1);
    out.tiers.push(loadTier()); out.heavy = LOAD_NAME[loadTier()]; const heavy = walk();
    addItem('mail', 4); out.tiers.push(loadTier()); const over = walk();
    out.steps = [base, heavy, over];
    ok(out.tiers[0] === 0 && out.heavy === '沉重' && out.tiers[2] === 3, '負重階段不對 ' + out.tiers);
    ok(base === 30 && heavy > base && over > heavy, '每步時間沒變長 ' + out.steps);
    takeItems('mail', countItem('mail'));
    // 餓到 0 扣生命（3／時）；飽食 ≥30 時回生命
    P.hp = 50; P.sat = 0; P.fat = 0; passTime(60, { safe: 1 }); out.starve = +(50 - P.hp).toFixed(2);
    ok(Math.abs(out.starve - 1) < 0.01, '斷糧一小時應扣 1 生命（7H 放慢），實際 ' + out.starve);
    P.hp = 50; P.sat = 60; passTime(60, { safe: 1 }); ok(Math.abs(P.hp - 51) < 0.01, '飽食時一小時回 1 生命');
    P.hp = 50; P.sat = 80; passTime(60, { safe: 1 }); ok(Math.abs(P.hp - 52) < 0.01, '吃得好（70 以上）一小時回 2 生命');
    ok(P.sat < 80 && P.fat > 0, '飽食沒減或疲累沒加');
    // 十格裝備：攻防數字
    const set = { main: 'saber', off: 'buckler', head: 'cap', chest: 'leather', gloves: 'gloves', boots: 'boots', amulet: 'amulet', ring1: 'ring', ring2: 'ring_jade', belt: 'belt' };
    Object.assign(P, newChar());   // 素質、熟練度回到開局，數字才好對
    const cap0 = carryCap();
    for (const s in set) { addItem(set[s], 1); equip(set[s]); }
    out.worn = EQ_SLOTS.map(s => P.eq[s]); out.atk = weaponDmg(); out.def = armorVal();
    ok(EQ_SLOTS.every(s => P.eq[s] === set[s]), '十格沒穿對 ' + out.worn);
    ok(out.atk.join() === '7,11' && out.def === Math.round(5 + 2 + 10 + 2 + 3), '穿上後攻防不對 ' + out.atk + ' ' + out.def);
    ok(carryCap() === cap0 + 5, '腰帶沒加負重');
    for (const s of EQ_SLOTS) unequip(s);
    ok(weaponDmg().join() === '2,4' && armorVal() === 0, '脫光後攻防不對 ' + weaponDmg() + ' ' + armorVal());
    useItem(P.inv.findIndex(i => i.id === 'saber')); ok(P.eq.main === 'saber', '背包裡點武器沒裝上');
    dropItem(P.inv.findIndex(i => i.id === 'saber')); ok(!P.eq.main, '丟下後還裝著');
    // 服藥：提神湯藥減疲累
    P.fat = 50; addItem('pot_ft', 1); useItem(P.inv.findIndex(i => i.id === 'pot_ft')); ok(Math.abs(P.fat - 25) < 0.5, '提神湯藥沒減疲累 ' + P.fat);
    // 存讀檔
    P.attr.li = 13; P.prof.yi = { lv: 7, xp: 1.5 }; save();
    newGame(); ok(attrVal('li') === 10, '新局沒重置');
    ok(loadState(localStorage.getItem(SAVE_KEY)) && attrVal('li') === 13 && profLv('yi') === 7 && P.eq.chest === null, '讀檔後素質或熟練度不見');
    ok(!loadState(JSON.stringify(Object.assign(JSON.parse(serialize()), { v: 2 }))), '舊版第二版存檔不該讀');
    // 面板：開得起來，鍵盤可選
    invPanel(); dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowDown' }));
    ok(panelEl.querySelectorAll('.slot').length === 10 && panelEl.querySelector('.gc.sel') && panelEl.querySelector('.gbar .opt'), '背包面板不完整');
    closePanel(); charPanel(); ok(panelEl.querySelectorAll('.attr').length === 7 && panelEl.querySelectorAll('.tabs .tab').length === 12, '角色面板不完整');   // → 12：「夥伴」（第 44 批 4B）；7 → 8：多了「田」分頁（V2-QC）；→ 9：「術」一開始就在（V2-WB）；→ 10：人物誌（V2-7N）；→ 11：行程（第 42 批 2A）
    closePanel();
    // 斷糧（飽食 0）：坐著休息、睡床都不回生命，餓的扣血照舊；吃飽睡床照樣回滿（V2-AB）
    newGame(); closePanel(); S.t = 1440 + 600; P.hp = 40; P.sat = 0; rest(1); out.hungry = [Math.round(P.hp)];
    P.sat = 0; P.hp = 40; sleepUntilMorning(); out.hungry.push(Math.round(P.hp));
    P.sat = 60; P.hp = 40; sleepUntilMorning(); out.hungry.push(Math.round(P.hp));
    ok(out.hungry[0] < 40 && out.hungry[1] < 40 && out.hungry[2] === maxHp(), '斷糧時休息或睡覺還在回生命 ' + out.hungry);
    return { out, fail };
  });
  console.log(JSON.stringify(r.out));
  const dir = process.argv[2];
  if (dir) {   // 截圖：背包（有裝備、贓物、選中一列）、角色（練過幾項）、左上狀態卡、窄螢幕背包
    require('fs').mkdirSync(dir, { recursive: true });
    const setup = () => p.evaluate(() => {
      newGame(); closePanel();
      for (const id of ['spear', 'buckler', 'cap', 'boots', 'ring', 'belt']) { addItem(id, 1); equip(id); }
      addItem('bread', 3); addItem('pot_hp', 2); addItem('herb_zx', 4, 1); addItem('ring_jade', 1, 1); addItem('tea', 2); addItem('pot_ft', 1); addItem('hammer', 1); addItem('ore_fe', 6);
      for (const [id, n] of [['dao', 30], ['shan', 18], ['qing', 6], ['cai', 12], ['yi', 9], ['tou', 4], ['fuz', 27]]) for (let i = 0; i < 400 && profLv(id) < n; i++) gainProf(id, 2);
      P.sat = 24; P.fat = 66; P.hp = 61; P.gold = 128; refreshHUD();
    });
    await setup();
    await p.evaluate(() => { invPanel(); PANEL.sel = 'herb_zx|1'; renderPanel(); panelEl.querySelector('.gc.sel').scrollIntoView({ block: 'nearest' }); });
    await p.screenshot({ path: path.join(dir, 'inv.png') });
    await p.evaluate(() => { closePanel(); charPanel(); });
    await p.screenshot({ path: path.join(dir, 'char.png') });
    await p.evaluate(() => { closePanel(); addItem('mail', 6); refreshHUD(); });
    await p.screenshot({ path: path.join(dir, 'hud.png'), clip: { x: 0, y: 0, width: 260, height: 200 } });
    await p.setViewportSize({ width: 420, height: 860 });
    await p.evaluate(() => { invPanel(); PANEL.sel = 'blade_rust|0'; renderPanel(); });
    await p.screenshot({ path: path.join(dir, 'inv-narrow.png') });
    await p.evaluate(() => { const bd = panelEl.querySelector('.body'); bd.scrollTop = bd.scrollHeight; });
    await p.screenshot({ path: path.join(dir, 'inv-narrow-2.png') });
  }
  console.log(r.fail.length ? 'FAIL ' + JSON.stringify(r.fail) : 'char ok');
  console.log('ERRS', JSON.stringify(errs));
  await b.close();
  process.exit(r.fail.length || errs.length ? 1 : 0);
})();
