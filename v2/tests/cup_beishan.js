// V2-0H 北山與崑崙的大賽：大閱角抵（淘汰賽：撞酒罈架上場、路數、疲累、門衛放行、奪冠：金腰帶、大閱角抵魁蓋過角抵手、玄武聲望；落敗）、
// 長夜火擲石（交東西報名、大雪順延、再大雪停辦退東西、和局再擲、獎是東西、擲石手；棄權）、賽鴉（只押：押中賠付加一根尾羽；鴉樁那邊同一天不收注；
// 馴鴉報名下場：撞名次板飛一組、預賽前二進決賽）。後半照玩家的方式真的按鍵點滑鼠走三場，截圖到 LOGDIR/v2cupbei（或 /tmp/v2cupbei）。
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const url = 'file://' + path.resolve(__dirname, '../index.html');
const SHOT = (process.env.LOGDIR || '/tmp') + '/v2cupbei'; fs.mkdirSync(SHOT, { recursive: true });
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

  // 1. 登記、日曆、說明頁、地圖上不擋路（各區隨機的大事件會讓大賽停辦：測試裡只留 CUP_OFF 與各場自己的 off()，地區事件停辦在 cup.js 測過）
  await run('登記', () => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); };
    cupBusy = (D) => (window.CUP_OFF ? '出了大事' : D.off ? D.off() || '' : '');
    ok(['cb_jd', 'cb_cu', 'cb_cy'].every(id => CUP[id]), '三場沒登記');
    ok(!FEST_EXTRA.some(f => /^cup_cb/.test(f.id)), '跟節同一天的大賽不該另外登記日曆');
    ok(CUP.cb_jd.fest === 'bsx_dayue' && CUP.cb_cu.fest === 'bsx_lnl' && CUP.cb_cy.fest === 'klx_fangya', '沒接在當地的節上');
    for (const id of ['cb_jd', 'cb_cu', 'cb_cy']) { const D = CUP[id]; ok(D.foes.length >= 8 && D.foes.every(f => f.n.length <= 5 && f.say && f.say.length <= 30 && DEF[f.id]), id + ' 對手不對'); ok(D.crowd.every(c => c[2].length <= 5 && c[3].length <= 30), id + ' 圍觀的名字或話太長'); }
    for (const f of ['cup_cbjd', 'cup_cbcu', 'cup_cbcy']) ok(HOME_FURN[f] && HOME_FURN[f].price === 0 && OBJSPR[HOME_FURN[f].o] && OBJSPR[HOME_FURN[f].o].v[0][0], f + ' 獎盃不是買不到的家具或沒畫');
    const pg = helpPages().find(x => x[0] === '大賽'); ok(pg && /大閱角抵/.test(pg[1]) && /寒淵冰道・冰上擲石淘汰賽・報名交一份東西/.test(pg[1]) && /大賽鴉/.test(pg[1]), '說明頁沒有三場或擲石寫成報名 0 兩');
    const sw = helpPages().find(x => x[0] === '三危'); ok(!sw || !/放鴉日加倍/.test(sw[1]), '三危說明頁還寫放鴉日加倍');
    ok(/大閱角抵/.test(UD_DO.bsx_dayue) && /擲石/.test(UD_DO.bsx_lnl) && /石屋坪的大賽鴉/.test(UD_DO.klx_fangya), '節的說明沒提大賽');
    // 擺的格子：空、走得到
    const chk = (m, D) => { gotoMap(m, D.board[0], D.board[1] + 1); for (const [x, y] of [D.board, ...D.flags, ...D.wait, ...D.crowd]) ok(!OB[K(x, y)] && passable(x, y), `${D.id} ${x},${y} 不是空地`); };
    chk('zhenbei', CUP.cb_jd); chk('hanyuan', CUP.cb_cu); chk('sanwei', CUP.cb_cy);
    return { fail };
  });

  // 2. 大閱角抵：貼榜、報名、門衛放行、撞酒罈架上場（路數、疲累）、奪冠
  await run('大閱角抵', () => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    S.cup = undefined; gotoMap('zhenbei', 39, 33); P.gold = 300; P.fat = 0; S.boxi = S.boxi || {}; beiS().jd.title = 1;
    const D = CUP.cb_jd; let c = cupGo('cb_jd', 'post'); mapTick({});
    ok(OB[K(39, 31)] === O.CUP_BOARD, '內城門口沒立榜'); ok(S.log.some(l => /【大賽】.*大閱角抵/.test(l.t)), '貼榜沒寫訊息'); ok(S.npc.heard.some(h => /大閱角抵/.test(h.text)), '貼榜沒傳聞');
    out.hint = hintLine(objHint(K(39, 31))); ok(/看大賽榜・大閱角抵/.test(out.hint), '榜的提示列不對 ' + out.hint);
    ok(cupSign('cb_jd') && c.sign, '報不了名');
    // 平常（不是大賽那天）門衛照 9G 的規矩
    S.t = Math.floor(S.t / 1440) * 1440 + 600; ok(zbBlockWhy(...ZB_INNER[0]) || countItem('zb_yaopai'), '平常上午門衛就放行');
    c = cupGo('cb_jd', 'day'); S.t += 120; mapTick({});
    const g = ZB_INNER[0]; P.x = g[0]; P.y = g[1] + 1; ok(!zbBlockWhy(g[0], g[1]), '大賽那天門衛不放行'); ok(S.log.slice(-3).some(l => /大閱角抵.*整天放行/.test(l.t)), '門衛放行沒說一句');
    ok(OB[K(47, 22)] === O.CUP_FLAG && OB[K(50, 22)] === O.CUP_FLAG, '大賽那天校場沒插彩旗');
    ok(S.ents.filter(e => e.cupC === 'cb_jd' && /^cup_cb_jd_c/.test(e.def)).length === 3, '圍觀的人沒來');
    ok(S.ents.filter(e => e.cupC === 'cb_jd' && !/_c\d/.test(e.def)).length >= 6, '對手沒在等候的格子');
    ok(/大賽|角抵/.test(hintLine(objHint(K(50, 28)))) && !/下場角抵/.test(hintLine(objHint(K(50, 28)))), '大賽那天酒罈架還是平常的角抵 ' + hintLine(objHint(K(50, 28))));
    // 八強：撞酒罈架上場（塞贏）
    c = cupGo('cb_jd', 0); P.x = 49; P.y = 28; S.ents = S.ents.filter(e => !(e.x === 49 && e.y === 28)); mapTick({});
    const t = cupTurn(D); ok(t && t.r === 0, '八強輪不到你'); out.foe = t && D.foes[t.foe].n;
    ok(/上場・大閱角抵/.test(hintLine(objHint(K(50, 28)))), '輪到你時酒罈架的提示沒寫上場');
    const f0 = P.fat; window.BOXI_FIX = ['win']; interactObj(50, 28);
    ok(PANEL && PANEL.cupDuel && /大閱角抵・八強：對/.test(panelEl.textContent), '撞酒罈架沒開角抵');
    ok(BJDA.done && c.W[0][0] === 0 && P.fat > f0, '贏了沒記或沒累');
    ok(/摔倒了/.test(S.log.slice(-4).map(l => l.t).join()), '贏了沒寫訊息'); closePanel();
    // 路數：愛推的人出手前多停在推那一格
    const F = D.foes.find(f => f.jd.pk === 'push'), rng = rcRng(7); let push = 0, n = 0;
    for (let k = 0; k < 40; k++) { const st = jdNew(0, rng, false); st.o = { n: F.n, look: F.look, say: '', spd: F.jd.spd, wait: F.jd.wait, tell: F.jd.tell, pk: 'push' }; for (let i = 0; i < 400 && !st.over; i++) { const had = st.tell > 0; jdStep(st, rng, null); if (!had && st.tell > 0) { n++; if (st.tz === 'push') push++; } } }
    out.push = [push, n]; ok(n > 20 && push / n > 0.55, '愛推的路數沒作用 ' + push + '/' + n);
    ok(JD_OPP.length === 3 && JD_OPP[0].id === 'zb_jd1', '換對手後 JD_OPP 沒還原');
    // 四強、決賽
    for (const r of [1, 2]) { cupGo('cb_jd', r); mapTick({}); ok(cupTurn(D), `第 ${r} 輪輪不到你`); cupMine('cb_jd', true); }
    ok(c.done && c.place === 1, '三場全贏不是冠軍');
    ok(countItem('cup_t_cbjd') === 1, '沒拿到金腰帶'); ok(cupTitleOf(D) === '大閱角抵魁', '沒有稱號');
    const e = S.ents.find(x => x.k === 'npc' && !x.dead && !x.cupC); ok(/^大閱角抵魁，/.test(greetLine(e)), '有角抵手也有大閱角抵魁時沒叫大的：' + greetLine(e));
    out.rep = repOf('xuanwu');
    S.t += 1440; mapTick({}); ok(!cupS().cur.cb_jd && OB[K(39, 31)] !== O.CUP_BOARD, '隔天沒收榜');
    return { fail, out };
  });

  // 3. 大閱角抵：落敗（下一屆八強就輸）
  await run('角抵落敗', () => {
    closePanel(); const fail = [], ok = (c, m) => { if (!c) fail.push(m); };
    const D = CUP.cb_jd; let c = cupGo('cb_jd', 'post'); cupSign('cb_jd'); c = cupGo('cb_jd', 0); gotoMap('zhenbei', 49, 28); mapTick({});
    window.BOXI_FIX = ['lose']; interactObj(50, 28); ok(PANEL && PANEL.cupDuel && BJDA.done && /摔倒你/.test(BJDA.msg), '輸了沒寫'); closePanel();
    ok(/你已經出局/.test(cupNext(D, c)), '輸了榜上沒寫出局');
    cupGo('cb_jd', 2); S.t += 70; mapTick({}); ok(c.done && c.place === 5, '八強輸了名次不是 5：' + c.place);
    S.t += 1440; mapTick({}); ok(cupS().hist.slice(-1)[0].place === 5, 'hist 沒記第 5');
    return { fail };
  });

  // 4. 長夜火擲石：交東西報名、大雪順延、和局再擲、奪冠拿東西；再一屆連兩天大雪停辦退東西；再一屆棄權
  await run('長夜火擲石', () => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const D = CUP.cb_cu; gotoMap('hanyuan', 19, 43); S.ents = S.ents.filter(e => e.k !== 'mon'); P.gold = 300; P.fat = 0;
    for (const [id] of CU_STAKE) takeItems(id, countItem(id));
    let c = cupGo('cb_cu', 'post'); mapTick({}); ok(OB[K(19, 41)] === O.CUP_BOARD, '冰道沒立榜');
    ok(S.log.some(l => /長夜火擲石.*報名交一份東西/.test(l.t)), '貼榜的訊息沒寫交東西');
    ok(!cupSign('cb_cu') && /不收銀兩/.test(S.log.slice(-1)[0].t), '沒東西也報得了名');
    cupBoard('cb_cu'); out.board = panelEl.textContent.match(/報名[^離]{0,20}/)[0]; ok(!/0 兩/.test(panelEl.textContent) && /交一份東西/.test(panelEl.textContent), '榜上寫成 0 兩：' + out.board); closePanel();
    addItem('hyn_fat', 1); const g0 = P.gold; ok(cupSign('cb_cu') && countItem('hyn_fat') === 0 && P.gold === g0 && c.stake[0] === 'hyn_fat', '報名沒收鯨脂或收了銀兩');
    // 大雪：順延到冬 16 日
    const d15 = Math.floor(S.t / 1440) + cupUntil(D); window.CB_BLIZ = [d15];
    c = cupGo('cb_cu', 'day'); mapTick({}); ok(c.pp === 1 && D.at[1] === 16 && cupUntil(D) === 1 && !c.E, '大雪沒順延');
    ok(S.log.slice(-4).some(l => /順延到明天/.test(l.t)), '順延沒說');
    ok(OB[K(22, 46)] !== O.CUP_FLAG, '順延那天還插旗');
    c = cupGo('cb_cu', 'day'); ok(Math.floor(S.t / 1440) === d15 + 1, '順延後的比賽日不對'); mapTick({}); ok(!c.off, '隔天沒大雪也停辦 ' + c.off);
    c = cupGo('cb_cu', 0); P.x = 21; P.y = 43; mapTick({}); ok(OB[K(22, 46)] === O.CUP_FLAG, '比賽日沒插彩旗');
    const t = cupTurn(D); ok(t && t.r === 0, '八強輪不到你');
    // 撞擲石架上場；和局再擲一局
    window.BOXI_FIX = []; window.CAS_ANIM = true; interactObj(20, 43); window.CAS_ANIM = false;
    ok(PANEL && PANEL.cupDuel && /長夜火擲石・八強：對/.test(panelEl.textContent), '撞擲石架沒開擲石');
    cuEnd('tie'); ok(BCUA.cup && !BCUA.done && CBC.n === 2 && BCUA.st.stones.length === 0, '和局沒再擲一局');
    renderPanel(); ok(/第 2 局/.test(panelEl.textContent), '第二局沒寫');
    cuEnd('me'); ok(BCUA.done && c.W[0][0] === 0, '贏了沒記'); closePanel();
    // 對手越強手越穩：弱的十局贏得比強的多（你都用 smart）
    let wk = 0, sg = 0; for (let k = 0; k < 60; k++) { const r1 = rcRng(900 + k), r2 = rcRng(900 + k); const sim = (f, r) => { const st = { stones: [], t: 0 }; for (let i = 0; i < 6; i++) { const me = i % 2, [pp, ay] = me ? CU_AUTO.smart(st, r) : cuPlan(st, 0, r, ...cbCuHim(f)); cuThrow(st, pp, ay, me, r); let m = 0; while (st.moving && m++ < 2000) cuStep(st); } return cuWho(st); };
      if (sim({ s: 2 }, r1) === 'me') wk++; if (sim({ s: 8 }, r2) === 'me') sg++; }
    out.vs = [wk, sg]; ok(wk > sg + 5, '對手強弱沒差 ' + wk + '/' + sg);
    for (const r of [1, 2]) { cupGo('cb_cu', r); mapTick({}); ok(cupTurn(D), `第 ${r} 輪輪不到你`); cupMine('cb_cu', true); }
    ok(c.done && c.place === 1 && countItem('cup_t_cbcu') === 1 && cupTitleOf(D) === '擲石手', '奪冠沒獎盃或稱號');
    ok(countItem('hyn_fat') >= 3 && countItem('hyn_urchin') >= 3, '冠軍沒拿到東西');
    out.gold = P.gold - g0; ok(P.gold === g0, '擲石給了銀兩');
    S.t += 1440; mapTick({}); window.CB_BLIZ = null;
    // 連兩天大雪：停辦、退東西
    takeItems('hyn_urchin', countItem('hyn_urchin')); c = cupGo('cb_cu', 'post'); addItem('hyn_urchin', 2); cupSign('cb_cu'); ok(countItem('hyn_urchin') === 0, '報名沒收凍海膽');
    const d2 = Math.floor(S.t / 1440) + cupUntil(D); window.CB_BLIZ = [d2, d2 + 1];
    cupGo('cb_cu', 'day'); mapTick({}); c = cupGo('cb_cu', 'day'); mapTick({});
    ok(c.off && /連著兩天大雪/.test(c.off) && countItem('hyn_urchin') === 2 && !c.sign, '連兩天大雪沒停辦或沒退東西 ' + c.off);
    ok(/停辦/.test(hintLine(objHint(K(19, 41)))), '停辦了榜上沒寫');
    S.t += 1440; mapTick({}); window.CB_BLIZ = [];
    // 棄權：報了名人不在
    c = cupGo('cb_cu', 'post'); cupSign('cb_cu'); gotoMap('zhenbei', 39, 33); cupGo('cb_cu', 2); S.t += 1440; mapTick({});
    ok(!cupS().cur.cb_cu && cupS().hist.slice(-1)[0].place === 0, '人不在沒算棄權 ' + JSON.stringify(cupS().hist.slice(-1)));
    return { fail, out };
  });

  // 5. 賽鴉：只押冠軍（押中加一根尾羽）、鴉樁同一天不收注；馴鴉報名下場
  await run('賽鴉', () => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const D = CUP.cb_cy; gotoMap('sanwei', 37, 59); P.gold = 300; takeItems('sw3_raven', countItem('sw3_raven')); takeItems('sw3_feather', countItem('sw3_feather'));
    let c = cupGo('cb_cy', 'post'); mapTick({}); ok(OB[K(37, 58)] === O.CUP_BOARD, '石屋坪沒立榜');
    ok(!cupSign('cb_cy') && /沒有自己的馴鴉/.test(S.log.slice(-1)[0].t), '沒有馴鴉也能下場');
    const fav = c.F[c.F.length - 1], g0 = P.gold; ok(cupBet('cb_cy', fav, 5), '押不了冠軍');
    c = cupGo('cb_cy', 'day'); S.t += 360; mapTick({});
    ok(/大賽榜/.test(hintLine(objHint(K(40, 58)))), '大賽那天名次板還是平常的放鴉賽 ' + hintLine(objHint(K(40, 58))));
    const ln = {}; klxBet.call(ln); ok(/石屋坪/.test(ln.line || ''), '鴉樁那邊大賽那天還收注');
    ok(S.ents.filter(e => e.cupC === 'cb_cy').length >= 7 && OB[K(36, 57)] === O.CUP_FLAG, '比賽日沒彩旗或沒人');
    // 排表後指定名次：押的那隻兩場都第一
    const d = c.F.slice().reverse(), E = [0, 3, 4, 7, 1, 2, 5, 6].map(i => d[i]), e = E.indexOf(fav);
    window.CUP_ORDER = [[0, 1, 2, 3], [4, 5, 6, 7]].map(H => (H.includes(e) ? [e].concat(H.filter(x => x !== e)) : H));
    cupGo('cb_cy', 0); mapTick({}); cupGo('cb_cy', 1); mapTick({});
    const fin = c.O[0].slice(0, 2).concat(c.O[1].slice(0, 2)); window.CUP_ORDER = [[e].concat(fin.filter(x => x !== e))];
    cupGo('cb_cy', 2); mapTick({});
    ok(c.done && c.E[c.champ] === fav, '押的那隻沒奪冠'); ok(P.gold === bxR2(g0 - 5 + 5 * c.bet.o), '押中了沒照賠率付');
    ok(countItem('sw3_feather') === 1, '押中沒送尾羽'); ok(S.log.slice(-6).some(l => /冠軍鴉/.test(l.t)), '沒說冠軍鴉的主人');
    S.t += 1440; mapTick({}); window.CUP_ORDER = [];
    // 馴鴉報名：撞名次板飛一組
    addItem('sw3_raven', 1); klxRS().fed = 3; c = cupGo('cb_cy', 'post'); ok(cupSign('cb_cy') && c.sign, '馴鴉餵過三回報不了名');
    c = cupGo('cb_cy', 0); P.x = 39; P.y = 58; mapTick({}); ok(/上場・大賽鴉/.test(hintLine(objHint(K(40, 58)))), '輪到你時名次板沒寫上場');
    interactObj(40, 58); ok(PANEL && PANEL.cupRun && c.O[0] && c.O[0].length === 4 && c.O[0].includes(0), '撞名次板沒飛你那一組');
    out.heat = c.O[0]; closePanel();
    cupGo('cb_cy', 2); S.t += 70; mapTick({}); ok(c.done && c.place >= 1, '沒唱名 ' + c.place); out.place = c.place;
    S.t += 1440; mapTick({});
    return { fail, out };
  });

  // 6. 存讀檔：順延的那一屆讀回來日子照舊
  await run('存讀檔', () => {
    closePanel(); const fail = [], ok = (c, m) => { if (!c) fail.push(m); };
    const D = CUP.cb_cu; const c = cupGo('cb_cu', 'post'); c.pp = 1; save(); loadState(localStorage.getItem(SAVE_KEY));
    ok(S.cup.cur.cb_cu && S.cup.cur.cb_cu.pp === 1 && D.at[1] === 16, '讀檔後順延不見了'); S.cup.cur = {};
    return { fail };
  });

  // 7. 真的按鍵、點滑鼠：三場各走一屆
  const panelT = () => p.evaluate(() => (PANEL ? panelEl.querySelector('h2').textContent : ''));
  const walk = async (x, y) => { for (let i = 0; i < 60; i++) { const s = await p.evaluate(([x, y]) => { if (P.x === x && P.y === y) return 'done'; if (PANEL) return 'panel'; const dx = Math.sign(x - P.x), dy = dx ? 0 : Math.sign(y - P.y); return { '1,0': 'ArrowRight', '-1,0': 'ArrowLeft', '0,1': 'ArrowDown', '0,-1': 'ArrowUp' }[dx + ',' + dy]; }, [x, y]); if (s === 'done' || s === 'panel') return s; await p.keyboard.press(s); await p.waitForTimeout(140); } return 'stuck'; };
  const bump = async (key, want) => { let t = ''; for (let i = 0; i < 3 && !want.test(t); i++) { await p.keyboard.press(key); await p.waitForTimeout(350); t = await panelT(); } return t; };
  // 7a. 大閱角抵：看榜、點報名；大賽那天走進校場，撞酒罈架，真的按推絆拉
  await p.evaluate(() => { closePanel(); window.ACT_FAST = false; window.CAS_ANIM = true; window.BOXI_FIX = []; S.cup.cur = {}; gotoMap('zhenbei', 37, 31); P.gold = 200; P.fat = 0; cupGo('cb_jd', 'post'); S.ents = S.ents.filter(e => e.k !== 'mon'); mapTick({}); UI.refresh(); });
  await p.waitForTimeout(300); await walk(38, 31);
  let t = await bump('ArrowRight', /大賽榜/); if (!/大閱角抵・大賽榜/.test(t)) fails.push('實走：撞榜沒開大閱角抵的榜：' + t);
  await shot('jd1_board'); await p.locator('#panel .opt', { hasText: '報名' }).first().click(); await p.waitForTimeout(300);
  if (!(await p.evaluate(() => S.cup.cur.cb_jd.sign))) fails.push('實走：點報名沒報上'); await p.keyboard.press('Escape');
  await p.evaluate(() => { cupGo('cb_jd', 0); S.t -= 20; P.x = 41; P.y = 31; mapTick({}); UI.refresh(); });
  let w = await walk(41, 29); w = await walk(48, 29); w = await walk(49, 28); await shot('jd2_cupday');
  t = await bump('ArrowRight', /對/); if (!/大閱角抵・八強：對/.test(t)) fails.push(`實走：撞酒罈架沒開角抵（${w}，${t}）`);
  for (let i = 0; i < 600; i++) {
    const st = await p.evaluate(() => (BJDA.done ? null : { tell: BJDA.st.tell, tz: BJDA.st.tz, z: jdZone(BJDA.st, BJDA.st.b) }));
    if (!st) break; const m = st.tell > 0 ? st.tz : null; if (m) await p.keyboard.press({ push: 'ArrowLeft', trip: 'ArrowDown', pull: 'ArrowRight' }[m]); await p.waitForTimeout(60);
    if (i === 30) await shot('jd3_duel');
  }
  await p.waitForTimeout(500); await shot('jd4_duel_end');
  const jd = await p.evaluate(() => [BJDA.done, BJDA.msg, (S.cup.cur.cb_jd.W || [])[0], P.x, P.y]); console.log('實走角抵', JSON.stringify(jd)); if (!jd[0]) fails.push('實走：角抵打不完');
  await p.keyboard.press('Enter'); await p.waitForTimeout(200);
  await p.evaluate(() => { for (const r of [1, 2]) { cupGo('cb_jd', r); mapTick({}); if (cupTurn(CUP.cb_jd)) cupMine('cb_jd', true); } cupGo('cb_jd', 2); S.t += 70; mapTick({}); });
  await p.evaluate(() => { closePanel(); interactObj(39, 31); }); await shot('jd5_result');
  await p.evaluate(() => { closePanel(); S.t += 1440; mapTick({}); });
  // 7b. 長夜火擲石：真的按住空白鍵蓄力、放開就擲
  await p.evaluate(() => { closePanel(); S.cup.cur = {}; gotoMap('hanyuan', 19, 44); addItem('wood', 4); cupGo('cb_cu', 'post'); cupSign('cb_cu'); cupGo('cb_cu', 0); S.t -= 30; S.ents = S.ents.filter(e => e.k !== 'mon'); mapTick({}); UI.refresh(); });
  await shot('cu1_cupday'); await walk(20, 44);
  t = await bump('ArrowUp', /對/); if (!/長夜火擲石・八強：對/.test(t)) fails.push('實走：撞擲石架沒開擲石：' + t);
  for (let i = 0, n = 0; i < 400; i++) {
    const st = await p.evaluate(() => (BCUA.done ? null : BCUA.ph)); if (!st) break;
    if (st !== 'aim') { await p.waitForTimeout(120); continue; }
    n++; await p.keyboard.down('Space');
    for (let k = 0; k < 80; k++) { const ok = await p.evaluate(() => { const lo = cuP(BCU.hx - BCU.hr * 0.4), hi = cuP(BCU.hx + BCU.hr * 0.4), v = cuMeter(performance.now() - BCUA.t0); return BCUA.ph === 'charge' && v >= lo && v <= hi; }); if (ok) break; await p.waitForTimeout(15); }
    await p.keyboard.up('Space'); if (n === 2) { await p.waitForTimeout(400); await shot('cu2_throw'); }
  }
  await p.waitForTimeout(600); await shot('cu3_end');
  const cu = await p.evaluate(() => [BCUA.done, BCUA.msg, CBC.n]); console.log('實走擲石', JSON.stringify(cu)); if (!cu[0]) fails.push('實走：擲石打不完');
  await p.keyboard.press('Enter');
  await p.evaluate(() => { for (const r of [1, 2]) { cupGo('cb_cu', r); mapTick({}); if (cupTurn(CUP.cb_cu)) cupMine('cb_cu', r < 2); } cupGo('cb_cu', 2); S.t += 70; mapTick({}); S.t += 1440; mapTick({}); });
  // 7c. 賽鴉：沒有馴鴉，看榜、點對手、點押冠軍；比賽日站在坪上看唱名
  await p.evaluate(() => { closePanel(); S.cup.cur = {}; gotoMap('sanwei', 37, 60); takeItems('sw3_raven', countItem('sw3_raven')); P.gold = 200; cupGo('cb_cy', 'post'); S.ents = S.ents.filter(e => e.k !== 'mon'); mapTick({}); UI.refresh(); });
  await walk(37, 59); t = await bump('ArrowUp', /大賽榜/); if (!/大賽鴉・大賽榜/.test(t)) fails.push('實走：撞石屋坪的榜沒開：' + t);
  await p.locator('#panel button.gc[data-act="sel"]').nth(1).click(); await p.waitForTimeout(200);
  await p.locator('#panel [data-act="gobet"]').click(); await p.waitForTimeout(300); await shot('cy1_bet');
  if (!(await p.evaluate(() => S.cup.cur.cb_cy.bet))) fails.push('實走：點押冠軍沒押上'); await p.keyboard.press('Escape');
  await p.evaluate(() => { cupGo('cb_cy', 0); S.t += 5; mapTick({}); cupGo('cb_cy', 1); S.t += 5; mapTick({}); UI.refresh(); }); await shot('cy2_cupday');
  await p.evaluate(() => { cupGo('cb_cy', 2); S.t += 5; mapTick({}); interactObj(37, 58); }); await shot('cy3_final');
  const cy = await p.evaluate(() => [S.cup.cur.cb_cy.done, S.log.slice(-4).map(l => l.t)]); console.log('實走賽鴉', JSON.stringify(cy)); if (!cy[0]) fails.push('實走：賽鴉沒唱名');

  const real = errs.filter(e => !/favicon|net::ERR/.test(e));
  if (real.length) fails.push('頁面錯誤：' + real.slice(0, 3).join(' | '));
  for (const f of fails) console.log('FAIL ' + f);
  console.log(fails.length ? `cup_beishan：${fails.length} 項失敗` : 'cup_beishan：全部通過');
  await b.close(); process.exit(fails.length ? 1 : 0);
})();
