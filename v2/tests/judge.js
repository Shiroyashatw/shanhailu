// V2-KB：判決值 J 與判決、軍規、待決期（看得到的牢房、獄卒端飯、預告、08:00 會客撈人五條）、逃獄／買通／贖罪的數字、伏法結局（義莊不收屍）、鬥坑收屍、說明頁。
// 用法：node v2/tests/judge.js [截圖資料夾]
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const SHOT = process.argv[2];
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: SHOT ? 2 : 1 });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents);
  const shot = async (n) => { if (!SHOT) return; await p.waitForTimeout(400); await p.screenshot({ path: `${SHOT}/${n}.png` }); };
  const fails = [], outs = {};
  const run = async (fn, arg) => { const r = await p.evaluate(fn, arg); fails.push(...r.fail); Object.assign(outs, r.out || {}); return r; };
  await p.evaluate(() => {
    window.at = (h, d) => { S.t = ((d || 4) - 1) * 1440 + h * 60; SHL_TIME._force({ wx: 'clear' }); };
    window.fresh = () => { newGame(); closePanel(); at(10); P.x = 90; P.y = 25; P.law = null; lawSt(); S.rep = {}; P.hp = maxHp(); P.sat = 90; };
    window.felony = (o, ch) => { fresh(); const s = lawSt(); s.w = 40; s.felony = true; s.charges = ch || ['kill_innocent']; P.wanted = 4; Object.assign(window, { _o: o || {} }); lawArrest(_o); return lawSt().case; };
  });

  // 1. 判決值 J（純函式）：照舊版的各項；J ≥ 5 斬，否則押前線
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const J = (o) => lawJudge(Object.assign({ tier: 'normal', sponsors: 0 }, o));
    out.j = [J({ nKill: 1 }).J, J({ tier: 'xiong', nKill: 5 }).J, J({ nKill: 1, sponsors: 2 }).J, J({ nKill: 1, surrender: 1 }).J, J({ nKill: 1, fight: 1 }).J, J({ nKill: 1, fugitive: 1 }).J, J({ tier: 'bad', blood: 1 }).J];
    ok(out.j.join() === '2,8,-2,-1,1,5,5', 'J 各項不對 ' + out.j);
    ok(J({ nKill: 1 }).verdict === 'front' && J({ tier: 'xiong', nKill: 5 }).verdict === 'death' && J({ nKill: 1, fugitive: 1 }).verdict === 'death' && J({ nKill: 3, sponsors: 1 }).verdict === 'front', '判決分界不在 5');
    ok(J({ traffick: 1, renluTier: 4, captives: 1, trafficN: 3 }).parts.Jrenlu === 5 && J({ massacre: 1 }).parts.Jcrime === 3, '人路、屠殺的分數不對');
    return { fail, out };
  });

  // 2. 王法的重罪：待決 48 小時押前線、判決書上有 J 的拆解；軍規（破曉逃兵）：判斬、待決 48 小時
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    let C = felony();
    out.wang = { J: C.J, v: C.verdict, h: (C.end - S.t) / 60, jur: C.jur };
    ok(C.stage === 'pend' && C.verdict === 'front' && C.end - S.t === LAW.PEND_H.wang.front * 60 && C.jur === 'wang', '王法的押前線待決期不對');
    ok(P.x === JAIL_POS[0] && P.y === JAIL_POS[1] && !PANEL && !document.getElementById('jailbox').hidden && statTip('jail').includes('判決分數 J'), '被抓跳了面板、左上沒有框或「？」沒有判決分數');   // V2-BA
    ok(lockFor(jailDoor().k) === 9 && OB[jailDoor().k] === O.DOOR, '關著時牢門從裡面打得開');
    // 第二次：逃犯 +3 → 判斬，待決 120 小時
    fresh(); const s = lawSt(); s.w = 60; s.felony = true; s.fugitive = true; s.charges = ['kill_innocent']; lawArrest({}); C = s.case;
    ok(C.verdict === 'death' && C.end - S.t === LAW.PEND_H.wang.death * 60, '逃犯沒判斬或待決期不對 ' + C.J);
    // 軍規
    fresh(); S.mil = { deserter: 1 }; const s2 = lawSt(); s2.w = 30; s2.felony = true; s2.charges = ['mil_desert']; s2.deserter = 1; lawArrest({}); C = s2.case;
    out.jun = { v: C.verdict, jur: C.jur, h: (C.end - S.t) / 60 };
    ok(C.jur === 'jun' && C.verdict === 'death' && C.end - S.t === LAW.PEND_H.jun.death * 60, '軍規的逃兵沒判斬 ' + JSON.stringify(out.jun));
    closePanel();
    return { fail, out };
  });

  // 3. 牢飯：18:00 獄卒走到柵前、碗推進來；判決書截圖
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const C = felony(); at(17); C.hk = Math.floor(S.t / 60); C.end = S.t + 48 * 60; closePanel();
    const sat0 = P.sat; lawJail('next');
    ok(hour() === 18 && P.sat > sat0, '等到下一件事沒停在牢飯 ' + hour());
    ok(S.ents.some(e => e.def === 'jl_guard'), '獄卒沒來');
    out.mealAt = S.t;
    return { fail, out };
  });
  await p.waitForTimeout(1200);
  await run(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); }, d = jailDoor(), g = S.ents.find(e => e.def === 'jl_guard');
    ok(g && g.x === d.out[0] && g.y === d.out[1], '獄卒沒走到柵前');
    ok(OB[K(d.inn[0], d.inn[1])] === O.FR_BOWL, '碗沒推進牢裡');
    P.x = d.inn[0] - 1; P.y = d.inn[1]; unstick(); UI.refresh();
    return { fail };
  });
  await shot('牢房_獄卒端飯');
  await p.evaluate(() => jailDoorMenu()); await shot('牢門');
  // V2-LB 端飯中途存讀檔：獄卒不會留在柵前到下一頓
  await run(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); };
    ok(S.ents.some(e => e.def === 'jl_guard'), '存檔前獄卒不在');
    ok(loadState(serialize()) && !S.ents.some(e => e.def === 'jl_guard') && lawSt().case, '端飯中途存讀檔，獄卒還站在柵前');
    return { fail };
  });

  // 4. 預告：執行前 24／6／1 小時各一次
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const C = felony(); closePanel(); let n = 0;
    while (lawSt().case === C && C.stage === 'pend' && n++ < 80) { jailWait(true); if (lawSt().case && lawSt().case.due) break; }
    out.noticed = C.noticed;
    ok([24, 6, 1].every(h => C.noticed.includes(h)), '預告沒有 24／6／1 ' + C.noticed);
    return { fail, out };
  });

  // 5. 08:00 會客：條件合的人站在柵外；見天星的掌櫃、答應 → 案子了結、通緝 −60、牢門開了
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const C = felony(); P.gold = 500; S.rep = { dawn: 20, crow: 10 }; P.karma = 0; at(7); C.hk = Math.floor(S.t / 60); C.end = S.t + 100 * 60; closePanel();
    lawJail('next');
    out.vis = C.vis.slice();
    ok(hour() === 8 && ['r_dawn', 'r_star', 'r_crow'].every(r => C.vis.includes(r)) && !C.vis.includes('r_black'), '會客的人不對 ' + C.vis);
    ok(C.vis.every(r => S.ents.some(e => e.def === JV_DEF[r])), '訪客沒站到柵外');
    jailTalk('r_star');
    ok(HEAD && HEAD.e.def === 'jv_star' && HEAD.rows()[0][0].act === 'jv_yes', '頭上沒有答應／不必');
    return { fail, out };
  });
  await shot('撈人_柵外的天星掌櫃');
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const w0 = lawSt().w, g0 = P.gold, cost = rescueCost('r_star', lawSt().case); headDo('jv_yes');
    out.star = { cost, w: [w0, lawSt().w] };
    ok(!lawSt().case && lawSt().w === Math.max(0, w0 - 60) && P.gold === g0 - cost && cost === Math.ceil(1.5 * BOUNTY(40)), '天星買命不對 ' + JSON.stringify(out.star));
    ok(S.doors[jailDoor().k] && S.doors[jailDoor().k].o && !S.ents.some(jailx), '放人後牢門沒開或訪客沒走');
    return { fail, out };
  });

  // 6. 其餘四條：破曉改押前線 7 天、祭祀處減一等、鴉衛欠一件事、黑水劫囚成逃犯
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const visit = () => { const C = lawSt().case; at(7); C.hk = Math.floor(S.t / 60); C.end = S.t + 200 * 60; jailWait(true); return C; };
    // 破曉：斬改押前線
    fresh(); S.rep = { dawn: 20 }; let s = lawSt(); s.w = 60; s.felony = true; s.fugitive = true; s.charges = ['kill_innocent']; lawArrest({}); let C = visit();
    ok(C.vis.includes('r_dawn'), '破曉沒來'); lawRescue('r_dawn');
    ok(C.verdict === 'front' && C.dawn === 1 && C.end === C.t0 + LAW.PEND_H.wang.front * 60, '破曉沒改判押前線');
    // 祭祀處：押前線改勞役 5 天（要近 30 天有善行、100 兩）
    C = felony(null, ['rob']); P.gold = 200; lawSt().good30 = [{ wday: wday(), cls: 'heavy' }]; C = visit();
    ok(C.vis.includes('r_shrine'), '祭祀處沒來 ' + C.vis); lawRescue('r_shrine');
    ok(C.verdict === 'labour' && C.stage === 'jail' && C.days === 5 && P.gold === 100, '祭祀處沒改勞役');
    // 鴉衛：了結、通緝 −60；欠一件事，替鴉衛做事（聲望漲）就算還了；過期翻案
    C = felony(); S.rep = { crow: 8 }; C = visit(); lawRescue('r_crow');
    ok(!lawSt().case && lawSt().crowDebt, '鴉衛沒撈或沒記人情'); facRep('crow', 1, '測試'); ok(!lawSt().crowDebt, '鴉衛的人情還了沒清');
    C = felony(); S.rep = { crow: 8 }; C = visit(); lawRescue('r_crow'); lawSt().crowDebt.d = day() - 16; lawSt().wday = -1; lawDaily();
    ok(!lawSt().crowDebt && lawSt().w >= 39, '鴉衛的人情過期沒翻案 ' + lawSt().w);
    // 黑水：成逃犯、人在門外、欠人情
    C = felony(); hsRepAdd(12, '測試'); P.gold = 500; C = visit();
    ok(C.vis.includes('r_black'), '黑水沒來'); const cost = rescueCost('r_black', C); lawRescue('r_black');
    out.black = cost;
    ok(!lawSt().case && lawSt().fugitive && lawSt().hsDebt && cost === Math.ceil(.4 * BOUNTY(40)) && !inCell(), '黑水劫囚不對');
    // V2-LB 黑水的人情過期：黑水敵意 +30（舊版 H_BREACH）；結了仇、碰過人路的人黑水不撈，鴉衛不撈人路的人
    lawSt().hsDebt.d = day() - LAW.FIX.black.due - 1; lawSt().wday = -1; lawDaily(); out.hsHost = evS().host.hs;
    ok(!lawSt().hsDebt && evS().host.hs === LAW.H_BREACH, '黑水的人情過期沒結仇 ' + evS().host.hs);
    C = felony(); hsRepAdd(12, '測試'); evS().host.hs = 30; P.gold = 500; C = visit(); ok(!C.vis.includes('r_black'), '結了仇黑水還來撈');
    fresh(); const rl0 = S.renlu; S.renlu = Object.assign({}, rl0, { tier: 1 }); Object.assign(lawSt(), { w: 40, felony: true, charges: ['kill_innocent'] }); hsRepAdd(12, '測試'); S.rep = { crow: 8 }; P.gold = 500; lawArrest({}); C = visit();
    ok(C.renluTier === 1 && !C.vis.includes('r_black') && !C.vis.includes('r_crow'), '碰過人路鴉衛、黑水還來撈 ' + C.vis); S.renlu = rl0;
    return { fail, out };
  });

  // 7. 自己出去：逃獄機率、買通獄卒、贖罪的數字（舊版）
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const C = felony(); out.nums = { esc: escapeP(), bribe: guardBribeCost(C), parole: paroleCost(C) };
    ok(Math.abs(escapeP() - .10) < 1e-9 && guardBribeCost(C) === 100 && paroleCost(C) === 350, '逃獄、買通、贖罪的數字不對 ' + JSON.stringify(out.nums));
    at(10); lawJail('escape'); ok(lawSt().case === C, '白天也能逃獄');
    at(23); const E = LAW.ESCAPE, lo = E.lo; E.lo = 1; lawJail('escape'); E.lo = lo;
    ok(!lawSt().case && lawSt().fugitive && lawSt().w >= 60 && !inCell(), '逃獄成功沒成逃犯或還在牢裡');
    const C2 = felony(); P.gold = 300; const bp = LAW.BRIBE_GUARD.p; LAW.BRIBE_GUARD.p = 0; lawJail('bribe'); LAW.BRIBE_GUARD.p = bp;
    ok(lawSt().case === C2 && C2.bribed && P.gold === 200, '買通失敗沒扣錢'); lawJail('bribe'); ok(P.gold === 200, '同一案買通了兩次');
    const C3 = felony(); P.gold = 400; lawSt().good30 = [{ wday: wday(), cls: 'heavy' }]; lawJail('parole');
    ok(C3.stage === 'jail' && C3.days === 7 && lawSt().w === 5 && P.gold === 50, '贖罪沒改判坐牢 7 天');
    closePanel();
    // V2-LB 苦主：當街傷了掌櫃（有職位、不是街上那一層）判決 J +2；傷了窯工不加
    const rp = reportP; reportP = () => 1;
    fresh(); crime('assault', { victim: S.ents.find(e => e.def === 'np_qian'), seenBy: [S.ents.find(e => e.def === 'np_qian')] }); const nb = lawSt().noble;
    Object.assign(lawSt(), { w: 40, felony: true, charges: ['kill_innocent'] }); lawArrest({}); const Cn = lawSt().case;
    fresh(); crime('assault', { victim: S.ents.find(e => e.def === 'kiln_w1'), seenBy: [S.ents.find(e => e.def === 'kiln_w1')] }); const nb2 = lawSt().noble; reportP = rp;
    out.noble = [nb, Cn.Jp.Jvictim, Cn.J, nb2];
    ok(nb === 1 && Cn.noble && Cn.Jp.Jvictim === 2 && !nb2, '苦主是官員或大戶沒加 J ' + out.noble);
    fresh(); lawSt().noble = 1; lawSt().w = 5; clearW(0); ok(!lawSt().noble, '通緝清了苦主沒清');
    closePanel();
    return { fail, out };
  });

  // 8. 伏法：時候到了是結局；義莊嫌隙 ≥ 3 沒人收屍
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    fresh(); const s = lawSt(); s.w = 80; s.felony = true; s.fugitive = true; s.charges = ['kill_innocent']; lawArrest({});
    gv().grudge = 3; let n = 0;
    while (!S.over && n++ < 40) jailWait(true);
    out.over = S.over;
    ok(S.over && S.over.end === 'exec' && PANEL && PANEL.locked, '時間到沒伏法');
    const t = panelEl.textContent; out.ep = panelEl.querySelector('[data-testid=epitaph]') && panelEl.querySelector('[data-testid=epitaph]').textContent;
    ok(/伏法/.test(t) && /沒有墳/.test(t) && t.includes(P.name), '墓誌銘不對');
    ok(!/最後一次吃東西/.test(t), '伏法結局多了「最後一次吃東西」');   // V2-LB
    return { fail, out };
  });
  await shot('伏法結局');
  await run(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); };
    fresh(); const s = lawSt(); s.w = 80; s.felony = true; s.fugitive = true; s.charges = ['kill_innocent']; lawArrest({}); gv().grudge = 0;
    for (let n = 0; !S.over && n < 40; n++) jailWait(true);
    ok(/義莊的人收了屍/.test(panelEl.textContent), '義莊沒收屍');
    PANEL.on.again(); ok(!S.over && !PANEL || PANEL.title !== '伏法', '重新開始沒用');
    return { fail };
  });

  // 9. 鬥坑收屍：今晚坑裡死了鬥士，坑主頭上多「收屍」；一小時、2 兩、善行
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    fresh(); P.gold = 50;
    exitGo(MAPS.wild.exits.find(e => e.to === 'guandao')); at(21, 3); outBack(S.t); blk().intro = 2;
    for (let sd = 1; [3].some(n => raidAt(n) !== null); sd++) S.seed = sd;
    dyTick(); dyMapSync(); P.x = 20; P.y = 64; MAPS.guandao.tick({});
    const x = S.eb.pit, r = x.roster[0]; pitDrop(r.id);
    ok(x.bodies && x.bodies.list.length === 1 && x.bodies.list[0].n === r.n, '死了的鬥士沒記成屍首');
    const k = pitBoss(); if (!k) { fail.push('坑主不在 ' + JSON.stringify({ t: S.t, night: nightOf(S.t), rn: dyS().rn, hunt: S.black && S.black.hunt, gm: gmOpen(), eb: S.ents.filter(e => /^eb_/.test(e.def || '')).map(e => e.def + (e.dead ? '†' : '')).join(), log: S.log.slice(-5).map(l => l.t) })); return { fail, out }; }
    P.x = k.x - 1; P.y = k.y; unstick(); if (mdist(k, P) > 1) { P.x = k.x; P.y = k.y + 1; }
    UI.interact(k); out.btn = HEAD && HEAD.rows().flat().map(o => o.act);
    ok(out.btn && out.btn.includes('pit_bury'), '坑主頭上沒有收屍');
    const t0 = S.t, k0 = P.karma; headDo('pit_bury');
    out.bury = { dt: S.t - t0, gold: P.gold, dk: P.karma - k0 };
    ok(S.t - t0 === 60 && P.gold === 52 && P.karma > k0 && !x.bodies.list.length, '收屍不是一小時 2 兩 ' + JSON.stringify(out.bury));
    pitDrop(x.roster[1].id); UI.interact(k);
    return { fail, out };
  });
  await shot('鬥坑收屍');

  // 10. 說明頁：「判決與前線」在打鬥與險地，不用捲
  await run(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); };
    ok(HELP_CAT['判決與前線'] === 2 && helpPages().some(pg => pg[0] === '判決與前線'), '說明頁沒有判決與前線');
    const card = FAC_PERK.dawn[0][3]; ok(card.includes(`押前線 ${LAW.FRONT.daysDawn} 天`) && !/輕刑/.test(card), '破曉聲望卡還寫改判輕刑 ' + card);   // V2-LB
    return { fail };
  });

  await b.close();
  console.log(JSON.stringify(outs));
  console.log('ERRS', errs);
  if (fails.length || errs.length) { console.log('FAIL', fails); process.exit(1); }
  console.log('judge ok');
})();
