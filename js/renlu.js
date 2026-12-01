/* 《山海錄》世界人路與攔阻線（DEV-RENLU-W；依據 docs/specs/SPEC-EVIL.md v0.2 第 3、7.3–7.5、8.2、9、10.1–10.2 節；SPEC-CHILD 3.4–3.5）
 * 世界自己跑的人路：每日照九幽殿勢頭出單（四頭買主）→ 湊人（名單生成成 NPC）→ 第 2 日黑夜押送（missing、世間誌 taken）→ 交接 → 窗口 → 去向。
 * 阻斷那一邊（玩家不必入邪派）：打聽、盯梢、提醒、攔截（打／贖／說服／跟到底）、窗口內救人、九尾樓贖身（開棟前在牙行）、帳頁、揭發三段、端窩、
 *   尋人帖、破曉的賞、破曉軍令「查人路」（js/renlu_data.js 掛在 mil 的差事種類上）。難民棚最小帳（補入、安頓、被帶走都扣 camp）。
 * 硬性寫法（SPEC-EVIL 第 3 節）：名單與被帶走的人一律過 SHL_NPC.pickable('traffic')（18 歲以上；孩童與 16–17 歲永遠不在上面）；
 *   沒有職位、不是同伴、不是熟人（met ≥ 3）、不是劇情固定人物。交接之後只寫一行去向；救回的人回家，報酬來自破曉、委託與親屬謝禮。
 * DEV-HAND 的世界綁票（窮奇寨，灰窯居民，勒贖式）與本檔是兩件事，不合併；兩邊都只抽 status 'res' 的人，所以同一個人不會被兩套各綁一次。
 *   玩家賣給牙行的散人（S.hand.sold）併進同一個買主的下一張世界單，跟著走押送、交接與窗口（也就救得回來）。
 * 擲骰一律世界擲骰（wrnd，標籤 renlu:*），不吃 S.rng。存檔：S.world.renlu（缺欄位以預設補）、S.renlu.rescued。
 * 九尾樓的人（人契）記在 S.world.renlu.held（buyer 'qinglou'、until null），SHL_RENLU.renqi(pid) 查；不另加人的存檔欄位。
 */
'use strict';

window.SHL_RENLU = (function () {
  const G = window.SHL, D = window.SHL_DATA, TM = window.SHL_TIME, N = window.SHL_NPC;
  if (!G || !D.RENLU || !N || !N.canTarget) return null;
  const K = G._k, C = D.RENLU, STR = D.RENLU_STR, BY = C.BUYERS;
  const LAW = () => window.SHL_LAW, EVIL = () => window.SHL_EVIL, FV = () => window.SHL_FAVOR, DYN = () => window.SHL_DYN, RT = () => window.SHL_ROUTE;
  const tx = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v && v[k] !== undefined ? v[k] : m));
  const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const pct = (p) => Math.round(p * 100 + 1e-9);
  const S = () => K.S;
  const day = () => K.dayOf(S().t);
  const night = () => K.phaseOf(S().t) === 'night';
  const LIVE = { on: 1, acting: 1, res: 1 };
  N.checkActs();

  // ================= 存檔 =================
  function X() {
    const w = S().world; if (!w.renlu || typeof w.renlu !== 'object') w.renlu = {};
    const r = w.renlu, d = { orders: [], held: [], clue: {}, pages: 0, shutUntil: -1, n: 0, seq: 0, hide: {}, kids: {}, posts: [], bounty: [], frees: [], exposed: [], raid: null, raidBase: 0, cut3: false, cold: false, huangu: false, watchN: -1, settled: null };
    Object.keys(d).forEach((k) => { if (r[k] === undefined) r[k] = d[k]; });
    return r;
  }
  const u = (tag, a) => K.wrnd('renlu:' + tag, a === undefined ? S().t : a, X().n++);
  const uri = (tag, a, b) => a + Math.floor(u(tag) * (b - a + 1));

  // ================= 人 =================
  const PPL = () => (N.ensure() ? S().world.people : {});
  const P = (pid) => PPL()[pid] || null;
  const full = (p) => p.sur + p.given;
  const names = (pids) => pids.map(P).filter(Boolean).map(full).join('、');
  const fixedSeat = (p) => !!(p.seat && D.SEATS[p.seat] && D.SEATS[p.seat].fixed);
  function busySet() { const x = X(), b = new Set(); x.orders.forEach((o) => o.pids.forEach((id) => b.add(id))); x.held.forEach((h) => b.add(h.pid)); return b; }
  // 篩選（7.3 明文）：先過 pickable('traffic')（18 歲以上）；在鎮上、沒有職位、不是同伴、不是熟人、不是劇情固定人物、沒在別的單上、沒躲去救苦棚
  function eligible(ids, busy) {
    const x = X(), d = day(), b = busy || busySet();
    return N.pickable('traffic', ids.map(P).filter((p) => p && p.status === 'res' && !p.seat && !fixedSeat(p) && (p.met || 0) < 3 && !b.has(p.pid) && !((x.hide[p.pid] || 0) >= d))).map((p) => p.pid);
  }
  const TOWNS = ['duyin', 'yizhan']; // 已安頓的難民：渡陰關、驛站
  function residents(busy) { const P0 = PPL(); return eligible(Object.keys(P0).map(Number).filter((id) => TOWNS.includes(P0[id].town) && P0[id].ref), busy); }
  // 難民棚的新面孔：當場生成成 NPC（住渡陰關、ref），18 歲以上
  function campFace(o, i) {
    const t = N._t, d = day();
    const q = t.genPerson(t.stream('renlu:' + o.id, i), { town: 'duyin', kind: 'res', age: [18, 55], day: d, taken: (nm) => t.townTaken(nm, 'duyin') });
    Object.assign(q, { town: 'duyin', status: 'res', seat: null, faction: null, ref: true });
    const p = t.addPerson(q); t.resolveNick(p);
    return p;
  }
  // 名單：80% 難民棚的新面孔（camp −1），20% 已安頓的難民（真的鎮民少一個）；不夠時從渡陰關、驛站的潛在人口實體化
  function fill(o, n) {
    const R = S().world.refugee || (S().world.refugee = {}), busy = busySet();
    for (let i = 0; o.pids.length < n && i < n * 4; i++) {
      let pid = null;
      if ((R.camp || 0) >= 1 && u('src:' + o.id, i) < C.ORDER.camp) { const p = campFace(o, i); if (eligible([p.pid], busy).length) { pid = p.pid; R.camp--; } }
      else {
        let L = residents(busy);
        for (let j = 0; !L.length && j < 3; j++) { const p = N._t.materialize(TOWNS[j % 2]); if (p) L = eligible([p.pid], busy); }
        if (L.length) pid = L[Math.floor(u('res:' + o.id, i) * L.length)];
      }
      if (pid !== null) { o.pids.push(pid); busy.add(pid); }
    }
  }

  // ================= 勢頭（10.1；SHL_EVIL 的 S.world.evil.power） =================
  const power = () => (EVIL() ? EVIL().power('jiuyou') : 50);
  const addPower = (n) => { if (EVIL()) EVIL().addPower('jiuyou', n); };
  function powerKey(k, n) { const w = S().world; if (!w.evil) w.evil = { power: Object.assign({}, D.EVIL.POWER0) }; w.evil.power[k] = clamp((w.evil.power[k] === undefined ? 50 : w.evil.power[k]) + n, 0, 100); }
  const shut = (d) => (d === undefined ? day() : d) <= X().shutUntil || power() <= C.ORDER.shut;

  // ================= 出單（9.1、7.3） =================
  // 買主照四頭的需求抽：權重＝1 / 每幾日一單（兵源：渡陰駐軍 Geff < 2 每 2 日；祭品：秋季每 3 日；九尾樓：渡陰繁榮 ≥ 60 每 3 日）
  function buyerW(d) {
    const t = K.townOf('duyin'), autumn = K.seasonOf ? K.seasonOf(S().t) === 2 : false;
    return {
      bing: 1 / (t && t.Geff < 2 ? BY.bing.everyRich : BY.bing.every),
      jipin: 1 / (autumn ? BY.jipin.everyRich : BY.jipin.every),
      huangu: 1 / BY.huangu.every,
      qinglou: 1 / (t && t.P >= 60 ? BY.qinglou.everyRich : BY.qinglou.every),
    };
  }
  function newOrder(d, buyer) {
    const x = X();
    if (!buyer) { const W = buyerW(d), ks = Object.keys(W), tot = ks.reduce((a, k) => a + W[k], 0); let r = K.wrnd('renlu:buyer', d, 0) * tot; buyer = ks.find((k) => (r -= W[k]) < 0) || ks[ks.length - 1]; }
    const B = BY[buyer], n = B.n[0] + Math.floor(K.wrnd('renlu:n', d, 0) * (B.n[1] - B.n[0] + 1));
    const o = { id: 'o' + (++x.seq), by: 'world', buyer, pids: [], route: B.route, stage: 'gather', t0: d, due: d + 1 };
    fill(o, n);
    // 散人（6.4.5）：玩家賣給牙行、買主相同的，併進這一單
    const H = S().hand; if (H && H.sold) H.sold.forEach((r) => { const p = P(r.pid); if (!r.o && r.buyer === buyer && p && p.status === 'missing') { r.o = o.id; o.pids.push(r.pid); o.loose = (o.loose || []).concat(r.pid); } });
    if (!o.pids.length) return null;
    x.orders.push(o); addPower(1); // 每單（世界或玩家）+1
    return o;
  }
  function rollOrder(d) { if (shut(d) || K.wrnd('renlu:order', d, 0) >= C.ORDER.p * power() / C.ORDER.ref) return null; return newOrder(d); }

  // ================= 押送、交接、窗口（7.5） =================
  const moveT = (o) => (o.due - 1) * 1440 + 1200;   // 第 2 日 20:00
  const handT = (o) => o.due * 1440 + 300;          // 第 3 日 05:00 交接
  function hasKin(p) {
    const k = p.kin && P(p.kin); if (k && LIVE[k.status]) return true;
    const P0 = PPL(); for (const id in P0) if (P0[id].kin === p.pid && LIVE[P0[id].status]) return true;
    return K.wrnd('renlu:kin', p.pid, 0) < D.NPC.KIN_ALIVE;
  }
  function kidsOf(pid) { const P0 = PPL(); return Object.keys(P0).map(Number).filter((id) => P0[id].kin === pid && LIVE[P0[id].status] && N.isKid(P0[id])); }
  function take(o) {
    const d = day(), R = S().world.refugee || {}, x = X(), loose = o.loose || [];
    o.pids = o.pids.filter((pid) => { const p = P(pid); return p && (p.status === 'res' || (p.status === 'missing' && loose.includes(pid))) && N.canTarget('traffic', p).ok; });
    if (!o.pids.length) { o.stage = 'cut'; return; }
    o.pids.forEach((pid) => {
      const p = P(pid); if (p.status === 'res') { p.status = 'missing'; p.tie = true; N._t.bio(p, d, 'taken'); N._t.chron(p, 'taken', d, { cause: 'missing' }); }
      // SPEC-CHILD 3.4：父母被帶走，孩子去收留者（kin 保留），父母回來再回家
      kidsOf(pid).forEach((k) => { const q = P(k); if (!q.ref) { q.ref = true; x.kids[k] = pid; } });
      if (hasKin(p)) x.posts.push({ pid, day: d + 1 });
      if (DYN()) DYN().addPulse('duyin', { O: C.PULSE.O, P: o.buyer === 'qinglou' ? 0 : C.PULSE.P });
    });
    R.soldToday = (R.soldToday || 0) + o.pids.length; R.soldTotal = (R.soldTotal || 0) + o.pids.length;
    N._t.touch(); o.stage = 'move';
    if (S().loc === 'duyin' || S().loc === 'houxiang') K.log(tx(STR.taken, { names: names(o.pids) }), 'bad');
  }
  function handoff(o) {
    const d = day(), B = BY[o.buyer], x = X();
    o.pids.forEach((pid) => { const p = P(pid); if (!p || p.status !== 'missing') return; x.held.push({ pid, buyer: o.buyer, oid: o.id, d, until: B.win === null ? null : d + B.win }); if (o.buyer === 'qinglou') { N._t.bio(p, d, 'renqi'); N._t.chron(p, 'renqi', d); } });
    if (o.buyer === 'jipin') powerKey('cult', 2); // 10.1：祭品送達，拜裂教勢頭 +2（只記數）
    o.stage = 'done';
  }
  // 窗口結束：兵源 gone「被送往鎮西」、換骨 gone「再沒有人見過」、祭品 dead「沒有回來」（沒有墳）；九尾樓沒有窗口結束
  function fate(h) {
    const p = P(h.pid), d = day(), B = BY[h.buyer]; if (!p) return;
    p.status = h.buyer === 'jipin' ? 'dead' : 'gone';
    N._t.bio(p, d, B.gone); N._t.chron(p, B.gone, d);
    delete X().kids[h.pid]; Object.keys(X().kids).forEach((k) => { if (X().kids[k] === h.pid) delete X().kids[k]; });
    S().quests = S().quests.filter((q) => !(q.renlu === h.pid && q.status === 'open'));
    p.tie = (p.met || 0) > 0; N._t.archive(p);
  }
  function tick(t) {
    const x = X();
    x.orders.forEach((o) => {
      if (o.stage === 'gather' && t >= moveT(o)) take(o);
      if (o.stage === 'move' && t >= handT(o)) handoff(o);
    });
    x.orders = x.orders.filter((o) => o.stage === 'gather' || o.stage === 'move');
  }
  // 每日：難民棚帳、出單、窗口到期、尋人帖、揭發後的放人、勢頭傳聞
  function daily(d) {
    const s = S(); if (!s || !s.world || s.dead || !N.ensure()) return;
    const x = X(), R = s.world.refugee || (s.world.refugee = {}), np = N._t.np();
    // 7.3：npc.js 的安頓每日 floor(camp/20) 人，這裡把安頓的人數從 camp 扣掉；補入 +2、上限 120
    const st = np.stat.settled || 0; if (x.settled === null) x.settled = st;
    const c0 = R.camp === undefined ? 60 : R.camp, inf = c0 < C.CAMP.floor ? C.CAMP.inflow : 0; // DEV-14 照定案十一 17 乙：難民棚低於 60 才補
    R.camp = clamp(c0 - (st - x.settled) + inf, 0, C.CAMP.cap); x.settled = st;
    R.inTotal = (R.inTotal || 0) + inf; R.soldYday = R.soldToday || 0; R.soldToday = 0;
    tick(s.t);
    x.held = x.held.filter((h) => { const p = P(h.pid); if (!p || p.status !== 'missing') return false; if (h.until !== null && d > h.until) { fate(h); return false; } return true; });
    x.posts = x.posts.filter((r) => { if (r.day > d) return true; post(r.pid, d); return false; });
    x.frees = x.frees.filter((r) => { if (r.day > d) return true; release(r); return false; });
    Object.keys(x.hide).forEach((k) => { if (x.hide[k] < d) delete x.hide[k]; });
    rollOrder(d);
    if (power() >= C.RUMOR && ['duyin', 'houxiang'].includes(s.loc)) K.log(STR.rumor, 'bad');
  }

  // ================= 尋人帖（7.5） =================
  function post(pid, d) {
    const p = P(pid), s = S(); if (!p || p.status !== 'missing' || s.quests.some((q) => q.renlu === pid) || s.quests.filter((q) => q.renlu && q.status === 'open').length >= C.POST.max) return; // 板上同時最多 4 張，不擠掉一般委託
    s.quests.push({ id: 'rl' + pid, town: 'duyin', kind: 'find', extra: true, fixed: false, prog: 0, need: 1, status: 'open', g: '尋', ic: 'parcel',
      title: tx(STR.post, { name: full(p) }), where: STR.postWhere, reward: C.POST.reward, rep: 0, due: d + C.POST.days, renlu: pid });
  }
  TM.on('quest.claimed', (e) => { if (!/^rl\d+$/.test(e.id)) return; const it = C.REWARD.items[Math.floor(K.wrnd('renlu:post', +e.id.slice(2), 0) * C.REWARD.items.length)]; K.addItem({ k: it, n: 1 }); });

  // ================= 救下（9.3、9.4） =================
  // how：cut（攔截）｜pay（贖）｜talk（說服）｜window（窗口內）｜redeem（九尾樓贖身）｜expose（揭發後放人）｜raid（端窩）
  function rescue(pids, how) {
    const s = S(), d = day(), x = X(), L = LAW(), out = [];
    pids.forEach((pid) => {
      const p = P(pid); if (!p || p.status !== 'missing' || !N.canTarget('rescue', p).ok) return;
      N._t.makeRoom(p.town); // 鎮上滿額：救回的人回來住，潛在人口裡少一個（同外來的人搬進滿額的鎮）
      p.status = 'res'; N._t.bio(p, d, 'rescued'); N._t.chron(p, 'rescued', d);
      x.held = x.held.filter((h) => h.pid !== pid);
      x.orders.forEach((o) => { o.pids = o.pids.filter((y) => y !== pid); });
      x.posts = x.posts.filter((r) => r.pid !== pid);
      Object.keys(x.kids).forEach((k) => { if (x.kids[k] === pid) { const q = P(+k); if (q) q.ref = false; delete x.kids[k]; } });
      s.quests.forEach((q) => { if (q.renlu === pid && q.status === 'active') { q.status = 'done'; q.due = null; } });
      s.quests = s.quests.filter((q) => !(q.renlu === pid && q.status === 'open'));
      if (L) L.act('rescue_sold', { seen: true, loc: p.town });
      const fp = FV() && FV().placeOf(p.town); if (fp) FV().add(fp, C.REWARD.favor, 'renlu_rescue');
      if (hasKin(p)) { // 親屬謝禮：5–15 兩或一件家當
        if (K.wrnd('renlu:gift', pid, d) < C.REWARD.kinItem) { const it = C.REWARD.items[Math.floor(K.wrnd('renlu:gift', pid, d + 1) * C.REWARD.items.length)]; K.addItem({ k: it, n: 1 }); K.log(tx(STR.kinItem, { name: full(p), item: D.ITEMS[it].name }), 'good'); }
        else { const n = C.REWARD.kin[0] + Math.floor(K.wrnd('renlu:gift', pid, d + 2) * (C.REWARD.kin[1] - C.REWARD.kin[0] + 1)); s.silver += n; K.log(tx(STR.kinGift, { name: full(p), n }), 'good'); }
      }
      out.push(pid);
    });
    if (!out.length) return out;
    N._t.touch();
    s.renlu = s.renlu || {}; s.renlu.rescued = (s.renlu.rescued || 0) + out.length;
    x.bounty.push(out.length);
    worked();
    K.log(tx(STR.saved, { names: names(out) }), 'good');
    return out;
  }
  // 破曉軍令「查人路」：攔下或救下一批就算做了
  function worked() { const R = RT(); if (!R || !R.myJobs) return; R.myJobs().forEach((j) => { if (j.kind === 'mil' && j.op === 'renlu' && !j.worked) j.worked = 1; }); }
  function hunted() { const s = S(); s.hostility = s.hostility || {}; s.hostility.jiuyou = clamp((s.hostility.jiuyou || 0) + C.CUT.hunt, 0, 100); K.log(STR.hunt, 'bad'); }
  function page(n) { K.addItem({ k: 'ledger_page', n }); }

  // ================= 盯梢、攔截（9.2、9.3） =================
  const SITES = () => window.SHL_SITES;
  function nodeOf(pt) { if (D.NODES[pt]) return pt; const I = SITES() && SITES().INFO; if (!I) return null; return Object.keys(I).find((id) => I[id].pt === pt) || null; }
  const onRoute = (o, loc) => o.route.some((r) => nodeOf(r) === loc);
  const WATCH = () => ['duyin', 'houxiang', nodeOf('GD-49')];
  const nightKey = () => K.dayOf(S().t - 300);
  function live() { return X().orders.filter((o) => o.stage === 'gather' || o.stage === 'move'); }
  function cutable() { const t = S().t, loc = S().loc; return live().filter((o) => o.stage === 'move' && t >= moveT(o) && t < handT(o) && onRoute(o, loc)); }
  function watchP() { const W = C.WATCH; return clamp(W.a + W.kShen * (K.attrVal('shen') - 10) + W.kShan * K.profLv('shan'), W.lo, W.hi); }
  function talkP() { const T = D.LAW.CHECK.talk; return clamp(T.a + T.kShuo * K.profLv('shuo') + T.kKou * (K.attrVal('kou') - 10) + C.CUT.talk, T.lo, T.hi); }
  const routeTxt = (o) => o.route.map((r) => (D.NODES[nodeOf(r)] || {}).name || r).join('→') + '→' + BY[o.buyer].name;
  function knownTxt() {
    const x = X(), L = live().filter((o) => (x.clue[o.id] || 0) >= 1);
    if (!L.length) return STR.none;
    return L.map((o) => tx(STR.known, { stage: STR.stage[o.stage], buyer: BY[o.buyer].name }) + ((x.clue[o.id] || 0) >= 2 ? tx(STR.route, { day: o.due, route: routeTxt(o) }) : '')).join('\n');
  }
  const O = (k, label, note, off) => ({ k, label, note: note || '', off: !!off });
  function open(title, text, opts, extra) {
    const s = S();
    s.event = Object.assign({ id: 'renlu', ext: 'renlu', dest: s.loc, result: null, dyn: { title, text, opts } }, extra || {});
    s.scene = 'event'; s.townTab = null; s.street = null; s.say = null;
    return s.event;
  }
  function panelOpts() {
    const s = S(), o = [];
    cutable().forEach((r) => o.push(O('cut:' + r.id, STR.cut, BY[r.buyer].name + '・' + r.pids.length + ' 人')));
    // 渡陰關：關下酒肆打聽、守關營房（開點前在關樓）贖兵源的人——放在人路面板，不擠進那兩棟的「動靜」
    if (s.loc === 'duyin') {
      o.push(O('ask', STR.ask, tx(STR.askNote, { n: C.ASK.cost }), s.silver < C.ASK.cost));
      X().held.filter((h) => h.buyer === 'bing').forEach((h) => { const p = P(h.pid); if (p) o.push(O('bing:' + h.pid, tx(STR.bingRedeem, { name: full(p) }), tx(STR.bingNote, { n: C.WINDOW.bingRansom }), s.silver < C.WINDOW.bingRansom)); });
    }
    if (WATCH().includes(s.loc)) o.push(O('watch', STR.watch, night() ? tx(STR.watchNote, { p: pct(watchP()) }) : STR.watchDay, !night() || X().watchN === nightKey()));
    o.push(O('leave', STR.leave, STR.leaveNote));
    return o;
  }
  function panel() { const s = S(); if (s.dead || s.combat) return false; open(tx(STR.title, { at: D.NODES[s.loc].name }), STR.text + '\n' + knownTxt(), panelOpts()); return true; }
  const res = (ev, t, cls) => { ev.result = t; ev.dyn.opts = []; K.log(t, cls === undefined ? '' : cls); };
  function watch(ev) {
    const s = S(), x = X(), W = C.WATCH;
    if (!night() || x.watchN === nightKey() || !WATCH().includes(s.loc)) return;
    x.watchN = nightKey(); K.passTime(W.h, { exposure: s.scene === 'event' && D.NODES[s.loc].kind === 'town' ? 'town' : 'outdoor' }); if (s.dead) return;
    if (u('spot') < W.spot) { ev.dyn.text = STR.spotted; ev.dyn.opts = [O('spot', STR.fight, STR.fightNote), O('leave', STR.run, STR.runNote)]; return; }
    const L = live(); if (!L.length) return res(ev, STR.watchNone);
    if (u('watch') >= watchP()) return res(ev, STR.watchMiss);
    const o = L[0]; x.clue[o.id] = (x.clue[o.id] || 0) + 2;
    const here = o.stage === 'gather' ? o.pids.filter((pid) => { const p = P(pid); return p && p.status === 'res'; }) : [];
    ev.dyn.text = tx(STR.watchOk, { names: names(o.pids), day: o.due, route: routeTxt(o) }); K.log(ev.dyn.text);
    ev.dyn.opts = here.filter((pid) => N.canTarget('renlu_warn', pid).ok).map((pid) => O('warn:' + o.id + ':' + pid, tx(STR.warn, { name: full(P(pid)) }), STR.warnNote)).concat([O('leave', STR.leave, STR.leaveNote)]);
  }
  // 提醒：他去救苦棚躲（10 日內不上名單），單的人數 −1。輕善；關外難民營好感 +1
  function warn(oid, pid) {
    const o = X().orders.find((y) => y.id === oid), p = P(pid); if (!o || o.stage !== 'gather' || !o.pids.includes(pid) || !p || !N.canTarget('renlu_warn', p).ok) return null;
    o.pids = o.pids.filter((y) => y !== pid); X().hide[pid] = day() + 10;
    const L = LAW(); if (L) L.act('alms', { seen: true });
    if (FV()) FV().add('gd49', 1, 'renlu_warn');
    return tx(STR.warned, { name: full(p) });
  }
  function cutMenu(ev, oid) {
    const o = cutable().find((y) => y.id === oid); if (!o) return res(ev, STR.let);
    const n = o.pids.length, foes = C.ORDER.foes.concat(BY[o.buyer].extra || []), cost = Math.round(BY[o.buyer].P * n * C.CUT.ransom);
    ev.oid = oid; ev.dyn.text = tx(STR.cutText, { names: names(o.pids) });
    ev.dyn.opts = [O('c_fight', STR.cFight, tx(STR.cFightNote, { n: foes.length })), O('c_pay', STR.cPay, tx(STR.cPayNote, { n: cost }), S().silver < cost)];
    if (o.buyer === 'bing') ev.dyn.opts.push(O('c_talk', STR.cTalk, tx(STR.cTalkNote, { p: pct(talkP()) }), !!o.talked));
    ev.dyn.opts.push(O('c_follow', STR.cFollow, STR.cFollowNote), O('leave', STR.leave, STR.leaveNote));
  }
  // 攔下一單：人回家；九幽殿勢頭 −3；白虎軍兵攔兵源單聲望 −2
  function cutDone(o, how) {
    const out = rescue(o.pids.slice(), how); o.stage = 'cut'; X().orders = X().orders.filter((y) => y !== o);
    if (DYN() && out.length) DYN().addPulse('duyin', { O: -C.PULSE.O * out.length, P: o.buyer === 'qinglou' ? 0 : -C.PULSE.P * out.length }); // 押送那一夜就攔下：帶走時扣的偏移還回去
    addPower(C.CUT.power);
    const R = RT(); if (o.buyer === 'bing' && R && R.mil && R.mil.inService('warlord')) { K.addRep('warlord', C.CUT.warlordRep); K.log(STR.warlordMad, 'bad'); }
    return out;
  }
  function choose(k, ev) {
    const s = S();
    if (k === 'leave') return res(ev, STR.let);
    if (k === 'watch') return watch(ev);
    if (k === 'ask') { const t = ask(); if (t !== null) { ev.dyn.text = t; ev.dyn.opts = panelOpts(); } return; }
    if (k === 'spot') { s.event = null; return K.startCombat(C.ORDER.foes.slice(), { type: 'event', ext: 'renlu', act: 'spot', node: s.loc, then: s.loc }); }
    const [a, b, c] = k.split(':');
    if (a === 'warn') { const t = warn(b, +c); if (t) { K.log(t, 'good'); ev.dyn.opts = ev.dyn.opts.filter((x) => x.k !== k); ev.dyn.text = t; } return; }
    if (a === 'cut') return cutMenu(ev, b);
    if (a === 'bing') { const h = X().held.find((y) => y.pid === +b && y.buyer === 'bing'), p = h && P(h.pid); if (!p || s.loc !== 'duyin' || s.silver < C.WINDOW.bingRansom) return; s.silver -= C.WINDOW.bingRansom; rescue([h.pid], 'window'); ev.dyn.text = tx(STR.bingDone, { name: full(p) }); ev.dyn.opts = panelOpts(); return; }
    const o = cutable().find((y) => y.id === ev.oid); if (!o) return res(ev, STR.let);
    if (k === 'c_fight') { s.event = null; return K.startCombat(C.ORDER.foes.concat(BY[o.buyer].extra || []), { type: 'event', ext: 'renlu', act: 'cut', oid: o.id, node: s.loc, then: s.loc }); }
    if (k === 'c_pay') { const cost = Math.round(BY[o.buyer].P * o.pids.length * C.CUT.ransom); if (s.silver < cost) return; s.silver -= cost; const nm = names(o.pids); cutDone(o, 'pay'); ev.result = tx(STR.saved, { names: nm }); ev.dyn.opts = []; return; }
    if (k === 'c_talk') { if (o.buyer !== 'bing' || o.talked) return; o.talked = true; if (u('talk') < talkP()) { const nm = names(o.pids); cutDone(o, 'talk'); ev.result = tx(STR.saved, { names: nm }); ev.dyn.opts = []; return; } ev.dyn.text = STR.cTalkFail; return cutMenu(ev, o.id); }
    if (k === 'c_follow') { if (o.followed) return; o.followed = true; page(2); worked(); return res(ev, STR.followed, ''); }
  }
  function combatEnd(ctx, how) {
    const s = S(), x = X();
    if (how === 'win' && ctx.act === 'cut') { const o = x.orders.find((y) => y.id === ctx.oid); K.enterNode(ctx.node); if (o) { cutDone(o, 'cut'); page(1); hunted(); } return; }
    if (how === 'win' && ctx.act === 'spot') { K.enterNode(ctx.node); page(1); return; }
    if (how === 'win' && ctx.act === 'storm') { K.enterNode(ctx.node); x.huangu = true; const L = x.held.filter((h) => h.buyer === 'huangu').map((h) => h.pid); rescue(L, 'window'); K.log(STR.stormDone, 'good'); return; }
    if (how === 'win' && ctx.act === 'raid') {
      if (ctx.wave + 1 < C.RAID.waves.length) { K.log(tx(STR.raidWave, { n: ctx.wave + 2 })); return K.startCombat(C.RAID.waves[ctx.wave + 1].slice(), Object.assign({}, ctx, { wave: ctx.wave + 1 })); }
      K.enterNode(ctx.node); return raidDone();
    }
    if (ctx.act === 'raid') K.log(STR.raidLost, 'bad');
    if (!s.dead) K.enterNode(ctx.node);
  }

  // ================= 揭發與端窩（9.5、9.6） =================
  function expose(bid) {
    const s = S(), x = X(), d = day(), E = C.EXPOSE, L = LAW();
    if (!E.at.includes(bid) || !K.countItem('ledger_page')) return null;
    K.removeItem('ledger_page', 1);
    if (L) L.act('expose_trader', { seen: true });
    s.silver += E.silver; addPower(E.power);
    if (FV()) FV().add('duyin', E.favor, 'renlu_expose');
    if (EVIL()) EVIL().leak('jiuyou');
    x.pages++; x.exposed = x.exposed.filter((t) => d - t < E.twice).concat(d);
    // 交破曉：3 日後白虎軍放兵源的人、九尾樓交出近 30 日的人；交鴉衛：九尾樓那一頭；鎮衙：只照 9.5
    if (bid === 'dy_board') x.frees.push({ day: d + E.delay, bing: true, qing: true });
    if (bid === 'yc_nest') x.frees.push({ day: d + E.delay, qing: true });
    if (bid !== 'hy_board') x.cold = true; // 九尾樓對你冷淡（SPEC-QL 再細分）
    let t = tx(STR.exposed, { n: E.silver });
    if (x.pages >= 3 && !x.cut3) { x.cut3 = true; x.shutUntil = Math.max(x.shutUntil, d + E.shut3); t += STR.expose3; TM.emit('renlu.exposed', { pages: x.pages }); } // DEV-14：玩家在人路上時，白虎軍切割、補辦通緝
    if (x.raid !== 'ready' && (x.pages - x.raidBase >= E.raid || x.exposed.length >= 2)) { x.raid = 'ready'; t += STR.exposeRaid; }
    K.log(t, 'good');
    return t;
  }
  function release(r) {
    const d = day(), L = X().held.filter((h) => (r.bing && h.buyer === 'bing') || (r.qing && h.buyer === 'qinglou' && d - h.d <= BY.qinglou.ransomDay + C.EXPOSE.delay)).map((h) => h.pid);
    if (!L.length) return;
    K.log(tx(STR.released, { names: names(L) }), 'good');
    rescue(L, 'expose');
  }
  function raidDone() {
    const s = S(), x = X(), d = day(), R = C.RAID;
    x.shutUntil = Math.max(x.shutUntil, d + R.shut); addPower(R.power - power());
    const L = x.held.filter((h) => h.until !== null || d - h.d <= BY.qinglou.ransomDay).map((h) => h.pid);
    x.orders.forEach((o) => { if (o.stage === 'move') L.push(...o.pids); o.stage = 'cut'; }); x.orders = [];
    rescue(L, 'raid');
    const Lw = LAW(); if (Lw) Lw.act('rescue_sold', { seen: true });
    s.silver += R.silver; K.addRep('dawn', R.rep); if (FV()) FV().add('duyin', R.favor, 'renlu_raid');
    if (EVIL()) { EVIL().addPower('heishui', R.black); EVIL().leak('jiuyou'); }
    x.raid = 'done'; x.raidBase = x.pages; x.exposed = [];
    TM.emit('renlu.raid', {}); // DEV-14：玩家是掌帳、分櫃時帳本被抄
    K.log(tx(STR.raidWon, { n: R.silver, r: R.rep }), 'good');
  }

  // ================= 建築的動靜（DYN.bldActs）：打聽、回報、揭發、端窩、窗口內救人、九尾樓贖身 =================
  const bidOf = (name) => Object.keys(D.BUILDINGS).find((b) => D.BUILDINGS[b].place === 'houxiang' && D.BUILDINGS[b].name === name);
  const YH = bidOf('牙行'), HG = bidOf('換骨暗診'), QL = bidOf('九尾樓'); // DEV-14：九尾樓開棟後，贖身與樓裡的名冊改在樓裡辦（js/evil_jy.js）
  const redeemCost = (h) => (day() - h.d < BY.qinglou.ransomDay ? BY.qinglou.ransom[0] : BY.qinglou.ransom[1]);
  function ask() {
    const s = S(), A = C.ASK; if (s.silver < A.cost) return null;
    s.silver -= A.cost; K.passTime(A.h, { exposure: 'town' }); if (s.dead) return '';
    const o = live().find((y) => (X().clue[y.id] || 0) < 1) || live()[0];
    if (!o) { K.log(STR.askNone); return STR.askNone; }
    X().clue[o.id] = Math.max(1, (X().clue[o.id] || 0) + 1);
    const t = tx(STR.askGot, { buyer: BY[o.buyer].name }); K.log(t); return t;
  }
  function report() {
    const s = S(), x = X(), n = x.bounty.reduce((a, b) => a + b, 0); if (!n) return null;
    const r = x.bounty.reduce((a, b) => a + Math.min(b, C.REWARD.repMax), 0) * C.REWARD.rep, sv = n * C.REWARD.silver;
    s.silver += sv; K.addRep('dawn', r); x.bounty = [];
    const t = tx(STR.reported, { n: sv, r }); K.log(t, 'good'); return t;
  }
  function bldActs(bid) {
    const s = S(); if (!s || !s.world || !N.ensure()) return [];
    const x = X(), out = [], A = STR;
    if (bid === 'dy_board') {
      const n = x.bounty.reduce((a, b) => a + b, 0);
      if (n) out.push({ k: 'rl_report', label: A.report, note: tx(A.reportNote, { n, s: C.REWARD.silver }), off: false, run: report });
      if (x.raid === 'ready') out.push({ k: 'rl_raid', label: A.raid, note: A.raidNote, off: false, run: () => { s.event = null; K.startCombat(C.RAID.waves[0].slice(), { type: 'event', ext: 'renlu', act: 'raid', wave: 0, node: s.loc, then: s.loc }); return ''; } });
    }
    if (C.EXPOSE.at.includes(bid) && K.countItem('ledger_page')) out.push({ k: 'rl_expose', label: A.expose, note: A.exposeNote, off: false, run: () => expose(bid) });
    if (bid === YH && !QL) x.held.filter((h) => h.buyer === 'qinglou').forEach((h) => { const p = P(h.pid), c = redeemCost(h); if (p && N.canTarget('renlu_redeem', p).ok) out.push({ k: 'rl_redeem:' + h.pid, label: tx(A.redeem, { name: full(p) }), note: tx(A.redeemNote, { n: c }), off: s.silver < c, run: () => { s.silver -= c; rescue([h.pid], 'redeem'); return tx(A.redeemed, { n: c, name: full(p) }); } }); });
    if (bid === HG && x.held.some((h) => h.buyer === 'huangu')) out.push({ k: 'rl_storm', label: A.storm, note: A.stormNote, off: false, run: () => { s.event = null; K.startCombat(C.WINDOW.huanguFoes.slice(), { type: 'event', ext: 'renlu', act: 'storm', node: s.loc, then: s.loc }); return ''; } });
    return out;
  }
  function roster() { return X().held.filter((h) => h.buyer === 'qinglou').map((h) => h.pid); }
  if (DYN() && DYN().bldActs) {
    DYN().bldActs.push(bldActs);
    DYN().bldTexts.push((bid) => { if (bid !== YH || QL || !S().world || !N.ensure()) return ''; const L = roster(); return L.length ? tx(STR.roster, { names: names(L) }) : ''; });
  }

  // ================= 每次 commit：時間到了推階段；祭窟最深處救人 =================
  function deepest(id) { const g = D.DUNGEONS && D.DUNGEONS[id], Z = g && D.DUN_SIZE && D.DUN_SIZE[g.size]; return Z ? Z.core + (g.deep !== undefined ? g.deep : Z.deep) : 0; }
  function after() {
    const s = S(); if (!s || !s.world || !s.world.renlu || s.dead) return;
    tick(s.t);
    const r = s.loc === 'jiku' && s.dun && s.dun.jiku;
    if (r && r.at && r.at.f + 1 >= deepest('jiku')) { const L = X().held.filter((h) => h.buyer === 'jipin').map((h) => h.pid); if (L.length) { K.log(STR.jiku, 'good'); rescue(L, 'window'); powerKey('cult', C.WINDOW.cultPower); } }
  }
  TM.on('time.slice', (e) => { const s = S(); if (s && s.world && s.world.renlu && !s.dead) tick(e.t1); });
  TM.on('time.newDay', (e) => daily(e.day));
  K.ext('renlu', { choose, done: (ev) => K.enterNode(ev.dest), combatEnd, after });

  // ================= 畫面 =================
  const btn = () => '<button class="btn gold" style="height:26px" data-a="renlu" data-v="panel" data-testid="renlu-panel" title="' + esc(STR.panelNote) + '">' + STR.panel + '</button>';
  const here = (loc) => loc === 'duyin' || loc === 'houxiang' || WATCH().includes(loc) || cutable().length > 0;
  function townHtml(st) { if (st.townTab || st.scene !== 'town' || !st.world || !here(st.loc)) return ''; return '<div style="position:absolute;right:96px;top:66px;z-index:5" data-testid="renlu-acts">' + btn() + '</div>'; }
  function wildHtml(st) { if (st.scene !== 'wild' || !st.world || !here(st.loc)) return ''; return '<div style="position:absolute;right:6px;top:36px;z-index:5" data-testid="renlu-acts">' + btn() + '</div>'; }
  function uiAct(v) { const r = v === 'panel' && panel(); if (r) K.commit(); else K.emit(); return r; }

  return {
    C, X, live, cutable, cutDone, newOrder, rollOrder, daily, tick, take, handoff, fate, rescue, warn, expose, release, raidDone, ask, report, bldActs, roster, eligible, residents, fill,
    renqi: (pid) => X().held.some((h) => h.pid === pid && h.buyer === 'qinglou'), power, panel, choose, combatEnd, after, townHtml, wildHtml, uiAct, nodeOf, moveT, handT, watchP, talkP,
  };
})();
