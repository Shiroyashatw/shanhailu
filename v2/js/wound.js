'use strict';
/* V2-2C 傷勢（第 42 批「出門一趟」）。
 * 狀態 P.wounds = [{ k 'cut'|'bone'|'inner', s 1 輕｜2 重, t 受傷的時刻, by 誰打的, b 包紮過（筋骨＝綁了夾板） }]，最多 WN.MAX 處；舊存檔沒有＝沒傷。
 * 怎麼來：怪打你（combat.js foeAct，這裡包一層）一下掉 ≥ 生命上限 WN.BIG → 一處輕傷；挨打前生命 < WN.LOW → WN.WORSE_P 把一處輕傷變重（沒有輕傷就加一處輕傷）；
 *         窯底的陷阱（dun_room.js trapSpring）同樣看一下掉多少，算筋骨傷。開局前 WN.EARLY 天、鬥坑、比武、陪練不受；灰窯原與亂葬古窯只會有輕皮肉傷。
 * 影響（WN_FX，每處疊加、有上限）：char.js 的 maxHp、carryCap、stepMins、fatMult、tickBody、hitChance 各讀 wnFx() 一欄（照 sickFx 的接法）。
 *         沒包紮的皮肉傷每小時掉血（最少留 1）、每天記一次 sick.js 的「傷口」（12 小時沒處理擲化膿，用 sick.js 現成的那一擲，不另擲）。
 * 怎麼好：包紮（金創藥水類喝下順手紮；止血草、乾淨布條在背包裡按「包紮」；筋骨傷要乾淨布條＋木柴綁夾板）；
 *         床上睡一夜（sleepUntilMorning：客棧、通鋪、自己的家；破曉營通鋪 milBunk）每處好一級；露宿只有包紮過的輕皮肉傷會好；大夫「治傷」當場好一級。
 * 給別項：wnAdd(k, s, by) wnList() wnBad() wnFx() wnHeal('bed'|'doc'|'camp')。 */
const WN = {
  MAX: 4, EARLY: 3,          // 最多 4 處（總設計）；開局前 3 天不受（共同規則）
  BIG: 0.15, LOW: 0.35, WORSE_P: 0.5,   // 2J 實走與整趟模擬後調（原 0.25／0.2／0.3 太鬆：吃力的地城回來幾乎不帶傷）：一下掉一成五、生命三成五以下又挨打一半機會加重
  EASY_MAPS: ['wild', 'guyao1', 'guyao2'],   // 灰窯原與它的亂葬古窯：最弱的一圈（tune_foe.js），只會輕皮肉傷
  BLEED: [0, 2, 3],          // 沒包紮的皮肉傷每小時掉幾點（輕 2、重 3；醒著自然回血 1／時，輕傷淨掉 1；最少留 1 點）
  CAP: { maxHp: -0.4, pace: 0.6, carry: 0.7, hit: -0.2, fatMult: 1.8 },   // 全部疊起來的上限：生命上限最多降四成（總設計）
  SPLINT: 0.5,               // 綁了夾板的筋骨傷：影響減半
  FEE: [0, 8, 20],           // 治傷每處：輕 8 兩、重 20 兩（看診 sick_data DIAG 是輕 10、重 25 上下；懸壺社社徒以上同樣半價）
  DOC_MIN: 30,               // 治傷花半小時
  CAMP_MIN: 240,             // 露宿睡滿 4 小時才算一夜
  POT: ['pot_hp', 'pot_zx', 'cf_hp', 'ds_salve'],   // 喝下去順手把一處皮肉傷紮好（帶止血、生肌的藥）
  WRAP: ['wn_strip', 'herb_zx'],   // 背包裡按「包紮」
  WOOD: ['wood', 'wood_hard'],     // 夾板的木頭
  STRIP: { v: 2, n: 6 }      // 乾淨布條：2 兩，賣金創藥水的鋪子每天 6 條
};
const WN_NAME = { cut: '皮肉傷', bone: '筋骨傷', inner: '內傷' };
const WN_PART = { cut: ['小腿', '手臂', '肩頭', '後背', '大腿'], bone: ['肋骨', '膝蓋', '手腕', '肩膀', '腳踝'] };
// 影響：[輕, 重]；maxHp、hit 是加減，pace、carry、fatMult 是倍率
const WN_FX = {
  cut: [{ maxHp: -0.08 }, { maxHp: -0.15 }],
  bone: [{ pace: 0.85, carry: 0.9, hit: -0.05 }, { pace: 0.7, carry: 0.8, hit: -0.1 }],
  inner: [{ fatMult: 1.2, noRegen: 1 }, { fatMult: 1.4, noRegen: 1 }]
};
// 怪的普攻、重擊算哪一種：沒列的算皮肉（刀、爪、牙）。代號先去掉 wjbig_／pit_ 字首與 _e 字尾
const WN_KIND = {};
for (const id of ['boar', 'redboar', 'corpse', 'corpse_king', 'bogcorpse', 'soldier_dead', 'golem', 'ds_idol', 'dh_zhuhuai', 'dh_frozen', 'qq2_ape', 'zy_turtle', 'ss3_turtle', 'nsb_turtle', 'nsb_turtle_t',
  'nsb_barn', 'qg_patrol', 'qg_boom', 'qg_spar', 'qg_bing', 'yzh_servant', 'ss3_limp', 'ss3_guard', 'hwx_tpatrol', 'hwx_arms', 'hwx_heap', 'hwx_hand', 'hwx_lock', 'hyn_frozen', 'bsx_dongbing',
  'nsa_sfox', 'nsa_slag', 'dsx_sdgod', 'dsx_snail', 'klx_tai', 'kl_dead', 'yzu_ash', 'bs3_qianjun', 'fsg_qiuyu', 'hyn_shuhu', 'zn_huahuai']) WN_KIND[id] = 'bone';   // 撞、砸、鈍
for (const id of ['wraith', 'zb_shadow', 'hyn_yuan', 'hyn_lord', 'wg3_ghost', 'wg3_lord', 'klx_shade', 'sw3_pil', 'dsx_ash', 'nsa_foxill', 'nsa_tzill', 'dsx_wuming', 'rooster', 'bsx_zishen']) WN_KIND[id] = 'inner';   // 霧、影、殘影
// 施術（唸完咒的那一手）一律內傷，只有射箭、丟石頭的不是（tune_foe.js FOE_CHANT 說成瞄準的那幾種）
const WN_SPELL = { fd_nu: 'cut', qq3_archer: 'cut', hwx_xbow: 'cut', zb_shanhui: 'bone' };
const WN_HOW = {
  cut: '用金創藥水、止血散、止血草或乾淨布條包紮（背包裡點它），包紮了就不流血、不化膿',
  bone: '用一條乾淨布條加一根木柴綁夾板（背包裡點布條），影響減半',
  inner: '包紮沒用，只能回鎮養'
};

/* ---------- 狀態 ---------- */
const wnArr = () => P.wounds || (P.wounds = []);
const wnList = () => ((P && P.wounds) || []).slice();
const wnBad = () => wnList().some(w => w.s === 2);
const wnName = (w) => WN_NAME[w.k] + (w.s === 2 ? '・重' : '・輕');
const wnFxOf = (w) => {
  const f = WN_FX[w.k][w.s - 1]; if (w.k !== 'bone' || !w.b) return f;
  const h = (v) => 1 - (1 - v) * WN.SPLINT;   // 夾板：離 1 的距離減半
  return { pace: h(f.pace), carry: h(f.carry), hit: f.hit * WN.SPLINT };
};
const WN_NONE = Object.freeze({ maxHp: 0, pace: 1, carry: 1, hit: 0, fatMult: 1, noRegen: false });
// 合併後的影響（char.js 每步讀好幾次，沒傷直接回同一個空的）
function wnFx() {
  const L = P && P.wounds; if (!L || !L.length) return WN_NONE;
  const f = { maxHp: 0, pace: 1, carry: 1, hit: 0, fatMult: 1, noRegen: false }, C = WN.CAP;
  for (const w of L) { const x = wnFxOf(w); f.maxHp += x.maxHp || 0; f.pace *= x.pace || 1; f.carry *= x.carry || 1; f.hit += x.hit || 0; f.fatMult *= x.fatMult || 1; if (x.noRegen) f.noRegen = true; }
  f.maxHp = Math.max(C.maxHp, f.maxHp); f.pace = Math.max(C.pace, f.pace); f.carry = Math.max(C.carry, f.carry); f.hit = Math.max(C.hit, f.hit); f.fatMult = Math.min(C.fatMult, f.fatMult);
  return f;
}
const wnHp = (v) => { const m = wnFx().maxHp; return m ? Math.max(10, Math.round(v * (1 + m))) : v; };
// 影響寫成一句（提示框、角色面板）
function wnFxText(f) {
  const a = [];
  if (f.maxHp) a.push(`生命上限 −${Math.round(-f.maxHp * 100)}%`);
  if (f.pace && f.pace < 1) a.push(`腳程 ×${Math.round(f.pace * 100) / 100}`);
  if (f.carry && f.carry < 1) a.push(`負重 −${Math.round((1 - f.carry) * 100)}%`);
  if (f.hit) a.push(`命中 −${Math.round(-f.hit * 100)}%`);
  if (f.fatMult && f.fatMult > 1) a.push(`疲累累積 +${Math.round((f.fatMult - 1) * 100)}%`);
  if (f.noRegen) a.push('不會自然回血');
  return a.join('、');
}

/* ---------- 受傷 ---------- */
const WN_SAID = new Set();   // 同一場打鬥同一種只說一次（打完清掉；不存檔）
function wnSay(k, s, by, worse) {
  const key = k + s; UI.float(P.x, P.y, WN_NAME[k], s === 2 ? '#ff5a4a' : '#f0a04b');
  if (WN_SAID.has(key)) return; WN_SAID.add(key);
  const part = WN_PART[k] ? pick(WN_PART[k]) : '', who = by ? by + '那一下' : '這一下';
  if (worse) return log(`你身上的${WN_NAME[k]}裂得更開了：重${WN_NAME[k]}。露宿好不了，回鎮睡床或找大夫治傷。`, 'bad');
  const hv = s === 2 ? '重' : '';   // 倒下醒來的那一處是重傷：字上要看得出來
  log(k === 'cut' ? `${by ? by + '撕開' : '一下撕開'}了你的${part}：${hv}皮肉傷。包紮起來（金創藥水、止血散、止血草、乾淨布條），不然會一直流血。`
    : k === 'bone' ? `${who}傷了你的${part}：${hv}筋骨傷。走得慢、背得少、打不準；乾淨布條加木柴綁個夾板，回鎮睡床或找大夫。`
    : `${who}震得你氣血翻湧：${hv}內傷。累得快、不回血；包紮沒用，回鎮睡床或找大夫。`, 'bad');
}
// 直接加一處（只看新手保護）；滿了：最輕的那一處變重，都是重傷就不再加。light：只許輕傷（灰窯原）。回加成了沒
function wnAdd(k, s, by, light) {
  if (!P || !S || !WN_FX[k] || day() <= WN.EARLY) return false;
  const L = wnArr(); s = s === 2 && !light ? 2 : 1;
  if (L.length >= WN.MAX) {
    const w = light ? null : L.find(x => x.s === 1); if (!w) return false;
    Object.assign(w, { s: 2, b: 0, t: S.t }); wnSay(w.k, 2, by, true);
  } else { L.push({ k, s, t: S.t, by: by || '', b: 0 }); wnSay(k, s, by, false); }
  P.hp = Math.min(P.hp, maxHp()); return true;
}
// 生命見底時又挨打：同一種的輕傷優先變重，再來任一處輕傷；沒有輕傷就加一處輕傷
function wnWorse(k, by) {
  const L = wnArr(), w = L.find(x => x.s === 1 && x.k === k) || L.find(x => x.s === 1);
  if (!w) return wnAdd(k, 1, by);
  Object.assign(w, { s: 2, b: 0, t: S.t }); wnSay(w.k, 2, by, true); P.hp = Math.min(P.hp, maxHp()); return true;
}
const wnBase = (id) => String(id).replace(/^wjbig_/, '').replace(/^pit_/, '').replace(/_e$/, '');
function wnKindOf(e, k) {
  if (k === 'bleed') return 'cut';
  if (k === 'poison' || k === 'drain' || k === 'corrupt') return 'inner';
  const id = wnBase(e.mon); if (k === 'spell') return WN_SPELL[id] || 'inner';
  return WN_KIND[id] || 'cut';
}
// 鬥坑、比武大會、陪練、試機木人：各有規矩，不受傷勢
const wnNoFight = (e) => !!(e.pitMe || e.tnMe || e.tnB || e.qgSpar || /^(pit_|fest_s|tn_|qg_spar)/.test(e.mon || ''));
function wnRoll() { return rnd(); }   // 測試可以換掉這支擲骰
// 挨了一下：d 掉了多少、hp0 挨打前的生命
function wnHit(d, hp0, k, by) {
  if (!P || S.over || P.hp <= 0 || d <= 0 || day() <= WN.EARLY) return;
  const mh = maxHp(), easy = WN.EASY_MAPS.includes(mapId());
  if (easy) k = 'cut';
  if (d >= mh * WN.BIG) wnAdd(k, 1, by, easy);
  if (hp0 < mh * WN.LOW && wnRoll() < WN.WORSE_P) { if (easy) { if (!wnArr().some(w => w.k === 'cut')) wnAdd('cut', 1, by, true); } else wnWorse(k, by); }
}
{ const FA0 = foeAct; foeAct = function (e) {
  const hp0 = P.hp, k = foeIntent(e), r = FA0.apply(this, arguments);
  if (P.hp < hp0 && !wnNoFight(e)) wnHit(hp0 - P.hp, hp0, wnKindOf(e, k), FOE[e.mon] && FOE[e.mon].name);
  return r;
}; }
{ const TS0 = trapSpring; trapSpring = function (kind) {
  const hp0 = P.hp, r = TS0.apply(this, arguments);
  if (P.hp < hp0) wnHit(hp0 - P.hp, hp0, 'bone', (TRAPS[kind] || {}).name);
  return r;
}; }

/* ---------- 好 ---------- */
// how：'bed' 床上睡一夜、'doc' 大夫（好一級並紮好）、'camp' 露宿（只有包紮過的輕皮肉傷）。回好了幾處（含轉輕）
function wnHeal(how) {
  const L = P && P.wounds; if (!L || !L.length) return 0;
  const said = []; let n = 0;
  for (const w of L.slice()) {
    if (how === 'camp' && !(w.k === 'cut' && w.s === 1 && w.b)) continue;
    n++; w.s--;
    if (w.s <= 0) { L.splice(L.indexOf(w), 1); said.push(WN_NAME[w.k] + '好了'); }
    else { said.push(WN_NAME[w.k] + '轉輕'); if (how === 'doc') w.b = 1; }
  }
  if (how === 'doc') for (const w of L) if (w.k !== 'inner') w.b = 1;
  if (n) log(`${{ bed: '睡了一夜', doc: '大夫處理過', camp: '露宿一夜' }[how] || ''}，傷好了一些：${said.join('、')}。${L.length ? `還有 ${L.length} 處。` : '身上的傷都好了。'}`, 'good');
  if (!L.some(w => w.k === 'cut' && !w.b) && typeof woundClear === 'function' && how === 'doc') woundClear();
  return n;
}
{ const SU0 = sleepUntilMorning; sleepUntilMorning = function () {
  const r = SU0.apply(this, arguments);
  if (!S.over && wnList().length) { const full = P.hp >= maxHp() - 0.01; wnHeal('bed'); if (full) P.hp = maxHp(); UI.refresh(); }
  return r;
}; }
if (typeof milBunk === 'function') { const MB0 = milBunk; milBunk = function () { const t0 = S.t, r = MB0.apply(this, arguments); if (!S.over && S.t - t0 >= WN.CAMP_MIN) { wnHeal('bed'); UI.refresh(); } return r; }; }   // 破曉營的通鋪
{ const CS0 = campSleep; campSleep = function () { const t0 = S.t, r = CS0.apply(this, arguments); if (!S.over && S.t - t0 >= WN.CAMP_MIN) { wnHeal('camp'); UI.refresh(); } return r; }; }

/* ---------- 包紮 ---------- */
const wnOpenCut = () => wnArr().find(w => w.k === 'cut' && !w.b);
function wnWrapDone() { if (!wnOpenCut() && typeof woundClear === 'function') woundClear(); }
// 背包裡按「包紮」：止血草、乾淨布條
function wnWrapUse(idx) {
  const it = P.inv[idx], I = ITEMS[it.id], L = wnArr(), c = wnOpenCut(), b = L.find(w => w.k === 'bone' && !w.b);
  if (c) { c.b = 1; log(`你用${I.n}把${wnName(c)}包紮好了，不再流血。`, 'good'); removeItem(idx, 1); wnWrapDone(); return passTime(2, { w: actW('item') }); }
  if (b && it.id === 'wn_strip') {
    const wi = P.inv.findIndex(x => WN.WOOD.includes(x.id));
    if (wi < 0) return log('綁夾板要一根木柴（撿柴或在雜貨鋪買）加一條乾淨布條。', 'bad');
    const wn = ITEMS[P.inv[wi].id].n; b.b = 1; removeItem(wi, 1); removeItem(P.inv.findIndex(x => x.id === 'wn_strip'), 1);
    log(`你拿${wn}和乾淨布條把${wnName(b)}綁上夾板，影響減半。好還是要回鎮睡床或找大夫。`, 'good'); return passTime(2, { w: actW('item') });
  }
  if (b) return log(`${I.n}只能敷皮肉傷；筋骨傷要乾淨布條加木柴綁夾板。`);
  if (L.some(w => w.k === 'inner')) return log('內傷包紮沒用：回鎮睡床，或找大夫治傷。');
  log(L.length ? '身上的傷都包紮過了。' : '身上沒有要包紮的傷。');
}
{ const U0 = useItem; useItem = function (idx) { const it = P.inv[idx]; if (it && WN.WRAP.includes(it.id)) return wnWrapUse(idx); return U0.apply(this, arguments); }; }
// 金創藥水這類喝下去（game.js useItem → sick.js sickMed）順手紮一處皮肉傷
{ const SM0 = sickMed; sickMed = function (id) { SM0(id); const c = WN.POT.includes(id) && P.wounds && wnOpenCut(); if (c) { c.b = 1; log(`順手把${wnName(c)}紮好了，不再流血。`, 'good'); wnWrapDone(); } }; }
ITEMS.wn_strip = { n: '乾淨布條', t: 'material', v: WN.STRIP.v, w: 0, ic: 'hwx_wrap', verb: '包紮', desc: '煮過、曬乾的白布條。包紮皮肉傷；加一根木柴能給筋骨傷綁夾板。' };
if (ITEMS.herb_zx) ITEMS.herb_zx.verb = '包紮';
for (const sh in SHOPS) { const st = SHOPS[sh].stock; if (st && st.some(r => r[0] === 'pot_hp') && !st.some(r => r[0] === 'wn_strip')) st.push(['wn_strip', WN.STRIP.n, WN.STRIP.v]); }

/* ---------- 每步：流血、化膿的傷口、打完清掉「說過了」 ---------- */
{ const TP0 = tickPlayer; tickPlayer = function (o) {
  TP0(o);
  if (!S || S.over || !P) return;
  if (WN_SAID.size && !dangerNear()) WN_SAID.clear();
  const L = P.wounds; if (!L || !L.length) return;
  const open = L.filter(w => w.k === 'cut' && !w.b);
  if (!open.length) return;
  if (S.t % 60 === 0 && P.hp > 1) { const d = open.reduce((a, w) => a + WN.BLEED[w.s], 0); P.hp = Math.max(1, P.hp - d); if (!P._away) UI.float(P.x, P.y, '-' + d, '#ff7a6b'); }
  // 化膿：每天記一次 sick.js 的傷口（12 小時後它自己擲那一次）
  if (typeof sickFix === 'function' && P.wnPus !== day()) { sickFix(); if (!P.sick.wound) { P.sick.wound = { until: S.t + SKC.woundH * 60 }; P.wnPus = day(); } }
}; }

/* ---------- 大夫治傷：各區看診、行醫的人 ---------- */
const WN_DOC = ['np_baizhu', 'np_kushen', 'np_wen', 'px_lmed', 'zx_herb', 'zx_medic', 'fr_med', 'xk_herbwoman', 'kl_medic', 'hs2_herb', 'fsg_doc', 'yzh_apoth', 'ss3_doc', 'zd_doctor'];
const wnFee = () => Math.round(wnList().reduce((a, w) => a + WN.FEE[w.s], 0) * (typeof guildDiag === 'function' ? guildDiag() : 1));
function wnDoc(e) {
  const sh = DEF[e.def].shop, why = sh ? canTrade(e) : ''; if (why) return log(why, 'bad');
  if (!wnList().length) return log('身上沒有傷。');
  const fee = wnFee(); if (P.gold < fee) return log(`銀兩不夠，治傷要 ${fee} 兩。`, 'bad');
  P.gold -= fee; if (sh && S.cash) S.cash[sh] = shopCash(sh) + fee;
  passTime(WN.DOC_MIN, { fat: 0 }); if (S.over) return;
  log(`${DEF[e.def].n}替你清創、接骨、推拿，收了 ${fee} 兩。`, 'good'); wnHeal('doc'); UI.refresh();
}
Object.assign(HB, { wn_doc: ['pot_hp', '治傷'] });
{ const TO0 = talkOpts; talkOpts = function (e, sub, atk) {
  const o = TO0(e, sub, atk); if (sub || !WN_DOC.includes(e.def) || e.st === 's' || !wnList().length) return o;
  const i = o.findIndex(x => x.act === 'diag' || x.act === 'trade'), j = i >= 0 ? i + 1 : Math.max(0, o.findIndex(x => x.act === 'gift' || x.act === 'crime'));
  o.splice(j < 0 ? o.length : j, 0, { act: 'wn_doc', label: '治傷', extra: `${wnFee()} 兩・每處當場好一級` });
  return o;
}; }
{ const IP0 = interactPanel; interactPanel = function (e, line) { IP0(e, line); if (HEAD && HEAD.e === e && HEAD.on && WN_DOC.includes(e.def)) HEAD.on.wn_doc = function () { wnDoc(e); this.line = lastLog(); }; }; }

/* ---------- 看得見：狀態牌、提示框、角色面板 ---------- */
Object.assign(WB_ART, {
  wn_bone(d) { d.line(3, 12, 12, 3, 'F'); d.line(4, 12, 12, 4, 'W'); d.disc(3, 13, 2, 'F'); d.disc(13, 3, 2, 'F'); d.px(2, 11, 'W'); d.px(12, 1, 'W'); d.line(7, 6, 9, 10, 'R'); d.line(8, 6, 10, 10, 'r'); },
  wn_inner(d) { d.ell(8, 9, 6, 6, 'S'); d.ell(8, 12, 5, 2, 's'); d.disc(8, 8, 3, 'P'); d.ring(8, 8, 3, 'p'); d.px(8, 8, 'R'); d.line(2, 3, 4, 1, 'P'); d.line(12, 1, 14, 3, 'P'); }
});
const wnIco = (k) => wbIcoURL(k === 'cut' ? 'sk_sick_wound' : 'sk_wn_' + k);
const WN_IMG = 'width:14px;height:14px;vertical-align:-3px;margin-right:2px;image-rendering:pixelated';
{ const ST0 = sickTags; sickTags = function () {
  const L = wnList(); if (!L.length) return ST0();
  return ST0() + `<span class="tag" style="color:${wnBad() ? 'var(--danger)' : '#f0a04b'}"${tipAt('wn')}><img src="${wnIco(L.some(w => w.s === 2 && w.k === 'bone') ? 'bone' : 'cut')}" style="${WN_IMG}" alt="">傷 ${L.length}</span>`;
}; }
const wnAgo = (t) => { const h = Math.floor((S.t - t) / 60); return h >= 24 ? `${Math.floor(h / 24)} 天前` : h >= 1 ? `${h} 小時前` : '剛剛'; };
const wnFixText = () => `${WN_HOW.cut}；筋骨傷${WN_HOW.bone}。在床上睡一夜（客棧、通鋪、自己的家）每處好一級；大夫治傷當場好一級（現在 ${wnFee()} 兩）；露宿只有包紮過的輕皮肉傷會好。`;
TIPS.wn = function (i) {
  const L = wnList(); if (!L.length) return null;
  const bleed = L.filter(w => w.k === 'cut' && !w.b).reduce((a, w) => a + WN.BLEED[w.s], 0);
  if (i === undefined || i === '') {
    return { t: `傷勢 ${L.length} 處${wnBad() ? '・有重傷' : ''}`, what: L.map(w => wnName(w) + (w.b ? (w.k === 'bone' ? '（夾板）' : '（包紮了）') : w.k === 'inner' ? '' : '（沒包紮）')).join('、'),
      now: wnFxText(wnFx()) + (bleed ? `；沒包紮的傷口每小時掉 ${bleed} 點生命，可能化膿` : '') + '。', left: '不會自己好。', fix: wnFixText() };
  }
  const w = L[+i]; if (!w) return null;
  return { t: wnName(w), what: `${w.by ? w.by + '留下的，' : ''}${wnAgo(w.t)}。${w.b ? (w.k === 'bone' ? '綁了夾板。' : '包紮過了。') : w.k === 'inner' ? '' : '還沒包紮。'}`,
    now: wnFxText(wnFxOf(w)) + (w.k === 'cut' && !w.b ? `；每小時掉 ${WN.BLEED[w.s]} 點生命，可能化膿` : '') + '。',
    left: w.k === 'cut' && w.s === 1 && w.b ? '睡一夜就好（露宿也行）。' : `睡床 ${w.s} 夜，或找大夫治傷 ${w.s} 次。`,
    fix: `${w.b || w.k === 'inner' ? '' : WN_HOW[w.k] + '。'}在床上睡一夜好一級；大夫治傷當場好一級（${WN.FEE[w.s]} 兩）${w.k === 'cut' && w.s === 1 ? '；包紮過的露宿也會好' : '；露宿好不了'}。` };
};
{ const SC0 = sickCharHTML; sickCharHTML = function () {
  const L = wnList(); let h = SC0(); if (!L.length) return h;
  // sick.js 自己的「傷口」籤跟皮肉傷同一個圖：有傷勢時只留傷勢這邊（化膿寫在皮肉傷的說明裡）；病況只剩它就整段不出
  h = h.replace(/<span class="schip" data-sick="wound"[^>]*><img[^>]*><i class="sdots[^"]*">(<b><\/b>)*<\/i><\/span>/, '').replace('<div class="sec">病況</div><div class="schips"></div>', '');
  const chips = L.map((w, i) => `<span class="schip" data-wn="${i}"${chStTip('wn:' + i)}><img src="${wnIco(w.k)}" alt="">${sickDots(w.s === 2 ? 'severe' : 'light')}<em>${WN_NAME[w.k].replace('傷', '')}${w.b ? (w.k === 'bone' ? '・夾板' : '・紮') : ''}</em></span>`);
  return h + `<div class="sec">傷勢</div><div class="schips">${chips.join('')}</div>`;
}; }
