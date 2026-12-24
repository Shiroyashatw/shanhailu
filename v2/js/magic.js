'use strict';
/* V2-S 術與氣、殘卷：氣的上限與回復、祝與咒（吟唱、打斷、咒的反噬）、戰外放術、殘卷與殘頁的研讀、啞伯教祝。
   算式照舊版 js/magic.js（maxQi、power、cost、castOf、interruptP、payBack、addBk、burst、fieldCast、sit、readPage），數字讀 js/magic_data.js（D.MAGIC、D.SPELLS）。
   存檔欄位：P.qi、P.spells [術]、P.skills [殘卷的技能：beng 崩岩擊、xi 調息]、P.curse { bk 反噬值, lend { v, until } 借命咒 }、P.light（掌燈到期的時刻）。
   吟唱中是 P._chant（不存檔）。畫面在 panel_magic.js。 */
const MG = SHL_DATA.MAGIC, SP = SHL_DATA.SPELLS, MGS = SHL_DATA.MAGIC_STR, CU = MG.CURSE;
const mtx = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v[k] !== undefined ? v[k] : m));
const SCHOOL_PROF = { zhu: 'zhufa', zhou: 'zhoufa' };
const SP_RANGE = BOW_RANGE;   // 第二版自訂：術打得到 6 格內看得到的敵人（舊版沒有距離）
const CHANT_STEP = 20;        // 吟唱拆成每段 20 的小步跑，畫面看得到「還要幾步」
// 這一批放得出來的術：祝、咒兩派（引歸咒走 dun_room.js 的 dunRecall）
const spellOk = (id) => !!(SP[id] && SCHOOL_PROF[SP[id].school]);
// 殘卷的主動技當成招式用 combat.js 的 useTech（舊版 useSkill：崩岩擊 170%、無視防禦）
// 第 37 批 7P：冷卻 3 → 5、打防禦中的只穿透一部分（吃七成，普攻吃五成）：原本對防禦中是普攻的 3.3 倍，一招打遍天下
Object.assign(SHL_DATA.SKILLS.beng, { cd: 5, desc: '170% 傷害；對方防禦時只被擋掉三成（普攻被擋一半）。' });
const SKILL_TECH = { beng: { id: 'beng', name: SHL_DATA.SKILLS.beng.name, cost: SHL_DATA.SKILLS.beng.cost, cd: SHL_DATA.SKILLS.beng.cd, mult: 1.7, pierce: 0.7 } };

/* ---------- 會什麼、氣（舊版 4.1） ---------- */
// 會不會：登記在本事表上的問 hasSk（skill.js）；禁術、疾行這些不在表上的照舊看陣列。P.spells／P.skills 由 learnSk 一起寫
const knows = (id) => (SKT[id] ? hasSk(id) : (P.spells || []).includes(id));
const hasSkill = (k) => (SKT[k] ? hasSk(k) : (P.skills || []).includes(k));
const qiOn = () => (P.spells || []).some(id => SCHOOL_PROF[SP[id].school]);   // 學會第一個祝或咒才有氣條
function maxQi() {
  let v = MG.QI.base + MG.QI.attrs.reduce((s, a) => s + attrVal(a), 0) + Math.floor(Math.max(...MG.QI.profs.map(profLv)) / MG.QI.profDiv);
  for (const s of EQ_SLOTS) { const B = P.eq[s] && SHL_DATA.BASES[P.eq[s]]; if (B && B.qi) v += B.qi; }   // 骨符 +4
  return v;
}
function addQi(n) { if (!qiOn()) return 0; const a = P.qi || 0; P.qi = Math.round(clamp(a + n, 0, maxQi()) * 1e4) / 1e4; return P.qi - a; }
const spProf = (id) => SCHOOL_PROF[SP[id].school];
const spPerk = (id, k) => { const p = MG.PERK[spProf(id)]; return p && p[k] && perk(spProf(id), p[k][0]) ? p[k][1] : null; };
// 術力 = floor(熟練 ÷ 5) + (主素質 − 10)
const spPower = (id) => Math.floor(profLv(spProf(id)) / 5) + attrVal(PROF[spProf(id)].attr) - 10;
const spCost = (id, use) => Math.round(((use || SP[id].use).qi || 0) * (spPerk(id, 'qi') || 1) * (typeof wksQiMul === 'function' ? wksQiMul(id) : 1) * (typeof ycmQi === 'function' ? ycmQi(id) : 1));   // 香火（skx_wk.js）、種族（magic2.js）
const spCast = (id) => Math.round((SP[id].cast || 0) * (spPerk(id, 'cast') || 1));
// 舊存檔、新開局：補上欄位
function magicFix() {
  P.spells = P.spells || []; P.skills = P.skills || [];
  if (P.qi === undefined) P.qi = qiOn() ? maxQi() : 0;
  if (P.ageAdd === undefined) P.ageAdd = 0;   // 禁術：霧焚加上去的歲數、P.forbid 第一次施禁術才建（forbid.js）
  if (typeof wuLook === 'function') wuLook();   // 白髮、手（art_forbid.js）
}

/* ---------- 咒的反噬（舊版 5.6） ---------- */
const bkNow = () => P.curse ? P.curse.bk : 0;
const burstAt = () => (perk('zhoufa', MG.PERK.zhoufa.burst[0]) ? MG.PERK.zhoufa.burst[1] : CU.burst) + (typeof wksBurstAdd === 'function' ? wksBurstAdd() : 0);   // 裂口前 +10（skx_wk.js）
const curseTier = () => bkNow() >= CU.heavy ? 2 : bkNow() >= CU.light ? 1 : 0;
const lendV = () => { const l = P.curse && P.curse.lend; return l && l.until > S.t ? l.v : 0; };
// char.js 讀的三個掛點：輕起命中 −5%、疲累累積 ×1.15；重起生命上限 ×0.85；借命咒的暫時上限
const curseHit = () => curseTier() >= 1 ? CU.hit : 0;
const curseFat = () => (curseTier() >= 1 ? CU.fat : 1) * wuMods().fatMult;   // 50 歲起疲累 ×1.15（forbid.js）
const curseHp = (v) => { v += lendV(); return curseTier() >= 2 ? Math.max(10, Math.round(v * CU.hpMul)) : v; };
const bkOf = (id) => { const b = SP[id].back; return b && b.bk ? Math.round(b.bk * (spPerk(id, 'bk') || 1)) : 0; };
function addBk(n) {
  const c = P.curse || (P.curse = { bk: 0, lend: null });
  c.bk = clamp(c.bk + n, 0, burstAt());
  if (c.bk >= burstAt()) curseBurst();
  P.hp = Math.min(P.hp, maxHp());
}
// 發作：扣上限 20% 的生命（最少留 1）、反噬值回 60
function curseBurst() {
  const d = Math.min(Math.round(maxHp() * CU.burstHp), Math.max(0, Math.ceil(P.hp) - 1));
  P.hp -= d; P.curse.bk = CU.after;
  log(mtx(MGS.burst, { n: d, after: CU.after }), 'bad'); UI.float(P.x, P.y, '發作', '#ff7a6b'); UI.stopAuto();
  if (typeof sickCatch === 'function') sickCatch('zhoushang', 1, 'curse');   // 發作就得咒傷（sick.js）
}
// 付氣那一下：立刻的反噬（咒法 25 起減半）＋反噬值
function payBack(id) {
  const b = SP[id].back; if (!b) return;
  const h = spPerk(id, 'back') || 1, out = [];
  if (b.hp) { const n = Math.min(Math.round(b.hp * h), Math.max(0, Math.ceil(P.hp) - 1)); P.hp -= n; out.push(mtx(MGS.backHp, { n })); }
  if (b.fat) { const n = Math.round(b.fat * h); P.fat = clamp(P.fat + n, 0, 100); out.push(mtx(MGS.backFat, { n })); }
  if (b.maxhp) {
    if (!P.curse) P.curse = { bk: 0, lend: null };
    const n = Math.round(b.maxhp * h); P.curse.lend = { v: lendV() + n, until: S.t + b.mins }; P.hp = Math.min(P.hp, maxHp());
    out.push(mtx(MGS.backMax, { h: b.mins / 60, n }));
  }
  if (out.length) log(mtx(MGS.back, { name: SP[id].name, list: out.join('、') }), 'bad');
  const n = bkOf(id); if (n) { addBk(n); log(mtx(MGS.bkAdd, { n, v: Math.round(bkNow()), m: burstAt() })); }
}
function bkPeek(id) {
  const n = bkOf(id); if (!n) return '';
  const v = Math.round(bkNow()), m = burstAt();
  return mtx(v + n >= m ? MGS.bkBurstNow : MGS.bkPeek, { n, v, to: v + n, m });
}

/* ---------- 回復（舊版 4.2）：醒著每小時 +0.5；睡床回滿、露宿 50%（沒火 30%）、打坐 25%；戰鬥中待機 +2 ---------- */
// tickPlayer 每步呼叫：反噬值每小時 −5（睡著也算）、借命咒到期、掌燈熄、醒著回氣
function magicTick(o) {
  const c = P.curse;
  if (c) { if (c.lend && c.lend.until <= S.t) { c.lend = null; log('借來的命還回去了，生命上限恢復。'); } if (c.bk > 0) c.bk = Math.max(0, c.bk - CU.decayH * STEP_H); }
  if (P.light && P.light <= S.t) { P.light = 0; log('掌心的光熄了。'); }
  if (!o.sleep && !P._camp && !P._sit) addQi(MG.REGEN.awakeH * STEP_H);
}
// 睡一覺（kind：bed 睡床、camp 露宿有火、cold 露宿沒火），frac＝睡滿的比例；反噬值另退（床 −30、露宿 −15）
function restQi(kind, frac) {
  if (P.curse && P.curse.bk > 0) P.curse.bk = Math.max(0, P.curse.bk - (kind === 'bed' ? CU.bed : CU.camp) * frac);
  addQi(maxQi() * MG.REGEN[kind] * frac);
}
// 打坐一小時：氣 +25%（調息 ×1.25、飽食不到 20 減半、咒噬・重減半）、疲累 −3；半路有危險就停，照坐了多久算
function sitQi() {
  if (!qiOn() || S.over || S.arrest) return;
  if (dangerNear()) return log(MGS.sitNo + '附近有敵人。', 'bad');
  const R = MG.REGEN, q0 = P.qi, t0 = S.t;
  P._sit = 1; passTime(MG.SIT.h * 60, { fat: MG.SIT.fat }); P._sit = 0;
  if (S.over) return;
  addQi(maxQi() * R.sit * (hasSkill('xi') ? R.sitXi : 1) * (P.sat < R.hungry ? R.sitHungry : 1) * (curseTier() >= 2 ? CU.sit : 1) * (S.t - t0) / 60);
  log(mtx(MGS.sit, { n: Math.round(P.qi - q0) }).replace('1 小時', S.t - t0 < 60 ? Math.round(S.t - t0) + ' 分鐘' : '1 小時'), 'good');
  UI.refresh();
}

/* ---------- 能不能放 ---------- */
const inFight = () => dangerNear();
const inShrine = () => BIN[K(P.x, P.y)] === BIDX.hy_shrine;   // 舊版 notIn shrine：神廟裡火類的術點不著
function spellFoes() { return S.ents.filter(e => !e.dead && isHostile(e) && !e.follow && mdist(e, P) <= SP_RANGE && los(P.x, P.y, e.x, e.y)); }
function spellWhy(id) {
  const sp = SP[id], fight = inFight();
  if (!knows(id)) return `還沒學會〈${sp.name}〉。`;
  if (sp.school === 'wu') return wuWhy(id);   // 霧的禁術（forbid.js）
  if (P._chant) return '你正在吟唱。';
  if (fight && !sp.when.combat) return `打鬥中放不了〈${sp.name}〉。`;
  if (!fight && !sp.when.field) return `〈${sp.name}〉要在打鬥中放。`;
  if (!fight && sp.when.field.dungeonOnly && outdoors()) return `〈${sp.name}〉只能在地城裡唸。`;
  if (fight && P.cds && P.cds[id] > 0) return `〈${sp.name}〉還要 ${P.cds[id]} 手。`;
  const q = fight ? spCost(id) : spCost(id, sp.when.field.use);
  if ((P.qi || 0) < q) return `${MGS.noQi}：〈${sp.name}〉要 ${q}。`;
  if (sp.fire && inShrine()) return MGS.shrine;
  if (fight && sp.target === 'foe' && !spellFoes().length) return `${SP_RANGE} 格內沒有看得到的敵人。`;
  return '';
}
const skillWhy = (k) => !hasSkill(k) ? `還沒學會${SKILL_TECH[k].name}。` : P.cds && P.cds[k] > 0 ? `${SKILL_TECH[k].name}還要 ${P.cds[k]} 手。` : '';

/* ---------- 打鬥中放（舊版 5.4）：付氣、設冷卻；吟唱 0 立刻生效，否則先唸完（P._chant）才生效，挨打可能斷 ---------- */
function castSpell(id, tgt) {
  const sp = SP[id], why = spellWhy(id); if (why) return log(why, 'bad');
  if (sp.school === 'wu') return wuCast(id, tgt);   // forbid.js
  if (!inFight()) return fieldCast(id);
  if (sp.target === 'foe' && !(tgt && spellFoes().includes(tgt))) tgt = spellFoes()[0];
  const q = spCost(id), C = spCast(id);
  addQi(-q); (P.cds || (P.cds = {}))[id] = (sp.cd || 0) + 1; payBack(id);
  if (S.over) return;
  if (!C) { if (sp.target === 'foe') UI.bump(P, Math.sign(tgt.x - P.x), Math.sign(tgt.y - P.y)); spellFx(id, tgt); return passTime(2, { w: actW(id) }); }
  P._chant = { id, tgt: tgt ? tgt.id : null, qi: q, left: C, all: C };
  log(`${mtx(MGS.chant, { name: sp.name })}（還要 ${Math.ceil(C / CHANT_STEP)} 步；挨打可能被打斷，走開就散）`);
  chantStep();
}
// 吟唱往前走一小段；唸完就生效，再算這一手的後搖
function chantStep() {
  const c = P._chant; if (!c) return;
  if (S.over) { P._chant = null; return; }
  const w = Math.min(CHANT_STEP, c.left); c.left -= w;
  UI.float(P.x, P.y, '吟', '#f2d45c');
  passTime(2, { w, chant: 1 });
  if (P._chant !== c || S.over) return;   // 被打斷、倒下
  if (c.left > 0) return;
  P._chant = null;
  const sp = SP[c.id];
  let e = null;
  if (sp.target === 'foe') {
    const fs = spellFoes(); e = fs.find(x => x.id === c.tgt) || fs[0];
    if (!e) { addQi(c.qi * MG.INTERRUPT.refund); log(mtx(MGS.wasted, { name: sp.name })); return UI.refresh(); }
    UI.bump(P, Math.sign(e.x - P.x), Math.sign(e.y - P.y));
  }
  spellFx(c.id, e); passTime(2, { w: actW(c.id) });
}
// 吟唱中真的扣到生命（foeAct 呼叫）：重擊必斷，其他照公式擲；斷了退一半氣
function chantHurt(d, heavy) {
  const c = P._chant; if (!c) return;
  const I = MG.INTERRUPT, id = c.id;
  const p = clamp(I.base + d / maxHp() * I.dmgK - (attrVal('xin') - 10) * I.xinK - profLv(spProf(id)) * I.profK - (spPerk(id, 'cut') || 0), I.min, I.max);
  if (!heavy && rnd() >= p) return;
  P._chant = null; addQi(c.qi * I.refund);
  log(mtx(MGS.broke, { name: SP[id].name }), 'bad'); UI.float(P.x, P.y, '打斷', '#ff7a6b');
}
// 吟唱中做了別的事（走開、出手、吃東西）＝放棄，一樣退一半氣（第二版自訂：舊版吟唱時不能動）
function chantQuit() {
  const c = P._chant; P._chant = null; addQi(c.qi * MG.INTERRUPT.refund);
  log(`你停下吟唱，〈${SP[c.id].name}〉散掉一半的氣。`);
}
function healFx(sp, f, pw) {
  const d = Math.max(0, Math.min(maxHp() - P.hp, Math.round(f.base + (f.kp || 0) * pw)));
  P.hp += d; log(mtx(MGS.heal, { name: sp.name, d }), 'good'); UI.float(P.x, P.y, '+' + d, '#8fd07f');
  if (f.unbleed && P.bleed > 0) { P.bleed = 0; log(MGS.unbleed); }
}
// 打鬥中的效果（舊版 resolve）。e＝目標（自己的術沒有）
function spellFx(id, e) {
  const sp = SP[id], pw = spPower(id), pr = spProf(id);
  for (const f of sp.fx) {
    if (f.k === 'dmg') {
      if (!e || e.dead || e.hp <= 0) continue;
      let d = f.base + (f.kp || 0) * pw;
      if (!f.noArmor && !(e.brk > 0)) d -= foeArmor(e) / 2;
      if (e.guard) d *= 0.5;
      d = Math.max(1, Math.round(d)); e.hp -= d;
      UI.float(e.x, e.y, '-' + d, '#f2d45c'); UI.flash(e);
      log(mtx(sp.hitTxt || MGS.hit, { name: sp.name, foe: eName(e), d }) + '。', 'good');
      if (e.hp <= 0) { gainProf(pr, MG.XP.kill, foeLv(e)); if (downable(e)) knockDown(e, 'fight', 1); else foeDown(e); }
    } else if (f.k === 'stagger') {
      const E = e && e.k === 'mon' ? FOE[e.mon] : null;
      if (!E || e.dead || e.hp <= 0 || (f.only === 'beast' && !E.beast)) continue;
      if (f.p !== undefined && rnd() >= f.p) continue;
      if (E.boss && f.bossRes && rnd() < f.bossRes) { log(mtx(MGS.stagNo, { foe: eName(e) })); continue; }
      stagger(e); log(mtx(MGS.stag, { foe: eName(e) }), 'good');
    } else if (f.k === 'heal') healFx(sp, f, pw);
  }
  gainProf(pr, MG.XP.combat, e ? foeLv(e) : 0);
}

/* ---------- 戰外放（舊版 5.5）：一步＝5 分鐘；半路有危險靠近就斷、退一半氣 ---------- */
function fieldCast(id) {
  const sp = SP[id], F = sp.when.field;
  if (F.as === 'kindle') return kindle(id, F);
  const q = spCost(id, F.use);
  addQi(-q); payBack(id);
  const steps = Math.max(1, Math.round(F.steps * (spPerk(id, 'cast') || 1)));
  log(mtx(MGS.chant, { name: sp.name }));
  const ok = passTime(steps * MG.STEP, {});
  if (S.over) return;
  if (!ok) { addQi(q * MG.INTERRUPT.refund); log(mtx(MGS.broke, { name: sp.name }), 'bad'); return UI.refresh(); }
  for (const f of sp.fx) {
    if (f.k === 'heal') healFx(sp, f, spPower(id));
    else if (f.k === 'recall') { dunRecall(); log(mtx(SHL_DATA.DUN_STR.log.recall, { name: '亂葬古窯' }), 'good'); }   // 引歸咒（dun_room.js）
    else if (f.k === 'light') {
      const mins = (profLv(spProf(id)) >= 50 && f.steps50 ? f.steps50 : f.steps) * MG.STEP;
      P.light = S.t + mins;
      if (typeof lightAdd === 'function') lightAdd('zhangdeng', f.add, mins);   // 地城照明（V2-Q 提供）
      log(mtx(MGS.light, { h: mins / 60 }), 'good');
    }
  }
  gainProf(spProf(id), MG.XP.field, sp.lv || 0);
  UI.refresh();
}
// 祝火生火：照露宿的生火規則，只是不用火折子
function kindle(id, F) {
  const q = spCost(id, F.use), L = SHL_DATA.CAMP.LIGHT;
  // shortcut: 不改 camp.js（V2-R 在改），先塞一個火折子讓 campLight 用掉，沒生成就拿回來；camp.js 之後可以加「不用火折子」的參數
  addItem('tinder', L.tinder);
  if (!campLight()) { takeItems('tinder', L.tinder); return; }
  addQi(-q); log(MGS.kindle, 'good'); gainProf(spProf(id), MG.XP.field, SP[id].lv || 0); UI.refresh();
}

/* ---------- 學（舊版 8.4） ---------- */
function learnSpell(id, how) {
  if (knows(id)) return false;
  return learnSk(id, how === 'page' ? 'book' : 'teach', mtx(how === 'page' ? MGS.pageRead : MGS.learned, { name: SP[id].name }));   // 氣條、P.spells、上技能列都在 learnSk
}
// 背包裡「研讀」殘頁（學術，要該派熟練到 lv）或殘卷（學技能，沒有門檻）。不花時間（照舊版）
function readScroll(idx) {
  const it = P.inv[idx], D0 = SHL_DATA.ITEMS[it.id] || {};
  if (D0.spell) {
    const id = D0.spell, sp = SP[id];
    if (sp.school === 'wu') return wuRead(idx, id);   // 霧經殘頁：侵蝕 10 以上才看得懂，看懂了按兩次才學（forbid.js）
    if (!spellOk(id)) return log(`頁上寫的是〈${sp.name}〉，現在還用不上。`);
    if (knows(id)) return log(mtx(MGS.already, { name: sp.name }));
    if (profLv(spProf(id)) < (sp.lv || 0)) return log(`頁上的〈${sp.name}〉你還看不懂：${mtx(MGS.learnLack.prof, { p: PROF[spProf(id)].name, n: sp.lv })}。`, 'bad');
    removeItem(idx, 1); learnSpell(id, 'page');
  } else if (D0.skill) {
    const k = D0.skill, Kd = SHL_DATA.SKILLS[k];
    if (hasSkill(k)) return log(`已習得「${Kd.name}」。`);
    removeItem(idx, 1); learnSk(k, 'book', `研讀殘卷，習得「${Kd.name}」：${Kd.desc}`);
  } else return log(`${ITEMS[it.id].n}上的字看不清楚。`);
  UI.refresh();
}
// 教祝：照舊版各術的師承——祝火是窯幫（老礦工，把頭以上）、止血祝是懸壺社（白朮大夫，社徒以上）、掌燈祝舊版是義莊，第二版由啞伯教。
// 價錢（20、20、15）照舊版，門檻照術的 lv 與師承的 rank
const ZHU_TEACH = { np_yabo: ['zhangdeng'], np_miner: ['zhuhuo'], np_baizhu: ['zhixue'] };
const zhuSrc = (id) => SP[id].src.find(s => s.teach);
// 師承的條件（行會階級）：請教小卡上「差什麼」那一欄（skill_shu.js 的 why）
function zhuRankWhy(id) { const r = zhuSrc(id).rank; return r && guildRank(r[0]) < r[1] ? `要${GUILD[r[0]].n}${guildRankName(r[0], r[1])}以上才教` : ''; }
function teachWhy(id) {
  const sp = SP[id], cost = zhuSrc(id).cost;
  if (knows(id)) return '已經會了';
  if (zhuRankWhy(id)) return zhuRankWhy(id);
  if (profLv('zhufa') < (sp.lv || 0)) return mtx(MGS.learnLack.prof, { p: PROF.zhufa.name, n: sp.lv });
  if (P.gold < cost) return MGS.learnLack.silver;
  return '';
}
function teachZhu(id) {
  const why = teachWhy(id); if (why) return why;
  P.gold -= zhuSrc(id).cost; learnSpell(id); UI.refresh(); return '';
}
