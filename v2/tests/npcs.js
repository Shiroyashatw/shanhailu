// V2-BB 人事與傳聞：殺店主→代理→補人、老死立墳、新任三天沒折扣、好感跟著人、傳聞的富脈與異獸、存讀檔、舊存檔、面板。用法：node v2/tests/npcs.js
const { chromium } = require('playwright');
const fs = require('fs');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
const SHOT = '/tmp/v2bb'; fs.mkdirSync(SHOT, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.addInitScript(() => { window.ACT_FAST = true; });   // 跑條立刻完成（act.js）
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForTimeout(500);
  const r = await p.evaluate(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    newGame(); closePanel(); S.ents = S.ents.filter(e => e.k !== 'mon'); P.gold = 500;
    const npc = (id) => S.ents.find(e => e.def === id);
    const calm = () => { P.wanted = 0; S.arrest = null; P.karma = 0; S.favor.v = 0; calmTown(); };
    const toDawn = () => { S.t = (Math.floor((S.t - 360) / 1440) + 1) * 1440 + 360; dawn(); };
    const at = (h) => { S.t = Math.floor(S.t / 1440) * 1440 + h * 60; };
    const R0 = JSON.stringify(SHL_DATA.NPC.RATE); SHL_DATA.NPC.RATE = { field: 0, mid: 0, head: 0, street: 0 };   // 先關掉自然的生老病死，只看測的那幾件

    // 1. 殺掉掌櫃：立墳、世間誌、夥計代理（站到櫃台、店照開）
    const qian = npc('np_qian'), dep = npc('hy_star_dep'); dep.aff = 7; qian.aff = 40;
    P.x = qian.x - 1; P.y = qian.y; killEnt(qian, P); calm();
    const st = S.npc.seats.np_qian;
    ok(!st.p && st.act === 'hy_star_dep' && st.until > day(), '掌櫃死後沒有代理或沒排補人 ' + JSON.stringify(st));
    ok(S.npc.graves.length === 1 && S.npc.graves[0].n === '錢四海' && S.npc.graves[0].cause === 'player' && S.npc.graves[0].dug === 0, '沒立墳');
    ok(S.npc.chron.some(r => r.ev === 'killed' && r.n === '錢四海') && S.npc.chron.some(r => r.ev === 'acting'), '世間誌沒記被殺、代理');
    ok(DEF.hy_star_dep.shop === 'hy_market' && DEF.hy_star_dep.sched === DEF.np_qian.sched, '代理的夥計沒接店');
    at(10); ok(canTrade(dep) === '', '代理期間店沒開：' + canTrade(dep));
    const days = st.until - day(); out.vacDays = days;
    // 2. 幾天後補人：新的人、新的名字與長相；好感歸零（跟著人）；店照開、買得到
    for (let i = 0; i < 12 && !S.npc.seats.np_qian.p; i++) toDawn();
    const q2 = npc('np_qian'), s2 = S.npc.seats.np_qian;
    ok(s2.p && s2.since === day() && !q2.dead && DEF.np_qian.n !== '錢四海' && DEF.np_qian.pid, '幾天後沒補上新掌櫃');
    ok(q2.aff === 0 && !DEF.hy_star_dep.shop && DEF.hy_star_dep.sched !== DEF.np_qian.sched, '新掌櫃帶著前任的好感，或夥計還在代理');
    out.newQian = DEF.np_qian.n; out.look = DEF.np_qian.look;
    at(10); calm(); ok(canTrade(q2) === '' && buy(q2, 0, 1) === '', '新掌櫃的店不能買');

    // 4. 師徒：藥師死了，學徒接位（好感跟著學徒過去），學徒位補新人
    const ap = npc('hy_apoth_dep'), apName = DEF.hy_apoth_dep.n; ap.aff = 33;
    killEnt(npc('np_baizhu'), P); calm();
    for (let i = 0; i < 12 && !S.npc.seats.np_baizhu.p; i++) toDawn();
    ok(DEF.np_baizhu.n === apName && npc('np_baizhu').aff === 33, '藥鋪學徒沒接師父的位或好感沒跟過去');
    ok(S.npc.seats.hy_apoth_dep.p && DEF.hy_apoth_dep.n !== apName && npc('hy_apoth_dep').aff === 0 && !npc('hy_apoth_dep').dead, '學徒位沒補新人');
    ok(GUILD_OF.np_baizhu === 'xuanhu' && ZHU_TEACH.np_baizhu, '懸壺社的師承不在位子上');
    // 世襲：鐵匠死了，接的人同姓
    killEnt(npc('np_shigan'), P); calm();
    for (let i = 0; i < 12 && !S.npc.seats.np_shigan.p; i++) toDawn();
    ok(DEF.np_shigan.n[0] === '石' && DEF.np_shigan.n !== '石敢', '世襲的鐵匠沒照姓：' + DEF.np_shigan.n);
    // 3. 新任三天沒有熟客折扣（地方好感的折價；天星分號本來就不算），第四天才有
    S.favor.v = 60; const sg = npc('np_shigan'), fp = favorPrice(sg); out.fresh = fp;
    ok(fp === 1, '新任第一天就有熟客折扣');
    ok(favorPrice(npc('np_pijiang')) < 1, '老皮匠也沒折扣');
    const sday = S.t; S.t += 1440 * 3; ok(favorPrice(sg) < 1, '新任三天後還沒有折扣 ' + favorPrice(sg)); S.t = sday;
    S.favor.v = 0;

    // 5. 跳時間讓人老死：皮匠 95 歲，只讓 90 歲以上的會死
    const N0 = Object.assign({}, SHL_DATA.NPC), C0 = SHL_DATA.NPC.CAUSE;
    S.npc.seats.np_pijiang.p.born = day() - 95 * 120;
    SHL_DATA.NPC.RATE = { field: 1, mid: 0, head: 0, street: 0 }; SHL_DATA.NPC.CAUSE = { death: 1, migrate: 0, replace: 0, promote: 0 }; SHL_DATA.NPC.AGE_MULT = (a) => a >= 90 ? 1 : 0;
    const g0 = S.npc.graves.length; P.x = 60; P.y = 50; toDawn();
    SHL_DATA.NPC.RATE = { field: 0, mid: 0, head: 0, street: 0 }; SHL_DATA.NPC.CAUSE = C0; SHL_DATA.NPC.AGE_MULT = N0.AGE_MULT;
    const gp = S.npc.graves[S.npc.graves.length - 1];
    ok(S.npc.graves.length === g0 + 1 && gp.n === '龐六' && gp.cause === 'old' && npc('np_pijiang').dead, '老皮匠沒病故立墳');
    ok(S.npc.graves.filter(g => g.cause === 'old').length === 1, '不該死的人也死了');
    npcSync(); ok(OB[K(gp.x, gp.y)] === O.TOMB && graveText(graveAt(K(gp.x, gp.y))).includes('享年 95 歲'), '墳地上沒有那座墳');
    out.grave = graveText(gp);
    for (let i = 0; i < 12 && !S.npc.seats.np_pijiang.p; i++) toDawn();
    ok(S.npc.seats.np_pijiang.p && !npc('np_pijiang').dead && DEF.np_pijiang.shop === 'hy_leather', '皮匠位沒補上');
    out.chron = S.npc.chron.map(chronText);

    // V2-9H：外區三座城不擲每天的生老病死（照排好的日子交棒，npcs_out.js）；告老當天就有人接
    // 前面過了幾天看亂數：超過第 30 天，排好的第一位已經照日子交棒了，所以比的是「擲之前、擲之後有沒有多換人」
    const yh0 = Object.keys(YHO).filter(yhoNew).join();
    SHL_DATA.NPC.RATE = { field: 1, mid: 1, head: 1, street: 1 }; for (const t of YHO_TOWNS) npcDawn(t); SHL_DATA.NPC.RATE = { field: 0, mid: 0, head: 0, street: 0 };
    ok(YHO_TOWNS.every(t => SEAT_DEFS.filter(d => SEAT[d.id].town === t).length === 10) && Object.keys(YHO).every(id => S.npc.seats[id].p) && Object.keys(YHO).filter(yhoNew).join() === yh0, '外區的人照機率換掉了 ' + JSON.stringify([Math.floor(S.t / 1440), yh0, Object.keys(YHO).filter(id => !S.npc.seats[id].p || yhoNew(id))]));
    yhoRetire('zd_tea'); ok(S.npc.seats.zd_tea.p.n === '甄露白' && DEF.zd_tea.shop === 'zd_teashop' && S.npc.chron.some(r => r.ev === 'retire' && r.town === 'zhendong'), '告老當天沒人接');

    // 6. 傳聞：客棧打聽要錢（第一則老闆請）；富脈真的多一處好礦點，異獸真的有一頭赤鬃異豬，殺了掉內丹
    const liu = npc('np_liu'); at(12); P.x = liu.x - 1; P.y = liu.y;
    if (S.ties) delete S.ties.p.np_liu;   // V2-GC：前面殺人若被她看見會記仇、不賣傳聞，這裡只測收費
    // 聽完過 30 分鐘，剛好碰上考績日會多幾則人事傳聞，所以只看「有多」
    const gold0 = P.gold, h0 = S.npc.heard.length; hearRumor(liu); ok(P.gold === gold0 && S.npc.heard.length > h0, '第一則應該不收錢');
    const gold1 = P.gold, h1 = S.npc.heard.length; hearRumor(liu); ok(P.gold === gold1 - 5 && S.npc.heard.length > h1, '第二則應收 5 兩');
    for (let i = 0; i < 60 && !(S.npc.fx.some(f => f.k === 'vein') && S.npc.fx.some(f => f.k === 'beast') && S.npc.heard.some(r => r.kind === 'people')); i++) rumorNew();
    const fv = S.npc.fx.find(f => f.k === 'vein'), fb = S.npc.fx.find(f => f.k === 'beast');
    ok(fv && NODE_AT[K(fv.x, fv.y)] && NODE_AT[K(fv.x, fv.y)].rich && OB[K(fv.x, fv.y)] === fv.o, '富脈的礦點不在地圖上');
    if (fv) { const k = K(fv.x, fv.y), before = countItem(GN[fv.o].item); P.x = fv.x; P.y = fv.y + 1; S.ents = S.ents.filter(e => e.k !== 'mon' || e.core); for (const e of S.ents) if (e.core) { e.x = 5; e.y = 5; e.hx = 5; e.hy = 5; }
      doGather(k); ok(countItem(GN[fv.o].item) - before >= 3, '富脈挖不到多的礦 ' + lastLog()); out.vein = lastLog(); }
    const boar = fb && S.ents.find(e => e.id === fb.id);
    ok(boar && boar.mon === 'redboar' && boar.core && !boar.dead, '異獸沒放出來');
    if (boar) { const gi = S.gitems.length; killEnt(boar, P); ok(S.gitems.slice(gi).some(g => g.id === 'beast_core'), '異豬沒掉內丹'); }
    ok(S.npc.heard.some(r => r.kind === 'vein') && S.npc.heard.some(r => r.kind === 'beast'), '聽過的傳聞沒記下來');
    ok(S.npc.heard.some(r => r.kind === 'people'), '有人事變動卻沒聽到人事傳聞');
    out.rumors = S.npc.heard.map(r => r.text);
    // 過了幾天：富脈收掉
    for (let i = 0; i < 5; i++) toDawn();
    ok(!S.npc.fx.some(f => f.k === 'vein') && !(NODE_AT[K(fv.x, fv.y)] || {}).rich, '富脈過期沒收掉');

    // 7. 存讀檔：新掌櫃的名字、墳、世間誌都在
    const nm = DEF.np_qian.n, ng = S.npc.graves.length; save();
    newGame(); ok(DEF.np_qian.n === '錢四海', '開新局沒換回開局的掌櫃');
    ok(loadState(localStorage.getItem(SAVE_KEY)) && DEF.np_qian.n === nm && S.npc.graves.length === ng, '存讀檔後人事不見了');
    // 舊存檔：沒有 S.npc，有一個死掉的鎮民（舊規則會復活）
    newGame(); const o = JSON.parse(serialize()); delete o.npc; const dz = o.ents.find(e => e.def === 'stall_fish'); dz.dead = 1; dz.deadT = o.t;
    ok(loadState(o) && S.npc && Object.keys(S.npc.seats).length === SEAT_DEFS.length && !S.npc.seats.stall_fish.p && S.npc.heard.length === 0, '舊存檔補不上人事欄位');
    toDawn(); ok(S.npc.seats.stall_fish.p && !npc('stall_fish').dead, '舊存檔死掉的人隔天沒補上');
    SHL_DATA.NPC.RATE = JSON.parse(R0);
    return { fail, out };
  });
  console.log(JSON.stringify(r.out).slice(0, 1500));
  // 截圖：世間誌、打聽傳聞、墳地
  await p.evaluate(() => {
    newGame(); closePanel(); S.ents = S.ents.filter(e => e.k !== 'mon'); const npc = (id) => S.ents.find(e => e.def === id);
    killEnt(npc('np_qian'), P); killEnt(npc('stall_fish'), P); P.wanted = 0; S.arrest = null; calmTown();
    S.npc.seats.np_keeper.p.born = day() - 80 * 120; SHL_DATA.NPC.CAUSE = { death: 1, migrate: 0, replace: 0, promote: 0 }; SHL_DATA.NPC.RATE.field = 1; SHL_DATA.NPC.AGE_MULT = (a) => a >= 75 ? 1 : 0;
    S.t = Math.floor(S.t / 1440) * 1440 + 1800; dawn();
    SHL_DATA.NPC.RATE.field = 0; for (let i = 0; i < 8; i++) { S.t += 1440; dawn(); }
    S.t = Math.floor(S.t / 1440) * 1440 + 13 * 60; charPanel(); PANEL.tab = 'chron'; renderPanel();
  });
  await p.waitForTimeout(300); await p.screenshot({ path: SHOT + '/chron.png' });
  await p.evaluate(() => { closePanel(); const liu = S.ents.find(e => e.def === 'np_liu'); P.x = liu.x - 1; P.y = liu.y; rumorPanel(liu); panelEl.querySelector('[data-act="hear"]').click(); panelEl.querySelector('[data-act="hear"]').click(); });
  await p.waitForTimeout(300); await p.screenshot({ path: SHOT + '/rumor.png' });
  const tomb = await p.evaluate(() => { closePanel(); const g = S.npc.graves; P.x = 57; P.y = 24; P._path = null; return { n: g.length, panel: (interactObj(g[0].x, g[0].y), onmap.textContent) }; /* 墓碑：說明泡泡（act.js） */ });
  await p.waitForTimeout(400); await p.screenshot({ path: SHOT + '/graves.png' });
  await p.evaluate(() => closePanel()); await p.waitForTimeout(300); await p.screenshot({ path: SHOT + '/graves_map.png' });
  if (!tomb.panel.includes('享年')) r.fail.push('撞墓碑沒看到生卒：' + tomb.panel);
  if (errs.length) r.fail.push('頁面錯誤：' + errs.join(' | '));
  await b.close();
  if (r.fail.length) { console.log('失敗：\n' + r.fail.join('\n')); process.exit(1); }
  console.log('npcs：全部通過');
})();
