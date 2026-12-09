// V2-P 露宿與營火：鎮裡不能生火、沒柴不能生火、生火扣柴且有火的物件、火會燒完、火旁寒意、露宿回復與鋪蓋、夜警擲中冒出野獸並驚醒、野獸走近也會醒、存讀檔
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.addInitScript(() => { window.ACT_FAST = true; });   // 跑條立刻完成（act.js）
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForTimeout(500);
  const r = await p.evaluate(() => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const a = AREAS.find(a => a[0] === '青霧藥林'); let spot = null;
    for (let r = 0; r < 8 && !spot; r++) for (let dy = -r; dy <= r && !spot; dy++) for (let dx = -r; dx <= r; dx++) {
      const x = a[1] + dx, y = a[2] + dy;
      if (passable(x, y) && !campBan(x, y) && !OB[K(x, y)] && DIRS.every(([u, v]) => !OB[K(x + u, y + v)] && passable(x + u, y + v) && !ROAD[K(x + u, y + v)])) { spot = [x, y]; break; }
    }
    // 冬天第 10 日 hour 點、指定天候；野外的野獸先清掉（夜警另外測）
    const reset = (hour, wx) => { newGame(); closePanel(); S.ents = S.ents.filter(e => e.k !== 'mon'); S.t = (3 * 30 + 9) * 1440 + hour * 60; SHL_TIME._force({ wx }); P.x = spot[0]; P.y = spot[1]; P.inv = P.inv.filter(i => !['wood', 'wood_wet', 'tinder', 'bedroll'].includes(i.id)); };
    const risk0 = campRisk;

    // 1. 鎮裡不能生火；鎮裡的 R 照舊坐一小時、不開露宿選單
    reset(20, 'clear'); addItem('wood', 4); addItem('tinder', 1); P.x = START_POS[0]; P.y = START_POS[1];
    ok(!campLight() && !fires().length && countItem('wood') === 4, '鎮裡生得了火');
    let t0 = S.t; rest(); ok(!PANEL && S.t - t0 === 60, '鎮裡按休息應該坐一小時');
    // 2. 沒柴（或柴不夠）、沒火折子不能生火
    reset(20, 'clear'); addItem('tinder', 1); ok(!campLight() && !fires().length, '沒柴生得了火');
    addItem('wood', 1); ok(!campLight() && !fires().length, '一根柴生得了火');
    reset(20, 'clear'); addItem('wood', 2); ok(!campLight(), '沒火折子、野營不到 10 生得了火');
    // 3. 生火：柴 −2、火折子 −1、花 1 小時、旁邊多一個擋路的營火；晴天 2 根燒 4 小時
    reset(20, 'clear'); addItem('wood', 5); addItem('tinder', 1); t0 = S.t;
    ok(campLight(), '生火失敗 ' + S.log.slice(-1)[0].t);
    const f = S.fires[0], fk = f && K(f.x, f.y);
    out.light = { wood: countItem('wood'), tinder: countItem('tinder'), mins: S.t - t0, burn: f && (f.until - S.t) / 60, at: f && [f.x - P.x, f.y - P.y] };
    ok(countItem('wood') === 3 && countItem('tinder') === 0 && S.t - t0 === 60, '生火的耗用不對 ' + JSON.stringify(out.light));
    ok(f && mdist(f, P) === 1 && OB[fk] === O.CAMPFIRE && !passable(f.x, f.y), '旁邊沒有營火物件');
    ok(f && f.until - S.t === 240, '晴天 2 根柴應燒 4 小時');
    ok(LIGHTS.some(L => L.camp && L.x === f.x && L.y === f.y), '營火沒有發光');
    ok(campTags().includes('營火'), '狀態卡沒有營火的狀態');
    addWood(f, 1); ok(f.until - S.t === 360 && countItem('wood') === 2, '添一根柴應多燒 2 小時');
    // 雨天 1 根 1 小時；濕柴生火多半小時、燒 ×0.75；大雨沒遮蔽生不起火
    reset(20, 'snow'); addItem('wood_wet', 2); addItem('tinder', 1); t0 = S.t; campLight();
    out.wet = { mins: S.t - t0, burn: S.fires[0] && (S.fires[0].until - S.t) / 60 };
    ok(out.wet.mins === 90 && out.wet.burn === 1.5, '雪天濕柴生火應花 1.5 小時、燒 1.5 小時 ' + JSON.stringify(out.wet));
    reset(20, 'downpour'); addItem('wood', 2); addItem('tinder', 1); ok(!campLight(), '大雨沒遮蔽生得了火');
    addItem('tarp', 1); ok(campLight() && S.tarp, '有油布棚大雨應該先搭棚再生火');
    // 4. 火會燒完：燒著 → 餘燼 → 灰 → 隔天天亮清掉
    reset(20, 'clear'); addItem('wood', 2); addItem('tinder', 1); campLight(); const g = S.fires[0], gk = K(g.x, g.y);
    P.x += 6; passTime(g.until - S.t + 2, { safe: 1 }); ok(OB[gk] === O.EMBERS && passable(g.x, g.y), '燒完應該變餘燼');
    passTime(62, { safe: 1 }); ok(OB[gk] === O.ASHES, '餘燼應該變灰');
    passTime((3 * 30 + 10) * 1440 + 362 - S.t, { safe: 1 }); ok(OB[gk] === 0 && !fires().length, '灰隔天天亮應該清掉');
    // 5. 火旁寒意下降（晴夜每小時 −4），離開又上升
    reset(22, 'clear'); addItem('wood', 6); addItem('tinder', 1); campLight(); addWood(S.fires[0], 4); P.cold = 50;
    passTime(60, { safe: 1 }); out.coldNear = +(P.cold - 50).toFixed(2); ok(Math.abs(out.coldNear + 4) < 0.01, '火旁寒意應每小時 −4，是 ' + out.coldNear);
    P.x -= 4; const c1 = P.cold; passTime(60, { safe: 1 }); out.coldAway = +(P.cold - c1).toFixed(2); ok(out.coldAway > 0, '離開火邊寒意應上升');
    // 6. 露宿：有火回復 50、沒火 25、鋪蓋 ×1.25；睡到 05:00；實際扣的疲累跟算的一樣
    campRisk = () => 0;
    reset(21, 'clear'); addItem('wood', 8); addItem('tinder', 1); campLight(); addWood(S.fires[0], 6);
    const sNear = sleepInfo(); addItem('bedroll', 1); const sBed = sleepInfo(); P.x -= 4; const sDark = sleepInfo(); P.x += 4;
    out.rec = { fire: sNear.rec, bed: sBed.rec, dark: sDark.rec, hours: sNear.hours };
    ok(sNear.rec === 50 && sBed.rec === 62.5 && sDark.rec === 31.25 && sNear.hours === 7, '露宿回復量不對 ' + JSON.stringify(out.rec));
    P.fat = 80; P.hp = 40; campSleep();
    out.slept = { clock: clockOf(S.t % 1440), fat: +P.fat.toFixed(2), hp: +P.hp.toFixed(1) };
    ok(out.slept.clock === '05:00' && Math.abs(P.fat - (80 - 62.5)) < 0.01 && P.hp > 40, '露宿結果不對 ' + JSON.stringify(out.slept));
    reset(21, 'blizzard'); const sHarsh = sleepInfo(); ok(sHarsh.rec === 12.5 && sHarsh.harsh, '大雪沒火沒遮蔽應回復 12.5，是 ' + sHarsh.rec);
    // 鎮外按 R 出露宿選單，「坐一會兒」照舊一小時
    reset(12, 'clear'); rest(); ok(PANEL && panelEl.textContent.includes('露宿') && panelEl.textContent.includes('睡到 20:00'), '鎮外按休息沒出露宿選單');
    t0 = S.t; panelEl.querySelector('[data-act="sit"]').click(); ok(!PANEL && S.t - t0 === 60, '坐一會兒應該一小時');
    // 7. 夜警擲中：6–8 步外冒出一隻察覺你的野獸、睡到一半被叫醒，牠會走過來
    campRisk = () => 1;
    reset(22, 'clear'); const n0 = S.ents.length; campSleep();
    const foe = S.ents.slice(n0).find(e => e.camp);
    out.watch = foe && { mon: foe.mon, d: mdist(foe, P), aw: foe.aw, clock: clockOf(S.t % 1440), log: S.log.slice(-3).map(l => l.t) };
    ok(foe && foe.aw && mdist(foe, P) >= 6 && mdist(foe, P) <= 8, '夜警沒放敵人或位置不對 ' + JSON.stringify(out.watch));
    ok(S.t < (3 * 30 + 10) * 1440 + 300 && S.log.some(l => l.t.startsWith('夜警')) && S.log.some(l => l.t === '你被驚醒了。'), '夜警沒把人叫醒');
    const d0 = mdist(foe, P); let dmin = d0; for (let i = 0; i < 12; i++) { waitTurn(); dmin = Math.min(dmin, mdist(foe, P)); } ok(dmin < d0, '夜警的野獸沒有走過來');   // 繞過樹石時距離會先變遠，看這幾步裡最近的一次
    // 沒擲中，但原本在附近的野獸走過來，也會醒
    campRisk = () => 0;
    reset(22, 'clear'); const w = spawnFoe('wolf', P.x + 9, P.y); alertFoe(w, false); t0 = S.t; campSleep();
    out.near = { mins: S.t - t0, d: mdist(w, P) };
    ok(S.t - t0 < 7 * 60 && S.log.some(l => l.t === '你被驚醒了。'), '野獸走近沒把人叫醒 ' + JSON.stringify(out.near));
    // 夜警機率（舊版 campRisk）：冬夜晴 22 點在青霧藥林（低險地 ×0.6）
    campRisk = risk0; reset(22, 'clear'); out.risk = +campRisk(S.t).toFixed(3); ok(out.risk > 0.12 && out.risk < 0.16, '冬夜在藥林的夜警機率應約 0.14，是 ' + out.risk);
    // 提燈：睡覺時熄掉不耗油，醒來自己點上（V2-AB）
    campRisk = () => 0; reset(21, 'clear'); addItem('lantern', 1); addItem('veg_oil', 1); lightUse('lantern'); const oil0 = P.lights.lantern.until - S.t;
    campSleep(); campRisk = risk0; out.lamp = [oil0, P.lights.lantern && P.lights.lantern.until - S.t, clockOf(S.t % 1440)];
    ok(out.lamp[1] === oil0 && out.lamp[2] === '05:00', '提燈睡覺時還在燒油或醒來沒點上 ' + out.lamp);
    // 8. 存讀檔後火還在
    reset(20, 'clear'); addItem('wood', 2); addItem('tinder', 1); campLight(); const h = S.fires[0], hk = K(h.x, h.y), sv = serialize();
    newGame(); ok(OB[hk] === 0, '新遊戲還留著火'); ok(loadState(sv) && OB[hk] === O.CAMPFIRE && S.fires.length === 1 && LIGHTS.some(L => L.camp), '讀檔後火不見了');
    // 9. 遮蔽（V2-LC）：十里亭底下、坑道口旁大雪不算沒遮蔽、不用搭油布棚，露宿選單寫出來；野地照舊算沒遮蔽
    reset(21, 'blizzard'); ok(sleepInfo().harsh && !sheltered(), '野地大雪應該算沒遮蔽');
    gotoMap('guandao', 95, 32); P.x = 95; P.y = 32; S.ents = S.ents.filter(e => e.k !== 'mon');
    out.ting = { sh: shelterAt(P.x, P.y), harsh: sleepInfo().harsh };
    rest(); out.ting.menu = !!PANEL && panelEl.textContent.includes('十里亭底下淋不著雨'); closePanel();
    ok(out.ting.sh === '十里亭' && !out.ting.harsh && out.ting.menu, '十里亭不算遮蔽 ' + JSON.stringify(out.ting));
    gotoMap('wild', spot[0], spot[1]); const pk = ksBuilt.wild.picks.find(([x, y, i]) => KS_PICKS[i].id === 'YK-12');   // YK-11 在赤石廢礦裡，整片本來就算礦坑口
    out.keng = pk && shelterAt(pk[0] + 1, pk[1]); ok(out.keng === '坑道口' && !shelterAt(pk[0] + 3, pk[1]), '坑道口不算遮蔽 ' + out.keng);
    SHL_TIME._force({});
    return { fail, out };
  });
  console.log(JSON.stringify(r.out));
  console.log(r.fail.length ? 'FAIL\n' + r.fail.join('\n') : 'PASS');
  console.log('ERRS', JSON.stringify(errs.slice(0, 8)));
  await b.close();
  if (r.fail.length || errs.length) process.exit(1);
})();
