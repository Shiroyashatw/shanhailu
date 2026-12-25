// V2-1A 世界鐘：開著站著時間會走、人會動；關掉完全不走；每一條「自己停」；T 鍵與點小標；三檔拍長；設定重開還在；
// 玩家連走不多加拍；站著跨過換日（dawn 一次、存讀檔）；店裡站到關門前停、不被抓；餓到門檻前停；上場前停；一拍花的毫秒（灰窯原、官道、鎮西）。
// 最後照玩家的方式實走：一般存檔站 20 秒、開面板停、關面板走，同一處隔一秒拍三張。截圖存到 /tmp/v2live/（SHOTS 環境變數給資料夾就另存一份 jpg）
const { chromium } = require('playwright');
const fs = require('fs');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
const SHOT = '/tmp/v2live'; fs.mkdirSync(SHOT, { recursive: true });
const OUT = process.env.SHOTS_1A || '';
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.NO_TUT = 1; window.LIVE_TEST = 1; });
  const errs = [], fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); return c; };
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  const ev = (f, a) => p.evaluate(f, a);
  const wait = (f, a, ms) => p.waitForFunction(f, a, { timeout: ms || 20000, polling: 50 }).then(() => true, () => false);
  const shot = async (n, keep) => { await p.screenshot({ path: `${SHOT}/${n}.png` }); if (OUT && keep) await p.screenshot({ path: `${OUT}/${n}.jpg`, type: 'jpeg', quality: 72 }); };
  const boot = async () => {
    await p.waitForFunction(() => typeof S !== 'undefined' && S && P && typeof lvFrame === 'function');
    await ev(() => {
      closePanel(); S.ents = S.ents.filter(e => e.k !== 'mon'); P.sat = 80; P.fat = 0; P.hp = maxHp();
      SHL_TIME.weatherHere = () => 'clear';   // 天氣釘成晴：抽到下雨會被「淋雨」的提醒停住，跟這支要量的無關
      window.LVQ = { beats: [], dawn: 0 }; lvBeatAdd(function lvqBeat() { LVQ.beats.push(performance.now()); });
      if (!window.LVQ_D) { window.LVQ_D = 1; const d0 = dawn; dawn = function () { LVQ.dawn++; return d0.apply(this, arguments); }; }
    });
  };
  const calm = () => ev(() => { closePanel(); headClose(); S.ents = S.ents.filter(e => e.k !== 'mon'); for (const e of S.ents) { e._law = 0; if (e.st === 'h') e.st = 'n'; } P.bleed = P.poison = 0; LV_PAUSE = 0; LV_HURT = 0; LV_IN = performance.now(); });
  await p.goto(url); await boot();

  // 1. 預設開、中速；站著時間會走、人會動
  out.def = await ev(() => ({ on: LV.on, sp: LV.sp, live: lvLive() }));
  ok(out.def.on === 1 && out.def.sp === 1 && out.def.live, '預設不是開著、中速 ' + JSON.stringify(out.def));
  await ev(() => { lvSet({ sp: 2 }); window.T0 = S.t; window.POS0 = S.ents.filter(e => !e.dead).map(e => [e.id, e.x, e.y]); });
  const moved = await wait(() => S.t - T0 >= 12 && POS0.some(([id, x, y]) => { const e = S.ents.find(q => q.id === id); return e && (e.x !== x || e.y !== y); }));
  out.stand = await ev(() => ({ dt: S.t - T0, why: lvWhy(), told: LV.told, said: S.log.some(l => /時間會自己走了/.test(l.t)) }));
  ok(moved, '站著不動，時間沒走或沒有人動 ' + JSON.stringify(out.stand));
  ok(out.stand.told && out.stand.said, '第一次自己走沒有說一句');
  ok(await ev(() => S.log.filter(l => /時間會自己走了/.test(l.t)).length === 1), '第一次的說明講了不只一次');

  // 2. 關掉就完全不走；小標收起來
  await ev(() => { lvSet({ on: 0 }); window.T0 = S.t; });
  await p.waitForTimeout(1600);
  out.off = await ev(() => ({ dt: S.t - T0, hid: !document.getElementById('lvseg'), why: lvWhy() }));
  ok(out.off.dt === 0 && out.off.hid && out.off.why === '關', '關掉了還在走 ' + JSON.stringify(out.off));
  await ev(() => lvSet({ on: 1 }));

  // 3. 每一條「自己停」
  const why = (f) => ev(f);
  out.holds = {};
  out.holds.panel = await why(() => { helpPanel(); const w = lvWhy(); return w; });
  await ev(() => { window.T0 = S.t; }); await p.waitForTimeout(1200);
  ok(out.holds.panel === '面板' && await ev(() => S.t === T0), '開著面板沒停 ' + out.holds.panel);
  await ev(() => closePanel());
  out.holds.act = await why(() => { actRing(60, '發呆', () => passTime(60, {})); return lvWhy(); });
  ok(out.holds.act === '跑條', '跑條時沒停 ' + out.holds.act); await wait(() => !ACT);
  out.holds.head = await why(() => { const e = S.ents.find(x => x.k === 'npc' && !x.dead && !DEF[x.def].guard); const fx = P.x, fy = P.y; P.x = e.x; P.y = e.y + 1; UI.interact(e); const w = lvWhy(); headClose(); P.x = fx; P.y = fy; return w; });
  ok(out.holds.head === '對話', '跟人說話時沒停 ' + out.holds.head);
  out.holds.foe = await why(() => { let w = '', dn = false; for (const [dx, dy] of [[3, 0], [-3, 0], [0, 3], [0, -3], [2, 0], [-2, 0], [0, 2], [0, -2]]) { if (!passable(P.x + dx, P.y + dy) || entAt(P.x + dx, P.y + dy)) continue; const f = spawnFoe('wolf', P.x + dx, P.y + dy); f.aw = 1; dn = dangerNear(); w = lvWhy(); S.ents = S.ents.filter(e => e !== f); if (dn) break; } return [w, dn]; });
  ok(out.holds.foe[1] && out.holds.foe[0] === '對峙', '附近有敵人沒停 ' + out.holds.foe);
  out.holds.law = await why(() => { const g = S.ents.find(x => !x.dead && DEF[x.def].guard) || S.ents.find(x => x.k === 'npc'); g._law = 1; const w = lvWhy(); g._law = 0; return w; });
  ok(out.holds.law === '對峙', '被追捕沒停 ' + out.holds.law);
  out.holds.tut = await why(() => { S.tut = { i: 0 }; const w = lvWhy(); delete S.tut; return w; });
  ok(out.holds.tut === '教學', '教學中沒停 ' + out.holds.tut);
  out.holds.hidden = await why(() => { Object.defineProperty(document, 'hidden', { get: () => true, configurable: true }); const w = lvWhy(); delete document.hidden; return [w, document.hidden]; });
  ok(out.holds.hidden[0] === '切走' && out.holds.hidden[1] === false, '分頁切走沒停 ' + out.holds.hidden);
  out.holds.idle = await why(() => { LV_IN = performance.now() - 121000; return lvWhy(); });
  ok(out.holds.idle === '歇著', '兩分鐘沒動沒停 ' + out.holds.idle);
  await wait(() => lvTag(LV_WHY) === '歇著' && document.querySelector('#lvseg .lvt').textContent === '歇著', null, 5000);
  await shot('idle');
  await p.mouse.move(640, 300); await p.mouse.move(660, 320);   // 真的動一下滑鼠
  ok(await wait(() => lvWhy() === ''), '動了滑鼠還是歇著 ' + await ev(() => lvWhy()));
  out.holds.bleed = await why(() => { P.bleed = 2; const w = lvWhy(); P.bleed = 0; return w; });
  ok(/^流血/.test(out.holds.bleed), '流血沒停 ' + out.holds.bleed);
  out.holds.hurt = await why(() => { const h = P.hp; const o = sickTick; sickTick = function () { P.hp -= 0.5; }; lvTick(); sickTick = o; const w = lvWhy(); return [w, P.hp < h]; });
  ok(/^掉血/.test(out.holds.hurt[0]), '站著掉血沒停 ' + out.holds.hurt);
  await p.keyboard.press('Shift');   // 動一下就繼續
  ok(await ev(() => !/^掉血/.test(lvWhy())), '按了鍵還停在掉血');
  out.holds.reg = await why(() => { let on = 1; lvHoldAdd(() => (on ? '測試：測試停一下。' : '')); const a = lvWhy(); on = 0; return [a, lvWhy()]; });
  ok(out.holds.reg[0] === '測試：測試停一下。' && out.holds.reg[1] === '', 'lvHoldAdd 沒作用 ' + out.holds.reg);
  await calm();

  // 4. T 鍵暫停、點小標繼續、點速度換檔
  await p.keyboard.press('KeyT');
  out.pause = await ev(() => ({ why: lvWhy(), log: S.log.slice(-1)[0].t }));
  ok(out.pause.why === '暫停' && /暫停/.test(out.pause.log), 'T 沒暫停 ' + JSON.stringify(out.pause));
  await wait(() => document.querySelector('#lvseg .lvp').classList.contains('ps'), null, 3000);
  await ev(() => { window.T0 = S.t; }); await p.waitForTimeout(1200);
  ok(await ev(() => S.t === T0), '暫停了還在走');
  await shot('pause', 1);
  await p.click('#lvseg .lvp');
  ok(await ev(() => lvWhy() === ''), '點 ▶ 沒繼續 ' + await ev(() => lvWhy()));
  ok(await wait(() => S.t > T0, null, 6000), '繼續之後沒在走');
  await p.click('#lvseg .lvs');
  ok(await ev(() => LV.sp === 0 && document.querySelector('#lvseg .lvs').textContent === '慢'), '點速度沒換到慢');

  // 5. 速度三檔的拍長（量相鄰兩拍的間隔）
  out.iv = {};
  for (const sp of [0, 1, 2]) {
    await calm(); await ev((sp) => { lvSet({ sp }); LVQ.beats = []; }, sp);
    await wait(() => { LV_IN = performance.now(); return LVQ.beats.length >= 4; }, null, 30000);
    const g = await ev(() => { const B = LVQ.beats, d = B.slice(1).map((t, i) => t - B[i]); return d.reduce((a, v) => a + v, 0) / d.length; });
    out.iv[sp] = Math.round(g);
    const want = [2000, 1000, 500][sp]; ok(g >= want * 0.95 && g <= want * 1.6 + 120, `第 ${sp} 檔的拍長 ${g} 不是 ${want}`);
  }

  // 6. 設定重開還在
  await ev(() => lvSet({ sp: 0 })); await p.reload(); await boot();
  out.keep = await ev(() => ({ on: LV.on, sp: LV.sp, told: LV.told }));
  ok(out.keep.on === 1 && out.keep.sp === 0 && out.keep.told === 1, '重開後設定不見了 ' + JSON.stringify(out.keep));
  await ev(() => lvSet({ on: 0 })); await p.reload(); await boot();
  await ev(() => { window.T0 = S.t; }); await p.waitForTimeout(1500);
  ok(await ev(() => LV.on === 0 && S.t === T0), '關掉後重開又在走');
  await ev(() => lvSet({ on: 1, sp: 2 })); await calm();

  // 7. 玩家連走時不會多加拍：找一段 12 格沒人沒東西的路，按住方向鍵來回走
  const row = await ev(() => {
    for (let y = 5; y < MH - 5; y++) for (let x = 5; x < MW - 20; x++) { let okk = true; for (let i = 0; i <= 12 && okk; i++) okk = passable(x + i, y) && !entAt(x + i, y) && ZN[K(x + i, y)] < 0 && OB[K(x + i, y)] !== O.DOOR; if (okk && inTown(x, y)) return [x, y]; }
    return null;
  });
  if (ok(row, '找不到一段直路')) {
    await ev((r) => { P.x = r[0]; P.y = r[1]; LVQ.beats = []; window.T0 = S.t; window.MVT = []; const m0 = moveEnt; moveEnt = function (e) { if (e === P) MVT.push(performance.now()); return m0.apply(this, arguments); }; }, row);
    for (const k of ['ArrowRight', 'ArrowLeft']) { await p.keyboard.down(k); await p.waitForTimeout(1300); await p.keyboard.up(k); }
    await wait(() => !playerBusy(performance.now()));
    // 只數第一步到最後一步之間的拍：放開鍵站著以後本來就會有拍，機器忙時問得晚會多數到
    out.walk = await ev(() => ({ beats: LVQ.beats.filter(t => t > MVT[0] && t < MVT[MVT.length - 1]).length, mv: MVT.length, dt: S.t - T0 }));
    ok(out.walk.mv >= 6 && out.walk.beats <= 1, '連走時多加了拍 ' + JSON.stringify(out.walk));
  }

  // 8. 站著跨過一次換日：dawn 只跑一次、存檔讀得回來
  await calm();
  await ev(() => { LVQ.dawn = 0; S.t = Math.floor(S.t / 1440 + 1) * 1440 + 352; window.T0 = S.t; window.D0 = day(); });
  ok(await wait(() => { LV_IN = performance.now(); return S.t >= T0 + 16; }, null, 30000), '站著跨不過 06:00 ' + await ev(() => [S.t - T0, lvWhy()]));
  out.dawn = await ev(() => { save(); const t = S.t, n = LVQ.dawn; loadState(localStorage.getItem(SAVE_KEY)); return { n, back: S.t === t, why: lvWhy() }; });
  ok(out.dawn.n === 1 && out.dawn.back, '換日次數不對或讀檔不對 ' + JSON.stringify(out.dawn));
  await boot(); await calm();

  // 9. 店裡站到關門前會停、不被抓
  const home = await ev(() => {
    for (const e of S.ents) { const d = DEF[e.def]; if (e.dead || e.k !== 'npc' || !d.bed || !d.sleep || d.guard || d.fence) continue; const z = ZN[K(d.bed[0], d.bed[1])];
      if (z < 0 || !BLD[z].doors.some(([x, y, dd]) => dd.night && !dd.inner)) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [0, 2], [-2, 0], [0, -2]]) { const x = d.bed[0] + dx, y = d.bed[1] + dy, k = K(x, y); if (ZN[k] === z && passable(x, y) && !entAt(x, y) && GR[k] !== G.FIELD) return { id: e.id, x, y, b: d.bed, n: BLD[z].n }; } }
    return null;
  });
  if (ok(home, '找不到晚上會鎖門、有人住的房子')) {
    await ev((h) => { const e = S.ents.find(q => q.id === h.id); e.x = h.b[0]; e.y = h.b[1]; P.x = h.x; P.y = h.y; P.tres = 0; S.t = Math.floor(S.t / 1440 + 1) * 1440 + 1250; window.T0 = S.t; window.L0 = S.log.length; }, home);
    ok(await wait(() => { LV_IN = performance.now(); return /^擅闖/.test(LV_WHY); }, null, 20000), '關門前沒停 ' + await ev(() => [S.t % 1440, lvWhy()]));
    await p.waitForTimeout(1500);
    out.tres = await ev(() => ({ hm: S.t % 1440, tres: P.tres || 0, wanted: P.wanted || 0, arrest: !!S.arrest, said: S.log.slice(L0).filter(l => /要關門了/.test(l.t)).length }));
    ok(out.tres.hm < 1260 && !out.tres.tres && !out.tres.wanted && !out.tres.arrest && out.tres.said === 1, '站在屋裡被當成擅闖或沒說一句 ' + JSON.stringify(out.tres));
    await shot('tres', 1);
    await ev(() => { P.x = 60; P.y = 60; unstick(); });
  }
  await calm();

  // 10. 餓到門檻前停：不掉血
  await ev(() => { P.sat = 0.5; P.hp = maxHp() - 5; window.H0 = P.hp; window.L0 = S.log.length; });
  ok(await wait(() => { LV_IN = performance.now(); return /^餓了/.test(LV_WHY); }, null, 20000), '餓到門檻沒停 ' + await ev(() => [P.sat, lvWhy()]));
  await p.waitForTimeout(1200);
  out.hunger = await ev(() => ({ sat: P.sat, hp: P.hp, h0: H0, said: S.log.slice(L0).some(l => /餓得撐不住/.test(l.t)) }));
  ok(out.hunger.sat > 0 && out.hunger.hp >= out.hunger.h0 && out.hunger.said, '餓到掉血或沒說一句 ' + JSON.stringify(out.hunger));
  await ev(() => { P.sat = 80; P.hp = maxHp(); });

  // 11. 報了名的大賽輪到你：停下說一句（不自動棄權）
  out.cup = await ev(() => {
    headClose(); S.cup = undefined; P.gold = 300; S.t = 1440 * 70 + 600; mapTick({}); cupGo('jw', 'post'); mapTick({}); const s = cupSign('jw'); cupGo('jw', 0); mapTick({});
    draw(performance.now());   // 日期一次跳到冬天，換季重畫整張圖的那一格要一秒多（機器忙時十幾秒）：先畫掉，下面 8 秒只量那句話
    const hd = HEAD ? (HEAD.kind + ':' + (HEAD.e ? eName(HEAD.e) : '')) : ''; headClose();   // 比賽日有人上前搭話（頭上的按鈕）：照實關掉再看
    return { s, hd, turn: !!cupTurn(CUP.jw), why: lvWhy() };
  });
  ok(out.cup.s && out.cup.turn && /^上場/.test(out.cup.why), '輪到你上場沒停 ' + JSON.stringify(out.cup));
  ok(await wait(() => { LV_IN = performance.now(); if (HEAD) headClose(); return S.log.slice(-4).some(l => /輪到你上場了/.test(l.t)); }, null, 8000), '輪到你上場沒說一句');
  await ev(() => { S.cup = undefined; S.t = 1440 * 71 + 600; });
  await calm();

  // 12. 一拍花多少毫秒：人最多的幾張圖；順便找最花時間的掛鉤
  out.ms = await ev(() => {
    const r = {}, H0 = hookRun;
    for (const [m, x, y] of [['wild', 100, 20], ['guandao', 64, 38], ['zhenxi', 70, 53]]) {
      if (!MAPS[m]) continue; gotoMap(m, x, y); unstick(); S.ents = S.ents.filter(e => e.k !== 'mon' || mdist(e, P) > 12); P.sat = 80; P.hp = maxHp();
      for (let i = 0; i < 5; i++) lvTick();   // 暖身
      const T = {}, R0 = UI.refresh; UI.refresh = function () { const t = performance.now(); try { return R0.apply(this, arguments); } finally { T['UI.refresh'] = (T['UI.refresh'] || 0) + performance.now() - t; } };
      hookRun = function (f, a, b) { const t = performance.now(); try { return H0(f, a, b); } finally { const k = f.name || '?'; T[k] = (T[k] || 0) + performance.now() - t; } };
      lvStatReset(); for (let i = 0; i < 40; i++) lvTick(); hookRun = H0; UI.refresh = R0;
      const s = lvStat(); r[m] = { ents: S.ents.length, avg: +s.avg.toFixed(2), max: +s.max.toFixed(2), top: Object.entries(T).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => k + ' ' + (v / 40).toFixed(2)) };
    }
    gotoMap('wild', 100, 20); unstick(); return r;
  });
  console.log('一拍毫秒', JSON.stringify(out.ms));

  // 13. 照玩家的方式實走：一般存檔（第 3 天中午）、中速、站 20 秒、開背包停、關掉再走、同一處隔一秒拍三張
  await ev(() => { lvSet({ sp: 1 }); gotoMap('wild', 100, 20); S.t = 1440 * 2 + 720; P.x = 92; P.y = 44; unstick(); save(); });
  await p.reload(); await boot();
  await p.mouse.move(700, 400);
  await ev(() => { window.T0 = S.t; window.POS0 = S.ents.filter(e => !e.dead && mdist(e, P) <= 14).map(e => [e.id, e.x, e.y]); });
  const snaps = [];
  for (let i = 0; i < 3; i++) { await shot('walk' + i, i === 0); snaps.push(await ev(() => S.ents.filter(e => !e.dead && mdist(e, P) <= 30).map(e => e.id + ':' + e.x + ',' + e.y).join('|'))); await p.mouse.move(700 + i * 5, 400); await p.waitForTimeout(1000); }
  for (let i = 0; i < 17; i++) { await p.mouse.move(700 + (i % 2) * 6, 410); await p.waitForTimeout(1000); }
  out.real = await ev(() => ({ dt: S.t - T0, moved: POS0.filter(([id, x, y]) => { const e = S.ents.find(q => q.id === id); return e && (e.x !== x || e.y !== y); }).length, n: POS0.length, stat: lvStat() }));
  out.real.snapDiff = [snaps[0] !== snaps[1], snaps[1] !== snaps[2]];
  ok(out.real.dt >= 20 && out.real.moved >= 2, '站 20 秒世界沒怎麼動 ' + JSON.stringify(out.real));
  ok(out.real.snapDiff[0] || out.real.snapDiff[1], '隔一秒拍的三張，人都沒動');
  await p.keyboard.press('KeyI');
  ok(await ev(() => !!PANEL), '按 I 沒開背包');
  await ev(() => { window.T0 = S.t; }); await p.waitForTimeout(2200);
  out.panelStop = await ev(() => ({ dt: S.t - T0, badge: document.querySelector('#lvseg .lvp').classList.contains('ps') }));
  ok(out.panelStop.dt === 0 && out.panelStop.badge, '開著背包世界還在走 ' + JSON.stringify(out.panelStop));
  await shot('panel', 1);
  await p.keyboard.press('Escape');
  ok(await wait(() => !PANEL && S.t > T0, null, 8000), '關了背包世界沒再走');
  await p.keyboard.press('KeyH');
  await wait(() => !!PANEL); await p.click('#panel .hcat:nth-child(1)').catch(() => {});
  await p.locator('#panel .tab', { hasText: '時間' }).first().click().catch(() => {});
  out.help = await ev(() => ({ on: !!panelEl.querySelector('.tab.on') && panelEl.querySelector('.tab.on').textContent, txt: /世界鐘/.test(panelEl.textContent) }));
  ok(out.help.on === '時間' && out.help.txt, '說明沒有「時間」頁 ' + JSON.stringify(out.help));
  await shot('help', 1);
  await p.locator('#panel .opt', { hasText: '快' }).first().click();
  ok(await ev(() => LV.sp === 2), '說明頁點「快」沒換');
  await p.locator('#panel .opt', { hasText: '關掉世界鐘' }).first().click();
  ok(await ev(() => LV.on === 0 && /打開世界鐘/.test(panelEl.textContent)), '說明頁關不掉');
  await p.locator('#panel .opt', { hasText: '打開世界鐘' }).first().click();
  await p.keyboard.press('Escape');

  // 玩家那邊（不是自動化）：預設關，資訊列沒有小標，站著時間不走；說明頁打開後才走，重開還記得
  { const q = await b.newPage({ viewport: { width: 1280, height: 800 } });
    await q.addInitScript(() => { window.NO_TUT = 1; Object.defineProperty(navigator, 'webdriver', { get: () => false }); });
    await q.goto(url); await q.waitForFunction(() => typeof S !== 'undefined' && S && typeof lvLive === 'function');
    await q.evaluate(() => { try { localStorage.removeItem(LV_KEY); } catch (e) { /* 沒有就算了 */ } }); await q.reload(); await q.waitForFunction(() => typeof S !== 'undefined' && S && typeof lvLive === 'function');
    await q.keyboard.press('Escape'); const t0 = await q.evaluate(() => { closePanel(); return S.t; }); await q.mouse.move(600, 400); await q.waitForTimeout(2600);
    out.real = await q.evaluate((t0) => ({ on: LV.on, live: lvLive(), dt: S.t - t0, seg: !!document.querySelector('#lvseg') }), t0);
    ok(out.real.on === 0 && !out.real.live && out.real.dt === 0 && !out.real.seg, '玩家那邊預設不是關著 ' + JSON.stringify(out.real));
    await q.evaluate(() => lvSet({ on: 1 })); await q.reload(); await q.waitForFunction(() => typeof S !== 'undefined' && S && typeof lvLive === 'function');
    ok(await q.evaluate(() => LV.on === 1 && lvLive()), '玩家自己打開後重開沒記得'); await q.evaluate(() => localStorage.removeItem(LV_KEY)); await q.close(); }

  console.log(JSON.stringify(out));
  console.log('ERRS', JSON.stringify(errs.slice(0, 8)));
  const all = fail.concat(errs);
  console.log(all.length ? 'FAIL ' + JSON.stringify(all, null, 1) : 'live ok');
  await b.close();
  process.exit(all.length ? 1 : 0);
})();
