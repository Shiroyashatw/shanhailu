// V2-0E 西山的兩場大賽：白虎盃（鎮西跑馬場、春 20 日白虎校閱那天午後、賽馬競速賽、自己的馬下場、泥地）與鬥雞大會（鎮西雞場、秋 5 日、鬥雞淘汰賽、自己的雞、
// 一輪打完照剩下的力氣打、兩輪之間餵一口歇一歇、雞王「常勝」）。每一場用底的測試鉤（cupGo、cupMine、CUP_WIN、CUP_ORDER、CUP_OFF）走過冠軍、落敗、棄權、停辦。
// 後半照玩家的方式真的按鍵點滑鼠各走一屆（看榜、報名、到時候撞棚子跑馬按住空白鍵、撞竹圈鬥雞、找雞販餵雞），截圖到 LOGDIR/v2cupx（或 /tmp/v2cupx）。
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const url = 'file://' + path.resolve(__dirname, '../index.html');
const SHOT = (process.env.LOGDIR || '/tmp') + '/v2cupx'; fs.mkdirSync(SHOT, { recursive: true });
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
  await p.evaluate(() => { closePanel(); S.ents = S.ents.filter(e => e.k !== 'mon'); window.CUP_RUN = 'smart'; });

  // 1. 登記、日曆、說明頁、白虎校閱那天說的話
  await run('登記', () => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); };
    ok(CUP.cxbh && CUP.cxck && CUP.cxbh.fmt === 'race' && CUP.cxck.fmt === 'ko', '兩場沒登記');
    ok(!FEST_EXTRA.some(f => f.id === 'cup_cxbh'), '白虎盃跟白虎校閱同一天，不該另外登記日曆');
    const ck = FEST_EXTRA.find(f => f.id === 'cup_cxck'); ok(ck && ck.at.join() === '2,5' && ck.map === 'zhenxi', '鬥雞大會沒進日曆');
    ok(!FEST_EXTRA.some(f => f.map === 'zhenxi' && f.id !== 'cup_cxck' && f.at && f.at.join() === '2,5'), '秋 5 日鎮西另有節');
    for (const id of ['cxbh', 'cxck']) { const D = CUP[id]; ok(D.foes.length >= 8 && D.foes.every(f => f.n.length <= 5 && f.say && f.say.length <= 30 && DEF[f.id]), id + ' 對手名字超過五字或沒有一句話'); ok(D.crowd.every(c => c[2].length <= 6), id + ' 圍觀的名字太長'); }
    const says = CUP.cxbh.foes.map(f => f.say).concat(CUP.cxck.foes.map(f => f.say), CUP.cxbh.crowd.map(c => c[3]), CUP.cxck.crowd.map(c => c[3])); ok(says.length >= 25 && new Set(says).size === says.length, '同圖有人說同一句');   // 8Y 補了候補，不寫死 25 句
    ok(HOME_FURN.cup_cxbh && HOME_FURN.cup_cxck && HOME_FURN.cup_cxbh.price === 0 && !HOME_SITES.some(s => homeShop(s).some(f => /^cup_cx/.test(f.id))), '獎盃買得到或沒有');
    const pg = helpPages().find(x => x[0] === '大賽'); ok(pg && /白虎盃/.test(pg[1]) && /鬥雞大會/.test(pg[1]), '說明頁沒有兩場');
    ok(/白虎盃/.test(FL_STR.today.baihu) && FL_STR.talk.baihu.some(t => /白虎盃/.test(t)), '白虎校閱那天沒提白虎盃');
    ok(CUP.cxbh.rounds[0] >= 720, '白虎盃跟校閱（8–12 點）撞時刻');
    return { fail };
  });

  // 2. 白虎盃：沒馬不能下場（可以押）、貼榜、比賽日彩旗與人、撞棚子上場、泥地、騎術、冠軍（銅馬、稱號、白虎軍聲望）
  await run('白虎盃冠軍', () => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    S.cup = undefined; gotoMap('zhenxi', 96, 27); P.gold = 400; S.mount = { own: 0 };
    const D = CUP.cxbh; let c = cupGo('cxbh', 'post'); mapTick({});
    ok(OB[K(96, 24)] === O.CUP_BOARD, '跑馬場沒立榜'); ok(S.log.some(l => /【大賽】.*白虎盃/.test(l.t)), '貼榜沒寫訊息');
    out.hint = hintLine(objHint(K(96, 24))); ok(/看大賽榜・白虎盃/.test(out.hint), '榜的提示不對 ' + out.hint);
    ok(/自己的馬/.test(cupSignWhy(D, c)) && !cupBetWhy(D, c), '沒馬也能報名，或不能押');
    out.rule = cupRule(D); ok(/資格：要有自己的馬/.test(out.rule) && /泥地/.test(out.rule) && /先衝/.test(out.rule), '榜上沒寫資格、場地、對手的性子');
    interactObj(96, 24); ok(PANEL && PANEL.cupBoard === 'cxbh' && /要有自己的馬/.test(panelEl.innerHTML), '撞榜沒開榜或沒寫為什麼不能報'); closePanel();
    S.mount = { own: 1, n: '棗兒', map: 'zhenxi', x: P.x, y: P.y, d: 0, ride: 1 };
    ok(cupSign('cxbh') && c.sign, '有馬報不了名');
    c = cupGo('cxbh', 'day'); mapTick({}); ok(!c.E, '清早就排表');
    c = cupGo('cxbh', 0); S.t -= 30; mapTick({});
    ok(c.E && c.E[0] === 'me' && c.E.length === 8, '排表不對');
    ok(OB[K(98, 22)] === O.CUP_FLAG && OB[K(106, 22)] === O.CUP_FLAG, '比賽日沒插彩旗');
    ok(S.ents.filter(e => e.cupC === 'cxbh').length >= 10, '對手和圍觀的人沒到場 ' + S.ents.filter(e => e.cupC === 'cxbh').length);
    const t = cupTurn(D); ok(t && t.r === 0 && t.H.includes(0), '輪不到你');
    out.booth = hintLine(objHint(K(93, 23))); ok(/上場・白虎盃/.test(out.booth), '輪到你撞棚子的提示沒寫上場 ' + out.booth);
    // 沒帶馬不能上場
    const m0 = S.mount; S.mount = { own: 1, n: '棗兒', map: 'guandao', x: 1, y: 1 }; ok(!cupPlay('cxbh') && /馬牽到跑馬場/.test(S.log.slice(-1)[0].t), '馬不在身邊也能上場'); S.mount = m0;
    const q0 = profLv('qima'), xp0 = P.prof.qima ? P.prof.qima.xp || 0 : 0, t0 = S.t; window.CX_MUD = true;
    P.x = 93; P.y = 24; interactObj(93, 23); ok(PANEL && PANEL.cupRun, '撞棚子沒開跑馬'); ok(S.t - t0 === 20, '跑一圈沒走 20 分鐘');
    ok(/泥地/.test(panelEl.innerHTML), '跑的時候沒寫泥地'); closePanel();
    ok(c.O[0] && c.O[0].length === 4, '跑完沒記名次'); ok(profLv('qima') > q0 || (P.prof.qima && (P.prof.qima.xp || 0) > xp0), '跑完騎術沒長');
    ok(/白虎盃・預賽一組：.*你跑第/.test(S.log.slice(-4).map(l => l.t).join()), '跑完沒寫名次');
    // 泥地：怕泥的赤焰在泥地贏得少、愛泥的白額贏得多
    const H = [2, 1, 3, 5].map(i => cxRH(D.foes[i])); let dry = [0, 0], wet = [0, 0];
    for (let k = 0; k < 300; k++) { const a = rcRun(H, false, rcRng(9000 + k)).order[0], w = rcRun(H, true, rcRng(9000 + k)).order[0]; if (a === 0) dry[0]++; if (w === 0) wet[0]++; if (a === 1) dry[1]++; if (w === 1) wet[1]++; }
    out.mud = { 赤焰: [dry[0], wet[0]], 白額: [dry[1], wet[1]] }; ok(wet[0] < dry[0] && wet[1] > dry[1], '泥地沒差 ' + JSON.stringify(out.mud));
    // 冠軍：重來這一屆，預賽塞你第一、決賽塞你第一
    window.CX_MUD = undefined; c.O.length = 0; cupMine('cxbh', [0].concat(cupTurn(D).H.filter(e => e)));
    ok(/進決賽/.test(S.log.slice(-2).map(l => l.t).join()), '預賽前二沒說進決賽');
    window.CUP_ORDER = [[4, 5, 6, 7]]; cupGo('cxbh', 1); mapTick({}); window.CUP_ORDER = null;
    cupGo('cxbh', 2); mapTick({}); const t2 = cupTurn(D); ok(t2 && t2.r === 2 && t2.H.includes(0), '前二沒進決賽');
    const rep0 = repOf('warlord'); cupMine('cxbh', [0].concat(t2.H.filter(e => e)));
    ok(c.done && c.place === 1 && countItem('cup_t_cxbh') === 1, '決賽跑第一沒拿冠軍或銅馬');
    ok(cupTitleOf(D) === '白虎盃魁首' && repOf('warlord') > rep0, '沒有稱號或白虎軍聲望');
    const e = S.ents.find(x => x.k === 'npc' && !x.dead && !x.cupC); ok(/^白虎盃魁首，/.test(greetLine(e)), '鎮西的人沒叫白虎盃魁首：' + greetLine(e));
    S.t += 1440; mapTick({}); ok(!cupS().cur.cxbh && OB[K(96, 24)] !== O.CUP_BOARD, '隔天沒收榜');
    return { fail, out };
  });
  await shot('bh_champ');

  // 3. 白虎盃：落敗（預賽第三沒進決賽）、棄權（人不在）、停辦（退報名費）、沒馬押冠軍
  await run('白虎盃落敗棄權停辦', () => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const D = CUP.cxbh; let c = cupGo('cxbh', 'post'); cupSign('cxbh'); cupGo('cxbh', 0); mapTick({});
    const H = cupTurn(D).H; cupMine('cxbh', H.filter(e => e).slice(0, 2).concat([0], H.filter(e => e).slice(2)));
    ok(/沒進決賽/.test(S.log.slice(-2).map(l => l.t).join()), '第三名沒說沒進決賽');
    cupGo('cxbh', 2); S.t += 61; mapTick({}); ok(c.done && c.place === 5, '預賽第三的名次不是 5：' + c.place);
    cupBoard('cxbh'); ok(/今年冠軍/.test(panelEl.innerHTML), '榜上沒寫今年冠軍'); closePanel();
    S.t += 1440; mapTick({});
    // 棄權
    c = cupGo('cxbh', 'post'); cupSign('cxbh'); const g0 = P.gold; gotoMap('guandao', 30, 30); cupGo('cxbh', 2); S.t += 1440; mapTick({});
    ok(cupS().hist.slice(-1)[0].id === 'cxbh' && cupS().hist.slice(-1)[0].place === 0 && P.gold === g0, '人不在沒算棄權');
    // 停辦
    gotoMap('zhenxi', 96, 27); c = cupGo('cxbh', 'post'); cupSign('cxbh'); const g1 = P.gold; window.CUP_OFF = true; cupGo('cxbh', 'day'); mapTick({}); window.CUP_OFF = false;
    ok(c.off && P.gold === g1 + D.fee, '停辦沒退報名費'); ok(/停辦/.test(hintLine(objHint(K(96, 24)))), '停辦了榜上沒寫'); S.t += 1440; mapTick({});
    // 沒馬：押冠軍
    S.mount = { own: 0 }; c = cupGo('cxbh', 'post'); mapTick({}); const g2 = P.gold;
    window.CUP_WIN = null; ok(cupBet('cxbh', c.F[0], 10) && P.gold === g2 - 10, '沒馬不能押冠軍');
    window.CUP_ORDER = [[0, 1, 2, 3], [4, 5, 6, 7], [0, 4, 1, 5]];
    cupGo('cxbh', 2); S.t += 61; mapTick({}); window.CUP_ORDER = null;
    ok(c.done && c.E.length === 8 && !c.E.includes('me') && c.bet && c.bet.ret !== undefined, '只押不下場那一屆沒跑完 ' + JSON.stringify(c.O));
    S.t += 1440; mapTick({});
    return { fail, out };
  });

  // 4. 鬥雞大會：沒養雞不能下場；自己的雞三輪奪冠（照剩下的力氣打、兩輪之間餵一口歇一歇）、雞王、常勝、平常下場彩金少給
  await run('鬥雞冠軍', () => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    gotoMap('zhenxi', 74, 52); P.gold = 400; const D = CUP.cxck; S.boxi = S.boxi || {}; delete xsS('ck').mine; takeItems('xs_cock', countItem('xs_cock'));
    let c = cupGo('cxck', 'post'); mapTick({});
    ok(OB[K(74, 54)] === O.CUP_BOARD, '雞場沒立榜'); ok(/自己養的鬥雞/.test(cupSignWhy(D, c)), '沒養雞也能報名');
    ok(/一輪打完雞會累/.test(cupRule(D)), '榜上沒寫雞會累');
    ckBuy(); Object.assign(ckMine(), { pw: 10, gt: 9 }); const nm = ckMine().n;
    ok(cupSign('cxck'), '養了雞報不了名');
    c = cupGo('cxck', 0); S.t -= 20; mapTick({});
    ok(OB[K(68, 54)] === O.CUP_FLAG && OB[K(78, 54)] === O.CUP_FLAG && S.ents.filter(e => e.cupC === 'cxck').length >= 10, '比賽日沒彩旗或人');
    ok(c.E[0] === 'me' && cupTurn(D) && cupTurn(D).r === 0, '輪不到你');
    out.hint = hintLine(objHint(K(72, 53))); ok(/上場・鬥雞大會/.test(out.hint), '撞竹圈的提示沒寫上場 ' + out.hint);
    // 還沒鬥：雞販沒有大賽的餵
    const ck = S.ents.find(e => e.def === 'zx_ckman'); ok(ck && !talkOpts(ck).some(o => o.act === 'cx_feed'), '還沒上場就能餵大賽的雞');
    P.x = 72; P.y = 52; interactObj(72, 53); ok(PANEL && PANEL.cupDuel && /對屠戶胡大|對/.test(panelEl.innerHTML), '撞竹圈沒開鬥雞');
    window.BOXI_FIX = ['r']; PANEL.on.go(); closePanel();
    ok(c.W[0][0] === 0 && c.cxn === 1 && c.cxh > 0 && c.cxh < 1, '贏了沒記或力氣沒少 ' + c.cxh);
    ok(/還剩 \d+ 成力氣/.test(S.log.slice(-3).map(l => l.t).join()) && /晉級/.test(S.log.slice(-4).map(l => l.t).join()), '贏了沒寫剩多少力氣、晉級');
    out.h1 = c.cxh;
    // 兩輪之間：餵一口、歇一歇，各一次
    const O1 = talkOpts(ck), fi = O1.findIndex(o => o.act === 'cx_feed'), ti = O1.findIndex(o => o.act === 'trade');
    ok(fi >= 0 && O1.some(o => o.act === 'cx_rest'), '雞販沒有餵一口、歇一歇'); ok(ti < 0 || fi > ti, '大賽的餵排在買賣前面');
    const h = c.cxh; cxCkFeed(); ok(c.cxh > h, '餵了沒回力氣'); const h2 = c.cxh; cxCkFeed(); ok(c.cxh === h2, '一輪能餵兩次');
    const t0 = S.t; cxCkRest(); ok(S.t - t0 === 30 && c.cxh >= h2, '歇一歇沒走半小時');
    // 四強：起手的血照剩下的
    cupGo('cxck', 1); mapTick({}); P.x = 72; P.y = 52; interactObj(72, 53); ok(PANEL && PANEL.cupDuel && CXK.h0[0] === Math.max(1, Math.round(ckHp(ckMine()) * c.cxh)), '下一輪沒照剩下的力氣打');
    window.BOXI_FIX = ['r']; PANEL.on.go(); closePanel();
    cupGo('cxck', 2); mapTick({}); P.x = 72; P.y = 52; interactObj(72, 53); window.BOXI_FIX = ['r']; PANEL.on.go(); closePanel();
    ok(c.done && c.place === 1, '三場全贏不是冠軍 ' + c.place);
    ok(countItem('cup_t_cxck') === 1 && cupTitleOf(D) === '雞王', '沒有金雞籠或雞王');
    ok(ckMine().n === '常勝' + nm && ckMine().cx, '雞名字前面沒多常勝');
    ok(/常勝/.test(ITEMS.xs_cock.desc), '背包裡的雞沒叫常勝');
    const e = S.ents.find(x => x.k === 'npc' && !x.dead && !x.cupC); ok(/^雞王，/.test(greetLine(e)), '鎮西的人沒叫雞王');
    // 平常下場：常勝雞贏了只給 20 兩
    S.t += 1440 * 3; ckMine().hurt = 0; window.BOXI_FIX = ['r']; const r = BX.G.ckown.play({ s: BX.S.zx_cock, st: bxSt('zx_cock'), pick: 'r', bet: XS.ckFee });
    ok(r.ret === CX_CK.win && /常勝雞/.test(r.txt), '常勝雞平常下場彩金沒少 ' + r.ret);
    mapTick({}); ok(!cupS().cur.cxck, '沒收榜');
    return { fail, out };
  });
  await shot('ck_champ');

  // 5. 鬥雞大會：落敗（雞養傷、不能再餵）、棄權、停辦、押冠軍
  await run('鬥雞落敗棄權停辦', () => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const D = CUP.cxck; ckMine().hurt = 0; let c = cupGo('cxck', 'post'); ok(cupSign('cxck'), '第二年報不了名');
    cupGo('cxck', 0); mapTick({}); P.x = 72; P.y = 52; interactObj(72, 53); window.BOXI_FIX = ['b']; PANEL.on.go(); closePanel();
    ok(c.cxh === 0 && ckMine().hurt > day() && ckMine().l >= 1, '輸了沒養傷');
    ok(!cxCkBreak() && !cupTurn(D) && /輸給了/.test(S.log.slice(-4).map(l => l.t).join()), '輸了還能上場或沒寫');
    cupGo('cxck', 2); S.t += 61; mapTick({}); ok(c.done && c.place === 5, '八強輸了名次不是 5：' + c.place); S.t += 1440; mapTick({});
    // 養傷：上不了場
    c = cupGo('cxck', 'post'); cupSign('cxck'); cupGo('cxck', 0); mapTick({}); ckMine().hurt = day() + 2; ok(!cupPlay('cxck') && /養傷/.test(S.log.slice(-1)[0].t), '養傷的雞也能上場');
    ckMine().hurt = 0;
    // 棄權：雞在身上、人不在
    gotoMap('guandao', 30, 30); cupGo('cxck', 2); S.t += 1440; mapTick({});
    ok(cupS().hist.slice(-1)[0].id === 'cxck' && cupS().hist.slice(-1)[0].place === 0, '人不在沒算棄權');
    // 停辦
    gotoMap('zhenxi', 74, 52); c = cupGo('cxck', 'post'); cupSign('cxck'); const g1 = P.gold; window.CUP_OFF = true; cupGo('cxck', 'day'); mapTick({}); window.CUP_OFF = false;
    ok(c.off && P.gold === g1 + D.fee && !cupTurn(D), '停辦沒退報名費'); S.t += 1440; mapTick({});
    // 押冠軍（沒報名）：照 CUP_WIN 指定冠軍
    c = cupGo('cxck', 'post'); mapTick({}); const fav = c.F[3]; ok(cupBet('cxck', fav, 5), '押不了冠軍');
    window.CUP_WIN = (a, b) => (!c.E ? -1 : c.E[a] === fav ? a : c.E[b] === fav ? b : a);
    cupGo('cxck', 2); S.t += 61; const g2 = P.gold; mapTick({}); window.CUP_WIN = null;
    ok(c.done && c.E[c.champ] === fav && P.gold === bxR2(g2 + 5 * c.bet.o), '押中了沒照賠率付');
    S.t += 1440; mapTick({});
    // 存讀檔：大賽裡雞的力氣接得回來
    c = cupGo('cxck', 'post'); cupSign('cxck'); cupGo('cxck', 0); mapTick({}); P.x = 72; P.y = 52; interactObj(72, 53); window.BOXI_FIX = ['r']; PANEL.on.go(); closePanel();
    const h = c.cxh; save(); loadState(localStorage.getItem(SAVE_KEY)); ok(S.cup.cur.cxck && S.cup.cur.cxck.cxh === h, '讀檔後雞的力氣不見了');
    S.t += 1440 * 2; mapTick({});
    const pg = helpPages().find(x => x[0] === '大賽'); out.help = pg[1].match(/鬥雞大會[^<]*/); ok(/你最好第 1 名/.test(pg[1]), '說明頁沒寫最好的名次');
    return { fail, out };
  });

  // 6. 真的按鍵、點滑鼠
  const walk = async (x, y) => { for (let i = 0; i < 60; i++) { const s = await p.evaluate(([x, y]) => { if (P.x === x && P.y === y) return 'done'; if (PANEL || HEAD) return 'panel'; const dx = Math.sign(x - P.x), dy = dx ? 0 : Math.sign(y - P.y); return { '1,0': 'ArrowRight', '-1,0': 'ArrowLeft', '0,1': 'ArrowDown', '0,-1': 'ArrowUp' }[dx + ',' + dy]; }, [x, y]); if (s === 'done' || s === 'panel') return s; await p.keyboard.press(s); await p.waitForTimeout(140); } return 'stuck'; };
  const title = () => p.evaluate(() => (PANEL ? panelEl.querySelector('h2').textContent : ''));
  const bump = async (key) => { await p.keyboard.press(key); await p.waitForTimeout(300); let t = await title(); if (!t) { await p.keyboard.press(key); await p.waitForTimeout(400); t = await title(); } return t; };
  // 白虎盃：貼榜那天走到榜前撞、點報名
  await p.evaluate(() => { closePanel(); headClose(); window.ACT_FAST = false; window.CAS_ANIM = true; window.CUP_RUN = undefined; window.CX_MUD = undefined; S.cup.cur = {}; gotoMap('zhenxi', 97, 26); P.gold = 200;
    S.mount = { own: 1, n: '棗兒', map: 'zhenxi', x: P.x, y: P.y, d: 0, ride: 1 }; cupGo('cxbh', 'post'); S.ents = S.ents.filter(e => e.k !== 'mon'); mapTick({}); UI.refresh(); });
  await shot('w1_bh_board_on_map');
  let w = await walk(96, 25); let t = await bump('ArrowUp');
  if (!/白虎盃・大賽榜/.test(t)) fails.push(`實走：撞榜沒開白虎盃的榜（走到 ${w}，面板：${t}）`);
  await shot('w2_bh_board');
  await p.locator('#panel .opt', { hasText: '報名' }).first().click(); await p.waitForTimeout(300);
  if (!await p.evaluate(() => S.cup.cur.cxbh && S.cup.cur.cxbh.sign)) fails.push('實走：點報名沒報上');
  await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  // 比賽日 12:40：彩旗、人；走到棚子撞，按住空白鍵催馬（後半段才催）
  await p.evaluate(() => { cupGo('cxbh', 0); S.t -= 20; P.x = 97; P.y = 26; mapTick({}); UI.refresh(); });
  await p.waitForTimeout(400); await shot('w3_bh_raceday');
  await walk(93, 26); w = await walk(93, 24); t = await bump('ArrowUp');
  if (!/白虎盃・預賽一組/.test(t)) fails.push(`實走：撞棚子沒開白虎盃（走到 ${w}，面板：${t}）`);
  for (let i = 0; i < 200; i++) {
    const s = await p.evaluate(() => ({ fin: CUPR.fin, pos: CUPR.st && CUPR.mi >= 0 ? CUPR.st.pos[CUPR.mi] : 0 }));
    if (s.fin) break;
    if (s.pos > 65) await p.keyboard.down('Space'); else await p.keyboard.up('Space');
    if (i === 20) await shot('w4_bh_running');
    await p.waitForTimeout(120);
  }
  await p.keyboard.up('Space'); await p.waitForTimeout(900); await shot('w5_bh_heat_done');
  const bh = await p.evaluate(() => [S.cup.cur.cxbh.O[0], S.log.slice(-3).map(l => l.t)]); console.log('實走白虎盃', JSON.stringify(bh));
  if (!bh[0]) fails.push('實走：跑完預賽沒記名次');
  await p.keyboard.press('Enter'); await p.waitForTimeout(200);
  await p.evaluate(() => { closePanel(); cupGo('cxbh', 2); S.t += 70; mapTick({}); interactObj(96, 24); });
  await shot('w6_bh_board_end'); await p.evaluate(() => { closePanel(); S.t += 1440; mapTick({}); });

  // 鬥雞大會：貼榜那天撞榜報名；比賽日撞竹圈、按 Enter 放雞；贏了找雞販點「大賽・餵一口」
  await p.evaluate(() => { closePanel(); S.cup.cur = {}; gotoMap('zhenxi', 70, 52); P.gold = 200; if (!ckHas()) ckBuy(); Object.assign(ckMine(), { pw: 10, gt: 9, hurt: 0 }); cupGo('cxck', 'post'); mapTick({}); UI.refresh(); });
  w = await walk(74, 53); t = await bump('ArrowDown');
  if (!/鬥雞大會・大賽榜/.test(t)) fails.push(`實走：撞榜沒開鬥雞大會的榜（走到 ${w}，面板：${t}）`);
  await shot('w7_ck_board');
  await p.locator('#panel .opt', { hasText: '報名' }).first().click(); await p.waitForTimeout(300);
  if (!await p.evaluate(() => S.cup.cur.cxck && S.cup.cur.cxck.sign)) fails.push('實走：鬥雞點報名沒報上');
  await p.keyboard.press('Escape');
  await p.evaluate(() => { cupGo('cxck', 0); S.t -= 20; P.x = 74; P.y = 52; mapTick({}); UI.refresh(); window.BOXI_FIX = ['r']; });
  await p.waitForTimeout(300); await shot('w8_ck_day');
  w = await walk(72, 52); t = await bump('ArrowDown');
  if (!/鬥雞大會・八強/.test(t)) fails.push(`實走：撞竹圈沒開鬥雞（走到 ${w}，面板：${t}）`);
  await shot('w9_ck_duel'); await p.keyboard.press('Enter'); await p.waitForTimeout(2500); await shot('w10_ck_fight');
  for (let i = 0; i < 60 && !await p.evaluate(() => CXK.done); i++) await p.waitForTimeout(200);
  await shot('w11_ck_fight_end'); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
  // 找雞販：往西走到他旁邊撞
  // 買雞的人剛好站在路上會先撞到他：雞販以外、近旁的鎮民先請遠一點
  await p.evaluate(() => { const c = S.ents.find(e => e.def === 'zx_ckman'); for (const e of S.ents) if (e !== c && e.k === 'npc' && (mdist(e, c) < 4 || mdist(e, P) < 4)) placeNear(e, c.x, c.y + 9); });
  w = await walk(70, 53); for (let i = 0; i < 4 && !await p.evaluate(() => !!HEAD); i++) { await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(400); }   // 雞販會挪步：沒撞到就再撞
  // 雞販事情多，圈子只放八顆，其餘收在「其他」裡（fix51_ui.js wb51Split）
  if (await p.evaluate(() => !!HEAD && !headActive().some(o => o.act === 'cx_feed') && headActive().some(o => o.act === 'wb51_more'))) { await p.click('#onmap [data-act="wb51_more"]'); await p.waitForTimeout(350); }
  const head = await p.evaluate(() => (HEAD ? document.body.innerText.match(/大賽・餵一口[^\n]*/) : null));
  if (!head) fails.push('實走：撞雞販沒有「大賽・餵一口」（走到 ' + w + '）' + JSON.stringify(await p.evaluate(() => { const e = S.ents.find(e => e.def === 'zx_ckman'); return [!!HEAD, HEAD && HEAD.e.def, e && [e.x, e.y], [P.x, P.y], !!cxCkBreak(), PANEL && PANEL.title]; })));
  await shot('w12_ck_feed_menu');
  const h0 = await p.evaluate(() => S.cup.cur.cxck.cxh);
  const opt = p.locator('button.hb[data-act="cx_feed"]').first(); if (await opt.count()) { await opt.click(); await p.waitForTimeout(300); }
  const h1 = await p.evaluate(() => S.cup.cur.cxck.cxh); if (!(h1 > h0)) fails.push('實走：點餵一口力氣沒回');
  await shot('w13_ck_fed');

  const real = errs.filter(e => !/favicon|net::ERR/.test(e));
  if (real.length) fails.push('頁面錯誤：' + real.slice(0, 3).join(' | '));
  for (const f of fails) console.log('FAIL ' + f);
  console.log(fails.length ? `cup_xishan：${fails.length} 項失敗` : 'cup_xishan：全部通過');
  await b.close(); process.exit(fails.length ? 1 : 0);
})();
