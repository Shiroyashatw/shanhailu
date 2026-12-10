// V2-RA 新手村「溪口村」與教學：地圖（走得到、不困人）、用遊戲函式從頭走完十步到灰窯驛站、兩種跳過、教學中途存讀（含重新整理）、
// 夜裡上車早上到、卡住救得回來（狼屍沒了、火折子用掉）、newGame() 照舊在灰窯鎮。用法：node v2/tests/tut.js [--shots]
const { chromium } = require('playwright');
const path = require('path');
const SHOT = path.resolve(__dirname, '../../shots');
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
  // 頁面裡的小工具：走到某人旁邊（直接站過去）、跟他說話、等幾步
  await ev(() => {
    window.TT = {
      e: (id) => S.ents.find(e => e.def === id && !e.dead),
      near: (x, y) => { for (const [dx, dy] of DIRS.concat([[1, 1], [-1, -1], [1, -1], [-1, 1]])) if (passable(x + dx, y + dy) && !entAt(x + dx, y + dy)) { P.x = x + dx; P.y = y + dy; return true; } return false; },
      talk: (id) => { const e = TT.e(id); TT.near(e.x, e.y); interactPanel(e); const l = HEAD ? HEAD.line : ''; headClose(); closePanel(); return l; },
      wait: (n, until) => { for (let i = 0; i < n && !(until && until()); i++) passTime(2, {}); UI.refresh(); },
      st: () => ({ i: S.tut ? S.tut.i : -1, ph: S.tut && S.tut.ph, map: mapId(), gold: P.gold }),
      keep: () => { P.sat = 100; P.fat = 0; P.hp = maxHp(); }
    };
  });

  // 1. newGame() 不帶參數：照舊在灰窯鎮、60 兩、沒有教學；ACT_FAST 開局也沒有教學
  let r = await ev(() => { const a = { map: mapId(), tut: !!S.tut }; newGame(); closePanel(); return Object.assign(a, { map2: mapId(), gold: P.gold, tut2: !!S.tut, x: P.x, y: P.y }); });
  ok(r.map === 'wild' && !r.tut, 'ACT_FAST 開局照舊在灰窯鎮 ' + JSON.stringify(r));
  ok(r.map2 === 'wild' && r.gold === 60 && !r.tut2, 'newGame() 照舊：灰窯鎮、60 兩、沒有教學');

  // 2. 教學開局：溪口村客店、20 兩、沒乾餅沒藥沒兵器；地圖走得到、不困人
  r = await ev(() => { newGame({ tut: 1 }); return { map: mapId(), x: P.x, y: P.y, gold: P.gold, inv: P.inv.map(i => i.id), tut: S.tut, zone: regionName(P.x, P.y), wx: SHL_TIME.weatherHere(S.t) }; });
  ok(r.map === 'xikou' && r.zone === '溪口客店' && r.gold === 20 && r.tut && r.tut.i === 0, '教學開局在溪口客店、20 兩 ' + JSON.stringify(r));
  ok(!r.inv.some(i => ['bread', 'pot_hp', 'blade_rust'].includes(i)), '開局沒有乾餅、金創藥水、鏽刃：' + r.inv);
  ok(['clear', 'overcast'].includes(r.wx), '村裡的天候固定晴或陰：' + r.wx);
  r = await ev(() => {
    const walk = (x, y) => inb(x, y) && (passable(x, y) || OB[K(x, y)] === O.DOOR);
    const seen = new Uint8Array(MW * MH), q = [K(P.x, P.y)]; seen[q[0]] = 1;
    while (q.length) { const c = q.pop(), x = c % MW, y = (c / MW) | 0; for (const [dx, dy] of DIRS) { const k = K(x + dx, y + dy); if (walk(x + dx, y + dy) && !seen[k]) { seen[k] = 1; q.push(k); } } }
    const adj = (x, y) => DIRS.some(([dx, dy]) => seen[K(x + dx, y + dy)]);
    const bad = [];
    for (const d of XK_NPCS) for (const s of [d.pos, d.bed].concat(d.sched.map(s => [s[1], s[2]]))) if (s && !(seen[K(s[0], s[1])] || adj(s[0], s[1]))) bad.push(d.n + '@' + s);
    for (const k in DOORS) if (!seen[+k]) bad.push('門@' + (k % MW) + ',' + ((k / MW) | 0));
    for (const k in NODE_AT) if (!adj(k % MW, (k / MW) | 0)) bad.push('採集點@' + k);
    for (const [n, x, y] of [['木人樁', 39, 33], ['藥爐', 62, 31], ['乘黃車', 68, 34], ['生火空地', ...XK_FIRE], ['狼', ...XK_WOLF], ['佈告', 49, 36], ['井', 56, 32]]) if (!adj(x, y) && !seen[K(x, y)]) bad.push(n);
    return { bad, n: seen.reduce((a, v) => a + v, 0), herbs: Object.keys(NODE_AT).length, edge: [0, MW - 1].some(x => seen[K(x, 40)]) || [0, MH - 1].some(y => seen[K(54, y)]) };
  });
  ok(!r.bad.length && r.n > 1200, `溪口村走得到 ${r.n} 格，人、門、採集點、木人樁、藥爐、車都到得了` + (r.bad.length ? '：' + r.bad.join('、') : ''));
  ok(!r.edge, '走不出圖邊（村外是密林）');
  ok(r.herbs >= 3, '北林有止血草 ' + r.herbs);
  await shot('01_open');

  // 3. 第一步：走到車把式那裡說話 → 他交代撿柴
  r = await ev(() => { const l = TT.talk('xk_driver'); return Object.assign(TT.st(), { l, box: document.getElementById('tutbox').textContent }); });
  ok(r.i === 0 && r.ph === 'do' && /柴/.test(r.l) && /撿柴/.test(r.box), '車把式交代撿柴，教學框寫著 ' + r.box);
  // 撿柴：撞北林的樹
  r = await ev(() => { const t = TUT_TREE; TT.near(t[0], t[1]); for (let i = 0; i < 6 && countItem('wood') < 3; i++) gatherWood(t[0], t[1], 1); TT.keep(); UI.refresh(); return Object.assign(TT.st(), { wood: countItem('wood'), area: areaAt(t[0], t[1])[0] }); });
  ok(r.wood >= 3 && r.ph === 'back', `北林撿到 ${r.wood} 根柴，回去交（${r.area}）`);
  await shot('02_wood');
  r = await ev(() => { const w0 = countItem('wood'), g0 = P.gold, l = TT.talk('xk_driver'); return Object.assign(TT.st(), { l, dw: w0 - countItem('wood'), dg: P.gold - g0 }); });
  ok(r.i === 1 && r.dw === 3 && r.dg === 8 && /雜貨棚/.test(r.l), '交了 3 根柴、拿 8 兩，下一步找雜貨郎 ' + JSON.stringify(r));

  // 4. 雜貨郎：買乾餅、吃一個
  r = await ev(() => { const l = TT.talk('xk_peddler'); const e = TT.e('xk_peddler'); const i = S.shops.xk_shop.findIndex(s => s.id === 'bread'); buy(e, i, 2); const n = countItem('bread');
    useItem(P.inv.findIndex(it => it.id === 'bread')); return Object.assign(TT.st(), { l, n, n2: countItem('bread') }); });
  ok(/乾餅/.test(r.l) && r.n === 2 && r.n2 === 1 && r.i === 2, '跟雜貨郎買了兩個乾餅、吃一個，做完這步 ' + JSON.stringify(r));

  // 5. 藥婆：採兩把止血草、借她的藥爐煉金創藥水
  r = await ev(() => { const l = TT.talk('xk_herbwoman'); const hs = tutHerbs(); for (const [x, y] of hs) { if (countItem('herb_zx') >= 2) break; TT.near(x, y); gatherAt(K(x, y)); } TT.keep();
    return Object.assign(TT.st(), { l, herb: countItem('herb_zx'), hs: hs.length }); });
  ok(/止血草/.test(r.l) && r.herb >= 2, `藥婆交代採藥，北林採到 ${r.herb} 把止血草`);
  r = await ev(() => { P.x = 62; P.y = 32; interactObj(62, 31); const t = PANEL ? panelEl.querySelector('h2').textContent : ''; closePanel();
    const c = craftNew('yao', 'xk_herb'); craftFill(c, 'r_hp'); const pl = craftPlan(c); const g0 = P.gold, made = craftMake(c); TT.wait(2);
    return Object.assign(TT.st(), { t, why: pl.why, made, pot: countItem('pot_hp'), dg: P.gold - g0 }); });
  ok(/藥/.test(r.t), '撞藥爐開煉藥面板：' + r.t);
  ok(r.made && r.pot >= 1 && r.i === 3, '在藥婆的藥爐煉出金創藥水，做完這步 ' + JSON.stringify(r));
  await shot('03_brew');

  // 6. 獵戶：棍子裝上、打木人樁三下 → 接著交代打狼（狼出現）
  r = await ev(() => { const l = TT.talk('xk_hunter'); const has = countItem('xk_stick'); equip('xk_stick'); P.x = 39; P.y = 34;
    for (let i = 0; i < 3; i++) interactObj(39, 33); UI.refresh(); const w = tutWolfE();
    return Object.assign(TT.st(), { l, has, eq: P.eq.main, wolf: w && [w.x, w.y, w.hp], log: S.log.slice(-4).map(x => x.t).join('｜') }); });
  ok(r.has === 1 && r.eq === 'xk_stick' && /木人樁/.test(r.l), '獵戶給了硬木棍、裝上 ' + r.eq);
  ok(r.i === 4 && r.ph === 'do' && r.wolf && r.wolf[2] === 12, '打完三下樁，獵戶接著交代打狼，林子邊出來一隻瘸狼 ' + JSON.stringify(r));
  await shot('04_dummy');
  // 打狼：撞上去打到死
  r = await ev(() => { const w = tutWolfE(); TT.near(w.x, w.y); P.stance = 1; for (let i = 0; i < 40 && !w.dead; i++) { TT.keep(); tryMove(Math.sign(w.x - P.x), Math.sign(w.y - P.y)); if (mdist(w, P) > 1) TT.near(w.x, w.y); } P.stance = 0; UI.refresh();
    return Object.assign(TT.st(), { dead: w.dead, cp: isCorpse(w) }); });
  ok(r.dead && r.cp && r.i === 5, '打死了狼、留下屍體，到剝皮這步 ' + JSON.stringify(r));
  // 剝皮：獵戶走過來、給獵刀
  r = await ev(() => { const h = TT.e('xk_hunter'), d0 = mdist(h, P); TT.wait(120, () => S.tut.ph === 'do'); return Object.assign(TT.st(), { d0, d: mdist(h, P), knife: countItem('hunt_knife') }); });
  ok(r.ph === 'do' && r.d <= 2 && r.knife === 1, `獵戶從 ${r.d0} 格外走過來，給了獵刀`);
  r = await ev(() => { const w = tutWolfE(); skinAt(w); TT.wait(120, () => S.tut.ph === 'do'); return Object.assign(TT.st(), { meat: countItem('meat'), hide: countItem('hide'), tinder: countItem('tinder') }); });
  ok(r.meat >= 1 && r.i === 6 && r.tinder === 1, '剝出生肉，獵戶接著交代生火烤肉、給火折子 ' + JSON.stringify(r));
  // 卡住救得回來：火折子丟了，再找獵戶一次就補
  r = await ev(() => { const i = P.inv.findIndex(it => it.id === 'tinder'); removeItem(i, 1); const l = TT.talk('xk_hunter'); return { l, tinder: countItem('tinder') }; });
  ok(r.tinder === 1, '火折子用掉了，再問獵戶一次補給你');
  // 生火、烤肉
  r = await ev(() => { const t = TUT_TREE; TT.near(t[0], t[1]); for (let i = 0; i < 6 && countItem('wood') < 2; i++) gatherWood(t[0], t[1], 1);
    P.x = XK_FIRE[0]; P.y = XK_FIRE[1]; const ban = campBan(P.x, P.y); TT.keep(); campLight(); const f = tutFireNear();
    const c = craftNew('peng', 'fire'); craftFill(c, 'r_ra'); const made = craftMake(c); TT.wait(1);
    return Object.assign(TT.st(), { ban, fire: !!f, made, ration: countItem('ration') }); });
  ok(!r.ban && r.fire && r.made && r.ration >= 1 && r.i === 7, '空地生了火、烤出烤肉乾糧 ' + JSON.stringify(r));
  await shot('05_roast');

  // 7. 客店歇腳：走到大娘身邊她就交代；屋裡按 R 坐一個時辰
  r = await ev(() => { const w = TT.e('xk_innwife'); TT.near(w.x, w.y); UI.refresh(); const a = S.tut.ph; const t0 = S.t; rest(); return Object.assign(TT.st(), { a, dt: S.t - t0, pan: !!PANEL }); });
  ok(r.a === 'do' && r.dt === 60 && !r.pan && r.i === 8, '大娘交代歇腳；客店裡按 R 直接坐一個時辰（不開露宿選單） ' + JSON.stringify(r));
  // 8. 村長自己走過來，說灰窯鎮的事、給盤纏（到斜對角也算到：貼不上來時他不繞圈）
  r = await ev(() => { const c = TT.e('xk_chief'), d0 = mdist(c, P); const cheb = () => Math.max(Math.abs(c.x - P.x), Math.abs(c.y - P.y)); TT.wait(200, () => cheb() <= 1); const d = cheb(), at = [P.x, P.y, c.x, c.y]; const g0 = P.gold; interactPanel(c); headClose();
    return Object.assign(TT.st(), { d0, d, at, dg: P.gold - g0 }); });
  await p.waitForTimeout(100);
  const chiefTxt = await ev(() => PANEL ? panelEl.textContent : '');
  ok(r.d <= 1 && r.i === 9 && r.dg === 10 && /委託榜/.test(chiefTxt) && /H/.test(chiefTxt), `村長從 ${r.d0} 格外走過來，說委託榜、行會、驛站、按 H，給 10 兩 ` + JSON.stringify(r) + chiefTxt.slice(0, 80));
  await shot('06_chief');
  await ev(() => closePanel());
  // 存讀（教學中途）
  r = await ev(() => { save(); const s0 = JSON.stringify(S.tut); loadState(localStorage.getItem(SAVE_KEY)); return { same: JSON.stringify(S.tut) === s0, map: mapId(), npc: S.ents.filter(e => e.k === 'npc').length }; });
  ok(r.same && r.map === 'xikou' && r.npc >= 10, '教學中途存檔再讀：還在溪口村、教學進度一樣 ' + JSON.stringify(r));
  // 9. 上車 → 灰窯驛站
  r = await ev(() => { const l = TT.talk('xk_driver'); const e = TT.e('xk_driver'); TT.near(e.x, e.y); interactPanel(e); const opts = talkOpts(e, 0).map(o => o.label); HEAD.on.xk_go.call(HEAD);
    const c = COACH_STOPS.hy; return { l, opts, map: mapId(), at: [P.x, P.y], arr: c.arr, h: hour(), done: S.flags.tutDone, skip: !!S.flags.tutSkip, tut: !!S.tut, keep: !!(S.maps && S.maps.xikou), gold: P.gold, place: regionName(P.x, P.y), drv: S.ents.some(x => x.def === 'coach_hy') }; });
  ok(r.opts.includes('上車（往灰窯鎮）'), '車把式頭上有「上車」 ' + r.opts);
  ok(r.map === 'wild' && Math.abs(r.at[0] - r.arr[0]) + Math.abs(r.at[1] - r.arr[1]) <= 2 && r.drv, `到了灰窯驛站（候車牌旁）${r.at}`);
  ok(r.h >= 7 && r.h < 18 && r.done === 1 && !r.skip && !r.tut && !r.keep, `白天到（${r.h} 點），S.flags.tutDone=1、教學收掉、溪口村不留`);
  ok(r.gold >= 50 && r.gold <= 65, '到灰窯時身上約 60 兩：' + r.gold);
  await p.waitForTimeout(200); await shot('07_arrive');
  await ev(() => closePanel());

  // 10. 中途跳過：叫車把式直接走（按兩次），夜裡上車早上到
  r = await ev(() => { newGame({ tut: 1 }); S.t += 12 * 60; const e = TT.e('xk_driver'); TT.near(e.x, e.y); interactPanel(e); const lbl = talkOpts(e, 0).map(o => o.label);
    HEAD.on.xk_go.call(HEAD); const still = mapId(); HEAD.on.xk_go.call(HEAD); return { lbl, still, map: mapId(), h: hour(), done: S.flags.tutDone, skip: S.flags.tutSkip }; });
  ok(r.lbl.includes('不學了，直接上車') && r.still === 'xikou', '中途叫車把式直接走，要按兩次確認');
  ok(r.map === 'wild' && r.done === 1 && r.skip === 1 && r.h >= 7 && r.h < 18, `直接上車到灰窯驛站（20 點上車，${r.h} 點到），記 tutDone、tutSkip`);
  await ev(() => closePanel());
  // 11. 開場面板就跳過：照原本的開局（灰窯鎮、60 兩）
  r = await ev(() => { newGame(); tutOpen(); const t = panelEl.querySelector('h2').textContent, b = [...panelEl.querySelectorAll('.opt')].map(x => x.textContent); return { t, b, map: mapId() }; });
  ok(/溪口村/.test(r.t) && r.b.some(x => /跳過教學/.test(x)) && r.b.some(x => /出門看看/.test(x)) && r.map === 'xikou', '開場面板：溪口村、「出門看看」「跳過教學，直接到灰窯鎮」');
  await shot('08_openpanel');
  await p.locator('#panel .opt', { hasText: '跳過教學' }).click();
  r = await ev(() => ({ map: mapId(), gold: P.gold, skip: S.flags.tutSkip, tut: !!S.tut, inv: P.inv.map(i => i.id), title: PANEL ? panelEl.querySelector('h2').textContent : '' }));
  ok(r.map === 'wild' && r.gold === 60 && r.skip === 1 && !r.tut && r.inv.includes('bread'), '跳過教學：灰窯鎮、60 兩、照原本的行囊 ' + JSON.stringify(r));
  await ev(() => closePanel());

  // 12. 卡住救得回來：狼屍沒了（天亮了）→ 回到打狼這步、再出一隻
  r = await ev(() => { newGame({ tut: 1 }); S.tut.i = 5; S.tut.ph = 'do'; S.tut.did.wolf = 1; S.tut.wolf = 'none'; UI.refresh(); const w = tutWolfE(); return Object.assign(TT.st(), { w: !!(w && !w.dead) }); });
  ok(r.i === 4 && r.w, '狼屍沒了：回到打狼這步，林子邊再出一隻 ' + JSON.stringify(r));
  // 13. 重新整理頁面：教學中途的存檔讀回來
  await ev(() => { newGame({ tut: 1 }); TT.talk('xk_driver'); save(); });
  await p.reload({ timeout: 180000 }); await p.waitForFunction(() => typeof S !== 'undefined' && S && P, null, { timeout: 180000 });
  r = await ev(() => ({ map: mapId(), tut: S.tut, box: !document.getElementById('tutbox').hidden }));
  ok(r.map === 'xikou' && r.tut && r.tut.i === 0 && r.tut.ph === 'do' && r.box, '重新整理：讀回溪口村、教學第 1 步、教學框還在 ' + JSON.stringify(r));

  ok(!errs.length, '沒有錯誤 ' + errs.slice(0, 3).join(' | '));
  console.log(`tut ${fail ? 'FAIL' : 'ok'}（${((Date.now() - t0) / 1000).toFixed(1)} 秒）`);
  await b.close(); process.exit(fail ? 1 : 0);
})();
