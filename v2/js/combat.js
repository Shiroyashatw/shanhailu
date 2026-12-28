'use strict';
/* V2-K 地圖上的戰鬥：行動條排程、敵人意圖、命中與傷害、招式、異常狀態、符、弓弩、技能欄的規則。
   算式照舊版 js/game.js（playerSpeed、speedMult、critChance、strike、useTech、enemyAct、atbBeat、stagNow）與 js/atb.js（D.ATB、vOf）。
   舊版另開戰鬥畫面、時間跳到下一個人的條滿；這裡人和野獸都在地圖上，passTime 每步把你的後搖換成刻數，敵人的條照刻數加。 */
const ATB = SHL_DATA.ATB, vOf = SHL_ATB.vOf;
const TECH = {}; SHL_DATA.TECHS.forEach(T => TECH[T.id] = T);
// 招式說明補一句「什麼時候用比普攻好」（舊版 TECHS 的 desc 只寫數字）
const TECH_WHEN = {
  t_slash: '被兩隻以上圍住時用。', t_execute: '對方流血時用最划算。', t_thrust: '對方舉著防禦（頭上藍盾）時用，不吃減半。',
  t_sweep: '對方頭上黃「！」蓄力時用，打斷那一下重擊。', t_cleave: '對付血厚、沒在防禦的。', t_quake: '對付硬殼、護甲厚的一群（龜、神像、木人）。',
  t_aim: '對方閃得多、或想一箭收尾時用。', t_volley: '對方還沒貼上來時先射。', t_grapple: '空手時打斷蓄力、唸咒，必定失衡。',
  t_inner: '對付護甲厚的（龜、俑、神像）。', t_bash: '對方蓄力、唸咒時用，必斷。', t_evade: '對方下一手是重擊、又來不及走開時用。'
};
// 第 37 批 7P：瞄準（必中＋會心 +20%）不挑對象就是普攻的 1.66 倍、冷卻只有 2，沒有對等代價 → 會心加成 +10%（約 1.55 倍；崩岩擊見 magic.js）
if (TECH.t_aim) { TECH.t_aim.crit = 0.1; TECH.t_aim.desc = TECH.t_aim.desc.replace('會心 +20%', '會心 +10%'); }
for (const id in TECH_WHEN) if (TECH[id] && !TECH[id].desc.includes(TECH_WHEN[id])) TECH[id].desc += TECH_WHEN[id];
// 打鬥長兵器熟練的倍率（第 37 批 7E）：原本一天打 6 隻狼第一天就入門、第三天熟手；×0.4 後約第 1–2 天入門、第 5–6 天熟手、好手要換更強的對手打三週（量法見 audit_7E.md）。讀書、請教不打折
const WPN_GROW = 0.4;
const BOW_RANGE = 6, BAR_N = 8;
const actW = (id) => SHL_ATB.act(id).w;   // 後搖：走一格、普攻 100；待機 60；道具 70；防禦 80；招式照 ATB.ACT

/* ---------- 速度與機率（舊版 speedMult、playerSpeed、critChance） ---------- */
const coldFx = () => stageOf('cold', P.cold || 0).fx || {};   // 寒意 P.cold 由 V2-M 寫，沒有就當 0
function playerSpeed() {
  const m = loadMult(loadTier()) * (P.fat >= 80 ? 0.85 : 1) * (coldFx().speed || 1);
  return Math.round((10 * m + (attrVal('shen') - 10) * 0.4) * 10) / 10;
}
const critChance = (extra) => clamp(0.05 + (attrVal('shen') - 10) * 0.01 + (extra || 0), 0, 0.6);
const foeLv = (e) => e.k === 'mon' ? FOE[e.mon].lv : e.lvl;
const foeArmor = (e) => e.k === 'mon' ? (FOE[e.mon].armor || 0) + (e.yp ? ypArm(e) : 0) : statOf(e).def;   // 鎮民、牲畜的攻防暫時照 statOf
const hasShield = () => !!(eqItem('off') || {}).shield;
const isBow = () => weaponType() === 'gong';

/* ---------- 行動條排程（passTime 呼叫） ---------- */
// 你出一手：冷卻 −1、上一手的防禦與遊身結束，換成這一手的
function handStart(o, steps) {
  if (P._chant && !o.chant) chantQuit();   // 吟唱中做了別的事（magic.js）
  if (o.chant) { P.defend = P.evade = 0; return; }   // 吟唱的每一小段不算一手
  const cd = P.cds || (P.cds = {}), n = o.w ? 1 : steps;
  for (const k in cd) if ((cd[k] -= n) <= 0) delete cd[k];
  P.defend = o.def || 0; P.evade = o.eva || 0;
}
// 敵人的條：每刻加有效速度，滿 100 行動一次（扣 100，餘數留著，所以速度 12 追 10 大約每五步多一步）
function foeTicks(e, tk) {
  bossRage(e);
  e.bar = (e.bar || 0) + vOf(FOE[e.mon].spd) * tk;
  if (e.sb && e.bar >= 0) e.sb = 0;
  while (e.bar >= ATB.FULL && !e.dead && !S.over) { e.bar -= ATB.FULL; monTurn(e); trapStep(e); }   // 踩到捕獸夾（tools.js）
}
// 每 10 刻一拍
function beatTicks(tk) { S.tk = (S.tk || 0) + tk; while (S.tk >= ATB.BEAT && !S.over) { S.tk -= ATB.BEAT; combatBeat(); } }
// 一拍：你的流血 −2、中毒 −3；敵人的流血、中毒、破甲倒數；護身符按拍散掉（舊版 atbBeat）
function combatBeat() {
  // 死因寫出是誰造成的（P.bleedBy、P.poisonBy 在上流血、中毒時記）：「你被窯屍王留下的傷口擊倒」
  if (P.bleed > 0) { P.bleed--; P.hp -= 2; UI.float(P.x, P.y, '-2', '#ff7a6b'); if (P.hp <= 0) return playerDie(P.bleedBy ? P.bleedBy + '留下的傷口' : '流血不止'); }
  if (P.poison > 0) { P.poison--; P.hp -= 3; UI.float(P.x, P.y, '-3', '#9be070'); if (P.hp <= 0) return playerDie(P.poisonBy ? P.poisonBy + '的毒' : '毒發'); }
  if (hasSkill('xi') && P.hp > 0 && P.hp < maxHp() && dangerNear()) P.hp = Math.min(maxHp(), P.hp + 2);   // 調息：戰鬥中每息 +2
  if (P.shield && --P.shield.beats <= 0) { P.shield = null; log('護身符的光散了。'); }
  for (const e of S.ents) {
    if (e.dead || !(e.bleed || e.poison || e.brk)) continue;
    let d = 0; if (e.bleed > 0) { d += 2; e.bleed--; } if (e.poison > 0) { d += 3; e.poison--; } if (e.brk > 0) e.brk--;
    if (!d) continue;
    e.hp -= d; UI.float(e.x, e.y, '-' + d, '#fff1b0');
    if (e.hp <= 0) { if (downable(e)) knockDown(e, 'fight', 1); else foeDown(e); }
  }
}
function foeDown(e) { e.bleed = e.poison = e.brk = 0; e.charged = 0; e.sb = 0; killEnt(e, P); }

/* ---------- 敵人的意圖與出手（舊版 rollIntent、enemyAct） ---------- */
function foeIntent(e) {
  if (e.charged) return e.charged === 'spell' ? 'spell' : 'heavy';   // 唸完咒：下一手必定施術（V2-CC）
  const E = FOE[e.mon], k = E.pat[e.pi % E.pat.length];
  return k === 'heavy' && !E.heavy ? 'atk' : k;
}
function nextIntent(e) { if (e.charged) e.charged = 0; else e.pi = (e.pi + 1) % FOE[e.mon].pat.length; }
// 對玩家出一手；要貼身（唸咒、施術在 6 格內看得到就行）。蓄力後你走開了，重擊落空（走格子版多出來的對策）。回傳有沒有出手
function foeAct(e) {
  const k = foeIntent(e), E = FOE[e.mon], adj = !P._away && mdist(e, P) === 1, n = E.name;
  const cast = (k === 'chant' || k === 'spell') && !P._away && mdist(e, P) <= BOW_RANGE && los(e.x, e.y, P.x, P.y);
  if (!adj && !cast && !e.charged) return false;
  e.guard = 0; nextIntent(e);
  if (!adj && !cast) { log(k === 'spell' ? `${n}的〈${E.spell.name}〉找不到對象，散了。` : `${n}的重擊撲了個空。`, 'good'); UI.float(e.x, e.y, '落空', '#cfd8dc'); return true; }
  if (adj) UI.bump(e, P.x - e.x, P.y - e.y);
  if (k === 'guard') { e.guard = 6; UI.float(e.x, e.y, '防禦', '#9fc3e8'); return true; }
  if (k === 'charge') { e.charged = 1; e._rt = 0; log(`${n}蓄力：下一次出手必為重擊！`, 'bad'); UI.float(e.x, e.y, '蓄力', '#ff7a6b'); UI.stopAuto(); return true; }
  // 唸咒（舊版 enemyAct 的 chant）：這一手不出手，頭上一圈紫色光環慢慢填滿；填滿前打到失衡就打斷（stagger）
  // verbs.chant：弩手、射手、擲石的這一手不是唸咒，是瞄準、撿石頭（第 37 批 7P：施術前一律有這一手預兆）
  if (k === 'chant') { const v = E.verbs && E.verbs.chant; e.charged = 'spell'; e._rt = 0; log(v ? `${n}${v}：下一手是〈${E.spell.name}〉，隔著也打得到！打到失衡可以打斷。` : `${n}開始唸〈${E.spell.name}〉：下一手必定施術！打到失衡可以打斷。`, 'bad'); UI.float(e.x, e.y, v ? '瞄準' : '唸咒', '#c79bff'); UI.stopAuto(); return true; }
  gainProf('shan', 2, E.lv);
  if (P.evade >= 1 || rnd() < clamp(dodgeChance() + (P.evade || 0), 0, 0.95)) { log(`你閃過了${n}的${k === 'spell' ? `〈${E.spell.name}〉` : k === 'heavy' ? '重擊' : '攻擊'}。`); UI.float(P.x, P.y, '閃開', '#cfd8dc'); return true; }
  const r = k === 'spell' ? E.spell.dmg : k === 'heavy' ? E.heavy || [E.dmg[0] * 2, E.dmg[1] * 2] : E.dmg, ac = (eqItem('chest') || {}).ac;
  let d = ri(r[0], r[1]) * (e.rage ? RAGE_MUL : 1) * hurtMult();   // 護甲與拳腳 25 卸力（char.js hurtMult；原本這裡又乘了一次卸力的式子，算法相同、只留一處）
  if (P.defend) { d *= hasShield() ? clamp(0.4 - profLv('dun') * 0.002, 0.2, 0.4) : 0.45; if (hasShield()) gainProf('dun', 4, E.lv); }
  if (k === 'heavy' && ac === 'heavy' && perk('zhong', 25)) d *= 0.85;
  d = Math.max(1, Math.round(d));
  if (P.shield) {   // 護身符先扣（舊版 magic.js absorb）
    const t = Math.min(P.shield.v, d); P.shield.v -= t; d -= t; if (P.shield.v <= 0) P.shield = null;
    if (!d) { log(`護身符擋下了${n}的${k === 'spell' ? `〈${E.spell.name}〉` : k === 'heavy' ? '重擊' : '攻擊'}。`, 'good'); UI.float(P.x, P.y, '擋下', '#f2d45c'); return true; }
  }
  P.hp -= d; UI.float(P.x, P.y, '-' + d, '#ff7a6b'); UI.flash(P); UI.stopAuto();
  chantHurt(d, k === 'heavy');   // 吟唱中挨打可能斷（magic.js）
  if (ac === 'light') gainProf('qing', 2, E.lv); else if (ac === 'heavy') gainProf('zhong', 2, E.lv);
  const verb = (E.verbs && E.verbs[k]) || (k === 'spell' ? `施〈${E.spell.name}〉` : { heavy: '重擊', bleed: '撕咬', poison: '毒咬', drain: '吸血', corrupt: '紅霧撲面' }[k] || '攻擊');   // verbs：敵人自己的說法（evt_feud.js 的頭目）
  log(`${n}${verb}，你受到 ${d} 點傷害。`, 'bad');
  if (P.hp <= 0) { playerDie(n + (k === 'spell' ? `的〈${E.spell.name}〉` : k === 'heavy' ? '的重擊' : '')); return true; }
  if (k === 'bleed' && !P.defend && rnd() * 100 >= affixSum('bleedres') + (attrVal('xin') - 10) * 3) { P.bleed = 3; P.bleedBy = n; log('你開始流血（3 息）。', 'bad'); }
  if (k === 'poison' && !P.defend) { P.poison = 3; P.poisonBy = n; log('你中毒了（3 息）。', 'bad'); }
  if (k === 'drain') { const h = Math.ceil(d / 2); e.hp = Math.min(e.mhp, e.hp + h); log(`${n}吸了你的血，回復 ${h}。`); }
  if (k === 'corrupt') corruptAdd(P.defend ? 1 : 3);   // 紅霧妖：侵蝕 +3，防禦時 +1（舊版 enemyAct；mist.js）
  if (k === 'spell' && E.spell.corrupt) corruptAdd(P.defend ? E.spell.corrupt / 2 : E.spell.corrupt);   // 咒的侵蝕，防禦時減半
  if (P.defend && hasShield() && perk('dun', 25)) { const rf = ri(2, 4); e.hp -= rf; log(`盾面反震，${n}受到 ${rf} 點傷害。`); if (e.hp <= 0) foeDown(e); }
  return true;
}
// 失衡：條退到 −50、停一手；打斷蓄力與唸咒（舊版 stagger、stagNow）。只有野外敵人有條
function stagger(e) {
  if (e.k !== 'mon') return;
  e.bar = Math.min(e.bar || 0, ATB.STAG_B); e.sb = 1;
  const pk = FOE[e.mon].pat[e.pi % FOE[e.mon].pat.length], was = e.charged;
  if (e.charged) e.charged = 0; else if (pk === 'charge' || pk === 'chant') nextIntent(e);
  if (was || pk === 'charge' || pk === 'chant') foeBroke(e, was ? was === 'spell' : pk === 'chant');   // 光環碎掉、飄「打斷！」（mist.js）
}

/* ---------- 開打的那一刻（beast.js monTurn：野獸發覺你，或你先動手打了還沒發覺的；之前沒有別的在追你） ---------- */
// 長兵 25 先制：第一手後搖 ×0.7（game.js passTime 讀 P._first）；弓弩 25 先射：牠還沒貼上來就先白射一箭；追蹤 50 伏擊：你先動手時，被驚動的同一群其他野獸條從 −40 起算
const FIRST_W = 0.7, AMBUSH_B = -40;
const foeChasing = () => S.ents.some(o => !o.dead && o.k === 'mon' && o.aw && !o.ret);
function fightOpen(e, byYou) {
  const wt = weaponType();
  if (wt === 'qiang' && hasSk('qiang_first')) P._first = 1;
  if (byYou && hasSk('zong_ambush') && e.lair !== undefined) for (const o of S.ents) if (o !== e && !o.dead && o.lair === e.lair && o.aw) o.bar = Math.min(o.bar || 0, AMBUSH_B);
  if (!byYou && wt === 'gong' && hasSk('gong_first') && mdist(e, P) > 1 && mdist(e, P) <= BOW_RANGE && los(P.x, P.y, e.x, e.y)) { UI.bump(P, Math.sign(e.x - P.x), Math.sign(e.y - P.y)); strike(e, { mult: 1, label: '先射的一箭' }); }
}

/* ---------- 首領狂怒（舊版 game.js atbSettle、rollIntent）：生命掉到一半以下觸發一次，之後出手傷害 ×1.3 ---------- */
const RAGE_MUL = 1.3;
function bossRage(e) {
  if (e.rage || e.dead || e.hp <= 0 || e.hp > e.mhp / 2 || !(e.boss || FOE[e.mon].boss)) return;
  e.rage = 1; log(`${eName(e)}狂怒了！`, 'bad'); UI.float(e.x, e.y, '狂怒', '#ff4a3a'); UI.stopAuto();
}

/* ---------- 你出手（舊版 strike、useTech） ---------- */
// o：mult 倍率、label 名稱、pierce 無視防禦、noArmor 無視護甲、hit 命中修正、sure 必中、crit 會心加成
function strike(e, o) {
  const wt = weaponType(), lv = foeLv(e), asleep = e.st === 's', n = eName(e);
  if (o.label === '普攻' && wuMods().noHands) o = Object.assign({}, o, { label: MGS.wuKick });   // 兩手都廢：普攻改成踢（forbid.js）
  if (!asleep && !o.sure && rnd() > clamp(hitChance() + (o.hit || 0), 0.2, 0.99)) { UI.float(e.x, e.y, '落空', '#cfd8dc'); log(o.label === '普攻' ? `你沒打中${n}。` : `你的${o.label}落空了。`); gainProf(wt, 1 * WPN_GROW, lv); return 0; }
  const [a, b] = weaponDmg(), crit = !!o.must || rnd() < critChance(o.crit);   // must：必定會心（鎮淵古刃，affix.js）
  let d = ri(a, b) * o.mult * (P.next || 1) * (crit ? 1.6 : 1);
  if (!(o.noArmor || e.brk > 0 || (wt === 'fu' && perk('fu', 25)))) d -= foeArmor(e) / 2;
  const gd = e.guard ? (o.pierce === true ? 1 : o.pierce || 0.5) : 1;   // pierce：true 無視防禦；數字＝打防禦中的吃幾成（崩岩擊 0.7，第 37 批 7P）
  d *= gd;
  d = Math.max(1, Math.round(d)); if (asleep) d *= 2;
  e.hp -= d; UI.float(e.x, e.y, '-' + d, crit ? '#f2b441' : '#fff1b0'); UI.flash(e);
  log(`${asleep ? '你趁' + n + '睡著偷襲，' : '你'}${crit ? '一記會心，' : ''}${o.label === '普攻' ? '打中' : o.label === '一箭' ? '一箭射中' : '用' + o.label + (/箭/.test(o.label) ? '射中' : '打中')}${asleep ? '' : n}，造成 ${d} 點傷害${gd === 0.5 ? '（架著防禦，只吃一半）' : gd < 1 ? '（架著防禦，擋掉一些）' : ''}。`);
  if (gd < 1) UI.float(e.x, e.y, '被擋', '#9fc3e8');
  gainProf(wt, 3 * WPN_GROW, lv);
  if (e.hp > 0 && wt === 'dao' && perk('dao', 25) && rnd() < 0.2) { e.bleed = 3; log(`${n}被劃開一道口子，開始流血。`, 'good'); }
  oilHit(e);   // 刃上的淬毒油（tools.js）
  if (e.hp <= 0 && !downable(e)) { gainProf(wt, 4 * WPN_GROW, lv); foeDown(e); }
  return d;
}
// 打一個人：結果交給原本的後續（惹到人、打倒）
function hitOn(e, o) {
  const hostile = isHostile(e), d = strike(e, o);
  if (!e.dead && !hostile) provoke(e);
  else if (!e.dead && e.k !== 'mon') e.anger = Math.max(e.anger || 0, 40);
  if (!e.dead && e.hp <= 0) knockDown(e, 'fight', 1);
  return d;
}
// 打得到的敵人：近戰是貼身的，弓弩是 6 格內看得到的
function foesInReach() {
  return S.ents.filter(e => !e.dead && isHostile(e) && !e.follow && (isBow() ? mdist(e, P) <= BOW_RANGE && los(P.x, P.y, e.x, e.y) : mdist(e, P) === 1));
}
const nearestFoe = () => foesInReach().sort((a, b) => mdist(a, P) - mdist(b, P))[0] || null;
function useTech(T, tgt) {
  P.fat = clamp(P.fat + T.cost, 0, 100); (P.cds || (P.cds = {}))[T.id] = T.cd + 1;
  if (T.evade) { P.next = 1.3; log('你腳下一錯，身形游走。'); UI.float(P.x, P.y, '遊身', '#9fd3f0'); gainProf('shan', 4); return passTime(2, { w: actW(T.id), eva: T.eva || 0.6 }); }
  UI.bump(P, Math.sign(tgt.x - P.x), Math.sign(tgt.y - P.y));
  if (T.shield) {
    let d = Math.round((eqItem('off').armor || 3) * 1.2 + (attrVal('li') - 10) + profLv('dun') / 10);
    d = Math.max(1, d - (tgt.brk > 0 ? 0 : Math.floor(foeArmor(tgt) / 2)));
    tgt.hp -= d; UI.float(tgt.x, tgt.y, '-' + d, '#fff1b0'); UI.flash(tgt); log(`盾擊${eName(tgt)}，造成 ${d} 點傷害。`);
    gainProf('dun', 5, foeLv(tgt));
    if (tgt.hp <= 0) { if (downable(tgt)) knockDown(tgt, 'fight', 1); else foeDown(tgt); }
    else if (tgt.charged || (tgt.k === 'mon' && ['charge', 'chant'].includes(foeIntent(tgt)))) stagger(tgt);   // 盾擊：蓄力、唸咒必斷（foeBroke 寫訊息）
    return passTime(2, { w: actW(T.id) });
  }
  for (let i = 0; i < (T.times || 1); i++) {
    const ts = T.all ? foesInReach() : [!tgt.dead && tgt.hp > 0 ? tgt : nearestFoe()];
    for (const e of ts) {
      if (!e || e.dead || e.hp <= 0) continue;
      const d = hitOn(e, { mult: T.vsBleed && e.bleed > 0 ? T.vsBleed : T.mult, label: T.name, pierce: T.pierce, noArmor: T.noArmor, hit: T.hit, sure: T.sure, crit: T.crit });
      if (d <= 0 || e.dead || e.hp <= 0) continue;
      if (T.brk) { e.brk = T.brk; UI.float(e.x, e.y, '破甲', '#f2b441'); }
      if (T.stagger) { if (T.sureStagger || !(e.k === 'mon' && FOE[e.mon].boss) || rnd() < 0.5) { stagger(e); log(`${eName(e)}失去平衡。`, 'good'); } else log(`${eName(e)}穩住了。`); }
    }
  }
  P.next = 1;
  passTime(2, { w: actW(T.id) });
}
function playerShoot(e) {
  UI.bump(P, Math.sign(e.x - P.x), Math.sign(e.y - P.y)); hitOn(e, { mult: 1, label: '一箭' }); P.next = 1; passTime(2, { w: actW('attack') });
}
// 按 Q 卻沒拿著弓：背包裡的弓是不是穿不上、差多少（panel_bar.js qKey；第 37 批 7P）
function bowWhy() {
  const I = P.inv.map(i => ITEMS[i.id]).find(I => I && I.wtype === 'gong'), a = I && Object.keys(I.req || {}).find(a => attrVal(a) < I.req[a]);
  return a ? `${I.n}要${ATTR[a].name} ${I.req[a]}，你只有 ${attrVal(a)}，還差 ${I.req[a] - attrVal(a)}，拿不起來；Q 只能切動武。` : '';
}
function shootNearest() { const e = nearestFoe(); if (!e) return log(`${BOW_RANGE} 格內沒有看得到的敵人。`); playerShoot(e); }
function defendTurn() { log(hasShield() ? '你舉起盾。' : '你架起兵器防禦。'); passTime(2, { w: actW('defend'), def: 1 }); }
function idleTurn() { P.fat = clamp(P.fat - 4, 0, 100); const q = addQi(MG.REGEN.wait); log(`你調勻呼吸，疲累 −4${q > 0 ? '、氣 +' + Math.round(q * 10) / 10 : ''}。`); passTime(2, { w: actW('wait') }); }

/* ---------- 符（舊版 magic.js useFu；數字照 craft_fu.js、magic_data.js） ---------- */
const FU_SHIELD = 16, FU_BEATS = 3;   // 護身符（中）擋 16 點、3 息
function useFu(idx, tgt) {
  const it = P.inv[idx], I = ITEMS[it.id];
  if (I.fu === 'dingpo') {
    tgt = tgt || nearestFoe(); if (!tgt || mdist(tgt, P) > (isBow() ? BOW_RANGE : 1)) return fuCopy(it.id) || log(`${I.n}要在戰鬥中對著敵人用。`);   // 戰外點符＝臨摹（craft.js）
    if (tgt.k === 'mon' && FOE[tgt.mon].boss && rnd() < 0.5) log(`${eName(tgt)}抵住了${I.n}。`);
    else { stagger(tgt); log(`${I.n}貼上${eName(tgt)}，${WD_HUMAN(tgt) ? '他' : '牠'}失去平衡。`, 'good'); UI.float(tgt.x, tgt.y, '定魄', '#f2d45c'); }
  } else {
    if (!foesInReach().length && !dangerNear()) return fuCopy(it.id) || log(`${I.n}要在戰鬥中用。`);
    P.shield = { v: FU_SHIELD, beats: FU_BEATS }; log(`${I.n}亮起，擋 ${FU_SHIELD} 點傷害，${FU_BEATS} 息。`, 'good'); UI.float(P.x, P.y, '護身', '#f2d45c');
  }
  removeItem(idx, 1); passTime(2, { w: actW('item') });
}
const FU_SHOP = SHL_DATA.BUILDINGS.hy_shrine.stock;   // 舊版 craft_fu.js SHOP：窯神廟賣符（各 12 兩、每天 2 張）與畫符的黃紙、墨、朱砂、符筆匣，[物品, 價, 每天幾份]
function fuLeft(id) { if (!S.fuShop || S.fuShop.d !== day()) S.fuShop = { d: day() }; const r = FU_SHOP.find(x => x[0] === id); return r[2] - (S.fuShop[id] || 0); }
function buyFu(id) {
  const r = FU_SHOP.find(x => x[0] === id); if (fuLeft(id) <= 0) return ITEMS[id].fu ? '今天的符已經請完了。' : `今天的${ITEMS[id].n}賣完了。`;
  if (P.gold < r[1]) return '銀兩不夠。';
  P.gold -= r[1]; S.fuShop[id] = (S.fuShop[id] || 0) + 1; addItem(id, 1); UI.refresh(); return '';
}

/* ---------- 技能欄 ---------- */
// P.bar 是唯一的來源，最多八格，不再自動插隊（SPEC-V2-SKILL 6.3）：招式（tc:代號）、術（sp:）、殘卷技能（sk:）、登記表自帶 run 的本事（bn:，skill.js）、
// 其餘是物品（符、藥、食物）。學會主動本事時有空格自動放上（skill.js learnSk）；手上兵器用不了的招式照樣佔格，變暗
const BAR_KIND = { sp: 'spell', sk: 'skill', tc: 'tech', bn: 'ben' };
function barSlots() { return (P.bar || []).slice(0, BAR_N).map(id => { const m = /^(sp|sk|tc|bn):(.+)$/.exec(id); return m ? { k: BAR_KIND[m[1]], id: m[2] } : { k: 'item', id }; }); }
// 招式跟著兵器走：遊身什麼都行、盾擊要盾、拳腳要空手，其餘要拿那一類的兵器。回 '' 或理由
const techArmWhy = (T) => T.prof === 'shan' || (T.prof === 'dun' ? hasShield() : weaponType() === T.prof) ? '' : `${T.name}${T.prof === 'quan' ? '要空手' : '要拿' + (T.prof === 'dun' ? '盾' : PROF[T.prof].name)}。`;
const barable = (id) => { const I = ITEMS[id]; return !!(I.fu || I.t === 'food' || I.t === 'potion' || I.t === 'drug'); };
const onBar = (id) => (P.bar || []).includes(id);
function barToggle(id) {
  const b = P.bar || (P.bar = []);
  if (onBar(id)) { b.splice(b.indexOf(id), 1); return true; }
  if (b.length >= BAR_N) { log('技能列滿了，先取下一樣。', 'bad'); return false; }
  b.push(id); return true;
}
// 這一格現在能不能用：回 '' 或理由
function slotWhy(s) {
  if (s.k === 'spell') return spellWhy(s.id);
  if (s.k === 'skill') return skillWhy(s.id);
  if (s.k === 'ben') return skWhy(s.id);
  if (s.k === 'item') return countItem(s.id) ? '' : `身上沒有${ITEMS[s.id].n}。`;
  const T = TECH[s.id];
  if (wuMods().noHands) return MGS.wuLost.both + '，招式使不出來。';
  if (!hasSk(T.id)) return `還沒學會${T.name}（${PROF[T.prof].name} ${T.lv}）。`;
  const arm = techArmWhy(T); if (arm) return arm;
  if (P.cds && P.cds[T.id] > 0) return `${T.name}還要 ${P.cds[T.id]} 手。`;
  return '';
}
const slotNeedsFoe = (s) => s.k === 'ben' ? skNeedsFoe(s.id) : s.k === 'spell' ? SP[s.id].target === 'foe' && inFight() : s.k === 'skill' ? true : s.k === 'tech' ? !TECH[s.id].evade : ITEMS[s.id].fu === 'dingpo' || !!ITEMS[s.id].throw;
const slotFoes = (s) => s.k === 'spell' ? (SP[s.id].school === 'wu' ? wuFoes(s.id) : spellFoes()) : s.k === 'item' && ITEMS[s.id].throw ? throwFoes() : foesInReach();
// 用第 i 格；tgt 可給（瞄準選定），沒給時只有一個能打的就直接用，多個回 'aim'
function useSlot(i, tgt) {
  const s = barSlots()[i]; if (!s) return '';
  const why = slotWhy(s); if (why) { log(why); return ''; }
  if (s.k === 'spell' && wuArm(s.id)) return 'done';   // 禁術：第一下只是舉起來，停一下再按才放（forbid.js）
  if (slotNeedsFoe(s) && !tgt) {
    const fs = slotFoes(s);
    if (!fs.length) { log(isBow() ? `${BOW_RANGE} 格內沒有看得到的敵人。` : '身邊沒有敵人。'); return ''; }
    if (fs.length > 1 && !(s.k === 'tech' && TECH[s.id].all) && !(s.k === 'ben' && SKT[s.id].all)) return 'aim';
    tgt = fs[0];
  }
  if (s.k === 'tech') useTech(TECH[s.id], tgt || P);
  else if (s.k === 'spell') castSpell(s.id, tgt);
  else if (s.k === 'skill') useTech(SKILL_TECH[s.id], tgt);
  else if (s.k === 'ben') skUse(s.id, tgt);
  else {
    const idx = invPick(s.id);   // 先用不是贓物的、品級低的那一疊（game.js）
    if (ITEMS[s.id].fu) useFu(idx, tgt); else if (ITEMS[s.id].throw) throwDrug(idx, tgt); else useItem(idx);
  }
  return 'done';
}
// 左上狀態卡的標籤
function combatTags() {
  let t = '';
  if (P.bleed > 0) t += `<span class="tag" style="color:var(--danger)"${tipAt('bleed')}>流血 ${P.bleed}</span>`;
  if (P.poison > 0) t += `<span class="tag" style="color:#9be070"${tipAt('poison')}>中毒 ${P.poison}</span>`;
  if (P.shield) t += `<span class="tag" style="color:var(--accent)"${tipAt('shield')}>護身 ${P.shield.v}</span>`;
  if (oilOn()) t += `<span class="tag" style="color:#9be070"${tipAt('oil')}>淬毒 ${P.oil.n}</span>`;
  if (P.defend) t += `<span class="tag" style="color:#9fc3e8"${tipAt('defend')}>防禦</span>`;
  for (const e of S.ents) if (e.rage && !e.dead && dangerNear() && mdist(e, P) <= BOW_RANGE + 4) t += `<span class="tag" style="color:#ff5a4a"${tipAt('rage:' + e.id)}>怒・${eName(e)}</span>`;
  return t + magicTags();
}

/* ---------- 看得懂（第 37 批 7E）：飄字放大、敵人下一手寫成字、倒下講清楚 ---------- */
// 敵人下一手的說法（頭上的小圖示是同一件事）
const INTENT_WORD = { atk: '攻擊', heavy: '重擊（很痛：防禦或走開）', charge: '蓄力（再下一手是重擊）', bleed: '撕咬（會流血）', poison: '毒咬（會中毒）', drain: '吸血（自己回血）', corrupt: '紅霧（侵蝕）', guard: '防禦（這時打過去只吃一半）', chant: '唸咒（打到失衡可打斷）', spell: '施術（隔著也打得到）' };
// 提示列（hint.js）：身邊有盯上你的敵人時，說最近那一隻下一手要做什麼，與怎麼打
function fightHint() {
  if (!S || S.over || !dangerNear()) return '';
  const e = S.ents.filter(o => !o.dead && o.k === 'mon' && o.aw && mdist(o, P) <= BOW_RANGE).sort((a, b) => mdist(a, P) - mdist(b, P))[0];
  const how = isBow() ? 'Q 射箭' : '撞上去打', tail = `${how}・Z 防禦・走遠甩掉`;
  if (!e) return '附近有敵人・' + tail;
  const k = foeIntent(e), v = k === 'chant' && FOE[e.mon].verbs && FOE[e.mon].verbs.chant;
  return `${eName(e)}${e.sb ? '失衡了，這一手打不了你' : '下一手：' + (v ? v + '（再下一手隔著也打得到；打到失衡可打斷）' : INTENT_WORD[k] || '攻擊')}　${tail}`;
}
// 倒下的面板（panels.js UI.death）：人會在哪裡、幾點醒來、丟了什麼
function deathNote() {
  const o = S.over, w = 8 * 60, wake = (Math.floor((S.t - w) / 1440) + 1) * 1440 + w, d = Math.floor(wake / 1440) + 1;
  if (o.wanted) return `你身上有案。差役會把你押進牢房，贓物全部沒收。`;
  return `好心人會把你抬到${BLD[BIDX.hy_shrine].n}（灰窯鎮），你要昏到第 ${d} 天早上八點。治傷的代價是一半的銀兩（${Math.floor(P.gold / 2)} 兩）；身上的東西都還在，野外的敵人也會回窩、養好傷。`;
}
