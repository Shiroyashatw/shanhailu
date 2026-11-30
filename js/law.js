/* 《山海錄》善惡、通緝、逮捕與判決（DEV-LAW＝原 DEV-06／07／08；依據 docs/specs/SPEC-02.md v0.5）
 * 規則全部在這一檔；game.js 只在幾個掛點呼叫這裡（_attachLaw）。常數與字串在 js/law_data.js（D.LAW、D.LAW_STR）。
 * 時間一律走 SPEC-TIME：日結掛 time.phase（to==='dawn'，05:00＝換 wday），升檔與待決倒數掛 time.hour，執行掛 time.slice；不掛 00:00。
 * 對外入口：SHL_LAW.act(行為id, ctx) — 之後的包（盜墓、黑市、行會暗路、從軍、販人）一行就能接上善惡與通緝。
 *   ctx = { seen: true|false（省略時依地點擲在場機率）, victim: ['innocent'|'post'|'weak'|'guard'|'enemy'|'dawn'], loc, bld, road: [a,b],
 *           jur（覆寫管轄）, detected（覆寫是否被發現，測試用）, n（人數）, mark, stealFail, silenced, q_excess, caught }
 * 存檔欄位缺少時以預設補（ensure），不升 SCHEMA、不寫舊檔遷移。
 */
'use strict';

window.SHL_LAW = (function () {
  const G = window.SHL, D = window.SHL_DATA, L = D.LAW, STR = D.LAW_STR, TM = window.SHL_TIME, K = G._k;
  const tx = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v && v[k] !== undefined ? v[k] : m));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const r2 = (x) => Math.round(x * 100) / 100;
  const S = () => K.S;
  const wdayOf = (t) => TM.wdayOf(t === undefined ? S().t : t);
  const fmtN = (x) => { const v = r2(x); return (v > 0 ? '+' : v < 0 ? '−' : '') + String(Math.abs(v)); };

  // ================= 存檔欄位（1.2）：缺欄位以預設補 =================
  function ensure(st) {
    st = st || S(); if (!st) return st;
    if (!st.karma) st.karma = { k: 0, tier: 'normal', minK: 0, heavy: 0, goodDay: -1, goodToday: 0, heavySeason: -1, heavyCount: 0, lastHeavyWday: -1, good30: [], sinDone: { season: -1, n: 0 }, log: [] };
    if (!st.wanted || typeof st.wanted !== 'object') st.wanted = {};
    if (!st.hostility || typeof st.hostility !== 'object') st.hostility = {};
    // hostility.black／wuqi 缺鍵時讀作 0，第一次有值才寫入（SPEC-01 預留欄位起手維持 {}）
    if (st.jurisdiction === undefined) st.jurisdiction = null;
    if (!st.influence) st.influence = {};
    if (st.case === undefined) st.case = null;
    if (st.front === undefined) st.front = null;
    if (!st.hunt) st.hunt = { on: false };
    const d = { wday: -1, favor: 0, favorWday: -1, hunters: [], refillWday: -1, lastGate: {}, dawnFixWday: -99, spread: [], kills: [], massacreAt: {}, pick: {}, sneak: null, once: {}, crowDebt: null, wuqiDebt: null, pending: null, deserter: false, wuqiOpen: false, gatePass: null, ping: false };
    if (!st.law) st.law = {};
    Object.keys(d).forEach((k) => { if (st.law[k] === undefined) st.law[k] = d[k]; });
    return st;
  }
  const st = () => ensure(S());

  // ================= 善惡（第 3 節） =================
  function tierOfK(k) { for (const [id, lo] of L.K_TIERS) if (k >= lo) return id; return 'xiong'; }
  const TIER_ORDER = ['xiong', 'bad', 'normal', 'good', 'yi'];
  const atLeast = (tier, min) => TIER_ORDER.indexOf(tier) >= TIER_ORDER.indexOf(min);
  function goodCap(k) { for (const [hi, cap] of L.GOOD_CAP) if (k < hi) return cap; return 0.25; }
  function heavyGood(k) { return L.HEAVY_GOOD * (k < 0 ? 0.5 : k < 30 ? 1 : k < 100 ? 0.75 : 0.5); }
  function tFactor(victim) {
    const tags = victim ? [].concat(victim) : ['innocent'];
    return Math.min(L.T_MAX, Math.max.apply(null, tags.map((v) => (L.T[v] === undefined ? 1 : L.T[v]))));
  }
  function setK(s, k, why) {
    const kr = s.karma, from = kr.tier;
    kr.k = clamp(r2(k), L.K_MIN, L.K_MAX);
    kr.minK = Math.min(kr.minK, kr.k);
    kr.tier = tierOfK(kr.k);
    if (kr.tier !== from) {
      K.log(tx(STR.karmaUp, { from: STR.karma[from], to: STR.karma[kr.tier] }), TIER_ORDER.indexOf(kr.tier) < TIER_ORDER.indexOf(from) ? 'bad' : 'good');
      TM.emit('karma.tier', { from, to: kr.tier, why });
    }
  }
  // 日常善每個 wday 歸零（05:00；00:00 不歸零）；重善季 floor(wday/30) 變了就歸零
  function dayReset(kr, wd) {
    if (kr.goodDay !== wd) { kr.goodDay = wd; kr.goodToday = 0; }
    const season = Math.floor(wd / L.HEAVY_SEASON_DAYS);
    if (kr.heavySeason !== season) { kr.heavySeason = season; kr.heavyCount = 0; kr.lastHeavyWday = -1; }
  }
  function rollPresent(s, ctx) {
    // 3.1 在場機率：城內街上白天／清晨／黃昏 1.0、黑夜 0.6；店內 1.0；官道 0.3；野外與地城 0
    const loc = ctx.loc || s.loc, N = D.NODES[loc];
    let p = 0;
    if (ctx.road) p = 0.3;
    else if (N && N.kind === 'town') p = (ctx.bld || (s.scene === 'town' && s.townTab)) ? 1 : K.phaseOf(s.t) === 'night' ? 0.6 : 1;
    if (p >= 1) return true; if (p <= 0) return false;
    return K.rnd() < p;
  }

  // 統一入口：一件事 → 善惡（K）＋通緝（W）。回傳 {dk, seen, jur, dw, detected}
  function act(id, ctx) {
    const s = st(); ctx = ctx || {};
    const Dd = L.DEEDS[id]; if (!Dd) return null;
    if (Dd.cls === 'none') return { dk: 0, seen: true, dw: 0 }; // 例：longquest_expire（K 0、W 0，不動 S.karma）
    const t = ctx.t === undefined ? s.t : ctx.t, wd = wdayOf(t), kr = s.karma;
    if (Dd.once) { const key = id + (ctx.key ? ':' + ctx.key : ''); if (s.law.once[key]) return { dk: 0, skipped: true }; s.law.once[key] = true; }
    dayReset(kr, wd);
    const seen = ctx.seen === undefined ? rollPresent(s, ctx) : !!ctx.seen;
    const V = seen ? 1 : L.UNSEEN;
    const k0 = kr.k; let dk = 0;
    const T = tFactor(ctx.victim);
    if (Dd.cls === 'evil') dk = Math.max(L.SINGLE_EVIL_MIN, -Dd.base * (Dd.tmul ? T : 1) * V);
    else if (Dd.cls === 'fixed') dk = (ctx.mark === 'family' && Dd.dkFamily ? Dd.dkFamily : Dd.dk) * (Dd.perN ? ctx.n || 1 : 1);
    else if (Dd.cls === 'good_light' || Dd.cls === 'good_mid') {
      dk = Math.max(0, Math.min(Dd.base * V, goodCap(k0) - kr.goodToday));
      kr.goodToday = r2(kr.goodToday + dk);
    } else if (Dd.cls === 'good_heavy') {
      // 3.4：本季已計 < 2 件；同季第 2 件須與第 1 件相隔 ≥15 wday（Q-K1b 甲）；不夠就 ΔK=0、heavyCount 不加，其他獎勵照給
      if (kr.heavyCount < L.HEAVY_PER_SEASON && (kr.heavyCount === 0 || wd - kr.lastHeavyWday >= L.HEAVY_GAP_WDAY)) {
        dk = heavyGood(k0) * V; kr.heavyCount++; kr.lastHeavyWday = wd;
      }
    }
    // 販人分櫃期間（renlu.tier ≥ 4）善行只累積、不抬 K（3.2 販人的聯動；renlu 由 SPEC-03 建立）
    if (dk > 0 && s.renlu && s.renlu.tier >= 4) dk = 0;
    if (dk) setK(s, k0 + dk, id);
    if (Dd.heavy && dk < 0) kr.heavy = r2(kr.heavy - dk);
    if (dk > 0) kr.heavy = r2(Math.max(0, kr.heavy - 0.5 * dk));
    if (Dd.cls.indexOf('good') === 0) { kr.good30.push({ wday: wd, cls: Dd.cls === 'good_heavy' ? 'heavy' : Dd.cls === 'good_mid' ? 'mid' : 'light' }); kr.good30 = kr.good30.filter((g) => wd - g.wday < L.GOOD30_DAYS); }
    if (Dd.cls !== 'none') {
      kr.log.push({ t, id, dk: r2(dk), seen }); if (kr.log.length > L.LOG_MAX) kr.log.shift();
      K.log(tx(STR.deedLog, { deed: STR.deed[id] || id, dk: fmtN(dk), seen: Dd.cls === 'evil' ? (seen ? STR.seenTag : STR.unseen) : '' }), dk < 0 ? 'bad' : dk > 0 ? 'good' : '');
    }
    if (Dd.h && (id !== 'expose_trader' || ctx.black)) addH(Dd.h);
    // 通緝：被發現才加（第 5 節）
    const out = { dk: r2(dk), seen, T };
    let cid = Dd.charge || ctx.charge || null;
    if (cid === 'assault' && [].concat(ctx.victim || []).includes('guard')) cid = 'hurt_officer';
    if (cid === 'kill_innocent' && [].concat(ctx.victim || []).includes('guard')) cid = 'kill_officer';
    if (cid && (!Dd.caughtOnly || ctx.caught)) Object.assign(out, crime(cid, Object.assign({}, ctx, { seen, T, t })));
    TM.emit('law.deed', { id, seen, dk, loc: ctx.loc || s.loc, bld: ctx.bld || null, road: ctx.road || null, victim: ctx.victim || null }); // SPEC-FAVOR 3.1／SPEC-EVT：一件事的結果（地方好感只看 seen）
    if (id === 'kill_innocent') massacreCheck(s, ctx, t, seen);
    return out;
  }
  // 屠殺：同一聚落 24 小時內殺良 ≥5 人時，第 5 人起觸發一次（額外 −30、W +30、massacre=true）
  function massacreCheck(s, ctx, t, seen) {
    const loc = ctx.loc || s.loc;
    s.law.kills = s.law.kills.filter((x) => t - x.t < L.MASSACRE.mins); s.law.kills.push({ t, loc });
    const n = s.law.kills.filter((x) => x.loc === loc).length, last = s.law.massacreAt[loc];
    if (n >= L.MASSACRE.n && !(last !== undefined && t - last < L.MASSACRE.mins)) { s.law.massacreAt[loc] = t; act('massacre', Object.assign({}, ctx, { seen })); }
  }

  // 銷過（3.5）
  function sinRemove(dry) {
    const s = st(), kr = s.karma, season = Math.floor(wdayOf() / L.HEAVY_SEASON_DAYS);
    if (kr.sinDone.season !== season) kr.sinDone = { season, n: 0 };
    if (kr.k <= -100) return { ok: false, why: 'xiong', dk: 0 };
    if (kr.sinDone.n >= L.SIN_REMOVE.perSeason) return { ok: false, why: 'season', dk: 0 };
    const dk = Math.min(L.SIN_REMOVE.dk, -kr.heavy - kr.k);
    if (!(dk > 0)) return { ok: false, why: 'none', dk: 0 };
    if (dry) return { ok: true, dk };
    if (s.silver < L.SIN_REMOVE.cost) return { ok: false, why: 'money', dk };
    s.silver -= L.SIN_REMOVE.cost; K.passTime(L.SIN_REMOVE.hours, { fat: 0 });
    kr.sinDone.n++; setK(s, kr.k + dk, 'sin');
    kr.log.push({ t: s.t, id: 'sin', dk: r2(dk), seen: true }); if (kr.log.length > L.LOG_MAX) kr.log.shift();
    return { ok: true, dk };
  }

  // 3.6 價格、服務、勢力門檻
  function stance(f) {
    const W = window.SHL_WORLD; const F = W && W.factions && W.factions.find ? W.factions.find((x) => x.id === f) : null;
    return L.STANCE[f] || (F && F.stance) || '中立';
  }
  function accessOpen(f, tier) {
    tier = tier || st().karma.tier;
    switch (stance(f)) {
      case '正派': return atLeast(tier, 'normal');
      case '偏正': return tier !== 'xiong';
      case '偏邪': return tier !== 'yi';
      case '邪': return !atLeast(tier, 'good');
      default: return true;
    }
  }
  function perkActive(f, th) { return G.repOk(f, th) && accessOpen(f); }
  function priceGroup(B) { return B.faction === 'star' ? 'star' : B.type === 'inn' ? 'inn' : ['apoth', 'smith', 'tea'].includes(B.type) ? 'shop' : null; }
  function priceMult(B) {
    const s = st(); const g = priceGroup(B); const fa = window.SHL_FAVOR ? window.SHL_FAVOR.priceAdd(B) : 0; // DEV-FAVOR 4.2：地方好感併進加法、下限 ×0.90
    const NPC = window.SHL_NPC, pr = NPC && NPC.relPrice ? NPC.relPrice(B) : null; // DEV-NPC-B1：個人關係（仇家加價併進加法、熟人折扣再乘，總下限 ×0.90）
    if (!g && !fa && !pr) return 1;
    const km = g ? L.PRICE[g][s.karma.tier] : null;
    let add = km === null || km === undefined ? 0 : km - 1;
    const jt = g ? jurTierHere(s) : 0;
    if (jt === 2) add += L.WANTED_ADD;
    const m = clamp(1 + add + fa + (pr ? pr.add : 0), D.FAVOR ? D.FAVOR.PRICE_FLOOR : 0, L.PRICE_CAP);
    return pr && pr.mul < 1 ? Math.min(m, Math.max(D.REL.PRICE_FLOOR, m * pr.mul)) : m;
  }
  function crowMult() { return st().karma.tier === 'bad' ? L.CROW_BAD : { price: 1, report: 1 }; }
  function jurTierHere(s, bid) {
    if (s.hunt.on) return 0;
    const j = jurAt(s.loc, bid === undefined ? (s.scene === 'town' ? s.townTab : null) : bid);
    return s.wanted[j] ? s.wanted[j].tier : 0;
  }
  // 拒絕進店：回傳日誌字串或 null
  function refuse(bid) {
    const s = st(), B = D.BUILDINGS[bid]; if (!B) return null;
    const NP = D.NPCS[B.npc] || { name: B.name }; const name = NP.name;
    const inn = B.type === 'inn' || !!B.asInn; // DEV-NODE：聚落的借宿照客棧的規矩（兇名、通緝不收）；撿骨師的棚子照舊誰都收
    const free = (B.type === 'bone' && !B.asInn) || B.type === 'crow' || bid === 'yz_peddler';
    if (s.hunt.on && !free) return tx(STR.refuse.official, { name, why: STR.why.hunt });
    const jt = jurTierHere(s, bid);
    if (jt >= 3 && !free) return tx(STR.refuse.official, { name, why: jt >= 4 ? STR.why.t4 : STR.why.t3 });
    if (jt === 2 && inn && !(window.SHL_FAVOR && window.SHL_FAVOR.shelter(B))) return tx(STR.refuse.inn, { name, why: STR.why.t2 }); // DEV-FAVOR-b（Q5）：恩人的聚落收留通緝第 2 檔；兇名照舊不收
    if (s.karma.tier === 'xiong') {
      const why = STR.why.xiong;
      if (inn) return tx(STR.refuse.inn, { name, why });
      if (B.type === 'crow') return tx(STR.refuse.crow, { name });
      if (B.type === 'board') return tx(STR.refuse.board, { why });
      if (B.faction === 'dawn') return tx(STR.refuse.dawn, { name, why });
      if (['apoth', 'smith', 'tea'].includes(B.type) && B.faction !== 'star') return tx(STR.refuse.shop, { name, why });
    }
    return null;
  }
  // 5.7 城內扒手：該鎮今日 O < 35，每個 wday 第一次進店前 p = 0.05；損失 10–20 兩且 ≤ 身上 25%
  function pickpocket() {
    const s = st(), t = K.townOf(s.loc); if (!t || !(t.O < L.PICKPOCKET.O)) return 0;
    const wd = wdayOf(); if (s.law.pick[s.loc] === wd) return 0;
    s.law.pick[s.loc] = wd;
    if (K.rnd() >= L.PICKPOCKET.p * TM.modMul('law.pickP', { town: s.loc })) return 0; // DEV-DARK-a：流向帳 mh（扒手變多）
    const P = L.PICKPOCKET, n = Math.min(P.lo + Math.floor(K.rnd() * (P.hi - P.lo + 1)), Math.floor(s.silver * P.maxPct));
    if (n <= 0) return 0;
    s.silver -= n; K.log(tx(STR.pickpocket, { n }), 'bad');
    TM.emit('pickpocket_victim', { n, town: s.loc });
    return n;
  }

  // ================= 管轄（第 4 節）與發現率（5.2） =================
  function jurAt(loc, bid, road) {
    const s = S();
    if (s && s.jurisdiction && typeof s.jurisdiction === 'object' && s.jurisdiction[loc]) return s.jurisdiction[loc]; // 非 null＝逐地點覆寫
    if (bid && L.JUR_BLACK.includes(bid)) return 'black';
    if (loc && L.JUR_BLACK.includes(loc)) return 'black';
    if (bid && L.JUR_BLD[bid]) return L.JUR_BLD[bid];
    if (road && L.JUR_BLACK.includes([road[0], road[1]].sort().join('-'))) return 'black'; // DEV-BLACK：暗路的邊
    if (road) return L.JUR_ROAD.some(([a, b]) => (a === road[0] && b === road[1]) || (a === road[1] && b === road[0])) ? 'wang' : 'none';
    return L.JUR_NODE[loc] || 'none';
  }
  function pBase(tid) {
    const P = L.P_DETECT, t = K.townOf(tid), O = t ? t.O : L.JUN_OG.O, Gf = t ? t.Geff : L.JUN_OG.Geff;
    return P.a + P.kO * O + P.kG * Gf;
  }
  function lawWeak() { const I = (S().influence && S().influence.black) || 0; return 1 - L.LAW_WEAK_K * I; }
  function pDetect(o) {
    o = o || {}; const s = S(), P = L.P_DETECT, t = o.t === undefined ? s.t : o.t, loc = o.loc || s.loc;
    let p;
    const avg = (a, b) => (clamp(pBase(a), P.lo, P.hi) + clamp(pBase(b), P.lo, P.hi)) / 2;
    if (o.road) p = avg(o.road[0], o.road[1]) * L.ROAD_MULT;
    else if (loc === 'yizhan') p = avg(L.YIZHAN_ROAD[0], L.YIZHAN_ROAD[1]) * L.ROAD_MULT;
    else if (L.JUR_NODE[loc]) p = pBase(loc) * (TM.phaseOf(t) === 'night' ? L.NIGHT_MULT : 1);
    else return 0; // 野外與無管轄不通緝
    p *= lawWeak();
    if (o.explicit) p *= L.EXPLICIT_MULT;
    if (o.coverGuan) p *= 0.5;
    if (window.SHL_FAVOR) p *= window.SHL_FAVOR.cover(loc); // DEV-FAVOR 4.4：恩人的地方有人掩護，發現率 ×0.5
    if (o.stealOk) p *= L.STEAL_OK_MULT;
    if (o.silenced) p *= L.SILENCE_MULT;
    if (window.SHL_FAME) p *= window.SHL_FAME.detectMult(loc, o.road); // DEV-FAME-a 5.2：有通緝時，有名的人比較容易被認出
    p += TM.modAdd('law.detect', { loc }); // DEV-DARK-a：鎮衙加派（S.dark.watch）
    return clamp(p, P.lo, P.hi);
  }
  function sPub(tid) { const P = L.P_DETECT; return clamp(pBase(tid), P.lo, P.hi) / L.S_PUB_NORM; }

  // ================= 通緝值 W（第 5 節） =================
  const BOUNTY = (w) => (w * w) / 10;
  function wantedOf(jur) {
    const s = st();
    if (!s.wanted[jur]) s.wanted[jur] = { w: 0, tier: 0, tierT: 0, felony: false, charges: [], lastT: 0, hideT: 0, massacre: false, noble: false, spreadW: 0, fugitive: false, killDawn: false };
    return s.wanted[jur];
  }
  function tierRaw(w, felony) { const T = L.W_TIERS; return felony && w >= T[3] ? 4 : w >= T[2] ? 3 : w >= T[1] ? 2 : w >= T[0] ? 1 : 0; }
  const frozen = (s) => !!(s.case || s.front || s.hunt.on);
  function crime(cid, ctx) {
    const s = st(); const CH = L.CHARGES[cid];
    const jur = ctx.jur || jurAt(ctx.loc || s.loc, ctx.bld !== undefined ? ctx.bld : (s.scene === 'town' ? s.townTab : null), ctx.road);
    if (jur !== 'wang' && jur !== 'jun') return { jur, dw: 0, detected: false };
    if (!CH || !CH[jur]) return { jur, dw: 0, detected: false };
    let det;
    if (ctx.detected !== undefined) det = !!ctx.detected;
    else if (ctx.caught || ctx.stealFail || CH.guard) det = true; // 偷竊失敗必被發現；守衛在場必發現
    else if (!ctx.seen) det = false;                               // 沒人在場：沒有人能報官
    else det = K.rnd() < pDetect({ loc: ctx.loc, road: ctx.road, t: ctx.t, explicit: ctx.explicit, stealOk: cid === 'steal', silenced: ctx.silenced });
    if (!det) { K.log(STR.notDetected); return { jur, dw: 0, detected: false }; }
    const dw = addW(jur, cid, ctx);
    return { jur, dw, detected: true };
  }
  function chargeDW(jur, cid, ctx) {
    const CH = L.CHARGES[cid]; ctx = ctx || {};
    if (ctx.dw !== undefined) return ctx.dw;
    let dw = CH[jur];
    if (dw === 'smuggle') dw = Math.min(30, 12 + 0.5 * (ctx.q_excess || 0));
    if (cid === 'kill_innocent' && (ctx.T || tFactor(ctx.victim)) >= 1.5) dw = CH.hi;
    if (cid === 'stolen' && ctx.orig) dw = Math.max(8, chargeDW(jur, ctx.orig, {}));
    if (cid === 'stolen' && jur === 'jun' && ctx.mark === 'family') dw = 15;
    return dw || 0;
  }
  function addW(jur, cid, ctx) {
    const s = st(); ctx = ctx || {}; const CH = L.CHARGES[cid] || {};
    if (jur === 'black' || jur === 'none') return 0; // 黑水管轄內王法罪 ΔW 一律 0
    const dw = chargeDW(jur, cid, ctx); if (!dw) return 0;
    const w = wantedOf(jur), t = ctx.t === undefined ? s.t : ctx.t;
    if (CH.felony) w.felony = true;
    if (cid === 'rob' && w.charges.filter((c) => c.id === 'rob').length >= 2) w.felony = true; // 多次劫道殺傷（同案 ≥3 次）
    if (cid === 'massacre') w.massacre = true;
    if (ctx.noble) w.noble = true;
    if (cid === 'kill_innocent' && [].concat(ctx.victim || []).includes('dawn') && jur === 'jun') w.killDawn = true;
    const cap = w.felony ? L.W_MAX : L.W_MAX_LIGHT;
    const before = w.w;
    w.w = r2(Math.min(cap, w.w + dw));
    if (ctx.spread) w.spreadW = r2(w.spreadW + (w.w - before));
    w.charges.push({ id: cid, t, dw, noble: !!ctx.noble });
    w.lastT = t;
    if (!ctx.quiet) K.log(tx(ctx.spread ? STR.spreadLog : STR.detected, { jur: STR.jur[jur], charge: STR.charge[cid] || cid }), 'bad');
    // 5.6 擴散：只限軍規也辦的罪；隔一個 wday 對方管轄收到 ΔW × 0.5
    if (CH.spread && !ctx.spread) s.law.spread.push({ jur: jur === 'wang' ? 'jun' : 'wang', cid, dw: dw * L.SPREAD, due: wdayOf(t) + 1 });
    stepTier(jur, t);
    return dw;
  }
  // 升檔（5.4）：首次立即；之後每升一檔距上一次升檔 ≥ 720 分鐘；降檔立即。待決、前線、牢內凍結
  function stepTier(jur, t) {
    const s = st(), w = s.wanted[jur]; if (!w || frozen(s)) return;
    t = t === undefined ? s.t : t;
    const raw = tierRaw(w.w, w.felony);
    if (raw < w.tier) {
      const from = w.tier; w.tier = raw;
      K.log(tx(STR.tierDown, { jur: STR.jur[jur], tier: STR.tier[raw] }), 'good');
      TM.emit('law.tier', { jur, from, to: raw });
    } else if (raw > w.tier && (w.tier === 0 || t - w.tierT >= L.TIER_GAP_MIN)) {
      const from = w.tier; w.tier++; w.tierT = t;
      K.log(tx(STR.tierUp, { jur: STR.jur[jur], tier: STR.tier[w.tier] }) + STR.omen[w.tier], 'bad');
      TM.emit('law.tier', { jur, from, to: w.tier });
      // 人在該管轄的城裡時：重犯檔守衛驅離、死罪檔見面即捕（7.3）
      const N = D.NODES[s.loc];
      if (N && N.kind === 'town' && jurAt(s.loc) === jur && (s.scene === 'town') && w.tier >= 3 && !(s.law.sneak && s.law.sneak.loc === s.loc)) s.law.pending = { type: w.tier >= 4 ? 'meet' : 'expel', jur };
    }
  }
  function pendingUp(jur) {
    const s = st(), w = s.wanted[jur]; if (!w || frozen(s)) return null;
    const raw = tierRaw(w.w, w.felony); if (raw <= w.tier) return null;
    const mins = Math.max(0, w.tierT + L.TIER_GAP_MIN - s.t);
    return { tier: w.tier + 1, h: Math.ceil(mins / 60) };
  }
  function clearW(jur, to) {
    const s = st(), w = s.wanted[jur]; if (!w) return;
    w.w = to || 0; w.felony = false; w.spreadW = 0;
    if (!w.w) { w.charges = []; w.massacre = false; w.noble = false; w.killDawn = false; }
    const from = w.tier; w.tier = tierRaw(w.w, false);
    if (from !== w.tier) TM.emit('law.tier', { jur, from, to: w.tier });
  }
  // SPEC-EVIL 6.5（DEV-EVIL-a）：碰過人口＝販人任一階，或賣過散人（renlu.sold ≥ 1）
  function renluTouched() { const r = S() && S().renlu; return !!(r && (r.tier >= 1 || r.sold >= 1)); }
  function addH(n) { const s = st(); s.hostility.black = clamp((s.hostility.black || 0) + n, 0, 100); }
  function hTier(h) { const T = L.H_TIERS; return h >= T[2] ? 3 : h >= T[1] ? 2 : h >= T[0] ? 1 : 0; }
  function gmax(jur) {
    if (jur === 'jun') return L.JUN_GMAX;
    return Math.max.apply(null, (D.REGIONS ? D.REGIONS.hy.towns : D.WORLD.TOWNS).map((tid) => { const t = K.townOf(tid); return t ? t.Geff : 0; })); // DEV-REGION2：通緝淡掉的速度照舊只看灰窯原兩鎮
  }
  function decayOf(jur, inside) { const d = L.DECAY.a - L.DECAY.k * gmax(jur); return inside ? d / 2 : d; }

  // ================= 日結（每個 wday 05:00） =================
  function daily(wd) {
    const s = st(); if (s.law.wday === wd) return; s.law.wday = wd;
    dayReset(s.karma, wd);
    if (!frozen(s)) {
      ['wang', 'jun'].forEach((jur) => {
        const w = s.wanted[jur]; if (!w || !(w.w > 0)) return;
        const inside = jurAt(s.loc) === jur;
        w.w = r2(Math.max(0, w.w - decayOf(jur, inside)));
        w.spreadW = Math.min(w.spreadW, w.w);
        if (w.w <= L.FELONY_CLEAR_W) w.felony = false;
        if (w.w <= 0) clearW(jur, 0);
        stepTier(jur, s.t);
      });
    }
    // 擴散到期
    s.law.spread = s.law.spread.filter((x) => { if (x.due > wd) return true; addW(x.jur, x.cid, { dw: x.dw, spread: true }); return false; });
    // 黑水人情逾期（10 個 wday 內沒辦髒活 → 毀約 H +30）
    if (s.law.favor > 0 && wd - s.law.favorWday > L.FIX.black.due) { s.law.favor = 0; addH(L.H_BREACH); K.log(STR.jail.blackLapse, 'bad'); }
    // 鴉衛的事逾期：W 復燃至原值
    if (s.law.crowDebt && wd - s.law.crowDebt.wday > L.RESCUE.crow.due) { const cd = s.law.crowDebt, w = wantedOf(cd.jur); w.w = Math.max(w.w, cd.w); s.law.crowDebt = null; stepTier(cd.jur); K.log(STR.jail.crowLapse, 'bad'); }
    // 死亡的獵人每 15 個 wday 補一名
    const dead = s.law.hunters.filter((h) => h.state === 'dead');
    if (dead.length && wd - s.law.refillWday >= L.HUNTER.refillWday) { dead[0].state = 'ready'; s.law.refillWday = wd; }
  }

  // ================= 時間掛點 =================
  TM.on('time.phase', (e) => { if (e.to === 'dawn' && S()) daily(wdayOf(e.t)); });
  TM.on('time.hour', (e) => {
    const s = S(); if (!s || s.dead) return; ensure(s);
    ['wang', 'jun'].forEach((j) => stepTier(j, e.t));
    const h = e.hour;
    const C = s.case;
    if ((C && C.stage !== 'done') || s.front) {
      const meals = s.front ? L.FRONT.meals : L.JAIL.meals;
      if (meals.includes(h)) { s.food = clamp(s.food + L.JAIL.meal, 0, 100); K.log(tx(s.front ? STR.front.meal : STR.jail.meal, { n: L.JAIL.meal })); s.law.ping = true; }
    }
    if (C && !s.front) {
      if (h === L.JAIL.visitHour && C.stage === 'pend' && !C.noExit) {
        C.visitors = rescues(C); K.log(C.visitors.length ? tx(STR.jail.visitor, { who: C.visitors.map((r) => STR.rescue[r] || r).join('、') }) : STR.jail.noVisitor); s.law.ping = true;
      }
      const left = (C.pendEnd - e.t) / 60;
      L.JAIL.notice.forEach((n) => { if (left > 0 && left <= n && !C.noticed.includes(n)) { C.noticed.push(n); K.log(tx(STR.jail.notice, { what: whatNext(C), h: n }), 'bad'); s.law.ping = true; } });
    }
    if (TM.minOfDay(e.t) === 20 * 60 && C) s.law.ping = true;
    // 潛伏（7.2）：每小時判定被發現
    const sn = s.law.sneak;
    if (sn && sn.loc === s.loc && s.scene === 'town' && !s.case) {
      const w = s.wanted[sn.jur]; const tier = w ? w.tier : 0;
      if (tier < 3) s.law.sneak = null;
      else {
        const p = (tier >= 4 ? L.SNEAK.spot4 : L.SNEAK.spot3) * sPub(s.loc) * (TM.phaseOf(e.t) === 'night' ? L.NIGHT_MULT : 1);
        if (K.rnd() < p) { s.law.sneak = null; s.law.pending = { type: tier >= 4 ? 'meet' : 'spotted', jur: sn.jur }; }
      }
    }
  });
  TM.on('time.slice', (e) => { const s = S(); if (s && s.case && s.case.pendEnd !== undefined && e.t1 >= s.case.pendEnd) s.case.due = true; });
  G.onEvent((id, data) => { if (id === 'longquest_expire') act('longquest_expire', { seen: true }); }); // K 0、W 0（v0.5）
  G.on(() => ensure(S()));

  // ================= 盤查、城門、潛入、遭遇（第 6、7 節、5.5、4.3） =================
  const pct = (p) => Math.round(p * 100 + 1e-9); // 0.145 → 15（避免浮點 14.4999…）
  function opt(k, label, note) { return { k, label, note: note || '' }; }
  function openEvent(kind, dest, title, text, opts, extra) {
    const s = st();
    s.event = Object.assign({ id: 'law', law: kind, dest, result: null, dyn: { title, text, opts } }, extra || {});
    s.scene = 'event'; s.townTab = null; s.say = null; s.street = null; s.trade = null;
  }
  function illicit() { return st().pack.filter((it) => it && it.k !== 'eq' && it.mark && !it.washed).concat(st().pack.filter((it) => it && it.k === 'eq' && it.eq.mark && !it.eq.washed)); }
  function confiscate() { const s = st(); let n = 0; s.pack.forEach((it, i) => { if (it && ((it.mark && !it.washed) || (it.k === 'eq' && it.eq.mark && !it.eq.washed))) { s.pack[i] = null; n++; } }); const BK = window.SHL_BLACK; if (BK) n += BK.seizeContra(); return n; } // DEV-BLACK：超量時違禁品一併沒收
  function townName(id) { return D.NODES[id] ? D.NODES[id].name : id; }
  function guardsN(id, max) { const t = K.townOf(id); return Math.min(max, (t ? t.Geff : L.JUN_OG.Geff) + 1); }
  function sneakP(tier) {
    const S0 = L.SNEAK, s = S();
    const p = clamp(S0.a + S0.kShen * (K.attrVal('shen') - 10) + S0.kShan * K.profLv('shan') + (TM.phaseOf(s.t) === 'night' ? S0.night : 0), S0.lo, S0.hi);
    return tier >= 4 ? p * S0.deathMult : p;
  }
  function fleeP() { const F = L.CHECK.flee; return clamp(F.a + F.kShen * (K.attrVal('shen') - 10) + F.kShan * K.profLv('shan') + (TM.phaseOf(S().t) === 'night' ? F.night : 0), F.lo, F.hi); }
  function talkP(dw, felony) { const T = L.CHECK.talk; const p = clamp(T.a + T.kShuo * K.profLv('shuo') + T.kKou * (K.attrVal('kou') - 10) - T.kW * dw - (felony ? T.felony : 0), T.lo, T.hi); return p + TM.modAdd('law.talkP', { p }); } // law.talkP：DEV-NPC-B1 作保（自己封頂 0.9）
  function gateFine(w) { return Math.round(L.GATE_FINE * BOUNTY(w)); }

  // 城門（7.1）：城鎮節點；回 true 表示城門接手（開了事件）
  function gate(id) {
    const s = st(), N = D.NODES[id]; if (!N || (N.kind !== 'town' && !(N.site && (D.SITES[N.site].toll || {}).check))) return false; // DEV-NODE：會盤查的稅卡也算城門
    if (s.law.gatePass === id) { s.law.gatePass = null; return false; }
    const jur = jurAt(id);
    if (jur !== 'wang' && jur !== 'jun') return false;
    const title = tx(jur === 'jun' ? STR.gate.titleCamp : STR.gate.title, { town: townName(id) });
    s.loc = id;
    if (s.hunt.on) { openEvent('gate', id, title, STR.gate.hunt, [opt('g_leave', STR.gate.leave, STR.gate.leaveNote)], { jur }); return true; }
    const w = s.wanted[jur]; const tier = w ? w.tier : 0;
    if (tier === 0) return false;
    if (tier === 1) return gateCheck(id, jur, title);
    const G2 = STR.gate;
    if (tier === 2) {
      const fine = gateFine(w.w), bribe = Math.ceil(1.5 * fine * TM.modMul('law.bribe', { jur })); // DEV-EVIL-QQ：窮奇寨小頭目王法賄賂 ×0.8
      const o = [opt('g_fine', G2.payFine, tx(G2.payFineNote, { n: fine }))];
      if (jur === 'wang' && !w.felony) o.push(opt('g_bribe', G2.bribe, tx(G2.bribeNote, { n: bribe, p: pct(L.CHECK.bribeP) })));
      o.push(opt('g_sneak', G2.sneak, tx(G2.sneakNote, { p: pct(sneakP(2)) })), opt('g_leave', G2.leave, G2.leaveNote));
      openEvent('gate', id, title, tx(G2.t2, { fine }), o, { jur, tier, fine, bribe });
      return true;
    }
    if (tier === 3) {
      openEvent('gate', id, title, G2.t3, [opt('g_sneak', G2.sneak, tx(G2.sneakNote, { p: pct(sneakP(3)) })), opt('g_surr', G2.surrender, G2.surrenderNote), opt('g_leave', G2.leave, G2.leaveNote)], { jur, tier });
      return true;
    }
    openEvent('gate', id, title, G2.t4, meetOpts(id), { jur, tier });
    return true;
  }
  function meetOpts(id) {
    const G2 = STR.gate;
    return [opt('g_sneak', G2.sneak, tx(G2.sneakNote, { p: pct(sneakP(4)) })), opt('g_submit', G2.submit, G2.submitNote), opt('g_resist', G2.resist, tx(G2.resistNote, { n: guardsN(id, L.CHECK.guardMax) })), opt('g_flee', G2.flee, tx(G2.fleeNote, { p: pct(K.retreatChance(0)) }))];
  }
  // 嫌疑檔（或通緝檔補完罰金後）的盤查：有記號未洗才盤（0.5，重罪在身 1.0）；否則巡邏偶爾攔（0.15）看沒東西就放行
  function gateCheck(id, jur, title, after) {
    const s = st(), w = s.wanted[jur], felony = !!(w && w.felony), bad = illicit();
    if (bad.length || felony) {
      const p = felony ? L.CHECK.p1Felony : L.CHECK.p1;
      if (K.rnd() < p) { openCheck(id, jur, bad.length ? [{ id: 'stolen' }] : [], { title, then: 'enter', felony }); return true; }
      return false;
    }
    if (K.rnd() < L.CHECK.p1Patrol) K.log(STR.gate.t1pass);
    return false;
  }
  // 盤查（第 6 節）。charges：[{id, ctx}]；opt.only：限定選項（潛入失敗只能拋貨逃走或動手）
  function openCheck(dest, jur, charges, o) {
    o = o || {}; const s = st(), w = wantedOf(jur);
    const felony = !!(o.felony || w.felony || charges.some((c) => (L.CHARGES[c.id] || {}).felony));
    const dws = charges.map((c) => chargeDW(jur, c.id, c.ctx || {})); const dw = dws.reduce((a, b) => a + b, 0);
    const C = STR.check, tier = w.tier;
    const all = [opt('c_accept', C.accept, C.acceptNote)];
    if (!o.recognized) all.push(opt('c_talk', C.talk, tx(C.talkNote, { p: pct(talkP(dw, felony)) })));
    if (jur === 'wang' && !felony && tier <= 2) all.push(opt('c_bribe', C.bribe, tx(C.bribeNote, { n: Math.ceil(L.CHECK.bribe * dw * TM.modMul('law.bribe', { jur })), p: pct(L.CHECK.bribeP) })));
    all.push(opt('c_flee', C.flee, tx(C.fleeNote, { p: pct(fleeP()) })), opt('c_fight', C.fight, tx(C.fightNote, { n: guardsN(dest, L.CHECK.patrolMax) })));
    const opts = o.only ? all.filter((x) => o.only.includes(x.k)) : all;
    const names = charges.map((c) => STR.charge[c.id]).join('、') || (felony ? STR.jail.fugitive : '—');
    openEvent('check', dest, o.title || STR.check.title, tx(C.text, { charges: names, dw: Math.round(dw) }), opts, { jur, charges, dw, felony, then: o.then || 'enter', recognized: !!o.recognized });
    return s.event;
  }
  function addPending(ev) { ev.charges.forEach((c) => addW(ev.jur, c.id, Object.assign({}, c.ctx || {}))); }
  function fight(kind, ids, dest, extra) {
    const s = st(); const ev = s.event; s.event = null;
    K.startCombat(ids, Object.assign({ type: 'law', kind, node: dest, then: dest, jur: ev ? ev.jur : null }, extra || {}));
  }
  const rep = (n, id) => Array.from({ length: n }, () => id);

  function choose(k) {
    const s = st(), ev = s.event; if (!ev || ev.result) return;
    TM.emit('law.choose', { k, law: ev.law }); // DEV-NPC-B1：作保、偷店被抓又跑
    const res =(t, cls, after) => { ev.result = t; ev.after = after; ev.dyn.opts = []; K.log(t, cls); };
    const G2 = STR.gate, C = STR.check, H = STR.hunter;
    const w = ev.jur ? wantedOf(ev.jur) : null;
    switch (k) {
      // ---- 城門 ----
      case 'g_fine': {
        if (!payTo(ev.fine, ev.dest)) return res(G2.noMoney, 'bad', 'map');
        K.log(tx(G2.paid, { n: ev.fine }));
        if (gateCheck(ev.dest, ev.jur, ev.dyn.title)) return;
        return res(tx(G2.paid, { n: ev.fine }), '', 'enter');
      }
      case 'g_bribe': {
        if (s.silver < ev.bribe) return res(G2.noMoney, 'bad', 'map');
        s.silver -= ev.bribe;
        if (K.rnd() < L.CHECK.bribeP) return res(tx(G2.bribed, { n: ev.bribe }), 'good', 'enter');
        addW(ev.jur, 'obstruct', {}); return res(G2.bribeFail, 'bad', 'map');
      }
      case 'g_sneak': {
        const tier = w.tier;
        if (K.rnd() < sneakP(tier)) { s.law.sneak = { loc: ev.dest, jur: ev.jur, tier }; return res(G2.sneaked, 'good', 'enter'); }
        K.log(G2.sneakFail, 'bad');
        if (tier >= 4) { openEvent('meet', ev.dest, ev.dyn.title, G2.t4, meetOpts(ev.dest).filter((x) => x.k !== 'g_sneak'), { jur: ev.jur }); return; }
        openCheck(ev.dest, ev.jur, [], { title: ev.dyn.title, only: ['c_flee', 'c_fight'], then: 'map' }); return;
      }
      case 'g_surr': arrest(ev.jur, { surrender: true, at: ev.dest }); return;
      case 'g_submit': arrest(ev.jur, { at: ev.dest }); return;
      case 'g_resist': return fight('resist', rep(guardsN(ev.dest, L.CHECK.guardMax), 'patrol'), ev.dest);
      case 'g_flee':
        if (K.rnd() < K.retreatChance(0)) return res(G2.fled, 'good', 'map');
        K.log(G2.fleeFail, 'bad'); arrest(ev.jur, { at: ev.dest }); return;
      case 'g_leave': return res(G2.left, '', 'map');
      // ---- 盤查 ----
      case 'c_accept': {
        confiscate(); addPending(ev);
        if (ev.felony) { K.log(C.accepted, 'bad'); arrest(ev.jur, { at: ev.dest }); return; }
        return res(C.accepted, 'bad', ev.then);
      }
      case 'c_talk': {
        K.gainProf('shuo', 8, 20);
        if (K.rnd() < talkP(ev.dw, ev.felony)) return res(C.talked, 'good', ev.then);
        K.log(C.talkFail, 'bad'); addW(ev.jur, 'obstruct', {}); return choose('c_accept');
      }
      case 'c_bribe': {
        const n = Math.ceil(L.CHECK.bribe * ev.dw * TM.modMul('law.bribe', { jur: ev.jur }));
        if (s.silver < n) return;
        s.silver -= n;
        if (K.rnd() < L.CHECK.bribeP) return res(C.bribed, 'good', ev.then);
        K.log(C.bribeFail, 'bad'); addW(ev.jur, 'obstruct', {}); return choose('c_accept');
      }
      case 'c_flee': {
        if (K.rnd() < fleeP()) { confiscate(); addW(ev.jur, 'refuse', ev.felony ? { dw: L.CHARGES.refuse.wang + L.CHECK.felonyFlee } : {}); return res(C.fled, 'bad', 'map'); }
        K.log(C.fleeFail, 'bad'); confiscate(); addPending(ev); addW(ev.jur, 'refuse', {});
        if (ev.felony || (w && w.tier >= 4)) { arrest(ev.jur, { at: ev.dest }); return; }
        return res(C.accepted, 'bad', ev.then === 'enter' ? 'enter' : 'map');
      }
      case 'c_fight': return fight('check', rep(guardsN(ev.dest, L.CHECK.patrolMax), 'patrol'), ev.dest);
      // ---- 賞金獵人 ----
      case 'h_talk': {
        K.gainProf('shuo', 8, 20); const hu = hunterById(ev.hid);
        if (K.rnd() < hunterTalkP(ev.jur)) { hu.state = 'away'; hu.backT = s.t + L.HUNTER.awayDays * 1440; return res(H.talked, 'good', 'arrive'); }
        K.log(H.talkFail, 'bad'); return fight('hunter', [hu.elite ? 'hunter_elite' : 'hunter'], ev.dest, { hid: ev.hid });
      }
      case 'h_bribe': {
        const hu = hunterById(ev.hid); if (s.silver < ev.bribe) return;
        s.silver -= ev.bribe;
        if (K.rnd() < L.HUNTER.bribeP) { hu.state = 'away'; hu.backT = s.t + L.HUNTER.awayDays * 1440; return res(H.bribed, 'good', 'arrive'); }
        K.log(H.bribeFail, 'bad'); return fight('hunter', [hu.elite ? 'hunter_elite' : 'hunter'], ev.dest, { hid: ev.hid });
      }
      case 'h_fight': { const hu = hunterById(ev.hid); return fight('hunter', [hu.elite ? 'hunter_elite' : 'hunter'], ev.dest, { hid: ev.hid }); }
      case 'h_flee': {
        if (K.rnd() < K.retreatChance(0)) return res(H.fled, 'good', 'arrive');
        K.log(H.fleeFail, 'bad'); const hu = hunterById(ev.hid); return fight('hunter', [hu.elite ? 'hunter_elite' : 'hunter'], ev.dest, { hid: ev.hid });
      }
      case 'h_surr': arrest(ev.jur, { by: 'hunter', at: ev.dest }); return;
      // ---- 黑水殺手 ----
      case 'a_fight': return fight('assassin', ev.foes, ev.dest);
      case 'a_flee':
        if (K.rnd() < K.retreatChance(0)) return res(STR.assassin.fled, 'good', 'arrive');
        K.log(STR.assassin.fleeFail, 'bad'); return fight('assassin', ev.foes, ev.dest);
    }
  }
  function eventDone(ev) {
    const s = st();
    if (ev.after === 'enter') { s.law.gatePass = null; K.enterNode(ev.dest); }
    else if (ev.after === 'arrive') { if (!gate(ev.dest)) K.enterNode(ev.dest); }
    else { s.scene = 'map'; s.loc = ev.dest || s.loc; s.law.sneak = null; } // 離開城裡＝不再潛伏
  }
  function payTo(n, tid) {
    const s = st(); if (s.silver < n) return false;
    s.silver -= n; const t = K.townOf(tid);
    if (t) { t.T = r2(t.T + n); t.acc.fines += n; }
    return true;
  }

  // 賞金獵人（5.5）與黑水殺手（4.3）：travel() 抵達後、一般遇襲判定前
  function ensureHunters(tier) {
    const s = st(), Hn = L.HUNTER, want = tier >= 4 ? Hn.n4 : Hn.n3, elite = tier >= 4 ? Hn.elite4 : 0;
    const norm = s.law.hunters.filter((h) => !h.elite), el = s.law.hunters.filter((h) => h.elite);
    while (norm.length < want) { const h = { id: 'h' + (s.law.hunters.length + 1), elite: false, state: 'ready', backT: 0 }; s.law.hunters.push(h); norm.push(h); }
    while (el.length < elite) { const h = { id: 'h' + (s.law.hunters.length + 1), elite: true, state: 'ready', backT: 0 }; s.law.hunters.push(h); el.push(h); }
    s.law.hunters.forEach((h) => { if (h.state === 'away' && s.t >= h.backT) h.state = 'ready'; });
    return s.law.hunters.filter((h) => h.state === 'ready' && (tier >= 4 || !h.elite));
  }
  function hunterById(id) { return st().law.hunters.find((h) => h.id === id); }
  function hunterP(w, wild) {
    const Hn = L.HUNTER; let p = clamp(BOUNTY(w) / Hn.div, Hn.lo, Hn.hi);
    if (wild) p *= Hn.wildMult;
    if (['bad', 'xiong'].includes(st().karma.tier)) p *= Hn.badMult;
    if (window.SHL_FAME) p *= window.SHL_FAME.hunterMult(); // DEV-FAME-a 5.2：有名的通緝犯，獵人來得更勤
    return p;
  }
  function hunterTalkP(jur) { const T = L.HUNTER.talk, w = st().wanted[jur]; return clamp(T.a + T.kShuo * K.profLv('shuo') + T.kKou * (K.attrVal('kou') - 10) - T.kW * (w ? w.w : 0), T.lo, T.hi); }
  function travelHook(from, to, p) {
    const s = st(); s.law.sneak = null;
    if (s.hunt.on) return false;
    // 追殺（SPEC-EVIL 4.8，DEV-EVIL-a）：每派一列，表在 js/evil.js（D.ROUTES[f].evil.hunt）；H ≥ 30 才判。
    // where：night＝黑夜離開城鎮（黑水）｜leave＝離開城鎮（日夜）｜wild＝每段路各判一次。黑水照舊吃 S.rng，其他派用世界擲骰
    const t0 = s.t - p.hours * 60, fromTown = D.NODES[from].kind === 'town';
    for (const h of (window.SHL_EVIL ? window.SHL_EVIL.hunts() : [])) {
      const H = s.hostility[h.key] || 0; if (H < L.H_TIERS[1]) continue;
      const n = h.where === 'wild' ? p.edges.length : fromTown && (h.where === 'leave' || TM.phaseOf(t0) === 'night') ? 1 : 0; if (!n) continue;
      const hi = H >= L.H_TIERS[2] ? 1 : 0, pa = 1 - Math.pow(1 - h.p[hi], n);
      if ((h.key === 'black' ? K.rnd() : K.wrnd('evil:hunt:' + h.key, s.t, 0)) < pa) {
        openEvent('assassin', to, h.title, h.text, [opt('a_fight', STR.assassin.fight, STR.assassin.fightNote), opt('a_flee', STR.assassin.flee, tx(STR.assassin.fleeNote, { p: pct(K.retreatChance(0)) }))], { foes: h.foes[hi] });
        return true;
      }
    }
    // 賞金獵人：tier ≥ 3 的管轄內或其官道段
    const nodes = [from].concat(p.edges.stops || [to]);
    const roads = p.edges.map((e) => [e.a, e.b]);
    let best = null;
    ['wang', 'jun'].forEach((jur) => {
      const w = s.wanted[jur]; if (!w || w.tier < 3) return;
      const touch = nodes.some((n) => L.JUR_NODE[n] === jur) || (jur === 'wang' && roads.some((r) => jurAt(null, null, r) === 'wang'));
      if (touch && (!best || w.w > s.wanted[best].w)) best = jur;
    });
    if (!best) return false;
    const w = s.wanted[best], ready = ensureHunters(w.tier);
    if (!ready.length) return false;
    if (K.rnd() >= hunterP(w.w, p.wild)) return false;
    const hu = ready.find((h) => h.elite) || ready[0];
    const bribe = Math.ceil(L.HUNTER.bribe * BOUNTY(w.w) * (s.karma.tier === 'xiong' ? L.HUNTER.xiongBribe : 1));
    const Hs = STR.hunter;
    openEvent('hunter', to, Hs.title, tx(Hs.text, { kind: hu.elite ? Hs.elite : Hs.normal, bounty: Math.round(BOUNTY(w.w)) }), [
      opt('h_talk', Hs.talk, tx(Hs.talkNote, { p: pct(hunterTalkP(best)) })), opt('h_bribe', Hs.bribe, tx(Hs.bribeNote, { n: bribe, p: pct(L.HUNTER.bribeP) })),
      opt('h_fight', Hs.fight, Hs.fightNote), opt('h_flee', Hs.flee, tx(Hs.fleeNote, { p: pct(K.retreatChance(0)) })), opt('h_surr', Hs.surrender, Hs.surrenderNote)], { jur: best, hid: hu.id, bribe });
    return true;
  }

  // 戰鬥：擊殺與結束（守衛、獵人、殺手、前線）
  function killed(e, ctx) {
    const s = st(), E = D.ENEMIES[e.id];
    if (E.law === 'guard') { e.lawDone = true; act('kill_innocent', { victim: ['guard'], seen: true, jur: ctx.jur || jurAt(ctx.node), loc: ctx.node, detected: true }); }
    else if (E.law === 'hunter') { const hu = hunterById(ctx.hid); if (hu) { hu.state = 'dead'; if (!s.law.hunters.some((h) => h !== hu && h.state === 'dead')) s.law.refillWday = wdayOf(); } s.hostility.wuqi = (s.hostility.wuqi || 0) + L.HUNTER.wuqiKill; K.log(STR.hunter.killed, 'bad'); }
    else if (E.law === 'assassin') addH(L.H_KILL);
  }
  function combatEnd(ctx, how, c) {
    const s = st();
    if (ctx.kind === 'wave') return waveEnd(ctx, how);
    if (ctx.kind === 'resist' || ctx.kind === 'check') {
      if (how === 'retreat') retreatGuards(c); // 打傷沒打倒的守衛記傷官（第 6 節選項 5：依實際傷害）
      s.scene = 'map'; s.loc = ctx.node; s.law.sneak = null; return;
    }
    if (ctx.kind === 'hunter' || ctx.kind === 'assassin') { if (!gate(ctx.then)) K.enterNode(ctx.then); return; }
    K.enterNode(ctx.node);
  }
  // 撤退離開拒捕戰鬥時：受傷但沒倒的守衛記傷人（對守衛＝傷官）
  function retreatGuards(c) { if (!c || c.ctx.type !== 'law') return; c.enemies.forEach((e) => { if (D.ENEMIES[e.id].law === 'guard' && e.hp > 0 && e.hp < e.max) act('assault', { victim: ['guard'], seen: true, jur: c.ctx.jur, loc: c.ctx.node, detected: true }); }); }

  // ================= 逮捕、案卷、判決（第 9 節） =================
  function goodEvidence(kr, wd) {
    const g = kr.good30.filter((x) => wd - x.wday < L.GOOD30_DAYS);
    return g.some((x) => x.cls === 'heavy') || g.filter((x) => x.cls === 'mid').length >= 3;
  }
  // 純函式：9.3 J 的各項。p = { tier, nKill, blood, massacre, traffick, noble, sponsors, surrender, fight, renluTier, captives, trafficN, fugitive }
  function judge(p) {
    const parts = {
      Jk: p.tier === 'xiong' ? 3 : p.tier === 'bad' ? 0 : -1,
      Jcrime: Math.min(3, p.nKill || 0) + (p.blood ? 3 : 0) + (p.massacre ? 3 : 0) + (p.traffick ? 2 : 0),
      Jvictim: p.noble ? 2 : 0,
      Jsponsor: (p.sponsors || 0) === 0 ? 2 : -2,
      Jself: p.surrender ? -3 : 0,
      Jfight: p.fight ? -1 : 0,
      Jrenlu: p.traffick ? (p.renluTier === 3 ? 2 : p.renluTier >= 4 ? 3 : 0) + (p.captives ? 1 : 0) + ((p.trafficN || 0) >= 3 ? 1 : 0) : 0,
      Jjur: 0,
      Jfug: p.fugitive ? 3 : 0,
    };
    const J = Object.keys(parts).reduce((a, k) => a + parts[k], 0);
    return { J, parts, verdict: J >= L.JUDGE_J_DEATH ? 'death' : 'front' };
  }
  function canFight() { return D.PROFS.some((p) => p.grp === 'wu' && K.profLv(p.id) >= 25); }
  function caseFrom(jur, o) {
    const s = st(), w = wantedOf(jur), ch = w.charges.map((c) => c.id);
    return {
      id: 'case' + (++s.uid), jur, t0: s.t, charges: Array.from(new Set(ch)), felony: !!w.felony, massacre: !!w.massacre, victimNoble: !!w.noble,
      nKill: ch.filter((c) => c === 'kill_innocent').length, blood: ch.includes('blood_rite'), traffick: ch.filter((c) => c === 'traffick').length,
      renluTier: (s.renlu && s.renlu.tier) || 0, captives: !!o.captives, surrender: !!o.surrender, wcase: w.w, fugitive: !!w.fugitive,
      killDawn: !!w.killDawn, desert: !!s.law.deserter, karmaTier: s.karma.tier, sponsors: [], visitors: [], noticed: [], stage: 'pend', escWday: -99, bribed: false, by: o.by || null,
    };
  }
  function bountyPay(jur, tid) {
    const s = st(), w = s.wanted[jur]; const t = K.townOf(tid); if (!w || !t) return 0;
    const paid = r2(Math.min(BOUNTY(w.w), Math.max(0, t.T)));
    t.T = r2(Math.max(0, t.T - paid)); t.acc.bountyPaid += paid;
    return paid;
  }
  function arrest(jur, o) {
    o = o || {}; const s = st();
    if (s.hunt.on) return null;               // 12.1：獵令狀態下不進判決
    const C = caseFrom(jur, o);
    const RJ = o.at && D.regionDef ? D.regionDef(o.at).jail : null; // DEV-REGION2（F11）：王法的牢依被捕所在大區
    const at = jur === 'jun' ? L.JAIL_AT.jun : o.at === 'duyin' ? 'duyin' : RJ && RJ !== L.JAIL_AT.wang ? RJ : L.JAIL_AT.wang;
    if (o.by === 'hunter') C.bountyPaid = bountyPay(jur, at);
    confiscate();
    if (!C.felony && !(jur === 'jun' && C.desert)) {
      C.verdict = 'jail'; C.stage = 'jail';
      C.pendEnd = s.t + Math.max(1, Math.ceil(C.wcase / 10)) * 1440;
    } else {
      C.sponsors = rescues(C);
      const jd = judge({ tier: C.karmaTier, nKill: C.nKill, blood: C.blood, massacre: C.massacre, traffick: C.traffick > 0, noble: C.victimNoble, sponsors: C.sponsors.length, surrender: C.surrender, fight: canFight(), renluTier: C.renluTier, captives: C.captives, trafficN: C.traffick, fugitive: C.fugitive });
      C.J = jd.J; C.Jparts = jd.parts;
      if (jur === 'jun') C.verdict = C.killDawn || C.desert ? 'death' : C.renluTier >= 3 ? jd.verdict : 'front';
      else C.verdict = C.desert ? 'death' : jd.verdict;
      C.noExit = C.verdict === 'death' && C.karmaTier === 'xiong' && C.massacre && C.sponsors.length === 0;
      C.pendEnd = s.t + L.PEND_H[jur][C.verdict === 'death' ? 'death' : 'front'] * 60;
    }
    s.case = C; s.law.sneak = null; s.law.pending = null;
    s.combat = null; s.event = null; s.loot = null; s.townTab = null; s.street = null; s.say = null; s.trade = null; s.dest = null;
    s.loc = at; s.scene = 'law';
    K.log(tx(STR.jail.jailIn, { jail: townName(at) }) + STR.jail.verdict + '：' + STR.verdict[C.verdict] + '。', 'bad');
    TM.emit('law.arrest', { jur, case: C }); TM.emit('law.verdict', { case: C });
    return C;
  }
  function surrender(jur) { const w = st().wanted[jur]; if (!w || !(w.w >= 1 || w.charges.length)) return null; return arrest(jur, { surrender: true, at: st().loc }); }

  // ================= 撈人（第 11 節） =================
  function rescueCost(id, C) {
    const s = st(), B = BOUNTY(C.wcase), xiong = s.karma.tier === 'xiong';
    if (id === 'r_star') return Math.ceil(L.RESCUE.star.mult * B * (G.repOk('star', L.RESCUE.star.half) ? 0.5 : 1) * (xiong ? L.RESCUE.star.xiong : 1));
    if (id === 'r_shrine') return L.RESCUE.shrine.cost;
    if (id === 'r_black') return Math.ceil(B * ((s.black && s.black.rep >= L.RESCUE.black.rep2) ? L.RESCUE.black.mult2 : L.RESCUE.black.mult));
    return 0;
  }
  function rescueOk(id, C) {
    const s = st(), tier = s.karma.tier, R = L.RESCUE;
    if (C.noExit) return false;
    const killLike = C.charges.some((c) => ['kill_innocent', 'kill_officer', 'blood_rite', 'massacre', 'traffick'].includes(c));
    const pay = (n) => s.silver >= n;
    switch (id) {
      case 'r_dawn': return G.repOk('dawn', R.dawn.rep) && atLeast(tier, 'normal') && !C.massacre && !C.blood && !C.traffick && !(C.jur === 'jun' && (C.killDawn || C.desert));
      case 'r_star': return !C.massacre && pay(rescueCost(id, C));
      case 'r_crow': return G.repOk('crow', R.crow.rep) && atLeast(tier, 'normal') && !C.massacre && !C.renluTier;
      case 'r_shrine': return tier !== 'xiong' && !killLike && goodEvidence(s.karma, wdayOf()) && pay(R.shrine.cost);
      case 'r_wuqi': return !!s.law.wuqiOpen && !C.massacre && (s.hostility.wuqi || 0) < R.wuqi.hostile; // 灰窯原還沒有無旗營的接頭處：預設關
      case 'r_black': return !!(s.black && s.black.rep >= R.black.rep) && !(s.hostility.black > 0) && !C.renluTier && !renluTouched() && !C.massacre && pay(rescueCost(id, C));
    }
    // 邪派（11.2）：S.sects[派] = 'outer'|'formal'|'core'（SPEC-04 之後以其欄位名替換）
    if (L.EVIL_RESCUE[id]) return evilRescueOk(id, s.sects && s.sects[id.slice(2)], C.massacre);
    return false;
  }
  function evilRescueOk(id, rank, massacre) {
    const E = L.EVIL_RESCUE[id]; if (!E || !rank || rank === 'outer') return false;
    const need = massacre ? E.massacre : E.normal; if (!need) return false;
    return need === 'formal' ? rank === 'formal' || rank === 'core' : rank === 'core';
  }
  function rescues(C) { return ['r_dawn', 'r_star', 'r_crow', 'r_shrine', 'r_wuqi', 'r_black'].concat(Object.keys(L.EVIL_RESCUE)).filter((id) => rescueOk(id, C)); }
  function rescue(id) {
    const s = st(), C = s.case; if (!C || !rescueOk(id, C)) { K.log(STR.jail.rescueFail, 'bad'); return false; }
    const w = wantedOf(C.jur), cost = rescueCost(id, C);
    if (cost && s.silver < cost) { K.log(STR.jail.rescueFail, 'bad'); return false; }
    s.silver -= cost;
    K.log(tx(STR.jail.rescued, { who: STR.rescue[id] || id }), 'good');
    switch (id) {
      case 'r_dawn':
        C.dawn = true; C.verdict = 'front';
        C.pendEnd = Math.max(s.t + 60, C.t0 + L.PEND_H[C.jur].front * 60); // 取值：改判後照前線待決期重算（從逮捕時起），不早於一小時後
        return true;
      case 'r_shrine':
        if (C.verdict === 'death') { C.verdict = 'front'; C.pendEnd = Math.max(s.t + 60, C.t0 + L.PEND_H[C.jur].front * 60); }
        else { C.verdict = 'labour'; C.stage = 'jail'; C.pendEnd = s.t + L.JAIL.labourDays * 1440; }
        return true;
      case 'r_star': closeCase(Math.max(0, w.w - L.RESCUE.star.dw)); return true;
      case 'r_crow': s.law.crowDebt = { wday: wdayOf(), w: w.w, jur: C.jur }; closeCase(Math.max(0, w.w - L.RESCUE.crow.dw)); return true;
      case 'r_wuqi': s.law.wuqiDebt = { wday: wdayOf(), jobs: 0 }; closeCase(L.RESCUE.wuqi.w); return true;
      case 'r_black': s.law.favor += 1; s.law.favorWday = wdayOf(); breakout(); return true;
      default: breakout(); return true; // 邪派：逃獄後果（各派代價歸 SPEC-04）
    }
  }
  // 結案：清掉案卷，該管轄 W 設為 to（felony 清除），回到所在城鎮
  function closeCase(to) {
    const s = st(), C = s.case; if (!C) return;
    s.case = null; clearW(C.jur, to); s.law.gatePass = s.loc;
    TM.emit('law.release', { case: C });
    K.enterNode(s.loc);
  }
  // 逃獄後果：案卷作廢，W = max(W + 20, 50)，成為逃犯
  function breakout() {
    const s = st(), C = s.case; if (!C) return;
    s.case = null; const w = wantedOf(C.jur);
    w.w = r2(Math.min(L.W_MAX, Math.max(w.w + L.ESCAPE.wAdd, L.ESCAPE.wMin))); w.fugitive = true;
    w.charges.push({ id: 'jailbreak', t: s.t, dw: L.ESCAPE.wAdd });
    w.tier = Math.max(w.tier, 0); stepTier(C.jur, s.t);
    TM.emit('law.release', { case: C, fugitive: true });
    s.scene = 'map';
  }
  function escapeP() { const E = L.ESCAPE; return clamp(E.a + E.kShen * (K.attrVal('shen') - 10) + E.kShan * K.profLv('shan'), E.lo, E.hi); }
  function escape() {
    const s = st(), C = s.case; if (!C || C.noExit || C.stage !== 'pend') return false;
    if (TM.phaseOf(s.t) !== 'night') { K.log(STR.jail.escapeDay, 'bad'); return false; }
    const wd = wdayOf(); if (C.escWday === wd) { K.log(STR.jail.escapeTried, 'bad'); return false; }
    C.escWday = wd;
    if (K.rnd() < escapeP()) { K.log(STR.jail.escaped, 'good'); breakout(); return true; }
    const d = Math.round(K.maxHp() * L.ESCAPE.failHp); s.hp = Math.max(1, s.hp - d);
    K.log(tx(STR.jail.escapeFail, { n: d }), 'bad'); return false;
  }
  function guardBribeCost(C) { return Math.max(L.BRIBE_GUARD.min, Math.ceil(L.BRIBE_GUARD.mult * BOUNTY(C.wcase))); }
  function bribeGuard() {
    const s = st(), C = s.case; if (!C || C.noExit || C.stage !== 'pend') return false;
    if (C.bribed) { K.log(STR.jail.bribeUsed, 'bad'); return false; }
    const n = guardBribeCost(C); if (s.silver < n) { K.log(STR.gate.noMoney, 'bad'); return false; }
    s.silver -= n; C.bribed = true;
    if (K.rnd() < L.BRIBE_GUARD.p) { K.log(STR.jail.bribed, 'good'); breakout(); return true; }
    K.log(STR.jail.bribeFail, 'bad'); return false;
  }
  function paroleCost(C) { return Math.round(L.PAROLE.mult * (BOUNTY(C.wcase) + L.PAROLE.add)); }
  function paroleOk(C) { const s = st(); return !C.noExit && C.stage === 'pend' && s.karma.k > -100 && !C.massacre && goodEvidence(s.karma, wdayOf()); }
  function parole() {
    const s = st(), C = s.case; if (!C) return false;
    if (!paroleOk(C)) { K.log(STR.jail.paroleNo, 'bad'); return false; }
    const n = paroleCost(C); if (s.silver < n) { K.log(STR.gate.noMoney, 'bad'); return false; }
    s.silver -= n; C.verdict = 'jail'; C.stage = 'jail'; C.parole = true; C.pendEnd = s.t + L.JAIL.parole.days * 1440;
    const w = wantedOf(C.jur); w.felony = false; w.w = L.JAIL.parole.w;
    K.log(STR.jail.paroled, 'good'); return true;
  }
  function whatNext(C) { return C.stage === 'jail' ? STR.jail.release : C.verdict === 'death' ? STR.jail.exec : STR.jail.toFront; }
  // 到期處理：死刑執行、押送前線、出獄
  function due() {
    const s = st(), C = s.case; if (!C || s.t < C.pendEnd || s.combat || s.dead) return false;
    if (C.stage === 'jail') { s.case = null; clearW(C.jur, L.JAIL.releaseW); K.log(tx(STR.jail.released, { jur: STR.jur[C.jur], w: L.JAIL.releaseW }), 'good'); TM.emit('law.release', { case: C }); s.law.gatePass = s.loc; K.enterNode(s.loc); return true; }
    if (C.verdict === 'death') { TM.emit('law.exec', { case: C }); K.die(STR.death.exec); return true; }
    startFront(C); return true;
  }

  // ================= 押前線（10.5） =================
  function startFront(C) {
    const s = st(), F = L.FRONT, dawn = !!C.dawn;
    const stash = { equip: Object.assign({}, s.equip), pack: s.pack.slice() };
    Object.keys(s.equip).forEach((k) => { if (k !== 'bag' && k !== 'cartLocked') s.equip[k] = null; });
    F.gear.forEach((b) => { const eq = K.newEq(b).eq; eq.front = true; s.equip[K.eqBase(eq).slot] = eq; });
    s.pack = [{ k: 'pot_hp', n: F.potions, front: true }]; K.padPack();
    const startDay = K.dayOf(s.t);
    const waves = (dawn ? F.wavesDawn : F.waves).map((d) => (startDay - 1 + d - 1) * 1440 + F.waveMin);
    s.front = { jur: C.jur, caseId: C.id, start: s.t, end: s.t + (dawn ? F.daysDawn : F.days) * 1440, days: dawn ? F.daysDawn : F.days, startDay, waves, next: 0, stash, potions: F.potions };
    C.stage = 'front';
    s.loc = L.FRONT_AT; s.scene = 'law';
    K.log(STR.front.start, 'bad');
  }
  function frontTick() {
    const s = st(), Fr = s.front; if (!Fr || s.combat || s.dead || s.scene === 'loot') return false;
    if (Fr.next < Fr.waves.length && s.t >= Fr.waves[Fr.next]) {
      s.hp = K.maxHp(); K.log(STR.front.heal, 'good'); K.log(tx(STR.front.wave, { n: Fr.next + 1 }), 'bad');
      K.startCombat(L.FRONT.wave[Fr.next], { type: 'law', kind: 'wave', idx: Fr.next, node: L.FRONT_AT, noRetreat: true });
      return true;
    }
    if (Fr.next >= Fr.waves.length && s.t >= Fr.end) { releaseFront(); return true; }
    return false;
  }
  function waveEnd(ctx, how) { const s = st(); if (s.front) { s.front.next = ctx.idx + 1; s.scene = 'law'; } }
  function releaseFront() {
    const s = st(), Fr = s.front, C = s.case; if (!Fr) return;
    s.equip = Fr.stash.equip; s.pack = Fr.stash.pack; K.padPack();
    s.front = null; s.case = null; clearW(Fr.jur, 0);
    K.log(tx(STR.front.released, { jur: STR.jur[Fr.jur] }), 'good');
    TM.emit('law.release', { case: C });
    s.law.gatePass = s.loc; K.enterNode(s.loc);
  }
  function desert() {
    const s = st(), Fr = s.front; if (!Fr || s.combat) return false;
    s.front = null; s.case = null; s.law.deserter = true;  // 臨陣脫逃：再被捕判斬
    const w = wantedOf(Fr.jur); w.w = r2(Math.min(L.W_MAX, Math.max(w.w + L.ESCAPE.wAdd, L.ESCAPE.wMin))); w.fugitive = true; w.felony = true;
    w.charges.push({ id: 'desert', t: s.t, dw: 0 });
    // 取值：規格沒寫逃離前線時封存的行囊怎麼辦；逃兵帶不走封存品，制式裝備留在身上
    K.log(STR.front.deserted, 'bad'); stepTier(Fr.jur, s.t);
    s.scene = 'map';
    return true;
  }
  function noDrop(from) {
    const s = S(); if (!s || !s.front) return false;
    const [z, v] = from.split(':');
    if (z === 'slot') return !!(s.equip[v] && s.equip[v].front);
    if (z === 'pack') { const it = s.pack[+v]; return !!(it && ((it.k === 'eq' && it.eq.front))); }
    return false;
  }

  // 牢內／前線的等待：一次一小時，遇到預告、送飯、訪客、天黑或到期就停（快轉不能跳過預告，10.1）
  function wait(mode) {
    const s = st(); if (!(s.case || s.front) || s.combat || s.dead) return;
    const base = s.front ? { exposure: 'town', fatMult: L.FRONT.fatMult, hpFloor: 1 } : { exposure: 'indoor', hpFloor: 1 };
    const max = mode === 'hour' ? 1 : 24;
    for (let i = 0; i < max; i++) {
      s.law.ping = false;
      // 不跨過到期時刻與下一波：最後一段只走到那個時刻
      let mins = 60;
      const tgt = s.front ? (s.front.next < s.front.waves.length ? s.front.waves[s.front.next] : s.front.end) : s.case.pendEnd;
      if (tgt > s.t) mins = Math.min(60, tgt - s.t);
      // 取值：規格說牢飯兩餐「SPEC-TIME 不進警示」、牢內不餓死，但沒寫牢裡怎麼睡。黑夜的鐘點當作睡覺：
      // 飽食照 SPEC-TIME 6.2 睡眠 1.25／小時，疲累照露宿 8 小時 −50 的速率回復；白天照一般消耗（前線勞役疲累 ×1.25）
      const night = TM.phaseOf(s.t) === 'night', h = mins / 60;
      K.passTime(h, night ? Object.assign({}, base, { food: L.JAIL.sleepFood * h, fat: -L.JAIL.sleepRest * h, noRegen: false }) : base);
      if (s.dead) return;
      if (s.front ? frontTickDue() : s.t >= s.case.pendEnd) break;
      if (s.law.ping) break;
    }
  }
  function frontTickDue() { const Fr = st().front; return !Fr || (Fr.next < Fr.waves.length ? S().t >= Fr.waves[Fr.next] : S().t >= Fr.end); }

  // ================= 消除通緝（第 8 節） =================
  function payoff(jur) {
    const s = st(); jur = jur || 'wang'; const w = s.wanted[jur];
    if (jur !== 'wang' || !w || !(w.w > 0) || w.tier > 2) return { ok: false, why: 'none' };
    if (w.felony) return { ok: false, why: 'felony' }; // 取值：重罪要過堂，罰金不收（規格 8.1 沒排除，取保守）
    const n = Math.round(L.PAYOFF * BOUNTY(w.w));
    if (!payTo(n, K.townOf(s.loc) ? s.loc : 'huiyao')) return { ok: false, why: 'money', n };
    clearW(jur, 0); return { ok: true, n };
  }
  function merit(kind) {
    const s = st();
    const j = s.wanted.jun; if (j && j.w > 0 && j.w < L.MERIT.junMaxW) clearW('jun', 0);
    const w = s.wanted.wang; if (w && w.w > 0) { w.w = Math.max(0, w.w - L.MERIT.wang); if (w.w <= L.FELONY_CLEAR_W) w.felony = false; if (!w.w) clearW('wang', 0); stepTier('wang'); }
  }
  function fixPrice(who) {
    const s = st(), w = s.wanted.wang; if (!w) return 0; const B = BOUNTY(w.w), F = L.FIX;
    if (who === 'star') return Math.ceil(F.star.mult * B * (G.repOk('star', F.star.half) ? 0.5 : 1) * (s.karma.tier === 'xiong' ? F.star.xiong : 1));
    if (who === 'black') return Math.ceil(B * (s.black && s.black.rep >= F.black.rep2 ? F.black.mult2 : F.black.mult));
    return 0;
  }
  function fix(who) {
    const s = st(), w = s.wanted.wang, F = L.FIX, wd = wdayOf(); const tier = s.karma.tier;
    if (who === 'crow') {
      if (!atLeast(tier, 'normal')) return { ok: false, why: 'no' };
      const fresh = s.codex.filter((x) => !s.reported.includes(x)); if (!fresh.length) return { ok: false, why: 'codex' };
      const had = ['wang', 'jun'].some((j) => s.wanted[j] && s.wanted[j].spreadW > 0); if (!had) return { ok: false, why: 'nothing' };
      s.reported.push(fresh[0]);
      ['wang', 'jun'].forEach((j) => { const x = s.wanted[j]; if (x && x.spreadW > 0) { x.w = r2(Math.max(0, x.w - x.spreadW)); x.spreadW = 0; if (x.w <= L.FELONY_CLEAR_W) x.felony = false; if (!x.w) clearW(j, 0); stepTier(j); } });
      return { ok: true };
    }
    if (!w || !(w.w > 0)) return { ok: false, why: 'nothing' };
    let dw = 0;
    if (who === 'dawn') {
      if (!G.repOk('dawn', F.dawn.rep) || !atLeast(tier, 'normal')) return { ok: false, why: 'no' };
      if (wd - s.law.dawnFixWday < F.dawn.cd) return { ok: false, why: 'cd', n: F.dawn.cd - (wd - s.law.dawnFixWday) };
      s.law.dawnFixWday = wd; dw = F.dawn.dw;
    } else if (who === 'star') {
      if (w.massacre) return { ok: false, why: 'no' };
      const n = fixPrice('star'); if (s.silver < n) return { ok: false, why: 'money', n };
      s.silver -= n; dw = F.star.dw;
    } else if (who === 'black') {
      if (!(s.black && s.black.rep >= F.black.rep) || s.hostility.black > 0 || renluTouched()) return { ok: false, why: 'no' };
      const n = fixPrice('black'); if (s.silver < n) return { ok: false, why: 'money', n };
      s.silver -= n; dw = F.black.dw; s.law.favor += 1; s.law.favorWday = wd;
    } else return { ok: false, why: 'no' };
    w.w = r2(Math.max(0, w.w - dw)); if (w.w <= L.FELONY_CLEAR_W) w.felony = false; if (!w.w) clearW('wang', 0);
    stepTier('wang');
    return { ok: true, dw };
  }
  function blackJob() { const s = st(); if (s.law.favor > 0) s.law.favor--; addH(-L.H_JOB); }
  function payH() { const s = st(), n = L.H_PAY * (s.hostility.black || 0); if (s.silver < n) return false; s.silver -= n; s.hostility.black = 0; return true; }

  // 建築內的服務（game.service 的 default 交給這裡；回 true＝已處理，game 端負責 commit）
  function service(k) {
    const s = st(), bid = s.townTab, Sv = STR.svc;
    switch (k) {
      case 'law_sin': {
        if (!L.SHRINE_BLD.includes(bid)) return false;
        const r = sinRemove();
        K.log(r.ok ? tx(Sv.sinDone, { dk: r2(r.dk) }) : r.why === 'xiong' ? Sv.sinXiong : r.why === 'season' ? Sv.sinSeason : r.why === 'money' ? STR.gate.noMoney : Sv.sinNone, r.ok ? 'good' : 'bad');
        return true;
      }
      case 'law_fine': {
        if (!L.FINE_BLD.includes(bid)) return false;
        const r = payoff('wang');
        K.log(r.ok ? tx(Sv.fined, { n: r.n }) : r.why === 'felony' ? Sv.fineFelony : r.why === 'money' ? STR.gate.noMoney : Sv.fineNo, r.ok ? 'good' : 'bad');
        return true;
      }
      case 'law_surr': {
        const jur = L.SURRENDER_BLD[bid]; if (!jur) return false;
        if (!surrender(jur)) K.log(Sv.surrenderNo, 'bad');
        return true;
      }
      case 'law_fix_dawn': case 'law_fix_star': case 'law_fix_crow': {
        const who = k.slice(8); if (!(L.FIX_BLD[who] || []).includes(bid)) return false;
        const r = fix(who), name = who === 'dawn' ? D.FACTIONS.dawn.name : who === 'star' ? D.FACTIONS.star.name : D.FACTIONS.crow.name;
        K.log(r.ok ? (who === 'crow' ? Sv.crowFixed : tx(Sv.fixed, { who: name })) : r.why === 'cd' ? tx(Sv.fixCd, { n: r.n }) : r.why === 'money' ? STR.gate.noMoney : r.why === 'nothing' ? Sv.fixNothing : tx(Sv.fixNo, { who: name }), r.ok ? 'good' : 'bad');
        return true;
      }
    }
    return false;
  }

  // ================= 終融、獵令、墓誌銘（第 12 節） =================
  function setHunt(on) {
    const s = st(); s.hunt.on = !!on;
    if (on) { if (s.case) { s.case = null; } s.front = null; s.law.sneak = null; if (s.scene === 'law') s.scene = 'map'; }
  }
  function epitaph(cause) {
    const s = st(), kr = s.karma, yzNo = !!(D.GRAVE && s.yzGrudge >= D.GRAVE.GRUDGE_NOGRAVE);
    return { karmaTier: kr.tier, cause, affiliation: [], repented: kr.minK <= -100 && kr.k >= -29, grave: !(s.hunt && s.hunt.on) && !renluTouched() && !yzNo, graveReason: yzNo ? 'yz_grudge' : null, renluSold: (s.renlu && s.renlu.sold) || 0, rescued: (s.renlu && s.renlu.rescued) || 0 }; // DEV-EVIL-a：碰過人口沒有墓；墓誌銘「經手」「救回」兩行（SPEC-EVIL 10.4） // DEV-GRAVE：義莊嫌隙 ≥3 不收屍
  }
  function deathCause(cause) {
    const s = S(); if (!s) return cause;
    const c = s.combat && s.combat.ctx;
    if (c && c.type === 'law') {
      if (c.kind === 'wave') return STR.death.front;
      if (c.kind === 'resist' || c.kind === 'check') return STR.death.resist;
      if (c.kind === 'assassin') return STR.death.sink;
    }
    if (c && c.ext === 'pit') return STR.death.pit || cause; // DEV-ARENA-b：死於鬥坑（字串在 js/pit_data.js）
    return cause;
  }

  // 每次 commit 前：把排隊中的事轉成畫面（潛伏被發現、見面即捕、到期、前線的波）
  function afterAction() {
    const s = S(); if (!s || s.dead) return; ensure(s);
    if (s.case && s.case.stage !== 'front' && s.t >= s.case.pendEnd) due();
    if (s.dead) return;
    if (s.front) frontTick();
    const P = s.law.pending;
    if (P && !s.combat && !s.case && s.scene !== 'event' && s.scene !== 'loot') {
      s.law.pending = null;
      const title = tx(P.jur === 'jun' ? STR.gate.titleCamp : STR.gate.title, { town: townName(s.loc) });
      if (P.type === 'meet') openEvent('meet', s.loc, title, STR.gate.t4, meetOpts(s.loc).filter((x) => x.k !== 'g_sneak'), { jur: P.jur });
      else if (P.type === 'spotted') { K.log(STR.gate.sneakFail, 'bad'); openCheck(s.loc, P.jur, [], { title, only: ['c_flee', 'c_fight'], then: 'map' }); }
      else { K.log(STR.gate.t3, 'bad'); s.scene = 'map'; s.townTab = null; }
    }
  }

  // ================= 畫面（沿用現有面板樣式；字串都在 D.LAW_STR） =================
  const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function worstJur() {
    const s = st(); let best = null;
    ['wang', 'jun'].forEach((j) => { const w = s.wanted[j]; if (w && (w.tier > 0 || pendingUp(j)) && (!best || w.tier > s.wanted[best].tier || (w.tier === s.wanted[best].tier && w.w > s.wanted[best].w))) best = j; });
    return best;
  }
  function view() {
    const s = st(), kr = s.karma;
    const jurs = ['wang', 'jun'].map((j) => { const w = s.wanted[j]; return w ? { jur: j, tier: w.tier, bounty: Math.round(BOUNTY(w.w)), felony: w.felony, up: pendingUp(j), charges: Array.from(new Set(w.charges.map((c) => c.id))) } : { jur: j, tier: 0, bounty: 0, up: null, charges: [] }; });
    return { k: kr.k, tier: kr.tier, tierName: STR.karma[kr.tier], jurs, worst: worstJur(), H: s.hostility.black || 0, hTier: hTier(s.hostility.black || 0) };
  }
  // 左欄：善惡段與最嚴重的通緝檔（含升檔預兆）
  function stripHtml() {
    const s = st(), v = view(), wj = v.worst, W = wj ? v.jurs.find((x) => x.jur === wj) : null;
    let wt = STR.tier[0], cls = '', full = STR.tier[0];
    if (s.hunt.on) { wt = full = STR.death.hunt; cls = ' hot'; }
    else if (W) {
      wt = W.up ? tx(STR.strip.up, { from: STR.tier[W.tier], to: STR.tier[W.up.tier], h: W.up.h }) : STR.jur[wj] + STR.tier[W.tier];
      full = STR.jur[wj] + ' ' + STR.tier[W.tier] + (W.up ? '・' + tx(STR.pendingUp, { h: W.up.h, tier: STR.tier[W.up.tier] }) : '');
      cls = W.tier >= 2 || W.up ? ' hot' : ' warm';
    }
    const kcls = v.tier === 'bad' || v.tier === 'xiong' ? ' bad' : v.tier === 'good' || v.tier === 'yi' ? ' good' : '';
    // 兩行：善惡段／通緝檔（有升檔預兆時寫「X→Y N時」）；完整內容在「善惡與通緝」總覽
    return '<div class="lawstrip" data-a="overlay" data-v="law" data-testid="lawstrip" title="' + esc(STR.panel.title + '：' + v.tierName + '・' + full) + '"><span class="lk' + kcls + '" data-testid="karma-tier">' + v.tierName + '</span><span class="lw' + cls + '" data-testid="wanted-tier">' + esc(wt) + '</span></div>';
  }
  // 建築標頭的小鈕：有可辦的官府／祭祀事才出現
  function bldBtn(S0, B) {
    const bid = S0.townTab; if (!bid) return '';
    const has = L.SHRINE_BLD.includes(bid) || L.FINE_BLD.includes(bid) || L.SURRENDER_BLD[bid] || Object.keys(L.FIX_BLD).some((k) => L.FIX_BLD[k].includes(bid));
    return has ? '<button class="btn gold lawbtn" data-a="overlay" data-v="law" data-testid="btn-law">' + STR.panel.lawBtn + '</button>' : '';
  }
  function bldActions() {
    const s = st(), bid = s.scene === 'town' ? s.townTab : null; if (!bid) return '';
    const Sv = STR.svc, rows = [];
    const btn = (k, label, note, dis) => '<button class="evopt' + (dis ? ' dis' : '') + '" ' + (dis ? 'disabled ' : '') + 'data-a="svc" data-v="' + k + '" data-testid="law-' + k + '">' + label + '<span>' + note + '</span></button>';
    if (L.SHRINE_BLD.includes(bid)) { const r = sinRemove(true), season = Math.floor(wdayOf() / L.HEAVY_SEASON_DAYS), used = s.karma.sinDone.season === season ? s.karma.sinDone.n : 0; rows.push(btn('law_sin', Sv.sin, r.ok ? tx(Sv.sinNote, { cost: L.SIN_REMOVE.cost, h: L.SIN_REMOVE.hours, n: L.SIN_REMOVE.perSeason - used }) : r.why === 'xiong' ? Sv.sinXiong : r.why === 'season' ? Sv.sinSeason : Sv.sinNone, !r.ok)); }
    if (L.FINE_BLD.includes(bid)) { const w = s.wanted.wang, ok = w && w.w > 0 && w.tier <= 2 && !w.felony; rows.push(btn('law_fine', Sv.fine, ok ? tx(Sv.fineNote, { n: Math.round(L.PAYOFF * BOUNTY(w.w)) }) : w && w.felony ? Sv.fineFelony : Sv.fineNo, !ok)); }
    if (L.SURRENDER_BLD[bid]) { const w = s.wanted[L.SURRENDER_BLD[bid]], ok = w && (w.w >= 1 || w.charges.length); rows.push(btn('law_surr', Sv.surrender, ok ? Sv.surrenderNote : Sv.surrenderNo, !ok)); }
    if ((L.FIX_BLD.dawn || []).includes(bid)) rows.push(btn('law_fix_dawn', Sv.fixDawn, Sv.fixDawnNote, !(s.wanted.wang && s.wanted.wang.w > 0)));
    if ((L.FIX_BLD.star || []).includes(bid)) rows.push(btn('law_fix_star', Sv.fixStar, tx(Sv.fixStarNote, { n: fixPrice('star') }), !(s.wanted.wang && s.wanted.wang.w > 0)));
    if ((L.FIX_BLD.crow || []).includes(bid)) rows.push(btn('law_fix_crow', Sv.fixCrow, Sv.fixCrowNote, !['wang', 'jun'].some((j) => s.wanted[j] && s.wanted[j].spreadW > 0)));
    return rows.length ? '<h3>' + STR.panel.here + '・' + D.BUILDINGS[bid].name + '</h3><div class="lawacts">' + rows.join('') + '</div>' : '';
  }
  function overlayHtml(S0, H) {
    const s = st(), v = view(), kr = s.karma;
    let h = '<h2 data-testid="law-title">' + STR.panel.title + '</h2><div class="jbody lawpanel">';
    h += bldActions();
    h += '<div class="lawrow"><span class="ll">' + STR.panel.karma + '</span><b class="lk" data-testid="law-karma">' + v.tierName + '</b><span class="sub">K ' + r2(v.k) + '</span></div>';
    v.jurs.forEach((j) => {
      const up = j.up ? '<span class="red" data-testid="law-up-' + j.jur + '">' + tx(STR.pendingUp, { h: j.up.h, tier: STR.tier[j.up.tier] }) + '</span>' : '';
      h += '<div class="lawrow" data-testid="law-wanted-' + j.jur + '"><span class="ll">' + STR.jur[j.jur] + '</span><b class="' + (j.tier >= 2 ? 'red' : '') + '">' + STR.tier[j.tier] + '</b>' + (j.tier >= 2 ? '<span class="sub">' + STR.panel.bounty + ' ' + j.bounty + ' 兩</span>' : '') + up + '</div>';
      if (j.tier >= 2) h += '<p class="poster" data-testid="law-poster-' + j.jur + '">' + esc(tx(j.tier >= 4 ? STR.posterDeath : STR.poster, { name: G.fullName(), charges: j.charges.map((c) => STR.charge[c]).join('、'), bounty: j.bounty })) + '</p>';
      if (j.tier > 0) h += '<p class="sub">' + STR.omen[j.tier] + '</p>';
    });
    if (v.H > 0) h += '<div class="lawrow"><span class="ll">' + STR.panel.hostility + '</span><b class="red">' + STR.htier[v.hTier] + '</b></div>';
    h += '<h3>' + STR.panel.log + '</h3>';
    if (!kr.log.length) h += '<p class="sub">—</p>';
    kr.log.slice().reverse().slice(0, 8).forEach((x) => { h += '<p class="lawlog"><span class="sub">' + G.fmtTime(x.t) + '</span>　' + (STR.deed[x.id] || x.id) + '　<b class="' + (x.dk < 0 ? 'red' : 'jade') + '">' + fmtN(x.dk) + '</b>' + (x.dk < 0 ? (x.seen ? STR.seenTag : STR.unseen) : '') + '</p>'; });
    const wd = wdayOf(), g30 = kr.good30.filter((x) => wd - x.wday < L.GOOD30_DAYS);
    h += '<h3>' + STR.panel.book + '</h3><p class="sub">重善 ' + g30.filter((x) => x.cls === 'heavy').length + '・中善 ' + g30.filter((x) => x.cls === 'mid').length + '・輕善 ' + g30.filter((x) => x.cls === 'light').length + '</p>';
    return h + '</div>';
  }
  // 中欄：判決書＋待決／坐牢／前線
  function sceneHtml(S0, H) {
    const s = st(), C = s.case, Fr = s.front, J = STR.jail;
    let h = '<div class="backdrop' + (H.scn ? H.scn('road') : '') + '"><div class="cshade"></div></div><div class="panel lawscene" data-testid="law-scene">';
    if (C) {
      const left = Math.max(0, Math.ceil((C.pendEnd - s.t) / 60));
      h += '<div class="sub">' + J.title + '・' + STR.jur[C.jur] + '</div><h2 data-testid="verdict-title">' + esc(G.fullName()) + '　' + STR.verdict[C.verdict] + (C.noExit ? '・' + J.noExit : '') + '</h2>';
      h += '<div class="pl">' + J.charges + '：' + (C.charges.map((c) => STR.charge[c] || c).join('、') || '—') + (C.fugitive ? '（' + J.fugitive + '）' : '') + '</div>';
      if (C.J !== undefined) h += '<div class="pl" data-testid="verdict-j">' + J.J + ' ' + C.J + '：' + Object.keys(C.Jparts).filter((k) => C.Jparts[k]).map((k) => k + ' ' + (C.Jparts[k] > 0 ? '+' : '') + C.Jparts[k]).join('、') + '（≥' + L.JUDGE_J_DEATH + ' 死刑）</div>';
      if (!Fr) h += '<div class="pl ' + (C.verdict === 'death' ? 'red' : '') + '" data-testid="verdict-when">' + whatNext(C) + '：' + G.fmtTime(C.pendEnd) + '　<b data-testid="countdown">' + tx(STR.countdown, { what: whatNext(C), h: left }) + '</b></div>';
      if (C.noExit) h += '<div class="pl red">' + J.noExitTip + '</div>';
    }
    if (Fr) {
      const d = K.dayOf(s.t) - Fr.startDay + 1, nx = Fr.next < Fr.waves.length ? K.dayOf(Fr.waves[Fr.next]) - Fr.startDay + 1 : null;
      h += '<div class="pl" data-testid="front-day">' + tx(STR.front.day, { d: Math.min(d, Fr.days), n: Fr.days }) + '　' + (nx ? tx(STR.front.next, { d: nx }) : STR.front.done) + '</div>';
    }
    h += '<div class="lawbtns">';
    const b = (v, label, note, dis, cls) => '<button class="evopt' + (dis ? ' dis' : '') + (cls ? ' ' + cls : '') + '" ' + (dis ? 'disabled ' : '') + 'data-a="law" data-v="' + v + '" data-testid="law-' + v + '">' + label + '<span>' + (note || '') + '</span></button>';
    if (Fr) {
      h += b('waitNext', STR.front.wait, '') + b('desert', STR.front.desert, STR.front.desertNote);
    } else if (C) {
      h += b('wait', J.wait, '') + b('waitNext', J.waitNext, '');
      if (window.SHL_BLACK) h += window.SHL_BLACK.jailBtn(C); // DEV-BLACK：押解途中下蒙汗藥脫身
      if (C.stage === 'pend' && !C.noExit) {
        h += b('escape', J.escape, tx(J.escapeNote, { p: pct(escapeP()) }), TM.phaseOf(s.t) !== 'night' || C.escWday === wdayOf());
        h += b('bribe', J.bribe, tx(J.bribeNote, { n: guardBribeCost(C), p: pct(L.BRIBE_GUARD.p) }), C.bribed);
        h += b('parole', J.parole, paroleOk(C) ? tx(J.paroleNote, { n: paroleCost(C) }) : J.paroleNo, !paroleOk(C));
        (C.visitors || []).filter((r) => rescueOk(r, C)).forEach((r) => { const n = rescueCost(r, C); h += b('rescue:' + r, J.rescue + '・' + (STR.rescue[r] || r), n ? n + ' 兩' : '', false, 'gold'); });
      }
    }
    h += '</div></div>';
    h += '<div class="logbox" style="top:588px;height:114px" data-testid="log">' + H.logLines(s, 6) + '</div>';
    return h;
  }
  function uiAct(v) {
    const s = st(); const [a, arg] = String(v).split(':');
    switch (a) {
      case 'wait': wait('hour'); break;
      case 'waitNext': wait('next'); break;
      case 'escape': escape(); break;
      case 'bribe': bribeGuard(); break;
      case 'parole': parole(); break;
      case 'rescue': rescue(arg); break;
      case 'desert': desert(); break;
      default: return false;
    }
    K.commit(); return true;
  }
  function avoid() { const s = S(); return !!(s && s.karma && s.karma.tier === 'xiong'); }

  const api = {
    act, crime, addW, stepTier, pendingUp, tierOfK, goodCap, heavyGood, tFactor, sinRemove, accessOpen, perkActive, priceMult, crowMult, refuse, pickpocket,
    jurAt, pDetect, sPub, BOUNTY, gateFine, wantedOf, tierRaw, clearW, decayOf, gmax, daily, addH, hTier,
    gate, openCheck, choose, eventDone, travelHook, hunterP, ensureHunters, killed, combatEnd, retreatGuards,
    judge, arrest, surrender, rescues, rescueOk, evilRescueOk, rescue, rescueCost, escape, escapeP, bribeGuard, guardBribeCost, parole, paroleCost, due, wait,
    startFront, releaseFront, desert, noDrop, payoff, merit, fix, fixPrice, blackJob, payH, service, setHunt, epitaph, deathCause, afterAction,
    renluTouched, // DEV-EVIL-a
    stripHtml, bldBtn, overlayHtml, sceneHtml, uiAct, avoid, view, ensure,
  };
  G._attachLaw(api);
  return api;
})();
