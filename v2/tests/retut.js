// V2-BC 重走教學：在灰窯鎮混了一陣子的老手（和沒有 S.tut 的舊存檔），從說明頁「開始」那一頁的「回溪口村重走教學」回村，
// 不洗存檔（錢、裝備、熟練、時間照舊）、從西山道整段重走（不播開場）到灰窯驛站、不重複給道具與錢；中途存讀、中途「不走了」；不能按的狀態逐個灰掉。
// 用法：node v2/tests/retut.js [--shots]（截圖放 SHOTDIR，預設 shots/）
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
  const shot = async (n) => { if (shots) { await p.waitForTimeout(400); await p.screenshot({ path: `${SHOT}/${n}.png` }); } };
  const helper = () => ev(() => {
    window.TT = {
      e: (id) => S.ents.find(e => e.def === id && !e.dead),
      near: (x, y) => { for (const [dx, dy] of DIRS.concat([[1, 1], [-1, -1], [1, -1], [-1, 1]])) if (passable(x + dx, y + dy) && !entAt(x + dx, y + dy)) { P.x = x + dx; P.y = y + dy; return true; } return false; },
      talk: (id) => { const e = TT.e(id); TT.near(e.x, e.y); interactPanel(e); const l = HEAD ? HEAD.line : ''; headClose(); closePanel(); return l; },
      wait: (n, until) => { for (let i = 0; i < n && !(until && until()); i++) passTime(2, {}); UI.refresh(); },
      st: () => ({ i: S.tut ? S.tut.i : -1, ph: S.tut && S.tut.ph, map: mapId(), gold: P.gold }),
      keep: () => { P.sat = 100; P.fat = 0; P.hp = maxHp(); },
      // 在灰窯鎮混了一陣子：錢、兵器、獵刀、火折、熟練、日子；old＝沒走過教學的舊存檔（沒有 S.tut、沒有 tutDone）
      vet: (old) => {
        newGame(); closePanel(); S.t += 9 * 1440 + 3 * 60; P.gold = 777; addItem('hunt_knife', 1); addItem('tinder', 2); addItem('wood', 5);
        P.prof.yao = { lv: 4, xp: 12 }; P.karma = 30; S.flags.tutDone = 1; if (old) { delete S.flags.tutDone; delete S.flags.tutSkip; delete S.tut; }
        P.x = COACH_STOPS.hy.arr[0]; P.y = COACH_STOPS.hy.arr[1]; unstick(); UI.refresh();
      },
      snap: () => ({ gold: P.gold, main: P.eq.main, inv: P.inv.map(i => i.id + ':' + i.n).sort().join(','), yao: P.prof.yao.lv, karma: P.karma, name: P.name }),
      // 說明頁「開始」那一頁的第三顆鈕
      btn: () => { helpPanel(); const o = [...panelEl.querySelectorAll('.opt')].find(x => /重走教學|不走了/.test(x.textContent)); return o ? { t: o.querySelector('span').textContent, em: (o.querySelector('em') || {}).textContent || '', dis: o.disabled, tab: panelEl.querySelector('.hcat.on').textContent } : null; }
    };
  });
  await helper();

  // 1. 新局流程照舊：ACT_FAST 下 newGame() 在灰窯鎮；說明頁的新鈕在「開始」那一頁、別頁沒有
  let r = await ev(() => { TT.vet(); const a = TT.btn(); panelEl.querySelector('.hcat:nth-child(2)').click(); const other = [...panelEl.querySelectorAll('.opt')].some(x => /重走教學/.test(x.textContent)); closePanel(); return { a, other }; });
  ok(r.a && r.a.t === '重走教學' && !r.a.dis && /不動你的存檔/.test(r.a.em) && r.a.tab === '開始', '「開始」那一頁有「重走教學」，小字說不動存檔 ' + JSON.stringify(r.a));
  ok(!r.other, '別的大類頁沒有這顆鈕');
  r = await ev(() => { helpPanel(true); const b = [...panelEl.querySelectorAll('.opt')].map(x => x.textContent); closePanel(); return b; });
  ok(r.join() === '1開始冒險', '歡迎面板照舊只有「開始冒險」 ' + r);
  await ev(() => helpPanel()); await shot('help_start'); await ev(() => closePanel());

  // 2. 按下去：人到溪口村客店、S.tut 第一步、銀兩裝備熟練都沒動，時間往前走了（坐車）
  r = await ev(() => { const s0 = TT.snap(), t0 = S.t, d0 = S.flags.tutDone; helpPanel(); [...panelEl.querySelectorAll('.opt')].find(x => /重走教學/.test(x.textContent)).click();
    return { s0, s1: TT.snap(), dt: S.t - t0, map: mapId(), zone: regionName(P.x, P.y), tut: S.tut, done: S.flags.tutDone, d0, pan: !!PANEL, box: document.getElementById('tutbox').textContent, intro: !!document.getElementById('intro'), log: S.log.slice(-3).map(x => x.t).join('｜') }; });
  ok(r.map === 'xishan' && /西山道/.test(r.zone) && r.tut && r.tut.i === 0 && r.tut.ph === 'do' && r.tut.re === 1 && !r.intro, '回到西山道西頭、教學第 1 步、不播開場 ' + JSON.stringify(r.tut));
  ok(JSON.stringify(r.s0) === JSON.stringify(r.s1), '錢、兵器、行囊、熟練、善惡、名字都沒動 ' + JSON.stringify(r.s1));
  ok(r.dt >= 120 && r.done === 1, `坐車走了 ${r.dt} 分鐘，tutDone 留著`);
  ok(/順路的車/.test(r.log) && /西山道/.test(r.log) && /教學 1\/23/.test(r.box) && !r.pan, '日誌交代搭順路的車、左上教學框第一步、沒彈面板：' + r.box);
  await shot('back_in_xikou');
  r = await ev(() => TT.btn()); await ev(() => closePanel());
  ok(r && r.t === '不走了，回灰窯鎮' && !r.dis, '在村裡同一個位置變成「不走了，回灰窯鎮」 ' + JSON.stringify(r));

  // 3. 整段從頭走（老手）：身上有柴、兵器、獵刀、火折，那幾步一撞就過；交代的人不給錢、不重複給東西
  r = await ev(() => { const g0 = P.gold; TT.near(...XS_SIGN); interactObj(...XS_SIGN); closePanel(); for (let i = 0; i < 3; i++) UI.refresh(); return Object.assign(TT.st(), { dg: P.gold - g0 }); });
  ok(r.i === 2 && r.dg === 0, '看了路牌；身上本來就有柴：撿柴這步一下就過 ' + JSON.stringify(r));
  r = await ev(() => { const t = tutTargets().at[0]; TT.near(...t); interactObj(...t); UI.refresh(); useItem(P.inv.findIndex(i => i.id === 'berry')); for (let i = 0; i < 3; i++) UI.refresh(); return TT.st(); });
  ok(r.i === 4, '採野莓、吃 ' + JSON.stringify(r));
  r = await ev(() => { P.x = XS_FIRE[0]; P.y = XS_FIRE[1]; TT.keep(); campLight(); for (let i = 0; i < 4; i++) UI.refresh(); const w = tutCubE(); return Object.assign(TT.st(), { main: P.eq.main, branch: S.gitems.some(g => g.id === 'xs_branch'), cub: !!(w && !w.dead) }); });
  ok(r.i === 6 && r.main === 'blade_rust' && !r.branch && r.cub, '生火；手上有兵器：撿樹枝這步一下就過、路上不放樹枝，小狼出來 ' + JSON.stringify(r));
  r = await ev(() => { const w = tutCubE(); TT.near(w.x, w.y); P.stance = 1; for (let i = 0; i < 40 && !w.dead; i++) { TT.keep(); tryMove(Math.sign(w.x - P.x), Math.sign(w.y - P.y)); if (mdist(w, P) > 1) TT.near(w.x, w.y); } P.stance = 0; UI.refresh();
    skinAt(tutCubE()); UI.refresh(); const f = tutFireNear(); if (f) TT.near(f.x, f.y); else { P.x = XS_FIRE[0]; P.y = XS_FIRE[1]; campLight(); } TT.keep(); const c = craftNew('peng', 'fire'); craftFill(c, 'r_ra'); craftMake(c); UI.refresh(); return TT.st(); });
  ok(r.i === 9, '打小狼、割肉、烤肉 ' + JSON.stringify(r));
  r = await ev(() => { const e = TT.e('xs_driver'); TT.near(e.x, e.y); interactPanel(e); HEAD.on.xs_help.call(HEAD); TT.near(...XS_CART); for (let i = 0; i < 3; i++) interactObj(...XS_CART); UI.refresh(); TT.near(e.x, e.y); interactPanel(e); HEAD.on.xs_go.call(HEAD); UI.refresh(); return TT.st(); });
  ok(r.map === 'xikou' && r.i === 12, '幫車把式推車、搭車進溪口村 ' + JSON.stringify(r));
  r = await ev(() => { mapPanel(); closePanel(); UI.refresh(); TT.talk('xk_peddler'); const e = TT.e('xk_peddler'); sell(e, P.inv.findIndex(i => i.id === 'wood'), 1); buy(e, S.shops.xk_shop.findIndex(s => s.id === 'bread'), 1); UI.refresh(); return TT.st(); });
  ok(r.i === 15, '看地圖、賣柴、買乾餅 ' + JSON.stringify(r));
  r = await ev(() => { TT.talk('xk_herbwoman'); for (const [x, y] of tutHerbs()) { if (countItem('herb_zx') >= 2) break; TT.near(x, y); gatherAt(K(x, y)); } if (countItem('herb_zx') < 2) addItem('herb_zx', 2); TT.keep(); TT.talk('xk_herbwoman');
    P.x = 62; P.y = 32; const g0 = P.gold; const c = craftNew('yao', 'xk_herb'); craftFill(c, 'r_hp'); const made = craftMake(c); TT.wait(2); return Object.assign(TT.st(), { made, dg: P.gold - g0 }); });
  ok(r.made && r.i === 17 && r.dg === 0, '採止血草交給藥婆、煉金創藥水，重走不給錢 ' + JSON.stringify(r));
  await shot('mid');
  // 存讀（重新整理頁面）：還在這一步、人在溪口村
  await ev(() => save());
  await p.reload({ timeout: 180000 }); await p.waitForFunction(() => typeof S !== 'undefined' && S && P, null, { timeout: 180000 }); await helper();
  r = await ev(() => ({ map: mapId(), tut: S.tut, box: !document.getElementById('tutbox').hidden, pan: PANEL ? panelEl.querySelector('h2').textContent : '', gold: P.gold, intro: !!document.getElementById('intro') }));
  ok(r.map === 'xikou' && r.tut && r.tut.i === 17 && r.tut.re === 1 && r.box && !r.pan && !r.intro, '重新整理：讀回溪口村、同一步、教學框在、沒跳開場 ' + JSON.stringify(r));
  r = await ev(() => { TT.talk('xk_hunter'); P.x = 39; P.y = 34; defendTurn(); defendTurn(); UI.refresh(); if (S.tut.ph === 'go') TT.talk('xk_hunter'); const w = tutWolfE(); return Object.assign(TT.st(), { stick: countItem('xk_stick'), main: P.eq.main, wolf: !!(w && !w.dead) }); });
  ok(r.stick === 0 && r.main === 'blade_rust' && r.i === 18 && r.wolf, '手上有兵器：不給棍子，Z 練兩下，接著交代打狼（獵戶不在旁邊就去找他）' + JSON.stringify(r));
  r = await ev(() => { const w = tutWolfE(); TT.near(w.x, w.y); P.stance = 1; for (let i = 0; i < 60 && !w.dead; i++) { TT.keep(); tryMove(Math.sign(w.x - P.x), Math.sign(w.y - P.y)); if (mdist(w, P) > 1) TT.near(w.x, w.y); } P.stance = 0; UI.refresh(); const g0 = P.gold; TT.talk('xk_hunter'); return Object.assign(TT.st(), { dg: P.gold - g0 }); });
  ok(r.i === 19 && r.dg === 0, '打死狼回去交，不給錢 ' + JSON.stringify(r));
  r = await ev(() => { const w = TT.e('xk_innwife'); TT.near(w.x, w.y); UI.refresh(); waitTurn(); waitTurn(); waitTurn(); UI.refresh(); rest(); return TT.st(); });
  ok(r.i === 21, '客店：空白鍵等、R 歇腳 ' + JSON.stringify(r));
  r = await ev(() => { const c = TT.e('xk_chief'); TT.wait(200, () => Math.max(Math.abs(c.x - P.x), Math.abs(c.y - P.y)) <= 1); const g0 = P.gold; interactPanel(c); headClose(); return Object.assign(TT.st(), { dg: P.gold - g0 }); });
  const chief = await ev(() => { const t = PANEL ? panelEl.textContent : ''; closePanel(); return t; });
  ok(r.i === 22 && r.dg === 0 && /委託榜/.test(chief) && !/十兩/.test(chief), '村長交代，重走不再給盤纏 ' + JSON.stringify(r));
  r = await ev(() => { const g = P.gold; TT.talk('xk_driver'); const e = TT.e('xk_driver'); TT.near(e.x, e.y); interactPanel(e); HEAD.on.xk_go.call(HEAD);
    const c = COACH_STOPS.hy; return { map: mapId(), at: [P.x, P.y], arr: c.arr, tut: !!S.tut, done: S.flags.tutDone, skip: !!S.flags.tutSkip, keep: !!(S.maps && (S.maps.xikou || S.maps.xishan)), dg: P.gold - g, box: document.getElementById('tutbox').hidden, knife: countItem('hunt_knife') }; });
  ok(r.map === 'wild' && Math.abs(r.at[0] - r.arr[0]) + Math.abs(r.at[1] - r.arr[1]) <= 2 && !r.tut && r.done === 1 && !r.skip && !r.keep && r.box && r.dg === 0 && r.knife === 1, '走完上車回灰窯驛站、教學框收掉、tutDone、兩張教學圖不留、獵刀還是一把 ' + JSON.stringify(r));
  await ev(() => closePanel());

  // 4. 舊存檔（沒有 S.tut、沒走過教學）也能按；中途「不走了」：回灰窯、教學收掉、東西都在；騎著的馬託到灰窯驛站
  r = await ev(() => { TT.vet(1); S.mount = { own: 1, n: '小紅', map: 'wild', x: P.x, y: P.y, d: 0, ride: 1, tie: 0, since: S.t, lost: null, acc: 0 }; const a = TT.btn(); closePanel(); const ok1 = retut();
    const M = Object.assign({}, S.mount); TT.talk('xs_driver'); const mid = TT.st(), s0 = TT.snap(); const b2 = TT.btn(); panelEl.querySelector('.opt[data-act=retut]').click();
    return { a, ok1, M, cart: COACH_STOPS.hy.cart, mid, b2, s0, s1: TT.snap(), map: mapId(), tut: !!S.tut, done: S.flags.tutDone, skip: S.flags.tutSkip, keep: !!(S.maps && (S.maps.xikou || S.maps.xishan)), title: PANEL ? panelEl.querySelector('h2').textContent : '' }; });
  ok(r.a && !r.a.dis && r.ok1, '沒有 S.tut 的舊存檔也能按');
  ok(r.M.map === 'wild' && !r.M.ride && r.M.tie === 1 && Math.abs(r.M.x - r.cart[0]) + Math.abs(r.M.y - r.cart[1]) <= 6, '騎著的馬拴到灰窯驛站 ' + JSON.stringify(r.M));
  ok(r.b2.t === '不走了，回灰窯鎮' && r.map === 'wild' && !r.tut && !r.keep && /灰窯/.test(r.title), '「不走了」：坐車回灰窯驛站、教學收掉 ' + r.title);
  ok(JSON.stringify(r.s0) === JSON.stringify(r.s1), '東西都在 ' + JSON.stringify(r.s1));
  ok(r.done === 1 && !r.skip, '重走中途不走了不記 tutSkip（tutDone 照記，不會再跳新局的教學）');
  await ev(() => closePanel());
  await ev(() => { TT.vet(); retut(); TT.talk('xs_driver'); }); await ev(() => helpPanel()); await shot('help_quit'); await ev(() => closePanel());

  // 5. 不能按的狀態：鈕灰掉、寫原因
  const cases = [
    ['坐牢', () => { lawSt().case = { jur: 'wang', stage: 'jail', verdict: 'jail' }; }],
    ['被拿', () => { S.arrest = 'x'; }],
    ['地城', () => { P.x = GY_MOUTH[0]; P.y = GY_MOUTH[1]; dunEnter(); closePanel(); }],
    ['打鬥', () => { const m = spawnFoe('wolf', P.x + 2, P.y); m.aw = 1; }],
    ['麻布袋', () => { sackS().bags.push({ id: 9, at: 'back', n: '某人' }); }],
    ['板車', () => { sackS().cart = { pull: 1 }; }],
    ['跟著的人', () => { const e = S.ents.find(x => x.k === 'npc' && !x.dead); e.follow = 1; }]];
  for (const [n, f] of cases) {
    r = await ev(([n, src]) => { TT.vet(); TT.near(P.x, P.y); (0, eval)('(' + src + ')')(); const why = retutWhy(), b = TT.btn(), m0 = mapId(); const went = retut(); return { why, b, went, m: mapId(), m0 }; }, [n, f.toString()]);
    ok(r.b && r.b.dis && r.b.em === r.why && r.why && !r.went && r.m === r.m0, `${n}：鈕灰掉、寫「${r.why}」`);
    if (n === '坐牢') await shot('help_disabled');
    await ev(() => { closePanel(); if (P.law) P.law.case = null; S.arrest = null; if (S.sack) { S.sack.bags = []; S.sack.cart = null; } for (const e of S.ents) e.follow = 0; });
  }

  // 6. 重走到一半存檔、讀回：不會變新局、不會卡在灰窯帶著教學框
  r = await ev(() => { TT.vet(); retut(); TT.near(...XS_SIGN); interactObj(...XS_SIGN); closePanel(); UI.refresh(); save(); newGame(); loadState(localStorage.getItem(SAVE_KEY)); UI.refresh(); return { map: mapId(), tut: S.tut, gold: P.gold, box: !document.getElementById('tutbox').hidden }; });
  ok(r.map === 'xishan' && r.tut && r.tut.re && r.tut.i >= 1 && r.gold === 777 && r.box, '中途存讀：西山道、同一步、錢照舊 ' + JSON.stringify(r));

  ok(!errs.length, '沒有錯誤 ' + errs.slice(0, 3).join(' | '));
  console.log(`retut ${fail ? 'FAIL' : 'ok'}（${((Date.now() - t0) / 1000).toFixed(1)} 秒）`);
  await b.close(); process.exit(fail ? 1 : 0);
})();
