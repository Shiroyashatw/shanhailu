// V2-RA／V2-PG 教學：西山道（自己撞出來學）＋溪口村（一步一件事），用遊戲函式從頭走完 23 步到灰窯驛站；地圖走得到、不困人；
// 兩種跳過、教學中途存讀（含重新整理）、舊存檔（十步的舊表）接得上、卡住救得回來（小狼屍體沒了）、newGame() 照舊在灰窯鎮。
// 用法：node v2/tests/tut.js [--shots]（截圖放 SHOTDIR，預設 shots/）
const { chromium } = require('playwright');
const path = require('path');
const SHOT = process.env.SHOTDIR || path.resolve(__dirname, '../../shots');
(async () => {
  const b = await chromium.launch(), t0 = Date.now();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html'), { timeout: 180000 });
  await p.waitForFunction(() => typeof S !== 'undefined' && S && P, null, { timeout: 180000 });
  const shots = process.argv.includes('--shots');
  let fail = 0;
  const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++; };
  const ev = (fn, a) => p.evaluate(fn, a);
  const shot = async (n) => { if (shots) { await p.waitForTimeout(400); await p.screenshot({ path: `${SHOT}/tut_${n}.png` }); } };
  // 頁面裡的小工具：站到某格旁邊、跟人說話、等幾步
  const helper = () => ev(() => {
    window.TT = {
      e: (id) => S.ents.find(e => e.def === id && !e.dead),
      near: (x, y) => { for (const [dx, dy] of DIRS.concat([[1, 1], [-1, -1], [1, -1], [-1, 1]])) if (passable(x + dx, y + dy) && !entAt(x + dx, y + dy)) { P.x = x + dx; P.y = y + dy; return true; } return false; },
      talk: (id) => { const e = TT.e(id); TT.near(e.x, e.y); interactPanel(e); const l = HEAD ? HEAD.line : ''; headClose(); closePanel(); return l; },
      opts: (id) => { const e = TT.e(id); TT.near(e.x, e.y); interactPanel(e); return talkOpts(e, 0).map(o => o.label); },
      wait: (n, until) => { for (let i = 0; i < n && !(until && until()); i++) passTime(2, {}); UI.refresh(); },
      st: () => ({ i: S.tut ? S.tut.i : -1, id: S.tut && TUT[S.tut.i] ? TUT[S.tut.i].id : '', ph: S.tut && S.tut.ph, map: mapId(), gold: P.gold }),
      keep: () => { P.sat = Math.max(P.sat, 60); P.fat = 0; P.hp = maxHp(); },
      box: () => document.getElementById('tutbox').textContent,
      kill: (w) => { TT.near(w.x, w.y); P.stance = 1; for (let i = 0; i < 60 && !w.dead; i++) { TT.keep(); tryMove(Math.sign(w.x - P.x), Math.sign(w.y - P.y)); if (mdist(w, P) > 1) TT.near(w.x, w.y); } P.stance = 0; UI.refresh(); return w.dead; }
    };
  });
  await helper();

  // 1. newGame() 不帶參數：照舊在灰窯鎮、60 兩、沒有教學
  let r = await ev(() => { const a = { map: mapId(), tut: !!S.tut }; newGame(); closePanel(); return Object.assign(a, { map2: mapId(), gold: P.gold, tut2: !!S.tut }); });
  ok(r.map === 'wild' && !r.tut, 'ACT_FAST 開局照舊在灰窯鎮 ' + JSON.stringify(r));
  ok(r.map2 === 'wild' && r.gold === 60 && !r.tut2, 'newGame() 照舊：灰窯鎮、60 兩、沒有教學');

  // 2. 教學開局：西山道西頭、34 兩、一個火折子、沒乾餅沒藥沒兵器；圖走得到、不困人
  r = await ev(() => { newGame({ tut: 1 }); UI.refresh(); return { map: mapId(), at: [P.x, P.y], gold: P.gold, inv: P.inv.map(i => i.id), main: P.eq.main, tut: S.tut, zone: regionName(P.x, P.y), n: TUT.length, box: TT.box() }; });
  ok(r.map === 'xishan' && r.gold === 34 && r.tut && r.tut.i === 0 && r.tut.ph === 'do' && r.tut.v === 2 && /西山道/.test(r.zone), '教學開局在西山道、34 兩、第 1 步就是自己做 ' + JSON.stringify(r.tut));
  ok(!r.inv.some(i => ['bread', 'pot_hp', 'blade_rust'].includes(i)) && r.inv.includes('tinder') && !r.main, '身上沒乾餅、藥、兵器，有火折子：' + r.inv);
  ok(r.n >= 18 && r.n <= 24 && /教學 1\/\d+/.test(r.box) && /路牌/.test(r.box) && /方向鍵/.test(r.box), `步驟 ${r.n} 步；教學框：${r.box}`);
  r = await ev(() => {
    const walk = (x, y) => inb(x, y) && passable(x, y);
    const seen = new Uint8Array(MW * MH), q = [K(P.x, P.y)]; seen[q[0]] = 1;
    while (q.length) { const c = q.pop(), x = c % MW, y = (c / MW) | 0; for (const [dx, dy] of DIRS) { const k = K(x + dx, y + dy); if (walk(x + dx, y + dy) && !seen[k]) { seen[k] = 1; q.push(k); } } }
    const adj = (x, y) => DIRS.some(([dx, dy]) => seen[K(x + dx, y + dy)]);
    const bad = [];
    for (const [n, [x, y]] of [['路牌', XS_SIGN], ['生火空地', XS_FIRE], ['樹枝', XS_BRANCH], ['小狼', XS_CUB], ['車', XS_CART], ['車把式', XS_DRV], ...XS_BERRY.map(b => ['野莓', b]), ...XS_TREES().map(t => ['樹', t])]) if (!adj(x, y) && !seen[K(x, y)]) bad.push(n + '@' + x + ',' + y);
    let xs = [1e9, -1e9], ys = [1e9, -1e9]; for (let k = 0; k < MW * MH; k++) if (seen[k]) { const x = k % MW, y = (k / MW) | 0; xs = [Math.min(xs[0], x), Math.max(xs[1], x)]; ys = [Math.min(ys[0], y), Math.max(ys[1], y)]; }
    return { bad, n: seen.reduce((a, v) => a + v, 0), xs, ys, berries: XS_BERRY.filter(([x, y]) => OB[K(x, y)] === O.BERRY).length, trees: XS_TREES().length, ban: campBan(...XS_FIRE) };
  });
  ok(!r.bad.length && r.n > 250, `西山道走得到 ${r.n} 格，教學要撞的東西都到得了` + (r.bad.length ? '：' + r.bad.join('、') : ''));
  ok(r.xs[1] - r.xs[0] <= 46 && r.ys[1] - r.ys[0] <= 30 && r.xs[0] > 0 && r.xs[1] < 111, `小圖：x ${r.xs}、y ${r.ys}，走不出圖邊`);
  ok(r.berries === 3 && r.trees === 3 && !r.ban, '野莓叢 3 處、路邊撿柴的樹 3 棵、生火空地能紮營');
  await shot('01_xishan');

  // 3. 西山道：看路牌 → 撿柴 → 採野莓 → 吃 → 下雨生火 → 撿樹枝裝上 → 打小狼 → 割肉 → 烤肉
  r = await ev(() => { TT.near(...XS_SIGN); interactObj(...XS_SIGN); closePanel(); UI.refresh(); return Object.assign(TT.st(), { bub: SAYS.some(s => s.at === P), box: TT.box() }); });
  ok(r.id === 'wood' && r.bub && /撿柴/.test(r.box), '撞路牌讀了字 → 頭上冒一句心聲，下一步撿柴：' + r.box);
  r = await ev(() => { const t = tutTargets().at[0]; TT.near(t[0], t[1]); for (let i = 0; i < 4 && tutWood() < 2; i++) gatherWood(t[0], t[1], 1); TT.keep(); UI.refresh(); return Object.assign(TT.st(), { t, wood: tutWood() }); });
  ok(r.id === 'fruit' && r.wood >= 2, `撞路邊的樹撿了 ${r.wood} 根柴 → 採野果`);
  r = await ev(() => { const t = tutTargets().at[0]; TT.near(t[0], t[1]); interactObj(t[0], t[1]); UI.refresh(); return Object.assign(TT.st(), { berry: countItem('berry'), sat: P.sat }); });
  ok(r.id === 'eat' && r.berry >= 1 && r.sat <= 30, '採到野莓；肚子餓了（飽食 ' + r.sat + '）→ 吃東西');
  await shot('02_eat');
  r = await ev(() => { useItem(P.inv.findIndex(i => i.id === 'berry')); UI.refresh(); return Object.assign(TT.st(), { wx: SHL_TIME.weatherHere(S.t), cold: P.cold, box: TT.box() }); });
  ok(r.id === 'fire' && r.wx === 'rain' && r.cold >= 30 && /生火/.test(r.box), '開背包吃了 → 下起小雨、身上發冷，下一步生火 ' + JSON.stringify(r));
  r = await ev(() => { P.x = XS_FIRE[0]; P.y = XS_FIRE[1]; TT.keep(); const ok1 = campLight(); UI.refresh(); return Object.assign(TT.st(), { ok1, fire: !!tutFireNear(), wx: SHL_TIME.weatherHere(S.t), branch: S.gitems.some(g => g.id === 'xs_branch') }); });
  ok(r.ok1 && r.fire && r.id === 'stick' && r.wx === 'overcast' && r.branch, '空地生了火、雨停了；路上躺著一根粗樹枝 ' + JSON.stringify(r));
  await shot('03_fire');
  r = await ev(() => { P.x = XS_BRANCH[0]; P.y = XS_BRANCH[1]; pickup(); const has = countItem('xs_branch'); equip('xs_branch'); UI.refresh(); const w = tutCubE(); return Object.assign(TT.st(), { has, main: P.eq.main, cub: w && [w.x, w.y, w.hp, eName(w)] }); });
  ok(r.has === 1 && r.main === 'xs_branch' && r.id === 'fight' && r.cub && r.cub[2] === 8, 'G 撿起樹枝、裝上 → 路上出來一隻瘸腿的小狼 ' + JSON.stringify(r));
  await shot('04_cub');
  r = await ev(() => { const dead = TT.kill(tutCubE()); return Object.assign(TT.st(), { dead, cp: isCorpse(tutCubE()) }); });
  ok(r.dead && r.cp && r.id === 'skin', '打死小狼、留下屍體 → 割肉 ' + JSON.stringify(r));
  r = await ev(() => { skinAt(tutCubE()); UI.refresh(); return Object.assign(TT.st(), { meat: countItem('meat') }); });
  ok(r.meat >= 1 && r.id === 'roast', '沒有刀也割下了肉 → 烤肉 ' + JSON.stringify(r));
  r = await ev(() => { const f = tutFireNear(); TT.near(f.x, f.y); TT.keep(); const c = craftNew('peng', 'fire'); craftFill(c, 'r_ra'); const made = craftMake(c); UI.refresh(); return Object.assign(TT.st(), { made, box: TT.box() }); });
  ok(r.made && r.id === 'cart' && r.ph === 'go' && /車聲/.test(r.box) && /車把式/.test(r.box), '火堆上烤了肉 → 前面有車聲，去找車把式：' + r.box);

  // 4. 陷住的車：說話選「幫他推車」→ 推三下 → 上車進溪口村
  r = await ev(() => { const opts = TT.opts('xs_driver'); const l = HEAD.line, a = TT.st(); HEAD.on.xs_help.call(HEAD); return Object.assign(TT.st(), { opts, l, a }); });
  ok(r.a.ph === 'do' && r.opts.includes('幫他推車') && /陷/.test(r.l), '撞車把式：他說車陷了，頭上有「幫他推車」 ' + r.opts);
  ok(r.id === 'push' && r.ph === 'do', '選了「幫他推車」→ 推車這一步直接交代 ' + JSON.stringify(r));
  await shot('05_cart');
  r = await ev(() => { TT.near(...XS_CART); for (let i = 0; i < 3; i++) { interactObj(...XS_CART); TT.keep(); } UI.refresh(); const opts = TT.opts('xs_driver'); return Object.assign(TT.st(), { push: S.tut.did.push, opts }); });
  ok(r.push === 3 && r.id === 'ride' && r.opts.includes('上車（往溪口村）'), '撞車推了三下，車出來了；車把式頭上有「上車（往溪口村）」 ' + JSON.stringify(r));
  r = await ev(() => { HEAD.on.xs_go.call(HEAD); UI.refresh(); const d = TT.e('xk_driver'); return Object.assign(TT.st(), { keep: !!S.maps.xishan, d: mdist(d, P), box: TT.box(), h: hour() }); });
  ok(r.map === 'xikou' && r.id === 'map' && r.ph === 'do' && !r.keep && r.d <= 2 && /M/.test(r.box), '搭車進了溪口村，站在車把式旁，他交代看地圖；西山道收掉 ' + JSON.stringify(r));
  await shot('06_village');

  // 5. 溪口村：看地圖 → 賣東西 → 買乾糧 → 採藥（交）→ 煉藥 → 防禦 → 打狼（交）→ 等 → 歇腳 → 村長 → 上車
  r = await ev(() => { mapPanel(); const t = PANEL ? panelEl.querySelector('h2').textContent : ''; closePanel(); UI.refresh(); return Object.assign(TT.st(), { t }); });
  ok(r.id === 'sell' && r.ph === 'go', '按 M 開了地圖 → 去找雜貨郎 ' + JSON.stringify(r));
  r = await ev(() => { const l = TT.talk('xk_peddler'); const e = TT.e('xk_peddler'); const a = TT.st(); for (let i = 0; i < P.inv.length && !S.tut.did.sell; i++) if (!Object.values(P.eq).includes(P.inv[i].id)) sell(e, i, 1); UI.refresh(); return Object.assign(TT.st(), { l, a }); });
  ok(r.a.id === 'sell' && r.a.ph === 'do' && /賣/.test(r.l) && r.id === 'buy' && r.ph === 'do', '雜貨郎交代賣一樣東西；賣了 → 他接著交代買乾餅 ' + JSON.stringify(r));
  r = await ev(() => { const e = TT.e('xk_peddler'); buy(e, S.shops.xk_shop.findIndex(s => s.id === 'bread'), 1); UI.refresh(); return Object.assign(TT.st(), { bread: countItem('bread') }); });
  ok(r.bread === 1 && r.id === 'herb', '買了一個乾餅 → 藥婆 ' + JSON.stringify(r));
  r = await ev(() => { const l = TT.talk('xk_herbwoman'); for (const [x, y] of tutHerbs()) { if (countItem('herb_zx') >= 2) break; TT.near(x, y); gatherAt(K(x, y)); } for (let i = 0; i < 3 && countItem('herb_zx') < 2; i++) { const h = tutHerbs()[0]; if (!h) break; TT.near(...h); gatherAt(K(...h)); } TT.keep(); UI.refresh(); return Object.assign(TT.st(), { l, herb: countItem('herb_zx') }); });
  ok(/止血草/.test(r.l) && r.herb >= 2 && r.ph === 'back', `藥婆交代採藥，北林採到 ${r.herb} 把，回去交 ` + JSON.stringify(r));
  r = await ev(() => { const l = TT.talk('xk_herbwoman'); return Object.assign(TT.st(), { l }); });
  ok(r.id === 'brew' && r.ph === 'do' && /藥爐/.test(r.l), '交了 → 她接著交代煉藥 ' + r.l);
  r = await ev(() => { P.x = 62; P.y = 32; const c = craftNew('yao', 'xk_herb'); craftFill(c, 'r_hp'); const g0 = P.gold, made = craftMake(c); TT.wait(2); return Object.assign(TT.st(), { made, pot: countItem('pot_hp'), dg: P.gold - g0 }); });
  ok(r.made && r.pot >= 1 && r.id === 'guard' && r.dg >= 8, '在藥婆的藥爐煉出金創藥水、拿 8 兩 → 獵戶 ' + JSON.stringify(r));
  await shot('07_brew');
  r = await ev(() => { const l = TT.talk('xk_hunter'); const stick = countItem('xk_stick'); P.x = 39; P.y = 34; defendTurn(); defendTurn(); UI.refresh(); const w = tutWolfE(); return Object.assign(TT.st(), { l, stick, wolf: w && [w.x, w.y, w.hp] }); });
  ok(/Z/.test(r.l) && r.stick === 0, '獵戶教 Z 防禦；手上已有樹枝就不給棍子');
  ok(r.id === 'wolf' && r.ph === 'do' && r.wolf && r.wolf[2] === 14, '按了兩次 Z → 獵戶接著交代打狼（比山道那隻耐打）' + JSON.stringify(r));
  r = await ev(() => { const dead = TT.kill(tutWolfE()); const a = TT.st(); const l = TT.talk('xk_hunter'); return Object.assign(TT.st(), { dead, a, l }); });
  ok(r.dead && r.a.ph === 'back' && r.id === 'wait', '打死狼、回去交 → 客店大娘 ' + JSON.stringify(r));
  r = await ev(() => { const w = TT.e('xk_innwife'); TT.near(w.x, w.y); UI.refresh(); const a = TT.st(); waitTurn(); waitTurn(); waitTurn(); UI.refresh(); return Object.assign(TT.st(), { a }); });
  ok(r.a.ph === 'do' && r.a.id === 'wait' && r.id === 'rest' && r.ph === 'do', '走到大娘身邊她就交代；空白鍵等三下 → 接著交代歇腳 ' + JSON.stringify(r));
  r = await ev(() => { const t0 = S.t; rest(); return Object.assign(TT.st(), { dt: S.t - t0, pan: !!PANEL }); });
  ok(r.dt === 60 && !r.pan && r.id === 'chief', '客店裡按 R 直接坐一個時辰 → 村長 ' + JSON.stringify(r));
  r = await ev(() => { const c = TT.e('xk_chief'); const cheb = () => Math.max(Math.abs(c.x - P.x), Math.abs(c.y - P.y)); TT.wait(200, () => cheb() <= 1); const d = cheb(); const g0 = P.gold; interactPanel(c); headClose(); return Object.assign(TT.st(), { d, dg: P.gold - g0 }); });
  await p.waitForTimeout(100);
  const chiefTxt = await ev(() => PANEL ? panelEl.textContent : '');
  ok(r.d <= 1 && r.id === 'board' && r.dg === 10 && /委託榜/.test(chiefTxt), '村長走過來，說委託榜、給 10 兩 ' + JSON.stringify(r));
  await ev(() => closePanel());
  r = await ev(() => { save(); const s0 = JSON.stringify(S.tut); loadState(localStorage.getItem(SAVE_KEY)); return { same: JSON.stringify(S.tut) === s0, map: mapId(), npc: S.ents.filter(e => e.k === 'npc').length }; });
  ok(r.same && r.map === 'xikou' && r.npc >= 10, '教學中途存檔再讀：還在溪口村、進度一樣 ' + JSON.stringify(r));
  r = await ev(() => { const opts = TT.opts('xk_driver'); HEAD.on.xk_go.call(HEAD);
    const c = COACH_STOPS.hy; return { opts, map: mapId(), at: [P.x, P.y], arr: c.arr, h: hour(), done: S.flags.tutDone, skip: !!S.flags.tutSkip, tut: !!S.tut, keep: !!(S.maps && (S.maps.xikou || S.maps.xishan)), gold: P.gold }; });
  ok(r.opts.includes('上車（往灰窯鎮）') && r.map === 'wild' && Math.abs(r.at[0] - r.arr[0]) + Math.abs(r.at[1] - r.arr[1]) <= 2, `上車到了灰窯驛站 ${r.at}`);
  ok(r.h >= 7 && r.h < 18 && r.done === 1 && !r.skip && !r.tut && !r.keep, `白天到（${r.h} 點），tutDone、教學收掉、兩張教學圖不留`);
  ok(r.gold >= 50 && r.gold <= 80, '到灰窯時身上約 60 兩（這裡用函式走、賣得多；真按鍵 keys5 走完是 60）：' + r.gold);
  await shot('08_arrive');
  await ev(() => closePanel());

  // 6. 中途跳過：溪口村叫車把式直接走（按兩次）；夜裡上車早上到
  r = await ev(() => { newGame({ tut: 1 }); S.tut.i = tutAt('herb'); S.tut.ph = 'go'; gotoMap('xikou', 68, 37); delete S.maps.xishan; S.t += 12 * 60; const lbl = TT.opts('xk_driver');
    HEAD.on.xk_go.call(HEAD); const still = mapId(); HEAD.on.xk_go.call(HEAD); return { lbl, still, map: mapId(), h: hour(), done: S.flags.tutDone, skip: S.flags.tutSkip }; });
  ok(r.lbl.includes('不學了，直接上車') && r.still === 'xikou' && r.map === 'wild' && r.done === 1 && r.skip === 1 && r.h >= 7 && r.h < 18, `中途叫車把式直接走（按兩次），夜裡上車早上 ${r.h} 點到，記 tutDone、tutSkip`);
  await ev(() => closePanel());
  // 西山道上從說明頁「不走了，回灰窯鎮」
  r = await ev(() => { newGame({ tut: 1 }); helpPanel(); const b = [...panelEl.querySelectorAll('.opt')].map(x => x.textContent); panelEl.querySelector('.opt[data-act=retut]').click(); return { b, map: mapId(), tut: !!S.tut, skip: S.flags.tutSkip, keep: !!(S.maps.xishan || S.maps.xikou), gold: P.gold, bread: countItem('bread') }; });
  ok(r.b.some(x => /不走了/.test(x)) && r.b.some(x => /重看開場/.test(x)) && r.map === 'wild' && !r.tut && r.skip === 1 && !r.keep && r.gold >= 60 && r.bread >= 2, '西山道上「不走了，回灰窯鎮」：到灰窯、教學收掉 ' + JSON.stringify(r));
  await ev(() => closePanel());
  // 開場面板就跳過：照原本的開局（灰窯鎮、60 兩）；ACT_FAST 下不播開場
  r = await ev(() => { newGame(); tutOpen(); const t = panelEl.querySelector('h2').textContent, b = [...panelEl.querySelectorAll('.opt')].map(x => x.textContent); return { t, b, map: mapId(), intro: !!document.getElementById('intro') }; });
  ok(/西山道/.test(r.t) && r.b.some(x => /跳過教學/.test(x)) && r.b.some(x => /上路/.test(x)) && r.map === 'xishan' && !r.intro, '開場面板：西山道、「上路」「跳過教學」，測試裡不播開場');
  await shot('09_openpanel');
  await p.locator('#panel .opt', { hasText: '跳過教學' }).click();
  r = await ev(() => ({ map: mapId(), gold: P.gold, skip: S.flags.tutSkip, tut: !!S.tut, inv: P.inv.map(i => i.id) }));
  ok(r.map === 'wild' && r.gold === 60 && r.skip === 1 && !r.tut && r.inv.includes('bread'), '跳過教學：灰窯鎮、60 兩、照原本的背包 ' + JSON.stringify(r));
  await ev(() => closePanel());

  // 7. 卡住救得回來：小狼屍體沒了 → 回到打架這步、再出一隻
  r = await ev(() => { newGame({ tut: 1 }); S.tut.i = tutAt('skin'); S.tut.ph = 'do'; S.tut.did.cub = 1; S.tut.cub = 'none'; UI.refresh(); const w = tutCubE(); return Object.assign(TT.st(), { w: !!(w && !w.dead) }); });
  ok(r.id === 'fight' && r.w, '小狼屍體沒了：回到打架這步，再出一隻 ' + JSON.stringify(r));
  // 8. 舊存檔：十步的舊表（沒有 v）讀進來對到新表
  r = await ev(() => {
    const out = [];
    for (const [i, want] of [[0, 'map'], [3, 'guard'], [6, 'wait'], [9, 'board']]) {
      newGame({ tut: 1 }); gotoMap('xikou', 47, 46); delete S.maps.xishan; S.tut = { i, ph: 'do', did: { eat: 1 } }; save(); newGame(); loadState(localStorage.getItem(SAVE_KEY)); UI.refresh();
      out.push({ i, want, got: TUT[S.tut.i].id, ph: S.tut.ph, v: S.tut.v, map: mapId(), box: !document.getElementById('tutbox').hidden });
    }
    return out;
  });
  ok(r.every(x => x.got === x.want && x.v === 2 && x.ph === 'go' && x.map === 'xikou' && x.box), '舊存檔的進度對到新表：' + r.map(x => `${x.i}→${x.got}`).join('、'));
  // 9. 重新整理頁面：西山道中途的存檔讀回來
  await ev(() => { newGame({ tut: 1 }); S.tut.did.sign = 1; UI.refresh(); save(); });
  await p.reload({ timeout: 180000 }); await p.waitForFunction(() => typeof S !== 'undefined' && S && P, null, { timeout: 180000 });
  r = await ev(() => ({ map: mapId(), tut: S.tut, box: !document.getElementById('tutbox').hidden, pan: !!PANEL, intro: !!document.getElementById('intro') }));
  ok(r.map === 'xishan' && r.tut && r.tut.i === 1 && r.box && !r.pan && !r.intro, '重新整理：讀回西山道、第 2 步、教學框還在、不播開場 ' + JSON.stringify(r));

  // 10. V2-7A 真的開新局（不開 ACT_FAST）：先到西山道才問樣子；樣子還沒選就重新整理，照樣從頭開場（沒按過的新局不存檔）
  const p2 = await b.newPage({ viewport: { width: 1280, height: 800 } });
  p2.on('pageerror', e => errs.push(e.message));
  const open2 = async (re) => { await (re ? p2.reload({ timeout: 180000 }) : p2.goto('file://' + path.resolve(__dirname, '../index.html'), { timeout: 180000 })); await p2.waitForFunction(() => typeof S !== 'undefined' && S && P && typeof PANEL !== 'undefined', null, { timeout: 180000 }); };
  const st2 = () => p2.evaluate(() => ({ pan: PANEL ? panelEl.querySelector('h2').textContent : '', map: mapId(), tut: !!S.tut, log: S.log.map(l => l.t).join('｜'), saved: !!localStorage.getItem(SAVE_KEY) }));
  await open2(); r = await st2();
  ok(r.pan === '你的樣子' && r.map === 'xishan' && r.tut && !/60 兩/.test(r.log), '開新局：選樣子的面板開在西山道上，訊息列沒有灰窯鎮的 60 兩 ' + JSON.stringify(r));
  await p2.evaluate(() => { closePanel(); newGame(); delete P.look; save(); });   // 佈置：回到還沒按過的新局（說明頁「重新開始」也是這樣）
  r = await st2(); ok(!r.saved, '還沒按過的新局不存檔 ' + JSON.stringify(r));
  await open2(1); r = await st2();
  ok(r.pan === '你的樣子' && r.map === 'xishan', '重新整理：照樣從選樣子開始 ' + JSON.stringify(r));

  ok(!errs.length, '沒有錯誤 ' + errs.slice(0, 3).join(' | '));
  console.log(`tut ${fail ? 'FAIL' : 'ok'}（${((Date.now() - t0) / 1000).toFixed(1)} 秒）`);
  await b.close(); process.exit(fail ? 1 : 0);
})();
