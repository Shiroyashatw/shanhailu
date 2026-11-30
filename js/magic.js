/* 《山海錄》DEV-MAGIC-a 氣與祝、DEV-MAGIC-b 咒與反噬（5.6；Q2 甲：發作得病「咒傷」，病在 js/sick_data.js）（依據 docs/specs/SPEC-MAGIC.md v0.2 第 4、5.3–5.5、6、8.4、10.5、11.5 節；Q1 甲、Q3 甲、Q4 乙）
 * 資料在 js/magic_data.js。本檔：氣的上限與回復（睡床、露宿、打坐、醒著、戰鬥中待機）、戰鬥施術（行動條的 use 與 cast：吟唱與打斷、護盾）、
 * 戰外施術、學術（師承、殘頁）、掌燈祝的趕路修正、右欄與面板的畫面片段。
 * DEV-MAGIC-c 符：useFu（戰鬥中當道具、戰外臨摹）、製符的入口鈕、窯邊廬教歸途符譜、人物頁的符譜、自己畫的符的賣價封頂（技能表在 js/craft_fu.js）。
 * DEV-MAGIC-d 霧（禁術，第 7 節）：施術與確認框、永久代價（年齡、手、失味、霧蝕）、查表 mods()、妖術、懂行的人說破、老死、殘頁、徵兆牌、墓誌銘。
 * 沒學過任何術（S.spells 不存在或空）時：不建欄位、不擲任何骰、畫面不出任何東西，行為跟沒有這一檔一樣。
 * 存檔（缺欄位＝沒學過；不做舊檔相容）：S.spells [id]、S.qi、S.magic { light: 照明到期的時刻 }；S.curse { bk, lend: { v, until } }（第一次放咒才建）；戰鬥中 c.chant { id, tgt, qi }、c.shield { v, beats }。
 * 地城（SPEC-DUN 5.6）：SHL_DUN.channel(n, onDone, onBreak) 在就用它吟唱；掌燈祝另呼叫 SHL_DUN.lightSpell(步數)（DEV-MAGIC-e）；引歸咒另要 SHL_DUN.recall()（撤出流程、不必站樓梯），兩個都在才出現。
 *   照明給地城讀：SHL_MAGIC.light(t) → 0｜2。
 */
'use strict';

window.SHL_MAGIC = (function () {
  const G = window.SHL, D = window.SHL_DATA, TM = window.SHL_TIME, AT = window.SHL_ATB;
  if (!G || !D.SPELLS) return null;
  const K = G._k, M = D.MAGIC, SP = D.SPELLS, STR = D.MAGIC_STR;
  const S = () => K.S;
  const tx = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v && v[k] !== undefined ? v[k] : m));
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const r4 = (x) => Math.round(x * 1e4) / 1e4;
  const DUN = () => window.SHL_DUN || null;

  // ================= 會什麼、氣 =================
  const known = () => (S() && S().spells) || [];
  const on = () => known().length > 0;
  const qiOn = () => known().some((id) => M.QI.schools.includes(SP[id].school)); // 4.1：只會符、只學過禁術的人沒有氣條
  function maxQi() {
    const s = S(); let v = M.QI.base;
    M.QI.attrs.forEach((a) => (v += K.attrVal(a)));
    v += Math.floor(Math.max(...M.QI.profs.map((p) => K.profLv(p))) / M.QI.profDiv);
    Object.keys(s.equip).forEach((k) => { const eq = s.equip[k]; if (eq && typeof eq === 'object') v += K.eqBase(eq).qi || 0; });
    return v + G.affixSum('qi');
  }
  const qi = () => (qiOn() ? S().qi || 0 : 0);
  function addQi(n) { const s = S(); if (!qiOn()) return 0; const a = s.qi || 0; s.qi = r4(clamp(a + n, 0, maxQi())); return s.qi - a; }
  const profOf = (id) => ({ zhu: 'zhufa', zhou: 'zhoufa' })[SP[id].school];
  const plv = (id) => (profOf(id) ? K.profLv(profOf(id)) : 0);
  const perk = (id, k) => { const P = M.PERK[profOf(id)]; return P && P[k] && plv(id) >= P[k][0] ? P[k][1] : null; };
  // 6.2 術力 P = floor(熟練 ÷ 5) + (主素質 − 10) + 詞綴「術力」
  function power(id) { const p = profOf(id); return p ? Math.floor(K.profLv(p) / 5) + (K.attrVal(D.PROFS.find((x) => x.id === p).attr) - 10) + G.affixSum('shu') : 0; }
  const cost = (id, use) => Math.round(((use || SP[id].use).qi || 0) * (perk(id, 'qi') || 1));
  const castOf = (id) => Math.round(AT.act(id).cast * (perk(id, 'cast') || 1));

  // ================= 咒的反噬（5.6） =================
  const CU = M.CURSE;
  const cur = () => (S() && S().curse) || null;
  const bk = () => (cur() ? cur().bk : 0);
  const burstAt = () => (K.profLv('zhoufa') >= M.PERK.zhoufa.burst[0] ? M.PERK.zhoufa.burst[1] : CU.burst);
  const tier = () => { const v = bk(); return v >= CU.heavy ? 2 : v >= CU.light ? 1 : 0; };
  const lendV = () => { const l = cur() && cur().lend; return l && l.until > S().t ? l.v : 0; };
  // 這個咒會加多少反噬值（咒法 15 起 ×0.8）
  const bkOf = (id) => { const b = SP[id].back; return b && b.bk ? Math.round(b.bk * (perk(id, 'bk') || 1)) : 0; };
  function addBk(n) {
    const s = S(); if (!s.curse) s.curse = { bk: 0, lend: null };
    s.curse.bk = r4(clamp(s.curse.bk + n, 0, burstAt()));
    if (s.curse.bk >= burstAt()) burst();
    s.hp = Math.min(s.hp, K.maxHp()); // 進「重」時上限 ×0.85
  }
  // 發作：扣上限 20% 的生命（最少留 1）、反噬值回 60、得咒傷（已經有就轉重）
  function burst() {
    const s = S(), d = Math.min(Math.round(K.maxHp() * CU.burstHp), Math.max(0, s.hp - 1));
    s.hp -= d; s.curse.bk = CU.after;
    K.log(tx(STR.burst, { n: d, after: CU.after }), 'bad');
    if (s.combat) K.cb.fx({ t: 'p_text', text: '發作', bad: true });
    const SK = window.SHL_SICK; if (SK && SK.give) SK.give(CU.sick, 'curse');
  }
  // 付氣那一步：立刻的反噬（咒法 25 起減半）＋反噬值
  function payBack(id) {
    const s = S(), b = SP[id].back; if (!b) return;
    const h = perk(id, 'back') || 1, out = [];
    if (b.hp) { const n = Math.min(Math.round(b.hp * h), Math.max(0, s.hp - (s.combat && s.combat.ctx.spar ? Math.ceil(K.maxHp() * 0.2) : 1))); s.hp -= n; out.push(tx(STR.backHp, { n })); } // DEV-MAGIC-e：比武時不讓反噬把你扣到判輸線下
    if (b.fat) { const n = Math.round(b.fat * h); s.fat = clamp(s.fat + n, 0, 100); out.push(tx(STR.backFat, { n })); }
    if (b.maxhp) {
      if (!s.curse) s.curse = { bk: 0, lend: null };
      const n = Math.round(b.maxhp * h); s.curse.lend = { v: lendV() + n, until: s.t + b.mins }; s.hp = Math.min(s.hp, K.maxHp());
      out.push(tx(STR.backMax, { h: b.mins / 60, n }));
    }
    if (out.length) K.log(tx(STR.back, { name: SP[id].name, list: out.join('、') }), 'bad');
    const n = bkOf(id); if (n) { addBk(n); K.log(tx(STR.bkAdd, { n, v: Math.round(bk()), m: burstAt() })); }
  }
  // 施術前看得到：這一下加多少、離發作還差多少
  function bkPeek(id) {
    const n = bkOf(id); if (!n) return '';
    const v = Math.round(bk()), m = burstAt();
    return tx(v + n >= m ? STR.bkBurstNow : STR.bkPeek, { n, v, to: v + n, m });
  }
  // 掛點（沒放過咒＝都是原值）：命中、疲累累積、生命上限
  const hitAdd = () => (tier() >= 1 ? CU.hit : 0);
  const hpAdd = () => (cur() ? lendV() : 0);
  const hpMult = () => (tier() >= 2 ? CU.hpMul : 1);
  TM.mod('fatMult', () => (K.S && tier() >= 1 ? CU.fat : 1));
  // 吃藥（useItem 呼叫，戰鬥外）：氣 +；主性安神、強度中以上（＝對症咒傷的強度）反噬值 −20
  function medUsed(it, u) {
    if (u.qi && qiOn()) { const n = addQi(u.qi); K.log(tx(STR.qiItem, { n: Math.round(n * 10) / 10 }), 'good'); }
    const SK = window.SHL_SICK; if (!bk() || !SK) return;
    if (SK.cureTier(CU.sick, SK.medOf(it)) >= CU.medTier) { S().curse.bk = r4(Math.max(0, bk() - CU.med)); K.log(tx(STR.medBk, { n: CU.med }), 'good'); }
  }
  function bkChip() {
    if (!bk()) return '';
    const t = tier(), st = [STR.bkNone, STR.bkLight, STR.bkHeavy][t];
    return '<span class="stc skc sk-' + (t >= 2 ? 'severe' : 'light') + '" data-testid="st-bk" title="' + esc(tx(STR.bkTip, { v: Math.round(bk()), m: burstAt(), st })) + '"><b>噬</b><i>' + Math.round(bk()) + '</i></span>';
  }

  // ================= 回復（4.2） =================
  // time.slice 帶 rest（整段的比例按 frac 攤）：睡床回滿、露宿 50%／30%、打坐 25%；其餘的時間算醒著 +0.5／小時
  TM.on('time.slice', (e) => {
    const s = S();
    // 反噬值：每小時 −5（睡著也算）；睡床一夜另 −30、露宿另 −15（按切片攤）
    if (s && s.curse) {
      const c = s.curse; if (c.lend && c.lend.until <= s.t) c.lend = null;
      if (c.bk > 0) c.bk = r4(Math.max(0, c.bk - CU.decayH * (e.t1 - e.t0) / 60 - (e.rest === 'bed' ? CU.bed : e.rest === 'camp' || e.rest === 'cold' ? CU.camp : 0) * (e.frac || 0)));
    }
    if (!qiOn()) return;
    const R = M.REGEN;
    if (!e.rest) return addQi(R.awakeH * (e.t1 - e.t0) / 60);
    let r = R[e.rest] || 0;
    if (e.rest === 'sit') r *= (s.skills.includes('xi') ? R.sitXi : 1) * (s.food < R.hungry ? R.sitHungry : 1) * (tier() >= 2 ? CU.sit : 1);
    addQi(maxQi() * r * e.frac);
  });
  function waitQi() { const n = addQi(M.REGEN.wait); return n > 0 ? tx(STR.wait, { n: Math.round(n * 10) / 10 }) : ''; }

  // ================= 戰鬥（5.4） =================
  function combatActs() {
    const c = S().combat; if (!c || !on()) return [];
    return known().filter((id) => SP[id].when.combat && !(id === 'duanwu' && mods().right)).map((id) => { // 兩手都廢：斷霧掌消失
      const sp = SP[id], cd = c.cds[id] || 0, q = cost(id), pk = bkPeek(id);
      if (isWu(id)) { // DEV-MAGIC-d 禁術：一場一次；還魂霧只在生命 ≤25% 時能用；不耗氣
        const used = (c.forbidUsed || []).includes(id), spar = sp.only && c.ctx.spar, low = sp.only && S().hp > K.maxHp() * sp.only.hpBelow; // DEV-MAGIC-e：比武不致死，還魂霧不能用
        return { id, kind: 'spell', name: sp.name, ic: sp.ic, g: sp.g, cd: 0, disabled: used || spar || low, desc: sp.desc + (used ? '・' + STR.wuUsed : spar ? '・' + STR.wuSpar : low ? '・' + STR.wuHigh : '') };
      }
      return { id, kind: 'spell', name: sp.name, ic: sp.ic, g: sp.g, cd, qi: q, disabled: cd > 0 || qi() < q,
        desc: sp.desc + '（氣 ' + q + (castOf(id) ? '、吟唱 ' + castOf(id) : '') + '、冷卻 ' + (sp.cd || 0) + '）' + (pk ? '・' + pk : '') + (qi() < q ? '・' + STR.noQi : '') };
    });
  }
  function ready(id) { const a = combatActs().find((x) => x.id === id); return !!(a && !a.disabled); }
  const lvOf = (e) => D.ENEMIES[e.id].lv;
  function resolve(id, e) {
    const s = S(), c = s.combat, sp = SP[id], P = power(id), cb = K.cb, foe = e && e.name;
    sp.fx.forEach((f) => {
      if (f.k === 'dmg') {
        if (!e || e.hp <= 0) return;
        if (!f.sure && K.rnd() > cb.hitChance()) { K.log('〈' + sp.name + '〉落空了。'); cb.fx({ t: 'p_miss', i: e.idx }); return; }
        let d = f.base + (f.kp || 0) * P + (f.kCorrupt || 0) * (s.corrupt || 0);
        if (!f.noArmor && !(e.brk > 0)) d -= e.armor / 2;
        if (e.guard) d *= 0.5;
        d = Math.max(1, Math.round(d)); e.hp -= d;
        K.log(tx(sp.hitTxt || STR.hit, { name: sp.name, foe, d }), 'good'); cb.fx({ t: 'p_hit', i: e.idx, d, hp: Math.max(0, e.hp), kind: 'fu' });
        if (e.hp <= 0) { K.gainProf(profOf(id), M.XP.kill, lvOf(e)); cb.kill(e); }
      } else if (f.k === 'stagger') {
        const E = e && D.ENEMIES[e.id];
        if (!E || e.hp <= 0 || (f.only === 'beast' && !E.beast)) return;
        if (f.p !== undefined && K.rnd() >= f.p) return;
        if (E.boss && f.bossRes && K.rnd() < f.bossRes) { K.log(tx(STR.stagNo, { foe })); return; }
        e.stag = 1; e.charged = false; K.log(tx(sp.stagTxt || STR.stag, { foe }), 'good'); cb.fx({ t: 'e_text', i: e.idx, text: '失衡' });
      } else if (f.k === 'heal') {
        const mh = K.maxHp(), d = Math.min(mh - s.hp, f.full ? mh : Math.round(f.base + (f.kp || 0) * P));
        s.hp += Math.max(0, d); K.log(tx(STR.heal, { name: sp.name, d: Math.max(0, d) }), 'good');
        if (c) cb.fx({ t: 'p_heal', d: Math.max(0, d), php: s.hp });
        if (c && f.unbleed && c.bleed) { c.bleed = 0; K.log(STR.unbleed); }
        if (c && f.unpoison) c.poison = 0;
      } else if (f.k === 'shield' && c) c.shield = { v: Math.round(f.base + (f.kp || 0) * P), beats: f.beats };
      else if (f.k === 'bleed' && e && e.hp > 0) e.bleed = f.beats;
      else if (f.k === 'qi') addQi(f.v);
    });
    if (c) K.gainProf(profOf(id), M.XP.combat, e ? lvOf(e) : 0); // 6.1：戰鬥中放一次 3（難度＝敵人 lv），擊殺另 +4；自己的術 e 只用來算難度
  }
  // 付氣、設冷卻；cast=0 立刻結算；cast>0 吟唱：你的條 = 100 − C，不減冷卻、不加手數，推進到你的條再滿時自動生效（不等輸入）
  function cast(id, tgt) {
    if (isWu(id)) return castWu(id, tgt);
    const s = S(), c = s.combat, sp = SP[id], cb = K.cb, q = cost(id), C = castOf(id);
    addQi(-q); c.cds[id] = (sp.cd || 0) + 1; payBack(id);
    if (!C) { resolve(id, tgt); return cb.hand(AT.act(id).w); }
    K.log(tx(STR.chant, { name: sp.name })); cb.fx({ t: 'p_text', text: '吟' });
    c.chant = { id, tgt: tgt.idx, qi: q }; c.atb.you.b = 100 - C;
    if (!cb.settle()) cb.advance();
    const c2 = s.combat;
    if (!c2) { if (!s.dead && c.chant) { addQi(q * M.INTERRUPT.refund); K.log(tx(STR.wasted, { name: sp.name })); } return K.commit(); } // 全滅（流血等）＝作廢、退一半氣
    if (!c2.chant) return K.commit(); // 被打斷：條維持，照常等你輸入
    const ch = c2.chant; c2.chant = null;
    const e = c2.enemies[ch.tgt] && c2.enemies[ch.tgt].hp > 0 ? c2.enemies[ch.tgt] : c2.enemies.find((x) => x.hp > 0);
    resolve(id, e);
    return cb.hand(AT.act(id).w);
  }
  // 吟唱中真的被扣到生命（enemyAct 呼叫）：重擊必斷，其他照公式擲
  function interruptP(d) {
    const I = M.INTERRUPT, id = S().combat.chant.id;
    return clamp(I.base + (d / K.maxHp()) * I.dmgK - (K.attrVal('xin') - 10) * I.xinK - plv(id) * I.profK - (perk(id, 'cut') || 0), I.min, I.max);
  }
  function hurt(d, heavy) {
    const c = S().combat, ch = c && c.chant; if (!ch) return;
    if (!heavy && K.rnd() >= interruptP(d)) return;
    c.chant = null; addQi(ch.qi * M.INTERRUPT.refund);
    K.log(tx(STR.broke, { name: SP[ch.id].name }), 'bad'); K.cb.fx({ t: 'p_text', text: '打斷', bad: true });
  }
  function absorb(d, e) {
    const c = S().combat, sh = c.shield, take = Math.min(sh.v, d);
    sh.v -= take; if (sh.v <= 0) c.shield = null;
    if (d - take <= 0) { K.log(tx(STR.blocked, { foe: e.name })); K.cb.fx({ t: 'e_miss', i: e.idx }); }
    return d - take;
  }

  // ================= 戰外施術（5.5） =================
  const inDun = () => { const X = DUN(); return !!(X && X.cur && X.cur()); };
  const dunCh = () => { const X = DUN(); return X && X.channel ? X : null; };
  // 這個術現在能不能出現在面板上（地城專用的術：地城那邊的接口在才出現）
  function shown(id) { const F = SP[id].when.field; if (!F) return false; if (F.dungeonOnly) return !!(dunCh() && DUN().recall); return true; }
  function fieldWhy(id) {
    const s = S(), sp = SP[id], F = sp.when.field;
    if (!known().includes(id) || !shown(id)) return STR.notHere.replace('{name}', sp.name);
    if (s.combat || s.event || s.dead || s.scene === 'loot' || s.scene === 'naming' || s.scene === 'origin') return STR.busy;
    if (F.dungeonOnly && !inDun()) return STR.dunOnly;
    if (F.as === 'kindle' && s.scene !== 'wild' && !(sp.when.notIn || []).some((b) => K.inBld(b))) return tx(STR.notHere, { name: sp.name });
    return '';
  }
  // Q4 乙：神廟、祠裡的火類術點不著，不扣氣、不花時間
  const inShrine = (id) => (SP[id].when.notIn || []).some((b) => K.inBld(b));
  function fieldCast(id) {
    const s = S(), sp = SP[id], F = sp.when.field;
    const why = fieldWhy(id); if (why) { K.log(why, 'bad'); return K.emit(); }
    if (inShrine(id)) { K.log(STR.shrine, 'bad'); return K.emit(); }
    const q = cost(id, F.use);
    if (qi() < q) { K.log(STR.noQi, 'bad'); return K.emit(); }
    if (F.as === 'kindle') { // 祝火生火：照營火規則，只是不用火折子
      const li = G.lightInfo({ spell: true });
      if (s.fire || !li.ok) { K.log(tx(STR.kindleNo, { why: s.fire ? '營火已經燒著了' : li.block ? li.blockText : li.lack.join('、') }), 'bad'); return K.emit(); }
      addQi(-q); K.log(STR.kindle); G.lightFire({ spell: true }); if (s.fire) K.gainProf(profOf(id), M.XP.field, sp.lv || 0); return;
    }
    addQi(-q); payBack(id);
    const steps = Math.max(1, Math.round(F.steps * (perk(id, 'cast') || 1)));
    const done = () => { if (s.dead) return; fieldFx(id); K.gainProf(profOf(id), M.XP.field, sp.lv || 0); K.commit(); };
    const broke = () => { addQi(q * M.INTERRUPT.refund); K.log(tx(STR.broke, { name: sp.name }), 'bad'); K.commit(); };
    if (inDun()) { if (dunCh()) return DUN().channel(steps, done, broke); K.log(STR.busy, 'bad'); return K.emit(); }
    K.passTime(steps * M.STEP / 60, { fat: 0 });
    done();
  }
  function fieldFx(id) {
    const s = S(), sp = SP[id];
    sp.fx.forEach((f) => {
      if (f.k === 'heal') { const mh = K.maxHp(), d = Math.max(0, Math.min(mh - s.hp, Math.round(f.base + (f.kp || 0) * power(id)))); s.hp += d; K.log(tx(STR.heal, { name: sp.name, d }), 'good'); }
      else if (f.k === 'light') { const st = plv(id) >= 50 && f.steps50 ? f.steps50 : f.steps; s.magic = s.magic || {}; s.magic.light = s.t + st * M.STEP; if (inDun() && DUN().lightSpell) DUN().lightSpell(st); K.log(tx(STR.light, { h: st * M.STEP / 60 }), 'good'); } // DEV-MAGIC-e：地城的照明值 +2（跟提燈取一個）
      else if (f.k === 'recall') { K.log(STR.recall, 'good'); DUN().recall(); }
    });
  }
  // 照明（給地城讀）與野外趕路：掌燈祝亮著時，黃昏、夜裡出發的路險 ×0.75（routeRisk 唯一公式，路線預覽看得到）
  const light = (t) => { const s = S(), m = s && s.magic; return m && m.light > (t === undefined ? s.t : t) ? 2 : 0; };
  TM.mod('riskMul', (c) => (c.kind === 'walk' && light(c.t) && M.LIGHT.phases.includes(TM.phaseOf(c.t)) ? M.LIGHT.mul : 1));
  // 打坐 1 小時：氣 +25%（調息 ×1.25、飢餓減半）、疲累 −3
  function sit() {
    const s = S(); if (!qiOn()) return;
    if (s.combat || s.event || s.dead || s.scene === 'loot') { K.log(STR.busy, 'bad'); return K.emit(); }
    const q0 = qi(), end = () => { K.log(tx(STR.sit, { n: Math.round(qi() - q0) }), 'good'); K.commit(); };
    if (inDun()) { if (!dunCh()) { K.log(STR.sitNo, 'bad'); return K.emit(); } return DUN().channel(M.SIT.steps, () => { addQi(maxQi() * M.REGEN.sit); end(); }, () => K.commit()); }
    K.passTime(M.SIT.h, { fat: M.SIT.fat, rest: 'sit' });
    end();
  }

  // ================= 學術（8.4） =================
  function learn(id, how) {
    const s = S(); if (known().includes(id)) return false;
    const first = !qiOn();
    s.spells = known().concat(id); if (first && qiOn()) s.qi = maxQi(); // 學會第一個祝或咒：氣條出現、滿的
    if (!s.magic) s.magic = { light: 0 };
    K.log(tx(how === 'page' ? STR.pageRead : STR.learned, { name: SP[id].name }), 'good');
    return true;
  }
  function readPage(i) {
    const s = S(), it = s.pack[i], id = it && D.ITEMS[it.k].spell; if (!id) return false;
    if (known().includes(id)) { K.log(tx(STR.already, { name: SP[id].name })); return false; }
    if (isWu(id)) return readWu(i, id); // DEV-MAGIC-d：霧經殘頁
    if (plv(id) < (SP[id].lv || 0)) { K.log(tx(STR.learnLack.prof, { p: profName(id), n: SP[id].lv }), 'bad'); return false; }
    if (--it.n <= 0) s.pack[i] = null;
    return learn(id, 'page');
  }
  const R = () => window.SHL_ROUTE;
  const yzOpen = () => { const C = D.GRAVE, s = S(); if (!C || s.loc !== C.NODE || s.scene !== 'wild') return false; const m = TM.minOfDay(s.t), y = s.yard && s.yard[C.SITE]; return m >= C.YZ_HOURS[0] && m < C.YZ_HOURS[1] && !(y && y.keeper === 'dead'); };
  // where：街上的 NPC id、建築 id、或 'yizhuang'（窯邊廬）→ 這裡教的 [{ id, src }]
  function teachers(where) {
    const out = [];
    Object.keys(SP).forEach((id) => (SP[id].src || []).forEach((src) => {
      if (!src.teach) return;
      const hit = src.teach === 'yizhuang' ? where === 'yizhuang' && yzOpen() : src.teach === where || (src.at && src.at.includes(where));
      if (hit) out.push({ id, src });
    }));
    return out;
  }
  // 學習門檻：師承寫了 req.prof 就照它，否則照術的 lv（lv 不再擋施放：只學了一個門檻高的術的人不會卡死）
  const profName = (id) => D.PROFS.find((p) => p.id === profOf(id)).name;
  function lack(src, id) {
    const s = S(), L = STR.learnLack, q = src.req || {}, need = q.prof !== undefined ? q.prof : SP[id].lv || 0;
    if (src.rank && !(R() && R().rankOf(src.rank[0]) >= src.rank[1])) return tx(L.rank, { f: (D.ROUTES && D.ROUTES[src.rank[0]] && D.ROUTES[src.rank[0]].short) || '' });
    if (need && plv(id) < need) return tx(L.prof, { p: profName(id), n: need });
    if (q.grudge !== undefined && (s.yzGrudge || 0) > q.grudge) return L.grudge;
    if (q.karma && !q.karma.includes((s.karma && s.karma.tier) || 'normal')) return L.karma;
    if (s.silver < src.cost) return L.silver;
    return '';
  }
  function teach(where, id) {
    const t = teachers(where).find((x) => x.id === id); if (!t || known().includes(id)) return false;
    const why = lack(t.src, id); if (why) { K.log(why, 'bad'); K.emit(); return false; }
    S().silver -= t.src.cost; learn(id); K.commit(); return true;
  }
  // 亂葬古窯首領 30% 掉祝火殘頁（世界擲骰，不吃 S.rng；已經會或身上有就不掉）
  TM.on('combat.win', (e) => {
    const P = M.PAGE_DROP, s = S(), ctx = e.ctx || {};
    if (ctx.node !== P.node || !e.enemies.some((x) => x.id === P.boss) || known().includes(D.ITEMS[P.page].spell) || K.countItem(P.page)) return;
    if (K.wrnd('mg:page:' + P.page, K.dayOf(s.t), s.t) < P.p) e.gains.push({ k: P.page, n: 1 });
  });

  // ================= DEV-MAGIC-c 符（5.1、8.1、9.1）：戰鬥中當道具用（game.js useItem 轉來），瞬發、不耗氣、誰都能用、不給熟練 =================
  const FU = () => { const C = window.SHL_CRAFT; return C && C.skills().includes('fu') ? C : null; }; // 製符的技能表（js/craft_fu.js）沒載＝沒有製符
  const fuUse = (it) => (it.m ? it.m.use : D.ITEMS[it.k].use) || {};
  const fuCombat = (u) => !!(SP[u.spell] && SP[u.spell].when.combat);
  function useFu(i, inCombat) {
    const s = S(), it = s.pack[i], u = fuUse(it), sp = SP[u.spell], c = s.combat, name = (it.m && it.m.name) || D.ITEMS[it.k].name;
    if (!c || !inCombat) return copyFu(it, u, name);
    const alive = c.enemies.filter((e) => e.hp > 0), e = c.enemies[c.target] && c.enemies[c.target].hp > 0 ? c.enemies[c.target] : alive[0];
    sp.fx.forEach((f) => {
      if (f.k === 'stagger' && e) {
        if (D.ENEMIES[e.id].boss && f.bossRes && K.rnd() < f.bossRes) { K.log(tx(STR.fuStagNo, { name, foe: e.name })); return; }
        e.stag = Math.max(e.stag || 0, 1); e.charged = false; // 失衡；蓄力、吟唱的意圖在 atbSettle 的 stagNow 重抽（打斷）
        K.log(tx(STR.fuStag, { name, foe: e.name }), 'good'); K.cb.fx({ t: 'e_text', i: e.idx, text: '定魄' });
      } else if (f.k === 'shield') {
        const v = M.PAPER[u.tier] || M.PAPER['中']; c.shield = { v, beats: f.beats };
        K.log(tx(STR.fuShield, { name, v, b: f.beats }), 'good'); K.cb.fx({ t: 'p_text', text: '護身' });
      }
    });
    if (--it.n <= 0) s.pack[i] = null;
    return true;
  }
  // 戰外點符：製符 10 起、還不會這張符譜＝臨摹學會（符紙不消耗、花半小時）；否則只說要在戰鬥中用
  function copyFu(it, u, name) {
    const CR = FU(), T = CR && CR.K('fu'), R = T && T.recipes.find((x) => x.spell === u.spell), kl = R && CR.knownList('fu');
    if (!R || kl.includes(R.id)) { K.log(tx(STR.fuCombat, { name })); return false; }
    if (K.profLv('zhifu') < T.N.copyLv) { K.log(tx(STR.fuCopyLv, { name, n: T.N.copyLv }), 'bad'); return false; }
    K.passTime(T.N.copyH, { fat: 1 }); if (S().dead) return false;
    kl.push(R.id); K.gainProf('zhifu', T.N.xp.learn / 2);
    K.log(tx(STR.fuCopy, { name, rec: R.name }), 'good');
    return false;
  }
  // 擋套利（照 js/route_forge.js 打出來的物品那條）：自己畫的符在店裡賣，一張不高於「這張符譜的用料 × 0.8 ÷ 一爐幾張」
  //   用料價＝灰窯原的店最便宜的定價（店裡不賣的，如夜交藤、蛇蛻，照本地行情）；一爐幾張照你現在的製符（25 起多 1 張）。買來的符照舊（收 6、歸途符 30）
  const listP = (k) => { let b = null; Object.keys(D.BUILDINGS).forEach((id) => { const B = D.BUILDINGS[id]; if (B.reg) return; [].concat(B.stock || [], B.pool || [], B.fixed || []).forEach((r) => { if (r[0] === k && typeof r[1] === 'number') b = b === null ? r[1] : Math.min(b, r[1]); }); }); return b === null ? K.priceTable()[k] || 0 : b; };
  function fuCap(m) {
    const CR = FU(), T = CR && CR.K('fu'), R = T && T.recipes.find((x) => x.id === m.rid); if (!R) return null;
    const n = (R.n || 1) + (K.profLv('zhifu') >= T.N.moreLv ? 1 : 0);
    return Math.max(1, Math.floor((0.8 * Object.keys(R.mats).reduce((a, k) => a + R.mats[k] * listP(k), 0)) / n));
  }
  TM.mod('route.sellMult', (c) => {
    const m = c.it && c.it.m; if (!m || m.sk !== 'fu') return 1;
    const cap = fuCap(m), raw = (K.priceTable()[c.it.k] || 0) * K.priceBonus() * (G.buysHere(c.it) || 0);
    return cap !== null && raw > 0 ? Math.min(1, (cap + 0.5) / raw) : 1;
  });
  // 製符的入口：窯神廟的符案（建築按鈕列）、身上的符筆匣（野外）；義莊窯邊廬教歸途符譜
  function fuOpenBtn() {
    const CR = FU(); if (!CR || !CR.stationsHere('fu').length) return '';
    const st = CR.station('fu');
    return '<button class="btn gold" data-a="openCraft" data-v="fu" data-testid="btn-open-fu" title="' + esc(tx(STR.fuOpenTip, { st: st.sname || st.name, n: st.slots })) + '">' + STR.fuOpen + '</button>';
  }
  function fuTeach(where) {
    const CR = FU(); if (where !== 'yizhuang' || !CR || !yzOpen()) return [];
    return CR.K('fu').recipes.filter((R) => R.src && R.src.yz && !CR.knownList('fu').includes(R.id));
  }
  function fuTeachBtns(where) {
    return fuTeach(where).map((R) => { const why = S().silver < R.src.yz ? STR.learnLack.silver : ''; return '<button class="btn' + (why ? ' dis' : ' gold') + '" data-a="magic" data-v="fu:' + where + ':' + R.id + '" data-testid="mg-fu-' + R.id + '" title="' + esc(tx(STR.fuLearnNote, { cost: R.src.yz }) + '・' + R.eff + (why ? '（' + why + '）' : '')) + '">' + tx(STR.fuLearn, { name: R.name }) + '</button>'; }).join('');
  }
  function learnFu(where, rid) {
    const R = fuTeach(where).find((x) => x.id === rid); if (!R) return false;
    if (S().silver < R.src.yz) { K.log(STR.learnLack.silver, 'bad'); K.emit(); return false; }
    S().silver -= R.src.yz; FU().knownList('fu').push(R.id); K.log(tx(STR.fuLearned, { name: R.name }), 'good'); K.commit(); return true;
  }
  // 符譜（記事分頁列已滿：放人物頁「術」一欄；之後合進 SPEC-GUIDE 的「圖譜」頁）。不會任何符譜、製符 0＝不出現
  function fuDexHtml() {
    const CR = FU(); if (!CR) return '';
    const T = CR.K('fu'), X = CR.dex('fu'), lv = K.profLv('zhifu');
    if (!X.recKnown && !lv) return '';
    let h = '<h3 data-testid="fu-dex">' + STR.fuDex + '</h3><p class="sub">' + tx(STR.fuDexSum, { k: X.recKnown, all: X.recAll, f: X.found, fa: X.all, lv }) + '</p><div class="ctechs">';
    X.recs.forEach((r) => { h += '<div class="ctech' + (r.known ? ' got' : '') + '" data-testid="fu-rec-' + r.R.id + '"><i class="px ic-' + (D.ITEMS[r.R.out].ic || 'scroll') + '" style="width:24px;height:24px"></i><div><b>' + (r.known ? r.R.name : '？？？') + '</b><em>' + (r.known ? esc(CR.condText('fu', r.R)) : r.R.src.yz ? '窯邊廬教' : '窯神廟教・或自己悟出') + '</em><span>' + (r.known ? esc(r.R.eff + '・' + Object.keys(r.R.mats).map((k) => D.ITEMS[k].name + r.R.mats[k]).join(' ')) : '') + '</span></div></div>'; });
    h += '</div><p class="sub" style="white-space:normal">' + STR.fuDexMats + X.mats.filter((m) => m.props.some((p) => p.known)).map((m) => m.name + '（' + m.props.map((p) => (p.known ? p.name + ' ' + p.v : '？')).join('・') + '）').join('、') + '</p>';
    return h;
  }

  // ================= DEV-MAGIC-d 霧：禁術（7.1–7.5） =================
  // 存檔：S.ageAdd（禁術加上去的歲數）、S.forbid { uses, hand: { left, right }, tasteless, maxhp, spotted }（第一次施禁術才建）；
  //   S.wuAsk＝確認框（{ k: 'cast'|'page', id, page, twice, armed }）；戰鬥中 c.forbidUsed＝這一場用過的禁術
  // 年齡門檻、霧蝕、手廢都由 mods() 一處查表：game.js 的 attrVal、maxHp、腳程、換裝、普攻與招式各呼叫一次（SPEC 13.2）
  const FB = M.FORBID, AGE = D.AGE_STEPS;
  const isWu = (id) => !!(SP[id] && SP[id].side && SP[id].side.forbidden);
  const fb = () => { const s = S(); return s.forbid || (s.forbid = { uses: {}, hand: { left: false, right: false }, tasteless: false, maxhp: 0, spotted: {} }); };
  const ageNow = () => G.ageOf(S().t);
  const NONE = { attr: {}, maxhp: 0, fatMult: 1, pace: 1, dieDay: 0 };
  let mKey = null, mVal = NONE;
  function mods() {
    const s = S(); if (!s) return NONE;
    const f = s.forbid, age = ageNow();
    if (age < AGE[0].at && !f) return NONE;
    const key = age + '|' + (f ? f.maxhp + '|' + f.hand.left + '|' + f.hand.right : '');
    if (key === mKey) return mVal;
    const m = { attr: {}, maxhp: f ? f.maxhp : 0, fatMult: 1, pace: 1, dieDay: 0, left: !!(f && f.hand.left), right: !!(f && f.hand.right) };
    m.noHands = m.left && m.right;
    const add = (k, v) => (m.attr[k] = (m.attr[k] || 0) + v);
    AGE.forEach((st) => {
      if (age < st.at) return;
      Object.keys(st.attr || {}).forEach((k) => add(k, st.attr[k]));
      if (st.attrAll) D.ATTRS.forEach((a) => add(a.id, st.attrAll));
      if (st.maxhp) m.maxhp += st.maxhp;
      if (st.fatMult) m.fatMult *= st.fatMult;
      if (st.pace) m.pace *= st.pace;
      if (st.dieDay) m.dieDay = st.dieDay;
    });
    mKey = key; mVal = m; return m;
  }
  TM.mod('fatMult', () => (K.S ? mods().fatMult : 1));
  const tasteless = () => !!(S() && S().forbid && S().forbid.tasteless);
  // 換裝（equipTo 呼叫）：回傳擋下的理由，空字串＝可以
  function handBlock(slot, B) {
    const m = mods();
    if (slot === 'off' && m.left) return STR.wuNoOff;
    if (slot === 'main' && m.right) return STR.wuNoMain;
    if (slot === 'main' && B.twoHanded && m.left) return tx(STR.wuNoTwo, { name: B.name });
    return '';
  }
  // 生活技能的時間倍率（0＝不能做）：kuang 挖礦、bo 剝皮、合成技能表 id
  function handMul(sk) { const m = mods(), H = m.noHands ? FB.hand.both : m.left ? FB.hand.left : null; return H && H[sk] !== undefined ? H[sk] : 1; }
  function handNo(sk) { K.log(tx(STR.wuHandNo, { what: STR.wuSkill[sk] || '這件事' }), 'bad'); }

  // 確認框的內容：這一次會發生什麼、再用幾次會發生什麼；twice＝回不去的那一下（手廢、第一次失味、跨過年齡門檻）
  function preview(id) {
    const sp = SP[id], P = sp.price, f = S().forbid, n = ((f && f.uses[id]) || 0) + 1, out = [tx(STR.wuBase, { c: S().corrupt || 0, c2: Math.min(30, (S().corrupt || 0) + sp.use.corrupt) })];
    let twice = false;
    if (P.k === 'age') {
      const a = ageNow(), b = a + P.v, cross = AGE.filter((x) => x.at > a && x.at <= b), next = AGE.find((x) => x.at > b);
      out.push(tx(STR.wuAge, { a, b }));
      cross.forEach((x) => out.push(tx(STR.wuCross, { at: x.at, txt: x.txt })));
      if (next) out.push(tx(STR.wuNext, { at: next.at, txt: next.txt, k: Math.ceil((next.at - b) / P.v) }));
      if (a >= 60) out.push(STR.wuOld);
      twice = cross.length > 0;
    } else if (P.k === 'hand') {
      const side = P.at[n];
      if (side) { out.push(STR.wuLose[side]); twice = true; }
      else out.push(tx(STR.wuOmenNow, { n, omen: STR.wuOmen[(n < 3 ? 'L' : 'R') + P.omen[n]] }));
      const nx = Object.keys(P.at).map(Number).find((k) => k > n);
      if (nx) out.push(tx(STR.wuHandNext, { k: nx - n, side: STR.wuSide[P.at[nx]] }));
    } else if (P.k === 'body') {
      const mh = K.maxHp(); out.push(tx(STR.wuBody, { a: mh, b: Math.max(10, mh + P.maxhp) }));
      if (!(f && f.tasteless)) { out.push(STR.wuTaste); twice = true; }
    }
    if (S().combat && S().combat.ctx.noWu) out.unshift(STR.wuFoulAsk); // DEV-MAGIC-e：大會比武用禁術當場判輸
    return { lines: out, twice };
  }
  // 戰鬥中按下禁術：先開確認框（game.js combatAction 呼叫；回 true＝已攔下）
  let goId = null;
  function ask(id) {
    if (!isWu(id)) return false;
    if (goId === id) { goId = null; return false; }
    const p = preview(id); S().wuAsk = { k: 'cast', id, twice: p.twice, armed: 0 }; S().overlay = 'wuask'; return true;
  }
  function castNow(id) { goId = id; G.combatAction('spell', id); goId = null; }
  // 研讀霧經殘頁：侵蝕 <10 讀不懂（殘頁不消失）；夠了開確認框，列出永久代價，按兩次才學
  function readWu(i, id) {
    const s = S(), sp = SP[id];
    if ((s.corrupt || 0) < sp.req.corruptMin) { K.log(tx(STR.wuCant, { n: sp.req.corruptMin }), 'bad'); return false; }
    s.wuAsk = { k: 'page', id, page: s.pack[i].k, twice: true, armed: 0 }; s.overlay = 'wuask'; K.emit(); return false;
  }
  function askGo() {
    const s = S(), a = s.wuAsk; if (!a) return;
    if (a.twice && !a.armed) { a.armed = Date.now(); return K.emit(); }
    if (a.twice && Date.now() - a.armed < FB.confirmPause) { K.log(STR.wuWait); return K.emit(); }
    s.wuAsk = null; s.overlay = null;
    if (a.k === 'cast') return s.combat ? castNow(a.id) : K.emit();
    const i = s.pack.findIndex((x) => x && x.k === a.page); if (i < 0) return K.emit();
    if (--s.pack[i].n <= 0) s.pack[i] = null;
    learn(a.id, 'page'); K.commit();
  }
  function askNo() { const s = S(); s.wuAsk = null; s.overlay = null; K.emit(); }
  function askHtml() {
    const s = S(), a = s.wuAsk; if (!a) return '<p class="sub">（沒有要確認的事）</p>';
    const sp = SP[a.id], lines = a.k === 'page' ? [STR.wuPage].concat(priceLines(a.id)) : preview(a.id).lines;
    const lbl = a.k === 'page' ? STR.wuRead : STR.wuCast;
    return '<h2 data-testid="wu-ask-title">' + tx(STR.wuAskTitle, { name: sp.name }) + '</h2><div class="jbody" data-testid="wu-ask">' + lines.map((x) => '<p>' + esc(x) + '</p>').join('')
      + (a.twice ? '<p class="sub">' + STR.wuTwiceNote + '</p>' : '')
      + '<div style="display:flex;gap:8px;margin-top:10px"><button class="btn redb" data-a="magic" data-v="wugo" data-testid="wu-go">' + (a.armed ? STR.wuAgain : lbl) + '</button><button class="btn" data-a="magic" data-v="wuno" data-testid="wu-no">' + STR.wuNo + '</button></div></div>';
  }
  const priceLines = (id) => STR.wuPrice[id].slice();

  // 施禁術（cast 轉來）：先付底價侵蝕與永久代價，再結算效果；一場一次
  function castWu(id, tgt) {
    const s = S(), c = s.combat, sp = SP[id], cb = K.cb;
    c.forbidUsed = (c.forbidUsed || []).concat(id);
    K.log(tx(STR.wuCastLog, { name: sp.name }), 'bad'); cb.fx({ t: 'p_text', text: sp.name, bad: true });
    K.addCorrupt(sp.use.corrupt);
    payPrice(id);
    if (c.ctx.noWu) return foul(); // DEV-MAGIC-e：大會比武（js/evt_fest.js 設 ctx.noWu）
    if (sp.target === 'foes') c.enemies.filter((e) => e.hp > 0).forEach((e) => resolve(id, e));
    else resolve(id, sp.target === 'self' ? null : tgt);
    witness();
    return cb.hand(AT.act(id).w);
  }
  function payPrice(id) {
    const s = S(), P = SP[id].price, f = fb(), n = f.uses[id] = (f.uses[id] || 0) + 1;
    if (P.k === 'age') {
      const a = ageNow(); s.ageAdd = (s.ageAdd || 0) + P.v; const b = ageNow();
      K.log(tx(STR.wuAged, { a, b }), 'bad');
      AGE.filter((x) => x.at > a && x.at <= b).forEach((x) => K.log(tx(STR.wuCross, { at: x.at, txt: x.txt }), 'bad'));
    } else if (P.k === 'hand') {
      const side = P.at[n];
      if (side) loseHand(side);
      else if (P.omen[n]) K.log(tx(STR.wuOmenLog, { omen: STR.wuOmen[(n < 3 ? 'L' : 'R') + P.omen[n]] }), 'bad');
    } else if (P.k === 'body') {
      f.maxhp += P.maxhp; K.log(tx(STR.wuMaxhp, { n: -P.maxhp }), 'bad');
      if (!f.tasteless) { f.tasteless = true; K.log(STR.wuTasteLog, 'bad'); }
    }
    s.hp = Math.min(s.hp, K.maxHp());
  }
  // 手廢：那一隻手的裝備格鎖住，身上的退回行囊（左手廢時雙手兵器也拿不住）
  function loseHand(side) {
    const s = S(), f = fb(); f.hand[side] = true;
    K.log(STR.wuLost[side], 'bad');
    const drop = side === 'left' ? ['off'].concat(s.equip.main && K.eqBase(s.equip.main).twoHanded ? ['main'] : []) : ['main'];
    drop.forEach((sl) => { const eq = s.equip[sl]; if (!eq) return; s.equip[sl] = null; K.addItem({ k: 'eq', eq }); K.log(tx(STR.wuDrop, { name: eq.name })); });
  }
  // DEV-MAGIC-e 比武用禁術（Q8 甲）：當場判輸，台下人人看見＝記「妖術」（不擲發現率）
  function foul() {
    const L = window.SHL_LAW, loc = S().combat.ctx.node || S().loc;
    K.log(STR.wuFoul, 'bad');
    if (L) L.act('yaoshu', { seen: true, detected: true, loc });
    K.cb.end('lose'); return K.commit();
  }
  // 鬥坑術者（10.3）：名冊上的鬥士照 pid 用世界擲骰決定是不是術者；是的話玩家對上他時換成會唸咒的那一型（NPC 之間的勝負不變）
  function pitFoe(pid, id) { return pid > 0 && D.ENEMIES[id + 'm'] && K.wrnd('mg:pitmage', 0, pid) < M.PIT.p ? id + 'm' : id; }
  // 「妖術」（7.5）：有王法、軍規的地方，照 SPEC-02 的發現率再乘天候的潛行倍率；世界擲骰。地城、荒野、黑水管轄不管
  function witness() {
    const L = window.SHL_LAW, s = S(), c = s.combat, loc = (c && c.ctx && c.ctx.node) || s.loc;
    if (!L || inDun() || (c && c.ctx && c.ctx.ext === 'dun')) return;
    const jur = L.jurAt(loc); if (jur !== 'wang' && jur !== 'jun') return;
    const p = L.pDetect({ loc }) * (TM.stealthMult ? TM.stealthMult(s.t) : 1);
    if (K.wrnd('mg:yaoshu', s.t, Object.keys(s.forbid.uses).reduce((a, k) => a + s.forbid.uses[k], 0)) >= p) return;
    K.log(STR.wuSeen, 'bad'); L.act('yaoshu', { seen: true, detected: true, loc });
  }
  // 懂行的人說破（7.5、Q6 甲）：有痕跡（廢手、老了、失味）時第一次進懸壺社的藥鋪、傷兵帳、鴉巢，那一鎮地方好感 −3；照樣治、照樣交易
  const marked = () => { const s = S(), f = s.forbid; return !!(f && (f.hand.left || f.hand.right || f.tasteless || (s.ageAdd || 0) > 0)); };
  TM.on('bld.enter', (e) => {
    const s = S(); if (!s || s.dead || !FB.spot.includes(e.bid) || !marked()) return;
    const B = D.BUILDINGS[e.bid], f = s.forbid; if (f.spotted[B.place]) return;
    f.spotted[B.place] = true;
    const N = D.NPCS[B.npc]; K.log(tx(STR.wuSpot, { who: (N && (N.title || N.name)) || B.name }), 'bad');
    if (window.SHL_FAVOR) window.SHL_FAVOR.add(B.place, FB.spotFavor, 'wu_spot');
  });
  // 70 歲起每日 00:00 擲老死（世界擲骰）；死因「壽終」
  TM.on('time.newDay', (e) => {
    const s = S(); if (!s || s.dead) return;
    const p = mods().dieDay; if (!p || K.wrnd('mg:old', e.day) >= p) return;
    K.log(STR.wuOldLog, 'bad'); K.die(STR.wuOldCause);
  });
  // 霧經殘頁的掉落（7.4；世界擲骰；已經會或身上有就不掉）
  TM.on('combat.win', (e) => {
    const s = S(), ctx = e.ctx || {};
    FB.drops.forEach((d) => {
      const id = D.ITEMS[d.page].spell; if (known().includes(id) || K.countItem(d.page)) return;
      if (d.node ? ctx.node !== d.node || !e.enemies.some((x) => x.id === d.boss) : !e.enemies.some((x) => x.id === d.foe)) return;
      if (d.p >= 1 || K.wrnd('mg:page:' + d.page, K.dayOf(s.t), s.t) < d.p) e.gains.push({ k: d.page, n: 1 });
    });
  });
  // 右欄的徵兆牌：手（發黑、抬不過肩、廢）、失味
  function wuChips() {
    const f = S() && S().forbid; if (!f) return '';
    const n = f.uses.duanwu || 0, chips = [];
    // 左手看第 1–3 次、右手看第 4–6 次：用過 1 次發黑、2 次抬不過肩、廢了就是廢
    const side = (s, lo) => { const k = f.hand[s] ? 'dead' : n - lo >= 2 ? 'stiff' : n - lo === 1 ? 'black' : null; if (k) chips.push(['om_' + k, STR.wuOmen[(s === 'left' ? 'L' : 'R') + k], 'st-omen-' + s]); };
    side('left', 0); side('right', 3);
    if (f.tasteless) chips.push(['om_taste', STR.wuTasteChip, 'st-taste']);
    return chips.map((x) => '<span class="stc" data-testid="' + x[2] + '" title="' + esc(x[1]) + '">' + (window.SHL_ICONS && window.SHL_ICONS.has(x[0]) ? '<i class="px ic-' + x[0] + '" style="width:16px;height:16px"></i>' : '<b>' + x[1].slice(0, 1) + '</b>') + '</span>').join('');
  }
  // 人物頁「禁術留下的」、墓誌銘一行
  function wuHtml() {
    const s = S(), f = s.forbid; if (!f) return '';
    const L = [];
    if (s.ageAdd) L.push(tx(STR.wuCharAge, { n: s.ageAdd }));
    if (f.hand.left || f.hand.right) L.push(f.hand.left && f.hand.right ? STR.wuLost.both : STR.wuCharHand[f.hand.left ? 'left' : 'right']);
    if (f.maxhp) L.push(tx(STR.wuCharMax, { n: -f.maxhp }));
    if (f.tasteless) L.push(STR.wuTasteChip);
    return '<h3>' + STR.wuChar + '</h3><p class="sub" data-testid="wu-char" style="white-space:normal">' + (L.length ? L.join('・') : STR.wuCharNone) + '</p>';
  }
  function epitaph() { const f = S().forbid; if (!f) return null; const u = Object.keys(f.uses).filter((k) => f.uses[k]).map((k) => SP[k].name + ' ×' + f.uses[k]); return u.length ? tx(STR.wuEpi, { list: u.join('、') }) : null; }

  // ================= 對人施術（10.5）：先過 SHL_NPC.canTarget；接口沒上線時一律不給選 =================
  function canCastOn(id, who) { const N = window.SHL_NPC; if (!N || !N.canTarget) return { ok: false, cls: 'normal', text: '' }; return N.canTarget(SP[id].act, who); }

  // ================= 畫面片段（ui.js 呼叫） =================
  const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function qiBar() { const m = maxQi(), v = qi(); return { v, m, pct: m ? clamp(v / m, 0, 1) * 100 : 0, n: Math.floor(v) }; }
  // 熟練度第五頁「術」：祝法之後列會的術（戰外能放的有「施」）與打坐
  function tabHtml(top) {
    let h = '';
    const row = (y, inner) => '<div class="mgrow" style="position:absolute;left:8px;top:' + y + 'px;width:204px;height:20px;display:flex;align-items:center;gap:4px;font-size:11px">' + inner + '</div>';
    known().forEach((id, i) => {
      const sp = SP[id], F = sp.when.field, can = F && shown(id) && !S().combat, q = cost(id, F && F.use);
      h += row(top + i * 21, '<span class="px-wrap" title="' + esc(sp.name + '：' + sp.desc) + '" style="flex:1;white-space:nowrap;overflow:hidden">' + STR.school[sp.school] + '・' + sp.name + '</span><span style="color:var(--ink-2)">' + (isWu(id) ? STR.wuTab : can ? '氣 ' + q : sp.when.combat ? '氣 ' + cost(id) : '—') + '</span>'
        + (can ? '<button class="btn" style="height:18px;line-height:16px;padding:0 6px;font-size:11px" data-a="magic" data-v="cast:' + id + '" data-testid="mg-cast-' + id + '" title="' + esc(fieldWhy(id) || sp.desc + (bkPeek(id) ? '・' + bkPeek(id) : '')) + '">' + STR.cast + '</button>' : ''));
    });
    if (cur()) h += row(top + known().length * 21 + 24, '<span data-testid="mg-bk" title="' + esc(tx(STR.bkTip, { v: Math.round(bk()), m: burstAt(), st: [STR.bkNone, STR.bkLight, STR.bkHeavy][tier()] })) + '">' + tx(STR.tabBk, { v: Math.round(bk()), m: burstAt() }) + '</span>');
    if (qiOn()) h += row(top + known().length * 21 + 2, '<button class="btn" style="height:18px;line-height:16px;padding:0 8px;font-size:11px" data-a="magic" data-v="sit" data-testid="mg-sit" title="' + STR.tabSitNote + '">' + STR.tabSit + '</button><span style="color:var(--ink-2)">' + STR.tabSitNote + '</span>');
    return h;
  }
  // 學術的按鈕（街上的 NPC 對話框、建築的按鈕列、窯邊廬）；teach 登記成 care（孩童位也照過 canTarget）
  // 要身分的（窯幫把頭、懸壺社社徒）沒有那個身分就不出鈕：外人看不到，藥鋪的按鈕列也不會被擠爆
  const rankOk = (src) => !src.rank || !!(R() && R().rankOf(src.rank[0]) >= src.rank[1]);
  function teachBtns(where) {
    return teachers(where).filter((t) => !known().includes(t.id) && rankOk(t.src)).map((t) => {
      const why = lack(t.src, t.id), sp = SP[t.id];
      return '<button class="btn' + (why ? ' dis' : ' gold') + '" data-a="magic" data-v="learn:' + where + ':' + t.id + '" data-act="teach" data-testid="mg-learn-' + t.id + '" title="' + esc(tx(STR.learnNote, { cost: t.src.cost }) + '・' + sp.desc + (why ? '（' + why + '）' : '')) + '">' + tx(STR.learnBtn, { name: sp.name }) + '</button>';
    }).join('') + rxBtn(where) + (where === S().townTab ? fuOpenBtn() : ''); // DEV-MAGIC-c：窯神廟的符案
  }
  // 9.5 凝神丸的方子：懸壺社社徒、會祝或咒的人在藥鋪才出鈕（沒學過術的人畫面不變）
  const CRF = () => window.SHL_CRAFT;
  function rxBtn(where) {
    const X = M.RX; if (!qiOn() || !X.at.includes(where) || !rankOk(X) || !CRF() || CRF().knownList('yao').includes(X.id)) return '';
    const why = S().silver < X.cost ? STR.learnLack.silver : '';
    return '<button class="btn' + (why ? ' dis' : ' gold') + '" data-a="magic" data-v="rx:' + where + '" data-testid="mg-learn-rx" title="' + esc(tx(STR.rxNote, { cost: X.cost }) + (why ? '（' + why + '）' : '')) + '">' + STR.rxBtn + '</button>';
  }
  function learnRx(where) {
    const X = M.RX; if (!rxBtn(where)) return false;
    if (S().silver < X.cost) { K.log(STR.learnLack.silver, 'bad'); K.emit(); return false; }
    S().silver -= X.cost; CRF().knownList('yao').push(X.id); K.log(STR.rxDone, 'good'); K.commit(); return true;
  }
  function wildHtml() { const b = teachBtns('yizhuang') + fuTeachBtns('yizhuang') + fuOpenBtn(); return b ? '<div style="position:absolute;left:8px;top:300px;display:flex;gap:6px;z-index:5" data-testid="mg-yz">' + b + '</div>' : ''; }
  function charHtml() {
    if (!on()) return fuDexHtml() + wuHtml();
    return '<h3>' + STR.charTitle + '</h3><div class="ctechs">' + known().map((id) => { const sp = SP[id]; return '<div class="ctech got"><i class="px ic-' + sp.ic + '" style="width:24px;height:24px"></i><div><b>' + sp.name + '</b><em>' + STR.school[sp.school] + '・' + (isWu(id) ? STR.wuTab : '氣 ' + cost(id)) + (sp.lv ? '・' + profName(id) + ' ' + sp.lv : '') + '</em><span>' + sp.desc + '</span></div></div>'; }).join('') + '</div>' + wuHtml() + fuDexHtml();
  }
  function uiAct(v) {
    const [a, b, c] = String(v).split(':');
    if (a === 'cast') return fieldCast(b);
    if (a === 'sit') return sit();
    if (a === 'learn') return teach(b, c);
    if (a === 'rx') return learnRx(b);
    if (a === 'fu') return learnFu(b, c);
    if (a === 'wugo') return askGo(); // DEV-MAGIC-d 禁術確認框
    if (a === 'wuno') return askNo();
  }

  return { pitFoe, // DEV-MAGIC-e
    mods, handBlock, handMul, handNo, tasteless, ask, castNow, askHtml, wuChips, epitaph, preview, // DEV-MAGIC-d
    useFu, fuCombat, fuUse, learnFu, fuDexHtml, bk, tier, burstAt, bkOf, bkPeek, addBk, hitAdd, hpAdd, hpMult, medUsed, bkChip, learnRx, on, qiOn, maxQi, qi, addQi, power, cost, castOf, interruptP, light, learn, readPage, teach, teachers, canCastOn,
    combatActs, ready, cast, hurt, absorb, waitQi, fieldCast, fieldWhy, sit, qiBar, tabHtml, teachBtns, wildHtml, charHtml, uiAct };
})();
