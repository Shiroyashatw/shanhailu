// V2-DB 盜墓：窯外墳場的佈置與動線、守墓人；探墳、挖、開棺（善惡）、取物、屍變、回填；天亮發現與報官；買通、歸還；
// 鐵鏟在兩家鋪子；渡口只收墓中物 ×0.65、一天 100 兩；泥脊打聽後走得到古塚；古塚三層、主室要墓主倒下、拿第三件墓主不安；說明頁；存讀檔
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
    const at = (hour, d) => { S.t = (d === undefined ? Math.floor(S.t / 1440) : d) * 1440 + hour * 60; SHL_TIME._force({ wx: 'clear' }); };
    const rest = () => { P.fat = 0; P.sat = 100; P.thirst = 0; P.hp = maxHp(); };
    const W = { k: 'npc' }, said = () => SAYS.map(q => q.el.textContent).join('|');
    rest(); at(10, 2); P.gold = 500; npcSync();

    // 1. 佈置：十六座舊墳、窯邊廬、守墓人；墳、廬門、籬的三個口從南門走得到
    const recs = graveRecs().filter(r => r.kind !== 'bb');
    ok(recs.length === 16 && recs.every(r => [O.GWOOD, O.GSTONE, O.GKID].includes(OB[K(r.x, r.y)])), '舊墳沒立好');
    ok(S.ents.some(e => e.def === GK), '守墓人沒出現');
    const go = (q) => findPath(W, GATE_X, TOWN[3] + 1, q[0], q[1], 40000);
    // 墳：身邊有一格空地走得到（最南一排的墳，南邊就是矮籬；第 38 批鎮的木柵推到籬外之後，不能再從籬外算）
    const lost = recs.filter(r => !DIRS.some(([dx, dy]) => !OB[K(r.x + dx, r.y + dy)] && go([r.x + dx, r.y + dy]))).map(r => [r.x, r.y]).concat([[57, 17], [47, 24], [50, 17], [53, 33]].filter(q => !go(q)));
    ok(!lost.length, '墳場走不到：' + lost.join(' '));
    ok(regionName(52, 25) === '窯外墳場' && regionName(57, 15) === '窯邊廬', '地名不對');
    ok(SHOPS.hy_smith.stock.some(s => s[0] === 'shovel' && s[2] === 20) && SHOPS.dy_smith.stock.some(s => s[0] === 'shovel' && s[2] === 20), '鐵鏟沒在兩家鋪子賣 20 兩');

    // 2. 夜裡（買通了守墓人、沒人在旁）：探墳、挖、細撬、拿兩件、回填
    at(1, 3); gv().bribe = Math.floor((S.t - 720) / 1440); ok(!patrolNow(), '買通了還在巡夜');
    S.ents = S.ents.filter(e => e.k !== 'npc' || e.def === GK); const kp = S.ents.find(e => e.def === GK); kp.x = 58; kp.y = 14;
    addItem('shovel', 1); const r0 = graveOf(53, 30); P.x = 53; P.y = 31;
    ok(digMins(r0) === 120, '有鏟子挖墳不是兩小時：' + digMins(r0));
    graveProbe(r0); ok(r0.rec.probed && r0.rec.loot.length === 3 && /陪葬(寒薄|尋常|豐厚)/.test(said()), '探墳沒說陪葬厚薄'); closePanel(); headClose();
    const t0 = S.t; graveDig(r0); out.dig = { dug: r0.rec.dug, mins: S.t - t0 };
    ok(r0.rec.dug === 1 && S.t - t0 >= 120 && gv().ferry === 1, '挖墳不對 ' + JSON.stringify(out.dig));
    const k0 = P.karma; graveOpen(r0, 'fine'); out.karma = r2(P.karma - k0);
    ok(r0.rec.dug === 2 && out.karma === -6, '細撬有名有姓的墳沒人看見應 −8×1.5×0.5＝−6：' + out.karma);
    ok(PANEL && /棺裡/.test(panelEl.textContent), '開棺後沒出取物面板');
    r0.rec.loot.forEach(it => { if (it.id === 'gold') { it.id = 'relic_lo'; it.n = 1; it.st = 'family'; } });
    for (let i = 0; i < 2; i++) { PANEL.sel = 0; PANEL.on.take.call(PANEL); }
    ok(r0.rec.took === 2 && P.inv.filter(it => it.st === 'family').length >= 1, '拿不到東西或沒記號（有遺屬的墳是遺屬之物）');
    const ents0 = S.ents.length; PANEL.on.close.call(PANEL); ok(r0.rec.rose === 0 || r0.rec.rose === 1, '關上棺沒擲屍變');
    if (r0.rec.rose) ok(S.ents.length > ents0 && S.ents.some(e => e.mon === 'corpse'), '屍變了沒爬出窯屍');
    S.ents = S.ents.filter(e => e.mon !== 'corpse');
    graveFill(r0); npcSync(); ok(r0.rec.dug === 3 && OB[K(53, 30)] === O.GFILL, '回填不對');

    // 3. 屍變一定成：拿三件爬兩具，從坑那格往外
    const r1 = graveOf(48, 29); Object.assign(r1.rec, { dug: 2, took: 3, quick: 1, loot: [] }); const R0 = { ...GV.RISE }; GV.RISE.min = GV.RISE.max = 1;
    graveRise(r1); Object.assign(GV.RISE, R0); out.rise = S.ents.filter(e => e.mon === 'corpse').map(e => [e.x, e.y]);
    ok(out.rise.length === 2 && out.rise.every(([x, y]) => passable(x, y) && mdist({ x, y }, r1) <= 2), '屍變應爬出兩具在坑邊 ' + JSON.stringify(out.rise));
    S.ents = S.ents.filter(e => e.mon !== 'corpse');

    // 4. 天亮：沒回填的被發現、警戒七天；被看見的去報官
    const r2_ = graveOf(50, 20); r2_.rec.dug = 1; gv().rep = S.t - 10; const w0 = P.law.w;
    graveDawn(); ok(r2_.rec.dug === 3 && r1.rec.dug === 3 && gvAlert(), '天亮沒發現挖開的墳');
    ok(P.law.w > w0 && gv().rep === 0, '被看見的天亮沒報官');

    // 5. 白天守墓人看得見：挖到一半被看見停手，記嫌隙
    at(10, 5); npcSync(); const kp2 = S.ents.find(e => e.def === GK); kp2.x = 49; kp2.y = 23; kp2.st = 'n'; kp2.dead = 0;
    const r3 = graveOf(48, 23); P.x = 48; P.y = 24; const g0 = gv().grudge; graveDig(r3);
    ok(r3.rec.dug === 0 && r3.rec.seen && gv().grudge === g0 + 1, '守墓人在旁邊還挖得成，或沒記嫌隙');

    // 6. 守墓人：塞錢（嫌隙小於 2）、把墓中物還回去（加善、消嫌隙）
    gv().grudge = 1; P.x = kp2.x + 1; P.y = kp2.y; interactPanel(kp2); const gold0 = P.gold;
    HEAD.on.bribe.call(HEAD); ok(P.gold === gold0 - 15 && gv().bribe === nightId(), '塞錢不對');
    const n0 = graveGoods().length, kk = P.karma; HEAD.on.ret.call(HEAD);
    ok(n0 > 0 && !graveGoods().length && P.karma > kk && gv().grudge === 0, '歸還不對'); headClose();
    gv().grudge = 2; interactPanel(kp2); const g1 = P.gold; HEAD.on.bribe.call(HEAD); ok(P.gold === g1, '嫌隙 2 還收錢'); headClose();

    // 7. 渡口：知道了才有；17:00–08:00 撐篙人在；只收墓中物 ×0.65、一天行情 100 兩
    at(20, 6); gotoMap('fuzhao', 93, 13); npcSync();
    ok(OB[K(...FERRY.pole)] === O.FPOLE && S.ents.some(e => e.def === 'fz_ferry'), '渡口沒出現');
    const relic = { id: 'relic_mid', n: 1, st: 'tomb' }, plain = { id: 'relic_mid', n: 1 };
    ok(stallBuys(relic, 'fz_ferry') === 0.65 && stallBuys(plain, 'fz_ferry') === 0, '渡口收的價不對');
    ok(stallLeft('fz_ferry', relic) === 4, '一天 100 兩：銅鏡 24 應收 4 件 ' + stallLeft('fz_ferry', relic));
    stallSold('fz_ferry', relic, 3); ok(stallLeft('fz_ferry', relic) === 1, '賣了 3 件剩不對');
    at(10, 7); npcSync(); ok(!S.ents.some(e => e.def === 'fz_ferry'), '白天撐篙人還在');

    // 8. 泥脊：沒打聽前走不到古塚；打聽後走得到
    const W2 = { k: 'npc' }; gotoMap('fuzhao', 99, 50);
    const before = !!findPath(W2, 99, 50, ...GZ.out, 40000);
    at(10, 7); const fk = S.ents.find(e => e.def === 'fz_keeper'); gv().ridge = 0;
    if (fk) { interactPanel(fk); HEAD.on.info.call(HEAD); headClose(); } else ridgeKnow();
    out.ridge = { before, after: !!findPath(W2, 99, 50, ...GZ.out, 40000), known: gv().ridge };
    ok(gv().ridge && out.ridge.after, '打聽後還是走不到古塚 ' + JSON.stringify(out.ridge));
    ok(OB[K(...GZ.door)] === O.TBARROW && OB[K(...GZ.stele)] === O.TSTELE, '古塚外觀沒立好');

    // 9. 古塚：三層都進得去；主室要墓主倒下；拿到第三件墓主不安；只算一次盜墓
    rest(); P.x = GZ.out[0]; P.y = GZ.out[1];
    for (const f of [1, 2, 3]) { tombEnter(f); ok(mapId() === 'tomb' + f && passable(P.x, P.y), '第 ' + f + ' 層進不去'); }
    const F3 = tombLayout(3), rm = F3.rooms.find(q => q.k === 'slot'), sk = chestK(rm);
    ok(OB[sk] === O.TSLOT && slotKind(rm) === 'main', '主室沒有槨');
    ODEF[O.TSLOT].use(sk % MW, (sk / MW) | 0, sk); ok(!PANEL && /墓主還守/.test(said()), '墓主沒倒下就碰得到槨'); closePanel();
    S.ents.filter(e => e.boss).forEach(e => { e.dead = 1; });
    const kt = P.karma, u0 = tombSt().u; ODEF[O.TSLOT].use(sk % MW, (sk / MW) | 0, sk);
    for (let i = 0; i < 3; i++) { PANEL.sel = 0; PANEL.on.take.call(PANEL); }
    out.tomb = { karma: r2(P.karma - kt), u: tombSt().u, left: tombSt().slots.main.length };
    ok(out.tomb.karma === -1 && tombSt().u === u0 + 1 && out.tomb.left === 1, '古塚主室不對 ' + JSON.stringify(out.tomb)); closePanel();
    dunRecall(); ok(mapId() === 'fuzhao' && P.x === GZ.out[0], '從古塚回不到地面');

    // 10. 說明頁有「盜墓」；存讀檔還在；舊存檔沒有 S.grave 也補得上
    helpPanel(); ok([...panelEl.querySelectorAll('.tab')].some(t => t.textContent === '盜墓'), '說明沒有盜墓頁'); closePanel();
    save(); loadState(localStorage.getItem(SAVE_KEY)); ok(S.v === 3 && S.grave.ridge === 1 && S.grave.yard[10].dug === 3, '讀檔後盜墓狀態不見');
    delete S.grave; ok(gv().yard.length === 16 && gv().grudge === 0 && S.shops.fz_ferry, '舊存檔補不上');
    return { out, fail };
  });
  console.log(JSON.stringify(r.out));
  console.log('ERRS', JSON.stringify(errs.slice(0, 5)));
  if (r.fail.length || errs.length) { console.log('FAIL\n' + r.fail.join('\n')); process.exit(1); }
  console.log('grave ok');
  await b.close();
})();
