// V2-FB 窮奇寨：岔口路障（攔人、給錢掀拒馬、繞路、硬闖端掉、夜裡的篝火）、斷路幫窩（藏著的口、當家的頭上差事）、門路、投名狀、
// 守卡（過路的走上來、頭上選項、收工評等、交差）、劫道埋伏、劫鏢、探巡邏、銷贓、喚獸哨、地圖困不住人。截圖存到 /tmp/v2fb/
const { chromium } = require('playwright');
const fs = require('fs');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
const SHOT = '/tmp/v2fb'; fs.mkdirSync(SHOT, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
  await p.addInitScript(() => { window.ACT_FAST = true; window.STIR_OFF = true; });
  const errs = [], fail = [], ok = (c, m) => { if (!c) fail.push(m); };
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.player);
  const ev = (f, a) => p.evaluate(f, a);
  const shot = async (name) => { await p.waitForTimeout(300); await p.screenshot({ path: `${SHOT}/${name}.png` }); };
  const R = {};
  await ev(() => { closePanel(); S.ents = S.ents.filter(e => e.k !== 'mon'); S.t = 1440 + 10 * 60; P.gold = 500; P.hp = 999; npcSync(); UI.refresh(); });

  // 0. 物件編號在 380–399；拒馬、窩都擺上了；人都在
  R.ids = await ev(() => Object.keys(O).filter(k => k.startsWith('QQ_')).map(k => O[k]));
  ok(R.ids.every(n => n >= 380 && n <= 399), '物件編號要在 380–399：' + R.ids);
  R.map = await ev(() => [OB[K(...QQB.bar[0])] === O.QQ_BAR, OB[K(...QQD.gate)] === O.QQ_HBUSH, OB[K(...QQD.hut)] === O.QQ_HUT, ['qq_tou', 'qq_l1', 'qq_l2', 'qq_boss', 'qq_l3', 'qq_l4'].every(id => S.ents.some(e => e.def === id))]);
  ok(R.map.every(Boolean), '路障或窩沒擺好：' + R.map);

  // 1. 地圖困不住人：拒馬關著也有別的路從岔口到礦場；窩關著（藏著的口）
  R.path = await ev(() => { const a = findPath(null, 84, 62, 66, 61, 20000), c = findPath(null, 84, 62, ...QQD.in, 20000); return [!!a && a.length > 0, !c || !c.length]; });
  ok(R.path[0], '拒馬關著時沒有繞遠的路'); ok(R.path[1], '窩應該只能從藏著的口進');

  // 2. 白天：從東邊走近，守卡的攔下來，頭上給錢／繞路／硬闖
  R.stop = await ev(() => { placeNear(P, 78, 62); UI.refresh(); for (let i = 0; i < 6 && !HEAD; i++) tryMove(-1, 0); return HEAD ? [HEAD.e.def, HEAD.rows()[0].map(o => o.act).join()] : null; });
  ok(R.stop && /qq_/.test(R.stop[0]) && /qqpay,qqround,attack/.test(R.stop[1]), '守卡的沒攔：' + R.stop);
  await shot('01_block_day_stop');
  // 給錢：拒馬掀到坡上，今天再過不攔
  R.pay = await ev(() => { const g0 = P.gold; headDo('qqpay'); npcSync(); return [g0 - P.gold, qqS().paid === day(), OB[K(...QQB.bar[0])], OB[K(...QQB.up)] === O.QQ_BARUP]; });
  ok(R.pay[0] === 3 && R.pay[1] && R.pay[2] === 0 && R.pay[3], '給錢沒掀拒馬：' + R.pay);
  await ev(() => { P.x = 74; P.y = 61; UI.refresh(); }); await shot('03_bar_lifted');
  // 守卡的寨眾偶爾剛好站在路上：撞他開出頭上按鈕，再撞一下就跟他換位擠過去（之前每步都 headClose，永遠換不了位）
  R.through = await ev(() => { for (let i = 0; i < 10 && P.x > 69; i++) { if (HEAD && HEAD.kind !== 'ent') headClose(); tryMove(-1, 0); npcSync(); } return [P.x, !!HEAD]; });
  ok(R.through[0] <= 71, '繳過錢還是過不去：' + R.through);

  // 3. 繞路：跑條（截圖），完了要嘛過去、要嘛被叫回來
  await ev(() => { qqS().paid = 0; qqS().lift = 0; QQ_STOPPED = false; placeNear(P, 76, 62); npcSync(); qqTollHead(qqGuard()); window.ACT_FAST = false; headDo('qqround'); });
  await p.waitForTimeout(450); await p.screenshot({ path: `${SHOT}/04_detour_ring.png` });
  await p.waitForTimeout(1300);
  R.detour = await ev(() => { window.ACT_FAST = true; return [P.x, !!(HEAD && HEAD.e && /qq_/.test(HEAD.e.def))]; });
  ok(R.detour[0] < 72 || R.detour[1], '繞路沒結果：' + R.detour);
  await ev(() => headClose());

  // 4. 夜裡：篝火燒著、有光，守夜的醒著
  R.night = await ev(() => { S.t = 1440 + 23 * 60; placeNear(P, 78, 61); QQ_STOPPED = false; npcSync(); return [OVAR[K(...QQB.fire)], LIGHTS.some(l => l.qq), !!qqGuard()]; });
  ok(R.night[0] === 0 && R.night[1] && R.night[2], '夜裡的篝火或守夜的不對：' + R.night);
  await ev(() => { headClose(); UI.refresh(); }); await shot('02_block_night_fire');
  await ev(() => { S.t = 2 * 1440 + 10 * 60; npcSync(); });

  // 5. 窩：不知道的撞不進；黑攤攤主給門路（惡名）
  R.den0 = await ev(() => { placeNear(P, ...QQD.out); ODEF[O.QQ_HBUSH].use(); return qqInDen(); });
  ok(!R.den0, '不知道門路也鑽得進窩');
  R.ask = await ev(() => { P.karma = -150; let k = S.ents.find(e => e.def === STALL_NPC); if (!k) { k = mkNpc(DEF[STALL_NPC]); k.id = STALL_NPC; S.ents.push(k); } k.st = 'n'; placeNear(P, k.x, k.y + 1); interactPanel(k); const has = HEAD.rows()[0].some(o => o.act === 'qqask'); headDo('qqask'); return [has, !!evS().known.qq]; });
  ok(R.ask[0] && R.ask[1], '黑攤攤主沒給門路：' + R.ask);
  R.sold = await ev(() => { const s = qqS().stall; stallSold('heitan_0', { id: 'salt', n: 1 }, 1, 5); return qqS().stall - s; });
  ok(R.sold === 1, '賣給黑攤沒記：' + R.sold);
  R.den1 = await ev(() => { placeNear(P, ...QQD.out); ODEF[O.QQ_HBUSH].use(); return qqInDen(); });
  ok(R.den1, '知道門路還鑽不進窩');
  await ev(() => { P.x = 92; P.y = 74; UI.refresh(); }); await shot('05_den_overview');

  // 6. 投名狀：入夥 → 劫一趟（埋伏）→ 交 15 兩
  R.oath = await ev(() => { const bs = S.ents.find(e => e.def === 'qq_boss'); placeNear(P, bs.x, bs.y + 1); UI.interact(bs); const a = HEAD.rows()[0].map(o => o.act).join(); headDo('qqjoin'); return [a, !!evS().oath]; });
  ok(/qqjoin/.test(R.oath[0]) && R.oath[1], '入夥沒給投名狀：' + R.oath);
  R.amb = await ev(() => {
    headClose(); placeNear(P, ...QQ_AMBS[0]); P.x = QQ_AMBS[0][0]; P.y = QQ_AMBS[0][1]; mapStepped();
    const menu = HEAD && HEAD.kind === 'obj' && HEAD.opts[0].label; headDo('c', 0);
    const e = HEAD && HEAD.e; const acts = e ? HEAD.rows()[0].map(o => o.act).join() : '';
    if (e) { headClose(); qqRobAll(e, null); }
    return [menu, !!e && !!e.qqp, acts, evS().oath.rob];
  });
  ok(/埋伏/.test(R.amb[0]) && R.amb[1] && /qqshout,qqhit,qqlet/.test(R.amb[2]) && R.amb[3] === 1, '埋伏劫道不對：' + R.amb);
  R.join = await ev(() => { const bs = S.ents.find(e => e.def === 'qq_boss'); placeNear(P, bs.x, bs.y + 1); UI.interact(bs); headDo('qqoath'); return [evIn(), evS().rank]; });
  ok(R.join[0] === 'qq' && R.join[1] === 0, '交投名狀沒入夥：' + R.join);

  // 7. 當家的頭上：今天的差事（截圖）→ 接守卡
  R.job = await ev(() => { headClose(); evS().offer = { d: day(), id: 'qq_gate', took: 0 }; const bs = S.ents.find(e => e.def === 'qq_boss'); UI.interact(bs); return HEAD.line; });
  ok(/守卡/.test(R.job), '當家的沒說今天的差事：' + R.job);
  await shot('06_boss_job');
  await ev(() => headDo('qqjob'));

  // 8. 守卡：走上來的過路的（截圖），頭上選項（截圖），收工、交差
  await ev(() => { headClose(); placeNear(P, 74, 60); const g = S.ents.find(e => e.def === 'qq_tou'); window.ACT_FAST = false; UI.interact(g); headDo('qqshift'); });
  await p.waitForTimeout(600); await p.screenshot({ path: `${SHOT}/07_gate_walkup.png` });
  await p.waitForFunction(() => HEAD && HEAD.e && HEAD.e.qqp, null, { timeout: 8000 }).catch(() => {});
  await shot('08_gate_options');
  R.shift = await ev(() => {
    window.ACT_FAST = true; const seen = [];
    for (let i = 0; i < 12 && qqS().shift; i++) {
      if (!(HEAD && HEAD.e && HEAD.e.qqp)) { const e = S.ents.find(x => x.qqp && x.qqWait); if (e) qqPassHead(e); else break; }
      const r = HEAD.rows()[0], t = r.find(o => o.act === 'qqtoll' && !o.dis) || r.find(o => o.act === 'qqlet'); seen.push(HEAD.e.qqp + ':' + t.act); headDo(t.act);
    }
    const j = evS().job; return [seen.join(' '), !qqS().shift, j && j.st, j && j.grade];
  });
  ok(R.shift[1] && R.shift[2] === 'done', '守卡沒收工：' + R.shift);
  R.turn = await ev(() => { const bs = S.ents.find(e => e.def === 'qq_boss'); placeNear(P, bs.x, bs.y + 1); const m = evS().merit, g = P.gold; UI.interact(bs); headDo('qqdone'); return [evS().merit - m, P.gold - g, evS().job]; });
  ok(R.turn[1] >= 20 && R.turn[2] === null, '交差沒拿到錢：' + R.turn);

  // 9. 升小頭目：門功 12、守卡上評 → 發寨旗；喚獸哨出現在「下手」那排
  R.rank = await ev(() => { headClose(); evS().merit = 12; evS().feat['qq:top'] = 1; const bs = S.ents.find(e => e.def === 'qq_boss'); UI.interact(bs); headDo('qqrank'); return [evS().rank, countItem('qq_flag')]; });
  ok(R.rank[0] === 1 && R.rank[1] === 1, '升階沒發寨旗：' + R.rank);
  R.whistle = await ev(() => { headClose(); placeNear(P, 60, 55); const e = qqPasser('herb', [62, 56], 'w'); return talkOpts(e, 1).some(o => o.act === 'qqwhistle'); });
  ok(R.whistle, '小頭目的「下手」沒有喚獸哨');

  // 10. 劫道差事（嘍囉跟著來，截圖）
  await ev(() => { S.ents = S.ents.filter(e => !e.qqp); evS().job = { id: 'qq_rob', due: day() + 1, st: 'on' }; qqS().amb = null; P.x = QQ_AMBS[0][0]; P.y = QQ_AMBS[0][1] - 1; tryMove(0, 1); headDo('c', 0); UI.refresh(); });
  await shot('09_ambush');
  R.rob = await ev(() => { const gang = S.ents.filter(e => e.qqa).length, e = HEAD && HEAD.e; if (e) { headClose(); qqRobAll(e, null); } return [gang, evS().job && evS().job.st]; });
  ok(R.rob[0] === 2 && R.rob[1] === 'done', '劫道差事不對：' + R.rob);

  // 11. 劫鏢（當家）：兩個鏢師，打倒了貨散一地
  R.esc = await ev(() => {
    headClose(); evS().job = null; evS().rank = 2; evS().job = { id: 'qq_escort', due: day() + 2, st: 'on' }; qqS().amb = null; S.ents = S.ents.filter(e => !e.qqa && !e.qqp);
    P.x = QQ_AMBS[1][0]; P.y = QQ_AMBS[1][1]; mapStepped(); headDo('c', 0);
    const fs = S.ents.filter(e => e.qqEsc && !e.dead), n0 = S.gitems.length; for (const m of fs) killEnt(m, P);
    return [fs.length, S.gitems.length - n0, evS().job && evS().job.st];
  });
  ok(R.esc[0] === 2 && R.esc[1] >= 3 && R.esc[2] === 'done', '劫鏢不對：' + R.esc);

  // 12. 銷贓、探巡邏
  R.fence = await ev(() => { evS().job = { id: 'qq_fence', due: day() + 2, st: 'on' }; addItem('salt', 3, 1); const bs = S.ents.find(e => e.def === 'qq_boss'); placeNear(P, bs.x, bs.y + 1); UI.interact(bs); const g = P.gold; headDo('qqhand'); return [P.gold - g, evS().job.st]; });
  ok(R.fence[0] > 0 && R.fence[1] === 'done', '銷贓不對：' + R.fence);
  R.scout = await ev(() => { headClose(); let ok = 0; for (let i = 0; i < 40 && !ok; i++) { evS().job = { id: 'qq_scout', due: day() + 2, st: 'on' }; S.t = day() * 1440 - 1440 + 9 * 60; P.x = QQ_WATCHAT[0]; P.y = QQ_WATCHAT[1]; mapStepped(); headDo('c', 0); ok = evS().job && evS().job.st === 'done'; } return [ok, evS().feat['qq:guard'] || 0]; });
  ok(R.scout[0] && R.scout[1] >= 1, '探巡邏不對：' + R.scout);

  // 13. 硬闖：守卡的變成劫匪，打光了拒馬翻進溝裡、五天沒人守、匪勢降、寨裡記仇（先叛寨，不算對自己人）
  R.raze = await ev(() => {
    evLeave(true); S.t = day() * 1440 - 1440 + 10 * 60; npcSync(); const B0 = twS().pulse.B;
    const g = S.ents.find(e => e.def === 'qq_tou'); placeNear(P, g.x + 1, g.y); playerAttack(g);
    const ms = S.ents.filter(e => e.qqs === 'block' && !e.dead); for (const m of ms) killEnt(m, P); npcSync();
    return [ms.length, qqS().raze >= day(), OB[K(...QQB.down)] === O.QQ_BARDOWN, OB[K(...QQB.bar[0])], twS().pulse.B < B0, evS().host.qq, S.ents.some(e => e.def === 'qq_tou')];
  });
  ok(R.raze[0] >= 2 && R.raze[1] && R.raze[2] && R.raze[3] === 0 && R.raze[4] && R.raze[5] === 50 && !R.raze[6], '端路障不對：' + R.raze);

  console.log(JSON.stringify(R));
  const all = fail.concat(errs);
  console.log(all.length ? 'FAIL ' + JSON.stringify(all, null, 1) : 'qq ok'); process.exitCode = all.length ? 1 : 0;
  await b.close();
})();
