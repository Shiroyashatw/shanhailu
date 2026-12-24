'use strict';
/* V2-9C 法術加深（docs/specs/batch48/b48_9C.md）。舊術在 magic.js／skx_wk.js，元素的底在 elem.js；畫在 art_magic2.js。
 * 一、舊術接元素 YCM_EL：祝火帶火、淨水祝帶水（掌燈祝算明火寫在 elem2.js xnTorch；求雨走天候，本來就通）。
 * 二、六個外區 14 個新術 YCM：打鬥中 fight(e)、戰外 field(d)；dir 的戰外先選方向（exPick），選好才付氣。
 * 三、場地 ycmEnv：雨雪改傷害；霧裡放火，霧散一圈。
 * 四、先貼好、之後觸發的四張符（ITEMS.fu 'yc'）；五、種族的學費與耗氣（RACES[..].m 多幾個 yc_ 鍵）；六、怪對相剋的術的反應 ycmCounter。
 * 存檔：P.yc = { 效果: 到幾時（YCM_BUF 的鍵）, fu: { 貼著的符: 1 }, d: { ebb／zap 上回撿海貨／震魚是哪天 } }；
 *   冰牆、退潮是 S.elg 裡的格子 { f:'wall' }、{ f:'ice', eb:1 }（elem.js 現成的存讀檔與到期）。 */
const YCM_F = { WARM: 40, WARM_MIN: 120, HAND: 2, WALL: 8, WALL_MIN: 20, EBB: 60, EBB_L: 6, BRIDGE: 5, RAIN_R: 3, THIN: 10, DRY: 60, WARD: 120, BACK: 30, AGAIN: 6, HID: 3 };
const ycmS = () => P.yc || (P.yc = {});
const ycmOn = (k) => !!(S && P && P.yc && P.yc[k] > S.t);
const ycmSet = (k, mins) => { const c = ycmS(); c[k] = Math.max(c[k] || 0, S.t + Math.round(mins)); };

/* ---------- 種族 ---------- */
// 學費 yc_fee（全部）、yc_fee_fire（火術）；耗氣 yc_qi_<類>；時間 yc_t_<術>
Object.assign(XI_ONE, { yc_fee: 1, yc_fee_fire: 1, yc_qi_fire: 1, yc_qi_ice: 1, yc_qi_water: 1, yc_qi_wind: 1, yc_t_mist: 1, yc_t_warm: 1, yc_t_cog: 1 });
for (const [r, m, tip] of [
  ['human', { yc_fee: 0.8 }, '各地教派的術，學費八折'], ['fox', { yc_t_mist: 1.5 }, '霧隱祝多撐五成時間'], ['kuafu', { yc_qi_ice: 0.8 }, '放冰術少耗兩成氣'],
  ['baimin', { yc_qi_water: 0.8 }, '放水術、淨身祝少耗兩成氣'], ['yanhuo', { yc_fee_fire: 0.7, yc_qi_fire: 0.8 }, '火術學費七折，放火術少耗兩成氣'],
  ['yumin', { yc_qi_wind: 0.8 }, '放風術、雷術少耗兩成氣'], ['qigong', { yc_t_cog: 2 }, '機括祝看得久一倍'], ['maomin', { yc_t_warm: 1.5 }, '暖身祝多撐五成時間']
]) { Object.assign(RACES[r].m, m); RACES[r].tip.push(tip); }

/* ---------- 十四個新術 ---------- */
// q 打鬥中的氣、fq 戰外的氣、c 吟唱、cd 冷卻、dmg [底, 術力倍數]；el 元素；kin 種族耗氣算哪一類；why 師父的條件
const ycmRep = (f, n) => () => (repOf(f) >= n ? '' : `要${FAC[f].name}聲望 ${n}（現在 ${Math.floor(repOf(f))}）`);
const ycmDs = (n) => () => (dsSt().rep >= n ? '' : `要祀社好感 ${n}（現在 ${dsSt().rep}；打理東山的廟會加）`);
const YCM = {
  yc_yinhuo: { n: '引火祝', g: '引', lv: 0, q: 6, fq: 4, c: 40, cd: 2, dmg: [5, 0.6], el: 'fire', kin: 'fire', fire: 1, dir: 3, who: 'yzu_taihuo', fee: 20, why: ycmRep('yanzhu', 5),
    d: '小傷，敵人著火。戰外選方向（3 格）：點著草、油、火盆，烤化冰門。場地：雨天弱兩成；霧裡放，身邊的霧散一圈。', hit: '〈{name}〉一口火星噴在{foe}身上，造成 {d} 傷害' },
  yc_nuanshen: { n: '暖身祝', g: '暖', lv: 5, q: 5, fq: 6, c: 0, cd: 4, to: 'self', kin: 'fire', who: 'yzu_sihuo', fee: 25, why: ycmRep('yanzhu', 10),
    d: '發冷立刻好，四手內不發冷、不凍住。戰外：寒意 −40、衣服烘乾，兩小時內寒意只長一半。' },
  yc_shuijian: { n: '水箭祝', g: '箭', lv: 5, q: 6, fq: 4, c: 20, cd: 1, dmg: [6, 0.7], el: 'water', kin: 'water', dir: 4, who: 'hs2_herb', fee: 25, take: { fish_weed: 3 }, why: () => '',
    d: '小傷，敵人渾身濕透：接著冰會凍住、雷更痛。戰外選方向（4 格）：澆熄火、澆田，順便灌滿水囊。場地：身上有火的一澆就滅。', hit: '〈{name}〉射中{foe}，造成 {d} 傷害' },
  yc_bingqiao: { n: '冰橋祝', g: '冰', lv: 10, q: 7, fq: 7, c: 40, cd: 2, dmg: [6, 0.7], el: 'ice', kin: 'ice', dir: YCM_F.BRIDGE, who: 'hyn_priest', fee: 30, why: ycmRep('beihai', 5),
    d: '小傷，敵人發冷，濕的凍住。戰外選方向：面前 5 格水面結成冰，走得過去。場地：雪天、雪地強兩成。', hit: '〈{name}〉的寒氣裹住{foe}，造成 {d} 傷害' },
  yc_wuyin: { n: '霧隱祝', g: '霧', lv: 15, q: 8, fq: 8, c: 20, cd: 6, to: 'self', kin: 'mist', who: 'ds_sweeper', fee: 30, why: ycmDs(3),
    d: '霧氣裹身，三手內閃避 +30%。戰外：半小時內野獸走到 3 格內才看得見你。' },
  yc_jingshen: { n: '淨身祝', g: '淨', lv: 15, q: 6, fq: 6, c: 0, cd: 4, to: 'self', kin: 'water', who: 'ds_master', fee: 30, why: ycmDs(5),
    d: '洗掉身上的火、冰、濕、油與毒。戰外也一樣，吸進去的瘴氣也清掉。' },
  yc_huoxing: { n: '火行祝', g: '行', lv: 20, q: 7, fq: 9, c: 0, cd: 6, to: 'self', kin: 'fire', who: 'yzu_buzhu', fee: 40, why: ycmRep('yanzhu', 12),
    d: '四手內點不著，火燒不傷。戰外：20 分鐘內走在火裡不受傷。' },
  yc_sanwu: { n: '散霧祝', g: '散', lv: 20, q: 8, fq: 10, c: 20, cd: 5, to: 'foes', el: 'wind', kin: 'wind', who: 'hs2_yu', fee: 45, why: () => wksAffWhy('heishui', 'hs2_yu', 10),
    d: '一陣風把 3 格內的敵人推退一格，出手慢一截。戰外：一小時內身邊的霧散開，紅霧、瘴氣不沾身。場地：霧裡放，看得遠。' },
  yc_bingqiang: { n: '冰牆祝', g: '牆', lv: 25, q: 9, fq: 8, c: 20, cd: 6, to: 'self', kin: 'ice', dir: 1, who: 'hyn_keeper', fee: 45, why: ycmRep('beihai', 10),
    d: '擋下下一擊，面前立三格冰牆擋路四手。戰外選方向：立三格冰牆 20 分鐘，壓熄那裡的火。場地：火一碰就化。' },
  yc_jikuo: { n: '機括祝', g: '機', lv: 25, q: 8, fq: 8, c: 40, cd: 3, dmg: [6, 0.6], kin: 'cog', who: 'qg_plan', fee: 50, why: ycmRep('tiangong', 10),
    d: '小傷，破甲三手；木石機關做的敵人失衡。戰外：一小時內陷阱幾乎都看得出來。', hit: '〈{name}〉找到{foe}身上的縫，造成 {d} 傷害' },
  yc_yinyu: { n: '引雨祝', g: '雨', lv: 30, q: 9, fq: 14, c: 40, cd: 4, to: 'foe', el: 'water', kin: 'water', who: 'ds_head', fee: 50, why: ycmDs(8),
    d: '一小片雨落在敵人頭上，他和身邊的都淋濕，火也滅了。戰外：周圍 3 格的火全熄，田也澆了。場地：接著放雷會傳開。' },
  yc_dingfeng: { n: '定風祝', g: '風', lv: 30, q: 9, fq: 12, c: 20, cd: 5, to: 'foes', el: 'wind', kin: 'wind', who: 'sw3_keeper', fee: 55, why: ycmRep('crow', 6),
    d: '壓住 3 格內的敵人：出手慢一大截。戰外：兩小時內風停，寒意只長一半，火不順風燒。場地：能打斷雷招。' },
  yc_yinlei: { n: '引雷祝', g: '雷', lv: 35, q: 11, fq: 10, c: 60, cd: 3, dmg: [5, 0.5], el: 'thunder', kin: 'wind', dir: 4, who: 'sw3_seer', fee: 60, why: ycmRep('crow', 8),
    d: '落雷，敵人感電。戰外選方向：雷打在 4 格內的水面，震暈的魚浮上來（一天一次）。場地：雨天強兩成；敵人站在水裡會往四面傳。', hit: '〈{name}〉劈中{foe}，造成 {d} 傷害' },
  yc_tuichao: { n: '退潮祝', g: '潮', lv: 40, q: 10, fq: 14, c: 60, cd: 4, dmg: [8, 0.8], kin: 'water', dir: YCM_F.EBB_L, who: 'ss3_old', fee: 60, take: { fish_small: 2 }, why: () => wksAffWhy('sanshen', 'ss3_old', 10),
    d: '抽走敵人腳邊的水；水裡的、水族多傷五成，還會失衡。戰外選方向：面前的水退開一小時，走得過去，露出的灘上一天撿一次海貨。場地：要對著水。', hit: '〈{name}〉一抽，{foe}腳下一空，造成 {d} 傷害' }
};
const YCM_EL = { zhuhuo: 'fire' };
for (const id in YCM) {
  const D = YCM[id], to = D.to || 'foe'; if (D.el) YCM_EL[id] = D.el;
  SP[id] = { name: D.n, g: D.g, ic: 'sk_' + id, school: 'zhu', lv: D.lv, use: { qi: D.q }, cast: D.c, W: 90, cd: D.cd, target: to, act: to === 'foe' ? 'spell_fire' : 'spell_light', fire: !!D.fire,
    fx: D.dmg ? [{ k: 'dmg', base: D.dmg[0], kp: D.dmg[1], sure: true }] : [], when: { combat: true, field: { steps: 1, use: { qi: D.fq } } }, hitTxt: D.hit, desc: D.d + `（戰外唸 5 分鐘，氣 ${D.fq}）` };
  SHL_DATA.ATB.ACT[id] = { w: 90, use: SP[id].use, cast: D.c };
  const T = { who: D.who, get fee() { return S && P ? Math.round(D.fee * raceMod(P, 'yc_fee') * (D.kin === 'fire' ? raceMod(P, 'yc_fee_fire') : 1)) : D.fee; }, why: D.why };
  if (D.take) T.take = D.take;
  skSpell(id, 'teach', { teach: [T] });
}
skHow('zhufa', '跟六個外區的教派學當地的術，打鬥中、戰外都能放');
// 舊術的說明補一句
for (const [id, t] of [['zhuhuo', '打中的敵人著火，也點得著油、烤得化冰。場地：雨天弱兩成；霧裡放，身邊的霧散一圈。'], ['zhangdeng', '掌心的光算明火：點得著引線，烤得化冰門。'], ['zhufa_jingshui', '順帶澆熄身邊的火、洗掉身上的油。']]) { SP[id].desc += t; SKT[id].d = SP[id].desc; }
// magic.js spCost 叫：種族少耗的氣（舊術的祝火算火、淨水祝與求雨算水）
const YCM_KIN = { zhuhuo: 'fire', zhufa_jingshui: 'water', zhufa_qiuyu: 'water' };
function ycmQi(id) { const k = YCM[id] ? YCM[id].kin : YCM_KIN[id]; return k && XI_ONE['yc_qi_' + k] ? raceMod(P, 'yc_qi_' + k) : 1; }

/* ---------- 場地 ---------- */
const ycmSnow = () => AM_GCAT[GR[K(P.x, P.y)]] === AM_C.SNOW || (outdoors() && /snow|blizzard/.test(wxHere()));
const ycmEnv = (el) => (el === 'fire' ? (elRainOn(K(P.x, P.y)) ? 0.8 : 1) : el === 'thunder' ? (elRainOn(K(P.x, P.y)) ? 1.2 : 1) : el === 'ice' ? (ycmSnow() ? 1.2 : 1) : 1);
function ycmThin() { if (xeDens() < 0.1) return; ycmSet('thin', YCM_F.THIN); ycmFx(P.x, P.y, 'gust'); log('火光一起，身邊的霧散開一圈。'); }
{ const D0 = xeDens; xeDens = function () { const v = D0(); return v && (ycmOn('clear') || ycmOn('thin')) ? v * (ycmOn('clear') ? 0.15 : 0.5) : v; }; }

/* ---------- 打鬥中 ---------- */
const ycmHand = (n) => n * YCM_F.HAND + 1;
const YCM_WATERY = (e) => elImm(e, 'water') || (elWater(K(e.x, e.y)) && (EL_AT.get(K(e.x, e.y)) || {}).f !== 'ice');
const YCM_COG = /^(qg_(patrol|blade|boom|spar)|hwx_(tpatrol|xbow))/;
const ycmCog = (e) => e.k === 'mon' && (YCM_COG.test(e.mon) || /俑|傀|石像|石人|木人/.test(FOE[e.mon].name));
const ycmBoss = (e) => e.boss || (e.k === 'mon' && FOE[e.mon].boss);
// 往後推一格；首領推不動
function ycmPush(e) {
  if (e.k !== 'mon' || e.dead || ycmBoss(e)) return false; const dx = Math.sign(e.x - P.x), dy = Math.sign(e.y - P.y);
  for (const [a, b] of Math.abs(e.x - P.x) >= Math.abs(e.y - P.y) ? [[dx, 0], [0, dy]] : [[0, dy], [dx, 0]]) { const x = e.x + a, y = e.y + b; if ((a || b) && passMon(x, y, e) && !entAt(x, y) && !(P.x === x && P.y === y)) { moveEnt(e, x, y); e._path = null; return true; } }
  return false;
}
const ycmNear = () => spellFoes().filter(e => mdist(e, P) <= 3);
const YCM_FIGHT = {
  yc_nuanshen() { for (const s of ['chill', 'frz']) elOff(P, s); ycmSet('icef', ycmHand(4)); ycmFx(P.x, P.y, 'warm'); log('一股熱氣從肚子往上走：四手內不發冷、不凍住。', 'good'); },
  yc_wuyin() { ycmSet('eva', ycmHand(3) * raceMod(P, 'yc_t_mist')); ycmFx(P.x, P.y, 'mist'); log('霧氣裹住了你，敵人看不準（閃避 +30%）。', 'good'); },
  yc_jingshen() { ycmWash(); },
  yc_huoxing() { for (const s of ['fire', 'burn']) elOff(P, s); ycmSet('fire', ycmHand(4)); ycmFx(P.x, P.y, 'warm'); log('火在你身邊繞著走：四手內燒不著。', 'good'); },
  yc_sanwu() { for (const e of ycmNear()) { ycmPush(e); e.bar = (e.bar || 0) - 25; UI.float(e.x, e.y, '推退', '#cfe8e0'); } ycmFx(P.x, P.y, 'gust'); if (xeDens() >= 0.1) ycmSet('clear', YCM_F.THIN); log('一陣風往外一掃，近身的敵人都退了一步。', 'good'); },
  yc_dingfeng() { for (const e of ycmNear()) { e.bar = (e.bar || 0) - 50; UI.float(e.x, e.y, '壓住', '#cfe8e0'); } ycmFx(P.x, P.y, 'gust'); log('風一下子停了，壓得近身的敵人抬不起手。', 'good'); },
  yc_bingqiang() { const f = spellFoes().sort((a, b) => mdist(a, P) - mdist(b, P))[0], dx = f ? f.x - P.x : P.fx || 1, dy = f ? f.y - P.y : 0; ycmWall(Math.abs(dx) >= Math.abs(dy) ? [Math.sign(dx) || 1, 0] : [0, Math.sign(dy)], YCM_F.WALL + 1); ycmSet('block', YCM_F.WALL + 1); log('冰從地上豎了起來：擋你下一擊，也擋路。', 'good'); },
  yc_jikuo(e) { if (e.dead) return; e.brk = Math.max(e.brk || 0, 3); UI.float(e.x, e.y, '破甲', '#f2b441'); ycmFx(e.x, e.y, 'cog'); if (ycmCog(e)) { stagger(e); log(`${eName(e)}的機關卡住了，失去平衡。`, 'good'); } },
  yc_yinyu(e) { ycmFx(e.x, e.y, 'rain'); log(`一小片雨落在${eName(e)}頭上。`, 'good'); },
  yc_tuichao(e) { ycmFx(e.x, e.y, 'wave'); if (!e.dead && YCM_WATERY(e)) { elOff(e, 'wet'); stagger(e); log(`${eName(e)}離了水，站都站不穩。`, 'good'); } }
};
function ycmWash() {
  if (P.el) { for (const s of EL_ST) delete P.el[s]; elClean(P); } P.poison = 0; ycmFx(P.x, P.y, 'wash'); log('身上的火、寒氣、水、油和毒都洗掉了。', 'good');
}
{ const X0 = spellFx; spellFx = function (id, e) {
  const D = YCM[id], el = YCM_EL[id]; if (!D && !el) return X0(id, e);
  const sp = SP[id], fx0 = sp.fx, m = ycmEnv(el) * (id === 'yc_tuichao' && e && YCM_WATERY(e) ? 1.5 : 1), at = e && { x: e.x, y: e.y };
  if (e && el && el !== 'wind') exFx(e.x, e.y, 'fly', EX_COL[el]);
  if (m !== 1) sp.fx = fx0.map(f => (f.k === 'dmg' ? Object.assign({}, f, { base: f.base * m, kp: f.kp * m }) : f));
  try { X0(id, e); } finally { sp.fx = fx0; }
  if (S.over) return;
  if (el && at && el !== 'wind' && !e.down) {   // 鎮上只燒人、不燒地：打鬥中放的術不算放火
    if (el === 'fire' && elTown(at.x, at.y)) { if (!e.dead) elOn(e, 'fire', P); } else elHit(at.x, at.y, el, { by: P, r: id === 'yc_yinyu' ? 1 : 0, skipP: 1, pow: 5 });
  }
  if (el === 'fire') ycmThin();
  if (YCM_FIGHT[id] && !S.over) YCM_FIGHT[id](e);
  if (el && !S.over) for (const q of el === 'wind' ? ycmNear() : id === 'yc_yinyu' ? spellFoes().filter(q => mdist(q, at) <= 1) : [e]) ycmCounter(q, el);
}; }

/* ---------- 六、怪對相剋的術：亮著招就破招，不然怕得退一步 ---------- */
const YCM_CTR = { fire: ['water', 'ice'], ice: ['fire'], water: ['thunder'], thunder: ['wind'] };   // 牠的元素怕什麼術
const YCM_FEAR = { fire: '一碰水氣就縮，火苗矮了一截', ice: '身上的霜化了，往後直退', water: '渾身發麻，不敢再靠近', thunder: '身上的電光散了，腳步亂了' };
function ycmCounter(e, el) {
  const M = e && e.k === 'mon' && !e.dead && !e.down && XN_FOE[e.mon]; if (!M || !YCM_CTR[M.el].includes(el)) return false;
  if (xnOn(e)) { stagger(e); delete e.xnW; delete e.xnC; UI.float(e.x, e.y, '破招！', '#ffd878'); log(`術正好剋住${eName(e)}：〈${M.n}〉放不出來了！`, 'good'); return true; }
  if (e.ycT > S.t) return false; e.ycT = S.t + YCM_F.AGAIN;   // 剛怕過的隔三手才再怕一次
  e.bar = (e.bar || 0) - YCM_F.BACK; ycmPush(e); UI.float(e.x, e.y, '怕', '#cfe8ff'); log(`${eName(e)}${YCM_FEAR[M.el]}。`, 'good'); return true;
}

/* ---------- 戰外 ---------- */
// 往 d 放會碰到哪幾格；沒有就回理由
const YCM_MISS = { yc_yinhuo: '那邊 3 格內沒有點得著的東西。', yc_bingqiao: '那邊沒有水，也沒有火。', yc_bingqiang: '那邊立不起冰牆（要空地）。', yc_yinlei: '那邊 4 格內沒有水面。', yc_tuichao: '要對著水。' };
function ycmCells(id, d) {
  const n = YCM[id].dir;
  if (id === 'yc_bingqiang') return ycmWallK(d);
  if (id === 'yc_tuichao') {
    const out = []; for (const s of [0, -1, 1]) for (let i = 1; i <= n; i++) { const x = P.x + d[0] * i + d[1] * s, y = P.y + d[1] * i + d[0] * s, k = K(x, y); if (!inb(x, y) || OB[k] || !elWater(k)) break; if (!EL_AT.has(k) && !EL_NAT.has(k) && !EL_PUD.has(k)) out.push(k); }
    return out;
  }
  if (id === 'yc_shuijian') {   // 田是擋路的物件，exRay 會停：自己走一遍，一排田一路澆過去
    const out = []; for (let i = 1; i <= n; i++) { const x = P.x + d[0] * i, y = P.y + d[1] * i, k = K(x, y); if (!inb(x, y) || entAt(x, y)) break; const hot = exReact('water', k), pl = OB[k] === O.FARM; if (hot || ycmPlot(k)) out.push(k); if (!hot && !pl && !passable(x, y) && !elWater(k)) break; } return out;
  }
  const C = exRay(d, n).cells, k1 = (c) => (c ? [c.k] : []);
  if (id === 'yc_yinhuo') return k1(exFireLand(C.filter(c => !c.e)));
  if (id === 'yc_yinlei') return k1(C.find(c => exReact('thunder', c.k)));
  const out = []; for (const c of C) { if (c.e) break; if (exReact('ice', c.k)) { out.push(c.k); if (!elWater(c.k)) break; } else if (out.length) break; } return out;   // 冰橋：連著的水一路凍過去
}
const ycmPlot = (k) => (typeof fmAt === 'function' && S.farm && S.farm.plots.find(p => p.m === mapId() && K(p.x, p.y) === k && p.crop && p.st === 'grow')) || null;
function ycmSprinkle(ks) { let n = 0; for (const k of ks) { const p = ycmPlot(k); if (p && !fmWet(p)) { p.wn = Math.max(p.wn, fmNeed(gday())); n++; } } if (n) farmSync(); return n; }
const ycmSkin = () => { if (!countItem('waterskin') || fmS().skin >= 2) return false; fmS().skin = 2; return true; };
const YCM_GO = {
  yc_yinhuo(C) { for (const k of C) { exFx(k % MW, (k / MW) | 0, 'fly', EX_COL.fire); elHit(k % MW, (k / MW) | 0, 'fire', { by: P, skipP: 1 }); } log('一點火星飛過去，燒了起來。', 'good'); ycmThin(); },
  yc_bingqiao(C) { for (const k of C) elHit(k % MW, (k / MW) | 0, 'ice', { by: P, skipP: 1 }); log(C.some(elWater) ? `寒氣一路凍過去：${C.length} 格水面結了冰，走得過去。` : '寒氣把火壓熄了。', 'good'); },
  yc_shuijian(C) {
    for (const k of C) if (exReact('water', k)) elHit(k % MW, (k / MW) | 0, 'water', { by: P, skipP: 1 }); else elFx(k % MW, (k / MW) | 0, 'splash');
    const n = ycmSprinkle(C), sk = ycmSkin(), f = C.length - C.filter(ycmPlot).length; log(['水箭射了出去', f ? '火滅了' : '', n ? `澆了 ${n} 畦田` : '', sk ? '水囊也灌滿了' : ''].filter(Boolean).join('，') + '。', 'good');
  },
  yc_bingqiang(C, d) { ycmWall(d, YCM_F.WALL_MIN); log(`${C.length} 格冰牆立了起來，擋路 ${YCM_F.WALL_MIN} 分鐘。`, 'good'); },
  yc_yinlei(C) {
    const x = C[0] % MW, y = (C[0] / MW) | 0; elFx(x, y, 'bolt'); elHit(x, y, 'thunder', { by: P, pow: 5 }); if (S.over) return; (ycmS().d || (P.yc.d = {})).zap = day();
    if (!FISH_WATER[mapId()]) return log('雷打在水面上，水花濺了一身。這片水裡沒有魚。');
    const sp = fishSpotsLive().find(s => Math.abs(s.x - x) + Math.abs(s.y - y) <= 4), id0 = sp ? fishPick(sp, null) : 'fish_small', id = FISH_KINDS[id0] && !FISH_KINDS[id0].big ? id0 : 'fish_small', n = ri(1, 2);
    addItem(id, n); if (sp) fishUse(sp); log(`雷打在水面上，震暈的魚翻著肚子漂過來：${ITEMS[id].n} ×${n}。`, 'good');
  },
  yc_tuichao(C) {
    for (const k of C) elAdd({ k, f: 'ice', eb: 1, u: S.t + YCM_F.EBB }); ycmFx(C[0] % MW, (C[0] / MW) | 0, 'wave'); log('水嘩啦啦往兩邊退開，露出底下的灘地。一小時後會漲回來。', 'good');
    const D = ycmS().d || (P.yc.d = {}); if (D.ebb === day()) return; D.ebb = day();
    const id = pick(FISH_WATER[mapId()] === 'sea' ? ['nsb_haicai', 'hwx_crab', 'hs2_clam'] : ['hs2_clam', 'fish_small']), n = ri(2, 3); addItem(id, n); log(`灘上撿到${ITEMS[id].n} ×${n}。`, 'good');
  },
  yc_nuanshen() { P.cold = Math.max(0, (P.cold || 0) - YCM_F.WARM); for (const s of ['wet', 'chill', 'frz']) elOff(P, s); ycmSet('warm', YCM_F.WARM_MIN * raceMod(P, 'yc_t_warm')); ycmFx(P.x, P.y, 'warm'); log('手腳都暖了，衣服也烘乾了。', 'good'); },
  yc_huoxing() { for (const s of ['fire', 'burn']) elOff(P, s); ycmSet('fire', 20); ycmFx(P.x, P.y, 'warm'); log('火在你身邊繞著走：20 分鐘內踩進火裡也不傷。', 'good'); },
  yc_wuyin() { ycmSet('mist', 30 * raceMod(P, 'yc_t_mist')); ycmFx(P.x, P.y, 'mist'); log('霧氣裹住了你，野獸走近了才看得見。', 'good'); },
  yc_jingshen() { ycmWash(); mzSt().p = 0; },
  yc_yinyu() {
    let n = 0; const R0 = YCM_F.RAIN_R, C = [];
    for (let y = -R0; y <= R0; y++) for (let x = -R0; x <= R0; x++) if (Math.abs(x) + Math.abs(y) <= R0 && inb(P.x + x, P.y + y)) { const k = K(P.x + x, P.y + y); C.push(k); if (exReact('water', k)) { elHit(P.x + x, P.y + y, 'water', { by: P, skipP: 1 }); n++; } }
    ycmFx(P.x, P.y, 'rain3'); const f = ycmSprinkle(C); log(`頭頂聚起一小片雲，雨落了下來${n ? '，火都熄了' : ''}${f ? `，澆了 ${f} 畦田` : ''}。`, 'good');
  },
  yc_dingfeng() { ycmSet('wind', 120); ycmFx(P.x, P.y, 'gust'); WXT = -1; log('風停了。兩小時內颳不起來。', 'good'); },
  yc_sanwu() { ycmSet('clear', 60); ycmFx(P.x, P.y, 'gust'); log('霧往四面退開：一小時內紅霧、瘴氣都不沾身。', 'good'); },
  yc_jikuo() { ycmSet('eye', 60 * raceMod(P, 'yc_t_cog')); ycmFx(P.x, P.y, 'cog'); log('地板、牆縫裡的機關一條條浮出來：陷阱瞞不過你了。', 'good'); }
};
// 冰牆：面前橫著三格空地
function ycmWallK(d) {
  const out = []; for (const s of [0, -1, 1]) { const x = P.x + d[0] + d[1] * s, y = P.y + d[1] + d[0] * s, k = K(x, y); if (inb(x, y) && !OB[k] && !NODE_AT[k] && !EL_NAT.has(k) && (EL_AT.get(k) || {}).f !== 'wall' && passable(x, y) && !entAt(x, y)) out.push(k); } return out;
}
function ycmWall(d, mins) { for (const k of ycmWallK(d)) { const c = EL_AT.get(k); if (c) elDel(c); elAdd({ k, f: 'wall', u: S.t + mins }); elFx(k % MW, (k / MW) | 0, 'frost'); } if (EL_DIRTY) elLights(); }
let YCM_D = null;   // 選好的方向（只在那一次施放裡有）
function ycmWhy(id) {
  if (id === 'yc_yinyu' && !outdoors()) return '要在戶外，看得到天。';
  if (id === 'yc_dingfeng' && !outdoors()) return '屋裡沒有風。';
  if (id === 'yc_bingqiang' && elTown(P.x, P.y)) return '鎮上人來人往，不能立冰牆。';
  if (id === 'yc_yinlei' && P.yc && P.yc.d && P.yc.d.zap === day()) return '今天引過雷了，明天再試。';
  return '';
}
{ const W0 = spellWhy; spellWhy = function (id) {
  const r = W0(id); if (r || !YCM[id]) return r;
  if (!inFight()) return ycmWhy(id);
  return SP[id].target === 'foes' && !ycmNear().length ? '3 格內沒有看得到的敵人。' : '';
}; }
{ const C0 = castSpell; castSpell = function (id, tgt) {
  const D = YCM[id]; if (!D || !D.dir || YCM_D || inFight() || spellWhy(id)) return C0.apply(this, arguments);
  exPick(D.n, '放', D.dir, (d) => {
    if (id !== 'yc_shuijian' && !ycmCells(id, d).length) return log(YCM_MISS[id], 'bad');
    if (id === 'yc_shuijian' && !ycmCells(id, d).length && !(countItem('waterskin') && fmS().skin < 2)) return log('那邊 4 格內沒有火，也沒有要澆的田。', 'bad');
    YCM_D = d; try { castSpell(id); } finally { YCM_D = null; }
  });
}; }
{ const F0 = fieldCast; fieldCast = function (id) {
  if (!YCM[id]) return F0(id);
  const sp = SP[id], q = spCost(id, sp.when.field.use), d = YCM_D; addQi(-q); log(mtx(MGS.chant, { name: sp.name })); if (d) UI.bump(P, d[0], d[1]);
  const ok = passTime(MG.STEP, {}); if (S.over) return;
  const C = d ? ycmCells(id, d) : null;   // 唸完再看一次：火可能自己熄了
  if (!ok || (C && !C.length && id !== 'yc_shuijian')) { addQi(q * MG.INTERRUPT.refund); log(mtx(MGS.broke, { name: sp.name }), 'bad'); return UI.refresh(); }
  YCM_GO[id](C, d); if (S.over) return; gainProf('zhufa', MG.XP.field, sp.lv); UI.refresh();
}; }
// 淨水祝：順帶澆熄身邊一格的火、洗掉身上的油
{ const J0 = WKS_FIELD.zhufa_jingshui; WKS_FIELD.zhufa_jingshui = function () { J0(); for (const [dx, dy] of DIRS) { const x = P.x + dx, y = P.y + dy; if (inb(x, y) && exReact('water', K(x, y))) elHit(x, y, 'water', { by: P, skipP: 1 }); } for (const s of ['fire', 'burn', 'oil']) if (elHas(P, s)) elOff(P, s); }; }

/* ---------- 效果真的起作用的地方 ---------- */
{ const E0 = elOn; elOn = function (e, st, by, o) {
  if (e !== P || !P || !P.yc || S.over) return E0.apply(this, arguments);
  const fu = P.yc.fu || {}, s = P.el || {}, use = (k, t, c) => { delete fu[k]; UI.float(P.x, P.y, YCM_FU[k].n, c); log(t, 'good'); };
  if (st === 'fire' || st === 'burn') {
    if (ycmOn('fire')) return '';
    if (fu.fire && !s.wet && !s.chill && !s.frz) { use('fire', '避火符燒成一把灰：火沒沾到你，四手內燒不著。', '#ffb03a'); ycmSet('fire', ycmHand(4)); return ''; }
  } else if (st === 'ice' || st === 'chill' || st === 'frz') { if (ycmOn('icef')) return ''; }
  else if (st === 'wet') {
    if (!s.fire && !s.burn) { if (ycmOn('dry')) return ''; if (fu.water && !s.wet) { use('water', '止水符一亮，水從你身上滑開：一小時內不會濕。', '#7ab8f0'); ycmSet('dry', YCM_F.DRY); return ''; } }
  } else if (st === 'shock' && fu.thunder) {
    use('thunder', '引雷符劈啪一響，把雷引走了。', '#ffe23a'); const f = exFoe(SP_RANGE); if (f) { log(`雷轉到了${eName(f)}身上。`, 'good'); elOn(f, 'shock', P, { pow: (o && o.pow) || EL.ZAP }); } return 'ward';
  }
  return E0.apply(this, arguments);
}; }
{ const D0 = elDmg; elDmg = function (e, d, kind) { if (e === P && kind === 'fire' && ycmOn('fire')) return; return D0.apply(this, arguments); }; }
{ const D0 = dodgeChance; dodgeChance = function () { return D0() + (ycmOn('eva') ? 0.3 : 0); }; }
{ const N0 = notices; notices = function (e) { return ycmOn('mist') && mdist(e, P) > YCM_F.HID ? false : N0(e); }; }
{ const T0 = trapDetP; trapDetP = function () { return ycmOn('eye') ? TR.detMax : T0(); }; }
{ const W0 = SHL_TIME.windAt; SHL_TIME.windAt = function (t) { const w = W0.apply(this, arguments); return P && P.yc && t >= S.t && t < P.yc.wind ? Object.assign({}, w, { level: 0 }) : w; }; }
{ const C0 = coldRate; coldRate = function () { const r = C0(); return r > 0 && (ycmOn('warm') || ycmOn('wind')) ? r * 0.5 : r; }; }
// 冰牆擋下一擊：這一下當成必閃
{ const F0 = foeAct; foeAct = function (e) {
  const k = foeIntent(e); if (!ycmOn('block') || P._away || k === 'guard' || k === 'charge' || k === 'chant' || k === 'xn') return F0.apply(this, arguments);
  const ev = P.evade, last = S.log[S.log.length - 1]; P.evade = 1; let r; try { r = F0.apply(this, arguments); } finally { P.evade = ev; }
  if (r && S.log[S.log.length - 1] !== last && /^你閃過了/.test(S.log.slice(-1)[0].t)) { P.yc.block = 0; UI.float(P.x, P.y, '冰牆擋下', '#bfe6ff'); log('冰牆替你擋了這一下，碎了一地。', 'good'); }
  return r;
}; }
// 冰牆擋路、火碰到就化
const ycmIsWall = (k) => EL_AT.size > 0 && (EL_AT.get(k) || {}).f === 'wall';
{ const P0 = passable; passable = function (x, y, e) { return inb(x, y) && ycmIsWall(K(x, y)) ? false : P0(x, y, e); }; }
{ const T0 = tryMove; tryMove = function (dx, dy, atk) { const x = P.x + dx, y = P.y + dy; if (S && !S.over && inb(x, y) && ycmIsWall(K(x, y))) { log('冰牆擋著，過不去。火一碰就化。'); return false; } return T0.apply(this, arguments); }; }
{ const H0 = elHit; elHit = function (x, y, kind, o) {
  const res = H0.apply(this, arguments); if (elKind(kind) !== 'fire' || !EL_AT.size) return res; const r = (o && o.r) || 0;
  for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (Math.abs(a) + Math.abs(b) <= r && inb(x + a, y + b) && ycmIsWall(K(x + a, y + b))) { elDel(EL_AT.get(K(x + a, y + b))); elFx(x + a, y + b, 'steam'); res.melt++; }
  return res;
}; }
{ const R0 = exReact; exReact = function (kind, k) { return (kind === 'fire' && ycmIsWall(k)) || R0(kind, k); }; }
// 散霧祝、辟霧符：紅霧、大潮、瘴氣都不累積。辟霧符在踏進去的那一步自己燒掉
const ycmFoul = () => miasmaAt(P.x, P.y) > 0 || (mistPhase() === 'strike' && inMistZone()) || !!(typeof tdEv === 'function' && tdEv() && inMistZone());
function ycmMist() {
  if (P.yc && P.yc.fu && P.yc.fu.mist && !ycmOn('clear') && !P._away && ycmFoul()) { delete P.yc.fu.mist; ycmSet('clear', YCM_F.WARD); UI.float(P.x, P.y, '辟霧符', '#d8b4f0'); log('辟霧符自己燒了起來，霧往兩邊讓開：兩小時內不沾身。', 'good'); }
  return ycmOn('clear');
}
{ const M0 = mistTick; mistTick = function (o) { if (!ycmMist()) return M0(o); const a = P.mistAcc || 0; P.mistAcc = 0; M0(o); P.mistAcc = a; }; }
{ const D0 = tdTick; tdTick = function () { if (!ycmMist()) return D0.apply(this, arguments); const a = P.tdAcc || 0; P.tdAcc = 0; const r = D0.apply(this, arguments); P.tdAcc = a; return r; }; }
{ const Z0 = miasmaTick; miasmaTick = function (o) { if (P && !S.over && ycmMist() && mzSt().p < 1) { const p = S.zz.p; Z0(o); S.zz.p = Math.min(S.zz.p, p); } else Z0(o); }; }

/* ---------- 四、先貼好的符 ---------- */
const YCM_FU = {
  fire: { n: '避火符', g: '避', m: 'snow_water', desc: '先貼好。要著火時替你擋掉，四手內燒不著。' },
  thunder: { n: '引雷符', g: '引', m: 'pig_iron', desc: '先貼好。挨雷時把雷引到最近的敵人身上。' },
  water: { n: '止水符', g: '止', m: 'fish_weed', desc: '先貼好。要弄濕時水自己滑開，一小時不濕。' },
  mist: { n: '辟霧符', g: '辟', m: 'veg_oil', desc: '先貼好。進紅霧、瘴氣時燒掉，兩小時不沾身。' }
};
for (const k in YCM_FU) {
  const F = YCM_FU[k], id = 'yc_fu_' + k;
  ITEMS[id] = { ic: id, n: F.n, t: 'fu', v: 6, w: 0, fu: 'yc', yc: k, desc: F.desc }; SHL_DATA.ITEMS[id] = { name: F.n, g: F.g, wt: 0, type: 'mat', desc: F.desc };
  FU_SHOP.push([id, 14, 2]);
  CK.fu.recipes.push({ id: 'r_' + id, grade: 'fan', name: F.n, g: F.g, out: id, spell: id, n: 2, main: 'hu', min: 3, subs: [], lead: ['mo', 'xuemo'], method: null,
    mats: { huangzhi: 1, snake_skin: 1, [F.m]: 1 }, items: { [F.m]: 1 }, use: {}, eff: '一爐 2 張・' + F.desc, src: { learn: true, teach: { at: ['hy_shrine'], cost: 15 } } });
}
{ const W0 = wiFus; wiFus = function () { return W0().filter(it => ITEMS[it.id].fu !== 'yc'); }; }
{ const F0 = useFu; useFu = function (idx) {
  const it = P.inv[idx], I = it && ITEMS[it.id]; if (!I || I.fu !== 'yc') return F0.apply(this, arguments);
  const c = ycmS(), f = c.fu || (c.fu = {}); if (f[I.yc]) return log(`身上已經貼著一張${I.n}。`);
  f[I.yc] = 1; removeItem(idx, 1); UI.float(P.x, P.y, '貼上', '#f2d45c'); log(`你把${I.n}貼在衣襟裡，碰上了才會用掉。`, 'good'); passTime(2, { w: actW('item') });
}; }

/* ---------- 狀態牌 ---------- */
const YCM_BUF = {
  warm: ['暖身', '#ffb070', '野外的寒意只長一半。'], icef: ['不凍', '#ffb070', '不會發冷、凍住。'], fire: ['火行', '#ff9a4a', '點不著，火燒不傷。'], eva: ['霧隱', '#cfd8dc', '閃避 +30%。'], mist: ['霧隱', '#cfd8dc', '野獸走到 3 格內才看得見你。'],
  block: ['冰牆', '#bfe6ff', '擋下下一擊。'], wind: ['定風', '#cfe8e0', '沒有風，寒意只長一半。'], clear: ['散霧', '#d8b4f0', '身邊的霧散開，紅霧、瘴氣不沾身。'], eye: ['機括', '#f2b441', '陷阱幾乎都看得出來。'], dry: ['止水', '#7ab8f0', '身上不會弄濕。']
};
{ const M0 = magicTags; magicTags = function () {
  let t = M0(); if (!P.yc) return t;
  for (const k in YCM_BUF) if (ycmOn(k)) t += `<span class="tag" style="color:${YCM_BUF[k][1]}"${tipAt('yc:' + k)}>${YCM_BUF[k][0]} ${tDur(P.yc[k] - S.t)}</span>`;
  for (const k in P.yc.fu || {}) if (YCM_FU[k]) t += `<span class="tag" style="color:#f2d45c"${tipAt('ycfu:' + k)}><img src="${itemIconURL('yc_fu_' + k)}" alt="" style="width:14px;height:14px;vertical-align:-2px;image-rendering:pixelated">${YCM_FU[k].n}</span>`;
  return t;
}; }
TIPS.yc = (k) => (YCM_BUF[k] ? { t: YCM_BUF[k][0], what: '術或符的效果。', now: YCM_BUF[k][2], left: ycmOn(k) ? `還剩 ${tDur(P.yc[k] - S.t)}。` : '', fix: '時間到自己散。' } : null);
TIPS.ycfu = (k) => (YCM_FU[k] ? { t: YCM_FU[k].n, what: '貼在身上的符。', now: YCM_FU[k].desc, left: '', fix: '碰上了就用掉。' } : null);
// 各地這十四個祝法只有前四個學會時長心志（學會任何本事主素質 +1 是通則；十四個全學等於白拿 +14）
{ const L0 = learnSk; learnSk = function (id, how) {
  const cap = YCM[id] && how !== 'old' && Object.keys(YCM).filter(k => k in skMap()).length >= 4, A0 = attrUp;
  if (cap) attrUp = () => {};
  try { return L0.apply(this, arguments); } finally { attrUp = A0; }
}; }
