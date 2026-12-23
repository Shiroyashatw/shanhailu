// V2-L：野獸（窩的數量、每日補充、察覺、追與放棄、伏擊、剝皮、追蹤）。用法：node v2/tests/beast.js
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; });   // 跑條立刻完成（act.js）
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  await p.waitForTimeout(500);
  const r = await p.evaluate(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); }, out = {};
    DYN_ON = false; newGame(); closePanel();   // 動態地點的營、逃兵（dyn.js）不混進這裡的計數
    SHL_TIME._force({ wx: 'clear' });
    S.tide = { next: 1e9, start: 0, end: 0 };   // 這支驗窩的平常數量，關掉獸潮（獸潮在 tests/fest.js 驗）
    const mons = () => S.ents.filter(e => e.k === 'mon' && !e.dead);
    const count = () => { const c = {}; for (const e of mons()) { const a = (areaAt(e.x, e.y) || ['野外'])[0], k = a + '・' + FOE[e.mon].name; c[k] = (c[k] || 0) + 1; } return c; };
    const keep = () => { P.sat = 100; P.fat = 0; P.hp = maxHp(); };
    const toDawn = () => { S.t = (Math.floor(S.t / 1440) + 1) * 1440 + 360; dawn(); };

    // 1. 各地點的數量（春天）、獸跡與破棚在地圖上
    out.count = count();
    const want = { '枯骨獸徑・灰髯狼': 3, '枯骨獸徑・山豬': 2, '青霧藥林・灰髯狼': 1 };   // 開局是白天：逃兵入夜才出來（V2-AB）
    ok(JSON.stringify(Object.keys(out.count).sort().map(k => [k, out.count[k]])) === JSON.stringify(Object.keys(want).sort().map(k => [k, want[k]])), '數量不對 ' + JSON.stringify(out.count));
    ok(LAIRS.filter(l => l.tr).every(l => OB[K(l.tr[0], l.tr[1])] === O.TRACK), '窩旁沒有獸跡');
    ok(OB[K(...LAIRS[5].shed)] === O.SHED, '逃兵窩沒有破棚');
    const pack = S.ents.filter(e => e.lair === 0); ok(pack.length === 2 && pack.every(e => e.mon === 'wolf'), '狼群不是兩隻');
    // 季節：秋天獸跡 +1、冬天山豬 −1（沒有）
    const t0 = S.t; S.t = 60 * 1440 + 1320; out.autumn = LAIRS.map(lairCap); S.t = 90 * 1440 + 1320; out.winter = LAIRS.map(lairCap); S.t = t0;
    ok(out.autumn.join() === '3,2,2,2,2,2' && out.winter.join() === '2,0,1,0,1,1', '季節加減不對 ' + out.autumn + ' / ' + out.winter);

    // 2. 殺掉之後，隔天天亮補回窩；玩家站在窩邊時不在他眼前冒出來
    P.x = 84; P.y = 30;   // 在鎮裡
    for (const e of pack) killEnt(e, P);
    ok(S.ents.filter(e => e.lair === 0 && !e.dead).length === 0, '沒殺掉');
    toDawn();
    const back = S.ents.filter(e => e.lair === 0 && !e.dead); ok(back.length === 2 && back.every(e => mdist(e, LAIRS[0]) <= 3), '隔天沒有補回窩 ' + back.length);
    ok(!S.ents.some(e => e.k === 'mon' && e.dead), '屍首沒清掉');
    const L0 = LAIRS[0]; for (const e of back) killEnt(e, P); P.x = L0.x + 1; P.y = L0.y + 1; toDawn();
    ok(S.ents.filter(e => e.lair === 0 && !e.dead).every(e => !(mdist(e, P) < 10 && los(e.x, e.y, P.x, P.y))), '在玩家眼前冒出來');
    P.x = 84; P.y = 30; for (const e of S.ents.filter(e => e.lair === 0 && !e.dead)) killEnt(e, P); toDawn();

    // 3. 夜裡察覺距離比白天短（晴天）；牠在察覺範圍外不會過來
    const w = S.ents.find(e => e.lair === 4 && !e.dead); const sx = w.x, sy = w.y;
    const place = (h) => { S.t = Math.floor(S.t / 1440) * 1440 + h * 60; w.x = sx; w.y = sy; w.aw = w.ret = 0; P.x = sx + 5; P.y = sy; };
    place(12); out.daySee = seeRange(); const dayN = notices(w);
    place(23); out.nightSee = seeRange(); const nightN = notices(w);
    ok(out.nightSee < out.daySee && dayN && !nightN, `夜裡沒有看得比較近 ${out.daySee}/${out.nightSee} ${dayN}/${nightN}`);
    SHL_TIME._force({ wx: 'heavyfog' }); place(12); out.fogSee = seeRange(); SHL_TIME._force({ wx: 'clear' });
    ok(out.fogSee < out.daySee, '大霧沒有看得比較近');

    // 4. 玩家在鎮裡不被追：門口的狼看得到也不追；正在追的會放棄
    w.x = 83; w.y = 46; w.aw = 0; P.x = 83; P.y = 43; S.t = Math.floor(S.t / 1440) * 1440 + 720;
    ok(!notices(w), '玩家在鎮裡還被察覺');
    alertFoe(w, false); monTurn(w); ok(!w.aw && w.ret, '玩家進鎮後沒有放棄');

    // 5. 離窩太遠就放棄回去，並給腳力熟練；回到窩養好傷
    keep(); w.x = sx + 16; w.y = sy; w._path = null; P.x = w.x + 2; P.y = w.y; alertFoe(w, false); w.hp = 5;
    const jx = P.prof.jiao.xp + P.prof.jiao.lv * 100; monTurn(w);
    ok(!w.aw && w.ret && P.prof.jiao.xp + P.prof.jiao.lv * 100 > jx, '離窩太遠沒有放棄或沒給腳力');
    P.x = 84; P.y = 30; for (let i = 0; i < 80 && w.ret; i++) monTurn(w);
    ok(!w.ret && mdist(w, { x: sx, y: sy }) <= 1 && w.hp === w.mhp, '沒有回到窩 ' + w.x + ',' + w.y);
    // 看不到玩家一陣子也放棄
    alertFoe(w, false); P.x = 84; P.y = 30; S.t += LOST + 2; monTurn(w); ok(!w.aw, '看不到玩家很久還在追');

    // 6. 伏擊：還沒察覺就挨打，這一下之後失衡一手（暫代：跳過下一次行動）
    keep(); w.x = sx; w.y = sy; w.aw = w.ret = 0; w.hp = w.mhp; w._hp = w.hp; P.x = sx + 1; P.y = sy; S.t = Math.floor(S.t / 1440) * 1440 + 720;
    w.hp -= 3; const hp0 = P.hp; monTurn(w);
    ok(w.aw && P.hp === hp0, '伏擊後牠沒有失衡');
    for (let i = 0; i < 6 && P.hp === hp0; i++) monTurn(w); ok(P.hp < hp0 || S.log.slice(-3).some(l => /躲開/.test(l.t)), '察覺後貼身沒有出手');

    // 7. 狼成群：一隻察覺，另一隻也過來
    toDawn(); const pk = S.ents.filter(e => e.lair === 0 && !e.dead); keep(); P.x = pk[0].x + 2; P.y = pk[0].y; pk.forEach(e => { e.aw = 0; });
    alertFoe(pk[0], true); ok(pk.every(e => e.aw), '同一群的狼沒有一起過來');
    // 人會開口
    // 逃兵只在黃昏到天亮出沒：白天沒有，入夜才出來（玩家在鎮上看不到的地方），天亮趁沒人看見躲回去（V2-AB）
    const dsN = () => S.ents.filter(e => e.mon === 'deserter' && !e.dead).length, dsDay = dsN(), tSave = S.t, d0 = Math.floor(S.t / 1440) * 1440;
    S.t = d0 + 1260; P.x = 84; P.y = 30; beastHour(); const ds = S.ents.find(e => e.mon === 'deserter' && !e.dead);
    ok(dsDay === 0 && ds, '逃兵白天就在或入夜沒出來 ' + dsDay);
    alertFoe(ds, true); ok(/逃兵：「/.test(S.log[S.log.length - 1].t), '逃兵沒有開口');
    ds.aw = 0; S.t = d0 + 1440 + 600; beastHour(); ok(!dsN(), '天亮後逃兵還在'); S.t = tSave;

    // 8. 殺狼不掉皮肉、留下屍體；剝皮取肉才拿到，剝皮熟練那時才漲（skin.js，細節在 tests/skin.js）
    const bx = P.prof.bo.xp + P.prof.bo.lv * 100, w2 = pk[0]; killEnt(w2, P);
    const loot = S.gitems.filter(g => g.x === w2.x && g.y === w2.y).map(g => g.id);
    ok(!loot.includes('hide') && !loot.includes('meat') && isCorpse(w2) && P.prof.bo.xp + P.prof.bo.lv * 100 === bx, '狼一死就掉皮肉或沒留屍體 ' + loot);
    P.prof.bo.lv = 10; addItem('hunt_knife', 1); const m0 = countItem('meat'); skinAt(w2, 1);
    ok(countItem('meat') > m0 && !isCorpse(w2), '剝皮取肉沒拿到肉');
    ok(P.prof.bo.xp + P.prof.bo.lv * 100 > bx, '剝皮熟練沒漲');
    // 逃兵：銀兩、不剝皮
    const bx2 = P.prof.bo.xp; killEnt(ds, P); ok(S.gitems.some(g => g.x === ds.x && g.y === ds.y && g.id === 'gold') && P.prof.bo.xp === bx2, '逃兵掉落不對');

    // 9. 獸跡追蹤：1 小時、疲累 +3、追蹤熟練，小地圖標出這一窩
    keep(); const L1 = LAIRS[1]; P.x = L1.x; P.y = L1.y - 10; for (const e of mons()) e.aw = e.ret = 0;   // 站遠一點，追蹤的這一小時不會被打斷
    for (const e of mons()) if (e.lair === 1) { e.x = L1.x; e.y = L1.y; }
    S.t = Math.floor(S.t / 1440) * 1440 + 600; const tt = S.t; P.fat = 0;
    trackLair(1);
    out.trackLog = S.log[S.log.length - 1].t;
    out.trk = [S.t - tt, P.fat, P.prof.zong.xp, S.trk];
    ok(S.t >= tt + 60 && P.fat >= 3 && P.prof.zong.xp > 0 && S.trk && S.trk.lair === 1, '追蹤的時間、疲累、熟練不對');
    ok(/山豬/.test(out.trackLog) && /(東|西|南|北|附近)/.test(out.trackLog), '追蹤沒說方向');
    const tm = mons().find(e => e.lair === 1); ok(miniMon(tm) && miniMon(tm)[1] === 3, '小地圖沒標出');
    P.x = 84; P.y = 30; S.t = S.trk.until + 1; ok(!miniMon(tm), '過了時間還標著');
    // 10. 換季：秋天狼群補到 3 隻，冬天山豬躲起來
    P.x = 84; P.y = 30; S.t = 60 * 1440; toDawn(); out.autumnCount = count();
    ok(S.ents.filter(e => e.lair === 0 && !e.dead).length === 3, '秋天狼群沒有多一隻');
    S.t = 90 * 1440; toDawn(); out.winterCount = count();
    ok(!mons().some(e => e.mon === 'boar' && e.lair != null), '冬天還有山豬');   // 只看窩裡的；懸賞的山豬（沒有 lair）不歸換季管
    return { fail, out };
  });
  console.log(JSON.stringify(r.out, null, 1));
  console.log(r.fail.length ? 'FAIL\n' + r.fail.join('\n') : 'PASS');
  console.log('ERRS', JSON.stringify(errs.slice(0, 5)));
  await b.close();
  process.exit(r.fail.length || errs.length ? 1 : 0);
})();
