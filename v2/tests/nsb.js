// V2-UC 南山南半的兩座地城：沉船灣（潮、淹、沖回灘上丟一半、旋龜王潮來變兇、舶來品、海圖換羅盤）與私銅地道（絆線、火藥桶、火星、暗門、銅老鼠逃跑、通城裡的梯子、賬冊兩種下場）；
// 委託、存讀檔、新招式打十回合、無頁面錯誤。截圖存 NSB_SHOTS（預設 ../../shots，git 忽略）。失敗結束碼 1。
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const url = 'file://' + path.resolve(__dirname, '../index.html'), SHOTS = process.env.NSB_SHOTS || path.resolve(__dirname, '../../shots');
(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && P);
  const fail = [], out = {};
  const ev = (f, a) => p.evaluate(f, a);
  const shot = async (n) => { await ev(() => { closePanel(); if (!MAPS[mapId()].out) { P.lights = { lantern: { until: S.t + 600, add: DLT.max } }; ANIM.delete(P.id); dunSee(); } draw(performance.now()); refreshHUD(); }); await p.waitForTimeout(250); await p.screenshot({ path: path.join(SHOTS, `nsb_${n}.png`) }); };
  const shotKeep = async (n) => { await p.waitForTimeout(250); await p.screenshot({ path: path.join(SHOTS, `nsb_${n}.png`) }); };
  await ev(() => {
    window.T = (d, h) => (d - 1) * 1440 + Math.round(h * 60);
    window.reset = () => { closePanel(); headClose(); S.over = 0; S.arrest = null; P.wanted = 0; P.hp = maxHp(); P.fat = 0; P.sat = 90; P.gold = 500; };
    window.choose = (i) => { if (HEAD && HEAD.kind === 'obj') headDo('c', i); };
    window.talk = (def, act) => { const e = S.ents.find(x => x.def === def) || { def, k: 'npc' }; const o = {}; WK_ON[act].call(o, e); return o.line || ''; };
    window.opts = (def) => { const e = S.ents.find(x => x.def === def) || { def, k: 'npc' }; return WK_TALK.flatMap(f => f(e) || []); };
  });

  /* ---------- 沉船灣 ---------- */
  let r = await ev(() => {
    reset(); const o = {}; S.t = T(5, 1); gotoMap('zhaoyao', 47, 71); festSync();
    o.entrance = OB[K(46, 72)] === O.NSB_WRECK && OB[K(49, 71)] === O.NSB_TIDEP;
    S.t = T(5, 7); festSync(); P.x = 47; P.y = 71; interactObj(46, 72); o.closedMsg = /進不去/.test(document.body.innerText) || !HEAD; headClose();
    S.t = T(5, 1); interactObj(46, 72); o.warn = !!HEAD && /淹/.test(HEAD.text); choose(0);
    o.map = mapId(); o.ground = Array.from(GR).filter(g => g === G.NSB_DECK).length > 50;
    o.mons = S.ents.filter(e => e.k === 'mon' && !e.dead).map(e => e.mon);
    o.newFoes = o.mons.some(m => m === 'nsb_barn') || o.mons.some(m => m === 'nsb_snake' || m === 'nsb_drown');
    o.tag = lightTags().includes('潮位');
    return o;
  });
  out.wb1 = r;
  if (!r.entrance) fail.push('沉船灣入口、潮牌沒擺');
  if (!r.warn) fail.push('沉船門口沒警告');
  if (r.map !== 'nsbwb1' || !r.ground) fail.push('沒進到沉船灣第一層 ' + r.map);
  if (!r.newFoes) fail.push('沉船灣沒有新怪 ' + r.mons);
  if (!r.tag) fail.push('狀態列沒有潮位');
  await shot('wreck_f1');
  r = await ev(() => {
    const o = {}, F = nsbLayout('wb', 1), [x, y] = cellXY(F.down); P.x = x; P.y = y; P._path = null; mapStepped(); choose(0);
    o.map = mapId(); const boss = S.ents.find(e => e.boss && !e.dead); o.boss = boss && boss.mon;
    const ch = Object.keys(S.cont).map(Number).filter(k => OB[k] === O.CHEST).map(k => S.cont[k].items.map(i => i.id));
    o.chest = ch.length; o.imports = ch.some(l => l.some(id => id !== 'gold' && !/^nsb_|hs2_pearl/.test(id) && ITEMS[id] && ITEMS[id].t !== 'weapon'));
    o.bossLoot = boss ? boss.inv.map(i => i.id) : [];
    // 潮來了：旋龜王換成潮的那一筆
    window.NSB_FORCE = { tide: 0.05 }; mapTick({}); o.tideBoss = boss && boss.mon;
    // 新招式打十回合（旋龜王的判木之聲）
    if (boss) { const p0 = freeNear(boss.x, boss.y); P.x = p0[0]; P.y = p0[1]; boss.aw = 1; for (let i = 0; i < 10; i++) { P.hp = maxHp(); endTurn(); } o.hpOk = Number.isFinite(P.hp); }
    window.NSB_FORCE = { tide: 0 }; mapTick({}); o.calmBoss = boss && boss.mon;
    return o;
  });
  out.wb2 = r;
  if (r.map !== 'nsbwb2' || r.boss !== 'nsb_turtle') fail.push('船主艙沒有旋龜王 ' + r.map + ' ' + r.boss);
  if (!r.chest || !r.imports) fail.push('沉船的箱子沒有舶來品 ' + r.chest);
  if (!r.bossLoot.includes('nsb_chart') || !r.bossLoot.includes('hs2_pearl')) fail.push('旋龜王沒帶海圖殘片、珍珠 ' + r.bossLoot);
  if (r.tideBoss !== 'nsb_turtle_t' || r.calmBoss !== 'nsb_turtle') fail.push('旋龜王潮來沒變兇 ' + r.tideBoss + r.calmBoss);
  if (!r.hpOk) fail.push('跟旋龜王打十回合 P.hp 壞了');
  await shot('wreck_f2');
  // 委託、打倒首領、交回去
  r = await ev(() => {
    const o = {}; window.NSB_FORCE = { tide: 0 };
    o.take = talk('zy_shipman', 'nsb_qwb'); o.q = !!nsbQ('wb');
    const boss = S.ents.find(e => e.boss && !e.dead); if (boss) killEnt(boss, P);
    o.done = nsbQ('wb') && nsbQ('wb').status; const g = P.gold; o.claim = talk('zy_shipman', 'nsb_qwb'); o.paid = P.gold - g;
    return o;
  });
  out.wbq = r;
  if (!r.q || r.done !== 'done' || r.paid !== 60) fail.push('何老大的委託不對 ' + JSON.stringify(r));
  // 漲潮：淹到腳下，沖回灘上、撿的東西丟一半
  r = await ev(() => {
    const o = {}; reset(); window.NSB_FORCE = {}; S.t = T(8, 1); gotoMap('zhaoyao', 47, 71); nsbEnter('wb');
    const n0 = countItem('hs2_pearl'); addItem('hs2_pearl', 4); addItem('nsb_chart', 1); o.inside = mapId();
    // 退潮時靠近出口不淹；最遠那格的高度
    const F = nsbLayout('wb', 1); o.elev = [Math.min(...F.elev.filter((e, i) => F.dist[i] >= 0)), Math.max(...F.elev)].map(v => +v.toFixed(2));
    window.NSB_FORCE = { tide: 1 }; mapTick({});
    o.back = mapId(); o.pearl = countItem('hs2_pearl') - n0; o.chart = countItem('nsb_chart');
    window.NSB_FORCE = {}; return o;
  });
  out.wash = r;
  if (r.inside !== 'nsbwb1' || r.back !== 'zhaoyao') fail.push('漲潮沒把人沖回灘上 ' + r.back);
  if (r.pearl !== 2 || r.chart !== 0) fail.push('沖走的東西不是一半 ' + JSON.stringify(r));
  // 潮漲一半：低的艙先淹（畫一張）
  r = await ev(() => {
    reset(); S.t = T(8, 1); gotoMap('zhaoyao', 47, 71); nsbEnter('wb'); const o = {};
    window.NSB_FORCE = { tide: 0.7 }; NSB_WB_Q = -1; nsbFlood(true);
    const F = nsbLayout('wb', 1); o.flood = Array.from(GR).filter(g => g === G.NSB_FLOOD).length; o.dry = Array.from(GR).filter(g => g === G.NSB_DECK).length;
    const [ux, uy] = cellXY(F.up); P.x = ux; P.y = uy; o.safeAtExit = GR[K(ux, uy)] !== G.NSB_FLOOD;
    for (let k = 0; k < MW * MH; k++) if ((GR[k] === G.NSB_DECK || GR[k] === G.NSB_WET) && !OB[k] && [1, -1, MW, -MW].some(d => GR[k + d] === G.NSB_FLOOD)) { P.x = k % MW; P.y = (k / MW) | 0; break; }
    return o;
  });
  out.half = r;
  if (!r.flood || !r.dry || !r.safeAtExit) fail.push('潮漲一半時淹的不是遠處低的艙 ' + JSON.stringify(r));
  await shot('wreck_flood');
  await ev(() => { window.NSB_FORCE = {}; nsbOut('wb'); });
  // 海圖殘片四片換羅盤
  r = await ev(() => { addItem('nsb_chart', 4); const l = talk('zy_shipman', 'nsb_chart'); return { got: countItem('nsb_compass'), l }; });
  if (r.got !== 1) fail.push('四片海圖殘片沒換到羅盤');

  /* ---------- 私銅地道 ---------- */
  r = await ev(() => {
    reset(); const o = {}; S.t = T(10, 21); gotoMap('zhennan', 71, 44); festSync();
    o.hatch = OB[K(71, 45)] === O.NSB_HATCH && OB[K(24, 27)] === O.NSB_WELL && OB[K(78, 54)] === O.NSB_GRATE;
    // 找一個有桶、有暗門、兩道梯子的格局
    const st = nsbDS('cu'); st.c = nsbCyc('cu');
    for (let s = 1; s < 400; s++) { st.s = s; const F = nsbLayout('cu', 1); if (F.kegs.length >= 2 && F.marks.length && F.ladders.length === 2) break; }
    P.x = 71; P.y = 44; interactObj(71, 45); o.warn = !!HEAD && /絆線|火藥/.test(HEAD.text); choose(0);
    o.map = mapId(); o.mons = S.ents.filter(e => e.k === 'mon' && !e.dead).map(e => e.mon);
    const F = nsbLayout('cu', 1); o.kegs = F.kegs.length; o.marks = F.marks.length; o.lad = F.ladders.length;
    o.ground = Array.from(GR).filter(g => g === G.NSB_TUN || g === G.NSB_TUNR).length > 50;
    return o;
  });
  out.cu1 = r;
  if (!r.hatch) fail.push('私銅地道的木板、枯井、鐵格沒擺');
  if (!r.warn) fail.push('木板門口沒警告');
  if (r.map !== 'nsbcu1' || !r.ground) fail.push('沒進到私銅地道 ' + r.map);
  if (!r.mons.some(m => m === 'nsb_dog' || m === 'nsb_thug')) fail.push('地道沒有新怪 ' + r.mons);
  if (!r.kegs || !r.marks || r.lad !== 2) fail.push('找不到有桶、暗門、梯子的格局 ' + JSON.stringify(r));
  await shot('tunnel_f1');
  r = await ev(() => {
    const o = {}, F = nsbLayout('cu', 1), st = nsbDS('cu');
    // 撞絆線：問拆不拆
    const [wx, wy] = F.kegs[0].w; P.x = wx - 1; P.y = wy; P._path = null; for (const e of S.ents) if (e.k === 'mon' && mdist(e, P) < 4) e.x = e.y = 0;
    tryMove(1, 0); o.ask = !!HEAD && HEAD.title === '絆線'; o.stay = P.x === wx - 1;
    choose(1); o.over = P.x === wx; o.wireStill = OB[K(wx, wy)] === O.NSB_WIRE;
    // 引怪踩線：怪站上絆線就炸
    const dog = spawnFoe('nsb_dog', wx, wy); dog.dun = 1; P.x = wx - 3; P.y = wy; const hp0 = dog.hp; mapTick({});
    o.kegBoom = (st.boom[1] || []).includes(0); o.dogHurt = dog.dead || dog.hp < hp0;
    // 火星：貼著第二個桶打架
    const [kx, ky] = F.kegs[1].k, q = freeNear(kx, ky); P.x = q[0]; P.y = q[1]; const thug = spawnFoe('nsb_thug', ...freeNear(P.x, P.y)); thug.dun = 1;
    window.NSB_FORCE = { spark: true }; attack(P, thug); window.NSB_FORCE = {};
    o.spark = (st.boom[1] || []).includes(1); o.hpOk = Number.isFinite(P.hp);
    return o;
  });
  out.cuTrap = r;
  if (!r.ask || !r.stay) fail.push('撞絆線沒問');
  if (!r.over || !r.wireStill) fail.push('跨過絆線不對');
  if (!r.kegBoom || !r.dogHurt) fail.push('怪踩絆線沒炸 ' + JSON.stringify(r));
  if (!r.spark) fail.push('貼著桶打架的火星沒點著桶');
  await shot('tunnel_boom');
  r = await ev(() => {
    reset(); const o = {}, F = nsbLayout('cu', 1), st = nsbDS('cu'), m = F.marks[0], k = K(...m.m);
    P.x = m.m[0] - (m.dir === 1 ? 1 : 0); P.y = m.m[1] - (m.dir === 2 ? 1 : 0);
    st.know = 0; interactObj(...m.m); o.locked = OB[k] === O.NSB_MARK;
    // 夜市銅件攤主賣認法
    o.opt = opts('zn_v_tong').some(x => x.act === 'nsb_mark' && !x.dis); talk('zn_v_tong', 'nsb_mark'); o.know = st.know;
    interactObj(...m.m); o.open = OB[k] === 0;
    // 梯子：首領沒倒之前推不開
    const L = F.ladders[0]; interactObj(...L.at); o.ladLocked = mapId() === 'nsbcu1';
    return o;
  });
  out.cuMark = r;
  if (!r.locked || !r.opt || !r.know || !r.open) fail.push('暗門不對 ' + JSON.stringify(r));
  if (!r.ladLocked) fail.push('梯子沒清首領就開了');
  r = await ev(() => {
    const o = {}, F = nsbLayout('cu', 1); talk('zn_general', 'nsb_qcu'); o.q = !!nsbQ('cu');
    const [x, y] = cellXY(F.down); P.x = x; P.y = y; mapStepped(); choose(0); o.map = mapId();
    const rat = S.ents.find(e => e.boss && !e.dead); o.boss = rat && rat.mon; if (!rat) return o;
    const p0 = freeNear(rat.x, rat.y); P.x = p0[0]; P.y = p0[1]; rat.aw = 1; for (let i = 0; i < 10; i++) { P.hp = maxHp(); endTurn(); } o.hpOk = Number.isFinite(P.hp);
    rat.hp = Math.floor(rat.mhp * 0.4); const d0 = mdist(rat, P); mapTick({}); o.fled = rat.fled && mdist(rat, P) > d0; o.fuse = !!nsbDS('cu').fuse;
    o.loot = rat.inv.map(i => i.id); killEnt(rat, P); o.cleared = nsbDS('cu').cleared; o.qdone = nsbQ('cu').status;
    return o;
  });
  out.cuBoss = r;
  if (r.map !== 'nsbcu2' || r.boss !== 'nsb_rat') fail.push('銅窖沒有銅老鼠 ' + r.map + r.boss);
  if (!r.fled || !r.fuse) fail.push('銅老鼠血少沒點引線逃跑 ' + JSON.stringify(r));
  if (!r.hpOk) fail.push('跟銅老鼠打十回合 P.hp 壞了');
  if (!['nsb_ledger', 'nsb_cbox', 'nsb_recipe'].every(i => r.loot.includes(i))) fail.push('銅老鼠沒帶賬冊、私銅、方子 ' + r.loot);
  if (r.cleared !== 1 || r.qdone !== 'done') fail.push('清地道沒記上 ' + JSON.stringify(r));
  await shot('tunnel_f2');
  // 清過以後：梯子通枯井、枯井下得去（捷徑）；存讀檔
  r = await ev(() => {
    reset(); const o = {}; const F = nsbLayout('cu', 1); gotoMap('nsbcu1', ...cellXY(F.up)); const L = F.ladders.find(l => l.i === 0); P.x = L.at[0]; P.y = L.at[1] + 1;
    interactObj(...L.at); choose(0); o.out = mapId() + ':' + P.x + ',' + P.y;
    P.x = 24; P.y = 28; interactObj(24, 27); choose(0); o.back = mapId();
    nsbOut('cu'); addItem('nsb_cbox', 2); addItem('nsb_recipe', 3);
    save(); loadState(localStorage.getItem(SAVE_KEY)); o.kept = S.nsb && S.nsb.cu && S.nsb.cu.cleared === 1 && S.nsb.cu.know === 1 && S.nsb.wb && S.nsb.charts === 1;
    const g = P.gold; talk('zn_shiling', 'nsb_cbox'); o.cbox = P.gold - g; talk('zn_huoqi', 'nsb_recipe'); o.bomb = countItem('zn_bomb');
    return o;
  });
  out.cuOut = r;
  if (!/^zhennan:24,28/.test(r.out)) fail.push('梯子沒通到枯井 ' + r.out);
  if (r.back !== 'nsbcu1') fail.push('清過後枯井下不去');
  if (!r.kept) fail.push('存讀檔後地城進度沒了');
  if (r.cbox !== 10 || r.bomb < 3) fail.push('交私銅、方子不對 ' + JSON.stringify(r));
  // 賬冊：交將軍（器行封七天）／拿去勒索（八折）
  r = await ev(() => {
    const o = {}, st = nsbDS('cu'), tong = S.ents.find(e => e.def === 'zn_tong') || { def: 'zn_tong', k: 'npc' };
    const save0 = JSON.stringify(S.nsb);
    addItem('nsb_ledger', 1); talk('zn_general', 'nsb_ledg'); o.gen = st.led; o.shut = canTrade(tong);
    S.nsb = JSON.parse(save0); addItem('nsb_ledger', 1); const g = P.gold; talk('zn_tong', 'nsb_black'); o.black = S.nsb.cu.led; o.paid = P.gold - g;
    o.cheap = PRICE_MULTS.reduce((m, f) => m * f(tong, 'zn_mirror'), 1);
    return o;
  });
  out.ledger = r;
  if (r.gen !== 'gen' || !/封/.test(r.shut)) fail.push('賬冊交將軍沒封器行 ' + JSON.stringify(r));
  if (r.black !== 'black' || r.paid !== 100 || r.cheap > 0.85) fail.push('拿賬冊勒索不對 ' + JSON.stringify(r));

  // 新敵人一張（在地城裡擺一排）
  await ev(() => { reset(); window.NSB_FORCE = { tide: 0 }; S.t = T(11, 1); const F = nsbLayout('wb', 1); const rm = F.rooms[0] || { x: F.up[0], y: F.up[1] }; gotoMap('nsbwb1', ...cellXY([rm.x, rm.y])); S.ents = S.ents.filter(e => e.k !== 'mon');
    const [x, y] = [P.x, P.y]; ['nsb_snake', 'nsb_barn', 'nsb_drown', 'nsb_turtle', 'nsb_dog', 'nsb_thug', 'nsb_rat', 'nsb_pcap'].forEach((id, i) => { const q = freeNear(x - 3 + (i % 4) * 2, y + (i >> 2 ? 2 : -2)); if (q) { const e = spawnFoe(id, q[0], q[1]); e.aw = 0; } }); });
  await shot('foes');
  await ev(() => { window.NSB_FORCE = {}; });

  const e2 = errs.filter(e => !/favicon|ERR_FILE_NOT_FOUND/.test(e));
  if (e2.length) fail.push('console 錯誤：' + e2.slice(0, 3).join(' / '));
  console.log(JSON.stringify(out, null, 1).slice(0, 4000));
  console.log(fail.length ? '失敗：\n' + fail.join('\n') : 'nsb 全部通過');
  await b.close(); process.exit(fail.length ? 1 : 0);
})();
