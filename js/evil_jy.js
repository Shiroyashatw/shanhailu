/* 《山海錄》九幽殿、販人四階、九尾樓（DEV-14；依據 docs/specs/SPEC-EVIL.md v0.2 第 3、5.3、6.5、7、8、9.7 節；SPEC-03 第 7–8 節）
 * 資料在 js/evil_jy_data.js（D.JY、D.JY_STR）；邪派共用的門路、投名狀、契印、認出、脫離、追殺在 js/evil.js；世界人路、攔阻、窗口、救人在 js/renlu.js（本檔不重寫）。
 * 本檔：
 *   九幽殿：殺手單（寄魂鋪每 3 wday 一張，目標只限欠契的人）、交邪物材料（功績的另一條路）、升正式時的通邪、對面「預警」（鴉巢聽到 → 找到他勸他走）。
 *   販人四階：把風（在後巷口、渡陰關、關外難民營站班）、押手（帶出 → 走到交接點 → 交接；路上任何時候能放行）、掌帳（替世界湊好的單議價抽一成）、
 *     分櫃（自己開單：雇人押或自己押；牙行當家的優先單）、自帶單（押手以上把扛來的人放進帳本）、cover_guan、暴露與被查到、回頭（退線）。
 *   九尾樓：後巷一棟（js/black_data.js 的 houxiang_4）：打聽、留宿（最小版）、贖身、交接。
 * 硬性寫法：販人只以帳本呈現（名單、人數、契價、帳、交接、帳結），交接之後不描寫；名單一律 SHL_RENLU.fill（pickable('traffic')，18 歲以上）；
 *   殺手單 pickable('hit_order')；留宿只從樓裡自願營生的人（willing）挑，人契（renqi）、被迷昏與被綁的人永遠不在名單上，九尾樓沒有任何迷藥的選項。
 *   一天能經手的人數有上限（押手每 wday 2 單、掌帳 3 單、分櫃 1 單；每單照買主的人數，最多 6 人；人手池每 wday 補 3、上限 24）。
 * 擲骰一律世界擲骰（K.wrnd，標籤 jy:），不動 S.rng。存檔（讀用預設、寫才建立）：S.evil.jy（殺手單、材料）、S.renlu（SPEC-03 8.1 的欄位＋book、esc）、
 *   S.world.renlu.qlw（樓裡自願營生的人）、S.qlBuff（舒坦到幾時）。
 */
'use strict';

window.SHL_JY = (function () {
  const G = window.SHL, D = window.SHL_DATA, TM = window.SHL_TIME, RT = window.SHL_ROUTE, E = window.SHL_EVIL, N = window.SHL_NPC, RL = window.SHL_RENLU;
  if (!G || !D.JY || !RT || !E || !N || !RL) return null;
  const K = G._k, C = D.JY, RC = C.RL, STR = D.JY_STR, F = 'jiuyou', BY = D.RENLU.BUYERS, R = D.ROUTES.jiuyou;
  const LAW = () => window.SHL_LAW, FAV = () => window.SHL_FAVOR, DY = () => window.SHL_DYN, HD = () => window.SHL_HAND;
  const tx = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v && v[k] !== undefined ? v[k] : m));
  const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const S = () => K.S;
  const day = () => K.dayOf(S().t);
  const wday = () => TM.wdayOf(S().t);
  const night = () => K.phaseOf(S().t) === 'night';
  const rank = () => RT.rankOf(F);
  const ok = { ok: true }, no = (why) => ({ ok: false, why });
  const LIVE = { on: 1, acting: 1, res: 1 };
  const nodeName = (id) => (D.NODES[id] ? D.NODES[id].name : id);
  const say = (t, c) => { K.log(t, c); return c !== 'bad'; };

  // ================= 存檔 =================
  const JB = { n: 0, hit: null, warn: null, mat: [0, 0] };
  function JX(w) {
    const s = S();
    if (!s.evil || !s.evil.jy) { if (!w) return JB; E.XW().jy = JSON.parse(JSON.stringify(JB)); }
    return s.evil.jy;
  }
  const RB = { tier: 0, shifts: 0, ordersDone: 0, periodsOk: 0, supply: { guan: 0, cult: 0, bone: 0, ql: 0 }, guanOrders: 0, cover_guan: false, ledgerHeld: false,
    routeCut: { guan: false, cult: false, ql: false }, book: [], esc: [], pool: 0, poolWd: -1, pend: null, keep: null, ownDay: -1, prio: null, period: -1, periodN: 0,
    shiftN: null, turned: 0, confessed: false, swallow: false, seq: 0, n: 0 };
  function RX() {
    const s = S(); if (!s.renlu || typeof s.renlu !== 'object') s.renlu = {};
    Object.keys(RB).forEach((k) => { if (s.renlu[k] === undefined) s.renlu[k] = JSON.parse(JSON.stringify(RB[k])); });
    return s.renlu;
  }
  const tier = () => (S().renlu && S().renlu.tier) || 0;
  const u = (tag, a) => K.wrnd('jy:' + tag, a === undefined ? S().t : a, (S().evil && S().evil.jy ? JX().n++ : 0));
  const ur = (tag) => K.wrnd('jy:' + tag, S().t, RX().n++);

  // ================= 人 =================
  const PPL = () => (N.ensure() ? S().world.people : {});
  const P = (pid) => PPL()[pid] || null;
  const full = (p) => p.sur + p.given;
  const alive = (p) => !!p && !!LIVE[p.status];
  const fixedSeat = (p) => !!(p.seat && D.SEATS[p.seat] && D.SEATS[p.seat].fixed);
  const townName = (t) => nodeName(t);

  // ================= 5.3 升正式：通邪（王法、軍規各 +15） =================
  TM.on('route.rank', (e) => {
    if (e.f !== F || e.rank !== 1 || !LAW()) return;
    LAW().addW('wang', 'consort', { dw: C.FORMAL_W }); LAW().addW('jun', 'consort', { dw: C.FORMAL_W });
    K.log(STR.formal, 'bad');
  });
  // 門功：可加可減，減時不跌破已達的門檻（SPEC-EVIL 4.4）
  function rep(n) { if (rank() < 0 || !n) return; if (n < 0) n = -Math.min(-n, Math.max(0, K.repOf(F) - RT.repNeed(F, rank()))); if (n) RT.gainRep(F, n); }

  // ================= 5.3.1 殺手單 =================
  // 欠契的人：生成時就帶的旗標（用人的編號擲世界骰，等於一出生就決定；抽中時寫進 p.debtor）
  const debtor = (p) => !!p.debtor || K.wrnd('jy:debtor', p.pid, 0) < C.HIT.debtorP;
  // 不會指到的人：過不了 canTarget（孩童、未滿 18）、劇情固定人物、有職位的人、你認得的人（met ≥ 3）；E.targets 已排除職位與死人
  function hitOk(p) { return alive(p) && !p.seat && !fixedSeat(p) && (p.met || 0) < 3 && N.canTarget('hit_order', p).ok; }
  function hitPool(town) { let L = []; for (let n = 4; n <= 16 && !L.length; n += 4) L = E.targets('hit_order', town, n).map(P).filter((p) => p && hitOk(p) && debtor(p)); return L; }
  function card() {
    const x = JX(true), wd = wday(), id = Math.floor(wd / C.HIT.every);
    if (x.hit && (x.hit.st === 'taken' || x.hit.id === id)) return x.hit;
    const T = C.HIT.towns, t0 = Math.floor(K.wrnd('jy:hit:t', id, 0) * T.length);
    let p = null, town = null;
    for (let i = 0; i < T.length && !p; i++) { town = T[(t0 + i) % T.length]; const L = hitPool(town); if (L.length) p = L[Math.floor(K.wrnd('jy:hit:p', id, i) * L.length)]; }
    if (!p) { x.hit = { id, st: 'none' }; return x.hit; }
    p.debtor = true; p.tie = true;
    x.hit = { id, pid: p.pid, town, what: STR.hitWhat[Math.floor(K.wrnd('jy:hit:w', id, 0) * STR.hitWhat.length)], st: 'open', due: null };
    return x.hit;
  }
  const hitLive = () => { const h = JX().hit; return h && h.st === 'taken' ? h : null; };
  const oathAlt = () => { const o = E.X().oath; return !!o && o.f === F && o.alt; };
  function canTakeHit() {
    const h = card(), s = S();
    if (h.st !== 'open') return no(STR.hitNone);
    if (rank() < 0 && !oathAlt()) return no(STR.hitWho);
    if (!(s.scene === 'town' && s.townTab === C.JH)) return no(tx(STR.hitNotHere, { name: '寄魂鋪', town: '後巷' }));
    if (!hitOk(P(h.pid))) return no(STR.hitGone);
    return ok;
  }
  function takeHit() {
    const c = canTakeHit(); if (!c.ok) return say(c.why, 'bad');
    const h = JX().hit; h.st = 'taken'; h.due = day() + C.HIT.days;
    return say(tx(STR.hitTook, { name: full(P(h.pid)), town: townName(h.town), d: C.HIT.days }));
  }
  function canDoHit() {
    const h = hitLive(); if (!h) return no(STR.hitNone);
    const p = P(h.pid); if (!hitOk(p)) return no(STR.hitGone);
    if (S().loc !== h.town || S().scene === 'wild') return no(tx(STR.hitNotHere, { name: full(p), town: townName(h.town) }));
    return { ok: true, h, p };
  }
  // 辦：不寫過程。殺良（街上在場機率照 SHL_HAND 的 V），走 npc.kill（出缺、墳、世間誌）
  function doHit() {
    const c = canDoHit(); if (!c.ok) return say(c.why, 'bad');
    const { h, p } = c, s = S(), L = LAW(), V = D.HAND ? D.HAND.V.street[night() ? 1 : 0] : 1;
    K.passTime(0.5, { exposure: 'town' }); if (s.dead) return false;
    const seen = u('hit:seen') < V, detected = seen && L && u('hit:det') < L.pDetect({ loc: h.town });
    if (L) L.act('kill_innocent', { victim: ['innocent'], seen, detected, loc: h.town });
    N.kill(p.pid, { by: 'player' });
    s.silver += C.HIT.silver; rep(C.HIT.rep[Math.max(0, rank())] || C.HIT.rep[0]); RT.tally('jy:hit');
    const x = E.XW(); x.kills = x.kills || {}; x.kills[F] = (x.kills[F] || 0) + 1;
    if (DY()) DY().addPulse(h.town, { O: C.HIT.O });
    bounty(p, h.town);
    h.st = 'done'; TM.emit('jy.hit', { pid: p.pid });
    return say(tx(STR.hitDone, { n: C.HIT.silver }), 'bad') || true;
  }
  // 他的親屬在委託板貼「懸賞兇手」（私人委託；揭發牙行時算有了結果）
  function bounty(p, town) {
    const P0 = PPL(), kin = (p.kin && alive(P0[p.kin])) || Object.keys(P0).some((id) => P0[id].kin === p.pid && alive(P0[id]));
    if (!kin) return;
    S().quests.push({ id: 'jyb' + p.pid, town, kind: 'jy_bounty', extra: true, fixed: false, prog: 0, need: 1, status: 'open', g: '懸', ic: 'parcel',
      title: tx(STR.bounty, { name: full(p) }), where: tx(STR.bountyWhere, { name: full(p) }), reward: C.HIT.bounty, rep: 0, due: day() + 30 });
  }
  TM.on('law.deed', (e) => { if (e && e.id === 'expose_trader') S().quests.forEach((q) => { if (q.kind === 'jy_bounty' && q.status === 'active') { q.status = 'done'; q.prog = q.need; q.due = null; } }); });
  // 搬走（世間誌「遷走」）：放他走、預警都用
  function moveAway(p) { const d = day(); p.status = 'gone'; N._t.bio(p, d, 'migrate'); N._t.chron(p, 'migrate', d); N._t.archive(p); N._t.touch(); }
  function letHit() {
    const c = canDoHit(); if (!c.ok) return say(c.why, 'bad');
    const { h, p } = c, s = S();
    moveAway(p); h.st = 'let'; rep(C.HIT.letRep);
    s.hostility = s.hostility || {}; s.hostility.jiuyou = clamp((s.hostility.jiuyou || 0) + C.HIT.letHunt, 0, 100);
    return say(tx(STR.hitLetDone, { name: full(p) }));
  }
  // 交邪物材料：一份＝神骨碎片 ×1＋血苔 ×3；外圍交滿 3 份、正式交滿 5 份算那一階的功績
  function canMat() {
    if (rank() < 0 || rank() >= 2) return no(STR.hitWho);
    if (!(S().scene === 'town' && S().townTab === C.JH)) return no(tx(STR.hitNotHere, { name: '寄魂鋪', town: '後巷' }));
    if (Object.keys(C.MAT.give).some((k) => K.countItem(k) < C.MAT.give[k])) return no(STR.matLack);
    return ok;
  }
  function giveMat() {
    const c = canMat(); if (!c.ok) return say(c.why, 'bad');
    const x = JX(true), i = rank(), need = C.MAT.need[i];
    Object.keys(C.MAT.give).forEach((k) => K.removeItem(k, C.MAT.give[k]));
    x.mat[i] = (x.mat[i] || 0) + 1; rep(C.MAT.rep);
    K.log(tx(STR.matDone, { have: x.mat[i], need }), 'good');
    if (x.mat[i] >= need && RT.feat(F, R.gates[i + 1].feat.id)) K.log(STR.matFeat, 'good');
    return true;
  }

  // ================= 9.7 對面：預警 =================
  function crowAsk() {
    const h = card(), p = h.pid !== undefined && P(h.pid);
    if (!(h.st === 'open' || h.st === 'taken') || !hitOk(p)) { K.log(STR.crowNone); return STR.crowNone; }
    JX(true).warn = h.id;
    const t = tx(STR.crowGot, { name: full(p), town: townName(h.town) }); K.log(t, 'good'); return t;
  }
  function canWarn() {
    const x = JX(), h = x.hit; if (!h || x.warn !== h.id || !(h.st === 'open' || h.st === 'taken')) return no(STR.nothing);
    const p = P(h.pid); if (!alive(p) || !N.canTarget('jy_warn', p).ok) return no(STR.hitGone);
    if (S().loc !== h.town || S().scene === 'wild') return no(tx(STR.hitNotHere, { name: full(p), town: townName(h.town) }));
    return { ok: true, h, p };
  }
  function warn() {
    const c = canWarn(); if (!c.ok) return say(c.why, 'bad');
    const { h, p } = c, L = LAW();
    K.passTime(0.5, { exposure: 'town' }); if (S().dead) return false;
    moveAway(p); h.st = 'warned'; JX().warn = null;
    if (L) L.act('warn_hit', { seen: true });
    K.addRep('crow', C.WARN.crow);
    const pl = FAV() && FAV().placeOf(h.town); if (pl) FAV().add(pl, C.WARN.favor, 'jy_warn');
    TM.emit('jy.warn', { pid: p.pid });
    return say(tx(STR.warned, { name: full(p) }), 'good');
  }

  // ================= 第 7 節 販人四階 =================
  const KR = () => RT.karmaTier();
  const BAD = ['bad', 'xiong'];
  const KL = (list) => tx(STR.need.karma, { list: list.map((k) => D.LAW_STR.karma[k]).join('、') });
  // 進階條件（SPEC-03 8.3）：任一階都不是九幽殿升階的條件
  function upLack(t) {
    const r = RX(), out = [], rk = rank();
    if (t === 1) { if (rk < 0) out.push(tx(STR.need.rank, { rank: R.ranks[0] })); if (!BAD.includes(KR())) out.push(KL(BAD)); }
    if (t === 2) { if (!(rk >= 1 || (rk >= 0 && r.shifts >= RC.SHIFT.up))) out.push(tx(STR.need.rank, { rank: R.ranks[1] }) + '／' + tx(STR.need.shifts, { have: r.shifts, n: RC.SHIFT.up })); if (!BAD.includes(KR())) out.push(KL(BAD)); }
    if (t === 3) { if (rk < 1) out.push(tx(STR.need.rank, { rank: R.ranks[1] })); if (KR() !== 'xiong') out.push(KL(['xiong'])); if (r.ordersDone < RC.UP.orders) out.push(tx(STR.need.orders, { have: Math.floor(r.ordersDone * 10) / 10, n: RC.UP.orders })); }
    if (t === 4) { if (rk < 2) out.push(tx(STR.need.rank, { rank: R.ranks[2] })); if (KR() !== 'xiong') out.push(KL(['xiong'])); if (r.periodsOk < RC.UP.periods) out.push(tx(STR.need.periods, { have: r.periodsOk, n: RC.UP.periods })); if (r.swallow) out.push(STR.need.swallow); }
    return out;
  }
  const atYH = () => S().scene === 'town' && S().townTab === C.YH;
  const yhShut = () => RL.X().shutUntil >= day();
  function canUp() {
    const t = tier() + 1; if (t > 4) return no('');
    if (!atYH()) return no(STR.ledgerWhere);
    const l = upLack(t); return l.length ? no(l.join('、')) : ok;
  }
  function up() {
    const c = canUp(); if (!c.ok) return say(c.why, 'bad');
    const r = RX(); r.tier++;
    if (r.tier >= 3) r.ledgerHeld = true;
    if (r.tier === 3 && r.period < 0) r.period = day();
    return say(r.tier === 1 ? STR.joined : tx(STR.upped, { tier: STR.tier[r.tier] }), 'bad') || true;
  }

  // ----- 暴露（SPEC-03 8.4）：p × S_pub（後巷算渡陰關、野外 1.0）× cover_guan 0.5 × 九尾樓 0.7 → 進盤查；放棄抵抗＝被抓，照 7.6 多兩樣 -----
  const pubOf = (loc) => { const L = LAW(); const t = loc === 'houxiang' ? 'duyin' : loc; return L && D.NODES[t] && D.NODES[t].kind === 'town' ? L.sPub(t) : 1; };
  function expose(p0, o) {
    const L = LAW(), s = S(); if (!L) return false;
    const r = RX(), b = o.buyer, loc = s.loc;
    const p = p0 * pubOf(loc) * (b === 'bing' && r.cover_guan && L.jurAt(loc === 'houxiang' ? 'duyin' : loc) === 'wang' ? RC.EXPOSE.cover : 1) * (b === 'qinglou' ? RC.EXPOSE.ql : 1);
    if (ur('expose') >= p) return false;
    const jur = ['wang', 'jun'].includes(L.jurAt(loc)) ? L.jurAt(loc) : 'wang';
    K.log(STR.exposed, 'bad'); s.overlay = null;
    L.openCheck(loc, jur, (o.charges || ['traffick']).map((id) => ({ id })), { title: STR.exposeTitle, felony: true, then: 'enter' });
    if (s.event) { s.event.jyCaught = true; s.event.jyPids = (o.pids || []).slice(); }
    return true;
  }
  // 7.6 被抓或被揭發：渡陰關好感 −40；名單上每個人的家鄉 −10；親屬記仇（血仇 6）
  function caught(pids) {
    const F0 = FAV(); if (F0) { const pd = F0.placeOf('duyin'); if (pd) F0.add(pd, RC.CAUGHT.duyin, 'jy_caught'); }
    const P0 = PPL();
    (pids || []).forEach((pid) => {
      const p = P(pid); if (!p) return;
      const pl = F0 && F0.placeOf(p.town); if (pl) F0.add(pl, RC.CAUGHT.home, 'jy_caught');
      if (N.relAdd) Object.keys(P0).forEach((id) => { const q = P0[id]; if (alive(q) && (q.kin === pid || p.kin === q.pid) && N.ageTier(q) !== 'child') N.relAdd(q.pid, 'chou', Math.max(0, RC.CAUGHT.kin - (N.rel(q.pid).chou || 0)), 'jy_caught'); });
    });
  }
  TM.on('law.choose', (e) => { const ev = S() && S().event; if (!ev || !ev.jyCaught || e.law !== 'check' || e.k !== 'c_accept') return; caught(ev.jyPids); });
  // 被揭發（帳頁累計 3 張）：白虎軍切割、補辦通緝（至少「通緝」檔）；端窩：帳本被抄
  function cutLoose() {
    const L = LAW(), r = S().renlu; if (!r || !(r.tier >= 1)) return;
    r.cover_guan = false;
    if (L && !(S().wanted.wang && S().wanted.wang.tier >= 1)) L.addW('wang', 'traffick', {});
    caught([]);
  }
  TM.on('renlu.exposed', cutLoose);
  TM.on('renlu.raid', () => { const r = S().renlu; if (r && r.tier >= 3) { r.ledgerHeld = false; cutLoose(); } });

  // ----- 帳本 -----
  function page(o) {
    const r = RX(), pg = Object.assign({ i: ++r.seq, day: day() }, o);
    r.book.push(pg); while (r.book.length > RC.BOOK) r.book.shift();
    return pg;
  }
  const pageOf = (id) => RX().book.find((g) => g.oid === id) || null;
  const escPay = (b, n) => Math.round(n * (4 + 2 * BY[b].h) * BY[b].k);
  function supplied(b, n) {
    const r = RX(), k = BY[b].key; r.supply[k] = (r.supply[k] || 0) + n; r.sold = (r.sold || 0) + n; // 墓誌銘「經他手賣出的」
    if (b === 'bing') { r.guanOrders++; if (r.guanOrders >= RC.COVER.orders && r.supply.guan >= RC.COVER.heads) r.cover_guan = true; }
  }
  // 人手池（SPEC-03 10.10）：每 wday 補 3、上限 24、不超過難民棚
  function pool() { const r = RX(), wd = wday(), camp = (S().world.refugee && S().world.refugee.camp) || 0; if (r.poolWd !== wd) { r.pool = Math.min(RC.POOL.cap, r.pool + RC.POOL.add * Math.max(1, r.poolWd < 0 ? 1 : wd - r.poolWd)); r.poolWd = wd; } r.pool = Math.min(r.pool, camp); return r.pool; }
  // 單號跟世界的單共用流水號（存檔裡不會撞號）
  function newEsc(b, n, extra) {
    const r = RX(), o = Object.assign({ id: 'p' + (++RL.X().seq), by: 'player', buyer: b, pids: [], route: BY[b].route, stage: 'gather', t0: day(), due: day() + RC.DUE }, extra || {});
    RL.fill(o, Math.min(n, pool())); r.pool -= o.pids.length;
    return o.pids.length ? o : null;
  }
  const from = (p) => (p.town === 'yizhan' ? STR.from[2] : p.ref && p.town === 'duyin' ? STR.from[K.wrnd('jy:from', p.pid, 0) < 0.5 ? 0 : 1] : STR.from[3]);

  // ----- 把風（站班）：在後巷口、渡陰關、關外難民營，黑夜 3 小時，一夜 ≤3 班 -----
  const spots = () => RC.SHIFT.at.map((x) => RL.nodeOf(x));
  const nightKey = () => K.dayOf(S().t - 300);
  function canShift() {
    const r = S().renlu || {};
    if (!(r.tier >= 1)) return no(STR.shiftTier);
    if (!spots().includes(S().loc)) return no(STR.shiftWhere);
    if (!night()) return no(STR.shiftDay);
    if (r.shiftN && r.shiftN.k === nightKey() && r.shiftN.n >= RC.SHIFT.max) return no(STR.shiftCap);
    return ok;
  }
  function shift(ev) {
    const c = canShift(); if (!c.ok) return say(c.why, 'bad');
    const r = RX(), L = LAW(), s = S();
    if (!r.shiftN || r.shiftN.k !== nightKey()) r.shiftN = { k: nightKey(), n: 0 };
    r.shiftN.n++;
    K.passTime(RC.SHIFT.h, { exposure: D.NODES[s.loc] && D.NODES[s.loc].kind === 'town' ? 'town' : 'outdoor' }); if (s.dead) return false;
    if (L) { L.act('renlu_enter', { seen: true }); L.act('renlu_shift', { seen: true }); } // 販人一律當作有人知道
    r.shifts++;
    if (ev && ur('near') < RC.SHIFT.near) { ev.dyn.text = STR.near; ev.dyn.opts = [O('sh_report', STR.report, STR.reportNote), O('sh_quiet', STR.quiet, STR.quietNote)]; return true; }
    return shiftPay(ev, 1);
  }
  function shiftPay(ev, m) {
    const n = RC.SHIFT.pay * m; S().silver += n;
    const t = tx(STR.shiftDone, { n }); if (ev) { ev.result = t; ev.dyn.opts = []; }
    K.log(t, 'bad');
    expose(RC.EXPOSE.shift, { charges: ['traffick', 'consort'] });
    return true;
  }

  // ----- 押手：牙行當家每 wday 派 2 單 → 帶出（1 小時）→ 走到交接點 → 交接 -----
  function pend() {
    const r = RX(), wd = wday(), n = RC.PENDING[Math.min(r.tier, 2)] || 0, ks = Object.keys(BY);
    if (!r.pend || r.pend.wd !== wd) r.pend = { wd, list: Array.from({ length: n }, (_, i) => { const b = ks[Math.floor(K.wrnd('jy:pend', wd, i) * ks.length)]; return { id: i, buyer: b, n: BY[b].n[0] + Math.floor(K.wrnd('jy:pendn', wd, i) * (BY[b].n[1] - BY[b].n[0] + 1)), took: false }; }) };
    return r.pend.list;
  }
  function canTakeEsc(i) {
    const q = pend()[i]; if (!q || q.took) return no(STR.pendNone);
    if (tier() < 2) return no(tx(STR.need.rank, { rank: STR.tier[2] }));
    if (!atYH()) return no(STR.ledgerWhere);
    if (yhShut()) return no(D.RENLU_STR.whyShut);
    if (pool() < 1) return no(STR.takeNoPool);
    return ok;
  }
  // 帶出：名單上的人變 missing、世間誌 taken、尋人帖（照 SHL_RENLU.take）；販人一律當作有人知道
  function startEsc(o, own) {
    const L = LAW(), r = RX();
    K.passTime(1, { exposure: 'town' }); if (S().dead) return false;
    RL.take(o); if (o.stage !== 'move') return false;
    o.own = own || null; r.esc.push(o);
    if (L) L.act('renlu_order', { seen: true, n: o.pids.length });
    page({ oid: o.id, kind: own ? 'own' : 'escort', buyer: o.buyer, pids: o.pids.slice(), n: o.pids.length, P: BY[o.buyer].P, F: o.pids.length * BY[o.buyer].P, mine: 0, st: 'move' });
    return true;
  }
  function takeEsc(i) {
    const c = canTakeEsc(i); if (!c.ok) return say(c.why, 'bad');
    const q = pend()[i], o = newEsc(q.buyer, q.n); if (!o) return say(STR.takeNoPool, 'bad');
    q.took = true;
    if (startEsc(o)) K.log(STR.took, 'bad');
    return true;
  }
  const escOf = (id) => (S().renlu && S().renlu.esc || []).find((o) => o.id === id) || null;
  const escLive = () => (S().renlu && S().renlu.esc || []).filter((o) => o.stage === 'move');
  function canHand(id) {
    const o = escOf(id); if (!o || o.stage !== 'move') return no(STR.nothing);
    if (S().loc !== BY[o.buyer].hand.loc) return no(tx(STR.handWhere, { at: STR.handAt[o.buyer] }));
    return { ok: true, o };
  }
  function hand(id) {
    const c = canHand(id); if (!c.ok) return say(c.why, 'bad');
    const o = c.o, r = RX(), s = S(), b = o.buyer, n = o.pids.length, F0 = n * BY[b].P;
    if (BY[b].hand.loc === 'houxiang') { K.passTime(BY[b].h, { exposure: 'outdoor' }); if (s.dead) return false; }
    RL.handoff(o); r.esc = r.esc.filter((y) => y !== o);
    const pay = o.own === 'self' ? Math.round(F0 * (1 - RC.TAU)) - RC.WATCH_WAGE : escPay(b, n);
    s.silver += pay; if (!o.own) r.ordersDone++;
    supplied(b, n); r.periodN++;
    const pg = pageOf(o.id); if (pg) { pg.st = 'paid'; pg.mine = pay; }
    K.log(tx(STR.handDone, { n: pay }), 'bad');
    expose(o.own ? RC.EXPOSE.own : RC.EXPOSE[b], { buyer: b, pids: o.pids, charges: BY[b].charges });
    return true;
  }
  // 放行（7.7）：整單放走 → 救下（rescue_sold 重善，每季照規矩只計 2 件）、九幽殿追殺 +20、記一次反水
  function free(id) {
    const o = escOf(id); if (!o || o.stage !== 'move') return say(STR.nothing, 'bad');
    const r = RX(), s = S();
    RL.rescue(o.pids.slice(), 'free'); o.stage = 'cut'; r.esc = r.esc.filter((y) => y !== o);
    s.hostility = s.hostility || {}; s.hostility.jiuyou = clamp((s.hostility.jiuyou || 0) + RC.HUNT.free, 0, 100);
    r.turned++;
    const pg = pageOf(o.id); if (pg) pg.st = 'free';
    return say(STR.freed, 'good');
  }
  // 過了期限沒交接：人散了（回家，不算救下；這一單不算數）
  function lapse(o) {
    const d = day(), x = RL.X();
    o.pids.forEach((pid) => { const p = P(pid); if (!p || p.status !== 'missing') return; N._t.makeRoom(p.town); p.status = 'res'; N._t.bio(p, d, 'returned'); N._t.chron(p, 'returned', d); });
    x.posts = x.posts.filter((q) => !o.pids.includes(q.pid)); N._t.touch();
    o.stage = 'cut'; const pg = pageOf(o.id); if (pg) pg.st = 'cut';
    K.log(STR.lapse, 'bad');
  }

  // ----- 掌帳：帳上世界湊好的單（湊人中），議價（口才）、抽一成；每日 ≤3 單、1 小時一單 -----
  const keepLeft = () => { const r = RX(); if (!r.keep || r.keep.d !== day()) r.keep = { d: day(), n: 0 }; return RC.PENDING[3] - r.keep.n; };
  const keepable = () => RL.live().filter((o) => o.stage === 'gather' && o.by === 'world' && !o.kept && o.pids.length);
  function haggleP() { const H = RC.LEDGER; return clamp(H.a + H.kKou * (K.attrVal('kou') - 10) + H.kShuo * K.profLv('shuo'), H.lo, H.hi); }
  function canKeep(oid) {
    if (tier() < 3) return no(tx(STR.need.rank, { rank: STR.tier[3] }));
    if (!atYH()) return no(STR.ledgerWhere);
    if (keepLeft() <= 0) return no(tx(STR.keepCap, { n: RC.PENDING[3] }));
    const o = keepable().find((y) => y.id === oid); if (!o) return no(STR.keepNone);
    if (!o.pids.every((pid) => N.canTarget('jy_ledger', pid).ok)) return no(STR.selfNo);
    return { ok: true, o };
  }
  function keep(oid) {
    const c = canKeep(oid); if (!c.ok) return say(c.why, 'bad');
    const o = c.o, r = RX(), L = LAW(), n = o.pids.length;
    K.passTime(RC.LEDGER.h, { exposure: 'town' }); if (S().dead) return false;
    const p = Math.round(BY[o.buyer].P * (1 + (ur('haggle') < haggleP() ? 1 : -1) * RC.LEDGER.haggle));
    const pay = Math.round(RC.LEDGER.cut * n * p);
    S().silver += pay; o.kept = true; r.keep.n++; r.ledgerHeld = true; r.periodN++; r.sold = (r.sold || 0) + n;
    if (L) L.act('renlu_order', { seen: true, n });
    if (r.prio && r.prio.oid === o.id) r.prio = null;
    page({ oid: o.id, kind: 'keep', buyer: o.buyer, pids: o.pids.slice(), n, P: p, F: n * p, mine: pay, st: 'paid' });
    K.log(tx(STR.kept, { n: pay, p }), 'bad');
    expose(RC.EXPOSE.ledger, { buyer: o.buyer, pids: o.pids });
    return true;
  }

  // ----- 分櫃：自己開單（每日 1 單）：雇人押（押手工錢＋把風 24）或自己押（把風 24）；淨 F × 0.85 − 工錢 -----
  function canOwn(b) {
    if (tier() < 4) return no(tx(STR.need.rank, { rank: STR.tier[4] }));
    if (!atYH()) return no(STR.ledgerWhere);
    if (yhShut()) return no(D.RENLU_STR.whyShut);
    if (RX().ownDay === day()) return no(STR.ownCap);
    if (RX().routeCut[BY[b].key]) return no(tx(STR.cutDone, { buyer: BY[b].name }));
    if (pool() < 1) return no(STR.takeNoPool);
    return ok;
  }
  function own(b, how) {
    const c = canOwn(b); if (!c.ok) return say(c.why, 'bad');
    const r = RX(), L = LAW(), n = BY[b].n[0] + Math.floor(ur('own') * (BY[b].n[1] - BY[b].n[0] + 1));
    const o = newEsc(b, n); if (!o) return say(STR.takeNoPool, 'bad');
    r.ownDay = day();
    if (how === 'self') { if (startEsc(o, 'self')) K.log(STR.owned, 'bad'); return true; }
    // 雇人押：單交給世界的押送走（湊人 → 第 2 日黑夜押送 → 交接），交接了才帳結
    K.passTime(1, { exposure: 'town' }); if (S().dead) return false;
    o.by = 'self'; o.due = day() + 1; RL.X().orders.push(o); r.esc.push({ id: o.id, own: 'hire', buyer: b, pids: o.pids.slice(), stage: 'gather' }); // 存檔裡兩邊各一份：照 id 查世界的單
    if (L) L.act('renlu_order', { seen: true, n: o.pids.length });
    page({ oid: o.id, kind: 'own', buyer: b, pids: o.pids.slice(), n: o.pids.length, P: BY[b].P, F: o.pids.length * BY[b].P, mine: 0, st: 'gather' });
    K.log(STR.owned, 'bad'); return true;
  }
  function settleHire() {
    const r = S().renlu; if (!r || !r.esc || !r.esc.length) return;
    const x = RL.X();
    r.esc.filter((o) => o.own === 'hire').forEach((o) => {
      const w = x.orders.find((y) => y.id === o.id), pg = pageOf(o.id);
      if (w) { if (pg && w.stage === 'move') pg.st = 'move'; return; }
      const got = x.held.filter((h) => h.oid === o.id).map((h) => h.pid), b = o.buyer, n = got.length;
      if (n) {
        o.pids = got;
        const pay = Math.round(n * BY[b].P * (1 - RC.TAU)) - escPay(b, n) - RC.WATCH_WAGE;
        S().silver += pay; supplied(b, n); r.periodN++;
        if (pg) { pg.st = 'paid'; pg.mine = pay; }
        K.log(tx(STR.handDone, { n: pay }), 'bad');
        expose(RC.EXPOSE.own, { buyer: b, pids: o.pids, charges: BY[b].charges });
      } else if (pg) pg.st = 'cut';
      r.esc = r.esc.filter((y) => y !== o);
    });
  }

  // ----- 自帶單（6.5）：押手、掌帳把扛來的人放進帳本（契價 × 0.6，算 0.2 單）；分櫃照自營（契價 × 0.85） -----
  const carried = () => { const H = HD(); return H && S().hand ? H.X().carry : []; };
  function canSelf(pid, b) {
    const c = carried().find((y) => y.pid === pid), p = P(pid);
    if (tier() < 2) return no(tx(STR.need.rank, { rank: STR.tier[2] }));
    if (!atYH()) return no(STR.ledgerWhere);
    if (!c || !p || c.seat || p.seat || !N.canTarget('jy_self', p).ok || !N.canTarget('traffic', p).ok || !BY[b]) return no(STR.selfNo);
    return { ok: true, c };
  }
  function selfIn(pid, b) {
    const c = canSelf(pid, b); if (!c.ok) return say(c.why, 'bad');
    const H = HD(), hx = H.X(), r = RX(), s = S(), L = LAW(), t4 = r.tier >= 4;
    hx.carry = hx.carry.filter((y) => y !== c.c); hx.held = hx.held.filter((y) => y.pid !== pid); hx.ransom = hx.ransom.filter((y) => y.pid !== pid);
    if (K.countItem('sack_person') > hx.carry.length) K.removeItem('sack_person', 1);
    hx.sold.push({ pid, buyer: b, day: day(), self: true }); // 併進同一個買主的下一張世界單（交接、窗口照走，也就救得回來）
    const pay = Math.round(BY[b].P * (t4 ? RC.SELF.own : RC.SELF.price));
    s.silver += pay; r.sold = (r.sold || 0) + 1; if (!t4) r.ordersDone += RC.SELF.share;
    if (L) L.act('renlu_order', { seen: true, n: 1 });
    page({ oid: 's' + pid, kind: 'self', buyer: b, pids: [pid], n: 1, P: BY[b].P, F: BY[b].P, mine: pay, st: 'paid' });
    return say(tx(STR.selfDone, { n: pay }), 'bad') || true;
  }

  // ----- 回頭（SPEC-03 8.7）：退線的條件 -----
  function backLack() {
    const r = RX(), out = [], t = r.tier, W = STR.backNeed;
    if (!r.turned) out.push(W.turn);
    if (!r.confessed) out.push(W.confess);
    if (rank() >= 0) out.push(W.left);
    if (t >= 3 && r.ledgerHeld) out.push(W.ledger);
    if (t >= 3 && !Object.values(r.routeCut).some(Boolean)) out.push(W.cut);
    if (t >= 4 && !Object.values(r.routeCut).every(Boolean)) out.push(W.cutAll);
    return out;
  }
  function back() {
    if (tier() < 1) return false;
    const l = backLack(); if (l.length) return say(l.join('、'), 'bad');
    const r = RX(); r.tier = 0; r.ledgerHeld = false; r.cover_guan = false;
    return say(STR.backDone, 'good');
  }
  function cut(k) { const r = RX(); if (tier() < 3 || r.routeCut[k] === undefined) return false; r.routeCut[k] = true; const b = Object.keys(BY).find((x) => BY[x].key === k); return say(tx(STR.cutDone, { buyer: BY[b].name })); }
  function confess() {
    const r = RX(), s = S(); if (r.tier < 1 || r.confessed) return null;
    r.confessed = true; r.ledgerHeld = false;
    if (rank() >= 0) { s.hostility = s.hostility || {}; s.hostility.jiuyou = clamp((s.hostility.jiuyou || 0) + RC.HUNT.confess, 0, 100); K.log(STR.confessHunt, 'bad'); }
    K.log(STR.confessed, 'good'); return STR.confessed;
  }

  // ================= 每日 =================
  TM.on('time.newDay', (e) => {
    const s = S(); if (!s || s.dead) return;
    const d = e.day, x = s.evil && s.evil.jy;
    if (x && x.hit && x.hit.st === 'taken' && d > x.hit.due) { x.hit.st = 'lapse'; rep(C.HIT.lapseRep); K.log(STR.hitLapse, 'bad'); }
    const r = s.renlu; if (!r || !r.book) return;
    r.esc.filter((o) => o.stage === 'move' && o.own !== 'hire' && d > o.due).forEach(lapse);
    r.esc = r.esc.filter((o) => o.stage === 'move' || o.own === 'hire');
    // 帳期（掌帳起）：每 3 日結一次，這一期有經手、沒吞帳＝一個帳期
    if (r.tier >= 3 && r.period >= 0 && d - r.period >= RC.UP.period) { if (r.periodN > 0 && !r.swallow) r.periodsOk++; r.period = d; r.periodN = 0; }
    // 分櫃：牙行當家的優先單（1 個 wday 內要接）
    if (r.tier >= 4) {
      if (r.prio && r.prio.d < d) { s.hostility.jiuyou = clamp((s.hostility.jiuyou || 0) + RC.HUNT.priority, 0, 100); K.log(tx(STR.prioLapse, { n: RC.HUNT.priority }), 'bad'); r.prio = null; }
      const o = RL.live().find((y) => y.by === 'world' && y.stage === 'gather' && !y.kept);
      if (o && !r.prio) r.prio = { d, oid: o.id };
    }
  });

  // ================= 九尾樓（第 8 節） =================
  const atQL = () => S().scene === 'town' && S().townTab === C.QL;
  // 樓裡自願營生的人：開棟後生成 3 位（渡陰關，20–38 歲，willing）；之後照世間誌的生老病死，少了再補
  function willing() {
    const x = RL.X(); x.qlw = (x.qlw || []).filter((pid) => alive(P(pid)));
    const t = N._t;
    for (let i = 0; x.qlw.length < C.LOU.willing && i < C.LOU.willing * 3; i++) {
      const q = t.genPerson(t.stream('jy:ql', (x.qlSeq = (x.qlSeq || 0) + 1)), { town: 'duyin', kind: 'res', age: C.LOU.age, day: day(), taken: (nm) => t.townTaken(nm, 'duyin') });
      Object.assign(q, { town: 'duyin', status: 'res', seat: null, faction: null, willing: true });
      const p = t.addPerson(q); t.resolveNick(p); p.tie = true; x.qlw.push(p.pid);
    }
    return x.qlw;
  }
  // 留宿的名單：只有自願營生的成年人；人契（renqi）、被迷昏、被扛著、被關著的人永遠不在上面
  function stayList() {
    const H = HD(), hx = H && S().hand ? H.X() : { carry: [], held: [] }, busy = new Set(hx.carry.concat(hx.held).map((c) => c.pid));
    return N.pickable('qiuwei', willing().map(P).filter((p) => p && p.willing && p.status === 'res' && !RL.renqi(p.pid) && !busy.has(p.pid))).map((p) => p.pid);
  }
  const cold = () => !!RL.X().cold;
  const stayCost = () => Math.round(C.LOU.stay * (LAW() ? LAW().priceMult({ type: 'inn' }) : 1) * (cold() ? C.LOU.cold : 1));
  function canStay() {
    if (!atQL()) return no(STR.qlShut);
    if (!G.isOpen(C.QL) || !night()) return no(STR.stayDay);
    if (S().silver < stayCost()) return no(D.EVIL_STR.noMoney);
    if (!stayList().length) return no(STR.stayNone);
    return ok;
  }
  // 留宿：系統挑一位（不給點選），一句結果，睡到 05:00；跟客棧一樣（疲累、寒意清零，生命回滿，侵蝕 −10），另加 12 小時「舒坦」
  function stay() {
    const c = canStay(); if (!c.ok) return say(c.why, 'bad');
    const s = S(), L = stayList(), cost = stayCost();
    s.silver -= cost; s.qlWho = L[Math.floor(K.wrnd('jy:stay', s.t, 0) * L.length)]; // 系統挑一位（不給點選）；畫面與日誌都不寫是誰
    let w = Math.floor(s.t / 1440) * 1440 + C.LOU.wake; if (w <= s.t) w += 1440;
    const h = (w - s.t) / 60;
    K.passTime(h, { food: 1.25 * h, fat: 0, noRegen: true, exposure: 'indoor', rest: 'bed', hpFloor: 1 });
    s.fat = 0; s.cold = 0; if (s.corrupt) s.corrupt = Math.max(0, s.corrupt - 10); s.hp = K.maxHp();
    s.qlBuff = s.t + C.LOU.buff.h * 60;
    return say(STR.stayDone, 'good');
  }
  TM.mod('fatMult', () => (S() && S().qlBuff > S().t ? C.LOU.buff.fat : 1));
  const redeemCost = (h) => (day() - h.d < BY.qinglou.ransomDay ? BY.qinglou.ransom[0] : BY.qinglou.ransom[1]);
  const roster = () => RL.X().held.filter((h) => h.buyer === 'qinglou' && N.canTarget('renlu_redeem', h.pid).ok);
  function redeem(pid) {
    const h = roster().find((y) => y.pid === pid), s = S(); if (!h || !atQL() || !G.isOpen(C.QL)) return false;
    const c = redeemCost(h), p = P(pid); if (s.silver < c) return say(D.EVIL_STR.noMoney, 'bad');
    s.silver -= c; RL.rescue([pid], 'redeem'); TM.emit('jy.redeem', { pid });
    return say(tx(D.RENLU_STR.redeemed, { n: c, name: full(p) }), 'good');
  }
  function ask() { if (!atQL() || !G.isOpen(C.QL)) return false; const s = S(), ex = cold() ? Math.ceil(D.RENLU.ASK.cost * (C.LOU.cold - 1)) : 0; if (s.silver < D.RENLU.ASK.cost + ex) return say(D.EVIL_STR.noMoney, 'bad'); s.silver -= ex; return RL.ask() !== null; }

  // ================= 畫面：九尾樓面板（ui.js 的 case 'qinglou'） =================
  const jb = (v, label, note, dis, tid) => '<button class="evopt' + (dis ? ' dis' : '') + '" ' + (dis ? 'disabled ' : '') + 'data-a="evil" data-v="jy:' + v + '" data-testid="' + tid + '">' + esc(label) + '<span>' + esc(note || '') + '</span></button>';
  function qlHtml(st) {
    const open = G.isOpen(C.QL), s = S(), out = [];
    const sc = canStay();
    out.push(jb('stay', STR.stay, sc.ok ? tx(STR.stayNote, { n: stayCost() }) : sc.why, !sc.ok, 'ql-stay'));
    out.push(jb('ask', STR.ask, tx(STR.askNote, { n: D.RENLU.ASK.cost + (cold() ? 1 : 0) }), !open, 'ql-ask'));
    escLive().filter((o) => o.buyer === 'qinglou').forEach((o) => out.push(jb('hand:' + o.id, STR.hand, tx(STR.pend, { buyer: BY.qinglou.name, n: o.pids.length }), false, 'ql-hand-' + o.id)));
    const L = roster();
    const rows = L.map((h) => { const p = P(h.pid), c = redeemCost(h); return p ? jb('redeem:' + h.pid, tx(STR.redeem, { name: full(p) }), tx(STR.redeemNote, { n: c }), !open || s.silver < c, 'ql-redeem-' + h.pid) : ''; }).join('');
    return '<div class="rtpanel" style="position:absolute;left:0;top:8px;width:784px" data-testid="ql-panel"><p class="sub">' + esc(open ? STR.qlText : STR.qlShut) + '</p><div class="rtacts">' + out.join('') + '</div>'
      + '<h3>' + STR.roster + '</h3>' + (rows ? '<div class="rtacts" data-testid="ql-roster">' + rows + '</div>' : '<p class="sub">' + STR.rosterNone + '</p>') + '</div>';
  }

  // ================= 畫面：帳本（RT.view；牙行的標頭、九幽殿的面板都打得開） =================
  const rb = (v, label, note, dis, tid) => '<button class="evopt' + (dis ? ' dis' : '') + '" ' + (dis ? 'disabled ' : '') + 'data-a="route" data-v="vx:' + v + '" data-testid="' + tid + '">' + esc(label) + '<span>' + esc(note || '') + '</span></button>';
  function pageHtml(g) {
    const names = (g.pids || []).map((pid) => { const p = P(pid); return p ? '<li>' + esc(full(p)) + '・' + N.ageOf(p) + ' 歲・' + esc(from(p)) + '</li>' : ''; }).join('');
    const row = (k, v) => '<tr><th>' + k + '</th><td>' + esc(v) + '</td></tr>';
    return '<div class="jypage" data-testid="jy-page-' + g.i + '" style="display:flex;gap:16px;border-top:1px solid #554;padding:6px 0"><ul style="flex:1;margin:0;padding-left:16px">' + names + '</ul>'
      + '<table style="flex:1"><tbody>' + row(tx(STR.page, { i: g.i }), STR.kind[g.kind]) + row(STR.pageBuyer, BY[g.buyer].name) + row(STR.pageN, g.n) + row(STR.pageP, g.P) + row(STR.pageF, g.F)
      + row(STR.pageMine, g.mine) + row(STR.pageRoute, STR.handAt[g.buyer]) + row(STR.pageDay, g.day) + row(STR.pageState, STR.state[g.st]) + '</tbody></table></div>';
  }
  function ledgerHtml() {
    const r = RX(), t = r.tier;
    let h = '<p class="sub" data-testid="jy-status">' + esc(tx(STR.status, { tier: STR.tier[t], shifts: r.shifts, orders: Math.floor(r.ordersDone * 10) / 10, periods: r.periodsOk, pool: pool(), cover: r.cover_guan ? STR.yes : STR.no })) + '</p>';
    const acts = [];
    if (t < 4) { const c = canUp(); acts.push(rb('up', t ? tx(STR.up, { tier: STR.tier[t + 1] }) : STR.join, c.ok ? (t ? '' : STR.joinNote) : c.why, !c.ok, 'jy-up')); }
    h += '<div class="rtacts">' + acts.join('') + '</div>';
    if (t >= 2) {
      h += '<h3>' + STR.pendHead + '</h3>' + (pend().length ? '<div class="rtacts">' + pend().map((q, i) => { const c = canTakeEsc(i); return rb('esc:' + i, tx(STR.pend, { buyer: BY[q.buyer].name, n: q.n }), q.took ? STR.state.move : c.ok ? tx(STR.takeNote, { pool: pool() }) : c.why, !c.ok, 'jy-esc-' + i); }).join('') + '</div>' : '<p class="sub">' + STR.pendNone + '</p>');
      const cs = carried().filter((c) => P(c.pid));
      if (cs.length) h += '<h3>' + STR.selfHead + '</h3><div class="rtacts">' + cs.map((c) => Object.keys(BY).map((b) => { const k = canSelf(c.pid, b); return rb('self:' + c.pid + '|' + b, full(P(c.pid)) + '・' + tx(STR.self, { buyer: BY[b].name }), k.ok ? tx(STR.selfNote, { n: Math.round(BY[b].P * (t >= 4 ? RC.SELF.own : RC.SELF.price)) }) : k.why, !k.ok, 'jy-self-' + c.pid + '-' + b); }).join('')).join('') + '</div>';
    }
    if (t >= 3) {
      const L = keepable();
      h += '<h3>' + STR.keepHead + '</h3>' + (L.length ? '<div class="rtacts">' + L.map((o) => { const c = canKeep(o.id); return rb('keep:' + o.id, tx(STR.pend, { buyer: BY[o.buyer].name, n: o.pids.length }) + (r.prio && r.prio.oid === o.id ? '・' + STR.prioNote : ''), c.ok ? STR.keepNote : c.why, !c.ok, 'jy-keep-' + o.id); }).join('') + '</div>' : '<p class="sub">' + STR.keepNone + '</p>');
    }
    if (t >= 4) h += '<h3>' + STR.ownHead + '</h3><div class="rtacts">' + Object.keys(BY).map((b) => { const c = canOwn(b); return rb('own:' + b + '|hire', tx(STR.own, { buyer: BY[b].name }) + '・' + STR.ownHire, c.ok ? tx(STR.ownHireNote, { a: escPay(b, BY[b].n[1]) }) : c.why, !c.ok, 'jy-own-' + b + '-hire') + rb('own:' + b + '|self', tx(STR.own, { buyer: BY[b].name }) + '・' + STR.ownSelf, c.ok ? STR.ownSelfNote : c.why, !c.ok, 'jy-own-' + b + '-self'); }).join('') + '</div>';
    const ms = escLive();
    if (ms.length) h += '<h3>' + STR.moving + '</h3><div class="rtacts">' + ms.map((o) => { const c = canHand(o.id); return rb('hand:' + o.id, STR.hand + '・' + tx(STR.pend, { buyer: BY[o.buyer].name, n: o.pids.length }), c.ok ? STR.handAt[o.buyer] : c.why, !c.ok, 'jy-hand-' + o.id) + rb('free:' + o.id, STR.free, STR.freeNote, false, 'jy-free-' + o.id); }).join('') + '</div>';
    if (t >= 1) {
      const l = backLack();
      h += '<h3>' + STR.backHead + '</h3><div class="rtacts">' + rb('back', STR.back, l.length ? l.join('、') : '', !!l.length, 'jy-back')
        + (t >= 3 ? Object.keys(r.routeCut).map((k) => { const b = Object.keys(BY).find((x) => BY[x].key === k); return rb('cut:' + k, tx(STR.cut, { buyer: BY[b].name }), STR.cutNote, r.routeCut[k], 'jy-cut-' + k); }).join('') : '') + '</div>';
    }
    h += '<h3>' + STR.ledger + '</h3>' + (r.book.length ? r.book.slice().reverse().map(pageHtml).join('') : '<p class="sub">' + STR.bookNone + '</p>');
    return h;
  }
  RT.view('jy_ledger', {
    f: F, title: () => STR.ledger, html: ledgerHtml,
    act: (arg) => {
      const [a, rest] = String(arg).split(/:(.*)/s), [x, y] = String(rest).split('|');
      const res = a === 'up' ? up() : a === 'esc' ? takeEsc(+x) : a === 'hand' ? hand(x) : a === 'free' ? free(x) : a === 'keep' ? keep(x) : a === 'own' ? own(x, y) : a === 'self' ? selfIn(+x, y) : a === 'back' ? back() : a === 'cut' ? cut(x) : false;
      K.commit(); return res;
    },
  });

  // ================= 畫面：九幽殿面板的狀態列（殺手單、材料、帳本） =================
  const eb = (v, label, note, dis, tid) => '<button class="evopt' + (dis ? ' dis' : '') + '" ' + (dis ? 'disabled ' : '') + 'data-a="evil" data-v="jy:' + v + '" data-testid="' + tid + '">' + esc(label) + '<span>' + esc(note || '') + '</span></button>';
  const info0 = R.info;
  R.info = (f) => {
    let h = info0 ? info0(f) : '';
    const s = S(), inJH = s.scene === 'town' && s.townTab === C.JH, out = [];
    if (rank() >= 0 || oathAlt()) {
      const x = JX(), c = inJH ? card() : x.hit, p = c && c.pid !== undefined ? P(c.pid) : null;
      out.push('<p class="sub" data-testid="jy-hit">' + STR.hitHead + '：' + esc(p && (c.st === 'open' || c.st === 'taken') ? tx(STR.hitLine, { name: full(p), town: townName(c.town), what: c.what }) + (c.st === 'taken' ? tx(STR.hitDue, { d: c.due }) : STR.hitOpen) : STR.hitNone) + '</p>');
      if (inJH && c && c.st === 'open') { const k = canTakeHit(); out.push(eb('hit', STR.hitTake, k.ok ? tx(STR.hitTakeNote, { d: C.HIT.days, n: C.HIT.silver }) : k.why, !k.ok, 'jy-hit-take')); }
      if (inJH && rank() >= 0 && rank() < 2) { const k = canMat(); out.push(eb('mat', STR.mat, k.ok ? tx(STR.matNote, { have: x.mat[rank()] || 0, need: C.MAT.need[rank()] }) : k.why, !k.ok, 'jy-mat')); }
    }
    if (rank() >= 0 || tier() >= 1) out.push('<button class="evopt" data-a="route" data-v="view:jy_ledger" data-testid="jy-ledger-open">' + STR.ledger + '<span>' + STR.ledgerNote + '</span></button>');
    return h + (out.length ? '<div class="rtacts" data-testid="jy-info">' + out.join('') + '</div>' : '');
  };
  // 牙行標頭「帳本」（black.js bldBtn → SHL_EVIL.bldBtn）
  const bb0 = E.bldBtn;
  E.bldBtn = (st, B) => (bb0 ? bb0(st, B) : '') + (st.townTab === C.YH && (rank() >= 0 || tier() >= 1) ? '<button class="btn gold" data-a="evil" data-v="jy:ledger" data-testid="jy-ledger">' + STR.ledger + '</button>' : '');

  // ================= 畫面：街上與野外的「九幽殿」鈕（辦、放他走、預警、把風、交接、放行），事件面板 ext 'jy' =================
  const O = (k, label, note, off) => ({ k, label, note: note || '', off: !!off });
  function fieldOpts() {
    const o = [], s = S(), h = hitLive(), x = JX();
    if (h && s.loc === h.town && s.scene !== 'wild') { const c = canDoHit(); if (c.ok) o.push(O('hit', tx(STR.hitDo, {}) + '・' + full(c.p), STR.hitDoNote), O('let', STR.hitLet, STR.hitLetNote)); }
    if (x.warn !== null && x.hit && x.hit.id === x.warn) { const c = canWarn(); if (c.ok) o.push(O('warn', tx(STR.warn, { name: full(c.p) }), STR.warnNote)); }
    if (tier() >= 1 && spots().includes(s.loc)) { const c = canShift(); o.push(O('shift', STR.shift, c.ok ? STR.shiftNote : c.why, !c.ok)); }
    escLive().forEach((e) => { const c = canHand(e.id); if (c.ok) o.push(O('hand:' + e.id, STR.hand + '・' + BY[e.buyer].name, STR.handAt[e.buyer])); o.push(O('free:' + e.id, STR.free + '・' + BY[e.buyer].name, STR.freeNote)); });
    return o;
  }
  function panel() {
    const s = S(); if (s.dead || s.combat) return false;
    s.event = { id: 'jy', ext: 'jy', dest: s.loc, result: null, dyn: { title: tx(STR.panelTitle, { at: nodeName(s.loc) }), text: STR.panelText, opts: fieldOpts().concat(O('leave', STR.leave, STR.leaveNote)) } };
    s.scene = 'event'; s.townTab = null; s.street = null; s.say = null;
    return true;
  }
  function choose(k, ev) {
    const res = (t, c) => { ev.result = t; ev.dyn.opts = []; };
    if (k === 'leave') return res(STR.leave);
    if (k === 'shift') return shift(ev);
    if (k === 'sh_report') return shiftPay(ev, 1);
    if (k === 'sh_quiet') { RX().turned++; K.log(STR.quieted); return shiftPay(ev, 0.5); }
    const [a, b] = k.split(':'), n0 = S().log.length;
    const r = a === 'hit' ? doHit() : a === 'let' ? letHit() : a === 'warn' ? warn() : a === 'hand' ? hand(b) : a === 'free' ? free(b) : false;
    if (S().event === ev) res(S().log.slice(n0).map((l) => l.text).join('\n') || '', r);
  }
  // 押著祭品單走私鹽道（7.4 分櫃自選的暗路）：私鹽道是黑水的，每一單 H +10
  function anlu() { const s = S(); escLive().forEach((o) => { if (o.buyer === 'jipin' && !o.anlu && D.BLACK.DARK_NODES.yanlu.includes(s.loc) && s.loc !== 'houxiang' && LAW()) { o.anlu = true; LAW().addH(RC.ANLU_H); } }); }
  K.ext('jy', { choose, done: (ev) => K.enterNode(ev.dest), after: () => { settleHire(); anlu(); } });
  const tb = () => '<button class="btn gold" style="height:26px" data-a="evil" data-v="jy:panel" data-testid="jy-town" title="' + esc(STR.townNote) + '">' + STR.town + '</button>';
  const th0 = RL.townHtml, wh0 = RL.wildHtml;
  RL.townHtml = (st) => th0(st) + (!st.townTab && st.scene === 'town' && st.world && fieldOpts().length ? '<div style="position:absolute;right:150px;top:66px;z-index:5" data-testid="jy-acts">' + tb() + '</div>' : '');
  RL.wildHtml = (st) => wh0(st) + (st.scene === 'wild' && st.world && fieldOpts().length ? '<div style="position:absolute;right:60px;top:36px;z-index:5" data-testid="jy-acts">' + tb() + '</div>' : '');

  // ================= 建築的動靜（DYN.bldActs）：鴉巢問寄魂鋪的事；破曉募兵處、鴉巢交出人路的帳 =================
  if (DY() && DY().bldActs) DY().bldActs.push((bid) => {
    const s = S(); if (!s || !s.world) return [];
    const out = [];
    if (bid === 'yc_nest') out.push({ k: 'jy_crow', label: STR.crowAsk, note: STR.crowAskNote, off: false, run: crowAsk });
    if (['dy_board', 'yc_nest'].includes(bid) && tier() >= 1 && !(s.renlu && s.renlu.confessed)) out.push({ k: 'jy_confess', label: STR.confess, note: STR.confessNote, off: false, run: confess });
    return out;
  });

  // ================= 點擊 =================
  function uiAct(v) {
    const m = String(v).match(/^jy:([^:]+):?(.*)$/) || [], a = m[1], b = m[2];
    let r = false;
    if (a === 'panel') { r = panel(); if (r) K.commit(); else K.emit(); return r; }
    if (a === 'ledger') { RT.open(F); RT.openView('jy_ledger'); return true; }
    if (a === 'hit') r = takeHit();
    else if (a === 'mat') r = giveMat();
    else if (a === 'stay') r = stay();
    else if (a === 'ask') r = ask();
    else if (a === 'redeem') r = redeem(+b);
    else if (a === 'hand') r = hand(b);
    K.commit(); return r;
  }
  const u0 = E.uiAct;
  E.uiAct = (v) => (/^jy:/.test(String(v)) ? uiAct(v) : u0(v));

  return {
    JX, RX, card, hitOk, debtor, canTakeHit, takeHit, canDoHit, doHit, letHit, giveMat, crowAsk, canWarn, warn,
    upLack, canUp, up, expose, caught, pend, canTakeEsc, takeEsc, canHand, hand, free, keepable, canKeep, keep, haggleP, canOwn, own, settleHire, canSelf, selfIn,
    backLack, back, cut, confess, canShift, shift, shiftPay, pool, escPay, willing, stayList, canStay, stay, stayCost, roster, redeem, ask, qlHtml, ledgerHtml, fieldOpts, panel, choose, uiAct,
  };
})();
