// V2-KB：押前線。行囊封存、發制式裝備、三波照舊版的日子與敵人、每波前補滿、打起來不能退、一天兩餐、同袍死了隔天多一座新墳、
// 期滿放人通緝歸零、留下入伍；逃離前線成逃犯、再被捕判斬；死在前線是結局。用法：node v2/tests/front.js [截圖資料夾]
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const SHOT = process.argv[2];
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: SHOT ? 2 : 1 });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents);
  const shot = async (n) => { if (!SHOT) return; await p.waitForTimeout(500); await p.screenshot({ path: `${SHOT}/${n}.png` }); };
  const fails = [], outs = {};
  const run = async (fn, arg) => { const r = await p.evaluate(fn, arg); fails.push(...r.fail); Object.assign(outs, r.out || {}); return r; };
  await p.evaluate(() => {
    window.at = (h, d) => { S.t = ((d || 4) - 1) * 1440 + h * 60; SHL_TIME._force({ wx: 'clear' }); };
    // 押來前線：重罪押前線，等到待決期滿
    window.toFront = () => {
      newGame(); closePanel(); at(10); P.x = 90; P.y = 25; P.law = null; S.rep = {}; P.hp = maxHp(); P.sat = 90; P.gold = 77;
      const s = lawSt(); s.w = 40; s.felony = true; s.charges = ['kill_innocent']; P.wanted = 4; lawArrest({});
      for (let n = 0; n < 20 && mapId() !== 'front'; n++) jailWait(true);
      closePanel(); return lawSt().front;
    };
    window.killWave = () => { for (const e of S.ents) if (e.fw && !e.dead) killEnt(e, P); MAPS.front.tick({}); };
    window.FRONT_DIE = 0;
  });

  // 1. 押到前線：新地圖、行囊封存、發短刃木盾皮甲與四瓶金創藥、六個同袍、伍長與醫官、看不到出口
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const F = toFront();
    out.arrive = { map: mapId(), t: S.t, days: F && F.days, waves: F && F.waves.map(w => [Math.floor(w / 1440) - F.d0 + 2, (w % 1440) / 60]) };
    ok(mapId() === 'front' && F && F.days === 10, '沒押到前線');
    ok(out.arrive.waves.map(w => w.join(':')).join() === '3:17,6:17,9:17', '三波的日子不對 ' + JSON.stringify(out.arrive.waves));
    ok(['blade_short', 'buckler', 'leather'].every(id => Object.values(P.eq).includes(id)) && P.inv.find(i => i.id === 'pot_hp' && i.fr).n === 4, '制式裝備不對');
    ok(F.stash.inv.some(i => i.id === 'pick') && !P.inv.some(i => i.id === 'pick'), '行囊沒封存');
    ok(S.ents.filter(e => DEF[e.def] && DEF[e.def].frm).length === 6 && S.ents.some(e => e.def === 'fr_wu') && S.ents.some(e => e.def === 'fr_med'), '營裡的人不對');
    ok(!(MAPS.front.exits || []).length && OB[K(55, 2)] === O.FR_MIST && GR[K(55, 20)] === G.FRTRENCH && passable(55, 20) && OB[K(55, 24)] === 0 && OB[K(54, 24)] === O.FR_PALI, '地圖的擺設不對');
    // 制式裝備丟不掉
    const i = P.inv.findIndex(x => x.fr); dropItem(i); ok(P.inv[i] && P.inv[i].fr, '制式裝備丟掉了');
    // 一天兩餐（08:00）
    at(7, day()); F.hk = Math.floor(S.t / 60); P.sat = 30; frontWait(true); ok(hour() === 8 && P.sat >= 60, '沒有軍糧 ' + hour() + ' ' + P.sat);
    P.x = 55; P.y = 34; unstick(); UI.refresh();
    return { fail, out };
  });
  await shot('前線全景_營地');
  await p.evaluate(() => { P.x = 57; P.y = 10; unstick(); UI.refresh(); });
  await shot('前線全景_霧牆與拒馬');

  // 2. 第一波：黃昏前；打起來前補滿、人跳進壕溝、怪不回窩、等不了、逃不了
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const F = lawSt().front; S.t = F.waves[0] - 50; F.hk = Math.floor(S.t / 60); P.x = 55; P.y = 22; unstick(); P.hp = 20; UI.refresh();
    return { fail, out };
  });
  await shot('前線_開打之前');
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const F = lawSt().front; frontWait(true);
    const foes = S.ents.filter(e => e.fw && !e.dead);
    out.wave1 = foes.map(e => e.mon);
    ok(F.on && foes.map(e => e.mon).sort().join() === 'corpse,corpse' && P.hp === maxHp() && P.x === FR_POST[0] && P.y === FR_POST[1], '第一波不對 ' + out.wave1);
    const t0 = S.t; frontWait(true); ok(S.t === t0, '打起來還能等');
    frontDesert(); ok(lawSt().front === F, '打起來還能逃');
    P.y = 40; const e = foes[0]; e.seen = 0; monTurn(e); ok(e.aw && !e.ret, '怪放棄回窩了');
    P.y = 20; killWave();
    ok(!F.on && F.next === 1 && F.dying, '打完沒有同袍倒下');
    out.dying = F.dying;
    return { fail, out };
  });
  // 3. 隔天清晨：少一個人、多一座新墳
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const F = lawSt().front, id = F.dying; frontWait(true); let n = 0;
    while (F.dying && n++ < 30) frontWait(true);
    const g = F.graves[0];
    out.grave = g;
    ok(!F.dying && g && !S.ents.some(e => e.def === id) && OB[K(g.x, FR_GRAVE_Y)] === O.FR_GRAVE && OVAR[K(g.x, FR_GRAVE_Y)] === 2 && F.mates.length === 5, '沒有新墳或人還在');
    P.x = g.x; P.y = FR_GRAVE_Y - 1; unstick(); UI.refresh();
    return { fail, out };
  });
  await shot('前線_同袍的新墳');
  // 4. 第二、三波（第二波遠征亡卒＋窯屍、第三波紅霧妖＋遠征亡卒）、期滿放人、通緝歸零、拿回行囊、伍長問去留
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const F = lawSt().front; out.waves = [];
    for (let n = 0; n < 80 && !F.done && !S.over; n++) {
      frontWait(true);
      if (F.on) { out.waves.push(S.ents.filter(e => e.fw && !e.dead).map(e => e.mon).sort().join('+')); killWave(); }
      P.hp = maxHp();
    }
    ok(out.waves.join() === 'corpse+soldier_dead,soldier_dead+wraith', '後兩波的敵人不對 ' + out.waves);
    ok(F.done && !lawSt().case && lawSt().w === 0 && P.wanted === 0 && S.t >= F.end, '期滿沒放人或通緝沒歸零');
    ok(P.inv.some(i => i.id === 'pick') && !P.inv.some(i => i.fr) && PANEL && panelEl.textContent.includes('留下入伍'), '行囊沒還或沒問去留');
    out.graves = F.graves.length; out.mates = S.ents.filter(e => DEF[e.def] && DEF[e.def].frm).length;
    ok(out.graves >= 2 && out.mates === 6 - out.graves, '新墳和同袍數對不上');
    const w = S.ents.find(e => e.def === 'fr_wu'); P.x = w.x; P.y = w.y + 1; unstick(); UI.refresh();
    return { fail, out };
  });
  await shot('前線_期滿放人');
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    S.rep = { dawn: 12 }; P.karma = 0; PANEL.on.c('enlist');
    out.enlist = { map: mapId(), rank: S.mil && S.mil.rank, svc: S.mil && S.mil.svc };
    ok(mapId() === 'guandao' && !lawSt().front && S.mil.svc === 1 && S.mil.rank >= 1, '留下入伍沒入伍 ' + JSON.stringify(out.enlist));
    return { fail, out };
  });

  // 5. 逃離前線：成逃犯、行囊沒了、回到官道；再被捕判斬
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    toFront(); frontDesert();
    const s = lawSt(); out.desert = { map: mapId(), w: s.w, fug: s.fugitive };
    ok(mapId() === 'guandao' && s.fugitive && s.felony && s.w >= 50 && s.charges.includes('desert') && !s.front && !P.inv.some(i => i.id === 'pick'), '逃離前線不對');
    lawArrest({}); ok(s.case.verdict === 'death', '逃兵再被捕沒判斬 ' + s.case.verdict);
    closePanel();
    return { fail, out };
  });

  // 5b. V2-LB 雇來的同伴不跟進前線（舊版押前線沒有同伴）：留下來等，放回來在關外會合；合約到期的不等
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const go = (days) => {
      newGame(); closePanel(); at(10); P.x = 90; P.y = 25; P.law = null; S.rep = {}; P.hp = maxHp(); P.sat = 90; P.gold = 500;
      const e = S.ents.find(x => x.def === 'np_shigan'); hireMerc(e); e.mercUntil = S.t + days * 1440; placeNear(e, P.x + 1, P.y);
      const s = lawSt(); s.w = 40; s.felony = true; s.charges = ['kill_innocent']; P.wanted = 4; lawArrest({});
      for (let n = 0; n < 20 && mapId() !== 'front'; n++) jailWait(true);
      closePanel(); return e;
    };
    let e = go(30);
    ok(mapId() === 'front' && !S.ents.includes(e) && e.frWait && !e.follow, '雇來的同伴跟進了前線');
    frontLeave('home'); e = S.ents.find(x => x.def === 'np_shigan');
    out.pal = { map: mapId(), follow: e && e.follow, d: e && mdist(e, P) };
    ok(mapId() === 'guandao' && e && e.follow && !e.frWait && mdist(e, P) <= 4 && S.log.some(l => /一直等著你/.test(l.t || l)), '放回來同伴沒會合 ' + JSON.stringify(out.pal));
    e = go(30); e.mercUntil = S.t + 60; S.t += 120; frontLeave('home');
    ok(!e.follow && !e.frWait && !S.ents.includes(e) && S.log.some(l => /合約早就到期/.test(l.t || l)), '合約到期的同伴還跟上來');
    return { fail, out };
  });

  // 6. 死在前線：結局，同袍把你埋在墳排
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    toFront(); playerDie('窯屍');
    ok(S.over && S.over.end === 'front' && PANEL && PANEL.locked && /死於前線/.test(panelEl.textContent) && /墳/.test(panelEl.textContent), '死在前線不是結局');
    return { fail, out };
  });

  await b.close();
  console.log(JSON.stringify(outs));
  console.log('ERRS', errs);
  if (fails.length || errs.length) { console.log('FAIL', fails); process.exit(1); }
  console.log('front ok');
})();
