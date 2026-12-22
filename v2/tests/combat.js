// V2-K 地圖上的戰鬥與技能列。用法：node v2/tests/combat.js [截圖資料夾]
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
  // 野外一塊空地：玩家站中間，其他怪先清掉
  const arena = () => p.evaluate(() => {
    newGame(); closePanel();
    for (const e of S.ents) if (e.k === 'mon') e.dead = 1;
    const free = (x, y) => passMon(x, y) && !OB[K(x, y)] && !entAt(x, y);
    for (let y = 60; y < MH - 3; y++) for (let x = 3; x < 40; x++) if ([[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [1, 1], [-1, 1], [1, -1]].every(([dx, dy]) => free(x + dx, y + dy))) { P.x = x; P.y = y; return [x, y]; }
  });
  const spot = await arena();
  const r = await p.evaluate(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); }, out = {};
    const foe = (id, dx, dy) => { const e = spawnFoe(id, P.x + dx, P.y + dy); e.bar = 0; return e; };
    const clear = () => { for (const e of S.ents) if (e.k === 'mon') e.dead = 1; P.bleed = P.poison = 0; P.shield = null; P.cds = {}; };
    // 1. 速度高的敵人比你多出手：毒蟲（速度 14，有效 12）對你（10）
    let n = 0; const mt = monTurn; monTurn = (e) => { if (!e.zq) n++; };   // 野外的坐騎（tame.js）會在這張圖上出沒，不算進來   // 只數出手，不動
    const bug = foe('bug', 3, 0); for (let i = 0; i < 30; i++) endTurn();
    out.bugActs = n; ok(n >= 34 && n <= 38, '毒蟲 30 手應出手約 36 次，實際 ' + n);
    n = 0; bug.dead = 1; const boar = foe('boar', 3, 0); for (let i = 0; i < 30; i++) endTurn();
    out.boarActs = n; ok(n >= 26 && n <= 28, '山豬（速度 8）30 手應出手約 27 次，實際 ' + n);
    n = 0; addItem('mail', Math.ceil(carryCap() * 1.05 / ITEMS.mail.w)); out.slowV = vOf(playerSpeed());
    for (let i = 0; i < 30; i++) endTurn(); out.boarVsLoaded = n; ok(n > 30, '背太重時山豬應比你多出手 ' + n);
    takeItems('mail', countItem('mail')); monTurn = mt; boar.dead = 1;
    // 2. 蓄力：山豬蓄力，你走開一格，重擊落空；站著不動就吃重擊
    const hb = foe('boar', 1, 0); hb.pi = 1;   // pat[1] = charge
    ok(foeIntent(hb) === 'charge' && foeAct(hb) && hb.charged && foeIntent(hb) === 'heavy', '山豬沒有蓄力');
    P.hp = 80; tryMove(-1, 0); hb.bar = 0;   // 走一步（山豬條不滿，這一步牠不動）
    const hp0 = P.hp; ok(foeAct(hb) && !hb.charged && P.hp === hp0, '走開後重擊沒有落空');
    let heavy = 0, light = 0, hits = 0;
    P.x = hb.x - 1; for (let i = 0; i < 300; i++) { hb.charged = 1; P.hp = 999; foeAct(hb); if (P.hp < 999) { heavy += 999 - P.hp; hits++; } }
    out.heavyAvg = +(heavy / hits).toFixed(1);
    hits = 0; for (let i = 0; i < 300; i++) { hb.pi = 0; P.hp = 999; foeAct(hb); if (P.hp < 999) { light += 999 - P.hp; hits++; } }
    out.atkAvg = +(light / hits).toFixed(1);
    ok(out.heavyAvg > out.atkAvg * 1.8, '重擊沒有比一般攻擊重 ' + out.heavyAvg + ' / ' + out.atkAvg);
    clear();
    // 3. 招式：倍率與冷卻。刀劍 30 學會橫斬、奪命：照學會的先後放上技能列的空格（P.bar 是唯一來源，不插隊）
    P.bar = []; P.prof.dao.lv = 30; for (const id of ['t_slash', 't_execute']) { delete P.sk[id]; learnSk(id, 'self'); }
    P.fat = 10; const w = foe('wolf', 1, 0); w.hp = w.mhp = 9999;
    const sl = barSlots(); out.slots = sl.map(s => s.id);
    ok(sl.length === 2 && sl[0].id === 't_slash' && sl[1].id === 't_execute', '技能列放上的不對 ' + out.slots);
    const ex = sl.findIndex(s => s.id === 't_execute');
    ok(useSlot(ex) === 'done' && P.cds.t_execute === 4 && Math.round(P.fat) === 16, '奪命用完冷卻或疲累不對 ' + JSON.stringify(P.cds) + ' ' + P.fat);
    ok(useSlot(ex) === '' && P.cds.t_execute === 4, '冷卻中還能用');
    for (let i = 0; i < 4; i++) endTurn(); ok(!P.cds.t_execute, '出四手後冷卻沒清');
    let d1 = 0, d15 = 0; for (let i = 0; i < 600; i++) { w.hp = 9999; d1 += strike(w, { mult: 1, sure: 1, label: 't' }); d15 += strike(w, { mult: 1.5, sure: 1, label: 't' }); }
    out.multRatio = +(d15 / d1).toFixed(2); ok(out.multRatio > 1.4 && out.multRatio < 1.6, '奪命倍率不像 1.5 ' + out.multRatio);
    w.bleed = 3; let dv = 0; for (let i = 0; i < 300; i++, w.hp = 9999) dv += strike(w, { mult: TECH.t_execute.vsBleed, sure: 1, label: 't' });
    out.vsBleed = +(dv / 300 / (d1 / 600)).toFixed(2); ok(out.vsBleed > 1.85, '對流血的敵人應 200% ' + out.vsBleed);
    // 兩隻貼身：單體招式進瞄準，橫斬（全體）直接打兩隻
    const w2 = foe('wolf', -1, 0); w2.hp = w2.mhp = 9999; P.cds = {};
    ok(useSlot(ex) === 'aim', '兩個敵人時沒進瞄準');
    const h1 = w.hp, h2 = w2.hp; for (let i = 0; i < 6; i++) { P.cds = {}; useSlot(0); }
    ok(w.hp < h1 && w2.hp < h2, '橫斬沒打到兩隻');
    // 盾擊打斷蓄力
    clear(); addItem('buckler', 1); equip('buckler'); P.prof.dun.lv = 15; delete P.sk.t_bash; learnSk('t_bash', 'self');
    const sb = foe('boar', 1, 0); sb.hp = 999; sb.charged = 1; const bi = barSlots().findIndex(s => s.id === 't_bash');
    ok(bi >= 0 && useSlot(bi) === 'done' && !sb.charged && sb.bar < 50, '盾擊沒打斷蓄力或沒失衡 ' + sb.bar);   // 沒失衡這一手後條會是 81
    // 4. 流血、中毒每拍結算（10 刻一拍；不是出手的一步，例如做事、休息，每步 10 刻）
    clear(); P.hp = 50; P.bleed = 3; S.tk = 0; passTime(2, {}); out.bleedHp = +P.hp.toFixed(2);
    ok(Math.abs(P.hp - 48 - 1 / 30) < 0.01 && P.bleed === 2, '一拍流血應扣 2 ' + P.hp);
    passTime(6, {}); ok(P.bleed === 0 && Math.abs(P.hp - 44 - 4 / 30) < 0.01, '流血三拍後沒停 ' + P.hp);
    // 流血致死寫出是誰造成的（V2-AB）
    clear(); const bk = foe('corpse_king', 1, 0); for (let i = 0; i < 40 && !(P.bleed > 0); i++) { P.hp = 60; bk.charged = 0; bk.pi = FOE.corpse_king.pat.indexOf('bleed'); foeAct(bk); }
    bk.dead = 1; P.hp = 1; S.tk = 0; passTime(2, {}); out.bleedDie = S.over && S.over.cause;
    ok(out.bleedDie === '窯屍王留下的傷口' && S.log.slice(-1)[0].t.includes('窯屍王'), '流血致死沒寫是誰造成的 ' + out.bleedDie);
    // 第 37 批 7E：倒下的面板講清楚在哪、幾點醒、丟多少錢；提示列說敵人下一手；沒寫皮肉的獸打死不出錯
    { const t = panelEl.textContent; ok(/窯神廟/.test(t) && /早上八點/.test(t) && new RegExp(Math.floor(P.gold / 2) + ' 兩').test(t) && /東西都還在/.test(t), '倒下的面板沒講清楚 ' + t.slice(0, 120)); }
    S.over = null; closePanel(); P.hp = 50; clear();
    { const hw = foe('wolf', 1, 0); hw.aw = 1; hw.pi = FOE.wolf.pat.indexOf('bleed'); out.fightHint = fightHint(); ok(/灰髯狼下一手：撕咬/.test(out.fightHint) && /撞上去打/.test(out.fightHint), '提示列沒說敵人下一手 ' + out.fightHint); hw.dead = 1; }
    { const lw = foe('wolf', 1, 0); lw.aw = 1; lw.seen = S.t; lw.hx = lw.x + 30; lw.hy = lw.y; S.log.push({ t: '—', c: '' }); P.hp = 80; monTurn(lw); ok(lw.aw && !S.log.slice(S.log.map(m => m.t).lastIndexOf('—') + 1).some(m => /甩掉/.test(m.t)), '貼身打著的狼追過頭就「甩掉」 ' + S.log.slice(S.log.map(m => m.t).lastIndexOf('—') + 1).map(m => m.t)); lw.dead = 1; }
    { const sw = foe('wolf', 1, 0); sw.hp = sw.mhp = 9999; S.log.push({ t: '—', c: '' }); for (let i = 0; i < 20; i++) strike(sw, { mult: 1, label: '普攻' }); ok(S.log.slice(S.log.map(m => m.t).lastIndexOf('—') + 1).every(m => !/以普攻/.test(m.t)) && S.log.slice(S.log.map(m => m.t).lastIndexOf('—') + 1).some(m => /^你(一記會心，)?打中灰髯狼/.test(m.t)), '普攻的訊息 ' + S.log.slice(S.log.map(m => m.t).lastIndexOf('—') + 1).map(m => m.t).filter(t => /以普攻/.test(t))); sw.dead = 1; }
    { const ls = foe('bsx_shi', 1, 0); let er = ''; try { foeDown(ls); } catch (x) { er = x.message; } ok(!er && ls.dead, '冰蝨打死出錯 ' + er); }
    // 第 37 批 7P：重擊、施術前一律有一手預兆；崩岩擊冷卻 5、打防禦中只穿透一部分；獵弓新角色穿得上、穿不上的弓按 Q 說差多少；被動的獵物不先動手；頭三天沒有帶劫匪的路事
    ok(Object.keys(FOE).every(k => !(FOE[k].pat || []).includes('spell') && !((FOE[k].pat || []).includes('heavy') && FOE[k].heavy)), '還有沒預兆的重擊、施術 ' + Object.keys(FOE).filter(k => (FOE[k].pat || []).some(x => x === 'spell' || (x === 'heavy' && FOE[k].heavy))));
    { const nu = foe('fd_nu', 3, 0); nu.pi = 0; nu.aw = 1; S.log.push({ t: '—', c: '' }); foeAct(nu); ok(nu.charged === 'spell' && /舉弩瞄準/.test(S.log[S.log.length - 1].t), '弩手放箭前沒瞄準 ' + S.log[S.log.length - 1].t); nu.dead = 1; }
    ok(SKILL_TECH.beng.cd === 5 && SKILL_TECH.beng.pierce < 1, '崩岩擊冷卻、穿透沒改');
    { const gw = foe('wolf', 1, 0); gw.hp = gw.mhp = 99999; gw.guard = 6; let a = 0, c = 0; P.prof.dao.lv = 30; for (let i = 0; i < 2000; i++) { a += Math.max(0, strike(gw, { mult: 1, label: '普攻' })); c += Math.max(0, strike(gw, { mult: 1.7, label: '崩岩擊', pierce: SKILL_TECH.beng.pierce })); } out.bengGuard = c / a; ok(c / a <= 2.5 && c / a > 1.7, '崩岩擊打防禦中的倍數 ' + (c / a)); gw.dead = 1; }
    ok(ITEMS.bow.req.shen <= 10, '獵弓新角色穿不上');
    { P.attr.shen = 10; addItem('m2_bow', 1); out.bowWhy = bowWhy(); ok(/柳葉弓要身法 11，你只有 10，還差 1/.test(out.bowWhy), 'Q 沒說弓為什麼用不了 ' + out.bowWhy); P.inv = P.inv.filter(i => i.id !== 'm2_bow'); }
    clear(); { const gg = foe('qq2_guan', 2, 0); gg.aw = 0; gg.hx = gg.x; gg.hy = gg.y; monTurn(gg); ok(!gg.aw && !dangerNear(), '灌灌看見人就撲上來，或算成附近有敵人 ' + gg.aw + ' ' + S.ents.filter(e => !e.dead && isHostile(e) && mdist(e, P) <= 6).map(e => e.mon || e.def)); ok(FOE.qq2_guan.hp === 14, '灌灌的血沒退回 ' + FOE.qq2_guan.hp); gg.hp -= 3; monTurn(gg); ok(gg.aw, '灌灌挨打不還手'); gg.dead = 1; }
    { const d0 = S.t, s0 = S.seed, X = dynX(); let bad = 0, n = 0; S.t = 1440 + 360; DYN_ON = true;
      for (let i = 0; i < 40; i++) { S.seed = 5000 + i * 7919; X.ev = []; dyEvDawn(); n += X.ev.length; bad += X.ev.filter(v => v.kind === 'trader' || v.kind === 'biao').length + (pCamp('gd') + pCamp('yj') + pCamp('yk') > 0 ? 1 : 0); S.ents = S.ents.filter(e => !e.ev); }
      X.ev = []; S.seed = s0; S.t = d0; ok(!bad && n > 0, `頭三天有帶劫匪的路事或流寇營 ${bad}（路事共 ${n}）`); }
    clear();
    const pw = foe('wolf', 3, 0); pw.poison = 2; pw.bleed = 1; const ph = pw.hp; S.tk = 0; passTime(2, {});
    ok(ph - pw.hp === 5, '敵人一拍應扣流血 2＋中毒 3，實際 ' + (ph - pw.hp));
    refreshHUD(); P.bleed = 2; P.poison = 1; refreshHUD(); ok(/流血 2/.test($('tags').textContent) && /中毒 1/.test($('tags').textContent), '狀態卡沒顯示流血中毒');
    // 防禦、待機、符
    clear(); P.fat = 30; idleTurn(); ok(P.fat < 27, '待機沒減疲累');
    defendTurn(); ok(P.defend === 1, '防禦沒架起'); endTurn(); ok(!P.defend, '下一手後防禦還在');
    const fw = foe('wolf', 1, 0); P.gold = 100; ok(buyFu('fu_dingpo') === '' && buyFu('fu_hushen') === '' && P.gold === 76, '窯神廟請符不對');
    buyFu('fu_dingpo'); ok(buyFu('fu_dingpo') !== '' && countItem('fu_dingpo') === 2, '定魄符一天應只有 2 張');
    useItem(P.inv.findIndex(i => i.id === 'fu_dingpo')); ok(fw.bar < 50 && countItem('fu_dingpo') === 1, '定魄符沒讓敵人失衡');
    useItem(P.inv.findIndex(i => i.id === 'fu_hushen')); ok(P.shield && P.shield.v > 8, '護身符沒擋');
    // 弓弩：6 格內、要視線
    clear(); unequip('off'); addItem('bow', 1); P.attr.shen = 11; equip('bow');
    const far = foe('wolf', 5, 0), farHp = far.hp; ok(foesInReach().includes(far), '6 格內的敵人射不到'); for (let i = 0; i < 6 && far.hp === farHp; i++) shootNearest(); ok(far.hp < farHp, '射了沒中');
    far.dead = 1; const out7 = foe('wolf', 7, 0); ok(!foesInReach().includes(out7), '7 格外還射得到');
    // 5. 技能列存讀檔
    clear(); unequip('main'); takeItems('pot_hp', 9); addItem('pot_hp', 2); addItem('bread', 1); P.bar = [];   // 開局帶 2 瓶，先拿掉
    ok(barToggle('pot_hp') && barToggle('bread') && barToggle('fu_hushen'), '放不上技能列');
    ok(barToggle('bread') && !onBar('bread'), '取不下');
    renderSkillBar(); out.barDom = $('skills').querySelectorAll('.sk:not(.empty)').length;
    save(); newGame(); ok(!(P.bar || []).length, '新局技能列沒清');
    ok(loadState(localStorage.getItem(SAVE_KEY)) && P.bar.join() === 'pot_hp,fu_hushen', '讀檔後技能列不對 ' + P.bar);
    renderSkillBar(); const cells = $('skills').querySelectorAll('.sk');
    out.cells = cells.length; ok(cells.length === 10 && /2/.test(cells[barSlots().findIndex(s => s.id === 'pot_hp')].textContent), '技能列格數或數量不對');
    // 數字鍵用藥
    P.hp = 30; const pi = barSlots().findIndex(s => s.id === 'pot_hp');
    dispatchEvent(new KeyboardEvent('keydown', { code: 'Digit' + (pi + 1) })); ok(P.hp > 30 && countItem('pot_hp') === 1, '按數字鍵沒用藥');
    return { out, fail };
  });
  console.log(JSON.stringify(r.out));
  // 一場打鬥的實測：開局的你（鏽刃、布衣）對一隻灰髯狼、對一隻山豬，只按普攻
  const sim = await p.evaluate(([sx, sy]) => {
    const res = {};
    for (const id of ['wolf', 'boar']) {
      let wins = 0, hands = 0, hpLeft = 0; const N = 200;
      for (let k = 0; k < N; k++) {
        newGame(); closePanel(); for (const e of S.ents) if (e.k === 'mon') e.dead = 1;
        P.x = sx; P.y = sy;
        const e = spawnFoe(id, P.x + 1, P.y); let h = 0;
        while (!e.dead && !S.over && h < 200) { tryMove(1, 0); h++; }
        if (e.dead) { wins++; hands += h; hpLeft += P.hp; }
      }
      res[id] = { win: wins / N, hands: +(hands / Math.max(1, wins)).toFixed(1), hpLeft: +(hpLeft / Math.max(1, wins)).toFixed(1) };
    }
    return res;
  }, spot);
  console.log('實測', JSON.stringify(sim));
  const dir = process.argv[2];
  if (dir) {
    require('fs').mkdirSync(dir, { recursive: true });
    await arena();
    await p.evaluate(() => {
      P.prof.dao.lv = 12; P.prof.shan.lv = 3; addItem('buckler', 1); equip('buckler'); P.prof.dun.lv = 15;
      addItem('fu_dingpo', 2); addItem('fu_hushen', 1); addItem('pot_hp', 2);
      for (const id of ['fu_dingpo', 'fu_hushen', 'pot_hp']) barToggle(id);
      S.t = 1440 + 13 * 60; FLOATS.length = 0; refreshHUD(); UI.log();
    });
    await p.waitForTimeout(300);
    await p.screenshot({ path: path.join(dir, 'bar.png') });
    await p.screenshot({ path: path.join(dir, 'bar-zoom.png'), clip: { x: 380, y: 730, width: 520, height: 70 } });
    await p.evaluate(() => {
      const a = spawnFoe('wolf', P.x + 1, P.y), c = spawnFoe('wolf', P.x - 1, P.y); a.hp = 13; a.pi = 1; c.hp = 20; c.pi = 3; c.bar = 0; a.bar = 0;
      const d = spawnFoe('boar', P.x, P.y - 2); d.charged = 1; d.hp = 21; d.bar = 0;
      P.bleed = 2; P.cds = { t_bash: 2 }; refreshHUD();
    });
    await p.waitForTimeout(250);
    await p.screenshot({ path: path.join(dir, 'fight.png') });
    await p.screenshot({ path: path.join(dir, 'fight-zoom.png'), clip: { x: 520, y: 280, width: 240, height: 200 } });
    await p.evaluate(() => { skillPress(4); });
    await p.waitForTimeout(250);
    await p.screenshot({ path: path.join(dir, 'aim.png') });
    await p.evaluate(() => aimCancel());
    const cell = await p.$('#skills .sk[data-i="0"]'); await cell.hover(); await p.waitForTimeout(150);
    await p.screenshot({ path: path.join(dir, 'tip.png'), clip: { x: 300, y: 560, width: 700, height: 240 } });
    const cell2 = await p.$('#skills .sk[data-i="2"]'); await cell2.hover(); await p.waitForTimeout(150);
    await p.screenshot({ path: path.join(dir, 'tip-cd.png'), clip: { x: 300, y: 560, width: 700, height: 240 } });
    await p.mouse.move(10, 10);
    await p.setViewportSize({ width: 420, height: 860 });
    await p.waitForTimeout(250);
    await p.screenshot({ path: path.join(dir, 'mobile.png') });
    await p.setViewportSize({ width: 900, height: 700 });
    await p.waitForTimeout(250);
    await p.screenshot({ path: path.join(dir, 'mid.png') });
  }
  console.log(r.fail.length ? 'FAIL ' + JSON.stringify(r.fail) : 'combat ok');
  console.log('ERRS', JSON.stringify(errs));
  await b.close();
  process.exit(r.fail.length || errs.length ? 1 : 0);
})();
