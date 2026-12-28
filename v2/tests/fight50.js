// V2-B6 戰鬥數值（tune50_fight.js）：各圈掉命、逃跑、弓弩、防住重擊、幾種怪、兵器甲的表、霜紋、山豬窩、提示字、舊存檔。
// 數字是模擬量的（固定種子、小樣本），門檻比說明的目標放寬一點。用法：node v2/tests/fight50.js（SHOTS=資料夾 會存截圖）
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html'), SHOT = process.env.SHOTS || '';
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } }), errs = [], fails = [];
  await p.addInitScript(() => { window.NO_TUT = 1; });
  p.on('pageerror', e => errs.push((e.stack || e.message).split('\n').slice(0, 3).join(' '))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 300)); });
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && P);
  const r = await p.evaluate(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    window.ACT_FAST = true;
    // 固定種子
    let sd = 7; Math.random = () => { sd = (sd + 0x6D2B79F5) | 0; let t = Math.imul(sd ^ (sd >>> 15), 1 | sd); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    newGame(); closePanel(); SHL_TIME._force({ wx: 'clear', wind: 0 });

    /* ---- 1. 表 ---- */
    const avg = (id) => (ITEMS[id].dmg[0] + ITEMS[id].dmg[1]) / 2, ds = (id) => ITEMS[id].dmg.join('–');
    ok(ds('axe2h') === '9–14' && ['yq_chaifu', 'yq_shichui', 'yq_hezui', 'yq_cutie', 'yq_jian1'].every(i => ds(i) === '6–9') && ds('yq_munu') === '7–10', '店貨的傷害');
    // 後期打造件比同類店貨高（兵器平均 25–38%，護具 4–6 點）
    for (const [a, c] of [['xx_heidao', 'saber'], ['xx_tongdao', 'saber'], ['xx_wudao', 'saber'], ['xx_binfu', 'hammer'], ['xx_xiangchui', 'hammer'], ['xx_linqiang', 'spear'], ['xx_chaocha', 'spear'], ['xx_yaofu', 'axe2h'], ['xx_lunfu', 'axe2h'], ['xx_yugong', 'm2_bow'], ['xx_zhugong', 'yq_zhegong'], ['xx_jinu', 'yq_munu']]) { const q = avg(a) / avg(c); ok(q >= 1.25 && q <= 1.38, `${ITEMS[a].n}／${ITEMS[c].n} ${q.toFixed(2)}`); }
    for (const [a, c] of [['xx_langchang', 'leather'], ['xx_huanjia', 'leather'], ['xx_linjia', 'zn_jia'], ['xx_guiyi', 'mail'], ['xx_guidun', 'ironshield'], ['xx_baodou', 'cap']]) { const q = ITEMS[a].armor - ITEMS[c].armor; ok(q >= 4 && q <= 6, `${ITEMS[a].n} 比 ${ITEMS[c].n} 高 ${q}`); }
    ok(ITEMS.zd_jia.armor === 17 && ITEMS.zn_jia.armor === 13, '青龍鱗甲、赤銅甲');
    for (const id in VF_IT) { const R = CK.duan.recipes.find(x => x.outItem === id), B = SHL_DATA.BASES[id], v = VF_IT[id]; ok(!B || String(B.dmg || B.armor) === String(v), '基底沒跟上 ' + id); ok(!R || R.eff.includes([].concat(v).join('–')), '圖樣的字沒跟上 ' + id + R?.eff); }
    P.eq.main = null; P.prof.quan.lv = 0; P.attr.li = 10; ok(weaponDmg().join() === '2,4', '空手起始 ' + weaponDmg()); P.prof.quan.lv = 24; ok(weaponDmg().join() === '6,9', '空手練上去要跟原本一樣 ' + weaponDmg());
    // 山豬窩離路遠：走在路上看不到牠
    let near = 99; { const l = LAIRS[1]; ok(l.m === 'boar' && OB[K(l.tr[0], l.tr[1])] === O.TRACK && S.ents.some(e => e.lair === 1), '山豬窩'); for (const l of LAIRS) if (l.m === 'boar') for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) if (ROAD[K(x, y)]) near = Math.min(near, Math.abs(x - l.x) + Math.abs(y - l.y)); ok(near > SEE + l.rad, '山豬窩離路 ' + near); }

    /* ---- 2. 場地與四檔裝備 ---- */
    const X = 94, Y = 45; for (let y = Y - 3; y <= Y + 3; y++) for (let x = 2; x < MW - 2; x++) { const k = K(x, y); OB[k] = 0; GR[k] = G.GRASS; ZN[k] = -1; }
    S.ents = []; const LOG = []; log = (t) => { LOG.push(t); }; const DEATH = UI.death; UI.death = () => {}; const GP = gainProf; gainProf = () => 0; const RF = UI.refresh; UI.refresh = () => {};
    const heavy = ['mail', 'helm', 'ironboots', 'gauntlet'], light = ['leather', 'cap', 'boots', 'gloves_lt'];
    const T = { T0: [['blade_rust', 'robe'], {}, 10], T1: [['saber', ...light], { dao: 20, shan: 10, qing: 15 }, 11], S1: [['saber', ...light, 'ironshield'], { dao: 20, shan: 10, qing: 15, dun: 20 }, 11], B1: [['bow', ...light], { gong: 20, shan: 10, qing: 15 }, 11],
      T2: [['yq_tonghuan', ...heavy], { dao: 40, shan: 20, zhong: 30 }, 13], T3: [['xx_heidao', ...heavy, 'ironshield'], { dao: 60, shan: 35, zhong: 50, dun: 30 }, 14] };
    const wear = (t) => { const [eq, pf, at] = T[t]; for (const k in P.prof) P.prof[k].lv = pf[k] || 0; for (const k in P.attr) P.attr[k] = at; for (const s in P.eq) P.eq[s] = null; P.eqa = {}; P.inv = []; for (const id of eq) { addItem(id, 1); equip(id); } };
    const heal = () => { P.wounds = []; P.bleed = P.poison = P.corrupt = 0; P.el = undefined; P.fat = 10; P.sat = 80; P.cds = {}; P.shield = null; P.defend = P.evade = 0; P.next = 1; P.wfHeld = 0; S.over = null; S.elg = []; S.t = 30 * 1440 + 600; P.hp = maxHp(); };
    const put = (m, d) => { P.x = X; P.y = Y; const e = mkMon(m, X + (d || 1), Y, 'f' + S.uid++); e.aw = 1; e.seen = S.t; e.hx = e.x; e.hy = e.y; S.ents = [e]; return e; };
    const heavyNext = (e) => e.charged || foeIntent(e) === 'heavy';
    const alive = (e) => !e.dead && e.hp > 0 && !S.over;
    // 單挑：站著打，或看到重擊就防
    const duel = (m, map, n, def) => { let l = 0, w = 0; for (let i = 0; i < n; i++) { S.map = map; heal(); const e = put(m), h = P.hp; for (let j = 0; j < 80 && alive(e); j++) { e.seen = S.t; P.fat = 10; if (def && heavyNext(e)) defendTurn(); else { playerAttack(e); endTurn(); } } l += (h - Math.max(0, S.over ? 0 : P.hp)) / h; w += alive(e) || S.over ? 0 : 1; } S.map = 'wild'; S.over = null; return [l / n, w / n]; };
    const med = (a) => a.sort((x, y) => x - y)[a.length >> 1];

    /* ---- 3. 各圈單挑掉命中位（灰窯三種全打，其他每圈挑平常的七種） ---- */
    const RG = { 灰窯: ['T0', 'wild', ['wolf', 'boar', 'deserter'], .15, .27], 第一圈: ['T1', 'qingqiu', ['ds_cong', 'ds_thief', 'hs2_ling', 'dh_frozen', 'hs2_pirate', 'qq2_fox', 'zz_puppet'], .11, .21],
      第二圈: ['T2', 'fusang', ['yzu_ash', 'gy2_jiao', 'qg_patrol', 'zb_shanhui', 'qg_birds', 'zb_desert', 'gy2_diao'], .08, .2], 第三圈: ['T3', 'zhaoyao', ['ss3_arms', 'zy_turtle', 'zd_pirate', 'zd_you', 'zn_smug', 'nsb_snake', 'sw3_chi'], .08, .2] };
    for (const g in RG) { const [t, m, L, lo, hi] = RG[g]; wear(t); /* D9：一趟 24 場的中位會差 ±.02，改跑三趟取中位；第二、三圈這裡只挑七種偏輕的（整圈的中位 13–18%，num51b 量），下限放到 .08 */ const v = med([0, 1, 2].map(() => med(L.map(f => duel(f, m, 24)[0])))); out[g] = +v.toFixed(2); ok(v >= lo && v <= hi, `${g} 掉命中位 ${v.toFixed(2)}`); }
    wear('T1'); for (const f of ['kl_chimera', 'kl_tulou', 'kl_qinyuan', 'dh_zhuhuai']) { const v = duel(f, 'kunlun', 40)[0]; out[f] = +v.toFixed(2); ok(v <= .4, `${FOE[f].name} 掉命 ${v.toFixed(2)}`); }
    // 倍率套在誰身上
    S.map = 'zhaoyao'; { const e = put('wolf'), M = (o) => { const x = Object.assign(put('wolf'), o); return vfRingM(x); }; ok(M({}) === VF.RING[4] && M({ boss: 1 }) === 1 && M({ dun: 1 }) === 1 && M({ bt: 5, yp: ['li'] }) === 1 && vfRingM(put('sw3_ao')) === 1, '圈的倍率套錯'); S.map = 'wild'; ok(M({}) === 1, '灰窯不該有倍率'); }

    /* ---- 4. 走開 ---- */
    const flee = (m, map, n) => { let l = 0, esc = 0; for (let i = 0; i < n; i++) { S.map = map; heal(); const e = put(m), h = P.hp; for (let j = 0; j < 70 && alive(e) && e.aw; j++) if (!tryMove(-1, 0)) break; esc += !e.aw && !S.over; l += (h - Math.max(0, S.over ? 0 : P.hp)) / h; } S.map = 'wild'; S.over = null; return [l / n, esc / n]; };
    { const L = ['dh_wolf', 'ds_cong', 'dh_frozen', 'qq2_fox', 'qq2_ape', 'zz_gu', 'kl_chimera', 'hs2_ling'].map(m => flee(m, 'kunlun', 16)), v = L.reduce((a, x) => a + x[0], 0) / L.length; out.逃 = +v.toFixed(3); ok(v >= .05 && v <= .15, '第一圈逃跑平均掉命 ' + v.toFixed(3)); ok(L.every(x => x[1] >= .9), '甩不掉 ' + L.map(x => x[1])); }
    // 補一下的規矩：擲骰固定成「一定補」，走開一步
    const bite = (map, f, pf) => { S.map = map; heal(); const e = put('boar'); e.bar = -500; e.pi = 0; if (f) f(e); if (pf) pf(); const BT = VF.BITE, DC = dodgeChance; VF.BITE = 1; dodgeChance = () => 0; LOG.length = 0; const h = P.hp; try { tryMove(-1, 0); } finally { VF.BITE = BT; dodgeChance = DC; } S.map = 'wild'; return [h - P.hp, LOG.join('|')]; };
    const B0 = bite('kunlun'); ok(B0[0] > 0 && /趁你轉身/.test(B0[1]), '沒補一下 ' + B0); ok(B0[0] <= Math.ceil(FOE.boar.dmg[1] / 2), '補的那一下太重 ' + B0[0]);
    for (const m of ['wild', 'guandao', 'nanhuang', 'fuzhao', 'xibei']) ok(bite(m)[0] === 0, m + ' 不該補');
    ok(bite('kunlun', 0, () => { P.evade = .3; })[0] === 0, '墊步、遊身之後走開不該補'); ok(bite('kunlun', e => { e.sb = 1; })[0] === 0, '失衡的不該補'); ok(bite('kunlun', e => { e.trapW = 3; })[0] === 0, '被夾住的不該補');
    ok(bite('kunlun', e => { e.charged = 1; })[0] === 0, '正在蓄力的不該補'); ok(bite('kunlun', e => { e.aw = 0; })[0] === 0, '沒醒的不該補');
    { const y = bite('kunlun', e => { ypSet(e, ['li']); }); ok(y[0] > 0 && /蠻力・山豬趁你轉身/.test(y[1]) && FOE.boar.name === '山豬' && !FOE.boar.ypE, '有詞綴的補一下 ' + y); }

    /* ---- 5. 弓弩 ---- */
    wear('B1'); { const seen = []; const SK = strike;   // 直接量：命中率、傷害
      const shot = (d, mv, k) => { S.map = 'wild'; let hit = 0, dm = 0; for (let i = 0; i < 600; i++) { heal(); const e = put('ss3_turtle', d); e.hp = e.mhp = 999; VF_MV = mv ? S.turn : -1; const v = strike(e, { mult: 1, label: k || '一箭' }); if (v > 0) { hit++; dm += v; } } return [hit / 600, dm / hit]; };
      const far = shot(4), nr = shot(1), mv = shot(4, 1), bump = shot(1, 0, '普攻'); out.弓 = [far, nr, mv].map(x => x.map(v => +v.toFixed(2)).join('/')).join(' ');
      ok(Math.abs(far[0] - nr[0] - .25) < .07 && Math.abs(far[0] - mv[0] - .15) < .07 && Math.abs(far[0] - bump[0] - .25) < .07, '弓的命中 ' + out.弓); ok(nr[1] < far[1] * .8 && Math.abs(mv[1] / far[1] - 1) < .1, '弓的傷害 ' + out.弓);
      // 真的走一步再射、射完再射
      heal(); const e = put('ss3_turtle', 5); e.bar = -9999; tryMove(-1, 0); ok(VF_MV === S.turn, '走完一步沒記'); playerShoot(e); ok(VF_MV !== S.turn, '第二箭還算剛走完'); }
    const kite = (m, map, n) => { let w = 0; for (let i = 0; i < n; i++) { S.map = map; heal(); const e = put(m, 5); for (let j = 0; j < 200 && alive(e); j++) { e.hx = e.x; e.hy = e.y; e.seen = S.t; e.aw = 1; P.fat = 10; const d = mdist(e, P); if (d <= 2) { const c = [[-1, 0], [1, 0], [0, 1], [0, -1]].filter(([a, c]) => Math.abs(P.y + c - Y) < 4 && P.x + a > 83 && P.x + a < 108 && !entAt(P.x + a, P.y + c)).sort((a, c) => mdist({ x: P.x + c[0], y: P.y + c[1] }, e) - mdist({ x: P.x + a[0], y: P.y + a[1] }, e))[0]; if (!c || !tryMove(...c)) playerShoot(e); } else if (d <= 6) playerShoot(e); else tryMove(Math.sign(e.x - P.x) || 1, 0); } w += !S.over && !(e.hp > 0 && !e.dead); } S.map = 'wild'; S.over = null; return w / n; };
out.弓陸吾 = kite('klx_luwu', 'qingqiu', 12); ok(out.弓陸吾 < .4, '邊退邊射打陸吾勝率 ' + out.弓陸吾);
    // 對普通怪仍然好用：五格外開始射，貼上來也照射
    { let w = 0, l = 0; const L = ['dh_wolf', 'ds_thief', 'hs2_pirate', 'qq2_fox']; for (const m of L) for (let i = 0; i < 10; i++) { S.map = 'qingqiu'; heal(); const e = put(m, 5), h = P.hp; for (let j = 0; j < 60 && alive(e); j++) { e.seen = S.t; P.fat = 10; playerShoot(e); } w += !S.over && !alive(e); l += (h - Math.max(0, P.hp)) / h; } S.map = 'wild'; S.over = null; out.弓普通 = [w / 40, +(l / 40).toFixed(2)]; ok(w >= 38 && l / 40 < .25, '弓打普通怪 ' + out.弓普通); }

    /* ---- 6. 防住重擊 ---- */
    const guard = (t, k) => { wear(t); S.map = 'wild'; heal(); const e = put('boar'); e.pi = Math.max(0, FOE.boar.pat.indexOf('charge')); if (k) { e.pi = 0; } else e.charged = 1; e.bar = 0; P.defend = 1; LOG.length = 0; foeAct(e); return [P.next, e.bar, LOG.join('|')]; };
    { const a = guard('T1'), c = guard('S1'), d = guard('T1', 1); out.防 = [a[0], c[0], c[1]]; ok(a[0] === VF.GUARD && /下一擊更重/.test(a[2]), '架住重擊沒回報 ' + a); ok(c[0] === VF.GUARD_SH && c[1] < a[1] && /盾/.test(c[2]), '拿盾架住 ' + c); ok(d[0] === 1, '防普通攻擊不該有 ' + d); }
    wear('T1'); { heal(); const e = put('ss3_turtle'); e.hp = e.mhp = 9999; let a = 0, c = 0; for (let i = 0; i < 400; i++) { P.next = 1; a += strike(e, { mult: 1, label: '普攻', sure: 1 }); e.hp = 9999; e.bleed = 0; P.next = VF.GUARD; c += strike(e, { mult: 1, label: '普攻', sure: 1 }); e.hp = 9999; e.bleed = 0; } ok(c / a > 1.5, '加成沒吃到 ' + c / a); P.next = VF.GUARD; e.bar = -999; playerAttack(e); ok(P.next === 1, '加成用一次就沒了'); }
    { let st = 0, df = 0; for (const [t, m, n] of [['T0', 'boar', 60], ['T0', 'deserter', 60], ['T1', 'corpse_king', 40], ['S1', 'corpse_king', 40], ['S1', 'bs3_hound', 40]]) { wear(t); st += duel(m, 'wild', n)[0]; df += duel(m, 'wild', n, 1)[0]; } out.防比站 = +(df / st).toFixed(2); ok(df / st <= .82, '防重擊沒比站著划算 ' + out.防比站); }

    /* ---- 7. 霜紋 ---- */
    ok(yqVal('fire', 1) === 35 && yqVal('ice', 1) === 35 && yqVal('ice') === 18 && yqVal('thunder', 1) === 16 && AFX.yq_w_fire.r[1] === 35, '放核的機率');
    wear('T1'); P.eqa = { main: [['yq_w_ice', 100]] }; { heal(); const e = put('boar'); e.hp = e.mhp = 999; e.bar = 40; for (let i = 0; i < 10 && e.bar === 40; i++) strike(e, { mult: 1, label: '普攻', sure: 1 }); ok(e.bar === 15, '霜紋沒退條 ' + e.bar); }
    P.eqa = { main: [['yq_w_fire', 100]] }; { const e = put('boar'); e.hp = e.mhp = 999; e.bar = 40; strike(e, { mult: 1, label: '普攻', sure: 1 }); ok(e.bar === 40, '火紋不該退條'); }

    /* ---- 8. 舊存檔 ---- */
    S.map = 'wild'; heal(); wear('T1'); P.eqa = { main: [['yq_w_fire', 28]] }; P.inv.push({ id: 'yq_chaifu', n: 1 }); S.ents = []; const o = serialize(); newGame(); ok(loadState(o) !== false && P.eq.main === 'saber' && P.eqa.main[0][1] === 28 && countItem('yq_chaifu') === 1 && !JSON.stringify(S).includes('vf'), '舊存檔');
    UI.death = DEATH; UI.refresh = RF; gainProf = GP;
    return { fail, out };
  });
  fails.push(...r.fail); console.log(JSON.stringify(r.out));

  /* ---- 9. 真鍵盤：貼身的提示字、走開被補、蓄力的提示字 ---- */
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && P);
  await p.evaluate(() => {
    newGame(); closePanel(); SHL_TIME._force({ wx: 'clear', wind: 0 }); S.t = 30 * 1440 + 600; gotoMap('kunlun', 50, 40);
    for (let y = 36; y <= 44; y++) for (let x = 38; x <= 60; x++) { const k = K(x, y); OB[k] = 0; GR[k] = G.GRASS; ZN[k] = -1; }
    S.ents = []; if (S.pw) S.pw.list = []; P.x = 50; P.y = 40; for (const a in P.attr) P.attr[a] = 13; addItem('bow', 1); equip('bow'); P.hp = maxHp();
    const e = spawnFoe('kl_tulou', 51, 40); e.hx = 51; e.hy = 40; e.aw = 1; e.seen = S.t; e.pi = 0; e.bar = 0; VF.BITE = 1; dodgeChance = () => 0; UI.refresh();
  });
  const bar = () => p.waitForTimeout(250).then(() => p.evaluate(() => document.getElementById('hintbar').textContent));
  const t1 = await bar(); console.log('提示列：' + t1); if (!/貼太近，箭射不準/.test(t1) || !/轉身可能被補一下/.test(t1)) fails.push('貼身的提示字 ' + t1);
  if (SHOT) await p.screenshot({ path: SHOT + '/hint_bow.png' });
  await p.evaluate(() => { S.ents[0].bar = -200; }); await p.keyboard.press('ArrowLeft'); await p.waitForFunction(() => P.x === 49);
  const t2 = await p.evaluate(() => S.log.slice(-4).map(l => l.t).join('|')); if (!/土螻趁你轉身追著補了一口/.test(t2)) fails.push('走開沒看到補一口 ' + t2);
  if (SHOT) { await p.waitForTimeout(150); await p.screenshot({ path: SHOT + '/bite.png' }); }
  await p.evaluate(() => { const e = S.ents[0]; moveEnt(e, P.x + 1, P.y); e.charged = 1; e.bar = 95; P.hp = maxHp(); UI.refresh(); });
  const t3 = await bar(); if (!/架住後你下一擊更重/.test(t3)) fails.push('蓄力的提示字 ' + t3); if (SHOT) await p.screenshot({ path: SHOT + '/hint_heavy.png' });
  await p.keyboard.press('KeyZ'); await p.waitForFunction(() => P.next > 1, null, { timeout: 5000 }).catch(() => fails.push('按 Z 架住重擊沒回報'));
  if (SHOT) { await p.waitForTimeout(150); await p.screenshot({ path: SHOT + '/guard.png' }); }

  for (const e of errs) fails.push('頁面錯誤 ' + e);
  await b.close(); for (const f of fails) console.log('FAIL ' + f);
  console.log(fails.length ? `${fails.length} 項沒過` : '全部通過'); process.exit(fails.length ? 1 : 0);
})();
