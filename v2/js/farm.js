'use strict';
/* V2-QC 種田（SPEC-V2-LIFE 第 3 節）：租田（青霧藥林的藥田、灰窯南門外的菜地）、開荒、翻土 → 下種 → 澆水 → 收成，
 * 17 種作物、蟲害、野豬、被摘、霜、天災、肥、熟練「農事」、角色面板的「田」分頁。
 * 存檔：S.farm = { plots: [畦], d 處理到哪個農日（06:00 換日，同 gather.js gday）, hire: { 地點: 代澆付到第幾季 }, skin 水囊還能澆幾畦, tip: {} 新手提示, cap: { 店: { d, n } } 新作物今天收了幾兩 }
 *   畦 = { m 圖, x, y, own 'rent'|'wild', site 租的哪一處, rent 租到第幾季（含）, till 翻過了, crop, d0 下種的農日, grow 長了幾日, wn 今天澆了幾次, dry 連著幾天沒澆,
 *          st 'grow'|'ripe'|'dead'|'rot', rd 熟了幾天, bug 哪天長蟲（0＝沒有）, bugH 蟲啃過（收成減半）, picked 被摘過, fz 這一輪施的肥 'dregs'|'ash', soy 上一輪種黃豆（養地）, re 蔥割過一次, silt 春汛留的淤泥沒清（不長、不能種）, flood 泡過水（收成減半）, road 離路 6 格內, lair 離獸窩 20 格內 }
 * 地圖每次重蓋都由 farmSync 把田寫回 OB（照 tools.js trapSync）；租的田那幾格在 placeNodes 前先擺好（採集點才會避開）。
 * 不改舊版 js/：新物品、味性、圖譜、熟練都在這裡執行期補。物件 1040–1041（1040–1089 留給種田）。 */
Object.assign(O, { FARM: 1040, FARM_VAT: 1041 });
ODEF[O.FARM] = { n: '田', b: true, s: false, l: 0, t: '', mini: '#7e5c3b' };
ODEF[O.FARM_VAT] = { n: '大水缸', b: true, s: false, l: 0, t: '藥田邊接雨水的大陶缸，澆田的水從這裡舀。', mini: '#6a4228' };
const TM_F = SHL_TIME;
let fmRnd = rnd;   // 測試可以換掉（game.js 的 rnd 是 const）

/* ---------- 作物（規格 3.3）：ss 下種季節（0 春…3 冬）、d 幾天熟、y 一畦收幾份、look 長葉的樣子 ---------- */
const FM_CROP = {
  ye_cai: { n: '青菜', ss: [0, 1, 2], d: 4, y: [3, 4], look: 'bush', p: 2 },
  herb_zx: { n: '止血草', ss: [0, 1], d: 6, y: [2, 3], look: 'herb', p: 3 },
  mint: { n: '薄荷', ss: [0, 1], d: 5, y: [2, 3], look: 'herb', p: 3 },
  leaf_qx: { n: '清心葉', ss: [1, 2], d: 6, y: [2, 3], look: 'herb', p: 3 },
  ginger: { n: '薑根', ss: [1], d: 8, y: [2, 3], look: 'tall', p: 4 },
  yam: { n: '山藥', ss: [2], d: 10, y: [2, 2], look: 'vine', p: 6 },
  mafei: { n: '麻沸花', ss: [2], d: 9, y: [1, 2], look: 'herb', p: 6 },
  shuang_ling: { n: '霜苓', ss: [3], d: 8, y: [1, 2], look: 'herb', p: 5, cold: 1, warm: 1 },   // warm：怕暖，開春還沒收就爛
  sweet_potato: { n: '番薯', ss: [0, 1], d: 9, y: [3, 4], look: 'vine', p: 3, dryOk: 1, self: 1 },   // self：收成直接當種
  corn: { n: '玉米', ss: [1], d: 10, y: [3, 3], look: 'tall', p: 3 },
  millet: { n: '粟', ss: [0, 2], d: 9, y: [3, 3], look: 'tall', p: 2 },
  soybean: { n: '黃豆', ss: [1], d: 9, y: [3, 3], look: 'bush', p: 3, soil: 1 },
  pumpkin: { n: '南瓜', ss: [1, 2], d: 12, y: [2, 2], look: 'vine', p: 5, keep: 10 },
  radish: { n: '蘿蔔', ss: [2, 3], d: 7, y: [3, 3], look: 'bush', p: 2, cold: 1 },
  cabbage: { n: '白菜', ss: [2, 3], d: 8, y: [3, 3], look: 'bush', p: 3, cold: 1 },
  scallion: { n: '蔥', ss: [0, 2], d: 4, y: [3, 4], look: 'tall', p: 2, regrow: 1, self: 1 },
  chili: { n: '辣椒', ss: [1], d: 8, y: [2, 3], look: 'bush', p: 4 }
};
const FM_ORDER = Object.keys(FM_CROP), FM_STAGES = 9;   // 階段：0 荒 1 空 2 苗 3–6 長葉（叢、藤、高、藥） 7 枯 8 爛；9 起是 17 種熟了
const FM_LOOK = { bush: 3, vine: 4, tall: 5, herb: 6 };
const FM_SEASON = ['春', '夏', '秋', '冬'];
const fmSeed = (c) => (FM_CROP[c].self ? c : 'seed_' + c);

/* ---------- 新物品：9 種作物、種子、鋤頭、薄荷水、草木灰 ---------- */
const FM_NEW = {
  sweet_potato: ['番薯', 2, 1, '飽 3、暖 1。耐旱：一天沒澆照樣長。收成可以直接當種。'],
  corn: ['玉米', 2, 1, '飽 2、鮮 1。夏天種，十天熟。'],
  millet: ['粟', 2, 1, '飽 3。春秋兩季都種得。'],
  soybean: ['黃豆', 2, 1, '飽 2、補 1。種過黃豆的那一畦，下一輪多收一份（養地）。'],
  pumpkin: ['南瓜', 5, 3, '飽 3、補 1。一顆三斤；熟了放在田裡十天不壞。'],
  radish: ['蘿蔔', 2, 1, '鮮 1、涼 1、補 1。耐寒，冬天也種得活。'],
  cabbage: ['白菜', 2, 1, '鮮 1、涼 1。耐寒；醃的時候多出一份。'],
  scallion: ['蔥', 1, 1, '鮮 2、膩 −1。長得快，割了還會再長一次。收成可以直接當種。'],
  chili: ['辣椒', 3, 1, '暖 3。禦寒湯的料；渡陰關收價高。']
};
for (const id in FM_NEW) { const [n, v, w, desc] = FM_NEW[id]; ITEMS[id] = { n, t: 'material', v, w, ic: 'fm_' + id, desc, verb: FM_CROP[id].self ? '下種' : undefined }; SHL_DATA.ITEM_CLASS[id] = 'crop'; }
for (const c of FM_ORDER) if (!FM_CROP[c].self) ITEMS['seed_' + c] = { n: FM_CROP[c].n + '種子', t: 'material', v: Math.max(1, FM_CROP[c].p >> 1), w: 0, ic: 'fm_seed_' + c, verb: '下種', desc: `一包，種一畦。${FM_CROP[c].ss.map(s => FM_SEASON[s]).join('、')}下種，${FM_CROP[c].d} 天熟。` };
Object.assign(ITEMS, {
  hoe: { n: '鋤頭', t: 'tool', v: 6, w: 3, ic: 'fm_hoe', verb: '開荒', desc: '翻土用。對著野外的草地用：開一畦荒（自己開的最多 6 畦）。撞租來的、還沒翻的田也會翻。' },
  mint_water: { n: '薄荷水', t: 'material', v: 4, w: 1, ic: 'fm_mint_water', verb: '灑田', desc: '薄荷 1＋水，煉藥爐或鍋煮。灑在長蟲的田上，蟲就散了。' },
  fm_ash: { n: '草木灰', t: 'material', v: 0, w: 0, ic: 'fm_ash', verb: '撒田', desc: '營火燒完的灰。撒在田裡：這一輪收成升一級品的機率 +20%。一畦一輪只能施一次肥。' }
});
Object.assign(ITEMS.dregs, { verb: '撒田', desc: (ITEMS.dregs.desc ? ITEMS.dregs.desc + '\n' : '') + '撒在田裡當肥：這一輪收成 +1。一畦一輪只能施一次肥。' });
for (const c of ['sweet_potato', 'scallion']) ITEMS[c].desc += `\n${FM_CROP[c].ss.map(s => FM_SEASON[s]).join('、')}下種，${FM_CROP[c].d} 天熟。`;
SHL_DATA.PRICES.duyin.chili = 7;   // 辣椒在渡陰關收價高（關市、黑攤、鬼市都照渡陰關行情）
// 烹食味性（規格 3.3）
Object.assign(CK.peng.mats, { sweet_potato: [['bao', 3], ['nuan', 1]], corn: [['bao', 2], ['xian', 1]], millet: [['bao', 3]], soybean: [['bao', 2], ['bu', 1]], pumpkin: [['bao', 3], ['bu', 1]],
  radish: [['xian', 1], ['liang', 1], ['bu', 1]], cabbage: [['xian', 1], ['liang', 1]], scallion: [['xian', 2], ['ni', -1]], chili: [['nuan', 3]] });
// 薄荷水：煉藥爐（以水為引）或鍋（煮）都能做；只放薄荷才算（craftMisses 包在下面）
CK.yao.recipes.push({ id: 'r_fm_mint', grade: 'fan', name: '薄荷水', g: '驅', out: 'mint_water', main: null, min: 0, lead: 'water', method: null, mats: {}, items: { mint: 1 }, use: {}, keep: true, eff: '灑田驅蟲', src: { start: true } });
CK.peng.recipes.push({ id: 'r_fm_mint_p', grade: 'fan', name: '薄荷水', g: '驅', out: 'mint_water', main: null, min: 0, lead: null, method: 'zhu', mats: {}, items: { mint: 1 }, use: {}, keep: true, eff: '灑田驅蟲', src: { start: true } });
{ const CM0 = craftMisses; craftMisses = function (sk, R, res, input, picked) {
  const o = CM0(sk, R, res, input, picked);
  if (R.out === 'mint_water' && Object.keys(inputIds(input)).some(k => k !== 'mint' && inputIds(input)[k] > 0)) o.push('items');
  return o;
}; }
// mats 留空（舊存檔補「認得的藥性」看 mats，薄荷不該因此算認得）；照圖譜填料時自己放一把薄荷
{ const CF0 = craftFill; craftFill = function (c, rid) { const r = CF0(c, rid); if (r && /^r_fm_mint/.test(rid)) fillMat(c, 'mint', 1); return r; }; }
// 鋤頭：石記打得出來（照礦鎬的圖樣）
if (!CK.duan.recipes.find(r => r.id === 'p_hoe')) CK.duan.recipes.push(Object.assign({}, CK.duan.recipes.find(r => r.id === 'p_pickaxe'), { id: 'p_hoe', name: '鋤頭', g: '鋤', outItem: 'hoe', ic: 'fm_hoe', val: 10, eff: '翻土、開荒' }));

/* ---------- 熟練「農事」（野外組） ---------- */
{ const NONG = { id: 'nong', grp: 'ye', attr: 'ti', name: '農事', how: '種田', perks: {} };   // 本事在 skill_ye.js
  if (!SHL_DATA.PROFS.find(p => p.id === 'nong')) SHL_DATA.PROFS.push(NONG); PROF.nong = SHL_DATA.PROFS.find(p => p.id === 'nong'); }

/* ---------- 店：天星分號賣鋤頭與糧菜種子，老藥農賣藥草種子 ---------- */
SHOPS.hy_market.stock.push(['hoe', 2, 10], ...['ye_cai', 'corn', 'millet', 'soybean', 'pumpkin', 'radish', 'cabbage', 'chili'].map(c => ['seed_' + c, 5, FM_CROP[c].p]), ['sweet_potato', 5, 3], ['scallion', 5, 2]);
SHOPS.nong_0 = { n: '老藥農', stock: ['herb_zx', 'mint', 'leaf_qx', 'ginger', 'yam', 'mafei', 'shuang_ling', 'ye_cai'].map(c => ['seed_' + c, 4, FM_CROP[c].p]) };
SHOP_CASH.nong_0 = 80;
// 回春藥鋪、市集、客棧收新作物（照基本價），三家各一天最多收 40 兩（本地貨上限，免得種田洗錢）
const FM_BUY = ['hy_market', 'hy_apoth', 'hy_inn'], FM_CAP = 40;
const fmCapLeft = (sh) => { const c = fmS().cap[sh]; return Math.max(0, FM_CAP - (c && c.d === day() ? c.n : 0)); };
{ const BM0 = buysMult; buysMult = function (sh, it) { return FM_NEW[it.id] && !it.st && (sh === 'hy_apoth' || sh === 'hy_inn') ? 1 : BM0(sh, it); }; }
{ const SL0 = stallLeft; stallLeft = function (sh, it, p) { return FM_NEW[it.id] && FM_BUY.includes(sh) ? Math.floor(fmCapLeft(sh) / p) : SL0(sh, it, p); }; }
{ const SD0 = stallSold; stallSold = function (sh, it, k, p) {
  if (!(FM_NEW[it.id] && FM_BUY.includes(sh))) return SD0(sh, it, k, p);
  const F = fmS(), c = F.cap[sh] && F.cap[sh].d === day() ? F.cap[sh] : (F.cap[sh] = { d: day(), n: 0 }); c.n += p * k;
}; }

/* ---------- 兩處租田 ---------- */
const FM_SITES = {
  yao: { m: 'wild', n: '青霧藥林的藥田', who: '老藥農', price: 15, cells: [[26, 55], [27, 55], [28, 55]], vat: [25, 55], hire: 1, c: [27, 55] },   // V2-QD 從 (27–29,64) 搬上來：原處其實在鎮南荒野，離山豬窩 (27,68) 四格，每次去都得先打豬
  nan: { m: 'wild', n: '南門菜地', who: '里正', price: 12, cells: [[90, 54], [91, 54], [95, 54], [96, 54]], well: [93, 54], box: [89, 53, 97, 56], gate: [89, 55], sign: [88, 56], st: '「南門菜地」\n四畦，一畦一季 12 兩。\n要租的找鎮衙的里正。\n—— 灰窯鎮衙', c: [93, 55] }
};
const fmSiteAt = (m, x, y) => Object.keys(FM_SITES).find(s => FM_SITES[s].m === m && FM_SITES[s].cells.some(([a, b]) => a === x && b === y)) || null;
// 擺上去：包 placeNodes（各圖 build 最後都會叫；sites.js 也這樣做），採集點就不會長在田上
function fmPlace(id) {
  for (const s in FM_SITES) {
    const T = FM_SITES[s]; if (T.m !== id) continue;
    if (T.box) {
      const [x0, y0, x1, y1] = T.box;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const k = K(x, y), edge = x === x0 || x === x1 || y === y0 || y === y1; delete OVAR[k];
        if (!edge) { OB[k] = 0; GR[k] = G.PATH; continue; }
        if (x === T.gate[0] && y === T.gate[1]) { OB[k] = 0; GR[k] = G.PATH; continue; }
        OB[k] = O.GFENCE; OVAR[k] = (x === x0 || x === x1) && y !== y0 && y !== y1 ? 1 : 0;
      }
      OB[K(...T.well)] = O.WELL;
      const sk = K(...T.sign); OB[sk] = O.SIGN; delete OVAR[sk]; SIGNS[sk] = T.st;
    }
    if (T.vat) { OB[K(...T.vat)] = O.FARM_VAT; delete OVAR[K(...T.vat)]; }
    for (const [x, y] of T.cells) { OB[K(x, y)] = O.FARM; OVAR[K(x, y)] = 0; }
  }
  if (S && S.farm) for (const p of S.farm.plots) if (p.m === id && !p.site) { const k = K(p.x, p.y); if (!OB[k] || !ODEF[OB[k]].b) { OB[k] = O.FARM; OVAR[k] = fmVar(p); } }
}
{ const PN0 = placeNodes; placeNodes = function (from) { const id = ksMapNow(); if (id) fmPlace(id); PN0(from); }; }
// 春耕缺人的犁溝別壓到藥田、水缸
{ const W0 = STIR.spring.want; STIR.spring.want = function () { const T = FM_SITES.yao, ban = T.cells.concat([T.vat]); return W0.call(this).filter(([x, y]) => !ban.some(([a, b]) => a === x && b === y)); }; }
for (const s in FM_SITES) { const T = FM_SITES[s], M = MAPS[T.m]; if (s === 'nan') (M.marks || (M.marks = [])).push(['南門菜地', 93, 53]); }

/* ---------- 狀態 ---------- */
function fmS() { if (!S.farm) S.farm = { plots: [], d: gday(), hire: {}, skin: 2, tip: {}, cap: {} }; return S.farm; }
const fmAt = (m, x, y) => (S.farm ? S.farm.plots.find(p => p.m === m && p.x === x && p.y === y) : null) || null;
const fmT = (d) => d * 1440 + 360;   // 農日 d 從幾分開始（06:00）
const fmSid = (t) => Math.floor((TM_F.dayOf(t) - 1) / 30);   // 第幾季（從開局算）
const fmDaysLeft = () => 30 - TM_F.dayOfSeason(S.t) + 1;   // 這一季還有幾日（含今天）
// 那一天那張圖有沒有下雨（upto：只看到這一刻）
function fmRain(m, d, upto) {
  const loc = MAPS[m] && MAPS[m].wx || '-';
  for (const h of [1, 4, 7, 10, 13]) { const t = fmT(d) + h * 60; if (upto !== undefined && t > upto) break; if (SHL_DATA.WX.RAIN_KINDS.includes(SHL_TIME.weatherHere(t, loc))) return true; }
  return false;
}
const fmNeed = (d) => (wxIs('drought', 'strike', fmT(d) + 360) ? 2 : 1);   // 熱旱一天要澆兩次
const fmThunder = (d) => wxIs('thunder', 'strike', fmT(d) + 360);   // 雷雨季：不用澆
const fmHired = (p, d) => p.own === 'rent' && FM_SITES[p.site].hire && (fmS().hire[p.site] ?? -1) >= fmSid(fmT(d) + 60);
// 今天算不算潤（澆夠了、下過雨、雷雨季、請人代澆）
function fmWet(p, d) { d = d === undefined ? gday() : d; return p.wn >= fmNeed(d) || fmThunder(d) || fmHired(p, d) || fmRain(p.m, d, d === gday() ? S.t : undefined); }
const fmKeep = (p) => FM_CROP[p.crop].keep || 3;
const fmIdle = (p) => !p.crop || p.st === 'dead' || p.st === 'rot';
// 圖的變體：階段 × 2 ＋ 潤
function fmVar(p) {
  if (!p || !p.till) return 0;
  const wet = fmWet(p) ? 1 : 0;
  if (!p.crop) return 2 + wet;
  const C = FM_CROP[p.crop];
  const s = p.st === 'dead' ? 7 : p.st === 'rot' ? 8 : p.st === 'ripe' ? FM_STAGES + FM_ORDER.indexOf(p.crop) : p.grow < Math.max(1, Math.ceil(C.d / 3)) ? 2 : FM_LOOK[C.look];
  return s * 2 + wet;
}
const fmPlace2 = (p) => (p.site ? FM_SITES[p.site].n : `${(MAPS[p.m] && MAPS[p.m].name) || p.m}（${p.x},${p.y}）`);
const fmCropName = (p) => (p.crop ? FM_CROP[p.crop].n : '');
function fmLog(p, t, c) { log(`【田】${fmPlace2(p)}：${t}`, c); }

/* ---------- 每一步：寫回地圖、換日、水囊、新手提示 ---------- */
let FM_KS = [];
function farmSync() {
  for (const k of FM_KS) if (OB[k] === O.FARM) { const x = k % MW, y = (k / MW) | 0; if (!fmSiteAt(mapId(), x, y)) { OB[k] = 0; delete OVAR[k]; } }
  FM_KS = [];
  if (!S || !OB) return; const m = mapId();
  for (const s in FM_SITES) if (FM_SITES[s].m === m) for (const [x, y] of FM_SITES[s].cells) { const k = K(x, y); OB[k] = O.FARM; OVAR[k] = fmVar(fmAt(m, x, y)); }
  if (S.farm) for (const p of S.farm.plots) if (p.m === m && !p.site) { const k = K(p.x, p.y); OB[k] = O.FARM; OVAR[k] = fmVar(p); FM_KS.push(k); }
}
function fmNearWater(x, y) {
  for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
    const nx = x + dx, ny = y + dy; if (!inb(nx, ny)) continue; const k = K(nx, ny);
    if (GR[k] === G.WATER || wetGround(GR[k]) || OB[k] === O.WELL || OB[k] === O.FARM_VAT || OB[k] === O.FOUNTAIN) return true;
  }
  return false;
}
function farmTick() {
  if (!S || !P) return;
  const F = S.farm;
  if (F) {
    const g = gday(); while (F.d < g) { farmEndDay(F.d); F.d++; }
    if (outdoors() && F.skin < 2 && fmNearWater(P.x, P.y)) F.skin = 2;   // 水邊把水囊裝滿
  }
  if (P._away) return;
  farmSync();
  // 新手提示：第一次拿到種子、走近可租的田（各一次）
  const tip = (k, t, at) => { const X = fmS(); if (X.tip[k]) return; X.tip[k] = 1; log(t, 'sys'); if (at) say(at, t); };
  if (!(F && F.tip.seed) && P.inv.some(it => fmCropOfSeed(it.id))) tip('seed', '有了種子：找一畦翻好的空田撞上去就能下種。租田找青霧藥林的老藥農或鎮衙的里正；有鋤頭也能在野外草地自己開荒。說明（H）「種田」有全套。');
  if (outdoors() && !(F && F.tip.near)) for (const s in FM_SITES) { const T = FM_SITES[s]; if (T.m === mapId() && Math.abs(P.x - T.c[0]) <= 4 && Math.abs(P.y - T.c[1]) <= 4) tip('near', `這是${T.n}，可以租來種：找${T.who}，一畦一季 ${fmPrice(s)} 兩。`, [P.x, P.y]); }
}
const fmCropOfSeed = (id) => FM_ORDER.find(c => fmSeed(c) === id) || null;
{ const TP0 = tickPlayer; tickPlayer = function (o) { TP0(o); farmTick(); }; }
{ const G0 = gotoMap; gotoMap = function (id, x, y) { G0(id, x, y); farmSync(); }; }
{ const L0 = loadState; loadState = function (o) { const ok = L0(o); if (ok) farmSync(); return ok; }; }

/* ---------- 換日（每塊田一天結一次；人不在也照算） ---------- */
function farmEndDay(d) {
  const F = fmS(), t = fmT(d) + 360, summer = TM_F.seasonOf(t) === 1;
  for (const p of F.plots.slice()) {
    if (p.crop && p.st === 'grow' && !p.silt) {
      const C = FM_CROP[p.crop], wet = fmWet(p, d);
      if (wet) { p.grow++; p.dry = 0; } else { p.dry++; if (C.dryOk && p.dry < 5) p.grow++; }
      if (!wet && p.dry >= (C.dryOk ? 5 : 3)) { p.st = 'dead'; fmLog(p, `${C.n}連著 ${p.dry} 天沒澆水，枯死了。`, 'bad'); }
      else if (!wet && p.dry === (C.dryOk ? 4 : 2)) fmLog(p, `${C.n}連著 ${p.dry} 天沒澆水，葉子都垂了：明天再不澆就枯死。`, 'bad');   // 枯死前一天先說
      else if (p.grow >= C.d) { p.st = 'ripe'; p.rd = 0; fmLog(p, `${C.n}熟了，可以收了。`, 'good'); }
      if (p.st === 'grow' && summer && !p.bug && fmRnd() < (p.own === 'rent' ? 0.04 : 0.08)) { p.bug = d + 1; fmLog(p, `${C.n}長蟲了，葉子上都是洞。兩天內灑薄荷水就沒事。`, 'bad'); }
      else if (p.bug && !p.bugH && d + 1 - p.bug >= 2) { p.bugH = 1; fmLog(p, `蟲把${C.n}啃了一大半，收成要減半。`, 'bad'); }
    } else if (p.crop && p.st === 'ripe') {
      const C = FM_CROP[p.crop]; p.rd++;
      if (p.rd === fmKeep(p)) fmLog(p, `${C.n}熟過頭了，再不收收成要減半。`, 'bad');
      if (p.rd >= fmKeep(p) + 3) { p.st = 'rot'; fmLog(p, `${C.n}爛在地裡了。`, 'bad'); }
    }
    // 野豬拱田：只有開荒的田、離獸窩 20 格內、每晚 10%；旁邊張開的捕獸夾擋一次（還夾住一隻山豬）
    if (p.own === 'wild' && p.lair && p.crop && (p.st === 'grow' || p.st === 'ripe') && fmRnd() < 0.1) {
      const tr = (S.traps || []).find(t => t.m === p.m && !t.k && !t.shut && Math.abs(t.x - p.x) <= 1 && Math.abs(t.y - p.y) <= 1);
      if (tr) fmBoarTrap(p, tr);
      else { fmLog(p, `夜裡野豬來拱田，${fmCropName(p)}整畦全毀了。`, 'bad'); fmReset(p); }
    }
    // 被摘：只有開荒的田、離路 6 格內、熟了以後每天 15%
    if (p.own === 'wild' && p.road && p.st === 'ripe' && !p.picked && fmRnd() < 0.15) { p.picked = 1; fmLog(p, `路過的人順手摘走了一半的${fmCropName(p)}。`, 'bad'); }
    p.wn = 0;
  }
  fmNewDay(d + 1);
}
function fmNewDay(d) {
  const F = fmS(), t = fmT(d) + 60, s = TM_F.seasonOf(t), dos = TM_F.dayOfSeason(t), sid = fmSid(t);
  // 颶風來襲的第一天：三成的田被吹倒
  if (wxIs('typhoon', 'strike', t) && !wxIs('typhoon', 'strike', t - 1440)) {
    let n = 0; for (const p of F.plots) if (p.crop && (p.st === 'grow' || p.st === 'ripe') && fmRnd() < 0.3) { p.st = 'dead'; n++; fmLog(p, `颶風把${fmCropName(p)}吹倒了。`, 'bad'); }
  }
  if (dos === 28) for (const s2 in FM_SITES) { const mine = F.plots.filter(p => p.site === s2 && p.rent < sid + 1); if (mine.length) log(`【田】${FM_SITES[s2].n}的租約三天後（季末）到期。要續租找${FM_SITES[s2].who}，沒續的田連田裡的東西都歸還地主。`, 'bad'); }
  if (dos !== 1) return;
  // 換季
  if (s === 3) { const dead = F.plots.filter(p => p.crop && (p.st === 'grow' || p.st === 'ripe') && !FM_CROP[p.crop].cold); for (const p of dead) p.st = 'dead'; if (dead.length) log(`【田】入冬的第一場霜：${dead.map(p => fmPlace2(p) + '的' + fmCropName(p)).join('、')}凍死了。`, 'bad'); }
  if (s === 0) for (const p of F.plots) if (p.crop && FM_CROP[p.crop].warm && (p.st === 'grow' || p.st === 'ripe')) { p.st = 'rot'; fmLog(p, `開春轉暖，${fmCropName(p)}爛了。`, 'bad'); }
  for (const p of F.plots.slice()) {
    if (p.own === 'rent' && p.rent < sid) { F.plots.splice(F.plots.indexOf(p), 1); log(`【田】${fmPlace2(p)}的租約到期，那一畦${p.crop && !fmIdle(p) ? '連同' + fmCropName(p) : ''}還給${FM_SITES[p.site].who}了。`, 'sys'); continue; }
    if (fmIdle(p)) {   // 空田過了一季又長回荒地；自己開的荒就沒了
      if (p.own === 'wild') { F.plots.splice(F.plots.indexOf(p), 1); continue; }
      fmReset(p); p.till = 0;
    }
  }
  if (F.hire) for (const k in F.hire) if (F.hire[k] < sid) delete F.hire[k];
  if (!P._away) farmSync();
}
function fmReset(p) { Object.assign(p, { crop: null, st: null, grow: 0, dry: 0, wn: 0, rd: 0, bug: 0, bugH: 0, picked: 0, re: 0, flood: 0 }); }
function fmBoarTrap(p, tr) {
  let e;
  if (p.m === mapId()) e = spawnFoe('boar', tr.x, tr.y);
  else if (S.maps && S.maps[p.m] && S.maps[p.m].ents) { e = mkMon('boar', tr.x, tr.y, 'fm' + S.t + '_' + p.x); S.maps[p.m].ents.push(e); }
  if (e) { e.trapW = 999; e.hp = Math.max(1, Math.round(e.mhp * 0.85)); tr.shut = e.id; }   // 夾到天亮你來為止
  else S.traps.splice(S.traps.indexOf(tr), 1);
  fmLog(p, '夜裡野豬來拱田，踩中了旁邊的捕獸夾，田保住了。' + (e ? '那隻山豬還被夾在那裡。' : ''), 'good');
}

/* ---------- 撞田 ---------- */
const fmPrice = (s) => (s === 'yao' && fmSpringHelped() ? Math.round(FM_SITES.yao.price * 0.8) : FM_SITES[s].price);
const fmSpringHelped = () => { const J = S.stir && S.stir.x && S.stir.x.je, sp = J && J.spring; return !!(sp && sp.y === TM_F.yearOf(S.t) && sp.n > 0); };
// 連作：同一畦連種同一種，第三次起收成少一成（p.xtc 上一輪種什麼、p.xtn 連種第幾次；舊存檔沒有就從這次算起）
const fmTired = (n) => n >= 3;
// 只在某張圖的土裡活得了的作物（farm2.js 的當地作物）
const fmHere = (p, c) => !FM_CROP[c].map || FM_CROP[c].map === p.m;
function fmDesc(p) {
  if (!p) return '';
  if (!p.till) return '荒地，要用鋤頭翻過';
  if (!p.crop) return `空田・${fmWet(p) ? '潤' : '乾'}${p.xtn > 1 ? `・連種${FM_CROP[p.xtc].n} ${p.xtn} 次，${fmTired(p.xtn + 1) ? '再種收成少一成，' : ''}換一種` : ''}`;
  const C = FM_CROP[p.crop], day1 = gday() - p.d0 + 1, out = [C.n];
  if (p.st === 'dead') return C.n + '・枯死了';
  if (p.st === 'rot') return C.n + '・爛了';
  if (p.st === 'ripe') out.push(p.rd >= fmKeep(p) ? '熟過頭了（收成減半）' : `熟了（${fmKeep(p) - p.rd} 天內收）`);
  else out.push(fmWet(p) ? '潤' : (fmNeed(gday()) > 1 && p.wn ? '乾（熱旱，還要再澆一次）' : '乾') + (p.dry ? `（已 ${p.dry} 天沒澆，${(C.dryOk ? 5 : 3) - p.dry} 天不澆就枯）` : ''), `第 ${day1} 日`, `還要 ${Math.max(1, C.d - p.grow)} 日`);
  if (fmTired(p.xtn)) out.push('連種太多次（收成少一成，換一種就回來）');
  if (p.bug) out.push('長蟲' + (p.bugH ? '（已啃壞）' : ''));
  if (p.picked) out.push('被摘過');
  if (p.flood) out.push('泡過水（收成減半）');
  if (p.fz) out.push(p.fz === 'dregs' ? '施了藥渣' : '施了草木灰');
  return out.join('・');
}
// 撞上去現在會做什麼：[動作, 時間, 做不了的原因, 缺什麼（hint.js need：提示列醒目、撞上去與 F 說同一句）]
function fmWhat(p, x, y) {
  if (!p) { const s = fmSiteAt(mapId(), x, y); return ['看看', '', '', `還沒租・找${FM_SITES[s].who}租（一畦一季 ${fmPrice(s)} 兩）`]; }
  if (!p.till) return ['翻土', '20 分鐘', '', countItem('hoe') ? '' : needItem('hoe', '石記也打得出來')];
  if (!p.crop) return ['下種', '', '', FM_ORDER.some(c => countItem(fmSeed(c))) ? '' : '缺種子・天星分號賣菜種，老藥農賣藥草種子；番薯、蔥拿收成當種'];
  if (fmIdle(p)) return ['鏟掉', '', ''];
  if (p.bug && countItem('mint_water')) return ['灑薄荷水', '', ''];
  if (p.st === 'ripe') return ['收成', '10 分鐘', ''];
  if (fmWet(p)) return ['看看', '', '今天不用澆了'];
  return ['澆水', '', '', fmWaterSrc(p) ? '' : '缺水・身邊三格沒有水，水囊也空了（回河邊、井邊裝）'];
}
function fmWaterSrc(p) { return fmNearWater(P.x, P.y) ? 'here' : countItem('waterskin') && fmS().skin > 0 ? 'skin' : ''; }
ODEF[O.FARM].hint = (k, x, y) => {
  const p = fmAt(mapId(), x, y), [act, t, why, need] = fmWhat(p, x, y), d = fmDesc(p);
  const tag = p && p.crop && p.st === 'grow' && fmWet(p) && act === '看看' ? `今天澆過了・還要 ${Math.max(1, FM_CROP[p.crop].d - p.grow)} 日收` : '';
  return { how: '撞上去', act, t, st: [d, why].filter(Boolean).join('；'), off: !!why || !!need || act === '看看', need: need || '', tag };
};
ODEF[O.FARM].use = (x, y) => farmBump(x, y);
function farmBump(x, y) {
  const p = fmAt(mapId(), x, y);
  if (!p) { const s = fmSiteAt(mapId(), x, y); return log(`這是${FM_SITES[s].n}，地是${FM_SITES[s].who}的。要種得先找${FM_SITES[s].who}租，一畦一季 ${fmPrice(s)} 兩。`); }
  if (!p.till) return fmTill(p);
  if (!p.crop) return fmPlant(p);
  if (fmIdle(p)) return fmClear(p);
  if (p.bug && countItem('mint_water')) return fmSpray(p);
  if (p.st === 'ripe') return fmHarvest(p);
  if (!fmWet(p)) return fmWater(p);
  log(`${fmDesc(p)}。今天不用再澆了。`);
}
// 翻土：鋤頭，20 分鐘，疲累 +4（農事 25 減半）；挖到蚯蚓的機率照 fish.js fishWormChance（兩成半，雨後五成）
function fmTill(p, isNew) {
  if (!countItem('hoe')) return log('要鋤頭才翻得動。天星分號有賣（10 兩），石記也打得出來。', 'bad');
  if (dangerNear()) return foeLog('沒辦法翻土');
  actRing(20, '翻土', () => {
    if (!passTime(20, { fat: perk('nong', 25) ? 6 : 12 })) return;
    if (isNew) fmS().plots.push(p);
    p.till = 1; gainProf('nong', 3);
    let t = '你把地翻鬆了，是一畦空田。';
    if (fmRnd() < fishWormChance()) { addItem('worm', 1); t += '翻出一條蚯蚓。'; }
    log(t, 'good'); farmSync();
  });
}
// 開荒：對著面前的野外草地用鋤頭
const FM_WILD_MAX = 6;
function fmWildWhy(x, y) {
  if (!outdoors() || !MAPS[mapId()].out) return '這裡沒辦法開荒。';
  if (!inb(x, y)) return '那裡沒辦法開荒。';
  const k = K(x, y);
  if (inTown(x, y)) return '鎮裡不能開荒。';
  if (ROAD[k]) return '路上不能開荒。';
  if (BIN[k] >= 0 || ZN[k] >= 0 || GR[k] === G.FIELD) return '這是別人的地方，不能開荒。';
  if (![G.GRASS, G.DGRASS, G.STEPPE].filter(v => v !== undefined).includes(GR[k])) return '只有草地開得了荒。';
  if (OB[k] || NODE_AT[k]) return '那一格有東西，開不了荒。';
  if (entAt(x, y) || (P.x === x && P.y === y)) return '那一格站著人。';
  if (corpseAt(x, y)) return '那一格躺著屍體，先處理掉。';
  const a = areaAt(x, y); if (a && a[5] && a[5].nocamp) return '這一帶不能開荒。';
  if (typeof ksBuilt !== 'undefined' && ksBuilt[mapId()] && (ksBuilt[mapId()].sheds || []).some(([x0, y0, x1, y1]) => x >= x0 - 1 && x <= x1 + 1 && y >= y0 - 1 && y <= y1 + 1)) return '這是別人的地方，不能開荒。';
  if (fmS().plots.filter(p => p.own === 'wild').length >= FM_WILD_MAX) return `自己開的荒最多 ${FM_WILD_MAX} 畦。`;
  return '';
}
function fmFront(ok) {   // 面前一格先，再看其他三邊
  const c = [[P.x + (P.fx || 1), P.y], [P.x - (P.fx || 1), P.y], [P.x, P.y - 1], [P.x, P.y + 1]];
  return c.find(([x, y]) => ok(x, y)) || null;
}
function fmBreak() {
  const at = fmFront((x, y) => !fmWildWhy(x, y));
  if (!at) { const [x, y] = [P.x + (P.fx || 1), P.y]; return log(fmWildWhy(x, y) || '身邊沒有開得了荒的草地。', 'bad'); }
  const [x, y] = at, m = mapId();
  const p = { m, x, y, own: 'wild', till: 0, crop: null, st: null, grow: 0, dry: 0, wn: 0, rd: 0, bug: 0, bugH: 0, picked: 0, re: 0, fz: null, soy: 0,
    road: fmNear(x, y, 6, (a, b) => !!ROAD[K(a, b)]) ? 1 : 0, lair: (LAIRS || []).some(l => Math.max(Math.abs(l.x - x), Math.abs(l.y - y)) <= 20) ? 1 : 0 };
  fmTill(p, true);
}
function fmNear(x, y, r, f) { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (inb(x + dx, y + dy) && f(x + dx, y + dy)) return true; return false; }
// 下種：身上只有一種種子就直接種，多種才問
function fmPlant(p) {
  const have = FM_ORDER.filter(c => countItem(fmSeed(c)));
  if (!have.length) return log('身上沒有種子。天星分號賣菜種，老藥農賣藥草種子；番薯、蔥直接拿收成當種。', 'bad');
  if (have.length === 1) return fmSow(p, have[0]);
  const s = TM_F.seasonOf(S.t);
  UI.choice('下種', `這一畦要種什麼？現在是${FM_SEASON[s]}天。`, have.map(c => [`${FM_CROP[c].n}${!fmHere(p, c) ? `（只在${MAPS[FM_CROP[c].map].name}種得活）` : FM_CROP[c].ss.includes(s) ? `（${FM_CROP[c].d} 天熟）` : '（這時節種不活）'}`, () => fmSow(p, c)]).concat([['算了']]));
}
function fmSow(p, c) {
  const C = FM_CROP[c], s = TM_F.seasonOf(S.t);
  if (p.silt) return log('田裡還積著淤泥，先清掉才種得下去。', 'bad');
  if (!fmHere(p, c)) return log(`${C.n}離了${MAPS[C.map].name}的土就種不活。`, 'bad');
  if (!C.ss.includes(s)) return log(`這時節種不活${C.n}：要${C.ss.map(i => FM_SEASON[i]).join('、')}天下種。`, 'bad');
  if (!countItem(fmSeed(c))) return;
  takeItems(fmSeed(c), 1);
  Object.assign(p, { crop: c, d0: gday(), grow: 0, dry: 0, wn: 0, st: 'grow', rd: 0, bug: 0, bugH: 0, picked: 0, re: 0 });
  p.xtn = p.xtc === c ? (p.xtn || 0) + 1 : 1; p.xtc = c;
  gainProf('nong', 1); passTime(5, { fat: 3 });
  log(`你在${fmPlace2(p)}種下${C.n}，${C.d} 天熟。記得每天澆水。`, 'good'); farmSync();
}
function fmWater(p) {
  const src = fmWaterSrc(p);
  if (!src) return log(countItem('waterskin') ? '水囊空了，回水邊（河、井、水缸）再裝。' : '身邊三格沒有水，也沒有水囊。', 'bad');
  if (src === 'skin') fmS().skin--;
  p.wn++; gainProf('nong', 1); passTime(5, { fat: 3 });
  const more = fmNeed(gday()) > p.wn;
  log(`你給${fmCropName(p)}澆了水${src === 'skin' ? `（水囊還能澆 ${fmS().skin} 畦）` : ''}。${more ? '熱旱，今天還要再澆一次。' : ''}`, 'good'); farmSync();
}
function fmClear(p) { const w = p.st === 'rot' ? '爛掉的' + fmCropName(p) : '枯苗'; fmReset(p); passTime(5, { fat: 3 }); log(`你把${w}鏟掉了，又是一畦空田。`); farmSync(); }
function fmSpray(p) { takeItems('mint_water', 1); p.bug = 0; passTime(5, {}); log(`你在${fmCropName(p)}上灑了薄荷水，蟲子散了。`, 'good'); farmSync(); }
// 收成：10 分鐘；份數 ＋藥渣 ＋黃豆養地 ＋農事 25；過熟、蟲啃、被摘各減半；品級看農事 75 與草木灰；留種三成（農事 50 五成）
function fmHarvest(p) {
  actRing(10, '收成', () => {
    if (!passTime(10, { fat: 4 })) return;
    const C = FM_CROP[p.crop], notes = []; let n = ri(C.y[0], C.y[1]);
    if (p.fz === 'dregs') { n++; notes.push('藥渣'); }
    if (p.soy) { n++; notes.push('養地'); }
    if (perk('nong', 25) && fmRnd() < 0.3) { n++; notes.push('多收一份'); }
    if (fmTired(p.xtn)) { notes.push('連種少一成'); if (fmRnd() < n * 0.1) n--; }
    const half = (why) => { n = Math.max(1, Math.round(n / 2)); notes.push(why); };
    if (p.rd >= fmKeep(p)) half('過熟減半'); if (p.bugH) half('蟲啃減半'); if (p.picked) half('被摘減半'); if (p.flood) half('泡水減半');
    let q = baseGrade(p.crop);
    if (fmRnd() < 0.02 + (perk('nong', 75) ? 0.2 : 0) + (p.fz === 'ash' ? 0.2 : 0)) { const i = Math.min(GRADE_ORDER.length - 1, gIdx(q) + 1); q = GRADE_ORDER[i]; }
    addItem(p.crop, n, 0, q);
    if (fmRnd() < (perk('nong', 50) ? 0.5 : 0.3)) { addItem(fmSeed(p.crop), 1); notes.push('留了一包種'); }
    gainProf('nong', 6);
    log(`收了${itemName({ id: p.crop, q })} ×${n}${notes.length ? '（' + notes.join('、') + '）' : ''}。`, 'good');
    if (C.regrow && !p.re) { Object.assign(p, { st: 'grow', grow: Math.floor(C.d / 2), rd: 0, re: 1, dry: 0 }); log(`${C.n}割了還會再長一次。`); }
    else { const soy = !!C.soil; fmReset(p); p.fz = null; p.soy = soy ? 1 : 0; }
    farmSync();
  });
}

/* ---------- 從背包用：鋤頭開荒、種子、肥、薄荷水（對著身邊的田） ---------- */
const fmAdj = (f) => { const at = fmFront((x, y) => { const p = fmAt(mapId(), x, y); return !!(p && f(p)); }); return at ? fmAt(mapId(), at[0], at[1]) : null; };
{ const TU0 = toolUse; toolUse = function (idx) {
  const it = P.inv[idx]; if (!it) return TU0(idx);
  const id = it.id, c = fmCropOfSeed(id);
  if (id === 'hoe') { closePanel(); const p = fmAdj(p => !p.till); if (p) fmTill(p); else fmBreak(); return true; }
  if (c) { closePanel(); const p = fmAdj(p => p.till && !p.crop); if (!p) log('要站在翻好的空田旁邊才種得下去。', 'bad'); else fmSow(p, c); return true; }
  if (id === 'dregs' || id === 'fm_ash') {
    closePanel(); const p = fmAdj(p => p.till && !fmIdle(p) || p.till && !p.crop);
    if (!p) { log('要站在田邊才撒得到。', 'bad'); return true; }
    if (p.fz) { log('這一畦這一輪已經施過肥了。', 'bad'); return true; }
    takeItems(id, 1); p.fz = id === 'dregs' ? 'dregs' : 'ash'; passTime(2, {});
    log(id === 'dregs' ? '你把藥渣撒進田裡：這一輪收成多一份。' : '你把草木灰撒進田裡：這一輪收成比較容易出好貨。', 'good'); return true;
  }
  if (id === 'mint_water') { closePanel(); const p = fmAdj(p => p.bug); if (!p) log('身邊沒有長蟲的田。', 'bad'); else fmSpray(p); return true; }
  return TU0(idx);
}; }

/* ---------- 灰燼：撞上去收一把草木灰（一堆火一把） ---------- */
const fmFireAt = (x, y) => (S.fires || []).find(f => f.x === x && f.y === y);
ODEF[O.ASHES].use = (x, y) => { const f = fmFireAt(x, y); if (!f || f.ash) return log('灰已經收過了。'); f.ash = 1; addItem('fm_ash', 1); log('你抓了一把草木灰收進背包，可以拿去肥田。', 'good'); };
ODEF[O.ASHES].hint = (k, x, y) => { const f = fmFireAt(x, y), done = !f || f.ash; return { how: '撞上去', act: '收草木灰', t: '', st: done ? '收過了' : '撒在田裡當肥', off: done }; };

/* ---------- 採藥 25 起：採到種得的藥草，一成半順手得到種子 ---------- */
{ const GY0 = gatherYield; gatherYield = function (d) {
  const n = GY0(d);
  if (d.kind === 'herb' && FM_CROP[d.item] && !FM_CROP[d.item].self && perk('cai', 25) && fmRnd() < 0.15) { addItem(fmSeed(d.item), 1); log(`順手收了一包${FM_CROP[d.item].n}種子。`, 'good'); }
  return n;
}; }
// 白菜醃的份數 +1
let FM_PICKLE = false;
{ const CM0 = craftMake; craftMake = function (c) { FM_PICKLE = c.sk === 'peng' && c.method === 'yan' && Object.keys(c.input).some(k => matOf(k)[0] === 'cabbage' && c.input[k] > 0); try { return CM0(c); } finally { FM_PICKLE = false; } }; }
{ const JP0 = jwPickle; jwPickle = function (b, out, n, q) { if (FM_PICKLE) { n++; log('白菜醃起來多出一份。', 'good'); } return JP0(b, out, n, q); }; }

/* ---------- 租田：老藥農（春耕缺人時是事件裡那位）、里正 ---------- */
DEF.ks_laonong = { id: 'ks_laonong', n: '老藥農', role: '藥田', job: 'herb', temper: 'quiet', lvl: 3, look: JE_LOOK.farmer, pos: [29, 55], sched: [[0, 29, 55, 1]], shop: 'nong_0',
  lines: ['藥田一畦一季十五兩，水缸就在旁邊。', '懶得天天來？一畦一天一兩，我替你澆。', '入了冬，只有霜苓種得活。'] };
AFF_GIFT.ks_laonong = GIFT_JOB.herb || GIFT_JOB.drifter;
WK_SYNC.push(() => {
  if (!onWild() || P._away) return;
  const spring = S.ents.some(e => e.def === 'je_farmer' && !e.dead), i = S.ents.findIndex(e => e.def === 'ks_laonong');
  if (spring) { if (i >= 0 && !S.ents[i].dead) S.ents.splice(i, 1); return; }   // 春耕缺人那幾天，事件裡的老藥農就是他
  if (i < 0) { const e = mkNpc(DEF.ks_laonong); S.ents.push(e); placeNear(e, 29, 55); }
});
const fmSiteOf = (e) => (e.def === 'ks_laonong' || e.def === 'je_farmer' ? 'yao' : e.def === 'np_zhou' ? 'nan' : Object.keys(FM_SITES).find(s => FM_SITES[s].def === e.def) || null);
const fmMine = (s) => (S.farm ? S.farm.plots.filter(p => p.site === s) : []);
const fmFree = (s) => FM_SITES[s].cells.filter(([x, y]) => !fmAt(FM_SITES[s].m, x, y));
WK_TALK.push((e) => {
  const s = fmSiteOf(e); if (!s) return [];
  const T = FM_SITES[s], pr = fmPrice(s), free = fmFree(s).length, left = fmDaysLeft(), mine = fmMine(s), sid = fmSid(S.t), o = [];
  o.push({ act: 'fm_rent', label: `租一畦${s === 'yao' ? '藥田' : '菜地'}`, extra: !free ? '都租出去了' : `${pr} 兩${pr < T.price ? '（春耕幫過忙，八折）' : ''}・到季末（還有 ${left} 日）・空 ${free} 畦`, dis: !free || P.gold < pr });
  const due = mine.filter(p => p.rent <= sid);
  if (mine.length && left <= 3 && due.length) o.push({ act: 'fm_renew', label: '續租下一季', extra: `${due.length} 畦・${pr * due.length} 兩`, dis: P.gold < pr * due.length });
  if (T.hire && mine.length) { const h = (fmS().hire[s] ?? -1) >= sid; o.push({ act: 'fm_hire', label: '請他代澆', extra: h ? '已經請了，澆到季末' : `${left * mine.length} 兩・每畦每日 1 兩・到季末`, dis: h || P.gold < left * mine.length }); }
  return o;
});
Object.assign(HB, { fm_rent: ['herb_zx', '租田'], fm_renew: ['ui_coin', '續租'], fm_hire: ['waterskin', '代澆'] });
WK_ON.fm_rent = function (e) {
  const s = fmSiteOf(e), pr = fmPrice(s), c = fmFree(s)[0];
  if (!c) { this.line = '田都租出去了。'; return; } if (P.gold < pr) { this.line = '銀兩不夠。'; return; }
  P.gold -= pr;
  fmS().plots.push({ m: FM_SITES[s].m, x: c[0], y: c[1], own: 'rent', site: s, rent: fmSid(S.t), till: 0, crop: null, st: null, grow: 0, dry: 0, wn: 0, rd: 0, bug: 0, bugH: 0, picked: 0, re: 0, fz: null, soy: 0 });
  this.line = `收你 ${pr} 兩，${c[0] === FM_SITES[s].cells[0][0] && c[1] === FM_SITES[s].cells[0][1] ? '最邊上' : '旁邊'}那一畦歸你到季末。地還沒翻，帶把鋤頭來。`;
  log(`你租下${FM_SITES[s].n}的一畦（${pr} 兩，到季末）。`, 'good'); farmSync();
};
WK_ON.fm_renew = function (e) {
  const s = fmSiteOf(e), pr = fmPrice(s), sid = fmSid(S.t), due = fmMine(s).filter(p => p.rent <= sid);
  if (P.gold < pr * due.length) { this.line = '銀兩不夠。'; return; }
  P.gold -= pr * due.length; for (const p of due) p.rent = sid + 1;
  this.line = `下一季也歸你了，${pr * due.length} 兩。`; log(`你續租了${FM_SITES[s].n}的 ${due.length} 畦到下一季季末。`, 'good');
};
WK_ON.fm_hire = function (e) {
  const s = fmSiteOf(e), n = fmDaysLeft() * fmMine(s).length;
  if (P.gold < n) { this.line = '銀兩不夠。'; return; }
  P.gold -= n; fmS().hire[s] = fmSid(S.t);   // shortcut: 按現在租的畦數一次收到季末；之後再租的畦一起澆，不另收
  this.line = `成，${n} 兩，到季末我每天順手替你澆。`; log(`你付了 ${n} 兩，請${FM_SITES[s].who}代澆到季末。`, 'good'); farmSync();
};

/* ---------- 農事 50：地圖上標出缺水、長蟲的田；長蟲的田葉子上畫小蟲 ---------- */
WK_FX.push((now, x0, y0, x1, y1) => {
  if (!S.farm || !S.farm.plots.length) return;
  const m = mapId(), eye = perk('nong', 50), blink = ((now / 400) | 0) % 2;
  for (const p of S.farm.plots) {
    if (p.m !== m || p.x < x0 || p.x > x1 || p.y < y0 || p.y > y1 || !p.crop) continue;
    const sx = p.x * 16 - camx, sy = p.y * 16 - camy;
    if (p.bug && p.st !== 'dead' && p.st !== 'rot') for (const [dx, dy] of [[4, 6], [11, 9], [6, 12]]) { R(vg, '#2a2233', sx + dx + (blink && dx === 4 ? 1 : 0), sy + dy, 2, 1); R(vg, '#c8d040', sx + dx, sy + dy - 1, 1, 1); }
    if (!eye || p.st !== 'grow') continue;
    if (!fmWet(p)) { R(vg, OUT, sx + 11, sy - 6, 5, 6); R(vg, '#6ab0e8', sx + 12, sy - 5, 3, 3); R(vg, '#6ab0e8', sx + 13, sy - 6, 1, 1); R(vg, '#d8f0ff', sx + 12, sy - 4, 1, 1); }   // 水滴：缺水
    if (p.bug) { R(vg, OUT, sx, sy - 6, 5, 6); R(vg, '#e05a3a', sx + 1, sy - 5, 3, 4); R(vg, '#fff', sx + 2, sy - 4, 1, 1); }   // 紅點：長蟲
  }
});
// 熟了：閃星、兩格內描黃邊（render.js 看 canGather）
{ const CG0 = canGather; canGather = function (k) { if (OB[k] === O.FARM) { const p = fmAt(mapId(), k % MW, (k / MW) | 0); return !!(p && p.st === 'ripe'); } return CG0(k); }; }

/* ---------- 角色面板「田」分頁（只看） ---------- */
NPC_TABS.push({ id: 'farm', name: '田' });
function farmTabHTML() {
  const ps = S.farm ? S.farm.plots : [];
  if (!ps.length) return emptyHTML('還沒有田。<br>租田：青霧藥林的老藥農（藥田 3 畦，一畦一季 15 兩）、鎮衙的里正（南門菜地 4 畦，12 兩）。<br>開荒：帶鋤頭（天星分號 10 兩）在野外草地上用，自己開的最多 6 畦。');
  return ps.map(p => {
    const bad = [p.bug && '長蟲', p.picked && '被摘過', p.st === 'dead' && '枯死', p.st === 'rot' && '爛了', p.st === 'ripe' && p.rd >= fmKeep(p) && '過熟'].filter(Boolean);
    const what = !p.till ? '還沒翻土' : !p.crop ? '空田' : fmCropName(p) + (p.st === 'ripe' ? '・熟了' : p.st === 'grow' ? `・第 ${gday() - p.d0 + 1} 日・還要 ${Math.max(1, FM_CROP[p.crop].d - p.grow)} 日` : '');
    const wet = p.till && p.st !== 'dead' && p.st !== 'rot' && p.st !== 'ripe' ? (fmWet(p) ? '潤' : '乾') : '';
    return `<div style="padding:5px 2px;border-bottom:1px solid rgba(255,255,255,.08)"><b>${esc(fmPlace2(p))}</b>${wet ? `<span style="float:right;color:${wet === '乾' ? '#e0b060' : '#8cc8f0'}">${wet}</span>` : ''}<br><small>${esc(what)}${p.own === 'rent' ? `・租到${FM_SEASON[p.rent % 4]}末` : '・自己開的'}</small>${bad.length ? `<small style="color:var(--danger)">・${bad.join('、')}</small>` : ''}</div>`;
  }).join('') + '<p class="note">這裡只能看；要澆水、收成得走過去。</p>';
}
{ const CP0 = charPanel; charPanel = function () {
  CP0(); if (!PANEL) return; const r0 = PANEL.render;
  PANEL.render = function () { const o = r0.call(this); if (this.tab === 'farm') o.body = o.body.replace('<div class="empty">這一類的本事還沒練過。</div>', farmTabHTML()); return o; };
  renderPanel();
}; }

/* ---------- 說明面板「種田」 ---------- */
HELP_CAT['種田'] = 1;
HELP_GROUP[1].push('種田'); HELP_LEAD['種田'] = '租一畦田或自己開荒，翻土、下種、每天澆水，幾天後收成。作物是烹食、煉藥的料，也能賣。';
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0();
  p.push(['種田', kv([
    ['哪裡種', '租田：青霧藥林的藥田找老藥農（3 畦，一畦一季 15 兩，春耕缺人幫過忙那年八折；可付錢代澆，每畦每日 1 兩）；灰窯南門外的菜地找鎮衙的里正（4 畦，12 兩）。租約到季末，季末三天內可續租；沒續的田連田裡的東西歸還地主。開荒：鋤頭對著野外的草地用（不在路上、鎮裡、別人的地方、採集點上），自己開的最多 6 畦'],
    ['翻土', '撞沒翻的田（要鋤頭）：20 分鐘、疲累 +4。鋤頭天星分號 10 兩，石記也打得出來。常翻出蚯蚓（雨後更多），是釣魚的餌（見「釣魚」）'],
    ['下種', '撞空田：身上只有一種種子就直接種，多種才問。季節不對的種不活。種子天星分號、老藥農有賣；番薯、蔥直接拿收成當種'],
    ['澆水', '每天一次（06:00 換日）。身邊三格有水（河、井、水缸）就能澆；不然用水囊，一囊澆 2 畦，回水邊自動裝滿。下雨、雷雨季那天不用澆；熱旱一天要澆兩次。一天沒澆那天不長，連三天沒澆就枯死（番薯耐旱，五天）'],
    ['收成', '熟了會閃，撞上去收（10 分鐘），收完是空田，到換季前不用再翻。熟了三天不收收成減半（南瓜十天），再三天爛掉。三成機率多留一包種'],
    ['會出的事', '夏天會長蟲（開荒的田 8%、租田 4%），兩天內灑薄荷水（薄荷 1＋水，煉藥爐或鍋煮）就好，不然收成減半。開荒的田：離獸窩近的晚上會被野豬拱（旁邊下捕獸夾擋一次，還夾住豬）；離路近的熟了會被路人摘走一半。入冬第一天的霜：霜苓、蘿蔔、白菜以外全死；霜苓開春沒收就爛。颶風吹倒三成'],
    ['肥', '一畦一輪一次，從背包對著田用：藥渣收成 +1；草木灰（撞燒完的灰燼收一把）收成升一級品的機率 +20%。種過黃豆的那一畦下一輪多收一份'],
    ['農事', '25：三成多收一份、翻土疲累減半；50：地圖上標出缺水（藍滴）、長蟲（紅點）的田，留種五成；75：收成有機會出良品以上'],
    ['看田', '角色面板（C）「田」分頁：每畦在哪、種什麼、第幾日、乾或潤、有沒有事。只能看'],
    ['下鍋', '番薯丟進營火就能烤（背包裡選「丟進營火烤」，或撞營火）；玉米、粟各兩份烤成兩塊餅（粟餅就是乾餅）；南瓜＋粟煮南瓜粥；白菜加鹽在客棧醃，一次四份。魚湯、蘿蔔燉肉、辣子肉老窯客棧的灶教（4 兩）'],
    ['賣', '回春藥鋪、天星分號、老窯客棧收新作物，三家各一天最多收 40 兩。辣椒在渡陰關收價高']])]);
  return p;
}; }
{ const NG0 = newGame; newGame = function () { NG0(); farmSync(); }; }
