// V2-R 打造、煉藥、烹食：算法跟舊版引擎一致、材料不足不能做、做了扣料加成品加熟練花時間、各入口條件、礦鎬與捕獸夾、成品有效果、學圖樣、鍵盤；截圖到 /tmp/v2r/
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const url = 'file://' + path.resolve(__dirname, '../index.html');
const SHOT = '/tmp/v2r/'; fs.mkdirSync(SHOT, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.addInitScript(() => { window.ACT_FAST = true; });   // 跑條立刻完成（act.js）
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForTimeout(500);
  await p.addScriptTag({ path: path.resolve(__dirname, '../../js/craft.js') });   // 舊版引擎，只拿來對答案
  const r = await p.evaluate(() => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const find = (o, z) => { for (let k = 0; k < OB.length; k++) if (OB[k] === o && ZN[k] === z) return [k % MW, (k / MW) | 0]; };
    const ANV = find(O.ANVIL, BIDX.hy_smith), TAB = find(O.TABLE, BIDX.hy_apoth), FUR = find(O.FURNACE, BIDX.hy_inn);
    const reset = () => { newGame(); closePanel(); S.ents = S.ents.filter(e => e.k !== 'mon'); P.gold = 500; takeItems('pot_hp', 9); };   // 開局帶的 2 瓶金創藥水拿掉，下面數做出來的

    // 1. 跟舊版引擎算的一樣（主性、點數、強度、對上的圖譜）
    const cases = [['yao', { herb_zx: 2 }, 'water', 'wen', 'r_hp', 'pot_hp'], ['yao', { leaf_qx: 2, vine_du: 1 }, 'honey', 'wu', 'r_zhang', 'pill_zhang'],
      ['yao', { blood_moss: 2, herb_zx: 3 }, 'water', 'wen', 'r_hc', 'dan_hc'], ['peng', { yam: 2, meat: 1 }, 'none', 'zhu', 'r_ck_stew', 'r_ck_stew'], ['peng', { meat: 1 }, 'none', 'kao', 'r_ra', 'ration']];
    reset(); P.learned = ['r_zhang', 'r_hc', 'r_ck_stew'];
    out.cmp = cases.map(([sk, input, lead, method, rid, item]) => {
      const mine = craftCompute(sk, input, lead, method), old = SHL_CRAFT.compute(sk, Object.keys(input).map(k => ({ k, q: 'white', n: input[k] })), lead, method);
      ok(JSON.stringify(mine.pts) === JSON.stringify(old.pts) && mine.main === old.main && mine.tier === old.tier && JSON.stringify(mine.subs) === JSON.stringify(old.subs), `${rid} 跟舊版不同 ${JSON.stringify(mine.pts)} / ${JSON.stringify(old.pts)}`);
      for (const k in input) addItem(k, input[k]);
      const c = { sk, place: sk === 'yao' ? 'hy_apoth' : 'hy_inn', input, lead, method }, pl = craftPlan(c);
      ok(pl.R && pl.R.id === rid && pl.out === item, `${rid} 沒對上圖譜 ${pl.R && pl.R.id} ${pl.out}`);
      return [rid, mine.main, mine.pts[mine.main], mine.tier];
    });
    ok(out.cmp[0][1] === 'zhixue' && out.cmp[0][2] === 4 && out.cmp[0][3] === '弱', '金創藥水應是止血 4（弱）');

    // 2. 材料不足不能做；做了扣料、加成品、加熟練、花時間；疲累上升
    reset(); P.x = TAB[0]; P.y = TAB[1] + 1; addItem('herb_zx', 1);
    let c = craftNew('yao', 'hy_apoth'); c.input = { herb_zx: 2 };
    ok(craftPlan(c).why.some(w => w.includes('不夠')) && !craftMake(c) && countItem('herb_zx') === 1, '材料不足做得出來');
    addItem('herb_zx', 1); c = craftNew('yao', 'hy_apoth'); craftFill(c, 'r_hp');
    const t0 = S.t, xp0 = P.prof.yao.xp + P.prof.yao.lv * 100, fat0 = P.fat;
    ok(craftMake(c), '金創藥水做不出來 ' + lastLog());
    out.hp = { herb: countItem('herb_zx'), pot: countItem('pot_hp'), mins: S.t - t0, xp: P.prof.yao.xp + P.prof.yao.lv * 100 - xp0, fat: +(P.fat - fat0).toFixed(2) };
    ok(out.hp.herb === 0 && out.hp.pot === 1 && out.hp.mins === 60 && out.hp.xp > 0 && out.hp.fat > 0, '做金創藥水的結果不對 ' + JSON.stringify(out.hp));
    // 自由配：止血草 + 清心葉各一份，沒有圖譜 → 通用成品
    addItem('leaf_qx', 3); c = craftNew('yao', 'hy_apoth'); c.input = { leaf_qx: 3 }; c.lead = 'honey'; addItem('honey', 1);
    ok(craftPlan(c).out === 'pot_ft' || craftPlan(c).out === 'cf_ft', '清心葉配蜜應有提神類成品');
    // 蒙汗藥：鬼面蕈 3 ＋ 酒 ＋ 武火（第一次是悟出）
    reset(); addItem('ghost_mush', 3); addItem('wine', 1); c = craftNew('yao', 'hy_apoth'); craftFill(c, 'r_mh');
    ok(craftPlan(c).learn && craftPlan(c).out === 'r_mh', '鬼面蕈三份應悟出蒙汗藥 ' + JSON.stringify(craftPlan(c).why));
    c.method = 'wen'; ok(craftPlan(c).out !== 'r_mh', '文火也做得出蒙汗藥');
    c.method = 'wu'; ok(craftMake(c) && countItem('r_mh') === 1 && P.learned.includes('r_mh') && !countItem('wine'), '蒙汗藥沒做出來 ' + lastLog());

    // 3. 入口條件：藥鋪的桌子（營業、店主在）、晚上打烊；客棧的爐；鐵砧；營火要藥爐
    reset(); interactObj(TAB[0], TAB[1]); ok(PANEL && panelEl.textContent.includes('煉藥') && !craftStation(PANEL.c).why, '藥鋪的桌子打不開煉藥 ' + (PANEL && craftStation(PANEL.c).why));
    closePanel(); S.t += 14 * 60; ok(craftStation(craftNew('yao', 'hy_apoth')).why, '藥鋪晚上 22 點還能煉');
    reset(); interactObj(FUR[0], FUR[1]); ok(PANEL && PANEL.c.sk === 'peng' && !craftStation(PANEL.c).why, '客棧的爐打不開烹食');
    closePanel(); const sm = S.ents.find(e => DEF[e.def].shop === 'hy_smith'); sm.x = 50; sm.y = 50;
    ok(craftStation(craftNew('duan', 'hy_smith')).why.includes('不在'), '鐵匠不在也能打');
    reset(); interactObj(ANV[0], ANV[1]); ok(PANEL && PANEL.c.sk === 'duan' && !craftStation(PANEL.c).why, '鐵砧打不開打造');
    closePanel(); S.t = 1440 + 23 * 60; ok(craftStation(craftNew('duan', 'hy_smith')).why, '鐵鋪半夜還能打');
    // 營火：煉藥要行腳藥爐；烹食直接烤；營火選單有兩項
    reset(); const a = AREAS.find(a => a[0] === '青霧藥林'); let spot = null;
    for (let rr = 0; rr < 8 && !spot; rr++) for (let dy = -rr; dy <= rr && !spot; dy++) for (let dx = -rr; dx <= rr; dx++) { const x = a[1] + dx, y = a[2] + dy; if (passable(x, y) && !campBan(x, y) && !OB[K(x, y)] && DIRS.every(([u, v]) => !OB[K(x + u, y + v)] && passable(x + u, y + v))) { spot = [x, y]; break; } }
    P.x = spot[0]; P.y = spot[1]; addItem('wood', 6); addItem('tinder', 1); ok(campLight(), '生不了火');
    const f = S.fires[0]; firePrompt(f.x, f.y); out.fireMenu = [...hmEl.querySelectorAll('.opt')].map(e => e.textContent);
    ok(out.fireMenu.some(t => t.includes('烹食')) && out.fireMenu.some(t => t.includes('煉藥')), '營火選單沒有烹食、煉藥');
    headClose(); ok(craftStation(craftNew('yao', 'fire')).why.includes('行腳藥爐'), '營火沒藥爐也能煉');
    addItem('stove', 1); ok(!craftStation(craftNew('yao', 'fire')).why, '營火有藥爐還不能煉');
    addItem('meat', 1); c = craftNew('peng', 'fire'); craftFill(c, 'r_ra'); ok(craftMake(c) && countItem('ration') === 1, '營火烤不出乾糧 ' + lastLog());
    ok(!craftMethods(craftNew('peng', 'fire')).includes('zhu'), '沒行腳鍋也能煮'); addItem('pot_walk', 1); ok(craftMethods(craftNew('peng', 'fire')).includes('zhu'), '有行腳鍋不能煮');
    P.x += 6; ok(craftStation(craftNew('peng', 'fire')).why, '離開營火還能烤');

    // 4. 礦鎬、捕獸夾：鐵砧、粗鐵 2、爐火費 3 兩、2 小時
    reset(); P.x = ANV[0]; P.y = ANV[1] + 1; addItem('ore_fe', 2); addItem('pig_iron', 2);
    c = craftNew('duan', 'hy_smith'); ok(craftPlan(c).why.length, '沒選圖樣也能打');
    craftFill(c, 'p_pickaxe'); const g0 = P.gold, t1 = S.t;
    ok(craftMake(c) && countItem('pickaxe') === 1 && countItem('ore_fe') === 0 && P.gold === g0 - 3 && S.t - t1 === 120 && P.prof.duan.xp + P.prof.duan.lv > 0, '礦鎬打不出來 ' + lastLog());
    c = craftNew('duan', 'hy_smith'); craftFill(c, 'p_trap'); ok(c.input.pig_iron === 2, '捕獸夾沒拿生鐵填料');
    ok(craftMake(c) && countItem('trap') === 2, '捕獸夾打不出來（一次兩個）' + lastLog());
    c = craftNew('duan', 'hy_smith'); craftFill(c, 'p_saber'); ok(craftPlan(c).why.length, '長刀沒學也能打');
    ok(!craftTeachable(c).some(R => R.id === 'p_saber'), '沒入洪爐會也能學良樣（V2-Y：要匠徒）');
    gd('honglu').rank = 1; ok(craftTeachable(c).some(R => R.id === 'p_saber'), '洪爐會匠徒在石記學不到長刀');
    const g1 = P.gold; ok(craftLearn(c, 'p_saber') && P.gold === g1 - 12 && craftKnown('duan', craftRecipes('duan').find(R => R.id === 'p_saber')), '買不到長刀圖樣');
    addItem('ore_fe', 3); craftFill(c, 'p_saber'); ok(craftMake(c) && countItem('saber') === 1, '學了長刀還打不出來 ' + lastLog());

    // 5. 成品用了有效果
    reset(); addItem('pot_hp', 1); P.hp = 20; useItem(P.inv.findIndex(i => i.id === 'pot_hp')); ok(P.hp >= 50, '金創藥水沒回血');
    addItem('antidote', 1); P.poison = 3; useItem(P.inv.findIndex(i => i.id === 'antidote')); ok(P.poison === 0 && !countItem('antidote'), '解毒丸沒解毒');
    addItem('r_ck_ginger', 1); P.cold = 60; useItem(P.inv.findIndex(i => i.id === 'r_ck_ginger')); ok(P.cold <= 36, '薑湯沒驅寒 ' + P.cold);
    addItem('cf_ft', 1); P.fat = 50; useItem(P.inv.findIndex(i => i.id === 'cf_ft')); ok(P.fat < 40, '無名醒神湯沒減疲累');

    // 6. 面板與鍵盤：點左邊背包格子放材料（PF：材料改成背包格子，數字鍵不再放料）、Enter 製作（ACT_FAST 下不玩小遊戲、當普通）、Esc 關閉
    reset(); P.x = TAB[0]; P.y = TAB[1] + 1; addItem('herb_zx', 2); interactObj(TAB[0], TAB[1]);
    ok(PANEL.rid === 'r_hp' && PANEL.c.input.herb_zx === 2, '一打開沒選好做得出來的那一張 ' + PANEL.rid);
    PANEL.on.free.call(PANEL); renderPanel();   // 清掉，自己點格子放
    for (let i = 0; i < 2; i++) panelEl.querySelector('.grid .gc[data-act="add"][data-arg="herb_zx"]').click();
    out.kb = { input: JSON.stringify(PANEL.c.input), out: panelEl.querySelector('.detail').dataset.out };
    ok(PANEL.c.input.herb_zx === 2 && out.kb.out === 'pot_hp', '點格子放不了材料 ' + JSON.stringify(out.kb));
    document.dispatchEvent(new KeyboardEvent('keydown', { code: 'Enter', bubbles: true }));
    ok(countItem('pot_hp') === 1 && PANEL, 'Enter 沒製作');
    document.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', bubbles: true })); ok(!PANEL, 'Esc 沒關面板');
    // 存讀檔：學過的方子留著；舊存檔沒有打造熟練要補上
    reset(); P.learned = ['r_zx']; save(); const sv = JSON.parse(localStorage.getItem(SAVE_KEY)); delete sv.player.prof.duan; localStorage.setItem(SAVE_KEY, JSON.stringify(sv));
    ok(loadState(localStorage.getItem(SAVE_KEY)) && P.learned.includes('r_zx') && P.prof.duan, '存讀檔不對');
    return { out, fail };
  });
  console.log(JSON.stringify(r.out));
  // 截圖：三種製作（放了材料）、營火選單、手機寬度
  const shot = async (name, fn) => { await p.evaluate(fn); await p.waitForTimeout(150); await p.screenshot({ path: SHOT + name + '.png' }); };
  await p.evaluate(() => { newGame(); closePanel(); P.gold = 200; ['herb_zx', 'leaf_qx', 'vine_du', 'blood_moss', 'meat', 'yam', 'ginger', 'ore_fe', 'pig_iron', 'ghost_mush'].forEach(k => addItem(k, 3)); addItem('honey', 1); addItem('wine', 1); });
  await shot('yao', () => { craftPanel('yao', 'hy_apoth'); craftFill(PANEL.c, 'r_hp'); PANEL.c.input.leaf_qx = 1; renderPanel(); });
  await shot('peng', () => { closePanel(); craftPanel('peng', 'hy_inn'); craftFill(PANEL.c, 'r_ck_stew'); renderPanel(); });
  await shot('duan', () => { closePanel(); craftPanel('duan', 'hy_smith'); craftFill(PANEL.c, 'p_pickaxe'); renderPanel(); });
  await shot('fire', () => { closePanel(); const a = AREAS.find(a => a[0] === '青霧藥林'); P.x = a[1]; P.y = a[2]; S.fires = [{ x: P.x + 1, y: P.y, until: S.t + 240 }]; fireSync(); firePrompt(P.x + 1, P.y); });
  await p.setViewportSize({ width: 390, height: 844 });
  await shot('mobile_yao', () => { closePanel(); craftPanel('yao', 'fire'); craftFill(PANEL.c, 'r_hp'); renderPanel(); });
  await shot('mobile_duan', () => { closePanel(); P.x = 99; P.y = 25; craftPanel('duan', 'hy_smith'); craftFill(PANEL.c, 'p_trap'); renderPanel(); });
  const wide = await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && panelEl.scrollWidth <= panelEl.clientWidth + 1);
  if (!wide) r.fail.push('手機寬度破版');
  console.log('ERRS', errs);
  if (r.fail.length || errs.length) { console.log('FAIL', r.fail); process.exitCode = 1; } else console.log('craft ok');
  await b.close();
})();
