'use strict';
/* 第 39 批 9B 勢力差事：每個勢力每天清晨換兩件自己才發的差事，在這家的差事牌（一塊牌子，或管事的人頭上的「差事」）看、接、交。
 * 介面（docs/specs/batch39/api_9B.md）：
 *   fqFac(f, { n, ic, rep(), add(n, why) })   勢力（FAC 裡有的不用登，黑水盟由 facq_base.js 登）
 *   fqTpl(id, { f, n, kind, min, w, days, pay, rep, gift, foe, say, gen(c) → t, … })   一件差事的樣板
 *   fqBoard(id, { f, m, who | x,y, n })   一塊差事牌：掛在人身上（who）或地上一塊牌子（x, y）
 * 種類（kind）：at 到某處做一件事（夜哨、查貨、收賬…）、kill 打倒幾隻、give 交幾樣東西、carry 帶一樣東西到某處、lead 帶一個人回營。
 * 接了的差事放進 S.quests（kind 'fq'、town 'fq'：quest.js 的換日不碰它），右欄委託列前面掛這家的徽，追蹤箭頭接 guide.js gdQuestGo。
 * 存檔 S.fq = { d 牌子是哪天的, of { 勢力: [當天兩件] }, took { 勢力: [接過的鍵] }, seen { 勢力: 看過哪天的牌 }, n { done, fail } }；差事本身在 S.quests。
 * 測試鉤：window.FQ_AMBUSH（押貨換圖遇劫的機率，預設 0.25）。 */
const FQ_T = {}, FQ_B = {}, FQ_F = {};
const FQ_N = 2, FQ_FAIL = 1;   // 每天每家幾件；逾期或放棄扣幾點聲望
function fqFac(f, o) { FQ_F[f] = Object.assign({ n: FAC[f] ? FAC[f].name : f, ic: FAC[f] ? FAC[f].ic : 'ui_rep', rep: () => repOf(f), add: (n, why) => facRep(f, n, why) }, FQ_F[f], o); return FQ_F[f]; }
const fqF = (f) => FQ_F[f] || fqFac(f);
function fqTpl(id, o) { FQ_T[id] = Object.assign({ id, w: 1, min: 0, days: 2, pay: 10, rep: 1, need: 1 }, o); fqF(o.f); return FQ_T[id]; }
function fqBoard(id, o) { FQ_B[id] = Object.assign({ id }, o); fqF(o.f); return FQ_B[id]; }

/* ---------- 每天的牌子 ---------- */
const fqDay = () => (S ? Math.floor((S.t - 360) / 1440) + 1 : 0);   // 清晨 06:00 換牌
function fqS() {
  const X = S.fq || (S.fq = {}); for (const k of ['of', 'took', 'seen', 'n']) if (!X[k]) X[k] = {};
  if (X.d !== fqDay()) { X.d = fqDay(); X.of = {}; X.took = {}; }
  return X;
}
// 這家今天的兩件（照世界種子與日子擲，讀檔、換圖都一樣）
function fqOffers(f) {
  const X = fqS(); if (X.of[f]) return X.of[f];
  const d = X.d, pool = Object.values(FQ_T).filter(T => T.f === f && (!T.ok || T.ok())), out = [];
  for (let i = 0; i < FQ_N && pool.length; i++) {
    const r = (j) => wr('fq:' + f + ':' + i, d, j), ws = pool.map(T => [T.id, T.w]);
    let u = r(0) * ws.reduce((s, x) => s + x[1], 0), id = ws[0][0]; for (const [k, w] of ws) if ((u -= w) < 0) { id = k; break; }
    const T = FQ_T[id]; pool.splice(pool.indexOf(T), 1);
    const c = { f, d, r, pick: (a, j) => a[Math.floor(r(10 + (j || 0)) * a.length) % a.length] };
    const t = T.gen ? T.gen(c) : {}; if (!t) continue;
    out.push({ k: id + ':' + d, id, t });
  }
  return (X.of[f] = out);
}
const fqOpen = (f) => fqOffers(f).filter(o => !(fqS().took[f] || []).includes(o.k));
const fqMine = (f) => (S && S.quests ? S.quests.find(q => q.fq && q.f === f && q.status === 'active') : null) || null;
const fqAll = () => (S && S.quests ? S.quests.filter(q => q.fq && q.status === 'active') : []);
const fqNew = (f) => fqOpen(f).length > 0 && fqS().seen[f] !== fqS().d;
const fqRepOf = (f) => fqF(f).rep();
const fqRepAdd = (f, n, why) => { if (n) fqF(f).add(n, why); };
const fqName = (f) => fqF(f).n;
const fqIcon = (f) => icoURL(fqF(f).ic);

/* ---------- 地點：{ m, x, y, n }；人的牌子在哪 ---------- */
const fqBoardsOf = (f) => Object.values(FQ_B).filter(B => B.f === f);
function fqBoardAt(B) {
  if (B.x != null) return { m: B.m, x: B.x, y: B.y, n: B.n };
  const e = mapId() === B.m && S.ents.find(x => x.def === B.who && !x.dead), d = DEF[B.who];
  return e ? { m: B.m, x: e.x, y: e.y, n: B.n } : { m: B.m, x: d ? d.pos[0] : 0, y: d ? d.pos[1] : 0, n: B.n };
}
// 別張圖的一塊同家的牌（送東西用）：照差事自己的種子挑
function fqOther(f, notMap, u) { const L = fqBoardsOf(f).filter(B => B.m !== notMap && B.away !== 1); return L.length ? L[Math.floor(u * L.length) % L.length] : null; }
const fqWhere = (q) => q.t.at ? `${MAPS[q.t.at.m] ? MAPS[q.t.at.m].name : ''}・${q.t.at.n}` : q.t.to ? `${MAPS[FQ_B[q.t.to].m].name}・${FQ_B[q.t.to].n}` : q.t.where || '';
// 記號的格子：第一次到那張圖時找一格空的（原格可以就原格）並記住
function fqSpot(a) {
  if (a.fix) return [a.x, a.y];
  const ok = (x, y) => inb(x, y) && passable(x, y) && !OB[K(x, y)] && !ROAD[K(x, y)] && !entAt(x, y) && !(P.x === x && P.y === y);
  let p = ok(a.x, a.y) ? [a.x, a.y] : null;
  for (let r = 1; r <= 4 && !p; r++) for (let dy = -r; dy <= r && !p; dy++) for (let dx = -r; dx <= r; dx++) if (Math.abs(dx) + Math.abs(dy) === r && ok(a.x + dx, a.y + dy)) { p = [a.x + dx, a.y + dy]; break; }
  if (!p) return null;
  a.x = p[0]; a.y = p[1]; a.fix = 1; return p;
}

/* ---------- 接、做、交 ---------- */
// 有幾處可選的（t.alts：[[圖, x, y, 名, 交給誰]]）：照牌子所在的圖挑那一處，沒有就用擲到的
// t.loc：{牌子的圖: 要蓋掉的欄位}，整組換掉（例：清獸巢在哪塊牌子接就清附近的窩）
function fqLocal(t, m) {
  if (!t.alts && !t.loc) return t; const a = (t.alts || []).find(x => x[0] === m), o = Object.assign({}, t); delete o.alts; delete o.loc;
  if (a) { o.at = { m: a[0], x: a[1], y: a[2], n: a[3] }; if (a[4]) o.to = a[4]; }
  if (t.loc && t.loc[m]) Object.assign(o, t.loc[m]);
  return o;
}
// 為什麼接不了（'' ＝接得了）
function fqWhy(f, o) {
  const T = FQ_T[o.id], v = fqRepOf(f);
  if (fqMine(f)) return `手上已有一件${fqName(f)}的差事`;
  if (v < T.min) return `${fqName(f)}聲望不夠：要 ${T.min}，還差 ${r2(T.min - v)}`;
  if (o.t.dep && P.gold < o.t.dep) return `押金 ${o.t.dep} 兩，銀兩不夠`;
  return '';
}
const fqPayText = (T, t) => [`${t.pay || T.pay} 兩`, `${fqName(T.f)}聲望 +${T.rep}`].concat(T.gift ? [`${ITEMS[T.gift[0]].n} ×${T.gift[1]}`] : []).join('・');
const fqFoeText = (T) => Object.entries(T.foe || {}).map(([g, n]) => `${fqName(g)}聲望 −${n}`).join('、');
function fqTake(f, k, bid) {
  const o = fqOpen(f).find(x => x.k === k); if (!o) return '';
  const why = fqWhy(f, o); if (why) { log(why + '。', 'bad'); return why; }
  const B = FQ_B[bid] || fqBoardsOf(f)[0], T = FQ_T[o.id], t = JSON.parse(JSON.stringify(wjmFarT(f, o, B))), d = day();
  if (t.to && FQ_B[t.to] && FQ_B[t.to].m === B.m) { const nb = fqOther(f, B.m, wr('fqto:' + k, d, 1)); if (nb) t.to = nb.id; }   // 送到別張圖的那一家
  const q = { id: 'fq' + (++S.uid), town: 'fq', kind: 'fq', fq: T.id, f, bd: B.id, title: t.title || T.n, need: t.need || T.need, prog: 0, status: 'active', taken: d, due: d + (t.days || T.days) - 1,
    reward: t.pay || T.pay, fm: 1, t };
  q.where = fqWhere(q);
  if (t.dep) P.gold -= t.dep;
  if (T.kind === 'carry') { addItem(t.item, q.need, t.st || 0); }
  S.quests.push(q); (fqS().took[f] = fqS().took[f] || []).push(k);
  log(`接下${fqName(f)}的差事：${q.title}（第 ${q.due} 日前）。`, 'good');
  if (T.took) T.took(q);
  UI.refresh(); return '';
}
function fqDone(q, line) { if (q.ok) return; q.ok = 1; q.prog = q.need; log(line || `差事「${q.title}」辦好了，回${fqName(q.f)}交差。`, 'good'); UI.float(P.x, P.y, '辦好了', '#8fd07f'); UI.refresh(); }
// 交差：辦好了的在同一家任何一塊牌子交；送東西的在目的地交
function fqClaim(q, bid) {
  const T = FQ_T[q.fq]; if (!q || q.status !== 'active') return '';
  if (T.kind === 'give') { if (countItem(q.t.item) < q.need) return '東西還不夠'; takeItems(q.t.item, q.need); }
  else if (T.kind === 'carry' && q.t.to) { if (q.t.to !== bid) return ''; if (countItem(q.t.item) < q.need) return `${ITEMS[q.t.item].n}少了，交不了`; takeItems(q.t.item, q.need); }
  else if (!q.ok) return '';
  const pay = q.reward + (q.t.dep || 0) + (q.t.bonus || 0);
  q.status = 'claimed'; P.gold += pay; S.stats.bounties = (S.stats.bounties || 0) + 1; gainProf('yi', 4);
  log(`交了差事「${q.title}」，得銀 ${pay} 兩${q.t.dep ? '（含押金）' : ''}。`, 'good');
  fqRepAdd(q.f, T.rep, '交了差事');
  if (T.gift) addItem(T.gift[0], T.gift[1]);
  for (const [g, n] of Object.entries(T.foe || {})) fqRepAdd(g, -n, `${fqName(g)}知道你替${fqName(q.f)}辦事`);
  if (T.claimed) T.claimed(q);
  fqS().n.done = (fqS().n.done || 0) + 1;
  S.quests.splice(S.quests.indexOf(q), 1); fqCrewOff(q); UI.refresh(); return '';
}
function fqFail(q, why) {
  if (!q || q.status !== 'active') return;
  S.quests.splice(S.quests.indexOf(q), 1); fqCrewOff(q);
  const T = FQ_T[q.fq]; if (T.kind === 'carry') takeItems(q.t.item, countItem(q.t.item));   // 東西交回去（押金不退）
  log(`差事「${q.title}」${why}。`, 'bad'); fqRepAdd(q.f, -FQ_FAIL, '差事沒辦成');
  fqS().n.fail = (fqS().n.fail || 0) + 1; UI.refresh();
}
const fqReady = (q, bid) => { const T = FQ_T[q.fq]; return T.kind === 'give' ? countItem(q.t.item) >= q.need : T.kind === 'carry' && q.t.to ? (bid ? q.t.to === bid : true) && countItem(q.t.item) >= q.need : !!q.ok; };
// 在這塊牌子交得了嗎：送到某家的在目的地交，其餘回同一家任何一塊牌子
const fqCanClaim = (q, bid) => fqReady(q, bid) && (FQ_T[q.fq].kind === 'carry' && q.t.to ? q.t.to === bid : FQ_B[bid] && FQ_B[bid].f === q.f);
// 每天：過期的算沒辦成
function fqDaily() { if (!S || !S.quests) return; fqS(); for (const q of fqAll()) if (q.due < day()) fqFail(q, '逾期，沒辦成'); }
{ const D0 = dawn; dawn = function () { D0(); if (S && !S.over) fqDaily(); }; }

/* ---------- 地上的記號：到某處做事（at）、帶傷兵（lead） ---------- */
function fqUse(q, go) {
  const T = FQ_T[q.fq], t = q.t; if (q.ok) return;
  if (T.use) return T.use(q, go);   // 改掛的舊玩法：撞記號照舊玩法走（fach_*.js）
  if (T.kind === 'carry') {   // 送到某處的貨點
    if (countItem(t.item) < q.need) return log(`${ITEMS[t.item].n}少了，交不了。`, 'bad');
    takeItems(t.item, q.need); q.t.handed = 1; return fqDone(q, T.doneLine);
  }
  if (t.night && !(hour() >= 20 || hour() < 4)) return log(`${T.act || '這件事'}要入夜才做（20:00 以後）。`, 'bad');
  if (T.pick && !go) return UI.choice(q.title, T.pickText || '', T.pick.map(([label, fn]) => [label, () => fn(q)]));
  const mins = t.night && T.dawnEnd ? ((300 - S.t % 1440) + 1440) % 1440 : Math.round((t.hrs || T.hrs || 1) * 60);
  actRing(mins, T.act || '做事', () => {
    if (!passTime(mins, { fat: T.fat || 1 })) return log('被打斷了，差事沒做完。', 'bad');
    if (T.kind === 'lead') return fqLead(q);
    if (T.prof) gainProf(T.prof, 4);
    fqDone(q, T.doneLine);
  });
}
// 帶傷兵：包紮好了他跟著你走，走到這家的牌子旁邊就算數
DEF.fq_hurt = { id: 'fq_hurt', n: '受傷的兵', role: '破曉的傷兵', job: 'soldier', temper: 'mild', lvl: 3, per: 2, look: { head: 'short', hair: '#2a2622', skin: 2, body: 'leather', cloth: '#6a4a2a', pants: '#3a2e24' },
  pos: [0, 0], sched: [[0, 0, 0, 0]], lines: ['「慢點……腿上這一刀不淺。」', '「營就在前頭，我認得路。」', '「謝了，兄弟。」'] };
function fqLead(q) {
  const e = mkNpc(DEF.fq_hurt); e.id = 'fqh' + q.id; e.fqq = q.id; e.follow = 1; S.ents.push(e); placeNear(e, P.x, P.y);
  q.t.led = 1; say(e, '「能走了。扶我回營。」'); log(`傷兵包紮好了，跟著你走。帶他到${FQ_B[q.t.to] ? FQ_B[q.t.to].n : '營裡'}。`, 'good'); UI.refresh();
}
const fqLeadEnt = (q) => S.ents.find(e => e.fqq === q.id && !e.dead);
function fqCrewOff(q) { S.ents = S.ents.filter(e => e.fqq !== q.id); }
function fqTick() {
  if (!S || !S.quests) return;
  for (const q of fqAll()) {
    const T = FQ_T[q.fq];
    if (T.kind === 'give') q.prog = Math.min(q.need, countItem(q.t.item));
    if (T.kind === 'carry' && !q.ok) q.prog = Math.min(q.need, countItem(q.t.item));
    if (T.kind === 'lead' && q.t.led && !q.ok) {
      const e = fqLeadEnt(q);
      if (!e) { q.t.led = 0; log('傷兵沒跟上，回原處找他。', 'bad'); continue; }
      const B = FQ_B[q.t.to], a = B && fqBoardAt(B);
      if (a && a.m === mapId() && mdist(e, a) <= 4) { fqCrewOff(q); fqDone(q, `傷兵送到了${B.n}。`); }
    }
  }
}
{ const M0 = mapTick; mapTick = function (o) { M0(o); if (S && S.t % 10 === 0) fqTick(); }; }
// 地上的牌子與記號：每格畫面對一次（照 hwx_fest.js hwxObjs，地圖換了自己重擺）
function fqMarks() {
  const out = [];
  for (const B of Object.values(FQ_B)) if (B.x != null && B.m === CUR_MAP) out.push([B.x, B.y, O.FQ_BOARD, (FQ_BOARD_V[B.f] || 0) * 2 + (fqNew(B.f) ? 1 : 0)]);
  for (const q of fqAll()) {
    const T = FQ_T[q.fq], a = q.t.at;
    if (!a || a.m !== CUR_MAP || q.ok || q.t.led || (T.kind === 'carry' && q.t.handed)) continue;
    const p = fqSpot(a); if (p) out.push([p[0], p[1], O.FQ_MARK, FQ_MARK_V[q.t.mk || T.mk] || 0]);
  }
  return out;
}
{ const fs0 = festSync; festSync = function () { fs0(); if (!S || !P || !OB) return; hwxObjs('fq', fqMarks()); }; }
const fqAtCell = (x, y) => fqAll().find(q => q.t.at && q.t.at.m === CUR_MAP && q.t.at.x === x && q.t.at.y === y && q.t.at.fix);
Object.assign(ODEF[O.FQ_MARK], {
  use(x, y) { const q = fqAtCell(x, y); if (!q) return; fqUse(q); },   // 撞的那一下 objBump 已經問過「再撞一下」，這裡不再問（問兩次會永遠做不成）
  hint(k, x, y) {
    const q = fqAtCell(x, y); if (!q) return null; const T = FQ_T[q.fq], night = q.t.night && !(hour() >= 20 || hour() < 4);
    return { how: '撞上去', act: T.kind === 'carry' ? `交${ITEMS[q.t.item].n}` : T.act || '做事', t: T.kind === 'carry' ? '' : q.t.night && T.dawnEnd ? '到天亮' : `${q.t.hrs || T.hrs || 1} 小時`, st: `${fqName(q.f)}的差事：${q.title}${night ? '・入夜才做' : ''}`, off: night };
  }
});
const fqBoardCell = (x, y) => Object.values(FQ_B).find(B => B.m === CUR_MAP && B.x === x && B.y === y);
Object.assign(ODEF[O.FQ_BOARD], {
  use(x, y) { const B = fqBoardCell(x, y); if (B) fqPanel(B.id); },
  hint(k, x, y) { const B = fqBoardCell(x, y); if (!B) return null; const n = fqOpen(B.f).length, m = fqMine(B.f);
    return { how: '撞上去', act: `看${fqName(B.f)}的差事`, t: '', st: [n ? `今天 ${n} 件可接${fqNew(B.f) ? '（有新的）' : ''}` : '今天的接完了', m && fqReady(m, B.id) ? '有一件可交' : ''].filter(Boolean).join('，'), off: false }; }
});
// 打倒的
KILL_HOOKS.push((e) => {
  if (e.k !== 'mon' || !S || !S.quests) return;
  const id = (FOE[e.mon] && FOE[e.mon].base) || e.mon;
  for (const q of fqAll()) {
    const T = FQ_T[q.fq]; if (T.kind !== 'kill' || q.ok || !q.t.foes.includes(id) || (q.t.m && q.t.m !== mapId())) continue;
    q.prog = Math.min(q.need, q.prog + 1); if (q.prog >= q.need) fqDone(q, T.doneLine);
  }
});
// 押貨：帶著貨換到野外的圖，有機會被劫道的盯上
{ const G0 = gotoMap; gotoMap = function (id, x, y) {
  const r = G0.apply(this, arguments);
  const q = fqAll().find(q => q.t.ambush && !q.ok && countItem(q.t.item) > 0);
  if (q && MAPS[id] && MAPS[id].out && !townHere() && rnd() < (window.FQ_AMBUSH != null ? window.FQ_AMBUSH : 0.25)) {
    let n = 0; for (const [dx, dy] of [[4, 2], [-4, -2], [3, -3]]) { const p = freeNear(P.x + dx, P.y + dy); if (p && n < 2) { spawnFoe('bandit', p[0], p[1]); n++; } }
    if (n) log('路邊竄出兩個劫道的，盯著你背上的貨。', 'bad');
  }
  return r;
}; }

/* ---------- 掛到現成的委託：右欄、說明、指路 ---------- */
{ const R0 = questReady; questReady = function (q) { return q && q.fq ? fqReady(q) : R0(q); }; }
{ const G0 = gdQuestGo; gdQuestGo = function (q) { return q && q.fq ? fqGo(q) : G0(q); }; }
function fqGo(q) {
  const T = FQ_T[q.fq];
  if (q.ok || (T.kind === 'give' && fqReady(q))) { const L = fqBoardsOf(q.f), B = L.find(b => b.m === mapId()) || FQ_B[q.bd] || L[0]; return B ? fqBoardAt(B) : null; }
  if (T.kind === 'carry' && q.t.to) return fqBoardAt(FQ_B[q.t.to]);
  if (T.kind === 'lead' && q.t.led) return fqBoardAt(FQ_B[q.t.to]);
  if (q.t.at) return { m: q.t.at.m, x: q.t.at.x, y: q.t.at.y, n: q.t.at.n };
  if (q.t.go) return q.t.go;
  return null;
}
{ const T0 = TIPS.qh; TIPS.qh = (id) => {
  const q = S.quests.find(x => String(x.id) === id); if (!q || !q.fq) return T0(id);
  const T = FQ_T[q.fq];
  return { t: q.title, rows: [['誰給的', `${fqName(q.f)}（${FQ_B[q.bd] ? FQ_B[q.bd].n : '差事牌'}）`], ['去哪', q.where || '—'], ['做什麼', T.say || T.n], ['給什麼', fqPayText(T, q.t)], ['期限', questDueText(q)]],
    fix: fqReady(q) ? `可以交了：回${fqName(q.f)}的差事牌。` : '' };
}; }
document.head.insertAdjacentHTML('beforeend', `<style>
#qhud .qh img.fqem { width: 14px; height: 14px; image-rendering: pixelated; vertical-align: -2px; margin-right: 3px; }
.fqp .say { color: var(--paper); font: 14px var(--f-story); margin: 6px 0; } .fqp .foe { color: #f0a090; } .fqp .why { color: var(--danger); }
.fac .fqnow { grid-column: 2 / 4; font-size: 12px; color: var(--muted); } .fac .fqnow b { color: var(--paper); font-weight: 500; }
</style>`);
{ const H0 = renderQuestHUD; renderQuestHUD = function () {
  H0.apply(this, arguments);
  for (const q of fqAll()) { const sp = document.querySelector(`#qhud [data-tip="qh:${q.id}"] > span`); if (sp && !sp.querySelector('.fqem')) sp.insertAdjacentHTML('afterbegin', `<img class="fqem" src="${fqIcon(q.f)}" alt="">`); }
}; }
// 勢力面板：每家的卡上多一行「眼下的差事」；黑水盟沒有卡的補一張小卡
const fqNowLine = (f) => { if (!FQ_F[f] || !fqBoardsOf(f).length) return ''; const q = fqMine(f);
  return `<div class="fqnow">眼下的差事：${q ? `<b>${esc(q.title)}</b>・${fqReady(q) ? '可以交了' : questDueText(q)}` : `沒有・今天牌上還有 ${fqOpen(f).length} 件`}</div>`; };
{ const C0 = facCardHTML; facCardHTML = function (f) { const h = C0(f), l = fqNowLine(f); return l ? h.replace(/<\/div>$/, l + '</div>') : h; }; }
{ const T0 = facTabRep; facTabRep = function () {
  let h = T0(); for (const f in FQ_F) if (!FAC_IDS.includes(f) && (fqS().seen[f] || fqMine(f)))
    h += `<div class="fcard"><img class="fem" src="${fqIcon(f)}" alt=""><div><div class="fnm"><b>${fqName(f)}</b><span>聲望 ${Math.floor(fqRepOf(f))}</span></div></div><div class="fhow"></div>${fqNowLine(f)}</div>`;
  return h;
}; }

/* ---------- 差事牌的面板 ---------- */
function fqPanel(bid) {
  const B = FQ_B[bid], f = B.f; fqS().seen[f] = fqS().d; fqDaily();
  openPanel({ live: 1, sel: null,
    list() { const m = fqMine(f); return (m ? [{ q: m }] : []).concat(fqAll().filter(q => q.f !== f && q.t.to === bid).map(q => ({ q }))).concat(fqOpen(f).map(o => ({ o }))); },
    cur() { const l = this.list(); return l.find(x => (x.q ? x.q.id : x.o.k) === this.sel) || l[0] || null; },
    render() {
      const l = this.list(), c = this.cur();
      const row = (x) => { const T = FQ_T[x.q ? x.q.fq : x.o.id], t = x.q ? x.q.t : wjmFarT(f, x.o, B), id = x.q ? x.q.id : x.o.k, lock = x.o && fqRepOf(f) < T.min;
        return `<button class="it${x === c ? ' sel' : ''}" type="button" data-act="sel" data-arg="${id}"><img src="${fqIcon(T.f)}" alt=""><span>${esc(x.q ? x.q.title : t.title || T.n)}${x.q ? (fqCanClaim(x.q, bid) ? '<span class="eq">可交差</span>' : '<span class="qa">已接</span>') : lock ? `<span class="qa">聲望 ${T.min}</span>` : ''}</span><span class="q">${x.q ? questDueText(x.q) : `${t.days || T.days} 天內`}</span><span class="p">${t.pay || T.pay} 兩</span></button>`; };
      const rows = l.map(row).join('') || `<div class="empty">今天的差事接完了，明早換新的。</div>`;
      let det = '<p class="note">選一件看內容。</p>';
      if (c) {
        const T = FQ_T[c.q ? c.q.fq : c.o.id], t = c.q ? c.q.t : wjmFarT(f, c.o, B), acts = [], why = c.o ? fqWhy(f, c.o) : '';
        if (c.o) acts.push(optHTML({ act: 'take', label: '接下', extra: why || `${t.days || T.days} 天內辦好`, dis: !!why }));
        if (c.q && fqCanClaim(c.q, bid)) acts.push(optHTML({ act: 'claim', label: FQ_T[c.q.fq].kind === 'carry' && c.q.t.to ? `交${ITEMS[c.q.t.item].n}` : '交差', extra: fqPayText(T, t) }));
        if (c.q && c.q.f === f) acts.push(optHTML({ act: 'drop', label: '放棄', extra: `${fqName(f)}聲望 −${FQ_FAIL}`, cls: 'danger' }));
        const st = [['差事', esc(c.q ? c.q.title : t.title || T.n)], ['地點', esc(c.q ? c.q.where : t.to && FQ_B[t.to] && FQ_B[t.to].m === B.m ? wjmTo(f, c.o.k, B, t) : fqWhere({ t }) || '—')], ...wjmFarRow(c, f, B, t),
          ['報酬', fqPayText(T, t)], ['門檻', T.min ? `${fqName(f)}聲望 ${T.min}` : '沒有']];
        if (t.dep) st.push(['押金', `${t.dep} 兩，交差時退`]);
        if (c.q) st.push(['進度', `${questHave(c.q)}／${c.q.need}`]);
        const foe = fqFoeText(T);
        det = `<div class="dt-h"><img src="${fqIcon(T.f)}" alt=""><b>${esc(c.q ? c.q.title : t.title || T.n)}</b><small>${fqName(T.f)}</small></div>
<p class="say">${hl(T.say || '')}</p><div class="stats qst">${st.map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join('')}</div>
<p class="note">${foe ? `<span class="foe">會得罪：${foe}。</span>` : ''}逾期或放棄：${fqName(f)}聲望 −${FQ_FAIL}${T.kind === 'carry' ? '，東西交回、押金不退' : ''}。${T.note ? hl(T.note) : ''}</p>${acts.length ? `<div class="acts">${acts.join('')}</div>` : ''}`;
      }
      return { title: `${esc(B.n)}・差事<small>${fqName(f)}・聲望 ${Math.floor(fqRepOf(f))}・每天清晨換兩件・一次接一件</small>`, cls: 'wide fqp', body: `<div class="qb"><div class="list">${rows}</div><div class="detail">${det}</div></div>` };
    },
    key(code) { const l = this.list(), i = l.indexOf(this.cur()), n = code === 'ArrowDown' || code === 'KeyS' ? 1 : code === 'ArrowUp' || code === 'KeyW' ? -1 : 0;
      if (!n || !l.length) return false; const x = l[clamp(i + n, 0, l.length - 1)]; this.sel = x.q ? x.q.id : x.o.k; renderPanel(); return true; },
    on: {
      sel(id) { this.sel = id; },
      take() { const c = this.cur(); if (c && c.o) { fqTake(f, c.o.k, bid); this.sel = null; } },
      claim() { const c = this.cur(); if (c && c.q) { fqClaim(c.q, bid); this.sel = null; } },
      drop() { const c = this.cur(); if (c && c.q) { fqFail(c.q, '放棄了'); this.sel = null; } }
    } });
}

/* ---------- 掛在人身上的牌子：頭上多一個「差事」 ---------- */
const fqBoardOf = (e) => Object.values(FQ_B).find(B => B.who && B.who === e.def && B.m === mapId());
HB.fq_open = ['ui_quest', '差事'];
{ const to0 = talkOpts; talkOpts = function (e, sub, atk) {
  const o = to0(e, sub, atk); if (sub || e.k !== 'npc' || e.st === 's' || isHostile(e)) return o;
  const B = fqBoardOf(e); if (!B) return o;
  const n = fqOpen(B.f).length, m = fqMine(B.f), give = fqAll().some(q => q.t.to === B.id && fqReady(q, B.id));
  const ti = o.findIndex(x => x.act === 'trade');   // 有買賣的人：差事排在買賣後面，數字鍵 2 還是買賣
  o.splice(ti >= 0 ? ti + 1 : Math.min(1, o.length), 0, { act: 'fq_open', label: `${fqName(B.f)}的差事`, extra: give ? '有東西要交' : m && fqCanClaim(m, B.id) ? '可以交差' : n ? `今天 ${n} 件` : '今天接完了' });
  return o;
}; }
{ const ip0 = interactPanel; interactPanel = function (e, line) {
  ip0(e, line); const B = HEAD && HEAD.e === e && HEAD.on && fqBoardOf(e); if (B) HEAD.on.fq_open = () => { headClose(); fqPanel(B.id); };
}; }
