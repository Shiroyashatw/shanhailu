'use strict';
/* 第 36 批 VF：海內・海外的吃食。
 * 魚四種（黑水鱔、鼓氣魚在黑水釣；飛魚、烏賊在奇肱、三身的海上釣）、肉三種（並封肉、蟹肉、龜肉，打獸剝得到）、
 * 植物四種（水菱、海藻、酸橘、苦浴草，採集點）、菜四道（鼓氣魚鍋、菱角燉鱔、機關架烤海味、龜苓膏）。
 * 每樣料至少兩個用處：一道叫得出名字的菜，加上魚湯／燉肉這類通用的菜或自己配的菜（CK.peng.mats）。
 * 客店借灶：單錦雲（黑水）、石嫂（奇肱）、白嫂（三身）跟她說「借灶做菜」；鼓氣魚鍋只有單錦雲教、龜苓膏只有白嫂教。
 * 圖示與採集點的畫在 art_hwx.js（物件 6700–6703）。 */
Object.assign(ITEMS, {
  hwx_eel: { n: '黑水鱔', t: 'material', v: 6, w: 1, ic: 'hwx_eel', desc: '黑水棧橋底下的鱔，夜裡、雨天才出來。比沼鱔粗，肉緊。' },
  hwx_puffer: { n: '鼓氣魚', t: 'material', v: 9, w: 1, ic: 'hwx_puffer', desc: '一碰就鼓成一顆球。肝和皮有毒，生吃必鬧肚子；去乾淨了燉鍋最鮮。' },
  hwx_flyfish: { n: '飛魚', t: 'material', v: 4, w: 1, ic: 'hwx_flyfish', desc: '胸鰭長得像翅膀，白天成群跳出海面。奇肱人說機關翼就是照牠畫的。' },
  hwx_squid: { n: '烏賊', t: 'material', v: 5, w: 1, ic: 'hwx_squid', desc: '夜裡浮上來的烏賊，一碰就噴墨。三身國的人拿墨記帳。' },
  hwx_bfmeat: { n: '並封肉', t: 'material', v: 8, w: 2, ic: 'hwx_bfmeat', desc: '兩頭並封身上割的肉，一頭的肥、一頭的瘦，烤起來香氣分兩股。' },
  hwx_crab: { n: '白殼蟹肉', t: 'material', v: 5, w: 1, ic: 'hwx_crab', desc: '三身荒灘的白殼海蟹，殼硬肉甜。拆出來一小碗。' },
  hwx_turtle: { n: '三足龜肉', t: 'material', v: 12, w: 2, ic: 'hwx_turtle', desc: '三足龜的肉，膠質厚。三身國的人拿它熬龜苓膏。' },
  hwx_caltrop: { n: '水菱', t: 'material', v: 2, w: 0, ic: 'hwx_caltrop', desc: '黑水灘淺處長的菱角，兩隻角尖尖的，剝開是白粉的肉。' },
  hwx_kelp: { n: '海藻', t: 'material', v: 2, w: 0, ic: 'hwx_kelp', desc: '奇肱南灘礁石上的海藻，曬乾了還帶海味。結胸國的人說它順氣。' },
  hwx_orange: { n: '酸橘', t: 'food', v: 2, w: 0, sat: 5, fat: -3, ic: 'hwx_orange', desc: '奇肱島上的小橘，酸得皺眉。擠在烤魚上去腥，直接吃醒神。' },
  hwx_bitter: { n: '苦浴草', t: 'material', v: 3, w: 0, ic: 'hwx_bitter', desc: '三身外村的硬草，泡藥浴用的。苦得要命，熬膏也用它。' }
});
const HWX_RAW_FISH = ['hwx_eel', 'hwx_puffer', 'hwx_flyfish', 'hwx_squid'], HWX_RAW_MEAT = ['hwx_bfmeat', 'hwx_crab', 'hwx_turtle'], HWX_PLANT = ['hwx_caltrop', 'hwx_kelp', 'hwx_orange', 'hwx_bitter'];
for (const id of HWX_RAW_FISH.concat(HWX_RAW_MEAT, HWX_PLANT)) {
  const I = ITEMS[id]; SHL_DATA.ITEMS[id] = { name: I.n, g: I.n.slice(-1), wt: I.w, stack: 10, type: 'mat', desc: I.desc };
  SHL_DATA.ITEM_CLASS[id] = HWX_PLANT.includes(id) ? 'herb' : 'beast';
}
// 自己配菜時的味性（craft.js）
Object.assign(CK.peng.mats, {
  hwx_eel: [['bu', 2], ['xian', 1]], hwx_puffer: [['xian', 3], ['ni', 1]], hwx_flyfish: [['xian', 2], ['bao', 1]], hwx_squid: [['xian', 2], ['bao', 1]],
  hwx_bfmeat: [['bao', 2], ['nuan', 1]], hwx_crab: [['xian', 2], ['liang', 1]], hwx_turtle: [['bu', 3], ['liang', 1]],
  hwx_caltrop: [['bao', 1], ['liang', 1]], hwx_kelp: [['xian', 1], ['liang', 1]], hwx_orange: [['liang', 1], ['xian', 1]], hwx_bitter: [['liang', 2], ['bu', 1]]
});
CK_FISH.push(...HWX_RAW_FISH); CK_MEAT.push(...HWX_RAW_MEAT);   // 魚湯、蘿蔔燉肉、辣子肉都認得
CK.yao.mats.hwx_bitter = [['huadu', 2], ['ma', 1]];   // 苦浴草也能入藥（化毒、麻）
for (const id of HWX_RAW_FISH.concat(HWX_RAW_MEAT)) { SICK_RAW[id] = SICK_RAW.river_fish; FEEL_RAW.push(id); }
SICK_RAW.hwx_puffer = { food: 6, p: 1 };   // 生吃鼓氣魚：一定鬧肚子

// 釣：黑水夜裡、雨天上鱔，早晚上鼓氣魚；奇肱、三身的海上白天飛魚、夜裡烏賊
FISH_WATER.qigong = FISH_WATER.sanshen = 'sea';
Object.assign(FISH_KINDS, {
  hwx_eel: { w: 20, xp: 4, ok: c => c.kind === 'black' && (c.night || c.rain) },
  hwx_puffer: { w: 10, xp: 6, ok: c => c.kind === 'black' && c.edge },
  hwx_flyfish: { w: 30, xp: 3, ok: c => c.kind === 'sea' && !c.night },
  hwx_squid: { w: 22, xp: 5, ok: c => c.kind === 'sea' && c.night }
});
for (const id of HWX_RAW_FISH) FISH_SELL.add(id);
// 獸肉：並封、白殼海蟹、三足龜剝得到自己的肉（beast.js 的 meatId）
Object.assign(FOE.qg_bing, { meat: [1, 2], meatId: 'hwx_bfmeat', extra: 'hwx_bfmeat' });   // 原本多掉的一塊生肉也換成並封肉
Object.assign(FOE.ss3_crab, { meat: [1, 1], meatId: 'hwx_crab' });
Object.assign(FOE.ss3_turtle, { meat: [1, 2], meatId: 'hwx_turtle' });
// 採：黑水灘的水菱、奇肱南灘的海藻、奇肱島的酸橘（春天沒有）、三身外村的苦浴草
Object.assign(GN, { [O.HWX_GN_CALTROP]: { item: 'hwx_caltrop', kind: 'herb' }, [O.HWX_GN_KELP]: { item: 'hwx_kelp', kind: 'herb' },
  [O.HWX_GN_ORANGE]: { item: 'hwx_orange', kind: 'herb', when: { season: [1, 2, 3] } }, [O.HWX_GN_BITTER]: { item: 'hwx_bitter', kind: 'herb' } });
MAPS.heishui.layout.黑水灘.push([O.HWX_GN_CALTROP, 3]);
MAPS.qigong.layout.奇肱南灘.push([O.HWX_GN_KELP, 3]); MAPS.qigong.layout.奇肱島.push([O.HWX_GN_ORANGE, 2]);
MAPS.sanshen.layout.外村.push([O.HWX_GN_BITTER, 3]);

/* ---------- 菜 ---------- */
const HWX_TEACH = (at) => ({ teach: { type: 'inn', cost: 6 }, learn: false, hwx: at });   // 只有那家客店教
[
  ['r_hwx_puffpot', '鼓氣魚鍋', '鍋', { main: null, min: 0, method: 'zhu', mats: {}, anyOf: [['hwx_puffer', 'hwx_eel'], ['hwx_caltrop', 'hwx_kelp']], src: HWX_TEACH('hs2_inn') },
    { sat: 45, heal: 20, cold: -15, v: 10, desc: '鼓氣魚去皮去肝，跟菱角或海藻一鍋燉；沒有鼓氣魚就拿黑水鱔頂。黑水客店的拿手菜。' }],
  ['r_hwx_eelstew', '菱角燉鱔', '鱔', { main: null, min: 0, method: 'zhu', mats: { hwx_eel: 1, hwx_caltrop: 1 }, items: { hwx_eel: 1, hwx_caltrop: 1 }, src: CK_SELF },
    { sat: 40, heal: 10, fat: -10, v: 7, desc: '鱔段跟菱角燉到菱角化開，湯是稠的。黑水苦力收工後一碗。' }],
  ['r_hwx_roast', '機關架烤海味', '烤', { main: null, min: 0, method: 'kao', mats: {}, anyOf: [['hwx_flyfish', 'hwx_squid', 'hwx_crab'], ['hwx_orange', 'hwx_kelp']], src: CK_SELF },
    { sat: 35, fat: -12, v: 6, desc: '飛魚、烏賊或蟹放在鐵架上轉著烤，擠一顆酸橘。出海前吃一份，船上不累。' }],
  ['r_hwx_glj', '龜苓膏', '苓', { main: null, min: 0, method: 'zhu', mats: { hwx_turtle: 1, hwx_bitter: 2 }, items: { hwx_turtle: 1, hwx_bitter: 2 }, src: HWX_TEACH('ss3_inn') },
    { sat: 12, heal: 30, cure: 1, v: 14, eff: '解毒', desc: '龜肉和苦浴草熬了一夜，凝成黑亮的膏。苦，吃了腦子清楚，身上的毒也退了。' }]
].forEach(ckDish);
// 店裡賣
SHOPS.hs2_fish.stock.push(['hwx_eel', 4, 6], ['hwx_puffer', 2, 9], ['hwx_caltrop', 6, 2]); SHOPS.hs2_fish.only.push(...HWX_RAW_FISH);
SHOPS.hs2_wine.stock.push(['r_hwx_eelstew', 3, 9]);
SHOPS.qg_food.stock.push(['hwx_flyfish', 6, 4], ['hwx_orange', 6, 2], ['hwx_kelp', 4, 2], ['r_hwx_roast', 4, 8]);
SHOPS.ss3_herb.stock.push(['hwx_bitter', 4, 3], ['r_hwx_glj', 2, 18]);
// 特產（farprice.js：越遠越值錢）
MAPS.heishui.spec.push('hwx_eel', 'hwx_puffer', 'hwx_caltrop');
MAPS.qigong.spec.push('hwx_flyfish', 'hwx_kelp', 'hwx_orange', 'hwx_bfmeat');
MAPS.sanshen.spec.push('hwx_squid', 'hwx_crab', 'hwx_turtle', 'hwx_bitter');

/* ---------- 客店借灶：跟掌櫃說，就用客棧的灶（四格、一兩），不能醃（沒有醃缸） ---------- */
const HWX_COOK = { hs2_inn: '黑水客店', qg_inn: '石嫂的客棧', ss3_inn: '白嫂的客棧' };
let HWX_COOK_AT = null;
PLACE_ST.peng.hwx_k = 'inn';
WK_TALK.push((e) => HWX_COOK[e.def] ? [{ act: 'hwx_cook', label: '借灶做菜', extra: '一兩・客棧的灶' }] : []);
WK_ON.hwx_cook = function (e) { HWX_COOK_AT = e.def; headClose(); craftPanel('peng', 'hwx_k'); };
{ const CS0 = craftStation; craftStation = function (c) {
  if (c.place !== 'hwx_k') return CS0(c);
  const st = CS0(Object.assign({}, c, { place: 'hy_inn' })), e = S.ents.find(x => x.def === HWX_COOK_AT), d = DEF[HWX_COOK_AT] || {};
  const here = e && !e.dead && e.st === 'n' && mdist(e, P) <= 4;
  return Object.assign(st, { name: (HWX_COOK[HWX_COOK_AT] || '客棧') + '的灶', methods: ['kao', 'zhu', 'xun'], why: here ? '' : `${d.n || '掌櫃'}不在灶邊，借不了` });
}; }
// 只有那家客店教的菜：別處的客棧不教，這三家也只教自己的
{ const CT0 = craftTeachable; craftTeachable = function (c) {
  return CT0(c).filter(R => !(R.src && R.src.hwx) || (c.place === 'hwx_k' && R.src.hwx === HWX_COOK_AT));
}; }
