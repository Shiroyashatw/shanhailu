'use strict';
/* V2-EB 骰坊鬥坑：後巷 x19 那扇門下去，一圈木柵圍著的沙坑，四角火把、北邊名冊牌與收注的桌子、東邊坑主的高台、西邊獸籠。
 * 數字照舊版 SHL_DATA.PITS.dy、PIT_STR（../js/pit_data.js）與 js/pit.js 的算法：名冊十人、強度 1–8、夜場 22:00 鬥士對獸、逢 10／20／30 日 23:00 大場（人對人、獸、大獸）、
 * 冬 25 日鬥王夜（前四捉對）、獸場輸 0.08、人對人 1.5^s 比、贏了漲強度、十五勝或四十五歲退下、補 1–2 級新人；押注抽一成二、名氣差 σ、一晚三注、夜場 20 大場 60。
 * 勝負照世界擲骰（folk.js wr）先定：押不押、押哪邊都不動結果。人在坑邊時，那一場真的在坑裡打（兩個怪物互砍，該贏的那邊不會被砍死），看客跟著叫。
 * 自己下場：先簽生死狀（倒在坑裡＝playerDie：抬回灰窯廟醒來、銀子少一半；名冊除名、連勝歸零），坑主給三個對手（大場那晚多一張人對人；坑王只能打那張），
 * 閘門關上打到一方倒下。贏了：出場費（名氣、連勝、坑王、獸場打折）、武名、打死人善惡 −4（law.js pit_kill）、他的兵器歸你、排名換位、一成機率他在渡陰關的熟人記恨。
 * 收屍在 judge.js（V2-KB）。跳過：觀戰記路數、暗盤（鬼市暗盤）、術者鬥士、名冊上的人在鎮上走動。
 * 存檔 S.eb.pit（見 pitX）；鬥士的數值是 FOE['pf_' + id]（照強度複製 pit_s1–8），讀檔時 pitFix 補回。 */
const PTD = SHL_DATA.PITS.dy, PSTR = SHL_DATA.PIT_STR, PBT = PTD.bet;
const PIT = { door: [19, 62], gate: [21, 69], out: [20, 69], inP: [22, 69], foe: [26, 70], boss: [30, 70], bookie: [25, 62], board: [21, 62], desk: [25, 63], wait: [20, 71],
  fence: [21, 66, 28, 73], cage: [[19, 73], [19, 74]], dais: [29, 69, 30, 71],
  fans: [[22, 65], [24, 65], [26, 65], [27, 65], [23, 74], [25, 74], [26, 74], [29, 67], [29, 73]] };
const inPitFloor = (x, y) => x > PIT.fence[0] && x < PIT.fence[2] && y > PIT.fence[1] && y < PIT.fence[3];
casBuilders.push((put) => {
  const [x0, y0, x1, y1] = PIT.fence;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const edge = x === x0 || x === x1 || y === y0 || y === y1, corner = (x === x0 || x === x1) && (y === y0 || y === y1);
    if (corner) put(x, y, O.PTORCH); else if (edge) put(x, y, O.PFENCE, y === y0 || y === y1 ? 0 : 1); else { const h = h2(x, y, 289); put(x, y, O.PITF, h < .7 ? 0 : h < .8 ? 1 : h < .9 ? 2 : 3); }
  }
  put(PIT.gate[0], PIT.gate[1], O.PGATE, 0);
  put(PIT.board[0], PIT.board[1], O.ROSTERB); put(PIT.desk[0], PIT.desk[1], O.BETDESK);
  for (const [x, y] of PIT.cage) put(x, y, O.PIT_CAGE, 0);
  for (let y = PIT.dais[1]; y <= PIT.dais[3]; y++) for (let x = PIT.dais[0]; x <= PIT.dais[2]; x++) put(x, y, O.PIT_DAIS, x === PIT.dais[2] ? 1 : 0);
  put(30, 62, O.BARREL); put(19, 66, O.OLAMP); put(30, 74, O.OLAMP, 1);
});

/* ---------- 存檔 ---------- */
function pitX() {
  const E = S.eb || (S.eb = {}), x = E.pit || (E.pit = {});
  const d0 = { oath: null, roster: null, rank: [], me: { w: 0, k: 0, streak: 0, best: 0, score: 0, last: null }, fought: -1, upto: S.t, king: null, hist: [], bets: [], betN: [-1, 0], bigMe: null, fin: null, uid: 0, live: null, fight: null, old: [] };
  for (const k in d0) if (x[k] === undefined) x[k] = d0[k];
  if (!x.roster) { x.roster = []; PTD.sStart.forEach(s => pitRecruit(s, day())); x.rank.sort((a, b) => pitE(b).s - pitE(a).s); }
  return x;
}
const pitE = (id) => (S.eb.pit.roster || []).find(r => r.id === id) || null;
const pitAt = (d, m) => (d - 1) * 1440 + m;
const pitNight = (t) => Math.floor(((t === undefined ? S.t : t) - 300) / 1440) + 1;   // 20:00 到隔天 05:00 算同一晚（開門那天）
const pitWinP = (sa, sb) => Math.pow(1.5, sa) / (Math.pow(1.5, sa) + Math.pow(1.5, sb));
const pitTier = (s) => clamp(Math.floor(s), 1, PTD.sMax);
const pitWho = (q) => q === 'me' ? PSTR.you : pitE(q) ? pitE(q).n : FOE['pit_' + q] ? FOE['pit_' + q].name : '?';
const pitFoeId = (q) => { const r = pitE(q); if (!r) return 'pit_' + q; const id = 'pf_' + r.id; FOE[id] = Object.assign({}, FOE['pit_s' + pitTier(r.s)], { name: r.n }); FOE_SPR[id] = r.look; return id; };
const PIT_LOOK = { head: ['short', 'beard', 'bald', 'hood', 'helmet'], hair: ['#2a2622', '#3a3028', '#1a1a1a', '#5a4a3a', '#777'], cloth: ['#5f6650', '#4a4038', '#6a3a2a', '#3a4a5a', '#2a3434', '#6a5a3a'], body: ['tunic', 'armor', 'tunic'] };
// 補一個新鬥士：名字照代號挑、樣子照代號雜湊；六成在渡陰關有個熟人（被你打死時記恨）
function pitRecruit(s, d) {
  const x = S.eb.pit, id = 'f' + (++x.uid), h = (i) => wr('pit-new', x.uid, i), pk = (L, i) => L[Math.floor(h(i) * L.length)];
  const look = { head: pk(PIT_LOOK.head, 0), hair: pk(PIT_LOOK.hair, 1), skin: Math.floor(h(2) * 4), body: pk(PIT_LOOK.body, 3), cloth: pk(PIT_LOOK.cloth, 4), pants: '#3a3430' };
  const keys = Object.keys(PSTR.why), Q = PTD.eq, u = h(5);
  const kinL = S.ents.filter(e => e.k === 'npc' && !e.dead && DEF[e.def] && DEF[e.def].map === 'guandao' && DEF[e.def].pos[0] <= 36 && !DEF[e.def].look.kid && !(e.def || '').startsWith('eb_') && !(e.def || '').startsWith('cas_'));
  const r = { id, n: NPC_GEN.nameOf('pit' + id + d, 'soldier', 'm'), s, w: 0, k: 0, look, why: pk(keys, 6), age: 20 + Math.floor(h(7) * 18),
    eq: { b: pk(Q.bases, 8), r: s >= Q.rare[0] && u < Q.rare[1] ? 'rare' : s >= Q.blue[0] && u < Q.blue[1] ? 'blue' : 'white' }, kin: kinL.length && h(9) < 0.6 ? kinL[Math.floor(h(10) * kinL.length)].def : null };
  x.roster.push(r); x.rank.push(id); return r;
}
function pitDrop(id) { const x = S.eb.pit; x.roster = x.roster.filter(r => r.id !== id); x.rank = x.rank.filter(q => q !== id); if (x.king === id) x.king = null; }
function pitWon(r, kind) { r.w++; if (kind === 'man') r.k++; r.s = Math.min(PTD.sMax, r.s + PTD.grow[kind === 'man' ? 'man' : 'beast']); }
const pitNear = () => mapId() === 'guandao' && (inAlley(P.x, P.y) || inRoom('dy_pit') || inRoom('dy_dice'));

/* ---------- 世界的場次（照舊版 pit.js 的排法；勝負在排的時候就定了） ---------- */
const pitBusy = () => { const f = S.eb.pit.fight; return f && f.pid; };
function pitPick(d, tag, excl) { const L = S.eb.pit.roster.filter(r => !excl.includes(r.id) && r.id !== pitBusy()); return L.length ? L[Math.floor(wr('pit-pick-' + tag, d, 0) * L.length)] : null; }
function pitBeastFor(s) { const L = PTD.beasts.filter(b => !b[2] && b[1] <= s - 1); return L.length ? L[L.length - 1] : PTD.beasts[0]; }
const pitFinalsDay = (d) => TM.seasonOf(pitAt(d, 0)) === PTD.finals.season && TM.dayOfSeason(pitAt(d, 0)) === PTD.finals.day;
const pitBigDay = (d) => PTD.big.days.includes(TM.dayOfSeason(pitAt(d, 0)));
const pitPoints = (d) => [pitAt(d, PTD.nightly.at)].concat(pitBigDay(d) || pitFinalsDay(d) ? [pitAt(d, PTD.big.at)] : []);
function pitBigPair(d) {
  const top = S.eb.pit.rank.filter(q => q !== 'me' && q !== pitBusy()).slice(0, 4); if (top.length < 2) return null;
  const i = Math.floor(wr('pit-big', d, 0) * top.length); let j = Math.floor(wr('pit-big', d, 1) * (top.length - 1)); if (j >= i) j++;
  return [top[i], top[j]];
}
// 第 d 晚 T 那一點的場次：{ id, kind, a, b, pa a 贏的機率, w 贏的那邊 }（決賽那一場要等四強打完才排，見 pitRun）
function pitBouts(d, T) {
  const x = S.eb.pit, L = [];
  const beastB = (id, r, B, kind) => L.push({ id, kind: kind || 'beast', a: r.id, b: B[0], pa: 1 - PTD.beastLose, w: wr('pit-' + id, d, 0) >= PTD.beastLose ? r.id : B[0] });
  const manB = (id, a, b, kind) => { const ra = pitE(a), rb = pitE(b); if (!ra || !rb) return; const pa = pitWinP(ra.s, rb.s); L.push({ id, kind: kind || 'man', a, b, pa, w: wr('pit-' + id, d, 0) < pa ? a : b }); };
  if (T === pitAt(d, PTD.nightly.at)) { const r = pitPick(d, 'n', []); if (r) beastB('n' + d, r, pitBeastFor(r.s)); }
  else if (pitFinalsDay(d)) {
    if (x.rank.slice(0, PTD.finals.top).includes('me')) return L;   // 你在前四：四強你自己打（坑主的三張卡）
    const top = x.rank.filter(q => q !== 'me' && q !== pitBusy()).slice(0, PTD.finals.top);
    if (top.length >= 4) manB('f' + d + '-0', top[0], top[3], 'semi');
    if (top.length >= 3) manB('f' + d + '-1', top[1], top[2], 'semi');
  } else {
    const me = x.bigMe && x.bigMe.d === d ? x.bigMe : null, used = me ? [me.a, me.b] : pitBigPair(d) || [];
    if (!me && used.length) manB('b' + d + '-0', used[0], used[1], 'big');
    const r1 = pitPick(d, 'b1', used); if (r1) { used.push(r1.id); beastB('b' + d + '-1', r1, pitBeastFor(r1.s)); }
    const R = x.roster.filter(r => !used.includes(r.id) && r.id !== pitBusy()).sort((a, b) => b.s - a.s), bb = PTD.beasts.filter(b => b[1] >= 5);
    if (R.length) beastB('b' + d + '-2', R[0], bb[Math.floor(wr('pit-bb', d, 0) * bb.length)], 'bigbeast');
  }
  return L;
}
// 一場打完（坑裡真打完、或人不在旁邊一口氣算掉）：輸的死、贏的漲；押注結算；排名換位
function pitApply(b, d) {
  const x = S.eb.pit, W = b.w, Lq = W === b.a ? b.b : b.a, rw = pitE(W), nm = { a: pitWho(b.a), b: pitWho(b.b), w: pitWho(W) };
  x.hist.push([d, b.id, b.a, b.b, W]); if (x.hist.length > 20) x.hist.shift();
  if (pitE(b.a) && pitE(b.b)) { const iw = x.rank.indexOf(W), il = x.rank.indexOf(Lq); if (il >= 0 && il < iw) { x.rank[il] = W; x.rank.splice(iw, 1); } }
  if (rw) pitWon(rw, pitE(Lq) ? 'man' : 'beast');
  if (pitE(Lq)) pitDrop(Lq);
  if (pitNear()) log(fill(!rw ? PSTR.nightDie : b.kind === 'beast' ? PSTR.nightBout : PSTR.bigBout, nm), rw ? '' : 'bad');
  x.bets = x.bets.filter(bt => { if (bt.bout !== b.id || bt.d !== d) return true; pitSettle(bt, bt.a === b.a && bt.b === b.b ? bt.w : undefined); return false; });
}
function pitCrown(q) { const x = S.eb.pit; x.king = q; log(q === 'me' ? PSTR.youKing : fill(PSTR.finalsWin, { name: pitWho(q) }), q === 'me' ? 'good' : ''); }
// 20:00：補人、退休
function pitNightStart(d) {
  const x = S.eb.pit;
  for (const r of x.roster.slice()) if (r.w >= PTD.retire.wins || r.age >= PTD.retire.age) { pitDrop(r.id); if (pitNear()) log(fill(PSTR.retire, { name: r.n })); }
  for (let i = 0; x.roster.length < PTD.roster && i < PTD.roster; i++) { const r = pitRecruit(PTD.sNew[0] + Math.floor(wr('pit-news', d, i) * (PTD.sNew[1] - PTD.sNew[0] + 1)), d); if (pitNear()) log(fill(PSTR.recruit, { name: r.n })); }
  if (pitE(x.king) === null && x.king !== 'me') x.king = null;
  if (TM.dayOfYear(pitAt(d, 0)) === 1) for (const r of x.roster) r.age++;   // 過年長一歲
}
// 一個排程點的事：大場那晚坑王沒來就讓位；鬥王夜四強打完排決賽
function pitPointPre(d, T) {
  const x = S.eb.pit;
  if (T === pitAt(d, PTD.big.at) && pitBigDay(d) && !pitFinalsDay(d) && x.king === 'me' && !(x.bigMe && x.bigMe.d === d)) { x.king = null; log(PSTR.lostKing, 'bad'); }
  if (T === pitAt(d, PTD.big.at) && pitFinalsDay(d) && x.fin && x.fin.d === d && x.fin.stage === 1 && pitE(x.fin.opp)) { pitCrown(x.fin.opp); x.fin.stage = 3; }   // 打完四強沒下決賽：對面不戰而勝
}
function pitPointPost(d, T, L) {
  const x = S.eb.pit;
  if (T === pitAt(d, PTD.big.at) && pitFinalsDay(d) && L.length && L.every(b => b.kind === 'semi')) {
    const ws = L.map(b => b.w).filter(q => pitE(q));
    if (ws.length >= 2) { const pa = pitWinP(pitE(ws[0]).s, pitE(ws[1]).s); return [{ id: 'f' + d + '-2', kind: 'final', a: ws[0], b: ws[1], pa, w: wr('pit-f' + d + '-2', d, 0) < pa ? ws[0] : ws[1] }]; }
    if (ws.length === 1) pitCrown(ws[0]);
  }
  if (L.length === 1 && L[0].kind === 'final') pitCrown(L[0].w);
  return null;
}
// 照時間補算：上次算到的時刻到現在，依序跑每個排程點。人在坑邊、時間剛好走到那一點：改成在坑裡真打（x.live）
function pitProcess() {
  const x = pitX(); if (x.live || x.fight || S.over) return;
  const t1 = S.t; if (t1 <= x.upto) return;
  for (let d = day(x.upto); d <= day(t1); d++) for (const m of [1200, PTD.nightly.at, PTD.big.at]) {
    const T = pitAt(d, m); if (!(T > x.upto && T <= t1)) continue;
    x.upto = T;
    if (m === 1200) { pitNightStart(d); continue; }
    if (m === PTD.big.at && !pitBigDay(d) && !pitFinalsDay(d)) continue;
    pitPointPre(d, T);
    let L = pitBouts(d, T);
    if (L.length && inRoom('dy_pit') && t1 - T <= 30 && casOpen()) { x.live = { d, T, q: L, i: 0, t0: 0 }; pitVoid(); return; }
    for (let g = 0; L && g < 2; g++) { for (const b of L) pitApply(b, d); L = pitPointPost(d, T, L); }
  }
  x.upto = t1; pitVoid();
}
// 押了的場過了點卻沒打成（鬥士先死了、換了人）：退錢
function pitVoid() { const x = S.eb.pit; x.bets = x.bets.filter(b => { if (b.bout === 'self' || b.T > x.upto || (x.live && x.live.T === b.T)) return true; pitSettle(b); return false; }); }

/* ---------- 坑裡真打：兩個怪物在坑裡互砍，該贏的不會被砍死 ---------- */
const pitEnts = () => S.ents.filter(e => e.pitB !== undefined && !e.dead);
function pitLiveTick() {
  const x = S.eb.pit, L = x.live; if (!L) return;
  if (!casOpen() || S.t - L.T > 90 || !inRoom('dy_pit')) {   // 人走了、突查、拖太久：剩下的照結果算掉
    for (const e of pitEnts()) { e.dead = 1; e.gone = 1; }
    for (let i = L.i; i < L.q.length; i++) pitApply(L.q[i], L.d);
    const nx = pitPointPost(L.d, L.T, L.q); if (nx) for (const b of nx) pitApply(b, L.d);
    x.live = null; pitClean(); return;
  }
  const b = L.q[L.i], es = pitEnts();
  if (!es.length && !L.on) {   // 下一場上坑：閘門拉開，兩邊進場
    const [ax, ay] = [23, 69], [bx, by] = [26, 70];
    const ea = spawnFoe(pitFoeId(b.a), ax, ay), eb = spawnFoe(pitE(b.b) ? pitFoeId(b.b) : 'pit_' + b.b, bx, by);
    for (const [e, q] of [[ea, b.a], [eb, b.b]]) { e.pitB = L.i; e.pitQ = q; e.pitW = q === b.w ? 1 : 0; e.aw = 1; e.hx = e.x; e.hy = e.y; e.fx = e === ea ? 1 : -1; }
    L.on = 1; L.t0 = S.t; OVAR[K(PIT.gate[0], PIT.gate[1])] = 0;
    say(pitBoss() || P, fill('「{a}對{b}！」', { a: pitWho(b.a), b: pitWho(b.b) }), { ms: 2200 });
    log(`坑裡：${pitWho(b.a)}對${pitWho(b.b)}（${PSTR.tag[b.kind] || PSTR.tag.man}）。`, 'sys');
    pitFans('start'); return;
  }
  if (L.on && es.length < 2) {   // 一邊倒下
    const w = es[0]; L.on = 0; pitApply(b, L.d); pitFans('end', w);
    if (w) { UI.emote(w, '!'); w.dead = 1; w.gone = 1; }
    L.i++;
    if (L.i >= L.q.length) { const nx = pitPointPost(L.d, L.T, L.q); if (nx) { L.q = L.q.concat(nx); } else { x.live = null; x.upto = Math.max(x.upto, L.T); pitClean(); } }
  }
}
function pitClean() { S.ents = S.ents.filter(e => !(e.pitB !== undefined && e.dead)); }
const pitBoss = () => S.ents.find(e => e.def === 'eb_kengzhu' && !e.dead);
const pitFanEnts = () => S.ents.filter(e => e.pitFan !== undefined && !e.dead);
const FAN_CHEER = ['「打啊！」', '「咬他！」', '「起來！」', '「好！」', '「我押的你！」', '「見血了！」'];
function pitFans(what, w) {
  for (const f of pitFanEnts()) {
    if (what === 'start' && rnd() < 0.5) UI.emote(f, '!');
    if (what === 'hit' && rnd() < 0.25) { f._ch = performance.now(); if (rnd() < 0.3) say(f, pick(FAN_CHEER), { ms: 1200 }); }
    if (what === 'end') { f._ch = performance.now(); if (rnd() < 0.5) say(f, w ? pick(['「好！」', '「賠錢賠錢！」', '「就說他會贏！」', '「唉——」']) : '「……」', { ms: 1800 }); }
  }
}
// 坑裡那兩隻的腳步（接在 monTurn 前面）；你自己那一場的對手照一般敵人出手，只是不管你在不在城裡
function pitMonTurn(e) {
  if (e.pitMe) { if (!inPitFloor(P.x, P.y)) return true; if (foeAct(e)) return true; const f = S.ents.find(o => o.follow && !o.dead && mdist(o, e) === 1); if (f) attack(e, f); else stepTo(e, P.x, P.y); return true; }
  if (e.pitB === undefined) return false;
  const o = pitEnts().find(q => q !== e); if (!o) return true;
  if (mdist(e, o) > 1) { stepTo(e, o.x, o.y); return true; }
  const E = FOE[e.mon], top = Math.max(E.dmg[1], E.heavy ? E.heavy[1] : 0) * 1.8;
  if (o.pitW && o.hp - top <= 0) { UI.bump(e, o.x - e.x, o.y - e.y); UI.float(o.x, o.y, '閃開', '#cfd8dc'); }   // 該贏的那邊：這一下讓他閃掉
  else attack(e, o);
  pitFans('hit'); return true;
}
{ const mt0 = monTurn; monTurn = function (e) { if ((e.pitB !== undefined || e.pitMe) && pitMonTurn(e)) return; return mt0(e); }; }
// 人在坑邊有場在打：沒按鍵也自己往下走（每 0.25 秒一步），像在看
setInterval(() => {
  if (!S || S.over || PANEL || ACT || HEAD || !S.eb || !S.eb.pit || !S.eb.pit.live || !inRoom('dy_pit')) return;
  if (performance.now() - (window._lastKey || 0) < 400) return;
  passTime(2, { safe: 1 });
}, 250);
addEventListener('keydown', () => { window._lastKey = performance.now(); });

/* ---------- 看客、坑主、收注的、等著上場的 ---------- */
DEF.eb_kengzhu = { id: 'eb_kengzhu', n: SHL_DATA.NPCS.np_pitboss.name, role: '骰坊鬥坑・黑水盟', job: 'trader', temper: 'quiet', lvl: 8, look: { head: 'bald', hair: '#555', skin: 3, body: 'robe', cloth: '#2a1a1a', trim: '#8a2a20' }, pos: PIT.boss, sched: [[0, PIT.boss[0], PIT.boss[1], 0]],
  lines: ['「上了坑，就打到一方倒下。」', '「名冊上的人，哪個不是自己簽的字。」', '「押注找桌子那邊，我只管排場。」'] };
DEF.eb_bookie = { id: 'eb_bookie', n: '收注的', role: '鬥坑・黑水的夥計', job: 'trader', temper: 'quiet', lvl: 4, look: { head: 'hat', hair: '#333', skin: 1, body: 'robe', cloth: '#3a3a2a', trim: '#c8a050', hat: '#5a4a2a' }, pos: PIT.bookie, sched: [[0, PIT.bookie[0], PIT.bookie[1], 0]],
  lines: ['「押了不能退。」', '「一晚三注，多了不收。」'] };
DEF.eb_pw = { id: 'eb_pw', n: '鬥士', role: '鬥坑・等著上場', job: 'soldier', temper: 'quiet', lvl: 6, look: PIT_LOOK, pos: PIT.wait, sched: [[0, PIT.wait[0], PIT.wait[1], 0]], lines: ['「……」', '「別跟我說話。」', '「今晚過了再說。」'] };
const FAN_LOOK = [{ head: 'short', hair: '#2a2622', skin: 1, body: 'tunic', cloth: '#4a4038', pants: '#3a3430' }, { head: 'beard', hair: '#3a3028', skin: 2, body: 'tunic', cloth: '#3a4a5a', pants: '#2a2a30' }, { head: 'hat', hair: '#333', skin: 3, body: 'tunic', cloth: '#6a5a3a', hat: '#8a7a52', pants: '#3a3430' },
  { head: 'hood', hair: '#222', skin: 0, body: 'robe', cloth: '#2a3434', trim: '#5a7a7a' }, { head: 'bald', hair: '#777', skin: 2, body: 'apron', cloth: '#5a4a3a' }, { head: 'short', hair: '#5a4a3a', skin: 1, body: 'armor', cloth: '#5f6650', pants: '#4a4438' }];
PIT.fans.forEach((p, i) => { DEF['eb_k' + i] = { id: 'eb_k' + i, n: ['看客', '賭紅了眼的', '押了注的', '看熱鬧的'][i % 4], role: '鬥坑的看客', job: 'drifter', temper: 'quiet', lvl: 3, look: FAN_LOOK[i % FAN_LOOK.length], pos: p, sched: [[0, p[0], p[1], 0]], lines: ['「今晚誰會死？」', '「上個月那頭赤鬃豬，嘖嘖。」', '「別擋著我看。」'] }; AFF_GIFT['eb_k' + i] = GIFT_JOB.drifter; });
for (const id of ['eb_kengzhu', 'eb_bookie', 'eb_pw']) AFF_GIFT[id] = GIFT_JOB.drifter;
// 開門時擺人、打烊收人；看客人數照今晚有沒有場（大場滿座）；獸籠照今晚有沒有獸
function pitPeople() {
  const op = casOpen(), x = S.eb.pit, d = pitNight(), want = {};
  if (op) {
    want.eb_kengzhu = PIT.boss; want.eb_bookie = PIT.bookie;
    const n = pitBigDay(d) || pitFinalsDay(d) ? PIT.fans.length : 5; PIT.fans.slice(0, n).forEach((p, i) => { want['eb_k' + i] = p; });
    const nx = pitCard(); const r = nx && nx.bouts[0] && pitE(nx.bouts[0].a);
    if (r && !x.live) { want.eb_pw = PIT.wait; Object.assign(DEF.eb_pw, { n: r.n, look: r.look }); }
  }
  for (const e of S.ents.slice()) if ((e.def || '').startsWith('eb_') && /^eb_(kengzhu|bookie|pw|k\d)$/.test(e.def) && !want[e.def] && !(PANEL && PANEL.e === e) && !(HEAD && HEAD.e === e)) S.ents.splice(S.ents.indexOf(e), 1);
  for (const id in want) if (!S.ents.some(e => e.def === id && !e.dead)) { const m = mkNpc(DEF[id]); m.x = want[id][0]; m.y = want[id][1]; m.fx = /^eb_k\d/.test(id) ? (m.x < 25 ? 1 : -1) : -1; if (/^eb_k\d/.test(id)) m.pitFan = 1; S.ents.push(m); }
  const beast = op && ((x.live && x.live.q.some(b => !pitE(b.b))) || (pitCard() || { bouts: [] }).bouts.some(b => !pitE(b.b)));
  for (const [cx, cy] of PIT.cage) OVAR[K(cx, cy)] = beast ? 1 : 0;
  if (!x.live && !x.fight) OVAR[K(PIT.gate[0], PIT.gate[1])] = 0;
}
// 看客站著不動、面朝坑；有人叫好時舉手（render 看 e._ch）
{ const nt2 = npcTurn; npcTurn = function (e) { if (e.pitFan || /^eb_(kengzhu|bookie|pw)$/.test(e.def || '')) { const p = DEF[e.def].pos; if (e.x !== p[0] || e.y !== p[1]) stepTo(e, p[0], p[1], 4000); return; } return nt2(e); }; }

/* ---------- 押注（6.7–6.8） ---------- */
const pitBack = (amt, ret) => Math.floor(amt * ret * 2) / 2;
const pitTierOf = (q) => q === 'me' ? fmTier(fameOf('wu')) : pitE(q) ? fmTier(5 * pitE(q).s + 2 * pitE(q).w) : 0;
function pitPrice(p, ta, tb) { const sg = clamp(PBT.sigma * (ta - tb), 0, PBT.sigmaCap), q = Math.min(PBT.qCap, p * (1 + sg)), ret = (1 - PBT.vig) / q; return { p, q, ret, back10: pitBack(10, ret) }; }
function pitBetN() { const x = S.eb.pit; if (x.betN[0] !== pitNight()) x.betN = [pitNight(), 0]; return x.betN[1]; }
// 現在能押的場：今晚下一個還沒打的排程點（20:00 補人之後）；你還能替下的大場人對人不開給你
function pitCard() {
  const x = S.eb.pit; if (!x) return null; const d = pitNight();
  if (x.upto < pitAt(d, 1200)) return null;
  if (x.live && x.live.d === d) return { d, T: x.live.T, cap: x.live.T === pitAt(d, PTD.nightly.at) ? PBT.cap.night : PBT.cap.big, bouts: x.live.q.slice(x.live.i + (x.live.on ? 1 : 0)), live: 1 };
  const T = pitPoints(d).find(t => t > x.upto); if (!T) return null;
  let L = pitBouts(d, T); if (x.oath !== null && pitBigOffer(d)) L = L.filter(b => b.id !== 'b' + d + '-0');
  return { d, T, cap: T === pitAt(d, PTD.nightly.at) ? PBT.cap.night : PBT.cap.big, bouts: L };
}
function pitOdds(b, side) { return pitPrice(side === b.a ? b.pa : 1 - b.pa, pitTierOf(side), pitTierOf(side === b.a ? b.b : b.a)); }
const pitWhyNot = () => !casOpen() ? (typeof gmOpen === 'function' && gmOpen() ? PSTR.hostile : PSTR.shut) : !inRoom('dy_pit') ? PSTR.notHere : S.over ? '…' : '';
function pitBet(bout, side, amt) {
  const x = S.eb.pit, c = pitCard(), b = c && c.bouts.find(q => q.id === bout); amt = Math.floor(+amt);
  if (pitWhyNot() || !b || (side !== b.a && side !== b.b) || !(amt >= 1) || amt > c.cap || amt > P.gold || pitBetN() >= PBT.perNight) return false;
  const od = pitOdds(b, side); P.gold -= amt; x.betN[1]++;
  x.bets.push({ bout, d: c.d, T: c.T, a: b.a, b: b.b, side, amt, ret: od.ret, w: b.w, na: pitWho(b.a), nb: pitWho(b.b) });
  log(fill(PSTR.betDone, { name: pitWho(side), amt, a: pitWho(b.a), b: pitWho(b.b) })); save(); return true;
}
function pitSettle(b, w) {
  const v = { a: b.na || pitWho(b.a), b: b.nb || pitWho(b.b), amt: b.amt };
  if (w === undefined) { P.gold += b.amt; log(fill(PSTR.betVoid, v)); return; }
  v.w = w === b.a ? v.a : w === b.b ? v.b : pitWho(w); v.back = pitBack(b.amt, b.ret);
  if (w === b.side) { P.gold += v.back; log(fill(PSTR.betWin, v), 'good'); UI.float(P.x, P.y, '+' + v.back + ' 兩', '#f2d27a'); } else log(fill(PSTR.betLose, v), 'bad');
}

/* ---------- 自己下場（6.3–6.5） ---------- */
const PIT_OATH = ['上了坑，就打到一方倒下。沒有認輸，不能撤退。', '你倒在坑裡，就跟在野外倒下一樣：被抬回灰窯廟醒來，身上銀子少一半；名冊上除名、連勝歸零，要再簽一次才能下場。', '坑裡打死人，官府不管，但你自己知道（善惡 −4）。'];
function pitSign() { const x = S.eb.pit; if (x.oath !== null || pitWhyNot()) return false; x.oath = day(); if (!x.rank.includes('me')) x.rank.push('me'); log(PSTR.oathDone, 'good'); save(); return true; }
function pitBigOffer(d) {
  const x = S.eb.pit;
  if (!pitBigDay(d) || pitFinalsDay(d) || !x.rank.includes('me') || x.fought === d || S.t >= pitAt(d, PTD.big.at) || (x.bigMe && x.bigMe.d === d)) return null;
  const pr = pitBigPair(d); if (!pr || !pr.every(q => pitE(q))) return null;
  const opp = x.rank.indexOf(pr[0]) <= x.rank.indexOf(pr[1]) ? pr[0] : pr[1];
  return { kind: 'big', pid: opp, s: pitE(opp).s, pair: pr };
}
function pitFinalsOffer(d) {
  const x = S.eb.pit;
  if (!pitFinalsDay(d) || (S.t >= pitAt(d, PTD.big.at) && day() === d)) return null;
  const top = x.rank.slice(0, PTD.finals.top); if (!top.includes('me')) return null;
  const f = x.fin && x.fin.d === d ? x.fin : null;
  if (!f) { const i = top.indexOf('me'), opp = top[top.length - 1 - i]; if (opp === 'me' || opp === undefined) return []; return [{ kind: 'semi', pid: opp, s: pitE(opp).s, others: top.filter(q => q !== 'me' && q !== opp) }]; }
  return f.stage === 1 && pitE(f.opp) ? [{ kind: 'final', pid: f.opp, s: pitE(f.opp).s }] : [];
}
// 坑主給的對手：第一次給兩個最弱的加灰髯狼；之後給排名前後的兩位、和上一場強度最近的獸；大場那晚多一張人對人（坑王只能打那張）
function pitOffer() {
  const x = S.eb.pit; if (x.oath === null) return [];
  const d = pitNight(), fo = pitFinalsOffer(d); if (fo) return fo;
  const R = x.rank.filter(q => q === 'me' || pitE(q)), out = [];
  if (!x.me.w) { const L = x.roster.slice().sort((a, b) => a.s - b.s || (a.id < b.id ? -1 : 1)); const a = L[0], b = L.find(r => r.s > (a ? a.s : 0)) || L[1]; [a, b].forEach(r => r && out.push({ kind: 'man', pid: r.id, s: r.s })); }
  else { const i = R.indexOf('me'); [i - 1, i + 1, i - 2, i + 2, i - 3, i + 3].forEach(j => { if (out.length < 2 && R[j] !== undefined && R[j] !== 'me') out.push({ kind: 'man', pid: R[j], s: pitE(R[j]).s }); }); }
  const last = x.me.last || 1, B = PTD.beasts.filter(b => !b[2]).sort((a, b) => Math.abs(a[1] - last) - Math.abs(b[1] - last) || a[1] - b[1])[0];
  out.push({ kind: 'beast', beast: B[0], s: B[1] });
  const bo = pitBigOffer(d); if (bo) { if (x.king === 'me') return [bo]; out.push(bo); }
  return out;
}
const pitOfferFoe = (o) => o.kind === 'beast' ? 'pit_' + o.beast : pitFoeId(o.pid);
function pitFee(s, beast) {
  const x = S.eb.pit, Q = PTD.fee, m = SHL_DATA.FAME.EFFECT.arenaFee[fmTier(fameOf('wu'))] * (1 + Q.streak * Math.min(Q.streakCap, x.me.streak)) * (x.king === 'me' ? Q.king : 1) * (beast ? Q.beast : 1);
  return Math.round(Q.base * Math.pow(Q.k, s - 1) * m);
}
const pitOfferFee = (o) => pitFee(o.kind === 'beast' ? o.s : pitTier(o.s), o.kind === 'beast');
// 押自己的賠率：照舊版 selfOdds（你和他的血量÷每下傷害、三次方比，再加坑主的保險）
function pitSelfOdds(o) {
  const E = FOE[pitOfferFoe(o)], wd = weaponDmg(), my = (wd[0] + wd[1]) / 2, his = (E.dmg[0] + E.dmg[1]) / 2;
  const a = E.hp / Math.max(1, my - (E.armor || 0) / 2), b = P.hp / Math.max(1, his - armorVal() / 2), pm = Math.pow(b, 3) / (Math.pow(a, 3) + Math.pow(b, 3));
  const q = Math.min(PBT.qCap, pm + PBT.self.margin + PBT.self.perTier * fmTier(fameOf('wu'))), ret = (1 - PBT.vig) / q;
  return { p: pm, q, ret, back10: pitBack(10, ret) };
}
const pitCanFight = (o) => { const x = S.eb.pit, fin = o && (o.kind === 'semi' || o.kind === 'final'); return !pitWhyNot() && !x.live && !x.fight && x.oath !== null && !!o && (fin || x.fought !== pitNight()); };
function pitFight(i, selfAmt) {
  const x = S.eb.pit, o = pitOffer()[i]; if (!pitCanFight(o)) { log(x.fought === pitNight() ? PSTR.fought : pitWhyNot() || '現在下不了場。', 'bad'); return false; }
  const d = pitNight();
  if (selfAmt) { selfAmt = Math.floor(selfAmt); if (selfAmt > pitOfferFee(o) || selfAmt > P.gold || pitBetN() >= PBT.perNight) return false; P.gold -= selfAmt; x.betN[1]++; x.bets.push({ bout: 'self', d, a: 'me', b: o.pid || o.beast, side: 'me', amt: selfAmt, ret: pitSelfOdds(o).ret, na: PSTR.you, nb: pitWho(o.pid || o.beast) }); log(fill(PSTR.selfDone, { amt: selfAmt })); }
  x.fought = d; if (o.kind === 'big') x.bigMe = { d, a: o.pair[0], b: o.pair[1] };
  const m = spawnFoe(pitOfferFoe(o), PIT.foe[0], PIT.foe[1]); m.pitMe = 1; m.aw = 1; m.seen = S.t; m.fx = -1;
  x.fight = { kind: o.kind, pid: o.pid, beast: o.beast, s: o.s, d, others: o.others, ent: m.id };
  P.x = PIT.inP[0]; P.y = PIT.inP[1]; P._path = null; P.fx = 1; OVAR[K(PIT.gate[0], PIT.gate[1])] = 0;
  closePanel(); headClose && headClose();
  log(`閘門拉開，你走下坑。對面是${pitWho(o.pid || o.beast)}。閘門在你身後落下。`, 'bad');
  say(pitBoss() || P, `「${PSTR.tag[o.kind] || ''}・${pitWho(o.pid || o.beast)}！」`, { ms: 2200 }); pitFans('start');
  if (o.pid && FOE[m.mon] && FOE[m.mon].pat) log(`${pitWho(o.pid)}的路數：${FOE[m.mon].pat.map(k => PSTR.pat[k] || k).join('、')}。`, 'sys');
  save(); return true;
}
// 你贏了（KILL_HOOKS）：出場費、名氣、善惡、兵器、排名、記恨；鬥王夜往下排
function pitWin(e) {
  const x = S.eb.pit, f = x.fight; if (!f) return;
  const man = !!f.pid, st = man ? pitTier(f.s) : f.s, d = f.d, me = x.me, pay = pitFee(st, !man);
  x.fight = null; P.gold += pay;
  fameAdd('wu', 0.5 * st, { src: 'pit', big: st >= 4 });
  me.w++; me.streak++; me.best = Math.max(me.best, me.streak); me.last = st; me.score += man ? st : st / 2;
  if (man) {
    const r = pitE(f.pid);
    if (r) { addItem(r.eq.b, 1, 0, r.eq.r, 0, ixOf(eqRoll({ id: r.eq.b, n: 1, q: r.eq.r }))); lawDeed(PTD.karma, true); }   // 舊版 newEq：照品級擲詞綴（affix.js）
    const i0 = x.rank.indexOf('me'), ip = x.rank.indexOf(f.pid);
    if (ip >= 0 && i0 > ip) { x.rank[ip] = 'me'; x.rank.splice(i0, 1); log(fill(PSTR.rankUp, { n: ip + 1 }), 'good'); }
    log(fill(PSTR.winMan, { name: r ? r.n : '?', fee: pay, eq: r ? ITEMS[r.eq.b].n : '' }), 'good');
    if (r && r.kin) { const k = S.ents.find(q => q.def === r.kin); log(fill(PSTR.kinGrudge, { name: r.n, kin: '熟人' }) + `（${DEF[r.kin].n}）`, 'bad'); if (k) k.aff = Math.max(-100, k.aff - 15 * PTD.kin.grudge); }
    x.hist.push([d, f.kind === 'big' ? 'b' + d + '-0' : 'p' + d, 'me', f.pid, 'me']);
    pitDrop(f.pid);
    if (f.kind === 'semi') { const o = (f.others || []).filter(q => pitE(q)); let opp = o[0]; if (o.length >= 2) { const pa = pitWinP(pitE(o[0]).s, pitE(o[1]).s), b = { id: 'f' + d + '-1', kind: 'semi', a: o[0], b: o[1], pa, w: wr('pit-f' + d + '-1', d, 0) < pa ? o[0] : o[1] }; pitApply(b, d); opp = b.w; } x.fin = { d, stage: 1, opp }; }
    else if (f.kind === 'final') { x.fin = { d, stage: 2 }; pitCrown('me'); }
  } else { log(fill(PSTR.winBeast, { name: FOE['pit_' + f.beast].name, fee: pay }), 'good'); x.hist.push([d, 'p' + d, 'me', f.beast, 'me']); }
  if (x.hist.length > 20) x.hist.shift();
  if (me.streak === PTD.streakTitle) log(fill(PSTR.streak, { n: me.streak }), 'good');
  x.bets = x.bets.filter(b => { if (b.bout !== 'self') return true; pitSettle(b, 'me'); return false; });
  pitFans('end', P); UI.float(P.x, P.y, '+' + pay + ' 兩', '#f2d27a');
  setTimeout(() => { if (S && !S.over && inPitFloor(P.x, P.y)) { P.x = PIT.out[0]; P.y = PIT.out[1]; P._path = null; log('閘門吊起來，你走出坑。看客讓出一條路。'); UI.refresh(); } }, window.ACT_FAST ? 0 : 1200);
  save();
}
KILL_HOOKS.push((e) => { if (e.pitMe) pitWin(e); });
// 你倒在坑裡：除名、連勝歸零，押自己的沒了；對面贏一場
{ const pd0 = playerDie; playerDie = function (cause) {
  const x = S.eb && S.eb.pit, f = x && x.fight;
  if (f) {
    x.fight = null; x.me.streak = 0; x.oath = null; x.rank = x.rank.filter(q => q !== 'me'); if (x.king === 'me') x.king = null;
    const r = pitE(f.pid); if (r) pitWon(r, 'man');
    x.hist.push([f.d, 'p' + f.d, 'me', f.pid || f.beast, f.pid || f.beast]);
    x.bets = x.bets.filter(b => { if (b.bout !== 'self') return true; pitSettle(b, f.pid || f.beast); return false; });
    for (const e of S.ents) if (e.pitMe) { e.dead = 1; e.gone = 1; }
    if (f.kind === 'semi' || f.kind === 'final') x.fin = { d: f.d, stage: 3 };
    cause = cause + '（鬥坑）';
  }
  return pd0(cause);
}; }

/* ---------- 每一步（接在 casTick 後面）與撞物件 ---------- */
{ const t0 = MAPS.guandao.tick; MAPS.guandao.tick = function (o) { t0(o); if (!S || mapId() !== 'guandao') return; pitProcess(); pitLiveTick(); pitPeople(); S.ents = S.ents.filter(e => !(e.pitMe && e.dead)); }; }
Object.assign(ODEF[O.ROSTERB], { use() { if (typeof pitPanelRoster === 'function') pitPanelRoster(); }, hint() { return { how: '撞上去', act: '看名冊', t: '十個鬥士與今晚的場', st: '', off: false }; } });
Object.assign(ODEF[O.BETDESK], { use() { const w = pitWhyNot(); if (w) return log(w, 'bad'); if (typeof pitPanelBet === 'function') pitPanelBet(); }, hint() { return { how: '撞上去', act: '押注', t: '收注的桌子', st: pitWhyNot(), off: !!pitWhyNot() }; } });
Object.assign(ODEF[O.PGATE], { use() { if (inPitFloor(P.x, P.y)) return; const w = pitWhyNot(); if (w) return log(w, 'bad'); if (typeof pitPanelBoss === 'function') pitPanelBoss(); }, hint() { if (inPitFloor(P.x, P.y)) return null; return { how: '撞上去', act: '下場', t: '找坑主排場', st: pitWhyNot(), off: !!pitWhyNot() }; } });
ODEF[O.PIT_CAGE].hint = () => null; ODEF[O.PITF].hint = () => null; ODEF[O.PTORCH].hint = () => null; ODEF[O.PIT_DAIS].hint = () => null; ODEF[O.PFENCE].hint = () => null;
ODEF[O.PIT_CAGE].t = '鐵條籠子，裡頭一股腥臊味。'; ODEF[O.PIT_DAIS].t = '坑主坐的木台，鋪著一塊褪色的紅氈。';
// 坑主、收注的：頭上多一個按鈕
{ const to1 = talkOpts; talkOpts = function (e, sub, atk) {
  const o = to1(e, sub, atk); if (sub || e.k !== 'npc') return o;
  if (e.def === 'eb_kengzhu') o.unshift({ act: 'pit', label: S.eb.pit.oath === null ? '簽生死狀' : '下場', extra: S.eb.pit.oath === null ? '上名冊' : '挑今晚的對手' }, { act: 'roster', label: '看名冊', extra: '' });
  if (e.def === 'eb_bookie') o.unshift({ act: 'bet', label: '押注', extra: `今晚 ${pitBetN()}/${PBT.perNight} 注` });
  return o;
}; }
{ const ip2 = interactPanel; interactPanel = function (e, line) {
  ip2(e, line);
  if (HEAD && HEAD.e === e && HEAD.on) Object.assign(HEAD.on, { pit() { headClose(); pitPanelBoss(); }, roster() { headClose(); pitPanelRoster(); }, bet() { headClose(); pitPanelBet(); } });
}; }
// 讀檔：鬥士的數值與畫補回；坑裡打到一半的那一場照結果算掉
function pitFix() {
  if (!S.eb || !S.eb.pit) return; const x = pitX();
  for (const r of x.roster) pitFoeId(r.id);
  if (x.live) { for (let i = x.live.i; i < x.live.q.length; i++) pitApply(x.live.q[i], x.live.d); x.live = null; }
  S.ents = S.ents.filter(e => e.pitB === undefined && !e.pitFan);
  if (x.fight && !S.ents.some(e => e.pitMe && !e.dead)) x.fight = null;
}
