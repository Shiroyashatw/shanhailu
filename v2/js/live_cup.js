'use strict';
/* V2-1H 大賽與節慶照時間現場演（docs/specs/batch41/b41_1H.md）。只管「看得到」：勝負、名次、獎照舊是 cup.js 算的，這裡不另算。
 * 大賽（cup.js 的十三場）：
 *   開賽前 LC.arr 分鐘起，對手一個一個、圍觀的人陸續從遠處走到場邊（cup.js cupEnts 留了一行 lcSkip：還沒到時辰的先不擺）。
 *   每一輪從那一輪的時刻起演 lcDur 分鐘：淘汰賽一對一對輪流走到場子前比（e.anim 照玩法 LC_GA），競速賽那一組在自己的位子上跑，籌碼賽一桌人一起出手；
 *   圍觀的人頭上輪流冒話（一輪三句）；演完東道主喊結果（頭上一句），訊息列那一句（cup.js 原本當下就寫的）壓到這時才寫。輸的人垂頭回到一邊。
 *   決賽演完唱名：冠軍舉一下獎，過一會兒所有人走回遠處、走到了才收掉（不是瞬間消失）。
 *   你下場時：輪到你那一場，東道主先喊你（世界鐘自己停是 live.js 的 lvDue）；你那一對不演，別的照演。
 *   只在「你在那張圖，而且世界鐘開著或你站在場邊」時演；而且時間是一步步走過來的（撥時間、睡一覺跳過去、測試鉤 cupGo）就照舊當下結算當下寫。
 *   榜的提示列與榜上那塊畫寫「現在第幾輪、下一輪幾點」。
 * 節（fest.js 的祭攤、fest_local.js 那一套 FLX 的節攤）：攤子照時辰一攤一攤擺出來、一攤一攤收（LC.stall 分鐘一攤）；
 *   七個大區各挑最大的一個節（LC_PROG）到點演一段：前四十分鐘訊息列預告一句，鎮民聚過去、節裡的人演、東道主開場收場各一句，演完散回作息。
 * 不改 S 的欄位、不寫存檔（只在記憶體記「這一段說過了」）；畫面上的動作只看 S.t（照時辰算演到哪），不自己記拍數。
 * 測試：tests/live_cup.js（十三場世界鐘開著從賽前站到發獎、離開再回來、關著照舊、七個節擺攤節目收攤）。 */
const LC = { arr: 45, near: 12, smooth: 10, ko: 60, race: 30, chip: 60, raise: 10, go: 60, stall: 6, prog: 30, ent: [8, 7, 9, 10, 6], walk: 13, lead: 16 };
// 玩法 → 場上的人做什麼動作（TA_ANIM；lc_ 開頭的是這一檔補的）
const LC_GA = { hq: 'lc_fist', sicbo: 'lc_fist', fantan: 'lc_fist', foot: 'lc_run', race: 'lc_run', jiaodi: 'lc_push', bingshi: 'lc_throw', touhu: 'lc_throw',
  crow: 'wave', feiche: 'forge', arch: 'lc_draw', cric: 'sneak', cock: 'sneak' };
Object.assign(TA_ANIM, {
  lc_fist: { f: [[null, 12, 11, 0, 0, 260], [null, 15, 8, 1, 0, 160], [null, 13, 10, 0, 0, 220], [null, 15, 7, 1, 0, 160], [null, 12, 12, 0, 0, 520]] },   // 出拳、出手
  lc_push: { f: [[null, 14, 9, 1, 0, 360], [null, 15, 9, 2, 1, 260], [null, 15, 9, 1, 1, 320], [null, 14, 10, 0, 0, 300]] },   // 角抵：頂、推
  lc_throw: { f: [[null, 9, 5, -1, 0, 420], [null, 11, 3, -1, -1, 200], [null, 15, 6, 1, 0, 140], [null, 14, 10, 1, 0, 300], [null, 12, 12, 0, 0, 700]] },   // 往後拉、往前擲
  lc_draw: { f: [[null, 15, 8, 0, 0, 500], [null, 11, 8, -1, 0, 700], [null, 11, 8, -1, 0, 300], [null, 15, 8, 1, 0, 160], [null, 14, 9, 0, 0, 600]] },   // 拉弓、放
  lc_run: { f: [[null, 13, 10, 0, -1, 140], [null, 11, 11, 1, 0, 140], [null, 13, 10, 0, -1, 140], [null, 12, 12, -1, 0, 140]] },   // 原地跑
  lc_raise: { f: [[null, 13, 2, 0, -1, 520], [null, 13, 3, 0, 0, 420]] },   // 冠軍舉獎
  lc_sad: { f: [[null, 11, 13, 0, 1, 1200], [null, 11, 13, 0, 1, 900]] },   // 垂頭
  lc_bow: { f: [[null, 12, 10, 0, 0, 800], [null, 14, 12, 1, 2, 900], [null, 12, 10, 0, 0, 600]] }   // 拜
});
const LC_CROWD = ['「{a}，撐住！」', '「看{a}的！」', '「我押{a}。」', '「唉，{b}要輸了。」', '「好險！」', '「這一場有看頭。」', '「{b}，別洩氣！」', '「好！再來！」', '「押錯人了……」'];

let LC_T = -1;               // 上一次 mapTick 時的 S.t：差得不多＝一步步走過來的
const LC_Q = [];             // 壓著等演完才寫的訊息 { id, d 哪一天, at 今天第幾分鐘, t, c }
const LC_DONE = new Set();   // 這一段說過了（大賽 id:年:事）
const LC_GONE = new Set();   // 散場走掉的人（大賽 id:年:DEF）：cupEnts 別再擺回來
const LC_POS = {};           // 圖＋大賽 → { st 場前的格子, ent 從哪裡來、往哪裡去 }
let LC_MINE = 0;
const lcSmooth = () => LC_T >= 0 && S.t - LC_T >= 0 && S.t - LC_T <= LC.smooth;
const lcNear = (D) => { const s = BX.S[D.site]; return !!s && (s.at || []).some(([x, y]) => Math.abs(x - P.x) + Math.abs(y - P.y) <= LC.near); };
const lcLive = (D) => cupHere(D) && (lvLive() || lcNear(D));
const lcRN = (D, r) => CUP_RN[D.fmt][r];
function lcDur(D, r) { const R = D.rounds, gap = r < R.length - 1 ? R[r + 1] - R[r] : 120; return Math.max(10, Math.min(D.fmt === 'chip' ? Math.min(LC.chip, D.stay ?? CUP_N.stay) : LC[D.fmt], gap - 15)); }
const lcEnd = (D, r) => D.rounds[r] + lcDur(D, r);
const lcLast = (D) => lcEnd(D, D.rounds.length - 1);
// 現在在演哪一輪（-1 沒在演）
const lcRound = (D, m) => D.rounds.findIndex((T, r) => m >= T && m < lcEnd(D, r));
const lcOnce = (D, c, k, t, m) => { const q = `${D.id}:${c.y}:${k}`; if (m < t || m >= t + 10 || LC_DONE.has(q)) return false; if (LC_DONE.size > 600) LC_DONE.clear(); LC_DONE.add(q); return true; };

/* ---------- 訊息列那一句壓到演完 ---------- */
{ const S0 = cupStep; cupStep = function (D, c, m) {
  if (m !== undefined || LC_MINE || (PANEL && PANEL.cupChip) || !c || c.off || c.done || !lcSmooth() || !lcLive(D)) return S0.apply(this, arguments);
  const got = [], L0 = log; log = function (t, k) { got.push([t, k]); };
  try { return S0.apply(this, arguments); } finally {
    log = L0;
    const cm = cupMin(), r = D.rounds.reduce((a, T, i) => (T <= cm ? i : a), -1), at = r < 0 ? cm : Math.max(cm, lcEnd(D, r));
    for (const [t, k] of got) LC_Q.push({ id: D.id, d: day(), at, t, c: k });
  }
}; }
{ const M0 = cupMine; cupMine = function () { LC_MINE++; try { return M0.apply(this, arguments); } finally { LC_MINE--; } }; }
function lcFlush(all) {
  for (let i = 0; i < LC_Q.length; i++) { const q = LC_Q[i]; if (all || q.d !== day() || cupMin() >= q.at || !cupHere(CUP[q.id])) { LC_Q.splice(i--, 1); log(q.t, q.c); } }
}

/* ---------- 人：還沒到時辰的不擺；擺出來的先站在遠處走過來 ---------- */
function lcArr(D, def) {
  const k = /_c(\d+)$/.exec(def), i = k && def.startsWith(`cup_${D.id}_c`) ? +k[1] * 3 : Math.max(0, D.foes.findIndex(f => f.id === def)) % 8 * 2;
  return D.rounds[0] - LC.arr + i;
}
// cup.js cupEnts 叫：true＝這一位先不擺（還沒到、或散場走掉了）
function lcSkip(D, def) {
  const c = cupS().cur[D.id]; if (!c) return false;
  // 一下子跳過來的（睡過頭、剛進圖、撥時間）照舊：人已經在等候的格子上
  return LC_GONE.has(`${D.id}:${c.y}:${def}`) || (lcSmooth() && cupMin() < lcArr(D, def));
}
function lcPos(D) {
  const key = mapId() + ':' + D.id; if (LC_POS[key]) return LC_POS[key];
  const s = BX.S[D.site], bad = new Set(D.wait.concat(D.flags, D.board ? [D.board] : [], s && s.npc ? [s.npc.pos] : []).map(([x, y]) => K(x, y)));
  // 場前的格子：場子旁一兩格；場子離等候的人太遠（例如在屋裡）就改在等候的人中間空出來的地方
  const pick = (C, ok) => { const st = []; for (const d of [1, 2, 3]) for (const [ax, ay] of C) for (const [dx, dy] of [[0, 1], [0, -1], [-1, 0], [1, 0], [-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    const x = ax + dx * d, y = ay + dy * d, k = K(x, y);
    if (st.length < 16 && inb(x, y) && passable(x, y) && OB[k] !== O.DOOR && !bad.has(k) && !st.some(q => q[0] === x && q[1] === y) && ok(x, y)) st.push([x, y]);
  } // 兩兩一組、左右相鄰（面對面比）；湊不成對的照近到遠補
  const pr = []; for (const a of st) { if (pr.length >= 4 || pr.includes(a)) continue; const b = st.find(q => q[1] === a[1] && q[0] === a[0] + 1 && !pr.includes(q)); if (b) pr.push(a, b); }
  return pr.concat(st.filter(q => !pr.includes(q))).slice(0, 4); };
  const w0 = D.wait[0], near = (x, y) => { if (!w0) return true; const p = findPath(null, w0[0], w0[1], x, y, 3000); return !!p && p.length <= 8; };
  let st = pick(((s && s.at) || []).slice(0, 1), near);
  if (st.length < 2 && w0) { const n = D.wait.length, cx = Math.round(D.wait.reduce((a, w) => a + w[0], 0) / n), cy = Math.round(D.wait.reduce((a, w) => a + w[1], 0) / n); st = pick([[cx, cy]], () => true); }
  return (LC_POS[key] = { st, ent: {} });
}
// 一個人從哪裡來、散場往哪裡去：自己的位子往外 6–10 格、屋外、走得到（路不超過 LC.walk 步）
function lcEnt(D, e) {
  const P0 = lcPos(D), b = e.lcHome || e.cupAt; if (P0.ent[e.def] !== undefined) return P0.ent[e.def];
  let ent = null, n = 0; const h = strH(e.def);
  out: for (const r of LC.ent) for (let i = 0; i < 8; i++) {
    const [dx, dy] = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]][(i + h) % 8], x = b[0] + dx * r, y = b[1] + dy * r, k = K(x, y);
    if (!inb(x, y) || !passable(x, y) || OB[k] === O.DOOR || (typeof BIN !== 'undefined' && BIN[k] >= 0) || ++n > 30) continue;
    const p = findPath(null, x, y, b[0], b[1], 4000); if (p && p.length && p.length <= LC.walk) { ent = [x, y]; break out; }
  }
  return (P0.ent[e.def] = ent);
}
{ const E0 = cupEnts; cupEnts = function () {
  E0();
  for (const e of S.ents) {
    if (!e.cupC || e.lcIn) continue; e.lcIn = 1; e.lcHome = e.cupAt.slice();
    const D = CUP[e.cupC], p = lcEnt(D, e);
    if (p && lcSmooth() && lcLive(D) && cupMin() < D.rounds[0]) { placeNear(e, p[0], p[1]); e._path = null; }
  }
}; }
const lcAnim = (e, a) => { if (a) { e.anim = a; e.lcA = 1; } else if (e.lcA) { delete e.anim; e.lcA = 0; } };

/* ---------- 一場大賽這一刻演到哪（每一步 mapTick 照 S.t 算） ---------- */
function lcCup(D) {
  const c = cupS().cur[D.id]; if (!c || c.off || cupUntil(D) !== 0) return;
  const ents = S.ents.filter(e => e.cupC === D.id && !e.dead);
  if (!lcLive(D)) { for (const e of ents) { if (e.lcHome && !e.lcGo) e.cupAt = e.lcHome; lcAnim(e, null); } return; }
  const m = cupMin(), R = D.rounds, end = lcLast(D), y = c.y, ga = LC_GA[D.game] || 'lc_fist';
  const entOf = (ei) => (c.E && c.E[ei] !== 'me' ? ents.find(e => e.def === D.foes[c.E[ei]].id) : null) || null;
  const nm = (ei) => cupEName(D, c, ei), host = lcHost(D, ents), st = lcPos(D).st;
  // 散場：舉完獎，所有人走回遠處，走到了才收
  if (c.done && m >= end + LC.raise) {
    for (const e of ents) {
      const p = lcEnt(D, e);
      lcAnim(e, null); e.lcGo = 1;
      if (!p || mdist(e, { x: p[0], y: p[1] }) <= 1 || m >= end + LC.raise + LC.go) { if (PANEL && PANEL.e === e) continue; S.ents.splice(S.ents.indexOf(e), 1); LC_GONE.add(`${D.id}:${y}:${e.def}`); }
      else e.cupAt = p;
    }
    return;
  }
  const want = new Map(), sad = new Set(), cr = lcRound(D, m);
  if (c.E) {
    if (D.fmt === 'ko') c.A.forEach((A, r) => {
      const W = c.W[r] || [], np = A.length >> 1, slot = lcDur(D, r) / np; if (m >= lcEnd(D, r) + 60) return;
      W.forEach((w, p) => { if (w !== null && m >= R[r] + (p + 1) * slot) sad.add(A[2 * p] === w ? A[2 * p + 1] : A[2 * p]); });
      // 第 p 對：輪到之前 LC.lead 分鐘先走到場前（兩對輪流用兩組格子），輪到的那段才出手
      for (let p = 0; p < np; p++) {
        const t0 = R[r] + p * slot, a = A[2 * p], b = A[2 * p + 1], q = (p % 2) * 2;
        if (m < t0 - LC.lead || m >= t0 + slot || c.E[a] === 'me' || c.E[b] === 'me') continue;
        want.set(entOf(a), [st[q % st.length], m >= t0]); want.set(entOf(b), [st[(q + 1) % st.length], m >= t0]);
      }
    });
    else if (D.fmt === 'race') {
      [0, 1].forEach(r => { if (c.O[r] && m >= lcEnd(D, r)) c.O[r].slice(2).forEach(e => sad.add(e)); });
      const r = cr;
      if (r >= 0 && c.O.length >= r && (r < 2 || (c.O[0] && c.O[1]))) cupRaceField(c, r).forEach((ei) => want.set(entOf(ei), [null, m >= D.rounds[r] && !!c.O[r]]));   // 一組人在自己的位子上起跑（跑道邊一字排開，走過去會擠成一團）
    } else if (cr === 0) c.E.forEach((_, i) => want.set(entOf(i), [null, 1]));   // 籌碼賽：一桌人在自己的位子上一起出手
  }
  want.delete(null);
  const champ = c.done && m >= end && entOf(c.champ);
  for (const e of ents) {
    const ei = c.E ? c.E.findIndex(f => f !== 'me' && D.foes[f].id === e.def) : -1, w = want.get(e);
    e.cupAt = (w && w[0]) || e.lcHome || e.cupAt;
    const at = (w && !w[0]) || (e.x === e.cupAt[0] && e.y === e.cupAt[1]);
    if (w && w[0] && at) { const i = st.indexOf(w[0]); if (i >= 0) e.fx = i % 2 ? -1 : 1; }   // 場前那一對面對面
    lcAnim(e, e === champ ? 'lc_raise' : w && w[1] && at ? ga : sad.has(ei) ? 'lc_sad' : null);
  }
  // 頭上的話：輪到你、一輪三句、演完喊結果、唱名
  const t = c.E && cupTurn(D); if (t && host && lcOnce(D, c, 'call' + t.r, m, m)) say(host, `「${P.name || '你'}！${lcRN(D, t.r)}輪到你上場了！」`);
  if (cr >= 0 && c.E) [0.25, 0.5, 0.75].forEach((f, k) => {
    if (!lcOnce(D, c, `cr${cr}.${k}`, R[cr] + Math.floor(lcDur(D, cr) * f), m)) return;
    const on = [...want.keys()].filter(e => want.get(e)[1]), who = ents.filter(e => !want.has(e) && !(c.E && c.E.some(f2 => f2 !== 'me' && D.foes[f2].id === e.def)));
    const sp = who.length ? who[Math.floor(h2(cr, k, strH(D.id) + y) * who.length)] : null; if (!sp || !on.length) return;
    const a = DEF[on[0].def].n, b = DEF[(on[1] || on[0]).def].n, L = LC_CROWD[Math.floor(h2(k, cr, y + 7) * LC_CROWD.length)];
    chSay(sp, L.replace('{a}', a).replace('{b}', b));
  });
  R.forEach((T, r) => {
    if (!c.E || !lcOnce(D, c, 'end' + r, lcEnd(D, r), m) || !host) return;
    let s = '';
    if (r === R.length - 1 && c.done) s = `「唱名——${nm(c.champ)}奪冠！」`;
    else if (D.fmt === 'ko' && c.W[r]) s = `「${lcRN(D, r)}完了：${c.W[r].filter(w => w !== null).map(nm).join('、')}晉級！」`;
    else if (D.fmt === 'race' && c.O[r]) s = `「${lcRN(D, r)}：${c.O[r].slice(0, 2).map(nm).join('、')}進決賽！」`;
    if (s) say(host, s);
  });
  if (champ && lcOnce(D, c, 'raise', end, m)) UI.emote(champ, '！');
}
// 東道主：地主那一位、場子的主人、圍觀的第一個
function lcHost(D, ents) {
  const hf = D.host >= 0 && D.foes[D.host], s = BX.S[D.site];
  return (hf && S.ents.find(e => e.def === hf.id && !e.dead)) || (s && s.npc && S.ents.find(e => e.def === s.npc.id && !e.dead)) || ents.find(e => /_c\d+$/.test(e.def)) || ents[0] || null;
}
// 榜上、提示列那一句：現在第幾輪、下一輪幾點
function lcNow(D) {
  const c = cupS().cur[D.id]; if (!c || c.off || cupUntil(D) !== 0) return '';
  const m = cupMin(), R = D.rounds, r = lcRound(D, m), nx = R.findIndex(T => T > m);
  if (r >= 0) return `${lcRN(D, r)}進行中` + (r < R.length - 1 ? `・${lcRN(D, r + 1)} ${cupHM(R[r + 1])}` : '・演完唱名');
  if (c.done && m >= lcLast(D)) return `${cupEName(D, c, c.champ)}奪冠・散場了`;
  return nx >= 0 ? `下一輪：${lcRN(D, nx)} ${cupHM(R[nx])}` : '';
}
{ const H0 = ODEF[O.CUP_BOARD].hint; ODEF[O.CUP_BOARD].hint = function (k, x, y) { const h = H0.apply(this, arguments), D = cupAtBoard(x, y), n = h && D && lcNow(D); if (n) h.act += '・' + n; return h; }; }
{ const B0 = cupBoardDraw; cupBoardDraw = function (g, W, H, D) { B0.apply(this, arguments); const c = cupS().cur[D.id], n = c && c.E && lcNow(D); if (n) ctext(g, n, 300, 216, { al: 'center', b: 1, sz: 16, c: '#f2d27a' }); }; }

/* ---------- 節：攤子一攤一攤擺、一攤一攤收 ---------- */
const LC_STALLO = new Set(['FL_STALL', 'FSTALL', 'GMAT', 'HWX_EXPO'].map(k => O[k]).filter(v => v !== undefined));
let LC_FSH = 0, LC_FLH = 0, LC_STV = '';
// 第 j 攤（共 J 攤）在今天第 m 分鐘擺著沒：開始後 j×6 分鐘擺上，結束前 (J−j)×6 分鐘收
function lcStallOn(j, J, a, b, m) { if (b <= a) { b += 1440; if (m < a) m += 1440; } return m >= a + j * LC.stall && m < b - (J - j) * LC.stall; }
function lcStalls() {
  const m = SHL_TIME.minOfDay(S.t), shown = [];
  // fest.js 的祭攤（十二神祭、窯神祭、歲除…）：節開始後擺、結束前收
  if (typeof FEST_KS !== 'undefined') {
    const L = DECO_AT[CUR_MAP] ? festsOf(S.t, FEST_PLACE[CUR_MAP] || 'huiyao') : [], ok = L.some(f => S.t >= f.s + LC.stall && S.t < f.e - LC.stall);
    for (let i = FEST_KS.length - 1; i >= 0; i--) { const [k, o] = FEST_KS[i]; if (o !== O.FSTALL) continue; if (ok) shown.push(k); else { if (OB[k] === o) { OB[k] = 0; delete OVAR[k]; } FEST_KS.splice(i, 1); LC_FSH = 1; } }
    if (ok && LC_FSH) { LC_FSH = 0; FEST_KEY = ''; }
  }
  // fest_local.js 那一套的節攤、鬼市的席子、百工展的攤
  const id = typeof flHere === 'function' && flHere(), F = id && FLX[id];
  if (F && F.hours) {
    const st = (F.deco || []).filter(d => LC_STALLO.has(d[2])), J = st.length, want = st.map((_, j) => lcStallOn(j, J, F.hours[0], F.hours[1], m));
    for (let i = FL_KS.length - 1; i >= 0; i--) {
      const [k, o, p, pv] = FL_KS[i]; if (!LC_STALLO.has(o)) continue;
      const x = k % MW, y = (k / MW) | 0, j = st.findIndex(d => Math.abs(d[0] - x) + Math.abs(d[1] - y) <= 1);
      if (j < 0 || want[j]) { shown.push(k); continue; }
      if (OB[k] === o) { OB[k] = p; if (pv === undefined) delete OVAR[k]; else OVAR[k] = pv; }
      FL_KS.splice(i, 1); LC_FLH |= 1 << j;
    }
    if (want.some((w, j) => w && LC_FLH & (1 << j))) { LC_FLH = 0; FL_KEY = null; }
  } else LC_FLH = 0;
  // 擺上、收起的那一刻，近處的人說一句（一步步走過來的才說）
  const v = mapId() + ':' + shown.sort().join(',');
  if (v !== LC_STV) {
    const was = LC_STV.split(':'), same = was[0] === mapId(), n0 = same && was[1] ? was[1].split(',').length : 0;
    LC_STV = v;
    if (same && lcSmooth() && shown.length !== n0) {
      const who = S.ents.filter(e => e.k === 'npc' && !e.dead && e.st === 'n' && mdist(e, P) <= 8).sort((a, b) => mdist(a, P) - mdist(b, P))[0];
      if (who && typeof chSay === 'function') chSay(who, shown.length > n0 ? (n0 ? '「這攤也擺好了。」' : '「擺攤囉，來看看！」') : shown.length ? '「先收這一攤。」' : '「收攤囉，明年再來。」');
    }
  }
}
{ const F0 = festSync; festSync = function () { F0.apply(this, arguments); if (S && P) lcStalls(); }; }

/* ---------- 節：每區最大的那個節，到點演一段 ---------- */
// f 節（FLX）、n 節目、at 幾點、dur 演多久、act 演的人（DEF 代號）、anim、host 開口的人、open／end 開場收場、cl 圍觀的話
const LC_PROG = [
  { f: 'baihu', n: '白虎營操演', at: 600, dur: 40, act: /^fl_bs\d$/, anim: 'drill', host: 'fl_bhoff', open: '「白虎營——操演！」', end: '「收陣！」', cl: ['「看那槍，齊得跟一個人似的。」', '「往前擠擠，看不見。」'] },
  { f: 'bsx_dayue', n: '擂閱兵鼓', at: 720, dur: 40, act: /^bsx_dydrum$/, anim: 'forge', host: 'bsx_dyoff', open: '「擂鼓——閱兵！」', end: '「鼓停！各隊歸列。」', cl: ['「這鼓聲，震得胸口發麻。」', '「玄武的兵就是硬氣。」'] },
  { f: 'dsx_wanshen', n: '點燈祭禮', at: 1080, dur: 40, act: /^dsx_(wsz|pg[a-z]*)$/, anim: 'lc_bow', host: 'dsx_wsz', open: '「點燈了，大家一起拜。」', end: '「禮成，喝粥去吧。」', cl: ['「千盞燈一起亮，難得看見。」', '「拜完許個願。」'] },
  { f: 'nsb_dengh', n: '開燈', at: 1110, dur: 30, act: /^nsb_dgzs$/, anim: 'wave', host: 'nsb_dgzs', open: '「點燈囉——！」', end: '「燈都亮了，逛去吧。」', cl: ['「哇，整條街都紅了。」', '「待會兒還有火龍。」'] },
  { f: 'hwx_lamp', n: '放第一盞燈', at: 1170, dur: 40, act: /^hwx_lmk$/, anim: 'lc_bow', host: 'hwx_lmk', open: '「頭一盞燈，下水了。」', end: '「燈漂遠了，各自去放吧。」', cl: ['「漂得真遠。」', '「今晚兩家都不動手。」'] },
  { f: 'hwx_feiche', n: '開場試飛', at: 600, dur: 30, act: /^hwx_fc\d$/, anim: 'forge', host: 'hwx_fcoff', open: '「各家飛車，試車！」', end: '「試完了，十一點開賽。」', cl: ['「肱十三那架又改過了。」', '「別飛到房頂上去。」'] },
  { f: 'klx_wusan', n: '祭陣亡', at: 720, dur: 40, act: /^klx_wname$/, anim: 'lc_bow', host: 'klx_wname', open: '「霧散了，給他們上炷香。」', end: '「好了，散吧。」', cl: ['「一年就今天看得見那排牌子。」', '「我哥的牌在第三排。」'] }
];
const lcProgAt = (p) => (FLX[p.f].crowd ? FLX[p.f].crowd.slice(0, 2) : null) || (DEF[p.host] && DEF[p.host].pos);   // 節本來就有圍觀的地方就聚那裡，沒有就聚到開口的那一位跟前
let LC_PN = { k: '', p: null };
function lcProgNow() {
  const k = S.t + mapId(); if (LC_PN.k === k) return LC_PN.p;
  const m = SHL_TIME.minOfDay(S.t), p = LC_PROG.find(q => FLX[q.f] && FLX[q.f].map === mapId() && flIs(q.f) && m >= q.at - LC.prog && m < q.at + q.dur) || null;
  LC_PN = { k, p }; return p;
}
// 鎮民聚過去（店照開的、差役、守門的、節裡才來的、大賽的人照舊）；演完回作息
{ const A0 = anchorOf; anchorOf = function (d, h) {
  const p = S && P && lcProgNow();
  if (p && d.pos && p.act.test(d.id)) return [0, d.pos[0], d.pos[1], 1];   // 演的人（含開口的那位）節目時守在自己的位子
  if (p && !d.flF && !d.guard && !d.fence && !d.inn && !d.tower && !d.coach && !d.patrol && !/^cup_/.test(d.id) && !(d.shop && isOpen(d.shop)) && (!d.map || d.map === mapId()) && strH(d.id) % 3 !== 0) {
    const a = lcProgAt(p); if (a) return [0, a[0], a[1], 2];
  }
  return A0.apply(this, arguments);
}; }
function lcProg() {
  const m = SHL_TIME.minOfDay(S.t);
  for (const p of LC_PROG) {
    const F = FLX[p.f]; if (!F || F.map !== mapId()) continue;
    const on = flIs(p.f), go = on && m >= p.at && m < p.at + p.dur, acts = S.ents.filter(e => !e.dead && p.act.test(e.def));
    for (const e of acts) lcAnim(e, go ? p.anim : null);
    if (!on || !lcSmooth()) continue;
    const c = { y: day() }, a = lcProgAt(p), host = S.ents.find(e => e.def === p.host && !e.dead && mdist(e, P) <= 30);
    if (lcOnce({ id: p.f }, c, 'pre', Math.max(p.at - 40, F.hours[0]), m)) log(`【${F.n}】${cupHM(p.at)}${p.n}，人都會聚過去（${F.where}）。`, 'sys');
    if (host && lcOnce({ id: p.f }, c, 'open', p.at, m)) say(host, p.open);
    if (host && lcOnce({ id: p.f }, c, 'end', p.at + p.dur, m)) say(host, p.end);
    p.cl.forEach((s, k) => {
      if (!a || Math.abs(P.x - a[0]) + Math.abs(P.y - a[1]) > 30 || !lcOnce({ id: p.f }, c, 'cl' + k, p.at + Math.floor(p.dur * (k + 1) / 3), m)) return;
      const who = S.ents.filter(e => e.k === 'npc' && !e.dead && e.st === 'n' && !DEF[e.def].flF && Math.abs(e.x - a[0]) + Math.abs(e.y - a[1]) <= 4);
      if (who.length) chSay(who[Math.floor(h2(k, m, strH(p.f)) * who.length)], s);
    });
  }
}

/* ---------- 掛上去 ---------- */
function lcTick() {
  if (!S || !P || S.over) return;
  for (const id of CUP_IDS) if (CUP[id].map === mapId()) lcCup(CUP[id]);
  lcProg(); lcFlush(false); LC_T = S.t;
}
{ const T0 = mapTick; mapTick = function () { const r = T0.apply(this, arguments); lcTick(); return r; }; }
{ const g0 = gotoMap; gotoMap = function () { lcFlush(true); LC_STV = ''; return g0.apply(this, arguments); }; }
