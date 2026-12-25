// V2-DC 勢力聲望、名聲與城況：facRep 的飄字與解鎖卡、門檻好處、名聲的檔次與橫幅、城況日結（定死、錯過的日子補跑）、
// townShift 生效、路人跟繁榮、扒手、門板、臨時小攤、告示牌與資助巡邏、鴉巢與線人、〈鴉影〉、撈人、舊存檔補欄位、物件編號 < 256。
// 截圖存到 /tmp/v2dc/
const { chromium } = require('playwright');
const fs = require('fs');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
const SHOT = '/tmp/v2dc'; fs.mkdirSync(SHOT, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
  await p.addInitScript(() => { window.ACT_FAST = true; window.STIR_OFF = true; });
  const errs = [], fail = [], ok = (c, m) => { if (!c) fail.push(m); };
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.player);
  const ev = (f, a) => p.evaluate(f, a);
  const shot = async (name) => { await p.waitForTimeout(250); await p.screenshot({ path: `${SHOT}/${name}.png` }); };
  const R = {};
  await ev(() => { closePanel(); S.ents = S.ents.filter(e => e.k !== 'mon'); S.t = 10 * 1440 + 10 * 60; P.gold = 2000; townsDawn(); });

  // 0. 物件編號（OB 是 Uint8Array）
  R.ids = await ev(() => [O.YC_TOWER, O.TWSTALL]);
  ok(R.ids.every(n => n >= 222 && n <= 226 && n < 256), '物件編號要在 222–226：' + R.ids);

  // 1. 聲望：飄字（徽記＋數字）、跨門檻跳卡、不跌破已到的門檻；stir 的 repAdd 與 dyn 的 townShift('star') 接到 facRep
  R.rep = await ev(() => {
    FLOATS.length = 0; facRep('dawn', 9, '測試'); const f0 = FLOATS.find(f => f.ic === 'fac_dawn');
    facRep('dawn', 2, '測試'); const card = document.querySelector('#faccard.on, #faccard') && $('faccard').textContent;
    facLose('dawn', 5, '測試'); const after = repOf('dawn');
    townShift('star', 2); const star = repOf('star');
    return { f0: f0 && f0.text, card, after, star };
  });
  ok(R.rep.f0 === '+9' && /破曉軍團 10/.test(R.rep.card) && R.rep.after === 10 && R.rep.star === 2, 'rep ' + JSON.stringify(R.rep));
  await ev(() => { P.x = 83; P.y = 22; FLOATS.length = 0; facRep('dawn', 10, '測試'); UI.refresh(); });
  await p.waitForTimeout(450); await p.screenshot({ path: `${SHOT}/rep_float_card.png` });

  // 2. 門檻好處：委託 +15%、天星九五折、貨郎多兩件、精工大囊
  R.perk = await ev(() => {
    const q = { reward: 100, kind: 'kill' }, r20 = questReward(q); S.rep.dawn = 0; const r0 = questReward(q); S.rep.dawn = 20;
    const qian = S.ents.find(e => e.def === 'np_qian'); const id = S.shops.hy_market.map(r => r.id).sort((a, b) => buyPrice(qian, b) - buyPrice(qian, a))[0]; const p0 = buyPrice(qian, id); S.rep.star = 10; const p1 = buyPrice(qian, id);
    const ped0 = (S.rep.star = 0, pedStock('lin', 5).length), ped1 = (S.rep.star = 10, pedStock('lin', 5).length);
    const bag = [shelfOk('hy_market', 'bag_fine'), (S.rep.star = 25, shelfOk('hy_market', 'bag_fine'))];
    return { r20, r0, p0, p1, ped0, ped1, bag };
  });
  ok(R.perk.r20 === Math.round(R.perk.r0 * 1.15) && R.perk.p1 < R.perk.p0 && R.perk.ped1 === R.perk.ped0 + 2 && !R.perk.bag[0] && R.perk.bag[1], 'perk ' + JSON.stringify(R.perk));

  // 3. 城況：日結照舊版公式、噪音定死；townShift 的 P、O 有上限；殺劫匪 B −2.5；交易稅進財庫；O 與駐軍改變盤查
  R.town = await ev(() => {
    const run = () => { S.towns = null; twS(); twShift('P', 5); twShift('O', -1); for (let i = 0; i < 5; i++) { S.towns.day = day() - 1; twTick(day() - 1); S.towns.day = day(); } return JSON.stringify([twOf('huiyao').P, twOf('huiyao').O, twOf('duyin').T, twS().reg.B]); };
    const a = run(), b2 = run();
    const B0 = twS().reg.B; const m = spawnFoe('bandit', 60, 60); KILL_HOOKS.forEach(f => f(m)); const B1 = twS().reg.B;
    const T0 = twOf('huiyao').T, qian = S.ents.find(e => e.def === 'np_qian'); P.x = qian.x; P.y = qian.y + 1; buy(qian, S.shops.hy_market.findIndex(r => r.id === 'bread'), 1); const T1 = twOf('huiyao').T;
    const rp0 = reportP(qian); twOf('huiyao').O = 20; const rp1 = reportP(qian);
    return { a, b2, B0, B1, T0, T1, rp0, rp1 };
  });
  ok(R.town.a === R.town.b2 && Math.abs(R.town.B0 - R.town.B1 - 2.5) < .01 && R.town.T1 > R.town.T0 && R.town.rp1 < R.town.rp0, 'town ' + JSON.stringify(R.town));

  // 4. 看得到的：路人數跟繁榮、扒手、臨時小攤、門板
  R.street = await ev(() => {
    const cnt = () => S.ents.filter(e => !e.dead && /^tw_huiyao\d/.test(e.def)).length;
    S.t = day() * 1440 - 1440 + 11 * 60; P.x = 83; P.y = 30;
    const t = twOf('huiyao'); t.P = 75; t.O = 55; npcSync(); const hi = cnt(), stalls = [K(76, 24), K(91, 24)].filter(k => OB[k] === O.TWSTALL).length, mk = !!townHere().market;
    P.x = 60; P.y = 60; t.P = 22; npcSync(); P.x = 83; P.y = 30; npcSync(); const lo = cnt();
    t.O = 20; S.towns.pick = null; npcSync(); const pk = S.ents.find(e => e.def === 'tw_pick' && !e.dead);
    const g0 = P.gold; let stolen = 0;
    if (pk) { pk.x = P.x + 1; pk.y = P.y; for (let i = 0; i < 30 && !pk.loot; i++) npcTurn(pk); stolen = g0 - P.gold; }
    UI.interact(pk); const btn = HEAD && HEAD.rows()[0].map(o => o.label).join('|'); HEAD.on.tw_back(); headClose();
    S.t = day() * 1440 - 1440 + 19 * 60; const shut = !isOpen('hy_market'), inn = isOpen('hy_inn');
    return { hi, lo, stalls, mk, pk: !!pk, stolen, back: P.gold === g0, btn, shut, inn };
  });
  ok(R.street.hi >= 7 && R.street.lo <= 2 && R.street.stalls === (R.street.mk ? 0 : 2) && R.street.pk && R.street.stolen > 0 && R.street.back && /要回錢袋/.test(R.street.btn) && R.street.shut && R.street.inn, 'street ' + JSON.stringify(R.street));

  // 5. 告示牌：撞它開城況頁；資助巡邏 → 隔天多一名巡邏兵上街
  R.board = await ev(() => {
    S.t = day() * 1440 - 1440 + 10 * 60; const t = twOf('huiyao'); t.O = 55; t.P = 55; t.T = 500; t.F = 0;
    P.x = 80; P.y = 20; ACT_AT = [80, 19]; interactObj(80, 19); const tab = PANEL && panelEl.querySelector('.tab.on').textContent;
    const g0 = P.gold, d0 = repOf('dawn'); PANEL.on.aid.call(PANEL, '100'); renderPanel(); const paid = g0 - P.gold, dr = r2(repOf('dawn') - d0); closePanel();
    S.t += 1440; townsDawn(); npcSync(); const pat = S.ents.some(e => e.def === 'tw_pat_huiyao' && !e.dead);
    return { tab, paid, dr, F: t.F, Geff: t.Geff, pat };
  });
  ok(R.board.tab === '城況' && R.board.paid === 100 && R.board.dr === 1 && R.board.Geff === 2 && R.board.pat, 'board ' + JSON.stringify(R.board));

  // 6. 鴉巢：在岔口北邊 8–14 格、不佔動態地點、走得到；路牌「細看」後黃昏有線人；四顆按鈕
  R.nest = await ev(() => {
    const t = [NEST.tower, ...NEST.trees].map(([x, y]) => OB[K(x, y)]);
    const dn = FORK[1] - NEST.y, slot = DY_SLOTS.some(L => Math.abs(L.x - NEST.x) <= 5 && Math.abs(L.y - NEST.y) <= 4);
    const path = !!findPath(null, FORK[0], FORK[1], NEST.man[0], NEST.man[1], 20000) && !!findPath(null, 83, 42, 83, 56, 20000);
    S.t = day() * 1440 - 1440 + 18 * 60; P.x = 80; P.y = 50; npcSync(); const before = S.ents.some(e => e.def === 'yc_crow' && !e.dead);
    ACT_AT = FORK_SIGN; interactObj(FORK_SIGN[0], FORK_SIGN[1]); const o = HEAD && HEAD.opts.find(x => x.label === '細看'); headClose(); o.fn();
    npcSync(); const man = S.ents.find(e => e.def === 'yc_crow' && !e.dead);
    UI.interact(man); const btn = HEAD.rows()[0].map(o => o.label + (o.dis ? '-' : '')).join('|');
    S.npc.heard.push({ d: day(), kind: 'vein', text: '聽說赤石廢礦有富脈', a: '赤石廢礦', chk: 1 }); S.rep.crow = 14;
    const c0 = repOf('crow'); HEAD.on.yc_tell.call(HEAD); const c1 = repOf('crow'); HEAD.on.yc_wx.call(HEAD); const wx = HEAD.line; headClose(); P.skAsk = -1; P.prof.shan = { lv: 30, xp: 0 }; wcTeach(man, 'yaying');   // 〈鴉影〉改由「請教」教（skill_teach.js）
    return { t, objs: [O.YC_TOWER, O.DEADTREE, O.DEADTREE], dn, slot, path, before, man: !!man, btn, tell: c1 - c0, wx, yy: hasSkill('yaying') };
  });
  ok(R.nest.t.join() === R.nest.objs.join() && R.nest.dn >= 8 && R.nest.dn <= 14 && !R.nest.slot && R.nest.path && !R.nest.before && R.nest.man && R.nest.btn === '回報見聞-|辨傳聞-|問天候-|請教' && R.nest.tell === 2 && /第 \d+ 日.+第 \d+ 日.+第 \d+ 日/.test(R.nest.wx) && R.nest.yy, 'nest ' + JSON.stringify(R.nest));

  // 7. 〈鴉影〉：用了之後敵人的攻擊必定落空
  R.yy = await ev(() => {
    P.cds = {}; P.fat = 0; useTech(SKILL_TECH.yaying); const ev0 = P.evade;
    return { ev0 };
  });
  ok(R.yy.ev0 >= 1, 'yaying ' + JSON.stringify(R.yy));

  // 8. 名聲：小事天花板、醫名一天上限、跨檔橫幅、名號、匠名賣價、風評
  R.fame = await ev(() => {
    P.fame = null; fameAdd('wu', 25, { src: 'clear_camp' }); const ban = $('facban') && $('facban').textContent, t1 = fmTier(fameOf('wu'));
    fameAdd('yi', 5, { src: 'heal' }); const yi = fameOf('yi');
    fameAdd('wu', 500, { src: 'clear_camp' }); const capS = fameOf('wu');
    fameAdd('wu', 30, { src: 'clear_camp', big: 1 }); const title = fameTitle();
    P.karma = 60; const rp = fameRepute().name; const greet = greetLine(S.ents.find(e => e.def === 'np_qian'));
    return { ban, t1, yi, capS, title, rp, greet };
  });
  ok(/小有名氣（武名）/.test(R.fame.ban) && R.fame.t1 === 1 && R.fame.yi === 1 && R.fame.capS <= 200 && R.fame.title === '平寇' && R.fame.rp === '有口碑' && /俠士/.test(R.fame.greet), 'fame ' + JSON.stringify(R.fame));
  await ev(() => { P.x = 83; P.y = 26; facBanner('你在灰窯原一方知名（武名）', 'fame'); });
  await p.waitForTimeout(600); await p.screenshot({ path: `${SHOT}/fame_banner.png` });

  // 9. 撈人：破曉 10，會客時站在柵外（V2-KB：判決書上那顆「託破曉的人撈你」改成 08:00 的訪客），答應就改判押前線 7 天
  R.bail = await ev(() => {
    const s = lawSt(), x0 = [P.x, P.y]; s.w = 40; s.felony = true; s.charges = ['assault']; S.rep.dawn = 12; P.karma = Math.max(P.karma, 0);
    lawArrest({}); const C = s.case; S.t = Math.floor(S.t / 1440) * 1440 + 7 * 60; C.hk = Math.floor(S.t / 60); C.end = S.t + 40 * 60; closePanel();
    jailWait(true); const has = C.vis.includes('r_dawn') && S.ents.some(e => e.def === 'jv_dawn');
    jailTalk('r_dawn'); headDo('jv_yes');
    const r = { has, verdict: C.verdict, dawn: C.dawn }; s.case = null; s.felony = false; s.w = 0; s.charges = []; P.wanted = 0; jailGone(); closePanel(); P.x = x0[0]; P.y = x0[1]; return r;
  });
  ok(R.bail.has && R.bail.verdict === 'front' && R.bail.dawn === 1, 'bail ' + JSON.stringify(R.bail));

  // 10. 舊存檔：沒有 S.rep、S.towns、P.fame 也讀得起來、補得上
  R.save = await ev(() => {
    const o = JSON.parse(serialize()); delete o.rep; delete o.towns; delete o.player.fame; delete o.facx;
    const okL = loadState(o); return { okL, rep: repOf('dawn'), P: twOf('huiyao').P, fame: fameTop().v, v: S.v };
  });
  ok(R.save.okL && R.save.rep === 0 && R.save.P > 0 && R.save.fame === 0 && R.save.v === 3, 'save ' + JSON.stringify(R.save));

  // ---- 截圖 ----
  await ev(() => { S.rep = { dawn: 14, star: 11, crow: 3 }; S.facx = { nest: 1, tide: { s: 0, n: 0 }, shu: 0 }; P.x = 83; P.y = 26; S.t = day() * 1440 - 1440 + 11 * 60; facPanel(); });
  await shot('panel_rep');
  // 第 37 批 7C：往來卡寫下一個好處；Tab／Shift+Tab 換頁（不讓焦點跳到底下的按鈕）
  ok(await ev(() => /到 20 有「.+」（還差 6）/.test(panelEl.querySelector('.fcard .fnm span').textContent)), '往來沒寫下一個好處：' + await ev(() => panelEl.querySelector('.fcard .fnm span').textContent));
  await p.keyboard.press('Tab'); const tab1 = await ev(() => PANEL.pg); await p.keyboard.press('Shift+Tab'); const tab0 = await ev(() => PANEL.pg);
  ok(tab1 === 1 && tab0 === 0, `Tab 換頁不對：${tab1} ${tab0}`);
  await ev(() => { PANEL.pg = 1; PANEL.sel = 'dawn'; renderPanel(); }); await shot('panel_world');
  await ev(() => { PANEL.pg = 1; PANEL.sel = 'jiuyou'; renderPanel(); }); await shot('panel_world_unknown');
  await ev(() => { const h = twOf('huiyao'); h.news = [{ d: day() - 1, t: '有人捐了 100 兩軍費。' }, { d: day() - 2, t: '最近的亂子沒人管，街面不太平。' }]; twOf('duyin').debt = 1; twOf('duyin').Geff = 1; PANEL.pg = 2; renderPanel(); }); await shot('panel_town');
  await ev(() => { closePanel(); const t = twOf('huiyao'); t.P = 78; t.O = 60; S.ents = S.ents.filter(e => !e.twk); S.t = day() * 1440 - 1440 + 11 * 60; P.x = 83; P.y = 27; npcSync(); for (let i = 0; i < 20; i++) S.ents.forEach(e => e.twk && npcTurn(e)); UI.refresh(); });
  await shot('street_highP');
  await ev(() => { const t = twOf('huiyao'); t.P = 22; P.x = 50; npcSync(); P.x = 83; npcSync(); UI.refresh(); });
  await shot('street_lowP');
  await ev(() => { P.gold = 300; UI.refresh(); }); await p.waitForTimeout(300);
  await ev(() => { const t = twOf('huiyao'); t.O = 20; S.towns.pick = null; S.ents = S.ents.filter(e => e.def !== 'tw_pick'); npcSync(); const pk = S.ents.find(e => e.def === 'tw_pick'); pk.x = P.x + 1; pk.y = P.y; FLOATS.length = 0; for (let i = 0; i < 30 && !pk.loot; i++) npcTurn(pk); });
  await p.waitForTimeout(150); await p.screenshot({ path: `${SHOT}/pickpocket.png` });
  await ev(() => { const pk = S.ents.find(e => e.def === 'tw_pick'); UI.interact(pk); });
  await shot('pickpocket_caught');
  await ev(() => { headClose(); S.t = day() * 1440 - 1440 + 19 * 60 + 30; P.x = 70; P.y = 20; UI.refresh(); }); await shot('shutters_night');
  await ev(() => { S.t = day() * 1440 - 1440 + 10 * 60; twOf('huiyao').O = 55; P.x = 80; P.y = 20; UI.refresh(); ACT_AT = [80, 19]; interactObj(80, 19); });
  await shot('notice_board');
  await ev(() => { closePanel(); S.t = day() * 1440 - 1440 + 9 * 60; P.x = 80; P.y = 50; S.ents = S.ents.filter(e => e.def !== 'yc_crow'); npcSync(); UI.refresh(); }); await shot('nest_day');
  await ev(() => { P.x = 78; P.y = 48; UI.refresh(); }); await p.waitForTimeout(500); await p.screenshot({ path: `${SHOT}/nest_crows_fly.png` });
  await ev(() => { S.t = day() * 1440 - 1440 + 22 * 60; P.x = 79; P.y = 49; npcSync(); UI.refresh(); }); await p.waitForTimeout(4600); await shot('nest_night');
  await ev(() => { const m = S.ents.find(e => e.def === 'yc_crow'); P.x = m.x; P.y = m.y + 1; UI.interact(m); }); await shot('nest_informant');

  console.log(JSON.stringify(R));
  const all = fail.concat(errs);
  console.log(all.length ? 'FAIL ' + JSON.stringify(all, null, 1) : 'fac ok'); process.exitCode = all.length ? 1 : 0;
  await b.close();
})();
