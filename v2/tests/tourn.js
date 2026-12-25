// V2-HB 鍛劍大會與比武大會：曆法（夏 20、冬 5；大事件延 10 日）、報名榜與彩旗、交件與預審、鍛劍評選的場面與名次獎、魁首之作賣給洪爐會、
// 預選（圈裡打、不致死）、比武對戰表、圈裡真打（輪到你、別人過招、走出圈認輸、兩成判輸）、郎中包紮、冠軍與頭獎、刀成人成、
// 陪練、擺攤、暗盤、刀被拿走後的攔路、慕名挑戰、存讀檔；截圖到 /tmp/v2hb/
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const url = 'file://' + path.resolve(__dirname, '../index.html');
const SHOT = '/tmp/v2hb'; fs.mkdirSync(SHOT, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url + '?audio=0'); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents);
  const shot = async (n, pre) => { if (pre) await p.evaluate(pre); await p.waitForTimeout(350); await p.evaluate(() => { for (const s of SAYS.slice()) if (!s.keep) sayDrop(s); }); await p.waitForTimeout(80); await p.screenshot({ path: `${SHOT}/${n}.png` }); };
  const fails = [], outs = {};
  const run = async (fn, arg) => { const r = await p.evaluate(fn, arg); fails.push(...r.fail); Object.assign(outs, r.out || {}); return r; };

  // 1. 曆法：第一屆夏 20 日（第 50 日），前 10 日開報名；那天有大事件就延 10 日
  await run(() => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    window.at = (D, m) => { S.t = (D - 1) * 1440 + m; };
    window.spTick = () => {};
    window.tick = () => { passTime(2); draw(performance.now()); };   // 場面（長案、人、圈）在畫面更新時擺   // 跳日子時鎮上選位會用到別處的資料（與大會無關），測試裡先關掉
    window.rest = () => { P.fat = 0; P.sat = 100; P.hp = maxHp(); P.bleed = P.poison = 0; };
    window.ringIn = () => { const c = TN.ring; P.x = c[0] - 1; P.y = c[1]; P._path = null; };
    ok(tnNextD(1) === 50 && tnNextD(54) === 95, '日期不對 ' + tnNextD(1) + ',' + tnNextD(54));
    at(39, 600); tick(); ok(!tnNow() && !tournOn(), '第 39 日就開了');
    const eb0 = window.evtBusy; window.evtBusy = () => true; at(40, 600); tick();   // evt.js 的 evtBusy 是宣告的函式，刪不掉，要還原
    ok(tnNow() && tnNow().D === 60, '大事件沒延 10 日 ' + (tnNow() && tnNow().D)); out.delay = tnNow() && tnNow().D;
    S.tourn = null; window.evtBusy = eb0; at(40, 600); tick();
    ok(tnNow() && tnNow().D === 50 && tournOn() && tnStage() === 'notice', '沒開報名');
    ok(S.log.slice(-6).some(l => l.t.includes('【大會】')), '沒有開報名的告示');
    P.x = 101; P.y = 30; draw(performance.now()); ok(OB[K(102, 29)] === O.TBOARD, '鐵鋪門口沒有報名榜');
    return { fail, out };
  });
  await shot('01_board');

  // 2. 交件：只收自己打的（打造帳）、預審要良品；洪爐會免報名費
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    rest(); P.gold = 300; addItem('saber', 1, 0, 'legend');   // 買來的：不在打造帳
    ok(!tnEntries(tnNow()).length, '買來的兵器也能交');
    const me = { by: P.name || '你' }; TN_MK = 1; addItem('spear', 1, 0, undefined, 0, me); addItem('saber', 1, 0, 'legend', 1, me); TN_MK = 0;   // 打造的都記著是誰打的（skx_wi.js）
    const L = tnEntries(tnNow()); out.entries = L.map(([it]) => itemName(it));
    ok(L.length >= 2, '打的兵器沒列出來');
    const sp = L.find(([it]) => it.id === 'spear'); ok(tnSubmit(sp[1]).includes('良品'), '凡品沒被預審擋下');
    const g0 = P.gold, sb = tnEntries(tnNow()).find(([it]) => it.id === 'saber' && it.lk === 1);
    ok(tnSubmit(sb[1]).includes('交給主辦') && P.gold === g0 - 5 && tnNow().mine && tnNow().mine.lk === 1, '交件沒成或沒收 5 兩');
    ok(!countItem('saber', 'legend') || countItem('saber', 'legend') === 1, '交出去的那把還在背包');
    ok(tnScore(tnNow().mine, 50) >= 70 + 20 + 3 - 5, '評分沒算品級、用料、匠印 ' + tnScore(tnNow().mine, 50));
    out.score = tnScore(tnNow().mine, 50);
    // 打開報名榜的小選單
    P.x = 102; P.y = 30; tnBoardForge(); ok(document.body.innerText.includes('你交了'), '報名榜沒顯示你交的');
    return { fail, out };
  });
  await shot('02_submit');
  await p.evaluate(() => closePanel());

  // 4. 比武報名：沒名氣要預選（鍛劍前一日在校場圈裡打）；不致死
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    rest(); at(48, 600); gotoMap('guandao', 71, 19); rest();
    const q = tnQual('duel'); ok(!q.ok && q.door === 'prelim', '沒名氣卻直接收');
    at(49, 600); tick();
    ok(OB[K(TN.cboard[0], TN.cboard[1])] === O.TBOARD && TN.flags.some(([x, y]) => OB[K(x, y)] === O.TFLAG), '校場沒有比武榜或彩旗');
    ok(Object.keys(OVAR).some(k => OB[k] === O.TRING), '預選那天沒畫圈');
    P.gold = 100; tnPrelim(); const f = tnNow().fight; ok(f && f.kind === 'pre' && tnFightEnt(), '預選對手沒在圈裡');
    tick(); ok(!tnFight().on, '人在圈外就開打');
    ringIn(); tick(); ok(tnFight() && tnFight().on && tnFightEnt().aw, '進圈沒開打');
    const e = tnFightEnt(); e.hp = Math.floor(e.mhp * 0.15); tick();
    ok(!tnFight() && tnNow().pre === 1 && tnNow().duelIn === 1 && !e.dead === false, '贏了預選沒入選');
    ok(!S.ents.some(x => x.tnMe) && S.stats.kills === 0, '對手死了或算殺人');
    return { fail, out };
  });

  // 5. 陪練（鍛劍前三日起）、存讀檔
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const s = S.ents.find(e => e.def === 'px_s2' && !e.dead); s.st = 'n';
    const o = talkOpts(s, 0).find(x => x.act === 'tn_spar'); ok(o, '兵頭上沒有陪練');
    const g0 = P.gold; tnNow().spar = 0; tnSpar(s); ok(P.gold === g0 + 8 && tnNow().spar === day(), '陪練沒給錢');
    const js = serialize(); loadState(js); ok(tnNow() && tnNow().duelIn === 1 && tnNow().mine, '讀檔後大會的狀態不見了');
    return { fail, out };
  });

  // 3. 鍛劍評選：10:00 長案擺出來、匠人站在作品後面、評審一把一把看；看完唱名次
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    rest(); at(50, 590); gotoMap('wild', 104, 35); rest(); tick();
    ok(OB[K(102, 31)] === O.TTABLE && OB[K(105, 31)] === O.TTABLE, '長案沒擺');
    for (let i = 0; i < 10; i++) tick();
    const c = tnNow(); ok(c.fr && c.fr.length >= 5 && !c.rev && tnWatchingForge(), '評選沒開始或人在旁邊卻直接唱完');
    ok(S.ents.some(e => e.def === 'tn_judge') && S.ents.filter(e => /^tn_j\d/.test(e.def)).length >= 3, '評審與匠人沒站出來');
    out.forge = c.fr.map(r => (r.me ? '你' : r.n) + r.s); window.G0 = [P.gold, fameOf('jiang')];   // 截圖時沒按鍵，評選會自己往下走
    for (let i = 0; i < 20; i++) tick();
    return { fail, out };
  });
  await shot('03_forge');
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const [g0, j0] = G0;
    for (let i = 0; i < 40 && !tnNow().rev; i++) tick();
    const c = tnNow(); ok(c.rev && c.fw === P.name, '你沒得魁首 ' + c.fw);
    ok(P.gold === g0 + 60 && fameOf('jiang') >= j0 + 15 && tnTitle() === '百煉魁首' && c.ask, '魁首的獎不對 ' + [P.gold - g0, fameOf('jiang') - j0, tnTitle(), c.ask]);
    // 賣給洪爐會
    const n = tnPrizePrice(c.mine), g1 = P.gold; tnSell(); ok(P.gold === g1 + n && c.pz && c.pz.me && !c.ask, '賣給洪爐會沒成');
    out.prize = [n, itemName(c.pz.it)];
    return { fail, out };
  });

  // 6. 比武那天：對戰表、輪到你進圈、別人在圈裡過招、郎中包紮、奪冠
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    window.TOURN_FORCE = { m: 0 };   // NPC 對 NPC：排在前面的那位贏
    rest(); at(53, 500); gotoMap('guandao', 74, 18); rest(); tick();
    const c = tnNow(); ok(c.br && c.br.L.length === 8 && c.br.L[0].me, '對戰表不對');
    out.bracket = c.br.L.map(x => (x.me ? '你' : x.n) + x.s);
    ok(c.br.L.every(x => x.me || (x.s >= 1 && x.s <= 6)), '對手強度超出 1–6');
    for (let i = 0; i < 40; i++) tick();
    ok(c.fight && c.fight.kind === 'duel' && tnFightEnt(), '九點沒叫你上場');
    ok(S.ents.filter(e => e.tnFan).length >= 4 && S.ents.some(e => e.def === 'np_wen' && Math.abs(e.x - TN.med[0]) + Math.abs(e.y - TN.med[1]) <= 3), '沒有圍觀的人或醫官沒在圈邊');
    return { fail, out };
  });
  await shot('04_duel_wait');
  await p.evaluate(() => { tnPanel(); });
  await shot('05_bracket');
  await p.evaluate(() => closePanel());
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const c = tnNow(); 
    ringIn(); tick(); const e = tnFightEnt(); ok(tnFight() && tnFight().on, "進圈沒開打"); if (!e) return { fail, out };
    // 對手掉到兩成判你贏；郎中把你掉的生命補回一半
    P.hp = Math.round(maxHp() * 0.4); const h0 = P.hp; e.hp = Math.floor(e.mhp * 0.15); tick();
    ok(!S.over && c.br.W[0] === 0, '第一輪沒判你贏 ' + JSON.stringify(c.br.W));
    ok(P.hp >= h0 + Math.floor((maxHp() - h0) / 2) - 1, '郎中沒包紮');
    // 第一輪其他三場：人在校場就真的在圈裡打
    P.x = 74; P.y = 18; tick();
    ok(c.bq && S.ents.filter(x => x.tnB !== undefined).length === 2, '別人那一場沒在圈裡打');
    out.bout = S.ents.filter(x => x.tnB !== undefined).map(x => [eName(x), x.x, x.y]);
    return { fail, out };
  });
  await shot('06_bout');
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const c = tnNow(), kills = S.stats.kills;
    for (let r = 0; r < 3 && !c.over; r++) {
      for (let i = 0; i < 400 && !c.fight && !c.over; i++) tick();
      if (c.over) break;
      rest(); ringIn(); tick(); const e = tnFightEnt(); if (e) { e.hp = 1; tick(); }
    }
    ok(c.over && c.dw === P.name, '你沒奪冠 ' + c.dw);
    ok(tnTitle() === '刀成人成', '自己的刀自己奪冠沒得刀成人成 ' + tnTitle());
    ok(countItem(c.pz.it.id, gradeOf(c.pz.it)) >= 1, '頭獎沒回到你手上');
    ok(S.stats.kills === kills && !S.ents.some(x => x.tnB !== undefined || x.tnMe), '比武算了殺人或有人留在圈裡');
    out.title = tnTitle(); out.wu = fameOf('wu');
    delete window.TOURN_FORCE;
    return { fail, out };
  });

  // 7. 走出圈算認輸；生命掉到兩成判輸（下一屆：冬 5 日）
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    rest(); at(85, 600); tick(); const c = tnNow(); ok(c && c.D === 95, '冬場沒開 ' + (c && c.D));
    at(97, 1250); tick(); ok(!tnNow().br === false, '前一夜沒排表');
    c.duelIn = 0; tnNow().br = null; tnSetupDuel();
    // 暗盤：前一夜在鬼市找黑水牙郎
    S.black = S.black || {}; S.black.intro = 1; const ya = { k: 'npc', def: 'gs_ya', st: 'n', x: P.x + 1, y: P.y };
    ok(talkOpts(ya, 0).some(o => o.act === 'tn_dark'), '牙郎頭上沒有暗盤 ' + JSON.stringify([c.br && c.br.r, c.br && c.br.W, c.duelIn, c.pre, c.over, gmOpen(), DEF.gs_ya && DEF.gs_ya.id, talkOpts(ya, 0).map(o => o.act)]));
    P.gold = 200; tnDark(); hmEl.querySelector('[data-act="c"][data-arg="0"]').click(); ok(c.bk.length === 1 && P.gold === 180, '暗盤沒收注');
    // 你沒報名：比武那天人不在校場，就照結果算；暗盤結算
    rest(); P.x = 74; P.y = 30; at(98, 1030); tick();
    ok(c.over && c.bk[0].w !== undefined, '人不在時比武沒算完或暗盤沒結算');
    return { fail, out };
  });
  // 走出圈、兩成判輸：直接開一場預選（下一屆的 D−1）
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    rest(); at(165, 600); tick(); const c = tnNow(); out.next = c && c.D;
    at(c.D - 1, 600); P.x = 74; P.y = 18; tick(); P.gold = 100;
    tnPrelim(); ringIn(); tick(); P.x = TN.ring[0]; P.y = TN.ring[1] + 4; tick();
    ok(c.pre === -1 && !c.duelIn && !S.over, '走出圈沒判認輸');
    c.pre = 0; tnPrelim(); ringIn(); tick(); P.hp = Math.floor(maxHp() * 0.1); tick();
    ok(c.pre === -1 && !S.over && P.hp > 0, '兩成以下沒判輸或死了');
    c.pre = 0; tnPrelim(); ringIn(); tick(); playerDie('測試'); ok(!S.over && c.pre === -1, '圈裡被打倒變成真的死');
    return { fail, out };
  });

  // 8. 擺攤（比武那天的空草蓆）
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const c = tnNow(); rest(); at(c.D + 3, 500); P.x = TN.mat[0] - 1; P.y = TN.mat[1]; tick(); draw(performance.now());
    ok(OB[K(TN.mat[0], TN.mat[1])] === O.TMAT, '圈邊沒有空草蓆');
    addItem('pot_hp', 7); const n0 = countItem('pot_hp'), g0 = P.gold; tnStall();
    ok(countItem('pot_hp') === n0 - 5 && P.gold > g0, '擺攤沒賣五份');
    tnFinishDuel();
    return { fail, out };
  });

  // 9. 你的刀被 NPC 冠軍拿走：30 日內路上的劫匪兩成是他（打倒拿回來）
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    gotoMap('wild', 84, 50); rest();
    S.tourn.prize = { it: { id: 'saber', q: 'rare' }, hn: '韓平', s: 5, look: TN_FAN_LOOK[0], until: day() + 30 };
    window.TOURN_FORCE = { blade: 0 }; const e = spawnFoe('bandit', 84, 47); delete window.TOURN_FORCE;
    ok(e.tnBlade && eName(e).includes('韓平'), '劫匪不是拿走刀的人');
    const n0 = countItem('saber', 'rare'); killEnt(e, P); P.x = e.x; P.y = e.y; for (const g of S.gitems.filter(g => g.x === e.x && g.y === e.y && g.id === 'saber')) { addItem(g.id, g.n, 0, g.q); S.gitems.splice(S.gitems.indexOf(g), 1); }
    ok(countItem('saber', 'rare') === n0 + 1 && !S.tourn.prize, '刀沒拿回來');
    return { fail, out };
  });

  // 10. 慕名挑戰：武名小有名氣，走在路上有人攔
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    rest(); at(day() + 2, 600); tick(); fameS().v.wu = Math.max(fameOf('wu'), 25); S.tourn.chal = 0;
    let rx = -1, ry = -1; for (let y = 45; y < 70 && rx < 0; y++) for (let x = 60; x < 100; x++) if (ROAD[K(x, y)] && !inTown(x, y) && passable(x, y) && !entAt(x, y)) { rx = x; ry = y; break; }
    P.x = rx; P.y = ry; window.TOURN_FORCE = { chal: 0 }; tnChalHour(); delete window.TOURN_FORCE;
    const e = S.ents.find(x => x.tnCh); ok(e, '沒人攔路 ' + JSON.stringify([fmTier(fameOf('wu')), rx, ry, mapId(), tnStage()]));
    if (e) {
      interactPanel(e); ok(HEAD && HEAD.rows()[0].some(o => o.act === 'tn_fight'), '攔路的人頭上沒有應戰');
      HEAD.on.tn_fight.call(HEAD); const f = tnFightEnt(); ok(f && S.tourn.chalF && S.tourn.chalF.on, '應戰沒開打');
      const g0 = P.gold, w0 = fameOf('wu'); f.hp = 1; tick();
      ok(P.gold === g0 + 10 && fameOf('wu') > w0 && !S.tourn.chalF, '贏了挑戰沒給錢與武名');
    }
    return { fail, out };
  });

  // 11. 說明頁
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const hp = helpPages(), pg = hp.find(x => x[0] === '大會');
    ok(pg && pg[1].includes('鍛劍') && pg[1].includes('白灰圈'), '說明頁沒有大會'); out.help = pg && pg[0];
    return { fail, out };
  });

  console.log(JSON.stringify(outs, null, 1));
  const bad = errs.filter(e => !/favicon|net::ERR_FILE_NOT_FOUND|Failed to load resource/.test(e));
  if (bad.length) fails.push(...bad);
  console.log(fails.length ? 'FAIL\n' + fails.join('\n') : 'tourn OK');
  await b.close(); process.exit(fails.length ? 1 : 0);
})();
