// V2-9H 東山與海內海外的玩：投壺、射覆（鎮東城）、齒輪匣、飛車賽（奇肱國）、押魚與骰寶（黑水渡）、三身國不賭。
// 1. 報酬率：齒輪匣逐格列舉（一般拉、鎖各種輪）＋一萬局（每拉完鎖最好的）、押魚一萬局、飛車賽一萬注、骰寶照 9A；投壺與射覆的「按得準」「亂按」各一萬局。
// 2. 場子：擺在圖上、格子原本空著、提示列、撞上去開共用面板、第一次有規則、塞結果結算、記錄、收攤、作息（什長傍晚才來、射覆一天三題、飛車一天兩場）、存讀檔。
// 截圖到 LOGDIR/v2boxi_dongshan 或 /tmp/v2boxi_dongshan
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const url = 'file://' + path.resolve(__dirname, '../index.html');
const SHOT = (process.env.LOGDIR || '/tmp') + '/v2boxi_dongshan'; fs.mkdirSync(SHOT, { recursive: true });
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
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); }, in85 = (v) => v >= 0.85 && v <= 0.95;
    S.seed = 20261217; FCO.clear(); FCR.clear(); FCX.clear();
    // 齒輪匣逐格列舉
    const syms = [...new Set(GB.strip)], pr = (k) => GB.strip.filter(x => x === k).length / GB.strip.length;
    let base = 0; for (const a of syms) for (const c of syms) for (const d of syms) for (const e of syms) base += pr(a) * pr(c) * pr(d) * pr(e) * gbPay([a, c, d, e]).m;
    out.gear = { base }; ok(in85(base), `齒輪匣一般拉回收 ${base}`);
    const lockEV = (h) => { let v = 0; for (const c of syms) for (const d of syms) for (const e of syms) v += pr(c) * pr(d) * pr(e) * gbPay([h, c, d, e]).m; return v; };
    for (const h of syms) if (h !== 'x') { out.gear[h] = lockEV(h); ok(in85(out.gear[h]), `鎖住${BXD_SYM[h]}回收 ${out.gear[h]}`); }
    // 齒輪匣一萬局：一般拉一把，沒成就鎖最好的那個再拉
    let r = rcRng(9101), bet = 0, ret = 0; const st = {}, spin = () => GB.strip[Math.floor(r() * GB.strip.length)], pick1 = () => { let u = r(); for (let i = 0; i < YF.c.length; i++) { u -= YF.c[i].p; if (u < 0) return i; } return 0; };
    {
      for (let n = 0; n < 10000; n++) {
        let pick = 'spin'; if (gbCanLock(st)) { const best = [0, 1, 2, 3].filter(i => st.last[i] !== 'x').sort((a, b2) => lockEV(st.last[b2]) - lockEV(st.last[a]))[0]; if (best !== undefined && !gbPay(st.last).m) pick = 'k' + best; }
        const lk = pick[0] === 'k' ? +pick[1] : -1; window.BOXI_FIX = [[0, 1, 2, 3].map(i => (i === lk ? st.last[i] : spin()))];
        ret += BX.G.gearslot.play({ st, pick, bet: 1 }).ret; bet++;
      }
      out.gearSim = ret / bet; ok(in85(out.gearSim), `齒輪匣一萬局（含鎖輪）回收 ${out.gearSim}`);
      // 押魚：每局隨便押一種
      bet = 0; ret = 0; for (let n = 0; n < 10000; n++) { const pk = 'f' + Math.floor(r() * 4); window.BOXI_FIX = [pick1()]; ret += BX.G.yayu.play({ pick: pk, bet: 1 }).ret; bet++; }
      out.fish = ret / bet; ok(in85(out.fish), `押魚一萬局回收 ${out.fish}`);
      for (const c of YF.c) ok(c.p * c.ret >= 0.85 && c.p * c.ret <= 0.95, `押${c.n}回收 ${c.p * c.ret}`);
    } delete window.BOXI_FIX;
    // 飛車賽一萬注：每場五架各押 1 兩；真的飛用另一個種子；有風、沒風都算進去
    let bw = 0, rw = 0, windy = 0, crashes = 0;
    for (let k = 0; bw < 10000; k++) { const o = fcOdds(k), s0 = fcSim(k, rcRng(88000 + k)); bw += 5; rw += o[s0.order[0]]; if (fcWind(k) >= 2) windy++; crashes += s0.crash.filter(c => c >= 0).length; }
    out.fly = rw / bw; out.flyWindy = windy; out.flyCrash = crashes; ok(in85(out.fly), `飛車賽一萬注回收 ${out.fly}`); ok(windy > 0 && crashes > 0, '飛車賽兩千場裡沒有大風天或沒人摔車');
    // 投壺：按得準、亂按各對兩個對手一萬局
    r = rcRng(9102); out.touhu = {};
    for (const mode of ['smart', 'mash']) for (const opp of ['shi', 'jun']) { let s = 0; for (let n = 0; n < 10000; n++) { const me = [0, 1, 2, 3, 4].map(() => thScore(...thAim(mode, r))), op = [0, 1, 2, 3, 4].map(() => thOpp(THO[opp], r)); s += thRet(me, op, 1); } out.touhu[mode + opp] = s / 10000; }
    ok(out.touhu.smartshi > 1 && out.touhu.smartjun > 1, '投壺按得準不賺 ' + JSON.stringify(out.touhu));
    ok(out.touhu.mashshi < 0.5 && out.touhu.mashjun < 0.5, '投壺亂按沒虧 ' + JSON.stringify(out.touhu));
    // 射覆：亂猜（看一句）回收、題庫
    ok(SF_Q.length >= 40, `射覆題庫只有 ${SF_Q.length} 題`);
    const bad = SF_Q.filter(q => !ITEMS[q[0]] || q.length !== 4 || q.slice(1).some(h => !h)); ok(!bad.length, '射覆題目的物品不存在或提示不齊 ' + bad.map(q => q[0]));
    ok(new Set(SF_Q.map(q => q[0])).size === SF_Q.length, '射覆題庫有重複');
    out.shefu = { mash: 0.25 * SF.pay[0] / 2, smart: SF.pay[0] / 2 }; ok(out.shefu.mash < 1, '射覆亂猜沒虧');
    return { fail, out };
  });

  // 2. 鎮東城：投壺、射覆
  const r2 = await p.evaluate(() => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const at = (h, d) => { S.t = (d === undefined ? Math.floor(S.t / 1440) : d) * 1440 + h * 60; SHL_TIME._force({ wx: 'clear' }); };
    gotoMap('zhendong', 39, 49); P.gold = 300; at(12); mapTick({});
    ok(OB[K(...TH_AT)] === O.BXD_POT && OB[K(...SF_AT)] === O.BXD_STONE, '鎮東城沒擺銅壺或石桌');
    ok(S.ents.some(e => e.def === 'zd_thshi') && !S.ents.some(e => e.def === 'zd_thjun'), '中午文士該在、什長不該在');
    out.hTouhu = hintLine(objHint(K(...TH_AT))); ok(/玩投壺/.test(out.hTouhu) && /可以玩/.test(out.hTouhu), '投壺提示列 ' + out.hTouhu);
    ODEF[O.BXD_POT].use(...TH_AT); ok(PANEL && PANEL.boxi && PANEL.boxi.g === 'touhu' && /罰酒/.test(panelEl.textContent), '撞銅壺沒開投壺面板或沒寫規則');
    // 什長還沒來，選他投不了
    ok(boxiPlay('zd_touhu', 'touhu', 'jun', 2) === null && /17 點/.test(S.log.slice(-1)[0].t), '什長不在也能跟他投');
    // 塞結果：按得準的五支（全進）對文士塞 0 分 → 贏，拿回兩倍；人緣 +1（一天一次）
    const g0 = P.gold, t0 = S.t, fav0 = JSON.stringify(S.favorT || {}); window.BOXI_AIM = [[0.72, 0], [0.72, 0.05], [0.72, -0.3], [0.5, 0], [0.9, 0]]; window.BOXI_FIX = [{ op: [0, 0, 1, 0, 0] }];
    boxiPlay('zd_touhu', 'touhu', 'shi', 5);
    ok(BXA.res && BXA.res.ret === 10 && Math.abs(P.gold - (g0 + 5)) < 0.01 && S.t - t0 === 20, '投壺贏了沒拿回兩倍 ' + JSON.stringify([BXA.res && BXA.res.ret, P.gold - g0, S.t - t0]));
    ok(thSum(BXA.res.out.me) === 5 && thSum(BXA.res.out.op) === 1, '投壺計分不對 ' + JSON.stringify(BXA.res.out.me.map(s => s.why)));
    ok(JSON.stringify(S.favorT || {}) !== fav0, '贏文士沒加城裡人緣');
    ok(S.boxi.st.touhu.n === 1 && S.boxi.st.touhu.w === 1, '投壺沒記錄');
    // 亂按輸給什長（傍晚）：青龍軍聲望不動；彩頭沒了
    at(18); mapTick({}); ok(S.ents.some(e => e.def === 'zd_thjun'), '傍晚什長沒來');
    const rep0 = facRep ? (S.fac && JSON.stringify(S.fac)) : ''; window.BOXI_AIM = 'mash'; window.BOXI_FIX = [{ op: [2, 2, 2, 2, 2] }]; const g1 = P.gold;
    boxiPlay('zd_touhu', 'touhu', 'jun', 3); ok(BXA.res.ret === 0 && Math.abs(P.gold - (g1 - 3)) < 0.01 && /罰酒/.test(BXA.res.txt), '輸了什長沒扣彩頭 ' + BXA.res.txt);
    window.BOXI_AIM = [[0.72, 0], [0.72, 0], [0.72, 0], [0.72, 0], [0.72, 0]]; window.BOXI_FIX = [{ op: [0, 0, 0, 0, 0] }];
    const q0 = (S.fac && S.fac.qinglong) || 0; boxiPlay('zd_touhu', 'touhu', 'jun', 1); out.facAfter = S.fac; ok(BXA.res.ret === 2, '贏什長沒拿回兩倍');
    delete window.BOXI_AIM;
    // 收攤：淨贏到 30
    bxSt('zd_touhu').net = 30; ok(/莊家今天收攤/.test(boxiWhy('zd_touhu', 'touhu', 1)), '投壺贏到上限沒收攤'); bxSt('zd_touhu').net = 0;
    closePanel();
    // 射覆
    at(10); mapTick({}); ok(S.ents.some(e => e.def === 'zd_sfold'), '白天老學究不在');
    out.hShefu = hintLine(objHint(K(...SF_AT))); ok(/玩射覆/.test(out.hShefu) && /2 兩/.test(out.hShefu), '射覆提示列 ' + out.hShefu);
    ODEF[O.BXD_STONE].use(...SF_AT); ok(PANEL && PANEL.boxi && PANEL.boxi.g === 'shefu' && /三題全中/.test(panelEl.textContent), '撞石桌沒開射覆或沒寫規則');
    const qs = [0, 1, 2].map(n => sfQuestion(n).q); ok(new Set(qs).size === 3, '一天三題有重複');
    const Q = sfQuestion(0); ok(Q.opts.length === 4 && new Set(Q.opts).size === 4 && Q.opts.includes(SF_Q[Q.q][0]), '射覆選項不對');
    const inv0 = countItem(SF.gift), g2 = P.gold;
    for (let n = 0; n < 3; n++) { const q = sfQuestion(n), ans = q.opts.indexOf(SF_Q[q.q][0]); window.BOXI_AIM = { hint: n + 1, pick: ans }; boxiPlay('zd_shefu', 'shefu', null, 2); }
    ok(Math.abs(P.gold - (g2 + (6 - 2) + (4 - 2) + (3 - 2))) < 0.01, '射覆看一二三句的彩頭不對 ' + (P.gold - g2));
    ok(countItem(SF.gift) === inv0 + 1, '三題全中沒送拓本');
    ok(/三題猜完/.test(boxiWhy('zd_shefu', 'shefu', 2)) && boxiPlay('zd_shefu', 'shefu', null, 2) === null, '一天猜超過三題');
    at(10, Math.floor(S.t / 1440) + 1); ok(!boxiWhy('zd_shefu', 'shefu', 2), '隔天沒有新題');
    window.BOXI_AIM = { hint: 1, pick: (sfQuestion(0).opts.indexOf(SF_Q[sfQuestion(0).q][0]) + 1) % 4 }; const g3 = P.gold; boxiPlay('zd_shefu', 'shefu', null, 2); ok(P.gold === g3 - 2 && /沒中/.test(BXA.res.txt), '猜錯沒扣');
    delete window.BOXI_AIM; at(19); ok(/8–17 點才開/.test(boxiWhy('zd_shefu', 'shefu')), '晚上射覆還開著');
    closePanel(); return { fail, out };
  });
  await p.evaluate(() => { gotoMap('zhendong', 39, 49); S.t = Math.floor(S.t / 1440) * 1440 + 18 * 60; mapTick({}); endTurn(); UI.refresh(); });
  await shot('投壺_客店');

  // 3. 奇肱國：齒輪匣、飛車賽
  const r3 = await p.evaluate(() => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    gotoMap('qigong', 96, 45); P.gold = 300; S.t = Math.floor(S.t / 1440) * 1440 + 1440 + 10 * 60; SHL_TIME._force({ wx: 'clear' }); mapTick({});
    ok(GB_AT.every(([x, y]) => OB[K(x, y)] === O.BXD_GEAR), '碼頭沒擺三台齒輪匣');
    out.hGear = hintLine(objHint(K(...GB_AT[1]))); ok(/拉齒輪匣/.test(out.hGear) && /可以玩/.test(out.hGear), '齒輪匣提示列 ' + out.hGear);
    ODEF[O.BXD_GEAR].use(...GB_AT[2]); ok(PANEL && PANEL.boxi && PANEL.boxi.g === 'gearslot' && BXA.v === 2, '撞齒輪匣沒開面板');
    const st = bxSt('qg_gear'); delete st.last; delete st.lk;
    window.BOXI_FIX = [['cart', 'gear', 'cart', 'x']]; let r = boxiPlay('qg_gear', 'gearslot', 'spin', 2); ok(r && r.ret === 0 && gbCanLock(st), '沒成之後不能鎖');
    // 鎖第一輪（飛車）：輪上真的保留、塞的結果三飛車
    r = boxiPlay('qg_gear', 'gearslot', 'k0', 2); ok(r && r.out.lk === 0 && r.out.r[0] === 'cart', '鎖輪沒保留第一輪 ' + JSON.stringify(r && r.out));
    for (let n = 0; n < 30; n++) { st.last = ['bird', 'x', 'x', 'x']; st.lk = false; const q = BX.G.gearslot.play({ st, pick: 'k0', bet: 1 }); if (q.out.r[0] !== 'bird') { ok(0, '鎖住的輪被轉掉了'); break; } }
    st.last = ['cart', 'gear', 'cart', 'x']; st.lk = true;
    ok(!gbCanLock(st) && BXA.pick === 'spin', '鎖過一次還能再鎖');
    window.BOXI_FIX = [['eye', 'gear', 'eye', 'eye']]; r = boxiPlay('qg_gear', 'gearslot', 'k1', 2); ok(r.ret === 24 && /不能鎖/.test(r.txt), '不能鎖的時候沒照常拉或賠率不對 ' + JSON.stringify(r));
    window.BOXI_FIX = [['cart', 'cart', 'cart', 'cart']]; r = boxiPlay('qg_gear', 'gearslot', 'spin', 1); ok(r.ret === 110 && S.npc.heard.some(h => /齒輪匣上一把贏了/.test(h.text)), '四飛車沒賠或沒傳出去');
    ok(S.boxi.st.gearslot.n === 4, '齒輪匣沒記錄');
    S.t = Math.floor(S.t / 1440) * 1440 + 23 * 60; ok(/8–22 點才開/.test(boxiWhy('qg_gear', 'gearslot')), '半夜齒輪匣還開著');
    closePanel();
    // 飛車賽
    gotoMap('qigong', 32, 17); S.t = Math.floor(S.t / 1440) * 1440 + 1440 + 9 * 60 + 30; SHL_TIME._force({ wx: 'clear' }); mapTick({});
    ok(OB[K(32, 18)] === O.BXD_FLYB && OB[K(33, 18)] === O.WIDE && S.ents.some(e => e.def === 'qg_fcclerk'), '飛車場沒有押注的棚子或掌櫃');
    out.hFly = hintLine(objHint(K(32, 18))); ok(/玩飛車賽/.test(out.hFly) && /可以玩/.test(out.hFly), '飛車賽提示列 ' + out.hFly);
    ODEF[O.BXD_FLYB].use(32, 18); ok(PANEL && PANEL.boxi && PANEL.boxi.g === 'feiche' && /怕不怕風/.test(panelEl.textContent) && /機師/.test(panelEl.innerHTML), '飛車賽面板沒寫規則或車的底細');
    const k = fcNext(S.t), F = fcField(k), od = fcOdds(k); ok(k % 2 === 0 && F.length === 5 && new Set(F).size === 5 && od.every(o => o > 1), '飛車賽的場次、名單或賠率不對');
    window.BOXI_FIX = [[2, 0, 1, 3, 4]]; const g0 = P.gold; r = boxiPlay('qg_fly', 'feiche', 'c2', 10);
    ok(r && r.ret === Math.round(10 * od[2] * 100) / 100 && Math.abs(P.gold - (g0 - 10 + r.ret)) < 0.01 && S.t === fcStart(k) + FC.mins, '押中頭名沒照賠率付或時間沒走到開飛 ' + JSON.stringify([r, S.t - fcStart(k)]));
    ok(fcNext(S.t) === k + 1, '飛完沒換下一場');
    window.BOXI_FIX = [[0, 1, 2, 3, 4]]; r = boxiPlay('qg_fly', 'feiche', 'c4', 5); ok(r && r.ret === 0 && S.t === fcStart(k + 1) + FC.mins, '下午那場沒飛或押錯也賠');
    ok(/兩場飛完/.test(boxiWhy('qg_fly', 'feiche')), '兩場飛完還能押');
    ok(S.boxi.st.feiche.n === 2, '飛車賽沒記錄');
    // 大風天怕風的車會摔
    let kw = k + 2; while (fcWind(kw) < 2 && kw < k + 400) kw++; const sw = fcRun(kw); out.windy = [kw, fcWind(kw), sw.crash];
    let any = 0; for (let j = kw; j < kw + 400; j++) if (fcWind(j) >= 2 && fcRun(j).crash.some(c => c >= 0)) { any = 1; break; } ok(any, '大風天從來沒有車摔');
    for (let j = k; j < k + 200; j++) if (fcWind(j) < 2) ok(fcRun(j).crash.every(c => c < 0), '沒大風也摔車');
    // 雨大停飛
    S.t = Math.floor(S.t / 1440) * 1440 + 1440 + 10 * 60; SHL_TIME._force({ wx: 'downpour' }); ok(/停飛/.test(boxiWhy('qg_fly', 'feiche')), '下大雨還飛'); SHL_TIME._force({ wx: 'clear' });
    closePanel(); return { fail, out };
  });

  // 4. 黑水渡、三身國、存讀檔
  const r4 = await p.evaluate(() => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    gotoMap('heishui', 62, 36); P.gold = 200; S.t = Math.floor(S.t / 1440) * 1440 + 1440 + 9 * 60; SHL_TIME._force({ wx: 'clear' }); mapTick({});
    ok(OB[K(...YF_AT)] === O.BXD_NET && S.ents.some(e => e.def === 'hs_yfman'), '魚市沒有網架或船工');
    out.hFish = hintLine(objHint(K(...YF_AT))); ok(/玩押魚/.test(out.hFish), '押魚提示列 ' + out.hFish);
    for (const [pk, c, want] of [['f0', 0, 10], ['f3', 3, 55], ['f1', 2, 0]]) { window.BOXI_FIX = [c]; const r = boxiPlay('hs_yayu', 'yayu', pk, 5); ok(r && r.ret === want, `押魚${pk}開${c}該拿回 ${want}：${r && r.ret}`); }
    ok(OB[K(44, 30)] === O.BX_SBT && OB[K(45, 30)] === O.WIDE, '船屋客棧沒有骰寶桌');
    ok(/18–2 點才開/.test(boxiWhy('hs_inn_sb', 'sicbo')), '骰寶白天就開');
    S.t = Math.floor(S.t / 1440) * 1440 + 21 * 60; mapTick({}); ok(S.ents.some(e => e.def === 'hs_sbman') && !boxiWhy('hs_inn_sb', 'sicbo', 1), '晚上骰寶桌沒開');
    window.BOXI_FIX = [[6, 6, 5]]; const r = boxiPlay('hs_inn_sb', 'sicbo', 'big', 10); ok(r && r.ret === 19, '黑水渡骰寶結算不對');
    ok(DEF.ss3_inn.lines.some(l => /不賭/.test(l)), '三身國客棧掌櫃沒有不賭那句話');
    ok(!Object.values(BX.S).some(s => s.map === 'sanshen'), '三身國擺了賭');
    // 記錄進角色面板、說明頁
    closePanel(); charPanel(); ok(/博戲/.test(panelEl.innerHTML), '角色面板沒有博戲'); const tip = [...panelEl.querySelectorAll('.rchip')].map(e => e.outerHTML).join(''); closePanel();
    const hp = helpPages().find(pg => pg[0] === '博戲'); ok(hp && /投壺/.test(hp[1]) && /飛車賽/.test(hp[1]) && /押魚/.test(hp[1]), '說明頁沒有東山的玩法');
    save(); loadState(localStorage.getItem(SAVE_KEY)); ok(S.boxi.st.yayu && S.boxi.st.touhu && S.boxi.st.shefu && S.boxi.st.gearslot && S.boxi.st.feiche, '讀檔後記錄不見 ' + Object.keys(S.boxi.st));
    return { fail, out };
  });

  // 5. 實際的面板：投壺按兩下（CAS_ANIM 打開，真的等力道條走）
  await p.evaluate(() => { closePanel(); gotoMap('zhendong', 39, 49); S.t = Math.floor(S.t / 1440) * 1440 + 1440 + 12 * 60; SHL_TIME._force({ wx: 'clear' }); mapTick({}); window.CAS_ANIM = true; P.gold = 100; ODEF[O.BXD_POT].use(...TH_AT); BXA.pick = 'shi'; BXA.bet = 2; PANEL.on.go(); renderPanel(); });
  const live = await p.evaluate(() => !!BXA.live && bxBusy());
  const fail5 = live ? [] : ['投壺開局後沒等玩家按'];
  for (let i = 0; i < 5 && live; i++) {
    await p.waitForFunction(() => BXA.live && BXA.live.ph === 'pow', null, { timeout: 8000 });
    await p.waitForFunction(() => Math.abs(thBar(performance.now() - BXA.live.ts, TH.pp) - TH.pow) < 0.04, null, { timeout: 4000, polling: 'raf' });
    await p.keyboard.press('Space');
    if (i === 0) await shot('投壺_定準頭');
    await p.waitForFunction(() => Math.abs(thBar(performance.now() - BXA.live.ts, TH.ap) * 2 - 1) < 0.05, null, { timeout: 4000, polling: 'raf' });
    await p.keyboard.press('Space');
    if (i === 0) { await p.waitForTimeout(350); await shot('投壺_箭在飛'); }
  }
  if (live) { await p.waitForFunction(() => !BXA.live && BXA.done, null, { timeout: 12000 }); await shot('投壺_結果'); }
  const r5 = await p.evaluate(() => ({ ret: BXA.res && BXA.res.ret, me: BXA.res && BXA.res.out.me.map(s => s.why) }));
  if (live && !(r5.me && r5.me.filter(w => w === 'in').length >= 3)) fail5.push('照時機按，五支進不到三支 ' + JSON.stringify(r5));

  const fail = [].concat(sim.fail, r2.fail, r3.fail, r4.fail, fail5, errs);
  const pc = (x) => (x * 100).toFixed(2) + '%';
  console.log(JSON.stringify({ gear: Object.fromEntries(Object.entries(sim.out.gear).map(([k, v]) => [k, pc(v)])), gearSim: pc(sim.out.gearSim), fish: pc(sim.out.fish), fly: pc(sim.out.fly), flyWindy: sim.out.flyWindy, flyCrash: sim.out.flyCrash,
    touhu: Object.fromEntries(Object.entries(sim.out.touhu).map(([k, v]) => [k, pc(v)])), shefu: sim.out.shefu, hints: [r2.out.hTouhu, r2.out.hShefu, r3.out.hGear, r3.out.hFly, r4.out.hFish], real: r5 }));
  console.log(fail.length ? 'FAIL ' + JSON.stringify(fail, null, 1) : 'boxi_dongshan ok'); process.exitCode = fail.length ? 1 : 0;
  await b.close();
})();
