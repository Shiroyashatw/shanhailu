// V2-9E 南山的玩：番攤、猜火色逐格列舉＋固定種子一萬局（回收 85–95%）、押鬥蟋蟀一萬注、火輪匣一萬拉；賭箭「亂射」與「射得準」各一萬局的報酬率（亂射要虧）；
// 鎮南紅燈賭坊（白天關、入夜三個人、三張桌、提示列、面板 Enter 開一局、巡街兵半夜進來、燈）、番攤塞結果結算、
// 招搖鬥盆（買罐、秋夜路邊草裡的蟋蟀、撞兩下抓、下場贏輸改膽、膽 0 不列、一天六場、入冬死光）、甘淵賭箭（接射藝試煉、贏平輸、收弓算輸）、
// 炎州猜火色、記錄與說明頁、存讀檔。截圖到 LOGDIR 或 /tmp/v2boxins
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const url = 'file://' + path.resolve(__dirname, '../index.html');
const SHOT = (process.env.LOGDIR || '/tmp') + '/v2boxins'; fs.mkdirSync(SHOT, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents);
  const shot = async (n) => { await p.waitForTimeout(300); await p.screenshot({ path: `${SHOT}/${n}.png` }); };

  // 1. 機率
  const sim = await p.evaluate(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); }, in85 = (v) => v >= 0.85 && v <= 0.95;
    S.seed = 20261217;
    out.ft = {}; for (const pk of FT_PICKS) { out.ft[pk] = [1, 2, 3, 4].reduce((a, m) => a + ftRet(m, pk), 0) / 4; ok(in85(out.ft[pk]), `番攤押${bxnFtName(pk)}回收 ${out.ft[pk]}`); }
    out.fc = {}; for (const id in FC_ODDS) { out.fc[id] = FC_ODDS[id].p * FC_ODDS[id].r; ok(in85(out.fc[id]), `猜火色押${id}回收 ${out.fc[id]}`); }
    // rnd 是 Math.random 本身，換不掉：照真的抓法用固定種子擲出結果，再用 BOXI_FIX 塞進去（boxi.js 的做法）
    const r = rcRng(9101); let bet = 0, ret = 0;
    try {
      for (let n = 0; n < 10000; n++) { window.BOXI_FIX = [4 * (4 + Math.floor(r() * 7)) + 1 + Math.floor(r() * 4)]; ret += BX.G.fantan.play({ pick: FT_PICKS[Math.floor(r() * FT_PICKS.length)], bet: 1 }).ret; bet++; } out.fantan = ret / bet;
      bet = ret = 0; for (let n = 0; n < 10000; n++) { const ids = Object.keys(FC_ODDS), u = r(); window.BOXI_FIX = [u < 0.5 ? 'red' : u < 5 / 6 ? 'cyan' : 'purple']; ret += BX.G.fire.play({ pick: ids[Math.floor(r() * 3)], bet: 1 }).ret; bet++; } out.fire = ret / bet;
      // 鬥蟋蟀：每天六場、每場隨機押紅或黑一兩（照強弱擲）
      bet = ret = 0; const s = BX.S.zy_cric, d0 = S.t;
      for (let n = 0; n < 10000; n++) { if (n % CR_MAX === 0) S.t += 1440; bxSt('zy_cric').n = n % CR_MAX; const B = bxnBout('zy_cric'); window.BOXI_FIX = [r() < crP(B.a, B.b) ? 0 : 1]; ret += BX.G.cric.play({ s, pick: r() < 0.5 ? 'red' : 'black', bet: 1 }).ret; bet++; }
      S.t = d0; out.cric = ret / bet;
      // 自己下場：抓來的一般蟲（crMake(…,1)）與好蟲（牙力 8、膽 8）對老賈的蟲
      for (const [k, mk] of [['mineAvg', () => crMake(r, 1)], ['mineGood', () => ({ n: '好蟲', ya: 8, li: 8, dan: 8 })]]) {
        bet = ret = 0; for (let n = 0; n < 10000; n++) { const B = bxnBout('zy_cric'), c = mk(); if (r() < crP(c, B.b)) ret += CR_MINE; bet++; S.t += 1440; } out[k] = ret / bet;
      }
      S.t = d0;
      // 火輪匣：跟搖錢匣同一套輪帶，一萬拉
      bet = ret = 0; const st = {}; for (let n = 0; n < 10000; n++) { if (n % 150 === 149) st.potD--; window.CAS_REELS = [[0, 1, 2].map(() => SHL_SLOT.sym(SL.reel, r()))]; ret += BX.G.hlslot.play({ s: BX.S.zn_den_slot, st, bet: 1 }).ret; bet++; } out.hlslot = ret / bet;
      // 賭箭：亂射（瞄點、放箭時刻都亂）與射得準（照風修正、手抖兩格）各一萬局；弟子三箭照 AR_OPP 擲
      const D = GY2_STAGE[AR_ST], arrow = (good) => { const w = (r() < 0.5 ? -1 : 1) * (0.35 + r() * 0.65), aim = good ? Math.round(20 - w * D.wind * 7 * (D.d / 104) + (r() * 4 - 2)) : 3 + Math.floor(r() * 35); return gy2ShotPts(AR_ST, aim, r() * 4, w, 0); };
      const opp1 = () => { let u = r(); for (const [pt, q] of AR_OPP) { if ((u -= q) < 0) return pt; } return 0; };
      for (const k of ['arMash', 'arGood']) { bet = ret = 0; for (let n = 0; n < 10000; n++) { const me = [0, 1, 2].reduce((a) => a + arrow(k === 'arGood'), 0); window.BOXI_FIX = [[opp1(), opp1(), opp1()]]; const o = arOpp().reduce((a, x) => a + x, 0); ret += me > o ? AR_BET * AR_WIN : me === o ? AR_BET : 0; bet += AR_BET; } out[k] = ret / bet; }
    } finally { delete window.BOXI_FIX; delete window.CAS_REELS; }
    for (const k of ['fantan', 'fire', 'cric', 'hlslot']) ok(in85(out[k]), `${k} 一萬局回收 ${(out[k] * 100).toFixed(2)}% 不在 85–95%`);
    ok(out.arMash < 0.5, '亂射的賭箭沒有虧 ' + out.arMash); ok(out.arGood > 1, '射得準的賭箭沒有小賺 ' + out.arGood);
    ok(out.mineAvg < 1.2 && out.mineGood > 1, '自己的蟲報酬率不合理 ' + [out.mineAvg, out.mineGood]);
    return { fail, out };
  });

  // 2. 鎮南紅燈賭坊
  const r2 = await p.evaluate(() => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const at = (h, dd) => { S.t = (Math.floor(S.t / 1440) + (dd || 0)) * 1440 + h * 60; SHL_TIME._force({ wx: 'clear' }); mapTick({}); };
    gotoMap('zhennan', 70, 44); P.gold = 300; at(12);
    ok(OB[K(70, 43)] === O.DOOR && BIN[K(69, 40)] === BIDX.zn_b_bxn && OB[K(67, 38)] === O.BXN_SLOT && OB[K(68, 38)] === O.BXN_SLOT && OB[K(67, 40)] === O.BX_SBT && OB[K(67, 42)] === O.BXN_FT, '賭坊沒蓋好');
    ok(!S.ents.some(e => /^zn_bx/.test(e.def)), '白天賭坊就有人'); out.h12 = hintLine(objHint(K(67, 42))); ok(/18–4 點才開/.test(out.h12), '白天提示列沒寫幾點開 ' + out.h12);
    ok(LIGHTS.some(l => l.x === 67 && l.y === 44), '門口的紅燈籠不亮');
    at(20); ok(['zn_bxslot', 'zn_bxsb', 'zn_bxft'].every(id => S.ents.some(e => e.def === id)), '入夜三個管桌的人沒來');
    out.h20 = hintLine(objHint(K(67, 42))); ok(/玩番攤/.test(out.h20) && /可以玩/.test(out.h20), '番攤提示列不對 ' + out.h20);
    ok(/拉火輪匣/.test(hintLine(objHint(K(68, 38)))), '火輪匣提示列不對');
    // 番攤塞結果：23 個剩 3；24 個剩 4
    const cases = [['f3', 23, 36], ['f4', 23, 0], ['j34', 24, 18], ['j41', 21, 18], ['odd', 21, 18], ['even', 21, 0], ['even', 22, 18]];
    for (const [pk, n, want] of cases) { const g0 = P.gold, t0 = S.t; window.BOXI_FIX = [n]; const r = boxiPlay('zn_den_ft', 'fantan', pk, 10); ok(r && r.ret === want && Math.abs(P.gold - (g0 - 10 + want)) < 0.01 && S.t - t0 === 10, `番攤押${pk}開 ${n} 該拿回 ${want}：${r && r.ret}`); }
    out.rec = S.boxi.st.fantan; ok(out.rec.n === cases.length && out.rec.w === 5, '番攤記錄不對');
    // 面板：第一次有規則、Enter 開一局
    delete S.boxi.seen.hlslot; ODEF[O.BXN_SLOT].use(67, 38); ok(PANEL && PANEL.boxi && PANEL.boxi.g === 'hlslot' && /一拉 1 兩/.test(panelEl.textContent), '火輪匣面板沒開或沒寫規則');
    closePanel(); ODEF[O.BXN_FT].use(67, 42); ok(PANEL && PANEL.boxi.g === 'fantan', '番攤面板沒開'); BXA.pick = 'f2'; BXA.bet = 5; window.BOXI_FIX = [18];
    PANEL.key('Enter'); renderPanel(); ok(/剩 2 個/.test(panelEl.textContent) && /再來一局/.test(panelEl.textContent), 'Enter 沒開局 ' + panelEl.textContent.slice(0, 200));
    closePanel(); ok(!!boxiPlay('zn_den_sb', 'sicbo', 'big', 5), '賭坊的骰寶玩不了');
    // 巡街兵燕定遠一點鐘進來；四點收攤
    ok(DEF.zn_p2.sched.some(s => s[0] === 1 && s[1] === 70 && s[2] === 41), '巡街兵沒排進賭坊');
    at(3, 1); ok(!boxiWhy('zn_den_ft', 'fantan'), '半夜三點賭坊就關了'); at(5); ok(/才開/.test(boxiWhy('zn_den_ft', 'fantan')), '天亮了賭坊還開著');
    ok(!boxiIllegal(70, 41), '賭坊裡算聚賭');
    return { fail, out };
  });
  await p.evaluate(() => { closePanel(); S.t = Math.floor(S.t / 1440) * 1440 + 21 * 60; P.x = 70; P.y = 41; mapTick({}); endTurn(); UI.refresh(); });
  await shot('賭坊');

  // 3. 招搖鬥蟋蟀：秋夜抓、下場、六場、入冬
  const r3 = await p.evaluate(() => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    let d = Math.floor(S.t / 1440); while (SHL_TIME.seasonOf(d * 1440 + 720) !== 2) d++;
    gotoMap('zhaoyao', 48, 42); S.t = d * 1440 + 17 * 60; SHL_TIME._force({ wx: 'clear' }); P.gold = 300; mapTick({});
    ok(OB[K(48, 43)] === O.BXN_POT && S.ents.some(e => e.def === 'zy_crman'), '鬥盆或秋蟲老賈不在');
    ok(S.shops.bxn_cric && S.shops.bxn_cric[0].id === 'bxn_jar', '老賈不賣蟋蟀罐');
    ok(!S.ents.length || !Array.from(OB).includes(O.BXN_CRI), '傍晚就有蟋蟀叫');
    S.t = d * 1440 + 20 * 60; mapTick({}); const cells = []; for (let k = 0; k < MW * MH; k++) if (OB[k] === O.BXN_CRI) cells.push(k);
    out.spots = cells.length; ok(cells.length === CR_SPOTS, '秋夜沒有五處蟲叫 ' + cells.length);
    ok(S.log.slice(-3).some(l => /蟋蟀叫成一片/.test(l.t)), '入夜沒提蟲鳴');
    const k = cells[0], x = k % MW, y = (k / MW) | 0; P.x = x; P.y = y - 1;
    ODEF[O.BXN_CRI].use(x, y); ok(/沒有空的蟋蟀罐/.test(S.log.slice(-1)[0].t), '沒罐子沒擋');
    addItem('bxn_jar', 2); ODEF[O.BXN_CRI].use(x, y); ok(bxnS().cric.length === 0 && OB[k] === O.BXN_CRI, '第一下就抓了');
    window.BXN_CATCH = true; const t0 = S.t; ODEF[O.BXN_CRI].use(x, y); ok(bxnS().cric.length === 1 && OB[k] !== O.BXN_CRI && S.t - t0 === 10, '撞第二下沒抓到');
    mapTick({}); ok(OB[k] !== O.BXN_CRI, '抓過的那處又長回來');
    const k2 = cells[1]; window.BXN_CATCH = false; CR_ASK = { k: k2, t: S.t }; ODEF[O.BXN_CRI].use(k2 % MW, (k2 / MW) | 0); ok(bxnS().cric.length === 1 && OB[k2] !== O.BXN_CRI, '撲空了還抓到或那處沒消失'); delete window.BXN_CATCH;
    S.t = d * 1440 + 6 * 60 + 1440; mapTick({}); ok(!Array.from(OB).includes(O.BXN_CRI), '天亮了蟋蟀還在叫');
    // 下場：贏了膽 +1、拿回 1.9 倍；輸了膽 −2；膽 0 不列
    S.t = d * 1440 + 1440 + 17 * 60; mapTick({}); const c = bxnS().cric[0]; c.dan = 3;
    const pk = BX.G.cric.picks({ s: BX.S.zy_cric }); ok(pk.some(x => x.id === 'm0'), '自己的蟲不能下場');
    window.BOXI_FIX = [0]; let r = boxiPlay('zy_cric', 'cric', 'm0', 10); ok(r && r.ret === 19 && c.dan === 4, '下場贏了不對 ' + JSON.stringify([r && r.ret, c.dan]));
    window.BOXI_FIX = [1]; r = boxiPlay('zy_cric', 'cric', 'm0', 10); ok(r && r.ret === 0 && c.dan === 2, '下場輸了不對');
    c.dan = 0; ok(!BX.G.cric.picks({ s: BX.S.zy_cric }).some(x => x.id === 'm0'), '膽 0 還能下場');
    // 押紅：中了照賠率
    const B = bxnBout('zy_cric'), o = crOdds(crP(B.a, B.b)); window.BOXI_FIX = [0]; r = boxiPlay('zy_cric', 'cric', 'red', 10); ok(r && Math.abs(r.ret - o * 10) < 0.01, '押紅中了賠率不對');
    // 一天六場
    while (bxSt('zy_cric').n < CR_MAX) { bxSt('zy_cric').net = 0; window.BOXI_FIX = [1]; boxiPlay('zy_cric', 'cric', 'red', 1); }
    ok(/六場都鬥完了|6 場都鬥完了/.test(boxiWhy('zy_cric', 'cric', 1)), '第七場還能鬥');
    // 入冬：死光
    let w = d + 1; while (SHL_TIME.seasonOf(w * 1440 + 720) !== 3) w++; S.t = w * 1440 + 720; mapTick({}); ok(bxnS().cric.length === 0 && S.log.slice(-6).some(l => /不叫了/.test(l.t)), '入冬蟋蟀沒死');   // 同一步還有別的訊息（報時、大賽立榜）
    out.rec = S.boxi.st.cric;
    return { fail, out };
  });
  await p.evaluate(() => { closePanel(); let d = Math.floor(S.t / 1440); while (SHL_TIME.seasonOf(d * 1440 + 720) !== 2) d++; S.t = d * 1440 + 18 * 60; P.x = 48; P.y = 42; mapTick({}); window.CAS_ANIM = true; ODEF[O.BXN_POT].use(48, 43); BXA.pick = 'red'; BXA.bet = 5; window.BOXI_FIX = [0]; PANEL.on.go(); renderPanel(); });
  await p.waitForTimeout(1700); await shot('鬥蟋蟀'); await p.waitForTimeout(2200); await p.evaluate(() => { window.CAS_ANIM = false; closePanel(); });

  // 4. 甘淵賭箭、炎州猜火色、說明、存讀檔
  const r4 = await p.evaluate(() => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    gotoMap('ganyuan', 57, 52); S.t = Math.floor(S.t / 1440) * 1440 + 1440 + 10 * 60; SHL_TIME._force({ wx: 'clear' }); mapTick({}); P.gold = 100;
    ok(OB[K(58, 52)] === O.BXN_ARCH && S.ents.some(e => e.def === 'gy_arman'), '彩頭桌或阿衡不在');
    out.h = hintLine(objHint(K(58, 52))); ok(/賭箭/.test(out.h), '賭箭提示列不對 ' + out.h);
    ODEF[O.BXN_ARCH].use(58, 52); ok(!PANEL && P.gold === 100, '第一下就押了');
    window.BOXI_FIX = [[6, 6, 3]]; ODEF[O.BXN_ARCH].use(58, 52); ok(PANEL && PANEL.gy2 && P.gold === 90 && /阿衡先射三箭/.test(panelEl.textContent), '撞第二下沒開賭箭');
    window.GY2_SHOT = [10, 6, 0]; for (let i = 0; i < 3; i++) PANEL.on.go.call(PANEL); ok(P.gold === 109 && /你贏了/.test(GY2_TR.msg), '贏了沒拿回 19 兩 ' + P.gold);
    closePanel(); CR_ASK = { k: K(58, 52), t: S.t }; window.BOXI_FIX = [[6, 6, 3]]; ODEF[O.BXN_ARCH].use(58, 52); window.GY2_SHOT = [6, 6, 3]; for (let i = 0; i < 3; i++) PANEL.on.go.call(PANEL); ok(P.gold === 109, '平手沒退注');
    closePanel(); CR_ASK = { k: K(58, 52), t: S.t }; window.BOXI_FIX = [[10, 10, 10]]; ODEF[O.BXN_ARCH].use(58, 52); window.GY2_SHOT = [3]; PANEL.on.go.call(PANEL); closePanel(); mapTick({});
    ok(P.gold === 99 && !BXN_AR && /收了弓/.test(S.log.slice(-1)[0].t), '射到一半收弓沒算輸');
    out.arch = S.boxi.st.arch; ok(out.arch.n === 3 && out.arch.w === 1, '賭箭記錄不對');
    delete window.GY2_SHOT;
    gotoMap('yanzhou', 38, 22); S.t = Math.floor(S.t / 1440) * 1440 + 19 * 60; mapTick({});
    ok(OB[K(37, 22)] === O.BXN_FIRE && S.ents.some(e => e.def === 'yz_fcman'), '火盆或阿炭不在');
    window.BOXI_FIX = ['cyan']; let r = boxiPlay('yz_fire', 'fire', 'cyan', 10); ok(r && r.ret === 27, '押青火中了不對');
    window.BOXI_FIX = ['red']; r = boxiPlay('yz_fire', 'fire', 'purple', 10); ok(r && r.ret === 0, '押紫開赤沒輸');
    ok(helpPages().some(pg => pg[0] === '博戲' && /番攤/.test(pg[1]) && /鬥蟋蟀/.test(pg[1])), '說明頁沒寫南山的玩');
    closePanel(); charPanel(); ok(/博戲/.test(panelEl.innerHTML), '角色面板沒有博戲'); closePanel();
    bxnS().cric.push({ n: '青頭', ya: 5, li: 5, dan: 5, col: '#4a6a3a', hd: '#2a4a2a' });
    save(); loadState(localStorage.getItem(SAVE_KEY)); ok(S.boxi.ns.cric.length === 1 && S.boxi.st.fantan.n >= 7, '讀檔後南山的東西不見了');
    delete S.boxi.ns; ok(Array.isArray(bxnS().cric), '舊存檔補不起來');
    return { fail, out };
  });
  await p.evaluate(() => { closePanel(); window.CAS_ANIM = true; gotoMap('zhennan', 69, 41); S.t = Math.floor(S.t / 1440) * 1440 + 21 * 60; mapTick({}); P.gold = 100; ODEF[O.BXN_FT].use(67, 42); BXA.pick = 'f3'; BXA.bet = 5; window.BOXI_FIX = [31]; PANEL.on.go(); renderPanel(); });
  await p.waitForTimeout(1600); await shot('番攤撥錢'); await p.waitForTimeout(2200); await shot('番攤開'); await p.evaluate(() => { window.CAS_ANIM = false; });
  const fail = [].concat(sim.fail, r2.fail, r3.fail, r4.fail, errs);
  const pc = (x) => (x * 100).toFixed(2) + '%';
  console.log(JSON.stringify({ fantan: pc(sim.out.fantan), fire: pc(sim.out.fire), cric: pc(sim.out.cric), hlslot: pc(sim.out.hlslot), mineAvg: pc(sim.out.mineAvg), mineGood: pc(sim.out.mineGood), arMash: pc(sim.out.arMash), arGood: pc(sim.out.arGood), spots: r3.out.spots, h12: r2.out.h12, h20: r2.out.h20 }));
  console.log(fail.length ? 'FAIL ' + JSON.stringify(fail, null, 1) : 'boxi_nanshan ok'); process.exitCode = fail.length ? 1 : 0;
  await b.close();
})();
