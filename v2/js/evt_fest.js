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

const TN_TIERS = SHL_DATA.FEST_TIERS, TNC = SHL_DATA.FEST, TNS = TNC.STR, TNF = SHL_DATA.FEST_FOES;
// V2-JA 分級：原會（灰窯鍛劍、破曉營比武）、山會（鎮西城：洪爐會總坊前鍛劍、白虎營校場比武）、天下會（輪辦的城都還沒有，照舊版退回鎮西城）。
// 同一時間只辦一屆（三級的日子錯開）；TNT／TN 指向這一屆的級與佈置，沒有在辦的時候是原會（tnUse）。
const tnLay = (tid, o) => { const T = TN_TIERS[tid]; return Object.assign({ tid, notice: T.notice, signup: T.duel.signup || T.notice, after: T.duel.after, len: T.duel.len || 1, judgeAt: 600, per: 8, R: 3, duelAt: 540, wait: 60,
  score: { R: TNC.SCORE.R, A: TNC.SCORE.A, M: TNC.SCORE.M, J: TNC.SCORE.J, npcJ: TNC.SCORE.npcJ, matCap: 30, matDiv: 2 },
  slot: (k) => { const L = TN.table; return [L[k >> 1][0], L[k >> 1][1], k & 1]; } }, o); };
const TN_LAY = {
  local: tnLay('local', {
    fmap: 'wild', rmap: 'guandao', town: 'huiyao', fshop: 'hy_smith', seatShop: { seat_hy_smith: 'hy_smith', seat_dy_smith: 'dy_smith' },
    board: [102, 29], table: [[102, 31], [103, 31], [104, 31], [105, 31]],   // 鍛劍：報名榜、長案（每格擺兩把）、10:00 開評、一把看 8 分鐘
    behind: (k) => [TN.table[k >> 1][0], TN.table[0][1] - 1 - (k & 1)], judge: (k) => { const [x, y] = TN.slot(k); return [x, y + 1]; }, judgeIdle: [103, 32],
    fans: [[101, 34], [102, 34], [104, 34], [105, 34]], faceX: 103, watch: [103, 31, 9, 7],
    ring: [75, 13], foeAt: [77, 13], npcAt: [73, 13],   // 比武：圈心、半徑 3 格、09:00 開賽、等你進圈最多 60 分鐘
    cboard: [71, 17], mat: [81, 15], bai: [75, 9], med: [79, 11], host: 'px_bai', medic: 'np_wen',
    flags: [[64, 11], [64, 16], [82, 11], [69, 10], [80, 10], [82, 17]],
    crowd: (d) => (d.camp ? (d.id === 'np_recruit' ? 6 : /^px_s[1-6]$/.test(d.id) ? +d.id.slice(4) - 1 : -1) : -1), spar: (d) => !!d.camp && /^px_s\d$/.test(d.id)
  }),
  // 山會（天下會借同一套位置）
  shan: tnLay('shan', { fmap: 'zhenxi', rmap: 'zhenxi', town: 'zhenxi', fshop: 'zx_forge', seatShop: { seat_zx_forge: 'zx_forge' },
    // 鍛劍在洪爐會總坊（門 23,54）門口的巷子：長案靠西擺在 y55，匠人排在 y56 東邊，看熱鬧的站在小廣場口
    board: [24, 55], table: [[16, 55], [17, 55], [18, 55], [19, 55], [20, 55], [21, 55]],
    behind: (k) => [25 + k, 56], judge: (k) => [TN.slot(k)[0], 56], judgeIdle: [22, 56],
    fans: [[31, 55], [32, 55], [31, 57], [32, 57]], faceX: 19, watch: [21, 55, 12, 6],
    // 比武在白虎營校場（17–31×21–29）：圈避開木人、箭靶與點將台
    ring: [26, 26], foeAt: [28, 26], npcAt: [24, 26], cboard: [32, 25], mat: [32, 28], bai: [24, 22], med: [20, 30], host: 'zx_clerk', medic: 'zx_medic',
    flags: [[19, 22], [30, 22], [17, 25], [33, 26], [19, 30], [30, 30]],
    crowd: (d) => ['zx_sol1', 'zx_sol2', 'zx_porter1', 'zx_porter2', 'zx_buy1', 'zx_buy2', 'zx_wash', 'zx_v2'].indexOf(d.id), spar: (d) => d.id === 'zx_sol1' || d.id === 'zx_sol2'
  })
};
{ const W = TN_TIERS.world; TN_LAY.world = Object.assign({}, TN_LAY.shan, { tid: 'world', notice: W.notice, signup: W.duel.signup || W.notice, after: W.duel.after, len: W.duel.len || 1 }); }
let TNT = TN_TIERS.local, TN = TN_LAY.local;
function tnUse(tid) { tid = TN_LAY[tid] ? tid : 'local'; if (TN === TN_LAY[tid]) return; TNT = TN_TIERS[tid]; TN = TN_LAY[tid]; TN_SPOTS = null; TN_KEY = ''; }
const tnRounds = () => Math.round(Math.log2(TNT.duel.size));
const tnDuel0 = (c) => c.D + TN.after, tnDuelEnd = (c) => c.D + TN.after + TN.len - 1;
const tnDuelDay = (c, d) => { d = d === undefined ? day() : d; return d >= tnDuel0(c) && d <= tnDuelEnd(c); };
// 這一天打到第幾輪（山會兩天四輪：頭一天兩輪）
const tnMaxR = (c) => Math.ceil(tnRounds() * (day() - tnDuel0(c) + 1) / TN.len);
const tnTown = () => (typeof TW_NAME !== 'undefined' && TW_NAME[TN.town]) || TOWN_NAME;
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
  const x = S.tourn || (S.tourn = {}), d0 = { made: [], cur: null, last: 0, n: 0, title: null, prize: null, hist: [], chal: 0, lt: null, mh: [] };
  for (const k in d0) if (x[k] === undefined) x[k] = d0[k];
  if (!x.lt) x.lt = { local: x.last };   // 每一級上一屆開的日子（舊存檔只有原會的 last）
  return x;
}
const tnNow = () => (S && S.tourn && S.tourn.cur) || null;
const tnAt = (d, m) => (d - 1) * 1440 + m;
const tnMin = () => S.t % 1440;
function tnStage(c) {
  c = c || tnNow(); if (!c) return null; const d = day();
  return d < c.D - TN.notice ? null : d < c.D ? 'notice' : d === c.D ? 'forge' : d < tnDuel0(c) ? 'wait' : d <= tnDuelEnd(c) ? 'duel' : null;
}
function tournOn() { const c = tnNow(); return !!c && !c.over && !!tnStage(c); }
// 第 d 日以後最近的一屆（鍛劍日 D 照 FEST_TIERS[級].forge.days；天下會四年一次，看 every、yearMod）
function tnNextD(d, tid) {
  tid = tid || 'local'; const T = SHL_DATA.TIME, F = TN_TIERS[tid], L = TN_LAY[tid], y = Math.floor((d - 1) / T.YEAR_DAYS); let best = 0;
  for (let yy = y - 1; yy <= y + 4; yy++) {
    if (typeof F.every === 'number' && ((yy % F.every) + F.every) % F.every !== F.yearMod) continue;
    for (const [s, dd] of F.forge.days) { const D = yy * T.YEAR_DAYS + s * T.SEASON_DAYS + dd; if (D + L.after + L.len - 1 >= d && (!best || D < best)) best = D; }
  }
  return best;
}
// 辦的城（圖）還沒有就不排
const tnTierOk = (tid) => !!MAPS[TN_LAY[tid].fmap] && !!MAPS[TN_LAY[tid].rmap];
const tnDate = (D) => `${SHL_DATA.SEASONS[SHL_TIME.seasonOf(tnAt(D, 0))]} ${SHL_TIME.dayOfSeason(tnAt(D, 0))} 日`;

/* ---------- 開一屆、收一屆 ---------- */
function tnStart(D0, tid) {
  tid = tid || 'local'; tnUse(tid);
  const x = tnX(); x.lt[tid] = D0; if (tid === 'local') x.last = D0;
  const busy = typeof evtBusy === 'function' && evtBusy(TN.town), D = D0 + (busy ? SHL_DATA.EVT ? SHL_DATA.EVT.CAL_DELAY : 10 : 0);
  x.n++;
  x.cur = { tier: tid, D, n: x.n, inv: 0, mine: null, fr: null, rev: 0, fw: '', ask: 0, pz: null, duelIn: 0, pre: 0, br: null, bq: null, fight: null, spar: 0, stall: [0, 0], bk: [], over: 0 };
  if (busy) log(`${tid === 'local' ? '灰窯原' : tnTown()}出了大事，${TNT.name}往後延十天：鍛劍改在${tnDate(D)}。`, 'sys');
  const t = fill(TNS.notice, { tier: TNT.name, town: tnTown(), date: tnDate(D) });
  if (!P._away) { log(t, 'good'); if (typeof facBanner === 'function') facBanner(`${TNT.name}：鍛劍大會、比武大會開始報名`); }
  if (typeof evtLog === 'function') evtLog(t);
  // 帖子（舊版 invite；原會第二版沒做）：名聲到了，洪爐會送帖子來，報名費免，山會、天下會另夾路費
  if (tid !== 'local' && Math.max(fameOf('wu'), fameOf('jiang')) >= TNT.invite) {
    x.cur.inv = 1; log(fill(TNS.invite, { tier: TNT.name }), 'good');
    if (TNT.travel) { P.gold += TNT.travel; log(fill(TNS.inviteTravel, { n: TNT.travel })); }
  }
}
function tnEnd() {
  const x = tnX(), c = x.cur; if (!c) return;
  if (!c.rev) { if (!c.fr) tnJudge(); tnReveal(); }
  if (!c.over) tnFinishDuel();
  x.hist.push([c.D, c.fw || '—', c.dw || '—']); if (x.hist.length > 20) x.hist.shift();
  x.cur = null; tnClean(); tnUse('local');
}
// 每一步（mapTick）：開報名、評鍛劍、排對戰表、比武、落幕
function tnClock() {
  const x = tnX(), d = day();
  tnUse(x.cur ? x.cur.tier || 'local' : 'local');
  if (x.cur && d > tnDuelEnd(x.cur)) tnEnd();
  if (!x.cur) {   // 報名已經開的那一級（三級的日子不重疊；真的撞上了先辦早的）
    let pick = null;
    for (const tid in TN_LAY) { if (!tnTierOk(tid)) continue; const D = tnNextD(d, tid); if (D && d >= D - TN_LAY[tid].notice && (x.lt[tid] || 0) < D && (!pick || D < pick[1])) pick = [tid, D]; }
    if (pick) tnStart(pick[1], pick[0]);
  }
  const c = x.cur; if (!c) return;
  if (!c.fr && (d > c.D || (d === c.D && tnMin() >= TN.judgeAt))) tnJudge();
  if (c.fr && !c.rev && !tnWatchingForge()) tnReveal();
  if (!c.br && (d > tnDuel0(c) - 1 || (d === tnDuel0(c) - 1 && tnMin() >= 1200))) tnSetupDuel();
  if (c.br && !c.over && tnDuelDay(c) && tnMin() >= TN.duelAt && tnMin() < 1020 && (c.br.r <= tnMaxR(c) || c.br.A.length <= 1)) tnDuelTick();
  if (c.br && !c.over && (d > tnDuelEnd(c) || (d === tnDuelEnd(c) && tnMin() >= 1020))) tnFinishDuel();
  else if (c.br && !c.over && tnDuelDay(c) && tnMin() >= 1020) tnDayEnd(c);
}
// 比兩天以上（山會、天下會）：不是最後一天的 17:00，今天該打完的輪次照結果算（你沒到場算棄權）
function tnDayEnd(c) {
  const br = c.br, m = tnMaxR(c); if (c.fight || br.r > m) return;
  tnBoutClear();
  while (br.A.length > 1 && br.r <= m) tnPairs(br).forEach(([a, b, i]) => { if (br.W[i] === undefined) tnDecide(c, i, c.duelIn && (a === 0 || b === 0) ? (a === 0 ? b : a) : tnNpcWin(c, a, b, i)); });
  if (br.A.length > 1) log(`${TNT.name}比武今天收場，明天 09:00 打第 ${br.r} 輪。`, 'sys');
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
  if (kind === 'duel' && lawSt().w > 0) return fill(TNS.banWanted, { jur: TN.tid === 'local' ? '官府' : '王法' });
  return '';
}
const tnHonglu = () => typeof guildRank === 'function' && guildRank('honglu') >= 0;
const tnFee = (kind, q) => (q && q.door === 'invite') || (kind === 'forge' && tnHonglu()) ? 0 : TNT[kind].fee;
// 名次的門（山會、天下會）：mh 裡 days 日內，那一級同一項目名次 ≤ n
const tnPlaced = (Q, kind) => tnX().mh.some(h => h[1] === Q[0] && h[2] === kind && h[3] <= Q[1] && day() - h[0] <= Q[2]);
function tnQual(kind) {
  const b = tnBan(kind); if (b) return { ok: false, why: b };
  if (TN.tid !== 'local') {   // 舊版 qualify：帖子 → 名聲 → 名次；都沒有就不收（山會以上沒有預選）
    const Q = TNT.qual[kind], f = fameOf(kind === 'duel' ? 'wu' : 'jiang');
    if (f >= TNT.invite) return { ok: true, door: 'invite' };
    if (f >= Q.fame) return { ok: true, door: 'fame' };
    if (Q.place && tnPlaced(Q.place, kind)) return { ok: true, door: 'place' };
    return { ok: false, why: `${kind === 'duel' ? '武名' : '匠名'}不到 ${Q.fame}，${Q.place[2]} 日內也沒在${TN_TIERS[Q.place[0]].name}${kind === 'duel' ? '比武' : '鍛劍'}拿過前 ${Q.place[1]} 名。` };
  }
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
  if ((!q.ok || TNT.qual.forge.place) && gIdx(gradeOf(it)) < gIdx(TNT.qual.forge.item)) return TNT.qual.forge.item === 'rare' ? TNS.dueRare : TNS.dueBlue;
  const fee = tnFee('forge', q); if (P.gold < fee) return '銀兩不夠。';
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
  F.seats.forEach(([seat, base], i) => { const sh = TN.seatShop[seat], d = sh && tnShopKeeper(sh); if (d) L.push({ n: d.n, base, look: d.look, def: sh === TN.fshop ? d.id : null }); });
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
  const t = fill(TNS.forgeRes, { tier: TNT.name, w: c.fw, s: w.s }); log(t, 'good'); if (typeof evtLog === 'function') evtLog(t, false);
  if (ri >= 0) {
    const me = c.fr[c.rank[ri]]; log(fill(TNS.forgeMine, { name: itemName(c.mine), s: me.s, rank: ri + 1 }), ri < 3 ? 'good' : '');
    tnAward('forge', ri, c.mine.lk !== -1);
    if (ri === 0) { c.ask = 1; log(`洪爐會想用 ${tnPrizePrice(c.mine)} 兩買下你的${itemName(c.mine)}，當比武的頭獎。去${TN.tid === 'local' ? '鐵鋪' : '總坊'}門口的報名榜回話。`, 'good'); }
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
  const x = tnX(); x.mh.push([day(), TN.tid, kind, kind === 'forge' ? idx + 1 : Math.pow(2, idx)]); if (x.mh.length > 40) x.mh.shift();
  if (kind === 'forge' && !signed) return;   // 不落款：只有名次與銀兩
  if (fm) fameAdd(kind === 'forge' ? 'jiang' : 'wu', fm, { src: 'fest_' + kind, big: true });
  if (A && kind === 'duel' && kTier(P.karma) === 'bad') log(TNS.evilNoRep);
  else if (A) {
    if (kind === 'forge' && tnHonglu()) gd('honglu').rep = Math.round((gd('honglu').rep + A.rep) * 100) / 100;
    if (kind === 'duel' && A.rep) facRep(TN.tid === 'local' ? 'dawn' : 'warlord', A.rep, TNT.name + '比武');
    (A.favor || []).forEach(([pl, n]) => favorAdd(n, kind === 'forge' ? '鍛劍大會' : '比武大會', pl === 'poxiao' ? 'duyin' : pl));
  }
  if (idx === 0) {
    const both = TNT.title.both && kind === 'duel' && tnNow() && tnNow().pz && tnNow().pz.me, t = TNT.title[both ? 'both' : kind];
    const until = t.until === 'next' ? day() + SHL_DATA.TIME.YEAR_DAYS * TNT.every : day() + t.days - 1;
    tnX().title = { name: t.name, until }; log(`你得了「${t.name}」的名號（${t.until === 'next' ? '到下一屆' : t.days + ' 日'}）。`, 'good');
    if (typeof facBanner === 'function') facBanner(`名號：${t.name}`);
  }
}
const tnTitle = () => { const t = S && S.tourn && S.tourn.title; return t && t.until >= day() ? t.name : ''; };
// 現在是不是在看鍛劍評選：鍛劍那天、人在灰窯原的長案附近、還沒唱完
function tnWatchingForge() {
  const c = tnNow(), [wx, wy, rx, ry] = TN.watch; if (!c || !c.fr || c.rev || day() !== c.D || mapId() !== TN.fmap || P._away) return false;
  return Math.abs(P.x - wx) <= rx && Math.abs(P.y - wy) <= ry && S.t - c.jt < (c.fr.length + 2) * TN.per;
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
  const R = tnRounds();
  for (let r = 0; r < R; r++) {
    const [lo, hi] = U.path[r] || U.path[U.path.length - 1], cand = pool.filter(x => x.s >= lo && x.s <= hi);
    const pick = r === 0 && c.inv && c.duelIn ? pool[0] : cand.length ? cand[Math.floor(tnR('seed', D, r) * cand.length)] : pool[pool.length - 1];   // 拿帖子來的，首輪碰最弱的（舊版）
    pool.splice(pool.indexOf(pick), 1); seeds.push(pick);
  }
  for (let r = 0; r < R; r++) { slots.push(seeds[r]); for (let k = 1; k < Math.pow(2, r); k++) slots.push(pool.shift()); }
  c.br = { L: slots, A: slots.map((x, i) => i), r: 1, W: [], lost: {} };
  log(`${TNT.name}比武的對戰表貼出來了：${slots.length} 個人，${R} 輪見分曉。`, 'sys');
}
const tnPairs = (br) => { const o = []; for (let i = 0; i + 1 < br.A.length; i += 2) o.push([br.A[i], br.A[i + 1], i >> 1]); return o; };
const tnNpcWin = (c, a, b, i) => tnR('m', c.D, c.br.r * Math.max(8, TNT.duel.size >> 1) + i) < c.br.L[a].s / (c.br.L[a].s + c.br.L[b].s) ? a : b;
const tnMeIn = (c) => !!(c && c.br && c.duelIn && c.br.A.includes(0) && c.br.A.length > 1);
// 這一場分出勝負；一輪打完換下一輪
function tnDecide(c, i, w) {
  const br = c.br, [a, b] = tnPairs(br)[i]; if (br.W[i] !== undefined) return;
  br.W[i] = w; br.lost[w === a ? b : a] = br.r;
  for (const bt of c.bk) if (bt.r === br.r && bt.i === i && bt.w === undefined) { bt.w = w; tnSettle(bt); }
  if (tnPairs(br).every((p, j) => br.W[j] !== undefined)) { br.A = br.W.slice(); br.W = []; br.r++; if (br.A.length > 1 && tnNearRing()) log(`比武第 ${br.r} 輪。`, 'sys'); }
}
const tnPlace = (br, i) => br.A.length === 1 && br.A[0] === i ? 0 : tnRounds() - br.lost[i] + 1;   // 0 冠軍、1 亞軍、2 四強、3 八強…
function tnFinishDuel() {
  const c = tnNow(); if (!c || c.over) return; if (!c.br) tnSetupDuel();
  tnFightEnd(); tnBoutClear();
  const br = c.br;
  while (br.A.length > 1) tnPairs(br).forEach(([a, b, i]) => { if (br.W[i] === undefined) tnDecide(c, i, c.duelIn && (a === 0 || b === 0) ? (a === 0 ? b : a) : tnNpcWin(c, a, b, i)); });
  c.over = 1; const w = br.L[br.A[0]]; c.dw = w.me ? P.name : w.n;
  const t = fill(TNS.duelRes, { tier: TNT.name, w: c.dw }); log(t, 'good'); if (typeof evtLog === 'function') evtLog(t, false);
  if (typeof facBanner === 'function') facBanner(`比武冠軍：${c.dw}`);
  if (c.duelIn) { const pl = tnPlace(br, 0); if (pl === 0) log(fill(TNS.champ, { tier: TNT.name }), 'good'); tnAward('duel', pl); }
  if (!c.pz) return;
  if (w.me) { tnGive(c.pz.it); log(fill(TNS.gotPrize, { name: itemName(c.pz.it) }), 'good'); return; }
  log(fill(TNS.holder, { name: itemName(c.pz.it), who: w.n }));
  if (c.pz.me && TN.tid === 'local') { tnX().prize = { it: c.pz.it, hn: w.n, s: w.s, look: w.look, until: day() + TNC.BLADE.days }; fameAdd('jiang', TNC.MAKER_FAME, { big: true, src: 'fest_forge' }); log(fill(TNS.makerFame, { name: itemName(c.pz.it), who: w.n }), 'good'); }
}

/* ---------- 圈：白灰畫的，半徑 3 格 ---------- */
const tnDist = (x, y, c) => Math.hypot(x - c[0], y - c[1]);
const tnInRing = (x, y, c) => tnDist(x, y, c || TN.ring) <= TN.R;
const tnRingDays = (c) => !!c && ((!!TNT.duel.prelim && day() === c.D - 1) || (tnDuelDay(c) && !c.over));
const tnNearRing = () => mapId() === TN.rmap && !P._away && tnDist(P.x, P.y, TN.ring) <= 11;
// 圈邊看熱鬧的位置（圈外一圈，近的先排）
let TN_SPOTS = null;
function tnSpots() {
  if (TN_SPOTS) return TN_SPOTS; const o = [], live = CUR_MAP === TN.rmap, [rx, ry] = TN.ring;
  for (let y = ry - 5; y <= ry + 5; y++) for (let x = rx - 6; x <= rx + 6; x++) { const d = tnDist(x, y, TN.ring); if (d >= 3.6 && d <= 4.7 && !(live && OB[K(x, y)] && ODEF[OB[K(x, y)]].b) && !TN.flags.concat([TN.cboard, TN.mat, TN.bai, TN.med]).some(([fx, fy]) => fx === x && fy === y)) o.push([x, y, d]); }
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
  if (f.kind !== 'chal' && mapId() !== TN.rmap) return tnFightDone(false, '棄權');
  const inR = tnInRing(P.x, P.y, f.ring);
  if (!f.on) {
    if (inR) { f.on = 1; e.aw = 1; e.seen = S.t; log(`你走進白灰圈，${f.n}抱拳。開打！生命掉到兩成就輸，走出圈算認輸。`, 'bad'); say(e, '「請！」', { ms: 1400 }); tnCrowd('start'); }
    else if (S.t - f.t0 > TN.wait && f.kind !== 'chal') { log('主持等了 1 小時不見你進圈，判你棄權。', 'bad'); return tnFightDone(false); }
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
  const w = S.ents.find(x => x.def === TN.medic && !x.dead); if (w) say(w, '「過來，我給你包一包。」', { ms: 2000 });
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
    const bai = S.ents.find(x => x.def === TN.host && !x.dead); say(bai || P, `「第 ${br.r} 輪：${P.name}對${o.n}！進圈！」`, { ms: 2600 });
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
const tnTableSlot = (k) => TN.slot(k);
const tnBehind = (k) => TN.behind(k);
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
  const key = [m, st, fs ? 1 : 0, ring ? 1 : 0, c && c.D, c && tnDuelDay(c) ? 1 : 0, TN.tid].join('|');
  if (key !== TN_KEY || !TN_OBJ.every(([k, o]) => OB[k] === o)) {
    for (const [k, o] of TN_OBJ) if (OB[k] === o) { OB[k] = 0; delete OVAR[k]; } TN_OBJ = []; TN_KEY = key;
    if (m === TN.fmap && st && st !== 'duel') tnPut(TN.board[0], TN.board[1], O.TBOARD, 0);
    if (m === TN.fmap && fs) TN.table.forEach(([x, y], i) => tnPut(x, y, O.TTABLE, i === 0 ? 0 : i === TN.table.length - 1 ? 2 : 1));
    if (m === TN.rmap && st) {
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
  if (CUR_MAP === TN.fmap && fs && fs.c.fr) {
    want.tn_judge = fs.i >= 0 && fs.i < fs.n ? TN.judge(fs.i) : TN.judgeIdle;
    fs.c.fr.forEach((r, k) => { if (r.me || r.def || k >= 6) return; const id = 'tn_j' + k; Object.assign(DEF[id], { n: r.n, look: r.look }); want[id] = tnBehind(k); });
    TN.fans.forEach((at, i) => { want['tn_k' + i] = at; });
    if (fs.i !== TN_LASTI) {   // 評審放下上一把：唱分
      const j = TN_LASTI; TN_LASTI = fs.i; const r = fs.c.fr[j], jd = S.ents.find(x => x.def === 'tn_judge' && !x.dead);
      if (r && j >= 0 && j < fs.n && !fs.c.rev && jd) { const [x, y] = tnTableSlot(j); UI.float(x, y - 1, `${r.me ? '你' : r.n} ${r.s} 分`, '#f2d27a'); if (!P._away) log(`評審放下${r.me ? '你' : r.n}的${itemName(r.it)}：${r.s} 分。`); UI.emote(jd, '…'); }
    }
  }
  if (CUR_MAP === TN.rmap && ring && tnMin() >= 480 && tnMin() < 1080) { const sp = tnSpots(); for (let i = 0; i < 6; i++) want['tn_k' + i] = sp[sp.length - 1 - i * 2]; }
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
  else if (e.tnFan) e.fx = e.x < (tnForgeScene() ? TN.faceX : TN.ring[0]) ? 1 : -1;
}; }
// 錨點：比武那天（與預選日）破曉的兵、營裡的人圍到圈邊，溫姑在旁、百夫長主持；鍛劍那天鐵鋪的石師傅站到長案後面
{ const f0 = anchorOf; anchorOf = function (d, h) {
  const a = tnAnchor(d); return a || f0(d, h);
}; }
function tnAnchor(d) {
  const c = tnNow(); if (!c || !S) return null;
  if ((d.map || 'wild') === TN.rmap && tnRingDays(c) && tnMin() >= 480 && tnMin() < 1080) {
    if (d.id === TN.host) return [0, TN.bai[0], TN.bai[1], 0];
    if (d.id === TN.medic) return [0, TN.med[0], TN.med[1], 0];
    const i = TN.crowd(d); if (i >= 0) { const sp = tnSpots(); return sp[i * 2 + 1] ? [0, ...sp[i * 2 + 1], 0] : null; }
  }
  if ((d.map || 'wild') === TN.fmap && d.shop === TN.fshop) { const fs = tnForgeScene(); const k = fs && fs.c.fr ? fs.c.fr.findIndex(r => r.def === d.id) : -1; if (k >= 0) return [0, ...tnBehind(k), 0]; }
  return null;
}
// 看客站著不動、面朝圈
{ const f0 = npcTurn; npcTurn = function (e) { const d = DEF[e.def], a = d && tnAnchor(d); if (a && !e.follow && e.st === 'n' && !(d.sleep && inHours(hour(), d.sleep))) { if (e.x !== a[1] || e.y !== a[2]) stepTo(e, a[1], a[2], 4000); else if (tnRingDays(tnNow())) e.fx = e.x < TN.ring[0] ? 1 : -1; return; } return f0(e); }; }
// 讀檔、清場
function tnClean() { S.ents = S.ents.filter(e => !e.tnMe && e.tnB === undefined && !(DEF[e.def] && DEF[e.def].tnFig)); TN_KEY = ''; }
function tnFix() {
  tnUse(S.tourn && S.tourn.cur ? S.tourn.cur.tier || 'local' : 'local');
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
const tnTagOf = () => '〔' + TNT.name + '〕';
function tnBoardForge() {
  const c = tnNow(), st = tnStage(c), o = [];
  let text = `${TNT.name}・鍛劍：${tnDate(c.D)} 10:00 在這裡評。只收自己打的、${TNT.forge.recent} 日內打的主手兵器，一人一件；報名 ${TNT.forge.fee} 兩（洪爐會免）。`;
  if (st === 'notice') {
    const q = tnQual('forge'), fee = tnFee('forge', q);
    if (TNT.qual.forge.place && !c.mine) text += `\n交的兵器要${gradeName(TNT.qual.forge.item)}以上。`;
    if (c.mine) text += `\n你交了${itemName(c.mine)}。`;
    else if (!q.ok && q.door !== 'item') text += '\n' + q.why;
    else {
      if (!q.ok && !TNT.qual.forge.place) text += `\n匠名不到 ${TNT.qual.forge.fame}、也不是洪爐會的人：當場預審，要良品以上。`;
      const L = tnEntries(c);
      if (!L.length) text += '\n' + TNS.noWeapon;
      L.forEach(([it, i]) => o.push([`交件：${itemName(it)}・${fee ? fee + ' 兩' : '免費'}`, () => { const t = tnSubmit(i); if (t) say(ACT_AT || TN.board, t); UI.refresh(); }]));
    }
  } else if (c.fr) {
    text += '\n' + c.rank.map((i, r) => `${r + 1}. ${c.fr[i].me ? P.name : c.fr[i].n} ${c.rev || r > 2 ? c.fr[i].s + ' 分' : ''}`).slice(0, 6).join('　');
    if (c.ask) { o.push([fill(TNS.sellBtn, { name: itemName(c.mine) }) + `・${tnPrizePrice(c.mine)} 兩`, () => { tnSell(); UI.refresh(); }]); o.push([fill(TNS.keepBtn, { name: itemName(c.mine) }), () => { tnKeep(); UI.refresh(); }]); }
  }
  UI.choice(ODEF[O.TBOARD].n + tnTagOf(), text, o.concat([['離開']]));
}
function tnBoardDuel() {
  const c = tnNow(), st = tnStage(c), d = day(), o = [], sd = c.D - TN.signup, q = tnQual('duel'), fee = tnFee('duel', q);
  const when = TN.len > 1 ? `${tnDate(tnDuel0(c))} 到 ${tnDate(tnDuelEnd(c))}，每天 09:00` : `${tnDate(tnDuel0(c))} 09:00`;
  let text = `${TNT.name}・比武：${when} 在這個校場。${TNT.duel.size} 人單淘汰 ${tnRounds()} 輪，不致死。報名 ${tnDate(sd)} 起，${fee ? fee + ' 兩' : '你拿了帖子，免費'}。`;
  if (st === 'notice') {
    if (c.duelIn) text += '\n你報上名了。';
    else if (q.ok) o.push([d < sd ? `報名比武（${tnDate(sd)} 起）` : `報名比武・${fee} 兩`, d < sd || P.gold < fee ? null : () => { P.gold -= fee; c.duelIn = 1; log(fill(TNS.duelIn, { date: tnDate(c.D + TN.after) }), 'good'); save(); UI.refresh(); }]);
    else if (q.door === 'prelim' && TNT.duel.prelim && c.pre === 0 && d === c.D - 1) o.push([`打預選・${fee} 兩・不致死・對手強度 ${TNT.duel.prelim.s}`, P.gold < fee || c.fight ? null : () => tnPrelim()]);
    else text += '\n' + q.why;
  }
  if (c.br) o.push(['看對戰表', () => tnPanel()]);
  if (st === 'duel' && tnMeIn(c) && !c.fight) text += '\n輪到你時主持會唱名，對手在圈裡等你。';
  UI.choice('比武榜' + tnTagOf(), text, o.concat([['離開']]));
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
  use(x, y) { if (!tnNow()) return; if (tnIsForgeBoard(x, y)) tnBoardForge(); else tnBoardDuel(); },
  hint(k, x, y) { const c = tnNow(); return c ? { how: '撞上去', act: tnIsForgeBoard(x, y) ? '鍛劍報名' : '比武報名', t: TNT.name, st: '', off: false } : null; }
});
const tnIsForgeBoard = (x, y) => mapId() === TN.fmap && (x === undefined || (x === TN.board[0] && y === TN.board[1]));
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
  if (d.id === TN.host && c.br) o.unshift({ act: 'tn_br', label: '對戰表', extra: `${TNT.name}比武・第 ${Math.min(tnRounds(), c.br.r)} 輪` });
  if (TN.spar(d) && tnSparOn()) { const w = tnSparWhy(); o.unshift({ act: 'tn_spar', label: '陪練', extra: w || `選手找人過招・${TNC.SPAR.h} 小時・${TNC.SPAR.silver} 兩`, dis: !!w }); }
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
const TBW = 880, TBH = 380, tnBH = () => ({ 8: TBH, 16: 520, 32: 600 })[TNT.duel.size] || TBH;
function tnBracketDraw(g, W, H, now) {
  const c = tnNow(); g.fillStyle = '#16120e'; g.fillRect(0, 0, W, H);
  if (!c || !c.br) { ctext(g, '對戰表還沒排出來。', W / 2, H / 2, { al: 'center', sz: 16, c: '#9bb0ab' }); return; }
  // 八人：第一欄有頭像；十六、三十二人：一行一個名字，欄距縮小
  const br = c.br, L = br.L, R = tnRounds(), big = L.length > 8, w0 = big ? 190 : 230, wn = big ? 120 : 150;
  const colX = big ? Array.from({ length: R + 1 }, (_, i) => i ? 18 + w0 + 30 + (i - 1) * Math.floor((W - w0 - 210) / (R - 1)) : 18) : [18, 300, 520, 700];
  const rowY = (col, i) => 30 + (i + .5) * ((H - 60) / Math.pow(2, R - col)), ps = tnPairs(br);
  const cur = !c.over && br.A.length > 1 ? ps.findIndex((p, j) => br.W[j] === undefined) : -1;
  // 每一輪站著的人：第 0 欄是八個人；第 r 欄是第 r 輪的贏家
  const cols = [L.map((x, i) => i)];
  for (let r = 1; r <= R; r++) { const prev = cols[r - 1], nx = []; for (let j = 0; j < prev.length; j += 2) { const a = prev[j], b = prev[j + 1]; nx.push(br.lost[a] === r ? b : br.lost[b] === r ? a : (br.r > r || c.over) ? null : br.r === r && br.W[j >> 1] !== undefined ? br.W[j >> 1] : null); } cols.push(nx); }
  g.lineWidth = 2;
  for (let col = 0; col < R; col++) for (let j = 0; j < cols[col].length; j += 2) {
    const y0 = rowY(col, j), y1 = rowY(col, j + 1), ym = rowY(col + 1, j >> 1), x0 = colX[col] + (col ? wn : w0), x1 = colX[col + 1];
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
    if (ci === 0 && big) { ctext(g, (me ? P.name + '（你）' : p.n) + (me ? '' : ` ${TNF[p.s][0]}`), x, y, { sz: L.length > 16 ? 11 : 13, b: me ? 1 : 0, c: me ? '#f2d27a' : '#efe6cf' }); }
    else if (ci === 0) { portrait(g, me ? plook() : p.look, x, y - 18, 2); ctext(g, me ? P.name + '（你）' : p.n, x + 38, y - 6, { sz: 14, b: 1, c: me ? '#f2d27a' : '#efe6cf' }); ctext(g, me ? '' : `${TNF[p.s][0]}・${'★'.repeat(p.s)}`, x + 38, y + 10, { sz: 11, c: '#c8a878' }); }
    else ctext(g, me ? P.name : p.n, x + 4, y, { sz: ci === R ? 18 : big ? 12 : 14, b: 1, c: me ? '#f2d27a' : ci === R ? '#f2b441' : '#efe6cf' });
    if (out && ci === 0) { const ox = big ? x - 2 : x + 36, oy = big ? y : y - 6; g.strokeStyle = '#ee6a5c'; g.beginPath(); g.moveTo(ox, oy); g.lineTo(ox + g.measureText(p.n).width + 4, oy); g.stroke(); }
    g.globalAlpha = 1;
  }));
  ctext(g, c.over ? `冠軍：${c.dw}` : `第 ${br.r} 輪${TN.len > 1 ? `・第 ${Math.min(TN.len, day() - tnDuel0(c) + 1)} 天` : ''}`, colX[R] - (big ? 60 : 0), 24, { sz: 15, b: 1, c: '#f2b441' });
  if (c.pz) ctext(g, `頭獎：${itemName(c.pz.it)}（${c.pz.by}打的）`, colX[R] - (big ? 160 : 40), H - 22, { sz: 13, c: '#c8a878' });
}
function tnPanel() {
  casOpenPanel({ cas: 1, draw: tnBracketDraw,
    render() { const c = tnNow(); return { title: `${TNT.name}比武・對戰表 <small>不致死・生命掉到兩成判輸・走出圈算認輸</small>`, cls: 'cas', body: `${cvHTML(TBW, tnBH())}<p class="note">${c && c.bk.length ? `暗盤押了 ${c.bk.length} 注。` : ''}${tnTitle() ? `你的名號：${tnTitle()}。` : ''}</p><div class="row">${optHTML({ act: 'leave', label: '收起來', extra: '' })}</div>` }; },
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
  const p = HP0(), LT = TN_TIERS.local, LL = TN_LAY.local, F = LT.forge, U = LT.duel, SH = TN_TIERS.shan, WD = TN_TIERS.world;
  const rows = [['原會', `一年兩場：夏 20 日、冬 5 日鍛劍（${TOWN_NAME}石記鐵鋪門口），三日後比武（破曉營校場）。前 ${LL.notice} 日開報名；那天灰窯原有大事就延 10 日`],
    ['鍛劍', `鐵鋪門口的報名榜交件：自己打的、${F.recent} 日內打的主手兵器，一人一件，${F.fee} 兩（洪爐會免）。匠名 ${LT.qual.forge.fame} 以上或洪爐會的人直接收，否則當場預審要良品以上`],
    ['評分', `品級（凡 10、良 25、稀 45、傳 70）＋詞綴每條 4＋匠印 3＋用料（兵器底價的一半，最多 30）＋評審 ±5。前三名銀 ${LT.prize.forge.join('／')} 兩、匠名 ${LT.fame.forge.join('／')}；魁首得「百煉魁首」30 日，那把洪爐會出價買去當比武頭獎（不賣就拿第二名的）`],
    ['比武', `校場的比武榜報名，${U.fee} 兩，比武前 ${LL.signup} 日起。武名 ${LT.qual.duel.fame} 或破曉聲望 ${LT.qual.duel.alt.rep[1]} 直接收，否則前一天在校場打一場預選。兇名、通緝、坐牢的不收`],
    ['圈裡', '八人單淘汰三輪。輪到你，對手在白灰圈裡等你，走進圈就開打；生命掉到兩成判輸、走出圈算認輸，誰都不會死。贏了醫官溫姑替你包紮（回一半已失生命）'],
    ['比武獎', `銀 ${LT.prize.duel.slice(0, 3).join('／')} 兩、武名 ${LT.fame.duel.slice(0, 4).join('／')}；冠軍拿頭獎、破曉聲望 +5、「比武魁首」30 日；自己打的刀自己奪冠是「刀成人成」。惡名的人只拿銀兩`],
    ['附帶', `比武前三天營裡的兵頭上「陪練」（${TNC.SPAR.h} 小時 ${TNC.SPAR.silver} 兩）；比武那天站在圈外看別人過招；圈邊的空草蓆擺攤賣金創藥水、解毒丸（×${TNC.STALL.mult}，一天 ${TNC.STALL.max} 份）；前一夜鬼市的黑水牙郎收暗盤`],
    ['山會', `一年一場，秋 ${SH.forge.days[0][1]} 日在鎮西城洪爐會總坊門口鍛劍（長案擺在總坊前），三日後在白虎營校場比武，比兩天：${SH.duel.size} 人四輪。前 ${SH.notice} 日開報名。鍛劍 ${SH.forge.fee} 兩、比武 ${SH.duel.fee} 兩；匠名、武名 ${SH.qual.duel.fame}，或 ${SH.qual.duel.place[2]} 日內在原會同一項拿過前 ${SH.qual.duel.place[1]} 名才收，鍛劍一定要良品以上。名聲 ${SH.invite} 以上洪爐會送帖子：免報名費、夾 ${SH.travel} 兩路費。王法通緝的不收比武`],
    ['山會獎', `鍛劍銀 ${SH.prize.forge.join('／')} 兩；比武銀 ${SH.prize.duel.slice(0, 4).join('／')} 兩、武名 ${SH.fame.duel.slice(0, 4).join('／')}，冠軍白虎軍聲望 +5。魁首得「西山魁首」${SH.title.duel.days} 日`],
    ['天下會', `四年一次（春 ${WD.forge.days[0][1]} 日），${WD.duel.size} 人五輪、比三天，資格看山會名次。辦的地方輪流，現在只有鎮西辦得起`],
    ['名氣之後', `武名小有名氣起，走在路上偶爾有人慕名攔路比劃（贏 ${TNC.CHAL.silver} 兩、武名 +1，輸 −1）。你打的刀被別人拿去奪冠，30 日內路上的劫匪有兩成是他`]];
  p.push(['大會', kv(rows)]);   // 併進「大事」頁會長到要捲，自己一頁
  return p;
}; }
