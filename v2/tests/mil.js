// V2-EA 破曉營與從軍：營地與設施、營裡的人、報名與入伍（韓百夫長）、制式裝備不能賣、軍需帳折扣、點卯、操練、打飯、通鋪、
// 五種軍令（巡官道、守夜＋摸營、押軍需＋劫道、收屍還牌、清窟）、擅離回營關禁閉、退伍、逃兵、守線三波、舊存檔補欄位、存讀檔
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  const SEED = await require('./hold')(p);   // 定住：不然每次走的不一樣（SEED=數字 換一局）
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents);
  const r1 = await p.evaluate(() => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    window.T = { fail, out, ok };
    const at = (hour, d) => { S.t = (d === undefined ? Math.floor(S.t / 1440) : d) * 1440 + hour * 60; SHL_TIME._force({ wx: 'clear' }); };
    const who = (id) => S.ents.find(e => e.def === id && !e.dead);
    const rest = () => { P.fat = 0; P.sat = 80; P.thirst = 0; P.hp = maxHp(); };
    const near = (x, y) => { for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1], [1, 1], [-1, 1]]) if (passable(x + dx, y + dy) && !entAt(x + dx, y + dy)) { P.x = x + dx; P.y = y + dy; return; } P.x = x; P.y = y + 1; };
    Object.assign(window, { at, who, rest, near });
    rest(); at(10, 2); P.gold = 800; P.karma = 0;
    exitGo(MAPS.wild.exits.find(e => e.to === 'guandao')); at(10); outBack(S.t); mapTick();
    ok(mapId() === 'guandao', '沒到官道');

    // 1. 營地與設施：木柵、轅門、望樓、校場、伙房、軍令牌；營裡的人都在
    const ob = (x, y) => OB[K(x, y)];
    ok(ob(60, 7) === O.PALISADE || ob(60, 7), '營地西北角沒有木柵');
    ok(passable(74, 26) && passable(75, 26) && ob(73, 26) === O.MGATE && ob(76, 26) === O.MGATE, '轅門不對');
    ok(CAMP_TOWERS.every(([x, y]) => ob(x, y) === O.MTOWER || passable(x, y)), '望樓不對');
    ok(ob(76, 25) === O.ORDERS && ob(78, 13) === O.FOOT && ob(73, 18) === O.FLAGPOLE && CAMP_DUMMY.every(([x, y]) => ob(x, y) === O.DUMMY) && CAMP_CAULDRON.every(([x, y]) => ob(x, y) === O.CAULDRON), '營裡的設施不在 ' + [ob(76, 25), ob(78, 13), ob(73, 18)]);
    ok(ob(83, 21) === O.COUNTER && MIL_MEDIC.mats.every(([x, y]) => ob(x, y) === O.MAT), '軍需帳櫃台或傷兵帳的鋪不對');
    ok(OB[K(23, 49)] === O.DBOARD, '募兵榜被動到了');
    out.missing = MIL_NPCS.map(d => d.id).filter(id => !who(id));
    ok(!out.missing.length, '營裡少了人：' + out.missing);
    ok(PATROL_PTS.concat(FALLEN_PTS).every(([x, y]) => passable(x, y) && !OB[K(x, y)]), '巡點／倒下的兵的位置不是空地');
    ok(LIGHTS.filter(L => L.mil).length >= 4, '營裡沒點燈');

    // 2. 報名：韓百夫長的從軍按鈕；協勇；入伍要聲望 10、做過一件軍令
    const han = who('np_han'); near(han.x, han.y);
    ok(talkOpts(han, 0).some(o => o.act === 'mil'), '韓百夫長沒有從軍的按鈕');
    interactPanel(han); HEAD.on.mil.call(HEAD); headClose();
    ok(PANEL && panelEl.textContent.includes('破曉軍團'), '從軍面板沒打開');
    panelEl.querySelector('[data-act="join"]').click();
    ok(milRank() === 0, '報名沒當上協勇');
    ok(panelEl.querySelector('[data-act="enlist"]').disabled, '沒聲望也能入伍');
    closePanel();
    ok(ordWhy('clear') && !ordWhy('patrol'), '協勇的軍令限制不對');

    // 3. 巡官道：三處換旗、回軍令牌交差
    P.x = 76; P.y = 24; interactObj(76, 25); ok(PANEL && panelEl.textContent.includes('軍令牌'), '撞軍令牌沒打開');
    panelEl.querySelector('[data-act="take"][data-arg="patrol"]').click(); closePanel();
    ok(S.mil.ord && S.mil.ord.op === 'patrol' && PATROL_PTS.every(([x, y]) => ob(x, y) === O.PFLAG), '接巡官道沒插旗');
    for (const [x, y] of PATROL_PTS) { near(x, y); interactObj(x, y); }
    ok(S.mil.ord.flags.every(Boolean) && OVAR[K(...PATROL_PTS[0])] === 1, '換旗不對 ' + JSON.stringify(S.mil.ord.flags));
    const rp0 = repOf('dawn'); P.x = 76; P.y = 24; interactObj(76, 25); panelEl.querySelector('[data-act="hand"]').click(); closePanel();
    ok(!S.mil.ord && S.mil.orders === 1 && repOf('dawn') - rp0 === 1 && S.mil.patrolled === day() && !PATROL_PTS.some(([x, y]) => ob(x, y)), '巡官道交差不對');

    // 4. 入伍：兵卒、發制式裝備並穿上；不能賣
    facRep('dawn', 10 - repOf('dawn') + 0.5);
    const bai = who('px_bai'); near(bai.x, bai.y);
    ok(talkOpts(bai, 0).some(o => o.act === 'mil') && talkOpts(bai, 0).some(o => o.act === 'mbunk'), '百夫長的按鈕不對');
    interactPanel(bai); HEAD.on.mil.call(HEAD); headClose();
    panelEl.querySelector('[data-act="enlist"]').click(); closePanel();
    ok(milIn() && milRank() === 1 && countItem('blade_short') && countItem('buckler') && countItem('leather') && P.eq.off === 'buckler', '入伍沒發裝備 ' + JSON.stringify(P.eq));
    const qm = who('np_suanpan'); near(qm.x, qm.y);
    const gi = P.inv.findIndex(it => it.id === 'buckler');
    ok(sell(qm, gi, 1) === GEAR_NO && countItem('buckler') === 1, '制式裝備賣得掉');
    dropItem(gi); ok(countItem('buckler') === 1, '制式裝備丟得掉');

    // 5. 軍需帳：開店、兵卒九折
    const sid = SHOPS.px_quarter.stock[0][0];
    const pIn = buyPrice(qm, sid); S.mil.svc = 0; const pOut = buyPrice(qm, sid); S.mil.svc = 1;
    out.price = [sid, pIn, pOut];
    ok(pIn < pOut || pOut <= 2, '軍需帳沒打折 ' + out.price);
    interactPanel(qm); ok(HEAD && HEAD.e === qm, '軍需官沒有按鈕'); headClose();
    return { fail, out };
  });
  if (r1.fail.length) console.log('part1', r1.fail);

  // 6. 點卯：當值日 06:00–08:00 站上空位；當天交一件軍令（收屍還牌）
  const r2 = await p.evaluate(() => {
    const { ok, out } = T; const X = S.mil;
    const d = nextDuty(); ok(d && d > mDay(), '沒有下次當值日');
    S.t = (d - 1) * 1440 + 360 + 30; milTick(); rest();
    ok(mDay() === d && isDuty(d), '當值日算錯 ' + [mDay(), d]);
    ok(stirTags().includes('當值'), '狀態牌沒標當值');
    P.x = CAMP_SLOT[0] + 1; P.y = CAMP_SLOT[1]; closePanel(); headClose(); mapStepped();
    ok(!X.roll[d], '沒站上空位就點了卯');
    P.x = CAMP_SLOT[0]; P.y = CAMP_SLOT[1]; mapStepped();
    out.rollAct = !!ACT;
    return { d };
  });
  await p.waitForFunction((d) => S.mil.roll[d], r2.d, { timeout: 5000 }).catch(() => {});
  const r3 = await p.evaluate((d) => {
    const { ok, out } = T; const X = S.mil;
    ok(X.roll[d] && !X.circ, '站上空位沒點到卯');
    // 收屍還牌
    P.x = 76; P.y = 24; ordTake('tag'); const o = X.ord, [fx, fy] = FALLEN_PTS[o.at];
    ok(OB[K(fx, fy)] === O.MFALLEN, '倒下的兵沒擺出來');
    near(fx, fy); interactObj(fx, fy);
    ok(countItem('mil_tag') === 1 && OB[K(fx, fy)] !== O.MFALLEN && ordReady(o), '取軍牌不對');
    P.x = 76; P.y = 24; ordHandIn();
    ok(!X.ord && X.turned[mDay()] && !countItem('mil_tag'), '交軍牌不對');
    const m0 = X.missed; S.t = d * 1440 + 360 + 10; milTick();
    ok(X.missed === 0 && !X.circ, '當值辦完了隔天還是記沒到 ' + [m0, X.missed]);

    // 7. 操練：木人樁 15 兩、4 小時、熟練
    at(10); rest(); const g0 = P.gold, t0 = S.t, wt = weaponType(), pf0 = JSON.stringify(P.prof || {});
    const [dx, dy] = CAMP_DUMMY[0]; near(dx, dy); interactObj(dx, dy);
    ok(g0 - P.gold === 15 && S.t - t0 >= 240 && JSON.stringify(P.prof || {}) !== pf0 && P.fat >= 20, '操練不對 ' + [g0 - P.gold, S.t - t0, wt]);

    // 8. 打飯：08:00 開飯；一頓只領一次
    at(8); P.sat = 30; const [cx, cy] = CAMP_CAULDRON[0]; near(cx, cy); interactObj(cx, cy);
    ok(P.sat >= 60 && X.meal, '打飯沒吃到 ' + P.sat);
    at(8); const s1 = P.sat; interactObj(cx, cy); ok(P.sat === s1, '一頓領了兩次');
    at(11); interactObj(cx, cy); ok(P.sat === s1, '沒開飯也打得到');

    // 9. 通鋪：在役免費，睡到 06:00
    at(22); P.fat = 80; const g1 = P.gold; milBunk(CAMP_BUNK);
    ok(hour() === 6 && P.fat === 0 && P.gold === g1, '營房歇宿不對 ' + [hour(), P.fat]);

    // 10. 傷兵帳：治傷
    at(10); P.hp = 5; const wen = who('np_wen'); near(wen.x, wen.y);
    interactPanel(wen); ok(HEAD && HEAD.on.mheal, '醫官沒有治傷'); HEAD.on.mheal.call(HEAD); headClose();
    ok(P.hp === maxHp(), '治傷沒回滿');

    // 11. 守夜：19:00 後站上望樓；第二段之後有人摸上來
    S.mil.ord = null; at(20); rest(); ordTake('night'); const on = X.ord; on.amb = 2;
    const tw = CAMP_TOWERS[on.post]; P.x = tw[2]; P.y = tw[1]; closePanel(); headClose(); mapStepped();
    return {};
  }, r2.d);
  await p.clock.runFor(3000); await p.waitForFunction(() => S.mil.ord && S.mil.ord.fight, null, { timeout: 5000 }).catch(() => {});
  const r4 = await p.evaluate(() => {
    const { ok, out } = T; const X = S.mil, o = X.ord;
    const foes = S.ents.filter(e => e._mil && !e.dead);
    out.night = { seg: o && o.seg, fight: o && o.fight, foes: foes.length };
    ok(o && o.fight && foes.length === 2 && foes.every(e => inCamp(e.x, e.y)), '摸營沒發生 ' + JSON.stringify(out.night));
    for (const e of foes) killEnt(e, P);
    milTick(); ok(o.done && ordReady(o), '打退摸營的賊沒算數');
    ordHandIn(); ok(!X.ord, '守夜交不了差');

    // 12. 押軍需：騾車跟著你走到關倉；劫道
    at(9); rest(); ordTake('convoy'); const c = X.ord; c.rob = 1;
    let cart = who('px_cart'); ok(cart && inCamp(cart.x, cart.y), '騾車沒出來');
    const stay = cart.x; P.x = 40; P.y = 40; npcTurn(cart); ok(cart.x === stay, '你不在旁邊騾車也走');
    let robbed = 0;
    for (let i = 0; i < 400 && X.ord; i++) {
      cart = who('px_cart'); if (!cart) break;
      if (c.robbed && !robbed) { robbed = 1; out.robbers = S.ents.filter(e => e._mil && !e.dead).length; npcTurn(cart); ok(!who('px_cart') || who('px_cart').x === cart.x, '劫道時騾車還在走'); for (const e of S.ents.filter(e => e._mil && !e.dead)) killEnt(e, P); }
      { const at = [[1, 0], [-1, 0], [0, -1], [0, 1]].map(([x, y]) => [cart.x + x, cart.y + y]).find(([x, y]) => passable(x, y) && !entAt(x, y)); if (at) [P.x, P.y] = at; }   // 路往南走：你最後才站南邊，免得自己擋著騾車
      npcTurn(cart); S.t += 2;   // 鐘要走：找路一刻只給一次，停在同一刻的話，被路人擋一下就再也不找了
    }
    out.convoy = { left: !!X.ord, wp: c.wp, robbed: c.robbed, robbers: out.robbers };
    ok(!X.ord && !who('px_cart') && c.robbed && out.robbers === 2, '押軍需沒送到 ' + JSON.stringify(out.convoy));

    // 13. 清窟（V2-LB 照舊版）：兵卒起；指定古窯或祭窟，在那裡打掉一群就算清了一層
    ok(!ordWhy('clear'), '兵卒不派清窟');
    ordTake('clear'); ok(['guyao', 'jiku'].includes(X.ord.to), '清窟沒指定地城 ' + X.ord.to);
    const de = spawnFoe('wolf', 66, 41); de.dun = 1; de.grp = 1; killEnt(de, P); ok(!X.ord.ok, '不在指定的地城也算清窟');
    X.ord.to = 'guyao'; const gx = [P.x, P.y]; dunEnter();
    const grp = S.ents.filter(e => e.dun && !e.dead && e.grp === S.ents.find(x => x.dun && !x.dead && !x.boss).grp);
    out.clearGrp = grp.length; killEnt(grp[0], P); ok(grp.length === 1 || !X.ord.ok, '一群還沒打完就算清了');
    for (const e of grp.slice(1)) killEnt(e, P);
    ok(X.ord.ok && ordNote(X.ord).includes('亂葬古窯清了一層'), '古窯打掉一群沒算清窟');
    gotoMap('guandao', ...gx); ordHandIn(); ok(!X.ord, '清窟交不了差');

    // 14. 擅離：兩次沒當值；回營關禁閉一日、罰餉
    at(10); X.missed = 1; const d = nextDuty(); S.t = d * 1440 + 360 + 10; milTick();   // 當值日 d 過了沒點卯
    ok(X.awol !== null && X.circ, '兩次沒當值沒記擅離 ' + JSON.stringify({ m: X.missed, a: X.awol, d, md: mDay() }));
    ok(stirTags().includes('擅離'), '狀態牌沒標擅離');
    P.x = 74; P.y = 24; closePanel(); headClose(); const t0 = S.t; mapStepped();
    ok(X.awol === null && X.fine === 1 && S.t - t0 >= 1440 && inCamp(P.x, P.y), '回營沒關禁閉 ' + [X.awol, X.fine, S.t - t0, P.x, P.y]);

    // 15. 期滿退伍：繳回裝備、退伍銀 30
    at(10); X.termStart = mDay() - 30; X.payNext = mDay() + 5; S.t += 1440; milTick();
    ok(X.due && X.terms === 1, '服滿一期沒算 ' + [X.due, X.terms]);
    const g0 = P.gold; milDischarge();
    ok(!milIn() && P.gold - g0 === 30 && !countItem('buckler') && !countItem('leather') && milRank() === 1, '退伍不對 ' + [P.gold - g0, countItem('buckler')]);

    // 16. 再入伍（不用重考）→ 擅離三日 → 逃兵：通緝、裝備成了軍物
    milEnlist(); ok(milIn(), '退伍後再入伍不行');
    X.awol = mDay(); for (let i = 0; i < 3; i++) { S.t += 1440; milTick(); }
    out.desert = { ban: X.ban, w: P.wanted, st: P.inv.filter(it => it.st === 'jun').map(it => it.id) };
    ok(X.ban && !milIn() && P.inv.some(it => it.id === 'buckler' && it.st === 'jun') && gateWhy(1), '逃兵不對 ' + JSON.stringify(out.desert));
    ok(stirTags().includes('逃兵'), '狀態牌沒標逃兵');
    return {};
  });

  // 17. 守線：獸潮起、到拒馬線、三波、兩波之間醫兵包紮
  const r5 = await p.evaluate(() => {
    const { ok, out } = T; const X = S.mil;
    Object.assign(X, { ban: 0, deserter: 0 }); for (const it of P.inv) if (it.st === 'jun') delete it.st;
    if (typeof lawSt === 'function') { const s = lawSt(); s.w = 0; }
    milEnlist(); at(10); rest();
    S.tide = { next: day() + 9, start: day(), end: day() + 1 }; milTick();
    ok(X.line && X.line.st === 'call', '獸潮起了沒召集 ' + JSON.stringify(X.line));
    P.x = LINE_AT[0]; P.y = LINE_AT[1]; milTick();
    ok(X.line.st === 'on' && S.ents.filter(e => e._lf && !e.dead).length === 2 && S.ents.filter(e => e._line).length === 3, '守線沒開始');
    for (let w = 1; w <= 3; w++) {
      for (const e of S.ents.filter(e => e._lf && !e.dead)) killEnt(e, P);
      P.hp = 10; milTick();
      if (w < 3) { ok(X.line.st === 'mid' && P.hp === maxHp() && HEAD && HEAD.on.l_go, `第 ${w} 波後沒包紮`); HEAD.on.l_go.call(HEAD); ok(X.line.wave === w + 1, '沒進下一波'); }
    }
    ok(X.line.st === 'done' && X.top === 1 && X.tide3 === 1 && !S.ents.some(e => e._line), '守滿三波不對 ' + JSON.stringify(X.line));
    ok(gateWhy(2).includes('服滿') || gateWhy(2).includes('聲望'), '升伍長的條件不對：' + gateWhy(2));

    // 18. 舊存檔：沒有 S.mil、或缺欄位
    const keep = S.mil; delete S.mil; ok(milS().rank === -1 && milS().leave && !milIn(), '沒有 S.mil 時預設不對');
    S.mil = { rank: 1, svc: 1, since: 3 }; const m = milS(); ok(m.roll && m.gear && m.leave.used === 0 && m.awol === null && m.since === 3, '舊 S.mil 沒補欄位');
    S.mil = keep;

    // 19. 存讀檔
    at(10); P.x = 74; P.y = 22; save(); const js = () => JSON.stringify(S.mil, (k, v) => k[0] === '_' ? undefined : v), sv = js();
    loadState(localStorage.getItem(SAVE_KEY)); mapTick();
    ok(S.v === 3 && js() === sv && OB[K(76, 25)] === O.ORDERS && who('px_bai'), '讀檔後從軍的東西不見了 ' + [S.v, js() === sv, OB[K(76, 25)], !!who('px_bai')]);
    // 說明頁
    helpPanel(); ok([...panelEl.querySelectorAll('.tab')].some(t => t.textContent === '破曉營與從軍'), '說明沒有破曉營那頁'); closePanel();
    return { fail: T.fail, out: T.out };
  });
  console.log(JSON.stringify(r5.out));
  console.log('ERRS', JSON.stringify(errs.slice(0, 5)));
  if (r5.fail.length || errs.length) { console.log('SEED=' + SEED + ' FAIL\n' + r5.fail.join('\n')); await b.close(); process.exit(1); }
  console.log('mil ok');
  await b.close();
})();
