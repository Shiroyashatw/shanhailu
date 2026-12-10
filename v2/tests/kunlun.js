// V2-RD 崑崙丘：鎮西北郊西緣的山徑進出、最前線的人與店、紅霧分級（侵蝕、驅霧香、血霧逼退、最西走不進去）、
// 夜裡亡卒繞圈（不擋路不打、擋了才打）、撿遺物交名牌、衝營守住、玉階謎、四種敵人打得死、說明頁、存讀檔後還在崑崙丘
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
    const at = (hour, d) => { S.t = (d === undefined ? Math.floor(S.t / 1440) : d) * 1440 + hour * 60; SHL_TIME._force({ wx: 'clear' }); };
    const go = (x, y) => { P.x = x; P.y = y; P._path = null; };
    const rest = () => { P.fat = 0; P.sat = 100; P.thirst = 0; P.hp = maxHp(); };
    const peace = () => { for (const e of S.ents) if (e.k === 'mon') e.dead = 1; };
    rest(); at(10, 3); P.gold = 500;

    // 1. 鎮西北郊西緣的山徑：出口、路標、從北郊入口走得到；走十個時辰到崑崙丘，再走回來
    gotoMap('xibei', XB_ENTRY[0], XB_ENTRY[1]);
    const xe = exitAt(0, 20);
    ok(OB[K(0, 20)] === O.EXIT && xe && xe.to === 'kunlun' && xe.hours === 10, '北郊西緣沒有往崑崙丘的出口');
    ok(OB.includes(O.KL_STAFF) && OB.includes(O.KL_DEADTREE) && SIGNS[K(3, 18)], '山徑沒有木杖、枯樹或路標');
    ok(findPath(null, XB_ENTRY[0], XB_ENTRY[1], 1, 20, 60000), '從北郊入口走不到西緣出口');
    ok(MAPS.xibei.exits.some(e => e.to === 'zhenxi'), '北郊往鎮西城的出口不見了');
    const t0 = S.t; rest(); exitGo(xe);
    ok(mapId() === 'kunlun' && S.t - t0 >= 600 && P.x >= MW - 3, '走山徑沒到崑崙丘東緣 ' + [mapId(), S.t - t0, P.x, P.y]);
    out.region = [[78, 30], [78, 50], [36, 21], [58, 9], [40, 68], [102, 40], [48, 44]].map(([x, y]) => regionName(x, y));
    ok(out.region.join() === '崑崙丘・破曉最前線,崑崙丘・前線傷兵營,崑崙丘・崑崙丘口,崑崙丘・三危遠望,崑崙丘・崑崙遺址,崑崙丘・朝聖路・崑崙段,崑崙丘・亡卒霧原', '地名不對 ' + out.region);
    const npcs = KL_NPCS.filter(d => !S.ents.some(e => e.def === d.id && !e.dead)).map(d => d.id);
    ok(KL_NPCS.length >= 8 && KL_NPCS.length <= 14 && !npcs.length, '崑崙丘的人不齊 ' + npcs);
    ok(MAPS.kunlun.region === 'kunlun' && MAPS.kunlun.cold && MAPS.kunlun.spec.length >= 5 && MAPS.kunlun.spec.every(id => ITEMS[id]), '地圖的 region、cold、spec 不對');
    ok(findPath(null, KL_ENTRY[0], KL_ENTRY[1], 78, 32, 60000) && findPath(null, KL_ENTRY[0], KL_ENTRY[1], 39, 71, 60000) && findPath(null, KL_ENTRY[0], KL_ENTRY[1], 30, 21, 60000), '從東口走不到營裡、玉階或丘口裡面');
    rest(); exitGo(MAPS.kunlun.exits[0]);
    ok(mapId() === 'xibei' && P.x <= 2 && Math.abs(P.y - 20) <= 2, '從崑崙丘走回去沒到北郊西緣 ' + [mapId(), P.x, P.y]);
    rest(); exitGo(xe); peace();

    // 2. 店：軍需帳賣驅霧香、軍糧；面罩只賣弟兄；收霧晶、玉屑（外地店不收）；伙房賣軍糧、借宿
    at(10); go(79, 26); P.gold = 500;
    const qm = S.ents.find(e => e.def === 'kl_qm'), sh = S.shops.kl_quarter, ii = sh.findIndex(s => s.id === 'kl_incense'), mi = sh.findIndex(s => s.id === 'kl_mask');
    const g0 = P.gold, ip = buyPrice(qm, 'kl_incense'); ok(ii >= 0 && ip < 12 && buy(qm, ii, 1) === '' && countItem('kl_incense') === 1 && P.gold === g0 - ip, '軍需帳買不到驅霧香（產地價應該比牌價 12 便宜）');
    out.maskNo = buy(qm, mi, 1); ok(/弟兄/.test(out.maskNo) && !countItem('kl_mask'), '外人也買得到面罩');
    facRep('dawn', 12, '測試', true); ok(buy(qm, mi, 1) === '' && countItem('kl_mask') === 1, '聲望夠了還買不到面罩');
    ok(sellPrice(qm, { id: 'kl_mistgem', n: 1 }) > 0 && sellPrice(qm, { id: 'kl_jadebit', n: 1 }) > 0, '軍需帳不收霧晶或玉屑');
    ok(talkOpts(S.ents.find(e => e.def === 'kl_cook')).some(o => /宿|lodge/.test(o.act + o.label)), '伙房老兵沒有借宿');

    // 3. 紅霧：營裡沒有、霧原中等、越西越濃；最西一堵走不進去（reach 認得）；侵蝕累積、驅霧香、血霧逼退
    ok(klMistLv(78, 30) === 0 && klMistLv(78, 50) === 0 && klMistLv(48, 44) >= 1 && klMistLv(20, 40) >= 3, '紅霧分級不對 ' + [klMistLv(78, 30), klMistLv(48, 44), klMistLv(20, 40)]);
    ok(!passable(5, 40) && OB[K(5, 40)] === O.KL_MIST, '最西的血霧走得進去');
    let deep = null; for (let x = 12; x < 40 && !deep; x++) for (let y = 30; y < 50 && !deep; y++) if (klMistLv(x, y) === 4 && passable(x, y) && passable(x + 1, y) && !entAt(x + 1, y)) deep = [x, y];
    ok(deep, '找不到能站的血霧格');
    const corrAt = (x, y, mins, ward) => { P.corrupt = 0; klSt().cor = 0; klSt().ward = ward ? S.t + 9999 : 0; P.eq.head = null; window.KL_SHOVE = 1; go(x, y); for (let i = 0; i < mins; i++) { go(x, y); kunlunTick({}); } return P.corrupt; };
    out.cor = { deep: corrAt(deep[0], deep[1], 240), ward: corrAt(deep[0], deep[1], 240, 1), camp: corrAt(78, 32, 240) };
    ok(out.cor.deep >= 4 && out.cor.ward < out.cor.deep && out.cor.camp === 0, '紅霧侵蝕不對 ' + JSON.stringify(out.cor));
    window.KL_SHOVE = 0; go(deep[0], deep[1]); kunlunTick({}); ok(P.x === deep[0] + 1, '血霧裡沒被逼退');
    window.KL_SHOVE = undefined; P.corrupt = 0;
    const inc = P.inv.findIndex(i => i.id === 'kl_incense'); klSt().ward = 0; useItem(inc); ok(klSt().ward > S.t && !countItem('kl_incense'), '驅霧香點不著');
    ok(/紅霧/.test(stirTags()), '狀態列沒有紅霧');

    // 4. 夜裡亡卒繞圈：不擋路不打；擋了路就打
    peace(); at(22); go(78, 32); beastHour();
    const ms = klMarchers(); out.march = ms.length;
    ok(ms.length === KL.march || ms.length === KL.march + 2, '夜裡沒有亡卒隊伍 ' + ms.length);
    const m = ms[0], wp0 = m.wi; go(m.x + 6, m.y + 6);
    for (let i = 0; i < 6; i++) monTurn(m);
    ok(!m.aw, '沒擋路亡卒就打過來');
    const before = [m.x, m.y]; for (let i = 0; i < 4; i++) monTurn(m); ok(m.x !== before[0] || m.y !== before[1] || m.wi !== wp0, '亡卒不走');
    const w = KL_ROUTE[m.wi % KL_ROUTE.length], sx = Math.sign(w[0] - m.x), sy = sx ? 0 : Math.sign(w[1] - m.y);
    go(m.x + sx, m.y + sy); monTurn(m); ok(m.aw, '擋了亡卒的路牠沒反應');
    at(8); beastHour(); ok(!klMarchers().some(e => !e.aw), '天亮了沒惹到的亡卒還在');
    peace();

    // 5. 遺物：白天撿名牌，交給書記官換銀子、軍功、記進名冊
    at(10);
    let rk = KL_RELICS.find(k => OB[k] === O.KL_RELIC && (OVAR[k] || 0) <= 1);
    if (rk === undefined) { rk = KL_RELICS[0]; OB[rk] = O.KL_RELIC; OVAR[rk] = 0; }
    const rx = rk % MW, ry = (rk / MW) | 0; go(rx + (passable(rx + 1, ry) ? 1 : -1), ry);
    klRelicUse(rx, ry, rk);
    ok(countItem('kl_tag') === 1 && !OB[rk] && klSt().rel[rk] > S.t, '撿不到名牌 ' + [countItem('kl_tag'), OB[rk]]);
    go(71, 25); const clerk = S.ents.find(e => e.def === 'kl_clerk'), gg = P.gold, mr = klSt().merit;
    ok(talkOpts(clerk).some(o => o.act === 'kl_tags' && !o.dis), '書記官沒有「交名牌」');
    klTurnIn(clerk); ok(!countItem('kl_tag') && P.gold === gg + KL.tagPay && klSt().merit === mr + 1 && klSt().roll.length === 1, '交名牌沒拿到銀子、軍功或沒記進名冊');
    klSt().rel[rk] = S.t - 1; OB[rk] = 0; S.t = Math.ceil(S.t / 60) * 60; kunlunTick({}); ok(OB[rk] === O.KL_RELIC, '遺物過了三天沒冒回來');

    // 6. 衝營：19 點霧裡衝出來，打光算守住（三天九折）
    window.KL_RAID = true; at(19); go(70, 30); beastHour(); window.KL_RAID = undefined;
    const raid = S.ents.filter(e => e.klRaid && !e.dead); out.raid = raid.map(e => e.mon);
    ok(raid.length === 3 && raid.some(e => e.mon === 'kl_chimera'), '沒衝營 ' + out.raid);
    for (const e of raid) { e.hp = 0; e.dead = 1; }
    const mr2 = klSt().merit; kunlunTick({}); ok(klHeld() && klSt().merit === mr2 + 2, '打光了沒算守住');
    peace();

    // 7. 玉階謎：自東數第五階、卯時才開；別的時辰、別的階沒動靜
    at(10); const s5 = KL_STEPS[KL_STEP_OK], s3 = KL_STEPS[2];
    go(s5[0], s5[1] + 1); klStepUse(s5[0], s5[1]); ok(!countItem('kl_jade'), '不是卯時玉階也開了');
    at(5); klStepUse(s3[0], s3[1]); ok(!countItem('kl_jade'), '按第三階也開了');
    klStepUse(s5[0], s5[1]); ok(countItem('kl_jade') === 1 && klSt().jade, '卯時按第五階沒開');
    klStepUse(s5[0], s5[1]); ok(countItem('kl_jade') === 1, '玉拿得到兩次');

    // 8. 四種敵人：有圖、有窩、打得死（比南荒強）
    at(10); go(96, 40); P.hp = 9999;
    out.lv = {};
    for (const id of ['kl_dead', 'kl_tulou', 'kl_qinyuan', 'kl_chimera']) {
      const F = FOE[id]; out.lv[id] = F && F.lv;
      ok(F && F.lv >= 50 && FOE_SPR[id] && charSprite(foeLook(id)).width === 16, id + ' 沒有敵人資料或圖');
      const e = spawnFoe(id, P.x + 1, P.y); alertFoe(e, false);
      for (let i = 0; i < 400 && !e.dead; i++) { e.x = P.x + 1; e.y = P.y; P.hp = 9999; P.next = 0; playerAttack(e); if (!e.dead) e.hp = Math.min(e.hp, e.mhp - 1); }
      ok(e.dead || e.hp <= 0, id + ' 打不死 ' + e.hp);
    }
    ok(LAIRS.some(l => l.m === 'kl_tulou') && LAIRS.some(l => l.m === 'kl_qinyuan') && LAIRS.some(l => l.m === 'kl_chimera'), '窩不齊');
    for (const id of ['kl_jade', 'kl_jadebit', 'kl_feather', 'kl_mistgem', 'kl_ration', 'kl_incense', 'kl_mask', 'kl_tag', 'kl_letter']) ok(ITEMS[id] && ICON_FIX[id] && itemIcon16(id).width === 16, id + ' 沒有圖示');

    // 9. 說明頁、大地圖
    const hp = helpPages(); ok(hp.some(x => x && x[0] === '崑崙丘') && HELP_CAT['崑崙丘'] === 4, '說明頁沒有崑崙丘');
    let big = ''; try { big = bigMapURL(); } catch (e) { fail.push('大地圖丟錯 ' + e.message); } ok(big && big.length > 1000, '大地圖畫不出來');

    // 10. 存檔：人在營裡
    peace(); go(76, 32); klSt().merit = 7; save();
    return { fail, out };
  });
  await p.reload(); await p.waitForTimeout(500);
  const r2 = await p.evaluate(() => { closePanel(); const okk = loadState(localStorage.getItem(SAVE_KEY)); return { okk, map: mapId(), at: [P.x, P.y], region: regionName(P.x, P.y), npcs: S.ents.filter(e => e.k === 'npc').map(e => e.def), kl: S.kl && { merit: S.kl.merit, roll: S.kl.roll.length, jade: S.kl.jade } }; });
  if (!(r2.okk && r2.map === 'kunlun' && r2.at[0] === 76 && r2.at[1] === 32 && r2.region === '崑崙丘・破曉最前線' && r2.npcs.includes('kl_clerk') && r2.kl && r2.kl.merit === 7 && r2.kl.roll === 1 && r2.kl.jade)) r.fail.push('讀檔後不在崑崙丘或狀態沒存 ' + JSON.stringify(r2));
  console.log(JSON.stringify(r.out));
  const fail = r.fail.concat(errs);
  console.log(fail.length ? 'FAIL ' + JSON.stringify(fail, null, 1) : 'kunlun ok');
  await b.close();
  process.exit(fail.length ? 1 : 0);
})();
