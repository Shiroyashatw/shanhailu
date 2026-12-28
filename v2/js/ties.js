'use strict';
/* V2-GC 人情與仇、四種介入（殺、告發、送禮、舉薦）、空缺。換人場面與玩家當首領在 seatplay.js；畫面在 panel_ties.js、art_ties.js。
 * 規則照舊版 js/npcb.js、npcb2.js（SPEC-NPC-B 第 3、4 節），數字讀 npcb_data.js（D.REL、D.LEAD、D.LEAD_STR）。
 * 熟識＝第二版本來就有的 e.aff（0–50 那一段；舊版熟識 1 點＝e.aff 1 點，favor.js）；人情、仇另記在 S.ties.p[職位 id]＝{ n 這個人的名字, q 人情, c 仇, cd 仇上次變動日, qs 這一季從委託來的人情 [季, 份] }。
 * 人換了（名字對不上）這筆就作廢；世襲、師徒、內部升任的接班人照舊版繼承人情一半、仇全額（tieInherit）。
 * 存檔：S.ties = { p, debt {id: {n, due}}, lodge {id: 日}, intro {行會: 1}, vouch {town, until}, dirt {id: 名字}, ledger {id: 1}, rec {職位: { who 居民 id, sp 花了幾份人情 }},
 *   gift {id: [小禮日, 大禮日]}, nv { d, r {id: 0|1} } 夜裡在不在、out {id: 日} 不在家的人, rv {id: 日} 血仇攔路, inf {id: 日} 告發盤查, arrest 押人的場面 }
 * 測試鉤：window.TIE_FORCE = { present, gift, report, expose, bite, rec, revenge, inform, noticed, seen, temper: { id: 性情 } }，設了就不擲骰（true／false）。 */
const TY_REL = SHL_DATA.REL, TY_LEAD = SHL_DATA.LEAD, TY_STR = SHL_DATA.REL_STR, TY_LS = SHL_DATA.LEAD_STR;
const TY_TIER = [['old', TY_REL.TIERS.old], ['known', TY_REL.TIERS.known], ['nod', TY_REL.TIERS.nod]];
const TY_UPB = { hy_board: 'np_zhou', px_board: 'px_bai', dy_market: 'np_jia', dy_tower: 'np_ding' };   // 上級所在的建築 → 那裡受理的人
const TY_OFFICIAL = ['np_zhou', 'hy_clerk', 'np_ding', 'np_han', 'np_keeper'];
const TY_VOUCH = ['np_zhou', 'hy_clerk', 'np_ding', 'np_han'];
const TY_ALLDAY = ['np_liu', 'np_ge', 'np_yabo', 'np_ding'];   // 客棧、酒肆、窯神廟、關樓：夜裡一定在
const tyFx = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v[k] !== undefined ? v[k] : m));

/* ---------- 存檔與讀 ---------- */
function tyS() {
  const x = S.ties || (S.ties = {});
  for (const k of ['p', 'debt', 'lodge', 'intro', 'dirt', 'ledger', 'rec', 'gift', 'out', 'rv', 'inf']) if (!x[k]) x[k] = {};
  if (!x.nv) x.nv = { d: 0, r: {} };
  return x;
}
const tyRoll = (k, p) => { const F = window.TIE_FORCE; return F && k in F ? !!F[k] : rnd() < p; };
const tySeat = (id) => SHL_DATA.SEATS[SHL_DATA.SEAT_OF[id]] || SHL_DATA.SEATS['seat_' + id] || null;
// 有名有姓、能記人情的人：有職位、在任、不是孩童（V2-GB 的 childOk 有的話也過一次）
function tyAdult(e) { return !!e && e.k === 'npc' && !isKid(e) && (typeof childOk !== 'function' || childOk(e, 'tie') !== false); }
const tyHeld = (id) => !!(S.npc && S.npc.seats[id] && S.npc.seats[id].p);
const tyNamed = (e) => tyAdult(e) && !!SEAT[e.def] && tyHeld(e.def) && !SEAT[e.def].kid;
function tyRec(id) {
  const T = tyS(), n = DEF[id] && DEF[id].n; let r = T.p[id];
  if (r && r.n !== n) { delete T.p[id]; r = null; }
  return r || (T.p[id] = { n, q: 0, c: 0, cd: day() });
}
const tyPeek = (id) => { const r = S.ties && S.ties.p[id]; return r && DEF[id] && r.n === DEF[id].n ? r : null; };
const tyQ = (id) => (tyPeek(id) || {}).q || 0;
const tyC = (id) => (tyPeek(id) || {}).c || 0;
const tyFind = (es, id) => (es || []).find(e => e.def === id && !e.dead);
const tyEnt = (id) => (typeof seatEnt === 'function' && SEAT[id] ? seatEnt(id) : null) || tyFind(S.ents, id) || Object.values(S.maps || {}).reduce((r, m) => r || tyFind(m.ents, id), null);   // 別張圖上的人收在 S.maps
const tyFam = (id) => { const e = tyEnt(id); return e ? clamp(Math.round(e.aff || 0), 0, TY_REL.FAM_MAX) : 0; };
function tyTier(id) { const f = tyFam(id); for (const [t, lo] of TY_TIER) if (f >= lo) return t; return 'none'; }
const tyChouTier = (c) => (c >= TY_REL.CHOU_TIER.blood ? 'blood' : c >= TY_REL.CHOU_TIER.feud ? 'feud' : c >= TY_REL.CHOU_TIER.rift ? 'rift' : null);
const tyKnown = (id) => tyFam(id) >= TY_REL.TIERS.known, tyOld = (id) => tyFam(id) >= TY_REL.TIERS.old;
const tyName = (id) => DEF[id].n;

/* ---------- 加減 ---------- */
function tyAddQ(id, n, why) {
  const r = tyRec(id), v = clamp(r.q + n, TY_REL.QING[0], TY_REL.QING[1]), d = v - r.q; if (!d) return 0;
  r.q = v; log(`${tyName(id)}：人情 ${d > 0 ? '+' : '−'}${Math.abs(d)}（${TY_STR.why[why] || why}）`, d > 0 ? 'good' : 'bad'); return d;
}
// set：仇直接設成這個數（取大的）；fam0：熟識歸 0
function tyAddC(id, n, why, o) {
  o = o || {}; const r = tyRec(id), t0 = tyChouTier(r.c), v = clamp(o.set ? Math.max(r.c, n) : r.c + n, 0, TY_REL.CHOU_MAX), d = v - r.c;
  if (o.fam0) { const e = tyEnt(id); if (e && e.aff > 0) e.aff = 0; }
  if (!d) return 0; r.c = v; r.cd = day();
  const t1 = tyChouTier(v);
  if (t1 && t1 !== t0 && d > 0) log(tyFx(TY_STR.log.chou, { who: tyName(id), tier: TY_STR.chou[t1] }) + `（${TY_STR.why[why] || why}）`, 'bad');
  else log(`${tyName(id)}：仇 ${d > 0 ? '+' : '−'}${Math.abs(d)}（${TY_STR.why[why] || why}）`, d > 0 ? 'bad' : 'good');
  return d;
}
const tyAddFam = (id, n) => { const e = tyEnt(id); if (e) e.aff = clamp((e.aff || 0) + n, -100, 100); };
// 能花的人情：有仇的時候正的部分不認（舊版 3.3）
const tyCanSpend = (id, n) => tyC(id) === 0 && tyQ(id) >= n;
function tySpend(id, n, why) { tyAddQ(id, -n, why); }

/* ---------- 性情（嚴、寬、貪、廉；舊版 6.2：一生不變，由人算出來，不存檔） ---------- */
const TY_TEMPER_V2 = { alert: 'yan', hot: 'yan', mild: 'kuan', frank: 'kuan', stingy: 'tan', quiet: 'lian' };   // 第二版的性情對到舊版的特徵（冷臉、愛笑、精於算計、沉默）×2
function tyTemper(id) {
  const F = window.TIE_FORCE; if (F && F.temper && F.temper[id]) return F.temper[id];
  const L = TY_LEAD, w = { yan: 1, kuan: 1, tan: 1, lian: 1 }, t2 = TY_TEMPER_V2[temperKey(DEF[id])];
  if (t2) w[t2] *= L.TEMPER_TRAIT_MULT;
  const s = tySeat(id); if (s && s.faction === 'dawn') for (const k in w) w[k] *= L.TEMPER_DAWN[k];
  let u = (strH('temper#' + DEF[id].n + '#' + id) / 4294967296) * (w.yan + w.kuan + w.tan + w.lian);
  for (const k of L.TEMPERS) if ((u -= w[k]) < 0) return k;
  return 'lian';
}

/* ---------- 來源：被看見的壞事、交委託、人換了 ---------- */
// 旁人與苦主的仇（舊版 bad()；熟識的扣法在 favor.js）
DEED_HOOKS.push((kind, o) => {
  if (!o.seen || kind === 'stolen') return;
  for (const w of o.witnesses) {
    if (!tyNamed(w)) continue;
    if (kind === 'assault' && w === o.victim && S.ties && S.ties.nvT === w.def) { tyAddC(w.def, TY_REL.BAD.hurt, 'hurt', { set: 1, fam0: 1 }); continue; }   // 夜裡上門沒殺成：他認得你
    const [chou] = grudgeOf(kind, w, o.victim);
    if (kind === 'kill_innocent') tyAddC(w.def, chou, 'kinKill', { set: 1, fam0: 1 });
    else if (chou > 0) tyAddC(w.def, chou, wgfWhy(kind, w === o.victim) || (w === o.victim ? (kind === 'steal' ? 'stealCaught' : 'rob') : 'steal'));
  }
});
// 交委託：榜上的算榜主（灰窯鎮衙＝里正、渡陰關募兵處＝百夫長），每季從委託來的人情最多 +2
const TY_BOARD = { huiyao: 'np_zhou', duyin: 'np_han' };
{ const QC0 = questClaim; questClaim = function (q, giver) {
  const st0 = q && q.status; QC0(q, giver); if (!q || st0 === 'claimed' || q.status !== 'claimed') return;
  const id = giver ? (giver.def || giver) : TY_BOARD[qTown(q)]; if (!id || !DEF[id] || !tyHeld(id)) return;
  const r = tyRec(id), se = Math.floor((day() - 1) / 30); if (!r.qs || r.qs[0] !== se) r.qs = [se, 0];
  const e = tyEnt(id); if (e && e.aff < TY_REL.SRC.quest[1]) e.aff = Math.min(TY_REL.SRC.quest[1], e.aff + TY_REL.SRC.quest[0]);
  if (r.qs[1] < TY_REL.QING_SRC.questSeason) { r.qs[1]++; tyAddQ(id, TY_REL.QING_SRC.quest, 'quest'); }
}; }
// 人換了：世襲、師徒、副手升上來的接班人繼承前人的人情一半、仇全額；其餘從頭算（舊版 3.9）
function tyInherit(id) {
  const T = tyS(), n = DEF[id].n, dep = SEAT[id].dep;
  if (dep && T.p[dep] && T.p[dep].n === n) { T.p[id] = T.p[dep]; delete T.p[dep]; return; }   // 副手升上來：帶著自己的人情與仇
  const r = T.p[id]; if (!r || r.n === n) return;
  if (r.q >= 1) log(tyFx(TY_STR.log.dead, { who: r.n }).replace('過世了', '不在位子上了'), 'sys');
  if (['hereditary', 'master'].includes(SEAT[id].succ)) T.p[id] = { n, q: Math.floor(r.q * TY_REL.INHERIT.qing), c: r.c, cd: day() };
  else delete T.p[id];
  delete T.dirt[id]; delete T.debt[id];
}

/* ---------- 效果：店價、賒帳、不賣傳聞、告發盤查、攔路 ---------- */
// 熟人 ×0.97、老交情 ×0.95（跟地方好感相乘，總下限 ×0.90）；嫌隙 ×1.10、結怨 ×1.20、血仇 ×1.25
function tyPrice(e) {
  if (!tyNamed(e)) return 1; const c = tyC(e.def), P0 = TY_REL.PRICE;
  if (c > 0) return P0[tyChouTier(c)];
  if (seatFresh(e)) return 1;
  const m = tyOld(e.def) ? P0.old : tyKnown(e.def) ? P0.known : 1; if (m >= 1) return 1;
  return Math.min(1, Math.max(m, TY_REL.PRICE_FLOOR / (favorPrice(e) || 1)));
}
PRICE_MULTS.push(tyPrice);
// 賒帳：老交情、沒有仇；銀兩不夠時記帳（最多 10 兩），十日內還
const tyDebt = (id) => (S.ties && S.ties.debt[id]) || null;
const tyCreditOk = (e) => tyNamed(e) && tyOld(e.def) && !tyC(e.def) && !tyDebt(e.def);
{ const B0 = buy; buy = function (e, i, n) {
  const sh = shopOf(e), s = sh && S.shops[sh] && S.shops[sh][i];
  if (!s || !tyCreditOk(e) || canTrade(e)) return B0(e, i, n);
  const p = buyPrice(e, s.id, s.q), short = p - P.gold; if (short <= 0 || short > TY_REL.CREDIT.n) return B0(e, i, n);
  P.gold += short; const r = B0(e, i, 1); if (r) { P.gold -= short; return r; }
  const due = day() + TY_REL.CREDIT.days; tyS().debt[e.def] = { n: short, due };
  log(tyFx(TY_STR.log.credit, { who: eName(e), n: short, due }), 'good'); say(e, '「先記帳上。」'); return '';
}; }
function tyRepay(e) {
  const d = tyDebt(e.def); if (!d) return; if (P.gold < d.n) return log('銀兩不夠還帳。', 'bad');
  P.gold -= d.n; const sh = shopOf(e); if (sh) S.cash[sh] = shopCash(sh) + d.n; delete S.ties.debt[e.def];
  log(tyFx(TY_STR.log.repay, { who: eName(e), n: d.n }), 'good'); say(e, '「好，帳清了。」'); UI.refresh();
}
// 有仇（嫌隙以上）的人不賣傳聞
{ const HR0 = hearRumor; hearRumor = function (e) { if (tyNamed(e) && tyC(e.def) > 0) { say(e, '「沒什麼好說的。」'); return log(tyFx(TY_STR.rumorNo, { who: eName(e) }), 'bad'); } return HR0(e); }; }
// 結怨、血仇：你被通緝時找上他，他叫差役來（30%／50%；同一人一天一次）
function tyInform(e) {
  const c = tyC(e.def), t = tyChouTier(c); if (!P.wanted || (t !== 'feud' && t !== 'blood') || !inTown(P.x, P.y)) return;
  const T = tyS(); if (T.inf[e.def] === day()) return; T.inf[e.def] = day();
  if (!tyRoll('inform', TY_REL.INFORM[t])) return;
  const g = nearestGuard(P.x, P.y); markOn(e, 'warn'); say(e, '「差爺！人在這兒！」'); log(TY_STR.log.informOn.replace('{who}', eName(e)), 'bad');
  if (g) { g._call = [P.x, P.y]; g._callT = S.t + 120; UI.stopAuto(); }
}
// 血仇攔路：每天第一次出鎮擲一次；同一個仇家 30 日最多一次，25%（舊版 3.5）
function tyRevenge() {
  const T = tyS(); if (!outdoors() || inTown(P.x, P.y) || !['wild', 'guandao', ...YHO_TOWNS].includes(mapId()) || T.rvDay === day()) return;
  T.rvDay = day();
  for (const id in T.p) {
    const r = T.p[id]; if (!DEF[id] || r.n !== DEF[id].n || r.c < TY_REL.CHOU_TIER.blood || !tyHeld(id)) continue;
    // 外區三城的仇家只在自己城外攔路（V2-9H，npcs_out.js）
    if ((YHO[id] || YHO_TOWNS.includes(mapId())) && DEF[id].map !== mapId()) continue;
    if (T.rv[id] && day() - T.rv[id] < TY_REL.REVENGE.every) continue;
    if (!tyRoll('revenge', TY_REL.REVENGE.p)) continue;
    T.rv[id] = day(); const mil = (tySeat(id) || {}).faction === 'dawn';
    log(tyFx(mil ? TY_STR.log.revengeSelf : TY_STR.log.revenge, { who: tyName(id) }), 'bad'); if (typeof facBanner === 'function') facBanner(TY_STR.revengeTitle);
    for (const f of mil ? ['patrol'] : ['bandit', 'bandit']) { const m = spawnFoe(FOE[f] ? f : 'bandit', P.x, P.y); m.hx = P.x; m.hy = P.y; placeNear(m, P.x + 3, P.y + 1); m.tyBy = id; alertFoe(m); }
    UI.stopAuto(); return;
  }
}
{ const MS0 = mapStepped; mapStepped = function () { const r = MS0(); if (S && !S.over && !S.arrest && !P._away) tyRevenge(); return r; }; }

/* ---------- 換到什麼：借宿、引薦、作保（舊版 3.4；看 3.8 表誰能給） ---------- */
const tyGive = (id) => (tySeat(id) || {}).relGive || {};
function tyLodgeWhy(e) {
  const id = e.def, T = tyS();
  if (tyC(id)) return '有仇不收';
  if (kTier(P.karma) === 'xiong' || (P.wanted || 0) >= 2) return '兇名、通緝的人不收';
  if (T.lodge[id] && day() - T.lodge[id] < TY_REL.LODGE_GAP) return `${TY_REL.LODGE_GAP} 日內借過了`;
  if (tyOld(id)) return '';
  if (!tyKnown(id)) return '要熟人以上';
  return tyQ(id) >= TY_REL.SPEND.lodge ? '' : '熟人要花 1 份人情（他不欠你）';
}
function tyLodge(e) {
  const why = tyLodgeWhy(e); if (why) { say(e, '「今晚不方便。」'); return log(tyFx(TY_STR.log.lodgeNo, { who: eName(e) }) + `（${why}）`, 'bad'); }
  const id = e.def, T = tyS(), spend = !tyOld(id); T.lodge[id] = day();
  if (spend) tySpend(id, TY_REL.SPEND.lodge, 'lodge');
  say(e, '「進來歇著吧，不收錢。」');
  if (tyGive(id).lodge === 'nap') { passTime(120, { safe: 1 }); P.fat = Math.max(0, P.fat - 20); log(tyFx(TY_STR.log.nap, { who: eName(e) }), 'good'); UI.refresh(); return; }
  log(`${eName(e)}讓你在他那裡睡了一夜，沒收錢。`, 'good'); sleepUntilMorning({ bunk: 1 });
}
const tyIntroF = (e) => { const g = tyGive(e.def).intro; return g && GUILD[g] ? g : null; };
function tyIntroWhy(e) {
  const f = tyIntroF(e), T = tyS(); if (!f) return '';
  if (guildRank(f) >= 0) return `你已經是${GUILD[f].n}的人`;
  if (T.intro[f]) return '已經有人替你說過話了';
  if (!tyKnown(e.def)) return '要熟人以上';
  return tyCanSpend(e.def, TY_REL.SPEND.intro) ? '' : '要花 1 份人情（他不欠你）';
}
function tyIntro(e) {
  const f = tyIntroF(e), why = tyIntroWhy(e); if (why) return log(why + '。', 'bad');
  tySpend(e.def, TY_REL.SPEND.intro, 'intro'); tyS().intro[f] = e.def;
  say(e, `「我替你在${GUILD[f].n}說一聲。」`); log(tyFx(TY_STR.log.intro, { who: eName(e), guild: GUILD[f].n }) + `（${itemsTxt(tyHalf(GUILD[f].join))}）`, 'good');
}
const tyHalf = (o) => Object.fromEntries(Object.entries(o).map(([k, n]) => [k, Math.ceil(n / 2)]));
// 有人引薦：入門要交的東西減半（無條件進位）
{ const JW0 = joinWhy, GJ0 = guildJoin;
  const half = (f, fn) => { const G = GUILD[f], j = G.join, intro = S.ties && S.ties.intro[f] && guildRank(f) < 0; if (intro) G.join = tyHalf(j); try { return fn(); } finally { G.join = j; } };
  joinWhy = function (f) { return half(f, () => JW0(f)); };
  guildJoin = function (f) { return half(f, () => GJ0(f)); }; }
function tyVouchWhy(e) {
  const id = e.def; if (!TY_VOUCH.includes(id)) return null;
  if (!tyKnown(id)) return '要熟人以上';
  if (!tyCanSpend(id, TY_REL.SPEND.vouch)) return '要花 1 份人情（他不欠你）';
  const v = tyS().vouch; return v && v.until >= day() ? '已經有人替你作保' : '';
}
function tyVouch(e) {
  const why = tyVouchWhy(e); if (why) return log(why + '。', 'bad');
  tySpend(e.def, TY_REL.SPEND.vouch, 'vouch'); tyAddQ(e.def, -TY_REL.VOUCH_OWE, 'vouch');
  tyS().vouch = { town: SEAT[e.def].town, until: day() + 3, who: e.def };
  say(e, '「有事報我的名字。」'); log(tyFx(TY_STR.log.vouch, { who: eName(e) }) + '三日內在這個鎮被盤查，說服的成功率 +25%。', 'good');
}
// 作保：這個鎮的盤查選「說服」時成功率 +0.25（上限 0.9）
{ const LC0 = lawChoose; lawChoose = function (act, g) {
  const v = S.ties && S.ties.vouch, T = LAW.CHECK.talk;
  if (act !== 'talk' || !v || v.until < day() || !townHere() || townHere().id !== v.town) return LC0(act, g);
  const a = T.a; T.a = Math.min(T.hi, T.a + TY_REL.VOUCH); try { return LC0(act, g); } finally { T.a = a; S.ties.vouch = null; }
}; }

/* ---------- 送禮（舊版 4.4） ---------- */
const tyGiftBig = (id) => TY_LEAD.GIFT.big[SEAT[id].tier === 'mid' ? 'mid' : SEAT[id].tier === 'head' ? 'head' : 'field'];
function tyGiftWhy(e, big) {
  const id = e.def, G = TY_LEAD.GIFT, g = tyS().gift[id] || [], last = g[big ? 1 : 0];
  if (big && tyC(id) >= TY_REL.CHOU_TIER.feud) return '結了怨，送不進去';
  if (last && day() - last < (big ? G.bigGap : G.smallGap)) return TY_LS.gift.gap;
  return P.gold < (big ? tyGiftBig(id) : G.small) ? '銀兩不夠' : '';
}
function tyGift(e, big, go) {
  const why = tyGiftWhy(e, big); if (why) return log(why, 'bad');
  if (!go) return actRing(10, big ? '送大禮' : '送小禮', () => tyGift(e, big, 1));
  const id = e.def, G = TY_LEAD.GIFT, L = TY_LS.gift, n = big ? tyGiftBig(id) : G.small, g = tyS().gift[id] || (tyS().gift[id] = [0, 0]);
  g[big ? 1 : 0] = day(); passTime(10, { safe: 1 });
  if (!big) { P.gold -= n; e.gold = (e.gold || 0) + n; tyAddFam(id, G.smallFam); say(e, '「哎，客氣什麼。」'); UI.emote(e, '♥'); log(tyFx(L.smallOk, { who: eName(e) }) + `（熟識 +${G.smallFam}）`, 'good'); UI.refresh(); return; }
  const t = tyTemper(id);
  if (tyRoll('gift', G.p[t])) {
    P.gold -= n; e.gold = (e.gold || 0) + n; tyAddQ(id, TY_REL.QING_SRC.gift, 'gift'); say(e, '「……這份情我記著。」'); UI.emote(e, '♥'); log(tyFx(L.bigOk, { who: eName(e) }), 'good');
    if (TY_OFFICIAL.includes(id) && tyRoll('seen', G.seen)) { log(L.seen, 'bad'); if (townHere()) favorAdd(-1, '送禮被看見'); }
  } else if (t === 'lian') {
    say(e, '「拿回去。」'); markOn(e, 'warn'); log(tyFx(L.lianNo, { who: eName(e) }), 'bad'); tyAddC(id, TY_REL.BAD.giftRefused, 'giftRefused');
    if (tyRoll('report', G.report)) { log(tyFx(L.report, { who: eName(e) }), 'bad'); addW('obstruct'); }
  } else { say(e, '「這個我不能收。」'); log(tyFx(L.yanNo, { who: eName(e) }), 'bad'); tyAddFam(id, G.yanFam); }
  UI.refresh();
}

/* ---------- 把柄與告發（舊版 4.3）：只有貪的人有把柄 ---------- */
const tyDirt = (id) => !!(S.ties && S.ties.dirt[id] === DEF[id].n);
function tyGotDirt(id, how) { if (tyDirt(id)) return; tyS().dirt[id] = DEF[id].n; log(`你拿到了${tyName(id)}的把柄（${how}）。帶去他的上級那裡告發。`, 'crime'); }
const tyUpOf = (id) => { const s = tySeat(id); return s && TY_UPB[s.up] && TY_UPB[s.up] !== id ? TY_UPB[s.up] : null; };
// ① 翻帳：夜裡摸進他的店，撞櫃台翻帳（跑條，被看見算擅闖）
function tyShopOwner(z) { const b = BLD[z]; if (!b || !b.id) return null; const d = SEAT_DEFS.find(d => NPC_BASE[d.id].shop === b.id && tyHeld(d.id) && !SEAT[d.id].kid); return d ? d.id : null; }
function tyLedger(x, y, go) {
  const z = ZN[K(x, y)], id = tyShopOwner(z); if (!id) return;
  if (!go) return actRing(30, '翻帳', () => tyLedger(x, y, 1), { crime: true });
  passTime(30, { safe: 1 }); crime('tres', {});
  if (tyTemper(id) === 'tan') { tyGotDirt(id, '翻帳'); if (!S.ties.ledger[id]) { S.ties.ledger[id] = 1; addItem('ledger', 1); P.inv[P.inv.length - 1].st = 'steal'; } UI.float(x, y, '帳冊', '#f2b441'); }
  else log(`${tyName(id)}的帳目清清楚楚，一筆一筆對得上。`);
  UI.refresh();
}
{ const IO0 = interactObj; interactObj = function (x, y) {
  const k = K(x, y), z = ZN[k];
  if (OB[k] === O.COUNTER && z >= 0 && outdoors() && bldClosed(z) && tyShopOwner(z) && !witnesses().some(w => ZN[K(w.x, w.y)] === z) && !tyDirt(tyShopOwner(z))) {
    const id = tyShopOwner(z); return UI.choice('櫃台', `${tyName(id)}的櫃台。抽屜裡收著帳本。`, [[`翻${tyName(id)}的帳（30 分）`, () => tyLedger(x, y)]]);
  }
  return IO0(x, y);
}; }
// ② 跟蹤他收錢：傍晚跟在他後面（跑條兩小時）；貪的人會在暗處收一包錢
function tyTail(e, go) {
  if (!go) return actRing(120, '跟蹤', () => tyTail(e, 1), { crime: true });
  passTime(120, { safe: 1 }); if (S.over) return; const id = e.def;
  if (tyRoll('noticed', 0.2)) { markOn(e, 'sus', 3000); say(e, '「你跟著我做什麼？」'); tyAddC(id, 1, '被他發現你在跟蹤'); return; }
  if (tyTemper(id) !== 'tan') { log(`你跟了${eName(e)} 2 小時。他買了壺酒就回去了，什麼也沒有。`); return; }
  const x = DIRS.map(([dx, dy]) => [e.x + dx, e.y + dy]).find(([x, y]) => passable(x, y) && !entAt(x, y) && !(P.x === x && P.y === y));
  if (x) { const m = mkNpc(DEF.ty_payer); m.x = x[0]; m.y = x[1]; m.tyGone = S.t + 30; S.ents.push(m); say(m, '「老規矩，這個月的。」'); }
  setTimeout(() => say(e, '「嗯。別讓人看見。」'), window.ACT_FAST ? 0 : 900);
  tyGotDirt(id, '跟蹤他收錢');
}
// ③ 問他的仇家：跟他同一處當差、或他的副手（對他一肚子怨氣）。你跟問的人要熟人以上
const tyFoesOf = (id) => SEAT_DEFS.filter(d => d.id !== id && tyHeld(d.id) && !SEAT[d.id].kid && (SEAT[id].dep === d.id || SEAT[d.id].dep === id || (NPC_BASE[id].shop && NPC_BASE[d.id].shop === NPC_BASE[id].shop) || tyUpOf(d.id) === id)).map(d => d.id);
function tyAskables(e) { return SEAT_DEFS.filter(d => d.id !== e.def && tyHeld(d.id) && tyFoesOf(d.id).includes(e.def) && !tyDirt(d.id)).map(d => d.id); }
function tyAsk(e, id) {
  actRing(20, '打聽', () => {
    passTime(20, { safe: 1 });
    if (tyTemper(id) === 'tan') { say(e, `「${tyName(id)}？哼，那人手腳不乾淨。」`); tyGotDirt(id, `${eName(e)}說溜了嘴`); }
    else { say(e, `「${tyName(id)}？規矩人，挑不出毛病。」`); log(`${eName(e)}說${tyName(id)}手腳乾淨。`); }
  });
}
// 告發：到他的上級那裡遞狀子（跑條 30 分）；成功率照舊版 4.3
function tyExposeP(id) {
  const E = TY_LEAD.EXPOSE, up = tyUpOf(id), s = tySeat(id), st = S.npc.seats[id];
  return clamp(E.base + (up && tyKnown(up) ? E.known : 0) + (s && s.faction && typeof repOf === 'function' && repOf(s.faction) >= E.rep[0] ? E.rep[1] : 0)
    + (S.ties.ledger[id] && countItem('ledger') ? E.ledger : 0) + (st.since !== undefined && day() - st.since >= E.long[0] ? E.long[1] : 0), E.lo, E.hi);
}
const tyAccusable = (up) => SEAT_DEFS.filter(d => tyUpOf(d.id) === up && tyDirt(d.id) && tyHeld(d.id) && !SEAT[d.id].kid && !(S.ties.arrest && S.ties.arrest.id === d.id)).map(d => d.id);
function tyExpose(up, id) {
  if (kTier(P.karma) === 'xiong') return log('兇名在外，沒人信你的狀子。', 'bad');
  actRing(30, '遞狀子', () => {
    passTime(30, { safe: 1 }); const E = TY_LEAD.EXPOSE, L = TY_LS.expose, ue = tyEnt(up);
    tyAddC(id, TY_REL.BAD.exposed, 'exposed', { fam0: 1 });
    if (tyRoll('expose', tyExposeP(id))) {
      if (ue) say(ue, '「拿人！」');
      const to = rnd() < E.jail ? 'jail' : 'wanted';
      log(tyFx(L.ok, { who: tyName(id), to: L.to[to] }), 'good');
      if (countItem('ledger')) takeItems('ledger', 1);
      lawDeed('expose_post', true); const t = SEAT[id].town; favorAdd(E.favor, '告發', t);
      tyArrestStart(id, to);
    } else {
      if (ue) say(ue, '「查無實據。」'); log(tyFx(L.fail, { who: tyName(id) }), 'bad'); tyAddC(id, TY_REL.BAD.exposeFail, 'exposeFail'); tyAddFam(up, E.failFam);
      if (tyRoll('bite', E.bite)) { log(tyFx(L.bite, { who: tyName(id) }), 'bad'); addW('obstruct'); }
    }
    delete S.ties.dirt[id]; UI.refresh();
  });
}
// 押人：兩個差役從衙門走到他面前，押著他走回衙門；到了才換人（人不在這張圖上就直接換）
const TY_JAIL = { huiyao: () => MAPS.wild.town.jail.pos, duyin: () => (MAPS.guandao.town && MAPS.guandao.town.jail ? MAPS.guandao.town.jail.pos : [10, 36]) };
function tyArrestStart(id, to) {
  const T = tyS(), e = tyEnt(id), town = SEAT[id].town, here = e && mapEnts(DEF[id].map || 'wild') === S.ents;
  if (!here) return tyArrestEnd(id, to);
  const j = TY_JAIL[town](); T.arrest = { id, to, st: 'go', t0: S.t, j };
  ['ty_cy1', 'ty_cy2'].forEach((k, i) => { const m = mkNpc(DEF[k]); placeNear(m, j[0] + i, j[1] + 1); m.tyArr = 1; S.ents.push(m); });
}
function tyArrestEnd(id, to) {
  const T = tyS(); T.arrest = null;
  for (let i = S.ents.length - 1; i >= 0; i--) if (S.ents[i].tyArr) S.ents.splice(i, 1);
  if (tyHeld(id)) { seatLeave(id, 'replace'); const c = S.npc.chron[S.npc.chron.length - 2]; if (c && c.ev === 'replace') c.cause = to === 'jail' ? 'exposed_jail' : 'exposed_wanted'; }
}
NPC_STR.cause.exposed_jail = '被告發下獄'; NPC_STR.cause.exposed_wanted = '被告發通緝';
// 押人的路：差役走到他面前 → 他跟著差役走回衙門
{ const A0 = anchorOf; anchorOf = function (d, h) {
  const a = S && S.ties && S.ties.arrest;
  if (a) { const e = tyEnt(a.id); if (e && (d.id === 'ty_cy1' || d.id === 'ty_cy2')) return a.st === 'go' ? [0, e.x + (d.id === 'ty_cy1' ? -1 : 1), e.y, 0] : [0, a.j[0], a.j[1], 0]; if (d.id === a.id && a.st === 'back') return [0, a.j[0], a.j[1] + 1, 0]; }
  if (d.id === 'ty_payer') return [0, P.x, P.y, 99];
  if (S && S.ties && S.ties.out[d.id] > S.t) { const inn = innOf(); return [0, inn.pos[0], inn.pos[1], 2]; }
  return A0(d, h);
}; }
function tyArrestTick() {
  const a = S.ties && S.ties.arrest; if (!a) return; const e = tyEnt(a.id), cy = S.ents.filter(x => x.tyArr);
  if (!e || !cy.length || S.t - a.t0 > 240) return tyArrestEnd(a.id, a.to);
  if (a.st === 'go' && cy.some(c => mdist(c, e) <= 1)) { a.st = 'back'; e.awake = S.t + 240; e.st = 'n'; say(cy[0], '「有人告你。跟我們走一趟。」'); setTimeout(() => say(e, '「冤枉啊！」'), window.ACT_FAST ? 0 : 900); markOn(e, 'warn', 4000); }
  else if (a.st === 'back' && mdist(e, { x: a.j[0], y: a.j[1] }) <= 2) tyArrestEnd(a.id, a.to);
}
// 送錢的人、押人的差役：臨時的人（存檔讀回來時照樣有 DEF）
DEF.ty_payer = { id: 'ty_payer', n: '送錢的人', role: '路人', job: 'trader', temper: 'quiet', lvl: 2, per: 2, look: { head: 'hood', hair: '#333', skin: 1, body: 'robe', cloth: '#3a3a40' }, pos: [0, 0], sched: [[0, 0, 0, 9]], lines: ['……'], tyTemp: 1 };
for (const k of ['ty_cy1', 'ty_cy2']) DEF[k] = { id: k, n: '差役', role: '差役', job: 'soldier', temper: 'alert', lvl: 9, per: 5, look: { head: 'helmet', hair: '#333', skin: k === 'ty_cy1' ? 0 : 2, body: 'armor', cloth: '#5a4a3a' }, pos: [0, 0], sched: [[0, 0, 0, 0]], lines: ['「公事，讓開。」'], brave: 1, tyTemp: 1 };
// 每一步：押人的場面、送錢的人走掉
{ const TP0 = tickPlayer; tickPlayer = function (o) {
  TP0(o); if (!S || S.over || !S.ties) return;
  tyArrestTick();
  for (let i = S.ents.length - 1; i >= 0; i--) { const m = S.ents[i]; if (m.tyGone && S.t > m.tyGone) S.ents.splice(i, 1); else if (m.tyArr && !S.ties.arrest) S.ents.splice(i, 1); }
}; }

/* ---------- 殺：夜裡上門（舊版 4.2）。他的店打烊、22:00–04:59 撞門：在不在照機率（同一晚固定），在就摸到他床邊 ---------- */
const tyNight = () => { const h = hour(); return h >= 22 || h < 5; };
function tyOwnerAtDoor(k) {
  const D0 = DOORS[k]; if (!D0 || D0.inner) return null; const z = D0.b;
  const d = SEAT_DEFS.find(d => d.bed && BIN[K(d.bed[0], d.bed[1])] === z && tyHeld(d.id) && !SEAT[d.id].kid && (DEF[d.id].map || 'wild') === mapId());
  return d ? d.id : null;
}
function tyPresent(id) {
  const T = tyS(); if (T.nv.d !== day() - (hour() < 5 ? 1 : 0)) T.nv = { d: day() - (hour() < 5 ? 1 : 0), r: {} };
  if (T.nv.r[id] === undefined) {
    const PR = TY_LEAD.PRESENT, dep = SEAT[id].dep, p = TY_ALLDAY.includes(id) ? PR.allDay : dep && tyHeld(dep) ? PR.deputy : PR.shut;
    T.nv.r[id] = tyRoll('present', p) ? 1 : 0;
  }
  return !!T.nv.r[id];
}
function tyNightVisit(id, k, go) {
  if (!go) return actRing(20, '摸進去', () => tyNightVisit(id, k, 1), { crime: true });
  const e = tyEnt(id), T = tyS();
  if (!e || !tyPresent(id)) {
    if (e && e.st === 's') { T.out[id] = S.t + 420; e.awake = S.t + 420; e.st = 'n'; }   // 這一晚他在外頭（客棧）過夜
    say([k % MW, (k / MW) | 0], '……'); return log(tyFx(TY_LS.nightNo, { who: tyName(id) }), 'bad');
  }
  const spot = DIRS.map(([dx, dy]) => [e.x + dx, e.y + dy]).find(([x, y]) => passable(x, y) && !entAt(x, y));
  if (!spot) return log('屋裡太窄，摸不到他身邊。', 'bad');
  P.x = spot[0]; P.y = spot[1]; T.nvT = id; passTime(20, { safe: 1 });
  log(`你摸進屋裡。${eName(e)}${e.st === 's' ? '睡得正熟' : '還醒著'}。`, 'crime');
  interactPanel(e); if (HEAD && HEAD.e === e) { HEAD.sub = 1; headRender(); }
}
{ const LP0 = UI.lockPrompt; UI.lockPrompt = function (kind, k, L) {
  LP0(kind, k, L); if (kind !== 'door' || !tyNight() || !HEAD || HEAD.kind !== 'obj') return;
  const id = tyOwnerAtDoor(k); if (!id) return;
  HEAD.opts.push({ label: `夜裡上門・找${tyName(id)}`, cls: 'crime', fn: () => tyNightVisit(id, k) }); headRender();
}; }

/* ---------- 舉薦（舊版 4.5）：外派的位子出缺時，到上級那裡推一個你熟的居民 ---------- */
const tyRecVacant = (up) => SEAT_DEFS.filter(d => SEAT[d.id].succ === 'appoint' && tyUpOf(d.id) === up && !tyHeld(d.id) && !(S.seatp && S.seatp.seat === d.id)).map(d => d.id);
// 候選：同一個鎮、居民（街上的人，不是差役）、熟人以上、見過三天以上、成年人
const tyRecCands = (town) => SEAT_DEFS.filter(d => SEAT[d.id].town === town && SEAT[d.id].tier === 'street' && !DEF[d.id].guard && !SEAT[d.id].kid && tyHeld(d.id) && tyKnown(d.id) && tyAdult(tyEnt(d.id))).map(d => d.id);
const tyRecP = (sp) => TY_LEAD.REC.p + TY_LEAD.REC.per * sp;
function tyRecommend(up, seat, who, sp) {
  if (sp && !tyCanSpend(up, sp)) return log('他不欠你那麼多人情。', 'bad');
  actRing(30, '舉薦', () => {
    passTime(30, { safe: 1 }); if (sp) tySpend(up, sp, 'rec');
    tyS().rec[seat] = { who, sp }; const ue = tyEnt(up); if (ue) say(ue, `「${tyName(who)}？我記下了。」`);
    log(tyFx(TY_LS.rec.ok, { who: tyName(who) }) + `（補${NPC_BASE[seat].role}時有 ${Math.round(tyRecP(sp) * 100)}% 由他接任）`, 'good');
  });
}
// 補人時：被舉薦的人照機率接任（副手升上來的不受影響）；他的居民位子再補一個新人
{ const SF0 = seatFill; seatFill = function (id) {
  const T = S.ties, R = T && T.rec[id]; if (T) delete T.rec[id];
  if (R && tyHeld(R.who) && SEAT[R.who].tier === 'street' && tyRoll('rec', tyRecP(R.sp))) return tyRecFill(id, R.who);
  SF0(id); if (T) tyInherit(id);
}; }
function tyRecFill(id, who, plain) {
  const N = S.npc, sc = N.seats[who], ce = tyEnt(who);
  if (!sc.p.n) { const b = NPC_BASE[who]; Object.assign(sc.p, { pid: N.next++, n: b.n, look: b.look, temper: temperKey(b), lines: b.lines }); }
  const person = sc.p, rec = tyS().p[who], keep = ce ? { v: Object.fromEntries(PERSON_KEYS.filter(k => ce[k] !== undefined).map(k => [k, ce[k]])) } : null;
  Object.assign(N.seats[id], { p: person, since: day(), until: null, act: null });
  Object.assign(sc, { p: null, last: person, pv: person.n, until: day() + 1 });
  if (ce) { ce.dead = 1; ce.deadT = S.t; }
  seatApply(); const e = seatEnt(id); if (e) seatEntReset(e, keep);
  chron(id, 'appoint');
  if (rec) { S.ties.p[id] = rec; delete S.ties.p[who]; }
  if (plain) return;
  tyAddFam(id, TY_REL.SRC.backed); tyAddQ(id, TY_REL.QING_SRC.backed, 'backed');
  log(tyFx(TY_LS.rec.win, { who: person.n, seat: NPC_BASE[id].role }), 'good');
  if (e) say(e, '「這份情記下了。」');
}

/* ---------- 空缺：店真的打烊（門上掛牌）；副手代理站櫃，但不簽新委託 ---------- */
const tyShopSeat = (sh) => SEAT_DEFS.find(d => NPC_BASE[d.id].shop === sh);
const tyVacant = (sh) => { const d = sh && tyShopSeat(sh); if (!d || !S || !S.npc) return false; const st = S.npc.seats[d.id]; return !st.p && !st.act && !(S.seatp && S.seatp.seat === d.id); };
{ const F0 = festShut; festShut = function (sh, t) { return F0(sh, t) || (tyVacant(sh) ? 'winter' : ''); }; }
{ const L0 = festShutLine; festShutLine = function (sh) { return L0(sh) || (tyVacant(sh) ? `${SHOPS[sh].n}的東家出缺，門上掛了「暫停營業」的牌子。` : ''); }; }
const tyActing = (id) => !!(S.npc && S.npc.seats[id] && !S.npc.seats[id].p && S.npc.seats[id].act);
{ const QT0 = questTake; questTake = function (q, giver) {
  const id = TY_BOARD[qTown(q)]; if (!giver && id && tyActing(id)) { log(`${NPC_BASE[id].role}出缺，代理的${DEF[S.npc.seats[id].act].n}不簽新委託。`, 'bad'); return false; }
  return QT0(q, giver);
}; }
{ const GT0 = guildTake; guildTake = function (f, id) {
  const w = (xzHere(f) || GUILD[f]).who; if (tyActing(w)) return `${NPC_BASE[w].role}出缺，代理的${DEF[S.npc.seats[w].act].n}不派新差事。`;
  return GT0(f, id);
}; }

/* ---------- 頭上的按鈕：「人情…」展開成第二排 ---------- */
Object.assign(HB, { ties: ['ui_rep', '人情'], ty_small: ['parcel', '小禮'], ty_big: ['ui_coin', '大禮'], ty_lodge: ['bedroll', '借宿'], ty_intro: ['scroll', '引薦'], ty_vouch: ['dogtag', '作保'],
  ty_repay: ['ui_coin', '還帳'], ty_tail: ['ui_explore', '跟蹤'], ty_ask: ['ui_rumor', '打聽'], ty_expose: ['scroll', '告發'], ty_rec: ['ui_rep', '舉薦'] });
function tyOpts(e) {
  const id = e.def, o = [], add = (act, label, extra, dis, cls, arg) => o.push({ act, label, extra, dis: !!dis, cls, arg }), G = TY_LEAD.GIFT;
  const gs = tyGiftWhy(e, 0), gb = tyGiftWhy(e, 1), t = tyChouTier(tyC(id));
  add('ty_small', '小禮', `${G.small} 兩・熟識 +${G.smallFam}・${G.smallGap} 日一次${gs ? '・' + gs : ''}`, gs);
  add('ty_big', '大禮', `${tyGiftBig(id)} 兩・人情 +1・收不收看他的性子${gb ? '・' + gb : ''}`, gb);
  if (tyDebt(id)) add('ty_repay', `還帳 ${tyDebt(id).n} 兩`, `第 ${tyDebt(id).due} 日前`, P.gold < tyDebt(id).n);
  if (tyGive(id).lodge) { const w = tyLodgeWhy(e); add('ty_lodge', '借宿', w || (tyOld(id) ? '老交情・不收錢' : '花 1 份人情'), w); }
  if (tyIntroF(e) && guildRank(tyIntroF(e)) < 0) { const w = tyIntroWhy(e); add('ty_intro', '請他引薦', w || `${GUILD[tyIntroF(e)].n}・花 1 份人情・入門的東西減半`, w); }
  const vw = tyVouchWhy(e); if (vw !== null) add('ty_vouch', '請他作保', vw || '花 1 份人情（之後你欠他 1 份）・三日內盤查說服 +25%', vw);
  const h = hour(); if (!tyDirt(id) && h >= 17 && h < 21 && (NPC_BASE[id].shop || TY_OFFICIAL.includes(id))) add('ty_tail', '跟蹤', '跟他 2 小時・看他收不收錢・可能被發現', 0, 'crime');
  const ask = tyKnown(id) ? tyAskables(e) : []; if (ask.length) add('ty_ask', `打聽${tyName(ask[0])}`, `${eName(e)}跟${tyName(ask[0])}處不來・問他手腳乾不乾淨`, 0, '', ask[0]);
  for (const v of tyAccusable(id)) add('ty_expose', `告發${tyName(v)}`, `成功率 ${Math.round(tyExposeP(v) * 100)}%・他一定知道是你`, 0, 'crime', v);
  const vac = tyRecVacant(id);
  if (vac.length) { const cs = tyRecCands(SEAT[vac[0]] ? SEAT[vac[0]].town : 'huiyao'); add('ty_rec', `舉薦・${NPC_BASE[vac[0]].role}`, cs.length ? `出缺中・推一個你熟的人（${cs.map(tyName).join('、')}）` : '你沒有熟到能舉薦的居民', !cs.length, '', vac[0]); }
  add('back', '收手');
  return o;
}
{ const TO0 = talkOpts; talkOpts = function (e, sub, atk) {
  if (sub === 3) return tyOpts(e);
  const o = TO0(e, sub, atk); if (sub || !tyNamed(e) || e.st === 's' || e.follow || e.down) return o;
  const i = o.findIndex(x => x.act === 'crime'); o.splice(i < 0 ? o.length : i, 0, { act: 'ties', label: '人情…', extra: tyMood(e.def) });
  return o;
}; }
const tyMood = (id) => { const c = tyChouTier(tyC(id)), t = tyTier(id), q = tyQ(id); return (c ? TY_STR.chou[c] : TY_STR.tier[t]) + (q ? `・人情 ${q > 0 ? '他欠你 ' + q : '你欠他 ' + -q}` : ''); };
Object.assign(WK_ON, {
  ties(e) { this.sub = this.sub === 3 ? 0 : 3; this.atk = 0; },
  ty_small(e) { tyGift(e, 0); this.line = lastLog(); }, ty_big(e) { tyGift(e, 1); this.line = lastLog(); },
  ty_repay(e) { tyRepay(e); this.line = lastLog(); }, ty_lodge(e) { tyLodge(e); headClose(); }, ty_intro(e) { tyIntro(e); this.line = lastLog(); this.sub = 0; },
  ty_vouch(e) { tyVouch(e); this.line = lastLog(); this.sub = 0; }, ty_tail(e) { tyTail(e); }, ty_ask(e, a) { tyAsk(e, a); },
  ty_expose(e, a) { tyExpose(e.def, a); },
  ty_rec(e, seat) {
    const cs = tyRecCands(SEAT[seat].town), up = e.def, opts = [];
    for (const w of cs) { opts.push([`推${tyName(w)}（${Math.round(tyRecP(0) * 100)}%）`, () => tyRecommend(up, seat, w, 0)]); for (let sp = 1; sp <= TY_LEAD.REC.max; sp++) if (tyCanSpend(up, sp)) opts.push([`推${tyName(w)}・花 ${sp} 份人情（${Math.round(tyRecP(sp) * 100)}%）`, () => tyRecommend(up, seat, w, sp)]); }
    headClose(); ACT_AT = [e.x, e.y]; UI.choice(`舉薦：${NPC_BASE[seat].role}`, `${NPC_BASE[seat].role}出缺。你推誰？`, opts); ACT_AT = null;
  }
});
// 「人情」那一排不是壞事：不畫眼睛
{ const EO0 = eyesOn; eyesOn = function () { if (HEAD && HEAD.sub === 3) { const s = HEAD.sub; HEAD.sub = 0; try { return EO0(); } finally { HEAD.sub = s; } } return EO0(); }; }

/* ---------- 交談時的態度：開口的口氣、頭上的小記號 ---------- */
const TY_TONE = { old: '（笑著迎上來）', known: '（點點頭）', rift: '（臉色一沉）', feud: '（冷冷地）', blood: '（瞪著你，手按在腰間）' };
function tyAttitude(id) { const c = tyChouTier(tyC(id)); if (c) return c; const t = tyTier(id); return t === 'old' || t === 'known' ? t : null; }
{ const GL0 = greetLine; greetLine = function (e) {
  const l = GL0(e); if (!tyNamed(e)) return l; const a = tyAttitude(e.def);
  if (a === 'rift' || a === 'feud') return TY_TONE[a] + (a === 'feud' ? '「又是你。」' : '「有事快說。」');
  if (a === 'blood') return TY_TONE.blood + '「你還敢來？」';
  return a ? TY_TONE[a] + l : l;
}; }
{ const IP0 = interactPanel; interactPanel = function (e, line) {
  IP0(e, line); if (!tyNamed(e) || e.down) return;
  const a = tyAttitude(e.def); if (a) markOn(e, 'ty_' + a, 3200);
  if (tyC(e.def)) tyInform(e);
}; }

/* ---------- 每天清晨：仇淡掉、賒帳逾期、不在家的人回來 ---------- */
{ const DW0 = dawn; dawn = function () {
  DW0(); if (!S.ties) return; const T = S.ties, d = day(), DC = TY_REL.DECAY;
  for (const id in T.p) { const r = T.p[id]; if (r.c > 0 && r.c < DC.chouKeep && d - r.cd >= DC.chouEvery) { r.c--; r.cd = d; } }
  for (const id in T.debt) {
    if (T.debt[id].due >= d) continue; const n = T.debt[id].n; delete T.debt[id]; if (!DEF[id]) continue;
    const B = TY_REL.BAD.creditLate; tyAddQ(id, -1, 'creditLate'); tyAddC(id, B[0], 'creditLate'); tyAddFam(id, B[1]);
    log(tyFx(TY_STR.log.late, { name: tyName(id) }) + `（${n} 兩的帳勾銷了）`, 'bad');
  }
  for (const id in T.out) if (T.out[id] < S.t) delete T.out[id];
  if (T.vouch && T.vouch.until < d) T.vouch = null;
}; }
