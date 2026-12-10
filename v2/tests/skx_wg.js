// V2-WG 山野甲（SPEC-V2-SKILL 7.2、7.6）：採藥、挖礦、追蹤、剝皮的新本事，每條驗學會前後有差；主動的驗能用、冷卻、不能用的理由。
// 用法：node v2/tests/skx_wg.js
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  await p.waitForTimeout(500);
  const r = await p.evaluate(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); }, out = {};
    const R0 = Math.random, RW = wgRnd;
    const reset = () => { Math.random = R0; wgRnd = RW; window.WX_FORCE = null; };
    const fresh = () => { reset(); newGame(); closePanel(); for (const e of S.ents) if (e.k === 'mon') e.dead = 1; P.bar = []; P.hp = maxHp(); };
    const spot = () => { for (let y = 60; y < MH - 3; y++) for (let x = 3; x < 40; x++) if (!inTown(x, y) && [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [3, 0], [4, 0]].every(([dx, dy]) => passMon(x + dx, y + dy) && !OB[K(x + dx, y + dy)] && !entAt(x + dx, y + dy))) { P.x = x; P.y = y; return; } };
    const foe = (id, dx, dy) => { const e = spawnFoe(id, P.x + dx, P.y + (dy || 0)); e.bar = 0; return e; };
    const logs = (n) => S.log.slice(-(n || 8)).map(l => l.t).join('｜');
    const forget = (id) => { delete P.sk[id]; const D = SKT[id]; if (D.way === 'self') P.prof[D.prof].lv = Math.min(P.prof[D.prof].lv, D.lv - 1); };
    const learn = (id) => { learnSk(id, 'luck'); return hasSk(id); };
    // 野外採集點旁邊站好：kind 'herb'｜'ore'
    const atNode = (kind) => {
      for (const k in NODE_AT) {
        const N = NODE_AT[k]; if (GN[N.o].kind !== kind || !nodeShown(+k) || nodePicked(+k)) continue;
        const x = k % MW, y = (k / MW) | 0, s = DIRS.map(([dx, dy]) => [x + dx, y + dy]).find(([a, c]) => passable(a, c) && !entAt(a, c) && !OB[K(a, c)]);
        if (s) { P.x = s[0]; P.y = s[1]; return +k; }
      }
      return -1;
    };
    const spy = (f) => { const H = hitOn, c = []; hitOn = (e, o) => { c.push(o.mult); return H(e, o); }; try { f(); } finally { hitOn = H; } return c; };
    const ids = Object.keys(SKT).filter(k => /^(cai|kuang|zong|bo)_/.test(k));

    // 0. 登記：四項的新本事都在、有圖示與說明、隱藏的帶 luck、師父找得到人、書有 bk
    const want = ['cai_gen', 'cai_jiao', 'cai_zhishi', 'cai_wenxiang', 'cai_chenlu', 'cai_h1', 'cai_h2', 'kuang_tingmai', 'kuang_shengli', 'kuang_gaoji', 'kuang_zha', 'kuang_tanbi', 'kuang_kaimai', 'kuang_h1', 'kuang_h2',
      'zong_shetao', 'zong_fen', 'zong_biaoji', 'zong_xiafeng', 'zong_zhuidi', 'zong_h1', 'zong_h2', 'bo_zhun', 'bo_fangxue', 'bo_tigu', 'bo_jin', 'bo_renshou', 'bo_h1', 'bo_h2'];
    for (const id of want) { const D = SKT[id]; ok(D && D.ic && D.d && D.d.length > 10, '登記不完整 ' + id); if (!D) continue;
      if (/_h\d$/.test(id)) ok(D.hid && D.way === 'luck' && D.luck && D.luck.hint, '隱藏本事沒帶 luck ' + id);
      if (D.way === 'teach') ok(D.teach.length && D.teach.every(t => DEF[t.who] && typeof t.why === 'function'), '師父找不到人 ' + id);
      if (D.way === 'book') ok(D.bk && D.bk.n && D.bk.price && D.bk.at.length, '書沒帶 bk ' + id); }
    out.n = ids.length;
    ok(SKT.cai_bug.way === 'teach' && SKT.cai_bug.teach.length === 2 && /蛇/.test(SKT.cai_bug.d), '毒蟲不侵沒改成師');
    for (const k of ['cai', 'kuang', 'zong', 'bo']) ok(skHowOf(k).length >= 3, 'skHow 沒補齊 ' + k);

    // 1. 嚼藥（戰）：止血、回血、耗一株、冷卻、不在打鬥、身上沒藥
    fresh(); spot(); P.prof.cai.lv = 15;
    ok(learn('cai_jiao') && P.bar.includes('bn:cai_jiao'), '嚼藥沒上列');
    const i0 = P.bar.indexOf('bn:cai_jiao');
    ok(/打鬥中/.test(slotWhy(barSlots()[i0])), '嚼藥戰鬥外沒擋');
    let w = foe('wolf', 1, 0); w.hp = w.mhp = 999; w.aw = 1;
    ok(/沒有能嚼/.test(slotWhy(barSlots()[i0])), '沒藥沒擋');
    addItem('herb_zx', 2); addItem('vine_du', 1); P.hp = 10; P.bleed = 3;
    ok(useSlot(i0) === 'done' && Math.floor(P.hp) === 18 && P.bleed === 0 && countItem('herb_zx') === 1 && countItem('vine_du') === 1 && P.cds.cai_jiao === 5, '嚼藥效果不對 ' + [P.hp, P.bleed, countItem('herb_zx'), JSON.stringify(P.cds)]);
    ok(useSlot(i0) === '' && /還要/.test(slotWhy(barSlots()[i0])), '嚼藥冷卻中還能用');

    // 2. 知時：藥草說明卡多一句
    fresh(); P.prof.cai.lv = 0;
    ok(!/知時/.test(itemTipHTML({ id: 'herb_zx', n: 1 })), '沒學會就有知時');
    learn('cai_zhishi'); ok(/知時：.*天.*清晨/.test(itemTipHTML({ id: 'herb_zx', n: 1 })) && /冬天才有|下雪天/.test(itemTipHTML({ id: 'snow_water', n: 1 }) + wgHerbWhen('snow_herb')) && !/知時/.test(itemTipHTML({ id: 'bread', n: 1 })), '知時的說明不對 ' + itemTipHTML({ id: 'herb_zx', n: 1 }));

    // 3. 聞香（野）：12 格內的藥草亮、一個時辰一次、戰鬥中不行
    fresh(); P.prof.cai.lv = 40; let hk = atNode('herb');
    ok(hk >= 0, '找不到藥叢');
    learn('cai_wenxiang'); const iw = P.bar.indexOf('bn:cai_wenxiang');
    ok(useSlot(iw) === 'done' && WG_GLOW && WG_GLOW.ks.includes(hk) && /處藥草/.test(logs(2)), '聞香沒亮 ' + logs(2));
    ok(/還要等/.test(slotWhy(barSlots()[iw])) && useSlot(iw) === '', '聞香沒有一個時辰一次');
    S.t += 61; ok(slotWhy(barSlots()[iw]) === '', '聞香過了一個時辰還不能用');
    w = foe('wolf', 1, 0); w.aw = 1; ok(/戰鬥外/.test(slotWhy(barSlots()[iw])), '聞香戰鬥中沒擋');

    // 4. 晨露：清晨採藥品級高一檔
    const dawnRun = (has) => { fresh(); P.prof.cai.lv = 0; if (has) learn('cai_chenlu'); S.t = Math.floor(S.t / 1440) * 1440 + 1440 + 360; wgRnd = () => 0; let n = 0; for (let i = 0; i < 30; i++) { P.inv = P.inv.filter(it => it.id !== 'leaf_qx'); gatherYield({ item: 'leaf_qx', kind: 'herb', n: 1 }); if (P.inv.some(it => it.id === 'leaf_qx' && gIdx(it.q) > 0)) n++; } return n; };
    out.dawn = [dawnRun(0), dawnRun(1)]; ok(out.dawn[0] < 8 && out.dawn[1] === 30, '晨露不對 ' + out.dawn);

    // 5. 採不傷根：採過的那一處，隔天多長一株
    const rootRun = (has) => { fresh(); P.prof.cai.lv = 0; if (has) learn('cai_gen'); wgRnd = () => 0; const k = atNode('herb'); doGather(k, 1); S.t += 1440; delete S.nodes[k]; S.log.length = 0; doGather(k, 1); return /採不傷根/.test(logs()); };
    ok(!rootRun(0) && rootRun(1), '採不傷根沒多長一株');

    // 6. 嚐百草：採到沒認全藥性的藥材當場認出一種
    fresh(); P.prof.cai.lv = 0; gatherYield({ item: 'herb_zx', kind: 'herb', n: 1 }); ok(propsHidden('herb_zx') > 0, '沒學會就認出藥性');
    learn('cai_h1'); gatherYield({ item: 'herb_zx', kind: 'herb', n: 1 }); ok(propsHidden('herb_zx') === 0 && /嚐百草/.test(logs(3)), '嚐百草沒認出 ' + logs(3));

    // 7. 瘴裡開的花：採的時候瘴氣不累積；起霧的瘴地多一株
    const zzRun = (has) => { fresh(); spot(); if (has) learn('cai_h2'); const M = MAPS[mapId()], m0 = M.miasma; M.miasma = () => 2; window.WX_FORCE = { kind: 'fog' };
      try { mzSt().p = 0; WG_NODE = 1; miasmaTick({}); WG_NODE = null; const p0 = mzSt().p; S.log.length = 0; gatherYield({ item: 'herb_zx', kind: 'herb', n: 1 }); return [p0, /瘴裡開的花/.test(logs())]; } finally { WG_NODE = null; M.miasma = m0; } };
    out.zz = [zzRun(0), zzRun(1)]; ok(out.zz[0][0] > 0 && !out.zz[0][1] && out.zz[1][0] === 0 && out.zz[1][1], '瘴裡開的花不對 ' + JSON.stringify(out.zz));

    // 8. 毒蟲不侵：學法改成師（門檻到了不會自己會）；蛇咬一半躲得過
    fresh(); P.prof.cai.lv = 80; ok(!hasSk('cai_bug'), '毒蟲不侵還是門檻到了就會');
    wgRnd = () => 0; P.hp = 30; s3Bite(''); const bitten = P.hp; learn('cai_bug'); P.hp = 30; s3Bite(''); ok(bitten < 30 && P.hp === 30, '蛇咬沒減半 ' + [bitten, P.hp]);
    // 舊檔（第一段的存檔，沒有 P.wg）採藥已經 75：照樣會
    fresh(); P.prof.cai.lv = 80; delete P.sk.cai_bug; delete P.wg; skFix(); ok(hasSk('cai_bug'), '舊檔的毒蟲不侵不見了');
    fresh(); P.prof.cai.lv = 80; delete P.sk.cai_bug; skFix(); ok(!hasSk('cai_bug'), '新檔讀檔就送了毒蟲不侵');

    // 9. 聽脈：小地圖標出 12 格內沒看過的礦
    fresh(); const ok0 = atNode('ore'); ok(ok0 >= 0, '找不到礦');
    S.oreSeen = {}; ok(!wgVeins().length && !miniMarks().some(m => m[4] === WG_COL.vein), '沒學會就聽得到礦脈');
    learn('kuang_tingmai'); ok(wgVeins().some(([x, y]) => K(x, y) === ok0) && miniMarks().some(m => m[4] === WG_COL.vein), '聽脈沒標');
    drawMini();

    // 10. 省力鎬法：挖礦疲累 −30%
    fresh(); const f0 = gatherFat('ore'), h0 = gatherFat('herb'); learn('kuang_shengli');
    ok(Math.abs(gatherFat('ore') / f0 - 0.7) < 1e-6 && gatherFat('herb') === h0, '省力鎬法不對');

    // 11. 鎬擊（戰）：要礦鎬；對硬東西 140%、別的 80%；冷卻 3
    fresh(); spot(); learn('kuang_gaoji'); const ig = P.bar.indexOf('bn:kuang_gaoji');
    w = foe('wolf', 1, 0); w.hp = w.mhp = 999; w.aw = 1;
    ok(/礦鎬/.test(slotWhy(barSlots()[ig])), '鎬擊沒礦鎬沒擋');
    addItem('pickaxe', 1); let c = spy(() => useSlot(ig, w)); ok(c[0] === 0.8 && P.cds.kuang_gaoji === 3, '鎬擊對狼不是 80% ' + c);
    w.dead = 1; const cp = foe('corpse', 1, 0); cp.hp = cp.mhp = 999; cp.aw = 1; delete P.cds.kuang_gaoji; c = spy(() => useSlot(ig, cp)); ok(c[0] === 1.4, '鎬擊對窯屍不是 140% ' + c);

    // 12. 撿渣、見玄：挖礦多一份、帶出玄石
    const oreRun = (id) => { fresh(); if (id) learn(id); wgRnd = () => 0; gatherYield({ item: 'ore_fe', kind: 'ore', n: 1 }); return [countItem('ore_fe'), countItem('ore_xs')]; };
    out.ore = [oreRun(''), oreRun('kuang_zha'), oreRun('kuang_h1')];
    ok(out.ore[1][0] === out.ore[0][0] + 1 && out.ore[2][1] === 1 && out.ore[0][1] === 0, '撿渣或見玄不對 ' + JSON.stringify(out.ore));

    // 13. 探壁（野）：面前的岩壁敲出礦、記上小地圖；沒有牆不能用
    fresh(); spot(); learn('kuang_tanbi'); const it = P.bar.indexOf('bn:kuang_tanbi');
    ok(/沒有岩壁/.test(slotWhy(barSlots()[it])), '探壁沒牆沒擋');
    let wallAt = null;
    for (const k in NODE_AT) { const x = k % MW, y = (k / MW) | 0; if (NODE_AT[k].cliff && canGather(+k) && passable(x, y - 1) && !entAt(x, y - 1)) { wallAt = [x, y - 1, +k]; break; } }   // 赤岩上的礦：北邊一格站得到人
    if (wallAt) { P.x = wallAt[0]; P.y = wallAt[1]; P.face = [0, 1]; S.oreSeen = {}; S.log.length = 0;
      ok(slotWhy(barSlots()[it]) === '' && useSlot(it) === 'done' && /礦/.test(logs()) && S.oreSeen[mapId() + ':' + wallAt[2]], '探壁沒敲出礦 ' + logs()); }
    else ok(0, '找不到赤岩上的礦');

    // 14. 開脈：挖過的野外礦點提早長回來
    const kmRun = (has) => { fresh(); if (has) learn('kuang_kaimai'); const k = atNode('ore'); P.hp = 999; Math.random = () => 0.99; doGather(k, 1); Math.random = R0; const was = nodePicked(k), at = wgP().ore[wgKey(k)]; S.t = at ? at + 1 : S.t + 600; wgTick(); return [was, nodePicked(k)]; };
    out.km = [kmRun(0), kmRun(1)];
    ok(out.km[0][0] && out.km[0][1] && out.km[1][0] && !out.km[1][1], '開脈不對 ' + JSON.stringify(out.km));

    // 15. 地鳴：落石傷不到、那一處多一份；地城落石陷阱
    const rockRun = (has) => { fresh(); if (has) learn('kuang_h2'); P.hp = 40; wgRnd = () => 0; const k = atNode('ore'); WG_NODE = k; try { gatherMishap('赤石廢礦', 'ore'); } finally { WG_NODE = null; } const h1 = P.hp; trapSpring('rock'); return [h1, P.hp, !!wgP().fell[wgKey(k)]]; };
    out.rock = [rockRun(0), rockRun(1)];   // 沒學會時挖礦落石是 rnd 擲的，只驗地城落石陷阱照扣
    ok(out.rock[0][1] < out.rock[0][0] && out.rock[1][0] === 40 && out.rock[1][1] === 40 && out.rock[1][2], '地鳴不對 ' + JSON.stringify(out.rock));
    fresh(); learn('kuang_h2'); wgRnd = () => 0; let ok2 = atNode('ore'); wgP().fell[wgKey(ok2)] = 1; WG_NODE = ok2; S.log.length = 0; try { gatherYield({ item: 'ore_fe', kind: 'ore', n: 1 }); } finally { WG_NODE = null; }
    ok(/地鳴/.test(logs()) && !wgP().fell[wgKey(ok2)], '地鳴塌過的地方沒多一份 ' + logs());

    // 16. 設套：從夾子旁走過的獸多 25% 踩進去；留陷收的時候多一份
    const lureRun = (has) => { fresh(); spot(); if (has) learn('zong_shetao'); wgRnd = () => 0; const e = foe('wolf', 3, 0); e.aw = 0; traps().push({ x: P.x + 4, y: P.y, m: mapId() }); wgLure(e); return e.trapW > 0; };
    ok(!lureRun(0) && lureRun(1), '設套沒讓獸踩夾');
    const snRun = (has) => { fresh(); spot(); if (has) learn('zong_shetao'); wgRnd = () => 0; wkX().snares.push({ m: mapId(), x: P.x + 1, y: P.y, d: day() - 1, lair: 0 }); const m0 = countItem('meat'); ODEF[O.WK_SNARE].use(P.x + 1, P.y, K(P.x + 1, P.y), 1); return countItem('meat') - m0; };
    out.snare = [snRun(0), snRun(1)]; ok(out.snare[1] === out.snare[0] + 1, '設套的留陷沒多一份 ' + out.snare);

    // 17. 看糞：獸跡的說明寫出是哪種獸
    fresh(); P.prof.zong.lv = 0; const L = LAIRS.findIndex(l => l.tr), tk = K(...LAIRS[L].tr), nm = FOE[LAIRS[L].m].name;
    ok(!(objHint(tk).st || '').includes(nm), '沒學會就看得出是哪種獸');
    learn('zong_fen'); ok(objHint(tk).st.includes(nm) && trackRead(L).includes('看糞'), '看糞沒寫出獸 ' + objHint(tk).st);

    // 18. 標記（戰、野）：盯住、命中 +10%、小地圖、一次一個
    fresh(); spot(); learn('zong_biaoji'); const ib = P.bar.indexOf('bn:zong_biaoji');
    w = foe('wolf', 1, 0); w.hp = w.mhp = 999; w.aw = 1;
    ok(useSlot(ib, w) === 'done' && wgMarkOn().id === w.id && P.cds.zong_biaoji === 2 && miniMon(w)[0] === WG_COL.mark, '標記戰中沒盯住');
    ok(wgStrikeMods(w).hit === 0.1, '標記沒加命中');
    const HS = hitChance; let seenHit = null; hitChance = () => { seenHit = 1; return 0.5; };   // strike 真的走 wgStrikeMods（命中 +0.1 帶進原本的算式）
    try { strike(w, { mult: 1, label: 't' }); } finally { hitChance = HS; }
    ok(seenHit, 'strike 沒走到');
    wgP().mark = null; ok(wgStrikeMods(w).hit === 0, '放下標記還有命中');
    wgMarkSet(w);
    w.dead = 1; delete P.cds.zong_biaoji; const w2 = foe('wolf', 4, 0); w2.aw = 0; w2.st = 'n';
    const keepDN = dangerNear; dangerNear = () => false;
    try { ok(useSlot(ib) === 'done' && wgMarkOn().id === w2.id, '標記戰鬥外沒盯住最近的 ' + logs(2)); } finally { dangerNear = keepDN; }
    w2.x += 1; wgTick(); ok(wgMarkOn().x === w2.x, '標記沒跟著走');

    // 19. 下風：人在獸的下風，看見的距離 −2
    const windRun = (has) => { fresh(); spot(); if (has) learn('zong_xiafeng'); window.WX_FORCE = { wind: 2, dir: 'E', kind: 'clear', phase: 'day' }; const d = seeRange() - 1; const e = foe('wolf', d, 0); e.aw = 0; return notices(e); };
    out.wind = [windRun(0), windRun(1)]; ok(out.wind[0] && !out.wind[1], '下風不對 ' + out.wind);

    // 20. 追到底：打傷又甩開的獵物留血跡、回窩養不好
    const bloodRun = (has) => { fresh(); spot(); if (has) learn('zong_zhuidi'); const e = foe('wolf', 3, 0); e.hx = e.x + 20; e.hy = e.y; e.aw = 1; e.hp = 5; e._hp = 5; e.seen = S.t - 999; monTurn(e); const b = wgBloodOn(); e.x = e.hx; e.y = e.hy; monTurn(e); return [!!b, e.hp, b ? miniMon(e)[0] : '']; };
    out.blood = [bloodRun(0), bloodRun(1)];
    ok(!out.blood[0][0] && out.blood[0][1] > 5 && out.blood[1][0] && out.blood[1][1] === 5 && out.blood[1][2] === WG_COL.blood, '追到底不對 ' + JSON.stringify(out.blood));

    // 21. 聞風：小地圖標出 12 格內的野獸
    fresh(); spot(); w = foe('wolf', 10, 0); ok(!miniMon(w), '沒學會就看得到 10 格外的獸');
    learn('zong_h1'); ok(miniMon(w) && miniMon(w)[0] === WG_COL.beast, '聞風沒標');

    // 22. 山君的腳印：首領級的獸，24 格內先知道
    fresh(); spot(); const kg = spawnFoe('bk_king', P.x + 20, P.y); kg.boss = 1; S.log.length = 0; wgTick(); ok(!/山君的腳印/.test(logs()), '沒學會就知道山君');
    learn('zong_h2'); wgTick(); ok(/山君的腳印/.test(logs()) && miniMon(kg)[0] === WG_COL.king, '山君的腳印沒說 ' + logs());
    S.log.length = 0; wgTick(); ok(!/山君的腳印/.test(logs()), '山君的腳印一天說了兩次');

    // 23. 下刀準：快一成、用刀劍也不割壞；庖丁再減半
    fresh(); spot(); P.prof.bo.lv = 0; let cw = foe('wolf', 1, 0); const m0 = skinMins(cw);
    learn('bo_zhun'); const m1 = skinMins(cw); learn('bo_h1'); const m2 = skinMins(cw);
    ok(m1 < m0 && Math.abs(m1 / m0 - 0.9) < 0.1 && Math.abs(m2 / m1 - 0.5) < 0.15, '下刀準、庖丁的時間不對 ' + [m0, m1, m2]);
    const cutRun = (has) => { fresh(); spot(); P.prof.bo.lv = 30; if (has) learn('bo_zhun'); addItem('saber', 1); equip('saber'); const e = foe('wolf', 1, 0); e.hp = 0; killEnt(e, P); e.cp = 1; S.log.length = 0; skinDone(e); return /割壞/.test(logs()); };
    ok(cutRun(0) && !cutRun(1), '下刀準還是割壞了皮');
    ok(wgP().skinN === 1 && wgP().bo.wolf, '剝過的獸沒記');

    // 24. 放血：屍首的肉多放一天才壞
    fresh(); spot(); cw = foe('wolf', 1, 0); cw.dead = 1; cw.deadT = S.t - 200; const r0 = rotStage(cw); learn('bo_fangxue'); ok(r0 === 1 && rotStage(cw) === 0, '放血不對 ' + [r0, rotStage(cw)]);

    // 25. 剔骨（戰）：要刃；對獸 130% 並流血；對別的 100%
    fresh(); spot(); learn('bo_tigu'); const it2 = P.bar.indexOf('bn:bo_tigu'); unequip('main');
    w = foe('wolf', 1, 0); w.hp = w.mhp = 999; w.aw = 1;
    ok(/剔骨要/.test(slotWhy(barSlots()[it2])), '剔骨沒刃沒擋');
    addItem('hunt_knife', 1); c = []; P.cds = P.cds || {};
    for (let i = 0; i < 20 && !w.bleed; i++) { delete P.cds.bo_tigu; c = spy(() => useSlot(it2, w)); }   // 命中照 rnd 擲，打到為止
    ok(c[0] === 1.3 && w.bleed > 0 && w.bleed <= 2 && P.cds.bo_tigu === 4, '剔骨對獸不對 ' + [c, w.bleed]);
    w.dead = 1; const cp2 = foe('corpse', 1, 0); cp2.hp = cp2.mhp = 999; cp2.aw = 1; delete P.cds.bo_tigu; c = spy(() => useSlot(it2, cp2)); ok(c[0] === 1 && !cp2.bleed, '剔骨對窯屍不對 ' + c);

    // 26. 取筋角、庖丁的肉、祭刀的內丹：剝皮的產物
    const lootRun = (id, E) => { fresh(); if (id) learn(id); wgRnd = () => 0; const got = {}; beastLoot(E, (i, n) => { if (n) got[i] = (got[i] || 0) + n; }); return got; };
    const boar2 = Object.assign({}, FOE.boar, { meat: [2, 2] });
    out.loot = [lootRun('bo_jin', FOE.wolf), lootRun('', boar2), lootRun('bo_h1', boar2), lootRun('', FOE.wolf), lootRun('bo_h2', FOE.wolf)];
    ok(out.loot[0].sinew && out.loot[0].beast_blood && out.loot[0].beast_gall, '取筋角不對 ' + JSON.stringify(out.loot[0]));
    ok(out.loot[1].meat === 2 && out.loot[2].meat === 3, '庖丁大型獸沒多一份肉 ' + JSON.stringify(out.loot.slice(1, 3)));
    ok(!out.loot[3].beast_core && out.loot[4].beast_core, '祭刀內丹不對');
    // 祭刀：剝異獸不引獸
    const scentRun = (has, n) => { fresh(); spot(); if (has) learn('bo_h2'); const e = foe('redboar', 1, 0); e.dead = 1; const n0 = S.ents.length; for (let i = 0; i < n; i++) bloodScent(e); return S.ents.length - n0; };
    ok(scentRun(0, 60) > 0 && scentRun(1, 60) === 0, '祭刀還是引了獸');   // 沒學會：一次三成，六十次總會引來
    // 27. 認獸：剝過的獸種會心 +10%
    fresh(); spot(); w = foe('wolf', 1, 0); learn('bo_renshou'); ok(wgStrikeMods(w).crit === 0, '沒剝過就加會心');
    wgP().bo.wolf = 1; ok(wgStrikeMods(w).crit === 0.1 && wgStrikeMods(foe('boar', 2, 0)).crit === 0, '認獸會心不對');
    reset();
    return { fail, out };
  });
  console.log(JSON.stringify(r.out));
  const fail = r.fail.concat(errs);
  if (fail.length) { console.log('FAIL\n' + fail.join('\n')); process.exitCode = 1; } else console.log('skx_wg: all ok');
  await b.close();
})();
