// V2-DA 渡陰關的城鎮系統：募兵處的委託榜（三張、送貨押金、跨鎮交差）、祭窟巫祝（洞口兩個）、難民婦人的軍牌、渡陰關自己的好感與關樓捐輸、
// 東門入關查稅（兵攔在路上、選項在他頭上）、私鹽道（老葛教了才走得過）、鬼市（後巷夜裡、黑攤兩筆後、只收不賣、洗貨）、突查（守關兵進巷、搜身、矮牆翻得過）、
// 關前祭（供桌燈籠、交軍牌、守夜）、六個位子接人事（葬在關外）、存讀檔
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.addInitScript(() => { window.ACT_FAST = true; });   // 跑條立刻完成（act.js）
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents);
  const r = await p.evaluate(() => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const at = (hour, d) => { S.t = (d === undefined ? Math.floor(S.t / 1440) : d) * 1440 + hour * 60; SHL_TIME._force({ wx: 'clear' }); };
    const who = (id) => S.ents.find(e => e.def === id && !e.dead);
    const rest = () => { P.fat = 0; P.sat = 100; P.thirst = 0; P.hp = maxHp(); };
    rest(); at(10, 2); P.gold = 500;
    const fv0 = S.favor.v;
    exitGo(MAPS.wild.exits.find(e => e.to === 'guandao')); at(10); outBack(S.t); dyTick();
    ok(mapId() === 'guandao' && townHere().id === 'duyin', '沒到渡陰關');

    // 1. 募兵處的委託榜：三張；看得到、撞得到；送貨押金十兩、包裹，帶回灰窯的榜交差退押金
    const mine = () => S.quests.filter(q => q.town === 'duyin' && !q.fixed && q.status === 'open');
    ok(mine().length === 1, '渡陰關自己生成的不是一張：' + mine().length);   // 第 48 批 8Q：自己生成一張，其餘照 qregion.js 的表貼（qbRows 時貼上）
    { const n = qbRows('yx_dy').filter(r => !r.ch && r.type !== 'bounty').length; ok(n >= 3, '渡陰關的榜不到三張：' + n); }
    for (let i = 0; i < 80 && !mine().some(q => q.kind === 'deliver'); i++) { S.quests = S.quests.filter(q => !(q.town === 'duyin' && !q.fixed)); genQuests('duyin'); }
    const dq = mine().find(q => q.kind === 'deliver');
    ok(dq && dq.to === 'huiyao' && dq.deposit === 10 && dq.reward === 24 && dq.due === day() + 2, '送貨委託不對 ' + JSON.stringify(dq));
    questMark(); ok(OB[K(23, 49)] === O.DBOARD && OVAR[K(23, 49)] === 2, '募兵榜沒換成有新委託的樣子');
    P.x = 23; P.y = 50; interactObj(23, 49);
    out.board = panelEl.textContent.slice(0, 200);
    ok(PANEL && out.board.includes('委託榜・渡陰關') && out.board.includes('送貨至灰窯鎮') && out.board.includes('祭窟巫祝'), '撞募兵榜沒打開渡陰關的委託榜：' + out.board);
    closePanel();
    let g0 = P.gold; questTake(dq);
    ok(dq.status === 'active' && g0 - P.gold === 10 && countItem('parcel') === 1, '接送貨沒收押金或沒給包裹');
    ok(!questReady(dq), '在渡陰關就能交送貨');
    const fr = []; const facRep0 = window.facRep; window.facRep = (f, n) => fr.push([f, n]);
    exitGo(MAPS.guandao.exits[0]); at(10); outBack(S.t);
    ok(boardQuests().includes(dq) && questReady(dq), '灰窯的榜上沒有要送來的貨');
    g0 = P.gold; questClaim(dq);
    ok(dq.status === 'claimed' && P.gold - g0 === questReward(dq) + 10 && !countItem('parcel') && fr.some(([f, n]) => f === 'star' && n === 2), '送貨交差不對 ' + [P.gold - g0, JSON.stringify(fr)]);
    window.facRep = facRep0; if (!facRep0) delete window.facRep;
    exitGo(MAPS.wild.exits.find(e => e.to === 'guandao')); at(10); outBack(S.t);

    // 2. 祭窟巫祝：清窟一次（第三層的祭窟巫祝，V2-EC）；洞口看門的不算
    const jq = S.quests.find(q => q.id === 'b_jiku');
    ok(jq && jq.town === 'duyin' && jq.need === 1 && jq.reward === 150 && questWhere(jq).includes('祭窟'), '祭窟巫祝的委託不對 ' + JSON.stringify(jq));
    questTake(jq); KILL_HOOKS.forEach(h => h({ k: 'mon', mon: jq.enemy }));
    ok(jq.status !== 'done', '殺洞口的巫祝就達成了');
    KILL_HOOKS.forEach(h => h({ k: 'mon', mon: jq.enemy, clear: 'jiku' }));
    ok(jq.status === 'done' && questReady(jq), '清窟沒達成');
    g0 = P.gold; questClaim(jq); ok(P.gold - g0 === questReward(jq), '祭窟巫祝領不到賞');

    // 3. 難民婦人：問了接下；身上有軍牌才能交，賞 20 兩
    const rf = who('np_refugee'); P.x = rf.x; P.y = rf.y + 1;
    ok(talkOpts(rf, 0).some(o => o.act === 'tag'), '難民婦人沒有軍牌的按鈕');
    interactPanel(rf); HEAD.on.tag.call(HEAD); headClose();
    const rq = S.quests.find(q => q.id === 'b_refugee'); ok(rq.status === 'active', '問了沒接下軍牌委託');
    ok(talkOpts(rf, 0).find(o => o.act === 'tag').dis, '沒軍牌也能交');
    addItem('dogtag', 1); g0 = P.gold; interactPanel(rf); HEAD.on.tag.call(HEAD); headClose();
    ok(rq.status === 'claimed' && P.gold - g0 === questReward(rq) && !countItem('dogtag'), '交還軍牌不對 ' + [rq.status, P.gold - g0]);

    // 4. 好感：渡陰關分開算；關樓捐輸一天兩次
    const fd = () => fvState('duyin').v, ding = who('np_ding'); P.x = ding.x; P.y = ding.y + 1;
    S.t += 1440;   // 今天交委託的好感已經到每天的上限，換一天捐
    const fd0 = fd(), fh0 = S.favor.v; g0 = P.gold;
    for (let i = 0; i < 3; i++) { interactPanel(ding); HEAD.on.dgive.call(HEAD); headClose(); }
    out.favor = { dy: [fd0, fd()], hy: [fv0, fh0, S.favor.v], paid: g0 - P.gold };
    ok(fd() === fd0 + 2 && S.favor.v === fh0 && g0 - P.gold === 30, '捐輸不對（應該 +2 到頂、灰窯不動）' + JSON.stringify(out.favor));
    ok(favorTier('duyin') && townName('duyin') === '渡陰關', '渡陰關的好感階不對');

    // 5. 入關查稅：東門外進來，身上超量的鹽；兵攔在路上、頭上紅「！」、選項在他頭上；受查就充公
    const gcp = gateCheckP; gateCheckP = () => 1;
    addItem('salt', 40); P.x = 38; P.y = 38; blackTick(); P.x = 36; P.y = 38; blackTick();
    const tg = HEAD && HEAD.e;
    out.tax = { head: HEAD && HEAD.kind, acts: HEAD ? Object.keys(HEAD.on) : [], at: tg && [tg.x, tg.y], mode: lawSt().mode };
    ok(tg && DEF[tg.def].guard && tg._call && lawSt().mode === 'check' && mdist(tg, P) === 1, '東門的兵沒攔下來 ' + JSON.stringify(out.tax));
    ok(['tx_accept', 'tx_bribe', 'tx_flee'].every(a => out.tax.acts.includes(a)) && hmEl.textContent.includes('受查'), '頭上的選項不對 ' + hmEl.textContent.slice(0, 80));
    const s0 = countItem('salt'); HEAD.on.tx_accept.call(HEAD);
    out.tax.salt = [s0, countItem('salt')];
    ok(countItem('salt') < s0 && !HEAD && !tg._call, '受查沒充公 ' + out.tax.salt);
    gateCheckP = gcp; takeItems('salt', countItem('salt')); P.law = null; lawSt(); P.wanted = 0;   // 超量私鹽記了罪（照 law.js），後面不用

    // 6. 私鹽道：沒學是崖、走不到；老葛（請酒）教了，亂石讓出小徑通後巷
    const rd = () => (findPath(null, 30, 58, 39, 61, 40000) || []).length;   // 後巷到東門外南坡：不知道要繞回關裡出東門
    const far = rd(); ok(OB[K(33, 60)] === O.CLIFF && far > 30, '還沒學私鹽道就走得過 ' + far);
    const ge = who('np_ge'); P.x = ge.x; P.y = ge.y + 1; g0 = P.gold;
    ok(talkOpts(ge, 0).some(o => o.act === 'yanlu'), '老葛沒有打聽私鹽道');
    interactPanel(ge); HEAD.on.yanlu.call(HEAD); headClose();
    ok(dyS().yanlu === 1 && g0 - P.gold === RM.cost && OB[K(33, 60)] === O.SALTPATH && rd() < 15, '學了私鹽道還走不過 ' + [dyS().yanlu, g0 - P.gold, OB[K(33, 60)], far, rd()]);
    ok(!talkOpts(ge, 0).some(o => o.act === 'yanlu'), '學過了還能打聽');

    // 7. 鬼市：沒介紹不開；黑攤兩筆以後夜裡開，燈籠、席子、牙郎和看貨的；只收不賣，洗貨
    at(22); dyS().rn = -1; blk().intro = 0; dyTick(); dyMapSync();
    ok(!gmOpen() && !who('gs_ya') && OB[K(16, 58)] !== O.GMAT, '沒介紹鬼市就開');
    blk().intro = 1; while (raidAt(nightOf(S.t)) !== null) S.t += 1440;   // 挑一個不突查的晚上
    dyTick(); dyMapSync();
    const ya = who('gs_ya');
    out.gm = { open: gmOpen(), ya: !!ya, k: !!who('gs_k1') && !!who('gs_k2'), mat: OB[K(16, 58)] === O.GMAT, lant: LIGHTS.filter(L => L.gm).length };
    ok(out.gm.open && out.gm.ya && out.gm.k && out.gm.mat && out.gm.lant === 4, '鬼市沒開好 ' + JSON.stringify(out.gm));
    ok(SHOPS.gui_dy.stock.length === 0 && talkOpts(ya, 0).some(o => o.act === 'wash'), '鬼市在賣東西或牙郎不洗貨');
    const hot = { id: 'hide', n: 1, st: 'steal' };
    ok(sellPrice(ya, hot) > 0, '牙郎不收贓');
    const doors = [26, 29].map(x => OB[K(x, 60)] === O.GDOOR && ODEF[O.GDOOR].hint(K(x, 60), x).st === '鎖著').concat([16, 19].map(x => typeof O.EBDOOR === 'undefined' || OB[K(x, 60)] === O.EBDOOR));   // 骰坊、鬥坑（V2-EB）開市就開門
    ok(doors.every(Boolean), '後巷其他的門不對 ' + doors);
    at(8); dyTick(); dyMapSync(); ok(!who('gs_ya') && OB[K(16, 58)] !== O.GMAT, '天亮了鬼市還在');

    // 8. 突查：人在後巷，守關兵進來、紅「！」、盤查；牙郎跑；這一夜不再開；巷尾矮牆翻得過去
    at(22); dyS().rn = -1; dyTick(); P.x = 14; P.y = 58; rest();
    raidStart(nightOf(S.t), true);
    const rg = S.ents.filter(e => e.def === 'dy_raid1' || e.def === 'dy_raid2');
    out.raid = { guards: rg.length, call: rg.every(g => g._call), insp: lawSt().insp === S.t, flee: who('gs_ya') && who('gs_ya').st, open: gmOpen() };
    ok(rg.length === 2 && out.raid.call && out.raid.insp && out.raid.flee === 'f' && !out.raid.open, '突查不對 ' + JSON.stringify(out.raid));
    ok(guardMode(rg[0]) === 'check', '突查的兵不盤查 ' + guardMode(rg[0]));
    P.x = 13; P.y = 58; interactObj(12, 58);
    ok(P.x === 11 && P.y === 58, '矮牆翻不過去 ' + [P.x, P.y]);
    for (const g of rg) S.ents.splice(S.ents.indexOf(g), 1); lawSt().insp = 0; lawSt().mode = null;

    // 9. 關前祭（秋 22 日 17:00 起）：關市廣場擺供桌與燈籠；交還軍牌每枚 15 兩；守夜四小時
    S.t = (2 * 30 + 22 - 1) * 1440 + 18 * 60; outBack(S.t); festSync();
    out.gq = { fest: festOf(S.t) && festOf(S.t).F.id, table: OB[K(31, 33)] === O.FTABLE, lant: LIGHTS.filter(L => L.fest).length };
    ok(out.gq.fest === 'rit_guanqian' && out.gq.table && out.gq.lant === 5, '關前祭沒擺 ' + JSON.stringify(out.gq));
    addItem('dogtag', 2); g0 = P.gold; P.x = 31; P.y = 34; interactObj(31, 33);
    hmEl.querySelector('[data-act="c"][data-arg="0"]').click();
    ok(P.gold - g0 === 30 && !countItem('dogtag'), '交軍牌不對 ' + (P.gold - g0));
    const t0 = S.t; rest(); interactObj(31, 33); hmEl.querySelector('[data-act="c"][data-arg="1"]').click();
    ok(S.t - t0 >= 240 && festSt().did.gq_watch === day(), '守夜不對 ' + (S.t - t0) + JSON.stringify({ ar: S.arrest, w: P.wanted, log: S.log.slice(-4).map(l => l.t) }));
    closePanel(); headClose();
    exitGo(MAPS.guandao.exits[0]); festSync(); ok(!festOf(S.t), '灰窯也在過關前祭'); exitGo(MAPS.wild.exits.find(e => e.to === 'guandao'));

    // 10. 人事：六個位子接上；老死的寫「葬在關外」、不立碑；隔些天補人
    ok(['np_jia', 'np_ge', 'np_kushen', 'np_ding', 'np_yan', 'np_han'].every(id => SEAT[id] && SEAT[id].town === 'duyin' && S.npc.seats[id]), '渡陰關的位子沒接上人事');
    const gn = S.npc.graves.length; seatLeave('np_kushen', 'death', 'old');
    const last = S.npc.chron[S.npc.chron.length - 1]; out.chron = chronText(last);
    ok(out.chron.startsWith('渡陰關藥攤') && out.chron.endsWith('葬在關外') && S.npc.graves.length === gn + 1 && S.npc.graves[gn].x === undefined, '渡陰關的人死了記得不對 ' + out.chron);
    for (let i = 0; i < 40 && !S.npc.seats.np_kushen.p; i++) { S.t += 1440; npcDawn('duyin'); }
    ok(S.npc.seats.np_kushen.p, '苦參的位子沒人補');

    // 11. 存讀檔：私鹽道、渡陰關的好感留著
    at(10); P.x = 30; P.y = 38; save(); const fsv = fd();
    loadState(localStorage.getItem(SAVE_KEY)); festSync();
    ok(mapId() === 'guandao' && dyS().yanlu === 1 && OB[K(33, 60)] === O.SALTPATH && fd() === fsv && S.quests.some(q => q.town === 'duyin'), '讀檔後渡陰關的東西不見了');
    return { out, fail };
  });
  console.log(JSON.stringify(r.out));
  console.log('ERRS', JSON.stringify(errs.slice(0, 5)));
  if (r.fail.length || errs.length) { console.log('FAIL\n' + r.fail.join('\n')); await b.close(); process.exit(1); }
  console.log('duyin ok');
  await b.close();
})();
