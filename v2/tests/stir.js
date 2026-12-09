// V2-CD 鎮上的動靜：每件事強制開一次，走一條處理好的路、一條沒人管的路；節流與冷卻；結束後街上復原、南門走得到每一家店；
// 存檔讀檔留著事件。截圖存到 /tmp/v2cd/
const { chromium } = require('playwright');
const fs = require('fs');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
const SHOT = '/tmp/v2cd'; fs.mkdirSync(SHOT, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
  await p.addInitScript(() => { window.ACT_FAST = true; window.STIR_OFF = true; });
  const errs = [], fail = [], ok = (c, m) => { if (!c) fail.push(m); };
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForTimeout(500);
  const ev = (f, a) => p.evaluate(f, a);
  await ev(() => {
    closePanel(); S.ents = S.ents.filter(e => e.k !== 'mon'); S.t = 10 * 1440 + 10 * 60; P.gold = 500;
    window.ENDS = []; STIR_END.push((v, r) => ENDS.push(v.id + ':' + r));
    window.T = {
      reset() { P.sat = 80; P.hp = maxHp();   /* 整支測試不吃東西：偶爾餓死在後面幾段，鎮民就停住了 */ if (S.stir) for (const v of S.stir.ev.slice()) stirEnd(v, 'x'); S.stir = null; S.ents = S.ents.filter(e => !e.sev); stirSync(); ENDS.length = 0; window.STIR_ROLL = undefined; headClose(); },
      who: (v, def) => S.ents.find(e => e.sev === v.key && e.def === def && !e.dead),
      near(e) { for (const [dx, dy] of DIRS) { const x = e.x - dx, y = e.y - dy; if (passable(x, y) && !entAt(x, y)) { P.x = x; P.y = y; return true; } } return false; },
      // 撞他，按標籤符合 re 的那一顆；回傳按鈕上的字
      press(e, re) {
        for (const v of S.stir ? S.stir.ev : []) { const pn = STIR[v.id].pin; if (pn && pn[e.def] && v.id !== 'brawl' && !stPinned(e, v)) placeNear(e, pn[e.def][0], pn[e.def][1]); }   // 留住的人要走過去：測試裡直接當他走到了
        T.near(e); UI.interact(e); if (!HEAD) return 'nohead';
        const rows = HEAD.rows(), b = rows[0].find(o => re.test(o.label));
        if (!b) return 'nobtn:' + rows[0].map(o => o.label).join('|');
        if (b.dis) return 'dis:' + b.label;
        HEAD.on[b.act].call(HEAD); headClose(); return b.label;
      },
      obj(x, y, re) { ACT_AT = [x, y]; interactObj(x, y); if (!HEAD || HEAD.kind !== 'obj') return 'direct'; const o = HEAD.opts.find(o => re.test(o.label)); if (!o) return 'noopt'; headClose(); o.fn(); return o.label; },
      expire(v) { v.until = day() - 1; stirDawn(); },
      paths() {   // 南門內走到每一家店門口
        const bad = []; for (const b of BLD) for (const [x, y, d] of b.doors) { if (d.inner || (b.map && b.map !== mapId())) continue; if (!findPath(null, 83, 42, x, y + (y === b.y ? -1 : 1), 20000)) bad.push(b.id); }
        if (!findPath(null, 83, 44, 83, 56, 20000)) bad.push('road'); return bad;
      },
      clean: () => !S.ents.some(e => e.sev && !e.dead) && ST_KS.length === 0
    };
  });
  const R = {};

  // 每一件：處理好的路、沒人管的路
  R.refugee = await ev(() => {
    T.reset(); const v = stirStart('refugee'), r = T.who(v, 'stir_ref'), n = S.ents.filter(e => e.sev === v.key).length;
    const lab = T.press(r, /施粥/), f1 = ENDS.slice();
    T.reset(); const v2 = stirStart('refugee'); T.expire(v2);
    return { n, lab, f1, f2: ENDS.slice(), theftT: S.stir.x.theftT };
  });
  ok(R.refugee.n === 4 && R.refugee.f1.includes('refugee:ok') && R.refugee.f2.includes('refugee:neglect') && R.refugee.theftT > 0, 'refugee ' + JSON.stringify(R.refugee));

  R.theft = await ev(() => {
    T.reset(); const v = stirStart('theft'), w = T.who(v, 'stir_wit'), th = T.who(v, 'stir_thief'), hid0 = th.hid;
    window.STIR_ROLL = 0; const a = T.press(w, /問看見的人 \d+%/);
    window.STIR_ROLL = 1; const b1 = T.press(th, /拿下 \d+%/), fled = th.st;
    for (let i = 0; i < 6; i++) passTime(2, {});
    const away = mdist(th, P);
    window.STIR_ROLL = 0; const b2 = T.press(th, /拿下/);
    const f1 = ENDS.slice();
    T.reset(); const v2 = stirStart('theft'); const n0 = S.shops.hy_market.length; T.expire(v2);
    return { hid0, a, b1, fled, away, b2, f1, f2: ENDS.slice(), shelf: [n0, S.shops.hy_market.length] };
  });
  ok(R.theft.hid0 === 1 && /%/.test(R.theft.a) && R.theft.fled === 'f' && R.theft.f1.includes('theft:ok') && R.theft.f2.includes('theft:neglect') && R.theft.shelf[1] < R.theft.shelf[0], 'theft ' + JSON.stringify(R.theft));

  R.med = await ev(() => {
    T.reset(); const v = stirStart('med'), bz = stNpc('np_baizhu'); addItem('herb_zx', 6);
    const lab = T.press(bz, /止血草/), f1 = ENDS.slice();
    T.reset(); const v2 = stirStart('med'), bz2 = stNpc('np_baizhu'), p0 = buyPrice(bz2, 'pot_hp'); T.expire(v2);
    return { lab, f1, f2: ENDS.slice(), price: [p0, buyPrice(bz2, 'pot_hp')] };
  });
  ok(R.med.f1.includes('med:ok') && R.med.f2.includes('med:neglect') && R.med.price[1] > R.med.price[0], 'med ' + JSON.stringify(R.med));

  R.brawl = await ev(() => {
    T.reset(); S.t = day() * 1440 - 1440 + 17 * 60 - 2; const v = stirStart('brawl'); passTime(2, {});
    const br = T.who(v, 'stir_brawl'); window.STIR_ROLL = 0; const lab = T.press(br, /勸架 \d+%/), f1 = ENDS.slice();
    T.reset(); const v2 = stirStart('brawl'); v2.d.now = 1; passTime(2, {}); const n = S.ents.filter(e => e.sev === v2.key).length; passTime(182, { safe: 1 });
    return { lab, f1, n, f2: ENDS.slice() };
  });
  ok(/勸架 \d+%/.test(R.brawl.lab) && R.brawl.f1.includes('brawl:ok') && R.brawl.n >= 6 && R.brawl.f2.includes('brawl:neglect'), 'brawl ' + JSON.stringify(R.brawl));

  R.quack = await ev(() => {
    T.reset(); const v = stirStart('quack'), q = T.who(v, 'stir_quack'), stall = OB[K(79, 21)] === O.QSTALL;
    const buy = T.press(q, /買一帖/), has = countItem('quack_pill'); useItem(P.inv.findIndex(i => i.id === 'quack_pill')); const flour = /麵粉/.test(S.log.map(l => l.t).join(''));
    window.STIR_ROLL = 0; const lab = T.press(q, /揭穿 \d+%/), f1 = ENDS.slice();
    T.reset(); const v2 = stirStart('quack'); T.expire(v2);
    return { stall, buy, has, flour, lab, f1, f2: ENDS.slice(), gone: OB[K(79, 21)] !== O.QSTALL };
  });
  ok(R.quack.stall && R.quack.has === 1 && R.quack.flour && R.quack.f1.includes('quack:ok') && R.quack.f2.includes('quack:neglect') && R.quack.gone, 'quack ' + JSON.stringify(R.quack));

  R.boar = await ev(() => {
    T.reset(); const v = stirStart('boar'), bo = T.who(v, 'stir_boar'), fell = OB[K(77, 19)] === O.SFALL;
    window.STIR_ROLL = 0; const lab = T.press(bo, /打 \d+%/), f1 = ENDS.slice();
    // 引野豬：路上站著人（或野豬自己擋在前面）就換位，玩家實際上也是這樣過
    T.reset(); const v2 = stirStart('boar'), b2 = T.who(v2, 'stir_boar'); addItem('bread', 1); const l2 = T.press(b2, /引出城門/);
    for (let i = 0; i < 120 && b2.sr === 'follow' && !b2.dead; i++) { const pt = findPath(null, P.x, P.y, 83, 47, 20000); if (pt && pt.length) { const k = pt[pt.length - 1]; const blk = entAt(k % MW, (k / MW) | 0); if (blk) { blk.x = P.x; blk.y = P.y; } P.x = k % MW; P.y = (k / MW) | 0; } passTime(2, {}); }
    const f2 = ENDS.slice();
    T.reset(); const v3 = stirStart('boar'); T.expire(v3);
    return { fell, lab, f1, l2, f2, f3: ENDS.slice(), back: OB[K(77, 19)] === O.MSTALL };
  });
  ok(R.boar.fell && R.boar.f1.includes('boar:ok') && R.boar.f2.includes('boar:ok') && R.boar.f3.includes('boar:neglect') && R.boar.back, 'boar ' + JSON.stringify(R.boar));

  R.famine = await ev(() => {
    T.reset(); const qian = stNpc('np_qian'), p0 = buyPrice(qian, 'bread'); const v = stirStart('famine'), p1 = buyPrice(qian, 'bread'), clerk = stNpc('hy_clerk');
    addItem('bread', 10); const a = T.press(clerk, /交糧/), b2 = T.press(clerk, /交糧/), f1 = ENDS.slice();
    T.reset(); const v2 = stirStart('famine'); v2.born = day() - 4; stirDawn(); const weak = S.ents.filter(e => e.sev === v2.key && e.down).length; T.expire(v2);
    return { price: [p0, p1], a, b2, f1, weak, f2: ENDS.slice() };
  });
  ok(R.famine.price[1] > R.famine.price[0] && R.famine.f1.includes('famine:ok') && R.famine.weak === 2 && R.famine.f2.includes('famine:neglect'), 'famine ' + JSON.stringify(R.famine));

  R.corpse = await ev(() => {
    T.reset(); const v = stirStart('corpse'), dug = OB[K(57, 20)] === O.DUGUP;
    S.t = Math.floor(S.t / 1440) * 1440 + 1258; P.x = 84; P.y = 30; passTime(2, { safe: 1 });
    const mons = S.ents.filter(e => e.sev === v.key && e.k === 'mon' && !e.dead).length;
    const lab = T.obj(57, 20, /重埋/); const held1 = Object.keys(v.d.held).length, left1 = S.ents.filter(e => e.sev === v.key && e.k === 'mon' && !e.dead).length;
    S.t += 1440; const ya = stNpc('np_yabo'); const lab2 = T.press(ya, /守今晚/); const f1 = ENDS.slice();
    T.reset(); const v2 = stirStart('corpse'); T.expire(v2);
    return { dug, mons, lab, held1, left1, lab2, f1, f2: ENDS.slice() };
  });
  ok(R.corpse.dug && R.corpse.mons === 2 && R.corpse.held1 === 1 && R.corpse.left1 === 0 && R.corpse.f1.includes('corpse:ok') && R.corpse.f2.includes('corpse:neglect'), 'corpse ' + JSON.stringify(R.corpse));

  R.fire = await ev(() => {
    T.reset(); S.t = Math.floor(S.t / 1440) * 1440 + 8 * 60; const v = stirStart('fire'), goods = S.gitems.filter(g => g.stir === v.key).length;
    const w1 = T.obj(83, 24, /打一桶水/), wet = P._water; P.x = 71; P.y = 17; const pour = T.obj(71, 16, /x/), h1 = v.d.h;
    T.obj(83, 24, /打一桶水/); P.x = 71; P.y = 17; T.obj(71, 16, /x/); const f1 = ENDS.slice();
    T.reset(); S.t = Math.floor(S.t / 1440) * 1440 + 8 * 60; const v2 = stirStart('fire'); P.x = 84; P.y = 30;
    for (let i = 0; i < 12 && stOn('fire'); i++) passTime(60, { safe: 1 });
    const ruin = S.stir.x.ruin, open = isOpen('hy_market', Math.floor(S.t / 1440) * 1440 + 12 * 60), rub = OB[K(67, 16)] === O.RUBBLE, wallRub = OB[K(62, 12)] === O.RUBBLE && !passable(62, 12) && passable(67, 16);   // V2-KE：外牆燒成瓦礫照樣擋路，門那格走得過
    const bad0 = T.paths();
    for (let i = 0; i < 4; i++) { S.t = Math.floor(S.t / 1440 + 1) * 1440 + 358; passTime(2, { safe: 1 }); }
    return { goods, w1, wet, h1, f1, f2: ENDS.slice(), ruin: !!ruin, open, rub, wallRub, bad0, after: !S.stir.x.ruin && OB[K(67, 16)] === O.DOOR, open2: isOpen('hy_market', Math.floor(S.t / 1440) * 1440 + 12 * 60) };
  });
  ok(R.fire.goods >= 2 && R.fire.wet === 1 && R.fire.h1 === 0.5 && R.fire.f1.includes('fire:ok') && R.fire.f2.includes('fire:neglect') && R.fire.ruin && !R.fire.open && R.fire.rub && R.fire.wallRub && R.fire.after && R.fire.open2, 'fire ' + JSON.stringify(R.fire));

  R.typhoon = await ev(() => {
    T.reset(); window.STIR_OFF = false; window.STIR_ROLL = 1; const wd = TM.wdayOf(S.t);
    SHL_TIME._force({ ev: { kind: 'typhoon', phase: 'omen', omenStart: wd, strikeStart: wd + 1, strikeEnd: wd + 2, afterEnd: wd + 4 } }); stirDawn();
    const v = stOn('typhoon'), q = stNpc('np_qian'), lab = v && T.press(q, /釘窗/), f1 = ENDS.slice(), disc = S.stir.x.disc >= day();
    T.reset(); window.STIR_OFF = false; window.STIR_ROLL = 1; S.stir = null; stirDawn(); const on2 = !!stOn('typhoon');
    SHL_TIME._force({ ev: { kind: 'typhoon', phase: 'strike', omenStart: wd, strikeStart: wd, strikeEnd: wd + 2, afterEnd: wd + 4 } }); stirDawn();
    const f2 = ENDS.slice(); SHL_TIME._force(null); window.STIR_OFF = true;
    return { lab, f1, disc, on2, f2 };
  });
  ok(R.typhoon.f1.includes('typhoon:ok') && R.typhoon.disc && R.typhoon.on2 && R.typhoon.f2.includes('typhoon:neglect'), 'typhoon ' + JSON.stringify(R.typhoon));

  R.frost = await ev(() => {
    T.reset(); const v = stirStart('frost'), ps = S.ents.filter(e => e.sev === v.key && e.down); addItem('soup_qh', 3);
    const labs = ps.map(e => T.press(e, /驅寒湯/)); const f1 = ENDS.slice();
    T.reset(); const v2 = stirStart('frost'); T.expire(v2);
    return { n: ps.length, labs, f1, f2: ENDS.slice() };
  });
  ok(R.frost.n === 3 && R.frost.f1.includes('frost:ok') && R.frost.f2.includes('frost:neglect'), 'frost ' + JSON.stringify(R.frost));

  R.road = await ev(() => {
    T.reset(); const v = stirStart('road'), blocked = !passable(83, 50), detour = !!findPath(null, 83, 44, 83, 56, 20000);
    const no = T.obj(83, 50, /砍開/); headClose(); addItem('axe2h', 1); P.x = 83; P.y = 49; const lab = T.obj(83, 50, /砍開/); const f1 = ENDS.slice(), clear = passable(83, 50);
    T.reset(); const v2 = stirStart('road'); T.expire(v2);
    return { blocked, detour, no, lab, f1, clear, f2: ENDS.slice() };
  });
  ok(R.road.blocked && R.road.detour && R.road.no === 'direct' && R.road.f1.includes('road:ok') && R.road.clear && R.road.f2.includes('road:neglect'), 'road ' + JSON.stringify(R.road));

  R.lockdown = await ev(() => {
    T.reset(); window.STIR_OFF = false; window.STIR_ROLL = 1; const wd = TM.wdayOf(S.t);
    SHL_TIME._force({ ev: { kind: 'redmist', phase: 'strike', omenStart: wd - 1, strikeStart: wd, strikeEnd: wd + 2, afterEnd: wd + 4 } });
    const mp0 = window.mistPhase; window.mistPhase = undefined;   // 沒有 V2-CC 的函式時不該戒嚴（mist.js 合併後要先拿掉再試）
    stirDawn(); const without = !!stOn('lockdown');
    window.mistPhase = () => 'strike'; stirDawn(); const v = stOn('lockdown'), barri = OB[K(19, 58)] === O.BARRI;
    P.x = 14; P.y = 66; S.t += 10 - S.t % 10; stirTick(); const pushed = [P.x, P.y];
    const s = T.who(v, 'stir_sol'); const lab = T.press(s, /協防/);
    window.mistPhase = () => ''; stirDawn(); const f1 = ENDS.slice();
    window.mistPhase = () => 'strike'; S.stir.cd = {}; stirDawn(); window.mistPhase = () => ''; stirDawn(); const f2 = ENDS.slice();
    window.mistPhase = mp0; SHL_TIME._force(null); window.STIR_OFF = true;
    return { without, barri, pushed, lab, f1, f2 };
  });
  ok(!R.lockdown.without && R.lockdown.barri && R.lockdown.pushed.join() === '20,56' && R.lockdown.f1.includes('lockdown:ok') && R.lockdown.f2.includes('lockdown:neglect'), 'lockdown ' + JSON.stringify(R.lockdown));

  R.arms = await ev(() => {
    T.reset(); const v = stirStart('arms'), sg = stNpc('np_shigan'); addItem('ore_fe', 6); const g0 = P.gold;
    const lab = T.press(sg, /粗鐵/), f1 = ENDS.slice(), paid = P.gold - g0, rep = gd('honglu').rep;
    T.reset(); const v2 = stirStart('arms'); T.expire(v2);
    return { lab, f1, paid, rep, f2: ENDS.slice() };
  });
  ok(R.arms.f1.includes('arms:ok') && R.arms.paid === 34 && R.arms.rep >= 2 && R.arms.f2.includes('arms:neglect'), 'arms ' + JSON.stringify(R.arms));

  // 節流與冷卻
  R.throttle = await ev(() => {
    T.reset(); const o = {};
    stirStart('theft'); o.sameBld = canStart('quack') || canStart('boar') || canStart('fire');
    stirStart('brawl'); o.perTown = canStart('med');
    T.reset(); stirStart('med'); stirStart('corpse'); o.mMax = canStart('famine');
    T.reset(); const v = stirStart('quack'); stirEnd(v, 'ok'); o.cd0 = canStart('quack'); o.cdDay = S.stir.cd.quack - day();
    S.t += 10 * 1440; o.cd1 = canStart('quack');
    T.reset(); window.STIR_OFF = false; window.STIR_ROLL = 0; S.tide = { next: day() + 30, start: day() - 3, end: day() - 1 };
    const mp1 = window.mistPhase; window.mistPhase = undefined;   // 這一天剛好是紅霧潮的話會多一個戒嚴，這裡只驗節流
    stirDawn(); o.first = S.stir.ev.map(v => v.id); stirDawn(); o.second = S.stir.ev.map(v => v.id);
    window.mistPhase = mp1; window.STIR_OFF = true; S.tide = { next: day() + 30, start: 0, end: 0 };
    return o;
  });
  ok(!R.throttle.sameBld && !R.throttle.perTown && !R.throttle.mMax && !R.throttle.cd0 && R.throttle.cdDay === 10 && R.throttle.cd1 && R.throttle.first.join() === 'refugee' && R.throttle.second.join() === 'refugee', 'throttle ' + JSON.stringify(R.throttle));

  // 結束後街上復原：臨時的人走光、擺設收回、南門走得到每一家店
  R.after = await ev(() => {
    T.reset(); const vs = ['quack', 'refugee', 'road', 'corpse'].map(id => stirStart(id)); stirStart('boar');
    for (const v of S.stir.ev.slice()) stirEnd(v, 'ok');
    for (let i = 0; i < 12; i++) passTime(30, { safe: 1 });
    return { left: S.ents.filter(e => e.sev && !e.dead).map(e => e.def + '@' + e.x + ',' + e.y), ks: ST_KS.length, bad: T.paths(), stall: OB[K(77, 19)] === O.MSTALL, tree: passable(83, 50) };
  });
  ok(!R.after.left.length && !R.after.ks && !R.after.bad.length && R.after.stall && R.after.tree, 'after ' + JSON.stringify(R.after));

  // 被留住的人是走過去的（不瞬移），走到之前不出事件的按鈕
  R.walk = await ev(() => {
    T.reset(); S.t = (Math.floor(S.t / 1440) + 1) * 1440 + 600; const e = stNpc('hy_clerk'); P.x = GATE_X; P.y = TOWN[3] - 2; e.st = 'n'; e.down = null; placeNear(e, 83, 30); const p0 = [e.x, e.y];
    S.ents = S.ents.filter(x => x.k !== 'mon');   // 之前你站在鎮南荒野 (83,50)（離 (87,58) 的窩不遠），安全地等 8 小時偶爾被野獸咬死；死了整個回合迴圈停住，書吏就「走不到位」
    stirStart('famine'); const p1 = [e.x, e.y], early = stInvolved(e);
    let n = 0; while (n++ < 240 && mdist(e, { x: 68, y: 18 }) > 2) passTime(1, { safe: 1 });
    return { p0, p1, early, steps: n, at: [e.x, e.y], late: stInvolved(e) };
  });
  ok(R.walk.p0.join() === R.walk.p1.join() && !R.walk.early && R.walk.late, 'walk ' + JSON.stringify(R.walk));

  // 存檔讀檔
  R.save = await ev(() => {
    T.reset(); const v = stirStart('famine'); v.d.got = 3; stirStart('quack');
    const ok1 = loadState(serialize());
    const v2 = stEv(v.key); return { ok1, got: v2 && v2.d.got, n: S.stir.ev.length, ents: S.ents.filter(e => e.sev && !e.dead).length, stall: (stirSync(), OB[K(79, 21)] === O.QSTALL), clerk: (placeNear(stNpc('hy_clerk'), 68, 18), stInvolved(stNpc('hy_clerk'))) };
  });
  ok(R.save.ok1 && R.save.got === 3 && R.save.n === 2 && R.save.ents >= 6 && R.save.stall && R.save.clerk, 'save ' + JSON.stringify(R.save));

  // HUD 一行、說明卡、傳聞
  R.hud = await ev(() => { refreshHUD(); const el = document.querySelector('#tags .stirl'), tip = el && TIPS.stir(el.dataset.tip.split(':')[1]); let r = null; for (let i = 0; i < 8 && !(r && r.kind === 'stir'); i++) r = rumorNew();   // 城況、古塚的傳聞可能排在前面，這裡只驗鎮上動靜的那一句會出來
    return { txt: el && el.textContent, tip: tip && tip.what, rumor: r && r.kind }; });
  ok(/鎮上：糧荒，還有 6 天/.test(R.hud.txt) && R.hud.tip && R.hud.rumor === 'stir', 'hud ' + JSON.stringify(R.hud));

  console.log(JSON.stringify(R));
  console.log('ERRS', JSON.stringify(errs));
  if (fail.length || errs.length) { console.log('FAIL\n' + fail.join('\n')); process.exit(1); }
  console.log('OK');
  await b.close();
})();
