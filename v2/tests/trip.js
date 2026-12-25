// 第 42 批 2A 一趟（trip.js）：
// 一、在鎮裡／在外：每張有鎮的圖，鎮中心算在鎮裡、圖上最遠的野地算在外；自己的家算在鎮裡
// 二、S.trip：出門開一趟、存讀檔讀得回來、舊存檔沒有這一欄人在外面就當場開一趟（收穫從零起算）
// 三、收穫：在外撿的記、買的不算（買賣面板、先付錢再拿）、吃掉的照剩的算、值多少兩
// 四、地城名冊：每一座把人放進去 tpDun() 回得對；首領倒了 boss() 變真
// 五、險度：開局的角色 古窯 ≤ 祭窟 ≤ 裂口、三座不全同一級；穿上鎮上那一檔，古窯是「穩」
// 六、資訊列「這一趟」：在外才有；世界鐘開著站在鎮外，跨過一天跟著變
// 七、回來結一句、S.trips 最多 12 趟、不算的一趟不說、tpEndAdd、tpFallAdd（倒下時人還在原地）
// 八、行程頁（角色面板）：點分頁、點一格看細節
// 九、實走：真的按鍵從灰窯鎮走出南門、打一隻、撿東西、走回來，看資訊列與那一句。截圖存 SHOTS_2A（沒給就 /tmp/v2trip）
const { mk } = require('./keylib');
const fs = require('fs');
const OUT = process.env.SHOTS_2A || '/tmp/v2trip'; fs.mkdirSync(OUT, { recursive: true });
(async () => {
  process.env.SHOTS = '0';   // keylib 不另存 png；這支自己存 jpg
  const T = mk('trip', OUT), ok = T.ok; T.limit(900);
  const p = await T.open();
  const ev = (f, a) => p.evaluate(f, a);
  const shot = async (n) => { await p.waitForTimeout(150); await p.screenshot({ path: `${OUT}/${n}.jpg`, type: 'jpeg', quality: 70 }); };
  const calm = () => ev(() => { SHL_TIME.weatherHere = () => 'clear'; if (PANEL) closePanel(); headClose(); S.over = null; S.arrest = null; P.hp = maxHp(); P.sat = 90; P.fat = 0; P.wanted = 0; });
  await calm();

  // 五、險度（先量：角色還沒動過）
  const rk = await ev(() => { const r0 = { g: tpRisk('guyao'), j: tpRisk('jiku'), r: tpRisk('rift') };
    for (const id of ['saber', 'leather', 'cap', 'boots', 'gloves']) { addItem(id, 1); equip(id); } P.prof.dao.lv = 20; P.hp = maxHp();
    const r1 = tpRisk('guyao'); for (const s of ['main', 'chest', 'head', 'boots', 'gloves']) unequip(s); P.prof.dao.lv = 0; P.hp = maxHp(); return { r0, r1 }; });
  ok(rk.r0.g <= rk.r0.j && rk.r0.j <= rk.r0.r && !(rk.r0.g === rk.r0.j && rk.r0.j === rk.r0.r), '險度：開局 古窯 ≤ 祭窟 ≤ 裂口、不全同級 ' + JSON.stringify(rk.r0));
  ok(rk.r1 === 0, '險度：穿上鎮上那一檔，古窯是穩 ' + rk.r1);

  // 一、在鎮裡／在外
  const town = await ev(() => {
    const bad = [], ms = Object.keys(MAPS).filter(m => MAPS[m].town).concat(Object.keys(TP_TOWN));
    for (const m of ms) {
      gotoMap(m, 1, 1); const r = MAPS[m].town ? MAPS[m].town.rect : TP_TOWN[m].r[0], cx = (r[0] + r[2]) >> 1, cy = (r[1] + r[3]) >> 1;
      P.x = cx; P.y = cy; if (!tpHome()) bad.push(m + ' 鎮中心不算在鎮裡');
      let far = null, fd = -1; for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { const d = Math.abs(x - cx) + Math.abs(y - cy); if (d > fd && passable(x, y)) { fd = d; far = [x, y]; } }
      P.x = far[0]; P.y = far[1]; if (tpHome()) bad.push(m + ' 最遠的野地 ' + far + ' 算在鎮裡');
    }
    // 自己的家：找一處不在鎮範圍裡的宅地，買下前在外、買下後在鎮裡
    const s = HOME_SITES.find(h => { if (MAPS[h.map].town || TP_TOWN[h.map]) return false; return true; }); let home = 'none';
    if (s) { gotoMap(s.map, s.x + 1, s.y + 1); const a = tpHome(); homeS().s[s.id] = { d: day(), f: [], st: {} }; const b = tpHome(); delete S.home.s[s.id]; home = [s.id, a, b]; }
    gotoMap('wild', GATE_X, TOWN[3] - 3); return { bad, n: ms.length, home };
  });
  ok(!town.bad.length && town.n >= 12, `在鎮裡／在外：${town.n} 張有鎮的圖 ` + town.bad.join('；'));
  ok(town.home[1] === false && town.home[2] === true, '自己的家算在鎮裡 ' + JSON.stringify(town.home));

  // 二、出門開一趟、存讀檔、舊存檔
  await calm();
  const st = await ev(() => {
    delete S.trip; UI.refresh(); const a = !S.trip;
    P.x = GATE_X; P.y = TOWN[3] + 12; UI.refresh(); const t = S.trip, b = !!t && t.from === '灰窯鎮' && t.maps[0] === 'wild';
    addItem('wood', 2); const s0 = JSON.stringify(S.trip);
    loadState(serialize()); const c = JSON.stringify(S.trip) === s0;
    delete S.trip; const raw = serialize(); loadState(raw); UI.refresh(); const d = !!S.trip && S.trip.haul.length === 0 && tpHaul().length === 0;
    return { a, b, c, d };
  });
  ok(st.a && st.b, '在鎮裡沒有 S.trip、出了南門開一趟（從灰窯鎮）');
  ok(st.c, '存讀檔 S.trip 一樣');
  ok(st.d, '舊存檔沒有 S.trip、人在外：當場開一趟、收穫從零');

  // 三、收穫
  const hv = await ev(() => {
    const o = {}; UI.refresh(); TP_G = P.gold;
    addItem('wood', 3); o.pick = (tpHaul().find(h => h.it.id === 'wood') || {}).n;
    const n0 = countItem('bread'); P.gold -= 5; addItem('bread', 1); o.paid = tpHaul().filter(h => h.it.id === 'bread').length;
    UI.refresh(); TP_G = P.gold;
    const e = S.ents.find(x => shopOf(x) === 'hy_market'); S.t = Math.floor(S.t / 1440) * 1440 + 600; P.gold = 500; TP_G = null;
    const i = S.shops.hy_market.findIndex(s => s.n > 0 && ITEMS[s.id].t !== 'quest'), bid = S.shops.hy_market[i].id; const w = buy(e, i, 1); o.buy = [w, bid, tpHaul().filter(h => h.it.id === bid).length];
    addItem('bread', 2); takeItems('bread', countItem('bread') - 1); o.eat = (tpHaul().find(h => h.it.id === 'bread') || {}).n;
    o.val = tpHaulVal(); o.sum = tpHaul().reduce((s, h) => s + tpPrice(h.it) * h.n, 0);
    const n1 = S.trip.haul.length; takeItems('wood', countItem('wood')); tpTidy(); o.tidy = [n1, S.trip.haul.length];
    return o;
  });
  ok(hv.pick === 3, '在外撿的記一筆 ' + hv.pick);
  ok(hv.paid === 0, '先付錢再拿的不算');
  ok(hv.buy[0] === '' && hv.buy[2] === 0, '買賣面板買的不算 ' + JSON.stringify(hv.buy));
  ok(hv.eat === 1, '吃掉的照背包裡剩的算 ' + hv.eat);
  ok(hv.val > 0 && hv.val === hv.sum, '收穫值多少兩 ' + hv.val);
  ok(hv.tidy[1] === hv.tidy[0] - 1, '用光的那一筆從 S.trip.haul 拿掉 ' + hv.tidy);

  // 四、地城名冊：每一座
  const DUNS = await ev(() => Object.keys(TP_DUN));
  ok(DUNS.length >= 18, '地城名冊 ' + DUNS.length + ' 座：' + DUNS.join(' '));
  const ENTER = { guyao: 'dunEnter()', tomb: 'tombEnter(1)', jiku: 'jkEnter()', rift: 'rkEnter()', bsxd: 'bsxdEnter(1)', bsxz: 'bsxzEnter()', dsxsd: 'sdEnter()', dsxsf: 'sfEnter()',
    nsatz: 'nsaTzEnter(1)', nsald: 'nsaLdEnter()', nsbwb: "nsbEnter('wb')", nsbcu: "nsbEnter('cu')", klxd: 'klxdEnter()', klxnest: 'klxnEnter()', hwxt: 'hwxTEnter()', hwxw: 'hwwEnter()',
    yug_bei: "yugEnter('bei')", yug_dong: "yugEnter('dong')", yug_nan: "yugEnter('nan')", yug_hai: "yugEnter('hai')",
    dyrelic: "dyEnter(dynSpawn('relic', {}) || dySites().find(s => s.kind === 'relic'))", dyruin: "dyEnter(dynSpawn('ruin', {}) || dySites().find(s => s.kind === 'ruin'))" };
  for (const id of DUNS) {
    await calm();
    const r = await ev(([id, enter]) => {
      const D = TP_DUN[id], o = { id };
      try {
        const keys = ['n', 'map', 'maps', 'floors', 'f', 'boss', 'groups', 'lords', 'mons', 'dark', 'cold', 'poison', 'fog', 'only', 'reset'];
        o.miss = keys.filter(k => D[k] === undefined); o.badItem = D.only.filter(i => !ITEMS[i]); o.badFoe = D.mons.filter(m => !FOE[m]);
        gotoMap(D.map, ...(D.at || [GATE_X, TOWN[3] + 10])); S.ents = S.ents.filter(e => e.k !== 'mon'); o.out = tpDun();
        (0, eval)(enter); const a = tpDun(); o.f1 = a && [a.id, a.f];
        const last = D.maps[D.bossAt - 1]; if (mapId() !== last) gotoMap(last, P.x, P.y);
        o.b0 = D.boss();
        if (id === 'hwxt') hwxSolve(5);
        else { if (id === 'hwxw') hwwBossWake('測試'); for (const e of S.ents.filter(e => !e.dead && e.k === 'mon' && (e.boss || D.lords.includes(e.mon)))) killEnt(e, P); }
        const b = tpDun(); o.fN = b && [b.id, b.f, D.bossAt]; o.b1 = D.boss();
        gotoMap(D.map, ...(D.at || [GATE_X, TOWN[3] + 10])); o.b2 = D.boss();
      } catch (e) { o.err = e.message; }
      return o;
    }, [id, ENTER[id]]);
    ok(!r.err && !r.miss.length && !r.badItem.length && !r.badFoe.length && r.out === null && r.f1 && r.f1[0] === id && r.f1[1] === 1 && r.fN[0] === id && r.fN[1] === r.fN[2] && r.b0 === false && r.b1 === true && r.b2 === true,
      `地城 ${id}：進去第 1 層、最底第 ${r.fN && r.fN[2]} 層 tpDun 對、首領倒了 boss() 變真 ` + JSON.stringify(r));
  }

  // 六、資訊列：在外才有；世界鐘開著站在鎮外跨過一天
  await calm();
  const hud = await ev(() => {
    gotoMap('wild', GATE_X, TOWN[3] - 3); UI.refresh(); const a = !document.getElementById('tpseg');
    P.x = GATE_X; P.y = TOWN[3] + 12; S.ents = S.ents.filter(e => e.k !== 'mon'); UI.refresh(); const el = document.getElementById('tpseg'), b = !!el && /第 1 天・\d+ 兩/.test(el.textContent);
    window.LIVE_TEST = 1; lvSet({ on: 1 }); S.trip.t0 = S.t - 1440 + 6; let n = 0; while (n++ < 400 && !/第 2 天/.test((document.getElementById('tpseg') || {}).textContent || '')) lvTick();
    const c = /第 2 天/.test(document.getElementById('tpseg').textContent);
    lvSet({ on: 0 }); waitTurn(); const d = !!document.getElementById('tpseg');
    return { a, b, c, d, n, tip: statTip('tp') };
  });
  ok(hud.a && hud.b, '資訊列：鎮裡沒有「這一趟」、出了鎮有「第 1 天・幾兩」');
  ok(hud.c, '世界鐘開著站在鎮外，跨過一天變「第 2 天」（走了 ' + hud.n + ' 拍）');
  ok(hud.d && /這一趟/.test(hud.tip) && /收穫/.test(hud.tip), '世界鐘關著照常；提示框寫到過哪、收穫');

  // 七、回來結一句、12 趟上限、不算的一趟、tpEndAdd、tpFallAdd
  const end = await ev(() => {
    const o = {}; window.TPE = []; window.TPF = [];
    tpEndAdd((t) => TPE.push(t.val)); tpFallAdd((t) => TPF.push([mapId(), P.x, P.y, !!S.trip]));
    S.trip.kills = 3; S.trip.t0 = S.t - 1800; S.trip.dun = { bsxd: 2 }; addItem('ore_fe', 2);
    const n0 = S.log[S.log.length - 1]; P.x = GATE_X; P.y = TOWN[3] - 3; UI.refresh();
    o.line = S.log.slice(S.log.indexOf(n0) + 1).map(l => l.t).find(t => t.startsWith('這一趟出門')); o.trips = (S.trips || []).length; o.endHook = TPE.slice();
    // 不算的：不到 2 小時、沒打、沒撿
    P.x = GATE_X; P.y = TOWN[3] + 12; UI.refresh(); const n1 = S.log[S.log.length - 1]; P.x = GATE_X; P.y = TOWN[3] - 3; UI.refresh();
    o.quiet = !S.log.slice(S.log.indexOf(n1) + 1).some(l => l.t.startsWith('這一趟')) && S.trips.length === o.trips;
    // 上限 12
    for (let i = 0; i < 14; i++) { P.x = GATE_X; P.y = TOWN[3] + 12; UI.refresh(); S.trip.kills = 1; P.x = GATE_X; P.y = TOWN[3] - 3; UI.refresh(); }
    o.cap = S.trips.length;
    // 倒下：在南門外倒下，tpFallAdd 叫的時候人還在倒下的地方
    P.x = GATE_X + 2; P.y = TOWN[3] + 14; UI.refresh(); const fx = [P.x, P.y]; playerDie('測試'); closePanel(); revive();
    o.fall = [TPF[0], fx]; o.fell = S.trips[0].fell; o.after = !S.trip;
    return o;
  });
  ok(/^這一趟出門 1 天 6 小時：到過凍兵道第 2 層，打倒 3 個，帶回值 \d+ 兩的東西。/.test(end.line || ''), '回來結一句：' + end.line);
  ok(end.endHook.length === 1, 'tpEndAdd 叫了一次');
  ok(end.quiet, '不到 2 小時、沒打、沒撿的一趟不記不說');
  ok(end.cap === 12, 'S.trips 最多 12 趟 ' + end.cap);
  ok(end.fall[0] && end.fall[0][0] === 'wild' && end.fall[0][1] === end.fall[1][0] && end.fall[0][2] === end.fall[1][1] && end.fall[0][3] && end.fell === 1 && end.after, 'tpFallAdd 在搬走之前叫、這一趟記成倒下 ' + JSON.stringify(end));

  // 八、行程頁（真的按 C、點分頁、點格子）
  await calm(); await ev(() => { gotoMap('wild', GATE_X, TOWN[3] - 3); UI.refresh(); });
  await p.keyboard.press('KeyC'); await p.waitForFunction(() => !!PANEL);
  await p.click('#panel button.tab[data-arg="trip"]');
  const pg = await ev(() => ({ n: panelEl.querySelectorAll('.gc[data-act="tpSel"]').length, det: panelEl.querySelector('.stats.qst') ? panelEl.querySelector('.stats.qst').textContent : '' }));
  ok(pg.n === 12 && /出門/.test(pg.det) && /倒下/.test(pg.det), '行程頁：12 格、預設第一格（倒下那趟）的細節 ' + pg.n);
  await p.click('#panel .gc[data-act="tpSel"][data-arg="1"]');
  ok(await ev(() => /回到/.test(panelEl.querySelector('.stats.qst').textContent) && panelEl.querySelector('.gc[data-arg="1"]').classList.contains('sel')), '點第二格換成那一趟的細節');
  await p.keyboard.press('Escape');

  // 九、實走：新開一局
  await calm(); await ev(() => { newGame(); UI.refresh(); S.ents = S.ents.filter(e => e.k !== 'mon'); S.t = Math.floor(S.t / 1440) * 1440 + 540; });
  await shot('a1_town');
  const GATE_X_ = await ev(() => GATE_X);
  ok(await T.walkTo([GATE_X_, await ev(() => TOWN[3] + 6)]), '走出南門');
  ok(await ev(() => !!S.trip && !!document.getElementById('tpseg')), '出了南門：資訊列有「這一趟」');
  await shot('a2_out');
  ok(await T.walkTo([GATE_X_, await ev(() => TOWN[3] + 20)]), '往南走遠一點（差役管不到的地方）');
  const wolf = await ev(() => { for (const [dx, dy] of [[0, 3], [1, 3], [-1, 3], [0, 4], [2, 2], [-2, 2]]) { const x = P.x + dx, y = P.y + dy; if (passable(x, y) && !entAt(x, y)) { const e = spawnFoe('wolf', x, y); e.aw = 1; return e.id; } } return null; });
  ok(!!wolf, '路上來了一隻狼');
  await T.fight(8, 200, true);
  ok(await ev((id) => { const e = S.ents.find(x => x.id === id); return !e || e.dead; }, wolf) && await ev(() => S.trip.kills >= 1), '按方向鍵撞上去打倒了狼');
  await shot('a3_fight');
  const herb = await ev(() => { for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1]]) { const x = P.x + dx, y = P.y + dy; if (passable(x, y) && !entAt(x, y)) { S.gitems.push({ x, y, id: 'ore_fe', n: 2, z: -1 }); return [x, y]; } } return null; });
  await T.walkTo(herb); await T.press('KeyG');
  const out = await ev(() => ({ hv: tpHaul().map(h => h.it.id + h.n), seg: document.getElementById('tpseg').textContent }));
  ok(out.hv.some(h => /^ore_fe/.test(h)) && /第 1 天・[1-9]\d* 兩/.test(out.seg), '按 G 撿起來，資訊列的收穫變多 ' + JSON.stringify(out));
  await p.hover('#tpseg'); await p.waitForTimeout(400); await shot('a4_tip');
  await ev(() => { window.TPL0 = S.log[S.log.length - 1]; });
  ok(await T.walkTo([GATE_X_, await ev(() => TOWN[3] - 4)]), '走回鎮裡');
  const back = await ev(() => ({ line: S.log.slice(S.log.indexOf(TPL0) + 1).map(l => l.t).find(t => t.startsWith('這一趟出門')), seg: !!document.getElementById('tpseg'), n: (S.trips || []).length }));
  ok(/打倒 \d+ 個，帶回值 \d+ 兩的東西/.test(back.line || '') && !back.seg && back.n === 1, '回到鎮上：訊息列結一句、資訊列收起來 ' + JSON.stringify(back));
  await shot('a5_back');
  await p.keyboard.press('KeyC'); await p.waitForFunction(() => !!PANEL); await p.click('#panel button.tab[data-arg="trip"]'); await shot('a6_page');
  await p.keyboard.press('Escape');

  ok(!T.errs.length, '沒有錯誤 ' + T.errs.slice(0, 3).join(' | '));
  await T.close();
  console.log(T.fail ? `FAIL trip：${T.fail} 項` : `trip 全過（${T.checks} 項）`);
  process.exit(T.fail ? 1 : 0);
})().catch(e => { console.log('FAIL 例外 ' + e.stack); process.exit(1); });
