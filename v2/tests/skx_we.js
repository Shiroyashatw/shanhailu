// V2-WE 武藝甲：刀劍、長兵、斧錘、弓弩、拳腳的新本事（登記、學法、每條的效果、主動的冷卻與理由）、悟改師的五條、破陣掛長兵 35。
// 用法：node v2/tests/skx_we.js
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
    const fresh = () => { newGame(); closePanel(); for (const e of S.ents) if (e.k === 'mon') e.dead = 1; P.attr.shen = 11; P.attr.li = 11; };
    const spot = () => { for (let y = 60; y < MH - 3; y++) for (let x = 8; x < 40; x++) if (!inTown(x, y) && [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [3, 0], [4, 0], [1, 1], [-7, 0]].every(([dx, dy]) => passMon(x + dx, y + dy) && !OB[K(x + dx, y + dy)] && !entAt(x + dx, y + dy))) { P.x = x; P.y = y; return; } };
    const foe = (id, dx, dy) => { const e = spawnFoe(id, P.x + dx, P.y + (dy || 0)); e.bar = 0; e.aw = 1; e.hp = e.mhp = 9999; return e; };
    const arm = (id) => { if (!id) { unequip('main'); return; } addItem(id, 1); equip(id); };
    const logs = (n) => S.log.slice(-(n || 8)).map(l => l.t).join('｜');
    const learn = (id) => { delete P.sk[id]; learnSk(id, SKT[id].way === 'luck' ? 'luck' : SKT[id].way); };
    const forget = (id) => { delete P.sk[id]; P.prof[SKT[id].prof].lv = 0; };
    const swap = (name, fn, body) => { const o = window[name]; window[name] = fn; try { return body(); } finally { window[name] = o; } };
    const sureHit = (body) => { P.weSure = 9; try { return body(); } finally { P.weSure = 0; } };   // 走蓄力的必中旗子
    const avg = (n, f) => { let s = 0; for (let i = 0; i < n; i++) s += f(); return s / n; };
    const ACTS = ['dao_liao', 'dao_tuo', 'dao_h2', 'qiang_dian', 'qiang_heng', 'qiang_h1', 'fu_za', 'fu_xu', 'gong_su', 'gong_ding', 'quan_lian', 'quan_kao'];
    const PAS = ['dao_jiedao', 'dao_buli', 'dao_shou', 'dao_h1', 'qiang_ju', 'qiang_zha', 'qiang_cun', 'qiang_h2', 'fu_chai', 'fu_kai', 'fu_yu', 'fu_h1', 'fu_h2', 'gong_ting', 'gong_sheng', 'gong_bai', 'gong_h1', 'gong_h2', 'quan_tie', 'quan_pi', 'quan_jie', 'quan_h1', 'quan_h2'];
    const WPN = { dao: 'saber', qiang: 'spear', fu: 'hammer', gong: 'bow', quan: null };

    // 1. 登記：每條有熟練、門檻、圖示、說明（帶數字）；隱藏的有奇遇；書有 bk；師有 who
    for (const id of ACTS.concat(PAS)) {
      const D = SKT[id]; ok(D && ['dao', 'qiang', 'fu', 'gong', 'quan'].includes(D.prof) && D.lv > 0 && /^sk_/.test(D.ic) && D.d.length > 8, '登記不完整 ' + id);
      if (!D) continue;
      ok((D.kind === 'act') === ACTS.includes(id), '主被動不對 ' + id);
      if (/_h[12]$/.test(id)) ok(D.hid && D.way === 'luck' && D.luck && D.luck.hint && D.luck.kind === (id.endsWith('h1') ? 'count' : D.luck.kind), '隱藏本事沒奇遇 ' + id);
      if (D.way === 'book') ok(D.bk && D.bk.n && D.bk.price > 0 && D.bk.at.length, '書沒有 bk ' + id);
      if (D.way === 'teach') ok(D.teach.length && D.teach.every(t => (DEF[t.who] || /^role:/.test(t.who)) && typeof t.why === 'function'), '師找不到人 ' + id);
      if (D.kind === 'act') ok(D.cd > 0 && D.hv > 0 && D.run && D.can && skBarKey(D) === 'bn:' + id, '主動沒帶 run／cd／hv ' + id);
    }
    out.n = ACTS.length + PAS.length;
    for (const k of ['dao', 'qiang', 'fu', 'gong', 'quan']) ok(skHowOf(k).length >= 4, '怎麼練沒補 ' + k);

    // 2. 悟改師：奪命、掃腿、震地、連珠、內勁。新開局到 30 不會自己會、差什麼寫得出找誰；舊檔原本會的照給
    fresh();
    const FIVE = ['t_execute', 't_sweep', 't_quake', 't_volley', 't_inner'];
    for (const id of FIVE) { P.prof[TECH[id].prof].lv = 30; ok(SKT[id].way === 'teach' && !hasSk(id) && skState(id) === 'ready' && /找/.test(skLack(id)), '悟改師不對 ' + id + ' ' + skLack(id)); }
    ok(/霍青/.test(skLack('t_execute')) && /破曉聲望 10/.test(skLack('t_execute')), '奪命的師父沒寫 ' + skLack('t_execute'));
    ok(/鬥坑贏過三場（0／3）/.test(SKT.t_inner.teach[0].why()), '內勁的條件不對');
    S.eb = S.eb || {}; pitX(); S.eb.pit.me.w = 3; ok(SKT.t_inner.teach[0].why() === '', '贏了三場還不教內勁');
    ok(/完整獸皮/.test(skLack('t_volley')) || /獵手/.test(skLack('t_volley')), '連珠的條件不對 ' + skLack('t_volley'));
    fresh();
    for (const id of FIVE) P.prof[TECH[id].prof].lv = 31;
    delete P.sk; const sv = serialize(); ok(loadState(sv), '舊檔讀不進來');
    ok(FIVE.every(id => P.sk[id]), '舊檔原本會的五招沒保留 ' + Object.keys(P.sk));
    // 破陣：掛長兵 35，拿別的兵器也能用；教頭那邊長兵不夠不教
    fresh(); ok(SKT.pozhen.lv === 35 && SKT.pozhen.prof === 'qiang', '破陣門檻不是長兵 35');
    // 破陣由「請教」教（skill_teach.js）：長兵不到 35 學不到，到了才學得到
    facRep('dawn', 20, '測試'); P.gold = 100; P.skAsk = -1; const huoE = S.ents.find(e => e.def === 'np_huo') || { def: 'np_huo', x: P.x + 1, y: P.y };
    ok(wcTeach(huoE, 'pozhen') !== '' && !hasSk('pozhen') && /長兵/.test(skLack('pozhen')), '長兵不夠還教破陣 ' + skLack('pozhen'));
    P.prof.qiang.lv = 35; P.skAsk = -1; wcTeach(huoE, 'pozhen'); ok(hasSk('pozhen'), '長兵 35 學不到破陣 ' + logs());
    arm('saber'); ok(skillWhy('pozhen') === '' || !/長兵/.test(skillWhy('pozhen')), '拿刀就不能用破陣 ' + skillWhy('pozhen'));

    // 3. 主動：能用、冷卻、兵器不對的理由
    for (const id of ACTS) {
      fresh(); spot(); P.bar = []; P.fat = 0; const D = SKT[id];
      const e = foe('bandit', 1, 0), e2 = id === 'qiang_heng' ? foe('bandit', 0, 1) : null;
      ok(/還沒學會/.test(skWhy(id)), '沒學會沒擋 ' + id);
      learn(id); ok(onBar('bn:' + id), '學會沒上技能列 ' + id);
      arm(D.prof === 'quan' ? 'saber' : D.prof === 'dao' ? 'spear' : 'saber');
      ok(new RegExp(D.prof === 'quan' ? '要空手' : '要拿' + PROF[D.prof].name).test(skWhy(id)), '兵器不對沒說 ' + id + ' ' + skWhy(id));
      unequip('main'); arm(WPN[D.prof]); ok(skWhy(id) === '', '兵器對了還不能用 ' + id + ' ' + skWhy(id));
      const res = sureHit(() => useSlot(P.bar.indexOf('bn:' + id)));
      ok(res === 'done' && P.cds[id] === D.cd && Math.round(P.fat) === D.fat, '用不出去或冷卻疲累不對 ' + id + ' ' + [res, JSON.stringify(P.cds), P.fat]);
      if (id !== 'fu_xu') ok(e.hp < 9999, '沒打到 ' + id);
      ok(/還要/.test(skWhy(id)) && useSlot(P.bar.indexOf('bn:' + id)) === '', '冷卻中還能用 ' + id);
      if (id === 'qiang_heng') ok(e2.hp < 9999, '橫掃沒打到全體');
      if (id === 'dao_tuo') ok(P.evade === 0.25, '拖刀閃避沒加 ' + P.evade);
      if (id === 'qiang_h1') ok(P.evade === 0.4, '回馬槍閃避沒加 ' + P.evade);
      if (id === 'quan_lian') ok(S.log.filter(l => /以連環腿/.test(l.t)).length === 3, '連環腿不是三下');
      if (id === 'gong_su') ok(S.log.filter(l => /以速射/.test(l.t)).length === 2, '速射不是兩箭');
    }
    // 輕重：撩刀後搖 75、點槍 85 —— 同一頭狼的條，撩刀之後跑的是拖刀（100）的 0.75
    const barRun = (id) => { fresh(); spot(); learn(id); arm(WPN[SKT[id].prof]); const e = foe('wolf', 1, 0); e.bar = -9000; sureHit(() => skUse(id, e)); return e.bar + 9000; };
    out.bar = [barRun('dao_liao'), barRun('dao_tuo'), barRun('qiang_dian')];
    ok(Math.abs(out.bar[0] / out.bar[1] - 0.75) < 0.02 && Math.abs(out.bar[2] / out.bar[1] - 0.85) < 0.02, '撩刀、點槍的後搖不對 ' + out.bar);

    // 4. 各條效果（學會前後比）
    // 斷水：無視三成護甲（同倍率、護甲 20 的狼，平均傷害多約 3）
    fresh(); spot(); arm('saber'); let w = foe('wolf', 1, 0); const wolfA = FOE.wolf.armor; let av = 20; const reads = [];
    Object.defineProperty(FOE.wolf, 'armor', { get() { reads.push(av); return av; }, set(x) { av = x; }, configurable: true });
    strike(w, { mult: 1.5, sure: 1, label: 't', weArm: 0.7 }); const rA = reads.slice(); reads.length = 0; strike(w, { mult: 1.5, sure: 1, label: 't' });
    out.duanshui = [rA, reads.slice(), av]; ok(rA.includes(14) && !reads.includes(14) && av === 20, '斷水沒少算護甲 ' + JSON.stringify(out.duanshui));
    delete FOE.wolf.armor; FOE.wolf.armor = wolfA;
    // 一刀了斷：生命不到三成的敵人會心多（數會心）
    const critRate = () => { let c = 0; for (let i = 0; i < 600; i++) { w.hp = 2000; S.log.length = 0; strike(w, { mult: 1, sure: 1, label: 't' }); if (/會心/.test(logs(1))) c++; } return c / 600; };
    w.mhp = 9999; const c0 = critRate(); learn('dao_h1'); const c1 = critRate(); out.yidao = [c0, c1];
    ok(c1 - c0 > 0.12, '一刀了斷會心沒加 ' + out.yidao);
    // 借刀卸勢：拿刀防禦，敵人出手四分之一還一刀
    const jiedao = () => { let n = 0; for (let i = 0; i < 400; i++) { w.pi = 0; w.charged = 0; P.hp = 999; P.defend = 1; S.log.length = 0; foeAct(w); if (/借刀還擊/.test(logs())) n++; } P.defend = 0; return n / 400; };
    const j0 = jiedao(); learn('dao_jiedao'); const j1 = jiedao(); out.jiedao = [j0, j1];
    ok(j0 === 0 && j1 > 0.15 && j1 < 0.35, '借刀卸勢機率不對 ' + out.jiedao);
    // 收刀勢：了結一個之後下一招不耗疲累
    fresh(); spot(); arm('saber'); P.prof.dao.lv = 10; w = foe('wolf', 1, 0); P.fat = 0;
    for (const f of KILL_HOOKS) f(w); ok(!P.weFree, '沒學收刀勢也免疲累');
    learn('dao_shou'); for (const f of KILL_HOOKS) f(w); ok(P.weFree, '收刀勢沒記下'); P.fat = 0;
    sureHit(() => useTech(TECH.t_slash, w)); ok(Math.round(P.fat) === 0 && !P.weFree, '收刀勢下一招還耗疲累 ' + P.fat);
    sureHit(() => useTech(TECH.t_slash, w)); ok(Math.round(P.fat) === TECH.t_slash.cost, '收刀勢不止一招 ' + P.fat);
    // 刀不離手、紮馬：weGuard
    fresh(); arm('saber'); ok(!weGuard('disarm') && !weGuard('stagdef'), '沒學刀不離手就擋繳械'); learn('dao_buli'); ok(weGuard('disarm') && weGuard('stagdef'), '刀不離手沒擋繳械');
    unequip('main'); ok(!weGuard('disarm'), '空手也擋繳械');
    ok(!weGuard('knock') && !weGuard('pounce'), '沒學紮馬就擋撞退'); learn('qiang_zha'); ok(weGuard('knock') && weGuard('pounce'), '紮馬沒擋撞退');

    // 點槍：打斷蓄力（不退條）
    fresh(); spot(); arm('spear'); learn('qiang_dian'); let bo = foe('boar', 1, 0); bo.pi = 1; foeAct(bo);
    ok(bo.charged, '山豬沒蓄力'); bo.bar = 40; sureHit(() => skUse('qiang_dian', bo)); ok(!bo.charged && /蓄力被打斷/.test(logs(12)) && !bo.sb, '點槍沒打斷或退了條 ' + logs());
    // 拒敵：貼上來的第一擊 +15% 閃避（閃避本來是 0 的情況下數）
    const juRun = (first) => swap('dodgeChance', () => 0, () => { let n = 0; for (let i = 0; i < 500; i++) { bo.pi = 0; bo.charged = 0; P.hp = 999; P.evade = 0; bo.weJu = first ? 0 : 1; const h = P.hp; foeAct(bo); if (P.hp === h) n++; } return n / 500; });
    const ju0 = juRun(1); learn('qiang_ju'); const ju1 = juRun(1), ju2 = juRun(0); out.ju = [ju0, ju1, ju2];
    ok(ju0 === 0 && ju1 > 0.09 && ju1 < 0.22 && ju2 === 0, '拒敵不對 ' + out.ju);
    // 一寸長：對野獸（空手）命中 +10%
    const hitRate = (e) => swap('hitChance', () => 0.5, () => { let n = 0; for (let i = 0; i < 1500; i++) { e.hp = 9999; if (strike(e, { mult: 1, label: 't' }) > 0) n++; } return n / 1500; });
    w = foe('wolf', 0, 1); const h0 = hitRate(w); learn('qiang_cun'); const h1 = hitRate(w); out.cun = [h0, h1];
    ok(h1 - h0 > 0.05, '一寸長命中沒加 ' + out.cun);
    // 守隘：背後是牆受傷 −20%；繳械 −30%（hurtMult 照正在打你的人）
    fresh(); spot(); w = foe('wolf', 1, 0);
    const hm0 = hurtMult(); WE_ATK = w; const hmA = swap('weBackWall', () => true, () => hurtMult()); learn('qiang_h2'); const hmB = swap('weBackWall', () => true, () => hurtMult()); const hmC = swap('weBackWall', () => false, () => hurtMult());
    w.weDis = 3; const hmD = hurtMult(); w.weDis = 0; WE_ATK = null;
    ok(hmA === hm0 && Math.abs(hmB / hm0 - 0.8) < 1e-9 && hmC === hm0 && Math.abs(hmD / hm0 - 0.7) < 1e-9, '守隘或繳械倍率不對 ' + [hm0, hmA, hmB, hmC, hmD]);
    let wall = null; for (let y = 5; y < MH - 5 && !wall; y++) for (let x = 5; x < MW - 5; x++) if (passable(x, y) && passable(x + 1, y) && !passable(x - 1, y) && ![G.WATER, G.DEEP, G.SHALLOW, G.FORD].includes(GR[K(x - 1, y)])) { wall = [x, y]; break; }
    if (wall) { P.x = wall[0]; P.y = wall[1]; ok(weBackWall({ x: P.x + 1, y: P.y }) && !weBackWall({ x: P.x - 1, y: P.y }), '背後的牆認不出 ' + wall); }

    // 開山式：重劈不減命中；穿楊：瞄準會心 +15%（看傳進 strike 的 o）
    fresh(); spot(); arm('hammer'); w = foe('wolf', 1, 0); let seen = [];
    const spy = (T) => { seen = []; swap('strike', ((s) => (e, o) => { seen.push(o); return s(e, o); })(strike), () => useTech(T, w)); P.cds = {}; return seen[0]; };
    ok(spy(TECH.t_cleave).hit === -0.15, '沒學開山式重劈就不減命中'); learn('fu_kai'); ok(spy(TECH.t_cleave).hit === 0, '開山式重劈還減命中');
    unequip('main'); arm('bow'); ok(spy(TECH.t_aim).crit === TECH.t_aim.crit, '沒學穿楊瞄準就加會心'); learn('gong_h1'); ok(Math.abs(spy(TECH.t_aim).crit - TECH.t_aim.crit - 0.15) < 1e-9, '穿楊瞄準會心沒加');
    const fl0 = s3FlushP(P.x + 2, P.y); delete P.sk.gong_h1; const fl1 = s3FlushP(P.x + 2, P.y); ok(Math.abs(fl0 / fl1 - 0.5) < 1e-9, '穿楊驚飛沒減半 ' + [fl0, fl1]);
    // 力劈：重劈會心時失衡
    fresh(); spot(); arm('hammer'); w = foe('wolf', 1, 0);
    const liRun = () => { let n = 0; WE_TECH = 't_cleave'; for (let i = 0; i < 400; i++) { w.hp = 9999; w.sb = 0; w.bar = 0; strike(w, { mult: 1.6, sure: 1, label: 't' }); if (w.sb) n++; } WE_TECH = null; return n; };
    const li0 = liRun(); learn('fu_h1'); const li1 = liRun(); out.lipi = [li0, li1]; ok(li0 === 0 && li1 > 5, '力劈不對 ' + out.lipi);
    // 老窯錘法：拿斧錘打屍類 +20%
    const corp = foe('corpse', 0, 1); const dmg = (e) => avg(600, () => { e.hp = 9999; return strike(e, { mult: 1, sure: 1, label: 't' }); });
    const lc0 = dmg(corp); learn('fu_h2'); const lc1 = dmg(corp), lw1 = dmg(w); delete P.sk.fu_h2; const lw0 = dmg(w); out.laoyao = [lc0, lc1, lw0, lw1];
    ok(lc1 / lc0 > 1.12 && Math.abs(lw1 / lw0 - 1) < 0.08, '老窯錘法不對 ' + out.laoyao);
    // 餘震：重劈打中後旁邊一個吃兩成
    fresh(); spot(); arm('hammer'); w = foe('wolf', 1, 0); const w2 = foe('wolf', 2, 0);
    sureHit(() => useTech(TECH.t_cleave, w)); P.cds = {}; ok(w2.hp === 9999, '沒學餘震就波及');
    learn('fu_yu'); w.hp = 9999; sureHit(() => useTech(TECH.t_cleave, w)); ok(w2.hp < 9999 && /餘震/.test(logs(12)), '餘震沒波及 ' + logs());
    // 砸盾：破防禦
    learn('fu_za'); P.cds = {}; w.guard = 6; S.log.length = 0; FLOATS.length = 0; sureHit(() => skUse('fu_za', w)); ok(FLOATS.some(f => f.text === '破防'), '砸盾沒破防');
    // 蓄力：下一擊 +60%、必中；中間做了別的就散
    fresh(); spot(); arm('hammer'); learn('fu_xu'); w = foe('wolf', 1, 0); skUse('fu_xu');
    ok(P.next === 1.6 && P.weSure, '蓄力沒蓄上 ' + P.next);
    swap('hitChance', () => -5, () => { w.hp = 9999; playerAttack(w); }); ok(w.hp < 9999, '蓄力後的一擊沒必中');
    passTime(2, { w: 100 }); ok(P.next === 1 && !P.weSure, '蓄力打完沒散');
    P.cds = {}; skUse('fu_xu'); defendTurn(); ok(P.next === 1 && !P.weSure, '蓄力後防禦一手沒散');
    // 劈柴的手：拿斧錘撿柴快三成
    const woodRun = () => { fresh(); spot(); arm('hammer'); const t0 = S.t; gatherWood(P.x, P.y); return S.t - t0; };
    const wd0 = woodRun(); P.prof.fu.lv = 15; const t1 = S.t; gatherWood(P.x, P.y); const wd1 = S.t - t1; out.chai = [wd0, wd1];
    ok(wd1 < wd0 * 0.8, '劈柴的手沒快 ' + out.chai);

    // 弓弩：聽風、速射（上面驗過）、省箭、釘足、百步、烽燧上的箭
    fresh(); spot(); arm('bow'); window.WX_FORCE = { wind: 2, dir: 'E' };
    const ba0 = wxBowAdd(); learn('gong_ting'); const ba1 = wxBowAdd(); out.wind = [ba0, ba1]; ok(ba0 < 0 && ba1 === 0, '聽風沒擋風 ' + out.wind);
    w = foe('wolf', -7, 0); ok(foesInReach().includes(w), '順風射程沒 +1'); window.WX_FORCE = { wind: 2, dir: 'W' }; ok(!foesInReach().includes(w), '逆風也 +1');
    delete window.WX_FORCE; w.dead = 1;
    w = foe('wolf', 3, 0); addItem('s3_arrow', 200); let back = 0;
    for (let i = 0; i < 100; i++) { P.weArw = 0; P.hp = 999; playerShoot(w); back += P.weArw || 0; } ok(back === 0, '沒學省箭也撿得回');
    learn('gong_sheng'); for (let i = 0; i < 100; i++) { P.weArw = 0; P.hp = 999; playerShoot(w); back += P.weArw || 0; } out.sheng = back; ok(back > 15 && back < 45, '省箭不是三成 ' + back);
    ok(!S.over, '射箭時被打死了'); P.weArw = 2; const ar0 = countItem('s3_arrow'); for (const e of S.ents) if (e.k === 'mon') e.dead = 1; passTime(2); ok(countItem('s3_arrow') === ar0 + 2 && !P.weArw, '打完沒撿回箭');
    // 釘足：行動條慢三成、三息
    w = foe('wolf', 3, 0); learn('gong_ding'); sureHit(() => skUse('gong_ding', w)); ok(w.weSlow >= 2, '釘足沒釘上 ' + w.weSlow);
    const mt = monTurn; monTurn = () => {}; w.bar = -900; foeTicks(w, 10); const sl = w.bar + 900; w.weSlow = 0; w.bar = -900; foeTicks(w, 10); const nm = w.bar + 900; monTurn = mt;
    ok(Math.abs(sl / nm - 0.7) < 0.01, '釘足沒慢三成 ' + [sl, nm]);
    w.weSlow = 3; for (let i = 0; i < 3; i++) combatBeat(); ok(w.weSlow === 0, '釘足沒按拍散');
    // 百步：先射多一箭
    const baiRun = () => { fresh(); spot(); P.prof.gong.lv = 25; arm('bow'); const e = foe('wolf', 4, 0); e.aw = 0; S.log.length = 0; monTurn(e); return /先射的第二箭/.test(logs()); };
    ok(!baiRun(), '沒學百步就兩箭'); const bai = (() => { fresh(); spot(); P.prof.gong.lv = 25; learn('gong_bai'); arm('bow'); const e = foe('wolf', 4, 0); e.aw = 0; S.log.length = 0; monTurn(e); return /先射的第二箭/.test(logs()); })();
    ok(bai, '百步沒多射');
    // 烽燧上的箭：對正在逃的必中、+30%
    fresh(); spot(); arm('bow'); w = foe('wolf', 3, 0); w.ret = 1;
    const miss = () => swap('hitChance', () => -5, () => avg(300, () => { w.hp = 9999; return strike(w, { mult: 1, label: 't' }) > 0 ? 1 : 0; }));
    const fd = () => avg(600, () => { w.hp = 9999; return strike(w, { mult: 1, sure: 1, label: 't' }); });
    const fh0 = miss(), fd0 = fd(); learn('gong_h2'); const fh1 = miss(), fd1 = fd(); out.fengsui = [fh0, fh1, fd0, fd1];
    ok(fh0 < 0.35 && fh1 === 1 && fd1 / fd0 > 1.2, '烽燧上的箭不對 ' + out.fengsui);

    // 拳腳：鐵掌、皮糙、借力、空手入白刃、靠打、坑底規矩
    fresh(); spot(); for (const s of EQ_SLOTS) unequip(s); takeItems('pick', countItem('pick'));
    const wd = weaponDmg(); learn('quan_tie'); const wd2 = weaponDmg(); ok(wd2[0] === wd[0] + 2 && wd2[1] === wd[1] + 2, '鐵掌沒 +2');
    const ck = 'we_test_box'; S.cont[ck] = { items: [], lock: 1, lock0: 0, z: -1, free: 0, holy: 0, evid: 0 };
    delete P.sk.quan_tie; P.prof.quan.lv = 0; ok(!pickLock('cont', ck, 1) && S.cont[ck].lock === 1, '沒鐵掌沒針也開得了');
    learn('quan_tie'); let opened = false; for (let i = 0; i < 40 && !opened; i++) { P.hp = 999; opened = pickLock('cont', ck, 1); }
    ok(opened && !countItem('pick') && !P.inv.some(i => i.weFake), '鐵掌徒手開不了鎖或留下假針');
    const av0 = armorVal(); learn('quan_pi'); ok(av0 === 0 && armorVal() === 2, '皮糙沒 +2 ' + [av0, armorVal()]);
    addItem('cap', 1); equip('cap'); ok(armorVal() > 0 && armorVal() === Math.round(ITEMS.cap.armor), '穿了甲皮糙還加 ' + armorVal()); unequip(EQ_SLOTS.find(s => eqItem(s) && eqItem(s).id === 'cap'));
    const bd = foe('bandit', 1, 0); sureHit(() => useTech(TECH.t_grapple, bd)); P.cds = {};
    ok(P.next === 1 && !bd.weDis, '沒學借力、空手入白刃就有');
    learn('quan_jie'); learn('quan_h1'); sureHit(() => useTech(TECH.t_grapple, bd)); P.cds = {};
    ok(P.next === 1.3 && bd.weDis >= 2, '借力或繳械沒上 ' + [P.next, bd.weDis]);
    w = foe('wolf', 0, 1); sureHit(() => useTech(TECH.t_grapple, w)); ok(!w.weDis, '野獸也被繳械');
    // 靠打：人失衡，野獸撞不動
    learn('quan_kao'); bd.sb = 0; bd.bar = 0; S.log.length = 0; sureHit(() => skUse('quan_kao', bd)); ok(/撞得失去平衡/.test(logs(12)), '靠打沒撞失衡 ' + logs());
    P.cds = {}; w.sb = 0; w.bar = 0; sureHit(() => skUse('quan_kao', w)); ok(!w.sb && /撞不動/.test(logs(12)), '靠打撞得動野獸');
    // 坑底規矩：空手、生命不到三成傷害 +20%
    const lowHp = () => { P.hp = Math.floor(maxHp() * 0.2); return avg(600, () => { w.hp = 9999; return strike(w, { mult: 1, sure: 1, label: 't' }); }); };
    const kd0 = lowHp(); learn('quan_h2'); const kd1 = lowHp(); out.kengdi = [kd0, kd1]; ok(kd1 / kd0 > 1.12, '坑底規矩沒加 ' + out.kengdi);

    // 5. 存檔：新欄位不影響讀檔
    fresh(); spot(); w = foe('wolf', 1, 0); w.weSlow = 2; P.weFree = 1; ok(loadState(serialize()), '帶新欄位的檔讀不進來');
    return { out, fail };
  });
  console.log(JSON.stringify(r.out));
  if (errs.length) r.fail.push('頁面錯誤 ' + errs.slice(0, 3).join(' / '));
  console.log(r.fail.length ? 'FAIL ' + JSON.stringify(r.fail, null, 1) : 'skx_we ok');
  await b.close();
  process.exit(r.fail.length ? 1 : 0);
})();
