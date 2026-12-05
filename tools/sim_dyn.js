#!/usr/bin/env node
/* 《山海錄》DEV-DYN 動態地點與事件的模擬（SPEC-DYN 5.5、8.4、10.9、第 15 節待驗算；AC-DYN-20–25、30–32、47）
 * 在 headless Chromium 裡載入真的遊戲（index.html），用 _debug.newDay 逐日日結，不走畫面。
 * 用法：node tools/sim_dyn.js [種子數=200] [日數=120] [模式…]
 *   模式：none（不介入，預設）、raid（見營就清：營滿 2 日即清光）、b60（匪勢 60 起手、不介入）、tide（每次獸潮都沒守住）、
 *         walker（腳本玩家：每日在兩鎮與野外之間走 3 趟、一半時間在鎮上；量「每日遇到幾件新事」與發現率）
 *   例：node tools/sim_dyn.js 200 120 none raid b60 tide
 *   DEV-SEASON-1：每個模式多印 tidesPerSeason（每種子每年各季的獸潮次數，SPEC-SEASON 第 12 節第 4 項）；模式 noseason＝季節表關掉（_debug.season(false)）的對照組
 *       node tools/sim_dyn.js 30 120 walker
 * 輸出：各模式的平均同時點數（祭壇外）、各類平均座數與次數、沒有點的日子比例、B 與兩鎮 P／O 的平均與分布、
 *       流寇營「任一連續 30 日至少生成 1 座」的種子比例、AC 門檻對照。--json 只印 JSON。
 */
'use strict';
const path = require('path');
const { chromium } = require('playwright');
const { serve } = require(path.join(__dirname, '..', 'tests', 'lib-serve.js'));

const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const SEEDS = +(args[0] || 200), DAYS = +(args[1] || 120);
const MODES = args.slice(2).length ? args.slice(2) : ['none'];
const JSON_ONLY = process.argv.includes('--json');

// 頁面裡跑一個模式（所有種子）；回傳彙總
function pageSim(o) {
  const G = window.SHL, D = window.SHL_DATA, DY = window.SHL_DYN;
  const KINDS = ['camp', 'den', 'fair', 'relic', 'ruin'];
  const acc = { days: 0, live: 0, zero: 0, kind: {}, spawn: {}, B: [], P: { huiyao: [], duyin: [] }, O: { huiyao: [], duyin: [] }, Bmax: 0, campGap: [], lock30: 0, seedsOkLock: 0,
    b50back: 0, ruinMax: 0, pLow30: 0, pulseViol: 0, capViol: 0, hideout: 0, tides: 0, tideS: [0, 0, 0, 0], hurts: 0, typeViol: 0, cdViol: 0, life: {}, offP: [], offB: [], dPmax: 0, newPerDay: [], found: 0, foundDays: [], neverFound: 0, spawnedSeen: 0 };
  KINDS.forEach((k) => { acc.kind[k] = 0; acc.spawn[k] = 0; acc.life[k] = []; });
  let events = [];
  G.onEvent((id, data) => events.push([id, data]));
  for (let seed = 1; seed <= o.seeds; seed++) {
    G.restart(seed * 7919 + 11, 'drifter');
    const S = G.state, W = S.world;
    G._debug.setNoise(true);
    G._debug.dyn(o.mode !== 'off'); // off＝對照組：同樣的種子、沒有動態地點
    G._debug.season(o.mode !== 'noseason'); // DEV-SEASON：noseason＝季節表只留既有三條規則的對照組
    if (o.mode === 'b60') W.region.B = 60;
    S.hp = 9999; S.loc = 'huiyao'; S.scene = 'town';
    events = [];
    const born = {}, lastGone = {}, campDays = [], evLast = {}; let campNone = 0, campNoneMax = 0;
    let reached50 = o.mode !== 'b60';
    let lowRun = 0, lowHit = false, prevP = { huiyao: W.towns.huiyao.P, duyin: W.towns.duyin.P };
    for (let d = 2; d <= o.days + 1; d++) {
      if (o.mode === 'tide') { W.towns.huiyao.Geff = 0; W.towns.duyin.Geff = 0; if (W.tide) W.tide.kills = 0; }
      const pu = JSON.parse(JSON.stringify(S.dyn.pulse));
      Object.keys(pu).forEach((k) => { if (k !== 'B' && (Math.abs(Math.max(-2, Math.min(2, pu[k].P))) > 2 + 1e-9)) acc.pulseViol++; });
      const n0 = events.length;
      S.t = (d - 1) * 1440; G._debug.newDay(d);
      // 這一天的事件
      events.slice(n0).forEach(([id, x]) => {
        if (id === 'dyn.spawn') {
          acc.spawn[x.kind] = (acc.spawn[x.kind] || 0) + 1; born[x.id] = { d, kind: x.kind, slot: x.slot };
          if (x.kind === 'camp') campDays.push(d);
          if (x.kind === 'hideout' || x.kind === 'lair') acc.hideout++;
          const L = DY.SLOTS[x.slot], need = D.DYN.KINDS[x.kind] && D.DYN.KINDS[x.kind].slot; if (L && need && !L.types.includes(need)) acc.typeViol++;
          const g = lastGone[x.slot]; if (g && d - g.d <= (g.cleared ? 10 : 5) && x.kind !== 'altar') acc.cdViol++;
        } else if (id === 'dyn.gone' && x.why !== 'held') {
          // 冷卻：流寇營被清剿 10 日、其餘 5 日（玩家清光的營在清光那天就開始算，人離開後隔天才收掉）
          const b = born[x.id]; if (b && b.kind !== 'altar') { acc.life[b.kind] && acc.life[b.kind].push(d - b.d); const g = lastGone[b.slot]; if (!(x.why === 'player' && g && g.d >= d - 1)) lastGone[b.slot] = { d, cleared: b.kind === 'camp' && (x.why === 'gov' || x.why === 'player') }; }
        }
      });
      // 玩家：見營就清（營滿 2 日）
      if (o.mode === 'raid') DY.sites().filter((s) => s.kind === 'camp' && s.state === 'active' && d - s.born >= 2).forEach((s) => { DY.simClear(s.id); lastGone[s.slot] = { d, cleared: true }; });
      if (o.mode === 'tide' && W.tide) W.tide.kills = 0;
      // 統計
      const live = DY.sites().filter((s) => (s.state === 'active' || s.state === 'held') && s.kind !== 'altar' && s.kind !== 'patch');
      acc.days++; acc.live += live.length; if (!live.length) acc.zero++;
      KINDS.forEach((k) => { acc.kind[k] += live.filter((s) => s.kind === k && s.state === 'active').length; });
      // 上限（AC-DYN-4）
      const byB = {}; live.forEach((s) => { byB[s.block] = (byB[s.block] || 0) + 1; });
      Object.keys(byB).forEach((b) => { if (byB[b] > D.DYN.BLOCKS[b].cap) acc.capViol++; });
      if (live.length > D.DYN.REGION_CAP) acc.capViol++;
      KINDS.forEach((k) => { const n = live.filter((s) => s.kind === k && s.state === 'active').length; if (D.DYN.KINDS[k].cap && n > D.DYN.KINDS[k].cap) acc.capViol++; });
      const seenBK = {}; live.forEach((s) => { if (s.state !== 'active') return; const key = s.block + s.kind; if (seenBK[key]) acc.capViol++; seenBK[key] = 1; });
      const slots = {}; DY.sites().forEach((s) => { if (slots[s.slot]) acc.capViol++; slots[s.slot] = 1; });
      // 事件節流（AC-DYN-40）：每鎮城內 ≤ 2、同一建築 ≤ 1、城內＋勢力 ≤ 4、勢力 ≤ 1、同事件同地點 10 日冷卻
      const evs = (S.dyn.ev || []).filter((e) => e.state === 'open' && (e.src === 'town' || e.src === 'fac'));
      ['huiyao', 'duyin'].forEach((t) => { if (evs.filter((e) => e.src === 'town' && e.town === t).length > 2) acc.evViol = (acc.evViol || 0) + 1; });
      const bl = {}; evs.forEach((e) => { if (e.src === 'town' && e.bld) { if (bl[e.bld]) acc.evViol = (acc.evViol || 0) + 1; bl[e.bld] = 1; } });
      if (evs.length > 5 || evs.filter((e) => e.src === 'fac').length > 1) acc.evViol = (acc.evViol || 0) + 1; // DEV-EVT（SPEC-EVT 4.4）：小＋中 ≤ 5
      const mid = evs.filter((e) => DY.EVDEF[e.key].tier === 'm'); if (mid.length > 2 || ['huiyao', 'duyin', 'poxiao'].some((t) => mid.filter((e) => e.town === t).length > 1)) acc.evViol = (acc.evViol || 0) + 1; // 中：灰窯原 2、每鎮 1
      (S.dyn.ev || []).forEach((e) => { if (e.born === d && (e.src === 'town' || e.src === 'fac')) { const k = e.key + '@' + (e.place || e.town); if (evLast[k] !== undefined && d - evLast[k] < 10) acc.evViol = (acc.evViol || 0) + 1; evLast[k] = d; } });
      acc.evOpen = (acc.evOpen || 0) + evs.length; acc.evMax = Math.max(acc.evMax || 0, evs.length);
      acc.ruinMax = Math.max(acc.ruinMax, live.filter((s) => s.kind === 'ruin').length);
      const B = W.region.B; acc.B.push(B); acc.Bmax = Math.max(acc.Bmax, B); if (B <= 50) reached50 = true;
      ['huiyao', 'duyin'].forEach((t) => { acc.P[t].push(W.towns[t].P); acc.O[t].push(W.towns[t].O); acc.dPmax = Math.max(acc.dPmax, Math.abs(W.towns[t].P - prevP[t])); prevP[t] = W.towns[t].P; });
      const off = DY.info().off; acc.offP.push(off.P.huiyao); acc.offB.push(off.B);
      if (live.some((s) => s.kind === 'camp' && s.state === 'active')) campNone = 0; else { campNone++; campNoneMax = Math.max(campNoneMax, campNone); }
      if (W.towns.huiyao.P <= 16) { lowRun++; if (lowRun >= 30) lowHit = true; } else lowRun = 0;
      if (W.tide && W.tide.start === d) { acc.tides++; acc.tideS[Math.floor((d - 1) / 30) % 4]++; }
      if ((W.hurt.huiyao || 0) === d || (W.hurt.duyin || 0) === d) acc.hurts++;
    }
    // 流寇營不鎖死：任一連續 30 日至少生成 1 座（AC-DYN-25／30）
    let ok = true; const cd = [1].concat(campDays, [o.days + 2]);
    for (let i = 1; i < cd.length; i++) if (cd[i] - cd[i - 1] > 30) ok = false;
    if (ok) acc.seedsOkLock++;
    if (campNoneMax < 30) acc.seedsCampAlive30 = (acc.seedsCampAlive30 || 0) + 1;
    if (reached50) acc.b50back++;
    if (lowHit) acc.pLow30++;
  }
  const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
  const pct = (a, q) => { const b = a.slice().sort((x, y) => x - y); return b.length ? b[Math.min(b.length - 1, Math.floor(q * b.length))] : 0; };
  const dist = (a) => ({ mean: +mean(a).toFixed(2), p5: +pct(a, 0.05).toFixed(2), p50: +pct(a, 0.5).toFixed(2), p95: +pct(a, 0.95).toFixed(2), min: +Math.min(...a).toFixed(2), max: +Math.max(...a).toFixed(2) });
  const out = { mode: o.mode, seeds: o.seeds, days: o.days, liveMean: +(acc.live / acc.days).toFixed(2), zeroShare: +(acc.zero / acc.days).toFixed(3), kindMean: {}, spawnPer120: {}, lifeMean: {},
    B: dist(acc.B), P: { huiyao: dist(acc.P.huiyao), duyin: dist(acc.P.duyin) }, O: { huiyao: dist(acc.O.huiyao), duyin: dist(acc.O.duyin) }, Bmax: acc.Bmax,
    campNoLock30: +(acc.seedsOkLock / o.seeds).toFixed(3), campAlive30: +((acc.seedsCampAlive30 || 0) / o.seeds).toFixed(3), b60back50: +(acc.b50back / o.seeds).toFixed(3), ruinMax: acc.ruinMax, pLow30seeds: acc.pLow30,
    capViol: acc.capViol, evViol: acc.evViol || 0, evOpenMean: +((acc.evOpen || 0) / acc.days).toFixed(2), evOpenMax: acc.evMax || 0, typeViol: acc.typeViol, cdViol: acc.cdViol, hideoutLair: acc.hideout, tidesPerSeed: +(acc.tides / o.seeds).toFixed(2), tidesPerSeason: acc.tideS.map((n) => +(n / o.seeds / (o.days / 120)).toFixed(2)), hurtsPerSeed: +(acc.hurts / o.seeds).toFixed(2),
    offPhuiyao: dist(acc.offP), offB: dist(acc.offB), dPmax: +acc.dPmax.toFixed(2) };
  KINDS.forEach((k) => { out.kindMean[k] = +(acc.kind[k] / acc.days).toFixed(3); out.spawnPer120[k] = +((acc.spawn[k] || 0) / o.seeds * (120 / o.days)).toFixed(2); out.lifeMean[k] = +mean(acc.life[k]).toFixed(2); });
  return out;
}

// 腳本玩家（AC-DYN-47、D-6、D-7）：每日 08:00 起在兩鎮與野外之間走 3 趟、一半時間在鎮上；遇事一律選第一個選項、戰鬥直接打贏。
function pageWalker(o) {
  const G = window.SHL, D = window.SHL_DATA, DY = window.SHL_DYN;
  const res = { days: 0, newThings: 0, by: {}, foundDelay: [], spawned: 0, found2: 0, evConc: [], evConcMax: 0, roadDyn: 0, encounters: 0, tier: {}, mKey: {} };
  let ev = []; G.onEvent((id, x) => ev.push([id, x]));
  // DEV-NODE：只算原本的 15 個地點（地點模板開的新地點不在這張名單裡，動態空位也沒有把它們算進 near；SPEC-NODE Q5）
  const towns = ['huiyao', 'duyin'], wilds = ['chakou', 'qingwu', 'chishi', 'kugu', 'fuzhao', 'guyao', 'jiku', 'shigu', 'poxiao', 'yizhan'];
  const resolve = () => {
    for (let i = 0; i < 12; i++) {
      const S = G.state;
      if (S.scene === 'event' && S.event) { if (S.event.result) G.eventDone(); else { const E = S.event.dyn || D.EVENTS.find((x) => x.id === S.event.id); const op = (E.opts || []).find((x) => !x.off); if (op) G.eventChoose(op.k); else G.eventDone(); } continue; }
      if (S.scene === 'combat') { S.combat.enemies.forEach((e) => { if (e.hp > 0) G._debug.killEnemy(e); }); G._debug.victory(); continue; }
      if (S.scene === 'loot') { G.lootDone(); continue; }
      if (S.scene === 'law') { S.scene = 'town'; S.case = null; continue; }
      break;
    }
  };
  for (let seed = 1; seed <= o.seeds; seed++) {
    G.restart(seed * 104729 + 3, 'drifter');
    const S = G.state; S.silver = 5000; ev = [];
    const born = {};
    let pick = seed;
    // FIX-DYN：原本 pick * 1103515245 超出浮點精度、低位全是偶數，只走得到一半的野外點、鎮永遠是灰窯；改用 Math.imul 並取高位
    const next = (arr) => { pick = (Math.imul(pick, 1103515245) + 12345) & 0x7fffffff; return arr[(pick >>> 16) % arr.length]; };
    for (let day = 1; day <= o.days; day++) {
      const d0 = G.dayOf(S.t);
      const n0 = ev.length; const roadBefore = res.roadDyn;
      // 3 趟：鎮 → 野外 → 鎮 → 鎮（另一鎮），中間在鎮上待著（聽傳聞、看委託板）
      const plan = [next(wilds), next(towns), next(towns)];
      for (const to of plan) {
        S.hp = G.maxHp(); S.food = 100; S.fat = 0; S.cold = 0; S.dead = null;
        S.equip.bag = null; for (let i = 14; i < S.pack.length; i++) S.pack[i] = null; // UI-D：行囊改 25 格、包囊改加負重；腳本玩家照舊的 14 格、不加負重（量的是事件頻率，不跟著玩家的行囊變）
        if (S.scene !== 'town' && S.scene !== 'wild' && S.scene !== 'dungeon' && S.scene !== 'map') resolve();
        if (to === S.loc) continue;
        const l0 = S.loc; S.dest = to; G.travel(); if (S.loc === l0 && (S.scene === 'town' || S.scene === 'wild')) { S.dest = to; G.travel(); } // 「…再按一次才動身」：照玩家按第二次
        res.encounters += S.scene === 'event' ? 1 : 0;
        if (S.scene === 'event' && S.event && S.event.id === 'dyn' && S.event.road) res.roadDyn++;
        resolve();
        if (G.state.dead) break;
        if (D.NODES[S.loc].kind !== 'town') { G.explore(); resolve(); }
        else { if (G.state.rumors.length < 3) { S.townTab = D.PLACES[S.loc].buildings.find((b) => D.BUILDINGS[b].type === 'inn') || null; if (S.townTab) G.hearRumor(); S.townTab = null; } }
        // 查探手上的動態點傳聞
        const r = S.rumors.find((x) => x.kind === 'site' && x.node === S.loc); if (r) { G.investigate(r.id); resolve(); }
      }
      // 剩下的時間在鎮上睡到隔天 08:00
      const to = (d0) * 1440 + 8 * 60; if (S.t < to) { S.scene = D.NODES[S.loc].kind === 'town' ? 'town' : 'wild'; G._debug.passTime((to - S.t) / 60, { food: 0, fat: 0 }); }
      resolve();
      ev.slice(n0).forEach(([id, x]) => {
        if (id === 'dyn.spawn') { born[x.id] = G.dayOf(S.t); res.spawned++; }
        if (id === 'dyn.found') { res.newThings++; res.by.found = (res.by.found || 0) + 1; res.found2++; if (born[x.id]) res.foundDelay.push(G.dayOf(S.t) - born[x.id]); }
        if (id === 'dyn.ev.start') { const k = x.key; const src = /^ev_(caravan|escort_raid|deserter|lost_herbalist|bonepicker|collapsed)$/.test(k) ? 'road' : /^(rit_|fest_|cal_)/.test(k) ? 'cal' : /^wx_/.test(k) ? 'wx' : /^fac_/.test(k) ? 'fac' : 'town';
          // 城內事件：玩家看得到所在那鎮的才算；路上：遇到才算；曆法：開始那天算
          if ((DY.EVDEF[k] || {}).tier === 'm') res.mKey[k] = (res.mKey[k] || 0) + 1; // DEV-FIX9：中事件各自一年幾次（九 24 天星大集）
          if (src === 'town' && x.town && x.town !== S.loc && (DY.EVDEF[k] || {}).tier !== 'm') return; // DEV-EVT：中事件別鎮的街上告示也貼（SPEC-EVT 3.1），在哪鎮都算
          res.newThings++; res.by[src] = (res.by[src] || 0) + 1;
          const tier = (DY.EVDEF[k] || D.DYN_EVENTS.find((e) => e.id === k) || {}).tier || '?'; res.tier[tier] = (res.tier[tier] || 0) + 1; } // DEV-EVT：三級分類計數（SPEC-EVT 待驗算第 1 項）
        if (id === 'evt.start') { res.newThings++; res.by.evt = (res.by.evt || 0) + 1; res.tier.l = (res.tier.l || 0) + 1; }
      });
      const conc = (S.dyn.ev || []).filter((e) => e.state === 'open' && (e.src === 'town' || e.src === 'fac')).length; res.evConc.push(conc); res.evConcMax = Math.max(res.evConcMax, conc);
      res.days++;
      if (S.dead) break;
    }
  }
  const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
  return { mode: 'walker', seeds: o.seeds, days: o.days, perDay: +(res.newThings / res.days).toFixed(3), daysPerThing: +(res.days / Math.max(1, res.newThings)).toFixed(2), by: Object.fromEntries(Object.entries(res.by).map(([k, v]) => [k, +(v / res.days).toFixed(3)])),
    foundDelayMean: +mean(res.foundDelay).toFixed(2), foundShare: +(res.found2 / Math.max(1, res.spawned)).toFixed(3), evConcMean: +mean(res.evConc).toFixed(2), evConcMax: res.evConcMax, roadDynShare: +(res.roadDyn / Math.max(1, res.encounters)).toFixed(3),
    tier: Object.fromEntries(Object.entries(res.tier).map(([k, v]) => [k, +(v / res.days).toFixed(3)])), daysPerTier: Object.fromEntries(Object.entries(res.tier).map(([k, v]) => [k, +(res.days / v).toFixed(2)])),
    mPerYear: Object.fromEntries(Object.entries(res.mKey).map(([k, v]) => [k, +((v * 120) / res.days).toFixed(2)])) };
}

module.exports = { pageSim, pageWalker };
if (require.main === module) (async () => {
  const srv = await serve();
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto('http://127.0.0.1:' + srv.address().port + '/index.html?seed=1&fresh=1&origin=drifter&fx=0&walk=0');
  await page.waitForFunction(() => window.SHL && window.SHL_DYN);
  const out = [];
  for (const mode of MODES) {
    const t0 = Date.now();
    const r = mode === 'walker' ? await page.evaluate(pageWalker, { seeds: SEEDS, days: DAYS }) : await page.evaluate(pageSim, { seeds: SEEDS, days: DAYS, mode });
    r.ms = Date.now() - t0; out.push(r);
    if (!JSON_ONLY) console.log(JSON.stringify(r));
  }
  if (JSON_ONLY) console.log(JSON.stringify(out, null, 1));
  await browser.close(); srv.close();
})();
