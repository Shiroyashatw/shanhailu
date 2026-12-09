// V2-JA 鎮西城的城鎮系統：王法的喊官機率（0.81、夜裡 ×0.7）、白虎兵當差役（看見就盤查、喊了就跑過來）、
// 東口關盤查（嫌疑翻擔子的進度環與紅「！」、沒東西瞄一眼、通緝補罰金／塞錢／潛入／離開、重犯自首進將軍府西邊的牢、死罪的選項）、
// 白虎軍聲望 10 免過路費、將軍府的兩張固定懸賞（接、殺、交）與罰金／自首／投白虎軍、城況第三欄（起手值、日結、不吃獸潮）、
// 第三套物價（平均 × 係數夾在兩鎮之間；瘴艾、蟾酥）、白虎營軍需折扣、總坊總社的行會與鍛爐藥爐、人事補位、二房東的錢、精工大囊的門檻、說明頁、存讀檔；
// 截圖到 /tmp/v2ja/
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const url = 'file://' + path.resolve(__dirname, '../index.html');
const SHOT = '/tmp/v2ja'; fs.mkdirSync(SHOT, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url + '?audio=0'); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents);
  const shot = async (n, ms) => { await p.waitForTimeout(ms || 400); await p.screenshot({ path: `${SHOT}/${n}.png` }); };
  const fails = [], outs = {};
  const run = async (fn, arg) => { const r = await p.evaluate(fn, arg); fails.push(...r.fail); Object.assign(outs, r.out || {}); return r; };

  // 1. 到鎮西；城況、王法的數
  await run(() => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    window.at = (h, d) => { S.t = (d === undefined ? Math.floor(S.t / 1440) : d) * 1440 + h * 60; SHL_TIME._force({ wx: 'clear' }); };
    window.who = (id) => S.ents.find(e => e.def === id && !e.dead);
    window.rest = () => { P.fat = 0; P.sat = 80; P.thirst = 0; P.hp = maxHp(); };
    window.clean = () => { clearW(0); const s = lawSt(); s.case = null; s.pass = 0; s.mode = null; s.gate = 0; S.arrest = null; P.inv = P.inv.filter(i => !i.st); headClose(); closePanel(); delete zxS().gk; zxS().paid = -1; };
    at(10, 3); rest(); P.gold = 2000; gotoMap('zhenxi', 100, 40); P.x = 60; P.y = 40;
    ok(mapId() === 'zhenxi' && townHere().id === 'zhenxi', '到不了鎮西');
    const t = twOf('zhenxi'); out.tw = [t.P, t.T, t.O, t.Gnom, TWD.K_TAX.zhenxi];
    ok(t.P === 60 && t.T === 600 && t.O === 65 && t.Gnom === 3 && t.Geff === 3 && TWD.K_TAX.zhenxi === 1.94, '鎮西城況起手不對 ' + out.tw);
    ok(TW_IDS.includes('zhenxi') && twNow() === t, '鎮西不是城況的鎮');
    const P0 = LAW.P_DETECT, base = clamp(P0.a + P0.kO * HY.O + P0.kG * HY.Gnom, P0.lo, P0.hi);
    out.base = base; ok(Math.abs(base - 0.81) < 1e-9 && jurHere() === 'wang', '王法的喊官機率不是 0.81 ' + base);
    const vil = who('zx_wash') || who('zx_v1'); at(23); const pn = reportP(vil); at(10); const pd = reportP(vil);
    ok(Math.abs(pn / pd - LAW.NIGHT_MULT) < 0.02 || pn === P0.lo, '夜裡沒有 ×0.7 ' + [pn, pd]);
    // 白虎兵是差役：親眼看見就記下要盤查；重犯在附近就走過來
    const pat = S.ents.find(e => DEF[e.def].guard && /^zx_(pat|sol)/.test(e.def) && !e.dead && e.st !== 's');
    ok(pat, '鎮西沒有巡街的白虎兵');
    clean(); lawCrime('assault', { victim: vil }, [pat]); ok(lawSt().pend && lawSt().pend.c[0].id === 'assault', '白虎兵看見了不記');
    clean(); lawSt().w = 55; P.wanted = 3; P.x = pat.x + 4; P.y = pat.y; if (!passable(P.x, P.y)) P.x = pat.x - 4;
    const x0 = pat.x, y0 = pat.y; pat._lost = 0; const r = guardTurn(pat);
    ok(r && pat._law === 1, '重犯在眼前，白虎兵沒有過來');
    out.chase = [x0, y0, pat.x, pat.y];
    clean(); pat._law = 0;
    // 城況日結：鎮西也結、不出 NaN；獸潮只算灰窯
    const T0 = t.T; townsDawn(); S.t += 1440; townsDawn(); out.T = [T0, t.T, t.P, t.O];
    ok([t.T, t.P, t.O].every(v => typeof v === 'number' && !isNaN(v)) && t.Geff === 3, '鎮西日結壞了 ' + out.T);
    return { fail, out };
  });

  // 2. 東口關：嫌疑帶贓物 → 擋路、翻擔子（進度環）→ 頭上紅「！」→ 受查充公
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    clean(); at(10); rest();
    lawSt().w = 10; P.wanted = 1; P.inv.push({ id: 'herb_zx', n: 2, st: 1, sd: day() }); zxS().paid = day();
    const g = who('zx_toll1'); g.x = 93; g.y = 38; P.x = 91; P.y = 40;
    window.ZX_ROLL = 0.01; window.ACT_FAST = false; FLOATS.length = 0;
    const moved = tryMove(-1, 0); window.ZX_ROLL = null;
    ok(moved === false && P.x === 91 && ACT && ACT.label === '翻行囊', '東口關沒有攔下來翻擔子 ' + [P.x, ACT && ACT.label]);
    ok(Math.abs(g.x - P.x) + Math.abs(g.y - P.y) === 1, '守卒沒有橫身擋路 ' + [g.x, g.y]);
    out.g = [g.x, g.y];
    return { fail, out };
  });
  await shot('01_gate_search', 300);
  await p.waitForFunction(() => !ACT, null, { timeout: 5000 });
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    window.ACT_FAST = true; const g = who('zx_toll1');
    ok(HEAD && HEAD.e === g && g._mk && g._mk.c === 'warn', '翻出贓物頭上沒有紅「！」');
    if (!HEAD) return { fail, out };
    const acts = HEAD.rows()[0].map(x => x.act); out.acts = acts;
    ok(['zg_accept', 'zg_talk', 'zg_flee', 'zg_fight'].every(a => acts.includes(a)), '盤查選項不對 ' + acts);
    return { fail, out };
  });
  await shot('02_gate_found');
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    HEAD.on.zg_accept(); ok(!hasStolen() && !lawSt().case && zxS().gk === day(), '受查沒有充公或放行');
    const x0 = P.x; zxS().paid = day(); tryMove(-1, 0); ok(P.x === x0 - 1 && !HEAD, '查過了還攔 ' + P.x);
    // 沒東西的嫌疑：一成五被瞄一眼，照樣過
    clean(); lawSt().w = 10; P.wanted = 1; zxS().paid = day(); P.x = 91; P.y = 40; window.ZX_ROLL = 0.1; const n0 = S.log.length;
    tryMove(-1, 0); window.ZX_ROLL = null; ok(P.x === 90 && S.log.slice(n0).some(m => m.t === LAWS.gate.t1pass), '沒東西的沒被瞄一眼就過 ' + P.x);
    // 身上有贓物沒擲中（五成）：直接過
    clean(); lawSt().w = 10; P.wanted = 1; P.inv.push({ id: 'herb_zx', n: 1, st: 1, sd: day() }); zxS().paid = day(); P.x = 91; P.y = 40; window.ZX_ROLL = 0.7;
    tryMove(-1, 0); window.ZX_ROLL = null; ok(P.x === 90 && !ACT && !HEAD, '贓物沒擲中還是攔了');
    return { fail, out };
  });

  // 3. 通緝：補罰金 round(0.2 × W²÷10)、塞錢、潛入、離開；重犯自首進牢；死罪的選項
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    clean(); lawSt().w = 30; P.wanted = 2; zxS().paid = day(); P.x = 91; P.y = 40;
    const g = who('zx_toll1'); g.x = 93; g.y = 38; tryMove(-1, 0);
    const acts = HEAD && HEAD.rows()[0].map(x => x.act); out.t2 = acts;
    ok(acts && acts.join() === 'zg_fine,zg_bribe,zg_sneak,zg_leave', '通緝的選項不對 ' + acts);
    out.fine = fineOf(); ok(fineOf() === Math.round(0.2 * 30 * 30 / 10), '罰金不是 0.2 × W²÷10 ' + fineOf());
    return { fail, out };
  });
  await shot('03_gate_wanted');
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const g0 = P.gold, f = fineOf(); HEAD.on.zg_fine(); ok(P.gold === g0 - f && zxS().gk === day(), '補罰金沒扣錢或沒放行');
    tryMove(-1, 0); ok(P.x === 90, '補了罰金還進不去');
    // 塞錢：八成五；失手記妨礙、不放行
    clean(); lawSt().w = 30; P.wanted = 2; zxS().paid = day(); P.x = 91; P.y = 40; tryMove(-1, 0);
    window.ZX_ROLL = 0.99; const w0 = lawSt().w; HEAD.on.zg_bribe(); window.ZX_ROLL = null; ok(lawSt().w > w0 && zxS().gk !== day() && P.x === 91, '塞錢失手沒記妨礙');
    // 潛入成功：進到門裡
    tryMove(-1, 0); window.ZX_ROLL = 0.01; HEAD.on.zg_sneak(); window.ZX_ROLL = null; ok(P.x === 88 && zxS().gk === day(), '潛入沒有進門 ' + P.x);
    // 離開：人留在關外
    clean(); lawSt().w = 30; P.wanted = 2; P.x = 91; P.y = 40; tryMove(-1, 0); HEAD.on.zg_leave(); ok(P.x === 91 && !HEAD, '離開不對');
    // 重犯：潛入、自首、離開；自首押進將軍府西邊的牢
    clean(); lawSt().w = 55; P.wanted = 3; P.x = 91; P.y = 40; tryMove(-1, 0);
    out.t3 = HEAD && HEAD.rows()[0].map(x => x.act); ok(out.t3 && out.t3.join() === 'zg_sneak,zg_surr,zg_leave', '重犯的選項不對 ' + out.t3);
    HEAD.on.zg_surr(); ok(lawSt().case && P.x === 18 && P.y === 8 && jailName().includes('牢'), '自首沒進鎮西的牢 ' + [P.x, P.y]);
    out.jail = jailName();
    return { fail, out };
  });
  await shot('04_jail');
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    closePanel(); clean(); P.x = 91; P.y = 40;
    // 死罪：潛入（減半）、束手、逃、拒捕
    lawSt().w = 85; lawSt().felony = true; P.wanted = 4; tryMove(-1, 0);
    out.t4 = HEAD && HEAD.rows()[0].map(x => x.act); ok(out.t4 && out.t4.join() === 'zg_sneak,zg_submit,zg_flee,zg_fight', '死罪的選項不對 ' + out.t4);
    ok(Math.abs(zxSneakP(4) - zxSneakP(2) * 0.5) < 1e-9, '死罪潛入沒有減半');
    window.ZX_ROLL = 0.99; HEAD.on.zg_sneak(); window.ZX_ROLL = null;
    out.t4b = HEAD && HEAD.rows()[0].map(x => x.act); ok(out.t4b && !out.t4b.includes('zg_sneak'), '死罪潛入失手還能再潛');
    headClose(); clean();
    // 白虎軍聲望 10：免過路費
    P.x = 91; P.y = 40; zxS().paid = -1; facRep('warlord', 10 - repOf('warlord'), '測試'); const g0 = P.gold;
    tryMove(-1, 0); ok(P.x === 90 && !HEAD && P.gold === g0, '聲望 10 還收過路費');
    facRep('warlord', -repOf('warlord'), '測試');
    P.x = 91; P.y = 40; zxS().paid = -1; tryMove(-1, 0); ok(HEAD && HEAD.rows()[0][0].act === 'zx_pay', '沒聲望不收過路費'); headClose();
    return { fail, out };
  });

  // 4. 將軍府：懸賞榜兩張（接、殺、交）；書辦的罰金、自首、投白虎軍
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    clean(); at(10); P.x = 34; P.y = 20;
    ODEF[O.ZX_BOUNTY].use(34, 19); const L = boardQuests().map(q => q.id + ':' + q.reward); out.board = L;
    ok(PANEL && L.includes('b_zz_toad:45') && L.includes('b_zz_bandit:40') && L.length === 2, '懸賞榜不對 ' + L);
    return { fail, out };
  });
  await shot('05_bounty_board');
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    closePanel(); const q = S.quests.find(x => x.id === 'b_zz_toad');
    questTake(q); ok(q.status === 'active', '接不了瘴蟾的懸賞');
    for (let i = 0; i < 3; i++) KILL_HOOKS.forEach(f => f({ k: 'mon', mon: 'zz_toad', x: 1, y: 1, inv: [], id: 'tt' + i }));
    out.prog = q.prog; ok(q.status === 'done' || q.prog >= 3, '殺瘴蟾沒算 ' + q.prog);
    const g0 = P.gold; questClaim(q); ok(q.status === 'claimed' && P.gold - g0 >= 45, '交不了瘴蟾的懸賞 ' + (P.gold - g0));
    genQuests('zhenxi'); ok(boardQuests().every(x => x.fixed), '鎮西的榜貼了隨機委託');
    const e = who('zx_clerk'); P.x = e.x; P.y = e.y + 1;
    const acts = talkOpts(e).map(o => o.act); out.clerk = acts;
    ok(acts.includes('law') && acts.includes('bh') && acts.includes('zx_fu'), '書辦沒有鎮衙、投白虎軍、懸賞 ' + acts);
    lawSt().w = 30; P.wanted = 2; ok(payoffCost() === Math.round(0.5 * 30 * 30 / 10), '將軍府的罰金不是 0.5 × W²÷10 ' + payoffCost()); clean();
    return { fail, out };
  });

  // 5. 物價、軍需折扣、行會、鍛爐藥爐、人事、二房東、精工大囊
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const Z = SHL_DATA.PRICES.zhenxi, H = SHL_DATA.PRICES.huiyao, D = SHL_DATA.PRICES.duyin;
    let bad = []; for (const k in Z) { const a = H[k], b = D[k]; if (a !== undefined && b !== undefined && (Z[k] < Math.min(a, b) || Z[k] > Math.max(a, b))) bad.push(k); }
    ok(!bad.length, '鎮西的價沒夾在兩鎮之間 ' + bad);
    const avg = (k, m) => Math.min(Math.max(H[k], D[k]), Math.max(Math.min(H[k], D[k]), Math.round((H[k] + D[k]) / 2 * m)));
    for (const [k, m] of [['ore_cu', 1.1], ['salt', 0.8], ['bread', 0.9]]) if (H[k] !== undefined && D[k] !== undefined) ok(Z[k] === avg(k, m), `${k} 的價不對 ` + [Z[k], H[k], D[k]]);
    ok(Z.zhang_ai === 4 && Z.chan_su === 9 && SHOPS.zx_apoth.prices === Z, '瘴艾、蟾酥的價或店的行情不對');
    out.px = { ore_cu: [H.ore_cu, D.ore_cu, Z.ore_cu], salt: [H.salt, D.salt, Z.salt] };
    const st = who('zx_star'); P.x = st.x; P.y = st.y + 1;
    ok(sellPrice(st, { id: 'chan_su', n: 1 }) > 0 && buysMult('hy_market', { id: 'chan_su' }) === 0, '蟾酥不是只有鎮西收');
    // 白虎營軍需：營兵九折
    const qm = who('zx_qm'), p0 = buyPrice(qm, 'helm'); const keep = S.mil; S.mil = null; const X = milS(); X.svc = 1; X.f = 'wl'; X.wr = 1;
    const p1 = buyPrice(qm, 'helm'); out.camp = [p0, p1]; ok(Math.abs(p1 / p0 - 0.9) < 0.03, '營兵在白虎營軍需沒打九折 ' + [p0, p1]);
    X.wr = 3; ok(Math.abs(buyPrice(qm, 'helm') / p0 - 0.8) < 0.03, '百夫長沒打八折'); S.mil = keep;
    // 總坊、總社：行會、鍛爐、藥爐
    const sm = who('zx_smith'), hb = who('zx_herb');
    ok(talkOpts(sm).some(o => o.act === 'guild') && talkOpts(hb).some(o => o.act === 'guild'), '總坊、總社沒有行會');
    guildPanel(sm); ok(PANEL && /洪爐會/.test(document.querySelector('#panel') ? document.querySelector('#panel').textContent : '洪爐會'), '總坊的行會面板打不開'); closePanel();
    ok(craftSkAt(22, 49, OB[K(22, 49)]) === 'duan' && craftSkAt(66, 45, OB[K(66, 45)]) === 'yao', '總坊的鐵砧、總社的藥爐不能用');
    const cs = craftStation({ sk: 'duan', place: 'zx_forge' }); out.forge = [cs.name, cs.why]; ok(cs.name === '洪爐會總坊的鐵砧', '鍛爐名字不對 ' + cs.name);
    // 人事：十個職位、清晨補位跑得動
    ok(['zx_star', 'zx_clerk', 'zx_smith', 'zx_monk'].every(id => SEAT[id] && SEAT[id].town === 'zhenxi' && S.npc.seats[id]), '鎮西的職位沒登記');
    npcDawn('zhenxi');
    // 二房東的錢不記在灰窯客棧
    const host = S.ents.find(e => DEF[e.def].zxInn === 'jiao'); S.cash.hy_inn = 123; at(21); P.gold = 500; zxLodge(host); ok(tillOf(host) === 'zx_host', '二房東的錢記到灰窯客棧 ' + tillOf(host));   // 帳的細節在 zx2（睡到清晨店家本錢會重補）
    at(10); rest();
    // 精工大囊：天星聲望 25
    S.shops.zx_market = SHOPS.zx_market.daily(); const i = S.shops.zx_market.findIndex(s => s.id === 'bag_fine');
    facRep('star', -repOf('star'), '測試'); P.gold = 1000; const why = buy(st, i, 1); ok(why && why.includes('25') && !countItem('bag_fine'), '聲望不到也買得到精工大囊');
    facRep('star', 25, '測試'); buy(st, i, 1); ok(countItem('bag_fine') === 1, '聲望到了買不到精工大囊');
    ok(helpPages().some(pg => pg[0] === '鎮西的規矩') && HELP_CAT['鎮西的規矩'] === 4, '說明頁沒有鎮西的規矩');
    return { fail, out };
  });
  // 6. 城況頁（三欄）與天星的價
  await run(() => { closePanel(); facPanel('town'); const t = document.body.textContent; return { fail: /鎮西城/.test(t) ? [] : ['城況頁沒有鎮西'], out: {} }; });
  await shot('06_town_tab');
  await run(() => { closePanel(); const st = who('zx_star'); P.x = st.x; P.y = st.y + 1; P.inv.push({ id: 'ore_cu', n: 5 }, { id: 'chan_su', n: 3 }, { id: 'zhang_ai', n: 4 }); tradePanel(st); return { fail: PANEL ? [] : ['天星的店打不開'], out: {} }; });
  await shot('07_star_prices');

  // 7. 存讀檔：城況、懸賞留著
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    closePanel(); twOf('zhenxi').T = 777; const o = serialize();
    ok(o && loadState(o), '讀檔失敗'); ok(twOf('zhenxi').T === 777 && S.quests.find(q => q.id === 'b_zz_toad').status === 'claimed', '存讀檔後鎮西的城況、懸賞不見了');
    // 舊存檔沒有鎮西的城況：補起手值
    delete S.towns.zhenxi; delete S.towns.pulse.zhenxi; ok(twOf('zhenxi').T === 600 && S.towns.pulse.zhenxi, '舊存檔沒補鎮西的城況');
    ok(S.v === 3, '存檔版本動了');
    return { fail, out };
  });

  console.log(JSON.stringify(outs, null, 1));
  console.log('ERRS', JSON.stringify(errs));
  await b.close();
  if (fails.length || errs.length) { console.log('FAIL\n' + fails.join('\n')); process.exit(1); }
  console.log('zxtown ok');
})();
