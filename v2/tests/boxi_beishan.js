// V2-9G 北山與崑崙的玩：報酬率（放鴉賽、冰釣比大小各一萬局固定種子落在 85–95%；角抵、冰上擲石「按得準」賺、「亂按」虧）、
// 鎮北城校場角抵（時辰、教頭與三個兵、沒腰牌門衛放行、塞結果結算、疲累、連贏三個給聲望與稱呼、輸了重算）、寒淵冰道擲石（押東西、贏兩份、和退回、大雪不擲、冰部聲望）、
// 三危放鴉賽（押、等著看、塞名次照賠率付、近五場、過了 17 點不收）、單狐冰釣比大小、鎮北客店骰寶桌、走得到、說明頁、存讀檔、真的按鍵玩一場角抵與擲石。截圖到 LOGDIR 或 /tmp/v2boxi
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

  // 1. 報酬率
  const sim = await p.evaluate(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    S.seed = 20261217; CRO.clear(); window.SW3_GALE = false;
    let bw = 0, rw = 0, rp = 0; for (let d = 0; bw < 10000; d++) { if (d % 3 === 0) window.SW3_GALE = !window.SW3_GALE; const o = cwOdds(d), s0 = rcRun(crField(d).map(i => CR_B[i]), crWindy(d), rcRng(91000 + d)); bw += 6; rw += o.win[s0.order[0]]; rp += o.place[s0.order[0]] + o.place[s0.order[1]]; }
    delete window.SW3_GALE; out.crow = [rw / bw, rp / bw];
    let r = rcRng(9101), ret = 0; for (let n = 0; n < 10000; n++) { window.BOXI_FIX = [[6 + Math.floor(r() * 12), 6 + Math.floor(r() * 12)]]; ret += BX.G.diaobi.play({ bet: 1 }).ret; } out.diaobi = ret / 10000; delete window.BOXI_FIX;
    for (const [n, v] of [['放鴉賽獨贏', out.crow[0]], ['放鴉賽位置', out.crow[1]], ['冰釣比大小', out.diaobi]]) ok(v >= 0.85 && v <= 0.95, `${n}一萬局回收 ${(v * 100).toFixed(2)}% 不在 85–95%`);
    // 角抵：每個對手各兩千場，贏了拿回兩倍
    out.jd = {}; for (const pol of ['smart', 'mash']) { r = rcRng(9102); out.jd[pol] = JD_OPP.map((o, oi) => { let w = 0; for (let n = 0; n < 2000; n++) if (jdSim(oi, pol, r, false).sc[0] >= 2) w++; return 2 * w / 2000; }); }
    r = rcRng(9103); let wt = 0; for (let n = 0; n < 2000; n++) if (jdSim(1, 'smart', r, true).sc[0] >= 2) wt++; out.jdTired = 2 * wt / 2000;
    ok(out.jd.smart.every(v => v > 1) && out.jd.mash.every(v => v < 1), '角抵：按得準該賺、亂按該虧 ' + JSON.stringify(out.jd));
    ok(out.jd.smart[0] > out.jd.smart[2], '角抵：三個對手沒有由弱到強');
    ok(out.jdTired < out.jd.smart[1], '角抵：疲累高沒吃虧');
    out.cu = {}; for (const pol of ['smart', 'mash']) { r = rcRng(9104); const c = { me: 0, him: 0, tie: 0 }; for (let n = 0; n < 3000; n++) c[cuSim(pol, r)]++; out.cu[pol] = (c.me * 2 + c.tie) / 3000; }
    ok(out.cu.smart > 1 && out.cu.mash < 1, '擲石：按得準該賺、亂按該虧 ' + JSON.stringify(out.cu));
    // 擲石的撞擊：後手的石頭照直撞，前手那顆被撞開
    const st = { stones: [{ x: 80, y: 0, vx: 0, vy: 0, mine: 0, out: 0 }], t: 0 }; cuThrow(st, cuP(95), 0, 1, () => 0.5); let n = 0; while (st.moving && n++ < 3000) cuStep(st);
    ok(st.stones[0].x > 82 || st.stones[0].out, '擲石：撞上去前手的石頭沒被撞開');
    return { fail, out };
  });

  // 2. 校場角抵
  const r2 = await p.evaluate(() => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const at = (h, d) => { S.t = (d === undefined ? Math.floor(S.t / 1440) : d) * 1440 + h * 60; SHL_TIME._force({ wx: 'clear' }); };
    P.gold = 300; P.fat = 0; gotoMap('zhenbei', 49, 29); at(13, 2); mapTick({});
    ok(OB[K(...JD_AT)] === O.BEI_JAR && GR[K(47, 26)] === G.LOESS, '校場沒有酒罈架與沙圈');
    ok(!S.ents.some(e => e.def === 'zb_jdcoach') && !S.ents.some(e => e.def === 'zb_jd1'), '中午教頭、兵就在');
    out.h13 = hintLine(objHint(K(...JD_AT))); ok(/15–18 點才開/.test(out.h13), '還沒開提示列沒寫幾點 ' + out.h13);
    // 沒腰牌：平常擋、角抵的時辰放行
    P.x = 41; P.y = 31; ok(zbBlockWhy(41, 30), '平常沒腰牌沒擋內城門');
    at(16); mapTick({}); ok(!zbBlockWhy(41, 30) && S.log.some(l => /來角抵的/.test(l.t)), '角抵的時辰門衛沒放行');
    ok(['zb_jdcoach', 'zb_jd1', 'zb_jd2', 'zb_jd3'].every(id => S.ents.some(e => e.def === id && !e.dead)), '下午教頭或三個兵不在');
    P.x = 49; P.y = 28; out.h16 = hintLine(objHint(K(...JD_AT))); ok(/下場角抵/.test(out.h16) && /可以下場/.test(out.h16), '開了提示列沒寫可以下場 ' + out.h16);
    ODEF[O.BEI_JAR].use(); ok(PANEL && PANEL.draw === jdDraw && /後仰時推/.test(panelEl.textContent), '撞酒罈架沒開面板或沒寫規則');
    // 塞結果：贏一場拿回兩倍、走 20 分鐘、疲累 +5
    const rep0 = repOf('xuanwu');
    for (let oi = 0; oi < 3; oi++) { const g0 = P.gold, t0 = S.t, f0 = P.fat; window.BOXI_FIX = ['win']; ok(jdStart(oi, 5) && P.gold === g0 + 5 && S.t - t0 === 20 && P.fat >= f0 + 5, `角抵贏了錢、時間、疲累不對（第 ${oi + 1} 個）`); }
    ok(S.boxi.st.jiaodi.n === 3 && S.boxi.st.jiaodi.w === 3 && S.boxi.st.jiaodi.net === 15, '角抵記錄不對 ' + JSON.stringify(S.boxi.st.jiaodi));
    ok(repOf('xuanwu') === rep0 + 1 && beiS().jd.title && S.log.some(l => /角抵手/.test(l.t)), '連贏三個沒給聲望或稱呼');
    const e = S.ents.find(x => x.def === 'zb_jd1'); ok(/^角抵手，/.test(greetLine(e)), '鎮北城的人沒叫你角抵手');
    closePanel(); charPanel(); ok(/角抵手/.test(panelEl.innerHTML), '角色面板沒有角抵手'); closePanel();
    // 輸了：扣錢、連贏歸零；再連贏三個不重複給聲望
    const g1 = P.gold; window.BOXI_FIX = ['lose']; jdStart(2, 10); ok(P.gold === g1 - 10 && !beiS().jd.beat.length, '角抵輸了錢或連贏沒歸零');
    // 疲累高：吃虧（條子的格子窄）、面板寫出來
    P.fat = 70; ODEF[O.BEI_JAR].use(); ok(/疲累 70/.test(panelEl.textContent), '疲累高面板沒寫'); ok(jdNew(0, rcRng(1), jdTired()).tired && jdZone({ tired: 1 }, 0.5) === null && jdZone({ tired: 0 }, 0.5) === 'pull', '疲累高格子沒變窄');
    P.fat = 0; closePanel();
    // ACT_FAST 下沒有自動按法＝不按：被摔
    const g2 = P.gold; ok(jdStart(0, 1) && P.gold === g2 - 1 && BJDA.st.sc[1] === 2, '不按也沒輸');
    // 收攤上限
    bxSt('zb_jiaodi').net = 40; ok(/莊家今天收攤/.test(jdWhy(1)) && !jdStart(0, 1), '角抵淨贏到上限沒收攤'); bxSt('zb_jiaodi').net = 0;
    at(19); P.x = 41; P.y = 31; mapTick({}); ok(!S.ents.some(e => e.def === 'zb_jd1') && zbBlockWhy(41, 30), '收操後兵還在、門衛還放行');
    return { fail, out };
  });
  await p.evaluate(() => { closePanel(); S.t = Math.floor(S.t / 1440) * 1440 + 1440 + 16 * 60; P.x = 49; P.y = 29; mapTick({}); endTurn(); UI.refresh(); });
  await shot('9G校場角抵');

  // 3. 冰上擲石
  const r3 = await p.evaluate(() => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    gotoMap('hanyuan', 21, 44); S.t = Math.floor(S.t / 1440) * 1440 + 1440 + 11 * 60; SHL_TIME._force({ wx: 'clear' }); mapTick({});
    ok(OB[K(...CU_AT)] === O.BEI_STONES && OB[K(35, 43)] === O.BEI_HOUSE && GR[K(28, 43)] === G.HYN_RIM, '冰道、擲石架、圈沒擺好');
    ok(S.ents.some(e => e.def === 'hyn_cuman'), '擲石手不在');
    for (const [id, n] of CU_STAKE) takeItems(id, countItem(id));
    out.hint = hintLine(objHint(K(...CU_AT))); ok(/冰上擲石/.test(out.hint) && /押東西/.test(out.hint), '擲石架的提示列不對 ' + out.hint);
    ok(/冰鱒不夠/.test(cuWhy(0)) && !cuStart(0), '身上沒冰鱒也能押');
    addItem('dh_zun', 6); addItem('hyn_fat', 2); const rep0 = repOf('beihai');
    ODEF[O.BEI_STONES].use(); ok(PANEL && PANEL.draw === cuDraw && /冰部不收銀兩/.test(panelEl.textContent), '撞擲石架沒開面板或沒寫規則');
    const t0 = S.t; window.BOXI_FIX = ['win']; ok(cuStart(0) && countItem('dh_zun') === 8 && S.t - t0 === 30, '擲石贏了沒拿回兩份 ' + countItem('dh_zun'));
    window.BOXI_FIX = ['tie']; cuStart(0); ok(countItem('dh_zun') === 8, '和了東西沒退');
    window.BOXI_FIX = ['lose']; cuStart(2); ok(countItem('hyn_fat') === 1, '輸了鯨脂沒扣');
    ok(S.boxi.st.bingshi.n === 3 && S.boxi.st.bingshi.w === 1 && S.boxi.st.bingshi.net === 10 - 8, '擲石記錄（照東西的價錢）不對 ' + JSON.stringify(S.boxi.st.bingshi));
    ok(repOf('beihai') === rep0 + 1, '擲石贏了冰部聲望沒加');
    // 自動按法跑一局：六顆都擲出去了
    window.BEI_AUTO = 'smart'; cuStart(0); ok(BCUA.st.stones.length === 6 && BCUA.done, '自動一局沒擲完六顆'); delete window.BEI_AUTO;
    SHL_TIME._force({ wx: 'blizzard' }); ok(/大雪/.test(cuWhy()), '大雪還能擲'); SHL_TIME._force({ wx: 'clear' });
    S.t = Math.floor(S.t / 1440) * 1440 + 20 * 60; mapTick({}); ok(/才開/.test(cuWhy()) && !S.ents.some(e => e.def === 'hyn_cuman'), '晚上還能擲');
    return { fail, out };
  });

  // 4. 放鴉賽
  const r4 = await p.evaluate(() => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    gotoMap('sanwei', 40, 57); S.t = Math.floor(S.t / 1440) * 1440 + 1440 + 10 * 60; SHL_TIME._force({ wx: 'clear' }); window.SW3_GALE = false; P.gold = 300; mapTick({});
    ok(OB[K(...CR_AT)] === O.BEI_CROWB && OB[K(43, 58)] === O.BEI_PERCH, '名次板、鴉架沒擺');
    ok(/12–18 點才開/.test(hintLine(objHint(K(...CR_AT)))), '上午提示列沒寫幾點開');
    S.t += 3 * 60; mapTick({}); ok(S.ents.some(e => e.def === 'sw3_crowman'), '記名次的人不在');
    out.hint = hintLine(objHint(K(...CR_AT))); ok(/押放鴉賽/.test(out.hint) && /17 點放鴉/.test(out.hint), '名次板提示列不對 ' + out.hint);
    ODEF[O.BEI_CROWB].use(); ok(PANEL && PANEL.draw === crDraw && /近五場/.test(panelEl.textContent) && /老嘎/.test(panelEl.textContent) && /峰上風/.test(panelEl.textContent), '面板上看不到近五場、老嘎的話、風');
    const d = crDay(), od = cwOdds(d), g0 = P.gold; ok(crBet(3, 'win', 10) && crBet(3, 'place', 5) && P.gold === g0 - 15, '押不上');
    window.BOXI_FIX = [[3, 1, 0, 2, 4, 5]]; const F = crField(d);
    ok(crWatch() && S.t === crStart(d), '等著看時間不對');
    const want = Math.round((10 * od.win[3] + 5 * od.place[3]) * 100) / 100; ok(Math.abs(P.gold - (g0 - 15 + want)) < 0.02, `中了沒照賠率領：${P.gold - g0 + 15}／${want}`);
    ok(beiS().crow.form[F[3]].slice(-1)[0] === 1 && S.boxi.st.crow.n === 2 && S.boxi.st.crow.w === 2, '近五場或記錄沒更新');
    ok(S.log.some(l => /放鴉賽：先回來的是/.test(l.t)), '訊息列沒寫結果');
    ok(!crBet(0, 'win', 1) && /明天 12 點/.test(crStatus()), '飛過了還能押');
    // 押了人走：隔天照付
    closePanel(); S.t = Math.floor(S.t / 1440) * 1440 + 1440 + 13 * 60; crBet(0, 'place', 2); S.t = crStart(crDay()) + 30; mapTick({}); ok(!beiS().crow.bets.length, '押了人在別處沒結算');
    delete window.SW3_GALE; delete window.BOXI_FIX;
    return { fail, out };
  });

  // 5. 冰釣比大小、鎮北客店骰寶
  const r5 = await p.evaluate(() => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    gotoMap('danhu', 31, 40); S.t = Math.floor(S.t / 1440) * 1440 + 1440 + 10 * 60; SHL_TIME._force({ wx: 'clear' }); P.gold = 100; mapTick({});
    ok(OB[K(...DB_AT)] === O.BEI_FISH && S.ents.some(e => e.def === 'dh_dbman'), '冰洞或老單不在');
    ok(/玩冰釣比大小/.test(hintLine(objHint(K(...DB_AT)))), '比大小的提示列不對');
    window.BOXI_FIX = [[12, 9]]; let r = boxiPlay('dh_diaobi', 'diaobi', null, 5); ok(r && r.ret === 10, '長的沒贏');
    window.BOXI_FIX = [[9, 9]]; r = boxiPlay('dh_diaobi', 'diaobi', null, 5); ok(r && r.ret === 0 && /一樣長算他贏/.test(r.txt), '一樣長沒算他贏');
    ODEF[O.BEI_FISH].use(DB_AT[0], DB_AT[1]); ok(PANEL && PANEL.boxi && PANEL.boxi.g === 'diaobi', '撞冰洞沒開面板');
    closePanel(); gotoMap('zhenbei', 41, 46); S.t = Math.floor(S.t / 1440) * 1440 + 18 * 60; mapTick({});
    ok(OB[K(42, 45)] === O.BX_SBT && S.ents.some(e => e.def === 'zb_sbman'), '鎮北客店沒有骰寶桌或搖盅的人');
    window.BOXI_FIX = [[4, 5, 6]]; r = boxiPlay('zb_inn_sb', 'sicbo', 'big', 10); ok(r && r.ret === 19, '鎮北客店骰寶不照規矩');
    ok(helpPages().find(pg => pg[0] === '博戲')[1].includes('冰上擲石'), '說明頁沒寫北山的玩法');
    // 走得到：從路上到每個場子旁邊
    const reach = (m, sx, sy, tx, ty) => { if (mapId() !== m) gotoMap(m, sx, sy); const seen = new Set([K(sx, sy)]), q = [[sx, sy]]; while (q.length) { const [x, y] = q.shift(); if (Math.abs(x - tx) + Math.abs(y - ty) <= 1) return true; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy, k = K(nx, ny); if (inb(nx, ny) && !seen.has(k) && passable(nx, ny)) { seen.add(k); q.push([nx, ny]); } } } return false; };
    ok(reach('zhenbei', 56, 45, ...JD_AT), '走不到酒罈架'); ok(reach('zhenbei', 56, 45, 42, 45), '走不到客店骰寶桌');
    ok(reach('hanyuan', 30, 56, ...CU_AT), '走不到擲石架'); ok(reach('sanwei', 40, 55, ...CR_AT), '走不到名次板'); ok(reach('danhu', 40, 46, ...DB_AT), '走不到冰洞');
    // 存讀檔
    save(); loadState(localStorage.getItem(SAVE_KEY)); ok(S.boxi.bei && S.boxi.bei.jd.title && S.boxi.st.bingshi, '讀檔後北山的記錄不見了');
    delete S.boxi.bei; ok(beiS().crow.bets && beiS().jd.beat, '舊存檔補不起來');
    delete window.BOXI_FIX;
    return { fail, out };
  });

  // 6. 真的按鍵：角抵一場（看條子按）、擲石一局（按住放開）
  await p.evaluate(() => { closePanel(); gotoMap('zhenbei', 49, 28); S.t = Math.floor(S.t / 1440) * 1440 + 1440 + 16 * 60; SHL_TIME._force({ wx: 'clear' }); P.gold = 100; P.fat = 0; mapTick({}); window.CAS_ANIM = true; ODEF[O.BEI_JAR].use(); });
  await p.keyboard.press('Enter');
  for (let i = 0; i < 400; i++) {
    const s = await p.evaluate(() => (BJDA.done ? 'done' : BJDA.st.pause > 0 ? '' : BJDA.st.tell > 0 ? BJDA.st.tz : jdZone(BJDA.st, BJDA.st.b) || ''));
    if (s === 'done') break;
    if (s && s !== 'trip') await p.keyboard.press({ push: 'ArrowLeft', pull: 'ArrowRight' }[s]);
    if (i === 6) await shot('9G角抵');
    await p.waitForTimeout(60);
  }
  await p.waitForFunction(() => BJDA.done, null, { timeout: 30000 });
  const r6 = await p.evaluate(() => ({ msg: BJDA.msg, sc: BJDA.st.sc }));
  await shot('9G角抵完');
  await p.evaluate(() => { closePanel(); gotoMap('hanyuan', 21, 44); S.t = Math.floor(S.t / 1440) * 1440 + 1440 + 11 * 60; SHL_TIME._force({ wx: 'clear' }); mapTick({}); addItem('dh_zun', 2); ODEF[O.BEI_STONES].use(); BCUA.si = 0; PANEL.on.go(); renderPanel(); });
  for (let k = 0; k < 3; k++) {
    await p.waitForFunction(() => BCUA.ph === 'aim' || BCUA.done, null, { timeout: 20000 });
    const tgt = await p.evaluate(() => (cuP(BCU.hx) * BCU.cycle / 2)); await p.keyboard.down('Space'); await p.waitForTimeout(tgt); if (k === 0) await shot('9G擲石蓄力'); await p.keyboard.up('Space');
    await p.waitForTimeout(900); if (k === 2) await shot('9G擲石滑行');
  }
  await p.waitForFunction(() => BCUA.done, null, { timeout: 20000 });
  const r7 = await p.evaluate(() => ({ msg: BCUA.msg, mine: BCUA.st.stones.filter(s => s.mine).length }));
  await shot('9G擲石完');
  await p.evaluate(() => { closePanel(); gotoMap('sanwei', 40, 57); S.t = Math.floor(S.t / 1440) * 1440 + 1440 + 16 * 60 + 58; mapTick({}); ODEF[O.BEI_CROWB].use(); crBet(2, 'win', 5); renderPanel(); PANEL.on.watch(); renderPanel(); });
  await p.waitForTimeout(5000); await shot('9G放鴉賽');
  const fail = [].concat(sim.fail, r2.fail, r3.fail, r4.fail, r5.fail, errs);
  if (r7.mine !== 3) fail.push('真的按鍵擲石沒擲完三顆');
  if (!/摔贏|輸了/.test(r6.msg)) fail.push('真的按鍵角抵沒結束');
  console.log(JSON.stringify({ crow: sim.out.crow.map(x => (x * 100).toFixed(2) + '%'), diaobi: (sim.out.diaobi * 100).toFixed(2) + '%', jd: sim.out.jd, jdTired: sim.out.jdTired, cu: sim.out.cu, h13: r2.out.h13, h16: r2.out.h16, cuHint: r3.out.hint, crHint: r4.out.hint, live: [r6, r7] }));
  console.log(fail.length ? 'FAIL ' + JSON.stringify(fail, null, 1) : 'boxi_beishan ok'); process.exitCode = fail.length ? 1 : 0;
  await b.close();
})();
