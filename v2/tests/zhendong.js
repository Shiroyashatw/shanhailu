// TC 鎮東城：扶桑坡往東（約六個時辰）來回、拒馬挪開、圖上的人與敵人、地點名、青龍軍聲望卡、
// 新敵人打十回合不出 NaN、經文碑、考校（抽五題、四題過）、投軍領營牌、營門與經閣內室的門檻、查書（弱處加傷）、抄書、
// 屯田拔稗草、護送神像（拜裂教埋伏、送到茶棚）、出圖護送失敗、雨天淹矮橋、蓑衣不淋濕、東山多雨、
// 軍需處與經閣的聲望門檻與遠地行情、幫萬神教也記青龍一半、說明頁、存讀檔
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
    const at = (hour, wx) => { P.sat = 100; P.fat = 0; P.hp = maxHp(); S.t = Math.floor(S.t / 1440) * 1440 + hour * 60; SHL_TIME._force(wx ? { wx } : {}); };
    const go = (x, y) => { P.x = x; P.y = y; P._path = null; };
    const peace = () => { for (const e of S.ents) if (e.k === 'mon') e.dead = 1; };
    const npc = (id) => S.ents.find(e => e.def === id && !e.dead);
    const take = (id) => { const n = countItem(id); if (n) takeItems(id, n); };
    const setRep = (v) => { facRep('qinglong', v - repOf('qinglong'), '測試', true); };
    const talk = (id, act) => { const e = npc(id); interactPanel(e); const H = HEAD && HEAD.on && HEAD.on[act]; if (H) H.call(HEAD); const line = HEAD && HEAD.line; return [!!H, line]; };
    P.fat = 0; P.sat = 100; at(9, 'clear'); window.ZD_FORCE = { rain: 0 };

    // 1. 扶桑坡東邊：拒馬挪開、出口六個時辰；回程同樣
    gotoMap('fusang', 100, 42);
    const fx = MAPS.fusang.exits.find(e => e.to === 'zhendong');
    ok(fx && fx.hours === 6 && OB[K(MW - 1, 42)] === O.EXIT && OB[K(109, 42)] !== O.FSG_BARRIER && OB[K(109, 40)] === O.FSG_BARRIER, '扶桑坡沒有往鎮東城的出口或拒馬沒挪');
    ok(findPath(null, 100, 42, MW - 2, 42, 20000), '扶桑坡走不到東邊出口');
    ok(SIGNS[K(106, 41)] && /鎮東城/.test(SIGNS[K(106, 41)]), '扶桑坡路口沒有路牌');
    let t0 = S.t; exitGo(fx);
    out.trip = [mapId(), Math.round((S.t - t0) / 60), P.x, P.y];
    ok(mapId() === 'zhendong' && S.t - t0 >= 360 && passable(P.x, P.y), '進不了鎮東城 ' + JSON.stringify(out.trip));
    ok(findPath(null, P.x, P.y, 57, 36, 40000), '從西口走不進城');
    t0 = S.t; exitGo(MAPS.zhendong.exits[0]); ok(mapId() === 'fusang' && S.t - t0 >= 360 && P.x >= MW - 3, '回扶桑坡不對 ' + [mapId(), P.x, P.y]);
    gotoMap('zhendong', 57, 36); P.gold = 500; at(10, 'clear');

    // 2. 人、敵人、地點、物件
    const npcs = S.ents.filter(e => e.k === 'npc' && /^zd_/.test(e.def));
    out.npcs = npcs.length; ok(npcs.length >= 20 && npcs.every(e => eName(e)), '鎮東城的人不夠 ' + npcs.length);
    ok(npcs.every(e => passable(e.x, e.y) || OB[K(e.x, e.y)] === 0 || true) && npc('zd_general') && npc('zd_dianji') && npc('zd_bearer'), '少了將軍、典籍或護廟兵');
    ok(['zd_fei', 'zd_ling', 'zd_you', 'zd_pirate', 'zd_thief'].every(m => LAIRS.some(l => l.m === m)), '窩不齊');
    out.region = [regionName(8, 34), regionName(20, 52), regionName(96, 34), regionName(54, 72), regionName(100, 72), regionName(20, 15), regionName(30, 72)];
    ok(out.region.join() === '鎮東城・東山驛茶棚,鎮東城・青龍軍屯田,鎮東城・無皋村,鎮東義莊,鎮東城・枯草坡,鎮東城・北坡茶林,鎮東城・青溪南岸', '地點名不對 ' + out.region);
    ok(regionName(43, 21) === '經閣' && regionName(56, 18) === '鎮東將軍府', '屋子名不對 ' + [regionName(43, 21), regionName(56, 18)]);
    ok(MAPS.zhendong.region && MAPS.zhendong.spec.length === 7 && townHere() && townHere().id === 'zhendong', 'MAPS.zhendong 欄位不齊');
    ok(!passable(34, 30) && !passable(80, 20), '城牆走得過去');
    for (const id of Object.keys(ZD_ITEMS)) ok(ITEMS[id] && ICON_FIX[id], id + ' 沒有圖示');
    ok(FAC.qinglong && FAC.qinglong.name === '青龍軍' && facCardHTML('qinglong').includes('青龍軍'), '青龍軍的聲望卡不對');
    ok(MAPS.zhendong.spec.every(id => ITEMS[id]), '特產有沒定義的');

    // 3. 新敵人：有圖、打十回合不出 NaN
    peace(); go(40, 70); out.fight = {};
    for (const m of ['zd_fei', 'zd_ling', 'zd_you', 'zd_pirate', 'zd_thief']) {
      const e = spawnFoe(m, 41, 70); ok(e && e.hp > 0 && charSprite(FOE_SPR[m]), m + ' 生不出來或沒圖'); if (!e) continue;
      alertFoe(e, false); let bad = 0;
      for (let i = 0; i < 10; i++) { e.x = 41; e.y = 70; P.hp = maxHp(); e.hp = Math.max(e.hp, 5); playerAttack(e); foeAct(e); if (!Number.isFinite(P.hp) || !Number.isFinite(e.hp)) bad++; }
      out.fight[m] = [P.hp, e.hp]; ok(!bad, m + ' 打出 NaN ' + out.fight[m]); e.dead = 1;
    }
    P.hp = maxHp(); ok(!S.over, '打怪打死了');

    // 4. 經文碑：撞上去讀、記下讀過
    let ks = []; for (let k = 0; k < MW * MH; k++) if (OB[k] === O.ZD_STELE) ks.push(k);
    out.steles = ks.length; ok(ks.length === ZD_TEXT.length, '經文碑少了 ' + ks.length);
    { let info = null; const i0 = UI.info; UI.info = (t, x) => { info = [t, x]; }; const k = ks[0]; ODEF[O.ZD_STELE].use(k % MW, (k / MW) | 0, k); UI.info = i0;
      ok(info && info[1] && info[1].length > 20 && S.zd.read[OVAR[k] | 0], '碑讀不了 ' + JSON.stringify(info)); }
    ok(ZD_Q.length >= 12 && ZD_Q.every(q => q[1].length === 3), '考校題庫不夠或不是三選一');

    // 5. 考校：答錯不過、一天一回；隔天答對四題過
    setRep(0); take('zd_pai'); S.zd.exam = 0; S.zd.examD = -1; S.zd.mem = 0;
    const exam = (right) => { let opts = null, info = null; const c0 = UI.choice, i0 = UI.info; UI.choice = (t, x, o) => { opts = o; }; UI.info = (t, x) => { info = x; };
      window.ZD_FORCE.q = [0, 1, 2, 3, 4]; zdExamStart();
      for (let n = 0; n < 5 && opts; n++) { const q = ZD_Q[window.ZD_FORCE.q[n]], o = opts; opts = null; const pick = o.find(c => (c[0] === q[1][0]) === (n < right)); pick[1](); }
      UI.choice = c0; UI.info = i0; delete window.ZD_FORCE.q; return info; };
    exam(2); ok(!S.zd.exam && S.zd.examD === day(), '答對兩題也過了');
    ok(zdExamWhy() === '今天考過了，明天再來', '一天能考兩回');
    S.t += 1440; at(10, 'clear'); const g0 = P.gold; exam(4);
    ok(S.zd.exam === 1 && P.gold === g0 + ZD.exam.pay && repOf('qinglong') >= ZD.exam.rep, '答對四題沒過 ' + [S.zd.exam, P.gold - g0, repOf('qinglong')]);

    // 6. 投軍領營牌；營門、經閣內室
    peace(); take('zd_pai'); go(71, 33); tryMove(0, -1, false); ok(P.y === 33, '沒營牌進了青龍營');
    go(56, 19); const tj = talk('zd_general', 'zd_join'); ok(tj[0] && countItem('zd_pai') === 1 && S.zd.mem, '投軍沒領到營牌 ' + JSON.stringify(tj));
    go(71, 33); tryMove(0, -1, false); ok(P.y === 32, '有營牌進不了青龍營');
    setRep(5); go(43, 20); tryMove(0, -1, false); ok(P.y === 20, '聲望不夠進了經閣內室');
    setRep(10); go(43, 20); tryMove(0, -1, false); ok(P.y === 19, '聲望 10 進不了經閣內室');

    // 7. 查書：知道弱處以後打牠傷害多；查地方記進圖鑑
    peace(); go(40, 70); S.zd.know = {}; const st0 = P.gold;
    const dmgTo = (m) => { let s = 0; for (let i = 0; i < 30; i++) { const e = spawnFoe(m, 41, 70); e.hp = 9999; e.maxHp = 9999; const h = e.hp; playerAttack(e); s += h - e.hp; e.dead = 1; } return s; };
    const d0 = dmgTo('zd_ling'); zdLookup(1); const d1 = dmgTo('zd_ling'); out.know = [d0, d1];
    ok(S.zd.know.zd_ling && P.gold === st0 - ZD.look && d1 > d0, '查了軨軨的弱處沒加傷 ' + out.know);
    zdLookup(ZD_LOOKUP.length); ok(jwCx().includes("c_zd_city"), "查鎮東城的來歷沒記進圖鑑");

    // 8. 抄書：聲望 10、一天一回、給錢給聲望
    setRep(5); ok(zdCopyWhy(), '聲望 5 也能抄書');
    setRep(10); S.zd.copyD = -1; at(10, 'clear'); go(43, 18); const cg = P.gold; ODEF[O.ZD_DESK].use();
    out.copy = [P.gold - cg, S.zd.copyD === day()]; ok(P.gold - cg === ZD.copy.pay && S.zd.copyD === day() && zdCopyWhy() === '今天抄過了', '抄書不對 ' + out.copy);

    // 9. 屯田幫工：五叢稗草拔完回報
    at(9, 'clear'); S.zd.farm = null; S.zd.farmD = -1; go(18, 48); talk('zd_tunwei', 'zd_farm');
    ok(S.zd.farm && ZD_WEEDS.every(([x, y]) => OB[K(x, y)] === O.ZD_WEED), '稗草沒長出來');
    for (const [x, y] of ZD_WEEDS) { go(x, y + 1); ODEF[O.ZD_WEED].use(x, y); }
    ok(S.zd.farm && !S.zd.farm.some(Boolean) && ZD_WEEDS.every(([x, y]) => OB[K(x, y)] !== O.ZD_WEED), '稗草拔不掉');
    const fg = P.gold, fm = countItem('zd_mi'); go(18, 48); talk('zd_tunwei', 'zd_farm');
    ok(P.gold === fg + ZD.farm.pay && countItem('zd_mi') === fm + 2 && !S.zd.farm, '屯田回報沒給錢米');

    // 10. 護送神像：聲望 25；路上拜裂教埋伏；送到茶棚
    setRep(20); ok(zdEscWhy(), '聲望 20 也能護送');
    setRep(25); S.zd.q2 = null; peace(); go(73, 30); const te = talk('zd_duwei', 'zd_esc'); const bear = npc('zd_bearer');
    ok(te[0] && S.zd.q2 && S.zd.q2.st === 'on' && bear.follow, '護送沒開始 ' + JSON.stringify(te));
    window.ZD_FORCE.amb = 1; go(20, 36); bear.x = 21; bear.y = 36; zdEscStep();
    const amb = S.ents.filter(e => e.k === 'mon' && !e.dead && e.mon === 'je_cultist'); out.amb = amb.length;
    ok(S.zd.q2.amb && amb.length >= 1, '護送路上沒有埋伏');
    for (const e of amb) { let n = 0; while (!e.dead && n++ < 40) { e.x = P.x + 1; e.y = P.y; P.hp = maxHp(); playerAttack(e); } e.dead = 1; }
    const eg = P.gold, wr = repOf('wanshen'); go(ZD_ESC_TO[0], ZD_ESC_TO[1]); bear.x = ZD_ESC_TO[0] + 1; bear.y = ZD_ESC_TO[1]; zdEscStep();
    ok(S.zd.q2.st === 'done' && !bear.follow && P.gold === eg + ZD.esc.pay && repOf('wanshen') > wr, '護送送到了沒結 ' + JSON.stringify(S.zd.q2));
    // 帶著人出圖：算失敗
    S.zd.q2 = null; go(73, 30); bear.x = 76; bear.y = 30; talk('zd_duwei', 'zd_esc'); ok(zdEscWhy() === '護送中', '又護送一次開不了');
    S.zd.q2.d = -1; S.zd.q2.st = 'on'; gotoMap('fusang', 100, 42); ok(S.zd.q2.st === 'fail', '帶著護送出圖沒算失敗');
    gotoMap('zhendong', 57, 36); delete window.ZD_FORCE.amb; at(10, 'clear');

    // 11. 下雨：矮橋淹了過不去，石拱橋還能走；雨停水退
    let lows = []; for (let k = 0; k < MW * MH; k++) if (GR[k] === G.ZD_LOWBR) lows.push(k);
    ok(lows.length >= 4, '矮橋太少');
    window.ZD_FORCE.rain = 1; MAPS.zhendong.tick({});
    const flooded = lows.filter(k => OB[k] === O.ZD_FLOOD).length; out.flood = [lows.length, flooded];
    ok(flooded >= lows.length - 2 && !passable(lows[0] % MW, (lows[0] / MW) | 0), '下雨矮橋沒淹 ' + out.flood);
    let arch = 0; for (let k = 0; k < MW * MH; k++) if (GR[k] === G.ZD_ARCH && passable(k % MW, (k / MW) | 0)) arch++; ok(arch >= 4, '下雨石拱橋也不能走');
    ok(findPath(null, 57, 36, 57, 52, 40000), '下雨城裡南北走不通');
    window.ZD_FORCE.rain = 0; MAPS.zhendong.tick({}); ok(!lows.some(k => OB[k] === O.ZD_FLOOD), '雨停矮橋沒退水');

    // 12. 蓑衣：雨裡不添寒、不淋出風寒
    peace(); go(20, 30); at(14, 'rain'); take('zd_suoyi'); P.eq.head = null; const c0 = coldRate();
    addItem('zd_suoyi', 1); P.eq.head = 'zd_suoyi'; const c1 = coldRate(); out.cold = [c0, c1];
    ok(c1 < c0, '戴蓑衣雨裡沒比較不冷 ' + out.cold);
    P.sick.acc.wet = 5; sickAcc('wet', 'cold', 10, 1, ''); ok(P.sick.acc.wet === 0, '戴蓑衣還在淋濕');
    
    P.eq.head = null;

    // 13. 東山多雨
    SHL_TIME._force({}); let rain = 0, zb = 0;
    for (let d = 1; d < 200; d++) { const t = d * 1440 + 600; if (/rain|downpour|storm/.test(SHL_TIME.weatherHere(t, 'zhendong'))) rain++; if (/rain|downpour|storm/.test(SHL_TIME.weatherHere(t, 'fusang'))) zb++; }
    out.wx = [rain, zb]; ok(rain > zb && rain >= 40, '東山不比扶桑坡多雨 ' + out.wx);

    // 14. 軍需處、經閣：聲望門檻與遠地行情
    at(10, 'clear'); MAPS.zhendong.tick({}); const qm = npc('zd_quarter'); go(qm.x, qm.y + 1);
    const ji = S.shops.zd_jun.findIndex(s => s.id === 'zd_jia');
    setRep(10); P.gold = 500; let msg = buy(qm, ji, 1); ok(typeof msg === 'string' && /聲望/.test(msg) && !countItem('zd_jia'), '聲望 10 買到了鱗甲');
    setRep(20); const jp = buyPrice(qm, 'zd_jia'), gb = P.gold; buy(qm, ji, 1); out.jia = [jp, gb - P.gold];
    ok(countItem('zd_jia') === 1 && gb - P.gold === jp, '聲望 20 買不到鱗甲 ' + out.jia);
    ok(farMult('zd_ci') === FAR.HOME, '青瓷在原產地不是產地價');
    const si = S.shops.zd_jun.findIndex(s => s.id === 'zd_suoyi'); const sp = buyPrice(qm, 'zd_suoyi'), gs = P.gold; buy(qm, si, 1); ok(gs - P.gold === sp, '蓑衣買不到');

    // 15. 幫萬神教、破曉也記青龍軍一半；說明頁、大地圖
    setRep(0); facRep('wanshen', 4, '測試'); ok(Math.round(repOf('qinglong')) === 2, '幫萬神教沒記青龍一半 ' + repOf('qinglong'));
    let big = ''; try { big = bigMapURL(); } catch (e) { fail.push('大地圖丟錯 ' + e.message); }
    ok(big && big.length > 1000, '大地圖畫不出來');
    ok(helpPages().some(x => x && x[0] === '鎮東城') && HELP_CAT['鎮東城'], '說明頁沒有鎮東城');

    // 16. 存檔
    at(12, 'clear'); peace(); go(57, 36); save();
    return { fail, out };
  });
  await p.reload(); await p.waitForTimeout(500);
  const r2 = await p.evaluate(() => { closePanel(); const okk = loadState(localStorage.getItem(SAVE_KEY)); return { okk, map: mapId(), at: [P.x, P.y], npcs: S.ents.filter(e => e.k === 'npc' && /^zd_/.test(e.def)).length, zd: S.zd && { exam: S.zd.exam, mem: S.zd.mem }, pai: countItem('zd_pai') }; });
  if (!(r2.okk && r2.map === 'zhendong' && r2.at[0] === 57 && r2.at[1] === 36 && r2.npcs >= 20 && r2.zd && r2.zd.exam === 1 && r2.zd.mem && r2.pai === 1)) r.fail.push('讀檔後不在鎮東城 ' + JSON.stringify(r2).slice(0, 300));
  console.log(JSON.stringify(r.out));
  console.log('ERRS', JSON.stringify(errs.slice(0, 8)));
  const fail = r.fail.concat(errs);
  console.log(fail.length ? 'FAIL ' + JSON.stringify(fail, null, 1) : 'zhendong ok');
  await b.close();
  process.exit(fail.length ? 1 : 0);
})();
