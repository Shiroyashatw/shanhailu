// 第 34 批 TG 三處據點：百獸窟（合獸門）、霧宮（飲霧宗）、黑水盟總壇內部。
// 每一處：外面的門走得到、照規矩進門（霧宮要霧引、總壇看黑水聲望與身分）、有名有姓的人、店（熟客才賣的貨、賣東西的後果）、
// 活（帶東西、下東西、走水）、手藝、入門、招牌（合一頭獸跟著你打、坐霧、走水與總賬與見渡主）、動手全巢翻臉、
// 百獸窟與霧宮首領倒下就端掉、總壇不能端但黑水渡從此追殺你、存讀檔後還在、沒有頁面錯誤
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
    const at = (hour) => { S.t = Math.floor(S.t / 1440) * 1440 + hour * 60; SHL_TIME._force({ wx: 'clear' }); P.sat = 100; P.fat = 0; P.hp = maxHp(); };
    const ent = (id) => S.ents.find(e => e.def === id && !e.dead);
    const named = (id) => S.ents.filter(e => e.k === 'npc' && DEF[e.def] && DEF[e.def].sfl === id && !DEF[e.def].mute && !DEF[e.def].hostage).length;
    const idx = (id) => P.inv.findIndex(it => it.id === id);
    const near = (e) => { P.x = e.x; P.y = e.y + 1; if (!passable(P.x, P.y) || entAt(P.x, P.y)) P.y = e.y - 1; if (!passable(P.x, P.y) || entAt(P.x, P.y)) { P.x = e.x + 1; P.y = e.y; } if (!passable(P.x, P.y) || entAt(P.x, P.y)) P.x = e.x - 1; };
    const fight = (e) => { for (let i = 0; i < 400 && !e.dead && e.hp > 0; i++) { P.hp = maxHp(); near(e); attack(P, e); } return !!(e.dead || e.hp <= 0); };
    const hits = (e) => { P.hp = maxHp(); near(e); const hp0 = P.hp; for (let i = 0; i < 12 && P.hp === hp0; i++) foeAct(e); const r = { d: hp0 - P.hp, nan: typeof P.hp !== 'number' || isNaN(P.hp), over: !!S.over }; P.hp = maxHp(); return r; };
    const tick = () => { for (const f of SFL_TICKS) f({}); };
    P.fat = 0; P.sat = 100; P.gold = 5000; P.karma = 0; at(12);
    try {

    // ===== 1. 外面：三個門口都在、走得到；圖示、說明頁 =====
    gotoMap('kunlun', ...KL_ENTRY);
    ok(OB[K(BS3_OUT[0] - 1, BS3_OUT[1] + 1)] === O.BS3_MOUTH, '崑崙丘南麓沒有百獸窟洞口');
    ok(OB[K(WG3_GX - 1, WG3_GY)] === O.WG3_GATE, '崑崙丘西邊沒有霧宮的門');
    ok(findPath(null, KL_ENTRY[0], KL_ENTRY[1], BS3_OUT[0], BS3_OUT[1], 60000), '崑崙丘入口走不到百獸窟洞口');
    ok(findPath(null, KL_ENTRY[0], KL_ENTRY[1], WG3_OUT[0], WG3_OUT[1], 60000), '崑崙丘入口走不到霧宮門口');
    gotoMap('heishui', ...HS2_ENTRY);
    ok(OB[K(87, 19)] === O.HS2_GATE && /敲門/.test(ODEF[O.HS2_GATE].hint().act), '黑水渡總壇大門的提示不對');
    ok(findPath(null, HS2_ENTRY[0], HS2_ENTRY[1], HST_OUT[0], HST_OUT[1], 60000), '黑水渡入口走不到總壇門口');
    for (const id of ['bs3_whistle', 'bs3_pill', 'bs3_lure', 'bs3_scale', 'wg3_wine', 'wg3_lead', 'wg3_veil', 'wg3_ash', 'wg3_dan', 'hst_crate', 'hst_pass', 'hst_bag', 'hst_tea', 'hst_token']) ok(ITEMS[id] && ICON_FIX[id] && itemIcon16(id), id + ' 沒有圖示');
    for (const n of ['百獸窟', '霧宮', '黑水盟總壇']) ok(helpPages().some(x => x && x[0] === n) && (HELP_GROUP[5].includes(n) || HELP_GROUP[6].includes(n)), '說明頁沒有' + n);
    ok(FAC.heshou && FAC.yinwu, '合獸門、飲霧宗沒有勢力卡');
    let big = ''; try { big = bigMapURL(); } catch (e) { fail.push('大地圖丟錯 ' + e.message); } ok(big.length > 1000, '大地圖畫不出來');

    // ===== 2. 百獸窟 =====
    gotoMap('kunlun', ...BS3_OUT); sflEnter('baishou'); ok(mapId() === 'baishou', '進不了百獸窟');
    out.bsNamed = named('baishou'); ok(out.bsNamed >= 4 && out.bsNamed <= 6, '百獸窟有名字的人數不對 ' + out.bsNamed);
    ok(OB[K(27, 13)] === O.BS3_INNER, '鐵柵門沒關');
    const tam = ent('bs3_tamer'), buyer = ent('bs3_buyer');
    ok(/熟客/.test(buy(tam, S.shops.bs3_sell.findIndex(s => s.id === 'bs3_pill'), 1)), '生人也買得到鎮獸丸');
    ok(buy(tam, S.shops.bs3_sell.findIndex(s => s.id === 'bs3_whistle'), 1) === '' && countItem('bs3_whistle') === 1, '買不到獸哨');
    addItem('beast_hide', 1); out.bsHide = sellPrice(buyer, P.inv[idx('beast_hide')]); ok(out.bsHide > ITEMS.beast_hide.v, '收料房收異獸皮沒比原價好 ' + out.bsHide);
    const sl0 = gd('shanlie').rep; addItem('live_wolf', 1); let g0 = P.gold;
    ok(sell(buyer, idx('live_wolf'), 1) === '' && P.gold > g0 && gd('shanlie').rep === r2(sl0 - 1), '活狼賣給合獸門，山獵盟沒記一筆');
    sflAct(buyer, 'baishou', 'sflj_catch'); addItem('live_wolf', 2); g0 = P.gold; sflAct(buyer, 'baishou', 'sflj_catch');
    ok(P.gold === g0 + 50 && !sflSt('baishou').job, '抓活狼交差不對');
    facRep('heshou', 5, 't', 1); ok(sflTier('baishou') === 1, '合獸門聲望 5 不算熟客');
    ODEF[O.BS3_INNER].use(); ok(OB[K(27, 13)] === 0, '熟客過不了鐵柵門');
    // 招牌：合一頭獸（翼狼）——跟著你、咬了見血、會自己打
    const lord = ent('bs3_lord'); ok(talkOpts(lord, 0).some(o => o.act === 'bs3_merge' && !o.dis), '門主沒有合獸的選項');
    addItem('live_wolf', 1); addItem('sinew', 3); g0 = P.gold; P.x = 28; P.y = 15;
    out.merge = bs3Merge('wolf'); const pet = bs3Pet();
    ok(pet && pet.follow && pet.bs3 === 'wolf' && sflSt('baishou').pet === 'wolf' && P.gold === g0 - BS3.merge, '合不出翼狼或沒跟著 ' + out.merge);
    ok(/已經有一頭/.test(bs3Merge('boar')), '身邊有一頭還能再合');
    const dummy = spawnFoe('bs3_maw', pet.x + 1, pet.y); placeNear(dummy, pet.x + 1, pet.y); dummy.aw = 1;
    let bit = 0; for (let i = 0; i < 30 && !bit; i++) { dummy.hp = dummy.mhp; dummy.bleed = 0; followTurn(pet); if (dummy.bleed === 3) bit = 1; }
    ok(bit, '翼狼不會自己咬敵人、或咬了沒見血');
    dummy.dead = 1; dummy.hp = 0;
    // 入門 → 學配鎮獸丸 → 做 → 餵
    sflAct(lord, 'baishou', 'bs3_join'); ok(sflSt('baishou').join === 1 && sflTier('baishou') === 2, '入不了合獸門');
    sflAct(tam, 'baishou', 'bs3_teach'); addItem('beast_blood', 2); addItem(SFL_RX.bs3_pill.need[1][0], 1); sflMake('bs3_pill');
    ok(countItem('bs3_pill') >= 2, '配不出鎮獸丸');
    pet.hp = 5; bs3Feed(pet); ok(pet.hp === pet.mhp, '鎮獸丸餵了傷沒好');
    // 下獸引子：熟客的髒活，破曉聲望跌
    const keep = ent('bs3_keeper'); sflAct(keep, 'baishou', 'sflj_lure'); ok(countItem('bs3_lure') === 1, '接下獸引子沒拿到東西');
    facRep('dawn', 10, 't', 1); const dw0 = repOf('dawn');
    sflLeave('baishou'); const LJ = SFL.baishou.jobs.lure; P.x = LJ.at[1]; P.y = LJ.at[2] + 1; if (!passable(P.x, P.y)) P.y = LJ.at[2] - 1; tick();
    ok(sflSt('baishou').job && sflSt('baishou').job.ok, '走到營西門外沒放下獸引子');
    gotoMap('kunlun', ...BS3_OUT); sflEnter('baishou'); g0 = P.gold; sflAct(ent('bs3_keeper'), 'baishou', 'sflj_lure'); ok(P.gold === g0 + 60 && repOf('dawn') === dw0 - 3, '下獸引子交差不對');
    // 善的路：撬開洞外的欄門放走獸 → 合獸門翻臉、山獵盟與破曉記好
    sflLeave('baishou'); const sl1 = gd('shanlie').rep, dw1 = repOf('dawn'); bs3FreePens();
    ok(sflSt('baishou').war === 1 && sflSt('baishou').freed && gd('shanlie').rep === r2(sl1 + 2) && repOf('dawn') === dw1 + 1, '放走欄裡的獸，後果不對');
    // 翻臉後闖進去：敵人打得到你、首領倒下就端掉
    sflEnter('baishou'); ok(named('baishou') === 0, '翻臉後百獸窟還有人能談');
    const bsFoes = S.ents.filter(e => e.k === 'mon' && e.sflOf === 'baishou' && !e.dead); out.bsFoes = bsFoes.length; ok(bsFoes.length >= 8, '翻臉後敵人太少 ' + bsFoes.length);
    for (const f of ['bs3_hound', 'bs3_maw', 'bs3_tamer']) { const e = bsFoes.find(x => x.mon === f); ok(e, '翻臉後沒有' + f); if (e) { const h = hits(e); out['hit_' + f] = h.d; ok(!h.nan && !h.over && h.d > 0, f + ' 打不到你'); } }
    const bsBoss = S.ents.find(e => e.sflBoss === 'baishou' && !e.dead); ok(bsBoss && bsBoss.mon === 'bs3_lord', '門主沒變成首領');
    ok(S.ents.some(e => e.mon === 'bs3_qianjun' && !e.dead), '千鈞沒放出來');
    const dw2 = repOf('dawn'); ok(fight(bsBoss) && sflSt('baishou').razed === 1 && repOf('dawn') === dw2 + 4, '鱗山君倒下百獸窟沒端掉');
    ok(bs3Pet(), '端掉百獸窟後翼狼不見了');

    // ===== 3. 霧宮 =====
    gotoMap('kunlun', WG3_OUT[0] + 2, WG3_OUT[1]); tick();
    ok(S.ents.filter(e => /^wg3_k/.test(e.def) && !e.dead).length === 4, '霧客營沒有四個霧客');
    const x0 = P.x; P.x = WG3_OUT[0]; ODEF[O.WG3_GATE].use(); ok(mapId() === 'kunlun' && P.x > WG3_OUT[0], '沒有霧引也沒被霧推回來');
    ok(SFL.wugong.rule.shut(0) !== '', '沒有霧引也進得了霧宮');
    addItem('kl_mistgem', 4); const k0 = ent('wg3_k0'); ok(talkOpts(k0, 0).some(o => o.act === 'wg3_lead' && !o.dis), '引路的霧客沒有霧引');
    UI.interact(k0); HEAD.on.wg3_lead.call(HEAD); headClose(); ok(countItem('wg3_lead') === 1 && countItem('kl_mistgem') === 3, '霧晶換不到霧引');
    ok(wg3Pass(), '帶著霧引血霧還會逼退你');
    ok(SFL.wugong.rule.shut(0) === '', '帶著霧引還進不了');
    SFL.wugong.rule.pay(0); sflEnter('wugong'); ok(mapId() === 'wugong' && countItem('wg3_lead') === 0, '進霧宮沒交出霧引');
    out.wgNamed = named('wugong'); ok(out.wgNamed >= 4 && out.wgNamed <= 6, '霧宮有名字的人數不對 ' + out.wgNamed);
    ok(OB[K(28, 7)] === O.WG3_INNER, '紗門沒關');
    // 看得近：4–6 格
    P.x = 28; P.y = 15; VIS_KEY = ''; dunSee(); ok(!VIS[K(36, 15)] && VIS[K(30, 15)], '霧宮裡看得太遠或太近');
    // 宮裡侵蝕慢慢累積
    P.corrupt = 0; for (let i = 0; i < 100; i++) tick(); out.wgCor = P.corrupt; ok(P.corrupt >= 1, '待在霧宮侵蝕沒累積');
    // 店
    const brew = ent('wg3_brew'), gem = ent('wg3_gem');
    ok(/熟客/.test(buy(brew, S.shops.wg3_sell.findIndex(s => s.id === 'wg3_wine'), 1)), '生人也買得到霧釀');
    ok(buy(brew, S.shops.wg3_sell.findIndex(s => s.id === 'wg3_dan'), 1) === '' && countItem('wg3_dan') === 1, '買不到霧丹');
    out.wgGem = sellPrice(gem, P.inv[idx('kl_mistgem')]); g0 = P.gold; ok(sell(gem, idx('kl_mistgem'), 1) === '' && P.gold - g0 >= 22, '收晶的收霧晶太便宜 ' + out.wgGem);
    sflAct(gem, 'wugong', 'sflj_blood'); addItem('beast_blood', 3); g0 = P.gold; sflAct(gem, 'wugong', 'sflj_blood'); ok(P.gold === g0 + 22, '採血交差不對');
    facRep('yinwu', 5, 't', 1); ok(sflTier('wugong') === 1, '飲霧宗聲望 5 不算熟客');
    ODEF[O.WG3_INNER].use(); ok(OB[K(28, 7)] === 0, '熟客過不了紗門');
    ok(buy(brew, S.shops.wg3_sell.findIndex(s => s.id === 'wg3_wine'), 1) === '' && countItem('wg3_wine') === 1, '熟客買不到霧釀');
    // 霧釀：喝了紅霧不侵蝕，可侵蝕先 +1
    let c0 = P.corrupt; useItem(idx('wg3_wine')); ok(S.wg3.wine > S.t && P.corrupt === c0 + 1, '霧釀喝了沒記侵蝕或沒生效');
    ok(klMistMul() === 0, '喝了霧釀紅霧還會侵蝕'); ok(!/Infinity/.test(JSON.stringify(TIPS.klmist())), '喝了霧釀紅霧的提示算出無限大');
    S.wg3.wine = 0;
    // 撒霧灰：熟客的髒活，破曉跌
    const sis = ent('wg3_sister'); sflAct(sis, 'wugong', 'sflj_ash'); ok(countItem('wg3_ash') === 1, '接撒霧灰沒拿到東西');
    const dw3 = repOf('dawn'); sflLeave('wugong'); const AJ = SFL.wugong.jobs.ash; P.x = AJ.at[1]; P.y = AJ.at[2] + 1; if (!passable(P.x, P.y)) P.y = AJ.at[2] - 1; tick();
    ok(sflSt('wugong').job && sflSt('wugong').job.ok, '走到火盆邊沒撒下霧灰');
    gotoMap('kunlun', ...WG3_OUT); sflEnter('wugong'); g0 = P.gold; sflAct(ent('wg3_sister'), 'wugong', 'sflj_ash'); ok(P.gold === g0 + 55 && repOf('dawn') === dw3 - 3, '撒霧灰交差不對');
    // 入宗（飲一盞霧）→ 學釀霧釀 → 做
    c0 = P.corrupt; sflAct(ent('wg3_host'), 'wugong', 'wg3_join'); ok(sflSt('wugong').join === 1 && sflTier('wugong') === 2 && P.corrupt === c0 + WG3.join, '入宗不對');
    sflAct(ent('wg3_brew'), 'wugong', 'wg3_teach'); addItem('kl_mistgem', 2); addItem('wine', 1); sflMake('wg3_wine'); ok(countItem('wg3_wine') === 2, '釀不出霧釀');
    // 招牌：坐霧——侵蝕 +3、底墊高 3、學到本事
    const dc0 = dodgeChance(); c0 = P.corrupt; out.sit = wg3Sit('shen');
    ok(wg3Has('shen') && S.wg3.floor === 3 && P.corrupt === c0 + 3 && dodgeChance() - dc0 >= 0.12 - 1e-9, '坐霧〈霧身〉不對 ' + out.sit);
    corruptAdd(-50, 't'); ok(P.corrupt === 3, '侵蝕清得到坐霧墊下的底以下 ' + P.corrupt);
    const wd0 = weaponDmg(); wg3Sit('ren'); const wd1 = weaponDmg(); ok(S.wg3.floor === 6 && wd1[0] - wd0[0] === Math.floor(P.corrupt / 3), '坐霧〈霧刃〉沒加傷害');
    wg3Sit('xi'); ok(wg3Has('xi') && klMistMul() > 0 && klMistMul() < 1, '坐霧〈霧息〉沒減侵蝕');
    ok(talkOpts(ent('wg3_lord'), 0).some(o => o.act === 'wg3_sit' && o.dis), '三門都坐過還能坐');
    // 霧客：化霧換位置，那一下砍不到
    const gh = spawnFoe('wg3_ghost', 20, 14); placeNear(gh, 20, 14); window.WG3_FADE = 0; const gx = gh.x, gy = gh.y; foeAct(gh);
    ok((gh.x !== gx || gh.y !== gy) && gh.wg3F > S.t, '霧客不會化霧'); ok(strike(gh, { mult: 1, label: '普攻', sure: 1 }) === 0, '化了霧的霧客還砍得到');
    window.WG3_FADE = 1; gh.wg3F = 0;
    // 動手 → 全宮翻臉、宗主倒下就端掉
    provoke(ent('wg3_gem')); ok(sflSt('wugong').war === 1 && named('wugong') === 0, '動手後霧宮還有人能談');
    const wgFoes = S.ents.filter(e => e.k === 'mon' && e.sflOf === 'wugong' && !e.dead); out.wgFoes = wgFoes.length; ok(wgFoes.length >= 6, '翻臉後敵人太少 ' + wgFoes.length);
    for (const f of ['wg3_ghost', 'wg3_guard']) { const e = wgFoes.find(x => x.mon === f); ok(e, '翻臉後沒有' + f); if (e) { const h = hits(e); out['hit_' + f] = h.d; ok(!h.nan && !h.over && h.d > 0, f + ' 打不到你'); } }
    const wgBoss = S.ents.find(e => e.sflBoss === 'wugong' && !e.dead); ok(wgBoss && wgBoss.mon === 'wg3_lord', '宗主沒變成首領');
    if (wgBoss) { const h = hits(wgBoss); ok(!h.nan && h.d > 0, '宗主打不到你'); }
    const cr0 = repOf('crow'); ok(fight(wgBoss) && sflSt('wugong').razed === 1 && repOf('crow') >= cr0, '宗主倒下霧宮沒端掉');
    sflLeave('wugong'); tick(); ok(!S.ents.some(e => /^wg3_k/.test(e.def) && !e.dead), '翻臉後霧客營還站著人');

    // ===== 4. 黑水盟總壇 =====
    gotoMap('heishui', ...HST_OUT); at(9); sflEnter('hstan'); ok(mapId() === 'hstan', '進不了總壇');
    out.hsNamed = named('hstan'); ok(out.hsNamed >= 4 && out.hsNamed <= 6, '總壇有名字的人數不對 ' + out.hsNamed);
    ok(sflTier('hstan') === 0 && OB[K(28, 32)] === O.HST_DOOR && OB[K(46, 16)] === O.HST_STOREDOOR && OB[K(28, 24)] === O.HST_PLANKG, '生人也過得了屏門、貨倉或跳板');
    ok(buy(ent('hst_host'), S.shops.hst_teah.findIndex(s => s.id === 'hst_tea'), 1) === '' && countItem('hst_tea') === 1, '前廳買不到茶');
    const gui = ent('hst_gui'), acct = ent('hst_acct'), ya = ent('hst_ya');
    ok(/熟客/.test(buy(gui, S.shops.hst_shop.findIndex(s => s.id === 'hst_pass'), 1)), '生人也買得到假路引');
    ok(talkOpts(acct, 0).some(o => o.act === 'hst_tally' && o.dis), '生人也能對賬');
    // 總賬
    out.book = hstBook(); ok(/黑水渡鬼市/.test(out.book) && /\d+ 兩/.test(out.book), '總賬沒有各處鬼市的收價');
    // 熟客：屏門開、對賬、走水
    hsS().rep = HST.reg; ok(sflTier('hstan') === 1, '黑水聲望夠了不算熟客'); ODEF[O.HST_DOOR].use(); ok(OB[K(28, 32)] === 0 && OB[K(46, 16)] === O.HST_STOREDOOR, '熟客過不了屏門、或進得了貨倉');
    g0 = P.gold; let hr0 = hsRep(); sflAct(acct, 'hstan', 'hst_tally'); ok(P.gold === g0 + HST.tally[1] && hsRep() === hr0 + HST.tally[2] && S.hst.tally === day(), '對賬不對');
    g0 = P.gold; sflAct(acct, 'hstan', 'hst_tally'); ok(P.gold === g0, '一天對兩回賬');
    ok(buy(gui, S.shops.hst_shop.findIndex(s => s.id === 'hst_pass'), 1) === '' && countItem('hst_pass') === 1, '熟客買不到假路引');
    ok(/只賣/.test(buy(gui, S.shops.hst_shop.findIndex(s => s.id === 'hst_bag'), 1)), '熟客也買得到暗格行囊');
    // 走水一：有假路引，盤查放行
    at(9); sflAct(ya, 'hstan', 'hst_run'); const run = S.hst.run; ok(run && countItem('hst_crate') === HST.run.n, '接不了走水');
    const home = (to) => (to === 'qg' ? 'he' : 'hw');
    sflLeave('hstan'); window.HST_INSP = true; window.FERRY_FORCE = 'calm'; at(8);
    ok(ferryGo(home(run.to), run.to), '走水坐不上渡船'); ok(run.ok && countItem('hst_crate') === 0 && countItem('hst_pass') === 0, '盤查時假路引沒用上或貨沒交出去');
    gotoMap('heishui', ...HST_OUT); sflEnter('hstan'); g0 = P.gold; hr0 = hsRep(); sflAct(ent('hst_ya'), 'hstan', 'hst_rune');
    ok(P.gold === g0 + HST.run.pay && hsRep() === hr0 + HST.run.rep && !S.hst.run, '走水交差不對');
    // 走水二：沒路引、錢不夠，貨被扣
    at(9); sflAct(ent('hst_ya'), 'hstan', 'hst_run'); const run2 = S.hst.run; sflLeave('hstan'); at(8);
    const keep2 = P.gold; P.gold = ferryLeg(home(run2.to), run2.to).fare + 5;
    ferryGo(home(run2.to), run2.to); ok(run2.fail && countItem('hst_crate') === 0, '錢不夠打點，貨沒被扣');
    P.gold = keep2; gotoMap('heishui', ...HST_OUT); sflEnter('hstan'); hr0 = hsRep(); sflAct(ent('hst_ya'), 'hstan', 'hst_rune'); ok(!S.hst.run && hsRep() < hr0, '走水失了貨沒扣聲望');
    // 入盟、升水客：貨倉、跳板開；學暗賬；見渡主的大活與一諾牌
    const E = evS(); E.in = 'hs'; E.rank = 0; hstDoors(); ok(sflTier('hstan') === 2 && OB[K(46, 16)] === 0 && OB[K(28, 24)] === O.HST_PLANKG, '入盟後貨倉沒開、或跑腿也上得了跳板');
    E.rank = 1; ODEF[O.HST_PLANKG].use(); ok(OB[K(28, 24)] === 0, '水客上不了跳板');
    g0 = P.gold; sflAct(ent('hst_acct'), 'hstan', 'hst_teach'); ok(S.hst.ledger === 1 && P.gold === g0 - HST.teach, '學不會黑水暗賬');
    { const gdef = Object.keys(DEF).find(d => DEF[d].shop === 'hs2_ghost'), it = { id: 'kl_jade', n: 1, st: 1 }, e2 = { k: 'npc', def: gdef };
      const a = sellPrice(e2, it); S.hst.ledger = 0; const b0 = sellPrice(e2, it); S.hst.ledger = 1; out.ledger = [b0, a]; ok(a > b0, '暗賬沒讓收贓的多給'); }
    const dz = ent('hst_lord'); ok(talkOpts(dz, 0).some(o => o.act === 'hst_big' && !o.dis), '水客見了渡主沒有大活');
    at(9); sflAct(dz, 'hstan', 'hst_big'); const run3 = S.hst.run; ok(run3 && run3.k === 'big' && countItem('hst_crate') === HST.big.n, '接不了渡主的大活');
    sflLeave('hstan'); window.HST_INSP = false; at(8); out.bigNo = ferryNo(home(run3.to), run3.to); out.bigGo = ferryGo(home(run3.to), run3.to); ok(run3.ok, '大活的貨沒送到');
    gotoMap('heishui', ...HST_OUT); sflEnter('hstan'); g0 = P.gold; sflAct(ent('hst_lord'), 'hstan', 'hst_bige');
    ok(P.gold === g0 + HST.big.pay && countItem('hst_token') === 1 && S.hst.big === 1, '大活交差沒拿到錢或一諾牌');
    sflLeave('hstan'); at(8); g0 = P.gold; ferryGo('hw', 'zz'); ok(mapId() === 'zhangze' && P.gold === g0, '一諾牌沒免船資');
    // 動手：除名、記仇、總壇不能端；黑水渡從此追殺你
    gotoMap('heishui', ...HST_OUT); at(10); sflEnter('hstan');
    provoke(ent('hst_ya')); ok(sflSt('hstan').war === 1 && S.hst.war === 1 && !hsIn() && evS().host.hs >= HSC.SEAL_H, '在總壇動手沒除名記仇');
    ok(!ent('hst_lord') && named('hstan') === 0, '動手後渡主還在或還有人能談');
    const hsFoes = S.ents.filter(e => e.k === 'mon' && e.sflOf === 'hstan' && !e.dead); out.hsFoes = hsFoes.length; ok(hsFoes.length >= 5 && !hsFoes.some(e => e.sflBoss), '翻臉後敵人太少或有首領 ' + hsFoes.length);
    for (const f of ['hst_thug', 'hst_hook']) { const e = hsFoes.find(x => x.mon === f); ok(e, '翻臉後沒有' + f); if (e) { const h = hits(e); out['hit_' + f] = h.d; ok(!h.nan && !h.over && h.d > 0, f + ' 打不到你'); } }
    for (const e of hsFoes) fight(e); ok(!sflSt('hstan').razed, '總壇被端掉了');
    sflLeave('hstan'); const nf0 = S.ents.filter(e => e.hstHunt && !e.dead).length; tick();
    ok(S.ents.filter(e => e.hstHunt && !e.dead).length >= nf0 + HST.hunt && S.hst.hunt === day(), '回黑水渡沒撞上殺手');
    const gm = ent('hs2_ghost'); ok(gm && /不跟你做買賣/.test(buy(gm, 0, 1)), '動手後鬼市的牙郎還跟你做買賣');
    P.hp = maxHp(); S.ents = S.ents.filter(e => !e.hstHunt);

    // 存檔
    gotoMap('kunlun', ...BS3_OUT); P.hp = maxHp(); save();
    } catch (e) { fail.push('丟錯 ' + String(e.stack).split('\n').slice(0, 14).join(' | ')); }
    return { fail, out };
  });
  if (r.fail.length) console.log('PART1 FAIL', JSON.stringify(r.fail, null, 1));
  await p.reload(); await p.waitForTimeout(500);
  const r2 = await p.evaluate(() => {
    closePanel(); const okk = loadState(localStorage.getItem(SAVE_KEY));
    return { okk, map: mapId(), bs: S.sfl && S.sfl.baishou && S.sfl.baishou.razed + ',' + S.sfl.baishou.pet + ',' + S.sfl.baishou.freed, pet: !!S.ents.find(e => e.bs3 === 'wolf' && e.follow && !e.dead),
      wg: S.sfl.wugong && S.wg3 ? S.sfl.wugong.razed + ',' + S.wg3.floor + ',' + Object.keys(S.wg3.sit).sort().join('') : '', hs: S.hst && S.sfl.hstan ? S.hst.war + ',' + S.sfl.hstan.war + ',' + S.hst.big + ',' + S.hst.ledger : '' };
  });
  const fail = r.fail.slice();
  if (!r2.okk || r2.map !== 'kunlun') fail.push('讀檔不對 ' + JSON.stringify(r2));
  if (r2.bs !== '1,wolf,1' || !r2.pet) fail.push('百獸窟或翼狼讀檔後不見了 ' + JSON.stringify(r2));
  if (r2.wg !== '1,9,renshenxi') fail.push('霧宮或坐霧讀檔後不見了 ' + JSON.stringify(r2));
  if (r2.hs !== '1,1,1,1') fail.push('總壇的事讀檔後不見了 ' + JSON.stringify(r2));
  if (errs.length) fail.push('頁面錯誤 ' + JSON.stringify(errs.slice(0, 5)));
  console.log(JSON.stringify(r.out));
  console.log('ERRS', JSON.stringify(errs.slice(0, 8)));
  await b.close();
  console.log(fail.length ? 'FAIL ' + JSON.stringify(fail, null, 1) : 'lairs2 ok');
  process.exit(fail.length ? 1 : 0);
})();
