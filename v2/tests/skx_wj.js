// V2-WJ 行走六項的本事（腳力、負重、議價、探聞、說服、偷竊）：每一條學了跟沒學比一次效果。
// 用法：node v2/tests/skx_wj.js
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
    const fresh = () => { newGame(); closePanel(); headClose(); for (const e of S.ents) if (e.k === 'mon') e.dead = 1; window.XZ_ROLL = undefined; };
    const spot = () => { for (let y = 60; y < MH - 3; y++) for (let x = 3; x < 40; x++) if (!inTown(x, y) && !ROAD[K(x, y)] && [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [3, 0], [4, 0]].every(([dx, dy]) => passMon(x + dx, y + dy) && !OB[K(x + dx, y + dy)] && !entAt(x + dx, y + dy))) { P.x = x; P.y = y; return; } };
    const foe = (id, dx, dy) => { const e = spawnFoe(id, P.x + dx, P.y + (dy || 0)); e.bar = 0; return e; };
    const forget = (...ids) => { for (const id of ids) delete P.sk[id]; };
    const learn = (...ids) => { for (const id of ids) learnSk(id, SKT[id].way === 'luck' ? 'luck' : 'teach'); };
    const logs = (n) => S.log.slice(-(n || 8)).map(l => l.t).join('｜');
    const mins = (n) => { let s = 0; P.pace = 0; for (let i = 0; i < n; i++) s += stepMins(); return s; };
    const ent = (def) => S.ents.find(e => e.def === def && !e.dead);
    const wx = (w, f) => { const W0 = SHL_TIME.weatherHere; SHL_TIME.weatherHere = () => w; try { return f(); } finally { SHL_TIME.weatherHere = W0; } };

    // 0. 登記：每條都在、隱藏的有奇遇、戰鬥主動有後搖表；六項都有 skHow
    const IDS = ['jiao_zou', 'jiao_gan', 'jiao_jin', 'jiao_ji', 'jiao_tui', 'jiao_shuai', 'jiao_h1', 'jiao_h2', 'fuz_xie', 'fuz_kun', 'fuz_dan', 'fuz_kang', 'fuz_yao', 'fuz_h1', 'fuz_h2',
      'yi_hang', 'yi_tao', 'yi_kan', 'yi_da', 'yi_she', 'yi_bao', 'yi_h1', 'yi_h2', 'tan_ji', 'tan_tao', 'tan_duo', 'tan_feng', 'tan_er', 'tan_h1', 'tan_h2',
      'shuo_qiu', 'shuo_xu', 'shuo_jie', 'shuo_li', 'shuo_bao', 'shuo_he', 'shuo_h1', 'shuo_h2', 'tou_shun', 'tou_sheng', 'tou_suo', 'tou_hui', 'tou_qing', 'tou_mo', 'tou_xiao', 'tou_h1', 'tou_h2'];
    for (const id of IDS) ok(SKT[id] && SKT[id].d && SKT[id].d.length > 10, '沒登記或沒說明 ' + id);
    for (const id of IDS.filter(k => /_h\d$/.test(k))) ok(SKT[id].way === 'luck' && SKT[id].luck && SKT[id].luck.kind && SKT[id].hid, '隱藏的沒有奇遇 ' + id);
    for (const id of ['fuz_xie', 'shuo_xu', 'tou_hui', 'shuo_h1']) ok(SKT[id].use === 'fight' && SHL_ATB.act(id).w === SKT[id].hv, '戰鬥主動沒進 ATB 表 ' + id);
    for (const pf of ['jiao', 'fuz', 'yi', 'tan', 'shuo', 'tou']) ok(skHowOf(pf).length >= 2, 'skHow 少了 ' + pf);
    ok(SKT.yi_hang.bk.at.includes('tianxing') && SKT.tou_mo.bk.at.includes('heishi'), '書不在店裡');
    for (const id of ['jiao_ji', 'fuz_dan', 'yi_da', 'yi_she', 'tan_duo', 'tan_er', 'shuo_li', 'shuo_bao', 'tou_suo', 'tou_xiao']) ok(SKT[id].teach.every(t => DEF[t.who]), '老師不存在 ' + id);

    // 1. 存檔：舊檔沒有 P.xz，讀檔補齊
    fresh(); delete P.xz; P.sk = null; skFix(); ok(P.xz && P.xz.maps && P.xz.noShe && P.xz.acc === 0, '舊檔沒補 P.xz');

    // 2. 走慣了、雪線：雪地腳程
    fresh(); spot();
    const snow0 = wx('snow', () => wxPace()); learn('jiao_zou'); const snow1 = wx('snow', () => wxPace());
    ok(snow0 < 1 && Math.abs((1 - snow1) - (1 - snow0) * 0.7) < 1e-6, `走慣了沒減三成 ${snow0}→${snow1}`);
    learn('jiao_h2'); ok(wx('snow', () => wxPace()) === 1, '雪線：雪地還是慢');
    out.snow = [snow0, snow1];

    // 3. 疾行、趕一程、認近路、腿不軟：100 步的分鐘
    fresh(); spot(); P.inv = []; fixEq();
    const base = mins(100);
    learn('jiao_ji'); const ji = mins(100); forget('jiao_ji');
    learn('jiao_jin'); const jin0 = mins(100); P.xz.maps[mapId()] = 3; const jin1 = mins(100); forget('jiao_jin');
    learn('jiao_gan'); skUse('jiao_gan'); const gan = mins(100); ok(skWhy('jiao_gan'), '趕一程沒有冷卻');
    out.pace = [base, ji, jin0, jin1, gan];
    ok(ji < base * 0.95 && ji > base * 0.85, '疾行沒快一成');
    ok(jin0 === base && jin1 < base * 0.95, '認近路不對');
    ok(gan < base * 0.8, '趕一程沒快三成');
    const f0 = P.fat; S.t = P.xz.gan + 1; tickPlayer({}); ok(P.fat >= f0 + 7, '趕一程到點沒累 ' + f0 + '→' + P.fat);
    fresh(); spot(); P.inv = []; fixEq(); P.fat = 90; const tired = mins(100); learn('jiao_tui'); const tui = mins(100);
    out.tui = [tired, tui]; ok(tired > base && tui === base, '腿不軟：疲累 90 還是慢');

    // 4. 日行百里：走路的疲累 −25%；千斤擔：超載時
    fresh(); spot(); P.inv = []; fixEq();
    const walk = (n) => { const f = P.fat; for (let i = 0; i < n; i++) tryMove(i % 2 ? -1 : 1, 0); return P.fat - f; };
    P.fat = 0; const w0 = walk(40); learn('jiao_h1'); P.fat = 0; const w1 = walk(40);
    out.walkFat = [w0, w1]; ok(w0 > 0 && w1 < w0 * 0.85, '日行百里沒少累');
    fresh(); spot(); addItem('ore_fe', 80); ok(loadTier() === 3, '超載沒到 ' + loadTier());
    const tb = () => { P.fat = 10; tickBody({}); return P.fat - 10; };
    const o0 = tb(); learn('fuz_h1'); const o1 = tb(); out.over = [o0, o1]; ok(o1 < o0 * 0.85, '千斤擔沒少累');

    // 5. 擔法、捆得緊、扛人
    fresh(); learn('fuz_dan'); const cap1 = carryCap(); forget('fuz_dan'); ok(cap1 === carryCap() + 10, '擔法沒 +10');
    P.inv = []; fixEq(); addItem('wood', 10); const cw0 = carryNow(); learn('fuz_kun'); const cw1 = carryNow(); out.kun = [cw0, cw1];
    ok(Math.abs(cw1 - cw0 * 0.8) < 0.11, '捆得緊沒 −20%');
    fresh(); spot(); P.inv = []; fixEq(); sackS().bags.push({ id: 999, at: 'back' });
    const bk0 = mins(100); learn('fuz_kang'); const bk1 = mins(100); out.kang = [base, bk0, bk1];
    ok(Math.abs((bk1 - base) - (bk0 - base) / 2) <= 4, '扛人沒把懲罰減半');
    sackS().bags.length = 0;

    // 6. 堤上、輕手、開鎖：跑條時間
    fresh(); spot();
    const ring = (m, label) => { const t = S.t, f = P.fat; actRing(m, label, () => passTime(m, { fat: 6 })); return [S.t - t, P.fat - f]; };
    const di0 = ring(40, '扛沙包'); learn('fuz_h2'); const di1 = ring(40, '扛沙包'); out.di = [di0, di1];
    ok(di1[0] <= 30 && di1[1] < di0[1], '堤上：時間或疲累沒少');
    const q0 = ring(20, '撬箱'); learn('tou_qing'); const q1 = ring(20, '撬箱'); ok(q1[0] <= 14 && q0[0] === 20, '輕手沒快三成 ' + q0 + ' ' + q1);
    const l0 = ring(20, '撬鎖'); learn('tou_suo'); const l1 = ring(20, '撬鎖'); ok(l1[0] < l0[0] * 0.6, '開鎖沒快一半');

    // 7. 開鎖：失手針不斷
    fresh(); learn('tou_suo'); addItem('pick', 3);
    const ck = Object.keys(S.cont).find(k => S.cont[k].lock);
    if (ck) { const lk = S.cont[ck].lock, n0 = countItem('pick'); let tries = 0; S.log.length = 0; for (let i = 0; i < 40; i++) { S.cont[ck].lock = lk; addItem('pick', 1); tries++; pickLock('cont', ck, true); } out.lock = [n0 + tries, countItem('pick'), logs(3)]; ok(countItem('pick') >= n0 + tries - S.log.filter(l => /開了|打開|喀/.test(l.t)).length * 0, '開鎖：針斷了'); ok(!S.log.some(l => /針斷/.test(l.t)), '開鎖：日誌還說斷了'); } else out.noLock = 1;

    // 8. 卸擔、虛張聲勢、撒灰、喝止、腰馬
    fresh(); spot(); addItem('wood', 5); addItem('bread', 2);
    const e1 = foe('bandit', 1); e1.aw = 1; ok(inFight(), '沒進打鬥');
    const dc0 = dodgeChance(); learn('fuz_xie'); skUse('fuz_xie');
    ok(!countItem('wood') && S.gitems.some(g => g.id === 'wood' && g.x === P.x), '卸擔：行囊沒放到地上');
    ok(Math.abs(dodgeChance() - dc0 - 0.1) < 1e-6, '卸擔：閃避沒 +10%');
    ok(skWhy('fuz_xie'), '卸擔可以連用');
    learn('shuo_xu'); window.XZ_ROLL = 0; e1.bar = 50; xzXu({ tgt: e1 });
    ok(e1.xzFear > 0 && e1.bar === 50 - vOf(FOE[e1.mon].spd) * ATB.BEAT, '虛張聲勢：沒退一息 ' + e1.bar); skUse('shuo_xu', e1);
    const wolf = foe('wolf', -1); wolf.bar = 50; xzXu({ tgt: wolf }); ok(!wolf.xzFear, '虛張聲勢對獸有效');
    ok(P.cds.shuo_xu > 0, '虛張聲勢沒冷卻');
    // 撒灰：被撒灰的打你，閃避 +30%；膽寒的打你，傷害 ×0.8
    const rec = []; const DC1 = dodgeChance, HM1 = hurtMult;
    dodgeChance = function () { const v = DC1(); rec.push(['d', v]); return v; }; hurtMult = function () { const v = HM1(); rec.push(['h', v]); return v; };
    try {
      learn('tou_hui'); skUse('tou_hui', e1); ok(e1.xzAsh > 0, '撒灰沒上身');
      const plain = DC1(); attack(e1, P); const d1 = rec.find(x => x[0] === 'd'), h1 = rec.find(x => x[0] === 'h');
      ok(rec.some(x => x[0] === 'd' && Math.abs(x[1] - plain - 0.3) < 1e-6), '撒灰：閃避沒 +30% ' + JSON.stringify(rec));
      ok(!h1 || h1[1] <= HM1() * 0.8 + 1e-6, '虛張聲勢：傷害沒 −20%');
    } finally { dodgeChance = DC1; hurtMult = HM1; }
    for (let i = 0; i < 4; i++) combatBeat(); ok(!e1.xzAsh && !e1.xzFear, '撒灰、膽寒沒退');
    learn('shuo_h1'); e1.bar = 90; e1.charged = 'h'; xzHe({ tgt: e1 });
    ok(e1.bar <= ATB.FULL - 2 * vOf(FOE[e1.mon].spd) * ATB.BEAT && !e1.charged, '喝止：沒退兩息或蓄力沒散');
    { const bb = foe('bandit', 0, 1); bb.boss = 1; bb.bar = 90; xzHe({ tgt: bb }); ok(bb.bar === 90, '喝止對首領有用'); learn('shuo_h2'); xzHe({ tgt: bb }); ok(bb.bar < 90, '坐下來談：首領還是喝不住'); }
    // 腰馬：重擊時傷害最多 −30%（負重過半）
    const FI = foeIntent, H2 = hurtMult; let hm = [];
    foeIntent = () => 'heavy'; hurtMult = function () { const v = H2(); hm.push(v); return v; };
    try {
      const hit = () => { hm = []; for (let i = 0; i < 40 && !hm.length; i++) { P.hp = P.maxHp || 100; e1.dead = 0; e1.charged = 'h'; e1.x = P.x + 1; e1.y = P.y; foeAct(e1); } return hm[0]; };
      const y0 = hit(); learn('fuz_yao'); P.inv = []; addItem('ore_fe', Math.ceil(carryCap() / ITEMS.ore_fe.w)); const y1 = hit();
      out.yao = [y0, y1]; ok(y0 && y1 && y1 < y0 * 0.75, '腰馬：重擊沒減');
    } finally { foeIntent = FI; hurtMult = H2; }

    // 9. 甩得掉：被追時每十步，追兵行動條退一整條
    fresh(); spot(); learn('jiao_shuai');
    const ch = foe('wolf', 6); ch.aw = 1; const fl = []; const F0 = UI.float; UI.float = function (x, y, t) { fl.push(t); return F0.apply(this, arguments); };
    try { for (let i = 0; i < 10; i++) { ch.x = P.x + 6; ch.y = P.y; ch.bar = 0; tryMove(i % 2 ? -1 : 1, 0); } } finally { UI.float = F0; }
    ok(fl.includes('甩開一步'), '甩得掉沒觸發 ' + P.xz.run);

    // 10. 議價：討價、看人下菜、行情、奇貨可居、大宗、包圓、開秤那天
    fresh(); S.t = Math.floor(S.t / 1440) * 1440 + 720;
    const qian = ent('np_qian'), sh = shopOf(qian); P.x = qian.x; P.y = qian.y + 1; P.gold = 5000;
    ok(!canTrade(qian), '錢四海不做買賣 ' + canTrade(qian));
    tradePanel(qian); PANEL.sel = ['b', 0]; let body = PANEL.render().body;
    ok(!/xz_tao/.test(body), '沒學討價就有討價鈕');
    learn('yi_tao', 'yi_kan', 'yi_hang', 'yi_h1'); closePanel(); tradePanel(qian); PANEL.sel = ['b', 0]; body = PANEL.render().body;
    ok(/data-act="xz_tao"|xz_tao/.test(body), '討價鈕沒出來');
    ok(/掌櫃今天缺/.test(body), '看人下菜沒寫');
    ok(/明天/.test(body), '奇貨可居沒寫');
    const id0 = S.shops[sh][0].id, bp0 = buyPrice(qian, id0, S.shops[sh][0].q);
    ok(/行情/.test(body) || !Object.values(SHL_DATA.PRICES || {}).some(t => t[id0]), '行情沒寫');
    window.XZ_ROLL = 0; PANEL.on.xz_tao.call(PANEL); const bp1 = buyPrice(qian, id0, S.shops[sh][0].q);
    out.tao = [bp0, bp1]; ok(bp1 < bp0 && bp1 >= Math.floor(bp0 * 0.88), '討價成了沒便宜一成');
    ok(/讓/.test(xzHaggle(qian, 'b', id0)), '一天能討兩次');
    P.xz.tao = {}; window.XZ_ROLL = 0.999; xzHaggle(qian, 'b', id0); ok(buyPrice(qian, id0, S.shops[sh][0].q) === bp0 && /不讓/.test(xzHaggle(qian, 'b', id0)), '討價失敗沒封這家');
    closePanel(); P.xz.tao = {};
    // 大宗：買五件退 5%
    const row = S.shops[sh].slice().sort((a, c) => buyPrice(qian, c.id, c.q) - buyPrice(qian, a.id, a.q))[0];
    const deal = (k, have) => { row.n = have; if (!S.shops[sh].includes(row)) S.shops[sh].push(row); const pr = buyPrice(qian, row.id, row.q), g = P.gold; buy(qian, S.shops[sh].indexOf(row), k); return [g - P.gold, pr * k]; };
    const da0 = deal(5, 10); learn('yi_da'); const da1 = deal(5, 10); out.da = [da0, da1];
    ok(da0[0] === da0[1] && da1[0] === da1[1] - Math.floor(da1[1] * 0.05), '大宗沒退半成');
    forget('yi_da'); learn('yi_bao'); const bo = deal(3, 3); ok(bo[0] === bo[1] - Math.floor(bo[1] * 0.1), '包圓沒讓一成 ' + bo);
    forget('yi_bao'); learn('yi_h2'); P.xz.seas = ''; const k1 = deal(1, 5); ok(k1[0] === k1[1] - Math.floor(k1[1] * 0.1), '開秤那天：這季第一筆沒讓');
    const k2 = deal(1, 5); ok(k2[0] === k2[1], '開秤那天：第二筆也讓');
    out.qian = P.xz.qian; ok(P.xz.qian > 0, '錢四海的買賣額沒記');

    // 11. 賒：熟店錢不夠能賒，過期不還不再賒
    fresh(); S.t = Math.floor(S.t / 1440) * 1440 + 720;
    const q2 = ent('np_qian'), s2 = shopOf(q2); P.x = q2.x; P.y = q2.y + 1; P.gold = 0;
    const setFam = (n) => { q2.aff = n; };
    setFam(TY_REL.TIERS.known); const sheP = buyPrice(q2, S.shops[s2][0].id, S.shops[s2][0].q);
    ok(buy(q2, 0, 1), '沒學賒就賒到了');
    learn('yi_she'); const why = buy(q2, 0, 1);
    out.she = [sheP, tyFam(q2.def), why, tyS().debt[q2.def]];
    if (sheP <= XZ.SHE.n && tyFam(q2.def) >= TY_REL.TIERS.known) {
      ok(!why && tyS().debt[q2.def] && tyS().debt[q2.def].xz, '熟店賒不到 ' + why);
      S.t += 1440 * 11; dawn(); ok(P.xz.noShe[q2.def], '賒了不還還能再賒');
    }

    // 12. 探聞：假傳聞與判斷、順藤摸瓜、最後一回、多聽一段、套話、記人、風聲、耳目
    fresh(); spot();
    window.XZ_FAKE = true; const fk = rumorNew(); ok(fk && fk.fake, '假傳聞沒出來');
    learn('tan_h1'); window.XZ_FAKE = true; const fk2 = rumorNew(); ok(/餌|舊聞/.test(fk2.judge), '順藤摸瓜沒標出假的 ' + fk2.judge);
    forget('tan_h1'); window.XZ_FAKE = true; window.XZ_ROLL = 0; const fk3 = rumorNew(); ok(/懸/.test(fk3.judge) && RUMOR_JUDGE[fk3.kind] === fk3.judge, '聽話聽音：判斷對的時候沒說懸');
    window.XZ_FAKE = true; window.XZ_ROLL = 0.999; const fk4 = rumorNew(); ok(!/懸/.test(fk4.judge), '聽話聽音：判斷錯的時候也說懸');
    window.XZ_ROLL = undefined;
    // 到了假傳聞說的那一帶：說一聲是訛傳，只說一次；機率一成以下
    ok(XZ.FAKE_P < 0.1, '假傳聞太常見 ' + XZ.FAKE_P);
    { const ar = AREAS.find(a => a[0] === fk.a), px = P.x, py = P.y; S.npc.fx = S.npc.fx.filter(f => f.a !== fk.a);
      const c = ar && areaSpot(ar, (x, y) => passable(x, y)); ok(c, '找不到假傳聞那一帶 ' + fk.a);
      if (c) { P.x = c[0]; P.y = c[1]; const n0 = S.log.length; tickPlayer({}); tickPlayer({}); const said = S.log.slice(n0).filter(l => /訛傳|舊聞/.test(l.t)).length; ok(said >= 1 && said === S.log.slice(n0).filter(l => /訛傳|舊聞/.test(l.t) && l.t.includes(fk.a)).length && fk.told, '到了假傳聞那一帶沒說是訛傳 ' + said); }
      P.x = px; P.y = py; }
    learn('tan_h2'); let mk = null; const GD = gdSetTgt; gdSetTgt = (o) => { mk = o; };
    try { window.XZ_FAKE = true; P.gold = 500; hearRumor(S.ents.find(e => e.k === 'npc' && DEF[e.def] && DEF[e.def].inn)); } finally { gdSetTgt = GD; }
    out.mark = mk; ok(mk && (mk.a || mk.m), '最後一回沒標地圖');
    if (typeof seHearthTales === 'function') { S.log.length = 0; seHearthTales(); ok(!/爐邊又有人/.test(logs(20)), '沒學多聽一段就多一段'); learn('tan_duo'); seHearthTales(); ok(/爐邊又有人/.test(logs(20)), '多聽一段：圍爐沒多一段'); }
    const nb = S.ents.find(e => e.k === 'npc' && !e.dead && DEF[e.def] && !DEF[e.def].guard && !isKid(e) && !DEF[e.def].inn);
    nb.aff = 0; interactPanel(nb); ok(!talkOpts(nb, 0).some(o => o.act === 'xz_tao'), '沒學套話就有');
    learn('tan_tao'); window.XZ_ROLL = 0; ok(talkOpts(nb, 0).some(o => o.act === 'xz_tao'), '套話沒出來');
    const t1 = xzTaoTalk(nb); out.tao2 = t1; ok(nb.aff === -3 && /起了疑心/.test(t1), '交情淺沒起疑');
    ok(talkOpts(nb, 0).find(o => o.act === 'xz_tao').dis, '一天能套兩次');
    window.XZ_ROLL = undefined;
    closePanel(); headClose();
    ok(!/記得/.test(talkCardWho(nb)), '沒學記人就有'); learn('tan_ji'); P.xz.met[nb.def] = 1; out.ji = talkCardWho(nb).replace(/<[^>]+>/g, ' ').trim(); ok(/記得/.test(talkCardWho(nb)), '記人沒多一行');
    // 風聲：明天的大事件，今天清晨先聽到
    const FR = EVT_DEFS.flood.roll; window.EVT_RAND = 1; evtS().gap = 0;
    const D1 = day() + 1; EVT_DEFS.flood.roll = (d) => (d === D1 ? 'huiyao' : null);
    try { learn('tan_feng'); ok(xzForecast() && xzForecast().k === 'flood', '風聲：預報不到'); S.log.length = 0; xzFengTick(); ok(/風聲/.test(logs()), '風聲沒寫進日誌'); }
    finally { EVT_DEFS.flood.roll = FR; window.EVT_RAND = undefined; }
    ok(!S.evt.cur, '預報把事件開起來了');
    // 耳目：客棧掌櫃那裡養一個，隔天清晨捎話
    const inn = S.ents.find(e => e.k === 'npc' && DEF[e.def] && DEF[e.def].inn && DEF[e.def].shop === 'hy_inn');
    learn('tan_er'); P.gold = 100; interactPanel(inn); ok(talkOpts(inn, 0).some(o => o.act === 'xz_ear'), '客棧沒有耳目選項');
    HEAD.on.xz_ear.call(HEAD); ok(P.gold === 80 && P.xz.ear && P.xz.ear.town === 'huiyao', '耳目沒收錢');
    headClose(); S.log.length = 0; xzEarTick(); ok(/耳目/.test(logs()) && /告示/.test(logs()), '耳目沒捎話 ' + logs());
    P.xz.ear.until = day() - 1; xzEarTick(); ok(!P.xz.ear, '耳目到期沒收掉');

    // 13. 說服：求情、講理、借勢、做保
    fresh(); learn('shuo_qiu');
    const gd = S.ents.find(e => e.k === 'npc' && DEF[e.def] && DEF[e.def].guard);
    lawSt().w = 50; lawSt().mode = 'fine';
    ok(meetOpts('fine').some(o => o[0] === 'xz_plead'), '罰金沒有說幾句');
        window.XZ_ROLL = 0; S.arrest = gd.id; lawChoose('xz_plead', gd); ok(!lawSt().mode, '求情成了沒放行 ' + logs(3));
    lawSt().mode = 'fine'; S.t += 2; window.XZ_ROLL = 0.999; const w0x = lawSt().w; lawChoose('xz_plead', gd); ok(lawSt().w > w0x && !meetOpts('fine').some(o => o[0] === 'xz_plead'), '求情失敗沒加通緝或還能再求');
    closePanel(); window.XZ_ROLL = undefined;
    lawSt().mode = 'fine'; const fineTxt0 = meetText('fine'); learn('shuo_li'); const fineTxt1 = meetText('fine');
    const num = (t) => (String(t).match(/(\d+) 兩/) || [])[1];
    out.fine = [num(fineTxt0), num(fineTxt1)]; ok(Math.abs(+num(fineTxt1) - +num(fineTxt0) * 0.8) <= 1, '講理：罰金沒少兩成');
    const C = { wcase: 30 }, rc0 = rescueCost('r_star', C); learn('shuo_bao'); ok(rescueCost('r_star', C) === Math.ceil(rc0 * 0.75), '做保：撈人沒便宜');
    learn('shuo_jie'); const fx = (f) => { S.rep = S.rep || {}; const fc = xzFacOf(gd); if (fc) S.rep[fc] = f; return xzJie(gd); };
    ok(fx(30) === 0.15 && fx(0) === 0, '借勢不對 ' + xzFacOf(gd));

    // 14. 勸和、求情：拒馬、骰坊盯梢、鬥毆；好說話：東口關
    fresh();
    const sol = S.ents.find(e => e.k === 'npc' && e.def && /qq/.test(e.def)) || S.ents.find(e => e.k === 'npc');
    if (typeof qqTollHead === 'function') {
      qqTollHead(sol); const r0 = HEAD && HEAD.rows ? HEAD.rows().flat().map(o => o.act) : [];
      headClose(); learn('shuo_he', 'shuo_qiu'); qqTollHead(sol); const r1 = HEAD && HEAD.rows ? HEAD.rows().flat().map(o => o.act) : [];
      out.qq = [r0.join(), r1.join()];
      if (r1.length) { ok(!r0.includes('xz_he') && r1.includes('xz_he') && r1.includes('xz_plead'), '拒馬沒有勸和、說幾句');
        window.XZ_ROLL = 0; const g1 = P.gold; HEAD.on.xz_he.call(HEAD); ok(qqS().paid === day() && P.gold === g1, '勸和成了沒放行'); window.XZ_ROLL = undefined; }
      headClose();
    }
    if (STIR.brawl) {
      const ev = { key: "tst", id: "brawl", d: { on: 1 } };
      const e2 = S.ents.find(e => e.k === 'npc');
      const o = STIR.brawl.btn(ev, e2); ok(o.some(x => /勸和/.test(x.label)), '鬥毆沒有勸和');
    }

    // 15. 偷竊：順手、聲東擊西、摸底、銷贓、燈下黑、空營、眼觀六路
    fresh(); spot();
    const by = S.ents.find(e => e.k === 'npc' && !e.dead); by.x = P.x + 1; by.y = P.y; by.st = 'w';
    const sp = []; const SP = spotted; spotted = function (o) { const r = SP(o); sp.push(r.length); return r; };
    try {
      S.gitems.push({ id: 'bread', n: 1, x: P.x, y: P.y, z: 0, dt: day() });
      learn('tou_shun'); window.XZ_ROLL = 0; pickup();
    } finally { spotted = SP; window.XZ_ROLL = undefined; }
    out.shun = sp; ok(!sp.length || sp.every(n => n === 0), '順手：還是被看見');
    learn('tou_sheng'); P.face = [1, 0]; const nb2 = S.ents.find(e => e.k === 'npc' && !e.dead && e !== by); nb2.x = P.x + 5; nb2.y = P.y;
    skUse('tou_sheng'); ok(nb2.xzLook > 0 && !witnesses({}).includes(nb2), '聲東擊西：沒人轉頭');
    ok(skWhy('tou_sheng'), '聲東擊西沒冷卻');
    const mark = foe('wolf', 4, 1); mark.xzLook = 2; ok(!notices(mark), '聲東擊西：獸還是發覺');
    learn('tou_mo'); const vic = S.ents.find(e => e.k === 'npc' && !e.dead && !isKid(e)); vic.gold = 37;
    const so = talkOpts(vic, 1).find(o => o.act === 'steal'); ok(!so || /最值錢/.test(so.extra || ''), '摸底沒寫');
    const it = { id: 'ore_cu', n: 1, st: 1 };
    const fence = S.ents.find(e => e.k === 'npc' && shopOf(e) && SHOPS[shopOf(e)].fence);
    if (fence) { const sp0 = sellPrice(fence, it); learn('tou_xiao'); ok(!sp0 || sellPrice(fence, it) > sp0, '銷贓沒多賣'); }
    learn('tou_h1'); P.inv = []; addItem('bread', 1); P.inv[P.inv.length - 1].st = 1; window.XZ_ROLL = 0; confiscate(); window.XZ_ROLL = undefined;
    ok(P.inv.some(i => i.id === 'bread' && i.st), '燈下黑：沒藏住');
    if (typeof kaEmbAudit === 'function') { learn('tou_h2'); const w1x = P.wanted; for (let i = 0; i < 5; i++) kaEmbAudit(1); ok(P.wanted === w1x, '空營：還是被查'); }
    if (typeof xbRoadEvent === 'function') { learn('jiao_25'); window.XZ_ROLL = 0; ok(xbRoadEvent('rob', 10) === null, '眼觀六路：北郊攔路沒躲掉'); window.XZ_ROLL = undefined; }

    out.err = S.log.filter(l => /undefined|NaN/.test(l.t)).map(l => l.t).slice(0, 3);
    ok(!out.err.length, '日誌有 undefined／NaN');
    return { fail, out };
  });
  console.log(JSON.stringify(r.out));
  if (errs.length) console.log('ERR', errs.slice(0, 5));
  if (r.fail.length || errs.length) { console.log('FAIL', JSON.stringify(r.fail, null, 1)); process.exitCode = 1; } else console.log('skx_wj ok');
  await b.close();
})();
