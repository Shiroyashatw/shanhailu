'use strict';
/* V2-HA 時疫（規則照舊版 js/evt_plague.js、js/evt_data.js D.PLAGUE、SPEC-EVT 5.1；數字照舊版）。登記成 EVT_DEFS.plague（evt.js）。
 * 病人是一個數字 sick（期望值，小數累積）；疫棚的草蓆上躺著看得到的病人（最多 6 位，消退時 3 位），用行醫那套畫法（art_work.js wkDrawPat）。
 * 死者：七成只記數字；其餘從那鎮成年的居民挑（年長的權重 ×2），有職位的一次最多一位、而且要死者 ≥6 之後；有名有姓的走 seatLeave（世間誌、墳、補位）。孩子不在任何名單上。
 * 看得到的：先兆井邊有人嘔吐、扶牆走；初起搭疫棚、草蓆上躺人；蔓延街上人少一半、有人蒙口鼻、設卡（拒馬、守卡差役）；高峰板車運屍、墳場添新墳；消退疫棚拆一半；疫後門上掛艾草。
 * 玩家：查井、看病、施藥、收屍、勸封／勸開、過卡（驗身、偷出城）、染疫（病 yi）、學清瘟散／買抄本、藥價與黑市、設卡補貨減半、波及鄰鎮、路上逃疫的人。
 * 存檔：S.evt.cur.d（這一次）、S.evt.x.pg = { last 上次結束日, off: [{ town, P, until }] 結局的城況偏移, title: { n, until } }。
 * 不提供任何讓疫情變糟的選項。 */
const PG = {
  ST: [['omen', '先兆', 2, 0], ['onset', '初起', 3, 2], ['spread', '蔓延', 6, 4], ['peak', '高峰', 4, 6], ['wane', '消退', 5, 1], ['after', '疫後', 5, 0]],
  P: { base: 0.0025, cap: 0.03, season: [1, 2, 1, 0.5], hurt: 2, ruin: 1.5, refugee: 1.5, poor: 1.5, gap: 60, notBefore: 20 },
  MULT: { well: 0.8, gate: 0.7, buried: 0.85, floor: 0.3, buryNeed: 0.5 }, HEAL_P: 0.10, DIE_P: 0.025, MED_DIE: 0.5, END_DIE: 0.2,
  GATE: { a: 0.5, kG: 0.1, well: 0.2, urge: 0.3, P: -0.15 }, SPREAD_P: -0.2,   // 自訂換算：舊版 ΔP* −2、設卡再 −1 是目標偏移，第二版改成每天一點 P 的脈衝
  SPILL: { p: 0.3, gateMult: 0.4, flee: 0.05, on: [2, 1], wane: [3, 0.5], carry: 0.1 },
  SEVERE: 5, FEE: 4, FEE_T: 20, REP: 1, REP_SEV: 3, SEAT_AFTER: 6, PICK: { lat: 0.70, res: 0.95, old: 60, oldW: 2 },
  INFECT: { a: 0.10, k: 0.005, cap: 0.25, h: 8 }, RX: 30, CHECK: 30,
  PRICE: { items: ['pill_wen', 'pill_zhang', 'antidote', 'mint', 'leech_gland'], low: 1.5, high: 2, sell: 1.5, near: 1.2, black: 3, blackBuy: 2.2 },
  END: { held: [5, '控住', 0.1, 10], hard: [10, '吃力', -0.1, 10], grim: [1e9, '慘', -0.3, 15] },   // 死者上限、名字、每天的 P 脈衝、幾天（自訂換算：舊版 ΔP* ±1、−3）
  BONUS: { cured: 10, favor: 5, rep: 4, title: '疫中郎中', days: 30 }
};
const PG_OTHER = { huiyao: 'duyin', duyin: 'huiyao' };   // 沿官道的鄰鎮（舊版還有驛站、破曉營：第二版沒有那裡的人口，不擲）
// 各鎮的佈置：井、嘔吐的人、扶牆走的路、疫棚草蓆、藥箱、蓋草蓆的屍首、板車、設卡、墳、板車路線、逃疫的人從哪走到哪、鎮衙與藥鋪的人
const PG_AT = {
  huiyao: { map: 'wild', well: [83, 24], vom: [84, 25], wall: [[62, 17], [73, 17]], mats: [[62, 28], [63, 28], [64, 28], [68, 28], [69, 28], [70, 28]], box: [65, 28],
    dead: [[62, 29], [63, 29], [64, 29]], cart: [70, 29], bar: [[82, 44], [85, 44]], chk: [85, 45], grave: [49, 28, 58, 32], route: [[67, 29], [83, 44], [70, 47], [54, 31]],
    flee: [[83, 46], [83, 58]], gov: 'np_zhou', apoth: 'np_baizhu', shop: 'hy_apoth', bld: /^(hy_|hut)/ },
  duyin: { map: 'guandao', well: [33, 31], vom: [34, 32], wall: [[16, 37], [30, 37]], mats: [[27, 32], [28, 32], [29, 32], [31, 32], [32, 32], [34, 32]], box: [35, 33],
    dead: [[30, 34], [31, 34], [32, 34]], cart: [35, 35], bar: [[39, 37], [40, 37]], chk: [41, 37], grave: [37, 44, 41, 48], route: [[33, 34], [37, 39], [39, 46]],
    flee: [[39, 39], [62, 39]], gov: 'np_ding', apoth: 'np_kushen', shop: 'dy_apoth', bld: /^dy_/ }
};
const pgSt = (e) => PG.ST[e.st][0];
const pgAct = (e) => e.st >= 1 && e.st <= 4;   // 疫區：初起到消退
const pgX = () => { const X = evtS().x; return X.pg || (X.pg = { last: -1e9, off: [], title: null }); };
const pgEv = () => { const e = evtNow(); return e && e.key === 'plague' ? e : null; };
const pgHere = () => { const e = pgEv(), t = townHere() && townHere().id; return e && t === e.town && PG_AT[t].map === mapId() ? e : null; };
const pgRoll = (tag, d, i) => wr('pg:' + tag, d, i || 0);
const pgU = () => window.EVT_ROLL ?? rnd();   // 測試可以用 window.EVT_ROLL 固定骰子（說服、偷出城）
const pgPc = (p) => Math.round(p * 100) + '%';

/* ---------- 觸發（每鎮每天 p = min(0.03, 0.0025 × M)） ---------- */
function pgM(t, d) {
  let m = PG.P.season[SHL_TIME.seasonOf(S.t)];
  const W = S.towns && S.towns[t];
  if (t === 'huiyao' && S.tide && S.tide.end && d - S.tide.end <= 5) m *= PG.P.hurt;   // 受創：第二版沒有受創日，拿獸潮剛過五天內代替
  if (typeof dySites === 'function' && dySites().some(s => s.kind === 'ruin' && s.st === 'on')) m *= PG.P.ruin;
  if (t === 'duyin' && S.renlu && S.renlu.ppl && S.renlu.ppl.filter(r => r.at === 'camp').length >= 5) m *= PG.P.refugee;   // 難民棚滿（renlu.js 的名冊）
  if (W && W.P < 35) m *= PG.P.poor;
  return m;
}
function pgTry(d) {
  if (d <= PG.P.notBefore || d - pgX().last < PG.P.gap) return null;
  for (const t of ['huiyao', 'duyin']) if (pgRoll('start:' + t, d) < Math.min(PG.P.cap, PG.P.base * pgM(t, d))) return t;
  return null;
}

/* ---------- 每天：新病人、好轉、死 ---------- */
function pgMult(x) {
  const M = PG.MULT; let m = 1;
  if (x.well) m *= M.well; if (x.gate) m *= M.gate;
  if (x.dead > 0 && x.buried >= x.dead * M.buryNeed) m *= M.buried;
  return Math.max(M.floor, m);
}
// 一處（主鎮 ev.d、波及的鎮 ev.d.sp[t]）的一天：回傳死了幾人
function pgTick(ev, t, x, add, d) {
  x.sick += add; x.cases = r2((x.cases || 0) + add);
  const medOk = t === ev.town && x.med > 0 && x.med >= x.sick / 2;
  const die = x.sick * PG.DIE_P * (medOk ? PG.MED_DIE : 1), heal = x.sick * PG.HEAL_P;
  x.sick = r2(Math.max(0, x.sick - die - heal));
  if (t === ev.town) x.med = Math.max(0, x.med - Math.ceil(x.sick / 2));
  x.deadAcc += die; return pgKillAcc(ev, t, x, d);
}
function pgKillAcc(ev, t, x, d) { let n = 0; while (x.deadAcc >= 1 - 1e-9) { x.deadAcc -= 1; n++; pgDie(ev, t, x, d); } x.deadAcc = r2(Math.max(0, x.deadAcc)); return n; }
// 挑死者：七成只記數字；兩成五從街頭的成年居民（60 歲以上 ×2）；其餘從有職位的（一次一位、死者 ≥6 之後）；挑不到就只記數字
function pgDie(ev, t, x, d) {
  x.dead++;
  const u = pgRoll('who:' + t, d, x.dead), Pk = PG.PICK; if (u < Pk.lat || !S.npc) return;
  const seatOk = t === ev.town && !ev.d.seatDead && x.dead > PG.SEAT_AFTER;
  const ok = SEAT_DEFS.filter(D => { const s = SEAT[D.id], e = seatEnt(D.id); return s.town === t && !s.kid && (typeof childOk !== 'function' || childOk(D.id)) && S.npc.seats[D.id].p && D.id !== 'stall_heitan' && !(e && (e.dead || e.follow)); });
  const pool = u < Pk.res ? ok.filter(D => SEAT[D.id].tier === 'street') : seatOk ? ok.filter(D => SEAT[D.id].tier !== 'street') : [];
  if (!pool.length) return;
  const w = pool.map(D => (ageOf(S.npc.seats[D.id].p) >= Pk.old ? Pk.oldW : 1)), tot = w.reduce((a, b) => a + b, 0);
  let r = pgRoll('pick:' + t, d, x.dead) * tot, D = pool[pool.length - 1]; for (let i = 0; i < pool.length; i++) { r -= w[i]; if (r < 0) { D = pool[i]; break; } }
  const n = DEF[D.id].n, role = DEF[D.id].role, e = seatEnt(D.id), met = e && (e.aff > 0 || e.talkDay);
  if (SEAT[D.id].tier !== 'street') ev.d.seatDead++;
  seatLeave(D.id, 'death', 'plague');
  const g = S.npc.graves[S.npc.graves.length - 1]; if (g && g.cause === 'plague') g.plague = 1;   // 疫墳（盜墓的人之後可以讀）
  evtLog(met ? `你認得的${role}${n}死於時疫。` : `${TW_NAME[t]}的${role}${n}死於時疫。`, 'bad');
}
function pgDay(ev, d) {
  const x = ev.d, k = pgSt(ev);
  if (k !== 'omen') {
    const n = pgTick(ev, ev.town, x, PG.ST[ev.st][3] * pgMult(x), d);
    x.deadToday = n; x.buryToday = 0; x.peak = Math.max(x.peak, x.sick);
    if (n && townHere() && townHere().id === ev.town) log(`【時疫】${TW_NAME[ev.town]}又死了 ${n} 人。`, 'bad');
  }
  if (k === 'spread') twShift('P', PG.SPREAD_P, ev.town);
  if (x.gate) twShift('P', PG.GATE.P, ev.town);
  for (const t in x.sp) {   // 波及的鎮：初起 2 日每日 1 人、消退 3 日每日 0.5 人，之後剩下的兩成死
    const s = x.sp[t]; if (s.done) continue;
    const i = d - s.born, [on, wn] = [PG.SPILL.on, PG.SPILL.wane];
    pgTick(ev, t, s, i >= 1 && i <= on[0] ? on[1] : i > on[0] && i <= on[0] + wn[0] ? wn[1] : 0, d);
    if (i >= on[0] + wn[0]) pgSettle(ev, t, s, d);
  }
}
function pgSettle(ev, t, s, d) { s.deadAcc += s.sick * PG.END_DIE; s.sick = 0; pgKillAcc(ev, t, s, d); s.done = 1; }
function pgSpill(ev, t, d) {
  if (t === ev.town || ev.d.sp[t]) return;
  ev.d.sp[t] = { born: d, sick: 0, cases: 0, dead: 0, deadAcc: 0, med: 0, done: 0 };
  evtLog(`【時疫】疫病沿著官道傳到了${TW_NAME[t]}。`, 'bad');
}
// 鎮衙設不設卡：同一個擲骰值，跟（勸過以後的）機率比
function pgGateP(ev) { const G0 = PG.GATE, t = S.towns && S.towns[ev.town]; return G0.a + G0.kG * ((t ? t.Geff : 1) - 1) + (ev.d.well ? G0.well : 0) + ev.d.urge * G0.urge; }
function pgDecide(ev) {
  const was = ev.d.gate; ev.d.gate = pgRoll('gate:' + ev.town, ev.born) < pgGateP(ev);
  if (ev.d.gate && !was) evtLog(`【時疫】${TW_NAME[ev.town]}的鎮衙設了卡：出城要驗身，有病的不准出。`, 'bad');
  if (!ev.d.gate && was) evtLog(`【時疫】${TW_NAME[ev.town]}撤了卡。`);
}
function pgEnter(ev, i, d) {
  const k = PG.ST[i][0], tn = TW_NAME[ev.town];
  if (k === 'omen') evtLog(`${tn}的井水發臭，水邊死了一窩老鼠；藥鋪說這兩天看熱症的人多了。`, false);
  if (k === 'onset') evtLog(`【時疫】${tn}鬧時疫了，${ev.town === 'huiyao' ? '窯神廟前' : '關市廣場'}搭起了疫棚。`, 'bad');
  if (k === 'spread') pgDecide(ev);
  if (k === 'peak') { const t = PG_OTHER[ev.town], p = PG.SPILL.p * (ev.d.gate ? PG.SPILL.gateMult : 1) + ev.d.flee * PG.SPILL.flee; if (pgRoll('spill:' + t, d) < p) pgSpill(ev, t, d); }
  if (k === 'wane') { if (ev.d.gate) { ev.d.gate = false; evtLog(`【時疫】${tn}撤了卡。`); } ev.d.half = 1; }
}
function pgEnd(ev, d) {
  const x = ev.d; x.deadAcc += x.sick * PG.END_DIE; x.sick = 0; pgKillAcc(ev, ev.town, x, d);
  for (const t in x.sp) if (!x.sp[t].done) pgSettle(ev, t, x.sp[t], d);
  const res = x.dead <= PG.END.held[0] ? 'held' : x.dead <= PG.END.hard[0] ? 'hard' : 'grim', E = PG.END[res], X = pgX();
  X.last = d; X.off.push({ town: ev.town, P: E[2], until: d + E[3] - 1 });
  if (res === 'grim' && typeof dynSpawn === 'function') { DYR_WHY.plague = '時疫過後，這片棚戶沒人敢回來住，屍首都沒收完。'; dynSpawn('ruin', { why: 'plague', block: 'gd' }); }
  const B = PG.BONUS;
  if (res === 'held' && x.cured >= B.cured) {
    favorAdd(B.favor, 'plague', ev.town); X.title = { n: B.title, until: d + B.days - 1 };
    if (guildRank('xuanhu') >= 0) { const g = gd('xuanhu'); g.rep = r2(g.rep + B.rep); }
    evtLog(`你在${TW_NAME[ev.town]}的時疫裡治好了 ${x.cured} 人，人稱「${B.title}」。`, 'good');
  }
  const sp = Object.keys(x.sp).map(t => `${TW_NAME[t]}死 ${x.sp[t].dead}`).join('、');
  return { res, name: E[1], line: `${TW_NAME[ev.town]}時疫止（${E[1]}）。死 ${x.dead} 人，你治好 ${x.cured} 人${sp ? `；波及${sp}` : ''}。` };
}
EVT_DEFS.plague = {
  n: '時疫', stages: PG.ST.map(([k, n, days]) => ({ k, n, days })),
  roll: pgTry,
  start(ev) { Object.assign(ev.d, { sick: 0, cases: 0, dead: 0, deadAcc: 0, cured: 0, med: 0, buried: 0, deadToday: 0, buryToday: 0, seatDead: 0, sp: {}, well: 0, gate: false, urge: 0, half: 0, peak: 0, flee: 0, pt: {}, ptN: 0, exp: 0 }); },
  enter: pgEnter, day: pgDay, end: pgEnd,
  dawn(d) { const X = pgX(); X.off = X.off.filter(o => o.until >= d); for (const o of X.off) twShift('P', o.P, o.town); if (X.title && X.title.until < d) X.title = null; },
  towns: (ev) => [ev.town].concat(Object.keys(ev.d.sp).filter(t => !ev.d.sp[t].done)),
  tag: (ev) => `${TW_NAME[ev.town]}時疫・${PG.ST[ev.st][1]}${ev.d.gate ? '・設卡' : ''}`,
  what: (ev) => pgAct(ev) ? `疫棚裡約 ${Math.round(ev.d.sick)} 位病人，已經死了 ${ev.d.dead} 人。待在鎮上會染上。` : pgSt(ev) === 'omen' ? '井水發臭、有人吐。現在去查井，之後病得少些。' : '疫病過去了，剩下的病人還在養。',
  rumor(ev) { const t = TW_NAME[ev.town]; return { omen: `聽說${t}那邊的井水發臭，死了一窩老鼠。`, onset: `${t}鬧時疫了，疫棚已經搭起來。`, spread: `${t}的時疫傳開了，聽說鎮衙在商量要不要封路。`,
    peak: `${t}的時疫正兇，一天抬出去好幾個。`, wane: `${t}的時疫退了些。`, after: `${t}的時疫快過去了，家家門上掛了艾草。` }[pgSt(ev)]; },
  notice: (ev) => ev.st >= 1 && ev.st <= 4 ? [`${TW_NAME[ev.town]}時疫`, `疫棚缺藥、缺人手：看病、施藥、收屍，鎮衙每治好一位付 ${PG.FEE} 兩。${ev.d.gate ? '設卡中，出城要驗身，有病的不准出。' : ''}`] : null,
  view(ev) {
    const x = ev.d, ic = (i, label, v) => `<span><img src="${icoURL(i)}" alt="">${label} <b>${v}</b></span>`;
    const sp = Object.keys(x.sp).map(t => `${TW_NAME[t]}（病 ${Math.round(x.sp[t].sick)}・死 ${x.sp[t].dead}${x.sp[t].done ? '・過去了' : ''}）`).join('、');
    return `<div class="evnum">${ic('bedroll', '臥病', Math.round(x.sick))}${ic('incense', '死', x.dead)}${ic('antidote', '你治好', x.cured)}${ic('parcel', '疫棚藥量', x.med)}${ic('a_retreat', '收屍', x.buried)}${ic('dogtag', '設卡', x.gate ? '是' : '否')}${x.well ? ic('ui_explore', '查過井', '是') : ''}</div>`
      + (sp ? `<p class="note">波及：${sp}</p>` : '') + `<p class="note">死 ≤${PG.END.held[0]} 控住、≤${PG.END.hard[0]} 吃力、更多是慘。${pgX().title ? `你的名號：${pgX().title.n}。` : ''}</p>`;
  }
};
{ const ST0 = stirTags; stirTags = function () { const r = ST0(), T = S.evt && S.evt.x && S.evt.x.pg && S.evt.x.pg.title; return r + (T ? `<span class="tag" style="color:#8fd07f"${tipAt('pgtitle')}>${T.n}</span>` : ''); }; }
TIPS.pgtitle = () => { const T = pgX().title; return T && { t: T.n, what: `時疫控住了、你又治好了 ${PG.BONUS.cured} 人以上，鎮上的人這樣叫你。`, now: '只是個名號。', left: `還有 ${T.until - day() + 1} 天。`, fix: '過了就沒人這樣叫了。' }; };   // V2-LE：狀態牌都要有說明

/* ---------- 玩家染疫（病 yi 接 sick.js） ---------- */
SICK_IDS.push('yi'); SICK_MED.pill_wen.yi = 1;
if (!FV_STR.why.plague) FV_STR.why.plague = '時疫裡出力';   // 地方好感的來由
function pgExpose(h) {
  const ev = pgHere(); if (!ev || !pgAct(ev) || !inTown(P.x, P.y)) return;
  const x = ev.d; x.exp = (x.exp || 0) + h;
  if (x.exp < PG.INFECT.h || x.expDay === day()) return;
  x.exp = 0; x.expDay = day(); sickCatch('yi', Math.min(PG.INFECT.cap, PG.INFECT.a + PG.INFECT.k * x.sick), 'plague');
}
// 帶著病走進沒有疫的鎮：一天擲一次，一成傳開
let PG_IN = null;
{ const M0 = mapTick; mapTick = function (o) {
  M0(o); if (!S || S.over) return;
  pgExpose(STEP_H);
  const t = townHere() && inTown(P.x, P.y) ? townHere().id : null, ev = pgEv();
  if (t && t !== PG_IN && ev && pgAct(ev) && sickHas('yi') && !EVT_DEFS.plague.towns(ev).includes(t) && ev.d.carryDay !== day()) {
    ev.d.carryDay = day(); if (pgRoll('carry:' + t, day()) < PG.SPILL.carry) { pgSpill(ev, t, day()); log(`你身上的時疫傳給了${TW_NAME[t]}的人。`, 'bad'); }
  }
  PG_IN = t;
}; }

/* ---------- 臨時的人：病人、嘔吐的、扶牆走的、守卡差役、拉板車的、逃疫的 ---------- */
const pgDef = (id, n, role, look, lines, pos, o) => (DEF[id] = Object.assign({ id, n, role, job: 'drifter', temper: 'quiet', lvl: 1, look, pos, sched: [[0, pos[0], pos[1], 0]], lines, yi: 1 }, o || {}));
const PG_SICKLOOK = { head: 'short', hair: '#3a3530', skin: 3, body: 'tunic', cloth: '#7a7468', pants: '#4a4438' };
for (const t in PG_AT) {
  const A = PG_AT[t];
  A.mats.forEach((m, i) => pgDef(`yi_pt_${t}${i}`, '病人', '疫棚裡的病人', healLooks[(i + (t === 'duyin' ? 3 : 0)) % healLooks.length], ['……水……', '咳、咳……'], m));
  pgDef(`yi_vom_${t}`, '扶著井欄的人', '鎮民', PG_SICKLOOK, ['嘔——', '……這水不對勁……'], A.vom);
  pgDef(`yi_wall_${t}`, '扶牆走的人', '鎮民', { head: 'bun', hair: '#4a3a2a', skin: 3, body: 'dress', cloth: '#7a6e5e' }, ['頭好暈……', '腿發軟……'], A.wall[0]);
  pgDef(`yi_chk_${t}`, '守卡差役', '設卡的差役', { head: 'helmet', hair: '#333', skin: 1, body: 'armor', cloth: '#5a4a3a', yimask: 1 }, ['出城的，過來驗身。', '有病的不准出去。'], A.chk, { lvl: 9, brave: 1 });
  pgDef(`yi_cart_${t}`, '收屍的', '拉板車的', { head: 'hood', hair: '#2a2622', skin: 2, body: 'robe', cloth: '#4a4438', trim: '#3a3430', yimask: 1 }, ['讓讓，讓讓。', '……又一車。'], A.route[0]);
  [0, 1].forEach(i => pgDef(`yi_fl_${t}${i}`, '逃疫的人', '背著包袱的人', Object.assign({}, i ? { head: 'bun', hair: '#2a2622', skin: 1, body: 'dress', cloth: '#6a5a4a' } : { head: 'hat', hair: '#3a3028', skin: 2, body: 'tunic', cloth: '#5a5048', pants: '#3a3540', hat: '#a8885a' }, { yimask: 1 }), ['別攔我們……', '那邊待不得了。'], A.flee[0]));
}
// 這一刻這張圖該有的人：{ 代號: { def, at, yr } }
function pgWantEnts(ev, A) {
  const w = {}, x = ev.d, k = pgSt(ev), h = hour(), day0 = hour() >= 7 && hour() < 19, t = ev.town;
  if (k === 'omen' && day0) { w.vom = { def: `yi_vom_${t}`, at: A.vom, yr: 'vom' }; w.wall = { def: `yi_wall_${t}`, at: A.wall[0], yr: 'wall' }; }
  if (pgAct(ev)) {
    const n = Math.min(x.half ? 3 : A.mats.length, Math.round(x.sick));
    for (let i = 0; i < n; i++) w['pt' + i] = { def: `yi_pt_${t}${i}`, at: A.mats[i], yr: 'lie' };
    for (const i in x.pt) if (!w['pt' + i]) delete x.pt[i];
  }
  if (x.gate) w.chk = { def: `yi_chk_${t}`, at: A.chk, yr: 'stand' };
  if (k === 'peak' && ((h >= 7 && h < 10) || (h >= 15 && h < 18))) w.cart = { def: `yi_cart_${t}`, at: A.route[0], yr: 'cart' };
  if ((k === 'spread' || k === 'peak') && day0 && x.fleeDay !== day()) [0, 1].forEach(i => (w['fl' + i] = { def: `yi_fl_${t}${i}`, at: [A.flee[0][0] + i, A.flee[0][1]], yr: 'flee' }));
  return w;
}
function pgSyncEnts(ev, A) {
  const w = ev ? pgWantEnts(ev, A) : {}, now = performance.now();
  for (const e of S.ents) if (e.yi && !e.dead) {
    const keep = e.yr === 'flee' ? ev && !e.yiGone : w[e.yi] && !e.yiGone;   // 逃疫的人走到路口（或被勸回原處）才散
    if (!keep && !(e.wkA && now - e.wkA.t0 < 2600)) e.gone = e.dead = 1;
  }
  if (S.ents.some(e => e.yi && e.gone)) S.ents = S.ents.filter(e => !(e.yi && e.gone));
  for (const key in w) {
    if (S.ents.some(e => e.yi === key && !e.dead)) continue;
    const o = w[key]; if (o.yr === 'lie' && (entAt(o.at[0], o.at[1]) || (P.x === o.at[0] && P.y === o.at[1]))) continue;
    const m = mkNpc(DEF[o.def]); Object.assign(m, { id: 'yi' + key + '_' + day(), yi: key, yr: o.yr, at: o.at, gold: 0, inv: [], pose: o.yr === 'lie' ? 'lie' : undefined, wp: 1 });
    S.ents.push(m); if (o.yr === 'lie') { m.x = o.at[0]; m.y = o.at[1]; const i = key.slice(2); if (!ev.d.pt[i]) { const n = ++ev.d.ptN; ev.d.pt[i] = { n, sev: n % PG.SEVERE === 0 ? 1 : 0, lit: 0 }; } } else placeNear(m, o.at[0], o.at[1]);
  }
}
{ const NT0 = npcTurn; npcTurn = function (e) { if (!e.yi || e.st === 'h' || e.st === 'f' || e.down) return NT0(e); pgTurn(e); }; }
function pgTurn(e) {
  const A = PG_AT[(pgEv() || {}).town] || PG_AT.huiyao;
  switch (e.yr) {
    case 'lie': return;
    case 'vom': if (rnd() < .05) UI.emote(e, pick(DEF[e.def].lines)); return;
    case 'wall': { if (S.t % 6) return; const g = A.wall[e.wp % 2]; if (e.x === g[0] && e.y === g[1]) { e.wp++; UI.emote(e, '……'); } else stepTo(e, g[0], g[1]); return; }   // 扶著牆，三步才挪一步
    case 'cart': { const g = A.route[e.wp % A.route.length]; if (mdist(e, { x: g[0], y: g[1] }) <= 1) { e.wp++; if (e.wp % A.route.length === 0) e.load = 0; if (e.wp % A.route.length === 1) e.load = Math.min(3, 1 + (pgEv() ? pgEv().d.deadToday : 0)); } else if (!stepTo(e, g[0], g[1])) e.wp++; return; }
    case 'flee': { const g = e.back ? e.at : A.flee[1]; if (mdist(e, { x: g[0], y: g[1] }) <= 1) { e.yiGone = 1; const ev = pgEv(); if (ev) ev.d.fleeDay = day(); } else stepTo(e, g[0], g[1]); return; }
    default: if (e.x !== e.at[0] || e.y !== e.at[1]) stepTo(e, e.at[0], e.at[1]); else if (rnd() < .03) UI.emote(e, pick(DEF[e.def].lines));
  }
}
{ const OB0 = outBack; outBack = function (t0) { const keep = S.ents.filter(e => e.yi).map(e => [e, e.x, e.y]); OB0(t0); for (const [e, x, y] of keep) { e.x = x; e.y = y; } }; }
// 畫：躺著的病人用行醫那套；拉板車的身後拖著車
WK_DRAW.push((e, p, now) => {
  if (!e.yi || e.st === 'h' || e.st === 'f' || e.down) return false;
  if (e.yr === 'lie') { wkDrawPat(e, p, now, null); return true; }
  if (e.yr === 'cart') pgPuller(e, p, e.load || 0);
  return false;
});

/* ---------- 臨時的擺設：草蓆、藥箱、屍首、板車、拒馬（每格寫回地圖，收掉時還原） ---------- */
let PG_KS = [], PG_KEY = '';
function pgWantObj(ev, A) {
  const out = [], x = ev.d;
  if (pgAct(ev)) {
    (x.half ? A.mats.slice(0, 3) : A.mats).forEach(([a, b]) => out.push([a, b, O.MAT]));
    out.push([A.box[0], A.box[1], O.YIBOX]);
    const n = Math.min(A.dead.length, Math.max(0, x.deadToday - x.buryToday));
    A.dead.slice(0, n).forEach(([a, b], i) => out.push([a, b, O.YICORPSE, i % 2]));
    if (!S.ents.some(e => e.yr === 'cart' && !e.dead)) out.push([A.cart[0], A.cart[1], O.YICART, Math.min(3, x.buryToday)]);
  }
  if (x.gate) A.bar.forEach(([a, b]) => out.push([a, b, O.BARRI]));
  return out;
}
function pgSync() {
  if (!S || !S.ents) return; evtS();   // 開局就建好 S.evt，第一個清晨才結算得到
  if (!OBJSPR[O.YIBOX]) buildEvtSprites();
  // stir.js 只在沒有瓦礫圖時才畫拒馬，但 art_road.js 先畫了瓦礫，拒馬就一直沒圖；補畫拒馬、瓦礫留原樣
  if (!OBJSPR[O.BARRI]) { const r = OBJSPR[O.RUBBLE]; buildStirSprites(); if (r) OBJSPR[O.RUBBLE] = r; }
  const ev = pgHere(), A = ev && PG_AT[ev.town], want = ev ? pgWantObj(ev, A) : [], key = mapId() + want.map(w => w.join(',')).join(';');
  if (key !== PG_KEY || !PG_KS.every(([k, o]) => OB[k] === o)) {
    for (let i = PG_KS.length - 1; i >= 0; i--) { const [k, o, o0, v0, m] = PG_KS[i]; if (m === mapId() && OB[k] === o) { OB[k] = o0; if (v0 === undefined) delete OVAR[k]; else OVAR[k] = v0; } }
    PG_KS = []; PG_KEY = key;
    // 草蓆不擋路：有人躺著照鋪；擋路的東西不壓在人身上
    for (const [a, b, o, v] of want) { const k = K(a, b); if (OB[k] === o) { if (v !== undefined) OVAR[k] = v; continue; } if (OB[k] || (ODEF[o].b && (entAt(a, b) || (P.x === a && P.y === b)))) continue; PG_KS.push([k, o, OB[k], OVAR[k], mapId()]); OB[k] = o; if (v !== undefined) OVAR[k] = v; }
  }
  pgSyncEnts(ev, A);
}
{ const NS0 = npcSync; npcSync = function () { NS0(); pgSync(); }; }
// 蔓延、高峰：街上的人少一半，剩下的一半蒙著口鼻
{ const W0 = twWant; twWant = function () {
  const r = W0(), ev = pgEv(), k = ev && pgSt(ev), bad = r.tid && ev && ev.town === r.tid && (k === 'spread' || k === 'peak');
  for (let i = 0; i < 10; i++) for (const t of ['huiyao', 'duyin']) { const d = DEF['tw_' + t + i]; if (d) d.look.yimask = bad && t === r.tid && i % 2 ? 1 : 0; }
  if (bad) for (const id of [...r.out]) if (/^tw_\w+\d$/.test(id) && +id.slice(-1) % 2 === 0) r.out.delete(id);
  return r;
}; }
// 光影前畫：疫棚的布簾、新墳、艾草、嘔吐
function pgGraveCells(A) { const [x0, y0, x1, y1] = A.grave, c = []; for (let y = y0; y <= y1; y += 2) for (let x = x0; x <= x1; x += 2) if (!OB[K(x, y)] && !ROAD[K(x, y)] && GR[K(x, y)] !== G.WATER) c.push([x, y]); return c; }
{ const FX0 = stirFx; stirFx = function (now, x0, y0, x1, y1) {
  FX0(now, x0, y0, x1, y1);
  const ev = pgHere(); if (!ev) return; const A = PG_AT[ev.town], x = ev.d, k = pgSt(ev), vis = ([a, b]) => a >= x0 - 1 && a <= x1 + 1 && b >= y0 - 2 && b <= y1 + 1;
  if (k === 'omen') { const v = [A.vom[0] - 1, A.vom[1]]; if (vis(v)) pgVomit(v[0], v[1]); }
  if (pgAct(ev) && A.mats.some(vis)) pgShedDraw(A.mats, x.half);
  if (ev.st >= 3) pgGraveCells(A).slice(0, Math.min(12, x.dead)).forEach((c, i) => { if (vis(c)) pgMoundDraw(c[0], c[1], i); });
  if (k === 'after') for (const b of BLD) if (b.id && A.bld.test(b.id)) for (const dr of b.doors) if (!dr[2].inner && vis(dr)) pgMugwort(dr[0], dr[1]);
}; }

/* ---------- 撞上去：查井、看病、施藥、收屍 ---------- */
{ const IO0 = interactObj; interactObj = function (x, y) {
  const ev = pgHere(), A = ev && PG_AT[ev.town], o = OB[K(x, y)];
  if (ev && x === A.well[0] && y === A.well[1] && pgSt(ev) === 'omen' && !ev.d.well) return pgWell(ev);
  if (ev && o === O.YIBOX) return pgBox(ev);
  if (ev && o === O.YICORPSE) return pgBury(ev);
  return IO0(x, y);
}; }
{ const H0 = objHint; objHint = function (k) {
  const ev = pgHere(), o = OB[k];
  if (ev && o === O.YIBOX) return { how: '撞上去', act: '施藥', t: `疫棚藥箱：把清瘟散放進去（藥量 ${ev.d.med} 份；夠病人的一半時，死的人少一半）` };
  if (ev && o === O.YICORPSE) return { how: '撞上去', act: '收屍', t: '把屍首搬上板車・1 小時' };
  if (ev && pgSt(ev) === 'omen' && !ev.d.well && k === K(...PG_AT[ev.town].well)) return { how: '撞上去', act: '查井', t: '井水發臭：查 1 小時，早發現早防著' };
  return H0(k);
}; }
function pgWell(ev) {
  actRing(60, '查井', () => { passTime(60, {}); if (S.over) return; ev.d.well = 1; evtLog('你在井邊轉了 1 小時：井水發臭，水邊死了一窩老鼠。你把這事報給了鎮衙，鎮上開始燒開水喝。', 'good'); say([PG_AT[ev.town].well[0], PG_AT[ev.town].well[1]], '井邊死了一窩老鼠……', { info: 1 }); UI.refresh(); });
}
const pgMeds = () => P.inv.filter(it => SICK_MED[it.id] && SICK_MED[it.id].yi >= 1 && !it.st);
function pgBox(ev) {
  const n = pgMeds().reduce((a, it) => a + it.n, 0);
  UI.choice('疫棚藥箱', `藥量 ${ev.d.med} 份，病人約 ${Math.round(ev.d.sick)} 位（藥量要有病人的一半）。`, [
    [n ? '放一份清瘟散' : '（身上沒有清瘟散）', n ? () => pgDonate(ev, 1) : null], [n > 1 ? `全放（${n} 份）` : null, n > 1 ? () => pgDonate(ev, n) : null]]);
}
function pgDonate(ev, n) {
  let k = n; for (const it of pgMeds()) { const c = Math.min(k, it.n); takeItems(it.id, c); k -= c; if (!k) break; }
  ev.d.med += n - k; lawDeed('give_potion', true); favorAdd(0.5 * Math.ceil((n - k) / 2), 'plague', ev.town);
  const A = PG_AT[ev.town]; UI.float(A.box[0], A.box[1], `藥量 ${ev.d.med}`, '#8fd07f'); log(`你把 ${n - k} 份清瘟散放進疫棚的藥箱，藥量 ${ev.d.med} 份。`, 'good'); UI.refresh();
}
function pgBury(ev) {
  actRing(60, '收屍', () => {
    passTime(60, {}); if (S.over) return; ev.d.buryToday++; ev.d.buried++;
    lawDeed('bury_corpse', true); favorAdd(FV.DEED.bury_corpse, 'bury_corpse', ev.town);
    log('你把蓋著草蓆的屍首抬上板車，撒了一層石灰。', 'good'); UI.refresh();
  });
}
// 病人：頭上「下藥」；每五位一位重症（清瘟散只把重症壓成輕症，要再一帖）
const pgPt = (e) => { const ev = pgEv(); return ev && ev.d.pt[e.yi.slice(2)]; };
function pgPatHead(e) {
  const s = pgPt(e); if (!s) return;
  const n = pgMeds().reduce((a, it) => a + it.n, 0), sev = s.sev && !s.lit;
  headOpen({ kind: 'ent', e, line: sev ? '氣若游絲、渾身滾燙，連水都餵不進去（重症）。' : s.lit ? '緩過來一點了，還燒著。' : '燒得說胡話，身上起了紅疹。',
    rows() { return [[{ act: 'yi_med', label: '下藥', extra: n ? `清瘟散 ×${n}・半小時${sev ? '・重症要兩帖' : ''}` : '身上沒有清瘟散（藥鋪、或自己配）', dis: !n }, { act: 'yi_bye', label: '走開' }]]; },
    on: { yi_med() { actRing(30, '下藥', () => pgTend(e)); }, yi_bye() { headClose(); } } });
}
HB.yi_med = ['antidote', '下藥']; HB.yi_bye = ['a_retreat', '走開'];
function pgTend(e) {
  const ev = pgEv(), s = pgPt(e), it = pgMeds()[0]; if (!ev || !s || !it || !validEnt(e)) return false;
  takeItems(it.id, 1); passTime(30, {}); if (S.over) return false; pgExpose(0.5);   // 給病人下藥一次算一小時
  if (s.sev && !s.lit) { s.lit = 1; say(e, '……喘得順一點了。'); log('清瘟散下去，重症緩成了輕症，還得再一帖。', 'good'); UI.refresh(); return true; }
  const x = ev.d; x.sick = r2(Math.max(0, x.sick - 1)); x.cured++;
  let pay;
  if (guildRank('xuanhu') >= 1) {   // 懸壺社社徒以上：照行醫的診金與聲望
    const fee = healFee(PG_AT[ev.town].shop, it), g = gd('xuanhu'); P.gold += fee; g.rep = r2(g.rep + (s.sev ? PG.REP_SEV : PG.REP)); tally('xuanhu', 'cure', 1);
    pay = `診金 ${fee} 兩，懸壺社聲望 +${s.sev ? PG.REP_SEV : PG.REP}`;
  } else { const tw = S.towns && S.towns[ev.town]; if (tw && tw.T >= PG.FEE_T) { tw.T = r2(tw.T - PG.FEE); P.gold += PG.FEE; pay = `鎮衙付了 ${PG.FEE} 兩`; } else pay = '鎮衙沒錢了，只說謝謝'; }
  lawDeed('give_potion', true); favorAdd(s.sev ? 2 : 1, 'plague', ev.town);
  e.wkA = { k: 'bow', t0: performance.now() }; e.yiGone = 1; delete ev.d.pt[e.yi.slice(2)];
  say(e, '多謝大夫……'); log(`清瘟散對症，那位${s.sev ? '重症' : ''}病人退了燒，撐著坐了起來（${pay}）。`, 'good'); UI.refresh(); return true;
}

/* ---------- 鎮衙：勸封／勸開；藥鋪：學清瘟散、買抄本 ---------- */
HB.yi_close = ['dogtag', '勸封']; HB.yi_open = ['ui_explore', '勸開']; HB.yi_learn = ['scroll', '學方']; HB.yi_rx = ['scroll', '抄本'];
{ const to0 = talkOpts; talkOpts = function (e, sub, atk) {
  const o = to0(e, sub, atk), ev = pgEv(); if (sub || !ev || e.st === 's') return o;
  const A = PG_AT[ev.town];
  if (e.def === A.gov && (pgSt(ev) === 'onset' || pgSt(ev) === 'spread') && !ev.d.urge) {
    const p = pgPc(stTalk()); o.unshift({ act: 'yi_close', label: '勸封', extra: `說服 ${p}・半小時・設卡的機會 +30%` }, { act: 'yi_open', label: '勸開', extra: `說服 ${p}・半小時・設卡的機會 −30%` });
  }
  const shop = DEF[e.def].shop;
  if ((shop === 'hy_apoth' || shop === 'dy_apoth') && pgAct(ev) && !learned().includes('r_wen'))
    o.unshift(guildRank('xuanhu') >= 1 ? { act: 'yi_learn', label: '學清瘟散', extra: '懸壺社社徒：疫期內不必升階' } : { act: 'yi_rx', label: '買清瘟散抄本', extra: `${PG.RX} 兩・薄荷三、蛭腺一`, dis: P.gold < PG.RX });
  return o;
}; }
{ const ip0 = interactPanel; interactPanel = function (e, line) {
  ip0(e, line); if (!HEAD || HEAD.e !== e || !HEAD.on) return;
  HEAD.on.yi_close = function () { pgUrge(e, 1, this); }; HEAD.on.yi_open = function () { pgUrge(e, -1, this); };
  HEAD.on.yi_learn = function () { learned().push('r_wen'); this.line = '「方子記好了：薄荷三、蛭腺一，煎到一半。」'; log('藥鋪的師傅把「清瘟散」的方子教給了你。', 'good'); };
  HEAD.on.yi_rx = function () { if (P.gold < PG.RX) return; P.gold -= PG.RX; learned().push('r_wen'); this.line = '「抄本拿去，照著配。」'; log(`你買下清瘟散的抄本（${PG.RX} 兩），記下了方子。`, 'good'); UI.refresh(); };
}; }
function pgUrge(e, k, h) {
  const ev = pgEv(); if (!ev || ev.d.urge) return;
  actRing(30, k > 0 ? '勸封' : '勸開', () => {
    passTime(30, {}); if (S.over) return; gainProf('shuo', 6, 20);
    if (pgU() >= stTalk()) { say(e, '「這事鎮衙自有主張。」'); log(`${eName(e)}不聽你的。`, 'bad'); ev.d.urge = 0; ev.d.urgeTried = 1; return; }
    ev.d.urge = k; if (pgSt(ev) === 'spread') pgDecide(ev);
    say(e, k > 0 ? '「……也罷，該封就封。」' : '「說得是，封了路鎮上也活不下去。」'); log(`你說動了${eName(e)}。`, 'good'); UI.refresh();
  });
}

/* ---------- 設卡：出城驗身、染疫不准出、偷出城 ---------- */
{ const TM0 = tryMove; tryMove = function (dx, dy, atk) {
  const ev = pgEv(), t = townHere() && townHere().id;
  if (ev && !atk && !S.over && !S.arrest && t === ev.town && ev.d.gate && PG_AT[t].map === mapId() && inTown(P.x, P.y) && !inTown(P.x + dx, P.y + dy) && !(ev.d.pass > S.t) && !(ev.d.chk === day() && !sickHas('yi'))) { stopHold(); pgCheck(ev); return false; }
  return TM0(dx, dy, atk);
}; }
function pgCheck(ev) {
  const g = S.ents.find(e => e.yi === 'chk' && !e.dead) || S.ents.filter(e => !e.dead && (DEF[e.def] || {}).guard).sort((a, b) => mdist(a, P) - mdist(b, P))[0];
  if (sickHas('yi')) {
    if (!g) return log('鎮衙設卡：身上有時疫的人不准出城。', 'bad');
    headOpen({ kind: 'ent', e: g, line: '「你身上帶著病，不准出城。回疫棚去，治好了再說。」', on: {},
      rows() { return [[{ act: 'yi_sneak', label: '偷出城', extra: `身法 ${pgPc(fleeP())}・失敗算偷出疫城`, cls: 'crime' }, { act: 'yi_bye', label: '算了' }]]; } });
    HEAD.on.yi_sneak = () => actRing(10, '偷出城', () => {
      if (pgU() < fleeP()) { ev.d.pass = S.t + 20; lawDeed('break_quarantine', false); log('你趁守卡的換班，混了出去。現在就走吧。', 'good'); }
      else { lawDeed('break_quarantine', true); addW('break_quarantine'); markOn(g, 'warn'); say(g, '站住！'); log('你被守卡的抓個正著。', 'bad'); }
      UI.refresh();
    }, { crime: 1 });
    HEAD.on.yi_bye = () => headClose(); return;
  }
  if (g) say(g, '出城的，過來驗身。');
  actRing(PG.CHECK, '驗身', () => { passTime(PG.CHECK, {}); ev.d.chk = day(); log('守卡的差役翻了翻你的眼皮、看了舌苔：「沒事，走吧。」今天再出城不用驗了。'); UI.refresh(); });
}
HB.yi_sneak = ['a_retreat', '偷出城'];
// 設卡：那鎮的店補貨減半（restock 之後）
{ const R0 = restock; restock = function () {
  R0(); const ev = pgEv(); if (!ev || !ev.d.gate) return;
  for (const sh in S.shops) if (sh.startsWith(ev.town === 'huiyao' ? 'hy_' : 'dy_')) for (const r of S.shops[sh]) r.n = Math.ceil(r.n / 2);
}; }

/* ---------- 藥價與黑市 ---------- */
// 疫期兩鎮藥鋪多擺清瘟散；岔口黑攤賣店價三倍（鬼市不擺貨）、收店收價 2.2 倍；把清瘟散賣給黑市＝發疫財
SHOPS.hy_apoth.stock.push(['pill_wen', 4, 6]); SHOPS.dy_apoth.stock.push(['pill_wen', 4, 7]);
SHOPS.heitan_0.stock.push(['pill_wen', 3, 18]);
// 讀舊檔補貨架（game.js loadState）不看 shelfOk：沒疫情時把補進來的清瘟散拿掉
{ const L0 = loadState; loadState = function (o) {
  if (typeof o === 'string') try { o = JSON.parse(o); } catch (e) { return L0(o); }
  const had = new Set(Object.keys((o && o.shops) || {})), r = L0(o);
  if (r && S.shops) for (const sh of ['hy_apoth', 'dy_apoth', 'heitan_0']) if (!had.has(sh) && S.shops[sh] && !shelfOk(sh, 'pill_wen')) S.shops[sh] = S.shops[sh].filter(x => x.id !== 'pill_wen');
  return r;
}; }
{ const F0 = shelfOk; shelfOk = function (sh, id, t) { if (id === 'pill_wen' && /^(hy_apoth|dy_apoth|heitan_0)$/.test(sh)) { const ev = pgEv(); return !!ev && ev.st >= 1 && ev.st <= 4; } return F0(sh, id, t); }; }
PRICE_MULTS.push((e, id) => {
  const ev = pgEv(), sh = shopOf(e); if (!ev || !pgAct(ev) || !PG.PRICE.items.includes(id) || !/apoth$/.test(sh || '')) return 1;
  const t = sh.startsWith('hy') ? 'huiyao' : 'duyin', k = pgSt(ev);
  return t === ev.town ? (k === 'spread' || k === 'peak' ? PG.PRICE.high : PG.PRICE.low) : PG.PRICE.near;
});
SELL_MULTS.push((e, it) => { const ev = pgEv(), sh = shopOf(e); return ev && pgAct(ev) && PG.PRICE.items.includes(it.id) && sh === PG_AT[ev.town].shop ? PG.PRICE.sell : 1; });
{ const B0 = stallBuys; stallBuys = function (it, sh) { const ev = pgEv(); if (it.id === 'pill_wen' && !it.st && ev && pgAct(ev) && /^(heitan_0|dark_0|gui_dy)$/.test(sh)) return PG.PRICE.blackBuy; return B0(it, sh); }; }
{ const S0 = sell; sell = function (e, idx, n) {
  const it = P.inv[idx], ev = pgEv(), prof = it && it.id === 'pill_wen' && ev && pgAct(ev) && SHOPS[shopOf(e)] && SHOPS[shopOf(e)].fence, c0 = it ? countItem(it.id) : 0;
  const r = S0(e, idx, n); if (prof && countItem('pill_wen') < c0) { lawDeed('profiteer', witnesses().length > 1); log('疫期把清瘟散賣給黑市：這叫發疫財。', 'crime'); }
  return r;
}; }

/* ---------- 逃疫的人：頭上的按鈕 ---------- */
HB.yi_let = ['a_retreat', '讓路']; HB.yi_back = ['ui_talk', '勸回去']; HB.yi_report = ['dogtag', '報卡子'];
function pgFleeHead(e) {
  const ev = pgEv(); if (!ev) return;
  headOpen({ kind: 'ent', e, line: '一家子背著包袱，臉上蒙著布：「讓我們過去吧，那邊待不得了。」', on: {},
    rows() { return [[{ act: 'yi_let', label: '讓路' }, { act: 'yi_back', label: '勸回去', extra: `說服 ${pgPc(stTalk())}・回疫棚看病` }].concat(ev.d.gate ? [{ act: 'yi_report', label: '報給卡子' }] : [])]; } });
  const all = () => S.ents.filter(x => x.yr === 'flee' && !x.dead);
  HEAD.on.yi_let = () => { headClose(); ev.d.flee++; log('你讓開了路。他們往官道那頭去了。'); };
  HEAD.on.yi_back = () => { headClose(); gainProf('shuo', 4, 20); if (pgU() < stTalk()) { all().forEach(x => (x.back = 1)); ev.d.fleeDay = day(); log('你勸他們回去疫棚看病，他們點點頭往回走。', 'good'); lawDeed('alms', true); } else { ev.d.flee++; log('他們不聽，繞過你走了。', 'bad'); } };
  HEAD.on.yi_report = () => { headClose(); all().forEach(x => (x.back = 1)); ev.d.fleeDay = day(); log('你把他們指給了守卡的差役，差役把人趕了回去。'); };
}
{ const UI0 = UI.interact; UI.interact = (e) => {
  if (!e.yi || e.st === 'h' || e.st === 'f' || e.down) return UI0(e);
  if (e.yr === 'lie') return pgPatHead(e);
  if (e.yr === 'flee') return pgFleeHead(e);
  closePanel(); headOpen({ kind: 'ent', e, line: pick(DEF[e.def].lines), on: { yi_bye() { headClose(); } }, rows() { return [[{ act: 'yi_bye', label: '走開' }]]; } });
}; }

/* ---------- 說明頁 ---------- */
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0();
  p.push(['大事', kv([['大事', '全原同時只有一件大事，一件結束後二十天內不會再起。進行中的大事在下方的狀態牌、委託榜置頂的告示、進鎮的橫幅與傳聞裡都看得到；按 J 的「大事」頁看階段、人數與過去的紀錄'],
    ['時疫', '灰窯鎮或渡陰關，夏天最常見，獸潮剛過、繁榮低、附近有災後廢墟時更容易。六個階段：先兆 2 日、初起 3 日、蔓延 6 日、高峰 4 日、消退 5 日、疫後 5 日'],
    ['先兆', '井邊有人吐、有人扶著牆走。撞井查 1 小時，之後每天的新病人少兩成、鎮衙更肯設卡'],
    ['疫棚', `初起時搭在窯神廟前（渡陰關在關市廣場）。撞躺著的病人下清瘟散（半小時；每五位一位重症，要兩帖）：社徒以上收診金，否則鎮衙每位付 ${PG.FEE} 兩。藥箱裡放藥，藥量夠病人的一半，死的人少一半。蓋著草蓆的屍首搬上板車（1 小時），收屍跟得上，病得少些`],
    ['設卡', '蔓延第一天鎮衙決定設不設卡（鎮衙頭上可以勸封、勸開，一次）。設卡時新病人少三成、不易傳到鄰鎮，但出城要驗身半小時，身上有時疫的不准出（可以擲身法偷出城，被抓算偷出疫城）；鎮上的店補貨減半'],
    ['清瘟散', `薄荷三、蛭腺一。懸壺社社徒在疫期可以在藥鋪學；不是的，藥鋪賣抄本 ${PG.RX} 兩。疫期藥鋪也擺清瘟散，藥價漲到一倍半到兩倍；黑市收得更高，但那叫發疫財`],
    ['染疫', '在疫區的鎮上每待 8 小時擲一次（看病也算時間）。時疫要清瘟散或藥鋪看診才好'],
    ['結局', `死 ${PG.END.held[0]} 人以內控住、${PG.END.hard[0]} 人以內吃力，再多是慘（鎮上冷清好一陣、原上多一處災後廢墟）。控住而且你治好 ${PG.BONUS.cured} 人以上，人緣 +${PG.BONUS.favor}、得名號「${PG.BONUS.title}」`]])]);
  return p;
}; }
