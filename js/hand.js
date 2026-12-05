/* 《山海錄》對人下手（DEV-HAND；依據 docs/specs/SPEC-EVIL.md v0.2 第 3、6 節，SPEC-CHILD 3.5）
 * 入口：街上（街頭角色的對話框、街上的路人）、路上（埋伏抽到行人時 30% 換成具名路人，black.js 一行掛點）、野外聚落（黑夜）。
 * 動作：威嚇搶錢、動手（「鎮民」，城裡會引來巡邏）、下藥迷昏；打倒後搜身、打昏、殺、裝進麻布袋。
 * 扛著的人：醒與補藥、掙脫、關在露宿點、勒贖、放走、殺、賣給牙行（收散人，只記帳）；進王法、軍規城門與會查的稅卡一定被搜出（擄人）。
 * 對面：城裡巡邏趕到、城門搜出、世界綁票與救人委託、放走、掙脫。
 * 每個動作與名單先過 SHL_NPC.canTarget／pickable（孩童沒有下手鈕；迷昏、綁、勒贖、賣只有 18 歲以上）；劇情固定人物不在名單上。
 * 擲骰一律世界擲骰（wrnd，標籤 hand:*），不吃 S.rng。存檔：S.hand（缺欄位以預設補）。
 * 「夜裡上門」的兩個選項做成 door(kind, pid, o)，入口歸 DEV-NPC-B2。
 */
'use strict';

window.SHL_HAND = (function () {
  const G = window.SHL, D = window.SHL_DATA, TM = window.SHL_TIME, N = window.SHL_NPC;
  if (!G || !D.HAND || !N || !N.canTarget) return null;
  const K = G._k, C = D.HAND, STR = D.HAND_STR;
  const LAW = () => window.SHL_LAW, BK = () => window.SHL_BLACK, FV = () => window.SHL_FAVOR;
  const tx = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v && v[k] !== undefined ? v[k] : m));
  const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const pct = (p) => Math.round(p * 100 + 1e-9);
  const S = () => K.S;
  const day = () => K.dayOf(S().t);
  const night = () => K.phaseOf(S().t) === 'night';
  const LIVE = { on: 1, acting: 1, res: 1 };
  N.checkActs(); // 登記完再驗一次 NEVER_CARE

  // ================= 存檔欄位 =================
  function X() {
    const s = S(); if (!s.hand || typeof s.hand !== 'object') s.hand = {};
    const h = s.hand, d = { carry: [], held: [], ransom: [], hurt: {}, sold: [], snatch: [], n: 0, lastLoc: null };
    Object.keys(d).forEach((k) => { if (h[k] === undefined) h[k] = d[k]; });
    return h;
  }
  const u = (tag) => K.wrnd('hand:' + tag, S().t, X().n++);
  const uri = (tag, a, b) => a + Math.floor(u(tag) * (b - a + 1));

  // ================= 人與名單 =================
  const PPL = () => (N.ensure() ? S().world.people : {});
  const P = (pid) => PPL()[pid] || null;
  const full = (p) => p.sur + p.given;
  const fixedSeat = (p) => !!(p.seat && D.SEATS[p.seat] && D.SEATS[p.seat].fixed); // 劇情固定人物
  const nameOf = (p) => (p.seat && D.SEATS[p.seat] ? D.SEATS[p.seat].title + ' ' : '') + full(p);
  function busy(pid) { const x = X(); return x.carry.some((c) => c.pid === pid) || x.held.some((c) => c.pid === pid) || (x.hurt[pid] || 0) >= day(); }
  // 名單一律過 SHL_NPC.pickable；同伴（status comp）、出事的人、劇情固定人物不在上面
  function pick(act, ids) { return N.pickable(act, ids.map(P).filter((p) => p && LIVE[p.status] && !fixedSeat(p) && !busy(p.pid))).map((p) => p.pid); }
  const can = (act, pid) => { const p = P(pid); return !!p && N.canTarget(act, p).ok; };
  // 街上：街頭角色的現任＋放上街的路人
  function streetList(act) {
    const s = S(); if (s.scene !== 'town' || !D.PLACES[s.loc] || !N.ensure()) return [];
    const ids = []; (D.PLACES[s.loc].street || []).forEach((npc) => { const p = N.holderOf(npc); if (p) ids.push(p.pid); });
    const sc = s.world.np.scene; if (sc && sc.town === s.loc) sc.pids.forEach((id) => ids.push(id));
    const FO = window.SHL_TOWNSFOLK, r = FO && FO.RX().r[s.loc]; if (r && r.d === K.dayOf(s.t)) r.pat.concat(r.mk || []).forEach((id) => ids.push(id));   // DEV-FOLK：巡邏兵、早市的客人也是街上的人
    return pick(act, ids);
  }
  // 路上、聚落、世界綁票：從那個鎮的居民挑（已實體化的先挑一半機會，沒有就實體化一位；擲骰用 wrnd）
  function poolList(act, town) { const P0 = PPL(); return pick(act, Object.keys(P0).map(Number).filter((id) => P0[id].town === town && P0[id].status === 'res' && !P0[id].seat)); }
  function poolPick(act, town, tag) {
    const L = poolList(act, town);
    if (L.length && u(tag + ':old') < 0.5) return L[Math.floor(u(tag) * L.length)];
    for (let i = 0; i < 5; i++) { const p = N._t.materialize(town); if (!p) break; if (pick(act, [p.pid]).length) return p.pid; }
    return L.length ? L[Math.floor(u(tag) * L.length)] : null;
  }
  const SITES = () => window.SHL_SITES;
  function campNode(loc) { const I = SITES() && SITES().INFO[loc]; return !!(I && C.CAMPS.includes(I.pt)); }
  function anchorTown(loc) { const I = SITES() && SITES().INFO[loc]; const a = I && I.anchor; return a && D.NPC.TOWNS.includes(a) ? a : 'other'; }

  // ================= 在場、通緝 =================
  function vOf(where, o) {
    if (where === 'street') return night() ? C.V.street[1] : C.V.street[0];
    if (where === 'road') return o && o.road ? C.V.road : C.V.trail;
    if (where === 'camp') return C.V.camp;
    return 0;
  }
  function vHere() { const s = S(), Nd = D.NODES[s.loc]; if (Nd && Nd.kind === 'town') return vOf('street'); if (campNode(s.loc)) return C.V.camp; const A = BK() && BK().AMB[s.loc]; return A ? vOf('road', A) : 0; }
  // 一件事走 SHL_LAW.act；有人看見時用 wrnd 判報官（不讓 law.js 擲 S.rng）
  function lawAct(id, ev, extra) {
    const L = LAW(); if (!L || !D.LAW.DEEDS[id]) return null;
    const ctx = Object.assign({ seen: !!ev.seen, loc: ev.loc || S().loc, victim: ev.victim || ['innocent'] }, ev.road ? { road: ev.road } : {}, extra || {});
    if (ctx.detected === undefined) ctx.detected = ctx.seen && u('det') < L.pDetect({ loc: ctx.loc, road: ctx.road });
    return L.act(id, ctx);
  }
  const victimOf = (p) => (p.seat ? ['post'] : ['innocent']);

  // ================= 東西 =================
  const drugIdx = () => S().pack.findIndex((it) => it && it.m && it.m.rid === 'r_mh' && it.n > 0);
  function takeDrug() { const i = drugIdx(); if (i < 0) return false; const it = S().pack[i]; it.n--; if (it.n <= 0) S().pack[i] = null; return true; }
  // 錢財：居民 2–10 兩，30% 一件雜物；街頭角色 1–5 兩
  function loot(p) {
    const street = p.seat && D.SEATS[p.seat] && D.SEATS[p.seat].tier === 'street', R = street ? C.ROB.street : C.ROB.resident;
    const n = uri('loot', R[0], R[1]); S().silver += n;
    let item = '';
    if (!street && u('item') < C.ROB.itemP) { const k = C.ROB.items[Math.floor(u('itemk') * C.ROB.items.length)]; K.addItem({ k, n: 1 }); item = tx(STR.item, { what: D.ITEMS[k].name }); }
    return { n, item };
  }
  function grudge(p, n, set) { if (!N.relAdd || !N.rel) return; const c = N.rel(p).chou; N.relAdd(p, 'chou', set ? Math.max(0, n - c) : n, 'hand'); }

  // ================= 事件（s.event，ext 'hand'） =================
  const O = (k, label, note, off) => ({ k, label, note: note || '', off: !!off });
  function open(title, text, opts, extra) {
    const s = S();
    s.event = Object.assign({ id: 'hand', ext: 'hand', dest: s.loc, result: null, dyn: { title, text, opts } }, extra || {});
    s.scene = 'event'; s.townTab = null; s.street = null; s.say = null;
    return s.event;
  }
  function threatP() { const T = C.THREAT; return clamp(T.a + T.kKou * (K.attrVal('kou') - 10) + T.kShuo * K.profLv('shuo'), T.lo, T.hi); }
  function drugP(p, asleep) {
    const R = C.DRUG, fam = N.rel ? N.rel(p).fam : 0;
    return clamp(R.a + R.kShen * (K.attrVal('shen') - 10) + R.kTou * K.profLv('tou') + (fam >= R.knownFam ? R.known : 0) + (asleep ? R.asleep : 0), R.lo, R.hi);
  }
  // 下手的選單：每個選項先過 canTarget（16–17 歲沒有迷昏；孩童根本進不來）
  function menu(ev) {
    const p = P(ev.pid), A = STR, o = [];
    if (ev.where !== 'door') { o.push(O('threat', A.threat, tx(A.threatNote, { p: pct(threatP()) }))); o.push(O('fight', A.fight, A.fightNote)); }
    if (can('knockout', p.pid)) o.push(O('drug', A.drug, drugIdx() >= 0 ? tx(A.drugNote, { p: pct(drugP(p, ev.asleep)) }) : A.drugNone, drugIdx() < 0));
    o.push(O('leave', A.leave, A.leaveNote));
    return o.filter((x) => x.k === 'leave' || can(x.k === 'drug' ? 'knockout' : x.k === 'fight' ? 'assault' : 'rob', p.pid));
  }
  function downMenu(ev) {
    const p = P(ev.pid), A = STR, o = [O('search', A.search, A.searchNote)];
    if (ev.down === 'fight' && can('knockout', p.pid)) o.push(O('knock', A.knock, A.knockNote));
    if (ev.down !== 'fight' && can('kidnap', p.pid)) o.push(O('bag', A.bag, K.countItem('sack') ? A.bagNote : A.bagNone, !K.countItem('sack')));
    o.push(O('kill', A.kill, A.killNote), O('walk', A.walk, A.walkNote));
    return o.filter((x) => can(x.k === 'kill' ? 'kill' : x.k === 'search' || x.k === 'walk' ? 'rob' : 'knockout', p.pid));
  }
  const TEXT = { street: 'textStreet', road: 'textRoad', camp: 'textCamp', door: 'textDoor' };
  // 對一個人下手（where：street｜road｜camp｜door）
  function hit(pid, where, o) {
    o = o || {}; const p = P(pid), s = S();
    if (!p || s.dead || s.combat || !pick('rob', [pid]).length && !(where === 'door' && pick('knockout', [pid]).length)) return false;
    const ev = { pid, where, loc: s.loc, victim: victimOf(p), road: o.road || null, asleep: !!o.asleep };
    ev.seen = o.seen !== undefined ? !!o.seen : u('seen') < vOf(where, o);
    const e = open(tx(STR.title, { name: nameOf(p) }), tx(STR[TEXT[where]], { name: full(p) }), [], ev);
    e.dyn.opts = menu(e);
    return true;
  }
  function down(ev, how, knew) {
    const p = P(ev.pid); ev.down = how; ev.knew = knew; if (how === 'fight') ev.fought = true;
    ev.dyn = { title: tx(STR.downTitle, { name: full(p) }), text: how === 'fight' ? tx(STR.downText, { name: full(p) }) : tx(how === 'drug' ? STR.drugOk : STR.knocked, { name: full(p) }), opts: [] };
    ev.dyn.opts = downMenu(ev);
  }
  function res(ev, t, cls) { ev.result = t; ev.dyn.opts = []; K.log(t, cls === undefined ? 'bad' : cls); }
  function choose(k, ev) {
    const s = S(), A = STR;
    if (ev.cap !== undefined) return capChoose(k, ev);
    if (ev.ask) return askChoose(k, ev);
    if (ev.list) { if (k === 'leave') return res(ev, A.let, ''); return hit(+k.split(':')[1], ev.list); }
    const p = P(ev.pid); if (!p) return res(ev, A.let, '');
    const nm = full(p);
    switch (k) {
      case 'leave': return res(ev, A.let, '');
      case 'threat': {
        if (!can('rob', p.pid)) return;
        K.passTime(0.5, { fat: 2 }); if (s.dead) return;
        if (u('threat') < threatP()) {
          const g = loot(p); lawAct('rob', ev); TM.emit('npc.rob', { pid: p.pid, seen: true });
          return res(ev, tx(A.gave, { name: nm, n: g.n, item: g.item }));
        }
        ev.dyn.text = tx(A.threatFail, { name: nm }); ev.dyn.opts = [O('fight', A.fight, A.fightNote), O('leave', A.leave, A.leaveNote)];
        return;
      }
      case 'drug': {
        if (!can('knockout', p.pid) || !takeDrug()) return;
        if (u('drug') < drugP(p, ev.asleep)) return down(ev, 'drug', u('see') < C.DRUG.seeYou);
        ev.seen = true; lawAct('drug_spiked', ev);
        ev.dyn.text = tx(A.drugFail, { name: nm }); ev.dyn.opts = ev.where === 'door' ? [O('leave', A.leave, A.leaveNote)] : [O('fight', A.fight, A.fightNote), O('leave', A.leave, A.leaveNote)];
        return;
      }
      case 'fight': return fight(ev);
      case 'search': {
        const g = loot(p);
        if (ev.fought) { lawAct('assault', ev); grudge(p, 6, true); } else { lawAct('rob', ev); if (ev.knew) TM.emit('npc.rob', { pid: p.pid, seen: true }); }
        X().hurt[p.pid] = day() + C.HURT_DAYS;
        return res(ev, tx(A.searched, { name: nm, n: g.n, item: g.item }));
      }
      case 'knock': if (!can('knockout', p.pid)) return; return down(ev, 'knock', true);
      case 'kill': lawAct('kill_innocent', ev); N.kill(p.pid, { by: 'player' }); return res(ev, tx(A.killed, { name: nm }));
      case 'walk': return res(ev, A.walked, '');
      case 'bag': {
        if (!can('kidnap', p.pid) || !K.countItem('sack')) return;
        if (!K.canAdd({ k: 'sack_person', n: 1 })) { K.log('行囊滿了。', 'bad'); return; }
        K.removeItem('sack', 1); take(p, ev);
        return res(ev, tx(A.bagged, { name: nm }));
      }
    }
  }
  // 動手：一場戰鬥；城鎮裡以 0.3 × Geff 判巡邏趕到（黑夜減半）
  function fight(ev) {
    const s = S(), L = LAW(), ids = ['townsman'], Nd = D.NODES[ev.loc], t = Nd && Nd.kind === 'town' ? K.townOf(ev.loc) : null;
    if (t && u('patrol') < C.PATROL.k * t.Geff * (night() ? C.PATROL.nightMult : 1)) {
      const n = Math.min(C.PATROL.max, t.Geff + 1); for (let i = 0; i < n; i++) ids.push('patrol');
      ev.seen = true; K.log(tx(STR.patrol, { n }), 'bad');
    }
    const h = { pid: ev.pid, where: ev.where, loc: ev.loc, victim: ev.victim, road: ev.road, seen: ev.seen };
    s.event = null;
    K.startCombat(ids, { type: 'event', ext: 'hand', act: 'fight', node: ev.loc, then: ev.loc, jur: L ? L.jurAt(ev.loc, null, ev.road || undefined) : null, h });
  }
  function combatEnd(ctx, how, c) {
    const L = LAW(), s = S();
    if (how === 'retreat' && L && c && c.enemies.some((e) => e.id === 'patrol' && e.hp > 0 && e.hp < e.max)) L.act('assault', { victim: ['guard'], seen: true, detected: true, jur: ctx.jur, loc: ctx.node });
    if (how === 'win' && ctx.act === 'fight' && P(ctx.h.pid) && LIVE[P(ctx.h.pid).status]) {
      K.enterNode(ctx.node);
      const e = open('', '', [], Object.assign({}, ctx.h)); down(e, 'fight', true); return;
    }
    if (how === 'win' && ctx.act === 'rescue') { const r = X().snatch.find((x) => x.pid === ctx.pid); K.enterNode(ctx.node); if (r) rescued(r); return; }
    if (ctx.act === 'fight' && how !== 'win') { const p = P(ctx.h.pid); if (p) K.log(tx(STR.fled, { name: full(p) }), 'bad'); }
    if (!s.dead) K.enterNode(ctx.node);
  }

  // ================= 綁走、扛著、放走 =================
  function take(p, ev) {
    const d = day(), wasSeat = !!p.seat;
    lawAct('kidnap', ev);
    if (wasSeat) N.expose(p.pid, 'missing'); // 有職位的人：職位照撤換流程補人（世間誌寫「下落不明」）
    else { p.status = 'missing'; N._t.bio(p, d, 'taken'); }
    p.tie = true; if (!wasSeat) N._t.chron(p, 'taken', d); N._t.touch();
    K.addItem({ k: 'sack_person', n: 1 });
    const t = S().t; X().lastLoc = ev.loc; // 在哪裡綁的就不算「進城」
    X().carry.push({ pid: p.pid, t0: t, wake: t + (ev.down === 'drug' ? C.WAKE.drug : C.WAKE.knock) * 60, doses: ev.down === 'drug' ? [t] : [], knew: !!ev.knew, seat: wasSeat, last: t });
  }
  const capOf = (pid) => X().carry.find((c) => c.pid === pid) || X().held.find((c) => c.pid === pid) || null;
  function dropCap(c) {
    const x = X(); x.carry = x.carry.filter((y) => y !== c); x.held = x.held.filter((y) => y !== c); x.ransom = x.ransom.filter((r) => r.pid !== c.pid);
  }
  function takeSack(c) { if (X().carry.includes(c) && K.countItem('sack_person') > X().carry.length - 1) K.removeItem('sack_person', 1); }
  // 回家：狀態回 res、世間誌 returned、3 日不出門；why＝free｜escape｜found｜paid｜rescued
  function home(p, c, why) {
    const d = day(); p.status = 'res'; if (c && c.seat) p.seat = null;
    N._t.bio(p, d, 'returned'); N._t.chron(p, 'returned', d); N._t.touch();
    X().hurt[p.pid] = d + C.HURT_DAYS;
    if (!c) return;
    if (why === 'free') { if (c.knew) grudge(p, 3); } // 放走：認得你的話仇 +3（不是 6）
    else TM.emit('npc.kidnap', { pid: p.pid, knew: !!c.knew || why === 'escape', ransom: why === 'paid' }); // 被綁：仇設 6；勒贖時親屬也記
  }
  function release(c, why, msg) {
    const p = P(c.pid); takeSack(c); dropCap(c);
    if (p) { home(p, c, why); if (msg) K.log(tx(msg, { name: full(p) }), why === 'free' ? '' : 'bad'); }
    if (why === 'escape' && p) { const L = LAW(); if (L) L.crime('abduct', { seen: true, detected: true, loc: p.town }); } // 他認得你，回家就報官
  }
  function killCap(c) {
    const p = P(c.pid); takeSack(c); dropCap(c); if (!p) return;
    p.status = 'res'; if (c.seat) p.seat = null;
    lawAct('kill_innocent', { seen: u('seen') < vHere(), victim: ['weak'] }); // 被縛的人是弱者：T 2.0
    N.kill(p.pid, { by: 'player' });
    K.log(tx(STR.killed, { name: full(p) }), 'bad');
  }
  // 每小時：醒、掙脫（扛著 0.2、綁著 0.1）；關著的人你一走就跑、24 小時到了也跑
  function tickCap(c, p0, held) {
    const s = S();
    while (c.last + 60 <= s.t) {
      c.last += 60;
      if (c.last < c.wake) continue;
      if (!c.awake) { c.awake = true; const p = P(c.pid); if (p) K.log(tx(STR.woke, { name: full(p) }), 'bad'); }
      if (K.wrnd('hand:break', c.pid, Math.floor(c.last / 60)) < p0) { release(c, 'escape', STR.escaped); return; }
    }
    if (held && (s.loc !== c.node || s.t > c.until)) release(c, 'escape', s.loc !== c.node ? STR.heldEscaped : STR.heldLate);
  }
  function dose(c) {
    const s = S(); c.doses = c.doses.filter((t) => s.t - t < 1440);
    if (c.doses.length >= C.WAKE.redoseMax || !takeDrug()) return false;
    c.doses.push(s.t); c.wake = Math.max(c.wake, s.t) + C.WAKE.drug * 60; c.awake = false; c.last = Math.max(c.last, s.t);
    return true;
  }

  // ================= 勒贖（6.4.7） =================
  function payerOf(c, p) { if (c.seat) return 'boss'; const k = p.kin && P(p.kin); return k && LIVE[k.status] ? 'kin' : null; }
  function asks(c) { return c.seat ? C.RANSOM.post : C.RANSOM.resident; }
  function askChoose(k, ev) {
    const c = capOf(ev.ask), p = c && P(c.pid); if (!p) return res(ev, STR.let, '');
    if (k === 'back') return res(ev, STR.let, '');
    const i = +k.split(':')[1], n = asks(c)[i], who = payerOf(c, p);
    const rep = u('report') < C.RANSOM.report[who] + C.RANSOM.report.perStep * i;
    X().ransom.push({ pid: c.pid, payer: who, n, at: C.RANSOM.at, day: day(), rep }); // 九 3：當天黑夜交錢（r.day 這一天的黑夜到隔日 5:00）
    TM.emit('npc.kidnap', { pid: c.pid, ransom: true }); // 親屬知道人是被綁走的
    const fp = FV() && FV().placeOf(p.town); if (fp) FV().add(fp, C.RANSOM.favor, 'ransom');
    res(ev, tx(STR.ransomSent, { n, at: D.NODES[C.RANSOM.at].name }), '');
  }
  // 交錢：當天黑夜在交錢點，人得在身邊（扛著或關在這裡）；凌晨 0–5 點開價的要等到當晚（DEV-FIX-PLAY）
  function ransomHere() {
    const s = S(), x = X(); if (!night()) return null;
    return x.ransom.find((r) => r.at === s.loc && ((day() === r.day && s.t % 1440 >= 300) || (day() === r.day + 1 && K.phaseOf(s.t) === 'night' && s.t % 1440 < 300)) && capOf(r.pid)) || null;
  }
  function payRansom() {
    const s = S(), r = ransomHere(); if (!r) return false;
    const c = capOf(r.pid), p = P(r.pid); X().ransom = X().ransom.filter((y) => y !== r);
    if (r.rep) { // 報了官：交錢點埋伏巡邏兵 ×2（打＝傷官；跑＝錢拿不到）
      K.log(STR.trap, 'bad');
      K.startCombat(Array(C.RANSOM.guards).fill('patrol'), { type: 'event', ext: 'hand', act: 'trap', node: s.loc, then: s.loc, jur: 'wang' });
      return K.commit();
    }
    s.silver += r.n; release(c, 'paid'); if (D.LAW.DEEDS.extort) lawAct('extort', { seen: false }); // extort 由 DEV-EVIL-a 登記
    K.log(tx(STR.paidOff, { n: r.n, name: p ? full(p) : '' }), 'bad');
    return K.commit();
  }

  // ================= 處置扛著、關著的人 =================
  function capMenu(pid) {
    const s = S(), c = capOf(pid), p = c && P(pid); if (!p || s.dead || s.combat) return false;
    const A = STR, carried = X().carry.includes(c), wild = s.scene === 'wild', o = [];
    o.push(O('c_dose', A.dose, c.doses.filter((t) => s.t - t < 1440).length >= C.WAKE.redoseMax ? A.doseMax : A.doseNote, drugIdx() < 0 || c.doses.filter((t) => s.t - t < 1440).length >= C.WAKE.redoseMax));
    if (carried && wild) o.push(O('c_put', A.put, A.putNote));
    if (!carried) o.push(O('c_pick', A.pick, A.pickNote, !K.canAdd({ k: 'sack_person', n: 1 })));
    if (can('extort', pid) && !X().ransom.some((r) => r.pid === pid)) { const who = payerOf(c, p); o.push(O('c_ransom', A.ransom, who ? tx(A.ransomNote, { payer: A.payer[who] }) : A.ransomNone, !who)); }
    o.push(O('c_free', A.free, A.freeNote), O('c_kill', A.killC, A.killCNote), O('c_back', A.leave, A.leaveNote));
    const st = c.awake || s.t >= c.wake ? A.carryAwake : tx(A.carrySleep, { h: Math.max(1, Math.ceil((c.wake - s.t) / 60)) });
    open(tx(carried ? A.carry : A.held, { name: full(p) }), st, o, { cap: pid });
    return true;
  }
  function capChoose(k, ev) {
    const s = S(), c = capOf(ev.cap), p = c && P(c.pid); if (!p) return res(ev, STR.let, '');
    switch (k) {
      case 'c_back': return res(ev, STR.let, '');
      case 'c_dose': if (dose(c)) res(ev, tx(STR.carrySleep, { h: Math.ceil((c.wake - s.t) / 60) }), ''); return;
      case 'c_put': if (X().carry.includes(c) && D.NODES[ev.dest].kind !== 'town') { takeSack(c); X().carry = X().carry.filter((y) => y !== c); c.node = s.loc; c.until = s.t + C.HOLD.camp * 60; X().held.push(c); res(ev, tx(STR.held, { name: full(p) }), ''); } return;
      case 'c_pick': if (!K.canAdd({ k: 'sack_person', n: 1 })) return; X().held = X().held.filter((y) => y !== c); delete c.node; delete c.until; K.addItem({ k: 'sack_person', n: 1 }); X().carry.push(c); return res(ev, tx(STR.carry, { name: full(p) }), '');
      case 'c_free': release(c, 'free'); return res(ev, tx(STR.freed, { name: full(p) }), '');
      case 'c_kill': killCap(c); return res(ev, tx(STR.killed, { name: full(p) }));
      case 'c_ransom': {
        const who = payerOf(c, p); if (!who || !can('extort', c.pid)) return;
        const A = STR, q = C.RANSOM.report[who];
        ev.ask = c.pid; delete ev.cap;
        ev.dyn = { title: tx(A.ransomTitle, { name: full(p) }), text: tx(A.ransomText, { payer: A.payer[who], at: D.NODES[C.RANSOM.at].name }),
          opts: asks(c).map((n, i) => O('ask:' + i, tx(A.ask, { n }), tx(A.askNote, { p: pct(q + C.RANSOM.report.perStep * i) }))).concat([O('back', A.leave, A.leaveNote)]) };
        return;
      }
    }
  }
  // 牙行收散人（6.4.5）：契價 × 0.5，買主由牙行挑；從此算碰過人口（renlu.sold）。交接之後不描寫，只記帳
  function looseOk(c) { const p = P(c.pid); return !!p && !c.seat && can('traffic', c.pid); }
  function sellLoose(pid) {
    const s = S(), B = K.bld(), c = X().carry.find((y) => y.pid === pid); if (!B || !B.handLoose || !c || !looseOk(c)) return false;
    const keys = Object.keys(C.LOOSE), buyer = keys[Math.floor(u('buyer') * keys.length)], n = C.LOOSE[buyer];
    takeSack(c); dropCap(c); s.silver += n;
    const L = LAW(); if (L) { L.act('renlu_enter', { seen: true }); L.act('renlu_order', { seen: true, n: 1 }); } // 販人一律當作有人知道
    s.renlu = s.renlu || {}; s.renlu.sold = (s.renlu.sold || 0) + 1;
    X().sold.push({ pid, buyer, day: day() });
    K.log(tx(STR.sold, { n }), 'bad');
    return K.commit();
  }

  // ================= 世界綁票與救人委託（6.6） =================
  function snatchRoll(d) {
    const s = S(), W = C.WORLD_SNATCH, R = s.world && s.world.region;
    if (!R || R.B < W.b || d % W.every !== 0 || K.wrnd('hand:snatch', d, 0) >= W.p || !N.ensure()) return null;
    const pid = poolPick('kidnap', W.town, 'snatch'); const p = P(pid); if (!p) return null;
    const at = W.at[Math.floor(K.wrnd('hand:snatch', d, 1) * W.at.length)];
    p.status = 'missing'; p.tie = true; N._t.bio(p, d, 'taken'); N._t.chron(p, 'taken', d); N._t.touch();
    const q = { id: 'hr' + pid, town: W.town, kind: 'rescue', extra: true, fixed: false, prog: 0, need: 1, status: 'open', g: '救', ic: 'parcel',
      title: tx(STR.rescueQ, { name: full(p) }), where: tx(STR.rescueWhere, { at: D.NODES[at].name }), reward: W.reward, due: d + W.days, node: at, near: at, hand: pid };
    s.quests.push(q); X().snatch.push({ pid, qid: q.id, at });
    K.log(tx(STR.snatch, { town: D.NODES[W.town].name, name: full(p) }), 'bad');
    return pid;
  }
  function snatchDaily() {
    const x = X(), s = S();
    x.snatch = x.snatch.filter((r) => { // 委託過期（沒人救）：家人湊錢贖回
      if (s.quests.some((q) => q.id === r.qid)) return true;
      const p = P(r.pid); if (p && p.status === 'missing') { home(p, null); K.log(tx(STR.snatchBack, { name: full(p) })); }
      return false;
    });
  }
  function rescueQ() { const s = S(); return s.quests.find((q) => q.kind === 'rescue' && q.status === 'active' && q.node === s.loc) || null; }
  function goRescue() {
    const s = S(), q = rescueQ(); if (!q || s.dead || s.combat) return false;
    K.startCombat(C.WORLD_SNATCH.foes.slice(), { type: 'event', ext: 'hand', act: 'rescue', node: s.loc, then: s.loc, pid: q.hand });
    return K.commit();
  }
  function rescued(r) {
    const s = S(), p = P(r.pid), q = s.quests.find((y) => y.id === r.qid);
    X().snatch = X().snatch.filter((y) => y !== r);
    if (p) home(p, null);
    if (q) { q.status = 'done'; q.due = null; }
    const L = LAW(); if (L) L.act('rescue_captive', { seen: true, loc: C.WORLD_SNATCH.town });
    if (p) K.log(tx(STR.rescued, { name: full(p) }), 'good');
  }

  // ================= 每次 commit：拖出行囊＝放走、醒與掙脫、進城被搜、後巷 =================
  function arrival(loc) {
    const x = X(), L = LAW(), Nd = D.NODES[loc]; if (!x.carry.length || !L || !Nd) return;
    const toll = Nd.site && D.SITES[Nd.site] && (D.SITES[Nd.site].toll || {}).check;
    const jur = L.jurAt(loc);
    if ((Nd.kind === 'town' || toll) && (jur === 'wang' || jur === 'jun')) { // 王法、軍規的城門與會查的稅卡：一定搜出來（P＝1），重罪、不能賄賂
      x.carry.slice().forEach((c) => release(c, 'found', STR.found));
      L.openCheck(loc, jur, [{ id: 'abduct' }], { title: STR.gateTitle, then: 'enter', felony: true });
      return;
    }
    if (loc === 'houxiang') x.carry.forEach((c) => { if (!c.hs) { c.hs = true; L.addH(10); K.log(STR.houxiang, 'bad'); } }); // 黑水看見你扛人：H +10（鬼市照追殺值不做你的生意）
  }
  function after() {
    const s = S(); if (!s || !s.hand || s.dead) return;
    const x = s.hand;
    if (x.carry.length > K.countItem('sack_person') && s.ground && s.ground.items) s.ground.items = s.ground.items.filter((it) => !(it && it.k === 'sack_person'));
    while (x.carry.length > K.countItem('sack_person')) release(x.carry[x.carry.length - 1], 'free', STR.freed); // shortcut: 扛兩個以上時拖出去的那袋一律當最後扛上的那位，要分人再在物品上記 pid
    x.carry.slice().forEach((c) => tickCap(c, C.WAKE.breakP, false));
    x.held.slice().forEach((c) => tickCap(c, C.WAKE.tiedP, true));
    x.ransom = x.ransom.filter((r) => { if (s.t > r.day * 1440 + 300) { K.log(STR.ransomLate, 'bad'); return false; } return true; });
    if ((s.scene === 'town' || s.scene === 'wild') && s.loc !== x.lastLoc) { x.lastLoc = s.loc; arrival(s.loc); }
  }
  TM.on('time.newDay', (e) => { const s = S(); if (!s || !s.world || s.dead) return; if (s.hand) snatchDaily(); snatchRoll(e.day); });
  K.ext('hand', { choose, done: (ev) => K.enterNode(ev.dest), combatEnd, after });

  // ================= 夜裡上門的兩個選項（入口歸 DEV-NPC-B2，合併時接上） =================
  // door('till', pid, { seen })：搶櫃，拿當日營收的一半（10–30 兩），回 { n }；door('drug', pid, { seen })：迷昏帶走（他睡著，下藥 +20%），開下手的事件
  function door(kind, pid, o) {
    o = o || {}; const p = P(pid), s = S(); if (!p || s.dead || s.combat) return false;
    if (kind === 'till') {
      if (!pick('rob', [pid]).length) return false;
      const n = uri('till', C.ROB.till[0], C.ROB.till[1]); s.silver += n;
      lawAct('rob', { seen: !!o.seen, loc: s.loc, victim: victimOf(p) }); TM.emit('npc.rob', { pid, seen: !!o.seen });
      return { n };
    }
    if (kind === 'drug') return pick('knockout', [pid]).length ? hit(pid, 'door', { seen: !!o.seen, asleep: true }) : false;
    return false;
  }

  // ================= 畫面 =================
  const sb = (v, label, title, dis, tid) => '<button class="btn gold' + (dis ? ' dis' : '') + '"' + (dis ? ' disabled' : '') + ' style="height:26px" data-a="hand" data-v="' + v + '" data-testid="' + (tid || 'hand-' + v.replace(/:/g, '-')) + '" title="' + esc(title || '') + '">' + label + '</button>';
  function capBtns() { const s = S(); if (!s.hand) return ''; return X().carry.concat(X().held.filter((c) => c.node === s.loc)).map((c) => { const p = P(c.pid); return p ? sb('cap:' + c.pid, tx(X().carry.includes(c) ? STR.carry : STR.held, { name: full(p) }), '', false, 'hand-cap-' + c.pid) : ''; }).join(''); }
  // 街頭角色的對話框：多一個「下手」
  function streetBtn(st, npc) { const p = npc && typeof npc === 'object' ? npc : N.holderOf(npc);   // DEV-FOLK：也收人的記錄（街上的居民）
    if (!p || !pick('rob', [p.pid]).length) return ''; return '<button class="btn gold" data-a="hand" data-act="rob" data-v="p:' + p.pid + '" data-testid="hand-act">' + STR.act + '</button>'; }
  function townHtml(st) {
    if (st.townTab || st.scene !== 'town') return '';
    let h = '';
    if (streetList('rob').length) h += sb('pass', STR.passers, STR.passersNote);
    h += capBtns();
    return h ? '<div style="position:absolute;right:96px;top:36px;display:flex;gap:4px;z-index:5" data-testid="hand-acts">' + h + '</div>' : '';
  }
  function wildHtml(st) {
    let h = '';
    if (campNode(st.loc) && night()) h += sb('camp', STR.camp, STR.campNote);
    h += capBtns();
    const r = ransomHere(); if (r) { const p = P(r.pid); h += sb('wait', STR.wait, tx(STR.waitNote, { name: p ? full(p) : '', n: r.n })); }
    const q = rescueQ(); if (q) h += sb('rescue', STR.rescueGo, STR.rescueGoNote);
    return h ? '<div style="position:absolute;left:6px;top:36px;display:flex;flex-direction:column;gap:4px;z-index:5;align-items:flex-start" data-testid="hand-acts">' + h + '</div>' : '';
  }
  // 建築標頭：牙行收散人（D.BUILDINGS[牙行].handLoose，hand_data.js 載入時註冊）
  function bldBtn(st, B) {
    if (!B.handLoose || !st.hand) return '';
    return X().carry.map((c) => { const p = P(c.pid); if (!p) return ''; const ok = looseOk(c); return '<button class="btn' + (ok ? ' gold' : ' dis') + '"' + (ok ? '' : ' disabled') + ' data-a="hand" data-v="loose:' + c.pid + '" data-testid="hand-loose-' + c.pid + '" title="' + esc(ok ? '' : STR.looseNo) + '">' + STR.loose + '</button>'; }).join('');
  }
  // 名單：街上的人、聚落裡的人（黑夜，從 other 的居民挑一位）
  function listMenu(where) {
    const s = S(), L = where === 'street' ? streetList('rob') : [];
    if (where === 'camp') { const pid = poolPick('rob', 'other', 'camp'); return pid !== null && pid !== undefined ? hit(pid, 'camp') : (K.log(STR.none, 'bad'), false); }
    if (!L.length) { K.log(STR.none, 'bad'); return false; }
    open(STR.passersTitle, STR.passersText, L.map((pid) => { const p = P(pid); return O('p:' + pid, nameOf(p), ''); }).concat([O('leave', STR.leave, STR.leaveNote)]), { list: where });
    return true;
  }
  function uiAct(v) {
    const [a, b] = String(v).split(':'), s = S();
    let r = false;
    switch (a) {
      case 'p': r = s.scene === 'town' && streetList('rob').includes(+b) && hit(+b, 'street'); break;
      case 'pass': r = s.scene === 'town' && listMenu('street'); break;
      case 'camp': r = s.scene === 'wild' && campNode(s.loc) && night() && listMenu('camp'); break;
      case 'cap': r = capMenu(+b); break;
      case 'loose': return sellLoose(+b);
      case 'wait': return payRansom();
      case 'rescue': return goRescue();
    }
    if (r) K.commit(); else K.emit();
    return r;
  }
  // 路上（black.js 埋伏抽到行人時呼叫）：30% 換成具名路人；回 true＝這裡接手開了事件
  function road(loc) {
    const s = S(), A = BK() && BK().AMB[loc]; if (!A || K.wrnd('hand:road', s.t, 0) >= C.ROAD_P) return false;
    const pid = poolPick('rob', anchorTown(loc), 'road'); if (pid === null || pid === undefined) return false;
    return hit(pid, 'road', { road: A.road });
  }

  // ================= 夜裡上門的兩個選項（6.2、6.7；入口、對象、在場機率歸 DEV-NPC-B2 的 D.NIGHT_OPTS，這裡只加兩筆） =================
  // 搶櫃：一棟一晚一次；他在＝當面搶（他認得你），不在＝照發現率擲。迷昏帶走：他不在就白跑一趟；在就開下手事件（只給下藥）
  (D.NIGHT_OPTS = D.NIGHT_OPTS || []).push(
    { id: 'till', act: 'rob', label: STR.till, sub: STR.tillSub, run: (p, B, here, bid) => {
      const x = X(), L = LAW(), nt = K.dayOf(S().t - 300); x.till = x.till || {}; // 05:00 換一晚
      if (x.till[bid] === nt) return STR.tillEmpty;
      const r = door('till', p.pid, { seen: here || (!!L && u('till-seen') < L.pDetect({ loc: S().loc })) }); if (!r) return STR.doorCant;
      x.till[bid] = nt; K.passTime(0.5, { exposure: 'town' });
      const t = tx(here ? STR.tillFace : STR.tillGot, { n: r.n, who: full(p) }); K.log(t, 'bad'); return t;
    } },
    { id: 'drug', act: 'knockout', label: STR.doorDrug, sub: STR.doorDrugSub, run: (p, B, here) => {
      if (!here) { K.passTime(0.5, { exposure: 'town' }); const t = tx(STR.doorNo, { who: full(p) }); K.log(t, 'bad'); return t; }
      S().event = null; // 從「打點」面板進來：先收掉面板，再開下手事件
      return door('drug', p.pid, { seen: false }) ? '' : STR.doorCant;
    } });

  return {
    C, X, streetList, poolList, poolPick, pick, menu, downMenu, hit, choose, take, release, capOf, capMenu, dose, payRansom, ransomHere, sellLoose, looseOk,
    snatchRoll, rescueQ, goRescue, door, road, after, streetBtn, townHtml, wildHtml, bldBtn, uiAct, campNode,
  };
})();
