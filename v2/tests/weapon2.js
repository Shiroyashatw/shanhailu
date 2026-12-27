// V2-9Q 兵器加深：十二式的特性、三十一把新兵器登記完整、淬紋（有核沒核）、十二組紋配式、抹刃、冰矢雷矢、孩子與鎮上、舊存檔、紅線文字
// 用法：node v2/tests/weapon2.js
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } }), errs = [];
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; const M = Math.random; window.RF = null; Math.random = () => (window.RF ? window.RF() : M()); });
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && P);
  const r = await p.evaluate(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    newGame(); closePanel(); S.t = 3 * 1440 + 600; SHL_TIME._force({ wx: 'clear' }); P.gold = 99999; for (const a in P.attr) P.attr[a] = 14; P.attr.shen = 10;
    gotoMap('wild', 40, 40);
    // 找一塊乾的空地（四周三格走得過、沒水）
    find: for (let y = 12; y < MH - 12; y++) for (let x = 12; x < MW - 12; x++) { let good = !elTown(x, y); for (let j = -3; j <= 3 && good; j++) for (let i = -9; i <= 9; i++) if (!passable(x + i, y + j) || elWater(K(x + i, y + j)) || OB[K(x + i, y + j)]) { good = false; break; } if (good) { P.x = x; P.y = y; break find; } }
    const HOME = [P.x, P.y]; let W = weaponDmg, HC = hitChance, CC = 1; weaponDmg = () => [100, 100]; hitChance = () => 1;
    const ofSt = (st) => Object.keys(YQ_T).find(id => yqStOf(id) === st);
    const wear = (id, el, v) => { for (const s of EQ_SLOTS) P.eq[s] = null; P.eqa = {}; P.eqq = {}; delete P.yqEdge; delete P.yqLd; P.eq.main = id; P.inv = []; if (id) { const af = el ? [['yq_w_' + el, v || 18]] : undefined; P.inv.push(Object.assign({ id, n: 1 }, af && { af })); if (af) P.eqa.main = af.map(a => a.slice()); } };
    const foe = (dx, dy, mon) => { const e = spawnFoe(mon || 'wolf', HOME[0] + (dx === undefined ? 1 : dx), HOME[1] + (dy || 0)); e.hp = e.mhp = 1e6; e.aw = 1; return e; };
    const clear = () => { S.ents = []; [P.x, P.y] = HOME; P.el = null; P.hp = maxHp(); P.fat = 0; P.sat = 100; P.next = 0; P.defend = 0; S.elg = []; elIndex(); };
    const hit = (e, o) => strike(e, Object.assign({ mult: 1, label: '普攻', sure: true, noArmor: true, crit: -9 }, o));
    const fix = (x) => { RF = () => x; }, free = () => { RF = null; };
    // 沒有新隨機的「一定中」：0 是最小、.999 是最大
    const A = foeArmor;

    // 1. 十二式：各一項
    ok(Object.keys(YQ_ST).length === 12 && ['dao', 'qiang', 'fu', 'gong'].every(t => Object.values(YQ_ST).filter(s => s[0] === t).length === 3), '不是四類各三式');
    ok(Object.keys(ITEMS).filter(id => ITEMS[id].wtype).every(id => YQ_ST[yqStOf(id)][0] === ITEMS[id].wtype), '有兵器歸錯類');
    const PT = passTime, tkOf = (fn) => { const f0 = worldStep; let t = 0; worldStep = (k) => { t += k; }; try { fn(); } finally { worldStep = f0; } return t; };
    const swing = (id) => { clear(); wear(id); const e = foe(); return tkOf(() => { playerAttack(e); endTurn(); }); };
    out.w = [swing(ofSt('dr')), swing(ofSt('cd'))]; ok(Math.abs(out.w[0] / out.w[1] - .85) < .02, '短刃後搖 ' + out.w);
    { clear(); wear(ofSt('cd')); const e = foe(); fix(0); hit(e); free(); ok(e.bleed === 3, '長刀沒流血'); }
    { clear(); wear(ofSt('jn')); const e = foe(); let n = 0; fix(.14); if (hit(e, { crit: 0 }) > 110) n = 1; wear(ofSt('cd')); const m = hit(e, { crit: 0 }) > 110; free(); ok(n && !m, '劍會心沒有比較高');
      wear(ofSt('jn')); const e2 = foe(-1); e2.pi = 0; P.defend = 1; const hp = P.hp; fix(.2); foeAct(e2); ok(P.hp === hp && e2.sb, '劍沒架開'); P.defend = 0; free(); }
    { clear(); wear(ofSt('qi')); const a = foe(1), z = foe(2), side = foe(1, 1); free(); fix(.5); hit(a, { crit: -9 }); free(); ok(1e6 - z.hp > 40 && 1e6 - z.hp < 60 && side.hp === 1e6, '槍刺穿 ' + (1e6 - z.hp)); }
    { clear(); wear(ofSt('ji')); const a = foe(1), u = foe(1, -1), d = foe(1, 1), z = foe(2); fix(.5); hit(a); free(); ok(1e6 - u.hp > 30 && 1e6 - d.hp > 30 && z.hp === 1e6, '戟橫掃 ' + [1e6 - u.hp, 1e6 - d.hp]); }
    { clear(); wear(ofSt('gu')); const e = foe(); e.bar = 50; fix(0); hit(e); free(); ok(e.bar < 0 && !e.bleed, '棍沒打失衡或見了血'); }
    { clear(); wear(ofSt('ax')); const e = foe(); fix(0); hit(e); free(); ok(e.brk === 3, '斧沒破甲'); fix(.5); ok(hit(e) === 120, '破了甲沒有更痛'); free(); }
    { clear(); wear(ofSt('ch')); const e = foe(); e.el = { frz: 2 }; fix(.5); const d = hit(e); free(); ok(d === Math.round(100 * 1.5 * 1.3), '錘打凍住 ' + d); const f = foe(-1); f.bar = 50; fix(0); hit(f); free(); ok(f.bar < 0, '錘沒打失衡'); }
    { clear(); wear(ofSt('pk')); fix(.5); const h = hit(foe(1, 0, 'kl_guard' in FOE ? 'kl_guard' : Object.keys(FOE).find(m => FOE[m].armor >= 6)), {}), s = hit(foe(-1)); free(); ok(h === 130 && s === 100, '鐧打帶甲 ' + [h, s]); }
    const shoot = (id) => { clear(); wear(id); const e = foe(4); return tkOf(() => playerShoot(e)); }; out.b = [shoot(ofSt('hb')), shoot(ofSt('lb'))]; ok(Math.abs(out.b[0] / out.b[1] - .9) < .02, '獵弓後搖 ' + out.b);
    { clear(); wear(ofSt('lb')); const e = foe(8); ok(foesInReach().includes(e), '長弓射不到八格'); wear(ofSt('hb')); ok(!foesInReach().includes(e), '獵弓也射到八格'); }
    { clear(); wear(ofSt('xb')); const e = foe(4), h0 = e.hp; fix(.5); playerShoot(e); const d = h0 - e.hp, h1 = e.hp; ok(P.yqLd, '射完沒有要上弦'); playerShoot(e); ok(e.hp === h1 && !P.yqLd, '沒上弦就射得出去'); playerShoot(e); ok(e.hp < h1 && d > 150, '弩一箭 ' + d); ok(P.yqLd, '第二箭後'); idleTurn(); ok(!P.yqLd, '別的手沒順便上弦'); free(); }

    // 2. 新兵器：圖示、價、重、描述、名字、哪裡得到；每式四階；不超過 8X
    weaponDmg = W; ok(YQ_W.length === 31, '件數 ' + YQ_W.length); const NM = Object.keys(ITEMS).map(id => ITEMS[id].n);
    for (const [id, n, st, tier, dmg, two, , , sh, mats] of YQ_W) {
      const I = ITEMS[id]; ok(I && I.v > 0 && I.w > 0 && I.desc && I.desc.length <= 24 && n.length <= 5 && NM.filter(x => x === n).length === 1 && SHL_DATA.BASES[id], `登記不全 ${n} ${I.desc.length}`);
      ok(ICON_FIX[id] && ICON_FIX[id]().width === 16 && itemIconURL(id).length > 200, '沒圖示 ' + n); ok(PL_MAIN[id] && CH_HAND[PL_MAIN[id][0]], '手上沒樣子 ' + n);
      const R = CK.duan.recipes.find(x => x.outItem === id), s = SHOPS[sh].stock.find(x => x[0] === id); ok(mats ? R && R.src.at === sh && !s : s && s[2] >= I.v * .6 && !R, '沒有來源 ' + n);
      if (R) { const c = craftNew('duan', sh), S0 = craftStation; craftStation = () => Object.assign({}, CK.duan.stations.find(q => q.id === 'forge'), { why: '' }); P.inv = []; for (const k in mats) addItem(k, mats[k]); craftFill(c, R.id); const q = craftPlan(c); ok(!q.why.length && q.out === id, `${n}打不出來 ${q.why}`); craftStation = S0; }
    }
    // 弩射完要一手上弦，傷害本來就高（第 50 批銅臂弩 11–15），不比
    const avg = (id) => (ITEMS[id].dmg[0] + ITEMS[id].dmg[1]) / 2, two = (id) => !!ITEMS[id].two;
    for (const t in YQ_DEF) for (const h of [false, true]) { const X = Object.keys(ITEMS).filter(id => /^xx_/.test(id) && ITEMS[id].wtype === t && two(id) === h); if (X.length) ok(Object.keys(YQ_T).filter(id => ITEMS[id].wtype === t && two(id) === h && ITEMS[id].yq !== 'xb').every(id => avg(id) <= Math.max(...X.map(avg))), '新兵器超過 8X ' + t + h); }
    const T8 = (id) => (/^xx_/.test(id) ? 4 : YQ_T[id] || ({ blade_rust: 1, blade_short: 2, saber: 3, spear: 2, hyn_spear: 3, zy_hook: 2, xk_stick: 1, xs_branch: 1, hammer: 2, axe2h: 3, bow: 2, m2_bow: 2, gy2_bow: 3, qg_xbow: 2, zb_nu: 3 }[id] || 0));
    for (const st in YQ_ST) { const T = new Set(Object.keys(ITEMS).filter(id => ITEMS[id].wtype && yqStOf(id) === st).map(T8)); ok([1, 2, 3, 4].every(t => T.has(t)), `${YQ_ST[st][1]}缺階 ${[...T]}`); }
    ok(!craftTeachable(craftNew('duan', 'zb_armor')).some(R => /^p_yq_/.test(R.id) && R.src.at !== 'zb_armor'), '別家的圖樣也教');

    // 3. 淬紋：沒核、有核；疊著的分一件；改紋換掉；提示框、圖示、名字
    const ST0 = craftStation; craftStation = () => ({ why: '' }); clear();
    for (const k in YQ_EL) {
      const core = YQ_EL[k][2], had = ITEMS[core]; delete ITEMS[core]; wear('saber'); P.inv[0].n = 3; P.eqa.main = undefined;
      ok(yqCuiDo('hy_smith', k).startsWith('缺'), '沒料也淬得成 ' + k); for (const id in YQ_EL[k][3]) addItem(id, YQ_EL[k][3][id]);
      const why = yqCuiDo('hy_smith', k); ok(!why && yqEl() === k && yqV() === yqVal(k), `沒核淬 ${k} ${why}`); ok(Object.keys(YQ_EL[k][3]).every(id => !countItem(id)), '料沒扣 ' + k);
      const it = P.inv.find(x => x.af); ok(it && it.n === 1 && countItem('saber') === 3 && P.eq.main === 'saber', '疊著的沒分開'); fixEq(); ok(P.eq.main === 'saber', '淬完掉了裝備');
      ok(itemTipHTML(it).includes(YQ_EL[k][0]) && yqMark(it).includes('yqm') && afName(it) === '長刀', '提示或圖示沒有 ' + k); ok(/<span class="afl">長刀・/.test(gbarHTML(it)) && /潮紋配長刀/.test(gbarHTML(it)) === (k === 'water'), '背包說明區沒寫式 ' + k);
      ITEMS[core] = ITEMS[core] || { n: '核', v: 30, w: 0, t: 'mat', ic: 'ex_po' }; addItem(core, 1); const w2 = yqCuiDo('hy_smith', k); ok(!w2 && yqV() === yqVal(k, 1) && !countItem(core) && P.eqa.main.filter(a => /^yq_w_/.test(a[0])).length === 1, `有核淬 ${k} ${w2}`);
      if (!had) delete ITEMS[core]; else ITEMS[core] = had;
    }
    craftStation = ST0; { const n0 = afName({ id: 'saber', n: 1, q: 'rare', af: [['acc', 5]] }); ok(afName({ id: 'saber', n: 1, q: 'rare', af: [['acc', 5], ['yq_w_fire', 18]] }) === n0, '淬了紋稀有的名字變了'); }
    for (let i = 0; i < 800; i++) if (afRoll('saber', 'rare').some(a => /^yq_w_/.test(a[0]))) { fail.push('紋被當成詞綴擲出來'); break; }
    ok(/^\n<span class="afl">長刀・/.test(afTip({ id: 'saber', n: 1 })), '式不在提示框第一行');
    // 四紋上狀態；不吃的白淬；怕的更痛
    weaponDmg = () => [100, 100]; const EF = EL_FOE.wolf;
    for (const [k, st] of [['fire', 'burn'], ['ice', 'chill'], ['thunder', 'shock'], ['water', 'wet']]) {
      clear(); wear('saber', k); const e = foe(); fix(.16); const d0 = hit(e); free(); ok(elHas(e, st), `${k}紋沒上${st}`); ok(d0 === 100, '紋改了沒關係的傷害');
      elFoeAdd('wolf', { immune: [k] }); const f = foe(-1); fix(.16); hit(f); free(); ok(!f.el, '不吃的也上了 ' + k); ok(/沒用/.test(exFoeTip(f)), '提示沒說不吃');
      elFoeAdd('wolf', { weak: [k] }); const g = foe(-2); g.x = HOME[0]; g.y = HOME[1] + 1; fix(.5); const d = hit(g); free(); ok(d === 115, '怕的沒有更痛 ' + d); ok(/更痛/.test(exFoeTip(g)), '提示沒說怕');
      if (EF) EL_FOE.wolf = EF; else delete EL_FOE.wolf;
    }

    // 4. 紋配式：十二組各一項
    const set = (st, el) => { clear(); wear(ofSt(st), el); }; ok(Object.keys(YQ_CB).length === 12, '紋配式');
    { set('dr', 'ice'); const e = foe(); e.el = { chill: 3 }; fix(.15); const d = hit(e, { crit: 0 }); e.el = null; const z = hit(e, { crit: 0 }); free(); ok(d === 160 && z === 100, '短刃配霜 ' + [d, z]); }
    { set('cd', 'water'); const e = foe(); fix(.25); hit(e); ok(!e.bleed, '乾的也加倍'); elOn(e, 'wet', P); hit(e); free(); ok(e.bleed === 3, '長刀配潮'); }
    { set('jn', 'thunder'); const e = foe(); e.pi = 0; P.defend = 1; fix(.2); foeAct(e); free(); ok(elHas(e, 'shock'), '劍配雷'); }
    { set('qi', 'thunder'); const a = foe(1), z = foe(1, 1); elOn(a, 'wet', P); elOn(z, 'wet', P); fix(.9); hit(a); free(); ok(elHas(a, 'shock') && elHas(z, 'shock'), '槍配雷'); }
    { set('ji', 'fire'); const a = foe(1), z = foe(1, 1); fix(.16); hit(a); free(); ok(elHas(z, 'burn'), '戟配火'); }
    { set('gu', 'water'); const e = foe(); e.bar = 50; fix(.25); hit(e); ok(e.bar === 50, '乾的也滑'); elOn(e, 'wet', P); hit(e); free(); ok(e.bar < 0, '棍配潮'); }
    { set('ax', 'fire'); const e = foe(); e.el = { burn: 3 }; fix(.4); hit(e); free(); ok(e.brk === 3, '斧配火'); }
    { set('ch', 'ice'); const a = foe(1), z = foe(2); a.el = { frz: 2 }; fix(.5); hit(a); free(); ok(z.hp < 1e6 && !elHas(a, 'frz'), '錘配霜'); }
    { set('pk', 'thunder'); const e = foe(1, 0, 'xx' && Object.keys(FOE).find(m => FOE[m].armor >= 6 && !(EL_FOE[m] || { immune: [] }).immune.includes('thunder'))); fix(.3); hit(e); free(); ok(elHas(e, 'shock'), '鐧配雷'); }
    { set('hb', 'fire'); ok(exArrowOn(), '獵弓配火沒有火矢'); const e = foe(3); exArrowUse(); ok(elHas(e, 'fire') || elHas(e, 'burn') || e.hp < 1e6, '火矢沒射'); ok(!P.exArrow && !countItem('ex_oil'), '獵弓配火耗了油'); }
    { set('lb', 'ice'); const e = foe(5); fix(.9); hit(e, { label: '一箭' }); free(); ok(elHas(e, 'chill'), '長弓配霜'); }
    { set('xb', 'water'); const e = foe(4, 0, Object.keys(FOE).find(m => FOE[m].armor >= 9)); fix(.5); const d = hit(e, { label: '一箭', noArmor: false }); e.el = { wet: 60 }; const z = hit(e, { label: '一箭', noArmor: false }); free(); ok(d < 160 && z === Math.round(160 * 1.198), '弩配潮 ' + [d, z]); }

    // 5. 抹刃四種：幾下就沒；換兵器不算；弓不能抹。兵器上的火不點地、抹了油的才點
    const grass = () => { for (let y = 4; y < MH - 4; y++) for (let x = 4; x < MW - 4; x++) if (elBurnable(K(x, y)) && elBurnable(K(x + 1, y)) && passable(x, y) && passable(x + 1, y) && !elTown(x, y)) return [x, y]; };
    for (const [id, st] of [['ex_oil', 'fire'], ['ex_po', 'chill'], ['ex_fu_thunder', 'shock'], ['waterskin', 'wet']]) {
      clear(); wear('saber'); const e = foe(); addItem(id, 1); if (id === 'waterskin') fmS().skin = 2; ok(itemActs({ id }).some(a => a[0] === 'yq_mo'), '背包沒有抹刃 ' + id);
      ok(yqSmear(id), '抹不上 ' + id); const n = P.yqEdge.n; ok(id === 'waterskin' ? fmS().skin === 1 : !countItem(id), '沒扣 ' + id); e.el = null; hit(e); ok(elHas(e, st), `${id} 抹了沒上 ${JSON.stringify(e.el)}`); for (let i = 1; i < n; i++) hit(e); ok(!P.yqEdge, '用不完 ' + id);
    }
    { clear(); wear('bow'); addItem('ex_oil', 1); ok(!yqSmear('ex_oil') && countItem('ex_oil') === 1, '弓也抹得上'); }
    { clear(); const [gx, gy] = grass(); wear('saber', 'fire', 100); P.x = gx; P.y = gy; const e = foe(); e.x = gx + 1; e.y = gy; for (let i = 0; i < 20; i++) hit(e); ok(!(S.elg || []).length && elHas(e, 'burn'), '火紋點著了地'); P.yqEdge = { w: 'saber', k: 'fire', n: 5 }; hit(e); ok((S.elg || []).some(c => c.f === 'fire'), '抹油沒點著地'); }

    // 6. 冰矢、雷矢；換箭；舊的火矢照舊
    { clear(); wear('bow'); addItem('ex_po', 1); ok(exArrowOn() && exArrowView().name === '冰矢', '冰矢沒出來'); let e = foe(3); exArrowUse(); ok(elHas(e, 'chill') && !countItem('ex_po') && P.yqArN.ice === 2, '冰矢');
      clear(); addItem('ex_fu_thunder', 1); yqArSwap(); ok(exArrowView().name === '雷矢', '換箭 ' + exArrowView().name); e = foe(3); const h = e.hp; exArrowUse(); ok(e.hp < h && P.yqArN.thunder === 2, '雷矢'); delete P.yqArN; P.yqAr = undefined;
      clear(); addItem('ex_oil', 1); ok(exArrows() === 3 && exArrowView().name === '火矢', '火矢'); e = foe(3); exArrowUse(); ok(exArrows() === 2, '火矢枝數'); delete P.exArrow; }

    // 7. 掉落照區偏重；地城的換成新兵器、傳奇不換
    { const cnt = (m) => { gotoMap(m, 5, 5); const c = {}; for (let i = 0; i < 2500; i++) { const it = eqRoll({ id: 'saber', n: 1, q: 'rare' }); for (const [k] of it.af || []) { const el = Object.keys(YQ_AFK).find(q => YQ_AFK[q].includes(k)); if (el) c[el] = (c[el] || 0) + 1; } } return c; };
      out.reg = { zhenbei: cnt('zhenbei'), yanzhou: cnt('yanzhou') }; const top = (c) => Object.keys(c).sort((a, z) => c[z] - c[a])[0]; ok(top(out.reg.zhenbei) === 'ice' && top(out.reg.yanzhou) === 'fire', '區的偏重 ' + JSON.stringify(out.reg)); gotoMap('wild', ...HOME);
      let n = 0; for (let i = 0; i < 300; i++) { const it = eqRoll({ id: 'blade_short', n: 1 }, 1); if (YQ_T[it.id]) n++; ok(eqRoll({ id: 'saber', n: 1, q: 'legend' }, 1).id === 'saber', '傳奇被換掉'); } ok(n > 150 && n < 270, '地城換新兵器 ' + n); }
    { clear(); fix(0); const e = foe(1, 0, Object.keys(FOE).find(m => /匪/.test(FOE[m].name) && !FOE[m].beast)); e.inv = []; for (const f of KILL_HOOKS) if (/yqArmed/.test(f)) f(e); free(); ok(e.inv.some(i => YQ_T[i.id]), '帶兵器的人沒掉'); }

    // 8. 孩子碰不到；鎮上用火紋不算放火
    { newGame(); closePanel(); S.t = 3 * 1440 + 600; gotoMap('wild', 100, 40); const kid = S.ents.find(e => e.k === 'npc' && isKid(e)); ok(kid, '鎮上沒有孩子'); if (kid) { wear('saber', 'fire', 100); const h = kid.hp; for (const k in YQ_EL) yqPut(kid, k); ok(!kid.el && kid.hp === h && !yqTgtOk(kid), '孩子被波及'); } 
      const w0 = JSON.stringify(P.wanted), ars = EL_ARSON; let cr = []; const C0 = crime; crime = function (k) { cr.push(k); return C0.apply(this, arguments); };
      let spot = null; for (let y = 0; y < MH && !spot; y++) for (let x = 0; x < MW - 1; x++) if (elTown(x, y) && elBurnable(K(x + 1, y)) && passable(x, y) && passable(x + 1, y) && !entAt(x, y) && !entAt(x + 1, y)) { spot = [x, y]; break; }
      ok(spot, '鎮上沒有草'); if (spot) { S.ents = S.ents.filter(e => mdist(e, { x: spot[0], y: spot[1] }) > 3); [P.x, P.y] = spot; const e = foe(); e.x = spot[0] + 1; e.y = spot[1]; for (let i = 0; i < 15; i++) hit(e); passTime(2, {}); ok(!cr.includes('el_arson') && !(S.elg || []).some(c => c.f === 'fire') && EL_ARSON === ars, '鎮上火紋算了放火 ' + cr); } crime = C0; }

    // 9. 舊存檔：沒有新欄位的照舊；淬過的存得住
    { clear(); wear('blade_short'); for (const k of Object.keys(P)) if (/^yq/.test(k)) delete P[k]; delete P.eqa; const o = JSON.parse(JSON.stringify(S)); weaponDmg = W; const d = weaponDmg().join(); ok(yqSt() === 'dr' && !yqEl() && !yqEdge() && plook().hand !== undefined | 1, '舊檔'); P.stance = 1; ok(plook().hand === 'sword', '舊短刃的樣子 ' + plook().hand);
      wear('saber', 'ice'); ok(plook().hand === 'saber_ice', '刃光 ' + plook().hand); ok(plook() === plook(), '每次都重算'); const it = JSON.parse(JSON.stringify(P.inv[0])); ok(it.af[0][0] === 'yq_w_ice' && ixOf(it).af, '存不住'); P.stance = 0; out.d = d; }

    // 10. 紅線文字、字數
    const TX = YQ_W.map(x => x[1] + x[11]).concat(Object.values(YQ_ST).map(x => x[1] + x[2]), Object.values(YQ_CB).map(x => x[1]), Object.values(YQ_AR).flat());
    ok(!TX.some(t => /孩|童|嬰|焦|屍塊|斷肢|血肉|剝皮|販|拐|娼|妓|裸/.test(t)), '紅線文字'); ok(Object.values(YQ_ST).every(x => x[2].length <= 17) && Object.values(YQ_CB).every(x => x[1].length <= 17), '特性太長');
    weaponDmg = W; hitChance = HC; return { fail, out };
  });
  // 真的從背包、技能列、打造面板按得到
  const u = await p.evaluate(() => {
    const f = [], ok = (c, m) => { if (!c) f.push(m); }; newGame(); closePanel(); P.gold = 500; addItem('saber', 1); equip('saber'); addItem('ex_oil', 3);
    const d = DEF.np_shigan; S.t = 4 * 1440 + 600; gotoMap('wild', d.pos[0], d.pos[1] + 1); const e = S.ents.find(x => x.def === 'np_shigan'); e.x = d.pos[0]; e.y = d.pos[1]; e.st = 'n';
    ok(talkOpts(e, 0).some(o => o.act === 'yq_cui'), '石敢沒有「淬紋」'); craftPanel('duan', 'hy_smith'); const b = document.querySelector('[data-act="yq_cui"]'); ok(b, '打造面板沒有淬紋'); if (b) b.click();
    ok(HEAD && HEAD.opts && HEAD.opts.length === 4, '小選單沒開'); const o = HEAD && HEAD.opts[0]; if (o) { ok(!o.dis, '料夠卻不能淬'); o.fn(); headClose(); } ok(yqEl() === 'fire', '按了沒淬 ' + lastLog());
    invPanel(); PANEL.sel = invKey(P.inv.find(x => x.id === 'ex_oil')); renderPanel(); const m = [...document.querySelectorAll('.gbar button')].find(x => /抹刃/.test(x.textContent)); ok(m, '背包沒有抹刃鈕'); if (m) m.click(); ok(P.yqEdge && P.yqEdge.n === 5, '按抹刃沒用'); closePanel(); UI.refresh(); ok(/抹火/.test(document.getElementById('tags').textContent), '狀態列沒有抹刃'); return f;
  });
  r.fail.push(...u);
  console.log(JSON.stringify(r.out)); if (errs.length) r.fail.push('頁面錯誤 ' + errs.slice(0, 3));
  await b.close(); if (r.fail.length) { console.log('FAIL\n' + r.fail.join('\n')); process.exit(1); } console.log('weapon2 OK');
})();
