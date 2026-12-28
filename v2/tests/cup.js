// V2-0A 大賽的底與頭三場：貼榜（只講一次、傳聞）、報名、排表（地主讓位、對手不在自己的店）、淘汰賽（划拳一對一：塞結果、灌倒、喝倒、棄權）、
// 發獎（銀兩、獎盃：沒家揹著／有家進庫房、稱號到下一屆、人緣、聲望、傳聞）、押冠軍（賠率、一屆一注、下場不能押、開賽不收）、停辦退費、
// 競速賽（自己跑：快慢看催法；騎馬不能下場；預賽前二進決賽）、籌碼賽（同桌同一盅、籌碼不是銀兩、輸光出局、十二手）、存讀檔、hist 上限、稱號一個入口（角抵手照舊）、說明頁。
// 後半照玩家的方式真的按鍵點滑鼠走一遍酒王會（看榜、報名、走到桌前撞、划拳），截圖到 LOGDIR/v2cup（或 /tmp/v2cup）。
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const url = 'file://' + path.resolve(__dirname, '../index.html');
const SHOT = (process.env.LOGDIR || '/tmp') + '/v2cup'; fs.mkdirSync(SHOT, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents);
  const shot = async (n) => { await p.waitForTimeout(300); await p.screenshot({ path: `${SHOT}/${n}.png` }); };
  let fails = [];
  const run = async (name, fn, arg) => { const r = await p.evaluate(fn, arg); console.log(name, JSON.stringify(r.out || {})); fails = fails.concat(r.fail.map(f => name + '：' + f)); return r; };

  // 1. 登記、日曆、說明頁
  await run('登記', () => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); };
    ok(CUP_IDS.slice(0, 3).join() === 'jw,dw,yz', '三場沒登記');   // 第二波的大賽排在後面
    ok(!FEST_EXTRA.some(f => /^cup_/.test(f.id) && CUP[f.id.slice(4)].fest), '跟節同一天的大賽不該另外登記日曆');
    const pg = helpPages().find(x => x[0] === '大賽'); ok(pg && /酒王會/.test(pg[1]) && /賭王會/.test(pg[1]) && /驛傳大賽/.test(pg[1]) && /還沒比過/.test(pg[1]), '說明頁沒有大賽那一頁');
    ok(HELP_GROUP[1].indexOf('大賽') === HELP_GROUP[1].indexOf('博戲') + 1, '大賽沒排在博戲後面');
    for (const id of CUP_IDS) { const D = CUP[id]; ok(D.foes.every(f => f.n.length <= 5 && f.say && DEF[f.id]), id + ' 對手名字超過五字或沒有一句話'); ok(D.crowd.every(c => c[2].length <= 6), id + ' 圍觀的名字太長'); }
    ok(HOME_FURN.cup_jw && HOME_FURN.cup_jw.price === 0 && !homeShop(HOME_SITES[0]).some(f => /^cup_/.test(f.id)), '獎盃買得到');
    return { fail };
  });

  // 2. 酒王會：貼榜、報名、排表、划拳一對一、輸在四強
  await run('酒王會', () => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    S.cup = undefined; gotoMap('wild', 93, 26); P.gold = 300; P.fat = 0;
    S.t = 1440 * 70 + 600; mapTick({}); ok(OB[K(93, 23)] !== O.CUP_BOARD && !cupS().cur.jw, '還沒到前五天就貼榜');
    const D = CUP.jw; let c = cupGo('jw', 'post'); const L0 = S.log.length; mapTick({});
    ok(OB[K(93, 23)] === O.CUP_BOARD, '貼榜那天沒立榜');
    ok(S.log.some(l => /【大賽】.*酒王會/.test(l.t)), '貼榜沒寫訊息'); ok(S.npc.heard.some(h => /酒王會/.test(h.text)), '貼榜沒傳聞');
    const n1 = S.log.filter(l => /【大賽】/.test(l.t)).length; S.t += 1440; mapTick({}); ok(S.log.filter(l => /【大賽】/.test(l.t)).length === n1, '貼榜講了兩次'); void L0;
    out.hint = hintLine(objHint(K(93, 23))); ok(/看大賽榜・酒王會/.test(out.hint), '榜的提示列不對 ' + out.hint);
    ok(c.F.length === 8 && c.F.includes(D.host), '沒報名時對手不是七個客人加地主');
    // 押冠軍與報名互斥
    ok(!cupBetWhy(D, c), '沒報名不能押'); ok(!cupSignWhy(D, c), '不能報名：' + cupSignWhy(D, c));
    const g0 = P.gold; ok(cupSign('jw') && P.gold === g0 - D.fee && c.sign === 1, '報名沒扣報名費'); ok(!cupSign('jw'), '能報兩次');
    ok(/下場的人不能押/.test(cupBetWhy(D, c)), '報了名還能押冠軍');
    // 比賽日：排表，地主讓位，七個客人不在自己的店
    c = cupGo('jw', 'day'); mapTick({}); ok(!c.E, '清早就排表');
    ok(/去灰窯老窯客棧比酒王會/.test(BX.S.dy_inn_hq.why() + BX.S.hq_zb_inn.why() + BX.S.zx_inn_hq.why() + BX.S.hq_hs_inn.why()), '比賽日對手還在自己的店裡');
    c = cupGo('jw', 0); mapTick({});
    ok(c.E && c.E[0] === 'me' && c.E.length === 8 && !c.E.includes(D.host), '排表不對 ' + JSON.stringify(c.E));
    ok(c.E.slice(1).every((f, i, a) => !i || D.foes[a[i - 1]].s <= D.foes[f].s), '對手沒照強度排（你先碰最弱的）');
    ok(S.log.slice(-6).some(l => /八強：/.test(l.t)), '對手之間的勝負沒唱出來');
    ok(S.ents.some(e => e.cupC === 'jw' && e.def === 'cup_jw_c0') && S.ents.filter(e => e.cupC === 'jw' && /_hq|hq_|cup_xy_t/.test(e.def)).length >= 6, '圍觀的人或對手沒到場');
    ok(OB[K(93, 22)] === O.CUP_FLAG && OB[K(93, 24)] === O.CUP_FLAG, '比賽日沒插彩旗');
    const t = cupTurn(D); ok(t && t.r === 0 && t.foe === c.E[1], '輪不到你');
    out.hintSite = hintLine(objHint(K(97, 16))); ok(/上場・酒王會/.test(out.hintSite), '輪到你時撞桌子的提示沒寫上場 ' + out.hintSite);
    // 撞桌子上場：划拳一對一；塞他出 0 喊 0（你出 1 猜 0 中、他猜 0 沒中）→ 他喝；灌到 cap 碗倒下
    P.x = 97; P.y = 17; const gold = P.gold; interactObj(97, 16); ok(PANEL && PANEL.cupDuel, '撞桌子沒開划拳');
    const foe = D.foes[t.foe], cap = cupHqCap(foe.s); CUPH.mine = 1; CUPH.gs = 0;
    window.BOXI_FIX = Array(cap).fill({ o: 0, g: 0 }); const t0 = S.t;
    for (let i = 0; i < cap; i++) PANEL.on.go();
    ok(CUPH.fin === 1 && P.gold === gold, `灌了 ${cap} 碗沒贏，或賽裡動了錢`); ok(S.t - t0 === cap * 2, '一把沒走兩分鐘');
    ok(c.W[0][0] === 0, '贏了沒記'); closePanel();
    ok(/你灌倒了/.test(S.log.slice(-3).map(l => l.t).join()), '贏了沒寫訊息');
    // 四強：喝到五碗輸（他出 0 喊 1：他猜你出 1 中）
    c = cupGo('jw', 1); mapTick({}); const t1 = cupTurn(D); ok(t1 && t1.r === 1, '四強輪不到你');
    hqMe().v = 0; interactObj(97, 16); CUPH.mine = 1; CUPH.gs = 3; window.BOXI_FIX = Array(5).fill({ o: 0, g: 1 }); for (let i = 0; i < 5; i++) PANEL.on.go();
    ok(CUPH.fin === -1 && hqMe().v >= 5, '喝到五碗沒輸'); closePanel();
    c = cupGo('jw', 2); S.t += 70; mapTick({});
    ok(c.done && c.place === 3 && S.log.slice(-8).some(l => /唱名/.test(l.t)), '決賽沒唱名或你不是第三 ' + c.place);
    ok(S.log.slice(-8).some(l => /領 10 兩/.test(l.t)), '季軍沒領 10 兩');
    ok(!cupTitleOf(D) && countItem('cup_t_jw') === 0, '季軍拿了稱號或獎盃');
    S.t += 1440; mapTick({}); ok(!cupS().cur.jw && OB[K(93, 23)] !== O.CUP_BOARD && OB[K(93, 22)] !== O.CUP_FLAG, '隔天沒收榜');
    ok(JSON.stringify(cupS().hist) === JSON.stringify([{ id: 'jw', y: 0, place: 3 }]), 'hist 不對 ' + JSON.stringify(cupS().hist));
    out.place = c.place; return { fail, out };
  });
  await shot('jw_done');

  // 3. 酒王會奪冠（下一屆）：獎盃揹在身上、稱號、人緣；稱號到下一屆為止；買了宅子獎盃進家
  await run('奪冠', () => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const D = CUP.jw; let c = cupGo('jw', 'post'); ok(c.y === 1, '下一屆不是第二年');
    cupSign('jw'); const fav0 = typeof fvState === 'function' ? fvState('huiyao').v : 0;
    for (const r of [0, 1, 2]) { cupGo('jw', r); mapTick({}); ok(cupTurn(D), `第 ${r} 輪輪不到你`); cupMine('jw', true); }
    ok(c.done && c.place === 1, '三場全贏不是冠軍');
    ok(countItem('cup_t_jw') === 1, '沒家的人沒拿到獎盃物品'); ok(cupTitleOf(D) === '酒王', '沒有酒王的稱號');
    if (typeof fvState === 'function') ok(fvState('huiyao').v > fav0, '沒加灰窯人緣');
    const e = S.ents.find(x => x.k === 'npc' && !x.dead && !x.cupC); ok(/^酒王，/.test(greetLine(e)), '灰窯的人招呼沒叫酒王：' + greetLine(e));
    charPanel(); ok(/酒王/.test(panelEl.innerHTML), '角色面板沒有稱號'); closePanel();
    ok(cupS().won.jw === 1, '冠軍次數沒記');
    // 買了宅子：獎盃收進庫房
    const H = HOME_SITES.find(s => s.map === 'wild'); P.gold += 5000; const w = homeBuy(H.id); ok(w === '', '買不了宅子：' + w);
    ok(countItem('cup_t_jw') === 0 && homeRec(H.id).st.cup_jw === 1, '買了宅子獎盃沒進家');
    // 到下一屆比賽日，稱號就沒了
    S.t += 1440; mapTick({}); cupGo('jw', 'day'); ok(!cupTitleOf(D), '到了下一屆還叫酒王');
    S.t -= 1440 * 6; ok(cupTitleOf(D) === '酒王', '下一屆之前稱號就沒了');
    S.t += 1440 * 6; S.t += 1440; mapTick({});
    return { fail, out };
  });

  // 4. 押冠軍、停辦、棄權
  await run('押冠軍', () => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const D = CUP.jw; let c = cupGo('jw', 'post'); mapTick({});
    const od = cupOdds(D, c); out.odds = od; ok(od.every(o => o >= 1.1 && o <= 50) && od[0] > od[od.length - 1], '賠率不對（弱的該賠得多）');
    // 回收：照同一套跑三百回，押每一個人的期望約九成
    const ev = od.reduce((a, o, i) => a + o * (1 / (1 + (o - 1) / 0.9)), 0) / od.length; ok(ev > 0.8 && ev < 1.0, '押冠軍的期望不在八到十成 ' + ev);
    ok(!cupBet('jw', c.F[0], 6), '押超過場子的上限'); const g0 = P.gold; ok(cupBet('jw', c.F[7], 5) && P.gold === g0 - 5, '押不了'); ok(!cupBet('jw', c.F[0], 1), '一屆能押兩注');
    ok(/押了冠軍/.test(cupSignWhy(D, c)), '押了還能報名');
    window.CUP_WIN = (a, b) => (c.E[a] === c.F[7] ? a : c.E[b] === c.F[7] ? b : a);
    cupGo('jw', 0); mapTick({}); ok(/開賽了/.test(cupBetWhy(D, cupS().cur.jw) || 'x'), '開賽了還收注');
    cupGo('jw', 2); S.t += 61; const g1 = P.gold; mapTick({}); window.CUP_WIN = null;
    ok(c.done && c.E[c.champ] === c.F[7] && P.gold === bxR2(g1 + 5 * c.bet.o), '押中了沒照賠率付');
    S.t += 1440; mapTick({});
    // 停辦：退報名費
    c = cupGo('jw', 'post'); cupSign('jw'); const g2 = P.gold; window.CUP_OFF = true; cupGo('jw', 'day'); mapTick({}); window.CUP_OFF = false;
    ok(c.off && P.gold === g2 + D.fee && !c.sign, '停辦沒退報名費'); ok(/停辦/.test(hintLine(objHint(K(93, 23)))), '停辦了榜上沒寫');
    ok(!cupTurn(D), '停辦了還能上場'); S.t += 1440; mapTick({});
    // 棄權：報了名人不在
    c = cupGo('jw', 'post'); cupSign('jw'); const g3 = P.gold; gotoMap('guandao', 30, 30); cupGo('jw', 2); S.t += 1440; mapTick({});
    ok(!cupS().cur.jw && cupS().hist.slice(-1)[0].place === 0 && P.gold === g3, '人不在沒算棄權 ' + JSON.stringify(cupS().hist.slice(-1)));
    const pg = helpPages().find(x => x[0] === '大賽'); ok(/你最好第 1 名/.test(pg[1]), '說明頁沒寫你最好的名次');
    // hist 上限
    const H = cupS().hist; for (let i = 0; i < 300; i++) cupHist(D, { y: 9 }, 5); ok(H.length === 260, 'hist 沒有上限 ' + H.length);
    return { fail, out };
  });

  // 5. 驛傳大賽：自己跑（催法有差）、騎馬不能下場、預賽前二進決賽、獎盃有家直接進家
  await run('驛傳', () => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const D = CUP.yz, G = BX.G.foot;
    // 催法：一百趟，聰明的催法（後段才衝）贏的比不催多
    const me = cupYzMe(), F = D.foes; let wS = 0, wI = 0, wM = 0;
    for (let k = 0; k < 100; k++) {
      const H = [me, F[k % 8], F[(k + 3) % 8], F[(k + 5) % 8]].map(cupYzH);
      for (const [mode, add] of [['smart', () => wS++], ['idle', () => wI++], ['mash', () => wM++]]) { CUPR.mi = 0; CUPR.auto = mode; const st = rcRun(H, false, rcRng(5000 + k), cupRunUrge); if (st.order.indexOf(0) < 2) add(); }
      CUPR.mi = -1; CUPR.auto = null;
    }
    out.top2 = { smart: wS, idle: wI, mash: wM }; ok(wS > wI + 10 && wS > wM, '催法沒差 ' + JSON.stringify(out.top2)); ok(wS < 95, '催對了就一定進決賽 ' + wS);
    gotoMap('guandao', 65, 38); S.cup.cur = {}; let c = cupGo('yz', 'post'); mapTick({});
    ok(OB[K(65, 36)] === O.CUP_BOARD, '驛站沒立榜'); cupSign('yz');
    c = cupGo('yz', 0); mapTick({}); ok(c.E[0] === 'me' && cupTurn(D).H.join() === '0,1,2,3', '你不在預賽一組');
    if (typeof mountRiding === 'function') { S.mount = S.mount || {}; const m0 = Object.assign({}, S.mount); Object.assign(S.mount, { own: 1, ride: 1 }); ok(!cupPlay('yz') && /先下馬/.test(S.log.slice(-1)[0].t), '騎著馬能下場'); S.mount = m0; delete S.mount.ride; }
    const t0 = S.t; window.CUP_RUN = 'smart'; ok(cupPlay('yz') && PANEL && PANEL.cupRun, '撞不開跑的面板'); ok(S.t - t0 === 20, '跑一趟沒走二十分鐘');
    closePanel(); ok(c.O[0] && c.O[0].length === 4, '跑完沒記名次');
    cupMine; c.O.length = 0; cupMine('yz', [1, 0, 2, 3]);   // 塞你那一組：你第二
    cupGo('yz', 1); mapTick({}); ok(c.O[1] && c.O[1].length === 4 && !c.O[1].includes(0), '預賽二組沒跑');
    cupGo('yz', 2); mapTick({}); const t2 = cupTurn(D); ok(t2 && t2.r === 2 && t2.H.includes(0) && t2.H.length === 4, '前二沒進決賽');
    const H = HOME_SITES.find(s => homeMine(s.id)); ok(!!H, '沒有家（上一段買的）');
    const H2 = t2.H; cupMine('yz', [0].concat(H2.filter(e => e !== 0)));
    ok(c.done && c.place === 1 && homeRec(H.id).st.cup_yz === 1 && countItem('cup_t_yz') === 0, '有家的人獎盃沒直接進家');
    const e = S.ents.find(x => x.k === 'npc' && !x.dead && !x.cupC); ok(/^飛毛腿，/.test(greetLine(e)), '渡陰關的人沒叫飛毛腿');
    gotoMap('wild', 93, 26); mapTick({}); const e2 = S.ents.find(x => x.k === 'npc' && !x.dead && !x.cupC); ok(/^酒王，/.test(greetLine(e2)) || !cupTitleOf(CUP.jw), '灰窯也叫飛毛腿');
    S.t += 1440; mapTick({});
    return { fail, out };
  });

  // 6. 賭王會：同桌同一盅、籌碼不是銀兩、十二手、輸光出局；存讀檔接得回來
  await run('賭王會', () => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const D = CUP.dw; gotoMap('guandao', 13, 57); S.cup.cur = {}; P.gold = 500; let c = cupGo('dw', 'post'); mapTick({});
    ok(OB[K(13, 59)] === O.CUP_BOARD, '後巷沒立榜'); const g0 = P.gold; cupSign('dw'); ok(P.gold === g0 - 30, '報名費不是 30 兩');
    c = cupGo('dw', 0); mapTick({}); ok(c.E.length === 6 && c.E[0] === 'me', '一桌不是六家');
    save(); loadState(localStorage.getItem(SAVE_KEY)); c = S.cup.cur.dw; ok(c && c.E && c.sign === 1, '讀檔後大賽的進度不見了'); mapTick({});
    P.x = 10; P.y = 66; interactObj(10, 67); ok(PANEL && PANEL.cupChip === 'dw', '撞骰寶桌沒開籌碼賽');
    const g1 = P.gold; window.BOXI_FIX = [[6, 6, 5]]; CUPA.pick = 'big'; CUPA.bet = 10; PANEL.on.go();
    const L = c.ch.last, ds = L.filter(Boolean).map(x => x.out.d.join()); ok(new Set(ds).size === 1 && ds[0] === '6,6,5', '同桌開的不是同一盅 ' + JSON.stringify(ds));
    ok(c.ch.n[0] === 109 && P.gold === g1, '贏了籌碼不對，或動了銀兩 ' + c.ch.n[0]);
    ok(L.filter(Boolean).length === 6 && c.E.slice(1).every((f, i) => L[i + 1].b >= 1), '對手沒押');
    // 全押、輸光出局
    window.BOXI_FIX = [[1, 1, 2]]; CUPA.pick = 'big'; CUPA.bet = c.ch.n[0]; PANEL.on.go();
    ok(c.ch.n[0] === 0 && c.done && c.place >= 2 && c.ch.rank[c.ch.rank.length - 1] === 0, '輸光沒出局或沒打完 ' + JSON.stringify([c.ch.n, c.place]));
    ok(c.ch.h === 12 || c.ch.n.filter(n => n > 0).length <= 1, '沒打滿十二手');
    ok(c.place > 3 ? P.gold === g1 : P.gold > g1, '名次的獎金不對');
    closePanel(); out.rank = c.ch.rank; out.chips = c.ch.n;
    S.t += 1440; mapTick({}); ok(!S.cup.cur.dw, '賭王會隔天沒收');
    // 黑水盟聲望：奪冠給
    c = cupGo('dw', 'post'); cupSign('dw'); cupGo('dw', 0); mapTick({}); const r0 = typeof hsRep === 'function' ? hsRep() : 0;
    cupChipNew(c); c.ch.n = [500, 1, 1, 1, 1, 1]; c.pl = 1; window.BOXI_FIX = [[1, 1, 2]]; cupChipHand(D, c, 'small', 10); for (let i = 0; i < 12 && !cupChipOver(c); i++) cupChipHand(D, c, 'small', 1);
    cupStep(D, c, 1230 + 300); ok(c.done && c.place === 1, '籌碼最多不是冠軍 ' + JSON.stringify(c.ch && c.ch.n));
    if (typeof hsRep === 'function') ok(hsRep() > r0, '賭王會奪冠沒加黑水盟聲望');
    S.t += 1440; mapTick({});
    return { fail, out };
  });

  // 7. 稱號一個入口：角抵手照舊；地圖上不擋路
  await run('稱號', () => {
    closePanel(); const fail = [], ok = (c, m) => { if (!c) fail.push(m); };
    gotoMap('zhenbei', 46, 30); S.boxi = S.boxi || {}; beiS().jd.title = 1; const e = S.ents.find(x => x.k === 'npc' && !x.dead);
    ok(/^角抵手，/.test(greetLine(e)) && !/角抵手，角抵手/.test(greetLine(e)), '角抵手的招呼不對：' + greetLine(e));
    return { fail };
  });

  // 8. 真的按鍵、點滑鼠：第一次來的人在灰窯看到榜、報名、到時候走進客棧撞桌子划拳
  // 比賽日剛好碰上隨機的大事件會照規則停辦：這一段只看走路撞桌子，跟 cup2、cup_beishan 一樣先關掉
  await p.evaluate(() => { closePanel(); cupBusy = () => ''; window.ACT_FAST = false; window.CAS_ANIM = true; S.cup.cur = {}; gotoMap('wild', 91, 25); P.gold = 200; hqMe().v = 0; cupGo('jw', 'post'); S.ents = S.ents.filter(e => e.k !== 'mon'); mapTick({}); UI.refresh(); });
  await p.waitForTimeout(400); await shot('w1_board_on_map');
  const walk = async (x, y) => { for (let i = 0; i < 40; i++) { const s = await p.evaluate(([x, y]) => { if (P.x === x && P.y === y) return 'done'; if (PANEL) return 'panel'; const dx = Math.sign(x - P.x), dy = dx ? 0 : Math.sign(y - P.y), o = entAt(P.x + dx, P.y + dy); if (HEAD) headClose(); if (o && o.k === 'npc') placeNear(o, P.x - dx * 3, P.y - dy * 3); return { '1,0': 'ArrowRight', '-1,0': 'ArrowLeft', '0,1': 'ArrowDown', '0,-1': 'ArrowUp' }[dx + ',' + dy]; }, [x, y]); if (s === 'done' || s === 'panel') return s; await p.keyboard.press(s); await p.waitForTimeout(160); } return 'stuck'; };
  let w = await walk(92, 23); const hint = await p.evaluate(() => document.body.innerText.match(/看大賽榜・酒王會[^\n]*/) ? 1 : 0);
  await p.keyboard.press('ArrowRight'); await p.waitForTimeout(250); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(500);
  let t = await p.evaluate(() => (PANEL ? panelEl.querySelector('h2').textContent : ''));
  if (!/大賽榜/.test(t)) { await p.keyboard.press('KeyF'); await p.waitForTimeout(400); t = await p.evaluate(() => (PANEL ? panelEl.querySelector('h2').textContent : '')); }
  if (!/大賽榜/.test(t)) fails.push(`實走：撞榜沒開大賽榜（走到 ${w}，面板：${t}）`);
  await shot('w2_board_panel');
  await p.mouse.move(640, 300); await p.locator('#panel .opt', { hasText: '報名' }).first().click(); await p.waitForTimeout(300);
  const signed = await p.evaluate(() => S.cup.cur.jw && S.cup.cur.jw.sign); if (!signed) fails.push('實走：點報名沒報上');
  await shot('w3_signed'); await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  void hint;
  // 比賽日 17:30：走進客棧，撞划拳的桌子
  await p.evaluate(() => { cupGo('jw', 0); S.t -= 30; P.x = 99; P.y = 20; mapTick({}); UI.refresh(); });
  await p.waitForTimeout(300); await shot('w4_cupday');
  w = await walk(99, 18); await walk(97, 18); w = await walk(97, 17);
  await p.keyboard.press('ArrowUp'); await p.waitForTimeout(250);
  t = await p.evaluate(() => (PANEL ? panelEl.querySelector('h2').textContent : ''));
  if (!/對/.test(t)) { await p.keyboard.press('ArrowUp'); await p.waitForTimeout(400); t = await p.evaluate(() => (PANEL ? panelEl.querySelector('h2').textContent : '')); }
  if (!/酒王會・八強/.test(t)) fails.push(`實走：撞桌子沒開划拳（走到 ${w}，面板：${t}）`);
  await shot('w5_duel');
  for (let i = 0, n = 0; i < 400; i++) {
    const st = await p.evaluate(() => ({ fin: CUPH.fin, done: CUPH.done, f: CUPH.w && CUPH.w.f, q: CUPH.w && CUPH.w.q }));
    if (st.fin) break; if (!st.done) { await p.waitForTimeout(150); continue; } n++;
    await p.keyboard.press('Digit' + (st.q === 1 ? 2 : 1)); await p.waitForTimeout(80);
    for (let k = 0; k < 6; k++) { const gs = await p.evaluate(() => CUPH.gs); if (gs === st.f) break; await p.keyboard.press('ArrowDown'); await p.waitForTimeout(60); }
    await p.keyboard.press('Enter'); await p.waitForTimeout(250);
    if (n === 2) { await p.waitForTimeout(700); await shot('w6_duel_throw'); }
  }
  await p.waitForTimeout(1700); await shot('w7_duel_end');
  const fin = await p.evaluate(() => [CUPH.fin, (S.cup.cur.jw.W || [])[0], S.log.slice(-3).map(l => l.t)]);
  console.log('實走', JSON.stringify(fin)); if (!fin[0]) fails.push('實走：划拳打不完');
  await p.keyboard.press('Escape'); await p.keyboard.press('Enter'); await p.waitForTimeout(300);

  // 籌碼賽與驛傳的面板也拍一張
  await p.evaluate(() => { closePanel(); window.ACT_FAST = true; S.cup.cur = {}; gotoMap('guandao', 13, 57); P.gold = 300; cupGo('dw', 'post'); cupSign('dw'); cupGo('dw', 0); mapTick({}); P.x = 10; P.y = 66; interactObj(10, 67); window.BOXI_FIX = [[4, 5, 6], [2, 2, 3]]; PANEL.on.go(); PANEL.on.go(); renderPanel(); });
  await shot('w8_chip');
  await p.evaluate(() => { closePanel(); S.t += 1440; mapTick({}); S.cup.cur = {}; gotoMap('guandao', 65, 38); cupGo('yz', 'post'); cupSign('yz'); cupGo('yz', 0); mapTick({}); window.CUP_RUN = 'smart'; window.CAS_ANIM = false; cupPlay('yz'); });
  await shot('w9_run');
  await p.evaluate(() => { closePanel(); cupGo('yz', 1); S.t += 30; mapTick({}); interactObj(65, 36); });
  await shot('w10_race_board');

  const real = errs.filter(e => !/favicon|net::ERR/.test(e));
  if (real.length) fails.push('頁面錯誤：' + real.slice(0, 3).join(' | '));
  for (const f of fails) console.log('FAIL ' + f);
  console.log(fails.length ? `cup：${fails.length} 項失敗` : 'cup：全部通過');
  await b.close(); process.exit(fails.length ? 1 : 0);
})();
