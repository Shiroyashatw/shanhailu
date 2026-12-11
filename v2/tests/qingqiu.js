// V2-RB 青丘：鎮西城南口關出關 12 小時進得去、出得來；鎮上與堂庭村的人在；店買得到（桂酒、水玉、當鋪收東西）、客店借宿；
// 狐市：夜裡三個攤主、白天沒有；買到幻貨天亮變紅葉；帶灌灌羽看得穿（名字多「障眼法」）、點破兩種結果；白天說破掌櫃不認；
// 狐火：跟著走的四種結果、帶灌灌羽不會被帶偏、上供後不會被帶偏；守果園三個選項；玉匠磨水玉；赤鱬治化膿；
// 四種敵人都在、打得到；說明頁；存讀檔後還在青丘且狀態還在；沒有頁面錯誤
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForTimeout(500);
  const r = await p.evaluate(() => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const at = (hr) => { S.t = Math.floor(S.t / 1440) * 1440 + hr * 60; SHL_TIME._force({ wx: 'clear' }); };
    const peace = () => { for (const e of S.ents) if (e.k === 'mon') e.dead = 1; };
    const ent = (id) => S.ents.find(e => e.def === id && !e.dead);
    P.fat = 0; P.sat = 100; P.gold = 500; at(10);

    // 1. 鎮西城南緣的南口關：出口在、走得到、往青丘 12 小時
    gotoMap('zhenxi', 100, 60); passTime(2, {});
    const ze = MAPS.zhenxi.exits.find(e => e.to === 'qingqiu');
    ok(ze && ze.hours === 12 && OB[K(ze.x, ze.y)] === O.EXIT && findPath(null, 110, 40, ze.x, ze.y - 1, 60000), '鎮西城沒有往青丘的出口或走不到 ' + JSON.stringify(ze));
    ok(MAPS.zhenxi.exits.some(e => e.to === 'zhangze' && e.x === 50), '瘴澤的出口不見了');
    ok(OB.includes(O.QK_PASSGATE) && OB.includes(O.QK_REFUGEE) && ent('qq2_zxg1') && ent('qq2_zxg2'), '南口關的關門、流民或守兵不在');
    const t0 = S.t; P.sat = 100; exitGo(ze);
    out.arrive = [mapId(), P.x, P.y, (S.t - t0) / 60];
    ok(mapId() === 'qingqiu' && P.x === 56 && P.y === 1 && S.t - t0 >= 12 * 60, '沒走到青丘 ' + out.arrive);

    // 2. 人、地點、地、特產
    at(10); passTime(2, {});
    const npcs = S.ents.filter(e => e.k === 'npc' && /^qq2_/.test(e.def) && !e.qqFox).map(e => e.def);
    out.npcs = npcs.length; ok(npcs.length >= 11, '青丘的人不夠 ' + npcs);
    out.region = [regionName(56, 30), regionName(18, 31), regionName(93, 49), regionName(30, qq2Cy(30)), regionName(56, 9), regionName(45, 23)];
    ok(out.region.join() === '青丘・青丘鎮,青丘・九尾石,青丘・堂庭村,青丘・英水,青丘・北口紅葉道,青丘客店', '地點名不對 ' + out.region);
    ok(GR.includes(G.QK_LEAF) && GR.includes(G.QK_SLATE) && GR.includes(G.QK_MOSS) && OB.includes(O.QK_STONE9) && OB.includes(O.QK_MAPLE), '地或物件不齊');
    ok([55, 56].every(x => [-1, 0, 1].every(d => GR[K(x, qq2Cy(x) + d)] === G.BRIDGE)), '苔徑過英水那段不是橋（V2-7J：路蓋掉了河，橋沒補上）');
    ok(MAPS.qingqiu.region === 'nanshan' && MAPS.qingqiu.cold < 0 && MAPS.qingqiu.spec.length >= 6 && MAPS.qingqiu.spec.every(id => ITEMS[id]), '大區、寒意或特產沒記');
    for (const id of MAPS.qingqiu.spec) { const c = itemIcon16(id); ok(c && c.width === 16, id + ' 沒有 16×16 圖示'); }
    ok(!OB.includes(O.QK_STALL) && !S.ents.some(e => e.qqFox), '白天空場上有攤子');

    // 3. 店：桂酒坊、玉作坊、當鋪收雜物；客店借宿
    peace();
    const w = ent('qq2_winer'), wi = S.shops.qq2_wine.findIndex(s => s.id === 'qq2_wine');
    ok(wi >= 0 && buy(w, wi, 1) === '' && countItem('qq2_wine') === 1, '桂酒買不到');
    const pw = ent('qq2_pawner'); ok(sellPrice(pw, { id: 'bread', n: 1 }) > 0 && sellPrice(pw, { id: 'qq2_leaf', n: 1 }) > 0, '當鋪不收東西');
    const jd = ent('qq2_jader'); ok(sellPrice(jd, { id: 'qq2_jade_raw', n: 1 }) > 0, '玉作坊不收生水玉');
    addItem('qq2_jade_raw', 1); const g0 = P.gold; qq2Polish(jd);
    ok(countItem('qq2_jade') === 1 && countItem('qq2_jade_raw') === 0 && P.gold === g0 - QQ2.polish, '磨不了水玉');
    const inn = ent('qq2_inn'); at(21); const d0 = day(); P.gold = 500; fzLodge(inn);
    out.lodge = [day() - d0, hour()]; ok(day() > d0 && hour() >= 5 && hour() <= 8 && P.gold === 500 - lodgeCost(QQ2.lodge), '客店借宿不對 ' + out.lodge);

    // 4. 狐市：夜裡才有；幻貨天亮變紅葉
    at(21); passTime(2, {}); peace();
    out.foxes = S.ents.filter(e => e.qqFox && !e.dead).length;
    ok(out.foxes === 3 && OB.filter(o => o === O.QK_STALL).length === 3, '夜裡沒有三個狐市攤 ' + out.foxes);
    const f1 = ent('qq2_fox1'); P.inv = P.inv.filter(i => i.id !== QQ2.see); P.prof.jian = { lv: 0, xp: 0 };
    S.shops.qq2_fox1 = [{ id: 'qq2_f_jade', n: 1 }, { id: 'relic_hi', n: 1 }];
    ok(!qq2See() && ITEMS.qq2_f_jade.n === ITEMS.jade.n, '沒帶羽毛就看得出幻貨');
    ok(canTrade(f1) === '' && buy(f1, 0, 1) === '' && countItem('qq2_f_jade') === 1, '狐市買不到東西 ' + canTrade(f1));
    at(4); passTime(2, {}); ok(countItem('qq2_f_jade') === 1, '天還沒亮幻貨就變了');
    const lf = countItem('qq2_leaf'); at(5); passTime(2, {}); passTime(2, {});
    ok(countItem('qq2_f_jade') === 0 && countItem('qq2_leaf') === lf + 1, '天亮幻貨沒變紅葉');
    ok(!S.ents.some(e => e.qqFox) && !OB.includes(O.QK_STALL), '天亮攤子沒收');

    // 5. 看穿與點破：帶灌灌羽，名字多「障眼法」；點破一半惱、一半服
    at(22); S.qq2.nst = {}; S.qq2.gone = {}; passTime(2, {}); peace();
    addItem(QQ2.see, 1); ok(qq2See() && /障眼法/.test(ITEMS.qq2_f_jade.n), '帶著灌灌羽看不出幻貨');
    let f2 = ent('qq2_fox2'); S.shops.qq2_fox2 = [{ id: 'qq2_f_relic_hi', n: 1 }, { id: 'jade', n: 1 }];
    ok(talkOpts(f2, 0).some(o => o.act === 'qq2_expose'), '看得穿卻沒有點破的按鈕');
    window.QQ2_FORCE = 0.9; const rh = countItem('relic_hi'); qq2Expose(f2);
    ok(countItem('relic_hi') === rh + 1 && !S.shops.qq2_fox2.some(s => ITEMS[s.id].qqFake), '點破後服氣沒換真貨、沒送東西');
    let f3 = ent('qq2_fox3'); S.shops.qq2_fox3 = [{ id: 'qq2_f_jade', n: 1 }];
    window.QQ2_FORCE = 0.1; qq2Expose(f3); passTime(2, {});
    ok(!ent('qq2_fox3') && OB.filter(o => o === O.QK_STALL).length === 2, '點破後惱了沒收攤');
    // 夜裡見過攤主，白天說破掌櫃不認
    interactPanel(ent('qq2_fox1')); headClose(); ok(S.qq2.met.qq2_fox1, '沒記下見過攤主');
    at(10); passTime(2, {}); passTime(2, {});
    ok(talkOpts(ent('qq2_winer'), 0).some(o => o.act === 'qq2_accuse'), '白天沒有說破昨夜的按鈕');
    // 狐面：攤主算便宜
    ok(PRICE_MULTS.some(f => f({ qqFox: 1 }) === 1), '狐面倍率');

    // 6. 狐火：沒帶羽毛時四種結果，帶羽毛只有好的；上供
    P.inv = P.inv.filter(i => i.id !== QQ2.see); at(23); passTime(2, {}); peace();
    const res = {}, wx = QQ2_WISPS[0];
    for (const v of [0.1, 0.4, 0.6, 0.9]) { at(23); S.qq2.wisp = {}; S.qq2.bless = -1; window.QQ2_FORCE = v; P.x = wx[0] + 1; P.y = wx[1]; qq2WispGo(wx[0], wx[1]); res[v] = S.qq2.last; peace(); }
    out.wisp = res; ok(res[0.1] === 'jade' && res[0.4] === 'path' && res[0.6] === 'circle' && res[0.9] === 'ape', '狐火的結果不對 ' + JSON.stringify(res));
    addItem(QQ2.see, 1); at(23); S.qq2.wisp = {}; window.QQ2_FORCE = 0.9; qq2WispGo(wx[0], wx[1]); ok(S.qq2.last === 'jade' || S.qq2.last === 'path', '帶著灌灌羽還被帶偏');
    P.inv = P.inv.filter(i => i.id !== QQ2.see); at(15); addItem('qq2_fruit', 1); P.x = 17; P.y = 33; ODEF[O.QK_STONE9].use(); closePanel();
    at(23); S.qq2.wisp = {}; qq2WispGo(wx[0], wx[1]); ok(S.qq2.last === 'jade' || S.qq2.last === 'path', '上過供還被帶偏 ' + S.qq2.last);
    ok(countItem('qq2_mask') >= 1, '小徑沒拿到狐面'); peace(); delete window.QQ2_FORCE;

    // 7. 守果園：三個選項
    for (const [i, k] of [[0, 'drive'], [1, 'let'], [2, 'share']]) {
      at(19); S.qq2.watch = -1; peace(); const g1 = P.gold; let opts = null; const c0 = UI.choice; UI.choice = (t, x, o) => { opts = o; }; qq2Watch(ent('qq2_farmer')); UI.choice = c0;
      ok(opts && opts.length === 3, '守夜沒有三個選項'); if (!opts) break; opts[i][1](); ok(S.qq2.last === k && P.gold > g1, '守夜「' + opts[i][0] + '」沒報酬');
      if (k === 'drive') ok(S.ents.filter(e => e.mon === 'qq2_ape' && !e.dead && e.aw).length >= 2, '趕白猿沒打起來');
    }
    peace();

    // 8. 赤鱬治化膿
    sickFix(); P.sick.cur.nong = { sev: 'light', day: day(), how: 't' }; addItem('qq2_ru', 1); useItem(P.inv.findIndex(i => i.id === 'qq2_ru'));
    ok(!sickHas('nong'), '吃赤鱬沒治好化膿');

    // 9. 四種敵人：都在、打得到
    at(23); S.ents = S.ents.filter(e => !(e.k === 'mon' && e.dead)); lairFill(false);
    out.mons = {}; for (const m of ['qq2_fox', 'qq2_ape', 'qq2_guan', 'qq2_ru']) out.mons[m] = S.ents.filter(e => e.mon === m && !e.dead).length;
    ok(Object.values(out.mons).every(n => n >= 1), '敵人不齊 ' + JSON.stringify(out.mons));
    { const fx = S.ents.find(q => q.mon === 'qq2_fox' && !q.dead); if (fx) { P.inv = P.inv.filter(i => i.id !== QQ2.see); P.x = fx.x; P.y = fx.y + 1; addItem('bread', 1); S.qq2.charm = 0; window.QQ2_FORCE = 0.1;
      const n0 = P.inv.reduce((a, i) => a + i.n, 0), g0 = S.gitems.length; qingqiuTick({}); delete window.QQ2_FORCE;
      ok(P.inv.reduce((a, i) => a + i.n, 0) === n0 - 1 && S.gitems.length === g0 + 1, '九尾狐貼身沒迷掉東西'); } }
    for (const m of ['qq2_fox', 'qq2_ape', 'qq2_guan', 'qq2_ru']) {
      const e = S.ents.find(q => q.mon === m && !q.dead); if (!e) { fail.push(m + ' 不在'); continue; } P.x = e.x - 1; P.y = e.y; if (!passable(P.x, P.y)) { P.x = e.x; P.y = e.y - 1; }
      const h0 = e.hp; for (let i = 0; i < 30 && e.hp === h0 && !e.dead; i++) { P.hp = maxHp(); playerAttack(e); endTurn(); }
      ok(e.hp < h0 || e.dead, m + ' 打不到'); ok(FOE_SPR[m] && charSprite(FOE_SPR[m]).width === 16, m + ' 沒有圖');
    }
    peace(); P.hp = maxHp();

    // 10. 說明頁、大地圖
    const hp = helpPages(); ok(hp.some(x => x && x[0] === '青丘') && HELP_CAT['青丘'], '說明頁沒有青丘');
    let big = ''; try { big = bigMapURL(); } catch (e) { fail.push('大地圖丟錯 ' + e.message); } ok(big.length > 1000, '大地圖畫不出來');

    // 11. 存檔：人在堂庭村
    at(10); P.x = 90; P.y = 50; S.qq2.watch = 777; save();
    return { fail, out };
  });
  await p.reload(); await p.waitForTimeout(500);
  const r2 = await p.evaluate(() => { closePanel(); const okk = loadState(localStorage.getItem(SAVE_KEY)); return { okk, map: mapId(), at: [P.x, P.y], region: regionName(P.x, P.y), npcs: S.ents.filter(e => e.k === 'npc').length, watch: S.qq2 && S.qq2.watch }; });
  if (!(r2.okk && r2.map === 'qingqiu' && r2.at[0] === 90 && r2.region === '青丘・堂庭村' && r2.npcs >= 11 && r2.watch === 777)) r.fail.push('讀檔後不在青丘 ' + JSON.stringify(r2));
  // 走回鎮西城
  const r3 = await p.evaluate(() => { const e = MAPS.qingqiu.exits[0]; exitGo(e); return [mapId(), P.x, P.y]; });
  if (!(r3[0] === 'zhenxi' && r3[1] === 100 && r3[2] === 78)) r.fail.push('回不了鎮西城 ' + r3);
  console.log(JSON.stringify(r.out));
  console.log('ERRS', JSON.stringify(errs.slice(0, 8)));
  const fail = r.fail.concat(errs);
  console.log(fail.length ? 'FAIL ' + JSON.stringify(fail, null, 1) : 'qingqiu ok');
  await b.close();
  process.exit(fail.length ? 1 : 0);
})();
