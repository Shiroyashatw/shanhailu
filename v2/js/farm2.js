'use strict';
/* V2-8T 外區田（接在 farm.js 後面）：鎮北、鎮東、鎮南城門外各一處租田（租金、代澆照灰窯原的租田）、七種只在當地種得活的作物與種子、三個地主。
 * 不加存檔欄位：租來的畦照 S.farm.plots，site 是 'bei'｜'dong'｜'nanx'。連作減收在 farm.js（fmTired），畫在 art_fishbook.js。 */

/* ---------- 當地作物：東西都是現成的，只添種子（map：只在那張圖的土裡活得了） ---------- */
const XT_CROP = {
  bsx_jiucai: { n: '山韭', ss: [0, 1, 2], d: 5, y: [3, 4], look: 'tall', p: 2, regrow: 1, map: 'zhenbei' },
  bsx_mei: { n: '寒莓', ss: [2, 3], d: 8, y: [3, 4], look: 'bush', p: 4, cold: 1, map: 'zhenbei' },
  zd_cha: { n: '雲霧茶', ss: [0, 2], d: 9, y: [2, 3], look: 'bush', p: 8, map: 'zhendong' },
  dsx_sun: { n: '竹筍', ss: [0, 3], d: 7, y: [3, 3], look: 'tall', p: 4, cold: 1, map: 'zhendong' },
  dsx_shen: { n: '桑葚', ss: [0, 1], d: 8, y: [3, 4], look: 'bush', p: 3, map: 'zhendong' },
  nsb_cane: { n: '甘蔗', ss: [0, 1], d: 10, y: [3, 4], look: 'tall', p: 4, map: 'zhennan' },
  nsb_jiang: { n: '南薑', ss: [1, 2], d: 8, y: [2, 3], look: 'tall', p: 5, map: 'zhennan' }
};
for (const c in XT_CROP) {
  const C = FM_CROP[c] = XT_CROP[c]; FM_ORDER.push(c);
  ITEMS['seed_' + c] = { n: C.n + '種子', t: 'material', v: Math.max(1, C.p >> 1), w: 0, ic: 'fm_seed_' + c, verb: '下種', desc: `一包，種一畦。只在${MAPS[C.map].name}的土裡活。${C.ss.map(s => FM_SEASON[s]).join('、')}下種，${C.d} 天熟${C.cold ? '，不怕霜' : ''}。` };
}

/* ---------- 三處租田：城外離城門、官道、驛站都隔幾格；一圈矮籬四畦一口井 ---------- */
const XT_SITES = {
  bei: { m: 'zhenbei', n: '鎮北西坡田', who: '苗老埂', def: 'xt_nong_bei', price: 14, cells: [[4, 42], [5, 42], [7, 42], [8, 42]], well: [6, 42], box: [3, 41, 9, 44], gate: [6, 44], sign: [5, 45], at: [4, 45], c: [6, 43] },
  dong: { m: 'zhendong', n: '鎮東西坡田', who: '阮插秧', def: 'xt_nong_dong', price: 16, cells: [[27, 16], [28, 16], [30, 16], [31, 16]], well: [29, 16], box: [26, 15, 32, 18], gate: [26, 17], sign: [25, 18], at: [24, 17], c: [29, 17] },
  nanx: { m: 'zhennan', n: '鎮南東坡田', who: '蔗九叔', def: 'xt_nong_nan', price: 14, cells: [[104, 19], [105, 19], [107, 19], [108, 19]], well: [106, 19], box: [103, 18, 109, 21], gate: [106, 21], sign: [107, 22], at: [105, 23], c: [106, 20] }
};
for (const s in XT_SITES) {
  const T = XT_SITES[s], own = Object.keys(XT_CROP).filter(c => XT_CROP[c].map === T.m).map(c => XT_CROP[c].n);
  T.hire = 1; T.st = `「${T.n}」\n四畦，一畦一季 ${T.price} 兩，可以代澆。\n這裡的土養得活${own.join('、')}。\n—— 要租找${T.who}`;
  FM_SITES[s] = T; (MAPS[T.m].marks || (MAPS[T.m].marks = [])).push([T.n, T.c[0], T.box[1] - 1]);
}

/* ---------- 地主：站在田邊，租田、代澆、賣當地的種子（照老藥農 ks_laonong 補生） ---------- */
const xtNong = (s, n, sex, look, seeds, d) => {
  const T = XT_SITES[s], id = T.def, sh = 'xt_s_' + s;
  DEF[id] = Object.assign({ id, n, role: '種田的', job: 'herb', temper: 'mild', sex, lvl: 3, per: 5, look, lookAsIs: 1, pos: T.at, sched: [[0, T.at[0], T.at[1], 1]], shop: sh }, d);
  SHOPS[sh] = { n: n + '的種子', stock: seeds.map(c => ['seed_' + c, 5, FM_CROP[c].p]).concat([['hoe', 1, 10]]) }; SHOP_CASH[sh] = 60;
  AFF_GIFT[id] = GIFT_JOB.herb || GIFT_JOB.drifter;
};
xtNong('bei', '苗老埂', 'm', { head: 'furcap', hat: '#7a5a3a', hair: '#c8c4bc', skin: 2, body: 'short', cloth: '#6a7a8a', pants: '#4a4438', hand: 'hoe', beardStyle: 'long', wrinkle: 1 }, ['bsx_jiucai', 'bsx_mei', 'radish', 'cabbage'], {
  lines: ['這土凍半年，只養得活山韭跟寒莓。', '韭菜割了還長，寒莓下霜才甜。', '一畦一季十四兩，井就在籬笆裡。', '懶得天天來？一畦一天一兩，我澆。', '老種一樣，土會乏。換一種就回來了。'],
  warm: ['你種的那畦，我多看了兩眼，長得好。', '寒莓熟了先嘗一顆，別告訴我孫女。'] });
xtNong('dong', '阮插秧', 'f', { head: 'douli', hair: '#2a2622', skin: 2, body: 'short', cloth: '#7aa06a', pants: '#4a5a4a', hand: 'basket', fem: 1, blush: 1 }, ['zd_cha', 'dsx_sun', 'dsx_shen', 'ye_cai', 'soybean'], {
  lines: ['茶要霧養，這片坡的霧剛剛好。', '筍要趁冒尖就挖，隔天就老了。', '一畦一季十六兩，籬笆是我自己編的。', '桑葚熟了會染手，三天洗不掉。', '我爹給我取這名字，我偏種茶。'],
  warm: ['下回來，我泡今年的頭一壺給你。', '你的手有繭了，像個種田的了。'] });
xtNong('nanx', '蔗九叔', 'm', { head: 'band', hair: '#2a2420', skin: 3, body: 'vest', cloth: '#c8883a', pants: '#5a4a3a', hand: 'hoe', beardStyle: 'stubble' }, ['nsb_cane', 'nsb_jiang', 'chili', 'ginger'], {
  lines: ['紅土曬得燙腳，甘蔗就愛這個。', '南薑要捨得等，挖早了不衝。', '一畦一季十四兩，水隨你打。', '甘蔗啃完，渣別丟我井裡。', '我排行第九，前面八個都嫌熱走了。'],
  warm: ['這節最甜，給你留的，坐下來啃。', '你來得勤，土都認得你的腳步了。'] });
Object.assign(LN_NP, lnBook({
  xt_nong_bei: { 'wx.snow': '下雪好，雪蓋著，蟲就凍死了。', 'wx.rain': '下雨了，今天省了兩桶水。', winter: '冬天還有寒莓能種，閒不住的。', dawn: '起這麼早？地比你還早醒。', night: '夜裡土硬得敲得響，明天再來。', autumn: '秋天寒莓下種，趕在封凍前長根。' },
  xt_nong_dong: { 'wx.fog': '起霧了，茶葉這時候最香。', 'wx.rain': '下雨筍長得快，明天記得來看。', spring: '開春茶、筍、桑葚都能下種，忙死人。', dusk: '收工囉，露水要下來了。', night: '晚上別進田，踩斷茶枝我會哭。', winter: '冬筍埋在土裡，要用腳去探。' },
  xt_nong_nan: { 'wx.rain': '這雨一沖，紅土黏得拔不出腳。', 'wx.clear': '日頭這麼毒，先到籬笆邊喘口氣。', summer: '夏天甘蔗跟南薑都種得，趁早。', noon: '正午別下田，會曬暈的。', autumn: '秋天涼一點，南薑正好下種。', night: '晚上蚊子比甘蔗還多，早點回去。' }
}));
WK_SYNC.push(() => {
  if (!S || !P || P._away) return;
  for (const s in XT_SITES) { const T = XT_SITES[s]; if (T.m !== mapId() || S.ents.some(e => e.def === T.def)) continue; const e = mkNpc(DEF[T.def]); S.ents.push(e); placeNear(e, T.at[0], T.at[1]); }
});

/* ---------- 說明「種田」、田分頁還沒有田時 ---------- */
{ const H0 = helpPages; helpPages = function () { return H0().map(([a, h]) => [a, a === '種田' ? h.replace('租約到季末，', '鎮北、鎮東、鎮南城外也有田，牌子上寫著只在當地種得活的作物。租約到季末，').replace('有沒有事。只能看', '有沒有事。只能看。同一畦連種同一種，第三次起收成少一成，換種就回來') : h]); }; }
{ const F0 = farmTabHTML; farmTabHTML = function () { return F0().replace('<br>開荒：', '、鎮北・鎮東・鎮南城外的田（各 4 畦）。<br>開荒：'); }; }
