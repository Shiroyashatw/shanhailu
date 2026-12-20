'use strict';
/* V2-2D 倒下：在哪醒、遺落的行囊（第 42 批「出門一趟」，總設計 docs/specs/batch42/README.md「倒下」）。
 * 在哪醒：dxWake(S.over) → { m, x, y, by 救你的人的名字, w 醒來的地方 }，game.js revive 照它搬人；身上有案回 null（照舊抬進牢）。
 *   倒在哪張圖（地城、室內照它外面那張，dxOut）→ DX_MAP 那一區的鎮 → DX_AT。鬥坑照舊抬回灰窯廟。
 * 遺落的行囊：倒下那一刻（trip.js tpFallAdd）把這一趟的收穫從背包拿出來，放成地上的一只行囊（物件 O.DX_BAG，撞上去撿回全部）。
 *   存檔 S.dxbag = { m 圖, x, y, t 倒下的時刻, n 地名, v 值幾兩, items [背包那一筆的樣子], d 地城代號, c 那時的輪次, o 洞口 [圖, x, y] }（一次只有一只；舊存檔沒有＝沒有）。
 *   DX_N.DAYS 天內撿得回來；地城換了一輪挪到那一層的入口（進那一層時落腳的地方）；那一處地城沒了挪到洞口外面。追蹤「眼下」多一列。
 * 帶傷：醒來加一處重傷（wound.js wnAdd；種類照打倒你的那一下）。
 * 不適用（照舊）：開局前 DX_N.EARLY 天、身上有案（抬進牢）、鬥坑、各有規矩的對手（wound.js wnNoFight：比武、切磋木人…）。比武大會、沉船灣的潮本來就不算倒下。 */
const DX_N = {
  DAYS: 3,     // 行囊留幾天（總設計）
  EARLY: 3     // 開局前 3 天不留行囊、不帶傷（共同規則）
};
// 醒來的地方：m 圖、at 那一格、by 救你的人（人物代號，也是那個鎮治得了傷的人）、w 醒來那一句說的地名
const DX_AT = {
  huiyao: { m: 'wild', at: TEMPLE_POS, by: 'np_yabo', w: '窯神廟' },
  duyin: { m: 'guandao', at: [26, 33], by: 'np_kushen', w: '渡陰關的關市廣場' },
  zhenxi: { m: 'zhenxi', at: [62, 47], by: 'zx_herb', w: '鎮西城的懸壺總社' },
  qingqiu: { m: 'qingqiu', at: [45, 23], by: 'qq2_inn', w: '青丘客店' },
  zhennan: { m: 'zhennan', at: [50, 54], by: 'zn_wanshen', w: '鎮南城的萬神神龕' },
  zhenbei: { m: 'zhenbei', at: [76, 54], by: 'zb_dawnsgt', w: '鎮北城的破曉分營' },
  zhendong: { m: 'zhendong', at: [53, 51], by: 'zd_doctor', w: '鎮東城的藥局' },
  kunlun: { m: 'kunlun', at: [80, 52], by: 'kl_medic', w: '破曉最前線的傷兵營' },
  heishui: { m: 'heishui', at: [52, 48], by: 'hs2_herb', w: '黑水渡的藥攤邊' },
  sanshen: { m: 'sanshen', at: [48, 40], by: 'ss3_doc', w: '三身國的換骨工坊' },
  qigong: { m: 'qigong', at: [92, 33], by: 'qg_inn', w: '奇肱國的外人客棧' }
};
// 戶外圖 → 醒在哪個鎮：西山照舊回灰窯廟，渡陰關一帶在渡陰關，鎮西以西在鎮西；海外照奇肱、三身兩邊各回各的
const DX_MAP = {
  wild: 'huiyao', fuzhao: 'huiyao', nanhuang: 'huiyao', front: 'huiyao', xikou: 'huiyao', xishan: 'huiyao',
  guandao: 'duyin', zhenxi: 'zhenxi', zhangze: 'zhenxi', xibei: 'zhenxi',
  qingqiu: 'qingqiu', ganyuan: 'qingqiu', yanzhou: 'zhennan', zhennan: 'zhennan', zhaoyao: 'zhennan',
  danhu: 'zhenbei', zhenbei: 'zhenbei', hanyuan: 'zhenbei', miaoqun: 'zhendong', fusang: 'zhendong', zhendong: 'zhendong',
  kunlun: 'kunlun', sanwei: 'kunlun', heishui: 'heishui', qigong: 'qigong', sanshen: 'sanshen'
};
const DX_IN = { ds_cellar: 'miaoqun', fsg_hollow: 'fusang', dynd1: 'wild', dynd2: 'wild' };   // 不在地城名冊、不是勢力據點的室內圖
// 崑崙沒有登記的鎮：破曉最前線的營（營房、伙房一圈與傷兵營，火盆圈內）
TP_TOWN.kunlun = { n: '破曉最前線', r: [KL_CAMP, KL_MED] };
// 醒來的鎮要治得了傷：南山兩鎮、北山沒有大夫，找現成的人（守石的老嫗懂草藥、萬神神龕本來就義診、破曉分營的什長包紮慣了）
WN_DOC.push('qq2_oldw', 'zn_wanshen', 'zb_dawnsgt', 'qg_inn');   // 奇肱國：外人客棧的石嫂（黑水嫁過來的，照顧外人慣了；主線定案要有一位）

/* ---------- 在哪醒 ---------- */
// 室內、地城 → 它外面那張戶外圖
function dxOut(m) {
  if (MAPS[m] && MAPS[m].out) return m;
  for (const id in TP_DUN) if (TP_DUN[id].maps.includes(m)) return TP_DUN[id].map;
  for (const k in SFL) if (SFL[k].map === m && SFL[k].out) return SFL[k].out[0];
  return DX_IN[m] || 'wild';
}
const dxPit = (o) => /（鬥坑）$/.test((o && o.cause) || '');
function dxWake(o) {
  if (!o || o.wanted) return null;
  const A = DX_AT[dxPit(o) ? 'huiyao' : DX_MAP[dxOut(mapId())] || 'huiyao'];
  return { m: A.m, x: A.at[0], y: A.at[1], by: DEF[A.by].n, w: A.w };
}

/* ---------- 倒下那一刻 ---------- */
let DX_KIND = '', DX_FREE = 0, DX_MADE = null;   // 打倒你的那一下算哪一種傷；是不是各有規矩的對手；這一回留下的行囊（醒來那一句用）
{ const FA0 = foeAct; foeAct = function (e) {
  const k = foeIntent(e), r = FA0.apply(this, arguments);
  if (S.over && !DX_KIND) { DX_KIND = wnKindOf(e, k); DX_FREE = wnNoFight(e) ? 1 : 0; }
  return r;
}; }
{ const TS0 = trapSpring; trapSpring = function () { const r = TS0.apply(this, arguments); if (S.over && !DX_KIND) DX_KIND = 'bone'; return r; }; }
const dxKind = (o) => DX_KIND || (/毒|咒/.test(o.cause) ? 'inner' : 'cut');
const dxEasy = () => WN.EASY_MAPS.includes(mapId());   // 灰窯原與亂葬古窯倒下：醒來帶的是輕皮肉傷（主線定案）
const dxFree = (o) => !o || o.wanted || dxPit(o) || DX_FREE || o.day <= DX_N.EARLY;
// 這一格放不了（有東西、有人、是樓梯）就找最近的空格
function dxSpot(x, y) {
  for (let r = 0; r < 12; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (Math.abs(dx) + Math.abs(dy) !== r) continue;
    const nx = x + dx, ny = y + dy, k = K(nx, ny);
    if (inb(nx, ny) && !OB[k] && passable(nx, ny) && !entAt(nx, ny) && !(nx === P.x && ny === P.y) && !NODE_AT[k] && !S.gitems.some(g => g.x === nx && g.y === ny)) return [nx, ny];
  }
  return null;
}
tpFallAdd(function dxFall(T) {
  const o = S.over; if (dxFree(o)) return;
  if (S.dxbag) { const b = S.dxbag; dxUnplace(); delete S.dxbag; log(`上一回留在${b.n}的行囊，這下沒人回去撿了。`, 'bad'); }
  const items = [], took = {}; let v = 0;
  for (const h of tpHaul(T)) {
    const it = h.it, I = ITEMS[it.id]; if (!I || I.t === 'quest') continue;   // 委託的東西不放進去（交不了差）
    const key = it.id + '|' + ivKey(it), n = Math.min(h.n, it.n, it.u ? it.n : invCount(it) - eqCount(it.id, it) - (took[key] || 0));   // 身上穿的拿的不動
    if (n <= 0) continue;
    took[key] = (took[key] || 0) + n; v += tpPrice(it) * n;
    items.push(Object.assign({}, it, { n })); removeItem(P.inv.indexOf(it), n);
  }
  tpTidy();
  if (!items.length) return;
  const d = tpDun(), b = { m: mapId(), x: P.x, y: P.y, t: S.t, n: d ? `${d.def.n}第 ${d.f} 層` : regionName(P.x, P.y), v, items };
  if (d) { b.d = d.id; b.c = d.def.reset ? tpCyc(d.def.reset) : 0; b.o = d.def.at ? [d.def.map, d.def.at[0], d.def.at[1]] : null; }
  S.dxbag = DX_MADE = b; dxPlace();
});
// 醒來：說東西在哪、加一處重傷
{ const RV0 = revive; revive = function () {
  const o = S.over, free = dxFree(o), kind = o && dxKind(o), easy = dxEasy();
  const r = RV0.apply(this, arguments);
  if (o && !o.wanted) {
    const b = DX_MADE;
    log(free ? '身上的東西都還在。' : `${b ? `這一趟撿的東西（值 ${b.v} 兩）留在了${b.n}，${DX_N.DAYS} 天內回去撿得回來，「眼下」勾著就指路。` : ''}帶出門的東西都還在。`, free || !b ? 'sys' : 'bad');
    if (!free && typeof wnAdd === 'function') { WN_SAID.clear(); wnAdd(easy ? 'cut' : kind, easy ? 1 : 2, o.cause, easy); UI.refresh(); }
  }
  DX_KIND = ''; DX_FREE = 0; DX_MADE = null;
  return r;
}; }
// 倒下的畫面：醒在哪、收穫留在這裡、會帶傷（身上有案照舊）
{ const DN0 = deathNote; deathNote = function () {
  const o = S.over; if (!o || o.wanted) return DN0();
  const at = dxWake(o), wake = (Math.floor((S.t - 480) / 1440) + 1) * 1440 + 480, d = Math.floor(wake / 1440) + 1, free = dxFree(o);
  const v = free ? 0 : tpHaul().filter(h => ITEMS[h.it.id] && ITEMS[h.it.id].t !== 'quest').reduce((s, h) => s + tpPrice(h.it) * h.n, 0), has = !free && tpHaul().some(h => ITEMS[h.it.id] && ITEMS[h.it.id].t !== 'quest');
  return `好心人會把你抬到${at.w}，你要昏到第 ${d} 天早上八點。治傷的代價是一半的銀兩（${Math.floor(P.gold / 2)} 兩）`
    + (free ? '；身上的東西都還在' : `；${has ? `這一趟撿的東西${v ? `（值 ${v} 兩）` : ''}會留在這裡，${DX_N.DAYS} 天內回來撿得回去，` : ''}帶出門的東西都還在，醒來身上會帶一處${dxEasy() ? '輕' : '重'}傷`)
    + '。野外的敵人也會回窩、養好傷。';
}; }

/* ---------- 地上的行囊 ---------- */
Object.assign(O, { DX_BAG: 7980 });
let DX_PL = -1;   // 行囊現在擺在這張圖 OB 的哪一格（沒擺＝-1；OB 不存檔，換圖、讀檔後重擺）
function dxUnplace() { if (DX_PL >= 0 && OB[DX_PL] === O.DX_BAG) OB[DX_PL] = 0; DX_PL = -1; }
function dxPlace() {
  dxUnplace();
  const b = S && S.dxbag; if (!b || mapId() !== b.m) return;
  const D = b.d && TP_DUN[b.d];
  if (D && D.reset && tpCyc(D.reset) !== b.c) { b.c = tpCyc(D.reset); b.x = P.x; b.y = P.y; log(`${D.n}換了一輪。你的行囊被挪到這一層的入口邊上。`, 'sys'); }   // 進這一層時落腳的地方就是入口
  const s = dxSpot(b.x, b.y); if (!s) return;
  b.x = s[0]; b.y = s[1]; DX_PL = K(b.x, b.y); OB[DX_PL] = O.DX_BAG;
}
const dxLeft = (b) => Math.max(1, Math.ceil((b.t + DX_N.DAYS * 1440 - S.t) / 1440));
function dxPick() {
  const b = S.dxbag; if (!b) return;
  for (const r of b.items) addItem(r.id, r.n, r.st, r.q, r.lk, ixOf(r));
  dxUnplace(); delete S.dxbag;
  const L = b.items.map(r => itemName(r) + (r.n > 1 ? `×${r.n}` : ''));
  log(`你找回了遺落的行囊：${L.slice(0, 4).join('、')}${L.length > 4 ? ` 等 ${L.length} 樣` : ''}。`, 'good'); UI.refresh();
}
// 每次畫面更新：過期收掉；地城那一處沒了（灰窯原的遺跡、廢墟會換地方）挪到洞口外面
function dxCheck() {
  const b = S && S.dxbag; if (!b || S.over) return;
  if (S.t - b.t >= DX_N.DAYS * 1440) { dxUnplace(); delete S.dxbag; return log(`留在${b.n}的行囊過了 ${DX_N.DAYS} 天，回去也找不到了。`, 'bad'); }
  const D = b.d && TP_DUN[b.d], at = D && D.at;
  if (D && b.o && mapId() !== b.m && !(at && at[0] === b.o[1] && at[1] === b.o[2] && D.map === b.o[0])) {
    Object.assign(b, { m: b.o[0], x: b.o[1], y: b.o[2], n: `${D.n}的洞口外` }); delete b.d; delete b.o;
    log(`${D.n}沒了，你的行囊被沖到了洞口外面。`, 'sys'); dxPlace();
  }
}
{ const rh0 = refreshHUD; refreshHUD = function () { dxCheck(); return rh0.apply(this, arguments); }; }
{ const G0 = gotoMap; gotoMap = function () { const r = G0.apply(this, arguments); dxPlace(); return r; }; }
{ const L0 = loadState; loadState = function () { dxUnplace(); const r = L0.apply(this, arguments); if (S) dxPlace(); return r; }; }
Object.assign(ODEF[O.DX_BAG] = { n: '遺落的行囊', b: true, s: false, l: 0, t: '', mini: '#d8a850' }, {
  use() { dxPick(); },
  hint() { const b = S.dxbag; return { how: '撞上去', act: '撿回行囊', t: '', st: b ? `${b.items.length} 樣・值 ${b.v} 兩・還有 ${dxLeft(b)} 天` : '', off: false }; }
});
// 往上（往洞口）的那一格：各座地城的上樓梯（試煉塔往下才是出口）；往下的照 deep.js DP_DN
const DX_UP = ['DSTAIR_UP', 'DSTAIR_OUT', 'DYUP', 'JK_UP', 'RK_UP', 'BSX_UP', 'NSB_UP', 'KLX_UP', 'HWX_TDN', 'HWX_WUP', 'DSX_SFUP', 'NSA_LDEXIT'].map(n => O[n]).filter(o => o !== undefined);
function dxStair(L) { let best = null, bd = 1e9; for (let k = 0; k < MW * MH; k++) if (L.includes(OB[k])) { const d = Math.abs(k % MW - P.x) + Math.abs(((k / MW) | 0) - P.y); if (d < bd) { bd = d; best = [k % MW, (k / MW) | 0]; } } return best; }
// 指路：這張圖上就指它；人在同一座地城的別層，指通往那一層的樓梯（2J）；在外面指洞口
function dxGo(b) {
  const D = b.d && TP_DUN[b.d];
  if (mapId() === b.m || !D || !D.at) return { m: b.m, x: b.x, y: b.y, n: `遺落的行囊・剩 ${dxLeft(b)} 天` };
  const fb = D.maps.indexOf(b.m) + 1, fc = D.maps.indexOf(mapId()) + 1, st = fc > 0 && dxStair(fb > fc ? DP_DN : DX_UP);
  if (st) return { m: mapId(), x: st[0], y: st[1], n: `往${fb > fc ? '下' : '上'}到第 ${fb} 層・剩 ${dxLeft(b)} 天` };
  return { m: D.map, x: D.at[0], y: D.at[1], n: `${D.n}第 ${D.maps.indexOf(b.m) + 1} 層・剩 ${dxLeft(b)} 天` };
}
TRK_LEAD.push(() => { const b = S.dxbag; return b ? [{ k: 'ldxbag', text: '撿回行囊', go: dxGo(b), ic: 'dx_bag' }] : []; });   // 第二行寫還有幾天（右欄窄，寫在第一行會被截掉）

/* ---------- 圖：一只紮口的布行囊 ---------- */
function dxDraw(g, x, y) {
  R(g, '#2a1e14', x + 2, y + 2, 8, 9); R(g, '#2a1e14', x + 1, y + 4, 10, 6); R(g, '#2a1e14', x + 4, y, 4, 3);
  R(g, '#a07848', x + 2, y + 4, 8, 6); R(g, '#a07848', x + 3, y + 3, 6, 7); R(g, '#c89a60', x + 3, y + 4, 3, 4);
  R(g, '#6a4a2a', x + 4, y + 2, 4, 1); R(g, '#d8b070', x + 5, y + 1, 2, 1); R(g, '#7a5432', x + 8, y + 5, 1, 4); R(g, '#e8c890', x + 4, y + 5, 1, 1);
}
defObj(O.DX_BAG, 12, 12, 1, 1, (g) => { R(g, 'rgba(20,16,30,.3)', 1, 10, 10, 2); dxDraw(g, 0, 0); });
{ const [c, g] = mkc(16, 16); R(g, '#0d141a', 0, 0, 16, 16); dxDraw(g, 2, 2); ICOURL.set('dx_bag', c.toDataURL()); }
