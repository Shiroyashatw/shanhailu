'use strict';
/* 第 36 批 VE：崑崙丘・三危的吃的。
 * 魚（三危的雪水溪）：霧鱒、冷水石斑、鰠魚（夜裡或下雨才咬；兵忌釣）。
 * 肉：土螻肉、雪豹肉、披蓑獸肉（剝取時給本地的肉，beast.js meatId）。
 * 採的：沙棠果（崑崙遺址）、薲草（朝聖路、三危遠望）、丹木實（三危遠望，稀有）、崖耳（望霧崖、三危峰）。
 * 菜：薲草土螻湯（解乏）、沙棠蜜餞（抗紅霧）、崖耳燉雪豹（禦寒）、雪茶泡軍糧（窮吃法）。
 * 下廚：崑崙營伙房的灶（詹雲帆在才借得）、三危寮房的茶灶（老岑在才借得）。圖示、採集點的圖在 art_klx.js。 */
const KLX_FOOD = {
  klx_wuzun: { n: '霧鱒', t: 'material', v: 4, w: 1, desc: '三危雪水溪裡的鱒，背上一排白點，像沾了霧。肉細，煮湯最好。' },
  klx_banyu: { n: '冷水石斑', t: 'material', v: 6, w: 1, desc: '躲在溪底石頭縫的石斑，身上黑斑。白天才咬鉤，肉緊，曬乾了放得久。' },
  klx_sao: { n: '鰠魚', t: 'material', v: 16, w: 2, gift: 5, desc: '形如鱣，夜裡或下雨才上來。書上說牠一動就有大兵，營裡的兵不釣、也不吃。' },
  klx_tulou: { n: '土螻肉', t: 'material', v: 4, w: 1, desc: '四角羊形、吃人的土螻身上割的肉，羶。營裡的兵說：牠吃我們，我們吃回來。' },
  klx_bao: { n: '雪豹肉', t: 'material', v: 6, w: 1, desc: '三危雪豹的肉，細而淡。獵戶阿岱不吃豹，打了只賣。' },
  klx_ao: { n: '披蓑獸肉', t: 'material', v: 9, w: 2, desc: '披蓑獸一身長毛底下的肉，肥膘有兩指厚。一塊夠一屋子吃。' },
  klx_shatang: { n: '沙棠果', t: 'food', v: 3, w: 0, sat: 8, fat: -3, desc: '崑崙遺址的沙棠，黃花赤實，味如李而無核。書上說吃了不溺。' },
  klx_pincao: { n: '薲草', t: 'food', v: 2, w: 0, sat: 4, fat: -8, desc: '狀如葵、味如蔥的野草，嚼了解乏。伙房煮湯缺它不香。' },
  klx_danmu: { n: '丹木實', t: 'food', v: 8, w: 0, sat: 40, desc: '丹木的紅實，甜得像飴糖。一粒頂半天，可惜不是天天結。' },
  klx_yaer: { n: '崖耳', t: 'material', v: 4, w: 0, desc: '三危崖壁石縫長的褐菌，一疊一疊像耳朵。生吃苦澀，燉了才軟。' }
};
for (const id in KLX_FOOD) {
  const I = KLX_FOOD[id]; ITEMS[id] = Object.assign({ ic: id }, I);
  SHL_DATA.ITEMS[id] = { name: I.n, g: I.n[0], wt: I.w, type: 'mat', desc: I.desc };
}
Object.assign(SHL_DATA.ITEM_CLASS, { klx_wuzun: 'beast', klx_banyu: 'beast', klx_sao: 'beast', klx_tulou: 'beast', klx_bao: 'beast', klx_ao: 'beast',
  klx_shatang: 'crop', klx_danmu: 'crop', klx_pincao: 'herb', klx_yaer: 'herb' });
// 味性（沒登記的不能下鍋）；本區原有的崖蜜、雪茶、軍糧也補上
Object.assign(CK.peng.mats, {
  klx_wuzun: [['xian', 2], ['bao', 1]], klx_banyu: [['xian', 3]], klx_sao: [['bu', 2], ['xian', 2]],
  klx_tulou: [['bao', 3], ['nuan', 1], ['ni', 1]], klx_bao: [['bao', 2], ['bu', 2]], klx_ao: [['bao', 3], ['ni', 2]],
  klx_shatang: [['liang', 1], ['xian', 1]], klx_pincao: [['xian', 1], ['nuan', 1]], klx_danmu: [['bao', 2], ['bu', 1]], klx_yaer: [['xian', 2], ['bu', 1]]
});
for (const [id, m] of [['sw3_honey', [['bu', 1], ['bao', 1]]], ['sw3_tea', [['nuan', 2]]], ['kl_ration', [['bao', 3]]]]) if (!CK.peng.mats[id]) CK.peng.mats[id] = m;
// 生吃鬧肚子、魚湯的魚、燉肉的肉、風乾
for (const id of ['klx_wuzun', 'klx_banyu', 'klx_sao']) { SICK_RAW[id] = SICK_RAW.river_fish; FEEL_RAW.push(id); CK_FISH.push(id); FISH_SELL.add(id); }
for (const id of ['klx_tulou', 'klx_bao', 'klx_ao']) { SICK_RAW[id] = SICK_RAW.meat; FEEL_RAW.push(id); CK_MEAT.push(id); }
Object.assign(DRY_IN, { klx_wuzun: ['fish', 1], klx_banyu: ['fish', 1], klx_tulou: ['meat', 1], klx_ao: ['meat', 1] });

/* ---------- 魚：三危的雪水溪（溪在 map_sanwei.js 的 buildSanwei 挖） ---------- */
FISH_WATER.sanwei = 'klx_creek';
Object.assign(FISH_KINDS, {
  klx_wuzun: { w: 30, xp: 4, ok: c => c.kind === 'klx_creek' },
  klx_banyu: { w: 25, xp: 6, ok: c => c.kind === 'klx_creek' && !c.night },
  klx_sao: { w: 10, xp: 12, big: { d: 4, r: 5, dash: 0.35 }, ok: c => c.kind === 'klx_creek' && (c.night || c.rain) }
});

/* ---------- 肉：剝下來是本地的肉 ---------- */
Object.assign(FOE.kl_tulou, { meatId: 'klx_tulou' }); Object.assign(FOE.sw3_bao, { meatId: 'klx_bao' }); Object.assign(FOE.sw3_ao, { meatId: 'klx_ao' });

/* ---------- 採的 ---------- */
Object.assign(GN, {
  [O.GN_KLX_SHATANG]: { item: 'klx_shatang', kind: 'herb' },
  [O.GN_KLX_PINCAO]: { item: 'klx_pincao', kind: 'herb' },
  [O.GN_KLX_DANMU]: { item: 'klx_danmu', kind: 'herb', when: { chance: 0.5 } },
  [O.GN_KLX_YAER]: { item: 'klx_yaer', kind: 'herb' }
});
KL_LAYOUT['崑崙遺址'].push([O.GN_KLX_SHATANG, 3]); KL_LAYOUT['朝聖路・崑崙段'].push([O.GN_KLX_PINCAO, 3]);
KL_LAYOUT['三危遠望'].push([O.GN_KLX_PINCAO, 1], [O.GN_KLX_DANMU, 1]);
SW3_LAYOUT['望霧崖'].push([O.GN_KLX_YAER, 2]); SW3_LAYOUT['三危峰'].push([O.GN_KLX_YAER, 1]);

/* ---------- 菜 ---------- */
const KLX_DISH = [
  ['r_klx_tang', '薲草土螻湯', '螻', { main: null, min: 0, method: 'zhu', mats: { klx_tulou: 1, klx_pincao: 1 }, items: { klx_tulou: 1, klx_pincao: 1 }, src: CK_SELF },
    { sat: 55, heal: 15, fat: -30, cold: -10, v: 9, desc: '詹雲帆的那一鍋：土螻肉燉爛，起鍋撒一把薲草。羶味壓下去，喝完腿就不酸了。' }],
  ['r_klx_mijian', '沙棠蜜餞', '棠', { main: null, min: 0, method: 'zhu', mats: { klx_shatang: 2, sw3_honey: 1 }, items: { klx_shatang: 2, sw3_honey: 1 }, yield: 2, src: CK_SELF },
    { sat: 15, fat: -5, v: 6, eff: '紅霧侵蝕剩兩成五・2 小時', desc: '沙棠果用崖蜜熬透。含一顆進霧，2 小時裡紅霧沾不太上身。' }],
  ['r_klx_dun', '崖耳燉雪豹', '豹', { main: null, min: 0, method: 'zhu', mats: { klx_bao: 1, klx_yaer: 1 }, items: { klx_bao: 1, klx_yaer: 1 }, src: CK_SELF },
    { sat: 50, heal: 20, cold: -35, v: 10, desc: '老岑的燉罐：雪豹肉和崖耳煨一下午。上三危峰前喝一碗，風就吹不透。' }],
  ['r_klx_paofan', '雪茶泡軍糧', '泡', { main: null, min: 0, method: 'zhu', mats: { kl_ration: 1, sw3_tea: 1 }, items: { kl_ration: 1, sw3_tea: 1 }, src: CK_SELF },
    { sat: 50, fat: -12, cold: -10, v: 4, desc: '軍糧掰碎了，沖一碗滾燙的雪茶。窮吃法，兵和鴉衛都這麼吃。' }]
];
KLX_DISH.forEach(ckDish);
// 沙棠蜜餞：吃下去兩小時紅霧的侵蝕只剩兩成五（跟驅霧香同一個 ward，取久的那個）
const KLX_WARD = 120;
{ const U0 = useItem; useItem = function (idx) {
  const it = P.inv[idx]; if (!it || it.id !== 'r_klx_mijian') return U0(idx);
  const n0 = countItem('r_klx_mijian'); U0(idx); if (countItem('r_klx_mijian') >= n0) return;
  const s = klSt(); s.ward = Math.max(s.ward || 0, S.t + KLX_WARD); log('蜜裡的酸味一直衝到鼻子。2 小時內紅霧的侵蝕只剩兩成五。', 'good'); UI.refresh();
}; }

/* ---------- 店裡賣、特產 ---------- */
SHOPS.kl_mess.stock.push(['r_klx_paofan', 4, 5], ['r_klx_tang', 3, 10]);
SHOPS.sw3_mess.stock.push(['r_klx_dun', 2, 12]);
SHOPS.sw3_honeyshop.stock.push(['r_klx_mijian', 4, 7], ['klx_shatang', 4, 3]);
// 薲草土螻湯：詹雲帆的心事了了才天天煮（klx_heart.js）
{ const F0 = shelfOk; shelfOk = function (sh, id, t) { return sh === 'kl_mess' && id === 'r_klx_tang' ? !!(S && S.flags && S.flags.klx_tang) : F0(sh, id, t); }; }
MAPS.kunlun.spec.push('klx_shatang', 'klx_danmu', 'klx_tulou');
MAPS.sanwei.spec.push('klx_sao', 'klx_yaer', 'klx_banyu');

/* ---------- 下廚：伙房的灶、寮房的茶灶 ---------- */
const KLX_STOVE = {
  klx_mess: { map: 'kunlun', at: [[70, 33], [72, 33]], who: 'kl_cook', name: '伙房的灶' },
  klx_tea: { map: 'sanwei', at: [[24, 24]], who: 'sw3_cook', name: '寮房的茶灶' }
};
PLACE_ST.peng.klx_mess = 'inn'; PLACE_ST.peng.klx_tea = 'inn';
function klxCookWhy(pl) {
  const st = KLX_STOVE[pl], e = S.ents.find(x => x.k === 'npc' && x.def === st.who);
  if (!e || e.dead || e.ko > S.t || e.st !== 'n' || mdist(e, P) > 6) return `${DEF[st.who].n}不在灶邊，借不了`;
  return '';
}
{ const CS0 = craftStation; craftStation = function (c) {
  if (!KLX_STOVE[c.place]) return CS0(c);
  const st = CS0(Object.assign({}, c, { place: 'hy_inn' }));
  return Object.assign(st, { name: KLX_STOVE[c.place].name, fee: 0, methods: ['kao', 'zhu', 'xun'], why: klxCookWhy(c.place) });
}; }
const klxStoveAt = (x, y) => Object.keys(KLX_STOVE).find(p => KLX_STOVE[p].map === mapId() && KLX_STOVE[p].at.some(a => a[0] === x && a[1] === y)) || null;
{ const CO0 = craftObj; craftObj = function (x, y, o) {
  const pl = (o === O.STOVE || o === O.POT) && klxStoveAt(x, y);
  if (pl) { craftPanel('peng', pl); return true; }
  return CO0(x, y, o);
}; }
/* 提示列：營裡的灶不在哪棟房子裡，hint.js 認不出來，這裡補上「烹食」 */
{ const OH0 = objHint; objHint = function (k) {
  const pl = (OB[k] === O.STOVE || OB[k] === O.POT) && klxStoveAt(k % MW, (k / MW) | 0);
  return pl ? { how: '撞上去', act: '烹食', t: '', st: KLX_STOVE[pl].name, off: false, need: klxCookWhy(pl) } : OH0(k);
}; }
