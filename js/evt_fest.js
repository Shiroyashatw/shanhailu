/* 《山海錄》鍛劍大會與比武大會（DEV-FEST＝原 DEV-EVT-c ＋ SPEC-ARENA 的分級與資格）
 * 依據：docs/specs/SPEC-EVT.md 5.2、5.3、S10；docs/specs/SPEC-ARENA.md 第 3–5、7、9 節（待定題全取甲）。
 * 資料在 js/evt_data.js 的大會區塊（D.FEST_TIERS、D.FEST_FOES、D.FEST、D.EVT_BIG.fest_<級>）；階段機是 js/evt.js（不改它）。
 *   一級一件大事件：報名（D−告示日數 … D−1）→ 鍛劍評選（D）→ 等比武 → 比武（D＋after，山會、天下會連打 len 日）→ 落幕。
 *   日程自己排（掛 DYN.tickHooks.post，在 evt.js 之後）：原會一年兩場、山會一年一場、天下會四年一場；辦的城或場地不存在時不排、不報錯；
 *   那天主辦鎮有別的大事件（時疫）→ 延後 10 日（SPEC-EVT 4.4）。
 * 玩家能做的全部是建築「動靜」裡的有條件行動（DYN.bldActs）：交件、賣頭獎或拿回、報名比武、預選、上場、觀戰、陪練、擺攤。
 * 比武用現成的回合戰鬥＋ctx.spar（不致死，game.js 的 sparLost 已有，DEV-ATB-3）；出口走 game.js 的 ext 掛點（K.ext('fest')）。
 *   對手是 D.ENEMIES.fest_s1–12（沒有掉落與銀兩、不是劫匪也不是野獸 → 倒地不算擊殺、不改匪勢、不算善惡）。
 * 擲骰一律世界擲骰 wrnd（標籤 evt-fest-*），不吃 S.rng。參賽的 NPC 都過 SHL_NPC.canTarget('fest_entry')（孩童不上名單）。
 * 存檔：S.evt.fest＝{ local|shan|world: { n 第幾屆, prize { eq, holder, hn, s, day, mine } | null, foes { forge:[{pid,base}], duel:[{pid}] } },
 *   hist: [[日, 級, 'forge'|'duel', 名次（1、2、3／1、2、4、8…）, 0＝你]]（≤ 40）, qual: { prelim, lost }（事件 id）, hook: { honglu } }；
 *   一屆的狀態在 S.evt.big[].d（evt.js 存）。舊存檔沒有就補。
 * 對外：SHL_FEST.qualify(級, 'duel'|'forge')、invite(級)、champ()（mil.js 入伍查）、score(eq, D)；事件 fest.result { tier, kind, rank }。
 */
'use strict';

window.SHL_FEST = (function () {
  const G = window.SHL, D = window.SHL_DATA, TM = window.SHL_TIME, EVT = window.SHL_EVT, DYN = window.SHL_DYN;
  if (!G || !EVT || !DYN || !D.FEST || !D.FEST_TIERS) return null;
  const K = G._k, C = D.FEST, TIERS = D.FEST_TIERS, STR = C.STR;
  const S = () => K.S;
  const today = () => K.dayOf(S().t);
  const tx = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v && v[k] !== undefined ? v[k] : m));
  const nm = (id) => (D.NODES[id] ? D.NODES[id].name : id);
  const RT = () => window.SHL_ROUTE, FAME = () => window.SHL_FAME, NPC = () => window.SHL_NPC;
  const wr = (tag, d, i) => K.wrnd('evt-fest-' + tag, d, i | 0);
  const between = (lo, hi, u) => lo + Math.min(hi - lo, Math.floor(u * (hi - lo + 1)));
  const tidOf = (e) => e.key.slice(5);
  const stageK = (e) => D.EVT_BIG[e.key].stages[e.stage].k;
  const dateOf = (d) => '第 ' + d + ' 日';
  const full = (p) => p.sur + p.given;

  // ================= 存檔 =================
  function FX() {
    const x = EVT.X();
    if (!x.fest || !x.fest.hist) x.fest = { hist: [], qual: {}, hook: {} };
    Object.keys(TIERS).forEach((t) => { if (!x.fest[t]) x.fest[t] = { n: 0, prize: null, foes: { forge: [], duel: [] } }; });
    return x.fest;
  }
  const lives = () => (S() && S().evt ? EVT.live().filter((e) => e.key.startsWith('fest_')) : []);
  const liveOf = (tid) => lives().find((e) => tidOf(e) === tid) || null;
  const byId = (id) => lives().find((e) => e.id === id) || null;

  // ================= 地點（SPEC-EVT 4.6：用角色，不寫死） =================
  function townFor(tid, y) {
    const T = TIERS[tid];
    if (!T.rotate) return D.NODES[T.town] ? T.town : null;
    const c = T.rotate[Math.floor((y - T.yearMod) / T.every) % T.rotate.length];
    return D.NODES[c] ? c : D.NODES[T.fallback] ? T.fallback : null;
  }
  const bldsOf = (town) => (D.PLACES[town] ? D.PLACES[town].buildings : []);
  function forgeAt(tid, town) {
    const F = TIERS[tid].forge; if (F.at) return F.at.filter((b) => D.BUILDINGS[b]);
    const L = bldsOf(town), g = L.filter((b) => D.BUILDINGS[b].guild === 'honglu');
    return g.length ? g : L.filter((b) => D.BUILDINGS[b].type === 'smith').slice(0, 1);
  }
  function duelAt(tid, town) {
    const U = TIERS[tid].duel; if (U.at) return D.BUILDINGS[U.at] ? U.at : null;
    const L = bldsOf(town); return L.find((b) => D.BUILDINGS[b].type === 'drill') || L.find((b) => D.BUILDINGS[b].type === 'smith' && ['warlord', 'dawn'].includes(D.BUILDINGS[b].faction)) || null;
  }
  const duelBlds = (e) => [e.d.duelAt].concat(TIERS[e.d.tid].duel.also || []);

  // ================= 日程（SPEC-ARENA 3.2：日序＝120y＋30×季＋日） =================
  function forgeDays(tid, y) {
    const T = TIERS[tid];
    if (typeof T.every === 'number' && ((y % T.every) + T.every) % T.every !== T.yearMod) return [];
    return T.forge.days.map(([s, dd]) => 120 * y + 30 * s + dd);
  }
  // 第 d 日要不要開一屆（開＝D−告示日數）；回傳 D 或 0
  function dueOn(tid, d) {
    const T = TIERS[tid], y = Math.floor((d - 1) / 120);
    for (const yy of [y, y + 1]) for (const Dd of forgeDays(tid, yy)) if (Dd - T.notice === d) return Dd;
    return 0;
  }
  function schedule(d) {
    const x = EVT.X();
    Object.keys(TIERS).forEach((tid) => {
      const key = 'fest_' + tid, T = TIERS[tid];
      let Dd = dueOn(tid, d);
      if (!Dd && x.cd['delay:' + key] === d) Dd = d + T.notice;
      if (!Dd || liveOf(tid)) return;
      const town = townFor(tid, Math.floor((Dd - 1) / 120)); if (!town) return;
      const fat = forgeAt(tid, town), dat = duelAt(tid, town); if (!fat.length || !dat) return; // 辦的城或場地還沒開：不排
      if (EVT.affects(town)) { x.cd['delay:' + key] = d + C.DELAY; return; }
      delete x.cd['delay:' + key];
      EVT.start(key, town, d, { d: { tid, D: Dd } });
    });
  }
  DYN.tickHooks.post.push(schedule);

  // ================= 資格（SPEC-ARENA 第 4 節） =================
  function fameFor(tid, line, town) {
    const F = FAME(); if (!F || !S().fame) return 0;
    const T = TIERS[tid];
    if (T.scope === 'region') return F.get(line, { reg: D.regionOf(town) });
    // 山會：同一座山的各大區全額相加；天下會：全部相加（3.6）
    const r = S().fame.r, R = D.REGIONS || {}, mt = (R[D.regionOf(town)] || {}).mtn;
    return Object.keys(r).reduce((a, k) => a + (k === 'all' || T.scope === 'all' || (R[k] && R[k].mtn === mt) ? r[k][line] || 0 : 0), 0);
  }
  function banWhy(tid, kind) {
    const s = S(), T = TIERS[tid];
    if (s.karma && s.karma.tier === 'xiong') return STR.banXiong;
    if (s.case || s.front || (s.hunt && s.hunt.on)) return STR.banJail;
    if (kind === 'forge') {
      const R = RT(), h = R && R.I && R.I().hist && R.I().hist.honglu, Dk = D.DARK || { REJOIN_DAYS: 30 };
      if (h && h.expelled && today() - h.left < Dk.REJOIN_DAYS) return STR.banExpel;
      return null;
    }
    const B = (T.ban && T.ban.duel) || {}, W = s.wanted || {};
    for (const j of Object.keys(W)) { const t = (W[j] && W[j].tier) || 0; if (t >= 1 && (B.any ? t >= B.any : B[j] !== undefined && t >= B[j])) return STR.banWanted; }
    return null;
  }
  // 名次的門：hist 裡 days 日內，那一級同一項目名次 ≤ n
  const placed = (P, kind) => FX().hist.some((h) => h[1] === P[0] && h[2] === kind && h[3] <= P[1] && h[4] === 0 && today() - h[0] <= P[2]);
  function qualify(tid, kind, e) {
    const T = TIERS[tid], Q = T.qual[kind]; e = e || liveOf(tid);
    const town = e ? e.town : townFor(tid, Math.floor((today() - 1) / 120)) || T.town;
    const ban = banWhy(tid, kind); if (ban) return { ok: false, door: null, why: ban };
    const fv = fameFor(tid, kind === 'duel' ? 'wu' : 'jiang', town);
    if (T.invite && fv >= T.invite) return { ok: true, door: 'invite' };
    if (fv >= Q.fame) return { ok: true, door: 'fame' };
    const A = Q.alt || {}, R = RT();
    if (A.rep && K.repOf(A.rep[0]) >= A.rep[1]) return { ok: true, door: 'rep' };
    if (A.guild && R && R.rankOf(A.guild[0]) >= A.guild[1]) return { ok: true, door: 'guild' };
    if (Q.place && placed(Q.place, kind)) return { ok: true, door: 'place' };
    const q = FX().qual;
    if (kind === 'duel' && T.duel.prelim) return e && q.prelim === e.id ? { ok: true, door: 'prelim' } : { ok: false, door: 'prelim', why: e && q.lost === e.id ? STR.prelimBar : STR.needPrelim };
    if (kind === 'forge' && Q.item && !Q.place) return { ok: false, door: 'item', why: STR.dueBlue };
    return { ok: false, door: null, why: STR.needPrelim };
  }
  const invite = (tid, e) => qualify(tid, 'duel', e).door === 'invite' || qualify(tid, 'forge', e).door === 'invite';

  // ================= 一屆開始 =================
  function start(e, d) {
    const tid = e.d.tid, T = TIERS[tid];
    FX()[tid].n++;
    Object.assign(e.d, { tierName: T.name, n: FX()[tid].n, duelAt: duelAt(tid, e.town), forgeAt: forgeAt(tid, e.town), forgeN: 0, mine: null, fr: null, fw: '—', dw: '—',
      duelIn: 0, door: null, br: null, pz: null, ask: false, watch: 0, spar: 0, stall: [0, 0], inv: 0 });
    K.log(tx(STR.notice, { tier: T.name, town: nm(e.town), date: dateOf(e.d.D) }), 'good');
    if (invite(tid, e)) {
      e.d.inv = 1; K.log(tx(STR.invite, { tier: T.name }), 'good');
      if (T.travel) { S().silver += T.travel; K.log(tx(STR.inviteTravel, { n: T.travel })); }
    }
    syncAlias();
  }

  // ================= 參賽的 NPC（canTarget 'fest_entry'；老對手先上，SPEC-FAME 8.1） =================
  function okP(p) { const N = NPC(); return !!p && ['on', 'acting', 'res'].includes(p.status) && (!N || N.canTarget('fest_entry', p).ok); }
  function person(pid) { const W = S().world; return (W && W.people && W.people[pid]) || null; }
  function newPerson(used) {
    const N = NPC(); if (!N || !N.ensure || !N.ensure()) return null;
    for (let i = 0; i < 4; i++) { const p = N._t.materialize('other'); if (okP(p) && !used.has(p.pid)) { used.add(p.pid); return p; } }
    return null;
  }
  // 外地的人口用完時（天下會一次要 31 人）：只取名字、不進人口（不寫世間誌、不記名聲）
  function poolName(Dd, i) { const NM = window.SHL_NPC_NAMES, g = NM.GIVEN.soldier.m; return NM.SUR[Math.floor(wr('ns', Dd, i) * NM.SUR.length)] + g[Math.floor(wr('ng', Dd, i) * g.length)]; }
  function seatP(seat) { const N = NPC(); if (!N || !N.ensure || !N.ensure()) return null; const p = N._t.seatHolder(seat); return okP(p) ? p : null; }

  // ================= 鍛劍評分（SPEC-EVT 5.2.3） =================
  function patGrade(rid) {
    const CR = window.SHL_CRAFT, T = CR && CR.K && CR.K('duan'), R = rid && T && T.recipes.find((x) => x.id === rid);
    return R ? R.grade : 'free';
  }
  function score(eq, Dd, i) {
    const Q = C.SCORE, sg = eq.sign || {}, pts = (eq.forged && eq.forged.pts) || {};
    const O = Math.min(Q.O[1], ['jian', 'feng', 'ren', 'chen'].reduce((a, k) => a + Math.max(0, pts[k] || 0), 0) * Q.O[0]);
    const P = Q.P[patGrade(sg.rid || (eq.forged && eq.forged.rid))] || 0;
    const J = Math.round((wr('judge', Dd, i) * 2 - 1) * Q.J);
    return Math.round(Q.R[eq.rarity] + O + P + Q.A * (eq.affixes || []).length + (sg.mark ? Q.M : 0) + (eq.sha ? Q.X : 0) + J);
  }
  const RARS = Object.keys(D.RARITY);
  const rarIdx = (r) => RARS.indexOf(r);
  // 能交的兵器：自己打的（sign.f 而且 sign.by === 0）、新打的（sign.day ≥ D − recent）
  function entryOk(it, e) {
    if (!it || it.k !== 'eq') return false;
    const eq = it.eq, B = D.BASES[eq.base], sg = eq.sign;
    return !!B && B.slot === 'main' && !!sg && !!sg.f && sg.by === 0 && sg.day >= e.d.D - TIERS[e.d.tid].forge.recent;
  }
  function affixRoll(base, rar, Dd, tag) {
    const B = D.BASES[base], [lo, hi] = D.RARITY[rar].affix, n = between(lo, hi, wr(tag + 'n', Dd));
    const pool = Object.keys(D.AFFIXES).filter((k) => !(k === 'dmg' && !B.dmg)), out = [];
    for (let i = 0; i < n && pool.length; i++) {
      const k = pool.splice(Math.floor(wr(tag + 'a', Dd, i) * pool.length), 1)[0], r = D.AFFIXES[k].r;
      out.push({ id: k, v: between(r[0], r[1], wr(tag + 'v', Dd, i)) });
    }
    return out;
  }
  // 5.2.5：NPC 魁首之作（數值照分數反推，作者寫他的 pid 與名字）
  function npcWork(r, e) {
    const Dd = e.d.D, rar = (C.NPC_RARE.find(([lo]) => r.score >= lo) || [0, 'white'])[1];
    const base = C.NPC_BASES[Math.floor(wr('base', Dd) * C.NPC_BASES.length)];
    const eq = { uid: ++S().uid, base, rarity: rar, name: D.BASES[base].name + STR.renamed, affixes: affixRoll(base, rar, Dd, 'w'), unique: null, unid: false, fest: e.d.tid };
    if (r.pid) eq.sign = { by: r.pid, an: r.name, day: Dd };
    return { eq, by: r.pid || -1, name: r.name };
  }
  function judgeForge(e) {
    const tid = e.d.tid, T = TIERS[tid], F = T.forge, X = FX()[tid], Dd = e.d.D, used = new Set(), L = [];
    (F.seats || []).forEach(([seat, base]) => { const p = seatP(seat); if (p && !used.has(p.pid)) { used.add(p.pid); L.push({ pid: p.pid, name: full(p), base }); } });
    const total = between(F.npc[0], F.npc[1], wr('fn', Dd)), old = (X.foes.forge || []).slice();
    while (L.length < total) {
      let o = old.shift(), p = o ? person(o.pid) : null;
      if (p && (!okP(p) || used.has(p.pid))) p = null;
      if (p) { used.add(p.pid); L.push({ pid: p.pid, name: full(p), base: o.base }); continue; }
      if (o) continue;
      p = newPerson(used); if (!p) break;
      L.push({ pid: p.pid, name: full(p), base: between(F.base[0], F.base[1], wr('fb', Dd, L.length)) });
    }
    const grow = F.grow ? Math.min(F.growCap, F.grow * (e.d.n - 1)) : 0;
    L.forEach((r, i) => { r.score = Math.round(r.base + grow + (wr('nj', Dd, i) * 2 - 1) * C.SCORE.npcJ); });
    const me = e.d.mine;
    if (me) L.push({ pid: 0, name: G.fullName(), score: score(me, Dd, 99), me: true, signed: !!(me.sign && me.sign.mark) });
    L.sort((a, b) => b.score - a.score || (a.me ? -1 : b.me ? 1 : 0));
    e.d.fr = L.map((r) => ({ pid: r.pid, name: r.me && !r.signed ? STR.unsigned : r.name, score: r.score, me: !!r.me }));
    const w = L[0]; e.d.fw = w ? e.d.fr[0].name : '—';
    if (w) K.log(tx(STR.forgeRes, { tier: T.name, w: e.d.fw, s: w.score }), 'good');
    // NPC 的匠名與老對手（前四名）
    const Fm = FAME();
    L.filter((r) => !r.me && r.pid).forEach((r) => { const i = L.indexOf(r); if (Fm && T.fame.forge[i]) Fm.add('jiang', T.fame.forge[i], { npc: r.pid }); });
    X.foes.forge = L.filter((r) => !r.me && r.pid).slice(0, C.TOP).map((r) => ({ pid: r.pid, base: r.base }));
    // 你的名次
    const ri = L.findIndex((r) => r.me);
    if (ri >= 0) {
      const r = L[ri];
      K.log(tx(STR.forgeMine, { name: G.itemName({ k: 'eq', eq: me }), s: r.score, rank: ri + 1 }));
      award(e, 'forge', ri, r.signed);
      if (ri === 0) { me.name = me.name + STR.renamed; me.fest = tid; e.d.ask = true; }
      else { K.addItem({ k: 'eq', eq: me }); e.d.mine = null; K.log(tx(STR.returned, { name: G.itemName({ k: 'eq', eq: me }) })); }
    }
    if (ri !== 0) e.d.pz = L[0] ? npcWork(L[0], e) : null;
  }
  // 名次獎（SPEC-EVT 5.2.4、5.3.4；SPEC-ARENA 3.5、4.2）。idx：0＝魁首／冠軍
  function award(e, kind, idx, signed) {
    const tid = e.d.tid, T = TIERS[tid], s = S(), FS = FX();
    const silver = (T.prize[kind] || [])[idx] || 0; if (silver) { s.silver += silver; s.stats.maxSilver = Math.max(s.stats.maxSilver || 0, s.silver); }
    const place = kind === 'forge' ? idx + 1 : Math.pow(2, idx);
    FS.hist.push([kind === 'forge' ? e.d.D : today(), tid, kind, place, 0]); if (FS.hist.length > 40) FS.hist.shift();
    TM.emit('fest.result', { tier: tid, kind, rank: place });
    if (kind === 'forge' && !signed) return; // 不落款：只有名次與銀兩
    const v = (T.fame[kind] || [])[idx], Fm = FAME();
    if (v && Fm) Fm.add(kind === 'forge' ? 'jiang' : 'wu', v, { big: true, src: 'fest_' + kind, region: T.fame.bucket || D.regionOf(kind === 'forge' ? e.town : D.BUILDINGS[e.d.duelAt].place) });
    const A = ((T.award || {})[kind] || [])[idx], evil = s.karma && s.karma.tier === 'bad';
    if (A && evil && kind === 'duel') K.log(STR.evilNoRep);
    else if (A) {
      const host = T[kind === 'forge' ? 'forge' : 'duel'].host, R = RT();
      if (A.rep && host === 'honglu') { if (R && R.rankOf('honglu') >= 0) R.gainRep('honglu', A.rep); else FS.hook.honglu = (FS.hook.honglu || 0) + A.rep; }
      else if (A.rep && D.FACTIONS[host]) K.addRep(host, A.rep);
      (A.favor || []).forEach(([pl, n]) => EVT.favor(pl, n, 'fest'));
    }
    if (idx === 0) title(e, kind);
  }
  function title(e, kind) {
    const T = TIERS[e.d.tid], x = EVT.X(), cur = x.title;
    let t = T.title && T.title[kind]; if (!t) return;
    if (T.title.both && cur && cur.id === T.title.forge.id && cur.ed === e.id && kind === 'duel' && e.d.pz && e.d.pz.by === 0) t = T.title.both; // 刀成人成：你打的刀、你自己奪冠
    const until = t.until === 'next' ? today() + 120 * T.every : today() + t.days - 1;
    x.title = { id: t.id, name: t.name, until, ed: e.id };
  }

  // ================= 比武（SPEC-EVT 5.3.2–5.3.3；SPEC-ARENA 3.4） =================
  const roundsOf = (tid) => Math.round(Math.log2(TIERS[tid].duel.size));
  function setupDuel(e) {
    const tid = e.d.tid, T = TIERS[tid], U = T.duel, X = FX()[tid], Dd = e.d.D;
    if (e.d.ask) keep(e, true);
    if (e.d.br) return;
    // 強度：foes（[lo, hi] 用 wrnd 抽）；玩家不在場時再補一位
    const ss = U.foes.map((f, i) => (Array.isArray(f) ? between(f[0], f[1], wr('fs', Dd, i)) : f));
    if (!e.d.duelIn) ss.push(U.path[0][0]);
    ss.sort((a, b) => a - b);
    // 人：老對手放在最強的幾格，其他從名庫取
    const used = new Set(), old = (X.foes.duel || []).map((o) => person(o.pid)).filter((p) => okP(p));
    const L = ss.map(() => null);
    for (let i = L.length - 1; i >= 0 && old.length; i--) { const p = old.shift(); used.add(p.pid); L[i] = { pid: p.pid, name: full(p), s: ss[i] }; }
    for (let i = 0; i < L.length; i++) if (!L[i]) { const p = newPerson(used); L[i] = { pid: p ? p.pid : 0, name: p ? full(p) : poolName(Dd, i), s: ss[i] }; }
    // 排表：玩家在第 0 格；第 r 輪的對手來自 [2^r, 2^(r+1)) 那一組，每組放一位 path[r] 強度的種子，其他格放剩下最弱的
    const slots = [], pool = L.slice();
    const take = (f) => { const i = pool.findIndex(f); return i >= 0 ? pool.splice(i, 1)[0] : null; };
    if (e.d.duelIn) slots.push({ pid: 0, name: G.fullName(), s: 0 });
    else slots.push(take(() => true));
    const R = roundsOf(tid), seeds = [];
    for (let r = 0; r < R; r++) {
      const [lo, hi] = U.path[r] || U.path[U.path.length - 1];
      const cand = pool.filter((x) => x.s >= lo && x.s <= hi);
      let pick = r === 0 && e.d.inv ? pool[0] : cand.length ? cand[Math.floor(wr('seed', Dd, r) * cand.length)] : pool[pool.length - 1];
      pool.splice(pool.indexOf(pick), 1); seeds.push(pick);
    }
    for (let r = 0; r < R; r++) { slots.push(seeds[r]); for (let k = 1; k < Math.pow(2, r); k++) slots.push(take(() => true)); }
    e.d.br = { L: slots, A: slots.map((x, i) => i), r: 1, lost: {} };
  }
  // NPC 對 NPC：甲勝率＝甲強度 ÷（甲＋乙）
  const npcWin = (e, a, b, r, i) => { const L = e.d.br.L; return wr('m-' + e.id, e.d.D, r * 64 + i) < L[a].s / (L[a].s + L[b].s) ? a : b; };
  function pairs(e) {
    const B = e.d.br, A = B.A, out = [];
    for (let i = 0; i + 1 < A.length; i += 2) out.push([A[i], A[i + 1], i]);
    return out;
  }
  function playRound(e, meWon) {
    const B = e.d.br, next = [];
    pairs(e).forEach(([a, b, i]) => {
      const w = a === 0 && e.d.duelIn ? (meWon ? a : b) : npcWin(e, a, b, B.r, i);
      B.lost[w === a ? b : a] = B.r; next.push(w);
    });
    B.A = next; B.r++;
  }
  const meIn = (e) => !!(e.d.br && e.d.duelIn && e.d.br.A[0] === 0 && e.d.br.A.length > 1);
  function fight(e, bid) {
    const B = e.d.br, o = B.L[B.A[1]], s = S();
    s.event = null;
    K.startCombat(['fest_s' + o.s], { type: 'event', ext: 'fest', kind: 'duel', label: '比武', spar: true, node: s.loc, back: bid, e: e.id, foePid: o.pid || undefined });
    if (s.combat) s.combat.enemies[0].name = D.FEST_FOES[o.s][0] + ' ' + o.name;
  }
  function finishDuel(e) {
    const tid = e.d.tid, T = TIERS[tid], X = FX()[tid], B = e.d.br; if (!B) return;
    if (meIn(e)) playRound(e, false); // 沒上場的那一輪算認輸
    while (B.A.length > 1) playRound(e, false);
    const R = roundsOf(tid), idxOf = (i) => (B.A[0] === i ? 0 : R - B.lost[i] + 1), wi = B.A[0], w = B.L[wi];
    e.d.dw = w.pid === 0 && e.d.duelIn && wi === 0 ? G.fullName() : w.name;
    K.log(tx(STR.duelRes, { tier: T.name, w: e.d.dw }), 'good');
    if (e.d.duelIn) award(e, 'duel', idxOf(0));
    // NPC 的武名與老對手
    const Fm = FAME(), npcs = B.L.map((x, i) => i).filter((i) => !(i === 0 && e.d.duelIn) && B.L[i].pid).sort((a, b) => idxOf(a) - idxOf(b));
    npcs.forEach((i) => { const v = T.fame.duel[idxOf(i)]; if (Fm && v) Fm.add('wu', v, { npc: B.L[i].pid }); });
    X.foes.duel = npcs.slice(0, C.TOP).map((i) => ({ pid: B.L[i].pid }));
    // 頭獎
    const pz = e.d.pz; if (!pz) return;
    const nmz = G.itemName({ k: 'eq', eq: pz.eq });
    if (wi === 0 && e.d.duelIn) { K.addItem({ k: 'eq', eq: pz.eq }); K.log(tx(STR.gotPrize, { name: nmz }), 'good'); X.prize = { eq: null, holder: 0, hn: G.fullName(), day: today() }; return; }
    X.prize = { eq: pz.eq, holder: w.pid, hn: w.name, s: w.s, day: today(), mine: pz.by === 0 };
    K.log(tx(STR.holder, { name: nmz, who: w.name }));
    if (pz.by === 0 && Fm) { Fm.add('jiang', C.MAKER_FAME, { big: true, src: 'fest_forge' }); K.log(tx(STR.makerFame, { name: nmz, who: w.name }), 'good'); }
  }

  // ================= 頭獎：魁首是你時，賣給洪爐會或拿回（5.2.5） =================
  const prizePrice = (eq) => Math.floor(G.eqValue(eq) * 0.6 * C.BUY_PRIZE);
  function sell(e) {
    const eq = e.d.mine, n = prizePrice(eq); S().silver += n;
    e.d.pz = { eq, by: 0, name: G.fullName() }; e.d.mine = null; e.d.ask = false;
    return tx(STR.sold, { n, name: G.itemName({ k: 'eq', eq }) });
  }
  function keep(e, auto) {
    const eq = e.d.mine; K.addItem({ k: 'eq', eq }); e.d.mine = null; e.d.ask = false;
    const r = (e.d.fr || []).find((x) => !x.me); e.d.pz = r ? npcWork(r, e) : null;
    const t = tx(auto ? STR.returned : STR.kept, { name: G.itemName({ k: 'eq', eq }) }); if (auto) K.log(t); return t;
  }

  // ================= 階段機的處理器 =================
  function stage(e, from, to) {
    const k = stageK(e);
    if (k === 'forge') judgeForge(e);
    if (k === 'duel') setupDuel(e);
    syncAlias();
  }
  function judge(e) {
    if (e.d.ask) keep(e, true);
    if (!e.d.fr) judgeForge(e); // 一屆被跳著推完（測試、長時間睡過去）也要有結果
    if (!e.d.br) setupDuel(e);
    finishDuel(e);
    return undefined;
  }
  function view(e) {
    const V = STR.view, k = stageK(e);
    return tx(V[k] || '', { forgeN: (e.d.mine ? 1 : 0), duelIn: e.d.duelIn ? '已報名' : '未報名', fw: e.d.fw, r: e.d.br ? e.d.br.r : 1 });
  }
  EVT.FN.fest = { start, stage, judge, end: () => syncAlias(), view, hide: () => true };

  // ================= 有條件的行動（建築的「動靜」） =================
  function feeOk(n) { return S().silver >= n; }
  DYN.bldActs.push((bid) => {
    const s = S(), B = D.BUILDINGS[bid], out = []; if (!B || B.place !== s.loc || !s.evt) return out;
    const d = today();
    lives().forEach((e) => {
      const tid = e.d.tid, T = TIERS[tid], k = stageK(e), tag = '〔' + T.name + '〕';
      const atForge = e.d.forgeAt.includes(bid), atDuel = duelBlds(e).includes(bid);
      // 交件（報名期）
      if (atForge && k === 'notice' && !e.d.mine) {
        const q = qualify(tid, 'forge', e), fee = q.door === 'invite' || (RT() && RT().rankOf('honglu') >= 0) ? 0 : T.forge.fee;
        s.pack.forEach((it, i) => {
          if (!entryOk(it, e)) return;
          const nmI = G.itemName(it);
          out.push({ k: 'fest_forge:' + i, label: tag + tx(STR.forgeBtn, { name: nmI }), note: tx(STR.forgeNote, { score: '', fee }), off: !feeOk(fee), run: () => submit(e, i, q, fee) });
        });
      }
      // 魁首是你：賣或拿回
      if (atForge && e.d.ask && e.d.mine) {
        const nmI = G.itemName({ k: 'eq', eq: e.d.mine });
        out.push({ k: 'fest_sell', label: tag + tx(STR.sellBtn, { name: nmI }), note: tx(STR.sellNote, { n: prizePrice(e.d.mine) }), off: false, run: () => sell(e) });
        out.push({ k: 'fest_keep', label: tag + tx(STR.keepBtn, { name: nmI }), note: '', off: false, run: () => keep(e) });
      }
      if (!atDuel) return;
      const sd = e.d.D - (T.duel.signup || T.notice); // 比武報名：D−7 到 D−1（SPEC-EVT 5.3.1）
      // 報名比武、預選
      if (k === 'notice' && !e.d.duelIn) {
        const q = qualify(tid, 'duel', e), fee = q.door === 'invite' ? 0 : T.duel.fee;
        if (q.ok) out.push({ k: 'fest_duel', label: tag + STR.duelBtn, note: d < sd ? tx(STR.duelEarly, { date: dateOf(sd) }) : tx(STR.duelNote, { fee }), off: !feeOk(fee) || d < sd, run: () => signup(e, q, fee) });
        else if (q.door === 'prelim' && FX().qual.lost !== e.id && d === e.d.D + T.duel.prelim.day) out.push({ k: 'fest_prelim', label: tag + STR.prelimBtn, note: tx(STR.prelimNote, { fee: T.duel.fee, s: T.duel.prelim.s }), off: !feeOk(T.duel.fee), run: () => prelim(e, bid) });
        else out.push({ k: 'fest_duel', label: tag + STR.duelBtn, note: q.why || '', off: true, run: () => q.why });
      }
      // 陪練（D−3 到 D−1，武名小有名氣以下）
      if (k === 'notice' && d >= e.d.D - C.SPAR.days) {
        const famous = FAME() && FAME().tier('wu') > C.SPAR.maxTier;
        out.push({ k: 'fest_spar', label: tag + STR.sparBtn, note: famous ? STR.sparFamous : e.d.spar === d ? STR.sparDone : tx(STR.sparNote, { n: C.SPAR.silver }), off: famous || e.d.spar === d, run: () => spar(e) });
      }
      if (k !== 'duel') return;
      if (meIn(e)) { const o = e.d.br.L[e.d.br.A[1]]; out.push({ k: 'fest_fight', label: tag + tx(STR.fightBtn, { r: e.d.br.r, name: D.FEST_FOES[o.s][0] + ' ' + o.name }), note: STR.fightNote, off: false, run: () => fight(e, bid) }); }
      if (e.d.br && e.d.br.A.length > 1) out.push({ k: 'fest_watch', label: tag + STR.watchBtn, note: e.d.watch === e.d.br.r ? STR.watchDone : STR.watchNote, off: e.d.watch === e.d.br.r, run: () => watch(e) });
      const left = C.STALL.max - (e.d.stall[0] === d ? e.d.stall[1] : 0), its = stallItems();
      if (its.length || (RT() && RT().rankOf('xuanhu') >= 1)) out.push({ k: 'fest_stall', label: tag + STR.stallBtn, note: tx(STR.stallNote, { item: '金創藥水、解毒丸', n: left }), off: left <= 0 || !its.length, run: () => stall(e) });
    });
    return out;
  });
  function submit(e, i, q, fee) {
    const s = S(), it = s.pack[i], T = TIERS[e.d.tid], Q = T.qual.forge;
    if (!entryOk(it, e)) return STR.noWeapon;
    if (!q.ok && q.door !== 'item') return q.why;
    const need = Q.place ? Q.item : !q.ok ? Q.item : null; // 山會、天下會一定要過作品條件；原會沒名聲時當場預審
    if (need && rarIdx(it.eq.rarity) < rarIdx(need)) return need === 'rare' ? STR.dueRare : STR.dueBlue;
    s.silver -= fee; s.pack[i] = null; e.d.mine = it.eq;
    return tx(STR.forgeDone, { name: G.itemName(it) });
  }
  function signup(e, q, fee) {
    S().silver -= fee; e.d.duelIn = 1; e.d.door = q.door;
    return tx(STR.duelIn, { date: dateOf(e.d.D + TIERS[e.d.tid].duel.after) });
  }
  function prelim(e, bid) {
    const T = TIERS[e.d.tid], s = S(); s.silver -= T.duel.fee; s.event = null;
    K.startCombat(['fest_s' + T.duel.prelim.s], { type: 'event', ext: 'fest', kind: 'prelim', label: '比武預選', spar: true, node: s.loc, back: bid, e: e.id });
  }
  function watch(e) {
    K.passTime(C.WATCH_H, { exposure: 'town' }); if (S().dead) return '';
    e.d.watch = e.d.br.r;
    const L = e.d.br.L, lines = pairs(e).filter(([a]) => !(a === 0 && e.d.duelIn)).map(([a, b, i]) => { const w = npcWin(e, a, b, e.d.br.r, i); return tx(STR.watchLine, { a: L[w].name, b: L[w === a ? b : a].name }); });
    return tx(STR.watch, { r: e.d.br.r, lines: lines.join('；') || '—' });
  }
  function spar(e) {
    const d = today(), T = TIERS[e.d.tid]; K.passTime(C.SPAR.h, { exposure: 'town' }); if (S().dead) return '';
    e.d.spar = d; S().silver += C.SPAR.silver;
    if (FAME()) FAME().add('wu', C.SPAR.fame, { src: 'fest_spar' });
    const s = between(T.duel.s[0], T.duel.s[1], wr('spar', d)), NM = window.SHL_NPC_NAMES, sur = NM ? NM.SUR[Math.floor(wr('sparn', d) * 50)] : '';
    return tx(STR.spar, { name: D.FEST_FOES[s][0] + ' ' + sur, s });
  }
  function stallItems() {
    const R = RT(), mem = R && R.rankOf('xuanhu') >= 1;
    return S().pack.map((it, i) => [it, i]).filter(([it]) => it && C.STALL.items.includes(it.k) && (mem || it.m));
  }
  function stall(e) {
    const d = today(); if (e.d.stall[0] !== d) e.d.stall = [d, 0];
    let left = C.STALL.max - e.d.stall[1], n = 0, sv = 0;
    const its = stallItems(); if (!its.length) return STR.stallNone; if (left <= 0) return STR.stallFull;
    K.passTime(C.STALL.h, { exposure: 'town' }); if (S().dead) return '';
    its.forEach(([it, i]) => { while (left > 0 && S().pack[i] && S().pack[i].n > 0) { sv += Math.floor(G.sellPrice(Object.assign({}, it, { n: 1 })) * C.STALL.mult); it.n--; if (it.n <= 0) S().pack[i] = null; left--; n++; } });
    e.d.stall[1] += n; S().silver += sv;
    return tx(STR.stall, { n, item: '藥', s: sv });
  }

  // ================= 戰鬥出口（game.js ext 掛點） =================
  function back(ctx) { K.enterNode(ctx.node); if (!S().dead && ctx.back) S().townTab = ctx.back; }
  K.ext('fest', {
    combatEnd(ctx, how) {
      const e = byId(ctx.e), s = S();
      if (!e || s.dead) return back(ctx);
      if (ctx.kind === 'prelim') {
        if (how === 'win') { FX().qual.prelim = e.id; e.d.duelIn = 1; e.d.door = 'prelim'; K.log(STR.prelimWon, 'good'); }
        else { FX().qual.lost = e.id; K.log(STR.prelimLost, 'bad'); }
        return back(ctx);
      }
      if (ctx.kind === 'duel' && meIn(e)) {
        const r = e.d.br.r;
        if (how === 'win') {
          playRound(e, true);
          if (e.d.br.A.length === 1) K.log(tx(STR.champ, { tier: TIERS[e.d.tid].name }), 'good');
          else { K.passTime(C.REST_H, { exposure: 'town' }); if (s.dead) return; s.hp = Math.min(K.maxHp(), Math.round(s.hp + (K.maxHp() - s.hp) * C.HEAL)); K.log(STR.won, 'good'); }
        } else { playRound(e, false); K.log(tx(STR.lost, { r }), 'bad'); }
      }
      return back(ctx);
    },
  });

  TM.on('combat.start', (x) => { if (x.ctx.ext === 'fest') x.ctx.noWu = true; }); // DEV-MAGIC-e：大會比武（預選、正賽）不准禁術（SPEC-MAGIC Q8 甲；js/magic.js 讀 ctx.noWu 判輸）

  // ================= GD-47 射圃：比武期間做成別名指到校場（5.3.1） =================
  function syncAlias() {
    const A = D.SITE_ALIAS; if (!A) return;
    const [pt, town, bid] = C.ALIAS, on = lives().some((e) => e.d.duelAt === bid && stageK(e) === 'duel');
    if (on) A[pt] = [town, bid]; else if (A[pt] && A[pt][1] === bid) delete A[pt];
  }
  TM.on('time.phase', () => syncAlias());

  // ================= 入伍伍長、你打的刀流到別人手上（5.3.5、5.3.6） =================
  const champ = () => { const t = S() && S().evt && S().evt.title; return !!t && ['duel_champ', 'both_champ'].includes(t.id) && t.until >= today(); };
  function blade() { const P = S() && S().evt && S().evt.fest && S().evt.fest.local && S().evt.fest.local.prize; return P && P.mine && P.holder && P.eq && C.BLADE.s.includes(P.s) && today() - P.day < C.BLADE.days ? P : null; }
  TM.on('combat.start', (x) => {
    const P = blade(), c = S().combat; if (!P || !c || x.ctx.spar) return;
    const i = x.enemies.findIndex((en) => en.id === 'bandit'); if (i < 0) return;
    if (wr('blade', today(), S().t % 1440) >= C.BLADE.p) return;
    x.enemies[i].name = P.hn + '（' + G.itemName({ k: 'eq', eq: P.eq }) + '）'; x.ctx.festBlade = true;
    K.log(tx(STR.blade, { name: G.itemName({ k: 'eq', eq: P.eq }) }), 'bad');
  });
  TM.on('combat.win', (x) => {
    const P = blade(); if (!P || !x.ctx.festBlade) return;
    x.gains.push({ k: 'eq', eq: P.eq }); K.log(tx(STR.bladeBack, { name: G.itemName({ k: 'eq', eq: P.eq }) }), 'good');
    S().evt.fest.local.prize = { eq: null, holder: 0, hn: G.fullName(), day: today() };
  });

  // ================= 名聲的字串（SPEC-FAME 的記事頁、名號） =================
  if (D.FAME_STR && D.FAME_STR.why) Object.assign(D.FAME_STR.why, { fest_forge: '鍛劍大會名次', fest_duel: '比武大會名次', fest_spar: '大會陪練', fest_chal: '慕名挑戰' });
  if (D.FAME) { Object.assign(D.FAME.TITLE, { fest_forge: '百煉', fest_duel: '擂台', fest_chal: '擂台', fest_spar: '陪練' }); Object.assign(D.FAME.KNOWN, { fest_forge: '在鍛劍大會得過名次', fest_duel: '在比武大會得過名次', fest_chal: '應過挑戰', fest_spar: '當過陪練' }); }
  if (D.FAVOR_STR && D.FAVOR_STR.why && !D.FAVOR_STR.why.fest) D.FAVOR_STR.why.fest = '大會名次';

  // ================= S10 慕名挑戰（路上動態池；權重看武名，SPEC-FAME 5.1） =================
  const ROAD = DYN.ROAD, RS = D.DYN_EV_STR && D.DYN_EV_STR.road, CH = STR.chal, KEY = 'ev_fest_chal';
  if (ROAD && RS && DYN.EV.handlers) {
    const rivals = () => Object.keys(TIERS).reduce((a, t) => a.concat(((FX()[t].foes || {}).duel || []).map((o) => person(o.pid)).filter((p) => okP(p))), []);
    ROAD[KEY] = {
      weight: () => (FAME() && S().fame ? FAME().effect('challenge', 'wu') : 0),
      start(ev) {
        const d = today(), n = S().t % 1440, R = rivals();
        if (R.length && wr('chal', d, n) < C.CHAL.famous) {
          const p = R[Math.floor(wr('chalp', d, n) * R.length)], w = FAME() ? FAME().npcFame(p.pid)[0] : 0;
          Object.assign(ev, { who: full(p), pid: p.pid, s: Math.max(1, Math.min(12, Math.round(w / 10) || 3)) });
          RS[KEY].text = tx(CH.textFamous, { who: ev.who, name: G.fullName() });
        } else {
          const s = between(C.CHAL.s[0], C.CHAL.s[1], wr('chals', d, n));
          Object.assign(ev, { who: D.FEST_FOES[s][0], s });
          RS[KEY].text = tx(CH.text, { who: ev.who });
        }
      },
      opts: () => ['fight', 'decline'],
      choose(ev, k) {
        if (k === 'decline') { ev.result = CH.decline; ev.dyn.opts = []; K.log(CH.decline); return; }
        S().event = null;
        K.startCombat(['fest_s' + ev.s], { type: 'event', label: '比武', node: ev.dest, then: ev.dest, dyn: true, ev: KEY, evObj: ev, spar: true, foePid: ev.pid });
        if (S().combat) S().combat.enemies[0].name = ev.who;
      },
      win(ev) { S().silver += C.CHAL.silver; if (FAME()) FAME().add('wu', C.CHAL.fame, { src: 'fest_chal' }); ev.result = tx(CH.win, { n: C.CHAL.silver }); ev.dyn.opts = []; K.log(ev.result, 'good'); },
      lose() { if (FAME() && S().fame) FAME().add('wu', -C.CHAL.fame, { src: 'fest_chal' }); K.log(CH.lose, 'bad'); },
    };
    RS[KEY] = { title: CH.title, text: CH.text, opts: CH.opts };
    DYN.EV.handlers[KEY] = { choose: (ev, kk) => ROAD[KEY].choose(ev, kk), done: (ev) => { K.arrive(ev.dest); return true; } };
  }

  // ================= 鬼市暗盤（DEV-ARENA-c；SPEC-ARENA 第 7 節、6.7 的賠率） =================
  // 只押銀兩、押 NPC 對 NPC 的場次勝負。在後巷的鬼市（houxiang_0）押，要知道鬼市（S.black.known.guishi）。
  // 只開比武正在進行、目前這一輪的場次（下一輪的對手要這一輪打完才知道）；你報了名或打過預選的那一屆一注都不收。
  // 真勝率照這裡的 npcWin（強度 ÷ 強度和，擲骰標籤 evt-fest-m-<屆 id> 沒改）；勝負在下注當下照 npcWin 算好存進 e.d.bk[].w，
  //   一屆結束（judge）時結算。賠率公式、上限在 SHL_PIT.price 與 D.PITS.dy.bet（每注 20 兩、一屆 3 注）。
  const DARK_BID = 'houxiang_0';
  const darkOk = (e) => !!(e.d.br && stageK(e) === 'duel' && !e.d.duelIn && FX().qual.lost !== e.id && FX().qual.prelim !== e.id && e.d.br.A.length > 1);
  function darkOdds(e, a, b) {
    const L = e.d.br.L, F = FAME(), t = (x) => (F && L[x].pid ? F.tierOfV(F.npcFame(L[x].pid)[0]) : 0);
    return window.SHL_PIT.price(L[a].s / (L[a].s + L[b].s), t(a), t(b));
  }
  function darkBet(e, a, b, i, p0, p1) {   // a 押的那邊；p0、p1 是這一場原本的順序（npcWin 要照原順序擲）
    const s = S(), Q = D.PITS.dy.bet.dark, bk = e.d.bk || (e.d.bk = []), r = e.d.br.r;
    if (!darkOk(e) || bk.length >= Q.max || s.silver < Q.amt) return '';
    const od = darkOdds(e, a, b); s.silver -= Q.amt;
    bk.push({ a, b, i, r, amt: Q.amt, ret: od.ret, w: npcWin(e, p0, p1, r, i) });
    const t = tx(D.PIT_STR.darkDone, { amt: Q.amt, a: e.d.br.L[a].name }); K.log(t); return t;
  }
  if (D.PITS && D.PIT_STR) {   // js/pit.js 在本檔之後才載入：SHL_PIT 一律在用到時才讀
    DYN.bldActs.push((bid) => {
      const s = S(), out = []; if (bid !== DARK_BID || !s.evt || !(s.black && s.black.known && s.black.known.guishi) || !window.SHL_PIT) return out;
      const Q = D.PITS.dy.bet.dark, ST = D.PIT_STR;
      lives().filter(darkOk).forEach((e) => {
        const L = e.d.br.L, n = (e.d.bk || []).length, tag = tx(ST.darkTag, { tier: TIERS[e.d.tid].name });
        pairs(e).forEach(([a, b, i]) => [[a, b], [b, a]].forEach(([x, y]) => {
          const od = darkOdds(e, x, y);
          out.push({ k: 'fest_dark:' + e.id + ':' + i + ':' + x, label: tag + tx(ST.darkBtn, { a: L[x].name, b: L[y].name, r: e.d.br.r }), note: tx(ST.darkSub, { amt: Q.amt, back: window.SHL_PIT.back(Q.amt, od.ret), n, max: Q.max }), off: n >= Q.max || s.silver < Q.amt, run: () => darkBet(e, x, y, i, a, b) });
        }));
      });
      return out;
    });
    const judge0 = EVT.FN.fest.judge;
    EVT.FN.fest.judge = (e) => {
      const r = judge0(e), ST = D.PIT_STR, L = e.d.br && e.d.br.L;
      (e.d.bk || []).forEach((b) => {
        const l = b.w === b.a ? b.b : b.a, v = { w: L[b.w].name, l: L[l].name, amt: b.amt, back: window.SHL_PIT.back(b.amt, b.ret) };
        if (b.w === b.a) { S().silver += v.back; K.log(tx(ST.darkWin, v), 'good'); } else K.log(tx(ST.darkLose, v), 'bad');
      });
      e.d.bk = [];
      return r;
    };
  }

  return { qualify, invite: (tid) => invite(tid), champ, score, entryOk, forgeDays, dueOn, townFor, lives, liveOf, FX, setupDuel, playRound, finishDuel, judgeForge, npcWork, syncAlias, fameFor };
})();
