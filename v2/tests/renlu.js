// V2-GB 人路的攔阻與九幽殿的據點：牙行與寄魂鋪（進得去、帳桌偷得到帳頁）、湊人（領班蹲在難民旁邊、當晚走進牙行、草蓆空著）、
// 提醒（真的走去灰窯救苦棚）、押送（打手牽著蒙頭的成年人出門）、攔截四種（贖、說服、打、跟到底）、救下的人跟回難民棚與報酬、道謝、
// 揭發（三張閉門貼封條、五張端窩：兵堵兩頭、鬼市不開、跟進去）、記仇與夜裡被堵、勢頭傳聞、說明頁、存讀檔
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
const SHOT = '/tmp/v2gb';
(async () => {
  require('fs').mkdirSync(SHOT, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents);
  const shot = async (name) => { await p.evaluate(() => UI.refresh()); await p.waitForTimeout(400); await p.screenshot({ path: `${SHOT}/${name}.png` }); };
  const fail = [];
  const ev = async (fn, arg) => { let r; try { r = await p.evaluate(fn, arg); } catch (e) { const f = await p.evaluate(() => T.fail).catch(() => []); console.log('FAIL ' + JSON.stringify(fail.concat(f, errs, [e.message.split('\n')[0]]), null, 1)); await b.close(); process.exit(1); } if (r && r.fail) fail.push(...r.fail); return r; };
  // 共用的小工具放到頁面上
  await p.evaluate(() => {
    window.T = {
      fail: [], ok(c, m) { if (!c) T.fail.push(m); },
      at(h, d) { S.t = (d === undefined ? day() - 1 : d - 1) * 1440 + h * 60; SHL_TIME._force({ wx: 'clear' }); },
      rest() { P.fat = 0; P.sat = 100; P.hp = maxHp(); P.thirst = 0; const s = lawSt(); if (s.w || S.arrest) { s.w = 0; s.resist = 0; s.pend = null; s.mode = null; P.wanted = 0; S.arrest = null; calmTown(); } if (S.renlu) S.renlu.hunt = 0; },   // 這裡不測官司：偷帳頁、打架被抓走會把時間卡住
      run(mins) { for (let i = 0; i < mins / 10; i++) { T.rest(); passTime(10, { safe: 1 }); if (S.over) break; } },
      runTo(t) { while (S.t < t) { T.rest(); passTime(Math.min(10, t - S.t), { safe: 1 }); if (S.over) break; } },
      ent: (id) => S.ents.find(e => e.def === id && !e.dead && !e.rlGone),
      rec: (id) => S.renlu.ppl.find(r => r.id === id),
      out() { const f = T.fail; T.fail = []; return { fail: f }; },
      stand(x, y) { const e = entAt(x, y); if (e) { const sp = DIRS.map(([a, c]) => [x + a, y + c]).find(([a, c]) => passable(a, c, e) && !entAt(a, c)); if (sp) { e.x = sp[0]; e.y = sp[1]; } } P.x = x; P.y = y; P._path = null; }
    };
    closePanel(); T.rest(); P.gold = 500;
    exitGo(MAPS.wild.exits.find(e => e.to === 'guandao')); T.at(10, 2); outBack(S.t); passTime(2);
  });

  // 1. 據點：牙行的門開著、進得去；帳桌上鎖、有帳頁、拿了算偷；寄魂鋪 10–18 開；換骨暗診仍鎖著
  await ev(() => {
    const R = S.renlu;
    T.ok(OB[K(31, 60)] === O.YHDOOR && OVAR[K(31, 60)] === 1, '白天牙行的門沒開');
    T.ok(T.ent('yh_ban') && T.ent('yh_t1') && T.ent('yh_t2') && T.ent('jh_po'), '牙行領班、打手、老婦沒到齊');
    T.ok(R.ppl.filter(r => r.at === 'camp').length >= 4 && R.ppl.every(r => r.age >= 18), '難民棚沒有四個以上的成年難民');
    T.stand(31, 59); interactObj(31, 60); T.ok(inYH(P.x, P.y), '撞牙行的門沒進去');
    const c = S.cont[RL_DESK]; T.ok(c && c.lock === 2 && c.z === BIDX.dy_yahang && c.items.some(x => x.id === 'ledger_page'), '帳桌的抽屜不對 ' + JSON.stringify(c));
    T.ok(objHint(RL_DESK).st.includes('拿了算偷'), '帳桌的提示沒說算偷');
    T.ok(ODEF[O.YPLAQ] && OB[K(36, 68)] === O.YPLAQ && OB[K(36, 75)] === O.JYSHELF && OB[K(38, 75)] === O.JYLAMP, '木牌、紅瓶、青魂燈沒擺');
    interactObj(33, 68); T.ok(P.x === 31 && P.y === 59, '牙行的石階沒帶回後巷');
    T.stand(26, 59); interactObj(26, 60); T.ok(inJH(P.x, P.y), '寄魂鋪白天進不去');
    interactObj(33, 75); T.ok(P.x === 26 && P.y === 59, '寄魂鋪的石階沒帶回後巷');
    T.stand(29, 59); interactObj(29, 60); T.ok(!inYH(P.x, P.y) && !inJH(P.x, P.y) && P.y === 59, '換骨暗診被打開了');
    return T.out();
  });
  // 偷帳頁：抽屜撬開（照現有流程）、屋裡沒人時拿走
  await ev(() => {
    T.stand(33, 69); const c = S.cont[RL_DESK]; c.lock = 0;
    const away = ['yh_ban', 'yh_t1', 'yh_t2'].map(T.ent); away.forEach(e => { e.x = 20; e.y = 50; });
    const n0 = countItem('ledger_page'); P.x = 36; P.y = 69; takeFrom(RL_DESK, c.items.findIndex(x => x.id === 'ledger_page'), 1);
    T.ok(countItem('ledger_page') > n0, '帳桌上的帳頁拿不到');
    away.forEach((e, i) => { e.x = [36, 34, 39][i]; e.y = [71, 70, 70][i]; });
    takeItems('ledger_page', countItem('ledger_page'));
    interactObj(33, 68); return T.out();
  });
  await p.evaluate(() => { T.stand(31, 58); T.at(10); passTime(2); }); await shot('b01_alley_door');
  await p.evaluate(() => { T.stand(33, 69); passTime(2); }); await shot('b02_yahang_inside');
  await p.evaluate(() => { T.stand(33, 76); passTime(2); }); await shot('b03_jihun_inside');

  // 2. 湊人：領班白天蹲到名單上的人旁邊；提醒其中一個（他出東門，到灰窯救苦棚）；另一個當晚走進牙行，草蓆空著
  const o1 = await ev(() => {
    T.stand(14, 27); T.at(8); window.RL_FORCE = { order: 1, buyer: 'bing', n: 3, k: 2 };
    S.renlu.o = null; S.renlu.dd = day() - 1; rlStep();
    const o = S.renlu.o; T.ok(o && o.ids.length === 2 && o.ids.every(id => childOk(T.rec(id))), '沒出單或名單不對 ' + JSON.stringify(o));
    T.runTo(S.t - S.t % 1440 + 12 * 60);
    const ban = T.ent('yh_ban') || T.fail.push('領班不見了 ' + JSON.stringify(S.ents.filter(e => e.def === 'yh_ban').map(e => [e.x, e.y, e.dead, e.down, e.rlGone, e.st]))) && null, tg = o.ids.map(id => T.ent('rl_p' + id));
    T.ok(tg.some(e => e && mdist(e, ban) === 1), '領班沒蹲到名單上的人旁邊：' + [ban.x, ban.y] + ' / ' + tg.map(e => e && [e.x, e.y]));
    T.ok(o.vis.length >= 1, '領班找過的人沒記下');
    return Object.assign(T.out(), { ids: o.ids, d: o.d });
  });
  await p.evaluate(() => { const b = T.ent('yh_ban'); P.x = b.x + 2; P.y = b.y + 1; passTime(2); say(b, DEF.yh_ban.lines[0]); }); await shot('b04_ban_courting');
  await ev((o) => {
    const w = T.ent('rl_p' + o.ids[0]); T.stand(w.x, w.y + 1 <= 28 ? w.y + 1 : w.y - 1); if (mdist(P, w) !== 1) { P.x = w.x + 1; P.y = w.y; }
    const os = talkOpts(w, 0).map(x => x.act); T.ok(os.includes('rl_warn') && os.includes('rl_ask'), '名單上的人頭上沒有提醒、打聽：' + os);
    const g0 = P.gold; interactPanel(w); HEAD.on.rl_ask.call(HEAD); T.ok(P.gold === g0 - RL.ASK && S.renlu.o.clue >= 1, '打聽沒花錢或沒記線索');
    interactPanel(w); HEAD.on.rl_warn.call(HEAD);
    const r = T.rec(o.ids[0]); T.ok(r.at === 'warned' && !S.renlu.o.ids.includes(r.id), '提醒了沒走');
    T.stand(14, 27); T.run(150); T.ok(r.at === 'shelter', '提醒的人沒走到救苦棚 ' + r.at);
    return T.out();
  }, o1);
  await ev((o) => {
    const r = T.rec(o.ids[1]), mat = RL.CAMP[r.mat]; T.stand(30, 56);
    T.runTo((o.d - 1) * 1440 + 21 * 60 + 4);
    T.ok(r.at === 'lured' || r.at === 'taken', '名單上的人當晚沒走 ' + r.at);
    T.run(150); T.ok(r.at === 'taken' && !T.ent('rl_p' + r.id), '走進牙行的人還在 ' + r.at);
    T.ok(!S.renlu.ppl.some(q => q.mat === r.mat && q.at === 'camp'), '他的草蓆讓別人佔了');
    return T.out();
  }, o1);
  await p.evaluate(() => { T.stand(12, 26); passTime(2); }); await shot('b05_empty_mat');

  // 3. 押送：第二日 21:00 打手牽著三個蒙頭的成年人出門，往守關營房走；攔截的按鈕；存讀檔
  await ev((o) => {
    T.stand(33, 57); T.runTo(o.d * 1440 + 21 * 60 + 2);
    const O1 = S.renlu.o; T.ok(O1.st === 'move' && O1.cap.length === 3 && O1.cap.includes(o.ids[1]), '押送沒開始或人數不對 ' + JSON.stringify(O1));
    const caps = O1.cap.map(id => T.ent('rl_p' + id)); T.ok(caps.every(e => e && e.hood && e.rope), '被押的人沒蒙頭、沒牽繩');
    T.ok(O1.cap.every(id => T.rec(id).age >= 18), '押了未成年的人');
    T.run(10); return T.out();
  }, o1);
  await shot('b06_escort');
  await ev(() => {
    const t = T.ent('yh_t1'); P.x = t.x; P.y = t.y + 1; if (!passable(P.x, P.y) || entAt(P.x, P.y)) { P.x = t.x + 1; P.y = t.y; }
    const os = talkOpts(t, 0).map(x => x.act); T.ok(['rl_fight', 'rl_pay', 'rl_talk', 'rl_tail'].every(a => os.includes(a)), '打手頭上沒有打、贖、說服、跟到底：' + os);
    interactPanel(t); return T.out();
  });
  await shot('b07_intercept_buttons');
  await p.evaluate(() => { headClose(); save(); loadState(localStorage.getItem(SAVE_KEY)); closePanel(); UI.refresh(); });
  // 贖：錢給押手，人跟著你；帶回難民棚有賞；九幽殿記仇
  await ev(() => {
    const o = S.renlu.o; T.ok(o && o.st === 'move' && T.ent('yh_t1') && o.cap.every(id => T.ent('rl_p' + id)), '讀檔後押送不見了');
    const t = T.ent('yh_t1'), price = rlPrice(o), g0 = P.gold, rep0 = repOf('dawn');
    T.ok(price === Math.round(30 * 3 * 1.2), '贖價不是 30 × 3 × 1.2：' + price);
    interactPanel(t); HEAD.on.rl_pay.call(HEAD); headClose();
    T.ok(o.st === 'cut' && o.cap.every(id => T.rec(id).at === 'free') && P.gold === g0 - price, '贖了沒放人');
    T.ok(S.renlu.hunt === RL.HUNT, '九幽殿沒記仇');
    T.run(10); T.ok(o.cap.every(id => { const e = T.ent('rl_p' + id); return e && !e.hood && mdist(e, P) <= 4; }), '救下的人沒摘麻袋跟著你');
    window.__g = P.gold; window.__rep = rep0;
    // 帶回難民棚
    T.stand(11, 27); for (let i = 0; i < 90 && o.cap.some(id => T.rec(id).at === 'free'); i++) { T.rest(); passTime(2, { safe: 1 }); }
    T.ok(o.cap.every(id => ['camp', 'home'].includes(T.rec(id).at)), '救下的人沒回到難民棚：' + o.cap.map(id => T.rec(id).at));
    T.ok(P.gold >= window.__g + 30 && repOf('dawn') > rep0, '救人沒有破曉的賞 ' + [P.gold - window.__g, repOf('dawn') - rep0]);
    T.ok(o.cap.every(id => T.rec(id).thx >= day() + 9), '沒記十日內道謝 ' + JSON.stringify([day(), o.cap.map(T.rec)]));
    return T.out();
  });
  await shot('b08_rescued_home');
  // 道謝：救回的人看見你說謝謝
  await ev(() => {
    const r = S.renlu.ppl.find(q => q.at === 'camp' && q.thx >= day()), e = T.ent('rl_p' + r.id); r.thxD = 0;
    P.x = e.x + 1; P.y = e.y; if (!passable(P.x, P.y) || entAt(P.x, P.y)) P.x = e.x - 1;
    rlThank(e, r); T.ok(r.thxD === day() && SAYS.some(s => s.at === e), '救回的人看見你沒道謝');
    return T.out();
  });

  // 4. 說服（白虎軍那單）、打（打倒兩個打手，身上有帳頁）、跟到底（帳頁 +2、人交出去）
  const mk = async (buyer) => ev((buyer) => {
    S.renlu.o = null; window.RL_FORCE = { order: 1, buyer, n: 2, k: 1, talk: 1 }; S.renlu.dd = day() - 1; T.at(7); rlStep();
    const o = S.renlu.o; o.st = 'wait'; o.d = day() - 1; T.runTo(S.t - S.t % 1440 + 21 * 60 + 2);
    T.ok(o.st === 'move' && T.ent('yh_t1'), buyer + '：押送沒開始'); return T.out();
  }, buyer);
  await mk('bing');
  await ev(() => {
    const o = S.renlu.o, t = T.ent('yh_t1'); P.x = t.x; P.y = t.y + 1;
    interactPanel(t); HEAD.on.rl_talk.call(HEAD); headClose(); T.ok(o.st === 'cut' && o.cap.every(id => T.rec(id).at === 'free'), '說服成功沒放人');
    for (const id of o.cap) rlSettle(T.rec(id)); return T.out();
  });
  await mk('huangu');
  await ev(() => {
    const o = S.renlu.o, ts = [T.ent('yh_t1'), T.ent('yh_t2')]; P.x = ts[0].x; P.y = ts[0].y + 1;
    T.ok(!talkOpts(ts[0], 0).some(x => x.act === 'rl_talk'), '不是白虎軍的單也能說服');
    interactPanel(ts[0]); HEAD.on.rl_fight.call(HEAD);
    T.ok(o.st === 'fight' && ts.every(t => t.st === 'h'), '打了打手沒翻臉');
    T.ok(ts[0].inv.some(x => x.id === 'ledger_page'), '打手身上沒有帳頁');
    ts.forEach(t => knockDown(t, 'fight', 1)); rlStep();
    T.ok(o.st === 'cut' && o.cap.every(id => T.rec(id).at === 'free'), '打倒打手沒放人');
    for (const id of o.cap) rlSettle(T.rec(id));
    S.renlu.pages = 0; return T.out();
  });
  await mk('jipin');
  await ev(() => {
    const o = S.renlu.o, t = T.ent('yh_t1'); P.x = t.x; P.y = t.y + 1; const n0 = countItem('ledger_page');
    interactPanel(t); HEAD.on.rl_tail.call(HEAD);
    T.ok(o.st === 'done' && countItem('ledger_page') === n0 + 2 && o.cap.every(id => T.rec(id).at === 'held' && T.rec(id).by === 'jipin'), '跟到底不對');
    return T.out();
  });

  await ev(() => { const s = lawSt(); s.w = 0; s.resist = 0; s.pend = null; s.mode = null; P.wanted = 0; S.arrest = null; calmTown(); S.renlu.hunt = 0; return T.out(); });   // 打手那場架的官司不歸這裡測
  // 5. 揭發：三張交到關樓，牙行閉門十日、門上封條；再兩張端窩
  await ev(() => {
    addItem('ledger_page', 1); const d = T.ent('np_ding'); P.x = d.x; P.y = d.y + 1; const g0 = P.gold;
    T.ok(talkOpts(d, 0).some(x => x.act === 'rl_page'), '關樓沒有交帳頁');
    interactPanel(d); HEAD.on.rl_page.call(HEAD); headClose();
    T.ok(S.renlu.pages === 3 && P.gold === g0 + 60 && rlShut() && S.renlu.shut === day() + 10, '三張沒有閉門十日 ' + [S.renlu.pages, P.gold - g0, S.renlu.shut]);
    rlDoorSync(); T.ok(OVAR[K(31, 60)] === 2, '門上沒貼封條');
    T.stand(31, 59); interactObj(31, 60); T.ok(!inYH(P.x, P.y), '封了還進得去');
    return T.out();
  });
  await p.evaluate(() => { T.stand(31, 58); passTime(2); }); await shot('b09_sealed');
  await ev(() => {
    window.RL_FORCE = {}; S.renlu.ppl.forEach(r => { if (r.at === 'held') r.until = day() + 5; });
    addItem('ledger_page', 2); const c = T.ent('np_han') || T.ent('np_ding'); P.x = c.x; P.y = c.y + 1;
    interactPanel(c); HEAD.on.rl_page.call(HEAD); headClose();
    T.ok(S.renlu.pages === 5 && S.renlu.raid && S.renlu.raid.d >= day(), '五張沒觸發端窩');
    T.stand(30, 58); T.runTo(rlDay0(S.renlu.raid.d) + 21 * 60 + 4);
    T.ok(S.renlu.raid.st === 1 && [0, 1, 2, 3].every(i => T.ent('rd_' + i)), '端窩那夜兵沒堵住後巷 ' + JSON.stringify([day(), hhmm(S.t % 1440), S.renlu.raid, mapId(), S.over, S.arrest, P.x, P.y]));
    T.ok(T.ent('rd_0').x >= 33 && T.ent('rd_2').x <= 14, '兵沒堵在兩頭');
    T.ok(!gmOpen(), '端窩那夜鬼市還開著');
    return T.out();
  });
  await shot('b10_raid_block');
  await ev(() => {
    const g0 = P.gold, s = T.ent('rd_0'); P.x = s.x; P.y = s.y + 1; if (entAt(P.x, P.y) || !passable(P.x, P.y)) P.y = s.y - 1;
    T.ok(talkOpts(s, 0).some(x => x.act === 'rl_join'), '兵頭上沒有跟著進去');
    interactPanel(s); HEAD.on.rl_join.call(HEAD);
    T.ok(inYH(P.x, P.y) && S.renlu.raid.me, '沒跟進牙行');
    const foes = ['yh_ban', 'yh_t1', 'yh_t2'].map(T.ent).filter(Boolean); T.ok(foes.length === 3 && foes.every(e => e.st === 'h'), '牙行的人沒動手');
    window.__held = S.renlu.ppl.filter(r => r.at === 'held').map(r => r.id);
    return T.out();
  });
  await shot('b11_raid_inside');
  await ev(() => {
    const g0 = P.gold; ['yh_ban', 'yh_t1', 'yh_t2'].map(T.ent).forEach(e => knockDown(e, 'fight', 1)); rlStep();
    T.ok(S.renlu.raidDone && rlAway() && S.renlu.shut >= day() + 29 && S.renlu.pw === 10, '端窩沒結束 ' + JSON.stringify([S.renlu.raidDone, S.renlu.shut, S.renlu.pw]));
    T.ok(P.gold >= g0 + 60, '端窩沒賞銀');
    T.ok(window.__held.length && window.__held.every(id => { const r = T.rec(id); return !r || ['camp', 'home'].includes(r.at); }), '窗口裡的人沒放回來');
    passTime(2); T.ok(!T.ent('yh_ban') && !T.ent('yh_t1'), '端窩後牙行的人還在');
    return T.out();
  });

  // 6. 記仇：夜裡在關城被兩個打手堵；勢頭高時每日一則傳聞
  await ev(() => {
    S.renlu.hunt = 30; S.renlu.amb = -1; window.RL_FORCE = { amb: 1 }; T.at(23, day() + 1); T.stand(20, 50);
    for (let i = 0; i < 40 && !T.ent('yh_a1'); i++) passTime(2, { safe: 1 });
    const a = T.ent('yh_a1'); T.ok(a && a.st === 'h' && T.ent('yh_a2'), '夜裡沒被打手堵');
    for (const id of ['yh_a1', 'yh_a2']) { const e = T.ent(id); if (e) e.rlGone = 1; } rlSync();
    window.RL_FORCE = {}; S.renlu.pw = 80; S.renlu.dd = day() - 1; const n0 = S.npc.heard.length; T.at(7); rlStep();
    T.ok(S.npc.heard.length > n0 && S.npc.heard[S.npc.heard.length - 1].kind === 'renlu', '勢頭高沒有傳聞');
    return T.out();
  });
  // 7. 提醒的人在灰窯救苦棚；說明頁
  await ev((o) => {
    exitGo(MAPS.guandao.exits[0]); T.at(10); outBack(S.t); passTime(2);
    const e = T.ent('rl_p' + o.ids[0]); T.ok(e && BIN[K(e.x, e.y)] === BIDX.hy_shrine, '救苦棚（窯神廟）沒有那個人 ' + JSON.stringify([mapId(), T.rec(o.ids[0]), e && [e.x, e.y], BIDX.hy_shrine, e && BIN[K(e.x, e.y)]]));
    P.x = e.x + 1; P.y = e.y; if (entAt(P.x, P.y) || !passable(P.x, P.y)) P.x = e.x - 1;
    helpPanel(); const tabs = [...panelEl.querySelectorAll('.tab')].map(t => t.textContent); T.ok(tabs.includes('人路'), '說明沒有人路頁');
    closePanel(); return T.out();
  }, o1);
  await shot('b12_shelter');
  const fin = fail.concat(errs);
  console.log(fin.length ? 'FAIL ' + JSON.stringify(fin, null, 1) : 'renlu ok');
  await b.close(); process.exit(fin.length ? 1 : 0);
})();
