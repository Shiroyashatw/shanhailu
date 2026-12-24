// V2-QC 種田：租田、開荒上限、一整輪（推日子）、沒澆枯死、下雨免澆、熱旱澆兩次、季節不對、霜、蟲害＋薄荷水、野豬＋捕獸夾、被摘、肥、留種、熟練、
// 代澆、租約到期、新作物收購上限、田分頁、存讀檔後田還在且樣子對。用法：node v2/tests/farm.js
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch(), errs = [], fail = [], ok = (c, m) => { if (!c) fail.push(m); };
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForTimeout(500);
  const ev = (f, a) => p.evaluate(f, a);
  // 共用：天氣固定、時間跳到某季某日 07:00、推一天、一畦新的開荒田
  await ev(() => {
    window.T = {
      wx: 'clear',
      at(s, dos) { S.t = (s * 30 + dos - 1) * 1440 + 420; fmS().d = gday(); },
      next(n) { for (let i = 0; i < (n || 1); i++) { S.t += 1440; farmTick(); } },
      rnd(v) { fmRnd = () => v; },
      plot(x, y, o) { const p = Object.assign({ m: mapId(), x, y, own: 'wild', till: 1, crop: null, st: null, grow: 0, dry: 0, wn: 0, rd: 0, bug: 0, bugH: 0, picked: 0, re: 0, fz: null, soy: 0, road: 0, lair: 0 }, o); fmS().plots.push(p); farmSync(); return p; },
      sow(p, c) { addItem(fmSeed(c), 1); P.x = p.x; P.y = p.y + 1; fmSow(p, c); return p.crop === c; },
      logs(n) { return S.log.slice(-(n || 6)).map(l => l.t).join(' / '); }
    };
    SHL_TIME.weatherHere = () => T.wx;
  });
  const fresh = () => ev(() => { newGame(); closePanel(); fmRnd = () => 0.99; T.wx = 'clear'; window.WX_FORCE = null; P.gold = 2000; addItem('waterskin', 1); });

  // 1. 租田：里正（南門菜地 4 畦 12 兩）、老藥農（藥田 3 畦 15 兩，春耕幫過八折）；租滿了就不能再租
  await fresh();
  let r = await ev(() => {
    const out = {}, zhou = S.ents.find(e => e.def === 'np_zhou'); npcSync();
    const nong = S.ents.find(e => e.def === 'ks_laonong');
    out.nong = !!nong; out.opts = WK_TALK.flatMap(f => f(zhou) || []).map(o => o.act);
    const g0 = P.gold; WK_ON.fm_rent.call({}, zhou); out.paid = g0 - P.gold;
    for (let i = 0; i < 4; i++) WK_ON.fm_rent.call({}, zhou);
    out.nan = fmMine('nan').length; out.ob = FM_SITES.nan.cells.every(([x, y]) => OB[K(x, y)] === O.FARM);
    const g1 = P.gold; WK_ON.fm_rent.call({}, nong); out.yao = g1 - P.gold;
    jeX().spring = { y: TM.yearOf(S.t), n: 1, last: 0 }; const g2 = P.gold; WK_ON.fm_rent.call({}, nong); out.yao2 = g2 - P.gold;
    out.vat = OB[K(...FM_SITES.yao.vat)] === O.FARM_VAT && OB[K(...FM_SITES.nan.well)] === O.WELL;
    out.hire = WK_TALK.flatMap(f => f(nong) || []).some(o => o.act === 'fm_hire');
    out.furrow = STIR.spring.want().some(([x, y]) => FM_SITES.yao.cells.some(([a, b]) => a === x && b === y));
    return out;
  });
  ok(r.nong, '藥田沒有常駐的老藥農'); ok(r.opts.includes('fm_rent'), '里正頭上沒有租田'); ok(r.paid === 12, '菜地一畦不是 12 兩：' + r.paid);
  ok(r.nan === 4, '菜地應該最多租 4 畦：' + r.nan); ok(r.ob, '菜地的田沒畫在地圖上'); ok(r.yao === 15, '藥田一畦不是 15 兩：' + r.yao); ok(r.yao2 === 12, '春耕幫過忙沒打八折：' + r.yao2);
  ok(r.vat, '水缸或井沒擺上'); ok(r.hire, '老藥農沒有代澆'); ok(!r.furrow, '春耕的犁溝壓到藥田');

  // 2. 一整輪：翻土（20 分、疲累 +4）→ 下種 → 每天澆水 → 熟了閃 → 收成（10 分）→ 空田；說明框寫乾潤、第幾日、還要幾日
  await fresh();
  r = await ev(() => {
    const out = {}, zhou = S.ents.find(e => e.def === 'np_zhou'); T.at(0, 2);
    WK_ON.fm_rent.call({}, zhou); const p = fmMine('nan')[0];
    P.x = p.x; P.y = p.y + 1; farmBump(p.x, p.y); out.noHoe = !p.till;
    addItem('hoe', 1); const f0 = P.fat, t0 = S.t; farmBump(p.x, p.y); out.till = p.till; out.tillMin = S.t - t0; out.fat = Math.round(P.fat - f0);
    out.v1 = OVAR[K(p.x, p.y)];
    addItem('seed_ye_cai', 1); farmBump(p.x, p.y); out.crop = p.crop;
    out.hint0 = objHint(K(p.x, p.y)).act + '|' + objHint(K(p.x, p.y)).st;
    farmBump(p.x, p.y); out.hint1 = objHint(K(p.x, p.y)).st; out.tag1 = objHint(K(p.x, p.y)).tag;   // 7H：澆過的田提示列也寫
    for (let i = 0; i < 3; i++) { T.next(); P.x = p.x; P.y = p.y + 1; farmBump(p.x, p.y); }
    T.next(); out.st = p.st; out.glow = canGather(K(p.x, p.y)); out.ripeVar = OVAR[K(p.x, p.y)] >> 1;
    const n0 = countItem('ye_cai'), t1 = S.t; P.x = p.x; P.y = p.y + 1; farmBump(p.x, p.y); out.got = countItem('ye_cai') - n0; out.harvMin = S.t - t1; out.after = [p.till, p.crop];
    out.xp = P.prof.nong.xp + P.prof.nong.lv;
    return out;
  });
  ok(r.noHoe, '沒鋤頭也翻得了土'); ok(r.till === 1 && r.tillMin >= 20 && r.tillMin < 26, '翻土沒花 20 分：' + r.tillMin); ok(r.fat >= 3 && r.fat <= 6, '翻土疲累不是 +4：' + r.fat);
  ok(r.v1 >> 1 === 1, '翻好的空田圖不對：' + r.v1); ok(r.crop === 'ye_cai', '下種失敗');
  ok(/澆水/.test(r.hint0) && /乾/.test(r.hint0) && /第 1 日/.test(r.hint0) && /還要 4 日/.test(r.hint0), '說明框不對：' + r.hint0); ok(/潤/.test(r.hint1), '澆完沒變潤：' + r.hint1); ok(/^今天澆過了・還要 \d+ 日收$/.test(r.tag1), '澆過的田提示列沒寫：' + r.tag1);
  ok(r.st === 'ripe' && r.glow, '四天沒熟或沒閃：' + r.st); ok(r.ripeVar === 9, '熟了的青菜圖不對：' + r.ripeVar);
  ok(r.got >= 3 && r.got <= 4, '青菜收成不是 3–4：' + r.got); ok(r.harvMin >= 10 && r.harvMin < 14, '收成沒花 10 分：' + r.harvMin); ok(r.after[0] === 1 && !r.after[1], '收完沒變回空田'); ok(r.xp > 0, '農事沒長');

  // 3. 沒澆枯死（三天）、番薯耐旱；下雨那天免澆；熱旱一天澆兩次；季節不對種不活
  await fresh();
  r = await ev(() => {
    const out = {}; T.at(0, 2);
    const a = T.plot(40, 30), b2 = T.plot(42, 30), c = T.plot(44, 30);
    T.sow(a, 'ye_cai'); T.sow(b2, 'sweet_potato');
    T.next(2); out.a2 = a.st; out.warn = S.log.slice(-12).some(l => /青菜連著 2 天沒澆水.*明天再不澆就枯死/.test(l.t)); T.next(); out.a3 = a.st; out.aVar = OVAR[K(a.x, a.y)] >> 1; out.b3 = [b2.st, b2.grow];
    T.wx = 'rain'; T.sow(c, 'herb_zx'); out.wetRain = fmWet(c); T.next(2); out.rain = [c.st, c.grow]; T.wx = 'clear';
    out.season = T.sow(T.plot(46, 30), 'corn'); out.seasonLog = T.logs(1);
    window.WX_FORCE = { event: 'drought', phase: 'strike', day: 1 }; wxEv();
    const d = T.plot(48, 30); T.sow(d, 'ye_cai'); P.x = d.x; P.y = d.y + 1; farmBump(d.x, d.y); out.dry1 = fmWet(d); farmBump(d.x, d.y); out.dry2 = fmWet(d); out.need = fmNeed(gday());
    window.WX_FORCE = null;
    return out;
  });
  ok(r.a2 === 'grow' && r.a3 === 'dead', '連三天沒澆沒枯死：' + r.a2 + '→' + r.a3); ok(r.warn, '枯死前一天沒先說（7H）'); ok(r.aVar === 7, '枯苗的圖不對：' + r.aVar); ok(r.b3[0] === 'grow' && r.b3[1] === 3, '番薯不耐旱：' + r.b3);
  ok(r.wetRain && r.rain[0] === 'grow' && r.rain[1] === 2, '下雨天沒算澆過：' + r.rain); ok(!r.season && /種不活/.test(r.seasonLog), '春天種得了玉米：' + r.seasonLog);
  ok(r.need === 2 && !r.dry1 && r.dry2, '熱旱沒要澆兩次：' + [r.need, r.dry1, r.dry2]);

  // 4. 霜：入冬第一天，耐寒的（蘿蔔、白菜、霜苓）以外全死；霜苓開春沒收就爛
  await fresh();
  r = await ev(() => {
    const out = {}; T.at(2, 29);
    const a = T.plot(40, 30), b2 = T.plot(42, 30); T.sow(a, 'yam'); T.sow(b2, 'radish'); a.wn = b2.wn = 1;
    T.next(); a.wn = b2.wn = 1; T.next(); out.yam = a.st; out.radish = b2.st; out.season = TM.seasonOf(S.t); out.log = T.logs(4);
    const c = T.plot(44, 30); T.at(3, 29); T.sow(c, 'shuang_ling'); T.next(2); out.ling = c.st;
    return out;
  });
  ok(r.season === 3 && r.yam === 'dead' && r.radish === 'grow', '霜不對：' + JSON.stringify(r)); ok(/霜/.test(r.log), '霜沒寫日誌'); ok(r.ling === 'rot', '霜苓開春沒爛：' + r.ling);

  // 5. 蟲害（夏天）＋薄荷水（煉藥爐的圖譜做得出來）；兩天不理收成減半
  await fresh();
  r = await ev(() => {
    const out = {}; T.at(1, 2);
    const a = T.plot(40, 30), b2 = T.plot(42, 30, { own: 'rent', site: 'yao', rent: 9 }); T.sow(a, 'corn'); T.sow(b2, 'corn');
    T.rnd(0.05); a.wn = b2.wn = 1; T.next(); T.rnd(0.99);
    out.bugA = a.bug > 0; out.bugB = b2.bug > 0; out.log = T.logs(3);
    addItem('mint', 1); const c = craftNew('yao', 'hy_apoth'); c.input = { mint: 1 }; c.lead = 'water'; addItem('waterskin', 1);
    out.out = craftPlan(c).out;
    addItem('mint_water', 1); P.x = a.x; P.y = a.y + 1; farmBump(a.x, a.y); out.cured = !a.bug;
    const d = T.plot(44, 30); T.sow(d, 'corn'); d.bug = gday(); d.wn = 1; T.next(); d.wn = 1; T.next(); out.half = d.bugH;
    return out;
  });
  ok(r.bugA && !r.bugB, '蟲害機率不對（開荒 8%、租田 4%）：' + [r.bugA, r.bugB]); ok(/長蟲/.test(r.log), '蟲害沒寫日誌');
  ok(r.out === 'mint_water', '薄荷＋水煉不出薄荷水：' + r.out); ok(r.cured, '薄荷水沒治好蟲'); ok(r.half === 1, '兩天不理沒減半');

  // 6. 野豬（只有開荒、離獸窩近）＋捕獸夾擋一次並夾住山豬；被摘（離路近、熟了）
  await fresh();
  r = await ev(() => {
    const out = {}; T.at(0, 2);
    const a = T.plot(40, 30, { lair: 1 }), b2 = T.plot(43, 30, { lair: 1 }), c = T.plot(46, 30, { lair: 1, own: 'rent', site: 'yao' });
    T.sow(a, 'ye_cai'); T.sow(b2, 'ye_cai'); c.crop = 'ye_cai'; c.st = 'grow';
    S.traps = [{ x: 44, y: 30, m: mapId() }];
    a.wn = b2.wn = c.wn = 1; T.rnd(0.05); T.next(); T.rnd(0.99);
    out.a = a.crop; out.b = b2.crop; out.c = c.crop; out.shut = !!S.traps[0].shut;
    out.pig = S.ents.some(e => e.mon === 'boar' && e.trapW > 0 && e.x === 44 && e.y === 30); out.log = T.logs(3);
    const d = T.plot(48, 30, { road: 1, crop: 'corn', st: 'ripe', rd: 0, d0: gday() }); T.rnd(0.1); T.next(); T.rnd(0.99); out.picked = d.picked;
    return out;
  });
  ok(!r.a, '野豬沒拱田'); ok(r.b === 'ye_cai' && r.shut && r.pig, '捕獸夾沒擋住野豬或沒夾到豬：' + JSON.stringify(r)); ok(r.c === 'ye_cai', '租田也被野豬拱'); ok(/野豬/.test(r.log), '野豬沒寫日誌');
  ok(r.picked === 1, '路邊熟了的田沒被摘');

  // 7. 肥（藥渣 +1、草木灰升品）、留種（三成；農事 50 五成）、農事 25 翻土疲累減半；灰燼收一把草木灰
  await fresh();
  r = await ev(() => {
    const out = {}; T.at(1, 2);
    const ripe = (x, o) => T.plot(x, 30, Object.assign({ crop: 'corn', st: 'ripe', rd: 0, d0: gday() }, o));
    const harvest = (p) => { const n0 = countItem('corn'), s0 = countItem('seed_corn'); P.x = p.x; P.y = p.y + 1; farmBump(p.x, p.y); return [countItem('corn') - n0, countItem('seed_corn') - s0]; };
    const a = T.plot(40, 30, { crop: 'corn', st: 'grow', grow: 3 }); P.x = 40; P.y = 31; addItem('dregs', 2); toolUse(P.inv.findIndex(i => i.id === 'dregs')); out.fz = a.fz;
    toolUse(P.inv.findIndex(i => i.id === 'dregs')); out.twice = countItem('dregs');
    Object.assign(a, { st: 'ripe', rd: 0 }); out.dregs = harvest(a)[0];
    out.plain = harvest(ripe(42))[0];
    T.rnd(0.1); const b2 = ripe(44, { fz: 'ash' }); P.x = 44; P.y = 31; farmBump(44, 30); out.ashQ = P.inv.filter(i => i.id === 'corn').map(i => i.q || 'white');
    out.seed30 = harvest(ripe(46))[1];
    T.rnd(0.4); out.seed40 = harvest(ripe(48))[1]; P.prof.nong.lv = 50; out.seed40b = harvest(ripe(50))[1]; T.rnd(0.99);
    const c = T.plot(52, 30, { till: 0 }); addItem('hoe', 1); P.x = 52; P.y = 31; P.prof.nong.lv = 25; const f0 = P.fat; farmBump(52, 30); out.fat25 = Math.round(P.fat - f0);
    fires().push({ x: 54, y: 31, until: S.t - 200, out: 1 }); fireSync(); out.ashOb = OB[K(54, 31)] === O.ASHES; interactObj(54, 31); interactObj(54, 31); out.ash = countItem('fm_ash');
    return out;
  });
  ok(r.fz === 'dregs' && r.twice === 1, '藥渣沒施上或一輪施了兩次'); ok(r.dregs === r.plain + 1, '藥渣沒 +1：' + r.dregs + ' vs ' + r.plain);
  ok(r.ashQ.some(q => q !== 'white'), '草木灰沒升品：' + r.ashQ); ok(r.seed30 === 1, '三成留種沒留'); ok(r.seed40 === 0 && r.seed40b === 1, '農事 50 留種五成不對：' + [r.seed40, r.seed40b]);
  ok(r.fat25 >= 1 && r.fat25 <= 3, '農事 25 翻土疲累沒減半：' + r.fat25); ok(r.ashOb && r.ash === 1, '灰燼收不到草木灰或一堆收兩次：' + r.ash);

  // 8. 開荒：鋤頭對著草地用、路上鎮裡不行、最多 6 畦；換季後自己開的空田沒了
  await fresh();
  r = await ev(() => {
    const out = {}; addItem('hoe', 1); T.at(0, 2);
    out.road = fmWildWhy(83, 50); out.town = fmWildWhy(70, 20);
    // 每一畦開之前才挑格子：開荒要花時間，路人會走到先挑好的格子上（「那一格站著人」）
    const cand = []; for (let y = 22; y < 70; y += 2) for (let x = 30; x < 60; x += 3) if (!fmWildWhy(x, y) && passable(x - 1, y)) cand.push([x, y]);
    const cells = []; for (const [x, y] of cand) { if (cells.length === 7) break; if (entAt(x, y) || entAt(x - 1, y)) continue; cells.push([x, y]); P.x = x - 1; P.y = y; P.fx = 1; toolUse(P.inv.findIndex(i => i.id === 'hoe')); }
    out.n = fmS().plots.filter(p => p.own === 'wild').length; out.log = T.logs(1);
    out.ob = fmS().plots.every(p => OB[K(p.x, p.y)] === O.FARM);
    T.at(0, 30); T.next(); out.after = fmS().plots.filter(p => p.own === 'wild').length;
    out.cells = cells.length;
    return out;
  });
  ok(/路/.test(r.road) && /鎮/.test(r.town), '路上或鎮裡開得了荒：' + r.road + r.town); ok(r.cells === 7 && r.n === 6 && /6 畦/.test(r.log), '開荒上限不是 6：' + r.n + ' ' + r.log);
  ok(r.ob, '開的荒沒畫上地圖'); ok(r.after === 0, '換季後自己開的空田還在');

  // 9. 代澆、租約到期（季末前三天提醒、沒續的收回、田裡的東西歸地主）、續租；新作物的收購上限
  await fresh();
  r = await ev(() => {
    const out = {}; T.at(0, 20); npcSync();
    const nong = S.ents.find(e => e.def === 'ks_laonong'); WK_ON.fm_rent.call({}, nong); WK_ON.fm_rent.call({}, nong);
    const [a, b2] = fmMine('yao'); a.till = b2.till = 1; T.sow(a, 'mint'); T.sow(b2, 'mint');
    const g0 = P.gold; WK_ON.fm_hire.call({}, nong); out.hirePay = g0 - P.gold; T.next(3); out.grow = a.grow;
    T.at(0, 27); T.next(); out.warn = /三天後/.test(T.logs(8));
    out.renewOpt = WK_TALK.flatMap(f => f(nong) || []).some(o => o.act === 'fm_renew');
    a.rent = fmSid(S.t) + 1;   // 只續一畦
    T.at(0, 30); T.next(); out.left = fmMine('yao').length; out.keep = fmMine('yao')[0] === a;
    // 收購：市集收新作物，一天 40 兩
    addItem('pumpkin', 20); const mk = S.ents.find(e => e.k === 'npc' && DEF[e.def].shop === 'hy_market');
    out.market = !!mk && sellPrice(mk, { id: 'pumpkin', n: 1 }) > 0; out.left0 = stallLeft('hy_market', { id: 'pumpkin', n: 1 }, 5);
    stallSold('hy_market', { id: 'pumpkin', n: 1 }, 8, 5); out.left1 = stallLeft('hy_market', { id: 'pumpkin', n: 1 }, 5);
    out.inn = buysMult('hy_inn', { id: 'pumpkin', n: 1 }) > 0 && buysMult('hy_apoth', { id: 'chili', n: 1 }) > 0;
    return out;
  });
  ok(r.hirePay === 22, '代澆錢不對（11 日 × 2 畦）：' + r.hirePay); ok(r.grow === 3, '代澆沒澆：' + r.grow); ok(r.warn, '租約到期前沒提醒'); ok(r.renewOpt, '季末沒有續租');
  ok(r.left === 1 && r.keep, '租約到期沒收回或續了的也收回：' + r.left); ok(r.market && r.left0 === 8 && r.left1 === 0, '收購上限不對：' + [r.market, r.left0, r.left1]); ok(r.inn, '客棧、藥鋪不收作物');

  // 10. 熟練、田分頁、存讀檔後田還在且樣子對、換圖回來還在
  await fresh();
  r = await ev(() => {
    const out = {}; T.at(0, 2);
    out.prof = !!PROF.nong && PROF.nong.grp === 'ye' && !!P.prof.nong;
    charPanel(); PANEL.tab = 'farm'; renderPanel(); out.empty = /還沒有田/.test(panelEl.innerHTML); closePanel();
    const zhou = S.ents.find(e => e.def === 'np_zhou'); WK_ON.fm_rent.call({}, zhou); const a = fmMine('nan')[0]; a.till = 1; T.sow(a, 'scallion');
    const w = T.plot(40, 30); T.sow(w, 'mint'); w.bug = gday();
    charPanel(); PANEL.tab = 'farm'; renderPanel(); const h = panelEl.innerHTML; out.tab = /南門菜地/.test(h) && /蔥/.test(h) && /薄荷/.test(h) && /第 1 日/.test(h) && /長蟲/.test(h) && /乾/.test(h); closePanel();
    P.prof.nong.lv = 30; charPanel(); PANEL.tab = 'ye'; renderPanel(); out.profRow = /農事/.test(panelEl.innerHTML); closePanel();
    const v0 = [OVAR[K(a.x, a.y)], OVAR[K(w.x, w.y)]];
    save(); const raw = localStorage.getItem(SAVE_KEY); newGame(); out.cleared = OB[K(w.x, w.y)] !== O.FARM;
    out.load = loadState(raw); const a2 = fmMine('nan')[0];
    out.back = !!a2 && a2.crop === 'scallion' && OB[K(w.x, w.y)] === O.FARM && OVAR[K(a.x, a.y)] === v0[0] && OVAR[K(w.x, w.y)] === v0[1];
    gotoMap('guandao', 50, 40); out.away = OB[K(40, 30)] !== O.FARM || mapId() !== 'guandao'; gotoMap('wild', 41, 31); out.home = OB[K(40, 30)] === O.FARM && OVAR[K(40, 30)] === v0[1];
    out.xt = Object.keys(FM_SITES).length === 5 && fmDesc({ till: 1, xtc: 'mint', xtn: 2, m: 'wild' }).includes('再種收成少一成') && !fmHere({ m: 'wild' }, 'zd_cha');   // 8T：外區三處田、連作、當地作物
    out.helpPage = helpPages().some(p => p[0] === '種田') && HELP_GROUP[1].includes('種田');
    return out;
  });
  ok(r.prof, '熟練農事沒加上'); ok(r.empty, '田分頁沒有空狀態'); ok(r.tab, '田分頁內容不對'); ok(r.profRow, '角色面板看不到農事');
  ok(r.cleared && r.load && r.back, '存讀檔後田不對：' + JSON.stringify(r)); ok(r.home, '換圖回來田不見了'); ok(r.helpPage, '說明沒有種田'); ok(r.xt, '外區田、連作或當地作物不對');

  await b.close();
  if (errs.length) fail.push('頁面錯誤：' + errs.slice(0, 5).join(' | '));
  if (fail.length) { console.log('farm FAIL\n- ' + fail.join('\n- ')); process.exit(1); }
  console.log('farm ok');
})();
