// V2-0J 東山與海外的大賽：曬經雅集（投壺淘汰賽：跟曬經同一天、壺一輪比一輪遠、決賽口小、射覆加賽加一分、冠軍拿描金投壺與稱號與拓本、落敗、棄權、停辦）、
// 飛車會大賽（只押不下場：不能報名、平常的飛車賽停一天、押冠軍、決賽前換零件、押中送模型、押錯沒有、雨大停辦退注、棚子撞上去看重播）。
// 後半照玩家的方式真的按鍵點滑鼠：雅集看榜、報名、走到壺前撞、投五支、射覆按數字；飛車會看榜、點滑鼠押冠軍、撞棚子看一組。截圖到 LOGDIR/v2cup_dongshan（或 /tmp）。
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const url = 'file://' + path.resolve(__dirname, '../index.html');
const SHOT = (process.env.LOGDIR || '/tmp') + '/v2cup_dongshan'; fs.mkdirSync(SHOT, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents, null, { timeout: 60000 });
  const shot = async (n) => { await p.waitForTimeout(350); await p.screenshot({ path: `${SHOT}/${n}.jpg`, type: 'jpeg', quality: 72 }); };
  let fails = [];
  const run = async (name, fn, arg) => { const r = await p.evaluate(fn, arg); console.log(name, JSON.stringify(r.out || {})); fails = fails.concat(r.fail.map(f => name + '：' + f)); return r; };
  await p.evaluate(() => { closePanel(); SHL_TIME._force({ wx: 'clear' }); window.cdNY = () => { S.t = (flYear(S.t) + 1) * SHL_DATA.TIME.YEAR_DAYS * 1440 + 600; mapTick({}); };   // 雅集的日子每年不同（跟曬經）：下一屆從年初撥
  });

  // 1. 登記：跟節同一天（不另佔日曆）、說明頁、獎買不到、對手名字、奇肱的機師有熟了的話與情境話
  await run('登記', () => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); };
    ok(CUP.cdsj && CUP.cdfc && CUP_IDS.includes('cdsj') && CUP_IDS.includes('cdfc'), '兩場沒登記');
    ok(!FEST_EXTRA.some(f => /^cup_cd/.test(f.id)), '跟節同一天的大賽另外登記了日曆');
    ok(JSON.stringify(CUP.cdsj.at) === JSON.stringify(FLX.dsx_shaijing.at), '雅集不跟曬經同一天');
    ok(CUP.cdfc.at.join() === '1,10' && FLX.hwx_feiche.at.join() === '1,10', '飛車會大賽不在夏 10 日');
    const pg = helpPages().find(x => x[0] === '大賽'); ok(pg && /曬經雅集/.test(pg[1]) && /飛車會大賽/.test(pg[1]), '說明頁沒有兩場');
    ok(HOME_FURN.cup_cdsj && HOME_FURN.cup_cdsj.price === 0 && HOME_FURN.cup_cdfc && HOME_FURN.cup_cdfc.price === 0, '獎買得到');
    for (const id of ['cdsj', 'cdfc']) { const D = CUP[id]; ok(D.foes.length >= 8 && D.foes.every(f => f.n.length <= 5 && f.say && DEF[f.id]), id + ' 對手不夠、名字太長或沒有一句話'); }
    for (const id of ['cd_p1', 'cd_p2', 'cd_p3', 'cd_p4', 'cd_p5']) { const d = DEF[id]; ok(d && d.map === 'qigong' && d.lines.length >= 4 && (d.warm || []).length >= 2 && Object.keys(LN_NP[id] || {}).length >= 5, id + ' 話的份量不夠'); }
    ok(!Object.keys(THO).includes('cd'), '雅集的對手跑進平常投壺的對手格');
    ok(/雅集/.test(UD_DO.dsx_shaijing) && /飛車會大賽/.test(UD_DO.hwx_feiche), '歲時頁沒寫大賽');
    return { fail };
  });

  // 2. 曬經雅集奪冠：貼榜一次、報名、比賽日彩旗與人、壺讓給大賽、三輪投壺（射覆答對下一輪多一分）、壺一輪比一輪遠、決賽口小
  await run('雅集奪冠', () => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    S.cup = undefined; gotoMap('zhendong', 40, 46); P.gold = 300;
    const D = CUP.cdsj; let c = cupGo('cdsj', 'post'); mapTick({});
    ok(OB[K(37, 46)] === O.CUP_BOARD, '貼榜那天客店外沒立榜');
    ok(S.log.filter(l => /【大賽】.*曬經雅集/.test(l.t)).length === 1 && S.npc.heard.some(h => /曬經雅集/.test(h.text)), '貼榜沒寫訊息或傳聞');
    S.t += 1440; mapTick({}); ok(S.log.filter(l => /【大賽】.*曬經雅集/.test(l.t)).length === 1, '貼榜講了兩次');
    out.hint = hintLine(objHint(K(37, 46))); ok(/看大賽榜・曬經雅集/.test(out.hint), '榜的提示不對 ' + out.hint);
    ok(cupSign('cdsj') && c.sign === 1, '報不了名'); c.chk = 1;   // 不碰上當地的大事（停辦另外測）
    c = cupGo('cdsj', 0); mapTick({});
    ok(c.E[0] === 'me' && c.E.length === 8, '排表不對');
    ok(OB[K(46, 48)] === O.CUP_FLAG && OB[K(47, 49)] === O.CUP_FLAG, '比賽日沒插彩旗');
    ok(S.ents.filter(e => e.cupC === 'cdsj').length >= 8, '對手與看熱鬧的人沒到場');
    ok(/曬經雅集/.test(BX.S.zd_touhu.why()), '比賽時客店的投壺照常收彩頭');
    // 八強：每支都正中（10 分），對手全落空；贏了加賽射覆，猜中
    P.x = 38; P.y = 49; const g0 = P.gold; window.BOXI_FIX = [{ op: [0, 0, 0, 0, 0, 0, 0, 0] }]; window.BOXI_AIM = Array(5).fill([CD_THR[0].pow, 0]);
    interactObj(38, 48); ok(PANEL && PANEL.cdTh && CDT.fin && CDT.won, '八強沒贏（或撞壺沒開投壺）');
    ok(c.W[0][0] === 0 && P.gold === g0, '贏了沒記，或賽裡動了錢');
    ok(TH.pow === 0.72 && TH.mouth === 0.16, '比完壺的位置沒還原');
    ok(CDT.sf && CDT.sf.pick < 0, '贏了沒有射覆加賽'); const Q = CDT.sf; PANEL.on.sf(Q.opts.indexOf(SF_Q[Q.q][0]));
    ok(c.cdB === 1, '射覆猜中沒記下一輪多一分'); closePanel();
    // 四強：壺遠了，八強的力道（0.65）落在壺前；射覆那一分照算 → 一分對零分也贏
    c = cupGo('cdsj', 1); mapTick({}); window.BOXI_FIX = [{ op: [0, 0, 0, 0, 0, 0, 0, 0] }]; window.BOXI_AIM = Array(5).fill([0.65, 0]);
    interactObj(38, 48); ok(CDT.bonus === 1, '四強沒加射覆那一分');
    out.semi = cdThTot(CDT.L); ok(CDT.L.me.every(s => s.why === 'short'), '壺沒擺遠（八強的力道還進得去）'); ok(CDT.won, '多一分沒贏 ' + out.semi);
    if (CDT.sf) PANEL.on.sf((CDT.sf.opts.indexOf(SF_Q[CDT.sf.q][0]) + 1) % 4); ok(c.cdB === 1, '射覆猜錯還記了'); closePanel();
    // 決賽：口小，準頭偏 0.13 進不了口（八強進得去）
    c = cupGo('cdsj', 2); mapTick({}); window.BOXI_FIX = [{ op: [0, 0, 0, 0, 0, 1, 0, 0] }]; window.BOXI_AIM = [[0.86, 0.13], [0.86, 0], [0.86, 0], [0.86, 0], [0.86, 0], [0.86, 0], [0.86, 0], [0.86, 0]];
    interactObj(38, 48); ok(CDT.bonus === 0, '決賽多了一分'); ok(CDT.L.me[0].sc === 0, '決賽的壺口沒變小'); ok(CDT.won && !CDT.sf, '決賽沒贏，或決賽後還有射覆');
    closePanel(); window.BOXI_AIM = null; window.BOXI_FIX = null;
    ok(c.done && c.place === 1, '三場全贏不是冠軍 ' + c.place);
    ok(countItem('cup_t_cdsj') === 1 && countItem('zd_tuo') >= 1, '沒拿到描金投壺或拓本');
    ok(cupTitleOf(D) === '雅集魁首', '沒有雅集魁首的稱號'); ok(repOf('qinglong') > 0, '沒加青龍軍聲望');
    const e = S.ents.find(x => x.k === 'npc' && !x.dead && !x.cupC); ok(e && /^雅集魁首，/.test(greetLine(e)), '鎮東城的人招呼沒叫雅集魁首');
    ok(S.log.slice(-12).some(l => /唱名：你奪冠/.test(l.t)), '沒唱名');
    S.t += 1440; mapTick({}); ok(!cupS().cur.cdsj && OB[K(37, 46)] !== O.CUP_BOARD, '隔天沒收榜');
    out.hist = cupS().hist; return { fail, out };
  });
  await shot('t_sj_done');

  // 3. 雅集落敗、棄權、停辦；存讀檔
  await run('雅集落敗', () => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const D = CUP.cdsj; gotoMap('zhendong', 40, 46); P.gold = 300; cdNY();
    let c = cupGo('cdsj', 'post'); cupSign('cdsj'); c.chk = 1; c = cupGo('cdsj', 0); mapTick({});
    save(); loadState(localStorage.getItem(SAVE_KEY)); c = S.cup.cur.cdsj; ok(c && c.E && c.sign === 1, '讀檔後雅集的進度不見了'); mapTick({});
    P.x = 38; P.y = 49; window.BOXI_FIX = [{ op: [2, 2, 2, 2, 2, 2, 2, 2] }]; window.BOXI_AIM = 'mash'; interactObj(38, 48);
    ok(CDT.fin && !CDT.won && !CDT.sf, '十分的對手打不輸，或輸了還有射覆'); closePanel(); window.BOXI_AIM = null; window.BOXI_FIX = null;
    ok(!cupTurn(D) && /出局/.test(cupNext(D, c)), '輸了還輪得到你');
    c = cupGo('cdsj', 2); S.t += 70; mapTick({}); ok(c.done && c.place === 5, '八強輸了不是第五 ' + c.place);
    cdNY();
    // 停辦：退報名費
    c = cupGo('cdsj', 'post'); cupSign('cdsj'); const g1 = P.gold; window.CUP_OFF = true; cupGo('cdsj', 'day'); mapTick({}); window.CUP_OFF = false;
    ok(c.off && P.gold === g1 + D.fee && !cupTurn(D), '停辦沒退報名費'); ok(/停辦/.test(hintLine(objHint(K(37, 46)))), '停辦了榜上沒寫');
    cdNY();
    // 棄權：報了名人不在
    c = cupGo('cdsj', 'post'); cupSign('cdsj'); c.chk = 1; gotoMap('qigong', 40, 40); cupGo('cdsj', 2); S.t += 1440; mapTick({});
    ok(!cupS().cur.cdsj && cupS().hist.filter(h => h.id === 'cdsj').slice(-1)[0].place === 0, '人不在沒算棄權');
    out.hist = cupS().hist.filter(h => h.id === 'cdsj'); return { fail, out };
  });

  // 4. 飛車會大賽：不能報名、押冠軍、平常的飛車賽停一天、兩組預賽與決賽、決賽前換零件、押中送模型
  await run('飛車會押中', () => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const D = CUP.cdfc; gotoMap('qigong', 31, 18); P.gold = 300; S.cup.cur = {};
    let c = cupGo('cdfc', 'post'); mapTick({}); ok(OB[K(30, 16)] === O.CUP_BOARD, '飛車場沒立榜');
    ok(!cupSign('cdfc') && /只押不下場/.test(S.log.slice(-1)[0].t), '能報名下場');
    ok(c.F.length === 8, '八架車沒排滿');
    const pick = c.F[2], g0 = P.gold; ok(cupBet('cdfc', pick, 10) && P.gold === g0 - 10, '押不了冠軍'); c.chk = 1;
    c = cupGo('cdfc', 'day'); S.t = Math.floor(S.t / 1440) * 1440 + D.rounds[0] - 60; mapTick({});
    ok(c.E && c.E.length === 8 && !c.E.includes('me'), '排表不對');
    ok(/飛車會大賽/.test(BX.S.qg_fly.why()), '大賽那天平常的飛車賽照開');
    out.hint = hintLine(objHint(K(32, 18))); ok(/大賽/.test(out.hint), '棚子的提示沒說大賽 ' + out.hint);
    ok(OB[K(31, 15)] === O.CUP_FLAG && S.ents.filter(e => e.cupC === 'cdfc').length >= 5, '比賽日沒彩旗或機師沒到場');
    const e = c.E.indexOf(pick), g = e < 4 ? 0 : 1, H0 = [0, 1, 2, 3], H1 = [4, 5, 6, 7], first = (H, x) => (H.includes(x) ? [x].concat(H.filter(y => y !== x)) : H.slice());
    const o0 = first(H0, e), o1 = first(H1, e), fin = o0.slice(0, 2).concat(o1.slice(0, 2));
    window.CUP_ORDER = [o0, o1, first(fin, e)];
    cupGo('cdfc', 0); mapTick({}); ok(c.O[0] && c.O[0].join() === o0.join(), '預賽一組沒飛');
    cupGo('cdfc', 1); mapTick({}); ok(c.O[1], '預賽二組沒飛');
    const M = cdFcMods(c); out.mods = M; ok(Object.keys(M).length === 2 && Object.keys(M).every(f => fin.map(x => c.E[x]).includes(+f)), '決賽前換零件不是決賽的車');
    interactObj(32, 18); ok(PANEL && PANEL.cdWatch && CDW.r === 1, '撞棚子沒看重播'); ok(CDW.st.order.map(i => cupRaceField(c, 1)[i]).join() === c.O[1].join(), '重播的名次跟榜上不一樣'); closePanel();
    const g1 = P.gold; cupGo('cdfc', 2); mapTick({}); window.CUP_ORDER = null;
    ok(c.done && c.E[c.champ] === pick, '冠軍不是押的那架');
    ok(Math.abs(P.gold - (g1 + c.bet.n * c.bet.o)) < 0.01, '押中沒照賠率付');
    ok(countItem('cup_t_cdfc') === 1, '押中沒送模型');
    ok(S.log.slice(-8).some(l => new RegExp(D.foes[pick].cart + '奪冠').test(l.t)), '沒寫冠軍車的匠人領獎');
    ok(!cupS().hist.some(h => h.id === 'cdfc'), '只押不下場的人進了名次記錄');
    S.t += 1440; mapTick({}); ok(!cupS().cur.cdfc && !/飛車會大賽/.test(BX.S.qg_fly.why()), '隔天沒收榜或飛車賽還停');
    return { fail, out };
  });

  // 5. 飛車會押錯、雨大停辦退注
  await run('飛車會押錯停辦', () => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    gotoMap('qigong', 31, 18); P.gold = 300; const n0 = countItem('cup_t_cdfc');
    let c = cupGo('cdfc', 'post'); const pick = c.F[0]; cupBet('cdfc', pick, 5); c.chk = 1;
    window.CUP_WIN = null; cupGo('cdfc', 2); S.t += 70; mapTick({});
    if (c.E[c.champ] !== pick) ok(c.bet.ret === 0 && countItem('cup_t_cdfc') === n0, '押錯了還有賠付或模型');
    out.champ = CUP.cdfc.foes[c.E[c.champ]].n; S.t += 1440; mapTick({});
    c = cupGo('cdfc', 'post'); cupBet('cdfc', c.F[1], 5); const g = P.gold; SHL_TIME._force({ wx: 'downpour' }); cupGo('cdfc', 'day'); mapTick({}); SHL_TIME._force({ wx: 'clear' });
    out.off = c.off; ok(c.off && P.gold === g + 5, '停辦沒退注 ' + c.off);
    SHL_TIME._force({ wx: 'downpour' }); ok(/雨大/.test(CUP.cdfc.off()), '雨大不停辦'); SHL_TIME._force({ wx: 'clear' }); ok(!CUP.cdfc.off(), '晴天也停辦');
    S.t += 1440; mapTick({});
    return { fail, out };
  });

  // 6. 真的按鍵、點滑鼠：雅集
  await p.evaluate(() => { closePanel(); window.CAS_ANIM = true; S.cup.cur = {}; cdNY(); gotoMap('zhendong', 41, 46); P.gold = 200; cupGo('cdsj', 'post'); S.ents = S.ents.filter(e => e.k !== 'mon'); mapTick({}); UI.refresh(); });
  const walk = async (x, y) => { for (let i = 0; i < 40; i++) { const s = await p.evaluate(([x, y]) => { if (P.x === x && P.y === y) return 'done'; if (PANEL) return 'panel'; const dx = Math.sign(x - P.x), dy = dx ? 0 : Math.sign(y - P.y); return { '1,0': 'ArrowRight', '-1,0': 'ArrowLeft', '0,1': 'ArrowDown', '0,-1': 'ArrowUp' }[dx + ',' + dy]; }, [x, y]); if (s === 'done' || s === 'panel') return s; await p.keyboard.press(s); await p.waitForTimeout(160); } return 'stuck'; };
  const title = () => p.evaluate(() => (PANEL ? panelEl.querySelector('h2').textContent : ''));
  let w = await walk(38, 46); await shot('w1_sj_board_map');
  await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(250); await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(500);
  let t = await title(); if (!/大賽榜/.test(t)) { await p.keyboard.press('KeyF'); await p.waitForTimeout(400); t = await title(); }
  if (!/曬經雅集・大賽榜/.test(t)) fails.push(`實走：撞榜沒開雅集的榜（走到 ${w}，面板：${t}）`);
  await shot('w2_sj_board'); await p.locator('#panel .opt', { hasText: '報名' }).first().click(); await p.waitForTimeout(300);
  if (!(await p.evaluate(() => S.cup.cur.cdsj && S.cup.cur.cdsj.sign))) fails.push('實走：點報名沒報上');
  await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  await p.evaluate(() => { S.cup.cur.cdsj.chk = 1; cupGo('cdsj', 0); S.t -= 20; P.x = 42; P.y = 48; S.ents = S.ents.filter(e => e.k !== 'mon'); mapTick({}); UI.refresh(); });
  await p.waitForTimeout(400); await shot('w3_sj_day');
  w = await walk(42, 49); w = await walk(41, 49); w = await walk(40, 50); w = await walk(38, 50); w = await walk(38, 49);
  await p.keyboard.press('ArrowUp'); await p.waitForTimeout(400); t = await title();
  if (!/曬經雅集・八強/.test(t)) fails.push(`實走：撞壺沒開投壺（走到 ${w}，面板：${t}）` + await p.evaluate(() => JSON.stringify([cupMin(), cupTurn(CUP.cdsj), S.cup.cur.cdsj && S.cup.cur.cdsj.off, P.x, P.y])));
  // 五支（平手就多投）：等力道條、準星走到好位置才按空白鍵
  const press = async (ph, want, per, scale) => { await p.evaluate(([ph, want, per, scale]) => new Promise(res => { const f = () => { const L = CDT.L; if (!L || CDT.fin) return res(); if (L.ph !== ph) return requestAnimationFrame(f); const v = thBar(performance.now() - L.ts, per) * scale - (scale - 1); if (Math.abs(v - want) < 0.03) return res(); requestAnimationFrame(f); }; f(); }), [ph, want, per, scale]); await p.keyboard.press('Space'); };
  for (let i = 0; i < 8; i++) {
    if (await p.evaluate(() => CDT.fin)) break;
    await press('pow', 0.72, 1600, 1); await p.waitForTimeout(40); await press('aim', 0, 2000, 2);
    if (i === 1) { await p.waitForTimeout(500); await shot('w4_sj_throw'); }
    await p.waitForFunction(() => CDT.fin || CDT.L.ph === 'pow', null, { timeout: 15000 });
  }
  const res = await p.evaluate(() => ({ fin: CDT.fin, won: CDT.won, tot: cdThTot(CDT.L), sf: !!CDT.sf }));
  console.log('實走雅集', JSON.stringify(res)); if (!res.fin) fails.push('實走：投壺投不完');
  await p.waitForTimeout(500);
  if (res.sf) { const k = await p.evaluate(() => CDT.sf.opts.indexOf(SF_Q[CDT.sf.q][0]) + 1); await shot('w5_sj_shefu'); await p.keyboard.press('Digit' + k); await p.waitForTimeout(300); if (!(await p.evaluate(() => S.cup.cur.cdsj.cdB === 1))) fails.push('實走：射覆按數字猜中沒記一分'); }
  else await shot('w5_sj_lost');
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  if (await p.evaluate(() => !!PANEL)) fails.push('實走：投完按 Esc 關不掉');

  // 7. 真的按鍵、點滑鼠：飛車會押冠軍、撞棚子看一組
  await p.evaluate(() => { closePanel(); S.cup.cur = {}; gotoMap('qigong', 31, 19); P.gold = 200; cupGo('cdfc', 'post'); S.ents = S.ents.filter(e => e.k !== 'mon'); mapTick({}); UI.refresh(); });
  w = await walk(30, 17); await p.keyboard.press('ArrowUp'); await p.waitForTimeout(500); t = await title();
  if (!/飛車會大賽・大賽榜/.test(t)) { await p.keyboard.press('KeyF'); await p.waitForTimeout(400); t = await title(); }
  if (!/飛車會大賽・大賽榜/.test(t)) fails.push(`實走：撞榜沒開飛車會的榜（走到 ${w}，面板：${t}）`);
  await p.locator('#panel button.gc[data-act="sel"]').nth(3).click(); await p.waitForTimeout(150);
  await p.locator('#panel .opt', { hasText: '押冠軍' }).first().click(); await p.waitForTimeout(300);
  const bet = await p.evaluate(() => S.cup.cur.cdfc.bet); if (!bet) fails.push('實走：點押冠軍沒押上');
  await shot('w6_fc_bet'); await p.keyboard.press('Escape');
  await p.evaluate(() => { S.cup.cur.cdfc.chk = 1; cupGo('cdfc', 1); S.t += 30; P.x = 31; P.y = 19; S.ents = S.ents.filter(e => e.k !== 'mon'); mapTick({}); UI.refresh(); });
  await p.waitForTimeout(400); await shot('w7_fc_day');
  w = await walk(32, 19); await p.keyboard.press('ArrowUp'); await p.waitForTimeout(400); t = await title();
  if (!/飛車會大賽・預賽二組/.test(t)) { await p.keyboard.press('KeyF'); await p.waitForTimeout(400); t = await title(); }
  if (!/飛車會大賽・預賽/.test(t)) fails.push(`實走：撞棚子沒看大賽（走到 ${w}，面板：${t}）`);
  await p.waitForTimeout(1800); await shot('w8_fc_watch');
  await p.keyboard.press('Escape');
  await p.evaluate(() => { closePanel(); cupGo('cdfc', 2); S.t += 70; mapTick({}); cupBoard('cdfc'); }); await shot('w9_fc_done');

  const real = errs.filter(e => !/favicon|net::ERR/.test(e));
  if (real.length) fails.push('頁面錯誤：' + real.slice(0, 3).join(' | '));
  for (const f of fails) console.log('FAIL ' + f);
  console.log(fails.length ? `cup_dongshan：${fails.length} 項失敗` : 'cup_dongshan：全部通過');
  await b.close(); process.exit(fails.length ? 1 : 0);
})();
