'use strict';
/* V2-WH 山野乙：野營、探幽、釣魚、農事的新本事（SPEC-V2-SKILL 7.2、7.6）。登記與效果都在這支，效果一律包一層接到 camp.js、clime.js、bliz.js、sick.js、
 * dun*.js、grave.js、fish.js、season2.js、farm.js、evt_flood.js 上；別的檔不動。隱藏本事（_h1、_h2）只登記與做效果，怎麼碰到歸 WD（skLuck）。
 * 存檔 S.wh = { shed 草棚 { m, x, y, until }, ember 火種帶到幾時, wo 打窩 { m, x, y, until }, qiao { 層鍵: 敲了幾次 }, mk { 層鍵: [格] } 留的記號,
 *   floor 上一次報過樓梯的層鍵, se { 釣點鍵: 看過水色的採集日 }, chao { d, ks } 識潮多給過的釣點 }；缺了 whS() 補。
 * 田上的新欄位：p.prev 上一季種什麼、p.whLun 這一輪是輪作、p.whFz 施了堆肥的那一季、p.whFat 淤土肥到第幾季。
 * 物件 1510（草棚）；物品 wh_compost（堆肥）。 */

Object.assign(O, { WH_SHED: 1510 });
ODEF[O.WH_SHED] = { n: '草棚', b: false, s: false, l: 0, t: '臨時搭的草棚，枝條搭架、上頭鋪草（或一張獸皮）。今夜雨雪淋不到底下。', mini: '#9a8450' };
const WH = {
  SHED: { mins: 30, wood: 2, cold: 0.5 },          // 搭棚：半個時辰、柴 2 或獸皮 1、棚底下受寒 ×0.5
  YU_WOOD: 1, EMBER_H: 24, EMBER_BURN: 2,          // 雨裡生火多一根柴；火種帶一天、火種生的火照兩根柴燒
  SITE: { rec: 1.2, risk: 0.7 },                   // 選地：好地方回復 +20%、夜襲 −30%
  NIGHT_R: 12,                                     // 夜裡野外小地圖只看得清身邊 12 格（看星：晴夜不縮）
  QIAO: { n: 3, r: 5, mins: 10 },                  // 敲壁：一層三次、五格內
  DENG: 0.5,                                       // 省燈：火把、提燈的一份油多撐一半
  YE: { night: 1.2, ice: 0.8 },                    // 夜釣：冬天不減、夜裡 ×1.2、冰洞咬鉤率 0.6→0.8
  WO: { mins: 10, h: 12, mul: 2, r: 3 },           // 打窩：十分鐘、半天、咬鉤 ×2、三格內
  LUN: 0.15, ZHONG: 0.3, SHUI: 10                  // 輪作多一成半、留種多三成一包、引水十分鐘
};
function whS() { const w = S.wh || (S.wh = {}); if (!w.qiao) w.qiao = {}; if (!w.mk) w.mk = {}; if (!w.se) w.se = {}; return w; }
// 某個人（DEF id）跟你的交情：現在這張圖或存著的別張圖裡找得到的那一位
function whAff(def) {
  let a = -999; const look = (L) => { for (const e of L || []) if (e.def === def && typeof e.aff === 'number') a = Math.max(a, e.aff); };
  if (S) { look(S.ents); for (const m in S.maps || {}) look(S.maps[m] && S.maps[m].ents); }
  return a === -999 ? 0 : a;
}
const whAffWhy = (def, n, more) => (whAff(def) < n ? `要交情 ${n}（現在 ${Math.max(0, Math.round(whAff(def)))}）${more ? '・' + more : ''}` : '');
const whDir = (dx, dy) => { if (!dx && !dy) return '腳下'; const a = Math.atan2(dy, dx) * 180 / Math.PI, i = Math.round(((a + 360) % 360) / 45) % 8; return ['東', '東南', '南', '西南', '西', '西北', '北', '東北'][i]; };
let WH_FL = [];   // 閃一下的格子 [{ m, x, y, t0, c, dur }]（只是畫面）
const whFlash = (x, y, c, dur) => WH_FL.push({ m: CUR_MAP, x, y, t0: performance.now(), c: c || '#ffe08a', dur: dur || 1600 });

/* ======================================================================
 * 登記
 * ====================================================================== */
// ── 野營 ying ──
skHow('ying', '搭棚、拔營帶走火種'); skHow('ying', '雨雪、風雪夜裡在野外過夜');
skDef({ id: 'ying_yu', prof: 'ying', lv: 35, way: 'book', n: '雨裡生火', ic: 'sk_fire', bk: { n: '行旅備要', price: 50, at: ['kezhan', 'zahuo'] },
  d: `大雨沒遮蔽也生得起火，柴多耗 ${WH.YU_WOOD} 根。` });
skDef({ id: 'ying_peng', prof: 'ying', lv: 20, kind: 'act', use: 'field', n: '搭棚', ic: 'sk_tent', tgt: 'self',
  d: `在野外技能列上按：花半個時辰，用柴 ${WH.SHED.wood} 根（或獸皮 1 張）在腳下搭個草棚，到隔天中午才拆。棚底下（身邊一格）雨雪淋不到、算有遮蔽（生得起火、睡得好、不淋濕），受寒減半。`,
  can: () => whPengWhy(), run: () => whPeng() });
skDef({ id: 'ying_xing', prof: 'ying', lv: 30, n: '看星', ic: 'sk_star', d: `晴夜認得星斗：夜裡在野外，小地圖照樣看得清整張（不會只剩身邊 ${WH.NIGHT_R} 格）。` });
skDef({ id: 'ying_zhong', prof: 'ying', lv: 40, n: '留火種', ic: 'sk_fire', d: `離開燒著的營火或餘燼時包一塊火種帶走：${WH.EMBER_H} 小時內下一次生火不用柴與火折子、不花時間（火照兩根柴燒）。` });
skDef({ id: 'ying_xuan', prof: 'ying', lv: 60, way: 'teach', n: '選地', ic: 'sk_tent',
  teach: [{ who: 'np_bone', fee: 0, why: () => whAffWhy('np_bone', 10, '跟他一起守過夜火的交情') }, { who: 'stall_meat', fee: 0, why: () => (guildRank('shanlie') < 2 ? '要山獵盟老獵' : '') }],
  d: `露宿的選單寫出這裡紮營是好地方還是差地方（背風靠樹石、地乾、離水遠）；好地方睡覺回復 +${Math.round((WH.SITE.rec - 1) * 100)}%、夜裡被野獸摸上來的機會 −${Math.round((1 - WH.SITE.risk) * 100)}%。` });
skDef({ id: 'ying_h1', prof: 'ying', lv: 60, hid: 1, way: 'luck', n: '天當被', ic: 'sk_snow', luck: { kind: 'count', n: 1, hint: '暴風雪裡在野外過完一夜，還活著' },
  d: '露宿睡著時不再受寒（寒意只降不升）、不會凍傷；暴風雪裡照樣生得起火。' });
skDef({ id: 'ying_h2', prof: 'ying', lv: 40, hid: 1, way: 'luck', n: '水裡的一夜', ic: 'sk_water', luck: { kind: 'event', hint: '春汛那幾天，在灰窯原的野外過一夜' },
  d: '泥地、濕地上照樣睡得下（生火還是不行）；露宿時淋雨雪不會因為濕而染風寒。' });

// ── 探幽 tanyou ──
skHow('tanyou', '下地城、敲壁找暗門'); skHow('tanyou', '細看墳、墓室與壁畫');
skDef({ id: 'tanyou_ange', prof: 'tanyou', lv: 40, way: 'teach', n: '看得出暗格', ic: 'sk_key',
  teach: [{ who: 'np_bone', fee: 0, why: () => whAffWhy('np_bone', 10, '或帶一塊無名骨去讓他安葬') }, { who: 'fz_mojin', fee: 40, why: () => '' }],
  d: '拆陷阱、拆機關必成；開棺、看陪葬時多看出一處暗格（多一件東西、能多拿一件）。' });
skDef({ id: 'tanyou_ji', prof: 'tanyou', lv: 15, n: '留記號', ic: 'sk_map', d: '地城裡走過的岔口在小地圖上留一個記號；出去的那道樓梯在小地圖上一閃一閃。' });
skDef({ id: 'tanyou_qiao', prof: 'tanyou', lv: 20, kind: 'act', use: 'field', n: '敲壁', ic: 'sk_wall', tgt: 'self',
  d: `在地城裡技能列上按：花 ${WH.QIAO.mins} 分鐘敲一圈牆，${WH.QIAO.r} 格內還沒察覺的陷阱、機關，和空心的暗門都亮一下（陷阱記上小地圖）。一層 ${WH.QIAO.n} 次。`,
  can: () => whQiaoWhy(), run: () => whQiao() });
skDef({ id: 'tanyou_deng', prof: 'tanyou', lv: 35, n: '省燈', ic: 'sk_lamp', d: `點上的火把、提燈新添的一份油多撐 ${WH.DENG * 100}%。` });
skDef({ id: 'tanyou_tu', prof: 'tanyou', lv: 60, way: 'book', n: '看土', ic: 'sk_eye', bk: { n: '葬經殘卷', price: 140, at: ['faqiu', 'guishi'], drop: '無名古塚的墓主身上' },
  d: '墳與墓室的說明寫出土有沒有被人動過、底下有沒有機關；進古塚的每一層就知道這一層的機關是哪幾類。' });
skDef({ id: 'tanyou_h1', prof: 'tanyou', lv: 60, hid: 1, way: 'luck', n: '識途', ic: 'sk_map', luck: { kind: 'count', n: 3, hint: '下到三座不同地城的最深層' },
  d: '進地城的每一層，就知道往下的樓梯在哪個方向、多遠（小地圖上也標出來）。' });
skDef({ id: 'tanyou_h2', prof: 'tanyou', lv: 45, hid: 1, way: 'luck', n: '壁畫', ic: 'sk_scroll', luck: { kind: 'find', hint: '沉淵祭窟最底，有一面沒人提過的壁畫' },
  d: '地城裡的遺骸、滲水、牆後的動靜、斷橋、供桌，多一個只有你看得懂的選項（比原本最好的略好，或換一種好處）。' });

// ── 釣魚 diao ──
skHow('diao', '打窩、冰釣'); skHow('diao', '雨後、漲水天下竿');
skDef({ id: 'diao_ye', prof: 'diao', lv: 35, way: 'teach', n: '夜釣', ic: 'sk_moon',
  teach: [{ who: 'stall_fish', fee: 0, why: () => whAffWhy('stall_fish', 8) || (whFresh() < 3 ? '要帶三尾鮮魚' : '') }, { who: 'fz_netter', fee: 0, why: () => whAffWhy('fz_netter', 8) || (whFresh() < 3 ? '要帶三尾鮮魚' : '') }],
  d: `冬天、冰上下竿不再減咬鉤（冬天 ×0.6 取消、冰洞咬鉤率 ${SE.ICE.bite}→${WH.YE.ice}）；夜裡咬鉤 ×${WH.YE.night}。` });
skDef({ id: 'diao_se', prof: 'diao', lv: 15, n: '看水色', ic: 'sk_eye', d: '走到魚影兩格內，看得出這處現在會上什麼魚（寫在日誌與頭上）。' });
skDef({ id: 'diao_wo', prof: 'diao', lv: 20, kind: 'act', use: 'field', n: '打窩', ic: 'sk_fish', tgt: 'self',
  d: `在水邊技能列上按：撒一把餌（蚯蚓、肉屑或一份糧），花 ${WH.WO.mins} 分鐘；半天內在這裡（${WH.WO.r} 格內）下竿咬鉤率 ×${WH.WO.mul}，等得也短。`,
  can: () => whWoWhy(), run: () => whWo() });
skDef({ id: 'diao_liu', prof: 'diao', lv: 40, n: '溜魚', ic: 'sk_hook', d: '拉竿時線不會斷：線繃滿了照樣能溜，只怕回合用完魚脫鉤。' });
skDef({ id: 'diao_chao', prof: 'diao', lv: 60, n: '識潮', ic: 'sk_water', d: '雨天、雨後一天、春汛那幾天：每處魚影第一次釣上魚時多一尾。' });
skDef({ id: 'diao_h1', prof: 'diao', lv: 60, hid: 1, way: 'luck', n: '冰下釣', ic: 'sk_snow', luck: { kind: 'count', n: 3, hint: '在暴風雪後的厚冰上釣起三尾肥鯉' },
  d: '冰釣上大魚（肥鯉、銀梭）的機會加倍。' });
skDef({ id: 'diao_h2', prof: 'diao', lv: 40, hid: 1, way: 'luck', n: '退水的坑', ic: 'sk_fish', luck: { kind: 'event', hint: '春汛退了以後，到田裡、路邊的水坑撿過擱淺的魚' },
  d: '雨後第一天（昨天下雨、今天沒下），每處魚影第一竿咬鉤的必是好魚（河裡肥鯉、冷水銀梭、沼裡沼鱔）。' });

// ── 農事 nong ──
skHow('nong', '引水、清淤、堆肥'); skHow('nong', '換著種、搶收');
skDef({ id: 'nong_lun', prof: 'nong', lv: 35, way: 'teach', n: '輪作', ic: 'sk_sprout', teach: [{ who: 'ks_laonong', fee: 0, why: () => whAffWhy('ks_laonong', 10, '幫他收過一季') }],
  d: `同一畦換種跟上一季不同的作物，收成多一成半（${WH.LUN * 100}%，零頭擲骰）。田的說明寫上一季種什麼。` });
skDef({ id: 'nong_tian', prof: 'nong', lv: 45, way: 'book', n: '看天', ic: 'sk_eye', bk: { n: '農桑輯要', price: 60, at: ['zahuo', 'fest'] },
  d: '田的說明多一句：明天會不會下雨、要不要澆、熱旱要不要澆兩次。' });
skDef({ id: 'nong_zhong', prof: 'nong', lv: 15, n: '留種', ic: 'sk_sprout', d: `收成時另有 ${WH.ZHONG * 100}% 多留一包種子（跟原本的留種分開擲）。` });
skDef({ id: 'nong_shui', prof: 'nong', lv: 20, kind: 'act', use: 'field', n: '引水', ic: 'sk_water', tgt: 'self',
  d: `站在田邊、身邊三格有水（河、井、水缸）時在技能列上按：花 ${WH.SHUI} 分鐘開溝，相連的田今天一次澆完（熱旱也澆足）。`,
  can: () => whShuiWhy(), run: () => whShui() });
skDef({ id: 'nong_fei', prof: 'nong', lv: 30, way: 'teach', n: '堆肥', ic: 'sk_sprout', teach: [{ who: 'ks_laonong', fee: 0, why: () => whAffWhy('ks_laonong', 5) }],
  d: '霉掉的肉、魚、水草在行囊裡漚成堆肥；鏟掉爛在地裡的菜也得一份。堆肥撒在田裡管一整季：這一季每次收成 +1（跟藥渣、草木灰分開算）。' });
skDef({ id: 'nong_qiang', prof: 'nong', lv: 60, n: '搶收', ic: 'sk_hand', d: '入冬的霜、春汛潰堤的前一天，日誌與田的說明會提醒；還沒熟的作物可以搶收，得一半。' });
skDef({ id: 'nong_h1', prof: 'nong', lv: 60, hid: 1, way: 'luck', n: '靠天吃飯', ic: 'sk_sprout', luck: { kind: 'count', n: 4, hint: '春夏秋冬各收成過一次，中間沒枯死過一株' },
  d: '旱、澇、霜時你的田損失減半：熱旱澆一次就夠；潰堤泡水只退一天、熟了的一半不減收；入冬的霜只凍死一半。' });
skDef({ id: 'nong_h2', prof: 'nong', lv: 40, hid: 1, way: 'luck', n: '淤泥', ic: 'sk_water', luck: { kind: 'event', hint: '春汛退後，在淤過的田上種滿一季並收成' },
  d: '你的田淤了泥不必清（自己翻進土裡）；淤過的田到下一季結束都肥：每次收成 +1。' });

/* ======================================================================
 * 野營
 * ====================================================================== */
// ---- 草棚（搭棚）----
const whShed = () => { const s = S && S.wh && S.wh.shed; return s && s.until > S.t ? s : null; };
const whShedCover = (x, y) => { const s = whShed(); return !!(s && s.m === mapId() && outdoors() && Math.max(Math.abs(s.x - x), Math.abs(s.y - y)) <= 1); };
function whPengWhy() {
  if (!S || S.over) return '-';
  if (inFight()) return '打鬥中搭不了棚。';
  if (!outdoors()) return '搭棚要在野外。';
  const ban = campBan(P.x, P.y); if (ban) return ban;
  if (whShedCover(P.x, P.y)) return '這裡已經有棚了。';
  if (OB[K(P.x, P.y)]) return '腳下有東西，換個地方搭。';
  if (countItem('wood') + countItem('wood_wet') < WH.SHED.wood && !countItem('hide')) return `缺柴 ${WH.SHED.wood} 根或獸皮 1 張。`;
  return '';
}
function whPeng(go) {
  const why = whPengWhy(); if (why) { if (why !== '-') log(why, 'bad'); return false; }
  if (!go) return actRing(WH.SHED.mins, '搭棚', () => whPeng(1));
  if (!passTime(WH.SHED.mins, { fat: 4 })) { if (!S.over) log('有動靜，棚沒搭成。', 'bad'); return false; }
  let used;
  if (countItem('wood') + countItem('wood_wet') >= WH.SHED.wood) { const d = Math.min(countItem('wood'), WH.SHED.wood); takeItems('wood', d); takeItems('wood_wet', WH.SHED.wood - d); used = `柴 ${WH.SHED.wood} 根`; }
  else { takeItems('hide', 1); used = '一張獸皮'; }
  const until = Math.floor(S.t / 1440) * 1440 + 1440 + 720;   // 隔天中午拆
  whS().shed = { m: mapId(), x: P.x, y: P.y, until };
  gainProf('ying', 3); whShedSync();
  log(`你砍了幾根枝條搭成架子，鋪上${used === '一張獸皮' ? '獸皮' : '草葉'}，搭好一個草棚（用了${used}）。今夜棚底下淋不到雨雪。`, 'good');
  UI.float(P.x, P.y, '草棚', '#e8d08a'); UI.refresh(); return true;
}
let WH_SHED_K = -1;
function whShedSync() {
  if (WH_SHED_K >= 0 && OB[WH_SHED_K] === O.WH_SHED) { OB[WH_SHED_K] = 0; delete OVAR[WH_SHED_K]; }
  WH_SHED_K = -1;
  const s = S && S.wh && S.wh.shed; if (!s) return;
  if (s.until <= S.t) { delete S.wh.shed; return; }
  if (s.m !== mapId() || !outdoors() || !inb(s.x, s.y)) return;
  const k = K(s.x, s.y); if (OB[k] && OB[k] !== O.WH_SHED) return;
  OB[k] = O.WH_SHED; WH_SHED_K = k;
}
SHELTER_AT.push((x, y) => (whShedCover(x, y) ? '草棚' : WH_SKY ? '天' : ''));
let WH_SKY = 0;   // 天當被：睡著的那一段，風雪雨當作淋不到
{ const cr0 = coldRate; coldRate = function () {
  const r = cr0(); if (!S || !P) return r;
  if (P._camp && hasSk('ying_h1')) return Math.min(r, 0);
  if (r > 0 && exposure() === 'outdoor' && whShedCover(P.x, P.y)) return r * WH.SHED.cold;
  return r;
}; }

// ---- 雨裡生火、天當被：解開大雨、暴風雪的生不起火；火種 ----
const whEmber = () => !!(S && S.wh && S.wh.ember > S.t);
{ const li0 = lightInfo; lightInfo = function () {
  const r = li0(), L = CP.LIGHT;
  if (whEmber()) return Object.assign(r, { lack: [], useTinder: false, drill: false, useDry: 0, useWet: 0, hours: 0, ember: 1 });
  let extra = -1;
  if (r.block && r.block === SHL_DATA.WX_STR.noFireRain && hasSk('ying_yu')) extra = WH.YU_WOOD;
  else if (r.block && typeof BZ_STR !== 'undefined' && r.block === BZ_STR.noFire && hasSk('ying_h1')) extra = 0;
  if (extra < 0) return r;
  const need = L.wood + extra, dry = countItem('wood'), wet = countItem('wood_wet');
  r.block = ''; r.lack = r.lack.filter(s => !/^柴/.test(s));
  if (dry + wet < need) r.lack.unshift(`柴 ${dry + wet}/${need}`);
  r.useDry = Math.min(dry, need); r.useWet = Math.min(wet, need - r.useDry); r.rainy = 1;
  r.hours = L.h + (r.drill ? L.drillH : 0) + (r.useWet ? SHL_DATA.WX.WET_WOOD.LIGHT_H : 0) + wxLightH();
  return r;
}; }
let WH_FIRE = 0;
{ const cl0 = campLight; campLight = function () {
  if (!whEmber() || !S || S.over || S.arrest) { WH_FIRE = 1; try { return cl0(); } finally { WH_FIRE = 0; } }
  // 火種：不用柴、火折子，不花時間；火照兩根柴燒
  const ban = campBan(P.x, P.y); if (ban) { log(ban, 'bad'); return false; }
  if (fireNear(P.x, P.y)) { log('營火已經燒著了。'); return false; }
  if (dangerNear()) { log('附近有敵人，沒辦法生火。', 'bad'); return false; }
  const block = wxFireBlock() || (wxHere() === 'downpour' && !(sheltered() || hasTarp()) && !hasSk('ying_yu') ? SHL_DATA.WX_STR.noFireRain : '');
  if (block && !(typeof BZ_STR !== 'undefined' && block === BZ_STR.noFire && hasSk('ying_h1'))) { log(block, 'bad'); return false; }
  const sp = fireSpot(); if (!sp) { log('旁邊沒有空地可以生火。', 'bad'); return false; }
  const h = Math.min(CP.CAP_H, WH.EMBER_BURN * burnH());
  S.fires = fires().filter(f => f.x !== sp[0] || f.y !== sp[1]);
  S.fires.push({ x: sp[0], y: sp[1], until: S.t + Math.round(h * 60) });
  S.wh.ember = 0; gainProf('ying', 2);
  log(`你掏出帶著的火種，吹兩口氣、添上枯枝，火一下就起來了，能燒 ${Math.round(h * 10) / 10} 小時。`, 'good');
  fireSync(); UI.refresh(); return true;
}; }
// 帶走火種：身邊兩格有燒著的火或餘燼，走開的那一刻包一塊
let WH_NEARF = null;
function whEmberTick() {
  if (!S || !P || P._away || !hasSk('ying_zhong')) { WH_NEARF = null; return; }
  const f = (S.fires || []).find(q => fireState(q) !== 'ash' && Math.max(Math.abs(q.x - P.x), Math.abs(q.y - P.y)) <= WARM_R);
  if (f) { WH_NEARF = f; return; }
  const g = WH_NEARF; WH_NEARF = null;
  if (g && (S.fires || []).includes(g) && fireState(g) !== 'ash' && !whEmber()) {
    whS().ember = S.t + WH.EMBER_H * 60;
    log('臨走前你從火堆裡撥出一塊紅炭，裹進陶罐帶著走（一天內生火不用柴、火折子）。', 'good'); UI.float(P.x, P.y, '火種', '#ffb060');
  }
}
// 水裡的一夜：泥地、濕地上也睡得下（生火照舊不行）
let WH_SLEEP = 0;
{ const cb0 = campBan; campBan = function (x, y) {
  const r = cb0(x, y); if (!r || !WH_SLEEP || WH_FIRE || !hasSk('ying_h2')) return r;
  const g = GR[K(x, y)];
  if ((r === '這裡沒辦法生火。' && wetGround(g)) || /泡水的爛泥/.test(r)) return '';
  return r;
}; }
// 選地：這一格紮營好不好
function whSite(x, y) {
  const hard = (o) => o === O.TREE || o === O.PINE || o === O.ROCK || o === O.BUSH;
  let cover = 0, wet = 0;
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    if (!dx && !dy) continue; const a = x + dx, b = y + dy; if (!inb(a, b)) continue; const k = K(a, b);
    if (hard(OB[k])) cover++;
    if (GR[k] === G.WATER || GR[k] === G.DEEP || wetGround(GR[k])) wet++;
  }
  if (wetGround(GR[K(x, y)]) || wet >= 2) return { g: 'bad', why: '地濕、離水太近，夜裡潮氣重' };
  if (ROAD[K(x, y)]) return { g: 'bad', why: '在路上，過路的人與野獸都撞得到' };
  if (cover >= 2 || shelterAt(x, y)) return { g: 'good', why: shelterAt(x, y) ? `${shelterAt(x, y)}底下，背風` : '背靠樹石，地是乾的' };
  return { g: '', why: '空曠，說不上好壞' };
}
const whSiteGood = () => outdoors() && hasSk('ying_xuan') && whSite(P.x, P.y).g === 'good';
{ const si0 = sleepInfo; sleepInfo = function () { const r = si0(); if (whSiteGood()) r.rec *= WH.SITE.rec; return r; }; }
{ const cr0 = campRisk; campRisk = function (t) { const r = cr0(t); return whSiteGood() ? r * WH.SITE.risk : r; }; }
// 露宿：天當被（睡著時算有遮蔽、凍傷改成撐過去）、水裡的一夜（濕地睡得下）
{ const cs0 = campSleep; campSleep = function () {
  const h1 = hasSk('ying_h1'), n0 = S.log.length, frost = typeof BZ_STR !== 'undefined' ? BZ_STR.frostbite : null;
  WH_SLEEP = 1; WH_SKY = h1 ? 1 : 0;
  let sc0 = null; if (h1 && typeof sickCatch === 'function') { sc0 = sickCatch; sickCatch = function (id, p, how) { return id === 'dong' ? false : sc0(id, p, how); }; }
  try { return cs0(); }
  finally {
    WH_SLEEP = 0; WH_SKY = 0; if (sc0) sickCatch = sc0;
    if (h1 && frost) for (let i = n0; i < S.log.length; i++) if (S.log[i].t === frost) Object.assign(S.log[i], { t: '風雪颳了一夜，你天當被、地當床，裹緊了身子，一點也沒凍著。', c: 'good' });
  }
}; }
{ const st0 = sickTick; sickTick = function (o) {
  if (!(P && P._camp && P.sick && hasSk('ying_h2'))) return st0(o);
  const w0 = P.sick.wetDay; P.sick.wetDay = day();
  try { return st0(o); } finally { if (P.sick.wetDay === day()) P.sick.wetDay = w0; }
}; }
// 露宿選單多一行：選地、火種、草棚、雨裡生火
{ const cm0 = campMenu; campMenu = function () {
  const op0 = openPanel;
  openPanel = function (def) {
    if (def && def.render) { const r0 = def.render; def.render = function () { WH_SLEEP = 1; let o; try { o = r0.apply(this, arguments); } finally { WH_SLEEP = 0; } const n = whCampNote(); if (n && o && o.body) o.body = o.body.replace('<div class="opts">', `<p class="note">${esc(n)}</p><div class="opts">`); return o; }; }
    return op0(def);
  };
  try { return cm0.apply(this, arguments); } finally { openPanel = op0; }
}; }
function whCampNote() {
  const t = [];
  if (hasSk('ying_xuan') && outdoors()) { const s = whSite(P.x, P.y); t.push(`選地：${s.g === 'good' ? '好地方' : s.g === 'bad' ? '差地方' : '平平'}——${s.why}${s.g === 'good' ? `（回復 +${Math.round((WH.SITE.rec - 1) * 100)}%、夜襲 −${Math.round((1 - WH.SITE.risk) * 100)}%）` : ''}`); }
  if (whEmber()) t.push(`身上帶著火種（${Math.max(1, Math.ceil((S.wh.ember - S.t) / 60))} 小時內生火不用料）`);
  if (whShedCover(P.x, P.y)) t.push('草棚底下：淋不到雨雪、受寒減半');
  return t.join('。');
}

// ---- 看星：夜裡野外小地圖只看得清身邊；晴夜看星的人不受影響 ----
const whClearSky = () => !['overcast', 'fog', 'heavyfog'].concat(SHL_DATA.WX.PRECIP).includes(SHL_TIME.weatherHere(S.t));
const whNightDim = () => !!(S && P && outdoors() && !inTown(P.x, P.y) && SHL_TIME.phaseOf(S.t) === 'night' && !(hasSk('ying_xing') && whClearSky()));
{ const dm0 = drawMini; drawMini = function () {
  dm0(); if (!S || !P) return;
  if (whNightDim()) {
    const r = WH.NIGHT_R; mctx.save(); mctx.fillStyle = 'rgba(6,10,18,.62)'; mctx.beginPath(); mctx.rect(0, 0, mini.width, mini.height); mctx.rect(P.x + r + 1, P.y - r, -(2 * r + 1), 2 * r + 1); mctx.fill('evenodd'); mctx.restore();
  }
  if (!outdoors()) whMiniDun();
}; }

/* ======================================================================
 * 探幽
 * ====================================================================== */
// 這一層的鍵（同一輪同一層固定）
const whDunKey = () => { const M = MAPS[mapId()]; return M && M.key ? M.key() : mapId() + ':' + (S.dun ? S.dun.s + ':' + S.dun.c : ''); };
// 這一層的陷阱：{ F 格局, st 狀態陣列, put(k, tr) 擺上察覺了的陷阱 }
function whTraps() {
  const id = mapId();
  if (id.startsWith('guyao') && S.dun) { const f = curF(); return { F: dunLayout(f), st: dst(f).tr, put: (k, tr) => mapSet(k, TRAP_O[tr.k]) }; }
  if (id.startsWith('jiku') && typeof jkLayout === 'function') { const f = jkF(); return { F: jkLayout(f), st: jkFS(f).tr, put: (k, tr) => mapSet(k, O.JK_TRAP, JK_TH.traps.indexOf(tr.k)) }; }
  if (id.startsWith('rift') && typeof rkLayout === 'function') { const f = rkF(); return { F: rkLayout(f), st: rkFS(f).tr, put: (k, tr) => mapSet(k, O.RK_TRAP, RK_TH.traps.indexOf(tr.k)) }; }
  if (id.startsWith('tomb') && typeof tombLayout === 'function') { const f = tombF(), t = tombSt(); return { F: tombLayout(f), st: t.tr[f] || (t.tr[f] = []), put: (k, tr) => mapSet(k, O.TTRAP, GZ_TRAPS.indexOf(tr.k)) }; }
  return null;
}
// ---- 敲壁 ----
function whQiaoWhy() {
  if (!S || S.over) return '-';
  if (inFight()) return '打鬥中沒空敲牆。';
  if (outdoors() || !whTraps()) return '敲壁要在地城裡。';
  if ((whS().qiao[whDunKey()] || 0) >= WH.QIAO.n) return `這一層已經敲過 ${WH.QIAO.n} 次了。`;
  return '';
}
function whQiao(go) {
  const why = whQiaoWhy(); if (why) { if (why !== '-') log(why, 'bad'); return false; }
  if (!go) return actRing(WH.QIAO.mins, '敲壁', () => whQiao(1));
  if (!dunChannel(WH.QIAO.mins / DSTEP)) { if (!S.over) log(DS.log.broke, 'bad'); return false; }
  const key = whDunKey(), Q = whS().qiao; Q[key] = (Q[key] || 0) + 1;
  for (const k in Q) if (k !== key && Object.keys(Q).length > 12) delete Q[k];
  const T = whTraps(), near = (x, y) => Math.abs(x - P.x) + Math.abs(y - P.y) <= WH.QIAO.r, got = [];
  T.F.traps.forEach((tr, i) => {
    const [x, y] = cellXY([tr.x, tr.y]), k = K(x, y); if ((T.st[i] || 0) >= 2 || !near(x, y)) return;
    T.st[i] = 2; T.put(k, tr); SEEN[k] = 1; if (typeof miniPaint === 'function') miniPaint(k);
    whFlash(x, y, '#ff7a5a'); got.push(TRAPS[tr.k].name);
  });
  // 暗門：牆後的動靜那一面空心的牆（還沒敲開的）
  const x = typeof devCtx === 'function' && devCtx(); let door = 0;
  if (x) for (const rm of evRooms(x.F)) {
    if (rm.d.id !== 'wall' || !rm.d.wall || x.rs(rm).wall) continue;
    const [ax, ay] = cellXY([rm.x, rm.y]), [bx, by] = cellXY(rm.d.wall), n = Math.max(Math.abs(bx - ax), Math.abs(by - ay));
    for (let i = 1; i < n; i++) { const tx = ax + Math.round((bx - ax) * i / n), ty = ay + Math.round((by - ay) * i / n); if (OB[K(tx, ty)] === O.DWALL && near(tx, ty)) { whFlash(tx, ty, '#ffe08a', 2400); door = 1; } }
  }
  gainProf('tanyou', 2);
  const left = WH.QIAO.n - Q[key];
  log(`你沿著牆一路敲過去，聽著回聲。${got.length ? `敲出了${got.join('、')}，記下了位置。` : '附近沒有藏著的陷阱。'}${door ? '有一面牆是空心的——後面還有一間。' : ''}（這一層還能敲 ${left} 次）`, got.length || door ? 'good' : '');
  UI.refresh(); return true;
}
// ---- 看得出暗格：拆陷阱必成（dun_room.js 的 trapDisP 讀 TR.dis0／disMax，是常數箭頭，只好在資料上改成會看本事的值） ----
for (const kk of ['dis0', 'disMax']) { let v = TR[kk]; Object.defineProperty(TR, kk, { configurable: true, enumerable: true, get: () => (S && P && hasSk('tanyou_ange') ? 1 : v), set: (n) => { v = n; } }); }
// 開棺、陪葬：多看出一處暗格（一座墳一次、古塚一處陪葬一輪一次）
{ const cp0 = coffinPanel; coffinPanel = function (r, o) {
  if (!hasSk('tanyou_ange')) return cp0(r, o);
  o = Object.assign({}, o || {});
  if (o.items) {   // 古塚的陪葬：照標題記這一輪看過沒
    const t = tombSt(), w = t.whAnge || (t.whAnge = {}), key = (o.title || '') + ':' + t.c;
    if (!w[key]) { w[key] = 1; o.items.push(whAngeItem(0.6)); o.max = (o.max || o.items.length - 1) + 1; log('你在槨板夾層裡摸到一處暗格，裡頭還藏著一件。', 'good'); }
    else if (o.max !== undefined) o.max = Math.max(o.max, o.items.length);
  } else if (r && r.rec) {
    const rec = r.rec;
    if (!rec.whAnge && rec.loot) { rec.whAnge = 1; rec.loot.push(whAngeItem(0.3)); log('棺底的木板敲起來是空的——一處暗格，裡頭還有一件。', 'good'); }
    if (rec.whAnge) o.max = (GV.TAKE[tableOf(r)] || 3) + 1;
  }
  return cp0(r, o);
}; }
const whAngeItem = (hi) => (rnd() < hi && ITEMS.relic_mid ? { id: 'relic_mid', n: 1, st: 'tomb' } : rnd() < 0.5 ? { id: 'gold', n: ri(6, 14) } : { id: ITEMS.relic_lo ? 'relic_lo' : 'dogtag', n: 1, st: 'tomb' });
// ---- 看土：墳、陪葬的說明 ----
for (const o of [O.GWOOD, O.GSTONE, O.GKID, O.GPIT, O.GFILL]) { const h0 = ODEF[o].hint; ODEF[o].hint = function (k, x, y) {
  const h = h0.apply(this, arguments); if (!h || !hasSk('tanyou_tu')) return h;
  const r = graveOf(x, y); if (!r) return h; const d = r.rec.dug || 0;
  return Object.assign({}, h, { st: [h.st, d === 0 ? (r.rec.probed ? '看土：只探過，土沒翻過；底下沒有機關' : '看土：土沒人動過；底下沒有機關') : d === 3 ? '看土：挖開過又填回去' : '看土：剛挖開'].filter(Boolean).join('；') });
}; }
{ const h0 = ODEF[O.TSLOT].hint; ODEF[O.TSLOT].hint = function (k, x, y) {
  const h = h0.apply(this, arguments); if (!hasSk('tanyou_tu')) return h;
  return Object.assign({}, h, { st: [h.st, whTombNote()].filter(Boolean).join('；') });
}; }
function whTombNote() {
  if (!mapId().startsWith('tomb')) return '';
  const f = tombF(), F = tombLayout(f), t = tombSt(), st = t.tr[f] || [], kinds = [...new Set(F.traps.filter((tr, i) => (st[i] || 0) < 3).map(tr => TRAPS[tr.k].name))];
  const took = t.main || Object.values(t.slots || {}).some(L => !L || !L.length);
  return `看土：這一層${kinds.length ? '還有機關——' + kinds.join('、') : '的機關都拆了或觸發過'}；${took ? '陪葬被人動過' : '陪葬沒人動過'}`;
}
// ---- 省燈：新點的火把、新添的油多撐一半 ----
{ const lu0 = lightUse; lightUse = function (id) {
  const L0 = Object.assign({}, P.lights || {}), oil = countItem(DLT.lantern.oil), wood = countItem('wood'), t0 = S.t;
  const r = lu0(id); if (!r || !hasSk('tanyou_deng') || !P.lights) return r;
  const L = P.lights;
  if (L.torch && countItem('wood') < wood && (!L0.torch || L0.torch.until !== L.torch.until)) { const add = Math.round((L.torch.until - t0) * WH.DENG); L.torch.until += add; log(`你把火把的油布纏得緊些，能多撐 ${Math.round(add / 6) / 10} 小時。`); }
  if (L.lantern && countItem(DLT.lantern.oil) < oil) { const add = Math.round(DLT.lantern.steps * DSTEP * WH.DENG); L.lantern.until += add; P.lamp = (P.lamp || 0) + add; log(`你把燈芯捻細了，這一份油能多撐 ${Math.round(add / 6) / 10} 小時。`); }
  return r;
}; }
// ---- 留記號、識途、看土：進一層、每一步 ----
const WH_DOWN = () => [O.DSTAIR_DN, O.JK_DN, O.RK_DN, O.DYDN].filter(v => v !== undefined);
const WH_UP = () => [O.DSTAIR_OUT, O.DSTAIR_UP, O.JK_UP, O.JK_OUT, O.RK_UP, O.RK_OUT, O.DYUP].filter(v => v !== undefined);
function whFind(ids) { let best = null, bd = 1e9; for (let k = 0; k < MW * MH; k++) if (ids.includes(OB[k])) { const x = k % MW, y = (k / MW) | 0, d = Math.abs(x - P.x) + Math.abs(y - P.y); if (d < bd) { bd = d; best = [x, y]; } } return best; }
{ const da0 = dunArrive; dunArrive = function () {
  da0(); if (!S || !P || outdoors()) return;
  const key = whDunKey(), w = whS(); if (w.floor === key) return; w.floor = key;
  if (hasSk('tanyou_h1')) {
    const at = whFind(WH_DOWN());
    if (at) { const dx = at[0] - P.x, dy = at[1] - P.y; log(`你在心裡把這一層的路走了一遍：往下的樓梯在${whDir(dx, dy)}，約 ${Math.abs(dx) + Math.abs(dy)} 步。`, 'good'); }
    else log('你在心裡把這一層的路走了一遍：這一層沒有往下的路了（或還沒打開）。', 'sys');
  }
  if (hasSk('tanyou_tu') && mapId().startsWith('tomb')) log(whTombNote() + '。', 'sys');
}; }
function whMarkTick() {
  if (!S || !P || outdoors() || !hasSk('tanyou_ji')) return;
  if ((P.x - DOX - 4) % DCW || (P.y - DOY - 3) % DCH_) return;
  const open = DIRS.filter(([dx, dy]) => passable(P.x + dx, P.y + dy)).length; if (open < 3) return;
  const w = whS(), key = whDunKey(), L = w.mk[key] || (w.mk[key] = []), k = K(P.x, P.y);
  if (L.includes(k)) return;
  L.push(k); const ks = Object.keys(w.mk); if (ks.length > 8) delete w.mk[ks[0]];
  UI.float(P.x, P.y, '留記號', '#ffe08a');
}
function whMiniDun() {
  const blink = ((performance.now() / 400) | 0) % 2, w = S.wh;
  if (hasSk('tanyou_ji')) {
    for (const k of (w && w.mk[whDunKey()]) || []) { const x = k % MW, y = (k / MW) | 0; mctx.fillStyle = '#0d141a'; mctx.fillRect(x - 1, y - 1, 3, 3); mctx.fillStyle = '#ffe08a'; mctx.fillRect(x, y, 1, 1); }
    const up = whFind(WH_UP()); if (up && SEEN[K(up[0], up[1])]) { mctx.fillStyle = blink ? '#8fd07f' : '#0d141a'; mctx.fillRect(up[0] - 1, up[1] - 1, 3, 3); }
  }
  if (hasSk('tanyou_h1')) { const dn = whFind(WH_DOWN()); if (dn) { mctx.fillStyle = blink ? '#7fb8ff' : '#0d141a'; mctx.fillRect(dn[0] - 1, dn[1] - 1, 3, 3); } }
}
// ---- 壁畫：地城事件多一個只有你看得懂的選項 ----
const WH_EV = {
  bones: ['wh_mark', '照壁畫上的記號摸（30 分鐘）', '只有你看得懂：摸得到他縫在衣裡的東西，又不驚動他'],
  seep: ['wh_src', '循壁畫上的水紋找源頭', '只有你看得懂：乾淨的活水，疲累 −10，不會鬧肚子'],
  wall: ['wh_seam', '照壁畫指的縫撬開（5 分鐘）', '只有你看得懂：從背面撬開，守在裡頭的東西不會醒'],
  bridge: ['wh_way', '照壁畫走旁邊的暗道', '只有你看得懂：一定過得去'],
  altar: ['wh_rite', '照壁畫上的禮數拜', '只有你看得懂：不用香，下一群對方照樣站不穩；供桌底下還壓著幾枚錢']
};
for (const id in WH_EV) {
  const E = EV[id], [o, a, b] = WH_EV[id], base = E.opts.slice(), do0 = E.do;
  EVS[id].opts[o] = [a, b];
  Object.defineProperty(E, 'opts', { configurable: true, enumerable: true, get: () => (S && P && hasSk('tanyou_h2') ? base.concat(o) : base) });
  E.do = function (c, x, rm, rs) { return c === o ? whEvDo(id, x, rm, rs) : do0.apply(this, arguments); };
}
function whEvDo(id, x, rm, rs) {
  if (id === 'bones') {
    if (!dunChannel(DSTP.event)) return null;
    const s = 8 + Math.floor(devRoll(x, rm, 'whs') * 8), got = [`銀 ${s} 兩`]; P.gold += s;
    if (ITEMS.gu_page && devRoll(x, rm, 'whp') < 0.3) got.push(devAdd('gu_page', 1));
    return { t: `你照著壁畫上的記號，從他衣襟夾層裡摸出：${got.join('、')}。他始終沒動一下。`, c: 'good' };
  }
  if (id === 'seep') { P.fat = clamp(P.fat - 10, 0, 100); return { t: '你循著壁畫上畫的水紋往裡摸，找到一眼清冽的活水，痛痛快快喝了一氣（疲累 −10）。', c: 'good' }; }
  if (id === 'wall') { const m = rm.d.mon; rm.d.mon = null; try { const r = EV.wall.do('knock', x, rm, rs); if (r) r.t += m ? '裡頭有東西睡著，你沒驚動它們。' : ''; return r; } finally { rm.d.mon = m; } }
  if (id === 'bridge') {
    const k = roomK(rm), bx = k % MW, by = (k / MW) | 0, dx = Math.sign(bx - P.x), dy = dx ? 0 : Math.sign(by - P.y), tx = bx + dx, ty = by + dy;
    if (passable(tx, ty) && !entAt(tx, ty)) moveEnt(P, tx, ty); dunSee();
    return { t: '壁畫上畫著一條貼著崖壁的小道。你摸過去，一步一步挪到了對面。', c: 'good', v: 1 };
  }
  if (id === 'altar') { S.flags.devBless = 1; const n = 4 + Math.floor(devRoll(x, rm, 'whr') * 5); P.gold += n; return { t: `你照壁畫上的樣子拜了三拜。供桌底下滾出 ${n} 枚錢，煙直直往上走。`, c: 'good', v: 1 }; }
  return null;
}
// 看土的書：古塚的墓主身上偶爾帶著
KILL_HOOKS.push((e) => { if (e.boss && typeof mapId === 'function' && mapId() === 'tomb3' && ITEMS.bk_tanyou_tu && !hasSk('tanyou_tu') && rnd() < 0.25) { addItem('bk_tanyou_tu', 1); log('墓主的衣袖裡掉出一卷發黃的《葬經殘卷》。', 'good'); } });

/* ======================================================================
 * 釣魚
 * ====================================================================== */
const whFresh = () => ['fish_small', 'river_fish', 'fish_carp', 'fish_eel', 'fish_silver'].reduce((s, id) => s + countItem(id), 0);
const whWoOn = () => { const w = S && S.wh && S.wh.wo; return !!(w && w.until > S.t && w.m === mapId() && Math.abs(w.x - P.x) + Math.abs(w.y - P.y) <= WH.WO.r); };
const whRainNow = () => SHL_DATA.WX.RAIN_KINDS.includes(SHL_TIME.weatherHere(S.t));
const whAfterRain = () => rainedYesterday() && !whRainNow();
const whTide = () => whRainNow() || rainedYesterday() || (typeof floEv === 'function' && !!floEv());
{ const b0 = fishBiteP; fishBiteP = function (sp, bait) {
  let p = b0(sp, bait); const B = FISH.BITE;
  if (hasSk('diao_ye')) { const c = fishCtx(sp); if (c.se === 3) p /= B.winter; if (c.night) p *= WH.YE.night; }
  if (whWoOn()) p *= WH.WO.mul;
  return Math.min(B.max, p);
}; }
// 打窩
const WH_BAIT = ['worm', 'bait_meat', 'ration', 'bread', 'millet', 'rice', 'corn', 'wheat'];
const whBait = () => WH_BAIT.find(id => ITEMS[id] && countItem(id)) || null;
const whWaterNear = () => DIRS.some(([dx, dy]) => fishWaterAt(P.x + dx, P.y + dy)) || DIRS.some(([dx, dy]) => fishWaterAt(P.x + 2 * dx, P.y + 2 * dy));
function whWoWhy() {
  if (!S || S.over) return '-';
  if (inFight()) return '打鬥中沒空打窩。';
  if (!outdoors() || !whWaterNear()) return '要站在水邊才打得了窩。';
  if (!whBait()) return '缺餌・蚯蚓、肉屑或一份糧。';
  return '';
}
function whWo(go) {
  const why = whWoWhy(); if (why) { if (why !== '-') log(why, 'bad'); return false; }
  if (!go) return actRing(WH.WO.mins, '打窩', () => whWo(1));
  if (!passTime(WH.WO.mins, {})) return false;
  const b = whBait(); takeItems(b, 1);
  const d = DIRS.find(([dx, dy]) => fishWaterAt(P.x + dx, P.y + dy)) || DIRS.find(([dx, dy]) => fishWaterAt(P.x + 2 * dx, P.y + 2 * dy)), wx = P.x + d[0] * (fishWaterAt(P.x + d[0], P.y + d[1]) ? 1 : 2), wy = P.y + d[1] * (fishWaterAt(P.x + d[0], P.y + d[1]) ? 1 : 2);
  whS().wo = { m: mapId(), x: wx, y: wy, until: S.t + WH.WO.h * 60, t0: performance.now() };
  gainProf('diao', 2);
  log(`你把${ITEMS[b].n}揉碎了撒進水裡，一圈圈的水紋往外散。半天內在這附近下竿，魚上得快。`, 'good');
  UI.float(wx, wy, '打窩', '#9fd0f0'); UI.refresh(); return true;
}
WK_FX.push((now, x0, y0, x1, y1) => {
  const w = S.wh && S.wh.wo; if (!w || w.until <= S.t || w.m !== mapId() || w.x < x0 - 1 || w.x > x1 + 1 || w.y < y0 - 1 || w.y > y1 + 1) return;
  const cx = w.x * 16 + 8 - camx, cy = w.y * 16 + 9 - camy;
  for (let i = 0; i < 3; i++) { const t = (now / 1400 + i / 3) % 1, r = 2 + t * 9; vg.strokeStyle = `rgba(220,240,255,${(1 - t) * .7})`; vg.lineWidth = 1; vg.beginPath(); vg.ellipse(cx, cy, r, r * .45, 0, 0, Math.PI * 2); vg.stroke(); }
  for (const [dx, dy] of [[-3, -1], [2, 1], [0, -2], [4, -1], [-1, 2]]) R(vg, ((now / 300 + dx) | 0) % 3 ? '#e8d6a8' : '#b89a6a', cx + dx, cy + dy, 1, 1);   // 漂著的餌屑
});
// 溜魚：線繃滿了也不斷
{ const ft0 = fishTurn; fishTurn = function (p, ch) {
  const F = p && p.F; if (!F || F.end || !hasSk('diao_liu')) return ft0(p, ch);
  const lim = F.lim; F.lim = 1e6;
  try { return ft0(p, ch); } finally { F.lim = lim; if (F.t >= lim) { F.t = lim - 1; if (!F.end) F.note += '（線繃緊了，你順著魚溜了一段，沒斷）'; } }
}; }
// 退水的坑：雨後第一天，每處魚影第一竿是好魚
{ const fp0 = fishPick; fishPick = function (sp, bait) {
  if (!sp || fishF('id') || !hasSk('diao_h2') || !whAfterRain() || fishLeft(sp) < sp.n) return fp0(sp, bait);
  const c = fishCtx(sp), id = c.kind === 'swamp' ? 'fish_eel' : c.kind === 'cold' && c.se >= 2 ? 'fish_silver' : 'fish_carp';
  return id;
}; }
// 識潮：漲水天每處魚影第一次上魚多一尾
{ const fl0 = fishLand; fishLand = function (id, sp) {
  const r = fl0(id, sp);
  if (sp && FISH_KINDS[id] && hasSk('diao_chao') && whTide()) {
    const w = whS(), c = w.chao && w.chao.d === gday() ? w.chao : (w.chao = { d: gday(), ks: [] }), key = mapId() + ':' + sp.k;
    if (!c.ks.includes(key)) { c.ks.push(key); addItem(id, 1); log(`水漲魚多，同一處又拉上來一尾${ITEMS[id].n}。`, 'good'); }
  }
  return r;
}; }
// 看水色：走到魚影兩格內說一次這處現在有什麼魚
{ const mt0 = mapTick; mapTick = function (o) {
  mt0(o); if (!S || !P || P._away || !outdoors() || !hasSk('diao_se') || !FISH_WATER[mapId()]) return;
  const s = fishNear(); if (!s) return;
  const w = whS(), key = mapId() + ':' + s.k; if (w.se[key] === gday()) return; w.se[key] = gday();
  for (const k in w.se) if (w.se[k] !== gday()) delete w.se[k];
  const c = fishCtx(s), ids = Object.entries(FISH_KINDS).filter(([, d]) => !d.ok || d.ok(c)).map(([id]) => ITEMS[id].n);
  const t = `看水色：這處現在上得來${ids.join('、')}${s.big ? '，水紋沉，有大的' : ''}，還有 ${fishLeft(s)} 尾。`;
  log(t, 'sys'); say([s.x, s.y], ids.join('、'));
}; }
// 夜釣、冰下釣：冰洞
let WH_ICE = 0;
{ const si0 = seIceFish; seIceFish = function (k, go) {
  if (!go) return si0(k, go);
  const b0 = SE.ICE.bite; if (hasSk('diao_ye')) SE.ICE.bite = WH.YE.ice; WH_ICE = hasSk('diao_h1') ? 1 : 0;
  try { return si0(k, go); } finally { SE.ICE.bite = b0; WH_ICE = 0; }
}; }
{ const pw0 = pickWt; pickWt = function (ws) {
  if (!WH_ICE || !(ws === SE_ICE_FISH || ws === SE_ICE_FISH_THICK)) return pw0(ws);
  return pw0(ws.map(([id, w]) => [id, FISH_KINDS[id] && FISH_KINDS[id].big ? w * 2 : w]));
}; }

/* ======================================================================
 * 農事
 * ====================================================================== */
const whSid = () => fmSid(S.t);
// 搶收：明天會出什麼事
function whThreat(p) {
  if (!p || !p.crop || p.st !== 'grow') return '';
  const t1 = fmT(gday() + 1) + 60;
  if (TM_F.seasonOf(t1) === 3 && TM_F.dayOfSeason(t1) === 1 && !FM_CROP[p.crop].cold) return '明天入冬下霜';
  if (typeof floEv === 'function') { const ev = floEv(); if (ev && floSt(ev) === 'rise' && !ev.d.held && floFieldAt(p)) return '春汛水漲，堤一潰就淹'; }
  return '';
}
function whRush(p) {
  if (!p || !p.crop || p.st !== 'grow') return;
  actRing(10, '搶收', () => {
    if (!passTime(10, { fat: 4 })) return;
    const C = FM_CROP[p.crop], c = p.crop, n = Math.max(1, Math.round(ri(C.y[0], C.y[1]) / 2));
    addItem(c, n); fmReset(p); p.fz = null; p.prev = c; p.whLun = 0; gainProf('nong', 3);
    log(`你趕在${C.n}熟透以前搶收了一半：${C.n} ×${n}。`, 'good'); farmSync();
  });
}
{ const fw0 = fmWhat; fmWhat = function (p, x, y) { if (hasSk('nong_qiang') && whThreat(p)) return ['搶收', '10 分鐘', '']; return fw0(p, x, y); }; }
{ const fb0 = farmBump; farmBump = function (x, y) {
  const p = fmAt(mapId(), x, y), th = hasSk('nong_qiang') && whThreat(p);
  if (!th || p.silt) return fb0(x, y);
  UI.choice('搶收', `${fmDesc(p)}。\n${th}，現在搶收只得一半。`, [['搶收（得一半・10 分鐘）', () => whRush(p)], [fmWet(p) ? '先不收' : '澆水，等它長', fmWet(p) ? null : () => fmWater(p)]].filter(o => o[1] !== undefined).map(o => o[1] ? o : [o[0]]));
}; }
// 田的說明卡
{ const fd0 = fmDesc; fmDesc = function (p) {
  const s = fd0(p); if (!p || !p.till) return s;
  const out = [s], sid = whSid();
  if (p.prev && FM_CROP[p.prev]) out.push(`上季種${FM_CROP[p.prev].n}${p.crop && p.whLun && hasSk('nong_lun') ? '（輪作，多收一成半）' : ''}`);
  if (p.whFz === sid) out.push('有堆肥（管到季末）');
  if ((p.whFat || -1) >= sid) out.push('淤土肥');
  if (hasSk('nong_tian') && p.crop && p.st === 'grow') { const d1 = gday() + 1; out.push(fmThunder(d1) || fmRain(p.m, d1) ? '看天：明天有雨，不用澆' : fmNeed(d1) > 1 ? '看天：明天熱旱，要澆兩次' : '看天：明天沒雨，要澆'); }
  const th = hasSk('nong_qiang') && whThreat(p); if (th) out.push(`${th}，可搶收（得一半）`);
  return out.join('・');
}; }
// 輪作：下種時記下是不是換了作物
{ const sw0 = fmSow; fmSow = function (p, c) {
  const had = p.crop; sw0(p, c);
  if (p.crop === c && had !== c && p.st === 'grow' && p.d0 === gday()) p.whLun = p.prev && p.prev !== c ? 1 : 0;
}; }
// 收成：輪作、堆肥、淤土的加成；留種；記下這一季種什麼
{ const fh0 = fmHarvest; fmHarvest = function (p) {
  const a0 = actRing;
  actRing = function (m, l, done, o) { return a0(m, l, () => whHarvest(p, done), o); };
  try { return fh0(p); } finally { actRing = a0; }
}; }
function whHarvest(p, done) {
  const c = p.crop, sid = whSid(), notes = []; let got = 0;
  const extra = (n) => {
    let x = 0;
    if (p.whLun && hasSk('nong_lun')) { const v = n * WH.LUN, b = Math.floor(v) + (fmRnd() < v % 1 ? 1 : 0); if (b) { x += b; notes.push(`輪作 +${b}`); } }
    if (p.whFz === sid) { x++; notes.push('堆肥 +1'); }
    if ((p.whFat || -1) >= sid) { x++; notes.push('淤土肥 +1'); }
    return x;
  };
  const ai0 = addItem;
  addItem = function (id, n) { if (!got && id === c) { got = n; const a = arguments; a[1] = n + extra(n); return ai0.apply(this, a); } return ai0.apply(this, arguments); };
  let r; try { r = done(); } finally { addItem = ai0; }
  if (!got) return r;
  if (notes.length) log(`（${notes.join('、')}）`, 'good');
  if (hasSk('nong_zhong') && fmRnd() < WH.ZHONG) { addItem(fmSeed(c), 1); log(`留種：又挑了一包飽滿的${FM_CROP[c].n}種。`, 'good'); }
  if (!p.crop) { p.prev = c; p.whLun = 0; }
  return r;
}
{ const fc0 = fmClear; fmClear = function (p) {
  const c = p.crop, rot = p.st === 'rot'; fc0(p); if (c) p.prev = c; p.whLun = 0;
  if (rot && hasSk('nong_fei')) { addItem('wh_compost', 1); log('你把爛掉的菜堆到田角漚著，得了一份堆肥。', 'good'); }
}; }
// 引水
function whShuiPlots() {
  if (!S.farm || !outdoors()) return [];
  const m = mapId(), start = fmAdj(p => p.till); if (!start) return [];
  const seen = new Set([start]), q = [start];
  while (q.length) { const p = q.shift(); for (const [dx, dy] of DIRS) { const n = fmAt(m, p.x + dx, p.y + dy); if (n && n.till && !seen.has(n)) { seen.add(n); q.push(n); } } }
  return [...seen];
}
function whShuiWhy() {
  if (!S || S.over) return '-';
  if (inFight()) return '打鬥中沒空引水。';
  if (!outdoors() || !fmAdj(p => p.till)) return '要站在田邊。';
  if (!fmNearWater(P.x, P.y)) return '身邊三格沒有水（河、井、水缸），引不過來。';
  if (!whShuiPlots().some(p => p.crop && p.st === 'grow' && !fmWet(p))) return '相連的田今天都澆過了。';
  return '';
}
function whShui(go) {
  const why = whShuiWhy(); if (why) { if (why !== '-') log(why, 'bad'); return false; }
  if (!go) return actRing(WH.SHUI, '引水', () => whShui(1));
  if (!passTime(WH.SHUI, { fat: 4 / WH.SHUI * 60 })) return false;
  const ps = whShuiPlots().filter(p => p.crop && p.st === 'grow' && !fmWet(p)), need = fmNeed(gday());
  for (const p of ps) { p.wn = Math.max(p.wn, need); whFlash(p.x, p.y, '#6ab0e8', 1800); UI.float(p.x, p.y, '潤', '#8cc8f0'); }
  gainProf('nong', ps.length);
  log(`你用鋤柄在田埂上劃開一道溝，把水引了進來：${ps.length} 畦一起澆透了。`, 'good'); farmSync(); UI.refresh(); return true;
}
// 堆肥
ITEMS.wh_compost = { n: '堆肥', t: 'material', v: 0, w: 1, ic: 'fm_ash', verb: '撒田', desc: '漚熟了的肥，黑褐色、沒什麼臭味。撒在田裡管一整季：這一季每次收成 +1（跟藥渣、草木灰分開算）。' };
const WH_ROT = ['mold_meat', 'mold_fish', 'fish_weed'];
{ const ia0 = itemActs; itemActs = function (it) { const a = ia0(it); if (WH_ROT.includes(it.id) && hasSk('nong_fei')) a.unshift(['wh_compost', '漚成堆肥']); return a; }; }
{ const ip0 = invPanel; invPanel = function () {
  ip0(); if (!PANEL || !PANEL.on) return;
  PANEL.on.wh_compost = function () { const it = P.inv[this.selIdx()]; whCompost(it && it.id); if (this.selIdx() < 0) this.sel = null; UI.refresh(); };
}; }
function whCompost(id) {
  id = WH_ROT.includes(id) ? id : WH_ROT.find(i => countItem(i));
  if (!id || !countItem(id) || !hasSk('nong_fei')) return false;
  takeItems(id, 1); addItem('wh_compost', 1); passTime(10, {});
  log(`你把${ITEMS[id].n}拌上土和草灰，壓實了漚著，得了一份堆肥。`, 'good'); return true;
}
{ const tu0 = toolUse; toolUse = function (idx) {
  const it = P.inv[idx]; if (!it || it.id !== 'wh_compost') return tu0(idx);
  closePanel(); const p = fmAdj(p => p.till);
  if (!p) { log('要站在田邊才撒得到。', 'bad'); return true; }
  if (p.whFz === whSid()) { log('這一畦這一季已經有堆肥了。', 'bad'); return true; }
  takeItems('wh_compost', 1); p.whFz = whSid(); passTime(2, {});
  log('你把堆肥撒進田裡翻勻：這一季每次收成多一份。', 'good'); return true;
}; }
// 靠天吃飯：熱旱澆一次就夠
{ const w0 = fmWet; fmWet = function (p, d) { if (w0(p, d)) return true; d = d === undefined ? gday() : d; return !!(S && P && hasSk('nong_h1') && p.wn >= 1 && fmNeed(d) > 1); }; }
// 靠天吃飯：入冬的霜只凍死一半；搶收：霜、潰堤前一天提醒
{ const nd0 = fmNewDay; fmNewDay = function (d) {
  const F = fmS(), t = fmT(d) + 60, s = TM_F.seasonOf(t), dos = TM_F.dayOfSeason(t), held = [];
  if (s === 3 && dos === 1 && hasSk('nong_h1')) {
    const v = F.plots.filter(p => p.crop && (p.st === 'grow' || p.st === 'ripe') && !FM_CROP[p.crop].cold);
    v.forEach((p, i) => { if (i % 2) { held.push([p, p.st]); p.st = 'wh_hold'; } });
  }
  try { nd0(d); } finally { for (const [p, st] of held) p.st = st; }
  if (held.length) log(`【田】霜下來時你早蓋了草、培了土：${held.map(([p]) => fmPlace2(p) + '的' + fmCropName(p)).join('、')}撐過來了。`, 'good');
  if (hasSk('nong_qiang') && !P._away) {
    const w = F.plots.filter(p => whThreat(p));
    if (w.length) log(`【田】${whThreat(w[0])}：${w.map(p => fmPlace2(p) + '的' + fmCropName(p)).join('、')}還沒熟，要搶收趁今天（得一半）。`, 'bad');
  }
}; }
// 靠天吃飯：潰堤泡水只退一天、熟了的一半不減收；淤泥：淤了不必清，淤土肥到下一季
{ const fc0 = floCrops; floCrops = function (ev) {
  const F = S.farm, snap = F ? F.plots.map(p => [p, p.grow, p.silt]) : [];
  fc0(ev);
  if (!F) return;
  let i = 0;
  for (const [p, g, silt0] of snap) {
    if (!p.silt || silt0) continue;
    if (hasSk('nong_h1')) {
      if (p.st === 'grow' && p.grow < g) p.grow = Math.min(g, p.grow + Math.ceil((g - p.grow) / 2));
      if (p.flood && i++ % 2 === 0) p.flood = 0;
    }
  }
  whSiltTick();
}; }
function whSiltTick() {
  if (!S.farm || !hasSk('nong_h2')) return;
  for (const p of S.farm.plots) if (p.silt && !(typeof floWetAt === 'function' && p.m === mapId() && floWetAt(p.x, p.y))) {
    p.silt = 0; p.whFat = Math.max(p.whFat || -1, whSid() + 1);
    fmLog(p, '淤泥你沒去清，順手翻進了土裡——這一畦肥了，到下一季都多收。', 'good');
  }
}

/* ======================================================================
 * 每一步、換圖、讀檔、畫
 * ====================================================================== */
{ const tp0 = tickPlayer; tickPlayer = function (o) {
  tp0(o); if (!S || !P) return;
  whEmberTick(); whMarkTick();
  if (S.wh && S.wh.shed) whShedSync();
  if (S.t % 60 === 0) whSiltTick();
}; }
{ const g0 = gotoMap; gotoMap = function (id, x, y) { const r = g0(id, x, y); WH_SHED_K = -1; whShedSync(); return r; }; }
{ const l0 = loadState; loadState = function (o) { const ok = l0(o); if (ok) { WH_SHED_K = -1; whShedSync(); } return ok; }; }
{ const ds0 = drawSparks; drawSparks = function (now, dn) {
  ds0(now, dn);
  WH_FL = WH_FL.filter(f => now - f.t0 < f.dur);
  for (const f of WH_FL) {
    if (f.m !== CUR_MAP) continue;
    const a = 1 - (now - f.t0) / f.dur, sx = f.x * 16 - camx, sy = f.y * 16 - camy, pulse = .5 + Math.sin((now - f.t0) / 90) * .5;
    vg.globalAlpha = a * (.35 + pulse * .45); R(vg, f.c, sx, sy, 16, 16); vg.globalAlpha = a;
    vg.strokeStyle = f.c; vg.lineWidth = 1; vg.strokeRect(sx + .5, sy + .5, 15, 15); vg.globalAlpha = 1;
  }
}; }
// 草棚：兩根叉木撐著一片斜斜的草頂，底下鋪著乾草
function whBuildArt() {
  defObj(O.WH_SHED, 24, 24, 1, 1, (g) => {
    R(g, 'rgba(20,16,30,.25)', 2, 21, 20, 2);
    R(g, '#c8b070', 4, 19, 16, 2); R(g, '#e0cc8a', 5, 19, 6, 1); R(g, '#a89050', 13, 20, 6, 1);   // 地上的乾草
    for (const x of [3, 20]) { R(g, OUT, x - 1, 7, 3, 15); R(g, '#7a5430', x, 7, 1, 14); R(g, '#a07040', x, 7, 1, 4); }   // 兩根柱
    R(g, OUT, 2, 6, 2, 2); R(g, OUT, 20, 6, 2, 2);
    for (let i = 0; i < 9; i++) {   // 斜的草頂：左高右低，一層層的草
      const y = 2 + i, x0 = 1 + i * 0, w = 22;
      R(g, OUT, x0, y + 1, w, 1); R(g, i % 3 === 0 ? '#b89a52' : i % 3 === 1 ? '#a88a48' : '#c8aa60', x0, y, w, 1);
    }
    for (let x = 1; x < 23; x += 3) { R(g, '#8a7038', x, 10, 1, 2); R(g, '#d8c078', x + 1, 3, 1, 1); }   // 草梢垂下來
    R(g, OUT, 0, 2, 24, 1); R(g, '#6a5028', 1, 2, 22, 1);   // 頂上壓的橫木
  });
}
{ const br0 = buildRoadSprites; buildRoadSprites = function () { br0(); whBuildArt(); }; }
