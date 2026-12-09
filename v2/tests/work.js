// V2-ED 行會專屬玩法：行醫、探脈、設陷／留陷／追獵、軍械與落款、硝皮、存讀檔、說明頁。用法：node v2/tests/work.js
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.addInitScript(() => { window.ACT_FAST = true; });   // 跑條立刻完成（act.js）
  const errs = [], fail = [], out = {};
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForTimeout(500);
  const ev = async (f) => { const r = await p.evaluate(f); for (const m of r.fail || []) fail.push(m); return r.out; };
  const frame = () => p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));

  // 1. 行醫：開門時病人坐在藥鋪裡（同一天一樣）；不是社裡的人看不了；對症作揖收錢、不對症氣走；重症要藥師；打烊沒人
  await p.evaluate(() => { newGame(); closePanel(); S.ents = S.ents.filter(e => e.k !== 'mon'); S.t = Math.floor(S.t / 1440) * 1440 + 600; P.x = 67; P.y = 35; P.guild = {}; });
  await frame();
  out.heal = await ev(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); };
    const sp = HEAL_SPOTS[0]; for (let i = 0; i < 40 && !(isOpen(sp.shop) && healPats(sp, day()).some(x => !x.severe)); i++) S.t += 1440;   // 種子不定：偶爾整天都是重症
    npcSync(); const want = healPats(sp, day()), pats = () => S.ents.filter(e => e.pat);
    ok(want.length >= 2 && pats().length === want.length, `藥鋪的病人數不對：${pats().length}/${want.length}`);
    ok(JSON.stringify(want) === JSON.stringify(healPats(sp, day())), '同一天的病人每次不一樣');
    ok(pats().every(e => e.pose === 'sit' && sp.at.some(([x, y]) => x === e.x && y === e.y)), '病人沒坐在長凳的位子上');
    // 不是懸壺社的：看不了，按鈕只有走開
    const e0 = pats()[0]; UI.interact(e0); ok(HEAD && HEAD.line.includes('懸壺社的人才看得了') && !hmEl.querySelector('[data-act="wk_med"]'), '外人也能看診 ' + (HEAD && HEAD.line)); headClose();
    // 採藥人：看得到、不能下藥
    gd('xuanhu').rank = 0; UI.interact(e0); const b0 = hmEl.querySelector('[data-act="wk_med"]'); ok(b0 && b0.disabled && healSt(e0.pat).seen, '採藥人應該看得到症狀、不能下藥'); headClose();
    // 社徒：挑對的藥一個一個症狀治
    gd('xuanhu').rank = 1; const meds = ['pot_hp', 'antidote', 'soup_qh', 'pill_zhang', 'pill_wen', 'dan_hc'];
    const pt = want.find(x => !x.severe), e = pats().find(x => x.pat === pt.id), g0 = P.gold, r0 = gd('xuanhu').rep;
    let fee = 0; P.x = e.x + 1; P.y = e.y;
    for (const s of pt.syms) { const m = meds.find(id => healOut(s, id, false) === 'cure'); addItem(m, 1); fee += healFee(sp.shop, { id: m }); healGive(e, P.inv.findIndex(i => i.id === m)); }
    const st = healSt(pt.id);
    ok(st.done && e.wkA && e.wkA.k === 'bow' && P.gold - g0 === fee && gd('xuanhu').rep > r0, `對症沒治好或診金不對：${P.gold - g0}/${fee} ${lastLog()}`);
    const cure = { syms: pt.syms, fee, rep: gd('xuanhu').rep - r0 };
    ok(Math.round((gd('xuanhu').rep - r0) * 100) === Math.round((pt.syms.length + (pt.syms.length > 1 ? 1 : 0)) * 100), '行醫聲望不對 ' + (gd('xuanhu').rep - r0));
    e.wkA.t0 -= 5000; npcSync(); ok(!S.ents.includes(e), '作揖完的病人沒收掉');
    // 不對症：藥沒了、臉色更差、走了
    const e2 = pats()[0]; P.x = e2.x + 1; P.y = e2.y; const n0 = countItem('pot_ft'); addItem('pot_ft', 1); healGive(e2, P.inv.findIndex(i => i.id === 'pot_ft'));
    ok(healSt(e2.pat).fail && e2.wkA.k === 'worse' && countItem('pot_ft') === n0, '不對症沒氣走或藥沒扣');
    e2.wkA.t0 -= 5000; npcSync(); ok(!S.ents.includes(e2), '氣走的病人沒收掉');
    // 重症：找一天有重症的；社徒看不出病根，藥師能治
    let sv = null; for (let i = 0; i < 40 && !sv; i++) { S.t += 1440; sv = isOpen(sp.shop) ? healPats(sp, day()).find(x => x.severe) : null; }   // 節慶休市那天藥鋪沒病人
    // 先讓開：剛才站的格可能就是這個病人的位子；再站到他面前（旁邊的位子可能有別的病人）
    P.y++; npcSync(); const es = S.ents.find(x => x.pat === sv.id); P.x = es.x; P.y = es.y + 1;
    UI.interact(es); const bs = hmEl.querySelector('[data-act="wk_med"]'); ok(bs && bs.disabled && HEAD.rows()[0][0].extra.includes('看不出病根'), '社徒看得出重症'); headClose();
    gd('xuanhu').rank = 2; UI.interact(es); ok(!hmEl.querySelector('[data-act="wk_med"]').disabled && HEAD.line.includes('氣若游絲'), '藥師看不出重症'); headClose();
    addItem('dan_hc', 2); addItem('pill_zhang', 2); addItem('pill_wen', 2); addItem('soup_qh', 2); addItem('antidote', 2);
    for (let i = 0; i < 4 && !healSt(sv.id).done && !healSt(sv.id).fail; i++) { const m = ['dan_hc', 'soup_qh', 'pill_zhang', 'pill_wen', 'antidote'].find(id => countItem(id) && ['cure', 'light'].includes(healOut(sv.syms[0], id, !healSt(sv.id).lit))); if (!m) break; healGive(es, P.inv.findIndex(x => x.id === m)); }
    ok(healSt(sv.id).done || healSt(sv.id).lit, '重症給了對症的藥沒有起色 ' + sv.syms + lastLog());
    // 藥師：每天的留貨
    const bz = S.ents.find(x => x.def === 'np_baizhu'); P.gold = 500;
    const o1 = talkOpts(bz, 0).find(o => o.act === 'wk_res'); ok(o1 && !o1.dis, '藥師沒有留貨可買');
    interactPanel(bz); const gb = P.gold, r = healRes('hy_apoth'); headDo('wk_res'); ok(P.gold === gb - r.price && countItem(r.id) >= 1 && talkOpts(bz, 0).find(o => o.act === 'wk_res').dis, '留貨沒買到或能買第二份'); headClose();
    gd('xuanhu').rank = 1; ok(!talkOpts(bz, 0).some(o => o.act === 'wk_res'), '社徒也能買留貨');
    // 打烊：病人收掉
    pats().forEach(x => { if (x.wkA) x.wkA.t0 -= 5000; }); S.t = Math.floor(S.t / 1440) * 1440 + 2 * 60; npcSync(); ok(!pats().length, '打烊了病人還在');
    // 渡陰關藥攤：躺在草蓆上
    S.t += 8 * 60; gotoMap('guandao'); npcSync(); const dp = S.ents.filter(x => x.pat);
    const n1 = healPats(HEAL_SPOTS[1], day()).length, n2 = healPats(HEAL_SPOTS[2], day()).length;
    ok(dp.length === n1 + n2 && n1 && n2 >= 3 && dp.every(x => x.pose === 'lie'), '渡陰關藥攤、破曉營傷兵帳沒有躺著的病人 ' + dp.length);
    const sb = dp.find(x => x.pat.startsWith('px_medic')); ok(sb && MIL_MEDIC.mats.some(([x, y]) => x === sb.x && y === sb.y) && healFee('px_medic', { id: 'pot_hp' }) > 0, '傷兵沒躺在傷兵帳的草蓆上');
    return { fail, out: { n: want.length, cure, sev: sv.syms } };
  });

  // 2. 探脈：把頭撞赤石廢礦的岩壁；找到新礦脈＝岩壁變礦點、閃光；冷卻五日；空位三處；過期換回岩壁；窯頭賣位置
  out.probe = await ev(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); };
    newGame(); closePanel(); S.ents = S.ents.filter(e => e.k !== 'mon'); P.guild = {};
    const faces = []; for (let k = 0; k < OB.length; k++) { const x = k % MW, y = (k / MW) | 0; if (probeFace(x, y)) faces.push([x, y]); }
    ok(faces.length >= 3 && faces.every(([x, y]) => probeArea(x, y) === '赤石廢礦'), '赤石廢礦找不到岩壁面 ' + faces.length);
    const [x, y] = faces[0]; P.x = x; P.y = y - 1;
    ok(objHint(K(x, y)).off && objHint(K(x, y)).st.includes('把頭'), '外人的岩壁提示沒寫要把頭');
    probeAt(x, y); ok(!wkX().probe['赤石廢礦'], '外人也能探脈');
    gd('yaobang').rank = 1; P.prof.kuang.lv = 100; ok(!objHint(K(x, y)).off, '把頭撞岩壁沒有探脈');
    let got = null, t0 = S.t;
    for (let i = 0; i < 30 && !got; i++) { P.hp = P.mhp; P.fat = 0; delete wkX().probe['赤石廢礦']; const [fx, fy] = faces[i % faces.length]; P.x = fx; P.y = fy - 1; t0 = S.t; probeAt(fx, fy); got = wkX().veins[0]; }
    ok(got && OB[K(got.x, got.y)] === got.o && NODE_AT[K(got.x, got.y)] && NODE_AT[K(got.x, got.y)].wk && canGather(K(got.x, got.y)), '探到礦脈沒變成礦點');
    ok(WK_BURST.length > 0 && S.t - t0 >= 120, '探脈沒有閃光或沒花兩小時');
    ok(got && got.until === day() + 9, '新礦脈不是十日');
    ok(probeWhy(x, y).includes('日內才探過'), '五日冷卻沒擋');
    wkX().veins.push({ ...got, x: 0, y: 0 }, { ...got, x: 1, y: 0 }); delete wkX().probe['赤石廢礦']; ok(probeWhy(x, y).includes('夠多'), '三處空位沒擋');
    wkX().veins.splice(1);
    // 挖新礦脈：照採集點挖
    P.x = got.x; P.y = got.y - 1; const n0 = countItem(got.item); interactObj(got.x, got.y); ok(countItem(got.item) > n0, '新礦脈挖不到 ' + lastLog());
    // 窯頭賣位置
    gd('yaobang').rank = 2; const r0 = gd('yaobang').rep; ok(workGuildOpts('yaobang').some(o => o.arg === 'vein_sell' && !o.dis), '窯頭沒有賣礦脈位置');
    workGuildDo('yaobang', 'vein_sell'); ok(!wkX().veins.length && gd('yaobang').rep === r0 + 2 && OB[K(got.x, got.y)] === O.CLIFF, '賣掉礦脈位置不對');
    // 過期：換回岩壁
    wkX().veins.push({ ...got, until: day() - 1 }); veinSync(); ok(!wkX().veins.length && OB[K(got.x, got.y)] === O.CLIFF && !NODE_AT[K(got.x, got.y)], '礦脈過期沒換回岩壁');
    return { fail, out: { faces: faces.length, item: got && got.item } };
  });

  // 3. 山獵盟：設陷失衡、追獵腳印與先手、留陷隔天收、兩日沒收沒了、異獸內丹、問獸潮；外人看得到但做不了
  out.hunt = await ev(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); };
    newGame(); closePanel(); P.guild = {}; P.hp = P.mhp = 999;
    const L = LAIRS[0]; P.x = L.tr[0]; P.y = L.tr[1] + 1;
    trackPrompt(L.tr[0], L.tr[1]); ok(hmEl.textContent.includes('追獵（山獵盟獵手才會）') && hmEl.textContent.includes('留陷（山獵盟老獵才會）'), '外人看不到追獵、留陷'); headClose();
    // 設陷：獵手的夾子讓野獸站不穩
    const trapAt = (rk) => { gd('shanlie').rank = rk; S.traps = []; addItem('trap', 1); trapLay(P.inv.findIndex(i => i.id === 'trap')); const t = S.traps[0], w = spawnFoe('wolf', t.x, t.y); w.sb = 0; trapStep(w); const r = !!w.trapW && w.sb === 1; w.dead = 1; return r; };
    P.x = 30; P.y = 60; ok(!trapAt(-1), '外人的夾子也讓野獸失衡'); ok(trapAt(1), '獵手的夾子沒讓野獸失衡');
    // 追獵
    S.ents = S.ents.filter(e => e.k !== 'mon'); for (const [dx, dy] of [[0, 0], [1, 1]]) { const w = spawnFoe(L.m, L.x + dx, L.y + dy); Object.assign(w, { lair: 0, hx: w.x, hy: w.y }); placeNear(w, w.x, w.y); }
    P.x = L.tr[0]; P.y = L.tr[1] + 1; gd('shanlie').rank = 1; P.prof.zong.lv = 100;   // 站在獸跡上跑條：追獵成了的那一窩不會發覺你
    for (let i = 0; i < 20 && !wkX().trail; i++) { S.ents.forEach(e => { if (e.k === 'mon') { e.aw = 0; e.stalk = 0; } }); P.hp = P.mhp; S.over = 0; huntStalk(0); }
    const T = wkX().trail, b = T && S.ents.find(e => e.id === T.id);
    ok(T && T.pts.length > 0 && b && b.stalk > S.t, '追獵沒留下腳印 ' + lastLog());
    if (b) {
      P.x = b.x; P.y = b.y + 1; b._hp = b.hp; monTurn(b); ok(!b.aw, '追獵的野獸貼身還察覺了你');
      b.hp -= 1; monTurn(b); ok(b.aw && b.sb === 1 && !b.stalk, '追獵後先手沒有伏擊失衡');
      npcSync(); ok(!wkX().trail, '動手後腳印沒收');
    }
    // 留陷
    S.ents = S.ents.filter(e => e.k !== 'mon'); P.x = L.tr[0]; P.y = L.tr[1] + 1; gd('shanlie').rank = 2; addItem('trap', 1); const tr0 = countItem('trap');
    huntKeep(0); const s = wkX().snares[0]; if (!s) return { fail: fail.concat('留陷放不下 ' + lastLog()), out: null };
    ok(s && OB[K(s.x, s.y)] === O.WK_SNARE && !OVAR[K(s.x, s.y)] && countItem('trap') === tr0 - 1, '留陷沒放上地');
    interactObj(s.x, s.y); ok(wkX().snares.length === 1 && lastLog().includes('明天'), '當天就收得到留陷');
    S.t += 1440; npcSync(); ok(OVAR[K(s.x, s.y)] === 1, '隔天夾子上沒有獵物');
    const m0 = countItem('meat'), h0 = countItem('hide'); interactObj(s.x, s.y);
    ok(countItem('meat') === m0 + 1 && countItem('hide') === h0 + 1 && !wkX().snares.length && OB[K(s.x, s.y)] !== O.WK_SNARE && countItem('trap') === tr0, '收留陷不對 ' + lastLog());
    addItem('trap', 1); huntKeep(0); const s2 = wkX().snares[0]; S.t += 3 * 1440; npcSync(); ok(!wkX().snares.length && OB[K(s2.x, s2.y)] !== O.WK_SNARE, '兩日沒收的留陷還在');
    // 異獸內丹、問獸潮
    const rb = spawnFoe('redboar', 3, 3); rb.inv = []; gd('shanlie').rank = 1; SKIN_HOOKS.forEach(f => f(rb)); ok(rb.inv.some(i => i.id === 'beast_core'), '獵手獵到異獸沒有內丹'); rb.dead = 1;
    gd('shanlie').rank = 2; ok(workGuildOpts('shanlie').some(o => o.arg === 'tide'), '老獵不能問獸潮'); workGuildDo('shanlie', 'tide'); ok(/獸潮/.test(lastLog()), '問獸潮沒回答');
    return { fail, out: { trail: T && T.pts.length } };
  });

  // 4. 洪爐會：匠徒學制式刀槍、一爐三件有匠印；落款賣價；格子印記；軍械差事送軍械坊；官單
  out.forge = await ev(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); };
    newGame(); closePanel(); S.ents = S.ents.filter(e => e.k !== 'mon'); P.guild = {}; P.gold = 500;
    const ANV = (() => { for (let k = 0; k < OB.length; k++) if (OB[k] === O.ANVIL && ZN[k] === BIDX.hy_smith) return [k % MW, (k / MW) | 0]; })();
    gd('honglu').rank = 1; npcSync(); ok(learned().includes('p_batch'), '匠徒沒學到制式刀槍');
    P.x = ANV[0]; P.y = ANV[1] + 1; addItem('ore_fe', 6); const c = craftNew('duan', 'hy_smith'); craftFill(c, 'p_batch');
    ok(craftMake(c) && countItem('zhishi') === 3 && P.inv.find(i => i.id === 'zhishi').lk === 1, '制式刀槍打不出三件或沒落款 ' + lastLog() + JSON.stringify(craftPlan(c).why));
    // 落款的賣價
    const sm = S.ents.find(e => DEF[e.def].shop === 'hy_smith'), sp = (it) => sellPrice(sm, it);
    const base = sp({ id: 'saber', n: 1 }), un = sp({ id: 'saber', n: 1, lk: -1 }), bl = sp({ id: 'saber', n: 1, q: 'blue' }), blk = sp({ id: 'saber', n: 1, q: 'blue', lk: 1 });
    ok(Math.abs(un / base - 0.8) < 0.05 && Math.abs(blk / bl - 1.1) < 0.05, `落款賣價不對：${base}/${un}、${bl}/${blk}`);
    const sell = [base, un, bl, blk];
    workGuildDo('honglu', 'sign'); ok(workSign({ sk: 'duan' }, 'saber') === -1 && workSign({ sk: 'duan' }, 'zhishi') === 1, '不落款的開關沒作用'); workGuildDo('honglu', 'sign');
    ok(gridHTML([{ id: 'saber', n: 1, lk: 1 }]).includes('wks') && itemTipHTML({ id: 'saber', n: 1, lk: 1 }).includes('匠印'), '格子上沒有匠印');
    addItem('saber', 1, 0, null, 1); addItem('saber', 1); ok(P.inv.filter(i => i.id === 'saber').length === 2, '有匠印的跟沒有的疊在一起');
    // 軍械差事：在行會面板交不了，要送到渡陰關軍械坊
    gd('honglu').rank = 2; const j = { id: 'honglu:t', kind: 'arms', item: 'zhishi', n: 3, min: 2 }; j.title = jobTitle(j); j.pay = jobPay('honglu', j); j.due = day() + 3; j.prog = 0; gd('honglu').jobs.push(j);
    ok(j.pay.g === 52 && j.pay.rep === 3 && j.title.includes('渡陰關軍械坊'), '軍械差事的報酬或標題不對 ' + JSON.stringify(j.pay));
    ok(guildTurnIn('honglu', j.id).includes('送到'), '軍械差事在行會就交得了');
    S.t = Math.floor(S.t / 1440) * 1440 + 600; gotoMap('guandao'); const yan = S.ents.find(e => e.def === 'np_yan'); P.x = yan.x; P.y = yan.y + 1;
    ok(talkOpts(yan, 0).some(o => o.act === 'wk_arms' && !o.dis), '軍械坊沒有交軍械的按鈕');
    const g0 = P.gold, r0 = gd('honglu').rep; interactPanel(yan); headDo('wk_arms');
    ok(P.gold === g0 + 52 && gd('honglu').rep === r0 + 3 && !gd('honglu').jobs.length && !countItem('zhishi'), '交軍械不對 ' + lastLog()); headClose();
    // 破曉營軍需帳也收
    campSync(); const qm = S.ents.find(e => e.k === 'npc' && DEF[e.def].shop === 'px_quarter'); gd('honglu').jobs.push(j); addItem('zhishi', 3);
    ok(qm && talkOpts(qm, 0).some(o => o.act === 'wk_arms' && !o.dis) && j.title.includes('破曉營軍需帳'), '軍需官沒有交軍械的按鈕 ' + (qm && qm.def));
    gd('honglu').jobs.length = 0; removeItem(P.inv.findIndex(i => i.id === 'zhishi'), 3);
    // 官單：一件 14.5 兩，一天最多 6 件
    addItem('zhishi', 8, 0, null, 1); const g1 = P.gold; interactPanel(yan); headDo('wk_guan');
    ok(P.gold === g1 + 87 && countItem('zhishi') === 2, '官單收的價錢或件數不對 ' + (P.gold - g1)); const g2 = P.gold; headDo('wk_guan'); ok(P.gold === g2, '官單一天收超過 6 件'); headClose();
    return { fail, out: sell };
  });

  // 5. 皮匠行：撞鞣皮桶跑條硝皮；學徒不行；老師傅用完整獸皮必為良品
  out.tan = await ev(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); };
    newGame(); closePanel(); S.ents = S.ents.filter(e => e.k !== 'mon'); P.guild = {}; S.t = Math.floor(S.t / 1440) * 1440 + 600;
    P.x = 78; P.y = 33; addItem('hide', 3);
    objBump(79, 33); headDo('c', 0); ok(!countItem('leather_t') && countItem('hide') === 3, '外人也能硝皮');
    gd('pijiang').rank = 1; const t0 = S.t; objBump(79, 33); ok(hmEl.textContent.includes('硝皮'), '鞣皮桶沒有硝皮選項'); headDo('c', 0);
    ok(countItem('leather_t') === 1 && !countItem('hide') && S.t - t0 === 60, '硝皮不對 ' + lastLog());
    const c = { sk: 'pi', input: { hide_fine: 2 } }, odds = (rk) => { gd('pijiang').rank = rk; return craftOdds(c, {}, { pts: {}, rareMats: 0, tier: null }, null, 'leather'); };
    ok(odds(1).white > 0 && !odds(2).white && odds(2).blue > 0, '老師傅用完整獸皮沒有必為良品 ' + JSON.stringify(odds(2)));
    return { fail, out: odds(2) };
  });

  // 6. 存讀檔：S.work 存得下；舊存檔沒有 S.work 也能讀（補預設）；說明頁
  out.save = await ev(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); };
    wkX().sign = 0; const raw = JSON.stringify(S); ok(loadState(raw) && S.v === 3 && S.work.sign === 0, 'S.work 存讀檔掉了');
    const o = JSON.parse(raw); delete o.work; ok(loadState(o) && wkX().veins.length === 0 && wkX().sign === 1, '舊存檔沒有 S.work 讀不了');
    ok(helpPages().some(pg => pg[0] === '行會的活' && pg[1].includes('探脈')), '說明沒有行會的活');
    ok(GUILD.shanlie.perks[1].some(p => p.t.includes('追獵')), '三階表沒列追獵');
    return { fail, out: true };
  });
  await frame(); await p.waitForTimeout(200);

  console.log(JSON.stringify(out));
  if (errs.length) console.log('ERRS', errs);
  if (fail.length || errs.length) { console.log('FAIL\n' + fail.join('\n')); process.exit(1); }
  console.log('work ok'); await b.close();
})();
