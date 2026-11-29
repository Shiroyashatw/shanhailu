/* 《山海錄》DEV-SICK 驗收 8 的玩家（SPEC-SICK 第 4 節第 8 條）：兇名、野營 0、沒有火折子，不進城，只靠生吃與流浪商人在野外過日子。
 * tools/sim_sick.js（Node，多種子算比例）與 tests/e2e-devsick.js（瀏覽器，固定種子實際跑一次）共用這一個函式：
 *   agent10(window, 天數) → { dead, cause, days, met, bought, raw, fire, nights, hunts, … }
 * 只呼叫遊戲對外的函式（跟按按鈕等價）；不改規則。G._debug.passTime 只用在「坐著不做事」與「半夜沒火醒來」兩處。
 */
// 做法（「守火」）：哪裡有貨郎就去哪裡補火折子與乾餅；火一生起來就不讓它熄（白天也添柴，人留在火邊採藥、撿柴），
// 少做事（疲累 60 以上就坐在火邊歇著）；餓了先吃乾餅，沒有就生吃；有病找對症的藥。
function agent10(W, days) {
  const G = W.SHL, S = G.state, PD = W.SHL_PEDDLER, SK = W.SHL_SICK, D = W.SHL_DATA;
  const rec = { met: 0, bought: {}, raw: 0, nights: 0, fire: 0, treat: 0, sold: 0, moves: 0 };
  const hour = () => (S.t % 1440) / 60;
  const settle = () => {
    for (let g = 0; g < 200 && !S.dead; g++) {
      if (S.scene === 'event') { const ev = S.event; if (!ev) { G.enterHere(); continue; } if (ev.result) { G.eventDone(); continue; } const E = ev.dyn || D.EVENTS.find((x) => x.id === ev.id); const o = E.opts.find((x) => /leave|detour|pay|flee/.test(x.k)) || E.opts[0]; G.eventChoose(o.k); continue; }
      if (S.scene === 'combat') { const c = S.combat; c._n = (c._n || 0) + 1; const pi = S.pack.findIndex((x) => x && x.k === 'pot_hp'); if (S.hp < G.maxHp() * 0.45 && pi >= 0) G.combatAction('item', pi); else if (c._n > 30 || (S.hp < G.maxHp() * 0.35 && !c.ctx.noRetreat)) G.combatAction('retreat'); else G.combatAction('attack'); continue; }
      if (S.scene === 'loot') { G.lootDone(); continue; }
      if (S.scene === 'map') { G.enterHere(); continue; }
      return;
    }
  };
  const nFood = () => G.countItem('bread') + G.countItem('ration') + G.countItem('meat');
  const eat = (thr) => {
    for (let g = 0; g < 6 && S.food < thr && !S.dead; g++) {
      let i = S.pack.findIndex((x) => x && (x.k === 'ration' || x.k === 'bread'));
      if (i < 0) { i = S.pack.findIndex((x) => x && SK.rawOf(x.k) && x.k !== 'ghost_mush'); if (i >= 0) rec.raw++; }
      if (i < 0) return; G.useItem(i); settle();
    }
  };
  const treat = () => { for (let i = 0; i < S.pack.length && SK.list().length; i++) { const it = S.pack[i]; if (it && SK.wouldTreat(it)) { G.useItem(i); rec.treat++; } } };
  const peddle = () => {
    if (!PD.here()) return false; rec.met++;
    S.pack.forEach((it, i) => { if (it && ['herb_zx', 'leaf_qx', 'vine_du', 'hide', 'leech_gland', 'blood_moss', 'ore_fe'].includes(it.k)) { for (let n = it.n; n > 0 && PD.capLeft() > 0; n--) { if (!PD.sell(i, 1)) break; rec.sold++; } } });
    const want = { tinder: 2, bread: 10, wood: G.countItem('wood') < 4 ? 4 : 0, pot_hp: S.silver > 60 ? 1 : 0 };
    Object.keys(want).forEach((k) => { for (let g = 0; g < 12 && G.countItem(k) < want[k]; g++) { const r = PD.rows(), i = r.findIndex((x) => x.k === k); if (i < 0 || S.silver < r[i].price) break; if (!PD.buy(i, 1)) break; rec.bought[k] = (rec.bought[k] || 0) + 1; } });
    S.overlay = null; return true;
  };
  const go = (to) => { if (S.loc === to) return true; const p = G.travelPreview(to); if (!p.edges.length) return false; G.selectDest(to); G.travel(); if (S.dest === to) G.travel(); settle(); rec.moves++; return S.loc === to; };
  const nWood = () => G.countItem('wood') + G.countItem('wood_wet');
  const keepFire = (h) => { if (!S.fire) return; const per = G.burnHours(), left = G.fireInfo().mins / 60; const nd = Math.ceil(Math.max(0, Math.min(11.5, h) - left) / per); if (nd > 0) G.addWood(Math.min(nd, nWood())); };
  const light = () => { if (S.fire || S.scene !== 'wild') return; if (nWood() < 2) { G.gatherWood(); settle(); } if (G.lightInfo().ok) { G.lightFire(); settle(); if (S.fire) rec.fire++; } };
  const wilds = ['chakou', 'qingwu', 'kugu', 'chishi']; // 不去腐骨沼（柴少、沼屍沼蛭兇、會得瘴病）
  const t00 = S.t, end = S.t + days * 1440;
  for (let guard = 0; guard < days * 30 && S.t < end && !S.dead; guard++) {
    treat(); peddle();
    const h = hour();
    // 夜裡：有火就添滿睡 8 小時；沒火也只能睡
    if (h >= 20 || h < 5) {
      if (S.fire) keepFire(9); else light();
      if (S.fire) { const si = G.sleepInfo(); if (si.short) G.addWood(Math.min(si.short, nWood())); }
      eat(45);
      const t0 = S.t; G.campSleep(); if (S.t === t0) G.campSleep(); if (S.t === t0) G._debug.passTime(1); rec.nights++; settle();
      continue;
    }
    // 缺火折子或吃的：去今天有貨郎的地方（白天 05:00–20:00 才在）
    const needGo = (!S.fire && G.countItem('tinder') < 1) || nFood() < 2;
    if (needGo && !PD.here()) {
      const today = PD.today().filter((l) => wilds.includes(l) && l !== S.loc).map((l) => [l, G.travelPreview(l).hours]).filter((x) => x[1] <= 4).sort((a, b) => a[1] - b[1]);
      if (today.length && h < 16) { if (S.fire) keepFire(0); go(today[0][0]); peddle(); continue; }
    }
    // 沒事就回岔口（柴多、有水、險低）守火
    if (S.loc !== 'chakou' && !PD.here() && !S.fire && h < 17) { go('chakou'); continue; }
    light();
    eat(30);
    // 白天：留在火邊；撿柴、採藥（疲累 60 以上就歇著）
    if (S.fire) keepFire(6);
    const ns = G.nodeState(S.loc), pts = G.wildPoints(S.loc);
    const p = pts.find((x) => x.kind === 'herb' && ns.pts[x.id] > 0);
    // 火生著、血夠：一天打一次獵（獸跡），肉在火上烤成乾糧（野外狩獵＋營火烤肉）
    const tr = pts.find((x) => x.kind === 'track' && ns.pts[x.id] > 0);
    if (S.fire && tr && S.fat < 55 && S.hp >= G.maxHp() * 0.8 && rec.huntDay !== G.dayOf(S.t)) { rec.huntDay = G.dayOf(S.t); rec.hunts = (rec.hunts || 0) + 1; G.gather('track', tr.id); settle(); for (let g = 0; g < 4 && G.countItem('meat') && S.fire && S.scene === 'wild'; g++) G.craft('r_ra'); continue; }
    if (S.fire && G.countItem('meat') && S.scene === 'wild') { G.craft('r_ra'); continue; }
    if (S.fat < 60 && nWood() < 12) { G.gatherWood(); settle(); continue; }
    if (S.fat < 60 && p) { G.gather('herb', p.id); settle(); continue; }
    // 沒事做：火邊睡一覺（睡著比醒著省飽食：2／小時對 4／小時）
    if (S.fire) { keepFire(9); const t0 = S.t; G.campSleep(); if (S.t === t0) G.campSleep(); settle(); if (S.t !== t0) continue; }
    G._debug.passTime(1, { fat: 0 });
  }
  rec.dead = !!S.dead; rec.cause = S.dead ? S.dead.cause : null; rec.days = (S.t - t00) / 1440; rec.hp = S.hp; rec.food = S.food; rec.cold = S.cold; rec.silver = S.silver;
  rec.sick = (S.sick && S.sick.hist || []).map((x) => x.id + ':' + x.how + ':' + (x.cure || '—'));
  return rec;
}
if (typeof module !== 'undefined') module.exports = agent10;
