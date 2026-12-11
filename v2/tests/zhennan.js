// V2-TA 鎮南城：炎州西緣火口西關（過關錢／朱雀令）往返、圖上的人與敵人、地點名、夜城（白天攤子收著、酉時開市、燈籠）、
// 套圈、算命、扒手（被扒、抓回）、夜市巡街、擂台連打三場（大會的圈裡比武）、押注（台上兩個人真打）、火器（火箭點地、火藥罐炸一片、聲望門檻）、
// 試射、押赤銅、投軍、施粥義診、朱雀翔、新敵人打十回合不出 NaN、南山不下雪、遠地行情、說明頁、存讀檔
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
    const talk = (id, act) => { const e = npc(id); interactPanel(e); const f = HEAD && HEAD.on && HEAD.on[act]; if (f) f.call(HEAD); const line = HEAD && HEAD.line; closePanel(); return f ? line || '' : null; };
    P.fat = 0; P.sat = 100; at(9, 'clear');

    // 1. 炎州西緣的火口西關：沒朱雀令交過關錢；六個時辰；回程
    gotoMap('yanzhou', 8, 27); P.gold = 300;
    const ex = MAPS.yanzhou.exits.find(e => e.to === 'zhennan');
    ok(ex && ex.hours === 6 && OB[K(ex.x, ex.y)] === O.EXIT, '炎州沒有往鎮南城的出口');
    ok(findPath(null, 20, 27, 1, 27, 20000), '炎州走不到西緣的關');
    ok(npc('zn_yguard') && SIGNS[K(10, 26)] && /火口西關/.test(SIGNS[K(10, 26)]), '關上沒有守關兵或路牌');
    facS().zhuque = 0; take('zn_pai'); exitAsk(ex.x, ex.y);
    ok(HEAD && HEAD.opts && /交 8 兩/.test(HEAD.opts[0].label), '沒朱雀令也不收過關錢');
    let t0 = S.t, g0 = P.gold; HEAD.opts[0].fn(); closePanel();
    out.trip = [mapId(), Math.round((S.t - t0) / 60), P.x, P.y, g0 - P.gold];
    ok(mapId() === 'zhennan' && S.t - t0 >= 360 && passable(P.x, P.y) && P.x >= MW - 3 && g0 - P.gold === 8, '進不了鎮南城 ' + JSON.stringify(out.trip));
    ok(findPath(null, P.x, P.y, 56, 40, 20000), '東門外走不進城');
    t0 = S.t; exitGo(MAPS.zhennan.exits[0]); ok(mapId() === 'yanzhou' && S.t - t0 >= 360 && P.x <= 2, '回炎州不對 ' + [mapId(), P.x, P.y]);
    facS().zhuque = 8; g0 = P.gold; exitAsk(ex.x, ex.y); if (HEAD && HEAD.opts) { HEAD.opts[0].fn(); } closePanel();
    ok(mapId() === 'zhennan' && P.gold === g0, '有朱雀令還收錢 ' + [mapId(), g0 - P.gold]);
    facS().zhuque = 0; P.gold = 300; at(10, 'clear');

    // 2. 人、敵人、地點、物件
    const npcs = S.ents.filter(e => e.k === 'npc' && /^zn_/.test(e.def));
    out.npcs = npcs.length; ok(npcs.length >= 28 && npcs.every(e => eName(e)), '鎮南城的人不夠 ' + npcs.length);
    ok(['zn_changyou', 'zn_huahuai', 'zn_snake', 'zn_smug'].every(m => LAIRS.some(l => l.m === m)), '窩不齊');
    out.region = [regionName(13, 13), regionName(19, 41), regionName(100, 37), regionName(56, 34), regionName(56, 47), regionName(20, 60), regionName(64, 72)];
    ok(out.region.join() === '鎮南城・柢山,鎮南城・鎮南義莊,鎮南城・東門外・成山村,擂台,夜市街,鎮南城・紅土坡,朱雀營房', '地點名不對 ' + out.region);
    ok(regionName(39, 18) === '鎮南將軍府' && regionName(64, 64) === '朱雀營火器庫', '屋子名不對 ' + [regionName(39, 18), regionName(64, 64)]);
    ok(MAPS.zhennan.region === 'nanshan' && MAPS.zhennan.spec.length === 7 && MAPS.zhennan.cold === -3 && MAPS.zhennan.exits.map(e => e.to).join() === 'yanzhou,zhaoyao', 'MAPS.zhennan 欄位不齊');
    go(56, 40); ok(townHere() && townHere().id === 'zhennan', '城裡不算鎮南城');
    ok(!passable(30, 20) && !passable(56, 3) && passable(56, 12) && passable(56, 78), '城牆、北邊拒馬或南邊的路不對');
    ok(SIGNS[K(58, 77)] && /招搖/.test(SIGNS[K(58, 77)]), '南緣沒有往招搖鎮的路牌');
    for (const id of Object.keys(ZN2_ITEMS)) ok(ITEMS[id] && ICON_FIX[id], id + ' 沒有圖示');
    ok(FAC_PERK.zhuque.some(x => x[0] === 15) && FAC_PERK.zhuque.some(x => x[0] === 30) && facCardHTML('zhuque').includes('朱雀軍'), '朱雀軍的聲望卡沒加 15、30');

    // 3. 新敵人：有圖、打十回合不出 NaN
    peace(); go(30, 70); out.fight = {};
    for (const m of ['zn_changyou', 'zn_huahuai', 'zn_snake', 'zn_smug']) {
      const e = spawnFoe(m, 31, 70); ok(e && e.hp > 0 && FOE_SPR[m], m + ' 生不出來或沒圖'); if (!e) continue;
      alertFoe(e, false); let bad = 0;
      for (let i = 0; i < 10; i++) { e.x = 31; e.y = 70; P.hp = maxHp(); e.hp = Math.max(e.hp, 5); playerAttack(e); foeAct(e); if (!Number.isFinite(P.hp) || !Number.isFinite(e.hp)) bad++; }
      out.fight[m] = [P.hp, e.hp]; ok(!bad, m + ' 打出 NaN ' + out.fight[m]); e.dead = 1;
    }
    P.hp = maxHp(); P.poison = 0; P.bleed = 0; ok(!S.over, '打怪打死了');

    // 4. 夜城：白天攤子收著、不做生意；酉時起開市、燈籠點起來
    at(13, 'clear'); peace(); go(56, 44); MAPS.zhennan.tick({});
    const st0 = ZN2_STALLS[0], lp = ZN2_STR[0];
    ok(OVAR[K(st0[0], st0[1])] % 2 === 0 && OVAR[K(lp[0], lp[1])] === 0, '白天攤子開著或燈籠亮著');
    ok(/白天熱/.test(canTrade(npc('zn_v_chuan'))), '白天夜市攤也做生意');
    ok(canTrade(npc('zn_star')) === '' || canTrade(npc('zn_star')) === true || !/白天熱/.test(String(canTrade(npc('zn_star')))), '天星商號白天被關了');
    at(21, 'clear'); MAPS.zhennan.tick({});
    ok(OVAR[K(st0[0], st0[1])] % 2 === 1 && OVAR[K(lp[0], lp[1])] === 1, '夜裡攤子沒開或燈籠沒亮');
    ok(!/白天熱/.test(String(canTrade(npc('zn_v_chuan')))), '夜裡夜市攤不做生意');
    const ci = S.shops.zn_s_chuan.findIndex(s => s.id === 'zn_chuan'); g0 = P.gold;
    ok(buy(npc('zn_v_chuan'), ci, 1) === '' && countItem('zn_chuan') && P.gold < g0, '買不到辣串');
    ok(SHOPS.zn_s_huo.daily().length >= 1, '雜貨攤沒貨');
    ok(DEF.zn_v_chuan.sleep[0] === 5 && DEF.zn_v_chuan.sched.some(s => s[0] === 18), '攤主不是白天睡、晚上出攤');
    // 白天熱：寒意退
    ok(MAPS.zhennan.cold < 0, '白天不熱');

    // 5. 套圈、算命
    window.ZN2_FORCE = { ring: [1, 1, 1] }; take('zn_mirror'); g0 = P.gold; talk('zn_v_quan', 'zn_quan');
    ok(countItem('zn_mirror') === 1 && P.gold === g0 - ZNC.quan, '套圈三個全中沒拿到鏡子');
    window.ZN2_FORCE = { ring: [0, 0, 0] }; const m0 = countItem('zn_mirror'); talk('zn_v_quan', 'zn_quan'); ok(countItem('zn_mirror') === m0, '沒套中也拿到東西');
    g0 = P.gold; const ml = talk('zn_v_ming', 'zn_ming'); ok(P.gold === g0 - ZNC.ming && /紅方|黑方/.test(ml), '算命沒說哪邊贏 ' + ml);

    // 6. 扒手：挨著就被扒；看穿了能抓，錢拿回來，人進巡城司
    window.ZN2_FORCE = { rob: 1 }; S.zn.rob = -1; S.zn.lost = null; S.zn.pp = {}; S.zn.spot = {};
    const pp = npc('zn_pp1'); pp.st = 'n'; go(45, 48); pp.x = 46; pp.y = 48; g0 = P.gold; znPPTick();
    const lost = g0 - P.gold; out.rob = lost; ok(lost >= 3 && lost <= 6 && S.zn.lost && S.zn.lost.who === 'zn_pp1', '挨著扒手沒被扒 ' + lost);
    window.ZN2_FORCE = { rob: 1 }; znPPTick(); ok(g0 - P.gold === lost, '一晚被扒了兩次');
    ok(talkOpts(pp, 0).some(o => o.act === 'zn_catch'), '被扒了也抓不了');
    ok(!talkOpts(npc('zn_pp2'), 0).some(o => o.act === 'zn_catch'), '沒下手的也能抓');
    talk('zn_pp1', 'zn_catch'); ok(P.gold === g0 && DEF.zn_pp1.pos[0] === ZN2_JAIL[0] && pp.x === ZN2_JAIL[0], '抓了扒手錢沒回來或沒關 ' + [P.gold - g0, pp.x, pp.y]);
    window.ZN2_FORCE = { rob: 0 };

    // 7. 夜市巡街：抓一個扒手、勸一場架
    facS().zhuque = 0; S.zn.q1 = null; S.zn.pp = {}; S.zn.spot = {}; znPPSync();
    talk('zn_shiling', 'zn_q1'); const q1 = S.zn.q1; ok(q1 && q1.st === 'on' && OB[K(q1.bx, q1.by)] === O.ZN2_BRAWL, '巡街接不到或沒有吵架的');
    const p2 = npc('zn_pp2'); p2.st = 'n'; go(60, 47); p2.x = 62; p2.y = 47; znPPTick(); ok(S.zn.spot.zn_pp2 === znNight(), '巡街走近扒手看不穿');
    talk('zn_pp2', 'zn_catch'); ok(q1.pp === 1, '巡街抓扒手沒記');
    go(q1.bx, q1.by + 1); ODEF[O.ZN2_BRAWL].use(q1.bx, q1.by); ok(HEAD && HEAD.opts, '吵架的沒得勸'); HEAD.opts[0].fn(); closePanel();
    ok(q1.brawl === 1 && !OB[K(q1.bx, q1.by)], '勸完架人還在');
    g0 = P.gold; talk('zn_shiling', 'zn_q1'); ok(q1.st === 'paid' && P.gold === g0 + ZNC.patrol.pay && repOf('zhuque') >= ZNC.patrol.rep, '巡街沒領到 ' + [q1.st, P.gold - g0, repOf('zhuque')]);

    // 8. 擂台：連打三場，用大會的圈裡比武；白天不開
    at(13, 'clear'); MAPS.zhennan.tick({}); ok(talkOpts(npc('zn_drum'), 0).find(o => o.act === 'zn_ar').dis, '白天也能上擂台');
    at(20, 'clear'); peace(); facS().zhuque = 0; g0 = P.gold; go(62, 33);
    talk('zn_drum', 'zn_ar'); let f = tnFight(), fe = tnFightEnt();
    ok(f && f.kind === 'chal' && fe && FOE[fe.mon].name === '石敢當' && FOE[fe.mon].pat.join() === 'guard,atk,guard,charge' && P.gold === g0 - ZNC.fee, '擂台第一場沒開 ' + JSON.stringify(f && [f.kind, fe && FOE[fe.mon].name]));
    go(56, 34); MAPS.zhennan.tick({}); mapTick({}); ok(tnFight() && tnFight().on, '上了擂台沒開打');
    fe.hp = 1; mapTick({}); ok(!tnFight() && S.zn.ar.r === 1 && P.gold === g0 - ZNC.fee + ZNC.purse[0], '贏了第一場沒彩頭 ' + [S.zn.ar.r, P.gold - g0]);
    const stats = [];
    for (let i = 1; i < 3; i++) { talk('zn_drum', 'zn_ar'); fe = tnFightEnt(); stats.push([FOE[fe.mon].name, fe.mhp, FOE[fe.mon].lv]); go(56, 34); mapTick({}); fe.hp = 1; mapTick({}); }
    out.arena = stats; ok(stats[0][1] < stats[1][1] && S.zn.ar.r === 3 && S.zn.champ === 1 && countItem('zn_mirror') >= 2 && repOf('zhuque') === 6, '三場不是一場比一場強或沒當擂主 ' + JSON.stringify([stats, S.zn.ar, repOf('zhuque')]));
    ok(talkOpts(npc('zn_drum'), 0).find(o => o.act === 'zn_ar').dis, '當了擂主還能上');
    // 輸了當晚就不能上
    S.zn.ar = { n: znNight(), r: 0, lost: 0, fight: 0 }; talk('zn_drum', 'zn_ar'); go(56, 34); mapTick({}); go(56, 40); mapTick({});
    ok(!tnFight() && S.zn.ar.lost === 1 && talkOpts(npc('zn_drum'), 0).find(o => o.act === 'zn_ar').dis, '下台沒算輸');
    P.hp = maxHp();

    // 9. 押注：台上兩個人真打，押中拿回 9 兩
    window.ZN2_FORCE = { rob: 0, bet: 1 }; go(62, 36); g0 = P.gold;
    znBetStart(1); ok(S.ents.filter(e => e.znB && !e.dead).length === 2 && P.gold === g0 - ZNC.bet, '押注沒人上台');
    for (let i = 0; i < 40 && S.zn.bet; i++) passTime(2, { safe: 1 });
    out.bet = [S.zn.bet, P.gold - g0]; ok(!S.zn.bet && P.gold === g0 - ZNC.bet + 9 && !S.ents.some(e => e.znB), '押中沒拿到錢 ' + JSON.stringify(out.bet));
    window.ZN2_FORCE = { rob: 0, bet: 0 }; g0 = P.gold; znBetStart(1); for (let i = 0; i < 40 && S.zn.bet; i++) passTime(2, { safe: 1 });
    ok(!S.zn.bet && P.gold === g0 - ZNC.bet, '押錯還拿錢 ' + (P.gold - g0));

    // 10. 火器：聲望 15 才賣；火箭打中點地；火藥罐炸一片
    at(10, 'clear'); peace(); go(64, 65); const hq = npc('zn_huoqi'); facS().zhuque = 10;
    const ri0 = S.shops.zn_s_ars.findIndex(s => s.id === 'zn_rocket'); ok(/聲望 15/.test(buy(hq, ri0, 1)), '聲望 10 也買得到火箭');
    facS().zhuque = 15; ok(buy(hq, ri0, 2) === '' && countItem('zn_rocket') >= 2, '聲望 15 買不到火箭');
    const bi0 = S.shops.zn_s_ars.findIndex(s => s.id === 'zn_bomb'); ok(buy(hq, bi0, 1) === '' && countItem('zn_bomb'), '買不到火藥罐');
    ok(farMult('zn_rocket') === FAR.MULT[0] && specHome('zn_rocket') === 'nanshan', '火箭不是南山特產');
    peace(); go(30, 70); S.znFl = [];
    const sn = spawnFoe('zn_huahuai', 34, 70); alertFoe(sn, false); const h0 = sn.hp;
    useItem(P.inv.findIndex(x => x.id === 'zn_rocket')); out.rocket = [h0, sn.hp, S.znFl.length];
    ok(sn.hp < h0 && OB[K(34, 70)] === O.ZN2_FIRE && S.znFl.length >= 1, '火箭沒打中或沒點著地 ' + out.rocket);
    const h1 = sn.hp; mapTick({}); ok(sn.hp < h1, '站在火上不掉血');
    S.t += 30; mapTick({}); ok(OB[K(34, 70)] !== O.ZN2_FIRE && !S.znFl.length, '火燒不完'); sn.dead = 1;
    const a1 = spawnFoe('zn_snake', 33, 70), a2 = spawnFoe('zn_snake', 33, 71), a3 = spawnFoe('zn_snake', 30, 76); [a1, a2, a3].forEach(e => { e.hp = e.mhp = 40; alertFoe(e, false); });
    useItem(P.inv.findIndex(x => x.id === 'zn_bomb')); out.bomb = [a1.hp, a2.hp, a3.hp];
    ok(a1.hp < 40 && a2.hp < 40 && a3.hp === 40 && !countItem('zn_bomb'), '火藥罐沒炸一片 ' + out.bomb); peace();
    // 響炮嚇走野獸
    const sx = spawnFoe('zn_snake', 32, 70); alertFoe(sx, false); addItem('zn_pao', 1); useItem(P.inv.findIndex(x => x.id === 'zn_pao'));
    ok(!sx.aw && sx.zbScare > S.t && !countItem('zn_pao'), '響炮沒嚇走赤蛇'); peace();
    // 投軍的九折
    facS().zhuque = 15; S.zn.mem = 0; const rp0 = buyPrice(hq, 'zn_rocket'); S.zn.mem = 1; const rp1 = buyPrice(hq, 'zn_rocket'); S.zn.mem = 0;
    ok(rp1 < rp0, '投軍沒九折 ' + [rp0, rp1]);

    // 11. 試射：看遠近配藥
    window.ZN2_FORCE = { range: [0, 2, 1] }; go(64, 65); const rz = repOf('zhuque'); talk('zn_huoqi', 'zn_q3'); const q3 = S.zn.q3;
    ok(q3 && q3.st === 'on' && q3.d.join() === '0,2,1', '試射接不到');
    go(ZN2_LAUNCH[0], ZN2_LAUNCH[1] + 1);
    for (const c of [0, 2, 0]) { ODEF[O.ZN2_LAUNCH].use(); HEAD.opts[c].fn(); closePanel(); }
    ok(q3.st === 'done' && q3.hits === 2, '試射算錯 ' + JSON.stringify(q3));
    go(64, 65); g0 = P.gold; talk('zn_huoqi', 'zn_q3'); ok(P.gold === g0 + ZNC.fire.base + ZNC.fire.hit * 2 && repOf('zhuque') === rz + 2 && !S.zn.q3, '試射沒領到 ' + (P.gold - g0));
    ok(talkOpts(hq, 0).find(o => o.act === 'zn_q3').dis, '一天試射兩回');

    // 12. 押赤銅到火口西關
    go(58, 62); talk('zn_xiaowei', 'zn_q2'); ok(countItem('zn_box') === 1 && S.zn.q2.st === 'on', '押銅沒拿到箱子');
    facS().yanzhu = 5; const rz2 = repOf('zhuque'); exitGo(MAPS.zhennan.exits[0]); ok(mapId() === 'yanzhou', '押銅回不了炎州');
    const yg = npc('zn_yguard'); go(yg.x + 1, yg.y); g0 = P.gold; talk('zn_yguard', 'zn_box');
    ok(!countItem('zn_box') && S.zn.q2.st === 'done' && P.gold === g0 + ZNC.esc.pay && repOf('zhuque') === rz2 + ZNC.esc.rep && repOf('yanzhu') === 4, '押銅交不了 ' + [S.zn.q2.st, P.gold - g0, repOf('yanzhu')]);
    exitAsk(ex.x, ex.y); if (HEAD && HEAD.opts) HEAD.opts[0].fn(); closePanel(); ok(mapId() === 'zhennan', '回不了鎮南城');

    // 13. 投軍、朱雀翔、施粥義診
    at(12, 'clear'); peace(); go(39, 21); take('zn_pai'); S.zn.mem = 0;
    facS().zhuque = 5; talk('zn_general', 'zn_join'); ok(!countItem('zn_pai'), '聲望不夠也能投軍');
    facS().zhuque = 8; facS().yanzhu = 5; talk('zn_general', 'zn_join'); ok(S.zn.mem && countItem('zn_pai') && repOf('yanzhu') === 3, '投軍沒給腰牌或沒扣祝部');
    ok(SKT.zn_quexiang && SKT.zn_quexiang.teach[0].who === 'zn_general' && SKT.zn_quexiang.teach[0].why() !== '', '聲望 10 也教朱雀翔');
    facS().zhuque = 30; ok(SKT.zn_quexiang.teach[0].why() === '', '聲望 30 不教朱雀翔');
    go(49, 52); P.sat = 40; talk('zn_wanshen', 'zn_porr'); ok(P.sat === 40 + ZNC.porr, '施粥沒喝到'); talk('zn_wanshen', 'zn_porr'); ok(P.sat === 40 + ZNC.porr, '一天喝兩碗');
    P.hp = 10; talk('zn_wanshen', 'zn_heal'); ok(P.hp === maxHp(), '義診沒治好');
    // 猾褢的差事
    go(95, 41); S.zn.q4 = null; talk('zn_farmer', 'zn_q4'); ok(S.zn.q4 && S.zn.q4.st === 'on', '老農的差事接不到');
    const hh = spawnFoe('zn_huahuai', 96, 41); for (const h of KILL_HOOKS) h(hh); hh.dead = 1; ok(S.zn.q4.st === 'kill', '殺了猾褢沒記');
    g0 = P.gold; talk('zn_farmer', 'zn_q4'); ok(S.zn.q4.st === 'done' && P.gold === g0 + ZNC.hua.pay, '猾褢的差事領不到');

    // 14. 南山不下雪；大地圖、說明頁
    SHL_TIME._force({}); let snow = 0;
    for (let d = 1; d < 400; d++) { const w = SHL_TIME.weatherHere(d * 1440 + 600, 'zhennan'); if (/snow|blizzard/.test(w)) snow++; }
    ok(snow === 0, '南山下雪 ' + snow);
    let big = ''; try { big = bigMapURL(); } catch (e) { fail.push('大地圖丟錯 ' + e.message); }
    ok(big && big.length > 1000, '大地圖畫不出來');
    const hp = helpPages(); ok(hp.some(x => x && x[0] === '鎮南城') && HELP_CAT['鎮南城'] && HELP_LEAD['鎮南城'], '說明頁沒有鎮南城');
    const yh = hp.find(x => x && x[0] === '炎州'); ok(!yh || !/朱雀軍不放行/.test(yh[1]), '炎州說明頁還寫朱雀軍不放行');
    ok(twNow() && twNow().O > 0, '鎮南城的城況讀不到');

    // 15. 存檔
    at(12, 'clear'); peace(); go(56, 40); window.ZN2_FORCE = null; save();
    return { fail, out };
  });
  await p.reload(); await p.waitForTimeout(500);
  const r2 = await p.evaluate(() => { closePanel(); const okk = loadState(localStorage.getItem(SAVE_KEY)); return { okk, map: mapId(), at: [P.x, P.y], npcs: S.ents.filter(e => e.k === 'npc' && /^zn_/.test(e.def)).length, zn: S.zn, pai: countItem('zn_pai') }; });
  if (!(r2.okk && r2.map === 'zhennan' && r2.at[0] === 56 && r2.at[1] === 40 && r2.npcs >= 28 && r2.zn && r2.zn.mem && r2.zn.champ === 1 && r2.pai)) r.fail.push('讀檔後不在鎮南城 ' + JSON.stringify(r2).slice(0, 300));
  console.log(JSON.stringify(r.out));
  console.log('ERRS', JSON.stringify(errs.slice(0, 8)));
  const fail = r.fail.concat(errs);
  console.log(fail.length ? 'FAIL ' + JSON.stringify(fail, null, 1) : 'zhennan ok');
  await b.close();
  process.exit(fail.length ? 1 : 0);
})();
