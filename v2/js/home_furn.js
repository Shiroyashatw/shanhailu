'use strict';
/* 第 38 批 8A 自己的家：家具表與擺放的規則、佈置模式（P）。宅地、買房、睡在 home.js；畫在 art_home.js。
 * 加一樣家具：homeFurn({ id, n, o, ... })，欄位見下面 homeFurn 的說明（docs/specs/batch38/api_8A.md 有完整的例子）。 */

/* ---------- 家具表 ---------- */
const HOME_FURN = {};
// id 代號；n 名字；o 擺上去是哪一種地圖物件（自己的編號，art_home.js 畫，或 hmAlias 借現成物件的圖）；icon 佈置那一排的圖（沒給用 o 的圖）
// size [寬, 高]（格）；rot 可不可以轉（轉了寬高對調、畫第 1 個變體）；price 買新的價錢（0＝買不到，例如買宅子附的舊床）；comfort 舒適分
// cat 類別（bed 床、box 箱櫃、table 桌、seat 椅、light 燈、floor 地上、craft 製作檯、warm 取暖、decor 擺設）；where 放哪（in 屋裡、yard 院子、any 都可以）
// tiers 哪幾等宅子放得下（沒給＝都可以，例如 ['mid', 'big']）；local true＝只在宅地 local 清單裡寫了它的地方買得到
// 作用（選填，可以同時有幾樣）：sleep 床（在家睡）；cont 箱櫃（打開放東西，收起來前要清空）；craft 製作的種類＋station 用 CK[種類].stations 的哪一座（自家的…）；
//   warm 取暖（身邊三格寒意再降這麼多）；light 光的半徑（夜裡亮，ODEF l）；floor 鋪在地上（地面種類 G.xxx，不擋路、上面還能擺別的）；
//   t 一句話說明（提示列、撞上去寫）；use(x, y, k) / hint(k, x, y) 自己的用法與提示（蓋過上面的預設）
// 8B 加的欄位（home_furn2.js）：sit 椅凳（撞了坐下歇一小時，照 rest）；show 架子擺得下幾件＋showKind 'weapon'／'armor'／'book'／'any'；
//   plant 盆栽（farm.js 的一畦，只種藥草）；dry 曬架（dry.js 的一座）；slots 箱櫃的格數（沒給不限）、only 'med' 只收藥材與藥；
//   restH 床自己帶的睡得好小時（HOME_N.BED_H 沒列時用）；need() 回 false 就不列在「買新的」（獸首：沒打過那個頭目）
function homeFurn(d) {
  d = Object.assign({ size: [1, 1], rot: false, price: 0, comfort: 0, cat: 'decor', where: 'in', tiers: null, local: false, t: '' }, d);
  HOME_FURN[d.id] = d;
  if (!d.floor) ODEF[d.o] = Object.assign({}, ODEF[d.o], { n: d.n, b: true, s: false, l: d.light || 0, t: d.t, use: (x, y, k) => homeFurnUse(d, x, y, k), hint: (k, x, y) => homeFurnHint(d, k, x, y) });
  return d;
}
// 擺著的那件：HM_AT 的一筆 → 家具表那一筆
const homeFurnDef = (a) => { const R = a && homeRec(a.sid), f = R && R.f[a.i]; return f ? HOME_FURN[f[0]] : null; };
const homeFurnAt = (k) => { const a = HM_AT.get(k); return a ? Object.assign({ def: homeFurnDef(a) }, a) : null; };
const HM_CRAFTW = { peng: '烹食', yao: '煉藥', duan: '打造', fu: '畫符', pi: '製皮' };
const homeFurnFx = (D) => [D.sleep ? '在家睡到天亮' : '', D.cont ? (D.only === 'med' ? '放藥材與藥' : '放東西') + (D.slots ? ` ${D.slots} 格` : '') : '', D.craft ? HM_CRAFTW[D.craft] || '做東西' : '', D.dry ? '掛肉魚風乾' : '', D.sit ? '坐下歇著' : '',
  D.show ? `擺 ${D.show} 件${HM_SHOWW[D.showKind] || '東西'}` : '', D.plant ? '種一株藥草' : '', D.warm ? '身邊更暖和' : '', D.light ? '夜裡亮' : '', D.floor ? '鋪在地上' : ''].filter(Boolean).join('、');
const HM_SHOWW = { weapon: '兵器', armor: '甲', book: '書', any: '東西' };
function homeContOf(k) { return S.cont[k] || (S.cont[k] = { items: [], lock: 0, lock0: 0, z: -1, free: 0, holy: 0, evid: 0 }); }   // 你的箱子：沒有主人（z −1），拿放都不算偷
function homeFurnUse(D, x, y, k) {
  if (D.use) return D.use(x, y, k);
  if (D.sleep) return homeSleep(x, y, k);
  if (D.cont) { homeContOf(k); return UI.container(k); }
  if (D.craft && craftObj(x, y, OB[k])) return;
  if (D.sit) return homeSit(D, x, y, k);
  if (D.show) return homeShowCard(D, x, y, k);
  if (D.plant) return homePot(x, y);
  log(`${D.n}：${D.t || '擺著好看'}（舒適 +${D.comfort}）。`);
}
function homeFurnHint(D, k, x, y) {
  if (D.hint) return D.hint(k, x, y);
  const H = (act, t) => ({ how: '撞上去', act, t: t || '', st: '', off: false });
  if (D.sleep) return H('在家睡到天亮', '到天亮');
  if (D.cont) return H('打開', D.only === 'med' ? '只收藥材與藥' : '');
  if (D.craft) return H(`${HM_CRAFTW[D.craft] || '做東西'}（自家的，不收借用費）`);
  if (D.sit) return H('坐下歇著', '1 小時');
  if (D.show) return homeShowHint(D, k);
  if (D.plant) return homePotHint(k, x, y);
  return null;
}
// 寬的家具：其餘格（O.HM_PART）當成本體那格（提示列、互動、撞）
{ const w0 = wideRoot; wideRoot = function (k) { if (OB[k] === O.HM_PART) { const a = HM_AT.get(k); return a ? a.root : k; } return w0(k); }; }
{ const b0 = objBump; objBump = function (x, y) { if (OB[K(x, y)] === O.HM_PART) { const r = wideRoot(K(x, y)); x = r % MW; y = (r / MW) | 0; } return b0(x, y); }; }

homeFurn({ id: 'bed_old', n: '舊床', o: O.HM_BED_OLD, price: 0, comfort: 1, cat: 'bed', sleep: 1, t: '一張睡得人的舊床' });
homeFurn({ id: 'bed_wood', n: '木床', o: O.HM_BED_WOOD, size: [1, 2], rot: true, price: 60, comfort: 5, cat: 'bed', sleep: 1, t: '厚褥子、新被，躺得舒服' });
homeFurn({ id: 'box_old', n: '舊箱', o: O.HM_BOX_OLD, price: 0, comfort: 0, cat: 'box', cont: 1, slots: 16, t: '放東西' });
homeFurn({ id: 'box_wood', n: '木箱', o: O.HM_BOX_WOOD, price: 40, comfort: 1, cat: 'box', cont: 1, slots: 24, t: '包鐵的木箱，放東西' });
homeFurn({ id: 'table', n: '桌', o: O.HM_TABLE, price: 25, comfort: 2, cat: 'table', t: '一張方桌' });
homeFurn({ id: 'chair', n: '椅', o: O.HM_CHAIR, price: 20, comfort: 2, cat: 'seat', sit: 1, t: '一把木椅，坐下歇一會兒' });
homeFurn({ id: 'lamp', n: '油燈', o: O.HM_LAMP, price: 15, comfort: 1, cat: 'light', light: 3.5, t: '夜裡屋裡亮' });
homeFurn({ id: 'rug', n: '地毯', o: O.HM_RUG, size: [2, 1], rot: true, price: 40, comfort: 3, cat: 'floor', floor: G.CARPET, where: 'any', t: '暗紅底的地毯，鋪在地上' });
homeFurn({ id: 'stove', n: '灶', o: O.HM_STOVE, price: 80, comfort: 1, cat: 'craft', craft: 'peng', station: 'inn', t: '自己的灶：烹食不收借用費' });
homeFurn({ id: 'hy_vase', n: '窯變瓷瓶', o: O.HM_HY_VASE, price: 90, comfort: 6, cat: 'decor', local: true, t: '灰窯一窯只出幾件的窯變釉，天青流到窯紅' });
homeFurn({ id: 'hy_heater', n: '小窯爐暖爐', o: O.HM_HY_HEATER, price: 70, comfort: 3, cat: 'warm', local: true, warm: 4, light: 2, t: '縮小的饅頭窯，燒著炭，身邊三格更暖和' });

/* ---------- 擺放的規則 ---------- */
const hmHas = (L, x, y) => L.some(([a, b]) => a === x && b === y);
// 放得下回傳 ''，放不下回傳原因（佈置的提示列、測試都用）。x, y 是家具那一塊的左上格（絕對座標）；skip：不算哪一件（轉向時自己那件）
function homeWhy(s, D, x, y, r, skip) {
  if (D.tiers && !D.tiers.includes(s.tier)) return '這一等的宅子放不下';
  const cs = homeFoot(D, x, y, r), inC = homeCells(s, 'in'), yC = homeCells(s, 'yard');
  if (cs.some(([a, b]) => !hmHas(inC, a, b) && !hmHas(yC, a, b))) return '超出屋子';
  if (D.where === 'in' && cs.some(([a, b]) => !hmHas(inC, a, b))) return '只能放屋裡';
  if (D.where === 'yard' && cs.some(([a, b]) => !hmHas(yC, a, b))) return '只能放院子';
  if (!D.floor && cs.some(([a, b]) => homeDoors(s).some(d => (d.ix === a && d.iy === b) || (d.x === a && d.y + 1 === b && hmHas(yC, a, b))))) return '擋門';
  const R = homeRec(s.id);
  for (let i = 0; i < R.f.length; i++) { if (i === skip) continue; const f = R.f[i], E = HOME_FURN[f[0]]; if (!E || !E.floor !== !D.floor) continue;
    const es = homeFoot(E, s.x + f[1], s.y + f[2], f[3]); if (cs.some(([a, b]) => hmHas(es, a, b))) return '疊到別的'; }
  if (D.floor) return '';
  if (cs.some(([a, b]) => a === P.x && b === P.y)) return '你站在這一格';
  return homeBlocks(s, cs, skip) ? '會封死屋裡的路' : '';
}
// 假裝擺上去（skip 那件先拿起來），從門口用現成的找路（game.js findPath）走每一格空地，有一格走不到就算封死
function homeBlocks(s, cs, skip) {
  const R = homeRec(s.id), keep = [], set = (k, o) => { keep.push([k, OB[k]]); OB[k] = o; };
  if (skip !== undefined && R.f[skip]) { const f = R.f[skip], E = HOME_FURN[f[0]]; if (!E.floor) for (const [a, b] of homeFoot(E, s.x + f[1], s.y + f[2], f[3])) set(K(a, b), 0); }
  for (const [a, b] of cs) set(K(a, b), O.HM_PART);
  try {
    const d = homeDoors(s)[0], free = homeCells(s).filter(([a, b]) => { const o = OB[K(a, b)]; return !o || !ODEF[o].b; });
    return free.some(([a, b]) => !findPath(null, d.x, d.y, a, b, 600));
  } finally { for (let i = keep.length - 1; i >= 0; i--) OB[keep[i][0]] = keep[i][1]; }
}
// 放下：from 'st' 從庫房拿、'buy' 買新的（放下那一刻才收錢）。成了回傳 ''，不成回傳原因
function homePlace(sid, fid, x, y, r, from) {
  const s = HOME_BY[sid], D = HOME_FURN[fid], R = homeRec(sid); if (!s || !D || !R) return '沒有這樣家具';
  r = D.rot ? (r ? 1 : 0) : 0;
  if (from === 'st' && !(R.st[fid] > 0)) return '庫房裡沒有';
  if (from !== 'st' && !homeShop(s).includes(D)) return '這裡買不到';
  const why = homeWhy(s, D, x, y, r); if (why) return why;
  if (from === 'st') { if (!--R.st[fid]) delete R.st[fid]; }
  else { if (P.gold < D.price) return `銀兩不夠，差 ${D.price - P.gold} 兩`; P.gold -= D.price; }
  R.f.push([fid, x - s.x, y - s.y, r]); homeSync(); return '';
}
// 收起來（回庫房）：箱櫃裡有東西不收
function homeTake(sid, i) {
  const s = HOME_BY[sid], R = homeRec(sid), f = R && R.f[i], D = f && HOME_FURN[f[0]]; if (!D) return '那裡沒有家具';
  const root = homeRoot(homeFoot(D, s.x + f[1], s.y + f[2], f[3]));
  if (D.cont) { const c = S.cont[root]; if (c && c.items.length) return `${D.n}裡還有東西，先清空才收得起來`; }
  const busy = homeBusy(s, D, f, root); if (busy) return busy;   // 架子、盆栽、曬架（home_furn2.js）
  if (D.cont) delete S.cont[root];
  homeFree(s, D, f, root);
  R.f.splice(i, 1); R.st[f[0]] = (R.st[f[0]] || 0) + 1; homeSync(); return '';
}
// 轉向：照原來的左上格轉，轉過去放不下就不轉
function homeTurn(sid, i) {
  const s = HOME_BY[sid], R = homeRec(sid), f = R && R.f[i], D = f && HOME_FURN[f[0]]; if (!D) return '那裡沒有家具';
  if (!D.rot) return `${D.n}不能轉`;
  const r = f[3] ? 0 : 1, why = homeWhy(s, D, s.x + f[1], s.y + f[2], r, i); if (why) return why;
  const k0 = homeRoot(homeFoot(D, s.x + f[1], s.y + f[2], f[3])), k1 = homeRoot(homeFoot(D, s.x + f[1], s.y + f[2], r));
  if (D.cont && k0 !== k1 && S.cont[k0]) { S.cont[k1] = S.cont[k0]; delete S.cont[k0]; }
  f[3] = r; homeSync(); return '';
}
// 這裡買得到的：通用的＋這處宅地 local 寫的
let homeShop = (s) => Object.values(HOME_FURN).filter(D => D.price > 0 && (!D.local || s.local.includes(D.id)) && (!D.tiers || D.tiers.includes(s.tier)) && (!D.need || D.need()));

/* ---------- 佈置模式 ---------- */
let HM_ED = null;   // { sid, page 0 有的／1 起是「買新的」的第幾類（HM_TABS）, sel 選中第幾格（null 沒選）, cx, cy 框的位置, r 影子的轉向, msg 上一個動作的結果 }
const hmSite = () => HM_ED && HOME_BY[HM_ED.sid];
// 「買新的」分類（8B）：照家具的 cat 分；沒列到的 cat（擺看、地上、取暖、架子、盆栽、各地自己的）都進最後一類「擺設」
const HM_TABS = [['有的'], ['床櫃', ['bed', 'box']], ['製作', ['craft']], ['桌椅', ['table', 'seat']], ['燈', ['light']], ['擺設', null]];
const hmTabOf = (D) => { const i = HM_TABS.findIndex((t, j) => j && t[1] && t[1].includes(D.cat)); return i > 0 ? i : HM_TABS.length - 1; };
function hmList() { const s = hmSite(), R = homeRec(s.id); return HM_ED.page ? homeShop(s).filter(D => hmTabOf(D) === HM_ED.page).map(D => D.id) : Object.keys(R.st).filter(id => R.st[id] > 0 && HOME_FURN[id]); }
function hmTab(p) { const n = HM_TABS.length; HM_ED.page = ((p % n) + n) % n; HM_ED.sel = null; HM_ED.msg = ''; HM_ED.off = 0; hmBarRender(); }
const hmSelDef = () => { const id = HM_ED && HM_ED.sel !== null && hmList()[HM_ED.sel]; return id ? HOME_FURN[id] : null; };
function homeEdit(on) {
  if (on) {
    if (!canAct() || HEAD) return false;
    const s = homeHere(); if (!s) { log('只有在自己家裡才能佈置。'); return false; }
    stopHold(); HM_ED = { sid: s.id, page: 0, sel: null, cx: P.x, cy: P.y, r: 0, msg: '' };
    if (!hmList().length) HM_ED.page = 1;
  } else HM_ED = null;
  HINT_LAST = null; hmBarRender(); hmBtnSync(); return true;
}
// 影子放不放得下：放不下的原因；買新的錢不夠也算
function hmWhyNow() {
  const D = hmSelDef(); if (!D) return '';
  const w = homeWhy(hmSite(), D, HM_ED.cx, HM_ED.cy, D.rot ? HM_ED.r : 0); if (w) return w;
  return HM_ED.page && P.gold < D.price ? `銀兩不夠，差 ${D.price - P.gold} 兩` : '';
}
function hmMove(dx, dy) { const s = hmSite(); HM_ED.cx = clamp(HM_ED.cx + dx, s.x, s.x + s.w - 1); HM_ED.cy = clamp(HM_ED.cy + dy, s.y, s.y + s.h - 1); HM_ED.msg = ''; }
function hmPick(i) { const L = hmList(); if (!L.length) return; HM_ED.sel = ((i % L.length) + L.length) % L.length; HM_ED.r = 0; HM_ED.msg = ''; hmBarRender(); }
function hmDo(c) {
  const E = HM_ED, s = hmSite(), D = hmSelDef(), at = homeFurnAt(K(E.cx, E.cy)) || homeFurnAt(-K(E.cx, E.cy) - 1);
  const done = (why, ok) => { E.msg = why || ok; if (!why) { const n = hmList().length; if (E.sel !== null && E.sel >= n) E.sel = n ? n - 1 : null; } hmBarRender(); UI.refresh(); };
  if (c === 'place') { if (!D) return; const why = homePlace(s.id, D.id, E.cx, E.cy, E.r, E.page ? 'buy' : 'st'); if (!why && !E.page && !(homeRec(s.id).st[D.id] > 0)) E.sel = null; done(why, `放好了${D.n}` + (E.page ? `（${D.price} 兩）` : '')); return; }
  if (c === 'turn') { if (D) { if (D.rot) { E.r = E.r ? 0 : 1; E.msg = ''; } else E.msg = `${D.n}不能轉`; return; } if (at) done(homeTurn(s.id, at.i), '轉好了'); return; }
  if (c === 'take') { if (!D && at) done(homeTake(s.id, at.i), `${at.def.n}收回庫房了`); }
}
function hmKey(c) {
  const E = HM_ED;
  if (KEYDIR[c]) return hmMove(...KEYDIR[c]);
  if (c === 'Tab') return hmTab(E.page + (HM_SHIFT ? -1 : 1));
  if (/^(Digit|Numpad)[1-8]$/.test(c)) { const i = (E.off || 0) + +c.slice(-1) - 1; if (i < hmList().length) hmPick(i); return; }
  if (c === 'KeyQ' || c === 'KeyE') return hmPick(E.sel === null ? (c === 'KeyE' ? 0 : -1) : E.sel + (c === 'KeyE' ? 1 : -1));
  if (c === 'Enter' || c === 'NumpadEnter' || c === 'Space' || c === 'KeyF') return hmDo('place');
  if (c === 'KeyR') return hmDo('turn');
  if (c === 'KeyX') return hmDo('take');
  if (c === 'Escape') { if (E.sel !== null) { E.sel = null; E.msg = ''; return hmBarRender(); } return homeEdit(0); }
  if (c === 'KeyP') return homeEdit(0);
}
let HM_SHIFT = false;   // Shift+Tab 往回換類
// 鍵盤：佈置中所有的鍵都歸這裡（時間不走、人不動）；沒在佈置時 P 進佈置
addEventListener('keydown', (ev) => {
  if (ev.ctrlKey || ev.metaKey || ev.altKey || !S || (ev.target && /INPUT|TEXTAREA/.test(ev.target.tagName))) return;
  if (!HM_ED) {
    if (ev.code !== 'KeyP' || PANEL || HEAD || ACT || PICKDIR || AIM) return;
    ev.preventDefault(); ev.stopImmediatePropagation(); if (!ev.repeat) homeEdit(1); return;
  }
  if (PANEL) return;   // 佈置中打開的說明、箱子：照面板的鍵
  ev.preventDefault(); ev.stopImmediatePropagation(); HM_SHIFT = ev.shiftKey;
  if (ev.repeat && !KEYDIR[ev.code]) return; hmKey(ev.code);
}, true);
// 滑鼠：框跟著游標（只在宅子裡），點一下放下
cv.addEventListener('pointermove', (ev) => { if (!HM_ED || ev.pointerType !== 'mouse') return; const t = tileAt(ev), s = hmSite(); if (t && homeIn(s, t[0], t[1]) && (t[0] !== HM_ED.cx || t[1] !== HM_ED.cy)) { HM_ED.cx = t[0]; HM_ED.cy = t[1]; HM_ED.msg = ''; } }, true);
cv.addEventListener('pointerdown', (ev) => {
  if (!HM_ED || PANEL) return; ev.stopImmediatePropagation(); ev.preventDefault();
  if (ev.button === 2) { if (HM_ED.sel !== null) { HM_ED.sel = null; HM_ED.msg = ''; hmBarRender(); } return; }   // 右鍵：放下手上那樣（跟 Esc 一樣）
  const t = tileAt(ev), s = hmSite(); if (!t || !homeIn(s, t[0], t[1]) || ev.button > 0) return;
  HM_ED.cx = t[0]; HM_ED.cy = t[1]; if (hmSelDef()) hmDo('place');
}, true);
cv.addEventListener('contextmenu', (ev) => { if (HM_ED) ev.preventDefault(); }, true);

/* ---------- 下面那一排（換掉技能列）：最左舒適級別、兩頁、一格一樣家具 ---------- */
const hmBar = (() => { const el = document.createElement('nav'); el.id = 'hmbar'; el.hidden = true; el.setAttribute('aria-label', '佈置'); $('skills').after(el);
  el.addEventListener('click', (ev) => { const b = ev.target.closest('[data-hm]'); if (!b || !HM_ED) return; const a = b.dataset.hm; b.blur();
    if (a[0] === 'p') hmTab(+a.slice(1)); else hmPick(+a.slice(1)); });
  return el; })();
const HM_VIS = 7;   // 一次露幾格（八格會壓到右下的背包鈕）；多的用 Q、E 捲
function hmBarRender() {
  $('skills').style.display = HM_ED ? 'none' : ''; hmBar.hidden = !HM_ED; if (!HM_ED) return;
  const E = HM_ED, s = hmSite(), R = homeRec(s.id), lv = homeLevel(s.id), pg = E.page, L = hmList();
  E.off = clamp(E.sel === null ? (E.off || 0) : clamp(E.off || 0, E.sel - HM_VIS + 1, E.sel), 0, Math.max(0, L.length - HM_VIS));
  const cells = L.slice(E.off, E.off + HM_VIS).map((id, j) => { const i = E.off + j, D = HOME_FURN[id], dim = pg && P.gold < D.price;
    return `<button type="button" class="gc${E.sel === i ? ' sel' : ''}${dim ? ' dim' : ''}" data-hm="c${i}"${tipAt('home:f-' + id)} aria-label="${D.n}"><img src="${hmIconURL(D.o)}" alt=""><i class="tr">${j + 1}</i>${D.comfort ? `<i class="cf">+${D.comfort}</i>` : ''}<i class="br${dim ? ' no' : ''}">${pg ? D.price : '×' + R.st[id]}</i></button>`; }).join('');
  const more = L.length > HM_VIS ? `<i class="hm-more">${E.off ? '‹' : ''}${E.off + HM_VIS < L.length ? '›' : ''}</i>` : '';
  hmBar.innerHTML = `<div class="hm-lv"${tipAt('home:lv')}><small>舒適 ${homeComfort(s.id)}</small><b>${homeLvName(lv)}</b><i>${xuNext(s.id) ? `差 ${xuNext(s.id)} 分` : '到頂了'}</i></div>`
    + `<div class="hm-tabs">${HM_TABS.map(([n], i) => `<button type="button" class="hm-tab${pg === i ? ' on' : ''}" data-hm="p${i}"${i ? ` title="買新的：${n}"` : ''}>${n}</button>`).join('')}</div>`
    + `<span class="cellrow">${cells || `<span class="hm-none">${pg ? '這一類這裡沒得買' : '庫房是空的：Tab 換到「買新的」那幾類'}</span>`}</span>${more}`;
}
{ const T0 = TIPS.home; TIPS.home = (w) => {
  if (w === 'lv' && HM_ED) { const s = hmSite(), cap = homeTier(s).cap;
    return { t: `舒適：${homeLvName(homeLevel(s.id))}`, what: `擺著的家具舒適分加起來 ${homeComfort(s.id)} 分。`, now: HOME_N.LV.map(([n, lo]) => `${n} ${lo}`).join('・') + `。${homeTier(s).n}最多到${homeLvName(cap)}。`, fix: [xuNext(s.id) ? `再 ${xuNext(s.id)} 分到${homeLvName(homeLevel(s.id) + 1)}。` : '', xuDayText(homeLevel(s.id)) || '到舒服以上，在家做東西、歇著也有好處', '。睡醒的「睡得好」也照這個級別。'].join('') }; }
  const m = /^f-(.+)$/.exec(w || ''), D = m && HOME_FURN[m[1]];
  if (D) return { t: D.n, what: D.t + '。', now: `舒適 +${D.comfort}・佔 ${D.size[0]}×${D.size[1]} 格${D.rot ? '（可以轉）' : ''}・${D.where === 'in' ? '放屋裡' : D.where === 'yard' ? '放院子' : '屋裡院子都可以'}${homeFurnFx(D) ? '・' + homeFurnFx(D) : ''}`, fix: D.price ? `買新的 ${D.price} 兩，放下那一刻才收錢${P.gold < D.price ? `（銀兩不夠，差 ${D.price - P.gold} 兩）` : ''}` : '' };
  return T0(w);
}; }

/* ---------- 提示列 ---------- */
function hmHint() {
  const E = HM_ED, D = hmSelDef(), at = homeFurnAt(K(E.cx, E.cy)) || homeFurnAt(-K(E.cx, E.cy) - 1), pre = E.msg ? E.msg + '　｜　' : '';
  if (D) { const why = hmWhyNow(); return pre + `${D.n}${E.page ? `（${D.price} 兩）` : ''}：` + (why ? `⟦${why}⟧` : '放得下') + `　Enter 或點一下放下${D.rot ? '　R 轉向' : ''}　Esc 或右鍵放回去`; }
  if (at) { const A = at.def; return pre + `${A.n}：${A.t || '擺著'}（舒適 +${A.comfort}）　X 收起來${A.rot ? '　R 轉向' : ''}　｜　Esc 離開`; }
  return pre + `${E.page ? '買新的・' + HM_TABS[E.page][0] : '有的（庫房）'}　方向鍵或滑鼠移框　數字鍵、Q、E 或點圖示挑家具　Tab 換類　Esc 離開`;
}
{ const h0 = hintText; hintText = function () { if (HM_ED) return hmHint(); const t = h0(); return homeHere() ? t + (t ? '　｜　' : '') + 'P 佈置' : t; }; }

/* ---------- 畫：宅子的外框、框、影子（綠框放得下、紅框放不下） ---------- */
{ const ds0 = drawSparks; drawSparks = function (now, dn) { ds0(now, dn); if (HM_ED) hmDraw(now); }; }
function hmDraw(now) {
  const E = HM_ED, s = hmSite(), D = hmSelDef(), px = (x) => x * 16 - camx, py = (y) => y * 16 - camy;
  vg.save(); vg.setLineDash([3, 3]); vg.strokeStyle = 'rgba(255,210,122,.55)'; vg.strokeRect(px(s.x) + .5, py(s.y) + .5, s.w * 16 - 1, s.h * 16 - 1); vg.restore();
  const box = (cs, c) => { const xs = cs.map(q => q[0]), ys = cs.map(q => q[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0 + 1, h = Math.max(...ys) - y0 + 1;
    vg.strokeStyle = '#0d141a'; vg.strokeRect(px(x0) - .5, py(y0) - .5, w * 16 + 1, h * 16 + 1); vg.strokeStyle = c; vg.strokeRect(px(x0) + .5, py(y0) + .5, w * 16 - 1, h * 16 - 1); };
  if (D) {
    const r = D.rot ? E.r : 0, cs = homeFoot(D, E.cx, E.cy, r), ok = !hmWhyNow(), root = homeRoot(cs);
    vg.globalAlpha = .65;
    if (D.floor) { for (const [a, b] of cs) { R(vg, '#8a2f2a', px(a) + 1, py(b) + 1, 14, 14); R(vg, '#d9c8a0', px(a) + 2, py(b) + 2, 12, 1); } }
    else { const sp = OBJSPR[D.o]; if (sp) { const f = sp.v[r % sp.v.length]; vg.drawImage(f[0], px(root % MW) + sp.ox, py((root / MW) | 0) + sp.oy); } }
    vg.globalAlpha = 1; for (const [a, b] of cs) R(vg, ok ? 'rgba(90,220,110,.18)' : 'rgba(255,80,60,.22)', px(a), py(b), 16, 16);
    box(cs, ok ? '#6fdc6f' : '#ff5a4a'); return;
  }
  const at = homeFurnAt(K(E.cx, E.cy)) || homeFurnAt(-K(E.cx, E.cy) - 1);
  if (at) { const f = homeRec(s.id).f[at.i]; box(homeFoot(at.def, s.x + f[1], s.y + f[2], f[3]), '#ffd27a'); }
  box([[E.cx, E.cy]], ((now / 300) | 0) % 2 ? '#ffffff' : '#ffd27a');
}

/* ---------- 右下動作列的「佈置」鈕（在自己家裡才有，P） ---------- */
BTN.home = ['pack', '佈置', '在自己家裡才有：擺家具、買家具、收回庫房。時間不走。']; BTN_KEY.home = 'P';
const hmBtn = (() => { const b = document.createElement('button'); b.type = 'button'; b.dataset.a = 'home'; b.id = 'a-home'; b.hidden = true;
  $('bar').insertBefore(b, $('bar').querySelector('[data-a="stance"]')); btnDress(b); b.classList.add('ctx');
  b.addEventListener('click', () => { homeEdit(!HM_ED); b.blur(); }); return b; })();
function hmBtnSync() {
  const on = !!(S && (HM_ED || homeHere())); hmBtn.hidden = !on;
  if (on && !hmBtn.dataset.ico && typeof hmHouseIcon === 'function') { const im = hmBtn.querySelector('img'); if (im) { im.src = hmHouseIcon(); hmBtn.dataset.ico = '1'; } }
  hmBtn.classList.toggle('on', !!HM_ED);
}
{ const r0 = UI.refresh; UI.refresh = function () { r0.apply(this, arguments); if (HM_ED && (!homeHere() || PANEL && PANEL.locked || S.over)) HM_ED = null; hmBtnSync(); if (HM_ED) hmBarRender(); else if (hmBar && !hmBar.hidden) hmBarRender(); }; }
{ const rh0 = refreshHUD; refreshHUD = function () { const r = rh0.apply(this, arguments); hmBtnSync(); return r; }; }   // 開機、讀檔只叫 refreshHUD
