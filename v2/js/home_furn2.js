'use strict';
/* 第 38 批 8B 通用家具：補齊家具表（睡、收、做、坐、擺、種、亮、看）與它們的作用。畫在 art_home2.js；骨架在 home.js、home_furn.js（8A）。
 * 都接現成的系統：坐＝rest（鎮上的歇腳）；製作檯＝craftStation（home.js 包好，不收借用費）；曬架＝dry.js 的一座（own 'home'，沒人叼）；
 * 盆栽、大宅院子的田＝farm.js 的一畦（own 'home'，不用租、不會被摘、不會被拱）；箱櫃＝S.cont（slots 限格數、only 'med' 限藥）。
 * 架子（show）：S.home.s[宅地].sh = { "相對x,相對y"（架子那一塊的左上格）: [物品, ...] }，物品照背包一格的原樣存一件（n 1，品級、贓、落款、詞綴都留著）。
 *
 * 舒適的平衡（HOME_N.LV：像樣 8、舒服 18、講究 30；同一樣第二件算一半、第三件起不算，HOME_N.DIM）：
 *   睡  舊床 0/1、木床 60/5、雕花大床 240/12          收  舊箱 0/0、木箱 40/1、大櫃 120/4、藥櫃 90/3
 *   做  灶 80/1、藥爐 120/1、鞣皮架 70/0、曬架 50/0、工作桌 60/1、鍛爐與鐵砧 300/0
 *   坐  桌 25/2、椅 20/2、長凳 30/2、矮榻 60/4          擺  兵器架 50/3、甲架 70/4、書架 60/4、盆栽 30/2
 *   亮  油燈 15/1、燭台 25/2、燈籠 40/3                看  地毯 40/3、屏風 80/5、掛畫 50/3、花瓶 20/1、獸首 150/6（四樣）
 *   （價/舒適）大多一兩換 0.06–0.08 分，便宜的小東西一兩換得多、但只有一分兩分。
 *   小屋：屋裡 20 格，花 250 兩左右擺滿便宜的（椅、桌、燭台、燈籠、長凳、盆栽、花瓶、油燈、地毯）＝19 分，到「舒服」；小屋最多舒服。
 *   中宅：300 兩挑最划算的只到 23 分（舒服）；認真佈置 400–600 兩（雕花大床、屏風、掛畫、燈籠、矮榻、書架…）到「講究」。tests/home.js 第 13 段驗。 */

/* ---------- 家具表（通用的，各地都買得到） ---------- */
homeFurn({ id: 'bed_carve', n: '雕花大床', o: O.HM_BED_CARVE, size: [1, 2], rot: true, price: 240, comfort: 12, cat: 'bed', sleep: 1, t: '朱漆描金的大床，睡得好的時間最長' });
homeFurn({ id: 'cabinet', n: '大櫃', o: O.HM_CABINET, size: [2, 1], rot: true, price: 120, comfort: 4, cat: 'box', cont: 1, slots: 48, t: '兩扇門的大衣櫃，格子比木箱多一倍' });
homeFurn({ id: 'med_cab', n: '藥櫃', o: O.HM_MEDCAB, price: 90, comfort: 3, cat: 'box', cont: 1, slots: 32, only: 'med', t: '一格一格的藥斗，只放藥材與藥' });
homeFurn({ id: 'yao_stove', n: '藥爐', o: O.HM_YAOLU, price: 120, comfort: 1, cat: 'craft', craft: 'yao', station: 'apoth', light: 1.5, t: '自己的藥爐：煉藥不收借用費' });
homeFurn({ id: 'tan_rack', n: '鞣皮架', o: O.HM_TANRACK, price: 70, comfort: 0, cat: 'craft', craft: 'pi', station: 'rack', t: '自己的皮架：做皮件不收借用費' });
homeFurn({ id: 'dry_rack', n: '曬架', o: O.HM_DRY, price: 50, comfort: 0, cat: 'craft', dry: 1, where: 'any', t: '掛生肉鮮魚風乾；在家裡沒有野獸來叼' });
homeFurn({ id: 'workbench', n: '工作桌', o: O.HM_WORKBENCH, price: 60, comfort: 1, cat: 'craft', craft: 'fu', station: 'fuan', t: '擺著筆墨黃紙：畫符不收借用費' });
homeFurn({ id: 'forge', n: '鍛爐與鐵砧', o: O.HM_FORGE, size: [2, 1], price: 300, comfort: 0, cat: 'craft', craft: 'duan', station: 'forge', tiers: ['mid', 'big'], light: 2.5, t: '在家打鐵，不收借用費（中宅、大宅才放得下）' });
homeFurn({ id: 'bench', n: '長凳', o: O.HM_BENCH, size: [2, 1], rot: true, price: 30, comfort: 2, cat: 'seat', sit: 1, t: '一條長凳，坐下歇一會兒' });
homeFurn({ id: 'couch', n: '矮榻', o: O.HM_COUCH, size: [2, 1], rot: true, price: 60, comfort: 4, cat: 'seat', sit: 1, t: '鋪了青緞墊子的矮榻，坐下歇一會兒' });
homeFurn({ id: 'weapon_rack', n: '兵器架', o: O.HM_WRACK, price: 50, comfort: 3, cat: 'show', show: 1, showKind: 'weapon', t: '擺一件兵器，看得到' });
homeFurn({ id: 'armor_rack', n: '甲架', o: O.HM_ARACK, price: 70, comfort: 4, cat: 'show', show: 1, showKind: 'armor', t: '擺一件甲、盾或衣帽，看得到' });
homeFurn({ id: 'bookshelf', n: '書架', o: O.HM_SHELF, size: [2, 1], price: 60, comfort: 4, cat: 'show', show: 6, showKind: 'book', t: '放六本書卷殘頁，擺著的不佔背包' });
homeFurn({ id: 'pot', n: '盆栽', o: O.HM_POT, price: 30, comfort: 2, cat: 'plant', plant: 1, t: '一盆種一株藥草，照種田的規矩下種、澆水' });
homeFurn({ id: 'candle', n: '燭台', o: O.HM_CANDLE, price: 25, comfort: 2, cat: 'light', light: 2.5, t: '三根蠟燭，夜裡照亮身邊' });
homeFurn({ id: 'lantern', n: '燈籠', o: O.HM_LANTERN, price: 40, comfort: 3, cat: 'light', light: 5, where: 'any', t: '紅紙燈籠，夜裡照得遠' });
homeFurn({ id: 'screen', n: '屏風', o: O.HM_SCREEN, size: [2, 1], rot: true, price: 80, comfort: 5, cat: 'decor', t: '四扇絹面屏風，畫著淡墨山水' });
homeFurn({ id: 'painting', n: '掛畫', o: O.HM_PAINT, price: 50, comfort: 3, cat: 'decor', t: '一幅遠山與月的立軸' });
homeFurn({ id: 'vase', n: '花瓶', o: O.HM_VASE, price: 20, comfort: 1, cat: 'decor', t: '青花瓶插兩枝花' });
// 獸首：打倒過那個頭目才列在「買新的」（現成的擊殺紀錄：見聞錄 S.codex，各圖 KILL_HOOKS 打倒時 loreAdd）
for (const [id, n, o, cx, who] of [['tr_zhuhuai', '諸懷首', O.HM_TR_ZHUHUAI, 'c_dh_zhuhuai', '單狐山的諸懷'], ['tr_fei', '蜚首', O.HM_TR_FEI, 'c_zd_fei', '鎮東的蜚'],
  ['tr_turtle', '旋龜王的殼', O.HM_TR_TURTLE, 'c_nsb_wb', '旋龜王'], ['tr_huodou', '禍斗首', O.HM_TR_HUODOU, 'c_nsa_huodou', '禍斗']])
  homeFurn({ id, n, o, price: 150, comfort: 6, cat: 'decor', t: `你打倒的${who}，做成了掛牌`, need: () => !!(S && S.codex && S.codex.includes(cx)) });

/* ---------- 坐：照鎮上的歇腳（game.js rest：一小時，疲累 −10），第一下只說明 ---------- */
function homeSit(D, x, y, k) {
  if (dangerNear()) return log('附近有敵人，沒辦法休息。', 'bad');
  if (homeAsk(k, x, y, `坐在${D.n}上歇著・約 1 小時`)) return;
  rest(1);
}

/* ---------- 架子：擺兵器、甲、書（show、showKind） ---------- */
const HM_SHOW_O = new Set();   // 哪幾種物件是架子（art_home2.js 畫完架子再疊擺著的東西）
{ const f0 = homeFurn; homeFurn = function (d) { const D = f0(d); if (D.show) HM_SHOW_O.add(D.o); return D; }; }
for (const D of Object.values(HOME_FURN)) if (D.show) HM_SHOW_O.add(D.o);
const hmShowKey = (f) => f[1] + ',' + f[2];
function homeShowFits(D, it) {
  const I = it && ITEMS[it.id]; if (!I || I.t === 'quest' || it.id === 'gold') return false;
  const k = D.showKind || 'any';
  return k === 'weapon' ? I.t === 'weapon' : k === 'armor' ? I.t === 'armor' || (I.t === 'gear' && ['head', 'chest', 'gloves', 'boots'].includes(I.slot)) : k === 'book' ? I.t === 'book' || I.t === 'scroll' : true;
}
// 這一格擺著的那個架子：[家具, 架上的東西（陣列，存檔裡那一份）, 存檔的那一筆]
function homeShowAt(k) {
  const a = HM_AT.get(k), R = a && homeRec(a.sid), f = R && R.f[a.i], D = f && HOME_FURN[f[0]]; if (!D || !D.show) return null;
  const sh = R.sh || (R.sh = {}); return [D, sh[hmShowKey(f)] || (sh[hmShowKey(f)] = []), f];
}
function homeShowPut(L, D, it) {
  const i = P.inv.indexOf(it); if (i < 0 || L.length >= D.show || !homeShowFits(D, it)) return;
  L.push(Object.assign({}, it, { n: 1 })); removeItem(i, 1); log(`你把${itemName(it)}擺上了${D.n}。`); UI.refresh();
}
function homeShowTake(L, D, j) {
  const it = L[j]; if (!it) return; L.splice(j, 1);
  addItem(it.id, 1, it.st || 0, it.q, it.lk, ixOf(it)); log(`你從${D.n}上拿下了${itemName(it)}。`); UI.refresh();
}
// 撞架子：小卡（不是面板）——架上的點了拿下來，背包裡放得上去的點了擺上去
function homeShowCard(D, x, y, k) {
  const A = homeShowAt(k); if (!A) return; const L = A[1], full = L.length >= D.show, w = HM_SHOWW[D.showKind] || '東西';
  const bag = P.inv.filter(it => homeShowFits(D, it)).slice(0, Math.max(0, 9 - L.length));
  const again = () => homeShowCard(D, x, y, k);
  const opts = L.map((it, j) => ({ label: `拿下來・${itemName(it)}`, ic: it.id, fn: () => { homeShowTake(L, D, j); again(); } }))
    .concat(bag.map(it => ({ label: `擺上去・${itemName(it)}${full ? '（架上滿了）' : ''}`, ic: it.id, dis: full, fn: () => { homeShowPut(L, D, it); again(); } })));
  headOpen({ kind: 'obj', at: [x, y], title: `${D.n}（${L.length}／${D.show}）`,
    text: (L.length ? `架上擺著${L.map(itemName).join('、')}。` : '架上空著。') + (bag.length ? '擺著的不佔背包。' : `背包裡沒有能擺的${w}。`), opts });
}
function homeShowHint(D, k) { const A = homeShowAt(k), n = A ? A[1].length : 0; return { how: '撞上去', act: `擺${HM_SHOWW[D.showKind] || '東西'}（${n}／${D.show}）`, t: '', st: n ? A[1].map(itemName).join('、') : '空著', off: false }; }
// 畫（art_home2.js）：架子那一格擺了什麼；沒擺回 null
function hmShowItems(o, k) { if (!HM_SHOW_O.has(o)) return null; const A = homeShowAt(k); return A && A[1].length ? [A[0], A[1], A[2][3]] : null; }
// 小卡的選項帶物品圖示（headOpen 的 obj 卡只有字；opts 寫了 ic 就在字前面放圖）
{ const h0 = headRender; headRender = function () {
  h0(); if (!HEAD || HEAD.kind !== 'obj' || !HEAD.opts.some(o => o.ic)) return;
  hmEl.querySelectorAll('.opt').forEach((b, i) => { const o = HEAD.opts[i], sp = b.querySelector('span'); if (o && o.ic && sp) sp.insertAdjacentHTML('beforebegin', `<img src="${itemIconURL(o.ic)}" alt="">`); });
}; }

/* ---------- 盆栽與大宅院子的田：farm.js 的一畦（own 'home'）；盆栽只種藥草 ---------- */
const homePot = (x, y) => farmBump(x, y);
const homePotHint = (k, x, y) => ODEF[O.FARM].hint(k, x, y);
{ const p0 = fmPlant; fmPlant = function (p) {
  if (!p.pot) return p0(p);
  const have = FM_ORDER.filter(c => FM_CROP[c].look === 'herb' && countItem(fmSeed(c)));
  if (!have.length) return log('盆栽只種得下一株藥草：身上沒有藥草種子（老藥農有賣）。', 'bad');
  if (have.length === 1) return fmSow(p, have[0]);
  const s = TM_F.seasonOf(S.t);
  UI.choice('下種', `這一盆要種什麼？現在是${FM_SEASON[s]}天。`, have.map(c => [`${FM_CROP[c].n}${FM_CROP[c].ss.includes(s) ? `（${FM_CROP[c].d} 天熟）` : '（這時節種不活）'}`, () => fmSow(p, c)]).concat([['算了']]));
}; }
// 盆栽那一格：farmSync 寫的是田，換回盆栽的圖（變體照田）
{ const s0 = farmSync; farmSync = function () {
  s0(); if (!S || !S.farm || !OB) return; const m = mapId();
  for (const p of S.farm.plots) if (p.pot && p.m === m) { const k = K(p.x, p.y), a = HM_AT.get(k), D = a && homeFurnDef(a); if (D && D.plant) { OB[k] = O.HM_POT; OVAR[k] = fmVar(p); } }
}; }
// 換季：荒掉的田要重翻——自己家的不用（一直是翻好的）
{ const n0 = fmNewDay; fmNewDay = function (d) { n0(d); for (const p of fmS().plots) if (p.own === 'home') p.till = 1; }; }

/* ---------- 曬架：dry.js 的一座（own 'home'）：沒有野獸來叼，也不引狼 ---------- */
DRYC.steal.home = 0;
{ const w0 = dryWolf; dryWolf = function (r) { return r.own === 'home' ? null : w0(r); }; }

/* ---------- 收起來之前：架子要拿空、盆栽沒種東西、曬架沒掛東西（home_furn.js homeTake 叫） ---------- */
function homeBusy(s, D, f, root) {
  const R = homeRec(s.id), x = root % MW, y = (root / MW) | 0;
  if (D.show && R.sh && (R.sh[hmShowKey(f)] || []).length) return `${D.n}上還擺著東西，先拿下來才收得起來`;
  if (D.plant) { const p = fmAt(s.map, x, y); if (p && p.crop && !fmIdle(p)) return `盆裡還種著${fmCropName(p)}，收成了才收得起來`; }
  if (D.dry) { const r = dryAt(s.map, x, y); if (r && r.slots.length) return `${D.n}上還掛著東西，先收下來才收得起來`; }
  return '';
}
function homeFree(s, D, f, root) {
  const R = homeRec(s.id), x = root % MW, y = (root / MW) | 0;
  if (D.show && R.sh) delete R.sh[hmShowKey(f)];
  if (D.plant && S.farm) { const p = fmAt(s.map, x, y); if (p) S.farm.plots.splice(S.farm.plots.indexOf(p), 1); }
  if (D.dry && S.dry) { const r = dryAt(s.map, x, y); if (r) S.dry.racks.splice(S.dry.racks.indexOf(r), 1); }
}

/* ---------- 對帳：照 S.home 補上（或拿掉）這張圖上自己家的田、盆栽、曬架的紀錄 ---------- */
function homeReconcile(m) {
  const plots = [], racks = [];
  for (const s of HOME_SITES) {
    if (s.map !== m || !homeMine(s.id)) continue;
    for (const [fx, fy] of s.fields) plots.push([s.x + fx, s.y + fy, 0, s.id]);
    for (const f of homeRec(s.id).f) { const D = HOME_FURN[f[0]]; if (!D || !(D.plant || D.dry)) continue;
      const root = homeRoot(homeFoot(D, s.x + f[1], s.y + f[2], f[3])), x = root % MW, y = (root / MW) | 0;
      if (D.plant) plots.push([x, y, 1, s.id]); else racks.push([x, y]); }
  }
  const has = (L, x, y) => L.some(q => q[0] === x && q[1] === y);
  if (plots.length || (S.farm && S.farm.plots.some(p => p.own === 'home' && p.m === m))) {
    const L = fmS().plots;
    for (let i = L.length - 1; i >= 0; i--) if (L[i].own === 'home' && L[i].m === m && !has(plots, L[i].x, L[i].y)) L.splice(i, 1);
    for (const [x, y, pot, sid] of plots) if (!fmAt(m, x, y)) { const p = { m, x, y, own: 'home', hm: sid, till: 1 }; if (pot) p.pot = 1; fmReset(p); L.push(p); }
  }
  if (racks.length || (S.dry && S.dry.racks && S.dry.racks.some(r => r.own === 'home' && r.m === m))) {
    const L = dryS().racks;
    for (let i = L.length - 1; i >= 0; i--) if (L[i].own === 'home' && L[i].m === m && !has(racks, L[i].x, L[i].y)) L.splice(i, 1);
    for (const [x, y] of racks) if (!dryAt(m, x, y)) L.push({ m, x, y, own: 'home', slots: [], news: [] });
  }
}
{ const a0 = homeApply; homeApply = function (m) { const r = a0(m); if (S && P) homeReconcile(m); return r; }; }
{ const s0 = homeSync; homeSync = function () { s0(); if (S && P && OB) { farmSync(); drySync(); } }; }

/* ---------- 箱櫃：格數（slots）、只收藥（only 'med'） ---------- */
const homeMed = (id) => { const I = ITEMS[id]; return !!I && (I.t === 'potion' || I.t === 'drug' || ['herb', 'potion'].includes(SHL_DATA.ITEM_CLASS[id]) || !!CK.yao.mats[id]); };
{ const pi0 = putInto; putInto = function (k, idx) {
  const a = HM_AT.get(k), D = a && homeFurnDef(a), c = S.cont[k], it = P.inv[idx];
  if (D && D.cont && c && it) {
    const no = (t) => { if ((S.log[S.log.length - 1] || {}).t !== t) log(t, 'bad'); };   // 「全放入」一件一件放：同一句不重複
    if (D.only === 'med' && !homeMed(it.id)) return no(`${D.n}只收藥材與藥。`);
    const stack = !ixOf(it) && c.items.some(x => x.id === it.id && (x.st || 0) === (it.st || 0) && gradeOf(x) === gradeOf(it) && (x.lk || 0) === (it.lk || 0) && !ixOf(x));
    if (D.slots && !stack && c.items.length >= D.slots) return no(`${D.n}放滿了（${D.slots} 格）。`);
  }
  return pi0(k, idx);
}; }
