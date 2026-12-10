// V2-RC 東山・廢廟群：灰窯原東緣的稅卡出口（交稅／繞小路）、進圖（人、店、窩）、廟與香（學做香、做香、對月上香得庇佑、錯月漲好感、打掃、
// 沒人管的廟夜裡神像下座、照管過就沒有）、敲鐘、杜父廟的牆與地窖、巡廟、包紮、朱獳讓店不做買賣、四種敵人打得死、特產西邊收得貴、
// 說明頁、大地圖、存讀檔後還在這張圖且狀態還在、沒有頁面錯誤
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
    const at = (hour) => { S.t = Math.floor(S.t / 1440) * 1440 + hour * 60; SHL_TIME._force({ wx: 'clear' }); };
    const peace = () => { for (const e of S.ents) if (e.k === 'mon') e.dead = 1; };
    const pick = (o) => { const h = HEAD; headClose(); return h; };
    P.fat = 0; P.sat = 100; P.gold = 500; at(10);

    // 1. 灰窯原：東緣出口與稅卡；交稅過卡
    const ex = MAPS.wild.exits.find(e => e.to === 'miaoqun');
    ok(ex && ex.hours === 12 && OB[K(ex.x, ex.y)] === O.EXIT && OB.includes(O.DS_TOLL), '灰窯原東緣沒有往廢廟群的出口或稅卡');
    ok(findPath(null, FORK[0], FORK[1], ex.x - 1, ex.y, 60000), '野徑岔口走不到東緣出口');
    ok(inTown(GATE_X, TOWN[3] - 1) && TOWN.join() === '60,2,107,43', '灰窯鎮的範圍變了');
    addItem('ds_xiang', 5); const cost = dsTollCost(); out.toll = cost;
    ok(cost === DSC.toll + Math.floor(5 * ITEMS.ds_xiang.v * DSC.tollP), '稅不是十抽其二 ' + cost);
    exitAsk(ex.x, ex.y); const h = HEAD; ok(h && h.opts && h.opts.length === 2, '稅卡沒有兩個選擇');
    const g0 = P.gold, t0 = S.t; h.opts[0].fn(); headClose();
    ok(mapId() === 'miaoqun' && P.gold === g0 - cost && S.t - t0 >= 12 * 60, '交稅過卡沒到廢廟群 ' + mapId() + ' ' + (g0 - P.gold));
    out.arrive = [P.x, P.y, regionName(P.x, P.y)];

    // 2. 人、地點、窩
    at(10); outBack(S.t); peace();
    const npcs = S.ents.filter(e => e.k === 'npc' && /^ds_/.test(e.def)); out.npcs = npcs.length;
    ok(npcs.length >= 8 && npcs.length <= 14, '人數不對 ' + npcs.length);
    out.region = [regionName(10, 38), regionName(17, 60), regionName(41, 54), regionName(57, 30), regionName(100, 62), regionName(36, 26), regionName(82, 62)];
    ok(out.region.join() === '東山・廢廟群・東山驛,東山・廢廟群・竹山村,東山・廢廟群・東山祭品坊,廢廟群・祀社總壇,東山・廢廟群・護廟哨,廢廟群・空桑古廟,廢廟群・杜父廟', '地點名不對 ' + out.region);
    ok(MAPS.miaoqun.spec.length >= 3 && MAPS.miaoqun.region === 'dongshan', '沒有特產清單或大區');
    for (const id of ['ds_herb', 'ds_bamboo', 'ds_arrow', 'ds_xiang', 'ds_xiang2', 'ds_tablet', 'ds_cake', 'ds_salve']) ok(ITEMS[id] && ICON_FIX[id] && itemIcon16(id), id + ' 沒有圖示');

    // 3. 店：竹器攤買竹箭、祭品坊買香草
    const bam = S.ents.find(e => e.def === 'ds_bamboo'), xi = S.shops.ds_bam.findIndex(s => s.id === 'ds_arrow'), gb = P.gold, ap = buyPrice(bam, 'ds_arrow');   // 產地價（牌價 3）
    ok(xi >= 0 && ap <= 3 && buy(bam, xi, 1) === '' && countItem('ds_arrow') === 1 && P.gold === gb - ap, '竹器攤買不到竹箭');
    const mas = S.ents.find(e => e.def === 'ds_master'), hi = S.shops.ds_xiang.findIndex(s => s.id === 'ds_herb');
    ok(hi >= 0 && buy(mas, hi, 4) === '' && countItem('ds_herb') === 4, '祭品坊買不到香草');
    // 特產：產地收得便宜、灰窯的天星分號收得貴（同一件，倍率比）
    ok(farMult('ds_xiang') === FAR.HOME, '產地收價倍率不對');

    // 4. 學做香、在香案上做
    ok(dsAct(mas, 'ds_learn') && S.ds.learn === 1, '學不會做香');
    addItem('ds_bamboo', 2); const x0 = countItem('ds_xiang'); dsMake('ds_xiang');
    ok(countItem('ds_xiang') === x0 + 2 && countItem('ds_herb') === 2 && S.ds.made === 1, '做香沒做成');
    S.ds.made = 5; dsMake('ds_xiang2'); ok(countItem('ds_xiang2') === 0, '料不夠也做得出沉山香');

    // 5. 對的月份上香：庇佑（照月份挑廟）；錯的月份：漲好感
    const br = dsMonth(), T = DS_TEMPLES.find(t => t.gods.includes(br)), W = DS_TEMPLES.find(t => !t.gods.includes(br)), k = DS_GOD[br][2];
    const base = affixSum(k), rep0 = S.ds.rep;
    dsIncense(T, 'ds_xiang'); out.bless = [br, T.id, affixSum(k) - base];
    ok(S.ds.bless && S.ds.bless.br === br && affixSum(k) - base === DS_GOD[br][3], '對的月份上香沒有庇佑 ' + JSON.stringify(out.bless));
    ok(/庇佑/.test(campTags()), 'HUD 沒有庇佑的牌子');
    dsIncense(W, 'ds_xiang'); ok(S.ds.rep === rep0 + 1, '錯的月份沒漲祀社好感');
    // 換一個月：庇佑跟著那個月的廟
    const tNext = S.t + 10 * 1440; ok(dsMonth(tNext) !== br, '十天後月份沒換');
    S.ds.bless.until = S.t - 1; ok(affixSum(k) === base, '庇佑過期還在');

    // 6. 沒人管的廟：夜裡神像下座；掃過、上過香就沒有
    const G0 = DS_TP.gaoshi, li = LAIRS.findIndex(l => l.temple === 'gaoshi');
    at(23); beastHour(); const idols = () => S.ents.filter(e => !e.dead && e.lair === li).length;
    out.idolNight = idols(); ok(idols() === 1, '高氏廟夜裡沒有下座的神像');
    ok(variantOf(O.DS_IDOL, G0.x0 + 4, G0.y0 + 1, K(G0.x0 + 4, G0.y0 + 1)) === 2, '夜裡沒人管的神像座沒空');
    for (const e of S.ents) if (e.lair === li) e.dead = 1;
    at(10); beastDawn(); ok(idols() === 0, '白天還有下座的神像');
    dsSweep(G0); dsIncense(G0, 'ds_xiang'); ok(dsCared('gaoshi'), '掃過上過香還不算照管');
    ok(variantOf(O.DS_ALTAR, G0.x0 + 4, G0.y0 + 3, K(G0.x0 + 4, G0.y0 + 3)) === 0, '照管過的供桌還是積灰的');
    at(23); beastHour(); out.idolCared = idols(); ok(idols() === 0, '照管過的廟夜裡還有神像下座');
    at(10); S.t += 6 * 1440; at(23); beastHour(); ok(idols() === 1, '過了好幾天沒人管，夜裡神像不再下座');
    at(10); beastDawn(); peace();

    // 7. 敲鐘（葛山廟的鐘倒了）、廟碑
    const bk = K(DS_TP.caoxi.x0 + 8, DS_TP.caoxi.y0 + 1), gk = K(DS_TP.geshan.x0 + 8, DS_TP.geshan.y0 + 1);
    ok(OB[bk] === O.DS_BELL && OB[gk] === O.DS_BELL && OVAR[gk] === 1, '鐘不在或葛山廟的鐘沒倒');
    ok(!/敲不響/.test(JSON.stringify(objHint(bk))) && /敲不響/.test(JSON.stringify(objHint(gk))), '鐘的提示不對');

    // 8. 杜父廟：發現牆、告訴哨長封了；地窖口封死
    const [wx, wy] = dsDufuWall(), [hx, hy] = dsHatchAt();
    ODEF[O.DS_CRACK].use(wx, wy, K(wx, wy)); ok(S.ds.crack === 1 && OB[K(hx, hy)] === O.DS_HATCH, '察看牆後沒出現地窖口');
    // 地窖：下去、兩個拜裂教徒、上來
    gotoMap('ds_cellar', 5, 6); out.cellar = S.ents.filter(e => e.mon === 'je_cultist' && !e.dead).length;
    ok(mapId() === 'ds_cellar' && out.cellar === 2, '地窖不對 ' + out.cellar);
    ODEF[O.DS_LADDER].use(); ok(mapId() === 'miaoqun' && P.x === hx && P.y === hy + 1, '爬不回杜父廟');
    const sgt = S.ents.find(e => e.def === 'ds_sgt'), gt = P.gold;
    ok(talkOpts(sgt, 0).some(o => o.act === 'ds_tell'), '哨長沒有「說杜父廟的事」');
    dsAct(sgt, 'ds_tell'); ok(S.ds.crack === 'qing' && P.gold === gt + 25 && OVAR[K(hx, hy)] === 1, '告訴哨長沒封地窖');

    // 9. 巡廟、包紮
    dsAct(sgt, 'ds_pat'); for (const id of ['gaoshi', 'geshan', 'dufu']) { const t = DS_TP[id]; P.x = t.x0 + 5; P.y = t.y0 + 6; dsTick({}); }
    const gp = P.gold; dsAct(sgt, 'ds_pat'); ok(S.ds.pat.done && P.gold === gp + DSC.pay, '巡廟交差沒拿到工錢');
    P.hp = 10; dsAct(sgt, 'ds_bind'); ok(P.hp === 50 && S.ds.bind === day(), '包紮沒回血');

    // 10. 朱獳：看見之後店不做買賣
    P.x = 100; P.y = 20; const zr = spawnFoe('ds_zhuru', 103, 20); dsTick({});
    ok(S.ds.fear > S.t && /朱獳/.test(canTrade(bam)), '看見朱獳之後店照常買賣');
    S.ds.fear = 0; zr.dead = 1;

    // 11. 敵人：四種都打得死
    out.kill = {};
    for (const m of ['ds_idol', 'ds_cong', 'ds_zhuru', 'ds_thief']) {
      P.x = 60; P.y = 44; P.hp = maxHp(); const e = spawnFoe(m, 62, 44); fightOpen(e, 1);
      for (let i = 0; i < 200 && !e.dead && e.hp > 0; i++) { P.hp = maxHp(); attack(P, e); }
      out.kill[m] = !!(e.dead || e.hp <= 0); ok(out.kill[m], m + ' 打不死');
      peace(); if (typeof fightEnd === 'function') try { fightEnd(); } catch (er) {}
    }

    // 12. 說明頁、大地圖
    const hp = helpPages(); ok(hp.some(x => x && x[0] === '東山・廢廟群'), '說明頁沒有東山・廢廟群');
    let big = ''; try { big = bigMapURL(); } catch (e) { fail.push('大地圖丟錯 ' + e.message); } ok(big.length > 1000, '大地圖畫不出來');

    // 13. 回灰窯：西緣出口繞小路（固定被伏擊）；稅卡在灰窯那邊的天星分號收線香收得貴
    window.DS_FORCE = { amb: 0 }; exitAsk(0, 40); const h2_ = HEAD; headClose(); h2_.opts[1].fn();
    ok(mapId() === 'wild' && S.ents.some(e => e.mon === 'bandit' && !e.dead && mdist(e, P) <= 5), '繞小路沒被伏擊');
    peace(); window.DS_FORCE = null;
    ok(farMult('ds_xiang') > 1 && farMult('bread') === 1, '出了東山線香收價沒變貴');
    // 回廢廟群，存檔
    exitAsk(MW - 1, DS_WILD_Y); const h3 = HEAD; headClose(); h3.opts[0].fn(); at(10); peace();
    P.x = 57; P.y = 30; save();
    return { fail, out };
  });
  await p.reload(); await p.waitForTimeout(500);
  const r2 = await p.evaluate(() => { closePanel(); const okk = loadState(localStorage.getItem(SAVE_KEY)); return { okk, map: mapId(), at: [P.x, P.y], region: regionName(P.x, P.y), npcs: S.ents.filter(e => e.k === 'npc' && /^ds_/.test(e.def)).length, ds: S.ds && { learn: S.ds.learn, crack: S.ds.crack, rep: S.ds.rep }, hatch: OVAR[K(...dsHatchAt())] }; });
  if (!(r2.okk && r2.map === 'miaoqun' && r2.region === '廢廟群・祀社總壇' && r2.npcs >= 8 && r2.ds && r2.ds.learn === 1 && r2.ds.crack === 'qing' && r2.hatch === 1)) r.fail.push('讀檔後不對 ' + JSON.stringify(r2));
  console.log(JSON.stringify(r.out));
  console.log('ERRS', JSON.stringify(errs.slice(0, 8)));
  const fail = r.fail.concat(errs);
  console.log(fail.length ? 'FAIL ' + JSON.stringify(fail, null, 1) : 'miaoqun ok');
  await b.close();
  process.exit(fail.length ? 1 : 0);
})();
