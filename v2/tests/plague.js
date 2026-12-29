// V2-HA 時疫：六個階段走一遍（灰窯鎮）——先兆的嘔吐與扶牆、查井；初起的疫棚、病人、看病（重症兩帖）、施藥、收屍；
// 蔓延的設卡（拒馬、守卡差役、驗身、染疫不准出、偷出城）、街上人少與蒙口鼻、勸封；高峰的板車與新墳、波及；消退拆半；疫後艾草；
// 結局與名號、死者不挑孩子、染疫、藥價與黑市、學方子、渡陰關的疫棚、存讀檔
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
const SHOT = '/tmp/v2ha';
(async () => {
  require('fs').mkdirSync(SHOT, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  const SEED = await require('./hold')(p);   // 定住：不然每次走的不一樣（SEED=數字 換一局）
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents); await p.clock.runFor(500);
  const shot = async (name) => { await p.evaluate(() => UI.refresh()); await p.waitForTimeout(400); await p.screenshot({ path: `${SHOT}/${name}.png` }); };
  const fail = [];
  let STEP = 0; const ev = async (fn, arg) => { STEP++; let r; try { r = await p.evaluate(fn, arg); } catch (e) { console.log('SEED=' + SEED + ' FAIL step ' + STEP + ' ' + JSON.stringify(fail.concat(errs), null, 1), e.message.slice(0, 2500)); await b.close(); process.exit(1); } if (r && r.fail) fail.push(...r.fail); return r; };
  await p.evaluate(() => {
    window.T = {
      fail: [], ok(c, m) { if (!c) T.fail.push(m); },
      rest() { P.fat = 0; P.sat = 100; P.hp = maxHp(); const s = lawSt(); if (s.w || S.arrest) { s.w = 0; s.pend = null; s.mode = null; P.wanted = 0; S.arrest = null; calmTown(); } },
      at(h, d) { S.t = (d - 1) * 1440 + h * 60; SHL_TIME._force({ wx: 'clear' }); },
      // 跳到第 d 天的清晨（過 06:00 讓 dawn 跑），再到 h 點
      dawn(d, h) { T.rest(); S.t = (d - 1) * 1440 + 354; passTime(8, { safe: 1 }); T.rest(); if (h) { S.t = (d - 1) * 1440 + h * 60 - 2; passTime(2, { safe: 1 }); } SHL_TIME._force({ wx: 'clear' }); npcSync(); },
      stand(x, y) { const e = entAt(x, y); if (e) { const sp = DIRS.map(([a, c]) => [x + a, y + c]).find(([a, c]) => passable(a, c, e) && !entAt(a, c)); if (sp) { e.x = sp[0]; e.y = sp[1]; } } P.x = x; P.y = y; P._path = null; },
      yi: (k) => S.ents.find(e => e.yi === k && !e.dead),
      out() { const f = T.fail; T.fail = []; return { fail: f }; }
    };
    closePanel(); T.rest(); P.gold = 500; tyS();   // ties.js 的 tyRecFill 沒先建 S.ties，跳很多天碰上選舉會炸（不是這裡的事）
  });

  // 0. 測試環境預設不隨機開時疫；EVT_FORCE 下一個清晨在灰窯開
  await ev(() => {
    T.ok(!evtNow(), '開局就有大事');
    const d0 = day() + 1; S.evt.x.pg = { last: -1e9, off: [], title: null };
    T.dawn(d0 + 25, 10); T.ok(!evtNow(), 'ACT_FAST 下自己開了時疫');
    window.EVT_FORCE = 'huiyao'; T.dawn(day() + 1, 10);
    const e = evtNow(); T.ok(e && e.key === 'plague' && e.town === 'huiyao' && e.st === 0, '先兆沒開 ' + JSON.stringify(e));
    T.ok(evtBusy('huiyao') && !evtBusy('duyin'), 'evtBusy 不對');
    return T.out();
  });
  // 1. 先兆：井邊嘔吐的人、扶牆走的人；撞井查一個時辰
  await ev(() => {
    const e = evtNow(), v = T.yi('vom'), w = T.yi('wall');
    T.ok(v && mdist(v, { x: 84, y: 25 }) <= 1, '井邊沒有嘔吐的人 ' + JSON.stringify(S.ents.filter(x => x.yi).map(x => [x.yi, x.x, x.y])) + hour() + ' ' + [P.x, P.y]);
    T.ok(w && w.y === 17, '沒有扶牆走的人');
    T.ok(objHint(K(83, 24)).act === '查井', '井的提示不是查井');
    T.stand(83, 25); const t0 = S.t; interactObj(83, 24); T.ok(e.d.well === 1 && S.t - t0 >= 60, '查井沒成或沒花一小時');
    T.ok(stirTags().includes('大事'), '狀態牌沒有大事');
    T.stand(83, 27); return T.out();
  });
  await shot('ha01_omen');
  // 2. 初起：疫棚（草蓆、藥箱、板車）、病人躺著；看病、重症兩帖、診金
  await ev(() => {
    const e = evtNow(); T.dawn(e.born + 2, 10);
    T.ok(e.st === 1 && e.d.sick > 0, '沒進初起 ' + e.st + ' ' + e.d.sick);
    e.d.sick = 8; e.d.ptN = 3;
    { const M = PG_AT.huiyao.mats, on = (x, y) => M.concat(PG_AT.huiyao.dead).some(m => m[0] === x && m[1] === y);   // 路過的鎮民剛好站在草蓆上，那位病人要等他走開才躺下（npcSync 跳過有人的格）：先請開（也別請到擺屍首的格子上）
      for (const [x, y] of M) { const o = entAt(x, y), sp = o && DIRS.map(([a, c]) => [x + a, y + c]).find(([a, c]) => passable(a, c, o) && !entAt(a, c) && !on(a, c)); if (sp) { o.x = sp[0]; o.y = sp[1]; } }
      if (on(P.x, P.y)) { P.x = 83; P.y = 27; } }
    npcSync(); npcSync();
    const mats = PG_AT.huiyao.mats.filter(([x, y]) => OB[K(x, y)] === O.MAT).length;
    T.ok(mats === 6 && OB[K(65, 28)] === O.YIBOX && OB[K(70, 29)] === O.YICART, `疫棚沒搭好：草蓆 ${mats}`);
    const pts = S.ents.filter(x => x.yr === 'lie' && !x.dead); T.ok(pts.length === 6, '病人不是 6 位：' + pts.length);
    const sev = pts.find(x => pgPt(x).sev), lite = pts.find(x => !pgPt(x).sev);
    T.ok(sev && lite, '沒有重症或輕症病人');
    addItem('pill_wen', 6);
    T.stand(lite.x, lite.y + 1); UI.interact(lite); T.ok(HEAD && HEAD.e === lite && headRows()[0][0].act === 'yi_med', '病人頭上沒有下藥');
    const g0 = P.gold, tw0 = S.towns.huiyao.T; HEAD.on.yi_med();
    T.ok(e.d.cured === 1 && e.d.sick === 7 && P.gold === g0 + 4 && S.towns.huiyao.T < tw0, '看病沒治好或鎮衙沒付錢');
    T.stand(sev.x, sev.y + 1); UI.interact(sev); HEAD.on.yi_med();
    T.ok(pgPt(sev).lit === 1 && e.d.cured === 1, '重症一帖就好了');
    UI.interact(sev); HEAD.on.yi_med(); T.ok(e.d.cured === 2, '重症第二帖沒好');
    // 施藥：撞藥箱，放一份
    T.stand(65, 29); interactObj(65, 28); T.ok(HEAD && HEAD.kind === 'obj', '藥箱沒出小選單');
    headDo('c', 0); T.ok(e.d.med === 1, '藥沒放進藥箱');
    // 收屍：今天有死者時，屍首擺在棚前
    e.d.deadToday = 2; e.d.buryToday = 0; npcSync();
    T.ok(OB[K(62, 29)] === O.YICORPSE && OB[K(63, 29)] === O.YICORPSE, '沒擺屍首');
    T.stand(62, 30); interactObj(62, 29); T.ok(e.d.buried === 1 && e.d.buryToday === 1, '收屍沒算');
    npcSync(); T.ok(OB[K(63, 29)] !== O.YICORPSE || OB[K(62, 29)] !== O.YICORPSE, '收過的屍首還在');
    T.stand(66, 31);
    return T.out();
  });
  await p.waitForTimeout(2800);
  await ev(() => { npcSync(); T.stand(66, 30); return T.out(); });
  await shot('ha02_onset_shed');
  // 3. 鎮衙勸封、藥鋪學方子、藥價
  await ev(() => {
    const e = evtNow(), z = S.ents.find(x => x.def === 'np_zhou' && !x.dead);
    T.ok(talkOpts(z, 0).some(o => o.act === 'yi_close') && talkOpts(z, 0).some(o => o.act === 'yi_open'), '里正頭上沒有勸封、勸開');
    const bz = S.ents.find(x => x.def === 'np_baizhu' && !x.dead);
    T.ok(talkOpts(bz, 0).some(o => o.act === 'yi_rx'), '藥鋪沒有賣抄本');
    const g0 = P.gold; interactPanel(bz); HEAD.on.yi_rx.call(HEAD); T.ok(learned().includes('r_wen') && P.gold === g0 - 30, '買抄本沒學到方子');
    headClose();
    T.ok(PRICE_MULTS.some(f => Math.abs(f(bz, 'pill_wen') - 1.5) < 1e-6), '初起藥價不是一倍半');   // 後面的檔還會再掛價錢乘數，不能假設大疫那條排最後
    e.d.urge = 1;
    return T.out();
  });
  // 4. 蔓延：設卡（拒馬、守卡差役）、街上人少一半、蒙口鼻；驗身、染疫不准出、偷出城
  await ev(() => {
    const e = evtNow(); T.dawn(e.born + 5, 10);
    T.ok(e.st === 2, '沒進蔓延');
    if (!e.d.gate) { e.d.gate = true; } npcSync(); npcSync();
    T.ok(OB[K(82, 44)] === O.BARRI && OB[K(85, 44)] === O.BARRI && T.yi('chk'), '設卡沒有拒馬或守卡差役');
    const r = twWant(); T.ok([...r.out].filter(id => /^tw_huiyao\d$/.test(id)).every(id => +id.slice(-1) % 2 === 1), '街上的人沒少');
    T.ok(DEF.tw_huiyao1.look.yimask === 1 && DEF.tw_huiyao3.look.yimask === 1, '路人沒蒙口鼻');
    // 健康：驗身半小時，之後放行
    S.ents = S.ents.filter(x => x.k !== 'mon');   // 南門外有野獸時驗身的半小時會被「有危險靠近」打斷（只過 2 分鐘）
    T.stand(83, 44); T.stand(83, 43); const t0 = S.t; T.ok(tryMove(0, 1) === false && e.d.chk === day() && S.t - t0 >= 30, '驗身沒做');
    T.ok(tryMove(0, 1) !== false && P.y === 44, '驗完了還不放行');
    // 染疫：不准出、頭上有偷出城
    T.stand(83, 44); T.stand(83, 43); sickCatch('yi', 1); T.ok(sickHas('yi'), '染不上時疫');
    T.ok(tryMove(0, 1) === false && P.y === 43 && HEAD && headRows()[0].some(o => o.act === 'yi_sneak'), '染疫的人沒被擋或沒有偷出城');
    window.EVT_ROLL = 0.99; HEAD.on.yi_sneak(); window.EVT_ROLL = null; T.ok(lawSt().charges.includes('break_quarantine'), '偷出城失敗沒記罪');
    T.rest(); sickCure('yi'); headClose();
    return T.out();
  });
  await ev(() => { T.stand(84, 42); return T.out(); });
  await shot('ha03_spread_gate');
  // 5. 高峰：板車運屍、新墳；波及鄰鎮
  await ev(() => {
    const e = evtNow(); e.d.flee = 20; T.dawn(e.born + 11, 8);
    T.ok(e.st === 3, '沒進高峰');
    T.ok(e.d.sp.duyin, '逃疫的人多、沒設卡也沒波及到渡陰關（機率應該是 1）');
    e.d.dead = Math.max(e.d.dead, 8); npcSync();
    const c = T.yi('cart'); T.ok(c, '早上沒有拉板車的'); T.ok(pgGraveCells(PG_AT.huiyao).length >= 8, '墳場排不下新墳');
    T.stand(54, 33);
    return T.out();
  });
  await shot('ha04_peak_graves');
  await ev(() => { const c = T.yi('cart'); c.x = 70; c.y = 30; c.load = 2; T.stand(72, 32); return T.out(); });
  await shot('ha05_peak_cart');
  // 6. 消退：撤卡、疫棚拆一半
  await ev(() => {
    const e = evtNow(); T.dawn(e.born + 15, 10); e.d.sick = Math.max(e.d.sick, 6); npcSync(); npcSync();
    T.ok(e.st === 4 && !e.d.gate && e.d.half, '消退沒撤卡或沒拆半');
    T.ok(PG_AT.huiyao.mats.filter(([x, y]) => OB[K(x, y)] === O.MAT).length === 3 && S.ents.filter(x => x.yr === 'lie' && !x.dead).length <= 3, '疫棚沒拆一半 ' + PG_AT.huiyao.mats.map(([x, y]) => OB[K(x, y)]) + ' ' + S.ents.filter(x => x.yr === 'lie' && !x.dead).map(x => x.yi));
    T.ok(OB[K(82, 44)] !== O.BARRI && !T.yi('chk'), '撤卡了拒馬還在');
    T.stand(66, 31); return T.out();
  });
  await shot('ha06_wane');
  await p.clock.runFor(3000);   // 剛看完的病人有 2.6 秒的包紮動作，演完才會收走
  // 7. 疫後：艾草；結局、名號、紀錄
  await ev(() => {
    const e = evtNow(); T.dawn(e.born + 20, 10);
    T.ok(e.st === 5, '沒進疫後'); T.ok(!S.ents.some(x => x.yr === 'lie' && !x.dead) && OB[K(65, 28)] !== O.YIBOX, '疫後疫棚還在');
    T.stand(83, 20); return T.out();
  });
  await shot('ha07_after_mugwort');
  await ev(() => {
    const e = evtNow(); e.d.dead = 3; e.d.sick = 0; e.d.cured = 12; const fv0 = fvState('huiyao').v;
    T.dawn(e.born + 25, 10);
    T.ok(!evtNow(), '疫後結束了大事還在');
    const h = S.evt.hist[0]; T.ok(h && h.res === 'held' && /控住/.test(h.line), '結局不是控住 ' + JSON.stringify(h));
    T.ok(S.evt.x.pg.title && S.evt.x.pg.title.n === '疫中郎中' && stirTags().includes('疫中郎中'), '沒有名號');
    T.ok(S.evt.gap === h.d1 + 20, '結束後沒有 20 日的間隔');
    T.ok(S.evt.x.pg.off.some(o => o.town === 'huiyao' && o.P > 0), '控住沒有繁榮的偏移');
    return T.out();
  });
  // 8. 死者不挑孩子；有職位的一次一位、要死者 ≥6；有名有姓的走補位
  await ev(() => {
    const kids = SEAT_DEFS.filter(d => SEAT[d.id].kid).map(d => [d.id, JSON.stringify(S.npc.seats[d.id].p)]);
    const fake = { town: 'huiyao', d: { seatDead: 0, sp: {} } }, x = { dead: 0, deadAcc: 0 }, c0 = S.npc.chron.length;
    const pool0 = SEAT_DEFS.filter(D => SEAT[D.id].town === 'huiyao' && !SEAT[D.id].kid && SEAT[D.id].tier === 'street' && S.npc.seats[D.id].p && D.id !== 'stall_heitan').length;
    for (let d = 1; d <= 120; d++) pgDie(fake, 'huiyao', x, d);
    T.ok(kids.every(([id, s]) => JSON.stringify(S.npc.seats[id].p) === s), '孩子死於時疫');
    const died = S.npc.chron.slice(c0).filter(r => r.cause === 'plague');
    // 每次三成擲到有名有姓的人，但人選只有鎮上擺攤的那些（一般十一位，前面時疫死過的不算）加一位有職位的：120 次幾乎把人選用完。舊門檻 >10 壓在人選數上
    T.ok(died.length >= Math.min(pool0, 5) && died.length <= pool0 + 1, '有名有姓的死者比例不對：' + died.length + '/120，人選 ' + pool0);
    T.ok(fake.d.seatDead <= 1, '有職位的死了不只一位');
    T.ok(S.npc.graves.some(g => g.plague), '疫墳沒標');
    T.ok(window.CHILD_HURT.length === 0, '孩子受傷 ' + window.CHILD_HURT.join());
    return T.out();
  });
  // 9. 渡陰關：疫棚在關市廣場；染疫累積；黑市收清瘟散；存讀檔
  await ev(() => {
    S.evt.gap = 0; window.EVT_FORCE = 'duyin'; T.dawn(day() + 1);
    exitGo(MAPS.wild.exits.find(x => x.to === 'guandao')); outBack(S.t);
    const e = evtNow(); T.ok(e && e.town === 'duyin', '渡陰關沒開時疫');
    T.dawn(e.born + 2, 10); e.d.sick = 10; npcSync(); npcSync();
    T.ok(PG_AT.duyin.mats.every(([x, y]) => OB[K(x, y)] === O.MAT) && OB[K(35, 33)] === O.YIBOX, '渡陰關的疫棚沒搭');
    T.ok(S.ents.filter(x => x.yr === 'lie' && !x.dead).length === 6, '渡陰關的病人不是 6 位');
    T.stand(30, 36); e.d.exp = 7.99; passTime(4, { safe: 1 }); T.ok(e.d.expDay === day(), '在疫區待滿八小時沒擲染疫');
    T.ok(stallBuys({ id: 'pill_wen', n: 1 }, 'gui_dy') === 2.2, '鬼市不收清瘟散');
    save(); const ok = loadState(serialize()); T.ok(ok && evtNow() && evtNow().town === 'duyin' && evtNow().d.sick === 10, '存讀檔後大事不見了');
    npcSync(); T.stand(30, 36);
    return T.out();
  });
  await shot('ha08_duyin_shed');
  await ev(() => { facPanel('evt'); return T.out(); });
  await shot('ha09_panel');
  await ev(() => { closePanel(); boardPanel(); T.ok(document.querySelector('.evnote'), '委託榜沒有告示'); return T.out(); });
  await shot('ha10_board');
  await ev(() => { closePanel(); return T.out(); });

  if (errs.length) fail.push(...errs);
  console.log(fail.length ? 'FAIL ' + JSON.stringify(fail, null, 1) : 'PASS plague');
  await b.close(); process.exit(fail.length ? 1 : 0);
})();
