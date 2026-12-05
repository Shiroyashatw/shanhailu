/* 《山海錄》野外分店的本地委託、本地事件、好感門檻（DEV-WILD-c；依據 docs/specs/handoff/DEV-WILD-c.md、SPEC-WILD v0.1 4.3–4.5）
 * 表在 js/wild_data.js（LOCS[地點].shops[建築].wq／extra、LOCS[地點].ev／find、N.wq、N.ev、STR.wq、STR.ev）。本檔掛在 SHL_WILD 上（在 js/wild.js 之後載入）。
 *   好感      一間分店一條地方好感（js/favor_data.js 的 PLACES）；熟面多賣一樣（extra）、本地貨收價 ×1.35／1.40／1.45（localM）、自己人多一格「熟人」委託；
 *             小祠沒有貨架：熟面每天討一炷香。獵棚、馴獸棚此消彼長（只算本地委託、本地事件、賣本地貨）
 *   本地委託  不存整張板：每 3 天一輪，內容用世界擲骰（依種子、分店、第幾輪）重算；只存 S.wild.wq[建築] ＝ { r 輪, took 接過的格, saw 看過的輪, f 接過的主打輪 }。
 *             接了就進 S.quests（kind collect／kill／wguard／wfind，bid＝分店、extra＝不佔委託板），交在分店（DYN.bldActs，動靜那一格）
 *   本地事件  S.wild.ev[地點] ＝ { next 下一次, on 發生那天, bad 不管的後果到哪天, wait 等主打結束, heard, t 調停過, pass 岔口今天繳過 }；
 *             自己一套（不裝進 js/dyn.js 的小事件：那邊的事件綁在鎮與動態地點、照脈衝與佇列排程，這裡要綁地點、跟主打錯開、後果留幾天）
 *   世界地圖的「有單」（mapMarks）、風物冊每間分店一行（shopJournal）、場景上事件與「找」的點（wildHtml）
 */
'use strict';

(function () {
  const WL = window.SHL_WILD, D = window.SHL_DATA, G = window.SHL, TM = window.SHL_TIME;
  if (!WL || !D.WILD || !D.WILD.N.wq) return;
  const W = D.WILD, N = W.N, Q = N.wq, E = N.ev, STR = W.STR.wq, ES = W.STR.ev, K = G._k, CD = window.SHL_CRAFT_DATA;
  const S = () => K.S, day = () => K.dayOf(S().t), X = WL.X, tx = WL.tx, esc = WL.esc;
  const iname = (k) => (D.ITEMS[k] ? D.ITEMS[k].name : k), nname = (id) => (D.NODES[id] ? D.NODES[id].name : id), bname = (b) => D.BUILDINGS[b].name;
  const FV = () => window.SHL_FAVOR, DY = window.SHL_DYN, SITES = window.SHL_SITES;
  if (D.FAVOR_STR) Object.assign(D.FAVOR_STR.why, { wq: '交本地委託', wsell: '賣本地貨', wev: '插手本地的事', rival: '對頭那邊得了好處', extort: '跟著勒索' });

  // ================= 分店與好感 =================
  const SHOPS = {}; // 建築 → { loc, sh, place }
  Object.keys(W.LOCS).forEach((loc) => Object.keys(W.LOCS[loc].shops || {}).forEach((bid) => { const sh = W.LOCS[loc].shops[bid]; if (sh.wq && D.BUILDINGS[bid]) SHOPS[bid] = { bid, loc, sh, place: D.BUILDINGS[bid].place }; }));
  const ORDER = ['hate', 'cold', 'plain', 'known', 'kin', 'grace'];
  const tierOf = (p) => (FV() && D.FAVOR && D.FAVOR.PLACES[p] ? FV().tier(p) : 'plain');
  const atLeast = (p, t) => ORDER.indexOf(tierOf(p)) >= ORDER.indexOf(t);
  // 只給本地委託、本地事件、賣本地貨用：獵棚、馴獸棚一邊升另一邊降同樣的量
  function favor(p, n, why) {
    if (!FV() || !D.FAVOR.PLACES[p]) return 0;
    const dv = FV().add(p, n, why), r = Q.rival[p];
    if (dv > 0 && r) FV().add(r, -dv, 'rival');
    return dv;
  }
  // 本地貨收價（js/wild.js buyMult、shopNote 讀）：好感三檔；藥農被勒索沒人管的那幾天退回 ×0.9
  function localM(bid) {
    const o = SHOPS[bid]; if (!o) return N.local;
    if (evBad(bid, 'extort')) return E.badBuy;
    return Q.mult[tierOf(o.place)] || N.local;
  }

  // ================= 本地委託 =================
  const RND = (d) => Math.floor((d - 1) / Q.every);
  const wr = (tag, r) => K.wrnd('wild:wq:' + tag, r, 0);
  const pick = (arr, u, i) => arr[(Math.floor(u * arr.length) + (i || 0)) % arr.length];
  const priceAt = (bid, k) => D.PRICES[(D.NODES[SHOPS[bid].place] || {}).price || 'huiyao'][k] || 0;
  // 委託板的算法：收購 round(行情 × 數量 × 1.8) + 6；獵殺照 QUEST_GEN.kill 每隻的平均賞金
  function perHead(e) { const P = D.QUEST_GEN.kill.pool.filter((x) => x[0] === e); return P.length ? P.reduce((a, x) => a + x[2] / x[1], 0) / P.length : D.ENEMIES[e].hp / 2; }
  function tracks(loc) { const o = {}; (D.WILDS[loc].points || []).forEach((p) => { if (p.kind === 'track' && p.enemy) o[p.enemy] = (o[p.enemy] || 0) + p.max; }); return Object.keys(o).map((e) => [e, o[e]]); }
  // 收：這一輪頭一天那一季的時令特產（一份＝每日產量 × 1～2）排前面，後面接店自己的清單（常駐的）；只收指定的店（colOnly）只用清單
  // 只看季節：天氣、時辰、機率會在一輪裡變，委託內容不能跟著變（讀檔重算要一樣）
  function colPool(o, u, r) {
    const L = W.LOCS[o.loc], q = o.sh.wq, sea = G.seasonOf(r * Q.every * 1440 + 600);
    const on = q.colOnly ? [] : CD.SPAWNS.filter((sp) => sp.at.includes(o.loc) && L.spawns[sp.id] && !(sp.when && sp.when.season && !sp.when.season.includes(sea))).map((sp) => [sp.item, sp.max * (u < 0.5 ? 1 : 2)]);
    return on.filter((x) => priceAt(o.bid, x[0]) >= Q.minPrice).concat((q.col || []).filter((c) => !on.some((x) => x[0] === c[0]))); // 一兩一把的（野菜）不開單：固定的 +6 和送的東西會蓋過貨本身
  }
  function flagOn(loc) { const f = WL.F(loc); return f && f.st !== 'cool' ? f.since || 0 : null; }
  // cnt：這一輪同一種樣式已經排了幾格（第 j 格從清單往下拿第 j 個，同一張板不重複）
  function make(bid, r, key, i, cnt) {
    const o = SHOPS[bid], q = o.sh.wq, tag = bid + ':' + r + ':' + key, g = pick(q.gift, wr(tag + ':gift', r));
    const sp = { key, bid, r, gift: g, fav: Q.fav, kin: key === 'k' };
    if (key === 'f') { const k = q.flag; return Object.assign(sp, { st: 'flag', kind: 'collect', item: k, need: 1, pay: Math.round(priceAt(bid, k) * Q.flagPay), fav: Q.favFlag, title: tx(STR.t.flag, { item: iname(k) }) }); }
    const st = pick(q.st, wr(bid + ':st', r), i), u = wr(bid + ':c', r), j = cnt[st] = (cnt[st] === undefined ? 0 : cnt[st] + 1); // 同一輪各格共用起點、依序往下排
    if (st === 'collect') {
      const P = colPool(o, wr(tag + ':n', r), r); if (!P.length) return null;
      const [k, n] = pick(P, u, j);
      return Object.assign(sp, { st, kind: 'collect', item: k, need: n, pay: Math.round((Math.round(priceAt(bid, k) * n * 1.8) + 6) * Q.pay), title: tx(STR.t.collect, { item: iname(k), n }) });
    }
    if (st === 'hunt') {
      const [e, y] = pick(tracks(o.loc), u, j), n = y + Math.floor(wr(tag + ':n', r) * y);
      return Object.assign(sp, { st, kind: 'kill', enemy: e, need: n, pay: Math.round(perHead(e) * n * Q.pay), title: tx(STR.t.hunt, { loc: nname(o.loc), foe: D.ENEMIES[e].name, n }) });
    }
    if (st === 'guard') {
      const foes = tracks(o.loc).map((x) => x[0]);
      return Object.assign(sp, { st, kind: 'wguard', foes, need: 1, pay: Math.round(foes.reduce((a, e) => a + perHead(e), 0) * Q.pay), title: tx(STR.t.guard, { shop: nname(o.place) }) });
    }
    const what = pick(STR.what[bid], u, j);
    return Object.assign(sp, { st: 'find', kind: 'wfind', item: what, need: 1, pay: Q.find.pay, title: tx(STR.t.find, { loc: nname(o.loc), what }) });
  }
  const wqOf = (bid) => { const x = X(); return (x && x.wq && x.wq[bid]) || {}; };
  // 這一輪掛著的（接過的不再列；主打那一格一輪主打只一張）
  function board(bid) {
    const o = SHOPS[bid]; if (!o || closed(bid)) return [];
    const r = RND(day()), n = Q.n[0] + Math.floor(wr(bid + ':n', r) * (Q.n[1] - Q.n[0] + 1)), keys = [];
    for (let i = 0; i < n; i++) keys.push('n' + i);
    if (atLeast(o.place, 'kin')) keys.push('k');
    const fs = flagOn(o.loc); if (fs !== null) keys[keys.length - 1] = 'f';
    const w = wqOf(bid);
    const seen = {}, cnt = {};
    return keys.map((k, i) => make(bid, r, k, i, cnt)).filter((sp) => sp && !seen[sp.st + (sp.item || sp.enemy || '')] && (seen[sp.st + (sp.item || sp.enemy || '')] = 1) && (sp.key === 'f' ? w.f !== fs : !(w.r === r && (w.took || []).includes(sp.key)))); // 同一張內容只列一次
  }
  const giftText = (g) => iname(g[0]) + ' ×' + g[1];
  function take(bid, key) {
    const s = S(), sp = board(bid).find((x) => x.key === key); if (!sp) return '';
    const o = SHOPS[bid], x = X(true), d = day(); x.wq = x.wq || {};
    const w = x.wq[bid] = Object.assign({}, x.wq[bid]); if (w.r !== sp.r) { w.r = sp.r; w.took = []; }
    w.took = (w.took || []).concat(key);
    const q = { id: 'wq' + (++s.uid), town: o.place, bid, kind: sp.kind, extra: true, fixed: false, prog: 0, need: sp.need, status: 'active', taken: d, reward: sp.pay, title: (sp.kin ? '【' + STR.kin + '】' : '') + sp.title, wq: { fav: sp.fav, gift: sp.gift }, due: d + Q.days - 1 };
    if (sp.kind === 'collect') Object.assign(q, { item: sp.item, g: D.ITEMS[sp.item].g, ic: sp.item });
    if (sp.kind === 'kill') Object.assign(q, { enemy: sp.enemy, at: o.loc, where: nname(o.loc), g: D.ENEMIES[sp.enemy].g, ic: D.ENEMIES[sp.enemy].ic || sp.enemy });
    if (sp.kind === 'wguard') Object.assign(q, { foes: sp.foes, where: nname(o.place), g: '守', ic: 'n_site_hut', slept: 0 });
    if (sp.kind === 'wfind') Object.assign(q, { at: o.loc, where: nname(o.loc), g: '找', ic: 'parcel' });
    if (sp.key === 'f') { const f = WL.F(o.loc); w.f = flagOn(o.loc); q.wflag = o.loc; q.due = f.st === 'on' ? f.next - 1 : null; }
    s.quests.push(q);
    const t = tx(STR.took, { title: q.title, who: bname(bid) }); K.log(t); return t;
  }
  const ready = (q) => q.status === 'done' || (q.status === 'active' && q.kind === 'collect' && K.countItem(q.item) >= q.need);
  function claim(q) {
    const s = S(); if (!ready(q) || closed(q.bid)) return '';
    if (q.kind === 'collect') K.removeItem(q.item, q.need);
    const pay = G.questReward(q), g = q.wq.gift;
    q.status = 'claimed'; s.silver += pay; s.stats.bounties++; s.stats.maxSilver = Math.max(s.stats.maxSilver, s.silver);
    K.gainProf('yi', 4);
    K.addItem(Object.assign({ k: g[0], n: g[1] }, g[2] ? { q: g[2] } : D.ITEMS[g[0]].grade ? { q: D.ITEMS[g[0]].grade } : {}));
    const t = tx(STR.done, { title: q.title, pay, gift: giftText(g) }); K.log(t, 'good');
    favor(SHOPS[q.bid].place, q.wq.fav, 'wq');
    return t;
  }
  // 主打的委託：期限到這一輪主打結束（前兆時接的，等主打出現才知道哪天；主打沒出現就結束了＝作廢）
  TM.on('time.newDay', (e) => {
    const s = S(); if (!s || !s.quests) return;
    s.quests = s.quests.filter((q) => {
      if (!q.wflag || q.status !== 'active' || q.due) return true;
      const f = WL.F(q.wflag); if (f && f.st === 'on') { q.due = f.next - 1; return true; }
      if (f && f.st === 'omen') return true;
      K.log(tx(STR.flagGone, { title: q.title }), 'bad'); return false;
    });
    evTick(e.day);
  });
  // 找：到所屬的野外地點，場景上一個點；1 小時、探幽檢定（玩家自己的檢定照慣例用 S.rng）
  const findQ = (loc) => (S().quests || []).find((q) => q.kind === 'wfind' && q.status === 'active' && q.at === loc) || null;
  function doFind() {
    const s = S(), q = findQ(s.loc); if (!q || s.scene !== 'wild' || s.dead || s.combat) return false;
    K.passTime(Q.find.h, { fat: Q.find.fat }); if (s.dead) return K.commit();
    const [pr, b, c, lo, hi] = Q.find.chk, p = K.clamp(b + K.profLv(pr) * c, lo, hi);
    K.gainProf(pr, 6, 30);
    if (K.rnd() < p) { q.status = 'done'; q.prog = 1; q.due = null; K.log(STR.findOk + tx(STR.findDone, { title: q.title, shop: bname(q.bid) }), 'good'); } else K.log(STR.findNo, 'bad');
    return K.commit();
  }
  // 守：在那間店（那個小地點）睡滿 4 小時；醒來時（下一次 commit）來一波這個地點的敵人
  const guardQ = () => (S().quests || []).find((q) => q.kind === 'wguard' && q.status === 'active' && q.town === S().loc) || null;
  TM.on('time.slice', (e) => {
    const s = S(); if (!s || !s.quests) return; const q = guardQ(); if (!q) return;
    if (e.rest) q.slept = (q.slept || 0) + (e.t1 - e.t0); else if ((q.slept || 0) < Q.guardH * 60) q.slept = 0;
  });
  function after() {
    const s = S(); if (!s || s.dead || s.combat || s.event || s.loot || s.scene !== 'wild') return;
    const q = guardQ(); if (!q || (q.slept || 0) < Q.guardH * 60) return;
    q.slept = 0; K.log(tx(STR.guardCome, { loc: nname(s.loc) }), 'bad');
    K.startCombat(q.foes.slice(), { type: 'wild', node: s.loc, wq: q.id });
  }

  // ================= 本地事件 =================
  const ELOCS = Object.keys(W.LOCS).filter((l) => W.LOCS[l].ev);
  const ewr = (tag, d) => K.wrnd('wild:ev:' + tag, d, 0);
  const espan = (rg, tag, d) => rg[0] + Math.floor(ewr(tag, d) * (rg[1] - rg[0] + 1));
  function EV(loc) { const x = X(); return (x && x.ev && x.ev[loc]) || null; }
  const evNow = (loc) => { const e = EV(loc); return !!(e && e.on !== null && e.on !== undefined); };
  const badOn = (loc) => { const e = EV(loc); return !!(e && e.bad >= day()); };
  const evOfShop = (bid) => ELOCS.find((l) => W.LOCS[l].ev.shop === bid);
  function evBad(bid, id) { const l = evOfShop(bid); return !!(l && W.LOCS[l].ev.id === id && badOn(l)); }
  const closed = (bid) => evBad(bid, 'beast');
  const evPlace = (loc) => D.BUILDINGS[W.LOCS[loc].ev.shop].place;
  const gateFee = () => (SITES ? SITES.tollFee('luzhang') : 0);
  function evTick(d) {
    const x = X(); if (!x) return; x.ev = x.ev || {};
    ELOCS.forEach((loc) => {
      const L = W.LOCS[loc].ev, e = x.ev[loc] || (x.ev[loc] = { next: d - 1 + espan(E.first, 'first:' + loc, d - 1), on: null, bad: 0 });
      if (e.on !== null && e.on !== undefined) { if (d >= e.on + E.dur) neglect(loc, e); return; }
      if (d < e.next) return;
      const f = WL.F(loc);
      if (f && (f.st !== 'cool' || f.next <= d + E.dur - 1)) { e.wait = 1; e.next = d + 1; return; } // 跟主打錯開：主打在前兆、出現，或這兩天內就要來
      if (e.wait) { e.wait = 0; e.next = d + E.after; return; }                                   // 主打結束後 2 天
      if (L.id === 'gate' && !(gateFee() > 0)) { e.next = d + espan(E.every, 'every:' + loc, d); return; } // 斷路幫沒人（據點被端）或你是自己人：不設卡
      Object.assign(e, { on: d, heard: 0, t: null, pass: null });
    });
  }
  function settle(loc) { const e = EV(loc); e.next = e.on + espan(E.every, 'every:' + loc, e.on); e.on = null; }
  function neglect(loc, e) { const L = W.LOCS[loc].ev; e.bad = day() + E.bad - 1; if (e.heard) K.log(tx(L.bad, { fee: gateFee(), m: E.badBuy }), 'bad'); settle(loc); }
  // 場景上的點、點了開事件視窗（照主打用 S.event 的做法；ext 'wildev'）
  function openEv(loc) {
    const s = S(), e = EV(loc), L = W.LOCS[loc] && W.LOCS[loc].ev; if (!L || !evNow(loc) || s.combat || s.dead) return false;
    e.heard = 1;
    const O = L.opts, opts = [], d = day(), fee = gateFee();
    if (L.id === 'beast') { const T = WL.tierOf(loc); opts.push({ k: 'fight', label: O.fight[0], note: tx(O.fight[1], { foes: L.foes[T - 1][0].map((id) => D.ENEMIES[id].name).join('、') }) }); }
    if (L.id === 'extort') opts.push({ k: 'fight', label: O.fight[0], note: O.fight[1] }, { k: 'talk', label: O.talk[0], note: tx(O.talk[1], { fee: E.talkFee }), off: e.t === d || s.silver < E.talkFee }, { k: 'join', label: O.join[0], note: tx(O.join[1], { n: E.joinPay }) });
    if (L.id === 'lost') opts.push({ k: 'search', label: O.search[0], note: tx(O.search[1], { h: E.searchH }) });
    if (L.id === 'gate') opts.push({ k: 'pay', label: O.pay[0], note: tx(O.pay[1], { fee }), off: s.silver < fee }, { k: 'force', label: O.force[0], note: O.force[1] }, { k: 'help', label: O.help[0], note: tx(O.help[1], { n: E.helpPay }), off: !s.known.duanluwo });
    opts.push({ k: 'leave', label: ES.leave, note: ES.leaveNote });
    s.event = { id: 'wildev', ext: 'wildev', loc, dest: loc, result: null, dyn: { title: tx(ES.title, { loc: nname(loc), name: L.name }), text: L.text, opts } };
    s.scene = 'event'; return true;
  }
  // 不管的後果（岔口）：4 天內走進岔口要繳錢或硬闖；繳過、打贏的那天不再攔
  function gateCheck(loc) {
    const s = S(), L = W.LOCS[loc] && W.LOCS[loc].ev, e = EV(loc), fee = gateFee();
    if (!L || L.id !== 'gate' || !badOn(loc) || e.pass === day() || !(fee > 0) || s.combat || s.dead) return;
    s.event = { id: 'wildev', ext: 'wildev', gate: 1, loc, dest: loc, result: null, dyn: { title: tx(ES.title, { loc: nname(loc), name: ES.gate }), text: tx(ES.gateText, { fee }),
      opts: [{ k: 'gpay', label: ES.gpay, note: tx(ES.gpayNote, { fee }), off: s.silver < fee }, { k: 'gforce', label: ES.gforce, note: ES.gforceNote }, { k: 'gback', label: ES.gback, note: ES.gbackNote }] } };
    s.scene = 'event';
  }
  const chk = (c) => { const [pr, b, k, lo, hi] = c; K.gainProf(pr, 6, 30); return K.rnd() < K.clamp(b + K.profLv(pr) * k, lo, hi); };
  function payToll(fee) { SITES.paid({ pay: fee, ts: [{ id: 'luzhang', fee }] }); } // 照岔口路障的買路錢入帳（窮奇寨的門路也照算）
  function choose(k, ev) {
    const s = S(), loc = ev.loc, L = W.LOCS[loc].ev, e = EV(loc), fee = gateFee(), P = evPlace(loc);
    const res = (t, cls) => { ev.result = t; ev.dyn.opts = []; K.log(t, cls); };
    const fight = (foes, extra) => { s.event = null; K.startCombat(foes.slice(), Object.assign({ type: 'wild', node: loc, wev: loc }, extra || {})); };
    if (ev.gate) {
      if (k === 'gpay') { if (s.silver < fee) return; payToll(fee); e.pass = day(); return res(tx(ES.paid, { fee })); }
      if (k === 'gforce') return fight(E.gateFoes, { gate: 1 });
      if (k === 'gback') { s.event = null; G.toMap(); }
      return;
    }
    if (!evNow(loc)) return res(ES.gone);
    if (k === 'leave') return res(ES.left);
    if (L.id === 'beast' && k === 'fight') { const T = WL.tierOf(loc), f = L.foes[T - 1]; return fight(f[0], { tier: T }); }
    if (L.id === 'extort') {
      if (k === 'fight') return fight(E.extortFoes);
      if (k === 'talk') {
        if (e.t === day() || s.silver < E.talkFee) return; e.t = day();
        if (!chk(E.talk)) { const o = ev.dyn.opts.find((x) => x.k === 'talk'); if (o) o.off = true; K.log(L.talkFail, 'bad'); return; }
        s.silver -= E.talkFee; settle(loc); res(tx(L.talkOk, { fee: E.talkFee }), 'good'); favor(P, E.fav.talk, 'wev'); return;
      }
      if (k === 'join') {
        s.silver += E.joinPay; settle(loc); res(tx(L.joinDone, { n: E.joinPay }), 'bad');
        if (window.SHL_LAW) window.SHL_LAW.act('extort', { loc }); // 善惡照既有規則（有沒有被看見由 law 擲）
        favor(P, E.fav.join, 'extort'); return;
      }
    }
    if (L.id === 'lost' && k === 'search') {
      K.passTime(E.searchH, { fat: E.searchFat }); if (s.dead) return;
      const ok = day() === e.on && chk(E.search); settle(loc);
      if (ok) { res(tx(L.found, { got: WL.grant(E.gift) }), 'good'); favor(P, E.fav.found, 'wev'); } else { res(L.relic); favor(P, E.fav.relic, 'wev'); }
      return;
    }
    if (L.id === 'gate') {
      if (k === 'pay') { if (s.silver < fee) return; payToll(fee); settle(loc); return res(ES.payDone.replace('{fee}', fee)); }
      if (k === 'force') return fight(E.gateFoes);
      if (k === 'help') {
        if (!s.known.duanluwo) return res(ES.needIntro, 'bad');
        s.silver += E.helpPay; settle(loc); res(tx(ES.helpDone, { n: E.helpPay }), 'bad');
        if (window.SHL_LAW) window.SHL_LAW.act('extort', { loc });
      }
    }
  }
  K.ext('wildev', { choose, done: (ev) => K.enterNode(ev.dest), after });
  TM.on('combat.win', (e) => {
    const c = e.ctx; if (!c) return;
    if (c.wq) { const q = S().quests.find((x) => x.id === c.wq); if (q && q.status === 'active') { q.status = 'done'; q.prog = 1; q.due = null; K.log(tx(STR.guardDone, { title: q.title, shop: bname(q.bid) }), 'good'); } }
    if (!c.wev || !W.LOCS[c.wev]) return;
    const loc = c.wev, L = W.LOCS[loc].ev, ev = EV(loc);
    if (c.gate) { if (ev) ev.pass = day(); return; }
    if (!evNow(loc)) return;
    settle(loc); K.log(L.id === 'gate' ? ES.forceWin : ES.win, 'good');
    if (L.id === 'beast') L.loot.forEach(([k, n]) => e.gains.push(WL.item(k, n)));
    favor(evPlace(loc), L.id === 'gate' ? E.fav.force : E.fav.win, 'wev');
  });
  // 關門：獵棚（買賣、委託、借宿都停）
  TM.mod('shopHours', (c) => (S() && SHOPS[c.bid] && closed(c.bid) ? false : undefined));

  // ================= 進店：看過委託、熟面多賣的一樣、水寨不賣解毒、事件提一句 =================
  function extraRow(bid) {
    const o = SHOPS[bid], ex = o && o.sh.extra, x = X(); if (!ex || !atLeast(o.place, 'known')) return;
    const s = S(), d = day(); x.xr = x.xr || {}; if (x.xr[bid] === d) return;
    x.xr[bid] = d; (s.shops[bid] = s.shops[bid] || []).push({ it: { k: ex[0], n: 1 }, price: ex[1], stock: ex[2], rep: null });
  }
  TM.on('bld.enter', (e) => {
    const s = S(), B = e && D.BUILDINGS[e.bid]; if (!s || s.dead || !B) return;
    if (SHOPS[e.bid]) {
      const x = X(true); x.wq = x.wq || {}; x.wq[e.bid] = Object.assign({}, x.wq[e.bid], { saw: RND(day()) });
      extraRow(e.bid);
      if (evBad(e.bid, 'lost') && s.shops[e.bid]) s.shops[e.bid] = s.shops[e.bid].filter((r) => r.it.k !== 'antidote');
    }
    const inn = B.type === 'inn' || B.type === 'tea';
    ELOCS.forEach((loc) => {
      const ev = EV(loc), L = W.LOCS[loc].ev; if (!ev || !evNow(loc) || ev.heard) return;
      const own = SHOPS[e.bid] && SHOPS[e.bid].loc === loc, anchor = inn && DY && DY.nearTown && DY.nearTown(loc) === B.place;
      if (!own && !anchor) return;
      ev.heard = 1; K.log(tx(ES.shop, { npc: (D.NPCS[B.npc] || B).name, what: L.heard }), 'good');
    });
  });
  // 動靜那一格：分店的委託（接、交）、關門或不給好價的原因與天數、小祠討香
  if (DY && DY.bldActs) DY.bldActs.push((bid) => {
    const o = SHOPS[bid]; if (!o || !S()) return [];
    const s = S(), out = [], l = evOfShop(bid), d = day();
    if (l && badOn(l)) out.push({ k: 'wq_shut', label: tx(STR.shut, { why: tx(W.LOCS[l].ev.bad, { fee: gateFee(), m: E.badBuy }), n: EV(l).bad - d + 1 }), note: W.LOCS[l].ev.badTag, off: true, run: () => '' });
    if (closed(bid)) return out;
    s.quests.filter((q) => q.bid === bid && (q.status === 'active' || q.status === 'done')).forEach((q) => out.push({ k: 'wq_give:' + q.id, label: tx(STR.give, { title: q.title }),
      note: ready(q) ? tx(STR.giveNote, { pay: G.questReward(q), gift: giftText(q.wq.gift), fav: q.wq.fav }) : tx(STR.notYet, { need: q.kind === 'collect' ? iname(q.item) + ' ' + K.countItem(q.item) + '/' + q.need : q.kind === 'kill' ? q.prog + '/' + q.need : q.where }), off: !ready(q), run: () => claim(q) }));
    board(bid).forEach((sp) => out.push({ k: 'wq_take:' + sp.key, label: tx(STR.take, { title: (sp.kin ? '【' + STR.kin + '】' : '') + sp.title }),
      note: tx(STR.takeNote, { pay: sp.pay, gift: giftText(sp.gift), fav: sp.fav, due: sp.key === 'f' ? STR.dueFlag : tx(STR.due, { d: Q.days }) }), run: () => take(bid, sp.key) }));
    if (bid === 'yj02_0' && atLeast(o.place, 'known')) { const x = X(); out.push({ k: 'wq_incense', label: STR.incense, note: STR.incenseNote, off: !!(x && x.inc === d), run: () => { X(true).inc = d; K.addItem({ k: 'incense', n: Q.incense }); K.log(STR.incenseGot, 'good'); return STR.incenseGot; } }); }
    return out;
  });
  if (DY && DY.bldTexts) DY.bldTexts.unshift((bid) => (SHOPS[bid] ? tx(STR.head, { d: (RND(day()) + 1) * Q.every }) + (board(bid).length ? '' : '　' + STR.none) : ''));

  // ================= 賣本地貨：每天第一次 +0.5 =================
  const as0 = WL.afterSell;
  WL.afterSell = function (it, n, got) {
    as0(it, n, got);
    const bid = S().townTab, o = SHOPS[bid]; if (!o || !WL.isLocal(it)) return;
    const x = X(true); x.sf = x.sf || {}; if (x.sf[bid] === day()) return;
    x.sf[bid] = day(); favor(o.place, Q.sellFav, 'wsell');
  };

  // ================= 讓玩家知道：地圖「有單」、風物冊、場景上的點 =================
  function fresh(bid) {
    const o = SHOPS[bid], x = X(); if (!x || x.seen[o.loc] === undefined) return false;
    const r = RND(day()); return r > RND(x.seen[o.loc]) && wqOf(bid).saw !== r && board(bid).length > 0;
  }
  const mm0 = WL.mapMarks;
  WL.mapMarks = function () {
    const x = X(); if (!x) return mm0();
    return mm0().concat(Object.keys(W.LOCS).filter((loc) => x.seen[loc] !== undefined && G.known(loc)).map((loc) => {
      const bs = Object.keys(SHOPS).filter((b) => SHOPS[b].loc === loc && fresh(b));
      return bs.length ? { id: loc, label: STR.mark, tid: 'wquest', tip: tx(STR.markTip, { list: bs.map(bname).join('、') }) } : null;
    }).filter(Boolean));
  };
  function shopJournal(loc) {
    const FS = D.FAVOR_STR; if (!FV() || !FS) return '';
    return Object.keys(SHOPS).filter((b) => SHOPS[b].loc === loc).map((b) => { const t = tierOf(SHOPS[b].place);
      return '<p data-testid="wild-shop-' + b + '">' + esc(tx(STR.journal, { shop: bname(b), call: FS.tier[t] + '・' + FS.call[t], fresh: fresh(b) ? STR.fresh : '' })) + '</p>'; }).join('');
  }
  const wh0 = WL.wildHtml;
  WL.wildHtml = function (S0) {
    let h = wh0(S0); const loc = S0.loc, L = W.LOCS[loc]; if (!L) return h;
    const pt = (v, tid, x, y, label, tip) => '<div class="gpt wmain wev" data-a="wflag" data-v="' + v + '" data-testid="' + tid + '" title="' + esc(tip) + '" style="left:' + (x - 22) + 'px;top:' + (y - 22) + 'px">' + '<span class="gl">' + esc(label[0]) + '</span></div>'
      + '<div class="gptl wmainl" style="left:' + (x - 34) + 'px;top:' + (y + 26) + 'px;width:68px;justify-content:center">' + esc(label) + '</div>';
    if (L.ev && evNow(loc)) h += pt('ev', 'wev-' + L.ev.id, L.ev.x, L.ev.y, L.ev.label, tx(ES.tip, { name: L.ev.name }));
    const q = L.find && findQ(loc); if (q) h += pt('find', 'wfind', L.find[0], L.find[1], STR.findPt, tx(STR.findTip, { title: q.title }));
    return h;
  };
  const ua0 = WL.uiAct;
  WL.uiAct = function (v) {
    if (v === 'ev') { if (!openEv(S().loc)) return false; return K.commit(); }
    if (v === 'find') return doFind();
    return ua0(v);
  };
  const en0 = WL.entered;
  WL.entered = function (loc) { en0(loc); gateCheck(loc); };

  Object.assign(WL, { localM, shopJournal, board, take, claim, readyWq: ready, wqRound: RND, evTick, evNow, badOn, openLev: openEv, levChoose: choose, closed, doFind, SHOPS, wqFavor: favor });
})();
