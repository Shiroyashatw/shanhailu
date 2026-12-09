// V2-FB 邪派共用框架：存檔補欄位、投名狀與入夥、升階發記號、差事逾期、帶寨旗進城被攔（頭上選項）、目擊者告發與身分曝光、
// 正派的門不讓進、叛寨與追殺、賠錢了結、交帳、清匪委託不接、勢力面板「門派」頁、狀態牌、說明頁。截圖存到 /tmp/v2fb/
const { chromium } = require('playwright');
const fs = require('fs');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
const SHOT = '/tmp/v2fb'; fs.mkdirSync(SHOT, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
  await p.addInitScript(() => { window.ACT_FAST = true; window.STIR_OFF = true; });
  const errs = [], fail = [], ok = (c, m) => { if (!c) fail.push(m); };
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.player);
  const ev = (f, a) => p.evaluate(f, a);
  const shot = async (name) => { await p.waitForTimeout(300); await p.screenshot({ path: `${SHOT}/${name}.png` }); };
  const R = {};
  await ev(() => { closePanel(); S.ents = S.ents.filter(e => e.k !== 'mon'); S.t = 1440 + 10 * 60; P.gold = 2000; P.hp = 999; npcSync(); UI.refresh(); });

  // 0. 舊存檔：沒有 S.evil、S.qq 也讀得進來，補預設；S.v 還是 3
  R.load = await ev(() => { const o = JSON.parse(serialize()); delete o.evil; delete o.qq; const r = loadState(o); return [r, S.v, evS().in, Array.isArray(evS().wit), qqS().stall]; });
  ok(R.load[0] !== false && R.load[1] === 3 && R.load[2] === null && R.load[3] && R.load[4] === 0, '舊存檔補欄位不對：' + R.load);

  // 1. 投名狀：沒劫過不收；劫過、交 15 兩就入夥；升階要門功與事蹟，升小頭目發寨旗
  R.oath = await ev(() => {
    evOath('qq'); const a = evOathGive('silver'); evS().oath.rob = 1; const g = P.gold, b = evOathGive('silver');
    const n0 = evNext().every(c => c.ok); evS().merit = 12; evFeat('qq:top'); const n1 = evNext().every(c => c.ok); evPromote();
    return [/劫/.test(a), g - P.gold, evIn(), n0, n1, evS().rank, countItem('qq_flag')];
  });
  ok(R.oath[0] && R.oath[1] === 15 && R.oath[2] === 'qq' && !R.oath[3] && R.oath[4] && R.oath[5] === 1 && R.oath[6] === 1, '投名狀、升階不對：' + R.oath);

  // 2. 差事：每天一件（世界種子），接了逾期扣門功
  R.job = await ev(() => { evS().offer = null; const id = evOffer(), id2 = evOffer(); evJobTake(); const m = evS().merit; S.t += 3 * 1440; dawn(); return [id === id2, !!EVIL.qq.jobs[id], evS().job, m - evS().merit]; });
  ok(R.job[0] && R.job[1] && R.job[2] === null && R.job[3] === 1, '差事逾期不對：' + R.job);

  // 3. 帶寨旗進灰窯南門：差役攔下，頭上選項（截圖），認了記通匪 +8、旗充公、身分曝光、好感 −10
  await ev(() => { S.t = day() * 1440 - 1440 + 10 * 60; evGateP = () => 1; const T = MAPS.wild.town, [gx, gy] = T.gates[0]; P.x = gx; P.y = gy + 1; WAS_OUT = true; P.x = gx; P.y = gy; blackTick(); UI.refresh(); });
  R.gate = await ev(() => HEAD && HEAD.e ? [DEF[HEAD.e.def].guard ? 1 : 0, HEAD.rows()[0].map(o => o.act).join()] : null);
  ok(R.gate && R.gate[0] && /evg_own,evg_talk,evg_bribe,evg_flee/.test(R.gate[1]), '帶旗進城沒被攔：' + R.gate);
  await shot('10_gate_flag_question');
  R.own = await ev(() => { const w0 = lawSt().w, f0 = fvState('huiyao').v; headDo('evg_own'); return [lawSt().w - w0, countItem('qq_flag'), !!evS().outed.huiyao, f0 - fvState('huiyao').v]; });
  ok(R.own[0] >= 8 && R.own[1] === 0 && R.own[2] && R.own[3] >= 10, '認了的結果不對：' + R.own);

  // 4. 正派的門：身分曝光的鎮，藥鋪不讓進（門口的人伸手攔）
  R.door = await ev(() => {
    const B = BLD[BIDX.hy_apoth], [dx, dy] = B.doors[0]; const out = DIRS.map(([a, c]) => [dx + a, dy + c]).find(([x, y]) => passable(x, y) && ZN[K(x, y)] !== BIDX.hy_apoth);
    P.x = out[0]; P.y = out[1]; const r = tryMove(dx - out[0], dy - out[1]); return [r, P.x === out[0] && P.y === out[1]];
  });
  ok(R.door[0] === false && R.door[1], '身分曝光還進得了藥鋪：' + R.door);

  // 5. 目擊者：入夥後幹壞事被看見記下來；人在鎮上每天擲 0.15，中了在那鎮曝光
  R.wit = await ev(() => {
    evS().outed = {}; evS().wit = []; const e = S.ents.find(x => x.k === 'npc' && !x.dead && !DEF[x.def].fence && inTown(x.x, x.y));
    for (const f of DEED_HOOKS) f('steal', { seen: true, witnesses: [e], victim: null, value: 1 });
    const n = evS().wit.length; P.x = e.x + 1; P.y = e.y; let i = 0; for (; i < 300 && !evS().outed.huiyao; i++) { evS().witDay = {}; evWitRoll(); }
    return [n, !!evS().outed.huiyao];
  });
  ok(R.wit[0] === 1 && R.wit[1], '目擊者告發不對：' + R.wit);

  // 6. 清匪的委託不接
  R.quest = await ev(() => questTake({ kind: 'clear', enemy: 'bandit', status: 'open', title: 'x' }, true));
  ok(R.quest === false, '入夥了還能接清匪委託');

  // 7. 勢力面板「門派」頁（截圖）、狀態牌、說明頁
  await ev(() => { addItem('qq_flag', 1); evS().wit.push({ id: 'x', t: 'huiyao', d: day() }); evS().offer = null; P.x = 84; P.y = 50; UI.refresh(); facPanel('evil'); });
  R.panel = await ev(() => [panelEl.querySelector('.tab.on').textContent, /窮奇寨/.test(panelEl.textContent), /寨旗/.test(panelEl.textContent), /窮奇寨・小頭目/.test($('tags').textContent), helpPages().some(h => h[0] === '門派')]);
  ok(R.panel[0] === '門派' && R.panel.every(Boolean), '門派頁、狀態牌或說明頁不對：' + R.panel);
  await shot('11_panel_evil');
  await ev(() => closePanel());

  // 8. 叛寨：寨旗沒交回敵意 50；出城擲追殺（敵意 ≥30 才有）；賠錢了結；不能再入
  R.leave = await ev(() => { evLeave(false); const h = evS().host.qq; let hit = 0; P.x = 70; P.y = 62; for (let i = 0; i < 200 && !hit; i++) { evS().huntDay = 0; evHuntRoll(); hit = S.ents.some(e => e.mon === 'qq_hunter' && !e.dead); } const g = P.gold, c = evPayCost('qq'); evPayOff('qq'); return [h, hit, g - P.gold === c, evS().host.qq, evIn()]; });
  ok(R.leave[0] === 50 && R.leave[1] && R.leave[2] && R.leave[3] === 0 && R.leave[4] === null, '叛寨、追殺、了結不對：' + R.leave);

  // 9. 交帳：脫離後在鴉衛面前把事說清楚，身分曝光解除
  R.conf = await ev(() => {
    S.ents = S.ents.filter(e => e.mon !== 'qq_hunter'); let c = S.ents.find(e => e.def === 'yc_crow'); if (!c) { c = mkNpc(DEF.yc_crow); c.id = 'yc_crow'; S.ents.push(c); }
    c.st = 'n'; placeNear(P, c.x, c.y + 1); interactPanel(c); const has = HEAD.rows()[0].some(o => o.act === 'evconf'); headDo('evconf'); return [has, Object.keys(evS().outed).length];
  });
  ok(R.conf[0] && R.conf[1] === 0, '交帳不對：' + R.conf);

  console.log(JSON.stringify(R));
  const all = fail.concat(errs);
  console.log(all.length ? 'FAIL ' + JSON.stringify(all, null, 1) : 'evil ok'); process.exitCode = all.length ? 1 : 0;
  await b.close();
})();
