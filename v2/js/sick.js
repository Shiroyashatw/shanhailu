'use strict';
/* V2-U 傷病與看診。資料讀舊版 js/sick_data.js（SHL_SICK_DATA：五種病與咒傷、條件、抵抗、病程、看診、生吃表、字串），
 * 算法照舊版 js/sick.js 精簡重寫：
 *   影響：sickFx() 合併身上每個病的輕重症影響，char.js（生命上限、疲累、飽食、回血、腳程、命中）與 game.js（吃東西）各讀一欄；
 *         掉血、寒意 +1、疲累上限在這裡的 sickTick（tickPlayer 每步）處理。
 *   得病：凍（寒意 ≥30 累積 4 小時）、淋雨雪 3 小時（每天最多擲一次）、生吃、喝生水、戰後低血 12 小時沒處理、sickCatch（地城陷阱、咒的反噬）。
 *   好：對症的藥（SICK_MED 對照表）、藥鋪看診、每天 06:00 睡過一晚的自癒與輕轉重。
 * 存檔欄位 P.sick = { cur: { 病: { sev, day, how } }, imm: { 病: 到第幾日不會再得 }, acc: { cold, wet }, om: { 病: 已給過預兆 },
 *   wetDay, wound: null | { until, om }, fh: 這場打鬥開始時的生命（沒在打是 null）, slept: { k: 'bed'|'camp', t } }
 * shortcut: 熱症重症的昏倒、腹疾重症的不能趕路、瘴病重症的每日侵蝕、風寒重症的戰鬥速度、寒流加倍、懸壺社半價與「看得出快要得病」不做（第二版沒有對應的系統）。 */
const SKD = SHL_SICK_DATA, SKL = SKD.LIST, SKC = SKD.COND, SKS = SKD.STR;
const SICK_IDS = ['fenghan', 'fuji', 'zhang', 'nong', 're', 'zhoushang'];   // 時疫（yi）不做
// 舊資料的影響文字裡，第二版略過的那一段拿掉
const SICK_TXT = { fuji: { severe: '每小時掉 1 點生命' }, zhang: { severe: '生命上限 −20%' }, re: { severe: '' } };
// 藥與病的對照（第二版成品沒有強度，照 V2-R 收斂後的名藥定一檔：0 弱、1 中、2 強；舊版的判法是主性、副性與點數，見回報）
const SICK_MED = {
  soup_qh: { fenghan: 1 }, r_ck_ginger: { fenghan: 0 },
  antidote: { fuji: 1 }, pill_zhang: { fuji: 1, zhang: 1 }, pill_wen: { re: 1, fuji: 0, zhang: 0 },
  pot_hp: { nong: 1 }, dan_hc: { nong: 2 }, cf_hp: { nong: 0 }
};
const SICK_WOUND_MED = ['pot_hp', 'pot_zx', 'dan_hc', 'cf_hp'];   // 帶止血或生肌：把戰後的傷口處理掉
const SICK_RAW = Object.fromEntries(Object.entries(SKD.RAW).filter(([k, R]) => ITEMS[k] && !R.taste));   // 來路不明的蕈（嚐一口）第二版不做
const sickTx = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v[k] !== undefined ? v[k] : m));

function sickFix() { if (P && !(P.sick && P.sick.cur)) P.sick = Object.assign({ cur: {}, imm: {}, acc: {}, om: {}, wetDay: 0, wound: null, fh: null, slept: null }, P.sick); }
const sickList = () => P && P.sick ? SICK_IDS.filter(id => P.sick.cur[id]).map(id => Object.assign({ id }, P.sick.cur[id])) : [];
function sickHas(id) { return !!(P && P.sick && P.sick.cur[id]); }
const sickName = (id) => SKL[id].short || SKL[id].name;
const sickFxText = (id, sev) => { const s = (SICK_TXT[id] || {}).severe ?? SKL[id].severeTxt; return SKL[id].lightTxt + (sev === 'severe' && s ? '；' + s : ''); };
// 測試可以換掉這支擲骰
function sickRoll() { return rnd(); }

/* ---------- 影響：重症＝輕症的全部再加重症的 ---------- */
function sickFx() {
  const f = { fatMult: 1, foodMult: 1, coldAdd: 0, maxHp: 0, pace: 1, eat: 1, drain: 0, noRegen: false, fatCap: 0, hit: 0 };
  for (const c of sickList()) {
    const x = Object.assign({}, SKL[c.id].light, c.sev === 'severe' ? SKL[c.id].severe : {});
    if (x.fatMult) f.fatMult *= x.fatMult; if (x.foodMult) f.foodMult *= x.foodMult; if (x.pace) f.pace *= x.pace;
    if (x.eat) f.eat = Math.min(f.eat, x.eat); if (x.noRegen) f.noRegen = true; if (x.fatCap) f.fatCap = Math.max(f.fatCap, x.fatCap);
    f.coldAdd += x.coldAdd || 0; f.maxHp += x.maxHp || 0; f.drain += x.drain || 0; f.hit += x.hit || 0;
  }
  return f;
}
const sickHp = (v) => { const m = sickFx().maxHp; return m ? Math.max(10, Math.round(v * (1 + m))) : v; };

/* ---------- 抵抗（舊版 1.2；懸壺社不做） ---------- */
function sickChance(id, base) {
  const R = SKD.RESIST; let p = base;
  p -= Math.max(0, attrVal('ti') - 10) * R.tiPer;
  if (P.sat >= R.fedAt && P.fat < R.tiredAt) p += R.fedOk;
  if (P.sat < R.hungryAt || P.fat >= R.exhaustAt) p += R.hungry;
  if (SKL[id].camp && perk('ying', R.campLv)) p += R.camp;
  if (sickList().some(c => c.id !== id)) p += R.other;
  return clamp(p, R.min, R.max);
}

/* ---------- 得、加重、好 ---------- */
// 預兆後面接一句怎麼擋；得了病接一句怎麼治（藥名照 SICK_MED、看診照藥鋪的價）
const SICK_DO = { fenghan: '回鎮進屋或在營火邊暖一暖、躲雨，就擋得掉。', fuji: '別再吃生的、喝生水。', zhang: '離開瘴氣重的地方。', nong: '喝金創藥水處理傷口，或去回春藥鋪讓大夫清。', re: '找陰涼的地方歇著。' };
const sickHow = (id) => { const m = sickMedsFor(id); return `怎麼治：${m.length ? m.join('、') + '，或' : ''}去回春藥鋪看診（${SKD.DIAG.light} 兩起）；吃飽睡一晚客棧也可能自己好。`; };
function sickOmen(id) { const x = P.sick; if (x.om[id]) return; x.om[id] = true;
  if (id === 'nong' && x.wound && P.hp >= maxHp() * 0.9) return log('先前那道傷口還沒收乾淨，邊上有點紅，還沒化膿。喝瓶金創藥水，或去回春藥鋪讓大夫清一清就好。');   // 人好好的：照實講，不嚇人
  if (SKL[id].omen) log(SKL[id].omen + (SICK_DO[id] || ''), 'bad');
}
function sickGive(id, how) {
  sickFix(); const x = P.sick, c = x.cur[id];
  if (c) { if (c.sev !== 'severe') sickWorse(id); return; }
  sickOmen(id); x.om[id] = false;   // 得病之前一定先有一句預兆
  x.cur[id] = { sev: 'light', day: day(), how };
  log(sickTx(SKS.onset, { name: SKL[id].name, sev: SKS.sev.light, fx: sickFxText(id, 'light') }) + '。' + sickHow(id), 'bad');
  P.hp = Math.min(P.hp, maxHp());
}
function sickWorse(id) {
  const c = P.sick.cur[id]; c.sev = 'severe'; P.sick.worse = Object.assign(P.sick.worse || {}, { [id]: day() });
  log(sickTx(SKS.worse, { name: SKL[id].name, fx: sickFxText(id, 'severe') }), 'bad'); P.hp = Math.min(P.hp, maxHp());
}
// 擲一次得病（p ≥ 1 一定得、不看抵抗與剛好過）。已經有這個病：輕症才會加重，得病當天與同一天不會重複加重。回傳有沒有得（或加重）
function sickCatch(id, p, how) {
  if (!P || S.over || !SKL[id]) return false;
  sickFix(); const x = P.sick, d = day(), c = x.cur[id];
  if (p >= 1) { sickGive(id, how || 'trap'); return true; }
  if (!c && (x.imm[id] || 0) >= d) return false;
  if (c && (c.sev === 'severe' || c.day === d || (x.worse || {})[id] === d)) return false;
  if (!(sickRoll() < sickChance(id, p))) return false;
  if (c) sickWorse(id); else sickGive(id, how || 'trap');
  return true;
}
function sickCure(id) { if (!sickHas(id)) return false; delete P.sick.cur[id]; P.sick.imm[id] = day() + SKD.COURSE.immune; return true; }

/* ---------- 每步（tickPlayer） ---------- */
function sickAcc(key, id, lim, base, how) {
  const x = P.sick; x.acc[key] = (x.acc[key] || 0) + STEP_H;
  if (x.acc[key] >= lim * SKC.omenAt && !(x.cur[id] && x.cur[id].sev === 'severe') && !(x.imm[id] >= day())) sickOmen(id);
  if (x.acc[key] < lim - 1e-6) return false;   // 每步 1/30 小時，加總有浮點誤差
  x.acc[key] = 0; if (!sickCatch(id, base, how)) x.om[id] = false;
  return true;
}
function sickTick(o) {
  if (!P || S.over) return;
  sickFix(); const x = P.sick, fx = sickFx(), out = exposure() === 'outdoor' && campCold() === null;
  // 影響：重症掉血、受寒的病在野外寒意多 +1／時、瘴病疲累到 85 就算力竭
  if (fx.drain) { P.hp -= fx.drain * STEP_H; if (P.hp <= 0) { if (o.sleep) P.hp = 1; else return playerDie(SKS.causeSick); } }   // 睡床時最少留 1（同舊版）
  if (fx.coldAdd && out && !coldMild()) P.cold = clamp((P.cold || 0) + fx.coldAdd * STEP_H, 0, 100);
  if (fx.fatCap && P.fat >= 100 - fx.fatCap) P.fat = 100;   // shortcut: 舊版是疲累封頂 85 且在 85 力竭；第二版的力竭寫死在 100，直接推到 100
  // 風寒：寒意在發冷以上累積 4 小時；野外淋雨雪 3 小時（每天最多擲一次）
  if ((P.cold || 0) >= SKC.coldStage) sickAcc('cold', 'fenghan', SKC.coldH, SKL.fenghan.base, 'cold'); else x.acc.cold = 0;
  if (out && !sheltered() && SKC.wetWx.includes(SHL_TIME.weatherHere(S.t)) && x.wetDay !== day()) { if (sickAcc('wet', 'fenghan', SKC.wetH, SKC.wetP, 'wet')) x.wetDay = day(); } else x.acc.wet = 0;
  // 戰後的傷口：這場打鬥掉過血、打完生命低於四成，就記一筆，12 小時內沒處理擲化膿
  const fight = dangerNear();
  if (fight && x.fh === null) x.fh = P.hp;
  else if (!fight && x.fh !== null) { if (P.hp < x.fh) woundMark(); x.fh = null; }
  if (x.wound) {
    if (S.t >= x.wound.until - SKC.woundH * 60 * (1 - SKC.omenAt)) sickOmen('nong');
    if (S.t >= x.wound.until) { x.wound = null; if (!sickCatch('nong', SKL.nong.base, 'wound')) x.om.nong = false; }
  }
  // 睡覺：記下睡在哪裡；每天 06:00 擲病程
  if (o.sleep) x.slept = { k: 'bed', t: S.t }; else if (P._camp) x.slept = { k: 'camp', t: S.t };
  if (S.t % 1440 === 360) sickMorning();
}
// 戰後或地城的落石：生命低於四成、還沒有傷口就記一筆
function woundClear() { if (P.sick) { P.sick.wound = null; P.sick.om.nong = false; } }
function woundMark() { sickFix(); if (P.hp < maxHp() * SKC.woundHp && !P.sick.wound) P.sick.wound = { until: S.t + SKC.woundH * 60 }; }

/* ---------- 病程（舊版 1.3）：早上之前 12 小時內睡過，客棧 40%、露宿 15% 自己好（吃飽 +10%）；得病 3 日還沒好每天 20% 轉重；重症睡過一晚可能減輕 ---------- */
function sickMorning() {
  const x = P.sick, CO = SKD.COURSE, d = day(), sl = x.slept && S.t - x.slept.t <= CO.sleepWithin ? x.slept.k : null;
  for (const c of sickList()) {
    let p = c.sev === 'light' ? (sl === 'bed' ? CO.healBed : sl === 'camp' ? CO.healCamp : 0) : (sl === 'bed' ? CO.easeBed : sl === 'camp' ? CO.easeCamp : 0);
    if (p > 0 && P.sat >= CO.fedAt) p += CO.healFed;
    if (c.sev === 'light') {
      if (p > 0 && sickRoll() < p) { sickCure(c.id); log(sickTx(SKS.selfHeal, { name: SKL[c.id].name }), 'good'); }
      else if (d - c.day >= CO.worsenDay && sickRoll() < CO.worsen) sickWorse(c.id);
    } else if (p > 0 && sickRoll() < p) { Object.assign(x.cur[c.id], { sev: 'light', day: d }); log(sickTx(SKS.lighter, { name: SKL[c.id].name }), 'good'); }
  }
  x.slept = null;
}

/* ---------- 吃藥（useItem 吃完之後） ---------- */
function sickMed(id) {
  if (!P.sick) return;
  if (SICK_WOUND_MED.includes(id)) woundClear();
  const m = SICK_MED[id], L0 = sickList(); if (!m || !L0.length) return;
  const name = ITEMS[id].n; let any = false;
  for (const c of L0) {
    const t = m[c.id]; if (t === undefined) continue; any = true;
    const lo = SKL[c.id].cure.min ? SKD.TIERS.indexOf(SKL[c.id].cure.min) : 0;
    if (t >= (c.sev === 'severe' ? Math.max(2, lo) : lo)) { sickCure(c.id); log(sickTx(SKS.medOk, { med: name, name: SKL[c.id].name, res: '好了' }), 'good'); }
    else if (c.sev === 'severe' && t >= Math.max(1, lo)) { P.sick.cur[c.id].sev = 'light'; log(sickTx(SKS.medHalf, { med: name, name: SKL[c.id].name }), 'good'); }
    else log(sickTx(SKS.medWeak, { med: name, name: SKL[c.id].name, need: c.sev === 'severe' ? '強' : SKD.TIERS[lo] }), 'bad');
  }
  if (!any) log(sickTx(SKS.medNo, { med: name }));
}
const sickMedsFor = (id) => Object.keys(SICK_MED).filter(k => SICK_MED[k][id] !== undefined && ITEMS[k]).map(k => ITEMS[k].n);

/* ---------- 生吃、喝生水 ---------- */
// useItem 開頭呼叫：是生的就在這裡吃掉、回 true
function sickRaw(idx) {
  const it = P.inv[idx], R = it && SICK_RAW[it.id]; if (!R) return false;
  if (dangerNear()) { log('戰鬥中沒空生吃東西。', 'bad'); return true; }
  const f = Math.round(R.food * sickFx().eat);
  P.sat = Math.min(100, P.sat + f); log(sickTx(SKS.rawEat, { name: ITEMS[it.id].n, food: f }));
  removeItem(idx, 1); passTime(SKD.RAW_H * 60);
  const p = R.p - (R.camp && perk('ying', SKD.RESIST.campLv) ? R.camp : 0);
  if (p > 0 && !S.over) sickCatch('fuji', p, 'raw:' + it.id);
  return true;
}
// 露宿選單（camp.js）：身邊一格有水、不在鎮上才能喝
function sickWater() { if (!outdoors() || inTown(P.x, P.y)) return false; for (const [dx, dy] of [[0, 0]].concat(DIRS)) if (inb(P.x + dx, P.y + dy) && (GR[K(P.x + dx, P.y + dy)] === G.WATER || wetGround(GR[K(P.x + dx, P.y + dy)]))) return true; return false; }
const sickDrinkOpt = () => sickWater() ? optHTML({ act: 'drink', label: '喝生水', extra: `15 分鐘・疲累 −${-SKD.DRINK.fat}・可能吃壞肚子` }) : '';
function sickDrink() {
  if (!sickWater() || S.over) return;
  if (!passTime(SKD.DRINK.h * 60, { fat: SKD.DRINK.fat / SKD.DRINK.h })) return;
  log(sickTx(SKS.drink, { fat: '−' + -SKD.DRINK.fat })); sickCatch('fuji', SKD.DRINK.p, 'drink'); UI.refresh();
}

/* ---------- 看診（藥鋪；店主在、營業中） ---------- */
const sickFee = () => Math.round(sickList().reduce((a, c) => a + (c.sev === 'severe' ? SKD.DIAG.severe : SKD.DIAG.light), 0) * guildDiag());   // 懸壺社社徒以上半價（guild.js）
const sickDiagNote = () => sickList().length ? sickFee() + ' 兩' : P.sick && P.sick.wound ? '處理傷口・不收錢' : '沒病';
function sickDiag(e) {
  const why = canTrade(e); if (why) return log(why, 'bad');
  sickFix(); const L0 = sickList();
  if (!L0.length) { if (P.sick.wound) { woundClear(); log('大夫替你清了傷口、上了藥：「沒病，傷口別碰水。」', 'good'); } else log(SKS.diagNone); return; }
  const fee = sickFee(); if (P.gold < fee) return log(`銀兩不夠，看診要 ${fee} 兩。`, 'bad');
  P.gold -= fee; S.cash.hy_apoth = shopCash('hy_apoth') + fee; woundClear();
  passTime(SKD.DIAG.h * 60, { fat: 0 });
  L0.forEach(c => sickCure(c.id));
  log(sickTx(SKS.diagLog, { list: L0.map(c => SKL[c.id].name).join('、'), fee }), 'good'); UI.refresh();
}

/* ---------- 畫面 ---------- */
const SICK_C = { light: '#f0a04b', severe: 'var(--danger)' };
function sickTags() {
  return sickList().map(c => `<span class="tag" style="color:${SICK_C[c.sev]}"${tipAt('sick:' + c.id)}>${sickName(c.id)}・${SKS.sevShort[c.sev]}</span>`).join('');
}
// 角色面板：一個病一顆圖示籤（art_sick.js sickIcon），輕重看邊上的點；病名、症狀、怎麼治、還要多久進提示框（stip.js TIPS.sick）。沒病沒傷：一顆「安好」
function sickCharHTML() {
  const L0 = sickList(), w = P.sick && P.sick.wound;
  const chip = (id, k, inner) => `<span class="schip" data-sick="${id}"${chStTip(k)}><img src="${sickIcon(id)}" alt="">${inner}</span>`;
  const chips = L0.map(c => chip(c.id, 'sick:' + c.id, sickDots(c.sev))).concat(w ? [chip('wound', 'wound', sickDots('light'))] : []);
  return `<div class="sec">病況</div><div class="schips">${chips.join('') || chip('well', 'well', '<em>安好</em>')}</div>`;
}
