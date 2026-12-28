// V2-SA 炎州：青丘南口出關 8 小時進得去、出得來；鎮上、村裡、祝壇的人在；店買得到（水、灰餅、守窟人分等）、客店借宿；
// 熱：白天黑石地上漲、靠熔岩漲得快、進屋退、喝水退、火浣布衣擋一半、中暑掉生命；落灰／灰雨的名字、灰雨不蒙口鼻會嗆；
// 赤銅：挖礦、冶錠、打壺；護送祝火：送到、半路滅、添炭、帶出圖就滅；守夜、卜骨、火卜；掛火（只有大祝）、藏火窟、傳〈祝火掌〉；
// 朱雀軍：守關三種（扣火藥兩家聲望一升一降）、清礦道、私銅賣守窟人兩家一升一降、營房門要朱雀令；勢力卡；畢方的地火；
// 四種敵人都在、打得到、打十回合生命還是數字；說明頁；存讀檔後還在炎州且狀態還在；走回青丘；沒有頁面錯誤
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
    const at = (hr, wx) => { S.t = Math.floor(S.t / 1440) * 1440 + hr * 60; SHL_TIME._force({ wx: wx || 'clear' }); };
    const peace = () => { for (const e of S.ents) if (e.k === 'mon') e.dead = 1; };
    const ent = (id) => S.ents.find(e => e.def === id && !e.dead);
    const near = (id) => { const e = ent(id); if (e.st === 's') { e.st = 'n'; e.awake = S.t + 60; } P.x = e.x; P.y = e.y + 1; if (!passable(P.x, P.y)) { P.x = e.x - 1; P.y = e.y; } return e; };
    const choose = (i) => { const c = window.__yzC; window.__yzC = null; c[2][i][1](); };
    const C0 = UI.choice; UI.choice = (t, x, opts) => { window.__yzC = [t, x, opts]; };
    P.fat = 0; P.sat = 100; P.gold = 2000; at(10); facS();

    // 1. 青丘南口：封路的牌子、石頭清掉了，出口在、走得到、往炎州 8 小時
    gotoMap('qingqiu', 56, 60); passTime(2, {});
    const qe = MAPS.qingqiu.exits.find(e => e.to === 'yanzhou');
    ok(MAPS.qingqiu.exits[0].to === 'zhenxi', '青丘第一個出口不是鎮西城了');
    ok(qe && qe.hours === 8 && OB[K(qe.x, qe.y)] === O.EXIT && ![K(55, 78), K(56, 78)].some(k => OB[k] === O.QK_SEALED || OB[k] === O.ROCK) && findPath(null, 56, 60, qe.x, qe.y - 1, 60000), '青丘沒有往炎州的出口或走不到 ' + JSON.stringify(qe));
    ok(MAPS.qingqiu.marks.some(m => m[0] === '往南：炎州') && !MAPS.qingqiu.marks.some(m => m[0] === '往南：路斷'), '青丘地圖上的字沒改');
    ok(/8 小時/.test(MAPS.yanzhou.desc) && /乾糧/.test(MAPS.yanzhou.desc), '出口提示沒寫時間或乾糧');
    const t0 = S.t; P.sat = 100; exitGo(qe);
    out.arrive = [mapId(), P.x, P.y, (S.t - t0) / 60];
    ok(mapId() === 'yanzhou' && P.x === 56 && P.y === 1 && S.t - t0 >= 8 * 60, '沒走到炎州 ' + out.arrive);

    // 2. 人、地點、地、特產
    at(10); passTime(2, {}); peace();
    const npcs = S.ents.filter(e => e.k === 'npc' && /^yzu_/.test(e.def)).map(e => e.def);
    out.npcs = npcs.length; ok(npcs.length >= 14, '炎州的人不夠 ' + npcs);
    out.region = [regionName(56, 8), regionName(60, 30), regionName(14, 50), regionName(40, 60), regionName(98, 30), regionName(30, yzuCy(30) - 3), regionName(40, 22)];
    ok(out.region.join() === '炎州・北口灰道,炎州・炎州鎮,炎州・赤銅礦場,炎州・基山村,炎州・火山祝壇,炎州・岩漿河,石屋客店', '地點名不對 ' + out.region);
    ok(GR.includes(G.YZU_ASH) && GR.includes(G.YZU_LAVAG) && GR.includes(G.YZU_ORE) && OB.includes(O.YZU_ETERNAL) && OB.includes(O.YZU_GATE) && OB.includes(O.YZU_BRIDGE) && OB.includes(O.QK_ZQFLAG), '地或物件不齊');
    ok(MAPS.yanzhou.region === 'nanshan' && MAPS.yanzhou.cold === -4 && MAPS.yanzhou.spec.length >= 7 && MAPS.yanzhou.spec.every(id => ITEMS[id]), '大區、寒意或特產沒記');
    for (const id of Object.keys(YZU_ITEMS).concat(['yzu_robe'])) { const c = itemIcon16(id); ok(c && c.width === 16, id + ' 沒有 16×16 圖示'); }
    ok(!passable(30, yzuCy(30)) && !passable(56, yzuCy(56)) && !findPath(null, 56, 60, 56, 78, 60000), '岩漿河走得過去');
    ok(findPath(null, 56, 2, 86, 30, 60000) && findPath(null, 56, 2, 14, 48, 60000) && findPath(null, 56, 2, 41, 60, 60000) && findPath(null, 56, 2, 100, 19, 60000), '地點之間走不通');
    const zq = farMult('yzu_ingot'), om = S.map; S.map = 'guandao'; const zq2 = farMult('yzu_ingot'); S.map = om;
    out.far = [zq, zq2]; ok(zq2 > zq, '赤銅錠出了南山沒有比較貴 ' + out.far);

    // 3. 天：落灰、灰雨（名字）；灰雨不蒙口鼻會嗆
    at(11, 'clear'); ok(SHL_TIME.weatherHere(S.t) === 'fog' && SHL_DATA.TIME_STR.weather.fog === '落灰', '平常不是落灰');
    at(11, 'rain'); ok(SHL_TIME.weatherHere(S.t) === 'heavyfog' && SHL_DATA.TIME_STR.weather.heavyfog === '灰雨', '下雨不是灰雨');
    P.x = 60; P.y = 44; P.eq.head = null; S.yzu.choke = -1; P.fat = 0; yanzhouTick({}); ok(P.fat > 0 && S.yzu.choke === day(), '灰雨沒蒙口鼻不嗆');
    P.fat = 0; addItem('mask', 1); P.eq.head = 'mask'; yanzhouTick({}); out.maskFat = P.fat; P.eq.head = null;

    // 4. 熱：白天黑石地上漲、靠熔岩快、屋裡退、喝水退、火浣布衣擋一半、中暑掉生命
    at(12, 'clear'); P.eq.chest = null; P.x = 56; P.y = 20; S.yzu.heat = 0; const rFlag = yzuHeatRate();
    P.x = 30; P.y = yzuCy(30) - 3; const rLava = yzuHeatRate();
    P.x = 39; P.y = 22; const rIn = yzuHeatRate();
    at(23); P.x = 56; P.y = 20; const rNight = yzuHeatRate();
    out.heat = [rFlag, rLava, rIn, rNight];
    ok(rFlag > 0 && rLava > rFlag && rIn < 0 && rNight < 0, '熱的漲退不對 ' + out.heat);
    at(12); P.x = 30; P.y = yzuCy(30) - 3; addItem('yzu_robe', 1); P.eq.chest = 'yzu_robe'; const rRobe = yzuHeatRate(); P.eq.chest = null; ok(Math.abs(rRobe - rLava / 2) < .01, '火浣布衣沒擋一半 ' + rRobe);
    S.yzu.heat = 0; S.yzu.st = 3; for (let i = 0; i < 20; i++) yanzhouTick({}); out.heatUp = Math.round(S.yzu.heat); ok(S.yzu.heat > 5, '站在熔岩邊熱不漲');
    S.yzu.heat = 85; P.hp = maxHp(); const hp0 = P.hp; for (let i = 0; i < 10; i++) yanzhouTick({}); ok(P.hp < hp0 && typeof P.hp === 'number' && !isNaN(P.hp), '中暑不掉生命 ' + [hp0, P.hp]);
    S.yzu.heat = 60; addItem('yzu_water', 1); useItem(P.inv.findIndex(i => i.id === 'yzu_water')); ok(S.yzu.heat <= 30, '喝水沒退熱 ' + S.yzu.heat);
    S.yzu.heat = 0; P.hp = maxHp();

    // 5. 店：水鋪、灰餅攤、客店借宿；守窟人分等；赤銅坊冶銅、打壺
    at(11);
    { const w = near('yzu_waterman'); passTime(2, {}); const i = S.shops.yzu_water.findIndex(s => s.id === 'yzu_water'); const c0 = countItem('yzu_water'), g0 = P.gold, pr = buyPrice(w, 'yzu_water');
      ok(i >= 0 && buy(w, i, 1) === '' && countItem('yzu_water') === c0 + 1 && P.gold === g0 - pr, '水買不到'); }
    { const c = near('yzu_cakewife'); const i = S.shops.yzu_cake.findIndex(s => s.id === 'yzu_cake'); ok(i >= 0 && buy(c, i, 2) === '' && countItem('yzu_cake') >= 2, '灰餅買不到'); }
    { const k = near('yzu_kuzhu'); S.rep.yanzhu = 0; S.yzu.joined = 0;
      const li = S.shops.yzu_cave.findIndex(s => s.id === 'yzu_lamp'), ci = S.shops.yzu_cave.findIndex(s => s.id === 'yzu_cloth'), si = S.shops.yzu_cave.findIndex(s => s.id === 'yzu_sulfur');
      ok(/聲望 5/.test(buy(k, li, 1)) && /掛了火/.test(buy(k, ci, 1)) && buy(k, si, 1) === '' && countItem('yzu_sulfur') >= 1, '守窟人沒分等'); }
    { const f = near('yzu_jiaomei'); addItem('yzu_ore', 2); addItem('yzu_coal', 1); const g0 = countItem('yzu_ingot');
      ok(talkOpts(f, 0).some(o => o.act === 'yzu_smelt' && !o.dis), '冶銅的按鈕沒亮');
      yzuSmelt(); ok(countItem('yzu_ingot') === g0 + 1 && countItem('yzu_ore') === 0, '冶不出赤銅錠');
      addItem('yzu_ingot', 1); yzuPot(); ok(countItem('yzu_pot') === 1, '打不出赤銅壺'); }
    { const inn = near('yzu_inn'); const g0 = P.gold; at(21); S.yzu.heat = 50; fzLodge(inn); out.lodge = [g0 - P.gold, hour(), Math.round(S.yzu.heat)]; ok(g0 - P.gold === lodgeCost(YZU.lodge) && hour() >= 5 && hour() <= 9, '客店借宿不對 ' + out.lodge); }

    // 6. 採集：赤銅礦（礦場）、卜骨
    at(11); peace();
    { const k = OB.findIndex(o => o === O.GN_YZU_ORE); ok(k >= 0 && GN[O.GN_YZU_ORE].item === 'yzu_ore', '礦場沒有赤銅礦'); out.oreNodes = OB.filter(o => o === O.GN_YZU_ORE).length; }

    // 7. 護送祝火：送到祝火台、送基山村半路滅、帶出圖滅
    at(9); S.rep.yanzhu = 0; S.yzu.escD = -1; S.yzu.esc = null;
    { const s = near('yzu_sihuo'); ok(talkOpts(s, 0).some(o => o.act === 'yzu_esc' && o.dis && /差事牌/.test(o.extra)), '司火的護送沒改到差事牌');   // 第 39 批 9K：護送祝火改掛到大殿前的差事牌（舊的做法還留著給做到一半的）
      yzuEscStart('tai'); ok(S.yzu.esc && countItem('yzu_ember') === 1, '沒拿到火種');
      ok(talkOpts(s, 0).some(o => o.act === 'yzu_esc' && o.dis), '火種在手上還能再領');
      P.x = 64; P.y = 52; at(9, 'rain'); for (let i = 0; i < 5; i++) yanzhouTick({}); const f1 = S.yzu.esc.f; ok(f1 < 100, '灰雨裡火沒變小');
      addItem('yzu_coal', 1); useItem(P.inv.findIndex(i => i.id === 'yzu_coal')); ok(S.yzu.esc.f > f1, '添炭火沒變大');
      P.x = 51; P.y = 34; const f2 = S.yzu.esc.f; yanzhouTick({}); ok(S.yzu.esc.f === f2, '棚子下火還在變小');
      const g0 = P.gold, r0 = repOf('yanzhu'); P.x = 68; P.y = 37; ODEF[O.YZU_ALTAR].use(68, 35);
      ok(!S.yzu.esc && P.gold > g0 && repOf('yanzhu') >= r0 + 3 && countItem('yzu_ember') === 0 && S.yzu.last === 'esc_ok', '送到祝火台沒算 ' + [P.gold - g0, repOf('yanzhu') - r0]); }
    S.t += 1440; at(9, 'rain');
    { yzuEscStart('cun'); P.x = 68; P.y = 50; for (let i = 0; i < 40 && S.yzu.esc; i++) yanzhouTick({}); ok(!S.yzu.esc && S.yzu.last === 'esc_fail' && countItem('yzu_ember') === 0, '灰雨裡一直走火沒滅'); }

    // 8. 守夜、卜骨、火卜
    S.t += 1440; at(21, 'clear');
    { near('yzu_sihuo'); const g0 = P.gold, r0 = repOf('yanzhu'); addItem('yzu_coal', 1); yzuWatch(); ok(window.__yzC, '守夜沒有半夜的選擇'); choose(0);
      ok(P.gold === g0 + YZU.watchPay && repOf('yanzhu') >= r0 + 1 && S.yzu.last === 'watch_coal' && hour() >= 5 && hour() < 8, '守夜添炭不對 ' + [P.gold - g0, hour()]);
      ok(/今晚|入夜/.test(yzuWatchWhy()), '守過還能再守'); }
    at(11);
    { const bz = near('yzu_buzhu'); addItem('yzu_bone', 3); const r0 = repOf('yanzhu'); ok(/好骨/.test(yzuBoneGive()) && repOf('yanzhu') >= r0 + 2 && countItem('yzu_bone') === 0, '卜骨不對');
      const line = yzuBu(); ok(/明天(落灰|灰雨)，後天(落灰|灰雨)/.test(line), '火卜沒說天 ' + line); ok(/一天只卜一回/.test(yzuBu()), '火卜一天能卜兩次'); }

    // 9. 掛火（只有大祝）、藏火窟、傳〈祝火掌〉
    { S.rep.yanzhu = 4; S.yzu.joined = 0; const dz = near('yzu_dazhu');
      ok(talkOpts(dz, 0).some(o => o.act === 'yzu_join' && o.dis), '聲望不夠也能掛火');
      ok(!talkOpts(ent('yzu_sihuo'), 0).some(o => o.act === 'yzu_join'), '司火也能掛火');
      ODEF[O.YZU_CAVE].use(100, 17); ok(!S.yzu.gift, '沒掛火也進得了藏火窟');
      S.rep.yanzhu = 12; P.inv = P.inv.filter(i => i.id !== 'yzu_ingot'); ok(/赤銅/.test(yzuJoin()) && !S.yzu.joined, '沒帶赤銅也掛得了火');
      addItem('yzu_ingot', 1); ok(/認得你/.test(yzuJoin()) && S.yzu.joined && countItem('yzu_ingot') === 0, '掛不了火');
      const l0 = countItem('yzu_lamp'); ODEF[O.YZU_CAVE].use(100, 17); ok(S.yzu.gift && countItem('yzu_lamp') === l0 + 1, '藏火窟沒給見面禮');
      const k = near('yzu_kuzhu'); const ci = S.shops.yzu_cave.findIndex(s => s.id === 'yzu_cloth'); ok(buy(k, ci, 1) === '' && countItem('yzu_cloth') >= 1, '掛了火還買不到火浣布');
      addItem('yzu_coal', 1); useItem(P.inv.findIndex(i => i.id === 'yzu_lamp')); ok(P.lights && P.lights.yzu && P.lights.yzu.until > S.t, '祝火燈點不亮');
      near('yzu_dazhu'); P.prof.quan = P.prof.quan || { lv: 0, xp: 0 }; P.prof.quan.lv = 20; S.rep.yanzhu = 12; delete (P.skAsk || {}).yzu_dazhu;
      ok(/聲望 20/.test(wcTeach(dz, 'yzu_zhuhuo')), '聲望不夠也傳祝火掌');
      S.rep.yanzhu = 22; ok(wcTeach(dz, 'yzu_zhuhuo') === '' && hasSkill('yzu_zhuhuo'), '學不到祝火掌'); }
    ok(facCardHTML('yanzhu').length > 100 && facCardHTML('zhuque').length > 100 && FAC_PERK.yanzhu.some(p => p[2] === '掛火') && FAC_PERK.zhuque.some(p => p[2] === '朱雀令') && /護送祝火/.test(facCardHTML('yanzhu')), '勢力卡沒有好處');

    // 10. 朱雀軍：守關三種、清礦道、私銅、營房門
    S.t += 1440; at(9, 'clear');
    { const cap = near('yzu_cap'); ok(talkOpts(cap, 0).some(o => o.act === 'yzu_gate' && !o.dis), '校尉沒有守關的按鈕');
      window.YZU_FORCE = { gate: 'powder' }; const z0 = repOf('zhuque'), y0 = repOf('yanzhu'); yzuGate(); ok(window.__yzC && /火藥|硫磺/.test(window.__yzC[1]), '守關沒遇上祝部挑夫'); choose(0);
      out.gate = [repOf('zhuque') - z0, repOf('yanzhu') - y0]; ok(repOf('zhuque') > z0 && repOf('yanzhu') < y0, '扣火藥兩家聲望沒一升一降 ' + out.gate);
      ok(/守過一班/.test(yzuGateWhy()), '一天能守兩班');
      S.t += 1440; at(9); window.YZU_FORCE = { gate: 'copper', bribeSeen: 1 }; const z1 = repOf('zhuque'); yzuGate(); choose(1); ok(repOf('zhuque') < z1, '收錢放私銅被看見朱雀不扣');
      S.t += 1440; at(9); window.YZU_FORCE = { gate: 'merchant' }; const z2 = repOf('zhuque'); yzuGate(); choose(0); ok(repOf('zhuque') > z2, '守關放行商沒加聲望'); delete window.YZU_FORCE;
      at(11); ok(/二十兩/.test(yzuRat()) && S.yzu.rat.st === 1, '清礦道沒接到'); }
    { peace(); const rt = spawnFoe('yzu_rat', 12, 47) || S.ents.find(e => e.mon === 'yzu_rat' && !e.dead);
      const kh = KILL_HOOKS.find(fn => /yzu_rat/.test(String(fn))); for (let i = 0; i < 3; i++) kh(Object.assign({}, rt, { k: 'mon', mon: 'yzu_rat' }));
      ok(S.yzu.rat.st === 2, '打了三隻火鼠沒記'); const cap = near('yzu_cap'); const z0 = repOf('zhuque'), g0 = P.gold; yzuRat(); ok(repOf('zhuque') > z0 && P.gold === g0 + YZU.ratPay, '清礦道沒賞'); }
    { const k = near('yzu_kuzhu'); addItem('yzu_ingot', 1); const z0 = repOf('zhuque'), y0 = repOf('yanzhu'); sell(k, P.inv.findIndex(i => i.id === 'yzu_ingot'), 1);
      out.sm = [repOf('zhuque') - z0, repOf('yanzhu') - y0]; ok(repOf('zhuque') < z0 && repOf('yanzhu') > y0, '私銅賣守窟人兩家沒一升一降 ' + out.sm); }
    { const dk = Object.keys(DOORS).find(k => BLD[DOORS[k].b] && BLD[DOORS[k].b].id === 'yzu_camp'); S.rep.zhuque = 2; const l1 = lockFor(+dk); S.rep.zhuque = 9; const l2 = lockFor(+dk); out.camp = [l1, l2]; ok(l1 && !l2, '營房的門沒看朱雀令 ' + out.camp); }
    { S.rep.zhuque = 0; ok(/朱雀軍聲望 3/.test(canTrade(near('yzu_cap'))), '軍需誰都能買'); S.rep.zhuque = 9; ok(canTrade(near('yzu_cap')) === '', '朱雀令買不了軍需'); }

    // 11. 基山村清井
    at(11); { const el = near('yzu_elder'); const g0 = P.gold; S.yzu.well = -99; yzuWell(); ok(P.gold === g0 + YZU.wellPay && S.yzu.well === day(), '清井不對'); }

    // 12. 四種敵人：都在、打得到；畢方的地火；打十回合生命還是數字
    at(23); S.ents = S.ents.filter(e => !(e.k === 'mon' && e.dead)); lairFill(false);
    out.mons = {}; for (const m of ['yzu_rat', 'yzu_ash', 'yzu_bifang', 'yzu_gudiao']) out.mons[m] = S.ents.filter(e => e.mon === m && !e.dead).length;
    ok(Object.values(out.mons).every(n => n >= 1), '敵人不齊 ' + JSON.stringify(out.mons));
    { const bf = S.ents.find(q => q.mon === 'yzu_bifang' && !q.dead); bf.aw = 1; const n0 = Object.keys(S.yzu.fl).length; for (let i = 0; i < 12; i++) yzuFlames(); out.fl = Object.keys(S.yzu.fl).length - n0;
      ok(out.fl >= 1 && OB.includes(O.YZU_FLAME), '畢方沒留地火');
      const k = +Object.keys(S.yzu.fl)[0]; P.x = k % MW; P.y = (k / MW) | 0; P.hp = maxHp(); const h0 = P.hp; yzuFlames(); ok(P.hp < h0, '踩地火不燙');
      bf.aw = 0; S.t += 60; yzuFlames(); ok(!OB.includes(O.YZU_FLAME), '地火不會熄'); }
    for (const m of ['yzu_rat', 'yzu_ash', 'yzu_bifang', 'yzu_gudiao']) {
      const e = S.ents.find(q => q.mon === m && !q.dead); if (!e) { fail.push(m + ' 不在'); continue; } P.x = e.x - 1; P.y = e.y; if (!passable(P.x, P.y)) { P.x = e.x; P.y = e.y - 1; }
      const h0 = e.hp; for (let i = 0; i < 30 && e.hp === h0 && !e.dead; i++) { P.hp = maxHp(); playerAttack(e); endTurn(); }
      ok(e.hp < h0 || e.dead, m + ' 打不到'); ok(FOE_SPR[m] && charSprite(FOE_SPR[m]).width >= 16, m + ' 沒有圖');
      if (!e.dead) { for (let i = 0; i < 10 && !e.dead; i++) { P.hp = maxHp(); endTurn(); } ok(typeof P.hp === 'number' && !isNaN(P.hp), m + ' 打完生命不是數字'); }
    }
    peace(); P.hp = maxHp();

    // 13. 說明頁、大地圖
    const hp = helpPages(); ok(hp.some(x => x && x[0] === '炎州') && HELP_CAT['炎州'] && HELP_LEAD['炎州'], '說明頁沒有炎州');
    let big = ''; try { big = bigMapURL(); } catch (e) { fail.push('大地圖丟錯 ' + e.message); } ok(big.length > 1000, '大地圖畫不出來');

    // 14. 帶著火種出圖會滅（不真的走：在這裡檢查 gotoMap 的包裝）——放在存檔之後；先存：人在基山村
    UI.choice = C0; at(10);
    // 前面真的打過畢方、蠱雕，偶爾被打倒：S.over 留著的話之後哪裡都去不了
    P.hp = maxHp(); S.over = null;
    P.x = 41; P.y = 60; S.yzu.heat = 33; save();
    return { fail, out };
  });
  await p.reload(); await p.waitForTimeout(500);
  const r2 = await p.evaluate(() => { closePanel(); const okk = loadState(localStorage.getItem(SAVE_KEY)); return { okk, map: mapId(), at: [P.x, P.y], region: regionName(P.x, P.y), npcs: S.ents.filter(e => e.k === 'npc').length, heat: S.yzu && Math.round(S.yzu.heat), joined: S.yzu && S.yzu.joined }; });
  if (!(r2.okk && r2.map === 'yanzhou' && r2.at[0] === 41 && r2.region === '炎州・基山村' && r2.npcs >= 14 && r2.heat === 33 && r2.joined === 1)) r.fail.push('讀檔後不在炎州或狀態不在 ' + JSON.stringify(r2));
  // 前面打過架又一直沒吃，8 小時的路會餓昏在半路：先吃飽、治好（第 50 批 B6 調高傷害後才開始會）
  // 帶著火種走回青丘：火滅；到青丘南口
  const r3 = await p.evaluate(() => { P.sat = 100; P.fat = 0; P.hp = maxHp(); if (P.sick) { P.sick.cur = {}; P.sick.wound = null; } S.yzu.escD = -1; yzuEscStart('tai'); const e = MAPS.yanzhou.exits[0]; exitGo(e); return [mapId(), P.x, P.y, !!S.yzu.esc, countItem('yzu_ember')]; });
  if (!(r3[0] === 'qingqiu' && r3[1] === 56 && r3[2] === 78 && !r3[3] && r3[4] === 0)) r.fail.push('回不了青丘或火種沒滅 ' + r3);
  console.log(JSON.stringify(r.out));
  console.log('ERRS', JSON.stringify(errs.slice(0, 8)));
  const fail = r.fail.concat(errs);
  console.log(fail.length ? 'FAIL ' + JSON.stringify(fail, null, 1) : 'yanzhou ok');
  await b.close();
  process.exit(fail.length ? 1 : 0);
})();
