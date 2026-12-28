// V2-TE 海外・三身國：奇肱碼頭搭海船到三身國碼頭（十個時辰、四十兩）、十三個人與店、登記、換骨（問診前後代價看不看得到、動手前一定說代價、四樣的好處與代價真的接上、
// 換回來兩倍價留疤、天工盟與萬神教扣聲望、外地醫者多看一眼）、外用機關（腿架熟客才賣）、門的規矩（後間熟客、靜室自己人）、掛名、傳授接骨、
// 差事（找料、送貨、找回或放走失敗品）、六種敵人打十手沒有 NaN、借宿與藥浴、說明頁、搭船回奇肱、存讀檔。
// 用法：node v2/tests/sanshen.js [截圖資料夾]
const { chromium } = require('playwright');
const path = require('path');
const url = 'file://' + path.resolve(__dirname, '../index.html');
const SHOT = process.argv[2];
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
    const at = (hour, wx) => { S.t = Math.floor(S.t / 1440) * 1440 + hour * 60; SHL_TIME._force(wx ? { wx, ev: null } : { ev: null }); };   // ev：不抽颶風、紅霧潮那幾天，抽到就停航
    const nextDay = (hour) => { S.t = (Math.floor(S.t / 1440) + 1) * 1440 + hour * 60; };
    const go = (x, y) => { P.x = x; P.y = y; P._path = null; };
    const peace = () => { for (const e of S.ents) if (e.k === 'mon') e.dead = 1; };
    // 時鐘是直接撥的，沒走世界：前一次夜裡睡著的人還閉著眼，叫醒再談
    const npc = (id) => { const e = S.ents.find(e => e.def === id); if (e && e.st === 's') e.st = 'n'; return e; };
    const acts = (e) => talkOpts(e, 0, 0).map(o => o.act);
    P.fat = 0; P.sat = 100; P.hp = 80; facS();

    // 1. 奇肱碼頭：船老大多一句、牌子寫著三身國；往三身國十個時辰、四十兩
    gotoMap('qigong', 103, 41); at(7, 'clear'); P.gold = 200;
    ok(DEF.qg_boat.lines.some(l => /三身國/.test(l)), '奇肱的船老大沒提三身國');
    ok(/三身國/.test(SIGNS[K(101, 39)] || ''), '奇肱碼頭的牌子沒寫三身國');
    ok(ferryNo('qg', 'ss') === '' && ferryNo('he', 'ss') === '這裡沒有船去，要轉船', '渡口能不能去不對 ' + ferryNo('qg', 'ss'));
    window.FERRY_FORCE = 'calm'; const t0 = S.t, g0 = P.gold, L = ferryLeg('qg', 'ss');
    ok(ferryGo('qg', 'ss'), '搭不上往三身國的船');
    out.ride = { map: mapId(), at: [P.x, P.y], mins: S.t - t0, paid: g0 - P.gold };
    ok(mapId() === 'sanshen' && P.x === 56 && P.y === 3 && S.t - t0 === L.hours * 60 && g0 - P.gold === L.fare && L.hours === 10 && L.fare === 40, '搭船到三身國不對 ' + JSON.stringify(out.ride));

    // 2. 圖：十三個人、大區、特產有圖示、地點名、屋子
    const ids = S.ents.filter(e => e.k === 'npc' && /^ss3_/.test(e.def)).map(e => e.def);
    out.npcs = ids.length; ok(ids.length === 13, '三身國的人數不對 ' + ids);
    const M = MAPS.sanshen; ok(M.region === 'haiwai' && M.exits.length === 0 && M.spec.length >= 6, '圖的設定不對');
    for (const id of Object.keys(SS3_ITEMS)) ok(ITEMS[id] && ITEMS[id].ic && SHL_ICONS.raw(ITEMS[id].ic), id + ' 沒有圖示');
    out.region = [[56, 8], [56, 34], [56, 46], [95, 36], [20, 37], [56, 68]].map(([x, y]) => regionName(x, y).split('・').pop());
    ok(out.region.join() === '三身國碼頭,三身城,換骨工坊,外村,工坊廢料場,海外荒灘', '地點名不對 ' + out.region);
    ok(SS3_BLD.length >= 4 && SS3_BLD.length <= 7 && SS3_BLD.every(b => BIN[K(b.x + 1, b.y + 1)] === BIDX[b.id]), '屋子數量或屋裡不對');
    ok(OB[K(55, 16)] === O.SS3_COLOSSUS && objHint(K(56, 15)), '巨像不在或撞不到');
    // 登記：第一次見聞
    peace(); at(10, 'clear'); outBack(S.t - 1);
    const ck = npc('ss3_check'); ok(acts(ck).includes('ss3_reg'), '驗身的頭上沒有登記');
    out.reg = ss3Reg(); ok(S.codex.includes('c_ss3_city') && /幾條命/.test(out.reg), '登記沒記見聞');

    // 3. 店：帳房買得到骨膠（價錢照 buyPrice）；腿架熟客才賣；外用護腕沒有代價
    P.gold = 500; const acct = npc('ss3_acct'), gi = S.shops.ss3_acct.findIndex(s => s.id === 'ss3_glue'), gp = buyPrice(acct, 'ss3_glue'), g1 = P.gold;
    ok(gi >= 0 && buy(acct, gi, 1) === '' && countItem('ss3_glue') === 1 && g1 - P.gold === gp, '帳房買骨膠不對 ' + gp);
    const limb = npc('ss3_limb'), li = S.shops.ss3_limb.findIndex(s => s.id === 'ss3_legbrace');
    out.legNo = buy(limb, li, 1); ok(/熟客/.test(out.legNo) && !countItem('ss3_legbrace'), '腿架賣給了生人');
    const bi = S.shops.ss3_limb.findIndex(s => s.id === 'ss3_brace'); ok(buy(limb, bi, 1) === '' && countItem('ss3_brace') === 1, '買不到外用護腕');
    const a0 = armorVal(); equip('ss3_brace'); ok(armorVal() > a0, '外用護腕沒有護甲 ' + a0 + '→' + armorVal()); unequip('gloves');
    const pawn = npc('ss3_pawn'); ok(sellPrice(pawn, { id: 'ss3_shell', n: 1 }) > 0, '當鋪不收東西');

    // 4. 換骨：沒問診看不到代價；動手前一定說代價；問診後清單上看得到
    S.ss3.asked = 0; ss3BonePanel(); const txt0 = panelEl.textContent;
    ok(/沒問診/.test(txt0) && !txt0.includes(SS3_MODS.iron.bad), '沒問診也看得到代價');
    PANEL.on.pick.call(PANEL, 'iron'); renderPanel(); ok(panelEl.textContent.includes(SS3_MODS.iron.bad), '動手前沒說代價'); closePanel();
    P.gold = 500; out.ask = ss3Ask(); ok(S.ss3.asked && P.gold === 500 - SS3C.ask, '問診沒收錢');
    ss3BonePanel(); ok(Object.values(SS3_MODS).every(m => panelEl.textContent.includes(m.bad)), '問診過了清單上還看不到代價'); closePanel();
    // 沒骨膠換不了
    P.inv = P.inv.filter(i => i.id !== 'ss3_glue'); ok(!ss3Do('leg') && !ss3Has('leg'), '沒骨膠也換得了');
    // 換四樣：好處、代價都接上
    addItem('ss3_glue', 6); S.rep.tiangong = 30; S.rep.wanshen = 30; P.gold = 1000;
    peace(); go(30, 50); at(10, 'clear');
    const base = { cap: carryCap(), dmg: weaponDmg()[0], armor: armorVal(), steal: stealP(false), load: loadMult(0), hit: hitChance(), eat: sickFx().eat };
    at(23, 'clear'); const lv0 = lightVal();
    const h0 = repOf('huangu'), tg0 = repOf('tiangong'), ws0 = repOf('wanshen'), gb = P.gold;
    for (const id of ['iron', 'leg', 'eye', 'hide']) ok(ss3Do(id) && ss3Has(id), '換不了 ' + id);
    out.pay = gb - P.gold; ok(out.pay === 120 + 100 + 90 + 110, '換骨的錢不對 ' + out.pay);
    ok(repOf('huangu') - h0 === 12 && tg0 - repOf('tiangong') === 8 && ws0 - repOf('wanshen') === 8, '換骨的聲望後果不對 ' + [repOf('huangu') - h0, tg0 - repOf('tiangong'), ws0 - repOf('wanshen')]);
    at(23, 'clear'); go(30, 50); ok(lightVal() === lv0 + 3, '夜眼夜裡看不遠 ' + lv0 + '→' + lightVal());
    at(10, 'clear'); go(30, 50);
    const aft = { cap: carryCap(), dmg: weaponDmg()[0], armor: armorVal(), steal: stealP(false), load: loadMult(0), hit: hitChance(), eat: sickFx().eat };
    out.base = base; out.aft = aft;
    ok(aft.cap === base.cap + 15 && aft.dmg >= base.dmg + 1 && aft.armor === base.armor + 3 && aft.load > base.load, '換骨的好處沒接上 ' + JSON.stringify([base, aft]));
    ok(aft.steal < base.steal && aft.hit < base.hit && aft.eat === 0.5, '換骨的代價沒接上 ' + JSON.stringify([base, aft]));
    // 怕冷加倍：在外頭變冷時
    at(3, 'clear'); const crOn = coldRate(); S.ss3.mods.leg = 0; const crOff = coldRate(); S.ss3.mods.leg = 1;
    ok(crOff <= 0 || crOn === crOff * 2, '換腿沒有怕冷加倍 ' + crOff + '→' + crOn);
    // 角色面板列出換過的
    charPanel(); ok(/換過的/.test(panelEl.textContent) && /鐵骨手/.test(panelEl.textContent), '角色面板沒列換過的'); closePanel();
    // 外地的醫者多看一眼
    const healer = Object.keys(DEF).find(id => DEF[id].map !== 'sanshen' && SS3_SEE.test((DEF[id].n || '') + (DEF[id].role || '')));
    if (healer) { const gl = greetLine({ k: 'npc', def: healer, id: healer, aff: 0, st: 'n' }); ok(/退了半步/.test(gl), '外地醫者沒多看一眼 ' + healer + ' ' + gl); }
    // 換回來：兩倍價、留疤
    const mh0 = maxHp(), g2 = P.gold; ok(ss3Undo('hide') && !ss3Has('hide') && S.ss3.scars === 1, '換不回來');
    ok(g2 - P.gold === SS3_MODS.hide.pay * 2 && maxHp() === mh0 - SS3C.scar, '換回來的價錢或疤不對 ' + (g2 - P.gold) + '/' + mh0 + '→' + maxHp());
    out.mods = Object.keys(S.ss3.mods).filter(ss3Has);

    // 5. 門的規矩：後間熟客、靜室自己人
    const gk = K(...SS3_GATE.shu), mk = K(...SS3_GATE.mem);
    go(56, 41); S.rep.huangu = 5; ok(lockFor(gk) > 0, '生人進得了後間'); UI.lockPrompt('door', gk, 9); ok(PANEL || true, ''); closePanel();
    S.rep.huangu = 12; ok(lockFor(gk) === 0, '熟客進不了後間');
    go(56, 49); ok(lockFor(mk) > 0, '不是自己人也進得了靜室');

    // 6. 差事：送貨、找料、找回失敗品（放走）
    peace(); at(9, 'clear'); P.gold = 100;
    const r0 = repOf('huangu'); ok(/外村/.test(ss3Send()) && countItem('ss3_parcel') === 1, '領不到布包');
    ok(acts(npc('ss3_old')).includes('ss3_give'), '老鍾頭上沒有交貨');
    ss3Give(); ok(!countItem('ss3_parcel') && repOf('huangu') - r0 === 2 && P.gold === 100 + SS3C.sendPay, '送貨不對');
    ok(/送過/.test(ss3Send()), '同一天還能送');
    const [wid, wn] = ss3Want(); P.inv = P.inv.filter(i => i.id !== wid); ok(/今天要/.test(ss3MatWhy()), '沒料也能交');
    addItem(wid, wn); const r1 = repOf('huangu'); ss3Mat(); ok(countItem(wid) === 0 && repOf('huangu') - r1 === 2, '找料不對');
    // 找回：帶回 +3
    ss3Hunt(); const st = S.ss3.stray; ok(st && OB[K(st.at[0], st.at[1])] === O.SS3_STRAY, '失敗品沒出現在灘上');
    ss3StrayFind(); PANEL.on.lead(); ok(S.ss3.stray.led && OB[K(st.at[0], st.at[1])] !== O.SS3_STRAY, '帶不走失敗品');
    const r2 = repOf('huangu'); ss3Hunt(); ok(repOf('huangu') - r2 === 3 && !S.ss3.stray, '交回失敗品不對');
    // 隔天：放走 −3，啞姑謝禮
    nextDay(9); SHL_TIME._force({ wx: 'clear', ev: null }); ss3Hunt(); ss3StrayFind(); const r3 = repOf('huangu'); PANEL.on.free();
    ok(r3 - repOf('huangu') === 3 && S.ss3.thank, '放走失敗品不對');
    outBack(S.t - 1); ok(acts(npc('ss3_mute')).includes('ss3_thank'), '啞姑頭上沒有謝禮');
    const sh0 = countItem('ss3_shell'); ss3Thank(); ok(countItem('ss3_shell') === sh0 + 1 && !S.ss3.thank, '啞姑沒給謝禮');

    // 7. 掛名、傳授接骨：聲望不夠不行；掛名後靜室開、八折、天工盟萬神教 −3
    S.rep.huangu = 15; ok(/20/.test(ss3Join()) && !ss3Member(), '聲望不夠也能掛名');
    S.rep.huangu = 22; S.rep.tiangong = 30; S.rep.wanshen = 30; ss3Join();
    ok(ss3Member() && countItem('ss3_tag') === 1 && repOf('tiangong') === 27 && repOf('wanshen') === 27, '掛名不對');
    go(56, 49); ok(lockFor(mk) === 0, '自己人進不了靜室');
    ok(ss3Price('eye') === Math.round(SS3_MODS.eye.pay * SS3C.mem), '自己人沒打折');
    ok(/30/.test(ss3Learn()), '聲望不夠也教');
    S.rep.huangu = 30; ss3Learn(); ok(S.ss3.learn && lightLabel('ss3_glue') === '接骨', '學不到接骨');
    P.hp = 20; useItem(P.inv.findIndex(i => i.id === 'ss3_glue')); ok(P.hp > 45, '接骨沒回生命 ' + P.hp);
    ok(buy(limb, li, 1) === '' && countItem('ss3_legbrace') === 1, '熟客買不到腿架');

    // 8. 敵人：六種都打得出、打十手生命不是 NaN
    peace(); P.hp = 400; out.foes = {};
    for (const m of ['ss3_arms', 'ss3_limp', 'ss3_guard', 'ss3_crab', 'ss3_gull', 'ss3_turtle']) {
      go(60, 66); const e = spawnFoe(m, 61, 66); e.x = 61; e.y = 66; e.aw = 1; let nan = false;
      for (let i = 0; i < 10 && !e.dead; i++) { playerAttack(e); foeAct(e); if (isNaN(e.hp) || isNaN(P.hp)) nan = true; P.hp = 400; }
      out.foes[m] = e.dead ? 'dead' : e.hp; ok(!nan && FOE_SPR[m], m + ' 打起來有 NaN 或沒有圖'); e.dead = 1;
    }
    ok(SS3_LAIRS.filter(l => l.night).length === 2, '夜裡的失敗品窩不對');
    ok(SHL_LORE.CODEX.c_ss3_turtle.cat === '異獸', '三足龜沒進見聞');
    peace();

    // 9. 借宿、藥浴、說明頁、勢力卡、大地圖
    at(22); go(63, 25); P.gold = 50; const inn = npc('ss3_inn');
    ok(fzLodge(inn) && P.gold === 50 - lodgeCost(SS3C.lodge) && hour() >= 5 && hour() <= 8, '客棧借宿不對 ' + hour());
    at(10); P.fat = 60; P.gold = 50; ss3Soak(); ok(P.fat <= 25 && P.cold === 0 && P.gold === 50 - SS3C.soak, '藥浴不對 ' + P.fat);
    ok(helpPages().some(x => x && x[0] === '三身國') && HELP_LEAD['三身國'], '說明頁沒有三身國');
    ok(FAC_PERK.huangu.some(q => q[0] === 10) && FAC_PERK.huangu.some(q => q[0] === 20) && facCardHTML('huangu').includes('換骨樓'), '換骨樓的聲望卡不對');
    let big = ''; try { big = bigMapURL(); } catch (e) { fail.push('大地圖丟錯 ' + e.message); } ok(big && big.length > 1000, '大地圖畫不出來');

    // 10. 搭船回奇肱、再搭回來
    peace(); at(7, 'clear'); go(56, 3); P.gold = 200; P.sat = 100; P.hp = maxHp(); P.fat = 0;
    const sh = objHint(K(56, 2)); ok(sh && sh.act === '搭渡船' && !sh.off, '三身國碼頭的船撞上去不是搭渡船 ' + JSON.stringify(sh));
    window.FERRY_FORCE = 'calm'; ok(ferryGo('ss', 'qg') && mapId() === 'qigong' && P.x === 103 && P.y === 41, '搭不回奇肱');
    at(7); ok(ferryGo('qg', 'ss') && mapId() === 'sanshen', '搭不回三身國');
    window.FERRY_FORCE = null; peace(); go(63, 25); save();
    return { fail, out };
  });
  await p.reload(); await p.waitForTimeout(500);
  const r2 = await p.evaluate(() => { closePanel(); const okk = loadState(localStorage.getItem(SAVE_KEY)); sanshenTick();
    return { okk, map: mapId(), at: [P.x, P.y], npcs: S.ents.filter(e => e.k === 'npc' && /^ss3_/.test(e.def)).length, member: S.ss3 && S.ss3.member, mods: S.ss3 && Object.keys(S.ss3.mods).filter(k => S.ss3.mods[k]).length, scars: S.ss3 && S.ss3.scars, learn: S.ss3 && S.ss3.learn }; });
  if (!(r2.okk && r2.map === 'sanshen' && r2.at[0] === 63 && r2.at[1] === 25 && r2.npcs === 13 && r2.member && r2.mods === 3 && r2.scars === 1 && r2.learn)) r.fail.push('讀檔後不對 ' + JSON.stringify(r2));
  if (SHOT) {   // 截圖：碼頭、城（白天、夜裡）、醫館、工坊、換骨面板、敵人、物品圖示、全圖
    const shot = async (name, fn, arg) => { await p.evaluate(fn, arg); await p.waitForTimeout(450); await p.screenshot({ path: `${SHOT}/${name}.png` }); };
    const place = (a) => { closePanel(); P.x = a[0]; P.y = a[1]; P._path = null; P.sat = 100; P.hp = maxHp(); S.t = Math.floor(S.t / 1440) * 1440 + a[2] * 60; SHL_TIME._force({ wx: 'clear' }); outBack(S.t - 1); P.x = a[0]; P.y = a[1]; for (const e of S.ents) if (e.k === 'mon' && !a[3]) e.dead = 1; UI.refresh(); };
    await shot('dock_day', place, [56, 12, 10]);
    await shot('town_day', place, [56, 31, 11]);
    await shot('town_night', place, [56, 31, 22]);
    await shot('clinic_day', place, [56, 39, 10]);
    await shot('workshop_day', place, [56, 45, 10]);
    await shot('quiet_day', place, [56, 52, 10]);
    await shot('village_day', place, [94, 36, 10]);
    await shot('beach_day', place, [50, 66, 10]);
    await shot('bone_panel', () => { closePanel(); S.ss3.asked = 0; ss3BonePanel(); });
    await shot('bone_confirm', () => { PANEL.on.pick.call(PANEL, 'eye'); renderPanel(); });
    await shot('foes', () => { closePanel(); P.x = 56; P.y = 66; P._path = null; const L = ['ss3_arms', 'ss3_limp', 'ss3_guard', 'ss3_crab', 'ss3_gull', 'ss3_turtle'];
      L.forEach((m, i) => { const e = spawnFoe(m, 0, 0); e.x = 52 + (i % 3) * 3; e.y = 63 + ((i / 3) | 0) * 3; e.aw = 0; }); UI.refresh(); });
    await shot('icons', () => { closePanel(); const ids = Object.keys(SS3_ITEMS);
      openPanel({ render() { return { title: '三身國的物品', body: '<div style="display:flex;flex-wrap:wrap">' + ids.map(id => `<div style="display:inline-block;margin:6px;text-align:center"><img src="${icoURL(id)}" style="width:64px;image-rendering:pixelated"><br>${ITEMS[id].n}</div>`).join('') + `</div><p>${['ss3m_iron', 'ss3m_leg', 'ss3m_eye', 'ss3m_hide'].map(i => `<img src="${icoURL(i)}" style="width:64px;image-rendering:pixelated">`).join(' ')} <img src="${icoURL('f_huangu')}" style="width:64px;image-rendering:pixelated"> 換骨樓</p>` }; } }); });
    await shot('char', () => { closePanel(); charPanel(); });
    await shot('bigmap', () => { closePanel(); openPanel({ render() { return { title: '三身國', cls: 'wide map', body: `<img class="bigmap" src="${bigMapURL()}">` }; } }); });
  }
  console.log(JSON.stringify(r.out));
  console.log('ERRS', JSON.stringify(errs.slice(0, 8)));
  const fail = r.fail.concat(errs);
  console.log(fail.length ? 'FAIL ' + JSON.stringify(fail, null, 1) : 'sanshen ok');
  await b.close();
  process.exit(fail.length ? 1 : 0);
})();
