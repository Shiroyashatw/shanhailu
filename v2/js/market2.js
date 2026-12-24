'use strict';
/* V2-8V 市集第二輪：趕集日、夜市、自己擺攤、出錢修市集、攤前讓路。接在 market.js 後面（xamWant、xamStock、xamDayTier 都用包的），畫在 art_market2.js。
 * 趕集日照「旬裡第幾天」定死（XV_DAY），當天早上七點天氣太差就往後順延，最多兩天。
 * 存檔 S.xv（用到才建）：fix[鎮]＝[棚, 路, 燈] 各 0–3 級、d[鎮]＝最近一次說過趕集的日子、st＝你租著的那一攤（最多一攤；貨在 S.cont 那一格，收攤就清掉）。 */
const xvS = () => S.xv || (S.xv = { fix: {}, d: {} });
const xvFix = (town) => (S.xv && S.xv.fix[town]) || [0, 0, 0];
const xvHere = () => { const T = S && S.ents && townHere(); return T && T.market && XAM_TOWN[T.id] ? T : null; };
let XV_V = 0;   // 捐了、租了、收了就加一：畫面與同步重算

/* ---------- 趕集日 ---------- */
const XV_DAY = { huiyao: [5], duyin: [4, 9], zhenxi: [3, 8], zhenbei: [2, 7], zhendong: [1, 6], zhennan: [0] };   // 日數的個位數；六個鎮一天一個，不撞
const XV_GOODS = { huiyao: ['r_dsx_shenzhou', 'qq2_wine'], duyin: ['r_hwx_glj', 'nsb_huadeng'], zhenxi: ['klx_danmu', 'fsg_silk'], zhenbei: ['r_klx_mijian', 'r_nsa_yangeng'], zhendong: ['sw3_cake', 'lrx_xuegao'], zhennan: ['r_klx_mijian', 'fsg_silk'] };   // 這個鎮平常買不到的，只在趕集日跟著外地客商來
const xvBad = (town, d) => /downpour|blizzard|heavyfog/.test(SHL_TIME.weatherHere((d - 1) * 1440 + 420, MAPS[xamMap(town)].wx || '-'));
const xvSet = (town, d) => d > 0 && XV_DAY[town].includes(d % 10);
function xvFrom(town, d) {   // d 這天辦的是哪一天的集（順延來的也算）；不是趕集日回 0
  for (let k = 0; k < 3; k++) { if (xvSet(town, d - k)) return d - k; if (!xvBad(town, d - k - 1)) return 0; } return 0;
}
const xvFair = (town, d = day()) => !!XV_DAY[town] && !!xvFrom(town, d) && !xvBad(town, d);
function xvNext(town) {   // 下次趕集是第幾天（今天還沒散就是今天）
  const d = day(); if (xvFair(town) && hour() < XAM_HOURS[1]) return d;
  if (xvFrom(town, d) && xvBad(town, d) && xvFrom(town, d + 1)) return d + 1;
  for (let k = 1; ; k++) if (xvSet(town, d + k)) return d + k;
}
const xvWhen = (town) => { const n = xvNext(town) - day(); return n === 0 ? '今天趕集' : n === 1 ? '明天趕集' : `第 ${day() + n} 天趕集（再 ${n} 天）`; };
{ const T0 = xamDayTier; xamDayTier = function (town, tier) { return Math.min(4, T0(town, tier) + (xvFair(town) ? 1 : 0)); }; }
// 只有趕集日才有的貨：放進外地客商的箱籠，標價照他的算法；一天補一次
{ const S0 = xamStock; xamStock = function (sh, slotted) {
  const X = xamS(), was = X.sd[sh] === day() && S.shops[sh], m = /^xam_(.+)_h3$/.exec(sh), ids = m ? XV_GOODS[m[1]] : [];
  for (const id of ids) if (!SHOPS[sh].stock.some(q => q[0] === id)) SHOPS[sh].stock.push([id, 3, Math.max(xamPrice(m[1], id), ITEMS[id].v * 2), 1]);
  S0(sh, slotted); if (!was && m && xvFair(m[1])) S.shops[sh].unshift(...ids.map(id => ({ id, n: 3 })));
}; }
// 時鐘旁：在有市集的鎮，今天、明天趕集就寫出來
{ const L0 = festLabel; festLabel = function () {
  const T = xvHere(), n = T ? xvNext(T.id) - day() : 9; return L0() + (n < 2 ? `<b class="fest${n ? ' soon' : ''}"${tipAt('xvfair')}>・${n ? '明天' : ''}趕集</b>` : '');
}; }
TIPS.xvfair = () => { const T = xvHere(); return T ? { t: '趕集', what: '攤位多開一級，外地客商一定來，帶著平常沒有的貨。', now: xvWhen(T.id) + '。', left: '', fix: '傍晚七點散集，天氣太差就改到隔天。' } : null; };

/* ---------- 夜市：逛的人換一批 ---------- */
const XV_W0 = XAM_WALK.length;
XAM_WALK.push(
  ['收工的', { head: 'band', hat: '#b0603a', skin: 2, body: 'vest', cloth: '#6a7a8a', dirty: 1 }, ['累了一天，就等這一口。', '腳痠，先坐下來吃。']],
  ['看熱鬧的', { head: 'short', skin: 1, body: 'tunic', cloth: '#c86a5a' }, ['夜裡的燈比白天好看。', '哪邊人多往哪邊去。']],
  ['宵夜客', { head: 'cap', skin: 1, body: 'silk', cloth: '#5a7a6a' }, ['晚飯沒吃飽，再添一碗。', '夜裡這碗湯最香。']],
  ['提燈的姑娘', { head: 'bun', skin: 0, body: 'dress', cloth: '#d8a05a', hand: 'lantern' }, ['跟姊妹約在燈底下。', '這串燈真亮。']],
  ['散步老爺子', { head: 'beard', hair: '#e0dcd4', skin: 1, body: 'robe', cloth: '#5a6a8a', trim: '#c8a860', hand: 'cane' }, ['飯後走一圈，睡得好。', '年紀大了，吃不動烤的。']],
  ['換班的', { head: 'kerchief', hat: '#3a5a6a', skin: 2, body: 'short', cloth: '#a8683f' }, ['白天沒空，夜裡才逛得成。', '再晚就只剩湯底了。']],
  ['繡娘', { head: 'braid', skin: 0, body: 'skirt', cloth: '#7a9ab8', pants: '#5a4a6a' }, ['眼睛花了，出來透口氣。', '燈籠的花樣，我記下來。']],
  ['聽曲的', { head: 'topknot', skin: 1, body: 'gown', cloth: '#8a5a7a', hand: 'fan' }, ['散了場，肚子才曉得餓。', '夜風涼，烤串熱，正好。']],
  ['趕路的', { head: 'douli', skin: 2, body: 'cloak', cloth: '#6a5a4a', trim: '#a88a5a', hand: 'lantern' }, ['遠遠看見燈，就走過來了。', '吃飽了再趕路。']]
);
{ const W0 = xamWant; xamWant = function (town, M, tier) {
  let out = W0(town, M, tier); const isW = (w) => /_w\d+$/.test(w[0].id), n = out.filter(w => isW(w) && !w[0].id.endsWith('_w14')).length, at = (i) => M.spots[(i * 7 + day()) % M.spots.length];
  if (!n) return out;
  if (hour() >= XAM_HOURS[1]) {
    out = out.filter(w => !isW(w)); const N = XAM_WALK.length - XV_W0, m = Math.min(N, Math.max(2, Math.round(XAM_NW[tier] * xamWx() * .75)));
    for (let i = 0; i < m; i++) out.push([xamWalkDef(town, XV_W0 + (i + day()) % N), ...at(i)]);
  } else if (xvFair(town)) {
    for (let i = n; i < Math.min(14, Math.round(n * 1.3) + 1); i++) out.push([xamWalkDef(town, (i + day()) % 14), ...at(i)]);
    const D = xamHawkDef(town, 3); if (!xamOut(D.id) && !out.some(w => w[0] === D)) out.push([D, ...M.spots[0]]);
  }
  return out;
}; }
// 夜裡開著的攤（索引）
const xvNightOn = (T) => (hour() >= XAM_HOURS[1] ? (T.market.night || []).filter(i => { const o = OB[K(T.market.slots[i][0], T.market.slots[i][1])]; return xamMine(o) && o !== O.XAM_RACK; }) : []);

/* ---------- 出錢修市集 ---------- */
const XV_FIX = [
  { n: '修棚', c: [40, 120, 300], s: ['攤子的棚換了新花邊。', '棚頂掛起了小彩旗。', '棚子鑲了金邊，老遠就看得到。'] },
  { n: '鋪路', c: [60, 160, 360], s: ['攤子前面鋪了石板。', '石板一路鋪到了市集口。', '整個市集都鋪上了石板。'] },
  { n: '添燈', c: [30, 90, 240], s: ['市集立起了第一根燈柱。', '又添了一根燈柱。', '第三根燈柱也亮了。'] }];
const XV_PUSH = [.5, 1, 1.5];   // 一、二、三級各推多少繁榮；跟買賣、委託共用一天的上限 XAM_CAP
// 告示牌、三根燈柱的位置：不佔攤位的五格、不佔逛街點、放滿了也走得通（tests/market2.js 量過）
const XV_AT = {
  huiyao: { b: [62, 46], l: [[61, 53], [70, 46], [60, 44]] }, duyin: { b: [37, 8], l: [[30, 9], [41, 13], [33, 17]] }, zhenxi: { b: [12, 37], l: [[9, 29], [11, 34], [10, 48]] },
  zhenbei: { b: [83, 21], l: [[92, 21], [84, 19], [83, 31]] }, zhendong: { b: [89, 14], l: [[82, 9], [94, 10], [87, 13]] }, zhennan: { b: [87, 14], l: [[97, 14], [86, 17], [84, 20]] } };
function xvGive(town, j) {
  const f = xvFix(town).slice(), F = XV_FIX[j], lv = f[j], c = F.c[lv]; if (lv >= 3) return;
  if (P.gold < c) return log(`銀兩不夠，${F.n}要 ${c} 兩。`, 'bad');
  P.gold -= c; f[j]++; xvS().fix[town] = f; xamPush(town, XV_PUSH[lv]); XV_V++; log(`你捐了 ${c} 兩。${F.s[lv]}`, 'good'); npcSync(); UI.refresh();
}
ODEF[O.XV_BOARD].use = () => {
  const T = xvHere(); if (!T) return; const f = xvFix(T.id);
  UI.choice('市集告示牌', `${xvWhen(T.id)}。${f.every(l => l >= 3) ? '市集樣樣都修好了。' : '修市集，歡迎捐助：'}`, XV_FIX.map((F, j) => [`${F.n} ${'●'.repeat(f[j])}${'○'.repeat(3 - f[j])}・${F.c[f[j]]} 兩`, f[j] < 3 && (() => xvGive(T.id, j))]));
};
ODEF[O.XV_BOARD].hint = () => { const T = xvHere(); return { how: '撞上去', act: '看告示', t: T ? `${xvWhen(T.id)}・捐修` : '', st: '', off: false, need: '' }; };
const XV_HI = ['多虧你修棚，下雨也不怕了。', '地鋪平了，推車省力多了。', '燈是你添的吧？夜裡亮堂多了。'];
{ const G0 = greetLine; greetLine = function (e) {
  const T = e && e.xam && e.xam.i !== undefined && !P.wanted && xvHere(), f = T ? xvFix(T.id) : [0], top = Math.max(...f); if (!top) return G0(e);
  return f.every(l => l >= 3) ? '貴客來了！挑好的拿，這市集有你一份。' : XV_HI[f.map((l, j) => [l, j]).filter(q => q[0] === top)[(e.xam.i + day()) % f.filter(l => l === top).length][1]];
}; }

/* ---------- 自己擺攤 ---------- */
const XV_RENT = [0, 4, 6, 9, 14];   // 四級市況的一天攤租
const XV_ASK = [['便宜賣', .8, .2], ['照行情', 1, 0], ['賣貴些', 1.25, -.25]];   // 開價：售價倍率、成交機會加減
const xvMine = () => { const s = S && S.xv && S.xv.st; return s && s.m === mapId() ? s : null; };
const xvRent = (T) => XV_RENT[xamDayTier(T.id, xaTier(T.id))];
const xvEnd = (T, i) => ((day() - 1) * 24 + (xaTier(T.id) >= 3 && (T.market.night || []).includes(i) ? XAM_NIGHT : XAM_HOURS[1])) * 60;
const xvOn = (s) => !P._away && mdist(P, { x: s.x, y: s.y - 1 }) <= 1 && P.y < s.y;   // 人在攤子後面（或旁邊一格）
const xvGoods = (s) => ((S.cont[K(s.x, s.y)] || {}).items || []).filter(xvOk);
const xvOk = (it) => { const I = ITEMS[it.id]; return !!I && I.t !== 'quest' && I.t !== 'gold' && !it.st && !it.u && !CONTRA.includes(it.id); };   // 贓物、違禁、任務的東西沒人買
const xvSellers = (id) => S.ents.filter(e => { const sh = !e.dead && shopOf(e); return sh && SHOPS[sh] && listPrice(sh, id) !== null; });
function xvPrice(town, it, ask) {
  const eq = SHL_DATA.BASES[it.id], v0 = (!eq && (SHL_DATA.PRICES[town] || {})[it.id]) || ITEMS[it.id].v;
  let v = Math.floor(v0 * gradeMult(it) * (eq ? .6 : 1) * priceBonus() * seasonMult(it.id) * XV_ASK[ask][1]);
  if (gradeOf(it) === baseGrade(it.id)) for (const e of xvSellers(it.id)) v = Math.min(v, Math.floor(buyPrice(e, it.id) * .9));   // 街上也有賣的：不能比店裡便宜買、這裡貴賣
  return Math.max(1, v);
}
// 一個客人看了一樣貨，買的機會
function xvChance(town, it, ask) {
  const lack = (((SHL_DATA.PRICES[town] || {})[it.id] || ITEMS[it.id].v) / Math.max(1, ITEMS[it.id].v) - 1) * .5;
  return clamp(.4 + clamp(lack, -.2, .3) + (xvSellers(it.id).length ? -.1 : .15) + XV_ASK[ask][2] + (priceBonus() - 1) * .5 + (xvFair(town) ? .1 : 0) - (xvPrice(town, it, ask) > 80 ? .2 : 0), .05, .95);
}
function xvRentGo(T, i) {
  const [x, y] = T.market.slots[i], k = K(x, y), fee = xvRent(T), end = xvEnd(T, i);
  if (P.gold < fee) return log(`銀兩不夠，攤租要 ${fee} 兩。`, 'bad');
  actRing(10, '搭棚子', () => {
    if (OB[k] !== O.XAM_RACK || P.gold < fee) return log('這個位子剛被人佔了。');
    P.gold -= fee; xvS().st = { m: mapId(), t: T.id, i, x, y, end, fee, ask: 1, sold: 0, got: 0, nx: 0 }; XV_V++;
    S.cont[k] = { items: [], lock: 0, lock0: 0, z: -1, free: 0, holy: 0, evid: 0 };
    const e = entAt(x, y - 1); if (e && e !== P) placeNear(e, x, y + 1);
    if (!entAt(x, y - 1)) moveEnt(P, x, y - 1);
    npcSync(); passTime(10); log(`你租下一個攤位，擺到${end % 1440 === 1140 ? '傍晚七點' : '夜裡十一點'}。撞攤子擺貨。`, 'good');
  });
}
const xvRackAt = (x, y) => { const T = xvHere(), i = T ? T.market.slots.findIndex(s => s[0] === x && s[1] === y) : -1; return i < 0 ? null : { T, i }; };
function xvRentWhy(T, i) {
  const s = S.xv && S.xv.st; if (s) return s.m === mapId() ? '你已經有一攤了' : `你在${(MAPS[s.m].town || {}).name || '別處'}還有一攤沒收`;
  if (P.wanted) return '官府在找你，沒人敢租給你';
  return hour() < XAM_HOURS[0] ? '早上七點才開市' : S.t > xvEnd(T, i) - 120 ? '快收市了，明早再來' : '';
}
ODEF[O.XAM_RACK].use = (x, y) => {
  const r = xvRackAt(x, y); if (!r) return log(xamWhy()); const no = xvRentWhy(r.T, r.i); if (no) return log(`空攤位。${no}。`);
  UI.choice('空攤位', `攤租 ${xvRent(r.T)} 兩，擺到${xvEnd(r.T, r.i) % 1440 === 1140 ? '傍晚七點' : '夜裡十一點'}。人在攤上才賣得掉。`, [['租下來擺攤', () => xvRentGo(r.T, r.i)]]);
};
ODEF[O.XAM_RACK].hint = (k, x, y) => { const r = xvRackAt(x, y), no = r ? xvRentWhy(r.T, r.i) : '沒人擺攤'; return { how: '撞上去', act: no ? '看看' : '租攤位', t: no ? '' : xvRent(r.T) + ' 兩', st: no, off: false, need: '' }; };
let XV_PAN = null;
function xvWatch(mins) {   // 顧攤：貨賣完、收攤、有事就停
  const s = xvMine(); if (!s) return; mins = Math.min(mins, s.end - S.t);
  actRing(mins, '顧攤', () => { for (let t = 0; t < mins && xvMine() === s && xvOn(s) && xvGoods(s).length; t += 10) if (!passTime(Math.min(10, mins - t))) break; });
}
function xvMenu(x, y, k) {
  const s = xvMine(); if (!s) return; const g = xvGoods(s), n = g.reduce((a, i) => a + i.n, 0), on = xvOn(s);
  const go = n && on;
  UI.choice('你的攤子', `${n ? `攤上 ${n} 件，賣了 ${s.sold} 件、${s.got} 兩。` : '攤上還沒有能賣的貨。'}${n && !on ? '站到攤子後面才有人買。' : ''}`, [
    ['擺貨', () => { UI.container(k); XV_PAN = PANEL; }],
    [`開價：${XV_ASK[s.ask][0]}`, () => { s.ask = (s.ask + 1) % 3; xvMenu(x, y, k); }],
    ['顧攤一小時', go && (() => xvWatch(60))], ['顧到收攤', go && s.end - S.t > 60 && (() => xvWatch(s.end - S.t))],
    ['收攤', () => xvClose()]]);
}
ODEF[O.XV_MY].use = xvMenu;
ODEF[O.XV_MY].hint = () => { const s = xvMine(); return { how: '撞上去', act: '擺貨、顧攤', t: s ? `賣了 ${s.sold} 件` : '', st: s && !xvOn(s) ? '你不在攤子後面' : '', off: false, need: '' }; };
function xvClose() {
  const s = xvMine(); if (!s) return; const k = K(s.x, s.y), items = (S.cont[k] || {}).items || [], left = items.reduce((a, i) => a + i.n, 0);
  const f = [[s.x, s.y + 1], [s.x + 1, s.y + 1]].find(([x, y]) => passable(x, y) && !entAt(x, y));
  if (P.y < s.y && mdist(P, { x: s.x, y: s.y - 1 }) <= 1 && f && !findPath(P, P.x, P.y, f[0], f[1], 6000)) moveEnt(P, f[0], f[1]);   // 有的攤子後面四面不通：收了攤把人帶到攤前
  delete S.xv.st; delete S.cont[k]; for (const it of items) addItem(it.id, it.n, it.st || 0, it.q, it.lk, ixOf(it));
  if (OB[k] === O.XV_MY) { OB[k] = O.XAM_RACK; OVAR[k] = XAM_TOWNS.indexOf(s.t); miniPaint(k); }
  if (PANEL && PANEL === XV_PAN) closePanel(); XV_PAN = null; XV_V++; XAM_K = {};
  const net = s.got - s.fee, t = s.sold ? `賣出 ${s.sold} 件，進帳 ${s.got} 兩，扣掉攤租${net < 0 ? '賠' : '賺'} ${Math.abs(net)} 兩。` : `一件也沒賣出去，賠了攤租 ${s.fee} 兩。`;
  log('收攤了：' + t + (left ? `剩下 ${left} 件收回背包。` : ''), net >= 0 ? 'good' : 'sys');
  UI.refresh();
}
function xvSale(s, e) {   // 客人到了攤前：挑一樣看，買不買
  const g = xvGoods(s); if (!g.length) return; const it = pick(g), p = xvPrice(s.t, it, s.ask);
  if (rnd() >= xvChance(s.t, it, s.ask)) return UI.emote(e, s.ask === 2 ? '太貴了，下回吧。' : xvSellers(it.id).length ? '街上也有賣，我再比比。' : '嗯……再看看。');
  const n = Math.min(it.n, p < 15 && rnd() < .35 ? 2 : 1), c = S.cont[K(s.x, s.y)];
  it.n -= n; if (it.n <= 0) c.items.splice(c.items.indexOf(it), 1);
  P.gold += p * n; s.sold += n; s.got += p * n; gainYi(p * n); xamPush(s.t, p * n / 100 * XAM_TRADE);
  UI.emote(e, pick(['這個我要了。', '正缺這個！', '包起來。'])); log(`${DEF[e.def].role}買走${itemName(it)}${n > 1 ? ' ×' + n : ''}，${p * n} 兩。`, 'bg');
  if (!xvGoods(s).length) log('攤上的貨賣光了。', 'good');
}
const xvAdult = (e) => e.k === 'npc' && e.xam && DEF[e.def].twd && !isKid(e);
function xvTick() {   // 每兩分鐘：隔一陣有個逛街的人往你攤上走
  const s = xvMine(); if (!s) return; if (S.t >= s.end) return xvClose();
  if (S.t < s.nx || !xvOn(s) || !xvGoods(s).length) return;
  s.nx = S.t + 6 + Math.floor(rnd() * 8); if (S.ents.filter(e => e.xvB).length > (xvFair(s.t) ? 2 : 1)) return;
  const L = S.ents.filter(e => xvAdult(e) && !e.dead && !e.down && !e.follow && !e.xam.bye && e.st === 'n' && !e.xvB && !(e.xvN > S.t) && mdist(e, s) <= 18).sort((a, b) => mdist(a, s) - mdist(b, s));
  if (L.length) L[Math.floor(rnd() * Math.min(3, L.length))].xvB = S.t + 50;
}

/* ---------- 攤前那兩格不佔 ---------- */
const XV_FR = new WeakMap();
// 鋪子門口那一圈也算（逛街的人站在門前，撞他只會開對話，玩家進出那間鋪子就被堵住）。第一次用到時照當下這張圖的門算一次
const xvFronts = (M) => {
  let f = XV_FR.get(M); if (f) return f;
  XV_FR.set(M, f = new Set(M.slots.flatMap(([x, y]) => [K(x, y + 1), K(x + 1, y + 1)])));
  for (let y = M.rect[1] - 2; y <= M.rect[3] + 2; y++) for (let x = M.rect[0] - 2; x <= M.rect[2] + 2; x++) if (inb(x, y) && OB[K(x, y)] === O.DOOR) for (const [dx, dy] of DIRS) if (inb(x + dx, y + dy)) f.add(K(x + dx, y + dy));
  return f;
};
const xvStroll = (e) => e.k === 'npc' && !e.dead && e.st === 'n' && !e.down && !e.follow && !isHostile(e) && !!(DEF[e.def].twd || DEF[e.def].xamw || (e.xam && e.xam.i === undefined));
// 讓開以後就站在新位置（不然下一步又走回原本那一格，在門口來回）
function xvPut(e, x, y) { moveEnt(e, x, y); e._path = null; if (e.xam && e.xam.i === undefined) DEF[e.def].sched = [[0, x, y, 1]]; }
function xvAside(e, F) {   // 讓到最近一格不是攤前的空位（四步內，人縫裡也鑽得過）；都沒有才讓到隔壁那格攤前
  const seen = new Set([K(e.x, e.y)]), Q = [[e.x, e.y, 0]]; let alt = null;
  for (let i = 0; i < Q.length; i++) for (const [dx, dy] of DIRS) {
    const x = Q[i][0] + dx, y = Q[i][1] + dy, k = K(x, y); if (!inb(x, y) || seen.has(k) || !passable(x, y) || OB[k] === O.DOOR || Q[i][2] > 3) continue; seen.add(k); Q.push([x, y, Q[i][2] + 1]);
    if (entAt(x, y) || (P.x === x && P.y === y)) continue; if (F.has(k)) { alt = alt || [x, y]; continue; }
    xvPut(e, x, y); return true;
  }
  if (alt) xvPut(e, alt[0], alt[1]); return !!alt;
}
// 每兩分鐘看一次（那一輪人都走完了才看，不會剛讓開又被擠回來）：跟上次站在同一格攤前的，讓開
function xvClear() {
  const T = xvHere(), F = T && xvFronts(T.market); if (!T) return;
  for (const e of S.ents) if (F.has(K(e.x, e.y)) && xvStroll(e)) { const k = K(e.x, e.y); if (e.xvK === k && !e.xvB) { xvAside(e, F); e.xvK = -1; } else e.xvK = k; } else if (e.xvK >= 0) e.xvK = -1;
}
{ const M0 = mapTick; mapTick = function (o) { M0(o); xvClear(); xvTick(); }; }
{ const N0 = npcTurn; npcTurn = function (e) {
  if (e.xvB) {   // 往你的攤上走
    const s = xvMine();
    if (!s || S.t > e.xvB || e.xam.bye || e.st !== 'n') e.xvB = 0;
    else {
      const at = [s.x, s.x + 1].find(x => (e.x === x && e.y === s.y + 1) || (!entAt(x, s.y + 1) && !(P.x === x && P.y === s.y + 1)));
      if (at === undefined) return;
      if (e.x === at && e.y === s.y + 1) { e.xvB = 0; e.xvN = S.t + 90; e.up = 1; if (xvOn(s)) xvSale(s, e); else UI.emote(e, '攤主呢？'); return; }
      stepTo(e, at, s.y + 1); return;
    }
  }
  return N0(e);
}; }
{ const M0 = tryMove; tryMove = function (dx, dy, atk) {
  const T = !atk && !P.stance && !S.over && !S.arrest && xvHere();
  if (T) { const x = P.x + dx, y = P.y + dy; if (inb(x, y) && xvFronts(T.market).has(K(x, y))) { const e = entAt(x, y); if (e && e.xam && xvStroll(e) && !xvAside(e, xvFronts(T.market))) { swapEnt(P, e); endTurn(); return true; } } }
  return M0.apply(this, arguments);
}; }

/* ---------- 同步：牌子、燈柱、你的攤子、夜裡的光 ---------- */
let XV_K = {};
function xvPutMine() {   // 趕在 market.js 之前：那一格是你的，攤販就不會來擺
  const s = xvMine(); if (!s) return; const k = K(s.x, s.y); if (OB[k] === O.XV_MY) return;
  OB[k] = O.XV_MY; OB[k + 1] = O.WIDE; OVAR[k] = XAM_TOWNS.indexOf(s.t); miniPaint(k); miniPaint(k + 1);
}
function xvSync() {
  const T = xvHere(); if (XV_K.s === S && XV_K.t === S.t && XV_K.ob === OB && XV_K.v === XV_V && XV_K.x === XAM_K) return;
  XV_K = { s: S, t: S.t, ob: OB, v: XV_V, x: XAM_K };
  for (let i = LIGHTS.length - 1; i >= 0; i--) if (LIGHTS[i].xv) LIGHTS.splice(i, 1);
  if (!T) return; const A = XV_AT[T.id], si = XAM_TOWNS.indexOf(T.id), s = xvMine();
  const put = ([x, y], o) => { const k = K(x, y); if (OB[k] === o) return true; if (OB[k] || (P.x === x && P.y === y)) return false; OB[k] = o; OVAR[k] = si; miniPaint(k); const e = entAt(x, y); if (e) placeNear(e, x, y); return true; };
  put(A.b, O.XV_BOARD);
  A.l.slice(0, xvFix(T.id)[2]).forEach(q => { if (put(q, O.XV_LAMP)) LIGHTS.push({ x: q[0], y: q[1] - 1, r: 4.5, o: O.XV_LAMP, c: '255,180,90', xv: 1 }); });
  for (const i of xvNightOn(T)) { const [x, y] = T.market.slots[i]; LIGHTS.push({ x: x + .5, y: y + 1, r: 3.8, o: O.XV_LAMP, c: '255,176,84', xv: 1 }); }
  if (s) { if (S.t >= s.end) return xvClose(); LIGHTS.push({ x: s.x + .5, y: s.y, r: 3.5, o: O.XV_LAMP, c: '255,176,84', xv: 1 }); }
  // 一天說一句：今天趕集，或天氣太差改期
  if (hour() >= 6 && hour() < XAM_HOURS[1] && !P._away && inTown(P.x, P.y) && xvFrom(T.id, day()) && xvS().d[T.id] !== day()) {
    xvS().d[T.id] = day(); log(T.name + (xvFair(T.id) ? '今天趕集，攤子多，外地客商也來了。' : xvFrom(T.id, day() + 1) ? '天氣太差，今天的集改到明天。' : '天氣一直不好，這回的集不辦了。'), xvFair(T.id) ? 'good' : 'sys');
  }
}
{ const N0 = npcSync; npcSync = function () { xvPutMine(); N0(); xvSync(); }; }

// 鎮北「路上碰到的」（bsx_evt.js 每天在路邊挑一格）挑到市集裡，會壓住攤位：挪到市集外最近的一格
{ const F0 = bsxMeetAt; bsxMeetAt = function () {
  const q = F0(), T = xvHere(); if (!q || !T || !inR4(T.market.rect, ...q)) return q; const R = T.market.rect; let best = null, bd = 1e9;
  for (let y = R[1] - 12; y <= R[3] + 12; y++) for (let x = R[0] - 20; x <= R[2] + 12; x++) { if (!inb(x, y) || inR4(R, x, y)) continue; const k = K(x, y), d = Math.abs(x - q[0]) + Math.abs(y - q[1]); if (d < bd && !OB[k] && !ROAD[k] && ZN[k] < 0 && inTown(x, y) && passable(x, y)) { bd = d; best = [x, y]; } }
  return best;
}; }

/* ---------- 畫上去：鋪面、棚飾、攤上的貨、夜市的燈 ---------- */
let XV_PV = {};
function xvPaveOf(T) {
  const lv = xvFix(T.id)[1]; if (!lv) return null; const key = [mapId(), lv, SEASON].join(); if (XV_PV.key === key && XV_PV.ob === OB) return XV_PV;
  const M = T.market, [x0, y0, x1, y1] = M.rect, open = (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1 && BIN[K(x, y)] < 0 && !isWallObj(OB[K(x, y)]) && OB[K(x, y)] !== O.PALISADE && OB[K(x, y)] !== O.DOOR && GR[K(x, y)] !== G.WATER && GR[K(x, y)] !== G.DEEP;
  const s0 = M.spots.find(q => open(...q)), from = new Map([[K(...s0), -1]]), q = [K(...s0)]; for (let i = 0; i < q.length; i++) for (const [dx, dy] of DIRS) { const x = q[i] % MW + dx, y = (q[i] / MW | 0) + dy, n = K(x, y); if (open(x, y) && !from.has(n)) { from.set(n, q[i]); q.push(n); } }
  const on = new Set(lv > 2 ? q : []);
  if (lv < 3) for (const [x, y] of M.slots) for (const a of [-1, 0, 1, 2]) for (const b of [1, 2]) if (from.has(K(x + a, y + b))) on.add(K(x + a, y + b));
  if (lv === 2) for (const [x, y] of M.slots) for (let k = K(x, y + 1); k !== undefined && k >= 0; k = from.get(k)) { on.add(k); if (from.has(k + 1)) on.add(k + 1); }
  return (XV_PV = { key, ob: OB, x: x0 * 16, y: y0 * 16, on, c: xvPave(x1 - x0 + 1, y1 - y0 + 1, (cx, cy) => on.has(K(x0 + cx, y0 + cy)), XAM_TOWNS.indexOf(T.id)) });
}
{ const A0 = amGround; amGround = function (now) { const T = xvHere(), V = T && xvPaveOf(T); if (V) vg.drawImage(V.c, V.x - camx, V.y - camy); return A0.apply(this, arguments); }; }
{ const F0 = stirFx; stirFx = function (now, x0, y0, x1, y1) {
  F0.apply(this, arguments); const T = xvHere(); if (!T) return; const lv = xvFix(T.id)[0], s = xvMine(), t = XAM_TOWNS.indexOf(T.id);
  if (!lv && !s) return;
  for (const [x, y] of T.market.slots) {
    if (x < x0 - 2 || x > x1 + 1 || y < y0 - 1 || y > y1 + 3) continue; const o = OB[K(x, y)], sx = x * 16 - camx, sy = y * 16 - 30 - camy;
    if (lv && (o === O.XV_MY || (xamMine(o) && o !== O.XAM_RACK))) vg.drawImage(xvTrim(t, lv), sx - 1, sy - 2);
    if (o === O.XV_MY && s) xvGoods(s).slice(0, 3).forEach((it, i) => { const c = itemIcon(it.id); vg.drawImage(c, sx + 3 + i * 9, sy + 23, 8, 8); });
  }
}; }
const XV_FOODV = new Set(['bing', 'mian', 'tang', 'kao'].map(k => XAM_TYPES.indexOf(k)));
let XV_ST = {};
function xvLinks(T, on) {   // 夜攤之間拉燈串：每一攤接最近的一攤，太遠的不接
  const key = T.id + on; if (XV_ST.key === key) return XV_ST.v; const L = on.map(i => T.market.slots[i]), v = [], d = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) * 1.5;
  for (let i = 1; i < L.length; i++) { const p = L.slice(0, i).sort((a, b) => d(a, L[i]) - d(b, L[i]))[0]; if (d(p, L[i]) > 15) continue; const [a, b] = p[0] <= L[i][0] ? [p, L[i]] : [L[i], p]; v.push(xvRope([a[0] * 16 + (b[0] - a[0] > 1 ? 30 : 16), a[1] * 16 - 28], [b[0] * 16 + (b[0] - a[0] > 1 ? 2 : 16), b[1] * 16 - 28])); }
  XV_ST = { key, v }; return v;
}
{ const N0 = nightLife; nightLife = function (now) {
  N0.apply(this, arguments); const T = xvHere(); if (!T || hour() < XAM_HOURS[1]) return; const on = xvNightOn(T); if (!on.length) return;
  const vis = ([x, y]) => x > camx - 40 && x < camx + VW + 40 && y > camy - 40 && y < camy + VH + 40;
  for (const i of on) { const [x, y] = T.market.slots[i], v = OVAR[K(x, y)]; if (!vis([x * 16, y * 16])) continue; const sx = x * 16 - camx, sy = y * 16 - 30 - camy; xvBulbs(sx, sy + 13, now); if (XV_FOODV.has(v)) xvSteam(sx + 22, sy + 16, now, i * .37); }
  for (const r of xvLinks(T, on)) xvString(r, now, vis);
}; }
