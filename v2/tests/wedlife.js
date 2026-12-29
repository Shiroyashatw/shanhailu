// 第 52 批 M4 婚後（wed_life.js）：同圖回你家睡、異圖他家算你家、之後買房搬過來、早飯、包紮、久別、七天一樣東西、睡得好高一級、同行、過節、紀念日、
// 冷落與和離、不會死、存讀檔、LY_OFF、舊存檔；一週裡沒卡住、半夜有回床；最後真按鍵走一遍。MS=1 只量一拍幾毫秒。用法：node v2/tests/wedlife.js
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
const url = 'file://' + path.resolve(__dirname, '../index.html'), SHOT = process.env.SHOT; if (SHOT) fs.mkdirSync(SHOT, { recursive: true });
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } }), errs = []; p.setDefaultTimeout(180000);
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents && typeof jiaStep === 'function');
  await p.evaluate(() => {
    SHL_TIME.weatherHere = () => 'clear'; window.CHAT_OFF = 1;
    const T = window.__t = {};
    T.who = 'np_shigan'; T.far = 'xk_hunter';
    T.calm = () => { S.ents = S.ents.filter(e => e.k !== 'mon'); if (S.pw) S.pw.list = []; P.hp = maxHp(); P.sat = 80; P.fat = P.cold = P.bleed = P.poison = 0; P.wanted = 0; S.over = null; closePanel(); headClose(); };
    T.at = (h) => { S.t = Math.floor(S.t / 1440) * 1440 + h * 60; };
    // 情緣那邊（love_play.js）的場景當作都看過、每天頭一次說話與過節不加情：這支只量婚後
    LYP.TALK = LYP.FEST = 0; T.wed = (d) => { LY_WHO[d] = LY_WHO[d] || { n: DEF[d].n }; delete S.ly; delete S.jia; lySet(d, 1); lySet(d, 3); lyAdd(d, 1000); lyRec(d).lypE = { 2: 1, 4: 1, 6: 1, 8: 1 }; return lyEnt(d); };
    T.run = (min) => { for (let i = 0; i < min / 2; i++) { T.keep(); passTime(2, { safe: 1 }); } };
    T.keep = () => { P.sat = Math.max(P.sat, 50); P.fat = 0; P.cold = 0; for (const e of S.ents) if (e.k === 'mon') e.aw = 0; };
    T.inHome = () => { const s = HOME_BY.hy, c = homeCells(s, 'in').filter(([x, y]) => !OB[K(x, y)] && !entAt(x, y) && x > s.x + 4)[2]; P.x = c[0]; P.y = c[1]; return s; };
    T.lg = (re, n = 30) => S.log.slice(-n).some(l => re.test(l.t));
  });
  const run = async (name, fn) => { const r = await p.evaluate(fn).catch(e => ['丟出例外 ' + e.message.slice(0, 300)]); for (const m of r) errs.push(name + '：' + m); if (process.env.V) console.log(name, r.length ? 'FAIL ' + r.join('；') : 'ok'); };

  if (process.env.MS) {
    // 一拍幾毫秒：官道、鎮南，白天；成親前後各一次
    console.log(await p.evaluate(() => { const T = __t, o = {}; for (const [m, d] of [['guandao', 'np_yan'], ['zhennan', 'zn_shiling']]) { gotoMap(m, DEF[d].pos[0] + 2, DEF[d].pos[1]); T.calm();
      const ms = () => { T.at(10); T.run(20); let sum = 0; for (let i = 0; i < 300; i++) { T.keep(); const t = performance.now(); passTime(2, { safe: 1 }); sum += performance.now() - t; } return +(sum / 300).toFixed(3); };
      const a = []; for (let i = 0; i < 3; i++) { delete S.ly; delete S.jia; const x = ms(); T.wed(d); a.push([x, ms()]); } o[m] = a; } return JSON.stringify(o); }));
    await b.close(); return;
  }

  await run('舊存檔與開關', () => { const F = [], ok = (c, m) => { if (!c) F.push(m); }, T = __t; T.calm();
    T.run(20); ok(!S.ly && !S.jia && !YF_WHO.xk_hunter, '沒成親就建了欄位');
    T.wed(T.who); T.run(4); ok(S.jia && S.jia.d === T.who, '成親了沒有記錄'); const s = serialize(); ok(!/"_/.test(s) && JSON.parse(s).jia, '沒進存檔');
    window.LY_OFF = 1; ok(!talkOpts(lyEnt(T.who), 0).some(o => /^jia/.test(o.act)) && !jiaTurn(lyEnt(T.who), DEF[T.who]) && !jiaS(), 'LY_OFF 關不掉'); window.LY_OFF = 0;
    const o = JSON.parse(s); delete o.jia; delete o.ly; S = o; loadState(JSON.stringify(o)); T.run(4); ok(!S.jia, '舊存檔讀進來多了欄位'); return F; });

  await run('同一張圖', () => { const F = [], ok = (c, m) => { if (!c) F.push(m); }, T = __t; T.calm(); P.gold = 5000; let e = T.wed(T.who);
    ok(jiaHis(T.who) && !jiaSite(T.who), '沒買房時不是住他自己那裡'); ok(homeBuy('hy') === '', '買不到'); ok(jiaSite(T.who).id === 'hy', '買了房沒搬過來'); ok(!jiaHis(T.who), '搬了家原本那裡還算');
    const s = HOME_BY.hy; P.x = s.sign[0]; P.y = s.sign[1] + 2; T.at(12); T.run(30); ok(!homeIn(s, e.x, e.y), '大白天就待在家');
    T.at(20); T.run(330); const q = jiaSpot(s); ok(e.x === q[0] && e.y === q[1] && e.st === 's', `半夜沒在你家睡 ${e.x},${e.y} ${e.st} 要在 ${q}`);
    const bed = homeRec('hy').f[0], bx = s.x + bed[1], by = s.y + bed[2]; ok(Math.abs(e.x - bx) + Math.abs(e.y - by) <= 2, '不在床旁邊'); ok(DIRS.some(([a, c]) => !OB[K(bx + a, by + c)] && !(bx + a === q[0] && by + c === q[1])), '床邊沒留一格給你');
    const other = S.ents.find(x => x.k === 'npc' && x.def !== T.who && childOk(x)); ok(jiaPass(e) && !jiaPass(other) && !passable(s.x + 7, s.y + 7, other) && passable(s.x + 7, s.y + 7, e), '門讓錯人'); ok(!xuOk(e), '他還會當客人上門');
    // 換圖回來：半夜直接在家
    gotoMap('guandao', 40, 35); S.t += 1440; gotoMap('wild', s.sign[0], s.sign[1] + 2); e = lyEnt(T.who); ok(homeIn(s, e.x, e.y) && e.st === 's', '換圖回來他不在家'); return F; });

  await run('早飯、晚上、睡得好', () => { const F = [], ok = (c, m) => { if (!c) F.push(m); }, T = __t; T.calm(); let e = lyEnt(T.who); const s = T.inHome(), J = jiaS();
    T.at(23); T.run(60); J.at = S.t; J.tk = J.day = day(); J.g = day();
    // 睡一夜：高一級
    const lv = homeLevel('hy'), k = HM_AT.size && [...HM_AT.keys()].find(k => k > 0 && homeFurnAt(k).def.sleep); BUMP_F = 1; homeSleep(k % MW, (k / MW) | 0, k); BUMP_F = 0;
    ok(S.home.rest.lv === Math.min(5, lv + 1), `睡得好沒高一級 ${S.home.rest.lv}`); ok(T.lg(/睡得更踏實/), '沒說為什麼睡得更好');
    P.sat = 50; J.m = 0; let n = 0; const L0 = log; log = function (t) { if (/家裡的飯：/.test(t)) n++; return L0.apply(this, arguments); };
    T.run(100); log = L0; ok(n === 1 && J.m === day(), `早飯出了 ${n} 次`); ok(yvSum('food') === 20 && yvOn().some(q => q.id === 'jia_meal'), '家裡的飯沒有加成');
    const f1 = satRate({}), L = P.yv; P.yv = []; ok(Math.abs(f1 / satRate({}) - .8) < 1e-9, '餓得沒有比較慢'); P.yv = L;
    // 晚上帶傷回來
    T.at(20); T.run(240); T.at(20); J.e = 0; e.x = jiaSpot(s)[0]; e.y = jiaSpot(s)[1]; e.st = 'n'; wnArr().length = 0; wnArr().push({ k: 'cut', s: 1, t: S.t, by: '', b: 0 }); T.run(12);
    ok(J.e === day() && wnArr()[0].b === 1 && T.lg(/包紮好了/), '晚上沒替你包紮'); wnArr().push({ k: 'bone', s: 1, t: S.t, by: '', b: 0 }); T.run(20); ok(wnArr()[1].b === 0, '一晚包紮了兩次'); wnArr().length = 0;
    // 沒傷口、生命低
    J.e = 0; P.hp = 20; T.run(12); ok(P.hp >= 60, '生命低沒幫忙'); return F; });

  await run('久別、給東西', () => { const F = [], ok = (c, m) => { if (!c) F.push(m); }, T = __t; T.calm(); const e = lyEnt(T.who), J = jiaS(), s = HOME_BY.hy; T.at(20); T.inHome(); e.x = jiaSpot(s)[0]; e.y = jiaSpot(s)[1]; e.st = 'n';
    lyAdd(T.who, -200); let p0 = lyPts(T.who); J.day = J.tk = J.g = J.e = J.m = day(); J.at = S.t - 2 * 1440; T.run(4); ok(lyPts(T.who) === p0, '兩天就算久別'); J.at = S.t - 3.1 * 1440; T.run(4); ok(lyPts(T.who) === p0 + 20, '久別沒加情'); T.run(10); ok(lyPts(T.who) === p0 + 20, '久別加了兩次');
    LY_WHO[T.who].give = ['bread']; const n = countItem('bread'); J.g = day() - 7; T.run(12); ok(countItem('bread') === n + 1 && J.g === day(), '七天沒給東西'); T.run(12); ok(countItem('bread') === n + 1, '給了兩次'); delete LY_WHO[T.who].give; return F; });

  await run('他在別張圖', () => { const F = [], ok = (c, m) => { if (!c) F.push(m); }, T = __t; T.calm(); const d = T.far; gotoMap('xikou', 39, 37); T.calm(); const e = T.wed(d); jiaS(); ok(jiaHis(d) && jiaZ(d) >= 0, '他家不算你家'); const z = jiaZ(d), bd = DEF[d].bed;
    T.at(23); T.run(120); ok(e.st === 's' && e.x === bd[0] && e.y === bd[1], '沒在自己床上睡');
    const door = BLD[z].doors.find(q => !q[2].inner); ok(lockFor(K(door[0], door[1])) === 0, '他家的門鎖著你'); const c = DIRS.map(([x, y]) => [bd[0] + x, bd[1] + y]).find(([x, y]) => ZN[K(x, y)] === z && !OB[K(x, y)]); P.x = c[0]; P.y = c[1]; P.tres = 0; trespassCheck(); ok(!P.tres, '在他家算擅闖');
    ok(talkOpts(e, 0).some(o => o.act === 'jia_sleep'), '他睡著時沒有「歇下」'); jiaSleep(); ok(S.home.rest.lv === 2 && hour() === 6, `在他家睡沒算在家睡 ${JSON.stringify(S.home.rest)}`);
    const J0 = jiaS(); T.run(70); ok(J0.m === day(), '在他家沒吃早飯'); lySet(d, 0); ok(lockFor(K(door[0], door[1])) >= 0 && !jiaMyZ(z), '分開了還算你家'); return F; });

  await run('守夜的人', () => { const F = [], ok = (c, m) => { if (!c) F.push(m); }, T = __t, d = 'zb_captain', s = HOME_BY.zb; gotoMap('zhenbei', s.sign[0], s.sign[1] + 2); T.calm(); P.gold = 9999; homeBuy('zb'); const e = T.wed(d); jiaS(); T.at(5); const q = jiaSpot(s); for (let i = 0; i < 170 && !(e.x === q[0] && e.y === q[1]); i++) T.run(2);
    ok(e.x === q[0] && e.y === q[1] && e.st === 'n', `下了值沒回家 ${e.x},${e.y} ${e.st}`); const c = homeCells(s, 'in').find(([x, y]) => !OB[K(x, y)] && !entAt(x, y)); P.x = c[0]; P.y = c[1]; jiaS().at = S.t; jiaS().m = jiaS().e = 0; T.run(10); ok(jiaS().m === day() && jiaS().e === day(), '下值回來沒一起吃飯'); P.x = s.sign[0]; P.y = s.sign[1] + 2; T.run(200); ok(e.st === 's' && homeIn(s, e.x, e.y), '白天沒在家睡'); T.run(480); ok(!homeIn(s, e.x, e.y) && mdist(e, { x: 56, y: 2 }) < 12, `夜裡沒去守 ${e.x},${e.y}`); delete S.home.s.zb; homeSync(); return F; });

  await run('同行', () => { const F = [], ok = (c, m) => { if (!c) F.push(m); }, T = __t; T.calm(); const d = T.far; gotoMap('xikou', 39, 37); T.calm(); const e = T.wed(d); jiaS(); e.aff = 0; T.at(12); while (!yfFree(e)) S.t += 1440; e.st = 'n'; const J1 = jiaS(); J1.day = J1.tk = day();
    ok(yfCan(e) && yfWhy(e) === '', '配偶不能直接同行 ' + yfWhy(e)); P.x = e.x; P.y = e.y + 1; interactPanel(e); headDo('yf_ask'); ok(yfCur() === e, '邀了沒來'); headClose(); T.run(20); ok(mdist(e, P) <= 3, '沒跟著');
    const s = serialize(); delete YF_WHO[d]; delete YF_TALK[d]; loadState(s); ok(yfCur() && yfCur().def === d && YF_WHO[d], '同行中讀檔壞了'); T.run(10); ok(yfCard(d), '夥伴頁畫不出來');
    lyEnt(d); killEnt(yfCur(), null); const q = lyEnt(d); ok(q && !q.dead && !yfCur() && q.hurt >= day(), '同行撐不住沒回家'); while (S.ents.find(x => x.def === d).hurt >= day()) S.t += 1440;
    const w = lyEnt(d); while (!yfFree(w)) S.t += 1440; w.st = 'n'; jiaS().day = jiaS().tk = day(); yfJoin(w); lySet(d, 0); ok(!yfCur() && !YF_WHO[d] && !w.follow, '分開了還跟著'); ok(!yfCan(w), '分開了還邀得動'); return F; });

  await run('過節', () => { const F = [], ok = (c, m) => { if (!c) F.push(m); }, T = __t; if (mapId() !== 'wild') gotoMap('wild', 60, 46); T.calm(); ok(DEF.fz_daughter.map === 'fuzhao', '郁荇被當成灰窯原的人'); const d = 'hy_star_dep', e = T.wed(d), Fx = FLX.yuhui; S.t = Math.floor(S.t / 1440) * 1440; while (flDoy(S.t) !== flStart(Fx)) S.t += 1440; T.at(9); jiaS();
    ok(jiaFestOn(), '那天沒有節'); e.st = 'n'; e.x = DEF[d].pos[0]; e.y = DEF[d].pos[1]; const c = [[4, 6], [6, 4], [-6, 4], [5, 7], [0, 8], [8, 0]].map(([x, y]) => [e.x + x, e.y + y]).find(([x, y]) => passable(x, y) && !entAt(x, y) && BIN[K(x, y)] < 0 && findPath(e, e.x, e.y, x, y, 2000)); P.x = c[0]; P.y = c[1]; jiaS().at = S.t; jiaS().day = jiaS().tk = day();
    T.run(60); ok(mdist(e, P) === 1 && jiaS().fd === day(), `過節沒站到你旁邊 ${mdist(e, P)}`); ok(T.lg(new RegExp(JIA_FEST.join('|').replace(/[？?]/g, '.'))), '沒說那一句'); T.run(180); const J = jiaS(); ok(S.t >= J.fu, '陪個沒完'); return F; });

  await run('紀念日、按鈕', () => { const F = [], ok = (c, m) => { if (!c) F.push(m); }, T = __t; T.calm(); const e = T.wed(T.who); jiaS(); S.ly.since = day() - 120; const J = jiaS(); T.at(20); const s = T.inHome(), q = jiaSpot(s); e.x = q[0]; e.y = q[1]; e.st = 'n'; e.hurt = 0; lyAdd(T.who, -300); const c = DIRS.map(([x, y]) => [e.x + x, e.y + y]).find(([x, y]) => !OB[K(x, y)] && !entAt(x, y)); P.x = c[0]; P.y = c[1]; const p0 = lyPts(T.who), n = P.inv.reduce((a, i) => a + i.n, 0);
    interactPanel(e); ok(/成親滿 1 年/.test(HEAD.line) && lyPts(T.who) === p0 + 30 && P.inv.reduce((a, i) => a + i.n, 0) === n + 1, '紀念日沒過'); headClose(); interactPanel(e); ok(lyPts(T.who) === p0 + 30, '過了兩次'); ok(J.tk === day(), '說話沒記');
    const o = talkOpts(e, 0); ok(o.filter(x => /^jia/.test(x.act)).length === 1, '按鈕不是一顆'); headDo('jia'); ok(HEAD.sub === 6 && talkOpts(e, 6).some(x => x.act === 'jia_part'), '家事展不開'); headDo('jia_part'); ok(lySpouse(), '按一次就分了'); headDo('jia_part');
    ok(!lySpouse() && !S.jia && lyPts(T.who) === p0 + 30 - 300 && !lyFree(), '和離沒辦好'); P.x = s.sign[0]; P.y = s.sign[1] + 2; T.at(22); T.run(200); ok(!homeIn(s, e.x, e.y), '分開了還住你家'); ok(!talkOpts(e, 0).some(x => /^jia/.test(x.act)), '分開了還有家事'); return F; });

  await run('冷落', () => { const F = [], ok = (c, m) => { if (!c) F.push(m); }, T = __t; T.calm(); T.wed(T.who); const J = jiaS(); gotoMap('guandao', 60, 39); T.calm(); const p0 = lyPts(T.who); const go = (n) => { for (let i = 0; i < n; i++) { S.t += 1440; jiaStep(); } };
    go(14); ok(lyPts(T.who) === p0 && T.lg(/好些天沒跟你說上話/), '十四天就扣了、或沒提醒'); go(3); ok(lyPts(T.who) === p0 - 30, '沒有每天扣 10 ' + (p0 - lyPts(T.who))); lyAdd(T.who, 395 - lyPts(T.who)); go(9); ok(J.low === 9 && !T.lg(/話少了/), '太早提醒'); go(1); ok(T.lg(/話少了/), '沒先說一聲'); go(9); ok(lySpouse(), '不到二十天就分了'); go(1); ok(!lySpouse() && !S.jia && T.lg(/我們就到這裡吧/), '二十天沒提和離');
    // 好起來就不算
    T.wed(T.who); const K1 = jiaS(); lyAdd(T.who, -700); go(5); lyAdd(T.who, 300); S.jia.tk = day(); go(1); ok(K1.low === 0, '好起來了還在算'); return F; });

  await run('不會死、動手', () => { const F = [], ok = (c, m) => { if (!c) F.push(m); }, T = __t; gotoMap('wild', 60, 46); T.calm(); let e = T.wed(T.who); jiaS(); killEnt(e, null); ok(!e.dead && e.hurt >= day() && lySpouse(), '死了'); const h = S.hurt; knockDown(e, 'fight', 1); ok(!e.down, '倒在外面'); const g = S.npc.seats[T.who].p; seatLeave(T.who, 'death', 'plague'); ok(S.npc.seats[T.who].p === g && !e.dead, '病故找上他');
    lySet(T.who, 0); lySet(T.who, 1); killEnt(e, null); ok(!e.dead, '交往中的死了'); T.wed(T.who); e = lyEnt(T.who); e.hurt = 0; e.st = 'n'; hitOn(e, { mult: 1, label: '普攻' }); ok(!lySpouse() && lyPts(T.who) === 0 && !e.dead, '動手沒有歸零分開'); P.wanted = 0; return F; });

  await run('存讀檔、一週', () => { const F = [], ok = (c, m) => { if (!c) F.push(m); }, T = __t; T.calm(); npcDawn = () => {}; for (const e of S.ents) if (e.k !== 'mon') { e.st = 'n'; e.anger = 0; e.hurt = 0; } T.wed(T.who); jiaS(); const s0 = JSON.stringify(S.jia); loadState(serialize()); ok(JSON.stringify(S.jia) === s0 && lySpouse() === T.who, '存讀檔不一樣'); const s = HOME_BY.hy; P.x = s.sign[0]; P.y = s.sign[1] + 3; T.at(12);
    let stuck = 0, max = 0, last = '', miss = [], work = 0; const TRY = new Set(), S0 = stepTo; stepTo = function (e) { TRY.add(e); return S0.apply(this, arguments); };
    for (let i = 0; i < 7 * 720; i++) { TRY.clear(); T.keep(); if (S.arrest) S.arrest = null; passTime(2, { safe: 1 }); const e = lyEnt(T.who); S.jia.tk = day(); const c = e.x + ',' + e.y; stuck = TRY.has(e) && c === last ? stuck + 1 : 0; last = c; max = Math.max(max, stuck); const m = S.t % 1440; if (m === 120 && !(homeIn(s, e.x, e.y) && e.st === 's')) miss.push(day() + ':' + c + e.st); if (m === 600 && !homeIn(s, e.x, e.y)) work++; }
    stepTo = S0; ok(max < 30, `想走走不動 ${max} 拍`); ok(!miss.length, '半夜沒回床 ' + miss); ok(work >= 6, '白天沒去做事 ' + work); ok(serialize().length < 3e6, '存檔太大'); return F; });

  // 真按鍵（另開一局乾淨的）：走進家門吃早飯、走到他旁邊撞他、開「家事」、提和離只按一次再收回
  const c2 = await b.newContext({ viewport: { width: 1280, height: 800 } }), q = await c2.newPage(); q.setDefaultTimeout(60000);
  await q.addInitScript(() => { window.NO_TUT = 1; }); q.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await q.goto(url); await q.waitForFunction(() => typeof S !== 'undefined' && S && S.ents && typeof jiaStep === 'function');
  await q.evaluate(() => { closePanel(); SHL_TIME.weatherHere = () => 'clear'; const d = 'np_shigan'; LY_WHO[d] = LY_WHO[d] || { n: DEF[d].n }; S.ents = S.ents.filter(e => e.k !== 'mon'); if (S.pw) S.pw.list = [];
    P.gold = 5000; P.sat = 60; homeBuy('hy'); lySet(d, 3); lyAdd(d, 900); S.t = 2 * 1440 + 390; const s = HOME_BY.hy, e = lyEnt(d), c = jiaSpot(s); e.x = c[0]; e.y = c[1]; e.st = 'n'; const J = jiaS(); J.m = 0; J.at = S.t; J.g = J.tk = J.day = day(); P.x = s.x + 7; P.y = s.y + 8; UI.refresh(); });
  const shot = async (n) => { if (SHOT) { await q.waitForTimeout(700); await q.screenshot({ path: path.join(SHOT, n + '.png') }); } }, key = async (k) => { await q.keyboard.press(k); await q.waitForTimeout(350); };
  for (let i = 0; i < 4; i++) await key('ArrowUp');
  await shot('morn'); if (!await q.evaluate(() => S.jia.m === day() && P.sat > 65)) errs.push('真按鍵：進門沒有一起吃早飯');
  // 照找路的每一步按方向鍵，走到撞上他為止
  for (let i = 0; i < 25 && !await q.evaluate(() => !!HEAD); i++) { const k = await q.evaluate(() => { const e = lyEnt('np_shigan'), p = findPath(P, P.x, P.y, e.x, e.y, 3000), n = p && p.length ? p[p.length - 1] : K(e.x, e.y), dx = n % MW - P.x; return dx ? (dx > 0 ? 'ArrowRight' : 'ArrowLeft') : ((n / MW) | 0) > P.y ? 'ArrowDown' : 'ArrowUp'; }); await key(k); }
  for (let i = 0; i < 6 && await q.evaluate(() => headWait()); i++) await key('Space');
  await shot('talk'); const num = (a) => q.evaluate(a => (HEAD ? headActive(headRows()).findIndex(o => o.act === a) + 1 : 0) % 10, a), no = await num('jia');
  if (!no) errs.push('真按鍵：撞他沒開出「家事」');
  else { await key(String(no)); await shot('jia'); await key(String(await num('jia_part'))); await shot('part'); if (!await q.evaluate(() => HEAD && HEAD.sub === 6 && HEAD.atk === 1 && lySpouse())) errs.push('真按鍵：「家事」「和離」按不開'); await key('Escape'); await key('Escape'); if (!await q.evaluate(() => lySpouse() === 'np_shigan')) errs.push('收回了還是分開'); }
  console.log(errs.length ? 'FAIL\n' + errs.join('\n') : 'wedlife ok'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
