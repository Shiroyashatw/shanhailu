// V2-9D 西山的玩：鬥雞、賽腳力各一萬局（固定種子，回收 85–95%）；划拳亂出與看準了出各一萬把的報酬率（亂出要虧）；
// 鎮西雞場（白天開、莊家、塞結果結算、自己養雞：買、餵、練、下場、輸了養傷）、划拳（各客棧開了、塞結果、他醉倒說真話、你喝多了伸不出手指、面板多一排「我出」、數字鍵）、
// 窮奇寨聚義堂（寨裡的人才上桌、贏了聲望 +1 一天一次）、賽腳力（塞名次）、三張新的骰寶桌、說明頁、存讀檔。截圖到 LOGDIR 或 /tmp/v2boxixs
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const url = 'file://' + path.resolve(__dirname, '../index.html');
const SHOT = (process.env.LOGDIR || '/tmp') + '/v2boxixs'; fs.mkdirSync(SHOT, { recursive: true });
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
    S.seed = 20261217; CKP.clear(); FTC.clear();
    // 鬥雞：每一場隨機押一邊 1 兩
    let r = rcRng(9101), bet = 0, ret = 0;
    for (let k = 0; bet < 10000; k++) { const c = ckPair(k), f = ckFight(CK_R[c.a], CK_R[c.b], rcRng(88000 + k)), j = r() < 0.5 ? 0 : 1; bet++; if (f.win === j) ret += c.o[j]; }
    out.cock = ret / bet;
    // 賽腳力
    r = rcRng(9102); bet = 0; ret = 0;
    for (let k = 0; bet < 10000; k++) { const c = ftRace(k), run = ftRun(c.H, rcRng(99000 + k)), j = Math.floor(r() * 3); bet++; if (run.order[0] === j) ret += c.o[j]; }
    out.foot = ret / bet;
    for (const [n, v] of [['鬥雞', out.cock], ['賽腳力', out.foot]]) ok(v >= 0.85 && v <= 0.95, `${n}一萬局回收 ${(v * 100).toFixed(2)}% 不在 85–95%`);
    // 划拳：對一個酒客連划，醉倒就換一個新的（照真的規則：贏了他喝、輸了你喝；你的酒意一把退一點）。亂出＝出、猜都亂；看準＝猜他愛出的、避開他愛猜的
    const hq = (smart) => { r = rcRng(smart ? 9201 : 9202); let bet = 0, ret = 0, dr = 0, mv = 0, wi = 0;
      for (let n = 0; n < 10000; n++) {
        const w = HQ_W[wi % HQ_W.length], mx = 5 - Math.max(0, Math.floor(mv) - 1), h = hqHand(w, dr, r);
        let me = Math.floor(r() * (mx + 1)), g = Math.floor(r() * 6);
        if (smart) { g = w.f; me = [0, 1, 2, 3, 4, 5].find(x => x <= mx && x !== w.q); }
        bet++; const iHit = h.o === g, heHit = h.g === me;
        if (iHit && !heHit) { ret += XS.hqWin; dr++; if (dr >= 5) { dr = 0; wi++; } } else if (heHit && !iHit) { mv = Math.min(4.9, mv + 1); } else ret += 1;
        mv = Math.max(0, mv - 1 / 30);   // 一把兩分鐘，一小時退一碗
      } return ret / bet; };
    out.hqRand = hq(false); out.hqSmart = hq(true);
    ok(out.hqRand < 0.99, `划拳亂出報酬率 ${(out.hqRand * 100).toFixed(1)}% 沒有虧`); ok(out.hqSmart > 1.05, `划拳看準了出報酬率 ${(out.hqSmart * 100).toFixed(1)}% 沒有賺`);
    return { fail, out };
  });

  // 2. 鎮西雞場
  const r2 = await p.evaluate(() => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const at = (h, d) => { S.t = (d === undefined ? Math.floor(S.t / 1440) : d) * 1440 + h * 60; SHL_TIME._force({ wx: 'clear' }); };
    gotoMap('zhenxi', 70, 53); P.gold = 300; at(7); mapTick({});
    ok(OB[K(...CK_AT.desk)] === O.XS_CKDESK && OB[K(...CK_AT.ring)] === O.XS_RING && CK_AT.coops.every(([x, y]) => OB[K(x, y)] === O.XS_COOP), '雞場沒擺好');
    ok(!S.ents.some(e => e.def === 'zx_ckman'), '清早莊家就在'); out.h7 = hintLine(objHint(K(...CK_AT.desk))); ok(/9–17 點才開/.test(out.h7), '沒開提示列沒寫幾點開 ' + out.h7);
    at(10); mapTick({}); ok(S.ents.some(e => e.def === 'zx_ckman'), '白天莊家沒來'); ok(OVAR[K(...CK_AT.ring)] === 1, '開場了竹圈裡沒有雞');
    out.h10 = hintLine(objHint(K(...CK_AT.desk))); ok(/玩鬥雞/.test(out.h10) && /可以玩/.test(out.h10), '開了提示列沒寫可以玩 ' + out.h10);
    ok(/玩鬥雞/.test(hintLine(objHint(K(CK_AT.ring[0] + 1, CK_AT.ring[1] - 1)))), '竹圈的格子沒接到雞場');
    interactObj(...CK_AT.desk); ok(PANEL && PANEL.boxi && PANEL.boxi.g === 'cock', '撞收注的小桌沒開面板'); ok(/賠率照勝率扣一成/.test(panelEl.textContent), '第一次玩沒寫規則');
    ok(/紅布/.test(panelEl.innerHTML) && /黑布/.test(panelEl.innerHTML), '面板沒有紅布黑布');
    // 塞結果：押紅、紅贏拿回賠率倍；押黑、紅贏輸光；時間走 15 分
    const c = ckCur('zx_cock'), g0 = P.gold, t0 = S.t; window.BOXI_FIX = ['r']; let r = boxiPlay('zx_cock', 'cock', 'r', 10);
    ok(r && r.ret === bxR2(10 * c.o[0]) && Math.abs(P.gold - (g0 - 10 + r.ret)) < 0.01 && S.t - t0 >= 15 && r.out.f.win === 0, '押紅紅贏沒照賠率付 ' + JSON.stringify([r && r.ret, c.o, S.t - t0, P.gold - g0]));
    const c2 = ckCur('zx_cock'); ok(c2.k === c.k + 1, '鬥完沒換下一場');
    window.BOXI_FIX = ['r']; r = boxiPlay('zx_cock', 'cock', 'b', 5); ok(r && r.ret === 0, '押黑紅贏沒輸');
    ok(xsS('ck').form[c.a][0] === 'W' && xsS('ck').form[c.b][0] === 'L', '近三場沒記');
    ok(S.boxi.st.cock.n === 2 && S.boxi.st.cock.w === 1, '鬥雞記錄不對');
    // 自己養
    closePanel(); const man = S.ents.find(e => e.def === 'zx_ckman'); P.x = man.x; P.y = man.y + 1;
    ok(/沒帶著自己的鬥雞/.test(boxiWhy('zx_cock', 'ckown', 5)), '沒雞也能下場');
    const o0 = talkOpts(man); ok(o0.some(o => o.act === 'ck_buy'), '莊家沒有賣雞');
    ckBuy(); const m = ckMine(); ok(m && countItem('xs_cock') === 1 && m.pw === 3, '買雞沒有');
    ok(/力 3/.test(ITEMS.xs_cock.desc), '鬥雞的說明沒有數值');
    addItem('meat', 1); const pw0 = m.pw; ckFeed(1); ok(m.pw === pw0 + 2 && countItem('meat') === 0, '餵肉末沒長力氣或沒用掉自己的肉');
    ok(/餵過了/.test(ckFeed(0)), '一天能餵兩回');
    const t1 = S.t; ckTrain(); ok(m.gt === 4 && S.t - t1 === 60, '練一回沒長性子或沒花一小時');
    const o1 = talkOpts(man); ok(o1.some(o => o.act === 'ck_fight' && !o.dis), '莊家那裡不能讓雞下場');
    window.BOXI_FIX = ['r']; let g1 = P.gold; r = boxiPlay('zx_cock', 'ckown', null, 5); ok(r && r.ret === XS.ckPrize && P.gold === g1 - 5 + XS.ckPrize && m.w === 1, '自己的雞贏了沒拿彩金');
    ok(/今天鬥過了/.test(boxiWhy('zx_cock', 'ckown', 5)), '一天能下場兩次');
    at(10, Math.floor(S.t / 1440) + 1); window.BOXI_FIX = ['b']; r = boxiPlay('zx_cock', 'ckown', null, 5); ok(r && r.ret === 0 && m.hurt > day() && m.l === 1, '輸了沒養傷');
    at(10, Math.floor(S.t / 1440) + 1); ok(/還在養傷/.test(boxiWhy('zx_cock', 'ckown', 5)), '養傷還能下場');
    at(10, m.hurt); ok(!boxiWhy('zx_cock', 'ckown', 5), '傷好了不能下場');
    out.rec = S.boxi.st.ckown;
    return { fail, out };
  });
  await p.evaluate(() => { closePanel(); P.x = 71; P.y = 54; mapTick({}); window.CAS_ANIM = true; bxSt('zx_cock').net = 0; interactObj(...CK_AT.desk); BXA.pick = 'r'; BXA.bet = 5; window.BOXI_FIX = ['b']; PANEL.on.go(); renderPanel(); });
  await p.waitForTimeout(2500); await shot('鬥雞');
  await p.waitForTimeout(7000); await shot('鬥雞完');

  // 3. 划拳
  const r3 = await p.evaluate(() => {
    closePanel(); window.CAS_ANIM = false; const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const at = (h, d) => { S.t = (d === undefined ? Math.floor(S.t / 1440) : d) * 1440 + h * 60; SHL_TIME._force({ wx: 'clear' }); };
    gotoMap('wild', 97, 18); at(15); mapTick({});
    ok(OB[K(97, 16)] === O.TABLE && OVAR[K(97, 16)] === 4, '老窯客棧的划拳桌沒擺酒壺'); ok(/18–2 點才開/.test(hintLine(objHint(K(97, 16)))), '下午提示列沒寫幾點開');
    at(19); mapTick({}); ok(S.ents.some(e => e.def === 'hy_inn_hq_w'), '傍晚酒客沒來'); out.hint = hintLine(objHint(K(97, 16))); ok(/玩划拳/.test(out.hint), '提示列不對 ' + out.hint);
    // 其他客棧都登記了
    for (const id of ['dy_inn_hq', 'zx_inn_hq', 'yz_tea_hq', 'qq_hall_hq']) ok(BX.S[id] && BX.S[id].games[0] === 'hq', id + ' 沒有划拳');
    interactObj(97, 16); ok(PANEL && PANEL.boxi && PANEL.boxi.g === 'hq', '撞桌子沒開划拳'); ok(/我出/.test(panelEl.textContent) && /喊幾/.test(panelEl.textContent), '面板沒有「我出」「喊幾」兩排');
    PANEL.key('Digit3'); ok(HQA.mine === 3, '數字鍵沒選出幾'); ok(/喊五魁首/.test(panelEl.innerHTML) || /五魁首/.test(panelEl.innerHTML), '喊的數沒跟著出幾變');
    // 塞結果：他出 3 猜你 2；你出 3 猜 3 → 你中他沒中
    P.gold = 100; const st = hqSt(bxSt('hy_inn_hq')); bxSt('hy_inn_hq').net = 0; hqMe().v = 0;
    HQA.mine = 3; window.BOXI_FIX = [{ o: 3, g: 2 }]; let r = boxiPlay('hy_inn_hq', 'hq', 'g3', 5); ok(r && r.out.tag === 'win' && r.ret === 9 && st.dr === 1, '喊中了沒贏 ' + JSON.stringify(r && r.out));
    HQA.mine = 2; window.BOXI_FIX = [{ o: 1, g: 2 }]; r = boxiPlay('hy_inn_hq', 'hq', 'g3', 5); ok(r && r.out.tag === 'lose' && r.ret === 0 && hqMe().v === 1, '他喊中了你沒喝');
    window.BOXI_FIX = [{ o: 1, g: 1 }]; r = boxiPlay('hy_inn_hq', 'hq', 'g3', 5); ok(r && r.out.tag === 'none' && r.ret === 5, '都沒中沒退本');
    ok(st.h.length === 3 && st.h[0][0] === 3 && st.h[0][1] === 5, '他前幾把沒記');
    // 你喝多了：三碗伸不出四根手指、五碗不能划
    hqMe().v = 3; ok(hqMax() === 3, '三碗還伸得出 ' + hqMax()); renderPanel(); ok(panelEl.querySelector('[data-act="hqm"][data-arg="5"]').classList.contains('dim'), '伸不出的手指沒變暗');
    hqMe().v = 5; ok(/你喝多了/.test(boxiWhy('hy_inn_hq', 'hq', 1)), '五碗還能划');
    const t0 = S.t; S.t += 120; ok(hqMe().v === 3, '酒意沒退'); S.t = t0 + 120;
    // 灌倒他：再贏四把，醉倒說真話、今晚不划
    hqMe().v = 0; HQA.mine = 0; for (let i = 0; i < 4; i++) { window.BOXI_FIX = [{ o: 2, g: 5 }]; r = boxiPlay('hy_inn_hq', 'hq', 'g2', 1); }
    ok(st.out === 1 && r.out.line === HQ_W[0].sec && S.log.some(l => l.t.includes(HQ_W[0].sec)), '醉倒沒說真話');
    ok(/醉倒了/.test(boxiWhy('hy_inn_hq', 'hq', 1)), '醉倒了還能划'); mapTick({}); ok(!S.ents.some(e => e.def === 'hy_inn_hq_w'), '醉倒了還坐在那裡');
    at(19, Math.floor(S.t / 1440) + 1); mapTick({}); ok(!boxiWhy('hy_inn_hq', 'hq', 1) && hqSt(bxSt('hy_inn_hq')).dr === 0, '隔天沒醒');
    ok(S.boxi.st.hq.n >= 7, '划拳沒記錄');
    // 窮奇寨：生人不上桌；入了夥才上，贏了聲望 +1 一天一次
    closePanel(); gotoMap('qiongqi', 27, 38); at(19); mapTick({}); for (const id of ['qq3_l2']) if (!S.ents.some(e => e.def === id)) { const n = mkNpc(DEF[id]); placeNear(n, 33, 23); S.ents.push(n); }
    out.qq0 = boxiWhy('qq_hall_hq', 'hq', 1); ok(/寨裡的人才上/.test(out.qq0), '生人也能上窮奇寨的桌 ' + out.qq0);
    sflSt('qiongqi').join = 1; ok(!boxiWhy('qq_hall_hq', 'hq', 1), '入了夥還不能上桌 ' + boxiWhy('qq_hall_hq', 'hq', 1));
    const rep = () => facS().qiongqi || 0, rep0 = rep(); HQA.mine = 0;
    for (let i = 0; i < 2; i++) { window.BOXI_FIX = [{ o: 1, g: 5 }]; boxiPlay('qq_hall_hq', 'hq', 'g1', 1); }
    out.rep = [rep0, rep()]; ok(rep() === rep0 + 1, '贏了寨裡聲望沒 +1（或一天加了兩次） ' + out.rep);
    ok(/玩划拳/.test(hintLine(objHint(K(34, 20)))), '聚義堂的長桌提示列沒寫划拳');
    return { fail, out };
  });
  await p.evaluate(() => { closePanel(); gotoMap('wild', 97, 17); S.t = Math.floor(S.t / 1440) * 1440 + 1440 * 2 + 20 * 60; mapTick({}); P.x = 96; P.y = 16; hqMe().v = 2; window.CAS_ANIM = true; interactObj(97, 16); HQA.mine = 2; BXA.pick = 'g3'; BXA.bet = 2; window.BOXI_FIX = [{ o: 3, g: 4 }]; PANEL.on.go(); renderPanel(); });
  await p.waitForTimeout(1700); await shot('划拳');

  // 4. 賽腳力、骰寶桌、說明頁、存讀檔
  const r4 = await p.evaluate(() => {
    closePanel(); window.CAS_ANIM = false; const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    gotoMap('guandao', 64, 38); S.t = Math.floor(S.t / 1440) * 1440 + 1440 + 10 * 60; SHL_TIME._force({ wx: 'clear' }); mapTick({}); P.gold = 200;
    ok(OB[K(...FT_AT)] === O.XS_FOOT && S.ents.some(e => e.def === 'yz_ftman'), '驛站沒有腳力牌或腳行頭');
    out.hint = hintLine(objHint(K(...FT_AT))); ok(/玩賽腳力/.test(out.hint), '腳力牌提示列 ' + out.hint);
    const c = ftCur('yz_foot'); window.BOXI_FIX = [[2, 0, 1]]; const g0 = P.gold, t0 = S.t; let r = boxiPlay('yz_foot', 'foot', 'p2', 10);
    ok(r && r.out.run.order[0] === 2 && r.ret === bxR2(10 * c.o[2]) && S.t - t0 === 30 && P.gold === bxR2(g0 - 10 + r.ret), '賽腳力塞名次沒照付');
    ok(xsS('ft').form[c.H[2].i].slice(-1)[0] === 1, '腳夫近三趟沒記');
    // 三張新的骰寶桌
    ok(OB[K(27, 23)] === O.BX_SBT && OB[K(10, 67)] === O.BX_SBT, '渡陰關的骰寶桌沒擺');
    S.t = Math.floor(S.t / 1440) * 1440 + 19 * 60; mapTick({}); window.BOXI_FIX = [[4, 5, 6]]; r = boxiPlay('dy_inn_sb', 'sicbo', 'big', 10); ok(r && r.ret === 19, '關下酒肆的骰寶不能玩');
    gotoMap('zhenxi', 62, 34); mapTick({}); ok(OB[K(63, 35)] === O.BX_SBT && S.ents.some(e => e.def === 'zx_sbman'), '西城客棧沒有骰寶桌');
    ok(BX.S.gm_dice_sb && BX.S.gm_dice_sb.lic === false, '鬼市骰坊的骰寶桌沒登記');
    const hp = helpPages().find(x => x[0] === '博戲'); ok(hp && /鬥雞/.test(hp[1]) && /划拳/.test(hp[1]) && /賽腳力/.test(hp[1]), '說明頁沒寫西山的玩法');
    save(); loadState(localStorage.getItem(SAVE_KEY)); ok(ckMine() && ckMine().w === 1 && S.boxi.hq && S.boxi.ft, '讀檔後雞或酒意不見了');
    delete S.boxi.ck; delete S.boxi.hq; ok(ckMine() === null && hqMe().v === 0 && xsS('ck').form, '舊存檔補不起來');
    delete window.BOXI_FIX; return { fail, out };
  });
  await p.evaluate(() => { closePanel(); gotoMap('guandao', 64, 38); S.t = Math.floor(S.t / 1440) * 1440 + 1440 + 11 * 60; mapTick({}); window.CAS_ANIM = true; P.gold = 100; interactObj(...FT_AT); BXA.pick = 'p0'; BXA.bet = 5; PANEL.on.go(); renderPanel(); });
  await p.waitForTimeout(2500); await shot('賽腳力');
  const fail = [].concat(sim.fail, r2.fail, r3.fail, r4.fail, errs);
  console.log(JSON.stringify({ cock: (sim.out.cock * 100).toFixed(2) + '%', foot: (sim.out.foot * 100).toFixed(2) + '%', hqRand: (sim.out.hqRand * 100).toFixed(1) + '%', hqSmart: (sim.out.hqSmart * 100).toFixed(1) + '%', h10: r2.out.h10, hq: r3.out.hint, rep: r3.out.rep, foot1: r4.out.hint }));
  console.log(fail.length ? 'FAIL ' + JSON.stringify(fail, null, 1) : 'boxi_xishan ok'); process.exitCode = fail.length ? 1 : 0;
  await b.close();
})();
