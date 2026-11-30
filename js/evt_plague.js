/* 《山海錄》大事件「時疫」的處理器（DEV-EVT-b；依據 docs/specs/SPEC-EVT.md 5.1，Q2–Q5 取甲）
 * 資料在 js/evt_data.js 的時疫區塊（D.EVT_BIG.plague、D.EVT_ACTS.pl_*、D.PLAGUE）；階段機是 js/evt.js（不改它）。
 * 這一檔只寫資料表達不了的部分，全部經過既有的公開接口：
 *   病人與死亡（5.1.2–5.1.3）：病人存成一個數字 sick（期望值，沒有雜訊）；每日新病人＝基礎 × 倍率（查過井、設卡、收屍，下限 ×0.3），
 *     先加新病人，再算當日 10% 好轉、2.5% 死（疫棚藥量夠時減半）；死者小數累積，滿 1 才交給 SHL_NPC.plagueDeath 挑一個人。
 *   波及（5.1.3）：高峰第 1 日沿官道擲；玩家帶疫進沒疫的鎮 10%（包 DYN.arrived）。波及版只有初起 2 日、消退 3 日，不設卡、不生疫棚。
 *   玩家染疫（5.1.4）：回答 Time.mod('sick.yiZone')（js/sick.js 逐片累積）。
 *   疫棚與行醫（5.1.5）：看病、施藥、收屍走 D.EVT_ACTS；懸壺社社員另在行醫入口多時疫病患（RT.heal.addSurge），治好的也從 sick 扣。
 *   設卡（5.1.7）：game.js travel() 問 depart()；偷出城、學方子、買抄本是有條件的行動，自己登記在 DYN.bldActs。
 *   藥價與黑市（5.1.8）：DYN.EV.priceFns、包 DYN.EV.sellMult、包 SHL_BLACK.buysHere／afterSell（不改 black.js）、黑攤上架走 DYN.EV.shelfFns。
 *   路上「逃疫的人」（S11）：登記進 DYN.ROAD（權重只在時疫鄰邊的路上不是 0）。
 * 擲骰一律世界擲骰 wrnd（標籤 evt-plague-*），不吃 S.rng。孩童（SPEC-CHILD）：挑死者交給 npc.js（canTarget 在就先問）；病人是數字，不挑人。
 */
'use strict';

window.SHL_PLAGUE = (function () {
  const G = window.SHL, D = window.SHL_DATA, TM = window.SHL_TIME, EVT = window.SHL_EVT, DYN = window.SHL_DYN;
  if (!G || !EVT || !DYN || !D.PLAGUE || !D.EVT_BIG.plague) return null;
  const K = G._k, C = D.PLAGUE, STR = C.STR, BIG = D.EVT_BIG.plague;
  const S = () => K.S;
  const today = () => K.dayOf(S().t);
  const tx = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v && v[k] !== undefined ? v[k] : m));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const r2 = (x) => Math.round(x * 100) / 100;
  const nm = (id) => (D.NODES[id] ? D.NODES[id].name : id);
  const SICK = () => window.SHL_SICK, NPC = () => window.SHL_NPC, LAW = () => window.SHL_LAW, RT = () => window.SHL_ROUTE;
  const roll = (tag, i) => K.wrnd('evt-plague-' + tag, today(), i | 0);
  const stageK = (e) => BIG.stages[e.stage].k;
  const ACTIVE = ['onset', 'spread', 'peak', 'wane']; // 疫區＝初起到消退
  if (D.FAVOR_STR && D.FAVOR_STR.why && !D.FAVOR_STR.why.plague) D.FAVOR_STR.why.plague = '時疫裡出力'; // 地方好感記事頁的來由

  // ================= 查詢 =================
  function lives() { const s = S(); return s && s.evt ? EVT.live().filter((e) => e.key === 'plague') : []; }
  function spillOn(e, t) { const x = e.d.sp[t]; return !!x && !x.done; }
  // 這個地方現在是不是疫區；回傳那件事件
  function zoneEv(t) { return lives().find((e) => (t === e.town && ACTIVE.includes(stageK(e))) || spillOn(e, t)) || null; }
  function zone(t) { return !!zoneEv(t); }
  function sickOf(e, t) { return t === e.town ? e.d.sick : e.d.sp[t] ? e.d.sp[t].sick : 0; }
  function mainOn(e) { return ACTIVE.includes(stageK(e)); }
  function playerYi() { const SK = SICK(); return !!(SK && SK.has('yi')); }

  // ================= 每日：新病人、好轉、死亡 =================
  function mult(e) {
    const M = C.MULT; let m = 1;
    if (e.d.well) m *= M.well;
    if (e.d.gate) m *= M.gate;
    if (e.d.dead > 0 && e.d.buried >= e.d.dead * M.buryNeed) m *= M.buried; // 今天以前的死者都有人收屍（收屍次數 ≥ 死者 × 0.5）
    return Math.max(M.floor, m);
  }
  // 一處（主鎮或波及的鎮）的一天：x＝{ sick, cases, dead, deadAcc }；回傳今天死了幾人
  function dayOf(e, t, x, add, d) {
    x.sick += add; x.cases = r2((x.cases || 0) + add);
    const medOk = t === e.town && e.d.med > 0 && e.d.med >= x.sick / 2;
    const die = x.sick * C.DIE_P * (medOk ? C.MED_DIE : 1), heal = x.sick * C.HEAL_P;
    x.sick = Math.max(0, x.sick - die - heal);
    if (t === e.town) { e.d.cured = r2(e.d.cured + heal); e.d.med = Math.max(0, e.d.med - Math.ceil(x.sick / 2)); }
    x.deadAcc += die;
    return kill(e, t, x, d);
  }
  function kill(e, t, x, d) {
    let n = 0;
    while (x.deadAcc >= 1 - 1e-9) { x.deadAcc -= 1; x.dead++; n++; who(e, t, d, x.dead); }
    x.deadAcc = Math.max(0, x.deadAcc);
    return n;
  }
  // 挑一個具體的人（npc.js）：有職位的一次最多 1 位、該鎮死者 ≥ 6 之後；玩家見過面的多一句
  function who(e, t, d, i) {
    const N = NPC(); if (!N || !N.plagueDeath) return;
    const seatOk = t === e.town && e.d.seatDead < C.SEAT.max && e.d.dead > C.SEAT.after;
    const p = N.plagueDeath(t, d, { seatOk, i: i + (t === e.town ? 0 : 1000) });
    if (!p) return;
    if (p.seat) e.d.seatDead++;
    if (p.met >= 1) K.log(tx(STR.known, { name: p.sur + p.given }), 'bad');
  }
  function day(e, d) {
    syncAlias();
    const k = stageK(e);
    // 主鎮
    if (k !== 'omen') {
      const add = e.d.base > 0 ? e.d.base * mult(e) : 0;
      const n = dayOf(e, e.town, e.d, add, d);
      e.d.deadToday = n;
      e.d.peak = Math.max(e.d.peak, r2(e.d.sick));
      e.d.sick = r2(e.d.sick); e.d.deadAcc = r2(e.d.deadAcc);
      if (n && S().loc === e.town) K.log(tx(STR.death, { town: nm(e.town), n }), 'bad');
    }
    // 波及的鎮
    Object.keys(e.d.sp).forEach((t) => {
      const x = e.d.sp[t]; if (x.done) return;
      const i = d - x.born, [on, wane] = C.SPILL.stages;
      const add = i >= 1 && i <= on[0] ? on[1] : i > on[0] && i <= on[0] + wane[0] ? wane[1] : 0;
      dayOf(e, t, x, add, d); x.sick = r2(x.sick); x.deadAcc = r2(x.deadAcc);
      if (i >= on[0] + wane[0]) settleSpill(e, t, x, d);
    });
    patients(e);
  }
  function settleSpill(e, t, x, d) {
    x.deadAcc += x.sick * C.END_DIE; x.sick = 0; kill(e, t, x, d); x.done = true;
    e.d.spill = e.d.spill.filter((y) => y !== t);
  }
  // 社員：行醫入口每日多 min(4, ceil(sick ÷ 5)) 位時疫病患（走 route_heal.js 的天候病患 surge，症狀 yi）
  function patients(e) {
    const R = RT(); if (!R || !R.heal || R.rankOf('xuanhu') < 0) return;
    [e.town].concat(e.d.spill).forEach((t) => {
      const at = C.HEAL[t], s = sickOf(e, t); if (!at || !(s > 0) || (t === e.town && !mainOn(e))) return;
      let n = Math.min(C.PATIENTS.max, Math.ceil(s / C.PATIENTS.per));
      if (t === e.town && e.d.half) n = Math.ceil(n / 2); // 消退：疫棚縮成一半
      if (n > 0) R.heal.addSurge('plague', n, { days: 1, at: [at], sym: ['yi'] });
    });
  }

  // ================= 階段的效果（資料 fx 交給處理器的那幾種） =================
  function fx(e, f, d) {
    switch (f.k) {
      case 'cases': e.d.base = f.n; break;
      case 'gate': decideGate(e); break;
      case 'ungate': if (e.d.gate) { e.d.gate = false; note(tx(STR.gateOff, { town: nm(e.town) })); } break;
      case 'half': e.d.half = true; break;
      case 'spill': {
        (C.NEAR[e.town] || []).forEach((t, i) => {
          const p = f.p * (e.d.gate ? C.SPILL.gateMult : 1) + e.d.flee * C.SPILL.fleeAdd;
          if (roll('spill-' + t, i) < p) spill(e, t, d);
        });
        break;
      }
      case 'migrate': DYN.addMod({ k: 'npcMigrate', town: e.town, v: f.v, until: d + f.days - 1 }); break;
    }
  }
  function note(t) { if (DYN.inTownNow()) K.log(t, 'bad'); }
  function gateP(e) { const G0 = C.GATE, t = K.townOf(e.town); return G0.a + G0.kG * ((t ? t.Geff : 1) - 1) + (e.d.well ? G0.well : 0) + e.d.urge * G0.urge; }
  // 鎮衙設不設卡：同一個擲骰值 u，跟（勸過以後的）機率比；蔓延期間勸成功就重新比一次
  function decideGate(e) {
    if (e.d.gateU === undefined) e.d.gateU = K.wrnd('evt-plague-gate-' + e.town, e.born, 0);
    const was = e.d.gate; e.d.gate = e.d.gateU < gateP(e);
    if (e.d.gate && !was) note(tx(STR.gateOn, { town: nm(e.town) }));
    if (!e.d.gate && was) note(tx(STR.gateOff, { town: nm(e.town) }));
  }
  function spill(e, t, d) {
    if (t === e.town || e.d.sp[t] || !D.NODES[t]) return false;
    e.d.sp[t] = { born: d, sick: 0, cases: 0, dead: 0, deadAcc: 0, done: false };
    e.d.spill.push(t);
    K.log(tx(STR.spill, { town: nm(t) }), 'bad');
    return true;
  }
  // 設卡期間：ΔP* 額外 −1；補貨減半（同受創的少貨）
  DYN.offHooks.push((d, add) => { lives().forEach((e) => { if (e.d.gate) add({ town: e.town, P: C.GATE.P }); }); });

  // ================= 結束（5.1.10）：剩下的病人一次結算，再照死者判結局 =================
  function judge(e) {
    const d = today();
    e.d.deadAcc += e.d.sick * C.END_DIE; e.d.cured = r2(e.d.cured + e.d.sick * (1 - C.END_DIE)); e.d.sick = 0;
    kill(e, e.town, e.d, d); e.d.deadAcc = r2(e.d.deadAcc);
    Object.keys(e.d.sp).forEach((t) => { if (!e.d.sp[t].done) settleSpill(e, t, e.d.sp[t], d); });
    e.d.gate = false;
    return undefined; // 照資料的 ends 判
  }
  function end(e, r) {
    syncAlias(e);
    const B = C.BONUS;
    if (r === 'held' && e.d.curedByYou >= B.cured) {
      EVT.favor(e.town, B.favor, 'plague');
      EVT.X().title = { id: 'plague', name: B.title, until: today() + B.days - 1 };
      const R = RT(); if (R && R.rankOf('xuanhu') >= 0) R.gainRep('xuanhu', B.rep);
      K.log(tx(STR.title, { town: nm(e.town), n: e.d.curedByYou, title: B.title }), 'good');
    }
  }
  function view(e) {
    const sick = Math.round(e.d.sick + e.d.spill.reduce((a, t) => a + e.d.sp[t].sick, 0));
    return tx(STR.view, { sick, dead: e.d.dead, curedByYou: e.d.curedByYou, gate: e.d.gate ? STR.viewGate : '' });
  }

  // ================= 玩家的行動 =================
  function medsFor(sev) {
    const SK = SICK(); if (!SK) return [];
    const out = [];
    S().pack.forEach((it, i) => { const m = SK.medOf(it); if (!m) return; const r = SK.treat('yi', sev, m); if (r !== 'no') out.push({ i, it, r, t: SK.cureTier('yi', m) }); });
    const rank = { cure: 0, light: 1, weak: 2 };
    return out.sort((a, b) => rank[a.r] - rank[b.r] || a.t - b.t); // 治得好的先；同一級先用藥力剛好的
  }
  function takeOne(o) { const it = S().pack[o.i], copy = Object.assign({}, it, { n: 1 }); it.n -= 1; if (it.n <= 0) S().pack[o.i] = null; return copy; }
  const here = (e) => S().loc === e.town; // 波及的鎮沒有疫棚、鎮衙不管（5.1.3）
  function tend(e) {
    const s = S(), t = s.loc;
    if (!here(e)) return STR.noShed;
    if (!(e.d.sick >= 0.5)) return STR.noSick;
    const sev = e.d.lit ? 'light' : roll('sev', e.d.tendN) < C.SEVERE ? 'severe' : 'light';
    const list = medsFor(sev); if (!list.length) return STR.noMed;
    const o = list[0], it = takeOne(o), name = G.itemName(it);
    e.d.tendN++;
    K.passTime(0.5, { exposure: 'town' }); if (s.dead) return '';
    if (SICK() && SICK().yiAdd) SICK().yiAdd(0.5); // 給病人下藥一次算 1 小時（0.5 小時本身已經累積）
    if (o.r === 'light') { e.d.lit = true; return tx(STR.lighter, { med: name }); }
    if (o.r === 'weak') return tx(STR.weak, { med: name, need: sev === 'severe' ? '強' : '中' });
    e.d.lit = false;
    e.d.sick = r2(Math.max(0, e.d.sick - 1)); e.d.curedByYou++;
    const bid = s.townTab, pt = { id: 'plague:' + e.id + ':' + e.d.tendN, entry: bid, day: today(), i: 100 + e.d.tendN, who: '病人', syms: ['yi'], severe: sev === 'severe', surge: 'plague' };
    // 診金：懸壺社社徒以上照行醫（收購價 × 1.5、聲望 +1／重症 +3）；不是社員，鎮衙每治好一位付 4 兩（財庫 T < 20 不付）
    const R = RT(); let pay;
    if (R && R.heal && R.rankOf('xuanhu') >= 1) {
      const fee = R.heal.feeOf(it, C.HEAL[t] || bid); s.silver += fee; e.d.fee += fee; R.gainRep('xuanhu', sev === 'severe' ? C.REP_SEVERE : C.REP);
      pay = tx(STR.payFee, { n: fee });
    } else {
      const tw = K.townOf(t);
      if (tw && tw.T >= C.FEE_T) { tw.T -= C.FEE; s.silver += C.FEE; e.d.fee += C.FEE; pay = tx(STR.payGov, { n: C.FEE }); } else pay = STR.payNone;
    }
    s.stats.maxSilver = Math.max(s.stats.maxSilver || 0, s.silver);
    const L = LAW(); if (L) L.act('give_potion', { seen: true, bld: bid }); // 輕善；地方好感由 heal.cured 算（同行醫）
    TM.emit('heal.cured', { f: 'plague', patient: pt, fee: 0, rep: 0 }); // 地方好感 +1／重症 +2（疫區每日上限 4）、25% 是真的居民（個人關係）
    return tx(STR.cure, { sev: sev === 'severe' ? STR.cureSev : '', med: name, pay });
  }
  function donate(e) {
    if (!here(e)) return STR.noShed;
    const list = medsFor('light').filter((o) => o.r === 'cure'); if (!list.length) return STR.noMed;
    const it = takeOne(list[0]); e.d.med++;
    const L = LAW(); if (L) L.act('give_potion', { seen: true }); // 每份輕善；地方好感每 2 份 +1（favor_data 的送藥 0.5）
    return tx(STR.donate, { med: G.itemName(it), n: e.d.med });
  }
  function bury(e) {
    if (!here(e)) return STR.noShed;
    if (!e.d.deadToday) return STR.buryNone;
    if ((e.d.buryDay === today() ? e.d.buryToday : 0) >= e.d.deadToday) return STR.buryDone;
    K.passTime(1, { exposure: 'town' }); if (S().dead) return '';
    if (e.d.buryDay !== today()) { e.d.buryDay = today(); e.d.buryToday = 0; }
    e.d.buryToday++; e.d.buried++;
    const L = LAW(); if (L) L.act('bury_corpse', { seen: true }); // 中善；地方好感 +1
    return STR.bury;
  }
  function well(e) {
    if (!here(e)) return STR.noShed;
    if (stageK(e) !== 'omen') return STR.wellLate;
    e.d.well = true; return STR.well;
  }
  const talkP = () => clamp(0.25 + K.profLv('shuo') * 0.007 + (K.attrVal('kou') - 10) * 0.05, 0.05, 0.92); // 沿用 dyn_town.js 的說服公式
  function urge(e, k) {
    if (!here(e)) return STR.noShed;
    if (e.d.urge) return STR.urgeDone;
    K.passTime(0.5, { exposure: 'town' }); if (S().dead) return '';
    K.gainProf('shuo', 6, 20);
    if (roll('urge', e.acts[k] ? 1 : 0) >= talkP()) return STR.urgeFail;
    e.d.urge = k === 'pl_close' ? 1 : -1;
    if (stageK(e) === 'spread') decideGate(e); // 已經決定過：照勸過的機率重新比一次
    return STR.urgeOk;
  }
  EVT.FN.plague = {
    start: () => syncAlias(), day, fx, hide: (e) => S().loc !== e.town, stage: () => syncAlias(), judge, end, view,
    well: (e) => well(e), tend: (e) => tend(e), donate: (e) => donate(e), bury: (e) => bury(e), urge: (e, k) => urge(e, k),
  };

  // ================= 設卡（5.1.7）：只管出城 =================
  const fleeP = () => { const F = D.LAW.CHECK.flee; return clamp(F.a + F.kShen * (K.attrVal('shen') - 10) + F.kShan * K.profLv('shan') + (TM.phaseOf(S().t) === 'night' ? F.night : 0), F.lo, F.hi); }; // 沿用 SPEC-02 拒檢的公式
  function gateHere() { const s = S(); return lives().find((e) => e.d.gate && e.town === s.loc) || null; }
  // game.js travel() 出發前：回 true＝不准走（已寫日誌）
  function depart(to, p) {
    const s = S(), e = gateHere(); if (!e || to === s.loc) return false;
    if (playerYi()) {
      if (e.d.sneak === s.t) return false; // 剛偷出來
      if (p && p.edges && p.edges.some((x) => x.dark)) { K.log(STR.dark); const L = LAW(); if (L) L.act('break_quarantine', { seen: false }); return false; }
      K.log(STR.blocked, 'bad'); return true;
    }
    K.passTime(C.BREAK.checkMins / 60, { exposure: 'town' }); K.log(STR.checked);
    return !!s.dead;
  }
  function sneak(e) {
    const s = S(), L = LAW();
    if (K.wrnd('evt-plague-sneak', today(), s.t % 1440) < fleeP()) { e.d.sneak = s.t; if (L) L.act('break_quarantine', { seen: false }); return STR.sneakOk; }
    K.log(STR.sneakFail, 'bad');
    if (L) { L.act('break_quarantine', { seen: true }); L.openCheck(s.loc, L.jurAt(s.loc), [{ id: 'break_quarantine' }], { title: STR.sneakBtn, then: 'enter' }); }
    return STR.sneakFail;
  }
  // 有條件的行動：偷出城（設卡、身上有時疫）、學清瘟散（社徒）、買抄本（疫期的藥鋪）
  DYN.bldActs.push((bid) => {
    const s = S(), B = D.BUILDINGS[bid], out = []; if (!B || B.place !== s.loc) return out;
    const e = gateHere();
    if (e && playerYi() && C.GOV[e.town] === bid) out.push({ k: 'pl_sneak', label: '〔時疫〕' + STR.sneakBtn, note: tx(STR.sneakNote, { p: Math.round(fleeP() * 100) }), off: false, run: () => sneak(e) });
    const z = zoneEv(s.loc), CR = window.SHL_CRAFT;
    if (z && B.type === 'apoth' && CR && !CR.knownList('yao').includes('r_wen')) {
      const R = RT();
      if (R && R.rankOf('xuanhu') >= 1) out.push({ k: 'pl_learn', label: '〔時疫〕' + STR.learnBtn, note: STR.learnNote, off: false, run: () => { CR.knownList('yao').push('r_wen'); return STR.learned; } });
      else if (K.countItem('rx_r_wen') < 1) out.push({ k: 'pl_rx', label: '〔時疫〕' + STR.rxBtn, note: tx(STR.rxNote, { n: C.RX_PRICE }), off: s.silver < C.RX_PRICE, run: () => { s.silver -= C.RX_PRICE; K.addItem({ k: 'rx_r_wen', n: 1 }); return tx(STR.rxGot, { n: C.RX_PRICE }); } });
    }
    return out;
  });
  // 先兆：進疫區那鎮的藥鋪，掌櫃說一句（每日一次）
  TM.on('bld.enter', (x) => {
    const s = S(), B = x && D.BUILDINGS[x.bid]; if (!B || B.type !== 'apoth' || !s.evt) return;
    const e = lives().find((y) => y.town === B.place && stageK(y) === 'omen'); if (!e || e.d.omenSaid === today()) return;
    e.d.omenSaid = today(); K.log(STR.apoth);
  });
  // 疫棚、藥鋪的一段話
  DYN.bldTexts.unshift((bid) => {
    const s = S(); if (!s || !s.evt) return '';
    const e = lives().find((x) => x.town === s.loc); if (!e) return '';
    if (stageK(e) === 'omen' && D.BUILDINGS[bid].type === 'apoth') return STR.apoth;
    if (C.SHED[e.town] === bid && mainOn(e)) return tx(STR.shed, { sick: Math.round(e.d.sick), med: e.d.med, today: e.d.deadToday, gate: e.d.gate ? STR.shedGate : '' });
    return '';
  });

  // ================= 玩家染疫（5.1.4）：js/sick.js 問這裡；loc 為 null＝問「哪裡有時疫」 =================
  TM.mod('sick.yiZone', (c) => {
    if (!S() || !S().evt) return undefined;
    if (c.loc === null) return lives().some((e) => mainOn(e) || e.d.spill.length) ? 1 : undefined;
    const e = zoneEv(c.loc); if (!e) return undefined;
    const I = C.INFECT; return Math.min(I.cap, I.a + I.k * sickOf(e, c.loc));
  });
  // 社員行醫入口治好的時疫病患：從 sick 扣、記在你名下（診金、聲望、好感由 route_heal.js 與 favor.js 照行醫算）
  TM.on('heal.cured', (ev) => {
    const pt = ev && ev.patient; if (!pt || ev.f === 'plague' || pt.surge !== 'plague') return;
    const B = D.BUILDINGS[pt.entry], t = B && B.place, e = t && lives().find((x) => x.town === t || x.d.sp[t]); if (!e) return;
    const x = t === e.town ? e.d : e.d.sp[t]; x.sick = r2(Math.max(0, x.sick - 1)); e.d.curedByYou++;
  });
  // 遷出倍率（結局「慘」）
  TM.mod('npc.migrateMult', (c) => DYN.modMul('npcMigrate', (m) => m.town === c.town));

  // ================= 玩家帶疫進城（Q3 甲）：沒疫的鎮擲 0.1 → 開波及版；路線預覽提示 =================
  const baseArrived = DYN.arrived;
  DYN.arrived = (id) => {
    const r = baseArrived(id);
    const e = lives()[0];
    if (e && playerYi() && C.CARRY_TOWNS.includes(id) && id !== e.town && !e.d.sp[id] && K.wrnd('evt-plague-carry-' + id, today(), S().t % 1440) < C.CARRY_P) {
      if (spill(e, id, today())) K.log(tx(STR.carry, { town: nm(id) }), 'bad');
    }
    return r;
  };
  const UI = window.SHL_DYNUI;
  if (UI && UI.departSub) {
    const baseSub = UI.departSub;
    UI.departSub = (S0) => {
      const h = baseSub(S0), dest = S0.dest, e = lives()[0];
      const warn = e && playerYi() && C.CARRY_TOWNS.includes(dest) && dest !== e.town && !e.d.sp[dest];
      return h + (warn ? '<em class="red" data-testid="route-plague">' + STR.carryHint + '</em>' : '');
    };
  }

  // ================= 灰窯救苦棚 GD-08：疫期內做成別名，指到窯神廟（5.1.5） =================
  function syncAlias(gone) {
    const A = D.SITE_ALIAS; if (!A) return;
    const [pt, town, bid] = C.ALIAS, on = lives().some((e) => e !== gone && e.town === town && stageK(e) !== 'omen');
    if (on) A[pt] = [town, bid]; else delete A[pt];
  }

  // ================= 藥價與黑市（5.1.8） =================
  const isWen = (it) => !!it && (it.k === 'pill_wen' || !!(it.m && it.m.rid === 'r_wen'));
  const priceItem = (k) => C.PRICE.items.includes(k);
  // 買價：疫區的藥鋪 初起、消退 ×1.5，蔓延、高峰 ×2；鄰鎮藥鋪 ×1.2（只看主鎮；跟季節市價相乘時照 season.js 夾 0.75–1.5）
  DYN.EV.priceFns.push((bid, k) => {
    const B = D.BUILDINGS[bid]; if (!B || B.type !== 'apoth' || !priceItem(k) || !S() || !S().evt) return 1;
    let v = 1;
    lives().forEach((e) => {
      if (!mainOn(e)) return;
      const sk = stageK(e);
      if (B.place === e.town) v *= sk === 'spread' || sk === 'peak' ? C.PRICE.high : C.PRICE.low;
      else if ((C.NEAR[e.town] || []).includes(B.place)) v *= C.PRICE.near;
    });
    return v;
  });
  const baseSellMult = DYN.EV.sellMult;
  DYN.EV.sellMult = (bid, k) => {
    let v = baseSellMult ? baseSellMult(bid, k) : 1;
    const B = D.BUILDINGS[bid];
    if (B && B.type === 'apoth' && priceItem(k) && lives().some((e) => mainOn(e) && e.town === B.place)) v *= C.PRICE.sell;
    return v;
  };
  const anyOn = () => lives().some(mainOn);
  const BL = window.SHL_BLACK, BLK = ['stall', 'guishi'];
  if (BL) {
    const baseBuys = BL.buysHere, baseAfter = BL.afterSell;
    // 黑市收清瘟散：藥鋪收購倍率 × 2.2（平常不收）
    BL.buysHere = (B, it) => { const r = baseBuys(B, it); return B && BLK.includes(B.black) && !r && isWen(it) && anyOn() ? (D.BLACK ? D.BLACK.DRUG.apoth : 1.15) * C.PRICE.blackBuy : r; };
    // 發疫財：疫期把清瘟散賣給黑市（輕惡；沒人看見減半；被看見時該鎮地方好感 −3，favor_data 的 profiteer）
    BL.afterSell = (it, n, got, B) => { const r = baseAfter(it, n, got, B); if (B && BLK.includes(B.black) && isWen(it) && anyOn()) { const L = LAW(); if (L) L.act('profiteer', { loc: B.place || S().loc }); } return r; };
  }
  // 黑攤、鬼市賣清瘟散（店價 × 3；店價＝灰窯行情 × 1.8，同流浪商人的「店價」）；設卡的鎮補貨減半
  DYN.EV.shelfFns.push(() => {
    const s = S(); if (!s || !s.evt) return;
    if (anyOn()) Object.keys(D.BUILDINGS).forEach((bid) => { if (BLK.includes(D.BUILDINGS[bid].black) && s.shops[bid]) s.shops[bid].push({ it: { k: 'pill_wen', n: 1 }, price: Math.round(D.PRICES.huiyao.pill_wen * 1.8 * C.PRICE.black), stock: C.PRICE.blackN, rep: null }); });
    lives().forEach((e) => { if (!e.d.gate) return; (D.PLACES[e.town] ? D.PLACES[e.town].buildings : []).forEach((bid) => { const L = s.shops[bid]; if (L && L.length > 1) s.shops[bid] = L.filter((r, i) => i % 2 === 0); }); });
  });

  // ================= 路上「逃疫的人」（S11）：時疫鄰邊的路上 =================
  const ROAD = DYN.ROAD, RS = D.DYN_EV_STR && D.DYN_EV_STR.road, F = STR.flee;
  if (ROAD && RS && DYN.EV.handlers) {
    const edgeEv = (edges) => lives().find((e) => mainOn(e) && edges.some((x) => (x.a === e.town || x.b === e.town)));
    ROAD.ev_plague_flee = {
      weight: (c) => (edgeEv(c.edges) ? 1 : 0),
      start(ev, c) { const e = edgeEv(c.edges); ev.pl = e.id; ev.town = e.town; ev.to = c.dest; RS.ev_plague_flee.text = tx(F.text, { town: nm(e.town) }); },
      opts: () => ['let', 'back', 'report'],
      choose(ev, k) {
        const e = lives().find((x) => x.id === ev.pl), done = (t, cls) => { ev.result = t; ev.dyn.opts = []; K.log(t, cls); };
        if (k === 'let') { if (e) e.d.flee++; return done(tx(F.let, { to: nm(ev.to) })); }
        if (k === 'back') {
          K.gainProf('shuo', 4, 20);
          if (K.wrnd('evt-plague-flee', today(), S().t % 1440) < talkP()) { const FV = window.SHL_FAVOR; if (FV) FV.add(ev.town, 1, 'plague'); else EVT.favor(ev.town, 1, 'plague'); return done(F.back, 'good'); }
          if (e) e.d.flee++; return done(F.backFail);
        }
        if (k === 'report') return done(F.report);
      },
    };
    RS.ev_plague_flee = { title: F.title, text: F.text, opts: F.opts };
    DYN.EV.handlers.ev_plague_flee = { choose: (ev, kk) => ROAD.ev_plague_flee.choose(ev, kk), done: (ev) => { K.arrive(ev.dest); return true; } };
  }

  return { zone, zoneEv, depart, lives, spill, syncAlias, gateP, decideGate, isWen, sickOf, view: (e) => view(e) };
})();
