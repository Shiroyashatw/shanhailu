/* 《山海錄》介入與換人事件（DEV-NPC-B2；依據 docs/specs/SPEC-NPC-B.md 第 4、5、6 節；Q1–Q8 取甲）
 * 資料：js/npcb_data.js 的 D.LEAD、D.LEAD_STR、D.NIGHT_OPTS（夜裡上門的選項，別的檔 push 一筆就會出現）、職位的 up／lead／exam 欄。
 * 四個介入（都先過 SHL_NPC.canTarget）：
 *   夜裡上門（22:00–04:59 在他的建築；選項清單 D.NIGHT_OPTS，本檔只做「下手」）、告發（在上級的建築，要先知道把柄）、
 *   送禮（他的建築營業時；小禮、大禮）、舉薦（他的職位出缺或代理時在那個建築；換人事件準備期在揭曉的建築）。
 * 把柄：只有性情「貪」的人有；同僚說溜嘴（跟他的同僚到熟人那天）、鴉巢打聽、偷他的店時拿到帳冊。
 * 性情：由臉種子算、不存檔（6.2）。首領位的城況回饋走 DYN.offHooks（自動套 OFF_CAP）（窯首的礦價修正器歸 B3）。
 * 考績與窯首推舉：D.CAL_EVENTS 的 npcb_*（揭曉 12:00，聽 cal.event）；D−30 告示（日誌＋委託板置頂，包 SHL_EVT.boardHtml）。
 * 擲骰一律世界擲骰（K.wrnd，標籤 npcb2:*），不動 S.rng。狀態放 S.world.np.lead（第一次寫入時才建）。
 * 按鈕：建築標頭的「打點 n」（包 SHL_DYNUI.bldBtn）打開事件面板（S.event.ext＝npcb2），不改 ui.js。 */
'use strict';

window.SHL_NPCB2 = (function () {
  const G = window.SHL, D = window.SHL_DATA, TM = window.SHL_TIME, N = window.SHL_NPC;
  if (!G || !N || !D.LEAD || !N.relSet) return null;
  const K = G._k, C = D.LEAD, STR = D.LEAD_STR, SEATS = D.SEATS, R = D.REL, DYN = window.SHL_DYN;
  const LIVE = { on: 1, acting: 1, res: 1 };
  const S = () => K.S;
  const ok = () => !!(S() && S().world && S().world.np && S().world.people);
  const NP = () => S().world.np;
  const PPL = () => S().world.people;
  const today = () => K.dayOf(S().t);
  const tx = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v && v[k] !== undefined ? v[k] : m));
  const full = (p) => p.sur + p.given;
  const alive = (p) => !!p && !!LIVE[p.status];
  const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const wr = (tag, a, i) => K.wrnd('npcb2:' + tag, a | 0, i | 0);
  const LAW = () => window.SHL_LAW;
  const holder = (id) => (ok() && NP().seats[id] ? N._t.seatHolder(id) : null);
  const find = (x) => (!ok() ? null : typeof x === 'number' ? PPL()[x] || null : typeof x === 'object' ? x : N.holderOf(x));
  const seatOfP = (p) => (p && p.seat ? SEATS[p.seat] : null);
  const nameOf = (p) => { const s = seatOfP(p); return (s ? s.title + '　' : '') + full(p); };
  const dirt = (p) => !!(p && p.rl && (p.rl[4] & R.FLAG.dirt));
  function X(write) {
    const np = NP(); if (!np.lead) { if (!write) return { ev: {}, gift: {}, mail: [], crow: {} }; np.lead = { ev: {}, gift: {}, mail: [], crow: {} }; }
    return np.lead;
  }
  const say = (t, cls) => { K.log(t, cls || ''); return t; };
  const favor = (place, n, why) => { const F = window.SHL_FAVOR; if (F && F.add) F.add(place, n, why); };

  // ================= 性情（6.2）：臉種子 × 2654435761 取 32 位，依權重抽；不存檔 =================
  function temper(x) {
    const p = find(x); if (!p) return null;
    const dawn = seatOfP(p) && seatOfP(p).faction === 'dawn';
    const ws = C.TEMPERS.map((t) => [t, ((p.traits || []).some((tr) => C.TEMPER_TRAIT[tr] === t) ? C.TEMPER_TRAIT_MULT : 1) * (dawn ? C.TEMPER_DAWN[t] : 1)]);
    const u = (Math.imul(p.face | 0, 2654435761 | 0) >>> 0) / 4294967296;
    return N._t.pickW(ws, u);
  }
  function leadOf(id) {
    if (!ok() || !NP().seats[id]) return null;
    const st = NP().seats[id], p = PPL()[st.p], P3 = api.p3;
    if (st.p === 0 && P3) return { p: null, temper: P3.temper(id), acting: P3.acting(id), vacant: false, player: true }; // DEV-NPC-B3：玩家坐的位子，性情換成你的政策
    return { p: alive(p) && !st.act ? p : null, temper: alive(p) && !st.act ? temper(p) : null, acting: !!st.act, vacant: !st.p, player: false };
  }

  // ================= 6.3 首領位 → 城況（只登記 offHooks，不改 dyn.js） =================
  // cityFx(false)：測試要驗 SPEC-01／SPEC-DYN 的固定點時關掉（同 _debug.dyn(false)，不存檔）
  let cityOn = true;
  if (DYN && DYN.offHooks) DYN.offHooks.push((d, add) => {
    if (!ok() || !cityOn) return;
    C.LEADS.forEach((id) => {
      const L = leadOf(id), s = SEATS[id]; if (!L) return;
      if (L.player ? L.acting : !L.p) { add({ town: s.town, O: C.VACANT.O }); return; }
      const fx = C.FX[id], f = fx && fx.town && fx[L.temper];
      if (f) add({ town: fx.town, P: f.P || 0, O: f.O || 0, tax: f.tax || 0 });
    });
  });
  // 窯首 → 石記鐵鋪礦價（D.LEAD.FX.seat_yb_head）：修正器在 game.js 的收購價，分包表歸 DEV-NPC-B3，這一包只給 leadOf

  // ================= 4.2 夜裡上門 =================
  const nightOn = () => { const m = TM.minOfDay(S().t); return m >= C.NIGHT[0] || m < C.NIGHT[1]; };
  function nightHere(bid) {
    const B = D.BUILDINGS[bid], s = SEATS[D.SEAT_OF[B.npc]], P = C.PRESENT;
    const dep = s && s.deputy && holder(s.deputy);
    const v = !TM.hoursOf(B) ? P.allDay : dep && dep.status === 'on' ? P.deputy : P.shut;
    return wr('night:' + bid, today()) < v;
  }
  const nightTarget = (B) => { const s = B && B.npc && SEATS[D.SEAT_OF[B.npc]]; const p = s && !s.fixed && s.tier !== 'street' ? N.holderOf(B.npc) : null; return alive(p) ? p : null; };
  function nightOpts(p) { return (D.NIGHT_OPTS || []).filter((o) => N.canTarget(o.act, p).ok); }
  function night(id) {
    const s = S(), bid = s.townTab, B = D.BUILDINGS[bid], p = nightTarget(B);
    const o = p && nightOn() && nightOpts(p).find((x) => x.id === id); if (!o) return '';
    return o.run(p, B, nightHere(bid), bid);
  }
  D.ENEMIES.npc_guard = Object.assign({}, D.ENEMIES.patrol || D.ENEMIES.deserter, { law: undefined, silver: undefined, drop: undefined });
  D.ENEMIES.npc_home = Object.assign({}, D.ENEMIES.deserter, { name: '屋主', silver: undefined, drop: undefined });
  function nightKill(p, B, here, bid) {
    if (!here) { K.passTime(0.5, { exposure: 'town' }); return say(tx(STR.nightNo, { who: full(p) }), 'bad'); }
    const s = seatOfP(p), guard = s.faction === 'dawn' || s.faction === 'baihu' || s.id === 'seat_dy_gate';
    S().event = null; // 從「動靜」面板進來：先收掉面板，戰後回到鎮上
    K.startCombat([guard ? 'npc_guard' : 'npc_home'], { type: 'event', ext: 'npcb2', pid: p.pid, bid: bid || S().townTab, node: S().loc });
    if (S().combat) S().combat.enemies[0].name = full(p);
    return '';
  }
  function killDone(p, ctx) {
    const L = LAW(), off = C.OFFICIAL.includes(p.seat);
    const det = !!L && wr('kill', S().t, p.pid) < L.pDetect({ loc: ctx.node });
    K.log(det ? STR.nightSeen : STR.nightUnseen, det ? 'bad' : '');
    if (L) { const r = L.act('kill_innocent', { victim: ['post'], seen: det, detected: det, loc: ctx.node, bld: ctx.bid }); if (det && off && r && (r.jur === 'wang' || r.jur === 'jun')) L.addW(r.jur, 'kill_officer', {}); }
    K.log(tx(STR.nightKill, { who: nameOf(p) }), 'bad');
    N.kill(p.pid, { cause: 'player', by: 'player' });
  }
  function hurtDone(p, ctx) {
    const L = LAW(), off = C.OFFICIAL.includes(p.seat);
    if (L) L.act('assault', { victim: off ? ['post', 'guard'] : ['post'], seen: true, detected: true, loc: ctx.node, bld: ctx.bid });
    N.relSet(p, (r) => { r[2] = Math.max(r[2], R.BAD.hurt); r[0] = 0; }, 'hurt');
    K.log(tx(STR.nightHurt, { who: nameOf(p) }), 'bad');
  }
  const EXT = {
    combatEnd(ctx, how) {
      const p = PPL()[ctx.pid];
      if (alive(p)) { if (how === 'win') killDone(p, ctx); else if (!S().dead) hurtDone(p, ctx); }
      if (!S().dead && !S().case) K.enterNode(ctx.node);
    },
  };
  K.ext('npcb2', EXT);
  // 「打點」面板（S.event.ext＝npcb2，畫法沿用 ui.js 的事件面板）：選項是 acts(bid) 的每一項
  EXT.choose = (k, ev) => { const a = acts(ev.bid).find((x) => x.k === k); if (!a || a.off) return; const r = a.run(); if (S().event === ev) { ev.result = r || '好。'; ev.dyn.opts = []; } };
  EXT.done = (ev) => { const s = S(); if (s.dead || s.combat) return; s.scene = 'town'; s.townTab = ev.bid; };
  function open() {
    const s = S(), bid = s.townTab, L = bid ? acts(bid) : []; if (!L.length) return false;
    s.event = { id: 'npcb2', ext: 'npcb2', bid, dest: s.loc, result: null, dyn: { title: STR.panel + '・' + D.BUILDINGS[bid].name, text: STR.panelText, opts: L.map((a) => ({ k: a.k, label: esc(a.label), note: esc(a.note), off: a.off })) } };
    s.scene = 'event'; return true;
  }

  // ================= 4.4 送禮 =================
  const isOfficial = (p) => C.OFFICIAL.includes(p.seat);
  function giftOk(bid, p) { return !!p && alive(p) && G.isOpen(bid) && !!seatOfP(p) && seatOfP(p).tier !== 'street' && N.rel(p).chou < 3 && N.canTarget('bribe', p).ok; }
  const bigCost = (p) => C.GIFT.big[(seatOfP(p) || {}).tier] || C.GIFT.big.field;
  function gift(kind) {
    const s = S(), bid = s.townTab, B = D.BUILDINGS[bid], p = B && N.holderOf(B.npc); if (!giftOk(bid, p)) return '';
    const who = nameOf(p), Gf = C.GIFT;
    if (kind === 'small') {
      const last = X().gift[p.pid]; if (last !== undefined && today() - last < Gf.smallGap) return say(STR.gift.gap, 'bad');
      if (s.silver < Gf.small) return say('銀兩不足。', 'bad');
      s.silver -= Gf.small; X(true).gift[p.pid] = today(); N.bribe(p.pid);
      N.relAdd(p, 'fam', Gf.smallFam, 'gift', { big: true, quiet: true }); return say(tx(STR.gift.smallOk, { who }), 'good');
    }
    const bk = 'b' + p.pid, lb = X().gift[bk]; if (lb !== undefined && today() - lb < Gf.bigGap) return say(STR.gift.gap, 'bad'); // 九 20：大禮同一人十日一次（收不收都算）
    const n = bigCost(p); if (s.silver < n) return say('銀兩不足。', 'bad');
    X(true).gift[bk] = today();
    const t = temper(p);
    if (wr('gift', s.t, p.pid) < Gf.p[t]) {
      s.silver -= n; N.bribe(p.pid); N.relAdd(p, 'qing', 1, 'gift');
      if (isOfficial(p) && wr('giftSeen', s.t, p.pid) < Gf.seen) { favor(B.place, -1, 'gift'); K.log(STR.gift.seen, 'bad'); }
      return say(tx(STR.gift.bigOk, { who }), 'good');
    }
    if (t !== 'lian') { N.relAdd(p, 'fam', Gf.yanFam, 'giftRefused'); return say(tx(STR.gift.yanNo, { who }), 'bad'); }
    N.relAdd(p, 'chou', R.BAD.giftRefused, 'giftRefused');
    if (wr('giftReport', s.t, p.pid) < Gf.report && LAW()) { LAW().addW('wang', 'obstruct', {}); K.log(tx(STR.gift.report, { who }), 'bad'); }
    return say(tx(STR.gift.lianNo, { who }), 'bad');
  }

  // ================= 4.3 揭發 =================
  // 同僚說溜嘴：跟某人到熟人那一天，他的同僚（同一建築、同一勢力、副手）裡有貪的，你就知道了（一次說一個）
  TM.on('npc.rel', (e) => {
    if (!e || e.k !== 'fam' || e.from >= R.TIERS.known || e.to < R.TIERS.known || !ok()) return;
    const p = PPL()[e.pid], s = seatOfP(p); if (!alive(p) || !s) return;
    const id = Object.keys(NP().seats).find((x) => {
      const o = SEATS[x], q = holder(x);
      if (!o || x === s.id || !alive(q) || q === p || dirt(q) || temper(q) !== 'tan' || !N.canTarget('expose', q).ok) return false;
      return (o.bld && o.bld === s.bld) || (o.faction && o.faction === s.faction) || s.deputy === x || o.deputy === s.id;
    });
    if (!id) return;
    const q = holder(id); setDirt(q); K.log(tx(STR.dirt.colleague, { who: full(p), them: nameOf(q) }), 'good');
  });
  function setDirt(q) { N.relSet(q, (r) => { r[4] |= R.FLAG.dirt; }, 'dirt', { quiet: true }); }
  // 帳冊：偷貪的人的店得手時 20%
  TM.on('black.steal', (e) => {
    if (!e || !e.ok || !e.bid || !ok()) return;
    const B = D.BUILDINGS[e.bid], p = B && B.npc && N.holderOf(B.npc); if (!alive(p) || temper(p) !== 'tan' || wr('ledger', S().t, p.pid) >= C.LEDGER_P) return;
    K.addItem({ k: 'ledger', n: 1, mark: { o: B.faction === 'star' ? 'star' : 'guan', day: TM.wdayOf(S().t), c: 'steal', pid: p.pid } }); // 記號多記是誰的帳
    setDirt(p); K.log(tx(STR.dirt.ledger, { them: nameOf(p) }), 'good');
  });
  const ledgerAt = (pid) => S().pack.findIndex((it) => it && it.k === 'ledger' && it.mark && it.mark.pid === pid);
  // 這棟建築能告誰：上級是這棟（天星關市大掌櫃：任一天星店寄信）
  function accusable(bid) {
    const B = D.BUILDINGS[bid], self = N.holderOf(B.npc), out = [];
    if (S().karma && S().karma.tier === 'xiong') return out;
    Object.keys(NP().seats).forEach((id) => {
      const s = SEATS[id]; if (!s || !s.up || !(s.up === bid || (s.up === 'mail:star' && B.faction === 'star'))) return;
      const p = holder(id); if (!alive(p) || p === self || !dirt(p) || X().mail.some((m) => m.pid === p.pid)) return;
      out.push(p);
    });
    return N.pickable('expose', out);
  }
  function exposeP(p) {
    const E = C.EXPOSE, s = seatOfP(p), up = s.up === 'mail:star' ? null : D.BUILDINGS[s.up], uh = up && N.holderOf(up.npc), st = NP().seats[s.id];
    let v = E.base;
    if (uh && N.rel(uh).fam >= R.TIERS.known && !N.rel(uh).chou) v += E.known;
    if (up && up.faction && K.repOf(up.faction) >= E.rep[0]) v += E.rep[1];
    if (ledgerAt(p.pid) >= 0) v += E.ledger;
    if (st && today() - st.since >= E.long[0]) v += E.long[1];
    return clamp(v, E.lo, E.hi);
  }
  function kinOf(p) { const P = PPL(), out = []; for (const id in P) { const q = P[id]; if (alive(q) && q !== p && (q.kin === p.pid || q.pid === p.kin)) out.push(q); } return out; }
  function exposeRun(p, pr) {
    const E = C.EXPOSE, L = LAW(), s = seatOfP(p), up = s.up === 'mail:star' ? null : D.BUILDINGS[s.up], uh = up && N.holderOf(up.npc), who = nameOf(p), place = s.place;
    const i = ledgerAt(p.pid); if (i >= 0) S().pack[i] = null;
    if (wr('expose', S().t, p.pid) < pr) {
      const to = wr('exposeTo', S().t, p.pid) < E.jail ? 'jail' : 'wanted';
      N.relSet(p, (r) => { r[2] += R.BAD.exposed; r[0] = 0; }, 'exposed');
      kinOf(p).forEach((q) => N.relAdd(q, 'chou', E.kin, 'exposed'));
      N.expose(p.pid, to, 'player');
      if (L) L.act('expose_post', { seen: true });
      favor(place, E.favor, 'expose');
      K.log(tx(STR.expose.ok, { who, to: STR.expose.to[to] }), 'good');
      return true;
    }
    N.relSet(p, (r) => { r[2] += R.BAD.exposed + R.BAD.exposeFail; r[0] = 0; }, 'exposeFail');
    if (uh) N.relAdd(uh, 'fam', E.failFam, 'exposeFail');
    K.log(tx(STR.expose.fail, { who }), 'bad');
    if (L && wr('bite', S().t, p.pid) < E.bite) { L.addW('wang', 'obstruct', {}); K.log(tx(STR.expose.bite, { who: full(p) }), 'bad'); }
    return false;
  }
  function expose(pid) {
    const s0 = S(), bid = s0.townTab, p = PPL()[pid]; if (!bid || !p || !accusable(bid).includes(p)) return '';
    if (seatOfP(p).up === 'mail:star') { X(true).mail.push({ pid, due: today() + C.EXPOSE.mailDays, p: exposeP(p) }); return say(STR.expose.mail); }
    exposeRun(p, exposeP(p)); return S().log[S().log.length - 1].text;
  }
  // 鴉巢打聽：鴉衛聲望 6 以上，5 兩問一個人手腳乾不乾淨（列最近見過的 4 位）
  function crowList() {
    if (K.repOf('crow') < C.CROW.rep) return [];
    return N.pickable('expose', Object.keys(NP().seats).map(holder).filter((p, i, a) => alive(p) && p.met > 0 && !dirt(p) && !X().crow[p.pid] && a.indexOf(p) === i))
      .sort((a, b) => (b.seen || 0) - (a.seen || 0) || a.pid - b.pid).slice(0, C.CROW.list);
  }
  function crowAsk(pid) {
    const s = S(), p = crowList().find((q) => q.pid === pid); if (!p) return '';
    if (s.silver < C.CROW.cost) return say('銀兩不足。', 'bad');
    s.silver -= C.CROW.cost; X(true).crow[pid] = 1;
    if (temper(p) !== 'tan') return say(tx(STR.dirt.crowNo, { them: nameOf(p) }));
    setDirt(p); return say(tx(STR.dirt.crowYes, { them: nameOf(p) }), 'good');
  }

  // ================= 4.5 舉薦 =================
  const recOk = (q, town) => alive(q) && q.status === 'res' && q.town === town && q.met >= C.REC.met && N.rel(q).fam >= C.REC.fam && N.canTarget('recommend', q).ok;
  function recCands(town) { const P = PPL(), out = []; for (const id in P) if (recOk(P[id], town)) out.push(P[id]); return N.pickable('recommend', out).slice(0, 3); }
  function upHolder(s) { const up = s && s.up && D.BUILDINGS[s.up]; const p = up && N.holderOf(up.npc); return alive(p) ? p : null; }
  const spendable = (p) => (p && !N.rel(p).chou ? Math.min(C.REC.max, Math.max(0, N.rel(p).qing)) : 0);
  function vacantSeat(B) { const id = B && B.npc && D.SEAT_OF[B.npc], s = id && SEATS[id], st = s && NP().seats[id]; return st && st.p !== 0 && (!st.p || st.act) && s.succession !== 'hereditary' && s.succession !== 'none' && !s.fixed ? s : null; }
  function recommend(pid, n) {
    const B = D.BUILDINGS[S().townTab], s = vacantSeat(B), q = PPL()[pid]; if (!s || !q || q.rec || !recOk(q, s.town)) return '';
    n = Math.min(n | 0, spendable(upHolder(s)));
    if (n && !N.relSpend(upHolder(s), 'rec', n)) n = 0;
    N.recommend(pid, n); return say(tx(STR.rec.ok, { who: full(q) }), 'good');
  }
  TM.on('npc.recWin', (e) => {
    const p = ok() && PPL()[e.pid]; if (!p) return;
    N.relAdd(p, 'fam', R.SRC.backed, 'backed', { big: true, quiet: true }); N.relAdd(p, 'qing', R.QING_SRC.backed, 'backed');
    K.log(tx(STR.rec.win, { who: full(p), seat: SEATS[e.seat].title }), 'good');
  });

  // ================= 第 5 節 考績與推舉 =================
  const DEFS = C.EXAM.concat(C.ELECT);
  const yearOf = (d) => TM.yearOf((d - 1) * 1440); // 0 起算；畫面上的「第 y+1 年」
  function seatsOf(E, y) { if (E.tmp) return E.seats; return E.seat ? ((y + 1) % E.every === 0 ? [E.seat] : []) : E.seats.concat((y + 1) % 2 === 1 ? E.odd || [] : []); } // 鴉首奇數年、窯首偶數年
  const dayIn = (E, y) => y * 120 + E.season * 30 + E.day;
  function nextOf(E, d) { for (let y = yearOf(d); y <= yearOf(d) + 2; y++) if (seatsOf(E, y).length && dayIn(E, y) >= d) return { y, day: dayIn(E, y) }; return null; }
  const key = (E, y) => E.id + '@' + y;
  const nameE = (E) => STR.exam.name[E.id];
  const placeName = (bid) => D.BUILDINGS[bid].name;
  // 5.3 判定（世界自己跑＋玩家舉薦的人）；回 { seat, from, to }，有人換掉時 to ≠ from
  // DEV-NPC-B3：玩家參選（ev.cand[0] ＝ 0）、玩家是現任（st.p ＝ 0）、臨時考績（E.tmp：位子空著，沒有現任）走同一套分數比
  function decide(id, E, ev, d) {
    const s = SEATS[id], st = NP().seats[id], h = PPL()[st.p], SC = C.SCORE, elect = !!E.seat, P3 = api.p3, why = elect ? 'elect' : 'exam';
    const mine = st.p === 0 && !!P3, vac = !!E.tmp && st.p === null, me = !!P3 && !mine && !!ev && !!ev.cand && ev.cand[0] === 0 && ev.cand[2] === id && P3.canLead(id).ok; // 報名後才犯事、被通緝：揭曉時不算
    if (!mine && !vac && (!alive(h) || st.act || h.status !== 'on' || N.isKid(h))) return null;
    const U = (i) => (wr('exam:' + id, d, i) * 2 - 1) * SC.rnd;
    const hs = vac ? -Infinity : mine ? P3.holdScore() + U(0) : SC.holder + U(0) + (elect ? SC.temperElect[temper(h)] || 0 : 0);
    const dep = s.deputy ? holder(s.deputy) : null, depOk = alive(dep) && dep.status === 'on';
    const base = SC.chal[s.tier] || SC.chal.field, cs = base + U(1) + (depOk ? SC.deputy : 0);
    const rc = ev && ev.cand && ev.cand[2] === id ? PPL()[ev.cand[0]] : null, rcOk = alive(rc) && rc.status === 'res';
    let rs = -Infinity, bonus = 0;
    if (rcOk) {
      const uh = upHolder(s), ct = uh && N.rel(uh).chouTier;
      bonus = ev.cand[1] + (ct === 'blood' ? SC.blood : ct === 'feud' ? SC.feud : 0);
      rs = base + U(2) + SC.rec + bonus;
    }
    const pickWin = (r) => (r > hs && r >= cs ? 'rec' : cs > hs ? 'chal' : 'holder');
    let win = pickWin(rs); const win0 = rcOk ? pickWin(rs - bonus) : win;
    const ps = me ? P3.score(id, d) + ev.cand[1] + U(4) : -Infinity;
    if (ps >= SC.win && ps > Math.max(hs, cs, rs)) win = 'me';
    const from = vac ? null : mine ? 0 : h.pid;
    if (win === 'me') { P3.take(id, vac ? null : h, d, why); return { seat: id, from, to: 0 }; }
    if (win === 'holder') return { seat: id, from, to: from };
    const nx = () => (win === 'rec' ? rc : depOk ? dep : N._t.poolPick(s, d) || undefined);
    if (vac || mine) { if (mine) P3.lose(id, why, d, nx()); else N._t.fill(s, d, win === 'rec' ? rc : undefined); const nh = holder(id); return { seat: id, from, to: nh ? nh.pid : null }; }
    if (bonus > 0 && win0 !== win) N.relAdd(h, 'chou', R.BAD.unseated || 2, 'unseated'); // 5.4：你的介入讓結果翻盤
    const next = win === 'rec' ? rc : depOk ? dep : N._t.poolPick(s, d) || undefined;
    N._t.leave(s, h, 'replace', d, { to: wr('exam:' + id, d, 3) < C.UNSEATED.leave ? 'gone' : 'res', cause: elect ? 'elect' : 'exam', next });
    const nh = holder(id); return { seat: id, from: h.pid, to: nh ? nh.pid : null };
  }
  function run(E, d) {
    if (!ok()) return null;
    const y = E.tmp ? E.due : yearOf(d), seats = E.tmp ? E.seats : seatsOf(E, y); if (!seats.length || (!E.tmp && dayIn(E, y) !== d)) return null;
    const ev = (NP().lead && NP().lead.ev[key(E, y)]) || null;
    const res = seats.map((id) => decide(id, E, ev, d)).filter(Boolean);
    if (NP().lead) delete NP().lead.ev[key(E, y)];
    K.gameEvent('npc.exam', { id: E.id, kind: E.seat ? 'elect' : 'exam', seats, result: res.map((r) => [r.seat, r.from, r.to]) });
    res.forEach((r) => { const p = PPL()[r.to]; K.log(tx(STR.exam.result, { name: nameE(E), seat: SEATS[r.seat].title, who: r.to === 0 ? K.fullName() : p ? full(p) : '', how: r.to === r.from ? STR.exam.stay : STR.exam.win }), r.to === r.from ? '' : 'good'); });
    return res;
  }
  // 5.2 出缺時的臨時考績、臨時推舉（DEV-NPC-B3）：首領位出缺而且玩家有資格時，補位改成一次事件：告示當天貼、準備期＝空缺日數、到期（00:00）揭曉。
  //   存 S.world.np.lead.tmp[職位] ＝ 揭曉日；開辦時把空缺的 until 收起來（npc.js 就不會自己補），到期由這裡補人。玩家沒資格時照 SPEC-NPC 5.3，不辦事件。
  const tmpE = (id, due) => { const b = DEFS.find((E) => E.seat === id || (E.seats || []).includes(id)); return Object.assign({}, b, { id: 'tmp_' + b.id, tmp: true, seats: [id], due }); };
  const tmps = () => (ok() && NP().lead && NP().lead.tmp ? Object.keys(NP().lead.tmp).map((id) => { const due = NP().lead.tmp[id]; return { E: tmpE(id, due), n: { y: due, day: due } }; }) : []);
  function tmpDay(d) {
    const P3 = api.p3; if (!P3) return;
    tmps().forEach((x) => { if (x.n.day > d) return; const id = x.E.seats[0], st = NP().seats[id]; delete NP().lead.tmp[id]; if (st.p === null) run(x.E, d); });
    Object.keys(C.PLAYABLE).forEach((id) => {
      const st = NP().seats[id]; if (!st || st.p !== null || st.until === null || st.until <= d || (NP().lead && NP().lead.tmp && NP().lead.tmp[id]) || !P3.canLead(id).ok) return;
      const L = X(true); L.tmp = L.tmp || {}; L.tmp[id] = st.until; st.until = null;
      const E = tmpE(id, L.tmp[id]);
      K.log(tx(STR.exam.tmpNotice, { seat: SEATS[id].title, kind: STR.exam.tmpKind[E.seat ? 'elect' : 'exam'], d: E.due, at: placeName(E.at) }), 'good');
    });
  }
  const upcoming = (d) => DEFS.map((E) => ({ E, n: nextOf(E, d) })).concat(tmps());
  // 世界自己跑：今天到期的批次（模擬用；遊戲裡由 cal.event 的 12:00 呼叫 run）
  function calDay(d) { DEFS.forEach((E) => { const n = nextOf(E, d); if (n && n.day === d) run(E, d); }); }
  TM.on('cal.event', (e) => { if (!e || e.stage !== 'start' || !/^npcb_/.test(e.id)) return; const E = DEFS.find((x) => 'npcb_' + x.id === e.id); if (E) run(E, today()); });
  TM.on('time.newDay', (e) => {
    if (!ok()) return;
    const d = e.day;
    tmpDay(d);
    DEFS.forEach((E) => { const n = nextOf(E, d); if (n && n.day - d === C.NOTICE) K.log(tx(STR.exam.notice, { place: D.NODES[D.BUILDINGS[E.at].place].name, name: nameE(E), d: n.day, at: placeName(E.at) }), ''); });
    const L = NP().lead; if (!L || !L.mail.length) return;
    L.mail = L.mail.filter((m) => { if (m.due > d) return true; const p = PPL()[m.pid]; if (alive(p) && p.seat) exposeRun(p, m.p); return false; });
  });
  // 準備期（D−7 到 D−1）在揭曉的建築
  function examHere(bid) {
    const d = today(); return upcoming(d).find((x) => x.E.at === bid && x.n && x.n.day - d >= 1 && (x.E.tmp || x.n.day - d <= C.WINDOW)) || null;
  }
  const evOf = (x, write) => { const k = key(x.E, x.n.y); if (write && !X(true).ev[k]) X(true).ev[k] = { cand: null, spk: 0, gift: 0, canv: 0, cday: -1 }; return X().ev[k] || null; };
  function speaker(x, cand) {
    const s = SEATS[cand[2]], P = PPL(); let best = null;
    for (const id in P) { const q = P[id]; if (!alive(q) || q.pid === cand[0] || !q.rl || q.rl[1] < 1 || q.rl[2] || !(q.town === s.town || (s.faction && q.faction === s.faction))) continue; if (!best || q.rl[1] > best.rl[1]) best = q; }
    return best;
  }
  function examAct(v, a, b) {
    const x = examHere(S().townTab); if (!x) return '';
    const SC = C.SCORE, ev = evOf(x, true), s0 = S();
    if (v === 'me') { // DEV-NPC-B3：自己報名
      const s = SEATS[a], P3 = api.p3; if (ev.cand || !s || !P3 || !(x.E.tmp ? x.E.seats : seatsOf(x.E, x.n.y)).includes(a) || !P3.canLead(a).ok) return '';
      ev.cand = [0, 0, a]; return say(tx(STR.exam.meOk, { seat: s.title }), 'good');
    }
    if (v === 'join') {
      const q = PPL()[+a], s = SEATS[b]; if (ev.cand || !s || !seatsOf(x.E, x.n.y).includes(b) || !recOk(q, s.town)) return '';
      N.recommend(q.pid, 0); ev.cand = [q.pid, 0, b]; return say(tx(STR.exam.joined, { who: full(q), seat: s.title }), 'good');
    }
    if (!ev.cand) return '';
    if (v === 'speak') {
      const q = ev.spk < SC.speakMax && speaker(x, ev.cand); if (!q || !N.relSpend(q, 'speak', 1)) return '';
      ev.spk++; ev.cand[1] += R.SPEAK; return say(tx(STR.exam.speakOk, { who: nameOf(q) }), 'good');
    }
    if (v === 'gift') {
      if (!x.E.seat && !x.E.gift) { K.addRep('dawn', C.DAWN_GIFT_REP); return say(STR.exam.dawnNo, 'bad'); }
      if (ev.gift >= SC.giftMax) return '';
      if (s0.silver < SC.giftPer) return say('銀兩不足。', 'bad');
      s0.silver -= SC.giftPer; ev.gift++; ev.cand[1]++; return say(STR.exam.giftOk, 'good');
    }
    if (v !== 'canvass' || !x.E.seat || ev.cday === today() || ev.canv >= SC.canvass[1]) return '';
    ev.cday = today(); K.passTime(2, { exposure: 'town' }); if (s0.dead) return '';
    const T = D.LAW.CHECK.talk, pr = clamp(T.a + T.kShuo * K.profLv('shuo') + T.kKou * (K.attrVal('kou') - 10), T.lo, T.hi);
    if (wr('canvass', s0.t, ev.cand[0]) >= pr) return say(STR.exam.canvassNo);
    ev.canv += SC.canvass[0]; ev.cand[1] += SC.canvass[0]; return say(STR.exam.canvassOk, 'good');
  }
  // 委託板置頂告示：D−30 到揭曉當天，揭曉地點在這一鎮的批次
  function pins(S0) {
    if (!ok()) return '';
    const d = K.dayOf(S0.t);
    return upcoming(d).filter((x) => x.n && x.n.day - d <= C.NOTICE && D.BUILDINGS[x.E.at].place === S0.loc).map((x) => {
      const ev = X().ev[key(x.E, x.n.y)], c = ev && ev.cand && (ev.cand[0] === 0 ? { sur: K.fullName(), given: '' } : PPL()[ev.cand[0]]);
      return '<div class="qsheet evtpin" data-testid="exam-pin-' + x.E.id + '" style="border-color:var(--gold)"><div class="qtar"><span class="ql">告示</span><b>' + esc(tx(STR.exam.pin, { name: nameE(x.E), d: x.n.day })) + '</b></div>'
        + '<div class="qwhere">' + esc(tx(STR.exam.pinSub, { at: placeName(x.E.at), n: seatsOf(x.E, x.n.y).length })) + '</div>'
        + (c ? '<div class="qwhere">' + esc(tx(ev.cand[0] === 0 ? STR.exam.meCand : STR.exam.cand, { who: full(c), seat: SEATS[ev.cand[2]].title, n: ev.cand[1] })) + '</div>' : '') + '</div>';
    }).join('');
  }
  const EVT = window.SHL_EVT;
  if (EVT && EVT.boardHtml) { const base = EVT.boardHtml; EVT.boardHtml = (S0) => pins(S0) + base(S0); }

  // ================= 建築裡能做的事（每一項 { k, label, note, off, run → 回一行字 }） =================
  function acts(bid) {
    const out = [], B = D.BUILDINGS[bid]; if (!ok() || !B) return out;
    const add = (k, label, note, run, off) => out.push({ k: 'b2:' + k, label, note: note || '', off: !!off, run });
    const p = nightTarget(B);
    if (p && nightOn()) nightOpts(p).forEach((o) => add('night:' + o.id, STR.night + '・' + o.label, o.sub, () => night(o.id)));
    const hp = N.holderOf(B.npc);
    if (giftOk(bid, hp)) {
      const last = X().gift[hp.pid], gap = last !== undefined && today() - last < C.GIFT.smallGap;
      add('gift:small', tx(STR.gift.small, { n: C.GIFT.small }), gap ? STR.gift.gap : STR.gift.smallSub, () => gift('small'), gap);
      const lb = X().gift['b' + hp.pid], gapB = lb !== undefined && today() - lb < C.GIFT.bigGap;
      add('gift:big', tx(STR.gift.big, { n: bigCost(hp) }), gapB ? STR.gift.gap : STR.gift.bigSub, () => gift('big'), gapB);
    }
    accusable(bid).forEach((q) => add('expose:' + q.pid, tx(seatOfP(q).up === 'mail:star' ? STR.expose.mailBtn : STR.expose.btn, { who: nameOf(q) }), tx(STR.expose.sub, { p: Math.round(exposeP(q) * 100) }), () => expose(q.pid)));
    if (B.type === 'crow') crowList().forEach((q) => add('crow:' + q.pid, tx(STR.dirt.crowBtn, { who: nameOf(q) }), tx(STR.dirt.crowSub, { n: C.CROW.cost }), () => crowAsk(q.pid)));
    const vs = vacantSeat(B);
    if (vs) {
      const n = spendable(upHolder(vs));
      recCands(vs.town).filter((q) => !q.rec).forEach((q) => {
        add('rec:' + q.pid + ':0', tx(STR.rec.btn, { who: full(q) }), STR.rec.sub, () => recommend(q.pid, 0));
        if (n) add('rec:' + q.pid + ':' + n, tx(STR.rec.spend, { who: full(q), n }), STR.rec.sub, () => recommend(q.pid, n));
      });
    }
    const x = examHere(bid);
    if (x) {
      const ev = evOf(x), SC = C.SCORE;
      const seats = x.E.tmp ? x.E.seats : seatsOf(x.E, x.n.y), P3 = api.p3;
      if ((!ev || !ev.cand) && P3) seats.filter((id) => C.PLAYABLE[id] && !P3.holds(id)).forEach((id) => { const c = P3.canLead(id); add('exam:me:' + id, tx(STR.exam.me, { seat: SEATS[id].title }), c.ok ? STR.exam.meSub : c.lack.join('、'), () => examAct('me', id), !c.ok); });
      if (!ev || !ev.cand) seats.forEach((id) => recCands(SEATS[id].town).forEach((q) => add('exam:join:' + q.pid + ':' + id, tx(STR.exam.join, { who: full(q), seat: SEATS[id].title }), nameE(x.E), () => examAct('join', q.pid, id))));
      else {
        const c = PPL()[ev.cand[0]], note = tx(ev.cand[0] === 0 ? STR.exam.meCand : STR.exam.cand, { who: c ? full(c) : '', seat: SEATS[ev.cand[2]].title, n: ev.cand[1] });
        add('exam:speak', STR.exam.speak, note, () => examAct('speak'), ev.spk >= SC.speakMax || !speaker(x, ev.cand));
        add('exam:gift', tx(STR.exam.giftBtn, { n: SC.giftPer }), note, () => examAct('gift'), ev.gift >= SC.giftMax);
        if (x.E.seat) add('exam:canvass', STR.exam.canvass, '2 小時・' + note, () => examAct('canvass'), ev.cday === today() || ev.canv >= SC.canvass[1]);
      }
    }
    return out;
  }
  // 標頭的「打點」鈕：放在對話框左下角（包 SHL_DYNUI.bldBtn；ui_dyn.js 比本檔晚載入，進建築時才包），按下走 B1 的 rel 動作
  function hookUi() {
    const U = window.SHL_DYNUI; if (!U || U.b2) return; U.b2 = true;
    const base = U.bldBtn;
    U.bldBtn = (S0, B) => { // 不占標頭那一欄：放在對話框左下角（標頭一欄已經排滿）
      const h = base(S0, B), n = S0.townTab && ok() ? acts(S0.townTab).filter((a) => !a.off).length : 0; if (!n) return h;
      return h + '<button class="btn gold" style="position:absolute;left:192px;top:90px;height:22px;padding:0 8px;font-size:12px;z-index:2" data-a="rel" data-v="b2:open" data-testid="b2-open">' + STR.panel + ' ' + n + '</button>';
    };
  }
  TM.on('bld.enter', hookUi);
  const baseAct = N.relAct;
  N.relAct = (v) => (v === 'b2:open' ? (open(), K.commit()) : baseAct && baseAct(v));

  const api = { tmps, tmpDay, decide, cityFx: (v) => { cityOn = v !== false; if (DYN && DYN.recompute) DYN.recompute(); }, open, temper, leadOf, nightHere, nightKill, night, gift, exposeP, accusable, expose, crowList, crowAsk, recommend, recCands, run, calDay, nextOf, seatsOf, examHere, examAct, acts, X, _ext: EXT };
  Object.assign(N, { temper, leadOf, exams: () => (ok() ? DEFS.map((E) => ({ id: E.id, next: nextOf(E, today()) })) : []) });
  return api;
})();
