/* 《山海錄》個人關係核心（DEV-NPC-B1；依據 docs/specs/SPEC-NPC-B.md 第 3、8、10 節；Q1–Q8 取甲）
 * 記在人身上：p.rl = [熟識, 人情, 仇, 最後變動日, 旗標]（js/npc.js 的 encP／decP 照短鍵 rl 存；空就不寫）。最多 300 人有 rl。
 * 來源：見面（npc.meet）、交易（shop.trade）、交委託（quest.claimed）、治病（heal.cured，25% 是真的居民）、救命（dyn.saved）、
 *   同袍（破曉當值日）、師徒（route.rank）。壞：偷店被看見（black.steal）、當場被抓又跑（law.choose）、盜他家的墳（law.deed grave_rob）、
 *   害他親人（npc.death by player）、搶他（npc.rob）、綁他（npc.kidnap；後兩個由 SPEC-EVIL 發，沒有時不出錯）、賒帳逾期。
 * 效果只在「他本人」那裡：折扣與加價（LAW.priceMult 讀 relPrice）、賒帳、借宿、引薦（route.trialMul）、傳方子、通風報信、
 *   作保（law.talkP、坐牢天數）、仇家不簽委託、不賣傳聞、告發、血仇攔路。淡掉每日 05:00；人死了、搬走了照 3.9 處理（npc.gone）。
 * 擲骰一律世界擲骰（K.wrnd），不動 S.rng；沒有任何關係時所有效果都是原值。其他狀態放 S.world.np.rel（第一次寫入時才建）。
 * 公開接口掛在 window.SHL_NPC 上（rel、relAdd、relSpend、personal、relPrice…），另留 window.SHL_NPCB 同一個物件。 */
'use strict';

window.SHL_NPCB = (function () {
  const G = window.SHL, D = window.SHL_DATA, TM = window.SHL_TIME, N = window.SHL_NPC;
  if (!G || !N || !D.REL) return null;
  const K = G._k, C = D.REL, STR = D.REL_STR, SEATS = D.SEATS, F = C.FLAG;
  const IX = { fam: 0, qing: 1, chou: 2 };
  const LIVE = { on: 1, acting: 1, res: 1 };
  const S = () => K.S;
  const ok = () => !!(S() && S().world && S().world.np && S().world.people);
  const NP = () => S().world.np;
  const PPL = () => S().world.people;
  const today = () => K.dayOf(S().t);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const tx = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v && v[k] !== undefined ? v[k] : m));
  const full = (p) => p.sur + p.given;
  const alive = (p) => !!p && !!LIVE[p.status];
  const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const LAW = () => window.SHL_LAW, RT = () => window.SHL_ROUTE;
  // 只在寫入時建 S.world.np.rel（新局沒動到關係時存檔一個字元都不多）
  const EMPTY = { day: { d: 0, g: {}, t: {} }, qs: { s: -1, m: {} }, credit: {}, intro: {}, inh: {}, rev: {}, lodge: {}, inf: {}, rumor: {}, log: [] };
  function X(write) {
    if (!ok()) return EMPTY;
    const np = NP(); if (!np.rel) { if (!write) return EMPTY; np.rel = JSON.parse(JSON.stringify(EMPTY)); }
    return np.rel;
  }
  const dayBucket = () => { const r = X(true); if (r.day.d !== today()) r.day = { d: today(), g: {}, t: {} }; return r.day; };

  // ================= 讀 =================
  function find(x) {
    if (!ok() || x === null || x === undefined) return null;
    if (typeof x === 'object') return x;
    if (typeof x === 'number') return PPL()[x] || null;
    return N.holderOf(x);
  }
  const RL0 = [0, 0, 0, 0, 0];
  const rlOf = (p) => (p && p.rl) || RL0;
  function famTier(f) { return f >= C.TIERS.old ? 'old' : f >= C.TIERS.known ? 'known' : f >= C.TIERS.nod ? 'nod' : 'none'; }
  function chouTier(c) { return c >= C.CHOU_TIER.blood ? 'blood' : c >= C.CHOU_TIER.feud ? 'feud' : c >= C.CHOU_TIER.rift ? 'rift' : null; }
  function rel(x) { const r = rlOf(find(x)); return { fam: r[0], qing: r[1], chou: r[2], day: r[3], flags: r[4], tier: famTier(r[0]), chouTier: chouTier(r[2]) }; }
  function personal(x) { const r = rlOf(find(x)); return clamp(Math.round(r[0] / 5) + 2 * r[1] - 3 * r[2], -20, 20); }
  const isKnown = (p) => alive(p) && rlOf(p)[0] >= C.TIERS.known && !rlOf(p)[2];
  const isOld = (p) => alive(p) && rlOf(p)[0] >= C.TIERS.old && !rlOf(p)[2];
  const nameOf = (p) => { const s = p.seat && SEATS[p.seat]; return (s ? s.title + '　' : '') + full(p); };
  const seatOfP = (p) => (p && p.seat ? SEATS[p.seat] : null);
  const giveOf = (p) => { const s = seatOfP(p); return (s && s.relGive) || {}; };

  // ================= 寫 =================
  function logRel(pid, k, dn, why) { const L = X(true).log; L.push([today(), pid, IX[k], dn, why]); if (L.length > C.LOG_MAX) L.shift(); }
  // fn(r)：改一份副本 r（[熟識, 人情, 仇, 日, 旗標]）；o.keepDay：淡掉不算「變動」
  function change(x, fn, why, o) {
    o = o || {}; const p = find(x); if (!p) return false;
    const old = rlOf(p), r = old.slice(), pv = personal(p);
    fn(r);
    r[0] = clamp(Math.round(r[0]), 0, C.FAM_MAX); r[1] = clamp(Math.round(r[1]), C.QING[0], C.QING[1]); r[2] = clamp(Math.round(r[2]), 0, C.CHOU_MAX);
    if (r[0] >= C.TIERS.old) r[4] |= F.wasOld;
    if (r[0] === old[0] && r[1] === old[1] && r[2] === old[2] && r[4] === old[4]) return false;
    r[3] = o.keepDay ? old[3] : today();
    const isNew = !p.rl;
    if (!r[0] && !r[1] && !r[2] && !r[4]) delete p.rl; else p.rl = r;
    if (r[1] >= C.TIE_AT || r[2] >= C.TIE_AT || (r[4] & (F.saved | F.master))) p.tie = true;
    ['fam', 'qing', 'chou'].forEach((k, i) => { if (r[i] !== old[i]) { logRel(p.pid, k, r[i] - old[i], why); TM.emit('npc.rel', { pid: p.pid, k, from: old[i], to: r[i], why }); } });
    if (!o.quiet) {
      const t0 = famTier(old[0]), t1 = famTier(r[0]), c0 = chouTier(old[2]), c1 = chouTier(r[2]);
      if (t1 !== t0 && r[0] > old[0] && (t1 === 'known' || t1 === 'old')) K.log(tx(STR.log.tier, { who: nameOf(p), tier: STR.tier[t1] }), 'good');
      if (c1 && c1 !== c0 && r[2] > old[2]) K.log(tx(STR.log.chou, { who: nameOf(p), tier: STR.chou[c1] }), 'bad');
    }
    if (isNew && p.rl) capCheck(p);
    N._t.touch();
    const pn = personal(p); if (Math.floor(pn / 5) !== Math.floor(pv / 5)) TM.emit('favor.person', { pid: p.pid, from: pv, to: pn, why });
    return true;
  }
  // 加減（10.4）：熟識的正向套「這個來源最多累到」（o.cap）與每日 +3（o.big 不受限：救命、治病、大事件）
  function relAdd(x, k, n, why, o) {
    o = o || {}; const p = find(x); if (!p || !n || IX[k] === undefined) return 0;
    if (k === 'fam' && n > 0) {
      if (o.cap !== undefined) n = Math.min(n, o.cap - rlOf(p)[0]);
      if (!o.big) { const b = dayBucket(); n = Math.min(n, C.DAY_CAP - (b.g[p.pid] || 0)); if (n > 0) b.g[p.pid] = (b.g[p.pid] || 0) + n; }
      if (n <= 0) return 0;
    }
    const before = rlOf(p)[IX[k]];
    change(p, (r) => { r[IX[k]] += n; }, why, o);
    return rlOf(p)[IX[k]] - before;
  }
  function setFlag(x, f, why) { return change(x, (r) => { r[4] |= f; }, why, { quiet: true }); }
  // 壞事：仇加 dc（或設成至少 set）、熟識加 df（或歸 0）
  function bad(x, dc, df, why, set) { return change(x, (r) => { if (set) { r[2] = Math.max(r[2], dc); r[0] = 0; } else { r[2] += dc; r[0] += df; } }, why); }
  // 花人情（10.4）：仇 ≥ 1 時正的人情不能花
  function relSpend(x, what, n) {
    const p = find(x); n = n || C.SPEND[what] || 1; if (!alive(p) || (N.canTarget && !N.canTarget('rel_spend', p).ok)) return false; // SPEC-CHILD
    const r = rlOf(p); if (r[2] >= 1 || r[1] < n) return false;
    change(p, (q) => { q[1] -= n; }, what);
    return true;
  }
  // 上限 300 人：刪「人情 0、仇 0、沒旗標（到過老交情不算）、沒有牽連」裡最後變動日最早的那一筆
  function capCheck(keep) {
    const P = PPL(); let n = 0, worst = null;
    for (const id in P) {
      const q = P[id]; if (!q.rl) continue; n++;
      if (q === keep || q.tie || q.rl[1] || q.rl[2] || (q.rl[4] & ~F.wasOld)) continue;
      if (!worst || q.rl[3] < worst.rl[3] || (q.rl[3] === worst.rl[3] && q.pid < worst.pid)) worst = q;
    }
    if (n > C.CAP && worst) delete worst.rl;
  }

  // ================= 來源（3.2） =================
  // 見面：「最多累到 10」照見面的天數算（p.met 一天只加一次），不看熟識已經多少，所以天天交易的人 8 日到熟人（3.2 手算）
  TM.on('npc.meet', (e) => { const p = ok() && find(e.pid); if (p && p.met <= C.SRC.meet[1]) relAdd(p, 'fam', C.SRC.meet[0], 'meet'); });
  TM.on('shop.trade', (e) => {
    const B = e && D.BUILDINGS[e.bid], p = B && B.npc && find(B.npc); if (!alive(p)) return;
    const b = dayBucket(); if (b.t[p.pid]) return; b.t[p.pid] = 1;
    relAdd(p, 'fam', C.SRC.trade[0], 'trade', { cap: C.SRC.trade[1] });
  });
  function boardNpc(loc) { const id = Object.keys(D.BUILDINGS).find((b) => D.BUILDINGS[b].place === loc && D.BUILDINGS[b].type === 'board'); return id ? D.BUILDINGS[id].npc : null; }
  TM.on('quest.claimed', (e) => {
    if (!e || !ok()) return;
    const p = find(e.giver || boardNpc(e.loc || S().loc)); if (!alive(p)) return;
    relAdd(p, 'fam', C.SRC.quest[0], 'quest', { cap: C.SRC.quest[1] });
    const r = X(true), s = Math.floor((today() - 1) / 30); if (r.qs.s !== s) r.qs = { s, m: {} };
    if ((r.qs.m[p.pid] || 0) < C.QING_SRC.questSeason) { r.qs.m[p.pid] = (r.qs.m[p.pid] || 0) + 1; relAdd(p, 'qing', C.QING_SRC.quest, 'quest'); }
  });
  function townOfPlace(place) { return D.NPC.TOWNS.includes(place) ? place : 'other'; }
  // 治病：25% 的病患是真的居民（在治好那一刻從該鎮 latent 實體化；病患名單本身不動）
  TM.on('heal.cured', (e) => {
    const pt = e && e.patient; if (!pt || !ok()) return;
    const B = D.BUILDINGS[pt.entry]; if (!B) return;
    if (K.wrnd('rel:heal:' + pt.entry, pt.day, pt.i) >= C.HEAL_REAL) return;
    const p = N._t.materialize(townOfPlace(B.place)); if (!p) return;
    K.log(tx(STR.log.heal, { who: full(p) }), 'good');
    relAdd(p, 'fam', C.SRC.heal, 'heal', { big: true, quiet: true });
    relAdd(p, 'qing', pt.severe ? C.QING_SRC.healSevere : C.QING_SRC.heal, 'heal');
  });
  // 救命：路上事件救下的人（js/dyn_events.js 發 dyn.saved）
  G.onEvent((id, d) => {
    if (id !== 'dyn.saved' || !ok()) return;
    const DY = window.SHL_DYN, town = (DY && DY.nearTown && d && d.dest && DY.nearTown(d.dest)) || 'huiyao';
    const p = N._t.materialize(D.NPC.TOWNS.includes(town) ? town : 'huiyao'); if (!p) return;
    p.tie = true;
    K.log(tx(STR.log.save, { who: full(p) }), 'good');
    relAdd(p, 'fam', C.SRC.save, 'save', { big: true, quiet: true });
    relAdd(p, 'qing', C.QING_SRC.save, 'save');
    setFlag(p, F.saved, 'save');
  });
  // 師徒：在他的建築升階、而且這一階有教圖譜
  TM.on('route.rank', (e) => {
    const R = e && D.ROUTES && D.ROUTES[e.f]; if (!R || !ok()) return;
    if (!(R.perks[e.rank] || []).some((x) => x.kind === 'recipe')) return;
    const B = S().townTab && D.BUILDINGS[S().townTab], p = B && B.npc && find(B.npc); if (!alive(p)) return;
    relAdd(p, 'fam', C.SRC.master, 'master', { big: true });
    setFlag(p, F.master, 'master');
  });

  // ================= 壞（3.3） =================
  let pendSteal = null, lastKill = null, vouchNow = null;
  TM.on('black.steal', (e) => {
    pendSteal = null;
    const B = e && e.bid && D.BUILDINGS[e.bid], p = B && B.npc && find(B.npc); if (!e || !e.det || !alive(p)) return;
    bad(p, C.BAD.stealSeen[0], C.BAD.stealSeen[1], 'steal');
    if (S().event && S().event.law === 'check') pendSteal = { pid: p.pid, t: S().t };
  });
  TM.on('law.choose', (e) => {
    const k = e && e.k;
    if (pendSteal && (k === 'c_flee' || k === 'c_fight')) bad(pendSteal.pid, C.BAD.stealCaught[0] - C.BAD.stealSeen[0], C.BAD.stealCaught[1] - C.BAD.stealSeen[1], 'stealCaught');
    pendSteal = null; vouchNow = null;
    if (k === 'c_talk') { const v = voucher(); if (v && vouch(v)) { vouchNow = S().t; K.log(tx(STR.log.vouch, { who: nameOf(v) }), 'good'); } }
  });
  // 親人與徒弟：kin 指向他、或他的 kin 指向的人（在世的）
  function kinOf(pid, kinPid) {
    const P = PPL(), out = [];
    for (const id in P) { const q = P[id]; if (alive(q) && q.pid !== pid && (q.kin === pid || q.pid === kinPid)) out.push(q); }
    return out;
  }
  TM.on('law.deed', (e) => {
    if (!e || !ok()) return;
    if (e.id === 'kill_innocent' || e.id === 'kill_officer') lastKill = { t: S().t, seen: !!e.seen };
    if (e.id === 'grave_rob' && e.seen) {
      const GV = window.SHL_GRAVE, cur = GV && GV.X().cur; if (!cur || !(cur.seen === 'kin' || cur.seen === 'keeper')) return;
      const g = GV.byId(cur.g), ref = g && g.npcRef; if (!ref) return;
      const dead = PPL()[ref.pid];
      kinOf(ref.pid, dead ? dead.kin : null).forEach((q) => bad(q, C.BAD.graveSeen[0], C.BAD.graveSeen[1], 'grave'));
    }
  });
  const killSeen = () => !!(lastKill && lastKill.t === S().t && lastKill.seen);
  TM.on('npc.death', (e) => {
    if (!e || e.by !== 'player' || !ok() || !killSeen()) return;
    const dead = PPL()[e.pid];
    kinOf(e.pid, dead ? dead.kin : null).forEach((q) => bad(q, C.BAD.kinKill, 0, 'kinKill', true));
  });
  // SPEC-EVIL 6.3、6.4 的「搶他」「綁他」：玩法還沒做，聽這兩個事件（沒人發就什麼都不做）
  // SPEC-CHILD：對象不過 canTarget 的事件不該發生；收到就不記（發事件的一方本來就要先問）
  const tgtOk = (a, pid) => !N.ageTier || N.ageTier(pid) !== 'child'; // 只擋孩童（16–17 歲是否能被綁由發事件的一方照 adult 類判）
  TM.on('npc.rob', (e) => { if (e && e.seen !== false && ok() && tgtOk('rob', e.pid)) bad(e.pid, C.BAD.rob[0], C.BAD.rob[1], 'rob'); });
  TM.on('npc.kidnap', (e) => {
    if (!e || !ok() || !tgtOk('kidnap', e.pid)) return;
    if (e.knew) bad(e.pid, C.BAD.kidnap, 0, 'kidnap', true);
    if (e.ransom || e.exposed) { const p = find(e.pid); kinOf(e.pid, p ? p.kin : null).forEach((q) => bad(q, C.BAD.kidnap, 0, 'kidnap', true)); }
  });

  // ================= 人死了、搬走了（3.9） =================
  // js/npc.js 的 archive() 發 npc.gone（死亡、遷出、升遷離任都會走到）
  TM.on('npc.gone', (e) => {
    const p = e && e.p; if (!p || !p.rl || !ok()) return;
    const r = p.rl, dead = p.status === 'dead', ks = dead && killSeen() && p.tie;
    const share = { fam: Math.floor(r[0] * C.INHERIT.fam), qing: dead ? Math.floor(r[1] * C.INHERIT.qing) : 0, chou: dead ? r[2] * C.INHERIT.chou : 0, kill: ks };
    const heirs = dead ? kinOf(p.pid, p.kin) : [];
    heirs.forEach((q) => inherit(q, share));
    const s = seatOfP(p), succ = s && (s.succession === 'hereditary' || s.succession === 'master');
    if (succ) X(true).inh[p.pid] = Object.assign({ d: today() }, share);
    if (dead && !s && !heirs.length && r[1] >= 1) {
      K.log(tx(STR.log.dead, { who: full(p) }), '');
      const g = p.grave && NP().graves.find((x) => x.id === p.grave); if (g) g.rel = true;
    } else if (!dead && r[0] >= C.TIERS.nod) K.log(tx(STR.log.gone, { who: nameOf(p) }), '');
  });
  function inherit(q, sh) {
    change(q, (r) => { r[0] = Math.max(r[0], sh.fam); r[1] = sh.qing > 0 ? Math.max(r[1], sh.qing) : r[1]; r[2] = Math.max(r[2], sh.chou); if (sh.kill) { r[2] = Math.max(r[2], C.BAD.kinKill); r[0] = 0; } }, 'inherit');
  }
  // 世襲、師徒的繼任者（補位時 kin 指向前任）：補上後才繼承
  function checkInh() {
    const r = NP().rel; if (!r || !Object.keys(r.inh).length) return;
    Object.keys(NP().seats).forEach((id) => {
      const p = N.holderOf(id), sh = p && p.kin && r.inh[p.kin]; if (!sh) return;
      inherit(p, sh); delete r.inh[p.kin];
    });
    Object.keys(r.inh).forEach((k) => { if (today() - r.inh[k].d > C.INHERIT_DAYS) delete r.inh[k]; });
  }
  TM.on('bld.enter', () => { if (ok()) checkInh(); });

  // ================= 每日：淡掉（3.6）、賒帳逾期、同袍、繼任 =================
  function daily(d) {
    const P = PPL(), Q = C.DECAY;
    Object.keys(P).forEach((id) => {
      const p = P[id], r = p.rl; if (!r) return;
      const idle = d - r[3];
      const famDown = r[0] > 0 && idle > Q.famIdle && (idle - Q.famIdle) % Q.famEvery === 0 && !((r[4] & F.wasOld) && r[0] <= Q.famFloorOld);
      const chouDown = r[2] > 0 && r[2] < Q.chouKeep && idle > 0 && idle % Q.chouEvery === 0;
      if (famDown || chouDown) change(p, (x) => { if (famDown) x[0] -= 1; if (chouDown) x[2] -= 1; }, 'decay', { keepDay: true, quiet: true });
    });
    const cr = NP().rel && NP().rel.credit;
    if (cr) Object.keys(cr).forEach((pid) => {
      if (cr[pid].due >= d) return;
      const p = find(+pid); delete cr[pid];
      if (p) { const t0 = famTier(rlOf(p)[0]); change(p, (x) => { x[1] -= 1; x[2] += C.BAD.creditLate[0]; x[0] += C.BAD.creditLate[1]; }, 'creditLate'); const t1 = famTier(rlOf(p)[0]);
        K.log(tx(t1 !== t0 ? STR.log.lateTier : STR.log.late, { name: full(p), tier: STR.tier[t1] }), 'bad'); }   // UIC-T1：B25 勾帳一句（事件記錄＝吐司同一句）
    });
    checkInh();
  }
  TM.on('time.phase', (e) => { if (e.to === 'dawn' && ok()) daily(K.dayOf(e.t)); if (e.to === 'night' && ok()) inform(); });
  // 同袍：在破曉役中、昨天當值點卯過 → 破曉的五個職位各 +1（熟識到 15 記同袍）
  TM.on('time.newDay', (e) => {
    if (!ok()) return;
    const m = S().ident && S().ident.x && S().ident.x.mil;
    if (!m || m.f !== 'dawn' || !m.done || !m.done[e.day - 1]) return;
    C.DAWN.forEach((id) => {
      const p = N.holderOf(id); if (!alive(p)) return;
      relAdd(p, 'fam', C.SRC.comrade[0], 'comrade', { cap: C.SRC.comrade[1] });
      if (rlOf(p)[0] >= C.TIERS.known) setFlag(p, F.comrade, 'comrade');
    });
  });

  // ================= 效果（3.4、3.5） =================
  // 價錢：仇家加價併進加法；熟人、老交情的折扣另外相乘（總下限交給 LAW.priceMult）；新任 3 日不受限（他認得你）
  function relPrice(B) {
    const p = B && B.npc && find(B.npc); if (!alive(p) || !p.rl) return null;
    const ct = chouTier(p.rl[2]); if (ct) return { add: C.PRICE[ct] - 1, mul: 1 };
    const t = famTier(p.rl[0]); return t === 'known' || t === 'old' ? { add: 0, mul: C.PRICE[t] } : null;
  }
  const relNoSign = (npc) => { const p = find(npc); return alive(p) && rlOf(p)[2] >= 1; };
  // 傳聞：仇家不賣；熟人（茶攤主）每日多一則免費
  function relRumor(npc) {
    const p = find(npc); if (!alive(p)) return null;
    if (rlOf(p)[2] >= 1) return { none: true, who: nameOf(p) };
    return { extra: giveOf(p).inform === 'rumor' && isKnown(p) && X().rumor[p.pid] !== today() };
  }
  function relRumorUsed(npc) { const p = find(npc); if (p) X(true).rumor[p.pid] = today(); }
  // 賒帳：老交情，他的店；銀兩不夠時記帳，最多 10 兩，10 日內還
  function relCredit(B, short) {
    const p = B && B.npc && find(B.npc); if (!isOld(p) || short <= 0) return false;
    const cr = X().credit[p.pid], n = (cr ? cr.n : 0) + short; if (n > C.CREDIT.n) return false;
    const due = cr ? cr.due : today() + C.CREDIT.days;
    X(true).credit[p.pid] = { n, due }; S().silver += short;
    K.log(tx(STR.log.credit, { who: nameOf(p), n: short, due }), '');
    return true;
  }
  // UIC-T1：賒帳預覽用（不改狀態）：這家店的老交情還能賒多少
  function relCreditInfo(B) {
    const p = B && B.npc && find(B.npc); if (!isOld(p)) return null;
    const cr = X().credit[p.pid];
    return { src: 'npc', who: full(p), used: cr ? cr.n : 0, limit: C.CREDIT.n, due: cr ? cr.due : today() + C.CREDIT.days };
  }
  function repay(p) {
    const cr = X().credit[p.pid]; if (!cr || S().silver < cr.n) return false;
    S().silver -= cr.n; delete X(true).credit[p.pid];
    K.log(tx(STR.log.repay, { who: nameOf(p), n: cr.n }), 'good'); return true;
  }
  // 作保：官家位、人在同一鎮、熟人、仇 0、人情 ≥ 1
  function voucher() {
    if (!ok()) return null; const loc = S().loc; let best = null;
    Object.keys(SEATS).forEach((id) => { const s = SEATS[id]; if (!s.relGive || !s.relGive.vouch || s.town !== loc) return; const p = N.holderOf(id); if (isKnown(p) && rlOf(p)[1] >= C.SPEND.vouch && (!best || rlOf(p)[0] > rlOf(best)[0])) best = p; });
    return best;
  }
  function vouch(p) { if (!relSpend(p, 'vouch')) return false; change(p, (r) => { r[1] -= C.VOUCH_OWE; }, 'vouch'); return true; }
  TM.mod('law.talkP', (c) => (vouchNow === S().t || voucher() ? Math.max(0, Math.min(C.VOUCH, C.VOUCH_CAP - c.p)) : 0));
  TM.on('law.arrest', (e) => {
    const Cs = e && e.case; if (!Cs || Cs.verdict !== 'jail') return;
    const v = voucher(); if (!v || !vouch(v)) return;
    Cs.pendEnd = Math.max(S().t + 1440, Cs.pendEnd - C.JAIL_CUT * 1440);
    K.log(tx(STR.log.jail, { who: nameOf(v), n: C.JAIL_CUT }), 'good');
  });
  // 引薦：熟人＋花 1，他那一行入門考驗減半（route.js trialJob 讀 route.trialMul）；每人一次
  TM.mod('route.trialMul', (c) => (ok() && NP().rel && NP().rel.intro[c.f] ? 0.5 : 1));
  TM.on('route.join', (e) => { if (e && ok() && NP().rel && NP().rel.intro[e.f]) delete NP().rel.intro[e.f]; });
  // 仇家告發：你在他的管轄有通緝（第 1 檔起），進他的建築時結怨 30%、血仇 50% 叫來一次盤查
  TM.on('bld.enter', (e) => {
    const B = e && D.BUILDINGS[e.bid], p = B && B.npc && find(B.npc), L = LAW(); if (!alive(p) || !L) return;
    const ct = chouTier(rlOf(p)[2]), pr = C.INFORM[ct]; if (!pr) return;
    const jur = L.jurAt(S().loc, e.bid), w = S().wanted[jur]; if (!(w && w.tier >= 1)) return;
    if (K.wrnd('rel:inform', S().t, p.pid) >= pr) return;
    K.log(tx(STR.log.informOn, { who: nameOf(p) }), 'bad');
    L.openCheck(S().loc, jur, [], { title: STR.informTitle, then: 'enter' });
  });
  // 通風報信（前一晚 20:00；人在他那一鎮）。只做有排程可讀的三種：守線徵召（獸潮前一日）、官道不太平（斷路幫人手 ≥ 4）、
  // 賞金獵人（王法通緝第 3 檔以上）；鬼市突查、窯稅之爭沒有事先排定的日子，讀不到（見回報）
  function inform() {
    const s = S(), d = today(), W = s.world, inf = X().inf;
    Object.keys(SEATS).forEach((id) => {
      const g = SEATS[id].relGive; if (!g || !g.inform || g.inform === 'rumor' || SEATS[id].town !== s.loc) return;
      const p = N.holderOf(id); if (!isKnown(p) || (inf[p.pid] !== undefined && d - inf[p.pid] < C.INFORM_GAP)) return;
      let hit = false;
      if (g.inform === 'tide') hit = W.next !== undefined && W.next - d === 1 && !W.tide;
      if (g.inform === 'crew') hit = !!(W.region && W.region.crew >= 4);
      if (g.inform === 'hunter') hit = !!(s.wanted.wang && s.wanted.wang.tier >= 3);
      if (!hit) return;
      X(true).inf[p.pid] = d;
      K.log(tx(STR.log.inform, { who: nameOf(p), text: STR.inform[g.inform] }), 'good');
    });
  }
  // 血仇攔路：從他所在的鎮出發、或走他所在鎮的相鄰路段；每趟 25%，同一個仇家 30 日一次
  function relTravel(from, to, pv) {
    if (!ok()) return false;
    const P = PPL(), d = today(), rv = X().rev;
    for (const id in P) {
      const p = P[id]; if (!alive(p) || !p.rl || p.rl[2] < C.CHOU_TIER.blood || (N.canTarget && !N.canTarget('kill', p).ok)) continue; // SPEC-CHILD：攔路打完會 kill
      const t = p.town, near = from === t || (pv.edges || []).some((e) => e.a === t || e.b === t);
      if (!near || (rv[p.pid] !== undefined && d - rv[p.pid] < C.REVENGE.every)) continue;
      if (K.wrnd('rel:rev', S().t, p.pid) >= C.REVENGE.p) continue;
      X(true).rev[p.pid] = d;
      const s = seatOfP(p), mil = !!(s && (s.faction === 'dawn' || s.smell === 'soldier'));
      K.log(tx(mil ? STR.log.revengeSelf : STR.log.revenge, { who: nameOf(p) }), 'bad');
      K.startCombat(mil ? ['patrol'] : ['bandit', 'bandit'], { type: 'event', ext: 'rel', node: to, then: to, pid: p.pid, self: mil });
      if (mil && S().combat) S().combat.enemies[0].name = full(p);
      return true;
    }
    return false;
  }
  K.ext('rel', {
    combatEnd(ctx, how) {
      if (how === 'win' && ctx.self) N.kill(ctx.pid, { cause: 'player', by: 'player' }); // 打倒巡邏兵已由 LAW.killed 記殺官
      if (!S().dead && !S().case) K.arrive(ctx.then);
    },
  });

  // ================= 建築裡的按鈕（借宿、引薦、傳方子、還帳） =================
  function lodgeOk(p) {
    const g = giveOf(p).lodge; if (!g || !alive(p) || rlOf(p)[2]) return null;
    const L = LAW(), s = S(), jt = L ? (s.wanted[L.jurAt(s.loc, s.townTab)] || {}).tier || 0 : 0;
    if (s.karma && s.karma.tier === 'xiong') return null;
    if (jt >= 2 && g !== 'nap') return null;
    const last = X().lodge[p.pid]; if (last !== undefined && today() - last < C.LODGE_GAP) return null;
    if (isOld(p)) return { g, spend: 0 };
    if (isKnown(p) && rlOf(p)[1] >= C.SPEND.lodge) return { g, spend: C.SPEND.lodge };
    return null;
  }
  function introOk(p) {
    const f = giveOf(p).intro, R = RT(); if (!f || !R || !isKnown(p) || rlOf(p)[1] < C.SPEND.intro || (rlOf(p)[4] & F.intro)) return null;
    if (R.rankOf(f) >= 0 || (NP().rel && NP().rel.intro[f])) return null;
    return f;
  }
  function teachPick(p) {
    const f = giveOf(p).teach; if (!f || !isOld(p) || rlOf(p)[1] < C.SPEND.teach || (rlOf(p)[4] & F.taught) || !(rlOf(p)[4] & (F.master | F.comrade))) return null;
    const pk = ((D.ROUTES[f] || {}).perks || [])[1] || [], rp = pk.find((x) => x.kind === 'recipe'); if (!rp) return null;
    const kl = G.Craft.knownList(rp.sk), id = rp.ids.find((x) => !kl.includes(x));
    return { f, sk: rp.sk, id: id || null };
  }
  function here(npc) { const s = S(); return s.townTab ? D.BUILDINGS[s.townTab].npc : npc || s.street; }
  function relBtn(S0, B, npc) {
    if (!ok()) return '';
    const p = find(B ? B.npc : npc); if (!alive(p) || (!p.rl && !X().credit[p.pid])) return '';
    const b = (v, label, sub, gold) => '<button class="btn' + (gold ? ' gold' : '') + '" data-a="rel" data-v="' + v + '" data-testid="rel-' + v + '" title="' + esc(sub) + '">' + esc(label) + '</button>';
    let h = '';
    const lo = lodgeOk(p); if (lo) h += b('lodge', STR.btn.lodge, lo.spend ? STR.sub.lodgeSpend : STR.sub.lodge);
    if (introOk(p)) h += b('intro', STR.btn.intro, STR.sub.intro);
    const tp = teachPick(p); if (tp && tp.id) h += b('teach', STR.btn.teach, STR.sub.teach);
    const cr = X().credit[p.pid]; if (cr) h += b('repay', tx(STR.btn.repay, { n: cr.n }), tx(STR.debt, cr), true);
    return h;
  }
  function relAct(v) {
    if (!ok() || S().dead) return;
    const p = find(here()); if (!alive(p)) return;
    const who = nameOf(p);
    if (v === 'repay') { repay(p); return K.commit(); }
    if (v === 'lodge') {
      const lo = lodgeOk(p); if (!lo) { K.log(tx(STR.log.lodgeNo, { who }), 'bad'); return K.commit(); }
      if (lo.spend && !relSpend(p, 'lodge')) return K.commit();
      X(true).lodge[p.pid] = today();
      const s = S(), SK = window.SHL_SICK;
      if (lo.g === 'nap') { K.passTime(2, { fat: -20 }); K.log(tx(STR.log.nap, { who }), 'good'); return K.commit(); }
      if (SK) SK.beginSleep('bed');
      K.sleepToMorning({ hpFloor: 1 }); s.fat = 0; s.cold = 0; s.hp = Math.min(K.maxHp(), s.hp + 30);
      if (SK) SK.endSleep();
      K.log(tx(STR.log.lodge, { who }), 'good'); return K.commit();
    }
    if (v === 'intro') {
      const f = introOk(p); if (!f || !relSpend(p, 'intro')) return K.commit();
      setFlag(p, F.intro, 'intro'); X(true).intro[f] = p.pid;
      K.log(tx(STR.log.intro, { who, guild: D.ROUTES[f].short || f }), 'good'); return K.commit();
    }
    if (v === 'teach') {
      const tp = teachPick(p); if (!tp) return K.commit();
      if (!tp.id) { K.log(tx(STR.log.teachNone, { who }), ''); return K.commit(); }
      if (!relSpend(p, 'teach')) return K.commit();
      setFlag(p, F.taught, 'teach'); G.Craft.knownList(tp.sk).push(tp.id);
      const R = G.Craft.recipe(tp.sk, tp.id);
      K.log(tx(STR.log.teach, { who, name: R ? R.name : tp.id }), 'good'); return K.commit();
    }
  }

  // ================= 名牌、人情簿 =================
  function relMark(x) {
    const p = find(x); if (!p || !p.rl) return '';
    const ct = chouTier(p.rl[2]), t = famTier(p.rl[0]);
    const m = ct ? STR.mark[ct] : STR.mark[t]; return m ? '・' + m : '';
  }
  function relHtml() {
    if (!ok()) return '';
    const P = PPL(), list = Object.keys(P).map((k) => P[k]).filter((p) => p.rl).sort((a, b) => b.rl[0] - a.rl[0] || b.rl[3] - a.rl[3]);
    if (!list.length) return ''; // 還沒有人認得你：世間誌那一頁照舊
    let h = '<h3 data-testid="rel-head">' + STR.tab + '</h3><p class="sub">' + STR.head + '</p><div data-testid="rel-list">';
    const L = X().log, KS = ['fam', 'qing', 'chou'];
    list.forEach((p) => {
      const r = p.rl, ct = chouTier(r[2]), cr = X().credit[p.pid];
      const mine = L.filter((x) => x[1] === p.pid).slice(-5).reverse();
      h += '<details class="jrow" data-testid="rel-' + p.pid + '"><summary><b>' + esc(nameOf(p)) + '</b>' + (alive(p) ? '' : '<span class="sub">（' + D.NPC_STR.ev[p.status === 'dead' ? 'death' : 'migrate'] + '）</span>')
        + '　<span class="jade">' + STR.tier[famTier(r[0])] + ' ' + r[0] + '</span>　<span class="' + (r[1] < 0 ? 'red' : 'gold') + '">人情 ' + r[1] + '</span>'
        + (ct ? '　<span class="red">' + STR.chou[ct] + ' ' + r[2] + '</span>' : '') + (cr ? '　<span class="red">' + esc(tx(STR.debt, cr)) + '</span>' : '') + '</summary>'
        + (mine.length ? mine.map((x) => '<p class="sub">第 ' + x[0] + ' 日　' + esc(STR.why[x[4]] || x[4]) + '　' + STR.k[KS[x[2]]] + ' ' + (x[3] > 0 ? '+' : '−') + Math.abs(x[3]) + '</p>').join('') : '') + '</details>';
    });
    return h + '</div>';
  }

  const api = { rel, relAdd, relSpend, relSet: change, personal, relPrice, relNoSign, relRumor, relRumorUsed, relCredit, relCreditInfo, relBtn, relAct, relMark, relHtml, relTravel,
    voucher, famTier, chouTier, _rel: { X, daily, capCheck, checkInh, inform } };
  Object.assign(N, api);
  return api;
})();
