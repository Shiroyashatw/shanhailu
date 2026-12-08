// V2-BC：記號（一般店不收、天星認出、淡掉、洗貨）、違禁與城門盤查、路上的行商（買路錢、打護衛）、下藥搜身、暗買主、流浪商人。
// 用法：node v2/tests/black.js [截圖資料夾]
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; });   // 跑條立刻完成（act.js）
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  await p.waitForTimeout(500);
  const r = await p.evaluate(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); }, out = {};
    newGame(); closePanel();
    const who = (id) => S.ents.find(x => x.def === id), at = (d, h) => { S.t = (d - 1) * 1440 + h * 60; };
    const law = () => lawSt(), fresh = () => { P.law = null; P.wanted = 0; P.karma = 0; S.arrest = null; };

    // ---- 記號：一般店不收、天星分號認出（持贓照劫道算）、洗貨後收、放久淡掉 ----
    at(2, 10); P.inv = []; P.gold = 500; addItem('ore_cu', 2, 'star'); addItem('bread', 2, 1);
    const qian = who('np_qian'), bz = who('np_baizhu'), stall = who('stall_heitan'), cu = () => P.inv.findIndex(i => i.id === 'ore_cu');
    ok(P.inv[cu()].st === 'star' && P.inv[cu()].sd === day(), '天星貨沒記上記號與日子');
    ok(sellPrice(qian, P.inv[cu()]) === 0 && sellPrice(bz, P.inv.find(i => i.id === 'bread')) === 0, '一般店收了帶記號的東西');
    P.x = qian.x; P.y = qian.y + 2; const w0 = law().w; const msg = sell(qian, cu(), 1);
    out.recognized = { msg, w: law().w - w0, charges: law().charges };
    ok(law().w - w0 >= 20 && law().charges.includes('stolen'), '天星分號沒認出自家的貨（持贓照劫道 20）');
    fresh();
    // 洗貨：黑攤交件付三成，兩天後取回、記號沒了，天星分號就收
    const fee = washFee(P.inv[cu()]); let g = P.gold;
    ok(washIn(cu()) === '' && P.gold === g - fee && countItem('ore_cu') === 0 && S.black.wash.length === 1, '交件洗貨不對');
    ok(washOut(0) === '' && S.black.wash.length === 1, '還沒到就取到了');
    S.t += 2 * 1440; ok(washOut(0) === '' && countItem('ore_cu') === 2 && !P.inv[cu()].st, '兩天後取不回洗好的貨');
    out.washed = { fee, price: sellPrice(qian, P.inv[cu()]) }; ok(out.washed.price > 0, '洗過的貨天星分號還是不收');
    // 逾期：八天不取歸黑水
    addItem('ore_cu', 1, 'star'); washIn(P.inv.findIndex(i => i.id === 'ore_cu' && i.st)); S.t += 9 * 1440; markDaily();
    ok(S.black.wash.length === 0, '洗貨逾期沒收走');
    // 淡掉：記號放滿 MARK_FADE 天就沒了，併回乾淨的那疊
    const br = P.inv.find(i => i.id === 'bread' && i.st); br.sd = day() - MARK_FADE; S.black.fd = 0; markDaily();
    ok(!P.inv.some(i => i.st) && countItem('bread') === 2, '記號放久了沒淡掉');

    // ---- 違禁與城門盤查 ----
    P.inv = []; addItem('salt', 20); out.cargo = cargo(); ok(out.cargo.qx === 4, '超量算錯');
    out.gateP = gateCheckP(); ok(out.gateP > 0.1 && out.gateP <= 0.5, '城門查驗機率不對 ' + out.gateP);
    P.inv = []; addItem('salt', 10); addItem('pig_iron', 6); ok(gateCheckP() === 0, '沒超量也查');
    P.inv = []; addItem('salt', 12); addItem('pig_iron', 8);
    const g1 = who('guard_g1'); at(3, 10); P.x = GATE_X; P.y = TOWN[3]; law().insp = S.t;
    for (let i = 0; i < 6 && !S.arrest; i++) { const e = g1; npcTurn(e); }
    ok(S.arrest && law().mode === 'check' && panelEl.textContent.includes('走私'), '差役沒上前盤查違禁 ' + panelEl.textContent.slice(0, 80));
    out.check = panelEl.textContent.slice(0, 200);
    window.__shotCheck = 1;
    return { out, fail };
  });
  const dir = process.argv[2];
  if (dir) { require('fs').mkdirSync(dir, { recursive: true }); await p.waitForTimeout(300); await p.screenshot({ path: path.join(dir, 'check.png') }); }
  const r2 = await p.evaluate(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); }, out = {};
    const who = (id) => S.ents.find(x => x.def === id), at = (d, h) => { S.t = (d - 1) * 1440 + h * 60; };
    const law = () => lawSt(), fresh = () => { P.law = null; P.wanted = 0; P.karma = 0; S.arrest = null; };
    const robbed = () => law().charges.includes('rob') || !!(law().pend && law().pend.c.some(c => c.id === 'rob'));   // 差役親眼看見的，等盤查時才記
    const g1 = who('guard_g1'), w0 = law().w; closePanel(); lawChoose('accept', g1);
    out.after = { salt: countItem('salt'), iron: countItem('pig_iron'), dw: law().w - w0, ch: law().charges };
    ok(countItem('salt') === 0 && countItem('pig_iron') === 0, '盤查沒沒收違禁品');
    ok(Math.round(law().w - w0) === 14 && law().charges.includes('smuggle'), '走私的通緝不是 min(30, 12+0.5×4)');
    fresh(); closePanel();

    // ---- 路上的行商 ----
    at(4, 7); S.road = null; roadSync();
    const ts = S.ents.filter(e => e.def === 'road_trader');
    out.trip = ts.map(e => [e.id, e.x, e.y, !!e.road.guard, e.inv.map(i => i.id + '×' + i.n + ':' + i.st).join(',')]);
    ok(ts.length === 1 && onGuandao(ts[0].x, ts[0].y) && ts[0].inv.length && ts[0].inv.every(i => i.st === 'star'), '07:00 沒有行商從南門出發');
    roadSync(); ok(S.ents.filter(e => e.def === 'road_trader').length === 1, '同一趟出了兩個');
    // 照時間走：一個多小時後走過岔口
    const t1 = ts[0], run = (m) => { for (let i = 0; i < m / 2; i++) { S.t += 2; for (const e of S.ents) if (!e.dead && e.k !== 'mon') npcTurn(e); } };
    P.x = 100; P.y = 20; run(90); out.walked = [t1.x, t1.y]; ok(t1.x < GATE_X - 10, '行商沒照路線走 ' + out.walked);
    // 第二、三趟
    at(4, 11); roadSync(); at(4, 14); roadSync();
    ok(S.road.done.length === 3, '一天沒有三趟 ' + JSON.stringify(S.road));
    at(5, 6); roadSync(); ok(!S.ents.some(e => e.def === 'road_trader'), '走完的行商沒收掉');

    // 買路錢：沒護衛的行商在官道上，要買路錢成功＝劫道（中惡、官道記通緝）
    const mk = (guard) => { S.road = null; at(6, 7.5);   // 07:30：走到官道中段，站崗的差役看不到
      roadSync(); const t = S.ents.find(e => e.def === 'road_trader' && !e.dead); const gd = escortOf(t);
      if (!guard && gd) { S.ents.splice(S.ents.indexOf(gd), 1); t.road.guard = null; }
      if (guard && !gd) { const x = mkNpc(DEF.road_guard); Object.assign(x, { id: t.id + 'g', road: { t0: t.road.t0, dir: 1, boss: t.id } }); t.road.guard = x.id; S.ents.push(x); placeNear(x, t.x, t.y + 1); }
      return t; };
    P.attr.kou = 40; let res = '', tr;
    for (let i = 0; i < 6 && !res.includes('數了'); i++) { S.ents = S.ents.filter(e => !e.road); fresh(); tr = mk(false); P.x = tr.x; P.y = tr.y - 1; const g0 = P.gold; res = roadToll(tr); out.toll = { res, gold: P.gold - g0 }; }
    ok(res.includes('數了') && out.toll.gold >= 8 && out.toll.gold <= 20, '要買路錢沒拿到 8–20 兩 ' + JSON.stringify(out.toll));
    out.tollLaw = { karma: P.karma, w: law().w, ch: law().charges };
    ok(P.karma < 0 && robbed(), '要買路錢沒記劫道 ' + JSON.stringify(out.tollLaw));
    // 有護衛：要買路錢＝護衛上前；打倒護衛，行商丟下貨擔（天星貨），一樣記劫道
    S.ents = S.ents.filter(e => !e.road); fresh(); tr = mk(true); const gd = escortOf(tr);
    P.x = tr.x; P.y = tr.y - 1; P.hp = 999; res = roadToll(tr); ok(gd.st === 'h', '有護衛還能要到買路錢');
    out.guard = { lvl: gd.lvl, hp: gd.mhp };
    for (let i = 0; i < 80 && !gd.down && !gd.dead; i++) { if (mdist(gd, P) > 1) { gd.x = P.x + 1; gd.y = P.y; } playerAttack(gd); endTurn(); P.hp = 999; }
    closePanel(); ok(gd.down || gd.dead, '打不倒護衛');
    blackTick(); const loot = S.gitems.filter(x => x.st === 'star');
    out.fight = { dropped: tr.dropped, loot: loot.map(x => x.id + '×' + x.n), karma: P.karma, ch: law().charges };
    ok(tr.dropped && loot.length > 0, '打倒護衛後行商沒丟下貨擔');
    ok(P.karma < 0 && robbed(), '打護衛劫貨沒記劫道');
    if (loot[0]) { P.x = loot[0].x; P.y = loot[0].y; pickup(); } ok(P.inv.some(i => i.st === 'star'), '撿起的貨沒有天星的記號');
    fresh(); S.ents = S.ents.filter(e => !e.road);

    // ---- 下藥：蒙汗藥下在酒食，迷倒後搜身 ----
    at(7, 10); P.attr.shen = 40; let down = null;
    for (const e of S.ents.filter(x => x.k === 'npc' && !DEF[x.def].guard && !x.dead && DEF[x.def].job !== 'kid' && !DEF[x.def].fence)) {
      addItem('r_mh', 1); P.x = e.x; P.y = e.y + 1; e.gold = 12; drugIt(e); closePanel(); if (e.down && e.down.how === 'drug') { down = e; break; }
    }
    ok(!!down, '下藥迷不倒人');
    if (down) { const g0 = P.gold; searchDown(down); out.drug = { who: down.def, got: P.gold - g0 }; ok(P.gold - g0 > 0, '迷倒後搜不到身'); }
    out.drugDeed = DEED.drug_spiked; ok(DEED.drug_spiked.base === 6 && !DEED.drug_spiked.charge, '下藥被發現的善惡不是舊版的中惡 6');
    fresh();

    // ---- 暗買主：黑攤成交兩次才引薦，夜裡在棚戶窄巷 ----
    at(8, 10); P.inv = []; P.gold = 100; S.cash.heitan_0 = 999; delete S.black.intro; S.black.deals = 0;
    addItem('ore_cu', 3, 'star'); const stall = who('stall_heitan');
    at(8, 22); standSync(); ok(!who('dark_buyer'), '沒引薦就有暗買主');
    at(8, 10); sell(stall, P.inv.findIndex(i => i.st), 1); ok(!S.black.intro, '成交一次就引薦');
    sell(stall, P.inv.findIndex(i => i.st), 1); ok(S.black.intro === 1, '黑攤成交兩次沒引薦暗買主');
    at(8, 12); standSync(); ok(!who('dark_buyer'), '白天也有暗買主');
    at(8, 22); standSync(); const db = who('dark_buyer');
    ok(db && db.x === 94 && db.y === 34 && inTown(db.x, db.y), '夜裡後巷沒有暗買主');
    if (db) {
      const it = P.inv.find(i => i.st); out.dark = { dark: sellPrice(db, it), stall: sellPrice(stall, it) };
      ok(out.dark.dark > out.dark.stall, '暗買主收價沒比黑攤好 ' + JSON.stringify(out.dark));
      addItem('bread', 1); ok(sellPrice(db, P.inv.find(i => i.id === 'bread')) === 0, '暗買主收了麵餅');
      addItem('r_mh', 1); ok(sellPrice(db, P.inv.find(i => i.id === 'r_mh')) > 0 && sellPrice(qian2(), P.inv.find(i => i.id === 'r_mh')) === 0, '蒙汗藥：暗買主不收或一般店收');
      P.x = db.x; P.y = db.y + 1; window.__dark = 1;
    }
    function qian2() { return who('np_baizhu'); }
    return { out, fail };
  });
  if (dir) { await p.evaluate(() => { const db = S.ents.find(x => x.def === 'dark_buyer'); tradePanel(db); }); await p.waitForTimeout(300); await p.screenshot({ path: path.join(dir, 'dark-trade.png') });
    await p.evaluate(() => { closePanel(); }); await p.waitForTimeout(300); await p.screenshot({ path: path.join(dir, 'dark-alley.png') }); }
  const r3 = await p.evaluate(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); }, out = {};
    const who = (id) => S.ents.find(x => x.def === id);
    closePanel();
    // ---- 流浪商人：每天每個地點各自擲、05:00–20:00、大雪不出門、讀檔一樣 ----
    const locs = Object.keys(PED_LOCS).filter(l => pedMap(l) === mapId());   // 灰窯原的四個（腐骨沼的在 swamp.js 驗）
    for (const l of locs) { const [x, y] = PED_LOCS[l]; ok(passable(x, y) && !ROAD[K(x, y)] && areaAt(x, y) && AREA_ID[areaAt(x, y)[0]] === l, '貨郎的站位不在 ' + l); }
    let hit = null;
    for (let d = 1; d <= 400 && !hit; d++) for (const loc of locs) { const t = (d - 1) * 1440 + 600; if (peddlerAt(loc, t)) { hit = { loc, d, t }; break; } }
    ok(!!hit, '四百天裡沒遇過貨郎');
    out.freq = Object.fromEntries(locs.map(l => [l, Array.from({ length: 300 }, (_, d) => peddlerAt(l, d * 1440 + 600)).filter(Boolean).length]));   // 300 天裡 10:00 在的天數
    if (hit) {
      const { loc, d, t } = hit, day0 = (d - 1) * 1440;
      ok(!peddlerAt(loc, day0 + 4 * 60) && !peddlerAt(loc, day0 + 20 * 60 + 30) && peddlerAt(loc, day0 + 5 * 60), '時段不是 05:00–20:00');
      const W = SHL_TIME.weatherAt; SHL_TIME.weatherAt = () => 'blizzard'; ok(!peddlerAt(loc, t), '大雪還出門'); SHL_TIME.weatherAt = W;
      const before = locs.map(l => [peddlerAt(l, t), JSON.stringify(pedStock(l, SHL_TIME.dayOf(t)))]);
      const o = serialize(); loadState(o); const after = locs.map(l => [peddlerAt(l, t), JSON.stringify(pedStock(l, SHL_TIME.dayOf(t)))]);
      ok(JSON.stringify(before) === JSON.stringify(after), '讀檔後貨郎不一樣');
      S.t = t; standSync(); const pe = who('ped_' + loc); out.ped = { loc, d, pos: pe && [pe.x, pe.y], stock: S.shops['ped_' + loc] };
      ok(!!pe && areaAt(pe.x, pe.y) && AREA_ID[areaAt(pe.x, pe.y)[0]] === loc, '貨郎沒站在他那個地點');
      if (pe) {
        // 什麼人都做、不吃議價、兇名 1.8 倍；收購七成、贓物五成、一天 60 兩
        P.wanted = 3; P.karma = -60; ok(canTrade(pe) === '', '通緝、兇名的人貨郎不做 ' + canTrade(pe));
        const wp = SHOPS['ped_' + loc].stock.find(r => r[0] === 'wood'), bp = buyPrice(pe, 'wood');
        out.pedPrice = { base: pedBase('wood'), list: wp[2], buy: bp, kTier: kTier(P.karma) };
        ok(bp === Math.round(Math.round(pedBase('wood') * 1.4) * 1.8 / 1.4 * seasonMult('wood')), '兇名的價不是 1.8 倍 ' + JSON.stringify(out.pedPrice));
        P.karma = 0; P.attr.kou = 40; const bp2 = buyPrice(pe, 'wood'); P.attr.kou = 10; ok(bp2 === buyPrice(pe, 'wood'), '貨郎吃了議價');
        P.inv = []; addItem('hide', 1); addItem('hide', 1, 1); const hc = P.inv.find(i => !i.st), hs = P.inv.find(i => i.st);
        out.pedSell = { clean: sellPrice(pe, hc), stolen: sellPrice(pe, hs) }; ok(out.pedSell.clean > out.pedSell.stolen && out.pedSell.stolen > 0, '貨郎收贓的價不對');
        const w0 = lawSt().w; ok(sell(pe, P.inv.indexOf(hs), 1) === '' && lawSt().w === w0, '貨郎收贓報了官');
        P.wanted = 0; P.x = pe.x; P.y = pe.y + 1; if (!passable(P.x, P.y)) P.y = pe.y - 1;
        window.__ped = pe.id;
      }
      SHL_TIME.weatherAt = () => 'blizzard'; standSync(); ok(!who('ped_' + loc), '大雪貨郎還在'); SHL_TIME.weatherAt = W; standSync();
    }
    // ---- 舊存檔照讀（沒有 S.black、S.road、物品的 sd）----
    const o = JSON.parse(serialize()); delete o.black; delete o.road; delete o.ped; delete o.pedD; o.player.inv.forEach(i => delete i.sd); o.player.inv.push({ id: 'salt', n: 1, st: 1 });
    ok(loadState(JSON.stringify(o)), '舊存檔讀不進來'); S.t += 2; passTime(2); ok(P.inv.find(i => i.st).sd === day(), '舊存檔的贓物沒從今天起算');
    return { out, fail };
  });
  if (dir) {
    await p.evaluate(() => { const pe = S.ents.find(x => x.id === window.__ped); if (pe) { P.x = pe.x - 1; P.y = pe.y; if (!passable(P.x, P.y)) P.x = pe.x + 1; } UI.refresh(); });
    await p.waitForTimeout(400); await p.screenshot({ path: path.join(dir, 'peddler.png') });
    await p.evaluate(() => { const pe = S.ents.find(x => x.id === window.__ped); if (pe) tradePanel(pe); });
    await p.waitForTimeout(300); await p.screenshot({ path: path.join(dir, 'peddler-trade.png') });
    // 路上的行商與護衛
    await p.evaluate(() => { closePanel(); S.ents = S.ents.filter(e => !e.road); S.t = SHL_TIME.wdayOf(S.t) * 1440 + 1440 + 450; S.road = null; roadSync();
      const t = S.ents.find(e => e.def === 'road_trader'); if (!escortOf(t)) { const x = mkNpc(DEF.road_guard); Object.assign(x, { id: t.id + 'g', road: { t0: t.road.t0, dir: 1, boss: t.id } }); t.road.guard = x.id; S.ents.push(x); placeNear(x, t.x, t.y + 1); }
      for (let i = 0; i < 20; i++) { S.t += 2; for (const e of S.ents) if (!e.dead && e.road) npcTurn(e); }
      P.x = t.x - 2; P.y = t.y; UI.refresh(); });
    await p.waitForTimeout(400); await p.screenshot({ path: path.join(dir, 'road.png') });
    await p.evaluate(() => { const t = S.ents.find(e => e.def === 'road_trader'); P.x = t.x - 1; P.y = t.y; if (!passable(P.x, P.y) || entAt(P.x, P.y)) P.y = t.y - 1; interactPanel(t); });
    await p.waitForTimeout(300); await p.screenshot({ path: path.join(dir, 'road-talk.png') });
    // 洗貨
    await p.evaluate(() => { closePanel(); const st = S.ents.find(x => x.def === 'stall_heitan'); P.x = st.x; P.y = st.y + 1; addItem('ore_cu', 2, 'star'); addItem('saber', 1, 1); S.black.wash = [{ id: 'hide', n: 2, ready: SHL_TIME.wdayOf(S.t) + 1, exp: SHL_TIME.wdayOf(S.t) + 8 }]; washPanel(st); });
    await p.waitForTimeout(300); await p.screenshot({ path: path.join(dir, 'wash.png') });
  }
  const res = { r1: r.out, r2: r2.out, r3: r3.out, fail: r.fail.concat(r2.fail, r3.fail) };
  console.log(JSON.stringify(res, null, 1));
  console.log('ERRS', JSON.stringify(errs));
  await b.close();
  if (res.fail.length || errs.length) process.exit(1);
  console.log('black ok');
})();
