'use strict';
/* 第 36 批 VD 東山的吃的：四樣魚、三樣肉、四樣草木、五道菜；兩處灶（東山驛的茶爐、鎮東客店的灶）能下廚。
 * 魚：箴魚（青溪、水渠，平常）、鱅鱅魚（青溪，清晨黃昏，大）、珠蟞魚（青溪，下雨天，少，大；生吃也不鬧肚子）、竹溪小魚（廢廟群的溪）。
 * 肉：從從肉（廢廟群的從從）、犰狳肉（扶桑坡的犰狳）、軨軨肉（鎮東城的軨軨）；剝皮時出（beast.js meatId）。
 * 草木：竹筍（竹山村，春）、桑葚（盧其村，夏）、香蕈（廢廟群，前一天下過雨）、茭白（青溪南岸，夏秋）。
 * 菜：筍燜從從肉、桑葚粥、箴魚湯（喝了到明天不染風寒，也治輕的風寒）、茶泡飯、香蕈祭餅。
 *   東山的兩處灶教這幾道（各 5 兩，也能自己試出來）；桑葚粥阿嬤教、箴魚湯梅河教（心事了結時，dsx_heart.js）。
 * 去處：魚、肉都能做魚湯／燉肉、風乾（dry.js）、賣給青龍軍需處；草木賣竹器攤、祭餅攤、藥局；祭餅攤賣香蕈祭餅、茶棚賣茶泡飯。
 * 物件 O 6660–6663（採集點）。存檔：沒有新的（灶借 PLACE_ST，學會的菜在 P.learned）。 */
Object.assign(O, { GN_DSXSUN: 6660, GN_DSXSHEN: 6661, GN_DSXXUN: 6662, GN_DSXJIAO: 6663 });

/* ---------- 物品 ---------- */
const DSX_FOOD = {
  dsx_zhen: { n: '箴魚', t: 'material', v: 5, w: 1, ic: 'river_fish', desc: '嘴尖得像根針的細長魚，青溪、水渠裡多。肉細，熬湯最好；無皋村的人說喝了不鬧病。' },
  dsx_yong: { n: '鱅鱅魚', t: 'material', v: 10, w: 2, ic: 'fish_carp', desc: '頭大身肥的魚，叫起來像豬哼。清晨黃昏才浮上來，拉竿要力氣。肉厚，一條夠三個人吃。' },
  dsx_zhubie: { n: '珠蟞魚', t: 'material', v: 24, w: 1, ic: 'fish_carp', gift: 8, desc: '像一片肺葉，長著四隻眼、六隻腳，肚裡含珠。下雨天才在青溪露面。生吃也不鬧肚子，吃了兩天不染腹疾。' },
  dsx_zhuxi: { n: '竹溪小魚', t: 'material', v: 2, w: 0, ic: 'fish_small', desc: '廢廟群溪裡的小魚，指頭長，背上一道青。竹山村的孩子拿竹簍撈，炸了當零嘴。' },
  dsx_congrou: { n: '從從肉', t: 'material', v: 4, w: 2, ic: 'meat', desc: '從從的肉，瘦，帶一股竹葉味。竹山村的人拿來燜筍。' },
  dsx_qiurou: { n: '犰狳肉', t: 'material', v: 3, w: 1, ic: 'meat', desc: '犰狳殼底下那一點肉，嫩，油少。扶桑坡的難民烤來吃。' },
  dsx_lingrou: { n: '軨軨肉', t: 'material', v: 6, w: 2, ic: 'beast_meat', desc: '軨軨的肉，像牛肉，筋多，要燉久。屯田的兵說吃了扛得動沙包。' },
  dsx_sun: { n: '竹筍', t: 'material', v: 2, w: 1, ic: 'herb', desc: '竹山村春天的筍，剝了殼白嫩。楊汀洲說筍尖朝東的最甜。' },
  dsx_shen: { n: '桑葚', t: 'food', v: 2, w: 0, sat: 6, ic: 'berry', desc: '盧其村夏天的桑葚，紫得發黑，一捏就出汁。阿嬤丟幾顆進粥裡給孩子。' },
  dsx_xun: { n: '香蕈', t: 'material', v: 4, w: 0, ic: 'mush_stone', desc: '雨後從廟牆根冒出來的蕈，傘面褐色，一股柏香。祭品坊的人說是香灰養的。' },
  dsx_jiao: { n: '茭白', t: 'material', v: 2, w: 1, ic: 'herb', desc: '青溪南岸溝邊長的茭白，剝開白胖，脆甜。夏秋才有。' }
};
for (const id in DSX_FOOD) { const I = DSX_FOOD[id]; ITEMS[id] = I; SHL_DATA.ITEMS[id] = { name: I.n, g: I.n[0], wt: I.w, stack: 10, type: 'mat', desc: I.desc }; }
const DSX_FISH = ['dsx_zhen', 'dsx_yong', 'dsx_zhubie', 'dsx_zhuxi'], DSX_MEAT = ['dsx_congrou', 'dsx_qiurou', 'dsx_lingrou'];
for (const id of DSX_FISH.concat(DSX_MEAT)) SHL_DATA.ITEM_CLASS[id] = 'beast';
Object.assign(SHL_DATA.ITEM_CLASS, { dsx_sun: 'crop', dsx_shen: 'crop', dsx_jiao: 'crop', dsx_xun: 'herb' });
// 味性（烹食自己配時用）
Object.assign(CK.peng.mats, {
  dsx_zhen: [['xian', 3], ['liang', 1]], dsx_yong: [['bao', 3], ['xian', 2]], dsx_zhubie: [['xian', 3], ['bu', 2]], dsx_zhuxi: [['xian', 2]],
  dsx_congrou: [['bao', 2], ['xian', 1]], dsx_qiurou: [['bao', 2], ['bu', 1]], dsx_lingrou: [['bao', 3], ['nuan', 1]],
  dsx_sun: [['xian', 2], ['ni', -1]], dsx_shen: [['bao', 1], ['liang', 1]], dsx_xun: [['xian', 3], ['bu', 1]], dsx_jiao: [['xian', 1], ['liang', 2]]
});
// 生吃：魚照河魚、肉照生肉；珠蟞魚不鬧肚子
for (const id of DSX_FISH) { SICK_RAW[id] = id === 'dsx_zhubie' ? { food: 14, p: 0 } : SICK_RAW.river_fish; FEEL_RAW.push(id); }
for (const id of DSX_MEAT) { SICK_RAW[id] = SICK_RAW.meat; FEEL_RAW.push(id); }
{ const R0 = sickRaw; sickRaw = function (idx) { const it = P.inv[idx], z = it && it.id === 'dsx_zhubie'; const r = R0(idx); if (r && z && P.sick) P.sick.imm.fuji = Math.max(P.sick.imm.fuji || 0, day() + 2); return r; }; }
// 魚湯、燉肉、辣子肉都收；茭白當魚湯的配菜；風乾
CK_FISH.push(...DSX_FISH); CK_MEAT.push(...DSX_MEAT);
{ const F = CK.peng.recipes.find(R => R.id === 'r_ck_fish'); if (F && F.anyOf && !F.anyOf[1].includes('dsx_jiao')) F.anyOf[1].push('dsx_jiao'); }
Object.assign(DRY_IN, { dsx_zhen: ['fish', 1], dsx_yong: ['fish', 2], dsx_zhubie: ['fish', 2], dsx_zhuxi: ['fish', 1], dsx_congrou: ['meat', 1], dsx_qiurou: ['meat', 1], dsx_lingrou: ['meat', 1] });
// 剝皮出各自的肉
FOE.ds_cong.meatId = 'dsx_congrou'; FOE.fsg_qiuyu.meatId = 'dsx_qiurou'; FOE.zd_ling.meatId = 'dsx_lingrou';

/* ---------- 釣魚：廢廟群的溪、鎮東城的青溪與水渠 ---------- */
FISH_WATER.miaoqun = 'dsx_creek'; FISH_WATER.zhendong = 'dsx_qing';
Object.assign(FISH_KINDS, {
  dsx_zhuxi: { w: 30, xp: 3, ok: c => c.kind === 'dsx_creek' },
  dsx_zhen: { w: 28, xp: 4, ok: c => c.kind === 'dsx_qing' },
  dsx_yong: { w: 14, xp: 8, big: { d: 3, r: 4 }, ok: c => c.kind === 'dsx_qing' && c.edge },
  dsx_zhubie: { w: 5, xp: 16, big: { d: 4, r: 5, dash: 0.3 }, ok: c => c.kind === 'dsx_qing' && c.rain }
});
for (const id of DSX_FISH) FISH_SELL.add(id);

/* ---------- 採集 ---------- */
Object.assign(GN, {
  [O.GN_DSXSUN]: { item: 'dsx_sun', kind: 'herb', when: { season: [0] } },
  [O.GN_DSXSHEN]: { item: 'dsx_shen', kind: 'herb', when: { season: [1] } },
  [O.GN_DSXXUN]: { item: 'dsx_xun', kind: 'herb', when: { rainYesterday: 1 } },
  [O.GN_DSXJIAO]: { item: 'dsx_jiao', kind: 'herb', when: { season: [1, 2] } }
});
DS_LAYOUT.竹山村.push([O.GN_DSXSUN, 3]); DS_LAYOUT.廢廟群.push([O.GN_DSXXUN, 3]);
FSG_LAYOUT.盧其村.push([O.GN_DSXSHEN, 4]); ZD_LAYOUT.青溪南岸.push([O.GN_DSXJIAO, 4]);

/* ---------- 菜 ---------- */
const DSX_CK = { teach: { type: 'inn', cost: 5 }, learn: true };
const DSX_DISH = [
  ['r_dsx_sunrou', '筍燜從從肉', '筍', { main: null, min: 0, method: 'zhu', mats: { dsx_sun: 1, dsx_congrou: 1 }, items: { dsx_sun: 1, dsx_congrou: 1 }, src: DSX_CK },
    { sat: 55, heal: 10, fat: -10, v: 9, desc: '竹山村的燜法：筍切滾刀，跟從從肉一起燜到筍吸飽了油。楊汀洲說一年就等這一鍋。三日就壞（加鹽不會）。' }],
  ['r_dsx_shenzhou', '桑葚粥', '葚', { main: null, min: 0, method: 'zhu', mats: { dsx_shen: 2, zd_mi: 1 }, items: { dsx_shen: 2, zd_mi: 1 }, src: DSX_CK },
    { sat: 50, heal: 15, v: 6, desc: '阿嬤那鍋粥裡丟了桑葚，熬成淡紫色，微酸。孩子搶著喝，病人也喝得下。三日就壞（加鹽不會）。' }],
  ['r_dsx_zhentang', '箴魚湯', '箴', { main: null, min: 0, method: 'zhu', mats: { dsx_zhen: 1 }, items: { dsx_zhen: 1 }, anyOf: [['dsx_jiao', 'ginger', 'scallion']], props: { xian: 2 }, src: DSX_CK },
    { sat: 30, heal: 6, cold: -10, v: 7, eff: '到明天不染風寒', desc: '箴魚加茭白或薑熬的清湯。藥局的大夫說喝了這碗，梅雨天也不咳。治輕的風寒，喝了到明天不染風寒。' }],
  ['r_dsx_chafan', '茶泡飯', '茶', { main: null, min: 0, method: 'zhu', mats: { zd_cha: 1, zd_mi: 1 }, items: { zd_cha: 1, zd_mi: 1 }, src: DSX_CK },
    { sat: 35, fat: -20, v: 5, desc: '新米煮的飯，澆一碗滾燙的雲霧茶。屯田的兵收工吃這個，扒兩口就醒了。' }],
  ['r_dsx_xunbing', '香蕈祭餅', '蕈', { main: null, min: 0, method: 'kao', mats: { dsx_xun: 1, ds_cake: 1 }, items: { dsx_xun: 1, ds_cake: 1 }, src: DSX_CK },
    { sat: 40, heal: 8, v: 6, desc: '祭餅夾上烤香的香蕈，一口柏香。廟群的人說這叫「神吃剩的」，供過再吃才不算失禮。' }]
];
DSX_DISH.forEach(ckDish);
SICK_MED.r_dsx_zhentang = { fenghan: 1 };
{ const U0 = useItem; useItem = function (idx) { const it = P.inv[idx], z = it && it.id === 'r_dsx_zhentang'; U0(idx); if (z && P.sick) P.sick.imm.fenghan = Math.max(P.sick.imm.fenghan || 0, day() + 1); }; }

/* ---------- 灶：東山驛的茶爐（練繡月在才借得到）、鎮東客店的灶（姜馬幫在才借得到）；借法照客棧的灶 ---------- */
const DSX_KITCHEN = {
  dsx_yi: { map: 'miaoqun', at: [4, 33], who: 'ds_tea', n: '東山驛的茶爐', fee: 2 },
  dsx_zd: { map: 'zhendong', at: [47, 48], who: 'zd_innkeep', n: '鎮東客店的灶', fee: 2 }
};
Object.assign(PLACE_ST.peng, { dsx_yi: 'inn', dsx_zd: 'inn' });
const dsxKitchenAt = (x, y) => Object.keys(DSX_KITCHEN).find(p => { const Q = DSX_KITCHEN[p]; return mapId() === Q.map && CUR_MAP === Q.map && Q.at[0] === x && Q.at[1] === y; }) || null;
const dsxKeeper = (p) => { const Q = DSX_KITCHEN[p], e = S.ents.find(e => e.def === Q.who && !e.dead); return !!e && !(e.ko > S.t) && e.st === 'n' && mdist(e, { x: Q.at[0], y: Q.at[1] }) <= 12; };
{ const CS0 = craftStation; craftStation = function (c) {
  const Q = DSX_KITCHEN[c.place]; if (!Q) return CS0(c);
  const st = CS0(Object.assign({}, c, { place: 'hy_inn' }));
  return Object.assign(st, { name: Q.n, fee: Q.fee, methods: ['kao', 'zhu', 'xun'], why: dsxKeeper(c.place) ? '' : `${DEF[Q.who].n}不在，借不了` });
}; }
// 東山的菜只在東山的灶教
{ const CT0 = craftTeachable; craftTeachable = function (c) { const L = CT0(c), here = !!DSX_KITCHEN[c.place]; return L.filter(R => here || !/^r_dsx_/.test(R.id)); }; }
{ const CO0 = craftObj; craftObj = function (x, y, o) { const p = o === O.STOVE && dsxKitchenAt(x, y); if (p) { craftPanel('peng', p); return true; } return CO0(x, y, o); }; }
{ const H0 = objHint0; objHint0 = function (k) {
  const x = k % MW, y = (k / MW) | 0, p = OB[k] === O.STOVE && dsxKitchenAt(x, y);
  if (p) { const w = craftStation({ sk: 'peng', place: p }).why; return { how: '撞上去', act: '烹食', t: '', st: '借灶 ' + DSX_KITCHEN[p].fee + ' 兩', off: false, need: w }; }
  return H0(k);
}; }

/* ---------- 店：竹器攤收筍、祭餅攤賣香蕈祭餅、茶棚賣茶泡飯、軍需處收魚肉 ---------- */
SHOPS.ds_cakes.stock.push(['r_dsx_xunbing', 3, 7]);
SHOPS.zd_teashop.stock.push(['r_dsx_chafan', 4, 6]);
SHOPS.fsg_med.stock.push(['r_dsx_shenzhou', 2, 7]);

/* ---------- 特產的價差（farprice.js）：竹筍、香蕈是廢廟群的，鱅鱅魚、珠蟞魚是鎮東城的 ---------- */
MAPS.miaoqun.spec.push('dsx_sun', 'dsx_xun'); MAPS.zhendong.spec.push('dsx_yong', 'dsx_zhubie');

/* ---------- 說明頁：三頁頁尾各一列（吃的與心事；頁再長就要捲） ---------- */
DSX_HELP['東山・廢廟群'].push(['吃的、心事', '春筍、雨後香蕈、溪魚；驛上茶爐教菜']);
DSX_HELP['東山・扶桑坡'].push(['吃的、心事', '夏天盧其村的桑葚、犰狳肉；阿嬤教桑葚粥。六個人有心事']);
DSX_HELP.鎮東城.push(['吃的、心事', '青溪釣箴魚、鱅鱅魚，雨天有珠蟞魚；茭白、軨軨肉。客店的灶教菜']);

/* ---------- 圖示：16×16（ICON_FIX）；菜另有 8×8（ICONS，ckDish 的 ic） ---------- */
const DSX_FOOD_ICON = {
  dsx_zhen: [['................', '................', '................', '................', '.............oo.', 'oo.....oooooo.o.', '.oooooossssssoo.', '..oBBBBBBBBBkBo.', '.oSSSSSSSSSSSSo.', 'oo.oooSSSSSSoo.o.', '.......oooooo.oo', '................', '................', '................', '................', '................'],
    { B: '#3a6a7a', S: '#c8dce0', s: '#6a9aaa', k: '#101010' }],
  dsx_yong: [['................', '................', '................', '.....oooooo.....', '...ooBBBBBBoo...', '..oBBBBBBBBBBo.o', '.oHHBBBBBBBBBBoo', 'oHkHHBBBBBBBBBBo', 'oHHHHSSSSSSSSSoo', '.oHHSSSSSSSSSo.o', '..oSSSSSSSSoo...', '...ooooooooo....', '................', '................', '................', '................'],
    { B: '#5a6a5a', H: '#7a8a6a', S: '#d8d0b0', k: '#101010' }],
  dsx_zhubie: [['................', '................', '....oooooooo....', '...oRRRRRRRRo...', '..oRkRRRRRRkRo..', '.oRRRRRYRRRRRRo.', '.oRkRRYWYRRRkRo.', '.oRRRRRYRRRRRRo.', '..oRRRRRRRRRRo..', '..oPoPoooooPoPo.', '..o.o.o...o.o.o.', '................', '................', '................', '................', '................'],
    { R: '#c86a5a', P: '#a84a3a', Y: '#e8d8a0', W: '#ffffff', k: '#101010' }],
  dsx_zhuxi: [['................', '................', '................', '................', '................', '..oo.......oo...', '..oGoooo..oGGo..', '...oGGGGooGGo...', '..oSSSSSSGGo....', '.oSkSSSSSo.o....', '..oooooooo......', '..........oo....', '.........oGGo...', '..........oo....', '................', '................'],
    { G: '#3a8a6a', S: '#b8d8c8', k: '#101010' }],
  dsx_congrou: [['................', '................', '.....oooooo.....', '...ooRRRRRRoo...', '..oRRWRRRRRRRo..', '.oRRWWRRRRRRRRo.', '.oRRRRRRRGRRRRo.', '.oRRRRRRGGGRRRo.', '.oRRRRRRRGRRRRo.', '..oRRRRRRRRRRo..', '...ooRRRRRRoo...', '.....oooooo.....', '................', '................', '................', '................'],
    { R: '#b85a4a', W: '#f0d8c8', G: '#f4ecdc' }],
  dsx_qiurou: [['................', '................', '................', '....oooooooo....', '...oCCCCCCCCo...', '..oCcCcCcCcCCo..', '..oRRRRRRRRRRo..', '.oRRWRRRRRRRRRo.', '.oRRRRRRRRRWRRo.', '..oRRRRRRRRRRo..', '...oooooooooo...', '................', '................', '................', '................', '................'],
    { C: '#8a7a6a', c: '#6a5a4a', R: '#d08070', W: '#f4e0d0' }],
  dsx_lingrou: [['................', '................', '...ooooooooo....', '..oRRRRRRRRRo...', '.oRRWWRRRRRRRo..', '.oRRRRWWRRRRRRo.', 'oRRRRRRRWWRRRRo.', 'oRRRRRRRRRRWWRo.', 'oRRRRRRRRRRRRRRo', '.oRRRRRRRRRRRRo.', '.oBBRRRRRRRRRo..', '..ooBBBBoooooo..', '....oooo........', '................', '................', '................'],
    { R: '#8a3a32', W: '#e8c8b8', B: '#e8e0d0' }],
  dsx_sun: [['................', '.......oo.......', '......oYYo......', '......oYYo......', '.....oYGGYo.....', '.....oGBGGo.....', '....oGGBBGGo....', '....oBGGBBBo....', '...oGBBGGBBGo...', '...oBGGBBGGBo...', '..oGGBBGGBBGGo..', '..oBBGGBBGGBBo..', '..oooooooooooo..', '................', '................', '................'],
    { Y: '#f0e8b0', G: '#c8a868', B: '#8a6a3a' }],
  dsx_shen: [['................', '.......oo.......', '......oGo.......', '.....oGGo.......', '....ooooooo.....', '...oPpPpPpPo....', '..oPpPpPpPpPo...', '..opPpPpPpPpo...', '..oPpPpPpPpPo...', '...opPpPpPpo....', '....oPpPpPo.....', '.....opPpo......', '......ooo.......', '................', '................', '................'],
    { P: '#4a1a4a', p: '#8a3a7a', G: '#4a8a3a' }],
  dsx_xun: [['................', '................', '....oooooooo....', '..ooTTTTTTTToo..', '.oTTtTTTTtTTTTo.', 'oTTTTTTtTTTTTTTo', 'oTTTTTTTTTTTtTTo', '.ooooooooooooooo', '......oWWo......', '......oWWo......', '.....oWWWWo.....', '.....oWWWWo.....', '......oooo......', '................', '................', '................'],
    { T: '#8a5a3a', t: '#c8a070', W: '#e8e0c8' }],
  dsx_jiao: [['................', '..........oo....', '.........oGo....', '........oGGo....', '.......oGGo.....', '......oGGo......', '.....oGWWo......', '....oGWWWo......', '....oWWWWo......', '...oWWWWWo......', '...oWWWWo.......', '..oWWWWWo.......', '..oWWWWo........', '...oooo.........', '................', '................'],
    { G: '#5aa04a', W: '#f0f0dc' }],
  r_dsx_sunrou: [['................', '...w...w...w....', '....w...w...w...', '..oooooooooooo..', '.oYYRRYYRRYYRRo.', 'oSRYYRRYYRRYYRSo', 'oSSSSSSSSSSSSSSo', '.oBBBBBBBBBBBBo.', '..oBBBBBBBBBBo..', '...oooooooooo...', '................', '................', '................', '................', '................', '................'],
    { Y: '#f0e0a0', R: '#a85a3a', S: '#c8a070', B: '#5a4a6a', w: '#e8e0d8' }],
  r_dsx_shenzhou: [['................', '...w...w...w....', '....w...w...w...', '..oooooooooooo..', '.oPPpPPPpPPPpPo.', 'oSpPPPkPPpPkPPSo', 'oSSSSSSSSSSSSSSo', '.oBBBBBBBBBBBBo.', '..oBBBBBBBBBBo..', '...oooooooooo...', '................', '................', '................', '................', '................', '................'],
    { P: '#b88ab8', p: '#e0c8e0', k: '#4a1a4a', S: '#c8b8c8', B: '#6a5a7a', w: '#e8e0d8' }],
  r_dsx_zhentang: [['................', '...w...w...w....', '....w...w...w...', '..oooooooooooo..', '.oCCCFFFFkCCGCo.', 'oSCCFFFFFFCGGCSo', 'oSSSSSSSSSSSSSSo', '.oBBBBBBBBBBBBo.', '..oBBBBBBBBBBo..', '...oooooooooo...', '................', '................', '................', '................', '................', '................'],
    { C: '#e8e8d8', F: '#a8c0c8', k: '#101010', G: '#6aa04a', S: '#c8c8b8', B: '#3a6a7a', w: '#e8e0d8' }],
  r_dsx_chafan: [['................', '...w...w...w....', '....w...w...w...', '..oooooooooooo..', '.oTTWWTTTWWTTTo.', 'oSWWTTGTWWTTGWSo', 'oSSSSSSSSSSSSSSo', '.oBBBBBBBBBBBBo.', '..oBBBBBBBBBBo..', '...oooooooooo...', '................', '................', '................', '................', '................', '................'],
    { T: '#b8a050', W: '#f8f8f0', G: '#4a7a3a', S: '#c8c0a0', B: '#2e7a78', w: '#e8e0d8' }],
  r_dsx_xunbing: [['................', '................', '................', '.....oooooo.....', '...ooTTTTTToo...', '..oTTtTTTtTTTo..', '..oooooooooooo..', '.oYYYYYYYYYYYYo.', 'oYYYYYRRYYYYYYYo', 'oYYYYRRRRYYYYYYo', 'oYYYYYRRYYYYYYYo', '.oyyyyyyyyyyyyo.', '..oooooooooooo..', '................', '................', '................'],
    { T: '#8a5a3a', t: '#c8a070', Y: '#f0e0b0', y: '#c8a870', R: '#c83a2a' }]
};
for (const id in DSX_FOOD_ICON) ICON_FIX[id] = () => fixPX(DSX_FOOD_ICON[id][0].map(r => r.slice(0, 16)), Object.assign({ o: '#0d0c0a' }, DSX_FOOD_ICON[id][1]));
Object.assign(ICONS, {
  dsx_sunrou: [['..w..w..', '...w..w.', '.oooooo.', 'oyrryrro', 'obssssbo', '.obbbbo.', '..oooo..', '........'], { y: '#f0e0a0', r: '#a85a3a', s: '#c8a070', b: '#5a4a6a', w: '#e8e0d8' }],
  dsx_shenzhou: [['..w..w..', '...w..w.', '.oooooo.', 'opPkpPpo', 'obppppbo', '.obbbbo.', '..oooo..', '........'], { p: '#b88ab8', P: '#e0c8e0', k: '#4a1a4a', b: '#6a5a7a', w: '#e8e0d8' }],
  dsx_zhentang: [['..w..w..', '...w..w.', '.oooooo.', 'occffgco', 'obccccbo', '.obbbbo.', '..oooo..', '........'], { c: '#e8e8d8', f: '#a8c0c8', g: '#6aa04a', b: '#3a6a7a', w: '#e8e0d8' }],
  dsx_chafan: [['..w..w..', '...w..w.', '.oooooo.', 'owtwwtgo', 'obttttbo', '.obbbbo.', '..oooo..', '........'], { t: '#b8a050', w: '#f8f8f0', g: '#4a7a3a', b: '#2e7a78' }],
  dsx_xunbing: [['........', '..oooo..', '.otttto.', '.oooooo.', 'oyyrryyo', 'oyyyyyyo', '.oooooo.', '........'], { t: '#8a5a3a', y: '#f0e0b0', r: '#c83a2a' }]
});

/* ---------- 地上的採集點：竹筍、桑葚（掛在矮桑上）、香蕈、茭白；採過了只剩殘根 ---------- */
(function () {
  const d = (id, n) => { ODEF[id] = { n, b: true, s: false, l: 0, t: '' }; };
  d(O.GN_DSXSUN, '竹筍'); d(O.GN_DSXSHEN, '桑葚'); d(O.GN_DSXXUN, '香蕈'); d(O.GN_DSXJIAO, '茭白');
  const sh = (g, x, y, w) => { R(g, 'rgba(20,16,30,.22)', x, y, w, 2); };
  defObj(O.GN_DSXSUN, 16, 16, 2, 1, (g, v) => {
    sh(g, 2, 14, 12);
    for (const [x, h] of [[4, 8], [9, 11], [12, 6]]) {
      if (v) { R(g, OUT, x - 1, 12, 3, 3); R(g, '#e8d8a0', x, 12, 1, 2); continue; }
      R(g, OUT, x - 2, 15 - h, 5, h); R(g, '#8a6a3a', x - 1, 15 - h + 1, 3, h - 1); R(g, '#c8a868', x - 1, 15 - h + 1, 1, h - 1); R(g, '#f0e8b0', x, 15 - h, 1, 2);
    }
  });
  defObj(O.GN_DSXSHEN, 16, 20, 2, 1, (g, v) => {
    sh(g, 3, 18, 10);
    R(g, OUT, 7, 10, 3, 9); R(g, '#6a4a2a', 8, 10, 1, 9);
    R(g, OUT, 2, 2, 12, 10); R(g, '#3a7a3a', 3, 3, 10, 8); R(g, '#5a9a4a', 3, 3, 5, 4);
    if (!v) for (const [x, y] of [[4, 8], [7, 6], [10, 9], [11, 5], [5, 4]]) { R(g, '#4a1a4a', x, y, 2, 2); R(g, '#8a3a7a', x, y, 1, 1); }
  });
  defObj(O.GN_DSXXUN, 16, 12, 2, 1, (g, v) => {
    sh(g, 2, 10, 12);
    for (const [x, s] of [[3, 3], [8, 4], [12, 2]]) {
      if (v) { R(g, '#a89878', x, 9, 1, 2); continue; }
      R(g, OUT, x - s, 10 - s * 2, s * 2 + 1, s + 1); R(g, '#8a5a3a', x - s + 1, 11 - s * 2, s * 2 - 1, s - 1); R(g, '#c8a070', x - 1, 11 - s * 2, 1, 1);
      R(g, OUT, x - 1, 10 - s, 3, s + 1); R(g, '#e8e0c8', x, 10 - s, 1, s);
    }
  });
  defObj(O.GN_DSXJIAO, 16, 24, 2, 1, (g, v) => {
    sh(g, 2, 22, 12);
    for (const x of [3, 6, 9, 12]) {
      const h = v ? 5 : 16 + (x % 4) * 2;
      R(g, OUT, x - 1, 23 - h, 3, h); R(g, '#5aa04a', x, 23 - h, 1, h - (v ? 0 : 6)); if (!v) R(g, '#f0f0dc', x, 17, 1, 6);
    }
  });
})();
