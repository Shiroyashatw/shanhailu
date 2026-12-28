'use strict';
/* 第 38 批 8A 自己的家：宅地表、蓋在圖上、買房、地界與門鎖、存檔與換圖重建、在家睡、小地圖與天下圖的記號、說明頁。
 * 家具表與佈置模式在 home_furn.js，畫在 art_home.js。給別項用的介面（照著加宅地、家具）寫在 docs/specs/batch38/api_8A.md。
 * 存檔只有一個欄位 S.home（舊存檔沒有＝一處都沒買）：
 *   S.home = { s: { 宅地代號: { d 買下那天, f: [[家具代號, 相對 x, 相對 y, 轉向 0/1], ...], st: { 家具代號: 庫房裡幾件 } } }, rest: { lv 舒適級別, until 睡得好到哪一刻 } }
 *   家具位置以宅地外框左上角為原點、寫家具佔的那一塊的左上格。箱櫃裡的東西照現成的 S.cont（跟著那張圖存，換圖、存讀檔都在）。 */

/* ---------- 數字（全部在這張表） ---------- */
const HOME_N = {
  LV: [['簡陋', 0], ['像樣', 8], ['舒服', 18], ['講究', 30], ['雅緻', 45], ['福宅', 62]],   // 舒適分加總到多少算哪一級；各等宅子的上限在 HOME_TIER.cap（級別的序號）
  // 在家睡醒的「睡得好」：之後 h 小時疲累累積少 fat%。對照九尾樓上房（×0.8＝少 20%、12 小時、30 兩一夜）：講究略好，不碰戰鬥數值
  REST: [{ fat: 5, h: 8 }, { fat: 10, h: 10 }, { fat: 15, h: 12 }, { fat: 25, h: 12 }, { fat: 28, h: 13 }, { fat: 30, h: 14 }],
  PRICE: { small: 300, mid: 900, big: 2400 },   // 宅地沒寫 price 時的房價（兩，總設計）
  DISC_MIN: 0.8,   // 房價最多打八折
  FAC_REP: 10, FAC_DISC: 0.9,   // 宅地寫了 fac：那個勢力的聲望到 10 打九折（再乘好感的折扣，合起來不低於八折）
  HEAT_R: 3,   // 暖爐（家具 warm）：身邊幾格內算數
  // 8B：床越好，「睡得好」越久——睡哪張床，REST 的小時再加這麼多（沒列的床看家具表的 restH，再沒有就 0）
  BED_H: { bed_old: 0, bed_wood: 2, bed_carve: 4 },
  // 8B：同一樣家具擺第二件只算一半舒適（無條件捨去），第三件起不算（不然擺十盞油燈就滿了）
  DIM: [1, 0.5]
};

/* ---------- 樣板：等級決定外框尺寸與格局。座標都相對外框左上角（外框含牆） ---------- */
// door 門（南牆上）；wins 窗；iw 隔牆 [x0,y0,x1,y1]；gap 隔牆上留的門洞；start 買下附的家具 [代號, x, y, 轉向]；cap 舒適上限（HOME_N.LV 的序號）
// 大宅：house 是屋子佔外框的前幾排，其餘是院子（外圍柵欄、gate 院門）；田由宅地的 fields 給（8B 接種田）
const HOME_TIER = {
  small: { n: '小屋', w: 7, h: 6, rooms: 1, cap: 2, door: [3, 5], wins: [[1, 5], [5, 5]], iw: [], gap: [], start: [['bed_old', 1, 1, 0], ['box_old', 2, 1, 0]] },
  mid: { n: '中宅', w: 10, h: 8, rooms: 2, cap: 4, door: [7, 7], wins: [[2, 7], [5, 7]], iw: [[4, 1, 4, 6]], gap: [[4, 3]], start: [['bed_old', 1, 1, 0], ['box_old', 2, 1, 0]] },
  big: { n: '大宅', w: 15, h: 12, rooms: 3, cap: 5, house: 8, door: [7, 7], gate: [7, 11], wins: [[2, 7], [12, 7]], iw: [[5, 1, 5, 6], [9, 1, 9, 6]], gap: [[5, 3], [9, 3]], start: [['bed_old', 1, 1, 0], ['box_old', 2, 1, 0]] }
};
// 牆與地：wall 是牆的五色（art.js WALLPAL 的格式；宅子的牆一律放 O.WALL_S、畫的時候換色，art_home.js），floor 屋裡地板，yard 院子的地
const HOME_STYLE = {
  plain: { wall: null, floor: G.WOOD, yard: G.PATH },
  kiln: { wall: { top: '#7a4638', top2: '#9a5d4c', top3: '#5a3028', face: '#b87461', face2: '#9a5d4c' }, floor: G.STONE, yard: G.PATH }   // 灰窯鎮：窯磚牆、灰石地
};

/* ---------- 宅地表 ---------- */
const HOME_SITES = [], HOME_BY = {};
// 登記一處宅地（別的檔在自己的檔裡叫）。必填 id、map、place（地名）、tier、x、y（外框左上角）；選填 town（好感的鎮代號）、fac（勢力）、
// price、style、local（當地家具代號）、sign（木牌位置，絕對座標；沒給＝門口往左兩格、往下一格）、fields（大宅院裡的田，相對座標 [[x,y],...]）
function homeAdd(s) {
  const T = HOME_TIER[s.tier]; if (!T || !MAPS[s.map] && s.map !== 'wild') throw new Error('homeAdd：等級或地圖不對 ' + s.id);
  s = Object.assign({ style: 'plain', local: [], fields: [], price: HOME_N.PRICE[s.tier] }, s);
  s.bid = 'home_' + s.id; s.w = T.w; s.h = T.h;
  const fr = T.gate || T.door; if (!s.sign) s.sign = [s.x + fr[0] - 2, s.y + fr[1] + 1];   // 大宅：院門外
  const ent = [T.door].concat(T.gate ? [T.gate] : []);
  const b = { id: s.bid, map: s.map, x: s.x, y: s.y, w: T.w, h: T.house || T.h, wall: O.WALL_S, floor: (HOME_STYLE[s.style] || HOME_STYLE.plain).floor,
    doors: ent.map(([dx, dy]) => [s.x + dx, s.y + dy, {}]), wins: T.wins.map(([dx, dy]) => [s.x + dx, s.y + dy]), home: s.id };
  Object.defineProperty(b, 'n', { enumerable: true, get: () => homeMine(s.id) ? '你的家' : `待售的${T.n}` });
  BIDX[b.id] = BLD.length; BLD.push(b);
  Object.defineProperty(BUSE, b.id, { enumerable: false, configurable: true, get: () => homeMine(s.id) ? ['家', '在家睡（不收錢）、按 P 佈置'] : ['售', '待售的宅子：撞門口的木牌看價錢'] });   // 小地圖：待售標「售」、買了標「家」；不列舉（see.js 的圖例只列店家）
  HOME_SITES.push(s); HOME_BY[s.id] = s; homeGKeyHook(s.map); return s;
}
Object.assign(BUSE_COL, { 家: '#ffd27a', 售: '#d8a878' });

// 採集點在各圖 build 的最後擺（placeNodes），宅子在 build 之後才蓋：先把這張圖每處宅地的外框標成它的地界，採集點才不會長進屋裡、院裡
{ const PN0 = placeNodes; placeNodes = function () {
  const id = ksMapNow() || 'wild';
  for (const s of HOME_SITES) if (s.map === id) for (let y = s.y; y < s.y + s.h; y++) for (let x = s.x; x < s.x + s.w; x++) ZN[K(x, y)] = BIDX[s.bid];
  return PN0.apply(this, arguments);
}; }

/* ---------- 讀 ---------- */
const homeS = () => S.home || (S.home = { s: {} });
const homeRec = (sid) => (S && S.home && S.home.s && S.home.s[sid]) || null;
const homeMine = (sid) => !!homeRec(sid);
const homeTier = (s) => HOME_TIER[s.tier];
const homeIn = (s, x, y) => x >= s.x && y >= s.y && x < s.x + s.w && y < s.y + s.h;
const homeOnMap = (m) => HOME_SITES.filter(s => s.map === (m || mapId()));
const homeSiteAt = (x, y) => HOME_SITES.find(s => s.map === mapId() && homeIn(s, x, y)) || null;
// 人在不在自己家（屋裡或院子）
function homeHere() { if (!S || !P || !outdoors()) return null; const s = homeSiteAt(P.x, P.y); return s && homeMine(s.id) ? s : null; }
// 畫牆、畫門用（art_home.js）：這一格是哪一處宅子的樣式
function homeStyleAt(tx, ty) { for (const s of HOME_SITES) if (s.map === CUR_MAP && homeIn(s, tx, ty)) { const st = HOME_STYLE[s.style]; return st && st.wall ? st : null; } return null; }
// 格子：屋裡的空地（不含牆、隔牆）、院子的空地（不含柵、田），絕對座標
function homeCells(s, where) {
  const T = homeTier(s), hh = T.house || T.h, out = [];
  if (where !== 'yard') for (let y = 1; y < hh - 1; y++) for (let x = 1; x < T.w - 1; x++) { if (T.iw.some(([a, b, c, d]) => x >= a && x <= c && y >= b && y <= d) && !T.gap.some(([gx, gy]) => gx === x && gy === y)) continue; out.push([s.x + x, s.y + y]); }
  if (where !== 'in' && T.house) for (let y = hh; y < T.h - 1; y++) for (let x = 1; x < T.w - 1; x++) { if (s.fields.some(([fx, fy]) => fx === x && fy === y)) continue; out.push([s.x + x, s.y + y]); }
  return out;
}
// 門口：門與院門的絕對座標、往屋裡（院裡）那一格
function homeDoors(s) { const T = homeTier(s); return [T.door].concat(T.gate ? [T.gate] : []).map(([dx, dy]) => ({ x: s.x + dx, y: s.y + dy, ix: s.x + dx, iy: s.y + dy - 1 })); }

/* ---------- 舒適 ---------- */
function homeComfort(sid) {
  const R = homeRec(sid), seen = {}; if (!R) return 0;
  return R.f.reduce((n, f) => { const c = (HOME_FURN[f[0]] && HOME_FURN[f[0]].comfort) || 0, i = seen[f[0]] = (seen[f[0]] || 0) + 1; return n + Math.floor(c * (HOME_N.DIM[i - 1] || 0)); }, 0);
}
function homeLevel(sid) { const s = HOME_BY[sid], c = homeComfort(sid); let lv = 0; HOME_N.LV.forEach(([, lo], i) => { if (c >= lo) lv = i; }); return Math.min(lv, homeTier(s).cap); }
const homeLvName = (lv) => HOME_N.LV[lv][0];

/* ---------- 蓋在圖上 ---------- */
// HM_AT：這張圖上擺著的家具，格子 → { sid, i 第幾件, root 本體那格 }；HM_DOOR：自己家的門（鎮民不進）
const HM_AT = new Map(), HM_DOOR = new Set();
function homeBuildSite(s) {
  const T = homeTier(s), st = HOME_STYLE[s.style] || HOME_STYLE.plain, bi = BIDX[s.bid], mine = homeMine(s.id), hh = T.house || T.h;
  let gch = false; const gset = (x, y, v) => { const k = K(x, y); if (GR[k] !== v) { GR[k] = v; gch = true; } };
  for (let i = LIGHTS.length - 1; i >= 0; i--) if (LIGHTS[i].hm === s.id) LIGHTS.splice(i, 1);
  for (let y = 0; y < T.h; y++) for (let x = 0; x < T.w; x++) {
    const k = K(s.x + x, s.y + y), house = y < hh, edge = x === 0 || x === T.w - 1 || y === 0 || y === hh - 1 || y === T.h - 1;
    ZN[k] = bi; BIN[k] = house ? bi : -1; gset(s.x + x, s.y + y, house ? xuFloor(s, st.floor) : st.yard); delete OVAR[k];
    OB[k] = !edge ? 0 : house ? O.WALL_S : O.FENCE;
  }
  for (const [a, b, c, d] of T.iw) for (let y = b; y <= d; y++) for (let x = a; x <= c; x++) if (!T.gap.some(([gx, gy]) => gx === x && gy === y)) OB[K(s.x + x, s.y + y)] = O.WALL_S;
  for (const [x, y] of T.wins) OB[K(s.x + x, s.y + y)] = O.WIN_S;
  for (const d of homeDoors(s)) { const k = K(d.x, d.y); if (mine) { OB[k] = O.DOOR; DOORS[k] = { b: bi }; HM_DOOR.add(k); } else { OB[k] = O.HM_SHUT; delete DOORS[k]; HM_DOOR.delete(k); } }
  const sk = K(s.sign[0], s.sign[1]); OB[sk] = O.HM_SIGN; OVAR[sk] = mine ? 1 : 0;
  const R = homeRec(s.id); if (R) R.f.forEach((f, i) => {
    const D = HOME_FURN[f[0]]; if (!D) return;
    const cs = homeFoot(D, s.x + f[1], s.y + f[2], f[3]), root = homeRoot(cs);
    for (const [x, y] of cs) { const k = K(x, y); if (D.floor) { gset(x, y, D.floor); continue; } OB[k] = k === root ? D.o : O.HM_PART; HM_AT.set(k, { sid: s.id, i, root }); }
    if (D.floor) for (const [x, y] of cs) HM_AT.set(-K(x, y) - 1, { sid: s.id, i, root: K(cs[0][0], cs[0][1]) });   // 地毯：負的鍵，不跟擺在上面的家具搶
    if (!D.floor) { OVAR[root] = f[3] || 0; const l = ODEF[D.o].l; if (l) LIGHTS.push({ x: root % MW, y: (root / MW) | 0, r: l, o: D.o, hm: s.id }); }
  });
  return gch;
}
// 家具佔的格子（左上角 x,y；轉向 r 把寬高對調）與本體那格（左下）
function homeFoot(D, x, y, r) { const [w, h] = r ? [D.size[1], D.size[0]] : D.size, out = []; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) out.push([x + i, y + j]); return out; }
function homeRoot(cs) { let x = Infinity, y = -1; for (const [a, b] of cs) { x = Math.min(x, a); y = Math.max(y, b); } return K(x, y); }
// 這張圖（陣列現在蓋的是 m）上的每一處宅子重蓋一次；回傳地面有沒有變（地毯）
function homeApply(m) { HM_AT.clear(); HM_DOOR.clear(); let g = false; for (const s of HOME_SITES) if (s.map === m) g = homeBuildSite(s) || g; return g; }
// 存讀檔、新開局、買了、擺了之後：陣列不重蓋整張圖，只把宅子照 S.home 重蓋，地面、小地圖、牆的快取跟著換
function homeSync() {
  if (!GR) return; const g = homeApply(CUR_MAP);
  if (typeof WALLC !== 'undefined') WALLC.clear();
  if (S && typeof GSEASON !== 'undefined' && GSEASON >= 0) { if (g) renderGround(); buildMini(); }
}
// 地面快取（render.js renderGround）的鍵加上地毯的位置
function homeGKey(m) { const R = S && S.home && S.home.s; if (!R) return ''; let t = ''; for (const s of HOME_SITES) if (s.map === m && R[s.id]) { t += xuFloor(s, ''); for (const f of R[s.id].f) if (HOME_FURN[f[0]] && HOME_FURN[f[0]].floor) t += f.join(','); } return t ? ':hm' + strH(t) : ''; }
const HM_GK = new Set();
function homeGKeyHook(m) { const M = MAPS[m]; if (!M || HM_GK.has(m)) return; HM_GK.add(m); const g0 = M.gkey; M.gkey = function () { return (g0 ? g0.apply(this, arguments) : '') + homeGKey(m); }; }
// 蓋圖：開局直接叫 buildWorld；換圖叫 MAPS[id].build（maps.js mapArrays）。兩條都接，宅子在畫地面之前就蓋好
{ const B0 = buildWorld; buildWorld = function () { const r = B0.apply(this, arguments); homeApply('wild'); return r; }; }
{ const ma0 = mapArrays; mapArrays = function (id) {
  const M = MAPS[id], b0 = M && M.build, has = CUR_MAP !== id && HOME_SITES.some(s => s.map === id);
  if (CUR_MAP !== id) { HM_AT.clear(); HM_DOOR.clear(); for (let i = LIGHTS.length - 1; i >= 0; i--) if (LIGHTS[i].hm) LIGHTS.splice(i, 1); }   // 換圖：上一張的宅子不算數
  if (has) { M.build = function () { const r = b0.apply(this, arguments); homeApply(id); return r; }; }
  try { return ma0(id); } finally { if (has) M.build = b0; }
}; }
{ const ml0 = mapLoad; mapLoad = function () { const r = ml0.apply(this, arguments); homeSync(); return r; }; }
{ const ng0 = newGame; newGame = function () { const r = ng0.apply(this, arguments); homeSync(); return r; }; }

/* ---------- 地界：鎮民不進你家（同伴、追捕你的差役照進） ---------- */
{ const p0 = passable; passable = function (x, y, e) {
  if (e && e.k === 'npc' && !e.follow && !xuPass(e) && inb(x, y) && HM_DOOR.has(K(x, y)) && OB[K(x, y)] === O.DOOR && !((DEF[e.def] || {}).guard && P && P.wanted > 0)) return false;
  return p0(x, y, e);
}; }

/* ---------- 門與木牌 ---------- */
Object.assign(ODEF[O.HM_SHUT], {
  use(x, y) { log('待售：撞門口的木牌看價錢。'); },
  hint() { return { how: '撞上去', act: '門鎖著', t: '', st: '待售', off: true, need: '', tag: '待售：撞門口的木牌看價錢' }; }
});
Object.assign(ODEF[O.HM_SIGN], {
  use(x, y) { const s = HOME_SITES.find(q => q.map === mapId() && q.sign[0] === x && q.sign[1] === y); if (!s) return; if (homeMine(s.id)) return xuSellCard(s, [x, y]); homeCard(s, [x, y]); },
  hint(k, x, y) { const s = HOME_SITES.find(q => q.map === mapId() && q.sign[0] === x && q.sign[1] === y); if (!s) return null;
    return homeMine(s.id) ? { how: '撞上去', act: '看門牌（佈置、賣房）', t: '', st: '', off: false } : { how: '撞上去', act: `看價錢（${homeTier(s).n}・${homePrice(s).p} 兩）`, t: '', st: '', off: false }; }
});

/* ---------- 買 ---------- */
function homeFacName(f) { const L = SHL_DATA.FACTIONS, d = Array.isArray(L) ? L.find(x => x.id === f) : L && L[f]; return (d && (d.name || d.n)) || f; }
// 房價與打折的原因（好感：favor.js FV.PRICE；勢力聲望：fac.js repOf）
function homePrice(s) {
  let m = 1; const why = [];
  const f = s.town ? favorAt(FV.PRICE, s.town) : undefined; if (f !== undefined && f < 1) { m *= f; why.push(`${s.place}的人當你是${FV_STR.tier[favorTier(s.town)]}`); }
  if (s.fac && repOf(s.fac) >= HOME_N.FAC_REP) { m *= HOME_N.FAC_DISC; why.push(`${homeFacName(s.fac)}的聲望 ${repOf(s.fac)}`); }
  m = Math.max(HOME_N.DISC_MIN, m); return { p: Math.round(s.price * m), m, why };
}
function homeCard(s, at) {
  const T = homeTier(s), pr = homePrice(s), n = homeCells(s, 'in').length, lack = pr.p - P.gold;
  const disc = pr.m < 1 ? `（原價 ${s.price} 兩，${pr.why.join('、')}，打 ${Math.round(pr.m * 100) / 10} 折）` : '';
  const yard = T.house ? `，院子 ${homeCells(s, 'yard').length} 格` : '';
  headOpen({ kind: 'obj', at, title: `待售的${T.n}・${s.place}`,
    text: `${T.rooms} 間，屋裡 ${n} 格${yard}。房價 ${pr.p} 兩${disc}。買了附一張舊床、一口舊箱；屋裡只有你進得去，箱子裡的東西是你的。`,
    opts: [{ label: lack > 0 ? `買下・${pr.p} 兩（銀兩不夠，差 ${lack} 兩）` : `買下・${pr.p} 兩`, dis: lack > 0, fn: () => homeBuy(s.id) }] });
}
// 買下：成功回傳 ''，不成回傳原因（測試也叫）
function homeBuy(sid) {
  const s = HOME_BY[sid]; if (!s) return '沒有這處宅子';
  if (homeMine(sid)) return '已經是你的了';
  if (s.map !== mapId()) return '人不在那裡';
  const pr = homePrice(s); if (P.gold < pr.p) return `銀兩不夠，差 ${pr.p - P.gold} 兩`;
  P.gold -= pr.p; homeS().s[sid] = { d: day(), f: homeTier(s).start.map(a => a.slice()), st: {} };
  homeSync();
  log(`你花 ${pr.p} 兩買下了${s.place}的${homeTier(s).n}。木牌換成了刻著你名字的門牌，屋裡留著一張舊床、一口舊箱。`, 'good');
  if (typeof sfx === 'function') try { sfx('coin'); } catch (e) { /* 沒有這個音效就算了 */ }
  UI.refresh(); return '';
}

/* ---------- 睡：撞自己家的床（家具表 sleep），走現成的 sleepUntilMorning，不收錢；醒來給「睡得好」 ---------- */
let HM_ASK = null;   // 撞第一下先說要做什麼（跟 act.js bumpAsk 一樣：同一格、同一刻、人沒動，再撞一下才做；F 與點旁邊那格直接做）
// 要花時間的家具（睡、坐）：第一下只說明，回傳 true；再撞一下回傳 false（照做）
function homeAsk(k, x, y, t) {
  const a = HM_ASK; HM_ASK = null;
  if (BUMP_F || (a && a.k === k && a.t === S.t && a.x === P.x && a.y === P.y)) return false;
  HM_ASK = { k, t: S.t, x: P.x, y: P.y }; stopHold(); say([x, y], '再撞一下或按 F：' + t, { info: 1 }); return true;
}
// 睡得好的小時：舒適級別的 h，加上這張床自己帶的（HOME_N.BED_H，8B）
const homeBedH = (D) => (D ? HOME_N.BED_H[D.id] ?? D.restH ?? 0 : 0);
function homeSleep(x, y, k) {
  const s = homeSiteAt(x, y); if (!s || !homeMine(s.id)) return log('這不是你的床。');
  if (dangerNear()) return log('附近有敵人，睡不著。', 'bad');
  if (homeAsk(k, x, y, '在家睡到 ' + clockOf(S.t + sleepMins()))) return;
  const lv = homeLevel(s.id), R = HOME_N.REST[lv], a = HM_AT.get(k), bed = a && homeFurnDef(a), h = R.h + homeBedH(bed);
  for (const q of SAYS.slice()) sayDrop(q);   // 「再撞一下」的泡泡不要留到天亮
  sleepUntilMorning();
  homeS().rest = { lv, until: S.t + h * 60 };
  log(`在自己家裡睡得踏實（${homeLvName(lv)}${homeBedH(bed) ? `，${bed.n}多睡好 ${homeBedH(bed)} 小時` : ''}）：接下來 ${h} 小時，疲累累積少 ${R.fat}%。`, 'good'); UI.refresh();
}
const homeRest = () => { const r = S && S.home && S.home.rest; return r && r.until > S.t ? r : null; };
{ const AS0 = affixSum; affixSum = function (k) { const v = AS0(k), r = k === 'fatred' && homeRest(); return r ? v + HOME_N.REST[r.lv].fat : v; }; }
{ const ct0 = campTags; campTags = function () { const s = ct0(), r = homeRest(); return r ? s + `<span class="tag" style="color:#ffd27a"${tipAt('home:rest')}>睡得好</span>` : s; }; }
TIPS.home = (w) => { const r = homeRest(); if (w !== 'rest' || !r) return null; const R = HOME_N.REST[r.lv];
  return { t: '睡得好', what: `在自己家裡睡了一夜（舒適：${homeLvName(r.lv)}）。`, now: `疲累累積 −${R.fat}%。`, left: `還有 ${tDur(r.until - S.t)}。`, fix: '家裡擺得越舒服，睡得越好（按 P 佈置）。' }; };

/* ---------- 暖爐（家具表 warm）：人在自己家、身邊幾格內有暖爐，寒意再降 ---------- */
function homeWarm() {
  const s = homeHere(); if (!s) return 0; const R = homeRec(s.id); let w = 0;
  for (const f of R.f) { const D = HOME_FURN[f[0]]; if (D && D.warm && Math.abs(s.x + f[1] - P.x) <= HOME_N.HEAT_R && Math.abs(s.y + f[2] - P.y) <= HOME_N.HEAT_R) w = Math.max(w, D.warm); }
  return w;
}
{ const C0 = coldRate; coldRate = function () { const r = C0(), w = S && P ? homeWarm() : 0; return w ? r - w : r; }; }

/* ---------- 製作檯（家具表 craft）：自家的灶接現成的烹食，不收借用費 ---------- */
function homeCraftDef(place, sk) { const s = HOME_SITES.find(q => q.bid === place), R = s && homeRec(s.id); if (!R) return null; for (const f of R.f) { const D = HOME_FURN[f[0]]; if (D && D.craft === sk) return D; } return null; }
{ const c0 = craftSkAt; craftSkAt = function (x, y, o) { const a = HM_AT.get(K(x, y)), D = a && homeFurnDef(a); return D && D.craft ? D.craft : c0(x, y, o); }; }
{ const c0 = craftStation; craftStation = function (c) {
  if (!/^home_/.test(c.place || '')) return c0(c);
  const D = homeCraftDef(c.place, c.sk), base = CK[c.sk].stations.find(s => s.id === (D && D.station)) || CK[c.sk].stations[0];
  const st = Object.assign({}, base, { name: '自家的' + ((D && D.n) || '製作檯'), why: D ? '' : '家裡沒有這樣的製作檯', fee: 0 });
  if (st.methods) st.methods = st.methods.filter(m => m !== 'yan');   // 醃要醃缸（客棧才有）
  if (typeof guildStation === 'function') guildStation(c, st); return st;
}; }
{ const t0 = craftTeachable; craftTeachable = function (c) { return /^home_/.test(c.place || '') ? [] : t0(c); }; }

/* ---------- 看得到：小地圖（BUSE 的記號，見 homeAdd）、天下圖 ---------- */
WM.MARKS.push((m) => HOME_SITES.filter(s => s.map === m && homeMine(s.id)).map(s => ({ c: '#ffd27a', t: '家', n: `${MAPS[m].name}：你的家（${s.place}的${homeTier(s).n}）` })));

/* ---------- 「眼下」的「天黑前找個地方睡」：這張圖上有你的家就指家（guide.js 接） ---------- */
function homeGuideGo() { if (!S || !outdoors()) return null; const s = homeOnMap().find(q => homeMine(q.id)); return s ? { b: s.bid } : null; }

/* ---------- 說明頁「自己的家」 ---------- */
HELP_CAT['自己的家'] = 1;
HELP_GROUP[1].push('自己的家'); HELP_LEAD['自己的家'] = '在鎮上買一處宅子：在家睡不收錢、睡得好；箱子放東西不會被偷；家具自己擺。';
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0();
  p.push(['自己的家', kv([
    ['哪裡買', '待售的宅子門口有一塊貼著紅紙「售」的木牌，撞木牌看等級、幾間、屋裡幾格與房價，按「買下」。那個地方的人對你越好，房價越低（自己人九五折、恩人九折）；該地勢力的聲望高也打折，最多八折。小地圖上的「售」就是待售的宅子，買了變成「家」（天下圖也標）'],
    ['地界', '屋裡只有你進得去：鎮民不進來，你在裡面不算擅闖，箱子裡的東西是你的，放進拿出都不算偷。沒買之前門是鎖著的'],
    ['睡', `撞自己家的床睡到天亮，不收錢。醒來「睡得好」：接下來一段時間疲累累積變少，家裡越舒服越好（簡陋 −5%、像樣 −10%、舒服 −15%、講究 −25%、雅緻 −28%、福宅 −30%）；床越好睡得好越久（木床多 ${HOME_N.BED_H.bed_wood} 小時、雕花大床多 ${HOME_N.BED_H.bed_carve} 小時）`],
    ['佈置', '在自己家裡按 P（或右下的「佈置」鈕）。時間不走。下面一排是家具：「有的」是庫房裡的，「買新的」是這裡買得到的，Tab 換頁，數字鍵或 Q、E 挑一樣。方向鍵或滑鼠移框，Enter 或點一下放下（買新的在放下時才收錢）、R 轉向。框指著擺好的家具時：X 收回庫房（箱櫃要先清空）、R 轉向。Esc 放下手上那樣；再按一次離開'],
    ['放不下', '紅框就是放不下，提示列寫原因：擋門、疊到別的、超出屋子、會封死屋裡的路（屋裡每一格空地都要從門走得到）、只能放屋裡或院子、這一等的宅子放不下'],
    ['舒適', '每樣家具有舒適分，加起來分六級：簡陋、像樣（8）、舒服（18）、講究（30）、雅緻（45）、福宅（62）。同一樣家具第二件只算一半，第三件起不算。小屋最多到舒服、中宅到雅緻、大宅到福宅。級別與離下一級還差幾分寫在佈置那一排的最左邊，每一格右上角是那樣家具的舒適分'],
    ['家具', '舊床、舊箱是買宅子附的。「買新的」分六類（床櫃、製作、桌椅、燈、牆地、擺設），Tab 換類；各地還有只在當地買得到的兩樣，例如灰窯鎮的窯變瓷瓶、小窯爐暖爐（身邊三格更暖和）'],
    ['在家做東西', '灶（烹食）、藥爐（煉藥）、鍛爐與鐵砧（打造，中宅、大宅才放得下）、鞣皮架（製皮）、工作桌（畫符）：撞上去就是鎮上那些檯子，不收借用費。曬架照野外的曬架掛肉魚，放在家裡沒有野獸來叼'],
    ['收', '木箱、大櫃（格子多）、藥櫃（只收藥材與藥）：撞上去放東西。收起來前要清空'],
    ['坐', '椅、長凳、矮榻：撞上去坐下歇一小時（照鎮上的歇腳），疲累 −10'],
    ['架子', '兵器架、甲架、書架：撞上去出一張小卡，點背包裡的東西擺上去、點架上的拿下來。擺著的不佔背包，兵器、甲看得到掛在架上，書架看得到書脊。收起架子前要先拿空'],
    ['盆栽與田', '盆栽一盆種一株藥草（止血草、薄荷這類），照種田的規矩下種、澆水、收成（家裡沒有水，帶水囊）。大宅院子裡的田買了就是你的，不用租'],
    ['獸首', '打倒過的頭目才買得到牠的獸首：諸懷、蜚、旋龜王、禍斗。只加舒適']
  ])]);
  return p;
}; }

/* ---------- 灰窯鎮的中宅（範本）：鎮的木柵往西南推出去的那一塊（world.js TOWN_EXT） ---------- */
homeAdd({ id: 'hy', map: 'wild', town: 'huiyao', place: '灰窯鎮', tier: 'mid', x: 49, y: 35, price: 900, style: 'kiln', local: ['hy_vase', 'hy_heater'] });
