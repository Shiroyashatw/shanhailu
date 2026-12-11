'use strict';
/* V2-WK 術：祝法、咒法的新本事（SPEC-V2-SKILL 7.5、7.6）與咒、引歸咒的師承。
 * 新的術照 magic.js 的術資料走（SP 加一筆、ATB.ACT 加一列、skDef 帶 spell）：術的面板、技能列、吟唱、打斷、反噬都現成；
 *   戰外的兩個（淨水祝、求雨）與戰鬥裡效果特別的三個（安魂祝只打屍鬼、縛影咒定身、瘴咒全體中毒）由 fieldCast／spellFx 的包裝接手。
 * 被動：香火（magic.js spCost 叫 wksQiMul）、以血代氣（castSpell、spellWhy 包裝）；隱藏：福至、潮退之夜、以咒養咒、裂口前（magic.js burstAt 叫 wksBurstAdd）。
 * 師承：沼民寨主「替他辦一件事」＝清掉骨丘三隻沼屍（P.wks.fz）；撿骨師「安葬無名骨」＝南荒遠征軍遺跡翻過的遺骸再安葬（S.nh.bury，收骨祭交軍牌也算）；
 *   枯柳村老漢＝祈雨那天往壇上獻過水（P.wks.qyw）；瘴口村燻艾的要三把瘴艾（請教成了才收走）。
 * 存檔：P.wks = { fz { st 0 沒問 1 接了 2 辦完, n 沼屍 }, qyw 獻過水, rainD 上回設壇那天, rainS 哪一季, rainN 這季求成幾回, toad 巨蟾骨架翻過 }；
 *   S.nh.bury／buried { 格: 1 }；時疫 ev.d.wksJing 淨過井。舊檔缺了照預設補（wksS）。 */
const WKS = { FZ_AFF: 15, FZ_KILL: 3, RAIN_SEASON: 2, BLOOD: 2, LUCKY: 0.1, CLEAR_MIN: 60, CLEAR_R: 3, JING_SICK: 0.75, JING_MULT: 0.8 };
const wksU = () => window.WK_ROLL ?? rnd();   // 測試可以用 window.WK_ROLL 固定骰子
function wksS() { const w = P.wks || (P.wks = {}); if (!w.fz) w.fz = { st: 0, n: 0 }; return w; }
function wksNh() { const s = nhSt(); if (!s.bury) s.bury = 0; if (!s.buried) s.buried = {}; return s; }
const wksIc = (...a) => a.find(k => SHL_ICONS.raw(k) || ITEMS[k]) || 'scroll';   // 技能列的圖（panel_bar.js icoURL 認得的）

/* ---------- 新的術（SP；欄位照 js/magic_data.js） ---------- */
Object.assign(SP, {
  zhufa_jingshui: { name: '淨水祝', g: '淨', ic: wksIc('fl_water', 'scroll'), school: 'zhu', lv: 20, use: { qi: 6 }, target: 'self', act: 'spell_light', fx: [], when: { field: { steps: 3 } },
    desc: '戰外：對著身邊的水唸 15 分鐘，髒水、瘴水淨成能喝的：喝了不鬧肚子（疲累 −5），另盛一碗淨水。疫時對著鬧疫那鎮的井唸：疫輕一檔（病人少四分之一、之後傳得慢兩成），一場疫一回。' },
  zhufa_qiuyu: { name: '求雨', g: '雨', ic: wksIc('incense', 'scroll'), school: 'zhu', lv: 30, use: { qi: 20 }, target: 'self', act: 'spell_light', fx: [], when: { field: { steps: 12 } },
    desc: '戰外：在野外設壇唸 1 小時，成了這張圖下三天雨（成數 15%＋祝法每級 1%，最多 80%）。一天設一次壇，一季最多求下兩回雨。旱年在灰窯原求成，旱就解了。' },
  zhufa_anhun: { name: '安魂祝', g: '魂', ic: wksIc('bone_dust', 'scroll'), school: 'zhu', lv: 35, use: { qi: 12 }, cast: 80, W: 100, cd: 3, target: 'foe', act: 'spell_fire',
    fx: [{ k: 'dmg', base: 12, kp: 1.3, sure: true, noArmor: true }], when: { combat: true }, hitTxt: '〈{name}〉送{foe}上路，造成 {d} 傷害',
    desc: '只對屍、鬼類（窯屍、沼屍、紅霧妖、亡卒、屍傀、守墓俑…）：傷害 12＋術力×1.3，必中、不看護甲；對活人無效。要唸一會兒，挨打會斷。' },
  zhoufa_fuying: { name: '縛影咒', g: '縛', ic: wksIc('st_stagger', 'scroll'), school: 'zhou', lv: 30, use: { qi: 6 }, cast: 0, W: 90, cd: 5, target: 'foe', act: 'spell_curse', fx: [],
    back: { hp: 4, fat: 4, bk: 20 }, when: { combat: true }, desc: '定住一個敵人兩息（首領一息）：這段時間他的行動條不動。立刻出手；自傷：命 −4、疲 +4。' },
  zhoufa_zhang: { name: '瘴咒', g: '瘴', ic: wksIc('st_poison', 'antidote', 'scroll'), school: 'zhou', lv: 45, use: { qi: 10 }, cast: 0, W: 110, cd: 6, target: 'foes', act: 'spell_curse', fx: [],
    back: { hp: 6, fat: 6, bk: 35 }, when: { combat: true }, desc: `${SP_RANGE} 格內看得到的敵人全體中毒 3 息（每息 −3）。立刻出手；自傷：命 −6、疲 +6，反噬重。` }
});
for (const id of ['zhufa_anhun', 'zhoufa_fuying', 'zhoufa_zhang']) { const s = SP[id]; SHL_DATA.ATB.ACT[id] = { w: s.W, use: s.use, cast: s.cast || 0 }; }   // SPEC-ATB §9.1 W 表

/* ---------- 登記（SPEC-V2-SKILL 7.5、7.6） ---------- */
skHow('zhufa', '戰外唸祝（淨水、求雨、引歸）'); skHow('zhufa', '對屍、鬼放安魂祝');
skHow('zhoufa', '打鬥中放咒，用咒打倒敵人多長一點');
skSpell('zhufa_jingshui', 'teach', { ic: 'sk_water', teach: [{ who: 'zz_smoker', fee: 20, why: () => wksAffWhy('zhangze', 'zz_smoker', 10) || (countItem('zhang_ai') >= 3 ? '' : '要帶三把瘴艾') }], wksTake: ['zhang_ai', 3] });
skSpell('zhufa_qiuyu', 'teach', { ic: 'sk_pray', teach: [{ who: 'xb_old', fee: 30, why: () => wksS().qyw ? '' : '要在枯柳村祈雨那天到場、往壇上獻過水' }] });
skSpell('zhufa_anhun', 'teach', { ic: 'sk_pray', teach: [{ who: 'np_bone', fee: 40, why: () => wksBuryWhy(5) }] });
skDef({ id: 'zhufa_xianghuo', prof: 'zhufa', lv: 40, n: '香火', ic: 'sk_pray', d: '在廟裡、壇前、墳前（兩格內）施祝，氣耗減半。' });
skDef({ id: 'zhufa_h1', prof: 'zhufa', lv: 60, hid: 1, way: 'luck', n: '福至', ic: 'sk_pray', d: '施祝有一成不耗氣。',
  luck: { kind: 'count', n: 5, hint: '聽說有人用止血祝把快斷氣的人硬拉了回來，不止一回' } });
skDef({ id: 'zhufa_h2', prof: 'zhufa', lv: 50, hid: 1, way: 'luck', n: '潮退之夜', ic: 'sk_moon', d: '紅霧與侵蝕對你減半；施祝之後 1 小時，身邊三格的霧散開，不再累積侵蝕。',
  luck: { kind: 'event', hint: '紅霧大潮那幾夜，有人守在關牆的火盆邊唸了一整夜' } });
skSpell('zhoufa_fuying', 'teach', { ic: 'sk_curse', teach: [{ who: 'fz_keeper', fee: 50, why: () => wksFzWhy() }, { who: 'cult_wz', fee: 50, why: () => (typeof cultIn === 'function' && cultIn() ? '' : '要入了淵門（拜裂教）才肯教') }] });
skDef({ id: 'zhoufa_xuedai', prof: 'zhoufa', lv: 40, n: '以血代氣', ic: 'sk_blood', d: `氣不夠放術時拿生命補：差一點氣扣 ${WKS.BLOOD} 點命（命不夠扣就放不出來）。` });
skSpell('zhoufa_zhang', 'book', { ic: 'sk_poison', bk: { n: '瘴經', price: 120, at: ['bailie'], drop: '瘴澤毒沼那副巨蟾骨架的頭骨裡' } });
skDef({ id: 'zhoufa_h1', prof: 'zhoufa', lv: 60, hid: 1, way: 'luck', n: '以咒養咒', ic: 'sk_curse', d: '反噬值自己消退的速度加倍（醒著每小時 −10）。',
  luck: { kind: 'count', n: 3, hint: '反噬發作過還活下來的人，說身子會自己學著扛' } });
skDef({ id: 'zhoufa_h2', prof: 'zhoufa', lv: 50, hid: 1, way: 'luck', n: '裂口前', ic: 'sk_curse', d: '咒的威力 +15%（傷害與借命咒的回血）；反噬發作的門檻 +10。',
  luck: { kind: 'find', hint: '南荒的酉神裂口邊，有人站到了天亮沒倒下' } });

/* ---------- 師承的條件（skill_shu.js 的 why 也叫這裡） ---------- */
function wksAffWhy(map, def, n) { const e = mapEnts(map).find(x => x.def === def && !x.dead), a = Math.round((e && e.aff) || 0); return a >= n ? '' : `要${DEF[def].n}好感 ${n}（現在 ${a}）`; }
function wksFzWhy(id) {
  if (id === 'jieming' && !hasSk('liegu')) return '要先會裂骨咒';
  return wksAffWhy('fuzhao', 'fz_keeper', WKS.FZ_AFF) || (wksS().fz.st >= 2 ? '' : wksS().fz.st ? `要先替他清掉骨丘的沼屍（${wksS().fz.n}／${WKS.FZ_KILL}）` : '要先替他辦一件事（找他問咒）');
}
const wksBuryWhy = (n) => (S && S.nh && S.nh.bury || 0) >= n ? '' : `要先替他安葬 ${n} 具無名骨（${(S && S.nh && S.nh.bury) || 0}／${n}；南荒遠征軍遺跡的遺骸翻過以後可以安葬）`;
// 請教成了：帶來的東西收走；借命咒（書或師）要先會裂骨咒
{ const L0 = learnSk; learnSk = function (id, how, msg) {
  const D = SKT[id];
  if (id === 'jieming' && (how === 'book' || how === 'teach') && !hasSk('liegu')) { log('借命咒的路子接在裂骨咒後頭：先學會裂骨咒。', 'bad'); return false; }
  const r = L0(id, how, msg);
  if (r && how === 'teach' && D && D.wksTake) takeItems(D.wksTake[0], D.wksTake[1]);
  return r;
}; }

/* ---------- 沼民寨主：問咒 → 清掉骨丘三隻沼屍 ---------- */
Object.assign(HB, { wks_fz: ['scroll', '問咒'] });
function wksFzAsk(e) {
  const f = wksS().fz, a = Math.round(e.aff || 0);
  if (f.st >= 2) return '「沼裡的咒，傷人先傷己。想學就說。」（可以跟寨主請教裂骨咒、借命咒、縛影咒）';
  if (a < WKS.FZ_AFF) return `「咒？」他眯起眼。「我跟你不熟。」（寨主好感 ${a}／${WKS.FZ_AFF}：常來說話、在貨棚做買賣、送他解毒丸）`;
  if (!f.st) { f.st = 1; f.n = 0; log(`寨主託你一件事：清掉骨丘夜裡爬上來的沼屍 ${WKS.FZ_KILL} 隻。`, 'sys'); return `「……骨丘的沼屍夜裡爬上來翻網，寨裡沒人敢去。清掉 ${WKS.FZ_KILL} 隻，我教你幾句沼裡傳下來的咒。」`; }
  if (f.n < WKS.FZ_KILL) return `「還有 ${WKS.FZ_KILL - f.n} 隻。骨丘南坡，天黑以後。」`;
  f.st = 2; log('寨主的事辦完了：他肯教你咒了（請教：裂骨咒、借命咒、縛影咒）。', 'good');
  return '「行。」他把網放下。「沼裡的咒，傷人先傷己。想學什麼，找我。」';
}
{ const to0 = talkOpts; talkOpts = function (e, sub, atk) {
  const o = to0(e, sub, atk); if (sub || e.def !== 'fz_keeper' || e.st === 's') return o;
  const f = wksS().fz, i = o.findIndex(x => x.act === 'gift' || x.act === 'crime');
  o.splice(i < 0 ? o.length : i, 0, { act: 'wks_fz', label: '問咒', extra: f.st >= 2 ? '辦完了' : f.st ? `沼屍 ${f.n}／${WKS.FZ_KILL}` : '沼裡的咒' });
  return o;
}; }
{ const ip0 = interactPanel; interactPanel = function (e, line) { ip0(e, line); if (HEAD && HEAD.e === e && HEAD.on && e.def === 'fz_keeper') HEAD.on.wks_fz = function () { this.line = wksFzAsk(e); }; }; }
KILL_HOOKS.push((e) => {
  const f = P && P.wks && P.wks.fz; if (!f || f.st !== 1 || !/^bogcorpse/.test(e.mon || '')) return;
  f.n = Math.min(WKS.FZ_KILL, f.n + 1); log(`替寨主清掉的沼屍 ${f.n}／${WKS.FZ_KILL}。${f.n >= WKS.FZ_KILL ? '回水寨找他。' : ''}`, 'good');
});

/* ---------- 撿骨師：遠征軍遺跡的遺骸翻過以後安葬（半個時辰）；收骨祭交軍牌也算 ---------- */
function wksBury(k) {
  if (dangerNear()) return log('附近有敵人，沒辦法專心。', 'bad');
  actRing(30, '安葬遺骸', () => {
    if (!passTime(30, {})) { if (!S.over) log('你被打斷了。', 'bad'); return; }
    const s = wksNh(); if (s.buried[k]) return;
    s.buried[k] = 1; s.bury++; lawDeed('bury_corpse', true);
    log(`你把散在一邊的骨頭一根根撿齊，在遺跡邊挖坑埋了，插了一塊沒寫字的木牌。（替撿骨師安葬的無名骨 ${s.bury}）`, 'good');
    const e = nhPicker(); if (e && mdist(e, P) < 12) say(e, '……又一個。'); UI.refresh();
  });
}
{ const R = ODEF[O.NH_REMAINS], u0 = R.use, h0 = R.hint;
  R.use = function (x, y, k) {
    const s = wksNh(); if (!s.ruin[k]) return u0.apply(this, arguments);
    if (s.buried[k]) return UI.info('披甲的遺骸', '骨頭已經埋進土裡了，上面插著一塊沒寫字的木牌。');
    UI.choice('披甲的遺骸', '甲片翻開過了，骨頭散在一邊。撿骨師說過，沒人認的骨頭，總得有人埋。', [['安葬（半小時）', () => wksBury(k)], ['離開']]);
  };
  R.hint = function (k) { const s = S && S.nh; return s && s.ruin && s.ruin[k] && !(s.buried || {})[k] ? hintOf('安葬', '', '半小時') : h0.apply(this, arguments); };
}
{ const D0 = lawDeed; lawDeed = function (id, seen, victim) { if (id === 'fl_bury' && S) wksNh().bury += Math.round(DEED.fl_bury.base * 2); return D0(id, seen, victim); }; }   // 收骨祭：一塊軍牌一具

/* ---------- 枯柳村：祈雨那天獻過水（求雨的師承） ---------- */
{ const f0 = flOffer; flOffer = function (kind) { const had = flDid('fl_qw'); f0(kind); if (kind === 'w' && !had && flDid('fl_qw')) wksS().qyw = 1; }; }

/* ---------- 書：咒書殘頁（大潮遺跡）、瘴經（巨蟾骨架） ---------- */
// 大潮退後的遺跡：探成了三成五撿到一頁咒書殘頁（還沒有、也還沒學會裂骨咒才掉）
{ const g0 = ODEF[O.TD_RUIN].go; ODEF[O.TD_RUIN].go = function () {
  const w0 = ev2Work; ev2Work = (m, t, fn, o) => w0(m, t, () => { fn(); wksDrop('bk_liegu', 'liegu', 0.35, '塌死的通道口壓著一疊發霉的紙，上頭的字是用血寫的：咒書殘頁。'); }, o);
  try { return g0.apply(this, arguments); } finally { ev2Work = w0; }
}; }
function wksDrop(it, sk, p, t) { if (!ITEMS[it] || hasSk(sk) || countItem(it) || wksU() >= p) return false; addItem(it, 1); log(t, 'good'); UI.float(P.x, P.y, ITEMS[it].n, '#c79bff'); return true; }
Object.assign(ODEF[O.ZZ_TOADBONE], {
  use() {
    if (wksS().toad) return UI.info('巨蟾骨架', '頭骨裡翻過了，只剩一窩泥。');
    UI.choice('巨蟾骨架', '一副蟾蜍的骨架，光頭骨就比水牛還大。頭骨的眼窩裡塞著什麼，用油布包著。', [['伸手掏出來（20 分鐘）', wksToad], ['離開']]);
  },
  hint() { return { how: '撞上去', act: wksS().toad ? '看' : '掏頭骨', t: '', st: '', off: false }; }
});

function wksToad() {
  actRing(20, '掏頭骨', () => {
    if (!passTime(20, {})) return; wksS().toad = 1;
    if (!wksDrop('bk_zhoufa_zhang', 'zhoufa_zhang', 1, '油布裡包著一本泡過水的小冊子，封皮上兩個字：瘴經。')) log('油布裡只剩一團爛紙。');
    sickCatch('zhang', 0.2, 'toad'); UI.refresh();
  });
}

/* ---------- 戰外的術：淨水祝、求雨（照 magic.js fieldCast：付氣、唸、被打斷退一半氣） ---------- */
const WKS_FIELD = { zhufa_jingshui: wksJing, zhufa_qiuyu: wksRain };
{ const F0 = fieldCast; fieldCast = function (id) {
  if (!WKS_FIELD[id]) return wksPow(id, () => F0(id));
  const sp = SP[id], q = spCost(id, sp.when.field.use);
  addQi(-q); log(mtx(MGS.chant, { name: sp.name }));
  const ok = passTime(Math.max(1, Math.round(sp.when.field.steps * (spPerk(id, 'cast') || 1))) * MG.STEP, {});
  if (S.over) return;
  if (!ok) { addQi(q * MG.INTERRUPT.refund); log(mtx(MGS.broke, { name: sp.name }), 'bad'); return UI.refresh(); }
  WKS_FIELD[id](); gainProf('zhufa', MG.XP.field, sp.lv); UI.refresh();
}; }
const wksWell = () => { const ev = pgHere(); return ev && !ev.d.wksJing && pgSt(ev) !== 'after' && mdist(P, { x: PG_AT[ev.town].well[0], y: PG_AT[ev.town].well[1] }) <= 2 ? ev : null; };
function wksJing() {
  const ev = wksWell();
  if (ev) {
    const x = ev.d; x.wksJing = 1; x.sick = Math.round(x.sick * WKS.JING_SICK * 100) / 100;
    evtLog(`你對著${TW_NAME[ev.town]}的井唸完淨水祝，井水的臭味散了。疫輕了一檔：病人少了些，往後也傳得慢。`, 'good'); return;
  }
  P.fat = clamp(P.fat + SKD.DRINK.fat, 0, 100); if (ITEMS.fl_water) addItem('fl_water', 1);
  log(`水面一清，泥沙沉了下去。你捧著喝了幾口，不腥也不苦（疲累 ${SKD.DRINK.fat}）${ITEMS.fl_water ? '，另盛了一碗淨水' : ''}。`, 'good');
}
const wksSeason = () => SHL_TIME.yearOf(S.t) * 4 + SHL_TIME.seasonOf(S.t);
const wksRainLeft = () => { const W = wksS(); return WKS.RAIN_SEASON - (W.rainS === wksSeason() ? W.rainN : 0); };
function wksRain() {
  const W = wksS(); W.rainD = day();
  if (wksU() >= flRainOdds()) { P.fat = clamp(P.fat + 10, 0, 100); return log('你在壇前唸了 1 小時，天上一絲雲也沒有（疲累 +10；明天可以再設壇）。', 'bad'); }
  if (W.rainS !== wksSeason()) { W.rainS = wksSeason(); W.rainN = 0; } W.rainN++;
  const ev = typeof droEv === 'function' && droEv();
  if (ev && ev.st < 3 && mapId() === 'wild' && !droRained(ev)) return droRain(ev, 'self');   // 旱年在灰窯原：就是那場求雨
  flS().rain = { until: S.t + FLQ.days * 1440, m: mapId() }; WXT = -1;
  log(`祝唸到一半，西邊起了雲。先是一滴，然後整片落下來——${MAPS[mapId()].name}這三天有雨（這一季還能求 ${wksRainLeft()} 回）。`, 'good');
}

/* ---------- 戰鬥裡的術：安魂祝只打屍鬼、縛影咒定身、瘴咒全體中毒 ---------- */
const WKS_UNDEAD = /屍|妖|亡卒|殘影|傀|俑|墓主/;
const wksUndead = (e) => !!(e && e.k === 'mon' && FOE[e.mon] && WKS_UNDEAD.test(FOE[e.mon].name));
const WKS_FX = {
  zhufa_anhun(e, F0) { if (wksUndead(e)) return F0('zhufa_anhun', e); if (e) log(`〈安魂祝〉落在${eName(e)}身上，什麼也沒發生——他還活著。`); },
  zhoufa_fuying(e) {
    if (!e || e.dead || e.hp <= 0) return;
    e.wksHold = FOE[e.mon] && FOE[e.mon].boss ? 1 : 2; UI.float(e.x, e.y, '定住', '#c79bff');
    log(`〈縛影咒〉釘住了${eName(e)}的影子：${e.wksHold} 息動不了。`, 'good'); return 1;
  },
  zhoufa_zhang() {
    const fs = spellFoes(); for (const e of fs) { e.poison = Math.max(e.poison || 0, 3); UI.float(e.x, e.y, '中毒', '#9be070'); }
    log(`〈瘴咒〉一出口，綠霧貼著地爬開：${fs.map(eName).join('、')}中毒了（3 息）。`, 'good'); return fs[0];
  }
};
{ const X0 = spellFx; spellFx = function (id, e) {
  const h = WKS_FX[id]; if (!h) return wksPow(id, () => X0(id, e));
  if (id === 'zhufa_anhun') return h(e, X0);
  const t = h(e); gainProf(spProf(id), MG.XP.combat, t && t !== 1 ? foeLv(t) : e ? foeLv(e) : 0);
}; }
// 裂口前：咒的傷害、回血 ×1.15（換一份放大的 fx 算完再換回來）
function wksPow(id, fn) {
  const sp = SP[id]; if (!sp || sp.school !== 'zhou' || !hasSk('zhoufa_h2')) return fn();
  const fx0 = sp.fx; sp.fx = fx0.map(f => (f.k === 'dmg' || f.k === 'heal' ? Object.assign({}, f, { base: f.base * 1.15, kp: (f.kp || 0) * 1.15 }) : f));
  try { return fn(); } finally { sp.fx = fx0; }
}
const wksBurstAdd = () => (S && P && hasSk('zhoufa_h2') ? 10 : 0);
// 縛影：定住的敵人條不動；每一息減一
{ const T0 = foeTicks; foeTicks = function (e, tk) { if (e.wksHold > 0) return; return T0(e, tk); }; }
{ const B0 = combatBeat; combatBeat = function () {
  B0(); if (S.over) return;
  for (const e of S.ents) if (e.wksHold > 0 && --e.wksHold === 0 && !e.dead) log(`${eName(e)}的影子鬆開了。`);
}; }

/* ---------- 放術的共通：香火、以血代氣、福至、潮退之夜 ---------- */
const WKS_HOLY = ['ALTAR', 'STATUE', 'TOMB', 'GRAVEPOST', 'GWOOD', 'GSTONE', 'GKID', 'GFILL', 'FR_GRAVE', 'ZZ_TOMB', 'EV2_ALTAR', 'FL_RALTAR', 'DALTAR', 'EV_ALTAR', 'JK_ALTAR', 'TSTELE', 'NH_BROW'].map(k => O[k]).filter(Boolean);
function wksHoly() {
  if (inShrine()) return true;
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (inb(P.x + dx, P.y + dy) && WKS_HOLY.includes(OB[K(P.x + dx, P.y + dy)])) return true;
  return false;
}
const wksQiMul = (id) => (SP[id] && SP[id].school === 'zhu' && hasSk('zhufa_xianghuo') && wksHoly() ? 0.5 : 1);
const wksCost = (id) => (inFight() || !SP[id].when.field ? spCost(id) : spCost(id, SP[id].when.field.use));
// 以血代氣：差的氣拿 2 倍的命補，補完還要剩 1 點命
const wksBloodOk = (id) => { const d = wksCost(id) - (P.qi || 0); return d > 0 && hasSk('zhoufa_xuedai') && P.hp > d * WKS.BLOOD; };
{ const W0 = spellWhy; spellWhy = function (id) {
  const sp = SP[id]; if (!sp || sp.school === 'wu') return W0(id);
  let r;
  if (wksBloodOk(id)) { const q0 = P.qi; P.qi = wksCost(id); try { r = W0(id); } finally { P.qi = q0; } } else r = W0(id);
  if (r) return r;
  const f = inFight();
  if (id === 'zhufa_anhun' && f && !spellFoes().some(wksUndead)) return `${SP_RANGE} 格內沒有屍、鬼類，安魂祝對活人沒用。`;
  if (id === 'zhoufa_zhang' && !spellFoes().length) return `${SP_RANGE} 格內沒有看得到的敵人。`;
  if (id === 'zhufa_jingshui' && !wksWell() && !sickWater()) return '身邊沒有水（要站在水邊；鬧疫時站在那鎮的井邊）。';
  if (id === 'zhufa_qiuyu') {
    const W = wksS();
    if (!outdoors()) return '要在野外，看得到天。';
    if (/rain|downpour|snow|blizzard/.test(wxHere())) return '天上已經在下了。';
    if (W.rainD === day()) return '今天設過壇了，明天再試。';
    if (wksRainLeft() <= 0) return `這一季已經求下 ${WKS.RAIN_SEASON} 回雨了，再求老天爺也不理。`;
  }
  return '';
}; }
{ const C0 = castSpell; castSpell = function (id, tgt) {
  const sp = SP[id]; if (!sp || sp.school === 'wu' || spellWhy(id)) return C0(id, tgt);
  const q = wksCost(id);
  if ((P.qi || 0) < q) { const d = q - (P.qi || 0), h = Math.ceil(d * WKS.BLOOD); P.hp -= h; P.qi = q; UI.float(P.x, P.y, '-' + h, '#ff7a6b'); log(`氣不夠，你咬破舌尖拿血補上（生命 −${h}）。`, 'bad'); }
  if (id === 'zhufa_anhun' && !wksUndead(tgt)) tgt = spellFoes().find(wksUndead);
  const q0 = P.qi, zhu = sp.school === 'zhu';
  C0(id, tgt);
  if (zhu && hasSk('zhufa_h1') && P.qi < q0 && wksU() < WKS.LUCKY) { addQi(q); log(`福至：〈${sp.name}〉這一下沒耗氣。`, 'good'); UI.float(P.x, P.y, '福至', '#f2d45c'); }
  if (zhu && hasSk('zhufa_h2')) { P.wksClear = S.t + WKS.CLEAR_MIN; if (inMistZone() || (typeof tdEv === 'function' && tdEv())) UI.float(P.x, P.y, '霧散', '#d8b4f0'); }
}; }
// 吟唱中的狀態卡、技能列：氣不夠但血補得上，不變暗
{ const V0 = magicSlotView; magicSlotView = function (s) { const v = V0(s); if (v.dim && s.k === 'spell' && wksBloodOk(s.id)) v.dim = false; return v; }; }

/* ---------- 潮退之夜：侵蝕減半（禁術自己吸的霧不算）；施祝後一個時辰身邊的霧不沾身 ---------- */
{ const A0 = corruptAdd; corruptAdd = function (n, why) {
  if (n > 0 && !P._wksWu && hasSk('zhufa_h2')) { const t = (P.wksCh || 0) + n / 2; n = Math.floor(t); P.wksCh = t - n; if (!n) return 0; }
  return A0(n, why);
}; }
{ const U0 = wuCast; wuCast = function () { P._wksWu = 1; try { return U0.apply(this, arguments); } finally { P._wksWu = 0; } }; }
const wksClear = () => P.wksClear > S.t && hasSk('zhufa_h2');
{ const M0 = mistTick; mistTick = function (o) { const a = P.mistAcc; M0(o); if (wksClear()) P.mistAcc = a; }; }
{ const D0 = tdTick; tdTick = function () { const a = P.tdAcc; const r = D0.apply(this, arguments); if (wksClear()) P.tdAcc = a; return r; }; }

/* ---------- 以咒養咒：反噬值自己消退加倍（magicTick 每步再退一次） ---------- */
{ const G0 = magicTick; magicTick = function (o) {
  const b = P.curse ? P.curse.bk : 0; G0(o);
  if (b > 0 && P.curse && P.curse.bk < b && hasSk('zhoufa_h1')) P.curse.bk = Math.max(0, P.curse.bk - CU.decayH * STEP_H);
}; }

/* ---------- 時疫：淨過的井，之後新病人 ×0.8 ---------- */
{ const PM0 = pgMult; pgMult = function (x) { return PM0(x) * (x.wksJing ? WKS.JING_MULT : 1); }; }
