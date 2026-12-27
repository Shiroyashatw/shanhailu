// V2-TF 三危與鴉衛祖地：崑崙丘北口出去 6 小時進得去、出得來；鴉衛與石屋坪的人在、地點名、地與物件、特產圖示；
// 店買得到、鴉舍的貨分生人／自己人；借宿；鴉樁對暗號（答錯一天一次、答對岩縫開）；卷宗（傳聞或聲望換、查弱點傷害 +25%）；
// 三件異象調查（第三件答錯不算）、受腰牌；馴鴉（看別張圖、送信、鷹骨哨）；三青鳥供食回禮、亂拾青羽被趕下山兩天；
// 大風吊橋過不去（石樑繞得過）；〈鴉群〉；敵人都在、打得到、打十回合 P.hp 還是數字；說明頁、大地圖；存讀檔後還在三危且狀態還在；沒有頁面錯誤
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForTimeout(500);
  const r = await p.evaluate(() => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const at = (hr) => { S.t = Math.floor(S.t / 1440) * 1440 + hr * 60; SHL_TIME._force({ wx: 'clear' }); };
    const peace = () => { for (const e of S.ents) if (e.k === 'mon') e.dead = 1; };
    const ent = (id) => S.ents.find(e => e.def === id && !e.dead);
    const opt = (e, act) => talkOpts(e).find(o => o.act === act);
    const info = []; const i0 = UI.info; UI.info = (t, x) => { info.push(String(x)); };
    P.fat = 0; P.sat = 100; P.gold = 500; at(10); window.SW3_GALE = false;

    // 1. 崑崙丘北口：往三危 6 小時，路走得到
    gotoMap('kunlun', 110, 44); passTime(2, {});
    const ke = MAPS.kunlun.exits.find(e => e.to === 'sanwei');
    ok(ke && ke.hours === 6 && OB[K(ke.x, ke.y)] === O.EXIT && findPath(null, 110, 44, ke.x, ke.y + 1, 80000), '崑崙丘沒有往三危的出口或走不到 ' + JSON.stringify(ke));
    ok(MAPS.kunlun.exits[0].to !== 'sanwei', '崑崙丘的第一個出口被換掉了');
    const t0 = S.t; P.sat = 100; exitGo(ke);
    out.arrive = [mapId(), P.x, P.y, (S.t - t0) / 60];
    ok(mapId() === 'sanwei' && P.x === 20 && P.y === 78 && S.t - t0 >= 6 * 60, '沒走到三危 ' + out.arrive);

    // 2. 人、地點、地、物件、特產
    at(10); passTime(2, {});
    const npcs = S.ents.filter(e => e.k === 'npc' && /^sw3_/.test(e.def)).map(e => e.def);
    out.npcs = npcs.length; ok(npcs.length >= 10, '三危的人不夠 ' + npcs);
    for (const [nm, x, y] of [['鴉衛祖地', 15, 16], ['三危鴉樁', 27, 44], ['石屋坪', 39, 53], ['上山的鳥道', 21, 70], ['三青鳥巢', 60, 24], ['望霧崖', 96, 62]]) ok(regionName(x, y).includes(nm), nm + ' 的地點名不對 ' + regionName(x, y));
    for (const g of ['SW3_SNOW', 'SW3_SEA', 'SW3_CHASM', 'SW3_SPIRE', 'SW3_BRIDGE', 'SW3_BEAM', 'SW3_PATH', 'SW3_FLOOR']) ok(GR.includes(G[g]), '地上沒有 ' + g);
    for (const o of ['SW3_CAIRN', 'SW3_POST', 'SW3_CRACK', 'SW3_NEST', 'SW3_ALTAR', 'SW3_BFEATHER', 'SW3_CHIME', 'SW3_LOOKOUT', 'SW3_SCROLLS', 'SW3_ROOST', 'SW3_FOUNDER']) ok(OB.includes(O[o]), '圖上沒有 ' + o);
    ok(!passable(60, 70) && !passable(50, 29) && !passable(110, 40), '紅雲海或深淵走得進去');
    ok(MAPS.sanwei.region === 'kunlun' && MAPS.sanwei.cold > 0 && MAPS.sanwei.spec.length >= 5 && MAPS.sanwei.spec.every(id => ITEMS[id]), '大區、寒意或特產沒記');
    for (const id of MAPS.sanwei.spec.concat(['sw3_cake', 'sw3_cloak', 'sw3_raven', 'sw3_badge', 'sw3_vial', 'sw3_token', 'sw3_pelt'])) { const c = itemIcon16(id); ok(c && c.width === 16, id + ' 沒有 16×16 圖示'); }
    for (const id of MAPS.sanwei.spec) ok(specHome(id) === 'kunlun' && farMult(id) > 0 && !isNaN(farMult(id)), id + ' 跨區價算不出來');
    for (const d of npcs) { const e = ent(d); ok(findPath(null, 20, 78, e.x, e.y, 80000) || mdist(e, P) === 0 || sw3Pass() || /^sw3_(head|clerk|keeper|seer|cook|young)$/.test(d), d + ' 站的地方走不到 ' + [e.x, e.y]); }
    // 生人進不了祖地
    { const x0 = P.x, y0 = P.y; P.x = 27; P.y = 20; tryMove(1, 0); ok(P.x === 27, '生人擠得進岩縫'); P.x = x0; P.y = y0; closePanel(); }

    // 3. 店、借宿
    peace();
    const hn = ent('sw3_honey'), hi = S.shops.sw3_honeyshop.findIndex(s => s.id === 'sw3_honey');
    ok(hi >= 0 && buy(hn, hi, 2) === '' && countItem('sw3_honey') === 2, '崖蜜買不到');
    const tg = ent('sw3_teag'), ti = S.shops.sw3_teashop.findIndex(s => s.id === 'sw3_tea');
    ok(ti >= 0 && buy(tg, ti, 1) === '' && countItem('sw3_tea') === 1, '雪茶買不到');
    const kp = ent('sw3_keeper'), ii = S.shops.sw3_crowshop.findIndex(s => s.id === 'sw3_ink');
    ok(buy(kp, ii, 1) !== '' && countItem('sw3_ink') === 0, '生人買得到密寫藥水');
    at(21); const d0 = day(); P.gold = 500; fzLodge(hn);
    out.lodge = [day() - d0, hour()]; ok(day() > d0 && hour() >= 5 && hour() <= 8 && P.gold === 500 - lodgeCost(SW3.lodge), '石屋借宿不對 ' + out.lodge);
    at(10); passTime(2, {}); peace();

    // 4. 鴉樁對暗號：答錯一天一次；隔天答對，岩縫開
    const ps = ent('sw3_post'); ok(opt(ps, 'sw3_code'), '烏七身上沒有對暗號');
    ok(/下山/.test(sw3Answer(0)) && !sw3Pass(), '答錯也過了');
    ok(/今天問過/.test(sw3Answer(1)) && !sw3Pass(), '答錯同一天還能再答');
    S.t += 1440; at(10);
    ok(/三隻青的/.test(sw3Answer(1)) && sw3Pass(), '答對了沒過');
    const ck = OB.indexOf(O.SW3_CRACK); ok(ck >= 0 && OVAR[ck] === 1, '岩縫沒開');
    { P.x = 27; P.y = 20; tryMove(1, 0); ok(P.x === 28, '答對了還是擠不進岩縫 ' + P.x); }
    ok(findPath(null, 20, 78, 15, 16, 80000), '答對了還是進不了祖地');

    // 5. 卷宗：傳聞換、聲望換；查弱點傷害 +25%
    S.npc.heard.push({ k: 'test', txt: '測試傳聞' });
    const n0 = sw3Rumors().length; ok(n0 >= 1, '沒有傳聞可換');
    const w = sw3File('weak', 'yzh_lord', 'rumor'); ok(S.sw3.weak.yzh_lord && /殷守拙/.test(w) && sw3Rumors().length === n0 - 1, '傳聞換弱點不對 ' + w);
    facRep('crow', 5, 'test'); const cr0 = repOf('crow');
    const bt = sw3File('beast', 'ao', 'rep'); ok(/披蓑獸/.test(bt) && repOf('crow') === cr0 - SW3.fileRep[0], '聲望換異獸不對 ' + bt);
    const rd = Object.keys(SFL)[0]; ok(!rd || sw3File('road', rd, 'rep').length > 5, '暗路查不到');
    { let got = 0; const s0 = strike; strike = (e, o) => { got = o && o.mult; return 0; };
      try { hitOn({ k: 'mon', mon: 'yzh_lord', hp: 10, x: P.x + 1, y: P.y, dead: 1 }, {}); } finally { strike = s0; }
      ok(Math.abs(got - SW3.weak) < 1e-9, '查過弱點傷害沒加 ' + got); }

    // 6. 異象調查三件、腰牌
    const hd = ent('sw3_head'); ok(opt(hd, 'sw3_inv') && !opt(hd, 'sw3_inv').dis, '客接不到調查');
    sw3InvTake(); ok(S.sw3.inv[0] === 1, '第一件沒接到');
    ok(/還沒查完/.test(sw3Report(0)), '沒查完就能回報');
    ODEF[O.SW3_NEST].use(); ok(S.sw3.f.a2, '看巢沒記下');
    gotoMap('kunlun', 110, 44); passTime(2, {}); peace();
    ODEF[O.KL_VIEW].use(); ok(S.sw3.f.a1, '三危遠望沒記下');
    ok(!info.some(t => /走不到/.test(t)) && info.some(t => /鳥道上三危/.test(t)), '遠望的話沒改成有路');
    gotoMap('sanwei', 26, 20); passTime(2, {}); peace();
    const g0 = P.gold; sw3Report(0); ok(S.sw3.inv[0] === 2 && P.gold === g0 + 10, '第一件回報不對');
    sw3InvTake(); ok(S.sw3.inv[1] === 1, '第二件沒接到');
    at(23); peace(); const pil = spawnFoe('sw3_pil', 22, 50); killEnt(pil, P); ok(countItem('sw3_token') >= 1 && S.sw3.f.b1, '打倒朝聖客沒拿到木牌');
    at(10); gotoMap('kunlun', 110, 44); passTime(2, {}); peace();
    ODEF[O.KL_STAFF].use(); ok(S.sw3.f.b2, '比對木杖沒記下');
    gotoMap('sanwei', 26, 20); passTime(2, {}); peace();
    sw3Report(1); ok(S.sw3.inv[1] === 2 && countItem('sw3_token') === 0, '第二件回報不對');
    sw3InvTake(); ok(S.sw3.inv[2] === 1, '第三件沒接到');
    at(12); ODEF[O.SW3_LOOKOUT].use(); ok(!S.sw3.f.c1, '大中午也看得到霧上的人');
    S.t += 1440; at(5); ODEF[O.SW3_LOOKOUT].use(); ok(S.sw3.f.c1 && countItem('sw3_vial') === 1, '破曉看望霧崖沒拿到空瓶');
    at(10); sw3Act(ent('sw3_seer'), 'sw3_seer'); ok(S.sw3.f.c2, '問霧冊沒記下');
    ok(!/飲霧宗/.test(sw3Report(2, 0)) && S.sw3.inv[2] === 1, '第三件答錯也算');
    ok(/飲霧宗/.test(sw3Report(2, 2)) && S.sw3.inv[2] === 2 && countItem('sw3_ink') >= 1, '第三件答對不算');
    ok(!sw3Mine(), '還沒受腰牌就是自己人'); sw3Badge(); ok(sw3Mine() && countItem('sw3_badge') === 1 && repOf('crow') >= SW3.own, '腰牌沒給 ' + repOf('crow'));
    out.crow = repOf('crow');
    ok(buy(kp, S.shops.sw3_crowshop.findIndex(s => s.id === 'sw3_ink'), 1) === '', '自己人買不到密寫藥水');

    // 7. 馴鴉：領、看別張圖、送信、鷹骨哨
    sw3Act(kp, 'sw3_raven'); ok(countItem('sw3_raven') === 1, '沒領到鴉');
    const lk = sw3RavenLook('kunlun'); ok(/崑崙丘/.test(lk) && S.sw3.rvBack > S.t, '放鴉看崑崙丘不對 ' + lk);
    useItem(P.inv.findIndex(i => i.id === 'sw3_raven')); ok(info.some(t => /還沒飛回來/.test(t)), '鴉沒回來也能再放');
    addItem('sw3_whistle', 1); useItem(P.inv.findIndex(i => i.id === 'sw3_whistle')); ok(!(S.sw3.rvBack > S.t) && countItem('sw3_whistle') === 0, '鷹骨哨沒把鴉叫回來');
    S.npc.heard.push({ k: 'test2', txt: '查證過的', ok: 1 }); const tl = ycTold();
    const ink0 = countItem('sw3_ink'), cr1 = repOf('crow'); const sd = sw3RavenSend();
    ok(tl.length ? countItem('sw3_ink') === ink0 - 1 && repOf('crow') > cr1 : /沒有要送/.test(sd), '送信不對 ' + sd + ' ' + tl.length);

    // 8. 三青鳥：供食、隔天回禮；亂拾青羽被趕下山兩天
    at(10); addItem('sw3_honey', 1); sw3Offer('sw3_honey'); ok(S.sw3.offer === day(), '供不上');
    ok(/還沒下來/.test(sw3Gift()), '當天就有回禮');
    S.t += 1440; window.SW3_GIFT = 0.1; const fe = countItem('kl_feather'); sw3Gift(); ok(countItem('kl_feather') === fe + 1 && S.sw3.offer === -1, '回禮沒有青鳥羽');
    addItem('sw3_cake', 1); sw3Offer('sw3_cake'); S.t += 1440; window.SW3_GIFT = 0.6; const n1 = P.inv.length; sw3Gift(); ok(P.inv.length >= n1, '遠方回禮沒拿到');
    delete window.SW3_GIFT;
    P.hp = maxHp(); sw3Grab(); ok(mapId() === 'kunlun' && S.sw3.ban > S.t, '拾青羽沒被趕下山');
    exitGo(MAPS.kunlun.exits.find(e => e.to === 'sanwei')); ok(mapId() === 'kunlun', '被趕下山還上得去');
    S.t = S.sw3.ban + 1440; at(10); exitGo(MAPS.kunlun.exits.find(e => e.to === 'sanwei')); ok(mapId() === 'sanwei', '兩天後還是上不去');

    // 9. 大風：吊橋過不去、石樑繞得過
    window.SW3_GALE = false; ok(passable(59, 29), '沒風吊橋也過不去');
    window.SW3_GALE = true; ok(!passable(59, 29) && passable(96, 29), '大風吊橋還過得去，或石樑也過不去');
    ok(findPath(null, 20, 78, 60, 26, 120000), '大風時繞石樑到不了巢');
    P.x = 59; P.y = 30; sw3BridgeWind(); ok(!sw3OnBridge(P.x, P.y), '大風沒把人吹下吊橋');
    window.SW3_GALE = false;
    ok(typeof sw3Gale(0) === 'boolean', '');
    { delete window.SW3_GALE; let n = 0; for (let i = 0; i < 400; i++) if (sw3Gale(i * 120)) n++; out.galeRate = n / 400; ok(n > 0 && n < 200, '大風太多或沒有 ' + n); window.SW3_GALE = false; }

    // 10. 〈鴉群〉、聲望卡
    ok(SKT.sw3_yaqun && SKT.sw3_yaqun.teach[0].who === 'sw3_head', '〈鴉群〉沒登記');
    ok(FAC_PERK.crow && FAC_PERK.crow.some(p => p[0] === SW3.own) && FAC_PERK.crow.some(p => p[0] === SW3.top) && !FAC.crow.emblem, '鴉衛的聲望卡不對');

    // 11. 敵人：都在、打得到；打十回合 hp 還是數字
    at(23); S.ents = S.ents.filter(e => !(e.k === 'mon' && e.dead)); lairFill(false);
    const MS = ['sw3_chi', 'sw3_ao', 'sw3_bao', 'sw3_pil'];
    out.mons = {}; for (const m of MS) out.mons[m] = S.ents.filter(e => e.mon === m && !e.dead).length;
    ok(MS.every(m => out.mons[m] >= 1), '敵人不齊 ' + JSON.stringify(out.mons));
    const TG = MS.map(m => S.ents.find(q => q.mon === m && !q.dead));
    for (const q of S.ents) if (q.k === 'mon' && !TG.includes(q)) q.dead = 1;   // 一次打一隻：三危的鴟成群，一起撲上來會把測試的人打死
    // 第 50 批起第三圈的怪傷害 ×2.9（tune50_fight.js），這裡是一級、空手的人，一拍就倒：這一段只驗「有圖、打得到、會掉東西」，圈的倍率先關掉（難度由 fight50 驗）
    if (typeof VF !== 'undefined') { VF.RING[4] = 1; VF.RING3[4] = 1; }
    for (const [j, m] of MS.entries()) {
      const e = TG[j]; if (!e) { fail.push(m + ' 不在'); continue; }
      for (const q of TG) if (q && q !== e && !q.gone) q.dead = 1; e.dead = 0;
      ok(FOE_SPR[m] && charSprite(FOE_SPR[m]).width === 16, m + ' 沒有圖');
      if (!placeNear(P, e.x, e.y)) { P.x = e.x; P.y = e.y; placeNear(P, e.x, e.y); }
      const h0 = e.hp; for (let i = 0; i < 10 && !e.dead; i++) { P.hp = maxHp(); playerAttack(e); endTurn(); }
      ok(!S.over, m + ' 把人打死了');
      e.gone = 1; for (const q of TG) if (q && !q.gone) q.dead = 0;
      ok(e.hp < h0 || e.dead, m + ' 打不到'); ok(typeof P.hp === 'number' && !isNaN(P.hp), m + ' 打完 P.hp 不是數字');
    }
    peace(); P.hp = maxHp();
    ok(sw3AoAt(1) && sw3AoAt(2) && SW3_AO.some(a => a !== sw3AoAt(1)) , '披蓑獸的位置算不出來');

    // 12. 說明頁、大地圖、圖鑑
    const hp = helpPages(); ok(hp.some(x => x && x[0] === '三危') && HELP_CAT['三危'] && HELP_LEAD['三危'], '說明頁沒有三危');
    let big = ''; try { big = bigMapURL(); } catch (e) { fail.push('大地圖丟錯 ' + e.message); } ok(big.length > 1000, '大地圖畫不出來');
    ok(SHL_LORE.CODEX.c_sw3_ao && SHL_LORE.CODEX.c_sw3_crow && SHL_LORE.CODEX.c_sw3_qing, '圖鑑沒有');
    ok(stirTags().includes('峰上風'), '頭上沒有風的標記');

    // 13. 存檔：人在三青鳥巢
    UI.info = i0;
    at(10); P.x = 60; P.y = 26; save();
    out.state = JSON.stringify(S.sw3);
    return { fail, out };
  });
  await p.reload(); await p.waitForTimeout(500);
  const r2 = await p.evaluate(() => { closePanel(); const okk = loadState(localStorage.getItem(SAVE_KEY)); const ck = OB.indexOf(O.SW3_CRACK);
    return { okk, map: mapId(), at: [P.x, P.y], region: regionName(P.x, P.y), npcs: S.ents.filter(e => e.k === 'npc').length, badge: S.sw3 && S.sw3.badge, inv: S.sw3 && S.sw3.inv, crack: OVAR[ck], raven: countItem('sw3_raven') }; });
  if (!(r2.okk && r2.map === 'sanwei' && r2.at[0] === 60 && /三青鳥巢/.test(r2.region) && r2.npcs >= 10 && r2.badge && r2.inv.join() === '2,2,2' && r2.crack === 1 && r2.raven === 1)) r.fail.push('讀檔後不在三危或狀態丟了 ' + JSON.stringify(r2));
  // 走回崑崙丘
  const r3 = await p.evaluate(() => { const e = MAPS.sanwei.exits[0]; P.sat = 100; P.wounds = []; P.hp = maxHp();   // 前面打了一路：四道重傷、飽食剩一成七，六小時的路會餓倒（第 42 批的傷勢）；這裡只測走不走得回去
    exitGo(e); return [mapId(), P.x, P.y, !!S.over]; });
  if (!(r3[0] === 'kunlun' && r3[2] <= 2)) r.fail.push('回不了崑崙丘 ' + r3);
  console.log(JSON.stringify(r.out));
  console.log('ERRS', JSON.stringify(errs.slice(0, 8)));
  const fail = r.fail.concat(errs);
  console.log(fail.length ? 'FAIL ' + JSON.stringify(fail, null, 1) : 'sanwei ok');
  await b.close();
  process.exit(fail.length ? 1 : 0);
})();
