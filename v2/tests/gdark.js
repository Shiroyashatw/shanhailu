// V2-FC 行會暗路：黑攤收自己打的兵器（眼線亮記號）、行會的人走過來除名（再入加倍、第二次永不收、藥鋪鐵鋪不做生意）、
// 摻水假藥（煉藥面板、水滴、當場看穿、隔天認出、行醫無效）、活捉與鬥坑的獸籠、私礦口（撬開、私字礦、報稅、告私坑）、稅卡查私礦、
// 鬼市牙郎的暗藥與私礦、匠印追查、記仇的獵手、存讀檔、說明頁。機率用 window.GD_FORCE 定死。截圖到 /tmp/v2fc/。用法：node v2/tests/gdark.js
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const url = 'file://' + path.resolve(__dirname, '../index.html');
const SHOT = '/tmp/v2fc'; fs.mkdirSync(SHOT, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = [], fails = [], outs = {};
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents);
  const shot = async (n, ms, keep) => { if (!keep) await p.evaluate(() => { for (const s of SAYS.slice()) if (!s.at.k || s.at.dead || !S.ents.includes(s.at)) sayDrop(s); }); await p.waitForTimeout(ms || 300); await p.screenshot({ path: `${SHOT}/${n}.png` }); };
  const run = async (fn, arg) => { const r = await p.evaluate(fn, arg); fails.push(...r.fail); Object.assign(outs, r.out || {}); return r; };
  await p.evaluate(() => {
    window.at = (hour, d) => { S.t = (d === undefined ? Math.floor(S.t / 1440) : d) * 1440 + hour * 60; SHL_TIME._force({ wx: 'clear' }); };
    window.who = (id) => S.ents.find(e => e.def === id && !e.dead);
    window.rest = () => { P.fat = 0; P.sat = 100; P.thirst = 0; P.hp = maxHp(); };
    window.T = () => { const fail = [], out = {}; return { fail, out, ok: (c, m) => { if (!c) fail.push(m); } }; };
  });

  // 1. 洪爐會的人在黑攤賣自己打的兵器：跑條、銀兩、資匪、記下匠印；眼線擲中＝附近一個人頭上亮紅「！」
  await run(() => {
    const { fail, out, ok } = T(); closePanel(); rest(); at(10, 2); P.gold = 100; P.guild = {};
    const g = gd('honglu'); g.rank = 1; g.rep = 20; g.since = 1;
    const e = who('stall_heitan'); ok(e && stallKeeper() === e, '黑攤攤主不在攤邊');
    e.x = STALL[0]; e.y = STALL[1] + 1; P.x = STALL[0] + 2; P.y = STALL[1] + 1; P.fx = -1; e.fx = 1;
    S.ents = S.ents.filter(o => o === e || o.k !== 'npc' || mdist(o, P) > 12);   // 旁邊沒有人：眼線是行會的路人
    addItem('saber', 1, 0, null, 1); addItem('blade_short', 1, 0, null, -1);
    ok(talkOpts(e, 0).some(o => o.act === 'gk_dark'), '黑攤攤主頭上沒有「收黑貨」');
    window.GD_FORCE = { eye: true };
    const k0 = P.karma, g0 = P.gold, idx = P.inv.findIndex(i => i.id === 'saber' && i.lk === 1), pr = Math.floor(Math.floor(ITEMS.saber.v * 0.6) * (twS().reg.B >= 50 ? 1.8 : 1.5));
    gkPanel(e, 'harm'); ok(PANEL && PANEL.list().length === 2, '黑攤的兵器格子不是兩件（自己打的有沒落款都收）');
    PANEL.on.pick.call(PANEL, idx); PANEL.on.deal.call(PANEL);
    const w = S.ents.find(o => o._mk && o._mk.c === 'warn');
    out.heitan = { gold: P.gold - g0, pr, karma: P.karma - k0, arms: gkX().arms.length, eye: gkX().eye.map(x => x.f + ':' + x.rule), w: w && w.def };
    ok(P.gold - g0 === pr && P.karma < k0 && gkX().arms.length === 1 && !countItem('saber'), '黑攤收兵器不對 ' + JSON.stringify(out.heitan));
    ok(w && w.def === 'gk_honglu' && gkX().eye.length === 1 && gkX().eye[0].due > day() && gkX().eye[0].due <= day() + 3, '眼線沒亮記號或沒記下來 ' + JSON.stringify(out.heitan));
    // 每天兩件
    gkUse('harm'); ok(gkLeft('harm', 2) === 0, '黑攤的兵器上限不是兩件');
    return { fail, out };
  });
  await shot('1_黑攤賣兵器_眼線亮記號', 200);

  // 2. 一到三天後行會的人走到面前除名；鐵鋪不做生意、鍛爐不讓用；再入加倍、第二次永不收
  await run(() => {
    const { fail, out, ok } = T(); at(10, Math.floor(S.t / 1440) + 2); rest();
    S.ents = S.ents.filter(o => !o.gkRole); gkX().eye[0].due = day(); for (const s of SAYS.slice()) sayDrop(s); FLOATS.length = 0;
    gkTick(); const m = S.ents.find(o => o.gkRole === 'msg');
    ok(m && mdist(m, P) >= 3, '找上門的人沒出現 ' + (m && mdist(m, P)));
    for (let i = 0; i < 60 && m && m.gkRole === 'msg'; i++) npcTurn(m);
    out.expel = { rank: guildRank('honglu'), xn: gd('honglu').xn, rep: gd('honglu').rep, role: m && m.gkRole };
    ok(guildRank('honglu') === -1 && gd('honglu').xn === 1 && gd('honglu').rep === 0 && !gkX().eye.length && m.gkRole === 'leave', '沒有當面除名 ' + JSON.stringify(out.expel));
    window._msg = m;
    return { fail, out };
  });
  await shot('2_行會的人走來除名', 250);
  await run(() => {
    const { fail, out, ok } = T();
    const sm = S.ents.find(o => DEF[o.def].shop === 'hy_smith' && !o.dead) || mkNpc(DEF.np_shigan);
    ok(/洪爐會除了名/.test(canTrade(sm)), '除名後鐵鋪照樣做生意 ' + canTrade(sm));
    const st = { why: '' }; guildStation({ sk: 'duan', place: 'hy_smith' }, st); ok(/不讓你碰爐子/.test(st.why), '除名後還能用鍛爐');
    ok(/加倍/.test(joinWhy('honglu')), '再入沒有加倍 ' + joinWhy('honglu'));
    addItem('ore_fe', 8); addItem('ore_cu', 4); rest();
    ok(!joinWhy('honglu') && guildJoin('honglu') === '' && guildRank('honglu') === 0 && !countItem('ore_fe') && !countItem('ore_cu'), '加倍的入門沒過或沒扣兩份 ' + lastLog());
    gkExpel('honglu', 'harm'); ok(gd('honglu').xn === 2 && /永不再收/.test(joinWhy('honglu')), '第二次除名還收');
    out.join = joinWhy('honglu');
    // 洪爐會的師傅：行會面板寫著已除名
    const sg = who('np_shigan') || (() => { const e = mkNpc(DEF.np_shigan); e.x = P.x + 1; e.y = P.y; S.ents.push(e); return e; })();
    guildPanel(sg); ok(panelEl.querySelector('.gk-x') && panelEl.textContent.includes('已除名') && panelEl.textContent.includes('永不再收'), '行會面板沒寫已除名');
    return { fail, out };
  });
  await shot('8_行會面板已除名');

  // 3. 摻水：煉藥面板多「摻水」，一份自己煉的藥水變兩份，格子上一個水滴；效果減半；不算自己煉的
  await run(() => {
    const { fail, out, ok } = T(); closePanel(); rest(); at(10); P.guild = {}; gd('xuanhu').rank = 1; gd('xuanhu').since = 1;
    takeItems('pot_hp', countItem('pot_hp')); addItem('pot_hp', 2); P.made = { pot_hp: 2 };
    const ap = S.ents.find(o => DEF[o.def].shop === 'hy_apoth' && !o.dead); P.x = 67; P.y = 31; if (ap) { P.x = ap.x; P.y = ap.y + 1; }
    craftPanel('yao', 'hy_apoth');
    const btn = panelEl.querySelector('[data-act="gk_dilute"]'); ok(btn && !btn.disabled && btn.textContent.includes('金創藥水'), '煉藥面板沒有摻水');
    return { fail, out };
  });
  await shot('3a_煉藥面板_摻水');
  await p.click('[data-act="gk_dilute"]');
  await run(() => {
    const { fail, out, ok } = T();
    const fk = P.inv.find(i => i.id === 'pot_hp' && i.lk === -2), real = P.inv.find(i => i.id === 'pot_hp' && !i.lk);
    out.dilute = { fk: fk && fk.n, real: real && real.n, made: P.made.pot_hp };
    ok(fk && fk.n === 2 && real && real.n === 1 && P.made.pot_hp === 1, '摻水沒變兩份 ' + JSON.stringify(out.dilute));
    ok(itemOf(fk).heal === Math.round(ITEMS.pot_hp.heal * 0.5) && itemOf(real).heal === ITEMS.pot_hp.heal, '摻水的藥效果沒減半');
    ok(gkDilutable() === real, '摻水的藥還能再摻');
    closePanel(); invPanel();
    ok(panelEl.querySelector('.gc .gk-drop'), '行囊格子上沒有水滴');
    return { fail, out };
  });
  await shot('3b_行囊格子上的水滴');

  // 4. 賣假藥給藥鋪：第一份賣得掉；第二份當場看穿（舉到光下看、「？」、翻臉）；七日不收你的藥、賣假藥、社員找上門
  await run(() => {
    const { fail, out, ok } = T(); closePanel();
    const ap = S.ents.find(o => DEF[o.def].shop === 'hy_apoth' && !o.dead); ok(ap && isOpen('hy_apoth'), '藥鋪的人不在或沒開');
    P.x = ap.x; P.y = ap.y + 1; window._ap = ap;
    window.GD_FORCE = { spot: true };
    const g0 = P.gold, r1 = sell(ap, P.inv.findIndex(i => i.lk === -2));
    ok(r1 === '' && P.gold > g0 && gkX().fsold.length === 1, '第一份假藥賣不掉 ' + r1);
    window.ACT_FAST = false; window._k0 = P.karma;
    window._r2 = sell(ap, P.inv.findIndex(i => i.lk === -2));
    window.ACT_FAST = true;
    return { fail, out };
  });
  await shot('4a_掌櫃對著光看假藥', 500);
  await shot('4b_看穿翻臉', 1400);
  await run(() => {
    const { fail, out, ok } = T(); const ap = window._ap;
    out.spot = { r: window._r2, noMed: gkX().noMed.hy_apoth, karma: P.karma - window._k0, eye: gkX().eye.map(x => x.rule) };
    ok(/兌了水/.test(window._r2) && countItem('pot_hp') === 2 && gkX().noMed.hy_apoth === day() + 6 && P.karma < window._k0 && gkX().eye.some(x => x.rule === 'fake' && x.sure), '當場看穿不對 ' + JSON.stringify(out.spot));
    ok(ap._mk && ap._mk.c === 'warn', '掌櫃沒翻臉');
    ok(/不收了/.test(sell(ap, P.inv.findIndex(i => i.id === 'pot_hp' && !i.lk))), '被抓的藥鋪還收你的藥');
    // 隔天：別家賣出的假藥被認出
    gkX().fsold.push({ sh: 'hy_market', d: day() - 1, n: 2, what: '金創藥水' }); gkX().fd = -1; window.GD_FORCE = { next: true }; gkTick();
    ok(gkX().noMed.hy_market === day() + 6 && /托人帶話/.test(S.log.map(m => m.t).join('')), '隔天沒認出假藥');
    // 行醫：餵摻水的藥沒用
    S.t = Math.floor(S.t / 1440) * 1440 + 600; npcSync();
    const pt = S.ents.find(o => o.pat && !healSt(o.pat).done);
    if (pt) {
      const sym = healPats(HEAL_SPOTS[0], day()).find(x => x.id === pt.pat);
      addItem('pot_hp', 1, 0, null, -2); P.x = pt.x + 1; P.y = pt.y;
      const ok1 = sym && sym.syms.includes('wound') ? healGive(pt, P.inv.findIndex(i => i.lk === -2)) : false;
      ok(!ok1 && (!sym || !sym.syms.includes('wound') || healSt(pt.pat).fail), '摻水的藥治好了外傷');
      out.healFake = !!(sym && sym.syms.includes('wound'));
    }
    return { fail, out };
  });

  // 5. 活捉：野獸命三成以下、緊鄰、用捕獸夾；三日不賣會跑；賣給鬥坑坑主，坑裡的獸籠多一頭、夜場排牠上場
  await run(() => {
    const { fail, out, ok } = T(); closePanel(); rest(); at(10); P.guild = {};
    P.x = 20; P.y = 74; const wf = spawnFoe('wolf', 21, 74); wf.hp = Math.floor(wf.mhp * 0.25);
    addItem('trap', 2); trapLay(P.inv.findIndex(i => i.id === 'trap'));
    ok(countItem('live_wolf') === 1 && !S.ents.includes(wf) && countItem('trap') === 1 && gkX().cage.length === 1, '活捉沒成 ' + lastLog());
    const wf2 = spawnFoe('wolf', 21, 74); wf2.hp = wf2.mhp; trapLay(P.inv.findIndex(i => i.id === 'trap'));
    ok(S.ents.includes(wf2) && countItem('live_wolf') === 1, '命還多的狼也抓得到'); S.ents = S.ents.filter(e => e !== wf2); traps().length = 0; trapSync();
    ok(sellPrice({ k: 'npc', def: 'stall_meat' }, P.inv.find(i => i.id === 'live_wolf')) === 0, '一般店收活獸');
    // 跑掉：放三天
    addItem('live_boar', 1); gkX().cage.push({ id: 'boar', d: day() - 3 }); gkX().fd = -1; gkTick();
    ok(!countItem('live_boar') && countItem('live_wolf') === 1, '三天沒賣的活獸沒跑');
    // 去鬥坑
    exitGo(MAPS.wild.exits.find(e => e.to === 'guandao')); at(21, 3); outBack(S.t); blk().intro = 2;
    for (let sd = 1; [2, 3, 4].some(n => raidAt(n) !== null); sd++) S.seed = sd;
    dyTick(); dyMapSync(); P.x = 20; P.y = 71; MAPS.guandao.tick({});
    const kz = who('eb_kengzhu'); ok(kz && talkOpts(kz, 0).some(o => o.act === 'gk_dark'), '坑主頭上沒有收黑貨');
    ok(OB[K(19, 72)] === O.GK_CAGE && OVAR[K(19, 72)] === 0, '鬥坑沒有新的獸籠');
    window.GD_FORCE = { eye: false }; const g0 = P.gold;
    gkDeal(kz, 'live', P.inv.findIndex(i => i.id === 'live_wolf')); gkSync();
    out.live = { gold: P.gold - g0, pitB: gkX().pitB, ovar: OVAR[K(19, 72)] };
    ok(P.gold - g0 === 36 && gkX().pitB.length === 1 && OVAR[K(19, 72)] === 1 && !countItem('live_wolf'), '賣活獸不對 ' + JSON.stringify(out.live));
    let d = pitNight(), bt = null; for (let i = 0; i < 6 && !bt; i++, d++) bt = pitBouts(d, pitAt(d, PTD.nightly.at)).find(q => q.b === 'wolf' && gkX().pitB[0].bout === q.id);
    ok(bt, '賣進去的狼沒排上夜場');
    if (bt) { pitApply(bt, d); ok(!gkX().pitB.length, '打完的狼還在籠裡'); gkX().pitB.push({ id: 'wolf', d: day() }); gkSync(); }
    P.x = 20; P.y = 72; P.fx = -1;
    return { fail, out };
  });
  await shot('5_鬥坑獸籠裡賣進來的狼');

  // 7. 稅卡：帶私礦過東門，兵攔下來，算逃稅不是持贓；受查充公
  await run(() => {
    const { fail, out, ok } = T(); closePanel(); at(10, Math.floor(S.t / 1440) + 1); rest(); dyTick();
    addItem('ore_cu', 3, 'si');
    const cc = checkCharges().map(c => c.id); out.charges = cc;
    ok(cc.includes('evade_tax') && !cc.includes('stolen'), '私礦算成持贓 ' + cc);
    const gcp = gateCheckP; gateCheckP = () => 1;
    P.x = 38; P.y = 38; blackTick(); P.x = 36; P.y = 38; blackTick(); gateCheckP = gcp;
    ok(HEAD && HEAD.e && DEF[HEAD.e.def].guard && /私/.test(S.log.slice(-3).map(m => m.t).join('')), '東門的兵沒查私礦');
    window._tg = HEAD && HEAD.e;
    return { fail, out };
  });
  await shot('7_稅卡查到私礦');
  await run(() => {
    const { fail, out, ok } = T();
    if (HEAD) HEAD.on.tx_accept.call(HEAD);
    ok(!P.inv.some(i => i.st === 'si'), '受查沒把私礦充公');
    P.law = null; lawSt(); P.wanted = 0;
    return { fail, out };
  });

  // 8. 鬼市牙郎：暗藥一天四份（只走牙郎）、牙行要黑水門路、私礦照行情 ×1.3；內丹被檢舉只扣聲望
  await run(() => {
    const { fail, out, ok } = T(); closePanel(); rest();
    at(22); dyS().rn = -1; blk().intro = 1; while (raidAt(nightOf(S.t)) !== null) S.t += 1440; dyTick(); dyMapSync();
    const ya = who('gs_ya'); ok(ya && talkOpts(ya, 0).some(o => o.act === 'gk_dark'), '牙郎頭上沒有收黑貨');
    if (!ya) return { fail, out };
    P.x = ya.x; P.y = ya.y + 1; P.guild = {}; gd('xuanhu').rank = 1; gd('shanlie').rank = 1; gd('shanlie').rep = 10;
    addItem('r_mh', 6); ok(sellPrice(ya, P.inv.find(i => i.id === 'r_mh')) === 0, '牙郎的一般買賣還收暗藥');
    window.GD_FORCE = { eye: false }; const g0 = P.gold;
    for (let i = 0; i < 5; i++) gkDeal(ya, 'ya', P.inv.findIndex(x => x.id === 'r_mh'));
    ok(P.gold - g0 === 34 * 4 && countItem('r_mh') === 2, '暗藥不是一天四份 34 兩 ' + (P.gold - g0));
    gkX().hs = 0; blk().deals = 0; ok(GKL.yh.need() && !gkDeal(ya, 'yh', P.inv.findIndex(x => x.id === 'r_mh')), '沒有黑水門路也能賣牙行');
    gkX().hs = 10; hsS().rep = 10; const g1 = P.gold; ok(gkDeal(ya, 'yh', P.inv.findIndex(x => x.id === 'r_mh')) && P.gold - g1 === 48, '牙行的價不對');
    addItem('ore_cu', 2, 'si'); const g2 = P.gold; gkDeal(ya, 'si', P.inv.findIndex(x => x.st === 'si'));
    ok(P.gold - g2 === Math.floor(SHL_DATA.PRICES.duyin.ore_cu * 1.3), '私礦的價不對 ' + (P.gold - g2));
    addItem('beast_core', 1); window.GD_FORCE = { eye: true }; const g3 = P.gold; gkDeal(ya, 'core', P.inv.findIndex(x => x.id === 'beast_core'));
    ok(P.gold - g3 === 82 && gkX().eye.some(x => x.rule === 'core'), '內丹不對');
    const pe = gkX().eye.find(x => x.rule === 'core'); const m = mkNpc(DEF.gk_shanlie); m.x = P.x + 1; m.y = P.y; m.gkRole = 'msg'; m.gkP = pe; S.ents.push(m); gkConfront(m);
    ok(guildRank('shanlie') === 1 && gd('shanlie').rep === 7, '內丹被檢舉不是只扣聲望 3 ' + gd('shanlie').rep);
    window.GD_FORCE = {}; gkX().eye = []; S.ents = S.ents.filter(o => !o.gkRole);
    return { fail, out };
  });

  // 6. 私礦口：窯頭才撬得開；挖出帶「私」的赤銅一天兩塊；報稅洗掉記號；帶差役查私坑＝封回去、必除名
  await run(() => {
    const { fail, out, ok } = T(); closePanel();
    exitGo(MAPS.guandao.exits.find(e => e.to === 'wild')); at(10, Math.floor(S.t / 1440) + 1); outBack(S.t); rest();
    P.guild = {}; gd('yaobang').rank = 1; gkSync(); for (const it of P.inv.filter(i => i.st === 'si')) removeItem(P.inv.indexOf(it), it.n);
    const k = K(71, 73); ok(OB[k] === O.GK_PIT && OVAR[k] === 0, '赤石廢礦沒有封坑木板');
    P.x = 70; P.y = 72; P.fx = 1; ok(objHint(k).off && /窯頭/.test(objHint(k).st), '把頭也知道私礦口');
    ODEF[O.GK_PIT].use(71, 73, k); ok(gkX().pit.st === 0, '把頭撬得開');
    gd('yaobang').rank = 2; ok(!objHint(k).off && objHint(k).act === '撬開木板', '窯頭看不到撬開');
    return { fail, out };
  });
  await shot('6a_私礦口_封坑木板');
  await run(() => {
    const { fail, out, ok } = T(); const k = K(71, 73);
    ODEF[O.GK_PIT].use(71, 73, k); gkSync(); ok(gkX().pit.st === 1 && OVAR[k] === 1, '撬不開');
    ODEF[O.GK_PIT].use(71, 73, k); ODEF[O.GK_PIT].use(71, 73, k); ODEF[O.GK_PIT].use(71, 73, k);
    const si = P.inv.find(i => i.id === 'ore_cu' && i.st === 'si'); out.dig = si && si.n;
    ok(si && si.n === 2 && objHint(k).off, '私礦一天不是兩塊 ' + out.dig);
    return { fail, out };
  });
  await shot('6b_私礦口_撬開');
  await run(() => {
    const { fail, out, ok } = T();
    const zh = who('np_zhou') || (() => { const e = mkNpc(DEF.np_zhou); e.x = P.x + 1; e.y = P.y; S.ents.push(e); return e; })();
    const o = talkOpts(zh, 0); ok(o.some(x => x.act === 'gk_tax') && o.some(x => x.act === 'gk_snitch'), '鎮衙的人頭上沒有報稅、告私坑');
    const g0 = P.gold, H = {}; WK_ON.gk_tax.call(H, zh);
    ok(g0 - P.gold === Math.ceil(2 * 0.2 * SHL_DATA.PRICES.duyin.ore_cu) && countItem('ore_cu') >= 2 && !P.inv.some(i => i.st === 'si'), '報稅不對 ' + (g0 - P.gold));
    WK_ON.gk_snitch.call(H, zh);
    ok(gkX().pit.st === 2 && gkX().eye.some(x => x.f === 'yaobang' && x.rule === 'snitch'), '告私坑沒封或不除名');
    gkSync(); ok(OVAR[K(71, 73)] === 2, '私礦口沒貼封條');
    return { fail, out };
  });

  // 9. 匠印追查：賣給黑攤的匠印兵器進了流寇營的箱子，清營時追查到你；記仇的獵手
  await run(() => {
    const { fail, out, ok } = T(); closePanel(); P.guild = {}; gd('honglu').rank = 0; gkX().eye = [];
    gkX().arms = [{ id: 'saber', d: day(), site: null }];
    const s = { id: 'tst', kind: 'camp', men: 0, st: 'on', slot: 0, b: 0 };
    S.cont[K(5, 5)] = { items: [], site: 'tst' }; const DP = Object.values(S.cont).find(o => o.site === 'tst');
    // 直接走包一層的那段：營裡的箱子放進匠印兵器
    const arms = gkX().arms.filter(a => !a.site); for (const a of arms) { a.site = s.id; DP.items.push({ id: a.id, n: 1 }); }
    window.GD_FORCE = { trace: true }; gkTrace(s);
    ok(DP.items.some(i => i.id === 'saber') && gkX().eye.some(x => x.f === 'honglu' && x.rule === 'trace'), '匠印沒被追查');
    delete S.cont[K(5, 5)];
    // 山獵盟除名後進枯骨獸徑：獵手來算帳；殺了記仇多十五日
    gd('shanlie').rank = 1; gkExpel('shanlie', 'live'); ok(gkX().grudge === day() + 29, '山獵盟除名沒記仇');
    P.x = 20; P.y = 74; gkX().inK = 0; window.GD_FORCE = { hunt: true }; gkTick();
    const h = S.ents.find(e => e.mon === 'gk_hunter'); ok(h, '獸徑上沒有獵手');
    if (h) { const g0 = gkX().grudge; killEnt(h, P); ok(gkX().grudge === g0 + 15, '殺了獵手沒多記十五日'); }
    window.GD_FORCE = {};
    return { fail, out };
  });

  // 10. 存讀檔、舊存檔、說明頁
  await run(() => {
    const { fail, out, ok } = T();
    const raw = JSON.stringify(S); ok(loadState(raw) && S.v === 3 && S.gdark.pit.st === 2 && gd('shanlie').xn === 1, '暗路存讀檔掉了');
    const o = JSON.parse(raw); delete o.gdark; ok(loadState(o) && gkX().eye.length === 0 && gkX().pit.st === 0, '舊存檔沒有 S.gdark 讀不了');
    const hp = helpPages().find(x => x[0] === '行會的活'); ok(hp && hp[1].includes('暗路') && hp[1].includes('摻水'), '說明頁沒有暗路');
    return { fail, out };
  });

  console.log(JSON.stringify(outs));
  console.log(fails.length ? 'FAIL\n' + fails.join('\n') : 'OK');
  console.log('ERRS', JSON.stringify(errs));
  await b.close();
  process.exit(fails.length || errs.length ? 1 : 0);
})();
