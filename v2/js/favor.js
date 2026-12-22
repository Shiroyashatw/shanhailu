'use strict';
/* 地方好感（灰窯鎮一個值，−100～100，六檔）與個人交情（每個人的 e.aff）的來源和效果。
   地方好感照舊版 js/favor.js 的 add、daily、priceAdd、lodge、informP、cover、greet，常數讀 favor_data.js（D.FAVOR）。
   個人交情照舊版 js/npcb.js 的 bad、npc.meet、shop.trade，常數讀 npcb_data.js（D.REL）。第二版 e.aff 的 1 點＝舊版熟識 1 點，人情 1＝10、仇 1＝−15
   （舊版 personal()＝熟識／5＋2×人情−3×仇，±20 對上第二版的 ±100）。
   V2-DA 每個鎮一條（舊版 favor 也是分鎮）：灰窯鎮在 S.favor（舊存檔照讀），渡陰關在 S.favorT.duyin。沒給鎮就是人在的那張圖的鎮（沒有鎮的圖算灰窯）。 */
const FV = SHL_DATA.FAVOR, FV_STR = SHL_DATA.FAVOR_STR, REL = SHL_DATA.REL;
const FV_ORDER = ['hate', 'cold', 'plain', 'known', 'kin', 'grace'];
const fvR1 = (x) => Math.round(x * 10) / 10;

/* ---------- 讀 ---------- */
const fvTown = () => (townHere() || MAPS.wild.town).id;
const townName = (id) => { for (const k in MAPS) if (MAPS[k].town && MAPS[k].town.id === id) return MAPS[k].town.name; return TOWN_NAME; };
// v 值、last 最後一次變動的日、peak 到過的最高檔、gd／gain／don 當天的正向與捐輸累計；舊存檔沒有就補
function fvState(town) {
  town = town || fvTown(); const nf = () => ({ v: 0, last: day(), peak: 'plain', gd: 0, gain: 0, don: 0 });
  if (town === 'huiyao') return S.favor || (S.favor = nf());
  const T = S.favorT || (S.favorT = {}); return T[town] || (T[town] = nf());
}
function fvToday(f) { if (f.gd !== day()) { f.gd = day(); f.gain = 0; f.don = 0; } return f; }
function favorTierOf(v) { let t = 'hate'; for (const [id, lo] of FV.TIERS) if (v >= lo) t = id; return t; }
const favorTier = (town) => favorTierOf(fvState(town).v);
const favorCallWord = (town) => FV_STR.call[favorTier(town)];
// 檔的表：從目前這檔往「生面」找第一個有寫的值（舊版 pickT：恩人沒寫就用自己人的，仇視沒寫就用冷淡的）
function favorAt(tbl, town) {
  let i = FV_ORDER.indexOf(favorTier(town));
  for (;;) { if (tbl[FV_ORDER[i]] !== undefined) return tbl[FV_ORDER[i]]; if (i === 2) return undefined; i += i > 2 ? -1 : 1; }
}

// 效果只在有鎮的圖上算（那個鎮的好感）；腐骨沼、地城一律當生面
const fvHere = (tbl) => (townHere() ? favorAt(tbl) : undefined);

/* ---------- 加減 ---------- */
function fvSet(v, why, quiet, town) {
  const f = fvState(town), from = favorTierOf(f.v), place = townName(town || fvTown());
  v = clamp(fvR1(v), FV.MIN, FV.MAX); const dv = fvR1(v - f.v); if (!dv) return 0;
  f.v = v;
  if (!quiet) log(FV_STR.log.replace('{place}', place).replace('{n}', (dv > 0 ? '+' : '−') + Math.abs(dv)).replace('{why}', FV_STR.why[why] || why), dv > 0 ? 'good' : 'bad');
  const to = favorTierOf(v);
  if (to !== from) {
    if (FV_ORDER.indexOf(to) > FV_ORDER.indexOf(f.peak)) f.peak = to;
    log(FV_STR.tierUp.replace('{place}', place).replace('{call}', FV_STR.call[to]), FV_ORDER.indexOf(to) > FV_ORDER.indexOf(from) ? 'good' : 'bad');
  }
  return dv;
}
// 正的每天最多 +3（DAY_CAP）；負的不限
function favorAdd(n, why, town, quiet) {
  const f = fvToday(fvState(town));
  if (n > 0) { n = Math.min(n, FV.DAY_CAP - f.gain); if (n <= 0) return 0; f.gain = fvR1(f.gain + n); }
  f.last = day();
  return fvSet(f.v + n, why, !!quiet, town);
}
// 每天清晨（舊版 daily）：正的 10 天沒變動後每 3 天 −1（到過自己人的不低於 15）；負的每 6 天 +1
function favorDawn(town) {
  const f = fvState(town), idle = day() - f.last, Q = FV.DECAY;
  if (f.v > 0) {
    if (!(idle > Q.idle && (idle - Q.idle) % Q.every === 0)) return;
    const floor = FV_ORDER.indexOf(f.peak) >= FV_ORDER.indexOf('kin') ? Q.floorIfKin : 0;
    if (f.v > floor) fvSet(Math.max(floor, f.v - 1), 'decay', true, town);
  } else if (f.v < 0 && idle > 0 && idle % Q.negEvery === 0) fvSet(Math.min(0, f.v + 1), 'decay', true, town);
}

/* ---------- 來源 ---------- */
// 罪行（DEED_HOOKS）：只算被看見的。同一刻的多件惡事只算最重的一件（舊版 law.deed 的 lastNeg）
let fvLastNeg = null;
function favorDeed(kind) {
  let n = FV.DEED[kind === 'holy' ? 'steal' : kind];   // 奉獻箱算偷；lock、tres、animal 舊版沒有，不扣
  if (!(n < 0)) return 0;
  if (fvLastNeg && fvLastNeg.s === S && fvLastNeg.t === S.t) { if (n >= fvLastNeg.n) return 0; const d = n - fvLastNeg.n; fvLastNeg.n = n; n = d; }
  else fvLastNeg = { s: S, t: S.t, n };
  return favorAdd(n, kind);
}
// 個人記仇（舊版 npcb.js bad()；[仇, 熟識]）：旁人照「偷他的店被看見」，苦主被偷照「當場抓到」、被搶被打照「搶了他」，看見殺人照「害了他的親人」
function grudgeOf(kind, w, victim) {
  const B = REL.BAD;
  if (kind === 'kill_innocent') return [B.kinKill, 0];
  if (w !== victim) return B.stealSeen;
  return kind === 'steal' ? B.stealCaught : kind === 'rob' || kind === 'assault' ? B.rob : B.stealSeen;
}
DEED_HOOKS.push((kind, o) => {
  if (!o.seen || kind === 'stolen') return;
  for (const w of o.witnesses) { const [chou, fam] = grudgeOf(kind, w, o.victim); w.aff = Math.max(-100, w.aff + fam - 15 * chou); }
  if (townHere()) favorDeed(kind);   // 地方好感記在這張圖的鎮（腐骨沼、地城不記）
});
// 捐輸（舊版 donate）：每 10 兩 +1，每天從捐輸來的最多 +2
function favorDonate(silver) {
  const f = fvToday(fvState()), n = Math.min(Math.floor(silver / FV.DONATE.per) * FV.DONATE.gain, FV.DONATE.dayCap - f.don);
  if (n > 0) f.don = fvR1(f.don + favorAdd(n, 'donate'));
}
// 光顧（舊版 shop.trade）：同一個店主每天第一次成交熟識 +1，這個來源最多累到 25
function patron(e) {
  if (e.tradeDay === day()) return; e.tradeDay = day();
  const [n, cap] = REL.SRC.trade; if (e.aff < cap) e.aff = Math.min(cap, e.aff + n);
}

/* ---------- 效果 ---------- */
// 店價（舊版 priceAdd）：只管本地的店；商會、曙光會的店與客棧不算
function favorPrice(e) {
  const B = SHL_DATA.BUILDINGS[shopOf(e)];
  const m = B && B.type !== 'inn' && B.faction !== 'star' && B.faction !== 'dawn' ? fvHere(FV.PRICE) || 1 : 1;
  return m < 1 && seatFresh(e) ? 1 : m;   // 新任三天不給熟客折扣（npcs.js）
}
PRICE_MULTS.push(favorPrice);
// 住一晚（舊版 lodge）：仇視 ×1.5；熟面以上 −1 兩
function lodgeCost(n) { const m = fvHere(FV.LODGE); return m === undefined ? n : m > 0 ? Math.round(n * m) : Math.max(0, n + m); }
// 恩人掩護（舊版 cover）：鎮民喊人的機率 ×0.5（law.js 的 lawCrime 乘上）
const favorCover = () => fvHere(FV.COVER) || 1;
// 告發（舊版 entered／informP）：被通緝時從鎮外走進鎮裡，冷淡 10%、仇視 30% 有人跑去叫差役
function favorTick() {
  const f = fvState(), here = inTown(P.x, P.y), came = here && f.out; f.out = !here;
  if (!came || !P.wanted || rnd() >= (fvHere(FV.INFORM) || 0)) return;
  const g = nearestGuard(P.x, P.y);   // 差役趕過來，見到你照通緝檔次處理（law.js）
  log(FV_STR.inform, 'bad'); if (g) { g._call = [P.x, P.y]; g._callT = S.t + 120; UI.stopAuto(); }
}
// 開口第一句（舊版 greet＋favor_data 的稱呼）：有舊版招呼的照檔換一句；其他人在原句前加稱呼。生面照原句
function favorGreet(L, line) {
  const t = favorTier(); if (t === 'plain' || !townHere()) return line;
  const g = L && L.greetFav && fvHere(L.greetFav); if (g) return g;
  const c = FV_STR.call[t];
  return FV_ORDER.indexOf(t) < 2 ? `（打量你）${c}……${line}` : `${c}，${line}`;
}

/* ---------- 個人交情：下一階、送禮（第 37 批 7N）---------- */
// 離下一階還差多少（點頭 5、熟人 15 肯說心事、老交情 30 說熟了的話；npcb_data.js REL.TIERS）
function affNext(a) {
  const T = REL.TIERS, nx = [['nod', T.nod], ['known', T.known], ['old', T.old]].find(([, v]) => a < v);
  return nx ? `再 ${Math.ceil(nx[1] - a)} 到${REL_STR_TIER()[nx[0]]}` : '';
}
const REL_STR_TIER = () => SHL_DATA.REL_STR.tier;
// 送禮：訊息寫好感加了多少；同一個人同一天第二份起只算 +1（一次送十個餅衝到熟人）
{ const GG0 = giveGift; giveGift = function (e, idx) {
  const it = P.inv[idx], n0 = it && it.n, a0 = e.aff || 0, again = e.k === 'npc' && e.giftDay === day();
  const r = GG0(e, idx);
  if (!it || e.k !== 'npc' || (P.inv[idx] === it && it.n === n0)) return r;   // 沒送出去
  if (again && e.aff - a0 > 1) e.aff = a0 + 1;
  e.giftDay = day();
  const nm = ITEMS[it.id].n, g = Math.round(e.aff - a0), m = S.log.slice().reverse().find(x => x.t.startsWith(`你把${nm}送給了`));
  if (m) { m.t = again ? `你把${nm}送給了${DEF[e.def].n}。今天已經收過你的禮，客氣地收下了（好感 +${g}）。` : m.t.replace(/。?$/, `（好感 +${g}）。`); UI.log(); }
  return r;
}; }
