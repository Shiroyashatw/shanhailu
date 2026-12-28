// V2-FD 白虎軍：兩個入口（守關老卒、里正）、民伕到什長的門檻、兩軍互斥與逃兵互認、關樓前點卯（守關兵排隊）、
// 守稅卡（過路人走來、四個選項、搜出私貨、收錢被同袍看見與檢舉、交班評等與剋扣、離開稅卡）、緝私（兩個兵跟著、夜裡堵私鹽道、拿下與收錢）、
// 抓逃兵（看見你會跑、三個選項）、抓丁（三個選項、破曉兵罰金加倍、稅卡攔下也抓）、軍械坊折扣、倒賣軍需、期滿對帳、逃兵、帶隊突查、勢力面板、狀態牌、說明、舊存檔、存讀檔
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents);
  const r = await p.evaluate(() => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const at = (hour, d) => { S.t = (d === undefined ? Math.floor(S.t / 1440) : d) * 1440 + hour * 60; SHL_TIME._force({ wx: 'clear' }); };
    const who = (id) => S.ents.find(e => e.def === id && !e.dead);
    const rest = () => { P.fat = 0; P.sat = 80; P.thirst = 0; P.hp = maxHp(); };
    const stand = (x, y) => { const o = entAt(x, y); if (o && o.k === 'npc') placeNear(o, x + 3, y); P.x = x; P.y = y; P._path = null; };
    const near = (e) => { for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) if (passable(e.x + dx, e.y + dy) && !entAt(e.x + dx, e.y + dy)) { P.x = e.x + dx; P.y = e.y + dy; return; } };
    const X = () => S.mil;
    rest(); at(10, 2); P.gold = 900; P.karma = 0;

    // 1. 灰窯鎮衙的里正頭上「投白虎軍」；報名當民伕
    const zhou = who('np_zhou'); at(10); zhou.st = 'n'; near(zhou);
    ok(talkOpts(zhou, 0).some(o => o.act === 'bh' && o.label === '投白虎軍'), '里正沒有投白虎軍的按鈕');
    interactPanel(zhou); HEAD.on.bh.call(HEAD); ok(PANEL && panelEl.textContent.includes('白虎軍'), '白虎軍面板沒打開');
    panelEl.querySelector('[data-act="join"]').click(); ok(X().wr === 0, '沒當上民伕');
    ok(panelEl.querySelector('[data-act="enlist"]').disabled, '沒聲望也能入伍當營兵');
    ok(!bhOrdWhy('tax') && bhOrdWhy('smuggle') && bhOrdWhy('catch'), '民伕的軍令限制不對');
    closePanel();
    // 協勇與民伕可以同時當
    milJoin(); ok(X().rank === 0 && X().wr === 0, '協勇與民伕不能同時當');

    // 2. 到渡陰關：關樓的守關老卒也有按鈕；稅箱、白虎旗、隊列空位
    exitGo(MAPS.wild.exits.find(e => e.to === 'guandao')); at(10); outBack(S.t); mapTick();
    ok(mapId() === 'guandao', '沒到官道');
    const ob = (x, y) => OB[K(x, y)];
    ok(ob(...BH_BOX) === O.TAXBOX && ob(...BH_BANNER) === O.BHFLAG && ob(...BH_SLOT) === O.FOOT && passable(...BH_POST) && passable(...BH_STOP), '稅卡或關樓前的佈置不對');
    const ding = who('np_ding'); near(ding);
    ok(talkOpts(ding, 0).some(o => o.act === 'bh'), '守關老卒沒有投白虎軍的按鈕');

    // 3. 守稅卡：過路人一個一個走來，頭上四個選項；搜出私貨；收錢放行同袍亮眼睛、被檢舉；交班上評
    window.BH_TEST = { tv: [{ k: 'merchant', val: 100 }, { k: 'salt', val: 40, hide: 80, nerv: 1, bribe: 20 }, { k: 'merchant', val: 60, bribe: 15 }, { k: 'refugee', val: 5 }], report: 1 };
    bhTake('tax'); ok(X().wo && X().wo.op === 'tax', '接不到守稅卡');
    stand(BH_POST[0] - 1, BH_POST[1]); tryMove(1, 0);
    ok(atPost() && X().sh && X().sh.n === 4, '站上稅卡沒開班');
    const tv1 = HEAD && HEAD.e; ok(tv1 && DEF[tv1.def].bhtv === 'merchant' && tv1.x === BH_STOP[0] && tv1.y === BH_STOP[1], '過路人沒走到稅卡前');
    const rows = HEAD.rows()[0].map(o => o.act); ok(rows.join() === 'bh_tax,bh_search,bh_bribe,bh_pass', '頭上的選項不對：' + rows);
    HEAD.on.bh_tax.call(HEAD); ok(X().sh.tax === 20 && tv1._go, '照章抽稅不對 ' + X().sh.tax);
    ok(HEAD && HEAD.e && DEF[HEAD.e.def].bhtv === 'salt', '第二位沒走來');
    HEAD.on.bh_search.call(HEAD); ok(X().sh.tax === 20 + Math.round(120 * 0.2 + 80 * 0.5), '搜出私貨沒照價抽稅罰沒 ' + X().sh.tax);
    const g1 = who('dy_g1'), g0 = P.gold, f0 = X().fine; g1.x = 37; g1.y = 37; g1.st = 'n';
    HEAD.on.bh_bribe.call(HEAD);
    ok(P.gold - g0 === 15 && g1._mk && g1._mk.c === 'warn' && X().brigP === 1 && P.karma < 0, '收錢放行、同袍檢舉不對 ' + [P.gold - g0, g1._mk && g1._mk.c, X().brigP]);
    HEAD.on.bh_pass.call(HEAD);
    ok(HEAD && HEAD.kind === 'obj' && HEAD.title === '交班' && HEAD.opts.length === 2, '班末沒有交班選單');
    const tr0 = twOf('duyin').T, t0 = X().sh.t0; X().brigP = 0; headDo('c', 0);
    ok(!X().sh && !X().wo && X().wtop === 1 && X().worders === 1 && repOf('warlord') === 3 && twOf('duyin').T - tr0 === 84 && S.t >= t0 + 240, '交班上評不對 ' + [X().wtop, repOf('warlord'), twOf('duyin').T - tr0, S.t - t0]);
    ok(!S.ents.some(e => (DEF[e.def] || {}).bhtv && !e._go), '過路人沒散');
    // 剋扣、離開稅卡
    window.BH_TEST = { tv: [{ k: 'merchant', val: 150 }, { k: 'merchant', val: 150 }] }; at(10);
    bhTake('tax'); stand(BH_POST[0] - 1, BH_POST[1]); tryMove(1, 0); HEAD.on.bh_tax.call(HEAD); HEAD.on.bh_tax.call(HEAD);
    const gS = P.gold; headDo('c', 1);
    ok(P.gold - gS === 18 + WJM_PAY.tax && X().skims === 1 && X().wtop === 1 && X().wtax === 84 + 42, '剋扣不對 ' + [P.gold - gS, X().skims, X().wtax]);
    window.BH_TEST = { tv: [{ k: 'merchant', val: 100 }, { k: 'merchant', val: 100 }] };
    bhTake('tax'); stand(BH_POST[0] - 1, BH_POST[1]); tryMove(1, 0); HEAD.on.bh_tax.call(HEAD); headClose();
    stand(BH_POST[0], BH_POST[1] + 3); waitTurn();
    ok(!X().sh && !X().wo && X().worders === 3, '離開稅卡沒交班');

    // 4. 入伍營兵（聲望 10、做過軍令、沒被通緝）；破曉這邊就不能入伍；點卯
    S.rep.warlord = 12; P.wanted = 2; ok(bhWhy(1).includes('通緝'), '被通緝也能入伍'); P.wanted = 0;
    ok(!bhWhy(1), '入伍條件不對：' + bhWhy(1));
    bhEnlist(); ok(milIn() && milF() === 'wl' && milRank() === 1 && countItem('buckler') && X().rank === 0, '入伍營兵不對');
    ok(gateWhy(1).includes('白虎'), '白虎正式兵還能入破曉');
    ok(bhWhy(2).includes('聲望') || bhWhy(2) === '', '升伍長條件不對：' + bhWhy(2));
    S.rep.warlord = 26; ok(!bhWhy(2), '伍長條件不對：' + bhWhy(2)); bhPromote(); ok(X().wr === 2, '沒升伍長');
    S.rep.warlord = 50; ok(bhWhy(3).includes('300'), '什長沒看稅銀'); X().wtax = 260; window.BH_TEST = { tv: [{ k: 'escort', val: 200 }] };
    bhTake('tax'); stand(BH_POST[0] - 1, BH_POST[1]); tryMove(1, 0); HEAD.on.bh_tax.call(HEAD); headDo('c', 0);
    ok(X().wseason === 1 && !bhWhy(3), '一期收足 300 兩不算 ' + [X().wtax, bhWhy(3)]); X().wr = 1;
    // 軍械坊折扣
    const yan = who('np_yan'), sid = SHOPS.dy_smith.stock[0][0], pIn = buyPrice(yan, sid); X().svc = 0; const pOut = buyPrice(yan, sid); X().svc = 1;
    ok(pIn < pOut, '軍械坊沒打折 ' + [pIn, pOut]);
    // 點卯：當值日 06:00 守關兵排在關樓前，伍長唱名，站上空位
    const d = nextDuty(); at(5, d - 1); S.t += 1; for (let i = 0; i < 40; i++) { S.t = (d - 1) * 1440 + 300 + i * 2; passTime(2, { safe: 1 }); }
    at(6, d - 1); S.t = (d - 1) * 1440 + 360 + 10; for (let i = 0; i < 30; i++) passTime(2, { safe: 1 });
    out.form = BH_FORM.map((_, i) => who('bh_r' + (i + 1))).map(e => e ? `${e.x},${e.y}` : '-');
    ok(BH_FORM.filter(([x, y]) => S.ents.some(e => /^bh_r/.test(e.def) && e.x === x && e.y === y)).length >= 4 && who('bh_wu'),   /* 有人佔了一格時整排會挪一位：只看隊列裡站了幾個兵 */ '守關兵沒排到關樓前 ' + out.form);
    ok(isDuty(mDay()), '不是當值日');
    stand(BH_SLOT[0], BH_SLOT[1] + 1); tryMove(0, -1);
    ok(X().roll[mDay()], '點卯沒算');
    // 八點散隊回營房
    at(9); passTime(2, { safe: 1 }); ok(!who('bh_r1') && !who('bh_wu'), '散隊後兵還在');

    // 5. 緝私：兩個兵跟著；夜裡到私鹽道口，背封貨的人走來；拿下＝私鹽幫動手；打完交差
    at(21); X().wo = null; bhTake('smuggle'); X().wo.at = 0; stand(39, 58); passTime(2, { safe: 1 });
    ok(who('bh_m1') && who('bh_m2') && who('bh_m1').follow, '緝私沒有兩個兵跟著');
    stand(BH_SMUG[0][0], BH_SMUG[0][1] - 1); passTime(2, { safe: 1 });
    ok(X().wo.st === 'wait', '到了私鹽道口沒蹲點 ' + X().wo.st);
    for (let i = 0; i < 40 && !(HEAD && HEAD.e && HEAD.e.def === 'bh_salt'); i++) passTime(2, { safe: 1 });
    ok(HEAD && HEAD.e && HEAD.e.def === 'bh_salt' && DEF.bh_salt.pack, '背封貨的人沒撞上來');
    HEAD.on.bh_seize.call(HEAD); const foes = S.ents.filter(e => e._bhf && !e.dead); ok(foes.length === 2 && X().wo.st === 'fight', '拿下沒動手 ' + foes.length);
    const rpS = repOf('warlord'), trS = twOf('duyin').T; for (const e of foes) killEnt(e, P); passTime(2, { safe: 1 });
    ok(!X().wo && repOf('warlord') - rpS === 2 && twOf('duyin').T - trS === 30, '緝私交差不對');
    for (let i = 0; i < 30; i++) passTime(2, { safe: 1 });
    // 收錢放人
    bhTake('smuggle'); X().wo.at = 1; stand(BH_SMUG[1][0] + 1, BH_SMUG[1][1]); passTime(2, { safe: 1 });
    for (let i = 0; i < 50 && !(HEAD && HEAD.e && HEAD.e.def === 'bh_salt'); i++) passTime(2, { safe: 1 });
    ok(HEAD && HEAD.e && HEAD.e.def === 'bh_salt', '後巷的背貨人沒撞上來 ' + JSON.stringify(X().wo));
    if (HEAD && HEAD.on.bh_sbribe) { const gB = P.gold; HEAD.on.bh_sbribe.call(HEAD); ok(P.gold - gB >= 15 && !X().wo, '緝私收錢放人不對'); }
    bhGone();

    // 6. 抓逃兵：躲在那裡，看見你就跑；追上了三個選項
    at(10); bhTake('catch'); X().wo.at = 0; passTime(2, { safe: 1 });
    const de = who('bh_des0'); ok(de && mdist(de, { x: BH_HIDE[0][0], y: BH_HIDE[0][1] }) <= 3, '逃兵沒躲在難民棚');
    stand(de.x + 3, de.y); passTime(2, { safe: 1 });
    ok(X().wo.st === 'run' && de._run, '逃兵看見你沒跑');
    for (let i = 0; i < 80 && X().wo.st === 'run'; i++) { stepTo(P, de.x, de.y); passTime(2, { safe: 1 }); }
    ok(X().wo.st === 'caught' && HEAD && HEAD.e === de && HEAD.rows()[0].length === 3, '追上逃兵沒有三個選項 ' + X().wo.st);
    if (HEAD && HEAD.on.bh_bring) { const rpC = repOf('warlord'); HEAD.on.bh_bring.call(HEAD); ok(!X().wo && repOf('warlord') - rpC === 2 && !who('bh_des0'), '押回去不對'); }

    // 7. 抓丁：不是兵的人在渡陰關被盤查又有嫌疑 → 跟他走／買替／跑
    const keep = JSON.parse(JSON.stringify(S.mil));
    Object.assign(X(), { svc: 0, wr: -1, cw: null }); P.gold = 200;
    const gd = who('dy_g3'); stand(20, 28); gd.x = 21; gd.y = 28; gd.st = 'n';
    const s = lawSt(); s.w = 6; P.wanted = 1; s.mode = 'check'; S.arrest = gd.id; UI.arrest(gd);
    const pick = (a) => { closePanel(); lawChoose(a, gd); };
    ok(PANEL && panelEl.querySelector('h2').textContent.includes('盤查') && meetOpts('check').map(o => o[0]).slice(0, 2).join() === 'dr_go,dr_buy' && meetOpts('check').some(o => o[0] === 'flee'), '抓丁沒有三個選項（跟他走、買替、跑）');
    pick('dr_buy'); ok(P.gold === 120 && lawSt().pass > S.t, '買替不對 ' + P.gold);
    s.pass = 0; s.mode = 'check'; S.arrest = gd.id; gd._lost = 0; UI.arrest(gd); pick('dr_go');
    ok(X().wr === 0 && X().cw && X().cw.w === 6 && !P.wanted, '跟他走沒當民伕 ' + JSON.stringify(X().cw));
    // 十天沒交軍令：原案回來
    const md0 = mDay(); X().cw.until = md0 - 1; passTime(2, { safe: 1 }); ok(lawSt().w >= 6 && !X().cw, '抓丁的案子沒回來');
    // 跑：算拒捕
    s.w = 6; P.wanted = 1; s.mode = 'check'; S.arrest = gd.id; gd._lost = 0; UI.arrest(gd); const w0 = s.w; pick('flee');
    ok(s.charges.includes('refuse') || S.arrest || lawSt().case, '跑沒算拒捕');
    if (lawSt().case) { lawRelease(); closePanel(); }
    // 破曉的正式兵：罰金加倍
    Object.assign(X(), { svc: 1, f: 'dawn', rank: 1, since: mDay() }); s.w = 6; P.wanted = 1; s.mode = 'check'; S.arrest = gd.id; gd._lost = 0; stand(20, 28); gd.x = 21; gd.y = 28;
    UI.arrest(gd); ok(meetOpts('check')[0][0] === 'dr_fine2', '破曉兵沒罰金加倍'); pick('dr_fine2'); ok(!P.wanted, '破曉兵繳了加倍罰金沒銷案');
    headClose(); clearW(0); closePanel();
    // 稅卡攔下也抓（duyin.js taxStop 包一層）
    Object.assign(X(), { svc: 0 }); s.w = 6; P.wanted = 1; stand(36, 39); const g2 = who('dy_g2'); taxStop(g2);
    ok(HEAD && HEAD.e === g2 && HEAD.on.dr_go, '稅卡攔下沒抓丁');
    headClose(); clearW(0); S.mil = keep; milS();

    // 8. 倒賣軍需：在役把發的裝備拿去賣；被查出通緝 +50、降一階
    X().wr = 2; window.BH_TEST = { emb: 1 }; const fence = who('np_yan'); const bi = P.inv.findIndex(it => it.id === 'buckler' && !it.st);
    ok(bi >= 0, '身上沒有發的木盾'); { at(11); const r0 = sell(fence, bi, 1); ok(!countItem('buckler') && X().wr === 1 && lawSt().w >= 50, '倒賣軍需不對 ' + [r0, countItem('buckler'), X().wr, lawSt().w]); }
    clearW(0);
    // 9. 期滿對帳：剋扣過的被查出降階、吐錢
    window.BH_TEST = { audit: 1 }; X().wr = 2; X().skims = 1; X().skimmed = 10; const gA = P.gold; X().termStart = mDay() - 30; at(10); S.t += 1440; milTick();
    ok(X().due && X().wr === 1 && gA - P.gold === 20 && X().skims === 0, '期滿對帳不對 ' + [X().wr, gA - P.gold]);
    window.BH_TEST = null;
    // 帶隊突查：鬼市突查那一刻在關裡，守關兵來叫你；進了後巷才查，背貨的撞上來
    milRenew(); X().due = 0; at(22); stand(25, 38); const rn = nightOf(S.t); dyS().rn = -1;
    raidStart(rn, true); ok(X().lead && S.ents.filter(e => e._lead && e.follow).length === 2, '突查沒來叫你帶隊');
    stand(24, 58); raidStart(rn, true); ok(dyS().rn === rn && X().wo && X().wo.lead && who('bh_salt'), '帶進後巷沒查');
    for (let i = 0; i < 10 && !(HEAD && HEAD.e && HEAD.e.def === 'bh_salt'); i++) passTime(2, { safe: 1 });
    ok(HEAD && HEAD.on.bh_seize, '突查的背貨人沒撞上來'); if (HEAD && HEAD.on.bh_sbribe) HEAD.on.bh_sbribe.call(HEAD);
    ok(!X().wo, '帶隊突查交差後還掛著軍令'); bhGone();
    // 10. 逃兵：白虎的逃兵破曉要善名才收；破曉逃兵白虎不收；裝備變官物
    milRenew(); X().awol = mDay(); for (let i = 0; i < 3; i++) { S.t += 1440; milTick(); }
    ok(X().wban && !milIn() && P.inv.some(it => it.st === 'guan') && bhWhy(0), '白虎逃兵不對');
    P.karma = 0; ok(gateWhy(1).includes('善名'), '白虎逃兵破曉照收'); P.karma = 40; ok(!gateWhy(0), '善名的白虎逃兵破曉不收');
    const k2 = JSON.parse(JSON.stringify(S.mil)); Object.assign(X(), { wban: 0, ban: 1 }); ok(bhWhy(0).includes('破曉'), '破曉逃兵白虎照收'); S.mil = k2;
    clearW(0);

    // 11. 勢力面板有白虎軍；狀態牌分得出哪一軍
    facPanel(); ok(panelEl.textContent.includes('白虎軍'), '勢力面板沒有白虎軍'); closePanel();
    out.tags = stirTags().replace(/<[^>]+>/g, '|'); ok(/白虎逃兵/.test(out.tags) && /破曉・協勇/.test(out.tags), '狀態牌的軍階小牌不對 ' + out.tags);
    // 12. 說明頁
    helpPanel(); const tab = [...panelEl.querySelectorAll('.tab')].findIndex(t => t.textContent === '破曉營與從軍'); panelEl.querySelectorAll('.tab')[tab].click();
    ok(panelEl.textContent.includes('白虎軍') && panelEl.textContent.includes('抓丁'), '說明頁沒有白虎軍'); closePanel();
    // 13. 舊存檔：在役沒有 f 當破曉
    const k3 = S.mil; S.mil = { rank: 1, svc: 1, since: 3 }; milS(); ok(milF() === 'dawn' && milRank() === 1 && S.mil.wr === -1, '舊存檔不是破曉'); S.mil = k3;
    // 14. 存讀檔
    save(); const js = () => JSON.stringify(S.mil, (k, v) => k[0] === '_' ? undefined : v), sv = js();
    loadState(localStorage.getItem(SAVE_KEY)); mapTick();
    ok(S.v === 3 && js() === sv && OB[K(...BH_BOX)] === O.TAXBOX, '讀檔後白虎軍的東西不見了');
    return { fail, out };
  });
  console.log(JSON.stringify(r.out));
  console.log('ERRS', JSON.stringify(errs.slice(0, 5)));
  if (r.fail.length || errs.length) { console.log('FAIL\n' + r.fail.join('\n')); await b.close(); process.exit(1); }
  console.log('bh ok');
  await b.close();
})();
