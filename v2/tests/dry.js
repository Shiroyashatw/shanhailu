// V2-SG 風乾：搭（柴、上限、鎮上不行、拆）、掛（面板六格、抹鹽一份抹兩份）、各種天氣的進度、發霉與生蛆（固定亂數）、被偷吃、守著營火不會、引狼、
// 收下（乾的、沒乾的、霉的）、乾貨能吃能賣能下鍋能當餌、霉的能漚肥、菜園的架子、溪口村的架子、存讀檔、不在場補跑、提示列、說明與教的人。用法：node v2/tests/dry.js
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch(), errs = [], fail = [], ok = (c, m) => { if (!c) fail.push(m); };
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForTimeout(500);
  const ev = (f, a) => p.evaluate(f, a);
  const setup = () => ev(() => {
    window.T = {
      wx: 'clear',
      at(s, dos, h) { S.t = (s * 30 + dos - 1) * 1440 + (h === undefined ? 8 : h) * 60; dryS().h = Math.floor(S.t / 60); },
      hours(n) { S.t += n * 60; dryTick(); },
      spot() {
        const free = (x, y) => { const k = K(x, y); return inb(x, y) && !OB[k] && passable(x, y) && !ROAD[k] && !inTown(x, y) && BIN[k] < 0 && ZN[k] < 0 && GR[k] !== G.FIELD && !NODE_AT[k] && !entAt(x, y); };
        for (let y = 20; y < MH - 5; y++) for (let x = 20; x < MW - 5; x++) if (free(x, y) && free(x + 1, y) && free(x + 2, y) && free(x + 3, y) && !S.ents.some(e => !e.dead && mdist(e, { x, y }) < 12)) return [x, y];
      },
      rack(o) { const r = Object.assign({ m: mapId(), x: 0, y: 0, own: 'wild', slots: [], news: [] }, o); dryS().racks.push(r); drySync(); return r; },
      slot(id, o) { return Object.assign({ id, salt: 0, p: 0, w: 0, st: '' }, o); },
      logs(n) { return S.log.slice(-(n || 6)).map(l => l.t).join(' / '); }
    };
    SHL_TIME.weatherHere = () => T.wx;
  });
  await setup();
  const fresh = () => ev(() => { newGame(); closePanel(); dryRnd = () => 0.99; T.wx = 'clear'; window.WX_FORCE = null; P.gold = 500; S.ents = S.ents.filter(e => e.k !== 'mon'); });

  // 1. 搭：沒柴說缺柴；柴 3 根、30 分鐘、立在面前；最多兩座；鎮上不行；空的撞上去能拆（柴拿回 2 根）
  await fresh();
  let r = await ev(() => {
    const out = {}, [x, y] = T.spot(); P.x = x; P.y = y; P.face = [1, 0]; P.fx = 1;
    P.inv = P.inv.filter(it => it.id !== 'wood' && it.id !== 'wood_wet');
    out.optNo = dryOpt(); out.noWood = dryBuild(); out.noLog = T.logs(1);
    addItem('wood', 7); const t0 = S.t; dryBuild();
    out.mins = S.t - t0; out.ob = OB[K(x + 1, y)] === O.DRY_RACK; out.wood = countItem('wood'); out.n = dryS().racks.filter(q => q.own === 'wild').length;
    P.x = x + 2; dryBuild(); out.n2 = dryS().racks.filter(q => q.own === 'wild').length;
    P.x = x + 3; out.third = dryBuildWhy();
    const tw = MAPS[mapId()].town.rect; P.x = tw[0] + 2; P.y = tw[1] + 2; out.town = dryBuildWhy();
    P.x = x; P.y = y; const r0 = dryAt(mapId(), x + 1, y); out.hint = objHint(K(x + 1, y));
    out.camp = (() => { campMenu(); const h = document.querySelector('.panel').innerHTML; closePanel(); return /搭曬架/.test(h); })();
    const w0 = countItem('wood'); dryPanel(r0); out.down = /拆掉/.test(document.querySelector('.panel').innerHTML); PANEL.on.down.call(PANEL);
    out.back = countItem('wood') - w0; out.gone = OB[K(x + 1, y)] !== O.DRY_RACK && !dryAt(mapId(), x + 1, y);
    return out;
  });
  ok(/缺柴/.test(r.optNo) && /disabled/.test(r.optNo), '沒柴的選項沒寫缺柴：' + r.optNo); ok(r.noWood === false && /缺柴/.test(r.noLog), '沒柴也搭得起來：' + r.noLog);
  ok(r.mins >= 30 && r.mins < 34, '搭架子沒花 30 分：' + r.mins); ok(r.ob, '曬架沒立在面前那一格'); ok(r.wood === 4, '沒用掉 3 根柴：' + r.wood); ok(r.n === 1 && r.n2 === 2, '搭不出兩座：' + r.n + ',' + r.n2);
  ok(/兩座|2 座/.test(r.third), '第三座沒擋：' + r.third); ok(/鎮上/.test(r.town), '鎮上沒擋：' + r.town);
  ok(r.hint && /空的/.test(r.hint.act) && !r.hint.off, '空架子的提示不對：' + JSON.stringify(r.hint)); ok(r.camp, '露宿選單沒有「搭曬架」');
  ok(r.down && r.back === 2 && r.gone, '拆不掉或柴沒拿回 2 根：' + r.back);

  // 2. 掛：面板左邊是能掛的、右邊六格；抹鹽一份抹兩份；掛滿了不能再掛；提示列「3/6・最快再…」
  await fresh();
  r = await ev(() => {
    const out = {}, [x, y] = T.spot(); P.x = x; P.y = y; T.at(0, 2);
    const rk = T.rack({ x: x + 1, y });
    P.inv = P.inv.filter(it => !DRY_IN[it.id] && it.id !== 'salt');
    addItem('meat', 3); addItem('river_fish', 2); addItem('fish_carp', 1); addItem('salt', 1); addItem('bread', 1);
    ODEF[O.DRY_RACK].use(x + 1, y);
    const left = () => document.querySelectorAll('.dryp .g2 section:first-child .gc:not(.none)').length;
    out.left = left(); out.cells = document.querySelectorAll('.dryp .g2 section:last-child .gc').length;
    PANEL.on.pick.call(PANEL, 'b0'); PANEL.on.hang.call(PANEL); renderPanel();
    PANEL.on.pick.call(PANEL, 'b0'); PANEL.on.salt.call(PANEL); out.salt1 = [countItem('salt'), dryS().sc]; renderPanel();
    PANEL.on.pick.call(PANEL, 'b0'); PANEL.on.salt.call(PANEL); out.salt2 = [countItem('salt'), dryS().sc]; renderPanel();
    out.noSalt = /disabled/.test((PANEL.on.pick.call(PANEL, 'b0'), renderPanel(), document.querySelector('[data-act="salt"]').outerHTML));
    out.cells2 = document.querySelectorAll('.dryp .g2 section:last-child .gc').length;
    out.br = Array.from(document.querySelectorAll('.dryp .g2 section:last-child .gc .br')).map(e => e.textContent).join(',');
    out.mk = document.querySelectorAll('.dryp .g2 section:last-child .gc .mk').length;
    out.hint = objHint(K(x + 1, y)).act; out.bar = (closePanel(), hintText());
    while (dryBag().length && rk.slots.length < 6) dryHang(rk, dryBag()[0], 0);
    out.full = rk.slots.length; dryHang(rk, P.inv.find(it => DRY_IN[it.id]) || { id: 'meat' }, 0); out.fullLog = T.logs(1);
    out.hung = dryS().hung; out.ids = rk.slots.map(s => s.id + (s.salt ? '+' : '')).join(',');
    out.var = DRY_LOOKS[OVAR[K(x + 1, y)] >> 1] === dryLook(rk) && /^(m0s?,){5}f0$|^[mf]0/.test(dryLook(rk)) || dryLook(rk);
    return out;
  });
  ok(r.left === 3, '左邊能掛的格數不對（肉、河魚、鯉三疊，乾餅不算）：' + r.left); ok(r.cells === 6 && r.cells2 === 6, '右邊不是 6 個位子：' + r.cells + ',' + r.cells2);
  ok(r.salt1[0] === 0 && r.salt1[1] === 1 && r.salt2[0] === 0 && r.salt2[1] === 0, '粗鹽沒有一份抹兩份：' + r.salt1 + '/' + r.salt2); ok(r.noSalt, '鹽用完了抹鹽還按得下去');
  ok(r.br === '36,36,36', '右下角不是還要幾個晴時辰：' + r.br); ok(r.mk === 2, '抹鹽的沒標記：' + r.mk);
  ok(/^3\/6・最快再/.test(r.hint) && /曬架（3\/6・最快再/.test(r.bar), '提示列不對：' + r.hint + ' | ' + r.bar);
  ok(r.full === 6 && /滿/.test(r.fullLog), '掛滿了還能掛：' + r.full + ' ' + r.fullLog); ok(r.hung === 6, '掛過的份數沒記：' + r.hung);
  ok(r.var === true, '掛滿的架子圖不對：' + r.var);

  // 3. 天氣：晴 1、陰 0.5、雨雪霧 0、夜裡 ×0.5、有風 ×1.25、冬天晴冷 ×1.2；肉 36 個晴時辰、魚 24；熟練 25 快一成
  await fresh();
  r = await ev(() => {
    const out = {}, noon = (s) => (s * 30 + 1) * 1440 + 12 * 60, night = (1 * 1440) + 1 * 60;
    for (const w of ['clear', 'overcast', 'rain', 'snow', 'fog', 'downpour']) { T.wx = w; out[w] = dryRate('wild', noon(0)); }
    T.wx = 'clear'; out.night = dryRate('wild', night); out.winter = dryRate('wild', noon(3)); out.winterCloud = (T.wx = 'overcast', dryRate('wild', noon(3)));
    T.wx = 'clear'; window.WX_FORCE = { wind: 1 }; out.wind = dryRate('wild', noon(0)); window.WX_FORCE = null;
    out.need = [dryNeedH(T.slot('meat')), dryNeedH(T.slot('fish_carp'))]; P.prof.peng.lv = 25; out.need25 = dryNeedH(T.slot('meat')); P.prof.peng.lv = 0;
    // 晴天白天 24 個時辰：魚乾了、肉還沒；陰天一樣的時間只曬一半
    T.at(0, 2, 6); const rk = T.rack({ x: 3, y: 3, m: 'guandao' }); rk.slots.push(T.slot('river_fish'), T.slot('meat'));
    const PH0 = SHL_TIME.phaseOf; SHL_TIME.phaseOf = () => 'day'; T.hours(24);
    out.day = rk.slots.map(s => s.st + ':' + s.p).join(',');
    const rk2 = T.rack({ x: 4, y: 3, m: 'guandao' }); rk2.slots.push(T.slot('river_fish')); T.wx = 'overcast'; T.hours(24); out.cloud = rk2.slots[0].p;
    T.wx = 'rain'; const p0 = rk2.slots[0].p; T.hours(5); out.rain = rk2.slots[0].p - p0; SHL_TIME.phaseOf = PH0;
    return out;
  });
  ok(r.clear === 1 && r.overcast === 0.5 && r.rain === 0 && r.snow === 0 && r.fog === 0 && r.downpour === 0, '天氣倍率不對：' + JSON.stringify(r));
  ok(r.night === 0.5, '夜裡沒減半：' + r.night); ok(Math.abs(r.winter - 1.2) < 1e-9 && r.winterCloud === 0.5, '冬天晴冷不是 ×1.2：' + r.winter + ',' + r.winterCloud); ok(r.wind === 1.25, '有風不是 ×1.25：' + r.wind);
  ok(r.need[0] === 36 && r.need[1] === 24 && Math.abs(r.need25 - 32.4) < 1e-9, '要幾個晴時辰不對：' + r.need + ',' + r.need25);
  ok(r.day === 'dry:24,:24', '晴天 24 時辰的進度不對：' + r.day); ok(r.cloud === 12, '陰天沒減半：' + r.cloud); ok(r.rain === 0, '下雨還在乾：' + r.rain);

  // 4. 受潮發霉：淋過雨的隔天清晨 15%（固定亂數）；抹鹽的不霉；乾了的不霉。日誌說清楚
  await fresh();
  r = await ev(() => {
    const out = {}, [x, y] = T.spot(); P.x = x; P.y = y; T.at(0, 2, 8);
    DRYC.steal.wild = 0; DRYC.wolf = 0;
    const rk = T.rack({ x: x + 1, y }); rk.slots.push(T.slot('meat'), T.slot('meat', { salt: 1 }), T.slot('fish_small', { st: 'dry', p: 30 }));
    T.wx = 'rain'; T.hours(3); T.wx = 'clear'; dryRnd = () => 0.1;   // 0.1 < 15%
    T.hours(22); out.st = rk.slots.map(s => s.st).join(','); out.log = T.logs(4);
    out.var = /^mx,m\ds,f3$/.test(DRY_LOOKS[OVAR[K(x + 1, y)] >> 1]) || OVAR[K(x + 1, y)] + ':' + DRY_LOOKS[OVAR[K(x + 1, y)] >> 1];
    // 沒淋雨的那天：不擲
    rk.slots[0] = T.slot('meat'); T.hours(24); out.dry = rk.slots[0].st;
    // 0.2 > 15%：淋了雨也沒事
    rk.slots[0] = T.slot('meat'); T.wx = 'rain'; T.hours(2); T.wx = 'clear'; dryRnd = () => 0.2; T.hours(24); out.lucky = rk.slots[0].st;
    DRYC.steal.wild = 0.25; DRYC.wolf = 0.1;
    return out;
  });
  ok(r.st === 'mold,,dry', '受潮發霉不對（沒抹鹽的霉、抹鹽的不霉、乾了的不霉）：' + r.st); ok(/【曬架】.*受潮.*發霉/.test(r.log), '發霉沒在日誌說：' + r.log);
  ok(r.var === true, '霉了的圖不對：' + r.var); ok(r.dry === '', '沒淋雨也發霉'); ok(r.lucky === '', '亂數 0.2 也發霉');

  // 5. 夏天生蛆：肉 20%、魚 30%；抹鹽的不會
  await fresh();
  r = await ev(() => {
    const out = {}; T.at(1, 3, 8); DRYC.steal.wild = 0; DRYC.wolf = 0;
    const rk = T.rack({ x: 3, y: 3, m: 'guandao' }); rk.slots.push(T.slot('meat'), T.slot('fish_small'), T.slot('meat', { salt: 1 }), T.slot('fish_small', { salt: 1 }));
    dryRnd = () => 0.25; T.hours(23); out.a = rk.slots.map(s => s.st).join(',');   // 0.25：肉（20%）不生、魚（30%）生
    rk.slots[0] = T.slot('meat'); dryRnd = () => 0.1; T.hours(24); out.b = rk.slots.map(s => s.st).join(',');
    out.news = rk.news.map(n => n[0]).join(' / ');
    DRYC.steal.wild = 0.25; DRYC.wolf = 0.1;
    return out;
  });
  ok(r.a === ',mold,,', '夏天魚三成生蛆不對：' + r.a); ok(/^mold,mold,(dry)?,(dry)?$/.test(r.b), '夏天肉兩成生蛆、抹鹽的不生不對：' + r.b); ok(/生了蛆/.test(r.news), '生蛆沒記下要說的事：' + r.news);

  // 6. 夜裡被叼走（野外 25%、菜園 5%）；你在 3 格內守著營火就不會；掛著肉的架子引狼
  await fresh();
  r = await ev(() => {
    const out = {}, [x, y] = T.spot(); P.x = x; P.y = y; T.at(0, 2, 20);
    const rk = T.rack({ x: x + 1, y }); rk.slots.push(T.slot('meat'), T.slot('meat'), T.slot('fish_small'));
    dryRnd = () => 0.05; const n0 = S.ents.length; T.hours(8);
    out.left = rk.slots.length; out.wolf = S.ents.slice(n0).filter(e => e.mon === 'wolf' && e.smell).length; out.log = T.logs(4);
    // 守著：營火在身邊、人在架子旁
    rk.slots = [T.slot('meat'), T.slot('meat')]; S.fires = [{ x: x, y: y - 1, until: S.t + 24 * 60 }]; fireSync();
    T.hours(24); out.guard = rk.slots.length;
    // 菜園的架子 5%：亂數 0.1 不會
    const fr = dryS().racks.find(q => q.own === 'farm'); fr.slots = [T.slot('meat')]; dryRnd = () => 0.1; S.fires = []; T.hours(24); out.farm = fr.slots.length;
    dryRnd = () => 0.04; T.hours(24); out.farm2 = fr.slots.length;
    return out;
  });
  ok(r.left === 2, '野外的架子夜裡沒被叼走一份：' + r.left); ok(r.wolf === 1, '掛著肉的架子沒引狼：' + r.wolf); ok(/叼走了/.test(r.log) && /狼聞著肉味/.test(r.log), '被叼、引狼沒在日誌說：' + r.log);
  ok(r.guard === 2, '守著營火還被叼走：' + r.guard); ok(r.farm === 1 && r.farm2 === 0, '菜園的架子被叼機率不對：' + r.farm + ',' + r.farm2);

  // 7. 收下：魚乾（鯉 2 份）、臘肉、冬臘肉、鹹魚、肉乾；沒乾的收回原樣；霉的拿下來是霉肉；收乾貨烹食 +1
  await fresh();
  r = await ev(() => {
    const out = {}, [x, y] = T.spot(); P.x = x; P.y = y;
    const rk = T.rack({ x: x + 1, y }); P.inv = P.inv.filter(it => !DRY_IN[it.id]);
    rk.slots.push(T.slot('fish_carp', { st: 'dry' }), T.slot('meat', { st: 'dry', salt: 1 }), T.slot('meat', { st: 'dry', salt: 1, w: 1 }), T.slot('fish_eel', { st: 'dry', salt: 1 }), T.slot('meat', { st: 'dry' }), T.slot('meat', { p: 5 }));
    const xp0 = P.prof.peng.lv * 1e4 + P.prof.peng.xp;
    dryPanel(rk); PANEL.on.all.call(PANEL);
    out.got = ['dry_fish', 'dry_larou', 'dry_larou_w', 'dry_salted', 'dry_jerky'].map(id => countItem(id)).join(',');
    out.xp = P.prof.peng.lv * 1e4 + P.prof.peng.xp - xp0; out.left = rk.slots.length;
    PANEL.on.pick.call(PANEL, 's0'); PANEL.on.take.call(PANEL); out.raw = countItem('meat');
    rk.slots.push(T.slot('fish_small', { st: 'mold' })); dryTake(rk, 0); out.mold = countItem('mold_fish'); closePanel();
    out.gotN = dryS().got;
    return out;
  });
  ok(r.got === '2,1,1,2,1', '收下來的乾貨不對（魚乾 2、臘肉 1、冬臘肉 1、鹹魚 2、肉乾 1）：' + r.got); ok(r.xp > 0, '收乾貨烹食沒長'); ok(r.left === 1, '沒乾的被一起收了');
  ok(r.raw === 1, '沒乾的沒收回原樣'); ok(r.mold === 1, '霉的沒拿下來'); ok(r.gotN === 5, '收過幾份沒記：' + r.gotN);

  // 8. 乾貨：能吃、飽食重量行情照表；魚販、天星、客棧收，霉的不收；味性表、兩道菜；魚乾與霉的當餌（腥餌）；霉的埋進田裡漚肥
  await fresh();
  r = await ev(() => {
    const out = {};
    out.stat = ['dry_jerky', 'dry_larou', 'dry_fish', 'dry_salted'].map(id => [ITEMS[id].sat, ITEMS[id].w, ITEMS[id].v].join('/')).join(' ');
    addItem('dry_jerky', 1); const s0 = P.sat = 20; useItem(P.inv.findIndex(it => it.id === 'dry_jerky')); out.eat = P.sat - s0;
    const vend = (sh) => S.ents.find(e => e.k === 'npc' && DEF[e.def].shop === sh) || { k: 'npc', def: Object.keys(DEF).find(d => DEF[d].shop === sh) };
    out.sell = ['hy_fish', 'hy_market', 'hy_inn'].map(sh => buysMult(sh, { id: 'dry_salted' }) > 0).join(',');
    out.mold = ['hy_fish', 'hy_market', 'hy_inn'].map(sh => buysMult(sh, { id: 'mold_meat' })).join(',');
    out.stock = SHOPS.hy_fish.stock.some(s => s[0] === 'dry_fish');
    out.mats = ['dry_jerky', 'dry_larou', 'dry_larou_w', 'dry_fish', 'dry_salted'].every(id => CK.peng.mats[id]) && CK.peng.mats.dry_larou_w.some(m => m[0] === 'nuan');
    const R1 = CK.peng.recipes.find(x => x.id === 'r_ck_larice'), R2 = CK.peng.recipes.find(x => x.id === 'r_ck_xianyu');
    out.dish = !!(R1 && R2 && ITEMS.r_ck_larice && ITEMS.r_ck_xianyu);
    out.miss = craftMisses('peng', R2, {}, { dry_salted: 1, radish: 1 }, null).includes('items') + ',' + craftMisses('peng', R2, {}, { dry_salted: 1, ginger: 1 }, null).includes('items');
    P.inv = P.inv.filter(it => !['worm', 'bait_meat'].includes(it.id)); addItem('dry_fish', 1); out.bait1 = fishBaitId(); addItem('worm', 1); out.bait2 = fishBaitId(); addItem('mold_meat', 1); out.bait3 = fishBaitId();
    out.big = FISH_BIG_BAIT.has('dry_fish') && FISH_BIG_BAIT.has('mold_meat') && !FISH_BIG_BAIT.has('worm');
    // 漚肥：站在田邊從背包用
    const pl = { m: mapId(), x: 40, y: 30, own: 'wild', till: 1, crop: 'ye_cai', st: 'grow', grow: 1, dry: 0, wn: 0, rd: 0, bug: 0, bugH: 0, picked: 0, re: 0, fz: null };
    fmS().plots.push(pl); P.x = 40; P.y = 31; P.face = [0, -1];
    toolUse(P.inv.findIndex(it => it.id === 'mold_meat')); out.fz = pl.fz + ',' + countItem('mold_meat');
    return out;
  });
  ok(r.stat === '28/0.5/6 34/0.5/11 20/0.3/4 24/0.3/7', '乾貨的飽食／重量／行情不對：' + r.stat); ok(r.eat > 27 && r.eat <= 28, '肉乾吃了不是飽 28：' + r.eat);
  ok(r.sell === 'true,true,true', '魚販、天星、客棧沒都收：' + r.sell); ok(r.mold === '0,0,0', '霉的有人收：' + r.mold); ok(r.stock, '魚販架上沒有魚乾');
  ok(r.mats, '乾貨沒進味性表（或冬臘肉沒有暖）'); ok(r.dish, '兩道菜沒加'); ok(r.miss === 'false,true', '鹹魚燉蘿蔔的指定料不對：' + r.miss);
  ok(r.bait1 === 'dry_fish' && r.bait2 === 'worm' && r.bait3 === 'mold_meat' && r.big, '餌的順序或腥餌不對：' + [r.bait1, r.bait2, r.bait3]);
  ok(r.fz === 'dregs,0', '霉的沒漚肥：' + r.fz);

  // 9. 菜園的架子：沒租田用不了（提示寫缺）、租了能掛；溪口村的架子看得到
  await fresh();
  r = await ev(() => {
    const out = {}, [fx, fy] = DRYC.farm; P.x = fx; P.y = fy + 1;
    out.ob = OB[K(fx, fy)] === O.DRY_RACK; const h = objHint(K(fx, fy)); out.need = h.need; out.off = h.off;
    fmS().plots.push({ m: 'wild', x: 90, y: 54, own: 'rent', site: 'nan', rent: 99, till: 0, crop: null });
    const h2 = objHint(K(fx, fy)); out.need2 = h2.need; ODEF[O.DRY_RACK].use(fx, fy); out.panel = !!(PANEL && document.querySelector('.dryp'));
    out.place = /南門菜地/.test(document.querySelector('.panel h2').textContent); closePanel();
    gotoMap('xikou', XK_ENTRY[0], XK_ENTRY[1]); const k = K(...DRYC.show); out.show = OB[k] === O.DRY_SHOW; out.showHint = objHint(k).act;
    return out;
  });
  ok(r.ob, '南門菜地沒有曬架'); ok(/租田/.test(r.need) && r.off, '沒租田的菜園架子沒說缺什麼：' + r.need); ok(!r.need2 && r.panel && r.place, '租了田還用不了菜園的架子');
  ok(r.show && r.showHint, '溪口村獵戶屋旁沒有曬架');

  // 10. 存讀檔；不在場補跑（人在別張圖，日子照算，回去才說）
  await fresh();
  r = await ev(() => {
    const out = {}, [x, y] = T.spot(); P.x = x; P.y = y; T.at(0, 2, 8);
    const rk = T.rack({ x: x + 1, y }); rk.slots.push(T.slot('fish_small', { salt: 1 }), T.slot('meat', { p: 3 }));
    save(); const raw = localStorage.getItem(SAVE_KEY); newGame(); out.cleared = OB[K(x + 1, y)] !== O.DRY_RACK;
    out.load = loadState(raw); const r2 = dryAt(mapId(), x + 1, y);
    out.back = !!r2 && r2.slots.length === 2 && r2.slots[0].salt === 1 && r2.slots[1].p === 3 && OB[K(x + 1, y)] === O.DRY_RACK;
    // 舊存檔：沒有 S.dry
    const o = JSON.parse(raw); delete o.dry; out.old = loadState(JSON.stringify(o)) && !!dryS().racks.find(q => q.own === 'farm');
    loadState(raw); const r3 = dryAt('wild', x + 1, y);
    gotoMap('guandao'); const n0 = S.log.length; T.hours(48); out.away = r3.slots.map(s => s.st).join(','); out.quiet = !S.log.slice(n0).some(l => /【曬架】/.test(l.t));
    gotoMap('wild', x, y); T.hours(1); out.told = S.log.slice(n0).some(l => /【曬架】.*曬乾了/.test(l.t));
    return out;
  });
  ok(r.cleared && r.load && r.back, '存讀檔後架子或架上的東西不對'); ok(r.old, '舊存檔讀不了');
  ok(r.away === 'dry,dry', '人不在那張圖沒照曬：' + r.away); ok(r.quiet && r.told, '不在場的事沒等回到那張圖才說');

  // 12.（V2-UB）架上分得出肉、魚：照實際晾的東西畫；曬得越久越深；霉的發綠；混著晾就混著畫；滑鼠說明寫種類
  await fresh();
  r = await ev(() => {
    const out = {}, [x, y] = T.spot(); P.x = x; P.y = y + 1;
    const rk = T.rack({ x, y }), look = () => DRY_LOOKS[OVAR[K(x, y)] >> 1], spr = () => OBJSPR[O.DRY_RACK].v[OVAR[K(x, y)]][0];
    const px = (c) => c.getContext('2d').getImageData(0, 0, 20, 24).data, diff = (a, b) => { const A = px(a), B = px(b); let n = 0; for (let i = 0; i < A.length; i += 4) if (Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]) > 60) n++; return n; };
    rk.slots = [T.slot('meat'), T.slot('meat'), T.slot('meat')]; drySync(); out.meat = look(); const sm = spr();
    rk.slots = [T.slot('river_fish'), T.slot('fish_carp'), T.slot('fish_small')]; drySync(); out.fish = look(); const sf = spr();
    out.mf = diff(sm, sf);
    rk.slots = [T.slot('meat'), T.slot('river_fish', { p: 12 }), T.slot('meat', { st: 'dry', salt: 1 }), T.slot('fish_carp', { st: 'mold' })]; drySync(); out.mix = look();
    out.hint = objHint(K(x, y)).act; out.tip = tipText(x, y);
    // 一份的顏色：鮮 → 乾透越來越暗；霉的綠比紅多
    const lum = (k) => { const [c, g] = mkc(8, 12); dryHangArt(g, 2, 2, k); const d = g.getImageData(0, 0, 8, 12).data; let s = 0, n = 0, gr = 0, rd = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] && d[i] + d[i + 1] + d[i + 2] > 120) { s += d[i] + d[i + 1] + d[i + 2]; gr += d[i + 1]; rd += d[i]; n++; } return [s / n, gr / n, rd / n]; };
    out.lumM = ['m0', 'm1', 'm2', 'm3'].map(k => Math.round(lum(k)[0])); out.lumF = ['f0', 'f1', 'f2', 'f3'].map(k => Math.round(lum(k)[0]));
    const mold = lum('mx'); out.mold = mold[1] > mold[2];
    // 曬到七成：階段跟著進度走
    rk.slots = [T.slot('meat', { p: 25 })]; drySync(); out.p25 = look();
    out.show = OBJSPR[O.DRY_SHOW].v[0][0].width === 20;
    return out;
  });
  ok(r.meat === 'm0,m0,m0' && r.fish === 'f0,f0,f0', '肉、魚的樣子不對：' + r.meat + ' | ' + r.fish); ok(r.mf >= 20, '掛肉跟掛魚的圖只差 ' + r.mf + ' 點');
  ok(r.mix === 'm0,f1,m3s,fx', '混著晾的樣子不對：' + r.mix); ok(r.p25 === 'm2', '曬到七成的階段不對：' + r.p25);
  ok(r.lumM.every((v, i) => !i || v < r.lumM[i - 1]) && r.lumF.every((v, i) => !i || v < r.lumF[i - 1]), '曬得越久沒越深：肉 ' + r.lumM + '／魚 ' + r.lumF);
  ok(r.mold, '霉的不發綠'); ok(/肉 2、魚 2/.test(r.hint) && /肉 2、魚 2/.test(r.tip), '說明沒寫掛的種類：' + r.hint); ok(r.show, '獵戶的曬架沒圖');

  // 11. 說明頁、教的人
  r = await ev(() => ({ page: helpPages().some(q => q[0] === '風乾'), lead: !!HELP_LEAD['風乾'], grp: HELP_GROUP[1].includes('風乾'), teach: TEACH.m_dry.who === 'stall_fish' && GDATA.WAYS.m_dry.kind === 'mech', price: dryPriceMult() }));
  ok(r.page && r.lead && r.grp, '說明頁「風乾」沒加'); ok(r.teach, '魚販沒教風乾'); ok(r.price === 1, 'dryPriceMult 預設不是 1');

  ok(!errs.length, 'console 有錯：' + errs.slice(0, 3).join(' | '));
  await b.close();
  if (fail.length) { console.log('FAIL\n' + fail.join('\n')); process.exit(1); }
  console.log('dry: OK');
})();
