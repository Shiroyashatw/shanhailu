'use strict';
/* V2-HB 鍛劍大會與比武大會（原會）。數字照舊版 ../js/evt_data.js 的 SHL_DATA.FEST_TIERS.local、FEST_FOES、FEST（字串也用它的 STR），規則照舊版 js/evt_fest.js 精簡。
 * 一屆：報名 D−10 … D−1 → 鍛劍評選 D（10:00 在石記鐵鋪門前）→ 等兩日 → 比武 D＋3（09:00 起在破曉營校場畫的圈裡）。一年兩場：夏 20 日、冬 5 日（D＝鍛劍那天）。
 *   開報名那天灰窯有大事件（evtBusy，V2-HA）就整屆延後 10 日。只做原會（山會、天下會的城還沒有）。
 * 看得到的：報名期鐵鋪門口一塊報名榜、校場插彩旗與一塊比武榜；鍛劍那天鐵鋪東邊擺長案，參賽的兵器擺在案上、匠人站在自己的作品後面，洪爐會的老匠一把一把拿起來看，
 *   看完唱名次；比武那天（與預選的 D−1）校場地上用白灰畫一個圈，破曉的兵與鎮民圍一圈，醫官溫姑在圈邊。
 * 鍛劍評分（主代理改寫）：品級（凡 10、良 25、稀 45、傳 70）＋詞綴條數 ×4（物品實例的 af，V2-HD 寫）＋落款 +3＋用料（基底價 ÷2，上限 30）＋評審 ±5。
 * 比武不致死：圈裡打，生命掉到兩成判輸、走出圈算認輸；對手倒下不會死、不算殺人。NPC 對 NPC 照強度比定勝負（擲骰在排表時就定了），人在校場就真的在圈裡打給你看。
 * 存檔 S.tourn（見 tnX）；物件 540–544（畫在 art_tourn.js）。測試鉤：window.TOURN_FORCE = { 標籤: 0–1 }（judge、nj、m、blade、chal…）。
 * 對外：tournOn()（大會期間 true）、tnNow()（這一屆，沒有回 null）。 */

const TNT = SHL_DATA.FEST_TIERS.local, TNC = SHL_DATA.FEST, TNS = TNC.STR, TNF = SHL_DATA.FEST_FOES;
const TN = {
  town: 'huiyao', notice: TNT.notice, signup: TNT.duel.signup, after: TNT.duel.after,
  board: [102, 29], table: [[102, 31], [103, 31], [104, 31], [105, 31]], judgeAt: 600, per: 8,   // 鍛劍：報名榜、長案（每格擺兩把）、10:00 開評、一把看 8 分鐘
  ring: [75, 13], R: 3, foeAt: [77, 13], npcAt: [73, 13], duelAt: 540, wait: 60,                 // 比武：圈心、半徑（格）、09:00 開賽、等你進圈最多 60 分鐘
  cboard: [71, 17], mat: [81, 15], bai: [75, 9], med: [79, 11],
  flags: [[64, 11], [64, 16], [82, 11], [69, 10], [80, 10], [82, 17]],
  score: { R: TNC.SCORE.R, A: TNC.SCORE.A, M: TNC.SCORE.M, J: TNC.SCORE.J, npcJ: TNC.SCORE.npcJ, matCap: 30, matDiv: 2 }
};
const tnR = (tag, a, i) => { const F = window.TOURN_FORCE; return F && F[tag] !== undefined ? F[tag] : wr('tn-' + tag, a, i | 0); };
const tnBetween = (lo, hi, u) => lo + Math.min(hi - lo, Math.floor(u * (hi - lo + 1)));

/* ---------- 物件 ---------- */
Object.assign(O, { TBOARD: 540, TFLAG: 541, TTABLE: 542, TRING: 543, TMAT: 544 });
ODEF[O.TBOARD] = { n: '報名榜', b: true, s: false, l: 0, t: '' };
ODEF[O.TFLAG] = { n: '彩旗', b: true, s: false, l: 0, t: '竹竿上一面三角彩旗，大會的時候才插。' };
ODEF[O.TTABLE] = { n: '長案', b: true, s: false, l: 0, t: '' };
ODEF[O.TRING] = { n: '白灰圈', b: false, s: false, l: 0, t: '' };
ODEF[O.TMAT] = { n: '空草蓆', b: true, s: false, l: 0, t: '' };

/* ---------- 存檔 ---------- */
function tnX() {
  const x = S.tourn || (S.tourn = {}), d0 = { made: [], cur: null, last: 0, n: 0, title: null, prize: null, hist: [], chal: 0 };
  for (const k in d0) if (x[k] === undefined) x[k] = d0[k];
  return x;
}
const tnNow = () => (S && S.tourn && S.tourn.cur) || null;
const tnAt = (d, m) => (d - 1) * 1440 + m;
const tnMin = () => S.t % 1440;
function tnStage(c) {
  c = c || tnNow(); if (!c) return null; const d = day();
  return d < c.D - TN.notice ? null : d < c.D ? 'notice' : d === c.D ? 'forge' : d < c.D + TN.after ? 'wait' : d === c.D + TN.after ? 'duel' : null;
}
function tournOn() { const c = tnNow(); return !!c && !c.over && !!tnStage(c); }
// 第 d 日以後最近的一屆（鍛劍日 D 照 FEST_TIERS.local.forge.days）
function tnNextD(d) {
  const T = SHL_DATA.TIME, y = Math.floor((d - 1) / T.YEAR_DAYS); let best = 0;
  for (const yy of [y - 1, y, y + 1]) for (const [s, dd] of TNT.forge.days) { const D = yy * T.YEAR_DAYS + s * T.SEASON_DAYS + dd; if (D + TN.after >= d && (!best || D < best)) best = D; }
  return best;
}
const tnDate = (D) => `${SHL_DATA.SEASONS[SHL_TIME.seasonOf(tnAt(D, 0))]} ${SHL_TIME.dayOfSeason(tnAt(D, 0))} 日`;

/* ---------- 開一屆、收一屆 ---------- */
function tnStart(D0) {
  const x = tnX(); x.last = D0;
  const busy = typeof evtBusy === 'function' && evtBusy(TN.town), D = D0 + (busy ? SHL_DATA.EVT ? SHL_DATA.EVT.CAL_DELAY : 10 : 0);
  x.n++;
  x.cur = { D, n: x.n, mine: null, fr: null, rev: 0, fw: '', ask: 0, pz: null, duelIn: 0, pre: 0, br: null, bq: null, fight: null, spar: 0, stall: [0, 0], bk: [], over: 0 };
  if (busy) log(`灰窯原出了大事，原會往後延十天：鍛劍改在${tnDate(D)}。`, 'sys');
  const t = fill(TNS.notice, { tier: TNT.name, town: TOWN_NAME, date: tnDate(D) });
  if (!P._away) { log(t, 'good'); if (typeof facBanner === 'function') facBanner(`${TNT.name}：鍛劍大會、比武大會開始報名`); }
  if (typeof evtLog === 'function') evtLog(t);
}
function tnEnd() {
  const x = tnX(), c = x.cur; if (!c) return;
  if (!c.rev) { if (!c.fr) tnJudge(); tnReveal(); }
  if (!c.over) tnFinishDuel();
  x.hist.push([c.D, c.fw || '—', c.dw || '—']); if (x.hist.length > 20) x.hist.shift();
  x.cur = null; tnClean();
}
// 每一步（mapTick）：開報名、評鍛劍、排對戰表、比武、落幕
function tnClock() {
  const x = tnX(), d = day();
  if (x.cur && d > x.cur.D + TN.after) tnEnd();
  if (!x.cur) { const D = tnNextD(d); if (D && d >= D - TN.notice && x.last < D) tnStart(D); }
  const c = x.cur; if (!c) return;
  if (!c.fr && (d > c.D || (d === c.D && tnMin() >= TN.judgeAt))) tnJudge();
  if (c.fr && !c.rev && !tnWatchingForge()) tnReveal();
  if (!c.br && (d > c.D + TN.after - 1 || (d === c.D + TN.after - 1 && tnMin() >= 1200))) tnSetupDuel();
  if (c.br && !c.over && d === c.D + TN.after && tnMin() >= TN.duelAt) tnDuelTick();
  if (c.br && !c.over && (d > c.D + TN.after || (d === c.D + TN.after && tnMin() >= 1020))) tnFinishDuel();
}
{ const f0 = mapTick; mapTick = function (o) { f0(o); if (S && !S.over) { tnClock(); tnFightTick(); } }; }

/* ---------- 自己打的兵器：打造時記一筆（只記主手兵器） ---------- */
let TN_MK = 0;
{ const f0 = craftMake; craftMake = function (c) { TN_MK = c && c.sk === 'duan' ? 1 : 0; try { return f0(c); } finally { TN_MK = 0; } }; }
{ const f0 = addItem; addItem = function (id, n, st, q, lk) {
  if (TN_MK && ITEMS[id] && ITEMS[id].t === 'weapon' && ITEMS[id].slot === 'main') { const m = tnX().made; for (let i = 0; i < (n || 1); i++) m.push({ id, q: gradeOf({ id, q }), d: day() }); if (m.length > 20) m.splice(0, m.length - 20); }
  return f0.apply(this, arguments);
}; }
// shortcut: 第二版的兵器實例不記誰打的，用打造帳對代號與品級；同代號同品級買來的那把也交得出去，物品實例有作者欄位時改讀它
const tnMadeOf = (it, D) => tnX().made.findIndex(m => m.id === it.id && m.q === gradeOf(it) && m.d >= D - TNT.forge.recent);
const tnEntries = (c) => P.inv.map((it, i) => [it, i]).filter(([it]) => ITEMS[it.id].t === 'weapon' && ITEMS[it.id].slot === 'main' && !it.st && tnMadeOf(it, c.D) >= 0);
function tnGive(it) { if (it.af || it.u) P.inv.push(Object.assign({}, it, { n: 1 })); else addItem(it.id, 1, 0, it.q, it.lk); }

/* ---------- 資格（SPEC-ARENA 第 4 節） ---------- */
function tnBan(kind) {
  if (kTier(P.karma) === 'xiong') return TNS.banXiong;
  if (S.arrest) return TNS.banJail;
  if (kind === 'duel' && lawSt().w > 0) return fill(TNS.banWanted, { jur: '官府' });
  return '';
}
const tnHonglu = () => typeof guildRank === 'function' && guildRank('honglu') >= 0;
function tnQual(kind) {
  const b = tnBan(kind); if (b) return { ok: false, why: b };
  if (kind === 'forge') return fameOf('jiang') >= TNT.qual.forge.fame || tnHonglu() ? { ok: true } : { ok: false, door: 'item', why: TNS.dueBlue };
  if (fameOf('wu') >= TNT.qual.duel.fame || repOf('dawn') >= TNT.qual.duel.alt.rep[1]) return { ok: true };
  const c = tnNow(); return c && c.pre === 1 ? { ok: true, door: 'prelim' } : { ok: false, door: 'prelim', why: c && c.pre === -1 ? TNS.prelimBar : fill(TNS.needPrelim, { date: c ? tnDate(c.D - 1) : '' }) };
}

/* ---------- 鍛劍 ---------- */
const tnMat = (id) => Math.min(TN.score.matCap, Math.round(ITEMS[id].v / TN.score.matDiv));
function tnScore(it, D) {
  const Q = TN.score, J = Math.round((tnR('judge', D, 99) * 2 - 1) * Q.J);
  return Q.R[gradeOf(it)] + Q.A * (it.af || []).length + (it.lk === 1 ? Q.M : 0) + tnMat(it.id) + J;
}
function tnSubmit(i) {
  const c = tnNow(), it = P.inv[i]; if (!c || tnStage(c) !== 'notice' || c.mine || !it) return '';
  const q = tnQual('forge'); if (!q.ok && q.door !== 'item') return q.why;
  if (!q.ok && gIdx(gradeOf(it)) < gIdx(TNT.qual.forge.item)) return TNS.dueBlue;
  const fee = tnHonglu() ? 0 : TNT.forge.fee; if (P.gold < fee) return '銀兩不足。';
  P.gold -= fee; const m = tnMadeOf(it, c.D); tnX().made.splice(m, 1);
  c.mine = Object.assign({}, it, { n: 1 }); delete c.mine.n; removeItem(i, 1);
  const t = fill(TNS.forgeDone, { name: itemName(c.mine) }); log(t, 'good'); save(); return t;
}
const TN_SMITH_LOOK = [{ head: 'short', hair: '#2a2622', skin: 2, body: 'apron', cloth: '#5a4a42' }, { head: 'beard', hair: '#4a4038', skin: 1, body: 'apron', cloth: '#6a5a48' },
  { head: 'bald', hair: '#777', skin: 3, body: 'apron', cloth: '#4a4038' }, { head: 'hat', hair: '#333', skin: 0, body: 'tunic', cloth: '#5a6a5a', hat: '#6a5a3a', pants: '#3a3430' },
  { head: 'short', hair: '#5a4a3a', skin: 2, body: 'tunic', cloth: '#7a5a3a', pants: '#3a3430' }, { head: 'beard', hair: '#2a2420', skin: 3, body: 'apron', cloth: '#5a4a5a' }];
const tnShopKeeper = (sh) => Object.values(DEF).find(d => d.shop === sh && d.id !== undefined && (typeof childOk !== 'function' || childOk(d.id)));
function tnJudge() {
  const c = tnNow(), D = c.D, L = [], F = TNT.forge;
  F.seats.forEach(([seat, base], i) => { const d = tnShopKeeper(seat === 'seat_hy_smith' ? 'hy_smith' : 'dy_smith'); if (d) L.push({ n: d.n, base, look: d.look, def: seat === 'seat_hy_smith' ? d.id : null }); });
  const total = tnBetween(F.npc[0], F.npc[1], tnR('fn', D));
  for (let i = 0; L.length < total; i++) L.push({ n: NPC_GEN.nameOf('tnsm' + D + i, 'soldier', 'm'), base: tnBetween(F.base[0], F.base[1], tnR('fb', D, i)), look: TN_SMITH_LOOK[i % TN_SMITH_LOOK.length], far: 1 });
  L.forEach((r, i) => { r.s = Math.round(r.base + (tnR('nj', D, i) * 2 - 1) * TN.score.npcJ); r.it = { id: TNC.NPC_BASES[Math.floor(tnR('nb', D, i) * TNC.NPC_BASES.length)], q: (TNC.NPC_RARE.find(([lo]) => r.s >= lo) || [0, 'white'])[1] }; });
  if (c.mine) L.push({ n: P.name, s: tnScore(c.mine, D), me: 1, it: c.mine });
  c.fr = L.map((r, i) => ({ n: r.n, s: r.s, me: r.me || 0, it: r.it, look: r.look || null, def: r.def || null, slot: i }));   // slot：在長案上的位置（擺上去的順序）
  c.rank = c.fr.map((r, i) => i).sort((a, b) => c.fr[b].s - c.fr[a].s || c.fr[b].me - c.fr[a].me);
  c.fw = c.fr[c.rank[0]].me ? P.name : c.fr[c.rank[0]].n; c.jt = S.t; c.rev = 0;
}
// 唱名次：名次獎、魁首的兵器
function tnReveal() {
  const c = tnNow(); if (!c || !c.fr || c.rev) return; c.rev = 1;
  const w = c.fr[c.rank[0]], ri = c.rank.findIndex(i => c.fr[i].me);
  const t = fill(TNS.forgeRes, { tier: TNT.name, w: c.fw, s: w.s }); log(t, 'good'); if (typeof evtLog === 'function') evtLog(t);
  if (ri >= 0) {
    const me = c.fr[c.rank[ri]]; log(fill(TNS.forgeMine, { name: itemName(c.mine), s: me.s, rank: ri + 1 }), ri < 3 ? 'good' : '');
    tnAward('forge', ri, c.mine.lk !== -1);
    if (ri === 0) { c.ask = 1; log(`洪爐會想用 ${tnPrizePrice(c.mine)} 兩買下你的${itemName(c.mine)}，當比武的頭獎。去鐵鋪門口的報名榜回話。`, 'good'); }
    else { tnGive(c.mine); log(fill(TNS.returned, { name: itemName(c.mine) })); c.mine = null; }
  }
  if (ri !== 0) c.pz = { it: w.it, by: w.n };
  if (typeof facBanner === 'function') facBanner(`鍛劍魁首：${c.fw}`);
  save();
}
const tnPrizePrice = (it) => Math.floor(itemValue(it) * 0.6 * TNC.BUY_PRIZE);
function tnSell() { const c = tnNow(); if (!c || !c.ask) return; const n = tnPrizePrice(c.mine); P.gold += n; c.pz = { it: c.mine, by: P.name, me: 1 }; log(fill(TNS.sold, { n, name: itemName(c.mine) }), 'good'); c.mine = null; c.ask = 0; save(); }
function tnKeep(auto) {
  const c = tnNow(); if (!c || !c.ask) return; tnGive(c.mine); log(fill(auto ? TNS.returned : TNS.kept, { name: itemName(c.mine) }));
  const r = c.fr[c.rank[1]]; c.pz = r ? { it: r.it, by: r.n } : null; c.mine = null; c.ask = 0; save();
}
// 名次獎（idx 0＝魁首／冠軍）
function tnAward(kind, idx, signed) {
  const A = (TNT.award[kind] || [])[idx], silver = (TNT.prize[kind] || [])[idx] || 0, fm = (TNT.fame[kind] || [])[idx] || 0;
  if (silver) P.gold += silver;
  if (kind === 'forge' && !signed) return;   // 不落款：只有名次與銀兩
  if (fm) fameAdd(kind === 'forge' ? 'jiang' : 'wu', fm, { src: 'fest_' + kind, big: true });
  if (A && kind === 'duel' && kTier(P.karma) === 'bad') log(TNS.evilNoRep);
  else if (A) {
    if (kind === 'forge' && tnHonglu()) gd('honglu').rep = Math.round((gd('honglu').rep + A.rep) * 100) / 100;
    if (kind === 'duel' && A.rep) facRep('dawn', A.rep, '比武大會');
    (A.favor || []).forEach(([pl, n]) => favorAdd(n, kind === 'forge' ? '鍛劍大會' : '比武大會', pl === 'poxiao' ? 'duyin' : pl));
  }
  if (idx === 0) {
    const both = kind === 'duel' && tnNow() && tnNow().pz && tnNow().pz.me, t = TNT.title[both ? 'both' : kind];
    tnX().title = { name: t.name, until: day() + t.days - 1 }; log(`你得了「${t.name}」的名號（${t.days} 日）。`, 'good');
    if (typeof facBanner === 'function') facBanner(`名號：${t.name}`);
  }
}
const tnTitle = () => { const t = S && S.tourn && S.tourn.title; return t && t.until >= day() ? t.name : ''; };
// 現在是不是在看鍛劍評選：鍛劍那天、人在灰窯原的長案附近、還沒唱完
function tnWatchingForge() {
  const c = tnNow(); if (!c || !c.fr || c.rev || day() !== c.D || mapId() !== 'wild' || P._away) return false;
  return Math.abs(P.x - 103) <= 9 && Math.abs(P.y - 31) <= 7 && S.t - c.jt < (c.fr.length + 2) * TN.per;
}

/* ---------- 比武：排表 ---------- */
const TN_FIGHTER_LOOK = { head: ['short', 'beard', 'bald', 'hood', 'helmet', 'hat'], hair: ['#2a2622', '#3a3028', '#1a1a1a', '#5a4a3a', '#777'], cloth: ['#5f6650', '#4a4038', '#6a3a2a', '#3a4a5a', '#2a3434', '#7a3a2a', '#5a4a6a'] };
function tnLookFor(seed) {
  const h = (i) => tnR('look', seed, i), pk = (L, i) => L[Math.floor(h(i) * L.length)], F = TN_FIGHTER_LOOK;
  return { head: pk(F.head, 0), hair: pk(F.hair, 1), skin: Math.floor(h(2) * 4), body: h(3) < 0.4 ? 'armor' : 'tunic', cloth: pk(F.cloth, 4), pants: '#3a3430', hat: '#6a5a3a' };
}
function tnSetupDuel() {
  const c = tnNow(), D = c.D, U = TNT.duel;
  if (c.ask) tnKeep(true);
  const ss = U.foes.map((f, i) => (Array.isArray(f) ? tnBetween(f[0], f[1], tnR('fs', D, i)) : f));
  if (!c.duelIn) ss.push(U.path[0][0]);
  ss.sort((a, b) => a - b);
  const pool = ss.map((s, i) => ({ n: NPC_GEN.nameOf('tnf' + D + i, 'soldier', 'm'), s, look: tnLookFor(D * 16 + i) }));
  // 排表：你在第 0 格；第 r 輪的對手那一組放一位 path[r] 強度的種子（舊版 setupDuel）
  const slots = [c.duelIn ? { n: P.name, s: 0, me: 1 } : pool.shift()], seeds = [];
  for (let r = 0; r < 3; r++) {
    const [lo, hi] = U.path[r], cand = pool.filter(x => x.s >= lo && x.s <= hi);
    const pick = cand.length ? cand[Math.floor(tnR('seed', D, r) * cand.length)] : pool[pool.length - 1];
    pool.splice(pool.indexOf(pick), 1); seeds.push(pick);
  }
  for (let r = 0; r < 3; r++) { slots.push(seeds[r]); for (let k = 1; k < Math.pow(2, r); k++) slots.push(pool.shift()); }
  c.br = { L: slots, A: slots.map((x, i) => i), r: 1, W: [], lost: {} };
  log(`${TNT.name}比武的對戰表貼出來了：八個人，三輪見分曉。`, 'sys');
}
const tnPairs = (br) => { const o = []; for (let i = 0; i + 1 < br.A.length; i += 2) o.push([br.A[i], br.A[i + 1], i >> 1]); return o; };
const tnNpcWin = (c, a, b, i) => tnR('m', c.D, c.br.r * 8 + i) < c.br.L[a].s / (c.br.L[a].s + c.br.L[b].s) ? a : b;
const tnMeIn = (c) => !!(c && c.br && c.duelIn && c.br.A.includes(0) && c.br.A.length > 1);
// 這一場分出勝負；一輪打完換下一輪
function tnDecide(c, i, w) {
  const br = c.br, [a, b] = tnPairs(br)[i]; if (br.W[i] !== undefined) return;
  br.W[i] = w; br.lost[w === a ? b : a] = br.r;
  for (const bt of c.bk) if (bt.r === br.r && bt.i === i && bt.w === undefined) { bt.w = w; tnSettle(bt); }
  if (tnPairs(br).every((p, j) => br.W[j] !== undefined)) { br.A = br.W.slice(); br.W = []; br.r++; if (br.A.length > 1 && tnNearRing()) log(`比武第 ${br.r} 輪。`, 'sys'); }
}
const tnPlace = (br, i) => br.A.length === 1 && br.A[0] === i ? 0 : 3 - br.lost[i] + 1;   // 0 冠軍、1 亞軍、2 四強、3 首輪
function tnFinishDuel() {
  const c = tnNow(); if (!c || c.over) return; if (!c.br) tnSetupDuel();
  tnFightEnd(); tnBoutClear();
  const br = c.br;
  while (br.A.length > 1) tnPairs(br).forEach(([a, b, i]) => { if (br.W[i] === undefined) tnDecide(c, i, c.duelIn && (a === 0 || b === 0) ? (a === 0 ? b : a) : tnNpcWin(c, a, b, i)); });
  c.over = 1; const w = br.L[br.A[0]]; c.dw = w.me ? P.name : w.n;
  const t = fill(TNS.duelRes, { tier: TNT.name, w: c.dw }); log(t, 'good'); if (typeof evtLog === 'function') evtLog(t);
  if (typeof facBanner === 'function') facBanner(`比武冠軍：${c.dw}`);
  if (c.duelIn) { const pl = tnPlace(br, 0); if (pl === 0) log(fill(TNS.champ, { tier: TNT.name }), 'good'); tnAward('duel', pl); }
  if (!c.pz) return;
  if (w.me) { tnGive(c.pz.it); log(fill(TNS.gotPrize, { name: itemName(c.pz.it) }), 'good'); return; }
  log(fill(TNS.holder, { name: itemName(c.pz.it), who: w.n }));
  if (c.pz.me) { tnX().prize = { it: c.pz.it, hn: w.n, s: w.s, look: w.look, until: day() + TNC.BLADE.days }; fameAdd('jiang', TNC.MAKER_FAME, { big: true, src: 'fest_forge' }); log(fill(TNS.makerFame, { name: itemName(c.pz.it), who: w.n }), 'good'); }
}

/* ---------- 圈：白灰畫的，半徑 3 格 ---------- */
const tnDist = (x, y, c) => Math.hypot(x - c[0], y - c[1]);
const tnInRing = (x, y, c) => tnDist(x, y, c || TN.ring) <= TN.R;
const tnRingDays = (c) => c && (day() === c.D - 1 || (day() === c.D + TN.after && !c.over));
const tnNearRing = () => mapId() === 'guandao' && !P._away && tnDist(P.x, P.y, TN.ring) <= 11;
// 圈邊看熱鬧的位置（圈外一圈，近的先排）
let TN_SPOTS = null;
function tnSpots() {
  if (TN_SPOTS) return TN_SPOTS; const o = [], live = CUR_MAP === 'guandao';
  for (let y = 8; y <= 18; y++) for (let x = 69; x <= 81; x++) { const d = tnDist(x, y, TN.ring); if (d >= 3.6 && d <= 4.7 && !(live && OB[K(x, y)] && ODEF[OB[K(x, y)]].b) && !TN.flags.concat([TN.cboard, TN.mat, TN.bai, TN.med]).some(([fx, fy]) => fx === x && fy === y)) o.push([x, y, d]); }
  const r = o.sort((a, b) => a[2] - b[2] || a[1] - b[1]).map(([x, y]) => [x, y]); if (live) TN_SPOTS = r; return r;
}

/* ---------- 打一場（你自己）：預選、正賽、路上的挑戰 ---------- */
// fight：{ kind 'pre'|'duel'|'chal', s 強度, n 名字, ring 圈心, id 對手的 ent id, t0, on 開打了 }
function tnFoeType(s, n, look) { const id = 'tn_fm'; FOE[id] = Object.assign({}, FOE['fest_s' + s], { name: n }); FOE_SPR[id] = look; return id; }
function tnFightStart(kind, s, n, look, ring, at) {
  const c = tnNow(), x = tnX(), f = { kind, s, n, look, ring: ring || TN.ring, t0: S.t, on: 0 };
  const e = spawnFoe(tnFoeType(s, n, look), (at || TN.foeAt)[0], (at || TN.foeAt)[1]); placeNear(e, e.x, e.y);
  e.tnMe = 1; e.aw = 0; e.fx = -1; e.hx = e.x; e.hy = e.y; f.id = e.id;
  if (kind === 'chal') x.chalF = f; else c.fight = f;
  return e;
}
const tnFight = () => { const c = tnNow(); return (c && c.fight) || (S.tourn && S.tourn.chalF) || null; };
const tnFightEnt = () => S.ents.find(e => e.tnMe && !e.dead) || null;
function tnFightEnd() { for (const e of S.ents) if (e.tnMe) { e.dead = 1; e.gone = 1; } S.ents = S.ents.filter(e => !e.tnMe); const c = tnNow(); if (c) c.fight = null; if (S.tourn) S.tourn.chalF = null; }
function tnFightTick() {
  const f = tnFight(); if (!f) return;
  const e = tnFightEnt(); if (!e) return tnFightDone(false, '對手不見了');
  if (f.kind !== 'chal' && mapId() !== 'guandao') return tnFightDone(false, '棄權');
  const inR = tnInRing(P.x, P.y, f.ring);
  if (!f.on) {
    if (inR) { f.on = 1; e.aw = 1; e.seen = S.t; log(`你走進白灰圈，${f.n}抱拳。開打！生命掉到兩成就輸，走出圈算認輸。`, 'bad'); say(e, '「請！」', { ms: 1400 }); tnCrowd('start'); }
    else if (S.t - f.t0 > TN.wait && f.kind !== 'chal') { log('主持等了一個時辰不見你進圈，判你棄權。', 'bad'); return tnFightDone(false); }
    return;
  }
  if (!inR) { log('你退出了白灰圈，算你認輸。', 'bad'); return tnFightDone(false); }
  if (P.hp <= maxHp() * 0.2) return tnFightDone(false);
  if (e.hp <= e.mhp * 0.2) return tnFightDone(true);
}
function tnFightDone(won) {
  const f = tnFight(), c = tnNow(); if (!f) return; const e = tnFightEnt();
  if (e) { UI.emote(e, won ? '…' : '!'); say(e, won ? '「我輸了。」' : '「承讓。」', { ms: 1600 }); }
  tnFightEnd(); tnCrowd('end', won);
  if (f.kind === 'chal') return tnChalDone(won);
  if (f.kind === 'pre') { c.pre = won ? 1 : -1; if (won) { c.duelIn = 1; log(TNS.prelimWon, 'good'); } else log(TNS.prelimLost, 'bad'); save(); return; }
  const br = c.br, i = tnPairs(br).findIndex(([a, b]) => a === 0 || b === 0), [a, b] = tnPairs(br)[i], r = br.r;
  tnDecide(c, i, won ? 0 : (a === 0 ? b : a));
  if (!won) { log(fill(TNS.lost, { r }), 'bad'); save(); return; }
  if (br.A.length === 1) { save(); return; }
  const w = S.ents.find(x => x.def === 'np_wen' && !x.dead); if (w) say(w, '「過來，我給你包一包。」', { ms: 2000 });
  P.hp = Math.min(maxHp(), Math.round(P.hp + (maxHp() - P.hp) * TNC.HEAL)); log(TNS.won, 'good'); UI.float(P.x, P.y, '包紮', '#8fd07f'); save();
}
// 輸贏都不死：你倒下前判輸、對手倒下前判你贏
{ const f0 = playerDie; playerDie = function (cause) { if (tnFight() && tnFight().on) { P.hp = Math.max(1, P.hp); P.bleed = P.poison = 0; return tnFightDone(false); } return f0(cause); }; }
{ const f0 = killEnt; killEnt = function (e, by) { if (e.tnMe || e.tnB !== undefined) { e.hp = Math.max(1, e.hp); return; } return f0(e, by); }; }
// 別人在比的那兩個：你插不上手、不算附近有危險
{ const f0 = playerAttack; playerAttack = function (e) { if (e.tnB !== undefined) return log('圈裡是別人在比，你插不上手。'); return f0(e); }; }
{ const f0 = foesInReach; foesInReach = function () { return f0().filter(e => e.tnB === undefined); }; }
{ const f0 = dangerNear; dangerNear = function () { const E = S.ents; S.ents = E.filter(e => e.tnB === undefined && !(e.tnMe && !e.aw)); try { return f0(); } finally { S.ents = E; } }; }

/* ---------- 比武那天：一場一場來（人在校場就在圈裡真打；不在就照結果算） ---------- */
const tnBouts = () => S.ents.filter(e => e.tnB !== undefined && !e.dead);
function tnBoutClear() { S.ents = S.ents.filter(e => e.tnB === undefined); const c = tnNow(); if (c) c.bq = null; }
function tnDuelTick() {
  const c = tnNow(), br = c.br; if (c.over || br.A.length <= 1) return tnFinishDuel();
  const ps = tnPairs(br), i = ps.findIndex((p, j) => br.W[j] === undefined); if (i < 0) return;
  const [a, b] = ps[i];
  if (c.duelIn && (a === 0 || b === 0)) {   // 輪到你
    if (c.fight) return;
    if (!tnNearRing()) { if (tnMin() >= 1020) tnDecide(c, i, a === 0 ? b : a); return; }
    const o = br.L[a === 0 ? b : a]; tnFightStart('duel', o.s, `${TNF[o.s][0]} ${o.n}`, o.look);
    const bai = S.ents.find(x => x.def === 'px_bai' && !x.dead); say(bai || P, `「第 ${br.r} 輪：${P.name}對${o.n}！進圈！」`, { ms: 2600 });
    log(fill(TNS.fightBtn, { r: br.r, name: `${TNF[o.s][0]} ${o.n}` }) + '——走進白灰圈就開打。', 'sys'); return;
  }
  const w = tnNpcWin(c, a, b, i);
  if (!tnNearRing()) { tnBoutClear(); tnDecide(c, i, w); return; }
  const q = c.bq;
  if (!q || q.i !== i || q.r !== br.r) {   // 兩個人進圈
    tnBoutClear();
    const mk = (k, at) => { const p = br.L[k], id = 'tn_b' + (k === a ? 'a' : 'b'); FOE[id] = Object.assign({}, FOE['fest_s' + p.s], { name: p.n }); FOE_SPR[id] = p.look;
      const e = spawnFoe(id, at[0], at[1]); placeNear(e, at[0], at[1]); e.tnB = k; e.tnW = k === w ? 1 : 0; e.aw = 1; e.hx = e.x; e.hy = e.y; e.fx = at === TN.npcAt ? 1 : -1; return e; };
    mk(a, TN.npcAt); mk(b, TN.foeAt); c.bq = { r: br.r, i, t0: S.t };
    log(`圈裡：${br.L[a].n}（${TNF[br.L[a].s][0]}）對${br.L[b].n}（${TNF[br.L[b].s][0]}），第 ${br.r} 輪。`, 'sys'); tnCrowd('start'); return;
  }
  const es = tnBouts(), lose = es.find(e => !e.tnW && e.hp <= e.mhp * 0.2);
  if (lose || es.length < 2 || S.t - q.t0 > 40) {
    const we = es.find(e => e.tnW); if (we) { UI.emote(we, '!'); say(we, '「承讓。」', { ms: 1400 }); }
    tnBoutClear(); tnCrowd('end', 1); tnDecide(c, i, w);
  }
}
// 圈裡那兩個：靠過去打對方；該贏的那邊快倒時閃掉（pit.js 的做法）
function tnMonTurn(e) {
  if (e.tnMe) { if (!e.aw) return true; const f = tnFight(); if (!f || !tnInRing(P.x, P.y, f.ring)) return true; if (foeAct(e)) return true; stepTo(e, P.x, P.y); return true; }
  if (e.tnB === undefined) return false;
  const o = tnBouts().find(q => q !== e); if (!o) return true;
  if (mdist(e, o) > 1) { stepTo(e, o.x, o.y); return true; }
  const E = FOE[e.mon], top = Math.max(E.dmg[1], E.heavy ? E.heavy[1] : 0) * 1.8;
  if (o.tnW && o.hp - top <= o.mhp * 0.2) { UI.bump(e, o.x - e.x, o.y - e.y); UI.float(o.x, o.y, '閃開', '#cfd8dc'); }
  else if (!o.tnW && o.hp <= o.mhp * 0.2) return true;
  else { attack(e, o); if (o.hp < 1) o.hp = 1; tnCrowd('hit'); }
  return true;
}
{ const f0 = monTurn; monTurn = function (e) { if ((e.tnMe || e.tnB !== undefined) && tnMonTurn(e)) return; return f0(e); }; }
// 圍觀的人：叫好、舉手
const TN_CHEER = ['「好！」', '「打啊！」', '「漂亮！」', '「穩住！」', '「再來！」', '「看腳下！」'];
function tnCrowd(what, w) {
  for (const e of S.ents) {
    if (e.dead || e.k !== 'npc' || !e.tnFan) continue;
    if (what === 'start' && rnd() < 0.4) UI.emote(e, '!');
    if (what === 'hit' && rnd() < 0.15) { e._ch = performance.now(); if (rnd() < 0.3) say(e, pick(TN_CHEER), { ms: 1200 }); }
    if (what === 'end') { e._ch = performance.now(); if (rnd() < 0.35) say(e, w ? pick(['「好！」', '「這一手漂亮！」', '「贏得乾淨！」']) : pick(['「唉——」', '「可惜了。」']), { ms: 1600 }); }
  }
}
// 人在圈邊有場在打、或在看鍛劍評選：沒按鍵也自己往下走（每 0.25 秒一步）
setInterval(() => {
  if (!S || S.over || PANEL || ACT || HEAD || !tnNow()) return;
  if (performance.now() - (window._lastKey || 0) < 400) return;
  if (!(tnWatchingForge() || (tnNearRing() && tnBouts().length))) return;
  passTime(2, { safe: 1 });
}, 250);

/* ---------- 人與擺設 ---------- */
// 臨時的人：洪爐會的老匠（評審）、外地匠人、圍觀的鎮民（看鍛劍、看比武各一組）
DEF.tn_judge = { id: 'tn_judge', n: '洪爐會老匠', role: '洪爐會・大會評審', job: 'smith', temper: 'quiet', lvl: 6, look: { head: 'beard', hair: '#d8d0c0', skin: 1, body: 'robe', cloth: '#5a3a2a', trim: '#c8a050' }, pos: [103, 32], sched: [[0, 103, 32, 0]], lines: ['「火候看刃口，手藝看背脊。」', '「一把一把來。」'], tnFig: 1 };
for (let i = 0; i < 6; i++) DEF['tn_j' + i] = { id: 'tn_j' + i, n: '匠人', role: '鍛劍大會・參賽的匠人', job: 'smith', temper: 'quiet', lvl: 5, look: TN_SMITH_LOOK[i], pos: [102, 30], sched: [[0, 102, 30, 0]], lines: ['「我這把，淬了三回火。」', '「看評審的臉色就知道了。」', '「……」'], tnFig: 1 };
const TN_FAN_LOOK = [{ head: 'short', hair: '#2a2622', skin: 1, body: 'tunic', cloth: '#4a4038', pants: '#3a3430' }, { head: 'beard', hair: '#3a3028', skin: 2, body: 'tunic', cloth: '#3a4a5a', pants: '#2a2a30' },
  { head: 'hat', hair: '#333', skin: 3, body: 'tunic', cloth: '#6a5a3a', hat: '#8a7a52', pants: '#3a3430' }, { head: 'bun', hair: '#2a2420', skin: 0, body: 'robe', cloth: '#8a5a5a', trim: '#c8a050' },
  { head: 'bald', hair: '#777', skin: 2, body: 'apron', cloth: '#5a4a3a' }, { head: 'short', hair: '#5a4a3a', skin: 1, body: 'tunic', cloth: '#5a6a4a', pants: '#4a4438' }];
const TN_FAN_N = ['看熱鬧的', '趕集的', '押了注的', '跑江湖的', '挑夫', '鄉勇'];
for (let i = 0; i < 6; i++) DEF['tn_k' + i] = { id: 'tn_k' + i, n: TN_FAN_N[i], role: '來看大會的', job: 'drifter', temper: 'frank', lvl: 3, look: TN_FAN_LOOK[i], pos: [0, 0], sched: [[0, 0, 0, 0]], lines: ['「今年誰會奪魁？」', '「去年那一把，嘖嘖。」', '「別擋著我看。」'], tnFig: 1 };
for (const id of ['tn_judge', 'tn_j0', 'tn_j1', 'tn_j2', 'tn_j3', 'tn_j4', 'tn_j5', 'tn_k0', 'tn_k1', 'tn_k2', 'tn_k3', 'tn_k4', 'tn_k5']) AFF_GIFT[id] = GIFT_JOB.drifter;
// 長案上第 k 把的位置：[格 x, 格 y, 這格的左右半]；匠人站在後面（北邊）
const tnTableSlot = (k) => [TN.table[k >> 1][0], TN.table[k >> 1][1], k & 1];
const tnBehind = (k) => [TN.table[k >> 1][0], TN.table[0][1] - 1 - (k & 1)];
// 鍛劍評選的場面進行到哪：評審看到第幾把（-1 還沒開始）
function tnForgeScene() {
  const c = tnNow(); if (!c || day() !== c.D || tnMin() < TN.judgeAt - 60 || tnMin() >= 720) return null;
  const n = c.fr ? c.fr.length : 0, i = c.fr && !c.rev ? Math.floor((S.t - c.jt) / TN.per) : c.rev ? n : -1;
  return { c, i, n };
}
let TN_KEY = '', TN_OBJ = [], TN_LASTI = -1;
function tnPut(x, y, o, v) { const k = K(x, y); if (OB[k] && OB[k] !== o) return false; OB[k] = o; if (v === undefined) delete OVAR[k]; else OVAR[k] = v; TN_OBJ.push([k, o]); return true; }
function tnSync() {
  if (!S || !P) return;
  const c = tnNow(), st = c && tnStage(c), m = CUR_MAP, fs = tnForgeScene(), ring = tnRingDays(c);
  const key = [m, st, fs ? 1 : 0, ring ? 1 : 0, c && c.D, day() === (c && c.D + TN.after) ? 1 : 0].join('|');
  if (key !== TN_KEY || !TN_OBJ.every(([k, o]) => OB[k] === o)) {
    for (const [k, o] of TN_OBJ) if (OB[k] === o) { OB[k] = 0; delete OVAR[k]; } TN_OBJ = []; TN_KEY = key;
    if (m === 'wild' && st && st !== 'duel') tnPut(TN.board[0], TN.board[1], O.TBOARD, 0);
    if (m === 'wild' && fs) TN.table.forEach(([x, y], i) => tnPut(x, y, O.TTABLE, i === 0 ? 0 : i === TN.table.length - 1 ? 2 : 1));
    if (m === 'guandao' && st) {
      tnPut(TN.cboard[0], TN.cboard[1], O.TBOARD, 1);
      TN.flags.forEach(([x, y], i) => tnPut(x, y, O.TFLAG, i % 4));
      if (ring) for (let y = TN.ring[1] - 4; y <= TN.ring[1] + 4; y++) for (let x = TN.ring[0] - 4; x <= TN.ring[0] + 4; x++) { const d = tnDist(x, y, TN.ring); if (d >= TN.R - .5 && d < TN.R + .6) tnPut(x, y, O.TRING, (x - TN.ring[0] + 4) * 9 + (y - TN.ring[1] + 4)); }
      if (st === 'duel') tnPut(TN.mat[0], TN.mat[1], O.TMAT, 0);
    }
  }
  tnPeople(c, st, fs, ring);
}
{ const f0 = npcSync; npcSync = function () { f0(); tnSync(); }; }
function tnPeople(c, st, fs, ring) {
  const want = {};
  if (CUR_MAP === 'wild' && fs && fs.c.fr) {
    want.tn_judge = fs.i >= 0 && fs.i < fs.n ? (() => { const [x, y] = tnTableSlot(fs.i); return [x, y + 1]; })() : [103, TN.table[0][1] + 1];
    fs.c.fr.forEach((r, k) => { if (r.me || r.def || k >= 6) return; const id = 'tn_j' + k; Object.assign(DEF[id], { n: r.n, look: r.look }); want[id] = tnBehind(k); });
    TN_FAN_LOOK.slice(0, 4).forEach((l, i) => { want['tn_k' + i] = [101 + i + (i > 1 ? 1 : 0), TN.table[0][1] + 3]; });
    if (fs.i !== TN_LASTI) {   // 評審放下上一把：唱分
      const j = TN_LASTI; TN_LASTI = fs.i; const r = fs.c.fr[j], jd = S.ents.find(x => x.def === 'tn_judge' && !x.dead);
      if (r && j >= 0 && j < fs.n && !fs.c.rev && jd) { const [x, y] = tnTableSlot(j); UI.float(x, y - 1, `${r.me ? '你' : r.n} ${r.s} 分`, '#f2d27a'); if (!P._away) log(`評審放下${r.me ? '你' : r.n}的${itemName(r.it)}：${r.s} 分。`); UI.emote(jd, '…'); }
    }
  }
  if (CUR_MAP === 'guandao' && ring && tnMin() >= 480 && tnMin() < 1080) { const sp = tnSpots(); for (let i = 0; i < 6; i++) want['tn_k' + i] = sp[sp.length - 1 - i * 2]; }
  for (const e of S.ents.slice()) if (DEF[e.def] && DEF[e.def].tnFig && !want[e.def] && !(PANEL && PANEL.e === e) && !(HEAD && HEAD.e === e)) S.ents.splice(S.ents.indexOf(e), 1);
  for (const id in want) {
    if (!want[id]) continue; let e = S.ents.find(x => x.def === id && !x.dead);
    if (!e) { e = mkNpc(DEF[id]); e.x = want[id][0]; e.y = want[id][1]; placeNear(e, e.x, e.y); e.tnFan = /^tn_k/.test(id) ? 1 : 0; S.ents.push(e); }
    e.tnTo = want[id];
  }
}
// 臨時的人走到自己的位置站著；評審看兵器時一把一把拿起來
{ const f0 = npcTurn; npcTurn = function (e) {
  const d = DEF[e.def]; if (!d || !d.tnFig) return f0(e);
  if (e.tnTo && (e.x !== e.tnTo[0] || e.y !== e.tnTo[1])) stepTo(e, e.tnTo[0], e.tnTo[1], 4000);
  else if (e.tnFan) e.fx = e.x < (CUR_MAP === 'wild' ? 103 : TN.ring[0]) ? 1 : -1;
}; }
// 錨點：比武那天（與預選日）破曉的兵、營裡的人圍到圈邊，溫姑在旁、百夫長主持；鍛劍那天鐵鋪的石師傅站到長案後面
{ const f0 = anchorOf; anchorOf = function (d, h) {
  const a = tnAnchor(d); return a || f0(d, h);
}; }
function tnAnchor(d) {
  const c = tnNow(); if (!c || !S) return null;
  if (d.map === 'guandao' && d.camp && tnRingDays(c) && tnMin() >= 480 && tnMin() < 1080) {
    if (d.id === 'px_bai') return [0, TN.bai[0], TN.bai[1], 0];
    if (d.medic) return [0, TN.med[0], TN.med[1], 0];
    if (/^px_s[1-6]$/.test(d.id) || d.id === 'np_recruit') { const sp = tnSpots(), i = d.id === 'np_recruit' ? 6 : +d.id.slice(4) - 1; return [0, ...sp[i * 2 + 1], 0]; }
  }
  if (!d.map && d.shop === 'hy_smith') { const fs = tnForgeScene(); const k = fs && fs.c.fr ? fs.c.fr.findIndex(r => r.def === d.id) : -1; if (k >= 0) return [0, ...tnBehind(k), 0]; }
  return null;
}
// 看客站著不動、面朝圈
{ const f0 = npcTurn; npcTurn = function (e) { const d = DEF[e.def], a = d && tnAnchor(d); if (a && !e.follow && e.st === 'n' && !(d.sleep && inHours(hour(), d.sleep))) { if (e.x !== a[1] || e.y !== a[2]) stepTo(e, a[1], a[2], 4000); else if (d.camp) e.fx = e.x < TN.ring[0] ? 1 : -1; return; } return f0(e); }; }
// 讀檔、清場
function tnClean() { S.ents = S.ents.filter(e => !e.tnMe && e.tnB === undefined && !(DEF[e.def] && DEF[e.def].tnFig)); TN_KEY = ''; }
function tnFix() {
  if (!S.tourn) return; const x = tnX(), c = x.cur;
  if (c && c.fight) { const f = c.fight; tnFoeType(f.s, f.n, f.look); }
  if (x.chalF) tnFoeType(x.chalF.s, x.chalF.n, x.chalF.look);
  S.ents = S.ents.filter(e => e.tnB === undefined && !(DEF[e.def] && DEF[e.def].tnFig));
  if (c) c.bq = null; TN_KEY = '';
  for (const m in S.maps || {}) if (S.maps[m].ents) S.maps[m].ents = S.maps[m].ents.filter(e => e.tnB === undefined && !e.tnMe && !(DEF[e.def] && DEF[e.def].tnFig));
}
{ const f0 = loadState; loadState = function (o) { const r = f0(o); if (r) tnFix(); return r; }; }
// 換圖：圈裡打到一半的那場不帶走
{ const f0 = gotoMap; gotoMap = function (id, x, y) { if (tnFight() && tnFight().kind !== 'chal') tnFightDone(false); tnBoutClear(); S.ents = S.ents.filter(e => !(DEF[e.def] && DEF[e.def].tnFig)); return f0(id, x, y); }; }

/* ---------- 撞上去：報名榜、比武榜、空草蓆 ---------- */
const tnTag = '〔' + TNT.name + '〕';
function tnBoardForge() {
  const c = tnNow(), st = tnStage(c), o = [];
  let text = `${TNT.name}・鍛劍：${tnDate(c.D)} 10:00 在這裡評。只收自己打的、${TNT.forge.recent} 日內打的主手兵器，一人一件；報名 ${TNT.forge.fee} 兩（洪爐會免）。`;
  if (st === 'notice') {
    const q = tnQual('forge');
    if (c.mine) text += `\n你交了${itemName(c.mine)}。`;
    else if (!q.ok && q.door !== 'item') text += '\n' + q.why;
    else {
      if (!q.ok) text += `\n匠名不到 ${TNT.qual.forge.fame}、也不是洪爐會的人：當場預審，要良品以上。`;
      const L = tnEntries(c);
      if (!L.length) text += '\n' + TNS.noWeapon;
      L.forEach(([it, i]) => o.push([`交件：${itemName(it)}・${tnHonglu() ? '免費' : TNT.forge.fee + ' 兩'}`, () => { const t = tnSubmit(i); if (t) say(ACT_AT || TN.board, t); UI.refresh(); }]));
    }
  } else if (c.fr) {
    text += '\n' + c.rank.map((i, r) => `${r + 1}. ${c.fr[i].me ? P.name : c.fr[i].n} ${c.rev || r > 2 ? c.fr[i].s + ' 分' : ''}`).slice(0, 6).join('　');
    if (c.ask) { o.push([fill(TNS.sellBtn, { name: itemName(c.mine) }) + `・${tnPrizePrice(c.mine)} 兩`, () => { tnSell(); UI.refresh(); }]); o.push([fill(TNS.keepBtn, { name: itemName(c.mine) }), () => { tnKeep(); UI.refresh(); }]); }
  }
  UI.choice(ODEF[O.TBOARD].n + tnTag, text, o.concat([['離開']]));
}
function tnBoardDuel() {
  const c = tnNow(), st = tnStage(c), d = day(), o = [], sd = c.D - TN.signup, fee = TNT.duel.fee;
  let text = `${TNT.name}・比武：${tnDate(c.D + TN.after)} 09:00 在這個校場。八人單淘汰三輪，不致死。報名 ${tnDate(sd)} 起，${fee} 兩。`;
  if (st === 'notice') {
    const q = tnQual('duel');
    if (c.duelIn) text += '\n你報上名了。';
    else if (q.ok) o.push([d < sd ? `報名比武（${tnDate(sd)} 起）` : `報名比武・${fee} 兩`, d < sd || P.gold < fee ? null : () => { P.gold -= fee; c.duelIn = 1; log(fill(TNS.duelIn, { date: tnDate(c.D + TN.after) }), 'good'); save(); UI.refresh(); }]);
    else if (q.door === 'prelim' && c.pre === 0 && d === c.D - 1) o.push([`打預選・${fee} 兩・不致死・對手強度 ${TNT.duel.prelim.s}`, P.gold < fee || c.fight ? null : () => tnPrelim()]);
    else text += '\n' + q.why;
  }
  if (c.br) o.push(['看對戰表', () => tnPanel()]);
  if (st === 'duel' && tnMeIn(c) && !c.fight) text += '\n輪到你時主持會唱名，對手在圈裡等你。';
  UI.choice('比武榜' + tnTag, text, o.concat([['離開']]));
}
function tnPrelim() {
  const c = tnNow(), fee = TNT.duel.fee, s = TNT.duel.prelim.s; if (P.gold < fee) return;
  P.gold -= fee; const n = `${TNF[s][0]} ${NPC_GEN.nameOf('tnpre' + c.D, 'soldier', 'm')}`;
  tnFightStart('pre', s, n, tnLookFor(c.D * 7 + 3)); log(`預選的對手是${n}，在白灰圈裡等你。走進圈就開打。`, 'sys'); save();
}
function tnStall() {
  const c = tnNow(), d = day(), C = TNC.STALL; if (c.stall[0] !== d) c.stall = [d, 0];
  const its = P.inv.filter(it => C.items.includes(it.id) && !it.st), left = C.max - c.stall[1];
  if (!its.length) return log(TNS.stallNone, 'bad'); if (left <= 0) return log(TNS.stallFull);
  actRing(C.h * 60, '擺攤', () => {
    passTime(C.h * 60, { safe: 1 }); if (S.over) return;
    let n = 0, sv = 0;
    for (const it of its) while (n < left && it.n > 0) { sv += Math.max(1, Math.floor(itemValue(it) * C.mult)); n++; removeItem(P.inv.indexOf(it), 1); if (!P.inv.includes(it)) break; }
    c.stall[1] += n; P.gold += sv; const t = fill(TNS.stall, { n, item: '藥', s: sv }); log(t, 'good'); UI.float(TN.mat[0], TN.mat[1], '+' + sv + ' 兩', '#ffe27a'); UI.refresh();
  });
}
Object.assign(ODEF[O.TBOARD], {
  use(x, y) { if (!tnNow()) return; if (mapId() === 'wild') tnBoardForge(); else tnBoardDuel(); },
  hint() { const c = tnNow(); return c ? { how: '撞上去', act: mapId() === 'wild' ? '鍛劍報名' : '比武報名', t: TNT.name, st: '', off: false } : null; }
});
Object.assign(ODEF[O.TMAT], {
  use() { if (tnStage() === 'duel') tnStall(); },
  hint() { return { how: '撞上去', act: '擺攤', t: `賣金創藥水、解毒丸給選手・收購價 ×${TNC.STALL.mult}・一天 ${TNC.STALL.max} 份`, st: '', off: false }; }
});
Object.assign(ODEF[O.TTABLE], { use() { const fs = tnForgeScene(); log(fs && fs.c.fr ? `長案上擺著 ${fs.n} 把兵器${fs.c.rev ? `，魁首是${fs.c.fw}。` : '，評審一把一把拿起來看。'}` : '一張長案。'); }, hint: () => null });
ODEF[O.TRING].hint = () => null; ODEF[O.TFLAG].hint = () => null;
ODEF[O.TFLAG].mini = '#c8642e'; ODEF[O.TBOARD].mini = '#a8482a'; ODEF[O.TTABLE].mini = '#8a6145';

/* ---------- 頭上的按鈕：百夫長看對戰表、營裡的兵陪練、牙郎的暗盤 ---------- */
Object.assign(HB, { tn_br: ['ui_rep', '對戰表'], tn_spar: ['w_blade', '陪練'], tn_dark: ['ui_coin', '暗盤'] });
const tnSparWhy = () => { const c = tnNow(); if (fmTier(fameOf('wu')) > TNC.SPAR.maxTier) return TNS.sparFamous; if (c.spar === day()) return TNS.sparDone; return ''; };
const tnSparOn = () => { const c = tnNow(); return !!c && tnStage(c) === 'notice' && day() >= c.D - TNC.SPAR.days; };
{ const f0 = talkOpts; talkOpts = function (e, sub, atk) {
  const o = f0(e, sub, atk); if (sub || e.k !== 'npc' || e.st === 's' || !tnNow()) return o;
  const d = DEF[e.def], c = tnNow();
  if (d.id === 'px_bai' && c.br) o.unshift({ act: 'tn_br', label: '對戰表', extra: `${TNT.name}比武・第 ${Math.min(3, c.br.r)} 輪` });
  if (d.camp && /^px_s\d$/.test(d.id) && tnSparOn()) { const w = tnSparWhy(); o.unshift({ act: 'tn_spar', label: '陪練', extra: w || `選手找人過招・${TNC.SPAR.h} 小時・${TNC.SPAR.silver} 兩`, dis: !!w }); }
  if (d.id === 'gs_ya' && tnDarkOk()) o.unshift({ act: 'tn_dark', label: '暗盤', extra: `押比武首輪・每注 ${SHL_DATA.PITS.dy.bet.dark.amt} 兩・${c.bk.length}/${SHL_DATA.PITS.dy.bet.dark.max}` });
  return o;
}; }
{ const f0 = interactPanel; interactPanel = function (e, line) {
  f0(e, line);
  if (HEAD && HEAD.e === e && HEAD.on) Object.assign(HEAD.on, { tn_br() { headClose(); tnPanel(); }, tn_spar() { tnSpar(e); }, tn_dark() { headClose(); tnDark(); } });
}; }
function tnSpar(e) {
  const c = tnNow(), w = tnSparWhy(); if (w || !tnSparOn()) return log(w || '現在沒人找陪練。');
  const s = tnBetween(TNT.duel.s[0], TNT.duel.s[1], tnR('spar', day()));
  TN_SPAR = e; actRing(TNC.SPAR.h * 60, '陪練', () => {
    TN_SPAR = null; passTime(TNC.SPAR.h * 60, { safe: 1, fat: 3 }); if (S.over) return;
    c.spar = day(); P.gold += TNC.SPAR.silver; fameAdd('wu', TNC.SPAR.fame, { src: 'fest_spar' });
    log(fill(TNS.spar, { name: `${TNF[s][0]} ${DEF[e.def].n}`, s }), 'good'); UI.refresh();
  });
}
let TN_SPAR = null;

/* ---------- 鬼市暗盤（只押首輪 NPC 對 NPC；你報了名或打過預選的那一屆不收） ---------- */
const tnDarkOk = () => { const c = tnNow(); return !!c && !!c.br && c.br.r === 1 && !c.br.W.length && !c.duelIn && c.pre === 0 && !c.over && typeof gmOpen === 'function' && gmOpen(); };
function tnDark() {
  const c = tnNow(), Q = SHL_DATA.PITS.dy.bet.dark, L = c.br.L, o = [];
  tnPairs(c.br).forEach(([a, b, i]) => [[a, b], [b, a]].forEach(([x, y]) => {
    const ret = pitPrice(L[x].s / (L[x].s + L[y].s), 0, 0).ret;
    o.push([`押${L[x].n}（${TNF[L[x].s][0]}）勝${L[y].n}・拿回 ${pitBack(Q.amt, ret)} 兩`, c.bk.length >= Q.max || P.gold < Q.amt ? null : () => {
      P.gold -= Q.amt; c.bk.push({ r: 1, i, side: x, amt: Q.amt, ret, na: L[x].n, nb: L[y].n }); log(fill(SHL_DATA.PIT_STR.darkDone, { amt: Q.amt, a: L[x].n }), 'good'); save(); UI.refresh(); }]);
  }));
  UI.choice(`${TNT.name}・暗盤`, `黑水牙郎壓低聲音：「明天校場首輪，押哪個？」每注 ${Q.amt} 兩，這一屆最多 ${Q.max} 注（押了 ${c.bk.length}）。`, o.concat([['離開']]));
}
function tnSettle(bt) {
  const c = tnNow(), ST = SHL_DATA.PIT_STR, L = c.br.L, v = { w: L[bt.w].n, l: bt.w === bt.side ? bt.nb : bt.na, amt: bt.amt, back: pitBack(bt.amt, bt.ret) };
  if (bt.w === bt.side) { P.gold += v.back; log(fill(ST.darkWin, v), 'good'); } else log(fill(ST.darkLose, v), 'bad');
}

/* ---------- 對戰表（面板）：八個人、三輪的線，誰晉級、現在打哪一場 ---------- */
const TBW = 880, TBH = 380;
function tnBracketDraw(g, W, H, now) {
  const c = tnNow(); g.fillStyle = '#16120e'; g.fillRect(0, 0, W, H);
  if (!c || !c.br) { ctext(g, '對戰表還沒排出來。', W / 2, H / 2, { al: 'center', sz: 16, c: '#9bb0ab' }); return; }
  const br = c.br, L = br.L, colX = [18, 300, 520, 700], rowY = (col, i) => 30 + (i + .5) * (320 / Math.pow(2, 3 - col)) , ps = tnPairs(br);
  const cur = !c.over && br.A.length > 1 ? ps.findIndex((p, j) => br.W[j] === undefined) : -1;
  // 每一輪站著的人：第 0 欄是八個人；第 r 欄是第 r 輪的贏家
  const cols = [L.map((x, i) => i)];
  for (let r = 1; r <= 3; r++) { const prev = cols[r - 1], nx = []; for (let j = 0; j < prev.length; j += 2) { const a = prev[j], b = prev[j + 1]; nx.push(br.lost[a] === r ? b : br.lost[b] === r ? a : (br.r > r || c.over) ? null : br.r === r && br.W[j >> 1] !== undefined ? br.W[j >> 1] : null); } cols.push(nx); }
  g.lineWidth = 2;
  for (let col = 0; col < 3; col++) for (let j = 0; j < cols[col].length; j += 2) {
    const y0 = rowY(col, j), y1 = rowY(col, j + 1), ym = rowY(col + 1, j >> 1), x0 = colX[col] + (col ? 150 : 230), x1 = colX[col + 1];
    const live = col + 1 === br.r && (j >> 1) === cur;
    g.strokeStyle = live ? '#f2b441' : '#5a5040';
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + 20, y0); g.lineTo(x0 + 20, y1); g.lineTo(x0, y1); g.moveTo(x0 + 20, ym); g.lineTo(x1, ym); g.stroke();
    if (live) ctext(g, '比試中', x0 + 26, ym - 12, { sz: 12, c: '#f2b441', b: 1 });
  }
  cols.forEach((col, ci) => col.forEach((k, j) => {
    const y = rowY(ci, j), x = colX[ci];
    if (k === null || k === undefined) { ctext(g, '？', x + 20, y, { sz: 14, c: '#6a6050' }); return; }
    const p = L[k], out = br.lost[k] !== undefined && br.lost[k] <= ci, me = !!p.me;
    g.globalAlpha = out ? 0.45 : 1;
    if (ci === 0) { portrait(g, me ? PLOOK : p.look, x, y - 18, 2); ctext(g, me ? P.name + '（你）' : p.n, x + 38, y - 6, { sz: 14, b: 1, c: me ? '#f2d27a' : '#efe6cf' }); ctext(g, me ? '' : `${TNF[p.s][0]}・${'★'.repeat(p.s)}`, x + 38, y + 10, { sz: 11, c: '#c8a878' }); }
    else ctext(g, me ? P.name : p.n, x + 4, y, { sz: ci === 3 ? 18 : 14, b: 1, c: me ? '#f2d27a' : ci === 3 ? '#f2b441' : '#efe6cf' });
    if (out && ci === 0) { g.strokeStyle = '#ee6a5c'; g.beginPath(); g.moveTo(x + 36, y - 6); g.lineTo(x + 36 + g.measureText(p.n).width + 4, y - 6); g.stroke(); }
    g.globalAlpha = 1;
  }));
  ctext(g, c.over ? `冠軍：${c.dw}` : `第 ${br.r} 輪`, colX[3], 24, { sz: 15, b: 1, c: '#f2b441' });
  if (c.pz) ctext(g, `頭獎：${itemName(c.pz.it)}（${c.pz.by}打的）`, colX[3] - 40, H - 22, { sz: 13, c: '#c8a878' });
}
function tnPanel() {
  casOpenPanel({ cas: 1, draw: tnBracketDraw,
    render() { const c = tnNow(); return { title: `${TNT.name}比武・對戰表 <small>不致死・生命掉到兩成判輸・走出圈算認輸</small>`, cls: 'cas', body: `${cvHTML(TBW, TBH)}<p class="note">${c && c.bk.length ? `暗盤押了 ${c.bk.length} 注。` : ''}${tnTitle() ? `你的名號：${tnTitle()}。` : ''}</p><div class="row">${optHTML({ act: 'leave', label: '收起來', extra: '' })}</div>` }; },
    on: { leave() { closePanel(); } } });
}

/* ---------- 你打的刀被 NPC 冠軍拿走：30 日內路上的劫匪兩成是他 ---------- */
const tnBlade = () => { const p = S.tourn && S.tourn.prize; return p && p.it && p.until >= day() && TNC.BLADE.s.includes(p.s) ? p : null; };
{ const f0 = spawnFoe; spawnFoe = function (type, x, y) {
  const e = f0(type, x, y), p = type === 'bandit' && tnBlade();
  if (p && tnR('blade', day(), S.t % 1440) < TNC.BLADE.p) { FOE.tn_blade = Object.assign({}, FOE['fest_s' + p.s], { name: `${p.hn}（${itemName(p.it)}）`, silver: [5, 15] }); FOE_SPR.tn_blade = p.look; e.mon = 'tn_blade'; e.hp = e.mhp = FOE.tn_blade.hp; e.tnBlade = 1; if (!P._away) log(fill(TNS.blade, { name: itemName(p.it) }), 'bad'); }
  return e;
}; }
KILL_HOOKS.push((e) => { const p = tnBlade(); if (!e.tnBlade || !p) return; e.inv.push(Object.assign({}, p.it, { n: 1 })); log(fill(TNS.bladeBack, { name: itemName(p.it) }), 'good'); S.tourn.prize = null; });

/* ---------- 路上的慕名挑戰（武名小有名氣起，走在灰窯原的路上；贏 10 兩、武名 +1，輸 −1） ---------- */
// 一天最多一次，機率照武名的檔：小有名氣 4%、一方知名 8%…（每小時擲一次）
function tnChalHour() {
  const x = tnX(), t = fmTier(fameOf('wu')); if (!t || x.chal === day() || x.chalF || mapId() !== 'wild' || inTown(P.x, P.y) || !ROAD[K(P.x, P.y)] || tnNow() && tnStage() === 'duel') return;
  if (tnR('chal', day(), hour()) >= 0.04 * t) return;
  x.chal = day();
  const s = tnBetween(TNC.CHAL.s[0], TNC.CHAL.s[1], tnR('chals', day())), n = NPC_GEN.nameOf('tnch' + day(), 'soldier', 'm'), look = tnLookFor(day() * 3 + 1);
  let at = null; for (const [dx, dy] of [[2, 0], [-2, 0], [0, 2], [0, -2], [1, 1], [-1, 1]]) if (passable(P.x + dx, P.y + dy) && !entAt(P.x + dx, P.y + dy)) { at = [P.x + dx, P.y + dy]; break; }
  if (!at) return;
  DEF.tn_ch.n = `${TNF[s][0]} ${n}`; DEF.tn_ch.look = look;
  const e = mkNpc(DEF.tn_ch); e.x = at[0]; e.y = at[1]; e.tnCh = { s, n: DEF.tn_ch.n, look }; e.tnTo = at; S.ents.push(e);
  UI.emote(e, '!'); say(e, fill(TNC.STR.chal.text, { who: '' }).replace(/^攔在路中間：/, ''), { ms: 3000 });
  log(fill(TNC.STR.chal.text, { who: DEF.tn_ch.n }), 'sys'); UI.stopAuto();
}
DEF.tn_ch = { id: 'tn_ch', n: '江湖客', role: '慕名而來', job: 'drifter', temper: 'frank', lvl: 6, look: TN_FAN_LOOK[0], pos: [0, 0], sched: [[0, 0, 0, 0]], lines: ['「聽說你有兩下子，比劃比劃？」'], tnFig: 1 };
AFF_GIFT.tn_ch = GIFT_JOB.drifter;
Object.assign(HB, { tn_fight: ['a_attack', '應戰'], tn_decline: ['a_retreat', '推掉'] });
{ const f0 = talkOpts; talkOpts = function (e, sub, atk) { const o = f0(e, sub, atk); if (sub || !e.tnCh) return o; return [{ act: 'tn_fight', label: '應戰', extra: '不致死・畫地為圈' }, { act: 'tn_decline', label: '推掉', extra: '' }]; }; }
{ const f0 = interactPanel; interactPanel = function (e, line) {
  f0(e, line);
  if (HEAD && HEAD.e === e && HEAD.on && e.tnCh) Object.assign(HEAD.on, {
    tn_fight() { headClose(); const h = e.tnCh; S.ents.splice(S.ents.indexOf(e), 1); const f = tnFightStart('chal', h.s, h.n, h.look, [P.x, P.y], [e.x, e.y]); tnX().chalF.on = 1; f.aw = 1; f.seen = S.t; log(`${h.n}拿刀尖在地上畫了一個圈：「出了圈就算輸。」`, 'bad'); },
    tn_decline() { headClose(); S.ents.splice(S.ents.indexOf(e), 1); log(TNC.STR.chal.decline); }
  });
}; }
function tnChalDone(won) {
  if (won) { P.gold += TNC.CHAL.silver; fameAdd('wu', TNC.CHAL.fame, { src: 'fest_chal' }); log(fill(TNC.STR.chal.win, { n: TNC.CHAL.silver }), 'good'); }
  else { const f = fameS(); f.v.wu = Math.max(0, fameOf('wu') - TNC.CHAL.fame); log(TNC.STR.chal.lose, 'bad'); }
  save();
}
{ const f0 = beastHour; beastHour = function () { f0(); if (S && !S.over && !P._away) tnChalHour(); }; }
// 挑戰的人站一陣子沒理他就走
{ const f0 = mapTick; mapTick = function (o) { f0(o); if (S.t % 60 === 0) S.ents = S.ents.filter(e => !(e.tnCh && mdist(e, P) > 8)); }; }

/* ---------- 名聲的字串、勢力面板的名號 ---------- */
Object.assign(SHL_DATA.FAME.TITLE, { fest_forge: '百煉', fest_duel: '擂台', fest_chal: '擂台', fest_spar: '陪練' });
Object.assign(SHL_DATA.FAME.KNOWN, { fest_forge: '在鍛劍大會得過名次', fest_duel: '在比武大會得過名次', fest_chal: '應過挑戰', fest_spar: '當過陪練' });
{ const f0 = facTabRep; facTabRep = function () { const t = tnTitle(), tl = S.tourn && S.tourn.title; return f0() + (t ? `<p class="rep">大會名號 <b>${esc(t)}</b>（到第 ${tl.until} 日）</p>` : ''); }; }

/* ---------- 說明：HA 的「大事」頁後面加列；沒有那頁就自己開「大會」 ---------- */
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0(), F = TNT.forge, U = TNT.duel;
  const rows = [['原會', `一年兩場：夏 20 日、冬 5 日鍛劍（${TOWN_NAME}石記鐵鋪門口），三日後比武（破曉營校場）。前 ${TN.notice} 日開報名；那天灰窯原有大事就延 10 日`],
    ['鍛劍', `鐵鋪門口的報名榜交件：自己打的、${F.recent} 日內打的主手兵器，一人一件，${F.fee} 兩（洪爐會免）。匠名 ${TNT.qual.forge.fame} 以上或洪爐會的人直接收，否則當場預審要良品以上`],
    ['評分', `品級（凡 10、良 25、稀 45、傳 70）＋詞綴每條 4＋匠印 3＋用料（兵器底價的一半，最多 30）＋評審 ±5。前三名銀 ${TNT.prize.forge.join('／')} 兩、匠名 ${TNT.fame.forge.join('／')}；魁首得「百煉魁首」30 日，那把洪爐會出價買去當比武頭獎（不賣就拿第二名的）`],
    ['比武', `校場的比武榜報名，${U.fee} 兩，比武前 ${TN.signup} 日起。武名 ${TNT.qual.duel.fame} 或破曉聲望 ${TNT.qual.duel.alt.rep[1]} 直接收，否則前一天在校場打一場預選。兇名、通緝、坐牢的不收`],
    ['圈裡', '八人單淘汰三輪。輪到你，對手在白灰圈裡等你，走進圈就開打；生命掉到兩成判輸、走出圈算認輸，誰都不會死。贏了醫官溫姑替你包紮（回一半已失生命）'],
    ['比武獎', `銀 ${TNT.prize.duel.slice(0, 3).join('／')} 兩、武名 ${TNT.fame.duel.slice(0, 4).join('／')}；冠軍拿頭獎、破曉聲望 +5、「比武魁首」30 日；自己打的刀自己奪冠是「刀成人成」。惡名的人只拿銀兩`],
    ['附帶', `比武前三天營裡的兵頭上「陪練」（${TNC.SPAR.h} 小時 ${TNC.SPAR.silver} 兩）；比武那天站在圈外看別人過招；圈邊的空草蓆擺攤賣金創藥水、解毒丸（×${TNC.STALL.mult}，一天 ${TNC.STALL.max} 份）；前一夜鬼市的黑水牙郎收暗盤`],
    ['名氣之後', `武名小有名氣起，走在路上偶爾有人慕名攔路比劃（贏 ${TNC.CHAL.silver} 兩、武名 +1，輸 −1）。你打的刀被別人拿去奪冠，30 日內路上的劫匪有兩成是他`]];
  const i = p.findIndex(x => x[0] === '大事');
  if (i >= 0) p[i][1] += kv(rows); else p.push(['大會', kv(rows)]);
  return p;
}; }
