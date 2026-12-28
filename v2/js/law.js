'use strict';
/* V2-H 律法與通緝：善惡、通緝、目擊者的反應、差役照檔次行動、盤查與逮捕、坐牢、鎮衙消案、店家加價與拒絕。
   規則與數字照舊版 js/law.js（act、crime、addW、stepTier、daily、openCheck、choose、arrest、judge、rescue、escape、bribeGuard、parole、due、startFront、frontTick、releaseFront、desert、payoff、priceMult、refuse），
   表與字串讀 SHL_DATA.LAW、LAW_STR（js/law_data.js）。鎮內是王法，鎮外沒有管轄；灰窯鎮與渡陰關（V2-CA）同屬王法，通緝相通，在哪個鎮被抓就關哪個鎮的牢。 */
const LAW = SHL_DATA.LAW, LAWS = SHL_DATA.LAW_STR;
const fill = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v && v[k] !== undefined ? v[k] : m));
const r2 = (x) => Math.round(x * 100) / 100;
const pc = (p) => Math.round(p * 100 + 1e-9) + '%';
const BOUNTY = (w) => Math.round((w * w) / 10);

// 第二版自有的罪：舊版 DEEDS／CHARGES 沒有，數字是第二版定的（善惡照偷竊級；撬鎖照偷竊、擅闖照妨礙的通緝值；奉獻箱算偷竊）
const DEED = Object.assign({}, LAW.DEEDS, {
  lock: { cls: 'evil', base: 2, charge: 'lock' }, tres: { cls: 'evil', base: 1, charge: 'tres' },
  animal: { cls: 'evil', base: 2 }, holy: { cls: 'evil', base: 4, charge: 'steal' }, drug_spiked: { cls: 'evil', base: 6 },   // 下藥被發現：舊版 black_data.js 中惡 6，不另記罪
  donate: { cls: 'good_mid', base: 1.5 }
});
const CHARGE = Object.assign({}, LAW.CHARGES, { lock: { wang: 6 }, tres: { wang: 5 } });
const CHARGE_N = Object.assign({}, LAWS.charge, { lock: '撬鎖', tres: '擅闖民宅' });
const DEED_N = Object.assign({}, LAWS.deed, { lock: '撬鎖', tres: '擅闖民宅', animal: '虐待動物', holy: '褻瀆奉獻箱', donate: '奉獻', drug_spiked: '下藥' });
// 鎮的 O、G 照舊版灰窯開局值（第二版沒有鎮的日結）
// 這一鎮的治安與駐軍（V2-DC 城況 towns.js；沒有就照舊版初值）
const HY = { get O() { return typeof twNow === 'function' && S ? twNow().O : SHL_DATA.WORLD.START.huiyao.O; }, get Gnom() { return typeof twNow === 'function' && S ? twNow().Geff : SHL_DATA.WORLD.START.huiyao.Gnom; } };

/* ---------- 狀態（存在 P.law；P.karma＝善惡值 K，P.wanted＝通緝檔 0–4） ---------- */
function lawSt() {
  if (!P.law) P.law = { w: 0, tierT: 0, felony: false, charges: [], fugitive: false, goodDay: -1, goodToday: 0, good30: [], pend: null, pass: 0, resist: 0, mode: null, gate: 0, case: null, wday: -1 };
  const C = P.law.case, L = P.law;   // 舊存檔的牢（重罪暫代坐牢 10 天）：照原刑期坐完
  if (C && !C.jur) Object.assign(C, { verdict: 'jail', stage: 'jail', jur: 'wang', t0: S.t, hk: Math.floor(S.t / 60), map: mapId(), noticed: [], vis: [] });
  // 舊存檔剛刑滿（那時放人把通緝設成 5）：之後沒再記過罪的，照新規矩這一案了結（V2-BA）
  if (!L.r2) { L.r2 = 1; const i = (S.log || []).map(l => l.t).findLastIndex(t => /刑滿出獄/.test(t)); if (!C && i >= 0 && L.w > 0 && L.w <= LAW.JAIL.releaseW && !S.log.slice(i).some(l => /記下|報了官/.test(l.t))) clearW(0); }
  return P.law;
}
const wday = () => TM.wdayOf(S.t);
const kTier = (k) => { for (const [id, lo] of LAW.K_TIERS) if (k >= lo) return id; return 'xiong'; };
const K_ORDER = ['xiong', 'bad', 'normal', 'good', 'yi'];
function karmaName(k) { return LAWS.karma[kTier(k)]; }
const tierName = () => LAWS.tier[P.wanted || 0];
const jurHere = () => (inTown(P.x, P.y) || onGuandao(P.x, P.y) ? 'wang' : 'none');   // 南門到岔口的官道也歸王法（black.js）
const hasStolen = () => P.inv.some(i => i.st);

/* ---------- 善惡（舊版 setK、tFactor、goodCap、act 的善惡部分） ---------- */
function setK(k) {
  const from = kTier(P.karma); P.karma = clamp(r2(k), LAW.K_MIN, LAW.K_MAX); const to = kTier(P.karma);
  if (to !== from) log(fill(LAWS.karmaUp, { from: LAWS.karma[from], to: LAWS.karma[to] }), K_ORDER.indexOf(to) < K_ORDER.indexOf(from) ? 'bad' : 'good');
}
function addKarma(n) { setK(P.karma + n); }
// 對象係數：差役 0.7、孩子 2.0、其他人 1.0
const victimTag = (e) => !e || e.k !== 'npc' ? 'innocent' : DEF[e.def].guard ? 'guard' : DEF[e.def].job === 'kid' ? 'weak' : 'innocent';
const tFactor = (tag) => Math.min(LAW.T_MAX, LAW.T[tag] === undefined ? 1 : LAW.T[tag]);
function goodCap(k) { for (const [hi, cap] of LAW.GOOD_CAP) if (k < hi) return cap; return 0.25; }
const heavyGood = (k) => LAW.HEAVY_GOOD * (k < 0 ? 0.5 : k < 30 ? 1 : k < 100 ? 0.75 : 0.5);
// 一件事的善惡：回 ΔK。seen＝有沒有人看見（沒人看見的惡事只算一半）；重善照舊版 act 的季額度（P.law.heavySeason／heavyCount／lastHeavyWday）
function lawDeed(id, seen, victim) {
  const Dd = DEED[id]; if (!Dd) return 0; const s = lawSt(), wd = wday(), V = seen ? 1 : LAW.UNSEEN;
  if (s.goodDay !== wd) { s.goodDay = wd; s.goodToday = 0; }
  const se = Math.floor(wd / LAW.HEAVY_SEASON_DAYS); if (s.heavySeason !== se) { s.heavySeason = se; s.heavyCount = 0; s.lastHeavyWday = -1; }
  let dk = 0;
  if (Dd.cls === 'evil') dk = Math.max(LAW.SINGLE_EVIL_MIN, -Dd.base * (Dd.tmul ? tFactor(victimTag(victim)) : 1) * V);
  else if (Dd.cls === 'fixed') dk = Dd.dk;
  else if (Dd.cls === 'good_light' || Dd.cls === 'good_mid') { dk = Math.max(0, Math.min(Dd.base * V, goodCap(P.karma) - s.goodToday)); s.goodToday = r2(s.goodToday + dk); }
  else if (Dd.cls === 'good_heavy' && s.heavyCount < LAW.HEAVY_PER_SEASON && (!s.heavyCount || wd - s.lastHeavyWday >= LAW.HEAVY_GAP_WDAY)) {   // 重善：一季（30 日）最多兩件、相隔 15 日，不夠就 ΔK 0
    dk = heavyGood(P.karma) * V; s.heavyCount++; s.lastHeavyWday = wd;
  }
  if (Dd.cls.startsWith('good')) { s.good30.push({ wday: wd, cls: Dd.cls.slice(5) }); s.good30 = s.good30.filter(g => wd - g.wday < LAW.GOOD30_DAYS); }
  if (dk) setK(P.karma + dk);
  const n = r2(dk), sign = n > 0 ? '+' : n < 0 ? '−' : '';
  log(fill(LAWS.deedLog, { deed: DEED_N[id] || id, dk: sign + Math.abs(n), seen: Dd.cls === 'evil' ? (seen ? LAWS.seenTag : LAWS.unseen) : '' }), dk < 0 ? 'bad' : dk > 0 ? 'good' : '');
  return dk;
}

/* ---------- 通緝（舊版 tierRaw、chargeDW、addW、stepTier、clearW） ---------- */
function tierRaw(w, felony) { const T = LAW.W_TIERS; return felony && w >= T[3] ? 4 : w >= T[2] ? 3 : w >= T[1] ? 2 : w >= T[0] ? 1 : 0; }
function chargeDW(cid, victim) {
  const CH = CHARGE[cid]; if (!CH) return 0;
  return (cid === 'kill_innocent' && tFactor(victimTag(victim)) >= 1.5 ? CH.hi : CH.wang) || 0;
}
function addW(cid, victim, dw) {
  const s = lawSt(), CH = CHARGE[cid] || {}; dw = dw === undefined ? chargeDW(cid, victim) : dw; if (!dw) return 0;
  if (CH.felony) s.felony = true;
  if (cid === 'rob' && s.charges.filter(c => c === 'rob').length >= 2) s.felony = true;   // 同案第三次劫道算重罪
  s.w = r2(Math.min(s.felony ? LAW.W_MAX : LAW.W_MAX_LIGHT, s.w + dw)); s.charges.push(cid);
  log(fill(LAWS.detected, { jur: LAWS.jur.wang, charge: CHARGE_N[cid] || cid }), 'bad');
  stepTier(); return dw;
}
// 升檔：第一檔立即，之後每升一檔距上次升檔至少 720 分鐘；降檔立即；坐牢時不動
function stepTier() {
  const s = lawSt(); if (s.case) return; const raw = tierRaw(s.w, s.felony), t = P.wanted || 0;
  if (raw < t) { P.wanted = raw; log(fill(LAWS.tierDown, { jur: LAWS.jur.wang, tier: LAWS.tier[raw] }), 'good'); if (!raw) calmTown(); }
  else if (raw > t && (t === 0 || S.t - s.tierT >= LAW.TIER_GAP_MIN)) {
    P.wanted = t + 1; s.tierT = S.t;
    // 舊版預兆；重犯那句後半講無旗營接榜（第一版沒有賞金獵人），只留前半
    const omen = P.wanted === 3 ? LAWS.omen[3].split('；')[0] + '。' : LAWS.omen[P.wanted];
    log(fill(LAWS.tierUp, { jur: LAWS.jur.wang, tier: LAWS.tier[P.wanted] }) + omen, 'crime'); UI.stopAuto();
  }
}
function clearW(to) {
  const s = lawSt(); s.w = to || 0; s.felony = false; s.resist = 0; s.pend = null;
  if (!s.w) { s.charges = []; s.fugitive = false; s.killDawn = 0; s.noble = 0; }
  P.wanted = tierRaw(s.w, false); S.arrest = null; calmTown();
}
// 每天清晨：通緝值消退（舊版 DECAY：2.5 − 0.5×G，人在管轄內減半），≤19 時重罪標記清掉
function lawDaily() {
  const s = lawSt(), wd = wday(); if (s.wday === wd) return; s.wday = wd;
  debtDaily();
  if (s.case || !(s.w > 0)) return;
  const d = (LAW.DECAY.a - LAW.DECAY.k * HY.Gnom) / (jurHere() === 'wang' ? 2 : 1);
  s.w = r2(Math.max(0, s.w - d));
  if (s.w <= LAW.FELONY_CLEAR_W) s.felony = false;
  if (s.w <= 0) clearW(0); else stepTier();
}
// 每回合：到點升檔；差役當場看見、還沒攔到你的罪，一小時後照記
function lawTick() {
  const s = lawSt(); if (s.case) return jailTick();
  if (S.t % 60 === 0) stepTier();
  if (s.pend && S.t - s.pend.t >= 60) { const p = s.pend; s.pend = null; p.c.forEach(c => addW(c.id, null, c.dw)); }
}

/* ---------- 目擊（取代舊版 rollPresent、pDetect 的「在場」：真的有人看見才算） ---------- */
// 鎮民喊人的機率：舊版 P_DETECT（鎮的秩序與差役數、黑夜 ×0.7），再乘性情的「發現」係數（警覺 1.3、糊塗 0.7、膽小 0.6…）
function reportP(e) {
  const P0 = LAW.P_DETECT, base = clamp(P0.a + P0.kO * HY.O + P0.kG * HY.Gnom, P0.lo, P0.hi) * (TM.phaseOf(S.t) === 'night' ? LAW.NIGHT_MULT : 1);
  return clamp(base * folkMul(e, 'd'), P0.lo, P0.hi);
}
function nearestGuard(x, y) { let g = null, gd = 1e9; for (const e of S.ents) if (!e.dead && e.k === 'npc' && DEF[e.def].guard && e.st !== 's') { const d = Math.abs(e.x - x) + Math.abs(e.y - y); if (d < gd) { gd = d; g = e; } } return g; }
// crime() 的內部：善惡、目擊者的反應、記罪。回傳有沒有人看見
function lawCrime(kind, o, ws) {
  const s = lawSt(), Dd = DEED[kind], victim = o.victim || o.dead, seen = ws.length > 0;
  if (Dd) lawDeed(kind, seen, victim);
  if (kind === 'kill_innocent' && victim && /^px_/.test(victim.def || '')) s.killDawn = 1;   // 殺了破曉的兵（軍規判斬）
  if (!seen) { if (kind === 'kill_innocent') log('沒有人看見。但你自己知道做了什麼。', 'crime'); return false; }
  let cid = Dd ? Dd.charge : CHARGE[kind] ? kind : null;   // 持贓（stolen）只有罪名、不算善惡
  if (victim && victimTag(victim) === 'guard') cid = cid === 'assault' ? 'hurt_officer' : cid === 'kill_innocent' ? 'kill_officer' : cid;
  for (const e of S.ents) if (!e.dead && e.st === 's' && e.k === 'npc' && mdist(e, P) <= 4) { e.st = 'n'; e.awake = S.t + 120; }
  UI.stopAuto();
  if (!cid || jurHere() !== 'wang') { for (const w of ws) markOn(w, 'warn'); return true; }   // 鎮外沒有管轄：善惡照算，不記通緝（看見的人頭上照樣紅「！」）
  if (lawNoble(victim) && ['kill_innocent', 'kill_officer', 'assault', 'hurt_officer', 'rob'].includes(cid)) s.noble = 1;   // 苦主是官員或大戶（判決 J +2）
  const violent = kind === 'assault' || kind === 'kill_innocent' || kind === 'rob';
  // 打傷、殺死差役：差役在場必辦（舊版 CHARGES 的 guard 標記）
  if (CHARGE[cid].guard || s.resist) { if (cid === 'hurt_officer') s.resist = 1; addW(cid, victim); S.stats.caught++; return true; }
  const guard = ws.find(x => DEF[x.def].guard);
  if (guard) {   // 差役親眼看見：當場上前盤查，罪等盤查時再定
    const gl = pick(GENERIC.guardChase); UI.emote(guard, gl); log(`${eName(guard)}看見了！${eName(guard)}：「${gl}」`, 'npc');   // 頭上紅「！」跟著他找你（act.js actMarks 看 _law）
    for (const w of ws) if (w !== guard) markOn(w, 'sus');
    s.pend = { t: S.t, c: (s.pend ? s.pend.c : []).concat([{ id: cid, dw: o.dw || chargeDW(cid, victim) }]) }; S.stats.caught++;
    return true;
  }
  let shout = null;
  for (const w of ws) {
    if (w === o.victim || o.sure || w._saw === S.t || rnd() < reportP(w) * favorCover()) { shout = shout || w; continue; }   // 苦主一定喊；_saw 是 spotted 擲中的，已含報官率（hand.js）；恩人檔鎮民替你掩護（favor.js）
    // 看見了卻不喊的：黃「？」起疑
    // _hush：他裝作沒看見（folk_see.js）
    markOn(w, 'sus', 3200); w._hush = S.t;
    if (temperKey(DEF[w.def]) === 'timid' || violent) { if (w.st === 'n') { w.st = 'f'; w.anger = 25; } }
    else log(`${eName(w)}別過頭去，裝作沒看見。`);
  }
  if (!shout) { log(LAWS.notDetected); return true; }
  const g = nearestGuard(P.x, P.y), cry = kind === 'kill_innocent' ? pick(GENERIC.murder) : kind === 'rob' ? '搶劫啊！' : violent ? '打人啦！快來人啊！' : pick(GENERIC.thief);
  // 喊人的：紅「！」一路帶著（_rep），往差役那邊跑；差役被叫來時頭上也是紅「！」（act.js actMarks 看 _call）
  shout._rep = S.t + 120; shout._repTo = g ? [g.x, g.y] : null; shout._repG = g && g.id;
  if (!o.sure) { UI.emote(shout, cry); log(`${eName(shout)}看見了！${eName(shout)}：「${cry}」`, 'npc'); }
  if (!o.sure && shout.st === 'n' && !DEF[shout.def].brave) { shout.st = 'f'; shout.anger = 25; }
  addW(cid, victim, o.dw); S.stats.caught++;   // o.dw：認出原主的持贓照原罪算（trade.js）
  if (g) { g._call = [P.x, P.y]; g._callT = S.t + 120; log(`${eName(shout)}跑去報官，${eName(g)}往這邊來了。`, 'bad'); }
  return true;
}

/* ---------- 差役（舊版城門 gate／盤查 openCheck 的檔次，換成地圖上看見你時的反應） ---------- */
// 嫌疑：身上有贓物（或有重罪）才攔下盤查；通緝：上前要你補罰金；重犯：見了就追、要拿你；死罪：見了就動手。南門兩名站崗的就是舊版的城門
const isGate = (d) => d.guard && d.sched.length === 1;
// 在南門口攔下才是城門盤查；站崗的差役被人喊去鎮裡拿人時不算（原本只看是不是站崗的，市集裡被抓也寫「城門盤查」）
const atGate = (e) => isGate(DEF[e.def]) && Math.abs(e.x - DEF[e.def].pos[0]) + Math.abs(e.y - DEF[e.def].pos[1]) <= 2;
const sees = (e) => mdist(e, P) <= (xeThick() ? XE.LAW : 8) && los(e.x, e.y, P.x, P.y);
function guardMode(e) {
  const s = lawSt(), t = P.wanted || 0;
  if (s.pend || (s.insp && S.t - s.insp < 60)) return 'check';   // insp：城門查驗擲中了（black.js）
  if (t >= 3) return 'arrest';
  if (S.t < s.pass) return null;
  if (t === 2) return 'fine';
  if (t === 1 && (hasStolen() || s.felony)) return 'check';
  return null;
}
// 每回合差役的行為；回 true 表示這回合已經處理
function guardTurn(e) {
  const s = lawSt();
  if (e.st === 's' || P._away || s.case) { if (e.st === 'h') e.st = 'n'; e._law = 0; return false; }
  if (e._lost > S.t) return true;   // 剛被甩開，愣在原地
  if (e.hp < e.mhp && s.resist && !e._hurt) { e._hurt = 1; crime('assault', { victim: e, seenBy: [e] }); }
  const see = sees(e);
  if (s.resist || (P.wanted >= 4 && (see || e.st === 'h'))) {   // 拒捕或死罪：動手
    if (!see && mdist(e, P) > 20) { e.st = 'n'; return false; }
    e.st = 'h'; if (mdist(e, P) === 1) attack(e, P); else { if (rnd() < .06) UI.emote(e, pick(GENERIC.guardChase)); stepTo(e, P.x, P.y); }
    return true;
  }
  // 上前盤查、要罰金、拿人時不算敵對（_law 記著正在找你），撞到他不會變成動手
  if (e.st === 'h') e.st = 'n';
  const mode = jurHere() === 'wang' || e._law ? guardMode(e) : null;
  if (mode && (see || e._law)) {
    if (mdist(e, P) > 14) { e._law = 0; return false; }
    e._law = 1; e._call = null;
    if (mdist(e, P) === 1) { if (!S.arrest) { S.arrest = e.id; s.mode = mode; s.gate = atGate(e) ? 1 : 0; UI.arrest(e); } }
    else stepTo(e, P.x, P.y);
    return true;
  }
  e._law = 0;
  if (e._call) {   // 有人喊：趕過去
    if (S.t > e._callT || (e.x === e._call[0] && e.y === e._call[1])) e._call = null;
    else { stepTo(e, e._call[0], e._call[1]); return true; }
  }
  return false;
}

/* ---------- 盤查與逮捕的面板（舊版 openCheck、gate、choose） ---------- */
const fleeP = () => { const F = LAW.CHECK.flee; return clamp(F.a + F.kShen * (attrVal('shen') - 10) + F.kShan * profLv('shan') + (TM.phaseOf(S.t) === 'night' ? F.night : 0) + (hasSk('shan_flee') ? 0.08 : 0), F.lo, F.hi); };   // 閃躲 25 走為上 +8%
const talkP = (dw, felony) => { const T = LAW.CHECK.talk; return clamp(T.a + T.kShuo * profLv('shuo') + T.kKou * (attrVal('kou') - 10) - T.kW * dw - (felony ? T.felony : 0), T.lo, T.hi); };
const fineOf = () => Math.round(LAW.GATE_FINE * BOUNTY(lawSt().w));
// 盤查的賄賂：舊版是 1.5 × 這次的通緝值（偷竊 9 兩），比到鎮衙消同一筆案的罰金（2 兩）貴四倍多。
// 改照 law_data.js 城門的比例：1.5 × 罰金，罰金＝這幾條罪讓鎮衙消案多收的錢（PAYOFF × 賞金的增加）
const checkBribe = () => { const w = lawSt().w, dw = checkInfo().dw; return Math.ceil(LAW.CHECK.bribe * Math.max(1, Math.round(LAW.PAYOFF * (BOUNTY(w + dw) - BOUNTY(w))))); };
// 這次盤查會成立的罪：差役親眼看見的，或身上的贓物（持贓）
function checkCharges() {
  const s = lawSt(); if (s.pend) return s.pend.c;
  const c = hasStolen() ? [{ id: 'stolen', dw: CHARGE.stolen.wang }] : [], qx = cargo().qx;
  if (qx) c.push({ id: 'smuggle', dw: Math.min(30, 12 + 0.5 * qx) });   // 走私：舊版 law_data.js 的 min(30, 12 + 0.5·超量)
  return c;
}
function checkInfo() {
  const s = lawSt(), c = checkCharges(), dw = c.reduce((a, x) => a + x.dw, 0);
  return { c, dw, felony: s.felony || c.some(x => (CHARGE[x.id] || {}).felony) };
}
// 選項：[act, 名稱, 說明, 樣式, 停用]
function meetOpts(mode) {
  const s = lawSt(), C = LAWS.check, G = LAWS.gate;
  if (mode === 'surr') return [['surr', G.surrender, '押進牢房'], ['leave', '算了', '']];
  if (mode === 'arrest') return [['submit', G.submit, G.submitNote], ['flee', G.flee, pc(fleeP())], ['fight', G.resist, '差役會動武', 'danger']];
  if (mode === 'fine') {
    const f = fineOf(), b = Math.ceil(LAW.CHECK.bribe * f);
    const o = [['fine', G.payFine, `${f} 兩`, '', P.gold < f]];
    if (!s.felony) o.push(['bribe', G.bribe, `${b} 兩・${pc(LAW.CHECK.bribeP)}`, 'crime', P.gold < b]);
    return o.concat([['submit', G.submit, G.submitNote], ['flee', G.flee, pc(fleeP())], ['fight', G.resist, '差役會動武', 'danger']]);
  }
  const k = checkInfo(), bn = checkBribe(), o = [['accept', C.accept, C.acceptNote], ['talk', C.talk, pc(talkP(k.dw, k.felony))]];
  if (!k.felony && (P.wanted || 0) <= 2) o.push(['bribe', C.bribe, `${bn} 兩・${pc(LAW.CHECK.bribeP)}`, 'crime', P.gold < bn]);
  return o.concat([['flee', C.flee, pc(fleeP())], ['fight', C.fight, '差役會動武', 'danger']]);
}
function meetText(mode) {
  const s = lawSt(), G = LAWS.gate;
  if (mode === 'surr') return '「想通了？說吧，犯了什麼事。」';
  if (mode === 'arrest') return (P.wanted >= 4 ? G.t4 : '差役拿著你的重犯告示：「就是你。跟我們走一趟！」');
  if (mode === 'fine') return s.gate ? fill(G.t2, { fine: fineOf() }) : `差役攤開你的懸賞令：「補了罰金，今天就放你走。」罰金 ${fineOf()} 兩。`;
  const k = checkInfo();
  return fill(LAWS.check.text, { charges: k.c.map(x => CHARGE_N[x.id]).join('、') || (k.felony ? LAWS.jail.fugitive : '—'), dw: Math.round(k.dw) }).replace('巡邏', '差役');
}
const meetTitle = (mode) => lawSt().gate && mode !== 'surr' ? fill(LAWS.gate.title, { town: (townHere() || MAPS.wild.town).name }) : mode === 'surr' ? LAWS.gate.surrender : mode === 'check' ? LAWS.check.title : '緝拿';
// 盤查結束：放行一天（補了罰金、說服或塞了錢之後，這一天差役不再為同一件事攔你）
function letGo(msg, cls) { const s = lawSt(); s.pend = null; s.insp = 0; s.pass = S.t + 1440; S.arrest = null; s.mode = null; if (msg) log(msg, cls); }
function accept() {
  const s = lawSt(), k = checkInfo(); confiscate(); s.pend = null; s.insp = 0;
  if (k.c.some(c => c.id === 'smuggle')) lawDeed('smuggle', true);   // 舊版：走私被查到才算善惡
  k.c.forEach(c => addW(c.id, null, c.dw));
  if (k.felony) { log(LAWS.check.accepted, 'bad'); return lawArrest({}); }
  letGo(LAWS.check.accepted, 'bad');
}
function resist(g) {
  const s = lawSt(); s.resist = 1; s.pend = null; S.arrest = null; s.mode = null;
  addW('refuse'); log('你拒絕束手就擒。差役們拔出了刀！', 'bad');
  for (const e of S.ents) if (!e.dead && e.k === 'npc' && DEF[e.def].guard && e.st !== 's') e.st = 'h';
}
// 盤查、補罰金、緝拿面板的選擇（舊版 choose 的 c_*、g_*）
function lawChoose(act, g) {
  const s = lawSt(), mode = s.mode, C = LAWS.check, G = LAWS.gate;
  S.arrest = null;
  switch (act) {
    case 'accept': accept(); break;
    case 'talk': {
      const k = checkInfo(); gainProf('shuo', 8, 20);
      if (rnd() < talkP(k.dw, k.felony)) letGo(C.talked, 'good');
      else { log(C.talkFail, 'bad'); addW('obstruct'); accept(); }
      break;
    }
    case 'bribe': {
      const n = mode === 'fine' ? Math.ceil(LAW.CHECK.bribe * fineOf()) : checkBribe(); if (P.gold < n) return;
      P.gold -= n;
      if (rnd() < LAW.CHECK.bribeP) letGo(mode === 'fine' ? fill(G.bribed, { n }) : C.bribed, 'crime');
      else { log(mode === 'fine' ? G.bribeFail : C.bribeFail, 'bad'); addW('obstruct'); if (mode === 'fine') { S.arrest = g.id; return UI.arrest(g); } accept(); }
      break;
    }
    case 'fine': {
      const f = fineOf(); if (P.gold < f) return; P.gold -= f; log(fill(G.paid, { n: f }), 'sys');
      s.pass = S.t + 1440;
      if (hasStolen()) { S.arrest = g.id; s.mode = 'check'; UI.arrest(g); return; }   // 補完罰金，身上有贓物照樣盤查
      letGo('', ''); break;
    }
    case 'flee': {
      const k = checkInfo();
      if (rnd() < fleeP()) {
        if (mode === 'check') { confiscate(); addW('refuse', null, k.felony ? LAW.CHARGES.refuse.wang + LAW.CHECK.felonyFlee : undefined); log(C.fled, 'bad'); }
        else log(G.fled, 'good');
        s.pend = null; s.insp = 0; s.mode = null; g._lost = S.t + 30; g.st = 'n';
        break;
      }
      log(mode === 'check' ? C.fleeFail : G.fleeFail, 'bad');
      if (mode !== 'check') return lawArrest({});
      confiscate(); s.pend = null; k.c.forEach(c => addW(c.id, null, c.dw)); addW('refuse');
      if (k.felony || P.wanted >= 4) return lawArrest({});
      letGo(C.accepted, 'bad'); break;
    }
    case 'submit': case 'surr': return lawArrest({ surrender: act === 'surr' });
    case 'fight': resist(g); break;
    case 'leave': s.mode = null; break;
  }
  save(); UI.refresh();
}
// 自首：附近有差役才行（右下的「自首」鈕）
function surrender() {
  if (!P.wanted) return;
  const g = S.ents.find(e => !e.dead && e.k === 'npc' && DEF[e.def].guard && e.st !== 's' && mdist(e, P) <= 4);
  if (!g) return log('附近沒有差役可以自首。');
  lawSt().resist = 0; lawSt().gate = 0; lawSt().mode = 'surr'; S.arrest = g.id; UI.arrest(g);
}

/* ---------- 逮捕與判決（V2-KB：舊版 judge、caseFrom、arrest、rescue、escape、bribeGuard、parole、due、startFront、frontTick、releaseFront、desert） ---------- */
// 牢房：現在這張圖的鎮（灰窯鎮衙、渡陰關守關營房、鎮西城牢）
const jailOf = () => (townHere() || MAPS.wild.town).jail;
const jailName = () => BLD[BIDX[jailOf().b]].n + '的牢房';
// 牢門：牢那一棟的內門（沒有內門就是那一棟的門）；out＝門外那一格、inn＝門內那一格
function jailDoor() {
  const j = jailOf(), ds = BLD[BIDX[j.b]].doors, d = ds.find(x => x[2].inner) || ds[0];
  const dy = Math.sign(d[1] - j.pos[1]), dx = dy ? 0 : Math.sign(d[0] - j.pos[0]);
  return { x: d[0], y: d[1], k: K(d[0], d[1]), out: [d[0] + dx, d[1] + dy], inn: [d[0] - dx, d[1] - dy] };
}
const inCell = () => { const C = lawSt().case; return !!C && C.stage !== 'front' && C.map === mapId(); };
// 關著的時候牢門從裡面也打不開（內門本來只鎖外面）；撞牢門開判決書（judge.js）
{ const lf0 = lockFor; lockFor = function (k) { return inCell() && k === jailDoor().k ? 9 : lf0(k); }; }
// 關在衙門裡、刑滿從牢裡走出那一棟之前，都不算擅闖（渡陰關的營房夜裡鎖門、守關兵睡在裡頭：放出來不會又被當成擅闖）
{ const tc0 = trespassCheck; trespassCheck = function () {
  const s = lawSt(); if (s.case) return; if (s.freed !== undefined && s.freed !== null) { if (ZN[K(P.x, P.y)] === s.freed) return; s.freed = null; } tc0();
}; }

// 判決值 J 的各項（舊版 judge，純函式）。p = { tier, nKill, blood, massacre, traffick, noble, sponsors, surrender, fight, renluTier, captives, trafficN, fugitive }
function lawJudge(p) {
  const parts = {
    Jk: p.tier === 'xiong' ? 3 : p.tier === 'bad' ? 0 : -1,
    Jcrime: Math.min(3, p.nKill || 0) + (p.blood ? 3 : 0) + (p.massacre ? 3 : 0) + (p.traffick ? 2 : 0),
    Jvictim: p.noble ? 2 : 0, Jsponsor: (p.sponsors || 0) === 0 ? 2 : -2, Jself: p.surrender ? -3 : 0, Jfight: p.fight ? -1 : 0,
    Jrenlu: p.traffick ? (p.renluTier === 3 ? 2 : p.renluTier >= 4 ? 3 : 0) + (p.captives ? 1 : 0) + ((p.trafficN || 0) >= 3 ? 1 : 0) : 0,
    Jjur: 0, Jfug: p.fugitive ? 3 : 0
  };
  const J = Object.values(parts).reduce((a, v) => a + v, 0);
  return { J, parts, verdict: J >= LAW.JUDGE_J_DEATH ? 'death' : 'front' };
}
const canFight = () => SHL_DATA.PROFS.some(p => p.grp === 'wu' && profLv(p.id) >= 25);   // 會武：武類熟練有一項到 25（J −1）
const repAt = (f) => (typeof repOf === 'function' ? repOf(f) : 0), hsAt = () => (typeof hsRep === 'function' ? hsRep() : 0);
const kAtLeast = (t) => K_ORDER.indexOf(kTier(P.karma)) >= K_ORDER.indexOf(t);
// 苦主是官員或大戶：有職位、不是街上那一層（npcs.js 的 SEAT；死了的人職位已經出缺，所以看 SEAT 不看在不在任）
const lawNoble = (e) => !!(e && e.k === 'npc' && typeof SEAT === 'object' && SEAT[e.def] && SEAT[e.def].tier !== 'street' && !SEAT[e.def].kid);
const rlTier = () => (S.renlu && S.renlu.tier) || 0;   // 舊版 renlu.tier（販人的檔次）
const rlTouched = () => rlTier() >= 1 || ((S.renlu && S.renlu.sold) || 0) >= 1;   // 舊版 renluTouched
const hsHost = () => (S.evil && S.evil.host && S.evil.host.hs) || 0;   // 黑水的敵意（舊版 hostility.black，第二版在 evil.js）
// 軍規管轄：破曉的逃兵案（舊版逃兵的通緝記在軍規）。白虎軍的逃兵、其餘照王法
const caseJur = (ch) => (ch.includes('mil_desert') && S.mil && S.mil.deserter ? 'jun' : 'wang');
function lawCase(o) {
  const s = lawSt(), ch = Array.from(new Set(s.charges)), n = (id) => s.charges.filter(c => c === id).length;
  // 人路檔次讀 S.renlu（第二版玩家不當人路的加害者，沒有這一檔就是 0）；擄來的人第二版沒有
  return { charges: ch, felony: s.felony, wcase: s.w, jur: caseJur(ch), t0: S.t, hk: Math.floor(S.t / 60), map: mapId(), noble: !!s.noble, renluTier: rlTier(),
    nKill: n('kill_innocent'), massacre: ch.includes('massacre'), blood: ch.includes('blood_rite'), traffick: n('traffick'),
    killDawn: !!s.killDawn, desert: !!s.deserter, fugitive: !!s.fugitive, surrender: !!o.surrender, noticed: [], vis: [], escWday: -99, bribed: false };
}
const verdictText = (C) => C.verdict === 'jail' ? `${LAWS.verdict.jail} ${C.days} 天` : C.verdict === 'labour' ? `${LAWS.verdict.labour} ${C.days} 天` : LAWS.verdict[C.verdict];
// 非重罪：坐牢 ceil(W/10) 天，刑滿通緝設為 5。重罪：照 J 判斬（J ≥ 5）或押前線，待決期在牢裡過
function lawArrest(o) {
  o = o || {}; const s = lawSt(); S.arrest = null; s.mode = null; s.pend = null; s.resist = 0;
  const C = s.case = lawCase(o);
  if (!C.felony && !(C.jur === 'jun' && C.desert)) { C.verdict = 'jail'; C.stage = 'jail'; C.days = Math.max(1, Math.ceil(C.wcase / 10)); C.end = S.t + C.days * 1440; }
  else {
    C.stage = 'pend';
    const sp = RESCUE_IDS.filter(id => rescueOk(id, C)).length;
    const jd = lawJudge({ tier: kTier(P.karma), nKill: C.nKill, blood: C.blood, massacre: C.massacre, traffick: C.traffick > 0, noble: C.noble, sponsors: sp, surrender: C.surrender, fight: canFight(), renluTier: C.renluTier, trafficN: C.traffick, fugitive: C.fugitive });
    C.J = jd.J; C.Jp = jd.parts;
    // 軍規：殺了破曉的兵、臨陣脫逃判斬，人路 3 檔以上照 J，其餘押前線；王法：臨陣脫逃判斬，其餘照 J
    C.verdict = C.jur === 'jun' ? (C.killDawn || C.desert ? 'death' : C.renluTier >= 3 ? jd.verdict : 'front') : C.desert ? 'death' : jd.verdict;
    C.noExit = C.verdict === 'death' && kTier(P.karma) === 'xiong' && C.massacre && !sp;
    C.end = S.t + LAW.PEND_H[C.jur][C.verdict === 'death' ? 'death' : 'front'] * 60;
  }
  // 為什麼被抓：誰來拿人、哪幾條罪（o.by 給了就照它說；自首；否則是身邊的差役）
  const g = nearestGuard(P.x, P.y), by = o.by || (o.surrender ? '你向差役自首' : g && mdist(g, P) <= 3 ? `${eName(g)}把你拿下` : '差役把你拿下');
  log(`${by}：罪名「${C.charges.map(c => CHARGE_N[c] || c).join('、') || '—'}」。`, 'bad');
  confiscate(); calmTown(); if (typeof jailGone === 'function') jailGone();
  P.x = jailOf().pos[0]; P.y = jailOf().pos[1]; unstick(); P.stance = 0; s.freed = null;
  const dk = jailDoor().k; if (S.doors[dk]) S.doors[dk].o = 0;
  const h = Math.round((C.end - S.t) / 60);
  log(fill(LAWS.jail.jailIn, { jail: jailName() }) + LAWS.jail.verdict + '：' + verdictText(C) + (C.stage === 'pend' ? `（待決 ${h} 小時，之後${whatNext(C)}）` : '，刑滿就放人') + '。', 'bad');
  if (typeof facBanner === 'function') facBanner(`${jailName()}・${verdictText(C)}`, 'bad');
  UI.stopAuto(); save(); UI.refresh();
}
const whatNext = (C) => (C.stage === 'jail' ? LAWS.jail.release : C.verdict === 'death' ? LAWS.jail.exec : LAWS.jail.toFront);
const jailOpen = () => { const C = lawSt().case; if (!C || C.map !== mapId()) return; const dk = jailDoor().k; S.doors[dk] = Object.assign(S.doors[dk] || {}, { o: 1 }); };   // 放人：牢門開著，自己走出去
// 刑滿：這一案了結，通緝歸零（舊版設成 5，人一出來就是「嫌疑」，自首鈕還在、差役照樣盤查；V2-BA）
function lawRelease() {
  const s = lawSt(); if (typeof jailGone === 'function') jailGone(); jailOpen(); s.case = null; clearW(0); s.insp = 0; s.note = null; s.freed = BIDX[jailOf().b];
  log('刑滿，案子了了。牢門開了，自己走出去。', 'good');
  if (typeof facBanner === 'function') facBanner('刑滿・案子了了', 'good');
}
// 結案（撈出去）：通緝設為 to，人還在牢裡，門開了自己走出去
function lawClose(to) { const s = lawSt(); if (typeof jailGone === 'function') jailGone(); jailOpen(); s.case = null; clearW(to); }

/* ---------- 待決期：每小時（牢飯、08:00 訪客、執行前 24／6／1 小時預告）、到期 ---------- */
function jailTick() {
  const s = lawSt(), C = s.case; if (!C || C.stage === 'front') return;
  const hk = Math.floor(S.t / 60);
  if (C.hk !== hk) { C.hk = hk; jailHour(C, hk % 24); if (s.case !== C) return; }
  if (S.t >= C.end && !S.over) { if (C.stage === 'pend' && C.verdict === 'front') C.due = 1; else lawDue(); }   // 押送前線要換圖：等這一段時間走完（passTime 包在下面）
}
function jailHour(C, h) {
  const s = lawSt(), J = LAWS.jail, L = LAW.JAIL;
  if (L.meals.includes(h)) { P.sat = Math.min(100, P.sat + L.meal); log(fill(J.meal, { n: L.meal })); s.ping = 1; if (typeof jailServe === 'function') jailServe(); }
  if (h === L.visitHour && C.stage === 'pend' && !C.noExit) {
    C.vis = RESCUE_IDS.filter(id => rescueOk(id, C));
    log(C.vis.length ? fill(J.visitor, { who: C.vis.map(r => LAWS.rescue[r]).join('、') }) + '他們站在柵外等你回話。' : J.noVisitor, C.vis.length ? 'good' : ''); s.ping = 1;
    if (typeof jailVisit === 'function') jailVisit();
  }
  if (h === L.visitHour + JAIL_VISIT_H && C.vis.length) { C.vis = []; log('會客的時辰過了，柵外的人走了。'); if (typeof jailVisit === 'function') jailVisit(); }
  const left = (C.end - S.t) / 60, due = L.notice.filter(n => left > 0 && left <= n && !C.noticed.includes(n));
  if (due.length) { C.noticed.push(...due); const n = Math.min(...due), t = fill(J.notice, { what: whatNext(C), h: n }); log(t, 'bad'); s.ping = 1; if (P._away) s.note = t; else if (typeof facBanner === 'function') facBanner(t); }   // 睡著時不疊橫幅：醒來只出最後一條（jailWait）
}
const JAIL_VISIT_H = 3;   // 自訂：訪客 08:00 來、等到 11:00
function lawDue() {
  const s = lawSt(), C = s.case; if (!C || S.t < C.end || S.over || C.stage === 'front') return;
  if (C.stage === 'jail') return lawRelease();
  if (C.verdict === 'death') return lawExec();
  frontStart(C);
}
// 伏法：結局畫面（panel_law.js UI.death 包一層），不做行刑的場面
function lawExec() {
  const s = lawSt(), C = s.case; if (typeof jailGone === 'function') jailGone();
  s.case = null; P.hp = 0; UI.stopAuto();
  S.over = { cause: LAWS.death.exec, day: day(), wanted: 0, end: 'exec', jail: jailName(), charges: C.charges };
  log('牢門開了。獄卒手上沒有端飯。', 'bad'); UI.death();
}
// 一段時間走完：該押送前線的這時候才換圖
{ const pt0 = passTime; passTime = function (m, o) { const r = pt0(m, o); const C = lawSt().case; if (C && C.due && !S.over) lawDue(); return r; }; }
// 坐牢時快轉：一次一小時；整段當作睡著（不累、少餓）。next true 等到下一件事：遇到牢飯、訪客、預告、到期就停；
// 'all' 睡到出獄（待決的睡到執行前一小時，08:00 有訪客會醒）
function jailWait(next) {
  const s = lawSt(); if (!s.case || s.case.stage === 'front') return;
  P._away = 1; s.ping = 0; const all = next === 'all';
  for (let i = 0; i < (all ? 24 * 400 : next ? 24 : 1) && s.case && s.case.stage !== 'front' && !s.case.due && !S.over; i++) {
    const C = s.case; if (all && C.stage === 'pend' && C.end - S.t <= 60) break;
    const mins = Math.max(2, Math.min(60 - (S.t % 60), C.end - S.t));
    passTime(mins, { sleep: 1, safe: 1 }); if (!S.over) P.hp = Math.max(1, P.hp);
    if (TM.phaseOf(S.t) === 'night') P.fat = Math.max(0, P.fat - LAW.JAIL.sleepRest * mins / 60);
    if (next === true && s.ping) break;
    if (all && s.case && s.case.vis.length && hour() === LAW.JAIL.visitHour) break;
  }
  P._away = 0; if (s.note && typeof facBanner === 'function') facBanner(s.note); s.note = null; if (s.case && s.case.due) lawDue();
  if (!S.over) { unstick(); save(); UI.refresh(); }
}
// 牢裡按 R（歇息）＝睡一小時
{ const r0 = rest; rest = function (sit) { if (!inCell()) return r0(sit); log('你靠著牆睡了 1 小時。'); jailWait(false); }; }
const escapeP = () => { const E = LAW.ESCAPE; return clamp(E.a + E.kShen * (attrVal('shen') - 10) + E.kShan * profLv('shan'), E.lo, E.hi); };
const guardBribeCost = (C) => Math.max(LAW.BRIBE_GUARD.min, Math.ceil(LAW.BRIBE_GUARD.mult * BOUNTY(C.wcase)));
const paroleCost = (C) => Math.round(LAW.PAROLE.mult * (BOUNTY(C.wcase) + LAW.PAROLE.add));
function goodEvidence() { const s = lawSt(), wd = wday(), g = s.good30.filter(x => wd - x.wday < LAW.GOOD30_DAYS); return g.some(x => x.cls === 'heavy') || g.filter(x => x.cls === 'mid').length >= 3; }
const paroleOk = (C) => C.stage === 'pend' && !C.noExit && P.karma > -100 && !C.massacre && goodEvidence();
// 逃獄成功：案卷作廢，W = max(W+20, 50)，成了逃犯；人出現在牢那一棟的門外
function breakout() {
  const s = lawSt(); if (typeof jailGone === 'function') jailGone(); s.case = null;
  s.w = r2(Math.min(LAW.W_MAX, Math.max(s.w + LAW.ESCAPE.wAdd, LAW.ESCAPE.wMin))); s.fugitive = true; s.charges.push('jailbreak');
  const d = BLD[BIDX[jailOf().b]].doors.find(x => !x[2].inner); P.x = d[0]; P.y = d[1] + 1; unstick(); stepTier();
}
function lawJail(act) {
  const s = lawSt(), C = s.case, J = LAWS.jail; if (!C || C.stage === 'front') return;
  const can = C.stage === 'pend' && !C.noExit;
  if (act === 'hour') jailWait(false); else if (act === 'next') jailWait(true);
  else if (act === 'escape') {
    if (!can) return;
    if (TM.phaseOf(S.t) !== 'night') return log(J.escapeDay, 'bad');
    if (C.escWday === wday()) return log(J.escapeTried, 'bad');
    C.escWday = wday();
    if (rnd() < escapeP()) { log(J.escaped, 'good'); breakout(); }
    else { const d = Math.round(maxHp() * LAW.ESCAPE.failHp); P.hp = Math.max(1, P.hp - d); log(fill(J.escapeFail, { n: d }), 'bad'); }
  } else if (act === 'bribe') {
    if (!can) return;
    if (C.bribed) return log(J.bribeUsed, 'bad');
    const n = guardBribeCost(C); if (P.gold < n) return log(LAWS.gate.noMoney, 'bad');
    P.gold -= n; C.bribed = true;
    if (rnd() < LAW.BRIBE_GUARD.p) { log(J.bribed, 'good'); breakout(); } else log(J.bribeFail, 'bad');
  } else if (act === 'parole') {
    if (!paroleOk(C)) return log(J.paroleNo, 'bad');
    const n = paroleCost(C); if (P.gold < n) return log(LAWS.gate.noMoney, 'bad');
    P.gold -= n; Object.assign(C, { stage: 'jail', verdict: 'jail', days: LAW.JAIL.parole.days, end: S.t + LAW.JAIL.parole.days * 1440, vis: [], noticed: [] }); s.felony = false; s.w = LAW.JAIL.parole.w; C.wcase = s.w;
    if (typeof jailVisit === 'function') jailVisit();
    log(J.paroled, 'good');
  }
  save(); UI.refresh();
}

/* ---------- 撈人五條（舊版 rescueOk、rescueCost、rescue；無旗營舊版預設關閉，不做） ---------- */
const RESCUE_IDS = ['r_dawn', 'r_star', 'r_crow', 'r_shrine', 'r_black'];
function rescueCost(id, C) {
  const B = BOUNTY(C.wcase), R = LAW.RESCUE;
  if (id === 'r_star') return Math.ceil(R.star.mult * B * (repAt('star') >= R.star.half ? 0.5 : 1) * (kTier(P.karma) === 'xiong' ? R.star.xiong : 1));
  if (id === 'r_shrine') return R.shrine.cost;
  if (id === 'r_black') return Math.ceil(B * (hsAt() >= R.black.rep2 ? R.black.mult2 : R.black.mult));
  return 0;
}
// 照舊版：鴉衛不撈人路的人；黑水不撈結了仇（敵意 > 0）、碰過人路的人
function rescueOk(id, C) {
  if (C.noExit || C.stage !== 'pend') return false;
  const R = LAW.RESCUE, pay = (n) => P.gold >= n;
  const killLike = C.charges.some(c => ['kill_innocent', 'kill_officer', 'blood_rite', 'massacre', 'traffick'].includes(c));
  switch (id) {
    case 'r_dawn': return !C.dawn && repAt('dawn') >= R.dawn.rep && kAtLeast('normal') && !C.massacre && !C.blood && !C.traffick && !(C.jur === 'jun' && (C.killDawn || C.desert));
    case 'r_star': return !C.massacre && pay(rescueCost(id, C));
    case 'r_crow': return repAt('crow') >= R.crow.rep && kAtLeast('normal') && !C.massacre && !C.renluTier;
    case 'r_shrine': return C.verdict !== 'labour' && kTier(P.karma) !== 'xiong' && !killLike && goodEvidence() && pay(R.shrine.cost);
    case 'r_black': return hsAt() >= R.black.rep && !(hsHost() > 0) && !C.renluTier && !rlTouched() && !C.massacre && pay(rescueCost(id, C));
  }
  return false;
}
function lawRescue(id) {
  const s = lawSt(), C = s.case, R = LAW.RESCUE; if (!C || !rescueOk(id, C)) { log(LAWS.jail.rescueFail, 'bad'); return false; }
  P.gold -= rescueCost(id, C); C.vis = C.vis.filter(v => v !== id);
  const toFront = () => { C.verdict = 'front'; C.end = Math.max(S.t + 60, C.t0 + LAW.PEND_H[C.jur].front * 60); C.noticed = []; };   // 改判後照前線待決期重算（從逮捕時起），不早於一小時後
  switch (id) {
    case 'r_dawn': C.dawn = 1; toFront(); log(`破曉的人在名冊上記了你的名字：改判押前線，${LAW.FRONT.daysDawn} 天。`, 'good'); break;
    case 'r_shrine':
      if (C.verdict === 'death') { toFront(); log('十二祀社在神前替你請了命：死罪改判押前線。', 'good'); }
      else { Object.assign(C, { verdict: 'labour', stage: 'jail', days: LAW.JAIL.labourDays, end: S.t + LAW.JAIL.labourDays * 1440, vis: [], noticed: [] }); log(`十二祀社在神前替你請了命：改服勞役 ${LAW.JAIL.labourDays} 天。`, 'good'); }
      break;
    case 'r_star': log(fill(LAWS.jail.rescued, { who: LAWS.rescue[id] }) + `案子了結，通緝 −${R.star.dw}。`, 'good'); lawClose(Math.max(0, s.w - R.star.dw)); break;
    case 'r_crow': s.crowDebt = { d: day(), w: s.w }; log(fill(LAWS.jail.rescued, { who: LAWS.rescue[id] }) + `欠鴉衛一件事：${R.crow.due} 天內找鴉衛線人回報。`, 'good'); lawClose(Math.max(0, s.w - R.crow.dw)); break;
    case 'r_black': s.hsDebt = { d: day() }; log(fill(LAWS.jail.rescued, { who: LAWS.rescue[id] }) + `欠黑水一個人情：${LAW.FIX.black.due} 天內替盟裡辦一件差事。你成了逃犯。`, 'crime'); breakout(); break;
  }
  if (typeof jailVisit === 'function') jailVisit();
  save(); UI.refresh(); return true;
}
// 欠的人情到期（每天清晨，lawDaily）：鴉衛的事沒辦，案子翻回原值；黑水的人情沒還，黑水敵意 +30（舊版 H_BREACH）
function debtDaily() {
  const s = lawSt();
  if (s.crowDebt && day() - s.crowDebt.d > LAW.RESCUE.crow.due) { s.w = Math.max(s.w, s.crowDebt.w); s.crowDebt = null; stepTier(); log(LAWS.jail.crowLapse, 'bad'); }
  if (s.hsDebt && day() - s.hsDebt.d > LAW.FIX.black.due) { s.hsDebt = null; if (typeof evS === 'function') evS().host.hs = clamp(hsHost() + LAW.H_BREACH, 0, 100); log(LAWS.jail.blackLapse, 'bad'); }
}

/* ---------- 押前線（舊版 startFront、frontTick、releaseFront、desert；地圖在 map_front.js） ---------- */
function frontStart(C) {
  const s = lawSt(), F = LAW.FRONT, dawn = !!C.dawn, d0 = day(), days = dawn ? F.daysDawn : F.days;
  if (typeof jailGone === 'function') jailGone();
  C.stage = 'front'; C.due = 0;
  const stash = { inv: P.inv, eq: P.eq, eqq: P.eqq || {}, eql: P.eql || {}, eqa: P.eqa || {} };
  P.inv = []; P.eq = {}; for (const k of EQ_SLOTS) P.eq[k] = null; P.eqq = {}; P.eql = {}; P.eqa = {};
  for (const id of F.gear) { P.inv.push({ id, n: 1, fr: 1 }); equip(id); }
  P.inv.push({ id: 'pot_hp', n: F.potions, fr: 1 });
  s.front = { t0: S.t, end: S.t + days * 1440, days, d0, dawn: dawn ? 1 : 0, waves: (dawn ? F.wavesDawn : F.waves).map(d => (d0 + d - 2) * 1440 + F.waveMin),
    next: 0, on: 0, done: 0, hk: Math.floor(S.t / 60), stash, mates: null, graves: [], dying: null };
  if (S.maps) delete S.maps.front;   // 每一次押來都是新的一營人
  const pals = S.ents.filter(e => e.follow && !e.dead);   // 舊版押前線沒有同伴：跟著的人留下來等，放回來再會合（map_front.js frontLeave）
  for (const e of pals) { e.follow = 0; e.frWait = 1; e._path = null; }
  if (pals.length) log(`${pals.map(eName).join('、')}被押解的兵擋了下來：「我在這兒等你回來。」`, 'sys');
  gotoMap('front', ...FR_ARRIVE);
  log(`押解的兵把你押出了關，往西走到天邊發紅的地方。${LAWS.front.start}`, 'bad');
  if (typeof facBanner === 'function') facBanner(`押前線：${days} 天，三波`);
  save(); UI.refresh(); UI.jail();
}
// 每一步（MAPS.front.tick）：一天兩餐、波次、期滿
function frontTick() {
  const s = lawSt(), F = s.front; if (!F || F.done || S.over) return;
  const hk = Math.floor(S.t / 60);
  if (F.hk !== hk) {
    F.hk = hk; const h = hk % 24;
    if (LAW.FRONT.meals.includes(h)) { P.sat = Math.min(100, P.sat + LAW.FRONT.meal); log(fill(LAWS.front.meal, { n: LAW.FRONT.meal })); s.ping = 1; if (typeof frontMeal === 'function') frontMeal(); }
    if (h === 6 && F.dying && typeof frontBury === 'function') frontBury();
  }
  if (F.on) { if (!S.ents.some(e => e.fw && !e.dead)) frontWaveEnd(); return; }
  if (F.next < F.waves.length && S.t >= F.waves[F.next]) return frontWave();
  if (F.next >= F.waves.length && S.t >= F.end) frontRelease();
}
function frontWave() {
  const s = lawSt(), F = s.front; F.on = 1; s.ping = 1;
  P.hp = maxHp(); P.bleed = P.poison = 0; if (typeof woundClear === 'function') woundClear();
  log(LAWS.front.heal, 'good'); log(fill(LAWS.front.wave, { n: F.next + 1 }), 'bad');
  if (typeof frontSpawn === 'function') frontSpawn(LAW.FRONT.wave[F.next]);
}
function frontWaveEnd() {
  const F = lawSt().front; F.on = 0; F.next++;
  log(`第 ${F.next} 波撐過去了。${F.next < F.waves.length ? '' : '剩下的日子熬完就放人。'}`, 'good');
  if (typeof frontAfterWave === 'function') frontAfterWave();
}
// 期滿：歸還裝備（前線撿到的東西一起帶走），案銷、通緝歸零；人還在營裡，伍長問要不要留下（map_front.js）
function frontRelease() {
  const s = lawSt(), F = s.front, st = F.stash;
  const got = P.inv.filter(it => !it.fr);
  P.inv = st.inv.concat(got); P.eq = st.eq; P.eqq = st.eqq; P.eql = st.eql; P.eqa = st.eqa; fixEq();
  F.done = 1; s.case = null; s.deserter = 0; clearW(0);
  log(fill(LAWS.front.released, { jur: LAWS.jur.wang }) + '通緝歸零。', 'good');
  if (typeof facBanner === 'function') facBanner('前線期滿：放人');
  if (typeof frontDone === 'function') frontDone();
  save(); UI.refresh();
}
// 逃離前線：成了逃犯、再被捕判斬；封存的背包帶不走，制式裝備留在身上（舊版取值）
function frontDesert() {
  const s = lawSt(), F = s.front; if (!F || F.done) return;
  if (F.on) return log(LAWS.front.noRetreat, 'bad');
  s.front = null; s.case = null; s.deserter = 1;
  s.w = r2(Math.min(LAW.W_MAX, Math.max(s.w + LAW.ESCAPE.wAdd, LAW.ESCAPE.wMin))); s.fugitive = true; s.felony = true; s.charges.push('desert');
  for (const it of P.inv) delete it.fr;
  log(LAWS.front.deserted, 'bad'); stepTier();
  if (typeof frontLeave === 'function') frontLeave('desert');
  save(); UI.refresh();
}
// 前線的等：一次一小時，一天兩餐，白天疲累 ×1.25、夜裡當睡覺；遇到餐、波次、期滿就停
function frontWait(next) {
  const s = lawSt(), F = s.front; if (!F || F.done || F.on) return;
  s.ping = 0;
  for (let i = 0; i < (next ? 24 : 1) && s.front && !F.on && !F.done && !S.over; i++) {
    const tgt = F.next < F.waves.length ? F.waves[F.next] : F.end, mins = Math.max(2, Math.min(60 - (S.t % 60), tgt - S.t)), night = TM.phaseOf(S.t) === 'night';
    passTime(mins, night ? { sleep: 1, safe: 1 } : { safe: 1, fat: 2 * LAW.FRONT.fatMult });
    if (night) P.fat = Math.max(0, P.fat - LAW.JAIL.sleepRest * mins / 60);
    if (next && s.ping) break;
  }
  if (!S.over) { save(); UI.refresh(); }
}

/* ---------- 鎮衙（舊版 payoff、surrender） ---------- */
const YAMEN = ['np_zhou', 'hy_clerk', 'np_ding'];   // 渡陰關的關樓丁老七也收罰金、受理自首（V2-CA）
const payoffCost = () => Math.round(LAW.PAYOFF * BOUNTY(lawSt().w));
function payoff() {
  const s = lawSt(), Sv = LAWS.svc;
  if (!(s.w > 0) || P.wanted > 2) return log(Sv.fineNo, 'bad');
  if (s.felony) return log(Sv.fineFelony, 'bad');
  const n = payoffCost(); if (P.gold < n) return log(LAWS.gate.noMoney, 'bad');
  P.gold -= n; clearW(0); log(fill(Sv.fined, { n }), 'good'); save(); UI.refresh();
}

/* ---------- 店家（舊版 priceMult、refuse） ---------- */
function priceGroup(sh) { const B = SHL_DATA.BUILDINGS[sh]; if (!B) return null; return B.faction === 'star' ? 'star' : B.type === 'inn' ? 'inn' : ['apoth', 'smith', 'tea'].includes(B.type) ? 'shop' : null; }
// 善惡段加價、通緝檔再加一成；上限 ×1.5（地方好感的折扣另外掛）
PRICE_MULTS.push((e) => {
  const g = priceGroup(shopOf(e)); if (!g) return 1;
  const km = LAW.PRICE[g][kTier(P.karma)];
  return clamp(1 + (km == null ? 0 : km - 1) + (P.wanted === 2 ? LAW.WANTED_ADD : 0), 0, LAW.PRICE_CAP);
});
// 拒絕接待：回理由（照舊版字串），可以接待回 ''。重犯以上誰都不接；通緝時客棧不收；兇名時客棧與藥鋪、鐵鋪不接
function lawRefuse(e) {
  const sh = shopOf(e), B = SHL_DATA.BUILDINGS[sh] || {}, name = DEF[e.def].n, R = LAWS.refuse, W = LAWS.why, t = jurHere() === 'wang' ? P.wanted || 0 : 0;
  if (sh && SHOPS[sh].fence) return '';
  if (t >= 3) return fill(R.official, { name, why: t >= 4 ? W.t4 : W.t3 });
  const inn = B.type === 'inn';
  if (t === 2 && inn) return fill(R.inn, { name, why: W.t2 });
  if (kTier(P.karma) === 'xiong') {
    if (inn) return fill(R.inn, { name, why: W.xiong });
    if (['apoth', 'smith', 'tea'].includes(B.type) && B.faction !== 'star') return fill(R.shop, { name, why: W.xiong });
  }
  return '';
}

// 握著兵器撞到鎮上的人（第 37 批 7N）：頭一下只是撞到、他喊你收刀，給一個回頭的機會；十分鐘內再撞同一個人才算動手
{ const TM0 = tryMove; tryMove = function (dx, dy, atk) {
  const e = !atk && P.stance && S && !S.over && !S.arrest && entAt(P.x + dx, P.y + dy);
  if (e && e.k === 'npc' && !e.follow && !e.down && !isHostile(e) && inTown(P.x, P.y) && !(e._armW > S.t)) {
    e._armW = S.t + 10; if (dx) P.fx = dx; say(e, e.def === 'np_yabo' ? '（啞伯退了半步，指指你手裡的兵器，搖搖頭。）' : '「欸！刀收起來！」'); stopHold();
    log(`你握著兵器撞到了${eName(e)}。再撞一次就是動手；按 Q 收起兵器。`, 'bad'); return false;
  }
  return TM0(dx, dy, atk);
}; }
