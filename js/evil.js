/* 《山海錄》邪派共用框架（DEV-EVIL-a；依據 docs/specs/SPEC-EVIL.md v0.2 第 3、4、10.1、11 節）
 * 邪派＝D.ROUTES 裡帶 evil 區塊的正式身分（格式見 js/evil_data.js 檔頭）。三階、聲望、差事、好處、互斥全部走 js/route.js；
 * 本檔只多做：門路（gate 的 check）、投名狀（差事種類 'oath'）、記號與四條認出、身分已曝、S.sects 同步、追殺（各派一欄 S.hostility）、勢頭。
 * 對外只用既有接口：ROUTE.jobKind／labelHook／gate.check／info、Time 事件（route.*、law.deed、bld.enter、time.newDay）、SHL_LAW（act、addW、openCheck、pDetect、jurAt）。
 * 掛點：game.js enterNode → EVIL.entered（進城的認出）；black.js enterBld → EVIL.refuse（正派門口）、bldBtn → EVIL.bldBtn（交帳）；
 *       law.js travelHook 讀 EVIL.hunts()（各派殺手）；ui.js 的 data-a="evil" → EVIL.uiAct。
 *
 * 存檔（讀用預設、寫才建立；沒碰邪派的人存檔不變）：
 *   S.evil = { known: { f: 日 }, outed: { f: 日 }, outedIn: { 'f@鎮': 1 }, mark: { f, id, kind, shown } | null,
 *              witness: [ { pid, f, day } ], oath: { f, alt, deadline, done: { 行為: n } } | null, deeds: { 行為: n }, heard: { f: true },
 *              gateDay: { 鎮: wday }, witDay: { 鎮: wday } }
 *   S.sects = { qiqi: 'formal' }（4.1）；S.hostility[key]（4.8，黑水沿用 black）；S.world.evil = { power: { heishui, jiuyou, cult } }（10.1）
 *
 * 給後續包的接口（第 7 段回報也有列）：
 *   EVIL.witness(pid, f)    記一個目擊者（被你劫、勒索、收帳、綁過的鎮民）
 *   EVIL.extort(pid, o)     對有名字的人勒索：先過 SHL_NPC.canTarget('extort')；記 extort 輕惡與目擊者
 *   EVIL.targets(act, town, n) 某鎮可下手的人（活著、沒職位，過 SHL_NPC.pickable；不夠 n 人時從潛在人口補）
 *   EVIL.outed(f, town)     身分已曝；EVIL.leak(f) 同夥被抓的供出判定；EVIL.learn(f) 聽到口信（門路）
 *   EVIL.power(f)／addPower(f, n)  勢頭；EVIL.renluTouched()（= SHL_LAW.renluTouched）
 *   EVIL.install(f)         載入後才加進 D.ROUTES 的新邪派，呼叫一次掛上框架
 */
'use strict';

window.SHL_EVIL = (function () {
  const G = window.SHL, D = window.SHL_DATA, TM = window.SHL_TIME, RT = window.SHL_ROUTE;
  if (!G || !D.EVIL || !RT) return null;
  const K = G._k, C = D.EVIL, STR = D.EVIL_STR;
  const LAW = () => window.SHL_LAW, NPC = () => window.SHL_NPC, FAV = () => window.SHL_FAVOR;
  const tx = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v && v[k] !== undefined ? v[k] : m));
  const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const S = () => K.S;
  const day = () => K.dayOf(S().t);
  const wday = () => TM.wdayOf(S().t);
  const R = (f) => D.ROUTES[f] || null;
  const EV = (f) => (R(f) && R(f).evil) || null;
  const evilFs = () => Object.keys(D.ROUTES).filter((f) => D.ROUTES[f].evil);
  const name = (f) => RT.fname(f);

  // ================= 存檔 =================
  const BLANK = { known: {}, outed: {}, outedIn: {}, mark: null, witness: [], oath: null, deeds: {}, heard: {}, gateDay: {}, witDay: {} };
  function X() { return S().evil || BLANK; }
  function XW() {
    const s = S(); if (!s.evil || typeof s.evil !== 'object') s.evil = {};
    Object.keys(BLANK).forEach((k) => { if (s.evil[k] === undefined) s.evil[k] = JSON.parse(JSON.stringify(BLANK[k])); });
    return s.evil;
  }
  const renluTouched = () => !!(LAW() && LAW().renluTouched());
  const hkey = (f) => (EV(f).hunt && EV(f).hunt.key) || f;

  // ================= 4.1 S.sects 同步 =================
  function sync(f) {
    const key = C.SECT_KEY[R(f).faction]; if (!key) return;
    const s = S(), rk = RT.rankOf(f);
    if (rk < 0) { if (s.sects) delete s.sects[key]; return; }
    if (!s.sects || typeof s.sects !== 'object') s.sects = {};
    s.sects[key] = C.RANK_KEY[Math.min(rk, 2)];
  }

  // ================= 4.2 門路 =================
  function contactOk(f, c) {
    const s = S(), b = s.black || {}, st = b.stats || {};
    if (c.at && s.loc !== c.at) return false;
    if (c.tally) return RT.tallyOf(c.tally) >= (c.n || 1);
    if (c.black === 'guishi') return !!(b.known && b.known.guishi) && (b.rep || 0) >= (c.rep || 0);
    if (c.black) return (st[c.black] || 0) >= (c.n || 1);
    if (c.deed) return (X().deeds[c.deed] || 0) >= (c.n || 1);
    if (c.karma) return c.karma.includes(RT.karmaTier());
    if (c.sect) return RT.rankOf(c.sect) >= (c.rank || 0);
    if (c.heard) return !!X().heard[f];
    return false;
  }
  const known = (f) => X().known[f] !== undefined;
  function scan() {
    evilFs().forEach((f) => {
      if (known(f) || !EV(f).contact) return;
      if (!EV(f).contact.any.some((c) => contactOk(f, c))) return;
      XW().known[f] = day();
      K.log(STR.contactLog[f] || tx(STR.contactLog._, { name: name(f) }), 'good');
    });
  }
  function learn(f) { if (!EV(f)) return; XW().heard[f] = true; scan(); }
  function contactTxt(f) {
    const W = STR.contactWays, LS = D.LAW_STR;
    return EV(f).contact.any.map((c) => (c.tally ? tx(W.tally, c) : c.black === 'guishi' ? tx(W.guishi, c) : c.black ? W[c.black] || W.deals : c.deed ? tx(W.deed, { deed: (LS.deed[c.deed] || c.deed) }) : c.karma ? tx(W.karma, { list: c.karma.map((k) => LS.karma[k]).join('、') }) : c.sect ? tx(W.sect, { name: name(c.sect) }) : W.heard)).join('、或');
  }
  const deedRefs = () => { const o = {}; evilFs().forEach((f) => ((EV(f).contact || { any: [] }).any.forEach((c) => { if (c.deed) o[c.deed] = true; }))); return o; };

  // ================= 4.3 投名狀（差事種類 oath） =================
  // 交物：silver 銀兩｜marked 帶記號的貨（未洗）｜family 帶遺屬記號的軍牌｜其他＝物品 id
  const giveMatch = (k) => (k === 'marked' ? (it) => it && it.k !== 'eq' && G.markOf(it) && !it.washed : k === 'family' ? (it) => it && it.k === 'dogtag' && (G.markOf(it) || {}).o === 'family' : null);
  function have(k) { if (k === 'silver') return S().silver; const m = giveMatch(k); return m ? S().pack.reduce((a, it) => a + (m(it) ? it.n || 1 : 0), 0) : K.countItem(k); }
  function takeGive(k, n) {
    if (k === 'silver') { S().silver -= n; return; }
    const m = giveMatch(k); if (!m) { K.removeItem(k, n); return; }
    S().pack.forEach((it, i) => { if (n > 0 && m(it)) { const t = Math.min(n, it.n || 1); n -= t; it.n = (it.n || 1) - t; if (it.n <= 0) S().pack[i] = null; } });
  }
  const giveKeys = (g) => Object.keys(g || {}).filter((k) => k !== 'alt');
  const giveOk = (g) => giveKeys(g).every((k) => have(k) >= g[k]);
  const giveTxt = (g) => giveKeys(g).map((k) => tx(STR.oathGive[k] || (D.ITEMS[k] ? D.ITEMS[k].name + ' ×{n}' : k), { n: g[k] })).join('、');
  function oathOf(f, alt) { const t = R(f).gates[0].trial; return alt && t.alt ? Object.assign({}, t, t.alt) : t; }
  function oathLack(f, o) {
    const t = oathOf(f, o.alt), out = [];
    Object.keys(t.do || {}).forEach((d) => { const h = o.done[d] || 0; if (h < t.do[d]) out.push(tx(STR.oathDo, { deed: D.LAW_STR.deed[d] || d, have: h, n: t.do[d] })); });
    const g = t.give || {};
    if (giveKeys(g).length && !giveOk(g) && !(g.alt && giveOk(g.alt))) out.push(giveTxt(g) + (g.alt ? STR.oathOr + giveTxt(g.alt) : ''));
    return out.join('、');
  }
  RT.jobKind('oath', {
    title: (j) => tx(STR.oathTitle, { label: j.label || STR.oathKind }),
    ready: (j) => {
      const o = X().oath;
      if (!o || o.f !== j.f) return { ok: false, why: STR.oathNone };
      const lack = oathLack(j.f, o);
      return lack ? { ok: false, why: '還差：' + lack + '。' } : { ok: true };
    },
    consume: (j) => {
      const o = X().oath, g = oathOf(j.f, o && o.alt).give || {}, use = giveOk(g) ? g : g.alt || {};
      giveKeys(use).forEach((k) => takeGive(k, use[k]));
      XW().oath = null; K.log(STR.oathDone, 'good');
    },
  });
  function canOath(f) {
    if (!EV(f) || RT.rankOf(f) >= 0 || !RT.hereEntry(f)) return false;
    if (!known(f)) return false;
    const h = RT.I().hist[f]; if (h && h.left !== undefined) return false;  // 邪派不再收（rejoin never）
    const o = X().oath; return !o || o.f !== f;
  }
  function takeOath(f, alt) {
    if (!canOath(f)) return false;
    const t = oathOf(f, alt), d = day() + (t.days || C.OATH_DAYS);
    XW().oath = { f, alt: !!alt, deadline: d, done: {} };
    K.log(tx(STR.oathTook, { name: name(f), label: t.label || '', d: t.days || C.OATH_DAYS }), 'good');
    TM.emit('evil.oath', { f, alt: !!alt }); // DEV-EVIL-HS：黑水的投名狀要交一包水封包
    return true;
  }
  // 4.3 noHuman：投名狀不得是販人（載入時檢查；e2e 收 console.error）
  function checkOaths() {
    evilFs().forEach((f) => { const t = R(f).gates[0].trial || {}; const ids = Object.keys(t.do || {}).concat(Object.keys((t.alt && t.alt.do) || {})); if (ids.some((d) => /^renlu|traffic|kidnap/.test(d))) console.error(tx(STR.oathHuman, { f })); });
  }

  // ================= 4.7 記號 =================
  function giveMark(f) {
    const m = EV(f).mark, cur = X().mark; if (!m) return;
    if (cur && cur.kind === 'body' && cur.f !== f) return; // 身上的記號收不起來，不讓別的記號蓋掉
    XW().mark = { f, id: m.id, kind: m.kind, shown: m.kind !== 'ledger' };
    K.log(tx(STR.markGot, { mark: m.name }), 'bad');
  }
  const markName = () => { const m = X().mark; return m ? EV(m.f).mark.name : ''; };
  const explicit = () => { const m = X().mark; return !!m && (m.kind === 'body' || (m.kind === 'token' && m.shown)); };
  function toggleMark() { const m = X().mark; if (!m || m.kind !== 'token') return false; m.shown = !m.shown; K.log(tx(STR.markLog[m.shown ? 'show' : 'hide'], { mark: markName() })); return true; }

  // ================= 4.7.3 身分已曝 =================
  const jurOk = (j) => j === 'wang' || j === 'jun';
  function outed(f, town) {
    const x = XW(), first = x.outed[f] === undefined, key = f + '@' + town;
    x.outed[f] = day();
    if (town && !x.outedIn[key]) {
      x.outedIn[key] = 1;
      const m = EV(f).mark, F = FAV(), p = F && F.placeOf(town);
      if (p) F.add(p, m && m.kind === 'ledger' ? C.OUTED.favorHidden : C.OUTED.favor, 'evil_outed');
      K.log(tx(STR.outed, { name: name(f), town: D.NODES[town] ? D.NODES[town].name : town }), 'bad');
    }
    if (first) K.log(tx(STR.outedRumor, { who: K.fullName(), name: name(f) }));
  }
  const greyCharge = (f) => (EV(f).stance === '邪' ? 'consort' : 'bandit_kin');
  // ④ 同夥被抓：成員 0.3 機率被供出
  function leak(f) {
    if (!EV(f) || RT.rankOf(f) < 0) return false;
    if (K.wrnd('evil:leak:' + f, day(), 0) >= C.OUTED.leakP) return false;
    K.log(tx(STR.leak, { name: name(f) }), 'bad');
    const L = LAW(), evil = EV(f).stance === '邪';
    if (L) L.addW('wang', greyCharge(f), { dw: evil ? C.OUTED.leakEvil : C.OUTED.leakGrey });
    outed(f, S().loc);
    return true;
  }
  // ③ 目擊者
  function witness(pid, f) {
    if (!EV(f)) return;
    const x = XW(); x.witness = x.witness.filter((w) => w.pid !== pid);
    x.witness.push({ pid, f, day: day() });
    const p = person(pid); if (p) p.tie = true; // 有牽扯的人不會被歸檔（同 SHL_NPC.bribe 的寫法）
    while (x.witness.length > C.WITNESS.cap) x.witness.shift();
  }
  function person(pid) { const N = NPC(); return N && N._t ? N._t.people()[pid] : null; }
  const LIVE = { on: 1, acting: 1, res: 1 };

  // ① 進城、③ 目擊者：每個 wday 第一次進該鎮（game.js enterNode 呼叫）
  function entered(id) {
    const s = S(), L = LAW(); if (!s.evil || !L) return false;
    const x = s.evil, wd = wday(), jur = L.jurAt(id); if (!jurOk(jur)) return false;
    if (explicit() && x.gateDay[id] !== wd) {
      x.gateDay[id] = wd;
      if (K.wrnd('evil:gate:' + id, wd, 0) < L.pDetect({ loc: id, explicit: true })) {
        const m = x.mark;
        K.log(tx(STR.gateSeen, { mark: markName() }), 'bad');
        if (m.kind === 'body') L.addW(jur, 'consort', { dw: C.MARK_GATE.consort });
        else if (jur === 'wang') L.addW('wang', 'bandit_kin', { dw: C.MARK_GATE.banditKin }); // 通匪只有王法辦
        outed(m.f, id);
      }
    }
    if (x.witness.length && x.witDay[id] !== wd) {
      x.witDay[id] = wd;
      const w = x.witness.find((v) => { const p = person(v.pid); return p && LIVE[p.status] && p.town === id && K.wrnd('evil:wit:' + v.pid, wd, 0) < C.WITNESS.p; });
      if (w) {
        const p = person(w.pid);
        K.log(tx(STR.witness, { who: p.sur + p.given }), 'bad');
        outed(w.f, id);
        const ww = s.wanted.wang;
        if (ww && ww.tier >= 1) { L.openCheck(id, 'wang', [], { title: tx(STR.witness, { who: p.sur + p.given }), then: 'enter' }); return true; }
        L.addW('wang', greyCharge(w.f), { dw: C.WITNESS.dw });
      }
    }
    return false;
  }
  // ② 正派的門口（black.js enterBld 呼叫）：顯性記號，或身分已曝還沒交帳
  function refuse(bid) {
    if (!C.RIGHTEOUS.includes(bid) || !S().evil) return false;
    const why = explicit() ? markName() : Object.keys(X().outed).length ? name(Object.keys(X().outed)[0]) + STR.refuseOuted : '';
    if (!why) return false;
    const B = D.BUILDINGS[bid], NP = D.NPCS[B.npc];
    K.log(tx(STR.refuse, { name: NP ? NP.name : B.name, why }), 'bad');
    return true;
  }
  // 盤查時搜行囊：收著的寨旗也搜得出來（4.7.1）
  TM.on('law.choose', (e) => {
    const m = X().mark; if (!m || m.kind !== 'token' || m.shown || e.law !== 'check' || e.k !== 'c_accept') return;
    const ev = S().event, L = LAW(); if (!ev || ev.jur !== 'wang' || !L) return;
    L.addW('wang', 'bandit_kin', { dw: C.MARK_GATE.banditKin });
    outed(m.f, ev.dest);
  });

  // ================= 4.8 脫離與追殺 =================
  function covered() {
    const H = C.HUNT;
    return (K.repOf('dawn') >= H.dawn && RT.karmaTier() !== 'xiong') || K.repOf('crow') >= H.crow;
  }
  // law.js travelHook 逐列讀：{ key, where, p: [≥30, ≥60], foes, title, text }
  function hunts() {
    const cov = covered() ? C.HUNT.cover : 1, A = D.LAW_STR.assassin;
    return evilFs().filter((f) => EV(f).hunt).map((f) => {
      const h = EV(f).hunt;
      return { f, key: hkey(f), where: h.where, p: h.p.map((x) => x * cov), foes: h.foes, title: h.title || A.title, text: h.text || A.text };
    });
  }
  function onLeave(f) {
    const h = EV(f).hunt, x = X(), s = S();
    const token = x.mark && x.mark.f === f && x.mark.kind === 'token';
    if (h) {
      const k = hkey(f), flag = token && h.extra && h.extra.noFlag && !RT.hereEntry(f) ? h.extra.noFlag : 0;
      const v = Math.max(s.hostility[k] || 0, h.start + flag);
      s.hostility[k] = clamp(v, 0, 100);
      K.log(tx(STR.leaveHunt, { name: name(f), h: s.hostility[k] }) + (flag ? STR.leaveFlag : ''), 'bad');
    }
    if (x.mark && x.mark.f === f && x.mark.kind !== 'body') XW().mark = null; // 身上的記號（契印）脫離時不消，交帳才消（九 7）
  }
  function payHunt(f) {
    const h = EV(f) && EV(f).hunt, s = S(); if (!h || RT.rankOf(f) >= 0 || !RT.hereEntry(f)) return false;
    const k = hkey(f), n = Math.ceil(h.pay * (s.hostility[k] || 0)); if (!n) return false;
    if (s.silver < n) { K.log(STR.noMoney, 'bad'); return false; }
    s.silver -= n; s.hostility[k] = 0;
    K.log(tx(STR.hostPaid, { n, name: name(f) }), 'good');
    return true;
  }
  // 回頭：脫離過、身分已曝的派，到鴉巢或破曉募兵處交帳（4.8）
  const canConfess = (f) => { const h = RT.I().hist[f]; return !!EV(f) && RT.rankOf(f) < 0 && !!h && h.left !== undefined && X().outed[f] !== undefined; };
  function confess(f) {
    if (!canConfess(f) || !C.CONFESS_AT.includes(S().townTab)) return false;
    delete XW().outed[f];
    if (X().mark && X().mark.f === f) XW().mark = null; // 九 7：契印交帳之後才消
    if (hkey(f) === 'black' && LAW()) LAW().addH(C.CONFESS_H);
    K.log(tx(STR.confessed, { name: name(f) }), 'good');
    return true;
  }
  // 叛門被殺：死因照該派的字（law.js 的 deathCause 只認黑水的「沉江」；用敵人的 evilF 認出是哪一派）
  const L0 = LAW();
  if (L0) {
    const dc = L0.deathCause;
    L0.deathCause = (cause) => {
      const c = S() && S().combat, ctx = c && c.ctx;
      const f = ctx && ctx.type === 'law' && ctx.kind === 'assassin' && (c.enemies || []).map((e) => (D.ENEMIES[e.id] || {}).evilF).find(Boolean);
      return f && EV(f) && EV(f).hunt ? EV(f).hunt.word : dc(cause);
    };
  }

  // ================= 10.1 勢頭 =================
  function power(f) {
    const p = EV(f) && EV(f).power, w = S().world; if (!p) return null;
    if (p === 'regionB') return w.region ? w.region.B : 0;
    return w.evil && w.evil.power[p] !== undefined ? w.evil.power[p] : (C.POWER0[p] !== undefined ? C.POWER0[p] : 50);
  }
  function pushInfluence() { const w = S().world, P = C.POWER_BLACK; if (!w.evil || w.evil.power.heishui === undefined) return; S().influence.black = Math.max(0, w.evil.power.heishui - P.base) * P.k; }
  function addPower(f, n) {
    const p = EV(f) && EV(f).power, w = S().world; if (!p || !n) return;
    if (p === 'regionB') { if (w.region) w.region.B = clamp(w.region.B + n, 0, 100); return; }
    if (!w.evil) w.evil = { power: Object.assign({}, C.POWER0) };
    w.evil.power[p] = clamp((w.evil.power[p] !== undefined ? w.evil.power[p] : 50) + n, 0, 100);
    pushInfluence();
  }
  function drift() {
    const w = S().world; if (!w || !w.evil) return;
    Object.keys(w.evil.power).forEach((k) => { const v = w.evil.power[k], b = C.POWER0[k] !== undefined ? C.POWER0[k] : 50; w.evil.power[k] = v > b ? Math.max(b, v - C.POWER_DRIFT) : Math.min(b, v + C.POWER_DRIFT); });
    pushInfluence();
  }

  // ================= 對人：勒索（新行為 extort）與名單 =================
  // n：不夠 n 人時從該鎮的潛在人口補成有名字的人（同 js/npcb.js 的寫法；補出來的人一樣過 pickable）
  function targets(act, town, n) {
    const N = NPC(); if (!N || !N._t) return [];
    const list = () => { const P = N._t.people(); return N.pickable(act, Object.keys(P).map(Number).filter((id) => { const p = P[id]; return p && LIVE[p.status] && p.town === town && !p.seat; })); };
    let L = list();
    for (let i = 0; n && L.length < n && i < n * 2; i++) { if (!N._t.materialize(town)) break; L = list(); }
    return L;
  }
  function extort(pid, o) {
    o = o || {}; const N = NPC(), L = LAW(); if (!N || !L) return null;
    if (!N.canTarget('extort', pid).ok) return null;
    const r = L.act('extort', Object.assign({ victim: ['innocent'] }, o));
    if (o.f) witness(pid, o.f);
    return r;
  }

  // ================= 事件 =================
  TM.on('route.join', (e) => { if (!EV(e.f)) return; sync(e.f); if (EV(e.f).mark && EV(e.f).mark.at === 0) giveMark(e.f); });
  TM.on('route.rank', (e) => { if (!EV(e.f)) return; sync(e.f); if (EV(e.f).mark && EV(e.f).mark.at === e.rank) giveMark(e.f); });
  TM.on('route.leave', (e) => { if (!EV(e.f)) return; sync(e.f); onLeave(e.f); });
  // DEV-HAND 接上（4.7 ③）：被你搶過、綁過而且認得你的鎮民是目擊者；只有人在派裡才記
  const seenBy = (pid) => evilFs().forEach((f) => { if (RT.rankOf(f) >= 0) witness(pid, f); });
  TM.on('npc.rob', (e) => { if (e.seen) seenBy(e.pid); });
  TM.on('npc.kidnap', (e) => { if (e.knew) seenBy(e.pid); });
  TM.on('law.deed', (e) => {
    const o = X().oath;
    if (o) { const t = oathOf(o.f, o.alt); if (t.do && t.do[e.id]) o.done[e.id] = (o.done[e.id] || 0) + 1; }
    if (deedRefs()[e.id]) { const x = XW(); x.deeds[e.id] = (x.deeds[e.id] || 0) + 1; }
    const pw = C.POWER_DEED[e.id]; if (pw) Object.keys(pw).forEach((f) => addPower(f, pw[f]));
    if (C.LEAK_DEED[e.id]) leak(C.LEAK_DEED[e.id]);
    scan();
  });
  TM.on('bld.enter', scan);
  TM.on('time.newDay', (e) => {
    const s = S(); if (!s) return;
    drift();
    if (!s.evil) return scan();
    const x = s.evil, d = e.day;
    if (x.oath && d > x.oath.deadline) { K.log(tx(STR.oathLapse, { name: name(x.oath.f) }), 'bad'); x.oath = null; }
    if (x.witness.length) x.witness = x.witness.filter((w) => d - w.day < C.WITNESS.keep);
    scan();
  });

  // ================= 掛上身分框架（gate.check、info、身分欄） =================
  function install(f) {
    const r = R(f); if (!r || !r.evil || r._evilOn) return;
    r._evilOn = true;
    r.gates.forEach((g, n) => {
      const prev = g.check;
      g.check = (ff, nn) => (n === 0 && !known(f) ? tx(STR.noContact, { name: name(f) }) : null) || (r.evil.noRenlu && renluTouched() ? tx(STR.renlu, { name: name(f) }) : null) || (prev ? prev(ff, nn) : null);
      if (n === 0 && r.evil.contact) g.checkLabel = () => tx(STR.contactNeed, { list: contactTxt(f) });
    });
    r.info = (ff) => infoHtml(ff);
  }
  evilFs().forEach(install);
  checkOaths();
  // 身分欄、墓誌銘：沒有正式身分、脫離過邪派的人寫「曾屬某派」（4.9）
  RT.labelHook(() => { const h = RT.I().hist, f = evilFs().find((x) => h[x] && h[x].left !== undefined); return f ? tx(STR.exLabel, { name: R(f).short || name(f) }) : null; });

  // ================= 畫面 =================
  const btn = (v, label, note, tid, dis) => '<button class="evopt' + (dis ? ' dis' : '') + '" ' + (dis ? 'disabled ' : '') + 'data-a="evil" data-v="' + v + '" data-testid="' + tid + '">' + esc(label) + '<span>' + esc(note || '') + '</span></button>';
  function infoHtml(f) {
    const x = X(), s = S(), rk = RT.rankOf(f), out = [];
    const m = x.mark;
    if (m && m.f === f) {
      out.push('<p class="sub" data-testid="evil-mark">' + esc(tx(STR.markLine, { mark: markName(), state: m.kind === 'token' && !m.shown ? STR.markHidden : STR.markShown })) + '</p>');
      if (m.kind === 'token') out.push(btn('mark', tx(m.shown ? STR.markHide : STR.markShow, { mark: markName() }), '', 'evil-mark-toggle'));
    }
    if (rk < 0) {
      const o = x.oath;
      if (o && o.f === f) { const t = oathOf(f, o.alt), g = t.give || {}, lack = oathLack(f, o); out.push('<p class="sub" data-testid="evil-oath">' + esc(tx(STR.oathTitle, { label: t.label || '' }) + (giveKeys(g).length ? '（' + giveTxt(g) + (g.alt ? STR.oathOr + giveTxt(g.alt) : '') + '）' : '') + '・' + tx(STR.oathLeft, { d: o.deadline }) + (lack ? '・還差：' + lack : '・' + STR.oathDone)) + '</p>'); }
      else if (canOath(f)) {
        const t = R(f).gates[0].trial;
        out.push(btn('oath:' + f, STR.oathTake, t.label, 'evil-oath-' + f, !!o));
        if (t.alt) out.push(btn('oath:' + f + ':alt', tx(STR.oathTakeAlt, { label: t.alt.label || '' }), '', 'evil-oath-alt-' + f, !!o));
        if (o) out.push('<p class="sub">' + esc(tx(STR.oathOther, { name: name(o.f) })) + '</p>');
      }
      const h = EV(f).hunt, H = h ? s.hostility[hkey(f)] || 0 : 0;
      if (H > 0) {
        out.push('<p class="sub red" data-testid="evil-host">' + esc(tx(STR.hostLine, { name: name(f), h: H })) + '</p>');
        if (RT.hereEntry(f)) out.push(btn('pay:' + f, STR.hostPay, tx(STR.hostPayNote, { n: Math.ceil(h.pay * H) }), 'evil-pay-' + f));
      }
    }
    return out.length ? '<div class="rtacts" data-testid="evil-info">' + out.join('') + '</div>' : '';
  }
  function bldBtn(st, B) {
    if (!C.CONFESS_AT.includes(st.townTab) || !S().evil) return '';
    return evilFs().filter(canConfess).map((f) => '<button class="btn gold" data-a="evil" data-v="confess:' + f + '" data-testid="evil-confess-' + f + '" title="' + esc(tx(STR.confessNote, { name: name(f) })) + '">' + STR.confess + '・' + esc(R(f).short || name(f)) + '</button>').join('');
  }
  function uiAct(v) {
    const [a, f, alt] = String(v).split(':');
    let ok = false;
    if (a === 'oath') ok = takeOath(f, alt === 'alt');
    else if (a === 'mark') ok = toggleMark();
    else if (a === 'pay') ok = payHunt(f);
    else if (a === 'confess') ok = confess(f);
    K.commit();
    return ok;
  }

  return {
    X, XW, known, learn, scan, contactOk, takeOath, canOath, oathLack, giveMark, explicit, toggleMark, outed, leak, witness, entered, refuse,
    hunts, covered, payHunt, confess, canConfess, power, addPower, drift, targets, extort, renluTouched, sync, install, infoHtml, bldBtn, uiAct,
  };
})();
