// 第 38 批 8A 自己的家（灰窯鎮的中宅）：沒買進不去；錢不夠買不了並寫原因；買了扣對錢（打折、最多八折）、門開、有床有箱；鎮民不進；
// 佈置：放得下與每一種放不下的原因、買新的扣錢、錢不夠、收回庫房、再擺不扣錢、轉向、封死路不給放、箱子有東西不收；真按鍵走一遍佈置（時間不走）；
// 在家睡不扣錢且有「睡得好」；箱子裡的東西不算偷；存讀檔、換圖之後家具與箱裡的東西還在；舊存檔讀得進來；自家的灶、暖爐、眼下指家；
// 灰窯鎮每棟房子的門、木柵的出入口還是從鎮門走得到。用法：node v2/tests/home.js
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch(), errs = [], fail = [], ok = (c, m) => { if (!c) fail.push(m); };
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForTimeout(500);
  const ev = (f, a) => p.evaluate(f, a);
  const fresh = () => ev(() => { newGame(); closePanel(); headClose(); S.t = 600; P.x = 56; P.y = 43; P._path = null; UI.refresh(); });
  const key = async (k, n) => { for (let i = 0; i < (n || 1); i++) { await p.keyboard.press(k); await p.waitForTimeout(40); } };

  // 1. 沒買：門鎖著、撞門說「待售」、進不去；木牌的小卡：錢不夠灰掉、寫差多少
  await fresh();
  let r = await ev(() => {
    const o = {}, s = HOME_BY.hy;
    o.shut = OB[K(56, 42)] === O.HM_SHUT && !passable(56, 42); o.zone = ZN[K(52, 38)] === BIDX.home_hy && BIN[K(52, 38)] === BIDX.home_hy;
    tryMove(0, -1); o.stay = P.y === 43; o.say = S.log.slice(-3).map(l => l.t).join('/');
    P.gold = 50; P.x = 54; P.y = 44; tryMove(0, -1); o.head = HEAD && HEAD.title; o.dis = HEAD && HEAD.opts[0].dis; o.label = HEAD && HEAD.opts[0].label; o.text = HEAD && HEAD.text; headClose();
    o.why = homeBuy('hy'); o.mine = homeMine('hy');
    o.mini = miniMarks().some(m => m[0] === '售' && m[3] && m[3].id === 'home_hy'); o.name = BLD[BIDX.home_hy].n;
    return o;
  });
  ok(r.shut, '沒買的門應該鎖著（O.HM_SHUT、不能走）'); ok(r.zone, '宅子沒登記成建築（ZN、BIN）'); ok(r.stay, '沒買就走得進去');
  ok(/待售：撞門口的木牌看價錢/.test(r.say), '撞門沒說「待售：撞門口的木牌看價錢」：' + r.say);
  ok(r.head && r.dis && /差 850 兩/.test(r.label), '錢不夠時買下鈕沒灰掉或沒寫差多少：' + r.label);
  ok(/2 間/.test(r.text) && /屋裡 43 格/.test(r.text) && /900 兩/.test(r.text) && /舊床/.test(r.text), '小卡少了間數、格數、房價或附的東西：' + r.text);
  ok(/差 850 兩/.test(r.why) && !r.mine, '錢不夠還買得下：' + r.why); ok(r.mini && r.name === '待售的中宅', '小地圖沒有「售」或名字不對：' + r.name);

  // 2. 打折：好感（恩人九折）、勢力聲望（九折），合起來最多八折
  r = await ev(() => {
    const s = HOME_BY.hy, o = {}; o.base = homePrice(s).p;
    fvState('huiyao').v = 999; o.grace = homePrice(s); s.fac = 'dawn'; S.rep = { dawn: 20 }; o.both = homePrice(s).p;
    HOME_N.FAC_DISC = 0.5; o.floor = homePrice(s).p; HOME_N.FAC_DISC = 0.9; delete s.fac; fvState('huiyao').v = 0; return o;
  });
  ok(r.base === 900 && r.grace.p === 810 && /恩人/.test(r.grace.why.join()), '恩人沒打九折或沒寫原因：' + JSON.stringify(r.grace));
  ok(r.both === 729 && r.floor === 720, '聲望折扣或八折下限不對：' + r.both + ' / ' + r.floor);

  // 3. 買下：扣對錢、門開、木牌換門牌、有床有箱、鎮民不進、同伴進得去
  r = await ev(() => {
    const o = {}; P.gold = 1000; P.x = 54; P.y = 44; tryMove(0, -1); const i = HEAD.opts[0]; o.dis = i.dis; headKey(0);
    o.gold = P.gold; o.mine = homeMine('hy'); o.door = OB[K(56, 42)] === O.DOOR && !!DOORS[K(56, 42)]; o.sign = OVAR[K(54, 43)] === 1;
    o.bed = OB[K(50, 36)] === O.HM_BED_OLD && OB[K(51, 36)] === O.HM_BOX_OLD; o.log = S.log.slice(-2).map(l => l.t).join('/');
    const npc = S.ents.find(e => e.k === 'npc' && !DEF[e.def].guard); o.npc = passable(56, 42, npc); o.pal = passable(56, 42, Object.assign({}, npc, { follow: 1 }));
    P.x = 56; P.y = 43; tryMove(0, -1); tryMove(0, -1); o.inside = P.y === 41; o.tres = !bldClosed(BIDX.home_hy);
    o.mini = miniMarks().some(m => m[0] === '家'); o.wm = wmMarks('wild').some(m => m.t === '家'); o.name = BLD[BIDX.home_hy].n;
    o.btn = !$('a-home').hidden; o.hint = hintText();
    return o;
  });
  ok(!r.dis && r.gold === 100 && r.mine, '買下沒扣 900 兩：' + r.gold); ok(r.door && r.sign, '買了門沒開或木牌沒換成門牌'); ok(r.bed, '買了屋裡沒有舊床、舊箱');
  ok(/買下了灰窯鎮的中宅/.test(r.log), '買下沒有訊息：' + r.log); ok(r.npc === false && r.pal === true, '鎮民走得進你家，或同伴進不去');
  ok(r.inside && r.tres, '買了走不進去，或屋裡算擅闖'); ok(r.mini && r.wm && r.name === '你的家', '小地圖、天下圖沒有家的記號');
  ok(r.btn && /P 佈置/.test(r.hint), '在家沒有「佈置」鈕或提示列沒寫 P：' + r.hint);

  // 4. 擺放的規則：每一種放不下的原因；買新的扣錢、錢不夠；收回庫房、再擺不扣錢；轉向；封死路
  r = await ev(() => {
    const s = HOME_BY.hy, F = HOME_FURN, o = {}; P.x = 52; P.y = 40;
    o.door = homeWhy(s, F.table, 56, 41, 0); o.over = homeWhy(s, F.table, 50, 36, 0); o.out = homeWhy(s, F.table, 49, 37, 0); o.iw = homeWhy(s, F.table, 53, 37, 0);
    o.block = homeWhy(s, F.table, 53, 38, 0); o.block2 = homeWhy(s, F.table, 52, 38, 0); o.okc = homeWhy(s, F.table, 57, 36, 0);
    o.yard = homeWhy(s, Object.assign({}, F.table, { where: 'yard' }), 57, 36, 0); o.tier = homeWhy(s, Object.assign({}, F.table, { tiers: ['big'] }), 57, 36, 0);
    o.me = homeWhy(s, F.table, 52, 40, 0);
    // 院子（大宅）：只能放屋裡；院門前一格擋門
    const big = homeAdd({ id: 'tbig', map: 'guandao', place: '測試', tier: 'big', x: 2, y: 60 }); homeS().s.tbig = { d: 0, f: [], st: {} };
    o.inonly = homeWhy(big, F.table, 4, 69, 0); o.gate = homeWhy(big, Object.assign({}, F.table, { where: 'any' }), 9, 70, 0); delete homeS().s.tbig;
    HOME_SITES.splice(HOME_SITES.indexOf(big), 1); delete HOME_BY.tbig;
    // 買新的：扣錢；錢不夠
    const g0 = P.gold; o.buy = homePlace('hy', 'bed_wood', 55, 36, 0, 'buy'); o.paid = g0 - P.gold; o.part = OB[K(55, 36)] === O.HM_PART && OB[K(55, 37)] === O.HM_BED_WOOD;
    P.gold = 5; o.poor = homePlace('hy', 'table', 57, 36, 0, 'buy'); P.gold = 700;
    o.local = homeShop(s).map(D => D.id);
    // 轉向：直放 → 橫放（左上格不動）；轉過去疊到牆就不轉
    const i = homeRec('hy').f.length - 1; o.turn = homeTurn('hy', i); o.r = homeRec('hy').f[i][3]; o.horiz = OB[K(55, 36)] === O.HM_BED_WOOD && OB[K(56, 36)] === O.HM_PART;
    homeTurn('hy', i); const j = homeRec('hy').f.length; homePlace('hy', 'bed_wood', 57, 36, 0, 'buy'); o.turnBad = homeTurn('hy', j);
    o.noTurn = homeTurn('hy', 0);
    // 收回庫房、再擺不扣錢
    o.take = homeTake('hy', j); o.st = homeRec('hy').st.bed_wood; const g1 = P.gold; o.re = homePlace('hy', 'bed_wood', 57, 36, 0, 'st'); o.free = P.gold === g1; o.st2 = homeRec('hy').st.bed_wood;
    // 箱子有東西不收
    homeContOf(K(51, 36)).items.push({ id: 'bread', n: 1 }); o.boxFull = homeTake('hy', 1); S.cont[K(51, 36)].items.length = 0;
    // 地毯鋪在地上：不擋路、上面還能擺
    o.rug = homePlace('hy', 'rug', 54, 39, 0, 'buy'); o.rugG = GR[K(54, 39)] === G.CARPET && passable(54, 39); o.onRug = homeWhy(s, F.table, 55, 39, 0);
    o.lv = homeLvName(homeLevel('hy')); o.comfort = homeComfort('hy');
    return o;
  });
  ok(r.door === '擋門', '門口那格沒說擋門：' + r.door); ok(r.over === '疊到別的', '疊到舊床沒說：' + r.over); ok(r.out === '超出屋子' && r.iw === '超出屋子', '牆上、隔牆上沒說超出屋子：' + r.out + '/' + r.iw);
  ok(r.block === '會封死屋裡的路' && r.block2 === '會封死屋裡的路', '堵住隔牆門洞沒說封死路：' + r.block + '/' + r.block2); ok(r.okc === '', '空角落放不下：' + r.okc);
  ok(r.yard === '只能放院子' && r.tier === '這一等的宅子放不下' && r.inonly === '只能放屋裡' && r.gate === '擋門', '院子、等級的原因不對：' + [r.yard, r.tier, r.inonly, r.gate]);
  ok(r.me === '你站在這一格', '擺到自己腳下沒擋：' + r.me);
  ok(r.buy === '' && r.paid === 60 && r.part, '買新的木床沒扣 60 兩或沒擺上（兩格）：' + r.buy + ' ' + r.paid);
  ok(/銀兩不夠，差 20 兩/.test(r.poor), '錢不夠沒寫差多少：' + r.poor); ok(r.local.includes('hy_vase') && r.local.includes('hy_heater') && !r.local.includes('bed_old'), '灰窯鎮買得到的不對：' + r.local);
  ok(r.turn === '' && r.r === 1 && r.horiz, '木床轉向後不是橫放：' + r.turn); ok(r.turnBad === '超出屋子', '轉到牆上沒擋：' + r.turnBad); ok(/不能轉/.test(r.noTurn), '舊床轉得動：' + r.noTurn);
  ok(r.take === '' && r.st === 1 && r.re === '' && r.free && !r.st2, '收回庫房再擺不對：' + JSON.stringify(r));
  ok(/裡還有東西/.test(r.boxFull), '箱子有東西還收得起來：' + r.boxFull); ok(r.rug === '' && r.rugG && r.onRug === '', '地毯沒鋪在地上或上面不能擺：' + r.onRug);

  // 5. 真按鍵佈置：P 進、時間不走、Tab 換頁、數字挑、方向鍵移框、Enter 放（扣錢）、X 收、R 轉、Esc 離開
  await ev(() => { P.x = 51; P.y = 40; P.gold = 500; UI.refresh(); });
  const t0 = await ev(() => S.t);
  await key('KeyP');
  r = await ev(() => ({ on: !!HM_ED, bar: !$('hmbar').hidden, sk: $('skills').style.display, page: HM_ED && HM_ED.page }));
  ok(r.on && r.bar && r.sk === 'none', 'P 沒進佈置或下面那一排沒換掉技能列'); ok(r.page === 1, '庫房空的時候沒直接開「買新的」');
  await key('Tab'); await key('Tab'); const shop = await ev(() => hmList()); await key('Digit' + (shop.indexOf('lamp') + 1));
  await key('ArrowUp'); await key('ArrowUp'); await key('ArrowLeft');   // 框從 (51,40) 到 (50,38)
  r = await ev(() => ({ sel: hmSelDef() && hmSelDef().id, at: [HM_ED.cx, HM_ED.cy], hint: hintText(), g: P.gold }));
  ok(r.sel === 'lamp' && r.at.join() === '50,38' && /放得下/.test(r.hint), '挑油燈、移框不對：' + JSON.stringify(r));
  await key('Enter');
  r = await ev(() => ({ ob: OB[K(50, 38)] === O.HM_LAMP, g: P.gold, light: LIGHTS.some(L => L.x === 50 && L.y === 38) }));
  ok(r.ob && r.g === 485 && r.light, 'Enter 沒擺上油燈、沒扣 15 兩或沒有光：' + r.g);
  await key('ArrowRight'); await key('ArrowRight'); await key('ArrowUp'); await key('ArrowUp'); await key('Enter');   // 框移到 (52,36)，放第二盞
  await key('Escape'); await key('ArrowLeft'); await key('ArrowLeft');   // 放回手上那樣；框到 (50,36) 舊床
  r = await ev(() => ({ sel: HM_ED.sel, hint: hintText() }));
  ok(r.sel === null && /舊床/.test(r.hint) && /X 收起來/.test(r.hint), '框指著舊床沒寫名字與 X：' + r.hint);
  await key('ArrowDown'); await key('ArrowDown'); await key('KeyX');   // (50,38) 的油燈收回庫房
  r = await ev(() => ({ ob: OB[K(50, 38)], st: homeRec('hy').st.lamp, msg: HM_ED.msg }));
  ok(r.ob === 0 && r.st === 1, 'X 沒把油燈收回庫房：' + JSON.stringify(r));
  await key('Tab'); await key('Digit1'); await key('Enter');   // 「有的」第一樣（油燈）擺回去，不扣錢
  r = await ev(() => ({ ob: OB[K(50, 38)] === O.HM_LAMP, g: P.gold, st: homeRec('hy').st.lamp || 0 }));
  ok(r.ob && r.g === 470 && r.st === 0, '從庫房擺回去扣了錢或沒擺上：' + JSON.stringify(r));
  await key('Escape');
  r = await ev(() => ({ on: !!HM_ED, t: S.t, px: [P.x, P.y], sk: $('skills').style.display }));
  ok(!r.on && r.sk === '', 'Esc 沒離開佈置'); ok(r.t === t0 && r.px.join() === '51,40', '佈置中時間走了或人動了：' + (r.t - t0) + ' ' + r.px);
  // 滑鼠：點一下放下
  r = await ev(() => { homeEdit(1); HM_ED.page = 1; hmPick(hmList().indexOf('chair')); const vr = cv.getBoundingClientRect(); return { x: vr.left + ((57 * 16 + 8 - camx) * zoom) / dpr, y: vr.top + ((40 * 16 + 8 - camy) * zoom) / dpr }; });
  await p.mouse.move(r.x, r.y); await p.mouse.down(); await p.mouse.up(); await p.waitForTimeout(50);
  r = await ev(() => { const o = { ob: OB[K(57, 40)] === O.HM_CHAIR, px: [P.x, P.y] }; homeEdit(0); return o; });
  ok(r.ob && r.px.join() === '51,40', '滑鼠點一下沒擺上椅子，或人走過去了');

  // 6. 在家睡：不扣錢、睡到天亮、「睡得好」（疲累累積變少）
  r = await ev(() => {
    const o = {}; S.t = 22 * 60; P.fat = 60; P.x = 50; P.y = 37; const g = P.gold, f0 = affixSum('fatred'), d0 = day();
    tryMove(0, -1); o.ask = S.t === 22 * 60; tryMove(0, -1);
    o.g = P.gold === g; o.morning = day() === d0 + 1 && hour() === 6; o.fat = P.fat; o.rest = !!homeRest(); o.fr = affixSum('fatred') - f0; o.tag = /睡得好/.test(campTags());
    o.tip = TIPS.home('rest'); o.lv = homeRest() && homeRest().lv; return o;
  });
  ok(r.ask, '撞床第一下就睡了（要先說要睡多久）'); ok(r.g && r.morning && r.fat === 0, '在家睡收了錢、沒睡到天亮或疲累沒消：' + JSON.stringify(r));
  ok(r.rest && r.fr === [5, 10, 15, 25][r.lv] && r.lv === 2 && r.tag && r.tip, '沒有「睡得好」或數字不對（舒服 −15%）：' + r.fr + ' lv ' + r.lv);

  // 7. 箱子裡的東西是你的：拿不算偷；放進去也行
  r = await ev(() => {
    const k = K(51, 36), o = {}; P.x = 51; P.y = 37; const c = homeContOf(k); c.items.push({ id: 'pot_hp', n: 2 });
    const st0 = S.stats.stolen, w0 = P.wanted, kar = P.karma; takeFrom(k, c.items.length - 1);
    o.got = countItem('pot_hp') >= 2; o.clean = S.stats.stolen === st0 && P.wanted === w0 && P.karma === kar && !P.inv.find(i => i.id === 'pot_hp' && i.st);
    const idx = P.inv.findIndex(i => i.id === 'bread'); putInto(k, idx); o.put = c.items.some(i => i.id === 'bread'); o.hint = objHint(k).st; closePanel(); return o;
  });
  ok(r.got && r.clean && r.put && !/偷/.test(r.hint), '自家箱子的東西算偷或拿不到、放不進：' + JSON.stringify(r));

  // 8. 存讀檔、換圖再回來：家具、轉向、庫房、箱裡的東西都在
  const snap = () => ev(() => ({ f: JSON.stringify(homeRec('hy').f), ob: [OB[K(55, 36)], OB[K(50, 38)], OB[K(51, 36)], OB[K(56, 42)], GR[K(54, 39)]].join(), box: (S.cont[K(51, 36)] || { items: [] }).items.map(i => i.id + i.n).join() }));
  const s0 = await snap();
  await ev(() => { const t = serialize(); loadState(t); UI.refresh(); });
  const s1 = await snap(); ok(JSON.stringify(s0) === JSON.stringify(s1), '存讀檔後宅子不一樣：' + JSON.stringify([s0, s1]));
  await ev(() => { const e = MAPS.guandao.exits.find(x => x.to === 'wild'); gotoMap('guandao', ...exitIn(e)); });
  r = await ev(() => ({ zn: ZN[K(52, 38)] === BIDX.home_hy, ob: OB[K(56, 42)], door: HM_DOOR.size, at: HM_AT.size }));
  ok(!r.zn && r.door === 0 && r.at === 0, '換到別張圖，灰窯的宅子還留在陣列上');
  await ev(() => { gotoMap('wild', 56, 43); UI.refresh(); });
  const s2 = await snap(); ok(JSON.stringify(s0) === JSON.stringify(s2), '換圖回來宅子不一樣：' + JSON.stringify([s0, s2]));
  // 讀進來是一張沒買的存檔（同一頁、陣列不重蓋）：宅子回到待售
  r = await ev(() => { const o = JSON.parse(serialize()); delete o.home; loadState(o); return { shut: OB[K(56, 42)] === O.HM_SHUT, bed: OB[K(50, 36)], sign: OVAR[K(54, 43)], g: GR[K(54, 39)] === G.CARPET, d: !!DOORS[K(56, 42)] }; });
  ok(r.shut && !r.bed && r.sign === 0 && !r.g && !r.d, '舊存檔（沒有 S.home）讀進來宅子不是待售：' + JSON.stringify(r));
  // 再讀回買了的那份（新開局→讀檔）
  r = await ev(() => { newGame(); closePanel(); return OB[K(56, 42)] === O.HM_SHUT; }); ok(r, '新開局宅子沒回到待售');

  // 9. 自家的灶接現成的烹食（不收借用費、不能醃）、暖爐、眼下指家
  r = await ev(() => {
    const o = {}; P.gold = 3000; P.x = 54; P.y = 44; homeBuy('hy'); P.x = 52; P.y = 40;
    homePlace('hy', 'stove', 50, 41, 0, 'buy'); o.sk = craftSkAt(50, 41, OB[K(50, 41)]); const st = craftStation({ sk: 'peng', place: 'home_hy', method: 'kao' });
    o.st = [st.name, st.why, st.fee, (st.methods || []).includes('yan')]; o.teach = craftTeachable({ sk: 'peng', place: 'home_hy' }).length;
    P.x = 51; P.y = 40; interactObj(50, 41); o.panel = !!PANEL; closePanel();
    S.t = 22 * 60; const c0 = coldRate(); homePlace('hy', 'hy_heater', 50, 40, 0, 'buy'); o.warm = c0 - coldRate();
    o.guide = JSON.stringify(homeGuideGo()); return o;
  });
  ok(r.sk === 'peng' && r.st[0] === '自家的灶' && r.st[1] === '' && r.st[2] === 0 && !r.st[3] && r.teach === 0, '自家的灶不對：' + JSON.stringify(r.st));
  ok(r.panel, '撞自家的灶沒打開烹食'); ok(r.warm === 4, '暖爐旁寒意沒降 4：' + r.warm); ok(r.guide === '{"b":"home_hy"}', '眼下沒指家：' + r.guide);

  // 10. 灰窯鎮：每棟房子的門、宅子門口都從鎮門走得到（推出去的柵沒擋路）
  r = await ev(() => {
    newGame(); closePanel(); const bad = [];
    for (const b of BLD) if (bldOn(b, 'wild')) for (const [x, y, d] of b.doors) { if (d.inner) continue; const outs = DIRS.map(([dx, dy]) => [x + dx, y + dy]).filter(([a, c]) => ZN[K(a, c)] !== BIDX[b.id] && passable(a, c)); if (!outs.some(([a, c]) => findPath(null, 83, 45, a, c, MW * MH))) bad.push(b.id); }
    if (!findPath(null, 83, 45, 54, 44, MW * MH)) bad.push('街'); return bad;
  });
  ok(!r.length, '走不到：' + r.join());

  // 11. 宅地蓋在別張圖（外區，map 填那張圖的代號）：臨時加一筆小屋，會蓋、能買、存讀檔與換圖還在；測完拿掉
  //     大宅樣板：臨時加一筆，蓋得出來（屋三間、院子柵欄、院門、田格），從院門外走得到每一格空地；測完拿掉
  await ev(() => {
    window.T8 = {
      // 外框四周再留一格、下面多兩排（門口、木牌）都是空地，而且從人站的地方走得到門口外
      free(w, h, fx) { for (let y = 3; y < MH - h - 5; y++) for (let x = 3; x < MW - w - 3; x++) { let ok = true;
        for (let j = -1; j <= h + 2 && ok; j++) for (let i = -1; i <= w && ok; i++) { const k = K(x + i, y + j), inR = i >= 0 && j >= 0 && i < w && j < h, o = OB[k];   // 外框裡的草木石頭會被蓋掉；四周與門前兩排要走得過
          if (ZN[k] >= 0 || BIN[k] >= 0 || GR[k] === G.WATER || GR[k] === G.DEEP || entAt(x + i, y + j) || (o && (o === O.EXIT || o === O.DOOR || wallish(o) || CONT_INIT[k])) || (!inR && i === fx && !passable(x + i, y + j))) ok = false; }
        if (ok && findPath(null, P.x, P.y, x + fx, y + h + 1, MW * MH)) return [x, y]; } return null; },
      drop(id) { delete homeS().s[id]; HOME_SITES.splice(HOME_SITES.findIndex(q => q.id === id), 1); delete HOME_BY[id]; },
      go(m) { const e = (MAPS[m].exits || []).find(q => q.to === 'wild'); gotoMap(m, ...(e ? exitIn(e) : MAPS[m].entry)); }
    };
  });
  const OUT = 'xikou';
  r = await ev((m) => {
    const o = {}; newGame(); closePanel(); P.gold = 5000; T8.go(m); const at = T8.free(7, 6, 3); o.at = at; if (!at) return o;
    const [x, y] = at, s = homeAdd({ id: 't_small', map: m, place: '測試', tier: 'small', x, y });
    gotoMap('wild', 56, 43); T8.go(m);   // 離開再回來：那張圖重蓋，宅子跟著蓋上去
    o.built = OB[K(x + 3, y + 5)] === O.HM_SHUT && OB[K(x, y)] === O.WALL_S && OB[K(...s.sign)] === O.HM_SIGN && ZN[K(x + 2, y + 2)] === BIDX.home_t_small;
    P.x = s.sign[0]; P.y = s.sign[1] + 1; o.buy = homeBuy('t_small'); o.door = OB[K(x + 3, y + 5)] === O.DOOR;
    o.walk = !!findPath(null, P.x, P.y, x + 3, y + 4, MW * MH); o.cells = homeCells(s, 'in').length;
    o.box = homePlace('t_small', 'box_wood', x + 5, y + 1, 0, 'buy'); homeContOf(K(x + 5, y + 1)).items.push({ id: 'bread', n: 3 });
    loadState(serialize());
    o.load = mapId() === m && OB[K(x + 3, y + 5)] === O.DOOR && OB[K(x + 5, y + 1)] === O.HM_BOX_WOOD && S.cont[K(x + 5, y + 1)].items.some(i => i.id === 'bread' && i.n === 3) && OB[K(x + 1, y + 1)] === O.HM_BED_OLD;
    gotoMap('wild', 56, 43); o.wild = OB[K(x + 3, y + 5)] !== O.DOOR || ZN[K(x + 2, y + 2)] !== BIDX.home_t_small; T8.go(m);
    o.back = OB[K(x + 5, y + 1)] === O.HM_BOX_WOOD && S.cont[K(x + 5, y + 1)].items.length === 1;
    o.wm = wmMarks(m).some(q => q.t === '家');
    T8.drop('t_small'); gotoMap('wild', 56, 43); return o;
  }, OUT);
  ok(r.at, `${OUT} 找不到放小屋的空地`);
  if (r.at) { ok(r.built, '別張圖的小屋沒蓋上去'); ok(r.buy === '' && r.door && r.walk && r.cells === 20, '別張圖的小屋買不了或走不進去：' + JSON.stringify(r));
    ok(r.box === '' && r.load, '別張圖的小屋存讀檔後家具或箱裡的東西不見了'); ok(r.wild && r.back, '別張圖的小屋換圖再回來不對'); ok(r.wm, '天下圖沒標別張圖的家'); }
  r = await ev((m) => {
    const o = {}; newGame(); closePanel(); P.gold = 5000; T8.go(m); let at = T8.free(15, 12, 7); o.map = m;
    if (!at) { gotoMap('wild', 56, 43); P.x = 83; P.y = 50; at = T8.free(15, 12, 7); o.map = 'wild'; } o.at = at; if (!at) return o;
    const [x, y] = at, mm = o.map, s = homeAdd({ id: 't_big', map: mm, place: '測試', tier: 'big', x, y, fields: [[2, 9], [3, 9]] });
    gotoMap(mm === 'wild' ? m : 'wild', 56, 43); T8.go(mm === 'wild' ? 'xikou' : m); if (mm === 'wild') gotoMap('wild', s.sign[0], s.sign[1] + 1); else T8.go(m);
    const W = (i, j) => OB[K(x + i, y + j)];
    o.walls = W(0, 0) === O.WALL_S && W(5, 1) === O.WALL_S && W(5, 3) === 0 && W(9, 3) === 0 && W(9, 5) === O.WALL_S && W(0, 9) === O.FENCE && W(14, 10) === O.FENCE && W(4, 11) === O.FENCE;
    o.shut = W(7, 7) === O.HM_SHUT && W(7, 11) === O.HM_SHUT && s.sign.join() === [x + 5, y + 12].join() && OB[K(...s.sign)] === O.HM_SIGN;
    o.yard = homeCells(s, 'yard').length; o.inn = homeCells(s, 'in').length;
    P.x = s.sign[0]; P.y = s.sign[1] + 1; o.buy = homeBuy('t_big'); o.doors = W(7, 7) === O.DOOR && W(7, 11) === O.DOOR;
    o.unreach = homeCells(s).filter(([a, b]) => !findPath(null, P.x, P.y, a, b, MW * MH)).length;
    o.inonly = homeWhy(s, HOME_FURN.table, x + 4, y + 9, 0); o.rugYard = homeWhy(s, HOME_FURN.rug, x + 10, y + 9, 0); o.field = homeWhy(s, HOME_FURN.rug, x + 2, y + 9, 0);
    o.gateBlock = homeWhy(s, HOME_FURN.rug, x + 7, y + 8, 0) === '' && homeWhy(s, Object.assign({}, HOME_FURN.table, { where: 'any' }), x + 7, y + 8, 0);
    o.room3 = homePlace('t_big', 'bed_wood', x + 11, y + 1, 0, 'buy');
    T8.drop('t_big'); gotoMap('wild', 56, 43); return o;
  }, OUT);
  ok(r.at, '找不到放大宅的空地');
  if (r.at) { ok(r.walls && r.shut, `大宅（${r.map}）的牆、隔牆門洞、院子柵欄、院門或木牌不對：` + JSON.stringify(r));
    ok(r.inn === 68 && r.yard === 37, '大宅的格數不對（屋裡 68、院子扣兩格田 37）：' + r.inn + '/' + r.yard);
    ok(r.buy === '' && r.doors && r.unreach === 0, '大宅買了門沒開，或有走不到的格子：' + r.unreach);
    ok(r.inonly === '只能放屋裡' && r.rugYard === '' && r.field === '超出屋子' && r.gateBlock === '擋門' && r.room3 === '', '大宅院子的規則不對：' + JSON.stringify(r)); }

  ok(!errs.length, '頁面錯誤：' + errs.slice(0, 3).join(' | '));
  await b.close();
  if (fail.length) { console.log('FAIL\n' + fail.join('\n')); process.exit(1); }
  console.log('home ok');
})();
