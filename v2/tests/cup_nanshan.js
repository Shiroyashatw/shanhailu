// V2-0G 南山的三場大賽：登記（日曆、說明頁、名字）、朱雀燈會番攤賽（籌碼賽：對手各有打法、開之前看得到每家押什麼、同桌同一攤、籌碼不是銀兩、奪冠的稱號獎盃聲望）、
// 射日祭大比（賭箭淘汰賽：撞彩頭桌上場、輪次＝靶、平手比最好的一箭、中途不能走、東道主阿衡讓位、奪冠）、秋興會（要有自己的蟋蟀、先咬贏兩口、膽會掉、餵一口、膽光不能上、蟲王、罐子秋夜會叫）、
// 冠軍、落敗、棄權、停辦各一遍、押冠軍；後半照玩家的方式真的按鍵點滑鼠各走一屆，截圖到 LOGDIR/v2cup_ns（或 /tmp/v2cup_ns）。
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const url = 'file://' + path.resolve(__dirname, '../index.html');
const SHOT = (process.env.LOGDIR || '/tmp') + '/v2cup_ns'; fs.mkdirSync(SHOT, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; window.REVT_FORCE = { id: 'nsa_volc', day: 1 }; });   // 南山的地區事件固定在炎州：三場的圖不因亂數停辦（停辦另用 CUP_OFF 測）
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents);
  const shot = async (n) => { await p.waitForTimeout(300); await p.screenshot({ path: `${SHOT}/${n}.png` }); };
  let fails = [];
  const run = async (name, fn, arg) => { const r = await p.evaluate(fn, arg).catch(e => ({ fail: ['例外 ' + e.message.split('\n').slice(0, 3).join(' ')] })); console.log(name, JSON.stringify(r.out || {}), r.fail.join('；')); await p.evaluate(() => { window.CUP_WIN = null; window.CUP_OFF = false; }); fails = fails.concat(r.fail.map(f => name + '：' + f)); return r; };

  // 1. 登記
  await run('登記', () => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); };
    ok(['cnft', 'cnsr', 'cnqx'].every(id => CUP_IDS.includes(id)), '三場沒登記');
    ok(FEST_EXTRA.some(f => f.id === 'cup_cnqx') && !FEST_EXTRA.some(f => f.id === 'cup_cnft' || f.id === 'cup_cnsr'), '日曆：秋興會要自己佔一天、另兩場搭節');
    const pg = helpPages().find(x => x[0] === '大賽'); ok(pg && /朱雀燈會番攤賽/.test(pg[1]) && /射日祭大比/.test(pg[1]) && /秋興會/.test(pg[1]), '說明頁沒有三場');
    for (const id of ['cnft', 'cnsr', 'cnqx']) { const D = CUP[id]; ok(D.foes.every(f => f.n.length <= 5 && f.say && DEF[f.id]), id + ' 對手名字超過五字'); ok(D.crowd.every(c => c[2].length <= 6), id + ' 圍觀的名字太長');
      ok(HOME_FURN[D.prize.cup] && HOME_FURN[D.prize.cup].price === 0, id + ' 獎盃買得到'); const says = D.foes.map(f => f.say).concat(D.crowd.map(c => c[3])); ok(new Set(says).size === says.length, id + ' 同一句兩個人說'); }
    ok(!HOME_SITES.some(s => homeShop(s).some(f => /^cup_cn/.test(f.id))), '獎盃在家具店賣');
    return { fail };
  });

  // 2. 番攤賽：落敗（輸光出局）、對手打法、開之前看得到、同一攤、籌碼不是銀兩
  await run('番攤賽', () => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    S.cup = undefined; S.t = 1440 * 100 + 600; gotoMap('zhennan', 73, 46);   /* 從夏天起算，開局的日子不影響 */ P.gold = 500; const D = CUP.cnft;
    let c = cupGo('cnft', 'post'); mapTick({});
    ok(OB[K(73, 44)] === O.CUP_BOARD, '賭坊門口沒立榜'); ok(S.log.some(l => /【大賽】.*朱雀燈會番攤賽/.test(l.t)), '貼榜沒寫訊息');
    out.hint = hintLine(objHint(K(73, 44))); ok(/看大賽榜/.test(out.hint), '榜的提示不對 ' + out.hint);
    ok(c.F.length === 6, '沒報名時一桌不是六家');
    const g0 = P.gold; ok(cupSign('cnft') && P.gold === g0 - 20, '報名費不是 20 兩');
    c = cupGo('cnft', 'day'); mapTick({}); ok(!c.E, '清早就排表');
    c = cupGo('cnft', 0); mapTick({}); ok(c.E.length === 6 && c.E[0] === 'me', '一桌不是六家');
    ok(OB[K(66, 44)] === O.CUP_FLAG && OB[K(75, 44)] === O.CUP_FLAG, '沒插彩旗'); ok(S.ents.filter(e => e.cupC === 'cnft').length >= 7, '對手或圍觀的人沒到');
    ok(passable(70, 42) && passable(70, 41) && passable(67, 41), '等著的對手擋了門口到番攤桌的路');
    P.x = 67; P.y = 41; out.hintSite = hintLine(objHint(K(67, 42))); ok(/上場・朱雀燈會番攤賽/.test(out.hintSite), '撞番攤桌沒寫上場 ' + out.hintSite);
    interactObj(67, 42); ok(PANEL && PANEL.cupChip === 'cnft', '撞番攤桌沒開籌碼賽');
    // 開之前：每家這一手押什麼已經排好，就是開的時候押的
    const pv = cnFtPlan(D, c).b.map(x => x && x.slice()), g1 = P.gold;
    window.BOXI_FIX = [4 * 7 + 3]; CUPA.pick = 'f3'; CUPA.bet = 10; PANEL.on.go();
    const L = c.ch.last; ok(L.every((x, i) => !x || i === 0 || (x.pk === pv[i][0] && x.b === pv[i][1])), '開的時候押的跟開之前看到的不一樣');
    ok(new Set(L.filter(Boolean).map(x => x.out.n)).size === 1 && L[0].out.m === 3, '同桌開的不是同一攤');
    ok(c.ch.n[0] === 126 && P.gold === g1, '押三番中了籌碼不對，或動了銀兩 ' + c.ch.n[0]);
    // 打法：專押一門的押自己那一門、只押單雙的只押單雙、後三手才下重注
    const st = (sty) => c.E.map((e, i) => [e === 'me' ? null : D.foes[e].style, i]).filter(x => x[0] === sty).map(x => x[1]);
    for (const i of st('one')) ok(L[i].pk === 'f' + D.foes[c.E[i]].door, '專押一門的沒押自己那一門');
    for (const i of st('oe')) ok(/odd|even/.test(L[i].pk), '只押單雙的押了別的');
    for (const i of st('late')) ok(L[i].b <= 10, '後三手才下重注的頭一手就押重');
    const pv2 = cnFtPlan(D, c); for (const i of st('last')) ok(pv2.b[i][0] === 'f3', '跟上一手的沒押上一手開的三番');
    // 面板底下寫著每家押什麼
    renderPanel(); out.panel = panelEl.querySelector('h2').textContent; ok(/第 2／12 手/.test(out.panel), '面板標題不對 ' + out.panel);
    // 全押、輸光出局
    window.BOXI_FIX = [4 * 7 + 1]; CUPA.pick = 'f3'; CUPA.bet = c.ch.n[0]; PANEL.on.go();
    ok(c.ch.n[0] === 0 && c.done && c.place >= 2, '輸光沒出局 ' + JSON.stringify([c.ch.n, c.place])); closePanel();
    ok(cupS().hist.slice(-1)[0].place === c.place && !cupTitleOf(D), '落敗的名次沒記或拿了稱號');
    out.place = c.place; S.t += 1440; mapTick({}); ok(!cupS().cur.cnft, '隔天沒收榜');
    return { fail, out };
  });

  // 3. 番攤賽奪冠：稱號番攤魁、獎盃、朱雀軍聲望
  await run('番攤魁', () => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const D = CUP.cnft; let c = cupGo('cnft', 'post'); cupSign('cnft'); cupGo('cnft', 0); mapTick({}); const r0 = repOf('zhuque');
    cupChipNew(c); c.ch.n = [500, 1, 1, 1, 1, 1]; c.pl = 1; window.BOXI_FIX = [4 * 5 + 2]; cupChipHand(D, c, 'f2', 10);
    for (let i = 0; i < 12 && !cupChipOver(c); i++) cupChipHand(D, c, 'odd', 1);
    cupStep(D, c, 1200 + 300); ok(c.done && c.place === 1, '籌碼最多不是冠軍');
    ok(cupTitleOf(D) === '番攤魁' && countItem('cup_t_cnft') === 1, '沒有稱號或獎盃'); ok(repOf('zhuque') > r0, '沒加朱雀軍聲望');
    const e = S.ents.find(x => x.k === 'npc' && !x.dead && !x.cupC); ok(/^番攤魁，/.test(greetLine(e)), '鎮南的人沒叫番攤魁：' + greetLine(e));
    S.t += 1440; mapTick({}); return { fail, out };
  });

  // 4. 射日祭大比：東道主讓位、撞彩頭桌上場、近靶贏、中靶輸（季軍）、中途不能走、平手比最好的一箭
  await run('射日祭大比', () => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    gotoMap('ganyuan', 57, 52); P.gold = 300; const D = CUP.cnsr;
    let c = cupGo('cnsr', 'post'); mapTick({}); ok(OB[K(57, 50)] === O.CUP_BOARD, '箭場沒立榜');
    ok(c.F.includes(0), '沒報名時阿衡不在表上'); cupSign('cnsr');
    c = cupGo('cnsr', 0); mapTick({}); ok(c.E[0] === 'me' && !c.E.includes(0) && c.E.length === 8, '阿衡沒讓位 ' + JSON.stringify(c.E));
    ok(flIs('nsa_sheri'), '比賽日不是射日祭'); ok(/大比/.test(FL_STR.today.nsa_sheri), '射日祭的告示沒提大比');
    P.x = 57; P.y = 52; out.hint = hintLine(objHint(K(58, 52))); ok(/上場・射日祭大比/.test(out.hint), '撞彩頭桌沒寫上場 ' + out.hint);
    const g0 = P.gold; window.BOXI_FIX = [[6, 6, 3]]; interactObj(58, 52);
    ok(PANEL && PANEL.cnSr && PANEL.locked && GY2_TR.st === 0, '撞彩頭桌沒開近靶');
    out.title = panelEl.querySelector('h2').textContent; ok(/射日祭大比・八強：對/.test(out.title) && /先射了：6、6、3/.test(panelEl.innerHTML), '標題或對手的三箭沒寫 ' + out.title);
    PANEL.key('Escape'); PANEL.key('Digit2'); ok(PANEL && PANEL.cnSr && GY2_TR.st === 0, 'Esc 或數字鍵能走掉、換關');
    window.GY2_SHOT = [10, 6, 0]; for (let i = 0; i < 3; i++) PANEL.on.go.call(PANEL);
    ok(CNS.fin === 1 && c.W[0][0] === 0 && P.gold === g0, '16 對 15 沒贏，或賽裡動了錢'); ok(/你贏了這一場/.test(GY2_TR.msg), '沒寫贏了');
    PANEL.key('Enter'); ok(!PANEL, '打完按 Enter 沒回去');
    // 四強：中靶，平手比最好的一箭（對手 6、3、0；你 3、3、3 → 平手 9 分、最好 3 對 6 輸）
    c = cupGo('cnsr', 1); mapTick({}); window.BOXI_FIX = [[6, 3, 0]]; P.x = 57; P.y = 52; interactObj(58, 52); ok(PANEL && GY2_TR.st === 1, '四強不是中靶');
    window.GY2_SHOT = [3, 3, 3]; for (let i = 0; i < 3; i++) PANEL.on.go.call(PANEL);
    ok(CNS.fin === -1 && /平手比最好的一箭/.test(GY2_TR.msg), '平手沒比最好的一箭 ' + GY2_TR.msg); PANEL.on.cnleave(); closePanel();
    c = cupGo('cnsr', 2); S.t += 70; mapTick({}); ok(c.done && c.place === 3, '輸在四強不是第三 ' + c.place);
    S.t += 1440; mapTick({});
    // 下一屆：奪冠
    c = cupGo('cnsr', 'post'); cupSign('cnsr'); const r0 = repOf('tiangong');
    for (const r of [0, 1, 2]) { cupGo('cnsr', r); mapTick({}); ok(cupTurn(D), `第 ${r} 輪輪不到你`); cupMine('cnsr', true); }
    ok(c.done && c.place === 1 && cupTitleOf(D) === '神射' && countItem('cup_t_cnsr') === 1 && repOf('tiangong') > r0, '奪冠沒拿到稱號、小金弓或射日宗聲望');
    const e = S.ents.find(x => x.k === 'npc' && !x.dead && !x.cupC); ok(/^神射，/.test(greetLine(e)), '甘淵的人沒叫神射');
    S.t += 1440; mapTick({});
    // 再下一屆：認輸
    c = cupGo('cnsr', 'post'); cupSign('cnsr'); cupGo('cnsr', 0); mapTick({}); window.BOXI_FIX = [[0, 0, 0]]; interactObj(58, 52); PANEL.on.cnquit(); ok(CNS.fin === -1 && c.W[0][0] !== null, '認輸沒算輸'); PANEL.on.cnleave();
    S.t += 1440; mapTick({});
    return { fail, out };
  });

  // 5. 秋興會：沒有蟋蟀不能報名（押冠軍）；有了報名、餵一口、咬兩口贏、膽掉；輸了膽 −2；膽光不能上
  await run('秋興會', () => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    gotoMap('zhaoyao', 48, 45); P.gold = 300; const D = CUP.cnqx; bxnS().cric = [];
    let c = cupGo('cnqx', 'post'); mapTick({}); ok(OB[K(45, 42)] === O.CUP_BOARD, '鬥盆旁沒立榜');
    ok(/要有自己的蟋蟀/.test(cupSignWhy(D, c)), '沒有蟋蟀也能報名'); ok(!cupBetWhy(D, c), '沒報名不能押冠軍');
    bxnS().cric = [{ n: '青頭', ya: 7, li: 7, dan: 5, col: '#4a6a3a', hd: '#2a4a2a' }, { n: '黑背', ya: 3, li: 2, dan: 0, col: '#2a2420', hd: '#1a1410' }];
    ok(cupSign('cnqx'), '有蟋蟀報不了名');
    c = cupGo('cnqx', 0); mapTick({}); ok(c.E[0] === 'me' && c.E.length === 8, '排表不對');
    ok(passable(48, 44) && passable(48, 45), '等著的對手擋了鬥盆');
    P.x = 48; P.y = 44; ok(/上場・秋興會/.test(hintLine(objHint(K(48, 43)))), '撞鬥盆沒寫上場');
    interactObj(48, 43); ok(PANEL && PANEL.cupDuel && CNQ.my === 0, '撞鬥盆沒開，或沒挑膽還在的那隻');
    addItem('soybean', 1); PANEL.on.feed(); ok(bxnS().cric[0].dan === 7 && countItem('soybean') === 0, '餵一口沒用掉黃豆、膽沒 +2'); PANEL.on.feed(); ok(bxnS().cric[0].dan === 7, '一場能餵兩口');
    PANEL.on.pick(1); ok(CNQ.my === 0, '膽光的那隻能挑');
    window.BOXI_FIX = [0, 1, 0]; PANEL.on.go(); ok(CNQ.sc.join() === '1,0' && !CNQ.fin, '一口沒記'); PANEL.on.go(); PANEL.on.go();
    ok(CNQ.fin === 1 && c.W[0][0] === 0 && bxnS().cric[0].dan === 6, '咬贏兩口沒贏或膽沒 −1 ' + bxnS().cric[0].dan); PANEL.key('Enter'); ok(!PANEL, '打完按 Enter 沒回去');
    c = cupGo('cnqx', 1); mapTick({}); interactObj(48, 43); window.BOXI_FIX = [1, 1]; PANEL.on.go(); PANEL.on.go();
    ok(CNQ.fin === -1 && bxnS().cric[0].dan === 4, '輸了膽沒 −2'); closePanel();
    c = cupGo('cnqx', 2); S.t += 70; mapTick({}); ok(c.done && c.place === 3, '輸在四強不是第三');
    S.t += 1440; mapTick({});
    // 膽光了：下一屆報得了名，上不了場 → 棄權
    bxnS().cric = [{ n: '青頭', ya: 7, li: 7, dan: 0, col: '#4a6a3a', hd: '#2a4a2a' }];
    c = cupGo('cnqx', 'post'); cupSign('cnqx'); cupGo('cnqx', 0); mapTick({}); ok(!cupPlay('cnqx') && /膽都掉光/.test(S.log.slice(-1)[0].t), '膽光了還能上場 ' + JSON.stringify([S.log.slice(-3).map(l => l.t), cupS().cur.cnqx && { y: cupS().cur.cnqx.y, sign: cupS().cur.cnqx.sign, E: cupS().cur.cnqx.E, off: cupS().cur.cnqx.off }, cupUntil(D), cupMin()]));
    cupGo('cnqx', 2); S.t += 1440; mapTick({}); ok(cupS().hist.slice(-1)[0].place === 0, '上不了場沒算棄權');
    // 奪冠：蟲王、描金蟋蟀罐
    bxnS().cric = [{ n: '青頭', ya: 9, li: 9, dan: 9, col: '#4a6a3a', hd: '#2a4a2a' }];
    c = cupGo('cnqx', 'post'); cupSign('cnqx');
    for (const r of [0, 1, 2]) { cupGo('cnqx', r); mapTick({}); cupMine('cnqx', true); }
    ok(c.place === 1 && cupTitleOf(D) === '蟲王' && countItem('cup_t_cnqx') === 1, '奪冠沒拿到蟲王或罐子 ' + JSON.stringify([c.place, c.y, day(), cupTitleOf(D), countItem('cup_t_cnqx')]));
    const e = S.ents.find(x => x.k === 'npc' && !x.dead && !x.cupC); ok(/^蟲王，/.test(greetLine(e)), '招搖的人沒叫蟲王');
    // 罐子：秋天夜裡走近會叫
    S.t = Math.floor(S.t / 1440) * 1440 + 22 * 60; const k = K(P.x + 2, P.y), o0 = OB[k]; OB[k] = O.CN_T_JAR; CN_CHIRP = -1e9; mapTick({});
    ok(/唧唧/.test(document.getElementById('onmap').innerText), '秋夜罐子沒叫'); OB[k] = o0;
    S.t += 1440; mapTick({});
    out.hist = cupS().hist.filter(h => /^cn/.test(h.id)); return { fail, out };
  });

  // 6. 押冠軍與停辦
  await run('押冠軍・停辦', () => {
    closePanel(); const fail = [], ok = (c, m) => { if (!c) fail.push(m); };
    gotoMap('zhaoyao', 48, 45); P.gold = 300; const D = CUP.cnqx; let c = cupGo('cnqx', 'post'); mapTick({});
    ok(cupBet('cnqx', c.F[0], 5), '押不了'); window.CUP_WIN = (a, b) => (!c.E ? -1 : c.E[a] === c.F[0] ? a : c.E[b] === c.F[0] ? b : a);
    const g0 = P.gold; cupGo('cnqx', 2); S.t += 61; mapTick({}); window.CUP_WIN = null;
    ok(c.done && c.E[c.champ] === c.F[0] && P.gold === bxR2(g0 + 5 * c.bet.o), '押中沒照賠率付'); S.t += 1440; mapTick({});
    gotoMap('ganyuan', 57, 52); c = cupGo('cnsr', 'post'); cupSign('cnsr'); const g1 = P.gold; window.CUP_OFF = true; cupGo('cnsr', 'day'); mapTick({}); window.CUP_OFF = false;
    ok(c.off && P.gold === g1 + CUP.cnsr.fee && !cupTurn(CUP.cnsr), '停辦沒退報名費'); ok(/停辦/.test(hintLine(objHint(K(57, 50)))), '停辦了榜上沒寫');
    S.t += 1440; mapTick({});
    return { fail };
  });

  // 7. 真的按鍵、點滑鼠：三場各走一屆
  const walk = async (x, y) => { for (let i = 0; i < 60; i++) { const s = await p.evaluate(([x, y]) => { if (P.x === x && P.y === y) return 'done'; if (PANEL) return 'panel'; const dx = Math.sign(x - P.x), dy = Math.sign(y - P.y), tryd = [[dx, 0], [0, dy]].filter(([a, b]) => (a || b) && passable(P.x + a, P.y + b)); const d = tryd[0] || [dx, 0]; return { '1,0': 'ArrowRight', '-1,0': 'ArrowLeft', '0,1': 'ArrowDown', '0,-1': 'ArrowUp' }[d[0] + ',' + d[1]]; }, [x, y]); if (s === 'done' || s === 'panel' || !s) return s; await p.keyboard.press(s); await p.waitForTimeout(140); } return 'stuck'; };
  const title = () => p.evaluate(() => (PANEL ? panelEl.querySelector('h2').textContent : ''));
  const bump = async (key, want) => { for (let i = 0; i < 3; i++) { await p.keyboard.press(key); await p.waitForTimeout(350); const t = await title(); if (want.test(t)) return t; } return title(); };

  // 7a 番攤賽：燈會夜，賭坊門口看榜、點報名；20 點進賭坊撞番攤桌，按數字鍵選押、Enter 開
  await p.evaluate(() => { closePanel(); window.ACT_FAST = false; window.CAS_ANIM = true; S.cup.cur = {}; gotoMap('zhennan', 73, 46); P.gold = 300; cupGo('cnft', 'post'); S.t = Math.floor(S.t / 1440) * 1440 + 1140; S.ents = S.ents.filter(e => e.k !== 'mon'); mapTick({}); UI.refresh(); });
  await walk(73, 45); let t = await bump('ArrowUp', /大賽榜/);
  if (!/朱雀燈會番攤賽・大賽榜/.test(t)) fails.push('實走：撞榜沒開番攤賽的榜 ' + t);
  await shot('ft1_board');
  await p.locator('#panel .opt', { hasText: '報名' }).first().click(); await p.waitForTimeout(300);
  if (!(await p.evaluate(() => S.cup.cur.cnft && S.cup.cur.cnft.sign))) fails.push('實走：點報名沒報上');
  await p.keyboard.press('Escape');
  await p.evaluate(() => { cupGo('cnft', 0); S.t -= 20; P.x = 70; P.y = 45; mapTick({}); UI.refresh(); });
  await shot('ft2_day'); await walk(70, 44); await walk(70, 41); await walk(67, 41);
  t = await bump('ArrowDown', /籌碼賽/); if (!/朱雀燈會番攤賽・番攤籌碼賽/.test(t)) fails.push('實走：撞番攤桌沒開籌碼賽 ' + t);
  await shot('ft3_table');
  for (let h = 0; h < 14; h++) {
    const st = await p.evaluate(() => { const c = S.cup.cur.cnft; return c && c.ch ? { over: cupChipOver(c) || !c.ch.n[0], done: CUPA.done } : { over: 0, done: CUPA.done }; });
    if (st.over) break; if (!st.done) { await p.waitForTimeout(300); h--; continue; }
    await p.locator('#panel .gc').nth(h % 10).click(); await p.waitForTimeout(80);
    await p.keyboard.press('Enter'); await p.waitForTimeout(h === 1 ? 1800 : 3700);
    if (h === 1) await shot('ft4_hand');
  }
  const ft = await p.evaluate(() => { const c = S.cup.cur.cnft; return { done: c.done, place: c.place, n: c.ch.n }; });
  console.log('實走番攤賽', JSON.stringify(ft)); if (!ft.done) fails.push('實走：番攤賽沒打完');
  await shot('ft5_end'); await p.keyboard.press('Escape');

  // 7b 射日祭大比：箭場撞榜報名；九點撞彩頭桌，↑↓ 瞄、空白鍵放
  await p.evaluate(() => { closePanel(); S.t += 1440; mapTick({}); S.cup.cur = {}; gotoMap('ganyuan', 57, 54); P.gold = 300; cupGo('cnsr', 'post'); S.ents = S.ents.filter(e => e.k !== 'mon'); mapTick({}); UI.refresh(); });
  await walk(57, 51); t = await bump('ArrowUp', /大賽榜/); if (!/射日祭大比・大賽榜/.test(t)) fails.push('實走：撞箭場的榜沒開 ' + t);
  await shot('sr1_board'); await p.locator('#panel .opt', { hasText: '報名' }).first().click(); await p.waitForTimeout(300); await p.keyboard.press('Escape');
  await p.evaluate(() => { cupGo('cnsr', 0); S.t -= 20; P.x = 56; P.y = 54; mapTick({}); UI.refresh(); });
  await shot('sr2_day'); await walk(57, 52);
  t = await bump('ArrowRight', /大比/); if (!/射日祭大比・八強/.test(t)) fails.push('實走：撞彩頭桌沒上場 ' + t);
  for (let a = 0; a < 3; a++) {
    await p.keyboard.press('Space'); await p.waitForTimeout(400);
    for (let k = 0; k < 6; k++) { await p.keyboard.press(k % 2 ? 'ArrowUp' : 'ArrowDown'); await p.waitForTimeout(60); }
    await p.keyboard.press('Space'); await p.waitForTimeout(a === 1 ? 300 : 1500); if (a === 1) await shot('sr3_shoot'); await p.waitForTimeout(1200);
  }
  await p.waitForTimeout(800); await shot('sr4_result');
  const sr = await p.evaluate(() => ({ fin: CNS.fin, msg: GY2_TR.msg, w: S.cup.cur.cnsr.W[0] }));
  console.log('實走射日祭大比', JSON.stringify(sr)); if (!sr.fin) fails.push('實走：大比射不完');
  await p.keyboard.press('Enter'); await p.waitForTimeout(200);

  // 7c 秋興會：有一隻蟋蟀，撞榜報名；傍晚撞鬥盆，餵一口（點滑鼠）、Enter 放蟲
  await p.evaluate(() => { closePanel(); S.t += 1440; mapTick({}); S.cup.cur = {}; gotoMap('zhaoyao', 45, 46); P.gold = 300; bxnS().cric = [{ n: '紫金翅', ya: 8, li: 7, dan: 6, col: '#4a2a4a', hd: '#c8902a' }]; addItem('millet', 1); cupGo('cnqx', 'post'); S.ents = S.ents.filter(e => e.k !== 'mon'); mapTick({}); UI.refresh(); });
  await walk(45, 43); t = await bump('ArrowUp', /大賽榜/); if (!/秋興會・大賽榜/.test(t)) fails.push('實走：撞鬥盆旁的榜沒開 ' + t);
  await p.locator('#panel .opt', { hasText: '報名' }).first().click(); await p.waitForTimeout(300); await shot('qx1_board'); await p.keyboard.press('Escape');
  await p.evaluate(() => { cupGo('cnqx', 0); S.t -= 20; P.x = 48; P.y = 46; mapTick({}); UI.refresh(); });
  await shot('qx2_day'); await walk(48, 44);
  t = await bump('ArrowUp', /秋興會/); if (!/秋興會・八強/.test(t)) fails.push('實走：撞鬥盆沒上場 ' + t);
  await p.locator('#panel .opt', { hasText: '餵一口' }).first().click(); await p.waitForTimeout(300);
  for (let i = 0; i < 4; i++) { if (await p.evaluate(() => CNQ.fin)) break; await p.keyboard.press('Enter'); await p.waitForTimeout(i === 0 ? 1500 : 3500); if (i === 0) await shot('qx3_bite'); }
  await p.waitForTimeout(500); await shot('qx4_end');
  const qx = await p.evaluate(() => ({ fin: CNQ.fin, sc: CNQ.sc, dan: bxnS().cric[0].dan, log: S.log.slice(-2).map(l => l.t) }));
  console.log('實走秋興會', JSON.stringify(qx)); if (!qx.fin) fails.push('實走：秋興會咬不完');
  // 大賽榜看進度
  await p.keyboard.press('Enter'); await p.waitForTimeout(200);
  await p.evaluate(() => { closePanel(); cupBoard('cnqx'); }); await shot('qx5_progress');

  const real = errs.filter(e => !/favicon|net::ERR/.test(e));
  if (real.length) fails.push('頁面錯誤：' + real.slice(0, 3).join(' | '));
  for (const f of fails) console.log('FAIL ' + f);
  console.log(fails.length ? `cup_nanshan：${fails.length} 項失敗` : 'cup_nanshan：全部通過');
  await b.close(); process.exit(fails.length ? 1 : 0);
})();
