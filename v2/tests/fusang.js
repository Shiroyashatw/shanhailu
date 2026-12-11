// V2-SC 東山・扶桑坡與萬神堂：廢廟群東緣山道口清通、兩邊出口（8 小時）、進圖（人、地點、店）、萬神教聲望卡與受一碗、身分管的門與專賣、
// 施粥（一鍋粥怎麼分）、救苦（坡下背人回來）、立神格（問三句 → 寫牌位 → 立；小庇佑；石頭公祀社記得）、游方客暗線（告了隔天不見、多一句傳聞）、
// 晨禮（五點全坡走到神木下、回精神）、布條（存檔後還在）、樹洞、捐、採桑葉、傳授〈扶傷〉、犰狳裝死、饑民給糧就散、獙獙的旱、四種敵人打得死、
// 特產、說明頁、大地圖、存讀檔後還在這張圖且狀態還在、沒有頁面錯誤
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
    const at = (hour) => { S.t = Math.floor(S.t / 1440) * 1440 + hour * 60; SHL_TIME._force({ wx: 'clear' }); };
    const nextDay = (hour) => { S.t = (Math.floor(S.t / 1440) + 1) * 1440 + hour * 60; SHL_TIME._force({ wx: 'clear' }); };
    const peace = () => { for (const e of S.ents) if (e.k === 'mon') e.dead = 1; };
    const npc = (id) => S.ents.find(e => e.def === id && !e.dead);
    const opt = (e, act) => talkOpts(e, 0).find(o => o.act === act);
    P.fat = 0; P.sat = 100; P.gold = 500; at(10);

    // 1. 廢廟群東緣：竹柵拆了，出口通扶桑坡；守卡的話換了
    gotoMap('miaoqun', 105, DS_ROAD_Y); at(10); peace();
    const ex = MAPS.miaoqun.exits.find(e => e.to === 'fusang');
    ok(ex && ex.hours === 8 && OB[K(ex.x, ex.y)] === O.EXIT && OB[K(MW - 1, DS_ROAD_Y + 1)] !== O.DS_BLOCK, '廢廟群東緣沒有往扶桑坡的出口或竹柵還在');
    ok(findPath(null, 105, DS_ROAD_Y, ex.x - 1, ex.y, 60000), '廢廟群的山道走不到東緣出口');
    ok(/扶桑坡/.test(DEF.ds_gatekeep.lines.join()) && MAPS.miaoqun.marks.some(m => m[0] === '往扶桑坡'), '守卡的話或大地圖標記沒換');
    ok(/扶桑坡/.test(dsAct(npc('ds_gatekeep') || S.ents.find(e => e.k === 'npc'), 'ds_east')), '問東邊的回答沒換');
    const t0 = S.t; exitAsk(ex.x, ex.y); const h = HEAD; ok(h && h.opts && /動身/.test(h.opts[0].label), '出口沒有動身的選項'); h.opts[0].fn(); headClose();
    ok(mapId() === 'fusang' && S.t - t0 >= 8 * 60 && P.x <= 2, '沒走到扶桑坡 ' + mapId() + ' ' + [P.x, P.y]);
    out.arrive = [P.x, P.y, regionName(P.x, P.y)];
    ok(MAPS.fusang.exits.some(e => e.to === 'miaoqun' && e.hours === 8 && OB[K(e.x, e.y)] === O.EXIT), '扶桑坡西緣沒有回廢廟群的出口');
    // 東緣往鎮東城：TC 開了路（map_zhendong.js 把拒馬挪到路邊、加出口）
    ok(OB[K(109, 42)] !== O.FSG_BARRIER && OB[K(109, 40)] === O.FSG_BARRIER && MAPS.fusang.exits.some(e => e.to === 'zhendong' && e.x > 100), '東緣往鎮東城沒開或拒馬沒挪');

    // 2. 人、地點
    at(10); outBack(S.t); peace();
    const npcs = S.ents.filter(e => e.k === 'npc' && /^fsg_/.test(e.def)); out.npcs = npcs.length;
    ok(npcs.length >= 14, '人數不對 ' + npcs.length);
    out.region = [regionName(72, 30), regionName(58, 30), regionName(84, 34), regionName(69, 21), regionName(96, 24), regionName(50, 48), regionName(32, 52), regionName(19, 66), regionName(80, 65), regionName(8, 40)];
    ok(out.region.join() === '萬神堂・萬神殿,萬神堂・抄經房,萬神堂・醫棚,萬神堂・長老的靜室,東山・扶桑坡・扶桑神木,東山・扶桑坡・施粥棚,東山・扶桑坡・難民棚,東山・扶桑坡・救苦隊營,東山・扶桑坡・盧其村,東山・扶桑坡・西口坡道', '地點名不對 ' + out.region);
    ok(MAPS.fusang.region === 'dongshan' && MAPS.fusang.spec.length >= 5, '沒有大區或特產清單');
    for (const id of ['fsg_tea', 'fsg_paper', 'fsg_silk', 'fsg_fu', 'fsg_zhou', 'fsg_bell', 'fsg_twig', 'fsg_leaf']) ok(ITEMS[id] && ICON_FIX[id] && itemIcon16(id), id + ' 沒有圖示');
    ok(OB.includes(O.FSG_TRUNK) && OB.includes(O.FSG_HOLLOW) && OB.includes(O.FSG_NAMELESS) && OB.includes(O.FSG_TABLETS) && OB.includes(O.FSG_BELLT), '神木、樹洞、無名神位、牌位架、鐘樓少了');

    // 3. 勢力卡；生人：專賣不賣、門進不去
    ok(FAC.wanshen && FAC_IDS.includes('wanshen') && FAC_PERK.wanshen.length >= 3, '萬神教沒有聲望卡');
    const guest = npc('fsg_guest'), fi = S.shops.fsg_hall.findIndex(s => s.id === 'fsg_fu');
    ok(fsgTier() === 0 && /受過一碗/.test(buy(guest, fi, 1)) && !countItem('fsg_fu'), '生人買得到平安符');
    P.x = 58; P.y = 30; fsgTick({}); ok(!fsgIn(FSG_SCRIBE, P.x, P.y), '生人進得了抄經房');
    ok(opt(npc('fsg_elder'), 'fsg_join').dis, '沒做差事就能受一碗');
    // 願鈴、葉茶誰都買得到；產地價
    const bi = S.shops.fsg_hall.findIndex(s => s.id === 'fsg_bell'), bp = buyPrice(guest, 'fsg_bell'), g0 = P.gold;
    ok(bi >= 0 && buy(guest, bi, 1) === '' && countItem('fsg_bell') === 1 && P.gold === g0 - bp, '買不到願鈴');
    ok(farMult('fsg_silk') === FAR.HOME, '生絲在產地收價倍率不對');
    // 領一碗粥
    P.sat = 20; ok(fsgAct(npc('fsg_porridge'), 'fsg_bowl') && P.sat === 45 && opt(npc('fsg_porridge'), 'fsg_bowl').dis, '領粥不對');

    // 4. 施粥：分得好 → 漲聲望、拿藥粥；隔天再來
    at(10); P.x = 49; P.y = 46; const rep0 = repOf('wanshen');
    fsgDoleStart(); const D = fsgSt().dole; ok(D && D.q.length === 8 && D.pot === FSGC.pot && HEAD, '施粥沒開始');
    const best = { need: 'thick', man: 'half', cut: 'back', twice: 'no' };
    for (let i = 0; i < 20 && !D.done; i++) { const k = FSG_DOLE_T[D.q[D.i]][1]; fsgDoleAct(best[k]); }
    headClose(); out.dole = [D.score, D.left, D.pot];
    ok(D.done && repOf('wanshen') > rep0 && countItem('fsg_zhou') === 1, '施粥分得好沒有好處 ' + JSON.stringify(out.dole));
    ok(fsgDoleWhy() === '今天幫過了', '施粥一天能幫兩次');
    // 分得差：隔天全給稠的
    nextDay(10); fsgDoleStart(); const D2 = fsgSt().dole; const rep1 = repOf('wanshen');
    for (let i = 0; i < 20 && !D2.done; i++) { if (D2.pot >= 1.5) fsgDoleAct('thick'); else if (D2.pot >= 1) fsgDoleAct('full'); else fsgDoleAct('half'); }
    headClose(); out.dole2 = [D2.score, D2.left]; ok(D2.done && D2.left > 0 && repOf('wanshen') === rep1, '亂分粥也漲聲望 ' + JSON.stringify(out.dole2));

    // 5. 受一碗：抄經房、醫棚進得去；平安符、桑皮紙買得到；藥粥還不行
    const elder = npc('fsg_elder'); ok(!opt(elder, 'fsg_join').dis && /一家人/.test(fsgAct(elder, 'fsg_join')) && fsgTier() === 1, '受不了一碗');
    ok(buy(guest, fi, 1) === '' && countItem('fsg_fu') === 1, '受過一碗買不到平安符');
    const scribe = npc('fsg_scribe'), pi = S.shops.fsg_scribe.findIndex(s => s.id === 'fsg_paper');
    ok(buy(scribe, pi, 2) === '' && countItem('fsg_paper') === 2, '買不到桑皮紙');
    const doc = npc('fsg_doc'), zi = S.shops.fsg_med.findIndex(s => s.id === 'fsg_zhou'), z0 = countItem('fsg_zhou');
    ok(/自己人/.test(buy(doc, zi, 1)) && countItem('fsg_zhou') === z0, '受過一碗就買得到藥粥');
    P.x = 58; P.y = 30; fsgTick({}); ok(P.x === 58 && P.y === 30, '受過一碗還被攔出抄經房');
    P.x = 69; P.y = 21; fsgTick({}); ok(!fsgIn(FSG_QUIET, P.x, P.y), '受過一碗就進得了靜室');
    // 平安符戴得上（護身符位）
    ok(SHL_DATA.BASES.fsg_fu && SHL_DATA.BASES.fsg_fu.slot === 'amulet', '平安符不是護身符');

    // 6. 救苦：出一趟，坡下有人，背回來交給韓直
    const team = npc('fsg_team'); at(9);
    ok(/背回來/.test(fsgAct(team, 'fsg_res')) && fsgSt().res.st === 'go', '出不了救苦');
    const hurt = S.ents.find(e => e.def === 'fsg_hurt'); ok(hurt && mdist(hurt, { x: fsgSt().res.at[0], y: fsgSt().res.at[1] }) <= 3, '坡下沒有傷者');
    ok(findPath(null, FSG_ENTRY[0], FSG_ENTRY[1], hurt.x, hurt.y, 60000) || findPath(null, FSG_ENTRY[0], FSG_ENTRY[1], hurt.x + 1, hurt.y, 60000), '傷者那裡走不到');
    peace(); P.x = hurt.x + 1; P.y = hurt.y; ok(opt(hurt, 'fsg_carry'), '傷者沒有「背回去」');
    fsgAct(hurt, 'fsg_carry'); ok(fsgSt().res.st === 'carry' && !S.ents.includes(hurt), '背不起傷者');
    const gr = P.gold, rr = repOf('wanshen'), zz = countItem('fsg_zhou');
    ok(opt(team, 'fsg_give'), '韓直沒有「把人交給他」'); fsgAct(team, 'fsg_give');
    ok(fsgSt().res.st === 'done' && P.gold === gr + FSGC.resPay && repOf('wanshen') === rr + 3 && countItem('fsg_zhou') === zz + 2, '交人沒拿到東西');
    ok(fsgResWhy() === '今天出過了', '救苦一天能出兩趟');

    // 7. 立神格：問三句 → 寫 → 立；小庇佑；石頭公祀社記得
    const old = npc('fsg_old'), boy = npc('fsg_boy');
    ok(opt(old, 'fsg_ask') && !opt(scribe, 'fsg_write'), '難民沒有「問家鄉的神」或沒問就能寫');
    for (let i = 0; i < 3; i++) fsgAct(old, 'fsg_ask');
    ok(fsgGod('bei').n === 3 && opt(old, 'fsg_ask').dis, '問了三句還沒問全');
    const w = opt(scribe, 'fsg_write'); ok(w && w.gid === 'bei' && !w.dis, '抄經房沒有寫牌位');
    fsgAct(scribe, 'fsg_write', 'bei'); ok(fsgGod('bei').st === 'w' && countItem('fsg_paper') === 1, '牌位沒寫成');
    const hp0 = affixSum('hp'), rs = repOf('wanshen');
    ODEF[O.FSG_TABLETS].use(...FSG_TABLET_AT, K(...FSG_TABLET_AT)); ok(HEAD && HEAD.opts && HEAD.opts.length === 1, '牌位架沒有立牌的選項'); HEAD.opts[0].fn(); headClose();
    ok(fsgGod('bei').st === 's' && affixSum('hp') === hp0 + 8 && repOf('wanshen') === rs + 3 && OVAR[K(...FSG_TABLET_AT)] === 1, '立了神格沒有庇佑或架上沒多一塊 ' + [affixSum('hp') - hp0, OVAR[K(...FSG_TABLET_AT)]]);
    // 石頭公：從杜父廟搬來的；祀社好感 −2，社正記得
    const ds0 = dsSt().rep = 10; for (let i = 0; i < 3; i++) fsgAct(boy, 'fsg_ask'); fsgWrite('dong'); addItem('fsg_paper', 1); fsgWrite('dong'); fsgSet('dong');
    ok(fsgGod('dong').st === 's' && dsSt().rep === ds0 - 2 && S.fsg.si === 1 && affixSum('armor') >= 1, '石頭公立了祀社沒記得');
    ok(/石頭公/.test(dsAct(S.ents.find(e => e.k === 'npc') || {}, 'ds_rep')), '社正沒提石頭公');

    // 8. 自己人：靜室進得去、藥粥買得到、〈扶傷〉學得到
    facRep('wanshen', 20, '測試'); out.tier = [repOf('wanshen'), fsgTier()];
    ok(fsgTier() >= 2, '聲望夠了還不是自己人 ' + out.tier);
    P.x = 69; P.y = 21; fsgTick({}); ok(P.x === 69 && P.y === 21, '自己人還被攔出靜室');
    ok(buy(doc, zi, 1) === '', '自己人買不到藥粥');
    P.gold = 200; ok(wcTeach(doc, 'yao_fsgfu') === '' && hasSk('yao_fsgfu'), '學不到〈扶傷〉');
    peace(); P.hp = 20; fsgFu(); ok(P.hp >= 40, '扶傷沒回血 ' + P.hp);
    P.hp = 20; fsgFu(); P.hp = 20; ok(/兩回/.test(fsgFuWhy()), '扶傷一天不只兩回');

    // 9. 游方客：兩處細節 → 告訴大長老 → 隔天不見、多一句傳聞
    const mole = npc('fsg_mole'); ok(mole && !opt(elder, 'fsg_tell'), '沒有游方客或沒看到細節就能告');
    fsgAct(mole, 'fsg_listen'); at(14); fsgAct(mole, 'fsg_eye'); ok(fsgClues() === 2 && opt(elder, 'fsg_tell'), '兩處細節還不能告');
    fsgAct(elder, 'fsg_tell'); ok(fsgSt().mole.st === 'told' && npc('fsg_mole'), '告了當天人就不見了');
    nextDay(9); outBack(S.t); fsgTick({}); ok(fsgSt().mole.st === 'gone' && !npc('fsg_mole') && S.log.some(l => /溫先生/.test(l.t || l)), '告了隔天游方客還在或沒有傳聞');

    // 10. 晨禮：五點，全坡的人走到神木下；你在場疲累降
    at(5); const a = anchorOf(DEF.fsg_elder, 5); ok(a && a[2] <= 28 && a[1] >= 86, '五點大長老不往神木去 ' + a);
    ok(!FSG_RITE_IDS.includes('fsg_mole'), '游方客也去晨禮');
    P.x = 96; P.y = 26; P.fat = 50; fsgSt().rite = -1; fsgTick({}); ok(P.fat <= 40 && fsgSt().rite === day(), '晨禮沒回精神 ' + P.fat);

    // 11. 布條：繫一條，之後看得到自己那條
    at(12); P.gold = 50; const [sx, sy] = FSG_STRIPS[0]; ODEF[O.FSG_STRIP].use(sx, sy, K(sx, sy)); ok(HEAD && HEAD.opts.length === 4, '布條沒有四個願'); HEAD.opts[0].fn(); headClose();
    ok(S.fsg.strip && S.fsg.strip.x === sx && OVAR[K(sx, sy)] === 1 && P.gold === 48, '布條沒繫上');

    // 12. 捐：功德箱，一天最多記 3 點
    const rd = repOf('wanshen'); ODEF[O.FSG_BOX].use(); HEAD.opts[1].fn(); headClose(); ODEF[O.FSG_BOX].use(); HEAD.opts[1].fn(); headClose();
    ok(repOf('wanshen') === rd + 3, '捐錢的聲望沒封頂 ' + (repOf('wanshen') - rd));

    // 13. 採桑葉換生絲
    const sw = npc('fsg_silkwife'); fsgAct(sw, 'fsg_leaf'); addItem('fsg_leaf', FSGC.leafN); const ss = countItem('fsg_silk'); fsgAct(sw, 'fsg_leaf');
    ok(countItem('fsg_silk') === ss + 1 && !countItem('fsg_leaf'), '交桑葉沒換到生絲');

    // 14. 樹洞：進去、看得見、走出來
    gotoMap('fsg_hollow', 7, 9); ok(mapId() === 'fsg_hollow' && OB.includes(O.FSG_NAMELESS) && OB[K(7, 10)] === O.FSG_OUT, '樹洞不對');
    P.x = 7; P.y = 10; mapStepped(); ok(mapId() === 'fusang' && P.x === FSG_HOLLOW_AT[0] && P.y === FSG_HOLLOW_AT[1] + 1, '走不出樹洞 ' + mapId());
    ok(OVAR[K(sx, sy)] === 1, '出了樹洞布條不見了');

    // 15. 犰狳裝死；饑民給一口吃的就散
    peace(); at(12); P.x = 30; P.y = 30; P.hp = maxHp();
    const q = spawnFoe('fsg_qiuyu', 33, 30); q.aw = 0; monTurn(q); out.feign = q.feign > S.t;
    ok(q.feign > S.t && mdist(q, P) === 3, '犰狳看見人沒裝死');
    const qx = q.x; monTurn(q); ok(q.x === qx, '裝死的犰狳還在動');
    q.dead = 1;
    const hg = spawnFoe('fsg_hungry', 31, 30); hg.aw = 1; const food = () => P.inv.filter(it => ITEMS[it.id] && ITEMS[it.id].t === 'food').reduce((a, it) => a + (it.n || 1), 0); addItem('fsg_tea', 1); const f0 = food(); monTurn(hg); ok(HEAD && /吃的/.test(HEAD.body || HEAD.text || JSON.stringify(HEAD.opts.map(o => o.label || o[0]))), '饑民沒討吃的');
    HEAD.opts[0].fn(); headClose(); ok(hg.dead && food() === f0 - 1, '給了吃的饑民沒散');
    // 獙獙：看見了兩天不下雨
    peace(); const bb = spawnFoe('fsg_bibi', 33, 30); fsgTick({}); ok(fsgSt().dry > S.t && SHL_TIME.weatherHere(S.t + 600, 'fusang') !== 'rain', '看見獙獙沒有旱'); bb.dead = 1;

    // 16. 四種敵人打得死
    out.kill = {};
    for (const m of ['fsg_qiuyu', 'fsg_bibi', 'fsg_longzhi', 'fsg_hungry']) {
      P.x = 30; P.y = 30; P.hp = maxHp(); const e = spawnFoe(m, 32, 30); fightOpen(e, 1);
      for (let i = 0; i < 300 && !e.dead && e.hp > 0; i++) { P.hp = maxHp(); attack(P, e); }
      out.kill[m] = !!(e.dead || e.hp <= 0); ok(out.kill[m] && !Number.isNaN(P.hp), m + ' 打不死');
      peace(); if (typeof fightEnd === 'function') try { fightEnd(); } catch (er) {}
    }

    // 17. 說明頁、大地圖、特產出了東山變貴
    const hp = helpPages(); ok(hp.some(x => x && x[0] === '東山・扶桑坡'), '說明頁沒有東山・扶桑坡');
    let big = ''; try { big = bigMapURL(); } catch (e) { fail.push('大地圖丟錯 ' + e.message); } ok(big.length > 1000, '大地圖畫不出來');
    // 回廢廟群：西緣出口
    exitAsk(0, FSG_ROAD_Y); const h2_ = HEAD; headClose(); h2_.opts[0].fn(); ok(mapId() === 'miaoqun' && P.x >= MW - 3, '扶桑坡回不了廢廟群 ' + mapId() + ' ' + [P.x, P.y]);
    exitAsk(MW - 1, DS_ROAD_Y); const h3 = HEAD; headClose(); h3.opts[0].fn(); at(10); peace();
    P.x = 72; P.y = 33; save();
    return { fail, out };
  });
  await p.reload(); await p.waitForTimeout(500);
  const r2 = await p.evaluate(() => { closePanel(); const okk = loadState(localStorage.getItem(SAVE_KEY)); return { okk, map: mapId(), region: regionName(P.x, P.y), npcs: S.ents.filter(e => e.k === 'npc' && /^fsg_/.test(e.def)).length, mole: S.ents.some(e => e.def === 'fsg_mole'), fsg: S.fsg && { join: S.fsg.join, bei: S.fsg.gods.bei && S.fsg.gods.bei.st, strip: !!S.fsg.strip }, stripV: S.fsg && S.fsg.strip && OVAR[K(S.fsg.strip.x, S.fsg.strip.y)], tab: OVAR[K(...FSG_TABLET_AT)], hp: affixSum('hp') }; });
  if (!(r2.okk && r2.map === 'fusang' && r2.region === '萬神堂・萬神殿' && r2.npcs >= 14 && !r2.mole && r2.fsg && r2.fsg.join === 1 && r2.fsg.bei === 's' && r2.stripV === 1 && r2.tab === 2)) r.fail.push('讀檔後不對 ' + JSON.stringify(r2));
  console.log(JSON.stringify(r.out));
  console.log('ERRS', JSON.stringify(errs.slice(0, 8)));
  const fail = r.fail.concat(errs);
  console.log(fail.length ? 'FAIL ' + JSON.stringify(fail, null, 1) : 'fusang ok');
  await b.close();
  process.exit(fail.length ? 1 : 0);
})();
