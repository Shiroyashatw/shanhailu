/* 《山海錄》黑水盟（DEV-EVIL-HS；依據 docs/specs/SPEC-EVIL.md v0.2 第 3、5.2、9.7、10.1 節）
 * 掛在邪派框架（js/evil.js）與身分框架（js/route.js）上：投名狀「水封包」、五種差事、水票（放與收）、好處的修正器、黑水規矩、散夥錢、管一截暗路；
 * 對面：替人還帳（9.7）。揭發鬼市、白虎軍緝私（稅卡、突查）是既有的；被借戶與親屬記仇、告發走 SHL_NPC.relAdd 與 EVIL.witness。
 * 資料在 js/evil_data.js（D.ROUTES.heishui、D.EVIL_HS、D.EVIL_HS_STR、物品、行為、門路）。
 * 掛點：black.js bldBtn → HS.bldBtn；black.js 的修正器 black.cut／toll／check／raid／wash／washDays；evil.js 發 evil.oath；ui.js data-a="evil" 的 'hs:*' 交給 HS.uiAct。
 *
 * 對人的動作（SPEC-CHILD）：放水票 loan、收帳與收抵押、交給打手 enforce，兩者都登記成 adult（只限 18 歲以上）；名單用 EVIL.targets（SHL_NPC.pickable），
 * 動手前再問一次 SHL_NPC.canTarget。抵押只是東西或銀兩；還不出錢的人不會被賣、不會被綁（黑水不碰人口）。
 *
 * 存檔（讀用預設、寫才建立）：S.evil.loans = [ { pid, n, due, rate, fm, st: 'open'|'late', town } ]（規格 11 節）
 *   S.evil.hs = { off: { wd, list, took }, debt: { wd, list }, paid: { pid: 日 }, bond: { 入口: 1 }, broke, seal: 'sent', watch: wday, road: 檔, act: { d, n } }
 * 擲骰一律世界擲骰（K.wrnd，標籤 hs:），不動 S.rng。
 */
'use strict';

window.SHL_EVIL_HS = (function () {
  const G = window.SHL, D = window.SHL_DATA, TM = window.SHL_TIME, RT = window.SHL_ROUTE, E = window.SHL_EVIL;
  if (!G || !RT || !E || !D.EVIL_HS || !D.ROUTES.heishui) return null;
  const K = G._k, C = D.EVIL_HS, L0 = C.LOAN, STR = D.EVIL_HS_STR, F = 'heishui', R = D.ROUTES.heishui;
  const LAW = () => window.SHL_LAW, N = () => window.SHL_NPC, FAV = () => window.SHL_FAVOR, DY = () => window.SHL_DYN;
  const tx = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v && v[k] !== undefined ? v[k] : m));
  const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const r2 = (x) => Math.round(x * 100) / 100;
  const S = () => K.S;
  const day = () => K.dayOf(S().t);
  const wday = () => TM.wdayOf(S().t);
  const rank = () => RT.rankOf(F);
  const H = () => (S().hostility && S().hostility.black) || 0;
  const ok = { ok: true }, no = (why) => ({ ok: false, why });
  const LIVE = { on: 1, acting: 1, res: 1 };

  // ================= 載入時登記 =================
  if (D.NPC && D.NPC.ACT) Object.assign(D.NPC.ACT, { loan: 'adult', enforce: 'adult' }); // SPEC-CHILD：只限 18 歲以上
  if (D.LAW.CONTRA && !D.LAW.CONTRA.includes(C.RUN.item)) D.LAW.CONTRA.push(C.RUN.item); // 封貨算違禁（稅卡、突查、過路費照算）
  if (D.NPC_STR) Object.assign(D.NPC_STR.ev, { debt: '欠了黑水的帳', debtfree: '黑水的借據燒了' });
  if (D.REL_STR && D.REL_STR.why) Object.assign(D.REL_STR.why, { hs_enforce: '你叫打手上門討他家人的債', hs_forgive: '你撕了他的水票', hs_payoff: '你替他還清了黑水的帳' });

  // ================= 存檔 =================
  const HB = { off: null, debt: null, paid: {}, bond: {}, broke: 0, seal: null, watch: -1, road: C.ROAD.fee0, act: null };
  function X(w) {
    const s = S(), ev = s.evil;
    if (!ev || !ev.hs) { if (!w) return HB; const x = E.XW(); x.hs = JSON.parse(JSON.stringify(HB)); }
    const x = s.evil; if (!x.loans) x.loans = [];
    return x.hs;
  }
  const loans = () => (S().evil && S().evil.loans) || [];
  const people = () => { const n = N(); return n && n._t && S().world.people ? n._t.people() : {}; };
  const person = (pid) => people()[pid] || null;
  const alive = (p) => !!p && !!LIVE[p.status];
  const who = (pid) => { const p = person(pid); return p ? p.sur + p.given : '某人'; };
  const can = (act, pid) => { const n = N(); return !!n && alive(person(pid)) && n.canTarget(act, pid).ok; };
  const townName = (t) => (D.NODES[t] ? D.NODES[t].name : t);
  const chron = (pid, ev) => { const p = person(pid), n = N(); if (p && n) { p.tie = true; n._t.chron(p, ev, day()); n._t.touch(); } };
  const say = (t, c) => { K.log(t, c); return c !== 'bad'; };

  // ================= 5.2.4 黑水規矩 =================
  // 壞規矩：除名（RT.breakRule → route.leave → evil.js 的追殺值 max(H, 30)）；noH＝追殺值已經由那件事加過（報官 expose_hs）
  function breakRule(id, noH) {
    if (rank() < 0) return false;
    X(true).broke = 1;
    if (!noH && LAW()) LAW().addH(C.SEAL.h);
    return RT.breakRule(F, id, 'sure');
  }
  // 一碰人口立刻壞規矩（每次 commit 檢查；renluTouched 只會由 false 變 true）
  function guard() { const s = S(); if (s && s.ident && rank() >= 0 && E.renluTouched()) { K.log(STR.renluBreak, 'bad'); breakRule('hs_renlu'); } }
  const oathMine = () => { const o = E.X().oath; return !!o && o.f === F ? o : null; };
  TM.on('law.deed', (e) => {
    if (!e || e.id !== 'expose_hs') return;
    if (rank() >= 0) { K.log(STR.ratBreak, 'bad'); breakRule('hs_rat', true); } // 揭發鬼市本身已 H +30（law_data expose_hs.h）
    if (oathMine()) { E.XW().oath = null; dropSeal(); }
  });

  // ================= 4.3 投名狀：水封包 =================
  function dropSeal() { const n = K.countItem(C.SEAL.item); if (n) K.removeItem(C.SEAL.item, n); }
  function giveSeal() {
    const it = { k: C.SEAL.item, n: 1 };
    if (!oathMine() || K.countItem(C.SEAL.item) || X().seal === 'sent') return false;
    if (!K.canAdd(it)) return say(STR.sealFull, 'bad');
    K.addItem(it); K.log(tx(STR.sealGot, { to: C.SEAL.to.map(RT.entryName).join('或') }));
    return true;
  }
  TM.on('evil.oath', (e) => { if (e.f !== F) return; X(true).seal = null; giveSeal(); });
  function canDeliver() { const s = S(); return !!oathMine() && K.countItem(C.SEAL.item) > 0 && s.scene === 'town' && C.SEAL.to.includes(s.townTab); }
  function deliver() {
    if (!canDeliver()) return false;
    K.removeItem(C.SEAL.item, 1); const o = oathMine(); o.done.hs_seal = 1; X(true).seal = 'sent';
    return say(STR.sealDone, 'good');
  }
  // 拆封：壞規矩。還沒入夥只加追殺值（breakRule 只對成員除名）
  function openSeal() {
    if (!oathMine() || !K.countItem(C.SEAL.item)) return false;
    dropSeal(); E.XW().oath = null; K.log(STR.opened, 'bad');
    if (LAW()) LAW().addH(C.SEAL.h); X(true).broke = 1;
    return true;
  }

  // ================= 5.2.1 差事 =================
  const repOf = (j) => C.REP[Math.min(j.min || 0, 2)];
  const atBld = (bid) => S().scene === 'town' && S().townTab === bid;
  const carry = (k, n) => (it) => { const x = { k, n: n || 1 }; if (!K.canAdd(x)) return STR.full; K.addItem(x); return null; };
  const drop = (k) => () => { const n = K.countItem(k); if (n) K.removeItem(k, n); };
  const turnInHere = (j, extra) => (!RT.hereEntry(F) ? no(tx(STR.wrong, { to: R.entries.map(RT.entryName).join('或') })) : extra ? extra(j) : ok);
  // 入口：兩個入口各交一趟水客差事＝「鬼市管事與鹽頭都點頭」
  function bond(j) { const e = j.from || RT.hereEntry(F), x = X(true); if (!e || x.bond[e]) return; x.bond[e] = 1; RT.tally('hs:bond'); }
  // 押暗貨：鹽驢棚拿 8 件封貨，送到後巷鬼市；失手（貨不齊就過期、被查扣、半路放棄）賠 30，不賠 H +10，「無失手」的計數歸零
  function runFail() {
    const s = S(), R0 = C.RUN, t = RT.I().tally;
    if (t['hs:run']) t['hs:run'] = 0;
    if (s.silver >= R0.fail) { s.silver -= R0.fail; K.log(tx(STR.runFail, { n: R0.fail }), 'bad'); }
    else { if (LAW()) LAW().addH(R0.failH); K.log(tx(STR.runFailH, { n: R0.failH }), 'bad'); }
  }
  RT.jobKind('hsrun', {
    title: () => tx(STR.job.run, { n: C.RUN.n, to: RT.entryName(C.RUN.to) }),
    pay: (j) => ({ silver: C.RUN.silver, rep: repOf(j) }),
    onTake: carry(C.RUN.item, C.RUN.n),
    ready: (j) => (!atBld(C.RUN.to) ? no(tx(STR.wrong, { to: RT.entryName(C.RUN.to) })) : K.countItem(C.RUN.item) >= C.RUN.n ? ok : no(tx(STR.runLack, { have: K.countItem(C.RUN.item), n: C.RUN.n }))),
    consume: () => K.removeItem(C.RUN.item, C.RUN.n),
    onDone: () => RT.tally('hs:run'),
    onDrop: () => { drop(C.RUN.item)(); runFail(); },
  });
  // 盯稅卡：到渡陰關待 3 小時（不在入口做，所以接單後不綁入口）；之後 2 日鬼市突查 ×0.5
  RT.jobKind('hswatch', {
    make: () => ({ hours: C.WATCH.hours, worked: 0 }),
    title: () => tx(STR.job.watch, { h: C.WATCH.hours }),
    pay: (j) => ({ silver: C.WATCH.silver, rep: repOf(j) }),
    onTake: (j) => { j.from = j.entry; j.entry = null; return null; },
    ready: (j) => (j.worked < j.hours ? no(tx(STR.notTown, { town: townName(C.WATCH.at) })) : turnInHere(j)),
    consume: () => {},
    act: (j) => {
      if (S().loc !== C.WATCH.at) return say(tx(STR.notTown, { town: townName(C.WATCH.at) }), 'bad') || true;
      K.passTime(C.WATCH.hours, { exposure: 'outdoor', fat: 2 * C.WATCH.hours }); if (S().dead) return true;
      j.worked = j.hours; X(true).watch = wday() + C.WATCH.days; K.log(tx(STR.watched, { h: C.WATCH.hours }));
      return true;
    },
    actLabel: STR.act.watch,
  });
  RT.jobKind('hswash', {
    title: () => tx(STR.job.wash, { to: RT.entryName(C.WASH.to) }),
    pay: (j) => ({ silver: C.WASH.silver, rep: repOf(j) }),
    onTake: carry(C.WASH.item),
    ready: () => (!atBld(C.WASH.to) ? no(tx(STR.wrong, { to: RT.entryName(C.WASH.to) })) : K.countItem(C.WASH.item) ? ok : no(STR.full)),
    consume: () => K.removeItem(C.WASH.item, 1),
    onDrop: drop(C.WASH.item),
  });
  RT.jobKind('hsfix', {
    title: () => tx(STR.job.fix, { to: RT.entryName(C.FIX.to) }),
    pay: (j) => ({ silver: C.FIX.silver, rep: repOf(j) }),
    onTake: (j) => { j.from = j.entry; return carry(C.FIX.item)(j); },
    ready: () => (!atBld(C.FIX.to) ? no(tx(STR.wrong, { to: RT.entryName(C.FIX.to) })) : K.countItem(C.FIX.item) ? ok : no(STR.full)),
    consume: () => { K.removeItem(C.FIX.item, 1); if (LAW()) LAW().act('hs_bribe', { seen: false }); },
    onDone: bond,
    onDrop: drop(C.FIX.item),
  });
  // 收帳：盟裡的借據到期（牆上的借據），上門要錢。收過帳的人記成目擊者（4.7.2③）；手段只有「要」，勒索輕惡
  RT.jobKind('hscollect', {
    make: () => ({ hours: C.COLLECT.hours, worked: 0 }),
    title: () => STR.job.collect,
    pay: (j) => ({ silver: Math.round(30 * (1 + C.DEBT.rate) * C.COLLECT.cut), rep: repOf(j) }), // 單子上的參考（30 兩的帳）；接單時照實際的帳改
    onTake: (j) => {
      const d = debts().find((x) => !takenDebt(x.pid) && can('enforce', x.pid)); if (!d) return STR.noDebt;
      Object.assign(j, { pid: d.pid, town: d.town, owe: d.owe, from: j.entry, entry: null, pay: { silver: Math.round(d.owe * C.COLLECT.cut), rep: repOf(j) } });
      j.title = tx(STR.job.collectWho, { who: who(d.pid), town: townName(d.town), n: d.owe });
      return null;
    },
    ready: (j) => (j.worked < j.hours ? no(tx(STR.notTown, { town: townName(j.town) })) : turnInHere(j)),
    consume: () => {},
    act: (j) => {
      if (S().loc !== j.town || S().scene !== 'town') return say(tx(STR.notTown, { town: townName(j.town) }), 'bad') || true;
      K.passTime(C.COLLECT.hours, { fat: 1 }); if (S().dead) return true;
      j.worked = j.hours;
      if (!can('enforce', j.pid)) { j.pay = { silver: 0, rep: j.pay.rep }; K.log(tx(STR.collectGone, { who: who(j.pid) }), 'bad'); return true; }
      E.extort(j.pid, { f: F, seen: true }); X(true).paid[j.pid] = day();
      K.log(tx(STR.collected, { who: who(j.pid), n: j.owe }));
      return true;
    },
    actLabel: STR.act.collect,
    onDone: bond,
  });
  const takenDebt = (pid) => S().jobs.some((j) => j.kind === 'hscollect' && j.pid === pid);
  // 10.1：成員每交一件差事，勢頭 +0.3
  TM.on('route.jobDone', (e) => { if (e.f === F) E.addPower(F, C.POWER_JOB); });

  // ================= 5.2.2 水票 =================
  // 每 wday 0–n 個借戶（灰窯、渡陰的居民，18 歲以上、沒職位，過 pickable）；同一份名單存著，當天不再變
  function draw(tag, wd, per, skip) {
    const n = Math.floor(K.wrnd(tag, wd, 0) * (per + 1)), out = [];
    for (let i = 0; i < n; i++) {
      const town = L0.towns[Math.floor(K.wrnd(tag + ':t', wd, i) * L0.towns.length)];
      const list = E.targets('loan', town, 3).filter((pid) => !skip(pid) && !out.some((o) => o.pid === pid));
      if (!list.length) continue;
      const pid = list[Math.floor(K.wrnd(tag + ':p', wd, i) * list.length)];
      out.push({ pid, town, n: L0.amts[Math.floor(K.wrnd(tag + ':n', wd, i) * L0.amts.length)], why: C.WHY[Math.floor(K.wrnd(tag + ':w', wd, i) * C.WHY.length)] });
    }
    return out;
  }
  const inLoans = (pid) => loans().some((l) => l.pid === pid);
  function offers() {
    const x = X(true), wd = wday();
    if (!x.off || x.off.wd !== wd) x.off = { wd, list: draw('hs:off', wd, L0.per, (pid) => inLoans(pid) || !!x.paid[pid]), took: {} };
    return x.off.list.filter((o) => !x.off.took[o.pid] && !inLoans(o.pid) && can('loan', o.pid));
  }
  // 盟裡自己的借據：替人還帳與收帳差事的對象（owe＝本利）
  function debts() {
    const x = X(true), wd = wday();
    if (!x.debt || x.debt.wd !== wd) x.debt = { wd, list: draw('hs:debt', wd, C.DEBT.per, (pid) => inLoans(pid)).map((o) => Object.assign(o, { owe: Math.round(o.n * (1 + C.DEBT.rate)) })) };
    return x.debt.list.filter((o) => !x.paid[o.pid] && can('loan', o.pid));
  }
  const atLoanPlace = () => S().scene === 'town' && L0.at.includes(S().townTab);
  function failP(l) { const T = S().world.towns, P = T && T[l.town] ? T[l.town].P : L0.P0; return Math.min(L0.failCap, L0.fail * (1 + (L0.P0 - P) / L0.P0) * (l.fm || 1)); }
  function canLend(pid, n) {
    if (rank() < 1) return no(STR.offRank);
    if (!atLoanPlace()) return no(STR.where);
    if (!G.isOpen(S().townTab)) return no(STR.shut);
    if (H() > 0) return no(tx(STR.hostile, { h: H() }));
    if (!L0.amts.includes(n)) return no(STR.cant);
    if (loans().length >= L0.cap) return no(tx(STR.capFull, { n: L0.cap }));
    if (S().silver < n) return no(STR.noMoney);
    if (!offers().some((o) => o.pid === pid) || !can('loan', pid)) return no(STR.cant);
    return ok;
  }
  function lend(pid, n) {
    const c = canLend(pid, n); if (!c.ok) return say(c.why, 'bad');
    const o = offers().find((v) => v.pid === pid), x = X(true);
    S().silver -= n; x.off.took[pid] = 1;
    S().evil.loans.push({ pid, n, due: day() + L0.days, rate: L0.rate, fm: 1, st: 'open', town: o.town });
    chron(pid, 'debt');
    K.log(tx(STR.lent, { who: who(pid), n, why: o.why }));
    TM.emit('hs.lend', { pid, n });
    return true;
  }
  // 到期（每日 00:00）：還得出 → 本利入帳、盟裡抽利息的 30%；還不出 → 到期沒還，等你處理
  function settle(d) {
    const s = S(); if (!s.evil || !s.evil.loans || !s.evil.loans.length) return;
    s.evil.loans = s.evil.loans.filter((l) => {
      if (l.st !== 'open' || d < l.due) return true;
      if (!alive(person(l.pid))) { K.log(tx(STR.loanGone, { who: who(l.pid), n: l.n }), 'bad'); return false; }
      if (K.wrnd('hs:repay:' + l.pid, d, 0) < failP(l)) { l.st = 'late'; K.log(tx(STR.unpaid, { who: who(l.pid) }), 'bad'); return true; }
      const it = r2(l.n * l.rate), cut = r2(it * L0.cut), got = r2(l.n + it - cut);
      s.silver = r2(s.silver + got); K.log(tx(STR.repaid, { who: who(l.pid), all: r2(l.n + it), cut, got }), 'good');
      return false;
    });
  }
  // 還不出時的四條路：寬限、收抵押、交給打手、銷帳。收抵押與交給打手是對人的動作（enforce），每日最多 actDay 筆
  function actLeft() { const x = X(true); if (!x.act || x.act.d !== day()) x.act = { d: day(), n: 0 }; return L0.actDay - x.act.n; }
  function canLate(pid, k) {
    const l = loans().find((v) => v.pid === pid && v.st === 'late'); if (!l) return no(STR.cant);
    if (!atLoanPlace()) return no(STR.where);
    if ((k === 'pawn' || k === 'enforce') && actLeft() <= 0) return no(tx(STR.actCap, { n: L0.actDay }));
    if (k !== 'forgive' && !can(k === 'grace' ? 'loan' : 'enforce', pid)) return no(STR.cant);
    return { ok: true, l };
  }
  function late(pid, k) {
    const c = canLate(pid, k); if (!c.ok) return say(c.why, 'bad');
    const l = c.l, s = S(), all = r2(l.n * (1 + l.rate)), cut = r2(l.n * l.rate * L0.cut), drop1 = () => { s.evil.loans = s.evil.loans.filter((v) => v !== l); };
    if (k === 'grace') { l.st = 'open'; l.due = day() + L0.grace.days; l.rate = r2(l.rate + L0.grace.rate); l.fm = r2((l.fm || 1) * L0.grace.mul); return say(tx(STR.graced, { who: who(pid) })); }
    if (k === 'forgive') { drop1(); if (LAW()) LAW().act('loan_forgive', { seen: true }); if (N().relAdd) N().relAdd(pid, 'qing', 1, 'hs_forgive'); return say(tx(STR.forgiven, { who: who(pid) }), 'good'); }
    X(true).act.n++;
    if (k === 'pawn') {
      const n = Math.round(l.n * L0.pawn), what = C.PAWN[Math.floor(K.wrnd('hs:pawn:' + pid, day(), 0) * C.PAWN.length)];
      drop1(); s.silver = r2(s.silver + n); return say(tx(STR.pawned, { who: who(pid), what, n }));
    }
    // 交給打手：拿回全額（盟裡照抽）；傷人中惡、被看見加通緝與好感 −8（好感由 favor.js 聽 law.deed 扣）；他記住你（目擊者）；他的親屬記仇；那鎮治安 −0.3
    const p = person(pid), seen = K.wrnd('hs:seen:' + pid, day(), 0) < L0.seen, L = LAW();
    drop1(); s.silver = r2(s.silver + all - cut);
    if (L) L.act('assault', { victim: ['innocent'], seen, detected: seen, loc: l.town, bld: null }); // 罪記在他住的鎮（不是你站的後巷）
    E.witness(pid, F);
    const NX = N(); if (NX && NX.relAdd) Object.values(people()).forEach((q) => { if (alive(q) && q.pid !== pid && (q.kin === pid || q.pid === p.kin) && NX.ageTier(q) !== 'child') NX.relAdd(q.pid, 'chou', L0.kinChou, 'hs_enforce'); });
    if (DY() && s.world.towns && s.world.towns[l.town]) DY().addPulse(l.town, { O: L0.O });
    return say(tx(STR.enforced, { who: who(pid), n: r2(all - cut) }), 'bad');
  }

  // ================= 9.7 對面：替人還帳（在骰坊；誰都能做） =================
  function canPayoff(pid) {
    if (!(S().scene === 'town' && S().townTab === 'hx_dice')) return no(STR.where);
    const d = debts().find((o) => o.pid === pid); if (!d) return no(STR.cant);
    if (S().silver < d.owe) return no(STR.noMoney);
    return { ok: true, d };
  }
  function payoff(pid) {
    const c = canPayoff(pid); if (!c.ok) return say(c.why, 'bad');
    const d = c.d, s = S(), L = LAW(), P = C.PAYOFF;
    s.silver -= d.owe; X(true).paid[pid] = day();
    if (L) { L.act('loan_payoff', { seen: true }); L.addH(P.h); }
    if (FAV()) { const pl = FAV().placeOf(d.town); if (pl) FAV().add(pl, P.favor, 'hs_payoff'); }
    if (N().relAdd) N().relAdd(pid, 'qing', P.qing, 'hs_payoff', { big: true });
    chron(pid, 'debtfree');
    TM.emit('hs.payoff', { pid, n: d.owe });
    return say(tx(STR.paidOff, { who: who(pid), n: d.owe }), 'good');
  }

  // ================= 5.2.3 好處（black.js 的修正器）、10.1 勢頭的效果 =================
  const power = () => E.power(F);
  const lawWeak = () => 1 - D.LAW.LAW_WEAK_K * ((S().influence && S().influence.black) || 0);
  TM.mod('black.cut', () => (S() && rank() >= 0 ? C.PERK.cut : 0));
  TM.mod('black.toll', () => (S() && rank() >= 0 ? C.PERK.toll : 1));
  TM.mod('black.wash', () => (S() && rank() >= 1 ? C.PERK.wash : 0));
  TM.mod('black.washDays', () => (S() && rank() >= 1 ? C.PERK.washDays : 0));
  TM.mod('black.check', () => (S() && power() >= C.HI ? lawWeak() : 1));
  TM.mod('black.raid', () => (S() ? (power() >= C.HI ? lawWeak() : 1) * (X().watch >= wday() ? C.WATCH.raid : 1) : 1));
  // 勢頭 ≤30：鬼市只開 22:00–03:00（其餘時段照別的規則）
  TM.mod('shopHours', (c) => {
    if (c.bid !== 'houxiang_0' || !S() || power() > C.LO) return undefined;
    const m = c.t % 1440, [a, b] = C.LO_HOURS; return m >= a || m < b ? undefined : false;
  });
  // 管一截暗路（水頭）：在鹽驢棚定過路費；每日分成 流量 × 費 × 0.5
  const fee = () => C.ROAD.fees[X().road];
  RT.action('hs_road', {
    f: F, where: 'entry', min: 2, show: () => RT.hereEntry(F) === 'yanlupeng_0',
    label: () => tx(STR.road, { fee: fee() }), note: () => STR.roadNote, check: () => ok,
    run: () => { const x = X(true); x.road = (x.road + 1) % C.ROAD.fees.length; K.log(tx(STR.roadSet, { fee: fee() })); },
  });
  // 散夥（4.8）：沒壞過規矩、沒有追殺、付 100 兩 → 追殺值 0
  let parting = false;
  RT.action('hs_part', {
    f: F, where: 'entry', min: 0, label: () => STR.part, note: () => tx(STR.partNote, { n: C.PART }),
    check: () => (X().broke ? no(STR.partBroke) : H() > 0 ? no(STR.partH) : S().silver < C.PART ? no(STR.noMoney) : ok),
    run: () => { S().silver -= C.PART; parting = true; RT.leave(F); parting = false; },
  });
  TM.on('route.leave', (e) => { if (e.f === F && parting && !e.expelled) { S().hostility.black = 0; K.log(STR.parted, 'good'); } }); // 排在 evil.js 的追殺值之後

  // 入門與升階的恆定條件：黑水在追你（H > 0）就不談（5.2「恆定條件」）
  R.gates.forEach((g) => { const p0 = g.check; g.check = (f, n) => (p0 ? p0(f, n) : null) || (H() > 0 ? tx(STR.hostile, { h: H() }) : null); });

  // ================= 每日 =================
  TM.on('time.newDay', (e) => {
    const s = S(); if (!s || !s.evil) return;
    settle(e.day);
    if (s.evil.hs) {
      if (!oathMine() && K.countItem(C.SEAL.item)) { dropSeal(); K.log(STR.sealGone, 'bad'); } // 投名狀過期作廢：封包收回
      if (rank() >= 2) { const n = Math.round(C.ROAD.flow * fee() * C.ROAD.share); s.silver += n; K.log(tx(STR.roadPay, { n })); }
    }
  });
  K.ext('hs', { after: guard });

  // ================= 畫面 =================
  const b = (v, label, note, dis, tid) => '<button class="evopt' + (dis ? ' dis' : '') + '" ' + (dis ? 'disabled ' : '') + 'data-a="route" data-v="vx:' + v + '" data-testid="' + tid + '">' + esc(label) + '<span>' + esc(note || '') + '</span></button>';
  RT.view('hs_ledger', {
    f: F,
    title: () => STR.ledger,
    html: () => {
      if (!atLoanPlace()) return '<p class="sub">' + STR.where + '</p>';
      let h = '';
      if (rank() >= 1) {
        const off = offers();
        h += '<h3>' + STR.offHead + '</h3>' + (off.length ? '<div class="rtacts" data-testid="hs-offers">' + off.map((o) => L0.amts.map((n) => { const c = canLend(o.pid, n); return b('lend:' + o.pid + '|' + n, who(o.pid) + '（' + townName(o.town) + '）' + tx(STR.lend, { n }), c.ok ? o.why : c.why, !c.ok, 'hs-lend-' + o.pid + '-' + n); }).join('')).join('') + '</div>' : '<p class="sub">' + STR.offNone + '</p>');
        const mine = loans();
        h += '<h3>' + tx(STR.mineHead, { n: mine.length, cap: L0.cap }) + '</h3>';
        h += mine.length ? '<div class="rtacts" data-testid="hs-loans">' + mine.map((l) => '<p class="sub" data-testid="hs-loan-' + l.pid + '">' + esc(who(l.pid) + '・' + l.n + ' 兩・' + (l.st === 'late' ? STR.late : tx(STR.due, { d: l.due }))) + '</p>'
          + (l.st === 'late' ? ['grace', 'pawn', 'enforce', 'forgive'].map((k) => { const c = canLate(l.pid, k); return b('late:' + l.pid + '|' + k, STR.late4[k], c.ok ? STR.late4Note[k] : c.why, !c.ok, 'hs-late-' + l.pid + '-' + k); }).join('') : '')).join('') + '</div>' : '<p class="sub">' + STR.mineNone + '</p>';
      } else h += '<p class="sub">' + STR.offRank + '</p>';
      if (S().townTab === 'hx_dice') {
        const ds = debts();
        h += '<h3>' + STR.debtHead + '</h3>' + (ds.length ? '<div class="rtacts" data-testid="hs-debts">' + ds.map((d) => { const c = canPayoff(d.pid); return b('pay:' + d.pid, who(d.pid) + '（' + townName(d.town) + '）' + tx(STR.payoff, { n: d.owe }), c.ok ? STR.payoffNote : c.why, !c.ok, 'hs-pay-' + d.pid); }).join('') + '</div>' : '<p class="sub">' + STR.debtNone + '</p>');
      }
      return h;
    },
    act: (arg) => {
      const [a, rest] = String(arg).split(/:(.*)/s), [p, k] = String(rest).split('|');
      const r = a === 'lend' ? lend(+p, +k) : a === 'late' ? late(+p, k) : a === 'pay' ? payoff(+p) : false;
      K.commit(); return r;
    },
  });
  // 建築標頭（black.js bldBtn 呼叫）：鬼市、骰坊的「黑水的帳」；鹽驢棚、驛站行商的「交水封包」
  function bldBtn(st) {
    const btn = (v, label, tid) => '<button class="btn gold" data-a="evil" data-v="hs:' + v + '" data-testid="' + tid + '">' + label + '</button>';
    let h = '';
    if (L0.at.includes(st.townTab)) h += btn('ledger', STR.ledger, 'hs-ledger');
    if (canDeliver()) h += btn('seal', STR.seal, 'hs-seal');
    return h;
  }
  // 入口畫面的狀態列：水封包在哪、領、拆
  const info0 = R.info;
  R.info = (f) => {
    let h = info0 ? info0(f) : '', o = oathMine();
    if (o && rank() < 0) {
      const have = K.countItem(C.SEAL.item) > 0, sent = X().seal === 'sent';
      h += '<div class="rtacts" data-testid="hs-info"><p class="sub" data-testid="hs-seal-line">' + esc(tx(STR.line, { state: sent ? STR.sent : have ? STR.inBag : STR.lost })) + '</p>'
        + (!have && !sent ? '<button class="evopt" data-a="evil" data-v="hs:take" data-testid="hs-seal-take">' + STR.sealTake + '<span></span></button>' : '')
        + (have ? '<button class="evopt" data-a="evil" data-v="hs:open" data-testid="hs-seal-open">' + STR.open + '<span>' + STR.openNote + '</span></button>' : '') + '</div>';
    }
    return h;
  };
  function uiAct(v) {
    const a = String(v).split(':')[1]; let r = false;
    if (a === 'ledger') { RT.open(F); RT.openView('hs_ledger'); return true; }
    if (a === 'seal') r = deliver();
    else if (a === 'take') r = giveSeal();
    else if (a === 'open') r = openSeal();
    K.commit(); return r;
  }
  const u0 = E.uiAct;
  E.uiAct = (v) => (/^hs:/.test(String(v)) ? uiAct(v) : u0(v));

  return { X, loans, offers, debts, failP, canLend, lend, settle, canLate, late, canPayoff, payoff, giveSeal, deliver, openSeal, guard, breakRule, bldBtn, uiAct, fee };
})();
