// V2-8X 後期裝備：十八件做得出來、料當地拿得到、面板不超過現有最好的一成；九件傳奇各一個效果與來源；三類詞綴；四組套裝；奇肱人；舊檔
// 用法：node v2/tests/gear2.js [截圖資料夾]（給了就多存幾張面板圖）
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } }), errs = [];
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; const M = Math.random; window.RF = null; Math.random = () => (window.RF ? window.RF() : M()); });
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && P);
  const r = await p.evaluate(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); }, near = (a, b, m) => ok(Math.abs(a - b) < .011, `${m}：${a}，該是 ${b}`);
    newGame(); closePanel(); S.t = 3 * 1440 + 600; SHL_TIME._force({ wx: 'clear' }); P.gold = 9999; for (const a in P.attr) P.attr[a] = 20; P.attr.shen = 10;
    const ROWS = Object.values(XX_CRAFT).flatMap(x => x[1]), IDS = ROWS.map(x => x[0]), LEG = XX_LEG.map(x => x[0]);
    const strip = () => { for (const s of EQ_SLOTS) { P.eq[s] = null; for (const k of ['eqq', 'eql', 'eqa']) if (P[k]) delete P[k][s]; } };
    const wear = (...L) => { strip(); for (const id of L) P.eq[ITEMS[id].slot === 'ring' ? 'ring1' : ITEMS[id].slot] = id; };

    // 1. 數量、名字不撞、面板跟現有最好的同一格比（兵器同類同手數比平均與上限；護具比護甲）；第 50 批 B6 起後期打造件刻意高出一截，細的比例 fight50.js 查
    ok(IDS.length === 18 && LEG.length === 9, '件數'); ok(Object.values(XX_CRAFT).every(x => x[1].filter(i => i[2].dmg).length === 2 && x[1].length === 3), '每區該是兩兵一護');
    const MINE = new Set(IDS.concat(LEG)), OLD = Object.keys(ITEMS).filter(id => !MINE.has(id)), avg = d => (d[0] + d[1]) / 2;
    for (const id of MINE) {
      const I = ITEMS[id]; ok(I.n.length <= 5 && I.desc && !OLD.some(o => ITEMS[o].n === I.n), '名字或描述 ' + id); ok(SHL_DATA.BASES[id].noLoot, id + ' 不該進隨機掉落');
      if (I.dmg) { const L = OLD.map(o => ITEMS[o]).filter(o => o.dmg && o.wtype === I.wtype && !!o.two === !!I.two), A = Math.max(...L.map(o => avg(o.dmg))), M = Math.max(...L.map(o => o.dmg[1])); out[id] = [I.dmg.join('–'), A, M]; ok(avg(I.dmg) <= A * 1.4 && I.dmg[1] <= M * 1.4, `${I.n} 傷害超過四成 ${I.dmg}／${A},${M}`); }
      if (I.armor) { const M = Math.max(...OLD.map(o => ITEMS[o]).filter(o => o.slot === I.slot && o.armor).map(o => o.armor)); out[id] = [I.armor, M]; ok(I.armor <= M + 6, `${I.n} 護甲超過 6 點 ${I.armor}／${M}`); }
    }

    // 2. 料當地拿得到：那一區幾張圖上的店、採集點、獸窩、地城
    const REG = { bs: ['danhu', 'zhenbei', 'hanyuan'], ds: ['miaoqun', 'fusang', 'zhendong'], nb: ['qingqiu', 'yanzhou', 'ganyuan'], nn: ['zhennan', 'zhaoyao'], kl: ['kunlun', 'sanwei'], hw: ['heishui', 'qigong', 'sanshen'] };
    for (const g in REG) {
      const have = new Set();
      for (const m of REG[g]) {
        gotoMap(m, 5, 5); for (const o of OB) if (GN[o]) have.add(GN[o].item);
        for (const e of S.ents) if (e.k === 'mon') have.add(FOE[e.mon].extra); for (const l of LAIRS) have.add((FOE[l.m] || {}).extra);
        for (const d of Object.values(DEF)) if (d.map === m && SHOPS[d.shop]) for (const s of SHOPS[d.shop].stock || []) have.add(s[0]);
        for (const D of Object.values(TP_DUN)) if (D.map === m) for (const i of D.only) have.add(i);
      }
      for (const row of XX_CRAFT[g][1]) for (const k in row[6]) ok(have.has(k), `${XX_CRAFT[g][0]}拿不到 ${ITEMS[k].n}（${row[1]}）`);
    }

    // 3. 找當地匠人：人在才借得到、買圖樣、照圖樣做出來
    for (const [pl, D] of Object.entries(XX_SMITH)) {
      const d = DEF[D.who]; S.t = 4 * 1440 + 660; gotoMap(d.map, d.pos[0], d.pos[1]); const e = S.ents.find(x => x.def === D.who); ok(e, '找不到 ' + d.n); if (!e) continue;
P.x = d.pos[0] > 40 ? 3 : MW - 4; P.y = 3; ok(craftStation({ sk: 'duan', place: pl }).why.includes('不在'), d.n + '離得遠也借得到');
      P.x = e.x; P.y = e.y; e.st = 'n'; for (const x of S.ents) if (x.k === 'mon') x.dead = 1;
      ok(talkOpts(e, 0).some(o => o.act === 'xx_forge'), d.n + '沒有「打造」'); const c = craftNew('duan', pl), L = craftTeachable(c).filter(R => /^p_xx_/.test(R.id)); ok(L.length === 3 && L.every(R => R.src.at === pl), `${d.n}教的 ${L.map(R => R.name)}`);
      for (const R of L) {
        // 做一件要好幾個小時，匠人可能走開、收工：每張都從他在的時候開始
        S.t = 4 * 1440 + 660; e.st = 'n'; [e.x, e.y] = d.pos; P.x = e.x; P.y = e.y;
        const g0 = P.gold; ok(craftLearn(c, R.id) && P.gold === g0 - R.src.teach.cost, '學不成 ' + R.name);
        P.inv = []; for (const k in Object.assign({}, R.mats, R.items)) addItem(k, Object.assign({}, R.mats, R.items)[k]);
        P.fat = 0; const t = craftNew('duan', pl); craftFill(t, R.id); const q = craftPlan(t); ok(!q.why.length && q.out === R.outItem && q.pOk > .8, `${R.name} 做不了 ${q.why}`);
        for (let i = 0; i < 9 && !countItem(R.outItem); i++) { for (const k in Object.assign({}, R.mats, R.items)) addItem(k, Object.assign({}, R.mats, R.items)[k]); P.fat = 0; P.sat = 100; e.x = P.x; e.y = P.y; e.st = 'n'; const u = craftNew('duan', pl); craftFill(u, R.id); craftMake(u); }
        ok(countItem(R.outItem) === 1, R.name + ' 沒做出來');
      }
      ok(!craftTeachable(craftNew('duan', pl)).some(R => /^p_xx_/.test(R.id)), '學完還在教');
      if (D.b && D.r !== 'hw') { const k = OB.findIndex((o, i) => o === O.ANVIL && ZN[i] === BIDX[D.b]), h = k >= 0 && objHint(k); ok(h && h.act === '打造' && !h.need, d.n + '的砧提示不對 ' + JSON.stringify(h)); }
    }
    ok(IDS.every(id => learned().includes('p_' + id)), '十八張沒學齊');
    // 別張圖樣不會自動吃當地的料；別的鐵鋪不教這些
    P.learned = []; P.inv = []; addItem('zd_lin', 5); addItem('ore_fe', 2); const cf = craftNew('duan', 'hy_smith'); craftFill(cf, 'p_blade_short'); ok(!cf.input.zd_lin && cf.input.ore_fe === 2, '短刃吃了鱗甲片');
    ok(!craftTeachable(cf).some(R => /^p_xx_/.test(R.id)), '石記教了外區的圖樣');
    // 奇肱人：失手少一半、多一成五高一級（race.js 的 ruin、grade 本來就包在打造上）
    { const S0 = craftStation; craftStation = () => Object.assign({}, CK.duan.stations.find(s => s.id === 'forge'), { why: '' }); P.inv = []; const R = CK.duan.recipes.find(x => x.id === 'p_xx_zhugong'); for (const k in Object.assign({}, R.mats, R.items)) addItem(k, 9); P.prof.duanzao = { lv: 0, xp: 0 };
      const f = () => { const t = craftNew('duan', 'yzu_forge'); craftFill(t, R.id); return craftPlan(t); }, a = f(); xiSet('qigong'); const z = f(); xiSet('human'); craftStation = S0;
      near(1 - z.pOk, (1 - a.pOk) / 2, '奇肱失手'); ok(z.odds.white === undefined && !a.odds.white || (z.odds.white || 0) < (a.odds.white || 0) || (z.odds.rare || 0) > (a.odds.rare || 0), '奇肱品級 ' + JSON.stringify([a.odds, z.odds])); }

    // 4. 九件傳奇：底子就是傳奇級、名字是自己的、說明有那一行
    gotoMap('wild', 40, 40); P.learned = []; P.inv = [];
    for (const id of LEG) { const it = { id, n: 1 }; ok(gradeOf(it) === 'legend' && afName(it) === ITEMS[id].n && uniqOf(it) === ITEMS[id].uniq && itemTipHTML(it).includes(SHL_DATA.UNIQUES[ITEMS[id].uniq]), '傳奇底子 ' + id); }
    ok(uniqOf({ id: 'saber', q: 'legend' }) === 'crit_heavy' && afName({ id: 'mail', q: 'legend' }) === '沉淵鱗甲', '原本三件傳奇變了');
    S.ents = []; const W0 = weaponDmg; weaponDmg = () => [100, 100];
    const foe = () => { S.ents = []; const e = spawnFoe('wolf', P.x + 1, P.y); e.hp = e.mhp = 1e6; e.aw = 1; return e; };
    const hit = (e, o) => strike(e, Object.assign({ mult: 1, label: '普攻', sure: true, noArmor: true, crit: -9 }, o));
    const day0 = () => { S.t = 4 * 1440 + 660; P.hp = maxHp(); P.fat = 0; P.next = 0; P.sat = 100; }, ngt = () => { S.t = 4 * 1440 + 1380; };
    const spot = (f) => { for (let y = 4; y < MH - 4; y++) for (let x = 4; x < MW - 4; x++) { P.x = x; P.y = y; if (f(x, y)) return; } fail.push('找不到試的地方'); }, WD = (x, y) => { let d = 9; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) if (elWater(K(x + i, y + j))) d = Math.min(d, Math.max(Math.abs(i), Math.abs(j))); return d; }; spot((x, y) => WD(x, y) === 9 && passable(x, y) && passable(x + 1, y)); const DRY = [P.x, P.y]; day0(); strip(); near(hit(foe()), 100, '沒穿東西');
    const HC = hitChance; { hitChance = () => 0; wear('xx_l_shuang'); const e = foe(); let n = 0; for (let i = 0; i < 40; i++) { const f = foe(); if (hit(f, { sure: false }) > 0) n++; ok(elHas(f, 'chill'), '霜痕刀沒讓牠發冷'); } ok(n === 40, '第一下沒有必中 ' + n);
      hit(e, { sure: false }); let m = 0; for (let i = 0; i < 40; i++) if (hit(e, { sure: false }) > 0) m++; ok(m < 25, '第二下也必中 ' + m); hitChance = HC; }
    wear('xx_l_cha'); near(hit(foe()), 100, '旱地'); spot((x, y) => WD(x, y) === 2); near(hit(foe()), 125, '鎮濤叉水邊'); spot((x, y) => WD(x, y) === 3); near(hit(foe()), 100, '離水三格'); [P.x, P.y] = DRY;
    { wear('xx_l_dun'); const DG = dodgeChance; dodgeChance = () => 0; const go = (def) => { const e = foe(); e.pi = 0; P.hp = 1e4; P.shield = null; P.defend = def; const h = e.hp; foeAct(e); P.defend = 0; return [1e4 - P.hp, h - e.hp]; };
      const a = go(1), z = go(0); ok(a[0] > 0 && a[1] === a[0], '反彈 ' + a); ok(z[0] > 0 && z[1] === 0, '沒防禦也彈 ' + z); wear('ironshield'); const w = go(1); ok(w[1] === 0, '鐵盾也彈 ' + w); dodgeChance = DG; day0(); }
    wear('xx_l_mu'); ok(xxSum('li') === 2 && xxSum('fg') === 6, '九目盔'); ngt(); const l1 = lightVal(); strip(); ok(l1 === lightVal() + 2, '夜裡沒看遠 ' + l1); day0();
    wear('xx_l_shou'); { XX_HIT = 0; const e = foe(), L = [1, 2, 3, 4, 5, 6].map(() => hit(e)); ok(L.join() === '100,100,160,100,100,160', '千機手 ' + L); }
    wear('xx_l_xue'); { P.hp = maxHp(); ok(mtStat('fall') === 0, '鴟羽靴還會摔'); XX_OFF = S.t; const e = foe(); near(hit(e), 160, '下馬第一下'); near(hit(e), 100, '下馬第二下'); XX_OFF = S.t - 6; near(hit(e), 100, '下馬太久'); }
    wear('xx_l_pei'); near(hit(foe()), 100, '子夜佩白天'); ngt(); near(hit(foe()), 120, '子夜佩夜裡'); day0();
    wear('xx_l_huan'); { P.hp = 10; const e = foe(); killEnt(e, P); ok(P.hp === 14, '回氣環（沒有氣）' + P.hp); const sp = P.spells; P.spells = [Object.keys(SP).find(i => SCHOOL_PROF[SP[i].school])]; P.qi = 1; killEnt(foe(), P); near(P.qi, 5, '回氣環'); P.spells = sp; day0(); }
    wear('xx_l_dai'); near(hit(foe()), 100, '一諾帶平常'); P.hp = Math.floor(maxHp() * .3); near(hit(foe()), 135, '一諾帶見底'); day0();
    // 來源：首領、連環懸賞、連環委託
     for (const mon in XX_DROP) { RF = () => 0; const e = foe(); e.mon = mon; for (const f of KILL_HOOKS.filter(h => /xx_kill/.test(h))) f(e); RF = null; ok(FOE[mon] && e.inv.some(i => i.id === XX_DROP[mon][0] && i.af), mon + ' 沒掉'); }
    ok(LEG.every(id => Object.values(XX_DROP).some(d => d[0] === id) || ['xx_l_huan', 'xx_l_dai'].includes(id)), '有傳奇沒來源');
    { P.inv = []; btS().n = 99; const g = xlBigNew(day()); ok(g.ids.length >= 2, '連環單 ' + g.ids.length); RF = () => .4; for (const id of g.ids.slice()) { const b = btGet(id); b.st = 1; addItem(b.tok, 1); btClaim(b); } RF = null; out.big = [countItem('xx_l_huan'), !!S.btx.big]; ok(countItem('xx_l_huan') === 1, '連環懸賞沒給 ' + out.big); }
    { P.inv = []; const X = xqbCh('yx_hy'); X.i = 0; X.st = 3; X.side = 'a'; RF = () => 0; xqbDone({ id: 1, kind: 'collect', item: 'ore_fe', need: 1, status: 'claimed', town: 'huiyao', bd: 'yx_hy', ch: 0, st: 3, side: 'a' }); RF = null; out.chain = countItem('xx_l_dai'); ok(out.chain === 1, '連環委託沒給'); }

    // 5. 詞綴：三類各 2–3 種、兩級；部位、品級、同一類只出一條；數值真的有用
    strip(); const cls = {}; for (const [k, a, z, cl] of XX_AF) { (cls[cl] || (cls[cl] = [])).push(k); ok(AFX['xx_' + k + 1] && AFX['xx_' + k + 2] && z[0] > a[0], '兩級 ' + k); } ok(Object.values(cls).map(x => x.length).join() === '3,2,3', '三類 ' + JSON.stringify(cls));
    const seen = {}; for (let i = 0; i < 1500; i++) for (const [id, q] of [['saber', 'blue'], ['saber', 'rare'], ['helm', 'rare'], ['boots', 'blue'], ['mail', 'rare']]) { const L = afRoll(id, q).map(a => a[0]).filter(k => /^xx_/.test(k)); for (const k of L) (seen[id + q] || (seen[id + q] = new Set())).add(k); ok(new Set(L.map(k => AFX[k].cl)).size === L.length, '同一類兩條 ' + L); }
    ok([...seen.saberblue].sort().join() === 'xx_ef1,xx_ei1,xx_et1' && seen.saberrare.size === 6 && [...seen.helmrare].every(k => /_(li|fg)/.test(k)) && [...seen.bootsblue].every(k => /_m[sfc]1/.test(k)) && !seen.mailrare, '部位、品級 ' + JSON.stringify(Object.fromEntries(Object.entries(seen).map(([k, v]) => [k, [...v]]))));
    const af = (slot, id, ...a) => { wear(id); (P.eqa || (P.eqa = {}))[slot] = a; }; RF = () => 0;
    for (const [k, st] of [['ef', 'burn'], ['ei', 'chill'], ['et', 'shock']]) { af('main', 'saber', ['xx_' + k + 1, 9]); const e = foe(); hit(e); ok(elHas(e, st), k + ' 沒上'); }
    RF = null; ngt(); strip(); const v0 = lightVal(); af('head', 'helm', ['xx_li1', 1]); ok(lightVal() === v0 + 1, '照明'); day0(); ok(lightVal() === v0 || !isNight(), '白天'); { const X = XE_V; af('head', 'helm', ['xx_fg2', 4]); ok(xxSum('fg') === 4, '霧'); const s4 = xeSight(); strip(); ok(s4 === xeSight() + 4 || s4 === Infinity, '霧裡看遠'); }
    const m0 = ['spd', 'fall', 'cap'].map(mtStat); af('boots', 'boots', ['xx_ms1', 5], ['xx_mf1', 5], ['xx_mc1', 3]); const m1 = ['spd', 'fall', 'cap'].map(mtStat); near(m1[0], m0[0] * 1.05, '騎速'); near(m1[1], m0[1] - .05, '摔'); near(m1[2], m0[2] + 3, '馱');

    // 6. 特性與套裝
    wear('xx_guiyi'); { const e = P.el; P.el = null; elOn(P, 'wet', null, { rain: 1 }); ok(!elHas(P, 'wet'), '龜衣淋濕了'); elOn(P, 'wet', null); ok(elHas(P, 'wet'), '下水也不濕'); P.el = e; }
    wear('xx_langchang'); near(xnRes('ice'), .4, '大氅抗寒'); ok(!/<b[^>]*>2\/2/.test(chRepHTML()) && chRepHTML().includes('1/2'), '一件就算齊');
    for (const T of XX_SET) { wear(T[1], T[2]); ok(xxSetN(T) === 2 && /2\/2/.test(chRepHTML()) && Object.keys(T[3]).every(k => xxSum(k) >= T[3][k]) && itemTipHTML({ id: T[1], n: 1 }).includes('2/2'), '套裝 ' + T[0]); }
    wear('xx_heidao', 'xx_langchang'); near(xnRes('ice'), .6, '雪原抗寒');
    wear('xx_linqiang', 'xx_linjia'); { const a = hitChance(), d = dodgeChance(); P.eq.chest = null; ok((a > hitChance() || a === .98) && d > dodgeChance(), '青鱗沒加'); }
    wear('xx_guidun'); { const a = hurtMult(); P.defend = 1; near(hurtMult() / a, .85, '旋龜盾'); P.defend = 0; }
    for (const id of IDS) ok(afBrief({ id, n: 1 }).includes(ITEMS[id].tr) && itemTipHTML({ id, n: 1 }).includes(xxTxt(ITEMS[id].xx)), '說明沒寫特性 ' + id);
    weaponDmg = W0;

    // 7. 存檔：穿著、帶著都還在；沒有新東西的舊檔照讀
    wear('xx_l_shuang', 'xx_guiyi'); P.eqa = { main: [['xx_ef2', 12]] }; learned().push('p_xx_heidao'); loadState(serialize()); ok(P.eq.main === 'xx_l_shuang' && uniqueOn('xx_first') && xxSum('ef') === 12 && learned().includes('p_xx_heidao'), '存讀檔');
    strip(); P.eq.main = 'saber'; delete P.learned; delete P.eqa; loadState(serialize()); ok(P.eq.main === 'saber' && xxSum('ef') === 0 && weaponDmg()[0] > 0 && !chRepHTML().includes('/2</b>'), '舊檔');
    return { fail, out };
  });
  const dir = process.argv[2]; if (dir) {
    const shot = async (n, f) => { await p.evaluate(f); await p.waitForTimeout(400); await p.screenshot({ path: `${dir}/${n}.png` }); };
    await shot('craft', () => { const d = DEF.zb_smith; S.t = 4 * 1440 + 660; gotoMap('zhenbei', d.pos[0], d.pos[1] + 1); for (const [k, n] of [['pig_iron', 9], ['hyn_stone', 4], ['dh_pelt', 3], ['bsx_sui', 1]]) addItem(k, n); learned().push('p_xx_binfu', 'p_xx_langchang'); craftPanel('duan', 'zb_armor'); PANEL.act && 0; });
    await shot('char', () => { closePanel(); P.eq.main = 'xx_heidao'; P.eq.chest = 'xx_langchang'; charPanel(); });
  }
  console.log(JSON.stringify(r.out)); if (errs.length) console.log('錯誤', errs.slice(0, 5));
  console.log(r.fail.length ? 'FAIL ' + [...new Set(r.fail)].slice(0, 30).join('\n  ') : 'gear2 全過'); await b.close(); process.exit(r.fail.length || errs.length ? 1 : 0);
})();
