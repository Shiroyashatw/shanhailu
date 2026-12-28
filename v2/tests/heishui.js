// V2-RE 黑水渡與渡船：瘴澤渡搭船到黑水西渡（八個時辰、二十五兩、06–16 點；南北東三個碼頭說還沒通）、十四個人、店買得到東西、
// 鬼市晚潮才開、潮（滿潮淹低棧橋、乾潮露出淺灘撐不過船）、舢舨（租、上船、水上撐、沒樁靠不了岸、有樁上岸）、兩家碼頭的活與冷臉、
// 翻船殼（滿潮翻不了、會翻出蟹群）、四種敵人打得死、扒手、借宿、說明頁與大地圖、搭船回瘴澤、存讀檔後還在黑水渡（船還是你的）
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.addInitScript(() => { window.ACT_FAST = true; });   // 跑條立刻完成（act.js）
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForTimeout(500);
  const r = await p.evaluate(() => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const at = (hour, wx) => { S.t = Math.floor(S.t / 1440) * 1440 + hour * 60; SHL_TIME._force(wx ? { wx, ev: null } : { ev: null }); };   // ev：不抽颶風、紅霧潮那幾天，抽到就停航
    const nextDay = (hour) => { S.t = (Math.floor(S.t / 1440) + 1) * 1440 + hour * 60; };
    const go = (x, y) => { P.x = x; P.y = y; P._path = null; };
    const peace = () => { for (const e of S.ents) if (e.k === 'mon') e.dead = 1; };
    // 時鐘是直接撥的，沒走世界：前一次夜裡睡著的人還閉著眼，叫醒再談
    const npc = (id) => { const e = S.ents.find(e => e.def === id); if (e && e.st === 's') e.st = 'n'; return e; };
    const acts = (e) => talkOpts(e, 0, 0).map(o => o.act);
    P.fat = 0; P.sat = 100; P.hp = 80;

    // 1. 瘴澤渡：船修好了，撞上去是「搭渡船」；往黑水西渡八個時辰、二十五兩；南渡沒通；收船時不開
    gotoMap('zhangze', 61, 75); at(7, 'clear'); P.gold = 100;
    const zh = objHint(K(59, 77)); out.zzHint = zh && zh.act;
    ok(zh && zh.act === '搭渡船' && !zh.off, '瘴澤渡的船撞上去不是搭渡船 ' + JSON.stringify(zh));
    ok(/黑水西渡/.test(SIGNS[K(57, 74)] || ''), '瘴澤渡的牌子沒改');
    ok(acts(npc('zz_ferry')).includes('ferry'), '瘴澤渡的船工頭上沒有搭渡船');
    const shutS = ['hs', 'hn', 'he'].find(s => FERRY_STOPS[s].shut);   // 還沒通的黑水渡口（各區開通後會少，第 34 批招搖鎮開了南渡）
    ok(ferryNo('zz', 'hw') === '' && (!shutS || ferryNo('zz', shutS) === '水路還沒通'), '渡口能不能去不對 ' + ferryNo('zz', 'hw') + '/' + (shutS && ferryNo('zz', shutS)));
    at(18); ok(/收船/.test(ferryNo('zz', 'hw')) && !ferryGo('zz', 'hw') && mapId() === 'zhangze', '收船了還開船');
    at(7); window.FERRY_FORCE = 'calm'; const t0 = S.t;
    ok(ferryGo('zz', 'hw'), '搭不上船');
    out.ride = { map: mapId(), at: [P.x, P.y], mins: S.t - t0, gold: P.gold };
    ok(mapId() === 'heishui' && P.x === 6 && P.y === 43 && S.t - t0 === 480 && P.gold === 75, '搭船到黑水西渡不對 ' + JSON.stringify(out.ride));
    ok(regionName(P.x, P.y) === '黑水渡・黑水西渡', '下船的地方名不對 ' + regionName(P.x, P.y));

    // 2. 圖：十四個人、大區、出口（沒有路，只有船）、特產有圖示、地點名
    const ids = S.ents.filter(e => e.k === 'npc' && /^hs2_/.test(e.def)).map(e => e.def);
    out.npcs = ids.length; ok(ids.length === 14, '黑水渡的人數不對 ' + ids);
    const M = MAPS.heishui; ok(M.region === 'haine' && M.exits.length === 0 && M.spec.length >= 8, '圖的設定不對');
    for (const id of M.spec) ok(ITEMS[id] && ITEMS[id].ic && (SHL_ICONS.raw(ITEMS[id].ic) || ICONS[ITEMS[id].ic]), id + ' 沒有圖示');
    out.region = [[50, 40], [26, 16], [88, 12], [93, 40], [70, 50], [58, 60], [18, 66]].map(([x, y]) => regionName(x, y).split('・')[1]);
    ok(out.region.join() === '黑水渡,黑水渡鬼市,黑水盟總壇,天星水路碼頭,異國人的角落,黑水渡碼頭,黑水灘', '地點名不對 ' + out.region);
    if (shutS) { const shut = objHint(K(...FERRY_STOPS[shutS].boat)); ok(shut && shut.off && /沒通/.test(shut.st), '還沒通的渡口沒說還沒通 ' + JSON.stringify(shut)); }

    // 3. 店：魚市買得到墨鱗魚；鬼市白天不開、晚潮開、去過算見過黑水盟的門路
    peace(); at(10, 'clear'); P.gold = 200;
    const fish = npc('hs2_fish'), fi = S.shops.hs2_fish.findIndex(s => s.id === 'hs2_inkfish'), g0 = P.gold;
    ok(fi >= 0 && buy(fish, fi, 1) === '' && countItem('hs2_inkfish') === 1 && P.gold < g0, '魚市買不到墨鱗魚');
    const gh = npc('hs2_ghost'); ok(/晚潮/.test(canTrade(gh) || ''), '鬼市白天也開 ' + canTrade(gh));
    at(21); go(26, 17); heishuiTick(); out.ghost = canTrade(gh);
    ok(!canTrade(gh) && hsS().seen === 1, '鬼市晚上沒開或沒記去過 ' + canTrade(gh));
    ok(sellPrice(gh, { id: 'hs2_pearl', n: 1 }) > 0, '鬼市不收東西');

    // 4. 潮：滿潮淹低棧橋（涉水）、乾潮露出淺灘；抬頭有潮的標籤
    const fk = K(24, 50), sk = K(32, 50);
    at(10); heishuiTick(); out.tideHigh = [hs2Tide(), GR[fk], GR[sk]];
    ok(hs2Tide() === 'high' && GR[fk] === G.SHALLOW && GR[sk] === G.SHALLOW, '滿潮沒淹低棧橋 ' + out.tideHigh);
    ok(/滿潮/.test(stirTags()), '抬頭沒有潮的標籤');
    at(15); heishuiTick(); out.tideLow = [hs2Tide(), GR[fk], GR[sk]];
    ok(hs2Tide() === 'low' && GR[fk] === G.BOARD && GR[sk] === G.MUD, '乾潮沒露出淺灘 ' + out.tideLow);
    at(7); heishuiTick(); ok(hs2Tide() === 'rise' && GR[fk] === G.BOARD && GR[sk] === G.SHALLOW, '漲潮的地不對');
    ok(/乾潮/.test(objHint(K(56, 43)) ? ODEF[O.HS2_TIDE].hint().st + hs2TideText() : ''), '潮牌看不到');

    // 5. 舢舨：沒船上不去；租一天十兩；撞上去上船、在水上撐、沒有樁靠不了岸、乾潮淺灘撐不過、有樁上岸
    at(10); heishuiTick(); go(82, 33); P.gold = 100;
    ok(OB[K(83, 33)] === O.HS2_SAMPAN && objHint(K(83, 33)).off, '船具鋪後面沒有舢舨，或沒租也能上');
    const gear = npc('hs2_gear'); ok(acts(gear).includes('hs2_rent') && acts(gear).includes('hs2_buy'), '船具鋪沒有租船、買船');
    out.rent = hs2Rent(0); ok(P.gold === 90 && hs2Boat() && hs2Boat().rent > S.t, '租船不對 ' + out.rent);
    ODEF[O.HS2_SAMPAN].use(83, 33);
    ok(hs2Riding() && P.x === 83 && P.y === 33 && OB[K(83, 33)] !== O.HS2_SAMPAN, '上不了船');
    ok(tryMove(1, 0) && P.x === 84 && hs2Riding(), '船在水上撐不動');
    go(83, 37); ok(!tryMove(-1, 0) && P.x === 83 && hs2Riding(), '沒有樁也上了岸');
    at(15); heishuiTick(); go(29, 50); ok(!tryMove(1, 0) && P.x === 29, '乾潮淺灘還撐得過去');
    at(10); heishuiTick(); ok(tryMove(1, 0) && P.x === 30, '滿潮淺水道撐不過去');
    go(83, 33); ok(tryMove(-1, 0) && P.x === 82 && !hs2Riding() && OB[K(83, 33)] === O.HS2_SAMPAN, '有樁上不了岸，或船沒留在水上');
    ok(!passable(84, 33), '沒撐船也能走在水上');

    // 6. 兩家碼頭的活：黑水搬貨（天星當天冷臉）；隔天天星盯對面（被看見，黑水冷臉、店貴一成）
    peace(); at(9); P.gold = 100; P.fat = 0; go(46, 59); hsS().rep = 5;
    const porter = npc('hs2_porter'), star = npc('hs2_star'), r0 = hsRep(), s0 = repOf('star');
    ok(acts(porter).includes('hs2_haul') && acts(star).includes('hs2_watch'), '兩家碼頭沒有活');
    hs2Take(porter, 'hs', 'haul'); go(44, 59); hs2Cargo(44, 58);
    out.haul = { gold: P.gold, rep: hsRep() - r0, cold: hs2S().cold.star === day() };
    ok(P.gold === 108 && hsRep() === r0 + 1 && out.haul.cold && hs2JobWhy('star') && hs2JobWhy('hs'), '搬貨不對 ' + JSON.stringify(out.haul));
    const pm0 = hs2Mult();
    nextDay(9); ok(!hs2JobWhy('star'), '隔天天星還冷臉');
    window.HS2_FORCE = { spot: true }; hs2Take(star, 'star', 'watch'); hs2Cargo(44, 58);
    out.watch = { gold: P.gold, star: repOf('star') - s0, hs: hsRep() - r0 - 1, mult: [pm0, hs2Mult()] };
    ok(P.gold === 120 && out.watch.star === 2 && out.watch.hs === -2 && hs2S().cold.hs === day() && Math.abs(hs2Mult() / pm0 - 1.1) < 0.02, '盯對面不對 ' + JSON.stringify(out.watch));
    window.HS2_FORCE = {};

    // 7. 黑水灘翻船殼：滿潮翻不了；乾潮翻得到、會翻出蟹群；一天一次
    peace(); at(10); heishuiTick(); go(11, 62); const w0 = JSON.stringify(hs2S().wreck);
    hs2Wreck(11, 61); ok(JSON.stringify(hs2S().wreck) === w0, '滿潮也翻得了船殼');
    at(15); heishuiTick(); window.HS2_FORCE = { wreck: 'crab' }; hs2Wreck(11, 61);
    out.crab = S.ents.filter(e => e.mon === 'hs2_crab' && !e.dead && mdist(e, P) <= 3).length;
    ok(hs2S().wreck[K(11, 61)] === day() && out.crab >= 1, '翻船殼沒翻出蟹群 ' + out.crab);
    window.HS2_FORCE = { wreck: 'loot' }; peace(); const gw = P.gold, inv0 = P.inv.length; hs2Wreck(20, 61);
    ok(P.gold > gw || P.inv.length > inv0 || countItem('hs2_rope') || countItem('hs2_pearl'), '翻船殼什麼都沒有');
    ok(objHint(K(11, 61)).off, '翻過的船殼沒說翻過了');
    window.HS2_FORCE = {};

    // 8. 四種敵人：各生一隻在身邊，打得死
    peace(); go(18, 64); out.kill = {};
    for (const m of ['hs2_ling', 'hs2_pirate', 'hs2_crab', 'hs2_leech']) {
      const e = spawnFoe(m, P.x + 1, P.y); placeNear(e, P.x + 1, P.y); let i = 0;
      for (; i < 120 && !e.dead && !e.down; i++) { if (mdist(e, P) > 1) { e.x = P.x + 1; e.y = P.y; } playerAttack(e); endTurn(); P.hp = 80; }
      out.kill[m] = i; ok(e.dead || e.down, m + ' 打不死'); ok(FOE_SPR[m], m + ' 沒有圖');
    }
    peace();

    // 9. 扒手：白天在城裡、身上有錢，一天最多一次
    at(11); go(50, 40); P.gold = 100; window.HS2_FORCE = { pick: true }; heishuiTick(); const g1 = P.gold; heishuiTick();
    out.pick = 100 - g1; ok(g1 < 100 && g1 >= 92 && P.gold === g1, '扒手不對 ' + out.pick);
    window.HS2_FORCE = {};

    // 10. 船屋借宿睡到天亮；說明頁、大地圖
    at(22); go(44, 33); P.gold = 50; P.fat = 60; const inn = npc('hs2_inn');
    ok(fzLodge(inn) && P.gold === 50 - lodgeCost(8) && hour() >= 5 && hour() <= 8, '船屋借宿不對 ' + hour());
    let big = ''; try { big = bigMapURL(); } catch (e) { fail.push('大地圖丟錯 ' + e.message); }
    ok(big && big.length > 1000, '大地圖畫不出來');
    const hp = helpPages(); ok(hp.some(x => x && x[0] === '黑水渡') && HELP_CAT['黑水渡'] === 2, '說明頁沒有黑水渡');

    // 11. 搭船回瘴澤、再搭回來
    peace(); at(7); go(6, 43); P.gold = 100;
    const fh = objHint(K(5, 45)); ok(fh && fh.act === '搭渡船' && !fh.off, '西渡的船撞上去不是搭渡船');
    ok(ferryGo('hw', 'zz') && mapId() === 'zhangze' && P.x === 61 && P.y === 75, '搭不回瘴澤');
    at(7); ok(ferryGo('zz', 'hw') && mapId() === 'heishui', '搭不回黑水');

    // 12. 買一條自己的船，存檔
    at(10); go(82, 33); P.gold = 200; heishuiTick(); out.buy = hs2Rent(1);
    ok(hs2Boat() && hs2Boat().own && P.gold === 120, '買船不對 ' + out.buy);
    window.FERRY_FORCE = null; peace(); save();
    return { fail, out };
  });
  await p.reload(); await p.waitForTimeout(500);
  const r2 = await p.evaluate(() => { closePanel(); const okk = loadState(localStorage.getItem(SAVE_KEY)); heishuiTick();
    return { okk, map: mapId(), at: [P.x, P.y], npcs: S.ents.filter(e => e.k === 'npc' && /^hs2_/.test(e.def)).length, own: S.hs2 && S.hs2.boat && S.hs2.boat.own, boat: OB[K(83, 33)] === O.HS2_SAMPAN, cold: S.hs2 && S.hs2.cold.hs }; });
  if (!(r2.okk && r2.map === 'heishui' && r2.at[0] === 82 && r2.at[1] === 33 && r2.npcs === 14 && r2.own && r2.boat && r2.cold)) r.fail.push('讀檔後不對 ' + JSON.stringify(r2));
  console.log(JSON.stringify(r.out));
  console.log('ERRS', JSON.stringify(errs.slice(0, 8)));
  const fail = r.fail.concat(errs);
  console.log(fail.length ? 'FAIL ' + JSON.stringify(fail, null, 1) : 'heishui ok');
  await b.close();
  process.exit(fail.length ? 1 : 0);
})();
