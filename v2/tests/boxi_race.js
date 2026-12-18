// V2-9A 鎮西跑馬場：場子蓋在東口關外（欄杆、看台、押注的棚子、馬廄、終點旗門、機台；從東口關走得到棚子前）、掌櫃與馬夫的時辰、
// 提示列寫下一場幾點、押注（扣錢、記下）、等開賽看一場（塞名次：中了照賠率領、近五場更新、記錄）、今天跑完了、下雪停賽（押的退回）、下雨泥地、
// 自己下場（沒馬不行、一天一次、報名費、催法：留力的比一路猛催的與不催的好；V2-0B 併進正賽、棄權）、大地圖與天下圖的記號。截圖到 LOGDIR 或 /tmp/v2boxi
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const url = 'file://' + path.resolve(__dirname, '../index.html');
const SHOT = (process.env.LOGDIR || '/tmp') + '/v2boxi'; fs.mkdirSync(SHOT, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents);
  const shot = async (n) => { await p.waitForTimeout(300); await p.screenshot({ path: `${SHOT}/${n}.png` }); };
  const r = await p.evaluate(() => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const at = (h, m, d) => { S.t = (d === undefined ? Math.floor(S.t / 1440) : d) * 1440 + h * 60 + (m || 0); SHL_TIME._force({ wx: 'clear' }); };
    P.gold = 300; gotoMap('zhenxi', 95, 40); at(9, 0, 2); mapTick({});
    // 1. 場子
    let rails = 0, track = 0; for (let y = 0; y < 26; y++) for (let x = 88; x < 112; x++) { if (OB[K(x, y)] === O.BX_RAIL) rails++; if (GR[K(x, y)] === G.TAMP && rcTrack(x, y)) track++; }
    ok(rails > 40 && track > 100, `賽道沒蓋好：欄杆 ${rails}、土道 ${track}`);
    ok(OB[K(...RC_BOOTH)] === O.BX_BOOTH && RC_STABLES.every(([x, y]) => OB[K(x, y)] === O.MT_STABLE) && Object.values(OB).includes(O.BX_GATE) && OB[K(RC_STAND[0], RC_STAND[1])] === O.BX_STAND, '棚子、馬廄、旗門、看台少了');
    // 從東口關外的路走到棚子前、走到賽道上（欄杆南邊的口子）
    const reach = (sx, sy, tx, ty) => { const seen = new Set([K(sx, sy)]), q = [[sx, sy]]; while (q.length) { const [x, y] = q.shift(); if (x === tx && y === ty) return true; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy, k = K(nx, ny); if (inb(nx, ny) && !seen.has(k) && passable(nx, ny)) { seen.add(k); q.push([nx, ny]); } } } return false; };
    ok(reach(95, 40, RC_BOOTH[0], RC_BOOTH[1] + 1), '從東口關外走不到押注的棚子前');
    ok(reach(95, 40, RC_C[0], RC_C[1] + Math.round(RC_OUT[1]) - 1), '從路上走不到賽道上');
    ok(MAPS.zhenxi.marks.some(m => m[0] === '跑馬場') && wmMarks('zhenxi').some(m => m.t === '馬'), '大地圖、天下圖沒有跑馬場的記號');
    // 2. 人
    ok(S.ents.some(e => e.def === 'zx_rcclerk') && S.ents.some(e => e.def === 'zx_groom'), '白天掌櫃、馬夫不在');
    out.hint = hintLine(objHint(K(RC_BOOTH[0] + 1, RC_BOOTH[1]))); ok(/押賽馬/.test(out.hint) && /下一場 10 點開跑/.test(out.hint), '棚子的提示列沒寫下一場 ' + out.hint);
    // 3. 押注
    P.x = RC_BOOTH[0]; P.y = RC_BOOTH[1] + 1; ODEF[O.BX_BOOTH].use(); ok(PANEL && PANEL.draw === rcDraw, '撞棚子沒開面板');
    ok(/近五場/.test(panelEl.textContent) && /馬夫/.test(panelEl.textContent) && /泥地/.test(panelEl.textContent), '面板上看不到近五場、馬夫的話、泥地');
    const k = rcKeyNext(S.t), od = rcOdds(k); out.odds = od;
    ok(od.win.every(o => o > 1) && od.place.every((o, i) => o >= 1.1 && o <= od.win[i]), '賠率不對 ' + JSON.stringify(od));
    const g0 = P.gold; ok(raceBet(2, 'win', 10) && raceBet(2, 'place', 5) && P.gold === g0 - 15 && rcS().bets.length === 2, '押不上');
    const g1 = P.gold; P.gold = 0.5; ok(!raceBet(1, 'win', 1) && S.log.slice(-1)[0].t === '銀兩不夠。', '沒錢還押得上'); P.gold = g1;
    // 4. 看一場：塞名次（押的 3 號跑第一）
    window.BOXI_FIX = [[2, 0, 1, 3, 4, 5]]; const F = rcField(k); const form0 = (rcS().form[F[2]] || []).length;
    ok(raceWatch() && S.t === rcStart(k), '等開賽時間不對');
    const want = Math.round((10 * od.win[2] + 5 * od.place[2]) * 100) / 100;
    ok(Math.abs(P.gold - (g1 + want)) < 0.02, `中了沒照賠率領：${P.gold - g1}／${want}`);
    ok(rcS().form[F[2]].slice(-1)[0] === 1 && rcS().form[F[0]].slice(-1)[0] === 2, '近五場沒更新');
    ok(S.boxi.st.race.n === 2 && S.boxi.st.race.w === 2 && !rcS().bets.length, '賽馬記錄不對 ' + JSON.stringify(S.boxi.st.race));
    ok(S.log.some(l => /你押.+獨贏，中了/.test(l.t)), '訊息列沒寫中了');
    // 5. 下午四點以後
    at(16, 30); ok(/今天的四場跑完了/.test(rcStatus(rcKeyNext(S.t))) && !raceBet(0, 'win', 1), '跑完了還能押');
    // 6. 下雨泥地、下雪停賽
    at(9, 0, Math.floor(S.t / 1440) + 1); SHL_TIME._force({ wx: 'rain' }); ok(rcMud(rcKeyNext(S.t)) && /泥地/.test(rcStatus(rcKeyNext(S.t))), '下雨沒寫泥地');
    SHL_TIME._force({ wx: 'clear' }); raceBet(0, 'win', 7); const g2 = P.gold; SHL_TIME._force({ wx: 'snow' });
    ok(/下雪/.test(rcStatus(rcKeyNext(S.t))) && !raceBet(0, 'win', 1), '下雪還能押');
    S.t = rcStart(rcKeyNext(S.t)) + 5; raceSync(); ok(P.gold === g2 + 7 && !rcS().bets.length && S.log.some(l => /停賽.+退回/.test(l.t)), '停賽押的沒退');
    SHL_TIME._force({ wx: 'clear' });
    // 7. 收攤：掌櫃傍晚走
    at(18); mapTick({}); ok(!S.ents.some(e => e.def === 'zx_rcclerk') && /才開/.test(boxiWhy('zx_race', 'race')), '傍晚還收注');
    // 8. 自己下場
    at(11, 0, Math.floor(S.t / 1440) + 1); mapTick({}); delete S.mount;
    ok(/自己的馬/.test(rcRideWhy()) && !raceRide(), '沒馬也能下場');
    S.mount = { own: 1, n: '棗兒', map: 'zhenxi', x: P.x, y: P.y, d: 0, ride: 1 };
    // 催法：一路猛催、不催、留到最後才催，各跑四百場比平均名次
    const avg = {}; for (const m of ['smart', 'mash', 'idle']) { let s = 0; for (let n = 0; n < 400; n++) { const H = rcField(n * 7 + 3).slice(0, 5).map(i => RC_H[i]).concat([RC_ME]), st = rcRun(H, false, rcRng(300 + n), (i, x) => i === 5 && RC_AUTO[m](x)); s += st.order.indexOf(5) + 1; } avg[m] = s / 400; }
    out.avg = avg; ok(avg.smart < avg.mash && avg.smart < avg.idle - 0.5, '留力的催法沒比較好 ' + JSON.stringify(avg));
    // V2-0B 下場併進正賽：報名排進下一場佔 6 號道、名單上看得到、自己那場不能押；上場等到開跑、跑出來的名次就是那一場的名次
    window.BOXI_RIDE = 'smart'; const g3 = P.gold, k8 = rcKeyNext(S.t);
    ok(raceRide() && rcS().rode === day() && rcS().in.k === k8 && P.gold === g3 - RC_FEE && S.boxi.st.ride === undefined, '報不上名');
    racePanel(); ok(/棗兒（你）/.test(panelEl.innerHTML) && /上場・棗兒/.test(panelEl.textContent) && /6 號道/.test(panelEl.textContent), '面板上看不到自己的馬在那一場 ' + panelEl.textContent.slice(-300));
    ok(rcHs(k8)[5].i < 0 && rcOdds(k8).win.length === 6 && /棗兒在這一場/.test(rcStatus(k8)), '那一場的名單、賠率沒算進你的馬'); closePanel();
    ok(!raceBet(0, 'win', 1) && /不能押/.test(S.log.slice(-1)[0].t), '自己下場的那一場還能押');
    ok(raceRide() && rcStart(k8) - S.t >= 1 && rcStart(k8) - S.t <= 2, '上場沒等到開跑 ' + (rcStart(k8) - S.t));
    const pl = RCA.ride.place; ok(Math.abs(P.gold - (g3 - RC_FEE + RC_PRIZE[pl])) < 0.01 && S.boxi.st.ride.n === 1, `下場的彩金不對：第 ${pl + 1}，${P.gold - g3}`);
    passTime(4, { safe: 1 }); ok(rcResult(k8).order.indexOf(5) === pl && rcS().last >= k8 && !(rcS().form[undefined]), '那一場的名次不是你跑出來的');
    ok(/今天跑過了/.test(rcRideWhy()) && !raceRide(), '一天能下場兩次');
    // 報了沒上場：棄權，報名費不退，那一場照原本的第六匹跑
    at(11, 0, Math.floor(S.t / 1440) + 1); mapTick({}); const g4 = P.gold, k9 = rcKeyNext(S.t);
    ok(raceRide() && rcMine(k9), '第二天報不上名'); S.t = rcStart(k9) + 3; raceSync();
    ok(rcS().in.x && !rcMine(k9) && P.gold === g4 - RC_FEE && S.log.some(l => /算棄權/.test(l.t)) && rcHs(k9)[5].i >= 0, '沒上場沒算棄權');
    delete window.BOXI_RIDE;
    return { fail, out };
  });
  // 截圖：場子、押注、跑到一半、下場
  await p.evaluate(() => { closePanel(); S.t = Math.floor(S.t / 1440) * 1440 + 1440 + 9 * 60 + 40; SHL_TIME._force({ wx: 'clear' }); P.x = 97; P.y = 22; P._path = null; mapTick({}); endTurn(); UI.refresh(); });
  await shot('跑馬場');
  await p.evaluate(() => { window.CAS_ANIM = true; racePanel(); RCA.sel = 1; raceBet(1, 'win', 5); renderPanel(); });
  await shot('押注的棚子');
  await p.evaluate(() => { PANEL.on.watch(); renderPanel(); });
  await p.waitForTimeout(6000); await shot('賽馬跑到一半');
  await p.waitForTimeout(7000); await shot('賽馬跑完');
  const r2 = await p.evaluate(() => { const fail = []; if (!RCA.done || !/頭馬/.test(panelEl.textContent)) fail.push('看完一場面板上沒寫名次'); return { fail }; });
  await p.evaluate(() => { closePanel(); rcS().rode = -1; S.mount = { own: 1, n: '棗兒', map: 'zhenxi', x: P.x, y: P.y, d: 0, ride: 1 }; racePanel(); PANEL.on.ride(); PANEL.on.ride(); renderPanel(); });   // 報名、上場
  for (let i = 0; i < 30; i++) { await p.keyboard.down('Space'); await p.waitForTimeout(120); await p.keyboard.up('Space'); await p.waitForTimeout(60); }
  await shot('自己下場');
  await p.waitForFunction(() => RCA.done, null, { timeout: 20000 });
  const r3 = await p.evaluate(() => { const fail = []; if (RCA.ride.place === undefined || !/你的馬跑第/.test(RCA.msg)) fail.push('真的按鍵下場沒跑完'); return { fail, place: RCA.ride.place }; });
  const fail = [].concat(r.fail, r2.fail, r3.fail, errs);
  console.log(JSON.stringify({ hint: r.out.hint, avg: r.out.avg, live: r3.place }));
  console.log(fail.length ? 'FAIL ' + JSON.stringify(fail, null, 1) : 'boxi_race ok'); process.exitCode = fail.length ? 1 : 0;
  await b.close();
})();
