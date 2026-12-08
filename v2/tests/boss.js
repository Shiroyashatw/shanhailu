// V2-GC：換人場面（考績、窯首推舉）與玩家當首領（窯首、百夫長）。用法：node v2/tests/boss.js [截圖資料夾]
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const shots = process.argv[2];
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  await p.waitForTimeout(500);
  const shot = async (name) => { if (shots) { await p.waitForTimeout(400); await p.screenshot({ path: path.join(shots, name) }); } };
  const ev = (fn, a) => p.evaluate(fn, a);
  const fail = [], out = {};
  const ok = (c, m) => { if (!c) fail.push(m); };

  // ---------- 窯首推舉：準備期報名、送禮、拉票、請人說話 ----------
  let r = await ev(() => {
    const o = {}, who = (id) => S.ents.find(x => x.def === id && !x.dead);
    newGame(); closePanel(); window.TIE_FORCE = { u: 0, seen: false, canvass: true };
    const g = gd('yaobang'); g.rank = 2; g.rep = 80; spS().g2 = 1; spS().vein = 4; fvState('huiyao').v = 30; P.gold = 300;
    for (const id of ['np_miner', 'np_shigan', 'np_yabo']) who(id).aff = 32;
    tyAddQ('np_shigan', 2, '測試');
    S.t = 203 * 1440 + 9 * 60;   // 第 204 天 09:00
    o.need = spNeed('yb_head'); o.open = spOpenEvents().map(spKey);
    const m = who('np_miner'); o.btn = WK_TALK.some(f => f(m).some(x => x.act === 'sp_exam'));
    const E = spOpenEvents().find(E => E.elect); WK_ON.sp_exam(m);
    o.cards = document.querySelectorAll('[data-testid="sp-cand"]').length;
    spJoin(E, 'me'); renderPanel(); o.cards2 = document.querySelectorAll('[data-testid="sp-cand"]').length;
    spSpeak(E, 'me'); spSpeak(E, 'me'); for (let i = 0; i < 6; i++) spGift(E, 'me'); spCanvass(E, 'me'); o.sp = spIv(E).sp.me;
    o.cs = spCands(E, 'yb_head').map(c => [c.k, c.n, c.s]); o.q = tyQ('np_shigan'); o.gold = P.gold; WK_ON.sp_exam(m);
    return o;
  });
  out.elect = r; ok(!r.need.length, '窯首的條件沒過：' + r.need); ok(r.open.includes('yaobang@205') && r.open.includes('hyboard@205'), '準備期的事件不對：' + r.open);
  ok(r.btn, '老礦工頭上沒有「窯首推舉」'); ok(r.cards >= 2 && r.cards2 === r.cards + 1, '候選人卡數不對：' + [r.cards, r.cards2]);
  ok(r.q === 1 && r.sp === 1 && r.gold === 240, '說話沒花人情（同一人只能說一次）、送禮沒花錢：' + [r.q, r.sp, r.gold]);
  const me = r.cs.find(c => c[0] === 'me'); ok(me && me[2] >= 50 && r.cs.every(c => c === me || c[2] < me[2]), '你的分數不夠：' + JSON.stringify(r.cs));
  await shot('boss_prep.png');

  // ---------- 推舉當天：10:00 窯工站到支持的人身後，12:00 宣布 ----------
  r = await ev(() => {
    const o = {}; closePanel(); S.t = 204 * 1440 + 9 * 60 + 50; P.x = 79; P.y = 27;
    for (let i = 0; i < 400 && hour() < 11; i++) passTime(2);
    const sc = S.seatp.scene; o.sc = sc && { elect: sc.elect, heads: sc.heads, n: sc.cs.map(c => c.n) };
    o.voters = S.ents.filter(e => /^yb_v/.test(e.def)).length;
    o.stand = sc ? sc.voters.filter(id => { const e = S.ents.find(x => x.def === id && !x.dead), q = sc.pins[id]; return e && mdist(e, { x: q[0], y: q[1] }) <= 1; }).length : 0;
    o.hyDone = S.seatp.done.includes('hyboard@205');
    if (sc) { P.x = sc.me[0]; P.y = sc.me[1] + 6; }
    return o;
  });
  out.scene = r; ok(r.sc && r.sc.elect && r.sc.heads.length === r.sc.n.length, '推舉的場面沒開：' + JSON.stringify(r.sc));
  ok(r.voters >= 6 && r.stand >= 4, '窯工沒站到候選人身後：' + [r.voters, r.stand]); ok(!r.hyDone, '鎮衙考績 10 點就揭曉了');
  await shot('boss_elect.png');
  r = await ev(() => {
    const o = {}; for (let i = 0; i < 200 && hour() < 12; i++) passTime(2); passTime(2);
    o.lead = spLead(); o.hyDone = S.seatp.done.includes('hyboard@205'); o.logs = S.log.slice(-30).map(l => l.t).filter(t => /【/.test(t));
    o.chron = S.npc.chron.some(c => c.n === P.name && c.ev === 'appoint'); o.tag = stirTags().includes('窯首');
    for (let i = 0; i < 200 && hour() < 14; i++) passTime(2); passTime(2); o.end = !S.seatp.scene;
    return o;
  });
  out.won = r; ok(r.lead === 'yb_head', '你沒當上窯首'); ok(r.hyDone && r.logs.some(t => /灰窯/.test(t) || /考績/.test(t)), '同一天的鎮衙考績沒揭曉：' + r.logs);
  ok(r.chron && r.tag, '世間誌或左上沒寫你上任'); ok(r.end, '14:00 沒散場');

  // ---------- 窯首在任：礦價、規費（一季一次）、議事、十日結算、支持度不足下台 ----------
  r = await ev(() => {
    const o = {}, X = spS(); spPanel(); o.cards = ['ore', 'dues'].map(k => document.querySelectorAll(`[data-testid="sp-cards-${k}"] .tycard`).length);
    spSetPol('ore', 'high'); spSetPol('dues', 'high'); const l0 = S.log.length; spSetPol('ore', 'low'); o.once = X.ore === 'high' && S.log.slice(l0).length > 0;
    X.task = { k: 'tax', due: 999, done: 1 }; closePanel(); P.x = YB_CHAIR[0]; P.y = YB_CHAIR[1]; mapStepped(); o.visit = X.visit === day(); closePanel();
    const g0 = P.gold, s0 = X.sup; for (let i = 0; i < 12 && X.seat; i++) { S.t += 1440; P.x = 79; P.y = 27; spLeadTick(); dawn(); }
    o.dues = P.gold - g0; o.sup = [s0, X.sup];
    X.sup = 20; const n = X.next; S.t = (n - 1) * 1440 + 360; spLeadTick(); dawn(); o.lost = !X.seat && X.cool > day(); o.why = S.npc.chron.slice(-1)[0];
    o.need = spNeed('yb_head');
    return o;
  });
  out.lead = r;
  if (shots) { await ev(() => { closePanel(); window.TIE_FORCE = { u: 0 }; const X = spS(); Object.assign(X, { seat: 'yb_head', sup: 55, since: day(), visit: day(), here: day(), next: day() + 10, task: { k: 'tax', due: day() + 5 }, pols: {} }); spPanel(); }); await shot('boss_panel.png'); await ev(() => { closePanel(); spLose('quit', 1); }); } ok(r.cards[0] === 3 && r.cards[1] === 3, '政策卡不是三選一：' + r.cards); ok(r.once, '一季能改兩次礦價');
  ok(r.visit, '坐上窯首椅沒議事'); ok(r.dues === 40, '十日的規費不對：' + r.dues); ok(r.sup[1] === r.sup[0] - 1, '十日的支持度不對：' + r.sup);
  ok(r.lost && r.why.cause === 'lead_sup', '支持度不足沒下台：' + JSON.stringify(r.why)); ok(r.need.length > 0, '剛下台就能再參選');

  // ---------- 百夫長：韓厲死了，臨時考績；點將台點兵；吃公費被查兩次撤職 ----------
  r = await ev(() => {
    const o = {}, who = (id) => S.ents.find(x => x.def === id && !x.dead);
    newGame(); closePanel(); window.TIE_FORCE = { u: 0 }; exitGo(MAPS.wild.exits.find(e => e.to === 'guandao')); S.t = 39 * 1440 + 8 * 60; outBack(S.t); campSync();
    Object.assign(milS(), { svc: 1, f: 'dawn', rank: 3, tide3: 2, top: 3 }); S.rep = S.rep || {}; S.rep.dawn = 70; spS().r3 = 1; spS().clear = 2; fvState('duyin').v = 30;
    o.rel = ['np_huo', 'np_suanpan', 'np_wen', 'np_xiaoman'].filter(id => who(id) && (who(id).aff = 32));
    tyAddQ('np_huo', 2, '測試');
    o.need = spNeed('np_han');
    seatLeave('np_han', 'death', 'old'); o.tmp = spS().tmp.slice(); let E; while (!(E = spOpenEvents().find(E => E.tmp)) && day() < 60) { S.t += 1440; dawn(); }
    o.ev = E && [E.id, E.d, spVenue(E).map]; if (!E) return o;
    spJoin(E, 'me'); spSpeak(E, 'me'); spSpeak(E, 'me'); o.cs = spCands(E, 'np_han').map(c => [c.k, c.n, c.s]);
    while (day() < E.d) { S.t += 1440; dawn(); } S.t = (E.d - 1) * 1440 + 9 * 60 + 50; P.x = 75; P.y = 16;
    for (let i = 0; i < 200 && hour() < 11; i++) passTime(2); o.pins = S.seatp.scene && Object.keys(S.seatp.scene.pins).length;
    for (let i = 0; i < 200 && hour() < 12; i++) passTime(2); passTime(2);
    o.lead = spLead(); o.han = S.npc.chron.some(c => c.seat === NPC_BASE.np_han.role && c.n === P.name);
    return o;
  });
  out.dawn = r; ok(!r.need.length, '百夫長的條件沒過：' + r.need); ok(r.tmp.length === 1 && r.ev && r.ev[2] === 'guandao', '韓厲出缺沒有臨時考績：' + JSON.stringify(r.ev));
  ok(r.lead === 'np_han', '你沒當上百夫長：' + JSON.stringify(r.cs)); ok(r.han, '世間誌沒寫你接任百夫長');
  r = await ev(() => {
    const o = {}, X = spS(); S.t = day() * 1440 + 6 * 60 + 10; dawn(); milNewDay(day()); P.sat = 80;
    P.x = SP_DAIS[0]; P.y = SP_DAIS[1]; mapStepped(); o.visit = X.visit === day(); o.roll = !!milS().roll[day()];
    const ai = S.log.findIndex(l => /你當上了百夫長/.test(l.t)); o.noDuty = ai >= 0 && !S.log.slice(ai).some(l => /今天是當值日/.test(l.t)); return o;
  });
  out.dais = r; ok(r.visit && r.roll && r.noDuty, '點將台點兵不對：' + JSON.stringify(r));
  await shot('boss_dais.png');
  r = await ev(() => {
    const o = {}, X = spS(); closePanel(); X.fund = 'skim'; X.sup = 100; X.task = { k: 'pay', due: 999, done: 1 }; window.TIE_FORCE = { skim: true, exposeMe: false }; const w0 = lawSt().w, g0 = P.gold;
    for (let i = 0; i < 25 && X.seat; i++) { S.t += 1440; P.x = SP_DAIS[0]; P.y = SP_DAIS[1] + 2; X.visit = day(); spLeadTick(); dawn(); }
    o.fired = !X.seat; o.cause = S.npc.chron.slice(-1)[0].cause; o.caught = X.caught; o.w = lawSt().w - w0; o.gold = P.gold - g0;
    return o;
  });
  out.skim = r; ok(r.fired && r.cause === 'lead_fired' && r.caught === 2 && r.w > 0, '吃公費兩次被查沒撤職：' + JSON.stringify(r));

  console.log(JSON.stringify(out));
  await b.close();
  const all = fail.concat(errs);
  if (all.length) { console.log('FAIL\n' + all.join('\n')); process.exit(1); }
  console.log('OK');
})();
