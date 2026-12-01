/* 《山海錄》DEV-GUIDE-a 引導框架（規格 docs/specs/SPEC-GUIDE.md 第 3、4 節）
 * 一條門路：沒聽說 →（上門／傳聞／閒談／看見／做到前一條）→ 聽說 →（done）→ 做過 → next 變聽說。
 * 資料 D.GUIDE.WAYS（js/guide_data.js；各包登記在自己的資料檔）。本檔要在所有系統之後、ui.js 之前載入。
 * 掛點：game.js 的 newRumor（way 題材）、hearRumor／cheapRumor（滿格照賣門路）、talk（插句與「第 i 句」）；
 *   bld.enter（建築說話框上門、看見建築）；EXT.after（做過的輪詢、看見、進鎮上門）；DYN.ROAD.guide（路上上門）。
 * 存檔 S.guide（4.4）：h 聽說 {id: [日, 來源]}、d 做過 {id: 日}、no 回絕 {id: [日, 次]}、last 上次上門的時刻、dk 上次暗路上門的日、
 *   deeds law.deed 計數、vd [日, 當日上門次數]、gf 給過小東西、pv 建築裡等回話的上門 {id, bid}、
 *   dot 記事的小點、tl 上次看到的地點（判進鎮）、n 擲骰序號、sp 別包散的傳聞（spread）。缺欄位的舊存檔第一次用到時補。
 * 跨局鑰匙 localStorage「shanhailu.guide」= { lives, done, opt }（3.7）；wipeSave() 不刪它。
 * 擲骰一律 wrnd('guide-…')，不動 S.rng。
 */
'use strict';
window.SHL_GUIDE = (function () {
  const D = window.SHL_DATA, G = window.SHL, K = G._k, TM = G.Time;
  const C = D.GUIDE, W = C.WAYS, STR = C.STR, V = C.VISIT;
  const N = () => window.SHL_NPC || null;
  const RT = () => window.SHL_ROUTE || null;
  const S = () => K.S;
  const day = () => K.dayOf(S().t);
  const hour = () => Math.floor(TM.minOfDay(S().t) / 60);
  const tx = (s, o) => String(s).replace(/\{(\w+)\}/g, (m, k) => (o[k] === undefined ? m : o[k]));
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const FN = {}; // 系統自己登記的判斷：SHL_GUIDE.FN[名] = () => bool（need.fn、done.fn、see.fn）
  if (D.NPC && D.NPC.ACT) D.NPC.ACT.guide_visit = 'adult'; // 上門的人一律成人（過 SHL_NPC.pickable）

  // ================= 跨局鑰匙（3.7） =================
  let KEY = null;
  function key() {
    if (!KEY) { let o = null; try { o = JSON.parse(localStorage.getItem(C.KEY)); } catch (e) { o = null; } KEY = Object.assign({ lives: 0, done: {}, opt: 0 }, o || {}); }
    return KEY;
  }
  function keySave() { try { localStorage.setItem(C.KEY, JSON.stringify(key())); } catch (e) { /* 無痕或停用儲存：只記在這一頁 */ } }
  const opt = () => key().opt || 0;

  // ================= 存檔欄位 =================
  function X() {
    const s = S();
    if (!s.guide) {
      s.guide = {};
      if (K.dayOf(s.t) === 1 && !s.stats.hours) { key().lives++; keySave(); } // 新的一輩子（舊存檔補欄位時不算）
    }
    const g = s.guide;
    ['h', 'd', 'no', 'deeds', 'gf'].forEach((k) => { if (!g[k]) g[k] = {}; });
    if (g.last === undefined) Object.assign(g, { last: -1e9, dk: -99, vd: [0, 0], pv: null, dot: 0, tl: s.loc, n: 0, sp: [] });
    return g;
  }

  // ================= 條件（4.2） =================
  const karma = () => (RT() ? RT().karmaTier() : 'normal');
  const inHr = (h, r) => (r[0] <= r[1] ? h >= r[0] && h < r[1] : h >= r[0] || h < r[1]);
  function ok(n) {
    if (!n) return true;
    const s = S(), g = X(), R = RT(), FV = window.SHL_FAVOR, FM = window.SHL_FAME;
    if (n.did && !n.did.every((i) => g.d[i])) return false;
    if (n.heard && !n.heard.every((i) => g.h[i])) return false;
    if (n.deed && !g.deeds[n.deed]) return false;
    if (n.have && K.countItem(n.have[0]) < n.have[1]) return false;
    if (n.prof && K.profLv(n.prof[0]) < n.prof[1]) return false;
    if (n.rep && K.repOf(n.rep[0]) < n.rep[1]) return false;
    if (n.favor) { const T = D.FAVOR.TIERS.map((x) => x[0]); if (!FV || T.indexOf(FV.tier(n.favor[0])) < T.indexOf(n.favor[1])) return false; }
    if (n.rank && (!R || R.rankOf(n.rank[0]) < n.rank[1])) return false;
    if (n.notIn && R && (n.notIn === 'main' ? !!(s.ident && s.ident.main) : R.rankOf(n.notIn) >= 0)) return false;
    if (n.karma && !n.karma.includes(karma())) return false;
    if (n.notKarma && n.notKarma.includes(karma())) return false;
    if (n.day && day() < n.day) return false;
    if (n.season !== undefined && K.seasonOf(s.t) !== n.season) return false;
    if (n.hour && !inHr(hour(), n.hour)) return false;
    if (n.known && !K.known(n.known)) return false;
    if (n.fame && (!FM || FM.get(n.fame[0]) < n.fame[1])) return false;
    if (n.fn && !(FN[n.fn] && FN[n.fn]())) return false;
    return true;
  }

  // ================= 聽說、做過（3.1） =================
  function hear(id, from, line) {
    const g = X(); if (!W[id] || g.h[id]) return false;
    g.h[id] = [day(), from]; g.dot = 1;
    if (line) K.log(line, 'good');
    return true;
  }
  function done(id) {
    const g = X(); if (!W[id] || g.d[id]) return false;
    g.d[id] = day();
    if (!g.h[id]) g.h[id] = [day(), 'self']; // 沒聽說就做到：自己摸到的
    key().done[id] = 1; keySave();
    (W[id].next || []).forEach((n) => hear(n, 'self'));
    return true;
  }
  const open = (id) => !X().d[id] && ok(W[id].need);
  const matchAt = (at, e) => !at || [e && e.loc, e && e.bld, e && e.bid, e && e.at, e && e.node, e && e.f, S().loc, S().townTab].includes(at);
  const matchWhere = (w, e) => !w || Object.keys(w).every((k) => (Array.isArray(w[k]) ? w[k].includes(e && e[k]) : (e && e[k]) === w[k]));
  function onEv(ev, e) {
    if (!S() || S().dead) return;
    Object.keys(W).forEach((id) => { const d = W[id].done; if (d && d.ev === ev && matchAt(d.at, e) && matchWhere(d.where, e)) done(id); });
  }
  const subd = {};
  function listen() {
    Object.keys(W).forEach((id) => { const e = W[id].done && W[id].done.ev; if (e && !subd[e]) { subd[e] = 1; TM.on(e, (x) => onEv(e, x)); } });
  }
  TM.on('law.deed', (e) => {
    if (!S() || !e) return;
    const g = X(), used = Object.keys(W).some((id) => (W[id].need || {}).deed === e.id || (W[id].done || {}).deed === e.id); // 4.4：只記門路用得到的（DEV-GUIDE-c：存檔大小）
    if (used) g.deeds[e.id] = (g.deeds[e.id] || 0) + 1;
    Object.keys(W).forEach((id) => { const d = W[id].done; if (d && d.deed === e.id && matchAt(d.at, { loc: e.loc, bld: e.bld })) done(id); });
  });
  // 沒有事件可聽的做過：每次結算判一次（stat、rank、has、fn）
  function pollDone() {
    const s = S(), g = X(), R = RT();
    Object.keys(W).forEach((id) => {
      const d = W[id].done; if (!d || g.d[id]) return;
      if ((d.stat && (s.stats[d.stat[0]] || 0) >= d.stat[1]) || (d.rank && R && R.rankOf(d.rank[0]) >= d.rank[1]) || (d.has && K.countItem(d.has[0]) >= d.has[1]) || (d.fn && FN[d.fn] && FN[d.fn]())) done(id);
    });
  }

  // ================= 誰（上門的人） =================
  function whoOf(who) {
    if (/^bld:/.test(who)) { const bid = who.slice(4), B = D.BUILDINGS[bid]; return B ? { bid, npc: B.npc, town: B.place } : null; }
    if (/^seat_/.test(who)) { const st = D.SEATS && D.SEATS[who]; return st ? { bid: st.bld, npc: who, town: st.town } : null; }
    return { anon: who };
  }
  function nameOf(x) {
    const L = N() && N().label(x);
    if (L) return L.role + (L.full ? '　' + L.full : '');
    const st = D.SEATS && D.SEATS[x]; return st ? st.title : (D.NPCS[x] || {}).name || x;
  }
  // 職位出缺不來、有仇不來、只有成人上門；熟人權重 ×2
  function whoState(w) {
    const v = w.how.visit, o = whoOf(v.who); if (!o) return null;
    if (o.anon) return { o, mult: 1, known: false };
    const NX = N(); if (!NX) return { o, mult: 1, known: false };
    if (NX.vacant(o.npc)) return null;
    const p = NX.holderOf(o.npc);
    if (p && !NX.pickable('guide_visit', [p]).length) return null;
    const r = p && NX.rel ? NX.rel(p) : null;
    if (r && r.chouTier) return null;
    const known = !!(r && (r.tier === 'known' || r.tier === 'old'));
    return { o, mult: known ? V.knownMult : 1, known };
  }

  // ================= 挑一條（3.2 挑法；上門與傳聞共用） =================
  const grp = (id) => (W[id].dark ? 'an' : W[id].life);
  const score = (id) => { const n = W[id].need || {}, g = X(); return Math.max(n.day || 0, ...(n.did || []).map((i) => g.d[i] || 0)); };
  function pick(ids, tag, mult) {
    if (!ids.length) return null;
    const g = X(), touched = new Set(Object.keys(g.h).filter((i) => W[i]).map(grp)), d = day();
    const deep = ids.filter((i) => touched.has(grp(i))), wide = ids.filter((i) => !touched.has(grp(i)));
    let side = K.wrnd('guide-' + tag, d, g.n * 2) < 0.5 ? deep : wide; if (!side.length) side = side === deep ? wide : deep;
    const top = Math.max(...side.map(score)); side = side.filter((i) => score(i) === top); // 同一側挑 need 最晚成立的（近似：最晚做過的前一條、need.day）
    const ws = side.map((i) => (mult ? mult(i) : 1)), tot = ws.reduce((a, b) => a + b, 0);
    let u = K.wrnd('guide-' + tag + '-w', d, g.n * 2 + 1) * tot;
    for (let i = 0; i < side.length; i++) { u -= ws[i]; if (u < 0) return side[i]; }
    return side[side.length - 1];
  }

  // ================= 上門（3.2） =================
  function darkOk() {
    const g = X(), d = day();
    if (d < V.darkFrom || d - g.dk < V.darkEvery) return false;
    return !V.goodHalf.includes(karma()) || K.wrnd('guide-good', d, 0) < 0.5; // 善名以上：當天一半的機會
  }
  function throttleOk() {
    const s = S(), g = X(), d = day();
    if (opt() === 2 || s.dead || s.combat || inHr(hour(), V.quiet)) return false;
    if (s.t - g.last < V.gapMin) return false;
    return (g.vd[0] === d ? g.vd[1] : 0) < (d <= V.earlyDays ? V.perDayEarly : V.perDay);
  }
  // 可以上門的條目：沒聽說，或回絕過一次滿 15 日（第二次回絕後 no[1] = 2 就不再來；所以同一條最多來 2 次）
  function retry(id) { const g = X(), no = g.no[id]; return !!no && no[1] < V.maxNo && day() - no[0] >= V.again; }
  function visitPick(at, where) {
    if (!throttleOk()) return null;
    const g = X(), dk = darkOk(), st = {};
    const ids = Object.keys(W).filter((id) => {
      const w = W[id], v = w.how && w.how.visit; if (!v || (v.at || 'bld') !== at || (w.dark && !dk)) return false;
      if ((g.h[id] && !retry(id)) || !open(id)) return false;
      const ws = whoState(w); if (!ws || !where(ws.o)) return false;
      st[id] = ws; return true;
    });
    const id = pick(ids, 'visit', (i) => st[i].mult * (key().done[i] ? V.pastMult : 1));
    return id ? { id, ws: st[id] } : null;
  }
  // 記一次上門，回傳那人說的話與名字
  function visitTell(p) {
    const s = S(), g = X(), w = W[p.id], v = w.how.visit, d = day(), again = !!g.h[p.id];
    g.last = s.t; g.vd = [d, (g.vd[0] === d ? g.vd[1] : 0) + 1]; g.n++;
    if (w.dark) g.dk = d;
    const name = p.ws.o.anon || nameOf(p.ws.o.npc);
    const line = (again && v.line2) || (p.ws.known && v.lineKnown) || v.line;
    if (again) g.h[p.id] = [d, 'visit:' + v.who]; else hear(p.id, 'visit:' + v.who);
    K.log(name + '：' + line, 'good');
    return { name, line };
  }
  function answer(id, yes) {
    const s = S(), g = X(), w = W[id]; if (!w) return '';
    if (!yes) { const no = g.no[id]; g.no[id] = [day(), (no ? no[1] : 0) + 1]; K.log(STR.noRes); return STR.noRes; }
    const out = [STR.yesRes], gi = w.gift && w.gift.item;
    if (gi && !g.gf[id]) { g.gf[id] = 1; K.addItem({ k: gi[0], n: gi[1] }); out.push(tx(STR.gift, { who: '對方', item: D.ITEMS[gi[0]].name, n: gi[1] })); } // shortcut: 只做 gift.item；gift.price（一次多收）等 DEV-GUIDE-c 有條目要用時再接
    if (setGo(w.go)) out.push(tx(STR.go, { where: goText(w.go) }));
    K.log(out.join(''), 'good');
    return out.join('');
  }
  function setGo(go) {
    const s = S(); if (!go || !go.node || go.node === s.loc || !K.known(go.node)) return false; // 已經在那裡：不設
    s.dest = go.node; s.destBld = go.bld || null;
    return true;
  }
  const goText = (go) => (go ? [go.node && D.NODES[go.node] ? (window.SHL_SITES ? window.SHL_SITES.fullName(go.node) : D.NODES[go.node].name) : '', go.bld && D.BUILDINGS[go.bld] ? D.BUILDINGS[go.bld].name : ''].filter(Boolean).join('・') : '');
  // 那棟今天有城內事件：不來（DEV-GUIDE-c：原本看 DY.bldActs，那裡也掛了常設的按鈕，例如募兵處的遺屬會捐款，會讓那棟永遠沒人上門；改看開著的城內事件）
  const busyBld = (bid) => ((S().dyn && S().dyn.ev) || []).some((e) => e.state === 'open' && e.bld === bid);

  // 走進建築：看見、說話框上門
  TM.on('bld.enter', (e) => {
    const s = S(); if (!s || !e) return;
    X().pv = null;
    Object.keys(W).forEach((id) => { const sb = W[id].how && W[id].how.see; if (sb && sb.bld === e.bid && open(id)) hear(id, 'see'); });
    if (s.scene !== 'town' || s.event || busyBld(e.bid)) return;
    const p = visitPick('bld', (o) => o.bid === e.bid); if (!p) return;
    const t = visitTell(p);
    s.say = { npc: D.BUILDINGS[e.bid].npc, text: t.line };
    X().pv = { id: p.id, bid: e.bid };
  });
  // 進鎮：事件面板上門
  function townVisit() {
    const s = S(); if (!inHr(hour(), V.town)) return;
    const p = visitPick('town', (o) => o.town === s.loc); if (!p) return;
    const t = visitTell(p);
    s.event = { id: 'guide', ext: 'guide', gid: p.id, dest: s.loc, result: null, dyn: { title: t.name, text: t.line, opts: [{ k: 'yes', label: STR.yes, note: '' }, { k: 'no', label: STR.nope, note: '' }] } };
    s.scene = 'event';
  }
  // 路上：掛進 DEV-DYN 的路上事件池（權重 roadW；沒有可講的＝0，抽籤跟現在一樣）
  function roadPick() { return visitPick('road', () => true); }
  const DY = window.SHL_DYN;
  if (DY && DY.ROAD && D.DYN_EV_STR) {
    D.DYN_EV_STR.road.guide = { title: '', text: '', opts: { yes: [STR.yes, ''], no: [STR.nope, ''] } };
    DY.ROAD.guide = {
      weight: () => (roadPick() ? V.roadW : 0),
      start(ev) {
        const p = roadPick(); if (!p) return; // 不會發生：weight 剛判過
        const t = visitTell(p); ev.gid = p.id;
        Object.assign(D.DYN_EV_STR.road.guide, { title: t.name, text: t.line }); // startRoad 接著讀這兩個字串開面板
      },
      opts: () => ['yes', 'no'],
      // DEV-GUIDE-c：路上只設目的地、不設建築——這一趟還沒走完，抵達時 enterNode 會先吃掉 destBld，抵達的是地城時就跳過進地城那一段（畫面卡在事件）
      choose(ev, k) { ev.result = answer(ev.gid, k === 'yes'); S().destBld = null; if (ev.dyn) ev.dyn.opts = []; },
    };
    DY.EV.handlers.guide = { choose: (ev, k) => DY.ROAD.guide.choose(ev, k) };
  }

  // ================= 傳聞帶路（3.3） =================
  function rumorIds() {
    const g = X(), d = day();
    const st = S().street, kid = !!st && Object.values(D.SEATS || {}).some((x) => x.kid && x.npc === st); // 乞兒是孩童：不從他嘴裡講暗路（3.8 第 2 條）
    return Object.keys(W).filter((id) => { const w = W[id]; return w.how && w.how.rumor && w.how.rumor.length && !g.h[id] && (!w.dark || (d >= C.RUMOR.darkFrom && !kid)) && open(id); });
  }
  // newRumor 的題材權重：{ w, id } 或 null（null＝跟沒有這個題材時完全相同）
  function rumorOf() {
    const s = S(); if (!s || opt() === 2) return null;
    const R = C.RUMOR, d = day(), base = d <= R.earlyDays ? R.early : R.late, g = X();
    g.sp = g.sp.filter((x) => x.until >= d);
    if (g.sp.length) return { w: base, sp: 0 };
    const id = pick(rumorIds(), 'rumor');
    return id ? { w: base * (W[id].dark ? R.darkMult : 1), id } : null;
  }
  // 講一則：不佔 3 格，聽到就進門路頁；回傳的物件給 hearRumor／cheapRumor 寫日誌與說話框
  function rumor(way) {
    const s = S(), g = X(); g.n++;
    if (way.sp !== undefined) { const x = g.sp.splice(way.sp, 1)[0]; return { kind: 'way', node: x.node || s.loc, text: x.text, hint: null }; }
    const w = W[way.id], who = s.street || (G.bld() && G.bld().npc) || '';
    const by = w.how.rumorBy && w.how.rumorBy[who], L = w.how.rumor;
    const text = by || L[Math.floor(K.wrnd('guide-rline', day(), g.n) * L.length)];
    hear(way.id, 'rumor:' + who);
    return { kind: 'way', node: (w.go && w.go.node) || s.loc, text, hint: null };
  }
  // 給別包的接口：讓一句傳聞在之後 days 日內可以從「門路」題材講出來（講過一次就沒了；例：骰坊的大贏傳聞）
  function spread(text, days, node) { X().sp.push({ text, until: day() + (days || 10) - 1, node: node || null }); }

  // ================= 閒談（4.7） =================
  // 插句：{ npc, line, need } 條件成立時插在那人的閒談最前面，講一次就回到原本的輪替；回傳 true＝這次講的是插句
  function talkLine(npc) {
    const id = Object.keys(W).find((i) => { const t = W[i].how && W[i].how.talk; return t && t.npc === npc && t.line && !X().h[i] && open(i) && ok(t.need); });
    if (!id) return false;
    const line = W[id].how.talk.line;
    S().say = { npc, text: line };
    hear(id, 'talk:' + npc, D.NPCS[npc].name + '：' + line);
    return true;
  }
  // 既有的第 i 句：講到就記上
  function talked(npc, i) {
    Object.keys(W).forEach((id) => { const t = W[id].how && W[id].how.talk; if (t && t.npc === npc && t.i === i && !t.line && open(id)) hear(id, 'talk:' + npc); });
  }

  // ================= 每次結算（EXT.after） =================
  function after() {
    const s = S(); if (!s || s.dead || !s.name) return;
    const g = X();
    pollDone();
    Object.keys(W).forEach((id) => { // 看見：地點、按鈕（上一次畫面上有）、系統判斷
      const sb = W[id].how && W[id].how.see; if (!sb || g.h[id] || !open(id)) return;
      if ((sb.node && s.loc === sb.node) || (sb.btn && typeof document !== 'undefined' && document.querySelector('[data-testid="' + sb.btn + '"]')) || (sb.fn && FN[sb.fn] && FN[sb.fn]())) hear(id, 'see');
    });
    if (g.pv && (s.townTab !== g.pv.bid || s.scene !== 'town')) g.pv = null;
    const moved = g.tl !== s.loc; g.tl = s.loc;
    if (moved && s.scene === 'town' && !s.townTab && !s.event && !s.combat) townVisit();
  }
  K.ext('guide', {
    after,
    choose(k, ev) { ev.result = answer(ev.gid, k === 'yes'); ev.dyn.opts = []; },
    done() { const s = S(); s.scene = 'town'; s.townTab = null; },
  });

  // ================= DEV-GUIDE-c：第一批條目用的判斷（FN）、買賣帳、動態地點事件 =================
  // 買賣帳：成交（shop.trade）前後的銀兩與行囊差 → guide.buy／guide.sell { k, n, unit, bid, loc, season }。只看，不改任何規則。
  //   g.tb＝每樣貨最後一次買進 { k: [單價, 地點, 季] }（最多 8 樣）；g.tr 1＝跨鎮倒賣有賺、2＝一筆賺 100 兩以上；g.sf＝跨季買低賣高。三樣都有了就清掉 tb（存檔大小）。
  let snap = null;
  const packN = () => { const o = {}; S().pack.forEach((it) => { if (it) o[it.k] = (o[it.k] || 0) + (it.k === 'eq' ? 1 : it.n); }); return o; };
  const snapNow = () => { snap = S() ? { silver: S().silver, c: packN() } : null; };
  TM.on('shop.trade', (e) => {
    const s = S(); if (!s || !snap || !e) return snapNow();
    const c = packN(), dv = s.silver - snap.silver, ks = Object.keys(Object.assign({}, c, snap.c)).filter((k) => (c[k] || 0) !== (snap.c[k] || 0));
    const k = ks[0], dn = ks.length === 1 ? (c[k] || 0) - (snap.c[k] || 0) : 0; snapNow();
    if (!dn || !dv || (dn > 0) === (dv > 0)) return; // 一次只認一樣貨；買＝貨多錢少，賣＝貨少錢多（賒帳、骰坊下注都不算）
    const g = X(), x = { k, n: Math.abs(dn), unit: Math.abs(dv) / Math.abs(dn), bid: e.bid, loc: s.loc, season: K.seasonOf(s.t) };
    if (dn > 0) {
      if (!(g.tr >= 2 && g.sf)) { const tb = g.tb = g.tb || {}; delete tb[k]; tb[k] = [Math.round(x.unit * 10) / 10, x.loc, x.season]; const o = Object.keys(tb); if (o.length > 8) delete tb[o[0]]; }
      return TM.emit('guide.buy', x);
    }
    const b = g.tb && g.tb[k];
    if (b && x.unit > b[0]) {
      if (b[1] !== x.loc) g.tr = Math.max(g.tr || 0, (x.unit - b[0]) * x.n >= 100 ? 2 : 1);
      if (b[2] !== x.season) g.sf = 1;
      if (g.tr >= 2 && g.sf) delete g.tb;
    }
    TM.emit('guide.sell', x);
  });
  // 動態地點的事件走 G.onEvent（dyn.js 的 gameEvent），轉成 TM 事件讓 done.ev 聽得到
  if (G.onEvent) G.onEvent((id, e) => { if (id === 'dyn.cleared') TM.emit(id, e); });
  const RTX = () => { const s = S(); return (s.ident && s.ident.x) || {}; };
  const relX = () => (S().world && S().world.np && S().world.np.rel) || {};
  const any = (o) => !!o && Object.keys(o).length > 0;
  const mileHit = (id) => !!(X().mile && X().mile[id]); // DEV-GUIDE-b 的里程碑（剝皮、異獸各有事件判斷，不重寫一份）
  const markOf = (it) => it && (it.mark || (it.eq && it.eq.mark));
  Object.assign(FN, {
    'casino.seat3': () => { const c = S().casino && S().casino.dy; return !!c && Object.values(c.seen || {}).some((n) => n >= 3); }, // 骰坊登記的看見（同桌熟人坐滿三晚）
    tradeRun: () => (X().tr || 0) >= 1,
    tradeBig: () => (X().tr || 0) >= 2,
    seasonFlip: () => !!X().sf,
    poor: () => S().silver < 30,
    inWild: () => S().scene === 'wild',
    sickNow: () => any(S().sick && S().sick.cur),
    seasonSeen: () => day() > 30, // 第一次換季那一行出過
    codex3: () => (S().codex || []).length >= 3,
    reported: () => (S().reported || []).length > 0,
    dynSeen: () => ((S().dyn && S().dyn.sites) || []).some((x) => x.known >= 1),
    beastRumor: () => (S().rumors || []).some((r) => r.kind === 'beast'),
    rareKill: () => mileHit('lie_3'),
    gotHide: () => mileHit('lie_1'),
    dunClear: () => Object.values(S().dun || {}).some((x) => x && x.cleared),
    armsRush: () => ((S().dyn && S().dyn.ev) || []).some((e) => e.key === 'fac_arms_rush' && e.state === 'open'),
    armsGiven: () => any(S().dyn && S().dyn.x && S().dyn.x.armsDef),
    probed: () => !!(RT() && RT().tallyOf('probe:vein') + RT().tallyOf('probe:scrap') > 0),
    trapSet: () => !!RTX().shanlie,
    line3: () => !!(RT() && RT().tallyOf('mil:tide3:dawn') > 0),
    star10: () => K.repOf('star') >= 10,
    favorKnown: () => { const FV = window.SHL_FAVOR, T = D.FAVOR ? D.FAVOR.TIERS.map((x) => x[0]) : []; return !!FV && Object.keys(D.PLACES).some((p) => T.indexOf(FV.tier(p)) >= T.indexOf('known')); },
    relKnown: () => { const NX = N(); return !!(NX && NX.rel) && Object.values((S().world && S().world.people) || {}).some((p) => p.rl && ['known', 'old'].includes(NX.rel(p).tier)); },
    relLodge: () => any(relX().lodge) || any(relX().credit),
    relIntro: () => any(relX().intro),
    informed: () => any(relX().inf),
    yanlu: () => !!(S().black && S().black.known && S().black.known.yanlu),
    stallKnown: () => !!(S().black && S().black.known && S().black.known.stall),
    guishiKnown: () => !!(S().black && S().black.known && S().black.known.guishi),
    tombGoods: () => S().pack.some((it) => { const m = markOf(it); return m && m.o === 'tomb'; }),
  });
  K.ext('guide_c', { after: snapNow });

  // ================= 載入時檢查（4.5） =================
  function lines(w) {
    const h = w.how || {}, v = h.visit || {};
    return [w.text, v.line, v.line2, v.lineKnown, h.talk && h.talk.line].concat(h.rumor || [], Object.values(h.rumorBy || {})).filter(Boolean);
  }
  function check(ways) {
    const all = Object.assign({}, W, ways), err = [];
    const has = (s, list) => list.find((x) => String(s).includes(x));
    Object.keys(ways).forEach((id) => {
      const w = ways[id], e = (m) => err.push('門路 ' + id + '：' + m);
      if (!w.life || !w.text || !w.done) e('缺 life、text 或 done');
      if (w.life && !C.LIFE[w.life]) e('活法不認得：' + w.life);
      const n = w.need || {};
      (w.next || []).concat(n.did || [], n.heard || []).forEach((x) => { if (!all[x]) e('指到不存在的條目 ' + x); });
      const who = w.how && w.how.visit && w.how.visit.who;
      if (who && /^seat_/.test(who) && !(D.SEATS && D.SEATS[who])) e('職位不存在 ' + who);
      if (who && /^bld:/.test(who) && !D.BUILDINGS[who.slice(4)]) e('建築不存在 ' + who);
      if (w.dark) { const k = has(JSON.stringify(w), C.NEVER_KID); if (k) e('暗路文字含孩童字「' + k + '」'); }
      lines(w).forEach((l) => { const k = has(l, C.PREACH) || has(l, C.NO_NAME) || has(l, C.SYS); if (k) e('台詞含「' + k + '」：' + l); });
    });
    // 不可以有環：next 與 need.did 都是「先 → 後」
    const edges = {}; Object.keys(all).forEach((id) => { const w = all[id]; (w.next || []).forEach((x) => (edges[id] = (edges[id] || []).concat(x))); ((w.need || {}).did || []).forEach((x) => (edges[x] = (edges[x] || []).concat(id))); });
    const mark = {};
    const dfs = (id) => { if (mark[id] === 1) return true; if (mark[id] === 2) return false; mark[id] = 1; const c = (edges[id] || []).some(dfs); mark[id] = 2; return c; };
    Object.keys(all).forEach((id) => { if (!mark[id] && dfs(id)) err.push('門路有環（經過 ' + id + '）'); });
    return err;
  }
  function add(ways) {
    const err = check(ways);
    err.forEach((m) => console.error('[SPEC-GUIDE] ' + m));
    Object.assign(W, ways); listen();
    return err;
  }
  // 載入時：建築、職位找不到只警告（測試會把某個系統的檔換成空的，例如 e2e-devblack 的「沒有黑市」對照頁）；其他錯一律 console.error
  check(W).forEach((m) => (/建築不存在|職位不存在/.test(m) ? console.warn : console.error)('[SPEC-GUIDE] ' + m));
  listen();

  // ================= 畫面 =================
  function fromText(f) {
    const [k, ...r] = String(f || '').split(':'), x = r.join(':'); // 'visit:bld:heitan_0' 的人是 bld:heitan_0
    if (!x) return STR.from[k] || STR.from.self;
    return tx(STR.from.said, { who: k === 'visit' && !whoOf(x).npc ? x : nameOf(x) });
  }
  const heardN = () => (S() && S().guide ? Object.keys(S().guide.h).filter((i) => W[i]).length : 0);
  function journalHtml() {
    const s = S(), g = X(); g.dot = 0; // 開過門路頁小點就消失
    const ids = Object.keys(g.h).filter((i) => W[i]), NW = window.SHL_GUIDE_NOW; // DEV-GUIDE-b：頁頂的眼下、走過的路、起手；組標題後面的里程碑
    if (!ids.length) return (NW ? NW.topHtml() : '') + '<p class="sub" data-testid="gd-empty">' + STR.empty + '</p>';
    const groups = Object.keys(C.LIFE).filter((k) => ids.some((i) => grp(i) === k));
    groups.sort((a, b) => (ids.some((i) => grp(i) === b && g.d[i]) ? 1 : 0) - (ids.some((i) => grp(i) === a && g.d[i]) ? 1 : 0));
    let h = NW ? NW.topHtml() : '';
    groups.forEach((k) => {
      const mine = ids.filter((i) => grp(i) === k).sort((a, b) => (g.d[a] ? 1 : 0) - (g.d[b] ? 1 : 0) || g.h[a][0] - g.h[b][0]);
      h += '<div class="gd-grp" data-testid="gd-grp-' + k + '"><h3>' + C.LIFE[k] + '</h3>' + (NW ? NW.groupTag(k) : '');
      mine.forEach((i) => {
        const w = W[i], d = !!g.d[i], go = w.go && w.go.node && K.known(w.go.node);
        h += '<div class="gd-way' + (d ? ' done' : '') + '" data-testid="gd-way-' + i + '"><b>' + (d ? '✓' : '□') + '</b><span class="gd-t">' + esc(w.text) + (g.no[i] && !d ? '<i class="gd-no">' + STR.no + '</i>' : '') + '</span>'
          + (goText(w.go) ? (go ? '<a class="gd-go" data-a="guide" data-v="go:' + i + '" data-testid="gd-go-' + i + '">→ ' + esc(goText(w.go)) + '</a>' : '<span class="gd-go sub">→ ' + esc(goText(w.go)) + '</span>') : '')
          + '<p class="sub">' + esc(fromText(g.h[i][1])) + '・' + tx(STR.day, { d: g.h[i][0] }) + '</p></div>';
      });
      if (k !== 'an') { // 暗路一律不顯示「還有」
        const left = Object.keys(W).filter((i) => grp(i) === k && !g.h[i] && open(i)).length;
        if (left) h += '<p class="sub gd-hint" data-testid="gd-hint-' + k + '">' + STR.hint[left >= 3 ? 1 : 0] + '</p>';
      }
      h += '</div>';
    });
    return h;
  }
  function bldBtn(s, B) {
    const pv = s.guide && s.guide.pv; if (!pv || pv.bid !== s.townTab) return '';
    return '<button class="btn gold" data-a="guide" data-v="yes" data-testid="gd-yes">' + STR.yes + '</button><button class="btn" data-a="guide" data-v="no" data-testid="gd-no">' + STR.nope + '</button>';
  }
  function menuHtml() {
    return '<p style="margin-top:10px">' + STR.menu + '：' + C.OPT.map((n, i) => '<button class="btn' + (opt() === i ? ' gold' : '') + '" data-a="guide" data-v="opt:' + i + '" data-testid="gd-opt-' + i + '" title="' + STR.menuNote[i] + '">' + n + '</button>').join('') + '</p>';
  }
  function uiAct(v) {
    const s = S(), [a, b] = String(v).split(':');
    if (a === 'opt') { key().opt = +b || 0; keySave(); return K.emit(); }
    if (a === 'go') { if (W[b]) setGo(W[b].go); return K.commit(); }
    if (a === 'yes' || a === 'no') { const pv = X().pv; if (!pv) return; X().pv = null; s.say = { npc: s.say && s.say.npc, text: answer(pv.id, a === 'yes') }; return K.commit(); }
  }

  return { add, check, hear, done, ok, rumorOf, rumor, spread, talkLine, talked, FN, journalHtml, bldBtn, menuHtml, uiAct,
    dot: () => !!(S() && S().guide && S().guide.dot), tabName: () => STR.tab + ' ' + heardN(), opt, key, X, goText, matchWhere }; // goText、matchWhere：DEV-GUIDE-b（js/guide_now.js）沿用
})();
