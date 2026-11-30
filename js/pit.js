/* 《山海錄》鬥坑（DEV-ARENA-b；依據 docs/specs/SPEC-ARENA.md 6.1–6.6、6.10、第 7 節的觀戰與收屍；Q1–Q8 定案全取甲）
 * 資料在 js/pit_data.js；畫面在 js/ui_pit.js（overlay 'pit'）。對外只有一個入口：SHL_PIT.open()（骰坊面板「下樓・鬥坑」呼叫；能不能進由它判斷並寫理由）。
 * 死鬥＝一般戰鬥＋ctx.noRetreat，出口走 game.js 的 EXT（ext: 'pit'），不碰戰鬥內部；玩家死了照永久死亡，死因由 LAW.deathCause 換成「死於鬥坑」。
 * 世界的場次（每晚 20:00 補人與退休、22:00 夜場、大場 23:00、冬第 25 日 23:00 鬥王夜）在每次 commit 時照時間補算（EXT.after）；
 *   勝負一律世界擲骰 wrnd('pit-' + 場 id, 日, 0)，不吃 S.rng。玩家自己的那一場照一般戰鬥用 S.rng。
 * 鬥坑從玩家第一次走進來（open）才開始記（建 S.pit、排名冊）；沒進過鬥坑的局完全不受影響。
 * 鬥士＝渡陰關 20 歲以上的居民（SHL_NPC.pickable('arena')，16–17 歲一律不收；名冊另外再篩 minAge），寫進存檔（tie），
 *   死了走 SHL_NPC.kill（死因 pit，不進窯外墳場）。名冊是 S.pit.dy.roster（人記錄的編碼不收自訂欄，所以旗標記在這裡）。
 * 存檔 S.pit.dy：{ oath, roster:[{ pid, s, w, k, eq:{ b, r, sign }, why }], rank:[pid…, 0＝你], me:{ w, k, streak, best, score, last, title },
 *   hist:[[日, 場 id, 甲, 乙, 誰贏]]（最近 20 場）, fought（打過的那一晚）, upto（補算到的時刻）, king（坑王 pid；0＝你；null）,
 *   seen:{ pid: 1 }（觀戰看過的）, bodies:{ d, list }（今晚沒收的屍）, fin（鬥王夜你的進度）, old:[退下名冊的 pid], fix: null（6.9 之後用） } */
'use strict';

window.SHL_PIT = (function () {
  const G = window.SHL, D = window.SHL_DATA, TM = window.SHL_TIME, N = window.SHL_NPC;
  if (!G || !D.PITS || !N || !D.NODES.houxiang) return null;
  const K = G._k, P = D.PITS.dy, STR = D.PIT_STR;
  const S = () => K.S;
  const FM = () => window.SHL_FAME, LAW = () => window.SHL_LAW;
  const tx = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v && v[k] !== undefined ? v[k] : m));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const LIVE = { on: 1, acting: 1, res: 1 };
  const person = (pid) => (S().world && S().world.people && S().world.people[pid]) || null;
  const alive = (pid) => { const p = person(pid); return !!p && !!LIVE[p.status]; };
  const nameOf = (pid) => { const p = person(pid); return p ? p.sur + p.given : '?'; };
  const beastName = (id) => D.ENEMIES[id].name;
  const who = (x) => (x === 0 ? STR.you : typeof x === 'number' ? nameOf(x) : beastName(x));
  const night = (t) => K.dayOf((t === undefined ? S().t : t) - 300);   // 20:00 到隔天 05:00 算同一晚（開門那天的日序）
  const at = (d, m) => (d - 1) * 1440 + m;
  const near = () => ['houxiang', 'duyin'].includes(S().loc);          // 人在渡陰關才看得到坑裡的日誌
  const X = () => (S() && S().pit && S().pit.dy) || null;
  const entry = (pid) => X().roster.find((r) => r.pid === pid) || null;
  const winP = (sa, sb) => Math.pow(1.5, sa) / (Math.pow(1.5, sa) + Math.pow(1.5, sb));
  const tierS = (s) => clamp(Math.floor(s), 1, P.sMax);

  // ================= 名冊 =================
  function setFame(r) { const F = FM(); if (!F) return; const want = 5 * r.s + 2 * r.w, cur = F.npcFame(r.pid)[0]; if (want !== cur) F.add('wu', want - cur, { npc: r.pid }); }
  // 7.6 鬥士身上的兵器：強度 ≥ 4 一半良品、≥ 7 兩成稀有；作者 50% 鐵匠現任、30% 古匠、其餘無名
  function weapon(pid, s, d) {
    const u = (i) => K.wrnd('pit-eq', d, pid * 8 + i), Q = P.eq;
    const b = Q.bases[Math.floor(u(0) * Q.bases.length)];
    const r = s >= Q.rare[0] && u(1) < Q.rare[1] ? 'rare' : s >= Q.blue[0] && u(1) < Q.blue[1] ? 'blue' : 'white';
    let sign = null, a = u(2);
    const kind = Q.author.find(([, w]) => (a -= w) < 0); const k = kind ? kind[0] : 'none';
    if (k === 'smith') {
      const bid = u(3) < 0.5 ? 'hy_smith' : 'dy_smith', ws = (D.FAME && D.FAME.SHOP_WS[bid]) || null, h = N.holderOf(D.BUILDINGS[bid].npc);
      if (h) sign = { ws, by: h.pid, an: h.sur + h.given };
    } else if (k === 'ancient') sign = { as: Math.floor(u(4) * ((D.FAME && D.FAME.ANCIENT_N) || 4096)) };
    return { b, r, sign };
  }
  // 從渡陰關 20–44 歲的居民找一位自願的人（逃兵、流民優先）：先找已經在世上的，沒有再從 latent 實體化（最多試 6 次）
  function recruit(s, d) {
    const x = X(), taken = new Set(x.roster.map((r) => r.pid)), dd = K.dayOf(S().t);
    const ok = (p) => p && p.status === 'res' && p.town === 'duyin' && !p.seat && !taken.has(p.pid) && !x.old.includes(p.pid) && N.ageOf(p, dd) >= P.minAge && N.ageOf(p, dd) < P.retire.age && N.pickable('arena', [p]).length > 0;
    const P0 = S().world.people, all = Object.keys(P0).map((k) => P0[k]).filter(ok), pref = all.filter((p) => P.smell.includes(p.smell)), list = pref.length ? pref : all;
    let p = list.length ? list[Math.floor(K.wrnd('pit-new', d, x.roster.length) * list.length)] : null;
    for (let i = 0; !p && i < 6; i++) { const q = N._t.materialize('duyin'); if (!q) break; if (ok(q)) p = q; }
    if (!p) return null;
    p.tie = true; N._t.touch();
    const keys = Object.keys(STR.why), r = { pid: p.pid, s, w: 0, k: 0, eq: weapon(p.pid, s, d), why: keys[Math.floor(K.wrnd('pit-why', d, p.pid) * keys.length)] };
    x.roster.push(r); x.rank.push(p.pid); setFame(r);
    return r;
  }
  function ensure() {
    if (!S()) return null;
    if (X()) return X();
    N.ensure();
    S().pit = { dy: { oath: null, roster: [], rank: [], me: { w: 0, k: 0, streak: 0, best: 0, score: 0, last: null, title: null }, hist: [], fought: null, upto: S().t, king: null, seen: {}, bodies: { d: 0, list: [] }, fin: null, old: [], fix: null } };
    const d = K.dayOf(S().t);
    P.sStart.forEach((s) => recruit(s, d));
    X().rank.sort((a, b) => entry(b).s - entry(a).s);
    return X();
  }
  function drop(pid) { const x = X(); x.roster = x.roster.filter((r) => r.pid !== pid); x.rank = x.rank.filter((q) => q !== pid); if (x.king === pid) x.king = null; }
  // 鬥士死在坑裡：走 SHL_NPC.kill（世間誌寫「死在鬥坑」；渡陰關不在窯外墳場的名單）
  function fall(pid, by) {
    const x = X(); N.kill(pid, { cause: 'pit', by });
    drop(pid);
    if (x.bodies.d !== night()) x.bodies = { d: night(), list: [] };
    x.bodies.list.push(pid);
    TM.emit('pit.death', { pid, by });
  }
  function won(r, kind) { r.w++; if (kind === 'man') r.k++; r.s = Math.min(P.sMax, r.s + P.grow[kind === 'man' ? 'man' : 'beast']); setFame(r); }
  function hist(d, id, a, b, w) { const x = X(); x.hist.push([d, id, a, b, w]); if (x.hist.length > 20) x.hist.shift(); TM.emit('pit.bout', { bout: id, a, b, win: w, day: d }); }

  // ================= 世界的場次（NPC 對 NPC、NPC 對獸） =================
  const busy = () => { const c = S().combat; return c && c.ctx && c.ctx.ext === 'pit' ? c.ctx.foePid : null; };
  function pickF(d, tag, excl) {
    const L = X().roster.filter((r) => !excl.includes(r.pid) && r.pid !== busy() && alive(r.pid));
    return L.length ? L[Math.floor(K.wrnd('pit-pick-' + tag, d, 0) * L.length)] : null;
  }
  // 獸場一律排成鬥士比野獸強 1–2（6.3）；大獸只在大場
  function beastFor(s) { const L = P.beasts.filter((b) => !b[2] && b[1] <= s - 1); return L.length ? L[L.length - 1] : P.beasts[0]; }
  function beastBout(d, id, r, B, log) {
    const win = K.wrnd('pit-' + id, d, 0) >= P.beastLose, nm = nameOf(r.pid); // 獸場照 6.4 手算的輸率（強度公式會讓渡陰一年死七十多人，見回報）
    hist(d, id, r.pid, B[0], win ? r.pid : B[0]);
    if (win) won(r, 'beast'); else fall(r.pid, 'pit');
    if (log && near()) K.log(win ? tx(STR.nightBout, { a: nm, b: beastName(B[0]), w: nm }) : tx(STR.nightDie, { a: nm, b: beastName(B[0]) }), win ? '' : 'bad');
  }
  function manBout(d, id, a, b, log) {
    const x = X(), ra = entry(a), rb = entry(b), aw = K.wrnd('pit-' + id, d, 0) < winP(ra.s, rb.s), W = aw ? ra : rb, L = aw ? rb : ra;
    hist(d, id, a, b, W.pid);
    const iw = x.rank.indexOf(W.pid), il = x.rank.indexOf(L.pid);
    if (il >= 0 && il < iw) { x.rank[il] = W.pid; x.rank.splice(iw, 1); }   // 贏了排名比你高的，換到他的位子
    won(W, 'man'); fall(L.pid, 'pit');
    if (log && near()) K.log(tx(STR.bigBout, { a: nameOf(a), b: nameOf(b), w: nameOf(W.pid) }), 'bad');
    return W.pid;
  }
  // 20:00：補人、退休、清掉不在世上的（被別的系統弄死、搬走的）
  function nightStart(d) {
    const x = X(), today = K.dayOf(S().t);
    x.roster.slice().forEach((r) => {
      const p = person(r.pid);
      if (!alive(r.pid)) return drop(r.pid);
      if (r.w >= P.retire.wins || N.ageOf(p, today) >= P.retire.age) { drop(r.pid); x.old.push(r.pid); if (x.old.length > 50) x.old.shift(); if (near()) K.log(tx(STR.retire, { name: nameOf(r.pid) })); }
    });
    for (let i = 0; x.roster.length < P.roster && i < P.roster; i++) {
      const r = recruit(P.sNew[0] + Math.floor(K.wrnd('pit-news', d, i) * (P.sNew[1] - P.sNew[0] + 1)), d);
      if (!r) break;
      if (near()) K.log(tx(STR.recruit, { name: nameOf(r.pid) }));
    }
    if (x.king !== null && x.king !== 0 && !alive(x.king)) x.king = null;
  }
  function nightly(d) { const r = pickF(d, 'n', []); if (r) beastBout(d, 'n' + d, r, beastFor(r.s), true); }
  function big(d) {
    const x = X(), top = x.rank.filter((q) => q !== 0 && q !== busy()).slice(0, 4), me = x.bigMe && x.bigMe.d === d ? x.bigMe : null;
    if (x.king === 0 && !me && top.length >= 2) { x.king = null; x.me.title = null; K.log(STR.lostKing, 'bad'); } // 坑王要打人對人那一場（DEV-ARENA-c）
    const used = [];
    if (me) used.push(me.a, me.b);   // 你挑了人對人那一場、已經打過（DEV-ARENA-c）：那兩位不再排獸場
    else if (top.length >= 2) {
      const i = Math.floor(K.wrnd('pit-big', d, 0) * top.length); let j = Math.floor(K.wrnd('pit-big', d, 1) * (top.length - 1)); if (j >= i) j++;
      used.push(top[i], top[j]); manBout(d, 'b' + d + '-0', top[i], top[j], true);
    }
    const r1 = pickF(d, 'b1', used); if (r1) { used.push(r1.pid); beastBout(d, 'b' + d + '-1', r1, beastFor(r1.s), true); }
    const L = X().roster.filter((r) => !used.includes(r.pid) && r.pid !== busy() && alive(r.pid)).sort((a, b) => b.s - a.s);
    const bb = P.beasts.filter((b) => b[1] >= 5);
    if (L.length) beastBout(d, 'b' + d + '-2', L[0], bb[Math.floor(K.wrnd('pit-bb', d, 0) * bb.length)], true);
  }
  const finalsDay = (d) => TM.seasonOf(at(d, 0)) === P.finals.season && TM.dayOfSeason(at(d, 0)) === P.finals.day;
  const bigDay = (d) => P.big.days.includes(TM.dayOfSeason(at(d, 0)));
  function crown(pid) { const x = X(); x.king = pid; if (pid !== 0 && x.me.title === 'king') x.me.title = null; K.log(pid === 0 ? STR.youKing : tx(STR.finalsWin, { name: nameOf(pid) }), pid === 0 ? 'good' : ''); }
  function finals(d) {
    const x = X(), f = x.fin && x.fin.day === d ? x.fin : null;
    if (f && f.stage === 2) return;
    if (f && f.stage === 1) { if (alive(f.opp)) crown(f.opp); return; }   // 你打完四強沒下決賽：對面不戰而勝
    const top = x.rank.filter((q) => q !== 0 && q !== busy() && alive(q)).slice(0, P.finals.top);  // 你在前四卻沒來：棄權，往下遞補
    if (top.length < 2) return;
    const w1 = top.length >= 4 ? manBout(d, 'f' + d + '-0', top[0], top[3], false) : top[0];
    const w2 = top.length >= 3 ? manBout(d, 'f' + d + '-1', top[1], top[2], false) : top[1];
    crown(manBout(d, 'f' + d + '-2', w1, w2, false));
  }
  function runAt(d, m) {
    if (m === 1200) nightStart(d);
    else if (m === P.nightly.at) nightly(d);
    else if (m === P.big.at) { if (finalsDay(d)) finals(d); else if (bigDay(d)) big(d); }
  }
  // 照時間補算：從上次算到的時刻到現在，依序跑每一個排程點（睡一覺、趕一段路都不漏）
  function process() {
    const x = X(); if (!x || S().dead) return;
    const t1 = S().t; if (t1 <= x.upto) return;
    for (let d = K.dayOf(x.upto); d <= K.dayOf(t1); d++) [1200, P.nightly.at, P.big.at].forEach((m) => { const T = at(d, m); if (T > x.upto && T <= t1) { x.upto = T; runAt(d, m); } });
    x.upto = t1;
  }

  // ================= 進門 =================
  function whyNot() {
    const s = S();
    if (s.loc !== P.node) return STR.notHere;
    if (!TM.inHours(P.hours, s.t)) return STR.shut;
    if (s.hostility && s.hostility.black > 0) return STR.hostile;
    if (N.vacant(D.SEATS[P.seat].npc)) return STR.vacant;
    return null;
  }
  // 公開入口：能進就開鬥坑畫面，不能就在日誌寫理由（回 false）
  // inCommit：從 EXT.after 叫（commit 進行中，不再 commit 一次）
  function open(inCommit) {
    const s = S(); if (!s || s.dead || s.combat) return false;
    const why = whyNot();
    if (why) { K.log(why, 'bad'); if (!inCommit) K.emit(); return false; }
    ensure(); process();
    s.overlay = 'pit'; if (!inCommit) K.commit();
    return true;
  }
  function sign() {
    const x = ensure(); if (!x || x.oath !== null || whyNot()) return false;
    x.oath = K.dayOf(S().t); if (!x.rank.includes(0)) x.rank.push(0);
    K.log(STR.oathDone); K.commit();
    return true;
  }

  // ================= 今晚的對手（6.3 ④） =================
  function finalsOffer(x, d) {
    if (!finalsDay(d) || TM.minOfDay(S().t) >= P.big.at && K.dayOf(S().t) === d) return null;
    const top = x.rank.filter((q) => q === 0 || alive(q)).slice(0, P.finals.top); if (!top.includes(0)) return null;
    const f = x.fin && x.fin.day === d ? x.fin : null;
    if (!f) { const i = top.indexOf(0), opp = top[top.length - 1 - i]; if (opp === 0 || opp === undefined) return []; return [{ kind: 'semi', pid: opp, s: entry(opp).s, others: top.filter((q) => q !== 0 && q !== opp) }]; }
    return f.stage === 1 && alive(f.opp) ? [{ kind: 'final', pid: f.opp, s: entry(f.opp).s }] : [];
  }
  function offer() {
    const x = X(); if (!x || x.oath === null) return [];
    const d = night(), fo = finalsOffer(x, d); if (fo) return fo;
    const R = x.rank.filter((q) => q === 0 || (alive(q) && entry(q))), out = [];
    if (!x.me.w) { const L = x.roster.filter((r) => alive(r.pid)).sort((a, b) => a.s - b.s || a.pid - b.pid); const a = L[0], b = L.find((r) => r.s > (a ? a.s : 0)) || L[1]; [a, b].forEach((r) => r && out.push({ kind: 'man', pid: r.pid, s: r.s })); }
    else { const i = R.indexOf(0); [i - 1, i + 1, i - 2, i + 2, i - 3, i + 3].forEach((j) => { if (out.length < 2 && R[j] !== undefined && R[j] !== 0) out.push({ kind: 'man', pid: R[j], s: entry(R[j]).s }); }); }
    const last = x.me.last || 1, B = P.beasts.filter((b) => !b[2]).sort((a, b) => Math.abs(a[1] - last) - Math.abs(b[1] - last) || a[1] - b[1])[0];
    out.push({ kind: 'beast', beast: B[0], s: B[1] });
    const bo = bigOffer(x, d); if (bo) { if (x.king === 0) return [bo]; out.push(bo); } // DEV-ARENA-c：6.2 大場挑戰；坑王只能打這一場
    return out;
  }
  const foeId = (o) => (o.kind === 'beast' ? 'pit_' + o.beast : window.SHL_MAGIC ? window.SHL_MAGIC.pitFoe(o.pid, 'pit_s' + tierS(o.s)) : 'pit_s' + tierS(o.s)); // DEV-MAGIC-e：術者（js/magic.js pitFoe）
  // 押自己的賠率（6.7；畫面上「押 10 兩、贏了拿回 X 兩」）。押注本身是 DEV-ARENA-c
  function selfOdds(o) {
    const E = D.ENEMIES[foeId(o)], wd = G.weaponDmg(), my = (wd[0] + wd[1]) / 2, his = (E.dmg[0] + E.dmg[1]) / 2;
    const a = E.hp / Math.max(1, my - (E.armor || 0) / 2), b = S().hp / Math.max(1, his - G.armor() / 2), pm = Math.pow(b, 3) / (Math.pow(a, 3) + Math.pow(b, 3));
    const F = FM(), q = Math.min(P.bet.qCap, pm + P.bet.self.margin + P.bet.self.perTier * (F ? F.tier('wu', { at: P.node }) : 0)), ret = (1 - P.bet.vig) / q;
    return { p: pm, q, ret, back10: Math.floor(10 * ret * 2) / 2 };
  }
  function fee(s, beast) {
    const x = X(), F = FM(), Q = P.fee;
    const m = (F ? F.effect('arenaFee', 'wu', { at: P.node }) : 1) * (1 + Q.streak * Math.min(Q.streakCap, x.me.streak)) * (x.king === 0 ? Q.king : 1) * (beast ? Q.beast : 1);
    return Math.round(Q.base * Math.pow(Q.k, s - 1) * m);
  }

  // ================= 下場（6.5） =================
  function fight(i) {
    const s = S(), x = X(); if (!x || s.combat || s.dead) return false;
    const why = whyNot(); if (why) { K.log(why, 'bad'); K.emit(); return false; }
    if (x.oath === null) return false;
    const L = offer(), o = L[i], d = night();
    const fin = o && (o.kind === 'semi' || o.kind === 'final');
    if (!fin && x.fought === d) { K.log(STR.fought, 'bad'); K.emit(); return false; }
    if (!o) return false;
    x.fought = d; s.overlay = null;
    if (o.kind === 'big') x.bigMe = { d, a: o.pair[0], b: o.pair[1] }; // DEV-ARENA-c：開打就算替下了人對人那一場
    const id = foeId(o);
    K.startCombat([id], { type: 'event', ext: 'pit', label: '鬥坑', node: P.node, noRetreat: true, foePid: o.pid, beast: o.beast, s: o.s, kind: o.kind, night: d, others: o.others });
    if (o.pid !== undefined && s.combat) {
      s.combat.enemies[0].name = nameOf(o.pid);
      if (x.seen[o.pid]) K.log(tx(STR.seenPat, { name: nameOf(o.pid), pat: D.ENEMIES[id].pat.map((k) => STR.pat[k] || k).join('、') }));
    }
    K.commit();
    return true;
  }
  // 戰鬥出口（game.js 的 lootDone → EXT.pit.combatEnd(ctx, 'win')）
  function combatEnd(ctx, how) {
    const s = S(), x = X();
    if (how === 'win' && x) {
      const man = ctx.foePid !== undefined, st = man ? tierS(ctx.s) : ctx.s, F = FM(), d = ctx.night;
      const pay = fee(st, !man); s.silver += pay; s.stats.maxSilver = Math.max(s.stats.maxSilver, s.silver);
      if (F) F.add('wu', 0.5 * st, { src: 'pit', big: st >= 4, at: P.node });
      const me = x.me; me.w++; me.streak++; me.best = Math.max(me.best, me.streak); me.last = st; me.score += man ? st : st / 2;
      if (man) {
        const r = entry(ctx.foePid), pid = ctx.foePid, nm = nameOf(pid), p = person(pid);
        let eqName = '';
        if (r) { const it = K.newEq(r.eq.b, r.eq.r); if (r.eq.sign) it.eq.sign = Object.assign({}, r.eq.sign); K.addItem(it); eqName = it.eq.name; }
        if (LAW()) LAW().act(P.karma, { seen: true });
        const kin = p && p.kin && alive(p.kin) ? p.kin : null, kinU = !kin && K.wrnd('pit-kin', d, pid) < D.NPC.KIN_ALIVE;
        const i0 = x.rank.indexOf(0), ip = x.rank.indexOf(pid);
        if (ip >= 0 && i0 > ip) { x.rank[ip] = 0; x.rank.splice(i0, 1); K.log(tx(STR.rankUp, { n: ip + 1 }), 'good'); }
        fall(pid, 'player'); me.k++;
        K.log(tx(STR.winMan, { name: nm, fee: pay, eq: eqName }), 'good');
        if (kin || kinU) K.log(tx(STR.kin, { name: nm }));
        if (kin && N.relAdd) N.relAdd(kin, 'chou', P.kin.grudge, 'pit');
        hist(d, ctx.kind === 'big' ? 'b' + d + '-0' : (ctx.kind === 'man' ? 'p' : 'f') + d, 0, pid, 0);
        if (ctx.kind === 'semi') {
          const o = (ctx.others || []).filter((q) => alive(q) && entry(q));
          x.fin = { day: d, stage: 1, opp: o.length >= 2 ? manBout(d, 'f' + d + '-1', o[0], o[1], false) : o[0] };
        } else if (ctx.kind === 'final') { x.fin = { day: d, stage: 2 }; me.title = 'king'; crown(0); }
      } else {
        K.log(tx(STR.winBeast, { name: beastName(ctx.beast), fee: pay }), 'good');
        hist(d, 'p' + d, 0, ctx.beast, 0);
      }
      if (me.streak === P.streakTitle) K.log(tx(STR.streak, { n: me.streak }), 'good');
    }
    K.enterNode(P.node);
    if (x && !s.dead) s.overlay = 'pit';
  }

  // ================= 看與收（第 7 節） =================
  function nextBout() {
    const d = night(), x = X(), L = [at(d, P.nightly.at)].concat(bigDay(d) || finalsDay(d) ? [at(d, P.big.at)] : []);
    return L.find((T) => T > S().t && T > x.upto) || null;
  }
  function watch() {
    const x = X(); if (!x || whyNot()) return false;
    const T = nextBout(); if (!T) { K.log(STR.noBout); K.emit(); return false; }
    const d = night();
    K.passTime((T - S().t) / 60 + P.watchH, { fat: 0 });
    process();
    const L = x.hist.filter((h) => h[0] === d && /^[nbf]/.test(h[1])).slice(-3), pids = [];
    L.forEach((h) => [h[2], h[3]].forEach((q) => { if (typeof q === 'number' && q > 0) { x.seen[q] = 1; pids.push(q); } }));
    const pid = pids.find((q) => alive(q)) || pids[0];
    if (pid) { const r = entry(pid), E = D.ENEMIES[foeId({ kind: 'man', pid, s: r ? r.s : 1 })]; K.log(tx(STR.watched, { name: nameOf(pid), pat: E.pat.map((k) => (k === 'chant' && E.spell ? '唸' + E.spell.name : STR.pat[k] || k)).join('、') })); } // DEV-FIX-PLAY：術者照術者的路數（foeId 同開打）
    K.commit();
    return true;
  }
  function bury() {
    const x = X(); if (!x || whyNot() || x.bodies.d !== night() || !x.bodies.list.length) return false;
    const pid = x.bodies.list.shift();
    K.passTime(P.bury.h);
    if (LAW()) LAW().act('bury_corpse', { seen: true });
    S().silver += P.bury.pay;
    K.log(tx(STR.buried, { name: nameOf(pid), n: P.bury.pay }), 'good');
    K.commit();
    return true;
  }

  // ================= 掛上 game.js =================
  function after() {
    const s = S(); if (!s) return;
    process();
    if (s.overlay === 'pit' && s.loc !== P.node) s.overlay = null; // 骰坊面板（建築裡）也能開，所以只看人在不在後巷
  }
  K.ext('pit', { combatEnd, after, choose() {}, done() {} });

  // ================= 押注與大場挑戰（DEV-ARENA-c；SPEC-ARENA 6.7–6.8、6.2；定案：九 4 獸場輸率照 0.08、九 13 做） =================
  // 只押銀兩、押場次的勝負，不新增任何對人的動作。存檔 S.pit.dy 多三格（舊檔讀到時補）：
  //   bets:[{ bout, d, T, a, b, side, amt, ret, w }]（未結算的；bout 'self'＝押自己）, betN:[晚, 已押幾注], bigMe:{ d, a, b }（你替下了那晚大場的人對人）
  // NPC 的場只開「下一個還沒打的排程點」那幾場：前一點打完，對手才排得出來。對手、勝負在下注當下照同一套世界擲骰
  //   （wrnd('pit-' + 場 id, 日, 0)，跟 nightly／big／finals 同一個公式，沒有改）算好存進 w，押不押、押哪邊都不動擲骰。
  //   到時對手換了（有人先死、被你打死、你替下了大場）就退錢：不會變成贏，所以「押了再去攪局」沒有好處。
  // 你下場的那一場只能押自己（betSelf，上限＝出場費）；押對手的按鈕根本不存在。鬥王夜你在前四時，NPC 的場不開盤；決賽要等四強打完才知道對手，不開盤。
  const BT = P.bet;
  const back = (amt, ret) => Math.floor(amt * ret * 2) / 2;          // 往下取到 0.5 兩
  const tierOf = (q) => { const F = FM(); return F && typeof q === 'number' && q > 0 ? F.tierOfV(F.npcFame(q)[0]) : 0; };
  // 6.7：q＝min(0.97, p×(1＋σ))，σ 只往名氣大的那邊加；一賠 (1−抽成)÷q
  function price(p, ta, tb) { const sg = clamp(BT.sigma * (ta - tb), 0, BT.sigmaCap), q = Math.min(BT.qCap, p * (1 + sg)), ret = (1 - BT.vig) / q; return { p, q, ret, back10: back(10, ret) }; }
  function XB() { const x = X(); if (x) { if (!x.bets) x.bets = []; if (!x.betN || x.betN[0] !== night()) x.betN = [night(), 0]; } return x; }
  const betCount = () => { const x = XB(); return x ? x.betN[1] : 0; };
  // 大場人對人的兩位（跟 big() 同一個擲骰）
  function bigPair(d) {
    const top = X().rank.filter((q) => q !== 0 && q !== busy()).slice(0, 4); if (top.length < 2) return null;
    const i = Math.floor(K.wrnd('pit-big', d, 0) * top.length); let j = Math.floor(K.wrnd('pit-big', d, 1) * (top.length - 1)); if (j >= i) j++;
    return [top[i], top[j]];
  }
  // 6.2：有排名的玩家挑戰大場的人對人那一場（就算你今晚的那一場）：對上兩位裡排名高的那位，另一位這晚歇著
  function bigOffer(x, d) {
    if (!bigDay(d) || finalsDay(d) || !x.rank.includes(0) || x.fought === d || S().t >= at(d, P.big.at) || (x.bigMe && x.bigMe.d === d)) return null;
    const pr = bigPair(d); if (!pr || !pr.every((q) => alive(q) && entry(q))) return null;
    const opp = x.rank.indexOf(pr[0]) <= x.rank.indexOf(pr[1]) ? pr[0] : pr[1];
    return { kind: 'big', pid: opp, s: entry(opp).s, pair: pr, other: opp === pr[0] ? pr[1] : pr[0] };
  }
  const points = (d) => [at(d, P.nightly.at)].concat(bigDay(d) || finalsDay(d) ? [at(d, P.big.at)] : []);
  // 第 d 晚 T 那個排程點的場次（照 nightly／big／finals 的排法預先算；不動存檔）
  function boutsAt(d, T) {
    const x = X(), L = [], cap = T === at(d, P.nightly.at) ? BT.cap.night : BT.cap.big;
    const beastB = (id, r, Bt) => L.push({ id, a: r.pid, b: Bt[0], pa: 1 - P.beastLose, w: K.wrnd('pit-' + id, d, 0) >= P.beastLose ? r.pid : Bt[0] });
    const manB = (id, a, b) => { const ra = entry(a), rb = entry(b); if (!ra || !rb) return; const pa = winP(ra.s, rb.s); L.push({ id, a, b, pa, w: K.wrnd('pit-' + id, d, 0) < pa ? a : b }); };
    if (T === at(d, P.nightly.at)) { const r = pickF(d, 'n', []); if (r) beastB('n' + d, r, beastFor(r.s)); }
    else if (finalsDay(d)) {
      if (x.rank.filter((q) => q === 0 || alive(q)).slice(0, P.finals.top).includes(0)) return null;
      const top = x.rank.filter((q) => q !== 0 && q !== busy() && alive(q)).slice(0, P.finals.top);
      if (top.length >= 4) manB('f' + d + '-0', top[0], top[3]);
      if (top.length >= 3) manB('f' + d + '-1', top[1], top[2]);
    } else {
      const me = x.bigMe && x.bigMe.d === d ? x.bigMe : null, used = me ? [me.a, me.b] : bigPair(d) || [];
      if (!me && used.length) manB('b' + d + '-0', used[0], used[1]);
      const r1 = pickF(d, 'b1', used); if (r1) { used.push(r1.pid); beastB('b' + d + '-1', r1, beastFor(r1.s)); }
      const R = x.roster.filter((r) => !used.includes(r.pid) && r.pid !== busy() && alive(r.pid)).sort((a, b) => b.s - a.s), bb = P.beasts.filter((b) => b[1] >= 5);
      if (R.length) beastB('b' + d + '-2', R[0], bb[Math.floor(K.wrnd('pit-bb', d, 0) * bb.length)]);
    }
    L.forEach((o) => (o.cap = cap));
    return { d, T, cap, bouts: L };
  }
  // 現在能押的場（20:00 補人之後、下一個還沒打的排程點）
  function card() {
    const x = X(); if (!x) return null;
    const d = night(); if (x.upto < at(d, 1200)) return null;
    const T = points(d).find((t) => t > x.upto), c = T ? boutsAt(d, T) : null;
    if (c && x.oath !== null && bigOffer(x, d)) c.bouts = c.bouts.filter((o) => o.id !== 'b' + d + '-0'); // 你還能替下的那一場不開盤給你（6.7：你下場的那一場只能押自己）
    return c;
  }
  function odds(bout, side) {
    const c = card(), o = c && c.bouts.find((q) => q.id === bout); if (!o || (side !== o.a && side !== o.b)) return null;
    return price(side === o.a ? o.pa : 1 - o.pa, tierOf(side), tierOf(side === o.a ? o.b : o.a));
  }
  function bet(bout, side, amt) {
    const s = S(), x = XB(); if (!x || s.dead || s.combat || whyNot()) return false;
    const c = card(), o = c && c.bouts.find((q) => q.id === bout); amt = Math.floor(+amt);
    if (!o || (side !== o.a && side !== o.b) || !(amt >= 1) || amt > c.cap || amt > s.silver || x.betN[1] >= BT.perNight) return false;
    const od = odds(bout, side); s.silver -= amt; x.betN[1]++;
    x.bets.push({ bout, d: c.d, T: c.T, a: o.a, b: o.b, side, amt, ret: od.ret, w: o.w });
    K.log(tx(STR.betDone, { name: who(side), amt, a: who(o.a), b: who(o.b) }));
    K.commit(); return true;
  }
  // 押自己再下場（同一次 commit 存檔）；上限＝這一場的出場費
  function betSelf(i, amt) {
    const s = S(), x = XB(); if (!x || x.oath === null || s.dead || s.combat || whyNot()) return false;
    const o = offer()[i], d = night(); amt = Math.floor(+amt);
    if (!o || (o.kind !== 'semi' && o.kind !== 'final' && x.fought === d)) return false;
    if (!(amt >= 1) || amt > fee(o.kind === 'beast' ? o.s : tierS(o.s), o.kind === 'beast') || amt > s.silver || x.betN[1] >= BT.perNight) return false;
    const b = { bout: 'self', d, a: 0, b: o.pid !== undefined ? o.pid : o.beast, side: 0, amt, ret: selfOdds(o).ret };
    s.silver -= amt; x.betN[1]++; x.bets.push(b); K.log(tx(STR.selfDone, { amt }));
    if (fight(i)) return true;
    s.silver += amt; x.betN[1]--; x.bets.pop(); return false;
  }
  function settle(b, w) {
    const s = S(), v = { a: who(b.a), b: who(b.b), amt: b.amt };
    if (w === undefined) { s.silver += b.amt; K.log(tx(STR.betVoid, v)); return; }
    v.w = who(w); v.back = back(b.amt, b.ret);
    if (w === b.side) { s.silver += v.back; s.stats.maxSilver = Math.max(s.stats.maxSilver, s.silver); K.log(tx(STR.betWin, v), 'good'); } else K.log(tx(STR.betLose, v), 'bad');
  }
  // 打完當下結算：NPC 的場用下注時存的 w（對手沒換的話跟實際一樣）；押自己的看你贏了沒（輸了就是死了）
  TM.on('pit.bout', (ev) => {
    const x = X(); if (!x || !x.bets || !x.bets.length) return;
    x.bets = x.bets.filter((b) => {
      const self = b.bout === 'self';
      if (b.d !== ev.day || (self ? !(ev.a === 0 && ev.b === b.b) : b.bout !== ev.bout)) return true;
      settle(b, self ? ev.win : ev.a === b.a && ev.b === b.b ? b.w : undefined);
      return false;
    });
  });
  // 排程點過了卻沒開打的（鬥士先死了）：退錢。押自己的那一場過了夜還在＝沒打成，一樣退（不會發生：死鬥只有贏或死）
  K.ext('pitbet', { after() {
    const x = X(); if (!x || !x.bets || !x.bets.length || S().combat) return;
    x.bets = x.bets.filter((b) => { if (b.bout === 'self' ? b.d === night() : b.T > x.upto) return true; settle(b); return false; });
  }, combatEnd() {}, choose() {}, done() {} });
  // 給 DEV-CASINO-b：今晚有場次的鬥士 pid（打過的＋還沒打的；鬥坑還沒開始跑＝[]）。名字已約定
  function tonight() {
    const x = X(); if (!x) return [];
    const d = night(), out = new Set(), add = (q) => { if (typeof q === 'number' && q > 0) out.add(q); };
    x.hist.forEach((h) => { if (h[0] === d) { add(h[2]); add(h[3]); } });
    points(d).forEach((T) => { if (T > x.upto) { const c = boutsAt(d, T); if (c) c.bouts.forEach((o) => { add(o.a); add(o.b); }); } });
    if (finalsDay(d)) x.rank.filter((q) => q !== 0 && alive(q)).slice(0, P.finals.top).forEach(add);
    return [...out];
  }
  const BET = { bet, betSelf, odds, card, price, back, betCount, tonight };


  return Object.assign({ open: () => open(false), sign, offer, fight, watch, bury, fee, selfOdds, process, ensure, whyNot, X, entry, night, nameOf, who }, BET);
})();
