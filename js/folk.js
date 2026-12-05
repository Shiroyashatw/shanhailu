/* 《山海錄》DEV-FOLK 畫面上的每個人都是一個有名字的人：稱呼、性情、背包、搭話（docs/specs/handoff/DEV-FOLK.md）。模組叫 window.SHL_TOWNSFOLK（SHL_FOLK 已經被 js/stage3d_folk.js 的立體場景人物用掉）
 * 表在 js/folk_data.js（D.FOLK）。人是 js/npc.js 的人事記錄；這裡只回答「這個地點現在街上有誰、各自是誰、身上有什麼」，人事記錄的格式不改。
 * 人的鍵（S.street、對話面板的 who 都用它）：'p<pid>'＝居民（路人、巡邏兵、早市的客人）｜'np_*'＝有職位的人、固定人物（D.NPCS）｜SHL_CHILD.NPC＝孩子。
 * ・路人：NP().scene.pids（js/npc.js enter 挑的，不改）。巡邏兵、早市的客人：這個鎮的居民，世界擲骰挑，同一天同一批（記在 S.folk.r）；
 *   不夠就照 materialize 補人（算進那個鎮的人口帳，巡邏兵補的人氣味定成 soldier）。
 * ・性情：從人的 face（固定人物用 npc id）算出來，外貌特徵有性子的詞時照 TRAIT_TEMPER；不存檔。搭過話（met > 0）才看得到。
 * ・背包：職業 × 時段的表用世界擲骰抽（鍵＝人＋時段），再扣掉這個時段裡玩家從他身上拿走的（S.folk.t，換時段清掉）。
 * ・下手：規則在 js/black.js steal（對一個人、拿一列）；這裡給原因、性情係數、拿走的記錄。
 * 存檔：S.folk { r: { 鎮: { d 日, pat [pid], mk [pid] } }, t: { 人的鍵: { s 時段, rows [列] } } }；舊存檔沒有，用到才補。
 */
'use strict';
window.SHL_TOWNSFOLK = (function () {
  const G = window.SHL, D = window.SHL_DATA, TM = window.SHL_TIME;
  if (!G || !D.FOLK || !TM) return null;
  const K = G._k, F = D.FOLK, STR = F.STR;
  const N = () => window.SHL_NPC, CH = () => window.SHL_CHILD, BK = () => window.SHL_BLACK;
  const S = () => K.S;
  const tx = (s, o) => String(s).replace(/\{(\w+)\}/g, (m, k) => (o[k] === undefined ? m : o[k]));
  const hash = (s) => { let h = 0x811c9dc5; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return h >>> 0; };
  const PPL = () => (S().world && S().world.people) || {};
  const isRes = (key) => /^p\d+$/.test(String(key));
  const full = (p) => p.sur + p.given;

  // 時段：天候日（05:00 起，js/time.js wdayOf）× 四段（phaseOf：清晨、午後、傍晚、深夜）
  const phaseIx = (t) => F.PHASES.indexOf(TM.phaseOf(t));
  const slot = (t) => { t = t === undefined ? S().t : t; return TM.wdayOf(t) * 4 + phaseIx(t); };
  const RX = () => { const f = S().folk; return { r: (f && f.r) || {}, t: (f && f.t) || {} }; };   // 只讀：不建 S.folk（重畫、算名稱、算鈕都走這個）
  function X() {
    const s = S(); if (!s.folk || typeof s.folk !== 'object') s.folk = {};
    const f = s.folk; if (!f.r) f.r = {}; if (!f.t) f.t = {};
    const sl = slot(); Object.keys(f.t).forEach((k) => { if (f.t[k].s !== sl) delete f.t[k]; });   // 換時段：拿走的記錄清掉
    return f;
  }

  // ---------- 誰在街上 ----------
  // 從這個鎮的居民挑 n 個（不挑 avoid 裡的、孩子）；pref＝優先挑的；不夠照 materialize 補
  function pickRes(town, n, tag, pref, soldier, avoid) {
    const NX = N(), P = PPL(), d = K.dayOf(S().t), used = new Set(avoid || []), out = [];
    const all = Object.keys(P).map((k) => P[k]).filter((p) => p.status === 'res' && p.town === town && !NX.isKid(p) && !used.has(p.pid));
    [pref ? all.filter(pref) : all, pref ? all.filter((p) => !pref(p)) : []].forEach((pool, j) => {
      if (j && soldier) return;   // 巡邏兵：沒有兵丁就補人，不拿別的居民充數
      for (let i = 0; out.length < n && pool.length; i++) out.push(pool.splice(Math.floor(K.wrnd('folk:' + tag + j + ':' + town, d, i) * pool.length), 1)[0].pid);
    });
    while (out.length < n) { const p = NX._t.materialize(town, null); if (!p) break; if (soldier && p.smell !== 'soldier') { p.smell = 'soldier'; NX._t.touch(); } out.push(p.pid); }
    return out;
  }
  function sceneOf(st, peek) {
    const NX = N(); if (!NX || !st || st.scene !== 'town' || !NX.ensure()) return null;
    let sc = NX._t.np().scene; if (!peek && (!sc || sc.town !== st.loc)) { NX.enter(st.loc); sc = NX._t.np().scene; }   // 舊存檔：讀進來就在鎮上
    return sc && sc.town === st.loc ? sc : null;
  }
  // 巡邏兵：同一天同一批；人數照當下的 G.crowd（治安變了多的補上、少的不畫）
  function roster(town, walk) {
    const R = X().r, d = K.dayOf(S().t), c = G.crowd(town), n = (c && c.patrol) || 0; let r = R[town];
    if (!r || r.d !== d) r = R[town] = { d, pat: [], mk: null };
    if (r.pat.length < n) r.pat = r.pat.concat(pickRes(town, n - r.pat.length, 'pat' + r.pat.length, (p) => p.smell === 'soldier', true, walk.concat(r.pat, r.mk || [])));
    return r;
  }
  // 畫面上有誰：{ walk: 路人（第 k 個）, pat: 巡邏兵（第 k 個）, kid }，都是人的鍵
  // peek＝只看已經在街上的路人，不補人、不排巡邏兵（給每次重畫都會問的鈕用：重畫不能動到世界的人口池）
  function scene(st, peek) {
    st = st || S(); const out = { walk: [], pat: [], kid: null }, sc = sceneOf(st, peek); if (!sc) return out;
    const P = PPL(), c = G.crowd(st.loc), na = (c && c.anon) || 0, np = (c && c.patrol) || 0;
    if (peek) { out.walk = sc.pids.slice(0, na).filter((pid) => P[pid]).map((pid) => 'p' + pid); return out; }
    // 路人＝進鎮時放的那幾個（js/npc.js enter）；之後人數變多（繁榮、治安變了）從居民補上，記回 scene.pids
    if (sc.pids.length < na) { const r0 = X().r[st.loc], av = sc.pids.concat(r0 && r0.d === K.dayOf(st.t) ? r0.pat.concat(r0.mk || []) : []); sc.pids.push(...pickRes(st.loc, na - sc.pids.length, 'walk' + sc.pids.length, null, false, av)); N()._t.touch(); }
    const r = roster(st.loc, sc.pids);
    out.walk = sc.pids.slice(0, na).filter((pid) => P[pid]).map((pid) => 'p' + pid);
    out.pat = r.pat.filter((pid) => P[pid] && !sc.pids.includes(pid)).slice(0, np).map((pid) => 'p' + pid);
    const C = CH(); if (C && C.streetOn(st)) out.kid = C.NPC;
    return out;
  }
  // 斜視角早市的客人（n 個）：不跟路人、巡邏兵重複
  function market(n) {
    const st = S(), sc = sceneOf(st); if (!sc) return [];
    const r = roster(st.loc, sc.pids);
    if (!r.mk || r.mk.length < n) r.mk = pickRes(st.loc, n, 'mk', null, false, sc.pids.concat(r.pat));
    return r.mk.filter((pid) => PPL()[pid]).map((pid) => 'p' + pid);
  }
  const isPat = (pid) => { const st = S(), r = RX().r[st.loc]; return !!r && r.d === K.dayOf(st.t) && r.pat.includes(pid); };

  // ---------- 這個人是誰 ----------
  function temperOf(traits, seed) { for (const t of traits || []) if (F.TRAIT_TEMPER[t]) return F.TRAIT_TEMPER[t]; return F.TEMPERS[(seed >>> 5) % F.TEMPERS.length]; }
  function who(key) {
    if (!key) return null;
    const NX = N(), C = CH(), st = S();
    let p = null, job, role = '';
    if (C && key === C.NPC) { p = C.curKid() || (C.streetOn(st) ? C.streetKid(st.loc) : null); if (!p) return null; job = 'kid'; }
    else if (isRes(key)) { p = PPL()[String(key).slice(1)] || null; if (!p) return null; job = p.smell; if (isPat(p.pid)) role = STR.patrol; }
    else if (D.NPCS[key] && !F.PLACES.includes(key)) { p = NX ? NX.holderOf(key) : null; job = (p && p.smell) || F.FIXED[key] || 'trader'; }
    else return null;
    const face = p ? p.face : hash(key), traits = p ? p.traits || [] : [];
    return { key, p, job, role, kid: job === 'kid', npc: D.NPCS[key] ? key : null, face, traits, temper: temperOf(traits, face) };
  }
  function nameOf(key) {
    const o = typeof key === 'object' ? key : who(key); if (!o) return '';
    const NX = N(), p = o.p;
    if (o.kid) return full(p) + '・' + STR.kid;
    if (o.npc) { const L = NX && NX.label(o.npc); if (L) return NX.labelText(o.npc); const NP = D.NPCS[o.npc]; return NP.name + '・' + (NP.title || F.JOB[o.job]); }
    const nk = p.met >= 3 && p.nick && NX ? '・' + D.NPC_STR.nick.replace('{nick}', NX.nickStr(p)) : '';
    return o.role ? o.role + '　' + full(p) + nk : full(p) + nk + '・' + F.JOB[o.job];
  }
  const idOf = (o) => (o.kid ? STR.kid : o.role || (o.npc && N() && N().label(o.npc) ? N().label(o.npc).role : '') || F.JOB[o.job] || '');
  // 搭過話才看得到性情：有人事記錄看 met；沒有的看閒談過幾次（S.talk）
  const known = (o) => (o.p ? (o.p.met || 0) > 0 : (S().talk[o.key] || 0) > 0);
  const temperText = (o) => (known(o) ? F.TEMPER[o.temper] : STR.unknown);

  // ---------- 背包 ----------
  function seasonHerb(u) {
    const CD = window.SHL_CRAFT_DATA, s = TM.seasonOf(S().t);
    const L = ((CD && CD.SPAWNS) || []).filter((x) => x.when && x.when.season && x.when.season.includes(s) && D.ITEM_CLASS[x.item] === 'herb').map((x) => x.item);
    const pool = L.length ? L : F.SEASON_HERB; return pool[Math.floor(u * pool.length)];
  }
  // 錢袋照舊規則乘這個鎮的繁榮係數（P ÷ 50，夾 0.6–1.4；跟 js/black.js purseMul 同一條）
  function purseMul(tid) { const T = S().world && S().world.towns, P = T && T[tid] ? T[tid].P : null, Q = D.BLACK && D.BLACK.STEAL && D.BLACK.STEAL.streetP; return P === null || P === undefined || !Q ? 1 : Math.min(Q[2], Math.max(Q[1], P / Q[0])); }
  // 這個人在第 sl 個時段身上本來有什麼：[{ rk: 'purse', silver } | { rk: 物品, k, n }]
  function rawBag(o, sl) {
    const T = F.BAG[o.job] || F.BAG.drifter, ix = ((sl % 4) + 4) % 4;
    let e = T[F.PHASES[ix]], s0 = sl; if (e.same) { s0 = sl - ix + F.PHASES.indexOf(e.same); e = T[e.same]; }
    const u = (i) => K.wrnd('folk:bag:' + o.key, s0, i), M = F.MUL[o.temper] || {}, rows = [];
    const silver = Math.round((e.s[0] + Math.floor(u(0) * (e.s[1] - e.s[0] + 1))) * (M.s || 1) * purseMul(o.p ? o.p.town : S().loc));
    if (silver > 0) rows.push({ rk: 'purse', silver });
    const cap = o.kid ? F.KID_ITEMS : F.MAX_ITEMS; let n = 0;
    e.it.forEach((x, j) => {
      if (n >= cap || u(1 + 3 * j) >= x[1]) return;
      const k = x[0] === '$season' ? seasonHerb(u(3 + 3 * j)) : x[0];
      if (!D.ITEMS[k] || rows.some((r) => r.rk === k)) return;
      rows.push({ rk: k, k, n: x[2] + Math.floor(u(2 + 3 * j) * (x[3] - x[2] + 1)) }); n++;
    });
    return rows;
  }
  function bag(key) {
    const o = typeof key === 'object' ? key : who(key); if (!o) return [];
    const tk = RX().t[o.key], sl = slot();
    return rawBag(o, sl).filter((r) => !(tk && tk.s === sl && tk.rows.includes(r.rk)));
  }
  const purseWord = (n) => F.PURSE.find((x) => n <= x[0])[1];
  const rowText = (r) => (r.rk === 'purse' ? tx(STR.purse, { w: purseWord(r.silver) }) : D.ITEMS[r.k].name + ' ×' + r.n);
  function take(key, rk, sl) { const f = X(), t = f.t[key]; sl = sl === undefined ? slot() : sl; if (sl !== slot()) return; f.t[key] = { s: sl, rows: (t && t.s === sl ? t.rows : []).concat(rk) }; }

  // ---------- 下手：原因、係數（規則在 js/black.js steal） ----------
  const hitToday = (key) => { const B = BK(); return !!B && B.X().stole['f:' + key] === TM.wdayOf(S().t); };
  function stealWhy(key, rk) {
    const st = S(), o = typeof key === 'object' ? key : who(key), B = BK(), NX = N(); if (!o || !B) return STR.noTown;
    const ct = NX && NX.canTarget ? NX.canTarget('pickpocket', o.p || null) : { ok: true }; if (!ct.ok) return ct.text;
    if (st.townTab) return STR.counter;   // 在店裡跟你說話的都站在櫃台後面；要偷店裡的東西走貨架
    if (st.scene !== 'town' || !B.C.STEAL.towns.includes(st.loc)) return STR.noTown;
    if (hitToday(o.key)) return STR.done;
    if (rk && !bag(o).some((r) => r.rk === rk)) return STR.gone;
    return '';
  }
  const pMul = (key) => { const o = typeof key === 'object' ? key : who(key); return o ? (F.MUL[o.temper] || {}).p || 1 : 1; };
  const dMul = (key) => { const o = typeof key === 'object' ? key : who(key); return o ? ((F.MUL[o.temper] || {}).d || 1) * (o.role === STR.patrol ? F.PATROL_D : 1) : 1; };
  // 原本街上那顆「扒錢袋」：找一個今天還沒下過手的路人，拿他的錢袋
  // fill＝玩家真的按下去（可以照常放人上街）；只是算鈕能不能按的用 peek，不動人口池
  function anyPurse(fill) { const k = scene(null, !fill).walk.find((x) => !stealWhy(x, 'purse')); return k ? { key: k, rk: 'purse' } : null; }

  // ---------- 搭話 ----------
  function line(o) {
    const sl = slot(), u = (i) => K.wrnd('folk:say:' + o.key, sl, i), ph = TM.phaseOf(S().t);
    const J = ((F.LINES.job[o.job] || {})[ph]) || [], T = F.LINES.temper[o.temper] || [];
    const L = J.length && (u(0) < F.SAY_JOB_P || !T.length) ? J : T;
    return L[Math.floor(u(1) * L.length)] || '……';
  }
  // 不花時間；同一個人同一個時段說同一句；算見過一次面（js/npc.js meetP）
  function talk(key) {
    const st = S(), o = who(key); if (!o || st.scene !== 'town' || st.dead) return null;
    const text = line(o); if (o.p && N()) N()._t.meetP(o.p);
    st.say = { npc: key, text }; K.commit(); return text;
  }
  // 打開這個人的小窗（對話面板）：有名字的街上人物照原本點他（打招呼、算見面）；孩子照原本；其他直接開
  function open(key) {
    const st = S(), C = CH(), P = G.place(); if (!st || st.scene !== 'town' || st.dead) return;
    if (C && key === C.NPC) return C.act('open');
    if (D.NPCS[key] && P && P.street.includes(key) && !st.townTab) return G.streetTalk(key);
    if (!who(key)) return;
    st.street = key; st.say = null; K.emit();
  }
  function act(v) { const i = String(v).indexOf(':'), a = String(v).slice(0, i), key = String(v).slice(i + 1); if (a === 'open') return open(key); if (a === 'talk') return talk(key); }

  return { slot, scene, market, roster, RX, who, nameOf, idOf, known, temperText, bag, rawBag, rowText, purseWord, take, stealWhy, pMul, dMul, anyPurse, talk, line, open, act, hitToday, X };
})();
