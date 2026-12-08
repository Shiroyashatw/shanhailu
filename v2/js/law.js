'use strict';
/* V2-H 律法與通緝：善惡、通緝、目擊者的反應、差役照檔次行動、盤查與逮捕、坐牢、鎮衙消案、店家加價與拒絕。
   規則與數字照舊版 js/law.js（act、crime、addW、stepTier、daily、openCheck、choose、arrest、escape、bribeGuard、parole、payoff、priceMult、refuse），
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
// 一件事的善惡：回 ΔK。seen＝有沒有人看見（沒人看見的惡事只算一半）
function lawDeed(id, seen, victim) {
  const Dd = DEED[id]; if (!Dd) return 0; const s = lawSt(), wd = wday(), V = seen ? 1 : LAW.UNSEEN;
  if (s.goodDay !== wd) { s.goodDay = wd; s.goodToday = 0; }
  let dk = 0;
  if (Dd.cls === 'evil') dk = Math.max(LAW.SINGLE_EVIL_MIN, -Dd.base * (Dd.tmul ? tFactor(victimTag(victim)) : 1) * V);
  else if (Dd.cls === 'fixed') dk = Dd.dk;
  else if (Dd.cls === 'good_light' || Dd.cls === 'good_mid') { dk = Math.max(0, Math.min(Dd.base * V, goodCap(P.karma) - s.goodToday)); s.goodToday = r2(s.goodToday + dk); }
  if (Dd.cls.startsWith('good')) { s.good30.push({ wday: wd, cls: Dd.cls === 'good_mid' ? 'mid' : 'light' }); s.good30 = s.good30.filter(g => wd - g.wday < LAW.GOOD30_DAYS); }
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
  if (!s.w) { s.charges = []; s.fugitive = false; }
  P.wanted = tierRaw(s.w, false); S.arrest = null; calmTown();
}
// 每天清晨：通緝值消退（舊版 DECAY：2.5 − 0.5×G，人在管轄內減半），≤19 時重罪標記清掉
function lawDaily() {
  const s = lawSt(), wd = wday(); if (s.wday === wd) return; s.wday = wd;
  if (s.case || !(s.w > 0)) return;
  const d = (LAW.DECAY.a - LAW.DECAY.k * HY.Gnom) / (jurHere() === 'wang' ? 2 : 1);
  s.w = r2(Math.max(0, s.w - d));
  if (s.w <= LAW.FELONY_CLEAR_W) s.felony = false;
  if (s.w <= 0) clearW(0); else stepTier();
}
// 每回合：到點升檔；差役當場看見、還沒攔到你的罪，一小時後照記
function lawTick() {
  const s = lawSt(); if (s.case) return;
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
  if (!seen) { if (kind === 'kill_innocent') log('沒有人看見。但你自己知道做了什麼。', 'crime'); return false; }
  let cid = Dd ? Dd.charge : CHARGE[kind] ? kind : null;   // 持贓（stolen）只有罪名、不算善惡
  if (victim && victimTag(victim) === 'guard') cid = cid === 'assault' ? 'hurt_officer' : cid === 'kill_innocent' ? 'kill_officer' : cid;
  for (const e of S.ents) if (!e.dead && e.st === 's' && e.k === 'npc' && mdist(e, P) <= 4) { e.st = 'n'; e.awake = S.t + 120; }
  UI.stopAuto();
  if (!cid || jurHere() !== 'wang') { for (const w of ws) markOn(w, 'warn'); return true; }   // 鎮外沒有管轄：善惡照算，不記通緝（看見的人頭上照樣紅「！」）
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
    markOn(w, 'sus', 3200);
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
const sees = (e) => mdist(e, P) <= 8 && los(e.x, e.y, P.x, P.y);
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
const fleeP = () => { const F = LAW.CHECK.flee; return clamp(F.a + F.kShen * (attrVal('shen') - 10) + F.kShan * profLv('shan') + (TM.phaseOf(S.t) === 'night' ? F.night : 0), F.lo, F.hi); };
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

/* ---------- 逮捕與坐牢（舊版 arrest、escape、bribeGuard、parole、due） ---------- */
// 牢房：現在這張圖的鎮（灰窯鎮衙、渡陰關守關營房）
const jailOf = () => (townHere() || MAPS.wild.town).jail;
const jailName = () => BLD[BIDX[jailOf().b]].n + '的牢房';
// 非重罪：坐牢 ceil(W/10) 天，刑滿通緝設為 5。重罪：舊版是待決後押前線或死刑，第一版沒有前線，改成待決坐牢
// shortcut: 重罪改判坐牢 FRONT.days（10）天代替押前線、死刑；有了前線與刑場再照舊版 judge 判
function lawArrest(o) {
  const s = lawSt(); S.arrest = null; s.mode = null; s.pend = null; s.resist = 0;
  const days = s.felony ? LAW.FRONT.days : Math.max(1, Math.ceil(s.w / 10));
  s.case = { charges: Array.from(new Set(s.charges)), felony: s.felony, wcase: s.w, days, stage: s.felony ? 'pend' : 'jail', end: S.t + days * 1440, escWday: -99, bribed: false, surrender: !!o.surrender };
  confiscate(); calmTown();
  P.x = jailOf().pos[0]; P.y = jailOf().pos[1]; unstick(); P.stance = 0;
  log(fill(LAWS.jail.jailIn, { jail: jailName() }) + LAWS.jail.verdict + '：' + LAWS.verdict.jail + ` ${days} 天。`, 'bad');
  save(); UI.refresh(); UI.jail();
}
function lawRelease() {
  const s = lawSt(); s.case = null; clearW(LAW.JAIL.releaseW);
  log(fill(LAWS.jail.released, { jur: LAWS.jur.wang, w: LAW.JAIL.releaseW }), 'good');
}
// 坐牢時快轉：一次一小時；牢飯一天兩頓；整段當作睡著（不累、少餓）
function jailWait(next) {
  const s = lawSt(); if (!s.case) return;
  P._away = 1;
  for (let i = 0; i < (next ? 24 : 1) && s.case; i++) {
    const mins = Math.max(2, Math.min(60 - (S.t % 60), s.case.end - S.t));
    passTime(mins, { sleep: 1, safe: 1 }); P.hp = Math.max(1, P.hp);
    const h = hour(); if (TM.phaseOf(S.t) === 'night') P.fat = Math.max(0, P.fat - LAW.JAIL.sleepRest * mins / 60);
    if (LAW.JAIL.meals.includes(h) && S.t % 60 === 0) { P.sat = Math.min(100, P.sat + LAW.JAIL.meal); log(fill(LAWS.jail.meal, { n: LAW.JAIL.meal })); if (next) break; }
    if (S.t >= s.case.end) lawRelease();
  }
  P._away = 0; unstick(); save(); UI.refresh();
}
const escapeP = () => { const E = LAW.ESCAPE; return clamp(E.a + E.kShen * (attrVal('shen') - 10) + E.kShan * profLv('shan'), E.lo, E.hi); };
const guardBribeCost = (C) => Math.max(LAW.BRIBE_GUARD.min, Math.ceil(LAW.BRIBE_GUARD.mult * BOUNTY(C.wcase)));
const paroleCost = (C) => Math.round(LAW.PAROLE.mult * (BOUNTY(C.wcase) + LAW.PAROLE.add));
function goodEvidence() { const s = lawSt(), wd = wday(), g = s.good30.filter(x => wd - x.wday < LAW.GOOD30_DAYS); return g.some(x => x.cls === 'heavy') || g.filter(x => x.cls === 'mid').length >= 3; }
const paroleOk = (C) => C.stage === 'pend' && P.karma > -100 && goodEvidence();
// 逃獄成功：案卷作廢，W = max(W+20, 50)，成了逃犯；人出現在鎮衙門外
function breakout() {
  const s = lawSt(); s.case = null;
  s.w = r2(Math.min(LAW.W_MAX, Math.max(s.w + LAW.ESCAPE.wAdd, LAW.ESCAPE.wMin))); s.fugitive = true; s.charges.push('jailbreak');
  const d = BLD[BIDX[jailOf().b]].doors.find(x => !x[2].inner); P.x = d[0]; P.y = d[1] + 1; unstick(); stepTier();
}
function lawJail(act) {
  const s = lawSt(), C = s.case, J = LAWS.jail; if (!C) return;
  if (act === 'hour') jailWait(false); else if (act === 'next') jailWait(true);
  else if (act === 'escape') {
    if (TM.phaseOf(S.t) !== 'night') return log(J.escapeDay, 'bad');
    if (C.escWday === wday()) return log(J.escapeTried, 'bad');
    C.escWday = wday();
    if (rnd() < escapeP()) { log(J.escaped, 'good'); breakout(); }
    else { const d = Math.round(maxHp() * LAW.ESCAPE.failHp); P.hp = Math.max(1, P.hp - d); log(fill(J.escapeFail, { n: d }), 'bad'); }
  } else if (act === 'bribe') {
    if (C.bribed) return log(J.bribeUsed, 'bad');
    const n = guardBribeCost(C); if (P.gold < n) return log(LAWS.gate.noMoney, 'bad');
    P.gold -= n; C.bribed = true;
    if (rnd() < LAW.BRIBE_GUARD.p) { log(J.bribed, 'good'); breakout(); } else log(J.bribeFail, 'bad');
  } else if (act === 'parole') {
    if (!paroleOk(C)) return log(J.paroleNo, 'bad');
    const n = paroleCost(C); if (P.gold < n) return log(LAWS.gate.noMoney, 'bad');
    P.gold -= n; C.stage = 'jail'; C.days = LAW.JAIL.parole.days; C.end = S.t + C.days * 1440; s.felony = false; s.w = LAW.JAIL.parole.w; C.wcase = s.w;
    log(J.paroled, 'good');
  }
  save(); UI.refresh();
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
