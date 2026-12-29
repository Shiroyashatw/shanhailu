'use strict';
/* V2-EA 從軍（破曉軍團）：協勇→兵卒→伍長→什長、軍餉、兩餐、營房、制式裝備、請假、一期三十日、退伍銀；點卯、五種軍令、擅離與逃兵、禁閉；守線。
 * 數字照舊版 js/mil_data.js MIL（第二版沒載那支檔，這裡照抄要用的）、js/game.js 校場與傷兵帳的價錢（操練 15、破陣 30、治傷 6、清侵蝕 15、通鋪 4）。
 * 存檔：S.mil（見 MIL_BLANK；舊存檔缺的欄位補預設）。日子照「軍日」算：每天 06:00 換（點卯在 06:00–08:00）。
 * V2-FD 兩支軍：rank＝破曉的階、wr＝白虎軍的階；正式兵只能在一邊（svc＋f：'dawn'｜'wl'，舊存檔沒有 f 當破曉）。軍餉、當值、期滿、擅離、逃兵兩軍共用這一套；白虎軍的事在 mil_bh.js。 */
const MIL = {
  TERM: 30, DUTY_EVERY: 3, DUTY_MISS: 2, AWOL_DAYS: 3, PAY_EVERY: 10, PAY: [0, 20, 30, 45, 60], DISCHARGE: [0, 30, 45, 70, 100], LOST_EQ: 20,
  MEAL: { hours: [8, 18], food: 35, meat: 10 }, BUNK_HP: 30, LEAVE: { days: 5, n: [0, 1, 1, 2, 2] },
  GEAR: { 1: ['blade_short', 'buckler', 'leather'], 3: ['helm'] }, SWAP: ['blade_short', 'saber', 'spear'], BRIG_H: 24,
  LINE: { waves: [['wolf', 'wolf'], ['boar', 'wolf'], ['wolf', 'wolf', 'boar']], reward: { 3: [5, 40], 2: [3, 20], 1: [1, 0], 0: [0, 0] }, def: [0, 0.05, 0.15, 0.25] },   // def：擊退判定加成（舊版 LINE.reward.def）
  NIGHT: { hours: 4, p: 0.25, foe: 'bandit' }, TAG_H: 1, PATROL_RISK: 0.7, ROB_P: 0.25,
  OP_REP: { patrol: 1, night: 1, convoy: 2, clear: 2, tag: 1 }, DESERT_W: 30,
  DRILL: { cost: 15, h: 4, fat: 20, xp: 30, rep: 0.5, cap: 40 }, POZHEN: { cost: 30, rep: 10, h: 4, fat: 15 }, HEAL: 6, CLEANSE: 15, BUNK: 4,
  RANKS: ['協勇', '兵卒', '伍長', '什長', '隊正'], WRANKS: ['民伕', '營兵', '伍長', '什長', '隊正'], YRANKS: ['鄉勇', '營兵', '伍長', '什長', '隊正'], DISC: [1, 0.9, 0.85, 0.8, 0.75], GRADE: ['無評', '下評', '中評', '上評']
};
const MIL_OPS = {
  patrol: ['巡官道', '官道上三處巡點插著褪色的白旗：走過去，一處一處換上破曉的紅旗，回軍令牌交差。巡過的那天官道上劫道少些。'],
  night: ['守夜', '夜裡（19:00 到 02:00 之間開始）站上指定的望樓，守 4 小時。有時候會有人摸上來。'],
  convoy: ['押軍需', '一輛騾車從轅門出發，送到渡陰關關倉後巷的門口。你走在它旁邊它才走；路上可能被劫。'],
  tag: ['收屍還牌', '有個弟兄倒在外頭沒回來。到標出的地方（小地圖上的紅點）找到他，取下軍牌帶回來交。'],
  clear: ['清窟', '到亂葬古窯或沉淵祭窟（接令時指定）清一層：打掉一群怪，回來交差。兵卒以上才派。']
};
const MIL_BLANK = () => ({ rank: -1, svc: 0, since: 0, termStart: 0, terms: 0, tn: 0, due: 0, missed: 0, awol: null, payNext: 0, owed: 0, fine: 0,
  leave: { used: 0, from: 0, to: 0 }, gear: {}, ban: 0, md: null, roll: {}, turned: {}, circ: 0, orders: 0, top: 0, tide3: 0, ord: null, patrolled: 0, line: null, lineFor: 0, meal: '',
  f: 'dawn', wr: -1, wban: 0, wdes: 0, worders: 0, wtop: 0, wtax: 0, wseason: 0, skims: 0, skimmed: 0, wo: null, sh: null, cw: null, brigP: 0,
  lies: 0, led: [], aud: null, treason: null, post: null, emb: 0, ldef: 0, hk: {} });   // V2-KA：謊報次數、這一期的帳（led）、上一次對帳（aud）、通敵、調防、拆過的軍需箱、守線的守方加成、被刁難記仇的過路人
function milS() { const X = S.mil || (S.mil = {}); if (X._v !== 3) { const b = MIL_BLANK(); for (const k in b) if (!(k in X)) X[k] = b[k]; X._v = 3; } return X; }
const mDay = () => Math.floor((S.t - 360) / 1440) + 1;   // 軍日：06:00 換
const milF = () => (S && S.mil && S.mil.svc ? S.mil.f || 'dawn' : null);   // 在役的是哪一軍
const MIL_ARMY = { dawn: '破曉軍團', wl: '白虎軍' };
// 外區三軍（V2-9T，mil_out.js）的階在 X.yr；在役那一軍的說法（人、回哪裡、當值日的話）外區三軍在 mil_out.js 補進 MIL_SITE
const milOut = (f) => f === 'xw' || f === 'ql' || f === 'zq';
const milRank = () => { const X = S && S.mil; return !X ? -1 : !X.svc ? X.rank : X.f === 'wl' ? X.wr : milOut(X.f) ? X.yr[X.f] : X.rank; };   // 在役那一軍的階；不在役是破曉的階
const milSetRank = (r) => { const X = milS(), f = milF(); if (f === 'wl') X.wr = r; else if (milOut(f)) X.yr[f] = r; else X.rank = r; };
const MIL_SITE = { dawn: { bai: 'px_bai', home: '營', duty: '回破曉營校場點卯，再交一件軍令' }, wl: { bai: 'np_ding', home: '關樓', duty: '到渡陰關關樓前點卯，再交一件白虎軍令' } };
const milSite = () => MIL_SITE[milF() || 'dawn'];
const milIn = () => { const X = S && S.mil; return !!(X && X.svc && milRank() >= 1); };   // 在役（兵卒／營兵以上、簽了約）
const dawnIn = () => milIn() && milF() === 'dawn';
const milRankName = (r, f) => MIL[(f = f || milF() || 'dawn') === 'wl' ? 'WRANKS' : milOut(f) ? 'YRANKS' : 'RANKS'][r === undefined ? milRank() : r] || '';
const onLeave = (d) => { const X = milS(); d = d === undefined ? mDay() : d; return milIn() && X.leave.to >= d && X.leave.from <= d; };
const isDuty = (d) => { const X = milS(); return milIn() && !X.due && !X.yx && d > X.since && (d - X.since) % MIL.DUTY_EVERY === 0 && !onLeave(d); };
function nextDuty() { let d = mDay(); for (let i = 0; i < 12; i++, d++) if (isDuty(d)) return d; return null; }
const baiName = () => DEF[milSite().bai].n;
const armyName = () => MIL_ARMY[milF() || 'dawn'];
Object.assign(CHARGE, { mil_desert: { wang: MIL.DESERT_W } }); CHARGE_N.mil_desert = '逃兵';
MARKS.jun = { n: '軍物', by: ['px_quarter'], c: 'steal' };
ITEMS.mil_tag = { n: '弟兄的軍牌', t: 'quest', v: 0, w: 0, desc: '從倒在外頭的弟兄身上摘下的軍牌。帶回去交軍令，家裡才知道他的下落。', ic: ITEMS.dogtag ? ITEMS.dogtag.ic : 'dogtag' };

/* ---------- 每一步（接在 tickPlayer 後面：哪張圖都算） ---------- */
function milTick() {
  if (!S || S.over) return;
  const X = milS(), md = mDay();
  if (X.md === null) X.md = md;
  while (X.md < md) { X.md++; milNewDay(X.md); }
  lineTick();
  if (X.ord) ordTick(X.ord);
}
{ const tp0 = tickPlayer; tickPlayer = function (o) { tp0(o); milTick(); }; }
// 換軍日：昨天當值有沒有點卯、交軍令；擅離滿三天成逃兵；軍餉；期滿
function milNewDay(d) {
  const X = milS(); if (!milIn()) return;
  if (isDuty(d - 1)) {
    if (X.roll[d - 1] && X.turned[d - 1]) X.missed = 0;
    else { if (!X.roll[d - 1]) X.circ = 1; missDuty(X.roll[d - 1] ? '昨天當值沒交軍令' : '昨天當值沒到校場點卯'); }
  }
  for (const k in X.roll) if (+k < d - 3) delete X.roll[k];
  for (const k in X.turned) if (+k < d - 3) delete X.turned[k];
  if (X.awol !== null && d - X.awol >= MIL.AWOL_DAYS) return milDesert();
  if (d >= X.payNext) {
    X.payNext += MIL.PAY_EVERY;
    if (X.due) { /* 期滿還沒辦退伍或續役：不發餉 */ }
    else if (X.awol !== null) log('擅離中，這一旬沒有軍餉。', 'bad');
    else if (X.fine > 0) { X.fine--; log('這一旬的軍餉被罰掉了。', 'bad'); }
    else if (milF() !== 'dawn') { const n = MIL.PAY[milRank()]; P.gold += n; log(`${armyName()}的軍餉 ${n} 兩，${milF() === 'wl' ? '守關老卒數' : '營裡的人送'}到你手上。`, 'good'); }   // 只有破曉有軍需帳，別的軍直接發
    else { const n = MIL.PAY[X.rank]; X.owed += n; log(`這一旬的軍餉 ${n} 兩記在軍需帳上了，找${DEF.np_suanpan.n}領。`, 'good'); }
  }
  if (!X.due && d - X.termStart >= MIL.TERM) { X.due = 1; X.terms++; X.tn++; log(`${armyName()}這一期服滿了（第 ${X.terms} 期）。回${milSite().home}找${baiName()}辦退伍或續役。`, 'good'); milAudit(X); }
  if (typeof kaPostCheck === 'function') kaPostCheck(d);
  if (isDuty(d)) log(`今天是當值日：06:00–08:00 ${milSite().duty}。`, 'bad');
}
function missDuty(why) {
  const X = milS(); X.missed++;
  log(`${why}（連續 ${X.missed} 次）。`, 'bad');
  if (X.missed >= MIL.DUTY_MISS && X.awol === null) { X.awol = mDay(); log(`連續 ${X.missed} 次沒當值，${armyName()}記你擅離。${MIL.AWOL_DAYS} 日內不回${milSite().home}就是逃兵。`, 'bad'); facBanner(`擅離：三日內不回${milSite().home}，就是逃兵`); }
}
// V2-KA 這一期的帳：一筆一筆記（交差、守線、守稅卡），k＝'skim' 剋扣、'lie' 謊報；期滿對帳一筆一筆翻（panel_mil.js milAuditPanel）
const MIL_AUDIT = { skim: 0.15, lie: 0.2, max: 0.6 };   // 舊版 MIL.AUDIT：每剋扣一次 +15%、每謊報一次 +20%，各自最多 60%
function milLed(t, k) { const X = milS(); X.led.push({ d: mDay(), t, k: k || '' }); if (X.led.length > 40) X.led.shift(); }
// 測試：window.KA_FORCE.audit（0／1）、白虎軍沿用 BH_TEST.audit
const auditHit = (p) => { const F = window.KA_FORCE; return F && F.audit !== undefined ? !!F.audit : typeof bhT === 'function' ? bhT('audit', p) : rnd() < p; };
// 期滿對帳（舊版 audit）：剋扣、謊報各擲一次；查出降一階（最低兵卒／營兵）、罰餉一旬，剋扣的吐出兩倍。結果當場記下，帳本到營裡（關樓）看
function milAudit(X) {
  const wl = milF() === 'wl', p = { skim: Math.min(MIL_AUDIT.max, MIL_AUDIT.skim * X.skims), lie: Math.min(MIL_AUDIT.max, MIL_AUDIT.lie * X.lies) };
  const hit = { skim: X.skims > 0 && auditHit(p.skim), lie: X.lies > 0 && auditHit(p.lie) }, A = { f: milF(), rows: X.led.slice(), hit, p, seen: 0, d: mDay(), pay: 0, rank: '' };
  if (hit.skim || hit.lie) {
    milSetRank(Math.max(1, milRank() - 1));
    X.fine++; A.rank = milRankName();
    if (hit.skim) { A.pay = Math.min(P.gold, X.skimmed * 2); P.gold -= A.pay; }
  }
  X.aud = A; X.skims = 0; X.skimmed = 0; X.lies = 0; X.led = []; if (wl) X.wtax = 0;
  log(`期滿對帳：帳房把這一期的帳翻完了，帳本在${baiName()}那裡。`, hit.skim || hit.lie ? 'bad' : 'sys');
}
// 逃兵：通緝、制式裝備成了軍物（贓）、不准再入伍
function milDesert() {
  const X = milS(), f = milF(), n0 = armyName(), mk = f === 'dawn' ? 'jun' : 'guan';
  for (const id in X.gear) { let n = X.gear[id]; for (const it of P.inv) { if (n <= 0) break; if (it.id !== id || it.st) continue; if (it.n <= n) { it.st = mk; it.sd = day(); n -= it.n; } else { it.n -= n; P.inv.push(Object.assign({ id, n, st: mk, sd: day() }, it.q && { q: it.q })); n = 0; } } }
  Object.assign(X, { gear: {}, svc: 0, awol: null, missed: 0, ord: null, line: null, due: 0, wo: null, sh: null }, f === 'wl' ? { wban: 1, wdes: 1 } : f === 'dawn' ? { ban: 1, deserter: 1 } : {});
  if (milOut(f)) X.yban[f] = 1; if (typeof ytGone === 'function') ytGone(f);
  cartGone(); milMapSync(); if (typeof bhGone === 'function') bhGone();
  addW('mil_desert', null, MIL.DESERT_W);
  log(f !== 'dawn' ? `你成了${n0}的逃兵。王法把你掛上通緝；制式裝備成了贓品（官物）。${n0}不再收你。` : '你成了破曉軍團的逃兵。軍規把你掛上通緝；制式裝備成了贓品（破曉的軍物）。', 'bad'); facBanner('逃兵');
  UI.refresh();
}

/* ---------- 制式裝備 ---------- */
const gearFor = (r) => (r >= 1 ? MIL.GEAR[1] : []).concat(r >= 3 ? MIL.GEAR[3] : []);
function milIssue(ids) {
  const X = milS();
  for (const id of ids) { addItem(id, 1); X.gear[id] = (X.gear[id] || 0) + 1; const s = slotFor(id); if (s && !P.eq[s]) equip(id); }
  return ids.map(id => ITEMS[id].n).join('、');
}
const cleanCount = (id) => P.inv.reduce((a, it) => a + (it.id === id && !it.st ? it.n : 0), 0);
// 還能拿出去（賣、丟、放進箱子）幾件：乾淨的減掉發的
const gearSpare = (it) => { const X = S.mil; return !X || !X.svc || !it || it.st || !X.gear[it.id] ? Infinity : cleanCount(it.id) - X.gear[it.id]; };
const GEAR_NO = '制式裝備不能賣、不能丟（退伍時要繳回）。';
{ const s0 = sell; sell = function (e, idx, n) { const sp = gearSpare(P.inv[idx]); if (sp <= 0) return GEAR_NO; return s0(e, idx, Math.min(n || 1, sp)); }; }
{ const d0 = dropItem; dropItem = function (idx) { if (gearSpare(P.inv[idx]) < (P.inv[idx] || {}).n) return log(GEAR_NO, 'bad'); d0(idx); }; }
{ const p0 = putInto; putInto = function (k, idx) { if (gearSpare(P.inv[idx]) <= 0) return log(GEAR_NO, 'bad'); p0(k, idx); }; }
PRICE_MULTS.push((e) => (shopOf(e) === 'px_quarter' && dawnIn() ? MIL.DISC[milRank()] : 1));

/* ---------- 入伍、升階、請假、退伍、續役、換兵器 ---------- */
const termsHave = () => milS().terms;
// 升到 r 階還差什麼（'' 表示可以）
function gateWhy(r) {
  const X = milS(), rep = repOf('dawn');
  if (X.ban) return '破曉軍團不收逃兵。';
  if ((X.wdes || typeof ytDes === 'function' && ytDes()) && K_ORDER.indexOf(kTier(P.karma)) < 3) return `${X.wdes ? '白虎軍' : '外區'}的逃兵，破曉要善名以上才收`;
  if (r === 0) return '';
  if (X.svc && milF() !== 'dawn') return `已經是${armyName()}的正式兵（正式兵只能在一邊）`;
  if (r === 1) { if (X.rank >= 1) return ''; return rep < 10 ? `破曉聲望要 10（現在 ${Math.floor(rep)}）` : K_ORDER.indexOf(kTier(P.karma)) < 2 ? '善惡要平常以上' : X.orders < 1 ? '要先做過一件軍令' : ''; }
  if (!dawnIn() || X.awol !== null) return '要在役（入伍、沒擅離）才能升';
  if (r === 4) return ytCapWhy(rep, '破曉');
  const need = [0, 0, [25, 1, 'top', '守線拿過一次上評'], [45, 2, 'tide3', '守住過一次獸潮全三波']][r];
  return rep < need[0] ? `破曉聲望要 ${need[0]}（現在 ${Math.floor(rep)}）` : termsHave() < need[1] ? `要服滿 ${need[1]} 期（現在 ${termsHave()} 期）` : !X[need[2]] ? need[3] : '';
}
function milJoin() { const X = milS(); if (gateWhy(0)) return log(gateWhy(0), 'bad'); X.rank = Math.max(X.rank, 0); log('你在破曉軍團的名冊上畫了押：協勇。不簽約、不當值、不領餉；到破曉營的軍令牌接軍令。', 'good'); UI.refresh(); }
function milEnlist() {
  const X = milS(), why = gateWhy(1); if (why) return log(why + '。', 'bad');
  const d = mDay(), r = Math.max(1, X.rank);
  Object.assign(X, { rank: r, svc: 1, f: 'dawn', since: d, termStart: d, due: 0, tn: 0, missed: 0, awol: null, payNext: d + MIL.PAY_EVERY, fine: 0, leave: { used: 0, from: 0, to: 0 }, roll: {}, turned: {}, circ: 0 });
  const g = milIssue(gearFor(r));
  log(`在破曉軍團簽了一期（${MIL.TERM} 日）：成為${milRankName(r)}。領了制式裝備：${g}。每 ${MIL.DUTY_EVERY} 日當值一次。`, 'good'); facBanner(`入伍・破曉軍團${milRankName(r)}`);
  UI.refresh();
}
function milPromote() {
  const X = milS(), r = X.rank + 1, why = gateWhy(r); if (r > 4 || why) return log((why || '已經是隊正了') + '。', 'bad');
  X.rank = r; log(`升為${milRankName(r)}。`, 'good'); facBanner(`升階・${milRankName(r)}`);
  if (r === 3) log(`另發${milIssue(MIL.GEAR[3])}。`, 'good');
  UI.refresh();
}
function milLeaveWhy() { const X = milS(); return !milIn() ? '不在役' : X.awol !== null ? '擅離中' : X.due ? '期滿了，先辦退伍或續役' : X.leave.used >= MIL.LEAVE.n[milRank()] ? '這一期不能再請假' : ''; }
function milLeave() { const X = milS(), w = milLeaveWhy(); if (w) return log(w + '。', 'bad'); const d = mDay(); X.leave = { used: X.leave.used + 1, from: d, to: d + MIL.LEAVE.days - 1 }; log(`請假到第 ${X.leave.to} 日。假裡不當值。`); }
function milUnleave() { const X = milS(); X.leave.to = mDay() - 1; log('銷假回營。'); }
function milDischarge() {
  const X = milS(); if (!X.due) return;
  const pay = MIL.DISCHARGE[milRank()] * X.tn, f = milF(); let lost = 0;
  for (const id in X.gear) { const n = X.gear[id], has = Math.min(n, cleanCount(id)); X.gear[id] = 0; takeItems(id, has); lost += n - has; }
  if (lost) { const p = Math.min(P.gold, lost * MIL.LOST_EQ); P.gold -= p; log(`少繳了 ${lost} 件制式裝備，賠 ${p} 兩。`, 'bad'); }
  Object.assign(X, { gear: {}, svc: 0, due: 0, tn: 0, ord: X.ord && milF() === 'dawn' ? null : X.ord, line: null, wo: null, sh: null }); P.gold += pay; cartGone(); milMapSync(); if (typeof bhGone === 'function') bhGone();
  if (typeof ytGone === 'function') ytGone(f);
  log(`退伍：領退伍銀 ${pay} 兩，繳回制式裝備。階級與聲望保留，再入伍不用重考。`, 'good'); UI.refresh();
}
function milRenew() { const X = milS(); X.due = 0; X.termStart = mDay(); X.leave.used = 0; log(`續役一期：第 ${X.terms + 1} 期開始。`, 'good'); }
function milSwap() {
  const X = milS(), from = MIL.SWAP.find(id => X.gear[id]); if (!from || milRank() < 2) return;
  const to = MIL.SWAP[(MIL.SWAP.indexOf(from) + 1) % MIL.SWAP.length], worn = P.eq.main === from;
  if (!cleanCount(from)) return log(`身上沒有發的${ITEMS[from].n}。`, 'bad');
  takeItems(from, 1); delete X.gear[from]; addItem(to, 1); X.gear[to] = 1; if (worn) equip(to);
  log(`把${ITEMS[from].n}換成${ITEMS[to].n}。`); UI.refresh();
}
// 回營銷擅離：罰餉一旬、關木籠一日
function milReturn() {
  const X = milS(); X.awol = null; X.missed = 0; X.fine++; X.roll[mDay()] = 1;
  log(`${baiName()}瞪著你：「還知道回來？」——罰餉一旬，禁閉一日。`, 'bad');
  milBrig();
}
function milBrig(wlArg) {
  if (wlArg === undefined && milOut(milF())) return ytBrig();
  if (mapId() !== 'guandao') return;
  const wl = wlArg === undefined ? milF() === 'wl' : wlArg, cell = wl ? DY_JAIL : CAMP_CELL;
  headClose(); closePanel(); P.x = cell[0]; P.y = cell[1]; P._path = null; UI.stopAuto();
  say(P, '……'); log(wl ? '你被推進守關營房的牢房，門上落了鎖。' : '你被推進營房邊的木籠，門上落了鎖。', 'bad');
  P._away = 1; passTime(MIL.BRIG_H * 60, { safe: 1 }); P._away = 0; if (S.over) return;
  P.sat = Math.max(P.sat, 40); const out = (wl ? [[18, 27], [17, 27], [19, 27], [18, 28]] : [[70, 25], [70, 24], [71, 25], [71, 24]]).find(([x, y]) => passable(x, y) && !entAt(x, y)) || (wl ? [18, 27] : [70, 24]);
  P.x = out[0]; P.y = out[1]; unstick(); log('禁閉一日。籠門開了。', 'bad'); UI.refresh();
}

/* ---------- 營裡的事：兩餐、通鋪、校場、傷兵帳 ---------- */
const mealOpen = () => MIL.MEAL.hours.includes(hour());
function milMeal() {
  const X = milS(), key = mDay() + ':' + hour();
  if (!dawnIn()) return log(`${DEF.px_cook.n}：「在役的兵才有飯吃。」`, 'npc');
  if (!mealOpen()) return log(`${DEF.px_cook.n}：「08:00、18:00 開飯，鍋還沒掀。」`, 'npc');
  if (X.meal === key) return log(`${DEF.px_cook.n}：「領過了！後面還有人排著。」`, 'npc');
  const cook = S.ents.find(e => e.def === 'px_cook' && !e.dead);
  if (cook) say(cook, '「下一個！」');
  actRing(30, '排隊打飯', () => {
    passTime(30, { safe: 1 }); if (S.over) return;
    const n = MIL.MEAL.food + (X.rank >= 3 ? MIL.MEAL.meat : 0); X.meal = key; P.sat = Math.min(100, P.sat + n);
    if (cook) say(cook, X.rank >= 3 ? '「什長的，多一塊肉。」' : '「拿著，別灑了。」');
    log(`排到了，一碗糙米豆子粥${X.rank >= 3 ? '加一塊肉' : ''}。飽食 +${n}。`, 'good'); UI.refresh();
  });
}
// 通鋪：睡到 06:00，疲累清零、生命 +30。在役、或破曉聲望 5 以上免費，否則 4 兩
const bunkCost = () => (dawnIn() || repOf('dawn') >= 5 ? 0 : MIL.BUNK);
function milBunk(at) {
  if (milS().awol !== null) return log('擅離中，先回營銷假。', 'bad');
  const c = bunkCost(); if (P.gold < c) return log('銀兩不夠。', 'bad');
  const spot = [at].concat(MIL_MEDIC.mats).find(([x, y]) => !entAt(x, y));
  if (!spot) return log('鋪都睡滿了。', 'bad');
  P.gold -= c; headClose(); closePanel(); P.x = spot[0]; P.y = spot[1]; P._path = null;
  const mins = ((360 - (S.t % 1440)) + 1440) % 1440 || 1440;
  P._away = 1; passTime(mins, { sleep: 1, safe: 1 }); P._away = 0; if (S.over) return;
  P.fat = 0; P.hp = Math.min(maxHp(), P.hp + MIL.BUNK_HP);
  log(`${c ? `付了 ${c} 兩，` : ''}在通鋪睡了一夜：疲累清零、生命 +${MIL.BUNK_HP}。`, 'good'); UI.refresh();
}
function milDrill(x, y) {
  const D = MIL.DRILL;
  if (P.gold < D.cost) return log(`操練一回 ${D.cost} 兩（教頭的工錢），銀兩不夠。`, 'bad');
  const wt = weaponType(), name = PROF[wt] ? PROF[wt].name : '拳腳';
  if (profLv(wt) >= D.cap) return log(`你的${name}已經 ${profLv(wt)}，木人樁練不出什麼了——教頭只教得了底子（${D.cap} 以下）。`);
  MIL_DRILL = [x, y];
  actRing(D.h * 60, '操練', () => {
    MIL_DRILL = null; P.gold -= D.cost; passTime(D.h * 60, { safe: 1 }); if (S.over) return;
    P.fat = clamp(P.fat + D.fat, 0, 100); gainProf(wt, D.xp); facRep('dawn', D.rep, '操練');
    log(`對著木人樁練了 4 小時的${name}，木屑落了一地。疲累 +${D.fat}。`, 'good'); UI.refresh();
  });
  if (ACT && !window.ACT_FAST) ACT.dur = 3200;
}
SKILL_TECH.pozhen = { id: 'pozhen', name: SHL_DATA.SKILLS.pozhen.name, cost: SHL_DATA.SKILLS.pozhen.cost, cd: SHL_DATA.SKILLS.pozhen.cd, mult: 0.9, all: 1 };
// 〈破陣〉：打全體九成，打斷所有蓄力（照舊版 SKILLS.pozhen）
{ const u0 = useTech; useTech = function (T, tgt) {
  const ch = T.id === 'pozhen' ? foesInReach().filter(e => e.charged || (e.k === 'mon' && ['charge', 'chant'].includes(foeIntent(e)))) : [];
  const r = u0(T, tgt);
  for (const e of ch) if (!e.dead && e.hp > 0) { stagger(e); log(`${eName(e)}的蓄力被打斷了。`, 'good'); }
  return r;
}; }
function milHeal() {
  if (P.gold < MIL.HEAL) return log('銀兩不夠。', 'bad');
  actRing(60, '包紮', () => { P.gold -= MIL.HEAL; passTime(60, { safe: 1 }); if (S.over) return; P.hp = maxHp(); if (typeof woundClear === 'function') woundClear(); log(`${DEF.np_wen.n}替你清了傷口、上藥包紮。生命回滿。`, 'good'); UI.refresh(); });
}
function milCleanse() {
  if (!(P.corrupt > 0)) return log(`${DEF.np_wen.n}：「你身上乾淨得很。」`, 'npc');
  if (P.gold < MIL.CLEANSE) return log('銀兩不夠。', 'bad');
  actRing(120, '拔毒', () => { P.gold -= MIL.CLEANSE; passTime(120, { safe: 1 }); if (S.over) return; corruptAdd(-P.corrupt, `${DEF.np_wen.n}用藥爐熏了你 2 小時`); UI.refresh(); });
}
function milPay() { const X = milS(), n = X.owed; if (!n) return; X.owed = 0; P.gold += n; log(`${DEF.np_suanpan.n}撥了撥算盤，數給你 ${n} 兩軍餉。`, 'good'); UI.refresh(); }

/* ---------- 點卯：當值日 06:00–08:00 站上隊列的空位 ---------- */
const rollOpen = () => { const h = hour(); return h >= 6 && h < 8; };
function rollWhy() { const X = milS(); return !dawnIn() ? '' : X.roll[mDay()] ? '' : !rollOpen() ? '' : X.awol !== null ? '' : typeof kaPostOn === 'function' && kaPostOn() ? '' : 'go'; }   // 調防時點卯改在調去的地方（mil_dark.js）
function milRoll() {
  const X = milS(), bai = S.ents.find(e => e.def === 'px_bai' && !e.dead), md = mDay();
  const line = MIL_NPCS.filter(d => CAMP_FORM.some(([x, y]) => d.pos[0] === x && d.pos[1] === y)).map(d => S.ents.find(e => e.def === d.id && !e.dead)).filter(e => e && CAMP_FORM.some(([x, y]) => e.x === x && e.y === y));
  const gap = 520, ms = window.ACT_FAST ? 0 : 1;
  if (bai) say(bai, '「點卯！」');
  line.forEach((e, i) => { setTimeout(() => { if (bai) say(bai, `「${eName(e)}！」`); }, (i + 1) * gap * ms); setTimeout(() => say(e, '「到！」'), ((i + 1) * gap + 260) * ms); });
  const tPlayer = (line.length + 1) * gap;
  setTimeout(() => { if (bai) say(bai, `「${P.name}！」`); }, tPlayer * ms);
  actRing(30, '點卯', () => {
    say(P, '「到！」'); passTime(30, { safe: 1 }); if (S.over) return;
    X.roll[md] = 1; X.circ = 0; log(`${baiName()}唱到你的名字，你挺胸喊了一聲「到！」。點卯了。${X.turned[md] ? '' : '今天還要交一件軍令。'}`, 'good'); wjmRoll(); UI.refresh();
  });
  if (ACT && !window.ACT_FAST) ACT.dur = tPlayer + 500;
}
// 走到格子上（dun.js mapStepped）、原地等（空白鍵）都看一下：點卯、守夜的望樓、回營
function milStepped() {
  if (!S || S.over || S.arrest || ACT || PANEL || mapId() !== 'guandao') return;
  const X = milS();
  if (dawnIn() && X.awol !== null && inCamp(P.x, P.y)) return milReturn();
  if (P.x === CAMP_SLOT[0] && P.y === CAMP_SLOT[1] && rollWhy()) return milRoll();
  const o = X.ord; if (o && o.op === 'night' && !o.done && !o.fight) { const t = CAMP_TOWERS[o.post]; if (P.x === t[2] && P.y === t[1]) return nightWatch(o); }
}
{ const ms0 = mapStepped; mapStepped = function () { ms0(); milStepped(); }; }
{ const w0 = waitTurn; waitTurn = function () { w0(); milStepped(); }; }

/* ---------- 軍令 ---------- */
const ordWhy = (op) => { const X = milS(); return X.rank < 0 ? '先到渡陰關募兵處找韓百夫長報名' : X.ban ? '逃兵不派軍令' : X.ord ? '手上還有一件軍令' : op === 'clear' && X.rank < 1 ? '兵卒以上才派' : X.awol !== null ? '擅離中' : ''; };
function ordTake(op) {
  const X = milS(), w = ordWhy(op); if (w) return log(w + '。', 'bad');
  const o = X.ord = { op, day: mDay() };
  if (op === 'patrol') o.flags = [0, 0, 0];
  if (op === 'night') { o.post = ri(0, CAMP_TOWERS.length - 1); o.seg = 0; o.amb = rnd() < MIL.NIGHT.p ? ri(1, 3) : 0; }
  if (op === 'tag') o.at = ri(0, FALLEN_PTS.length - 1);
  if (op === 'clear') o.to = pick(MIL_CLEAR);   // 舊版 TARGETS.clear：古窯或祭窟擲一個
  if (op === 'convoy') { o.wp = 0; o.rob = rnd() < MIL.ROB_P * (X.patrolled === day() ? MIL.PATROL_RISK : 1); cartSpawn(); }
  log(`接下軍令：${MIL_OPS[op][0]}。${ordNote(o)}`, 'good'); milMapSync(); UI.refresh();
}
function ordNote(o) {
  if (o.op === 'patrol') return `巡點：${PATROL_PTS.map(([x, y], i) => `${regionName(x, y).replace(/^官道西段・/, '')}${o.flags[i] ? '（巡過）' : ''}`).join('、')}。`;
  if (o.op === 'night') return `守${['西北', '東北', '西南', '東南'][o.post]}望樓（站上哨兵旁邊那一格）。${o.seg ? `守了 ${o.seg}／${MIL.NIGHT.hours} 小時。` : ''}`;
  if (o.op === 'tag') { const [x, y] = FALLEN_PTS[o.at]; return o.got ? '軍牌拿到了，回軍令牌交。' : `他倒在${regionName(x, y).replace(/^官道西段・/, '')}一帶（${y > 40 ? '官道以南' : '官道以北'}）。`; }
  if (o.op === 'convoy') return '騾車在轅門內等你，跟著它往西南送到關倉後門。';
  if (o.op === 'clear') { const n = CLEAR_N[o.to] || '地城'; return o.ok ? `${n}清了一層，回營交差。` : `到${n}清一層（打掉一群）。`; }
  return '';
}
const ordReady = (o) => !!o && (o.op === 'patrol' ? o.flags.every(Boolean) : o.op === 'night' ? !!o.done : o.op === 'tag' ? countItem('mil_tag') > 0 : o.op === 'clear' ? !!o.ok : false);
function ordHandIn() {
  const X = milS(), o = X.ord; if (!ordReady(o)) return log('這件軍令還沒辦完。', 'bad');
  if (o.op === 'tag') takeItems('mil_tag', countItem('mil_tag'));
  ordDone(o.op);
}
function ordDone(op) {
  const X = milS(), md = mDay(); X.ord = null; X.orders++; if (!X.svc || milF() === 'dawn') X.turned[md] = 1;   // 別軍的兵做破曉的軍令不算當值
  if (op === 'patrol') X.patrolled = day();
  milLed(`${MIL_OPS[op][0]}・交差`);
  log(`軍令交差：${MIL_OPS[op][0]}。${isDuty(md) ? (X.roll[md] ? '今天的當值辦完了。' : '今天還沒點卯。') : ''}`, 'good');
  facRep('dawn', MIL.OP_REP[op], MIL_OPS[op][0]); milMapSync(); UI.refresh();
}
function ordDrop() { const X = milS(), o = X.ord; if (!o) return; if (o.op === 'tag') takeItems('mil_tag', countItem('mil_tag')); X.ord = null; cartGone(); milMapSync(); log('把軍令繳了回去。', 'bad'); if (o.opened && typeof kaEmbAudit === 'function') kaEmbAudit(0); UI.refresh(); }
function ordTick(o) {
  if (o.op === 'night' && o.fight && !o.done && !S.ents.some(e => e._mil && !e.dead)) { o.done = 1; o.fight = 0; log('摸營的賊打退了。這一夜守得算數，回軍令牌交差。', 'good'); }
  if (o.op === 'night' && !o.done && !o.seg && mDay() > o.day + 1) { milS().ord = null; log('守夜的軍令過了時候，作廢了。', 'bad'); }
  if (o.op === 'convoy' && o.opened && mDay() > o.day + 1) { milS().ord = null; log('押軍需的期限過了，關倉沒收到貨。', 'bad'); if (typeof kaEmbAudit === 'function') kaEmbAudit(0); }   // V2-KA 拆了箱交不了差：到期查帳
}
// 巡點的小旗：撞上去換旗（跑條）
Object.assign(ODEF[O.PFLAG], {
  use(x, y) {
    const o = S.mil && S.mil.ord, i = PATROL_PTS.findIndex(p => p[0] === x && p[1] === y);
    if (!o || o.op !== 'patrol' || i < 0) return UI.info('巡點', '插在路邊的竹竿。');
    if (o.flags[i]) return UI.info('巡點', '這一處巡過了，紅旗插著。');
    actRing(10, '換旗', () => { if (!passTime(10)) return; o.flags[i] = 1; milMapSync(); log(`拔掉褪色的白旗，插上破曉的紅旗。${o.flags.every(Boolean) ? '三處都巡過了，回軍令牌交差。' : `還有 ${o.flags.filter(f => !f).length} 處。`}`, 'good'); });
  },
  hint(k, x, y) { const o = S.mil && S.mil.ord, i = PATROL_PTS.findIndex(p => p[0] === x && p[1] === y), done = o && o.flags && o.flags[i]; return { how: '撞上去', act: done ? '看' : '換旗', t: done ? '' : '10 分鐘', st: done ? '巡過了' : '', off: !!done }; }
});
// 倒下的兵：找一個時辰，取下軍牌
Object.assign(ODEF[O.MFALLEN], {
  use() {
    const o = S.mil && S.mil.ord; if (!o || o.op !== 'tag') return UI.info('倒下的兵', '一個穿破曉軍服的兵，臉朝天倒著。');
    actRing(MIL.TAG_H * 60, '找軍牌', () => { if (!passTime(MIL.TAG_H * 60)) return; o.got = 1; addItem('mil_tag', 1); milMapSync(); log('翻找了 1 小時，在他甲片底下摸到一面軍牌。你替他合上眼。', 'good'); });
  },
  hint() { return { how: '撞上去', act: '找軍牌', t: '1 小時', st: '', off: false }; }
});
// 守夜：站上指定的望樓，一個時辰一段跑條，四段；預先擲好哪一段之後有人摸上來
function nightWatch(o) {
  const h = hour(); if (!(h >= 19 || h < 2) && !o.seg) return log('天黑才守夜（19:00 到 02:00 之間上樓）。', 'bad');
  const seg = () => actRing(60, `守夜 ${o.seg + 1}/${MIL.NIGHT.hours}`, () => {
    passTime(60, { safe: 1 }); if (S.over) return; o.seg++;
    if (o.amb && o.seg === o.amb) return nightAmbush(o);
    if (o.seg >= MIL.NIGHT.hours) { o.done = 1; log('4 小時守滿了，天邊沒動靜。回軍令牌交差。', 'good'); return; }
    if (P.x === CAMP_TOWERS[o.post][2] && P.y === CAMP_TOWERS[o.post][1]) setTimeout(seg, window.ACT_FAST ? 0 : 120);
  });
  if (!o.seg) log('你上了望樓，接過哨兵手裡的燈。', 'sys');
  seg();
}
function nightAmbush(o) {
  o.fight = 1;
  const cand = [];
  for (let y = CAMP_RECT[1] + 1; y < CAMP_RECT[3]; y++) for (let x = CAMP_RECT[0] + 1; x < CAMP_RECT[2]; x++) {
    const nearWall = x === CAMP_RECT[0] + 1 || x === CAMP_RECT[2] - 1 || y === CAMP_RECT[1] + 1 || y === CAMP_RECT[3] - 1, d = Math.abs(x - P.x) + Math.abs(y - P.y);
    if (nearWall && d >= 4 && d <= 8 && passable(x, y) && !entAt(x, y)) cand.push([x, y]);
  }
  cand.sort((a, b) => h2(a[0], a[1], S.t) - h2(b[0], b[1], S.t));
  for (const [x, y] of cand.slice(0, 2)) { const e = spawnFoe(MIL.NIGHT.foe, x, y); e._mil = 1; e.aw = 1; e.seen = S.t; e.hx = x; e.hy = y; UI.emote(e, '！'); }
  UI.stopAuto(); edgeFlash('rgba(200,40,30,.5)');
  log('木柵那頭一陣窸窣——兩條黑影翻了進來，摸著黑朝望樓過來！', 'bad');
}
// 清窟（兵卒起）：在指定的地城裡打掉一群（同一群的怪都倒了）就算清了一層（舊版 mil.js after：地城打掉一群）；舊存檔沒有 to，哪個地城都算
const MIL_CLEAR = ['guyao', 'jiku'], CLEAR_N = { guyao: '亂葬古窯', jiku: '沉淵祭窟' };
KILL_HOOKS.push((e) => {
  const o = S.mil && S.mil.ord; if (!o || o.op !== 'clear' || o.ok || !e.dun || (o.to && !mapId().startsWith(o.to))) return;
  if (!S.ents.some(x => x !== e && x.k === 'mon' && x.dun && x.grp === e.grp && !x.dead)) { o.ok = 1; log(`${CLEAR_N[o.to] || '這裡'}清了一層，回營交差。`, 'good'); }
});

/* ---------- 押軍需：騾車（人物）跟著你走，從轅門到渡陰關關倉後巷 ---------- */
const CART_WP = [[74, 28], [61, 29], [61, 38], [44, 39], [33, 39], [33, 56], [21, 57]];
DEF.px_cart = { id: 'px_cart', n: '軍需騾車', role: '押軍需', job: 'drifter', temper: 'quiet', lvl: 4, per: 1, map: 'guandao', look: { head: 'short', hair: '#333', body: 'tunic', cloth: MIL_RED, skin: 1 }, pos: [75, 24], sched: [[0, 75, 24, 0]], lines: ['（騾子打了個響鼻。）'] };
AFF_GIFT.px_cart = ['bread', 1];
function cartSpawn() { if (mapId() !== 'guandao') return; cartGone(); const e = mkNpc(DEF.px_cart); placeNear(e, 75, 24); e.fx = -1; S.ents.push(e); }
function cartGone() { if (!S.ents) return; for (let i = S.ents.length - 1; i >= 0; i--) if (S.ents[i].def === 'px_cart') S.ents.splice(i, 1); }
function cartTurn(e) {
  const o = S.mil && S.mil.ord; if (!o || o.op !== 'convoy') { cartGone(); return; }
  if (P._away || mdist(e, P) > 5) { if (rnd() < .05) UI.emote(e, '…'); return; }   // 你不在旁邊就停下來等
  if (S.ents.some(x => x.k === 'mon' && !x.dead && x.aw && mdist(x, e) <= 7)) return;   // 有人劫道：騾子縮著不走
  const w = CART_WP[o.wp];
  if ((e.x === w[0] && e.y === w[1]) || ((P.x === w[0] && P.y === w[1] || entAt(w[0], w[1])) && Math.abs(e.x - w[0]) + Math.abs(e.y - w[1]) <= 1)) {   // 你（或鎮民）正好站在路標那一格：走到旁邊就算到，不然會卡死
    if (++o.wp >= CART_WP.length) { cartGone(); log('關倉後門開了，兩個倉兵卸下木箱與糧袋，在單子上蓋了印。', 'good'); ordDone('convoy'); return; }
    return;
  }
  const x0 = e.x; if (!stepTo(e, w[0], w[1])) { if ((e._stuck = (e._stuck || 0) + 1) > 6) { placeNear(e, w[0], w[1]); e._stuck = 0; } } else e._stuck = 0;
  if (e.x !== x0) e.fx = e.x > x0 ? 1 : -1;
  if (o.rob && !o.robbed && e.x <= 50 && e.y >= 37 && e.y <= 41) cartRob(e, o);
}
function cartRob(e, o) {
  o.robbed = 1; let n = 0;
  for (const [dx, dy] of [[-5, -2], [-6, 2], [-4, -3], [-5, 3], [-7, 0]]) {
    if (n >= 2) break; const x = e.x + dx, y = e.y + dy;
    if (!passable(x, y) || entAt(x, y) || inTown(x, y)) continue;
    const b = spawnFoe('bandit', x, y); b.aw = 1; b.seen = S.t; b.hx = x; b.hy = y; b._mil = 1; UI.emote(b, '「留下車，饒你不死！」'); n++;
  }
  UI.stopAuto(); log('路邊的亂石後頭跳出兩個劫道的，攔住了騾車！', 'bad');
}
{ const nt0 = npcTurn; npcTurn = function (e) { if (e.def === 'px_cart') return cartTurn(e); if (e._line) return allyTurn(e); return nt0(e); }; }
// 怪貼著同袍、又不貼著你：有機會先咬同袍（守線）
{ const mt0 = monTurn; monTurn = function (e) {
  if (e.aw && !e.dun && mdist(e, P) > 1) { const a = S.ents.find(o => o._line && !o.dead && mdist(o, e) === 1); if (a && rnd() < .6) { attack(e, a); return; } }
  return mt0(e);
}; }

/* ---------- 守線：獸潮起時在役的兵被召集，到渡陰關關前的拒馬線；三波，兩波之間醫兵包紮、可以請退 ---------- */
const LINE_AT = [42, 39], LINE_AREA = [39, 36, 46, 42];
const inLine = (x, y) => mapId() === 'guandao' && x >= LINE_AREA[0] && x <= LINE_AREA[2] && y >= LINE_AREA[1] && y <= LINE_AREA[3];
const LINE_LOOK = (skin) => ({ head: 'helmet', hair: '#333', body: 'armor', cloth: MIL_RED, skin });
for (let i = 1; i <= 3; i++) DEF['px_l' + i] = { id: 'px_l' + i, n: NPC_GEN.nameOf('px_l' + i, 'soldier', 'm'), role: '破曉同袍', job: 'soldier', temper: 'hot', lvl: 8, per: 5, map: 'guandao', brave: 1, look: LINE_LOOK(i), pos: [41, 36 + i], sched: [[0, 41, 36 + i, 0]], lines: ['「穩住！別讓牠們過拒馬！」', '「左邊！左邊又來一隻！」'] };
DEF.px_lmed = { id: 'px_lmed', n: NPC_GEN.nameOf('px_lmed', 'soldier', 'f'), role: '破曉醫兵', job: 'soldier', temper: 'mild', lvl: 4, per: 4, map: 'guandao', look: { head: 'bun', hair: '#3a3028', skin: 1, body: 'robe', cloth: '#d8ccb0', trim: '#a8482a' }, pos: [40, 39], sched: [[0, 40, 39, 0]], lines: ['「手伸過來，我替你纏上。」'] };
for (const id of ['px_l1', 'px_l2', 'px_l3', 'px_lmed']) AFF_GIFT[id] = ['pot_hp', 1];
function lineTick() {
  const X = milS(), on = typeof tideOn === 'function' && tideOn();
  if (on && dawnIn() && X.awol === null && !onLeave() && X.lineFor !== S.tide.start) {
    X.lineFor = S.tide.start; X.line = { st: 'call', wave: 0, ret: 0 };
    facBanner('嗚——號角！獸潮來了：在役的兵到渡陰關關前的拒馬線報到'); edgeFlash('rgba(200,120,40,.45)');
    log('營裡的號角一聲接一聲。獸潮壓過來了，破曉召集在役的兵：到渡陰關東門外、關前的拒馬線守線。', 'bad');
  }
  const L = X.line; if (!L) return;
  if (L.st === 'rep') { if (!HEAD && !PANEL && !ACT) lineReport(L.g, L.ret, 0); return; }   // 報功的選單收掉了：照實報
  if (L.st === 'call') {
    if (!on) { X.line = null; missDuty('守線沒到'); return; }
    if (inLine(P.x, P.y) && !P._away) lineStart(L);
    return;
  }
  if (L.st === 'on') {
    if (mapId() !== 'guandao' || mdist(P, { x: LINE_AT[0], y: LINE_AT[1] }) > 16) return lineEnd(L.wave - 2, 1);   // 跑了：算請退
    if (!S.ents.some(e => e._lf && !e.dead)) { if (L.wave >= 3) return lineEnd(3, 0); lineMid(L); }
  }
}
function lineSpawnWave(L) {
  MIL.LINE.waves[L.wave - 1].forEach((m, i) => { const y = 38 + (i % 3), x = 50 + (i >> 1); const e = spawnFoe(m, x, y); e.aw = 1; e.seen = S.t; e.hx = LINE_AT[0] + 3; e.hy = y; e._lf = 1; UI.emote(e, '!'); });
  facBanner(`守線・第 ${L.wave} 波`); log(`第 ${L.wave} 波：${MIL.LINE.waves[L.wave - 1].map(m => FOE[m].name).join('、')}從官道東邊撲過來了！`, 'bad');
}
function lineStart(L) {
  L.st = 'on'; L.wave = 1; UI.stopAuto();
  for (let i = 1; i <= 3; i++) { if (S.ents.some(e => e.def === 'px_l' + i && !e.dead)) continue; const e = mkNpc(DEF['px_l' + i]); e._line = 1; placeNear(e, 41, 36 + i); S.ents.push(e); say(e, i === 1 ? '「來了個幫手！上拒馬！」' : '「到！」'); }
  log('你擠進拒馬線，左右是破曉的同袍。伍長點了你的名：「三波。撐住了有賞。」', 'sys');
  lineSpawnWave(L);
}
function lineMid(L) {
  L.st = 'mid';
  let m = S.ents.find(e => e.def === 'px_lmed' && !e.dead);
  if (!m) { m = mkNpc(DEF.px_lmed); m._line = 0; placeNear(m, P.x - 1, P.y); S.ents.push(m); }
  P.hp = maxHp(); if (typeof woundClear === 'function') woundClear(); UI.float(P.x, P.y, '包紮', '#8fd07f');
  log(`第 ${L.wave} 波守住了。獸群退了一陣，醫兵上來替你包紮（生命回滿）。繼續守，或請退。`, 'good');
  lineHead(m);
}
function lineHead(m) {
  const L = milS().line; if (!L || L.st !== 'mid') return;
  headOpen({ kind: 'ent', e: m, line: `「下一波：${MIL.LINE.waves[L.wave].map(x => FOE[x].name).join('、')}。還撐得住嗎？」`,
    rows() { return [[{ act: 'l_go', label: '繼續守', extra: `第 ${L.wave + 1} 波` }, { act: 'l_out', label: '請退', extra: `評等降一級（${MIL.GRADE[Math.max(0, L.wave - 1)]}）` }]]; },
    on: { l_go() { headClose(); lineGo(); }, l_out() { headClose(); lineEnd(L.wave - 1, 1); } } });
}
function lineGo() { const L = milS().line; if (!L || L.st !== 'mid') return; L.wave++; L.st = 'on'; const m = S.ents.find(e => e.def === 'px_lmed'); if (m) S.ents.splice(S.ents.indexOf(m), 1); lineSpawnWave(L); }
function lineEnd(g, ret) {
  const X = milS(); g = clamp(g, 0, 3); X.line = { st: 'done' };
  for (let i = S.ents.length - 1; i >= 0; i--) { const e = S.ents[i]; if (e._line || e.def === 'px_lmed' || (e._lf && !e.dead && ret)) S.ents.splice(i, 1); }
  const md = mDay(); X.roll[md] = X.turned[md] = 1; X.ldef = MIL.LINE.def[g];   // 守方判定的加成（舊版 LINE.reward.def）照實際打的評等
  if (g === 3) { X.top++; X.tide3++; if (typeof fameSrc === 'function') fameSrc('hold_tide'); return lineReport(3, ret, 0); }
  // V2-KA 謊報軍功：沒拿到上評時，伍長拿著功牌問你怎麼報（走開就照實報）
  X.line = { st: 'rep', g, ret }; UI.stopAuto(); unsay();
  headOpen({ kind: 'obj', at: [P.x, P.y], title: '報功', text: `這一仗打下來是${MIL.GRADE[g]}。伍長捏著功牌等你開口。`,
    opts: [{ label: `照實報・${MIL.GRADE[g]}・聲望 +${MIL.LINE.reward[g][0]}${MIL.LINE.reward[g][1] ? `・賞銀 ${MIL.LINE.reward[g][1]} 兩` : ''}`, fn: () => lineReport(g, ret, 0) },
      { label: `報成上評・聲望 +${MIL.LINE.reward[3][0]}・不給賞銀・期滿對帳多兩成會被查`, cls: 'crime', fn: () => lineReport(g, ret, 1) }] });
}
// 報功：lie＝報成上評（聲望照上評、不給賞銀、記一次謊報）
function lineReport(g, ret, lie) {
  const X = milS(); if (X.line && X.line.st === 'rep') X.line = { st: 'done' };
  const [rep] = MIL.LINE.reward[lie ? 3 : g], silver = lie ? 0 : MIL.LINE.reward[g][1];
  if (lie) X.lies++;
  milLed(`守線・${lie ? `報上評（實為${MIL.GRADE[g]}）` : MIL.GRADE[g]}`, lie ? 'lie' : '');
  if (silver) P.gold += silver; if (rep) facRep('dawn', rep, '守線');
  log(`守線${ret ? '（請退）' : ''}：${MIL.GRADE[lie ? 3 : g]}${lie ? '（謊報）' : ''}${silver ? `，賞銀 ${silver} 兩` : ''}。`, lie ? 'crime' : g >= 2 ? 'good' : 'sys'); facBanner(`守線結束・${MIL.GRADE[lie ? 3 : g]}`);
  UI.refresh();
}
function allyTurn(e) {
  if (P._away) return;
  let best = null, bd = 99; for (const o of S.ents) { if (o.dead || !o._lf) continue; const d = mdist(o, e); if (d < bd) { bd = d; best = o; } }
  if (best && bd <= 9) { if (bd === 1) attack(e, best); else stepTo(e, best.x, best.y); return; }
  const d = DEF[e.def]; if (e.x !== d.pos[0] || e.y !== d.pos[1]) stepTo(e, d.pos[0], d.pos[1]);
}

/* ---------- 物件 ---------- */
Object.assign(ODEF[O.DUMMY], { use(x, y) { milDrill(x, y); }, hint() { const top = profLv(weaponType()) >= MIL.DRILL.cap; return { how: '撞上去', act: '操練', t: `${MIL.DRILL.h} 小時・${MIL.DRILL.cost} 兩`, st: top ? `練到 ${MIL.DRILL.cap} 就練不出什麼了` : P.gold < MIL.DRILL.cost ? '銀兩不夠' : '', off: top || P.gold < MIL.DRILL.cost }; } });
Object.assign(ODEF[O.CAULDRON], { use() { milMeal(); }, hint() { return { how: '撞上去', act: '排隊打飯', t: '半小時', st: !dawnIn() ? '在役的兵才有' : !mealOpen() ? '08:00、18:00 開飯' : '', off: !dawnIn() || !mealOpen() }; } });
Object.assign(ODEF[O.ORDERS], { use() { milBoard(); }, hint() { return { how: '撞上去', act: '看軍令', t: '', st: '', off: false }; } });
Object.assign(ODEF[O.MSTOVE], { use() { UI.info('藥爐', `泥爐上的藥罐咕嘟咕嘟地響。${DEF.np_wen.n}說這一罐是給傷兵的，別碰。`); }, hint() { return { how: '撞上去', act: '看', t: '', st: '', off: false }; } });
Object.assign(ODEF[O.FLAGPOLE], { use() { const w = SHL_TIME.windAt(S.t); UI.info('旭日旗', `赭紅底上半個金色的日頭。${w.level ? `旗往${{ E: '東', W: '西', N: '北', S: '南' }[w.dir]}邊扯，風${['', '不大', '正緊', '很猛'][w.level]}。` : '沒有風，旗垂著。'}`); }, hint() { return { how: '撞上去', act: '看旗', t: '', st: '', off: false }; } });
Object.assign(ODEF[O.DAIS], {});
for (const id of [O.TARGET, O.ARMOR, O.SACKS, O.CLOTH, O.WOODPILE, O.BARS, O.MGATE]) Object.assign(ODEF[id], { use() { UI.info(ODEF[id].n, ODEF[id].t); }, hint() { return { how: '撞上去', act: '看', t: '', st: '', off: false }; } });
