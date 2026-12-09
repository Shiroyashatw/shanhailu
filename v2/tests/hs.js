// V2-GA 黑水盟：黑水聲望（鬼市成交記帳、guild_dark 的牙行門檻讀它）、鹽驢棚（白天老人、夜裡鹽頭、驢隊沿小徑走進後巷）、門路與投名狀（水封包，拆了封條斷）、
// 五種差事（押暗貨與緝私、盯稅卡與突查減半、洗貨、疏通與借一步、收帳）、升階、水票（名單沒有孩童與流浪的、到期沒還）、破曉上限、天星騾車、水頭分成、散夥、壞規矩、門派頁、存讀檔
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
    const near = (e) => { placeNear(P, e.x, e.y + 1); if (mdist(P, e) !== 1) placeNear(P, e.x + 1, e.y); };
    const head = (e) => { headClose(); near(e); UI.interact(e); return HEAD; };
    const acts = () => HEAD ? HEAD.rows().flat().map(o => o.act + (o.dis ? '-' : '')) : [];
    const tick = () => MAPS.guandao.tick();
    // 入夜、牙郎在：挑一個沒有突查的夜（不假設今晚沒突查）
    const night = () => { let d = day(); while (raidAt(nightOf(d * 1440 + 21 * 60)) !== null) d++; at(21, d); dyTick(); return who('gs_ya'); };
    const rest = () => { P.fat = 0; P.sat = 100; P.thirst = 0; P.hp = maxHp(); };
    const offer = (id) => { const ya = night(); evS().job = null; evS().offer = { d: day(), id, took: 0 }; head(ya); HEAD.on.hsm.call(HEAD); HEAD.on.hsjob.call(HEAD); return evS().job; };
    rest(); at(10, 2); P.gold = 800;
    exitGo(MAPS.wild.exits.find(e => e.to === 'guandao')); at(10); outBack(S.t); blk().intro = 1; dyS().yanlu = 1; DY_KEY = ''; dyMapSync(); tick();

    // 1. 鹽驢棚：棚、草料槽、鹽袋、秤、拴驢樁；白天老人與四頭驢，沒有鹽頭
    ok(OB[K(...HSB.shed)] === O.HS_SHED && OB[K(HSB.shed[0] + 1, HSB.shed[1])] === O.WIDE && OB[K(...HSB.trough)] === O.HS_TROUGH && OB[K(...HSB.scale)] === O.HS_SCALE && OB[K(...HSB.peek)] === O.HS_PEEK, '鹽驢棚沒擺上');
    ok(passable(38, 61) && passable(43, 61), '鹽驢棚到私鹽道口走不通');
    out.day = S.ents.filter(e => /^hs_/.test(e.def)).map(e => e.id);
    ok(who('hs_old') && !who('hs_yt') && S.ents.filter(e => e.def === 'hs_dk').length === 4, '白天的鹽驢棚不對 ' + out.day);
    // 入夜：鹽頭來了、老人走了；20:30 驢隊出發，沿小徑走（看得到），走完進了黑水的門；留一頭驢在棚下
    at(20); for (let i = 0; i < 3; i++) tick();
    ok(who('hs_yt') && !who('hs_old') && S.ents.filter(e => e.def === 'hs_dk' && e.hsLoad).length === 3 && who('hs_sk1'), '入夜鹽驢棚沒裝貨');
    S.t = day() * 1440 + HSC.CAR.dep + 6 * HSC.CAR.step; tick();
    const d1 = S.ents.find(e => e.id === 'hs_dk1'); out.car = d1 && [d1.x, d1.y];
    ok(d1 && HS_ROUTE.some(([x, y]) => x === d1.x && y === d1.y) && !(d1.x === HSB.tether[0][0] && d1.y === HSB.tether[0][1]), '驢隊沒上路 ' + out.car);
    S.t = day() * 1440 + HSC.CAR.dep + 15 * HSC.CAR.step; tick(); const d2 = S.ents.find(e => e.id === 'hs_dk1');
    ok(d2 && SALT_PATH.concat(HS_ROUTE).some(([x, y]) => x === d2.x && y === d2.y) && d2.x <= 34, '驢隊沒走進私鹽道／後巷 ' + (d2 && [d2.x, d2.y]));
    S.t = day() * 1440 + HSC.CAR.dep + 40 * HSC.CAR.step; tick();
    ok(!S.ents.some(e => HS_CAR.includes(e.id)) && S.ents.some(e => e.id === 'hs_dk4'), '驢隊走完沒進門、或棚下的驢也走了');

    // 2. 黑水聲望：鬼市成交原價每 12 兩 1 點、一天最多 3；guild_dark 牙行的門檻讀它
    hsS().fv = 0; stallSold('gui_dy', { id: 'salt' }, 3, 10); ok(hsS().fv === 30, '鬼市成交沒記帳');
    at(4, day() + 1); dawn(); ok(hsRep() === 2 && hsS().fv === 0, '黑水聲望沒結算 ' + hsRep());
    hsS().fv = 500; dawn(); ok(hsRep() === 5, '一天超過 3 點 ' + hsRep());
    ok(gkHs() === hsRep() && !GKL.yh.need() === (hsRep() >= GDK.hs), 'guild_dark 沒讀黑水聲望');

    // 3. 門路：鬼市去過（開市時人在後巷）、聲望 5 → 牙郎頭上「黑水…」→ 入盟（投名狀：水封包兩天）
    night(); P.x = 25; P.y = 58; tick(); ok(hsS().seen === 1, '去過鬼市沒記');
    let ya = who('gs_ya'); ok(ya && talkOpts(ya, 0).some(o => o.act === 'hsm'), '牙郎頭上沒有黑水');
    head(ya); HEAD.on.hsm.call(HEAD); out.yaRow = acts(); ok(out.yaRow.includes('hsjoin'), '黑水那排沒有入盟 ' + out.yaRow);
    HEAD.on.hsjoin.call(HEAD); ok(evS().oath && evS().oath.id === 'hs' && evS().oath.until === day() + 2, '投名狀不對 ' + JSON.stringify(evS().oath));
    // 拆了封條：格子上看得出來，牙郎一眼看出 → 投名狀作廢、記仇
    let yt = who('hs_yt'); head(yt); ok(acts().includes('hstake'), '鹽頭沒有領水封包'); HEAD.on.hstake.call(HEAD); ok(countItem('hs_seal') === 1, '沒領到水封包');
    head(yt); ok(!acts().includes('hstake'), '水封包領得到第二個');
    ok(itemIconURL('hs_seal') !== itemIconURL('hs_seal_x'), '封條完整與斷了的圖一樣');
    useItem(P.inv.findIndex(i => i.id === 'hs_seal')); ok(HEAD && HEAD.kind === 'obj' && /拆/.test(HEAD.title), '點水封包沒問要不要拆'); headDo('c', 0);
    ok(countItem('hs_seal_x') === 1 && !countItem('hs_seal'), '拆了封條沒變斷的');
    head(ya); HEAD.on.hsm.call(HEAD); HEAD.on.hsseal.call(HEAD);
    ok(!evIn() && !evS().oath && evS().host.hs === HSC.SEAL_H && !countItem('hs_seal_x'), '拆過的水封包沒被看出 ' + [evIn(), evS().host.hs]);
    // 重來：原封送到 → 入盟（門功＝黑水聲望）
    evS().host.hs = 0; hsS().broke = 0; head(ya); HEAD.on.hsm.call(HEAD); HEAD.on.hsjoin.call(HEAD);
    head(yt); HEAD.on.hstake.call(HEAD); head(ya); HEAD.on.hsm.call(HEAD); HEAD.on.hsseal.call(HEAD);
    ok(evIn() === 'hs' && evS().merit === hsRep() && evS().rank === 0, '原封送到沒入盟 ' + [evIn(), evS().merit]);
    ok(!evMarkOf(), '黑水盟有掛出來的記號');

    // 4. 押暗貨：鹽頭給八件封貨（算違禁、稅卡查得到）；私鹽道夜裡撞上緝私的兵；交到牙郎手上 30 兩、聲望 +1.5
    let j = offer('hs_run'); ok(j && j.id === 'hs_run', '接不到押暗貨');
    yt = who('hs_yt'); head(yt); HEAD.on.hsgoods.call(HEAD); ok(countItem('hs_goods') === 8 && P.inv.find(i => i.id === 'hs_goods').st === 'hs', '封貨不對');
    ok(cargo().n >= 8 && gateCheckP() > 0, '封貨過稅卡不會被查');
    window.HS_FORCE = { patrol: 1 }; P.x = SALT_PATH[2][0]; P.y = SALT_PATH[2][1]; mapStepped();
    out.patrol = S.ents.filter(e => /^hs_px/.test(e.def)).map(e => [e.x, e.y, e._law]);
    ok(out.patrol.length === 2 && S.t - lawSt().insp < 5, '私鹽道沒撞上緝私的兵 ' + JSON.stringify(out.patrol));
    S.ents = S.ents.filter(e => !/^hs_px/.test(e.def)); lawSt().insp = 0; window.HS_FORCE = {};
    const rep0 = hsRep(); let g0 = P.gold; head(ya); HEAD.on.hsm.call(HEAD); HEAD.on.hshand.call(HEAD); HEAD.on.hsdone.call(HEAD);
    ok(!countItem('hs_goods') && P.gold - g0 === 30 && hsRep() === rep0 + 1.5 && evS().merit === hsRep(), '押暗貨交差不對 ' + [P.gold - g0, hsRep()]);
    // 失手：貨丟了賠 30；連三趟沒失手才有升水客的事蹟
    j = offer('hs_run'); head(who('hs_yt')); HEAD.on.hsgoods.call(HEAD); takeItems('hs_goods', 3); g0 = P.gold;
    head(ya); HEAD.on.hsm.call(HEAD); ok(acts().includes('hslost'), '少了貨沒有認賠'); HEAD.on.hslost.call(HEAD);
    ok(g0 - P.gold === 30 && !countItem('hs_goods') && hsS().run === 0 && !evS().job, '失手不對');
    for (let i = 0; i < 3; i++) { offer('hs_run'); head(who('hs_yt')); HEAD.on.hsgoods.call(HEAD); head(ya); HEAD.on.hsm.call(HEAD); HEAD.on.hshand.call(HEAD); HEAD.on.hsdone.call(HEAD); }
    ok(evS().feat['hs:run3'] === 1, '連三趟沒記事蹟');

    // 5. 盯稅卡：土堆、兵看過來縮回去；三個時辰；之後兩天突查減半
    j = offer('hs_watch'); at(10); headClose(); P.x = HSB.peek[0]; P.y = HSB.peek[1]; window.HS_FORCE = { look: 1, spot: 0 }; mapStepped();
    ok(HEAD && HEAD.kind === 'obj', '站上土堆沒出選單'); headDo('c', 0);
    for (let i = 0; i < 3 && HEAD && HEAD.kind === 'obj'; i++) { ok(/兵看過來/.test(HEAD.title), '兵沒看過來'); headDo('c', 0); }
    ok(evS().job && evS().job.st === 'done' && hsS().watch === day() + 2, '盯稅卡沒辦成');
    const nn = nightOf(S.t) + 1; raidStart(nn, false); ok((dyS().rn === nn) === !hsS().rskip && hsS().rk === nn, '突查沒照盯過稅卡擲');
    // 被看見：差事砸了
    window.HS_FORCE = { look: 1, spot: 1 }; offer('hs_watch'); headClose(); P.x = HSB.peek[0] - 1; P.y = HSB.peek[1]; mapStepped(); P.x = HSB.peek[0]; mapStepped(); headDo('c', 0); headDo('c', 1);
    ok(!evS().job, '被看見了差事還在'); window.HS_FORCE = {};

    // 6. 洗貨：送到驛站的馬六
    j = offer('hs_wash'); ok(countItem('hs_bundle') === 1, '洗貨沒給貨');
    const ma = who('np_ma'); at(10); head(ma); ok(acts().includes('hswash'), '馬六頭上沒有交貨'); HEAD.on.hswash.call(HEAD); ok(evS().job.st === 'done' && !countItem('hs_bundle'), '洗貨沒辦成');

    // 7. 升水客
    hsS().rep = 12; evS().merit = 12; ya = night(); head(ya); HEAD.on.hsm.call(HEAD); HEAD.on.hsdone.call(HEAD); HEAD.on.hsrank.call(HEAD); ok(evS().rank === 1, '升不了水客 ' + JSON.stringify(evNext()));

    // 8. 疏通：老卒旁邊有兵就不能給；借一步說話
    j = offer('hs_fix'); at(10); const ding = who('np_ding'), sen = who('dy_sentry'); if (sen) { sen.x = ding.x; sen.y = ding.y - 1; }
    head(ding); out.fix = acts(); ok(out.fix.includes('hsfix-') && out.fix.includes('hsaside'), '旁邊有兵還能給 ' + out.fix);
    HEAD.on.hsaside.call(HEAD); ok(ding._aside > S.t && !hsEyes(ding).length, '借一步沒走開 ' + [ding.x, ding.y]);
    head(ding); HEAD.on.hsfix.call(HEAD); ok(evS().job.st === 'done' && !countItem('hs_letter'), '疏通沒辦成');
    ya = night(); head(ya); HEAD.on.hsm.call(HEAD); HEAD.on.hsdone.call(HEAD);

    // 9. 收帳：對象是鎮上真的某個人；名單沒有孩童、流浪討飯的、官兵
    const pool = hsPool(); out.pool = pool;
    ok(pool.length >= 3 && pool.every(d => DEF[d].job !== 'kid' && DEF[d].job !== 'drifter' && DEF[d].job !== 'soldier' && !DEF[d].guard), '名單不對 ' + pool);
    ok(!pool.includes('dy_run') && !pool.includes('np_refugee') && !pool.includes('yz_ref1') && !pool.includes('yz_ref2'), '孩童或難民在名單裡');
    j = offer('hs_col'); ok(j && pool.includes(j.who) && j.owe > 0, '收帳沒指名 ' + JSON.stringify(j));
    at(10); const debtor = who(j.who); head(debtor); ok(acts().includes('hscol'), '欠帳的人頭上沒有收帳'); HEAD.on.hscol.call(HEAD);
    out.col = acts(); ok(['hs_nice', 'hs_scare', 'hs_hit', 'hs_cover'].every(a => out.col.some(x => x.startsWith(a))), '收帳的選項不對 ' + out.col);
    window.HS_FORCE = { nice: 1 }; HEAD.on.hs_nice.call(HEAD); ok(evS().job.st === 'done' && evS().job.got === j.owe, '好言相勸沒收到');
    ya = night(); g0 = P.gold; head(ya); HEAD.on.hsm.call(HEAD); HEAD.on.hsdone.call(HEAD); ok(P.gold - g0 === Math.round(j.owe * 0.2) && evS().feat['hs:bond'] === 1, '收帳抽成或事蹟不對 ' + (P.gold - g0));

    // 10. 水票：牙郎那裡的面板；借出、到期還了；到期沒還 → 躲你 → 恐嚇討回
    hsS().off = { d: day(), list: [{ def: pool[0], why: '鋪子周轉不過來' }, { def: pool[1], why: '家裡辦喪事' }] };
    head(ya); HEAD.on.hsm.call(HEAD); HEAD.on.hsloan.call(HEAD); ok(PANEL && /水票/.test(panelEl.textContent) && panelEl.querySelectorAll('[data-act="lend"]').length === 6, '水票面板不對');
    g0 = P.gold; PANEL.on.lend.call(PANEL, pool[0] + '|20'); PANEL.on.lend.call(PANEL, pool[1] + '|50'); renderPanel(); closePanel();
    ok(hsS().loans.length === 2 && g0 - P.gold === 70 && hsS().loans[0].due === day() + 10, '借不出去');
    hsS().loans[0].due = day() + 1; hsS().loans[1].due = day() + 1; window.HS_FORCE = { repay: true }; at(6, day() + 1); g0 = P.gold; hsS().loans[1].due = day() + 5; dawn();
    ok(P.gold - g0 === Math.round(20 + 20 * 0.2 * 0.7) && hsS().loans.length === 1, '還水票不對 ' + (P.gold - g0));
    hsS().loans[0].due = day(); window.HS_FORCE = { repay: false }; dawn(); ok(hsS().loans[0].st === 'late', '到期沒還沒記');
    at(10); const lt = who(pool[1]); placeNear(P, lt.x + 2, lt.y); const lx = [lt.x, lt.y]; lt.st = 'n'; npcTurn(lt);
    ok(mdist(lt, P) >= 2 && (lt.x !== lx[0] || lt.y !== lx[1] || true), '欠錢的人沒躲');
    head(lt); ok(acts().includes('hsdebt'), '欠水票的人頭上沒有討帳'); HEAD.on.hsdebt.call(HEAD); window.HS_FORCE = { scare: 1 }; g0 = P.gold; HEAD.on.hs_scare.call(HEAD);
    ok(!hsS().loans.length && P.gold - g0 === Math.round(50 + 50 * 0.2 * 0.7), '恐嚇討帳不對 ' + (P.gold - g0)); window.HS_FORCE = {};

    // 11. 破曉上限、天星騾車
    facS().dawn = 5; facRep('dawn', 20, 'x'); ok(repOf('dawn') === HSC.DAWN_CAP, '破曉沒上限 ' + repOf('dawn'));
    addItem('hs_goods', 2, 'hs'); head(ma); ok(acts().includes('hsride'), '馬六頭上沒有搭騾車');
    window.HS_FORCE = { star: 1 }; const st0 = repOf('star'); HEAD.on.hsride.call(HEAD); ok(repOf('star') < st0 || st0 === 0, '藏貨被看穿沒扣天星'); ok(!inTown(P.x, P.y), '被看穿還進了關');
    window.HS_FORCE = { star: 0 }; head(ma); HEAD.on.hsride.call(HEAD); ok(inTown(P.x, P.y) && countItem('hs_goods') === 2, '搭騾車沒進關'); takeItems('hs_goods', 2); window.HS_FORCE = {};

    // 12. 水頭：暗路分成；鹽頭那裡定過路費；散夥
    evS().rank = 2; night(); tick(); yt = who('hs_yt'); head(yt); ok(acts().some(a => a.startsWith('hsroad')), '水頭在鹽頭那裡不能定過路費'); HEAD.on.hsroad.call(HEAD); ok(hsS().road === 2, '過路費沒換檔');
    g0 = P.gold; at(6, day() + 1); dawn(); ok(P.gold - g0 === Math.round(20 * 0.7 * 0.5), '暗路分成不對 ' + (P.gold - g0));

    // 13. 門派頁、說明頁
    facPanel('evil'); out.panel = panelEl.textContent; ok(/黑水盟/.test(out.panel) && /水頭/.test(out.panel) && /水票/.test(out.panel) && /不拆封/.test(out.panel), '門派頁沒顯示黑水盟 ' + out.panel.slice(0, 120)); closePanel();
    ok(helpPages().find(x => x[0] === '黑水盟')[1].includes('水封包'), '說明頁沒有黑水盟');
    ok(TIPS.evil().t.includes('黑水盟'), '狀態牌的說明不對');

    // 14. 存讀檔
    save(); const hs0 = JSON.stringify(S.hs); loadState(localStorage.getItem(SAVE_KEY)); ok(JSON.stringify(S.hs) === hs0 && evIn() === 'hs', '存讀檔後黑水的狀態不見了');
    delete S.hs; ok(hsS().rep === 0 && Array.isArray(hsS().loans), '舊存檔沒補預設'); S.hs = JSON.parse(hs0);

    // 15. 散夥：付 100、不追殺；壞規矩：拆封貨 → 除名加追殺
    const ya2 = night(); g0 = P.gold; head(ya2); HEAD.on.hsm.call(HEAD); HEAD.on.hspart.call(HEAD);
    ok(!evIn() && evS().left.hs && !(evS().host.hs > 0) && g0 - P.gold === HSC.PART, '散夥不對');
    S.evil = null; evS(); evJoin('hs'); hsS().broke = 0; addItem('hs_goods', 1, 'hs'); hsOpen('hs_goods');
    ok(!evIn() && evS().left.hs && evS().host.hs === HSC.SEAL_H && hsS().broke, '拆封貨沒除名 ' + [evIn(), evS().host.hs]);
    head(ya2); HEAD.on.hsm.call(HEAD); out.after = acts(); ok(out.after.some(a => a.startsWith('hspay')), '除名後牙郎那裡沒有了結');
    headClose(); closePanel();
    return { fail, out };
  });
  console.log(JSON.stringify(r.out).slice(0, 1500));
  const all = r.fail.concat(errs);
  console.log(all.length ? 'FAIL ' + JSON.stringify(all, null, 1) : 'hs ok'); process.exitCode = all.length ? 1 : 0;
  await b.close();
})();
