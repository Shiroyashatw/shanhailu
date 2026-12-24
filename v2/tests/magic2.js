// V2-9C 法術加深：舊術接元素（祝火、掌燈、淨水）；十四個新術在打鬥中、戰外各一項；雨雪霧對術的加減；四張先貼好的符；學術的條件與學費；
// 三十種有元素招的怪對相剋的術的反應；種族；孩子不受影響；forbid.js 沒動；存讀檔、舊存檔。最後照玩家的方式按鍵：放冰橋祝選方向走過去。用法：node v2/tests/magic2.js
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
const SHOT = process.env.SHOTS || '';
(async () => {
  const b = await chromium.launch(), fails = [], errs = [];
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.NO_TUT = 1; window.ACT_FAST = true; });
  p.on('pageerror', e => errs.push('PAGEERR ' + (e.stack || e.message).split('\n').slice(0, 3).join(' ')));
  p.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text().slice(0, 300)); });
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && P && typeof YCM === 'object');
  const r = await p.evaluate(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); return c; };
    const ids = Object.keys(YCM), last = (n) => S.log.slice(-(n || 4)).map(l => l.t).join('｜');
    let wx = 'clear'; SHL_TIME.weatherHere = () => wx; EL.SPREAD = 0; EL.FIRE.catch = 0;
    const full = () => { P.hp = maxHp(); P.sat = 100; P.fat = 0; P.cold = 0; P.qi = maxQi(); P.cds = {}; P._chant = null; };
    const fresh = (m, race) => { newGame(); closePanel(); if (race) xiSet(race); wx = 'clear'; S.t = 30 * 1440 + 600; if (m) { gotoMap(m, 5, 5); } S.ents = S.ents.filter(e => e.k !== 'mon'); P.prof.zhufa.lv = 60; for (const i of ids.concat('zhuhuo', 'zhangdeng', 'zhufa_jingshui')) if (!knows(i)) learnSk(i, 'teach', ''); P.attr.xin = 10; P.attr.ling = 20; delete P.yc; EX_PICK = null; full(); };
    // 打鬥一次：唸完、生效
    const fight = (id, e) => { full(); castSpell(id, e); for (let i = 0; i < 8 && P._chant; i++) { P.hp = maxHp(); chantStep(); } };
    const field = (id, d) => { full(); castSpell(id); if (d) { if (!ok(EX_PICK, id + ' 沒進入選方向 ' + last(1))) return; exPickGo(d); } };
    const spot = (f) => { for (let y = 8; y < MH - 8; y++) for (let x = 8; x < MW - 8; x++) if (!entAt(x, y) && passable(x, y) && !elTown(x, y) && f(x, y)) { P.x = x; P.y = y; return true; } return false; };
    const clearRow = (x, y) => { for (let i = -3; i <= 4; i++) for (let j = -2; j <= 2; j++) if (!passMon(x + i, y + j) || OB[K(x + i, y + j)] || entAt(x + i, y + j) || elWater(K(x + i, y + j))) return false; return true; };
    const open = () => ok(spot((x, y) => clearRow(x, y)), '找不到空地 ' + mapId());
    const foe = (m, dx, dy) => { const e = spawnFoe(m, P.x + (dx || 1), P.y + (dy || 0)); e.aw = 1; e.hp = e.mhp = 999; e.bar = -900; e.guard = 0; return e; };
    const kill = () => { S.ents = S.ents.filter(e => e.k !== 'mon'); };
    const water = (n) => ok(spot((x, y) => { for (let i = 1; i <= n; i++) if (!elWater(K(x + i, y)) || OB[K(x + i, y)]) return false; return !elWater(K(x, y)); }), '找不到水邊 ' + mapId());
    // 只看術那一下：不讓時間往前走
    const still = (fn) => { const t0 = passTime; passTime = () => true; try { fn(); } finally { passTime = t0; } };

    /* 1. 舊術 */
    fresh('wild'); open(); let e = foe('wolf', 2);
    still(() => fight('zhuhuo', e)); ok(elHas(e, 'fire') && 999 - e.hp > 0, '祝火沒讓敵人著火 ' + last());
    const base = Math.max(1, Math.round(SP.zhuhuo.fx[0].base + spPower('zhuhuo') - FOE.wolf.armor / 2)); ok(999 - e.hp === base, `祝火傷害該是 ${base}，是 ${999 - e.hp}`);
    elOff(e); elAdd({ k: K(e.x, e.y), f: 'oil', u: S.t + 999 }); still(() => fight('zhuhuo', e)); ok((EL_AT.get(K(e.x, e.y)) || {}).f === 'fire', '祝火沒點著油'); S.elg = []; elIndex(); kill();
    P.lights = {}; ok(!xnTorch(), '沒光也算明火'); field('zhangdeng'); ok(P.light > S.t && xnTorch(), '掌燈祝沒算明火');
    fresh('wild'); water(1); elAdd({ k: K(P.x, P.y - 1), f: 'fire', u: S.t + 99 }); EL_NF = 1; P.el = { oil: 99 }; still(() => field('zhufa_jingshui')); ok((EL_AT.get(K(P.x, P.y - 1)) || {}).f !== 'fire' && !elHas(P, 'oil'), '淨水祝沒澆熄身邊的火、洗掉油 ' + last());
    { const D = YCM; ok(ids.length === 14, '新術不是 14 個'); ok(ids.every(i => SP[i].desc.includes('戰外') && SP[i].when.field && SP[i].when.combat), '有新術沒有戰外的用處'); ok(ids.every(i => !D[i].dmg || D[i].dmg[0] <= 9 * 1.1 && D[i].dmg[1] <= 1.1), '新術傷害超過祝火一成'); ok(ids.every(i => WB_ART[i]), '有新術沒圖'); }

    /* 2. 新術：打鬥中 */
    fresh('wild'); open(); const F = (id, m, dx) => { kill(); S.elg = []; elIndex(); delete P.yc; delete P.el; const q = foe(m || 'wolf', dx || 2); still(() => fight(id, q)); return q; };
    e = F('yc_yinhuo'); ok(elHas(e, 'fire') && e.hp < 999, '引火祝');
    e = F('yc_shuijian'); ok(elHas(e, 'wet') && e.hp < 999, '水箭祝');
    e = foe('wolf', 3); elOn(e, 'wet'); still(() => fight('yc_bingqiao', e)); ok(elHas(e, 'frz') && e.hp < 999, '冰橋祝打濕的沒凍住');
    kill(); foe('wolf'); P.el = { chill: 3 }; still(() => fight('yc_nuanshen')); elOn(P, 'ice'); ok(!P.el && ycmOn('icef'), '暖身祝');
    F('yc_wuyin'); { const d = dodgeChance(); P.yc.eva = 0; ok(Math.abs(d - dodgeChance() - .3) < 1e-9, '霧隱祝閃避'); }
    kill(); foe('wolf'); P.el = { fire: 3, wet: 5, oil: 5 }; P.poison = 3; still(() => fight('yc_jingshen')); ok(!P.el && !P.poison, '淨身祝');
    F('yc_huoxing'); elOn(P, 'fire', '測'); { const h = P.hp; elDmg(P, 5, 'fire', '測'); ok(!elHas(P, 'fire') && P.hp === h, '火行祝'); }
    e = F('yc_sanwu', 'wolf', 1); ok(mdist(e, P) === 2 && e.bar < -900, '散霧祝沒推開 ' + mdist(e, P));
    e = F('yc_dingfeng', 'wolf', 2); ok(e.bar === -950, '定風祝');
    e = F('yc_bingqiang', 'wolf', 3); { const w = [...EL_AT.values()].filter(c => c.f === 'wall'); ok(w.length === 3 && !passable(P.x + 1, P.y) && !passMon(P.x + 1, P.y, e), '冰牆祝沒立三格 ' + w.length);
      S.elg = []; elIndex(); e.x = P.x + 1; e.pi = FOE.wolf.pat.indexOf('atk'); e.charged = 0; const h = P.hp; foeAct(e); ok(P.hp === h && !ycmOn('block'), '冰牆沒擋下一擊 ' + last(2)); }
    e = F('yc_jikuo', 'qg_patrol'); ok(e.brk === 3 && e.sb, '機括祝沒破甲、失衡');
    e = F('yc_yinyu'); { const q = foe('wolf', 3); still(() => fight('yc_yinyu', e)); ok(elHas(e, 'wet') && elHas(q, 'wet'), '引雨祝沒淋濕旁邊的'); }
    e = F('yc_yinlei'); ok(elHas(e, 'shock') && e.hp < 995, '引雷祝');
    e = F('yc_tuichao', 'zz_toad'); { const a = 999 - e.hp, q = F('yc_tuichao'); ok(a > 999 - q.hp && e.sb, '退潮祝對水族沒多傷 ' + [a, 999 - q.hp]); }
    // 每個新術真的照時間走一遍不出錯
    for (const id of ids) { kill(); S.elg = []; elIndex(); delete P.yc; delete P.el; open(); fight(id, foe('wolf', 2)); ok(!S.over && P.cds[id] > 0, '走時間放不出 ' + id + ' ' + last(2)); } kill();

    /* 3. 戰外 */
    fresh('wild'); ok(spot((x, y) => elBurnable(K(x + 1, y)) && elBurnable(K(x + 2, y)) && elBurnable(K(x + 3, y)) && [1, 2, 3].every(i => passable(x + i, y) && !entAt(x + i, y))), '沒草地'); field('yc_yinhuo', [1, 0]); ok(EL_NF === 1, '戰外引火沒點著 ' + last());
    { const q0 = P.qi; field('yc_shuijian', [1, 0]); ok(EL_NF === 0, '戰外水箭沒澆熄 ' + last()); }
    addItem('waterskin', 1); fmS().skin = 0; field('yc_shuijian', [1, 0]); ok(fmS().skin === 2, '水箭沒灌滿水囊 ' + last());
    { const k = K(P.x + 2, P.y), pl = { m: mapId(), x: P.x + 2, y: P.y, crop: 'wheat', st: 'grow', wn: 0, till: 1, d0: gday(), grow: 0, own: 'own' }; pl.crop = Object.keys(FM_CROP)[0]; fmS().plots.push(pl); const W0 = fmWet; fmWet = (q) => q.wn > 0; field('yc_shuijian', [1, 0]); ok(pl.wn >= 1, '水箭沒澆田 ' + last()); pl.wn = 0; field('yc_yinyu'); ok(pl.wn >= 1, '引雨沒澆田 ' + last()); fmS().plots.pop(); fmWet = W0; }
    elAdd({ k: K(P.x + 1, P.y), f: 'fire', u: S.t + 60 }); field('yc_yinyu'); ok(EL_NF === 0, '引雨沒滅火');
    P.qi = 0; full(); P.cold = 60; P.el = { wet: 50 }; castSpell('yc_nuanshen'); ok(P.cold <= 22 && !elHas(P, 'wet') && ycmOn('warm'), '戰外暖身 ' + P.cold);
    { const c0 = coldRate; const x = P.yc.warm; S.t = S.t - S.t % 1440 + 60; S.t += 270 * 1440; P.yc.warm = S.t + 99; const a = coldRate(); P.yc.warm = 0; const z = coldRate(); ok(z > 0 ? Math.abs(a - z / 2) < 1e-9 : a === z, '暖身沒讓寒意減半 ' + [a, z]); }
    fresh('wild'); open(); field('yc_huoxing'); elAdd({ k: K(P.x + 1, P.y), f: 'fire', u: S.t + 60 }); { const h = P.hp; tryMove(1, 0); endTurn(); ok(P.hp >= h && !elHas(P, 'fire'), '火行走火裡受傷'); }
    fresh('wild'); open(); field('yc_wuyin'); e = foe('wolf', 4); ok(!notices(e), '霧隱沒躲過四格外的狼'); P.yc.mist = 0; ok(notices(e), '沒霧隱四格外的狼該看見'); kill();
    P.el = { oil: 9, wet: 9 }; P.poison = 2; mzSt().p = .5; field('yc_jingshen'); ok(!P.el && !P.poison && mzSt().p === 0, '戰外淨身');
    field('yc_dingfeng'); ok(SHL_TIME.windAt(S.t).level === 0 && ycmOn('wind'), '定風祝沒停風');
    field('yc_jikuo'); ok(trapDetP() === TR.detMax, '機括祝沒看穿陷阱');
    open(); field('yc_bingqiang', [1, 0]); ok([-1, 0, 1].every(i => !passable(P.x + 1, P.y + i)), '戰外冰牆 ' + last()); { const x = P.x; tryMove(1, 0); ok(P.x === x && /冰牆/.test(last(1)), '冰牆走得過去'); elHit(P.x + 1, P.y, 'fire', { by: P, skipP: 1 }); ok(!ycmIsWall(K(P.x + 1, P.y)), '火沒化掉冰牆');
      for (let i = 0; i < 12; i++) { full(); passTime(2, {}); } ok(![...EL_AT.values()].some(c => c.f === 'wall'), '冰牆 20 分鐘沒散'); }
    fresh('wild'); water(3); field('yc_bingqiao', [1, 0]); ok([1, 2, 3].every(i => passable(P.x + i, P.y)), '冰橋沒結冰 ' + last()); { const x = P.x; tryMove(1, 0); ok(P.x === x + 1 && !elHas(P, 'wet'), '冰橋走不過去'); }
    fresh('wild'); water(3); { const n0 = P.inv.reduce((s, i) => s + i.n, 0); field('yc_tuichao', [1, 0]); ok([1, 2, 3].every(i => passable(P.x + i, P.y)) && P.inv.reduce((s, i) => s + i.n, 0) > n0, '退潮沒退水、沒撿到 ' + last()); const n1 = P.inv.reduce((s, i) => s + i.n, 0); tryMove(1, 0); ok(!elHas(P, 'wet'), '退潮的灘上還濕'); elHit(P.x + 1, P.y, 'fire', { by: P }); ok(passable(P.x + 1, P.y), '火把灘地燒沒了');
      for (let i = 0; i < 34; i++) { full(); passTime(2, {}); } ok(!elList().some(c => c.eb) && passable(P.x, P.y), '潮沒漲回來，或人留在水裡'); ok(/漲了回來/.test(S.log.map(l => l.t).join()), '漲潮沒說');
      water(3); field('yc_tuichao', [1, 0]); ok(P.inv.reduce((s, i) => s + i.n, 0) === n1, '同一天撿了兩次海貨'); }
    fresh('wild'); water(2); { const c = () => P.inv.filter(i => /fish|banyu/.test(i.id)).reduce((s, i) => s + i.n, 0), n0 = c(); field('yc_yinlei', [1, 0]); ok(c() > n0, '引雷沒震到魚 ' + last()); ok(/明天/.test(spellWhy('yc_yinlei')), '引雷一天不只一次'); }
    { const q = P.qi = maxQi(); castSpell('yc_yinhuo'); EX_PICK = null; ok(P.qi === q, '取消選方向也扣了氣'); }

    /* 4. 場地 */
    fresh('wild'); open(); const dm = (id, w) => { wx = w; kill(); S.elg = []; elIndex(); delete P.yc; const q = foe('wolf', 2); q.mhp = 999; let d = 0; const H = elHit; elHit = () => ({}); still(() => fight(id, q)); d = 999 - q.hp; elHit = H; wx = 'clear'; return d; };
    P.prof.zhufa.lv = 100; { const a = dm('zhuhuo', 'clear'), z = dm('zhuhuo', 'rain'); ok(z < a, '雨天火沒變弱 ' + [a, z]); const c = dm('yc_yinlei', 'clear'), d = dm('yc_yinlei', 'rain'); ok(d > c, '雨天雷沒變強 ' + [c, d]); const f = dm('yc_bingqiao', 'clear'), g = dm('yc_bingqiao', 'snow'); ok(g > f, '雪天冰沒變強 ' + [f, g]); out.env = [a, z, c, d, f, g]; }
    { const X = xeAtMin; xeAtMin = () => 1; S.t += 60; const d0 = xeDens(); kill(); e = foe('wolf', 2); still(() => fight('zhuhuo', e)); ok(ycmOn('thin') && xeDens() < d0 * .6, '霧裡放火霧沒散 ' + [d0, xeDens()]); kill(); field('yc_sanwu'); ok(xeDens() < d0 * .2, '散霧祝霧沒散'); xeAtMin = X; }
    { water(3); kill(); const [a, z] = [spawnFoe('wolf', P.x + 1, P.y), spawnFoe('wolf', P.x + 3, P.y)]; for (const q of [a, z]) { q.hp = q.mhp = 999; q.bar = -900; } still(() => fight('yc_yinlei', a)); ok(z.hp < 999, '雷在水裡沒傳開'); kill(); }

    /* 5. 四張符 */
    fresh('wild'); open(); const fu = (k) => { addItem('yc_fu_' + k, 2); useFu(invPick('yc_fu_' + k)); ok(P.yc.fu[k] === 1 && countItem('yc_fu_' + k) === 1, '貼不上 ' + k); useFu(invPick('yc_fu_' + k)); ok(countItem('yc_fu_' + k) === 1, '同一張貼了兩次 ' + k); };
    fu('fire'); elOn(P, 'fire', '測'); ok(!elHas(P, 'fire') && !P.yc.fu.fire && ycmOn('fire'), '避火符');
    fu('water'); elOn(P, 'wet'); ok(!elHas(P, 'wet') && !P.yc.fu.water && ycmOn('dry'), '止水符');
    fu('thunder'); e = foe('wolf', 2); { const h = P.hp; elOn(P, 'shock', '測', { pow: 8 }); ok(P.hp === h && e.hp <= 991 && !P.yc.fu.thunder, '引雷符 ' + [P.hp - h, e.hp]); } kill();
    fu('mist'); ok(P.yc.fu.mist === 1, '辟霧符平地就用掉了'); { const M = miasmaAt; miasmaAt = () => 2; for (let i = 0; i < 20; i++) { full(); passTime(2, {}); } ok(!P.yc.fu.mist && ycmOn('clear') && mzSt().p === 0, '辟霧符沒擋瘴氣 ' + mzSt().p); P.yc.clear = 0; for (let i = 0; i < 5; i++) { full(); passTime(2, {}); } ok(mzSt().p > 0, '沒符時瘴氣該累積'); miasmaAt = M; }
    refreshHUD(); P.yc.fu.fire = 1; P.yc.warm = S.t + 60; ok(/避火符/.test(combatTags()) && /暖身/.test(combatTags()) && TIPS.yc('warm') && TIPS.ycfu('fire'), '狀態牌沒有');
    for (const k in YCM_FU) { const id = 'yc_fu_' + k, R = CK.fu.recipes.find(x => x.out === id); ok(FU_SHOP.some(x => x[0] === id) && R, '符沒得買、沒符譜 ' + id); learned().push(R.id); for (const m in R.mats) addItem(m, R.mats[m]); addItem('ink', 1); const c = craftNew('fu', 'hy_shrine'); craftFill(c, R.id); const pl = craftPlan(c); ok(pl.out && !pl.why.length, `${id} 畫不成 ` + JSON.stringify([pl.out, pl.why])); }

    /* 6. 學：條件、學費 */
    newGame(); closePanel(); P.gold = 999; P.prof.zhufa.lv = 60; out.teach = [];
    for (const id of ids) { const t = SKT[id].teach[0]; ok(DEF[t.who], '沒這個師父 ' + t.who); const w = t.why(); out.teach.push(`${YCM[id].n} ${DEF[t.who].n} ${t.fee} ${w}`); ok(w || t.take, id + ' 沒有條件'); }
    ok(SKT.yc_yinhuo.teach[0].fee === 16, '人族學費沒打八折 ' + SKT.yc_yinhuo.teach[0].fee); xiSet('yanhuo'); ok(SKT.yc_yinhuo.teach[0].fee === 14 && ycmQi('yc_yinhuo') === .8 && ycmQi('zhuhuo') === .8 && ycmQi('yc_bingqiao') === 1, '厭火學費、耗氣 ' + [SKT.yc_yinhuo.teach[0].fee, spCost('yc_yinhuo')]);
    gotoMap('yanzhou', 5, 5); { const m = S.ents.find(q => q.def === 'yzu_taihuo'); P.x = m.x; P.y = m.y + 1; ok(/聲望 5/.test(wcTeach(m, 'yc_yinhuo')) && !knows('yc_yinhuo'), '聲望不夠也教'); facRep('yanzhu', 6, '測'); const g = P.gold; ok(wcTeach(m, 'yc_yinhuo') === '' && knows('yc_yinhuo') && P.gold === g - 14, '學不到引火祝 ' + last()); }
    gotoMap('heishui', 5, 5); { const m = S.ents.find(q => q.def === 'hs2_herb'); P.x = m.x; P.y = m.y + 1; S.t += 1440; ok(wcTeach(m, 'yc_shuijian') !== '', '沒帶草也教水箭'); const it = Object.keys(YCM.yc_shuijian.take)[0]; ok(ITEMS[it], '要交的東西不存在 ' + it); addItem(it, 3); ok(wcTeach(m, 'yc_shuijian') === '' && countItem(it) === 0, '交了草學不到水箭 ' + last()); }
    for (const r of XI_IDS) ok(Object.keys(RACES[r].m).some(k => /^yc_/.test(k)), '這一族跟術沒有關係 ' + r);
    xiSet('fox'); knows('yc_wuyin'); still(() => { P.yc = {}; YCM_GO.yc_wuyin(); }); ok(P.yc.mist - S.t === 45, '狐民霧隱沒久五成');

    /* 7. 怪對相剋的術 */
    fresh('wild'); open(); const CT = { fire: 'yc_shuijian', ice: 'yc_yinhuo', water: 'yc_yinlei', thunder: 'yc_dingfeng' }; let br = 0, fear = 0;
    for (const m in XN_FOE) {
      const id = CT[XN_FOE[m].el]; kill(); S.elg = []; elIndex(); delete P.el; e = foe(m, 2); e.charged = 'spell'; e.xnW = 1; e.xnC = [K(P.x, P.y)]; still(() => fight(id, e)); if (!e.charged && !e.xnW) br++; else fail.push(m + ' 沒破招');
      kill(); e = foe(m, 2); still(() => fight(id, e)); if (e.ycT > S.t && e.bar <= -930) fear++; else fail.push(m + ' 沒怕');
      const z = e.ycT; e.ycT = 0; ycmCounter(e, XN_FOE[m].el); ok(!e.ycT, m + ' 怕自己的元素');
    }
    out.ctr = [br, fear]; kill();

    // 各地祝法學六個，心志只長四點
    newGame(); closePanel(); { const A = PROF[SKT[ids[0]].prof].attr, a0 = P.attr[A]; for (const i of ids.slice(0, 6)) learnSk(i, 'teach'); ok(P.attr[A] === a0 + 4, '各地祝法學六個，心志該只長四點：' + (P.attr[A] - a0)); }
    /* 8. 孩子、寵物 */
    newGame(); closePanel(); { const kid = S.ents.find(q => childIs(q) && !q.dead); ok(kid, '找不到孩子'); const h = kid.hp; for (const id of ids.concat('zhuhuo')) spellFx(id, kid); for (const el of ['fire', 'ice', 'water', 'thunder']) elHit(kid.x, kid.y, el, { by: P }); ok(kid.hp === h && !kid.el && !kid.brk && !(kid.bar < 0), '孩子受了影響'); }
    ok(!S.ents.some(q => q.k === 'pet'), '寵物進了 S.ents（元素會碰到）');

    /* 9. 存讀檔、舊存檔 */
    fresh('wild'); open(); field('yc_bingqiang', [1, 0]); ycmSet('warm', 60); const js = serialize(); newGame(); out.js = js.length;
    const o = JSON.parse(js); ok(o.player.yc.warm > 0 && o.elg.some(c => c.f === 'wall'), '存檔沒帶');
    delete o.player.yc; for (const i of ids) { delete o.player.sk[i]; } out.old = JSON.stringify(o); return { fail, out };
  }).catch(e => ({ fail: ['測試中途丟錯 ' + e.message.slice(0, 600)], out: {} }));
  fails.push(...r.fail); const old = r.out.old; delete r.out.old; console.log(JSON.stringify(r.out, null, 1));
  if (old) { const m = await p.evaluate((js) => { const f = Object.keys(window).length; try { if (!loadState(js)) return '讀不進來'; passTime(4, {}); refreshHUD(); return S.over || !P ? '壞了' : combatTags() !== undefined && !P.yc ? '' : 'yc 自己冒出來'; } catch (e) { return e.message; } }, old); if (m) fails.push('舊存檔 ' + m); }
  // forbid.js 不准動：跟這一批開工時一樣
  { const cr = require('crypto'), h = cr.createHash('md5').update(require('fs').readFileSync(require('path').resolve(__dirname, '../js/forbid.js'))).digest('hex'); if (h !== 'c8fb70f5eac43491ca70652213e1ef42') fails.push('forbid.js 改過了 ' + h); }
  // 實走：技能列按冰橋祝 → 方向鍵 → 走過去
  const g = await p.evaluate(() => {
    newGame(); closePanel(); SHL_TIME.weatherHere = () => 'clear'; S.t = 30 * 1440 + 600; S.ents = S.ents.filter(e => e.k !== 'mon'); P.prof.zhufa.lv = 30; learnSk('yc_bingqiao', 'teach', ''); P.qi = maxQi(); P.bar = ['sp:yc_bingqiao'];
    for (let y = 8; y < MH - 8; y++) for (let x = 8; x < MW - 8; x++) if (passable(x, y) && !elWater(K(x, y)) && !entAt(x, y) && [1, 2, 3].every(i => elWater(K(x + i, y)) && !OB[K(x + i, y)])) { P.x = x; P.y = y; refreshHUD(); return [x, y]; } return null;
  });
  if (!g) fails.push('實走找不到河'); else {
    await p.waitForTimeout(500); await p.keyboard.press('1'); await p.waitForTimeout(300); if (!(await p.evaluate(() => !!EX_PICK && /方向/.test(hintText())))) fails.push('按 1 沒進入選方向');
    await p.keyboard.press('ArrowRight'); await p.waitForTimeout(500); if (SHOT) await p.screenshot({ path: SHOT + '/walk.png' });
    for (let i = 0; i < 3; i++) { await p.keyboard.press('ArrowRight'); await p.waitForTimeout(260); }
    const x = await p.evaluate(() => [P.x, P.y, (elCell(K(P.x, P.y)) || {}).f]); if (x[0] < g[0] + 2 || x[2] !== 'ice') fails.push('按鍵走不過冰橋 ' + g + ' → ' + x);
  }
  fails.push(...errs); await b.close();
  if (fails.length) { console.log('FAIL ' + fails.length + '\n' + fails.join('\n')); process.exit(1); }
  console.log('OK magic2');
})();
