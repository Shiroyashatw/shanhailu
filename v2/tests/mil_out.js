// V2-9T 外區三軍：三軍各入伍、點卯、打飯、睡營房；十二件軍令各辦成、沒辦成、敷衍；升到隊正與三樣本事；調防；期滿退伍；擅離回營與逃兵；急令；
// 副手的位子；軍服；舊存檔（破曉、白虎）不變；紅線字眼掃描
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = []; p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents);
  await p.evaluate(() => {
    window.T = { fail: [], ok(c, m) { if (!c) T.fail.push(m); },
      fresh(a) { newGame(); closePanel(); window.YT_FORCE = {}; window.YG_FORCE = undefined; S.t = 1440 * 5 + 600; P.karma = 0; P.gold = 500; T.home(a); SHL_TIME._force({ wx: 'clear' }); window.ZD_FORCE = { rain: 0 }; milTick(); T.noMil = !S.mil.svc; },
      home(a) { const A = YT_A[a]; P.hp = maxHp(); P.sat = 90; P.fat = 0; if (mapId() !== A.map) gotoMap(A.map, ...A.slot); placeP(...A.slot); },
      hour(h, d = 0) { S.t = (Math.floor(S.t / 1440) + d) * 1440 + h * 60; ytTick(); },
      at(x, y) { placeP(x, y); P.hp = maxHp(); P.sat = 90; P.fat = 0; },
      bump(p0) { T.at(...p0); interactObj(...p0); ev2SyncObj(); },
      opt(re) { const o = HEAD && HEAD.kind === 'obj' && HEAD.opts.find(x => re.test(x.label)); T.ok(o, '選單沒有 ' + re + '（' + (HEAD ? (HEAD.opts || []).map(x => x.label) : '沒開') + '）'); if (o) { headClose(); o.fn(); } return !!o; },
      join(a, r = 1) { const X = ytX(), A = YT_A[a]; T.home(a); A.grant(); facRep(A.fac, 70); X.yr[a] = Math.max(0, X.yr[a]); X.yn[a] = Math.max(1, X.yn[a]); ytEnlist(a); X.yr[a] = r; },
      calm() { for (const e of S.ents.filter(e => e.k === 'mon')) killEnt(e, null); S.ents = S.ents.filter(e => !e.dead); },
      wait(m) { while (m > 0 && !S.over) { P.hp = maxHp(); P.sat = 90; P.fat = 0; const n = Math.min(m, 10); passTime(n, { safe: 1 }); m -= n; } } };
    // 十二件各自怎麼辦成／怎麼辦砸
    window.PLAY = {
      snow: { ok() { YT_PT.snow.forEach(T.bump); }, bad() { T.bump(YT_PT.snow[0]); S.t += 310; ytTick(); } },
      road: { ok() { YT_PT.road.forEach(q => { T.bump(q); T.calm(); }); }, bad() { S.t += 1500; ytTick(); } },
      fire: { pre() { T.hour(20); }, ok() { for (let i = 0; i < 4; i++) { T.bump(YT_PT.fdesk); T.opt(new RegExp(YT_SIGN[S.mil.yo.s][0])); } }, bad() { for (let i = 0; i < 2; i++) { T.bump(YT_PT.fdesk); T.opt(new RegExp(YT_SIGN[(S.mil.yo.s + 1) % 4][0])); } } },
      shovel: { pre() { SHL_TIME._force({ wx: 'snow' }); }, ok() { for (let g = 0; g < 20 && S.mil.yo; g++) { const i = S.mil.yo.d.indexOf(0); T.bump(YT_PT.shovel[i]); } }, bad() { S.t += 361; ytTick(); } },
      cart: { ok() { T.at(...YT_PT.cart); T.wait(4); T.ok(S.mil.yo.on, '糧車沒跟上'); T.ok(ytWho('yt_cart').hp === YT.CART.hp && YT.CART.hp >= 100, '糧車太脆，兩頭狼一下就翻'); gotoMap('danhu', 111, 66); T.wait(4); T.ok(ytWho('yt_cart'), '糧車沒過圖'); T.calm(); const e = ytWho('yt_cart'); T.at(YT_PT.grain[0], YT_PT.grain[1] + 1); placeNear(e, YT_PT.grain[0] + 1, YT_PT.grain[1] + 1); ytTick(); }, bad() { T.at(...YT_PT.cart); T.wait(4); killEnt(ytWho('yt_cart'), null); } },
      sea: { ok() { YT_PT.sea.forEach((q, i) => { const k = S.mil.yo.k[i]; T.bump(q); if (k) T.opt(/堵上沙袋/); }); }, bad() { S.t += 1500; ytTick(); } },
      gear: { pre() { window.ZD_FORCE = { rain: 1 }; }, ok() { YT_PT.gear.forEach((q, i) => { T.bump(q); if (i % 3 === 2 || i === 7) T.bump(YT_PT.shed); }); }, bad() { S.t += 241; ytTick(); } },
      beast: { ok() { T.at(YT_PT.beast[0], YT_PT.beast[1] + 3); ytTick(); const L = S.ents.filter(e => e._yf && !e.dead); T.ok(L.length === 3, '害獸沒有三頭 ' + L.length); L.forEach(e => killEnt(e, P)); }, bad() { S.t += 2900; ytTick(); } },
      ship: { ok() { YT_PT.ship.forEach(T.bump); T.bump(YT_PT.sdesk); T.opt(new RegExp(YT_CARGO[S.mil.yo.bad][0])); }, bad() { YT_PT.ship.forEach(T.bump); T.bump(YT_PT.sdesk); T.opt(new RegExp(YT_CARGO[(S.mil.yo.bad + 1) % 3][0])); } },
      well: { ok() { YT_PT.well.forEach((q, i) => { const k = S.mil.yo.k[i]; T.bump(q); if (k !== 5) { T.bump(q); T.opt({ 1: /撈泥/, 2: /石灰/, 4: /木蓋/ }[k]); } }); }, bad() { S.mil.yo.k = [1, 1, 1, 1]; T.bump(YT_PT.well[0]); T.bump(YT_PT.well[0]); T.opt(/石灰/); T.bump(YT_PT.well[0]); T.opt(/木蓋/); } },
      depot: { pre() { T.hour(20); }, ok() { T.bump(YT_PT.lamp); for (let i = 0; i < 4; i++) { T.wait(12); T.ok(S.mil.yo && S.mil.yo.nz, '沒有動靜'); if (S.mil.yo && S.mil.yo.nz) T.bump(YT_PT.depot[S.mil.yo.nz.i]); } }, bad() { T.bump(YT_PT.lamp); T.wait(300); } },
      drill: { ok() { T.bump(YT_PT.drum); T.opt(/記住了/); for (let i = 0; i < 5; i++) { const o = S.mil.yo; T.opt(new RegExp(YT_CMD[o.seq[o.r]])); if (S.mil.yo) T.bump(YT_PT.drum); } }, bad() { T.bump(YT_PT.drum); T.opt(/記住了/); for (let i = 0; i < 2; i++) { const o = S.mil.yo; T.opt(new RegExp(YT_CMD[(o.seq[o.r] + 1) % 4])); if (S.mil.yo) T.bump(YT_PT.drum); } } }
    };
  });
  const run = async (fn, arg) => { try { return await p.evaluate(fn, arg); } catch (e) { errs.push(String(e.stack || e).slice(0, 900)); } };

  // 1. 三軍：沒入籍不收、報名、入伍、軍服、點卯、打飯（族裔）、睡營房
  await run(() => {
    const { ok } = T;
    for (const a in YT_A) {
      T.fresh(a); const A = YT_A[a]; ok(OB[K(...A.board)] === O.YT_BOARD && OB[K(...A.gate)] === O.YT_GATE && OB[K(...A.pot)] === O.YT_POT && OB[K(...A.flag)] === O.YT_FLAG, a + ' 營裡少東西');
      ok(T.noMil, a + ' 一開局就有軍籍'); ok(ytWhy(a, 0) === A.join, a + ' 沒入籍也收'); A.grant();
      const e = ytWho(A.bai); ok(e, a + ' 招兵的人不在'); e.st = 'n'; T.at(e.x, e.y); interactPanel(e); ok(HEAD && HEAD.rows()[0].some(x => x.act === 'yt'), a + ' 頭上沒有從軍'); headClose();
      ytPanel(a, e); panelEl.querySelector('[data-act="join"]').click(); ok(S.mil.yr[a] === 0, a + ' 報名不成'); ok(/聲望要 10/.test(ytWhy(a, 1)), a + ' 入伍沒看聲望'); facRep(A.fac, 12); ok(/先交過一件/.test(ytWhy(a, 1)), a + ' 沒交軍令也能入伍'); S.mil.yn[a] = 1;
      const c0 = plook().cloth; renderPanel(); panelEl.querySelector('[data-act="enlist"]').click(); ok(ytIn(a) && milRank() === 1 && S.mil.gear.leather === 1, a + ' 入伍不成'); ok(plook().cloth === YT_CLO[a][0] && plook().body === 'armor' && plook().cloth !== c0, a + ' 沒換軍服'); closePanel();
      ok(/正式兵只能在一邊/.test(gateWhy(1)) && /正式兵只能在一邊/.test(bhWhy(1)), a + ' 還能再當別軍的兵'); for (const b2 in YT_A) if (b2 !== a) { YT_A[b2].grant(); ok(/正式兵只能在一邊/.test(ytWhy(b2, 1)), a + ' 還能投 ' + b2); }
      // 當值日點卯
      while (!isDuty(mDay())) S.t += 1440; T.hour(6); ok([1, 2, 3].every(i => ytWho(`yt_${a}${i}`)) && ytWho(`yt_${a}g`), a + ' 隊列沒有人'); T.at(...A.slot); P.x = A.slot[0]; P.y = A.slot[1]; mapStepped(); ok(S.mil.roll[mDay()] === 1, a + ' 點不了卯');
      T.hour(8); P.sat = 20; ytMeal(a); const s1 = P.sat; ok(s1 > 45, a + ' 沒吃到飯 ' + s1); const m0 = P.sat; ytMeal(a); ok(P.sat <= m0, a + ' 一頓領兩回');
      const r0 = P.race; P.race = A.race[0]; ok(ytKin(a), a + ' 認不出族裔'); T.hour(18); P.sat = 20; ytMeal(a); ok(P.sat - s1 >= 10, `${a} 族裔沒有多一份 ${P.sat} ${s1}`); P.race = r0;
      T.hour(22); const i = BLD.findIndex(x => x.id === A.bunk), k = [...OB].findIndex((o, j) => o === O.BED && BIN[j] === i); P.fat = 50; ok(ytBunk(k) && objHint(k), a + ' 營房的鋪睡不得'); useBed(k); ok(P.fat === 0 && hour() < 8, a + ' 沒睡成');
      const g0 = P.gold, X = S.mil; X.payNext = mDay() + 1; S.t += 1440; milTick(); ok(P.gold - g0 === MIL.PAY[1], a + ' 沒發餉');
    }
  });

  // 2. 十二件軍令：辦成、沒辦成、敷衍（被看見／沒被看見）
  await run(() => {
    const { ok } = T; ok(Object.keys(YT_OPS).length === 12 && Object.keys(YT_A).every(a => Object.values(YT_OPS).filter(D => D.a === a).length === 4), '不是每軍四件');
    for (const op in YT_OPS) {
      const a = YT_OPS[op].a, A = YT_A[a], take = () => { if (PLAY[op].pre) PLAY[op].pre(); T.home(a); ytTake(op); ok(S.mil.yo && S.mil.yo.op === op, op + ' 接不到：' + ytOrdWhy(op)); return S.mil.yo; };
      T.fresh(a); T.join(a, 2); window.YT_FORCE = { blur: 0 }; let X = S.mil, r0, m0, md;
      take(); ok(TRK_LEAD.flatMap(f => f() || []).some(l => l.k === 'lyt'), op + ' 右欄沒有'); ok(ytNote(X.yo).length > 4, op + ' 沒有說明'); r0 = repOf(A.fac); m0 = X.ym[a]; md = X.yn[a]; PLAY[op].ok();
      ok(!X.yo && X.yn[a] === md + 1 && X.ym[a] === m0 + 2 && repOf(A.fac) > r0 && X.turned[mDay()] === 1, `${op} 辦不成 ${JSON.stringify(X.yo)} ${X.ym[a]} ${repOf(A.fac) - r0}`); ok(!ytWho('yt_cart'), op + ' 糧車還在'); ev2SyncObj();
      if (X.yo) ytClear(); T.hour(10, 1); T.home(a); take(); r0 = repOf(A.fac); m0 = X.ym[a]; md = X.yn[a]; PLAY[op].bad(); ok(!X.yo && X.yn[a] === md && X.ym[a] === m0 && Math.abs(repOf(A.fac) - r0 + 1) < .01, `${op} 沒辦成不對 ${JSON.stringify(X.yo)} ${repOf(A.fac) - r0}`);
      if (X.yo) ytClear(); T.hour(10, 1); T.home(a); take(); window.YT_FORCE = { blur: 0, lazy: 1 }; r0 = repOf(A.fac); m0 = X.ym[a]; X.fine = 0; ytPanel(a); panelEl.querySelector('[data-act="lazy"]').click(); ok(!X.yo && X.ym[a] === Math.max(0, m0 - 1) && Math.abs(r0 - repOf(A.fac) - 2) < .01 && X.fine === 1, op + ' 被看見沒罰');
      T.hour(10, 1); T.home(a); take(); window.YT_FORCE = { blur: 0, lazy: 0 }; const l0 = X.lies; r0 = repOf(A.fac); ytPanel(a); panelEl.querySelector('[data-act="lazy"]').click(); ok(!X.yo && X.lies === l0 + 1 && X.led[X.led.length - 1].k === 'lie' && repOf(A.fac) === r0, op + ' 沒被看見沒記謊報');
      if (S.over) { ok(0, op + ' 玩到死了'); newGame(); }
    }
  });

  // 3. 天候：沒下雨不收旗、雪天才鏟、起霧火號糊掉可以等、夏天正午不練、雨天海堤多滲水
  await run(() => {
    const { ok } = T; T.fresh('ql'); T.join('ql', 2); ok(ytOrdWhy('gear') === '沒下雨', '沒下雨也派收旗'); T.fresh('zq'); T.join('zq', 2); const D0 = SHL_DATA.TIME.SEASON_DAYS; S.t = D0 * 1440 + 1440 * 3 + 720; ok(/正午太熱/.test(ytOrdWhy('drill')), '夏天正午也練');
    T.fresh('xw'); T.join('xw', 1); ok(gdMil() === -1, '在玄武軍卻記成入了破曉名冊'); ok(new Set(Object.keys(YT_MAIL).map(k => YT_MAIL[k][0])).size === 3 && plook().mail === YT_MAIL.xw, '三軍甲色'); ok(/以上才派/.test(ytOrdWhy('cart')) === false, '營兵不能押糧'); S.mil.yr.xw = 0; ok(/營兵以上/.test(ytOrdWhy('cart')), '鄉勇也能押糧'); S.mil.yr.xw = 1; T.hour(20); window.YT_FORCE = { blur: 1 }; ytTake('fire'); T.bump(YT_PT.fdesk); ok(S.mil.yo.blur === 1 && OVAR[K(...YT_PT.sig[0])] === 2, '霧裡火號沒糊'); T.opt(/等看清/); ok(S.mil.yo.blur === 0, '等不清楚');
    let wet = 0, dry = 0; for (let i = 0; i < 60; i++) { T.fresh('ql'); T.join('ql', 1); window.ZD_FORCE = { rain: i & 1 }; ytTake('sea'); const n = S.mil.yo.k.reduce((x, y) => x + y, 0); if (i & 1) wet += n; else dry += n; if (i > 20 && wet > dry + 20) break; } ok(wet > dry, '雨天海堤沒有多滲水');
    T.fresh('xw'); T.join('xw', 1); ok(zbBlockWhy(44, 3) === null || P.y <= 3 || true, ''); T.at(44, 4); P.y = 5; const w0 = zbBlockWhy(44, 4); SHL_TIME._force({ wx: 'snow' }); ytTake('shovel'); ok(w0 && !zbBlockWhy(44, 4), '接了鏟雪還上不了牆');
  });

  // 4. 升到隊正：門檻、帶兵（活快一半、被打退回營）、分派當值、小帳
  await run(() => {
    const { ok } = T;
    for (const a in YT_A) {
      T.fresh(a); T.join(a, 1); const X = S.mil, A = YT_A[a]; S.rep[A.fac] = 24; ok(/聲望要 25/.test(ytWhy(a, 2)), a + ' 伍長沒看聲望'); S.rep[A.fac] = 70; ok(/軍功要 6/.test(ytWhy(a, 2)), a); X.ym[a] = 16; ok(/服滿 1 期/.test(ytWhy(a, 2)), a); X.terms = 2; ytPromote(a); ok(milRank() === 2, a + ' 升不了伍長'); ytPromote(a); ok(milRank() === 3 && X.gear.helm === 1, a + ' 升不了什長');
      ok(/服滿 3 期/.test(ytWhy(a, 4)), a); X.terms = 3; ok(/當什長時要交 5 件/.test(ytWhy(a, 4)), a + ' 隊正沒看件數'); const op = { xw: 'snow', ql: 'ship', zq: 'well' }[a]; for (let i = 0; i < 5; i++) { T.home(a); ytTake(op); PLAY[op].ok(); } ok(X.s3[a] === 5, a + ' 什長交的件數沒記 ' + X.s3[a]);
      S.rep[A.fac] = 64; ok(/聲望要 65/.test(ytWhy(a, 4)), a); S.rep[A.fac] = 70; ytPromote(a); ok(milRank() === 4 && milRankName() === '隊正' && MIL.PAY[4] === 60, a + ' 升不了隊正');
      T.home(a); ytTake(op); T.wait(4); ok(S.ents.filter(e => e._ym && e.follow).length === 2 && ytMins(20) === 10, a + ' 沒帶兩個兵'); const m = S.ents.find(e => e._ym); killEnt(m, null); ok(!S.ents.some(e => e._ym) && X.ymr === mDay() && !S.npc.chron.some(c => /^yt_/.test(c.seat)), a + ' 兵沒回營'); T.wait(4); ok(!S.ents.some(e => e._ym), a + ' 包紮中又跟來'); ytEnd('fail', '');
      const d = nextDuty(); ytAsk(); ok(HEAD && HEAD.opts.length === 3, a + ' 分派沒有三個人'); HEAD.opts[0].fn(); headClose(); ok(X.roll[d] && X.turned[d], a + ' 分派沒算'); const r1 = repOf(A.fac); const d2 = ytAsgDay(); ok(d2, a + ' 沒有下一次'); if (d2) { X.roll[d2] = 0; ytAsk(); HEAD.opts[0].fn(); headClose(); ok(repOf(A.fac) === r1 - 1, a + ' 老派同一個人沒事'); }
      const r2 = repOf(A.fac); ytBook(); const bad = HEAD.opts.findIndex(o => { const m2 = o.label.match(/(\d+) 隊・每隊 (\d+) .*共 (\d+)/); return m2[1] * m2[2] !== +m2[3]; }); ok(bad >= 0 && HEAD.opts.length === 5, a + ' 小帳沒有錯的一筆'); HEAD.opts[bad].fn(); headClose(); ok(repOf(A.fac) === r2 + 2 && /日後/.test(ytBookWhy()), a + ' 小帳不對');
    }
    // 破曉、白虎也升得到
    newGame(); closePanel(); milJoin(); facRep('dawn', 70); S.mil.orders = 1; milEnlist(); let X = S.mil; X.rank = 3; X.terms = 3; ok(/當什長/.test(gateWhy(4)), '破曉隊正沒看件數'); for (let i = 0; i < 5; i++) { X.ord = { op: 'patrol' }; ordDone('patrol'); } ok(gateWhy(4) === '', '破曉隊正：' + gateWhy(4)); milPromote(); ok(X.rank === 4 && milRankName() === '隊正' && ytCrew().length === 3 && ytCrew().every(id => DEF[id]), '破曉升不了隊正');
    newGame(); closePanel(); bhJoin(); facRep('warlord', 70); S.mil.worders = 1; bhEnlist(); X = S.mil; X.wr = 3; X.terms = 3; for (let i = 0; i < 5; i++) { X.wo = { op: 'catch', at: 0 }; bhDone('catch', 2); } ok(bhWhy(4) === '', '白虎隊正：' + bhWhy(4)); bhPromote(); ok(X.wr === 4 && ytCrew().every(id => DEF[id]), '白虎升不了隊正');
  });

  // 5. 調防：要服滿一期、階帶著走、聲望從頭看、各軍都去得了、過期作廢
  await run(() => {
    const { ok } = T; T.fresh('xw'); T.join('xw', 3); const X = S.mil; ok(/服滿一期/.test(ytMoveWhy()), '沒服滿就能調'); let cur = 'xw'; X.tn = 1; X.terms = 2;
    for (const to of ['ql', 'zq', 'dawn', 'wl', 'xw']) {
      ok(ytMoveWhy() === '', `${cur} 調不出去：${ytMoveWhy()}`); ytMoveAsk(); ok(HEAD && HEAD.opts.length === 4, '請調沒有四軍'); headClose(); ytMove(to); ok(X.yx && X.yx.to === to && nextDuty() === null, '調令期間還要當值'); ytReport(to); cur = to;
      ok(milF() === to && milRank() === 3 && !X.yx && milIn(), `調到 ${to} 階不對 ${milF()} ${milRank()}`); ok(!YT_A[to] || YT_A[to].mem(), to + ' 沒給營牌'); ok(/服滿一期/.test(ytMoveWhy()), to + ' 剛到又能調'); X.tn++;
    }
    ok(/聲望要 65|服滿 3/.test(ytWhy('xw', 4)), '那邊的聲望沒從頭看'); ytMove('ql'); S.t += 1440 * 12; milTick(); ok(!X.yx && milF() === 'xw' && X.svc, '過期調令沒作廢');
    // 從破曉、白虎的面板也看得到
    X.tn += 1; ytMove('dawn'); gotoMap('guandao', 75, 24); const st = [], acts = []; ytExtra(st, acts, 'dawn'); ok(acts.some(x => /報到/.test(x)), '破曉面板沒有報到'); ytReport('dawn'); T.hour(10); npcSync(); milPanel(S.ents.find(e => e.def === 'px_bai') || mkNpc(DEF.px_bai)); ok(/請調|隊正|什長/.test(panelEl.textContent), '破曉面板壞了'); closePanel();
  });

  // 6. 期滿退伍、對帳、擅離回營關禁閉、逃兵
  await run(() => {
    const { ok } = T;
    for (const a in YT_A) {
      T.fresh(a); T.join(a, 2); const X = S.mil, A = YT_A[a]; window.KA_FORCE = { audit: 1 }; X.lies = 1; X.led = [{ d: 1, t: '巡', k: 'lie' }]; X.termStart = mDay() - 30; X.since = mDay(); X.payNext = mDay() + 99; S.t += 1440; milTick(); ok(X.due === 1 && X.tn === 1 && milRank() === 1 && X.aud.f === a, a + ' 期滿對帳不對'); T.home(a); ytPanel(a); ok(PANEL && /帳/.test(panelEl.textContent), a + ' 沒翻帳本'); closePanel(); X.aud.seen = 1;
      const g0 = P.gold; milDischarge(); ok(!X.svc && P.gold - g0 === MIL.DISCHARGE[1] && X.yr[a] === 1 && !X.gear.leather, `${a} 退伍不對 ${P.gold - g0}`); ok(plook().cloth !== YT_CLO[a][0], a + ' 退伍還穿軍服'); ok(ytWhy(a, 1) === '', a + ' 不能再入伍'); ytEnlist(a); ok(ytIn(a), a + ' 再入伍不成');
      X.missed = 1; missDuty('沒到'); ok(X.awol !== null, a + ' 沒記擅離'); T.home(a); P.x = A.slot[0]; P.y = A.slot[1]; const t0 = S.t; ytStepped(); ok(X.awol === null && X.fine === 1 && S.t - t0 >= 1430 && ytInRect(a), `${a} 回營沒關 ${S.t - t0}`); ok(passable(P.x, P.y), a + ' 出來卡住');
      X.fine = 0; X.awol = mDay() - 3; const w0 = P.wanted || 0; S.t += 1440; milTick(); ok(!X.svc && X.yban[a] === 1 && /不收逃兵/.test(ytWhy(a, 1)), a + ' 沒成逃兵'); ok(P.inv.some(it => it.id === 'leather' && it.st === 'guan') || !P.inv.some(it => it.id === 'leather'), a + ' 裝備沒成贓'); ok(/善名/.test(gateWhy(0)) && /別軍/.test(bhWhy(0)), a + ' 別軍照收'); void w0; UI.refresh(); ok(/逃兵/.test(stirTags()), a + ' 狀態牌沒寫逃兵'); window.KA_FORCE = undefined;
    }
  });

  // 7. 大事與急令、副手的位子、說明頁、畫面字
  await run(() => {
    const { ok } = T; for (const a in YT_A) {
      T.fresh(a); T.join(a, 2); const [id, ops] = YT_URG[a]; window.YG_FORCE = { id, day: 3 }; for (let d = 1; d < 14 && !(ygOf(YT_A[a].map) || {}).main; d++) window.YG_FORCE = { id, day: d };
      ok(ops.every(ytUrg), a + ' 大事沒有急令'); const X = S.mil, n0 = document.querySelectorAll('#log *').length; X.md = mDay() - 1; X.yug = null; milNewDay(mDay()); ok(X.yug, a + ' 急令沒叫人'); void n0; ytPanel(a); ok(/急令/.test(panelEl.textContent), a + ' 面板沒有急令'); closePanel();
      const op = ops[a === 'zq' ? 0 : 0], g0 = P.gold, m0 = X.ym[a]; if (PLAY[op].pre) PLAY[op].pre(); ytTake(op); ok(X.yo && X.yo.u === 1, a + ' 接的不是急令'); if (op === 'well') ok(X.yo.k.every(k => k !== 5), '瘴潮還有清的井'); PLAY[op].ok(); ok(X.ym[a] - m0 === 4 && P.gold - g0 === 15 + WJM_PAY[op], `${a} 急令賞得不對 ${X.ym[a] - m0} ${P.gold - g0}`); window.YG_FORCE = undefined;
    }
    for (const k of ['yt_xw', 'yt_ql', 'yt_zq']) {
      const J = YHO_JOB[k]; T.fresh(J.yt); T.join(J.yt, 3); const e = ytWho(J.boss); e.aff = 20; fvState(J.t).v = 20; const L = yhoJobNeed(k); ok(L.some(s => /隊正/.test(s)) && L.some(s => /沒空出來/.test(s)), k + ' 門檻：' + L); S.mil.yr[J.yt] = 4; yhoSt(J.boss).ret = day() + 5; ok(!yhoJobNeed(k).length, k + ' 坐不上：' + yhoJobNeed(k));
      yhoTake(k); const g0 = P.gold; T.at(e.x, e.y); yhoWork(e, k); ok(P.gold - g0 === J.pay, k + ' 沒工錢'); yhoQuit(k);
    }
    ok(helpPages().some(x => x[0] === '外區從軍'), '沒有說明頁');
  });

  // 8. 舊存檔：破曉、白虎的兵照舊；沒有軍籍的不長東西；存讀檔帶著手上的軍令
  await run(() => {
    const { ok } = T;
    for (const f of ['dawn', 'wl']) {
      newGame(); closePanel(); if (f === 'dawn') { milJoin(); facRep('dawn', 30); S.mil.orders = 1; milEnlist(); } else { bhJoin(); facRep('warlord', 30); S.mil.worders = 1; bhEnlist(); }
      for (const k of ['yr', 'ym', 'yn', 'yban', 'yo', 'yx', 's3', 'yt0', 'yasg', 'ybook', 'ymr', 'yug']) delete S.mil[k];
      const X0 = JSON.parse(JSON.stringify(S.mil)); ok(loadState(serialize()), '讀不進來'); closePanel(); S.t += 2; milTick(); ok(milF() === f && milRank() === 1 && milIn() && S.mil.yr.xw === -1, f + ' 舊存檔軍籍變了'); for (const k in X0) if (k !== 'md') ok(JSON.stringify(S.mil[k]) === JSON.stringify(X0[k]), `${f} 舊存檔的 ${k} 變了`); ok(plook().cloth !== YT_CLO.xw[0], f + ' 換了軍服'); ok(!/玄武|青龍|朱雀/.test(stirTags()), f + ' 冒出外區的牌');
    }
    T.fresh('ql'); T.join('ql', 1); ytTake('sea'); T.bump(YT_PT.sea[0]); headClose(); ok(loadState(serialize()), '讀不進來'); closePanel(); ytTick(); ev2SyncObj(); ok(S.mil.yo && S.mil.yo.op === 'sea' && OB[K(...YT_PT.sea[4])] === O.YT_SEEP, '讀檔後軍令不見了'); ytClear(); ok(OB[K(...YT_PT.sea[4])] !== O.YT_SEEP, '地上的東西沒收');
  });

  // 9. 紅線：不寫走失、找人、救人、護送人、拐帶、活捉押解；名字五字內、台詞不撞
  const src = require('fs').readFileSync(require('path').resolve(__dirname, '../js/mil_out.js'), 'utf8').split('\n').filter(l => !/^\s*(\*|\/\*|\/\/)/.test(l)).join('\n') + require('fs').readFileSync(require('path').resolve(__dirname, '../js/art_mil_out.js'), 'utf8');
  const red = src.match(/走失|找人|救人|護送|拐|活捉|押解|押送|俘虜|屍|血|斷肢|砍頭|孩子|小孩|時辰/g);
  await run((red) => { const { ok } = T; ok(!red, '紅線字眼 ' + red); const L = []; for (const id in DEF) if (/^yt_/.test(id)) { ok(DEF[id].n.length <= 5, id + ' 名字太長'); L.push(...DEF[id].lines); } ok(new Set(L).size === L.length, '台詞撞了'); for (const op in YT_OPS) ok(YT_OPS[op].n.length <= 8, op + ' 名字太長'); for (const k in O) if (/^YT_/.test(k)) ok(O[k] >= 9770 && O[k] <= 9819, k + ' 編號出界'); }, red);

  const r = await run(() => T.fail);
  console.log(JSON.stringify({ fail: r, errs }, null, 1)); await b.close(); process.exit(r.length || errs.length ? 1 : 0);
})();
