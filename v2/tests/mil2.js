// V2-KA 從軍的暗面與獸潮委託：討伐單、拆箱倒賣（黑攤七成、報遭劫、記號物被沒收）、謊報守線、期滿對帳面板、通敵（接頭人、守方 −0.3、事發死罪）、
// 調防（點卯改地方）、營裡的人死了補位、刁難多收與謊報查貨、擊退獸潮的委託、守軍自衛失敗的受創日（瓦礫、包紮、貨架、客棧、城況）、獸潮藥水 ×1.5、存讀檔
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents);
  const r = await p.evaluate(() => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const at = (hour, d) => { S.t = (d === undefined ? Math.floor(S.t / 1440) : d) * 1440 + hour * 60; SHL_TIME._force({ wx: 'clear' }); };
    const who = (id) => S.ents.find(e => e.def === id && !e.dead);
    const near = (x, y) => { for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1], [1, 1], [-1, 1]]) if (passable(x + dx, y + dy) && !entAt(x + dx, y + dy)) { P.x = x + dx; P.y = y + dy; return; } };
    const X = () => S.mil;
    P.fat = 0; P.sat = 80; P.hp = maxHp(); at(10, 2); P.gold = 500; P.karma = 0;
    exitGo(MAPS.wild.exits.find(e => e.to === 'guandao')); at(10); outBack(S.t); mapTick();
    ok(mapId() === 'guandao', '沒到官道');
    milJoin(); facRep('dawn', 30); X().orders = 1; milEnlist(); ok(dawnIn() && X().rank === 1, '沒入伍');
    out.v = X()._v;

    // 1. 營裡的人是職位
    ok(['np_huo', 'np_suanpan', 'np_wen', 'np_xiaoman'].every(id => SEAT[id] && SEAT[id].town === 'duyin' && S.npc.seats[id]), '營裡的人沒有職位');

    // 2. 軍令牌的討伐單：三張、揭下、打完交
    P.x = 76; P.y = 24; interactObj(76, 25);
    ok(PANEL && panelEl.textContent.includes('討伐單') && kaPx().filter(q => q.status === 'open').length === 3, '軍令牌沒有三張討伐單');
    const q = kaPx()[0]; panelEl.querySelector(`[data-act="pxt"][data-arg="${q.id}"]`).click();
    ok(q.status === 'active', '揭不下討伐單');
    for (let i = 0; i < q.need; i++) { const f = spawnFoe(q.enemy, 66, 41); killEnt(f, P); }
    ok(q.status === 'done', '討伐單打完沒辦完 ' + q.prog);
    renderPanel(); const g0 = P.gold, rp0 = repOf('dawn'); panelEl.querySelector(`[data-act="pxc"][data-arg="${q.id}"]`).click();
    ok(q.status === 'claimed' && P.gold > g0 && repOf('dawn') - rp0 === 2, '交討伐單不對');
    closePanel();

    // 3. 拆箱倒賣：營裡不能拆；營外撞騾車拆箱，貨帶軍記；黑攤收七成；報遭劫算謊報、查出
    ordTake('convoy'); const cart = who('px_cart'); ok(cart && !kaCartCan(cart), '營裡也能拆箱');
    cart.x = 70; cart.y = 29; near(cart.x, cart.y);
    interactPanel(cart); ok(HEAD && HEAD.on.ka_unpack, '騾車頭上沒有拆箱');
    HEAD.on.ka_unpack.call(HEAD);
    ok(X().ord.opened && !who('px_cart') && P.inv.some(i => i.id === 'ration' && i.st === 'jemb' && i.n === 6) && P.inv.some(i => i.id === 'blade_short' && i.st === 'jemb'), '拆箱的貨不對');
    stirSync(); ok(OB[K(70, 29)] === O.KA_CRATE, '路邊沒有撬開的箱子');
    ok(stallBuys({ id: 'ration', st: 'jemb' }, 'heitan_0') === 0.7 && stallBuys({ id: 'pot_hp', st: 'jemb' }, 'heitan_0') === BLACK.stall, '黑攤收軍需的倍率不對');
    window.KA_FORCE = { emb: 1 }; const k0 = P.karma, w0 = lawSt().w;
    P.x = 76; P.y = 24; interactObj(76, 25); ok(panelEl.querySelector('[data-act="lost"]'), '拆了箱的軍令沒有報遭劫'); panelEl.querySelector('[data-act="lost"]').click(); closePanel();
    ok(!X().ord && X().lies === 1 && P.karma < k0 && lawSt().w > w0, '報遭劫被查出不對 ' + [X().lies, P.karma, lawSt().w]);
    out.led = X().led.map(l => l.t + ':' + l.k);
    // 記號物被盤查沒收：也算查出
    const k1 = P.karma; confiscate(); ok(!P.inv.some(i => i.st === 'jemb') && P.karma < k1, '記號物被沒收沒有查出');
    clearW(0); P.karma = 0;

    // 4. 謊報守線：中評報成上評（聲望照上評、沒賞銀）
    X().line = { st: 'on', wave: 3 }; const g1 = P.gold, rp1 = repOf('dawn');
    lineEnd(2, 0); ok(HEAD && HEAD.kind === 'obj' && HEAD.title === '報功' && HEAD.opts.length === 2, '守線沒有報功的選單');
    headDo('c', 1); ok(X().lies === 2 && P.gold === g1 && Math.round(repOf('dawn') - rp1) === 5 && X().line.st === 'done' && X().ldef === MIL.LINE.def[2], '謊報守線不對 ' + [X().lies, P.gold - g1, repOf('dawn') - rp1]);

    // 5. 期滿對帳：查出謊報，降一階、罰餉；帳本面板一筆一筆，問題那行蓋「不符」
    X().rank = 2; window.KA_FORCE = { audit: 1 }; X().termStart = mDay() - 30; at(10); S.t += 1440; milTick();
    ok(X().due && X().rank === 1 && X().aud && X().aud.hit.lie && X().lies === 0 && !X().led.length && X().fine >= 1, '期滿對帳不對 ' + JSON.stringify(X().aud && X().aud.hit));
    const bai = who('px_bai'); near(bai.x, bai.y); milPanel(bai);
    ok(PANEL && panelEl.textContent.includes('期滿對帳') && panelEl.textContent.includes('不符') && panelEl.textContent.includes('謊報'), '對帳面板不對');
    panelEl.querySelector('[data-act="ok"]').click(); ok(PANEL && panelEl.textContent.includes('破曉軍團') && X().aud.seen, '看完帳沒回從軍面板');
    closePanel(); milRenew(); window.KA_FORCE = {};

    // 6. 通敵：夜裡營東的提燈人；賣情報；下一波獸潮守方 −0.3；事發死罪
    window.KA_FORCE = { live: 1 }; at(21); mapTick(); tickPlayer({});
    const spy = who('ka_spy'); ok(spy && Math.abs(spy.x - KA_SPY[0]) + Math.abs(spy.y - KA_SPY[1]) <= 2, '夜裡營外沒有接頭人');
    near(spy.x, spy.y); interactPanel(spy); ok(HEAD && HEAD.on.ka_sell && talkOpts(spy, 0)[0].act === 'ka_sell', '接頭人沒有賣情報');
    const g2 = P.gold; HEAD.on.ka_sell.call(HEAD);
    ok(P.gold - g2 === 60 && X().treason && P.karma < 0 && spy._go, '賣情報不對');
    at(10); tickPlayer({});

    // 7. 獸潮：開始時灰窯鎮衙的榜貼一張；藥水 ×1.5；沒殺滿、守軍擋不住（通敵讓機率降）→ 受創；通敵事發
    exitGo(MAPS.guandao.exits.find(e => e.to === 'wild')); outBack(S.t); mapTick(); ok(onWild(), '沒回灰窯原');
    const d = day(); S.tide = { next: d, start: 0, end: 0 };
    const pot0 = seasonMult('pot_hp'); tideDawn(d, true);
    ok(tideOn() && kaTideCard() && kaTideCard().status === 'active' && boardQuests().includes(kaTideCard()), '獸潮沒貼委託 ' + JSON.stringify(S.tide));
    ok(Math.abs(seasonMult('pot_hp') / pot0 - 1.5) < 1e-6, '獸潮藥水沒有 ×1.5');
    const wf = spawnFoe('wolf', 70, 60); killEnt(wf, P); ok(kaTideCard().prog === 1, '委託進度沒跟上 ' + kaTideCard().prog);
    const tw = twS().huiyao, P0 = tw.P, O0 = tw.O, sh0 = S.shops.hy_apoth.length, l0 = lodgeCost(8);
    window.KA_FORCE = { live: 1, def: 0, treason: 1 }; P.wanted = 0; clearW(0);
    tideDawn(S.tide.end + 1, true);
    ok(!kaTideCard() && kaHurt(), '受創日不對 ' + JSON.stringify(S.ka));
    out.hurt = S.ka.hurt;
    ok(S.shops.hy_apoth.length === Math.ceil(sh0 / 2), '受創貨架沒剩一半 ' + [sh0, S.shops.hy_apoth.length]);
    P.x = 84; P.y = 30; ok(lodgeCost(8) === l0 * 2, '受創客棧沒漲價 ' + [l0, lodgeCost(8)]);
    stirSync(); out.rubble = KA_RUBBLE.filter(([x, y]) => OB[K(x, y)] === O.RUBBLE).length; ok(out.rubble >= 5, '街上沒有瓦礫 ' + out.rubble);
    // V2-LB O.RUBBLE 只定義一次：路上、受創日的碎磚瓦是 172（art_road.js），走水燒塌的瓦礫改名 O.BURNT 210（stir.js）；兩邊名字、圖、通行各自對，讀檔後照樣
    const rb = KA_RUBBLE.find(([x, y]) => OB[K(x, y)] === O.RUBBLE);
    ok(O.RUBBLE === 172 && O.BURNT === 210 && ODEF[O.RUBBLE].n === '碎磚瓦' && ODEF[O.BURNT].n === '瓦礫' && OBJSPR[O.RUBBLE] && OBJSPR[O.BURNT] && OBJSPR[O.RUBBLE] !== OBJSPR[O.BURNT] && rb && passable(rb[0], rb[1]), '碎磚瓦與燒塌的瓦礫沒分開');
    const band = S.ents.filter(e => kaBand(e)); out.band = band.length; ok(band.length >= 3, '街上沒有包紮的人');
    ok([0, 1, 2, 3, 4].some(() => KA_HURT_SAY.includes(talkLine(band[0]))), '包紮的人不說那一晚');
    twTick(day()); ok(tw.P < P0 + 1 && twOf('huiyao').news.some(n => n.t.includes('瓦礫')), '受創日城況不對');
    ok(loadState(serialize()) && (stirSync(), KA_RUBBLE.filter(([x, y]) => OB[K(x, y)] === O.RUBBLE).length === out.rubble), '讀檔後受創的碎磚瓦不對');
    ok(!X().treason && P.wanted === 4 && lawSt().felony && PANEL && panelEl.textContent.includes('海捕文書'), '通敵事發不對 ' + P.wanted);
    closePanel(); clearW(0); P.karma = 0;
    // 守軍擋下：不受創
    S.ka.hurt = 0; S.tide = { next: day(), start: 0, end: 0 }; tideDawn(day(), true); window.KA_FORCE = { live: 1, def: 1 };
    tideDawn(S.tide.end + 1, true); ok(!kaHurt(), '守軍擋下還受創');

    // 8. 調防：匪勢 60 → 驛站三日，點卯改到那裡（營裡的空位不點）
    twS().reg.B = 70; X().post = null; kaPostCheck(mDay());
    ok(X().post && X().post.why === 'bandit' && kaPostOn(), '匪勢高沒調防 ' + JSON.stringify(X().post));
    twS().reg.B = 30;
    exitGo(MAPS.wild.exits.find(e => e.to === 'guandao')); outBack(S.t); mapTick();
    const pa = KA_POSTS.bandit; tickPlayer({}); stirSync();
    ok(OB[K(pa[1], pa[2])] === O.FOOT && who('ka_po'), '調防處沒有腳印或伍長');
    X().since = mDay() - 3; X().roll = {}; at(6); X().due = 0; X().leave.to = 0;
    ok(isDuty(mDay()) && !rollWhy(), '調防時營裡還能點卯');
    P.x = pa[1] - 1; P.y = pa[2]; tryMove(1, 0); ok(X().roll[mDay()], '調防處點不了卯');
    X().post.until = mDay() - 1; kaPostCheck(mDay() + 1); stirSync(); tickPlayer({});
    ok(!X().post && OB[K(pa[1], pa[2])] !== O.FOOT && !who('ka_po'), '調防期滿沒收');
    // V2-LB 其餘三種各實跑一次：獸潮前一天（潮）、紅霧來襲、颶風過後；點卯的格子空著、從進圖的地方走得到、站上去點得了卯
    const tide0 = S.tide; out.posts = {};
    const postRun = (why, setup) => {
      X().post = null; twS().reg.B = 30; S.tide = { next: 0, start: 0, end: 1 }; SHL_TIME._force({ ev: null }); setup(); kaPostCheck(mDay()); SHL_TIME._force({ ev: null });
      ok(X().post && X().post.why === why && kaPostOn(), why + '：沒調防 ' + JSON.stringify(X().post));
      const A = KA_POSTS[why], st = exitIn(MAPS[A[0]].exits[0]); if (mapId() !== A[0]) gotoMap(A[0], ...st); else { P.x = st[0]; P.y = st[1]; }
      unstick(); tickPlayer({}); stirSync();
      const path = findPath(null, P.x, P.y, A[1], A[2], 1e6);
      out.posts[why] = { map: mapId(), foot: OB[K(A[1], A[2])] === O.FOOT, po: !!who('ka_po'), path: path && path.length };
      ok(mapId() === A[0] && OB[K(A[1], A[2])] === O.FOOT && who('ka_po') && path && path.length > 1, why + '：調防處沒有腳印、伍長，或走不到 ' + JSON.stringify(out.posts[why]));
      if (!path || path.length < 2) return;
      X().since = mDay() - 3; X().roll = {}; at(6); X().due = 0; X().leave.to = 0;
      const pv = path[1], px = pv % MW, py = (pv / MW) | 0; P.x = px; P.y = py; P._path = null; tryMove(A[1] - px, A[2] - py);
      ok(X().roll[mDay()] && P.x === A[1] && P.y === A[2], why + '：站上調防處點不了卯');
      X().post = null; stirSync(); tickPlayer({}); at(10);
    };
    const wd = () => SHL_TIME.wdayOf(S.t);
    postRun('tide', () => { S.tide = { next: mDay() + 1, start: 0, end: 0 }; });
    postRun('redmist', () => SHL_TIME._force({ ev: { kind: 'redmist', phase: 'strike', omenStart: wd() - 1, strikeStart: wd(), strikeEnd: wd() + 2, afterEnd: wd() + 4 } }));
    postRun('typhoon', () => SHL_TIME._force({ ev: { kind: 'typhoon', phase: 'after', omenStart: wd() - 4, strikeStart: wd() - 3, strikeEnd: wd() - 1, afterEnd: wd() + 1 } }));
    S.tide = tide0;
    // 四個點卯格子（沒調防時）沒被任何物件佔住
    for (const why in KA_POSTS) { const A = KA_POSTS[why]; if (mapId() !== A[0]) gotoMap(A[0], ...exitIn(MAPS[A[0]].exits[0])); stirSync(); ok(OB[K(A[1], A[2])] === 0 && passable(A[1], A[2]), why + '：點卯的格子被佔住 ' + OB[K(A[1], A[2])]); }
    if (mapId() !== 'guandao') gotoMap('guandao', 38, 38);

    // 9. 營裡的人死了補位：軍需官出缺、帳房關門；補了新人
    const n0 = DEF.np_suanpan.n; seatLeave('np_suanpan', 'death', 'old');
    ok(!S.npc.seats.np_suanpan.p && S.npc.chron.some(c => c.n === n0), '軍需官死了沒出缺');
    seatFill('np_suanpan'); ok(S.npc.seats.np_suanpan.p && DEF.np_suanpan.n !== n0 && who('np_suanpan'), '軍需官沒補人');

    // 10. 存讀檔
    const sv = serialize(), ld = loadState(sv); ok(ld && milS()._v === 3 && S.ka && S.mil.aud, '存讀檔不對 ' + [ld, S.mil._v, !!S.ka, !!S.mil.aud]);
    out.badEnts = Object.keys(S.maps).concat([mapId()]).flatMap(m => (m === mapId() ? S.ents : S.maps[m].ents || [])).filter(e => !DEF[e.def] && e.k !== 'mon' && e.k !== 'ani').map(e => e.def + ':' + e.k);
    localStorage.clear();
    return { fail, out };
  });

  // 11. 白虎軍：刁難多收（難民記仇）、查貨謊報
  const p2 = await (await b.newContext({ viewport: { width: 1280, height: 800 } })).newPage(); await p2.addInitScript(() => { window.ACT_FAST = true; });
  p2.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p2.goto(url); await p2.waitForFunction(() => typeof S !== 'undefined' && S && S.ents);
  const r2 = await p2.evaluate(() => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const at = (hour) => { S.t = Math.floor(S.t / 1440) * 1440 + hour * 60; SHL_TIME._force({ wx: 'clear' }); };
    const stand = (x, y) => { const o = entAt(x, y); if (o && o.k === 'npc') placeNear(o, x + 3, y); P.x = x; P.y = y; P._path = null; };
    const X = () => S.mil; P.gold = 300; P.karma = 0;
    bhJoin(); exitGo(MAPS.wild.exits.find(e => e.to === 'guandao')); at(10); outBack(S.t); mapTick();
    window.BH_TEST = { tv: [{ k: 'refugee', val: 10 }, { k: 'refugee', val: 8 }] };
    bhTake('tax'); stand(BH_POST[0] - 1, BH_POST[1]); tryMove(1, 0);
    const rows = HEAD.rows(); ok(rows[1] && rows[1][0].act === 'bh_extort', '頭上沒有刁難多收');
    const pu = twS().pulse.duyin.P; HEAD.on.bh_extort.call(HEAD);
    ok(X().sh.tax === 4 && P.karma < 0 && twS().pulse.duyin.P < pu && X().hk.refugee, '刁難多收不對 ' + [X().sh.tax, P.karma]);
    ok(HEAD && HEAD.line.includes('又是你'), '被刁難過的人沒記仇');
    HEAD.on.bh_tax.call(HEAD);
    ok(HEAD && HEAD.title === '交班' && HEAD.opts.some(o => o.label.includes('謊報')), '交班沒有謊報');
    const r0 = repOf('warlord'); headDo('c', HEAD.opts.findIndex(o => o.label.includes('謊報')));
    ok(X().lies === 1 && repOf('warlord') - r0 === 3 && X().wtop === 0 && X().led.some(l => l.k === 'lie'), '查貨謊報不對 ' + [X().lies, repOf('warlord') - r0]);
    return { fail, out };
  });
  const all = r.fail.concat(r2.fail);
  console.log(JSON.stringify(Object.assign(r.out, r2.out)));
  console.log('ERRS', JSON.stringify(errs.slice(0, 5)));
  if (all.length || errs.length) { console.log('FAIL\n' + all.join('\n')); process.exitCode = 1; } else console.log('mil2 ok');
  await b.close();
})();
