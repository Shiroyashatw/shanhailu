// V2-IA 鎮西城與東郊：官道北緣的岔路通到東口關（3 小時）、過路費（一天一次）、夜裡關城門的三條路（等天亮、東郊借宿、塞錢走小門）、
// 西城客棧與東郊借宿住的房間、店的貨架（沒登記的貨不上架）、糧倉只收生肉、天星能鑑定、施粥、治傷、南北門「路還沒通」、
// 孩子、大地圖、說明頁、存讀檔
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.addInitScript(() => { window.ACT_FAST = true; });   // 跑條立刻完成（act.js）
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents);
  const r = await p.evaluate(() => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const at = (hour, d) => { S.t = (d === undefined ? Math.floor(S.t / 1440) : d) * 1440 + hour * 60; SHL_TIME._force({ wx: 'clear' }); };
    const who = (id) => S.ents.find(e => e.def === id && !e.dead);
    const rest = () => { P.fat = 0; P.sat = 60; P.thirst = 0; P.hp = maxHp(); };
    const near = (e) => { P.x = e.x; P.y = e.y + 1; if (!passable(P.x, P.y)) P.y = e.y - 1; };
    // 頭上選單、說明泡泡：記下來
    let info = null, choice = null; const inf0 = UI.info, ch0 = UI.choice;
    UI.info = (t, x) => { info = [t, x]; }; UI.choice = (t, x, o) => { choice = [t, x, o]; };
    rest(); at(9, 2); P.gold = 500;

    // 1. 官道北緣的岔路：路鋪到圖邊，出口三個時辰到鎮西的東口關外
    exitGo(MAPS.wild.exits.find(e => e.to === 'guandao')); at(9); outBack(S.t);
    const ge = MAPS.guandao.exits.find(e => e.to === 'zhenxi');
    ok(ge && ge.x === 48 && ge.y === 0 && ge.hours === 3 && OB[K(48, 0)] === O.EXIT, '官道沒有往鎮西的出口');
    let road = 1; for (let y = 1; y <= 36; y++) if (!passable(48, y)) road = 0;
    ok(road, '官道往鎮西的岔路走不通');
    const t0 = S.t; exitGo(ge); outBack(S.t);
    ok(mapId() === 'zhenxi' && P.x >= 108 && Math.abs(P.y - 40) <= 1 && S.t - t0 >= 180, '到不了鎮西或時間不對 ' + [mapId(), P.x, P.y, S.t - t0]);
    ok(townHere() && townHere().id === 'zhenxi' && MAPS.zhenxi.name === '鎮西城', '鎮西不算城鎮');
    ok(MAPS.zhenxi.exits.find(e => e.to === 'guandao' && e.x === 111 && e.y === 40), '鎮西沒有回官道的出口');

    // 2. 每棟有人、有家具；物件編號都在 580–619
    const zb = BLD.filter(x => x.map === 'zhenxi');
    ok(zb.length >= 30, '鎮西的房子太少 ' + zb.length);
    for (const bd of zb) {
      if (bd.house || bd.home) continue;   // 待售的宅子本來就是空的（第 38 批）
      let n = 0; for (let y = bd.y + 1; y < bd.y + bd.h - 1; y++) for (let x = bd.x + 1; x < bd.x + bd.w - 1; x++) if (OB[K(x, y)] && !isWallObj(OB[K(x, y)])) n++;
      ok(n >= 3 || bd.id === 'zx_ghost' || bd.id === 'zx_yizhuang', bd.n + ' 是空屋');
    }
    for (const k in O) if (k.startsWith('ZX_')) ok(O[k] >= 580 && O[k] <= 619, k + ' 編號出界 ' + O[k]);
    for (const id of ['zx_star', 'zx_innk', 'zx_herb', 'zx_postm', 'zx_clerk', 'zx_qm', 'zx_cang', 'zx_medic', 'zx_smith', 'zx_monk', 'zx_host', 'zx_toll1', 'zx_kid1', 'zx_beg1', 'zx_pat1'])
      ok(who(id), '沒有 ' + id);
    for (const d of ZX_NPCS) for (const q of [d.pos, d.bed].concat(d.sched.map(x => [x[1], x[2]]))) if (q && !findPath({ k: 'npc' }, 60, 41, q[0], q[1], 20000)) fail.push(d.id + ' 走不到 ' + q);
    for (const d of ZX_NPCS) if (d.bed) ok([O.BED, O.MAT].includes(OB[K(d.bed[0], d.bed[1])]), d.id + ' 的床不是床');
    ok(childIs(who('zx_kid1')) && childIs(who('zx_kid2')), '鎮西的孩子不算孩子');

    // 3. 東口關：從東邊走進門洞，稅卒攔下；交 2 兩，今天進出不再收
    at(9); zxGateSync(); P.x = 91; P.y = 40; headClose();
    let g0 = P.gold; tryMove(-1, 0);
    ok(P.x === 91 && HEAD && HEAD.e === who('zx_toll1') && headRows()[0].some(o => o.act === 'zx_pay'), '進東口關沒被攔');
    HEAD.on.zx_pay.call(HEAD);
    ok(g0 - P.gold === 2 && zxS().paid === day() && !HEAD, '過路費沒收對 ' + (g0 - P.gold));
    tryMove(-1, 0); ok(P.x === 90, '交了錢還進不去');
    P.x = 91; tryMove(-1, 0); ok(P.x === 90 && !HEAD, '同一天又收一次');
    at(9, day() + 1); P.x = 91; headClose(); tryMove(-1, 0); ok(P.x === 91 && HEAD, '隔天沒再收');
    HEAD.on.zx_back.call(HEAD); ok(!HEAD && P.x === 91, '回頭不對');

    // 4. 夜裡關城門：22:00 門扇擺上；撞門三條路
    at(23); zxGateSync();
    ok(['e', 's', 'n'].every(s => ZX_GATES[s].every(([x, y]) => OB[K(x, y)] === O.ZX_GATE)), '夜裡城門沒關');
    P.x = 90; P.y = 40; choice = null; ACT_AT = [89, 40]; interactObj(89, 40); ACT_AT = null;
    ok(choice && choice[2].length === 3 && choice[2][1][0].includes('東郊借宿'), '城外撞門的選項不對 ' + JSON.stringify(choice && choice[2].map(o => o[0])));
    g0 = P.gold; choice[2][2][1]();
    ok(P.x === 88 && P.y === 40 && g0 - P.gold === 5, '塞錢沒走小門進城 ' + [P.x, P.y, g0 - P.gold]);
    choice = null; interactObj(89, 40);
    ok(choice && choice[2].length === 2, '城裡撞門的選項不對');
    choice[2][0][1]();   // 等到天亮
    ok(hour() === 5 && OB[K(89, 40)] !== O.ZX_GATE, '等天亮沒開門 ' + hour());

    // 5. 東郊借宿 4 兩、住草鋪；西城客棧 10 兩、住客房
    at(20); outBack(S.t); rest(); const host = who('zx_host'); near(host); interactPanel(host);
    const ro = headRows()[0].find(o => o.act === 'room');
    ok(ro && ro.label === '借宿一晚' && ro.extra.startsWith(lodgeCost(4) + ' 兩'), '二房東的借宿不對 ' + JSON.stringify(ro) + JSON.stringify(HEAD && headRows()) + [host.x, host.y, host.st, P.x, P.y]);
    g0 = P.gold; HEAD.on.room.call(HEAD);
    ok(g0 - P.gold === lodgeCost(4) && zxS().inn === 'jiao' && hour() >= 5 && hour() <= 9, '東郊借宿沒收錢或沒睡 ' + [g0 - P.gold, zxS().inn, hour()]);
    ok(INN.rest === 8, '借宿後客棧價錢沒還原');
    headClose(); at(20); outBack(S.t); rest(); const ik = who('zx_innk'); near(ik); interactPanel(ik);
    g0 = P.gold; HEAD.on.room.call(HEAD);
    ok(g0 - P.gold === lodgeCost(10) && zxS().inn === 'inn' && innOf().pos[0] === 60, '西城客棧不對 ' + [g0 - P.gold, zxS().inn]);
    headClose();

    // 6. 店：貨架只上有登記的貨；天星能鑑定；糧倉只收生肉
    at(10);
    for (const id of ['zx_market', 'zx_inn', 'zx_apoth', 'zx_camp', 'zx_granary', 'zx_forge'])
      ok(S.shops[id] && S.shops[id].every(s => ITEMS[s.id] || SHL_DATA.BASES[s.id]), id + ' 架上有沒登記的貨');
    ok(S.shops.zx_market.length >= 10 && S.shops.zx_apoth.some(s => s.id === 'pot_hp'), '天星／總社貨太少');
    ok(SHL_DATA.BUILDINGS.zx_market.identify, '天星不能鑑定');
    const star = who('zx_star'); near(star);
    const bi = S.shops.zx_market.findIndex(s => s.id === 'bread'); g0 = P.gold;
    ok(bi >= 0 && buy(star, bi, 1) === '' && P.gold < g0, '天星買不到炊餅');
    const cang = who('zx_cang'); near(cang);
    addItem('meat', 2); addItem('wood', 1);
    ok(sellPrice(cang, P.inv.find(i => i.id === 'meat')) > 0, '糧倉不收生肉');
    ok(!sellPrice(cang, P.inv.find(i => i.id === 'wood')), '糧倉收了生肉以外的東西');
    g0 = P.gold; ok(sell(cang, P.inv.findIndex(i => i.id === 'meat'), 2) === '' && P.gold > g0, '賣不了生肉給糧倉');
    out.restock = (restock(), S.shops.zx_market.map(s => s.id).join(','));

    // 7. 施粥（清晨 6 點、傍晚 5 點，一頓一碗）、破曉分營治傷
    at(6); headClose(); const mk = who('zx_monk'); mk.x = 37; mk.y = 54; mk.st = 'w'; near(mk);
    let zo = talkOpts(mk, 0).find(o => o.act === 'zx_zhou'); ok(zo && !zo.dis, '施粥時辰領不到粥');
    interactPanel(mk); const s0 = P.sat; HEAD.on.zx_zhou.call(HEAD);
    ok(P.sat - s0 > 20 && zxS().zhou >= 0, '領粥沒加飽食');
    zo = talkOpts(mk, 0).find(o => o.act === 'zx_zhou'); ok(zo.dis, '一頓領了兩碗');
    headClose(); at(10); zo = talkOpts(mk, 0).find(o => o.act === 'zx_zhou'); ok(zo.dis, '不是施粥時辰也能領');
    const md = who('zx_medic'); near(md); P.hp = 10; g0 = P.gold; interactPanel(md); HEAD.on.zx_heal.call(HEAD);
    ok(P.hp === maxHp() && g0 - P.gold === 6, '治傷不對 ' + [P.hp, g0 - P.gold]);
    headClose();

    // 8. 南門、北門：那頭的圖還沒有就「路還沒通」；鎖著的門、懸賞榜給一句話
    if (typeof MAPS.zhangze === 'undefined') {
      info = null; exitAsk(50, 79); ok(info && info[0] === '路還沒通' && mapId() === 'zhenxi', '南門外沒說路還沒通');
      ok(OB[K(50, 79)] === O.EXIT && ODEF[O.EXIT].hint(K(50, 79), 50, 79).act === '路還沒通', '南門出口的提示不對');
    }
    if (typeof MAPS.xibei === 'undefined') { info = null; exitAsk(50, 0); ok(info && info[0] === '路還沒通', '北門外沒說路還沒通'); }
    info = null; ODEF[O.ZX_LOCKED].use(43, 64); ok(info && info[0] === '義莊', '義莊不是鎖著的');
    ODEF[O.ZX_BOUNTY].use(34, 19); ok(PANEL && boardQuests().some(q => q.id === 'b_zz_toad'), '懸賞榜不對'); closePanel();   // V2-JA：懸賞榜貼上固定懸賞

    // 9. 大地圖、小地圖、說明頁
    out.big = bigMapURL().length; ok(out.big > 1000, '大地圖畫不出來');
    ok(helpPages().some(pg => pg[0] === '鎮西城') && HELP_CAT['鎮西城'] === 4, '說明頁沒有鎮西城');

    // 10. 存讀檔：鎮西的進度留著、回得了官道
    UI.info = inf0; UI.choice = ch0;
    at(10); P.x = 60; P.y = 40; const paid = zxS().paid; save();
    loadState(localStorage.getItem(SAVE_KEY));
    ok(mapId() === 'zhenxi' && zxS().paid === paid && S.v === 3 && who('zx_star'), '讀檔後鎮西不對');
    delete S.zx; ok(zxS().inn === 'inn' && zxS().paid === -1, '舊檔沒有 S.zx 時沒補預設');
    exitGo(MAPS.zhenxi.exits.find(e => e.to === 'guandao')); outBack(S.t);
    ok(mapId() === 'guandao' && P.x === 48 && P.y <= 1, '回官道的位置不對 ' + [P.x, P.y]);
    return { out, fail };
  });
  console.log(JSON.stringify(r.out));
  console.log('ERRS', JSON.stringify(errs.slice(0, 5)));
  if (r.fail.length || errs.length) { console.log('FAIL\n' + r.fail.join('\n')); await b.close(); process.exit(1); }
  console.log('zhenxi ok');
  await b.close();
})();
