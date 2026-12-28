// V2-SE 海外・奇肱國：黑水東渡搭海船到奇肱碼頭（十八個時辰、六十兩）、十四個人與店、本地話聽不懂（詞本、通譯）、修機關四關（盤面求值與聲望）、
// 天工盟（20 領一枚齒入盟、圖紙庫的齒輪門、天星不高興；40 閣主傳授機關、機關夾什麼都夾）、找回樞輪、送圖紙（淋雨毀、天星抄了作廢）、試機木人、
// 機關林（踏板、轉刀樁、機關鳥、升空看一圈）、七種敵人打十手沒有 NaN、冒煙木人會炸、訂做、借宿、說明頁、搭船回黑水、存讀檔。
// 用法：node v2/tests/qigong.js [截圖資料夾]
const { chromium } = require('playwright');
const path = require('path');
const url = 'file://' + path.resolve(__dirname, '../index.html');
const SHOT = process.argv[2];
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForTimeout(500);
  const r = await p.evaluate(() => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const at = (hour, wx) => { S.t = Math.floor(S.t / 1440) * 1440 + hour * 60; SHL_TIME._force(wx ? { wx, ev: null } : { ev: null }); };   // ev：不抽颶風、紅霧潮那幾天，抽到就停航
    const nextDay = (hour) => { S.t = (Math.floor(S.t / 1440) + 1) * 1440 + hour * 60; };
    const go = (x, y) => { P.x = x; P.y = y; P._path = null; };
    const peace = () => { for (const e of S.ents) if (e.k === 'mon') e.dead = 1; };
    const npc = (id) => S.ents.find(e => e.def === id);
    const acts = (e) => talkOpts(e, 0, 0).map(o => o.act);
    P.fat = 0; P.sat = 100; P.hp = 80;

    // 1. 黑水東渡：船解開了、多一個海船的船老大；往奇肱碼頭十八個時辰、六十兩
    gotoMap('heishui', 104, 40); at(7, 'clear'); P.gold = 200;
    const he = objHint(K(105, 42)); ok(he && he.act === '搭渡船' && !he.off, '黑水東渡的船撞上去不是搭渡船 ' + JSON.stringify(he));
    ok(npc('qg_hsboat') && acts(npc('qg_hsboat')).includes('ferry'), '黑水東渡沒有船老大或頭上沒有搭渡船');
    ok(/奇肱/.test(SIGNS[K(109, 40)] || ''), '東渡的牌子沒改');
    ok(ferryNo('he', 'qg') === '' && ferryNo('hw', 'qg') === '這裡沒有船去，要轉船', '渡口能不能去不對 ' + ferryNo('he', 'qg'));
    window.FERRY_FORCE = 'calm'; const t0 = S.t, g0 = P.gold, L = ferryLeg('he', 'qg');
    ok(ferryGo('he', 'qg'), '搭不上海船');
    out.ride = { map: mapId(), at: [P.x, P.y], mins: S.t - t0, paid: g0 - P.gold };
    ok(mapId() === 'qigong' && P.x === 103 && P.y === 41 && S.t - t0 === L.hours * 60 && g0 - P.gold === L.fare && L.hours === 18, '搭船到奇肱碼頭不對 ' + JSON.stringify(out.ride));

    // 2. 圖：十四個人、大區、特產有圖示、地點名、第一次來記見聞
    const ids = S.ents.filter(e => e.k === 'npc' && /^qg_/.test(e.def)).map(e => e.def);
    out.npcs = ids.length; ok(ids.length === 14, '奇肱國的人數不對 ' + ids);
    const M = MAPS.qigong; ok(M.region === 'haiwai' && M.exits.length === 0 && M.spec.length >= 8, '圖的設定不對');
    for (const id of M.spec) ok(ITEMS[id] && ITEMS[id].ic && (SHL_ICONS.raw(ITEMS[id].ic) || ICON_FIX[id]), id + ' 沒有圖示');
    out.region = [[96, 40], [60, 17], [62, 41], [78, 35], [24, 12], [22, 50], [66, 70], [82, 14]].map(([x, y]) => regionName(x, y).split('・')[1]);
    ok(out.region.join() === '奇肱碼頭,天工盟議事廳,千機總閣,奇肱工坊,飛車場,機關林,奇肱南灘,奇肱島', '地點名不對 ' + out.region);
    qigongTick(); ok(S.codex && S.codex.includes('c_qg_city'), '第一次來沒記見聞');
    ok(QG_BLD.length >= 4 && QG_BLD.length <= 7 && QG_BLD.every(b => BIN[K(b.x + 1, b.y + 1)] === BIDX[b.id]), '屋子數量或屋裡不對');

    // 3. 本地話：沒詞本聽不懂（留著關鍵字）；買了詞本聽得懂；通譯不用詞本
    peace(); at(10, 'clear'); outBack(S.t - 1); P.gold = 300; P.inv = P.inv.filter(i => i.id !== 'qg_dict');
    const cook = npc('qg_cook'), gl = talkLine(cook); out.garble = gl;
    ok(/聽懂幾個字/.test(gl) && !DEF.qg_cook.lines.some(l => gl.includes(l)), '沒詞本也聽得懂 ' + gl);
    ok(/^齒輪[^要]兩[^個]$/.test(qgGarble('齒輪要兩個')), '亂碼沒留關鍵字 ' + qgGarble('齒輪要兩個'));
    ok(!/聽懂幾個字/.test(talkLine(npc('qg_inn'))), '外人客棧的掌櫃也說奇肱話');
    const yi = npc('qg_yi'), di = S.shops.qg_yi.findIndex(s => s.id === 'qg_dict');
    ok(di >= 0 && buy(yi, di, 1) === '' && countItem('qg_dict') === 1, '買不到詞本');
    ok(!/聽懂幾個字/.test(talkLine(cook)), '帶了詞本還聽不懂');
    P.inv = P.inv.filter(i => i.id !== 'qg_dict');

    // 4. 店：零件鋪買得到齒輪（價錢照 buyPrice）；機關鳥不賣生人，聲望 20 才賣
    const parts = npc('qg_parts'), gi = S.shops.qg_parts.findIndex(s => s.id === 'qg_gear'), gp = buyPrice(parts, 'qg_gear'), g1 = P.gold;
    ok(gi >= 0 && buy(parts, gi, 1) === '' && countItem('qg_gear') === 1 && g1 - P.gold === gp, '零件鋪買齒輪不對 ' + gp);
    const bs = npc('qg_birdshop'), bi = S.shops.qg_birds.findIndex(s => s.id === 'qg_bird');
    out.birdNo = buy(bs, bi, 1); ok(/生人/.test(out.birdNo) && !countItem('qg_bird'), '機關鳥賣給了生人');

    // 5. 修機關：盤面求值（每關的解轉得起來、錯的擺法說得出哪裡錯）、第一次過關給聲望與錢、同一天再修不給
    const SOL = [['Mss T'.replace(' ', '')], ['M=LT'], ['M=..', '#=#.', '.LLT'], ['Mss#.', '.#L==', '...#T']];
    QG_PZ.forEach((z, i) => ok(qgEval(SOL[i], z.want, z.inv) === 'ok', `第 ${i + 1} 關的解轉不起來：` + qgEval(SOL[i], z.want, z.inv)));
    out.wrong = [qgEval(['MsLT'], [-1, 0], { s: 2 }), qgEval(['MLsT'], [-1, 0], null), qgEval(['MssT'], [1, 0], null), qgEval(['M.sT'], [-1, 0], null), qgEval(['M=LT'], [-1, 0], null)];
    ok(out.wrong.join() === 'left,ok,dir,none,fast', '錯的擺法判錯 ' + out.wrong);
    ok(qgEval(['Ms', '=L'], [-1, 0], null) === 'jam', '一圈裡快慢對不上沒卡死');
    ok(acts(npc('qg_test')).includes('qg_fix') && acts(npc('qg_test')).includes('qg_spar'), '管試機的頭上沒有修機關、當對手');
    qgPuzzle(0); ok(PANEL && /修機關/.test(panelEl.textContent), '修機關的面板沒開'); closePanel();
    const r0 = qgRep(); P.gold = 100; qgPzDone(0); ok(qgRep() - r0 === QG_PZ[0].rep && P.gold === 100 + QG_PZ[0].pay && S.qg.pz[0], '過第一關沒給聲望或錢');
    const r1 = qgRep(); qgPzDone(0); ok(qgRep() === r1, '同一天重修還給聲望');
    for (const i of [1, 2, 3]) qgPzDone(i); out.repPz = qgRep(); ok(qgRep() === 14, '四關都過聲望不是 14：' + qgRep());

    // 6. 找回樞輪：大木人撬得開、拿回去 +3；當天不能再找
    peace(); go(QG_HULK_AT[0] + 2, QG_HULK_AT[1]); qgHulk(); peace();
    ok(countItem('qg_core') === 1 && S.qg.coreHave, '大木人撬不出樞輪');
    const r2 = qgRep(); go(66, 36); qgCoreBack(); ok(qgRep() - r2 === 3 && !countItem('qg_core'), '交回樞輪不對');
    ok(qgCoreWhy() !== '', '同一天還能再找');

    // 7. 送圖紙：下雨在外面毀了；隔天送到 +2；天星抄過的送到不給錢、扣聲望、天星 +3、天工 −6
    ok(/飛車場/.test(qgPlanTake()) && countItem('qg_plan') === 1, '領不到圖紙');
    at(14, 'rain'); go(40, 30); ok(exposure() !== 'indoor', '測試站的地方在屋裡'); qigongTick();
    ok(!countItem('qg_plan') && countItem('qg_planw') === 1, '下雨圖紙沒淋濕');
    go(24, 15); qgPlanGive(); ok(!countItem('qg_planw') && S.qg.planDay === day(), '泡爛的圖紙交不回去');
    nextDay(9); SHL_TIME._force({ wx: 'clear', ev: null }); qigongTick(); peace();
    qgPlanTake(); const r3 = qgRep(), g3 = P.gold; qgPlanGive(); ok(qgRep() - r3 === 2 && P.gold - g3 === QGC.plan.pay, '送圖紙沒給聲望或錢');
    nextDay(9); SHL_TIME._force({ wx: 'clear', ev: null }); qgPlanTake(); const st0 = repOf('star'), r4 = qgRep(), g4 = P.gold;
    qgStarCopy(); ok(repOf('star') - st0 === 3 && r4 - qgRep() === 6 && P.gold - g4 === QGC.star.pay, '讓天星抄圖紙的後果不對');
    const r5 = qgRep(), g5 = P.gold; qgPlanGive(); ok(qgRep() < r5 && P.gold === g5, '抄過的圖紙送到還給錢');
    out.repPlan = qgRep();

    // 8. 試機木人：擺得出來、打倒 +3；同一天不能再打
    const r6 = qgRep(); qgSpar(); const sp = S.ents.find(e => e.mon === 'qg_spar' && !e.dead);
    ok(sp && sp.x >= 53 && sp.x <= 67 && sp.y >= 54 && sp.y <= 60, '試機木人沒擺在試機場');
    if (sp) { killEnt(sp, P); ok(qgRep() - r6 === 3, '打倒試機木人沒給聲望'); }
    ok(/今天打過/.test(qgSpar()), '同一天還能再打');

    // 9. 入盟：聲望不夠領不到；到了 20 領得到（天星 −3）；圖紙庫的齒輪門生人過不去、自己人過得去
    S.rep.tiangong = 15; ok(/20/.test(qgJoin()) && !qgMember(), '聲望不夠也領得到齒');
    go(61, QG_LOCK_AT[1]); const lk = objHint(K(...QG_LOCK_AT)); ok(lk && lk.off, '生人看齒輪門沒說進不去');
    ODEF[O.QG_LOCK].use(...QG_LOCK_AT); ok(P.x === 61, '生人穿過了齒輪門');
    S.rep.tiangong = 20; const st1 = repOf('star'); qgJoin(); ok(qgMember() && countItem('qg_cog') === 1 && repOf('star') === Math.max(0, st1 - 3), '領齒不對 ' + st1 + '→' + repOf('star'));
    ODEF[O.QG_LOCK].use(...QG_LOCK_AT); ok(P.x === 59 && P.y === QG_LOCK_AT[1], '自己人過不去齒輪門 ' + P.x);
    ODEF[O.QG_SHELF].use(); ok(S.codex.includes('c_qg_plans'), '圖紙庫的圖紙架看不了');
    ok(buy(bs, bi, 1) === '' && countItem('qg_bird') === 1, '有交情了還買不到機關鳥');

    // 10. 閣主傳授：聲望 40 才教；學了得機關夾、發條能裝夾子；機關夾什麼都夾（木人也夾）
    ok(/40/.test(qgLearn()), '聲望不夠也教');
    S.rep.tiangong = 40; qgLearn(); ok(S.qg.learn && countItem('qg_snare') === 2, '學不到機關');
    addItem('qg_gear', 2); addItem('qg_spring', 1); ok(lightLabel('qg_spring') === '裝夾子', '發條的按鈕不是裝夾子');
    useItem(P.inv.findIndex(i => i.id === 'qg_spring')); ok(countItem('qg_snare') === 3, '裝不出機關夾');
    peace(); go(30, 38); P.fx = 1; const tk = K(31, 38); OB[tk] = 0;
    useItem(P.inv.findIndex(i => i.id === 'qg_snare'));
    const tp = S.traps.find(t => t.k === 'qg'); ok(tp, '機關夾下不了');
    if (tp) { const w = spawnFoe('qg_patrol', tp.x, tp.y); w.x = tp.x; w.y = tp.y; trapStep(w); ok(w.trapW === 5 && w.hp < w.mhp, '機關夾沒夾住木人'); w.dead = 1; }

    // 11. 機關林：踏板（箭）、轉刀樁、機關鳥看得見、升空看一圈從此看得見
    peace(); at(10, 'clear'); const plate = QG_PCAND.find(k => OB[k] === O.QG_PLATE);
    ok(plate !== undefined, '林子裡沒有踏板');
    if (plate !== undefined) {
      ok(!OVAR[plate] && !objHint(plate), '藏著的踏板看得見');
      window.QG_FORCE = { plate: 'dart', blade: false }; P.hp = 80; go(plate % MW, (plate / MW) | 0); qgStep();
      ok(P.hp === 80 - QGC.plateDart && OVAR[plate] === 1, '踩踏板沒挨箭或沒露出來 ' + P.hp);
    }
    const bl = QG_BLADES[0]; window.QG_FORCE = { blade: true }; qgBladeSync(); P.hp = 80;
    const bx = bl % MW, by = (bl / MW) | 0, adj = DIRS.map(([dx, dy]) => [bx + dx, by + dy]).find(([x, y]) => passable(x, y) && OB[K(x, y)] !== O.QG_PLATE);
    if (adj) { go(...adj); qgStep(); ok(P.hp === 80 - QGC.blade && OVAR[bl] === 1, '轉著的刀樁沒刮到 ' + P.hp); }
    window.QG_FORCE = { blade: false }; P.hp = 80; if (adj) { go(...adj); qgStep(); ok(P.hp === 80, '停著的刀樁也刮人'); }
    window.QG_FORCE = null;
    // 機關鳥：放出去，一圈之內的敵人在小地圖上看得見、踏板露出來；剛放過不能再放
    go(24, 48); const far = spawnFoe('qg_patrol', 24 + 7, 48); far.x = 31; far.y = 48;
    useItem(P.inv.findIndex(i => i.id === 'qg_bird')); out.bird = S.qg.bird;
    ok(qgBirdOut() && miniMon(far) && miniMon(far)[0] === '#e0a868', '機關鳥看不見附近的敵人');
    const pn = QG_PCAND.filter(k => OB[k] === O.QG_PLATE && Math.abs(k % MW - 24) + Math.abs(((k / MW) | 0) - 48) <= QGC.birdR);
    ok(pn.every(k => OVAR[k] === 1), '機關鳥飛著時附近的踏板沒露出來');
    const cd = S.qg.bird.cd; useItem(P.inv.findIndex(i => i.id === 'qg_bird')); ok(S.qg.bird.cd === cd, '機關鳥歇著還能再放'); far.dead = 1;
    // 升空看一圈：雨天不飛；晴天三十兩、看得到全圖、從此踏板都看得見（換天也是）
    at(11, 'rain'); ok(/不飛/.test(qgSkyWhy()), '雨天也飛');
    at(12, 'clear'); P.gold = 100; go(24, 15); out.skyR = qgSky(); ok(S.qg.sky && P.gold === 100 - QGC.sky && PANEL && /升空/.test(panelEl.textContent), '升空看一圈不對 ' + out.skyR + '/' + P.gold + '/' + lastLog());
    closePanel(); nextDay(10); SHL_TIME._force({ wx: 'clear', ev: null }); qigongTick();
    ok(QG_PCAND.filter(k => OB[k] === O.QG_PLATE).every(k => OVAR[k] === 1), '升空看過之後踏板還藏著');

    // 12. 敵人：七種都打得出、打十手生命不是 NaN；冒煙木人剩四成血貼身就炸
    peace(); P.hp = 400; const foes = ['qg_patrol', 'qg_blade', 'qg_boom', 'qg_birds', 'qg_spar', 'qg_yi', 'qg_bing'];
    out.foes = {};
    for (const m of foes) {
      go(66, 66); const e = spawnFoe(m, 67, 66); e.x = 67; e.y = 66; e.aw = 1; let nan = false;
      for (let i = 0; i < 10 && !e.dead; i++) { playerAttack(e); foeAct(e); if (isNaN(e.hp) || isNaN(P.hp)) nan = true; P.hp = 400; }
      out.foes[m] = e.dead ? 'dead' : e.hp; ok(!nan && FOE_SPR[m], m + ' 打起來有 NaN 或沒有圖');
      e.dead = 1;
    }
    { go(66, 66); const e = spawnFoe('qg_boom', 67, 66); e.x = 67; e.y = 66; e.aw = 1; e.hx = 67; e.hy = 66; e.hp = Math.floor(e.mhp * 0.3); e._hp = e.hp; P.hp = 100; monTurn(e); ok(e.dead && P.hp < 100, '冒煙木人沒炸 ' + P.hp); }
    peace();

    // 13. 訂做：生人訂不了弩；押一半，到天數付清拿走；帶齒輪少兩成
    S.qg.member = 0; qgOrderPanel(); ok(PANEL && /自己人|入天工盟/.test(panelEl.textContent), '訂做面板沒說弩要入盟'); closePanel(); S.qg.member = 1;
    P.gold = 200; P.inv = P.inv.filter(i => i.id !== 'qg_gear'); const lampO = QG_ORDER.find(o => o[0] === 'qg_lamp'), c0 = qgOrderCost(lampO);
    addItem('qg_gear', 3); ok(qgOrderCost(lampO) < c0, '帶料沒便宜'); P.inv = P.inv.filter(i => i.id !== 'qg_gear');
    qgOrderPanel(); PANEL.on.order('qg_lamp'); ok(S.qg.orders.length === 1 && P.gold === 200 - Math.ceil(c0 / 2), '押金不對');
    const nl = countItem('qg_lamp'); PANEL.on.take(); ok(countItem('qg_lamp') === nl, '還沒做好就拿到了'); closePanel();
    nextDay(10); qgOrderPanel(); PANEL.on.take(); closePanel(); ok(countItem('qg_lamp') === nl + 1 && !S.qg.orders.length, '做好了拿不到');
    useItem(P.inv.findIndex(i => i.id === 'qg_lamp')); ok(P.lights && P.lights.qg_lamp && P.lights.qg_lamp.add === 2, '發條燈上不了弦');

    // 14. 借宿、說明頁、大地圖、勢力卡
    at(22); go(91, 33); P.gold = 50; const inn = npc('qg_inn');
    ok(fzLodge(inn) && P.gold === 50 - lodgeCost(QGC.lodge) && hour() >= 5 && hour() <= 8, '外人客棧借宿不對 ' + hour());
    let big = ''; try { big = bigMapURL(); } catch (e) { fail.push('大地圖丟錯 ' + e.message); }
    ok(big && big.length > 1000, '大地圖畫不出來');
    ok(helpPages().some(x => x && x[0] === '奇肱國') && HELP_LEAD['奇肱國'], '說明頁沒有奇肱國');
    ok(FAC_PERK.tiangong.some(q => q[0] === 20) && FAC_PERK.tiangong.some(q => q[0] === 40) && facCardHTML('tiangong').includes('天工盟'), '天工盟的聲望卡不對');
    ok(SHL_LORE.CODEX.c_qg_yi.cat === '異獸' && SHL_LORE.CODEX.c_qg_bing.cat === '異獸', '異獸沒進見聞');

    // 15. 搭船回黑水東渡、再搭回來
    peace(); at(7, 'clear'); go(103, 41); P.gold = 200; P.sat = 100; P.hp = maxHp(); P.fat = 0;
    const qh = objHint(K(104, 42)); ok(qh && qh.act === '搭渡船' && !qh.off, '奇肱碼頭的船撞上去不是搭渡船 ' + JSON.stringify(qh));
    window.FERRY_FORCE = 'calm'; ok(ferryGo('qg', 'he') && mapId() === 'heishui' && P.x === 104 && P.y === 40, '搭不回黑水東渡');
    at(7); P.sat = 100; P.hp = maxHp(); P.cold = 0;   // 一趟船 18 小時、飽食掉六成：回程前照玩家會做的先吃飽（不吃會在船上餓倒）
    out.back = ferryNo('he', 'qg'); ok(ferryGo('he', 'qg') && mapId() === 'qigong', '搭不回奇肱 ' + out.back + '/' + hour() + '/' + P.gold + '/' + JSON.stringify(S.over) + JSON.stringify({ w: P.wounds, sick: P.sick && P.sick.cur, mh: maxHp() }) + S.log.slice(-5).map(l => l.t).join('／'));
    window.FERRY_FORCE = null; peace(); go(91, 33); save();
    return { fail, out };
  });
  await p.reload(); await p.waitForTimeout(500);
  const r2 = await p.evaluate(() => { closePanel(); const okk = loadState(localStorage.getItem(SAVE_KEY)); qigongTick();
    return { okk, map: mapId(), at: [P.x, P.y], npcs: S.ents.filter(e => e.k === 'npc' && /^qg_/.test(e.def)).length, member: S.qg && S.qg.member, sky: S.qg && S.qg.sky, learn: S.qg && S.qg.learn }; });
  if (!(r2.okk && r2.map === 'qigong' && r2.at[0] === 91 && r2.at[1] === 33 && r2.npcs === 14 && r2.member && r2.sky && r2.learn)) r.fail.push('讀檔後不對 ' + JSON.stringify(r2));
  if (SHOT) {   // 截圖：碼頭與城（白天、夜裡）、總閣、機關林、飛車場、修機關面板、敵人、物品圖示、全圖
    const shot = async (name, fn, arg) => { await p.evaluate(fn, arg); await p.waitForTimeout(450); await p.screenshot({ path: `${SHOT}/${name}.png` }); };
    const place = (a) => { closePanel(); P.x = a[0]; P.y = a[1]; P._path = null; P.sat = 100; P.hp = maxHp(); S.t = Math.floor(S.t / 1440) * 1440 + a[2] * 60; SHL_TIME._force({ wx: 'clear' }); outBack(S.t - 1); P.x = a[0]; P.y = a[1]; for (const e of S.ents) if (e.k === 'mon' && !a[3]) e.dead = 1; UI.refresh(); };
    await shot('dock_day', place, [94, 40, 10]);
    await shot('town_day', place, [74, 40, 11]);
    await shot('town_night', place, [74, 40, 22]);
    await shot('ge_day', place, [62, 42, 10]);
    await shot('hall_day', place, [60, 20, 10]);
    await shot('fly_day', place, [26, 14, 10]);
    await shot('wood_day', (a) => { closePanel(); P.x = a[0]; P.y = a[1]; S.t = Math.floor(S.t / 1440) * 1440 + 600; S.qg.sky = 1; qgPlateShow(); UI.refresh(); }, [26, 48]);
    await shot('puzzle', () => { closePanel(); qgPuzzle(3); PANEL.on.cell('1,0'); PANEL.on.cell('2,0'); PANEL.on.cell('2,1'); PANEL.on.cell('2,1'); renderPanel(); });
    await shot('foes', () => { closePanel(); P.x = 66; P.y = 66; P._path = null; const L = ['qg_patrol', 'qg_blade', 'qg_boom', 'qg_birds', 'qg_spar', 'qg_yi', 'qg_bing'];
      L.forEach((m, i) => { const e = spawnFoe(m, 0, 0); e.x = 62 + (i % 4) * 2; e.y = 63 + ((i / 4) | 0) * 2; e.aw = i === 1 ? 1 : 0; }); UI.refresh(); });
    await shot('icons', () => { closePanel(); const ids = ['qg_gear', 'qg_spring', 'qg_bird', 'qg_xbow', 'qg_lamp', 'qg_dict', 'qg_cake', 'qg_jade', 'qg_core', 'qg_plan', 'qg_planw', 'qg_snare', 'qg_cog'];
      openPanel({ render() { return { title: '奇肱國的物品', body: '<div style="display:flex;flex-wrap:wrap">' + ids.map(id => `<div style="display:inline-block;margin:6px;text-align:center"><img src="${icoURL(id)}" style="width:64px;image-rendering:pixelated"><br>${ITEMS[id].n}</div>`).join('') + `</div><p><img src="${icoURL('f_tiangong')}" style="width:64px;image-rendering:pixelated"> 天工盟</p>` }; } }); });
    await shot('bigmap', () => { closePanel(); openPanel({ render() { return { title: '奇肱國', cls: 'wide map', body: `<img class="bigmap" src="${bigMapURL()}">` }; } }); });
  }
  console.log(JSON.stringify(r.out));
  console.log('ERRS', JSON.stringify(errs.slice(0, 8)));
  const fail = r.fail.concat(errs);
  console.log(fail.length ? 'FAIL ' + JSON.stringify(fail, null, 1) : 'qigong ok');
  await b.close();
  process.exit(fail.length ? 1 : 0);
})();
