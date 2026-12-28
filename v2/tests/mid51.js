// V2-E1 中後期收尾（第 51 批）：node v2/tests/mid51.js（BASE=別的 index.html 可拿來跑改之前的）
// 每一條至少一個斷言；大賽各場真的點 ✕、骰寶真的點畫布；SHOTS=資料夾 另出對照圖
const { chromium } = require('playwright'), path = require('path');
const URL = 'file://' + (process.env.BASE || path.resolve(__dirname, '../index.html')), SHOTS = process.env.SHOTS;
(async () => {
  const b = await chromium.launch(), errs = []; let fails = 0;
  const ok = (c, m, x) => { console.log((c ? 'ok   ' : 'FAIL ') + m + (c || x === undefined ? '' : ' ' + JSON.stringify(x))); if (!c) fails++; };
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } }); p.setDefaultTimeout(300000);
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; window.STIR_OFF = true; window.EVT_OFF = true; window.CHAT_OFF = 1; });
  p.on('pageerror', e => errs.push(e.message)); await p.goto(URL, { timeout: 300000 }); await p.waitForFunction(() => typeof S !== 'undefined' && S && P && typeof childIs === 'function');
  const ev = (f, a) => p.evaluate(f, a), shot = async (n) => { if (SHOTS) { await p.waitForTimeout(400); await p.screenshot({ path: `${SHOTS}/${n}.png` }); } };
  await ev(() => { closePanel(); save = () => {}; newGame(); closePanel(); S.t = 5 * 1440 + 660;
    window.T = { fresh() { closePanel(); headClose(); newGame(); closePanel(); S.t = 5 * 1440 + 660; }, wx(w) { SHL_TIME._force({ wx: w }); WXT = -1; }, logs: (n) => S.log.slice(-n).map(l => l.t).join('｜') }; });
  let r;

  // 1. 大賽：各玩法按 ✕ 先問，認輸才算完、結果記下來、回不去重比；「繼續比」照舊比
  for (const [g, k] of [['hq', 'cupDuel'], ['jiaodi', 'cupDuel'], ['bingshi', 'cupDuel'], ['cric', 'cupDuel'], ['cock', 'cupDuel'], ['foot', 'cupRun'], ['race', 'cupRun']]) {
    r = await ev(([g, k]) => {
      T.fresh(); window.CAS_ANIM = true; const id = CUP_IDS.find(i => CUP[i].game === g), D = CUP[id], foes = D.foes.map((f, i) => Object.assign({ i }, f)); window.R1 = []; const done = (x) => R1.push(x);
      const c = { y: 0, cxh: 1, cxn: 0, E: [0, 'me', 1, 2], O: [], ch: null }, ctx = { D, c, r: 0, rn: '八強' };
      if (g === 'cric') { S.cr = S.cr || {}; const L = cnCric(); if (!L.length) L.push({ n: '黑頭', col: '#222', hd: '#a33', pw: 5, bt: 5, sp: 5, dan: 5 }); }
      if (g === 'cock') { P.gold = 500; ckBuy(); }
      if (g === 'race') S.mount = { own: 1, k: 'horse', n: '棗兒', map: mapId(), x: P.x, y: P.y, ride: 1, xr: xrNew('horse', '棗兒') };
      try { if (k === 'cupDuel') BX.G[g].cupDuel(foes[1], done, ctx); else BX.G[g].cupRun([foes[0], { me: 1, n: '你' }, foes[1], foes[2]], done, ctx); } catch (e) { return { err: e.message + e.stack.slice(0, 200) }; }
      return { id, open: !!PANEL, x: !!panelEl.querySelector('[data-act="close"]') };
    }, [g, k]);
    if (r.err || !r.open || !r.x) { ok(false, `大賽 ${g} 打得開、有 ✕`, r); continue; }
    await p.waitForTimeout(400); await p.click('#panel [data-act="close"]');
    const ask = await ev(() => ({ open: !!PANEL, t: panelEl.textContent, n: R1.length }));
    if (g === 'hq') await shot('e1_1_quit');
    await p.click('#panel [data-act="wjstay"]').catch(() => {}); const stay = await ev(() => ({ draw: BCUA.cup ? PANEL.draw === cuDraw : true, open: !!PANEL, t: /現在離場算認輸/.test(panelEl.textContent), n: R1.length }));
    await p.mouse.click(8, 400);   // 點面板外面也一樣
    const ask2 = await ev(() => ({ open: !!PANEL, t: /現在離場算認輸/.test(panelEl.textContent) }));
    await p.click('#panel [data-act="wjquit"]').catch(() => {}); r = await ev((k) => ({ open: !!PANEL, R: R1, lose: k === 'cupDuel' ? R1[0] === false : Array.isArray(R1[0]) && R1[0].length === 4 && R1[0][3] === 1 }), k);
    ok(ask.open && /現在離場算認輸/.test(ask.t) && !ask.n && stay.open && stay.draw && !stay.t && !stay.n && ask2.open && ask2.t && !r.open && r.R.length === 1 && r.lose, `大賽 ${g}：✕ 與點外面先問，認輸記一次輸`, { ask, stay, ask2, r });
    await ev(() => { window.CAS_ANIM = false; });
  }
  // 真的走一次酒王會：認輸之後榜上記輸，不能重比
  r = await ev(() => {
    T.fresh(); gotoMap('wild', 93, 26); P.gold = 300; let c = cupGo('jw', 'post'); mapTick({}); cupSign('jw'); c = cupGo('jw', 0); mapTick({}); const D = CUP.jw, t = cupTurn(D);
    P.x = 97; P.y = 17; interactObj(97, 16); const a = !!PANEL; PANEL.on.go(); panelEl.querySelector('[data-act="close"]').click(); const q = !!panelEl.querySelector('[data-act="wjquit"]'); panelEl.querySelector('[data-act="wjquit"]').click();
    const again = cupTurn(D); return { a, t: !!t, q, W: c.W[0][0], again, log: T.logs(4) };
  });
  ok(r.a && r.t && r.q && r.W !== 0 && r.W !== null && r.again === null && /半途離場/.test(r.log) && /輸給了/.test(r.log), '酒王會按 ✕ 認輸：排表記對手贏、不能重比', r);

  // 9. 划拳：碗照對手的碗數；按鈕不標數字
  r = await ev(() => {
    T.fresh(); const D = CUP.jw, out = {}, bow = [eeBowlS(0), eeBowlS(1)];
    for (const s of [2, 5, 9]) { BX.G.hq.cupDuel(Object.assign({}, D.foes[1], { s }), () => {}, { D, c: { y: 0 }, r: 0, rn: '八強' }); let n = 0; const c = document.createElement('canvas'); c.width = 880; c.height = 280; const g = c.getContext('2d'), I0 = g.drawImage; g.drawImage = function (im) { if (bow.includes(im)) n++; return I0.apply(g, arguments); }; PANEL.draw(g, 880, 280, 1e6); out[s] = [n - 5, cupHqCap(s)]; }
    out.kbd = panelEl.querySelectorAll('.opt kbd').length; closePanel(); return out;
  });
  ok([2, 5, 9].every(s => r[s][0] === r[s][1]) && r.kbd === 0, '划拳：他面前的碗照他喝得下幾碗畫，按鈕沒有數字角標', r);

  // 2. 從軍：各種軍令的伙食錢（一天最多領兩件，所以一件換一天）、滿勤銀、一期總收入
  r = await ev(() => {
    T.fresh(); const o = { pay: {} }; gotoMap('guandao', 74, 27); milJoin(); facRep('dawn', 12);
    for (const op in MIL_OPS) { S.t += 1440; const g = P.gold; S.mil.ord = { op }; ordDone(op); o.pay[op] = P.gold - g; }
    const term = (ops) => { T.fresh(); milJoin(); facRep('dawn', 12); S.mil.orders = 1; milEnlist(); const X = S.mil, g0 = P.gold; let n = 0, full = 0; const s0 = X.since;
      for (let d = s0 + 1; d <= s0 + MIL.TERM; d++) { S.t = (d - 1) * 1440 + 420; X.md = d; milNewDay(d); if (isDuty(d)) { X.roll[d] = 1; const g = P.gold; wjmRoll(); full += P.gold - g; ordDone(ops[n % ops.length]); n++; } }
      const owed = X.owed; P.gold += owed; X.owed = 0; const due = X.due; if (due) milDischarge(); return { all: P.gold - g0, n, full, owed, due }; };
    o.mix = term(['patrol', 'night', 'tag', 'convoy', 'clear']); o.lo = term(['tag']); o.hi = term(['patrol']);
    // 斷一次就重算、一期最多兩回
    const X = S.mil; T.fresh(); milJoin(); S.mil.orders = 1; facRep('dawn', 12); milEnlist(); const Y = S.mil, g = P.gold; for (let i = 0; i < 4; i++) wjmRoll(); missDuty('昨天當值沒到校場點卯'); for (let i = 0; i < 4; i++) wjmRoll(); o.brk = P.gold - g; for (let i = 0; i < 20; i++) wjmRoll(); o.cap = P.gold - g; void X; void Y;
    return o;
  });
  console.log('從軍一期', JSON.stringify(r));
  ok(r.pay.tag === 8 && r.pay.night === 10 && r.pay.clear === 10 && r.pay.patrol === 15 && r.pay.convoy === 15, '每件軍令補伙食錢 8／10／15 兩', r.pay);
  ok(r.mix.all >= 200 && r.mix.all <= 260 && r.brk === 0 && r.cap === 40, '兵卒一期 200–260 兩；點卯斷了重算、一期最多兩回', r);

  // 3、4. 軍令牌：有名字、點一下不領、再點才領；升階條件全列、做到的打勾
  await ev(() => { T.fresh(); gotoMap('guandao', 74, 27); milJoin(); facRep('dawn', 30); S.mil.orders = 1; milEnlist(); milBoard(); });
  const nm = await ev(() => [...panelEl.querySelectorAll('.wjm-ops small')].map(x => x.textContent).join());
  await p.click('#panel [data-act="op"][data-arg="tag"]'); const once = await ev(() => ({ ord: !!S.mil.ord, t: panelEl.querySelector('.gbar').textContent })); await shot('e1_3_board');
  await p.click('#panel [data-act="op"][data-arg="tag"]'); r = await ev(() => S.mil.ord && S.mil.ord.op);
  ok(nm === '巡官道,守夜,押軍需,收屍還牌,清窟' && !once.ord && /收屍還牌/.test(once.t) && /8 兩/.test(once.t) && r === 'tag', '軍令牌：圖示有名字，點一次看內容與報酬，再點才領', { nm, once, r });
  await ev(() => milPanel({ def: 'px_bai' })); await shot('e1_4_gate');
  r = await ev(() => [...panelEl.querySelectorAll('.wjm-gate span')].map(x => x.textContent));
  ok(r.length === 3 && /^✓ 破曉聲望 25/.test(r[0]) && /^✗ 服滿 1 期/.test(r[1]) && /^✗ 守線/.test(r[2]), '升伍長：三個條件都寫，做到的打勾', r);

  // 8. 押軍需、巡官道：每個路標走得到
  r = await ev(() => { T.fresh(); gotoMap('guandao', 74, 27); const bad = [], walk = (n, a, L) => { for (const [x, y] of L) { const w = findPath(null, a[0], a[1], x, y, 20000); if (!passable(x, y) || !w) bad.push([n, x, y]); a = [x, y]; } }; walk('押軍需', [75, 24], CART_WP); walk('巡官道', [74, 28], PATROL_PTS); return bad; });
  ok(!r.length, '押軍需、巡官道的路標都走得到', r);

  // 5. 種族：閒話看情境與熟不熟、孩子不說、同族不說、人族不多話；本族地方招呼不同
  r = await ev(() => {
    T.fresh(); const o = {}, e = S.ents.find(x => x.k === 'npc' && !childIs(x) && !lnMute(x) && !DEF[x.def].race && lnResident(x)), kid = S.ents.find(x => x.k === 'npc' && childIs(x)), has = (L, B) => L.some(x => Object.values(B).flat().includes(x.raw));
    e.aff = 0; o.human = Object.values(WJM_SAY).some(B => has(lnLines(e, chatCtx()), B)); o.miss = XI_IDS.filter(i => i !== 'human' && (!WJM_SAY[i] || Object.values(WJM_SAY[i]).flat().length < 4));
    o.none = XI_IDS.filter(i => i !== 'human').filter(i => { xiSet(i); return !has(lnLines(e, chatCtx()), WJM_SAY[i]); });
    const sit = (id, set, k) => { xiSet(id); set(); return WJM_SAY[id][k].every(s => wjmSay(e, chatCtx()).includes(s)); };
    o.rain = sit('yumin', () => { gotoMap('wild', 60, 40); T.wx('rain'); }, 'rain'); T.wx('clear'); o.dry = !WJM_SAY.yumin.rain.some(s => wjmSay(e, chatCtx()).includes(s));
    o.cold = sit('yanhuo', () => { S.t = 3 * SHL_DATA.TIME.SEASON_DAYS * 1440 + 660; }, 'cold'); S.t = 5 * 1440 + 660; o.load = sit('kuafu', () => { addItem('ore_fe', 200); }, 'load'); takeItems('ore_fe', 200); o.night = sit('fox', () => { S.t = 5 * 1440 + 1380; }, 'night'); S.t = 5 * 1440 + 660;
    o.ride = sit('baimin', () => { S.mount = { own: 1, k: 'horse', n: '棗兒', map: mapId(), x: P.x, y: P.y, ride: 1 }; }, 'ride'); S.mount = null; o.gear = sit('qigong', () => { addItem('qg_gear', 1); }, 'gear'); o.wild = sit('maomin', () => { P.x = 12; P.y = 40; }, 'wild');
    e.aff = 40; o.warm = WJM_SAY.maomin.warm.every(s => wjmSay(e, chatCtx()).includes(s)) && !WJM_SAY.maomin.any.some(s => wjmSay(e, chatCtx()).includes(s)); e.aff = 0;
    o.kid = kid ? has(lnLines(kid, chatCtx()), WJM_SAY.maomin) : false; e.race = 'maomin'; o.kin = has(lnLines(e, chatCtx()), WJM_SAY.maomin); delete e.race;
    let last = '', rep = 0; for (let i = 0; i < 60; i++) { S.t += 200; lnS().said = {}; const L = lnLines(e, chatCtx()).filter(x => Object.values(WJM_SAY.maomin).flat().includes(x.raw)); const x = L[0]; if (x) { if (x.raw === last) rep++; last = x.raw; lnSaid(e, x); } } o.rep = rep;
    o.long = Object.values(WJM_SAY).flatMap(B => Object.values(B).flat()).filter(s => s.length > LN.MAX);
    // 招呼
    S.t = 9 * 1440 + 660; gotoMap('qingqiu', 45, 23); xiSet('fox'); const q = S.ents.find(x => x.k === 'npc' && !childIs(x) && !lnMute(x) && x.st !== 's' && raceOf(x) === 'fox'); q.xiM = 1; const hi = (g) => WJM_HOME.fox.some(s => g.startsWith(s)); o.home = hi(greetLine(q)); o.home2 = hi(greetLine(q)); delete q.wjH; xiSet('kuafu'); q.xiM = 1; o.away = hi(greetLine(q)); return o;
  });
  ok(!r.human && !r.miss.length && !r.none.length && r.rain && r.dry && r.cold && r.load && r.night && r.ride && r.gear && r.wild && r.warm && !r.kid && !r.kin && !r.rep && !r.long.length && r.home && !r.home2 && !r.away, '種族的閒話照情境、熟人換說法、不連著同一句；本族地方招呼不同', r);

  // 6. 開局：每族量得到；小東西只給一次；舊存檔讀得動
  r = await ev(() => {
    const o = {}, near = (v) => Math.round(v * 1000) / 1000; for (const id of XI_IDS) { T.fresh(); T.wx('clear'); P.race = id; newGame(); closePanel(); T.wx('clear'); o[id] = { race: raceOf(P), rope: countItem('zq_lasso'), bean: countItem('soybean'), snare: countItem('qg_snare') }; P.cold = 45; o[id].coldFat = (coldStage().fx || {}).fatMult || 1; P.cold = 70; o[id].cold2 = coldStage().id; P.cold = 0; P.x = 12; P.y = 40; o[id].rec = near(sleepInfo().rec); elOn(P, 'wet', null, { quiet: 1 }); o[id].wet = near(sickFx().pace); P.eq.head = 'zd_suoyi'; o[id].hat = near(sickFx().pace); P.eq.head = null; delete P.el; }
    xiSet('baimin'); const n0 = countItem('zq_lasso'); wjmGift(); wjmGift(); o.once = countItem('zq_lasso') - n0; const s = JSON.parse(serialize()); delete s.player.wjG; const n1 = s.player.inv.length; o.old = loadState(JSON.stringify(s)) && P.inv.length === n1; delete P.race; P.x = 12; return o;
  });
  console.log('種族開局', JSON.stringify(r));
  ok(r.yumin.wet === .963 && r.yumin.hat === 1.1 && r.baimin.rope === 1 && r.baimin.bean === 3 && r.qigong.snare === 1 && r.yanhuo.coldFat === 1 && r.human.coldFat === 1.2 && r.yanhuo.cold2 === 'shiver' && Math.abs(r.maomin.rec / r.human.rec - 2.4) < .01 && r.once <= 1 && r.old, '開局差別：羽民濕了慢一半的一半、戴斗笠不慢；四族各多一樣', r);
  await ev(() => { T.fresh(); xiPanel(() => {}); PANEL.on.set.call(PANEL, 'yumin'); renderPanel(); }); await shot('e1_6_race'); await ev(() => { PANEL.on.set.call(PANEL, 'qigong'); PANEL.on.ok.call(PANEL); closePanel(); }); r = await ev(() => [P.race, countItem('qg_snare')]); ok(r[0] === 'qigong' && r[1] === 1, '選族時拿到', r);

  // 7. 夜哨那類：說明寫按 F、記號排在包袱前面
  r = await ev(() => { T.fresh(); const n = Object.values(FQ_T).filter(t => t.ye && t.ye.k === 'watch').map(t => t.note); gotoMap('wild', 60, 40); P.x = 60; P.y = 40; const D = DIRS.map(([x, y]) => K(P.x + x, P.y + y)); for (const k of D) { OB[k] = 0; } S.ents = []; S.quests.push({ id: 'fqx', kind: 'fq', fq: Object.keys(FQ_T).find(k => FQ_T[k].ye && FQ_T[k].ye.k === 'watch'), f: 'dawn', status: 'active', title: '夜哨', need: 1, prog: 0, due: 99, t: { at: { m: 'wild', x: P.x + DIRS[3][0], y: P.y + DIRS[3][1], n: 'x', fix: 1 } } });
    OB[D[0]] = O.BOARD; OB[D[3]] = O.FQ_MARK; const h = hintText(); return { n: n.length, bad: n.filter(t => !/按 F 躲好/.test(t)), h }; });
  ok(r.n > 0 && !r.bad.length && /F 面前：差事的地方/.test(r.h), '躲著盯的差事寫明按 F；提示列先寫記號', r);

  // 10. 餌：近處有吃這樣的，背包才多「放下引牠」，放一份
  r = await ev(() => { T.fresh(); gotoMap('wild', 60, 40); P.x = 60; P.y = 40; const lab = () => itemActs(P.inv.find(i => i.id === 'soybean')).map(a => a[1]).includes('放下引牠'), e = Object.assign(mkMon('zq_yema', 66, 40, 'zz'), { zq: 'yema' }); S.ents = [e]; addItem('soybean', 4); const o = { near: lab() }; e.x = 90; o.far = lab(); e.x = 66; o.meat = itemActs({ id: 'bread', n: 1 }).some(a => a[0] === 'bait');
    invPanel(); PANEL.sel = invKey(P.inv.find(i => i.id === 'soybean')); renderPanel(); o.btn = !!panelEl.querySelector('[data-act="bait"]'); return o; });
  await shot('e1_10_bait'); await p.click('#panel [data-act="bait"]'); r = Object.assign(r, await ev(() => ({ left: countItem('soybean'), g: S.gitems.filter(g => g.id === 'soybean').reduce((a, g) => a + g.n, 0), shut: !PANEL })));
  ok(r.near && !r.far && !r.meat && r.btn && r.left === 3 && r.g === 1 && r.shut, '背包「放下引牠」：12 格內才有，放一份不是整疊', r);

  // 11. 第一塊礦
  r = await ev(() => { T.fresh(); const o = {}, J = Object.values(GDATA.MILE || {}).concat(), f = () => wjmMined(); void J; o.a = f(); gainProf('kuang', 2); gv().yard[0].dug = 1; o.dig = f(); gatherYield({ kind: 'ore', item: 'ore_fe' }); o.ore = f(); T.fresh(); gainProf('kuang', 7); o.old = f(); return o; });
  ok(!r.a && !r.dig && r.ore && r.old, '挖墳不算挖出第一塊礦；真的挖到才算，舊存檔照舊', r);

  // 12. 對人不寫「牠」
  r = await ev(() => { T.fresh(); gotoMap('wild', 60, 40); const e = Object.assign(mkMon('bandit', 61, 40, 'b1'), { st: 'i', guard: 1, hp: 999 }); S.ents = [e]; P.x = 60; P.y = 40; S.log.length = 0; for (let i = 0; i < 12; i++) { e.guard = 1; e.hp = 999; P.hp = maxHp(); strike(e, { mult: 1, label: '普攻' }); } return { t: S.log.filter(l => /架著防禦/.test(l.t)).length, bad: S.log.filter(l => /牠/.test(l.t)).map(l => l.t), w: Object.values(INTENT_WORD).filter(t => /牠/.test(t)) }; }).catch(e => ({ err: e.message }));
  ok(!r.err && r.t > 0 && !r.bad.length && !r.w.length, '打強盜的訊息與意圖沒有「牠」', r);

  // 13. 剛馴的：三天內打八折、會鬧脾氣，之後恢復；買的馬不受影響
  r = await ev(() => { T.fresh(); gotoMap('wild', 60, 40); S.mount = null; S.log.length = 0; const e = { x: 60, y: 41 }; zqGain('yema', '風', e); const X = S.mount.xr; X.t = Object.keys(XR_TEMP).find(k => !XR_TEMP[k].balk && !XR_TEMP[k].night && !XR_TEMP[k].chase) || X.t; S.mount.ride = 1; const g = () => ['time', 'spd', 'cap', 'anim'].map(n => mtStat(n)), o = { said: /還沒養熟/.test(T.logs(5)), a: g(), bal: xrFear(X) }; o.tip = /還沒養熟/.test(TIPS.mount().now); S.t += 3 * 1440; o.b = g(); o.bal2 = xrFear(X); S.mount.xr = xrNew('horse', 'x'); o.buy = wjmRaw(S.mount.xr); return o; });
  ok(r.said && r.tip && Math.abs(r.a[1] / r.b[1] - .8) < .01 && Math.abs(r.a[0] / r.b[0] - 1.25) < .01 && Math.abs(r.a[2] / r.b[2] - .8) < .05 && r.bal && !r.bal2 && !r.buy, '剛馴的坐騎頭三天八折、鬧脾氣；三天後照舊', r);

  // 14. 骰寶點桌面；湊廿一三家坐著、有習慣、沒有孩子
  await ev(() => { T.fresh(); gotoMap('wild', 100, 19); P.gold = 100; S.t = 5 * 1440 + 1140; boxiOpen(Object.keys(BX.S).find(k => BX.S[k].map === 'wild' && BX.S[k].games.includes('sicbo')), 'sicbo'); }); await p.waitForTimeout(200);
  const tap = async (x, y) => { const q = await p.locator('#panel canvas.casv').boundingBox(); await p.mouse.click(q.x + x * q.width / 880, q.y + y * q.height / 280); return ev(() => BXA.pick); };
  r = [await tap(125, 95), await tap(755, 95), await tap(60 + 54.28 * 6 + 20, 222), await tap(440, 120)]; await shot('e1_14_sicbo');
  ok(r.join() === 'small,big,s10,s10', '骰寶：點桌上的小、大、10 點就押那裡，點空處不變', r);
  await ev(() => { closePanel(); T.fresh(); const D = CUP[CUP_IDS.find(i => CUP[i].game === 'sicbo')], c = { y: 0, E: [0, 'me', 1, 2], ch: { n: [100, 100, 100, 100], h: 0 }, O: [] }; cupS().cur[D.id] = c; cupChipPanel(D); }); await p.waitForTimeout(200);
  const tap2 = async (x, y) => { const q = await p.locator('#panel canvas.casv').boundingBox(); await p.mouse.click(q.x + x * q.width / 880, q.y + y * q.height / 340); return ev(() => CUPA.pick); };
  r = [await tap2(755, 95), await tap2(60 + 54.28 * 2 + 20, 172), await tap2(440, 300)]; ok(r.join() === 'big,s6,s6', '賭王會的骰寶桌面也點得到，點座位不變', r);
  r = await ev(() => { closePanel(); const o = { n: [], kid: 0, bets: {} }; for (let d = 0; d < 6; d++) { T.fresh(); gotoMap('guandao', 74, 27); S.black = Object.assign(S.black || {}, { intro: 1, n: 5, deals: 5 }); S.t = (5 + d) * 1440 + 1300; while (raidAt(nightOf(S.t)) !== null) S.t += 1440; dyTick(); dyMapSync(); casTick(); const c = casX(); o.n.push(c.seats.filter(s => s && casSeated(s)).length); for (const s of c.seats) { const e = casEnt(s); if (e && (childIs(e) || (DEF[e.def].look || {}).kid)) o.kid++; const B = o.bets[s.style] = o.bets[s.style] || [9, 0]; B[0] = Math.min(B[0], s.bet); B[1] = Math.max(B[1], s.bet); } o.t = wjmTable(); } o.ch = S.ents.filter(e => childIs(e)).every(e => !townGamblers([]).includes(e)); return o; }).catch(e => ({ err: e.message }));
  ok(!r.err && r.n.every(n => n === 3) && !r.kid && r.ch && /同桌三家/.test(r.t), '湊廿一：開門時三家都坐著，沒有孩子，說明照實寫', r);

  // 15. 門牌佈置；傷兵送多遠
  r = await ev(() => { T.fresh(); const s = HOME_SITES.find(q => q.map === 'wild'); P.gold = 5000; homeBuy(s.id); P.x = s.sign[0]; P.y = s.sign[1] + 1; tryMove(0, -1); const L = HEAD ? HEAD.opts.map(o => o.label) : []; const h = hintLine(objHint(K(s.sign[0], s.sign[1]))); HEAD && HEAD.opts.find(o => /佈置/.test(o.label)).fn(); const o = { L, h, ed: !!HM_ED, in: !!homeHere() }; homeEdit(0); return o; });
  ok(r.L.length === 2 && /佈置（P）/.test(r.L[1]) && r.ed && r.in && /佈置/.test(r.h), '自家門牌有「佈置（P）」，按了進屋開始佈置', r);
  r = await ev(() => { T.fresh(); const o = {}; const B = Object.values(FQ_B).filter(b => b.f === 'dawn' && MAPS[b.m]); for (const b of B) { if (!FQ_T.d_hurt.gen) continue; const t = JSON.parse(JSON.stringify(FQ_T.d_hurt.gen({ pick: (L) => L[0], r: () => 0, m: b.m }))), l = fqLocal(t, b.m), R = wjmFarRow({ o: { id: 'd_hurt', k: 'k1' } }, 'dawn', b, l); o[b.id] = R[0] && R[0][1]; } return o; });
  console.log('傷兵', JSON.stringify(r)); ok(Object.values(r).length > 1 && Object.values(r).every(t => /^到.+・.+，(約|不到)/.test(t)), '護送傷兵的牌上寫送到哪、多遠', r);

  ok(!errs.length, '頁面沒有錯誤', errs.slice(0, 5)); console.log(fails ? `FAIL ${fails} 條` : '全過'); await b.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.error('FAIL', e); process.exit(1); });
