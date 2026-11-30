/* 《山海錄》動態事件（DEV-DYN；依據 docs/specs/SPEC-DYN.md 第 10 節）
 * 這一檔只用 js/dyn.js 的公開接口（DYN.EV、tickHooks、offHooks、bldActs、addPulse、queue、markKnown…）登記事件：
 *   路上（10.4）：併入旅途事件抽籤，不改遇襲次數（game.js startEvent 先判獸跡，再以 40% 從動態池抽）。
 *   曆法與季節（10.5）：窯神祭、十二神祭（祭壇日程在 dyn.js）、入冬囤糧、春耕缺人。
 * 擲骰：觸發與「無人介入」的結局一律用世界擲骰 wrnd（標籤 ev-<id>…）；玩家自己的戰鬥與檢定照遊戲慣例用 S.rng。
 * 本檔所有事件都不掛九尾樓或任何青樓設施；選項沒有迷藥、綁人、販人（SPEC-DYN 檔頭、AC-DYN-48）。
 */
'use strict';

(function () {
  const DYN = window.SHL_DYN, G = window.SHL, D = window.SHL_DATA, TM = window.SHL_TIME;
  if (!DYN || !G) return;
  const K = G._k, Y = D.DYN, EV = DYN.EV, STR = D.DYN_EV_STR;
  const E = {}; D.DYN_EVENTS.forEach((e) => (E[e.id] = e));
  const tx = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v && v[k] !== undefined ? v[k] : m));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const S = () => K.S;
  const today = () => K.dayOf(S().t);
  const X = () => DYN.X();
  const nodeName = DYN.nodeName;
  const tOfDay = (d) => (d - 1) * 1440;
  const talkP = () => clamp(0.25 + K.profLv('shuo') * 0.007 + (K.attrVal('kou') - 10) * 0.05, 0.05, 0.92); // 沿用 r_talk 公式
  // 離某節點較近的鎮（城況偏移與一次性變動記在這個鎮）
  function nearTown(n) { const N = D.NODES[n] || D.NODES.huiyao, a = D.NODES.huiyao, b = D.NODES.duyin; return Math.hypot(a.x - N.x, a.y - N.y) <= Math.hypot(b.x - N.x, b.y - N.y) ? 'huiyao' : 'duyin'; }
  function routeBlocks(edges) { const bs = new Set(); edges.forEach((e) => [e.a, e.b].forEach((n) => { if (Y.NODE_BLOCK[n]) bs.add(Y.NODE_BLOCK[n]); })); return bs; }
  function liveIn(kind, b) { return DYN.sites().some((s) => s.kind === kind && s.block === b && DYN.live(s)); }
  function campIn(b) { return DYN.sites().find((s) => s.kind === 'camp' && s.block === b && s.state === 'active') || null; }
  function nearestCamp(n) { const N = D.NODES[n] || D.NODES.huiyao; let best = null, bd = Infinity; DYN.sites().forEach((s) => { if (s.kind !== 'camp' || s.state !== 'active') return; const L = DYN.SLOTS[s.slot], dd = Math.hypot(L.x - N.x, L.y - N.y); if (dd < bd) { bd = dd; best = s; } }); return best; }
  function winter(d) { return TM.seasonOf(tOfDay(d === undefined ? today() : d)) === 3; }
  function anyDebt() { const T = S().world.towns; return !!T && (T.huiyao.debt >= 1 || T.duyin.debt >= 1); }
  function evStart(key, town) { K.gameEvent('dyn.ev.start', { key, town: town || null }); X().x.evSeen = (X().x.evSeen || 0) + 1; }
  function evEnd(key, result) { K.gameEvent('dyn.ev.end', { key, result, tier: (D.DYN_EVENTS.find((x) => x.id === key) || {}).tier }); } // DEV-FIX-PLAY：帶大小
  function saved(ev) { K.gameEvent('dyn.saved', { key: ev.h, dest: ev.dest }); } // DEV-NPC-B1：救下的人（商隊、迷路藥農、撿骨人）實體化、記救命
  function priceMod(bid, item, v, days) { DYN.addMod({ k: 'price', bid, item, v, until: today() + days - 1 }); }

  // ================= 路上事件（10.4） =================
  // 每件：weight(ctx) → 權重（0＝不合格）；start(ev, ctx)；choose(ev, k)；combat(ev, ctx, how)
  const ROAD = {};
  ROAD.ev_caravan = {
    weight(c) {
      const bs = ['gd', 'yj'].filter((b) => c.blocks.has(b)); if (!bs.length) return 0;
      if (bs.some((b) => liveIn('camp', b) || liveIn('den', b))) return E.ev_caravan.w.site;
      return c.B >= 35 ? E.ev_caravan.w.B35 : 0;
    },
    start(ev, c) { const bs = ['gd', 'yj'].filter((b) => c.blocks.has(b)); const b = bs.find((x) => campIn(x)) || bs.find((x) => liveIn('den', x)) || bs[0]; ev.block = b; ev.foe = campIn(b) || !liveIn('den', b) ? 'bandit' : 'beast'; },
    opts: (ev) => (ev.stage === 'won' ? ['escort', 'leave'] : ['fight', 'leave', 'steal']),
    choose(ev, k) {
      const T = STR.road.ev_caravan, R = E.ev_caravan;
      if (k === 'fight') return fight(ev, R.foes[ev.foe].slice());
      if (k === 'leave' && ev.stage === 'won') return res(ev, '你拱拱手，各走各的。');
      if (k === 'leave') { robbed(ev); return res(ev, T.fled, 'bad'); }
      if (k === 'steal') { DYN.law('rob', { mark: 'star' }); window.SHL_BLACK.loot('star', 1, 'rob').forEach((g) => K.addItem(g)); robbed(ev); return res(ev, T.stole, 'bad'); } // DEV-BLACK：帶 star 記號的實際貨物
      if (k === 'escort') { K.passTime(R.reward.escortH, { exposure: 'outdoor' }); if (S().dead) return; S().silver += R.reward.escortSilver; DYN.law('escort_done', { seen: true }); return res(ev, T.escorted, 'good'); }

    },
    win(ev) { const R = E.ev_caravan.reward; S().silver += R.silver; K.addRep('star', R.rep.star); saved(ev); ev.stage = 'won'; ev.result = null; reopen(ev, tx(STR.road.ev_caravan.win, { silver: R.silver }) + STR.road.ev_caravan.escortQ); },
  };
  function robbed(ev) { // R1 退走：商隊被劫
    const L = E.ev_caravan.lose, d = today(), town = nearTown(ev.dest);
    DYN.addPulse(town, L.pulse); DYN.addMod({ k: 'fairMult', v: L.fairMult, until: d + L.days - 1 });
    if (K.wrnd('ev-ev_caravan-ruin', d, 0) < L.ruinP) DYN.queue({ kind: 'ruin', block: ev.block, why: 'robbed', town });
    evEnd('ev_caravan', 'robbed');
  }
  ROAD.ev_escort_raid = {
    weight(c) { if (!c.edges.some((e) => e.road)) return 0; const big = DYN.sites().some((s) => s.kind === 'camp' && s.state === 'active' && s.big); return c.B >= E.ev_escort_raid.B || big ? E.ev_escort_raid.w.hot : 0; },
    start(ev, c) { ev.block = c.blocks.has('gd') ? 'gd' : Array.from(c.blocks)[0]; const e = c.edges.find((x) => x.road) || c.edges[0]; ev.edge = [e.a, e.b]; }, // DEV-BLACK 7.2：記下事件發生的那條邊
    opts: () => ['fight', 'leave', 'rob'],
    choose(ev, k) {
      const T = STR.road.ev_escort_raid, R = E.ev_escort_raid;
      if (k === 'fight') return fight(ev, R.foes.slice());
      if (k === 'leave') { escortLost(ev); return res(ev, T.watched, 'bad'); }
      if (k === 'rob') { DYN.law('rob', { mark: 'escort', road: ev.edge }); S().silver += R.reward.silver; escortLost(ev); return res(ev, T.robbed, 'bad'); }
    },
    win(ev) { const R = E.ev_escort_raid; S().silver += R.reward.silver; DYN.law('escort_done', { seen: true }); res(ev, tx(STR.road.ev_escort_raid.win, { silver: R.reward.silver }), 'good'); },
  };
  function escortLost(ev) { // R2 鏢車被劫：同區塊有營則 men +1（上限 5，大營化）；沒有則生流寇營 0.5；另廢墟 0.3
    const L = E.ev_escort_raid.lose, d = today(), c = campIn(ev.block), town = nearTown(ev.dest);
    if (c) { c.men = Math.min(Y.KINDS.camp.men.max, c.men + L.menAdd); if (c.men >= Y.KINDS.camp.men.big) c.big = true; }
    else if (K.wrnd('ev-ev_escort_raid-camp', d, 0) < L.campP) DYN.queue({ kind: 'camp', block: ev.block, why: 'escort' });
    if (K.wrnd('ev-ev_escort_raid-ruin', d, 0) < L.ruinP) DYN.queue({ kind: 'ruin', block: ev.block, why: 'robbed', town });
    evEnd('ev_escort_raid', 'robbed');
  }
  ROAD.ev_deserter = {
    weight() { const W = E.ev_deserter.w; return anyDebt() || winter() ? W.hot : W.base; },
    start() {},
    opts: () => ['free', 'escort', 'fight'],
    choose(ev, k) {
      const T = STR.road.ev_deserter, R = E.ev_deserter;
      if (k === 'free') {
        window.SHL_ROUTE.hookRep('wuqi', 1); // 無旗營聲望鉤子：記在 S.ident.pend（DEV-DARK-a）
        const reg = S().world.region;
        if (reg && reg.B >= R.joinB && K.wrnd('ev-ev_deserter-join', today(), 0) < R.joinP) { const c = nearestCamp(ev.dest); if (c) c.men = Math.min(Y.KINDS.camp.men.max, c.men + 1); }
        return res(ev, T.freed);
      }
      if (k === 'escort') { K.passTime(R.escortH, { exposure: 'outdoor' }); if (S().dead) return; const t = K.townOf('duyin'); if (t) t.T = Math.max(0, t.T - R.escortPay); S().silver += R.escortPay; return res(ev, T.escorted, 'good'); }
      if (k === 'fight') return fight(ev, R.foes.slice());
    },
    win(ev) { res(ev, '逃兵倒下了。'); },
  };
  ROAD.ev_lost_herbalist = {
    weight(c) {
      if (!c.blocks.has('yj')) return 0; const W = E.ev_lost_herbalist.w; let w = W.base;
      const wx = K.weatherAt(S().t); if (wx === 'fog' || wx === 'heavyfog') w *= W.fog;
      if (TM.seasonOf(S().t) === 2) w *= W.autumn;
      return w;
    },
    start() {},
    opts: () => ['escort', 'guide', 'leave'],
    choose(ev, k) {
      const T = STR.road.ev_lost_herbalist, R = E.ev_lost_herbalist;
      const escort = () => { K.passTime(R.escortH, { exposure: 'outdoor' }); if (S().dead) return true; R.gift.forEach(([kk, n]) => K.addItem({ k: kk, n })); DYN.law('escort_done', { seen: true }); return false; };
      if (k === 'escort') { if (escort()) return; saved(ev); return res(ev, T.escorted, 'good'); }
      if (k === 'guide') {
        if (K.profLv('zong') >= R.zong || K.rnd() < talkP()) { DYN.law('alms', { seen: true }); saved(ev); return res(ev, T.guided, 'good'); }
        if (escort()) return; saved(ev); return res(ev, T.guideFail);
      }
      if (k === 'leave') { if (K.wrnd('ev-ev_lost_herbalist', today(), 0) < R.ignoreP) priceMod('hy_apoth', 'herb_zx', R.priceMult, R.days); return res(ev, T.ignored); }
    },
  };
  ROAD.ev_bonepicker = {
    weight(c) { if (!c.blocks.has('sj')) return 0; const e = TM.wxEventAt(S().t); return (e && e.kind === 'redmist' && e.phase === 'strike') || liveIn('den', 'sj') ? E.ev_bonepicker.w.base : 0; },
    start() {},
    opts: () => ['save', 'leave'],
    choose(ev, k) {
      const T = STR.road.ev_bonepicker, R = E.ev_bonepicker;
      if (k === 'save') { const e = TM.wxEventAt(S().t); return fight(ev, (e && e.kind === 'redmist' && e.phase === 'strike' ? R.foes.redmist : R.foes.other).slice()); }
      if (k === 'leave') return res(ev, T.ignored);
    },
    win(ev) {
      X().x.boneFree = true; DYN.law('alms', { seen: true }); saved(ev);
      const r = DYN.sites().find((s) => s.kind === 'relic' && s.block === 'sj' && s.known === 0 && DYN.live(s)); if (r) DYN.markKnown(r, 1, 'bonepicker');
      res(ev, STR.road.ev_bonepicker.saved + (r ? '他還說，獸徑那頭塌出了個洞。' : ''), 'good');
    },
  };
  // ---- S2 路倒的人（DEV-EVT-d；SPEC-EVT 6.1）：冬天、時疫期間權重 ×2；救人先過 SHL_NPC.canTarget（evt_aid 登記成 care，在 js/dyn_town.js） ----
  const hasMed = () => E.ev_collapsed.meds.find((k) => K.countItem(k) > 0) || null;
  function favorAdd(p, n, why) { const F = window.SHL_FAVOR; if (F) F.add(p, n, why); }
  ROAD.ev_collapsed = {
    weight() { const W = E.ev_collapsed.w, plague = window.SHL_EVT && window.SHL_EVT.live().some((e) => e.key === 'plague'); return W.base * (winter() || plague ? W.hot : 1); },
    start(ev) { ev.who = { age: 20 + Math.floor(K.wrnd('ev-ev_collapsed-age', today(), X().x.roadN || 0) * 45) }; }, // 抽象的路人，沒有 NPC 記錄
    opts: () => (hasMed() ? ['med', 'carry', 'leave'] : ['carry', 'leave']),
    choose(ev, k) {
      const T = STR.road.ev_collapsed, R = E.ev_collapsed, town = nearTown(ev.dest);
      if (k === 'leave') { if (K.wrnd('ev-ev_collapsed-seen', today(), X().x.roadN || 0) < R.seenP) favorAdd(town, R.neglect, '見死不救'); if (window.SHL_NPC && window.SHL_NPC.latentGone && K.wrnd('ev-ev_collapsed-dead', today(), X().x.roadN || 0) < R.deadP) window.SHL_NPC.latentGone(town, today(), 'world', K.wrnd('ev-ev_collapsed-who', today(), X().x.roadN || 0)); evEnd('ev_collapsed', 'left'); return res(ev, T.ignored); }
      if (!window.SHL_NPC || window.SHL_NPC.canTarget('evt_aid', ev.who).ok) {
        if (k === 'med') { const m = hasMed(); if (!m) return res(ev, T.noMed); K.removeItem(m, 1); DYN.law('give_potion', { seen: false }); }
        else { K.passTime(R.carryH, { exposure: 'outdoor', fat: 8 }); if (S().dead) return; DYN.law('escort_done', { seen: false }); }
      }
      favorAdd(town, R.favor, '救人'); evEnd('ev_collapsed', 'saved');
      return res(ev, tx(k === 'med' ? T.saved : T.carried, { town: nodeName(town) }), 'good');
    },
  };
  // ---- 路上事件的共用流程 ----
  function ctxOf(edges, dest) { return { edges, dest, blocks: routeBlocks(edges), B: S().world.region ? S().world.region.B : 30 }; }
  EV.roadPool = (edges, dest) => {
    const c = ctxOf(edges, dest), out = [];
    Object.keys(ROAD).forEach((k) => { const w = ROAD[k].weight(c); if (w > 0) out.push({ key: k, w }); });
    return out;
  };
  EV.startRoad = (pool, dest, edges) => {
    const x = X(), tot = pool.reduce((a, p) => a + p.w, 0); let u = K.wrnd('ev-road-pick', today(), x.x.roadN || 0) * tot, key = pool[pool.length - 1].key;
    for (const p of pool) { u -= p.w; if (u < 0) { key = p.key; break; } }
    const c = ctxOf(edges, dest), ev = { id: 'dyn', h: key, road: true, dest, result: null, stage: 'open' };
    ROAD[key].start(ev, c);
    reopen(ev, STR.road[key].text);
    S().scene = 'event';
    evStart(key, null);
  };
  function optsOf(ev) { const T = STR.road[ev.h] || {}; const all = Object.assign({}, T.opts || {}); if (ev.stage === 'won') { all.escort = T.escort; all.leave = T.noEscort; } return ROAD[ev.h].opts(ev).map((k) => ({ k, label: all[k][0], note: all[k][1] })); }
  function reopen(ev, text) { ev.dyn = { title: STR.road[ev.h].title, text, opts: optsOf(ev) }; S().event = ev; S().scene = 'event'; }
  function res(ev, t, cls) { ev.result = t; if (ev.dyn) ev.dyn.opts = []; K.log(t, cls); }
  function fight(ev, foes) {
    S().event = null;
    K.startCombat(foes, { type: 'event', node: ev.dest, then: ev.dest, dyn: true, ev: ev.h, evObj: ev });
  }
  Object.keys(ROAD).forEach((k) => {
    EV.handlers[k] = {
      choose: (ev, kk) => ROAD[k].choose(ev, kk),
      done: (ev) => { if (ev.stage === 'won' && !ev.result) return false; K.arrive(ev.dest); return true; },
    };
  });
  EV.combatEnd = (ctx, how) => {
    const H = ROAD[ctx.ev] || TOWNEV[ctx.ev];
    if (!H) return false;
    if (how === 'win' && H.win) { H.win(ctx.evObj, ctx); S().scene = 'event'; if (!S().event) S().event = ctx.evObj; return true; }
    if (H.lose) H.lose(ctx.evObj, ctx, how);
    if (ctx.town) { S().scene = 'town'; S().townTab = null; return true; }
    K.arrive(ctx.then || ctx.node); return true;
  };
  EV.killed = () => {};
  const TOWNEV = {}; // 城內、天象、勢力事件的戰鬥處理器（DEV-DYN-b 登記）
  EV.TOWNEV = TOWNEV;

  // ================= 價錢與貨架（事件的漲價、少上架；免費賭貨） =================
  const priceFns = [];
  EV.priceMult = (bid, k) => {
    let v = DYN.modMul('price', (m) => m.bid === bid && (!m.item || m.item === k));
    priceFns.forEach((f) => { v *= f(bid, k); });
    if (bid === 'sg_tent' && X().x.boneFree && D.BUILDINGS[bid].gamble) v *= 0.01; // 撿骨人：下一次賭貨免費（最低 1 兩）
    return v;
  };
  EV.bought = (bid, row) => { if (bid === 'sg_tent' && row.it && row.it.k === 'eq') X().x.boneFree = false; };
  EV.priceFns = priceFns;
  const shelfFns = [];
  EV.afterRestock = () => { shelfFns.forEach((f) => f()); };
  EV.shelfFns = shelfFns;

  // ================= 曆法與季節（10.5） =================
  // C1 窯神祭：灰窯 ΔP* +1 三日（祭日前後各一日）；官道帶市集 ×2（dyn.js fairMult）
  DYN.offHooks.push((d, add) => { const R = DYN.kilnRite(d); if (R && R.buff) add({ town: 'huiyao', P: E.rit_kiln.P }); });
  // C6 入冬囤糧：秋第 26 日起 5 日；某鎮累計收到 10 件 → 冬季第 1–10 日該鎮 ΔP* +1
  function stockState(d) { const y = TM.yearOf(tOfDay(d)); const st = X().x.stock; return st && st.y === y ? st : null; }
  DYN.offHooks.push((d, add) => {
    const t = tOfDay(d); if (TM.seasonOf(t) !== 3 || TM.dayOfSeason(t) > E.cal_winter_stock.winterDays) return;
    const prevY = TM.yearOf(t), st = X().x.stock; if (!st || st.y !== prevY) return;
    Object.keys(st.got).forEach((tid) => { if (st.got[tid] >= E.cal_winter_stock.goal) add({ town: tid, P: E.cal_winter_stock.P }); });
  });
  function stockOn(d) { const t = tOfDay(d); return TM.seasonOf(t) === 2 && TM.dayOfSeason(t) >= D.TIME.EVE_DAY; }
  function springOn(d) { const t = tOfDay(d); return TM.seasonOf(t) === 0 && TM.dayOfSeason(t) <= E.cal_spring_hands.days; }
  function springHelped(d) { const sp = X().x.spring; return sp && sp.y === TM.yearOf(tOfDay(d)) ? sp.n : 0; }
  priceFns.push((bid, k) => {
    const d = today(), t = tOfDay(d);
    // C6：天星的乾餅 ×1.2（5 日）
    if (k === 'bread' && D.BUILDINGS[bid] && D.BUILDINGS[bid].faction === 'star' && stockOn(d)) return E.cal_winter_stock.breadMult;
    // C7：10 日內玩家幫不到 2 次 → 回春藥鋪止血草 ×1.15 到春季結束
    if (bid === 'hy_apoth' && k === 'herb_zx' && TM.seasonOf(t) === 0 && TM.dayOfSeason(t) > E.cal_spring_hands.days && springHelped(d) < E.cal_spring_hands.need) return E.cal_spring_hands.priceMult;
    return 1;
  });
  // 告示（日結時人在鎮上就寫一行）與「曆法事件開始」計數
  DYN.tickHooks.post.push((d) => {
    const t = tOfDay(d), inTown = DYN.inTownNow();
    const R = DYN.kilnRite(d);
    if (R && R.off === -2 && inTown) K.log(STR.cal.rit_kiln.notice);
    if (R && R.off === 0) evStart('rit_kiln', 'huiyao');
    const F = DYN.festOf(d);
    if (F.on && d === F.d15 - Y.KINDS.altar.before) evStart('fest_12', 'huiyao');
    if (stockOn(d) && TM.dayOfSeason(t) === D.TIME.EVE_DAY) { X().x.stock = { y: TM.yearOf(t), got: { huiyao: 0, duyin: 0 }, day: {} }; if (inTown) K.log(STR.cal.cal_winter_stock.notice); evStart('cal_winter_stock', null); }
    if (springOn(d) && TM.dayOfSeason(t) === 1) { X().x.spring = { y: TM.yearOf(t), n: 0, last: 0 }; if (inTown) K.log(STR.cal.cal_spring_hands.notice); evStart('cal_spring_hands', 'huiyao'); }
  });
  // 建築裡的行動：窯神廟（窯神祭、十二神祭）、鎮衙與募兵處（囤糧、春耕）
  DYN.bldActs.push((bid) => {
    const out = [], d = today(), st = S(), x = X();
    if (bid === 'hy_shrine') {
      const R = DYN.kilnRite(d), F = DYN.festState(d), T = STR.cal;
      const did = (k) => x.x['shr_' + k] === d;
      const incense = (n) => K.countItem('incense') >= n;
      const once = (k, run) => () => { x.x['shr_' + k] = d; return run(); };
      if (R && R.off === 0) {
        const C = E.rit_kiln;
        out.push({ k: 'kiln_offer', label: T.rit_kiln.offer[0], note: did('kiln_offer') ? '今天已上過' : T.rit_kiln.offer[1], off: did('kiln_offer') || !incense(C.offerIncense), run: once('kiln_offer', () => { K.removeItem('incense', C.offerIncense); K.passTime(C.offerH, { food: 0 }); DYN.law('alms', { seen: true }); yaobangRep(1); return T.rit_kiln.done; }) });
        out.push({ k: 'kiln_help', label: T.rit_kiln.help[0], note: did('kiln_help') ? '今天已幫過' : T.rit_kiln.help[1], off: did('kiln_help'), run: once('kiln_help', () => { K.passTime(C.helpH, { fat: 4 }); DYN.law('alms', { seen: true }); yaobangRep(1); return '你幫廟祝把祭品擺好、把香灰清了。'; }) });
      }
      if (F.on) {
        const C = E.fest_12;
        out.push({ k: 'fest_help', label: T.fest_12.help[0], note: did('fest_help') ? '今天已幫過' : T.fest_12.help[1], off: did('fest_help') || !incense(C.helpIncense), run: once('fest_help', () => { K.removeItem('incense', C.helpIncense); K.passTime(C.helpH, { fat: 4 }); DYN.law('alms', { seen: true }); window.SHL_ROUTE.hookRep('shisi', C.rep); return T.fest_12.done + (window.SHL_SEASON_FEST ? window.SHL_SEASON_FEST.leftover() : ''); }) }); // DEV-SEASON-2：祭餘
        out.push({ k: 'fest_offer', label: T.fest_12.offer[0], note: did('fest_offer') ? '今天已上過' : T.fest_12.offer[1], off: did('fest_offer') || !incense(C.offerIncense), run: once('fest_offer', () => { K.removeItem('incense', C.offerIncense); K.passTime(C.offerH, { food: 0 }); DYN.law('alms', { seen: true }); return '你在祭場上了一炷香。'; }) });
      }
    }
    const C6 = E.cal_winter_stock;
    if (C6.where[st.loc] === bid && stockOn(d)) {
      const ss = stockState(d) || (x.x.stock = { y: TM.yearOf(st.t), got: { huiyao: 0, duyin: 0 }, day: {} }), key = st.loc + '@' + d, used = ss.day[key] || 0;
      const have = C6.foods.reduce((a, k) => a + K.countItem(k), 0);
      out.push({ k: 'stock', label: STR.cal.cal_winter_stock.sell[0], note: used >= C6.perDay ? STR.cal.cal_winter_stock.full : have ? STR.cal.cal_winter_stock.sell[1] + '（已交 ' + used + '）' : STR.cal.cal_winter_stock.none, off: used >= C6.perDay || !have, run: () => {
        let n = 0, sv = 0; const P = K.priceTable();
        for (const k of C6.foods) { while (used + n < C6.perDay && K.countItem(k) > 0) { K.removeItem(k, 1); n++; sv += Math.floor((P[k] || 1) * C6.mult * (window.SHL_SEASON ? window.SHL_SEASON.priceMult(k, st.loc, st.t) : 1)); } } // DEV-SEASON：交糧價乘季節倍率（秋 26–30 日糧 1.05）
        ss.day[key] = used + n; ss.got[st.loc] = (ss.got[st.loc] || 0) + n; st.silver += sv;
        return tx(STR.cal.cal_winter_stock.sold, { n, silver: sv });
      } });
    }
    const C7 = E.cal_spring_hands;
    if (C7.where[st.loc] === bid && springOn(d)) {
      const sp = x.x.spring && x.x.spring.y === TM.yearOf(st.t) ? x.x.spring : (x.x.spring = { y: TM.yearOf(st.t), n: 0, last: 0 });
      out.push({ k: 'spring', label: STR.cal.cal_spring_hands.work[0], note: sp.last === d ? STR.cal.cal_spring_hands.already : STR.cal.cal_spring_hands.work[1], off: sp.last === d, run: () => {
        K.passTime(C7.h, { exposure: 'outdoor', fat: 12 }); if (st.dead) return '';
        sp.last = d; sp.n++; st.silver += C7.silver; C7.gift.forEach(([k, n]) => K.addItem({ k, n })); DYN.law('alms', { seen: true });
        return STR.cal.cal_spring_hands.worked + '得銀 ' + C7.silver + ' 兩、止血草 ×2。';
      } });
    }
    return out;
  });
  function yaobangRep(n) { window.SHL_ROUTE.hookRep('yaobang', n); } // 窯幫聲望鉤子：沒入會時記在 S.ident.pend（DEV-DARK-a）
  DYN.bldTexts.push((bid) => {
    const d = today(), R = DYN.kilnRite(d), F = DYN.festState(d);
    if (bid === 'hy_shrine' && R && R.off === 0) return STR.cal.rit_kiln.notice;
    if (bid === 'hy_shrine' && F.on) { const w = F.wild && DYN.SLOTS[F.wild]; return tx(STR.cal.fest_12.notice, { name: DYN.festName(F.season), near: w ? nodeName(w.near) : '岔口' }); }
    if (stockOn(d) && E.cal_winter_stock.where[S().loc] === bid) return STR.cal.cal_winter_stock.notice;
    if (springOn(d) && E.cal_spring_hands.where[S().loc] === bid) return STR.cal.cal_spring_hands.notice;
    return '';
  });

  DYN.ROAD = ROAD;
  DYN.routeBlocks = routeBlocks;
  DYN.nearTown = nearTown;
})();
