// V2-SD 鎮北城：單狐往東的雪道（約六個時辰）來回、圖上的人與敵人、地點名、城門宵禁與腰牌、巡夜兵盤查犯夜（law.js）、
// 配給（糧牌一天一份）、黑市被兵看見、守烽燧（三次動靜點幾把火、報對出兵、報錯扣聲望、天亮領餉）、押糧車（逃兵劫車）、查偷糧、
// 內城與牆頭的門檻、軍需處的聲望門檻與遠地行情、澡堂、龜蛇勢、新敵人打十回合不出 NaN、北山不下雨、說明頁、存讀檔
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForTimeout(500);
  const r = await p.evaluate(() => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const at = (hour, wx) => { P.sat = 100; P.fat = 0; P.hp = maxHp(); S.t = Math.floor(S.t / 1440) * 1440 + hour * 60; SHL_TIME._force(wx ? { wx } : {}); };
    const go = (x, y) => { P.x = x; P.y = y; P._path = null; };
    const peace = () => { for (const e of S.ents) if (e.k === 'mon') e.dead = 1; };
    const npc = (id) => S.ents.find(e => e.def === id && !e.dead);
    const take = (id) => { const n = countItem(id); if (n) takeItems(id, n); };
    P.fat = 0; P.sat = 100; at(9, 'clear');

    // 1. 單狐東邊的出口：走得到、六個時辰；回程同樣
    gotoMap('danhu', 90, 66);
    ok(OB[K(MW - 1, 66)] === O.EXIT && MAPS.danhu.exits.some(e => e.to === 'zhenbei' && e.hours === 6), '單狐沒有往鎮北城的出口');
    ok(findPath(null, 90, 66, MW - 2, 66, 20000), '單狐走不到東邊出口');
    ok(SIGNS[K(106, 65)] && /鎮北城/.test(SIGNS[K(106, 65)]), '單狐的路口沒有路牌');
    let t0 = S.t; exitGo(MAPS.danhu.exits.find(e => e.to === 'zhenbei'));
    out.trip = [mapId(), Math.round((S.t - t0) / 60), P.x, P.y];
    ok(mapId() === 'zhenbei' && S.t - t0 >= 360 && passable(P.x, P.y), '進不了鎮北城 ' + JSON.stringify(out.trip));
    t0 = S.t; exitGo(MAPS.zhenbei.exits[0]); ok(mapId() === 'danhu' && S.t - t0 >= 360 && P.x >= MW - 3, '回單狐不對 ' + [mapId(), P.x, P.y]);
    gotoMap('zhenbei', 2, 35); P.gold = 300; at(10, 'clear');

    // 2. 人、敵人、地點、物件
    const npcs = S.ents.filter(e => e.k === 'npc' && /^zb_/.test(e.def));
    out.npcs = npcs.length; ok(npcs.length >= 20 && npcs.every(e => eName(e)), '鎮北城的人不夠 ' + npcs.length);
    ok(['zb_yayu', 'zb_shanhui', 'zb_shadow', 'zb_desert', 'dh_wolf'].every(m => LAIRS.some(l => l.m === m)), '窩不齊');
    out.region = [regionName(15, 10), regionName(97, 10), regionName(56, 7), regionName(91, 40), regionName(10, 35), regionName(60, 70)];
    ok(out.region.join() === '鎮北城・西烽燧,鎮北城・東烽燧,鎮北城・冰牆中關,鎮北城・義莊,鎮北城・西口雪道,鎮北城・牆根雪原', '地點名不對 ' + out.region);
    ok(regionName(39, 17) === '將軍府' && regionName(64, 17) === '配給所', '屋子名不對 ' + [regionName(39, 17), regionName(64, 17)]);
    ok(MAPS.zhenbei.region === 'beishan' && MAPS.zhenbei.spec.length === 7 && MAPS.zhenbei.cold === 5 && townHere() && townHere().id === 'zhenbei', 'MAPS.zhenbei 欄位不齊');
    ok(!passable(56, 4) && OB[K(55, 4)] === O.ZB_MGATE && !passable(30, 20), '中關或城牆走得過去');
    for (const id of Object.keys(ZB_ITEMS)) ok(ITEMS[id] && ICON_FIX[id], id + ' 沒有圖示');
    ok(FAC.xuanwu && FAC.xuanwu.name === '玄武軍' && FAC_PERK.xuanwu.length >= 3 && facCardHTML('xuanwu').includes('玄武軍'), '玄武軍的聲望卡不對');

    // 3. 新敵人：有圖、打十回合不出 NaN
    peace(); go(30, 70); out.fight = {};
    for (const m of ['zb_yayu', 'zb_shanhui', 'zb_shadow', 'zb_desert']) {
      const e = spawnFoe(m, 31, 70); ok(e && e.hp > 0 && charSprite(FOE_SPR[m]), m + ' 生不出來或沒圖'); if (!e) continue;
      alertFoe(e, false); let bad = 0;
      for (let i = 0; i < 10; i++) { e.x = 31; e.y = 70; P.hp = maxHp(); e.hp = Math.max(e.hp, 5); playerAttack(e); foeAct(e); if (!Number.isFinite(P.hp) || !Number.isFinite(e.hp)) bad++; }
      out.fight[m] = [P.hp, e.hp]; ok(!bad, m + ' 打出 NaN ' + out.fight[m]); e.dead = 1;
    }
    P.hp = maxHp(); ok(!S.over, '打怪打死了');

    // 4. 冷：城裡比野外暖；屋裡挨著火盆回暖；山𤟤醒著颳風
    peace(); go(20, 40); const wild0 = coldRate(); go(56, 45); const town0 = coldRate(); go(64, 17); const fire0 = coldRate();
    out.cold = [wild0, town0, fire0]; ok(wild0 - town0 >= 3 && fire0 <= ZB.brazier, '冷得不對 ' + out.cold);
    go(100, 52); const sh = spawnFoe('zb_shanhui', 102, 52); alertFoe(sh, false); const wind = coldRate(); sh.dead = 1; go(100, 60); const calm = coldRate();
    ok(wind - calm === ZB.wind, '山𤟤沒颳風 ' + [wind, calm]);

    // 5. 城門：21:00 關；有腰牌走側門；內城、牆頭的門檻
    take('zb_yaopai'); take('zb_ling'); P.room = 0;
    at(22, 'clear'); peace(); go(56, 10); MAPS.zhenbei.tick({}); ok(OB[K(56, 12)] === O.ZB_GATE && !passable(56, 12), '夜裡城門沒關');
    ACT_AT = null; ODEF[O.ZB_GATE].use(56, 12); ok(HEAD && HEAD.opts && !HEAD.opts.some(o => /側門/.test(o.label)), '沒腰牌也能走側門'); closePanel();
    addItem('zb_yaopai', 1); ODEF[O.ZB_GATE].use(56, 12); const side = HEAD.opts.find(o => /側門/.test(o.label)); if (side) side.fn(); closePanel();
    ok(P.y === 14 && P.x === 56, '有腰牌走不了側門 ' + [P.x, P.y]);
    at(10, 'clear'); MAPS.zhenbei.tick({}); ok(!OB[K(56, 12)], '白天城門沒開');
    take('zb_yaopai'); go(41, 31); tryMove(0, -1, false); ok(P.y === 31, '沒腰牌進了內城');
    addItem('zb_yaopai', 1); go(41, 31); tryMove(0, -1, false); ok(P.y === 30, '有腰牌進不了內城');
    go(44, 5); tryMove(0, -1, false); ok(P.y === 5, '沒上牆令上了牆頭'); addItem('zb_ling', 1); go(44, 5); tryMove(0, -1, false); ok(P.y === 4, '有上牆令上不了牆');
    take('zb_ling');

    // 6. 宵禁：巡夜兵看見你在街上，照律法盤查犯夜；有腰牌、住店的不攔
    take('zb_yaopai'); at(23, 'clear'); peace(); S.zb.cf = -1; lawSt().pend = null; lawSt().pass = 0; S.arrest = null;
    const pat = npc('zb_p1'); pat.st = 'n'; pat.x = 56; pat.y = 44; go(56, 47);
    guardTurn(pat); const pend = lawSt().pend; out.curfew = pend && pend.c.map(c => c.id);
    ok(pend && pend.c.some(c => c.id === 'zb_night'), '宵禁沒被攔 ' + JSON.stringify(out.curfew));
    for (let i = 0; i < 6 && !S.arrest; i++) guardTurn(pat);
    ok(S.arrest === pat.id, '巡夜兵沒上前盤查'); closePanel(); S.arrest = null; lawSt().pend = null; lawSt().mode = null;
    S.zb.cf = -1; addItem('zb_yaopai', 1); pat.x = 56; pat.y = 44; go(56, 47); guardTurn(pat); ok(!lawSt().pend, '有腰牌還被攔');
    take('zb_yaopai'); S.zb.cf = -1; P.room = S.t + 600; pat.x = 56; pat.y = 44; go(56, 47); guardTurn(pat); ok(!lawSt().pend, '住店的還被攔');
    P.room = 0; S.zb.cf = -1; go(64, 17); pat.x = 64; pat.y = 21; guardTurn(pat); ok(!lawSt().pend, '屋裡也被攔');
    clearW(0); lawSt().pass = 0;

    // 7. 配給：要糧牌、一天一份；黑市被兵看見
    at(10, 'clear'); peace(); take('zb_pai'); go(66, 18); const z0 = countItem('zb_zhuan');
    zbRation(); ok(countItem('zb_zhuan') === z0, '沒糧牌也領得到');
    addItem('zb_pai', 1); const g0 = P.gold; zbRation(); ok(countItem('zb_zhuan') === z0 + 2 && P.gold === g0 - ZB.ration.fee, '有糧牌領不到');
    zbRation(); ok(countItem('zb_zhuan') === z0 + 2, '一天領了兩份');
    at(23, 'clear'); facS().xuanwu = 5; lawSt().pend = null; const bk = npc('zb_black'); bk.st = 'n'; bk.x = 67; bk.y = 47; go(67, 48);
    const p3 = npc('zb_p3'); p3.st = 'n'; p3.x = 64; p3.y = 48; for (const e of S.ents) if (e.k === 'npc' && DEF[e.def].guard && e !== p3) e.st = 's';
    const bi = S.shops.zb_blackshop.findIndex(s => s.id === 'zb_zhuan'); const br = buy(bk, bi, 1);
    out.black = [br, repOf('xuanwu'), lawSt().pend && lawSt().pend.c.map(c => c.id)];
    ok(br === '' && repOf('xuanwu') === 2 && lawSt().pend && lawSt().pend.c.some(c => c.id === 'zb_black'), '黑市被看見沒事 ' + JSON.stringify(out.black));
    lawSt().pend = null; for (const e of S.ents) if (e.k === 'npc' && e.st === 's') e.st = 'n'; facS().xuanwu = 0;

    // 8. 守烽燧：三次動靜（狼群、鹿、翻牆的影子）；報對狼群、鹿，報錯影子
    window.ZB_FORCE = { ev: ['wolf', 'deer', 'shadow'] };
    at(17, 'clear'); peace(); S.zb.q1 = null; const cap = npc('zb_captain');
    const q = zbQ1Start(); ok(q.base === Math.floor(S.t / 1440) * 1440 + 21 * 60 && q.evs.length === 3, '班排錯了 ' + q.base);
    const [px, py] = ZB_POTS[q.side]; go(px, py + 1);
    ACT_AT = null; ODEF[O.ZB_FPOT].use(px, py); ok(HEAD && HEAD.opts && /等/.test(HEAD.opts[0].label), '還沒換班就能看'); HEAD.opts[0].fn();
    ok(S.t >= q.base, '等不到換班'); ok(HEAD && HEAD.opts && /盯/.test(HEAD.opts[0].label), '換班後沒得盯'); HEAD.opts[0].fn();
    ok(S.t >= q.evs[0].t && HEAD && HEAD.opts && HEAD.opts.length === 5, '沒看到第一次動靜');
    const rep0 = repOf('xuanwu'); HEAD.opts[2].fn(); closePanel();   // 狼群：兩把
    ok(q.evs[0].ans === 2 && q.ok === 1 && OVAR[K(px, py)] === 2 && ZB_SORTIE && repOf('xuanwu') === rep0 + 1, '報對狼群沒出兵 ' + JSON.stringify(q.evs[0]));
    ODEF[O.ZB_FPOT].use(px, py); HEAD.opts[0].fn(); HEAD.opts[0].fn(); closePanel();   // 鹿：不點
    ok(q.evs[1].ans === 0 && q.ok === 2, '鹿沒點火卻不算對');
    facS().xuanwu = 10; ODEF[O.ZB_FPOT].use(px, py); HEAD.opts[0].fn(); HEAD.opts[1].fn(); closePanel();   // 影子：只點一把（錯）
    ok(q.evs[2].ans === 1 && q.bad === 1 && repOf('xuanwu') === 8 && q.st === 'done', '報錯沒扣聲望 ' + [q.bad, repOf('xuanwu'), q.st]);
    const g1 = P.gold; interactPanel(cap); HEAD.on.zb_q1.call(HEAD); closePanel();
    ok(q.st === 'paid' && P.gold === g1 + ZB.pay + ZB.payOk * 2, '守完沒領到餉 ' + [q.st, P.gold - g1]);
    // 漏報：過了一個半時辰沒點火
    window.ZB_FORCE = { ev: ['lost', 'wind', 'wolf'] }; at(17, 'clear'); const q2 = zbQ1Start(); facS().xuanwu = 10;
    S.t = q2.evs[0].t + ZB.miss + 2; zbWatchTick(); ok(q2.evs[0].ans === -2 && q2.bad === 1 && repOf('xuanwu') === 8, '漏報沒扣 ' + [q2.bad, repOf('xuanwu')]);
    S.zb.q1 = null; window.ZB_FORCE = null; zbFires(0);

    // 9. 押糧車：挖出來、路上逃兵劫車、拉到配給所
    at(10, 'clear'); peace(); facS().xuanwu = 0; window.ZB_FORCE = { amb: 1 };
    S.zb.q2 = { st: 'on', amb: 0 }; zbCartSync(); ok(OB[K(...ZB_CART_AT)] === O.ZB_GCART, '糧車不在西口雪道');
    go(ZB_CART_AT[0], ZB_CART_AT[1] - 1); ODEF[O.ZB_GCART].use(); ok(S.zb.q2.st === 'pull' && !OB[K(...ZB_CART_AT)], '糧車挖不出來');
    go(20, 35); zbCartStep(); const ds = S.ents.filter(e => e.k === 'mon' && !e.dead && e.mon === 'zb_desert' && mdist(e, P) < 8);
    ok(S.zb.q2.amb === 1 && ds.length === 2, '路上沒有逃兵劫車 ' + ds.length); peace();
    const g2 = P.gold; go(64, 22); zbCartStep(); ok(S.zb.q2.st === 'done' && P.gold === g2 + ZB.cart.pay && repOf('xuanwu') === ZB.cart.rep, '糧車交不了 ' + [S.zb.q2.st, P.gold - g2, repOf('xuanwu')]);
    window.ZB_FORCE = null;

    // 10. 查偷糧：線索兩條起能指認；指認書吏對了，書吏關進軍法處
    const judge = npc('zb_judge'); go(76, 21); interactPanel(judge); HEAD.on.zb_q3.call(HEAD); closePanel();
    ok(S.zb.q3 && ZB_CLUES.every(([x, y]) => OB[K(x, y)] === O.ZB_CLUE), '線索沒擺出來');
    ok(!talkOpts(judge, 0).some(o => /^zb_acc/.test(o.act)), '沒線索就能指認');
    for (const [x, y] of [ZB_CLUES[0], ZB_CLUES[2]]) { go(x, y + 1); ODEF[O.ZB_CLUE].use(x, y, K(x, y)); closePanel(); }
    ok(talkOpts(judge, 0).filter(o => /^zb_acc/.test(o.act)).length === 3, '兩條線索還不能指認');
    const r0 = repOf('xuanwu'); go(76, 21); interactPanel(judge); HEAD.on.zb_acc0.call(HEAD); closePanel(); MAPS.zhenbei.tick({});
    ok(S.zb.q3.ok && repOf('xuanwu') === r0 + ZB.thief.rep && DEF.zb_clerk.pos[0] === ZB_JAIL[0] && !OB[K(...ZB_CLUES[0])], '查偷糧不對');

    // 11. 入籍、軍需處的聲望門檻、遠地行情、上牆令與龜蛇勢
    const qm = npc('zb_quarter'); go(62, 18); take('zb_pai'); take('zb_yaopai');
    facS().xuanwu = 5; zbJoin(); ok(!countItem('zb_pai'), '聲望不夠也能入籍');
    facS().xuanwu = 12; zbJoin(); ok(S.zb.mem && countItem('zb_pai') && countItem('zb_yaopai'), '入籍沒給糧牌腰牌');
    const ni = S.shops.zb_jun.findIndex(s => s.id === 'zb_nu'); ok(/聲望 20/.test(buy(qm, ni, 1)), '聲望 12 買得到牆弩');
    const ci = S.shops.zb_jun.findIndex(s => s.id === 'zb_coat'), cp = buyPrice(qm, 'zb_coat'), g3 = P.gold;
    ok(buy(qm, ci, 1) === '' && countItem('zb_coat') && P.gold === g3 - cp, '聲望 12 買不到軍衣');
    ok(farMult('zb_yan') === FAR.MULT[0] && specHome('zb_yan') === 'beishan', '黑石硯不是北山特產');
    const star = npc('zb_star'); go(48, 44); const yp = buyPrice(star, 'zb_yan'); gotoMap('zhenxi', 60, 40); const yfar = buyPrice(star, 'zb_yan'); gotoMap('zhenbei', 48, 44);
    out.yan = [yp, yfar]; ok(yfar > yp, '黑石硯在遠地沒比較貴 ' + out.yan);
    facS().xuanwu = 30; take('zb_ling'); zbLing(); ok(countItem('zb_ling') === 1, '聲望 30 沒給上牆令');
    ok(SKT.zb_guishe && SKT.zb_guishe.teach[0].who === 'zb_general' && SKT.zb_guishe.teach[0].why() === '', '龜蛇勢沒人教');
    facS().xuanwu = 10; ok(SKT.zb_guishe.teach[0].why() !== '', '聲望不夠也教龜蛇勢'); facS().xuanwu = 30;
    peace(); go(30, 70); const wf = spawnFoe('zb_desert', 31, 70); alertFoe(wf, false); P.zbGs = S.t + 6; wf.pi = 0; wf.charged = 0; const wh = wf.hp; P.hp = maxHp();
    foeAct(wf); ok(wf.hp < wh, '龜蛇勢沒回咬 ' + [wh, wf.hp]); wf.dead = 1; P.zbGs = 0;

    // 12. 澡堂、燒刀子、烽火藥
    at(14, 'clear'); go(64, 28); P.cold = 60; P.fat = 50; const g4 = P.gold; zbBath(npc('zb_bathlady'));
    ok(P.cold === 0 && P.fat < 25 && P.gold === g4 - ZB.bath.fee, '澡堂沒用 ' + [P.cold, P.fat]);
    addItem('zb_jiu', 1); P.cold = 50; const w0 = warmPts(); useItem(P.inv.findIndex(x => x.id === 'zb_jiu')); ok(warmPts() === w0 + 2 && P.cold <= 30, '燒刀子沒暖身');
    peace(); go(30, 70); const wl = spawnFoe('dh_wolf', 33, 70); alertFoe(wl, false); addItem('zb_yao', 1); useItem(P.inv.findIndex(x => x.id === 'zb_yao'));
    ok(!wl.aw && wl.zbScare > S.t && !countItem('zb_yao'), '烽火藥沒嚇走狼'); wl.dead = 1;

    // 13. 北山不下雨；大地圖、說明頁
    SHL_TIME._force({}); let rain = 0, snow = 0;
    for (let d = 1; d < 400; d++) { const w = SHL_TIME.weatherHere(d * 1440 + 600, 'zhenbei'); if (/rain|downpour/.test(w)) rain++; if (/snow|blizzard/.test(w)) snow++; }
    out.wx = [rain, snow]; ok(rain === 0 && snow > 100, '北山的天不對 ' + out.wx);
    let big = ''; try { big = bigMapURL(); } catch (e) { fail.push('大地圖丟錯 ' + e.message); }
    ok(big && big.length > 1000, '大地圖畫不出來');
    ok(helpPages().some(x => x && x[0] === '鎮北城') && HELP_CAT['鎮北城'], '說明頁沒有鎮北城');
    ok(twNow() && twNow().O > 0 && HY.O === twNow().O, '鎮北城的城況讀不到');

    // 14. 存檔
    at(12, 'clear'); peace(); go(56, 45); save();
    return { fail, out };
  });
  await p.reload(); await p.waitForTimeout(500);
  const r2 = await p.evaluate(() => { closePanel(); const okk = loadState(localStorage.getItem(SAVE_KEY)); return { okk, map: mapId(), at: [P.x, P.y], npcs: S.ents.filter(e => e.k === 'npc' && /^zb_/.test(e.def)).length, zb: S.zb, clerk: DEF.zb_clerk.pos, ob: OB[K(55, 4)] === O.ZB_MGATE }; });
  if (!(r2.okk && r2.map === 'zhenbei' && r2.at[0] === 56 && r2.at[1] === 45 && r2.npcs >= 20 && r2.zb && r2.zb.q2 && r2.zb.q2.st === 'done' && r2.zb.mem && r2.ob)) r.fail.push('讀檔後不在鎮北城 ' + JSON.stringify(r2).slice(0, 300));
  console.log(JSON.stringify(r.out));
  console.log('ERRS', JSON.stringify(errs.slice(0, 8)));
  const fail = r.fail.concat(errs);
  console.log(fail.length ? 'FAIL ' + JSON.stringify(fail, null, 1) : 'zhenbei ok');
  await b.close();
  process.exit(fail.length ? 1 : 0);
})();
