/* 《山海錄》玩家當首領：破曉百夫長、窯幫窯首（DEV-NPC-B3；依據 docs/specs/SPEC-NPC-B.md 第 7 節、5.2、6.3；Q1 甲）
 * 資料：js/npcb_data.js 的 D.LEAD（PLAYABLE、FEAT、SUP、POL、JOB、UNDER、TASKS…）與 D.LEAD_STR.p3。
 * 參選、揭曉接在 js/npcb2.js 的考績與推舉上（B2.p3 ＝ 本檔給的 score／holdScore／take／lose／canLead），不另寫一套：
 *   你自己報名＝換人事件的候選人 [0, 加分, 職位]（pid 0＝玩家），替你說話、送禮、拉票照 B2 加在同一格。
 * 你坐的位子：人事表 NP().seats[id].p ＝ 0（7.7）。npc.js 的名牌、世間誌用你的名字；基本換人率不套在你身上（seatRoll 找不到人就跳過）。
 * 存檔：S.world.np.lead.pl ＝ { seat, since, sup, pol, ore, dues, fund, job, task, visit, seen, skim, caught, buy, cut, chg, cand, evil, cool, held }；
 *   lead.kill ＝ { 職位: 你殺掉前任的日子 }（30 日內參選 −10）、lead.rk ＝ { 勢力: 升到核心那天 }、lead.ybj ＝ 近 30 日交窯幫差事的日子。
 *   S.world.fac.yaobang.leader ＝ 窯首的 pid（你是 0，空缺 null），換人時發 fac.leader（SPEC-EVT 7.3）。
 * 擲骰一律世界擲骰（K.wrnd，標籤 npcb3:*）。修正器：shop.sellMult（石記鐵鋪礦價，game.js）、route.jobW（派差事，route.js）、route.jobSilver（練兵、買軍需）。 */
'use strict';

window.SHL_NPCB3 = (function () {
  const G = window.SHL, D = window.SHL_DATA, TM = window.SHL_TIME, N = window.SHL_NPC, B2 = window.SHL_NPCB2, RT = window.SHL_ROUTE;
  if (!G || !N || !B2 || !RT || !D.LEAD || !D.LEAD.PLAYABLE) return null;
  const K = G._k, C = D.LEAD, SC = C.SCORE, SUP = C.SUP, STR = D.LEAD_STR.p3, SEATS = D.SEATS;
  const S = () => K.S;
  const ok = () => !!(S() && S().world && S().world.np && S().world.people);
  const NP = () => S().world.np;
  const PPL = () => S().world.people;
  const today = () => K.dayOf(S().t);
  const tx = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v && v[k] !== undefined ? v[k] : m));
  const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const wr = (tag, a, i) => K.wrnd('npcb3:' + tag, a | 0, i | 0);
  const X = (write) => B2.X(write);
  const PL = () => (ok() && NP().lead && NP().lead.pl) || null;
  const holds = (id) => { const p = PL(); return !!p && p.seat === id && !!NP().seats[id] && NP().seats[id].p === 0; };
  const seatOfF = (f) => Object.keys(C.PLAYABLE).find((id) => C.PLAYABLE[id].f === f && holds(id)) || null;
  const seasonIx = (d) => Math.floor((d - 1) / 30);
  const say = (t, cls) => { K.log(t, cls || ''); return t; };
  const FAV_ORDER = ['hate', 'cold', 'plain', 'known', 'kin', 'grace'];
  const meRec = (id) => ({ pid: 0, sur: K.fullName(), given: '', bio: [], status: 'player', seat: id }); // 給 npc.js 的 fill／chron：pid 0＝你

  // ================= 7.2 資格 =================
  function rankSince(f) { const L = ok() && NP().lead, m = RT.mem(f); return (L && L.rk && L.rk[f]) || (m ? m.since : today()); }
  const wantedTier = (j) => { const w = S().wanted && S().wanted[j]; return (w && w.tier) || 0; };
  function canLead(id) {
    const Q = C.PLAYABLE[id], lack = [], NE = STR.need; if (!Q || !ok()) return { ok: false, lack: [''] };
    const p = PL(), d = today(), f = Q.f;
    if (p && p.seat) lack.push(NE.seat);
    if (p && p.cool > d) lack.push(tx(NE.cool, { d: p.cool }));
    const rk = RT.rankOf(f), rn = RT.fname(f) + RT.rankName(f, Q.rank);
    if (rk < Q.rank) lack.push(tx(NE.rank, { rank: rn }));
    else if (d - rankSince(f) < Q.days) lack.push(tx(NE.days, { rank: rn, n: Q.days, have: d - rankSince(f) }));
    if (K.repOf(f) < Q.rep) lack.push(tx(NE.rep, { have: Math.floor(K.repOf(f)), n: Q.rep }));
    const kt = RT.karmaTier(); if ((Q.karma && !Q.karma.includes(kt)) || (Q.karmaNot && Q.karmaNot.includes(kt))) lack.push(NE.karma);
    if ((Q.wanted !== undefined && (wantedTier('wang') > Q.wanted || wantedTier('jun') > Q.wanted)) || (Q.wantedMax !== undefined && wantedTier('wang') > Q.wantedMax)) lack.push(NE.wanted);
    if (!Q.feat.some(([k, n]) => RT.tallyOf(k) >= n)) lack.push(NE.feat[id]);
    const F = window.SHL_FAVOR; if (F && Q.favor && FAV_ORDER.indexOf(F.tier(Q.favor[0])) < FAV_ORDER.indexOf(Q.favor[1])) lack.push(tx(NE.favor, { place: D.NODES[Q.favor[0]].name }));
    return { ok: !lack.length, lack };
  }

  // ================= 7.3 玩家的分數（不含介入與 U；介入加在候選人那一格，U 由 B2 擲） =================
  function featPts(id) {
    const F = C.FEAT[id], Q = C.PLAYABLE[id], rep = Math.min(F.rep[2], Math.max(0, (K.repOf(Q.f) - F.rep[0]) / F.rep[1]));
    if (id === 'seat_yb_head') {
      const L = NP().lead, d = today(), jobs = ((L && L.ybj) || []).filter((x) => d - x < F.jobs[0]).length;
      return Math.min(SC.featMax, rep + Math.min(F.jobs[1], jobs) + Math.min(F.vein[1], Math.max(0, RT.tallyOf('probe:vein') - F.vein[0])));
    }
    const FS = window.SHL_FEST, hist = FS && FS.FX ? FS.FX().hist || [] : [];
    const fest = hist.filter((h) => h[2] === 'duel' && F.fest[h[3]]).reduce((a, h) => Math.max(a, F.fest[h[3]]), 0);
    return Math.min(SC.featMax, rep + Math.min(F.top[1], RT.tallyOf('mil:top:dawn') * F.top[0]) + fest + Math.min(F.camp[1], RT.tallyOf('clear_camp') * F.camp[0]));
  }
  function relPts(id) {
    let n = 0;
    (C.REL_SEATS[id] || []).forEach((sid) => { const p = N.holderOf(sid); if (p && p.pid) n += SC.rel[N.rel(p).tier] || 0; });
    return Math.min(SC.relMax, n);
  }
  function score(id, d) {
    const L = NP().lead, k = L && L.kill && L.kill[id];
    return SC.player + featPts(id) + relPts(id) + (k !== undefined && (d === undefined ? today() : d) - k <= C.EVIL_DAYS ? SC.suspect : 0);
  }
  const holdScore = () => SUP.holderBase + Math.max(0, PL().sup) * SUP.holderMult;
  const temper = (id) => { const p = PL(); return p && id === 'seat_dy_recruit' && (p.pol === 'yan' || p.pol === 'kuan') ? p.pol : null; };
  const acting = (id) => holds(id) && today() - PL().seen >= SUP.away[0];

  // ================= 上任、失位 =================
  function syncFac() {
    const st = NP().seats.seat_yb_head; if (!st) return;
    const W = S().world, to = st.p === undefined ? null : st.p, cur = W.fac && W.fac.yaobang ? W.fac.yaobang.leader : undefined;
    if (cur === to) return;
    W.fac = W.fac || {}; W.fac.yaobang = W.fac.yaobang || {}; W.fac.yaobang.leader = to;
    if (cur !== undefined) TM.emit('fac.leader', { f: 'yaobang', from: cur, to, why: to === 0 ? 'player' : cur === 0 ? 'unseated' : 'replace' });
  }
  function take(id, h, d, why) {
    const s = SEATS[id], me = meRec(id);
    if (h) N._t.leave(s, h, 'replace', d, { to: wr('leave', d, h.pid) < C.UNSEATED.leave ? 'gone' : 'res', cause: why, next: me });
    else N._t.fill(s, d, me);
    const L = X(true); L.pl = L.pl || { cool: 0, held: [] };
    Object.assign(L.pl, { seat: id, since: d, sup: SUP.start, pol: id === 'seat_dy_recruit' ? 'drill' : null, ore: 'mid', dues: 'mid', fund: 'aid', job: null, task: null,
      visit: d, seen: d, skim: 0, caught: 0, buy: 0, cut: 0, chg: {}, cand: {}, evil: (L.pl && L.pl.evil) || null });
    underCands(d);
    K.log(tx(STR.take, { seat: STR.title[id] }), 'good');
    TM.emit('lead.take', { seat: id, why });
    syncFac();
  }
  // next：考績／推舉輸了，由勝出的人接（undefined＝照 5.3 補）；其他原因照 5.3 出缺（副手代理 → 補位）
  function lose(id, why, d, next) {
    if (!holds(id)) return;
    const s = SEATS[id], st = NP().seats[id], pl = PL();
    pl.seat = null; pl.cool = d + C.COOL; pl.task = null; pl.cand = {}; if (!pl.held.includes(id)) pl.held.push(id);
    N._t.chron(meRec(id), 'resign', d, { seat: id, cause: why });
    st.p = null; NP().stat.turnover[id] = (NP().stat.turnover[id] || 0) + 1;
    if (why === 'exam' || why === 'elect') N._t.fill(s, d, next); else N._t.vacate(s, 'migrate', d);
    K.log(tx(STR.lose, { seat: STR.title[id], why: STR.why[why] || why }), 'bad');
    TM.emit('lead.lose', { seat: id, why });
    syncFac();
  }
  // 7.6「立刻」的那幾條：退出或被除名、兇名、王法或軍規通緝到第 2 檔
  function guard() {
    const pl = PL(); if (!pl || !pl.seat) return;
    if (!holds(pl.seat)) { pl.seat = null; return; }
    const id = pl.seat, Q = C.PLAYABLE[id];
    if (RT.rankOf(Q.f) < Q.rank) return lose(id, 'lead_quit', today());
    if (RT.karmaTier() === 'xiong' || wantedTier('wang') >= 2 || wantedTier('jun') >= 2) return lose(id, 'lead_law', today());
  }

  // ================= 7.5 節奏：每 10 日、每季、長期不在 =================
  function fund(d, pl) {
    const F = C.FUND, n = F.seat_dy_recruit, s = S();
    if (pl.fund === 'skim') {
      s.silver += n; pl.skim++; say(tx(STR.skim, { n }), 'bad');
      if (wr('skim', d) < F.skimCatch) {
        pl.caught++; pl.sup += SUP.skim; say(STR.caught, 'bad');
        if (pl.caught >= F.skimFire) { const L = window.SHL_LAW; if (L) L.addW('jun', 'obstruct', { dw: F.fireW }); lose('seat_dy_recruit', 'lead_fired', d); }
      }
    } else if (pl.fund === 'buy') { pl.buy = d + C.EVERY - 1; say(STR.buy, 'good'); }
    else {
      const t = K.townOf(SEATS.seat_dy_recruit.town), take = t ? Math.max(0, Math.min(n, D.WORLD.F_CAP - t.F)) : 0;
      if (t) { t.F = K.r2(t.F + take); if (take) K.addRep('dawn', K.r2(take * D.WORLD.AID_REP_PER)); }
      say(tx(STR.aid, { n: take }), 'good');
    }
  }
  const duesKey = (pl, d) => (pl.cut >= d ? ({ high: 'mid', mid: 'low', low: 'low' })[pl.dues] : pl.dues);
  function tenDay(d, pl) {
    const id = pl.seat;
    if (pl.visit <= d - C.EVERY) { pl.sup += SUP.perVisit; say(tx(STR.visitMiss, { visit: STR.visit[id] }), 'bad'); }
    if (id === 'seat_dy_recruit') { fund(d, pl); if (!holds(id)) return; }
    else { const k = duesKey(pl, d), n = C.DUES[k]; S().silver += n; pl.sup += C.DUES_SUP[k] + C.ORE_SUP[pl.ore]; say(tx(STR.dues, { n }), 'good'); }
    const bad = (pl.evil !== null && pl.evil !== undefined && d - pl.evil <= C.EVIL_DAYS) || pl.caught > 0; // 7.6 被揭發：30 日內被看見的惡事，或私吞被查到
    if (bad && wr('expose', d) < SUP.exposeP) { say(STR.expose, 'bad'); lose(id, 'lead_exposed', d); }
  }
  function newTask(d, pl) {
    const L = C.TASKS[pl.seat], t = L[Math.floor(wr('task', d) * L.length)];
    pl.task = { id: t, from: d, due: d + (t === 'line' ? 29 : C.TASK_DAYS - 1), done: false }; // 守線徵召等下一次獸潮：給整季
    say(tx(STR.taskHead, { name: STR.task[t], d: pl.task.due }), 'bad');
    const DY = window.SHL_DYN;
    if (t === 'tax' && DY && DY.startEv && DY.EVDEF.fac_kiln_tax && !DY.townEvents('huiyao').some((e) => e.key === 'fac_kiln_tax')) DY.startEv('fac_kiln_tax', 'huiyao', d); // F1 是既有的動態事件：沒有就開一件
  }
  function taskMiss(d, pl) {
    const T = pl.task; pl.task = null;
    if (T.id === 'line' && !T.tide) return; // 整季沒有獸潮：不算你的
    pl.sup += SUP.task; say(tx(STR.taskMiss, { name: STR.task[T.id] }), 'bad');
    if (T.id === 'cave' && window.SHL_FAVOR) window.SHL_FAVOR.add('huiyao', C.TASK.caveFavor, 'lead');
  }
  function lineCheck(pl) {
    const T = pl.task, ln = RT.mil && RT.mil.X().line; if (!T || T.done || T.id !== 'line' || !ln || ln.start < T.from) return;
    T.tide = true; if (ln.state !== 'call') { T.done = true; say(STR.taskDone, 'good'); }
  }
  // 用人：下屬位出缺時，候選＝居民池抽 2 位（不夠就從潛在居民實體化）＋你舉薦過的；名單過 pickable('appoint')
  function underCands(d) {
    const pl = PL(); if (!pl || !pl.seat) return;
    (C.UNDER[pl.seat] || []).forEach((sid) => {
      const st = NP().seats[sid]; if (!st || st.p !== null) { delete pl.cand[sid]; return; }
      if (pl.cand[sid]) return;
      const town = SEATS[sid].town, P = PPL();
      const pool = Object.keys(P).map((k) => P[k]).filter((q) => q.status === 'res' && q.town === town && !q.rec && !N.isKid(q));
      pool.sort((a, b) => wr('cand:' + sid, d, a.pid) - wr('cand:' + sid, d, b.pid));
      const out = pool.slice(0, C.CANDS);
      for (let i = 0; out.length < C.CANDS && i < 4; i++) { const q = N._t.materialize(town); if (q && !N.isKid(q)) out.push(q); }
      pl.cand[sid] = out.map((q) => q.pid);
    });
  }
  function candList(sid) {
    const pl = PL(), town = SEATS[sid].town, P = PPL(), ids = (pl.cand && pl.cand[sid]) || [];
    const recs = Object.keys(P).map((k) => P[k]).filter((q) => q.rec && q.status === 'res' && q.town === town);
    return N.pickable('appoint', ids.map((pid) => P[pid]).filter((q) => q && q.status === 'res').concat(recs));
  }
  function newDay(d) {
    if (!ok()) return;
    syncFac(); guard();
    const pl = PL(); if (!pl || !pl.seat) return;
    const id = pl.seat, away = d - pl.seen;
    if (away >= SUP.away[1]) return lose(id, 'lead_away', d);
    if (away === SUP.away[0]) say(tx(STR.actingLog, { town: D.NODES[SEATS[id].town].name, seat: STR.title[id] }), 'bad');
    lineCheck(pl);
    if (pl.task && !pl.task.done && d > pl.task.due) taskMiss(d, pl);
    else if (pl.task && pl.task.done && d > pl.task.due) pl.task = null;
    if ((d - 1) % 30 === 0 && d > pl.since) newTask(d, pl);
    if (d > pl.since && (d - pl.since) % C.EVERY === 0) { tenDay(d, pl); if (!holds(id)) return; }
    if (pl.sup < SUP.floor) return lose(id, 'lead_sup', d);
    underCands(d);
  }
  TM.on('time.newDay', (e) => newDay(e.day));
  TM.on('time.hour', () => {
    const pl = ok() && PL(); if (!pl || !pl.seat) return;
    if (S().loc === SEATS[pl.seat].town) pl.seen = today();
    lineCheck(pl); guard();
  });
  TM.on('route.leave', () => { if (ok()) guard(); });
  TM.on('route.rank', (e) => {
    if (!ok() || !Object.keys(C.PLAYABLE).some((id) => C.PLAYABLE[id].f === e.f && C.PLAYABLE[id].rank === e.rank)) return;
    const L = X(true); (L.rk = L.rk || {})[e.f] = today();
  });
  TM.on('route.jobDone', (e) => {
    if (!ok() || !e || e.f !== 'yaobang') return;
    const L = X(true), d = today(); L.ybj = (L.ybj || []).filter((x) => d - x < C.FEAT.seat_yb_head.jobs[0]).concat([d]);
  });
  TM.on('npc.death', (e) => { if (ok() && e && e.by === 'player' && C.PLAYABLE[e.seat]) { const L = X(true); (L.kill = L.kill || {})[e.seat] = e.day; } });
  TM.on('law.deed', (e) => {
    if (!ok() || !e) return;
    if (e.id === 'clear_camp') RT.tally('clear_camp'); // 7.2 百夫長的功績「剿匪 1 次」
    const Dd = D.LAW.DEEDS[e.id], pl = PL();
    if (pl && e.seen && Dd && Dd.cls === 'evil') pl.evil = today();
  });
  // F1 窯稅之爭：窯首的事務「窯稅之爭」照 F1 選邊；替窯幫瞞報算站窯幫這邊（支持度 +5）
  const DY = window.SHL_DYN, F1 = DY && DY.EVDEF && DY.EVDEF.fac_kiln_tax;
  if (F1) {
    const base = F1.choose;
    F1.choose = (e, k) => {
      const r = base(e, k), pl = PL();
      if (r !== null && !(r && r.fail) && pl && pl.seat === 'seat_yb_head' && pl.task && pl.task.id === 'tax' && !pl.task.done) { pl.task.done = true; if (k === 'hide') pl.sup += SUP.taxSide; K.log(STR.taskDone, 'good'); }
      return r;
    };
  }

  // ================= 修正器 =================
  // 6.3／7.4 窯首 → 石記鐵鋪礦石收購價：NPC 窯首看性情（貪 ×0.95、廉 ×1.05），玩家窯首看定價（壓價／照常／抬價）
  TM.mod('shop.sellMult', (c) => {
    const fx = C.FX.seat_yb_head; if (!ok() || !c || c.bid !== fx.ore || D.ITEM_CLASS[c.k] !== 'ore') return 1;
    const L = B2.leadOf('seat_yb_head'); if (!L) return 1;
    if (L.player) return C.ORE[PL().ore] || 1;
    const f = L.temper && fx[L.temper]; return (f && f.ore) || 1;
  });
  TM.mod('route.jobW', (c) => {
    const id = c && seatOfF(c.f), J = id && C.JOB[id], pl = PL();
    return J && pl.job && (!J.entry || c.entry === J.entry) && c.tpl[J.key] === pl.job ? C.JOB_W : 1;
  });
  TM.mod('route.jobSilver', (c) => {
    if (!c || c.f !== 'dawn' || !holds('seat_dy_recruit')) return 1;
    const pl = PL(); return (pl.pol === 'drill' ? C.DRILL : 1) * (pl.buy >= today() ? C.FUND.buy : 1);
  });
  RT.seatHook((f) => { const id = ok() && seatOfF(f); return id ? STR.title[id] : null; });
  const baseEpi = RT.epitaph;
  RT.epitaph = () => { const r = baseEpi(), pl = PL(); if (pl && pl.held && pl.held.length) r.held = tx(STR.held, { list: pl.held.map((id) => RT.fname(C.PLAYABLE[id].f) + STR.title[id]).join('、') }); return r; };

  // ================= 首領頁（從行會總覽或從軍頁「首領事務」進來） =================
  function visit() {
    const pl = PL(), id = pl.seat, Q = C.PLAYABLE[id], d = today();
    if (RT.hereEntry(Q.f) !== Q.at) return RT.say(tx(STR.visitNo, { at: RT.entryName(Q.at), visit: STR.visit[id] }), 'bad');
    K.passTime(C.VISIT_H, { exposure: 'town' }); if (S().dead) return false;
    pl.visit = today(); pl.seen = today();
    if (id !== 'seat_dy_recruit') return RT.say(STR.talked, 'good');
    if (RT.mil.X().f === 'dawn') RT.mil.X(true).missed = 0; // 點兵就是百夫長的當值（取代什長每 3 日點卯）
    const L = muster();
    return RT.say(L.length ? tx(STR.mustered, { list: L.map((p) => N.callName(p)).join('、') }) : STR.musterNone, 'good');
  }
  // 點兵的名冊：破曉各位現任、新兵、傷兵（名單過 pickable('muster')；孩童不在上面）
  function muster() {
    const out = [];
    C.REL_SEATS.seat_dy_recruit.concat(['seat_px_recruit', 'seat_px_wounded']).forEach((sid) => { const p = N.holderOf(sid); if (p && p.pid && !out.includes(p)) out.push(p); });
    return N.pickable('muster', out);
  }
  function setOpt(k, v) {
    const pl = PL(), id = pl.seat, d = today();
    const allowed = { pol: C.POL[id], ore: id === 'seat_yb_head' && Object.keys(C.ORE), dues: id === 'seat_yb_head' && Object.keys(C.DUES), job: C.JOB[id] && C.JOB[id].opts, fund: id === 'seat_dy_recruit' && Object.keys(STR.fund) }[k];
    if (!allowed || !allowed.includes(v)) return false;
    if (k !== 'fund') { if (pl.chg[k] === seasonIx(d)) return RT.say(STR.once, 'bad'); pl.chg[k] = seasonIx(d); }
    pl[k] = v;
    const name = k === 'job' ? (STR.op[v] || D.ITEMS[v].name) : STR[k][v];
    return RT.say(tx(STR.set, { head: STR[k + 'Head'], v: name }), 'good');
  }
  function taskAct(k) {
    const pl = PL(), T = pl.task, s = S(), TK = C.TASK; if (!T || T.done) return false;
    const fin = (t) => { T.done = true; return RT.say(t || STR.tOk, 'good'); };
    const pay = (n) => { if (s.silver < n) return RT.say('銀兩不足。', 'bad'); s.silver -= n; return fin(); };
    if (T.id === 'pay' && k === 'pay') return pay(TK.pay);
    if (T.id === 'pay' && k === 'speak') { const p = N.holderOf('seat_px_drill'); if (!p || !N.relSpend(p, 'speak', 1)) return RT.say('教頭不欠你人情。', 'bad'); return fin(); }
    if (T.id === 'desert' && k === 'escort') { K.passTime(TK.desertH, { exposure: 'outdoor' }); return s.dead ? false : fin(); }
    if (T.id === 'desert' && k === 'release') { K.addRep('dawn', TK.desertRep); return fin(); }
    if (T.id === 'cave' && k === 'dig') { K.passTime(TK.caveH, { exposure: 'outdoor', fat: K.gatherFat('ore') * TK.caveH }); return s.dead ? false : fin(); }
    if (T.id === 'cave' && k === 'hire') return pay(TK.cavePay);
    if (T.id === 'wage' && k === 'wagePay') return pay(TK.wage);
    if (T.id === 'wage' && k === 'cut') { pl.cut = today() + TK.wageCut - 1; return fin(); }
    return false;
  }
  const TASK_ACTS = { pay: ['pay', 'speak'], desert: ['escort', 'release'], cave: ['dig', 'hire'], wage: ['wagePay', 'cut'], line: [], tax: [] };
  function appoint(sid, pid) {
    const pl = PL(), q = PPL()[pid], st = NP().seats[sid];
    if (!(C.UNDER[pl.seat] || []).includes(sid) || !st || st.p !== null || !q || !candList(sid).includes(q)) return false;
    N._t.fill(SEATS[sid], today(), q); delete pl.cand[sid];
    return RT.say(tx(STR.picked, { who: q.sur + q.given, seat: SEATS[sid].title }), 'good');
  }
  function act(arg) {
    if (!PL() || !PL().seat) return false;
    const [a, b, c] = String(arg).split(':');
    const r = a === 'visit' ? visit() : a === 'task' ? taskAct(b) : a === 'pick' ? appoint(b, +c) : setOpt(a, b);
    return r === false ? K.emit() : RT.done();
  }
  const bt = (v, label, note, on, off) => '<button class="evopt' + (off ? ' dis' : '') + (on ? ' on' : '') + '" ' + (off ? 'disabled ' : '') + 'data-a="route" data-v="vx:' + v + '" data-testid="b3-' + v.replace(/:/g, '-') + '">' + esc(label) + '<span>' + esc(note || '') + '</span></button>';
  const row = (head, k, opts, names) => { const pl = PL(), lock = pl.chg[k] === seasonIx(today()); return '<h3>' + esc(head) + '</h3><div class="rtacts">' + opts.map((v) => bt(k + ':' + v, names(v) + (pl[k] === v ? '（現行）' : ''), '', pl[k] === v, lock && k !== 'fund' && pl[k] !== v)).join('') + '</div>'; };
  function pageHtml() {
    const pl = PL(); if (!pl || !pl.seat) return '<p class="sub">—</p>';
    const id = pl.seat, Q = C.PLAYABLE[id], d = today();
    let h = '<p class="rtyou" data-testid="b3-sup">' + esc(tx(STR.sup, { sup: Math.round(pl.sup) })) + '・' + esc(tx(STR.since, { d: pl.since })) + '・' + esc(tx(STR.nextVisit, { visit: STR.visit[id], d: pl.visit + C.EVERY })) + '</p>';
    if (acting(id)) h += '<p class="rtmsg bad">' + esc(STR.acting) + '</p>';
    h += '<div class="rtacts">' + bt('visit', tx(STR.visitBtn, { visit: STR.visit[id] }), RT.hereEntry(Q.f) === Q.at ? '' : tx(STR.visitNo, { at: RT.entryName(Q.at), visit: STR.visit[id] }), false, RT.hereEntry(Q.f) !== Q.at) + '</div>';
    const T = pl.task;
    if (T) {
      h += '<h3>' + esc(tx(STR.taskHead, { name: STR.task[T.id], d: T.due })) + '</h3><div class="rtacts">';
      if (T.done) h += '<p class="sub">' + esc(STR.taskDone) + '</p>';
      else if (T.id === 'line' || T.id === 'tax') h += '<p class="sub">' + esc(T.id === 'line' ? STR.lineNote : STR.taxNote) + '</p>';
      else h += TASK_ACTS[T.id].map((k) => bt('task:' + k, STR.tAct[k], '')).join('');
      h += '</div>';
    }
    if (C.POL[id]) h += row(STR.polHead, 'pol', C.POL[id], (v) => STR.pol[v]);
    if (id === 'seat_yb_head') { h += row(STR.oreHead, 'ore', Object.keys(C.ORE), (v) => STR.ore[v] + ' ×' + C.ORE[v]); h += row(STR.duesHead, 'dues', Object.keys(C.DUES), (v) => STR.dues[v] + ' ' + C.DUES[v] + ' 兩'); }
    if (C.JOB[id]) h += row(STR.jobHead, 'job', C.JOB[id].opts, (v) => STR.op[v] || D.ITEMS[v].name);
    if (id === 'seat_dy_recruit') h += row(STR.fundHead, 'fund', Object.keys(STR.fund), (v) => STR.fund[v]);
    (C.UNDER[id] || []).forEach((sid) => {
      const st = NP().seats[sid]; if (!st || st.p !== null) return;
      const L = candList(sid); if (!L.length) return;
      h += '<h3>' + esc(tx(STR.under, { seat: SEATS[sid].title })) + '</h3><div class="rtacts">' + L.map((q) => bt('pick:' + sid + ':' + q.pid, tx(STR.pick, { who: q.sur + q.given }), N.ageOf(q) + ' 歲')).join('') + '</div>';
    });
    return h;
  }
  RT.view('npcb3', { f: 'dawn', title: (f) => tx(STR.view, { seat: STR.title[seatOfF(f)] || '' }), html: () => pageHtml(), act });
  ['dawn', 'yaobang'].forEach((f) => RT.action('npcb3_' + f, {
    f, where: 'entry', show: () => ok() && !!seatOfF(f), label: () => STR.btn,
    note: () => { const pl = PL(); return pl && pl.seat ? tx(STR.btnSub, { sup: Math.round(pl.sup), visit: STR.visit[pl.seat], d: pl.visit + C.EVERY }) : ''; },
    run: () => RT.openView('npcb3'),
  }));

  const api = { holds, canLead, score, holdScore, take, lose, temper, acting, featPts, relPts, candList, muster, visit, setOpt, taskAct, appoint, newDay, pageHtml, syncFac, PL };
  B2.p3 = api;
  return api;
})();
