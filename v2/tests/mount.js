// V2-MB 馬與驛站：四座驛站的擺設與走得通、四站兩兩互通的票價與時間、選目的地的格子面板、買馬、上下馬、騎著每步的時間與動畫、
// 騎進城門被擋與其他騎不進去的地方、動手與跑條自動下馬、摔馬、野外過夜走回驛站與牽回、口哨、換圖帶馬、搭車運馬、馬鞍袋、
// 野獸追不追得上、HUD 標籤與說明、V 鍵、說明頁、跟麻布袋的接口（假的 SACK_CARRY）、舊存檔、存讀檔
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  const SEED = await require('./hold')(p);   // 定住：不然每次走的不一樣（SEED=數字 換一局）
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents); await p.clock.runFor(500);
  const r = await p.evaluate(() => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const at = (hour, d) => { S.t = (d === undefined ? Math.floor(S.t / 1440) : d) * 1440 + hour * 60; SHL_TIME._force({ wx: 'clear' }); };
    const rest = () => { P.fat = 0; P.sat = 80; P.thirst = 0; P.hp = maxHp(); P.wanted = 0; };
    const go = (map, x, y) => { if (mapId() !== map) gotoMap(map, x, y); P.x = x; P.y = y; P._path = null; headClose(); closePanel(); mapTick({}); };
    const M = () => S.mount;
    rest(); at(9, 2); P.gold = 2000;

    // 0. 舊存檔：沒有 S.mount 讀得進來，補上預設；驛站跟著地圖長出來
    const o0 = JSON.parse(serialize()); delete o0.mount;
    ok(loadState(JSON.stringify(o0)) && S.mount && S.mount.own === 0, '舊存檔讀不進來或沒補 S.mount');
    ok(OB[K(...STN.hy.flag)] === O.MT_FLAG && OB[K(...STN.hy.stable)] === O.MT_STABLE, '舊存檔的灰窯驛站沒長出來');

    // 1. 四座驛站：驛旗、馬廄、拴馬樁、草料、水槽、乘黃車、候車牌、驛丞（乘車、馬）；不蓋在點卯格子、小地點上；人、城門、出口都走得到
    const posts = Object.values(KA_POSTS);
    for (const s of COACH_ORDER) {
      const c = COACH_STOPS[s], L = STN[s];
      go(c.map, c.arr[0], c.arr[1]); coachSync();
      ok(OB[K(...L.flag)] === O.MT_FLAG && OB[K(...L.stable)] === O.MT_STABLE && OB[K(L.stable[0] + 1, L.stable[1])] === O.WIDE, s + ' 沒有驛旗或馬廄');
      ok(OB[K(...c.cart)] === O.COACH && OB[K(...c.sign)] === O.CSIGN, s + ' 沒有乘黃車或候車牌');
      ok(L.park.length >= 4 && L.park.every(q => passable(q[0], q[1]) && !ROAD[K(q[0], q[1])] && mtHitched(q) || s === 'yz'), s + ' 拴馬的格子不對');
      ok(s !== 'yz' || L.park.every(q => passable(q[0], q[1]) && mtHitched(q)), 'yz 拴馬的格子不對');
      ok((L.hay || [[82, 31]]).every(q => OB[K(...q)] === O.HAY) && (L.trough || [[80, 31]]).every(q => OB[K(...q)] === O.TROUGH), s + ' 沒有草料或水槽');
      const drv = S.ents.find(e => e.def === 'coach_' + s && !e.dead);
      ok(drv && DEF[drv.def].role === '驛丞' && talkOpts(drv, 0).some(o => o.act === 'coach') && talkOpts(drv, 0).some(o => o.act === 'horse'), s + ' 沒有驛丞或少了按鈕');
      for (const q of stnCells(s)) { ok(!posts.some(a => a[0] === c.map && a[1] === q[0] && a[2] === q[1]), s + ' 蓋到點卯格子 ' + q); ok(!ROAD[K(q[0], q[1])], s + ' 蓋到路上 ' + q); }
      const kb = ksBuilt[c.map]; if (kb) for (const [k] of kb.cells) ok(!stnCells(s).some(q => K(q[0], q[1]) === k), s + ' 蓋到小地點');
      const W = { k: 'npc' }, from = c.arr, dests = [c.drv, ...L.park].concat((MAPS[c.map].exits || []).map(e => [e.x, e.y]), (MAPS[c.map].town ? MAPS[c.map].town.gates : []));
      for (const q of dests) ok(findPath(W, from[0], from[1], q[0], q[1], 40000), s + ' 走不到 ' + q);
      for (const pa of posts) if (pa[0] === c.map) ok(passable(pa[1], pa[2]) && findPath(W, from[0], from[1], pa[1], pa[2], 40000), s + ' 點卯格子走不到 ' + pa);
      ok(ODEF[O.MT_FLAG].mini, '驛旗在小地圖上沒有顏色');
    }
    ok(['hy', 'dy', 'zx'].every(s => (MAPS[COACH_STOPS[s].map].marks || []).some(m => m[0] === COACH_STOPS[s].n)), '大地圖上沒有驛站的記號');

    // 2. 四站兩兩互通：票價、時間照表；選目的地是四格的面板，這一站灰掉
    const legs = {}; for (const s of COACH_ORDER) for (const t of COACH_ORDER) if (s !== t) {
      const c = COACH_STOPS[s]; go(c.map, c.arr[0], c.arr[1]); at(9); rest();
      const L = coachLeg(s, t), g0 = P.gold, t0 = S.t;
      ok(coachGo(s, t) && mapId() === COACH_STOPS[t].map && P.x === COACH_STOPS[t].arr[0] && P.y === COACH_STOPS[t].arr[1] && g0 - P.gold === L.fare && S.t - t0 === L.hours * 60, `${s}→${t} 不對 ${[g0 - P.gold, S.t - t0]}`);
      legs[s + t] = [L.fare, L.hours];
    }
    out.legs = legs;
    ok(legs.hyyz[0] === 6 && legs.hydy[0] === 10 && legs.dyzx[0] > legs.yzdy[0] && legs.hyzx[0] > legs.dyzx[0] && legs.hyzx[1] === 5, '票價表不對');
    go('zhenxi', 101, 41); coachSync(); at(9);
    const zd = S.ents.find(e => e.def === 'coach_zx'); coachMenu(zd);
    const cells = [...panelEl.querySelectorAll('.cg')];
    ok(PANEL && cells.length === 4 && cells.filter(x => x.disabled).length === 1 && panelEl.textContent.includes('灰窯鎮') && panelEl.textContent.includes('渡陰關') && panelEl.textContent.includes('22 兩'), '選目的地的面板不對');
    closePanel(); at(19); coachMenu(zd); ok([...panelEl.querySelectorAll('.cg')].every(x => x.disabled) && panelEl.textContent.includes('收車'), '收車了格子沒灰掉'); closePanel();
    at(9); P.wanted = 1; ok(!coachGo('zx', 'hy'), '通緝還載'); P.wanted = 0;

    // 3. 買馬：拴在這一站；同時只能一匹
    go('wild', 86, 46); coachSync(); at(9);
    let g0 = P.gold; ok(mountBuy('hy') && M().own && g0 - P.gold === MOUNT.price && M().map === 'wild' && M().tie && OB[K(M().x, M().y)] === O.MT_HORSE, '買馬不對');
    mountBuy('hy'); ok(g0 - P.gold === MOUNT.price, '買了第二匹');
    // 8R：每匹能力、脾氣不一樣，這支量的是底，擺成平常的一匹（個體的數字在 mount2.js 量）
    M().xr = { a: [3, 3, 3], t: '', q: 0, g: {} };
    ok(ODEF[O.MT_HORSE].hint().act === '上馬', '馬的提示不對');

    // 4. 上馬：走到旁邊、跑條、花時間，人站到馬的格子上
    const hx = M().x, hy = M().y; P.x = hx; P.y = hy - 1;
    let t0 = S.t; ok(mountOn() && mountRiding() && P.x === hx && P.y === hy && OB[K(hx, hy)] !== O.MT_HORSE && S.t - t0 === MOUNT.onMins, '上馬不對 ' + (S.t - t0));
    ok($('tags').innerHTML.includes('騎馬') && statTip('mount').includes('減半'), 'HUD 沒有騎馬標籤或說明');
    ok(!$('a-mount').hidden && $('a-mount').dataset.n === '下馬' && /下馬/.test(statTip('btn:mount')), '動作列沒有下馬');
    ok(stepGap() < 118 / 1.5, '騎馬連走的間隔不夠快');

    // 5. 騎著每步的時間減半（野外空地走 10 步；V2-PH 起走路一步 1 分、騎著半分）；動畫明顯快
    P.face = [1, 0];
    // 8B：鎮南的空地圈進窯市，從 y20 找會找到灰窯驛站旁邊（下馬會牽去驛站拴），改從官道南邊 y58 找
    const findField = () => { for (let y = 58; y < 75; y++) for (let x = 60; x < 95; x++) { let okk = true; for (let i = 0; i <= 10; i++) if (!passable(x + i, y) || rideBlock(x + i, y) || entAt(x + i, y)) okk = false; if (okk) return [x, y]; } return null; };
    let field = findField();
    ok(field, '找不到空地');
    go('wild', field[0], field[1]); P.pace = 0; M().acc = 0; t0 = S.t; for (let i = 0; i < 10; i++) tryMove(1, 0);
    const rideT = S.t - t0; ok(P.x === field[0] + 10 && rideT >= 4 && rideT <= 6, '騎著 10 步不是 5 分鐘上下（V2-PH：走路一步 1 分，騎著半分）' + rideT);
    ok(ANIM.get('player') && ANIM.get('player').dur === MOUNT.anim, '騎馬的動畫沒變快');
    out.rideT = rideT;
    // 走路對照
    mountOff(); P.x = field[0]; P.pace = 0; headClose(); t0 = S.t; for (let i = 0; i < 4; i++) tryMove(1, 0);
    ok(S.t - t0 === 4, '走路 4 步不是 4 分鐘 ' + (S.t - t0)); out.walkT = S.t - t0;

    // 6. 口哨：同一張圖、不太遠就過來；太遠叫不動
    M().x = field[0] + 8; M().y = field[1]; mountSync(); P.x = field[0]; P.y = field[1];
    ok(mountWhistle() && mtDist(M()) === 1, '口哨叫不過來');
    ok(mountOn() && mountRiding(), '口哨後上不了馬');

    // 7. 騎進城門被擋、泡泡；城門口下馬，馬拴到驛站
    go('wild', GATE_X, TOWN[3] + 1); P._path = null;
    ok(!tryMove(0, -1) && P.y === TOWN[3] + 1 && mountRiding() && SAYS.some(s => s.el.textContent.includes('城裡不許騎馬')), '騎進城門沒被擋');
    ok(mountOff() && !mountRiding() && M().tie && STN.hy.park.some(q => q[0] === M().x && q[1] === M().y), '城門口下馬沒拴到驛站');
    for (const s of ['dy', 'zx']) { go(COACH_STOPS[s].map, COACH_STOPS[s].arr[0], COACH_STOPS[s].arr[1]); const T = townHere(); ok(T.gates.every(q => rideBlock(q[0], q[1]) === '城裡不許騎馬'), s + ' 城門騎得進去'); }

    // 8. 其他騎不進去：屋裡、地城、棧道、沼水
    go('guandao', 77, 41); const zk2 = (() => { for (let k = 0; k < MW * MH; k++) if (ZN[k] >= 0 && !inTown(k % MW, (k / MW) | 0)) return k; return -1; })();
    ok(zk2 >= 0 && rideBlock(zk2 % MW, (zk2 / MW) | 0) === '屋裡騎不了馬', '屋裡騎得進去');
    go('fuzhao', 56, 2); let board = -1, wet = -1; for (let k = 0; k < MW * MH; k++) { if (GR[k] === G.BOARD && board < 0) board = k; if (wetGround(GR[k]) && wet < 0) wet = k; }
    ok(board >= 0 && rideBlock(board % MW, (board / MW) | 0).includes('棧道') && rideBlock(wet % MW, (wet / MW) | 0).includes('沼水'), '棧道、沼水騎得進去');

    // 9. 換圖：騎著的跟著，沒騎的留著；進地城自動下馬、馬留在地表
    go('wild', 86, 46); mountSync(); const mm = M(); P.x = mm.x; P.y = mm.y - 1; if (!passable(P.x, P.y)) P.y = mm.y + 1; mountOn();
    go('wild', 2, 38); ok(mountRiding(), '還在馬上');
    exitGo(MAPS.wild.exits.find(e => e.to === 'guandao')); ok(mapId() === 'guandao' && mountRiding() && M().map === 'guandao', '騎著換圖馬沒跟著');
    mountOff(); const left = [M().map, M().x, M().y];
    exitGo(MAPS.guandao.exits.find(e => e.to === 'wild')); ok(mapId() === 'wild' && M().map === 'guandao' && M().x === left[1], '沒騎的馬跟著換圖了');
    exitGo(MAPS.wild.exits.find(e => e.to === 'guandao')); ok(OB[K(left[1], left[2])] === O.MT_HORSE, '回來馬不在原地');
    P.x = left[1]; P.y = left[2] - 1; if (!passable(P.x, P.y) || entAt(P.x, P.y)) P.y = left[2] + 1; mountOn(); ok(mountRiding(), '官道上上不了馬');
    exitGo(MAPS.guandao.exits.find(e => e.to === 'wild')); P.x = GY_MOUTH[0]; P.y = GY_MOUTH[1] + 1; const before = [P.x, P.y];
    dunEnter(); ok(!outdoors() && !mountRiding() && M().map === 'wild' && Math.abs(M().x - before[0]) + Math.abs(M().y - before[1]) <= 3, '進地城沒把馬留在外面 ' + JSON.stringify(M()));
    dunOut(); ok(mapId() === 'wild' && OB[K(M().x, M().y)] === O.MT_HORSE, '出地城馬不在');

    // 10. 丟在野外過夜：06:00 走回最近的驛站；付草料錢牽回；拴著的不會走
    M().tie = 0; M().since = S.t - 600; at(6, day() + 1); ok(mountDawn(1) && M().lost === 'hy' && M().map === 'wild' && STN.hy.park.some(q => q[0] === M().x && q[1] === M().y), '野外過夜沒走回驛站');
    go('wild', 86, 46); P.x = M().x; P.y = M().y - 1; ok(!mountOn() && !mountRiding(), '沒付草料錢就騎走了');
    g0 = P.gold; mountFetch('hy'); ok(g0 - P.gold === MOUNT.feed && !M().lost, '草料錢不對');
    ok(!mountDawn(1), '拴著的馬自己走了');
    M().tie = 0; M().since = S.t; at(5, day()); S.t += 58; passTime(4, {}); ok(!M().lost, 'ACT_FAST 下背景走回自己觸發了'); M().tie = 1;

    // 11. 動手、拔武器、跑條自動下馬；被打摔馬
    go('wild', 86, 46); P.x = M().x; P.y = M().y - 1; mountOn(); ok(mountRiding(), '上不了馬');
    actRing(10, '撿柴', () => 1); ok(!mountRiding(), '跑條沒有自動下馬');
    mountKey(); ok(mountRiding(), 'V 上不了馬');
    toggleStance(); ok(!mountRiding() && P.stance, '拔武器沒先下馬'); toggleStance();
    mountKey(); go('wild', field[0], field[1]); ok(mountRiding(), '還在馬上 2');
    window.MT_FALL = 1; const hp0 = P.hp; UI.flash(P); ok(!mountRiding() && P.hp === hp0 - MOUNT.fallHurt && !M().tie, '被打沒摔下來');
    window.MT_FALL = 0; mountKey(); ok(mountRiding(), '摔了上不回去'); UI.flash(P); ok(mountRiding(), 'MT_FALL 0 還摔');
    const fe = spawnFoe('wolf', P.x + 1, P.y); tryMove(1, 0); ok(!mountRiding(), '騎著撞敵人沒先下馬'); fe.dead = true; S.ents = S.ents.filter(e => e !== fe);

    // 12. 野獸追不追得上：騎著跑 12 步，狼（速度 12）掉到兩格外、蠱蟲（14）跟得上；走路時狼貼著你（路上冒出來的劫匪會擋在中間，先拿掉）
    if (mountRiding()) mountOff();
    field = findField();   // 過了好幾天，遊方市集可能剛好擺在原來那一排
    const chase = (mon, ride) => {
      const m0 = S.mount; S.mount = ride ? { own: 1, n: 'x', ride: 1, map: mapId(), x: 0, y: 0 } : { own: 0 };
      go('wild', field[0] + 1, field[1]); const e = spawnFoe(mon, field[0], field[1]); e.aw = 1; e.seen = S.t; e.bar = 0; const pat = FOE[mon].pat; FOE[mon].pat = ['atk'];
      for (let i = 0; i < 9; i++) { S.ents = S.ents.filter(q => q === e || q.k !== 'mon'); P.hp = maxHp(); tryMove(1, 0); }
      const d = mdist(e, P); FOE[mon].pat = pat; e.dead = true; S.ents = S.ents.filter(x => x !== e); S.mount = m0; return d;
    };
    window.MT_FALL = 0;
    out.chase = { wolfRide: chase('wolf', 1), wolfWalk: chase('wolf', 0), bugRide: chase('bug', 1) };
    ok(out.chase.wolfRide >= 2 && out.chase.wolfWalk === 1 && out.chase.bugRide === 1, '追不追得上不對 ' + JSON.stringify(out.chase));
    rest(); mountSync();

    // 13. 馬鞍袋
    const cap0 = carryCap(); M().ride = 1; const capR = carryCap(); M().ride = 0; ok(capR - cap0 === MOUNT.cap, '馬鞍袋負重不對');

    // 14. 搭車運馬：馬拴在這一站就一起上車，多付錢，到站拴好
    go('wild', 86, 46); coachSync(); at(9); M().map = 'wild'; [M().x, M().y] = STN.hy.park[1]; M().tie = 1; mountSync();
    g0 = P.gold; ok(coachHaul('hy') === MOUNT.haul && coachGo('hy', 'zx') && g0 - P.gold === COACH_FARE['hy-zx'] + MOUNT.haul && M().map === 'zhenxi' && STN.zx.park.some(q => q[0] === M().x && q[1] === M().y) && M().tie, '搭車沒把馬運過去');
    ok(OB[K(M().x, M().y)] === O.MT_HORSE, '到站沒看到馬');
    go('zhenxi', 101, 41); at(9); ok(coachHaul('zx') === MOUNT.haul, '在鎮西站馬不算在身邊');
    M().map = 'wild'; ok(coachHaul('zx') === 0, '馬不在這站也收錢'); M().map = 'zhenxi'; mountSync();

    // 15. 跟麻布袋的接口：假的 SACK_CARRY，登記得進去；S.sack.on.horse 有就畫得出袋子
    const hadSack = typeof SACK_CARRY !== 'undefined';
    if (!hadSack) window.SACK_CARRY = [];
    mountSackReg(); const car = SACK_CARRY.find(c => c.id === 'horse');
    ok(car && car.cap === 1 && car.hidden() === false && SACK_CARRY.filter(c => c.id === 'horse').length === 1, '馬沒登記進 SACK_CARRY');
    P.x = M().x; P.y = M().y - 1; if (!passable(P.x, P.y)) P.y = M().y + 1; ok(car.near() && car.near().x === M().x && car.pos().map === 'zhenxi', 'near/pos 不對');
    const sk0 = S.sack; S.sack = Object.assign({}, S.sack || {}, { on: Object.assign({}, (S.sack && S.sack.on) || {}, { horse: 1 }) }); mountSync();
    ok(OVAR[K(M().x, M().y)] >= 4, '馬背上的袋子沒換圖');
    const px = (c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) n += d[i] * 3 + d[i + 1] * 7 + d[i + 2] + d[i + 3]; return n; };
    ok(px(MT_SPR[0][1][0]) !== px(MT_SPR[0][0][0]) && px(MT_SPR[2][1][0]) !== px(MT_SPR[2][0][0]), '馬背上的袋子畫不出來');
    mountKey(); ok(mountRiding() && car.with() && car.near().x === P.x, '騎著時袋子不算跟著');
    mountOff(); if (sk0) S.sack = sk0; else delete S.sack; mountSync(); if (!hadSack) delete window.SACK_CARRY;

    // 16. 說明頁、門路
    ok(helpPages().some(pg => pg[0] === '馬與驛站') && HELP_CAT['馬與驛站'] === 4, '說明頁沒有馬與驛站');
    ok(!helpPages().some(pg => JSON.stringify(pg).includes('三站：')), '說明頁還寫三站');

    // 17. 存讀檔：馬還在
    const pos = [M().map, M().x, M().y, M().n]; save();
    gotoMap('wild', 60, 40); loadState(localStorage.getItem(SAVE_KEY));
    ok(M().own && M().map === pos[0] && M().x === pos[1] && M().y === pos[2] && M().n === pos[3] && S.v === 3, '讀檔後馬不對');
    ok(mapId() !== 'zhenxi' || OB[K(pos[1], pos[2])] === O.MT_HORSE, '讀檔後地圖上沒有馬');
    out.mount = M();
    return { out, fail };
  });
  console.log(JSON.stringify(r.out));
  // V 鍵（真按鍵）：在馬旁邊按 V 上馬、再按 V 下馬
  const k = await p.evaluate(() => { closePanel(); headClose(); const m = S.mount; if (mapId() !== m.map) gotoMap(m.map, m.x, m.y - 1); P.x = m.x; P.y = m.y - 1; if (!passable(P.x, P.y)) P.y = m.y + 1; UI.refresh(); return [P.x, P.y]; });
  await p.keyboard.press('KeyV'); await p.clock.runFor(50);
  const k1 = await p.evaluate(() => mountRiding());
  await p.keyboard.press('KeyV'); await p.clock.runFor(50);
  const k2 = await p.evaluate(() => mountRiding());
  if (!k1 || k2) r.fail.push('V 鍵上下馬不對 ' + [k1, k2]);
  console.log('ERRS', JSON.stringify(errs.slice(0, 5)));
  if (r.fail.length || errs.length) { console.log('SEED=' + SEED + ' FAIL\n' + r.fail.join('\n')); await b.close(); process.exit(1); }
  console.log('mount ok');
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
