'use strict';
/* V2-FB 邪派共用框架（舊版 js/evil.js、js/evil_data.js 的 D.EVIL）：門路 → 投名狀 → 入夥；三階、門功；記號與四種被認出來（進城盤查、目擊者、
 * 身分已曝、正派的門口）；脫離與追殺；交帳。各派登記成一個物件：EVIL.qq（evil_qq.js），之後的黑水盟、九幽殿、拜裂教照同一個形狀補。
 * 存檔 S.evil（讀檔補預設，S.v 不動）。面板、狀態牌、說明頁在 panel_evil.js。 */

// 舊版 D.EVIL 的數字（目擊者、身分已曝、進城的記號、正派的門口、追殺、交帳、差事）
const EVD = {
  WITNESS: { p: 0.15, keep: 60, cap: 20, dw: 5 },
  OUTED: { favor: -10 },
  MARK_GATE: { banditKin: 8, mult: 1.25 },   // 寨旗被認出：通匪 +8；機率是城門發現率 P_DETECT × 1.25
  RIGHTEOUS: ['px_drill', 'px_quarter', 'px_medic', 'hy_shrine', 'hy_apoth', 'dy_apoth'],
  CONFESS_AT: ['yc_crow', 'np_han'],   // 舊版 yc_nest、dy_board：鴉巢的鴉衛、渡陰關募兵處的韓校尉
  JOB: { rep: [1.5, 2, 3], expire: [1, 1, 2] },
  OATH_DAYS: 3
};
// 門派登記：EVIL[id] = { n 名稱, ranks 三階名, merit [0,12,36], days 入夥滿幾天, karma 每階能有的善惡, feat 每階要的事蹟,
//   oath { label, give { silver, marked }, days }, mark { item, n, at 第幾階發 }, hunt { start, noFlag, p, foes, pay }, boss 當家的 DEF id,
//   jobs { id: { n, ic, min, w, exp, how } }, 以及各派自己的函式（contact、bossAt…）}
const EVIL = {};
const KT_G = ['yi', 'good', 'normal', 'bad', 'xiong'], KT_N = ['normal', 'bad', 'xiong'];

function evS() {
  const d = { in: null, rank: 0, merit: 0, day: 0, known: {}, oath: null, left: {}, host: {}, outed: {}, wit: [], gate: {}, witDay: {}, feat: {}, job: null, offer: null, huntDay: 0 };
  if (!S.evil) S.evil = d; else for (const k in d) if (S.evil[k] === undefined) S.evil[k] = d[k];
  return S.evil;
}
const evIn = () => evS().in;
const evSect = () => EVIL[evS().in] || null;
const evRankName = (id, r) => EVIL[id].ranks[r === undefined ? evS().rank : r];
// 身上有沒有顯性記號（寨旗）：入夥的、叛寨沒交回旗的都算
const evMarkOf = () => { for (const id in EVIL) { const m = EVIL[id].mark; if (m && (m.has ? m.has() : countItem(m.item) > 0)) return id; } return null; };
const evTownId = () => { const T = MAPS[mapId()] && MAPS[mapId()].town; return T ? T.id : null; };
const evOuted = (t) => !!evS().outed[t || evTownId()];

/* ---------- 入夥、門功、升階、脫離 ---------- */
function evOath(id) {
  const s = evS(), E = EVIL[id];
  s.oath = { id, until: day() + E.oath.days, rob: 0 };
  log(`投名狀：${E.oath.label}。${E.oath.days} 天內辦好，回來交給${DEF[E.boss].n}。`, 'crime');
}
// 交投名狀：做過一次劫、交 15 兩或 3 件有記號的貨
function evOathGive(how) {
  const s = evS(), o = s.oath; if (!o) return '';
  const E = EVIL[o.id], G = E.oath.give;
  if (!o.rob) return '「貨呢？先去路上劫一趟再來。」';
  if (how === 'marked') { const m = P.inv.filter(it => it.st && !SHL_DATA.BASES[it.id]); if (m.reduce((a, it) => a + it.n, 0) < G.marked) return `「有記號的貨要 ${G.marked} 件。」`; let n = G.marked; for (const it of m) { const k = Math.min(n, it.n); removeItem(P.inv.indexOf(it), k); n -= k; if (!n) break; } }
  else { if (P.gold < G.silver) return `「買路錢 ${G.silver} 兩，少一文都不行。」`; P.gold -= G.silver; }
  evJoin(o.id); return `「好。從今天起，你是${E.n}的${evRankName(o.id, 0)}。」`;
}
function evJoin(id) {
  const s = evS(); Object.assign(s, { in: id, rank: 0, merit: 0, day: day(), oath: null, job: null, feat: {} });
  if (typeof facBanner === 'function') facBanner(`入夥：${EVIL[id].n}・${evRankName(id, 0)}`);
  log(`你入了${EVIL[id].n}。`, 'crime'); UI.refresh();
}
function evMerit(n, why) {
  const s = evS(); if (!s.in) return; s.merit = Math.max(0, Math.round((s.merit + n) * 10) / 10);
  if (n) log(`${EVIL[s.in].n}門功 ${n > 0 ? '+' : '−'}${Math.abs(n)}（${why}）`, n > 0 ? 'good' : 'bad');
}
const evFeat = (k) => { const s = evS(); s.feat[k] = (s.feat[k] || 0) + 1; };
// 升一階要的條件：[{ t 說明, ok }]；沒有下一階回 null
function evNext() {
  const s = evS(), E = evSect(); if (!E || s.rank >= E.ranks.length - 1) return null;
  const r = s.rank + 1, f = E.feat[r], out = [{ t: `門功 ${E.merit[r]}`, ok: s.merit >= E.merit[r] }];
  if (E.days[r]) out.push({ t: `入夥滿 ${E.days[r]} 天`, ok: day() - s.day >= E.days[r] });
  if (f) out.push({ t: f.label, ok: (s.feat[f.key] || 0) >= 1 });
  out.push({ t: '善惡不能太好', ok: E.karma[r].includes(kTier(P.karma)) });
  return out;
}
function evPromote() {
  const s = evS(), E = evSect(), n = evNext(); if (!n || !n.every(c => c.ok)) return false;
  s.rank++; if (E.mark && E.mark.at === s.rank && !countItem(E.mark.item)) { addItem(E.mark.item, 1); log(`${DEF[E.boss].n}丟給你一面${E.mark.n}：「插在腰上，道上的人就知道你是誰的人。」`, 'crime'); }
  if (typeof facBanner === 'function') facBanner(`${E.n}・升為${evRankName(s.in)}`);
  log(`你升為${E.n}的${evRankName(s.in)}。`, 'good'); UI.refresh(); return true;
}
// 脫離（叛寨）：追殺起手 40，旗沒交回再 +10；不能再入
function evLeave(back) {
  const s = evS(), id = s.in, E = EVIL[id]; if (!id) return;
  const keep = !back && E.mark && countItem(E.mark.item) > 0;
  if (back && E.mark && countItem(E.mark.item)) takeItems(E.mark.item, countItem(E.mark.item));
  s.in = null; s.rank = 0; s.merit = 0; s.job = null; s.left[id] = 1; s.host[id] = E.hunt.start + (keep ? E.hunt.noFlag : 0);
  log(`你脫離了${E.n}。${E.hunt.title}會找上門來（敵意 ${s.host[id]}）。`, 'bad');
  if (typeof facBanner === 'function') facBanner(`叛${E.n}`); UI.refresh();
}
// 賠錢了結追殺（舊版 payHunt：pay × 敵意）
const evPayCost = (id) => EVIL[id].hunt.pay * (evS().host[id] || 0);
function evPayOff(id) { const c = evPayCost(id); if (!c || P.gold < c) return false; P.gold -= c; evS().host[id] = 0; log(`你賠了 ${c} 兩，${EVIL[id].n}不再追你。`, 'good'); UI.refresh(); return true; }

/* ---------- 差事（每天一件，當家的頭上接、回來交） ---------- */
function evOffer() {
  const s = evS(), E = evSect(); if (!E) return null;
  if (s.offer && s.offer.d === day()) return s.offer.id;
  const list = Object.keys(E.jobs).filter(j => E.jobs[j].min <= s.rank), tot = list.reduce((a, j) => a + E.jobs[j].w, 0);
  let r = wr('evjob:' + s.in, day(), 0) * tot, id = list[0];
  for (const j of list) { r -= E.jobs[j].w; if (r < 0) { id = j; break; } }
  s.offer = { d: day(), id, took: 0 }; return id;
}
function evJobTake() {
  const s = evS(), id = evOffer(); if (!id || s.job || s.offer.took) return false;
  s.offer.took = 1; s.job = { id, due: day() + EVD.JOB.expire[s.rank], st: 'on' };
  log(`接了差事：${evSect().jobs[id].n}。${evSect().jobs[id].how}`, 'crime'); return true;
}
const evJob = (id) => { const j = evS().job; return j && j.st === 'on' && (!id || j.id === id) ? j : null; };
function evJobDone(id, o) { const j = evJob(id); if (!j) return false; j.st = 'done'; Object.assign(j, o || {}); log(`差事「${evSect().jobs[id].n}」辦好了，回去找${DEF[evSect().boss].n}。`, 'good'); return true; }
function evJobTurnIn() {
  const s = evS(), j = s.job; if (!j || j.st !== 'done') return '';
  const E = evSect(), t = E.jobs[j.id].pay ? E.jobs[j.id].pay(j) : ''; s.job = null;
  evMerit(E.jobs[j.id].rep ? E.jobs[j.id].rep(j) : EVD.JOB.rep[s.rank], E.jobs[j.id].n); return t;
}

/* ---------- 被認出來 ---------- */
function evOut(town, by) {
  const s = evS(); if (!town || s.outed[town]) return;
  s.outed[town] = day(); favorAdd(EVD.OUTED.favor, '身分曝光', town);
  log(`${TW_NAME[town] || town}的人都知道你是道上的人了。`, 'bad');
  if (by) { markOn(by, 'warn', 4000); say(by, `「就是他！跟${(EVIL[s.in] || EVIL.qq).short}一夥的！」`); }
}
// ① 進城盤查（black.js blackTick 之後；每鎮每天第一次進城擲一次）
function evGateP() { const P0 = LAW.P_DETECT; return clamp(P0.a + P0.kO * HY.O + P0.kG * HY.Gnom, P0.lo, P0.hi) * EVD.MARK_GATE.mult; }
const evBribe = () => { const w = lawSt().w; return Math.ceil(LAW.CHECK.bribe * Math.max(1, Math.round(LAW.PAYOFF * (BOUNTY(w + EVD.MARK_GATE.banditKin) - BOUNTY(w))))); };
{ const BT0 = blackTick; blackTick = function () {
  const was = WAS_OUT; BT0();
  const s = evS(), t = evTownId(), id = evMarkOf();
  if (!was || !id || !t || !inTown(P.x, P.y) || P._away || s.gate[t] === day() || !townHere().gates.some(([x, y]) => mdist({ x, y }, P) <= 1)) return;
  s.gate[t] = day();
  const g = S.ents.find(e => !e.dead && e.st !== 's' && DEF[e.def] && DEF[e.def].guard && mdist(e, P) <= 6);
  if (g && rnd() < evGateP()) evGateStop(g, id);
}; }
Object.assign(HB, { evg_own: ['dogtag', '認了'], evg_talk: ['ui_talk', '撿的'], evg_bribe: ['ui_coin', '塞錢'], evg_flee: ['a_retreat', '走'] });
function evGateStop(g, id) {
  const sp = [[P.x, P.y - 1], [P.x - 1, P.y], [P.x + 1, P.y]].find(([x, y]) => passable(x, y, g) && !entAt(x, y)); if (sp) { g.x = sp[0]; g.y = sp[1]; g._path = null; }
  UI.stopAuto(); markOn(g, 'warn', 5000); const m = EVIL[id].mark, b = evBribe();
  log(`${eName(g)}伸手攔住你，盯著你腰上的${m.n}：「站住。這旗哪來的？」`, 'npc');
  const own = () => { addW('bandit_kin', null, EVD.MARK_GATE.banditKin); takeItems(m.item, countItem(m.item)); evOut(evTownId()); };
  const go = (t) => { headClose(); say(g, t); UI.refresh(); };
  headOpen({ kind: 'ent', e: g, line: `「腰上掛著${m.n}進城？說清楚。」`,
    rows() {
      return [[{ act: 'evg_own', label: '認了', extra: `通匪 +${EVD.MARK_GATE.banditKin}・旗充公・身分曝光` },
        { act: 'evg_talk', label: '說是路上撿的', extra: `成功率 ${Math.round(talkP(EVD.MARK_GATE.banditKin) * 100)}%` },
        { act: 'evg_bribe', label: '塞錢', extra: `${b} 兩・${Math.round(LAW.CHECK.bribeP * 100)}%`, cls: 'crime', dis: P.gold < b },
        { act: 'evg_flee', label: '轉身就走', extra: `成功率 ${Math.round(fleeP() * 100)}%`, cls: 'danger' }]];
    },
    on: {
      evg_own() { own(); go('「通匪的。記上了。」'); },
      evg_talk() { if (rnd() < talkP(EVD.MARK_GATE.banditKin)) { takeItems(m.item, countItem(m.item)); go('「撿的？……旗留下，人走吧。」'); } else { own(); go('「撿的？騙鬼。記上了。」'); } },
      evg_bribe() { P.gold -= b; if (rnd() < LAW.CHECK.bribeP) go('「……沒看見。快走。」'); else { own(); go('「還想收買官差？罪加一等。」'); } },
      evg_flee() { if (rnd() < fleeP()) { const T = townHere(), gy = T.gates[0][1]; P.y = gy + 2; go('「站住！」'); } else { own(); go('「跑什麼跑！記上了。」'); } }
    } });
}
// ② 目擊者：入夥的人幹的壞事被看見，看見的人記下（最多 20 人、60 天）；人在那個鎮時，每人每天 0.15 告發
DEED_HOOKS.push((kind, r) => {
  const s = evS(), t = evTownId(); if (!s.in || !r.seen || !t) return;
  for (const w of r.witnesses) { if (!w.id || s.wit.some(x => x.id === w.id)) continue; s.wit.push({ id: w.id, t, d: day() }); }
  while (s.wit.length > EVD.WITNESS.cap) s.wit.shift();
});
function evWitRoll() {
  const s = evS(), t = evTownId(); if (!t || !inTown(P.x, P.y) || s.witDay[t] === day()) return;
  s.witDay[t] = day(); s.wit = s.wit.filter(w => day() - w.d < EVD.WITNESS.keep);
  if (s.outed[t]) return;
  for (const w of s.wit) {
    if (w.t !== t) continue; const e = S.ents.find(x => x.id === w.id && !x.dead); if (!e) continue;
    if (rnd() < EVD.WITNESS.p) { if (jurHere() === 'wang') addW('bandit_kin', null, EVD.WITNESS.dw); evOut(t, e); return; }
  }
}
// ③ 正派的門口：身上有寨旗、或在這鎮身分已曝，一律不讓進（門口的人伸手攔）
function evRighteousAt(x, y) {
  const k = K(x, y), z = ZN[k];
  if (OB[k] === O.DOOR && z >= 0 && BLD[z] && EVD.RIGHTEOUS.includes(BLD[z].id)) return BLD[z].n;
  if (mapId() === 'guandao') for (const [id, r, n] of [['px_medic', typeof MIL_MEDIC !== 'undefined' && MIL_MEDIC.rect, '傷兵帳'], ['px_quarter', typeof MIL_QUARTER !== 'undefined' && MIL_QUARTER.rect, '軍需帳'], ['px_drill', [64, 10, 82, 17], '校場']]) {
    if (!r || !EVD.RIGHTEOUS.includes(id)) continue;
    const inR = (a, b) => a >= r[0] && a <= r[2] && b >= r[1] && b <= r[3];
    if (inR(x, y) && !inR(P.x, P.y)) return n;
  }
  return null;
}
{ const TM0 = tryMove; tryMove = function (dx, dy, atk) {
  if (S && !S.over && !S.arrest && (evMarkOf() || evOuted())) {
    const n = evRighteousAt(P.x + dx, P.y + dy);
    if (n && !entAt(P.x + dx, P.y + dy)) {
      const e = S.ents.filter(x => !x.dead && x.k === 'npc' && x.st !== 's' && mdist(x, P) <= 6).sort((a, b) => mdist(a, P) - mdist(b, P))[0];
      const mk = evMarkOf(), t = mk ? (EVIL[mk].mark.door ? EVIL[mk].mark.door(n) : `「腰上掛著那面旗，${n}不歡迎你。」`) : `「道上的人？${n}不收。」`;
      stopHold(); if (e) { markOn(e, 'warn'); say(e, t); } else say([P.x + dx, P.y + dy], t);
      log(`${e ? eName(e) : '門口的人'}伸手攔住你：${t}`, 'bad'); return false;
    }
  }
  return TM0(dx, dy, atk);
}; }
// ④ 追殺：叛了的門派每天第一次出城擲一次（敵意 ≥60 用第二檔）
function evHuntRoll() {
  const s = evS(); if (!onWild() || inTown(P.x, P.y) || s.huntDay === day()) return;
  s.huntDay = day();
  for (const id in s.host) {
    const h = s.host[id], H = EVIL[id].hunt; if (!(h > 0)) continue;
    const i = h >= 60 ? 1 : 0; if (rnd() >= H.p[i]) continue;
    log(H.text, 'bad'); if (typeof facBanner === 'function') facBanner(H.title);
    for (const f of H.foes[i]) { const m = spawnFoe(f, P.x, P.y); m.hx = P.x; m.hy = P.y; placeNear(m, P.x + 3, P.y + 1); m.evHunt = id; alertFoe(m); }
    UI.stopAuto(); return;
  }
}
{ const MS0 = mapStepped; mapStepped = function () { const r = MS0(); if (S && !S.over && !S.arrest && !P._away) { evWitRoll(); evHuntRoll(); } return r; }; }

/* ---------- 交帳（鴉巢的鴉衛、募兵處的韓校尉）：脫離之後說清楚，身分已曝解除 ---------- */
Object.assign(HB, { evconf: ['scroll', '交帳'] });
{ const to0 = talkOpts;
  talkOpts = function (e, sub, atk) {
    const o = to0(e, sub, atk); if (sub || e.k !== 'npc' || e.st === 's' || !EVD.CONFESS_AT.includes(e.def) || !S.evil || !Object.keys(S.evil.outed).length) return o;
    o.push({ act: 'evconf', label: '交帳', extra: evIn() ? '先脫離門派再來' : '把道上的事說清楚・身分曝光解除・1 小時', dis: !!evIn() });
    return o;
  };
}
{ const ip0 = interactPanel;
  interactPanel = function (e, line) {
    ip0(e, line);
    if (HEAD && HEAD.e === e && HEAD.on) HEAD.on.evconf = function () {
      if (evIn()) return;
      actRing(60, '交帳', () => { passTime(60, { safe: 1 }); evS().outed = {}; log(`你把在道上幹過的事一五一十說了。${eName(e)}記下來：「回頭就好。」`, 'good'); say(e, '「回頭就好。」'); UI.refresh(); });
    };
  };
}

/* ---------- 清剿：入夥的人不接清匪的委託（quest.js） ---------- */
{ const QT0 = questTake; questTake = function (q, giver) {
  if (q && q.kind === 'clear' && q.enemy === 'bandit' && evIn()) { log('寨裡的人去接清匪的委託？那是自己砍自己。', 'bad'); return false; }
  return QT0(q, giver);
}; }

/* ---------- 每天清晨：投名狀、差事逾期 ---------- */
{ const DW0 = dawn; dawn = function () {
  DW0(); if (!S.evil) return; const s = evS();
  if (s.oath && day() > s.oath.until) { log(`投名狀過期了。${EVIL[s.oath.id].n}不收沒膽的人。`, 'bad'); s.oath = null; }
  if (s.job && s.job.st === 'on' && day() > s.job.due) { evMerit(-1, '差事逾期'); s.job = null; }
}; }
// 投名狀的「劫一趟」：劫道、勒索算數（不論有沒有人看見）
DEED_HOOKS.push((kind) => { const o = S.evil && S.evil.oath; if (o && (kind === 'rob' || kind === 'extort')) { if (!o.rob) log('投名狀的貨到手了。回去交給當家的。', 'crime'); o.rob = 1; } });
