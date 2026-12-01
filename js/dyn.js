/* 《山海錄》動態地點（DEV-DYN-a；依據 docs/specs/SPEC-DYN.md v0.1 第 3–9 節）
 * 規則都在這一檔；game.js 只在幾個掛點呼叫這裡（_attachDyn），ui.js／ui_world.js 只插入 js/ui_dyn.js 產生的畫面。
 * 動態事件（路上、曆法、城內、天象、勢力）登記在 js/dyn_events.js，用這裡的 DYN.ev 接口。
 * 資料在 js/dyn_data.js（D.DYN、D.DYN_STR、D.DYN_EVENTS）；空位在產生檔 js/dyn_slots.js。
 *
 * 擲骰：生成、消失、轉手、官府清剿、跡象、探查發現一律用世界擲骰 wrnd（不吃 S.rng，既有測試的亂數序列不變）；
 *   玩家自己的行動（戰鬥、搜營掉落、說服）照遊戲慣例用 S.rng。
 * 存檔欄位 S.dyn（缺欄位讀檔時以預設補，不升 SCHEMA；缺 S.dyn 的舊檔補空、不回補過去）：
 *   seq（點與城內事件共用的編號）、lastCamp（最近一次生流寇營的日）、firstBorn（第一次生動態地點的日）、sites[{ id, kind, slot, block, town, near, born, until, known 0/1/2, state active|held|cleared, owner, men, big, source, … }]、
 *   ghosts[已標記但消失的點（地圖改灰「可能已散」）]、slotCd{格: 到第幾日（含）前不可用}、blockCd{區塊: {camp: 日}}、
 *   pulse{ huiyao:{P,O}, duyin:{P,O}, B }、queue[事件驅動的生成]、ev[進行中的動態事件]、evCd{}、lastFac、mods[暫時倍率]、
 *   sign{點: 判過跡象的日}、seek{日: 次}、goal（地圖上選的動態點）、at（人正在哪個動態點）、fest{季序: 祭期狀態}、x{事件自己的欄位}
 * 對外事件（G.onEvent → gameEvent）：dyn.spawn、dyn.found、dyn.gone、dyn.cleared、dyn.ev.start、dyn.ev.end。
 */
'use strict';

window.SHL_DYN = (function () {
  const G = window.SHL, D = window.SHL_DATA, TM = window.SHL_TIME;
  if (!G || !G._k || !D.DYN || !window.SHL_DYN_SLOTS) return null;
  const K = G._k, Y = D.DYN, KD = Y.KINDS, STR = D.DYN_STR, SL = window.SHL_DYN_SLOTS;
  const tx = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v && v[k] !== undefined ? v[k] : m));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const r2 = (x) => Math.round(x * 100) / 100;
  const S = () => K.S;
  const today = () => K.dayOf(S().t);
  const LAW = () => window.SHL_LAW || null;
  const law = (id, ctx) => { const L = LAW(); return L && typeof L.act === 'function' ? L.act(id, ctx || {}) : null; };
  const gameEvent = (id, data) => { if (K.gameEvent) K.gameEvent(id, data); };
  const nodeName = (id) => (D.NODES[id] ? D.NODES[id].name : id);
  const tOfDay = (d) => (d - 1) * 1440;
  const seasonOfDay = (d) => TM.seasonOf(tOfDay(d));
  const SLOT_IDS = Object.keys(SL);

  // SPEC-02 3.2：「歸還遺物／追回失物」＝輕善 0.5。善惡表沒有這一筆，執行時補登（不改 js/law_data.js 檔案）
  (function () { const T = D.LAW && D.LAW.DEEDS; if (T && !T.return_item) T.return_item = { cls: 'good_light', base: 0.5, play: '歸還失物（DEV-DYN）' }; const N = D.LAW_STR && D.LAW_STR.deed; if (N && !N.return_item) N.return_item = '歸還失物'; })();

  // ================= 開關（只給測試；不存檔）：ON＝false 時不生成、偏移全 0，等於沒有本包 =================
  let ON = true;

  // ================= 存檔欄位 =================
  function blankPulse() { return { huiyao: { P: 0, O: 0 }, duyin: { P: 0, O: 0 }, B: 0 }; }
  function fields(st) {
    if (!st) return;
    if (!st.dyn || typeof st.dyn !== 'object') st.dyn = {};
    const d = st.dyn;
    const def = { seq: 0, lastCamp: 0, firstBorn: 0, sites: [], ghosts: [], slotCd: {}, blockCd: {}, pulse: blankPulse(), queue: [], ev: [], evCd: {}, lastFac: -99, mods: [], sign: {}, seek: {}, goal: null, at: null, fest: {}, x: {} };
    Object.keys(def).forEach((k) => { if (d[k] === undefined) d[k] = def[k]; });
    if (st === S()) recompute();
  }
  function X() { const s = S(); if (!s.dyn) fields(s); return s.dyn; }

  // ================= 點的查詢 =================
  function sites() { return X().sites; }
  function find(id) { return sites().find((s) => s.id === id) || null; }
  function live(s) { return !!s && (s.state === 'active' || s.state === 'held'); }
  function capFree(k) { return k === 'altar' || k === 'patch'; } // 季節祭壇、臨時採集點不算上限
  function blockCount(b) { return sites().filter((s) => s.block === b && live(s) && !capFree(s.kind)).length; }
  function regionCount() { return sites().filter((s) => live(s) && !capFree(s.kind)).length; }
  function kindCount(k) { return sites().filter((s) => s.kind === k && s.state === 'active').length; }
  function hasInBlock(k, b) { return sites().some((s) => s.kind === k && s.block === b && s.state === 'active'); }
  function occupied(slot) { return sites().some((s) => s.slot === slot); }
  function kindName(s) { if (s.kind === 'den' && s.source) return STR.kind.source; if (s.kind === 'relic' && s.block === 'sj') return STR.kind.relicSj; return STR.kind[s.kind] || s.kind; }
  function siteName(s) {
    let k = kindName(s);
    if (s.kind === 'camp' && s.state === 'held') k = STR.owner[s.owner] || k;
    if (s.kind === 'den' && s.state === 'held') k = STR.owner.hes + k;
    return tx(STR.near, { near: nodeName(s.near), kind: k });
  }
  function townOfSite(s) { return K.townOf(s.town); }
  function atSite(s) { const st = S(); return !!s && X().at === s.id && (st.dunAt === 'dn_' + s.id || st.scene === 'dynsite' || (st.combat && st.combat.ctx && st.combat.ctx.site === s.id) || (st.scene === 'loot' && st.loot && st.loot.ctx && st.loot.ctx.site === s.id) || (st.scene === 'event' && st.event && st.event.site === s.id)); }

  // ================= 暫時倍率（事件結局用：市集機率 ×0.5 十日、窯工落草 ×1.5…）=================
  function addMod(o) { X().mods.push(o); }
  function modMul(k, f) { const d = today(); let v = 1; X().mods.forEach((m) => { if (m.k === k && m.until >= d && (!f || f(m))) v *= m.v; }); return v; }
  function hasMod(k, f) { const d = today(); return X().mods.some((m) => m.k === k && m.until >= d && (!f || f(m))); }

  // ================= 祭期（7.3；Q2 甲：各季第 15 日，祭壇 D−2 至 D+1） =================
  function festOf(d) {
    const t = tOfDay(d), ds = TM.dayOfSeason(t), d15 = d - ds + Y.FEST_DAY, gidx = Math.floor((d - 1) / D.TIME.SEASON_DAYS);
    const A = KD.altar;
    return { season: TM.seasonOf(t), d15, gidx, on: d >= d15 - A.before && d <= d15 + A.after, hold: d >= d15 - A.before - Y.ALTAR_HOLD_DAYS && d <= d15 + A.after, near: Math.abs(d - d15) <= Y.FEST_NEAR };
  }
  const FEST_IDS = ['fest_12_spring', 'fest_12_summer', 'fest_12_autumn', 'fest_12_winter'];
  function festName(season) { const E = D.CAL_EVENTS.find((e) => e.id === FEST_IDS[season]); return E ? E.name : '十二神祭'; }
  function festState(d) { const f = festOf(d); return Object.assign(f, X().fest[f.gidx] || {}); }
  // 窯神祭（C1）：冬第 5 日；ΔP* +1 三日（祭日前後各一日）；「祭前後」＝前後 2 日
  function kilnRite(d) {
    const t = tOfDay(d); if (TM.seasonOf(t) !== Y.KILN_RITE.season) return null;
    const off = TM.dayOfSeason(t) - Y.KILN_RITE.day; return { off, near: Math.abs(off) <= Y.FEST_NEAR, buff: Math.abs(off) <= 1 };
  }

  // ================= 選格（5.4） =================
  function altarHoldOn(d) { return festOf(d).hold; }
  function slotOk(id, kind, d) {
    const L = SL[id]; if (!L || !L.types.includes(KD[kind].slot)) return false;
    if (occupied(id)) return false;
    if ((X().slotCd[id] || 0) >= d) return false;
    if (kind !== 'altar' && L.types.includes('A') && altarHoldOn(d)) return false; // 野壇保留：祭期前 5 日起到祭期結束
    return true;
  }
  function freeSlots(b, kind, d, extra) { return SLOT_IDS.filter((id) => SL[id].block === b && slotOk(id, kind, d) && (!extra || extra(SL[id], id))); }

  // ================= 生成（第 5 節） =================
  function Bnow() { return S().world.region ? S().world.region.B : 30; }
  function Obar() { const T = S().world.towns; return T ? (T.huiyao.O + T.duyin.O) / 2 : 57.5; }
  function pCamp(b, d) {
    const C = KD.camp; if (hasInBlock('camp', b)) return 0;
    if (b === wildAltarBlock(d)) return 0; // 該區塊沒有祭期中的野壇
    const P = C.p; let p = (C.w[b] || 0) * clamp(P.base + P.kB * (Bnow() - 30) + P.kO * (Obar() - 57.5), P.lo, P.hi);
    const bc = X().blockCd[b]; if (bc && bc.camp >= d) p *= Y.CLEARED_BLOCK_MULT;
    if (d - X().lastCamp >= Y.CAMP_DRY.after) p *= Y.CAMP_DRY.mult; // FIX-DYN：久沒生營就加倍（AC-DYN-25／30「每 30 日至少一座」）
    return p * modMul('campMult', (m) => !m.block || m.block === b);
  }
  function pDen(b, d) { const C = KD.den; if (b === 'gd' || hasInBlock('den', b)) return 0; return (C.w[b] || 0) * C.p.base * Y.SEASON.den[seasonOfDay(d)]; }
  function wxDay(d) { // 當日天況（正午）與連日天象：市集看「當日」雨不雨
    const t = tOfDay(d) + 720; let w = 'clear', ev = null;
    try { w = TM.weatherAt(t); ev = TM.wxEventAt(t); } catch (e) { /* 天候是裝飾性的，不讓生成壞掉 */ }
    return { w, ev };
  }
  function fairTownP(tid, d) {
    const C = KD.fair, t = K.townOf(tid); if (!t) return 0;
    if (t.P < C.need.P || t.O < C.need.O) return 0;
    if (K.inTide(tid, d) || (S().world.hurt[tid] || 0) >= d) return 0; // 所屬鎮不在獸潮期與受創期
    return clamp(C.p.base + C.p.kP * (t.P - 50), 0, C.p.hi);
  }
  function fairMult(b, d) {
    const W = wxDay(d); let m = 1;
    if (W.w === 'downpour' || (W.ev && W.ev.kind === 'typhoon' && W.ev.phase === 'strike')) return 0; // SPEC-WX 上線後：大雨、颶風來襲日為 0
    if (W.w === 'rain') m *= KD.fair.rainMult;
    const F = festOf(d), R = kilnRite(d);
    if (F.near || (R && R.near && b === 'gd')) m *= 2; // 十二神祭或窯神祭前後 2 日 ×2（窯神祭只官道帶，C1）
    return m * Y.SEASON.fair[seasonOfDay(d)] * modMul('fairMult');
  }
  function pFair(b, d) {
    const C = KD.fair; if (!C.w[b] || hasInBlock('fair', b) || hasInBlock('camp', b) || hasInBlock('den', b)) return { p: 0, slots: [] };
    const slots = freeSlots(b, 'fair', d).filter((id) => fairTownP(SL[id].town, d) > 0);
    if (!slots.length) return { p: 0, slots };
    const mean = slots.reduce((a, id) => a + fairTownP(SL[id].town, d), 0) / slots.length; // 候選格所屬鎮的值取平均（DEV-DYN 取值，見回報）
    return { p: C.w[b] * mean * fairMult(b, d), slots };
  }
  function since(kind, t) { const f = TM._forced(); if ('ev' in f) return f.ev && f.ev.kind === kind && f.ev.phase === 'after' ? f.ev.day || 1 : Infinity; try { return TM.wxSince(kind, t); } catch (e) { return Infinity; } }
  function pRelic(b, d) {
    const C = KD.relic; let m = Y.SEASON.relic[seasonOfDay(d)];
    if (C.redfog.blocks.includes(b) && since('redmist', tOfDay(d) + 720) <= C.redfog.days) m *= C.redfog.mult;
    const F = festOf(d); if (F.season === 2 && C.autumnFest.blocks.includes(b) && Math.abs(d - F.d15) <= C.autumnFest.days) m *= C.autumnFest.mult;
    return (C.w[b] || 0) * C.p.base * m;
  }
  // 一個區塊當日各類的 p_b（給模擬與測試讀）
  function blockP(b, d) {
    const fr = pFair(b, d);
    return { camp: pCamp(b, d), den: pDen(b, d), fair: fr.p, relic: pRelic(b, d), fairSlots: fr.slots };
  }
  function lifeOf(kind, id, d) { const C = KD[kind]; const L = kind === 'den' && seasonOfDay(d) === 2 ? C.lifeAutumn : C.life; return K.wri('dyn-life-' + id, d, 0, L[0], L[1]); }
  function makeSite(kind, slot, d, o) {
    o = o || {};
    const L = SL[slot], x = X(), id = 'd' + (++x.seq);
    const s = { id, kind, slot, block: L.block, town: L.town, near: L.near, born: d, until: d, known: 0, state: 'active', owner: null };
    s.until = o.until !== undefined ? o.until : d + lifeOf(kind, id, d) - 1;
    if (kind === 'camp') {
      const C = KD.camp, B = Bnow();
      s.big = o.big !== undefined ? !!o.big : K.wrnd('dyn-big-' + id, d, 0) < clamp((B - 30) * C.big.k, C.big.lo, C.big.hi);
      s.men = o.men || (s.big ? C.men.big : C.men.small);
      s.owner = o.owner || (B >= C.qiongqiB ? 'qiongqi' : C.owners[s.block]);
    } else if (kind === 'den') { s.owner = 'beast'; if (o.source) s.source = true; }
    else if (kind === 'fair') { s.owner = 'star'; s.stock = fairStock(id, d); }
    else if (kind === 'relic') s.owner = 'none';
    else if (kind === 'ruin') { s.owner = 'none'; s.why = o.why || null; }
    else if (kind === 'altar') { s.owner = 'none'; s.gidx = o.gidx; }
    if (o.known) s.known = o.known;
    x.sites.push(s);
    if (kind === 'camp') x.lastCamp = d;
    if (!x.firstBorn) x.firstBorn = d; // 第一次生成動態地點的日子（開局保底用；seq 也給城內事件編號，不能拿來判）
    gameEvent('dyn.spawn', { id, kind, slot });
    onSpawn(s, d);
    return s;
  }
  function fairStock(id, d) {
    const C = KD.fair, pool = C.goods.slice(), out = {};
    for (let i = 0; i < C.shop.n && pool.length; i++) { const k = pool.splice(Math.floor(K.wrnd('dyn-fair-' + id, d, i) * pool.length), 1)[0]; out[k] = 3; }
    return out;
  }
  function inTownNow() { const s = S(), N = D.NODES[s.loc]; return !!N && N.kind === 'town' && s.scene !== 'dynsite'; }
  function onSpawn(s, d) {
    // 告示（6.2）：市集、祭壇生成時，玩家在任何鎮上就寫一行日誌、known → 1
    if ((s.kind === 'fair' || s.kind === 'altar') && inTownNow()) {
      if (s.kind === 'fair') K.log(tx(STR.notice.fair, { near: nodeName(s.near), n: s.until - s.born + 1 }));
      else K.log(tx(STR.notice.altar, { name: festName(seasonOfDay(d)), near: nodeName(s.near) }));
      markKnown(s, 1, 'notice');
    }
    if (s.kind === 'ruin') postRuin(s);
    if (s.kind === 'fair') addPulse(s.town, KD.fair.pulseOpen); // 開市當日 pulse P +1
  }
  // 是否還能再放一個（區塊、灰窯原、類型、同區塊同類）
  function capOk(kind, b) {
    if (capFree(kind)) return true;
    if (blockCount(b) >= Y.BLOCKS[b].cap) return false;
    if (regionCount() >= Y.REGION_CAP) return false;
    if (KD[kind].cap && kindCount(kind) >= KD[kind].cap) return false;
    if (hasInBlock(kind, b)) return false;
    return true;
  }
  function rollBlock(b, d) {
    const P = blockP(b, d), order = Y.ROLL;
    let sum = order.reduce((a, k) => a + P[k], 0); if (sum <= 0) return null;
    const scale = sum > Y.DAILY_P_CAP ? Y.DAILY_P_CAP / sum : 1; sum = Math.min(sum, Y.DAILY_P_CAP);
    const u = K.wrnd('dyn-spawn-' + b, d, 0); if (u >= sum) return null;
    let acc = 0, kind = order[order.length - 1];
    for (const k of order) { acc += P[k] * scale; if (u < acc) { kind = k; break; } }
    if (!capOk(kind, b)) return null; // 上限已滿：直接放棄，不排隊、不替換舊點
    const cands = kind === 'fair' ? P.fairSlots : freeSlots(b, kind, d);
    if (!cands.length) return null;
    const slot = cands[Math.floor(K.wrnd('dyn-slot-' + b, d, 1) * cands.length)];
    return makeSite(kind, slot, d);
  }
  // 事件驅動的生成（獸潮源頭、廢墟…）：先排隊，dynTick ④ 照上限放
  function queue(o) { X().queue.push(o); }
  function pickBlockW(w, tag, d, i) { const ks = Object.keys(w).filter((k) => w[k] > 0); const tot = ks.reduce((a, k) => a + w[k], 0); let u = K.wrnd(tag, d, i) * tot; for (const k of ks) { u -= w[k]; if (u < 0) return k; } return ks[ks.length - 1]; }
  function runQueue(d) {
    const q = X().queue; X().queue = [];
    q.forEach((o, i) => {
      const blocks = o.blocks || [o.block];
      for (const b of blocks) {
        if (!capOk(o.kind, b)) continue;
        let cands = freeSlots(b, o.kind, d);
        if (o.town) { const pref = cands.filter((id) => SL[id].town === o.town); if (pref.length) cands = pref; }
        if (!cands.length) continue;
        const slot = cands[Math.floor(K.wrnd('dyn-qslot-' + o.kind, d, i) * cands.length)];
        makeSite(o.kind, slot, d, o);
        return;
      }
    });
  }
  // FIX-DYN：開局第一週保證至少生成一個動態地點——到第 FIRST_SITE.by 日還一個都沒生過，就照當日各區塊各類的 p 加權抽一個
  function firstSite(d) {
    const x = X(), F = Y.FIRST_SITE; if (x.firstBorn || d < F.by || d > F.week) return;
    const c = []; Y.BLOCK_ORDER.forEach((b) => { const P = blockP(b, d); Y.ROLL.forEach((k) => { if (P[k] > 0 && capOk(k, b)) c.push({ b, k, w: P[k], P }); }); });
    if (!c.length) return; // 當日一類都不合格：隔天再試（到第一週結束）
    let u = K.wrnd('dyn-first', d, 0) * c.reduce((a, o) => a + o.w, 0), o = c[c.length - 1];
    for (const y of c) { u -= y.w; if (u < 0) { o = y; break; } }
    const cands = o.k === 'fair' ? o.P.fairSlots : freeSlots(o.b, o.k, d);
    if (cands.length) makeSite(o.k, cands[Math.floor(K.wrnd('dyn-first', d, 1) * cands.length)], d);
  }

  // ================= 消失、轉手、清剿（第 7 節） =================
  function remove(s, why, o) {
    o = o || {};
    const x = X(), d = today();
    x.sites = x.sites.filter((y) => y.id !== s.id);
    if (!capFree(s.kind)) x.slotCd[s.slot] = Math.max(x.slotCd[s.slot] || 0, d + (o.cleared && s.kind === 'camp' ? Y.SLOT_CD_CLEARED : Y.SLOT_CD));
    if (s.known >= 2 && why !== 'cleared' && why !== 'player') x.ghosts.push({ id: s.id, kind: s.kind, slot: s.slot, near: s.near, day: d, name: siteName(s) });
    if (s.kind === 'camp') tearRaid(s, why);
    if (s.kind === 'ruin') tearRuin(s, why);
    if (x.goal === s.id) x.goal = null;
    gameEvent('dyn.gone', { id: s.id, why });
  }
  function campCleared(s, by) {
    const d = today(), x = X();
    if (by === 'gov' || by === 'player') { x.blockCd[s.block] = Object.assign({}, x.blockCd[s.block], { camp: d + Y.CLEARED_BLOCK_DAYS }); }
    gameEvent('dyn.cleared', { id: s.id, by });
  }
  function expire(s, d) {
    if (s.kind === 'camp' && s.state === 'active') {
      const C = KD.camp, u = K.wrnd('dyn-expire-' + s.id, d, 0);
      let to = u < C.expire.gone ? null : u < C.expire.gone + C.expire.warlord ? 'warlord' : 'black';
      if (to === 'warlord' && !C.warlordBlocks.includes(s.block)) to = null;
      if (to === 'black' && !C.blackBlocks.includes(s.block)) to = null;
      if (to) {
        s.state = 'held'; s.owner = to; s.men = 0; s.until = d + K.wri('dyn-held-' + s.id, d, 0, C.held[0], C.held[1]) - 1;
        tearRaid(s, 'held'); gameEvent('dyn.gone', { id: s.id, why: 'held' });
        return;
      }
    }
    remove(s, s.kind === 'altar' ? 'season' : 'expire');
  }
  function winterFirst(d) { const t = tOfDay(d); return TM.seasonOf(t) === 3 && TM.dayOfSeason(t) === 1; }
  function stepExpire(d) {
    sites().slice().forEach((s) => {
      if (atSite(s)) return; // 人正在點上時點不會消失，等玩家離開後的下一個日結才處理
      if (s.state === 'cleared') { remove(s, 'player'); return; }
      if (s.kind === 'den' && s.state === 'active' && !s.source && winterFirst(d)) { const left = s.until - d + 1; s.until = d - 1 + Math.max(1, Math.floor(left / 2)); } // 入冬首日剩餘天數減半
      if (s.until < d) expire(s, d);
    });
  }
  function stepGov(d) {
    sites().slice().forEach((s) => {
      if (atSite(s) || s.state !== 'active') return;
      if (s.kind === 'camp') {
        const t = townOfSite(s), C = KD.camp.gov;
        if (K.wrnd('dyn-gov-' + s.id, d, 0) < C.base + C.kG * (t ? t.Geff : 0)) { campCleared(s, 'gov'); remove(s, 'gov', { cleared: true }); }
      } else if (s.kind === 'den' && !s.source) {
        if (K.wrnd('dyn-gov-' + s.id, d, 0) < KD.den.gov.base) remove(s, 'gov');
      } else if (s.kind === 'fair' && hasInBlock('camp', s.block)) {
        // 10.8 串連一：同區塊有市集與流寇營，每日 0.15 市集被洗劫
        if (K.wrnd('dyn-rob-' + s.id, d, 0) < KD.fair.raidP) { fairRobbed(s, d, false); }
      } else if (s.kind === 'relic' && KD.relic.cult.blocks.includes(s.block)) {
        if (K.wrnd('dyn-cult-' + s.id, d, 0) < KD.relic.cult.p) { s.state = 'held'; s.owner = 'cult'; s.until = d + KD.relic.cult.held - 1; gameEvent('dyn.gone', { id: s.id, why: 'held' }); }
      }
    });
  }
  function fairRobbed(s, d, byPlayer) {
    addPulse(s.town, KD.fair.pulseRobbed);
    if (K.wrnd('dyn-ruin-rob-' + s.id, d, 0) < KD.ruin.from.robbed) queue({ kind: 'ruin', block: s.block, why: 'robbed', town: s.town });
    if (byPlayer) { s.state = 'cleared'; s.looted = true; gameEvent('dyn.cleared', { id: s.id, by: 'player' }); } // 人還在攤前：離開後才收掉
    else remove(s, 'robbed');
  }
  // 祭壇日程（7.3）：D−2 起設野壇，D+1 後拆壇（一般到期處理）
  function stepAltar(d) {
    const F = festOf(d), x = X();
    if (!F.on) return;
    if (!x.fest[F.gidx]) {
      const A = KD.altar, list = A.wildSlots, i0 = Math.floor(K.wrnd('dyn-altar', F.gidx, 0) * list.length);
      let slot = null; for (let k = 0; k < list.length; k++) { const id = list[(i0 + k) % list.length]; if (!occupied(id)) { slot = id; break; } }
      x.fest[F.gidx] = { wild: slot, cancel: false, start: d };
      if (slot) makeSite('altar', slot, d, { until: F.d15 + A.after, gidx: F.gidx });
      else if (inTownNow()) K.log(tx(STR.notice.altar, { name: festName(F.season), near: nodeName('huiyao') }));
    }
  }
  function wildAltarBlock(d) { const s = sites().find((y) => y.kind === 'altar' && live(y)); return s && festOf(d).on ? s.block : null; }

  // ================= 剿匪單、收拾廢墟單（第 9 節、11 節） =================
  function raidOf(s) { return S().quests.find((q) => q.kind === 'raid' && q.siteId === s.id) || null; }
  function stepRaid(d) {
    const C = KD.camp.raid;
    sites().forEach((s) => {
      if (s.kind !== 'camp' || s.state !== 'active' || d - s.born < C.postAfter || raidOf(s)) return;
      const n = s.men >= 4 ? 4 : 2;
      S().quests.push({ id: 'raid-' + s.id, town: s.town, kind: 'raid', siteId: s.id, near: s.near, g: '匪', ic: 'bandit', extra: true, fixed: false,
        title: tx(STR.raidTitle, { near: nodeName(s.near), n: s.men }), where: tx(STR.raidWhere, { near: nodeName(s.near) }),
        need: s.men, reward: C.reward[n], rep: C.rep, due: null, prog: 0, status: 'open' });
      markKnown(s, 1, 'board');
      if (inTownNow() && S().loc === s.town) K.log(tx(STR.raidPost, { town: nodeName(s.town), near: nodeName(s.near) }));
    });
  }
  function tearRaid(s, why) {
    const q = raidOf(s); if (!q || q.status === 'done' || q.status === 'claimed') return;
    S().quests = S().quests.filter((x) => x !== q);
    if (q.status === 'active') K.log(tx(STR.raidTorn, { near: nodeName(s.near) })); // 營消失就撕榜，不罰（AC-DYN-10）
  }
  function postRuin(s) {
    const Q = KD.ruin.quest;
    S().quests.push({ id: 'ruin-' + s.id, town: s.town, kind: 'ruin', siteId: s.id, near: s.near, g: '墟', ic: 'n_dyn_ruin', extra: true, fixed: false,
      title: tx(STR.ruinTitle, { near: nodeName(s.near) }), where: tx(STR.ruinWhere, { near: nodeName(s.near) }), need: 1, reward: Q.reward, rep: Q.rep, due: null, prog: 0, status: 'open' });
    markKnown(s, 1, 'board');
  }
  function tearRuin(s) { const q = S().quests.find((x) => x.kind === 'ruin' && x.siteId === s.id); if (q && q.status !== 'done' && q.status !== 'claimed') S().quests = S().quests.filter((x) => x !== q); }
  function questDone(kind, s) { const q = S().quests.find((x) => x.kind === kind && x.siteId === s.id); if (q && q.status !== 'claimed') { q.status = 'done'; q.prog = q.need; K.log('委託「' + q.title + '」已達成，回' + nodeName(q.town) + '交付。', 'good'); } }

  // ================= 一次性變動（8.2） =================
  function addPulse(tid, o) {
    const p = X().pulse; if (!p[tid]) p[tid] = { P: 0, O: 0 };
    if (o.P) p[tid].P = r2(p[tid].P + o.P); if (o.O) p[tid].O = r2(p[tid].O + o.O);
  }
  function addPulseB(v) { X().pulse.B = r2((X().pulse.B || 0) + v); }
  function takePulse(tid) {
    const s = S(); if (!s || !s.dyn) return tid === 'B' ? 0 : { P: 0, O: 0 };
    const p = s.dyn.pulse, C = Y.PULSE_CAP;
    if (tid === 'B') { const v = clamp(p.B || 0, -C.B, C.B); p.B = 0; return v; }
    const t = p[tid] || { P: 0, O: 0 }, out = { P: clamp(t.P || 0, -C.town, C.town), O: clamp(t.O || 0, -C.town, C.town) };
    p[tid] = { P: 0, O: 0 };
    return out;
  }

  // ================= 偏移（8.1；每次日結重算的快取，不存檔） =================
  function blankOff() { return { P: { huiyao: 0, duyin: 0 }, O: { huiyao: 0, duyin: 0 }, tax: { huiyao: 1, duyin: 1 }, B: 0, tideGap: 1, risk: {}, raw: null }; }
  let OFF = blankOff();
  const offHooks = []; // 事件的持續偏移：fn(d, add) → add({ town, P, O, tax })
  function recompute() {
    const o = blankOff(), s = S();
    if (!ON || !s || !s.dyn) { OFF = o; return o; }
    const d = today(), raw = { P: { huiyao: 0, duyin: 0 }, O: { huiyao: 0, duyin: 0 }, B: 0 };
    const add = (tid, k, v) => { if (raw[k][tid] !== undefined) raw[k][tid] += v; };
    const risk = (b, m, phases) => { o.risk[b] = o.risk[b] || []; o.risk[b].push({ m, phases: phases || null }); };
    sites().forEach((x) => {
      if (x.state === 'active') {
        if (x.kind === 'camp') { const C = KD.camp; raw.B += x.big ? C.off.B.big : C.off.B.small; add(x.town, 'P', C.off.P); add(x.town, 'O', C.off.O); risk(x.block, C.risk); }
        else if (x.kind === 'den') { add(x.town, 'O', KD.den.off.O); o.tideGap *= KD.den.tideGap; risk(x.block, KD.den.risk, KD.den.riskPhases); }
        else if (x.kind === 'fair') { add(x.town, 'P', KD.fair.off.P); o.tax[x.town] *= KD.fair.taxMult; }
        else if (x.kind === 'ruin') { add(x.town, 'P', KD.ruin.off.P); add(x.town, 'O', KD.ruin.off.O); }
      } else if (x.state === 'held') {
        if (x.kind === 'camp' && x.owner === 'warlord') add(x.town, 'O', KD.camp.warlordO);
        if (x.kind === 'den' && x.owner === 'hes') { add(x.town, 'O', KD.den.off.O); o.tideGap *= KD.den.tideGap; risk(x.block, KD.den.riskHeld, KD.den.riskPhases); }
      }
    });
    // 祭期（4 日）：灰窯鎮必得；野壇所屬鎮若是渡陰關也得（同一鎮不重複）；擾祭得手則取消
    const F = festState(d);
    if (F.on && !F.cancel) {
      const towns = ['huiyao']; const w = F.wild && SL[F.wild]; if (w && !towns.includes(w.town)) towns.push(w.town);
      towns.forEach((tid) => { add(tid, 'P', KD.altar.off.P); add(tid, 'O', KD.altar.off.O); });
    }
    offHooks.forEach((fn) => fn(d, (q) => { if (q.P) add(q.town, 'P', q.P); if (q.O) add(q.town, 'O', q.O); if (q.tax) o.tax[q.town] *= q.tax; if (q.B) raw.B += q.B; }));
    const C = Y.OFF_CAP;
    ['huiyao', 'duyin'].forEach((tid) => { o.P[tid] = r2(clamp(raw.P[tid], C.P[0], C.P[1])); o.O[tid] = r2(clamp(raw.O[tid], C.O[0], C.O[1])); });
    o.B = r2(clamp(raw.B, C.B[0], C.B[1]));
    o.tideGap = Math.max(Y.TIDE_GAP_FLOOR, o.tideGap);
    o.raw = raw;
    OFF = o; return o;
  }
  function off(tid) { if (!tid) return { B: OFF.B, tideGap: OFF.tideGap }; return { P: OFF.P[tid] || 0, O: OFF.O[tid] || 0, tax: OFF.tax[tid] || 1, B: OFF.B, tideGap: OFF.tideGap }; }
  // 局部路險（8.1）：路線有一條邊的端點在該區塊，就乘該區塊最大的局部倍率；整條取最大值，封頂 ×1.3
  function blockRisk(b, t) { const L = OFF.risk[b]; if (!L) return 1; const ph = TM.phaseOf(t); return L.reduce((a, r) => (!r.phases || r.phases.includes(ph) ? Math.max(a, r.m) : a), 1); }
  function localRisk(edges, t) {
    if (!ON || !edges || !edges.length) return 1;
    const bs = new Set(); edges.forEach((e) => { [e.a, e.b].forEach((n) => { if (Y.NODE_BLOCK[n]) bs.add(Y.NODE_BLOCK[n]); }); });
    let m = 1; bs.forEach((b) => { m = Math.max(m, blockRisk(b, t)); });
    return Math.min(Y.LOCAL_RISK_CAP, m);
  }
  TM.mod('riskMul', (c) => ((c.kind === 'walk' || c.kind === 'brief') && c.edges ? localRisk(c.edges, c.t) : 1));

  // ================= 日結（5.1） =================
  const tickHooks = { pre: [], post: [] }; // 事件包的日結步驟（⑥ 城內與勢力事件、到期結局…）
  function tick(d) {
    const x = X();
    // 跡象、探查次數只記今天
    x.sign = {}; x.seek = {};
    x.mods = x.mods.filter((m) => m.until >= d);
    if (!ON) { recompute(); return; }
    // 已標記但消失的點：玩家在鎮上過一次日結後拿掉（Q10 甲）
    if (inTownNow()) x.ghosts = x.ghosts.filter((g) => g.day >= d);
    tickHooks.pre.forEach((f) => f(d));
    stepExpire(d);      // ① 到期與季節更替
    stepGov(d);         // ② 官府清剿／轉手
    stepAltar(d);       //    季節祭壇日程（不擲骰）
    runQueue(d);        // ④ 事件驅動的生成
    Y.BLOCK_ORDER.forEach((b) => rollBlock(b, d)); // ⑤ 每區塊擲一次
    firstSite(d);       //    開局第一週保底（FIX-DYN）
    stepRaid(d);        //    剿匪單（營滿 2 日）
    tickHooks.post.forEach((f) => f(d)); // ⑥ 城內與勢力事件（js/dyn_events.js）
    recompute();        // ⑦ 重算偏移快取
  }
  // 獸潮（worldTick 掛點）：開始日判源頭、受創日判廢墟
  const tideHooks = [];
  function onTide(kind, d, town) {
    if (!ON) return;
    if (kind === 'start') {
      const C = KD.den.source;
      if (!hasInBlock('den', 'sj') && !hasInBlock('den', 'yj') && K.wrnd('dyn-source', d, 0) < C.p) {
        const td = S().world.tide; queue({ kind: 'den', blocks: ['sj', 'yj'], source: true, until: (td ? td.end : d + 1) + C.extra, why: 'tide' });
      }
    } else if (kind === 'hurt') {
      if (K.wrnd('dyn-ruin', d, 0) < KD.ruin.from.tideHurt) queue({ kind: 'ruin', block: 'gd', town, why: 'tide' });
    }
    tideHooks.forEach((f) => f(kind, d, town));
  }

  // ================= 發現（第 6 節） =================
  function markKnown(s, k, via) {
    if (!s || s.known >= k) return;
    s.known = k;
    if (k >= 2) gameEvent('dyn.found', { id: s.id, via });
  }
  function signP(s) {
    const C = Y.SIGN, ph = TM.phaseOf(S().t);
    let p = clamp(C.base + C.zong * K.profLv('zong') + C.ling * (K.attrVal('ling') - 10), C.lo, C.hi);
    if (s.kind === 'camp' && ph === 'night') p *= C.night;
    if (s.kind === 'fair' && ph === 'day') p *= C.day;
    return Math.min(1, p);
  }
  function passed(stops) {
    if (!ON || !S().dyn) return;
    const x = X(), d = today();
    (stops || []).forEach((n) => sites().forEach((s) => {
      if (s.near !== n || !live(s) || x.sign[s.id] === d) return;
      // FIX-DYN：已有傳聞或跡象（known 1）的點，改天再走到近點就標上（「靠近即標」）；同一天剛得的跡象不算
      if (s.known === 1) { if (s.kind !== 'patch') { markKnown(s, 2, 'near'); K.log(tx(STR.nearLog, { near: nodeName(n), name: siteName(s) }), 'good'); } return; }
      if (s.known > 0) return;
      x.sign[s.id] = d; // 每點每日判一次
      if (K.wrnd('dyn-sign-' + s.id, d, 0) < signP(s)) { markKnown(s, 1, 'sign'); K.log(tx(STR.signLog, { near: nodeName(n), text: tx(STR.sign[s.kind] || '', { near: nodeName(n) }) }), 'good'); }
    }));
  }
  function arrived(id) { const x = S().dyn; if (!x) return; x.ghosts = x.ghosts.filter((g) => g.near !== id); }
  function seekP() { const C = Y.SEEK; return clamp(C.base + C.zong * K.profLv('zong') + C.ling * (K.attrVal('ling') - 10), C.lo, C.hi); }
  // 探查（AC-DYN-14）：近點有未發現的動態點時先判；已有 known = 1 的必中；同一次最多發現一個
  function seek(loc) {
    if (!ON || !S().dyn) return false;
    const x = X(), d = today(), cand = sites().filter((s) => s.near === loc && live(s) && s.known < 2 && s.kind !== 'patch');
    if (!cand.length) return false;
    cand.sort((a, b) => b.known - a.known || a.born - b.born);
    let hit = cand.find((s) => s.known === 1) || null;
    if (!hit) { const n = (x.seek[d] = (x.seek[d] || 0) + 1); if (K.wrnd('dyn-seek-' + loc, d, n) < seekP()) hit = cand[0]; }
    if (!hit) return false;
    markKnown(hit, 2, 'explore');
    const st = S(), txt = tx(STR.found, { near: nodeName(loc), name: siteName(hit) });
    K.log('探查' + nodeName(loc) + '：' + txt, 'good');
    st.event = { id: 'dyn', h: 'info', dest: loc, result: txt, dyn: { title: '探查・' + kindName(hit), text: txt, opts: [] } };
    st.scene = 'event'; st.townTab = null; st.say = null; st.street = null; st.trade = null;
    return true;
  }
  // 傳聞（6.2）：最舊的 known = 0 點（祭壇不算；已有傳聞指著它的不重複）
  function rumorSite() {
    if (!ON || !S().dyn) return null;
    const used = S().rumors.filter((r) => r.kind === 'site').map((r) => r.site);
    const c = sites().filter((s) => s.known === 0 && live(s) && s.kind !== 'altar' && s.kind !== 'patch' && !used.includes(s.id)).sort((a, b) => a.born - b.born);
    return c[0] || null;
  }
  function siteRumor(s, addRumor) {
    const truth = s.kind === 'camp' ? (K.rnd() < 0.8 ? 'true' : 'bait') : 'true'; // 流寇營 80% 屬實、20% 是餌
    const r = addRumor('site', s.near, truth);
    r.site = s.id; r.text = tx(STR.rumor[s.kind] || STR.rumor.camp, { n: nodeName(s.near) });
    markKnown(s, 1, 'rumor');
    return r;
  }
  function investigated(r) { const s = find(r.site); if (!s) return ''; markKnown(s, 2, 'rumor'); return tx(STR.found, { near: nodeName(s.near), name: siteName(s) }); }
  function siteAlive(id) { return live(find(id)); }

  // ================= 前往與離開（6.3） =================
  function approachRisk(s, t, h) {
    return Math.min(D.WORLD.RISK_CAP, Y.WILD_SEG * K.walkMult(t, h * 60) * K.riskR(true) * Math.min(Y.LOCAL_RISK_CAP, blockRisk(s.block, t)));
  }
  function goInfo(id) {
    const s = find(id); if (!s) return null;
    const h = SL[s.slot].h;
    return { site: s, h, risk: approachRisk(s, S().t, h), tier: G.riskTier(approachRisk(s, S().t, h)), name: siteName(s) };
  }
  function canGo(s) { const st = S(); return !!s && (live(s) || s.state === 'cleared') && s.known >= 2 && st.loc === s.near && !st.combat && !st.dead && st.scene !== 'event' && st.scene !== 'loot' && st.scene !== 'dynsite'; }
  function go(id) {
    const s = find(id), st = S(); if (!canGo(s)) return;
    const gi = goInfo(id);
    K.passTime(gi.h, { exposure: 'outdoor', fat: 3 * gi.h }); if (st.dead) return K.commit();
    st.fire = false; st.tarpAt = null; st.dest = null; X().goal = null;
    X().at = s.id;
    if (K.rnd() < gi.risk) {
      // 半路遇襲：流寇營那邊是劫匪，其他是當地的野獸；打完（或撤退）再看要不要繼續
      K.log('往' + gi.name + '的路上遇襲！', 'bad');
      K.startCombat([s.kind === 'camp' ? 'bandit' : K.localBeast(s.near)], { type: 'dynsite', dyn: true, site: s.id, node: s.near, then: 'site', label: '往' + kindName(s) + '途中' });
      return K.commit();
    }
    enterSite(s);
    K.commit();
  }
  function enterSite(s) {
    const st = S(); X().at = s.id;
    st.scene = 'dynsite'; st.event = null; st.loot = null; st.combat = null; st.townTab = null; st.say = null; st.street = null; st.trade = null;
    if (!s.visited) { s.visited = true; K.log('到了' + siteName(s) + '。'); }
  }
  function leave() {
    const st = S(), id = X().at, s = find(id); if (st.scene !== 'dynsite') return;
    const h = s ? SL[s.slot].h : 0.5, near = s ? s.near : st.loc;
    K.passTime(h, { exposure: 'outdoor', fat: 3 * h }); if (st.dead) return K.commit();
    X().at = null;
    if (s && s.state === 'cleared') remove(s, 'player');
    K.arrive(near);
    K.commit();
  }

  // ================= 在點上的行動（第 9.2 節等；UI 在 js/ui_dyn.js） =================
  const ctxOf = (s, extra) => Object.assign({ type: 'dynsite', dyn: true, site: s.id, node: s.near, label: kindName(s) }, extra || {});
  function talkP() { return clamp(0.25 + K.profLv('shuo') * 0.007 + (K.attrVal('kou') - 10) * 0.05, 0.05, 0.92); } // 沿用 r_talk 公式
  function fairOpen(t) { const m = TM.minOfDay(t), O = KD.fair.open; return m >= O[0] && m < O[1]; }
  function fairBuyPrice(k) { return Math.max(1, Math.round(K.avgPrice(k) * KD.fair.shop.sellMult)); }   // 攤子賣給玩家：均價 ×0.9
  function fairSellPrice(k) { return Math.max(1, Math.floor(K.avgPrice(k) * KD.fair.shop.buyMult)); }   // 攤子收購：均價 ×1.05
  function fairBuys(it) { return !!it && it.k !== 'eq' && !it.m && KD.fair.buys.includes(D.ITEM_CLASS[it.k]); }
  function acts(s) {
    const st = S(), A = STR.acts, out = [], C = KD[s.kind] || {};
    const b = (k, ok, why) => out.push({ k, label: A[k][0], note: ok ? A[k][1] : why || A[k][1], off: !ok });
    if (s.kind === 'camp') {
      if (s.state === 'active') {
        b('scout', true); b('sneak', true); b('storm', true);
        if (s.owner === 'wuqi') b('talk', true);
      } else if (s.state === 'cleared') b('loot', !s.looted, '已搜過');
    } else if (s.kind === 'den') { if (s.state === 'active' || s.state === 'held') b('clearDen', true); }
    else if (s.kind === 'fair') { b('trade', fairOpen(st.t), STR.fairShut); b('rob', true); }
    else if (s.kind === 'relic') { b('probe', s.state === 'active' && !s.probed, s.state === 'held' ? STR.owner.cult + '佔著' : '已探查過'); }
    else if (s.kind === 'ruin') { b('scav', !s.scav, '已翻過'); b('bury', !s.buried, '已收過'); }
    if ((s.kind === 'relic' || s.kind === 'ruin') && C.enter === 'dun') b('enter', s.state === 'active', s.state === 'held' ? STR.owner.cult + '佔著' : '已清空'); // DEV-FIX-PLAY：SPEC-DUN 8.4
    if (API.siteEvActs) API.siteEvActs(s).forEach((a) => out.push(a)); // 掛在點上的勢力事件（F4 合獸門搶獵場）
    if (s.kind === 'altar') { b('help', K.countItem('incense') >= C.helpIncense && s.help !== today(), s.help === today() ? '今天已幫過' : '要線香 ×' + C.helpIncense); b('offer', K.countItem('incense') >= C.offerIncense && s.offer !== today(), s.offer === today() ? '今天已上過' : '要線香 ×' + C.offerIncense); }
    return out;
  }
  function act(k, arg) {
    const st = S(), s = find(X().at); if (!s || st.scene !== 'dynsite' || st.combat || st.dead) return;
    const pass = (h) => { K.passTime(h, { exposure: 'outdoor', fat: 2 * h }); return !st.dead; };
    const C = KD[s.kind];
    switch (k) {
      case 'scout': if (s.state !== 'active') return; if (!pass(C.scoutH)) break; s.scouted = true; K.log('你摸到營邊看了一陣：' + tx(STR.men, { n: s.men }) + '，' + (STR.owner[s.owner] || '') + '的人。', 'good'); break;
      case 'sneak': if (s.state !== 'active') return; if (!pass(C.sneakH)) break; K.log('你摸到營邊，等到一個落單的。'); K.startCombat(['bandit'], ctxOf(s, { act: 'sneak' })); break;
      case 'storm': { if (s.state !== 'active') return; if (!pass(C.stormH)) break; const n = Math.min(4, s.men); K.log('你直接殺進營裡！', 'bad'); K.startCombat(Array(n).fill('bandit'), ctxOf(s, { act: 'storm' }), { ambush: true }); break; }
      case 'loot': {
        if (s.state !== 'cleared' || s.looted) return; if (!pass(C.lootH)) break; s.looted = true;
        const L = C.loot, sv = K.ri(L.silver[0], L.silver[1]); st.silver += sv; st.stats.maxSilver = Math.max(st.stats.maxSilver, st.silver);
        let t = '搜出窩藏：銀兩 +' + sv; if (K.rnd() < L.goodsP) { const g = window.SHL_BLACK.loot('star', 1, 'rob')[0]; K.addItem(g); t += '、' + K.itemName(g) + ' ×1'; } // DEV-BLACK：帶 star 記號的實際貨物
        K.log(t, 'good'); break;
      }
      case 'talk': {
        if (s.state !== 'active' || s.owner !== 'wuqi') return; if (!pass(C.talkH)) break; K.gainProf('shuo', 8, 20);
        if (K.rnd() < talkP()) { K.log(STR.camptalk, 'good'); s.state = 'cleared'; s.looted = true; tearRaid(s, 'talk'); window.SHL_ROUTE.hookRep('wuqi', 1); }
        else { K.log('話不投機，他們拔刀了。', 'bad'); K.startCombat(Array(Math.min(4, s.men)).fill('bandit'), ctxOf(s, { act: 'storm' })); }
        break;
      }
      case 'clearDen': { if (!pass(C.clearH)) break; const foes = s.source ? C.foes.source : C.foes[s.block] || ['wolf']; K.log('你摸進' + kindName(s) + '。', 'bad'); K.startCombat(foes.slice(), ctxOf(s, { act: 'den' })); break; }
      case 'trade': { // arg：buy:<k>／sell:<背包格>
        if (!fairOpen(st.t)) { K.log(STR.fairShut, 'bad'); break; }
        const [m, v] = String(arg || '').split(':');
        if (m === 'buy') { const n = (s.stock || {})[v] || 0, pr = fairBuyPrice(v); if (n <= 0) return; if (st.silver < pr) { K.log('銀兩不足。', 'bad'); break; } if (!K.canAdd({ k: v, n: 1 })) { K.log('行囊放不下。', 'bad'); break; } st.silver -= pr; s.stock[v] = n - 1; K.addItem({ k: v, n: 1 }); K.log('在攤上買了' + D.ITEMS[v].name + '，' + pr + ' 兩。'); }
        else if (m === 'sell') { const i = +v, it = st.pack[i]; if (!fairBuys(it)) return; const pr = fairSellPrice(it.k); it.n -= 1; if (it.n <= 0) st.pack[i] = null; st.silver += pr; st.stats.maxSilver = Math.max(st.stats.maxSilver, st.silver); K.log('攤子收了' + D.ITEMS[it.k].name + '，' + pr + ' 兩。'); }
        break;
      }
      case 'rob': { K.log('你掀了攤子，護攤的人撲上來！', 'bad'); K.startCombat(C.robFoe.slice(), ctxOf(s, { act: 'rob' })); break; }
      case 'probe': {
        if (s.state !== 'active' || s.probed) return; if (!pass(C.probeH)) break; s.probed = true;
        const dr = C.drops[Math.floor(K.wrnd('dyn-relic-' + s.id, s.born, 0) * C.drops.length)]; K.addItem({ k: dr[0], n: dr[1] });
        (X().x.relics = X().x.relics || []).push(s.id);
        K.log('你在' + kindName(s) + '裡外翻了一遍：底下是更深的黑。撿到' + D.ITEMS[dr[0]].name + ' ×' + dr[1] + '。可以回報鴉首。', 'good');
        break;
      }
      case 'scav': { if (s.scav) return; if (!pass(C.scavH)) break; s.scav = true; const g = C.scav[Math.floor(K.rnd() * C.scav.length)]; K.addItem({ k: g[0], n: g[1] }); K.log('在廢墟裡翻出' + D.ITEMS[g[0]].name + ' ×' + g[1] + '。'); break; }
      case 'bury': { if (s.buried) return; if (!pass(C.buryH)) break; s.buried = true; law('bury_corpse', { seen: true }); K.log('你把幾具屍首收攏埋了。', 'good'); break; }
      case 'enter': { // DEV-FIX-PLAY：進動態地城（SPEC-DUN 8.4）；人還在近點，S.dunAt 記在哪一座
        if (s.state !== 'active' || C.enter !== 'dun') return; const DU = window.SHL_DUN, id = 'dn_' + s.id; if (!DU || !dunDef(id)) return;
        st.dunAt = id; st.scene = 'dungeon'; DU.enter(id); DU.start(); break; }
      case 'clean': { K.log('廢墟裡有東西在啃屍首。', 'bad'); K.startCombat(C.cleanFoe.slice(), ctxOf(s, { act: 'clean' })); break; }
      case 'help': { if (s.help === today() || K.countItem('incense') < C.helpIncense) return; K.removeItem('incense', C.helpIncense); if (!pass(C.helpH)) break; s.help = today(); law('alms', { seen: true }); window.SHL_ROUTE.hookRep('shisi', 2); K.log('你幫祭社把野壇的祭禮辦完了。', 'good'); break; }
      case 'offer': { if (s.offer === today() || K.countItem('incense') < C.offerIncense) return; K.removeItem('incense', C.offerIncense); if (!pass(C.offerH)) break; s.offer = today(); law('alms', { seen: true }); K.log('你在野壇上了一炷香。', 'good'); break; }
      default: if (API.siteEvAct && API.siteEvAct(s, k)) break; return;
    }
    K.commit();
  }
  // ================= 動態地城（DEV-FIX-PLAY；SPEC-DUN 8.4）：js/dun.js 用 id 'dn_<點>' 查資料，這裡照點臨時補一筆 D.DUNGEONS =================
  function dunDef(id) {
    if (D.DUNGEONS[id]) return D.DUNGEONS[id];
    const s = /^dn_/.test(id) && find(id.slice(3)), C = s && KD[s.kind] && KD[s.kind].dun; if (!C) return undefined;
    const by = (C.by && C.by[s.block]) || {};
    return (D.DUNGEONS[id] = { size: 's', core: C.core, deep: 0, reset: 1e6, loot: C.loot, theme: by.theme || C.theme, bg: by.bg || C.bg, name: siteName(s), near: s.near, scene: kindName(s),
      pool: C.pool[s.block] || C.pool.all || C.pool[Object.keys(C.pool)[0]], boss: { foes: C.boss.slice() },
      left: () => Math.max(1, s.until - today() + 1),
      exit: () => { S().dunAt = null; enterSite(s); }, // 出來就回到點上（樓梯撤出、卷軸、回程術）
      clear: () => { K.log(tx(STR.cleared, { name: siteName(s) }), 'good'); if (s.kind === 'ruin') { addPulse(s.town, KD.ruin.pulseClean); questDone('ruin', s); } s.state = 'cleared'; s.looted = true; gameEvent('dyn.cleared', { id: s.id, by: 'player' }); } });
  }
  // 戰鬥打完（game.js endCombat／lootDone 交過來）：回傳 true＝已接手
  function combatEnd(ctx, how) {
    if (ctx.ev) return EV.combatEnd(ctx, how);
    const s = find(ctx.site), st = S();
    if (ctx.then === 'site') { // 半路遇襲
      if (how === 'win' && s) { enterSite(s); return true; }
      X().at = null; K.enterNode(ctx.node); return true;
    }
    if (!s) { X().at = null; K.enterNode(ctx.node); return true; }
    if (how === 'win') {
      if (ctx.act === 'den') { K.log(tx(STR.cleared, { name: siteName(s) }), 'good'); if (s.source) { const td = st.world.tide; if (td && K.tideOn()) td.need = Math.max(1, td.need - KD.den.source.needCut); } s.state = 'cleared'; s.looted = true; gameEvent('dyn.cleared', { id: s.id, by: 'player' }); }
      else if (ctx.act === 'rob') { const R = KD.fair.robSilver, sv = K.ri(R[0], R[1]); st.silver += sv; law('rob', { mark: 'star' }); K.log('你洗劫了攤子，搶到 ' + sv + ' 兩。', 'bad'); fairRobbed(s, today(), true); }
      else if (ctx.act === 'clean') { K.log(tx(STR.cleared, { name: siteName(s) }), 'good'); addPulse(s.town, KD.ruin.pulseClean); questDone('ruin', s); s.state = 'cleared'; s.looted = true; gameEvent('dyn.cleared', { id: s.id, by: 'player' }); }
    }
    enterSite(s);
    return true;
  }
  // 擊殺（game.js killEnemy）：匪窩內每殺一名劫匪 men −1、剿匪單 +1；殺光＝清剿
  function killed(e, ctx) {
    if (ctx.ev) return EV.killed(e, ctx);
    const s = find(ctx.site); if (!s || e.id !== 'bandit' || s.kind !== 'camp' || s.state !== 'active' || ctx.then) return;
    menDown(s);
  }
  function menDown(s) {
    s.men = Math.max(0, s.men - 1);
    const q = raidOf(s); if (q && q.status === 'active') q.prog = Math.min(q.need, q.prog + 1);
    if (s.men <= 0) {
      s.state = 'cleared'; s.scouted = true;
      addPulse(s.town, { O: 1 });                       // 殺光：所屬鎮 O pulse +1
      X().slotCd[s.slot] = today() + Y.SLOT_CD_CLEARED; // 該格冷卻 10 日
      campCleared(s, 'player');
      law(KD.camp.raid.karma, { seen: true });         // 中善 clear_camp
      if (q && q.status !== 'claimed') { q.status = 'done'; q.prog = q.need; }
      K.log(tx(STR.cleared, { name: siteName(s) }) + (q ? '回' + nodeName(q.town) + '交剿匪單。' : ''), 'good');
    }
  }

  // ================= 城鎮建築裡的動態行動（鴉巢問動靜、回報遺跡、歸還天星貨；事件包另外登記） =================
  const bldActs = []; // fn(bid) → [{ k, label, note, off, run }]
  function bldList(bid) { const out = []; bldActs.forEach((f) => (f(bid) || []).forEach((a) => out.push(a))); return out; }
  bldActs.push((bid) => {
    const out = [], x = X(), d = today(), B = D.BUILDINGS[bid];
    if (B && B.type === 'crow') {
      const rep = K.repOf('crow') >= Y.CROW_REP, done = x.x.crowDay === d;
      out.push({ k: 'crow', label: STR.crowSvc, note: tx(STR.crowSub, { rep: Y.CROW_REP }), off: !rep || done, run: () => {
        x.x.crowDay = d; const s = sites().filter((y) => y.known === 0 && live(y) && y.kind !== 'patch').sort((a, b) => a.born - b.born)[0];
        if (!s) { K.log(STR.crowNone); return STR.crowNone; }
        markKnown(s, 1, 'crow'); const t = tx(STR.crowGot, { near: nodeName(s.near), kind: kindName(s) }); K.log(t, 'good'); return t;
      } });
      const n = (x.x.relics || []).length;
      if (n) out.push({ k: 'relic', label: STR.reportRelic, note: tx(STR.reportSub, { n, pay: KD.relic.reportPay }), run: () => {
        const sv = n * KD.relic.reportPay; S().silver += sv; x.x.relics = []; K.addRep('crow', n); const t = '鴉首聽完，記了下來。得銀 ' + sv + ' 兩，鴉衛聲望 +' + n + '。'; K.log(t, 'good'); return t;
      } });
    }
    if (B && B.type === 'market' && B.faction === 'star') {
      const BK = window.SHL_BLACK, n = BK.countMark('star'); // DEV-BLACK：還給天星改查 mark.o === 'star'
      if (n) out.push({ k: 'goods', label: STR.returnGoods, note: tx(STR.returnSub, { n }), run: () => {
        BK.takeMark('star'); K.addRep('star', n); for (let i = 0; i < n; i++) law('return_item', { seen: true }); const t = '掌櫃認出了封條，連聲道謝。天星聲望 +' + n + '。'; K.log(t, 'good'); return t;
      } });
    }
    return out;
  });
  function openBld() {
    const st = S(), bid = st.townTab; if (!bid) return;
    const L = bldList(bid); if (!L.length) return;
    st.event = { id: 'dyn', h: 'bld', bid, dest: st.loc, result: null, dyn: { title: '動靜・' + D.BUILDINGS[bid].name, text: bldText(bid), opts: L.map((a) => ({ k: a.k, label: a.label, note: a.note, off: a.off })) } };
    st.scene = 'event';
    K.emit();
  }
  const bldTexts = [];
  function bldText(bid) { for (const f of bldTexts) { const t = f(bid); if (t) return t; } return '這裡的人在議論近來的事。'; }

  // ================= 動態事件的面板（S.event.id === 'dyn'）與登記接口 =================
  const EV = { handlers: {}, combatEnd: () => false, killed: () => {} };
  function choose(k) {
    const st = S(), ev = st.event; if (!ev || ev.result) return;
    if (ev.h === 'bld') {
      const a = bldList(ev.bid).find((x) => x.k === k); if (!a || a.off) return;
      const r = a.run(); if (st.dead) return;
      if (st.event === ev) { ev.result = r || '好。'; ev.dyn.opts = []; }
      return;
    }
    const H = EV.handlers[ev.h]; if (H && H.choose) H.choose(ev, k);
  }
  function eventDone(ev) {
    const st = S(); st.event = null;
    const H = EV.handlers[ev.h];
    if (H && H.done && H.done(ev)) return;
    if (ev.h === 'bld' || ev.town) { st.scene = 'town'; st.townTab = ev.bid || null; return; }
    if (ev.road) { K.arrive(ev.dest); return; }
    K.enterNode(ev.dest || st.loc);
  }

  // ================= 測試與模擬用 =================
  function force(kind, slot, o) { // 強制放一個點（AC-DYN-6、7、8）；不檢查上限
    const s = makeSite(kind, slot, today(), Object.assign({}, o || {}));
    recompute(); return s;
  }
  // ================= 地圖的點來源（資料層；地圖介面怎麼畫由地圖那包決定） =================
  // mapPoints() → [{ id, x, y, name, kind, icon, state, travel, tip }]：x、y 為 Z0 原生座標（398×280）；未發現（known 0）的不回傳；
  //   known 1 的不給位置（回傳近點座標、state 'rumor'，地圖只在近點旁出「？」）；已散的標記 state 'gone'；travel＝可設為目的地時的近點節點 id
  // FIX-DYN：known 1 的點在地圖上畫「傳聞中的大概位置」：以近點為圓心的模糊範圍；半徑蓋住該近點所有空位（不洩漏是哪一格）
  const NEAR_R = {}; SLOT_IDS.forEach((id) => { const L = SL[id], N = D.NODES[L.near]; if (N) NEAR_R[L.near] = Math.max(NEAR_R[L.near] || 0, Math.hypot(L.x - N.x, L.y - N.y) + Y.RUMOR_AREA_PAD); });
  function mapPoints() {
    const out = [], st = S(); if (!st || !st.dyn) return out;
    sites().forEach((s) => {
      if (s.known < 1 || !(live(s) || s.state === 'cleared')) return;
      const L = SL[s.slot], N = D.NODES[s.near], rumor = s.known === 1;
      out.push({ id: s.id, x: rumor ? N.x : L.x, y: rumor ? N.y : L.y, name: rumor ? kindName(s) : siteName(s), kind: s.kind, icon: 'n_dyn_' + s.kind,
        state: rumor ? 'rumor' : s.state === 'held' ? 'held' : s.state === 'cleared' ? 'gone' : 'known', travel: rumor ? null : s.near, near: s.near, slot: s.slot, area: rumor ? Math.round(NEAR_R[s.near] * 10) / 10 : 0,
        tip: rumor ? '有傳聞或跡象：' + siteName(s) : siteName(s) + '（從' + nodeName(s.near) + '走 ' + L.h + ' 小時）' });
    });
    X().ghosts.forEach((g) => { const L = SL[g.slot]; out.push({ id: g.id, x: L.x, y: L.y, name: g.name, kind: g.kind, icon: 'n_dyn_' + g.kind, state: 'gone', travel: null, near: g.near, slot: g.slot, tip: g.name + '（' + STR.status.gone + '）' }); });
    return out;
  }
  // 模擬用：玩家把某座營殺光（每頭照 SPEC-01 4.8 走 banditKilled，再走同一條清剿流程）；不經戰鬥、不花時間
  function simClear(id) { const s = find(id); if (!s || s.kind !== 'camp' || s.state !== 'active') return false; while (s.state === 'active') { if (G._debug && G._debug.banditKilled) G._debug.banditKilled(); menDown(s); } return true; }
  function clearAll() { const x = X(); x.sites = []; x.ghosts = []; x.queue = []; x.slotCd = {}; x.blockCd = {}; x.pulse = blankPulse(); x.ev = []; x.evCd = {}; x.mods = []; x.fest = {}; recompute(); }
  function setOn(v) { ON = !!v; recompute(); }
  function info() { return { on: ON, off: JSON.parse(JSON.stringify(OFF)), sites: JSON.parse(JSON.stringify(sites())) }; }


  const API = {
    fields, tick, onTide, off, takePulse, recompute, localRisk, blockRisk,
    passed, arrived, seek, rumorSite, siteRumor, investigated, siteAlive,
    roadPool: (edges, dest) => (ON && EV.roadPool ? EV.roadPool(edges, dest) : null), startRoad: (pool, dest, edges) => EV.startRoad(pool, dest, edges),
    roadRoll: () => { const x = X(); x.x.roadN = (x.x.roadN || 0) + 1; return K.wrnd('ev-road', today(), x.x.roadN) < Y.ROAD_DYN_P; },
    bought: (bid, row) => { if (EV.bought) EV.bought(bid, row); },
    sellMult: (bid, k) => (ON && EV.sellMult ? EV.sellMult(bid, k) : 1), defBonus: (tid) => (ON && EV.defBonus ? EV.defBonus(tid) : 0),
    edgeRule: (t) => (ON && EV.edgeRule ? EV.edgeRule(t) : null), roadCleared: (b) => { if (ON && EV.roadCleared) EV.roadCleared(b); },
    evWeights: (edges) => evWeights(edges), killed, combatEnd, choose, eventDone,
    afterRestock: () => { if (EV.afterRestock) EV.afterRestock(); }, priceMult: (bid, k) => (EV.priceMult ? EV.priceMult(bid, k) : 1),
    // 給 js/ui_dyn.js
    dunDef, sites, find, live, siteName, kindName, goInfo, canGo, go, leave, acts, act, fairOpen, fairBuyPrice, fairSellPrice, fairBuys, festOf, festState, festName, kilnRite,
    bldList, openBld, X,
    setGoal: (id) => { const s = find(id); if (!s) return; X().goal = id; const st = S(); if (st.loc !== s.near) G.selectDest(s.near); else { st.dest = null; K.emit(); } },
    // 給 js/dyn_events.js
    EV, addPulse, addPulseB, addMod, modMul, hasMod, queue, markKnown, makeSite, remove, inTownNow, nodeName, bldActs, bldTexts, tickHooks, tideHooks, offHooks, law, wxDay, since, festOfDay: festOf, capOk, hasInBlock,
    // 測試與模擬
    mapPoints, force, clearAll, simClear, setOn, info, blockP, slotOk, regionCount, blockCount, kindCount, SLOTS: SL,
    get on() { return ON; },
  };
  function evWeights(edges) {
    if (!ON) return null;
    const bs = new Set(); edges.forEach((e) => [e.a, e.b].forEach((n) => { if (Y.NODE_BLOCK[n]) bs.add(Y.NODE_BLOCK[n]); }));
    let bandit = 1, tracks = 1;
    bs.forEach((b) => { if (hasInBlock('camp', b)) bandit = KD.camp.evW.bandit; if (sites().some((s) => s.kind === 'den' && s.block === b && live(s))) tracks = KD.den.evW.tracks; });
    if (bandit === 1 && tracks === 1) return null;
    const w = {}; D.EVENTS.forEach((e) => (w[e.id] = e.id === 'bandit' ? bandit : e.id === 'tracks' ? tracks : 1));
    return w;
  }
  G._attachDyn(API);
  return API;
})();
