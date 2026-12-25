// V2-9P 怪的詞綴與菁英：三十五條各一項（效果真的發生、記號有亮）、級別與名牌、各區機率、新手保護、地城精怪與首領、懸賞榜、掉落與核、活捉、不該有的一個都沒有、舊存檔、文字。
// 最後真按鍵打一隻菁英到倒下。用法：node v2/tests/foe_affix.js（SHOTS=資料夾 會存截圖）
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html'), SHOT = process.env.SHOTS || '';
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } }), errs = [], fails = [];
  await p.addInitScript(() => { window.NO_TUT = 1; window.ACT_FAST = true; });
  p.on('pageerror', e => errs.push((e.stack || e.message).split('\n').slice(0, 3).join(' '))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 300)); });
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && P);
  const r = await p.evaluate(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); return c; };
    const HIT = hitChance, DODGE = dodgeChance; let hitV = null; hitChance = () => { const h = HIT(); return hitV === null ? 1 : h; }; dodgeChance = () => 0; const GP = gainProf; gainProf = () => 0;   // 練功會讓後面打得更重，量不準
    const X = 20, Y = 45;
    const fresh = () => {
      newGame(); closePanel(); SHL_TIME._force({ wx: 'clear', wind: 0 }); SHL_TIME.weatherHere = () => 'clear'; S.t = 30 * 1440 + 600; S.ents = S.ents.filter(e => e.k !== 'mon'); YP_BOOM = []; YP_MK.clear();
      for (let i = -9; i <= 9; i++) for (let j = -9; j <= 9; j++) { const k = K(X + i, Y + j); OB[k] = 0; GR[k] = G.GRASS; ZN[k] = -1; BIN[k] = -1; }
      S.ents = S.ents.filter(e => mdist(e, { x: X, y: Y }) > 12); P.x = X; P.y = Y; heal();
    };
    const heal = () => { P.hp = maxHp(); P.sat = 100; P.fat = 0; P.bleed = P.poison = 0; P.defend = 0; elOff(P); P.ypInk = 0; S.over = null; };
    const put = (m, L, dx) => { S.ents = S.ents.filter(e => e.k !== 'mon'); heal(); const e = spawnFoe(m, X + (dx || 1), Y); e.hx = e.x; e.hy = e.y; ypSet(e, L); e._hp = e.hp; e.aw = 1; e.seen = S.t; e.pi = Math.max(0, FOE[m].pat.indexOf('atk')); return e; };
    const turn = (e) => { e.charged = 0; e.pi = Math.max(0, FOE[e.mon].pat.indexOf('atk')); e.seen = S.t; ypOver(e, () => monTurn(e)); };
    const hit = (e, mult) => { const h = e.hp; strike(e, { mult: mult || 1, label: '普攻', sure: !ypHas(e, 'hua') }); return h - e.hp; };
    // 平均傷害：同一個狀態打 n 下
    const avgHit = (e, mult, set) => { let s = 0; for (let i = 0; i < 300; i++) { e.hp = e.mhp = 9999; if (set) set(e); s += hit(e, mult); P.hp = maxHp(); } return s / 300; };
    const avgHurt = (e, set) => { let s = 0; for (let i = 0; i < 60; i++) { P.hp = maxHp(); P.defend = 0; elOff(P); if (set) set(e); e.charged = 0; e.pi = Math.max(0, FOE[e.mon].pat.indexOf('atk')); foeAct(e); s += maxHp() - P.hp; } heal(); return s / 60; };
    const st = (e, o) => { e.ypS = Object.assign({ c: 0 }, o); };

    /* ---- 1. 池子 ---- */
    fresh(); const ks = Object.keys(YP_AF), by = (c) => ks.filter(k => YP_AF[k].c === c).length;
    out.pool = ks.length + '：' + Object.keys(YP_CLS).map(c => YP_CLS[c] + by(c)).join(' ');
    ok(ks.length >= 28 && by('ti') >= 5 && by('yuan') >= 4 && by('fa') >= 8 && by('qu') === 14 && by('po') >= 2, '詞綴池不夠 ' + out.pool);
    ok(['bs', 'ds', 'nb', 'nn', 'kl', 'hw', 'xs'].every(r => ks.filter(k => YP_AF[k].r === r).length === 2), '每區要兩條');
    for (const k of ks) { const A = YP_AF[k]; ok(A.n.length <= 4 && A.d.length <= 14 && A.h.length <= 14, '字太長 ' + k + A.d.length + A.h.length); ok(YP_ART[k] && ypIcon(k).width === 9, '沒有圖示 ' + k); }

    /* ---- 2. 每條的效果 ---- */
    let e = put('boar', ['hou']); const base = put('boar', []); let h0 = avgHit(base), a0 = avgHurt(base);
    e = put('boar', ['hou']); ok(e.mhp > FOE.boar.hp && avgHit(e) < h0 - .4, '厚皮沒少痛 ' + h0 + ' ' + avgHit(e) + ' ' + foeArmor(e));
    e = put('boar', ['li']); ok(avgHurt(e) > a0 * 1.12, '蠻力沒更痛');
    e = put('boar', ['kuai']); { const n = (x) => { let c = 0; const M = monTurn; monTurn = () => { c++; }; x.bar = 0; foeTicks(x, 200); monTurn = M; return c; }; const f = n(e), g = n(put('boar', [])), w = n(put('boar', ['zhong'])); ok(f > g && w < g, `飛腿、笨重的手數 ${f} ${g} ${w}`); ok(FOE.boar.spd === 8 && !FOE.boar.ypE, '借用的 FOE 沒還原'); }
    e = put('boar', ['da']); ok(e.mhp === Math.round(FOE.boar.hp * 1.35), '大塊頭的血');
    e = put('boar', ['hui']); e.hp = 10; st(e, { c: 1 }); turn(e); ok(e.hp > 10, '長氣沒回血'); e.hp = 10; e.bleed = 3; st(e, { c: 1 }); turn(e); ok(e.hp === 10, '流血時不該回');
    for (const [k, s] of [['huo', 'burn'], ['bing', 'chill'], ['shui', 'wet'], ['lei', 'shock']]) {
      e = put('boar', [k]); st(e, { c: k === 'lei' ? 2 : 0 }); for (let i = 0; i < 3 && !elHas(P, s); i++) { heal(); e.pi = 0; foeAct(e); } ok(elHas(P, s), YP_AF[k].n + '打中沒上 ' + s);
      const st0 = { huo: 'fire', bing: 'ice', lei: 'shock', shui: 'wet' }[k]; ok(elOn(e, st0, P) === '', YP_AF[k].n + '應該不吃自己的元素'); ok(YP_AF[k].wk.every(w => elWeak(e, w) > 1), YP_AF[k].n + '應該怕相剋的');
      heal(); P.defend = 1; e.pi = 0; e.charged = 0; foeAct(e); ok(!elHas(P, s), YP_AF[k].n + '：防禦擋住就不上'); P.defend = 0;
    }
    ok(!put('boar', ['lei']).ypS || !ypLit(S.ents[S.ents.length - 1], 'lei'), '帶雷一開始不該亮');
    e = put('boar', ['lian']); st(e, { c: 2 }); ok(ypLit(e, 'lian'), '連擊第三手前要亮'); { turn(e); ok(S.log.slice(-2).filter(l => /你受到/.test(l.t)).length === 2, '連擊沒打兩下'); }
    e = put('boar', ['fan']); st(e, { c: 2 }); ok(ypLit(e, 'fan'), '豎刺沒亮'); { const h = P.hp; hit(e); ok(P.hp < h, '豎刺沒扎手'); st(e, { c: 0 }); heal(); hit(e); ok(P.hp === maxHp(), '刺收了還扎'); }
    e = put('boar', ['dang']); { const a = avgHit(e, 1, x => st(x, { c: 0 })), c = avgHit(e, 1, x => st(x, { c: 0, dg: 5 })); ok(a < c * .5, `架勢沒擋 ${a} ${c}`); st(e, {}); hit(e); ok(!ypLit(e, 'dang'), '架勢打掉了還亮'); }
    e = put('boar', ['kuang']); { const a = avgHurt(e); e.hp = 3; ok(ypLit(e, 'kuang') && avgHurt(e) > a * 1.15, '發狠沒更痛'); }
    e = put('boar', ['xi']); e.hp = 10; foeAct(e); ok(e.hp > 10, '吸氣沒回血'); e.hp = 10; P.defend = 1; e.pi = 0; foeAct(e); ok(e.hp === 10, '防禦擋住還吸到'); P.defend = 0;
    e = put('boar', ['hu']); e.hp = 15; turn(e); ok(ypLit(e, 'hu') && S.ents.filter(o => o.ypK).length === 0, '呼伴沒有預兆'); turn(e); { const m = S.ents.filter(o => o.ypK); ok(m.length === 1 && !m[0].yp && m[0].hp === 15 && !m[0].gold, '呼伴沒叫來一隻沒詞綴的'); }
    e = put('boar', ['hu']); e.hp = 15; turn(e); stagger(e); e.sb = 0; turn(e); turn(e); ok(S.ents.filter(o => o.ypK).length === 0, '打到失衡還是叫來了');
    e = put('wolf', ['tui']); st(e, { c: 1 }); turn(e); ok(mdist(e, P) > 1 && ypLit(e, 'tui') && YP_MK.has(e) && e.ypS.m.c.includes(K(P.x, P.y)), '退吐沒退開、沒亮格子'); { const h = P.hp; turn(e); ok(P.hp < h, '站著沒被吐到'); }
    e = put('wolf', ['tui']); st(e, { c: 1 }); turn(e); { P.y += 1; const h = P.hp; turn(e); ok(P.hp === h, '走開還是被吐到'); P.y = Y; }
    e = put('boar', ['zha']); e.hp = 1; hit(e); ok(e.dead && YP_BOOM.length === 1, '脹氣倒下沒記'); { const h = P.hp; for (let i = 0; i < 3; i++) combatBeat(); ok(P.hp < h && !YP_BOOM.length, '脹氣沒脹破'); }
    e = put('boar', ['zha']); e.hp = 1; hit(e); P.x -= 3; { const h = P.hp; for (let i = 0; i < 3; i++) combatBeat(); ok(P.hp === h, '退開了還被震到'); P.x = X; }
    e = put('boar', ['hua']); st(e, { c: 3 }); ok(ypLit(e, 'hua') && hit(e) === 0, '滑溜亮時該落空'); st(e, { c: 0 }); ok(hit(e) > 0, '滑溜沒亮時該打中');
    e = put('boar', ['shuangyi']); st(e, { c: 2 }); hit(e); ok(elHas(P, 'chill'), '霜衣沒讓你發冷'); elOff(P); elOn(e, 'burn', P); ok(!ypLit(e, 'shuangyi'), '火沒化掉霜衣'); hit(e); ok(!elHas(P, 'chill'), '霜化了還冷');
    for (const [k, s] of [['luoshuang', 'chill'], ['yinlei', 'shock'], ['dihuo', 'burn']]) { e = put('boar', [k]); st(e, { c: 1 }); turn(e); ok(ypLit(e, k), YP_AF[k].n + '沒亮格子'); const h = P.hp; turn(e); ok(P.hp < h && elHas(P, s), YP_AF[k].n + '沒落在腳下'); e = put('boar', [k]); st(e, { c: 1 }); turn(e); P.y++; const h2 = P.hp; turn(e); ok(P.hp === h2, YP_AF[k].n + '走開還中'); P.y = Y; }
    e = put('boar', ['zhu']); ok(avgHit(e, 2) < h0 * 1.4, '竹身沒擋重招 ' + h0 + ' ' + avgHit(e, 2));
    e = put('boar', ['rong']); { const a = avgHit(e, 1, x => st(x, {})); st(e, {}); elOn(e, 'wet', P); ok(!ypLit(e, 'rong'), '水沒敲裂熔殼'); const c = avgHit(e, 1, x => st(x, { rk: 9 })); ok(c > a, `熔殼 ${a} ${c}`); }
    e = put('boar', ['zhang']); st(e, {}); turn(e); turn(e); ok(ypLit(e, 'zhang') && !P.poison, '吐瘴沒先亮'); turn(e); ok(P.poison > 0, '吐瘴沒中毒');
    e = put('boar', ['tuipi']); e.hp = 15; ok(ypLit(e, 'tuipi'), '蛻皮沒預兆'); turn(e); { const h = e.hp; ok(h > 15, '蛻皮沒回血'); e.hp = 5; turn(e); ok(e.hp === 5, '蛻皮只能一次'); }
    e = put('wolf', ['feng']); st(e, { c: 1 }); turn(e); ok(mdist(e, P) > 1 && ypLit(e, 'feng'), '乘風沒退開'); { const h = P.hp; turn(e); ok(P.hp < h && mdist(e, P) === 1, '乘風沒衝過來'); }
    e = put('boar', ['yu']); { const a = avgHit(e, 1, x => st(x, { c: 2 })), c = avgHit(e, 1, x => st(x, { c: 0 })); ok(a < c * .75, `玉光 ${a} ${c}`); }
    e = put('boar', ['chao']); { const a = avgHurt(e, x => st(x, { c: 3 })), c = avgHurt(e, x => st(x, { c: 0 })); ok(a > c * 1.25, `漲潮 ${a} ${c}`); ok(avgHit(e, 1, x => st(x, { c: 0 })) > avgHit(e, 1, x => st(x, { c: 3 })), '退潮沒更怕打'); }
    e = put('boar', ['mo']); { hitV = 1; const h = hitChance(); e.pi = 0; foeAct(e); ok(P.ypInk > S.t && hitChance() < h, '噴墨沒降命中'); ok(/沾墨/.test(combatTags()), '沾墨沒有標籤'); hitV = null; }
    e = put('boar', ['yao']); { st(e, {}); hit(e); ok(e.ypS.sh === 1 && ypLit(e, 'yao'), '陶殼一下就沒了'); e.hp = 30; hit(e, 1.5); ok(e.ypS.sh === 3 && !ypLit(e, 'yao'), '重招沒敲兩層'); }
    e = put('boar', ['wu']); ok(!ypLit(e, 'wu'), '白天借霧不該亮'); { const t = S.t; S.t = 30 * 1440 + 1380; ok(ypLit(e, 'wu'), '夜裡借霧沒亮'); S.t = t; }
    e = put('boar', ['cui']); ok(avgHurt(e) > a0 * 1.3 && avgHit(e) > h0 * 1.1, '拚命');
    e = put('boar', ['zhong']); ok(avgHurt(e) > a0 * 1.3, '笨重沒打得重');
    e = put('boar', ['cai']); e.gold = 0; e.hp = 1; hit(e); ok(S.gitems.some(g => g.id === 'gold' && g.n >= 6), '揣寶沒有銀兩');
    ok(ks.filter(k => YP_AF[k].act).every(k => YP_AF[k].act.length <= 14), '提示列的話太長');
    e = put('boar', ['fan']); st(e, { c: 2 }); ok(/〔豎刺〕/.test(hintText()), '提示列沒說豎刺 ' + hintText());

    /* ---- 3. 級別、名牌、提示框、圖示 ---- */
    e = put('wolf', ['fan']); ok(eName(e) === '豎刺・灰髯狼' && tagText(e)[1] === '', '一條的名字 ' + eName(e));
    e = put('wolf', ['fan', 'li']); ok(eName(e) === '菁英・灰髯狼' && tagText(e)[1] === '豎刺 蠻力', '菁英的名牌'); ok(new Set(YP_COL).size === 4, '名牌顏色要不同');
    e = put('wolf', ['fan', 'li', 'huo']); ok(eName(e) === '霸主・灰髯狼'); { const t = tipText(e.x, e.y); ok(['豎刺', '蠻力', '帶火', '對付：', '霸主・3 條詞綴'].every(w => t.includes(w)) && /alt="火"/.test(t), '提示框 ' + t.slice(0, 200)); }
    ok(e.mhp > put('wolf', ['fan', 'li']).mhp, '三條的血要更厚');

    /* ---- 4. 擲出來的組合都合規矩 ---- */
    { const m0 = S.map; let bad = '', two = 0; for (const m of Object.keys(MAPS).filter(m => MAPS[m].out)) { S.map = m; const L = [...new Set((MAPS[m].lairs || []).map(l => l.m))].filter(x => !FOE[x].prey); for (const f of L) for (let i = 0; i < 60; i++) { const y = ypRoll({ mon: f }, 3); two += y.length === 3;
      if (new Set(y).size !== y.length || !y.some(k => ['fa', 'qu'].includes(YP_AF[k].c)) || y.some(k => YP_AF[k].r && YP_AF[k].r !== ypReg(m))) bad = m + f + y; const F = EL_FOE[f]; if (F && y.some(k => YP_AF[k].el && (F.atk || F.weak.includes(YP_AF[k].el) || F.immune.includes(YP_AF[k].el)))) bad = '元素衝突 ' + f + y; } } S.map = m0; ok(!bad && two > 1000, '組合不合規矩 ' + bad); }

    // 霸主：重的只疊一條；本來就硬的不當霸主；外圈與青丘照圖調
    { const m0 = S.map; let big = 0, hard = 0; for (const m of ['zhennan', 'qingqiu', 'zhangze']) { S.map = m; for (let i = 0; i < 400; i++) big = Math.max(big, ypRoll({ mon: 'zn_huahuai' }, 3).filter(k => YP_BIG.includes(k)).length); } S.map = 'kunlun'; for (let i = 0; i < 200; i++) hard = Math.max(hard, ypRoll({ mon: 'kl_chimera' }, 3).length); S.map = 'sanwei'; const out4 = ypRoll({ mon: 'kl_qinyuan' }, 3).length;
      const mk = (m) => { S.map = m; return ypSet({ k: 'mon', mon: 'boar', hp: 100, mhp: 100 }, ['li', 'fan', 'xi']); }; const a = mk('qingqiu').mhp, c = mk('fusang').mhp; S.map = m0; ok(big === 1 && hard === 2 && out4 === 3, `霸主的上限 ${big} ${hard} ${out4}`); ok(a > 112 && c > a * 1.3 && Object.keys(YP_K3).every(k => MAPS[k]), `霸主照圖調 ${a} ${c}`); }

    /* ---- 5. 機率 ---- */
    const rate = (map, x, y, mon, n) => { S.map = map; const c = [0, 0, 0, 0]; for (let i = 0; i < n; i++) { const o = { k: 'mon', mon, x, y, hp: 20, mhp: 20 }; ypWild(o); c[(o.yp || []).length]++; } S.map = 'wild'; return c.map(v => v / n); };
    P.prof.dao.lv = 50;
    const day0 = rate('wild', 27, 68, 'boar', 4000); S.t = 30 * 1440 + 1380; const night = rate('wild', 27, 68, 'boar', 4000), far = rate('zhennan', 27, 68, 'zn_snake', 4000); S.t = 30 * 1440 + 600;
    out.rate = { wild: day0, night, zhennanNight: far };
    ok(day0[0] > .84 && day0[0] < .95 && day0[3] === 0, '灰窯原白天的機率 ' + day0); ok(night[0] < day0[0], '夜裡應該高一點'); ok(1 - far[0] > .4 && 1 - far[0] <= .6 && far[2] + far[3] > .1 && far[3] > 0, '第三圈夜裡 ' + far);
    // 新手保護
    P.prof.dao.lv = 0; const weak = rate('wild', 27, 68, 'boar', 3000); ok(weak[1] > 0 && !weak[2] && !weak[3], '還弱的時候灰窯原出了兩條以上 ' + weak); S.t = 1 * 1440 + 600; P.prof.dao.lv = 50; const d2 = rate('wild', 27, 68, 'boar', 1500); ok(d2[0] === 1, '頭三天灰窯原不該有'); S.t = 6 * 1440; const d6 = rate('wild', 27, 68, 'boar', 3000); ok(!d6[2] && !d6[3], '第十天以前不該有菁英 ' + d6);
    // 霸主一張圖一隻
    S.t = 30 * 1440 + 600; e = put('wolf', ['fan', 'li', 'huo']); const kn = rate('zhennan', 27, 68, 'zn_snake', 2000); ok(kn[3] === 0, '同圖出了第二隻霸主');
    // 補窩真的會擲
    fresh(); P.prof.dao.lv = 50; { let n = 0, t = 0; const P0 = YP.P; YP.P = [1, 1, 1, 1, 1]; const C0 = YP.CAP; YP.CAP = 1; S.ents = S.ents.filter(o => o.k !== 'mon'); lairFill(false); for (const o of S.ents) if (o.lair !== undefined) { t++; n += !!o.yp; } YP.P = P0; YP.CAP = C0; ok(t > 3 && n === t, `補窩 ${n}/${t}`); }

    /* ---- 6. 不該有的 ---- */
    { const P0 = YP.P, C0 = YP.CAP; YP.P = [1, 1, 1, 1, 1]; YP.CAP = 1; let n = 0; const bad = [];
      for (const m of Object.keys(MAPS).filter(m => MAPS[m].out)) { gotoMap(m, MAPS[m].enter ? MAPS[m].enter[0] : 20, MAPS[m].enter ? MAPS[m].enter[1] : 20); for (const o of S.ents) { if (!o.yp) continue; n++; if (o.k !== 'mon' || o.follow || o.zq || o.pw || o.yf || FOE[o.mon].prey || o.wjk || (o.def && isKid(o))) bad.push(m + (o.mon || o.def)); } }
      ok(n > 40 && !bad.length, '不該有詞綴的 ' + bad + ' 共 ' + n); YP.P = P0; YP.CAP = C0; gotoMap('wild', X, Y); }
    for (const o of [{ k: 'npc', def: S.ents.find(x => x.k === 'npc').def }, { k: 'ani' }, { k: 'mon', mon: 'wolf', follow: 1 }, { k: 'mon', mon: FOE_PREY.find(x => FOE[x]) }, { k: 'mon', mon: 'wolf', zq: 'x' }, { k: 'mon', mon: 'wolf', wjk: 'f:x' }, { k: 'mon', mon: 'wolf', pitB: 1 }]) ok(!ypOk(o), '不該有詞綴 ' + JSON.stringify(o));
    fresh(); { const o = spawnFoe('wolf', X + 2, Y); ok(!o.yp, '劇情直接叫出來的怪不該擲'); }

    /* ---- 7. 地城 ---- */
    { const el = [], boss = []; dunEnter(); closePanel(); for (const [m, f] of [['guyao1', 1], ['guyao2', 2], ['jiku3', 3], ['rift5', 5]]) { if (!MAPS[m]) continue; gotoMap(m, 5, 5); for (const o of S.ents) if (o.k === 'mon') { if (YP_BOSS[o.mon]) { boss.push(o.mon); ok(String(o.yp) === String(YP_BOSS[o.mon]) && eName(o) === FOE[o.mon].name, '首領的詞綴 ' + o.mon + o.yp); } else if (o.elite) { el.push(o.yp.length); ok(o.yp.length >= 2, '地城精怪少於兩條'); ok(o.yp.every(k => !YP_AF[k].hp && !YP_AF[k].dm && !YP_AF[k].sp), '精怪疊了純數字 ' + o.yp); } } }
      out.dun = { elite: el, boss }; ok(boss.length && el.length > 1, '地城沒量到 ' + JSON.stringify(out.dun)); gotoMap('wild', X, Y); }
    for (const m of Object.keys(YP_BOSS)) ok(String(spawnFoe(m, X + 2, Y).yp) === String(YP_BOSS[m]), '首領叫出來沒掛 ' + m); S.ents = S.ents.filter(o => !YP_BOSS[o.mon]);
    ok(Object.keys(YP_BOSS).every(k => FOE[k] && YP_BOSS[k].length <= 2 && YP_BOSS[k].every(c => YP_AF[c])), '首領表有錯');

    /* ---- 8. 懸賞 ---- */
    fresh(); P.prof.dao.lv = 50; { S.bt = []; const c = btNew('ds', day()); ok(c.yp.length >= 2 && c.yp.length <= 3, '懸賞沒有兩三條 ' + c.yp); const R = btRow(c), z = R.cells.find(x => x.n === '本事'); ok(z && c.yp.every(k => z.t.includes(YP_AF[k].n) && z.tip.includes(YP_AF[k].h)), '榜上看不到'); qbPanel('yx_hy'); { const q = [...document.querySelectorAll('.qbr')].find(x => x.textContent.includes(c.name)); if (ok(!!q, '委託榜上沒有這張懸賞')) { q.click(); ok(document.querySelector('.qbc img[alt="本事"]'), '懸賞卡沒畫出本事'); } } closePanel();
      const w = btNew('xs', day()); w.x = X; w.y = Y; btSpawn(w); const o = S.ents.find(q => q.bt === w.id && !q.btf); ok(o && String(o.yp) === String(w.yp) && eName(o) === w.name, '懸賞對象身上不是榜上那幾條'); ok(S.ents.filter(q => q.bt === w.id && q.btf).every(q => !q.yp), '跟班不該有');
      delete w.yp; ok(!btRow(w).cells.some(x => x.n === '本事'), '舊的懸賞單壞了'); }

    /* ---- 9. 掉落、核、見聞錄、活捉 ---- */
    fresh(); { let core = 0, eq = 0; for (let i = 0; i < 40; i++) { S.gitems = []; e = put('zz_puppet', ['bing', 'fan', 'li']); e.x = X + 1; ok(e.yp.length === 3); e.hp = 1; e.ypS = { c: 0 }; hit(e); core += S.gitems.some(g => g.id === 'yp_core_ice'); eq += S.gitems.some(g => ITEMS[g.id].slot); } out.drop = { core, eq }; ok(core === 40 && eq === 40, '霸主的核與兵甲 ' + core + ' ' + eq); }
    for (const k of ['fire', 'ice', 'thunder', 'water']) ok(ITEMS['yp_core_' + k] && SHL_DATA.ITEMS['yp_core_' + k] && ICON_FIX['yp_core_' + k], '沒登記 ' + k);
    ok(S.yp.k.bing === 40, '見聞沒記打倒'); e = put('wolf', ['fan', 'li']); { turn(e); turn(e); ok(S.log.slice(-12).filter(l => /菁英：/.test(l.t)).length === 1, '第一次遇到菁英的提示'); ok(jwCx().includes('yp_fa') && /豎刺/.test(SHL_LORE.CODEX.yp_fa.text) && !/吸氣/.test(SHL_LORE.CODEX.yp_fa.text), '見聞錄 ' + SHL_LORE.CODEX.yp_fa.text); }
    { let got = 0, plain = 0; for (let i = 0; i < 200; i++) { P.inv = []; addItem('trap', 1); e = put('wolf', ['fan', 'li', 'huo']); got += gkCatch(e) ? 1 : 0; } for (let i = 0; i < 40; i++) { P.inv = []; addItem('trap', 1); plain += gkCatch(put('wolf', [])) ? 1 : 0; } out.live = [got / 200, plain / 40]; ok(plain === 40 && got > 20 && got < 90, '活捉 ' + out.live); ok(!P.inv.some(i => i.yp), '籠子裡不該帶詞綴'); }

    /* ---- 9 之二、霸主掉的核撿起來，找鐵匠淬紋，淬完打怪真的上狀態（weapon2.js） ---- */
    for (const [aff, k, core, st] of [['huo', 'fire', 'yp_core_fire', 'burn'], ['bing', 'ice', 'yp_core_ice', 'chill'], ['lei', 'thunder', 'yp_core_thunder', 'shock'], ['shui', 'water', 'yp_core_water', 'wet']]) {
      fresh(); P.gold = 500; P.inv = []; for (const x in P.eq) P.eq[x] = null; P.eqa = {}; P.eqq = {}; addItem('saber', 1); equip('saber');
      e = put('zz_puppet', [aff, 'fan', 'li']); e.hp = 1; e.ypS = { c: 0 }; hit(e); const g = S.gitems.find(q => q.id === core); ok(g, '沒掉 ' + core); if (!g) continue;
      P.x = g.x; P.y = g.y; for (let i = 0; i < 20 && !countItem(core); i++) pickup(); ok(countItem(core) === 1, '撿不起來 ' + core); S.gitems = [];
      const sm = S.ents.find(q => q.k === 'npc' && yqSmithAt(q)); ok(sm, '沒有鐵匠'); P.x = sm.x; P.y = sm.y + 1; S.ents = S.ents.filter(q => q.k !== 'mon'); heal();
      WK_ON.yq_cui(sm); const o = HEAD && HEAD.opts.find(q => q.label.startsWith(YQ_EL[k][0])); ok(o && /好一級/.test(o.label) && !o.dis, '鐵匠的選單沒認得核 ' + (o && o.label)); if (o) { o.fn(); headClose(); }
      ok(yqEl() === k && yqV() === yqVal(k, 1) && !countItem(core), '核沒淬上去 ' + k + yqEl() + yqV()); P.x = X; P.y = Y;
      let n = 0; for (let i = 0; i < 80; i++) { e = put('boar', ['li']); e.hp = e.mhp = 9999; hit(e); n += elHas(e, st) ? 1 : 0; } ok(n > 2 && n < 60, `淬了${k}打怪沒上狀態 ${n}`);
      n = 0; for (let i = 0; i < 40; i++) { e = put('boar', [aff]); e.hp = e.mhp = 9999; hit(e); n += elHas(e, st) ? 1 : 0; } ok(!n && hit(e) > 0, `帶同元素的怪該不吃狀態、照常挨打 ${k} ${n}`);
    }

    /* ---- 10. 舊存檔 ---- */
    fresh(); { const o = spawnFoe('wolf', X + 3, Y); e = put('wolf', ['fan', 'tui']); S.ents.push(o); st(e, { c: 1 }); turn(e); const D = JSON.parse(JSON.stringify(S)); delete D.yp; for (const q of D.bt || []) delete q.yp; YP_MK.clear(); S = D; P = S.P || P; const a = S.ents.find(q => q.yp), c = S.ents.find(q => q.k === 'mon' && !q.yp); ok(a && c && !c.yp, '讀回來'); let er = ''; try { for (let i = 0; i < 6; i++) { if (a) { a.seen = S.t; monTurn(a); } monTurn(c); strike(c, { mult: 1, label: '普攻' }); eName(c); tagText(c); } } catch (x) { er = x.message; } ok(!er, '舊存檔出錯 ' + er); }

    /* ---- 11. 文字紅線 ---- */
    { const t = ks.map(k => YP_AF[k].n + YP_AF[k].d + YP_AF[k].h + (YP_AF[k].act || '')).join() + Object.keys(YP_CLS).map(c => SHL_LORE.CODEX['yp_' + c].text).join() + ['fire', 'ice', 'thunder', 'water'].map(k => ITEMS['yp_core_' + k].desc).join() + Object.values(YP_FC).join(); ok(!/焦|燒死|虐|折磨|孩|殺|屠|屍塊|血淋/.test(t), '紅線文字'); }
    hitChance = HIT; dodgeChance = DODGE; gainProf = GP; return { fail, out };
  });
  fails.push(...r.fail);

  /* ---------- 真按鍵：撞著打一隻菁英到倒下 ---------- */
  await p.evaluate(() => {
    newGame(); closePanel(); SHL_TIME._force({ wx: 'clear', wind: 0 }); S.t = 30 * 1440 + 600; S.ents = S.ents.filter(e => e.k !== 'mon' && mdist(e, { x: 20, y: 45 }) > 10);
    for (let i = -9; i <= 9; i++) for (let j = -9; j <= 9; j++) { const k = K(20 + i, 45 + j); OB[k] = 0; GR[k] = G.GRASS; ZN[k] = -1; } P.x = 20; P.y = 45; P.hp = maxHp(); P.prof.dao.lv = 40; P.eq.main = null; addItem('saber', 1); equip('saber');
    const e = spawnFoe('wolf', 22, 45); e.id = 'ypk'; e.hx = 22; e.hy = 45; ypSet(e, ['fan', 'huo']); e.hp = e.mhp = 60; mapRedraw(); UI.refresh();
  });
  const keys = []; let shot = 0;
  for (let i = 0; i < 80; i++) {
    const s = await p.evaluate(() => { const e = S.ents.find(o => o.id === 'ypk'); if (!e || e.dead || S.over) return null; return { dx: e.x - P.x, dy: e.y - P.y, lit: ypLit(e, 'fan') && !!e.aw, hint: hintText() }; });
    if (!s) break;
    if (s.lit && /豎刺/.test(s.hint) && SHOT && !shot++) await p.screenshot({ path: SHOT + '/key_lit.png' });
    const k = s.lit && Math.abs(s.dx) + Math.abs(s.dy) === 1 ? 'z' : Math.abs(s.dx) >= Math.abs(s.dy) ? (s.dx > 0 ? 'ArrowRight' : 'ArrowLeft') : s.dy > 0 ? 'ArrowDown' : 'ArrowUp';
    keys.push(k); await p.keyboard.press(k); await p.waitForTimeout(230);
  }
  const end = await p.evaluate(() => { const e = S.ents.find(o => o.id === 'ypk'); return { dead: !e || !!e.dead, over: !!S.over, hp: P.hp, gold: S.gitems.filter(g => g.id === 'gold').length, log: S.log.slice(-6).map(l => l.t) }; });
  if (!end.dead || end.over) fails.push('真按鍵沒打倒菁英 ' + JSON.stringify(end) + keys.join());
  if (!keys.includes('z')) fails.push('真按鍵沒遇到豎刺亮著');
  await b.close();
  if (errs.length) fails.push('頁面錯誤 ' + errs.slice(0, 4).join(' ｜ '));
  console.log(JSON.stringify(r.out)); console.log('真按鍵 ' + keys.length + ' 下，剩生命 ' + end.hp);
  console.log(fails.length ? 'FAIL ' + fails.join('\n') : 'foe_affix ok'); process.exit(fails.length ? 1 : 0);
})();
