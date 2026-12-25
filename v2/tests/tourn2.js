// V2-JA 山會（鎮西城）：曆法（秋 18 日＝第 78 日、前 20 日開報名；天下會第 258 日）、資格（名聲／名次／帖子）、報名費與洪爐會免費、
// 交件要上品、總坊門口的報名榜與長案、16 人兩天四輪的對戰表、白虎營校場的白灰圈與圍觀的兵民、主持與醫官、獎（銀兩、西山魁首、軍閥聲望）、存讀檔；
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
  const shot = async (n, pre) => { if (pre) await p.evaluate(pre); await p.waitForTimeout(350); await p.evaluate(() => { for (const s of SAYS.slice()) if (!s.keep) sayDrop(s); FLOATS.length = 0; }); await p.waitForTimeout(80); await p.screenshot({ path: `${SHOT}/${n}.png` }); };
  const fails = [], outs = {};
  const run = async (fn, arg) => { const r = await p.evaluate(fn, arg); fails.push(...r.fail); Object.assign(outs, r.out || {}); return r; };

  // 1. 曆法：山會第 78 日、第 58 日開報名；天下會第 258 日
  await run(() => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    window.at = (D, m) => { S.t = (D - 1) * 1440 + m; };
    window.tick = () => { passTime(2); draw(performance.now()); };
    window.rest = () => { P.fat = 0; P.sat = 100; P.hp = maxHp(); P.bleed = P.poison = 0; };
    window.ringIn = () => { const c = TN.ring; P.x = c[0] - 1; P.y = c[1]; P._path = null; };
    ok(tnNextD(1, 'shan') === 78 && tnNextD(1, 'world') === 258, '日期不對 ' + tnNextD(1, 'shan') + ',' + tnNextD(1, 'world'));
    at(57, 600); gotoMap('zhenxi', 25, 57); rest(); tick(); ok(!tnNow() || tnNow().tier !== 'shan', '第 57 日山會就開了');
    at(58, 600); tick(); const c = tnNow();
    ok(c && c.tier === 'shan' && c.D === 78 && tnStage() === 'notice' && TN === TN_LAY.shan, '第 58 日山會沒開報名 ' + JSON.stringify(c && [c.tier, c.D]));
    ok(OB[K(24, 55)] === O.TBOARD && tnIsForgeBoard(24, 55), '總坊門口沒有報名榜');
    ok(OB[K(TN.cboard[0], TN.cboard[1])] === O.TBOARD && TN.flags.every(([x, y]) => OB[K(x, y)] === O.TFLAG), '校場沒有比武榜或彩旗');
    out.notice = S.log.slice(-6).map(l => l.t).filter(t => t.includes('山會'));
    return { fail, out };
  });

  // 2. 資格：名聲不到又沒名次不收；原會前兩名（240 日內）可以；名聲 80 可以；120 拿帖子免費（另給路費）；報名費 20／30；洪爐會免鍛劍費；交件要上品
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const F = fameS().v; F.jiang = 0; F.wu = 0; tnX().mh = [];
    let q = tnQual('forge'); ok(!q.ok && q.why.includes('80'), '沒名聲也收 ' + JSON.stringify(q)); out.why = q.why;
    tnX().mh.push([day() - 10, 'local', 'forge', 2]); q = tnQual('forge'); ok(q.ok && q.door === 'place', '原會第二名沒算');
    tnX().mh = [[day() - 300, 'local', 'duel', 1]]; ok(!tnQual('duel').ok, '240 日前的名次也算');
    tnX().mh = []; F.jiang = 80; F.wu = 80;
    q = tnQual('forge'); ok(q.ok && q.door === 'fame' && tnFee('forge', q) === 20, '匠名 80 沒收或費用不是 20');
    q = tnQual('duel'); ok(q.ok && q.door === 'fame' && tnFee('duel', q) === 30, '武名 80 沒收或費用不是 30');
    gd('honglu').rank = 0; ok(tnFee('forge', tnQual('forge')) === 0, '洪爐會的人還收鍛劍費'); gd('honglu').rank = -1;
    F.wu = 120; q = tnQual('duel'); ok(q.door === 'invite' && tnFee('duel', q) === 0, '帖子沒免費'); F.wu = 80;
    // 交件：凡品擋下，良品（blue）以上收
    rest(); P.gold = 300; TN_MK = 1; addItem('spear', 1, 0, 'green', 0, { by: P.name || '你' }); addItem('saber', 1, 0, 'blue', 1, { by: P.name || '你' }); TN_MK = 0;
    const L = tnEntries(tnNow()), sp = L.find(([it]) => it.id === 'spear');
    ok(sp && tnSubmit(sp[1]) === TNS.dueBlue, '凡品沒被擋下');
    const sb = tnEntries(tnNow()).find(([it]) => it.id === 'saber'), g0 = P.gold;
    ok(sb && tnSubmit(sb[1]).includes('交給主辦') && P.gold === g0 - 20 && tnNow().mine, '良品沒收或沒收 20 兩');
    // 比武報名：比武榜上按鈕
    P.x = TN.cboard[0] - 1; P.y = TN.cboard[1]; tnBoardDuel();
    const bt = [...document.querySelectorAll('button')].find(x => x.textContent.includes('報名比武'));
    ok(bt, '比武榜沒有報名'); const g1 = P.gold; if (bt) bt.click();
    ok(tnNow().duelIn === 1 && P.gold === g1 - 30, '報名比武沒成或沒收 30 兩'); closePanel();
    // 帖子：下一屆開報名時名聲到了，送帖子與路費（這裡直接看 tnStart 會不會給）
    out.fee = [g0 - P.gold];
    return { fail, out };
  });

  // 3. 鍛劍日：總坊門口擺長案、評審一把一把看、匠人站在後面
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    rest(); at(78, 590); P.x = 26; P.y = 57; tick();
    ok(TN.table.every(([x, y]) => OB[K(x, y)] === O.TTABLE), '長案沒擺 ' + TN.table.map(([x, y]) => OB[K(x, y)]));
    for (let i = 0; i < 8; i++) tick();
    const c = tnNow(); ok(c.fr && c.fr.length >= 9 && !c.rev && tnWatchingForge(), '評選沒開始或人在旁邊卻直接唱完 ' + (c.fr && c.fr.length));
    ok(S.ents.some(e => e.def === 'tn_judge') && S.ents.filter(e => /^tn_j\d/.test(e.def)).length >= 3 && S.ents.filter(e => e.tnFan).length >= 4, '評審、匠人或看客沒站出來');
    out.forge = c.fr.map(r => (r.me ? '你' : r.n) + r.s);
    for (let i = 0; i < 10; i++) tick();
    return { fail, out };
  });
  await shot('08_shan_forge');
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    for (let i = 0; i < 80 && !tnNow().rev; i++) tick();
    const c = tnNow(); ok(c.rev && c.fw, '評選沒唱完');
    const ri = c.rank.findIndex(i => c.fr[i].me); out.myRank = ri + 1;
    const h = tnX().mh.find(m => m[1] === 'shan' && m[2] === 'forge'); ok(h && h[3] === ri + 1, '鍛劍名次沒記下 ' + JSON.stringify(tnX().mh));
    if (c.ask) tnKeep();
    return { fail, out };
  });

  // 4. 比武：前一夜排 16 人的表；第 81 日打兩輪、第 82 日打兩輪
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    window.TOURN_FORCE = { m: 0 };
    rest(); at(80, 1250); tick(); const c = tnNow();
    ok(c.br && c.br.L.length === 16 && c.br.L[0].me && tnRounds() === 4, '對戰表不對 ' + (c.br && c.br.L.length));
    ok(c.br.L.every(x => x.me || (x.s >= 4 && x.s <= 9)), '對手強度超出 4–9');
    out.bracket = c.br.L.map(x => (x.me ? '你' : x.n) + x.s);
    at(81, 500); P.x = 21; P.y = 26; rest(); tick();
    ok(Object.keys(OVAR).some(k => OB[k] === O.TRING), '校場沒畫圈');
    for (let i = 0; i < 40 && !c.fight; i++) tick();
    ok(c.fight && c.fight.kind === 'duel' && tnFightEnt(), '九點沒叫你上場');
    for (let i = 0; i < 10; i++) tick();
    const fans = S.ents.filter(e => !e.dead && e.k === 'npc' && (e.tnFan || TN.crowd(DEF[e.def] || {}) >= 0) && Math.abs(e.x - TN.ring[0]) <= 7 && Math.abs(e.y - TN.ring[1]) <= 7);
    out.fans = fans.map(e => e.def);
    ok(fans.some(e => /^zx_sol/.test(e.def)) && fans.some(e => /^zx_(porter|buy|wash|v2)/.test(e.def)) && fans.length >= 6, '圈邊沒有兵與鎮民圍觀 ' + out.fans);
    const near = (id, at) => S.ents.some(e => e.def === id && Math.abs(e.x - at[0]) + Math.abs(e.y - at[1]) <= 3);
    ok(near('zx_clerk', TN.bai) && near('zx_medic', TN.med), '主持或醫官沒到');
    return { fail, out };
  });
  await shot('09_shan_ring');
  await p.evaluate(() => { tnPanel(); });
  await shot('10_shan_bracket');
  await p.evaluate(() => closePanel());
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const c = tnNow(), win = () => { rest(); ringIn(); tick(); const e = tnFightEnt(); if (e) { e.hp = 1; tick(); } };
    win(); ok(c.br.r === 1 || c.br.lost[0] === undefined, '第一輪判你輸');
    for (let i = 0; i < 300 && !c.fight && c.br.r <= 2; i++) tick();
    ok(c.fight && c.br.r === 2, '第一天沒打第二輪 ' + c.br.r); win();
    for (let i = 0; i < 300 && !c.fight && tnMin() < 1020; i++) tick();
    ok(!c.fight && c.br.r === 3 && c.br.A.length === 4 && c.br.A.includes(0) && !c.over, '第一天收場時不是四強 ' + JSON.stringify([c.br.r, c.br.A]));
    // 第二天
    const g0 = P.gold, w0 = repOf('warlord');
    at(82, 500); P.x = 21; P.y = 26; tick();
    for (let r = 0; r < 2 && !c.over; r++) { for (let i = 0; i < 400 && !c.fight && !c.over; i++) tick(); if (!c.over) win(); }
    tick();
    ok(c.over && c.dw === P.name, '你沒奪冠 ' + c.dw + JSON.stringify([day(), tnMin(), c.br.r, c.br.A, c.br.W, !!c.fight, c.fight && c.fight.on, tnMaxR(c), P.x, P.y]));
    ok(P.gold - g0 === 300 && tnTitle() === '西山魁首' && repOf('warlord') - w0 === 5, '冠軍的獎不對 ' + [P.gold - g0, tnTitle(), repOf('warlord') - w0]);
    ok(tnX().mh.some(m => m[1] === 'shan' && m[2] === 'duel' && m[3] === 1), '比武名次沒記下');
    delete window.TOURN_FORCE;
    return { fail, out };
  });

  // 5. 存讀檔：山會在辦的時候讀回來還是山會的佈置；落幕後回原會
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const js = serialize(); tnUse('local'); loadState(js);
    ok(tnNow() && tnNow().tier === 'shan' && TN === TN_LAY.shan && tnTitle() === '西山魁首', '讀檔後山會不見了');
    at(83, 600); tick(); ok(!tnNow() && TN === TN_LAY.local && (tnX().lt.shan || 0) >= 58, '山會沒落幕');
    ok(tnX().hist.some(h => h[0] === 78), '山會沒進歷屆');
    // 下一屆名聲 120：開報名就送帖子與路費
    fameS().v.wu = 120; const g0 = P.gold; at(tnNextD(84, 'shan') - 20, 600); tick();
    const c = tnNow(); ok(c && c.tier === 'shan' && c.inv && P.gold === g0 + 10, '名聲 120 沒送帖子與路費 ' + JSON.stringify(c && [c.tier, c.D, c.inv, P.gold - g0]));
    return { fail, out };
  });

  console.log(JSON.stringify(outs, null, 1));
  const bad = errs.filter(e => !/favicon|net::ERR_FILE_NOT_FOUND|Failed to load resource/.test(e));
  if (bad.length) fails.push(...bad);
  console.log(fails.length ? 'FAIL\n' + fails.join('\n') : 'tourn2 OK');
  await b.close(); process.exit(fails.length ? 1 : 0);
})();
