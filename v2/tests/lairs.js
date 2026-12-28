// 第 33 批 SF 西山三巢：殃宅（屍傀門）、蠱巢（蠱母堂）、窮奇洞（窮奇寨）。
// 每一家：外面的門走得到、照規矩進門（殃宅白天不應門、蠱巢吸引路蠱、窮奇交拜山錢）、進出、有名有姓的人、店（熟客才賣的貨、賣東西的後果）、
// 髒活（帶東西、埋罐子、劫車）、手藝、入夥（掛名、種蠱、投名狀）、各家的特別東西（租屍傀、替身紙人、蠱毒油、引蟲香、解瘴丹、解瘴方、
// 賭、贖人）、動手全巢翻臉、首領倒下就端掉、存讀檔後還在、沒有頁面錯誤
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
    const ent = (id) => S.ents.find(e => e.def === id && !e.dead);
    const named = (id) => S.ents.filter(e => e.k === 'npc' && DEF[e.def] && DEF[e.def].sfl === id && !DEF[e.def].mute && !DEF[e.def].hostage).length;
    const idx = (id) => P.inv.findIndex(it => it.id === id);
    const fight = (e) => { for (let i = 0; i < 300 && !e.dead && e.hp > 0; i++) { P.hp = maxHp(); P.x = e.x; P.y = e.y + 1; if (!passable(P.x, P.y)) P.y = e.y - 1; attack(P, e); } return !!(e.dead || e.hp <= 0); };
    P.fat = 0; P.sat = 100; P.gold = 3000; at(12);

    // ===== 1. 外面：三個門口都在、走得到 =====
    gotoMap('zhangze', ...ZZ_ENTRY);
    ok(OB[K(96, 29)] === O.ZZ_YGATE && OB[K(14, 64)] === O.GC_HOLE, '瘴澤上沒有殃宅大門或蠱巢洞口');
    ok(findPath(null, ZZ_ENTRY[0], ZZ_ENTRY[1], 96, 30, 60000), '瘴澤入口走不到殃宅門口');
    ok(findPath(null, ZZ_ENTRY[0], ZZ_ENTRY[1], GC_OUT[0], GC_OUT[1], 60000), '瘴澤入口走不到蠱巢洞口');
    ok(/叩門/.test(ODEF[O.ZZ_YGATE].hint().act), '殃宅大門的提示不是叩門');
    gotoMap('xibei', ...XB_ENTRY);
    ok(OB[K(QQ3_OUT[0] - 1, QQ3_OUT[1] - 1)] === O.QQ3_MOUTH, '北郊沒有窮奇洞口');
    ok(findPath(null, XB_ENTRY[0], XB_ENTRY[1], QQ3_OUT[0], QQ3_OUT[1], 60000), '北郊入口走不到窮奇洞口');
    for (const id of ['yzh_pill', 'yzh_paper', 'yzh_white', 'yzh_thread', 'gc_oil', 'gc_xiang', 'gc_dan', 'gc_fang', 'gc_jar', 'qq3_pass', 'qq3_wine', 'qq3_lime', 'qq3_grain', 'qq3_goods']) ok(ITEMS[id] && ICON_FIX[id] && itemIcon16(id), id + ' 沒有圖示');
    ok(helpPages().some(x => x && x[0] === '西山三巢'), '說明頁沒有西山三巢');
    let big = ''; try { big = bigMapURL(); } catch (e) { fail.push('大地圖丟錯 ' + e.message); } ok(big.length > 1000, '大地圖畫不出來');

    // ===== 2. 殃宅 =====
    gotoMap('zhangze', 96, 30); at(12);
    ok(SFL.yangzhai.rule.shut(0) !== '', '殃宅白天也應門'); at(20); ok(SFL.yangzhai.rule.shut(0) === '', '殃宅夜裡不應門');
    sflEnter('yangzhai'); ok(mapId() === 'yangzhai', '進不了殃宅');
    out.yzhNamed = named('yangzhai'); ok(out.yzhNamed >= 4 && out.yzhNamed <= 6, '殃宅有名字的人數不對 ' + out.yzhNamed);
    ok(OB[K(22, 8)] === O.YZH_INNER, '內門沒關');
    // 屍傀僕：撞上去只讓開，不開談話
    headClose(); const sv = ent('yzh_sv1'); UI.interact(sv); ok(!HEAD || HEAD.e !== sv, '屍傀僕會說話');
    // 店：藥房，替身紙人熟客才賣
    const apo = ent('yzh_apoth'), pi = S.shops.yzh_yao.findIndex(s => s.id === 'yzh_paper'), qi = S.shops.yzh_yao.findIndex(s => s.id === 'yzh_pill');
    ok(/熟客/.test(buy(apo, pi, 1)), '生人也買得到替身紙人');
    const r0 = repOf('shikui'); ok(buy(apo, qi, 1) === '' && countItem('yzh_pill') === 1 && repOf('shikui') > r0, '買鎮屍丸沒長交情');
    facRep('shikui', 5, 't', 1); ok(sflTier('yangzhai') === 1, '聲望 5 不算熟客');
    ok(buy(apo, S.shops.yzh_yao.findIndex(s => s.id === 'yzh_paper'), 1) === '' && countItem('yzh_paper') === 1, '熟客買不到替身紙人');
    // 賣：軍牌 → 破曉跌；骨粉 → 義莊記仇
    const stw = ent('yzh_steward'); facRep('dawn', 10, 't', 1); const d0 = repOf('dawn'), gr0 = gv().grudge;
    addItem('dogtag', 1); ok(sell(stw, idx('dogtag'), 1) === '' && repOf('dawn') === d0 - 1, '軍牌賣給殃宅，破曉聲望沒跌');
    addItem('bone_dust', 1); ok(sell(stw, idx('bone_dust'), 1) === '' && gv().grudge === Math.min(GV.GRUDGE_MAX, gr0 + 1), '骨粉賣給殃宅，義莊沒記仇');
    addItem('bread', 1); const nb0 = countItem('bread'); ok(sell(stw, idx('bread'), 1) !== '' && countItem('bread') === nb0, '收屍房什麼都收');
    // 髒活：起骨
    ok(talkOpts(stw, 0).some(o => o.act === 'sflj_bone'), '執事沒有起骨的活');
    sflAct(stw, 'yangzhai', 'sflj_bone'); ok(sflSt('yangzhai').job && sflSt('yangzhai').job.k === 'bone', '接不了起骨');
    let g0 = P.gold; sflAct(stw, 'yangzhai', 'sflj_bone'); ok(P.gold === g0 && sflSt('yangzhai').job, '沒帶骨粉也交得了差');
    addItem('bone_dust', 3); sflAct(stw, 'yangzhai', 'sflj_bone'); ok(P.gold === g0 + 25 && !sflSt('yangzhai').job && countItem('bone_dust') === 0, '起骨交差沒拿到錢');
    // 掛名 → 內門開、學紮替身紙人、做
    const lord = ent('yzh_lord'); sflAct(lord, 'yangzhai', 'yzh_join');
    ok(sflSt('yangzhai').join === 1 && sflTier('yangzhai') === 2 && OB[K(22, 8)] === 0, '掛名後不是自家人或內門沒開');
    const pap = ent('yzh_paper'); sflAct(pap, 'yangzhai', 'yzh_teach'); ok(sflSt('yangzhai').learn === 1, '學不會紮紙人');
    addItem('yzh_white', 2); addItem('bone_dust', 1); sflMake('yzh_paper'); ok(countItem('yzh_paper') === 2 && sflSt('yangzhai').made === 1, '紮不出替身紙人');
    // 租屍傀：多背 20、三天後自己回去
    const cc0 = carryCap(); sflAct(ent('yzh_pupp'), 'yangzhai', 'yzh_rent'); const hire = ent('yzh_hire');
    ok(hire && hire.follow && carryCap() === cc0 + 20, '租來的屍傀沒跟著或沒多背');
    S.t += 4 * 1440; yzhHireTick(); ok(!ent('yzh_hire'), '三天後屍傀還在'); at(20);
    // 替身紙人：要命的那一下
    P.hp = 1; playerDie('測試'); ok(!S.over && P.hp > 1 && countItem('yzh_paper') === 1, '替身紙人沒擋下致命傷');
    // 動手 → 全巢翻臉
    provoke(ent('yzh_steward'));
    const yS = sflSt('yangzhai'); ok(yS.war === 1 && named('yangzhai') === 0, '動手後殃宅還有人能談');
    const boss = S.ents.find(e => e.sflBoss === 'yangzhai' && !e.dead); ok(boss && boss.mon === 'yzh_lord', '門主沒變成首領');
    ok(S.ents.filter(e => e.k === 'mon' && e.sflOf === 'yangzhai' && !e.dead).length >= 8, '翻臉後敵人太少');
    // 敵人打得到你
    const kin = S.ents.find(e => e.mon === 'yzh_kin' && !e.dead); P.hp = maxHp(); P.x = kin.x; P.y = kin.y + 1; if (!passable(P.x, P.y)) P.y = kin.y - 1;
    const hp0 = P.hp; for (let i = 0; i < 8; i++) foeAct(kin); out.yzhHit = hp0 - P.hp; ok(typeof P.hp === 'number' && !isNaN(P.hp) && P.hp < hp0, '門主的家人打不到你');
    ok(fight(boss) && yS.razed === 1, '門主打倒了殃宅沒端掉');
    ok(fight(S.ents.find(e => e.mon === 'yzh_servant' && !e.dead)), '屍傀僕打不死');
    for (const e of S.ents) if (e.k === 'mon') e.dead = 1;
    sflLeave('yangzhai'); ok(mapId() === 'zhangze' && P.x === 96 && P.y === 30, '出殃宅沒回到門口');

    // ===== 3. 蠱巢 =====
    at(12); P.poison = 0; P.hp = maxHp();
    ok(SFL.guchao.rule.pay(0) && P.poison === 3, '生人進蠱巢沒吸引路蠱'); P.poison = 0;
    P.hp = 10; ok(SFL.guchao.rule.shut(0) !== '', '虛弱的生人也讓吸引路蠱'); P.hp = maxHp();
    sflEnter('guchao'); ok(mapId() === 'guchao', '進不了蠱巢');
    out.gcNamed = named('guchao'); ok(out.gcNamed >= 4 && out.gcNamed <= 6, '蠱巢有名字的人數不對 ' + out.gcNamed);
    ok(OB[K(27, 16)] === O.GC_INNER && /熟客/.test(ODEF[O.GC_INNER].hint().st), '肉膜沒擋住生人');
    const sel = ent('gc_seller'), xi = S.shops.gc_sell.findIndex(s => s.id === 'gc_xiang');
    ok(/熟客/.test(buy(sel, xi, 1)), '生人也買得到引蟲香');
    for (const id of ['gc_oil', 'gc_dan']) { const i = S.shops.gc_sell.findIndex(s => s.id === id); ok(buy(sel, i, 1) === '' && countItem(id) === 1, '買不到 ' + id); }
    const bu = ent('gc_buyer'); addItem('chan_su', 1); g0 = P.gold; ok(sell(bu, idx('chan_su'), 1) === '' && P.gold > g0, '收蟲婆不收蟾酥');
    // 髒活：刮蟾酥、埋蠱罐
    const girl = ent('gc_girl'); sflAct(girl, 'guchao', 'sflj_toad'); addItem('chan_su', 3); g0 = P.gold; sflAct(girl, 'guchao', 'sflj_toad');
    ok(P.gold === g0 + 24, '刮蟾酥交差沒拿到錢');
    const brew = ent('gc_brew'); sflAct(brew, 'guchao', 'sflj_plant'); ok(countItem('gc_jar') === 1, '接埋蠱罐沒拿到罐子');
    gd('xuanhu').rep = 5;
    sflLeave('guchao'); const J = SFL.guchao.jobs.plant; P.x = J.at[1]; P.y = J.at[2] + 1; if (!passable(P.x, P.y)) P.y = J.at[2] - 1;
    for (const f of SFL_TICKS) f({}); ok(sflSt('guchao').job.ok && countItem('gc_jar') === 0, '走到骷髏木牌旁沒埋下蠱罐');
    sflEnter('guchao'); g0 = P.gold; sflAct(ent('gc_brew'), 'guchao', 'sflj_plant'); ok(P.gold === g0 + 45 && gd('xuanhu').rep === 4, '埋蠱罐交差不對 ' + gd('xuanhu').rep);
    // 熟客：肉膜讓過、買得到引蟲香、學煉毒油
    facRep('gumu', 5, 't', 1); ok(sflTier('guchao') >= 1, '蠱巢不算熟客');
    ODEF[O.GC_INNER].use(); ok(OB[K(27, 16)] === 0, '熟客過不了肉膜');
    ok(buy(ent('gc_seller'), S.shops.gc_sell.findIndex(s => s.id === 'gc_xiang'), 1) === '' && countItem('gc_xiang') === 1, '熟客買不到引蟲香');
    sflAct(ent('gc_brew'), 'guchao', 'gc_teach'); addItem('vine_du', 2); addItem('chan_su', 1); sflMake('gc_oil'); ok(countItem('gc_oil') === 2, '煉不出蠱毒油');
    // 種蠱：生命上限 +25；三天不餵就咬；餵了就好
    // 前面打架留下的病、傷會照比例扣上限（25 只剩 19），先治好再量
    if (P.sick) { P.sick.cur = {}; P.sick.wound = null; }
    P.wounds = [];
    const mh0 = maxHp(); sflAct(ent('gc_mother'), 'guchao', 'gc_plant'); out.guHp = maxHp() - mh0;
    ok(sflSt('guchao').gu && sflTier('guchao') === 2 && maxHp() - mh0 >= 20, '種蠱沒加生命上限 ' + out.guHp);
    S.t = Math.floor(S.t / 60) * 60 + 4 * 1440; P.hp = maxHp(); const bh = P.hp; for (const f of SFL_TICKS) f({}); ok(P.hp === bh - GCC2.bite, '三天沒餵蠱沒反噬');
    ok(/蠱反噬/.test(campTags()), 'HUD 沒有蠱反噬的牌子');
    addItem('chan_su', 1); sflAct(ent('gc_mother'), 'guchao', 'gc_feed'); ok(!gcGuLate() && countItem('chan_su') === 0, '餵了蠱還在反噬');
    // 東西：蠱毒油、引蟲香、解瘴丹
    if (!P.eq.main) { const w = Object.keys(ITEMS).find(k => ITEMS[k].t === 'weapon'); addItem(w, 1); P.eq.main = w; }
    toolUse(idx('gc_oil')); ok(P.oil && P.oil.gc && P.oil.n === GCC2.oilHits, '蠱毒油抹不上');
    const fe = spawnFoe('gc_swarm', P.x + 3, P.y); oilHit(fe); ok(fe.poison === GCC2.oilBeats && P.oil.n === GCC2.oilHits - 1, '蠱毒油沒讓敵人中毒'); fe.dead = 1;
    toolUse(idx('gc_xiang')); const bst = Object.keys(FOE).find(k => FOE[k].beast);
    ok(P.sflXiang > S.t && bst && notices({ k: 'mon', mon: bst, x: P.x + 1, y: P.y }) === false, '點了引蟲香野獸還會注意你');
    toolUse(idx('gc_dan')); ok(mzSt().ward > S.t, '解瘴丹沒擋瘴氣');
    // 解瘴方：懸壺社的人要
    addItem('gc_fang', 1); const bz = mkNpc(DEF[GUILD.xuanhu.who]); bz.x = P.x + 1; bz.y = P.y; S.ents.push(bz);
    ok(talkOpts(bz, 0).some(o => o.act === 'gc_fang'), '白朮沒有收解瘴方的按鈕');
    const xr = gd('xuanhu').rep; g0 = P.gold; interactPanel(bz, ''); HEAD.on.gc_fang.call(HEAD); headClose();
    ok(gd('xuanhu').rep === xr + GCC2.fangRep && P.gold === g0 + GCC2.fangPay && countItem('gc_fang') === 0, '解瘴方交給懸壺社不對');
    S.ents.splice(S.ents.indexOf(bz), 1);
    // 打進去：蠱母不見、母池的東西是首領
    sflWar('guchao', '測試'); ok(!ent('gc_mother') && named('guchao') === 0, '翻臉後蠱母還在');
    const thing = S.ents.find(e => e.sflBoss === 'guchao' && !e.dead); ok(thing && thing.mon === 'gc_thing', '母池裡沒有首領');
    ok(fight(thing) && sflSt('guchao').razed === 1 && !sflSt('guchao').gu, '母池的東西打倒了蠱巢沒端掉或蠱還在');
    for (const e of S.ents) if (e.k === 'mon') e.dead = 1;
    sflLeave('guchao'); ok(mapId() === 'zhangze', '出蠱巢沒回瘴澤');

    // ===== 4. 窮奇洞 =====
    gotoMap('xibei', ...QQ3_OUT); at(12);
    g0 = P.gold; ok(SFL.qiongqi.rule.pay(0) && P.gold === g0 - 10, '生人沒交拜山錢');
    sflEnter('qiongqi'); ok(mapId() === 'qiongqi', '進不了窮奇洞');
    out.qqNamed = named('qiongqi'); ok(out.qqNamed >= 4 && out.qqNamed <= 8, '窮奇洞有名字的人數不對 ' + out.qqNamed);
    ok(ent('qq3_hostage'), '牢裡沒有被綁的行商');
    // 帳房：收贓比黑攤好、買路牌熟客才賣
    ok(buysMult('qq3_fence', { id: 'bread', st: 'star' }) === 0.65, '帳房收贓價不對');
    const led = ent('qq3_ledger'); ok(/熟客/.test(buy(led, S.shops.qq3_fence.findIndex(s => s.id === 'qq3_pass'), 1)), '生人也買得到買路牌');
    // 賭
    g0 = P.gold; const won = qq3Dice(10, 1); ok(P.gold === g0 + (won ? 10 : -10), '賭錢輸贏不對');
    // 牢：牢頭在，打不開柵門；代付贖金
    ok(talkOpts(ent('qq3_hostage'), 0).find(o => o.act === 'qq3_free').dis, '牢頭在也能放人');
    facRep('star', 5, 't', 1); const st0 = repOf('star'); sflAct(ent('qq3_jailer'), 'qiongqi', 'qq3_ransom');
    ok(!ent('qq3_hostage') && repOf('star') === st0 + 3, '代付贖金沒放人或天星聲望沒漲');
    // 入夥：熟客 → 投名狀 → 劫一趟（劫車的活）→ 交錢
    facRep('qiongqi', 5, 't', 1); sflAct(ent('qq3_chief'), 'qiongqi', 'qq3_join'); ok(evS().oath && evS().oath.id === 'qq', '寨主沒給投名狀');
    const sec = ent('qq3_second'); sflAct(sec, 'qiongqi', 'sflj_grain'); ok(sflSt('qiongqi').job && sflSt('qiongqi').job.k === 'grain', '接不了劫糧車');
    sflLeave('qiongqi'); P.x = XB_ENTRY[0]; P.y = 40; for (const f of SFL_TICKS) f({});
    const raid = S.ents.filter(e => e.sflRaid && !e.dead); out.raid = raid.map(e => e.mon);
    ok(raid.length === 3 && raid.every(e => e.mon === 'qq3_bh'), '北郊沒來糧車 ' + out.raid);
    const carrier = raid.find(e => e.inv.some(it => it.id === 'qq3_grain')); ok(carrier && carrier.inv.find(it => it.id === 'qq3_grain').st === 'guan', '糧包不在押車兵身上或沒有官記號');
    for (const e of raid) e.dead = 1; addItem('qq3_grain', 1);
    facRep('warlord', 10, 't', 1); const wl0 = repOf('warlord');
    gotoMap('xibei', ...QQ3_OUT); sflEnter('qiongqi'); g0 = P.gold; sflAct(ent('qq3_second'), 'qiongqi', 'sflj_grain');
    ok(P.gold === g0 + 60 && repOf('warlord') === wl0 - 4 && evS().oath.rob === 1, '劫糧車交差不對');
    sflAct(ent('qq3_chief'), 'qiongqi', 'qq3_join'); ok(evIn() === 'qq' && sflTier('qiongqi') === 2, '交了投名狀沒入夥');
    ok(buysMult('qq3_fence', { id: 'bread', st: 'star' }) === 0.75, '自己人收贓價不對');
    ODEF[O.QQ3_VAULT].use(); ok(OB[K(43, 19)] === 0, '自己人進不了贓物庫');
    ok(buy(ent('qq3_ledger'), S.shops.qq3_fence.findIndex(s => s.id === 'qq3_pass'), 1) === '' && countItem('qq3_pass') === 1, '自己人買不到買路牌');
    sflAct(ent('qq3_brewer'), 'qiongqi', 'qq3_teach'); for (const [i, n] of SFL_RX.qq3_lime.need) addItem(i, n); sflMake('qq3_lime'); ok(countItem('qq3_lime') === 2, '配不出石灰包');
    // 北坡劫道口：帶著買路牌不被伏擊
    sflLeave('qiongqi'); const nb = () => S.ents.filter(e => e.xbAmb && !e.dead).length; xbAmbush(); ok(nb() === 0, '帶著買路牌還被伏擊');
    // 打進去：入了夥的叛寨
    gotoMap('xibei', ...QQ3_OUT); sflEnter('qiongqi'); provoke(ent('qq3_l1'));
    ok(sflSt('qiongqi').war === 1 && evIn() !== 'qq' && named('qiongqi') === 0, '動手後窮奇寨沒翻臉或你還在寨裡');
    // 一箭射不射得中看骰子（閃避），十手全落空不稀奇：最多給六十手，每手把他放回原地，確定是隔著幾格射中的
    const arc = S.ents.find(e => e.mon === 'qq3_archer' && !e.dead); P.hp = maxHp(); P.x = arc.x; P.y = arc.y + 4;
    out.arcLos = los(arc.x, arc.y, P.x, P.y);
    arc.pi = 0; arc.charged = 0; const ah = P.hp; for (let i = 0, ax = arc.x, ay = arc.y; i < 60 && P.hp === ah; i++) { arc.x = ax; arc.y = ay; foeAct(arc); }   // 7P：冷箭前面先舉弓瞄準一回合
      // 弓手的第一手是冷箭（隔格放） out.arcHit = ah - P.hp;
    ok(!out.arcLos || P.hp < ah, '弓手隔著幾格射不到你');
    const chief = S.ents.find(e => e.sflBoss === 'qiongqi' && !e.dead); ok(chief && chief.mon === 'qq3_chief', '寨主沒變成首領');
    ok(fight(chief) && sflSt('qiongqi').razed === 1, '寨主打倒了窮奇洞沒端掉');
    for (const e of S.ents) if (e.k === 'mon') e.dead = 1;
    sflLeave('qiongqi'); xbAmbush(); out.ambWar = nb(); ok(nb() > 0, '翻臉了帶著買路牌還不被伏擊');
    for (const e of S.ents) if (e.k === 'mon') e.dead = 1;
    // 存檔：在窮奇洞裡
    gotoMap('xibei', ...QQ3_OUT); sflEnter('qiongqi'); P.hp = maxHp(); save();
    return { fail, out };
  });
  await p.reload(); await p.waitForTimeout(500);
  const r2 = await p.evaluate(() => { closePanel(); const okk = loadState(localStorage.getItem(SAVE_KEY)); return { okk, map: mapId(), sfl: S.sfl && Object.keys(S.sfl).map(k => k + ':' + S.sfl[k].razed).join(), learn: S.sfl && S.sfl.qiongqi.learn }; });
  if (!(r2.okk && r2.map === 'qiongqi' && r2.sfl === 'yangzhai:1,guchao:1,qiongqi:1' && r2.learn === 1)) r.fail.push('讀檔後不對 ' + JSON.stringify(r2));
  console.log(JSON.stringify(r.out));
  console.log('ERRS', JSON.stringify(errs.slice(0, 8)));
  const fail = r.fail.concat(errs);
  console.log(fail.length ? 'FAIL ' + JSON.stringify(fail, null, 1) : 'lairs ok');
  await b.close();
  process.exit(fail.length ? 1 : 0);
})();
