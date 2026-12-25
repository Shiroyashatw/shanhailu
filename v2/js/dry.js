'use strict';
/* V2-SG 風乾（docs/specs/SPEC-V2-LIFE.md 第 7 節）：曬架（野外 R 搭、南門菜地附一座、溪口村獵戶屋旁擺一座）、掛生肉鮮魚、抹鹽、照天氣一小時一小時曬、
 * 受潮發霉、夏天生蛆、夜裡被叼走、引狼、四樣乾貨與霉掉的肉魚、兩道菜。畫在 art_dry.js。物件 1280–1281（1280–1289 留給風乾）。
 * 存檔 S.dry = { h 處理到第幾個小時, racks: [架], sc 抹過鹽還剩幾份的鹽, hung 掛過幾份, got 收過幾份乾貨 }
 *   架 = { m 圖, x, y, own 'wild'|'farm', slots: [{ id 生料, salt 抹鹽, p 曬了幾個晴時辰, wet 今天淋過雨雪, w 冬天掛的, st ''|'dry'|'mold' }], news: [[句, 色]] 還沒在那張圖說的事 }
 * 每個小時對所有圖的架子都算一次（天氣照那張圖，SHL_TIME.weatherHere 帶圖的 wx），人不在那張圖也照算；發生的事等你回到那張圖才說。
 * 給別項：dryPriceMult()（囤冬那幾天乾貨行情的倍率，囤冬的工項做了再改這裡）。測試鉤：dryRnd（換掉亂數）。 */
Object.assign(O, { DRY_RACK: 1280, DRY_SHOW: 1281 });
ODEF[O.DRY_RACK] = { n: '曬架', b: true, s: false, l: 0, t: '', mini: '#8a6a40' };
ODEF[O.DRY_SHOW] = { n: '獵戶的曬架', b: true, s: false, l: 0, t: '', mini: '#8a6a40' };
const DRYC = {
  slots: 6, wood: 3, mins: 30, back: 2, max: 2,               // 一座六份；柴 3 根、30 分鐘；拆了拿回 2 根；一人最多兩座
  hours: { meat: 36, fish: 24 }, perLv: 0.1,                   // 要幾個晴時辰；烹食熟練每 25 點快一成
  wind: 1.25, overcast: 0.5, night: 0.5, winter: 1.2,          // 天氣倍率（雨雪霧 0）
  mold: 0.15, maggot: { meat: 0.2, fish: 0.3 },                // 清晨擲：淋過雨雪發霉；夏天生蛆
  steal: { wild: 0.25, farm: 0.05 }, guard: 3, wolf: 0.1,      // 夜裡被叼走 1–2 份（3 格內有你和營火就不會）；掛著肉引狼
  farm: [94, 54], show: [37, 32]                               // 南門菜地的架子、溪口村獵戶屋旁的架子
};
// 能掛的：[肉或魚, 曬乾出幾份]
const DRY_IN = { meat: ['meat', 1], river_fish: ['fish', 1], fish_small: ['fish', 1], fish_carp: ['fish', 2], fish_eel: ['fish', 2], fish_silver: ['fish', 2], fish_red: ['fish', 3] };
const DRY_GOODS = ['dry_jerky', 'dry_larou', 'dry_larou_w', 'dry_fish', 'dry_salted'], DRY_MOLD = ['mold_meat', 'mold_fish'];
const DRY_WET = new Set(SHL_DATA.WX.PRECIP), DRY_STOP = new Set([...SHL_DATA.WX.PRECIP, 'fog', 'heavyfog']);
let dryRnd = rnd;   // 測試可以換掉
// 掛的種類 [架上樣子的字, 說法]；外區的菇果菜、曬架面板多的話與按鈕由 food2.js 接
const DRY_KIND = { meat: ['m', '肉'], fish: ['f', '魚'] }, dryMore = { note: () => '', btns: () => '', salt: () => '', on: {} };

/* ---------- 物品、味性、店、菜 ---------- */
Object.assign(ITEMS, {
  dry_jerky: { n: '肉乾', t: 'food', v: 6, w: 0.5, sat: 28, ic: 'dry_jerky', desc: '生肉掛在曬架上風乾的，硬，耐嚼。不用生火就能吃，放得久。' },
  dry_larou: { n: '臘肉', t: 'food', v: 11, w: 0.5, sat: 34, ic: 'dry_larou', desc: '抹了鹽掛乾的肉，肥瘦相間，鹹香。不用生火就能吃，下鍋更好。' },
  dry_larou_w: { n: '冬臘肉', t: 'food', v: 11, w: 0.5, sat: 34, ic: 'dry_larou_w', desc: '冬天北風裡掛乾的臘肉，下鍋多一分「暖」味。' },
  dry_fish: { n: '魚乾', t: 'food', v: 4, w: 0.3, sat: 20, ic: 'dry_fish', desc: '鮮魚剖開曬乾的。不用生火就能吃；也是釣大魚的好餌。' },
  dry_salted: { n: '鹹魚', t: 'food', v: 7, w: 0.3, sat: 24, ic: 'dry_salted', desc: '抹鹽曬乾的魚，鹹得很，配飯、燉菜最好。' },
  mold_meat: { n: '霉掉的肉', t: 'material', v: 0, w: 0.5, ic: 'mold_meat', verb: '埋進田裡', desc: '受潮或生蛆壞掉的肉，不能吃。腥味重，可以當餌；埋進田裡漚肥，這一輪收成多一份。' },
  mold_fish: { n: '霉掉的魚', t: 'material', v: 0, w: 0.3, ic: 'mold_fish', verb: '埋進田裡', desc: '受潮或生蛆壞掉的魚，不能吃。腥味重，可以當餌；埋進田裡漚肥，這一輪收成多一份。' }
});
for (const id of DRY_GOODS) SHL_DATA.ITEM_CLASS[id] = 'beast';
Object.assign(CK.peng.mats, { dry_jerky: [['bao', 2], ['xian', 1]], dry_larou: [['bao', 2], ['xian', 1], ['ni', 1]], dry_larou_w: [['bao', 2], ['xian', 1], ['ni', 1], ['nuan', 1]], dry_fish: [['xian', 2]], dry_salted: [['xian', 3]] });
// 兩道指定料的菜（照 cook.js CK_DISH 的寫法）：自己試得出來
for (const [id, name, g, r, it] of [
  ['r_ck_larice', '臘肉蒸飯', '臘', { main: null, min: 0, method: null, mats: {}, anyOf: [['dry_larou', 'dry_larou_w'], ['millet', 'corn']], src: CK_SELF },
    { sat: 60, heal: 6, v: 9, desc: '臘肉切片鋪在粟米或玉米上蒸，油滲進飯裡，一碗頂一天。' }],
  ['r_ck_xianyu', '鹹魚燉蘿蔔', '鹹', { main: null, min: 0, method: 'zhu', mats: {}, anyOf: [['dry_salted'], ['radish', 'cabbage']], src: CK_SELF },
    { sat: 45, cold: -10, v: 7, desc: '鹹魚和蘿蔔或白菜燉的，鹹鮮下飯。三日就壞（加鹽不會）。' }]]) {
  ITEMS[id] = { n: name, t: 'food', w: 1, ic: id.replace('r_', ''), sat: it.sat, heal: it.heal, cold: it.cold, v: it.v, desc: it.desc };
  const eff = ['sat', 'heal', 'cold'].filter(k => it[k]).map(k => ({ sat: '食 +', heal: '命 +', cold: '寒 −' }[k] + Math.abs(it[k]))).join('・');
  if (!CK.peng.recipes.find(x => x.id === id)) CK.peng.recipes.push(Object.assign({ id, grade: 'fan', name, g, lead: null, use: {}, eff }, r));
}
// 收的店：天星分號（什麼都收）、魚販、客棧；霉的誰都不收。魚販架上平常有幾份魚乾
SHOPS.hy_fish.only.push(...DRY_GOODS); SHOPS.hy_fish.stock.push(['dry_fish', 3, 5]);
{ const BM0 = buysMult; buysMult = function (sh, it) { return DRY_MOLD.includes(it.id) ? 0 : DRY_GOODS.includes(it.id) && !it.st && sh === 'hy_inn' ? 1 : BM0(sh, it); }; }
// 囤冬那幾天乾貨行情 ×1.3：囤冬（歲時）還沒做，先回 1；做了的那一項改這裡
function dryPriceMult() { return 1; }
SELL_MULTS.push((e, it) => (DRY_GOODS.includes(it.id) ? dryPriceMult() : 1));
// 釣魚的餌（fish.js）：霉的排在肉屑後面、魚乾最後；兩樣都算腥餌（容易引大魚）
FISH_BAITS.splice(1, 0, ...DRY_MOLD); FISH_BAITS.push('dry_fish');
for (const id of [...DRY_MOLD, 'dry_fish']) FISH_BIG_BAIT.add(id);
// 霉的埋進田裡漚肥（同藥渣：這一輪收成 +1；farm.js）
{ const TU0 = toolUse; toolUse = function (idx) {
  const it = P.inv[idx]; if (!it || !DRY_MOLD.includes(it.id)) return TU0(idx);
  closePanel(); const p = fmAdj(p => p.till && (!fmIdle(p) || !p.crop));
  if (!p) { log('要站在田邊才埋得進去。', 'bad'); return true; }
  if (p.fz) { log('這一畦這一輪已經施過肥了。', 'bad'); return true; }
  takeItems(it.id, 1); p.fz = 'dregs'; passTime(2, {});
  log(`你把${ITEMS[it.id].n}埋進田裡漚肥：這一輪收成多一份。`, 'good'); return true;
}; }

/* ---------- 狀態 ---------- */
function dryS() {
  if (!S.dry) S.dry = {};
  const D = S.dry; if (!D.racks) D.racks = []; if (D.h === undefined) D.h = Math.floor(S.t / 60);
  if (!D.racks.some(r => r.own === 'farm')) D.racks.push({ m: 'wild', x: DRYC.farm[0], y: DRYC.farm[1], own: 'farm', slots: [], news: [] });
  return D;
}
const dryAt = (m, x, y) => dryS().racks.find(r => r.m === m && r.x === x && r.y === y) || null;
const dryKind = (s) => DRY_IN[s.id][0];
const dryNeedH = (s) => DRYC.hours[dryKind(s)] * (1 - DRYC.perLv * Math.floor(profLv('peng') / 25));
const dryLeft = (s) => Math.max(1, Math.ceil(dryNeedH(s) - (s.p || 0)));   // 再晴幾個時辰
// 收下來是什麼：[物品, 份]（沒乾的收回原樣）
function dryOut(s) {
  const k = DRY_IN[s.id];
  if (s.st === 'mold') return [k[0] === 'meat' ? 'mold_meat' : 'mold_fish', 1];
  if (s.st !== 'dry') return [s.id, 1];
  return k[0] === 'meat' ? [s.salt ? (s.w ? 'dry_larou_w' : 'dry_larou') : 'dry_jerky', 1] : [s.salt ? 'dry_salted' : 'dry_fish', k[1]];
}
const dryWx = (m, t) => SHL_TIME.weatherHere(t, (MAPS[m] && MAPS[m].wx) || '-');
const dryWind = (t) => wxLive() && SHL_TIME.windAt(t).level >= 1;   // 測試（ACT_FAST）裡沒有風，除非 WX_FORCE（照 wx.js）
// 這一個小時曬得到幾個晴時辰：晴 1、陰 0.5、雨雪霧 0；有風 ×1.25；冬天晴冷 ×1.2；夜裡 ×0.5
function dryRate(m, t) {
  const w = dryWx(m, t + 30); if (DRY_STOP.has(w)) return 0;
  let r = w === 'overcast' ? DRYC.overcast : 1;
  if (dryWind(t + 30)) r *= DRYC.wind;
  if (w === 'clear' && SHL_TIME.seasonOf(t) === 3) r *= DRYC.winter;
  if (SHL_TIME.phaseOf(t + 30) === 'night') r *= DRYC.night;
  return r;
}
// 「最快再一天半」：照一天平均每小時 0.75 個晴時辰（白天 1、夜裡 0.5）估
function dryWhen(h) {
  const real = h / 0.75; if (real < 12) return `${Math.max(1, Math.round(real))} 小時`;
  const d = Math.round(real / 12) / 2, w = ['', '一', '兩', '三', '四', '五', '六', '七', '八', '九', '十'];
  return d === Math.floor(d) ? `${w[d] || d} 天` : `${d < 1 ? '' : w[Math.floor(d)] || Math.floor(d)}${d < 1 ? '半天' : '天半'}`;
}
function dryLine(r) {
  const n = r.slots.length, fresh = r.slots.filter(s => !s.st);
  if (!n) return '空的・掛魚肉';
  const kinds = Object.keys(DRY_KIND).map(k => [DRY_KIND[k][1], r.slots.filter(s => dryKind(s) === k).length]).filter(x => x[1]).map(x => x.join(' ')).join('、');   // 掛的是什麼（V2-UB）
  return `${n}/${DRYC.slots}・` + (fresh.length ? '最快再' + dryWhen(Math.min(...fresh.map(dryLeft))) : r.slots.some(s => s.st === 'dry') ? '乾了，可以收' : '都霉了') + `・${kinds}`;
}
const dryPlace = (r) => (r.own === 'farm' ? '南門菜地的曬架' : `${regionName(r.x, r.y)}的曬架`);
const dryNews = (r, t, c) => (r.news || (r.news = [])).push([t, c || '']);
const dryRented = () => !!(S.farm && S.farm.plots.some(p => p.site === 'nan'));
// 南門菜地的架子租了田才用得到（架上還有東西的照樣收得下來）
const dryLock = (r) => (r.own === 'farm' && !dryRented() && !r.slots.length ? '還沒租田・南門菜地的曬架租了田才用得到，找鎮衙的里正租' : '');

/* ---------- 每個小時：曬、清晨擲霉與蛆、半夜擲偷吃與引狼 ---------- */
function dryHour(t) {
  const mod = ((t % 1440) + 1440) % 1440;
  for (const r of dryS().racks) {
    if (!r.slots.length) continue;
    if (mod === 360) dryDawn(r, t);
    if (mod === 120) dryNight(r, t);
    const rate = dryRate(r.m, t, r), wet = DRY_WET.has(dryWx(r.m, t + 30));
    let done = 0;
    for (const s of r.slots) { if (s.st) continue; if (wet) s.wet = 1; s.p = (s.p || 0) + rate; if (s.p >= dryNeedH(s)) { s.st = 'dry'; done++; } }
    if (done) dryNews(r, `${done} 份曬乾了，可以收了。`, 'good');
  }
}
function dryDawn(r, t) {
  const summer = SHL_TIME.seasonOf(t) === 1;
  for (const s of r.slots) {
    if (!s.st && !s.salt) {
      const nm = ITEMS[s.id].n;
      if (s.wet && dryRnd() < DRYC.mold) { s.st = 'mold'; dryNews(r, `淋了雨雪受潮，一份${nm}發霉了。`, 'bad'); }
      else if (summer && dryRnd() < DRYC.maggot[dryKind(s)]) { s.st = 'mold'; dryNews(r, `天熱生了蛆，一份${nm}壞掉了。`, 'bad'); }
    }
    s.wet = 0;
  }
}
// 你在架子 3 格內、身邊 3 格內有燒著的營火：野獸不敢來
function dryGuarded(r, t) {
  if (r.m !== mapId() || P._away || Math.max(Math.abs(P.x - r.x), Math.abs(P.y - r.y)) > DRYC.guard) return false;
  return (S.fires || []).some(f => f.until > t && Math.max(Math.abs(f.x - P.x), Math.abs(f.y - P.y)) <= DRYC.guard);
}
function dryNight(r, t) {
  if (dryGuarded(r, t)) return;
  if (r.m === mapId() && r.slots.some(s => dryKind(s) === 'meat' && s.st !== 'mold') && dryRnd() < DRYC.wolf && dryWolf(r)) dryNews(r, '夜裡有狼聞著肉味摸到曬架附近，小心。', 'bad');
  if (dryRnd() < DRYC.steal[r.own]) {
    const n = Math.min(r.slots.length, dryRnd() < 0.5 ? 1 : 2), who = ['烏鴉', '狐狸', '狼'][Math.floor(dryRnd() * 3)], got = [];
    for (let i = 0; i < n; i++) { const s = r.slots.splice(Math.floor(dryRnd() * r.slots.length), 1)[0]; got.push(ITEMS[dryOut(s)[0]].n); }
    dryNews(r, `夜裡${who}來過，叼走了${got.join('、')}。`, 'bad');
  }
}
// 跟血腥味一樣：放一隻狼在 6–9 格外，家設在架子那格（天亮沒在追人就散了，skin.js beastDawn）
function dryWolf(r) {
  for (let i = 0; i < 40; i++) {
    const a = dryRnd() * Math.PI * 2 + i, d = 6 + (i % 4), x = r.x + Math.round(Math.cos(a) * d), y = r.y + Math.round(Math.sin(a) * d);
    if (!inb(x, y) || !passMon(x, y) || entAt(x, y) || (x === P.x && y === P.y)) continue;
    const e = mkMon('wolf', x, y, 'D' + S.uid++); e.hx = r.x; e.hy = r.y; e.smell = 1; S.ents.push(e); return e;
  }
  return null;
}
function dryTick() {
  if (!S || !P) return;
  const D = dryS(), h = Math.floor(S.t / 60); if (D.h > h) D.h = h;
  const h0 = D.h; while (D.h < h) { dryHour(D.h * 60); D.h++; }
  if (P._away) return;
  if (D.h !== h0) drySync();   // 換了小時：滴不滴水、乾了幾份
  for (const r of D.racks) if (r.m === mapId() && r.news && r.news.length) { for (const [t, c] of r.news) log(`【曬架】${dryPlace(r)}：${t}`, c); r.news = []; }
}
{ const TP0 = tickPlayer; tickPlayer = function (o) { TP0(o); dryTick(); }; }

/* ---------- 寫回地圖（跟營火一起：fireSync 每步、換圖、讀檔都會叫） ---------- */
let DRY_KS = [];
// 架子的樣子（art_dry.js）：每份＝種類 m／f ＋ 階段 0 鮮、1 三成、2 七成、3 乾透、x 霉 ＋ 抹鹽 s
const dryLook = (r) => r.slots.map(s => DRY_KIND[dryKind(s)][0] + (s.st === 'mold' ? 'x' : s.st === 'dry' ? '3' : String(Math.min(2, Math.floor((s.p || 0) / dryNeedH(s) * 3)))) + (s.salt ? 's' : '')).join(',');
function dryVar(r) {
  return dryLookIdx(dryLook(r)) * 2 + (r.slots.length && outdoors() && DRY_WET.has(dryWx(r.m, S.t)) ? 1 : 0);
}
function dryPut(id) { if (!S) return; for (const r of dryS().racks) if (r.m === id) { const k = K(r.x, r.y); OB[k] = O.DRY_RACK; OVAR[k] = dryVar(r); DRY_KS.push(k); } }
function drySync() {
  for (const k of DRY_KS) if (OB[k] === O.DRY_RACK) { OB[k] = 0; delete OVAR[k]; }
  DRY_KS = []; if (S && OB) dryPut(mapId());
}
{ const FS0 = fireSync; fireSync = function () { FS0(); drySync(); }; }
// 地圖重蓋時先擺好（採集點才會避開；照 farm.js）
{ const PN0 = placeNodes; placeNodes = function (from) { const id = ksMapNow(); if (id) dryPut(id); PN0(from); }; }
// 溪口村：獵戶木屋東邊擺一座（只看得到）
{ const B0 = MAPS.xikou.build; MAPS.xikou.build = function () { B0(); const k = K(...DRYC.show); OB[k] = O.DRY_SHOW; delete OVAR[k]; }; }

/* ---------- 搭、拆 ---------- */
const dryFront = () => { const d = P.face || [P.fx || 1, 0]; return [P.x + d[0], P.y + d[1]]; };
function dryBuildWhy() {
  if (!outdoors()) return '這裡搭不了曬架';
  if (inTown(P.x, P.y)) return '鎮上街面不能搭曬架';
  if (dryS().racks.filter(r => r.own === 'wild').length >= DRYC.max) return `你已經有 ${DRYC.max} 座曬架了，拆掉一座才能再搭`;
  const [x, y] = dryFront(), k = K(x, y);
  if (!inb(x, y) || inTown(x, y)) return '鎮上街面不能搭曬架';
  if (OB[k] || !passable(x, y) || entAt(x, y) || corpseAt(x, y) || ROAD[k] || BIN[k] >= 0 || ZN[k] >= 0 || GR[k] === G.FIELD || NODE_AT[k] || S.gitems.some(g => g.x === x && g.y === y))
    return '面前那一格搭不了（要空地，不能是路、田或別人的地方）';
  return '';
}
const dryWood = () => countItem('wood') + countItem('wood_wet');
const dryNeedWood = () => (dryWood() < DRYC.wood ? `缺柴・還差 ${DRYC.wood - dryWood()} 根（野外撞樹撿柴）` : '');
// 露宿選單（camp.js campMenu）的那一項
function dryOpt() { const why = dryBuildWhy() || dryNeedWood(); return optHTML({ act: 'rack', label: '搭曬架', extra: why || `柴 ${DRYC.wood} 根・${DRYC.mins} 分鐘・立在面前那一格`, dis: !!why }); }
function dryBuild() {
  const why = dryBuildWhy() || dryNeedWood(); if (why) { log(why + '。', 'bad'); return false; }
  if (dangerNear()) { foeLog('沒辦法搭曬架'); return false; }
  const [x, y] = dryFront();
  actRing(DRYC.mins, '搭曬架', () => {
    if (!passTime(DRYC.mins, { fat: 2 })) { if (!S.over && !S.arrest) log('你被打斷了，曬架沒搭成。', 'bad'); return; }
    const w2 = dryBuildWhy() || dryNeedWood(); if (w2) return log(w2 + '。', 'bad');
    const dw = Math.min(countItem('wood'), DRYC.wood); takeItems('wood', dw); takeItems('wood_wet', DRYC.wood - dw);
    dryS().racks.push({ m: mapId(), x, y, own: 'wild', slots: [], news: [] });
    log(`你把 ${DRYC.wood} 根柴綁成一座曬架，能掛 ${DRYC.slots} 份生肉或鮮魚。撞上去掛。`, 'good');
    drySync(); UI.refresh();
  });
  return true;
}
function dryRemove(r) {
  if (r.own !== 'wild' || r.slots.length) return;
  dryS().racks.splice(dryS().racks.indexOf(r), 1); addItem('wood', DRYC.back); passTime(10, {});
  log(`你把曬架拆了，拿回 ${DRYC.back} 根柴。`); drySync(); UI.refresh();
}

/* ---------- 掛、收 ---------- */
const dryBag = () => P.inv.filter(it => DRY_IN[it.id]);
const drySaltOk = () => dryS().sc > 0 || countItem('salt') > 0;
function dryHang(r, it, salt) {
  if (r.slots.length >= DRYC.slots) return log('曬架掛滿了。', 'bad');
  if (salt && !drySaltOk()) return log(needItem('salt') + '。', 'bad');
  const i = P.inv.indexOf(it); if (i < 0) return;
  const D = dryS(); if (salt) { if (!D.sc) { takeItems('salt', 1); D.sc = 2; } D.sc--; }
  removeItem(i, 1);
  r.slots.push({ id: it.id, salt: salt ? 1 : 0, p: 0, w: SHL_TIME.seasonOf(S.t) === 3 ? 1 : 0, st: '' });
  D.hung = (D.hung || 0) + 1;
  log(`你把一份${ITEMS[it.id].n}${salt ? '抹了鹽' : ''}掛上曬架，晴天要曬 ${Math.round(dryNeedH(r.slots[r.slots.length - 1]))} 小時。`);
  drySync(); UI.refresh();
}
function dryTake(r, i) {
  const s = r.slots[i]; if (!s) return;
  r.slots.splice(i, 1); const [id, n] = dryOut(s); addItem(id, n);
  if (s.st === 'dry') { gainProf('peng', 1); dryS().got = (dryS().got || 0) + 1; }
  log(s.st === 'dry' ? `收下${ITEMS[id].n} ×${n}。` : s.st === 'mold' ? `你把${ITEMS[id].n}拿了下來。` : `${ITEMS[id].n}還沒乾，原樣收了回來${s.salt ? '（鹽白抹了）' : ''}。`, s.st === 'dry' ? 'good' : '');
  drySync(); UI.refresh();
}

/* ---------- 撞曬架：面板（左邊背包裡能掛的、右邊架上六個位子） ---------- */
const dryShow = (s) => ({ id: dryOut(s)[0], n: 1 });
const dryBr = (s) => (s.st === 'dry' ? '乾' : s.st === 'mold' ? '霉' : String(dryLeft(s)));
const dryTip = (s) => (s.st === 'dry' ? `曬乾了：收下來是${ITEMS[dryOut(s)[0]].n} ×${dryOut(s)[1]}` : s.st === 'mold' ? '壞了：只能當餌或埋進田裡漚肥' : `再晴 ${dryLeft(s)} 小時${s.salt ? '・抹了鹽' : '・沒抹鹽，淋雨會霉'}`);
const DRY_NONE = '<span class="gc none"></span>';
function dryPanel(r) {
  openPanel({ live: 1, sel: null,
    render() {
      const bag = dryBag(), sl = r.slots, sel = this.sel;
      const it = sel && sel[0] === 'b' ? bag[sel[1]] : null, s = sel && sel[0] === 's' ? sl[sel[1]] : null;
      if (sel && !it && !s) this.sel = null;
      const L = gridHTML(bag, { act: 'pick', arg: (x, i) => 'b' + i, sel: (x) => x === it, rows: 3 });
      const Rg = gridHTML(sl.map(dryShow), { act: 'pick', arg: (x, i) => 's' + i, sel: (x, i) => sl[i] === s, br: (x, i) => dryBr(sl[i]), no: (x, i) => sl[i].st === 'mold', mark: (x, i) => (sl[i].salt ? '鹽' : ''), tip: (x, i) => dryTip(sl[i]), rows: 1 })
        .replace(DRY_NONE.repeat(GRID_COLS - sl.length), DRY_NONE.repeat(DRYC.slots - sl.length));
      const full = sl.length >= DRYC.slots, D = dryS(), rate = dryRate(r.m, Math.floor(S.t / 60) * 60, r), nDry = sl.filter(x => x.st === 'dry').length;
      let btn = '';
      if (it) btn = optHTML({ act: 'hang', label: '掛上', dis: full }) + optHTML({ act: 'salt', label: dryMore.salt(r) || '抹鹽再掛', extra: D.sc ? `鹽還能抹 ${D.sc} 份` : `粗鹽 1 份抹 2 份・身上 ${countItem('salt')}`, dis: full || !drySaltOk() }) + dryMore.btns(r, full);
      else if (s) btn = optHTML({ act: 'take', label: s.st === 'dry' ? '收下來' : s.st === 'mold' ? '拿下來' : '收下來（還沒乾，收回原樣）' });
      if (nDry) btn += optHTML({ act: 'all', label: `收下乾了的（${nDry}）` });
      if (!it) btn += dryMore.btns(r);
      if (r.own === 'wild' && !sl.length) btn += optHTML({ act: 'down', label: '拆掉', extra: `柴拿回 ${DRYC.back} 根` });
      const wx = SHL_DATA.TIME_STR.weather[dryWx(r.m, S.t)] || '';
      const note = `<p class="note tline">現在${wx}，1 小時曬得到 ${Math.round(rate * 100) / 100} 個晴時辰（晴 1、陰 0.5、雨雪霧不乾；有風、冬天晴冷更快，夜裡減半）。肉要 ${Math.round(DRYC.hours.meat * (1 - DRYC.perLv * Math.floor(profLv('peng') / 25)))}、魚要 ${Math.round(DRYC.hours.fish * (1 - DRYC.perLv * Math.floor(profLv('peng') / 25)))} 個晴時辰。沒抹鹽的淋雨會霉、夏天會生蛆。${r.own === 'wild' ? '夜裡沒人顧，野獸會來叼。' : ''}${dryMore.note(r)}</p>`;
      return { title: `曬架<small>${esc(dryPlace(r))}</small>`, cls: 'g2w dryp',
        body: `${note}${g2HTML(['背包裡能掛的', '肉、魚、菇果菜', L], ['架上', `${sl.length}／${DRYC.slots}`, Rg])}${gbarHTML(it || (s && dryShow(s)), btn + optHTML({ act: 'close', label: '離開' }), s ? esc(dryTip(s)) : bag.length ? '' : '背包裡沒有能掛的東西。')}` };
    },
    dbl() { if (this.sel && this.sel[0] === 'b') this.on.hang.call(this); else this.on.take.call(this); },
    key(c) { return pairKey(this, c, [['b', dryBag()], ['s', r.slots]]); },
    on: {
      pick(a) { this.sel = [a[0], +a.slice(1)]; },
      hang() { const it = dryBag()[this.sel[1]]; if (it) dryHang(r, it, 0); },
      salt() { const it = dryBag()[this.sel[1]]; if (it) dryHang(r, it, 1); },
      take() { dryTake(r, this.sel[1]); this.sel = null; },
      all() { for (let i = r.slots.length - 1; i >= 0; i--) if (r.slots[i].st === 'dry') dryTake(r, i); this.sel = null; },
      down() { closePanel(); dryRemove(r); },
      ...dryMore.on
    } });
}
document.head.insertAdjacentHTML('beforeend', '<style>.dryp .g2 section:last-child .grid { grid-template-columns: repeat(3, 44px); } .dryp .gb-t { min-width: 210px; }</style>');
ODEF[O.DRY_RACK].use = (x, y) => { const r = dryAt(mapId(), x, y); if (r && !dryLock(r)) dryPanel(r); };
ODEF[O.DRY_RACK].hint = (k, x, y) => {
  const r = dryAt(mapId(), x, y); if (!r) return null; const lock = dryLock(r);
  return { how: '撞上去', act: dryLine(r), t: '', st: r.own === 'wild' && !r.slots.length ? '空的可以拆（柴拿回 2 根）' : '', off: !!lock, need: lock };
};
ODEF[O.DRY_SHOW].use = () => UI.info('獵戶的曬架', '橫桿上掛著幾條深褐色的肉乾、兩條魚乾，還有一條沒乾透的肉。\n自己的曬架在野外按 R「搭曬架」（柴 3 根）。');
ODEF[O.DRY_SHOW].hint = () => ({ how: '撞上去', act: '看看', t: '', st: '獵戶曬的肉乾，自己的在野外按 R 搭', off: true });

/* ---------- 教與說明 ---------- */
TEACH.m_dry = { who: 'stall_fish', help: '風乾', q: '魚和肉怎麼曬乾？',
  say: '魚肉一時吃不完？野外按 R 搭個曬架，柴三根就夠，撞上去把生肉、鮮魚掛上，等天晴曬個一兩天就是魚乾肉乾。怕下雨就抹把鹽。先掛一份試試。',
  goal: { t: '在曬架上掛一份魚或肉', n: 1, c: () => (S.dry && S.dry.hung) || 0 }, ok: '對嘍。曬好的魚乾拿來，我也收。這把鹽給你抹魚。', gift: [['salt', 1]] };
GDATA.WAYS.m_dry = { life: 'live', kind: 'mech', t: '風乾', text: '野外按 R「搭曬架」（柴 3 根），撞上去把生肉、鮮魚掛上，等天晴曬乾；抹鹽的不怕霉。', done: () => !!(S.dry && S.dry.got) };
HELP_CAT['風乾'] = 1;
HELP_GROUP[1].push('風乾'); HELP_LEAD['風乾'] = '生肉、鮮魚掛上曬架等天晴曬乾：肉乾、臘肉、魚乾、鹹魚，輕、放得久、不用生火就能吃。野外按 R「搭曬架」。';
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0(), H = DRYC.hours;
  p.push(['風乾', kv([
    ['曬架', `野外按 R「搭曬架」：柴 ${DRYC.wood} 根、${DRYC.mins} 分鐘，立在面前那一格（鎮上街面不能搭），一人最多 ${DRYC.max} 座，空的撞上去可以拆（柴拿回 ${DRYC.back} 根）。南門菜地附一座，租了田才用得到`],
    ['掛', `撞曬架：左邊是背包裡的生肉、鮮魚，右邊架上 ${DRYC.slots} 個位子，右下角寫還要再晴幾個時辰。抹鹽再掛：粗鹽 1 份抹 2 份。沒乾的也能收，收回原樣`],
    ['多久', `肉 ${H.meat}、魚 ${H.fish} 個晴時辰；烹食熟練每 25 點快一成。晴 ×1、陰 ×0.5、雨雪霧不乾；有風再 ×1.25、冬天晴冷 ×1.2；夜裡減半。人不在那張圖也照曬`],
    ['怕什麼', `沒抹鹽的：淋過雨雪的隔天清晨 ${DRYC.mold * 100}% 發霉；夏天每天清晨肉 ${DRYC.maggot.meat * 100}%、魚 ${DRYC.maggot.fish * 100}% 生蛆。野外的架子每晚 ${DRYC.steal.wild * 100}% 被烏鴉、狐、狼叼走 1–2 份（你在 ${DRYC.guard} 格內守著營火就不會），菜園的 ${DRYC.steal.farm * 100}%；掛著肉的架子會引狼。看天色，下雨前收下來`],
    ['做出來', '生肉 → 肉乾（飽 28）；抹鹽 → 臘肉（飽 34，冬天掛的多「暖」味）；鮮魚 → 魚乾（飽 20；小魚 1 份，鯉、鱔、銀梭 2 份，赤鱗 3 份）；抹鹽 → 鹹魚（飽 24）。都不用生火就能吃，也能下鍋：臘肉＋粟或玉米蒸飯、鹹魚＋蘿蔔或白菜燉'],
    ['霉的', '霉掉的肉、魚不能吃：當餌（腥，容易引大魚），或在背包裡選「埋進田裡」漚肥（這一輪收成多一份）。魚乾也能當餌'],
    ['賣', '天星分號、魚販、老窯客棧收乾貨；魚販架上平常有幾份魚乾'],
    ['熟練', '收下一份乾貨，烹食 +1']])]);
  return p;
}; }
