// V2-TB 南山・招搖鎮：黑水南渡搭海船到招搖港（十二個時辰、四十兩）、十四個人與店、行情牌樓（只收外地特產、收價比別處好、每天浮動）、
// 天星託運（送到黑水渡、奇肱國的天星管事取、存讀檔還在）、祝餘（一天不餓）、迷穀林（沒花轉回林口、帶花走得進去；大霧不迷路）、
// 狌狌（放酒、偷東西、帶路）、鹿蜀（靠近就跑、留鬃）、鬼市（晚潮才開、收贓價好、黑水聲望才買得到、搬私銅）、小活（交祝餘、收網）、望海石、
// 三種敵人打十手沒有 NaN、客店、說明頁、搭船回黑水、存讀檔。
// 用法：node v2/tests/zhaoyao.js [截圖資料夾]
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
    const npc = (id) => S.ents.find(e => e.def === id);
    const acts = (e) => talkOpts(e, 0, 0).map(o => o.act);
    P.fat = 0; P.sat = 100; P.hp = 80;

    // 1. 黑水南渡：船解開了、多一個往南山的船老大；往招搖港十二個時辰、四十兩
    gotoMap('heishui', 59, 72); at(7, 'clear'); P.gold = 200;
    const hs = objHint(K(61, 73)); ok(hs && hs.act === '搭渡船' && !hs.off, '黑水南渡的船撞上去不是搭渡船 ' + JSON.stringify(hs));
    ok(npc('zy_hsboat') && acts(npc('zy_hsboat')).includes('ferry'), '黑水南渡沒有船老大或頭上沒有搭渡船');
    ok(/招搖/.test(SIGNS[K(60, 74)] || ''), '南渡的牌子沒改');
    ok(ferryNo('hs', 'zy') === '' && ferryNo('hw', 'zy') === '這裡沒有船去，要轉船', '渡口能不能去不對 ' + ferryNo('hs', 'zy'));
    window.FERRY_FORCE = 'calm'; const t0 = S.t, g0 = P.gold, L = ferryLeg('hs', 'zy');
    ok(ferryGo('hs', 'zy'), '搭不上往招搖的船');
    out.ride = { map: mapId(), at: [P.x, P.y], mins: S.t - t0, paid: g0 - P.gold };
    ok(mapId() === 'zhaoyao' && P.x === 101 && P.y === 45 && S.t - t0 === L.hours * 60 && g0 - P.gold === L.fare && L.hours === 12 && L.fare === 40, '搭船到招搖港不對 ' + JSON.stringify(out.ride));

    // 2. 圖：十四個人、大區、特產有圖示、地點名、第一次來記見聞、屋子、西緣的路
    const ids = S.ents.filter(e => e.k === 'npc' && /^zy_/.test(e.def)).map(e => e.def);
    out.npcs = ids.length; ok(ids.length === 14, '招搖鎮的人數不對 ' + ids);
    const M = MAPS.zhaoyao; ok(M.region === 'nanshan' && M.exits.length === 1 && M.exits[0].to === 'zhennan' && M.spec.length >= 7 && M.spec[0] === 'zy_gui', '圖的設定不對');
    const all = ['zy_gui', 'zy_wine', 'zy_zhuyu', 'zy_migu', 'zy_salt', 'zy_scallop', 'zy_shell', 'zy_mane', 'zy_copper', 'zy_hook', 'zy_sachet'];
    for (const id of all) ok(ITEMS[id] && ITEMS[id].ic && SHL_ICONS.raw(ITEMS[id].ic), id + ' 沒有圖示');
    out.region = [[90, 44], [60, 41], [79, 63], [12, 12], [25, 14], [34, 18], [40, 7], [80, 13], [30, 25], [52, 70]].map(([x, y]) => regionName(x, y).split('・')[1] || regionName(x, y));
    ok(out.region.join() === '招搖港,招搖鎮,後碼頭倉房,迷穀林,迷穀林口,祝餘草坡,望海石,長右村,招搖山,南灘', '地點名不對 ' + out.region);
    zhaoyaoTick(); ok(S.codex && S.codex.includes('c_zy_town'), '第一次來沒記見聞');
    ok(ZY_BLD.every(b => BIN[K(b.x + 1, b.y + 1)] === BIDX[b.id]), '屋子裡不對');
    ok(ROAD[K(0, 40)] && /鎮南城/.test(SIGNS[K(2, 39)] || ''), '西緣往鎮南城的路或路牌不對');

    // 3. 店：魚市買乾貝（價錢照 buyPrice）、酒鋪買招搖陳桂
    peace(); at(10, 'clear'); P.gold = 500;
    const fish = npc('zy_fish'), fi = S.shops.zy_fish.findIndex(s => s.id === 'zy_scallop'), fp = buyPrice(fish, 'zy_scallop'), g1 = P.gold;
    ok(fi >= 0 && buy(fish, fi, 1) === '' && countItem('zy_scallop') === 1 && g1 - P.gold === fp, '魚市買乾貝不對 ' + fp);
    const wine = npc('zy_wine'), wi = S.shops.zy_wine.findIndex(s => s.id === 'zy_wine');
    ok(wi >= 0 && buy(wine, wi, 3) === '' && countItem('zy_wine') === 3, '酒鋪買不到招搖陳桂');

    // 4. 行情牌樓：只收外地特產（本地的不收、贓物不收）、比一般店的收價高、每天浮動；面板開得起來
    const cr = npc('zy_crier'); ok(acts(cr).includes('zy_board'), '唱價的頭上沒有看牌樓');
    ok(buysMult('zy_board', { id: 'zy_gui', n: 1 }) === 0, '牌樓收了本地特產');
    ok(buysMult('zy_board', { id: 'qg_jade', n: 1, st: 1 }) === 0, '牌樓收了贓物');
    ok(buysMult('zy_board', { id: 'qg_jade', n: 1 }) === 1 && buysMult('zy_board', { id: 'qg_gear', n: 1 }) === 1, '牌樓不收奇肱的特產');
    const jp = sellPrice(cr, { id: 'qg_jade', n: 1 }), want = Math.floor(ITEMS.qg_jade.v * priceBonus() * farMult('qg_jade') * VG.BOARD * ZYC.board * zyFloat('haiwai') * seasonMult('qg_jade'));
    out.jade = [jp, want, farMult('qg_jade')]; ok(Math.abs(jp - want) <= 1 && farMult('qg_jade') > 1, '牌樓的收價不對 ' + out.jade);
    const fl = []; for (let d = 0; d < 30; d++) fl.push(zyFloat('haiwai', d)); ok(Math.min(...fl) >= 0.85 && Math.max(...fl) <= 1.25 && new Set(fl.map(v => v.toFixed(2))).size > 5, '浮動不對');
    addItem('qg_jade', 2); const g2 = P.gold, ji = P.inv.findIndex(i => i.id === 'qg_jade'); ok(sell(cr, ji, 1) === '' && P.gold - g2 === jp, '牌樓賣文玉不對');
    zyBoard(); ok(PANEL && /行情牌樓/.test(panelEl.textContent) && /海外/.test(panelEl.textContent) && /北山/.test(panelEl.textContent) && !/>南山</.test(panelEl.innerHTML), '牌樓面板不對'); out.board = zyBoardRows().map(x => x.n + ':' + x.p.join('/')).join(' '); closePanel();
    ok(objHint(K(55, 36)) && objHint(K(55, 36)).act === '看行情', '撞牌樓不是看行情');

    // 5. 託運：挑貨、付錢、貨從背包拿走；到了天數去黑水渡的天星管事取；存讀檔還在（見最後）
    const st0 = repOf('star'); addItem('zy_salt', 6); const salt = P.inv.find(i => i.id === 'zy_salt'), sc = zyShipFee('heishui', 6), g3 = P.gold;
    ok(acts(npc('zy_star')).includes('zy_ship'), '天星掌櫃頭上沒有託運');
    zyShipPanel(); ok(PANEL && /天星託運/.test(panelEl.textContent), '託運面板沒開'); PANEL.on.pick(String(P.inv.indexOf(salt))); PANEL.on.send('heishui'); closePanel();
    ok(!countItem('zy_salt') && P.gold === g3 - sc && S.zy.ship.length === 1 && S.zy.ship[0].ready >= day() + 2, '託運不對 ' + JSON.stringify(S.zy.ship));
    ok(repOf('star') === st0 + 1, '託運沒給天星聲望');
    addItem('zy_hook', 1); ok(!zyShipOk(P.inv.find(i => i.id === 'zy_hook')), '裝備也能託');
    // 再託一批往奇肱國（留到存讀檔後看）
    addItem('zy_scallop', 3); zyShipSend('qigong', [P.inv.find(i => i.id === 'zy_scallop')]); ok(S.zy.ship.length === 2 && S.zy.ship[1].to === 'qigong', '往奇肱國託不了');

    // 6. 祝餘：吃了一天不餓
    addItem('zy_zhuyu', 1); P.sat = 20; useItem(P.inv.findIndex(i => i.id === 'zy_zhuyu')); ok(P.sat === 100 && S.zy.full > S.t, '吃祝餘沒飽');
    passTime(8 * 60, {}); ok(P.sat >= 99, '吃了祝餘八個時辰還是餓了 ' + P.sat);

    // 7. 迷穀林：沒花轉回林口；帶花走得進去；大霧不迷路
    peace(); at(10, 'clear'); P.inv = P.inv.filter(i => i.id !== 'zy_migu');
    go(16, 19); for (let i = 0; i < ZYC.lost; i++) zyMiguStep();
    ok(P.x === ZY_MOUTH[0] && P.y === ZY_MOUTH[1], '沒帶迷穀花沒被轉回林口 ' + P.x + ',' + P.y);
    addItem('zy_migu', 1); go(16, 19); for (let i = 0; i < 20; i++) zyMiguStep(); ok(P.x === 16 && P.y === 19, '帶著迷穀花還是被轉回去');
    const tl = S.t; wxLost(); ok(S.t === tl, '帶著迷穀花在大霧裡還是迷路了');
    ok(Object.keys(NODE_AT).some(k => NODE_AT[k].o === O.GN_ZY_MIGU) && Object.keys(NODE_AT).some(k => NODE_AT[k].o === O.GN_ZY_ZHUYU), '採集點沒有迷穀花或祝餘');

    // 8. 狌狌：放酒、等半個時辰；偷東西的那回少一樣、酒罈沒了；帶路的那回跟著走到鹿蜀谷
    peace(); go(ZY_JAR_AT[0], ZY_JAR_AT[1] + 2); const w0 = countItem('zy_wine');
    ODEF[O.ZY_JAR].use(); ok(countItem('zy_wine') === w0 - 1 && S.zy.jar >= 0 && OVAR[K(...ZY_JAR_AT)] === 1, '放不了酒');
    window.ZY_FORCE = { steal: true }; const n0 = P.inv.reduce((a, i) => a + i.n, 0); passTime(ZYC.xing.wait + 2, {}); zhaoyaoTick();
    ok(P.inv.reduce((a, i) => a + i.n, 0) === n0 - 1 && !zyXing() && countItem('zy_migu') === 1, '狌狌沒偷東西或偷了迷穀花');
    window.ZY_FORCE = { steal: false }; ODEF[O.ZY_JAR].use(); passTime(ZYC.xing.wait + 2, {}); zhaoyaoTick();
    ok(zyXing() && objHint(K(...ZY_JAR_AT)).act === '跟狌狌走', '狌狌沒出來或沒說帶路');
    ok(S.codex.includes('c_zy_xing'), '狌狌沒進見聞');
    zyFollow(); ok(Math.abs(P.x - ZY_GLADE[0]) <= 3 && Math.abs(P.y - ZY_GLADE[1]) <= 3 && !zyXing(), '狌狌沒帶到鹿蜀谷 ' + P.x + ',' + P.y);
    window.ZY_FORCE = null;

    // 9. 鹿蜀：靠近就跑、留下鬃毛；撿得起來；隔天不在
    S.zy.lushu = -9; ok(zyLushuHere(), '鹿蜀不在');
    go(ZY_GLADE[0] + 2, ZY_GLADE[1] + 1); zyLushuStep(); ok(!zyLushuHere() && S.zy.mane && OB[K(...ZY_GLADE)] === O.ZY_MANE && S.codex.includes('c_zy_lushu'), '鹿蜀沒跑或沒留鬃毛');
    ODEF[O.ZY_MANE].use(); ok(countItem('zy_mane') === 1 && !OB[K(...ZY_GLADE)], '撿不起鬃毛');
    nextDay(10); ok(!zyLushuHere(), '鹿蜀隔天就回來了');

    // 10. 鬼市：白天門閂著、店不開；晚潮開；贓物收價比一般好；黑水聲望不夠買不到好貨；搬私銅
    peace(); at(12, 'clear'); go(78, 57);
    ok(lockFor(K(78, 58)) === 9, '白天倉房的門沒閂');
    const gh = npc('zy_ghost'); ok(/潮/.test(canTrade(gh)), '白天鬼市也開 ' + canTrade(gh));
    at(21, 'clear'); ok(lockFor(K(78, 58)) !== 9 && canTrade(gh) === '', '晚上鬼市沒開 ' + canTrade(gh));
    const stl = { id: 'zy_shell', n: 1, st: 1 }, clean = { id: 'zy_shell', n: 1 };
    const sp1 = sellPrice(gh, stl); out.ghost = [sp1, sellPrice(gh, clean)]; ok(sp1 > 0 && sellPrice(gh, clean) > 0, '鬼市不收 ' + out.ghost);
    const cut = SELL_MULTS.reduce((m, f) => m * f(gh, stl), 1) / SELL_MULTS.reduce((m, f) => m * f(gh, clean), 1); ok(cut >= ZYC.ghostCut - 1e-9, '鬼市收贓沒加價 ' + cut);
    hsS().rep = 0; const si = S.shops.zy_ghost.findIndex(s => s.id === 'shadow'); ok(si >= 0 && /黑水聲望 8/.test(buy(gh, si, 1)), '聲望 0 也買得到影行藥水');
    hsS().rep = 8; P.gold = 400; ok(buy(gh, S.shops.zy_ghost.findIndex(s => s.id === 'shadow'), 1) === '' && countItem('shadow') >= 1, '聲望 8 買不到影行藥水');
    const ci = S.shops.zy_ghost.findIndex(s => s.id === 'zy_copper'); ok(ci >= 0 && buy(gh, ci, 1) === '' && countItem('zy_copper') === 1, '買不到私銅');
    const hr = hsRep(), sr = repOf('star'), g5 = P.gold; zySmug(); ok(hsRep() === hr + 2 && P.gold === g5 + ZYC.smug.pay && S.zy.smug === day(), '搬私銅不對');
    ok(repOf('star') === Math.max(0, sr - 1), '搬私銅天星沒扣');

    // 11. 小活：交祝餘、收網、望海石
    nextDay(7); SHL_TIME._force({ wx: 'clear', ev: null }); peace(); addItem('zy_zhuyu', 3); const g6 = P.gold; zyHerbGive(); ok(P.gold === g6 + ZYC.herb.pay && !countItem('zy_zhuyu'), '交祝餘不對');
    ok(/今天/.test(zyHerbGive()), '同一天還能交');
    const g7 = P.gold, sc0 = countItem('zy_scallop'); go(84, 14); zyNet(); ok(P.gold === g7 + ZYC.net.pay && countItem('zy_scallop') === sc0 + 2, '收網不對');
    zyStone(); ok(S.zy.view && PANEL && S.codex.includes('c_zy_stone'), '望海石看不了'); closePanel();

    // 12. 敵人：三種都打得出、打十手生命不是 NaN；海盜夜裡才出來
    peace(); P.hp = 400; out.foes = {};
    for (const m of ['zy_turtle', 'zy_pirate', 'zy_bees']) {
      go(60, 66); const e = spawnFoe(m, 61, 66); e.x = 61; e.y = 66; e.aw = 1; let nan = false;
      for (let i = 0; i < 10 && !e.dead; i++) { playerAttack(e); foeAct(e); if (isNaN(e.hp) || isNaN(P.hp)) nan = true; P.hp = 400; }
      out.foes[m] = e.dead ? 'dead' : e.hp; ok(!nan && FOE_SPR[m], m + ' 打起來有 NaN 或沒有圖'); e.dead = 1;
    }
    ok(ZY_LAIRS.find(l => l.m === 'zy_pirate').night === 1, '海盜不是夜裡出來');
    ok(SHL_LORE.CODEX.c_zy_turtle.cat === '異獸' && SHL_LORE.CODEX.c_zy_lushu.cat === '異獸' && SHL_LORE.CODEX.c_zy_xing.cat === '異獸', '異獸沒進見聞');

    // 13. 客店、說明頁、大地圖、海霧
    at(22); go(54, 47); P.gold = 50; ok(fzLodge(npc('zy_inn')) && P.gold === 50 - lodgeCost(ZYC.lodge) && hour() >= 5 && hour() <= 8, '客店住不了 ' + hour());
    let big = ''; try { big = bigMapURL(); } catch (e) { fail.push('大地圖丟錯 ' + e.message); }
    ok(big && big.length > 1000, '大地圖畫不出來');
    ok(helpPages().some(x => x && x[0] === '招搖鎮') && HELP_LEAD['招搖鎮'], '說明頁沒有招搖鎮');
    at(6, 'clear'); window.ZY_FORCE = { fog: true }; out.fog = SHL_TIME.weatherHere(S.t); window.ZY_FORCE = { fog: false }; out.fog += '/' + SHL_TIME.weatherHere(S.t); window.ZY_FORCE = null;
    ok(out.fog === 'fog/clear', '清早的海霧不對 ' + out.fog);

    // 14. 搭船回黑水南渡：取託運的貨（到了天數）
    peace(); nextDay(7); SHL_TIME._force({ wx: 'clear', ev: null }); go(101, 45); P.gold = 200; P.sat = 100; P.hp = maxHp(); P.fat = 0;
    const zh = objHint(K(100, 46)); ok(zh && zh.act === '搭渡船' && !zh.off, '招搖港的船撞上去不是搭渡船 ' + JSON.stringify(zh));
    window.FERRY_FORCE = 'calm'; ok(ferryGo('zy', 'hs') && mapId() === 'heishui' && P.x === 59 && P.y === 72, '搭不回黑水南渡');
    const hstar = npc('hs2_star'); S.t = Math.max(S.t, (S.zy.ship[0].ready) * 1440 + 9 * 60);
    ok(acts(hstar).includes('zy_take'), '黑水的天星管事頭上沒有取貨');
    zyShipTake('heishui'); ok(countItem('zy_salt') === 6 && S.zy.ship.length === 1, '在黑水渡取不到託運的鹽 ' + countItem('zy_salt'));
    at(7, 'clear'); ok(ferryGo('hs', 'zy') && mapId() === 'zhaoyao', '搭不回招搖');
    // 陸路：西緣 ↔ 鎮南城南門，來回各 6 小時（主線接的）
    { const t0 = S.t; exitGo(exitAt(0, 40)); ok(mapId() === 'zhennan' && S.t - t0 >= 360 && P.x === 56 && P.y >= MH - 3, '走不到鎮南城南門 ' + [mapId(), P.x, P.y]);
      exitGo(exitAt(56, MH - 1)); ok(mapId() === 'zhaoyao' && P.x <= 2 && P.y === 40, '從鎮南城回不來 ' + [mapId(), P.x, P.y]); }
    window.FERRY_FORCE = null; peace(); go(54, 47); save();
    return { fail, out };
  });
  await p.reload(); await p.waitForTimeout(500);
  const r2 = await p.evaluate(() => { closePanel(); const okk = loadState(localStorage.getItem(SAVE_KEY)); zhaoyaoTick();
    return { okk, map: mapId(), at: [P.x, P.y], npcs: S.ents.filter(e => e.k === 'npc' && /^zy_/.test(e.def)).length, ship: S.zy && S.zy.ship.length, to: S.zy && S.zy.ship[0] && S.zy.ship[0].to, view: S.zy && S.zy.view, mane: countItem('zy_mane') }; });
  if (!(r2.okk && r2.map === 'zhaoyao' && r2.at[0] === 54 && r2.at[1] === 47 && r2.npcs === 14 && r2.ship === 1 && r2.to === 'qigong' && r2.view && r2.mane === 1)) r.fail.push('讀檔後不對 ' + JSON.stringify(r2));
  if (SHOT) {   // 截圖：港（白天）、鎮（白天、夜裡）、牌樓面板、鬼市（夜）、招搖山與狌狌、迷穀林與鹿蜀、長右村、敵人、物品圖示、全圖（春、秋）
    const shot = async (name, fn, arg) => { await p.evaluate(fn, arg); await p.waitForTimeout(450); await p.screenshot({ path: `${SHOT}/${name}.png` }); };
    const place = (a) => { closePanel(); P.x = a[0]; P.y = a[1]; P._path = null; P.sat = 100; P.hp = maxHp(); S.t = Math.floor(S.t / 1440) * 1440 + a[2] * 60; SHL_TIME._force({ wx: 'clear' }); outBack(S.t - 1); P.x = a[0]; P.y = a[1]; for (const e of S.ents) if (e.k === 'mon' && !a[3]) e.dead = 1; UI.refresh(); };
    await shot('port_day', place, [92, 44, 10]);
    await shot('town_day', place, [60, 40, 11]);
    await shot('town_night', place, [62, 41, 22]);
    await shot('board', () => { closePanel(); zyBoard(); });
    await shot('ghost_night', place, [79, 61, 22]);
    await shot('mount_xing', (a) => { closePanel(); P.x = a[0]; P.y = a[1]; S.t = Math.floor(S.t / 1440) * 1440 + 600; SHL_TIME._force({ wx: 'clear', ev: null }); S.zy.xing = { until: S.t + 120 }; OVAR[K(...ZY_JAR_AT)] = 1; UI.refresh(); }, [36, 22]);
    await shot('migu_lushu', (a) => { closePanel(); P.x = a[0]; P.y = a[1]; S.zy.lushu = -9; UI.refresh(); }, [16, 15]);
    await shot('village', place, [80, 13, 8]);
    await shot('foes', () => { closePanel(); P.x = 66; P.y = 67; P._path = null; ['zy_turtle', 'zy_pirate', 'zy_bees'].forEach((m, i) => { const e = spawnFoe(m, 0, 0); e.x = 63 + i * 2; e.y = 66; e.aw = 1; }); UI.refresh(); });
    await shot('icons', () => { closePanel(); const ids = ['zy_gui', 'zy_wine', 'zy_zhuyu', 'zy_migu', 'zy_salt', 'zy_scallop', 'zy_shell', 'zy_mane', 'zy_copper', 'zy_hook', 'zy_sachet'];
      openPanel({ render() { return { title: '招搖鎮的物品', body: '<div style="display:flex;flex-wrap:wrap">' + ids.map(id => `<div style="display:inline-block;margin:6px;text-align:center"><img src="${icoURL(id)}" style="width:64px;image-rendering:pixelated"><br>${ITEMS[id].n}</div>`).join('') + '</div>' }; } }); });
    await shot('bigmap', () => { closePanel(); openPanel({ render() { return { title: '招搖鎮', cls: 'wide map', body: `<img class="bigmap" src="${bigMapURL()}">` }; } }); });
  }
  console.log(JSON.stringify(r.out));
  console.log('ERRS', JSON.stringify(errs.slice(0, 8)));
  const fail = r.fail.concat(errs);
  console.log(fail.length ? 'FAIL ' + JSON.stringify(fail, null, 1) : 'zhaoyao ok');
  await b.close();
  process.exit(fail.length ? 1 : 0);
})();
