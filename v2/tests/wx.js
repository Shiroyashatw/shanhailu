// V2-JB 天候加深：風四級（寒意、燒柴、生火、弓弩、時鐘旁的牌子）、大霧迷路、雨天毒油、積雪、店家提早收攤、路人與繁榮、
// 颶風（腳程、出鎮確認兩次、生不起火、露宿風險、倒木清路、撿柴加倍）、寒流、熱旱（消耗、藥叢、熱症、野火）、雷擊、看天色、鴉巢、鎮民提醒、眼下、說明頁、存讀檔
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForTimeout(500);
  const r = await p.evaluate(() => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const F = (o) => { window.WX_FORCE = Object.assign({ wind: 0, dir: 'W', kind: 'clear', event: null }, o); };
    const at = (h, d) => { S.t = ((d === undefined ? 40 : d) - 1) * 1440 + Math.round(h * 60); };
    const peace = () => { S.ents = S.ents.filter(e => e.k !== 'mon'); };
    const field = () => { peace(); P.x = 74; P.y = 53; };   // 鎮南荒野的草地（不在遮蔽處、不在路上）
    const lastLogs = (n) => S.log.slice(-n).map(l => l.t).join('｜');
    P.sat = 100; P.fat = 0; P.hp = maxHp();

    // 0. ACT_FAST 沒開鉤：效果關著
    window.WX_FORCE = null; field(); at(10);
    ok(wxWind().level === 0 && wxColdAdd() === 0 && wxEv() === null, 'ACT_FAST 沒開鉤時天候效果應該關著');

    // 1. 風：寒意、燒柴、生火、弓弩
    F({ wind: 0 }); const c0 = wxColdAdd(), b0 = burnH();
    F({ wind: 2 }); const c2 = wxColdAdd(), li2 = lightInfo();
    F({ wind: 3 }); const c3 = wxColdAdd(), b3 = burnH(); at(23); F({ wind: 0 }); const r0 = coldRate(); F({ wind: 3 }); out.windNight = coldRate() - r0; at(10);
    out.wind = { c0, c2, c3, b0, b3, h2: li2.hours };
    ok(c3 - c0 === 3 && c2 - c0 === 2, '風的寒意不是 +2／+3 ' + JSON.stringify(out.wind)); ok(out.windNight === 3, '夜裡狂風寒意速率沒 +3：' + out.windNight);
    ok(b3 === b0 * 0.5, '狂風每根柴應燒一半');
    F({ wind: 0 }); const h0 = lightInfo().hours; ok(li2.hours === h0 + 0.5, '大風生火沒有多半小時');
    F({ wind: 3 }); P.inv = P.inv.filter(i => i.id !== 'tarp'); ok(/狂風/.test(lightInfo().block), '狂風沒遮蔽應生不起火：' + lightInfo().block);
    addItem('tarp', 1); ok(!lightInfo().block, '有油布棚狂風應生得起火'); takeItems('tarp', 1);
    addItem('bow', 1); P.attr.shen = 12; equip('bow');
    F({ wind: 0 }); const hb0 = hitChance(); F({ wind: 3 }); const hb3 = hitChance(); F({ wind: 0, kind: 'heavyfog' }); const hbf = hitChance();
    out.bow = [hb0, hb3, hbf]; ok(Math.abs(hb0 - hb3 - 0.30) < 1e-9 && Math.abs(hb0 - hbf - 0.15) < 1e-9, '弓弩命中沒照風與大霧扣 ' + out.bow);
    unequip('main');
    // V2-LC：雨絲的斜度跟風向（東風往西斜＝正、西風往東＝負、越大越斜；無風、南北風幾乎直落）
    F({ wind: 3, dir: 'E' }); const se = wxSlant(); F({ wind: 1, dir: 'W' }); const sw = wxSlant(); F({ wind: 0 }); const sl0 = wxSlant(); F({ wind: 2, dir: 'N' }); const sn = wxSlant();
    out.slant = [se, sw, sl0, sn]; ok(se > 2 && sw < 0 && sw > -2 && sl0 < 0.2 && sn < 0.2, '雨的斜度沒跟風 ' + out.slant);
    // 時鐘旁的牌子與說明
    F({ wind: 3, dir: 'W' }); UI.refresh(); const wt = document.querySelector('#c-time .wxw');
    ok(wt && /狂風西/.test(wt.textContent) && /寒意每小時 \+3/.test(statTip('wind')), '時鐘旁沒有風級或說明不對：' + (wt && wt.textContent));
    // 「遇險」：狂風在野外，野獸察覺距離 ×1.15
    F({ wind: 0 }); const s0 = SHL_TIME.stealthMult(S.t); F({ wind: 3 }); ok(Math.abs(SHL_TIME.stealthMult(S.t) / s0 - 1.15) < 1e-9, '狂風野外的察覺倍率不是 1.15');

    // 2. 大霧迷路：走進另一處，三成（固定擲中）多繞 1–2 小時
    F({ kind: 'heavyfog', roll: true, u: 0 }); peace(); wxS().lost = -1e9;
    let st = null;
    for (let y = 2; y < MH - 2 && !st; y++) for (let x = 2; x < MW - 2 && !st; x++) { const a = areaAt(x, y), b = areaAt(x + 1, y); if (b && a !== b && !inTown(x, y) && passable(x, y) && passable(x + 1, y) && !ROAD[K(x + 1, y)] && !ROAD[K(x, y)] && !entAt(x + 1, y)) st = [x, y]; }
    ok(!!st, '找不到兩處之間的邊');
    if (st) { P.x = st[0]; P.y = st[1]; const t0 = S.t; tryMove(1, 0); out.lost = S.t - t0; ok(out.lost >= 60 && /走岔/.test(lastLogs(4)), '大霧沒有迷路：' + out.lost + ' ' + lastLogs(3)); }
    F({ kind: 'heavyfog' }); wxS().lost = -1e9; ok(!wxRoll(0.3), '沒開 roll 時迷路不該擲');

    // 3. 雨天毒油：擲不中就沒毒進去
    F({ kind: 'rain', u: 0.9 }); field(); const foe = spawnFoe('wolf', 76, 53); addItem('blade_short', 1); equip('blade_short'); P.oil = { n: 2, w: P.eq.main }; oilHit(foe);
    ok(!foe.poison && P.oil && P.oil.n === 1, '雨天毒油應該一半沒毒進去'); F({ kind: 'clear' }); oilHit(foe); ok(foe.poison > 0, '晴天毒油沒毒進去'); foe.dead = 1; peace(); P.oil = null; unequip('main');

    // 4. 積雪：昨天大雪，今天走起來慢
    F({}); field(); const pace0 = wxPace(); F({ pack: true }); const pace1 = wxPace();
    ok(Math.abs(pace1 / pace0 - SHL_DATA.WX.SNOWPACK.wild) < 1e-9, '積雪沒有變慢 ' + [pace0, pace1]);

    // 5. 大雪 17:00 店家收攤、掌櫃回後屋、門上鎖
    F({ kind: 'blizzard' }); P.x = 83; P.y = 30; at(16);
    ok(isOpen('hy_market'), '大雪 16:00 雜貨鋪就關了'); at(17.5);
    ok(!isOpen('hy_market') && /大雪/.test(festShutLine('hy_market')), '大雪 17:30 雜貨鋪還開著：' + festShutLine('hy_market'));
    const qd = DEF.np_qian, an = anchorOf(qd, 17); ok(an[1] === qd.bed[0] && an[2] === qd.bed[1], '收攤後掌櫃沒回後屋');
    const mk = Object.keys(DOORS).map(Number).find(k => BLD[DOORS[k].b].id === 'hy_market' && !DOORS[k].inner);
    ok(mk !== undefined && lockFor(mk) > 0, '收攤後店門沒鎖');
    F({ kind: 'clear' }); ok(isOpen('hy_market') && lockFor(mk) === 0, '晴天 17:30 雜貨鋪應該開著');
    ok(isOpen('hy_inn'), '客棧不該收攤');

    // 6. 颶風來襲：14:00 收攤、沒有路人、繁榮、腳程、出鎮走兩次、生不起火、露宿 ×3
    F({ event: 'typhoon', phase: 'strike' }); at(14.5); P.x = 83; P.y = 30;
    ok(!isOpen('hy_market') && /颶風/.test(festShutLine('hy_market')), '颶風 14:30 雜貨鋪還開著');
    ok(![...twWant().out].some(id => /^tw_huiyao\d+$/.test(id)), '颶風來襲還有路人');
    F({ event: null, kind: 'rain' }); at(10); ok(twWant().out.size >= 0, ''); const nRain = [...twWant().out].filter(id => /^tw_huiyao\d+$/.test(id)).length;
    F({ event: null }); const nClear = [...twWant().out].filter(id => /^tw_huiyao\d+$/.test(id)).length; out.crowd = [nClear, nRain];
    ok(nRain === Math.round(nClear * 0.8), '雨天路人沒少兩成 ' + out.crowd);
    const snap = JSON.stringify(twS()), dd = day() - 1, runP = (k) => { S.towns = JSON.parse(snap); F({ kind: k }); twTick(dd); return twOf('huiyao').P; };
    out.townP = [runP('clear'), runP('downpour')]; S.towns = JSON.parse(snap);
    ok(Math.abs(out.townP[0] - out.townP[1] - 0.3) < 0.011, '大雨天的繁榮沒有少 0.3 ' + out.townP);
    at(10); field(); P.fat = 0;
    const p0 = (F({}), wxPace()); F({ event: 'typhoon', phase: 'strike', roll: true, kind: 'downpour' }); const p1 = wxPace(); out.tyPace = [p0, p1];
    ok(Math.abs(p1 / p0 - 0.6 * SHL_DATA.TIME.WX_SPEED.downpour.wild) < 1e-9, '颶風野外腳程不對 ' + out.tyPace);
    ok(/颶風/.test(lightInfo().block), '颶風沒天然遮蔽應生不起火');
    const rk = campRisk(S.t); F({ kind: 'downpour' }); const rk0 = campRisk(S.t); out.risk = [rk0, rk];
    ok(rk > rk0 * 1.9, '颶風露宿風險沒有變大 ' + out.risk);
    // 出鎮：南門口往外走，第一次停下、第二次才出去
    F({ event: 'typhoon', phase: 'strike', roll: true }); peace(); let gate = null;
    for (let y = 30; y < 50 && !gate; y++) if (inTown(83, y) && !inTown(83, y + 1) && passable(83, y + 1)) gate = [83, y];
    P.x = gate[0]; P.y = gate[1]; tryMove(0, 1); ok(P.y === gate[1] && /再按一次/.test(lastLogs(2)), '颶風出鎮第一次就走出去了');
    tryMove(0, 1); ok(P.y === gate[1] + 1, '颶風出鎮第二次還是沒走出去');

    // 7. 颶風過後：五處倒木、撞上去清路 3 小時、疲累 +12；林地撿柴加倍；藥叢 −1
    F({ event: 'typhoon', phase: 'after', day: 1 }); peace(); at(9); passTime(2, { safe: 1 });
    ok(WX_LOGS.every(L => L.every(([x, y]) => OB[K(x, y)] === O.WX_LOG)), '颶風過後野徑上沒有倒木');
    ok(/倒了樹/.test(S.log.map(l => l.t).join()), '颶風過後沒說一聲');
    // V2-LC：一排倒木往兩邊倒到擋路的地形為止（每邊最多 WX_LOG_EXT 格），不能從旁邊一步繞過
    const xr = (i, s) => (s ? Math.max : Math.min)(...WX_LOGS[i].map(c => c[0]));
    out.rows = WX_ROWS.map(L => L.length);
    ok(WX_ROWS.every((L, i) => L.length > WX_LOGS[i].length && L.every(([x, y]) => OB[K(x, y)] === O.WX_LOG)
      && [[L[0][0] - 1, L[0][1]], [L[L.length - 1][0] + 1, L[0][1]]].every(([x, y], s) => !wxLogFree(x, y) || Math.abs(x - xr(i, s)) > WX_LOG_EXT)), '倒木沒往兩邊倒成一排 ' + out.rows);
    ok(WX_LOGS.every((L, i) => !passable(xr(i, 0) - 1, L[0][1]) && !passable(xr(i, 1) + 1, L[0][1])), '倒木旁邊一格還是走得過去 ' + JSON.stringify(WX_LOGS.map((L, i) => [[xr(i, 0) - 1, L[0][1]], [xr(i, 1) + 1, L[0][1]]].filter(([x, y]) => passable(x, y)).map(([x, y]) => [x, y, OB[K(x, y)], ROAD[K(x, y)], GR[K(x, y)]]))));
    const [lx, ly] = WX_LOGS[1][1]; P.x = lx; P.y = ly - 1; P.fat = 0; const t1 = S.t; tryMove(0, 1);
    out.clear = { mins: S.t - t1, fat: Math.round(P.fat) };
    ok(out.clear.mins === 180 && out.clear.fat >= 10 && OB[K(lx, ly)] !== O.WX_LOG && WX_LOGS[0].every(([x, y]) => OB[K(x, y)] === O.WX_LOG), '清路不對 ' + JSON.stringify(out.clear));
    ok(ODEF[O.WX_LOG].hint().act === '清路', '倒木的提示不對');
    F({ event: 'typhoon', phase: 'after', day: 3 }); passTime(2, { safe: 1 }); ok(OB[K(WX_LOGS[0][0][0], WX_LOGS[0][0][1])] !== O.WX_LOG, '兩日後倒木沒消失');
    F({ event: 'typhoon', phase: 'after', day: 1 }); const qa = AREAS.find(a => a[0] === '青霧藥林'); let tree = null;
    for (let y = qa[2] - qa[4]; y <= qa[2] + qa[4] && !tree; y++) for (let x = qa[1] - qa[3]; x <= qa[1] + qa[3] && !tree; x++) if (OB[K(x, y)] === O.TREE && inArea(qa, x, y)) tree = [x, y];
    const wood0 = countItem('wood') + countItem('wood_wet'); gatherWood(tree[0], tree[1], 1);
    out.wood = countItem('wood') + countItem('wood_wet') - wood0; ok(out.wood > 0 && out.wood % 2 === 0 && /多撿了/.test(lastLogs(3)), '颶風過後林地撿柴沒有加倍：' + out.wood + lastLogs(2));
    F({}); const hc = herbCap(3); F({ event: 'typhoon', phase: 'after' }); ok(herbCap(3) === hc - 1, '颶風過後藥叢沒有 −1');

    // 8. 寒流：寒意 +2、夜裡 +3；風寒機率 ×2
    field(); at(10); F({}); const cw0 = wxColdAdd(); F({ event: 'cold', phase: 'strike' }); const cw1 = wxColdAdd();
    at(23); F({}); const cn0 = wxColdAdd(); F({ event: 'cold', phase: 'strike' }); const cn1 = wxColdAdd();
    out.coldwave = [cw1 - cw0, cn1 - cn0]; ok(out.coldwave[0] === 2 && out.coldwave[1] === 3, '寒流的寒意不對 ' + out.coldwave);
    let base = null; const sc0 = sickCatch; sickCatch = (id, pp) => { base = pp; return false; }; sickFix(); P.sick.acc.cold = 99; sickAcc('cold', 'fenghan', 4, 0.2, 'cold'); sickCatch = sc0;
    ok(Math.abs(base - 0.4) < 1e-9, '寒流風寒機率沒有加倍：' + base);

    // 9. 熱旱：消耗 ×1.15、藥叢 −1、熱症、野火
    field(); at(10); F({}); const fm0 = sickFx().fatMult; F({ event: 'drought', phase: 'strike' }); ok(Math.abs(sickFx().fatMult / fm0 - 1.15) < 1e-9, '熱旱疲累沒有 ×1.15');
    F({}); const hd = herbCap(3); F({ event: 'drought', phase: 'strike' }); ok(herbCap(3) === hd - 1, '熱旱藥叢沒有 −1');
    { const m0 = mapId(), x0 = P.x, y0 = P.y; WXT = -1; ok(wxDroughtLook(), '熱旱晴天在灰窯原沒有曬黃的畫面');   // 第 37 批 7I：北山雪原、下雪天不染黃
      F({ event: 'drought', phase: 'strike', kind: 'snow' }); WXT = -1; ok(!wxDroughtLook(), '熱旱下雪天還是染黃');
      gotoMap('zhenbei', 2, 35); F({ event: 'drought', phase: 'strike' }); WXT = -1; ok(!wxDroughtLook(), '熱旱把鎮北城的雪原染黃'); gotoMap(m0, x0, y0); F({ event: 'drought', phase: 'strike' }); WXT = -1; }
    sickCure('re'); P.sick.imm = {}; const sr0 = sickRoll; sickRoll = () => 0; at(8); passTime(390, { safe: 1 }); peace(); sickRoll = sr0;
    ok(sickHas('re'), '熱旱白天在野外 6 小時沒有中暑');
    sickCure('re'); P.hp = maxHp();
    F({ event: 'drought', phase: 'strike', roll: true, u: 0 }); peace(); let sp = null;
    for (let y = qa[2] - 2; y <= qa[2] + 2 && !sp; y++) for (let x = qa[1] - 4; x <= qa[1] + 4 && !sp; x++) if (passable(x, y) && passable(x + 1, y) && !ROAD[K(x, y)] && !ROAD[K(x + 1, y)] && OB[K(x + 1, y)] === 0 && !campBan(x, y)) sp = [x, y];
    P.x = sp[0]; P.y = sp[1]; P.fx = 1; S.fires = []; addItem('wood', 2); addItem('tinder', 1); const hp1 = P.hp; campLight();
    out.fire = { hp: hp1 - P.hp, blaze: S.wx.blaze && S.wx.blaze.c.length, fires: S.fires.length };
    ok(out.fire.hp >= 4 && out.fire.hp <= 8 && out.fire.blaze >= 3 && !out.fire.fires && /野火|林子/.test(lastLogs(3)), '野火不對 ' + JSON.stringify(out.fire));

    // 10. 雷雨季：空曠處被雷打
    F({ event: 'thunder', phase: 'strike', storm: true, roll: true, u: 0 }); peace(); P.hp = maxHp();
    const ch = AREAS.find(a => a[0] === '野徑岔口'); P.x = ch[1] + 2; P.y = ch[2] + 2; if (!passable(P.x, P.y)) P.x++;
    at(14.9); const hp2 = P.hp; passTime(10, { safe: 1 }); out.bolt = hp2 - P.hp;   // 雷打 8–16，被打之後那幾分鐘會回一點血（不到 1）
    ok(out.bolt > 7 && out.bolt <= 16 && WX_BOLT && /雷/.test(lastLogs(4)), '空曠處沒被雷打 ' + out.bolt + ' ' + lastLogs(3));
    field(); at(15.9); const hp3 = P.hp; passTime(10, { safe: 1 }); ok(P.hp >= hp3 - 1, '不空曠的地方也被雷打');
    P.hp = maxHp();
    // 10b. 雷陣雨把沒遮的營火澆熄（剩灰、日誌、飄字）；火旁搭了油布棚的不會；颶風來襲不在天然遮蔽的也熄（V2-LC，舊版 fireDoused）
    const douse = (tarp, ev) => {
      F({}); field(); at(13); S.fires = []; S.tarp = null; P.inv = P.inv.filter(i => i.id !== 'tarp'); if (tarp) { addItem('tarp', 1); S.tarp = { x: P.x, y: P.y }; }
      addItem('wood', 4); addItem('tinder', 1); campLight(); const f = S.fires[0], n0 = FLOATS.length; F(ev); passTime(2, { safe: 1 });
      return { st: f && fireState(f), ob: f && OB[K(f.x, f.y)], fl: FLOATS.slice(n0).some(x => /澆熄/.test(x.text)) };
    };
    out.douse = [douse(false, { event: 'thunder', phase: 'strike', storm: true, kind: 'downpour' }), douse(true, { event: 'thunder', phase: 'strike', storm: true, kind: 'downpour' }), douse(false, { event: 'typhoon', phase: 'strike' }), douse(false, { kind: 'downpour' })];
    ok(out.douse[0].st === 'ash' && out.douse[0].ob === O.ASHES && out.douse[0].fl && /澆熄/.test(lastLogs(8)), '雷陣雨沒把營火澆熄 ' + JSON.stringify(out.douse));
    ok(out.douse[1].st === 'fire' && out.douse[2].st === 'ash' && out.douse[3].st === 'fire', '油布棚、颶風、平常的大雨澆熄的規則不對 ' + JSON.stringify(out.douse));
    S.fires = []; fireSync(); P.inv = P.inv.filter(i => i.id !== 'tarp'); S.tarp = null;

    // 11. 預兆：看天色、鴉巢、鎮民、橫幅、眼下
    F({ event: 'typhoon', phase: 'omen' }); field(); at(18);
    P.prof.ying.lv = 30; skyRead(); ok(/看雲腳：明天/.test(lastLog()) && !/颶風/.test(lastLog()), '野營 30 傍晚應看得出明天、看不出前兆：' + lastLog());
    at(10); skyRead(); ok(/天色還早/.test(lastLog()), '野營 30 白天不該看得出明天');
    P.prof.ying.lv = 50; at(18); skyRead(); ok(/颶風要來/.test(lastLog()) && /風勢/.test(lastLog()), '野營 50 看不出颶風前兆：' + lastLog());
    window.WX_FORCE = null; const fc = SHL_TIME.forecast(S.t, 3); ok(fc.length === 3 && fc.every(f => f.wind && f.weather), '預報不是三天');
    F({ event: 'typhoon', phase: 'omen' });
    const lines = WX_OMEN_NPC.map(id => wxOmenLine(id)).filter(Boolean); ok(lines.length >= 1 && lines.every(o => /颶風|膝蓋/.test(o.text)), '前兆日鎮民不提醒：' + lines.length);
    P.x = 83; P.y = 30; const liu = S.ents.find(e => e.def === 'np_liu'); wxS().told = {};
    if (liu && wxOmenLine('np_liu')) { P.x = liu.x + 1; P.y = liu.y; if (!passable(P.x, P.y)) P.x = liu.x - 1; passTime(2, { safe: 1 }); ok(/柳三娘/.test(lastLogs(6)) && /颶風/.test(lastLogs(6)), '劉娘子在身邊沒主動提醒：' + lastLogs(3)); }
    // 鴉巢：3 兩、三天
    facS().crow = 8; const yc = mkNpc(DEF.yc_crow); P.gold = 10; ycPanel(yc);
    const row = HEAD.rows().flat().find(x => x.act === 'yc_wx'); ok(row && /3 兩・未來 3 日/.test(row.extra), '鴉巢問天候的價錢不對：' + (row && row.extra));
    HEAD.on.yc_wx.call(HEAD); const ycL = S.log.slice(-3).map(l => l.t).find(t => /第 \d+ 日/.test(t)) || lastLog();   // 後面可能跟一句行程的結算（第 42 批），不一定是最後一句
    ok(P.gold === 7 && (ycL.match(/第 \d+ 日/g) || []).length === 3, '鴉巢沒說三天：' + ycL); headClose();
    // 橫幅與眼下
    window.GUIDE_FORCE = true; wxS().said = ''; wxS().ban = ''; document.querySelectorAll('#facban .fb').forEach(e => e.remove());
    passTime(2, { safe: 1 }); ok([...document.querySelectorAll('#facban .fb')].some(e => /颶風明天要來/.test(e.textContent)), '颶風前兆沒有橫幅');
    gX().ret = 0; const now = gdNow(); ok(now[0] && /颶風/.test(now[0].text) && now[0].warn, '眼下沒排颶風：' + JSON.stringify(now[0]));
    window.GUIDE_FORCE = false;

    // 12. 說明頁、存讀檔
    const hp = helpPages().find(x => x[0] === '天候'); ok(hp && HELP_CAT['天候'] === 1 && /颶風/.test(hp[1]), '說明頁「天候」不對');
    F({ event: 'typhoon', phase: 'after', day: 1 }); passTime(2, { safe: 1 }); wxS().clr.d.push(3); const sv = serialize();
    newGame(); ok(!S.wx || !S.wx.clr || !S.wx.clr.d.length, '新遊戲還留著清過的倒木');
    ok(loadState(sv) && S.wx.clr.d.includes(3), '讀檔後清過的倒木沒記著');
    delete S.wx; ok(wxS().clr && wxS().told, '舊存檔沒補 S.wx');
    window.WX_FORCE = null; SHL_TIME._force({});
    return { fail, out };
  });
  console.log(JSON.stringify(r.out));
  console.log(r.fail.length ? 'FAIL\n' + r.fail.join('\n') : 'PASS');
  console.log('ERRS', JSON.stringify(errs.slice(0, 8)));
  await b.close();
  if (r.fail.length || errs.length) process.exit(1);
})();
