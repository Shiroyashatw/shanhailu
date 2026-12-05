/* 《山海錄》窮奇寨（DEV-EVIL-QQ；依據 docs/specs/SPEC-EVIL.md v0.2 第 3、5.1、6.4.4–6.4.5、9.7、10.1–10.2 節）
 * 資料在 js/evil_qq_data.js；邪派共用的門路、投名狀、記號、認出、脫離、追殺在 js/evil.js（本檔不重寫）。
 * 本檔：六種差事（劫道、銷贓、探巡邏、守卡、收刀、劫鏢）、守卡（反過來收買路錢）、肉票（斷路幫窩關押、交給寨裡勒贖）、好處、
 *       叛寨後的最後一趟、對面（拆路障、護送藥農、救肉票＝DEV-HAND 的救人委託）、路障的買路錢（繳過幾次＝門路、成員免收、拆了不收、換旗加價）。
 * 對人的動作都先過 SHL_NPC.canTarget：守卡的過路人用 pickable('extort')（18 歲以上）；關押 qq_hold、勒贖 extort 都是 adult。
 * 擲骰一律世界擲骰（wrnd，標籤 qq:*）。存檔：S.qq（讀用預設、寫才建立）。
 * 畫面只用既有的掛點：差事走 js/route.js；建築裡的按鈕走 SHL_DYN.bldActs（「動靜」）；事件走 game.js 的 ext；劫行商的兩個選項加在 black.js 的埋伏事件上。
 */
'use strict';

window.SHL_QQ = (function () {
  const G = window.SHL, D = window.SHL_DATA, TM = window.SHL_TIME, RT = window.SHL_ROUTE, EV = window.SHL_EVIL, N = window.SHL_NPC;
  const HD = window.SHL_HAND, BK = window.SHL_BLACK, SITES = window.SHL_SITES, DY = window.SHL_DYN;
  if (!G || !D.QQ || !RT || !EV || !N || !BK || !SITES) return null;
  const K = G._k, C = D.QQ, STR = D.QQ_STR, F = 'qiongqi';
  const LAW = () => window.SHL_LAW, FV = () => window.SHL_FAVOR;
  const tx = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v && v[k] !== undefined ? v[k] : m));
  const pct = (p) => Math.round(p * 100 + 1e-9);
  const S = () => K.S;
  const day = () => K.dayOf(S().t);
  const rank = () => RT.rankOf(F);
  const nodeName = (id) => (D.NODES[id] ? D.NODES[id].name : id);
  const LIVE = { on: 1, acting: 1, res: 1 };

  // 動作類別（SPEC-CHILD 3.5）：關押只限 18 歲以上；守卡的勒索用既有的 extort（adult）、搶用 rob（normal）
  D.NPC.ACT.qq_hold = 'adult';
  if (!D.NPC.NEVER_CARE.includes('qq_hold')) D.NPC.NEVER_CARE.push('qq_hold');
  N.checkActs();
  Object.assign(D.ROUTE_STR.kind, STR.kind);

  // ================= 存檔 =================
  const BL = { n: 0, shift: null, den: [], tip: null, razeUntil: -1, herbDay: -99, last: -1, lastUsed: false, whistle: -99, chenghuang: null };
  function X() {
    const s = S(); if (!s.qq || typeof s.qq !== 'object') s.qq = {};
    Object.keys(BL).forEach((k) => { if (s.qq[k] === undefined) s.qq[k] = JSON.parse(JSON.stringify(BL[k])); });
    return s.qq;
  }
  const XR = () => (S() && S().qq) || BL;
  const u = (tag) => K.wrnd('qq:' + tag, S().t, X().n++);
  const uri = (tag, a, b) => a + Math.floor(u(tag) * (b - a + 1));
  const pickW = (tag, obj) => { const ks = Object.keys(obj), tot = ks.reduce((a, k) => a + obj[k].w, 0); let v = u(tag) * tot; for (const k of ks) { v -= obj[k].w; if (v < 0) return k; } return ks[ks.length - 1]; };
  const P = (pid) => (N.ensure() ? S().world.people[pid] : null);
  const full = (p) => p.sur + p.given;
  const L0 = (id, ctx) => { const L = LAW(); return L ? L.act(id, ctx) : null; };

  // ================= 路障：買路錢（繳過幾次＝門路；成員免收；拆了不收；匪勢 ≥ 50 換旗加價） =================
  const T0 = () => D.SITES['YJ-04'].toll.fee;
  TM.mod('site.toll', (c) => {
    if (c.id !== C.GATE_AT || !S()) return 1;
    if (rank() >= 0 || XR().razeUntil >= day()) return 0;
    const R = S().world && S().world.region;
    return R && R.B >= C.FLAG_B ? C.FLAG_FEE / T0() : 1;
  });
  const paid0 = SITES.paid;
  SITES.paid = (r) => {
    const hit = r && r.pay && r.ts.some((t) => t.id === C.GATE_AT && t.fee);
    paid0(r);
    if (hit) { RT.tally('toll:' + C.GATE_AT); EV.scan(); }
  };
  // 據點被端（人手歸 0）：窩與路障的棚子關門，到人手回到 1（5.1.4）
  const crew = () => { const R = S() && S().world && S().world.region; return R ? R.crew : 1; };
  TM.mod('shopHours', (c) => (C.ENTRIES.includes(c.bid) && S() && crew() < 1 ? false : undefined));

  // 門路達成：窩那邊有人替你引薦（DEV-WILD-a：窩本身一直在地圖上，S.known 改成「被引薦過」），引導記下「聽說」
  function reveal() {
    const s = S(); if (!s || s.dead || !EV.known(F) || s.known[C.DEN]) return;
    s.known[C.DEN] = true;
    if (window.SHL_GUIDE) window.SHL_GUIDE.hear('an_qq', 'self');
  }

  // ================= 差事（5.1.1） =================
  const atEntry = () => !!RT.hereEntry(F);
  const notHere = { ok: false, why: STR.why.here };
  const pay = (j, silver) => ({ silver: Math.max(0, Math.round(silver)), rep: j.rep !== undefined ? j.rep : 0 });
  // 劫一趟：指定一個官道或野徑上可以埋伏的點（避開斷路幫自己的地盤，免得跟「搶地盤」打架）
  const robSpots = () => Object.keys(BK.AMB).filter((id) => !D.NODES[id].reg && !D.NODES[id].hidden && !/^YJ-/.test(D.NODES[id].pt || '') && !D.BLACK.GANG.at.includes(id)).sort();
  RT.jobKind('qq_rob', {
    make: (tpl, f, e, d, x) => { const L = robSpots(); return L.length ? { to: L[Math.floor(x * L.length)], got: 0 } : null; },
    title: (j) => tx(STR.title.qq_rob, { at: nodeName(j.to) }),
    pay: (j) => pay(j, 0),
    ready: (j) => (!atEntry() ? notHere : j.got ? { ok: true } : { ok: false, why: tx(STR.why.rob, { at: nodeName(j.to) }) }),
    // 留下貨值的一半：劫來的貨交一半回寨裡
    consume: (j) => { const s = S(); let n = Math.floor(s.pack.reduce((a, it) => { const m = G.markOf(it); return a + (m && m.c === 'rob' && it.k !== 'eq' ? it.n : 0); }, 0) / 2); s.pack.forEach((it, i) => { const m = G.markOf(it); if (n > 0 && m && m.c === 'rob' && it.k !== 'eq') { const t = Math.min(n, it.n); it.n -= t; n -= t; if (it.n <= 0) s.pack[i] = null; } }); },
    onDone: () => EV.addPower(F, C.POWER.rob),
  });
  // 銷贓：接單拿 3–5 件寨裡的貨（記號上帶差事編號），賣掉之後把錢交回，寨裡給兩成
  const fenceItems = (j) => S().pack.filter((it) => { const m = G.markOf(it); return m && m.qq === j.id; });
  RT.jobKind('qq_fence', {
    make: (tpl, f, e, d, x) => ({ n: C.FENCE.n[0] + Math.floor(x * (C.FENCE.n[1] - C.FENCE.n[0] + 1)), got: 0 }),
    title: (j) => tx(STR.title.qq_fence, { n: j.n }),
    pay: (j) => pay(j, j.got * C.FENCE.keep),
    onTake: (j) => {
      const its = []; for (let i = 0; i < j.n; i++) { const it = BK.mkItem(C.FENCE.goods[Math.floor(K.wrnd('qq:fence', S().t, i) * C.FENCE.goods.length)], 1, 'star', 'rob'); it.mark.qq = j.id; its.push(it); }
      if (!its.every((it) => K.canAdd(it))) return STR.fenceFull;
      its.forEach((it) => K.addItem(it)); K.log(tx(STR.fenceGot, { n: j.n })); return null;
    },
    ready: (j) => (!atEntry() ? notHere : fenceItems(j).length || !j.got ? { ok: false, why: STR.why.fence } : S().silver < j.got ? { ok: false, why: tx(STR.why.fenceOwe, { n: j.got }) } : { ok: true }),
    consume: (j) => { S().silver -= j.got; j.pay = pay(j, j.got * C.FENCE.keep); },
    onDrop: (j) => { const s = S(); s.pack.forEach((it, i) => { const m = G.markOf(it); if (m && m.qq === j.id) s.pack[i] = null; }); },
  });
  const sell0 = BK.afterSell;
  BK.afterSell = (it, n, got, B) => { sell0(it, n, got, B); const m = G.markOf(it), j = m && m.qq && (S().jobs || []).find((x) => x.id === m.qq); if (j) j.got = (j.got || 0) + got; };
  // 探巡邏：白天到驛站或灰窯看一眼（人在那裡、白天就算看到）
  RT.jobKind('qq_scout', {
    make: (tpl, f, e, d, x) => ({ to: C.SCOUT.at[Math.floor(x * C.SCOUT.at.length)], seen: false }),
    title: (j) => tx(STR.title.qq_scout, { at: nodeName(j.to) }),
    pay: (j) => pay(j, j.silver),
    ready: (j) => (!atEntry() ? notHere : j.seen ? { ok: true } : { ok: false, why: tx(STR.why.scout, { at: nodeName(j.to) }) }),
    consume: () => {},
  });
  // 守卡（5.1.2）：在岔口路障開班，一班一個事件序列；收班時把報酬寫回差事
  RT.jobKind('qq_gate', {
    make: () => ({ hours: 1, worked: 0 }),
    title: () => STR.title.qq_gate,
    pay: (j) => pay(j, C.GATE.base),
    ready: (j) => (!atEntry() ? notHere : j.worked >= j.hours ? { ok: true } : { ok: false, why: STR.why.gate }),
    consume: () => {},
    act: (j) => startShift(j),
    actLabel: STR.gateAct,
  });
  // 收刀：交 2 件兵器（行囊裡的、不是制式的），照行情 ×1.1
  const weapons = () => S().pack.map((it, i) => ({ it, i })).filter((o) => o.it && o.it.k === 'eq' && K.eqBase(o.it.eq).slot === 'main' && !K.boundIt(o.it));
  RT.jobKind('qq_arms', {
    make: () => ({ n: C.ARMS.n }),
    title: (j) => tx(STR.title.qq_arms, { n: j.n }),
    pay: (j) => pay(j, 0),
    ready: (j) => (!atEntry() ? notHere : weapons().length >= j.n ? { ok: true } : { ok: false, why: tx(STR.why.arms, { have: weapons().length, n: j.n }) }),
    consume: (j) => { let v = 0; weapons().slice(0, j.n).forEach((o) => { v += BK.baseVal(o.it); S().pack[o.i] = null; }); j.pay = pay(j, v * C.ARMS.mult); },
    onDone: () => EV.addPower(F, C.POWER.arms),
  });
  // 帶隊劫鏢（核心）：在入口出發＝打兩個鏢師；劫到的鏢貨交回，寨裡給貨值六成；乘黃鏢局記仇（先記旗標）
  RT.jobKind('qq_escort', {
    make: () => ({ hours: 1, worked: 0 }),
    title: () => STR.title.qq_escort,
    pay: (j) => pay(j, 0),
    ready: (j) => (!atEntry() ? notHere : j.worked >= j.hours ? { ok: true } : { ok: false, why: STR.why.escort }),
    consume: (j) => { const s = S(); let v = 0; s.pack.forEach((it, i) => { const m = G.markOf(it); if (m && m.o === 'escort' && m.qq === j.id) { v += BK.baseVal(it) * (it.k === 'eq' ? 1 : it.n); s.pack[i] = null; } }); j.pay = pay(j, v * C.ESCORT.keep); },
    act: (j) => { const s = S(); if (!atEntry()) return false; s.event = null; s.overlay = null; K.startCombat(C.ESCORT.foes.slice(), { type: 'event', ext: 'qq', act: 'escort', jid: j.id, node: s.loc, then: s.loc }); return true; },
    actLabel: STR.escortAct,
  });

  // ================= 守卡（5.1.2） =================
  const O = (k, label, note, off) => ({ k, label, note: note || '', off: !!off });
  function open(title, text, opts, extra) {
    const s = S();
    s.event = Object.assign({ id: 'qq', ext: 'qq', dest: s.loc, result: null, dyn: { title, text, opts } }, extra || {});
    s.scene = 'event'; s.townTab = null; s.street = null; s.say = null; s.trade = null; s.overlay = null;
    return s.event;
  }
  function roll(pool) {
    const W = C.GATE.who, id = pickW('gate', W), w = W[id];
    const t = { who: id, name: w.name };
    if (w.patrol) return t;
    if (w.named && !pool.length) return Object.assign(t, { who: 'escort', name: W.escort.name, purse: uri('purse', W.escort.purse[0], W.escort.purse[1]), armed: true, tell: false, est: [0, 0] }); // 鎮上挑不出人：換成鏢師
    if (w.named) t.pid = pool.splice(Math.floor(u('pick') * pool.length), 1)[0];
    t.purse = uri('purse', w.purse[0], w.purse[1]); t.armed = u('armed') < w.armed; t.poor = !!w.poor;
    const T = C.GATE.tell, E = C.GATE.est, sk = K.profLv('shuo') + K.profLv('jian');
    t.tell = u('tell') < Math.min(T.hi, T.a + T.k * sk);
    const err = Math.max(E.lo, E.a - E.k * sk), mid = t.purse * (1 + (u('est') * 2 - 1) * err * 0.5);
    t.est = [Math.max(0, Math.round(mid * (1 - err))), Math.round(mid * (1 + err))];
    return t;
  }
  function startShift(j) {
    const s = S(), ph = K.phaseOf(s.t);
    if (!RT.atEntry(C.GATE_AT + '_0')) return false;
    if (ph !== 'day' && ph !== 'dusk') { K.log(STR.gateWhen, 'bad'); return true; }
    const G0 = C.GATE, n = uri('n', G0.n[0], G0.n[1]);
    const pool = EV.targets('extort', 'huiyao', n).filter((pid) => !(HD && HD.capOf(pid)));
    const list = []; for (let i = 0; i < n; i++) list.push(roll(pool));
    X().shift = { jid: j.id, list, i: 0, got: 0, freed: 0 };
    show();
    return true;
  }
  const whoName = (t) => (t.pid && P(t.pid) ? t.name + full(P(t.pid)) : t.name);
  function show() {
    const sh = X().shift, t = sh.list[sh.i], G0 = C.GATE, A = STR, nm = whoName(t);
    const title = tx(A.gTitle, { i: sh.i + 1, n: sh.list.length, who: nm });
    if (t.who === 'patrol') return open(title, tx(A.patrolText, { who: nm }), [O('g_pass', A.pass, A.passNote), O('g_fight', A.fight, A.fightNote)], { qq: 'gate' });
    const est = t.tell ? tx(A.est, { lo: t.est[0], hi: t.est[1] }) : A.estNo, knife = t.tell && t.armed ? A.knife : A.noKnife;
    const opts = [O('g_pass', A.pass, A.passNote), O('g_toll', A.toll, tx(A.tollNote, { n: G0.fee })), O('g_ext', A.ext, tx(A.extNote, { n: G0.extort })),
      t.armed ? O('g_rob', A.robFight, A.robFightNote) : O('g_rob', A.rob, A.robNote)];
    if (t.poor) opts.push(O('g_free', A.free, A.freeNote));
    // 有名字的人：每個下手選項再過一次 canTarget（名單已經過 pickable）
    const ok = (k) => !t.pid || N.canTarget(k === 'g_rob' ? 'rob' : 'extort', t.pid).ok;
    open(title, tx(A.gText, { who: nm, est, knife, got: sh.got, quota: G0.quota }), opts.filter((o) => o.k === 'g_pass' || o.k === 'g_free' || ok(o.k)), { qq: 'gate' });
  }
  // 勒索與搶都是對有名字的人：記行為、目擊者、灰窯好感
  function hitPerson(t, deed) {
    L0(deed, { seen: true, detected: false, victim: ['innocent'], loc: C.GATE_AT });
    if (!t.pid) return;
    EV.witness(t.pid, F);
    if (C.GATE.who[t.who].favor && FV()) { const fp = FV().placeOf('huiyao'); if (fp) FV().add(fp, C.GATE.favor, 'evil_qq'); }
  }
  function res(ev, text, cls) { ev.result = text; ev.dyn.opts = []; K.log(text, cls === undefined ? '' : cls); }
  function gateChoose(k, ev) {
    const s = S(), sh = X().shift, t = sh && sh.list[sh.i], G0 = C.GATE, A = STR; if (!t) return;
    const nm = whoName(t);
    if (t.pid && k !== 'g_pass' && k !== 'g_free' && !N.canTarget(k === 'g_rob' ? 'rob' : 'extort', t.pid).ok) return;
    K.passTime(G0.hours / sh.list.length, { exposure: 'outdoor' }); if (s.dead) return;
    switch (k) {
      case 'g_pass': return res(ev, tx(A.rPass, { who: nm }));
      case 'g_free': sh.freed++; L0('alms', { seen: true }); return res(ev, tx(A.rFree, { who: nm }));
      case 'g_toll': case 'g_ext': {
        const n = k === 'g_toll' ? G0.fee : G0.extort;
        if (t.purse < n) return res(ev, tx(A.rShort, { who: nm }));
        sh.got += n; t.purse -= n; hitPerson(t, 'extort');
        return res(ev, tx(k === 'g_toll' ? A.rToll : A.rExt, { who: nm, n }), 'bad');
      }
      case 'g_rob':
        if (t.armed) { s.event = null; return K.startCombat((t.who === 'escort' ? G0.foe.escort : G0.foe.armed).slice(), { type: 'event', ext: 'qq', act: 'gateRob', node: C.GATE_AT, then: C.GATE_AT }); }
        sh.got += t.purse; hitPerson(t, 'rob');
        return res(ev, tx(A.rRob, { who: nm, n: t.purse }), 'bad');
      case 'g_fight': s.event = null; return K.startCombat(G0.foe.patrol.slice(), { type: 'event', ext: 'qq', act: 'gatePatrol', node: C.GATE_AT, then: C.GATE_AT, jur: 'wang' });
    }
  }
  const gradeOf = (got) => (got >= C.GATE.quota ? 3 : got >= C.GATE.quota * C.GATE.mid ? 2 : 1);
  function next() {
    const sh = X().shift; sh.i++;
    if (sh.i < sh.list.length) return show();
    const G0 = C.GATE, g = gradeOf(sh.got), j = (S().jobs || []).find((x) => x.id === sh.jid);
    if (j) { j.worked = j.hours; j.pay = { silver: G0.base + Math.floor(sh.got * G0.share), rep: Math.max(0, G0.rep[g - 1] - G0.freeRep * sh.freed) }; }
    if (g === 3) RT.tally('qq:top');
    EV.addPower(F, G0.power);
    X().shift = null;
    const ev = open(STR.settle, '', []); res(ev, tx(STR.settleText, { got: sh.got, quota: G0.quota, grade: STR.grade[g], base: G0.base }), g === 3 ? 'good' : '');
  }

  // ================= 劫行商：亮寨旗（小頭目）、喚獸哨（當家）（5.1.3）；黑攤的商隊口風（嘍囉） =================
  function robLoot(n, o) { const its = []; for (let i = 0; i < n; i++) its.push(BK.mkItem(D.BLACK.STAR_GOODS[Math.floor(u('loot') * D.BLACK.STAR_GOODS.length)], 1, o, 'rob')); return its; }
  function canWhistle() { return rank() >= 2 && day() - XR().whistle >= C.WHISTLE.every; }
  function canFlag() { const m = EV.X().mark; return rank() >= 1 && !!m && m.f === F && m.shown; }
  function ambushHook() {
    const s = S(), ev = s.event; if (!ev || ev.ext !== 'black' || ev.result || ev.qqSeen) return;
    ev.qqSeen = true;
    const x = XR();
    if (ev.who === 'walker' && x.tip && x.tip.day === day() && x.tip.at === ev.dest && !x.tip.used) { X().tip.used = true; BK.openAmb('trader'); return ambushHook(); }
    if (ev.who !== 'trader') return;
    const add = [];
    if (canFlag()) add.push(O('qq_flag', STR.flag, tx(STR.flagNote, { p: pct(C.FLAG.p) })));
    if (canWhistle()) add.push(O('qq_whistle', STR.whistle, tx(STR.whistleNote, { p: pct(C.WHISTLE.p) })));
    if (!add.length) return;
    ev.dyn.opts = add.concat(ev.dyn.opts); ev.ext = 'qq'; ev.qq = 'amb';
  }
  function ambChoose(k, ev) {
    if (k !== 'qq_flag' && k !== 'qq_whistle') { ev.ext = 'black'; return G.eventChoose(k); }
    const s = S(), w = k === 'qq_whistle';
    if (w) X().whistle = day();
    ev.dyn.opts = ev.dyn.opts.filter((o) => o.k !== k);
    if (u('amb') >= (w ? C.WHISTLE.p : C.FLAG.p)) { ev.dyn.text = w ? STR.whistleNo : STR.flagNo; return; }
    const its = robLoot(uri('goods', D.BLACK.AMBUSH.goods[0], D.BLACK.AMBUSH.goods[1]), 'star'), n = uri('silver', D.BLACK.AMBUSH.silver[0], D.BLACK.AMBUSH.silver[1]);
    its.forEach((it) => K.addItem(it)); s.silver += n;
    const A = BK.AMB[s.loc] || {};
    L0('rob', Object.assign({ seen: true, victim: ['innocent'], loc: s.loc, mark: 'star' }, A.road ? { road: A.road } : {}));
    res(ev, tx(w ? STR.whistleOk : STR.flagOk, { what: its.map((it) => G.itemName(it)).join('、'), n }), 'bad');
  }

  // ================= 肉票（6.4.4 斷路幫窩關押、6.4.5 交給寨裡勒贖） =================
  const holdOk = (pid) => { const p = P(pid); return !!p && N.canTarget('qq_hold', p).ok; };
  function payerOf(c, p) { if (c.seat) return 'boss'; const kin = p.kin && P(p.kin); return kin && LIVE[kin.status] ? 'kin' : null; }
  function askOf(c) { const R = D.HAND.RANSOM; return (c.seat ? R.post : R.resident)[C.RANSOM.step]; }
  // 對面：家裡人在灰窯委託板貼救人的告示（DEV-HAND 的救人委託；救人＝在窩裡打兩名幫眾）
  function post(c) {
    const s = S(), p = P(c.pid), W = D.HAND.WORLD_SNATCH, d = day(); if (!p || !HD) return;
    const q = { id: 'hr' + c.pid, town: W.town, kind: 'rescue', extra: true, fixed: false, prog: 0, need: 1, status: 'open', g: '救', ic: 'parcel',
      title: tx(D.HAND_STR.rescueQ, { name: full(p) }), where: tx(D.HAND_STR.rescueWhere, { at: nodeName(C.DEN) }), reward: W.reward, due: d + W.days, node: C.DEN, near: C.DEN, hand: c.pid };
    if (!s.quests.some((x) => x.id === q.id)) { s.quests.push(q); HD.X().snatch.push({ pid: c.pid, qid: q.id, at: C.DEN }); }
    s.known[C.DEN] = true; // 告示寫明關在哪
  }
  function unpost(pid) { const s = S(); s.quests = s.quests.filter((q) => q.id !== 'hr' + pid || q.status === 'claimed'); if (HD) HD.X().snatch = HD.X().snatch.filter((r) => r.pid !== pid); }
  function dropDen(c) { X().den = X().den.filter((y) => y !== c); unpost(c.pid); }
  function hold(pid) {
    const x = HD.X(), c = x.carry.find((y) => y.pid === pid); if (!c || !holdOk(pid) || rank() < 0) return false;
    x.carry = x.carry.filter((y) => y !== c); K.removeItem('sack_person', 1);
    c.since = day(); X().den.push(c); post(c);
    return tx(STR.held, { name: full(P(pid)) });
  }
  function takeOut(c) {
    if (!K.canAdd({ k: 'sack_person', n: 1 })) return '行囊滿了。';
    dropDen(c); const t = S().t; Object.assign(c, { wake: t, last: t, awake: true, ransomDay: undefined }); HD.X().carry.push(c); K.addItem({ k: 'sack_person', n: 1 });
    return tx(STR.took, { name: full(P(c.pid)) });
  }
  function free(c, why, msg) { dropDen(c); HD.release(c, why); const p = P(c.pid); const t = tx(msg, { name: p ? full(p) : '' }); K.log(t, why === 'free' ? '' : 'bad'); return t; }
  function handOver(c) {
    const p = P(c.pid), who = p && payerOf(c, p); if (!who || !N.canTarget('extort', p).ok) return false;
    c.ransomDay = day() + C.RANSOM.days; c.payer = who;
    return tx(STR.handed, { name: full(p) });
  }
  function denDaily(d) {
    const x = X(), s = S();
    x.den.slice().forEach((c) => {
      const p = P(c.pid);
      if (!p || p.status !== 'missing') { x.den = x.den.filter((y) => y !== c); return; } // 被救走、家裡贖回（DEV-HAND）
      if (rank() < 0) return free(c, 'free', STR.leftFree);
      if (c.ransomDay !== undefined && d >= c.ransomDay) { // 寨裡去勒贖：報官機率以最低一檔為基準、每高一檔 +0.1（九 10）
        const R = D.HAND.RANSOM, rep = K.wrnd('qq:ransom', c.pid, d) < R.report[c.payer] + R.report.perStep * C.RANSOM.step;
        if (rep) return free(c, 'found', STR.reported);
        const n = Math.floor(askOf(c) * C.RANSOM.share); s.silver += n;
        L0('extort', { seen: false, victim: ['innocent'] }); if (c.knew) EV.witness(c.pid, F);
        return free(c, 'paid', tx(STR.paid, { n, name: '{name}' }));
      }
      if (d - c.since > C.HOLD.days) { // 關進去那天起算 3 日免費
        if (s.silver < C.HOLD.fee) return free(c, 'free', STR.feeNo);
        s.silver -= C.HOLD.fee; K.log(tx(STR.fee, { n: C.HOLD.fee }), 'bad');
      }
    });
  }

  // ================= 對面：拆路障、護送藥農（9.7） =================
  const razed = () => XR().razeUntil >= day();
  function raze() { const s = S(); s.event = null; K.startCombat(C.RAZE.foes.slice(), { type: 'event', ext: 'qq', act: 'raze', node: C.GATE_AT, then: C.GATE_AT }); return true; }
  const herbQ = () => (S().quests || []).find((q) => q.kind === 'qq_herb' && q.status === 'active') || null;
  function herbDone() { const q = herbQ(); if (!q) return ''; q.status = 'done'; q.prog = q.need; L0('escort_done', { seen: true }); K.log(STR.herbDone, 'good'); return STR.herbDone; }
  function herbPost(d) {
    const s = S(), H = C.HERB; if (crew() < 1 || d - XR().herbDay < H.every || s.quests.some((q) => q.kind === 'qq_herb' && q.status !== 'claimed')) return;
    if (s.quests.filter((q) => q.town === 'huiyao' && !q.giver && q.status !== 'claimed').length >= 5) return; // 委託板放到第 6 張起版面會蓋到右邊的說明（tests/e2e-devfavor.js 的版面檢查）
    if (K.wrnd('qq:herb', d, 0) >= 0.5) return;
    X().herbDay = d;
    s.quests.push({ id: 'qqh' + d, town: 'huiyao', kind: 'qq_herb', extra: true, fixed: false, prog: 0, need: 1, status: 'open', g: '護', ic: 'parcel', title: STR.herbQ, where: STR.herbWhere, reward: H.reward, due: d + H.days, node: C.GATE_AT, near: C.GATE_AT });
  }

  // ================= 戰鬥結束 =================
  function combatEnd(ctx, how) {
    const s = S(); if (s.dead) return;
    const win = how === 'win';
    K.enterNode(ctx.node);
    switch (ctx.act) {
      case 'gateRob': case 'gatePatrol': {
        const sh = X().shift, t = sh && sh.list[sh.i]; if (!t) return;
        if (ctx.act === 'gatePatrol') L0('assault', { victim: ['guard'], seen: true, detected: true, jur: 'wang', loc: C.GATE_AT }); // 打巡邏＝傷官
        else if (win) { sh.got += t.purse; hitPerson(t, 'rob'); }
        const ev = open(tx(STR.gTitle, { i: sh.i + 1, n: sh.list.length, who: whoName(t) }), '', [], { qq: 'gate' });
        return res(ev, win && ctx.act === 'gateRob' ? tx(STR.rRob, { who: whoName(t), n: t.purse }) : win ? tx(STR.rPass, { who: whoName(t) }) : tx(STR.rFled, { who: whoName(t) }), 'bad');
      }
      case 'escort': {
        const j = (s.jobs || []).find((x) => x.id === ctx.jid); if (!win || !j) { K.log(STR.escortNo, 'bad'); return; }
        const its = []; for (let i = uri('esc', C.ESCORT.goods[0], C.ESCORT.goods[1]); i > 0; i--) { const it = BK.mkItem(D.BLACK.STAR_GOODS[Math.floor(u('esck') * D.BLACK.STAR_GOODS.length)], 1, 'escort', 'rob'); it.mark.qq = j.id; its.push(it); }
        its.forEach((it) => K.addItem(it)); j.worked = j.hours;
        L0('rob', { seen: true, victim: ['innocent'], loc: s.loc, mark: 'escort' });
        X().chenghuang = day(); K.log(STR.chenghuang, 'bad');
        K.log(tx(STR.escortWin, { what: its.map((it) => G.itemName(it)).join('、') }), 'bad');
        return;
      }
      case 'raze':
        if (!win) return;
        X().razeUntil = day() + C.RAZE.days - 1; EV.addPower(F, C.RAZE.power);
        if (FV()) { const fp = FV().placeOf('huiyao'); if (fp) FV().add(fp, C.RAZE.favor, 'qq_raze'); }
        K.log(STR.razed, 'good'); return;
      case 'herb': if (win) herbDone(); return;
    }
  }
  function choose(k, ev) {
    if (ev.qq === 'amb') return ambChoose(k, ev);
    if (ev.qq === 'gate') return gateChoose(k, ev);
  }
  function done(ev) {
    if (ev.qq === 'gate' && X().shift) return next();
    K.enterNode(ev.dest);
  }
  function after() {
    const s = S(); if (!s || s.dead) return;
    reveal(); ambushHook();
    if (s.qq && s.qq.den.length) s.qq.den = s.qq.den.filter((c) => { const p = P(c.pid); return p && p.status === 'missing'; }); // 被救走（DEV-HAND 的救人委託）
    if (window.SHL_GUIDE && !window.SHL_GUIDE.FN.qqKnown) Object.assign(window.SHL_GUIDE.FN, { qqKnown: () => EV.known(F), qqHerbQ: () => (S().quests || []).some((q) => q.kind === 'qq_herb') });
    (s.jobs || []).forEach((j) => { if (j.kind === 'qq_scout' && !j.seen && s.loc === j.to && s.scene === 'town') { const h = (s.t % 1440) / 60; if (h >= C.SCOUT.hours[0] && h < C.SCOUT.hours[1]) { j.seen = true; K.log(tx(STR.scoutSaw, { at: nodeName(j.to) })); } } });
  }
  K.ext('qq', { choose, done, combatEnd, after });
  if (D.FAVOR_STR && D.FAVOR_STR.why) Object.assign(D.FAVOR_STR.why, { evil_qq: '被斷路幫勒索', qq_raze: '拆了岔口路障' });

  // ================= 事件 =================
  TM.on('law.deed', (e) => {
    const s = S(); if (!s || !e) return;
    if (e.id === 'rob') {
      (s.jobs || []).forEach((j) => { if (j.kind === 'qq_rob' && j.to === e.loc) j.got = 1; });
      if (s.qq && s.qq.last >= day() && !s.qq.lastUsed) { s.qq.lastUsed = true; s.qq.last = -1; s.hostility[F] = Math.max(0, (s.hostility[F] || 0) - C.LAST.cut); K.log(tx(STR.lastDone, { n: C.LAST.cut }), 'good'); }
    }
  });
  TM.on('route.leave', (e) => { if (e.f === F && S().qq) denDaily(day()); });
  TM.on('time.newDay', (e) => {
    const s = S(); if (!s || !s.world || s.dead) return;
    herbPost(e.day);
    // 當家：斷路幫人手上限 +1（regionTick 讀 D.WORLD.CREW_CAP）、路障分成
    const cap = D.WORLD.CREW_CAP; if (!C._cap) C._cap = cap.slice();
    D.WORLD.CREW_CAP = C._cap.map((v) => v + (rank() >= 2 ? C.CREW_PLUS : 0));
    if (rank() >= 2 && crew() >= 1) { const n = Math.round(crew() * C.DIVIDEND); s.silver += n; K.log(tx(STR.dividend, { n }), 'good'); }
    if (s.qq) denDaily(e.day);
  });
  // 擋剿：在「斷路幫與巡邏衝突」選通風報信（js/dark.js 的 tip），身在寨裡就記一件功績（升核心的擔保）
  const DK = window.SHL_DARK;
  if (DK && DK.tip) { const tip0 = DK.tip; DK.tip = function () { const r = tip0.apply(this, arguments); if (rank() >= 0) RT.tally('qq:guard'); return r; }; }
  // 嘍囉：黑攤收贓 0.50 → 0.55
  TM.mod('route.sellMult', (c) => (c.bid === 'heitan_0' && rank() >= 0 && c.it && G.markOf(c.it) ? C.STALL : 1));
  // 小頭目：王法賄賂 ×0.8（law.js 的 law.bribe）
  TM.mod('law.bribe', (c) => (c.jur === 'wang' && rank() >= 1 ? 0.8 : 1));

  // ================= 建築裡的按鈕（SHL_DYN.bldActs，「動靜」） =================
  if (DY && DY.bldActs) DY.bldActs.push((bid) => {
    const s = S(), out = [], A = STR, x = XR();
    if (bid === 'heitan_0' && rank() >= 0) {
      const done0 = x.tip && x.tip.day === day();
      out.push({ k: 'qq_tip', label: A.tipBtn, note: done0 ? A.tipDone : A.tipNote, off: done0, run: () => { const L = robSpots().concat(D.BLACK.GANG.at.filter((id) => BK.AMB[id])); const at = L[Math.floor(u('tip') * L.length)]; X().tip = { day: day(), at, used: false }; const t = tx(A.tip, { at: nodeName(at) }); K.log(t); return t; } });
    }
    if (!C.ENTRIES.includes(bid)) return out;
    const den = bid === C.DEN + '_0';
    // 叛寨的人：替寨裡辦最後一趟劫道
    const h = RT.I().hist[F];
    if (rank() < 0 && h && h.left !== undefined && (s.hostility[F] || 0) > 0 && !x.lastUsed) out.push({ k: 'qq_last', label: A.last, note: tx(A.lastNote, { d: C.LAST.days, n: C.LAST.cut }), off: x.last >= day(), run: () => { X().last = day() + C.LAST.days - 1; K.log(A.lastTook); return A.lastTook; } });
    if (den && rank() >= 0 && HD) {
      HD.X().carry.filter((c) => holdOk(c.pid)).forEach((c) => out.push({ k: 'qq_hold:' + c.pid, label: tx(A.hold, { name: full(P(c.pid)) }), note: tx(A.holdNote, { d: C.HOLD.days, fee: C.HOLD.fee }), run: () => { const t = hold(c.pid); if (t) K.log(t, 'bad'); return t || ''; } }));
      X().den.filter((c) => P(c.pid)).forEach((c) => {
        const p = P(c.pid), nm = full(p), who = payerOf(c, p);
        out.push({ k: 'qq_take:' + c.pid, label: tx(A.take, { name: nm }), note: A.takeNote, run: () => takeOut(c) });
        out.push({ k: 'qq_free:' + c.pid, label: tx(A.release, { name: nm }), note: A.releaseNote, run: () => free(c, 'free', A.released) });
        if (c.ransomDay === undefined && N.canTarget('extort', p).ok) out.push({ k: 'qq_hand:' + c.pid, label: tx(A.hand, { name: nm }), note: who ? tx(A.handNote, { payer: D.HAND_STR.payer[who], n: askOf(c) }) : A.handNone, off: !who, run: () => { const t = handOver(c); if (t) K.log(t, 'bad'); return t || ''; } });
      });
    }
    if (!den) {
      // 對面：拆路障（非成員、守著的時候）；護送藥農（接了委託）
      if (rank() < 0 && crew() >= 1) out.push({ k: 'qq_raze', label: A.raze, note: razed() ? A.razeDone : A.razeNote, off: razed(), run: raze });
      if (herbQ()) {
        const fee = SITES.tollFee(C.GATE_AT) * 2;
        out.push({ k: 'qq_herbpay', label: A.herbPay, note: tx(A.herbPayNote, { n: fee }), off: s.silver < fee, run: () => { s.silver -= fee; return herbDone(); } });
        out.push({ k: 'qq_herbfight', label: A.herbFight, note: A.herbFightNote, run: () => { s.event = null; K.startCombat(C.HERB.foes.slice(), { type: 'event', ext: 'qq', act: 'herb', node: C.GATE_AT, then: C.GATE_AT }); return ''; } });
      }
    }
    return out;
  });
  if (DY && DY.bldTexts) DY.bldTexts.push((bid) => {
    if (bid === C.DEN + '_0') { const L = XR().den.filter((c) => P(c.pid)).map((c) => tx(STR.holdList, { name: full(P(c.pid)), d: day() - c.since + 1 })); return L.length ? L.join('；') : ''; }
    if (bid === C.GATE_AT + '_0') { const R = S().world && S().world.region; return R && R.B >= C.FLAG_B ? STR.flagText : ''; }
    return '';
  });

  return { C, X, startShift, gateChoose, next, gradeOf, ambushHook, ambChoose, hold, takeOut, free, handOver, denDaily, post, raze, razed, herbQ, herbDone, herbPost, robSpots, combatEnd, reveal };
})();
