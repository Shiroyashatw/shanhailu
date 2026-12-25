'use strict';
/* V2-9V 外區特產的風乾與各地吃食的好處（docs/specs/batch48/b48_9V.md）。畫在 art_food2.js。
 * 一、乾貨：YV_DRY 一列一樣；生料登記進 DRY_IN（多了菇、果、菜三類），收下來是什麼看 YV_OUT。西山的五種照舊。
 * 二、六區曬法：yvReg(圖) 查區，包 dryRate／dryDawn／dryHour；天氣一律用那張圖的（dry.js 一小時一小時算）。
 * 三、公用曬架：YV_PUB 八座，掛過東西才寫進 S.dry.racks（own 'pub'，夜裡沒人叼）；沒用過的不進存檔。
 * 四、吃食的好處：P.yv = [{ id 吃了什麼, u 到幾時 }]，最多兩筆；數值的鍵照 gear2.js（rc rf rt li fg acc cr spd dry），xxSum 加上去就到處有用。
 *     原本就有的限時好處（燒酒、熱湯、蜜餞…）也記一筆，擠掉時把它原來的欄位清掉。
 * 存檔：S.dry 的架上一份多了 ch 烘焦、o 乾了幾小時；架子多了 smoke 燻到幾時。都是用到才寫。 */
const YV = {
  hours: { shroom: 18, fruit: 24, veg: 16 },
  bs: { frost: 1.25, cold: 6 },                       // 冬天（和整年冰封的寒淵）：雪天、夜裡都照這個快慢；不霉不生蛆
  ds: { mold: 0.4, shed: 0.35, smoke: 0.9, wood: 2, smokeH: 12 },   // 淋了雨四成霉；棚下雨天也乾一點；煙燻一次十二小時
  nb: { rate: 1.6, warn: 12, over: 24 },              // 地熱日夜一樣快；乾了過一天就烘焦
  nn: { rate: 0.8, mold: 0.25, salt: 0.08 },          // 每天清晨返潮：沒抹鹽、只抹鹽；加辣的不會
  kl: { rate: 1.5, gust: 0.12 },                      // 大風的每個小時吹走一份的機會（曬到一半以上的才輕得吹得走）
  hw: { rate: 1.1, mold: 0.25, brine: 4 },            // 沒浸鹽滷的海風裡會潮；一份粗鹽化一桶滷，浸四份
  max: 2
};
Object.assign(DRYC.hours, YV.hours);
Object.assign(DRY_KIND, { shroom: ['g', '菇'], fruit: ['o', '果'], veg: ['v', '菜'] });

/* ---------- 乾貨：[id, 名, 字, 類, { 生料: 出幾份 }, 產地的圖, 價, 重, 飽, 說明] ---------- */
const YV_DRY = [
  ['yv_lang', '雪狼肉乾', '狼', 'meat', { bsx_langrou: 1 }, ['zhenbei'], 9, .5, 30, '北風裡掛硬的狼肉，越嚼越香。'],
  ['yv_zhu', '諸懷肉脯', '懷', 'meat', { bsx_zhurou: 2 }, ['danhu'], 10, .5, 32, '諸懷肉切大片掛乾，一片頂一頓。'],
  ['yv_shou', '海獸肉乾', '獸', 'meat', { bsx_shourou: 1 }, ['hanyuan'], 10, .5, 32, '帶一層白脂的深紅肉乾，吃了身子熱。'],
  ['yv_xue', '雪魚乾', '雪', 'fish', { bsx_hua: 1, dh_zun: 1 }, ['danhu', 'zhenbei'], 9, .3, 22, '凍著風乾的魚，肉像雪一樣一層層。'],
  ['yv_yi', '鮨魚鯗', '鮨', 'fish', { bsx_yi: 2, dh_huang: 2 }, ['hanyuan'], 11, .3, 24, '大魚剖開掛乾，蒸了滿屋子香。'],
  ['yv_mei', '寒莓乾', '莓', 'fruit', { bsx_mei: 1 }, ['zhenbei'], 4, 0, 8, '凍過再乾的莓子，酸得瞇眼。'],
  ['yv_jiu', '醃山韭', '韭', 'veg', { bsx_jiucai: 1 }, ['danhu'], 4, 0, 6, '晾軟了壓進罈裡，一整冬配飯。'],
  ['yv_xunrou', '松煙燻肉', '燻', 'meat', { dsx_congrou: 1, dsx_qiurou: 1, dsx_lingrou: 1 }, ['miaoqun', 'zhendong'], 9, .5, 30, '松枝慢慢燻乾的，一股松脂味。'],
  ['yv_haixiang', '東海鯗', '鯗', 'fish', { dsx_zhen: 1, dsx_yong: 2, dsx_zhuxi: 1 }, ['zhendong'], 7, .3, 22, '趁雨停搶著曬的，金黃，帶甜。'],
  ['yv_zhubie', '珠蟞魚乾', '珠', 'fish', { dsx_zhubie: 2 }, ['zhendong'], 15, .3, 24, '六隻腳都曬乾了，酸酸甜甜。'],
  ['yv_sun', '筍乾', '筍', 'veg', { dsx_sun: 1, dsx_jiao: 1, nsa_rzsun: 1 }, ['miaoqun', 'ganyuan'], 5, .2, 8, '泡一夜就活過來，燉肉最香。'],
  ['yv_xun', '乾香蕈', '蕈', 'shroom', { dsx_xun: 1 }, ['miaoqun'], 7, 0, 8, '曬過的比鮮的還香，湯裡丟兩朵。'],
  ['yv_shen', '桑葚乾', '葚', 'fruit', { dsx_shen: 1 }, ['zhendong'], 4, 0, 9, '紫黑的一小把，甜，黏牙。'],
  ['yv_shu', '火鼠肉乾', '鼠', 'meat', { nsa_shurou: 1 }, ['yanzhou'], 9, .4, 28, '地火口上烘的，乾得會碎。'],
  ['yv_jiaor', '虎蛟肉乾', '蛟', 'meat', { nsa_jiaorou: 2 }, ['ganyuan'], 8, .5, 30, '虎紋還在，有嚼勁。弓房的人愛帶。'],
  ['yv_niao', '炙鳥脯', '鳥', 'meat', { nsa_guanrou: 1, nsa_goose: 2 }, ['qingqiu', 'ganyuan'], 8, .4, 28, '鳥胸肉壓平烘乾，皮是脆的。'],
  ['yv_xiyu', '溪魚乾', '溪', 'fish', { nsa_lu: 2, nsa_riban: 1, qq2_ru: 1 }, ['qingqiu', 'ganyuan'], 10, .3, 22, '南山溪裡的魚，曬成橘紅色。'],
  ['yv_xia', '蝦乾', '蝦', 'fish', { nsa_xia: 1 }, ['yanzhou'], 6, 0, 10, '曬得又紅又彎，一把就鮮一鍋。'],
  ['yv_yan', '棪木果脯', '棪', 'fruit', { qq2_fruit: 1 }, ['qingqiu'], 5, 0, 12, '壓扁了曬，紅得透光。'],
  ['yv_jiao', '乾火椒', '椒', 'veg', { nsa_huojiao: 1 }, ['yanzhou'], 5, 0, 1, '曬透的火椒，一搓就碎。醃肉不怕潮。'],
  ['yv_ban', '石斑鯗', '斑', 'fish', { nsb_banyu: 1 }, ['zhaoyao'], 9, .3, 24, '石斑剖開壓平，斑點還看得見。'],
  ['yv_wen', '文鰩魚乾', '鰩', 'fish', { nsb_wenyao: 2 }, ['zhaoyao'], 12, .3, 24, '翅膀攤著曬的，像要飛起來。'],
  ['yv_la', '辣肉乾', '辣', 'meat', { nsb_cymeat: 1, nsb_hhmeat: 2 }, ['zhennan'], 10, .5, 30, '紅通通的，吃一口找水喝。'],
  ['yv_she', '蛇肉乾', '蛇', 'meat', { nsb_shed: 1, nsb_seasnake: 1 }, ['zhaoyao'], 8, .2, 20, '一圈一圈盤著曬，煲湯用。'],
  ['yv_li', '蠔乾', '蠔', 'fish', { nsb_oyster: 1 }, ['zhaoyao'], 6, 0, 10, '海蠣曬到出油，鮮得很。'],
  ['yv_hai', '海菜乾', '菜', 'veg', { nsb_haicai: 1 }, ['zhaoyao'], 4, 0, 6, '紮成一捆的海菜，下鍋就散開。'],
  ['yv_jiaob', '芭蕉乾', '蕉', 'fruit', { nsb_jiao: 1 }, ['zhaoyao'], 5, .2, 14, '切片曬乾，甜，軟中帶韌。'],
  ['yv_wu', '霧鱒乾', '霧', 'fish', { klx_wuzun: 1, klx_banyu: 1 }, ['kunlun', 'sanwei'], 8, .3, 22, '風一吹就乾，掛著叮噹響。'],
  ['yv_sao', '鰠魚乾', '鰠', 'fish', { klx_sao: 2 }, ['sanwei'], 12, .3, 24, '三危老人過冬才拿出來的魚。'],
  ['yv_tu', '風乾土螻肉', '螻', 'meat', { klx_tulou: 1, klx_ao: 2 }, ['kunlun'], 9, .5, 30, '山風吹乾的，羶味也吹掉了。'],
  ['yv_bao', '雪豹肉乾', '豹', 'meat', { klx_bao: 1 }, ['sanwei'], 10, .4, 30, '瘦，硬，揣在懷裡化開再嚼。'],
  ['yv_ya', '乾崖耳', '耳', 'shroom', { klx_yaer: 1 }, ['sanwei'], 7, 0, 8, '縮成指甲大，泡開有巴掌大。'],
  ['yv_st', '沙棠果乾', '棠', 'fruit', { klx_shatang: 1 }, ['kunlun'], 5, 0, 11, '沒有核，整顆曬成一團蜜。'],
  ['yv_eel', '滷鱔乾', '鱔', 'fish', { hwx_eel: 1, hs2_inkfish: 1 }, ['heishui'], 9, .3, 24, '浸過鹽滷再掛，黑得發亮。'],
  ['yv_fei', '鹹飛魚', '飛', 'fish', { hwx_flyfish: 1 }, ['qigong'], 7, .3, 22, '翅膀剪下來另外曬，鹹，下飯。'],
  ['yv_you', '魷乾', '魷', 'fish', { hwx_squid: 1 }, ['sanshen'], 8, .2, 20, '壓得扁扁的，火上一燎就捲。'],
  ['yv_bf', '並封臘肉', '封', 'meat', { hwx_bfmeat: 1 }, ['qigong'], 12, .5, 34, '兩頭都是頭，中間這塊最肥。'],
  ['yv_xie', '蟹肉乾', '蟹', 'fish', { hwx_crab: 1 }, ['sanshen'], 8, .2, 18, '一絲一絲的蟹肉，熬粥極鮮。'],
  ['yv_zi', '紫藻餅', '藻', 'veg', { hwx_kelp: 1 }, ['qigong'], 4, 0, 6, '海藻攤成薄餅曬，對光是紫的。'],
  ['yv_ju', '酸橘乾', '橘', 'fruit', { hwx_orange: 1 }, ['qigong'], 4, 0, 8, '切片曬乾，船上的人含著不暈。']
];
const YV_OUT = {}, YV_GOODS = YV_DRY.map(r => r[0]);
for (const [id, n, g, kind, raws, maps, v, w, sat, desc] of YV_DRY) {
  const r0 = Object.keys(raws)[0], mats = CK.peng.mats[r0], cls = SHL_DATA.ITEM_CLASS[r0] || (kind === 'meat' || kind === 'fish' ? 'beast' : 'crop');
  ITEMS[id] = { n, t: 'food', v, w, sat, ic: id, desc };
  SHL_DATA.ITEMS[id] = { name: n, g, wt: w, stack: 20, type: 'food', desc };
  SHL_DATA.ITEM_CLASS[id] = cls;
  CK.peng.mats[id] = (mats || [['liang', 1]]).map(q => q.slice());
  for (const raw in raws) { if (!ITEMS[raw]) continue; DRY_IN[raw] = [kind, raws[raw]]; YV_OUT[raw] = [id, raws[raw]]; }
  for (const m of maps) MAPS[m].spec.push(id);
}
Object.assign(ITEMS, {
  yv_mocai: { n: '霉掉的果菜', t: 'material', v: 0, w: 0, ic: 'yv_mocai', verb: '埋進田裡', desc: '長了白毛的菇果菜，不能吃。當餌，或埋進田裡漚肥。' },
  yv_char: { n: '烘焦的渣', t: 'material', v: 0, w: 0.2, ic: 'yv_char', verb: '埋進田裡', desc: '在地火上烘過頭，一捏就碎。埋進田裡漚肥。' }
});
DRY_GOODS.push(...YV_GOODS); DRY_MOLD.push('yv_mocai', 'yv_char');
SHOPS.hy_fish.only.push(...YV_GOODS);

/* ---------- 六區 ---------- */
const YV_REG = {};
for (const [r, ms] of Object.entries({ bs: 'danhu zhenbei hanyuan', ds: 'miaoqun fusang zhendong', nb: 'yanzhou ganyuan', nn: 'zhaoyao zhennan', kl: 'kunlun sanwei', hw: 'heishui qigong sanshen' })) for (const m of ms.split(' ')) YV_REG[m] = r;
// shortcut: 青丘沒有地火口、也不靠海，照灰窯原那樣曬；哪天青丘要有自己的曬法再加一區
const yvReg = (m) => YV_REG[m] || '';
const yvFrost = (m, t) => yvReg(m) === 'bs' && (SHL_TIME.seasonOf(t) === 3 || (MAPS[m].cold || 0) >= YV.bs.cold);
const yvShed = (r) => !!r && (r.own === 'pub' || r.own === 'home');   // 東山的公用架有棚、家裡的掛在簷下
const yvSmoke = (r, t) => !!r && r.smoke > t;
{ const F0 = dryRate; dryRate = function (m, t, r) {
  const v = F0(m, t), g = yvReg(m);
  if (yvFrost(m, t)) return Math.max(v, YV.bs.frost);
  if (g === 'ds') return Math.max(v, yvSmoke(r, t) ? YV.ds.smoke : yvShed(r) ? YV.ds.shed : 0);
  if (g === 'nb') return Math.max(v, YV.nb.rate);
  return YV[g] && YV[g].rate ? v * YV[g].rate : v;
}; }
{ const F0 = dryDawn; dryDawn = function (r, t) {
  const g = yvReg(r.m); if (!g) return F0(r, t);
  const frost = yvFrost(r.m, t), dry = frost || g === 'nb' || (g === 'ds' && (yvShed(r) || yvSmoke(r, t - 360))), M = DRYC.mold, G = DRYC.maggot;
  if (dry) for (const s of r.slots) s.wet = 0;
  if (g === 'nn' || g === 'hw') for (const s of r.slots) {
    if (s.st || s.salt === 2 || (g === 'hw' && s.salt)) continue;
    if (dryRnd() < (s.salt ? YV.nn.salt : YV[g].mold)) { s.st = 'mold'; dryNews(r, g === 'nn' ? `夜裡返潮，一份${ITEMS[s.id].n}發霉了。` : `海風帶潮，一份沒浸滷的${ITEMS[s.id].n}霉了。`, 'bad'); }
  }
  if (g === 'ds') DRYC.mold = YV.ds.mold; if (frost || g === 'nb') DRYC.maggot = {};
  try { return F0(r, t); } finally { DRYC.mold = M; DRYC.maggot = G; }
}; }
{ const F0 = dryHour; dryHour = function (t) {
  F0(t);
  for (const r of dryS().racks) {
    const g = yvReg(r.m); if (!r.slots.length) continue;
    if (g === 'nb') {
      let w = 0, c = 0;
      for (const s of r.slots) if (s.st === 'dry') { s.o = (s.o || 0) + 1; if (s.o === YV.nb.warn) w++; if (s.o > YV.nb.over) { s.st = 'mold'; s.ch = 1; c++; } }
      if (w) dryNews(r, `乾透的 ${w} 份還在火口上，再放半天就要烘過頭了。`, 'bad');
      if (c) dryNews(r, `烘過頭了，${c} 份焦成了渣。`, 'bad');
    }
    if (g === 'kl' && sw3Gale(t)) {
      const L = r.slots.filter(s => s.st !== 'mold' && (s.st || s.p >= dryNeedH(s) / 2));
      if (L.length && dryRnd() < YV.kl.gust) { const s = L[Math.floor(dryRnd() * L.length)]; r.slots.splice(r.slots.indexOf(s), 1); dryNews(r, `一陣大風把一份${ITEMS[dryOut(s)[0]].n}吹下山去了。`, 'bad'); }
    }
  }
}; }
{ const F0 = dryOut; dryOut = function (s) {
  if (s.st === 'mold') return s.ch ? ['yv_char', 1] : ['meat', 'fish'].includes(dryKind(s)) ? F0(s) : ['yv_mocai', 1];
  return s.st === 'dry' && YV_OUT[s.id] ? YV_OUT[s.id].slice() : F0(s);
}; }

/* ---------- 掛：南邊抹鹽加辣、海外浸鹽滷、東山添柴煙燻 ---------- */
const YV_HOT = ['chili', 'yv_jiao', 'nsa_huojiao', 'nsb_jiang'];
const yvHot = () => YV_HOT.find(id => countItem(id));
{ const F0 = dryHang; dryHang = function (r, it, salt) {
  const D = dryS(), n0 = r.slots.length, sc0 = D.sc || 0, hot = salt === 2 && yvHot();
  if (salt === 2 && !hot) return log('缺辣的・火椒、乾火椒、南薑或辣椒都行。', 'bad');
  F0(r, it, salt ? 1 : 0); if (r.slots.length <= n0) return;
  if (hot) { takeItems(hot, 1); r.slots[r.slots.length - 1].salt = 2; }
  if (salt && yvReg(r.m) === 'hw' && !sc0) D.sc += YV.hw.brine - 2;
  UI.refresh();
}; }
dryMore.salt = (r) => (yvReg(r.m) === 'hw' ? '浸鹽滷再掛' : '');
dryMore.btns = (r, full) => {
  const g = yvReg(r.m), hang = full !== undefined, h = yvHot();
  if (g === 'nn' && hang) return optHTML({ act: 'hot', label: '抹鹽加辣再掛', extra: h ? `鹽和一份${ITEMS[h].n}・不返潮` : '要火椒、南薑或辣椒', dis: full || !drySaltOk() || !h });
  if (g !== 'ds' || !r.slots.some(s => !s.st)) return '';
  const on = yvSmoke(r, S.t), n = dryWood();
  return optHTML({ act: 'smoke', label: on ? '正在燻' : '添柴煙燻', extra: on ? `還燻 ${Math.ceil((r.smoke - S.t) / 60)} 小時` : `柴 ${YV.ds.wood} 根・${YV.ds.smokeH} 小時不怕雨`, dis: on || n < YV.ds.wood });
};
let YV_R = null;   // 面板開著的那一座
{ const F0 = dryPanel; dryPanel = function (r) { YV_R = r; return F0(r); }; }
dryMore.on = {
  hot() { const it = dryBag()[this.sel[1]]; if (it) dryHang(YV_R, it, 2); },
  smoke() { const dw = Math.min(countItem('wood'), YV.ds.wood); takeItems('wood', dw); takeItems('wood_wet', YV.ds.wood - dw); YV_R.smoke = S.t + YV.ds.smokeH * 60; passTime(5, {}); log(`你在架子底下燜了一小堆火，讓煙慢慢往上爬。${YV.ds.smokeH} 小時內下雨也照乾。`, 'good'); UI.refresh(); }
};
const YV_HOW = {
  bs: '北山：冬天凍著就成，下雪、夜裡都不慢，不霉不生蛆；寒淵整年如此。',
  ds: '東山：雨多，淋了雨隔天清晨四成發霉。公用的架子有棚；野外的添柴煙燻。',
  nb: '炎州一帶：地熱日夜一樣快，不霉。乾了一天內要收，不然烘成渣。',
  nn: '南邊：慢兩成，每天清晨返潮：沒抹鹽 25% 霉、抹鹽 8%，抹鹽加辣就不會。',
  kl: '崑崙：風大，快一半。颳大風時，乾的那幾份可能被吹走，乾了早點收。',
  hw: '海外：沒浸鹽滷的每天清晨 25% 受潮發霉。一份粗鹽化一桶滷，浸四份。'
};
dryMore.note = (r) => (YV_HOW[yvReg(r.m)] ? `<br>${YV_HOW[yvReg(r.m)]}` : '') + (r.slots.concat(dryBag()).some(s => YV.hours[dryKind(s)]) ? `<br>菇 ${YV.hours.shroom}、果 ${YV.hours.fruit}、菜 ${YV.hours.veg} 個晴時辰。` : '');

/* ---------- 公用曬架 ---------- */
const YV_RN = { bs: '凍架', ds: '竹棚曬架', nb: '地火烘架', nn: '朱漆曬架', kl: '風架', hw: '滷水曬架' };
const YV_RO = { bs: O.YV_BS, ds: O.YV_DS, nb: O.YV_NB, nn: O.YV_NN, kl: O.YV_KL, hw: O.YV_HW };
const YV_PUB = { zhenbei: [76, 32], hanyuan: [33, 46], zhendong: [77, 25], yanzhou: [38, 33], zhennan: [76, 29], zhaoyao: [59, 34], sanwei: [14, 25], heishui: [55, 48] };
const yvPubAt = (m, x, y) => dryAt(m, x, y) || { m, x, y, own: 'pub', slots: [], news: [] };
for (const g in YV_RO) {
  const o = YV_RO[g]; ODEF[o] = { n: YV_RN[g], b: true, s: false, l: g === 'nb' ? 3 : 0, t: '', mini: '#8a6a40' };
  ODEF[o].use = (x, y) => { const r = yvPubAt(mapId(), x, y); if (!dryS().racks.includes(r)) dryS().racks.push(r); dryPanel(r); };
  ODEF[o].hint = (k, x, y) => { const r = yvPubAt(mapId(), x, y); return { how: '撞上去', act: r.slots.length ? dryLine(r) : '空的・掛肉魚菇果菜', t: '', st: '公用的，誰都能掛', off: false }; };
}
{ const F0 = dryPut; dryPut = function (id) {
  F0(id); const p = S && YV_PUB[id]; if (!p) return;
  const k = K(...p), o = YV_RO[yvReg(id)]; if (OB[k] && OB[k] !== o && OB[k] !== O.DRY_RACK) return;
  OB[k] = o; OVAR[k] = yvLookIdx(o, dryLook(yvPubAt(id, ...p)));
}; }
// 離開面板時沒掛東西的公用架不留在存檔
{ const F0 = drySync; drySync = function () { if (S && S.dry && S.dry.racks && !(PANEL && YV_R && YV_R.own === 'pub')) S.dry.racks = S.dry.racks.filter(r => r.own !== 'pub' || r.slots.length || (r.news && r.news.length)); F0(); }; }

/* ---------- 吃食的好處 ---------- */
// 一道菜：h 幾小時、m 加什麼（鍵照 gear2.js XX_T；fat 累得慢、heat 熱長得慢、fish 魚咬鉤 都接現成的函式）
const YV_FX = {
  r_bsx_heluo: { h: 4, m: { rc: 20 } }, r_bsx_meizhou: { h: 4, m: { rc: 10 } }, r_bsx_yusheng: { h: 4, m: { fat: 10 } },
  r_dsx_sunrou: { h: 4, m: { spd: 4 } }, r_dsx_shenzhou: { h: 3, m: { rt: 10 } }, r_dsx_zhentang: { h: 3, m: { dry: 1 } }, r_dsx_chafan: { h: 4, m: { li: 1 } }, r_dsx_xunbing: { h: 4, m: { rt: 20 } },
  r_nsa_yangeng: { h: 3, m: { heat: 25 } }, r_nsa_menshu: { h: 4, m: { rf: 15 } }, r_nsa_liangfen: { h: 3, m: { heat: 40 } }, r_nsa_jiaokao: { h: 4, m: { rf: 20 } }, r_nsa_jiaoxia: { h: 4, m: { rc: 15 } }, r_nsa_etang: { h: 4, m: { fat: 10 } },
  r_nsb_zhou: { h: 2, mz: 1 }, r_nsb_shemen: { h: 3, mz: 1 },
  r_klx_tang: { h: 4, m: { fat: 20 } }, r_klx_dun: { h: 4, m: { rc: 15, spd: 3 } }, r_klx_paofan: { h: 3, m: { fg: 1 } },
  r_hwx_puffpot: { h: 4, m: { spd: 4 } }, r_hwx_eelstew: { h: 4, m: { fat: 15 } }, r_hwx_roast: { h: 4, m: { fish: 15 } },
  r_xsa_xunrou: { h: 4, m: { rc: 10 } }, r_xsa_kengbing: { h: 4, m: { li: 1 } }, r_xsb_yanji: { h: 4, m: { fat: 10 } }, r_xsb_maifan: { h: 4, m: { fat: 10 } }, r_xsb_xiatang: { h: 3, m: { fish: 10 } }, r_xsb_daguo: { h: 4, m: { acc: 3 } }, r_xsb_luan: { h: 4, m: { rc: 10 } }, r_lrx_dagou: { h: 4, m: { rc: 15 } },
  // 乾貨做的
  r_yv_bei: { h: 6, m: { rc: 20 } }, r_yv_dong: { h: 6, m: { rt: 20, dry: 1 } }, r_yv_bing: { h: 6, m: { heat: 40 } }, r_yv_lapu: { h: 6, m: { rf: 20 } },
  r_yv_jiang: { h: 3, mz: 1 }, r_yv_cha: { h: 6, m: { fat: 20, rc: 10 } }, r_yv_tang: { h: 6, m: { fish: 15, spd: 4 } }, r_yv_men: { h: 6, m: { spd: 5 } },
  // 族人吃對了口味
  yv_kuafu: { n: '大口肉乾', h: 3, m: { rc: 10 } }, yv_yumin: { n: '海裡的味道', h: 3, m: { spd: 4 } }, yv_yanhuo: { n: '辣得過癮', h: 3, m: { rc: 15 } }
};
// 原本就有的限時好處：讀寫它自己的欄位（吃的照舊、這裡只管「最多兩樣」）
const yvFld = (get, k, eff) => ({ eff, get: () => get()[k] || 0, clr: () => { get()[k] = 0; } });
const YV_JIU = yvFld(() => P, 'dhJiu', '禦寒 +2'), YV_FULL = yvFld(() => zyS(), 'full', '不餓');
const YV_OLD = { r_bsx_langdun: YV_JIU, dh_jiu: YV_JIU, zb_jiu: YV_JIU, bsx_tang: yvFld(() => P, 'bsxTang', '禦寒 +2'), r_nsa_banzun: yvFld(() => P, 'gy2Sun', '命中 +6%'), r_nsa_kaoguan: yvFld(() => P, 'nsaGuan', '看得穿障眼法'),
  r_nsb_fan: YV_FULL, zy_zhuyu: YV_FULL, r_klx_mijian: yvFld(() => klSt(), 'ward', '紅霧侵蝕剩兩成五'), r_xsa_litang: yvFld(() => mzSt(), 'ward', '瘴氣不累積') };
for (const id in YV_FX) if (YV_FX[id].mz) YV_OLD[id] = YV_OLD.r_xsa_litang;
const YV_TX = { fat: '疲累慢 {v}%', heat: '炎州的熱慢 {v}%', fish: '魚咬鉤 +{v}%' };
const yvM = (m) => Object.keys(m).map(k => (YV_TX[k] || XX_T[k]).replace('{v}', m[k])).join('、');
const yvEff = (id) => (YV_OLD[id] ? YV_OLD[id].eff : yvM(YV_FX[id].m));
const yvName = (id) => (ITEMS[id] ? ITEMS[id].n : YV_FX[id].n);
const yvOn = () => (P && P.yv ? P.yv.filter(q => q.u > S.t && (!YV_OLD[q.id] || YV_OLD[q.id].get() === q.u)) : []);   // 欄位被別的事改了（香、泡湯、另一杯酒）就不歸這一口管
function yvSum(k) { let v = 0; if (P && P.yv) for (const q of P.yv) if (q.u > S.t && YV_FX[q.id] && YV_FX[q.id].m) v += YV_FX[q.id].m[k] || 0; return v; }
const yvSame = (a, b) => (YV_OLD[a] || YV_OLD[b] ? YV_OLD[a] === YV_OLD[b] : Object.keys(YV_FX[a].m).some(k => YV_FX[b].m[k]));
function yvEat(id) {
  const X = YV_FX[id], F = YV_OLD[id]; if (!X && !F) return;
  if (X && X.mz) { const s = mzSt(); s.ward = Math.max(s.ward || 0, S.t + X.h * 60); }
  const u = F ? F.get() : S.t + X.h * 60; if (!(u > S.t)) return;
  const L = yvOn().filter(q => !yvSame(q.id, id)); L.push({ id, u });   // 同一種好處不疊，換成剛吃的
  while (L.length > YV.max) { const q = L.shift(); if (YV_OLD[q.id]) YV_OLD[q.id].clr(); log(`肚裡只記得住 ${YV.max} 樣吃食的好處，${yvName(q.id)}的退了。`, 'sys'); }
  P.yv = L; if (X) log(`${yvName(id)}：${X.h} 小時內${yvEff(id)}。`, 'good');
}
{ const F0 = xxSum; xxSum = function (k) { return F0(k) + yvSum(k); }; }
{ const F0 = sickFx; sickFx = function () { const f = F0(), v = yvSum('fat'); if (v) f.fatMult *= 1 - v / 100; return f; }; }
{ const F0 = yzuHeatRate; yzuHeatRate = function () { const v = F0(); return v > 0 ? v * (1 - yvSum('heat') / 100) : v; }; }
{ const F0 = fishBiteP; fishBiteP = function (sp, bait) { return Math.min(FISH.BITE.max, F0(sp, bait) * (1 + yvSum('fish') / 100)); }; }

/* ---------- 各族的口味 ---------- */
const YV_K = (k) => YV_DRY.filter(r => k.split(' ').includes(r[3])).map(r => r[0]);
const YV_BIRD = ['yv_niao', 'r_nsa_kaoguan', 'r_nsa_etang'];
const YV_LIKE = {
  kuafu: { ids: YV_K('meat'), t: '夸父吃肉乾：多飽 10，3 小時抗寒 10%', fn() { P.sat = Math.min(100, P.sat + 10); yvEat('yv_kuafu'); } },
  maomin: { ids: YV_K('shroom fruit'), t: '毛民吃菇果乾：多飽 6、疲累 −8', fn() { P.sat = Math.min(100, P.sat + 6); P.fat = Math.max(0, P.fat - 8); } },
  yanhuo: { ids: ['yv_la', 'yv_jiao', 'r_yv_lapu', 'r_yv_jiang'], t: '厭火人吃辣：寒意 −15，3 小時抗寒 15%', fn() { P.cold = Math.max(0, (P.cold || 0) - 15); yvEat('yv_yanhuo'); } },
  yumin: { ids: ['yv_hai', 'yv_zi', 'yv_wen', 'yv_fei'], t: '羽民吃海味乾：3 小時腳程 +4%', fn() { yvEat('yv_yumin'); } },
  fox: { ids: ['yv_niao'], t: '狐民吃鳥脯：疲累 −12', fn() { P.fat = Math.max(0, P.fat - 12); } }
};
const YV_HATE = { yumin: [YV_BIRD, '羽民不吃有羽毛的。'] };
{ const F0 = useItem; useItem = function (idx) {
  const it = P.inv[idx], id = it && it.id, H = YV_HATE[P.race];
  if (H && H[0].includes(id)) return log(H[1], 'bad');
  const n0 = id ? countItem(id) : 0, r = F0(idx);
  if (!S || S.over || !id || countItem(id) >= n0) return r;
  yvEat(id); const K0 = YV_LIKE[P.race]; if (K0 && K0.ids.includes(id)) { K0.fn(); log(K0.t + '。', 'good'); }
  UI.refresh(); return r;
}; }
XO_SAY.kuafu.any.push('肉乾要整片的，切小了沒嚼頭。'); XO_SAY.maomin.any.push('菇曬乾了才香，鮮的水味重。'); XO_SAY.yanhuo.any.push('肉乾不抹辣，跟嚼木頭一樣。'); XO_SAY.yumin.any.push('海菜乾，好。有羽毛的，不吃。'); XO_SAY.fox.any.push('鳥脯要皮脆的，差一點都不行。');

/* ---------- 乾貨做的菜（放不壞，出門帶） ---------- */
const YV_RICE = ['millet', 'zd_mi', 'zb_zhuan'];
for (const r of [
  ['r_yv_bei', '肉乾炒麵湯', '炒', { anyOf: [['yv_lang', 'yv_zhu', 'yv_shou'], YV_RICE] }, { sat: 50, cold: -20, v: 11, desc: '肉乾掰碎拌炒麵，熱水一沖。北山人出門都帶。' }],
  ['r_yv_men', '韭香魚乾燜', '燜', { anyOf: [['yv_xue', 'yv_yi', 'yv_wu', 'yv_sao'], ['yv_jiu', 'bsx_jiucai', 'yv_ya']] }, { sat: 40, heal: 8, v: 14, desc: '魚乾泡軟了燜，汁收得亮亮的。走長路前吃。' }],
  ['r_yv_dong', '筍蕈乾湯', '蕈', { items: { yv_sun: 1, yv_xun: 1 } }, { sat: 30, heal: 8, v: 13, desc: '筍乾和香蕈泡一夜再熬。東山人說雷都繞著走。' }],
  ['r_yv_bing', '棪果餡餅', '餡', { anyOf: [['yv_yan', 'yv_jiaob', 'yv_ju'], YV_RICE] }, { sat: 35, v: 9, desc: '果脯剁碎包進餅裡，冷著吃。下炎州帶兩個。' }],
  ['r_yv_lapu', '椒鹽肉脯', '脯', { anyOf: [['yv_shu', 'yv_jiaor', 'yv_la'], ['yv_jiao', 'nsa_huojiao', 'chili']] }, { sat: 38, v: 14, desc: '肉乾抹椒鹽再烤一回，礦工說吃了不怕燙。' }],
  ['r_yv_jiang', '蠔乾辣醬', '醬', { anyOf: [['yv_li', 'yv_she', 'yv_xia'], ['yv_jiao', 'nsa_huojiao', 'nsb_jiang', 'chili']] }, { sat: 25, v: 12, desc: '蠔乾、薑、椒炒成一罐。進林子前先吃一口。' }],
  ['r_yv_cha', '風乾肉茶', '茶', { anyOf: [['yv_tu', 'yv_bao'], ['sw3_tea', 'zd_cha', 'tea']] }, { sat: 45, fat: -10, cold: -10, v: 14, desc: '肉乾煮進茶裡，撒點鹽。爬高的人喝這個。' }],
  ['r_yv_tang', '魷乾紫藻湯', '魷', { anyOf: [['yv_you', 'yv_fei', 'yv_xie', 'yv_eel'], ['yv_zi', 'yv_hai']] }, { sat: 38, heal: 8, v: 14, desc: '魷乾燎一燎，下鍋滾出白湯。釣魚的人都帶。' }]
]) { Object.assign(r[3], { main: null, min: 0, method: 'zhu', mats: r[3].items || {}, keep: 1, src: CK_SELF }); r[4].ic = r[0]; ckDish(r); }
// 食譜的效果欄、物品卡都寫上好處
for (const id in YV_FX) { const R = CK.peng.recipes.find(r => r.id === id); if (R) R.eff += `・${YV_FX[id].h} 小時${yvEff(id)}`; }
{ const T0 = afTip; afTip = function (it) {
  const X = YV_FX[it.id], K0 = P && YV_LIKE[P.race], raw = YV_OUT[it.id];
  return T0(it) + (X ? `\n<span class="afl">吃了 ${X.h} 小時：${yvEff(it.id)}</span>` : '') + (K0 && K0.ids.includes(it.id) ? `\n<span class="afl">${K0.t}</span>` : '') + (P && YV_HATE[P.race] && YV_HATE[P.race][0].includes(it.id) ? `\n<span class="aft">${YV_HATE[P.race][1]}</span>` : '') + (raw ? `\n<span class="aft">掛上曬架：${ITEMS[raw[0]].n}${raw[1] > 1 ? ' ×' + raw[1] : ''}</span>` : '');
}; }
// 狀態列：吃食・剩幾小時
{ const ST0 = stirTags; stirTags = function () { const L = yvOn(); return ST0() + (L.length ? `<span class="tag" style="color:#e8b868"${tipAt('yvfood')}>吃食 ${L.length}/${YV.max}</span>` : ''); }; }
TIPS.yvfood = () => { const L = yvOn(); return L.length ? { t: '吃食的好處', what: L.map(q => `${yvName(q.id)}：${yvEff(q.id)}（還有 ${Math.max(1, Math.round((q.u - S.t) / 60))} 小時）`).join('\n'), now: '', left: '', fix: `最多 ${YV.max} 樣，再吃別的，最早那樣就退。同一種好處不疊。` } : null; };

/* ---------- 賣：市集、行商、趕集、各地的店 ---------- */
for (const [t, g] of Object.entries({
  zhenbei: { rou: ['yv_lang', 'yv_shou'], yu: ['yv_xue'], guo: ['yv_mei'], cai: ['yv_jiu'] }, zhendong: { rou: ['yv_xunrou'], yu: ['yv_haixiang'], cai: ['yv_sun', 'yv_xun'], guo: ['yv_shen'] },
  zhennan: { rou: ['yv_la', 'yv_niao'], yu: ['yv_ban', 'yv_li'], cai: ['yv_hai'], guo: ['yv_jiaob', 'yv_yan'] } })) for (const k in g) XAM_TOWN[t].g[k].push(...g[k]);
XAM_FAR.bei.push('yv_shou'); XAM_FAR.dong.push('yv_xun'); XAM_FAR.nan.push('yv_xia'); XAM_FAR.hai.push('yv_you');
// 趕集日：頭一擔行商多帶兩樣別區的乾貨（一天補一次，照 market2.js 客商那樣）
const YV_FAIR = { huiyao: ['yv_haixiang', 'yv_lang'], duyin: ['yv_wu', 'yv_yan'], zhenxi: ['yv_eel', 'yv_xun'], zhenbei: ['yv_la', 'yv_ju'], zhendong: ['yv_tu', 'yv_li'], zhennan: ['yv_yi', 'yv_bf'] };
{ const S0 = xamStock; xamStock = function (sh, slotted) {
  const m = /^xam_(.+)_h0$/.exec(sh), was = m && xamS().sd[sh] === day() && S.shops[sh], ids = m ? YV_FAIR[m[1]] : [];
  for (const id of ids) if (!SHOPS[sh].stock.some(q => q[0] === id)) SHOPS[sh].stock.push([id, 3, Math.max(xamPrice(m[1], id), ITEMS[id].v * 2), 1]);
  S0(sh, slotted); if (m && !was && xvFair(m[1])) S.shops[sh].unshift(...ids.filter(id => !S.shops[sh].some(q => q.id === id)).map(id => ({ id, n: 3 })));
}; }
for (const [sh, L] of Object.entries({
  dh_post: [['yv_xue', 4, 11], ['yv_zhu', 2, 14]], zb_inn: [['r_yv_bei', 3, 14]], hyn_inn: [['yv_shou', 3, 13], ['yv_yi', 2, 15]], xd_s_gan: [['yv_haixiang', 4, 9], ['yv_sun', 6, 7], ['r_yv_dong', 2, 17]],
  yzu_inn: [['yv_shu', 4, 12], ['yv_jiao', 6, 7], ['r_yv_bing', 3, 12]], qq2_inn: [['yv_yan', 4, 7], ['yv_niao', 3, 11]], nsb_s_ruan: [['yv_ban', 3, 12], ['yv_li', 4, 8], ['r_yv_jiang', 2, 16]],
  kl_mess: [['yv_tu', 4, 12], ['r_yv_cha', 2, 18]], sw3_mess: [['yv_wu', 3, 11], ['yv_ya', 4, 10]], hs2_fish: [['yv_eel', 4, 12], ['r_yv_tang', 2, 18]], qg_food: [['yv_fei', 4, 10], ['yv_zi', 6, 6], ['yv_ju', 4, 6]] })) if (SHOPS[sh]) SHOPS[sh].stock.push(...L);

/* ---------- 說明 ---------- */
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0(), q = p.find(x => x[0] === '風乾'); if (!q) return p;
  q[1] += kv([['外區', '北山、東山、南山、崑崙、海外的肉魚菇果菜都能晾，乾了是當地的乾貨：輕、放得久，帶到遠處更值錢'], ['公用架', '鎮北、鎮東、鎮南、寒淵、炎州、招搖、三危、黑水渡各有一座，誰都能掛，夜裡不會被叼'],
    ...Object.entries({ bs: '北山', ds: '東山', nb: '炎州', nn: '南邊', kl: '崑崙', hw: '海外' }).map(([k, n]) => [n, YV_HOW[k].replace(/^[^：]+：/, '')]),
    ['吃食', `有好處的菜，物品卡上寫著幾小時、什麼用。同時最多 ${YV.max} 樣，再吃別的，最早那樣就退`], ['口味', Object.values(YV_LIKE).map(x => x.t).join('；') + '。羽民不吃有羽毛的']]);
  return p;
}; }
