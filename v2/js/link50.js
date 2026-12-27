'use strict';
/* V2-B8 內容接線（說明 docs/specs/batch50/b50_B8.md；前綴 vh／VH_）
 * 一、外區的探查：VH_SPOTS，按 E 的流程照 jianwen.js，這裡只管「哪裡有、找到什麼」
 * 二、官道的溪石斑、溪蝦；魚譜沒釣到的那格寫哪裡釣（VH_FISH，fishbook.js 讀）
 * 三、首領掉的料：白狐裘、子骨護符、鱗片手甲、鴟王翎做破甲箭、畢方羽畫火符；雪膽、瘴夜蘭當藥料
 * 四、古方殘頁三張「研讀」出一張古方；竹箭射得出去；山君獠牙嚇狼；戴斗笠的人講鴉衛與鴉首；黑水渡直達三身國
 * 存檔：S.jw.vh[地點]＝哪天翻的（用到才建）；學會的古方記在 P.learned。沒有新物件。 */

/* ---------- 一、探查 ---------- */
// 圖: { 地點: [句子, { 物品: 件數 }, 銀兩, 見聞] }；每處 VH_N.gap 天一次，見聞只在還沒記過時給
const VH_N = { gap: 7, page: 3, wing: 20, bow: 1.1, legFare: 1, legTime: .7 };
const VH_SPOTS = {
  xibei: {
    遠征軍舊營: ['舊營柱的洞裡塞著一只鏽鐵罐。', { ore_fe: 1 }, 5, 'c_zz_camp'],
    北坡劫道口: ['石堆底下壓著一包沒來得及分的貨。', { herb_zx: 1 }, 6, 'c_sfl_qq3'],
    乾田: ['乾裂的田縫裡還留著幾串沒收的麥。', { xsb_mai: 2 }, 2],
    枯柳村: ['枯柳的樹洞裡藏著幾味曬乾的草藥。', { herb_zx: 2 }, 0]
  },
  zhangze: {
    瘴澤: ['爛木頭底下長著一叢沒人摘的艾。', { zhang_ai: 2 }, 3],
    殃宅外亂葬崗: ['碎碑縫裡積著骨灰，旁邊掉了幾個錢。', { bone_dust: 1 }, 4, 'c_sfl_yzh'],
    瘴澤毒沼: ['枯樹上纏著一截帶刺的老藤。', { vine_du: 1 }, 0, 'c_sfl_gc'],
    瘴澤渡: ['破船板底下有人忘了一只錢袋。', { zhang_ai: 1 }, 7]
  },
  zhenxi: {
    東郊雜居巷: ['拆了一半的土牆裡夾著幾枚舊錢。', { ore_fe: 1 }, 4, 'c_bh_review'],
    東口關: ['關牆腳的石縫裡長著一株甘草。', { herb_zx: 1 }, 3, 'c_warlord'],
    東郊亂石坡: ['亂石底下翻出幾塊鐵礦。', { ore_fe: 2 }, 0]
  },
  qingqiu: {
    狐火林: ['倒木底下壓著一把紅葉和一枚舊錢。', { qq2_leaf: 2 }, 3, 'c_nsa_tz'],
    九尾石: ['石頭後面積著前人供的果子和散錢。', { qq2_fruit: 2 }, 5, 'c_nsa_fox'],
    北口紅葉道: ['落葉堆裡露出一截白莖的草。', { nsa_baigao: 1 }, 2],
    英水: ['水邊的石頭翻開，底下卡著一根彩羽。', { qq2_feather: 1 }, 0]
  },
  kunlun: {
    西山深處: ['岩壁的裂口裡長著幾株清心葉。', { leaf_qx: 2 }, 0, 'c_kl_sanwei'],
    崑崙遺址: ['倒下的玉階邊撿到幾片碎玉。', { kl_jadebit: 1 }, 3, 'c_kl_ruin'],
    亡卒霧原: ['半埋的行囊裡還有幾兩軍餉。', {}, 9],
    '朝聖路・崑崙段': ['路旁石堆是朝聖的人疊的，縫裡塞著供錢。', { klx_pincao: 1 }, 4, 'c_klx_stele']
  },
  miaoqun: {
    廢廟群: ['塌了的供桌底下滾著幾枚香火錢。', { ds_herb: 2 }, 5, 'c_dsx_shier'],
    竹山村: ['砍剩的竹堆裡挑得出幾根好竹。', { ds_bamboo: 4 }, 2],
    護廟哨: ['哨棚後面的枯木上長著一片香蕈。', { dsx_xun: 2 }, 0, 'c_ds_fei'],
    東山祭品坊: ['柴堆縫裡掉了幾枝沒捆的香草。', { ds_herb: 2 }, 3]
  },
  danhu: {
    冰牆下: ['牆根的碎冰裡凍著一只舊兵的錢袋。', {}, 8, 'c_bsx_dbd'],
    冰湖漁場: ['冰洞邊的雪堆裡埋著沒帶走的漿果。', { bsx_mei: 2 }, 3],
    南口雪道: ['翻倒的雪橇底下長著一株冰蓮。', { dh_lian: 1 }, 0],
    凍魚醃場: ['醃缸後面的雪地裡冒出幾把野韭。', { bsx_jiucai: 2 }, 3, 'c_dh_zhuhuai']
  },
  heishui: {
    黑水灘: ['灘上的爛木樁底下爬滿了蛤。', { hs2_clam: 2 }, 3, 'c_hs2_ba'],
    黑水西渡: ['蘆葦根裡卡著一只漂來的小木匣。', {}, 8, 'c_hs2_city'],
    天星水路碼頭: ['破貨箱底下漏了幾件沒點到的貨。', { hwx_caltrop: 2 }, 4, 'c_sfl_hst']
  },
  yanzhou: {
    祝融山: ['燒過的石頭縫裡結著一層硫磺。', { yzu_sulfur: 2 }, 2, 'c_nsa_ld'],
    北口灰道: ['火山灰底下露出一節白骨和幾枚錢。', { yzu_bone: 1 }, 4],
    赤銅礦場: ['廢石堆裡還挑得出一塊好礦。', { yzu_ore: 1 }, 2, 'c_yzu_yanzhu'],
    岩漿河: ['河邊涼透的黑石裡嵌著一片曜石。', { yzu_obsid: 1 }, 0, 'c_yzu_gudiao']
  },
  fusang: {
    扶桑坡: ['草坡的枯樁邊長著兩株甘草。', { herb_zx: 2 }, 0, 'c_fsg_bibi'],
    扶桑神木: ['樹根的空洞裡落著幾片大葉子。', { fsg_leaf: 2 }, 3],
    盧其村: ['村外的廢屋灶台裡藏著一小包錢。', {}, 8],
    西口坡道: ['塌下來的土堆裡露出一串桑葚。', { dsx_shen: 2 }, 3, 'c_fsg_longzhi']
  },
  ganyuan: {
    崖上林地: ['倒木底下的白草沒人採過。', { nsa_baigao: 2 }, 0, 'c_gy2_quru'],
    射日崖: ['崖縫裡插著舊箭，箭桿還是好竹。', { gy2_bamboo: 2 }, 3, 'c_gy2_sheri'],
    西口崖道: ['落石堆裡有誰丟下的半截牛角。', { gy2_horn: 1 }, 3],
    浴日潭: ['潭邊的石頭曬得燙手，底下壓著幾枚錢。', { nsa_rzsun: 1 }, 4, 'c_gy2_jiao']
  },
  zhenbei: {
    冰牆中關: ['拆下的舊拒馬裡夾著一只錢袋。', {}, 8, 'c_bsx_ln0'],
    東烽燧: ['柴堆背風的一面長著幾株雪茸。', { bsx_rong: 1 }, 3],
    西烽燧: ['塌掉的磚灶裡有人藏過乾果。', { bsx_mei: 2 }, 3],
    牆根雪原: ['雪堆下的枯草裡藏著一株冰蓮。', { dh_lian: 1 }, 0, 'c_zb_yayu']
  },
  qigong: {
    奇肱島: ['灘上的礁石邊衝來一團海帶。', { hwx_kelp: 2 }, 3, 'c_qg_city'],
    飛車場: ['摔壞的飛車骨架裡還有能用的齒輪。', { qg_gear: 2 }, 0, 'c_qg_sky'],
    機關林: ['假樹的樹洞裡塞著幾顆橘子和一把錢。', { hwx_orange: 2 }, 4],
    奇肱南灘: ['退潮的石縫裡卡著一只小鐵盒。', { hwx_kelp: 1 }, 6]
  },
  zhaoyao: {
    迷穀林: ['繞了一圈，在空樹幹裡摸到一朵迷穀花。', { zy_migu: 1 }, 0, 'c_zy_migu'],
    望海石: ['大石背風的凹處有人留過錢。', {}, 8, 'c_zy_stone'],
    祝餘草坡: ['草根底下挖得到肥薑。', { nsb_jiang: 2 }, 2],
    南灘: ['翻開礁石，底下的蠔又大又滿。', { nsb_oyster: 2 }, 3, 'c_nsb_wb']
  },
  sanshen: {
    三身島: ['矮林的石堆裡結著一片鹽霜，壓著幾枚錢。', { hwx_bitter: 2 }, 5, 'c_ss3_fail'],
    工坊廢料場: ['廢料堆裡揀得出一塊打磨過的白石。', { ss3_stone: 1 }, 2, 'c_ss3_bone'],
    海外荒灘: ['破船的船艙裡剩一只錢匣。', {}, 9]
  },
  zhendong: {
    北坡茶林: ['老茶樹底下落著一把沒收走的嫩葉。', { zd_cha: 1 }, 3],
    無皋村: ['村外的舊井台縫裡卡著幾枚錢。', { dsx_jiao: 2 }, 4, 'c_zd_village'],
    枯草坡: ['一整片枯草裡，只有這一叢還青著。', { herb_zx: 2 }, 0],
    青溪南岸: ['岸邊的石頭底下長著野茭。', { dsx_jiao: 2 }, 3, 'c_zd_yi']
  },
  hanyuan: {
    寒淵: ['黑水邊的石頭裂開，露出一塊寒石。', { hyn_stone: 1 }, 0, 'c_hyn_yuan'],
    寒淵冰原: ['凍硬的雪丘底下是一架棄了的雪橇。', { bsx_mei: 1 }, 6],
    冰窟口: ['洞口的冰柱後面藏著一株冰蓮。', { dh_lian: 1 }, 0, 'c_sfl_hyn']
  },
  zhennan: {
    紅土坡: ['紅土崩了一塊，露出一截舊錢串。', {}, 8, 'c_nsb_cu'],
    柢山: ['山腳的水窪退了，留下一尾魚。', { zn_fish: 1 }, 3, 'c_zn_changyou'],
    '東門外・成山村': ['村邊的廢棚後面長著幾根甘蔗。', { nsb_cane: 2 }, 3, 'c_zn_zhuque']
  },
  sanwei: {
    三危峰: ['岩洞裡的舊蜂巢還有一點蜜。', { sw3_honey: 1 }, 0, 'c_sw3_ao'],
    三危鴉樁: ['樁子底下的石堆裡有烏鴉叼來的亮東西。', {}, 9, 'c_sw3_crow'],
    雪茶坡: ['雪堆背後的茶叢漏採了幾片。', { sw3_tea: 1 }, 2],
    望霧崖: ['崖邊的石縫裡長著一把雪芽。', { klx_yaer: 2 }, 0, 'c_sw3_qing']
  }
};
// 鎮西能探查的地方只有兩處，城東的石坡補成一處地點（只是有了名字，地上的東西沒動）
MAPS.zhenxi.areas.push(['東郊亂石坡', 100, 60, 7, 6]);
// 站的地方：表裡那一筆（沒有回 null）；幾天沒翻了夠不夠
const vhSpot = () => { const a = jwArea(), M = VH_SPOTS[mapId()]; return (a && M && M[a[0]]) || null; };
const vhDone = () => { const d = (jwS().vh || {})[jwSpot()]; return d !== undefined && day() - d < VH_N.gap; };
// 找到了（jianwen.js 的 jwExplore 花過時間、擲中之後叫這支）
function vhFind(V, a) {
  const J = jwS(), got = Object.keys(V[1]).map(id => { addItem(id, V[1][id]); return `${ITEMS[id].n} ×${V[1][id]}`; });
  if (V[2]) { P.gold += V[2]; got.push(`銀 ${V[2]} 兩`); }
  (J.vh || (J.vh = {}))[jwSpot()] = day();
  log(`探查${a[0]}：${V[0]}得了${got.join('、')}。`, 'good'); UI.float(P.x, P.y, got.join('、'), '#ffe08a');
  if (V[3]) loreAdd(V[3], '探查');
  if (typeof sfx === 'function') sfx('up');
  UI.refresh();
}

/* ---------- 二、魚 ---------- */
// 官道的河裡也有：溪石斑清早黃昏咬、溪蝦夜裡咬
FISH_KINDS.xsb_shiban.ok = (c) => c.kind === 'creek' || (mapId() === 'guandao' && c.edge);
FISH_KINDS.xsb_xia.ok = (c) => c.kind === 'creek' || (mapId() === 'guandao' && c.night);
const VH_FISH = {
  fish_small: '哪裡的水都有・整天', river_fish: '灰窯、官道、青丘、甘淵的河，鎮西的冷水・整天', fish_carp: '灰窯、官道、青丘、甘淵的河，鎮西的冷水・清早、黃昏',
  fish_eel: '瘴澤、腐骨沼的沼水・夜裡或下雨', fish_silver: '鎮西一帶的冷水・秋冬', xsa_lifish: '瘴澤、腐骨沼的沼水・夜裡、清早、黃昏或起霧', xsb_sao: '官道的河・夜裡或下雨',
  xsb_ranyi: '鎮西一帶的冷水・清早、黃昏', xsb_shiban: '溪口的溪・整天；官道的河・清早、黃昏', xsb_xia: '溪口的溪・整天；官道的河・夜裡', fish_red: '哪裡的魚影都可能・打雷後或紅霧潮；釣魚熟練 75',
  dh_zun: '單狐冰湖、寒淵的冰洞・整天', dh_huang: '單狐冰湖、寒淵的冰洞・整天', dh_heluo: '單狐冰湖的冰洞・整天，很少見', bsx_hua: '單狐冰湖的冰洞・清早、黃昏多', bsx_xi: '單狐冰部那邊的冰洞・夜裡', bsx_yi: '寒淵冰下・整天',
  dsx_zhuxi: '東山廢廟群的溪・整天', dsx_zhen: '鎮東的青溪・整天', dsx_yong: '鎮東的青溪・清早、黃昏', dsx_zhubie: '鎮東的青溪・下雨，很少見',
  qq2_ru: '青丘的英水・整天', nsa_lu: '青丘的英水・夏天', nsa_riban: '甘淵的潭與溪・清早、黃昏', nsb_banyu: '招搖的海邊・白天', nsb_wenyao: '招搖的海邊・夜裡',
  hs2_inkfish: '黑水・整天', hwx_eel: '黑水・夜裡或下雨', hwx_puffer: '黑水・清早、黃昏', hwx_flyfish: '奇肱、三身的海邊・白天', hwx_squid: '奇肱、三身的海邊・夜裡',
  klx_wuzun: '三危的山溪・整天', klx_banyu: '三危的山溪・白天', klx_sao: '三危的山溪・夜裡或下雨'
};

/* ---------- 三、首領掉的料 ---------- */
// 打造：照 gear2.js 的寫法，圖樣在當地匠人那裡買；價值照「加工不白做」（tune_eco.js 載入得早，這裡自己算）
const vhVal = (mats, k) => { let c = 0; for (const id in mats) c += ecoMat(id) * mats[id]; return Math.ceil(c * k); };
Object.assign(CK.duan.mats, { nsa_fur: [['ren', 4]], bsx_zigu: [['ren', 2], ['jian', 2]], bs3_scale: [['jian', 5]] }); CK.duan.auxMats.push('nsa_fur', 'bsx_zigu', 'bs3_scale');
for (const [id, n, f, w, main, mats, xx, at, desc] of [
  ['vh_qiu', '白狐裘', XX_A('chest', 10, 'light'), 3, 'ren', { pig_iron: 1, nsa_fur: 1 }, { rc: 35, spd: 2 }, 'zb_armor', '整片白狐毛縫的冬衣，風雪天穿著也不重。'],
  ['vh_gufu', '子骨護符', { slot: 'amulet', t: 'valuable', gift: 8 }, 0, 'ren', { pig_iron: 1, bsx_zigu: 1 }, { dod: 3 }, 'zb_armor', '子神的骨片磨圓了穿繩。戴著它，腳下特別輕。'],
  ['vh_shoujia', '鱗片手甲', XX_A('gloves', 4, 'medium'), 2, 'jian', { pig_iron: 1, bs3_scale: 1 }, { gd: 8 }, 'kl_smith', '青綠鱗片釘成的手甲，舉起手來就是一面小盾。']
]) {
  xxItem(id, n, f, vhVal(mats, ECO_GEAR_MIN / .6), w, desc, { xx, tr: xxTxt(xx) });
  const { pig_iron, ...items } = mats;
  CK.duan.recipes.push({ id: 'p_' + id, grade: 'liang', name: n, g: n[n.length - 1], main, min: 3, minCount: pig_iron, items, lead: null, method: null, mats: { pig_iron }, use: {}, src: { learn: true, teach: { at: [at], cost: 40 }, at }, outItem: id, ic: id,
    eff: [fxText(id).replace(/ · /g, '・'), xxTxt(xx)].filter(Boolean).join('・') });
}
// 畢方羽：配黃紙畫火符（不用先學，料放對就會）
CK.fu.mats.yzu_feather = [['zhen', 5]];
CK.fu.recipes.push({ id: 'r_vh_bifang', grade: 'fan', name: '羽火符', g: '火', out: 'ex_fu_fire', spell: 'ex_fu_fire', n: 6, main: 'zhen', min: 4, subs: [], lead: ['mo', 'xuemo'], method: null, mats: { huangzhi: 2, yzu_feather: 1 }, items: { huangzhi: 2, yzu_feather: 1 }, use: {}, eff: '一爐 6 張・用畢方羽代替朱砂', src: { learn: true } });
// 雪膽、瘴夜蘭：清瘟散、祛瘴丸的代替料
Object.assign(CK.yao.mats, { yg_bing: [['liang', 3], ['huadu', 1]], yg_lan: [['tishen', 4], ['du', 2]] });
// 說明多一句用在哪（SHL_DATA.ITEMS 有同一句的一起換）
const vhDesc = (id, f) => { const t = f(ITEMS[id].desc || ''); ITEMS[id].desc = t; if (SHL_DATA.ITEMS[id]) SHL_DATA.ITEMS[id].desc = t; };
for (const [id, t] of Object.entries({
  klx_plume: `配兩根柴，做得出 ${VH_N.wing} 支破甲箭。`, nsa_fur: '鎮北甲坊會縫成冬衣。', bsx_zigu: '鎮北甲坊會磨成護符。', bs3_scale: '崑崙的鐵匠會釘成手甲。',
  yzu_feather: '配兩張黃紙畫得出火符。', yg_bing: '煉清瘟散可以代替薄荷。', yg_lan: '煉祛瘴丸可以代替清心葉。'
})) vhDesc(id, d => d + t);
vhDesc('bk_fang', () => '比手掌還長的獠牙，根上還帶著血。帶在身上，狼要走到平常一半的距離才會察覺你。');
for (const id of ['nsb_dscale', 'nsb_xiang']) vhDesc(id, d => '老人家說：' + d);

/* ---------- 四、古方、箭、獠牙 ---------- */
// 三張古方：數字照現在的後期打造重核（舊資料 8–13、甲 19 比傳奇還高）
xxItem('gu_huanshou', '環首刀', XX_D(8, 12, 'dao'), 70, 4, '刀柄尾巴一個鐵環，照殘頁上的老法子折打出來的。');
xxItem('gu_yulin', '魚鱗甲', XX_A('chest', 17, 'heavy'), vhVal({ ore_fe: 6 }, ECO_GEAR_MIN / .6), 10, '鐵片一片壓一片，密得插不進針。古時候的將軍穿這個。');
const VH_GU = { p_gu_huanshou: ['duan', 'gu_huanshou', '粗鐵四塊，到鐵砧打'], p_gu_yulin: ['duan', 'gu_yulin', '粗鐵六塊，到鐵砧打'], r_gu_hun: ['yao', 'r_gu_hun', '赤芝二、血苔二、獸丹一，加水文火煎'] };
ITEMS.r_gu_hun = { n: '還魂湯', t: 'potion', v: 30, w: 1, heal: 80, corrupt: -10, ic: 'r_gu_hun', desc: '古方。一碗下去，臉上又有了血色，侵蝕也退一些。' };
for (const id in VH_GU) {
  const [sk, out] = VH_GU[id], R = CK[sk].recipes.find(r => r.id === id); R.outItem = out; R.ic = out; R.eff = fxText(out).replace(/ · /g, '・');
  if (sk === 'yao') ITEMS[out].v = Math.ceil(vhVal(R.mats, ECO_CRAFT_MIN) / ecoQ(out));
}
vhDesc('gu_page', () => `湊齊 ${VH_N.page} 張研讀，拼得出一張古方。`);
const vhGuLeft = () => Object.keys(VH_GU).filter(id => !learned().includes(id));
function vhStudy() {
  const L = vhGuLeft(), n = countItem('gu_page');
  if (!L.length) { log('殘頁上的方子你都會了，剩下的可以賣掉。'); return false; }
  if (n < VH_N.page) { log(`殘頁還差 ${VH_N.page - n} 張，拼不出完整的方子。`, 'bad'); return false; }
  const id = pick(L), [sk, , how] = VH_GU[id]; takeItems('gu_page', VH_N.page); learned().push(id); gainProf(CK[sk].prof, CK[sk].N.xp.learn); passTime(60, { fat: 2 });
  const nm = CK[sk].recipes.find(r => r.id === id).name; log(`你把 ${VH_N.page} 張殘頁拼起來，讀懂了古方「${nm}」：${how}。`, 'good'); UI.float(P.x, P.y, `學會${nm}`, '#ffe08a'); return true;
}
function vhFletch() {
  if (countItem('wood') < 2) { log(needLine('做破甲箭', needItem('wood') + '・要兩根'), 'bad'); return false; }
  takeItems('klx_plume', 1); takeItems('wood', 2); addItem('gy2_pierce', VH_N.wing); passTime(20); log(`你把長翎劈成細條，黏在削好的箭桿上，做成 ${VH_N.wing} 支破甲箭。`, 'good'); return true;
}
{ const F0 = itemActs; itemActs = function (it) {
  const a = F0(it);
  if (it.id === 'gu_page' && vhGuLeft().length) a.unshift(['vh_study', '研讀']);
  if (it.id === 'klx_plume') a.unshift(['vh_fletch', '做破甲箭']);
  return a;
}; }
{ const F0 = invPanel; invPanel = function () { F0(); if (PANEL && PANEL.on) for (const [k, f] of [['vh_study', vhStudy], ['vh_fletch', vhFletch]]) PANEL.on[k] = function () { f(); if (this.selIdx() < 0) this.sel = null; UI.refresh(); }; }; }
// 竹箭：沒有更好的箭才用它
Object.assign(ITEMS.ds_arrow, { t: 'tool', v: 1, w: 0 });
vhDesc('ds_arrow', () => `竹山村削的竹箭，便宜。用弓射出去一支少一支，每箭傷害 +${Math.round((VH_N.bow - 1) * 100)}%。`);
{ const r = SHOPS.ds_bam.stock.find(s => s[0] === 'ds_arrow'); if (r) { r[1] = 20; r[2] = 2; } }
let VH_ARW = 0;
{ const F0 = playerShoot; playerShoot = function (e) {
  if (countItem('ds_arrow') && !['gy2_pierce', 'gy2_arrow', 's3_arrow'].some(i => countItem(i))) { takeItems('ds_arrow', 1); VH_ARW = 1; }
  try { return F0.apply(this, arguments); } finally { VH_ARW = 0; }
}; }
{ const F0 = hitOn; hitOn = function (e, o) { if (VH_ARW) { VH_ARW = 0; o = Object.assign({}, o, { mult: (o && o.mult || 1) * VH_N.bow }); } return F0(e, o); }; }
// 山君獠牙：狼的察覺距離減半（貼到身邊照樣發現）
{ const F0 = notices; notices = function (e) {
  if (!F0(e)) return false;
  return !(/狼/.test((FOE[e.mon] || {}).name || '') && countItem('bk_fang') && mdist(e, P) > Math.max(1, Math.floor(seeRange() / 2)));
}; }

/* ---------- 五、鴉衛線人講鴉衛、鴉首 ---------- */
const VH_CROW = [['我們不報名號，只問哪裡出了怪事。鴉不在，總要有人看著。', 'c_crow'], ['首領長什麼樣？我也沒見過，只聽過他的聲音。', 'c_chiya']];
DEF.yc_crow.lines.push(...VH_CROW.map(x => x[0]));
{ const F0 = ycPanel; ycPanel = function (e) { const r = F0.apply(this, arguments), s = String((HEAD && HEAD.line) || ''); for (const [t, id] of VH_CROW) if (s.includes(t)) loreAdd(id, DEF.yc_crow.role); return r; }; }

/* ---------- 六、黑水渡—三身國直達（到過三身國才賣） ---------- */
// shortcut: 直達票只掛在 ferryLeg，沒登記進 FERRY_LEGS，所以旅圖仍畫成在奇肱轉船
{ const F0 = ferryLeg; ferryLeg = function (a, b) {
  if ([a, b].sort().join() !== 'he,ss' || !wmBeen('sanshen')) return F0(a, b);
  const x = F0('he', 'qg'), y = F0('qg', 'ss'); return { fare: Math.round((x.fare + y.fare) * VH_N.legFare), hours: Math.round((x.hours + y.hours) * VH_N.legTime) };
}; }

/* ---------- 圖示（畫筆與登記法照 art_gear2.js） ---------- */
{
  const V = {
    vh_qiu: (p) => zeG(p, 1, 1, ['....WWWWWW....', '..WWW4WW4WWW..', '.WW4WWWWWW3WW.', '44WWWrrrrWWW33', '444WWWWWWWW333', '4444.4WW3.3333', '4443.4WW3.3332', '433..4WW3..332', 'WWW.44WW33.WWW', 'WWW.44WW33.WWW', '...444WW333...', '...443WW332...', '..WWWWWWWWWW..', '..WWWWWWWWWW..'], zeT('#9cb0cc', { r: 'r' })).o(),
    vh_gufu: (p) => p.L(5, 1, 8, 6, 'r').L(11, 1, 8, 6, 'r').o().e(8, 9.6, 4.8, 4.8, '#e8dcc0').o().e(6, 6.4, 1.8, 1.8, '#e8dcc0').e(10, 6.4, 1.8, 1.8, '#e8dcc0').o().d('D', '6,9 9,9').d('r', '7,12x2').d('W', '5,8 6,7'),
    vh_shoujia: (p) => zeG(p, 2, 1, ['...44.44.33..', '...44.44.33..', '...22.22.22..', '44.44444333..', '444323232322.', '443232323232.', '.44323232322.', '..432323232..', '...4323232...', '...yyyyyyy...', '..443232322..', '.44323232322.', '.44323232322.'], zeT('t', { y: 'y' })).o(),
    gu_huanshou: (p) => { for (let i = 0; i < 9; i++) { p.px(5 + i, 10 - i, '#8c9cb4'); p.px(5 + i, 9 - i, '#c8d4e4'); p.px(4 + i, 9 - i, '#f4f8fc'); } p.o(); return p.e(3.2, 12.8, 2.8, 2.8, 'y').x(3.2, 12.8, 1.2, 1.2).o().b(4, 9, 3, 3, 'k').o(); },
    gu_yulin: (p) => zeG(p, 1, 1, ['..yyy....yyy..', '.441yyyyyy133.', '41414yyyy13131', '14141414131313', '414.413131.131', '14..141313..13', '...41413131...', '...14141313...', '...rrrrrrrr...', '..4141413131..', '..1414131313..', '..4141413131..', '..1414131313..', '..yyyyyyyyyy..'], zeT('#7088a8', { y: 'y', r: 'r' })).o(),
    r_gu_hun: (p) => p.e(8, 8, 6.4, 3, '#b8a890').b(2, 8, 13, 3, '#b8a890').e(8, 11, 5.6, 3, '#b8a890').o().e(8, 7.6, 5, 1.8, 'r').f().d('y', '6,7x2 9,8').d('W', '3,10 4,11').d('#f0d8d0', '6,3 7,2 10,4 10,3 9,2').f()
  };
  for (const id in V) { let c = null; ICON_FIX[id] = EA_FIX[id] = () => c || (c = V[id](new eaPen()).cv()); ICONC.delete(id); ICONURL.delete(id); }
}
