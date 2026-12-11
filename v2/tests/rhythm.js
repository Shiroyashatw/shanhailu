// 第 37 批 7M 世界的節奏：騎馬跨圖打七折、外區過夜指最近的借宿處（沒人家寫搭營）、委託榜開到 20:00、客棧櫃台夜裡自己舀湯、
// 頭七天不擲隨機大事、人在別的大區時西山的大事只講一句、獸潮不報到別的大區、同一種路上的事隔三天才再來。
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = [];
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents);
  const r = await p.evaluate(() => {
    closePanel(); S.tut = 0; const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const rest = () => { P.fat = 0; P.sat = 80; P.thirst = 0; P.hp = maxHp(); P.wanted = 0; };
    const go = (m, x, y) => { gotoMap(m, x, y); P.x = x; P.y = y; P._path = null; closePanel(); };
    rest(); P.gold = 500; S.t = 5 * 1440 + 9 * 60;

    // 1. 騎馬：出口路程打七折（四捨五入、至少 1）；不騎照舊；真的走的時間、提示、天下圖說明同一個數
    go('wild', 109, 65); const e = MAPS.wild.exits.find(x => x.to === 'miaoqun'), e2 = MAPS.wild.exits.find(x => x.to === 'guandao');
    ok(e.hours === 12 && e2.hours === 1, '不騎時路程變了 ' + [e.hours, e2.hours]);
    mountBuy('hy'); Object.assign(S.mount, { ride: 1, tie: 0, map: 'wild' }); mountSync();
    ok(mountRiding() && e.hours === 8 && e2.hours === 1 && MAPS.wild.exits.find(x => x.to === 'fuzhao').hours === 1, '騎著沒打折 ' + [e.hours, e2.hours]);
    ok(wmRouteText(wmRoute('wild', 'miaoqun')).includes('約 8 小時'), '天下圖的說明沒打折');
    exitAsk(e2.x, e2.y); ok(document.body.textContent.includes('騎馬快三成'), '出口選單沒寫騎馬'); closePanel(); UI.choiceClose && UI.choiceClose();
    const t0 = S.t; exitGo(MAPS.wild.exits.find(x => x.to === 'fuzhao')); ok(mapId() === 'fuzhao' && S.t - t0 === 60, '騎著走路口的時間不對 ' + (S.t - t0));
    S.mount.ride = 0; ok(MAPS.fuzhao.exits[0].hours === 2, '下了馬沒回原價');
    S.mount = { own: 0 };

    // 2. 外區天黑：有客棧指客棧（含 *_innb），沒客棧指借宿人家，沒人家寫搭營
    window.GUIDE_FORCE = true; const nearN = (m, x, y) => { go(m, x, y); S.t = 6 * 1440 + 18 * 60 + 30; P.gold = 3; P.room = 0; gdTick(); const L = gdNow().find(q => q.k === 'g1' || q.k === 'wbed'); return L && [L.text, L.go && gdWhere(L.go) ? gdWhere(L.go).n : null]; };
    out.near = {};
    for (const [m, want] of [['ganyuan', '弓戶客店'], ['zhaoyao', '招搖客店'], ['xibei', null], ['fuzhao', '郁荇'], ['zhenxi', '西城客棧']]) { const n = nearN(m, 56, 40); out.near[m] = n; ok(n && (want ? n[1] === want : n[1] && n[1] !== '老窯客棧'), m + ' 指錯了 ' + JSON.stringify(n)); }
    const nx = nearN('xishan', 30, 30); out.near.xishan = nx; ok(nx && !nx[1] && nx[0].includes('搭營'), '西山道沒寫搭營 ' + JSON.stringify(nx)); window.GUIDE_FORCE = false;

    // 3. 委託榜開到 20:00
    go('wild', 60, 40); S.t = 7 * 1440 + 19 * 60 + 30; ok(boardOpen(), '19:30 榜沒開'); S.t = 7 * 1440 + 20 * 60; ok(!boardOpen(), '20:00 榜還開著');

    // 4. 客棧櫃台：沒人在對面時自己舀湯，錢照舊、飽食照舊；不是客棧的櫃台照舊一句話
    const z = BIDX.hy_inn; let cell = null; for (let k = 0; k < MW * MH && !cell; k++) if (OB[k] === O.COUNTER && ZN[k] === z) cell = k;
    S.t = 8 * 1440 + 60; P.sat = 5; P.gold = 10; ODEF[O.COUNTER].use(cell % MW, (cell / MW) | 0, cell);
    const btn = [...document.querySelectorAll('button')].find(x => x.textContent.includes('舀一碗')); ok(!!btn, '半夜客棧櫃台沒有湯');
    if (btn) btn.click(); ok(P.gold === 10 - INN.soup && P.sat > 30, '舀湯的錢或飽食不對 ' + [P.gold, P.sat]);
    closePanel();

    // 5. 頭七天不擲隨機大事；第八天起照擲
    window.EVT_RAND = true; S.evt = null; const X = evtS(); X.gap = 0;
    const r0 = Object.fromEntries(Object.keys(EVT_DEFS).map(k => [k, EVT_DEFS[k].roll])); for (const k in EVT_DEFS) EVT_DEFS[k].roll = () => 'huiyao';
    for (let d = 1; d <= 7; d++) evtDay(d); ok(!evtNow(), '頭七天開了大事');
    evtDay(8); ok(evtNow(), '第八天沒擲'); for (const k in r0) EVT_DEFS[k].roll = r0[k];
    // 6. 人在北山：西山的大事開始講一句「聽說」，其餘不進訊息列；回到西山照講
    S.evt = null; evtS(); go('zhenbei', 40, 40); const n0 = S.log ? S.log.length : 0, L = []; const lg = log; log = (t, c) => { L.push(t); return lg(t, c); };
    S.t = 30 * 1440 + 400; evtStart('plague', 'huiyao', day()); evtLog('【時疫】測試的一句', 'bad'); evtLog('【時疫】測試的第二句', 'bad');
    out.far = L.slice(); ok(L.filter(t => t.includes('聽說灰窯鎮')).length === 1 && !L.some(t => t.includes('測試')), '人在北山時西山的大事還在吵 ' + JSON.stringify(L));
    L.length = 0; go('wild', 60, 40); evtLog('【時疫】回來後的一句', 'bad'); ok(L.some(t => t.includes('回來後')), '回到西山沒講');
    S.evt.cur = null;
    // 7. 獸潮：人在北山不報
    go('zhenbei', 40, 40); L.length = 0; S.tide = { next: day(), start: 0, end: 0 }; festDawn(); ok(tideOn() && !L.some(t => /獸潮/.test(t)), '人在北山還報獸潮 ' + JSON.stringify(L));
    log = lg;

    // 8. 路上的事：同一種隔三天才再來
    go('wild', 84, 40); S.dyn = null; const seen = []; for (let d = 0; d < 60; d++) { S.t += 1440; dyEvDawn(); seen.push(S.dyn.ev.map(q => q.kind)); }
    let rep = 0; for (let i = 1; i < seen.length; i++) for (const k of seen[i]) for (let j = Math.max(0, i - 2); j < i; j++) if (seen[j].includes(k)) rep++;
    out.road = seen.reduce((a, x) => a + x.length, 0); ok(!rep && out.road >= 20, `路上的事隔不到三天又來 ${rep} 次（60 天共 ${out.road} 件）`);
    // 舊存檔：S.dyn 沒有 evr 讀得進來
    const o0 = JSON.parse(serialize()); if (o0.dyn) delete o0.dyn.evr; ok(loadState(JSON.stringify(o0)), '舊存檔讀不進來');
    return { fail, out };
  });
  console.log(JSON.stringify(r.out));
  const bad = r.fail.concat(errs);
  if (bad.length) { console.log('FAIL\n' + bad.join('\n')); process.exitCode = 1; } else console.log('全部通過');
  await b.close();
})();
