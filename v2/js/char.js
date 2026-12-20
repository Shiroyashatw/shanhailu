'use strict';
/* 人物模型：素質、熟練度、生命、負重、飽食與疲累、十格裝備、攻防。
   規則照舊版 js/game.js 搬，算式與數字不改；舊版以小時結算的，這裡換成每步（2 分鐘 = 1/30 小時）。 */
const PROF = {}; SHL_DATA.PROFS.forEach(p => PROF[p.id] = p);
const ATTR = {}; SHL_DATA.ATTRS.forEach(a => ATTR[a.id] = a);
const EQ_SLOTS = SHL_DATA.EQ_SLOTS;
const STEP_H = 2 / 60;

/* 開局：七素質 10、熟練度全 0、十格裝備全空 */
function newChar() {
  const attr = {}, attrXp = {}, prof = {}, eq = {};
  for (const a of SHL_DATA.ATTRS) { attr[a.id] = 10; attrXp[a.id] = 0; }
  for (const p of SHL_DATA.PROFS) prof[p.id] = { lv: 0, xp: 0 };
  for (const s of EQ_SLOTS) eq[s] = null;
  return { attr, attrXp, prof, eq, fat: 10, cold: 0 };
}

/* ---------- 素質與熟練度（舊版 attrVal、attrNeed、profLv、profNeed、perk、gainProf） ---------- */
function attrVal(id) { return P.attr[id]; }
function attrNeed(id) { return Math.max(20, 50 + (P.attr[id] - 10) * 12); }
function profLv(id) { return P.prof[id] ? P.prof[id].lv : 0; }
function profNeed(lv) { return 4 + lv * 0.6; }
// 熟練的領悟：對得到本事表（skill.js SK_IX）就問會不會，對不到照舊看等級
function perk(id, th) { const k = SK_IX[id + ':' + th]; return k ? hasSk(k) : profLv(id) >= th; }
function attrUp(id, why) { P.attr[id]++; log(why || `${ATTR[id].name}增長至 ${P.attr[id]}。`, 'good'); }
// base＝這次行為的基礎經驗；dl＝難度（熟練度高出 15 以上開始遞減，高出 40 歸零）
function gainProf(id, base, dl) {
  const D = PROF[id], st = P.prof[id];
  if (!D || st.lv >= 100) return 0;   // 舊資料把 tou 標成未開放，第二版當作已開放，所以不看 locked
  let f = 1;
  if (dl !== undefined) { const over = st.lv - dl; f = over <= 15 ? 1 : over >= 40 ? 0 : 1 - (over - 15) / 25; }
  const xp = base * f * Math.max(0.4, 1 + (attrVal(D.attr) - 10) * 0.03 + (attrVal('wu') - 10) * 0.03);
  if (xp <= 0) return 0;
  st.xp += xp;
  while (st.lv < 100 && st.xp >= profNeed(st.lv)) {
    st.xp -= profNeed(st.lv); st.lv++;
    const pk = skLvUp(id, st.lv);   // 門檻正好這一級的本事自己會了（skill.js learnSk：日誌、橫幅、主素質 +1）
    if (!pk && st.lv % 25 === 0) attrUp(D.attr, `${D.name} ${st.lv}，${ATTR[D.attr].name} +1（${P.attr[D.attr] + 1}）`);
    if (!pk) UI.float(P.x, P.y, `${D.name} ${st.lv}`, '#8fd07f');   // 熟練升一級：頭上飄一行（V2-UA）
    else if (st.lv % 5 === 0) log(`${D.name}熟練度 ${st.lv}`, 'good');
  }
  P.attrXp[D.attr] += xp * 0.2;   // 練熟練度順便練素質（兩成）
  while (P.attrXp[D.attr] >= attrNeed(D.attr)) { P.attrXp[D.attr] -= attrNeed(D.attr); attrUp(D.attr); }
  return xp;
}

// 腳力 25 眼觀六路：野外遇險（埋伏、驚動毒蟲）的機率 ×0.8（gather.js、map_xibei.js）
const jiaoRisk = () => (hasSk('jiao_25') ? 0.8 : 1);

/* ---------- 裝備 ---------- */
// P.eqq[格]：這一格裝的是哪個品級（沒有＝凡品；舊存檔沒有這欄）。數值、價錢照那個品級的實例（items.js itemOf）
// P.eql[格]、P.eqa[格]：那一件的落款與詞綴（V2-HD）。東西一直在背包裡，裝備格只記「是哪一件」；品級、落款、詞綴都對得上才算同一件
const ivKey = (it) => gradeOf(it) + '|' + (it.lk || 0) + '|' + (it.af ? JSON.stringify(it.af) : '');
const slotIt = (s) => P.eq[s] ? { id: P.eq[s], q: (P.eqq || {})[s], lk: (P.eql || {})[s] || 0, af: (P.eqa || {})[s] || undefined } : null;
const eqQ = (s) => gradeOf({ id: P.eq[s], q: (P.eqq || {})[s] });
const eqItem = (s) => P.eq[s] ? itemOf(slotIt(s)) : null;
// q：品級字串（只算那個品級），或一件物品（只算同一件）
const eqCount = (id, q) => EQ_SLOTS.filter(s => P.eq[s] === id && (q === undefined || (typeof q === 'object' ? ivKey(slotIt(s)) === ivKey(q) : eqQ(s) === q))).length;
const invCount = (it) => P.inv.reduce((c, x) => c + (x.id === it.id && !x.u && ivKey(x) === ivKey(it) ? x.n : 0), 0);   // 未鑑定的不算（不能穿）
function slotFor(id) {
  const s = ITEMS[id].slot;
  if (s === 'ring') return !P.eq.ring1 ? 'ring1' : !P.eq.ring2 ? 'ring2' : 'ring1';
  return EQ_SLOTS.includes(s) ? s : null;   // 包囊（bag）不在十格裡
}
function equip(id, q, src, at) {   // src：背包裡的那一件；沒給＝那個品級（q 也沒給就不分）還沒裝上的裡面品級最高的；at：指定哪一格（拖到右戒，drag.js）
  if (src && src.u) { log(`${itemName(src)}還沒鑑定，不能穿。`, 'bad'); return false; }
  if (!src) src = P.inv.filter(it => it.id === id && !it.u && (q === undefined || gradeOf(it) === gradeOf({ id, q })) && eqCount(id, it) < invCount(it)).sort((a, b) => gIdx(gradeOf(b)) - gIdx(gradeOf(a)))[0];
  const I = ITEMS[id], slot = at || slotFor(id); if (!src || !slot || eqCount(id, src) >= invCount(src)) return false;
  const miss = Object.keys(I.req || {}).find(a => attrVal(a) < I.req[a]);
  if (miss) { log(`穿不上${I.n}：需要${ATTR[miss].name} ${I.req[miss]}。`, 'bad'); return false; }
  if (slot === 'main' && I.two) P.eq.off = null;
  if (slot === 'off' && eqItem('main') && eqItem('main').two) P.eq.main = null;
  P.eq[slot] = id; (P.eqq || (P.eqq = {}))[slot] = gradeOf(src); (P.eql || (P.eql = {}))[slot] = src.lk || 0; (P.eqa || (P.eqa = {}))[slot] = src.af || null;
  P.hp = Math.min(P.hp, maxHp()); log(`裝備${itemName(src)}。`); return true;
}
function unequip(slot) { const it = slotIt(slot); if (!it) return; P.eq[slot] = null; log(`卸下${itemName(it)}。`); }
function fixEq() { for (const s of EQ_SLOTS) if (P.eq[s] && eqCount(P.eq[s], slotIt(s)) > invCount(slotIt(s))) P.eq[s] = null; }   // 那一件離手後清掉對應的格

/* ---------- 生命、負重（舊版 maxHp、carryCap、totalWt、loadBand） ---------- */
function maxHp() { return wnHp(sickHp(curseHp(Math.max(10, 50 + attrVal('ti') * 3 + affixSum('hp') - (P.corrupt || 0))))); }   // 借命咒、咒噬・重（magic.js）；重症（sick.js）；侵蝕每點 −1（mist.js）
function carryNow() {
  let w = P.inv.reduce((s, it) => s + (ITEMS[it.id].w || 0) * it.n, 0);
  if (perk('qing', 25)) for (const s of EQ_SLOTS) { const I = eqItem(s); if (I && I.ac === 'light') w -= I.w / 2; }
  return w;
}
function carryCap() { return Math.round((Math.round((40 + attrVal('ti') * 4) * (1 + profLv('fuz') * 0.005)) + ((eqItem('belt') || {}).cap || 0)) * wnFx().carry); }   // 筋骨傷（wound.js）
function loadTier() { const r = carryNow() / carryCap(); return r <= 0.4 ? 0 : r <= 0.75 ? 1 : r <= 1 ? 2 : 3; }   // 0 輕快 1 平常 2 沉重 3 蹣跚
const LOAD_NAME = SHL_DATA.TIME.PACE_NAMES;
function loadMult(t) { return [1, perk('fuz', 25) ? 0.91 : 0.82, perk('fuz', 50) ? 0.7 : 0.6, 0.4][t]; }
const LOAD_FAT = [1, 1.2, 1.5, 2];
// 每走一步花的分鐘（V2-PH）：基本 1 分，腳程倍率小於 1 時多花；累在 P.pace，滿 2 分鐘（一刻）才回 2、4…，不滿回 0（半步：game.js halfStep）
function stepMins() {
  const m = loadMult(loadTier()) * (P.fat >= 80 ? 0.85 : 1) * wxPace() * sickFx().pace * wnFx().pace;
  P.pace = (P.pace || 0) + 1 / m; let n = 0;
  while (P.pace >= 2) { P.pace -= 2; n += 2; }
  return n;
}
// 畫面上的時鐘：S.t 加上走了還沒滿一刻的那一分鐘（只給顯示用，邏輯一律看 S.t）
const clockT = () => S.t + ((mountRiding() ? S.mount.acc : P.pace) >= 1 ? 1 : 0);

/* ---------- 飽食與疲累（舊版 settle、SURVIVAL_STAGES） ---------- */
function stageOf(stat, v) {
  const L = SHL_DATA.SURVIVAL_STAGES[stat];
  if (stat === 'food') return L.find(x => x.open ? v > x.from : v >= x.from) || L[L.length - 1];
  return L.find(x => v < x.to) || L[L.length - 1];
}
// 每步：飽食 −3.5／時（睡著減半 −0.625／時，冬天 ×1.25；V2-RE 調，原本醒 4、睡 1.25，一天吃掉近四個乾餅）；疲累 +2／時（心志、負重加減，睡著不加）；
// 飽食 ≥30 回 1 生命／時；斷糧扣 STARVE_H（feel.js，1）／時、力竭扣 2／時，合計上限 6／時
// o.food：每小時的飽食消耗（露宿 1），沒給照 SAT_H。o.fat：這段行動每小時的疲累（採集、撿柴照舊版給的量），沒給就是 2。寒意（clime.js）：發冷起疲累 ×1.2、寒顫起不回血、凍僵扣 1／時、凍斃扣 3／時
// 每小時的飽食消耗、疲累累積的倍率（身體結算與狀態說明 stip.js 共用）。sickFx：病的影響（sick.js）；cf：這一刻的寒意影響
const SAT_H = { wake: 3.5, sleep: 0.625 };   // V2-RE：一天（醒 16、睡 8）約 61，乾餅一個加一頓像樣的飯
const satRate = (o) => (o.food !== undefined ? o.food : o.sleep ? SAT_H.sleep : SAT_H.wake) * SHL_DATA.SEASON.FOOD_MULT[SHL_TIME.seasonOf(S.t)] * sickFx().foodMult;
const fatMult = (cf) => clamp(1 - (attrVal('xin') - 10) * 0.02, 0.6, 1.3) * (1 - affixSum('fatred') / 100) * LOAD_FAT[loadTier()] * (cf.fatMult || 1) * curseFat() * sickFx().fatMult * wnFx().fatMult;
function tickBody(o) {
  const sf = sickFx(), cf = coldTick();
  P.sat = clamp(P.sat - satRate(o) * STEP_H, 0, 100);
  const df = o.fat !== undefined ? o.fat : 2;   // 舊版：只有累積（正值）乘心志、負重、寒意的倍率，回復量不乘
  if (!o.sleep) P.fat = clamp(P.fat + (df > 0 ? df * fatMult(cf) : df) * STEP_H, 0, 100);
  if (!o.sleep && P.sat >= 30 && !cf.noRegen && !sf.noRegen && !wnFx().noRegen) P.hp = Math.min(maxHp(), P.hp + STEP_H);
  const dr = [P.sat <= 0 ? STARVE_H : 0, P.fat >= 100 ? 2 : 0, cf.drain || 0], drain = Math.min(dr[0] + dr[1] + dr[2], 6) * STEP_H;
  if (!drain) return;
  P.hp -= drain;
  const w = dr[2] >= dr[0] && dr[2] >= dr[1] ? 2 : dr[0] >= dr[1] ? 0 : 1;   // 扣最多的那一項當死因（同值時凍 > 餓 > 累，照舊版）
  const wl = ['你餓得頭昏眼花。快找點東西吃！', '你累得站不穩了。快找地方睡一覺！', '你凍得手腳發僵。快回鎮上取暖！'][w];
  // 睡一覺、R 歇著等人時不要每小時疊一行一樣的（中間夾著「你坐下來休息了一會兒」也算）：同一句四個時辰內只說一次，狀態列的紅條照舊在閃
  const wt = S.wlT || (S.wlT = {});
  if (S.t % 60 === 0 && lastLog() !== wl && !(S.t - (wt[w] ?? -1e9) < 240)) { wt[w] = S.t; log(wl, 'bad'); }
  if (P.hp <= 0) playerDie(['飢餓', '疲累', '嚴寒'][w]);
}

/* ---------- 攻防（舊版 weaponType、weaponDmg、armor、hitChance、dodgeChance） ---------- */
function weaponType() { return eqItem('main') ? eqItem('main').wtype || 'dao' : 'quan'; }
function weaponDmg() {
  const wt = weaponType(), lv = profLv(wt), M = eqItem('main'), O = eqItem('off');
  const m = M ? M.dmg : [1 + Math.floor(lv / 8), 3 + Math.floor(lv / 6)], o = O && O.dmg ? O.dmg : [0, 0];
  const flat = Math.floor((attrVal(wt === 'gong' ? 'shen' : 'li') - 10) / 2) + Math.floor(lv / 12);
  return [Math.max(1, m[0] + o[0] + flat), Math.max(1, m[1] + o[1] + flat)];
}
function armorVal() {
  let a = 0;
  for (const s of EQ_SLOTS) {
    const I = eqItem(s); if (!I || !I.armor) continue;
    a += I.armor * (I.ac === 'light' ? 1 + profLv('qing') / 200 : I.ac === 'heavy' ? 1 + profLv('zhong') / 200 : 1);
  }
  return Math.round(a);
}
function hitChance() { return clamp(0.86 + profLv(weaponType()) * 0.0015 + (attrVal('shen') - 10) * 0.005 - (P.fat >= 80 ? 0.15 : 0) - (P.sat < 20 ? 0.05 : 0) + (coldFx().hit || 0) + curseHit() + sickFx().hit + wnFx().hit, 0.3, 0.98); }   // 寒顫 −10%、凍僵 −15%（coldFx 在 combat.js）
function dodgeChance() { return clamp(0.1 + profLv('shan') * 0.002 + (attrVal('shen') - 10) * 0.01, 0.02, 0.45); }
// 受擊減傷（舊版 enemyAct）：護甲 ar 減 ar/(ar+30)，空手領悟「卸力」再 −15%
function hurtMult() { const ar = armorVal(); return (1 - ar / (ar + 30)) * (!P.eq.main && perk('quan', 25) ? 0.85 : 1); }
// 被打之後練的熟練度：閃躲（不論中不中）在 attack 裡；中了才練甲與盾
function gainHurt(lv) {
  const ac = (eqItem('chest') || {}).ac;
  if (ac === 'light') gainProf('qing', 2, lv); else if (ac === 'heavy') gainProf('zhong', 2, lv);
  if ((eqItem('off') || {}).shield) gainProf('dun', 4, lv);
}
