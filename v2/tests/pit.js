// V2-EB 骰坊鬥坑：名冊十人、坑邊的人（坑主、收注的、看客、等著上場的）、夜場在坑裡真打（勝負照先擲好的、看客叫好）、人不在就一口氣算掉、
// 押注與派彩、生死狀、坑主的三張卡與出場費、自己下場打獸與打人（善惡 −4、兵器、排名換位）、押自己、倒在坑裡（除名、playerDie）、
// 大場（人對人、獸、大獸，在坑裡看）、鬥王夜（坑王）、存讀檔；截圖到 /tmp/v2eb/
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const url = 'file://' + path.resolve(__dirname, '../index.html');
const SHOT = '/tmp/v2eb'; fs.mkdirSync(SHOT, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents);
  const shot = async (n) => { await p.waitForTimeout(300); await p.screenshot({ path: `${SHOT}/${n}.png` }); };
  const fails = [], outs = {};
  const run = async (fn, arg) => { const r = await p.evaluate(fn, arg); fails.push(...r.fail); Object.assign(outs, r.out || {}); return r; };
  // 1. 開市的夜裡進鬥坑：名冊十人、坑邊的人到齊
  await run(() => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    window.at = (hour, d) => { S.t = (d - 1) * 1440 + hour * 60; SHL_TIME._force({ wx: 'clear' }); };
    window.rest = () => { P.fat = 0; P.sat = 100; P.thirst = 0; P.hp = maxHp(); };
    rest(); at(10, 3); P.gold = 500;
    exitGo(MAPS.wild.exits.find(e => e.to === 'guandao')); at(21, 3); outBack(S.t); blk().intro = 2;
    for (let sd = 1; [2, 3, 4, 9, 114].some(n => raidAt(n) !== null); sd++) S.seed = sd;   // 挑一個這幾夜都不突查的世界
    dyTick(); dyMapSync();
    P.x = 20; P.y = 64; MAPS.guandao.tick({});
    const x = S.eb.pit; out.roster = x.roster.map(r => r.n + ':' + r.s);
    ok(x.roster.length === 10 && x.rank.length === 10 && x.roster.map(r => r.s).sort().join() === '1,1,2,2,3,3,4,5,6,7', '名冊不是十人照強度 ' + out.roster);
    ok(inRoom('dy_pit') && regionName(P.x, P.y).includes('鬥坑'), '不在鬥坑裡');
    const has = (id) => S.ents.some(e => e.def === id && !e.dead && inRoom('dy_pit', e.x, e.y));
    ok(has('eb_kengzhu') && has('eb_bookie') && has('eb_pw') && S.ents.filter(e => e.pitFan).length >= 5, '坑邊的人沒到齊');
    ok(OB[K(21, 69)] === O.PGATE && OB[K(24, 70)] === O.PITF && OB[K(21, 66)] === O.PTORCH && OB[K(21, 62)] === O.ROSTERB, '坑的擺設不對');
    out.card = pitCard();
    ok(out.card && out.card.bouts.length === 1 && out.card.bouts[0].kind === 'beast' && out.card.cap === 20, '夜場的牌不對 ' + JSON.stringify(out.card));
    return { fail, out };
  });
  await p.evaluate(() => pitPanelRoster()); await shot('名冊牌');
  // 2. 押注：押會贏的那邊 10 兩
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    closePanel(); pitPanelBet();
    const c = pitCard(), bt = c.bouts[0], g0 = P.gold, od = pitOdds(bt, bt.w);
    ok(pitBet(bt.id, bt.w, 10) && P.gold === g0 - 10 && pitBetN() === 1, '押不下去');
    ok(!pitBet(bt.id, bt.w, 21), '超過夜場上限 20 還能押');
    out.bet = { side: bt.w, back: pitBack(10, od.ret), g1: P.gold, q: od.q };
    ok(Math.abs(od.ret - (1 - PBT.vig) / Math.min(PBT.qCap, (bt.w === bt.a ? bt.pa : 1 - bt.pa))) < 0.2, '賠率不對 ' + JSON.stringify(od));
    renderPanel(); return { fail, out };
  });
  await shot('押注面板');
  // 3. 22:00：坑裡真打，看客叫好
  await p.evaluate(() => { closePanel(); P.x = 20; P.y = 65; while (S.t % 1440 < 1318) passTime(2, { safe: 1 }); });
  await p.waitForFunction(() => { if (S.eb.pit.live && pitEnts().length === 2) return true; passTime(2, { safe: 1 }); return false; }, null, { timeout: 10000, polling: 50 });
  const mid = await p.waitForFunction(() => { const es = pitEnts(); if (es.length === 2 && es.some(e => e.hp < e.mhp)) return true; if (!S.eb.pit.live) return 'gone'; passTime(2, { safe: 1 }); return false; }, null, { timeout: 20000, polling: 100 }).then(h => h.jsonValue());
  await p.evaluate(() => { window._lastKey = performance.now() + 3000; }); await p.waitForTimeout(500);   // 停一下自動往下走，等挨打的閃爍過去
  await shot('鬥坑全景（夜場開打、看客）'); await p.evaluate(() => { window._lastKey = 0; });
  await p.waitForFunction(() => !S.eb.pit.live, null, { timeout: 30000 });
  await run((bet) => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); }, x = S.eb.pit, h = x.hist[x.hist.length - 1];
    out.night1 = h; out.mid = 1;
    ok(h && h[4] === bet.side, '坑裡打出來的不是先擲好的那邊 ' + JSON.stringify(h) + bet.side);
    ok(P.gold === bet.g1 + bet.back && !x.bets.length, '押贏沒派彩 ' + [P.gold, bet.g1, bet.back]);
    ok(!pitEnts().length && S.log.slice(-8).some(l => l.t.includes('鬥坑夜場')), '打完坑裡還有人或沒記一筆');
    return { fail, out };
  }, outs.bet);
  outs.midSeen = mid;
  // 4. 生死狀、三張卡、押自己、打灰髯狼
  await p.evaluate(() => { pitPanelBoss(); });
  await shot('生死狀');
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); }, x = S.eb.pit;
    panelEl.querySelector('[data-act="sign"]').click();
    ok(x.oath !== null && x.rank[x.rank.length - 1] === 'me', '簽了沒上名冊');
    const L = pitOffer(); out.offer = L.map(o => o.kind + ':' + (o.pid || o.beast) + ':' + o.s);
    const low = x.roster.slice().sort((a, b) => a.s - b.s);
    ok(L.length === 3 && L[0].pid === low[0].id && L[2].beast === 'wolf', '第一次的三張卡不對 ' + out.offer);
    ok(pitOfferFee(L[0]) === 12 && pitOfferFee(L[2]) === Math.round(12 * 0.6), '出場費不對 ' + [pitOfferFee(L[0]), pitOfferFee(L[2])]);
    panelEl.querySelectorAll('[data-act="pick"]')[2].click(); renderPanel();
    return { fail, out };
  });
  await shot('選對手的三張卡');
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); }, x = S.eb.pit;
    rest(); const o = pitOffer()[2], g0 = P.gold, back = pitBack(5, pitSelfOdds(o).ret), fee = pitOfferFee(o);
    ok(pitFight(2, 5), '下不了場');
    const f = S.ents.find(e => e.pitMe && !e.dead);
    ok(f && f.mon === 'pit_wolf' && P.x === 22 && P.y === 69 && inPitFloor(P.x, P.y) && !passable(21, 69), '沒進坑或對手不對');
    window._wolf = { g0, back, fee };
    return { fail, out };
  });
  for (let i = 0; i < 3; i++) await p.evaluate(() => endTurn());
  await shot('自己在坑裡打');
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); }, x = S.eb.pit, w = window._wolf;
    for (let n = 0; n < 200 && x.fight && !S.over; n++) { const f = S.ents.find(e => e.pitMe && !e.dead); if (!f) break; P.hp = maxHp(); if (mdist(f, P) === 1) attack(P, f); endTurn(); }
    ok(!x.fight && !S.over && x.me.w === 1 && x.me.streak === 1, '打不贏灰髯狼 ' + JSON.stringify(x.me));
    ok(P.gold === w.g0 - 5 + w.fee + w.back, '出場費、押自己不對 ' + [P.gold - w.g0, w.fee, w.back]);
    ok(!pitCanFight(pitOffer()[0]), '一晚能打兩場');
    return { fail, out };
  });
  // 5. 隔一晚：人不在旁邊，夜場一口氣算掉；再下場打人：善惡 −4、兵器、排名往前
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); }, x = S.eb.pit;
    P.x = 20; P.y = 59; at(19, 4); MAPS.guandao.tick({}); at(23, 4); dyMapSync(); MAPS.guandao.tick({});
    ok(x.hist.some(h => h[0] === 4 && h[1] === 'n4') && !x.live, '人不在，夜場沒算掉');
    P.x = 20; P.y = 64; MAPS.guandao.tick({}); rest();
    const L = pitOffer(), i = L.findIndex(o => o.kind === 'man'), o = L[i], r = pitE(o.pid), k0 = P.karma, rk0 = x.rank.indexOf('me'), ip = x.rank.indexOf(o.pid), inv0 = countItem(r.eq.b);
    out.man = [r.n, r.s, rk0, ip];
    ok(pitFight(i, 0), '打人下不了場');
    for (let n = 0; n < 300 && x.fight && !S.over; n++) { const f = S.ents.find(e => e.pitMe && !e.dead); if (!f) break; P.hp = maxHp(); if (mdist(f, P) === 1) attack(P, f); endTurn(); }
    ok(!x.fight && !S.over && x.me.w === 2 && !pitE(o.pid), '打不贏鬥士');
    ok(Math.round((P.karma - k0) * 10) / 10 === -4, '打死鬥士善惡不是 −4：' + (P.karma - k0));
    ok(countItem(r.eq.b) === inv0 + 1, '他的兵器沒歸你');
    ok(x.rank.indexOf('me') === (ip < rk0 ? ip : rk0), '排名沒換 ' + [rk0, ip, x.rank.indexOf('me')]);   // 他排在前面：換到他的位子；在後面：位子不動
    out.rankAfter = x.rank.indexOf('me');
    return { fail, out };
  });
  // 6. 再一晚：倒在坑裡＝playerDie，除名、連勝歸零
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); }, x = S.eb.pit;
    at(21, 5); dyMapSync(); P.x = 20; P.y = 64; MAPS.guandao.tick({}); rest();
    ok(x.roster.length === 10, '20:00 沒補人 ' + x.roster.length);
    const L = pitOffer(), i = L.findIndex(o => o.kind === 'man'); ok(pitFight(i, 0), '第三晚下不了場');
    const f = S.ents.find(e => e.pitMe && !e.dead); P.hp = 1; f.x = P.x + 1; f.y = P.y;
    for (let n = 0; n < 60 && !S.over; n++) endTurn();
    ok(S.over && /鬥坑/.test(S.over.cause) && x.oath === null && !x.rank.includes('me') && x.me.streak === 0 && !x.fight, '倒在坑裡不對 ' + JSON.stringify({ o: S.over, oath: x.oath, me: x.me }));
    ok(PANEL && panelEl.textContent.includes('鬥坑'), '倒下的面板沒寫鬥坑'); panelEl.querySelector('.opt').click(); ok(!S.over && !PANEL, '醒不過來');
    return { fail, out };
  });
  // 7. 大場（第 10 日 23:00）：人對人、獸、大獸，在坑裡看
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); }, x = S.eb.pit;
    exitGo(MAPS.wild.exits.find(e => e.to === 'guandao')); at(19, 10); outBack(S.t); dyTick(); dyMapSync();
    P.x = 20; P.y = 59; MAPS.guandao.tick({}); at(22, 10); MAPS.guandao.tick({});
    P.x = 20; P.y = 65; MAPS.guandao.tick({}); rest();
    const c = pitCard(); out.big = c && c.bouts.map(b => b.kind);
    ok(c && c.cap === 60 && c.bouts.map(b => b.kind).join() === 'big,beast,bigbeast', '大場的牌不對 ' + JSON.stringify(out.big));
    ok(S.ents.filter(e => e.pitFan && !e.dead).length === PIT.fans.length, '大場沒滿座 ' + S.ents.filter(e => /^eb_k/.test(e.def || '')).map(e => e.def + (e.pitFan ? 'F' : '') + (e.dead ? 'D' : '') + '@' + e.x + ',' + e.y));
    return { fail, out };
  });
  await p.evaluate(() => { while (S.t % 1440 < 1378) passTime(2, { safe: 1 }); });
  await p.waitForFunction(() => { if (S.eb.pit.live && pitEnts().length === 2) return true; passTime(2, { safe: 1 }); return false; }, null, { timeout: 10000, polling: 50 });
  await p.waitForFunction(() => { const es = pitEnts(); if (es.length === 2 && es.some(e => e.hp < e.mhp)) return true; passTime(2, { safe: 1 }); return !S.eb.pit.live; }, null, { timeout: 20000, polling: 100 });
  await p.evaluate(() => { window._lastKey = performance.now() + 3000; }); await p.waitForTimeout(500);   // 停一下自動往下走，等挨打的閃爍過去
  await shot('大場'); await p.evaluate(() => { window._lastKey = 0; });
  await p.waitForFunction(() => { if (PANEL) { window._pt = panelEl.querySelector('h2').textContent; closePanel(); } return !S.eb.pit.live; }, null, { timeout: 60000 }).catch(async () => console.log('DBG', await p.evaluate(() => JSON.stringify({ pt: window._pt, t: S.t % 1440, live: S.eb.pit.live, es: pitEnts().map(e => [e.mon, e.hp, e.x, e.y]), P: !!PANEL, H: !!HEAD, A: !!ACT, over: S.over, room: inRoom('dy_pit') }))));
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); }, x = S.eb.pit;
    out.bigHist = x.hist.filter(h => h[0] === 10).map(h => h[1]);
    ok(out.bigHist.join() === 'n10,b10-0,b10-1,b10-2', '大場沒打完 ' + out.bigHist);
    // 8. 鬥王夜（冬 25 日）：你不在前四，NPC 捉對，出坑王
    P.x = 20; P.y = 59; at(19, 115); MAPS.guandao.tick({}); at(23, 115); MAPS.guandao.tick({}); at(23.5, 115); MAPS.guandao.tick({});
    out.fin = x.hist.filter(h => h[0] === 115).map(h => h[1]); out.king = x.king && pitWho(x.king);
    ok(out.fin.includes('f115-2') && x.king && pitE(x.king), '鬥王夜沒出坑王 ' + JSON.stringify(out.fin));
    // 9. 存讀檔：鬥士的數值補回
    save(); const n0 = x.roster.length; loadState(localStorage.getItem(SAVE_KEY));
    const r = S.eb.pit.roster[0]; ok(S.eb.pit.roster.length === n0 && FOE['pf_' + r.id] && FOE['pf_' + r.id].name === r.n, '讀檔後名冊不對');
    return { fail, out };
  });
  fails.push(...errs);
  console.log(JSON.stringify({ roster: outs.roster, night1: outs.night1, bet: outs.bet, offer: outs.offer, man: outs.man, rank: outs.rankAfter, big: outs.big, bigHist: outs.bigHist, fin: outs.fin, king: outs.king, mid: outs.midSeen }));
  console.log(fails.length ? 'FAIL ' + JSON.stringify(fails, null, 1) : 'pit ok'); process.exitCode = fails.length ? 1 : 0;
  await b.close();
})();
