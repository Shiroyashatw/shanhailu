'use strict';
/* V2-8X 後期裝備（說明 docs/specs/batch48/b48_8X.md）。圖示在 art_gear2.js。
 * 一、XX_CRAFT：六個外區各兩件兵器、一件護具，走 craft.js 的打造；圖樣在當地的匠人那裡買（說話的「打造」、有砧的店撞砧）。
 * 二、XX_LEG：九件傳奇，底子就是傳奇級，效果是 I.uniq（affix.js uniqOf）。首領倒下掉、連環懸賞了結給、連環委託走完給。
 * 三、詞綴三類：元素、照明、坐騎。四、四組兩件套。
 * 特性、套裝、詞綴都是同一種「鍵＋數字」（XX_T），xxSum(鍵) 一次加完，下面各個包一層的函式只問它。
 * 存檔：沒有新欄位（物品、P.learned、詞綴都是現成的格子）；怪身上的 xxF＝挨過第一下。 */

/* ---------- 鍵 ---------- */
const XX_T = {
  ef: '打中有 {v}% 灼燒', ei: '打中有 {v}% 讓敵人發冷', et: '打中有 {v}% 讓敵人發麻', bl: '打中有 {v}% 流血',
  rc: '抗寒 {v}%', rf: '抗火 {v}%', rt: '絕緣 {v}%', dry: '下雨淋不濕',
  li: '夜裡、地城多看 {v} 格', fg: '霧裡多看 {v} 格', acc: '命中 +{v}%', dod: '閃避 +{v}%', cr: '會心 +{v}%', spd: '腳程 +{v}%',
  nt: '夜裡傷害 +{v}%', wt: '在水邊傷害 +{v}%', gd: '防禦時再少挨 {v}%', ms: '騎著時快 {v}%', mf: '騎著被打，少摔 {v}%', mc: '騎著時負重 +{v}'
};
const xxTxt = (o) => Object.keys(o).map(k => XX_T[k].replace('{v}', o[k])).join('、');

/* ---------- 一、十八件：[id, 名, 部位, 數值, 價, 重, 主性, 料, 特性, 描述] ---------- */
const XX_D = (a, b, wtype, two) => Object.assign({ slot: 'main', t: 'weapon', dmg: [a, b], wtype }, two && { two: 1 });
const XX_A = (slot, armor, ac) => Object.assign({ slot, t: 'armor', armor }, ac === 'shield' ? { shield: true } : { ac });
const XX_CRAFT = {
  bs: ['北山', [
    ['xx_heidao', '黑石刀', XX_D(8, 11, 'dao'), 82, 5, 'jian', { pig_iron: 2, hyn_stone: 2 }, { ei: 12 }, '寒淵黑石磨粉摻進鐵裡，打出來的刀摸著就涼。'],
    ['xx_binfu', '冰髓斧', XX_D(7, 10, 'fu'), 92, 6, 'jian', { pig_iron: 3, hyn_stone: 1, bsx_sui: 1 }, { ei: 15 }, '斧眼裡嵌著一截冰髓，砍下去帶一口白氣。'],
    ['xx_langchang', '雪狼大氅', XX_A('chest', 10, 'light'), 80, 5, 'ren', { pig_iron: 1, dh_pelt: 3 }, { rc: 40 }, '三張雪狼皮拼成的大氅，毛朝裡，鐵扣子。北山人穿它守夜。']]],
  ds: ['東山', [
    ['xx_zhugong', '箭竹弓', XX_D(9, 13, 'gong', 1), 78, 2, 'ren', { pig_iron: 1, ds_bamboo: 4, fsg_silk: 2, fsg_twig: 1 }, { acc: 5 }, '箭竹片疊成弓胎，生絲纏背，弓梢削自神木落枝。'],
    ['xx_linqiang', '青鱗槍', XX_D(8, 12, 'qiang'), 92, 4, 'jian', { pig_iron: 2, zd_lin: 2, fsg_twig: 1 }, { et: 12 }, '槍頭鑲著青龍鱗甲片，雷雨天會細細地響。'],
    ['xx_linjia', '青鱗絲甲', XX_A('chest', 11, 'medium'), 98, 6, 'jian', { pig_iron: 2, zd_lin: 2, fsg_silk: 1 }, { rt: 30 }, '鱗片用生絲一片片綴起來，絲不走雷。']]],
  nb: ['南山北', [
    ['xx_tongdao', '赤銅刀', XX_D(7, 12, 'dao'), 96, 5, 'jian', { pig_iron: 1, yzu_ingot: 2 }, { ef: 15 }, '赤銅坊的刀，淬火只淬一半，刀口總留著一點紅。'],
    ['xx_yaofu', '曜石大斧', XX_D(11, 16, 'fu', 1), 106, 8, 'feng', { pig_iron: 2, yzu_obsid: 3 }, { bl: 18 }, '斧刃是一排火山玻璃，鈍了敲掉一片，底下又是新的。'],
    ['xx_huanjia', '火浣甲', XX_A('chest', 10, 'light'), 90, 5, 'ren', { pig_iron: 1, yzu_cloth: 1, gy2_horn: 2 }, { rf: 40 }, '火浣布做面，牛角片做裡。髒了丟進火裡燒，拿出來還是白的。']]],
  nn: ['南山南', [
    ['xx_xiangchui', '響銅鎚', XX_D(7, 10, 'fu'), 76, 6, 'chen', { pig_iron: 2, zy_copper: 3 }, { et: 15 }, '鎚頭是空心的，敲下去嗡的一聲，挨的人跟著抖。'],
    ['xx_chaocha', '分潮叉', XX_D(8, 12, 'qiang'), 68, 4, 'chen', { pig_iron: 2, zy_copper: 2, zy_salt: 1 }, { wt: 15 }, '招搖漁家的叉子加了銅倒鉤，用粗鹽擦過，不怕海水。'],
    ['xx_guidun', '旋龜盾', XX_A('off', 9, 'shield'), 84, 6, 'jian', { pig_iron: 2, zy_shell: 1 }, { gd: 15 }, '一整塊旋龜背甲，刀砍上去會順著紋路滑開。']]],
  kl: ['崑崙', [
    ['xx_wudao', '霧晶刀', XX_D(8, 11, 'dao'), 80, 5, 'feng', { pig_iron: 2, kl_mistgem: 2, kl_jadebit: 1 }, { li: 1 }, '刀脊嵌著兩顆霧晶，天越黑越亮。'],
    ['xx_yugong', '黑羽弓', XX_D(9, 13, 'gong', 1), 82, 2, 'feng', { pig_iron: 1, sw3_feather: 4, kl_jadebit: 2 }, { nt: 10 }, '弓背貼滿三危的黑羽，夜裡拉開，一點影子都沒有。'],
    ['xx_baodou', '雪豹兜', XX_A('head', 6, 'light'), 72, 2, 'ren', { pig_iron: 1, sw3_pelt: 1, sw3_feather: 2 }, { fg: 3 }, '雪豹皮縫的兜帽，帽沿的黑羽擋得住霧水，眼前清爽。']]],
  hw: ['海外', [
    ['xx_jinu', '機括弩', XX_D(8, 11, 'gong'), 74, 3, 'ren', { pig_iron: 2, qg_gear: 3, qg_spring: 3 }, { acc: 6 }, '奇肱人的單手弩，發條上弦，扣下去穩得很。'],
    ['xx_lunfu', '鋸輪斧', XX_D(11, 16, 'fu', 1), 64, 8, 'jian', { pig_iron: 3, qg_gear: 4, hs2_rope: 1 }, { cr: 5 }, '斧背上一排齒輪，揮起來會自己轉，專找縫。'],
    ['xx_guiyi', '三足龜衣', XX_A('chest', 17, 'heavy'), 120, 10, 'jian', { pig_iron: 2, ss3_shell: 1, ss3_glue: 1 }, { dry: 1 }, '龜甲片用骨膠黏成一件，滴水不進，浪打上來就滑下去。']]]
};
/* ---------- 二、九件傳奇：[id, 名, 部位, 價, 重, 效果代號, 效果, 描述, 帶的鍵] ---------- */
const XX_N = { drop: .25, big: .5, chain: .3, wt: 1.25, nt: 1.2, low: .3, lowM: 1.35, off: 1.6, offT: 5, qi: 4, near: 2 };
const XX_LEG = [
  ['xx_l_shuang', '霜痕刀', XX_D(8, 11, 'dao'), 90, 5, 'xx_first', '每個敵人挨你的第一下必中，還會發冷變慢', '凍將腰上的刀，鞘裡的霜三百年沒化過。'],
  ['xx_l_cha', '鎮濤叉', XX_D(8, 12, 'qiang'), 90, 4, 'xx_water', '離水兩格以內，出手傷害 +25%', '大鯢肚子裡的一柄古叉，插進水裡，浪就平了。'],
  ['xx_l_dun', '旋龜王盾', XX_A('off', 9, 'shield'), 90, 7, 'xx_back', '持盾防禦時挨近身的打，挨多少彈回去多少', '旋龜王背上最厚的那一塊，紋路一圈套一圈。'],
  ['xx_l_mu', '九目盔', XX_A('head', 6, 'medium'), 90, 3, 'xx_eyes', '夜裡、地城多看 2 格，霧裡多看 6 格', '照開明獸的樣子打的盔，額上九隻眼，隻隻都是睜著的。', { li: 2, fg: 6 }],
  ['xx_l_shou', '千機手', XX_A('gloves', 5, 'medium'), 90, 2, 'xx_third', '每打中第三下，必定會心', '第一個換的人留下的一雙手套，十根指頭自己會動。'],
  ['xx_l_xue', '鴟羽靴', XX_A('boots', 5, 'light'), 90, 1, 'xx_ride', '騎著不會被打下來；下馬後的第一下傷害 +60%', '三身鴟王的羽毛鋪底，踩著馬鐙也像踩著風。'],
  ['xx_l_pei', '子夜佩', { slot: 'amulet', t: 'valuable', gift: 8 }, 60, 0, 'xx_night', '夜裡出手傷害 +20%', '子神裂口裡撿到的黑玉佩，天一黑就發燙。'],
  ['xx_l_huan', '回氣環', { slot: 'ring', t: 'valuable', gift: 8 }, 60, 0, 'xx_kill', '打倒敵人回 4 點氣，沒有氣的回 4 生命', '連環懸賞的謝禮，環裡刻著一行小字：還有下一個。'],
  ['xx_l_dai', '一諾帶', { slot: 'belt', t: 'gear', cap: 10 }, 60, 1, 'xx_low', '生命三成以下時，出手傷害 +35%', '託你辦事的人送的腰帶。答應過的事都打成了結。']
];
// 哪個首領掉哪一件：[傳奇, 機會]；只倒一次的一定給
const XX_DROP = { bsx_dongjiang: ['xx_l_shuang'], dsx_ni: ['xx_l_cha'], nsb_turtle: ['xx_l_dun'], nsb_turtle_t: ['xx_l_dun'], klx_kaiming: ['xx_l_mu'], klx_chiwang: ['xx_l_xue'], hwx_first: ['xx_l_shou', 1], bsx_zishen: ['xx_l_pei', 1] };

/* ---------- 登記 ---------- */
// BASES：店家照兵甲收（trade.js）、不進隨機掉落（noLoot）；SHL_DATA.ITEMS 的 grade：底子就是傳奇（items.js baseGrade）
function xxItem(id, n, f, v, w, desc, more) {
  ITEMS[id] = Object.assign({ n, v, w, ic: id, desc }, f, more);
  SHL_DATA.BASES[id] = Object.assign({ name: n, slot: f.slot, g: n[n.length - 1], ic: id, wt: w, val: v, noLoot: true, plain: true, desc }, f.dmg && { dmg: f.dmg, wtype: f.wtype }, f.armor && { armor: f.armor, ac: f.ac }, f.two && { two: true });
}
// 當地的料：[性, 點]。全列進 auxMats：別張圖樣不會自動吃掉它們，也不算「礦料幾件」
const XX_MAT = {
  hyn_stone: [['jian', 2], ['feng', 1]], bsx_sui: [['jian', 2], ['ling', 1]], dh_pelt: [['ren', 2]], ds_bamboo: [['ren', 1]], fsg_silk: [['ren', 2]], fsg_twig: [['ren', 1], ['ling', 1]], zd_lin: [['jian', 3]],
  yzu_ingot: [['jian', 3], ['ren', 1]], yzu_obsid: [['feng', 3]], yzu_cloth: [['ren', 4]], gy2_horn: [['ren', 1], ['jian', 1]], zy_copper: [['chen', 2], ['jian', 1]], zy_shell: [['jian', 5]], zy_salt: [['chen', 1]],
  kl_mistgem: [['feng', 3], ['ling', 1]], kl_jadebit: [['feng', 1], ['ling', 1]], sw3_pelt: [['ren', 4]], sw3_feather: [['feng', 1], ['ren', 1]], qg_gear: [['jian', 1]], qg_spring: [['ren', 1]], hs2_rope: [['ren', 1]], ss3_shell: [['jian', 5]], ss3_glue: [['jian', 1], ['ren', 1]]
};
// 每區的匠人：place＝在哪家店借爐；b＝那間屋子（撞砧用，沒有屋子的只能用說的）
const XX_SMITH = {
  zb_armor: { r: 'bs', who: 'zb_smith', n: '甲坊的鐵砧', b: 'zb_b_smith' }, zd_jun: { r: 'ds', who: 'zd_quarter', n: '軍需處的修械台' }, yzu_forge: { r: 'nb', who: 'yzu_jiaomei', n: '赤銅坊的鐵砧', b: 'yzu_forge' },
  xd_s_tong: { r: 'nn', who: 'xd_tong', n: '叮噹銅鋪的鐵砧', b: 'xd_b_tong' }, kl_smith: { r: 'kl', who: 'kl_smith', n: '鐵匠棚的鐵砧' }, qg_work: { r: 'hw', who: 'qg_shuang', n: '奇肱工坊的工作台', b: 'qg_work' }
};
const XX_COST = [30, 40, 40];   // 圖樣價：兩件兵器、一件護具
Object.assign(CK.duan.mats, XX_MAT); CK.duan.auxMats.push(...Object.keys(XX_MAT));
for (const [pl, D] of Object.entries(XX_SMITH)) {
  PLACE_ST.duan[pl] = 'forge';
  XX_CRAFT[D.r][1].forEach(([id, n, f, v, w, main, mats, xx, desc], i) => {
    xxItem(id, n, f, v, w, desc, { xx, tr: xxTxt(xx) });
    const { pig_iron, ...items } = mats;
    CK.duan.recipes.push({ id: 'p_' + id, grade: 'liang', name: n, g: n[n.length - 1], main, min: 3, minCount: pig_iron, items, lead: null, method: null, mats: { pig_iron }, use: {}, src: { learn: true, teach: { at: [pl], cost: XX_COST[i] }, at: pl }, outItem: id, ic: id,
      eff: `${fxText(id).replace(/ · /g, '・')}・${xxTxt(xx)}` });
  });
}
for (const [id, n, f, v, w, uniq, t, desc, xx] of XX_LEG) {
  xxItem(id, n, f, v, w, desc, Object.assign({ uniq }, xx && { xx }));
  SHL_DATA.ITEMS[id] = { name: n, g: n[n.length - 1], wt: w, type: 'gear', grade: 'legend', desc }; SHL_DATA.UNIQUES[uniq] = t;
}
// 生鐵當地就買得到
for (const sh of ['zb_armor', 'zd_jun', 'yzu_forge', 'xd_s_tong', 'kl_smith', 'qg_parts']) SHOPS[sh].stock.push(['pig_iron', 6, 5]);

/* ---------- 匠人那裡：爐、學圖樣、入口 ---------- */
{ const C0 = craftStation; craftStation = function (c) {
  const D = c.sk === 'duan' && (XX_SMITH[c.place] || XX_SMITH[xxPlace(c.place)]);   // 提示列（hint.js）給的是屋子的代號
  if (!D) return C0(c);
  const e = S.ents.find(x => x.def === D.who), ok = e && !e.dead && !(e.ko > S.t) && e.st === 'n' && mdist(e, P) <= 10;
  const st = Object.assign({}, CK.duan.stations.find(s => s.id === 'forge'), { name: D.n, why: ok ? '' : `${DEF[D.who].n}不在，借不了` }); guildStation(c, st); return st;
}; }
// 只在當地學，不用入洪爐會；當地也只教當地的
{ const T0 = craftTeachable; craftTeachable = function (c) { return c.sk === 'duan' && XX_SMITH[c.place] ? craftRecipes('duan').filter(R => R.src.at === c.place && !craftKnown('duan', R)) : T0(c); }; }
const xxPlace = (b) => Object.keys(XX_SMITH).find(p => XX_SMITH[p].b === b);
{ const K0 = craftSkAt; craftSkAt = function (x, y, o) { const z = ZN[K(x, y)]; return o === O.ANVIL && z >= 0 && BLD[z] && xxPlace(BLD[z].id) ? 'duan' : K0(x, y, o); }; }
{ const P0 = craftPanel; craftPanel = function (sk, place) { return P0(sk, sk === 'duan' && xxPlace(place) || place); }; }
HB.xx_forge = ['hammer', '打造'];
WK_TALK.push((e) => { const p = Object.keys(XX_SMITH).find(k => XX_SMITH[k].who === e.def); return p ? [{ act: 'xx_forge', label: '打造', extra: XX_CRAFT[XX_SMITH[p].r][0] + '的圖樣' }] : []; });
WK_ON.xx_forge = function (e) { headClose(); craftPanel('duan', Object.keys(XX_SMITH).find(k => XX_SMITH[k].who === e.def)); };

/* ---------- 三、詞綴：[鍵, 一級, 二級（稀有以上）, 類, 哪些部位] ---------- */
const XX_AF = [
  ['ef', [5, 9], [10, 15], 'xxe', ['main', 'gloves', 'ring']], ['ei', [5, 9], [10, 15], 'xxe', ['main', 'gloves', 'ring']], ['et', [4, 7], [8, 12], 'xxe', ['main', 'gloves', 'ring']],
  ['li', [1, 1], [2, 2], 'xxl', ['head', 'amulet', 'belt']], ['fg', [1, 2], [3, 4], 'xxl', ['head', 'amulet', 'belt']],
  ['ms', [3, 6], [7, 12], 'xxm', ['boots', 'belt', 'gloves']], ['mf', [4, 7], [8, 12], 'xxm', ['boots', 'belt', 'gloves']], ['mc', [2, 4], [5, 8], 'xxm', ['boots', 'belt', 'gloves']]
];
for (const [k, a, b, cl, sl] of XX_AF) [a, b].forEach((r, i) => { AFX['xx_' + k + (i + 1)] = { t: XX_T[k], r, cl, ok: (I, q) => sl.includes(I.slot) && (!i || q === 'rare' || q === 'legend') }; });

/* ---------- 四、套裝：[名, 兵器, 護具, 兩件齊了的鍵] ---------- */
const XX_SET = [
  ['雪原', 'xx_heidao', 'xx_langchang', { rc: 20, ei: 8 }], ['青鱗', 'xx_linqiang', 'xx_linjia', { acc: 5, dod: 3 }],
  ['赤焰', 'xx_tongdao', 'xx_huanjia', { rf: 15, ef: 8 }], ['渡海', 'xx_jinu', 'xx_guiyi', { spd: 4, cr: 3 }]
];
const xxWorn = (id) => !!P && EQ_SLOTS.some(s => P.eq[s] === id);
const xxSetN = (T) => xxWorn(T[1]) + xxWorn(T[2]);
function xxSum(k) {
  if (!P || !P.eq) return 0; let v = affixSum('xx_' + k + 1) + affixSum('xx_' + k + 2);
  for (const s of EQ_SLOTS) { const x = P.eq[s] && ITEMS[P.eq[s]].xx; if (x && x[k]) v += x[k]; }
  for (const T of XX_SET) if (T[3][k] && xxSetN(T) === 2) v += T[3][k];
  return v;
}
{ const T0 = afTip; afTip = function (it) {
  const I = ITEMS[it.id], T = XX_SET.find(t => t[1] === it.id || t[2] === it.id), n = T && xxSetN(T);
  return (I && I.tr ? `\n<span class="afl">${I.tr}</span>` : '') + T0(it) + (T ? `\n<span class="${n === 2 ? 'afx' : 'aft'}">套裝・${T[0]} ${n}/2（${ITEMS[T[1]].n}、${ITEMS[T[2]].n}）：${xxTxt(T[3])}</span>` : '');
}; }
{ const R0 = chRepHTML; chRepHTML = function () {
  return R0() + XX_SET.map(T => { const n = xxSetN(T); return n ? `<span class="rchip"${chTip(`<b>套裝・${T[0]} ${n}/2</b>\n${ITEMS[T[1]].n}、${ITEMS[T[2]].n}\n兩件都穿：${xxTxt(T[3])}`)}><img src="${itemIconURL(T[1])}" alt=""><span>${T[0]}</span><b style="color:${n === 2 ? 'var(--good)' : '#9bb0ab'}">${n}/2</b></span>` : ''; }).join('');
}; }

/* ---------- 效果接到各處 ---------- */
{ const F0 = xnRes; xnRes = function (el) { return Math.min(XN.CAP / 100, F0(el) + xxSum({ fire: 'rf', ice: 'rc', thunder: 'rt' }[el]) / 100); }; }
{ const F0 = elOn; elOn = function (e, st, by, o) { return e === P && P && st === 'wet' && o && o.rain && xxSum('dry') ? '' : F0.apply(this, arguments); }; }
{ const F0 = lightVal; lightVal = function () { const v = F0(), a = P && (!outdoors() || isNight()) ? xxSum('li') : 0; return a ? Math.max(v, Math.min(DLT.max, v + a)) : v; }; }
{ const F0 = xeSight; xeSight = function () { return F0() + xxSum('fg'); }; }
{ const F0 = hitChance; hitChance = function () { return Math.min(.98, F0() + xxSum('acc') / 100); }; }
{ const F0 = dodgeChance; dodgeChance = function () { return F0() + xxSum('dod') / 100; }; }
{ const F0 = loadMult; loadMult = function (t) { return F0(t) * (1 + xxSum('spd') / 100); }; }
{ const F0 = hurtMult; hurtMult = function () { return F0.apply(this, arguments) * (P.defend ? 1 - xxSum('gd') / 100 : 1); }; }
{ const F0 = mtStat; mtStat = function (n) {
  const v = F0(n); if (n === 'spd') return v * (1 + xxSum('ms') / 100); if (n === 'cap') return v + xxSum('mc');
  return n === 'fall' && v ? (uniqueOn('xx_ride') ? 0 : Math.max(0, v - xxSum('mf') / 100)) : v;
}; }
let XX_HIT = 0, XX_OFF = -99;   // 千機手數到第幾下；上次下馬的時刻。讀檔重算，不存
{ const F0 = mountOff; mountOff = function () { const r = F0.apply(this, arguments); if (r) XX_OFF = S.t; return r; }; }
function xxNearWater() { const r = XX_N.near; for (let y = P.y - r; y <= P.y + r; y++) for (let x = P.x - r; x <= P.x + r; x++) if (inb(x, y) && elWater(K(x, y))) return true; return false; }
{ const F0 = strike; strike = function (e, o) {
  if (o.elDmg) return F0(e, o);   // 火燒、雷打的不是你出手
  const first = !e.xxF && uniqueOn('xx_first'), third = uniqueOn('xx_third') && XX_HIT >= 2, off = uniqueOn('xx_ride') && S.t - XX_OFF >= 0 && S.t - XX_OFF <= XX_N.offT, wt = xxSum('wt'), ww = uniqueOn('xx_water');
  let m = 1 + (isNight() ? xxSum('nt') / 100 : 0);
  if ((wt || ww) && xxNearWater()) m *= (1 + wt / 100) * (ww ? XX_N.wt : 1);
  if (isNight() && uniqueOn('xx_night')) m *= XX_N.nt;
  if (P.hp <= maxHp() * XX_N.low && uniqueOn('xx_low')) m *= XX_N.lowM;
  if (off) m *= XX_N.off;
  const d = F0(e, Object.assign({}, o, { mult: o.mult * m, crit: (o.crit || 0) + xxSum('cr') / 100 }, first && { sure: true }, third && { must: 1 }));
  if (!(d > 0)) return d;
  if (off) XX_OFF = -99; XX_HIT = third ? 0 : XX_HIT + 1;
  if (first) e.xxF = 1;
  if (e.dead || e.hp <= 0) return d;
  const put = (st) => { if (elOn(e, st, P) === 'chill') UI.float(e.x, e.y, '發冷', '#bfe6ff'); };
  if (first) put('chill');
  for (const [k, st] of [['ef', 'burn'], ['ei', 'chill'], ['et', 'shock']]) if (!e.dead && rnd() * 100 < xxSum(k)) put(st);
  if (!e.dead && e.hp > 0 && rnd() * 100 < xxSum('bl')) { e.bleed = Math.max(e.bleed || 0, 3); log(`${eName(e)}被劃開一道口子，開始流血。`, 'good'); }
  return d;
}; }
// 旋龜王盾：擋下還是挨到的那幾點，近身的原樣吃回去
{ const F0 = foeAct; foeAct = function (e) {
  const hp0 = P.hp, r = F0.apply(this, arguments), d = Math.round(hp0 - P.hp);
  if (r && d > 0 && !S.over && P.defend && hasShield() && !e.dead && mdist(e, P) === 1 && uniqueOn('xx_back')) { e.hp -= d; UI.float(e.x, e.y, '-' + d, '#9fc3e8'); log(`旋龜王盾把這一下彈了回去，${eName(e)}受到 ${d} 點傷害。`, 'good'); if (e.hp <= 0) foeDown(e); }
  return r;
}; }
KILL_HOOKS.push((e) => {
  if (e.k === 'mon' && uniqueOn('xx_kill') && P.hp > 0) { const q = addQi(XX_N.qi); if (q) UI.float(P.x, P.y, `氣 +${Math.round(q)}`, '#9fd3f0'); else if (!qiOn()) { const h = Math.min(XX_N.qi, maxHp() - P.hp); if (h > 0) { P.hp += h; UI.float(P.x, P.y, '+' + Math.round(h), '#8fd07f'); } } }
  const D = XX_DROP[e.mon]; if (D && rnd() < (D[1] || XX_N.drop)) (e.inv || (e.inv = [])).push(eqRoll({ id: D[0], n: 1 }));
});
// 連環懸賞全數了結、連環委託走到底
function xxGive(id, why) { addItem(id, 1, 0, undefined, 0, ixOf(eqRoll({ id, n: 1 }))); log(`${why}，另送你一件「${ITEMS[id].n}」。`, 'good'); }
{ const F0 = btClaim; btClaim = function (b) { const g = b.big && S.btx && S.btx.big, r = F0.apply(this, arguments); if (g && !S.btx.big && g.done.length >= g.ids.length && rnd() < XX_N.big) xxGive('xx_l_huan', '貼榜的人湊了謝禮'); return r; }; }
{ const F0 = xqbDone; xqbDone = function (q) {
  const b = xqbBid(q), X = b && q.ch !== undefined && xqbCh(b), end = X && X.i === q.ch && X.st === q.st && q.st >= 3, r = F0.apply(this, arguments);
  if (end && rnd() < XX_N.chain) xxGive('xx_l_dai', '託你的人過意不去'); return r;
}; }
