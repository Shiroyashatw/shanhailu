'use strict';
/* V2-9Q 兵器加深（說明 docs/specs/batch48/b48_9Q.md）。圖示、手上的樣子、命中的小特效在 art_weapon2.js。
 * 一、十二個式（YQ_ST）：四類各三個，掛在 ITEMS[id].yq；沒標的照類別（YQ_DEF）。
 * 二、三十一把新兵器（YQ_W）：一到四階；一二階與幾把三階在各鎮鐵匠那裡賣，其餘照圖樣打（craft.js）。地城的凡兵器、帶兵器的人也掉。
 * 三、淬紋：火霜雷潮，存成那件兵器的一條詞綴 af [['yq_w_fire', 機率]]，所以跟著存檔、丟撿、換裝走，不加新欄位；afRoll 永遠擲不出來。
 *     紋配式（YQ_CB）：每個式配對一種紋，多一個效果。
 * 四、抹刃 P.yqEdge { w 哪把, k 元素, n 剩幾下 }；元素箭 P.exArrow（火矢，舊的）、P.yqArN { ice, thunder } 這一份料還剩幾枝、P.yqAr 現在用哪種；P.yqLd 弩射完還沒上弦。
 * 兵器上的火只給灼燒（elOn burn：不蔓延、不點地）；只有抹了油的走 elHit 會點著地，鎮上照放火算。孩子由 elOn、elDmg、child.js 擋。 */

const YQ = { drW: .85, hbW: .9, load: 60, xbM: 1.6, bleed: .15, crit: .1, parry: .5, pierce: .5, sweep: .5, stagG: .15, stagC: .1, frz: 1.3, brk: .25, brkM: 1.2, arm: 1.3, armAt: 4, far: 2,
  v: 18, vCore: 28, vTh: 10, vThCore: 16, weak: 1.15, wetM: 1.1, crush: .5, fee: 20, mins: 60, drop: .03, swap: .7, arrows: 3 };

/* ---------- 一、十二個式：[類, 名, 特性] ---------- */
const YQ_ST = {
  dr: ['dao', '短刃', '出手快，普攻後搖少一成五'], cd: ['dao', '長刀', '打中有 15% 讓敵人流血'], jn: ['dao', '劍', '會心 +10%；防禦時一半架開'],
  qi: ['qiang', '槍', '普攻刺穿，後面一格也挨五成'], ji: ['qiang', '戟', '普攻橫掃，左右兩格各挨五成'], gu: ['qiang', '棍', '打中有 15% 打失衡，不見血'],
  ax: ['fu', '斧', '25% 破甲三息，破了的再痛兩成'], ch: ['fu', '錘', '一成打失衡，打凍住的再痛三成'], pk: ['fu', '鐧', '打帶殼、帶甲的多痛三成'],
  hb: ['gong', '獵弓', '出手快，一箭後搖少一成'], lb: ['gong', '長弓', '多射兩格，好的要力氣'], xb: ['gong', '弩', '一箭多痛六成，射完要一手上弦']
};
const YQ_DEF = { dao: 'cd', qiang: 'qi', fu: 'ax', gong: 'hb' };
for (const [st, L] of Object.entries({
  dr: 'blade_rust blade_short p_hunt_knife', cd: 'saber xx_heidao xx_tongdao xx_wudao xx_l_shuang', qi: 'spear hyn_spear hs2_pole xx_linqiang', ji: 'zy_hook xx_chaocha xx_l_cha', gu: 'xk_stick xs_branch',
  ax: 'axe2h xx_binfu xx_yaofu xx_lunfu', ch: 'hammer xx_xiangchui', hb: 'bow m2_bow xx_yugong', lb: 'gy2_bow xx_zhugong', xb: 'zb_nu qg_xbow xx_jinu'
})) for (const id of L.split(' ')) if (ITEMS[id]) ITEMS[id].yq = st;
const yqStOf = (id) => { const I = ITEMS[id]; return I && I.wtype ? I.yq || YQ_DEF[I.wtype] || '' : ''; };
const yqSt = () => (P && P.eq && P.eq.main ? yqStOf(P.eq.main) : '');

/* ---------- 二、新兵器：[代號, 名, 式, 階, 傷害, 雙手, 價, 重, 哪裡, 料（有＝照圖樣打，沒有＝店裡賣）, 主性, 描述, 素質] ---------- */
const YQ_W = [
  ['yq_fenshui', '分水短刀', 'dr', 3, [6, 9], 0, 46, 2, 'dy_smith', 0, '', '渡陰關船家用的短刀，出鞘不帶聲，收得也快。'],
  ['yq_yinsha', '銀砂匕', 'dr', 4, [7, 10], 0, 78, 2, 'dy_smith', { pig_iron: 3, silver_sand: 1 }, 'jian', '銀砂揉進鐵裡打的匕首，刃上像撒了一層霜。'],
  ['yq_cutie', '粗鐵刀', 'cd', 1, [4, 7], 0, 16, 4, 'dy_smith', 0, '', '關城士兵退下來的粗鐵刀，厚重，還堪用。'],
  ['yq_yanling', '雁翎刀', 'cd', 2, [6, 9], 0, 28, 4, 'zx_forge', 0, '', '刀身微彎像一根雁毛，鎮西刀客腰上多半是它。'],
  ['yq_tonghuan', '銅環刀', 'cd', 3, [7, 11], 0, 48, 5, 'xd_s_tong', 0, '', '刀背穿了三個銅環，一揮叮噹響，先嚇人一跳。'],
  ['yq_jian1', '粗鐵劍', 'jn', 1, [4, 7], 0, 16, 3, 'zd_jun', 0, '', '新兵練劍用的，兩面都開了刃，劍身有點沉。'],
  ['yq_jian2', '青鋼劍', 'jn', 2, [6, 9], 0, 30, 3, 'zd_jun', 0, '', '青鋼打的長劍，直、輕、亮，青龍軍人手一把。'],
  ['yq_jian3', '竹節劍', 'jn', 3, [7, 10], 0, 48, 3, 'zd_jun', { pig_iron: 3, ds_bamboo: 2 }, 'jian', '劍脊打成竹節的樣子，架人家的刀不容易滑。'],
  ['yq_jian4', '扶桑劍', 'jn', 4, [8, 11], 0, 86, 3, 'zd_jun', { pig_iron: 2, zd_lin: 1, fsg_twig: 2 }, 'jian', '神木枝做柄，青鱗嵌在護手上，朝著日頭會發亮。'],
  ['yq_qiang1', '粗鐵槍', 'qi', 1, [5, 8], 0, 18, 4, 'zx_forge', 0, '', '粗鐵槍頭套在白蠟杆上，便宜，折了再換一根。'],
  ['yq_duanji', '短戟', 'ji', 1, [5, 8], 0, 18, 4, 'zx_forge', 0, '', '槍頭邊上多一片小月牙，鉤、刺都行。'],
  ['yq_changda', '長柄大刀', 'ji', 2, [6, 10], 0, 32, 6, 'zx_forge', 0, '', '長柄上裝一片寬刀，掄起來兩步內沒人敢站。'],
  ['yq_yueya', '月牙戟', 'ji', 3, [7, 12], 0, 50, 6, 'zx_forge', { pig_iron: 4, wood_hard: 1 }, 'jian', '兩片月牙背對背鑲著，鎮西總坊的招牌活。'],
  ['yq_baotie', '包鐵棍', 'gu', 2, [6, 9], 0, 28, 4, 'zx_forge', 0, '', '硬木棍兩頭包了鐵，打人悶響，不見血。'],
  ['yq_tiegun', '百鍊鐵棍', 'gu', 3, [7, 11], 0, 48, 6, 'zb_armor', { pig_iron: 4 }, 'jian', '整根鐵打的棍子，鎮北的老兵守夜就拄著它。'],
  ['yq_hanshi', '寒石棍', 'gu', 4, [8, 12], 0, 80, 5, 'zb_armor', { pig_iron: 2, hyn_stone: 2, dh_pelt: 1 }, 'jian', '兩頭箍著寒淵的黑石，中間裹狼皮，不凍手。'],
  ['yq_chaifu', '小手斧', 'ax', 1, [4, 7], 0, 16, 4, 'hy_smith', 0, '', '劈柴、釘樁、防身都是它，窯工人人有一把。'],
  ['yq_banfu', '板斧', 'ax', 2, [6, 9], 0, 28, 5, 'hy_smith', 0, '', '斧面寬得像塊板子，砍在甲上會咬住。'],
  ['yq_shichui', '石頭錘', 'ch', 1, [4, 7], 0, 16, 5, 'hy_smith', 0, '', '窯邊的硬石磨圓了綁在柄上，敲泥塊用的。'],
  ['yq_bajiao', '八角鎚', 'ch', 3, [7, 10], 0, 48, 7, 'hy_smith', { pig_iron: 4, wood_hard: 1 }, 'jian', '鎚頭打出八個角，哪一面敲下去都實在。'],
  ['yq_xuanbing', '玄冰大鎚', 'ch', 4, [11, 15], 1, 110, 9, 'zb_armor', { pig_iron: 4, bsx_sui: 1, hyn_stone: 1 }, 'jian', '冰髓封在鎚頭裡，兩隻手才掄得動，落地一圈白霜。'],
  ['yq_hezui', '鶴嘴鎬', 'pk', 1, [4, 7], 0, 16, 5, 'hy_smith', 0, '', '一頭尖一頭扁，本來敲礦石，敲龜殼也一樣。'],
  ['yq_tiejian', '四稜鐧', 'pk', 2, [6, 9], 0, 30, 6, 'zb_armor', 0, '', '四條稜、沒有刃，專門隔著鐵甲震人。'],
  ['yq_bailian', '百鍊鐧', 'pk', 3, [6, 10], 0, 48, 6, 'zb_armor', { pig_iron: 4, sinew: 1 }, 'jian', '摺了又打的鐧，敲在石頭上只留一個白點。'],
  ['yq_xiangjian', '響銅鐧', 'pk', 4, [7, 10], 0, 78, 6, 'xd_s_tong', { pig_iron: 2, zy_copper: 3 }, 'jian', '招搖銅打的鐧，敲中硬殼「噹」一聲，裡頭都在晃。'],
  ['yq_zhugong', '竹胎弓', 'hb', 1, [5, 7], 1, 16, 1, 'zd_jun', 0, '', '一片老竹彎成的小弓，拿著像沒拿，射兔子剛好。'],
  ['yq_jiaogong', '牛角弓', 'hb', 3, [7, 11], 1, 50, 2, 'zd_jun', { pig_iron: 1, wood_hard: 2, sinew: 3 }, 'ren', '牛角貼面、獸筋鋪背，弓身短，騎著也拉得開。'],
  ['yq_yugong', '榆木長弓', 'lb', 1, [5, 8], 1, 18, 2, 'zd_jun', 0, '', '一整根榆木削的，跟人一樣高，拉滿要費點勁。', 11],
  ['yq_zhegong', '柘木長弓', 'lb', 2, [6, 10], 1, 32, 2, 'zd_jun', 0, '', '柘木外白裡黃，張起來硬得很，一箭能過河。', 12],
  ['yq_munu', '木臂弩', 'xb', 1, [5, 8], 1, 18, 4, 'xd_s_tong', 0, '', '木頭弩臂、銅牙扳機，踩著腳蹬上弦。'],
  ['yq_tongnu', '銅臂弩', 'xb', 3, [8, 12], 1, 54, 6, 'xd_s_tong', { pig_iron: 3, zy_copper: 1, sinew: 2 }, 'jian', '弩臂是一片彈銅，上弦要整個人往後坐。']
];
const YQ_PRICE = [0, 110, 170, 270, 0], YQ_TEACH = [0, 0, 0, 25, 45];
const YQ_T = {};   // 新兵器的階（掉落、對照用）
for (const [id, n, st, tier, dmg, two, v0, w, sh, mats, main, desc, li] of YQ_W) {
  let cost = 0; for (const k in mats || {}) cost += ecoMat(k) * mats[k];
  const v = Math.max(v0, Math.ceil(cost * ECO_GEAR_MIN / .6));   // 加工不白做（tune_eco.js 的規矩；這支載入得比它晚，自己算）
  YQ_T[id] = tier;
  xxItem(id, n, XX_D(dmg[0], dmg[1], YQ_ST[st][0], two), v, w, desc, Object.assign({ yq: st }, li && { req: { li } }));
  if (!mats) { SHOPS[sh].stock.push([id, 1, YQ_PRICE[tier]]); continue; }
  const { pig_iron, ...items } = mats;
  CK.duan.recipes.push({ id: 'p_' + id, grade: 'liang', name: n, g: n[n.length - 1], main, min: 3, minCount: pig_iron, items, lead: null, method: null, mats: { pig_iron }, use: {}, src: { learn: true, teach: { at: [sh], cost: YQ_TEACH[tier] }, at: sh }, outItem: id, ic: id, eff: `${YQ_ST[st][1]}・傷害 ${dmg.join('–')}${two ? '・雙手' : ''}` });
}
if (!CK.duan.mats.silver_sand) CK.duan.mats.silver_sand = [['jian', 1]];
// 圖樣只在標的那家教（外區的店 gear2.js 本來就只教自己的）；灰窯、渡陰、鎮西照舊要洪爐會匠徒
{ const T0 = craftTeachable; craftTeachable = function (c) { return T0(c).filter(R => !/^p_yq_/.test(R.id) || R.src.at === c.place); }; }

/* ---------- 掉落：地城擲到凡兵器時換成新的（機率不變、只是花樣多）；帶兵器的人偶爾掉一把 ---------- */
const YQ_REG = { yanzhou: 'fire', ganyuan: 'fire', beishan: 'ice', kunlun: 'ice', dongshan: 'thunder', nanshan: 'water', haine: 'water', haiwai: 'thunder', xishan: 'fire' };   // 先看圖、再看大區
const yqReg = () => YQ_REG[mapId()] || YQ_REG[regionOf(mapId())] || '';
const YQ_AFK = { fire: ['xx_ef1', 'xx_ef2'], ice: ['xx_ei1', 'xx_ei2'], thunder: ['xx_et1', 'xx_et2'], water: ['yq_ew1', 'yq_ew2'] };
const yqTierIds = (q) => Object.keys(YQ_T).filter(id => (q === 'white' ? [1, 2] : q === 'blue' ? [2, 3] : [3, 4]).includes(YQ_T[id]));
let YQ_BIAS = null;
{ const R0 = afRoll; afRoll = function (id, q, bias) { return R0(id, q, bias || (YQ_BIAS && ITEMS[id].dmg ? YQ_BIAS : undefined)); }; }
{ const E0 = eqRoll; eqRoll = function (it, unid) {
  const I = ITEMS[it.id], q = I && gradeOf(it);
  if (unid && I && I.dmg && I.slot === 'main' && q !== 'legend' && !I.uniq && !YQ_T[it.id] && rnd() < YQ.swap) it.id = pick(yqTierIds(q));   // 傳奇的主手是鎮淵古刃（affix.js），不換
  const el = I && I.dmg && yqReg(); YQ_BIAS = el ? Object.fromEntries(YQ_AFK[el].map(k => [k, 1])) : null;
  try { return E0(it, unid); } finally { YQ_BIAS = null; }
}; }
const yqArmed = (e) => e.k === 'mon' && !FOE[e.mon].beast && /匪|賊|兵|盜|刀|弩|弓|獵|校|嘍囉|打手|頭目|追兵|鏢師/.test(FOE[e.mon].name);
KILL_HOOKS.push((e) => {
  if (!yqArmed(e) || rnd() >= YQ.drop) return; const lv = foeLv(e), q = lv >= 40 ? 'rare' : lv >= 20 ? 'blue' : 'white', id = pick(yqTierIds(q));
  (e.inv || (e.inv = [])).push(eqRoll(q === 'white' ? { id, n: 1 } : { id, n: 1, q: q === 'rare' && rnd() < .7 ? 'blue' : q }));
});

/* ---------- 三、淬紋 ---------- */
// 元素：[紋名, 字, 有核用哪顆, 沒核用什麼, 詞綴的字, 抹刃用什麼, 幾下]
const YQ_EL = {
  fire: ['火紋', '火', 'yp_core_fire', { ex_oil: 2 }, '灼燒', 'ex_oil', 5], ice: ['霜紋', '霜', 'yp_core_ice', { ex_po: 1 }, '讓敵人發冷', 'ex_po', 5],
  thunder: ['雷紋', '雷', 'yp_core_thunder', { ex_fu_thunder: 3 }, '讓敵人發麻', 'ex_fu_thunder', 3], water: ['潮紋', '潮', 'yp_core_water', { ex_fu_water: 3 }, '打濕，打濕的更痛', 'waterskin', 5]
};
const YQ_COL = { fire: '#ff9a3a', ice: '#a8e8ff', thunder: '#ffe23a', water: '#6ab8ff' };
// 雷一麻就少挨一手，機率給少一點；潮打濕的多痛 機率×1.1 成
const yqVal = (k, core) => (k === 'thunder' ? (core ? YQ.vThCore : YQ.vTh) : core ? YQ.vCore : YQ.v);
for (const k in YQ_EL) AFX['yq_w_' + k] = { t: `${YQ_EL[k][0]}：打中有 {v}% ${YQ_EL[k][4]}`, r: [yqVal(k), yqVal(k, 1)], cl: 'yqw', ok: () => false };
AFX.yq_w_water.t += '，打濕的多痛一成二';
XX_T.ew = '打中有 {v}% 打濕敵人';
[[5, 9], [10, 15]].forEach((r, i) => { AFX['yq_ew' + (i + 1)] = { t: XX_T.ew, r, cl: 'xxe', ok: (I, q) => ['main', 'gloves', 'ring'].includes(I.slot) && (!i || q === 'rare' || q === 'legend') }; });
const yqAf = (af) => (af || []).find(a => /^yq_w_/.test(a[0]));
const yqElOf = (af) => { const a = yqAf(af); return a ? a[0].slice(5) : ''; };
const yqEl = () => (P && P.eq && P.eq.main && P.eqa ? yqElOf(P.eqa.main) : '');
const yqV = () => (yqEl() ? yqAf(P.eqa.main)[1] : 0);
const yqEdge = () => (P && P.yqEdge && P.yqEdge.n > 0 && P.yqEdge.w === P.eq.main ? P.yqEdge.k : '');
function yqGlow() { return yqEdge() || yqEl(); }   // 手上的刃光（plook.js 問）
// 紋配式：[元素, 那一行]
const YQ_CB = {
  dr: ['ice', '發冷、凍住的敵人，會心再 +15%'], cd: ['water', '打濕的敵人，流血機會加倍'], jn: ['thunder', '架開時順著劍身電回去'],
  qi: ['thunder', '敵人濕了、站在水裡，必定順水傳'], ji: ['fire', '橫掃到的也一起灼燒'], gu: ['water', '打濕的腳滑，失衡機會加倍'],
  ax: ['fire', '灼燒的甲發軟，破甲機會加倍'], ch: ['ice', '凍住的一敲就碎，旁邊也挨五成'], pk: ['thunder', '帶甲的導電，發麻機會加倍'],
  hb: ['fire', '火矢不耗油罐'], lb: ['ice', '四格以外射中，必定發冷'], xb: ['water', '打濕的敵人，這一箭不看護甲']
};
// 把一種紋淬到手上那把：背包裡那一件跟裝備格一起改；疊著的先分一件出來。不另存欄位
function yqTemper(k, v) {
  const on = slotIt('main'), it = on && P.inv.find(x => x.id === on.id && !x.u && ivKey(x) === ivKey(on)); if (!it) return false;
  let me = it; if (it.n > 1) { it.n--; me = Object.assign({}, it, { n: 1 }); P.inv.push(me); }
  const af = (on.af || []).filter(a => !/^yq_w_/.test(a[0])).concat([['yq_w_' + k, v]]);
  me.af = af; (P.eqa || (P.eqa = {})).main = af.map(a => a.slice()); return true;
}
const yqCore = (k) => { const c = YQ_EL[k][2]; return typeof ITEMS[c] !== 'undefined' && countItem(c) > 0 ? c : ''; };
const yqNeed = (k) => (yqCore(k) ? { [yqCore(k)]: 1 } : YQ_EL[k][3]);
// 做一次：回原因（空字串＝做好了）
function yqCuiDo(place, k) {
  const st = craftStation({ sk: 'duan', place }), W = P.eq.main, need = yqNeed(k), core = !!yqCore(k); if (st.why) return st.why + '。';
  if (!W) return '手上沒拿兵器。';
  if (dangerNear()) return '附近有敵人。';
  for (const id in need) if (countItem(id) < need[id]) return `缺${ITEMS[id].n}。`;
  if (P.gold < YQ.fee) return `銀兩不夠，要 ${YQ.fee} 兩。`;
  if (!passTime(YQ.mins, { safe: 1 })) return S.over ? '' : '被打斷了，沒淬成。';
  if (P.eq.main !== W || !yqTemper(k, yqVal(k, core))) return '手上那把不見了。';
  for (const id in need) takeItems(id, need[id]);
  P.gold -= YQ.fee; if (SHOPS[place]) S.cash[place] = shopCash(place) + YQ.fee;
  log(`${ITEMS[W].n}淬上了${YQ_EL[k][0]}${core ? '，核的勁全吃進去了' : ''}。`, 'good'); UI.float(P.x, P.y, YQ_EL[k][0], YQ_COL[k]); yqFx(k, P); UI.refresh(); return '';
}
// 選哪一種：用物件旁邊那個小選單（act.js headOpen），不另開面板
function yqCui(place) {
  const W = eqItem('main'); if (!W) return log('先把要淬的兵器拿在手上。', 'bad');
  const st = yqStOf(P.eq.main), cur = yqEl();
  headOpen({ kind: 'obj', at: ACT_AT || [P.x, P.y], title: `給${W.n}淬紋`, text: `一把一種，再淬就換掉${cur ? `（現在是${YQ_EL[cur][0]}）` : ''}。要 ${YQ.fee} 兩、一小時。`,
    opts: Object.keys(YQ_EL).map(k => { const need = yqNeed(k), core = !!yqCore(k), lack = Object.keys(need).some(id => countItem(id) < need[id]);
      return { label: `${YQ_EL[k][0]}${YQ_CB[st][0] === k ? '★' : ''}・${Object.keys(need).map(id => ITEMS[id].n + (need[id] > 1 ? ' ×' + need[id] : '')).join('、')}${core ? '（好一級）' : lack ? '（料不夠）' : ''}`, dis: lack || P.gold < YQ.fee,
        fn: () => { const why = yqCuiDo(place, k); if (why) log(why, 'bad'); } }; }) });
}
// 入口一：鐵匠頭上的「淬紋」；入口二：打造面板（撞砧）下面一顆
const yqSmithAt = (e) => { if (!e || e.k !== 'npc') return ''; const x = Object.keys(XX_SMITH).find(p => XX_SMITH[p].who === e.def), s = DEF[e.def].shop; return x || (['hy_smith', 'dy_smith', 'zx_forge'].includes(s) ? s : ''); };
HB.yq_cui = ['flame', '淬紋'];
WK_TALK.push((e) => (yqSmithAt(e) ? [{ act: 'yq_cui', label: '淬紋', extra: P.eq.main ? `給${ITEMS[P.eq.main].n}淬上火霜雷潮` : '手上沒拿兵器', dis: !P.eq.main }] : []));
WK_ON.yq_cui = function (e) { const p = yqSmithAt(e); headClose(); yqCui(p); };
{ const P0 = craftPanel; craftPanel = function (sk) {
  const r = P0.apply(this, arguments); if (sk !== 'duan' || !PANEL || !PANEL.c) return r;
  const R0 = PANEL.render; PANEL.render = function () {
    const o = R0.call(this), W = P.eq.main && ITEMS[P.eq.main]; if (!W) return o;
    o.body = o.body.replace('<p class="keyl">', `<div class="tabs"><span class="tl">淬紋</span><button class="tab" type="button" data-act="yq_cui">給手上的${esc(W.n)}淬紋</button></div><p class="keyl">`); return o;
  };
  PANEL.on.yq_cui = function () { const p = this.c.place, at = this.at; closePanel(); ACT_AT = at; try { yqCui(p); } finally { ACT_AT = null; } };
  renderPanel(); return r;
}; }

/* ---------- 提示框：第一行是式，後面是紋配式；圖示邊上一點元素色 ---------- */
{ const T0 = afTip; afTip = function (it) {
  const st = yqStOf(it.id); if (!st) return T0(it);
  const cb = YQ_CB[st], el = it.u ? '' : yqElOf(it.af), on = el === cb[0];
  return `\n<span class="afl">${YQ_ST[st][1]}・${YQ_ST[st][2]}</span>` + T0(it) + `\n<span class="${on ? 'afx' : 'aft'}">${on ? '' : '淬上'}${YQ_EL[cb[0]][0]}配${YQ_ST[st][1]}：${cb[1]}</span>`;
}; }
// 背包、買賣下方的說明區：同一句自己一行；紋配上了才接著寫配了什麼
{ const G0 = gbarHTML; gbarHTML = function (it) {
  const h = G0.apply(this, arguments), st = it && yqStOf(it.id); if (!st) return h;
  const cb = YQ_CB[st], on = !it.u && yqElOf(it.af) === cb[0];
  return h.replace('</small><span>', `</small><span class="afl">${YQ_ST[st][1]}・${YQ_ST[st][2]}</span>${on ? `<span class="afx">${YQ_EL[cb[0]][0]}配${YQ_ST[st][1]}：${cb[1]}</span>` : ''}<span>`);
}; }
{ const N0 = afName; afName = function (it) { return N0(yqAf(it.af) ? Object.assign({}, it, { af: it.af.filter(a => !/^yq_w_/.test(a[0])) }) : it); }; }   // 稀有的前綴照原本的詞綴算，淬了紋名字不變
function yqMark(it) { const k = it && !it.u && yqElOf(it.af); return k ? `<i class="yqm" style="--yq:${YQ_COL[k]}"><img src="${elIcoURL(EX_ELICO[k])}" alt="${YQ_EL[k][0]}"></i>` : ''; }
document.head.insertAdjacentHTML('beforeend', `<style>
.yqm { position: absolute; inset: 1px; pointer-events: none; box-shadow: inset 2px -2px 0 var(--yq); }
.yqm img, .gc .yqm img, .slot .yqm img { position: absolute; left: 1px; bottom: 1px; width: 16px; height: 16px; image-rendering: pixelated; }
.eqc .slot { position: relative; }
</style>`);
// 怪的提示框：手上那紋對牠怎樣（怕、不吃才說）
{ const F0 = exFoeTip; exFoeTip = function (e) {
  const t = F0(e), k = yqGlow(), F = k && elFoe(e); if (!F) return t;
  const n = yqEl() === k ? YQ_EL[k][0] : '抹的' + YQ_EL[k][1];
  return t + (F.weak.includes(k) ? `\n<small style="color:${YQ_COL[k]}">牠怕${EX_NAME[k]}：手上的${n}打牠更痛</small>` : F.immune.includes(k) ? `\n<small style="color:#cfd8dc">牠不吃${EX_NAME[k]}：手上的${n}沒用</small>` : '');
}; }

/* ---------- 四、出手 ---------- */
const yqTgtOk = (e) => !!e && !e.dead && e.hp > 0 && isHostile(e) && !e.follow && !isKid(e);
const yqArmored = (e) => foeArmor(e) >= YQ.armAt || weHard(e);
// 讓牠吃到一種元素（只給身上的狀態，不碰地面）
function yqPut(e, k) {
  if (e.dead || e.hp <= 0 || elImm(e, k)) return;
  if (k === 'fire') elOn(e, 'burn', P);
  else if (k === 'thunder') elOn(e, 'shock', P);
  else if (k === 'water') { if (elOn(e, 'wet', P)) UI.float(e.x, e.y, '打濕', YQ_COL.water); }
  else if (elHas(e, 'wet')) elOn(e, 'ice', P);   // 濕的凍住
  else if (elOn(e, 'chill', P)) UI.float(e.x, e.y, '發冷', YQ_COL.ice);
}
let YQ_IN = 0;   // 正在算橫掃、刺穿、敲碎波及的那幾下：不再往外帶
const yqSub = (fn) => { YQ_IN++; try { fn(); } finally { YQ_IN--; } };
{ const F0 = strike; strike = function (e, o) {
  const st = !o || o.elDmg ? '' : yqSt(); if (!st) return F0.apply(this, arguments);
  const el0 = yqEl(), imm = el0 && elImm(e, el0), el = imm ? '' : el0, cb = el === YQ_CB[st][0], wet = elHas(e, 'wet'), frz = elHas(e, 'frz'), arrow = /^一箭$|矢$/.test(o.label || '');
  const q = Object.assign({}, o); let m = 1;
  if (st === 'jn') q.crit = (q.crit || 0) + YQ.crit;
  if (st === 'dr' && cb && (frz || elHas(e, 'chill'))) q.crit = (q.crit || 0) + .15;
  if (st === 'ch' && frz) m *= YQ.frz;
  if (st === 'pk' && yqArmored(e)) m *= YQ.arm;
  if (st === 'ax' && e.brk > 0) m *= YQ.brkM;
  if (st === 'xb' && arrow) { m *= YQ.xbM; if (cb && wet) q.noArmor = true; }
  if (el === 'water' && wet) m *= 1 + yqV() * YQ.wetM / 100;
  if (el && elWeak(e, el) > 1) m *= YQ.weak;
  q.mult = (o.mult || 1) * m;
  const x0 = e.x, y0 = e.y, bl0 = e.bleed || 0, d = F0.call(this, e, q); if (!(d > 0)) return d;
  const live = () => !e.dead && e.hp > 0, P100 = (p) => rnd() < p, boss = weBoss(e) ? .5 : 1;
  if (el) yqFx(el, e);
  if (live()) {
    if (st === 'cd' && !(e.bleed > 0) && P100(YQ.bleed * (cb && wet ? 2 : 1))) { e.bleed = 3; UI.float(e.x, e.y, '流血', '#ff7a6b'); }
    if (st === 'gu' && (e.bleed || 0) > bl0) e.bleed = bl0;
    if (e.k === 'mon' && (st === 'gu' && P100(YQ.stagG * boss * (cb && wet ? 2 : 1)) || st === 'ch' && P100(YQ.stagC * boss))) { stagger(e); UI.float(e.x, e.y, '失衡', '#f2b441'); }
    if (st === 'ax' && !(e.brk > 0) && P100(YQ.brk * (cb && elHas(e, 'burn') ? 2 : 1))) { e.brk = 3; UI.float(e.x, e.y, '破甲', '#f2b441'); }
  }
  // 紋
  const onWater = elWater(K(x0, y0)), far = Math.abs(x0 - P.x) + Math.abs(y0 - P.y) >= 4;
  let p = yqV() / 100; if (cb) { if (st === 'qi' && (wet || onWater) || st === 'lb' && far) p = 1; else if (st === 'pk' && yqArmored(e)) p *= 2; }
  const hit = !!el && P100(p);
  if (hit) { if (st === 'qi' && cb && onWater) { elZapWater(x0, y0, { by: P }, { ents: [] }); } if (live()) yqPut(e, el); }
  const ew = affixSum('yq_ew1') + affixSum('yq_ew2'); if (ew && live() && P100(ew / 100)) yqPut(e, 'water');
  // 抹在刃上的：每一下都算；油的會點著地
  const eg = yqEdge();
  if (eg && !YQ_IN) {
    if (!--P.yqEdge.n) { delete P.yqEdge; log('刃上抹的用完了。'); }
    yqFx(eg, e); if (live()) { if (eg === 'fire') elHit(e.x, e.y, 'fire', { by: P, skipP: 1 }); else yqPut(e, eg); }
  }
  if (YQ_IN) return d;
  // 錘配霜：凍住的敲碎，旁邊的一起挨
  if (st === 'ch' && cb && frz) {
    if (e.el) { delete e.el.frz; elClean(e); } UI.float(x0, y0, '敲碎', YQ_COL.ice); elFx(x0, y0, 'crack');
    yqSub(() => { for (const [dx, dy] of DIRS) { const n = entAt(x0 + dx, y0 + dy); if (n !== e && yqTgtOk(n)) { weRawHit(n, d * YQ.crush, '碎冰'); } } });
  }
  // 槍刺穿、戟橫掃：只有普攻，只打跟你為敵的
  if (o.label === '普攻' && (st === 'qi' || st === 'ji') && Math.abs(x0 - P.x) + Math.abs(y0 - P.y) === 1) {
    const dx = x0 - P.x, dy = y0 - P.y, at = st === 'qi' ? [[x0 + dx, y0 + dy]] : [[x0 + dy, y0 + dx], [x0 - dy, y0 - dx]];
    yqSub(() => { for (const [x, y] of at) { const n = inb(x, y) && entAt(x, y); if (n && n !== e && yqTgtOk(n)) { const r = hitOn(n, { mult: st === 'qi' ? YQ.pierce : YQ.sweep, label: st === 'qi' ? '刺穿' : '橫掃' }); if (r > 0 && st === 'ji' && cb && hit) yqPut(n, 'fire'); } } });
  }
  return d;
}; }
// 劍：防禦時一半架開貼身的打，對方跟著失衡；配雷電回去
{ const F0 = foeAct; foeAct = function (e) {
  if (!P.defend || P._away || yqSt() !== 'jn' || mdist(e, P) !== 1 || ['guard', 'charge', 'chant', 'spell'].includes(foeIntent(e)) || rnd() >= YQ.parry) return F0.apply(this, arguments);
  const ev = P.evade; P.evade = 1; let r; try { r = F0.apply(this, arguments); } finally { P.evade = ev; }
  UI.float(P.x, P.y, '架開', '#9fc3e8'); stagger(e); if (yqEl() === 'thunder' && !elImm(e, 'thunder')) { yqFx('thunder', e); yqPut(e, 'thunder'); }
  return r;
}; }
// 後搖：短刃、獵弓的普攻；弩射完要上弦（做別的事、走一步就順手上好了）
let YQ_NB = 0;
{ const F0 = playerAttack; playerAttack = function (e) { const r = F0.apply(this, arguments); YQ_NB = 1; return r; }; }
{ const F0 = passTime; passTime = function (mins, o) {
  if (YQ_NB && o && o.w) { const f = { dr: YQ.drW, hb: YQ.hbW }[yqSt()]; if (f) o = Object.assign({}, o, { w: Math.round(o.w * f) }); }
  YQ_NB = 0; if (P && P.yqLd) delete P.yqLd; return F0.call(this, mins, o);
}; }
// 射一枝：弩沒上弦就先上弦（回 true＝這一手拿去上弦了）；fn 裡面會 passTime
function yqShot(fn) {
  const xb = yqSt() === 'xb';
  if (xb && P.yqLd) { UI.float(P.x, P.y, '上弦', '#e8d8a0'); log('你踩住弩臂，把弦拉上牙。'); passTime(2, { w: YQ.load }); return true; }
  YQ_NB = 1; try { fn(); } finally { YQ_NB = 0; }
  if (xb && !S.over) P.yqLd = 1; return false;
}
{ const F0 = playerShoot; playerShoot = function (e) { yqShot(() => F0(e)); }; }
{ const F0 = foesInReach; foesInReach = function () {
  const L = F0.apply(this, arguments); if (yqSt() !== 'lb') return L;
  return L.concat(S.ents.filter(e => !e.dead && isHostile(e) && !e.follow && !L.includes(e) && mdist(e, P) <= BOW_RANGE + YQ.far && los(P.x, P.y, e.x, e.y)));
}; }

/* ---------- 五、抹刃 ---------- */
const yqEdgeK = (id) => Object.keys(YQ_EL).find(k => YQ_EL[k][5] === id);
const yqCanEdge = () => !!(P.eq.main && !isBow());
function yqSmear(id) {
  const k = yqEdgeK(id), W = P.eq.main; if (!k) return false;
  if (!yqCanEdge()) { log(W ? '弓弩沒有刃，抹不上去。' : '手上沒有兵器，抹不上去。', 'bad'); return false; }
  if (id === 'waterskin' ? !countItem(id) || exSkin() <= 0 : !countItem(id)) { log(id === 'waterskin' ? '水囊空了：走到水邊會自己裝滿。' : `身上沒有${ITEMS[id].n}了。`, 'bad'); return false; }
  exSpend(id); P.yqEdge = { w: W, k, n: YQ_EL[k][6] };
  log(`你把${{ fire: '油抹上', ice: '冰魄磨在', thunder: '雷符貼在', water: '水淋上' }[k]}${ITEMS[W].n}，接下來 ${YQ_EL[k][6]} 下帶${YQ_EL[k][1]}。${k === 'fire' ? '這火點得著地' + (elTown(P.x, P.y) ? '，鎮上燒起來算放火。' : '。') : ''}`, 'good');
  UI.float(P.x, P.y, '抹刃', YQ_COL[k]); yqFx(k, P); passTime(2, { w: actW('item') }); return true;
}
{ const IA0 = itemActs; itemActs = function (it) { const a = IA0(it); if (it && yqEdgeK(it.id) && yqCanEdge()) a.splice(Math.min(1, a.length), 0, ['yq_mo', '抹刃']); return a; }; }
{ const IP0 = invPanel; invPanel = function () { IP0.apply(this, arguments); if (PANEL && PANEL.on) PANEL.on.yq_mo = function () { const it = P.inv[this.selIdx()]; if (it) yqSmear(it.id); if (this.selIdx() < 0) this.sel = null; UI.refresh(); }; }; }
TIPS.yqedge = () => { const e = P.yqEdge; return e ? { t: `抹刃・${YQ_EL[e.k][1]} ${e.n}`, what: `${ITEMS[e.w] ? ITEMS[e.w].n : '刃上'}抹了一層。`, now: `每一下都帶${EX_NAME[e.k]}。${e.k === 'fire' ? '會點著地面。' : ''}`, left: `還有 ${e.n} 下。`, fix: '用完自己沒了；換下這把兵器就不算。' } : null; };
TIPS.yqload = () => ({ t: '要上弦', what: '弩剛射完。', now: '下一次射之前，要花一手上弦。', left: '', fix: '走一步、防禦或做別的事，弦就順手上好了。' });
{ const T0 = combatTags; combatTags = function () {
  const k = yqEdge(); return T0() + (k ? `<span class="tag" style="color:${YQ_COL[k]}"${tipAt('yqedge')}>抹${YQ_EL[k][1]} ${P.yqEdge.n}</span>` : '') + (P.yqLd && yqSt() === 'xb' ? `<span class="tag" style="color:#e8d8a0"${tipAt('yqload')}>要上弦</span>` : '');
}; }

/* ---------- 六、元素箭：火矢（elem_src.js）之外的冰矢、雷矢；U 射、O 換 ---------- */
const YQ_AR = { fire: ['火矢', 'ex_oil', '射中的敵人或那一格著火。'], ice: ['冰矢', 'ex_po', '射中發冷，濕的凍住；射水面結冰。'], thunder: ['雷矢', 'ex_fu_thunder', '射中感電，濕的更痛；射水面傳開。'] };
const yqFree = (k) => k === 'fire' && yqSt() === 'hb' && yqEl() === 'fire';   // 獵弓配火紋
const yqArLeft = (k) => (k === 'fire' ? P.exArrow || 0 : (P.yqArN || {})[k] || 0);
const yqArN = (k) => yqArLeft(k) + countItem(YQ_AR[k][1]) * YQ.arrows;
const yqArs = () => Object.keys(YQ_AR).filter(k => yqFree(k) || yqArN(k) > 0);
const yqArNow = () => { const L = yqArs(); return L.includes(P.yqAr) ? P.yqAr : L[0] || 'fire'; };
exArrows = function () { return yqArN('fire'); };
exArrowOn = function () { return !!(S && P && isBow() && yqArs().length); };
{ const T0 = exArrowTake; exArrowTake = function () { if (!yqFree('fire')) T0(); }; }
function yqArTake(k) {
  if (k === 'fire') return exArrowTake();
  const N = P.yqArN || (P.yqArN = {}); if (!(N[k] > 0)) { takeItems(YQ_AR[k][1], 1); N[k] = YQ.arrows; }
  if (!--N[k]) delete N[k]; if (!Object.keys(N).length) delete P.yqArN;
}
exArrowUse = function () {
  if (!isBow()) return log('要拿著弓弩才射得了元素箭。');
  if (!yqArs().length) return log('沒有油罐、冰魄或雷符：箭頭沒東西可蘸。');
  const k = yqArNow(), n = YQ_AR[k][0], e = nearestFoe();
  const go = (x, y, t) => yqShot(() => {
    yqArTake(k); exFx(x, y, 'fly', EX_COL[k]);
    if (t) hitOn(t, { mult: 1, label: n }); else log(`${n}${k === 'fire' ? '釘進地裡，燒了起來' : k === 'ice' ? '落下去，結出一片冰' : '落進水裡，一陣白光'}。`);
    if (!t || !t.dead) elHit(x, y, k, { by: P, skipP: 1 });
    P.next = 1; passTime(2, { w: actW('attack') });
  });
  if (e) { UI.bump(P, Math.sign(e.x - P.x), Math.sign(e.y - P.y)); return void go(e.x, e.y, e); }
  const R = BOW_RANGE + (yqSt() === 'lb' ? YQ.far : 0);
  exPick(n, '射', R, (d) => {
    const { cells, wall } = exRay(d, R), c = k === 'fire' ? exFireLand(cells) : cells.find(c => c.e || exReact(k, c.k));
    UI.bump(P, d[0], d[1]);
    if (!cells.length) return log(`射不過去：面前是${wall || '牆'}。`, 'bad');
    if (!c) return log(`往那邊 ${R} 格內沒有${EX_MISS[k]}。`);
    go(c.x, c.y, c.e);
  });
};
exArrowView = function () {
  if (!exArrowOn()) return null;
  const k = yqArNow(), [n, id, t] = YQ_AR[k], free = yqFree(k), L = yqArs();
  return { url: itemIconURL(id), name: n, n: free ? '' : yqArN(k), on: !!EX_PICK && EX_PICK.n === n, tip: `<b>${n}</b>　<small>${free ? '火紋獵弓：不耗油罐' : `還能射 ${yqArN(k)} 枝`}</small>\n${t}\n<small>${ITEMS[id].n}一份蘸 ${YQ.arrows} 枝；沒有敵人時選方向射。${L.length > 1 ? '按 O 換成' + YQ_AR[L[(L.indexOf(k) + 1) % L.length]][0] + '。' : ''}</small>` };
};
function yqArSwap() { const L = yqArs(); if (!isBow() || L.length < 2) return; P.yqAr = L[(L.indexOf(yqArNow()) + 1) % L.length]; log(`換成${YQ_AR[P.yqAr][0]}。`); UI.refresh(); }
{ const RB0 = renderSkillBar; renderSkillBar = function () {
  RB0.apply(this, arguments); if (!S) return; const el = $('skills'), old = el.querySelector('.sk[data-i="yqa"]'); if (old) old.remove();
  if (!exArrowOn() || yqArs().length < 2) return; const L = yqArs(), k = L[(L.indexOf(yqArNow()) + 1) % L.length];
  el.insertAdjacentHTML('beforeend', cellHTML({ url: itemIconURL(YQ_AR[k][1]), name: '換箭', tip: '' }, 'O', 'yqa')); shPlace();
}; }
{ const TF0 = tipFor; tipFor = function (i) { return i === 'yqa' ? '<b>換箭</b>\n換一種元素箭，不花時間。' : TF0(i); }; }
$('skills').addEventListener('click', (ev) => { const b = ev.target.closest('.sk[data-i="yqa"]'); if (!b) return; ev.stopImmediatePropagation(); b.blur(); yqArSwap(); }, true);
addEventListener('keydown', (ev) => { if (ev.code !== 'KeyO' || ev.repeat || ev.ctrlKey || ev.metaKey || ev.altKey || PANEL || HEAD || AIM || PICKDIR || EX_PICK || /INPUT|TEXTAREA/.test((ev.target || {}).tagName || '')) return; if (exArrowOn() && yqArs().length > 1) { ev.preventDefault(); yqArSwap(); } });
