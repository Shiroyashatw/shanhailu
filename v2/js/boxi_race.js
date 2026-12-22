'use strict';
/* V2-9A 賽馬與鎮西跑馬場（東口關外、東郊北邊那片荒地）。
 * 跑馬場：白欄杆圍一圈橢圓土賽道、西邊看台、西南押注的棚子（掌櫃 9–17 點在）、南邊一排三座馬廄、終點旗門、一台搖錢匣；馬夫白天在場邊走動。
 * 賽程：每天 10、12、14、16 點各一場，六匹，從十四匹的名單裡輪著出（照存檔種子與場次定，誰都改不了）。下雨跑泥地；下雪停賽（押的退回）。
 *   每匹有三個看不到的底（快、耐、性子）與合不合泥地；看得到的是近五場名次、馬夫一句話、泥地拿不拿手。
 *   一場怎麼跑：rcRun 一格一格推（前段耐力差的搶跑、後段沒力的掉速、性子烈的忽快忽慢）；賠率照同一套跑四百回的勝率算：派彩＝1＋(1／勝率－1)×0.85（贏的部分莊家抽一成五）。
 *   押注：獨贏（頭馬）、位置（前二），開跑前都能押；跑完當下結算（人不在場也照付，訊息列寫一句）。
 * 自己下場（V2-0B 併進正賽）：有自己的馬、馬在身邊，一天一次、報名費 5 兩，報進下一場正賽佔 6 號道（名單、賠率、看台上都是你的馬）；那一場你不能押。
 *   開跑前回棚子按「上場」（等到開跑），按住空白鍵催馬，催太兇馬力見底會掉速，留力到最後直線；你跑出來的名次就是那一場的名次，押那一場的照這個賠。
 *   開跑時不在場（沒按上場）算棄權，報名費不退，那一場照原本的第六匹跑。馬的底照騎術（ride.js rdHorse）；頭馬 40 兩、二 15、三 5，頭馬加鎮西人緣 1；跑完長騎術。
 * 存檔 S.boxi.race { last 結算到哪一場, form {馬: [近五場名次]}, bets [{ k 場次, h 馬, t 'win'|'place', bet, o 派彩倍數 }], rode 下場的那天,
 *   in 報名的那一場 { k, n 馬名, done 跑完了, o 跑出來的名次表, x 棄權或停賽 }｜null }，缺了補。
 * 測試：window.BOXI_FIX＝[名次表]（人在鎮西時，下一場照這個順序到，畫面照樣跑；長度不是六的、人在別張圖時不拿，留給別的玩法）；
 *   window.BOXI_RIDE＝'smart'|'mash'|'idle'（下場不用真的按，直接照這種催法算完）。 */
const RC_T = [10, 12, 14, 16];
// 十四匹：名字、毛色（暗到亮四階）、鬃、快 spd、耐 sta、性子 tmp（0 穩、10 烈）、泥地 mud（1 拿手、−1 怕）
const RC_H = [
  ['赤兔兒', ['#5a2010', '#7e3018', '#a84428', '#c8603a'], '#2a1208', 8, 6, 5, 0], ['烏雲', ['#18181c', '#26262c', '#36363e', '#4a4a54'], '#0e0e10', 7, 5, 3, 1],
  ['白蹄', ['#8a8478', '#b0a898', '#d8d0c0', '#f0ece0'], '#a09888', 5, 8, 2, 0], ['黃驃', ['#7a5a20', '#9a7430', '#c09a48', '#dcc070'], '#4a3418', 6, 6, 4, -1],
  ['青驄', ['#4a5058', '#62686e', '#7e848a', '#a0a6aa'], '#2a2e34', 6, 7, 6, 1], ['栗子', ['#4a2a14', '#6a3c1c', '#8a5028', '#a8683a'], '#2e1a0c', 4, 9, 1, 0],
  ['小火', ['#6a2414', '#8e341c', '#b84a2a', '#d8683e'], '#3a160a', 9, 3, 9, -1], ['墨點', ['#2a2622', '#3a3430', '#544a44', '#d8d0c0'], '#14100e', 5, 5, 7, 0],
  ['老秦', ['#5a4030', '#745440', '#906c54', '#ac8a70'], '#3a2a20', 3, 9, 1, 1], ['追雲', ['#6a6a70', '#8a8a92', '#acacb4', '#d0d0d8'], '#4a4a52', 7, 6, 4, 0],
  ['金錢豹', ['#7a4a18', '#9a6224', '#c08034', '#e0a850'], '#3a2410', 8, 4, 8, 0], ['磨盤', ['#3a3028', '#4e4236', '#665848', '#82705c'], '#221c16', 2, 10, 0, 1],
  ['胭脂', ['#6a2a2a', '#8a3a38', '#a85250', '#c87068'], '#3a1414', 6, 5, 5, -1], ['大黑', ['#141210', '#201c1a', '#2e2a26', '#423c36'], '#0a0808', 7, 7, 6, 0]
].map(([n, coat, mane, spd, sta, tmp, mud], i) => ({ i, n, coat, mane, spd, sta, tmp, mud }));
const RC_CLOTH = ['#c8302a', '#e8e4d0', '#2a5a9a', '#e8c040', '#3a8a4a', '#2a2a30'];   // 一到六號的鞍布
const RC_CLOTHN = ['紅', '白', '藍', '黃', '綠', '黑'];
const RC_D = 100, RC_CUT = 0.85, RC_MC = 400, RC_FEE = 5, RC_PRIZE = [40, 15, 5, 0, 0, 0];
const RC_ME = { i: -1, n: '你的馬', spd: 3, sta: 10, tmp: 2, mud: 0 };
// 馬夫一句話：照看不到的底說（快、耐、性子各挑最顯眼的那個）
function rcSay(h) {
  if (h.tmp >= 8) return '這匹脾氣大，一出閘不是飛就是愣。';
  if (h.spd >= 8 && h.sta <= 4) return '起步快，就怕後頭沒力。';
  if (h.sta >= 9) return '起步慢，越跑越有。';
  if (h.spd >= 7) return '腳底下有東西，今天精神好。';
  if (h.spd <= 3) return '老實馬，就是腿慢了點。';
  return h.tmp <= 2 ? '穩，跑不出大錯。' : '說不準，看今天心情。';
}
const rcMudTxt = (h) => (h.mud > 0 ? '泥地拿手' : h.mud < 0 ? '怕泥' : '泥地普通');

/* ---------- 種子與一場怎麼跑 ---------- */
function rcRng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const rcSeed = (k, salt) => ((S.seed || 1) * 31 + k * 2654435761 + (salt || 0) * 97) >>> 0;
// 一格：每匹往前跑 v；馬力用光掉速。urge(i, st) 回真＝這一格在催（只有自己下場的那一匹）
function rcStep(st, H, mud, rng, urge) {
  st.t++;
  H.forEach((h, i) => {
    if (st.pos[i] >= RC_D) return;
    let v = 1.45 + h.spd * 0.018 + st.form[i] + (st.t < 18 ? (10 - h.sta) * 0.022 : 0) + (mud ? h.mud * 0.07 - 0.05 : 0) + (rng() - 0.5) * (0.3 + h.tmp * 0.045);
    if (st.e[i] <= 0) v *= 0.65;   // 馬力見底：掉速，催也沒用
    else if (urge && urge(i, st)) { v += 0.5; st.e[i] -= 1.2; }
    st.e[i] -= v;
    const p0 = st.pos[i]; st.pos[i] += v;
    if (st.pos[i] >= RC_D) st.fin[i] = st.t - 1 + (RC_D - p0) / v;
  });
  st.tr.push(st.pos.slice());
}
const RC_E = (h) => 70 + h.sta * 4.5;   // 起跑時的馬力
// 開跑：各匹今天的狀態（性子烈的起伏大）在這裡擲
const rcNew = (H, rng) => ({ t: 0, pos: H.map(() => 0), e: H.map(RC_E), form: H.map(h => (rng() - 0.5) * 0.18 * (1 + h.tmp / 5)), fin: H.map(() => Infinity), tr: [H.map(() => 0)] });
const rcDone = (st) => st.pos.every(p => p >= RC_D) || st.t > 260;
const rcOrder = (st) => st.fin.map((f, i) => [f, i]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
function rcRun(H, mud, rng, urge) { const st = rcNew(H, rng); while (!rcDone(st)) rcStep(st, H, mud, rng, urge); st.order = rcOrder(st); return st; }

/* ---------- 賽程 ---------- */
const rcStart = (k) => Math.floor(k / 4) * 1440 + RC_T[k % 4] * 60;   // 第 k 場（＝第幾天×4＋第幾場，天從 0 算）開跑的時刻
const rcKeyNext = (t) => { const d = Math.floor(t / 1440); for (let i = 0; i < 4; i++) if (d * 1440 + RC_T[i] * 60 > t) return d * 4 + i; return d * 4 + 4; };
function rcField(k) {   // 這一場的六匹（名單裡的編號）
  const r = rcRng(rcSeed(k, 1)), L = RC_H.map(h => h.i);
  for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; }
  return L.slice(0, 6);
}
const rcWx = (k) => SHL_TIME.weatherHere(rcStart(k));
const rcSnow = (k) => /snow|blizzard/.test(rcWx(k));
const rcMud = (k) => /rain|downpour/.test(rcWx(k));
// 你報了這一場（沒棄權）就回報名的那筆
const rcMine = (k) => { const R = rcS(); return R.in && R.in.k === k && !R.in.x ? R.in : null; };
// 這一場的六匹（馬的底）：你報了就佔 6 號道
function rcHs(k) { const H = rcField(k).map(i => RC_H[i]), me = rcMine(k); if (me) H[5] = rdHorse(me.n); return H; }
const RCO = new Map();   // 賠率快取
function rcOdds(k) {
  const me = rcMine(k), key = me ? k + 'm' + rideFx().t : k;
  if (RCO.has(key)) return RCO.get(key);
  const H = rcHs(k), mud = rcMud(k), r = rcRng(rcSeed(k, 2)), w = H.map(() => 0), pl = H.map(() => 0), urge = me ? (i, st) => i === 5 && RC_AUTO.smart(st) : undefined;
  for (let n = 0; n < RC_MC; n++) { const o = rcRun(H, mud, r, urge).order; w[o[0]]++; pl[o[0]]++; pl[o[1]]++; }
  const f = (c) => Math.min(80, Math.round((1 + (RC_MC / Math.max(1, c) - 1) * RC_CUT) * 10) / 10);
  const o = { win: w.map(f), place: pl.map(c => Math.max(1.1, f(c))) }; RCO.set(key, o); if (RCO.size > 40) RCO.delete(RCO.keys().next().value); return o;
}
// 真的跑：同一個種子；你下場跑過的那一場照你跑出來的名次（me.o）；測試塞了名次表（只在鎮西、只拿六匹的名次表）就把跑出來的軌跡照名次重新分給各匹
const RCT = new Map();   // 跑過的軌跡（給畫面；不存檔）
function rcResult(k) {
  if (RCT.has(k)) return RCT.get(k);
  const me = rcMine(k), F0 = window.BOXI_FIX, st = rcRun(rcHs(k), rcMud(k), rcRng(rcSeed(k, 3)));
  const fix = me && me.o ? me.o.slice() : mapId() === 'zhenxi' && F0 && Array.isArray(F0[0]) && F0[0].length === 6 ? bxFix() : null;
  if (fix) { const tr = st.tr.map(row => row.slice()), fin = st.fin.slice(); fix.forEach((hi, place) => { const from = st.order[place]; st.tr.forEach((row, t) => { row[hi] = tr[t][from]; }); st.fin[hi] = fin[from]; }); st.order = fix.slice(); }
  RCT.set(k, st); if (RCT.size > 12) RCT.delete(RCT.keys().next().value); return st;
}

/* ---------- 存檔與結算 ---------- */
function rcS() { const B = bxS(), r = B.race || (B.race = {}); if (r.last === undefined) r.last = -1; if (!r.form) r.form = {}; if (!r.bets) r.bets = []; if (r.rode === undefined) r.rode = -1; if (r.in === undefined) r.in = null; return r; }
// 看著跑的那一場：結果先不寫進訊息列，跑完才寫（RCA.hold／held，rcFlush）
const RC_LOG = (s, k) => { s = s.length > 70 ? s.slice(0, 69) + '…' : s; if (RCA.hold === k) RCA.held.push(s); else log(s, 'sys'); };
function rcFlush() { if (RCA.pay) { P.gold = bxR2(P.gold + RCA.pay); RCA.pay = 0; RCA.net0 = undefined; UI.refresh(); } if (RCA.hold === undefined || RCA.hold < 0) return; const L = RCA.held; RCA.hold = -1; RCA.held = []; for (const s of L) log(s, 'sys'); }
function rcResolve(k, quiet) {
  const R = rcS(), mine = R.bets.filter(b => b.k === k); R.bets = R.bets.filter(b => b.k !== k);
  const no = `${RC_T[k % 4]} 點那一場`, me = rcMine(k);
  if (me && !me.done) {   // 報了沒上場：下雪停賽退報名費，不然算棄權
    me.x = 1; const snow = rcSnow(k); if (snow) P.gold = bxR2(P.gold + RC_FEE); else boxiRec('zx_race', 'ride', RC_FEE, 0);
    if (!quiet) RC_LOG(snow ? `跑馬場下雪停賽，${me.n}的報名費退回來了。` : `${no}開跑時你不在場，${me.n}算棄權，報名費不退。`, k);
  }
  if (rcSnow(k)) { for (const b of mine) P.gold = bxR2(P.gold + b.bet); if (mine.length && !quiet) RC_LOG(`跑馬場下雪停賽，${no}押的 ${mine.reduce((a, b) => a + b.bet, 0)} 兩退回來了。`, k); return; }
  const F = rcField(k), H = rcHs(k), o = rcResult(k).order;
  o.forEach((hi, place) => { if (H[hi].i < 0) return; const f = R.form[F[hi]] || (R.form[F[hi]] = []); f.push(place + 1); if (f.length > 5) f.shift(); });
  for (const b of mine) {
    const hit = b.t === 'win' ? o[0] === b.h : o[0] === b.h || o[1] === b.h, ret = hit ? bxR2(b.bet * b.o) : 0;
    P.gold = bxR2(P.gold + ret);
    if (!quiet) RC_LOG(`${no}：頭馬${H[o[0]].n}。你押${H[b.h].n}${b.t === 'win' ? '獨贏' : '位置'}，${hit ? `中了，領 ${ret} 兩` : '沒中'}。`, k);
    boxiRec('zx_race', 'race', b.bet, ret, (t) => RC_LOG(t, k));
  }
}
// 每一步（boxi.js boxiTick）：過了開跑時刻的場次照順序結算；第一次（或隔了很多天）只補最近十二場的名次，不寫訊息
function raceSync() {
  if (!S || !S.t) return; const R = rcS(), now = rcKeyNext(S.t) - 1;
  if (R.last < now - 12) R.last = now - 12;
  while (R.last < now) { const k = ++R.last; if (k >= 0) rcResolve(k, k < now - 3); }
  if (mapId() === 'zhenxi') { const v = bxOpenAt(BX.S.zx_race) ? 1 : 0; for (let y = RC_STAND[1]; y <= RC_STAND[2]; y++) { const k = K(RC_STAND[0], y); if (OB[k] === O.BX_STAND) OVAR[k] = v && y % 3 ? 1 : 0; } }
}

/* ---------- 跑馬場（鎮西東郊北邊 x91–111、y0–25 那片荒地） ---------- */
const RC_C = [102, 12], RC_OUT = [8.2, 9.3], RC_IN = [4.4, 5.4];
const RC_STAND = [91, 6, 18], RC_BOOTH = [93, 23], RC_STABLES = [[99, 24], [103, 24], [107, 24]], RC_GAP = [101, 102, 103], RC_SLOT = [91, 23];
const rcIn = (x, y, r) => ((x - RC_C[0]) / r[0]) ** 2 + ((y - RC_C[1]) / r[1]) ** 2 <= 1;
const rcTrack = (x, y) => rcIn(x, y, RC_OUT) && !rcIn(x, y, RC_IN);
function rcBuild() {
  for (let y = 0; y <= 25; y++) for (let x = 91; x <= 111; x++) { const k = K(x, y); if (OB[k] && ZN[k] < 0) { OB[k] = 0; delete OVAR[k]; } }
  const rail = [];
  for (let y = 0; y <= 23; y++) for (let x = 91; x <= 111; x++) {
    const k = K(x, y), nb = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]].some(([dx, dy]) => rcTrack(x + dx, y + dy));
    if (rcTrack(x, y)) GR[k] = G.TAMP; else if (rcIn(x, y, RC_IN)) GR[k] = G.GRASS;   // 內場是草地
    if (rcTrack(x, y)) continue;
    if (nb && !(y > RC_C[1] && RC_GAP.includes(x) && !rcIn(x, y, RC_IN))) rail.push([x, y]);
  }
  for (const [x, y] of rail) { const k = K(x, y); OB[k] = O.BX_RAIL; OVAR[k] = rail.some(([a, b]) => b === y && Math.abs(a - x) === 1) ? 0 : 1; }
  const gy = Math.max(...rail.filter(([x, y]) => x === RC_C[0] && rcIn(x, y, RC_IN)).map(([, y]) => y)); OB[K(RC_C[0], gy)] = O.BX_GATE; OVAR[K(RC_C[0], gy)] = 0;
  for (let y = RC_STAND[1]; y <= RC_STAND[2]; y++) if (y !== 12) { OB[K(RC_STAND[0], y)] = O.BX_STAND; OVAR[K(RC_STAND[0], y)] = 0; }
  for (const [x, y] of RC_STABLES) { OB[K(x, y)] = O.MT_STABLE; OB[K(x + 1, y)] = O.WIDE; OB[K(x + 2, y)] = O.WIDE; }
  OB[K(98, 24)] = O.TROUGH; OB[K(110, 24)] = O.HAY; OVAR[K(110, 24)] = 0;
  OB[K(...RC_BOOTH)] = O.BX_BOOTH; OB[K(RC_BOOTH[0] + 1, RC_BOOTH[1])] = O.WIDE;
  OB[K(...RC_SLOT)] = O.SLOTM; OVAR[K(...RC_SLOT)] = 1;
}
{ const b0 = MAPS.zhenxi.build; MAPS.zhenxi.build = function () { const r = b0.apply(this, arguments); rcBuild(); return r; }; }
MAPS.zhenxi.marks.push(['跑馬場', RC_C[0], RC_C[1]]);
WM.MARKS.push((m) => m === 'zhenxi' ? [{ c: '#e0b050', t: '馬', n: '鎮西城：東口關外的跑馬場，10、12、14、16 點開賽' }] : []);
for (const [id, l] of [['zx_host', '「關外那片荒地圍起來跑馬了。押注的人比看馬的多。」'], ['zx_toll1', '「跑馬場一天四場，散場的時候這道關最擠。」']]) if (DEF[id]) DEF[id].lines = [].concat(DEF[id].lines || [], l);

boxiGame('race', { n: '賽馬', luck: 1, mins: 0, bet: [1, 50], rule: [] });
boxiGame('ride', { n: '跑馬下場', luck: 0, mins: 30, bet: [RC_FEE, RC_FEE], rule: [] });
boxiSite('zx_race', {
  n: '鎮西跑馬場', map: 'zhenxi', at: [RC_BOOTH], games: ['race', 'ride'], hours: [9, 17], bet: [1, 50], cap: 300, big: 80,
  npc: { id: 'zx_rcclerk', n: '押注的錢掌櫃', role: '鎮西跑馬場・押注的棚子', job: 'trader', look: { head: 'hat', hair: '#333', skin: 1, body: 'robe', cloth: '#6a2a24', trim: '#d9b45a', hat: '#2a2622' },
    pos: [RC_BOOTH[0], RC_BOOTH[1] - 1], fx: 0, lines: ['「看準了再押，押了不退。」', '「下雨天看泥腿子，別光看名氣。」', '「下雪停賽，押的照退。」'] }
});
boxiSite('zx_race_slot', { n: '鎮西跑馬場', map: 'zhenxi', at: [RC_SLOT], games: ['slot'], hours: [9, 17], cap: 0, big: 80 });
// 馬夫：白天在馬廄與場邊走動
DEF.zx_groom = { id: 'zx_groom', n: '馬夫小六', role: '鎮西跑馬場・馬夫', job: 'drifter', temper: 'quiet', lvl: 3, look: { head: 'short', hair: '#2a2622', skin: 2, body: 'tunic', cloth: '#6a5a3a', pants: '#3a3430' },
  pos: [100, 25], sched: [[0, 100, 25, 0], [9, 108, 25, 0], [10, 97, 23, 0], [12, 106, 25, 0], [13, 92, 20, 1], [15, 104, 25, 0], [16, 96, 22, 0]],
  lines: ['「馬也看天，雨天有的馬就是不肯放開跑。」', '「近五場看一看，比聽人吹牛準。」', '「別摸，牠咬人。」'] };
AFF_GIFT.zx_groom = GIFT_JOB.drifter;
{ const T0 = boxiTick; boxiTick = function () { T0(); if (!(PANEL && PANEL.draw === rcDraw)) rcFlush(); if (mapId() !== 'zhenxi') return; const e = S.ents.find(x => x.def === 'zx_groom'), on = hour() >= 7 && hour() < 19;
  if (on && !e) { const n = mkNpc(DEF.zx_groom); placeNear(n, 100, 25); S.ents.push(n); } else if (!on && e && !(PANEL && PANEL.e === e)) S.ents.splice(S.ents.indexOf(e), 1); }; }

/* ---------- 押注的棚子：面板 ---------- */
const RCA = { mode: 'card', k: -1, t0: 0, sel: 0, type: 'win', bet: 5, ride: null, msg: '', hold: -1, held: [] };
const rcMeHere = () => !!(S.mount && S.mount.own && (mountRiding() || mountHere()));
function rcRideWhy() {
  if (!S.mount || !S.mount.own) return '要有自己的馬';
  if (typeof zqRaceWhy === 'function' && zqRaceWhy()) return zqRaceWhy();   // 只收馬與野馬（tame.js）
  if (!rcMeHere()) return '馬不在身邊';
  const R = rcS(), k = rcKeyNext(S.t);
  if (R.rode === day()) return '今天跑過了';
  if (Math.floor(rcStart(k) / 1440) > Math.floor(S.t / 1440)) return '今天的四場跑完了';
  if (rcSnow(k)) return '下雪停賽';
  if (R.bets.some(b => b.k === k)) return '這一場你押了注';
  return boxiWhy('zx_race', 'ride', RC_FEE);
}
// 報了還沒跑的那一場（下一場就是它）
const rcPend = () => { const me = rcMine(rcKeyNext(S.t)); return me && !me.done ? me : null; };
function rcStatus(k) {
  const t = rcStart(k), d = t - S.t;
  if (Math.floor(t / 1440) > Math.floor(S.t / 1440)) return '今天的四場跑完了，明天 10 點再來。';
  if (rcSnow(k)) return '下雪，跑馬場今天停賽。';
  const me = rcMine(k);
  return `下一場 ${RC_T[k % 4]} 點開跑，還有${d >= 60 ? ` ${Math.floor(d / 60)} 小時` : ''}${d % 60 ? ` ${d % 60} 分` : ''}${rcMud(k) ? '・下雨，泥地' : ''}${me && !me.done ? `・${me.n}在這一場` : ''}。`;
}
function racePanel() {
  raceSync(); RCA.mode = 'card'; RCA.k = rcKeyNext(S.t); RCA.ride = null;
  casOpenPanel({
    cas: 1, boxi: { s: 'zx_race', g: 'race' }, draw: rcDraw,
    render() {
      const k = rcKeyNext(S.t); if (RCA.mode === 'card') RCA.k = k;   // 畫面上的那一場（RCA.k）可能是剛跑完的；押注照下一場（k）
      const busy = RCA.mode !== 'card' && !RCA.done, riding = busy && RCA.mode === 'ride', kk = busy && RCA.mode === 'race' ? RCA.k : k;   // 還在跑：格子照正在跑的那一場，不先換成下一場
      const F = rcField(kk), H6 = rcHs(kk), od = rcOdds(kk), R = rcS(), h = H6[RCA.sel], pend = !busy && rcPend();
      const w = boxiWhy('zx_race', 'race', RCA.bet), shut = rcSnow(k) || Math.floor(rcStart(k) / 1440) > Math.floor(S.t / 1440), wait = rcStart(k) - S.t;
      const form = (i) => (R.form[i] || []).join(' ') || '沒跑過';
      const horses = cellsHTML(H6.map((x, j) => ({ ic: x.i < 0 ? rcIconURL(-1, j) : rcIconURL(F[j], j), n: `${j + 1} 號・${x.n}${x.i < 0 ? '（你）' : ''}`, tip: x.i < 0 ? `你自己騎・騎術 ${rideLv()}` : `近五場：${form(x.i)}\n${rcMudTxt(x)}`, act: 'sel', arg: j, sel: j === RCA.sel, br: od[RCA.type][j] })), 0);
      const types = cellsHTML([['win', '獨贏', '押的馬跑第一才中'], ['place', '位置', '押的馬跑進前二就中，賠得少']].map(([id, n, tip]) => ({ ic: bxTokURL(n[0]), n, tip, act: 'type', arg: id, sel: RCA.type === id })), 0);
      const chips = cellsHTML([1, 2, 5, 10, 20, 50].map(n => ({ ic: bxChipURL(n), n: `押 ${n} 兩`, act: 'bet', arg: n, sel: n === RCA.bet, br: n, dim: P.gold < n })), 0);
      const mine = R.bets.filter(b => b.k === k).map(b => `${H6[b.h].n}${b.t === 'win' ? '獨贏' : '位置'} ${b.bet} 兩（×${b.o}）`).join('、');
      const rw = rcRideWhy(), first = !bxS().seen.race, waitT = `等${wait >= 60 ? ` ${Math.floor(wait / 60)} 小時` : ''}${wait % 60 ? ` ${wait % 60} 分` : ''}・`;
      const info = h.i < 0 ? `${h.n}（${RC_CLOTHN[RCA.sel]}鞍布）・你自己騎・騎術 ${rideLv()}・這一場你不能押` : `${h.n}（${RC_CLOTHN[RCA.sel]}鞍布）・近五場 ${form(h.i)}・${rcMudTxt(h)}・馬夫：「${rcSay(h)}」`;
      const note = (RCA.done && RCA.msg ? RCA.msg + (RCA.betMsg || '') + ' ' : '') + (w || rcStatus(k) + (pend ? ' 佔 6 號道，開跑前按「上場」，人不在算棄權。' : '') + (mine ? ` 你押了：${mine}。` : ''));
      return { title: `鎮西跑馬場 <small>身上 ${bxR2(P.gold)} 兩・今天這裡 ${bxSign(busy && RCA.net0 !== undefined ? RCA.net0 : bxSt('zx_race').net)} 兩</small>`, cls: 'cas bxp',
        body: `${cvHTML(880, 300)}${first ? '<p class="note">六匹跑一圈。押獨贏（頭馬）或位置（前二）；賠率寫在馬的右下角，押 1 兩中了拿回那麼多。<br>看近五場、馬夫的話、下雨合不合泥地。開跑前都能押，跑完當下結算。<br>純看運氣：贏的部分莊家抽一成五。自己有馬，一天能報名一次：排進下一場，佔 6 號道。</p>' : ''}`
          + (riding ? '' : `<div class="bxrow"><span>押哪匹</span>${horses}</div><p class="note">${esc(info)}</p><div class="bxrow"><span>押法</span>${types}<span style="flex:0 0 12px"></span>${chips}</div>`)   // 自己下場時押注那幾排收起來
          + `<p class="note bxres">${busy ? '……' : esc(note)}</p><div class="row">`
          + optHTML({ act: 'go', label: `押下去・${RCA.bet} 兩`, extra: pend ? '這場有你' : 'Enter', cls: pend ? '' : 'hot', dis: busy || !!w || shut || !!pend })
          + (pend ? optHTML({ act: 'ride', label: `上場・${pend.n}`, extra: `${waitT}R`, cls: 'hot', dis: busy || wait > 240 })
            : optHTML({ act: 'watch', label: '看這場', extra: shut ? '' : `${waitT}W`, dis: busy || shut || wait > 240 || !!boxiWhy('zx_race', 'race') })
            + optHTML({ act: 'ride', label: `報名下場・${RC_FEE} 兩`, extra: rw ? rw.replace(/。$/, '') : `排進 ${RC_T[k % 4]} 點那場・R`, dis: busy || !!rw }))
          + optHTML({ act: 'leave', label: '離開', extra: 'Esc', dis: busy }) + '</div>' };
    },
    on: {
      sel(j) { rcCard(); RCA.sel = +j; }, type(t) { rcCard(); RCA.type = t; }, bet(n) { rcCard(); RCA.bet = +n; },
      go() { rcCard(); raceBet(RCA.sel, RCA.type, RCA.bet); UI.refresh(); },
      watch() { rcCard(); raceWatch(); }, ride() { rcCard(); raceRide(); },
      leave() { if (RCA.mode === 'card' || RCA.done) closePanel(); }
    },
    key(c) {
      if (RCA.mode === 'ride' && !RCA.done) { if (c === 'Space') { RCA.ride.press = performance.now(); return true; } return true; }
      if (RCA.mode !== 'card' && !RCA.done) return true;
      if (RCA.mode !== 'card' && (c === 'Enter' || c === 'Space' || c === 'Escape')) { RCA.mode = 'card'; RCA.msg = ''; renderPanel(); return true; }
      const m = { Enter: 'go', KeyW: 'watch', KeyR: 'ride' }[c]; if (m) { const b = panelEl.querySelector(`[data-act="${m}"]`); if (b && !b.disabled) b.click(); return true; }
      if (c === 'ArrowLeft' || c === 'ArrowRight') { RCA.sel = (RCA.sel + (c === 'ArrowLeft' ? 5 : 1)) % 6; renderPanel(); return true; }
      return false;
    }
  });
}
// 看完一場、跑完一場，按什麼都先回到押注的樣子
function rcCard() { if (RCA.mode !== 'card' && RCA.done) { RCA.mode = 'card'; RCA.msg = ''; } }
// 押一注：回真＝押上了
function raceBet(j, t, bet) {
  const k = rcKeyNext(S.t), w = boxiWhy('zx_race', 'race', bet);
  if (w) { log(w, 'bad'); return false; }
  if (rcSnow(k)) { log('下雪，跑馬場今天停賽。', 'bad'); return false; }
  if (Math.floor(rcStart(k) / 1440) > Math.floor(S.t / 1440)) { log('今天的四場跑完了，明天 10 點再來。', 'bad'); return false; }
  if (!(bet >= 1 && bet <= 50)) return false;
  if (rcMine(k)) { log('這一場你自己下場，不能押。', 'bad'); return false; }
  const o = rcOdds(k)[t][j]; P.gold = bxR2(P.gold - bet); rcS().bets.push({ k, h: j, t, bet, o });
  log(`押了${RC_H[rcField(k)[j]].n}${t === 'win' ? '獨贏' : '位置'} ${bet} 兩（中了拿回 ${bxR2(bet * o)} 兩）。`); save(); return true;
}
// 等到開跑、看這一場：時間走到開跑那一刻，跑完當下結算（raceSync），畫面照軌跡演
function raceWatch() {
  const k = rcKeyNext(S.t), d = rcStart(k) - S.t; if (d > 240 || rcSnow(k)) return false;
  if (rcPend()) { log('這一場你要上場，按「上場」。', 'bad'); return false; }
  rcFlush(); RCA.hold = k; RCA.held = [];
  const g0 = P.gold; RCA.net0 = bxSt('zx_race').net;   // 開跑那一刻（passTime 裡）就結算了，要在等之前記
  if (d > 0) passTime(d, { safe: 1 });
  raceSync(); if (S.over) { rcFlush(); return false; }
  Object.assign(RCA, { mode: 'race', k, t0: performance.now(), done: !casAnimOn() });
  RCA.pay = bxR2(P.gold - g0); P.gold = g0;   // 彩金跑完才進口袋（存檔裡已經算進去）
  const st = rcResult(k), H = rcHs(k);
  RCA.msg = `${RC_T[k % 4]} 點那一場：${st.order.slice(0, 3).map((j, i) => `${['頭馬', '二', '三'][i]}${H[j].n}`).join('、')}。`;
  RCA.betMsg = RCA.held.map(x => x.replace(/^.*?。/, '')).join('');
  if (RCA.done) rcFlush();
  UI.refresh(); return true;
}
// 自己下場：還沒報就報進下一場（扣報名費）；報了就是上場——等到開跑、跑那一場；ACT_FAST 或 BOXI_RIDE 直接照那種催法算完
function raceRide() {
  const pend = rcPend(); if (pend) return rcGo(rcKeyNext(S.t), pend);
  const w = rcRideWhy(); if (w) { log(/。$/.test(w) ? w : `下不了場：${w}。`, 'bad'); return false; }
  const R = rcS(), k = rcKeyNext(S.t); R.rode = day(); R.in = { k, n: S.mount.n }; P.gold = bxR2(P.gold - RC_FEE);
  log(`你把${S.mount.n}報進 ${RC_T[k % 4]} 點那一場，佔 6 號道。開跑前回棚子按「上場」，人不在算棄權。`, 'good'); save(); return true;
}
function rcGo(k, me) {
  if (!rcMeHere()) { log(`${me.n}不在身邊，牽過來才上得了場。`, 'bad'); return false; }
  const d = rcStart(k) - S.t; if (d > 240) { log(`還早，${RC_T[k % 4]} 點才開跑。`, 'bad'); return false; }
  const w2 = 2 * Math.floor((d - 1) / 2); if (w2 > 0) passTime(w2, { safe: 1 });   // 停在開跑前一兩分鐘（passTime 兩分鐘一步）：開跑那一刻 raceSync 就結算，要先跑完
  if (S.over || rcPend() !== me) return false;
  const H = rcHs(k), mud = rcMud(k), rng = rcRng(rcSeed(k, 3));
  const auto = window.BOXI_RIDE || (!casAnimOn() ? 'idle' : null);
  RCA.ride = { H, mud, rng, st: rcNew(H, rng), press: -1e9, auto, last: performance.now(), k };
  Object.assign(RCA, { mode: 'ride', t0: performance.now(), done: false, msg: '' });
  if (auto) { while (!rcDone(RCA.ride.st)) rcStep(RCA.ride.st, H, mud, rng, rcUrge); rcRideEnd(); }
  UI.refresh(); return true;
}
const RC_TICK = 160;   // 毫秒一格（一場六十多格，十秒上下）
const RC_AUTO = { smart: (st) => st.pos[5] > 70, mash: () => true, idle: () => false };
function rcUrge(i, st) { if (i !== 5) return false; const A = RCA.ride; return A.auto ? RC_AUTO[A.auto](st) : performance.now() - A.press < 260; }
function rcRideEnd() {
  const A = RCA.ride, me = rcMine(A.k); A.st.order = rcOrder(A.st); const place = A.st.order.indexOf(5), prize = RC_PRIZE[place];
  if (me) { me.o = A.st.order.slice(); me.done = 1; RCT.set(A.k, A.st); }   // 這一場的名次就是你跑出來的（rcResult）
  P.gold = bxR2(P.gold + prize); boxiRec('zx_race', 'ride', RC_FEE, prize); gainProf('qima', place === 0 ? 10 : 5);
  if (place === 0 && typeof favorAdd === 'function') favorAdd(1, '在跑馬場跑了頭馬', 'zhenxi');
  RCA.done = !casAnimOn() || !!A.auto; A.place = place;
  RCA.msg = `你的馬跑第 ${place + 1}${prize ? `，領 ${prize} 兩` : ''}。`;
  log(`下場跑馬：第 ${place + 1}${prize ? `，領 ${prize} 兩彩金` : '，沒拿到彩金'}。騎術長了（${rideLv()}）。`, place === 0 ? 'good' : '');
  if (S.mount) S.mount.acc = S.mount.acc || 0;
  save();
}

/* ---------- 畫：看台這一面的直道，六條跑道；馬從左跑到右 ---------- */
function rcDraw(g, W, H, now) {
  g.fillStyle = '#5a7a3a'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#3a2a20'; g.fillRect(0, 0, W, 46); for (let i = 0; i < 70; i++) { const x = (i * 53) % W, y = 8 + (i * 17) % 30; g.fillStyle = ['#8a3a34', '#3a5a6a', '#6a6a3a', '#c8a080'][i % 4]; g.fillRect(x, y, 6, 8); g.fillStyle = '#e0b890'; g.fillRect(x + 1, y - 4, 4, 4); }   // 看台上的人
  g.fillStyle = '#eeeee6'; g.fillRect(0, 48, W, 4); g.fillRect(0, H - 22, W, 4);
  const L = 60, X1 = W - 70, lane = (H - 80) / 6;
  g.fillStyle = '#a07848'; g.fillRect(0, 54, W, H - 78); for (let i = 0; i < 160; i++) { g.fillStyle = 'rgba(60,40,20,.25)'; g.fillRect((i * 97) % W, 56 + (i * 31) % (H - 82), 3, 1); }
  let st, H6, names;
  if (RCA.mode === 'ride' && RCA.ride) {
    const A = RCA.ride; st = A.st; H6 = A.H; names = H6.map(h => h.n);
    if (!RCA.done && !A.auto) { while (now - A.last >= RC_TICK && !rcDone(st)) { A.last += RC_TICK; rcStep(st, A.H, A.mud, A.rng, rcUrge); } if (rcDone(st) && A.place === undefined) { rcRideEnd(); RCA.done = true; renderPanel(); } }
  } else { if (RCA.mode === 'race') st = rcResult(RCA.k); H6 = rcHs(RCA.k); names = H6.map(h => h.n); }
  const mud = RCA.mode === 'ride' ? RCA.ride.mud : rcMud(RCA.k); if (mud) { g.fillStyle = 'rgba(60,40,30,.35)'; g.fillRect(0, 54, W, H - 78); }
  // 時間：比賽照軌跡內插；ride 用現在推到的那一格
  let tt = 0; if (st) { if (RCA.mode === 'race') { tt = casAnimOn() ? (now - RCA.t0) / RC_TICK : 1e9; if (tt >= st.tr.length - 1 + 6 && !RCA.done) { RCA.done = true; rcFlush(); renderPanel(); } } else tt = st.tr.length - 1 + (RCA.done ? 0 : Math.min(1, (now - RCA.ride.last) / RC_TICK)); }
  g.fillStyle = '#efe6cf'; g.fillRect(X1, 52, 3, H - 74); g.fillStyle = '#c8302a'; g.fillRect(X1 - 2, 52, 7, 6);   // 終點
  const posAt = (i) => { if (!st) return 0; const a = Math.min(st.tr.length - 1, Math.floor(tt)), b = Math.min(st.tr.length - 1, a + 1), u = Math.min(1, tt - a); return Math.min(RC_D + 4, st.tr[a][i] + (st.tr[b][i] - st.tr[a][i]) * u); };
  H6.forEach((h, i) => {
    const y = 58 + i * lane, p = posAt(i), x = L + (X1 - L) * p / RC_D, run = st && p < RC_D + 3 && p > 0, f = run ? Math.floor(now / 110) % 2 : 0;
    g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(0, y + lane - 1, W, 1);
    const im = h.i < 0 ? bxHorse(MT_C.b, MT_C.mane, RC_CLOTH[5], f) : bxHorse(h.coat, h.mane, RC_CLOTH[i], f);
    g.save(); g.translate(x + 30, y + 2); g.scale(-1.5, 1.5); g.drawImage(im, 0, 0); g.restore();
    ctext(g, `${i + 1}`, 14, y + lane / 2, { b: 1, sz: 13, c: RC_CLOTH[i] === '#2a2a30' ? '#efe6cf' : RC_CLOTH[i] });
    const pl = st && st.fin[i] <= tt ? rcOrder(st).indexOf(i) + 1 : 0;
    ctext(g, pl ? `第 ${pl}` : names[i], pl ? x - 30 : x + 36, y + lane / 2, { sz: pl ? 14 : 12, b: !!pl, c: pl === 1 ? '#f2d27a' : h.i < 0 ? '#f2b441' : '#efe6cf', al: pl ? 'right' : 'left' });
  });
  if (RCA.mode === 'ride' && RCA.ride) { const e = Math.max(0, RCA.ride.st.e[5]) / RC_E(RC_ME); g.fillStyle = '#0d0a08'; g.fillRect(W - 230, 14, 210, 18); g.fillStyle = e > 0.25 ? '#8fd07f' : '#ee6a5c'; g.fillRect(W - 228, 16, 206 * e, 14); ctext(g, '馬力', W - 262, 23, { sz: 13, b: 1 }); if (!RCA.done) ctext(g, '按住空白鍵催馬，留力到最後', 20, 24, { sz: 14, b: 1, c: '#f2d27a' }); }
  if (RCA.done && RCA.msg) { g.fillStyle = 'rgba(10,6,4,.8)'; g.fillRect(W / 2 - 260, H / 2 - 22, 520, 44); ctext(g, RCA.msg, W / 2, H / 2, { al: 'center', b: 1, sz: 16, c: '#f2d27a' }); }
  else if (RCA.mode === 'card') ctext(g, rcStatus(RCA.k), 20, 24, { sz: 14, b: 1, c: '#f2d27a' });
}
// 押哪匹的小圖：馬的側身（朝右）加號碼
function rcIconURL(hi, j) {   // hi −1＝你的馬
  return bxURL(`rh${hi}_${j}`, 32, 32, (g) => { g.save(); g.translate(28, 6); g.scale(-1, 1); g.drawImage(hi < 0 ? bxHorse(MT_C.b, MT_C.mane, RC_CLOTH[j], 0) : bxHorse(RC_H[hi].coat, RC_H[hi].mane, RC_CLOTH[j], 0), 0, 0); g.restore(); bxText(g, String(j + 1), 6, 7, 11, RC_CLOTH[j] === '#2a2a30' ? '#efe6cf' : RC_CLOTH[j]); });
}
// 撞押注的棚子開這個面板（不是共用面板：賽馬是先押、到點才跑）
Object.assign(ODEF[O.BX_BOOTH], { use() { const w = boxiWhy('zx_race', 'race'); if (w) return log(w, 'bad'); racePanel(); }, hint() { const w = boxiWhy('zx_race', 'race'); return { how: '撞上去', act: '押賽馬', t: '押 1–50 兩', st: w ? w.replace(/[。：].*$/, '') : rcStatus(rcKeyNext(S.t)).replace(/。$/, ''), off: !!w }; } });
for (const o of [O.BX_STAND, O.BX_GATE, O.BX_RAIL]) ODEF[o].hint = () => null;
