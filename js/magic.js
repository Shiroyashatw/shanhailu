/* 《山海錄》DEV-MAGIC-a 氣與祝、DEV-MAGIC-b 咒與反噬（5.6；Q2 甲：發作得病「咒傷」，病在 js/sick_data.js）（依據 docs/specs/SPEC-MAGIC.md v0.2 第 4、5.3–5.5、6、8.4、10.5、11.5 節；Q1 甲、Q3 甲、Q4 乙）
 * 資料在 js/magic_data.js。本檔：氣的上限與回復（睡床、露宿、打坐、醒著、戰鬥中待機）、戰鬥施術（行動條的 use 與 cast：吟唱與打斷、護盾）、
 * 戰外施術、學術（師承、殘頁）、掌燈祝的趕路修正、右欄與面板的畫面片段。
 * DEV-MAGIC-c 符：useFu（戰鬥中當道具、戰外臨摹）、製符的入口鈕、窯邊廬教歸途符譜、人物頁的符譜、自己畫的符的賣價封頂（技能表在 js/craft_fu.js）。
 * 沒學過任何術（S.spells 不存在或空）時：不建欄位、不擲任何骰、畫面不出任何東西，行為跟沒有這一檔一樣。
 * 存檔（缺欄位＝沒學過；不做舊檔相容）：S.spells [id]、S.qi、S.magic { light: 照明到期的時刻 }；S.curse { bk, lend: { v, until } }（第一次放咒才建）；戰鬥中 c.chant { id, tgt, qi }、c.shield { v, beats }。
 * 地城（SPEC-DUN 5.6）：SHL_DUN.channel(n, onDone, onBreak) 在就用它吟唱；引歸咒另要 SHL_DUN.recall()（撤出流程、不必站樓梯），兩個都在才出現。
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
    if (b.hp) { const n = Math.min(Math.round(b.hp * h), Math.max(0, s.hp - 1)); s.hp -= n; out.push(tx(STR.backHp, { n })); }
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
    return known().filter((id) => SP[id].when.combat).map((id) => {
      const sp = SP[id], cd = c.cds[id] || 0, q = cost(id), pk = bkPeek(id);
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
        e.stag = 1; e.charged = false; K.log(tx(STR.stag, { foe }), 'good'); cb.fx({ t: 'e_text', i: e.idx, text: '失衡' });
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
      else if (f.k === 'light') { const st = plv(id) >= 50 && f.steps50 ? f.steps50 : f.steps; s.magic = s.magic || {}; s.magic.light = s.t + st * M.STEP; K.log(tx(STR.light, { h: st * M.STEP / 60 }), 'good'); }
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
      h += row(top + i * 21, '<span class="px-wrap" title="' + esc(sp.name + '：' + sp.desc) + '" style="flex:1;white-space:nowrap;overflow:hidden">' + STR.school[sp.school] + '・' + sp.name + '</span><span style="color:var(--ink-2)">' + (can ? '氣 ' + q : sp.when.combat ? '氣 ' + cost(id) : '—') + '</span>'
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
    if (!on()) return fuDexHtml();
    return '<h3>' + STR.charTitle + '</h3><div class="ctechs">' + known().map((id) => { const sp = SP[id]; return '<div class="ctech got"><i class="px ic-' + sp.ic + '" style="width:24px;height:24px"></i><div><b>' + sp.name + '</b><em>' + STR.school[sp.school] + '・氣 ' + cost(id) + (sp.lv ? '・' + profName(id) + ' ' + sp.lv : '') + '</em><span>' + sp.desc + '</span></div></div>'; }).join('') + '</div>' + fuDexHtml();
  }
  function uiAct(v) {
    const [a, b, c] = String(v).split(':');
    if (a === 'cast') return fieldCast(b);
    if (a === 'sit') return sit();
    if (a === 'learn') return teach(b, c);
    if (a === 'rx') return learnRx(b);
    if (a === 'fu') return learnFu(b, c);
  }

  return { useFu, fuCombat, fuUse, learnFu, fuDexHtml, bk, tier, burstAt, bkOf, bkPeek, addBk, hitAdd, hpAdd, hpMult, medUsed, bkChip, learnRx, on, qiOn, maxQi, qi, addQi, power, cost, castOf, interruptP, light, learn, readPage, teach, teachers, canCastOn,
    combatActs, ready, cast, hurt, absorb, waitQi, fieldCast, fieldWhy, sit, qiBar, tabHtml, teachBtns, wildHtml, charHtml, uiAct };
})();
