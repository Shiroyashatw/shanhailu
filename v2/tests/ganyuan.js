// V2-SB 甘淵與射日崖：青丘東口出去 8 小時進得去、出得來（山崩清掉了）；弓戶村與射日宗的人在、地點名、地與物件、特產圖示；
// 店買得到、宗門的貨分生人／掛名／自己人、客店借宿、炎祝部赤銅商不賣射日宗的人；射藝試煉三關（分數函式、過關獎、上靶）；
// 三樣差事（巡崖、找料、送弓到青丘）；造箭、破甲箭、弦蠟；浴日（破曉才有加成、一天一次）；鳴鏑；藏弓閣上鎖；落石；
// 白羽箭射出去會用掉、傷害有加；四種敵人都在、打得到、打十回合 P.hp 還是數字；說明頁、大地圖；存讀檔後還在甘淵且狀態還在；沒有頁面錯誤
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
    const opt = (e, act) => talkOpts(e).find(o => o.act === act);
    P.fat = 0; P.sat = 100; P.gold = 500; at(10);

    // 1. 青丘東口：山崩清掉、路鋪到圖邊、往甘淵 8 小時；南口還是原樣
    gotoMap('qingqiu', 100, 49); passTime(2, {});
    const qe = MAPS.qingqiu.exits.find(e => e.to === 'ganyuan');
    ok(qe && qe.hours === 8 && OB[K(qe.x, qe.y)] === O.EXIT && ![49, 50].some(y => OB[K(110, y)] === O.QK_SEALED) && findPath(null, 100, 49, qe.x - 1, qe.y, 60000), '青丘沒有往甘淵的出口或走不到 ' + JSON.stringify(qe));
    ok(MAPS.qingqiu.exits[0].to === 'zhenxi', '青丘的第一個出口不是鎮西城了');
    const t0 = S.t; P.sat = 100; exitGo(qe);
    out.arrive = [mapId(), P.x, P.y, (S.t - t0) / 60];
    ok(mapId() === 'ganyuan' && P.x === 1 && P.y === 40 && S.t - t0 >= 8 * 60, '沒走到甘淵 ' + out.arrive);

    // 2. 人、地點、地、物件、特產
    at(10); passTime(2, {});
    const npcs = S.ents.filter(e => e.k === 'npc' && /^gy2_/.test(e.def)).map(e => e.def);
    out.npcs = npcs.length; ok(npcs.length >= 12, '甘淵的人不夠 ' + npcs);
    out.region = [regionName(10, 40), regionName(30, 40), regionName(52, 30), regionName(64, 8), regionName(60, 53), regionName(62, 71), regionName(30, 15)];
    for (const [nm, x, y] of [['西口崖道', 10, 40], ['弓戶村', 30, 40], ['山門', 52, 30], ['箭場', 60, 53], ['浴日潭', 62, 71]]) ok(regionName(x, y).includes(nm), nm + ' 的地點名不對 ' + regionName(x, y));
    for (const g of ['GY2_ROCK', 'GY2_GRASS', 'GY2_CLOUD', 'GY2_CHASM', 'GY2_STEP', 'GY2_POOL', 'GY2_PAVE']) ok(GR.includes(G[g]), '地上沒有 ' + g);
    for (const o of ['GY2_PILLAR', 'GY2_TARGET', 'GY2_LANE', 'GY2_BIGBOW', 'GY2_BATH', 'GY2_FLETCH', 'GY2_GOOSE', 'GY2_BANNER', 'GY2_SUNDIAL', 'GY2_NEST']) ok(OB.includes(O[o]), '圖上沒有 ' + o);
    ok(!passable(95, 40) && !passable(68, 69), '雲海或浴日潭走得進去');
    ok(MAPS.ganyuan.region === 'nanshan' && MAPS.ganyuan.cold < 0 && MAPS.ganyuan.spec.length >= 5 && MAPS.ganyuan.spec.every(id => ITEMS[id]), '大區、寒意或特產沒記');
    for (const id of MAPS.ganyuan.spec.concat(['gy2_pierce', 'gy2_order', 'gy2_glue'])) { const c = itemIcon16(id); ok(c && c.width === 16, id + ' 沒有 16×16 圖示'); }
    for (const id of MAPS.ganyuan.spec) ok((specHome(id) === 'nanshan' || Object.keys(MAPS).filter(m => (MAPS[m].spec || []).includes(id)).length > 1) && farMult(id) > 0 && !isNaN(farMult(id)), id + ' 跨區價算不出來');
    // 每個人的位置都走得到
    for (const d of npcs.filter(d => d !== 'gy2_keeper')) { const e = ent(d);   // 守閣的老嫗在上鎖的藏弓閣裡
      ok(findPath(null, 30, 40, e.x, e.y, 80000) || mdist(e, { x: 30, y: 40 }) === 0, d + ' 站的地方走不到 ' + [e.x, e.y]); }

    // 3. 店：弓鋪、箭鋪；宗門的貨；客店借宿；赤銅商
    peace();
    const bm = ent('gy2_bowman'), wi = S.shops.gy2_bowshop.findIndex(s => s.id === 'gy2_wax');
    ok(wi >= 0 && buy(bm, wi, 1) === '' && countItem('gy2_wax') === 1, '弓弦蠟買不到');
    const fl = ent('gy2_fletcher'), ai = S.shops.gy2_arrows.findIndex(s => s.id === 'gy2_head');
    ok(ai >= 0 && buy(fl, ai, 2) === '' && countItem('gy2_head') === 2, '箭鏃買不到');
    // 生人：弓房只買得到弓弦蠟
    ok(GY2_RANK.gy2_sect('gy2_wax') === '' && GY2_RANK.gy2_sect('gy2_arrow') !== '', '生人在弓房買得到箭');
    const kp = ent('gy2_keeper'); ok(buy(kp, 0, 1) !== '' && countItem('gy2_bow') === 0, '生人買得到甘淵弓');
    const inn = ent('gy2_inn'); at(21); const d0 = day(); P.gold = 500; fzLodge(inn);
    out.lodge = [day() - d0, hour()]; ok(day() > d0 && hour() >= 5 && hour() <= 8 && P.gold === 500 - lodgeCost(GY2.lodge), '客店借宿不對 ' + out.lodge);
    at(10); passTime(2, {}); peace();
    const yz = ent('gy2_yz'); ok(canTrade(yz) === '', '赤銅商對生人不賣');

    // 4. 射藝試煉：分數函式、三關、上靶
    ok(gy2ShotPts(0, 20, 0, 0, 0) === 10 && gy2ShotPts(0, 23, 0, 0, 0) === 6 && gy2ShotPts(0, 30, 0, 0, 0) === 0, '近靶的分數不對');
    ok(gy2ShotPts(1, 20, 0, 1, 0) < 10 && gy2ShotPts(1, 20 - 7 * 72 / 104, 0, 1, 0) === 10, '中靶的風沒算進去');
    { const [, ty, T] = gy2ShotY(2, 20, 0.5, 0, 1); ok(gy2ShotPts(2, ty, 0.5, 0, 1) === 10 && Math.abs(ty - 20) > 0.01 && T > 0, '遠靶不會動或打不中'); }
    for (const st of [0, 1, 2]) for (let a = 3; a <= 37; a++) for (const w of [-1, 0, 1]) { const v = gy2ShotPts(st, a, 1.3, w, 2); if (isNaN(v)) { fail.push('分數算出 NaN'); break; } }
    ok(opt(ent('gy2_master'), 'gy2_join') && opt(ent('gy2_master'), 'gy2_join').dis, '沒過近靶就能上靶');
    ok(GY2_RANK.gy2_sect('gy2_arrow') !== '', '');
    const tr0 = repOf('tiangong');
    window.GY2_SHOT = [3, 3, 3]; gy2Trial(0); ok(PANEL && PANEL.gy2, '試煉面板沒開'); for (let i = 0; i < 3; i++) PANEL.on.go.call(PANEL);
    ok(!S.gy2.pass[0] && GY2_TR.done, '9 分也過了近靶');
    PANEL.on.again.call(PANEL); window.GY2_SHOT = [10, 6, 3]; for (let i = 0; i < 3; i++) PANEL.on.go.call(PANEL);
    ok(S.gy2.pass[0] && countItem('gy2_arrow') >= 5 && repOf('tiangong') > tr0, '近靶過了沒獎 ' + S.gy2.pass);
    PANEL.on.stage.call(PANEL, 1); window.GY2_SHOT = [6, 6, 0]; for (let i = 0; i < 3; i++) PANEL.on.go.call(PANEL);
    ok(S.gy2.pass[1] && countItem('gy2_whistle') >= 2, '中靶過了沒鳴鏑');
    PANEL.on.stage.call(PANEL, 2); window.GY2_SHOT = [10, 0, 0]; const g2 = P.gold; for (let i = 0; i < 3; i++) PANEL.on.go.call(PANEL);
    ok(S.gy2.pass[2] && countItem('gy2_sun') >= 1 && P.gold === g2 + 20, '遠靶過了沒獎');
    renderPanel(); ok(document.querySelector('.gy2-trial canvas.mgc'), '試煉面板沒有畫布');
    closePanel(); delete window.GY2_SHOT;
    // 真的玩一箭（小遊戲框架）：瞄準靶心放箭應該拿 10 分
    { window.MG_TEST = 1; gy2Trial(0); GY2_TR.w = 0; GY2_TR.aim0 = 20; PANEL.on.go.call(PANEL); const g = MGAME; ok(g && g.k === 'gy2_shot', '小遊戲沒開');
      if (g) { MGK.gy2_shot.key(g, 'Space', 0.2); MGK.gy2_shot.tick(g, 0.2 + 1); out.play = [g.pts, g.res]; ok(g.pts === 10 && g.res === '好', '瞄準靶心沒拿 10 分 ' + out.play); }
      mgameStop && mgameStop(); closePanel(); delete window.MG_TEST; }
    // 上靶
    const ms = ent('gy2_master'); ok(opt(ms, 'gy2_join') && !opt(ms, 'gy2_join').dis, '過了近靶不能上靶');
    const yzr0 = FAC.yanzhu ? repOf('yanzhu') : null;
    gy2Act(ms, 'gy2_join'); ok(gy2Member() && repOf('tiangong') >= GY2.rep.join, '上靶沒掛名 ' + repOf('tiangong'));
    if (FAC.yanzhu && yzr0 > 0) ok(repOf('yanzhu') < yzr0, '入射日宗炎祝部沒記仇');
    ok(canTrade(yz) !== '', '赤銅商還賣給射日宗的人');
    out.rep = repOf('tiangong');

    // 5. 宗門的貨：掛名買得到箭；自己人才買得到甘淵弓
    ok(buy(kp, 0, 1) !== '', '掛名就買得到甘淵弓');
    P.gold = 500; S.gy2.member = day(); facRep('tiangong', 40, 'test'); ok(gy2Inner(), '聲望 30 還不是自己人');
    ok(buy(kp, S.shops.gy2_vault.findIndex(s => s.id === 'gy2_bow'), 1) === '' && countItem('gy2_bow') === 1, '自己人買不到甘淵弓');

    // 6. 藏弓閣的門：生人鎖、自己人開
    const vk = K(...GY2_VAULT_DOOR); ok(lockFor(vk) !== 9, '自己人進不了藏弓閣');
    { const m0 = S.gy2.member; S.gy2.member = 0; ok(lockFor(vk) === 9, '生人進得了藏弓閣'); S.gy2.member = m0; }

    // 7. 差事：巡崖（射兩隻鵰）、找料、送弓到青丘
    const ds = ent('gy2_disc'); at(8); gy2Act(ds, 'gy2_pat');
    const eg = S.ents.filter(e => e.gy2job && !e.dead); ok(eg.length === 2, '巡崖沒放鵰 ' + eg.length);
    for (const e of eg) killEnt(e, P);
    const pg = P.gold, pr = repOf('tiangong'); gy2Act(ds, 'gy2_pat'); ok(S.gy2.pat.got && P.gold === pg + 10 && repOf('tiangong') > pr, '巡崖回報沒賞 ' + JSON.stringify(S.gy2.pat));
    const bw = ent('gy2_bowyer'), [mid, mn] = gy2MatToday(); addItem(mid, mn); const mg = P.gold; gy2Act(bw, 'gy2_mat');
    ok(S.gy2.mat === day() && P.gold === mg + 12 && countItem(mid) === 0, '找料交不了 ' + mid);
    gy2Act(bw, 'gy2_ord'); ok(countItem('gy2_order') === 1, '沒領到要送的弓');
    gy2Act(bw, 'gy2_lp'); ok(S.gy2.pierce, '沒學到破甲箭');

    // 8. 造箭：學、做白羽箭、做破甲箭、上弦蠟
    const fg = P.gold; gy2Act(fl, 'gy2_lf'); ok(S.gy2.fletch && P.gold === fg - GY2.fletch, '學造箭不對');
    P.inv = P.inv.filter(i => i.id !== 'gy2_arrow' && i.id !== 'gy2_pierce');
    addItem('gy2_bamboo', 2); addItem('gy2_goose', 4); addItem('gy2_head', 3); addItem('gy2_glue', 1);
    gy2Make('gy2_arrow'); ok(countItem('gy2_arrow') === 4, '做不出白羽箭 ' + countItem('gy2_arrow'));
    gy2Make('gy2_pierce'); ok(countItem('gy2_pierce') === 3 && countItem('gy2_glue') === 0, '做不出破甲箭');
    { let opts = null; const c0 = UI.choice; UI.choice = (t, x, o) => { opts = o; }; ODEF[O.GY2_FLETCH].use(); UI.choice = c0; ok(opts && opts.length >= 3, '箭台沒選單'); }
    P.attr.shen = Math.max(P.attr.shen, 12); equip('gy2_bow'); ok(isBow(), '甘淵弓拿不起來');
    const h0 = hitChance(); gy2Wax(); ok(P.gy2Wax > S.t && hitChance() > h0, '上弦蠟沒加命中');

    // 9. 浴日：白天泡沒加成；破曉泡有，一天一次
    at(12); P.gy2Sun = 0; S.gy2.bath = -1; gy2Bath(); ok(!(P.gy2Sun > S.t), '大中午泡也有浴日');
    at(5); P.fat = 60; const hb = hitChance(); gy2Bath(); ok(P.gy2Sun > S.t && P.fat < 40 && S.gy2.bath === day() && hitChance() > hb, '破曉泡沒加成');
    const f2 = P.fat; gy2Bath(); ok(P.fat === f2, '一天泡了兩次');
    ok(gy2DawnK() >= 0 && !isNaN(gy2DawnK()), '破曉的金光算不出來');

    // 10. 鳴鏑：附近的野獸掉頭
    at(10); peace(); const q = spawnFoe('gy2_quru', P.x + 2, P.y); q.aw = 1; q.hx = q.x + 6; q.hy = q.y; addItem('gy2_whistle', 1);
    useItem(P.inv.findIndex(i => i.id === 'gy2_whistle')); ok(!q.aw, '鳴鏑沒把瞿如嚇走'); q.dead = 1;

    // 11. 落石：西口崖道才有
    P.x = 10; P.y = 40; S.gy2.rock = -9999; window.GY2_FORCE = 0; const hr = P.hp = maxHp(); let hit = 0;
    for (let i = 0; i < 20; i++) { S.gy2.rock = -9999; gy2Rock(); if (P.hp < hr) { hit = 1; break; } }
    ok(S.gy2.rock > 0, '西口崖道沒有落石'); P.x = 30; P.y = 40; S.gy2.rock = -9999; gy2Rock(); ok(S.gy2.rock === -9999, '村裡也落石'); delete window.GY2_FORCE; out.rockHit = hit;

    // 12. 白羽箭：射一箭用掉一支、傷害有加
    peace(); P.hp = maxHp(); const tg = spawnFoe('gy2_bandit', P.x + 3, P.y); placeNear(tg, P.x + 3, P.y); tg.hp = 999;
    const na = countItem('gy2_arrow') + countItem('gy2_pierce'); playerShoot(tg); ok(countItem('gy2_arrow') + countItem('gy2_pierce') === na - 1, '射箭沒用掉箭'); tg.dead = 1;

    // 13. 四種敵人：都在、打得到；打十回合 hp 還是數字
    at(23); S.ents = S.ents.filter(e => !(e.k === 'mon' && e.dead)); lairFill(false);
    out.mons = {}; for (const m of ['gy2_quru', 'gy2_jiao', 'gy2_diao', 'gy2_bandit']) out.mons[m] = S.ents.filter(e => e.mon === m && !e.dead).length;
    ok(Object.values(out.mons).every(n => n >= 1), '敵人不齊 ' + JSON.stringify(out.mons));
    P.inv = P.inv.filter(i => !/^gy2_(arrow|pierce)$/.test(i.id));
    for (const m of ['gy2_quru', 'gy2_jiao', 'gy2_diao', 'gy2_bandit']) {
      const e = S.ents.find(q => q.mon === m && !q.dead); if (!e) { fail.push(m + ' 不在'); continue; }
      ok(FOE_SPR[m] && charSprite(FOE_SPR[m]).width === 16, m + ' 沒有圖');
      if (!placeNear(P, e.x, e.y)) { P.x = e.x; P.y = e.y; placeNear(P, e.x, e.y); }
      const h0 = e.hp; for (let i = 0; i < 10 && !e.dead; i++) { P.hp = maxHp(); playerAttack(e); endTurn(); }
      if (S.over) { S.over = null; closePanel(); P.hp = maxHp(); }   // 第 50 批把外圈調難，被圍時一拍就可能倒；這裡只看怪打不打得到，倒了不能留到後面（走不出這張圖）
      ok(e.hp < h0 || e.dead, m + ' 打不到'); ok(typeof P.hp === 'number' && !isNaN(P.hp), m + ' 打完 P.hp 不是數字');
    }
    peace(); P.hp = maxHp();

    // 14. 送弓：回青丘交給果農
    at(10); gotoMap('qingqiu', 92, 50); passTime(2, {}); peace();
    const fm = ent('qq2_farmer'); ok(fm && opt(fm, 'gy2_give'), '果農身上沒有交弓的選項');
    if (fm) { const og = P.gold; gy2Act(fm, 'gy2_give'); ok(countItem('gy2_order') === 0 && S.gy2.ord.done && P.gold === og + 15, '交弓不對'); }
    gotoMap('ganyuan', 30, 40); passTime(2, {});

    // 15. 說明頁、大地圖、圖鑑
    const hp = helpPages(); ok(hp.some(x => x && x[0] === '甘淵') && HELP_CAT['甘淵'] && HELP_LEAD['甘淵'], '說明頁沒有甘淵');
    let big = ''; try { big = bigMapURL(); } catch (e) { fail.push('大地圖丟錯 ' + e.message); } ok(big.length > 1000, '大地圖畫不出來');
    ok(SHL_LORE.CODEX.c_gy2_quru.cat === '異獸' && SHL_LORE.CODEX.c_gy2_sheri, '圖鑑沒有');
    ok(FAC.tiangong && FAC_PERK.tiangong.some(p => p[0] === 10) && FAC_PERK.tiangong.some(p => p[0] === 30), '天工盟的聲望卡沒有 10、30');

    // 16. 存檔：人在箭場
    at(10); P.x = 58; P.y = 53; save();
    out.state = JSON.stringify(S.gy2);
    return { fail, out };
  });
  await p.reload(); await p.waitForTimeout(500);
  const r2 = await p.evaluate(() => { closePanel(); const okk = loadState(localStorage.getItem(SAVE_KEY)); return { okk, map: mapId(), at: [P.x, P.y], region: regionName(P.x, P.y), npcs: S.ents.filter(e => e.k === 'npc').length, pass: S.gy2 && S.gy2.pass, member: S.gy2 && S.gy2.member, rep: repOf('tiangong') }; });
  if (!(r2.okk && r2.map === 'ganyuan' && r2.at[0] === 58 && /箭場/.test(r2.region) && r2.npcs >= 12 && r2.pass && r2.pass[2] && r2.member && r2.rep >= 30)) r.fail.push('讀檔後不在甘淵或狀態丟了 ' + JSON.stringify(r2));
  // 走回青丘
  const r3 = await p.evaluate(() => { const e = MAPS.ganyuan.exits[0]; exitGo(e); return [mapId(), P.x, P.y]; });
  if (!(r3[0] === 'qingqiu' && r3[1] >= 108)) r.fail.push('回不了青丘 ' + r3);
  console.log(JSON.stringify(r.out));
  console.log('ERRS', JSON.stringify(errs.slice(0, 8)));
  const fail = r.fail.concat(errs);
  console.log(fail.length ? 'FAIL ' + JSON.stringify(fail, null, 1) : 'ganyuan ok');
  await b.close();
  process.exit(fail.length ? 1 : 0);
})();
