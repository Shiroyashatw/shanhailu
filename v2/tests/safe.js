// V2-RE 鎮外治安與新手難度：巡路差役的路線走得到、白天到岔口夜裡回門口、會打靠近的狼；鎮門安全帶沒有窩、前五天沒有流寇營、路上的事不擺在安全帶；
// 第 10 天前沒有獸潮；古窯第一層沒菁英、第二層起有；火把燒 3 小時、絆索不弄熄火把、沒光看得見兩格；睡著飽食消耗減半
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
    closePanel(); save = () => {}; const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const pat = () => S.ents.filter(e => /^guard_p/.test(e.def) && !e.dead);
    const home = () => { P.x = 84; P.y = 30; };   // 鎮裡，不礙事

    // 1. 巡邏路線：每個點從南門走得到；白天走到岔口、也回到門口；20 點後兩人都在門口三格內
    ok(pat().length === 2, '巡路差役不是兩名');
    for (const e of pat()) for (const s of DEF[e.def].sched) ok(findPath(null, GATE_X, TOWN[3] + 1, s[1], s[2], 9000) || (s[1] === GATE_X && s[2] === TOWN[3] + 1), `${e.def} 的巡點 (${s[1]},${s[2]}) 走不到`);
    home(); S.t = 1440 + 6 * 60; for (const e of S.ents) if (e.k === 'mon') e.dead = 1;
    const maxY = {}, minY = {};
    for (let i = 0; i < 6 * 6; i++) { passTime(10, { safe: 1 }); for (const e of pat()) { maxY[e.def] = Math.max(maxY[e.def] || 0, e.y); minY[e.def] = Math.min(minY[e.def] || 99, e.y); } }
    out.route = { maxY, minY };
    // 巡點是 (83,55) 半徑 2：走到 y 53 就算到了、會轉頭（量過 53 就回頭，舊的門檻 FORK[1]-2＝54 偶爾不過）；門檻照班表的巡點與半徑算
    const far = (e) => Math.max(...DEF[e.def].sched.map(s => s[2] - s[3]));
    ok(pat().every(e => maxY[e.def] >= far(e) && far(e) >= FORK[1] - 3 && minY[e.def] <= TOWN[3] + 5), '白天沒在南門與岔口之間來回 ' + JSON.stringify(out.route));
    S.t = 1440 + 20 * 60; for (let i = 0; i < 6; i++) passTime(10, { safe: 1 });
    out.night = pat().map(e => [e.x, e.y]);
    ok(pat().every(e => Math.abs(e.x - GATE_X) <= 3 && e.y - TOWN[3] <= 3), '夜裡沒縮回門口 ' + JSON.stringify(out.night));

    // 2. 會打靠近的狼：狼在官道上、玩家在鎮裡
    S.t = 2 * 1440 + 10 * 60; home(); const g = pat()[0]; g.x = GATE_X; g.y = 50; g.hp = g.mhp;
    const w = spawnFoe('wolf', GATE_X, 54); w.hx = w.x; w.hy = w.y;
    for (let i = 0; i < 30 && !w.dead; i++) passTime(2, { safe: 1 });
    out.wolf = { dead: !!w.dead, hp: w.hp, mhp: w.mhp, gHp: g.hp };
    ok(w.dead || w.hp < w.mhp, '差役沒打靠近的狼 ' + JSON.stringify(out.wolf));
    ok(g.hp < g.mhp || w.dead, '狼沒回手（或沒打到）');

    // 3. 安全帶：每張有鎮的圖，門外 15 格內沒有窩；動態地點的空位不放營與巢；路上的事不擺在安全帶
    for (const id in MAPS) { const T = MAPS[id].town; if (!T || !MAPS[id].lairs) continue;
      for (const l of MAPS[id].lairs) ok(!T.gates.some(([x, y]) => (x - l.x) ** 2 + (y - l.y) ** 2 <= SAFE.R ** 2), `${id} 鎮門 ${SAFE.R} 格內有窩 (${l.x},${l.y})`); }
    DY_SLOTS.forEach((L, i) => { if (safeAt(L.x, L.y, false, 'wild')) ok(!dySlotOk(i, 'camp') && !dySlotOk(i, 'den'), `安全帶裡的空位 ${i} 還能放營或巢`); });
    const R = dyRoads(); ok(DY_BLOCKS.every(bk => R[bk].every(k => !safeAt(k % MW, (k / MW) | 0, false, 'wild'))), '路上的事的路格在安全帶裡');
    // 前五天：南門 EARLY_R 格內沒有流寇營；逃兵夜裡出來也不在安全帶
    newGame(); closePanel(); home();
    const bad = [];
    for (let d = 1; d <= SAFE.EARLY_DAYS; d++) {
      S.t = (d - 1) * 1440 + 360; if (d > 1) dawn();
      for (const s of dySites()) if (s.kind === 'camp' && safeAt(DY_SLOTS[s.slot].x, DY_SLOTS[s.slot].y, true, 'wild')) bad.push('d' + d + ' camp ' + s.slot);
      for (let i = 0; i < 40; i++) { const s = dynSpawn('camp', {}); if (s && safeAt(DY_SLOTS[s.slot].x, DY_SLOTS[s.slot].y, true, 'wild')) bad.push('force d' + d + ' ' + s.slot); }
      dySites().slice().forEach(s => dyRemove(s)); S.dyn.slotCd = {};
      S.t = (d - 1) * 1440 + 22 * 60; beastHour();
      for (const e of S.ents) if (e.k === 'mon' && !e.dead && safeAt(e.x, e.y)) bad.push(`d${d} ${e.mon} (${e.x},${e.y})`);
    }
    ok(!bad.length, '前五天安全帶裡有流寇或逃兵：' + bad.join('、'));

    // 4. 獸潮：第 10 天以前沒有
    newGame(); closePanel(); home(); let tideEarly = 0;
    for (let d = 2; d <= 12; d++) { S.t = (d - 1) * 1440 + 360; dawn(); if (d < SAFE.TIDE_FIRST && tideOn()) tideEarly = d; }
    out.tide = S.tide; ok(!tideEarly && S.tide.next >= SAFE.TIDE_FIRST, '第 10 天前有獸潮 ' + tideEarly + ' ' + JSON.stringify(S.tide));

    // 5. 古窯：第一層沒菁英、第二層起有（換幾個種子）；第一層的怪數不變
    let e2 = 0; for (let c = 0; c < 12; c++) { S.dun = { s: 1000 + c * 37, c }; for (const k in DUNF) delete DUNF[k];
      const F1 = dunLayout(1), F2 = dunLayout(2); ok(!F1.mons.some(m => m.elite), '第一層有菁英 c=' + c); ok(F1.mons.filter(m => !m.boss).length === DCNT.mon, '第一層怪數不對'); if (F2.mons.some(m => m.elite)) e2++; }
    ok(e2 > 0, '第二層一個菁英都沒有');

    // 6. 火把 3 小時；絆索不熄火把；沒光看得見兩格
    P.lights = {}; addItem('wood', 2); addItem('tinder', 2); const t0 = S.t; lightUse('wood');
    out.torch = P.lights.torch && P.lights.torch.until - t0;
    ok(Math.abs(out.torch - 180) <= 2, '火把不是燒 3 小時 ' + out.torch);
    P.fat = 0; P.hp = maxHp(); trapSpring('trip'); ok(P.lights.torch && lightVal() === 1, '絆索把火把弄熄了');
    S.t = 2 * 1440 + 600; S.dun = null; P.x = GY_MOUTH[0]; P.y = GY_MOUTH[1]; dunEnter(); closePanel(); P.lights = {}; VIS_KEY = ''; dunSee();
    let d2 = 0, d3 = 0; for (let k = 0; k < VIS.length; k++) if (VIS[k]) { const d = Math.max(Math.abs(k % MW - P.x), Math.abs(((k / MW) | 0) - P.y)); if (d === 2) d2++; if (d > 2) d3++; }
    out.sight = { d2, d3, map: mapId() }; ok(/^guyao/.test(mapId()) && d2 > 0 && d3 === 0, '窯裡沒光的視野不是兩格 ' + JSON.stringify(out.sight));
    gotoMap('wild', 84, 30); home();

    // 7. 睡著的飽食消耗是醒著的一半以下（醒 3.5、床 0.625、露宿 1）；一天（醒 16、睡 8）約 61
    S.t = 40 * 1440 + 720;   // 夏天（冬天 ×1.25）
    const wake = satRate({}), sleep = satRate({ sleep: 1 });
    out.sat = { wake, sleep, day: wake * 16 + sleep * 8 };
    ok(Math.abs(wake - 3.5) < 1e-9 && sleep <= wake / 2 && sleep < 1.25 / 2 + 1e-9, '睡著飽食沒減半 ' + JSON.stringify(out.sat));
    P.sat = 80; P._away = 1; passTime(8 * 60, { sleep: 1, safe: 1 }); P._away = 0; out.sat.slept = 80 - P.sat;
    ok(Math.abs(out.sat.slept - 5) < 0.2, '睡床八小時飽食不是扣 5 ' + out.sat.slept);
    return { fail, out };
  });
  console.log(JSON.stringify(r.out));
  const all = r.fail.concat(errs);
  for (const f of all) console.log('FAIL', f);
  console.log(all.length ? `safe: ${all.length} 項失敗` : 'safe: 全部通過');
  await b.close(); process.exit(all.length ? 1 : 0);
})();
