'use strict';
/* 第 36 批 VG：灰窯鎮、瘴澤、腐骨沼自己的吃的（西山的魚、作物、八道家常菜本來就全，這裡只補「這一帶才有的」）。
 * 食材：山豬五花（灰窯原的山豬剝皮時多割一條，SKIN_HOOKS，一般的肉照給）、瘴鱧（瘴澤、腐骨沼的死水，夜裡、晨昏、起霧才咬）、
 *       瘴蟾腿（瘴蟾剝下來的腿，FOE.zz_toad.meatId）。後兩樣生吃比一般的肉容易鬧肚子。
 * 菜：窯燻五花（燻，營火就行）、坑底餅（烤，礦工帶下坑）、三娘燉鍋（客棧教，柳三娘的招牌）、瘴鱧艾湯（煮，吃了兩三個時辰瘴氣不累積）。
 * 去處：柳三娘的客棧、瘴口村的攤子賣；心事要（xsa_heart.js）；瘴鱧、瘴蟾腿登記成瘴澤的特產，往外區賣得貴。 */
const XSA_FOOD = {
  xsa_boar: { n: '山豬五花', t: 'material', v: 6, w: 2, desc: '山豬肚皮上那一條，肥瘦一層隔一層。窯口燻了能放半個月，柳三娘拿它燉鍋。' },
  xsa_lifish: { n: '瘴鱧', t: 'material', v: 8, w: 2, desc: '瘴澤死水裡的黑魚，頭扁得像蛇。夜裡、起霧才咬鉤。肉緊，可得煮透，生的吃了要拉肚子。' },
  xsa_toad: { n: '瘴蟾腿', t: 'material', v: 5, w: 1, desc: '瘴蟾的後腿，剝了皮是白肉。沼裡的人拿瘴艾燻過才吃；皮上的漿沒刮乾淨，吃了肚子絞著疼。' }
};
for (const id in XSA_FOOD) {
  const I = XSA_FOOD[id]; ITEMS[id] = Object.assign({ ic: id }, I);
  SHL_DATA.ITEMS[id] = { name: I.n, g: I.n[0], wt: I.w, type: 'mat', desc: I.desc };
  SHL_DATA.ITEM_CLASS[id] = 'beast';
}
Object.assign(CK.peng.mats, { xsa_boar: [['bao', 2], ['ni', 2], ['bu', 1]], xsa_lifish: [['xian', 2], ['bu', 2]], xsa_toad: [['xian', 1], ['bu', 1], ['liang', 1]] });
CK_MEAT.push('xsa_boar', 'xsa_toad'); CK_FISH.push('xsa_lifish');
SICK_RAW.xsa_boar = SICK_RAW.meat; SICK_RAW.xsa_lifish = Object.assign({}, SICK_RAW.river_fish, { p: Math.min(0.8, SICK_RAW.river_fish.p * 1.5) });
SICK_RAW.xsa_toad = Object.assign({}, SICK_RAW.meat, { p: 0.6 });   // 沼裡的東西生吃比一般的肉兇
FEEL_RAW.push('xsa_boar', 'xsa_lifish', 'xsa_toad');
DRY_IN.xsa_boar = ['meat', 2]; DRY_IN.xsa_lifish = ['fish', 2];
FISH_SELL.add('xsa_lifish'); SHOPS.hy_fish.only.push('xsa_lifish');

// 瘴鱧：只在沼水（瘴澤、腐骨沼）上鉤，夜裡、晨昏、起霧才肯咬
FISH_KINDS.xsa_lifish = { w: 18, xp: 7, ok: c => c.kind === 'swamp' && (c.night || c.edge || /fog/.test(SHL_TIME.weatherHere(S.t))) };
// 瘴蟾：剝得出腿（原本沒肉）
Object.assign(FOE.zz_toad, { meat: [1, 1], meatId: 'xsa_toad' });
// 山豬：剝下了肉，就多割一條五花
SKIN_HOOKS.push((e) => { if (e.k === 'mon' && (FOE[e.mon].base || e.mon) === 'boar' && e.inv.some(i => i.id === 'meat')) e.inv.push({ id: 'xsa_boar', n: 1 }); });

/* ---------- 菜 ---------- */
const XSA_DISH = [
  ['r_xsa_xunrou', '窯燻五花', '燻', { main: null, min: 0, method: 'xun', mats: { xsa_boar: 1 }, items: { xsa_boar: 1 }, src: CK_SELF },
    { sat: 35, cold: -25, v: 7, desc: '五花掛在窯口燻三天，黑亮，切開是透的。揣在懷裡走一天，肚子裡一直是暖的。' }],
  ['r_xsa_kengbing', '坑底餅', '坑', { main: null, min: 0, method: 'kao', mats: { millet: 1, xsa_boar: 1 }, items: { millet: 1, xsa_boar: 1 }, yield: 2, src: CK_SELF },
    { sat: 30, fat: -12, v: 3, desc: '粟麵裹肉丁烙的硬餅，礦工下坑前揣兩個。咬一口能撐到收工，腰也沒那麼酸。' }],
  ['r_xsa_sanniang', '三娘燉鍋', '鍋', { main: null, min: 0, method: 'zhu', mats: { xsa_boar: 1, cabbage: 1, chili: 1 }, items: { xsa_boar: 1, cabbage: 1, chili: 1 }, src: CK_INN },
    { sat: 55, heal: 15, cold: -20, anshen: 2, v: 10, eff: '睡得沉', desc: '老窯客棧的砂鍋：五花、白菜、一把辣子，燉到湯發白。柳三娘說吃完這鍋，夜裡不做夢。' }],
  ['r_xsa_litang', '瘴鱧艾湯', '艾', { main: null, min: 0, method: 'zhu', mats: { xsa_lifish: 1, zhang_ai: 1 }, items: { xsa_lifish: 1, zhang_ai: 1 }, src: CK_SELF },
    { sat: 30, heal: 6, zward: 180, v: 8, eff: '3 小時瘴氣不累積', desc: '瘴鱧加一把瘴艾熬的苦湯。瘴口村的人進澤前喝一碗，說 3 小時吸不進瘴。' }]
];
XSA_DISH.forEach(ckDish);
// 瘴鱧艾湯：喝下去三個時辰瘴氣不累積（借祛瘴丸那一格，miasma.js mzSt().ward）
{ const ui0 = useItem; useItem = function (idx) {
  const it = P.inv[idx], z = it && ITEMS[it.id] && ITEMS[it.id].zward, n0 = it ? countItem(it.id) : 0; const r = ui0(idx);
  if (z && countItem(it.id) < n0) { const m = mzSt(); m.ward = Math.max(m.ward, S.t + z); log('苦味一路壓到胃裡，鼻子裡的瘴味淡了。', 'good'); }
  return r;
}; }

/* ---------- 誰賣、哪裡的特產 ---------- */
SHOPS.hy_inn.stock.push(['r_xsa_sanniang', 2, 14], ['r_xsa_kengbing', 4, 5], ['r_xsa_xunrou', 2, 10]);
SHOPS.zz16_0.stock.push(['r_xsa_litang', 2, 12]);
MAPS.wild.spec = (MAPS.wild.spec || []).concat(['xsa_boar', 'r_xsa_xunrou']);
MAPS.zhangze.spec = (MAPS.zhangze.spec || []).concat(['xsa_lifish', 'xsa_toad']);

/* ---------- 圖示：8×8（菜，cook.js 那一套）與 16×16（全部，icons_fix.js ICON_FIX） ---------- */
Object.assign(ICONS, {
  xsa_xunrou: [['...k....', '...k....', '..oooo..', '.obbbbo.', '.owwwwo.', '.orrrro.', '.owwwwo.', '..oooo..'], { k: '#8a7a5a', b: '#3a2418', w: '#d8b070', r: '#8a3a24' }],
  xsa_kengbing: [['........', '..oooo..', '.oyyYyo.', 'oyrYyyro', 'oyyyYyyo', 'oYyryyYo', '.oyyyyo.', '..oooo..'], { y: '#d8a858', Y: '#a8743a', r: '#9a4a32' }],
  xsa_sanniang: [['..w.w...', '...w.w..', '.oooooo.', 'oCrwgrCo', 'oCwrwwCo', 'oCCCCCCo', '.oCCCCo.', '..oooo..'], { C: '#8a5034', r: '#e03a2a', w: '#f0e8d8', g: '#7ab858' }],
  xsa_litang: [['...w..w.', '..w..w..', '.oooooo.', 'oglffglo', 'oblllgbo', '.obbbbo.', '..oooo..', '........'], { l: '#8a9a4a', g: '#4a7a2a', f: '#d8d0c0', b: '#5a4a3a', w: '#c8d8b0' }]
});
const XSA_ICON = {
  xsa_boar: [['................', '................', '................', '..oooooooooooo..', '.oBBBBBBBBBBBBo.', '.obBBBbBBBBbBBo.', '.oWWWWWWWWWWWWo.', '.oRRRrRRRRrRRRo.', '.oWWWwWWWWWWwWo.', '.oRRRRRrRRRRRRo.', '.orRRRRRRRRrRRo.', '.oWWWWWWwWWWWWo.', '.oRRrRRRRRRRRro.', '..oooooooooooo..', '................', '................'],
    { B: '#6a4430', b: '#4a2e20', W: '#f0e2c8', w: '#d8c8a8', R: '#c8564a', r: '#a03a34' }],
  xsa_lifish: [['................', '................', '................', '................', '...........ooo..', '.oo.....oooSSSo.', 'oSSooooSSSSSkSSo', 'oSSSdSSSdSSSSSSo', '.oSSSSdSSSSdSSSo', 'oSSdSSSSdSSSSSo.', 'oSoossssssssoo..', '.o..oooooooo....', '................', '................', '................', '................'],
    { S: '#4a5a32', d: '#1e2416', s: '#8a9460', k: '#e8d060' }],
  xsa_toad: [['................', '.....oooo.......', '....oGGGGo......', '...oGgGGyGo.....', '...oGGyGGGo.....', '...oGgGGGgo.....', '....oGGPGo......', '.....oGPPo......', '......oPPo......', '.......oPPo.....', '........oPPo....', '.......oGGGGo...', '......oGoGoGGo..', '......oo.o.oo...', '................', '................'],
    { G: '#7a8a4a', g: '#5a6a32', y: '#c8b84a', P: '#e8c8b0' }],
  r_xsa_xunrou: [['.......k........', '.......k........', '......kkk.......', '.....oooooo.....', '....obbbbbbo....', '...obBbbbbBbo...', '...owwwwwwwwo...', '...orrRrrrRro...', '...owwwwwwwwo...', '...orRrrrRrro...', '...owwwwwwwwo...', '...obbbbbbbbo...', '....obbbbbbo....', '.....oooooo.....', '................', '................'],
    { k: '#8a7a5a', b: '#3a2418', B: '#5a3a26', w: '#d8b070', r: '#8a3a24', R: '#6a2a1a' }],
  r_xsa_kengbing: [['................', '................', '.....oooooo.....', '...ooyyyyyyoo...', '..oyyYyyyyryyo..', '..oyryyyYyyyyo..', '.oyyyyyyyyyYyyo.', '.oyYyyryyyyyyyo.', '.oyyyyyyYyyryyo.', '.oyyryyyyyyyyYo.', '..oyyyYyyryyyo..', '..oyyyyyyyyyyo..', '...ooyyyyyyoo...', '.....oooooo.....', '................', '................'],
    { y: '#d8a858', Y: '#a8743a', r: '#9a4a32' }],
  r_xsa_sanniang: [['....w...w.......', '.....w...w......', '....w...w.......', '..oooooooooooo..', '.oCCCCCCCCCCCCo.', 'oCwwrwwgwwrwwwCo', 'oCwrrwwwwgwrwwCo', 'oCwwwwrwwwwwgwCo', '.oCCCCCCCCCCCCo.', '.ocCCCCCCCCCCco.', '..ocCCCCCCCCco..', '..occCCCCCCcco..', '...occccccccco..', '....oooooooo....', '................', '................'],
    { C: '#9a5a3a', c: '#6a3a24', r: '#e03a2a', w: '#f0e8d8', g: '#7ab858' }],
  r_xsa_litang: [['.....w....w.....', '....w....w......', '.....w....w.....', '................', '..oooooooooooo..', '.ollllllllllllo.', 'olgllffffllgllo.', 'ollgfffffflglllo', 'olllllllllllgllo', '.obbbbbbbbbbbbo.', '..obbbbbbbbbbo..', '...obbbbbbbbo...', '....oooooooo....', '................', '................', '................'],
    { l: '#8a9a4a', g: '#3a6a22', f: '#e0d8c8', b: '#5a4a3a', w: '#c8d8b0' }]
};
for (const id in XSA_ICON) ICON_FIX[id] = () => fixPX(XSA_ICON[id][0], Object.assign({ o: '#0d0c0a' }, XSA_ICON[id][1]));
