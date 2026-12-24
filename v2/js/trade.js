'use strict';
/* 交易規則：買價、賣價、收購種類、營業時段、存貨與店家銀兩、客棧服務。
   算式照舊版 js/game.js 的 priceBonus、buyPrice、buysBase、sellPrice、resaleCap、isOpen、nextOpen、innCost。 */

// shortcut: 店家每天的本錢是第二版自訂的數（舊版店沒有銀兩上限），清晨補回這個數；要調就改這張表
const SHOP_CASH = { hy_market: 400, hy_apoth: 200, hy_smith: 300, hy_leather: 150, hy_inn: 60, heitan_0: 300 };   // 黑攤：舊版沒有本錢上限，第二版照店家的做法給 300 兩（本地貨另有每日 60 兩，見 stall.js）
const INN = { rest: 8, soup: 3 };   // 舊版 innCost：歇一夜 8 兩、熱湯 3 兩

const shopOf = (e) => (e && e.k === 'npc' ? DEF[e.def].shop : null);
// 客棧類的錢記到哪本帳：有店記店；沒店的房東（鎮西二房東）記自己的 till；都沒有算灰窯客棧
const tillOf = (e) => shopOf(e) || (e && e.k === 'npc' && DEF[e.def].till) || 'hy_inn';
function restock() {
  S.cash = {};
  for (const id in SHOPS) { S.shops[id] = SHOPS[id].daily ? SHOPS[id].daily() : SHOPS[id].stock.filter(r => shelfOk(id, r[0])).map(([i, n]) => ({ id: i, n })); S.cash[id] = SHOP_CASH[id]; }   // 季節貨架（fest.js）；貨郎的貨每天照地點擲（black.js）
  for (const id in SHOPS) {   // 賣裝備的店每天小機率多上架一件良品（第二版自訂：一成）
    const eq = S.shops[id].filter(r => SHL_DATA.BASES[r.id]); if (eq.length && !SHOPS[id].fence && rnd() < GOOD_P) S.shops[id].push({ id: pick(eq).id, n: 1, q: 'blue' });
  }
}
const GOOD_P = 0.1;
const shopCash = (sh) => { if (!S.cash) S.cash = {}; if (S.cash[sh] == null) S.cash[sh] = SHOP_CASH[sh]; return S.cash[sh]; };

/* ---------- 價格 ---------- */
// 議價熟練與口才：買價 ÷、賣價 ×（舊版 priceBonus）
const priceBonus = () => clamp(1 + profLv('yi') * 0.0015 + (attrVal('kou') - 10) * 0.01, 0.7, 1.4);
const listPrice = (sh, id) => { const r = SHOPS[sh].stock.find((r) => r[0] === id); return r ? r[2] : null; };
const PRICE_MULTS = [];   // 買價的額外倍率(律法的惡名加價、地方好感的折扣各掛一個):f(e) 回倍率
const SELL_MULTS = [];    // 賣價的額外倍率（行會的收購加價）：f(e, it) 回倍率
function buyPrice(e, id, q) { return Math.max(1, Math.round(listPrice(shopOf(e), id) * (q ? gradeMult({ id, q }) : 1) / priceBonus() * seasonMult(id) * PRICE_MULTS.reduce((m, f) => m * f(e, id), 1))); }   // q：架上那一件的品級（每天偶爾上架的良品）
// 這家店收不收：回傳倍率，0＝不收。全收的照原價；裝備要列 eq；其餘照 ITEM_CLASS，專門店加價 15%。贓物只有收贓的收
function buysMult(sh, it) {
  const sp = SHOPS[sh], b = sp.buys, t = ITEMS[it.id].t;
  if (!b || t === 'quest' || t === 'gold' || (it.st && !sp.fence)) return 0;
  if (sp.fence) return stallBuys(it, sh);   // 黑攤、暗買主、貨郎各收各的（stall.js）
  if (sp.only) return sp.only.includes(it.id) ? 1.15 : 0;   // 只收那幾樣（水寨貨棚：沼鐵、神骨碎片；舊版 buyOnly）
  if (b === 'all') return sp.buyMul || 1;   // 驛站的天星騾車收價九折（舊版 yz_peddler buyMult）
  if (SHL_DATA.BASES[it.id]) return b.includes('eq') ? 1 : 0;
  return b.includes(SHL_DATA.ITEM_CLASS[it.id]) ? 1.15 : 0;
}
// 賣價：行情 × 品級倍率（舊版 RARITY.mult）× 議價 × 收購倍率；裝備六成；黑攤照渡陰關行情（SHOPS.prices）。
// 這張圖上哪家店也賣的貨，收價不超過那家買價的八成（舊版 resaleCap 只看這一家；第 37 批擴到同一張圖：甲店便宜賣、乙店高價收，議價口才一高就能在鎮上來回刷）。
// 架上是凡品，品級比基本品級高的不受限；贓物不是買來的，也不受限。店裡的貨一律是基本品級（大多凡品）
function sellPrice(e, it) {
  const sh = shopOf(e), m = buysMult(sh, it); if (!m) return 0;
  const eq = SHL_DATA.BASES[it.id], pr = SHOPS[sh].prices, v0 = (!eq && pr && pr[it.id]) || ITEMS[it.id].v;
  let v = Math.floor(v0 * gradeMult(it) * (eq ? 0.6 : 1) * priceBonus() * m * seasonMult(it.id) * SELL_MULTS.reduce((x, f) => x * f(e, it), 1));   // 季節市價買賣同乘（fest.js）；行會的收購加價（guild.js）
  if (gradeOf(it) === baseGrade(it.id) && !it.st) for (const x of [e].concat(S.ents)) { const s = shopOf(x); if (s && !x.dead && listPrice(s, it.id) !== null) v = Math.min(v, Math.floor(buyPrice(x, it.id) * 0.8)); }
  return Math.max(1, v);
}
const rejectWord = (sh, it) => (it.st && !SHOPS[sh].fence ? '不收贓' : '不收');

/* ---------- 營業時段（舊版 SHL_TIME.hoursOf：建築的 hours，沒有就照種類；客棧 24 小時） ---------- */
const isOpen = (sh, t) => { t = t === undefined ? S.t : t; return !yfAway(sh) && TM.inHours(SHL_DATA.BUILDINGS[sh] ? TM.hoursOf(SHL_DATA.BUILDINGS[sh]) : null, t) && !festShut(sh, t) && !stirShut(sh); };   // 冬天晚開、節慶休市（fest.js）
function nextOpen(sh) { for (let x = S.t, n = 0; n <= 96; n++, x = Math.floor(x / 30) * 30 + 30) if (isOpen(sh, x)) return x; return null; }
const fmtClock = (t) => t === null ? '—' : `${String(Math.floor(t / 60) % 24).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
const closedTag = (sh) => yfAway(sh) ? '出門了' : SHL_DATA.TIME_STR.closedTag.replace('{time}', fmtClock(nextOpen(sh)));
const closedLine = (sh) => yfAway(sh) ? `${SHOPS[sh].n}掛著牌子：「出門了，過幾天回來。」` : SHL_DATA.TIME_STR.closedLine.replace('{name}', SHOPS[sh].n).replace('{time}', fmtClock(nextOpen(sh)));

/* ---------- 買賣 ---------- */
// 不能交易的理由（能交易回 ''）
function canTrade(e) {
  const sh = shopOf(e); if (!sh) return '對方不做買賣。';
  const no = lawRefuse(e); if (no) return no;   // 惡名、通緝的拒絕照舊版（law.js）
  if (!isOpen(sh)) return festShutLine(sh) || closedLine(sh);
  return '';
}
const gainYi = (sum) => gainProf('yi', clamp(1 + sum / 12, 1, 6));
// 買第 i 列 n 件（存貨或銀兩不夠就買到為止）。成交回 ''，否則回理由
function buy(e, i, n) {
  const why = canTrade(e); if (why) return why;
  const sh = shopOf(e), st = S.shops[sh], s = st[i]; if (!s) return '';
  const p = buyPrice(e, s.id, s.q), k = Math.min(n || 1, s.n, Math.floor(P.gold / p));
  if (k <= 0) return '銀兩不夠。';
  P.gold -= p * k; S.cash[sh] = shopCash(sh) + p * k; s.n -= k; if (s.n <= 0) st.splice(i, 1);
  addItem(s.id, k, 0, s.q); gainYi(p * k); patron(e); UI.refresh(); return '';
}
// 賣背包第 idx 格 n 件（店家銀兩不夠就賣到他付得起為止）
function sell(e, idx, n) {
  const why = canTrade(e); if (why) return why;
  const sh = shopOf(e), it = P.inv[idx]; if (!it) return '';
  const p = sellPrice(e, it);
  // 舊版 black.js beforeSell：灰窯鎮的店拒收贓物，四分之一的機會有人去報官（持贓）
  const mk = !p && it.st && !SHOPS[sh].fence && (MARKS[it.st] || MARKS[1]);
  if (mk && mk.by.includes(sh)) {   // 舊版：原主的店認出記號＝持贓，照原罪算通緝
    log(`${DEF[e.def].n}一眼認出了封記：「這是我們的貨！」`, 'bad');
    crime('stolen', { value: itemValue(it), seenBy: [e], sure: 1, dw: Math.max(CHARGE.stolen.wang, CHARGE[mk.c].wang) }); return `${DEF[e.def].n}：「你在這兒等著，我去叫差爺。」`;
  }
  if (mk && rnd() < INFORMER) { log(HS.informer, 'bad'); crime('stolen', { value: itemValue(it), seenBy: [e], sure: 1 }); }   // sure：已經擲過報官，店主照常做生意
  if (!p) return it.st && !SHOPS[sh].fence ? `${DEF[e.def].n}：「這東西來路不明吧？我不收。」` : `${SHOPS[sh].n}不收${ITEMS[it.id].n}。`;
  const lk = stallLeft(sh, it, p), k = Math.min(n || 1, it.n, Math.floor(shopCash(sh) / p), lk);
  if (k <= 0) return lk <= 0 ? fill(SHL_DATA.WILD.STR.capFull, { name: DEF[e.def].n }) : `${DEF[e.def].n}：「櫃上的銀子不夠了，明天再來吧。」`;
  P.gold += p * k; S.cash[sh] -= p * k; stallSold(sh, it, k, p); removeItem(idx, k); gainYi(p * k); patron(e); UI.refresh(); return '';
}

/* ---------- 客棧（舊版沒有客棧貨表，只有服務） ---------- */
// 客棧做住一晚、熱湯、賣柴（舊版的歇一夜、熱湯、買柴）；打聽傳聞在 npcs.js
function rentRoom(e) {
  const no = lawRefuse(e); if (no) { log(no, 'npc'); return false; }
  const c = lodgeCost(INN.rest);
  if (P.gold < c) { log('銀兩不夠。', 'bad'); return false; }
  const sh = tillOf(e); P.gold -= c; S.cash[sh] = shopCash(sh) + c; P.room = S.t + 1440; P.x = innOf().pos[0]; P.y = innOf().pos[1];   // 這個鎮客棧的客房（game.js innOf）
  log(`你付了 ${c} 兩，走進客房倒頭就睡。`, 'sys'); sleepUntilMorning();
  P.room = S.t - S.t % 1440 + 720 + (S.t % 1440 >= 720 ? 1440 : 0);   // 房間留到起床後的第一個中午（原本付錢起算 24 小時，白天住只睡 8 小時、醒來沒多久就退房），期間可以回房再睡
  return true;
}
function innSoup(e) {
  if (P.gold < INN.soup) return log('銀兩不夠。', 'bad');
  const f = SHL_DATA.TIME.SOUP.food;
  const sh = tillOf(e); P.gold -= INN.soup; S.cash[sh] = shopCash(sh) + INN.soup; P.sat = Math.min(100, P.sat + f);
  log(`喝了碗熱湯，飽食 +${f}。`, 'good'); endTurn(30);
}
