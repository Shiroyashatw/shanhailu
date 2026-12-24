// V2-4C 多種坐騎與捕捉：十種的數字與特性、舊存檔＝馬、名冊與換一匹、七種出沒的條件與冷卻與只記帳、餌、套索（中、沒中撿得回來）、
// 馬服（成、被甩、放手、打過的馴不了）、對人用套索沒反應、跑馬場只收馬與野馬、驛站兩個面板、存讀檔、一個月 soak 不漏、給 4E 的介面各用一次
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents);
  const r = await p.evaluate(() => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    SHL_TIME.weatherHere = () => 'clear';
    const at = (hour, d) => { S.t = (d === undefined ? Math.floor(S.t / 1440) : d) * 1440 + hour * 60; };
    const rest = () => { P.fat = 0; P.sat = 90; P.thirst = 0; P.hp = maxHp(); P.wanted = 0; P.cold = 0; };
    const go = (map, x, y) => { if (mapId() !== map) gotoMap(map, x, y); P.x = x; P.y = y; P._path = null; headClose(); closePanel(); };
    const ride = (k) => { S.mount = { own: 1, k, n: '試', map: mapId(), x: P.x, y: P.y, d: 3, ride: 1, tie: 0, since: S.t, lost: null, acc: 0 }; mountSync(); };
    rest(); at(10, 6); P.gold = 5000;
    const WS = (() => { for (let y = 10; y < MH - 10; y += 3) for (let x = 10; x < MW - 10; x += 3) { P.x = x; P.y = y; if (passable(x, y) && exposure() === 'outdoor' && !safeAt(x, y) && !rideBlock(x, y) && mtFree(x, y) && DIRS.every(([dx, dy]) => passable(x + dx, y + dy))) return [x, y]; } })();
    out.ws = WS;

    // 0. 舊存檔：S.mount 沒有 k＝馬；沒有 S.zq 補上；馬的數字一個都沒變
    const o0 = JSON.parse(serialize()); o0.mount = { own: 1, n: '棗兒', map: 'wild', x: P.x + 1, y: P.y, d: 3, ride: 0, tie: 0, since: S.t, lost: null, acc: 0 }; delete o0.zq;
    ok(loadState(JSON.stringify(o0)) && zqCur() === 'horse' && zqKi(S.mount.k) === 0 && zqAll().length === 1 && zqS().herd.length === 0, '舊存檔沒當成馬');
    S.mount.xr = { a: [3, 3, 3], t: '', q: 0, g: {} };   // 8R：讀檔會補擲能力與脾氣，這裡量種類的底，擺成平常的一匹
    for (const n of ['time', 'spd', 'cap', 'fall', 'whistle', 'anim', 'gap', 'haul', 'feed']) ok(zqStat(n) === MOUNT[n], '馬的數字變了：' + n);
    ok(mtFall() === rideFx().fall && mtWhistle() === rideFx().whistle, '馬的摔馬、口哨跟騎術對不上');
    ok(!zqStat('wm') && !zqStat('wade') && !zqStat('cold') && !zqStat('scare'), '馬多了特性');

    // 1. 十種的數字與特性（真的接上去）
    rest(); go('wild', ...WS); at(10);
    const cap0 = (() => { S.mount = { own: 0 }; return carryCap(); })(), spd0 = playerSpeed();
    const kinds = {};
    for (const k of ZQ_ORDER) {
      ride(k); const K = ZQ_KIND[k];
      ok(K.n && K.tr && K.tr.length <= 14 && K.n.length <= 8, k + ' 名字或特性太長');
      kinds[k] = [zqStat('time'), zqStat('spd'), zqStat('cap'), zqStat('fall')];
      ok(carryCap() - cap0 === zqStat('cap'), k + ' 馱的負重沒加上去');
      ok(Math.abs(playerSpeed() - Math.round(spd0 * zqStat('spd') * 10) / 10) < 1e-9, k + ' 腳程沒照種類');
      S.mount.acc = 0; let m = 0; for (let i = 0; i < 20; i++) m += stepMins(); P.pace = 0;
      ok(Math.abs(m - 20 * zqStat('time')) <= 2.01, k + ' 一步的時間不對 ' + m);
      // 摔馬：fall 0 的被打不摔
      window.MT_FALL = 1; P.hp = maxHp(); UI.flash(P); ok(mountRiding() === !zqStat('fall'), k + ' 摔不摔不對'); window.MT_FALL = 0;
    }
    out.kinds = kinds;
    ok(kinds.donkey[0] > kinds.horse[0] && kinds.donkey[2] > kinds.horse[2] && kinds.donkey[3] === 0, '驢：慢、馱得多、不摔人');
    ok(kinds.mule[0] > kinds.horse[0] && kinds.mule[0] < kinds.donkey[0] && kinds.mule[2] > kinds.horse[2] && kinds.mule[2] < kinds.donkey[2], '騾要介於驢馬之間');
    ok(kinds.maoniu[0] >= Math.max(...Object.values(kinds).map(v => v[0])) && kinds.maoniu[2] >= Math.max(...Object.values(kinds).map(v => v[2])) && kinds.maoniu[3] === 0, '旄牛：最慢、馱最多、撞不下來');
    ok(kinds.chenghuang[0] <= Math.min(...Object.values(kinds).map(v => v[0])) && kinds.chenghuang[1] >= Math.max(...Object.values(kinds).map(v => v[1])), '乘黃要最快');
    ok(kinds.lushu[0] < kinds.horse[0] && kinds.bo[3] === 0 && kinds.yema.join() === kinds.horse.join(), '鹿蜀快、駁不摔、野馬跟馬一樣');
    // 旄牛：騎著寒意不長（下雪的夜裡）
    S.mount = { own: 0 }; at(2); SHL_TIME.weatherHere = () => 'snow'; const c0 = coldRate(); ride('maoniu'); const c1 = coldRate(); ride('horse'); const c2 = coldRate(); SHL_TIME.weatherHere = () => 'clear';
    ok(c0 > 0 && c1 === 0 && c2 > 0, '旄牛騎著寒意還在長 ' + [c0, c1, c2]); at(10);
    // 精精：淺水騎得過去；馬不行
    let sh = null; for (let i = 0; i < MW * MH && !sh; i += 7) if (GR[i] === G.SHALLOW && !OB[i] && !inTown(i % MW, (i / MW) | 0) && ZN[i] < 0) sh = [i % MW, (i / MW) | 0];
    if (!sh) { go('fuzhao', 40, 40); for (let i = 0; i < MW * MH && !sh; i += 3) if (GR[i] === G.SHALLOW && !OB[i]) sh = [i % MW, (i / MW) | 0]; }
    ride('horse'); const wh = rideBlock(...sh); ride('jingjing'); const wj = rideBlock(...sh); ride('donkey'); const wd = rideBlock(...sh);
    ok(wh && wh.includes('馬') && wj === '' && wd && wd.includes('驢'), '精精涉淺水不對 ' + [wh, wj, wd]);
    go('wild', ...WS);
    // 駁：小獸不主動靠近
    const wolf = spawnFoe('wolf', P.x + 2, P.y); ride('bo'); const n1 = notices(wolf); ride('horse'); const n2 = notices(wolf); wolf.dead = wolf.hid = 1;
    ok(!n1 && n2, '駁沒擋住小獸 ' + [n1, n2]);
    // 騶吾：換圖路程（小時）減半
    const ex = MAPS.wild.exits.find(e => e.to === 'miaoqun'); ride('horse'); const hh = ex.hours; ride('zouwu'); const hz = ex.hours; S.mount = { own: 0 }; const hw = ex.hours;
    ok(hz === Math.max(1, Math.round(hw * 0.35)) && hz * 2 <= hh + 1 && hh === Math.max(1, Math.round(hw * 0.7)), '騶吾換圖路程不對 ' + [hw, hh, hz]);

    // 2. 驛站：買驢（沒有坐騎）、買騾（寄著）、換一匹（草料錢）、最多 6 匹
    go('wild', ...COACH_STOPS.hy.arr); S.mount = { own: 0 }; S.zq = null; rest();
    const g0 = P.gold; zqBuy('donkey', 'hy'); ok(zqCur() === 'donkey' && g0 - P.gold === Math.round(MOUNT.price / 2) && zqPrice('mule') > zqPrice('donkey') && zqPrice('mule') < MOUNT.price && S.mount.tie && S.mount.map === 'wild', '買驢不對');
    zqBuy('mule', 'hy'); ok(zqS().herd.length === 1 && zqS().herd[0].k === 'mule' && zqS().herd[0].at === 'hy', '買騾沒寄在驛站');
    S.t += 3 * 1440; const g1 = P.gold, msg = zqSwap(0, 'hy');
    ok(zqCur() === 'mule' && g1 - P.gold === MOUNT.feed * 3 && zqS().herd[0].k === 'donkey' && msg.includes('草料錢'), '換一匹或草料錢不對 ' + msg);
    for (let i = 0; i < 6; i++) zqBuy('horse', 'hy');
    ok(zqAll().length === ZQ.max && zqBuy('horse', 'hy').includes('6 匹'), '名冊沒有上限 ' + zqAll().length);
    // 別站寄的不能在這裡換；馬不在身邊不能換
    zqS().herd[0].at = 'dy'; ok(zqSwap(0, 'hy') === '', '別站寄的也能換');
    zqS().herd = zqS().herd.slice(0, 2); zqS().herd.forEach(h => { h.at = 'hy'; h.d = day(); });
    S.mount.map = 'guandao'; ok(/先把/.test(zqSwap(0, 'hy')), '馬不在這一站也能換'); S.mount.map = 'wild'; mountSync();
    // 面板：我的坐騎一排卡（頭像、名字、種類、特性）、買的、套索與餌；野外的坐騎七張卡、四格
    const drv = S.ents.find(e => e.def === 'coach_hy'); P.x = drv.x + 1; P.y = drv.y;
    mountMenu(drv); ok(HEAD && HEAD.opts.some(o => /換一匹/.test(o.label)) && HEAD.opts.some(o => o.label === '野外的坐騎'), '驛丞的選單少了兩格');
    HEAD.opts.find(o => /換一匹/.test(o.label)).fn();
    ok(PANEL && panelEl.querySelectorAll('.zqcg').length >= 3 + 3 && panelEl.querySelector('.zqcg img') && panelEl.textContent.includes('套索'), '我的坐騎面板不對');
    panelEl.querySelector('[data-act="gear"][data-arg="zq_lasso"]').click(); ok(countItem('zq_lasso') === 1, '驛站買不到套索');
    panelEl.querySelector('[data-act="gear"][data-arg="soybean"]').click(); ok(countItem('soybean') >= 3, '驛站買不到黃豆');
    panelEl.querySelector('[data-act="wild"]').click();
    const wc = panelEl.querySelectorAll('.zqc');
    ok(wc.length === 7 && [...wc].every(c => c.querySelectorAll('.qbcl').length === 5 && [...c.querySelectorAll('.qbcl b')].every(x => x.textContent.length <= 12)), '野外的坐騎卡不對');
    out.cards = [...wc].map(c => c.textContent.replace(/\s+/g, ' ').slice(0, 60));
    closePanel();

    // 3. 七種出沒：條件、一張圖一隻、離鎮遠、冷卻、不在的圖只記帳
    const cond = { yema: [10, 'clear', 0], maoniu: [10, 'snow', 0], jingjing: [6, 'clear', 0], lushu: [10, 'clear', 0], bo: [10, 'snow', 0], zouwu: [23, 'rain', 0], chenghuang: [23, 'clear', 1] };
    const spawned = {};
    for (const id in cond) {
      const c = ZQ_CATCH[id], [h, wx, moon] = cond[id];
      for (const m of c.maps) {
        const E = (MAPS[m].exits || [])[0]; go(m, ...(E ? exitIn(E) : [56, 40])); if (!passable(P.x, P.y)) for (let i = 0; i < MW * MH; i += 13) if (passable(i % MW, (i / MW) | 0) && outdoors()) { P.x = i % MW; P.y = (i / MW) | 0; break; }
        rest(); S.zq.cd = {};
        S.ents.filter(e => e.zq).forEach(e => { e.dead = e.hid = 1; });
        const dd = Math.floor(S.t / 1440) + 1; const d0 = moon ? dd + ((15 - SHL_TIME.dayOfSeason(dd * 1440)) + 30) % 30 : dd; at(h, d0); SHL_TIME.weatherHere = () => wx;
        ok(zqWhen(c), id + ' 條件湊不起來');
        for (const k in ZQ_CATCH) if (k !== id) S.zq.cd[k] = S.t + 9e5;   // 同時段的別種先冷卻（8M 起一天輪一種）
        zqHour(); const e = zqHere();
        ok(e && e.zq === id && FOE[e.mon].prey, `${id} 在 ${m} 沒出現`);
        if (e) { const T = MAPS[m].town; ok(!safeAt(e.x, e.y) && !inTown(e.x, e.y) && ZN[K(e.x, e.y)] < 0 && (!T || T.gates.every(([x, y]) => Math.abs(x - e.x) + Math.abs(y - e.y) >= 25)), `${id} 在 ${m} 出現在鎮邊 ${e.x},${e.y}`); spawned[id + '@' + m] = [e.x, e.y]; }
        zqHour(); ok(S.ents.filter(x => x.zq && !x.dead).length === 1, id + ' 一張圖不只一隻');
        // 條件不對：收掉（玩家沒看著）、不放
        if (e) { e.dead = e.hid = 1; }
        SHL_TIME.weatherHere = () => (wx === 'snow' ? 'clear' : 'downpour'); if (!c.wx) at(c.ph.includes('night') ? 12 : 1);
        zqHour(); ok(!zqHere() || zqHere().zq !== id || !c.wx && c.ph.length > 2, `${id} 條件不對也出現`);
      }
    }
    out.spawned = spawned;
    SHL_TIME.weatherHere = () => 'clear';
    // 冷卻：嚇跑之後常見 1 天、稀有 4 天、絕品 8 天
    go('wild', ...WS); at(10); S.zq.cd = {}; S.ents.filter(e => e.zq).forEach(e => { e.dead = e.hid = 1; }); zqHour(); let y = zqHere();
    zqScare(y); ok(S.zq.cd.yema === S.t + 1440 && /明天以後/.test(lastLog()), '野馬冷卻不對');
    y.dead = y.hid = 1; zqHour(); ok(!zqHere(), '冷卻中又出現');
    S.t += 1441; zqHour(); ok(zqHere(), '冷卻過了沒再出現');
    ok(ZQ.cd.join() === '1,2,4,8', '冷卻天數不對');
    // 只記帳：離開這張圖，野外坐騎不存進那張圖；回來重放
    gotoMap('guandao', ...exitIn(MAPS.wild.exits.find(e => e.to === 'guandao')));
    ok(!(S.maps.wild.ents || []).some(e => e.zq), '野外坐騎跟著存進別張圖');
    gotoMap('wild', ...WS); P.x = WS[0]; P.y = WS[1]; ok(S.ents.filter(e => e.zq && !e.dead).length <= 1, '回來多了野外坐騎');

    // 4. 引：放餌（面前一格），牠走過來吃；吃的時候只察覺貼身的
    rest(); S.zq.cd = {}; S.ents.filter(e => e.zq).forEach(e => { e.dead = e.hid = 1; });
    P.x = WS[0]; P.y = WS[1]; let tx = 0, ty = 0;
    for (let d = 7; d < 10 && !tx; d++) for (const [dx, dy] of [[d, 0], [-d, 0], [0, d], [0, -d]]) if (passMon(P.x + dx, P.y + dy) && !entAt(P.x + dx, P.y + dy)) { tx = P.x + dx; ty = P.y + dy; break; }
    y = zqSpawn(ZQ_CATCH.yema, [tx, ty]); P.face = [Math.sign(tx - P.x), Math.sign(ty - P.y)];
    addItem('soybean', 3); const nb = countItem('soybean'); useItem(P.inv.findIndex(i => i.id === 'soybean'));
    ok(countItem('soybean') === nb - 1 && S.gitems.some(g => g.id === 'soybean'), '餌沒放在地上');
    P._away = 1; for (let i = 0; i < 30 && !(y.eat > S.t); i++) zqTurn(y); P._away = 0;   // 放了餌退開（測試裡用「不在」代替走遠）
    ok(y.eat > S.t && !S.gitems.some(g => g.id === 'soybean' && g.x === P.x + P.face[0] && g.y === P.y + P.face[1]), '野馬沒來吃餌');
    ok(/吃餌/.test(zqHint(y)) && hintText().includes('套索'), '吃餌時提示列沒說用套索');
    // 吃的時候站兩格外不跑；貼身就跑
    P.x = y.x + 2; P.y = y.y; zqTurn(y); ok(!y.fl, '吃餌時兩格外也察覺');

    // 5. 套：對人（敵對的人）沒反應；沒中掉在地上撿得回來；中了進馴服
    S.mount = { own: 0 }; S.zq.herd = []; addItem('zq_lasso', 3);
    const yy = y; yy.dead = 1;   // 先藏起來，只留人
    const bandit = spawnFoe('bandit', P.x + 1, P.y + 1), gp = S.ents.find(e => e.k === 'npc' && !e.dead);
    gp.st = 'h'; const gx = [gp.x, gp.y]; gp.x = P.x - 2; gp.y = P.y;
    const nl = countItem('zq_lasso'), t0 = S.t, hp0 = [bandit.hp, gp.hp];
    useItem(P.inv.findIndex(i => i.id === 'zq_lasso'));
    ok(countItem('zq_lasso') === nl && S.t === t0 && !PANEL && [bandit.hp, gp.hp].join() === hp0.join() && !bandit.held && !gp.held && /沒有能套的獸/.test(lastLog()), '對人用套索有反應');
    bandit.dead = bandit.hid = 1; gp.st = 'n'; gp.x = gx[0]; gp.y = gx[1]; yy.dead = 0;
    // 沒中
    window.ZQ_HIT = 0; useItem(P.inv.findIndex(i => i.id === 'zq_lasso'));
    const lg = S.gitems.find(g => g.id === 'zq_lasso');
    ok(lg && yy.fl && S.zq.cd.yema > S.t && countItem('zq_lasso') === nl - 1 && /撿回來/.test(S.log.slice(-3).map(l => l.t).join()), '沒中的後果不對');
    // 撿回來
    P.x = lg.x; P.y = lg.y; pickup(); ok(countItem('zq_lasso') === nl || S.gitems.includes(lg) === false, '套索撿不回來');
    // 中了：馴服三回合都對 → 成了，取名、變成現在這一匹，原本那一匹回驛站寄著
    const mk = (id) => { S.ents.filter(e => e.zq).forEach(e => { e.dead = e.hid = 1; }); S.zq.cd = {}; return zqSpawn(ZQ_CATCH[id], [P.x + 2, P.y]); };
    rest(); if (!countItem('zq_lasso')) addItem('zq_lasso', 2);
    zqBuy('donkey', 'hy'); S.mount.map = 'wild'; S.mount.x = P.x - 1; S.mount.y = P.y; mountSync();
    y = mk('yema'); window.ZQ_HIT = 1; window.ZQ_SEQ = ['好', '差', '好', '好'];
    useItem(P.inv.findIndex(i => i.id === 'zq_lasso'));
    ok(PANEL && PANEL.zq && panelEl.querySelectorAll('.zqleg img').length === 6, '套中了沒有馴服面板');
    PANEL.on.go.call(PANEL); renderPanel();
    ok(ZQ_T === null || ZQ_T.res === 'ok', '三對一錯沒成');
    const nm = (ZQ_T || {}).name; PANEL.on.rename.call(PANEL); PANEL.on.done.call(PANEL);
    ok(zqCur() === 'yema' && S.mount.n && S.mount.n !== nm && S.zq.got.yema === 1 && y.dead && S.zq.herd.some(h => h.k === 'donkey' && h.at === 'hy'), '成了之後不對 ' + JSON.stringify(S.mount));
    // 被甩：連錯兩次 → 輕傷一處、牠跑掉、冷卻
    rest(); const wn0 = (P.wounds || []).length; S.t = Math.max(S.t, 6 * 1440); y = mk('maoniu'); window.ZQ_SEQ = ['好', '差', '差'];
    useItem(P.inv.findIndex(i => i.id === 'zq_lasso')); PANEL.on.go.call(PANEL);
    ok(ZQ_T && ZQ_T.res === 'no' && (P.wounds || []).length === wn0 + 1 && y.fl && S.zq.cd.maoniu === S.t + 2 * 1440 && P.fat > 0, '被甩下來的後果不對 ' + JSON.stringify(P.wounds));
    PANEL.on.done.call(PANEL); ok(!PANEL && zqCur() === 'yema', '被甩之後坐騎變了');
    // 放手：不受傷、牠跑掉
    y = mk('lushu'); const wn1 = (P.wounds || []).length; window.ZQ_SEQ = [];
    useItem(P.inv.findIndex(i => i.id === 'zq_lasso')); PANEL.on.quit.call(PANEL);
    ok(ZQ_T.res === 'no' && (P.wounds || []).length === wn1 && y.fl, '放手不對'); PANEL.on.done.call(PANEL);
    // 打過的馴不了
    y = mk('yema'); y.hp -= 3; zqTurn(y); const nl2 = countItem('zq_lasso');
    ok(y.hurt && y.fl, '挨打沒跑'); y.fl = 0;
    useItem(P.inv.findIndex(i => i.id === 'zq_lasso')); ok(!PANEL && /打過的馴不了/.test(lastLog()) && countItem('zq_lasso') === nl2, '打過的還套得住');
    // 撞上去不打，說怎麼抓
    y = mk('yema'); const hpy = y.hp; P.stance = 0; tryMove(Math.sign(y.x - P.x), 0); y.x = P.x + 1; y.y = P.y; tryMove(1, 0);
    ok(y.hp === hpy && !y.hurt, '撞上去就打了');
    window.ZQ_HIT = undefined; window.ZQ_SEQ = undefined;

    // 6. 跑馬場、賽馬大賽只收馬與野馬
    ride('donkey'); const rw = rcRideWhy(); ride('yema'); const rw2 = zqRaceWhy(); ride('horse'); const rw3 = zqRaceWhy();
    ok(/只收馬/.test(rw) && rw2 === '' && rw3 === '', '跑馬場的擋法不對 ' + [rw, rw2, rw3]);

    // 7. 給 4E 的介面：zqKindAdd、zqCatchAdd（對象不是坐騎、成了叫自己的）、zqCur、zqAll、zqStat、ZQ_STEP
    let got = null; zqKindAdd('zq_test', { n: '試騎', r: 1, tr: '試', time: 0.9 }); ride('zq_test'); ok(zqStat('time') === 0.9 && zqStat('cap') === MOUNT.cap && zqCur() === 'zq_test' && zqAll()[0].k === 'zq_test', 'zqKindAdd 不對');
    zqCatchAdd({ id: 'zq_pet', n: '小貂', maps: ['wild'], ph: ['day'], bait: 'meat', rare: 1, rounds: 2, spr: 'yema', done: (id, e, n) => { got = [id, n]; } });
    ride('horse'); y = mk('zq_pet'); window.ZQ_HIT = 1; window.ZQ_SEQ = ['好', '好'];
    useItem(P.inv.findIndex(i => i.id === 'zq_lasso')); PANEL.on.go.call(PANEL); PANEL.on.done.call(PANEL);
    ok(got && got[0] === 'zq_pet' && zqCur() === 'horse', 'zqCatchAdd 的 done 沒叫到或動了坐騎');
    delete ZQ_CATCH.zq_pet; window.ZQ_HIT = undefined; window.ZQ_SEQ = undefined;
    ZQ_STEP.push((x, y2, k) => (k === 'horse' && x === P.x + 1 && y2 === P.y ? '馬不肯踩火' : ''));
    ok(rideBlock(P.x + 1, P.y) === '馬不肯踩火' && rideBlock(P.x - 1, P.y) === '', 'ZQ_STEP 沒接上'); ZQ_STEP.length = 0;

    // 8. 存讀檔：種類、名冊、冷卻、見過
    ride('bo'); zqS().herd = [{ k: 'mule', n: '鐵腿', at: 'dy', d: day() }]; zqS().seen.bo = 1;
    const sv = serialize(); S.mount = { own: 0 }; S.zq = null; loadState(sv);
    ok(zqCur() === 'bo' && zqS().herd[0].n === '鐵腿' && zqS().seen.bo && zqStat('fall') === 0, '存讀檔掉了');

    // 9. soak：一個月每天在灰窯原嚇跑一隻、換圖來回，東西不越積越多
    ride('horse'); S.mount.ride = 0; mountSync(); const g0n = S.gitems.length;
    for (let d = 0; d < 30; d++) {
      at(10, day() + 1); zqHour(); const e = zqHere(); if (e) zqScare(e, ''); if (e) e.dead = e.hid = 1;
      if (d % 5 === 0) { gotoMap('guandao', ...exitIn(MAPS.wild.exits.find(x => x.to === 'guandao'))); gotoMap('wild', ...WS); }
      beastDawn();
    }
    ok(S.ents.filter(e => e.zq).length <= 1 && Object.keys(S.zq.cd).length <= Object.keys(ZQ_CATCH).length && zqS().herd.length <= ZQ.max && S.gitems.length <= g0n + 1, 'soak 有東西越積越多 ' + [S.ents.filter(e => e.zq).length, S.gitems.length - g0n]);
    out.fail = fail; return out;
  });
  console.log(JSON.stringify(r, null, 1));
  if (errs.length) console.log('ERRS', errs);
  await b.close();
  const bad = r.fail.length || errs.length;
  console.log(bad ? 'FAIL ' + r.fail.length : 'PASS');
  process.exit(bad ? 1 : 0);
})();
