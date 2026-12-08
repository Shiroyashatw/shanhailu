'use strict';
/* V2-GC 換人場面（考績、窯首推舉）與玩家當首領（破曉營百夫長＝韓厲那個位子 np_han、窯幫窯首 yb_head）。
 * 規則照舊版 js/npcb2.js、npcb3.js（SPEC-NPC-B 第 5–7 節），數字讀 npcb_data.js 的 D.LEAD（EXAM、ELECT、SCORE、PLAYABLE、FEAT、PAY、FUND、DUES、ORE、SUP、TASK…）。
 * 存檔 S.seatp = { seat 你坐的位子, since, sup 支持度, pol 百夫長的政策, ore 礦價, dues 規費, polS 這一季改過沒（季的序號）, fund 公費怎麼用, next 下次十日結算, visit 上次點兵／議事, here 上次回到任上,
 *   caught 私吞被查到幾次, evil 上次被看見的惡事, task 本季事務 { k, due }, acting, cool 卸任後幾日能再參選, held 當過的位子, r3 升什長的日、g2 升窯頭的日, vein 探到新礦脈幾次, jobs 窯幫差事的日子, clear 端流寇營幾次,
 *   iv { 事件 id: { rec 你舉薦的居民, self 自己報名, sp { 候選: 份 }, gift { 候選: 兩 }, cv { 候選: 分 }, cvd 拉票的日 } }, tmp 臨時考績或推舉 [{ id, seat, d }], scene 正在演的場面, done 演過的事件 }
 * 場面：考績在上級的門口（候選人排一排，上級當眾宣布）；推舉在窯神廟東邊的空地（窯工各自站到支持的人身後，一個人頭一票）。
 * 測試鉤：window.TIE_FORCE.u（U 一律用這個數）、TIE_FORCE.skim（私吞會不會被查到）。 */
const SPL = SHL_DATA.LEAD, SPS = SHL_DATA.LEAD_STR, SP3 = SPS.p3;
const SP_SEAT = { seat_dy_recruit: 'np_han', seat_yb_head: 'yb_head' };   // 舊版職位 → 第二版的人
const SP_OF = { np_han: 'seat_dy_recruit', yb_head: 'seat_yb_head' };
const spFx = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v[k] !== undefined ? v[k] : m));

/* ---------- 窯首：一個新的人，白天坐在窯場的窯首椅上，夜裡睡窯邊廬 ---------- */
const YB_CHAIR = [80, 4];
(function () {
  const d = { id: 'yb_head', n: NPC_GEN.nameOf('yb_head', 'miner', 'm'), role: '窯首', job: 'miner', temper: 'hot', lines: NPC_GEN.folkLines('miner', 'hot').concat(['「窯火不能斷。」', '「礦價的事，議過再說。」']),
    lvl: 6, per: 3, look: { head: 'hat', hair: '#6a6a6a', skin: 2, body: 'tunic', cloth: '#5a3a2a', pants: '#2a2733', hat: '#3a2a22' }, pos: YB_CHAIR.slice(), bed: [58, 14], sleep: [21, 5], sched: [[5, YB_CHAIR[0], YB_CHAIR[1], 0], [19, 59, 15, 0]] };   // 夜裡睡窯邊廬空著的那張鋪
  NPCS.push(d); DEF.yb_head = d; AFF_GIFT.yb_head = GIFT_JOB.miner; seatAdd(d, 'huiyao');
})();
{ const B0 = buildWorld; buildWorld = function () { const r = B0.apply(this, arguments); OB[K(YB_CHAIR[0], YB_CHAIR[1])] = O.YBCHAIR; return r; }; MAPS.wild.build = buildWorld; }
// 推舉那天站人的地方：窯神廟東邊的空地。候選人站第一排，支持的人排在他身後（往南）
const SP_ELECT = { at: [[73, 21], [77, 21], [81, 21], [85, 21]], host: [79, 19], map: 'wild', hostId: 'np_yabo' };
for (let i = 1; i <= 8; i++) DEF['yb_v' + i] = { id: 'yb_v' + i, n: NPC_GEN.nameOf('yb_v' + i, 'miner', i % 3 ? 'm' : 'f'), role: '窯工', job: 'miner', temper: 'frank', lvl: 3, per: 2, lines: ['「誰燒得旺窯，我跟誰。」'],
  look: { head: ['short', 'bald', 'hat', 'beard'][i % 4], hair: ['#222', '#444', '#3a2a22', '#555'][i % 4], skin: i % 4, body: 'tunic', cloth: ['#4a4650', '#5a4a42', '#5a5560', '#4a3a32'][i % 4], pants: '#2a2733', hat: '#5a4a3a' }, pos: [80, 28], sched: [[0, 80, 28, 0]], spTemp: 1 };
const SP_VOTERS = ['kiln_w1', 'kiln_w2', 'kiln_w3', 'np_miner'].concat([1, 2, 3, 4, 5, 6, 7, 8].map(i => 'yb_v' + i));

/* ---------- 事件表：舊版 D.LEAD.EXAM／ELECT，只留第二版有的位子 ---------- */
const spDef = (oid) => SP_SEAT[oid] || Object.keys(SHL_DATA.SEAT_OF).find(k => SHL_DATA.SEAT_OF[k] === oid && SEAT[k]);
// 宣布的人與場地（門口往南兩格排候選人）
const SP_VENUE = { star: { host: 'np_jia', b: 'dy_market' }, dawn: { host: 'px_bai', camp: 1 }, hyboard: { host: 'hy_clerk', b: 'hy_board' }, dytower: { host: 'np_ding', b: 'dy_tower' } };
const SP_EVS = SPL.EXAM.map(E => ({ id: E.id, season: E.season, day: E.day, seats: E.seats.map(spDef).filter(Boolean), gift: E.gift }))
  .concat(SPL.ELECT.map(E => ({ id: E.id, season: E.season, day: E.day, seats: [spDef(E.seat)], every: E.every, elect: 1, gift: true })));
const spSeason = (d) => Math.floor(((d - 1) % YEAR) / 30), spDoS = (d) => ((d - 1) % 30) + 1, spYear = (d) => Math.floor((d - 1) / YEAR) + 1;
// 第 d 天有哪些事件（定時的照季與日；推舉每兩年一次、偶數年；臨時的照 S.seatp.tmp）
function spEventsOn(d) {
  const out = SP_EVS.filter(E => E.seats.length && spSeason(d) === E.season && spDoS(d) === E.day && (!E.every || spYear(d) % E.every === 0)).map(E => Object.assign({ d }, E));
  for (const t of spS().tmp) if (t.d === d) out.push({ id: t.id, d, seats: [t.seat], elect: t.seat === 'yb_head' ? 1 : 0, gift: t.seat === 'yb_head', tmp: 1 });
  return out;
}
const spKey = (E) => E.id + '@' + E.d;
// 準備期（揭曉前 7 日到揭曉那天早上）裡的事件
function spOpenEvents() { const out = []; for (let d = day(); d <= day() + SPL.WINDOW; d++) out.push(...spEventsOn(d)); return out.filter(E => !spS().done.includes(spKey(E)) && (E.d > day() || hour() < 10)); }
const spName = (E) => SPS.exam.name[E.tmp ? (E.elect ? 'tmp_yaobang' : 'tmp_dawn') : E.id] || '考績';

/* ---------- 存檔 ---------- */
function spS() {
  const x = S.seatp || (S.seatp = {}), D = { seat: null, sup: 0, held: [], cool: 0, iv: {}, tmp: [], done: [], jobs: [], vein: 0, clear: 0, caught: 0, fund: 'aid', pol: 'yan', ore: 'mid', dues: 'mid', pols: {} };
  for (const k in D) if (x[k] === undefined) x[k] = D[k];
  return x;
}
const spIv = (E) => { const I = spS().iv, k = spKey(E); return I[k] || (I[k] = { rec: null, self: 0, sp: {}, gift: {}, cv: {}, cvd: 0 }); };
const spLead = () => (S && S.seatp && S.seatp.seat) || null;
const spTitle = (id) => SP3.title[SP_OF[id]];
// 政策、礦價、規費、公費的名字（舊版字串表裡 dues 被收規費的那句蓋掉了，這裡另給）
const SP_DUES_N = { low: '低規費', mid: '照舊規費', high: '高規費' };
const spPolName = (k, v) => (k === 'dues' ? SP_DUES_N : SP3[k])[v];

/* ---------- 功績的計數 ---------- */
{ const PA0 = probeAt; probeAt = function (x, y, go) { const n = go ? wkX().veins.length : 0; const r = PA0(x, y, go); if (go && wkX().veins.length > n) spS().vein++; return r; }; }
{ const MP0 = milPromote; milPromote = function () { const r0 = milS().rank; MP0(); if (milS().rank === 3 && r0 === 2) spS().r3 = day(); }; }
{ const GR0 = guildRankUp; guildRankUp = function (f) { const r0 = guildRank(f), w = GR0(f); if (f === 'yaobang' && guildRank(f) === 2 && r0 === 1) spS().g2 = day(); return w; }; }
{ const GT0 = guildTurnIn; guildTurnIn = function (f, id) { const n = (gd(f).jobs || []).length, r = GT0(f, id); if (f === 'yaobang' && (gd(f).jobs || []).length < n) spS().jobs.push(day()); return r; }; }
{ const DC0 = dyCleared; dyCleared = function (s) { const on = s.st === 'on' && s.kind === 'camp'; DC0(s); if (on) spS().clear++; }; }
// 被看見的惡事（撤職的把柄）
DEED_HOOKS.push((kind, o) => { const Dd = DEED[kind]; if (o.seen && Dd && Dd.cls === 'evil' && S.seatp) S.seatp.evil = day(); });

/* ---------- 上位的條件（舊版 7.2） ---------- */
function spNeed(id) {
  const PL = SPL.PLAYABLE[SP_OF[id]], N = SP3.need, X = spS(), out = [], dawn = id === 'np_han';
  if (X.seat) out.push(N.seat);
  if (X.cool > day()) out.push(spFx(N.cool, { d: X.cool }));
  const rk = dawn ? (milF() === 'dawn' ? milS().rank : -1) : guildRank('yaobang'), rkn = dawn ? MIL.RANKS[3] : GUILD.yaobang.ranks[2];
  if (rk < PL.rank) out.push(spFx(N.rank, { rank: rkn }));
  else { const since = dawn ? X.r3 : X.g2, have = since ? day() - since : 0; if (have < PL.days) out.push(spFx(N.days, { rank: rkn, n: PL.days, have: have + ' 日' })); }
  const rep = dawn ? repOf('dawn') : gd('yaobang').rep; if (rep < PL.rep) out.push(spFx(N.rep, { have: Math.floor(rep), n: PL.rep }));
  const kt = kTier(P.karma); if (PL.karma ? !PL.karma.includes(kt) : PL.karmaNot.includes(kt)) out.push(N.karma);
  if ((P.wanted || 0) > (PL.wanted !== undefined ? PL.wanted : PL.wantedMax)) out.push(N.wanted);
  const feat = dawn ? milS().tide3 >= 2 || X.clear >= 1 : X.vein >= 3; if (!feat) out.push(N.feat[SP_OF[id]]);
  const ft = PL.favor, fo = FV_ORDER.indexOf(favorTier(ft[0])) >= FV_ORDER.indexOf(ft[1]); if (!fo) out.push(spFx(N.favor, { place: townName(ft[0]) }));
  return out;
}
const spCanRun = (id) => !spNeed(id).length;
// 自己報名的分數：底 25 ＋ 功績（上限 25）＋ 交情（上限 12）＋ 介入（舊版 7.3）
function spFeat(id) {
  const F = SPL.FEAT[SP_OF[id]], X = spS();
  if (id === 'np_han') { const M = milS(); return Math.min(SPL.SCORE.featMax, Math.min(F.rep[2], Math.max(0, (repOf('dawn') - F.rep[0]) / F.rep[1])) + Math.min(F.top[1], M.top * F.top[0]) + Math.min(F.camp[1], X.clear * F.camp[0])); }
  const jobs = X.jobs.filter(d => day() - d < F.jobs[0]).length;
  return Math.min(SPL.SCORE.featMax, Math.min(F.rep[2], Math.max(0, (gd('yaobang').rep - F.rep[0]) / F.rep[1])) + Math.min(F.jobs[1], jobs) + Math.min(F.vein[1], Math.max(0, X.vein - F.vein[0])));
}
const SP_REL = { np_han: ['np_huo', 'np_suanpan', 'np_wen', 'np_xiaoman'], yb_head: ['np_miner', 'np_shigan', 'np_yabo'] };
const spRel = (id) => Math.min(SPL.SCORE.relMax, SP_REL[id].reduce((s, k) => s + (tyOld(k) ? SPL.SCORE.rel.old : tyKnown(k) ? SPL.SCORE.rel.known : 0), 0));
const spIvOf = (iv, c) => (iv.sp[c] || 0) * TY_REL.SPEAK + Math.min(SPL.SCORE.giftMax, Math.floor((iv.gift[c] || 0) / SPL.SCORE.giftPer)) + Math.min(SPL.SCORE.canvass[1], iv.cv[c] || 0);

/* ---------- 候選人與分數（舊版 5.3）：分數比，最高分當選；同分現任留任；你要過半（50）才當得上 ---------- */
const spU = () => { const F = window.TIE_FORCE; return F && F.u !== undefined ? F.u : ri(-SPL.SCORE.rnd, SPL.SCORE.rnd); };
// 挑戰者：同鎮的居民（街上的人、不是差役），世界種子挑一位；沒有就是外地來的人
function spChallenger(seat, E, not) {
  const cs = SEAT_DEFS.filter(d => SEAT[d.id].town === SEAT[seat].town && SEAT[d.id].tier === 'street' && !DEF[d.id].guard && !SEAT[d.id].kid && tyHeld(d.id) && !not.includes(d.id) && (typeof childOk !== 'function' || childOk(tyEnt(d.id), 'seat') !== false));
  return cs.length ? cs[Math.floor(wr('spchal:' + spKey(E) + seat, 0, 0) * cs.length)].id : null;
}
function spCands(E, seat) {
  const st = S.npc.seats[seat], iv = spIv(E), out = [], T = SEAT[seat].tier === 'street' ? 'field' : SEAT[seat].tier, S0 = SPL.SCORE, me = spLead() === seat;
  if (me) out.push({ k: 'me', inc: 1, s: S0.player - 5 + spS().sup * SPL.SUP.holderMult + spIvOf(iv, 'me') });   // 你在任：20 ＋ 支持度 × 0.6
  else if (st.p) out.push({ k: 'inc', id: seat, inc: 1, s: S0.holder + (E.elect ? S0.temperElect[tyTemper(seat)] : 0) + spIvOf(iv, seat) });
  const not = [iv.rec].filter(Boolean), ch = spChallenger(seat, E, not);
  out.push({ k: 'chal', id: ch, n: ch ? tyName(ch) : '外地來的人', s: S0.chal[T] + (SEAT[seat].dep && ch === SEAT[seat].dep ? S0.deputy : 0) + (ch ? spIvOf(iv, ch) : 0) });
  if (iv.rec && tyHeld(iv.rec)) out.push({ k: 'rec', id: iv.rec, s: S0.chal[T] + S0.rec + spIvOf(iv, iv.rec) });
  if (iv.self && !me && SP_OF[seat] && spCanRun(seat)) out.push({ k: 'me', s: S0.player + spFeat(seat) + spRel(seat) + spIvOf(iv, 'me') });
  for (const c of out) { c.base = c.s; c.s += spU(); if (!c.n) c.n = c.k === 'me' ? P.name : tyName(c.id); }
  return out;
}
function spWinner(cs) {
  let w = null;
  for (const c of cs) { if (c.k === 'me' && !c.inc && c.s < SPL.SCORE.win) continue; if (!w || c.s > w.s || (c.s === w.s && c.inc)) w = c; }
  return w || cs[0];
}
// 人頭：每個人的票照分數分（贏的人一定最多）
function spHeads(cs, V) {
  const w = cs.map(c => Math.max(1, c.s - 30)), tot = w.reduce((a, b) => a + b, 0), h = w.map(x => Math.floor(V * x / tot));
  let left = V - h.reduce((a, b) => a + b, 0); const ord = w.map((x, i) => [V * x / tot - h[i], i]).sort((a, b) => b[0] - a[0]);
  for (let i = 0; left > 0; i++, left--) h[ord[i % ord.length][1]]++;
  const wi = cs.indexOf(spWinner(cs)); for (let i = 0; i < h.length; i++) if (i !== wi && h[i] >= h[wi] && h[i] > 0) { h[i]--; h[wi]++; i = -1; }
  return h;
}

/* ---------- 場面：10:00 候選人到場（推舉時窯工各自站到支持的人身後），12:00 宣布，14:00 散場 ---------- */
function spVenue(E) {
  if (E.elect) return { map: 'wild', at: SP_ELECT.at, host: SP_ELECT.hostId };
  const V = SP_VENUE[E.id] || SP_VENUE[(SPL.EXAM.find(x => x.seats.includes(SP_OF[E.seats[0]])) || {}).id] || SP_VENUE.dawn;
  if (V.camp) return { map: 'guandao', at: [[71, 10], [73, 10], [77, 10], [79, 10]], host: V.host };
  const b = BLD[BIDX[V.b]], [dx, dy] = b.doors[0]; return { map: b.map || 'wild', at: [[dx - 3, dy + 2], [dx - 1, dy + 2], [dx + 1, dy + 2], [dx + 3, dy + 2]], host: V.host };
}
function spSceneStart(E) {
  const X = spS(), seat = E.seats[0], cs = spCands(E, seat), V = spVenue(E);
  const sc = X.scene = { key: spKey(E), id: E.id, d: E.d, seat, seats: E.seats, elect: E.elect ? 1 : 0, tmp: E.tmp ? 1 : 0, cs, st: 'on', map: V.map, at: V.at, host: V.host, pins: {}, heads: null, voters: [] };
  cs.forEach((c, i) => { if (c.id && c.k !== 'me') sc.pins[c.id] = V.at[i]; if (c.k === 'me') sc.me = V.at[i]; });
  if (E.elect) {
    const vs = SP_VOTERS.filter(v => !cs.some(c => c.id === v)); sc.heads = spHeads(cs, vs.length); let vi = 0;
    cs.forEach((c, i) => { for (let j = 0; j < sc.heads[i]; j++, vi++) { const [x, y] = V.at[i], q = [x + (j >= 5 ? 1 : 0), y + 1 + (j % 5)]; sc.pins[vs[vi]] = q; sc.voters.push(vs[vi]); } });
    if (mapId() === 'wild') spSpawnVoters(sc);
  }
  for (const id in sc.pins) { const e = (S.ents || []).find(x => x.def === id && !x.dead); if (e) { e._path = null; e.awake = S.t + 300; } }
  if (mapId() === V.map) log(`【${spName(E)}】候選人都到了${E.elect ? '窯神廟前。窯工們各自站到支持的人身後。' : '。'}`, 'sys');
}
function spSpawnVoters(sc) {
  for (const id of sc.voters) if (id.startsWith('yb_v') && !S.ents.some(e => e.def === id)) { const m = mkNpc(DEF[id]); placeNear(m, 79 + ri(-3, 3), 28); m.spTemp = 1; S.ents.push(m); }
}
// 候選人與窯工照場面站位
{ const A0 = anchorOf; anchorOf = function (d, h) { const sc = S && S.seatp && S.seatp.scene; if (sc && sc.st !== 'end' && sc.pins[d.id]) return [0, sc.pins[d.id][0], sc.pins[d.id][1], 0]; if (d.spTemp) return [0, 75, 8, 0]; return A0(d, h); }; }
{ const NT0 = npcTurn; npcTurn = function (e) { const sc = S.seatp && S.seatp.scene; if (sc && sc.st !== 'end' && sc.pins[e.def] && e.st === 's') e.st = 'n'; return NT0(e); }; }
function spResolve(sc) {
  if (sc.st !== 'on') return; sc.st = 'told';
  const X = spS(); X.done.push(sc.key); if (X.done.length > 20) X.done.shift();
  for (const seat of sc.seats) spResolveSeat(sc, seat, seat === sc.seat ? sc.cs : spCands({ id: sc.id, d: sc.d, elect: sc.elect, tmp: sc.tmp }, seat));
  X.tmp = X.tmp.filter(t => !(t.d === sc.d && sc.seats.includes(t.seat)));
}
function spResolveSeat(sc, seat, cs) {
  const w = spWinner(cs), inc = cs.find(c => c.inc), E = { id: sc.id, elect: sc.elect, tmp: sc.tmp }, nm = spName(E), role = NPC_BASE[seat].role;
  const how = w.inc ? SPS.exam.stay : !inc ? SPS.exam.win : SPS.exam.win;
  const text = spFx(SPS.exam.result, { name: nm, seat: role, who: w.n, how });
  const host = sc.map === mapId() && (S.ents || []).find(e => e.def === sc.host && !e.dead);
  if (seat === sc.seat && host) say(host, `「${role}：${w.n}${how}！」`);
  log(text, w.k === 'me' ? 'good' : 'sys');
  S.npc.heard.push({ d: day(), kind: 'people', text: text.replace(/^【[^】]*】/, '聽說') }); if (S.npc.heard.length > 30) S.npc.heard.shift();
  if (w.inc) return;
  // 你的介入讓結果翻盤：落選的現任記你一筆
  if (inc && inc.k === 'inc') { const noIv = cs.map(c => Object.assign({}, c, { s: c.s - spIvOf(spIv({ id: sc.id, d: sc.d }), c.k === 'me' ? 'me' : c.id) })); if (spWinner(noIv).inc) tyAddC(seat, TY_REL.BAD.unseated, 'unseated'); }
  if (inc && inc.k === 'me') spLose(sc.elect ? 'elect' : 'exam');
  if (w.k === 'me') return spTake(seat, sc.elect ? 'elect' : 'exam');
  if (inc && inc.k === 'inc') spVacate(seat, sc.elect ? 'elect' : 'exam');
  if (w.id && tyHeld(w.id)) tyRecFill(seat, w.id, w.k !== 'rec');
  else { S.npc.seats[seat].until = day(); seatFill(seat); }
}
// 現任下台：寫世間誌、人從位子上消失（舊版落選的一半遷走、一半留在鎮上當居民；第二版一律離開）
function spVacate(seat, cause) {
  const st = S.npc.seats[seat]; if (!st.p) return;
  chron(seat, 'replace', cause);
  const e = seatEnt(seat); if (e && !e.dead) { e.dead = 1; e.deadT = S.t; }
  Object.assign(st, { last: st.p, pv: DEF[seat].n, p: null, act: null, until: 1e9 });
  for (const k in S.npc.seats) if (S.npc.seats[k].act === seat) S.npc.seats[k].act = null;
  seatApply();
}
// 沒演出來的那件（同天另一件、或整天沒醒著）：直接揭曉
function spQuiet(E) { spResolve({ key: spKey(E), id: E.id, d: E.d, seat: E.seats[0], seats: E.seats, elect: E.elect ? 1 : 0, tmp: E.tmp ? 1 : 0, cs: spCands(E, E.seats[0]), st: 'on', map: null }); }
function spSceneEnd(sc) { sc.st = 'end'; for (let i = S.ents.length - 1; i >= 0; i--) if (S.ents[i].spTemp && mapId() !== 'wild') S.ents.splice(i, 1); spS().scene = null; }
// 每一步：看時間演到哪；漏掉的（睡過頭）照樣揭曉
function spTick() {
  if (!S || S.over || !S.npc) return; const X = spS(), sc = X.scene, h = hour();
  if (sc) {
    if (sc.d < day() || h >= 14) { if (sc.st === 'on') spResolve(sc); spSceneEnd(sc); }
    else if (h >= 12 && sc.st === 'on') spResolve(sc);
    else if (sc.elect && mapId() === 'wild' && sc.st === 'on') spSpawnVoters(sc);
  } else if (h >= 10 && h < 14) {   // 同一天兩件事：推舉、你有份的那件演出來，其餘的到了 12:00 照樣揭曉（不演）
    const es = spEventsOn(day()).filter(E => !X.done.includes(spKey(E))), mine = (E) => (E.elect ? 2 : 0) + (spIv(E).self || spIv(E).rec ? 4 : 0);
    if (es.length) spSceneStart(es.sort((a, b) => mine(b) - mine(a))[0]);
  }
  if (h >= 12) for (const E of spEventsOn(day())) if (!X.done.includes(spKey(E)) && (!X.scene || X.scene.key !== spKey(E))) spQuiet(E);
  for (let i = S.ents.length - 1; i >= 0; i--) { const m = S.ents[i]; if (m.spTemp && !X.scene && mdist(m, { x: 75, y: 8 }) <= 1) S.ents.splice(i, 1); }
  spLeadTick();
}
{ const TP0 = tickPlayer; tickPlayer = function (o) { TP0(o); spTick(); }; }

/* ---------- 出缺時：你有資格就改成臨時考績或推舉（舊版 5.2） ---------- */
{ const SL0 = seatLeave; seatLeave = function (id, why, cause) {
  SL0(id, why, cause); const st = S.npc.seats[id];
  if (!SP_OF[id] || st.p || spLead() === id || !spCanRun(id) || why === 'promote' || why === 'replace') return;
  const d = Math.max(day() + 2, st.until || day() + 3); st.until = 1e9; spS().tmp.push({ id: id === 'yb_head' ? 'tmp_yaobang' : 'tmp_dawn', seat: id, d });
  log(spFx(SPS.exam.tmpNotice, { seat: NPC_BASE[id].role, kind: SPS.exam.tmpKind[id === 'yb_head' ? 'elect' : 'exam'], d, at: '12:00' }), 'sys');
}; }

/* ---------- 準備期的介入（舊版 5.4）：舉薦居民參選、替人說話（花人情）、送禮、拉票、自己報名 ---------- */
function spSpeakers(E, seat) {   // 能替人說話的：同一個鎮、他欠你人情、沒仇
  return Object.keys(S.ties ? S.ties.p : {}).filter(id => DEF[id] && SEAT[id] && SEAT[id].town === SEAT[seat].town && tyCanSpend(id, TY_REL.SPEND.speak) && !(spIv(E).spBy || []).includes(id));
}
function spSpeak(E, cand) {
  const iv = spIv(E), by = spSpeakers(E, E.seats[0])[0]; if (!by || (iv.sp[cand] || 0) >= SPL.SCORE.speakMax) return log('沒有人能替他說話了。', 'bad');
  tySpend(by, TY_REL.SPEND.speak, 'speak'); iv.sp[cand] = (iv.sp[cand] || 0) + 1; (iv.spBy || (iv.spBy = [])).push(by);
  log(spFx(SPS.exam.speakOk, { who: tyName(by) }) + `（+${TY_REL.SPEAK}）`, 'good');
}
function spGift(E, cand) {
  if (E.id === 'dawn' || E.id === 'tmp_dawn') { if (P.gold < 10) return; P.gold -= 10; facLose('dawn', -SHL_DATA.LEAD.DAWN_GIFT_REP, '考績送禮'); return log(SPS.exam.dawnNo, 'bad'); }
  const iv = spIv(E); if (P.gold < SPL.SCORE.giftPer) return log('銀兩不夠。', 'bad');
  P.gold -= SPL.SCORE.giftPer; iv.gift[cand] = (iv.gift[cand] || 0) + SPL.SCORE.giftPer; log(SPS.exam.giftOk + `（${iv.gift[cand]} 兩）`, 'good');
  if (tyRoll('seen', SPL.GIFT.seen)) { log(SPS.gift.seen, 'bad'); favorAdd(-1, '送禮被看見'); }
}
// 拉票：拉票期每天一次，在窯神廟前跑一圈（跑條兩小時），成功率照說服（舊版 talkP，不扣通緝）
const spCanvassP = () => talkP(0, false);
function spCanvass(E, cand) {
  const iv = spIv(E); if (iv.cvd === day()) return log('今天已經跑過一圈了。', 'bad');
  actRing(120, '拉票', () => {
    passTime(120, { safe: 1 }); iv.cvd = day();
    if (tyRoll('canvass', spCanvassP())) { iv.cv[cand] = Math.min(SPL.SCORE.canvass[1], (iv.cv[cand] || 0) + SPL.SCORE.canvass[0]); log(SPS.exam.canvassOk + `（+${SPL.SCORE.canvass[0]}）`, 'good'); const w = S.ents.find(e => /^kiln_w/.test(e.def) && !e.dead && mdist(e, P) < 12); if (w) say(w, '「行，我站他那邊。」'); }
    else log(SPS.exam.canvassNo, 'bad');
    UI.refresh();
  });
}
function spJoin(E, who) { const iv = spIv(E); if (who === 'me') { iv.self = 1; log(spFx(SPS.exam.meOk, { seat: NPC_BASE[E.seats[0]].role }), 'good'); } else { iv.rec = who; log(spFx(SPS.exam.joined, { who: tyName(who), seat: NPC_BASE[E.seats[0]].role }), 'good'); } }

/* ---------- 玩家當首領（舊版第 7 節） ---------- */
function spTake(seat, how) {
  const X = spS(), st = S.npc.seats[seat];
  if (st.p) spVacate(seat, how);
  Object.assign(st, { p: null, act: null, until: 1e9 });
  Object.assign(X, { seat, since: day(), sup: SPL.SUP.start, next: day() + SPL.EVERY, visit: day(), here: day(), caught: 0, task: null, acting: 0, pols: {}, fund: 'aid', pol: seat === 'np_han' ? 'yan' : X.pol, ore: 'mid', dues: 'mid' });
  S.npc.chron.push({ d: day(), n: P.name, seat: NPC_BASE[seat].role, ev: 'appoint' });
  log(spFx(SP3.take, { seat: spTitle(seat) }) + (seat === 'np_han' ? '點卯的日子，到破曉營的點將台上點兵。' : '窯場那張窯首椅是你的了，十日內要回去議事一次。'), 'good');
  if (typeof facBanner === 'function') facBanner(`上任・${spTitle(seat)}`);
  UI.refresh();
}
function spLose(why, quiet) {
  const X = spS(), seat = X.seat; if (!seat) return;
  const cause = why === 'exam' || why === 'elect' || why.startsWith('lead_') ? why : 'lead_' + why;
  S.npc.chron.push({ d: day(), n: P.name, seat: NPC_BASE[seat].role, ev: 'resign', cause });
  const st = S.npc.seats[seat]; st.until = day() + ri(5, 15); st.act = null;
  Object.assign(X, { seat: null, cool: day() + SPL.COOL, acting: 0, task: null }); if (!X.held.includes(seat)) X.held.push(seat);
  log(spFx(SP3.lose, { seat: spTitle(seat), why: SP3.why[why] || SP3.why['lead_' + why] || why }), 'bad');
  if (typeof facBanner === 'function') facBanner(`卸任・${spTitle(seat)}`);
  UI.refresh();
}
const spTownOf = (seat) => SEAT[seat].town;
const spAtPost = (seat) => seat === 'np_han' ? mapId() === 'guandao' && (inCamp(P.x, P.y) || inTown(P.x, P.y)) : mapId() === 'wild' && inTown(P.x, P.y);
// 每一步：人在任上記一下；兇名、通緝第 2 檔、退出軍團或窯幫就立刻丟位子
function spLeadTick() {
  const X = S.seatp, seat = X && X.seat; if (!seat) return;
  if (spAtPost(seat)) { X.here = day(); if (X.acting) { X.acting = 0; log(`回到任上了。${spTitle(seat)}的事又由你管。`, 'good'); } }
  if (kTier(P.karma) === 'xiong' || (P.wanted || 0) >= 2) return spLose('lead_law');
  if (seat === 'np_han' ? !dawnIn() : guildRank('yaobang') < 0) return spLose('lead_quit');
}
// 每天清晨：季初定事務；每十日結算俸、公費、規費、點兵／議事；支持度不足、久不到任、被告發
{ const DW0 = dawn; dawn = function () {
  DW0(); if (!S.seatp) return; const X = S.seatp, seat = X.seat, d = day();
  // 漏掉的場面（整天沒醒著）：照樣揭曉
  for (let dd = Math.max(1, d - 3); dd < d; dd++) for (const E of spEventsOn(dd)) if (!X.done.includes(spKey(E))) spQuiet(E);
  if (!seat) return;
  if (spDoS(d) === 1 || !X.task && X.since === d - 1) X.task = X.task && X.task.due >= d ? X.task : { k: pick(SPL.TASKS[SP_OF[seat]]), due: d + SPL.TASK_DAYS - 1 };
  if (X.task && !X.task.done && X.task.due < d) { log(spFx(SP3.taskMiss, { name: SP3.task[X.task.k] }), 'bad'); spSup(SPL.SUP.task); if (X.task.k === 'cave') favorAdd(SPL.TASK.caveFavor, '礦道塌方沒人管'); X.task = null; }
  const away = d - X.here;
  if (away >= SPL.SUP.away[1]) return spLose('lead_away');
  if (away >= SPL.SUP.away[0] && !X.acting) { X.acting = 1; log(spFx(SP3.actingLog, { town: townName(spTownOf(seat)), seat: spTitle(seat) }), 'bad'); }
  if (d < X.next) return;
  X.next = d + SPL.EVERY;
  if (d - X.visit > SPL.EVERY) { log(spFx(SP3.visitMiss, { visit: SP3.visit[SP_OF[seat]] }), 'bad'); spSup(SPL.SUP.perVisit); }
  if (seat === 'np_han') {
    const pay = SPL.PAY.seat_dy_recruit, F = SPL.FUND; P.gold += pay; log(spFx(SP3.pay, { seat: spTitle(seat), n: pay }), 'good');
    if (X.fund === 'skim') {
      P.gold += F.seat_dy_recruit; log(spFx(SP3.skim, { n: F.seat_dy_recruit }), 'crime');
      if (tyRoll('skim', F.skimCatch)) { X.caught++; log(SP3.caught, 'bad'); spSup(SPL.SUP.skim); if (X.caught >= F.skimFire) { addW('obstruct', null, F.fireW); return spLose('lead_fired'); } }
    } else if (X.fund === 'buy') { X.buy = d + SPL.EVERY; log(SP3.buy, 'good'); }
    else { const t = twS().duyin; t.F = r2(Math.min(TWD.F_CAP, t.F + F.seat_dy_recruit)); log(spFx(SP3.aid, { n: F.seat_dy_recruit }), 'good'); }
  } else {
    const n = SPL.DUES[X.dues]; P.gold += n; log(spFx(SP3.dues, { n }), 'good');
    spSup(SPL.DUES_SUP[X.dues] + SPL.ORE_SUP[X.ore]);
  }
  if ((X.caught || (X.evil && d - X.evil <= 30)) && tyRoll('exposeMe', SPL.SUP.exposeP)) { log(SP3.expose, 'bad'); return spLose('lead_exposed'); }
  if (X.sup < SPL.SUP.floor) return spLose('lead_sup');
  UI.refresh();
}; }
function spSup(n) { const X = spS(); if (!n) return; X.sup = clamp(X.sup + n, 0, 100); }
// 政策（一季改一次）：百夫長嚴守／寬待／練兵；窯首礦價、規費
const spSeasonKey = () => spSeason(day()) + 4 * spYear(day());
const spPolOk = (k) => (spS().pols || {})[k] !== spSeasonKey();
function spSetPol(k, v) {
  const X = spS(); if (!spPolOk(k)) return log(SP3.once, 'bad');
  X[k] = v; (X.pols || (X.pols = {}))[k] = spSeasonKey();
  const head = k === 'pol' ? '政策' : k === 'ore' ? '礦價' : '規費', name = spPolName(k, v);
  log(spFx(SP3.set, { head, v: name }), 'good'); UI.refresh();
}
// 事務的處理
function spTaskDo(how) {
  const X = spS(), t = X.task; if (!t || t.done) return; const T = SPL.TASK;
  const cost = { pay: T.pay, hire: T.cavePay, wagePay: T.wage }[how] || 0;
  if (cost && P.gold < cost) return log('銀兩不夠。', 'bad'); P.gold -= cost;
  if (how === 'release') facLose('dawn', -T.desertRep, '放走逃兵');
  if (how === 'cut') X.dues = X.dues === 'high' ? 'mid' : 'low';
  if (how === 'escort' || how === 'dig') { const h = how === 'escort' ? T.desertH : T.caveH; return actRing(h * 60, SP3.tAct[how], () => { passTime(h * 60, { fat: 10 }); if (!S.over) { t.done = 1; log(SP3.tOk, 'good'); spSup(2); UI.refresh(); } }); }
  t.done = 1; log(SP3.tOk, 'good'); UI.refresh();
}
// 守線徵召：下一次獸潮到渡陰守線出場就算
{ const LE0 = lineEnd; lineEnd = function (g, ret) { LE0(g, ret); const t = S.seatp && S.seatp.task; if (t && t.k === 'line' && !t.done) { t.done = 1; log(SP3.tOk, 'good'); } }; }

/* ---------- 點兵（百夫長：06:00–08:00 站上點將台）、議事（窯首：坐上窯首椅） ---------- */
const SP_DAIS = [75, 9];
function spRoll() {
  const X = spS(); if (X.visit === day()) return log('今天已經點過兵了。');
  const line = (S.ents || []).filter(e => /^px_s\d$|^np_recruit$/.test(e.def) && !e.dead && CAMP_FORM.some(([x, y]) => e.x === x && e.y === y));
  say(P, '「點卯！」');
  line.forEach((e, i) => setTimeout(() => say(e, '「到！」'), window.ACT_FAST ? 0 : (i + 1) * 420));
  actRing(60, '點兵', () => {
    passTime(60, { safe: 1 }); X.visit = day(); X.here = day();
    log(spFx(SP3.mustered, { list: line.length ? line.map(eName).join('、') : '' }).replace('：。', '。') || SP3.musterNone, 'good'); UI.refresh();
  });
  if (ACT && !window.ACT_FAST) ACT.dur = (line.length + 1) * 420 + 600;
}
function spCouncil() {
  const X = spS(); if (X.visit === day()) return;
  actRing(60, '議事', () => {
    passTime(60, { safe: 1 }); X.visit = day(); X.here = day();
    const m = (S.ents || []).find(e => e.def === 'np_miner' && !e.dead); if (m) say(m, '「窯上的事，照窯首說的辦。」');
    log(SP3.talked, 'good'); UI.refresh(); if (typeof spPanel === 'function') spPanel();
  });
}
function spStepped() {
  if (!S || S.over || S.arrest || ACT || PANEL) return; const X = S.seatp, seat = X && X.seat; if (!seat) return;
  if (seat === 'np_han' && mapId() === 'guandao' && P.x === SP_DAIS[0] && P.y === SP_DAIS[1]) { const h = hour(); if (h >= 6 && h < 8 && X.visit !== day()) return spRoll(); if (typeof spPanel === 'function') spPanel(); }
  if (seat === 'yb_head' && mapId() === 'wild' && P.x === YB_CHAIR[0] && P.y === YB_CHAIR[1]) { if (X.visit !== day()) return spCouncil(); if (typeof spPanel === 'function') spPanel(); }
}
{ const ms0 = mapStepped; mapStepped = function () { const r = ms0(); spStepped(); return r; }; }
// 窯首在任：那張椅子上沒有別人；百夫長在任：渡陰關募兵處沒有韓厲（他升調了）
// 百夫長在任：軍裡的當值由你自己點兵代替（每日的點卯、軍令都算你到了）
{ const MN0 = milNewDay; milNewDay = function (d) {
  const X = milS(), me = spLead() === 'np_han';
  if (me) { for (const k of [d - 1, d]) { X.roll[k] = 1; X.turned[k] = 1; } X.awol = null; X.missed = 0; }   // 百夫長沒有擅離這回事
  const last = S.log[S.log.length - 1]; MN0(d); const n = S.log.lastIndexOf(last) + 1;   // 記錄滿 90 條會從頭丟，用物件找起點
  if (me) for (let i = S.log.length - 1; i >= n; i--) if (/今天是當值日/.test(S.log[i].t)) S.log.splice(i, 1);
}; }

/* ---------- 位子對地方的影響：首領的性情或你的政策（舊版 6.3、7.4），出缺時治安 −1；走城況的每日推力 ---------- */
function spOff(town) {
  const o = { P: 0, O: 0 }, FX = SPL.FX, vac = SPL.VACANT;
  const seat = town === 'huiyao' ? 'np_zhou' : 'np_han', fx = FX[SHL_DATA.SEAT_OF[seat]];
  if (spLead() === seat) { const f = fx[S.seatp.pol]; if (f) { o.P += f.P || 0; o.O += f.O || 0; } }
  else if (tyHeld(seat)) { const f = fx[tyTemper(seat)]; if (f) { o.P += f.P || 0; o.O += f.O || 0; } }
  else o.O += vac.O;
  return o;
}
{ const TT0 = twTick; twTick = function (d) {
  const W = twS(); if (W && S.npc) for (const id of TW_IDS) { const o = spOff(id), pu = W.pulse[id]; if (pu) { pu.P += o.P * TWD.K_REG; pu.O += o.O * TWD.K_REG; } }
  return TT0(d);
}; }
// 窯首的礦價：石記鐵鋪的礦料收購價（你定的，或窯首的性情：貪壓價、廉抬價）
SELL_MULTS.push((e, it) => {
  if (shopOf(e) !== 'hy_smith' || SHL_DATA.ITEM_CLASS[it.id] !== 'ore') return 1;
  if (spLead() === 'yb_head') return SPL.ORE[S.seatp.ore];
  const f = tyHeld('yb_head') && SPL.FX.seat_yb_head[tyTemper('yb_head')]; return f ? f.ore : 1;
});
// 練兵、買軍需：渡陰關榜上的委託銀兩 +10%
{ const QR0 = questReward; questReward = function (q) {
  const r = QR0(q), X = S.seatp; if (!X || X.seat !== 'np_han' || qTown(q) !== 'duyin') return r;
  return Math.round(r * (X.pol === 'drill' ? SPL.DRILL : 1) * (X.buy >= day() ? SPL.FUND.buy : 1));
}; }
