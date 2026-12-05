/* 《山海錄》鎮上的孩童（DEV-CHILD；依據 docs/specs/SPEC-CHILD.md v0.1；Q1–Q6 取建議）
 * 共用判定 SHL_NPC.canTarget 在 js/npc.js；常數與動作分類在 js/npc_data.js；字串在 js/child_data.js。本檔：
 *   孩童的人口帳：np.pop[鎮].kid = { 出生年: 人數 }（latent，跟成人的 lat 分開）、np.pop[鎮].kk（序號）；不占 8,000 上限、不進成人的帳。
 *     開局每鎮 KID_CAP 人（6–15 歲均勻，擲骰標籤 npc:kid0:）；每日隨家遷入 Poisson(0.20 × 上限 / 120)；年遷出 5%（全家搬走）；不死（Q1）。
 *     滿 16：放進 pop.gw（出生年），由 npc.js 的成人日結頂外來名額（有缺額才留下，Q4）；實體化且 met ≥ 1 或 tie 的直接留下（makeRoom）。
 *   實體化的孩子是一般的人記錄（完整記錄，不帶種子序號）；85% 有家（kin 指向同鎮 22–50 歲的居民、姓跟他），15% 在收留者那裡（ref）。
 *   父母死了：ref、kin 清掉、搬到收留者的鎮；父母被帶走（入獄、通緝、失蹤）：ref、kin 保留，回來就回家；父母遷走：孩子跟著走。
 *   乞兒位（Q3）：10–15 歲的孩童位，滿 16 離開街頭成居民，位子由該鎮孩童補（npc.js fill 呼叫 kidFill）。
 *   街上可點的孩子（灰窯、渡陰白天；黃昏、時疫減半；兇名不出來）：占一個匿名路人名額（不加人數）；點了才挑人（畫面不改存檔）。
 *   對話框只有 care 類按鈕；其他系統插進來的按鈕先過 canTarget（沒寫 data-act 的一律當 normal，對孩童不出現）。
 *   幫了孩子記在父母身上（relAdd；沒有時記 met）；小事件 K1–K5 掛在 js/dyn_town.js 的 DEF 上（自己擲骰、只活一天，不擠掉既有事件）；
 *   收留者（救苦棚、遺屬會）掛在窯神廟與渡陰募兵處的「動靜」裡。
 * 擲骰一律世界擲骰（K.wrnd，標籤 npc:kid*／kid:*），不動 S.rng 與成人的擲骰流。 */
'use strict';

window.SHL_CHILD = (function () {
  const G = window.SHL, D = window.SHL_DATA, TM = window.SHL_TIME, N = window.SHL_NPC;
  if (!G || !N || !D.CHILD_STR) return null;
  const K = G._k, C = D.NPC, STR = D.CHILD_STR, T = N._t, SEATS = D.SEATS;
  const NPC_ID = 'np_kid'; // S.street 用的記號（不進 D.NPCS）
  const S = () => K.S;
  const ok = () => !!(S() && S().world && S().world.np && S().world.people);
  const NP = () => S().world.np;
  const PPL = () => S().world.people;
  const today = () => K.dayOf(S().t);
  const full = (p) => p.sur + p.given;
  const LIVE = { on: 1, acting: 1, res: 1 };
  const alive = (p) => !!p && !!LIVE[p.status];
  const tx = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v && v[k] !== undefined ? v[k] : m));
  const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const TOWNS = () => C.TOWNS.filter((t) => C.KID_CAP[t] && NP().pop[t]);
  const YEAR = 120, GROW = 16 * YEAR;
  const LAW = () => window.SHL_LAW, FAV = () => window.SHL_FAVOR;

  // ================= 孩童的人口帳 =================
  function KL(t) {
    const P = NP().pop[t];
    if (!P.kid) { // 開局（或新開的大區）：一次生滿；只用 npc:kid0: 標籤
      P.kid = {}; P.kk = 0; const d = today();
      for (let i = 0; i < (C.KID_CAP[t] || 0); i++) { const a = C.AGE_KID[0] + Math.floor(K.wrnd('npc:kid0:' + t, i, 0) * 10); const c = Math.floor((d - a * YEAR - Math.floor(K.wrnd('npc:kid0:' + t, i, 1) * YEAR)) / YEAR); P.kid[c] = (P.kid[c] || 0) + 1; }
      T.touch();
    }
    return P.kid;
  }
  function kidsIn(t) { const out = [], P = PPL(); for (const id in P) { const q = P[id]; if (alive(q) && q.town === t && N.isKid(q)) out.push(q); } return out; }
  function latKids(t) { let n = 0; const L = KL(t); for (const c in L) n += L[c]; return n; }
  function count(t) { return latKids(t) + kidsIn(t).length; }
  function initAll() { if (ok()) TOWNS().forEach(KL); }
  const f0 = N.fields; N.fields = (st) => { f0(st); initAll(); }; // game.js 開新局時呼叫 NPC.fields

  // 從孩童 latent 實體化一個（o.min：至少幾歲；o.family：一定要有家）
  function materialize(t, o) {
    o = o || {}; const L = KL(t), d = o.d || today(), P = NP().pop[t];
    let keys = Object.keys(L).sort();
    if (o.min) { const k2 = keys.filter((c) => d - (+c * YEAR + YEAR) >= o.min * YEAR); if (k2.length) keys = k2; }
    if (!keys.length) return null;
    const k = P.kk++, c = T.pickW(keys.map((x) => [x, L[x]]), K.wrnd('npc:kidc:' + t, k, 0));
    if (!--L[c]) delete L[c];
    const q = T.genPerson(T.stream('kid:' + t, k), { town: t, kind: 'res' });
    let born = +c * YEAR + Math.floor(K.wrnd('npc:kidc:' + t, k, 1) * YEAR);
    born = Math.max(born, d - GROW + 1); // 還是孩童（latent 用出生年近似）
    const p = T.addPerson(Object.assign(q, { town: t, born, status: 'res', seat: null, faction: null, ref: false, kin: null }));
    if (o.family || K.wrnd('npc:kidf:' + t, k, 0) < C.KID_FAMILY) {
      const par = parentFor(t, k);
      if (par) { p.kin = par.pid; p.sur = par.sur; } else p.ref = true;
    } else p.ref = true;
    if (p.ref) shelterMove(p);
    if (T.townTaken(full(p), p.town, p)) T.rename(p, 'town');
    T.touch();
    return p;
  }
  // 家長：同鎮 22–50 歲的居民（已實體化的優先，沒有就從成人 latent 實體化）
  function parentFor(t, k) {
    const P = PPL(), list = [];
    for (const id in P) { const q = P[id]; const a = N.ageOf(q); if (q.status === 'res' && q.town === t && a >= 22 && a <= 50) list.push(q); }
    if (list.length) return list[Math.floor(K.wrnd('npc:kidp:' + t, k, 0) * list.length)];
    for (let i = 0; i < 3; i++) { const q = T.materialize(t); if (!q) return null; const a = N.ageOf(q); if (a >= 22 && a <= 50) return q; }
    return null;
  }
  function shelterOf(t) { return C.SHELTER[t] || 'jiuku'; }
  function shelterMove(p) { const at = C.SHELTER_AT[shelterOf(p.town)]; if (at && NP().pop[at[0]]) p.town = at[0]; }
  const parentOf = (p) => (p && p.kin ? PPL()[p.kin] || null : null);
  const isKidP = (p) => alive(p) && N.isKid(p);

  // ================= 每日 =================
  function daily(d) {
    if (!ok()) return;
    const pm = T.yearP(C.KID_MIGRATE, 1);
    let total = 0; TOWNS().forEach((t) => (total += count(t)));
    TOWNS().forEach((t) => {
      const L = KL(t), P = NP().pop[t];
      // 長大：出生年 c 的那一批在 c×120+60+1920 日滿 16（latent 用年中近似）
      Object.keys(L).sort().forEach((c) => {
        if (+c * YEAR + YEAR / 2 + GROW > d) return;
        (P.gw = P.gw || []); for (let i = 0; i < L[c]; i++) P.gw.push(+c);
        NP().stat.grown = (NP().stat.grown || 0) + L[c]; delete L[c];
      });
      // 遷出（全家搬走；時疫「慘」的 ×1.3 也套）
      const mmT = TM.modMul('npc.migrateMult', { town: t, day: d });
      Object.keys(L).sort().forEach((c) => {
        let gone = 0; for (let i = 0; i < L[c]; i++) if (K.wrnd('npc:kidm:' + t + ':' + c, d, i) < pm * mmT) gone++;
        if (gone >= L[c]) delete L[c]; else L[c] -= gone;
      });
      // 隨家遷入（收留者超過上限的期間不遷入）
      const lack = (C.KID_CAP[t] || 0) - count(t);
      if (lack > 0 && total < C.KID_CAP_ALL) {
        const m = Math.min(lack, T.poisson(C.KID_IN_RATE * C.KID_CAP[t] / YEAR, K.wrnd('npc:kidin:' + t, d, 0)));
        for (let i = 0; i < m; i++) { const a = C.AGE_KID[0] + Math.floor(K.wrnd('npc:kidin:' + t, d, 1 + i * 2) * 10); const c = Math.floor((d - a * YEAR - Math.floor(K.wrnd('npc:kidin:' + t, d, 2 + i * 2) * YEAR)) / YEAR); L[c] = (L[c] || 0) + 1; }
        total += m;
      }
    });
    // 實體化的孩子：長大、遷出、父母的去向
    const P = PPL();
    Object.keys(P).forEach((id) => {
      const p = P[id]; if (!p || p.status !== 'res' || !NP().pop[p.town]) return;
      if (!N.isKid(p, d)) { if (N.isKid(p, d - 1)) grownP(p, d); return; }
      if (K.wrnd('npc:kidmp', d, p.pid) < pm * TM.modMul('npc.migrateMult', { town: p.town, day: d })) { p.status = 'gone'; T.bio(p, d, 'migrate'); T.chron(p, 'migrate', d); T.archive(p); return; }
      const par = parentOf(p);
      if (p.kin && !par) { p.kin = null; return; } // 家長搬回 latent（久未見）：不再追
      if (par && !alive(par) && par.status !== 'dead' && par.status !== 'gone') { if (!p.ref) { p.ref = true; shelterMove(p); } } // 被帶走、入獄、通緝：先去收留者
      else if (par && alive(par) && p.ref) { p.ref = false; p.town = par.town; } // 回來了就回家
    });
    // 乞兒位（Q3）：滿 16 離開街頭
    Object.keys(SEATS).forEach((id) => {
      const s = SEATS[id]; if (!s.kid) return;
      const st = NP().seats[id], p = st && PPL()[st.p]; if (!p || p.status !== 'on' || N.isKid(p, d)) return;
      st.pv = { pid: p.pid, sur: p.sur, given: p.given, kinGiven: null };
      p.status = 'res'; p.seat = null; st.p = null; T.makeRoom(s.town); // 成了居民：成人帳裡讓出一個（不超過上限）
      T.bio(p, d, 'grownup'); T.chron(p, 'grownup', d);
      NP().stat.turnover[id] = (NP().stat.turnover[id] || 0) + 1;
      T.fill(s, d);
    });
    if (S().ch && S().ch.letter && d - S().ch.letter.day > 10) { K.log(STR.log.letterLate, ''); delete S().ch.letter; }
  }
  // 實體化的孩子滿 16：玩家認識的留下（makeRoom），其他的照 latent 一樣排進 gw
  function grownP(p, d) {
    if (p.met >= 1 || p.tie) { T.makeRoom(p.town); T.chron(p, 'grownup', d); T.bio(p, d, 'grownup'); NP().stat.grownStay = (NP().stat.grownStay || 0) + 1; return; }
    const P = NP().pop[p.town]; (P.gw = P.gw || []).push(Math.floor(p.born / YEAR)); delete PPL()[p.pid]; T.touch();
  }
  TM.on('time.newDay', (e) => daily(e.day)); // 掛在 npc.js 的日結之後

  // 乞兒位補人：該鎮 10 歲以上的孩子（先挑實體化、不在家的），沒有就從孩童 latent 實體化
  N.kidFill = function (s, d) {
    if (!ok() || !NP().pop[s.town]) return false;
    let p = kidsIn(s.town).find((q) => q.status === 'res' && !q.kin && N.ageOf(q, d) >= 10 && N.isKid(q, d)) || materialize(s.town, { min: 10, d });
    if (!p) return false;
    const st = NP().seats[s.id];
    // 同場景不同姓（SPEC-NPC 3.2）：跟同一處的街頭人撞姓、玩家又還沒見過，就換一個姓（孤身的乞兒不必跟家長同姓）
    const avoid = new Set(Object.keys(SEATS).filter((id) => id !== s.id && SEATS[id].tier === 'street' && SEATS[id].place === s.place).map((id) => T.seatHolder(id)).filter(Boolean).map((q) => q.sur));
    for (let i = 0; avoid.has(p.sur) && !p.met && i < 30; i++) { const SU = window.SHL_NPC_NAMES.SUR; p.sur = SU[Math.floor(K.wrnd('npc:kidsur', p.pid, i) * SU.length)]; }
    p.status = 'on'; p.seat = s.id; p.ref = true; p.kin = null; p.town = s.town;
    st.p = p.pid; st.act = null; st.until = null; st.why = null; st.since = d;
    T.bio(p, d, 'appoint'); T.chron(p, 'appoint', d); T.touch();
    return true;
  };

  // 父母死了、遷走（npc.js archive 發 npc.gone）
  TM.on('npc.gone', (e) => {
    const par = e && e.p; if (!par || !ok()) return;
    const d = today(), P = PPL();
    Object.keys(P).forEach((id) => {
      const p = P[id]; if (!p || p.kin !== par.pid || !isKidP(p) || p.seat) return;
      if (par.status === 'gone') { p.status = 'gone'; T.bio(p, d, 'migrate'); T.chron(p, 'migrate', d); T.archive(p); return; } // 跟著走
      p.kin = null; p.ref = true; shelterMove(p);
      T.bio(p, d, 'sheltered'); T.chron(p, 'sheltered', d);
      if (p.met >= 1) K.log(tx(STR.log.orphan, { who: full(par), shelter: STR.shelter[shelterOf(par.town)] }), '');
    });
  });

  // ================= 大人記得（3.3）：記在 kin 身上 =================
  function remember(p, big) {
    const par = parentOf(p); if (!alive(par)) return null;
    const X = ch(), d = today();
    if (!big) { if (X.par[par.pid] !== undefined && d - X.par[par.pid] < 10) return par; X.par[par.pid] = d; }
    if (N.relAdd) { N.relAdd(par, 'fam', big ? 5 : 1, 'child', { big: true }); if (big) N.relAdd(par, 'qing', 1, 'child'); }
    else { par.met = Math.max(par.met, 1); if (big) par.tie = true; T.touch(); }
    return par;
  }
  function ch() { const s = S(); if (!s.ch) s.ch = { pick: {}, gave: {}, par: {} }; return s.ch; }
  const alms = () => { const L = LAW(); if (L) L.act('alms', { seen: true }); };
  const nameOf = (p) => (p.met ? N.callName(p) : STR.who);

  // ================= 街上可點的孩子（3.3） =================
  const KID_TOWNS = ['huiyao', 'duyin']; // 有街道路線的兩鎮（驛站沒有街景，見回報）
  // 畫面用：今天這個鎮有沒有可點的孩子（純函式，不改存檔）
  function streetOn(st) {
    if (!ok() || st.scene !== 'town' || st.townTab || !KID_TOWNS.includes(st.loc)) return false;
    const ph = TM.phaseOf(st.t), d = today();
    if (ph === 'night' || ph === 'dawn') return false;
    const half = ph === 'dusk' || (window.SHL_EVT && window.SHL_EVT.affects(st.loc));
    if (half && (d + st.loc.length) % 2) return false;
    const pk = ch().pick[st.loc]; if (pk && pk[0] === d && pk[1] === 0) return false; // 今天送回家了
    return count(st.loc) > 0;
  }
  // 點了才挑人：先挑已實體化、在家的孩子，沒有就實體化一個；同一天同一個
  function streetKid(t) {
    const X = ch(), d = today(), pk = X.pick[t];
    if (pk && pk[0] === d) { const p = PPL()[pk[1]]; if (isKidP(p) && p.town === t) return p; }
    const list = kidsIn(t).filter((q) => q.status === 'res' && !q.ref);
    let p = list.length && K.wrnd('kid:pick:' + t, d, 0) < 0.5 ? list[Math.floor(K.wrnd('kid:pick:' + t, d, 1) * list.length)] : null;
    if (!p) p = materialize(t);
    if (p) X.pick[t] = [d, p.pid];
    return p;
  }
  function curKid() { const st = S(), pk = ch().pick[st.loc]; return pk && pk[0] === today() ? PPL()[pk[1]] || null : null; }
  function lines(t) {
    const st = S(), tw = K.townOf(t), L = (STR.talk[t] || STR.talk.other).slice();
    L.push(STR.season[TM.seasonOf(st.t)] || STR.season[0]);
    if (tw && tw.P < 30) L.push(...STR.hungry);
    if (K.inTide && K.inTide(t, today())) L.push(...STR.tide);
    if (window.SHL_EVT && window.SHL_EVT.affects(t)) L.push(...STR.plague);
    return L;
  }
  function letterTo(p) { const o = ['huiyao', 'duyin', 'yizhan', 'poxiao'].filter((x) => x !== p.town); return o[Math.floor(K.wrnd('kid:k2to', p.pid, 0) * o.length)]; }
  const k2On = (p) => !!(p.kin && alive(parentOf(p)) && !ch().letter && K.wrnd('kid:k2', today(), p.pid) < 0.1);
  // 對話框的按鈕（全部 care）；plug：其他系統插進來的按鈕，先過 canTarget
  function acts(p) {
    const out = [['talk']];
    out.push(['give_food'], ['give_coin']);
    if (p.kin && alive(parentOf(p)) && !p.ref) out.push(['escort_home']);
    if (!p.kin && !p.ref) out.push(['to_shelter']);
    if (k2On(p)) out.push(['quest_letter', { to: D.NODES[letterTo(p)].name }]);
    return out.filter((a) => N.canTarget(a[0], p).ok);
  }
  // 其他系統的按鈕：data-act 的動作過 canTarget；沒寫 data-act 的當 normal
  function filterBtns(html, who) {
    if (!html) return '';
    return (String(html).match(/<button[\s\S]*?<\/button>/g) || []).filter((b) => { const m = b.match(/data-act="([\w-]+)"/); return N.canTarget(m ? m[1] : 'normal', who).ok; }).join('');
  }
  function dialogHtml(st, plug) {
    const p = curKid(); if (!p) return '';
    const ic = window.SHL_ICONS && window.SHL_ICONS.has('fig_child') ? '<i class="px ic-fig_child" style="width:72px;height:72px;display:inline-block"></i>' : '<span class="gl nofc">孩</span>';
    let h = '<div class="sdlg" data-testid="street-dialog" data-kid="' + p.pid + '"><div class="sface">' + ic + '</div><div class="sname"><b data-testid="kid-name">' + esc(nameOf(p)) + '</b><span class="sub">' + (p.met ? STR.who : '') + '</span></div>';
    h += '<div class="stext" data-testid="say">' + esc((st.say && st.say.npc === NPC_ID && st.say.text) || '……') + '</div><div class="sbtns">';
    acts(p).forEach(([a, v]) => { h += '<button class="btn' + (a === 'quest_letter' ? ' gold' : '') + '" data-a="kid" data-v="' + a + '" data-act="' + a + '" data-testid="kid-' + a + '" title="' + esc(tx(STR.sub[a] || '', v)) + '">' + esc(STR.btn[a]) + '</button>'; });
    h += filterBtns(plug, p);
    h += '<button class="btn" data-a="streetClose" data-testid="btn-street-close">離開</button></div>';
    h += '<div class="sub" style="position:absolute;right:10px;bottom:4px;font-size:11px" data-testid="kid-foot">' + esc(STR.foot) + '</div></div>';
    return h;
  }
  function say(text) { S().say = { npc: NPC_ID, text }; }
  function act(v) {
    const st = S(); if (!ok() || st.dead || st.scene !== 'town') return;
    if (v === 'open') {
      if (!streetOn(st)) return;
      const p = streetKid(st.loc); if (!p) return K.emit();
      st.street = NPC_ID; say(lines(st.loc)[Math.floor(K.wrnd('kid:greet', today(), p.pid) * 3)] || '……');
      return K.emit();
    }
    const p = curKid(); if (!p || st.street !== NPC_ID || !acts(p).some((a) => a[0] === v)) return;
    const who = nameOf(p), X = ch(), d = today();
    if (v === 'talk') {
      N._t.meetP(p); const L = lines(st.loc), i = (X.talk = X.talk || {})[p.pid] || 0; X.talk[p.pid] = i + 1;
      say(L[i % L.length]); return K.commit();
    }
    if (v === 'give_food' || v === 'give_coin') {
      if (X.gave[p.pid] === d) { K.log(STR.log.done, 'bad'); return K.emit(); }
      if (v === 'give_food') { const it = K.countItem('bread') ? 'bread' : K.countItem('ration') ? 'ration' : null; if (!it) { K.log(STR.log.noFood, 'bad'); return K.emit(); } K.removeItem(it, 1); K.log(tx(STR.log.food, { who }), 'good'); }
      else { if (st.silver < 1) { K.log(STR.log.noCoin, 'bad'); return K.emit(); } st.silver -= 1; K.log(tx(STR.log.coin, { who }), 'good'); }
      X.gave[p.pid] = d; alms(); remember(p, false); return K.commit();
    }
    if (v === 'escort_home') {
      K.passTime(0.5, { exposure: 'town' }); if (st.dead) return K.commit();
      const par = remember(p, true); alms(); X.pick[st.loc] = [d, 0];
      K.log(tx(STR.log.home, { who, parent: par ? N.callName(par) : '' }), 'good'); st.street = null; st.say = null; return K.commit();
    }
    if (v === 'to_shelter') {
      K.passTime(0.5, { exposure: 'town' }); if (st.dead) return K.commit();
      const sh = STR.shelter[shelterOf(p.town)]; p.ref = true; shelterMove(p); alms(); X.pick[st.loc] = [d, 0];
      K.log(tx(STR.log.shelter, { who, shelter: sh }), 'good'); st.street = null; st.say = null; return K.commit();
    }
    if (v === 'quest_letter') { const to = letterTo(p); X.letter = { pid: p.pid, to, day: d }; K.log(tx(STR.log.letter, { who, to: D.NODES[to].name }), ''); return K.commit(); }
  }
  // 托信送到（進鎮時）：家長給 5 兩、熟識 +2
  const e0 = N.enter; N.enter = (id) => {
    e0(id);
    const X = ok() && S().ch, L = X && X.letter; if (!L || L.to !== id) return;
    delete X.letter; const p = PPL()[L.pid], par = parentOf(p);
    S().silver += 5; if (par && N.relAdd) N.relAdd(par, 'fam', 2, 'child', { big: true });
    K.log(tx(STR.log.letterDone, { who: p ? full(p) : '', n: 5 }), 'good');
  };

  // ================= 治病：病患 1/5 可以是孩子（SPEC-CHILD 3.4；治好照「大人記得」） =================
  TM.on('heal.cured', (e) => {
    const pt = e && e.patient; if (!pt || !ok()) return;
    const B = D.BUILDINGS[pt.entry]; if (!B) return;
    if (K.wrnd('kid:heal:' + pt.entry, pt.day, pt.i) >= C.KID_PATIENT) return;
    const t = C.TOWNS.includes(B.place) && NP().pop[B.place] ? B.place : 'huiyao';
    const p = materialize(t); if (!p) return;
    const par = remember(p, true); if (par) K.log(tx(STR.log.healKid, { who: N.callName(par) }), 'good');
  });

  // ================= 收留者：窯神廟、渡陰募兵處的「動靜」 =================
  const DYN = window.SHL_DYN;
  function shelterKids(sh) { const at = C.SHELTER_AT[sh]; return at && ok() && NP().pop[at[0]] ? kidsIn(at[0]).filter((q) => q.status === 'res' && q.ref) : []; }
  function shelterAt(bid) { return Object.keys(C.SHELTER_AT).find((k) => C.SHELTER_AT[k][1] === bid) || null; }
  if (DYN && DYN.bldActs) {
    DYN.bldActs.push((bid) => {
      const sh = shelterAt(bid); if (!sh || !ok()) return [];
      const X = ch(), d = today(), name = STR.shelter[sh], A = STR.shelterAct;
      const out = [{ k: 'sh_donate', label: '〔' + name + '〕' + A.donate, note: '輕善', off: S().silver < 5 || X.don === d, run: () => { S().silver -= 5; X.don = d; alms(); return A.donate + '。'; } }];
      shelterKids(sh).slice(0, 6).forEach((p) => {
        const w = N.callName(p);
        out.push({ k: 'sh_talk:' + p.pid, label: '〔' + name + '〕' + A.talk + '・' + w, note: '', off: false, run: () => { N._t.meetP(p); const L = lines(p.town); return L[(p.met || 0) % L.length]; } });
        out.push({ k: 'sh_food:' + p.pid, label: '〔' + name + '〕' + A.food + '・' + w, note: STR.sub.give_food, off: X.gave[p.pid] === d || !(K.countItem('bread') || K.countItem('ration')), run: () => { K.removeItem(K.countItem('bread') ? 'bread' : 'ration', 1); X.gave[p.pid] = d; alms(); return tx(STR.log.food, { who: w }); } });
      });
      return out;
    });
    DYN.bldTexts.push((bid) => { const sh = shelterAt(bid); if (!sh || !ok()) return ''; const n = shelterKids(sh).length; return n ? tx(STR.shelterText, { shelter: STR.shelter[sh], n }) : STR.shelterEmpty; });
  }

  // ================= 小事件 K1–K5（SPEC-CHILD 3.3；級＝小、只活一天、自己擲骰，不動既有的事件擲骰） =================
  if (DYN && DYN.EVDEF) {
    const DEF = DYN.EVDEF, E = STR.ev, ev = (k) => E[k];
    const kidOf = (e, o) => { let p = e.d.pid && PPL()[e.d.pid]; if (!isKidP(p)) { p = materialize(e.town, o); if (p) e.d.pid = p.pid; } return p; };
    const toShelter = (p) => { p.ref = true; shelterMove(p); alms(); return STR.shelter[shelterOf(p.town)]; };
    const go = (h) => { K.passTime(h, { exposure: 'town' }); return !S().dead; };
    DEF.kid_lost = { tier: 's', src: 'town', name: E.kid_lost.name, text: E.kid_lost.text, where: { huiyao: 'hy_board', duyin: 'dy_board' }, days: 1, kid: 0.03,
      opts: () => [['home', ev('kid_lost').home, ev('kid_lost').homeN], ['shelter', ev('kid_lost').shelter, ev('kid_lost').shelterN], ['leave', ev('kid_lost').leave, ev('kid_lost').leaveN]],
      choose(e, k) {
        if (k === 'leave') return E.kid_lost.rLeave;
        const p = kidOf(e, { family: true }); if (!p || !go(0.5)) return null;
        if (k === 'home' && p.kin) { const par = remember(p, true); alms(); return tx(E.kid_lost.rHome, { parent: par ? N.callName(par) : '' }); }
        return tx(E.kid_lost.rShelter, { shelter: toShelter(p) });
      } };
    DEF.kid_herb = { tier: 's', src: 'town', name: E.kid_herb.name, text: E.kid_herb.text, where: { huiyao: 'hy_apoth', duyin: 'dy_apoth' }, days: 1, kid: 0.05,
      opts: () => [['teach', E.kid_herb.teach, E.kid_herb.teachN, K.profLv('cai') < 10], ['leave', E.kid_herb.leave, E.kid_herb.leaveN]],
      choose(e, k) {
        if (k === 'leave') return E.kid_herb.rLeave;
        if (K.profLv('cai') < 10) return { fail: E.kid_herb.low };
        const p = kidOf(e); if (!p || !go(0.5)) return null;
        const B = D.BUILDINGS[e.bld], h = B && B.npc && N.holderOf(B.npc);
        if (N.relAdd) { if (h) N.relAdd(h, 'fam', 2, 'child', { big: true }); N.relAdd(p, 'fam', 3, 'child', { big: true }); }
        N._t.meetP(p); return E.kid_herb.rTeach;
      } };
    DEF.kid_fish = { tier: 's', src: 'town', name: E.kid_fish.name, text: E.kid_fish.text, where: { duyin: 'dy_market' }, days: 1, kid: (t) => (((S().world.refugee || {}).camp || 0) >= 75 ? 0.05 : 0),
      opts: () => [['let', E.kid_fish.let, E.kid_fish.letN], ['coin', E.kid_fish.coin, E.kid_fish.coinN, S().silver < 2], ['shelter', E.kid_fish.shelter, E.kid_fish.shelterN]],
      choose(e, k) {
        if (k === 'let') return E.kid_fish.rLet;
        if (k === 'coin') { if (S().silver < 2) return { fail: STR.log.noCoin }; S().silver -= 2; alms(); return E.kid_fish.rCoin; }
        const p = kidOf(e); if (!p || !go(0.5)) return null;
        toShelter(p); if (FAV()) FAV().add('duyin', 1, 'child'); return E.kid_fish.rShelter;
      } };
    DEF.kid_beg = { tier: 's', src: 'town', name: E.kid_beg.name, text: E.kid_beg.text, where: { huiyao: 'hy_shrine' }, days: 1, kid: 0.04,
      opts: () => [['food', E.kid_beg.food, E.kid_beg.foodN, !(K.countItem('bread') || K.countItem('ration'))], ['shelter', E.kid_beg.shelter, E.kid_beg.shelterN]],
      choose(e, k) {
        if (k === 'food') { const it = K.countItem('bread') ? 'bread' : K.countItem('ration') ? 'ration' : null; if (!it) return { fail: E.kid_beg.noFood }; K.removeItem(it, 1); alms(); if (FAV()) FAV().add('huiyao', 1, 'child'); return E.kid_beg.rFood; }
        const p = kidOf(e); if (!p || !go(0.5)) return null;
        toShelter(p); if (FAV()) FAV().add('huiyao', 1, 'child'); return E.kid_beg.rShelter;
      } };
    const KEYS = ['kid_lost', 'kid_herb', 'kid_fish', 'kid_beg'];
    // 每鎮每日在既有事件擲完之後擲一次；只活一天（隔天一開始就到期），所以不占既有事件的名額；同鎮同時 ≤ 2、總數 ≤ 5、同事件冷卻照共用的 C.cd
    DYN.tickHooks.post.push((d) => {
      if (!ok() || !DYN.X || !DYN.startEv) return;
      const x = DYN.X(), Cc = DYN.EVC || { perTown: 2, totalMax: 5, cd: 10 };
      ['huiyao', 'duyin'].forEach((t) => {
        const busy = x.ev.filter((e) => e.state === 'open' && (e.src === 'town' || e.src === 'fac'));
        if (busy.length >= Cc.totalMax || busy.filter((e) => e.town === t && e.src === 'town').length >= Cc.perTown) return;
        const tide = (x.x.hurtDay || {})[t] !== undefined && d - x.x.hurtDay[t] <= 3;
        const cand = KEYS.map((k) => { const Df = DEF[k], b = Df.where[t]; if (!b || busy.some((e) => e.bld === b) || (x.evCd[k + '@' + t] || 0) > d) return [k, 0];
          if (k === 'kid_herb' && !G.isOpen(b, S().t)) return [k, 0];
          const p = typeof Df.kid === 'function' ? Df.kid(t) : Df.kid; return [k, p * (k === 'kid_lost' && tide ? 2 : 1)]; }).filter((c) => c[1] > 0);
        const u = K.wrnd('kid:ev:' + t, d, 0); let acc = 0;
        for (const [k, p] of cand) { acc += p; if (u < acc) { DYN.startEv(k, t, d); break; } }
      });
    });
  }

  // ================= 名單掃描（驗收第 7 條；給之後各包的測試用） =================
  // gen(i) 回一份名單（pid、人記錄或 'np_*' 的陣列）；跑 n 次，數孩童與（adult 類動作時）16–17 歲
  function scanList(act, gen, n) {
    const r = { runs: 0, people: 0, kids: 0, youth: 0, adultAct: N.actCls(act) === 'adult' };
    for (let i = 0; i < (n || 1000); i++) {
      const L = gen(i) || []; r.runs++;
      L.forEach((x) => { r.people++; const t = N.ageTier(x); if (t === 'child') r.kids++; if (r.adultAct && t === 'youth') r.youth++; });
    }
    r.ok = r.kids === 0 && r.youth === 0;
    return r;
  }

  const api = { NPC: NPC_ID, nameOf, KL, count, kidsIn, latKids, materialize, daily, streetOn, streetKid, curKid, dialogHtml, filterBtns, act, scanList, shelterKids, initAll };
  N.scanList = scanList; N.kids = api;
  return api;
})();
