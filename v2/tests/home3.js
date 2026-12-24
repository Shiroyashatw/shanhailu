// 第 48 批 8U 家宅第二輪：牆面地板（真按鍵試看、換上、換回、存讀檔、舊存檔）；熟人上門（只有成年熟人、同一個人走過來走回去、你不在不來、壞天氣不來、一週兩次、評語對得上家具）；
// 舒適新級與白天的好處；賣房（折價、擋住的理由、家具三種去處、再確認一次、門關回去）；水井。SHOTS=資料夾 會順便存幾張圖。用法：node v2/tests/home3.js
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch(), errs = [], fail = [], ok = (c, m) => { if (!c) fail.push(m); };
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForFunction(() => typeof HM_ED !== 'undefined' && typeof newGame === 'function');
  const ev = (f, a) => p.evaluate(f, a), key = async (k, n) => { for (let i = 0; i < (n || 1); i++) await p.keyboard.press(k); };
  const shot = async (n) => { if (process.env.SHOTS) { await p.waitForTimeout(500); await p.screenshot({ path: process.env.SHOTS + '/' + n + '.png' }); } };
  await ev(() => {
    // 灰窯鎮的中宅，早上十點，人在屋裡
    window.XT = { fresh() { newGame(); closePanel(); headClose(); SHL_TIME.weatherHere = () => 'clear'; S.t = 600; P.gold = 20000; P.x = 54; P.y = 44; homeBuy('hy'); P.x = 52; P.y = 40; UI.refresh(); },
      put(L) { return L.map(([id, x, y, r]) => homePlace('hy', id, x, y, r || 0, 'buy')).join(''); } };
  });

  // 1. 牆面地板：真按鍵。挑著就試看、Esc 換回來不收錢；Enter 才收錢；存檔只多兩個代號
  await ev(() => XT.fresh()); let r;
  await key('KeyP'); await p.click('#hmbar [data-hm="p5"]');
  r = await ev(() => ({ n: hmList().length, w: hmList().filter(id => HOME_FURN[id].skin === 'wl').length, bar: (() => { const a = $('hmbar').getBoundingClientRect(); return [...$('bar').querySelectorAll('button')].filter(e => e.offsetWidth && e.getBoundingClientRect().left < a.right).length; })(), tx: $('hmbar').querySelector('.hm-lv').textContent }));
  ok(r.n === 12 && r.w === 6, '「牆地」不是各六款：' + JSON.stringify(r)); ok(r.bar === 0, '佈置那一排壓到右下的鈕：' + r.bar); ok(/差 \d+ 分/.test(r.tx), '看不到離下一級差多少：' + r.tx);
  await key('KeyE', 2); r = await ev(() => ({ st: homeStyleAt(52, 35).xu, out: homeStyleAt(52, 42).xu, g: P.gold, save: 'wl' in homeRec('hy') })); ok(r.st === 1 && r.out === undefined && r.g === 20000 - 900 && !r.save, '挑著青竹牆沒先換給你看（只換屋裡），或還沒按就收錢：' + JSON.stringify(r));
  await key('Escape'); ok(await ev(() => homeStyleAt(52, 35).xu === undefined), '放下手沒換回原本的牆');
  await key('KeyE', 2); await key('Enter'); r = await ev(() => ({ wl: homeRec('hy').wl, g: P.gold, c: homeComfort('hy'), msg: HM_ED.msg, again: hmWhyNow() })); ok(r.wl === 'xw_bamboo' && r.g === 19000 && r.c === 4 && /換成青竹牆/.test(r.msg) && /就是這一款/.test(r.again), '換牆不對：' + JSON.stringify(r));
  await key('KeyE', 8); r = await ev(() => ({ id: hmSelDef().id, gr: GR[K(52, 38)], tried: GROUND === XU_TRY })); ok(r.id === 'xf_slate' ? false : r.id === 'xf_mat' && r.tried && r.gr < 440, '試看地板不對（不該動到地圖）：' + JSON.stringify(r));
  await shot('decorate'); await key('Enter');
  r = await ev(() => ({ fl: homeRec('hy').fl, gr: GR[K(52, 38)] === G.XU_F3, yard: GR[K(54, 43)], tried: GROUND === XU_TRY, keys: Object.keys(homeRec('hy')).sort().join() })); ok(r.fl === 'xf_mat' && r.gr && r.yard < 440 && !r.tried && r.keys === 'd,f,fl,st,wl', '換地板不對、或存檔多了別的：' + JSON.stringify(r));
  r = await ev(() => { const z = serialize(); loadState(z); const o = [homeRec('hy').wl, homeRec('hy').fl, GR[K(52, 38)] === G.XU_F3, homeStyleAt(52, 35).xu]; const j = JSON.parse(z), q = JSON.stringify(j); o.push(/xw_bamboo/.test(q)); return o.join(); }); ok(r === 'xw_bamboo,xf_mat,true,1,true', '存讀檔後牆地不一樣：' + r);
  r = await ev(() => { closePanel(); P.x = 52; P.y = 40; const o = [homePlace('hy', 'xw_0', 0, 0, 0, 'buy'), homePlace('hy', 'xf_0', 0, 0, 0, 'buy'), homeRec('hy').wl, homeRec('hy').fl, GR[K(52, 38)] === HOME_STYLE.kiln.floor, homeStyleAt(52, 35).xu, homeShop(HOME_BY.hy).some(D => D.id === 'xw_0')]; P.gold = 5; o.push(homePlace('hy', 'xw_pine', 0, 0, 0, 'buy')); return JSON.stringify(o); });
  ok(r === JSON.stringify(['', '', null, null, true, null, false, '銀兩不夠，差 115 兩']), '換回原本的、或錢不夠不對：' + r);

  // 2. 舊存檔（沒有新欄位）讀得進來、照原樣
  r = await ev(() => { XT.fresh(); const j = JSON.parse(serialize()); const h = (j.S || j).home || {}; delete h.vb; loadState(JSON.stringify(j)); passTime(10, {}); return [homeMine('hy'), homeStyleAt(52, 35).xu, GR[K(52, 38)] === HOME_STYLE.kiln.floor, homeComfort('hy')].join(); }); ok(r === 'true,,true,1', '舊存檔不對：' + r);

  // 3. 評語：至少二十句、每句二十字內、每件指名的家具都在；擺了什麼才說什麼
  r = await ev(() => {
    XT.fresh(); const o = { n: XU_SAY.length, long: XU_SAY.concat(XU_BYE.map(t => [0, t])).filter(([, t]) => typeof t === 'string' && t.length > 20).map(x => x[1]), miss: XU_SAY.filter(([m]) => typeof m === 'string' && !HOME_FURN[m]).map(x => x[0]) };
    const loc = XU_SAY[XU_SAY.length - 1][1]; o.loc = Math.max(...Object.values(HOME_FURN).filter(D => D.local).map(D => loc(D).length));
    o.bare = xuSays(HOME_BY.hy).length; o.put = XT.put([['bed_carve', 52, 36], ['bookshelf', 50, 41], ['xm_wo', 57, 38], ['weapon_rack', 55, 36], ['stove', 57, 41]]);
    const S1 = () => xuSays(HOME_BY.hy).map(x => x[1]).join('|'); o.a = S1();
    homeRec('hy').sh = { '1,6': [{ id: 'x', n: 1 }], '6,1': [{ id: 'saber', n: 1 }] }; o.b = S1(); homeRec('hy').wl = 'xw_pine'; o.c = S1();
    homeRec('hy').f.push([CUP[CUP_IDS[0]].prize.cup, 5, 4, 0]); o.d = S1(); return o;
  });
  ok(r.n >= 20 && !r.long.length && !r.miss.length && r.loc <= 20, '評語太少、太長或對不上家具：' + JSON.stringify(r)); ok(r.bare === 0 && r.put === '', '空屋不該有評語：' + r.bare + r.put);
  ok(/雕花大床/.test(r.a) && /等你把書擺/.test(r.a) && /這窩/.test(r.a) && /灶上/.test(r.a) && !/兵器|牆面/.test(r.a) && /借我一本/.test(r.b) && /這兵器/.test(r.b) && /牆面換過/.test(r.c) && /獎盃/.test(r.d), '評語沒照擺的東西說：' + JSON.stringify([r.a, r.b, r.c, r.d]));

  // 4. 上門：同一個人走過來（屋裡屋外只有一個他）、站好才說、跟他說話再評一樣、時間到走回去
  r = await ev(() => {
    XT.fresh(); XT.put([['bed_carve', 52, 36], ['screen', 54, 36], ['couch', 56, 36], ['table', 50, 38], ['lantern', 57, 41]]); const o = { kids: 0, no: 0 };
    for (const e of S.ents) if (e.k === 'npc') e.aff = 0; o.none = xuInvite(HOME_BY.hy);
    for (const e of S.ents) if (e.k === 'npc') { e.aff = 60; const d = DEF[e.def]; if (xuOk(e)) { if (childIs(e)) o.kids++; if (d.guard || d.rl) o.no++; } }
    const e = xuInvite(HOME_BY.hy); if (!e) return o; const v = S.home.v; o.who = e.def; o.from = [e.x, e.y]; o.a0 = anchorOf(DEF[e.def], 10).slice(1, 3).join() === [v.x, v.y].join(); o.far = !homeIn(HOME_BY.hy, e.x, e.y); o.aff = e.aff;
    let jump = 0, x = e.x, y = e.y, dup = 0; for (let i = 0; i < 120 && !v.u; i++) { passTime(2, {}); if (Math.abs(e.x - x) + Math.abs(e.y - y) > 4) jump++; x = e.x; y = e.y; if (S.ents.filter(q => q.def === e.def).length !== 1) dup++; }
    o.jump = jump; o.dup = dup; o.in = homeIn(HOME_BY.hy, e.x, e.y) && !!v.u; o.log = S.log.slice(-4).map(l => l.t).join('/'); o.line = v.l; o.day = S.home.vd.join() === String(day()); o.up = e.aff - o.aff;
    o.reach = homeCells(HOME_BY.hy).filter(([a, b]) => !OB[K(a, b)] && !findPath(null, 56, 42, a, b, 600)).length;
    const c0 = v.c.length; o.talk = talkLine(e); o.more = v.c.length === c0 + 1 && xuSays(HOME_BY.hy).some(q => q[1] === o.talk); return o;
  });
  ok(r.none === null, '不熟也來了'); ok(r.kids === 0 && r.no === 0, '孩子、衛兵也算進去了：' + JSON.stringify(r)); ok(r.who && r.a0 && r.far, '沒有人來，或不是從外面來：' + JSON.stringify(r));
  ok(r.in && r.jump === 0 && r.dup === 0, '沒走進屋、用跳的、或變成兩個人：' + JSON.stringify(r)); ok(r.log && r.log.includes(r.line) && r.day && r.up === 2 && r.reach === 0, '到了沒說話、沒記日子、沒更熟或堵住路：' + JSON.stringify(r)); ok(r.more, '跟他說話沒再評一樣：' + r.talk);
  await ev(() => UI.refresh()); await shot('visit');
  r = await ev((w) => { const e = S.ents.find(q => q.def === w), o = {}; for (let i = 0; i < 25 && S.home.v; i++) passTime(2, {}); o.gone = !S.home.v; for (let i = 0; i < 110; i++) passTime(2, {}); o.out = !homeIn(HOME_BY.hy, e.x, e.y); const a = anchorOf(DEF[w], hour()); o.back = Math.abs(e.x - a[1]) + Math.abs(e.y - a[2]) <= a[3] + 3; o.at = [e.x, e.y, a]; o.log = S.log.some(l => XU_BYE.some(t => l.t.includes(t))); return o; }, r.who);
  ok(r.gone && r.out && r.back && r.log, '沒告辭或沒走回原位：' + JSON.stringify(r));

  // 4b. 附近每個肯來的人都走得到（臨時的人走自己的路，不能挑到）；走不到的不會一直挑
  r = await ev(() => {
    XT.fresh(); XT.put([['bed_carve', 52, 36], ['screen', 54, 36], ['couch', 56, 36]]); for (const e of S.ents) if (e.k === 'npc') e.aff = 60; const Z = serialize(), O0 = xuOk, o = { n: 0, bad: [], temp: S.ents.filter(e => (e.pat || LN_TEMP.test(e.def)) && xuOk(e)).length };
    const ids = S.ents.filter(xuOk).sort((a, b) => mdist(a, P) - mdist(b, P)).slice(0, 8).map(e => e.def);
    for (const id of ids) { loadState(Z); xuOk = (e) => e.def === id; const e = xuInvite(HOME_BY.hy); if (!e) continue; o.n++; for (let i = 0; i < 119 && S.home.v && !S.home.v.u; i++) passTime(2, {}); if (!S.home.v || !S.home.v.u) o.bad.push(id); }
    xuOk = O0; loadState(Z); const e = S.ents.find(xuOk); S.home.v = { d: e.def, s: 'hy', t: S.t - 300, x: 52, y: 38, c: [], n: 0 }; xuTick(); o.skip = !S.home.v && !xuOk(e); return o;
  });
  ok(r.temp === 0 && r.n >= 5 && !r.bad.length && r.skip, '挑到走不到你家的人：' + JSON.stringify(r));

  // 5. 什麼時候會來：你不在不來也不說、夜裡、壞天氣、家裡簡陋不來；一週兩次、同一天不來第二次；人沒到你就出門，他回頭、不留話
  r = await ev(() => {
    const o = {}, setup = () => { XT.fresh(); XT.put([['bed_carve', 52, 36], ['screen', 54, 36], ['couch', 56, 36]]); for (const e of S.ents) if (e.k === 'npc') e.aff = 60; }, I0 = xuInvite; let n = 0; xuInvite = () => { n++; };
    const day8 = () => { n = 0; for (let i = 0; i < 20; i++) { S.t = Math.floor(S.t / 1440) * 1440 + 480 + i * 30; xuTick(); } return n; };
    setup(); o.home = day8(); P.x = 60; P.y = 44; o.away = day8(); P.x = 52; P.y = 40;
    const W0 = SHL_TIME.weatherHere; SHL_TIME.weatherHere = () => 'downpour'; o.rain = day8(); SHL_TIME.weatherHere = W0;
    n = 0; for (let i = 0; i < 20; i++) { S.t = Math.floor(S.t / 1440) * 1440 + 1140 + i * 30; if (hour() < 8 || hour() >= 18) xuTick(); } o.night = n;
    S.home.vd = [day()]; S.t = day() * 1440; S.home.vd = [day()]; o.same = day8(); S.home.vd = [day() - 1, day() - 3]; o.week = day8(); S.home.vd = [day() - 8, day() - 7]; o.week2 = day8();
    homeRec('hy').f = [['bed_old', 1, 1, 0]]; S.home.vd = []; o.poor = day8(); xuInvite = I0;
    setup(); const e = xuInvite(HOME_BY.hy), L = S.log.length; for (let i = 0; i < 4; i++) passTime(2, {}); const had = !!S.home.v && !S.home.v.u; P.x = 60; P.y = 44; passTime(2, {}); o.turn = [had, !S.home.v, !(S.home.vd || []).length, !S.log.slice(L).some(l => l.t.includes(DEF[e.def].n))].join();
    P.x = 52; P.y = 40; const e2 = xuInvite(HOME_BY.hy); passTime(4, {}); loadState(serialize()); o.load = !!S.home.v && S.ents.filter(q => q.def === e2.def).length; return o;
  });
  ok(r.home > 0 && r.week2 > 0, '在家都等不到人：' + JSON.stringify(r)); ok(!r.away && !r.rain && !r.night && !r.same && !r.week && !r.poor, '不該來的時候來了：' + JSON.stringify(r)); ok(r.turn === 'true,true,true,true' && r.load === 1, '你出門他沒回頭、或存讀檔不對：' + JSON.stringify(r));

  // 6. 舒適新級與好處：中宅到雅緻、大宅到福宅；在家失手少、品級好；歇著恢復快；在家的寵物年資跟窩相加
  r = await ev(() => {
    XT.fresh(); const o = {}, C0 = homeComfort; homeComfort = () => 99; o.cap = ['small', 'mid', 'big'].map(t => HOME_N.LV[HOME_TIER[t].cap][0]).join(); o.lv = homeLvName(homeLevel('hy')); o.next = xuNext('hy');
    const plan = (c) => craftPlan(c), mk = () => { const c = craftNew('yao', 'home_hy'); addItem('herb_zx', 20); c.input = { herb_zx: 9 }; return c; }; XT.put([['yao_stove', 57, 36], ['pot', 57, 37]]);
    const good = plan(mk()); homeComfort = () => 1; const poor = plan(mk()); o.ok = [1 - poor.pOk, 1 - good.pOk].map(x => +x.toFixed(3)); o.mut = +(good.st.mut - poor.st.mut).toFixed(3); o.shop = plan(Object.assign(mk(), { place: 'hy_apoth' })).pOk === poor.pOk;
    const sit = () => { P.fat = 60; P.hp = 20; P.sat = 80; rest(1); return [P.fat, P.hp]; }; const a = sit(); homeComfort = () => 99; const b1 = sit(); o.sit = [a[0] - b1[0], b1[1] - a[1]].join();
    P.x = 60; P.y = 44; o.away = sit().join() === a.join(); P.x = 52; P.y = 40;
    const e = pwAdd('dog'); e.ps = 'home'; e.hm = 'hy'; e.xp = 99; e.yd = 0; xmDaily(1); const y1 = e.yd; homeRec('hy').f.push(['xm_wo', 8, 3, 0]); e.yd = 0; xmDaily(1); o.yd = [y1, e.yd].map(x => +x.toFixed(2)).join(); homeComfort = C0; return o;
  });
  ok(r.cap === '舒服,雅緻,福宅' && r.lv === '雅緻' && r.next === 0, '舒適的新級不對：' + JSON.stringify(r)); ok(r.ok[0] > 0 && Math.abs(r.ok[1] - r.ok[0] * .6) < .002 && r.mut === .08 && r.shop, '在家製作沒比較穩：' + JSON.stringify(r));
  ok(r.sit === '6,6' && r.away, '在家歇著沒恢復得快：' + JSON.stringify(r)); ok(r.yd === '1.2,1.7', '寵物年資不是相加：' + r.yd);

  // 7. 水井：只有中宅大宅、一處一口；在家取水不用出門；澆熄身上的火
  r = await ev(() => {
    XT.fresh(); const o = { tier: HOME_FURN.xu_well.tiers.join() }; o.before = xuWell(); o.put = XT.put([['xu_well', 55, 40]]); o.two = homePlace('hy', 'xu_well', 57, 38, 0, 'buy'); P.x = 50; P.y = 41; o.near = fmNearWater(P.x, P.y) && waterHere(); P.x = 60; P.y = 44; o.out = xuWell();
    P.x = 55; P.y = 41; addItem('waterskin', 1); fmS().skin = 0; o.hint = objHint(K(55, 40)).act; interactObj(55, 40); o.skin = fmS().skin; elOn(P, 'fire', P); interactObj(55, 40); o.fire = elHas(P, 'fire');
    const zb = HOME_BY.zb; S.home.s.zb = { d: 1, f: [], st: {} }; o.big = [homeWhy(zb, HOME_FURN.xu_well, zb.x + 2, zb.y + 3, 0), homeCells(zb, 'yard').length > 0]; delete S.home.s.zb; return o;
  });
  ok(r.tier === 'mid,big' && !r.before && r.put === '' && /一口井就夠/.test(r.two) && r.near && !r.out && r.big[0] === '要打在院子裡' && r.big[1], '水井的規矩不對：' + JSON.stringify(r)); ok(/水囊/.test(r.hint) && r.skin === 2 && !r.fire, '水井沒裝水囊或沒澆熄火：' + JSON.stringify(r));

  // 8. 賣房：折價照市面、永遠比買的便宜；擋住的理由；門牌真撞、再確認一次；家具三種去處
  r = await ev(() => {
    XT.fresh(); const s = HOME_BY.hy, o = {}, T = twOf('huiyao'), at = (n) => { T.P = n; return xuPrice(s).p; }; o.pr = [at(0), at(50), at(100)]; T.P = 50; o.none = xuPrice(HOME_BY.hs).m;
    o.in = xuSellWhy('hy'); P.x = 54; P.y = 44; o.free = xuSellWhy('hy'); homeContOf(K(51, 36)).items.push({ id: 'bread', n: 1 }); o.box = xuSell('hy'); S.cont[K(51, 36)].items = [];
    s.keep = '主線要用'; o.keep = xuSell('hy'); delete s.keep; TRK_LEAD.push(() => [{ k: 'lzz', go: { m: 'wild', x: 52, y: 38 } }]); o.quest = xuSell('hy'); TRK_LEAD.pop();
    const e = S.ents.find(q => q.k === 'npc' && !q.follow), q = [e.x, e.y]; e.x = 52; e.y = 39; o.man = xuSell('hy'); [e.x, e.y] = q; o.mine = homeMine('hy');
    P.x = 52; P.y = 40; XT.put([['bed_carve', 52, 36], ['dry_rack', 57, 41], ['pot', 57, 38]]); homeRec('hy').wl = 'xw_pine'; homeRec('hy').st.lamp = 2; const cup = CUP[CUP_IDS[0]].prize.cup; homeRec('hy').st[cup] = 1; o.cup = HOME_FURN[cup].item; P.x = 54; P.y = 44; P.gold = 0; UI.refresh(); return o;
  });
  ok(r.pr.join() === '450,585,675' && Math.abs(r.none - .59) < 1e-9, '折價不對：' + JSON.stringify([r.pr, r.none])); ok(/門外/.test(r.in) && r.free === '' && /先清空/.test(r.box) && r.keep === '主線要用' && /辦完才能賣/.test(r.quest) && /還有人/.test(r.man) && r.mine, '該擋的沒擋住：' + JSON.stringify(r));
  const cupIt = r.cup; await key('ArrowUp'); await p.waitForFunction(() => HEAD && HEAD.kind === 'obj', null, { timeout: 8000 }).catch(() => {}); await shot('sell1'); r = await ev(() => [HEAD && HEAD.title, HEAD && HEAD.opts[0].label].join('|')); ok(/賣掉這處宅子・585 兩/.test(r), '撞門牌沒有賣房那一格：' + r);
  await key('Digit1'); await shot('sell2'); r = await ev(() => [homeMine('hy'), HEAD && HEAD.title, HEAD && HEAD.text, HEAD && HEAD.opts.map(o => o.label).join()].join('|')); ok(/^true\|真的要賣掉/.test(r) && /獎盃你帶走/.test(r) && /確定賣掉/.test(r), '沒有再確認一次：' + r);
  await key('Digit2'); r = await ev((it) => ({ mine: homeMine('hy'), g: P.gold, cup: countItem(it), shut: OB[K(56, 42)] === O.HM_SHUT, sign: OVAR[K(54, 43)], rack: (S.dry ? S.dry.racks : []).filter(q => q.own === 'home').length, pot: (S.farm ? S.farm.plots : []).filter(q => q.own === 'home').length, gr: GR[K(52, 38)] === HOME_STYLE.kiln.floor, bed: OB[K(52, 37)], re: homePrice(HOME_BY.hy).p }), cupIt);
  // 585＋（雕花大床 240＋曬架 50＋盆栽 30＋油燈 15×2 的一半：120＋25＋15＋14）
  ok(!r.mine && r.g === 585 + 174 && r.cup === 1 && r.shut && !r.sign && !r.rack && !r.pot && r.gr && !r.bed, '賣掉之後不對：' + JSON.stringify(r)); ok(r.re > 585, '買回來比賣的便宜');
  r = await ev(() => {
    const o = {}, dy = HOME_BY.dy; XT.fresh(); S.home.s.dy = { d: 1, f: [], st: {} }; XT.put([['bed_carve', 52, 36], ['table', 50, 38]]); homeRec('hy').st.lamp = 1; const e = pwAdd('cat'); e.ps = 'home'; e.hm = 'hy'; e.m = 'wild'; e.x = 52; e.y = 39; P.x = 54; P.y = 44; const g = P.gold;
    o.sell = xuSell('hy'); o.st = JSON.stringify(homeRec('dy').st); o.g = P.gold - g - xuPrice(HOME_BY.hy).p; o.pet = [e.ps, e.hm].join(); o.why = xuSellWhy('dy'); loadState(serialize()); o.load = homeMine('hy') + ',' + homeMine('dy') + ',' + (OB[K(56, 42)] === O.HM_SHUT); return o;
  });
  ok(r.sell === '' && r.st === '{"table":1,"bed_carve":1,"lamp":1}' || /bed_carve":1/.test(r.st) && /table":1/.test(r.st) && /lamp":1/.test(r.st) && !/bed_old/.test(r.st) && r.g === 0, '有別的家，家具沒搬過去：' + JSON.stringify(r)); ok(r.pet === 'home,dy' && /人不在/.test(r.why) && r.load === 'false,true,true', '寵物沒跟著搬、或存讀檔不對：' + JSON.stringify(r));

  ok(!errs.length, '頁面錯誤：' + errs.slice(0, 3).join(' | '));
  await b.close();
  if (fail.length) { console.log('FAIL\n' + fail.join('\n')); process.exit(1); }
  console.log('home3 ok');
})();
