/* 《山海錄》盜墓第一批（DEV-GRAVE；依據 docs/specs/SPEC-GRAVE.md，第 16 節 Q-G1～Q-G8 照★甲）
 * 窯外墳場（亂葬古窯的子場景）：16 座亂墳＋鎮民過世長的新墳（npc.death／S.world.np.graves，取代 2.4 的隨機新墳，SPEC-NPC Q-N3 甲）；
 *   挖墳四步（探、挖、開棺、取、回填）、目擊（逐小時危險率、夜巡窗）、隔日 00:00 報官、不回填被巡查、屍變與侵蝕；
 *   義莊窯邊廬：歸還、收買守墓人、嫌隙；殺守墓人後 7 天警戒＋3 窗。
 * 無名古塚：古物槽（每 7 個 wday 補，主室整組冷卻）、墓主不安、盜洞入口（發丘門探洞）。
 * 沼地渡口（腐骨沼的子場景）：只收墓中物、m 0.65、每日上限 100 兩行情、逐件判定；接在 js/black.js 的收贓渠道上（black:'ferry'）。
 * 資料在 js/grave_data.js。善惡與通緝一律走 SHL_LAW（act、addW）；擲骰一律世界擲骰（wrnd），不吃 S.rng。
 *
 * 存檔（缺欄位以預設補，不做舊檔相容）：
 *   S.graves.yk02 [grave]：{ id, site, kind, epitaph{tpl,name,ym,erector}, buriedDay(wday), kin, slots[{k,n}], state, dugDay, took, probe, npcRef }
 *   S.yard.yk02：{ alertUntil, keeper, keeperDeadDay, bribe, reports[{due,by}], cur{g,stage,seen,method,opened,canTake,reported}, sel }
 *   S.tombUnrest.fz09：{ u, lastGreedDay, restock{niche,pit,main}, run{day,robbed} }；S.yzGrudge；S.ferry { known, day, got }
 */
'use strict';

window.SHL_GRAVE = (function () {
  const G = window.SHL, D = window.SHL_DATA, TM = window.SHL_TIME;
  if (!G || !D.GRAVE || !D.NODES.fenchang) return null;
  const K = G._k, C = D.GRAVE, STR = D.GRAVE_STR;
  const LAW = () => window.SHL_LAW;
  const S = () => K.S;
  const tx = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v && v[k] !== undefined ? v[k] : m));
  const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const wday = (t) => TM.wdayOf(t === undefined ? S().t : t);
  const pct = (p) => Math.round(p * 1000) / 10;
  const NODE = C.NODE;
  // 子場景不是地圖上的目的地：game.js known() 一律不認（不靠 hidden，免得被當成「探到就能去」的隱藏點）
  D.NODES[NODE].sub = true; D.NODES[C.FERRY].sub = true;

  // ================= 存檔欄位 =================
  function X() {
    const s = S();
    if (!s.graves) s.graves = {};
    if (!s.yard) s.yard = {};
    if (!s.yard.yk02) s.yard.yk02 = { alertUntil: -1, keeper: 'alive', keeperDeadDay: null, bribe: -99, reports: [], cur: null, sel: null };
    if (!s.tombUnrest) s.tombUnrest = { fz09: { u: 0, lastGreedDay: -99, restock: { niche: -1, pit: -1, main: -1 }, run: null } };
    if (s.yzGrudge === undefined) s.yzGrudge = 0;
    if (!s.ferry) s.ferry = { known: false, day: -1, got: 0 };
    return s.yard.yk02;
  }
  const TU = () => (X(), S().tombUnrest.fz09);

  // ================= 墳的生成（2.2–2.4、第 5 節、第 12 節） =================
  const NM = window.SHL_NPC_NAMES;
  const SUR = NM ? NM.SUR.slice(0, 60) : ['陳', '林', '王', '張', '李', '吳', '劉', '楊'];
  const GIV = ['大', '二', '順', '福', '秀', '根', '水', '石', '春', '貴', '招', '來', '旺', '妹', '牛', '安'];
  const ERECT = ['其子', '其妻', '其女', '其弟', '其兄', '其母'];
  const pickR = (arr, u) => arr[Math.floor(u * arr.length) % arr.length];
  function rollSlot(kind, u, v) {
    const tab = C.LOOT[kind === 'fresh' ? 'commoner' : kind];
    for (const row of tab) if (u < row[0]) return row[1] === 'coin' ? { k: 'coin', n: row[2] + Math.floor(v * (row[3] - row[2] + 1)) } : { k: row[1], n: 1 };
    return null;
  }
  // r(i)：這座墳自己的世界擲骰流；ref：NPC 墳的 npcRef
  function mk(id, kind, kin, buried, r, ref) {
    const name = ref ? ref.name : pickR(SUR, r(1)) + pickR(GIV, r(2)) + (kind === 'child' ? '' : pickR(GIV, r(3)));
    const ym = ref ? G.fmtDate(Math.max(0, buried) * 1440 + 300) : '天裂那年' + D.SEASONS[Math.floor(r(4) * 4) % 4];
    const tpl = kind === 'nameless' ? 'T0' : kind === 'child' ? 'T1c' : kin ? 'T2' : 'T1';
    const epitaph = tpl === 'T0' ? { tpl, name: null, ym: null, erector: null } : { tpl, name, ym, erector: tpl === 'T2' ? pickR(ERECT, r(5)) : null };
    const slots = []; for (let i = 0; i < C.SLOTS[kind]; i++) slots.push(rollSlot(kind, r(10 + i), r(20 + i)));
    return { id, site: C.SITE, kind, epitaph, buriedDay: buried, kin: !!kin, slots, state: 'intact', dugDay: null, took: 0, probe: null, npcRef: ref || null };
  }
  function gen() {
    const out = []; let i = 0;
    C.INIT.forEach(([kind, n, kin]) => {
      for (let j = 0; j < n; j++) {
        i++; const r = (k) => K.wrnd('grave', i, k);
        out.push(mk('yk02-' + String(i).padStart(2, '0'), kind, kin === null ? r(0) < 0.5 : kin, C.BURIED0, r));
      }
    });
    return out;
  }
  // NPC 墳：S.world.np.graves（DEV-NPC 在 npc.death 時寫入、上限 40）有、墳場沒有的，補進來
  function syncNpc(list) {
    const np = S().world && S().world.np; if (!np || !np.graves) return;
    const have = new Set(list.map((g) => g.id));
    np.graves.forEach((ng) => {
      if (have.has(ng.id)) return;
      const r = (k) => K.wrnd('grave:' + ng.id, 0, k);
      list.push(mk(ng.id, 'fresh', !!ng.npcRef.kinAlive, ng.day - 1, r, ng.npcRef)); // npc 的 day 是曆日（1 起），換成 wday
    });
  }
  function list() {
    X(); const s = S();
    if (!s.graves.yk02) s.graves.yk02 = gen();
    syncNpc(s.graves.yk02);
    return s.graves.yk02;
  }
  const byId = (id) => list().find((g) => g.id === id) || null;
  if (TM) TM.on('npc.death', () => { const s = S(); if (s && s.graves && s.graves.yk02) list(); });

  // ================= T 係數（第 3 節） =================
  const isFresh = (g) => g.kind === 'fresh' && wday() - g.buriedDay <= C.FRESH_DAYS;
  const kindOf = (g) => (g.kind === 'fresh' && !isFresh(g) ? 'commoner' : g.kind); // 新墳滿 10 天轉手寫碑
  function tOf(g) {
    const ref = g.npcRef;
    if (g.kind === 'ancient') return C.T.ancient;
    if (g.kind === 'child' || (ref && ref.buriedBy === 'player')) return C.T.child;
    if (isFresh(g) || g.kin || (ref && ref.renowned)) return C.T.kin;
    return C.T.plain;
  }
  const tKey = (t) => Object.keys(C.T).find((k) => C.T[k] === t) || 'plain';
  const vTag = (t) => 'g_' + tKey(t);
  function goodsVal(g) { return g.slots.reduce((a, x) => a + (x.k === 'coin' ? x.n : (C.VAL[x.k] || 0) * x.n), 0); }
  function goodsTier(g) { const v = goodsVal(g); return v < C.TIER[0] ? 0 : v <= C.TIER[1] ? 1 : 2; }
  function epiText(g) { const E = g.epitaph; return tx(STR.epi[E.tpl], E); }

  // ================= 目擊（第 7 節） =================
  function keeperDeadFresh(wd) { const y = X(); return y.keeper === 'dead' && wd - y.keeperDeadDay < C.KEEPER_DEAD_DAYS; }
  // 夜巡窗：第 wd 個天候日那一晚的起點鐘點（24 以上＝過了半夜）
  function patrolWin(wd) {
    if (keeperDeadFresh(wd)) return C.PATROL_DEAD.slice();
    return C.PATROL.map((p, i) => p[K.wrnd('grave:patrol', wd, i) < 0.5 ? 0 : 1]);
  }
  const fmtH = (h) => String(h % 24).padStart(2, '0') + ':00';
  function alertOn(wd) { return X().alertUntil > wd || keeperDeadFresh(wd); }
  function lamAt(t, g, method) {
    const y = X(), ph = TM.phaseOf(t), L0 = C.LAM[ph], wd = wday(t);
    let kp = L0.keeper;
    if (ph === 'night') kp = patrolWin(wd).includes(Math.floor((t - wd * 1440) / 60)) ? L0.keeper : 0;
    if (y.bribe === wd) kp = 0;
    const kin = L0.kin && (g.kin || isFresh(g)) ? L0.kin : 0;
    const wx = G.weatherAt(t), mod = TM.minOfDay(t);
    const wm = (wx === 'fog' || wx === 'heavyfog') && (mod < C.FOG_FROM || mod >= C.FOG_TO) ? 1 : C.WX[wx] || 1;
    const m = wm * (method ? C.OPEN[method].lam : 1) * (alertOn(wd) ? C.ALERT : 1);
    return { keeper: kp * m, passer: L0.passer * m, kin: kin * m };
  }
  // P_seen = 1 − Π (1 − λ)^h，逐整點切片；w＝各來源的 λ·h 加權（決定是誰看見）
  function exposure(t0, h, g, method) {
    let t = t0, none = 1; const end = t0 + Math.round(h * 60), w = { keeper: 0, passer: 0, kin: 0 };
    while (t < end) {
      const nx = Math.min(end, Math.floor(t / 60) * 60 + 60), dh = (nx - t) / 60, l = lamAt(t, g, method), sum = l.keeper + l.passer + l.kin;
      none *= Math.pow(1 - Math.min(0.999, sum), dh);
      Object.keys(w).forEach((k) => (w[k] += l[k] * dh));
      t = nx;
    }
    return { p: 1 - none, w };
  }
  function rollSeen(g, h, method, seg) {
    const t0 = S().t, E = exposure(t0, h, g, method);
    if (!(K.wrnd('grave:seen:' + g.id, t0, seg) < E.p)) return null;
    const tot = E.w.keeper + E.w.passer + E.w.kin; let u = K.wrnd('grave:who:' + g.id, t0, seg) * tot;
    for (const k of ['keeper', 'passer', 'kin']) { u -= E.w[k]; if (u < 0) return k; }
    return 'passer';
  }
  function grudge(n) { const s = S(); s.yzGrudge = Math.max(0, Math.min(C.GRUDGE_MAX, (s.yzGrudge || 0) + n)); }
  function onSeen(cur, who) {
    if (!who || cur.seen) return;
    cur.seen = who; K.log(STR.seen[who], 'bad');
    if (who === 'keeper' || who === 'kin') grudge(1);
  }
  // 被看見的那一座，開過棺才報官：隔日 00:00 王法 W +10（野外例外，7.3）
  function report(cur) {
    if (!cur.seen || !cur.opened || cur.reported) return;
    cur.reported = true;
    X().reports.push({ due: (Math.floor(S().t / 1440) + 1) * 1440, by: cur.seen });
  }

  // ================= 挖墳四步（第 4 節） =================
  const hasTool = () => K.countItem('shovel') > 0;
  function digHours() {
    const s = S(), wx = G.weatherAt(s.t);
    const raw = C.DIG_H * (hasTool() ? 1 : C.NO_TOOL) * (K.seasonOf(s.t) === 3 ? C.WINTER : 1) * (wx === 'rain' || wx === 'downpour' ? C.RAIN : 1) * (1 - C.PROF_K * K.profLv('kuang'));
    return Math.max(1, Math.ceil(raw * 2 - 1e-9) / 2);
  }
  function digFat() { return C.DIG_FAT * (hasTool() ? 1 : C.NO_TOOL) * (1 - C.PROF_K * K.profLv('kuang')); }
  const here = () => { const s = S(); return s.loc === NODE && s.scene === 'wild' && !s.dead && !s.combat; };
  const fail = (m) => { if (m) K.log(m, 'bad'); K.emit(); return false; };
  const takeMax = (g) => (g.kind === 'child' ? C.TAKE_CHILD : C.TAKE_MAX);

  function select(id) { const y = X(); if (!byId(id)) return false; y.sel = id; K.emit(); return true; }
  function probe(id) {
    const g = byId(id || X().sel); if (!here() || !g) return fail();
    X().sel = g.id;
    K.passTime(C.PROBE_H, { fat: 2 * C.PROBE_H, exposure: 'outdoor' }); if (S().dead) return K.commit(); // 0.5 小時完全不擲目擊
    g.probe = wday();
    const wd = wday(), win = X().bribe === wd ? STR.bribed : patrolWin(wd).map((h) => fmtH(h) + '–' + fmtH(h + 1)).join('、');
    K.log(tx(STR.probed, { epi: epiText(g), tier: STR.tier[goodsTier(g)], kin: g.kin || isFresh(g) ? STR.kinSign : '', w: win }));
    K.commit(); return true;
  }
  function dig(id) {
    const y = X(), g = byId(id || y.sel); if (!here() || !g) return fail();
    if (!g.slots.length) return fail(STR.empty);
    if (y.cur && y.cur.g !== g.id) leaveCur();
    y.sel = g.id;
    const h = digHours(), who = rollSeen(g, h, null, 0);
    K.passTime(h, { fat: digFat() + 2 * h, exposure: 'outdoor' }); if (S().dead) return K.commit();
    y.cur = { g: g.id, stage: 'dug', seen: null, method: null, opened: false, canTake: false, reported: false };
    g.dugDay = wday();
    K.log(tx(STR.dug, { h }) + (hasTool() ? '' : '（' + STR.noTool + '）'));
    onSeen(y.cur, who);
    K.commit(); return true;
  }
  function open(method) {
    const y = X(), cur = y.cur, g = cur && byId(cur.g), O = C.OPEN[method];
    if (!here() || !g || !O || cur.canTake) return fail();
    if (!g.slots.length) return fail(STR.empty);
    const who = rollSeen(g, O.h, method, 1 + g.took);
    K.passTime(O.h, { fat: 2 * O.h, exposure: 'outdoor' }); if (S().dead) return K.commit();
    onSeen(cur, who);
    cur.stage = 'opened'; cur.method = method; cur.opened = true; cur.canTake = true;
    K.log(STR.opened);
    // 一座墳一件 grave_rob，在開棺那一刻結算（再開棺再算一次）
    const L = LAW(); if (L) L.act('grave_rob', { seen: !!cur.seen, victim: [vTag(tOf(g))], jur: 'none', loc: NODE });
    TM.emit('grave.dig', { kind: 'yard', node: NODE }); // DEV-GUIDE-c（SPEC-GUIDE 4.3）：只發事件
    report(cur);
    window.SHL._debug.addCorrupt(O.cor);
    K.commit(); return true;
  }
  function mark(g, k) { return { o: g.kin || k === 'dogtag' ? 'family' : 'tomb', day: wday(), g: g.id, t: tOf(g), c: 'grave_rob' }; }
  function take(n) {
    const s = S(), y = X(), cur = y.cur, g = cur && byId(cur.g);
    if (!here() || !g || !cur.canTake) return fail();
    n = Math.max(1, Math.min(n | 0, takeMax(g), g.slots.length));
    const got = g.slots.splice(0, n), names = []; let broke = 0, coin = 0;
    got.forEach((x, i) => {
      if (x.k === 'coin') { coin += x.n; return; }
      let k = x.k;
      if (k !== 'dogtag' && C.OPEN[cur.method].broke && K.wrnd('grave:broke:' + g.id, s.t, i) < C.OPEN[cur.method].broke) { k += '_x'; broke++; }
      const it = { k, n: x.n, mark: mark(g, x.k) };
      K.addItem(it); names.push(D.ITEMS[k].name);
    });
    if (coin) { s.silver += coin; names.unshift('銅錢 ' + coin + ' 兩'); }
    g.took += n; cur.canTake = false;
    K.log(tx(STR.took, { what: names.join('、') }) + (broke ? tx(STR.broke, { n: broke }) : ''), 'good');
    // 8.1 屍變：開棺取物後、回填前判定；取件數用這座墳的累計
    const R = C.RISE;
    const p = Math.max(R.lo, Math.min(R.hi, R.base + C.OPEN[cur.method].rise + R.per * (g.took - 1) + (g.kind === 'nameless' ? R.nameless : 0) + (alertOn(wday()) ? R.alert : 0) + (K.seasonOf(s.t) === 1 ? R.summer : 0)));
    cur.riseP = p;
    if (K.wrnd('grave:rise:' + g.id, s.t, g.took) < p) {
      K.log(STR.rise, 'bad');
      window.SHL._debug.addCorrupt(R.fightCor);
      K.startCombat(g.took >= 3 ? ['corpse', 'corpse'] : ['corpse'], { type: 'event', ext: 'grave', act: 'rise', node: NODE });
    }
    K.commit(); return true;
  }
  function fill() {
    const y = X(), cur = y.cur, g = cur && byId(cur.g); if (!here() || !g) return fail();
    const who = rollSeen(g, C.FILL_H, null, 9);
    K.passTime(C.FILL_H, { fat: 2 * C.FILL_H, exposure: 'outdoor' }); if (S().dead) return K.commit();
    onSeen(cur, who); report(cur);
    g.state = 'dug'; y.cur = null;
    K.log(STR.filled);
    K.commit(); return true;
  }
  // 不回填就離開：墳敞著，次日 05:00 義莊巡查會發現
  function leaveCur() {
    const y = X(), cur = y.cur; if (!cur) return;
    const g = byId(cur.g); y.cur = null; if (!g) return;
    g.state = 'open'; g.openSeen = !!cur.seen; K.log(STR.left, 'bad');
  }

  // ================= 時間掛點：00:00 報官、05:00 巡查、渡口歸零、墓主不安消退 =================
  TM.on('time.newDay', () => {
    const s = S(); if (!s || !s.yard || !s.yard.yk02) return;
    const y = s.yard.yk02, L = LAW(), due = y.reports.filter((r) => r.due <= s.t);
    if (!due.length) return;
    y.reports = y.reports.filter((r) => r.due > s.t);
    if (L) due.forEach(() => L.addW('wang', 'grave_rob', {}));
    K.log(STR.report, 'bad');
  });
  TM.on('time.phase', (e) => {
    const s = S(); if (!s || e.to !== 'dawn') return;
    const wd = TM.wdayOf(e.t);
    if (s.graves && s.graves.yk02) {
      const y = X(); let found = 0;
      s.graves.yk02.forEach((g) => { if (g.state !== 'open' || (y.cur && y.cur.g === g.id)) return; found++; g.state = 'dug'; if (g.openSeen) grudge(1); g.openSeen = false; });
      if (found) { y.alertUntil = Math.max(y.alertUntil, wd + C.ALERT_DAYS); K.log(tx(STR.inspect, { d: C.ALERT_DAYS }), 'bad'); }
    }
    if (s.tombUnrest) { const T = s.tombUnrest.fz09; if (T.u > 0 && wd - T.lastGreedDay >= C.U_DECAY) { T.u--; T.lastGreedDay = wd; K.log(tx(STR.calm, { u: T.u })); } }
  });

  // ================= 義莊窯邊廬：歸還、收買、殺守墓人（6.4、7.2–7.4） =================
  const yzOpen = () => { const m = TM.minOfDay(S().t); return m >= C.YZ_HOURS[0] && m < C.YZ_HOURS[1]; };
  function graveGood(it) { const mk = G.markOf(it); return !!mk && (mk.o === 'tomb' || (mk.o === 'family' && !!mk.g)); }
  function retCount() { return S().pack.reduce((a, it) => a + (it && graveGood(it) ? (it.k === 'eq' ? 1 : it.n) : 0), 0); }
  function giveBack() {
    const s = S(), L = LAW(); if (!here()) return fail();
    if (!yzOpen()) return fail(STR.yzShut);
    if (!retCount()) return fail(STR.retNone);
    s.pack.forEach((it, i) => {
      if (!it || !graveGood(it)) return;
      const t = G.markOf(it).t || C.T.plain, n = it.k === 'eq' ? 1 : it.n;
      for (let j = 0; j < n; j++) if (L) L.act('grave_ret_' + tKey(t), { seen: true });
      s.pack[i] = null;
    });
    grudge(-1);
    K.log(STR.retDone, 'good'); K.commit(); return true;
  }
  const canT = (a) => { const N = window.SHL_NPC; return !N || !N.canTarget || N.canTarget(a, 'np_keeper').ok; }; // SPEC-CHILD：對人的動作先過共用判定
  // DEV-NPC-B2（SPEC-NPC-B 4.6）：守墓人在不在跟 NPC 人事同步：出缺到補位日（3–10 日）為止不在，之後新人就回來（灰窯鎮下次結算才寫進人事）；沒有 NPC 系統時照舊讀 keeper
  const keeperGone = () => { const N = window.SHL_NPC, st = N && N._t && S().world && S().world.np && S().world.np.seats.seat_hy_keeper; return st ? N.vacant('np_keeper') && st.until > K.dayOf(S().t) : X().keeper === 'dead'; };
  function bribe() {
    const s = S(), y = X(); if (!here() || keeperGone() || !canT('bribe')) return fail();
    if (!yzOpen()) return fail(STR.yzShut);
    if (y.bribe === wday()) return fail(STR.bribeHave);
    if (s.yzGrudge >= C.BRIBE_GRUDGE) return fail(STR.bribeNo);
    if (s.silver < C.BRIBE) return fail('銀兩不足。');
    s.silver -= C.BRIBE; y.bribe = wday();
    K.log(STR.bribeDone, 'good'); K.commit(); return true;
  }
  function attackKeeper() {
    if (!here() || keeperGone() || !canT('kill')) return fail();
    K.startCombat(['keeper'], { type: 'event', ext: 'grave', act: 'keeper', node: NODE });
    K.commit(); return true;
  }
  function keeperKilled() {
    const y = X(), L = LAW();
    y.keeper = 'dead'; y.keeperDeadDay = wday(); y.bribe = -99;
    y.reports = y.reports.filter((r) => r.by !== 'keeper'); // 目擊者在 00:00 前被殺則不報
    if (L) L.act('kill_innocent', { victim: ['post'], seen: false, jur: 'none', loc: NODE });
    const NP = window.SHL_NPC; if (NP && NP.kill) NP.kill('np_keeper', { cause: 'player', by: 'player' });
    K.log(STR.killDone, 'bad');
  }
  function combatEnd(ctx, how) {
    if (ctx.act === 'keeper' && how === 'win') keeperKilled();
    if (ctx.act === 'rise' && how !== 'win') { leaveCur(); return K.enterNode('guyao'); } // 屍變撤退＝不回填就離開
    K.enterNode(NODE);
  }
  K.ext('grave', { choose: () => {}, done: () => K.enterNode(NODE), combatEnd });

  // ================= 進出子場景 =================
  function toYard() { const s = S(); if (s.loc !== 'guyao' || s.scene !== 'dungeon' || s.dead) return false; list(); K.enterNode(NODE); K.commit(); return true; }
  function back() { const s = S(); if (s.loc !== NODE || s.combat) return false; leaveCur(); K.enterNode('guyao'); K.commit(); return true; }
  function ferryKnown() {
    const s = S(); X();
    if (!s.ferry.known && ((s.found && s.found.fuzhao >= 4) || (s.black && s.black.rep >= C.FERRY_REP))) s.ferry.known = true;
    return s.ferry.known;
  }
  function toFerry() { const s = S(); if (s.loc !== 'fuzhao' || s.scene !== 'wild' || !ferryKnown()) return false; K.enterNode(C.FERRY); K.commit(); return true; }
  function fromFerry() { const s = S(); if (s.loc !== C.FERRY || s.scene !== 'wild') return false; K.enterNode('fuzhao'); K.commit(); return true; }
  // game.js toMap() 的掛點：子場景沒有地圖邊，回地圖時人算在母節點
  function toMap() { const s = S(); if (s.loc === NODE) { leaveCur(); s.loc = 'guyao'; } else if (s.loc === C.FERRY) s.loc = 'fuzhao'; }

  // ================= 沼地渡口（6.2；black.js 的 black:'ferry' 渠道呼叫） =================
  function ferryDay() { const f = (X(), S().ferry), wd = wday(); if (f.day !== wd) { f.day = wd; f.got = 0; } return f; }
  const ferryVal = (it) => D.PRICES.duyin[it.k] || 0;
  function ferryMult(it) { return graveGood(it) ? C.FERRY_M : 0; }
  function ferryQty(it, n) { const v = ferryVal(it); return v ? Math.max(0, Math.min(n, Math.floor((C.FERRY_CAP - ferryDay().got) / v))) : 0; }
  function ferryBefore(it) {
    if (!ferryMult(it)) { K.log(STR.ferryRefuse, 'bad'); return 'emit'; }
    if (ferryQty(it, 1) < 1) { K.log(tx(STR.ferryCap, { got: ferryDay().got, cap: C.FERRY_CAP }), 'bad'); return 'emit'; }
    return null;
  }
  function ferryAfter(it, n) { ferryDay().got += ferryVal(it) * n; }

  // ================= 無名古塚：盜洞、古物槽、墓主不安（第 9 節） =================
  // DEV-DUN-d：古塚改成新制地城（SPEC-DUN 8.2）。古物槽是地城裡的固定房（壁龕、陪葬坑在死路，槨在王房，js/dun_gen.js 放），
  //   條件從「該層勝利」改成「人站在那一房」（槨在王房，打倒墓主才站得進去）；盜洞在門口付錢，直接到第 2 層的盜洞口（也算樓梯，能撤出）
  const DUN = () => window.SHL_DUN;
  const inTomb = () => { const s = S(); return s.loc === C.TOMB && s.scene === 'dungeon' && !s.dead && !s.combat; };
  function run() { const T = TU(), d = K.dayOf(S().t); if (!T.run || T.run.day !== d) T.run = { day: d, robbed: false }; return T.run; }
  // 墓主不安：守墓俑、墓主 hp ×(1＋0.15u)、傷害 ×(1＋0.10u)（game.js rollIntent 讀 e.dmgMul）；跟菁英、深層倍率疊乘
  TM.on('combat.start', (e) => {
    const c = e.ctx; if (!S() || c.type !== 'dun' || c.node !== C.TOMB) return;
    const u = TU().u; if (!u) return;
    e.enemies.forEach((en) => {
      if (!C.TOMB_ENEMIES.includes(en.id)) return;
      const m = 1 + C.U_DMG * u;
      en.hp = en.max = Math.round(en.max * (1 + C.U_HP * u)); en.dmgMul = (en.dmgMul || 1) * m;
      if (en.intent && en.intent.range) en.intent.range = en.intent.range.map((x) => Math.round(x * m));
    });
  });
  // 盜洞：在古塚門口（還沒進去），這一輪還沒清空
  function holeOk() { const s = S(); return inTomb() && !!DUN() && !DUN().cur() && !DUN().rec(C.TOMB).cleared; }
  function hole() {
    const s = S(); if (!holeOk()) return fail();
    if (s.silver < C.HOLE_FEE) return fail('銀兩不足。');
    s.silver -= C.HOLE_FEE;
    K.log(STR.holeDone);
    if (!ferryKnown()) { s.ferry.known = true; K.log(STR.ferryKnown, 'good'); }
    if (K.wrnd('grave:trap', s.t, 0) < C.TRAP_P) {
      const hp = Math.round(C.TRAP_HP * K.maxHp()); s.hp -= hp; K.log(tx(STR.holeTrap, { hp }), 'bad');
      window.SHL._debug.addCorrupt(C.TRAP_COR); if (K.checkDeath()) return K.commit();
    }
    DUN().enterAt(1, 'hole'); // 第 2 層的盜洞口
    K.commit(); return true;
  }
  const SLOTS = ['niche', 'pit', 'main'];
  // 站在哪一個古物槽房（沒有＝null）
  function slotHere() { const rm = inTomb() && DUN() && DUN().roomHere(); return rm && rm.k === 'slot' ? rm.d.slot : null; }
  function slotOk(which) { const T = TU(); return slotHere() === which && wday() >= T.restock[which]; }
  function tombTake(which, n) {
    const s = S(), T = TU(), r = run(), L = LAW(); if (!SLOTS.includes(which) || !slotOk(which)) return fail();
    n = which === 'main' ? Math.max(1, Math.min(C.MAIN_MAX, n | 0)) : 1;
    const ks = [];
    for (let i = 0; i < n; i++) {
      const u = K.wrnd('grave:tomb:' + which, s.t, i);
      ks.push(which === 'niche' ? 'relic_lo' : which === 'pit' ? (u < C.PIT_MID ? 'relic_lo' : 'relic_mid') : (u < C.MAIN_HI ? 'relic_hi' : 'relic_mid'));
    }
    ks.forEach((k) => K.addItem({ k, n: 1, mark: { o: 'tomb', day: wday(), g: 'fz09-' + which, t: C.T.ancient, c: 'grave_rob' } }));
    K.log(tx(STR.took, { what: ks.map((k) => D.ITEMS[k].name).join('、') }), 'good');
    const dig1 = !r.robbed; // DEV-GUIDE-c：這一趟第一次動古塚的東西
    if (!r.robbed) { r.robbed = true; if (L) L.act('grave_rob', { seen: false, victim: ['g_ancient'], jur: 'none', loc: C.TOMB }); } // 每趟一件，地城裡沒人看見
    if (dig1) TM.emit('grave.dig', { kind: 'tomb', node: C.TOMB }); // DEV-GUIDE-c（SPEC-GUIDE 4.3）：只發事件
    T.restock[which] = wday() + C.RESTOCK;
    if (which === 'main' && n > 2) {
      T.u = Math.min(C.U_MAX, T.u + (n - 2)); T.lastGreedDay = wday();
      window.SHL._debug.addCorrupt(n - 2); K.log(tx(STR.greed, { u: T.u }), 'bad');
    }
    K.commit(); return true;
  }

  // ================= 畫面 =================
  const btn = (v, label, note, dis, tid) => '<button class="btn' + (dis ? ' dis' : ' gold') + '"' + (dis ? ' disabled' : '') + ' style="height:26px;align-self:flex-start" data-a="grave" data-v="' + v + '" data-testid="' + tid + '" title="' + esc(note || '') + '">' + label + (note ? '<small style="margin-left:6px;font-weight:400">' + esc(note) + '</small>' : '') + '</button>';
  const colH = (inner, pos) => '<div style="position:absolute;' + pos + ';display:flex;flex-direction:column;gap:4px;z-index:5" data-testid="grave-acts">' + inner + '</div>';
  const TILE = { nameless: '碑', commoner: '名', child: '夭', fresh: '新' };
  function yardHtml(st) {
    const y = X(), gs = list(), sel = byId(y.sel), cur = y.cur, wd = wday();
    let h = '<div style="position:absolute;left:8px;top:40px;width:470px;display:flex;flex-wrap:wrap;gap:3px;z-index:4" data-testid="grave-list">';
    gs.forEach((g) => {
      const k = kindOf(g), empty = !g.slots.length, on = sel && sel.id === g.id;
      h += '<button class="btn' + (on ? ' gold' : '') + '" style="width:54px;height:34px;padding:0;font-size:11px;line-height:1.1' + (empty ? ';opacity:.45' : g.state === 'open' ? ';color:#c55' : '') + '" data-a="grave" data-v="sel:' + g.id + '" data-testid="grave-tile-' + g.id + '" title="' + STR.kind[k] + '・' + (empty ? STR.state.empty : STR.state[g.state]) + '">' + TILE[k] + '<br>' + esc(g.epitaph.name || '無名') + '</button>';
    });
    h += '</div>';
    // 右欄：選中的墳與步驟、義莊
    let r = '<div class="pill" style="position:static" data-testid="grave-yard-info">' + tx(STR.grudge, { n: st.yzGrudge || 0 }) + (alertOn(wd) ? '・' + tx(STR.alert, { d: Math.max(y.alertUntil, y.keeper === 'dead' ? y.keeperDeadDay + C.KEEPER_DEAD_DAYS : 0) + 1 }) : '') + '</div>';
    if (sel) {
      const k = kindOf(sel), dugHere = cur && cur.g === sel.id;
      r += '<div class="pill" style="position:static;white-space:normal;max-width:300px" data-testid="grave-sel">' + STR.kind[k] + (isFresh(sel) ? '（' + STR.freshTag + '）' : '') + '・' + (sel.slots.length ? STR.state[sel.state] : STR.state.empty) + (sel.probe !== null ? '・' + esc(epiText(sel)) + '・' + STR.tier[goodsTier(sel)] : '') + '</div>';
      r += btn('probe', STR.probe, '半小時・碑文、陪葬、今晚夜巡', false, 'grave-probe');
      if (!dugHere) r += btn('dig', STR.dig, digHours() + ' 小時・疲 +' + Math.round(digFat()) + (hasTool() ? '' : '・' + STR.noTool), !sel.slots.length, 'grave-dig');
      else {
        if (!cur.canTake && sel.slots.length) { r += btn('open:quick', STR.open + '・' + STR.quick, '半小時・吵、損貨', false, 'grave-open-quick'); r += btn('open:fine', STR.open + '・' + STR.fine, '1 小時・安靜、不損', false, 'grave-open-fine'); }
        if (cur.canTake) for (let n = 1; n <= Math.min(takeMax(sel), sel.slots.length); n++) r += btn('take:' + n, STR.take + ' ' + n + ' 件', n > 1 ? '屍變 +' + (n - 1) * 10 + '%' : '', false, 'grave-take-' + n);
        r += btn('fill', STR.fill, '半小時', false, 'grave-fill');
      }
    }
    r += '<div class="pill" style="position:static;margin-top:6px">' + STR.yz + '・' + (keeperGone() ? STR.keeperDead : tx(STR.keeper, { name: (window.SHL_NPC && window.SHL_NPC.labelText('np_keeper')) || D.NPCS.np_keeper.name })) + '</div>';
    r += btn('ret', STR.ret, tx(STR.retNote, { n: retCount() }), !retCount() || !yzOpen(), 'grave-ret');
    if (!keeperGone()) {
      r += btn('bribe', STR.bribe, y.bribe === wd ? STR.bribeHave : tx(STR.bribeNote, { n: C.BRIBE }), !yzOpen() || y.bribe === wd, 'grave-bribe');
      r += btn('kill', STR.kill, STR.killNote, false, 'grave-kill');
    }
    r += btn('back', STR.back, cur ? STR.leave : STR.backNote, false, 'grave-back');
    return h + colH(r, 'right:6px;top:40px;width:300px;align-items:flex-start');
  }
  function wildHtml(st) {
    if (st.loc === NODE) return yardHtml(st);
    if (st.loc === 'fuzhao' && ferryKnown()) return colH(btn('ferry', STR.toFerry, STR.toFerryNote, false, 'grave-ferry'), 'right:6px;top:100px;align-items:flex-end');
    if (st.loc === C.FERRY) return colH(btn('ferryBack', STR.ferryBack, '', false, 'grave-ferry-back') + '<span class="pill" style="position:static" data-testid="grave-ferry-cap">今日已收 ' + ferryDay().got + '/' + C.FERRY_CAP + ' 兩</span>', 'right:6px;top:40px;align-items:flex-end');
    return '';
  }
  const dgRow = (inner) => (inner ? '<div style="position:absolute;left:60px;top:356px;display:flex;gap:6px;align-items:center;z-index:5" data-testid="grave-dg">' + inner + '</div>' : '');
  function dungeonHtml(st) { return dgRow(dgInner(st)); }
  // 門口：去墳場（古窯）；古塚的墓主不安與盜洞
  function dgInner(st) {
    if (st.loc === 'guyao') return '<button class="btn gold" data-a="grave" data-v="yard" data-testid="grave-yard" title="' + STR.toYardNote + '">' + STR.toYard + '</button>';
    if (st.loc !== C.TOMB) return '';
    const T = TU(); let h = '';
    if (T.u) h += '<span class="pill" style="position:static" data-testid="grave-unrest">' + tx(STR.unrest, { u: T.u }) + '</span>';
    if (holeOk()) h += '<button class="btn gold" data-a="grave" data-v="hole" data-testid="grave-hole" title="' + tx(STR.holeNote, { n: C.HOLE_FEE }) + '">' + STR.hole + '（' + C.HOLE_FEE + ' 兩）</button>';
    return h;
  }
  // 地城裡站在古物槽房：目前格的鈕（js/ui_dun.js 放進目前格）
  function slotActs() {
    const w = slotHere(); if (!w) return '';
    if (wday() < TU().restock[w]) return '<button class="btn dis" disabled data-testid="grave-slot-' + w + '">' + STR.slot[w] + '・' + STR.slotEmpty + '</button>';
    if (w !== 'main') return '<button class="btn gold" data-a="grave" data-v="slot:' + w + '" data-testid="grave-slot-' + w + '">' + STR.slot[w] + '・' + STR.slotTake + '</button>';
    let h = ''; for (let n = 1; n <= C.MAIN_MAX; n++) h += '<button class="btn gold" data-a="grave" data-v="main:' + n + '" data-testid="grave-main-' + n + '">' + tx(STR.mainTake, { n }) + '</button>';
    return h;
  }
  function uiAct(v) {
    const [a, b] = String(v).split(':');
    switch (a) {
      case 'sel': return select(v.slice(4));
      case 'probe': return probe();
      case 'dig': return dig();
      case 'open': return open(b);
      case 'take': return take(+b);
      case 'fill': return fill();
      case 'back': return back();
      case 'yard': return toYard();
      case 'ferry': return toFerry();
      case 'ferryBack': return fromFerry();
      case 'ret': return giveBack();
      case 'bribe': return bribe();
      case 'kill': return attackKeeper();
      case 'hole': return hole();
      case 'slot': return tombTake(b, 1);
      case 'main': return tombTake('main', +b);
    }
    return false;
  }

  return {
    C, X, list, byId, tOf, kindOf, isFresh, goodsVal, goodsTier, epiText, patrolWin, lamAt, exposure, alertOn, digHours, digFat,
    select, probe, dig, open, take, fill, leaveCur, giveBack, bribe, attackKeeper, keeperKilled, toYard, back, toFerry, fromFerry, toMap, ferryKnown,
    ferryMult, ferryQty, ferryBefore, ferryAfter, ferryDay, hole, holeOk, tombTake, run, wildHtml, dungeonHtml, uiAct, graveGood, slotHere, slotActs,
  };
})();
