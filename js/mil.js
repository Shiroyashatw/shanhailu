/* 《山海錄》從軍：破曉軍團與白虎軍（DEV-MIL；依據 docs/specs/SPEC-MIL.md v0.1，第 9 節定案）
 * 只用 js/route.js 的公開接口（jobKind、action、labelHook、gate 的 check、leave.check、info）與 game.js 的 _k（ext 掛點）。
 * 資料在 js/mil_data.js（D.MIL、D.MIL_STR、D.ROUTES.dawn／warlord）。
 *
 * 存檔：S.ident.x.mil（讀用預設、寫才建立；沒碰過從軍的人存檔完全不變）
 *   f          在役的軍（'dawn'｜'warlord'｜null）；在役＝正式身分槽是這支軍、階 ≥ 1
 *   since      入伍日（當值日＝since + 3k）；termStart 本期起日；terms 已服滿的期數；due 本期服滿、等退伍或續役
 *   done       { 日: true } 當天點過卯；missed 連續沒當值次數；awol 擅離起算日（null＝沒擅離）
 *   payNext    下次發餉日；fine 罰餉旬數；leave { used, to }；conscript 充軍 { until 不准請假到哪天 }；noLeave 第一期不准請假（戴罪立功）
 *   tax        本期稅卡收的稅銀；skims、lies 本期剋扣、謊報次數（期滿對帳）；treason { day } 賣過防線情報
 *   line       守線 { town, start, state: 'call'|'on'|'done', waves, def }；post 調防 { at, why, until }
 *   patrol     { day, edges } 今天巡過的官道段；hist { 軍: { rank, terms } }；ban { 軍: true } 逃兵；deserter 最後一次當逃兵的軍
 *   shift      查貨中的一班；frontAsk 押前線活下來、破曉的入口可以直接入伍
 */
'use strict';

(function () {
  const RT = window.SHL_ROUTE, G = window.SHL, K = G._k, D = window.SHL_DATA, TM = window.SHL_TIME;
  if (!RT || !D.MIL) return;
  const M = D.MIL, STR = D.MIL_STR, E = STR.ev;
  const LAW = () => window.SHL_LAW;
  const tx = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v && v[k] !== undefined ? v[k] : m));
  const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const day = () => K.dayOf(K.S.t);
  const ARMIES = ['dawn', 'warlord'];
  const nodeName = (id) => D.NODES[id].name;
  const enemyNames = (ids) => ids.map((e) => D.ENEMIES[e].name).join('、');

  // ================= 存檔欄位 =================
  const BLANK = { f: null, hist: {}, ban: {}, done: {}, missed: 0, awol: null, leave: { used: 0, to: 0 }, fine: 0, tax: 0, skims: 0, lies: 0 };
  const freeze = (o) => { Object.values(o).forEach((v) => v && typeof v === 'object' && freeze(v)); return Object.freeze(o); };
  const FROZEN = freeze(JSON.parse(JSON.stringify(BLANK))); // 讀的預設值不能被寫到（寫要走 X(true)）
  function X(write) {
    const s = K.S; const id = s && s.ident;
    if (!write) return (id && id.x && id.x.mil) || FROZEN;
    RT.ensure(); if (!s.ident.x.mil) s.ident.x.mil = JSON.parse(JSON.stringify(BLANK));
    return s.ident.x.mil;
  }
  const fOf = () => X().f;
  function inService(f) { const x = X(), m = RT.I().main; return !!(x.f && (!f || x.f === f) && m && m.f === x.f && m.rank >= 1); }
  const rank = () => (inService() ? RT.rankOf(X().f) : -1);
  const onLeave = (d) => { const x = X(); return inService() && x.leave.to >= (d === undefined ? day() : d) && x.leave.from <= (d === undefined ? day() : d); };
  const centurion = () => !!(window.SHL_NPCB3 && window.SHL_NPCB3.holds('seat_dy_recruit')); // DEV-NPC-B3：當上百夫長不再每 3 日當值，改每 10 日點兵（SPEC-NPC-B 7.5）
  function isDutyDay(d) { const x = X(); return inService() && !x.due && d > x.since && (d - x.since) % M.DUTY_EVERY === 0 && !onLeave(d) && !centurion(); }
  function nextDuty() { const x = X(); let d = day(); for (let i = 0; i < 40; i++, d++) if (isDutyDay(d)) return d; return null; }
  function campHere(f) { const s = K.S; return s.scene === 'town' && M.CAMP[f].includes(s.loc); }
  const fname = (f) => RT.fname(f);

  // ================= 制式裝備 =================
  function boundGear(f) {
    const s = K.S, out = [];
    Object.keys(s.equip).forEach((k) => { const eq = s.equip[k]; if (eq && eq.bound === f) out.push({ where: 'slot', key: k, eq }); });
    s.pack.forEach((it, i) => { if (it && it.k === 'eq' && it.eq.bound === f) out.push({ where: 'pack', key: i, eq: it.eq }); });
    return out;
  }
  function issue(f, bases) {
    bases.forEach((b) => { const eq = K.newEq(b).eq; eq.bound = f; eq.name = eq.name + '（制式）'; K.addItem({ k: 'eq', eq }); });
    return bases.map((b) => D.BASES[b].name).join('、');
  }
  function gearFor(rk) { let a = []; for (let i = 1; i <= rk; i++) a = a.concat(M.GEAR[i] || []); return a; }
  const freeSlots = () => K.S.pack.filter((x) => !x).length;

  // ================= 入伍（框架升「兵」那一刻，或直接：抓丁、戴罪立功） =================
  function enlist(f, how) {
    const x = X(true), d = day(), h = x.hist[f];
    Object.assign(x, { f, since: d, termStart: d, terms: 0, due: false, done: {}, missed: 0, awol: null, payNext: d + M.PAY_EVERY, fine: 0, leave: { used: 0, from: 0, to: 0 }, tax: 0, skims: 0, lies: 0, line: null, post: null, conscript: how === 'conscript' ? { until: d + M.CONSCRIPT_NOLEAVE } : null, noLeave: how === 'front' });
    const m = RT.I().main;
    if (h && h.rank > 1 && how !== 'conscript') { m.rank = h.rank; K.log(tx(STR.log.restore, { name: fname(f), rank: RT.rankName(f, h.rank) }), 'good'); }
    if (!how && f === 'dawn' && m.rank < 2 && window.SHL_FEST && window.SHL_FEST.champ()) { m.rank = 2; K.log(D.FEST.STR.wuzhang, 'good'); } // DEV-FEST（SPEC-EVT 5.3.5）：比武魁首 30 日內入伍直接伍長
    const gear = issue(f, gearFor(m.rank));
    K.log(how === 'conscript' ? STR.log.conscript : how === 'front' ? STR.log.front : tx(STR.log.enlist, { name: fname(f), n: M.TERM, rank: RT.rankName(f, m.rank), gear }), how ? 'bad' : 'good');
    if (how) K.log(tx(STR.log.enlist, { name: fname(f), n: M.TERM, rank: RT.rankName(f, m.rank), gear }));
  }
  // 直接佔正式身分槽（不經框架的升階條件）
  function seat(f) {
    const id = RT.ensure().ident;
    const o = id.outer[f]; delete id.outer[f];
    const h = id.hist[f];
    id.main = Object.assign({ f, since: day(), feats: (o && o.feats) || (h && h.feats ? h.feats.slice() : []) }, { rank: 1 });
    RT.feat(f, 'mil_order'); // 當過兵：之後再入伍不用重做軍令
  }
  TM.on('route.rank', (e) => {
    if (!D.ROUTES[e.f] || !D.ROUTES[e.f].mil) return;
    if (e.rank === 1) enlist(e.f);
    else if (e.rank === 3 && inService(e.f)) { issue(e.f, M.GEAR[3]); K.log(STR.log.helm, 'good'); }
  });

  // ================= 入口條件（掛到框架的 gate.check） =================
  function banWhy(f) {
    const x = X();
    if (x.ban[f]) return tx(STR.why.ban, { name: fname(f) });
    if (f === 'warlord' && x.ban.dawn) return STR.why.banDawn;
    if (f === 'dawn' && x.ban.warlord && !['good', 'yi'].includes(RT.karmaTier())) return STR.why.banWarlord;
    return null;
  }
  function termsHave(f) { const x = X(); return (x.hist[f] ? x.hist[f].terms || 0 : 0) + (x.f === f ? x.terms : 0); }
  ARMIES.forEach((f) => {
    const g = D.ROUTES[f].gates;
    g[0].check = () => banWhy(f);
    g[1].check = () => {
      const b = banWhy(f); if (b) return b;
      if (f === 'warlord') { const w = K.S.wanted && K.S.wanted.wang; if (w && w.tier >= 2) return STR.why.wanted; }
      const need = gearFor(Math.max(1, (X().hist[f] || {}).rank || 1)).length;
      if (freeSlots() < need) return tx(STR.why.room, { n: need });
      return null;
    };
    [2, 3].forEach((n) => {
      const need = n - 1;
      g[n].check = () => (!inService(f) || X().awol ? STR.why.service : termsHave(f) < need ? tx(STR.why.terms, { n: need, have: termsHave(f) }) : null);
      g[n].checkLabel = () => tx(STR.why.termsLabel, { n: need, have: termsHave(f) });
    });
    D.ROUTES[f].leave.check = () => (RT.rankOf(f) >= 1 && !allowLeave ? STR.why.inService : null);
    D.ROUTES[f].info = infoHtml;
  });
  let allowLeave = false;
  // 再入伍不用重考（3.1 期滿）：當過這支軍的兵，入伍不看聲望門檻（軍令功績也保留在框架的 hist 裡）
  TM.mod('route.repGate', (c) => (c.rank === 1 && D.ROUTES[c.f] && D.ROUTES[c.f].mil && X().hist[c.f] ? 0 : 1));

  // ================= 當值、軍餉、期滿、擅離（每日 00:00） =================
  function dutyDone(src) {
    if (!inService()) return;
    const x = X(true), d = day();
    if (x.post && src === 'order') return; // 調防期間當值改到調防地點點卯
    if (!x.done[d]) { x.done[d] = true; if (isDutyDay(d)) K.log(tx(STR.log.dutyDone, { name: fname(x.f) }), 'good'); }
    if (isDutyDay(d)) x.missed = 0;
  }
  function missDuty() {
    const x = X(true); x.missed++;
    K.log(tx(STR.log.missed, { n: x.missed }), 'bad');
    if (x.missed >= M.DUTY_MISS && x.awol === null) { x.awol = day(); K.log(tx(STR.log.awol, { n: x.missed, name: fname(x.f), d: M.AWOL_DAYS }), 'bad'); }
  }
  function newDay(d) {
    const s = K.S; if (!s || !s.ident || !s.ident.x || !s.ident.x.mil) return;
    const x = s.ident.x.mil;
    lineNewDay(d);
    if (!inService()) return;
    const f = x.f;
    // 昨天是當值日：點過卯歸零，沒點就記一次
    if (isDutyDay(d - 1)) { if (x.done[d - 1]) x.missed = 0; else missDuty(); }
    Object.keys(x.done).forEach((k) => { if (+k < d - 3) delete x.done[k]; });
    if (x.awol !== null && d - x.awol >= M.AWOL_DAYS) return desert(f);
    // 軍餉
    if (d >= x.payNext) {
      x.payNext += M.PAY_EVERY;
      if (x.due) { /* 期滿還沒辦退伍或續役：不發餉（免得掛著不續、白領） */ }
      else if (x.awol !== null) K.log(STR.log.payAwol, 'bad');
      else if (x.fine > 0) { x.fine--; K.log(STR.log.payFined, 'bad'); }
      else { const n = payOf(); s.silver += n; s.stats.maxSilver = Math.max(s.stats.maxSilver, s.silver); K.log(tx(STR.log.pay, { name: fname(f), n }), 'good'); }
    }
    // 期滿
    if (!x.due && d - x.termStart >= M.TERM) {
      x.due = true; x.terms++;
      K.log(tx(STR.log.termDone, { name: fname(f), k: x.terms }), 'good');
      if (x.conscript) { x.conscript = null; K.log(STR.log.conscriptDone, 'good'); }
      if (f === 'warlord' && x.tax >= M.CHECK.seasonTax) RT.tally('mil:season:warlord');
      audit();
      x.tax = 0; x.noLeave = false;
    }
    if (x.post && d > x.post.until) x.post = null;
    postCheck(d);
    if (isDutyDay(d)) K.log(tx(STR.log.dutyDay, { name: fname(f) }), 'bad');
  }
  TM.on('time.newDay', (e) => newDay(e.day));
  function payOf() { const x = X(); const n = centurion() ? D.LEAD.PAY.seat_dy_recruit : M.PAY[rank()] || 0; return Math.round(n * (x.conscript ? M.CONSCRIPT_PAY : 1)); } // DEV-NPC-B3：百夫長的俸取代什長軍餉

  // 軍糧：在營每日 2 餐
  TM.on('time.hour', (e) => {
    const s = K.S; if (!s || s.dead || !inService() || !M.MEAL.hours.includes(e.hour)) return;
    const x = X(); if (x.awol !== null || onLeave() || !campHere(x.f)) return;
    const n = M.MEAL.food + (rank() >= 3 ? M.MEAL.meat : 0);
    s.food = Math.min(100, s.food + n); K.log(tx(STR.log.meal, { n }));
  });

  // 期滿對帳：剋扣、謊報
  function audit() {
    const x = X(true), A = M.AUDIT, f = x.f;
    const hits = [];
    if (x.skims && K.rnd() < Math.min(A.max, A.skim * x.skims)) hits.push('skim');
    if (x.lies && K.rnd() < Math.min(A.max, A.lie * x.lies)) hits.push('lie');
    if (hits.length) {
      const m = RT.I().main; m.rank = Math.max(1, m.rank - 1); x.fine++;
      K.log(tx(STR.log.audit, { what: hits.map((h) => (h === 'skim' ? STR.log.auditSkim : STR.log.auditLie)).join('與'), rank: RT.rankName(f, m.rank) }), 'bad');
      if (hits.includes('skim') && x.skimmed) { const n = Math.min(K.S.silver, x.skimmed * 2); K.S.silver -= n; K.log(tx(STR.log.repay, { n }), 'bad'); }
    }
    x.skims = 0; x.lies = 0; x.skimmed = 0;
  }

  // ================= 逃兵 =================
  function desert(f) {
    const s = K.S, x = X(true), L = LAW();
    const id = RT.ensure().ident, m = id.main;
    RT.dropJobs(f);
    id.hist[f] = { feats: (m && m.feats ? m.feats : []).slice(), left: day() };
    x.hist[f] = { rank: m ? m.rank : 1, terms: x.terms };
    id.main = null; id.mainLeft = { f, day: day() };
    boundGear(f).forEach((g) => { g.eq.bound = null; g.eq.mark = { o: f === 'warlord' ? 'guan' : 'jun', day: TM.wdayOf(s.t), c: 'desert' }; }); // 制式裝備變成贓物（SPEC-DARK B-2：白虎＝官物、破曉＝軍物）
    x.ban[f] = true; x.deserter = f;
    const jur = M.JUR[f], conW = x.conscriptW || 0;
    clearService(x);
    if (L) {
      L.addW(jur, 'mil_desert', { dw: M.DESERT_W + conW });
      const w = s.wanted[jur]; if (w && w.tier < 2) { const from = w.tier; w.tier = 2; w.tierT = s.t; TM.emit('law.tier', { jur, from, to: 2 }); }
    }
    K.log(tx(STR.log.desert, { name: fname(f), jur: D.LAW_STR.jur[jur] }), 'bad');
  }
  function clearService(x) { Object.assign(x, { f: null, due: false, awol: null, missed: 0, line: null, post: null, conscript: null, conscriptW: 0, shift: null, noLeave: false }); }
  // 逃兵：身分欄與墓誌銘記「逃兵」（沒有正式身分時才顯示）
  RT.labelHook(() => (X().deserter ? fname(X().deserter) + STR.deserter : null));

  // ================= 退伍、續役、請假、回營、換兵器、營房、買替（入口動作） =================
  function discharge(f, buyout) {
    const s = K.S, x = X(true), m = RT.I().main, rk = m.rank;
    const pay = buyout ? 0 : (M.DISCHARGE[rk] || 0) * x.terms;
    const gear = boundGear(f), want = gearFor(rk).length;
    gear.forEach((g) => { if (g.where === 'slot') s.equip[g.key] = null; else s.pack[g.key] = null; });
    const lost = Math.max(0, want - gear.length);
    if (lost) { const p = lost * 20; s.silver = Math.max(0, s.silver - p); K.log(tx(STR.log.lost, { n: lost, pay: p }), 'bad'); } // 取值：遺失一件賠 20 兩
    s.hp = Math.min(s.hp, K.maxHp());
    s.silver += pay; s.stats.maxSilver = Math.max(s.stats.maxSilver, s.silver);
    x.hist[f] = { rank: rk, terms: (x.hist[f] ? x.hist[f].terms : 0) + x.terms };
    clearService(x);
    allowLeave = true; try { RT.leave(f); } finally { allowLeave = false; }
    K.log(buyout ? tx(STR.log.buyout, { n: M.CONSCRIPT.buyout }) : tx(STR.log.discharge, { pay }), 'good');
  }
  function sleepBunk() {
    const s = K.S, mins = ((M.BUNK.wake * 60 - (s.t % 1440)) + 1440) % 1440 || 1440, h = mins / 60;
    K.passTime(h, { exposure: 'indoor', food: 1.25 * h, fat: -(50 / 8) * h });
    if (s.dead) return;
    s.fat = 0; s.cold = 0; s.hp = Math.min(K.maxHp(), s.hp + M.BUNK.hp);
    K.log(tx(STR.log.bunk, { n: M.BUNK.hp }), 'good');
  }
  function brig() {
    const s = K.S; let left = M.BRIG_H;
    while (left > 0 && !s.dead) { const h = Math.min(6, left); K.passTime(h, { exposure: 'indoor', hpFloor: 1 }); left -= h; }
    K.log(STR.log.brig, 'bad');
  }
  function leaveMax() { return M.LEAVE.n[rank()] || 0; }
  function swapWeapon(f) {
    const g = boundGear(f).find((x) => M.SWAP.includes(x.eq.base)); if (!g) return null;
    const next = M.SWAP[(M.SWAP.indexOf(g.eq.base) + 1) % M.SWAP.length];
    const eq = K.newEq(next).eq; eq.bound = f; eq.name = eq.name + '（制式）';
    const from = g.eq.name;
    if (g.where === 'slot') K.S.equip[g.key] = eq; else K.S.pack[g.key] = { k: 'eq', eq };
    K.log(tx(STR.log.swap, { from, to: eq.name }));
    return eq;
  }
  const ok = { ok: true };
  const no = (why) => ({ ok: false, why });
  ARMIES.forEach((f) => {
    const mine = () => inService(f);
    RT.action(f + '_discharge', { f, where: 'entry', min: 1, show: () => mine() && X().due && !X().conscript, label: () => '退伍', note: () => '退伍銀 ' + (M.DISCHARGE[rank()] || 0) * X().terms + ' 兩・繳回制式裝備', check: () => ok, run: () => discharge(f) });
    RT.action(f + '_renew', { f, where: 'entry', min: 1, show: () => mine() && X().due, label: () => '續役', note: () => '再簽一期 ' + M.TERM + ' 日', check: () => ok, run: () => { const x = X(true); x.due = false; x.termStart = day(); x.leave.used = 0; K.log(tx(STR.log.renew, { k: x.terms + 1 }), 'good'); } });
    RT.action(f + '_return', { f, where: 'entry', min: 1, show: () => mine() && X().awol !== null, label: () => '回營', note: () => '罰餉一旬・禁閉 1 日', check: () => ok, run: () => { const x = X(true); x.awol = null; x.missed = 0; x.fine++; K.log(STR.log.back, 'bad'); brig(); x.done[day()] = true; } });
    RT.action(f + '_leave', {
      f, where: 'entry', min: 1, show: () => mine() && !onLeave() && !X().due, label: () => '請假', note: () => M.LEAVE.days + ' 日・' + X().leave.used + '/' + leaveMax(),
      check: () => { const x = X(); if (x.awol !== null) return no(STR.why.service); if (x.noLeave) return no(STR.why.leaveFront); if (x.conscript && day() < x.conscript.until) return no(STR.why.leaveFirst); if (x.leave.used >= leaveMax()) return no(STR.why.noLeave); return ok; },
      run: () => { const x = X(true); x.leave = { used: x.leave.used + 1, from: day(), to: day() + M.LEAVE.days - 1 }; K.log(tx(STR.log.leave, { d: x.leave.to })); },
    });
    RT.action(f + '_unleave', { f, where: 'entry', min: 1, show: () => mine() && onLeave(), label: () => '銷假', note: () => '', check: () => ok, run: () => { const x = X(true); x.leave.to = day() - 1; K.log(STR.log.unleave); } });
    RT.action(f + '_swap', { f, where: 'entry', min: 2, show: () => mine() && rank() >= 2 && boundGear(f).some((g) => M.SWAP.includes(g.eq.base)), label: () => '換兵器', note: () => '短刃／長刀／長槍輪換', check: () => ok, run: () => swapWeapon(f) });
    RT.action(f + '_bunk', { f, where: 'entry', min: 1, show: () => mine(), label: () => '營房歇宿', note: () => '免費・睡到清晨', check: () => (X().awol !== null ? no(STR.why.service) : ok), run: sleepBunk });
  });
  RT.action('warlord_buyout', { f: 'warlord', where: 'entry', min: 1, show: () => inService('warlord') && !!X().conscript, label: () => '花錢買替', note: () => M.CONSCRIPT.buyout + ' 兩・案子銷掉', check: () => (K.S.silver >= M.CONSCRIPT.buyout ? ok : no('銀兩不足。')), run: () => { K.S.silver -= M.CONSCRIPT.buyout; discharge('warlord', true); } });

  // ================= 軍令（差事種類 'mil'） =================
  const OPN = STR.op;
  function roadsFrom(place) { return (D.LAW.JUR_ROAD || []).filter((r) => r.includes(place)).map((r) => (r[0] === place ? r[1] : r[0])); }
  function opNote(j) { return tx(OPN[j.op].note, { to: j.to ? (D.NODES[j.to] ? nodeName(j.to) : RT.entryName(j.to)) : '' }); }
  RT.jobKind('mil', {
    make: (tpl, f, e, d, u) => {
      const op = tpl.op, place = RT.placeOf(e);
      if (op === 'patrol') { const to = roadsFrom(place); return to.length ? { op, to: to[Math.floor(u * to.length)], hours: 0, worked: 0 } : null; }
      if (op === 'convoy') { const o = D.ROUTES[f].entries.filter((x) => x !== e); return o.length ? { op, to: o[Math.floor(u * o.length)], hours: 0, worked: 0 } : null; }
      if (M.TARGETS[op]) { const t = M.TARGETS[op]; return { op, to: t[Math.floor(u * t.length)], hours: 0, worked: 0 }; }
      return { op, hours: 1, worked: 0 }; // night、tax：在入口執行
    },
    title: (j) => tx(OPN[j.op].title, { to: j.to ? (D.NODES[j.to] ? nodeName(j.to) : RT.entryName(j.to)) : '' }),
    pay: (j) => ({ silver: 0, rep: j.rep !== undefined ? j.rep : M.OP_REP[j.op] }),
    onTake: (j) => { if (j.op !== 'convoy') return null; const it = { k: 'mil_crate', n: 1 }; if (!K.canAdd(it)) return '行囊沒有空格放軍需箱。'; K.addItem(it); return null; },
    ready: (j) => {
      if (j.op === 'convoy') return j.opened ? no(STR.why.opened) : !RT.atEntry(j.to) ? no(tx(STR.why.toEntry, { to: RT.entryName(j.to) })) : K.countItem('mil_crate') > 0 ? ok : no('軍需箱不見了。');
      if (!RT.hereEntry(j.f)) return no(tx(D.ROUTE_STR.why.notHere, { name: fname(j.f) }));
      if (j.op === 'tag' && !K.countItem('mil_tag')) return no(tx(STR.why.notWorked, { note: j.title }));
      return j.worked ? ok : no(tx(STR.why.notWorked, { note: opNote(j) || j.title }));
    },
    consume: (j) => { if (j.op === 'convoy') K.removeItem('mil_crate', 1); if (j.op === 'tag') { K.removeItem('mil_tag', 1); const L = LAW(); if (L) L.act('return_dogtag', { seen: true }); } },
    onDone: (j) => { RT.tally('mil:order:' + j.f); if (inService(j.f)) dutyDone('order'); },
    onDrop: (j) => { if (j.op === 'convoy' && j.opened) embAudit(j, M.EMB.audit); else if (j.op === 'convoy' && K.countItem('mil_crate') > 0) K.removeItem('mil_crate', 1); if (j.op === 'tag' && K.countItem('mil_tag') > 0) K.removeItem('mil_tag', 1); },
    act: (j) => {
      if (!RT.atEntry(j.entry)) return false;
      if (j.op === 'night') return nightWatch(j);
      if (j.op === 'tax') return startShift(j);
      return false;
    },
    actLabel: STR.act.run,
  });
  const myMil = () => RT.myJobs().filter((j) => j.kind === 'mil');

  // 守夜：黑夜守 4 小時；有機率遇襲
  function nightWatch(j) {
    if (TM.phaseOf(K.S.t) !== 'night') { RT.say(STR.why.night, 'bad'); return true; }
    K.passTime(M.NIGHT.hours, { exposure: 'outdoor' }); if (K.S.dead) return true;
    j.worked = 1;
    if (K.rnd() < M.NIGHT.p) { closeOverlay(); K.log(E.nightText, 'bad'); K.startCombat(M.NIGHT.foe, { type: 'event', ext: 'mil', kind: 'night', node: K.S.loc, back: j.entry }); }
    return true;
  }
  function closeOverlay() { K.S.overlay = null; }

  // 外勤（野外的專屬動作）：收屍還牌、緝私、抓逃兵
  function fieldJob() { const s = K.S; return myMil().find((j) => !j.worked && ['tag', 'smuggle', 'catch'].includes(j.op) && j.to === s.loc && s.scene === 'wild') || null; }
  ARMIES.forEach((f) => RT.action(f + '_field', {
    f, where: 'wild', min: 0, show: () => { const j = fieldJob(); return !!j && j.f === f; },
    label: () => STR.act.field[fieldJob().op], note: () => fieldJob().title, tip: () => '', check: () => ok,
    run: () => {
      const j = fieldJob(), s = K.S;
      if (j.op === 'tag') { K.passTime(M.TAG.hours, { exposure: 'outdoor' }); if (s.dead) return; if (!K.canAdd({ k: 'mil_tag', n: 1 })) { K.log('行囊放不下軍牌。', 'bad'); return; } K.addItem({ k: 'mil_tag', n: 1 }); j.worked = 1; K.log(tx(STR.log.tagFound, { to: nodeName(j.to) }), 'good'); return; }
      const bribe = K.ri(M.SMUGGLE.bribe[0], M.SMUGGLE.bribe[1]);
      if (j.op === 'smuggle') return openEv('smuggle', s.loc, tx(E.smTitle, { at: nodeName(s.loc) }), E.smText, [opt('sm_fight', E.smFight, E.smFightNote), opt('sm_bribe', E.smBribe, tx(E.smBribeNote, { n: bribe }))], { jid: j.id, bribe });
      if (j.op === 'catch') return openEv('catch', s.loc, tx(E.caTitle, { at: nodeName(s.loc) }), E.caText, [opt('ca_fight', E.caFight, E.caFightNote)], { jid: j.id });
    },
  }));
  // 通敵（破曉的暗路）：在野外把防線情報賣給斷路幫或拜裂教的人
  RT.action('dawn_treason', {
    f: 'dawn', where: 'wild', min: 1, show: () => inService('dawn') && !X().treason,
    label: () => STR.act.treason, note: () => tx(STR.act.treasonNote, { n: M.TREASON.silver }), tip: () => '', check: () => ok,
    run: () => { const x = X(true), W = K.S.world; x.treason = { day: day(), tide: W.tide ? W.tide.end : null }; K.S.silver += M.TREASON.silver; K.log(tx(STR.log.treason, { n: M.TREASON.silver }), 'bad'); const L = LAW(); if (L) L.act('mil_treason', { seen: false }); },
  });

  // ================= 倒賣軍需、官單（SPEC-DARK 4.5、4.2 末列；DEV-DARK-e） =================
  // 拆箱：野外（含後巷）半個時辰；箱子換成箱裡的貨，每件帶記號（破曉 jun、白虎 guan，c: 'embezzle'）。拆了就交不了差
  // 賣：鬼市照記號物收（black.js 原有渠道）；黑攤的斷路幫只收軍糧與兵器 ×0.70（買主在 mil_data.js 的 buyers）
  // 被發現：① 軍令到期（或被丟掉）時查帳 0.6，先回營「報遭劫」降到 0.35 但算一次謊報；② 記號物在稅卡、軍需帳、募兵處、軍械坊被認出（王法盤查，罪 stolen 追溯原罪 embezzle）
  // 被抓到：該軍管轄通緝 +50（embezzle）、中惡、降一階
  const EB = M.EMB, DK = () => window.SHL_DARK;
  const crateJob = (f) => (K.S.scene === 'wild' && K.countItem('mil_crate') > 0 ? myMil().find((j) => j.f === f && j.op === 'convoy' && !j.opened) || null : null);
  function unpack(j) {
    const s = K.S;
    K.passTime(EB.hours, { exposure: 'outdoor', fat: 1 }); if (s.dead) return;
    K.removeItem('mil_crate', 1); j.opened = true; // 箱子都一樣（疊不起來、不記軍令），拆哪一個都一樣
    const mark = () => ({ o: EB.mark[j.f], day: TM.wdayOf(s.t), c: 'embezzle' });
    EB.crate[j.f].forEach(([k, n]) => {
      if (D.BASES[k]) for (let q = 0; q < n; q++) { const it = K.newEq(k); it.eq.mark = mark(); K.addItem(it); }
      else K.addItem({ k, n, mark: mark() });
    });
    K.log(tx(STR.log.unpack, { what: EB.crate[j.f].map(([k, n]) => (D.BASES[k] || D.ITEMS[k]).name + ' ×' + n).join('、') }), 'bad');
    // 對世界（7.2 流向 jun）：破曉記帳（獸潮守方，dark.js 在獸潮結束時歸 0）；白虎直接挪掉渡陰關的援助金
    if (j.f === 'dawn') { if (DK()) { DK().add('jun', 1); DK().first('jun', STR.log.junFlow); } }
    else { const t = K.townOf('duyin'); if (t) { const n = Math.min(t.F, EB.F); t.F -= n; K.log(tx(STR.log.fFlow, { n }), 'bad'); } }
  }
  function embCaught(f, mark) {
    const L = LAW(), jur = M.JUR[f]; let rk = '';
    if (L) { L.act('embezzle', { seen: true }); if (!mark) L.addW(jur, 'embezzle', {}); } // 被認出時的通緝由盤查的罪（stolen 追溯 embezzle）加
    if (inService(f)) { const m = RT.I().main; if (m.rank > 1) { m.rank--; rk = tx(STR.log.embRank, { rank: RT.rankName(f, m.rank) }); } }
    K.log(tx(STR.log.embCaught, { name: fname(f), jur: D.LAW_STR.jur[jur], rank: rk }), 'bad');
  }
  function embAudit(j, p) {
    if (K.wrnd('mil-emb-audit:' + j.id, day(), 0) < p) embCaught(j.f); else K.log(STR.log.auditPass);
  }
  // 記號物被認出（王法盤查的罪裡有追溯 embezzle）：中惡、降一階（通緝由盤查自己加）
  function embSeen() {
    const ev = K.S.event; if (!ev || ev.law !== 'check' || ev.milEmb || !(ev.charges || []).some((c) => c.ctx && c.ctx.orig === 'embezzle')) return;
    ev.milEmb = true;
    const mk = (ev.charges.find((c) => c.ctx && c.ctx.mark) || {}).ctx, o = mk && mk.mark;
    embCaught(o === 'guan' ? 'warlord' : o === 'jun' ? 'dawn' : X().f || 'dawn', true);
  }
  ARMIES.forEach((f) => {
    RT.action(f + '_unpack', { f, where: 'wild', min: 0, show: () => !!crateJob(f), label: () => STR.act.unpack, note: () => STR.act.unpackNote, tip: () => STR.act.unpackTip, check: () => ok, run: () => unpack(crateJob(f)) });
    RT.action(f + '_lost', {
      f, where: 'entry', min: 0, show: () => myMil().some((j) => j.f === f && j.op === 'convoy' && j.opened), label: () => STR.act.lost, note: () => tx(STR.act.lostNote, { p: Math.round(EB.lost * 100) }), check: () => ok,
      run: () => {
        const j = myMil().find((x) => x.f === f && x.op === 'convoy' && x.opened);
        K.S.jobs = K.S.jobs.filter((x) => x !== j); X(true).lies++;
        K.log(STR.log.lost, 'bad'); embAudit(j, EB.lost);
      },
    });
  });
  // 流向 jun：破曉的獸潮守方 −0.1／箱，上限 −0.2（D-5）
  TM.mod('tide.def', () => (K.S && K.S.dark && DK() ? Math.max(EB.jun.cap, EB.jun.per * DK().n('jun')) : 0));
  // 官單（灰）：白虎軍聲望 +1／3 件、渡陰關援助金 +4／件、治安脈衝 +0.1／3 件
  D.ROUTES.warlord.buyers.zhishi[0].onSold = (it, n) => {
    const G0 = M.GUAN, t = K.townOf('duyin'), DY = window.SHL_DYN;
    RT.gainRep('warlord', Math.round(G0.rep * n * 100) / 100);
    if (t) t.F = Math.min(D.WORLD.F_CAP, t.F + G0.F * n);
    if (DY && DY.addPulse) DY.addPulse('duyin', { O: Math.round(G0.O * n * 1000) / 1000 });
    K.log(STR.log.guandan, 'good');
  };

  // ================= 事件（走 game.js 的 ext 掛點；畫面用現成的事件面板） =================
  function opt(k, label, note, off) { return { k, label, note: note || '', off: !!off }; }
  function openEv(kind, dest, title, text, opts, extra) {
    const s = K.S; closeOverlay();
    s.event = Object.assign({ id: 'mil', ext: 'mil', mil: kind, dest, result: null, dyn: { title, text, opts } }, extra || {});
    s.scene = 'event'; s.townTab = null; s.say = null; s.street = null; s.trade = null;
    return s.event;
  }
  function result(ev, text, cls, after) { ev.result = text; ev.after = after || null; ev.dyn.opts = []; K.log(text, cls); }
  const jobById = (id) => RT.myJobs().find((j) => j.id === id);
  function choose(k, ev) {
    const s = K.S, L = LAW();
    if (!ev.mil && !k.startsWith('mil_')) { if (ev.law && L) L.choose(k); return; } // 盤查、城門原本的選項照王法辦
    // ---- 抓丁（掛在王法的盤查、城門上） ----
    if (k === 'mil_draft') { draft(ev); return; }
    if (k === 'mil_fine2') {
      const n = ev.milFine2; if (s.silver < n) { result(ev, '銀兩不足。', 'bad', 'map'); return; }
      s.silver -= n; const t = K.townOf(ev.dest); if (t) { t.T += n; t.acc.fines += n; }
      if (L) L.clearW('wang', 0);
      result(ev, tx(STR.log.fine2, { name: fname(RT.I().main.f), n }), '', 'enter'); return;
    }
    const j = ev.jid ? jobById(ev.jid) : null;
    switch (k) {
      // ---- 守線 ----
      case 'l_go': s.event = null; return wave(0);
      case 'l_skip': X(true).line.state = 'done'; result(ev, STR.log.lineAbsent, 'bad', 'town'); return missDuty();
      case 'l_next': s.event = null; return wave(X().line.waves);
      case 'l_out': return lineEnd(ev, X().line.waves, true);
      case 'l_report': return lineReward(ev, false);
      case 'l_lie': return lineReward(ev, true);
      // ---- 查貨 ----
      case 'c_pass': case 'c_tax': case 'c_search': case 'c_bribe': case 'c_extort': return dispose(ev, k.slice(2));
      case 'st_report': case 'st_skim': case 'st_lie': return settle(ev, k.slice(3));
      // ---- 緝私、抓逃兵 ----
      case 'sm_fight': s.event = null; K.startCombat(M.SMUGGLE.foes, { type: 'event', ext: 'mil', kind: 'smuggle', node: s.loc, jid: ev.jid }); return;
      case 'sm_bribe': {
        if (!j) return result(ev, '這張軍令已經不在了。', 'bad');
        s.silver += ev.bribe; j.worked = 1; j.rep = 0; j.pay = { silver: 0, rep: 0 };
        if (L) L.act('mil_bribe', { seen: false });
        if (window.SHL_BLACK) window.SHL_BLACK.addRep(1); // SPEC-DARK B-1：黑水聲望記在 S.black.rep
        result(ev, tx(E.smTook, { n: ev.bribe }), 'bad', 'wild'); return reportRoll();
      }
      case 'ca_fight': s.event = null; K.startCombat(M.CATCH.foe, { type: 'event', ext: 'mil', kind: 'catch', node: s.loc, jid: ev.jid }); return;
      case 'ca_bring': if (j) j.worked = 1; return result(ev, E.caBrought, 'good', 'wild');
      case 'ca_free': if (j) { j.worked = 1; j.rep = 0; j.pay = { silver: 0, rep: 0 }; } if (L) L.act('mil_free', { seen: true }); return result(ev, E.caFreed, '', 'wild');
      // ---- 戴罪立功 ----
    }
  }
  function done(ev) {
    const s = K.S;
    if (ev.law && LAW()) return LAW().eventDone(ev); // 盤查、城門：照王法原本的去處
    if (ev.mil === 'check') return nextTraveller(ev);
    if (ev.mil === 'settle') { X(true).shift = null; K.enterNode('duyin'); s.townTab = 'dy_tower'; if (X().brigPending) { X(true).brigPending = false; brig(); } return; }
    K.enterNode(ev.dest || s.loc);
  }
  function combatEnd(ctx, how) {
    const s = K.S;
    if (ctx.kind === 'line') {
      if (how !== 'win' || s.dead) { K.enterNode(ctx.node); return; }
      const ln = X(true).line; ln.waves = ctx.idx + 1;
      if (ln.waves >= M.LINE.waves.length) return lineEnd(null, ln.waves, false);
      const foes = enemyNames(M.LINE.waves[ln.waves]);
      openEv('line', ctx.node, tx(E.midTitle, { n: ln.waves }), tx(E.midText, { foes }), [opt('l_next', E.midGo, tx(E.midGoNote, { n: ln.waves + 1 })), opt('l_out', E.midOut, tx(E.midOutNote, { grade: STR.grade[Math.max(0, ln.waves - 1)] }))]);
      return;
    }
    if (ctx.kind === 'smuggle' || ctx.kind === 'catch') {
      if (how !== 'win') { K.enterNode(ctx.node); return; }
      const j = jobById(ctx.jid);
      if (ctx.kind === 'smuggle') { if (j) j.worked = 1; const t = K.townOf('duyin'); if (t) { t.T += M.SMUGGLE.seize; t.acc.tax += M.SMUGGLE.seize; } K.log(E.smWon, 'good'); K.enterNode(ctx.node); return; }
      openEv('catch', ctx.node, E.caAfterTitle, E.caAfterText, [opt('ca_bring', E.caBring, E.caBringNote), opt('ca_free', E.caFree, E.caFreeNote)], { jid: ctx.jid });
      return;
    }
    if (ctx.kind === 'night') { K.enterNode(ctx.node); if (!s.dead) s.townTab = ctx.back; return; }
    K.enterNode(ctx.node);
  }

  // ================= 守線（4.1） =================
  function lineNewDay(d) {
    const s = K.S, x = X(), W = s.world;
    // 獸潮開始：在役的破曉兵收到召集（請假中不召）；從軍的人改走守線，委託板的「擊退獸潮」不領
    if (W.tide && W.tide.start === d && inService('dawn') && !onLeave(d)) {
      const xx = X(true);
      xx.line = { town: W.tide.town, start: d, end: W.tide.end, state: 'call', waves: 0, def: 0 };
      s.quests = s.quests.filter((q) => q.kind !== 'tide');
      K.log(tx(STR.log.lineCall, { town: nodeName(W.tide.town) }), 'bad'); K.log(STR.log.lineNoQuest);
    }
    // 獸潮結束：沒到的算缺勤
    if (x.line && d > x.line.end) {
      const xx = X(true);
      if (xx.line.state === 'call' && inService('dawn')) { K.log(STR.log.lineAbsent, 'bad'); missDuty(); }
      xx.line = null;
    }
    // 通敵：賣過情報之後的第一場獸潮守方判定下降；那場獸潮過後擲查出
    if (x.treason && !x.treason.tide && W.tide) X(true).treason.tide = W.tide.end;
    if (x.treason && x.treason.tide && d > x.treason.tide) treasonRoll();
  }
  function treasonRoll() {
    const x = X(true), L = LAW(); x.treason = null;
    if (K.rnd() >= M.TREASON.p || !L) return;
    L.addW('jun', 'mil_treason', { dw: M.TREASON_W });
    const w = K.S.wanted.jun; if (w && w.tier < 4) { const from = w.tier; w.tier = 4; w.tierT = K.S.t; TM.emit('law.tier', { jur: 'jun', from, to: 4 }); }
    K.log(STR.log.treasonCaught, 'bad');
  }
  // 參戰改變判定：守線的評等加成；賣過情報的獸潮守方判定下降
  TM.mod('tide.def', (c) => {
    const x = X(); let v = 0;
    if (x.line && x.line.town === c.town && c.tide && x.line.start === c.tide.start) v += x.line.def || 0;
    if (x.treason && c.tide && (x.treason.tide || c.tide.end) === c.tide.end) v += M.TREASON.def;
    return v;
  });
  function lineInvite() {
    const s = K.S, ln = X().line;
    if (!ln || ln.state !== 'call' || s.scene !== 'town' || s.loc !== ln.town || s.event || s.combat || !inService('dawn')) return;
    const town = nodeName(ln.town);
    openEv('line', ln.town, tx(E.lineTitle, { town }), tx(E.lineText, { town }), [opt('l_go', E.lineGo, tx(E.lineGoNote, { foes: enemyNames(M.LINE.waves[0]) })), opt('l_skip', E.lineSkip, E.lineSkipNote)]);
  }
  function wave(i) {
    const s = K.S, ln = X(true).line; ln.state = 'on';
    s.hp = K.maxHp();
    K.startCombat(M.LINE.waves[i], { type: 'event', ext: 'mil', kind: 'line', idx: i, node: ln.town, noRetreat: true });
  }
  function lineEnd(ev, waves, out) {
    const ln = X(true).line, g = Math.max(0, waves - (out ? 1 : 0)), R = M.LINE.reward[g];
    ln.state = 'done'; ln.grade = g; ln.def = R.def; ln.full = waves >= M.LINE.waves.length && !out;
    dutyDone('line');
    const top = M.LINE.reward[3], txt = tx(E.endText, { grade: STR.grade[g], rep: R.rep, silver: R.silver ? '、賞銀 ' + R.silver + ' 兩' : '' });
    const opts = [opt('l_report', E.report, STR.grade[g])];
    if (g < 3) opts.push(opt('l_lie', E.lie, tx(E.lieNote, { rep: top.rep })));
    if (ev) { ev.dyn = { title: tx(E.endTitle, { grade: STR.grade[g] }), text: txt, opts }; ev.mil = 'lineEnd'; return; }
    openEv('lineEnd', ln.town, tx(E.endTitle, { grade: STR.grade[g] }), txt, opts);
  }
  function lineReward(ev, lie) {
    const s = K.S, x = X(true), ln = x.line, R = M.LINE.reward[lie ? 3 : ln.grade];
    if (lie) x.lies++;
    if (R.rep) RT.gainRep('dawn', R.rep);
    if (R.silver && !lie) s.silver += R.silver;
    if (ln.grade === 3) RT.tally('mil:top:dawn');
    if (ln.full) RT.tally('mil:tide3:dawn');
    result(ev, tx(STR.log.lineGrade, { grade: STR.grade[lie ? 3 : ln.grade] + (lie ? '（謊報）' : ''), rep: R.rep, silver: R.silver && !lie ? '、賞銀 ' + R.silver + ' 兩' : '' }), lie ? 'bad' : 'good', 'town');
  }

  // ================= 查貨（4.2；渡陰關關樓） =================
  function rollTraveller() {
    const C = M.CHECK, ids = Object.keys(C.who), tot = ids.reduce((a, k) => a + C.who[k].w, 0);
    let u = K.rnd() * tot, id = ids[ids.length - 1];
    for (const k of ids) { u -= C.who[k].w; if (u < 0) { id = k; break; } }
    const W = C.who[id], val = K.ri(W.val[0], W.val[1]);
    const hide = W.pHide && K.rnd() < W.pHide ? K.ri(W.hide[0], W.hide[1]) : 0;
    const shuo = K.profLv('shuo'), jian = K.profLv('jian');
    const pTell = Math.min(C.tell.hi, C.tell.a + C.tell.k * shuo), err = Math.max(C.est.lo, C.est.a - C.est.k * jian);
    const nervous = (hide > 0 || W.fugitive) && K.rnd() < pTell;
    const mid = (val + hide) * (1 + (K.rnd() * 2 - 1) * err * 0.5);
    return { id, name: W.name, val, hide, fugitive: !!W.fugitive, salt: !!W.salt, weak: !!W.weak, nervous, est: [Math.max(0, Math.round(mid * (1 - err))), Math.round(mid * (1 + err))], bribe: K.ri(C.bribe[0], C.bribe[1]) + (W.salt ? 10 : 0) };
  }
  function startShift(j) {
    const C = M.CHECK, n = K.ri(C.n[0], C.n[1]), x = X(true);
    x.shift = { jid: j.id, list: Array.from({ length: n }, rollTraveller), i: 0, tax: 0, seen: [] };
    showTraveller();
    return true;
  }
  function showTraveller() {
    const x = X(), sh = x.shift, C = M.CHECK, p = sh.list[sh.i];
    const taxN = Math.round(p.val * C.rate), ext = Math.round(p.val * C.extort);
    openEv('check', 'duyin', tx(E.chkTitle, { i: sh.i + 1, n: sh.list.length, who: p.name }),
      tx(E.chkText, { who: p.name, val: p.val, est: tx(E.est, { lo: p.est[0], hi: p.est[1] }), tell: p.nervous ? E.tellNervous : E.tellCalm, tax: sh.tax, quota: C.quota }),
      [opt('c_pass', E.pass, E.passNote), opt('c_tax', E.tax, tx(E.taxNote, { n: taxN })), opt('c_search', E.search, E.searchNote), opt('c_bribe', E.bribe, tx(E.bribeNote, { n: p.bribe })), opt('c_extort', E.extort, tx(E.extortNote, { n: ext, weak: p.weak ? E.extortWeak : '' }))]);
  }
  function dispose(ev, how) {
    const s = K.S, x = X(true), sh = x.shift, C = M.CHECK, p = sh.list[sh.i], L = LAW(), t = K.townOf('duyin');
    const h = C.hours / sh.list.length + (how === 'search' ? C.searchH : 0);
    K.passTime(h, { exposure: 'outdoor' });
    let n = 0, txt = '';
    switch (how) {
      case 'pass':
        if (p.salt) { if (window.SHL_BLACK) window.SHL_BLACK.addRep(1); txt = E.rPassSalt; }
        else if (p.weak) { if (L) L.act('mil_mercy', { seen: true }); txt = E.rMercy; }
        else txt = tx(E.rPass, { who: p.name });
        break;
      case 'tax': n = Math.round(p.val * C.rate); txt = tx(E.rTax, { n }); break;
      case 'search':
        if (p.fugitive) { if (t) t.O = Math.min(100, t.O + C.O); RT.gainRep('warlord', 1); n = Math.round(p.val * C.rate); txt = E.rSearchFug; }
        else if (p.hide) { n = Math.round((p.val + p.hide) * C.rate + p.hide * C.fine); txt = tx(E.rSearchHide, { v: p.hide, n }); }
        else { n = Math.round(p.val * C.rate); txt = tx(E.rSearchNone, { n }); }
        break;
      case 'bribe':
        s.silver += p.bribe; txt = tx(E.rBribe, { n: p.bribe });
        if (p.salt && window.SHL_BLACK) window.SHL_BLACK.addRep(1);
        if (L) L.act('mil_bribe', { seen: false });
        reportRoll();
        break;
      case 'extort':
        n = Math.round(p.val * C.extort); txt = tx(E.rExtort, { n });
        if (p.weak && L) L.act('mil_harass', { seen: true, victim: ['weak'] });
        if ((p.weak || p.id === 'merchant') && t) t.P = Math.max(0, t.P + C.P);
        break;
    }
    sh.tax += n; sh.seen.push(how);
    result(ev, txt, '', null);
  }
  function reportRoll() { if (K.rnd() < M.CHECK.pReport) { const x = X(true); x.fine++; x.brigPending = true; K.log(STR.log.report, 'bad'); } }
  function gradeOf(tax) { const C = M.CHECK; return tax >= C.quota ? 3 : tax >= C.quota * C.mid ? 2 : 1; }
  function nextTraveller(ev) {
    const sh = X(true).shift; sh.i++;
    if (sh.i < sh.list.length) return showTraveller();
    const g = gradeOf(sh.tax), top = 3, skimN = Math.round(sh.tax * M.CHECK.skim);
    const opts = [opt('st_report', E.setReport, tx(E.setReportNote, { grade: STR.grade[g], rep: g }))];
    if (skimN > 0) opts.push(opt('st_skim', E.setSkim, tx(E.setSkimNote, { n: skimN })));
    if (g < top) opts.push(opt('st_lie', E.setLie, tx(E.setLieNote, { rep: top })));
    openEv('settle', 'duyin', E.setTitle, tx(E.setText, { tax: sh.tax, quota: M.CHECK.quota, grade: STR.grade[g] }), opts);
  }
  function settle(ev, how) {
    const s = K.S, x = X(true), sh = x.shift, L = LAW(), j = jobById(sh.jid);
    let tax = sh.tax, g = gradeOf(tax);
    if (how === 'skim') { const n = Math.round(tax * M.CHECK.skim); tax -= n; s.silver += n; x.skims++; x.skimmed = (x.skimmed || 0) + n; if (L) L.act('mil_skim', { seen: false }); }
    if (how === 'lie') { x.lies++; g = 3; }
    else if (how === 'skim') g = gradeOf(tax);
    const t = K.townOf('duyin'); if (t) { t.T += tax; t.acc.tax += tax; }
    x.tax += tax;
    if (j) { j.worked = 1; j.rep = g; j.pay = { silver: 0, rep: g }; }
    if (g === 3 && how !== 'lie') RT.tally('mil:top:warlord');
    result(ev, tx(E.setDone, { n: tax, grade: STR.grade[g] + (how === 'lie' ? '（謊報）' : '') }), how === 'report' ? 'good' : 'bad', null);
  }

  // ================= 抓丁（6.2）：在白虎軍地界被盤查，身上有王法嫌疑檔或罰金繳不出 =================
  function draftCase(ev) {
    const s = K.S; if (!ev || !ev.law || ev.result || !['check', 'gate'].includes(ev.law) || ev.jur !== 'wang' || !M.CONSCRIPT.places.includes(ev.dest)) return null;
    const w = s.wanted.wang, tier = w ? w.tier : 0;
    const broke = ev.law === 'gate' && ev.fine && s.silver < ev.fine;
    if (!(tier === 1 || broke)) return null;
    if (X().ban.warlord) return null;
    const main = RT.I().main;
    if (main) { const L = LAW(); const fine = ev.fine || (L ? Math.max(10, L.gateFine(w.w)) : 10); return { fine2: 2 * fine }; }
    return { draft: true };
  }
  function addDraftOpt() {
    const ev = K.S.event; if (!ev || ev.milDraft) return;
    const c = draftCase(ev); if (!c) return;
    ev.milDraft = true; ev.ext = 'mil';
    if (c.draft) ev.dyn.opts.push(opt('mil_draft', E.draft, E.draftNote));
    else { ev.milFine2 = c.fine2; ev.dyn.opts.push(opt('mil_fine2', E.fine2, tx(E.fine2Note, { n: c.fine2 }))); }
  }
  function draft(ev) {
    const s = K.S, L = LAW(), w = s.wanted.wang;
    const x = X(true); const keepW = w ? w.w : 0;
    if (L) L.clearW('wang', 0);
    seat('warlord'); enlist('warlord', 'conscript'); x.conscriptW = keepW; // 中途逃：原案的 W 跟著逃兵一起回來
    ev.result = E.drafted; ev.after = 'enter'; ev.dyn.opts = [];
  }

  // ================= 押前線 → 入伍（6.3） =================
  // 放出來的當下只留一句話；要不要留下，到破曉的入口（校場、募兵處）報名後辦（不打斷押前線原本的放人流程）
  TM.on('law.release', (e) => { if (e && e.case && e.case.stage === 'front' && !X().ban.dawn) { X(true).frontAsk = true; K.log(E.frontText, 'good'); } });
  RT.action('dawn_front', {
    f: 'dawn', where: 'entry', min: 0, show: () => !!X().frontAsk && !RT.I().main && !X().ban.dawn,
    label: () => E.frontYes, note: () => E.frontTitle + '・' + E.frontYesNote, check: () => ok,
    run: () => { X(true).frontAsk = false; seat('dawn'); enlist('dawn', 'front'); },
  });

  // ================= 調防（第 7 節第三層） =================
  function postStart(why, at) {
    if (!inService()) return; const x = X(true); if (x.post) return;
    x.post = { at, why, until: day() + M.POST.days - 1 };
    K.log(tx(STR.log.postStart, { name: fname(x.f), why: STR.post[why], d: M.POST.days, at: nodeName(at) }), 'bad');
  }
  function postCheck(d) {
    const W = K.S.world;
    if (!W.tide && d === W.next - 1 && inService('dawn')) return postStart('tide', M.POST.tide);
    if (W.region && W.region.B >= M.POST.banditB) return postStart('bandit', M.POST.bandit);
  }
  TM.on('wx.phase', (e) => { if (e && e.kind === 'redmist' && e.to === 'strike' && K.S) postStart('redmist', M.POST.redmist); });
  TM.on('wx.aftermath', (e) => { if (e && e.kind === 'typhoon' && K.S) postStart('typhoon', M.POST.typhoon); });

  // ================= 每次 commit 前：巡官道、清窟、調防點卯、守線召集、抓丁選項、戴罪立功 =================
  function after() {
    const s = K.S; if (!s || s.dead) return;
    if (s.scene === 'event') { addDraftOpt(); embSeen(); }
    if (!s.ident) return; // 沒碰過身分框架的人：什麼都不做
    const x = X();
    myMil().forEach((j) => {
      if (j.worked) return;
      if (j.op === 'patrol' && s.loc === j.to) {
        j.worked = 1; const a = RT.placeOf(j.entry);
        const xx = X(true); if (!xx.patrol || xx.patrol.day !== day()) xx.patrol = { day: day(), edges: [] }; xx.patrol.edges.push([a, j.to]);
        K.log(tx(STR.log.patrolled, { to: nodeName(j.to) }), 'good');
      }
      if (j.op === 'clear' && s.loc === j.to && window.SHL_DUN && window.SHL_DUN.on(j.to)) { // DEV-DUN：地城打掉一群就算清了一層
        const k = window.SHL_DUN.rec(j.to).kills;
        if (j.k0 === undefined) j.k0 = k; else if (k !== j.k0) { j.worked = 1; K.log(tx(STR.log.cleared, { to: nodeName(j.to) }), 'good'); }
      }
    });
    if (x.post && inService() && s.loc === x.post.at && !x.done[day()] && isDutyDay(day())) { X(true).done[day()] = true; x.missed = 0; K.log(tx(STR.log.postCheck, { at: nodeName(x.post.at) }), 'good'); }
    lineInvite();
  }
  K.ext('mil', { choose, done, combatEnd, after });
  // 巡過的官道段：當日風險下降
  TM.mod('riskMul', (c) => {
    const p = X().patrol; if (!p || !c || !c.edges || p.day !== day()) return 1;
    return c.edges.some((e) => p.edges.some(([a, b]) => (e.a === a && e.b === b) || (e.a === b && e.b === a))) ? M.PATROL.risk : 1;
  });

  // ================= 畫面：入口總覽的狀態列 =================
  function infoHtml(f) {
    const x = X(), I = STR.info, d = day(), lines = [];
    if (RT.rankOf(f) === 0) lines.push(I.outer);
    if (inService(f)) {
      lines.push(tx(I.term, { d: Math.min(M.TERM, d - x.termStart + 1), n: M.TERM, k: x.terms + (x.due ? 0 : 1), con: x.conscript ? I.con : '' }));
      if (x.due) lines.push(tx(I.due, { pay: (M.DISCHARGE[rank()] || 0) * x.terms }));
      else { const nd = nextDuty(); if (nd) lines.push(tx(I.duty, { d: nd, today: nd === d ? (x.done[d] ? I.dutyDone : I.dutyToday) : '' })); }
      if (x.missed) lines.push(tx(I.missed, { n: x.missed, max: M.DUTY_MISS }));
      if (x.awol !== null) lines.push(tx(I.awol, { d: x.awol + M.AWOL_DAYS - 1 }));
      lines.push(tx(I.pay, { d: x.payNext, n: payOf(), fine: x.fine ? tx(I.fine, { n: x.fine }) : '' }) + '・' + (onLeave() ? tx(I.onLeave, { d: x.leave.to }) : tx(I.leave, { used: x.leave.used, max: leaveMax() })));
      if (x.post) lines.push(tx(I.post, { why: STR.post[x.post.why], d: x.post.until, at: nodeName(x.post.at) }));
      if (x.line && x.line.state === 'call') lines.push(tx(I.line, { town: nodeName(x.line.town), d: x.line.end }));
    }
    return lines.length ? '<div class="rtyou milinfo" data-testid="mil-info">' + lines.map((l) => '<span style="display:block">' + esc(l) + '</span>').join('') + '</div>' : '';
  }

  RT.mil = { X, inService, isDutyDay, nextDuty, enlist, seat, desert, discharge, dutyDone, missDuty, newDay, payOf, boundGear, swapWeapon, rollTraveller, showTraveller, gradeOf, draftCase, audit, treasonRoll, lineInvite, wave, after, infoHtml };
})();
