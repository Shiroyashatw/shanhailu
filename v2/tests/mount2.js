// 第 48 批 8R 坐騎加深與外區驛站：
// 一、個體：擲得出來、同種子同結果、1–5 都有、八種脾氣；舊存檔補一次、每次讀都一樣；存讀檔還在；換一匹、寄放時跟著走
// 二、能力真的有用：腳力、耐力（喘、歇回來）、膽子（遇敵、打雷、濃霧），白民對坐騎的加成，跑馬場讀得到腳力
// 三、照料：刷毛、好料一天一次，三段親近與好處；四、馬具三樣；五、八條騎術本事各一項
// 六、三座新驛站：擺設、走得到、不在集市與點卯格子上、大地圖有記號；跨站領、寄放、運來；七、真按鍵走一趟
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
const url = 'file://' + path.resolve(__dirname, '../index.html');
const SHOT = process.env.SHOT || '/tmp/mount2'; fs.mkdirSync(SHOT, { recursive: true });
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 }), errs = [];
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents);
  const r = await p.evaluate(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    closePanel(); headClose(); window.CHAT_OFF = 1; window.MT_FALL = 0;
    let WX = 'clear'; SHL_TIME.weatherHere = () => WX;
    const rest = () => { P.fat = 0; P.sat = 90; P.thirst = 0; P.hp = maxHp(); P.wanted = 0; P.cold = 0; P.pace = 0; };
    const at = (h, d) => { S.t = (d === undefined ? day() : d) * 1440 + h * 60; };
    const clear = () => { for (const e of S.ents) if (e.k === 'mon') e.dead = e.hid = 1; };
    const go = (m, x, y) => { if (mapId() !== m) gotoMap(m, x, y); clear(); P.x = x; P.y = y; P._path = null; headClose(); closePanel(); };
    const lv = (n) => { P.prof.qima = { lv: n, xp: 0 }; for (const k in P.sk || {}) if (k.startsWith('qima_')) delete P.sk[k]; };
    const N = (o) => Object.assign({ a: [3, 3, 3], t: '', q: 0, g: {} }, o);
    const ride = (k, o) => { S.mount = { own: 1, k, n: '試', map: mapId(), x: P.x, y: P.y, d: 3, ride: 1, tie: 0, since: S.t, lost: null, acc: 0, xr: N(o) }; mountSync(); };
    const has = (t) => S.log.slice(-6).some(l => t.test(l.t));
    // 找一條橫的空地：起點右邊 n 格都騎得過
    const lane = (n) => { for (let y = 58; y < 75; y++) for (let x = 60; x < 95; x++) { let q = 1; for (let i = 0; i <= n; i++) if (!passable(x + i, y) || rideBlock(x + i, y) || entAt(x + i, y) || OB[K(x + i, y)]) q = 0; if (q) return [x, y]; } return null; };
    rest(); at(9, 6); P.gold = 5000; go('wild', 86, 46);

    // 一、個體
    const cnt = [0, 0, 0, 0, 0, 0], ts = {}; for (let i = 0; i < 600; i++) { const X = xrRoll('s' + i); X.a.forEach(v => cnt[v]++); ts[X.t] = (ts[X.t] || 0) + 1; }
    out.cnt = cnt; out.ts = ts;
    ok(JSON.stringify(xrRoll('甲')) === JSON.stringify(xrRoll('甲')) && cnt.slice(1).every(n => n > 90) && Object.keys(ts).length === 8 && Object.keys(XR_TEMP).length >= 8, '擲個體不對');
    ok(Array.from({ length: 200 }, (_, i) => xrRoll('w' + i, 1)).every(X => X.a.every(v => v >= 2)), '野外抓的有 1');
    ok(Object.values(XR_TEMP).every(t => t.n.length <= 8 && t.d.length <= 24 && t.fx), '脾氣的字太長');
    mountBuy('hy'); ok(S.mount.xr && S.mount.xr.a.length === 3 && XR_TEMP[S.mount.xr.t], '買的馬沒有能力'); zqBuy('mule', 'hy'); ok(zqS().herd[0].xr, '再買的沒有能力');
    const sv = JSON.parse(serialize()); ok(loadState(JSON.stringify(sv)) && S.mount.xr.t === sv.mount.xr.t && S.zq.herd[0].xr.t === sv.zq.herd[0].xr.t, '存讀檔能力掉了');
    delete sv.mount.xr; delete sv.zq.herd[0].xr; const old = JSON.stringify(sv), two = [0, 1].map(() => { loadState(old); return JSON.stringify([S.mount.xr.a, S.mount.xr.t, S.zq.herd[0].xr]); }); ok(two[0] === two[1] && S.zq.herd[0].xr.a.length === 3, '舊存檔補的能力每次不一樣 ' + two);
    { const a = S.mount.xr, c = zqS().herd[0].xr; go('wild', 86, 46); at(9); zqSwap(0, 'hy'); ok(S.mount.xr === c && zqS().herd.some(h => h.xr === a), '換一匹時能力沒跟著'); }

    // 二、能力
    // 路人、野獸會走到這條空地上擋住第一步：每次起跑前把這一排清空
    const L = lane(14); ok(L, '找不到空地'); const clr = () => { S.ents = S.ents.filter(e => !(e.y === L[1] && e.x > L[0] && e.x <= L[0] + 14)); }; const run = (n) => { go('wild', L[0], L[1]); clr(); S.mount.acc = 0; const t = S.t; for (let i = 0; i < n; i++) tryMove(1, 0); return [P.x - L[0], S.t - t]; };
    go('wild', L[0], L[1]); ride('horse'); ok(mtStat('time') === MOUNT.time && mtStat('spd') === MOUNT.spd && mtStat('fall') === MOUNT.fall, '3 不是平常');
    const T = [1, 5].map(a => { ride('horse', { a: [a, 3, 3] }); return [mtStat('time'), mtStat('spd'), stepGap()]; }); out.foot = T; ok(T[1][0] < T[0][0] && T[1][1] > T[0][1] && T[1][2] < T[0][2], '腳力沒影響');
    ride('horse', { a: [5, 5, 3] }); const h5 = rdHorse('試'); ride('horse', { a: [1, 1, 3] }); const h1 = rdHorse('試'); ok(h5.spd - h1.spd === 4 && h5.sta - h1.sta === 4, '跑馬場沒算腳力耐力');
    ride('horse', { a: [3, 1, 3] }); S.mount.xr.r = 88; S.mount.xr.rt = S.t; run(4); ok(S.mount.xr.w === 1 && mtStat('time') === 1 && mtStat('spd') === 1 && has(/跑喘了/), '跑不喘'); UI.refresh(); ok($('tags').innerHTML.includes('騎馬・喘'), 'HUD 沒寫喘');
    S.t += 31; xrRest(S.mount.xr); ok(!S.mount.xr.w && mtStat('time') === MOUNT.time, '歇半小時還在喘'); S.t += 31; xrRest(S.mount.xr); ok(S.mount.xr.r < 2, '歇一小時沒回滿');
    // 膽子：給 XR_BALK 1 就一定鬧（有東西讓牠怕才會）
    window.XR_BALK = 1; window.XR_THROW = 0; const go1 = () => { XR_LAST = 0; go('wild', L[0], L[1]); clr(); if (!mountRiding()) ride('horse', S.mount.xr); return tryMove(1, 0); };
    ride('horse', { a: [3, 3, 1] }); go1(); ok(P.x === L[0] + 1, '沒事也鬧脾氣');
    WX = 'downpour'; go1(); ok(P.x === L[0] && mountRiding() && has(/雷聲/), '打雷下大雨沒反應'); ride('horse', { a: [3, 3, 5] }); go1(); ok(P.x === L[0] + 1, '膽子 5 還怕打雷'); WX = 'clear';
    { const X0 = xeDens; xeDens = () => 0.8; ride('horse', { a: [3, 3, 1] }); go1(); ok(P.x === L[0] && has(/霧裡看不清/), '濃霧沒反應'); xeDens = X0; }
    { ride('horse', { a: [3, 3, 1] }); go('wild', L[0], L[1]); const e = spawnFoe('wolf', L[0], L[1] + 1); e.aw = 1; XR_LAST = 0; const hp = P.hp; xrBalk(S.mount.xr); ok(has(/生人的味道/), '遇敵沒反應'); window.XR_THROW = 1; XR_LAST = 0; if (!mountRiding()) ride('horse', S.mount.xr); ok(xrBalk(S.mount.xr) && !mountRiding() && has(/顛了下來/), '顛不下來'); clear(); S.ents = S.ents.filter(q => q !== e); out.thr = hp - P.hp; }
    window.XR_BALK = 0; window.XR_THROW = undefined; ok(XR_LAST > 0, '鬧完沒有空檔');
    const q0 = [0, 1, 2].map(i => { ride('horse', { a: [3, 3, 1], q: [0, 20, 60][i] }); WX = 'downpour'; const f = xrFear(S.mount.xr)[0]; WX = 'clear'; return f; }); ok(q0[0] > q0[1] && q0[1] > q0[2], '親近了沒少鬧脾氣');
    // 脾氣逐個
    const F = (t, n, o) => { ride('horse', Object.assign({ t }, o)); return n(S.mount.xr); }, st = (n) => () => mtStat(n);
    ok(F('wen', st('fall')) < F('', st('fall')) && F('jiang', xrMax) > F('', xrMax) && F('lan', xrMax) < F('', xrMax) && F('nian', st('whistle')) > F('', st('whistle')), '溫馴、倔、懶、黏人沒作用');
    at(23); ok(F('ye', st('time')) < F('', st('time')), '夜遊沒作用'); at(9); WX = 'rain'; ok(F('jing', xrFear) && !F('', xrFear), '愛乾淨沒作用'); WX = 'clear';
    { go('wild', L[0], L[1]); const e = spawnFoe('wolf', L[0] + 5, L[1]); e.aw = 1; ok(F('hao', st('spd')) > F('', st('spd')), '好勝沒作用'); S.ents = S.ents.filter(q => q !== e); }
    ok(zqFee({ d: day() - 2, xr: N({ t: 'tan' }) }) > zqFee({ d: day() - 2, xr: N() }), '貪吃沒作用');
    ride('horse', { t: 'lan' }); mountOff(); S.mount.since = S.t - 600; S.mount.tie = 0; ok(!mountDawn(1) && !S.mount.lost, '懶的自己走掉了');
    // 白民
    { const r0 = P.race, c = (k) => { P.race = k; ride('horse'); return [mtStat('time'), mtStat('spd'), mtStat('fall')]; }, a = c('ren'), w = c('baimin'); ok(w[0] < a[0] && w[1] > a[1] && w[2] < a[2], '白民騎馬沒加成 ' + JSON.stringify([a, w]));
      P.race = 'baimin'; const X = N(); S.mount.xr = X; xrBond(X, 2); ok(X.q === 3, '白民親近沒加成'); P.race = r0; }

    // 三、照料
    const beside = (o) => { go('wild', L[0], L[1]); ride('horse', o); mountOff(); P.x = S.mount.x; P.y = S.mount.y + 1; if (!passable(P.x, P.y)) P.y = S.mount.y - 1; return S.mount.xr; };
    let X = beside(); const w0 = mtStat('whistle'), f0 = mtStat('fall');
    ok(xrBrush() && X.q === XR.BRUSH && X.bd === day() && !xrBrush(), '刷毛不對'); ok(!xrFeed('dou'), '沒料也餵');
    addItem('soybean', 4); addItem('honey', 1); addItem('berry', 2); addItem('radish', 1); addItem('salt', 1); const sb = countItem('soybean');
    ok(xrFeed('dou') && countItem('soybean') === sb - 2 && X.q === XR.BRUSH + 3 && xrA(X, 1) === 4 && !xrFeed('mi'), '餵好料不對'); S.t += 1440; ok(xrA(X, 1) === 3 && xrFeed('mi') && xrA(X, 0) === 4, '隔天好料不對'); S.t += 1440; ok(xrFeed('luo') && xrA(X, 2) === 4, '鹽拌蘿蔔不對'); S.t += 1440;
    const stg = [0, 20, 60].map(q => { X.q = q; return [xrStage(X), mtStat('fall'), mtStat('whistle')]; }); ok(stg.every((s, i) => s[0] === i) && stg[2][1] < stg[1][1] && stg[1][1] < f0 && stg[2][2] > stg[1][2] && stg[1][2] > w0, '三段親近不對 ' + JSON.stringify(stg));
    X.q = 19; xrBond(X, 1); ok(has(/相熟/), '升一段沒說');
    ODEF[O.MT_HORSE].use(S.mount.x, S.mount.y); ok(HEAD && ['刷毛', '餵好料', '馬具'].every(t => HEAD.opts.some(o => o.label.startsWith(t))) && HEAD.text.includes('腳力'), '坐騎的選單不對'); headClose();

    // 四、馬具
    X = beside(); const g0 = [mtStat('fall'), xrMax(X), mtStat('cap')]; for (const s in XR_GEAR) { ok(!xrGear(s), '沒有也裝得上 ' + s); P.gold = 500; xrBuyGear(s); ok(500 - P.gold === XR_GEAR[s].p && countItem(XR_GEAR[s].id) === 1 && xrGear(s) && !countItem(XR_GEAR[s].id), '裝不上 ' + s); }
    ok(mtStat('fall') < g0[0] && xrMax(X) > g0[1] && mtStat('cap') === g0[2] + XR.G_CAP, '馬具沒作用'); xrGear('dai'); ok(countItem('xr_dai') === 1 && mtStat('cap') === g0[2], '拆不下來');
    ok(['v_xr_an', 'v_xr_dai'].every(id => CK.pi.recipes.some(q => q.id === id)) && CK.duan.recipes.some(q => q.id === 'p_xr_ti'), '沒有配方'); P.gold = 5000;

    // 五、八條本事
    ok([10, 25, 35, 45, 50, 60, 75, 90].every(n => { lv(n); const a = hasSk('qima_' + n); lv(n - 1); return a && !hasSk('qima_' + n); }), '八條本事的門檻不對');
    const both = (n, f) => { lv(n - 1); const a = f(); lv(n); return [a, f()]; };
    let v = both(10, () => { go('wild', L[0], L[1]); ride('horse'); actRing(5, '採集', () => 1); return mountRiding(); }); ok(!v[0] && v[1], '俯身採 ' + v); actRing(5, '挖礦', () => 1); ok(!mountRiding(), '騎著挖礦');
    v = [0, 25].map(n => { lv(n); return rideFx().on; }); ok(v[1] < v[0], '人馬相熟 ' + v);
    WX = 'downpour'; v = both(35, () => { go('wild', L[0], L[1]); ride('horse'); return wxPace(); }); ok(v[0] < 1 && v[1] === 1, '穩蹄 ' + v); WX = 'clear';
    { const X0 = xeDens; xeDens = () => 0.5; v = both(45, () => { at(23); go('wild', L[0], L[1]); ride('horse'); return [lightVal(), xeSight()]; }); ok(v[1][0] - v[0][0] === XR.SIGHT && v[1][1] - v[0][1] === XR.SIGHT, '老馬識途 ' + JSON.stringify(v)); at(9); xeDens = X0; }
    { const p0 = [P.x, P.y]; wxLost(); ok(P.x === p0[0] && P.y === p0[1] && has(/認出了路/), '霧裡還是迷路'); }
    v = [0, 50].map(n => { lv(n); return rideFx().off; }); ok(v[0] > 0 && v[1] === 0, '鞍上穩當 ' + v); v = [50, 75].map(n => { lv(n); return rideFx().whistle; }); ok(v[1] > v[0], '縱馬如風 ' + v);
    v = both(60, () => { go('wild', L[0], L[1]); clr(); ride('horse'); const k = K(L[0] + 1, L[1]); OB[k] = O.FENCE; tryMove(1, 0); OB[k] = 0; return P.x - L[0]; }); ok(v[0] === 0 && v[1] === 2, '躍馬 ' + v);
    { const k = K(L[0] + 1, L[1]), k2 = K(L[0] + 2, L[1]); OB[k] = O.FENCE; OB[k2] = O.ROCK; go('wild', L[0], L[1]); ride('horse'); tryMove(1, 0); OB[k] = OB[k2] = 0; ok(P.x === L[0] && mountRiding(), '對面沒空地也跳'); }
    v = both(90, () => { const e = MAPS.wild.exits.find(q => q.to === 'guandao'); go('wild', L[0], L[1]); ride('horse'); mountOff(); S.mount.map = 'guandao'; S.mount.x = 50; S.mount.y = 40; mountSync(); mountKey(); return e && S.mount.map; }); ok(v[0] === 'guandao' && v[1] === 'wild' && mtDist(S.mount) <= 3, '人馬一心 ' + v);
    lv(0);

    // 六、三座新驛站
    const posts = Object.values(KA_POSTS), names = new Set(), lines = []; S.zq.herd = [];
    for (const s of ['bei', 'dong', 'nan']) {
      const c = COACH_STOPS[s], Q = STN[s], a = c.arr; at(9); go(c.map, a[0], a[1]); coachSync();
      ok(OB[K(...Q.flag)] === O.MT_FLAG && OB[K(...Q.stable)] === Q.so && OB[K(...Q.hay[0])] === O.HAY && OB[K(...Q.trough[0])] === O.TROUGH && Q.park.every(q => passable(...q) && mtHitched(q)) && stnNear(12) === s, s + ' 擺設不對');
      const d = S.ents.find(e => e.def === 'coach_' + s && !e.dead); ok(d && !talkOpts(d, 0).some(o => o.act === 'coach') && talkOpts(d, 0).some(o => o.act === 'horse'), s + ' 驛丞不對'); names.add(DEF['coach_' + s].n); lines.push(...DEF['coach_' + s].lines);
      const W = { k: 'npc' }, tw = MAPS[c.map].town || {}; for (const q of [c.drv, ...Q.park, ...(MAPS[c.map].exits || []).map(e => [e.x, e.y]), ...(tw.gates || [])]) ok(findPath(W, a[0], a[1], q[0], q[1], 40000), s + ' 走不到 ' + q);
      const cells = stnCells(s), mk = tw.market || {}, R = mk.rect, on = (q) => cells.some(z => z[0] === q[0] && z[1] === q[1]);
      ok(!(R && cells.some(q => q[0] >= R[0] && q[0] <= R[2] && q[1] >= R[1] && q[1] <= R[3])) && ![...(mk.slots || []), ...(mk.spots || [])].some(on), s + ' 蓋到集市');
      ok(!posts.some(q => q[0] === c.map && on([q[1], q[2]])) && !cells.some(q => ROAD[K(...q)]), s + ' 蓋到點卯格子或路上'); ok(!cells.some(q => inTown(...q)), s + ' 蓋進城裡');
      ok(MAPS[c.map].marks.some(m => m[0] === c.n), s + ' 大地圖沒記號');
      // 三座都能買、寄、領、換
      S.mount = { own: 0 }; S.zq.herd = []; P.gold = 5000; mountBuy(s); ok(S.mount.map === c.map && Q.park.some(q => q[0] === S.mount.x && q[1] === S.mount.y) && OB[K(S.mount.x, S.mount.y)] === O.MT_HORSE, s + ' 買不到');
      const n = S.mount.n, x = S.mount.xr; x.t = 'wen'; xrPark(s); ok(!S.mount.own && zqS().herd.length === 1 && zqS().herd[0].at === s && zqS().herd[0].xr === x, s + ' 寄不了');
      const g = P.gold; xrHaul(0, s); ok(S.mount.own && S.mount.n === n && S.mount.xr === x && g - P.gold === MOUNT.feed, s + ' 原站領回不對 ' + (g - P.gold));
      // 寄在這裡、到鎮西領
      xrPark(s); go('zhenxi', 101, 41); const g2 = P.gold; ok(/運費/.test(xrHaul(0, 'zx')) && g2 - P.gold === XR.HAUL[1] + MOUNT.feed && S.mount.map === 'zhenxi' && S.mount.xr === x && !zqS().herd.length, s + '→鎮西領不到');
      // 丟在鎮西，在這裡付錢運來
      go(c.map, a[0], a[1]); const g3 = P.gold; xrCall(s); ok(g3 - P.gold === XR.HAUL[1] && S.mount.map === c.map && S.mount.tie, s + ' 運不過來');
      zqStable(d, s); ok(panelEl.querySelectorAll('.xrm').length >= 2 && panelEl.querySelectorAll('[data-act="xrg"]').length === 3 && panelEl.querySelector('[data-act="park"]'), s + ' 面板不對'); closePanel();
      ok(mtHome(c.map, 5) === s, s + ' 走失不回這一站');
    }
    ok(names.size === 3 && new Set(lines).size === lines.length, '驛丞同名或同句');
    ok(xrHaulFee('hy', 'zx') === XR.HAUL[0] && xrHaulFee('hy', 'bei') === XR.HAUL[1] && xrHaulFee('hy', 'hy') === 0, '運費不對');
    P.gold = 3; xrPark('nan'); ok(xrHaul(0, 'nan') === '銀兩不夠。' && !S.mount.own && P.gold === 3, '沒錢也領'); P.gold = 5000;
    ok([[4, 33, 'zhenbei'], [48, 25, 'zhennan']].every(([x, y, m]) => { gotoMap(m, x, y); return /驛站/.test(SIGNS[K(x, y)]); }), '路牌沒寫驛站'); gotoMap('zhendong', 28, 34); ok(Object.values(ZD_BOARD_T).some(t => t.includes('鎮東驛站')), '鎮東木牌沒寫');
    return { out, fail };
  });
  // 七、真按鍵：鎮北驛站，走到馬旁邊按 F 刷毛、V 上馬、走出院子
  const has = await p.evaluate(() => { closePanel(); headClose(); S.mount = { own: 0 }; S.zq.herd = []; P.gold = 5000; S.t = (day() + 1) * 1440 + 600; gotoMap('zhenbei', 22, 31); coachSync(); mountBuy('bei'); S.mount.xr = { a: [3, 3, 3], t: 'wen', q: 0, g: {} }; const M = S.mount; P.x = M.x; P.y = M.y + 1; P.face = [0, -1]; P._path = null; for (const e of S.ents) if (e.k === 'mon') e.dead = e.hid = 1; UI.refresh(); return [P.x, P.y]; });
  await p.waitForTimeout(200); await p.keyboard.press('KeyF'); await p.waitForTimeout(250); await p.screenshot({ path: SHOT + '/menu.png' });
  const menu = await p.evaluate(() => HEAD && HEAD.opts.map(o => o.label)); const i = menu ? menu.findIndex(t => t.startsWith('刷毛')) : -1; if (i < 0) r.fail.push('F 開不了選單 ' + JSON.stringify([has, menu]));
  await p.keyboard.press('Digit' + (i + 1)); await p.waitForTimeout(250); const q = await p.evaluate(() => S.mount.xr.q); if (q !== 2) r.fail.push('按鍵刷毛沒加親近 ' + q);
  await p.keyboard.press('Escape'); await p.evaluate(() => { headClose(); closePanel(); }); await p.keyboard.press('KeyV'); await p.waitForTimeout(150);
  const y0 = await p.evaluate(() => [mountRiding(), P.y]); await p.keyboard.down('KeyS'); await p.waitForTimeout(500); await p.keyboard.up('KeyS'); const y1 = await p.evaluate(() => [mountRiding(), P.y]);
  if (!y0[0] || !y1[0] || y1[1] <= y0[1]) r.fail.push('V 上馬、往南騎不對 ' + JSON.stringify([y0, y1]));
  await b.close(); console.log(JSON.stringify(r.out)); if (errs.length || r.fail.length) { console.log('FAIL\n' + r.fail.concat(errs.slice(0, 5)).join('\n')); process.exit(1); } console.log('mount2 ok');
})().catch(e => { console.error(e); process.exit(1); });
