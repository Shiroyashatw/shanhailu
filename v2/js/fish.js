'use strict';
/* V2-QB 釣魚（docs/specs/SPEC-V2-LIFE.md 第 2 節）：魚影、下竿、咬鉤、拉竿（回合制面板）、魚與雜物、熟練「釣魚」、賣魚的每日上限、魚販的單。畫在 art_fish.js。
 * 魚影不存檔：每張有水的圖每天天亮（06:00，同採集 gday）照世界種子＋圖＋日子擺 2–5 處，讀檔後一樣；存檔只記今天各處釣走了幾尾。
 * 存檔 S.fish = { used { 圖:格: [日, 尾] }, red 釣到赤鱗那一季, tip 看過新手提示, sd 賣魚的日子, sold { 店: 兩 }, ord 魚販的單 }。
 * 給別項的接口：fishWormChance()（翻土時挖到蚯蚓的機率，給 1 條 addItem('worm', 1)）、物品 worm／rod_bamboo／rod_good／bait_meat、熟練 diao。
 * 測試鉤：window.FISH_FORCE = { bite 0/1 咬不咬, id 上來的是什麼, acts 拉竿時魚每回合的動作（'dash'|'fight'|'rest'） }。 */

const FISH = {
  SPOTS: [2, 5], PER: [3, 5], GAP: 8,                 // 一張圖幾處、一處幾尾、魚影彼此至少隔幾格
  WAIT: [10, 40],                                     // 等魚的分鐘（咬鉤率高就短）
  BITE: { spot: 0.8, bare: 0.3, noBait: 0.7, edge: 1.5, noon: 0.7, rain: 1.3, winter: 0.6, max: 0.95 },
  JUNK: 0.1, BARE_JUNK: 0.3,                          // 雜物：魚影一成、沒魚影的水邊三成
  BIG: { meat: 0.25, spot: 0.15 },          // 肉屑、大魚的魚影：改成大魚的機率（竿子的在 FISH_RODS）
  LINE: 3, DOUBLE: 0.3, BAIT_N: 4,                    // 線繃到 3 斷；熟練 50 小魚三成兩尾；生肉切 4 份
  CAP: 30,                                            // 每家店每天收玩家的魚最多幾兩（赤鱗不算）
  ORD: { every: 3, days: 3, mul: 1.6, add: 4 }        // 魚販的單：交了之後隔幾天掛新的、幾天內交、報酬 = 行情 × 1.6 + 4
};
// 各圖的水：河（灰窯原、官道）、沼（瘴澤、腐骨沼）、冷水（鎮西北郊、鎮西城）。不在表上的水邊（營地）沒有魚影，下竿只出小雜魚與雜物
const FISH_WATER = { wild: 'river', guandao: 'river', zhangze: 'swamp', fuzhao: 'swamp', xibei: 'cold', zhenxi: 'cold' };
// 上得來的：w 權重、ok(c) 條件、big 要拉竿 { d 起始離岸, r 回合, dash 猛衝的機率 }、xp 熟練
// 釣竿（好的先用）：line 線多撐幾格、r 拉竿多幾回合、big 大魚多幾成、wait 等魚時間乘數、far 線甩得到面前幾格（3 才搆得到深水的魚影）
const FISH_RODS = {
  xt_rod: { line: 2, r: 1, big: 0.15, wait: 0.65, far: 3 },
  rod_good: { line: 1, r: 0, big: 0.1, wait: 1, far: 2 },
  rod_bamboo: { line: 0, r: 0, big: 0, wait: 1, far: 2 }
};
const FISH_KINDS = {
  fish_small: { w: 40, xp: 3 },
  river_fish: { w: 35, xp: 3, ok: c => c.kind === 'river' || c.kind === 'cold' },
  fish_carp: { w: 14, xp: 8, big: { d: 3, r: 4 }, ok: c => (c.kind === 'river' || c.kind === 'cold') && c.edge },
  fish_eel: { w: 22, xp: 4, ok: c => c.kind === 'swamp' && (c.night || c.rain) },
  fish_silver: { w: 12, xp: 8, big: { d: 4, r: 4 }, ok: c => c.kind === 'cold' && c.se >= 2 },
  fish_red: { w: 4, xp: 20, big: { d: 5, r: 5, dash: 0.4 }, ok: c => c.spot && perk('diao', 75) && c.redDay && fishS().red !== c.sk }
};
const FISH_JUNK = [['fish_weed', 40], ['old_boot', 30], ['wood', 20], ['rust_box', 10]];   // 沉木直接當柴
const FISH_SELL = new Set(['fish_small', 'river_fish', 'fish_carp', 'fish_eel', 'fish_silver']);   // 有每日上限的（赤鱗是貴重貨，不限）

/* ---------- 物品、店、熟練、味性（舊版 js/ 不動，執行期補） ---------- */
Object.assign(ITEMS, {
  rod_bamboo: { n: '竹釣竿', t: 'tool', v: 5, w: 2, ic: 'fi_rod', desc: '一根竹竿、一截線、一枚鉤。站在岸邊對著水撞上去或按 F 下竿。' },
  rod_good: { n: '好釣竿', t: 'tool', v: 20, w: 2, ic: 'fi_rod2', desc: '漆過的老竹竿配銅輪。拉竿時線多撐一格，大魚機率 +10%。' },
  xt_rod: { n: '紫竹長竿', t: 'tool', v: 120, w: 3, ic: 'fi_rod2', desc: '三節紫竹接成的長竿，配大銅輪。等魚快三成半、線多撐兩格、拉竿多一回合，還甩得到離岸三格的深水魚影。' },
  worm: { n: '蚯蚓', t: 'material', v: 1, w: 0, ic: 'fi_worm', desc: '釣魚的餌。天星分號一兩三條；雨後翻土也挖得到。' },
  bait_meat: { n: '肉屑', t: 'material', v: 1, w: 0, ic: 'fi_bait', desc: '生肉切成的餌（一塊切四份）。腥味重，容易引來大魚。' },
  fish_small: { n: '小雜魚', t: 'material', v: 1, w: 0, ic: 'fish_small', desc: '巴掌大的雜魚，刺多。煮湯的料。' },
  fish_carp: { n: '肥鯉', t: 'material', v: 9, w: 2, ic: 'fish_carp', gift: 4, desc: '清晨黃昏才肯咬鉤的大鯉魚，肉厚味鮮。' },
  fish_eel: { n: '沼鱔', t: 'material', v: 6, w: 1, ic: 'fish_eel', desc: '沼裡夜出的黃鱔，滑不溜手。補身，也是藥材。' },
  fish_silver: { n: '銀梭', t: 'material', v: 12, w: 1, ic: 'fish_silver', desc: '冷水裡的細長銀魚，秋冬才有。渡陰關收得貴。' },
  fish_red: { n: '赤鱗', t: 'valuable', v: 90, w: 2, ic: 'fish_red', gift: 12, desc: '傳聞裡的紅魚，鱗片映著火光。雷雨過後、紅霧潮時才露面，一季最多一尾。' },
  fish_weed: { n: '水草', t: 'material', v: 1, w: 0, ic: 'fi_weed', desc: '一團濕水草。' },
  old_boot: { n: '破靴', t: 'goods', v: 1, w: 1, ic: 'fi_boot', desc: '泡爛了的一隻靴子，底都掉了。' },
  rust_box: { n: '鏽匣', t: 'goods', v: 3, w: 1, ic: 'fi_box', verb: '打開', desc: '水底撈上來的小鐵匣，鏽得看不出原樣。打開看看。' }
});
// 用具的行情（v）比架上的價低：別家收的價照 v，議價高了才不會甲店買乙店賣（V2-QD）
SHOPS.hy_market.stock.push(['rod_bamboo', 3, 8], ['worm', 10, 1]);
if (SHOPS.dy_market) SHOPS.dy_market.stock.push(['rod_good', 1, 30]);
SHL_DATA.PRICES.duyin.fish_silver = 20; SHL_DATA.PRICES.duyin.fish_red = 120;   // 渡陰關收銀梭 20 兩（規格 2.4）
for (const id of ['fish_small', 'fish_carp', 'fish_silver']) SHL_DATA.ITEM_CLASS[id] = 'beast';   // 跟河魚一樣
SHL_DATA.ITEM_CLASS.fish_eel = 'herb';   // 回春藥鋪收（藥材）
// 灰窯早市的魚販：收魚、賣河魚（規格寫渡陰關，但現有的魚販 stall_fish 在灰窯早市；渡陰關由天星關市收銀梭）
SHOPS.hy_fish = { n: '魚攤', buys: ['x'], only: [...FISH_SELL, 'fish_red'], stock: [['river_fish', 4, 4], ['fish_small', 6, 2]] }; SHOP_CASH.hy_fish = 80;
for (const d of [DEF.stall_fish, NPC_BASE.stall_fish]) if (d) d.shop = 'hy_fish';
// 熟練「釣魚」：野外組，心志
PROF.diao = { id: 'diao', grp: 'ye', attr: 'xin', name: '釣魚', how: '下竿、拉竿', perks: {} };   // 本事在 skill_ye.js
SHL_DATA.PROFS.push(PROF.diao);
// 烹食的味性（規格 3.3b）、生吃鬧肚子（sick_data.js RAW 照河魚）
Object.assign(CK.peng.mats, { fish_small: [['xian', 1]], fish_carp: [['bao', 2], ['xian', 3]], fish_eel: [['bu', 2], ['ni', 1]], fish_silver: [['xian', 3], ['bu', 1]], fish_red: [['xian', 4], ['bu', 3]] });
for (const id of ['fish_small', 'fish_carp', 'fish_eel', 'fish_silver', 'fish_red']) { SICK_RAW[id] = SICK_RAW.river_fish; FEEL_RAW.push(id); }
// 給種田那一項：翻土時挖到蚯蚓的機率（雨後加倍）
function fishWormChance() { return rainedYesterday() ? 0.5 : 0.25; }

/* ---------- 狀態 ---------- */
function fishS() { if (!S.fish) S.fish = { used: {} }; if (!S.fish.used) S.fish.used = {}; return S.fish; }
const fishF = (k) => (window.FISH_FORCE && window.FISH_FORCE[k] !== undefined ? window.FISH_FORCE[k] : undefined);
const fishWaterAt = (x, y) => inb(x, y) && (GR[K(x, y)] === G.WATER || GR[K(x, y)] === G.DEEP);
const fishRod = () => Object.keys(FISH_RODS).find(id => countItem(id)) || null;
const fishRodD = () => FISH_RODS[fishRod()] || FISH_RODS.rod_bamboo;
// 釣具（fishbook.js 集滿一區得的）：帶在身上就生效
const fishGear = (id) => !!(ITEMS[id] && countItem(id));
const FISH_BAITS = ['bait_meat', 'worm'], FISH_BIG_BAIT = new Set(['bait_meat']);   // 餌照這個順序先用（肉屑是特地切的）；腥餌容易引大魚。風乾（dry.js）往裡加霉的肉魚、魚乾
const fishBaitId = () => FISH_BAITS.find(id => countItem(id)) || null;

/* ---------- 魚影：這張圖今天的幾處 ---------- */
let FS_C = null;
// 岸邊要從這張圖的入口走得到（NODE_REACH）：原本隔著水、走不到的岸邊也會出魚影，看得到釣不到
function fishSpots() {
  const id = mapId(), long = fishRodD().far > 2, key = id + ':' + gday() + ':' + (S.seed || 0) + (long ? ':x' : '');
  if (FS_C && FS_C.key === key && CUR_MAP === id) return FS_C.list;
  const list = [];
  if (FISH_WATER[id] && CUR_MAP === id) {
    const cand = [];
    for (let y = 1; y < MH - 1; y++) for (let x = 1; x < MW - 1; x++) if (fishWaterAt(x, y) && DIRS.some(([dx, dy]) => (!NODE_REACH || NODE_REACH[K(x + dx, y + dy)]) && !fishWaterAt(x + dx, y + dy))) cand.push([x, y, wr('fish:' + id, gday(), K(x, y))]);
    cand.sort((a, b) => a[2] - b[2]);
    const n = FISH.SPOTS[0] + Math.floor(wr('fishn:' + id, gday(), 0) * (FISH.SPOTS[1] - FISH.SPOTS[0] + 1));
    for (const [x, y] of cand) {
      if (list.length >= n) break;
      if (list.some(s => Math.abs(s.x - x) + Math.abs(s.y - y) < FISH.GAP)) continue;
      if (!DIRS.some(([dx, dy]) => (!NODE_REACH || NODE_REACH[K(x + dx, y + dy)]) && !fishWaterAt(x + dx, y + dy) && passable(x + dx, y + dy))) continue;   // 站不站得住最後才問：passable 貴，先問會把整條河岸都問一遍
      const k = K(x, y), i = list.length;
      list.push({ k, x, y, n: FISH.PER[0] + Math.floor(wr('fishc:' + id, gday(), i) * (FISH.PER[1] - FISH.PER[0] + 1)), big: wr('fishb:' + id, gday(), i) < 0.35 });
    }
    if (long) fishDeep(id, list);
  }
  FS_C = { key, list }; return list;
}
// 深水的魚影：離岸三格，帶長竿才看得到；接在平常的幾處後面，一天最多兩處
function fishDeep(id, list) {
  const cand = [], shore = (x, y) => inb(x, y) && !fishWaterAt(x, y) && (!NODE_REACH || NODE_REACH[K(x, y)]) && passable(x, y);
  for (let y = 1; y < MH - 1; y++) for (let x = 1; x < MW - 1; x++) if (fishWaterAt(x, y) && DIRS.some(([dx, dy]) => shore(x + dx * 3, y + dy * 3) && fishWaterAt(x + dx, y + dy) && fishWaterAt(x + dx * 2, y + dy * 2))) cand.push([x, y, wr('fishd:' + id, gday(), K(x, y))]);
  cand.sort((a, b) => a[2] - b[2]);
  let n = 0;
  for (const [x, y] of cand) {
    if (n >= 2) break;
    if (list.some(s => Math.abs(s.x - x) + Math.abs(s.y - y) < 4)) continue;
    list.push({ k: K(x, y), x, y, n: 2, big: true, deep: 1 }); n++;
  }
}
const fishLeft = (s) => { const u = fishS().used[mapId() + ':' + s.k]; return s.n - (u && u[0] === gday() ? u[1] : 0); };
const fishSpotsLive = () => fishSpots().filter(s => fishLeft(s) > 0);
// 線落在面前一格或兩格（長竿三格）：那裡的魚影
const fishSpotAt = (x, y, dx, dy) => { const L = fishSpotsLive(), f = fishRodD().far; for (let i = 0; i < f; i++) { const s = L.find(q => q.x === x + dx * i && q.y === y + dy * i); if (s) return s; } return null; };
const fishNear = () => fishSpotsLive().find(s => Math.abs(s.x - P.x) <= 2 && Math.abs(s.y - P.y) <= 2) || null;

/* ---------- 下竿 ---------- */
function fishWhy() { if (S.over || S.arrest) return '-'; const n = fishNeed(); return n ? needLine('釣魚', n) : ''; }
// 缺什麼（hint.js 的 need 格式；提示列、撞水面、F 共用）
function fishNeed() {
  if (!fishRod()) return '缺釣竿・灰窯鎮天星分號有竹釣竿（8 兩），渡陰關天星關市有好釣竿（30 兩）';
  if (dangerNear()) return needFoe();
  if ((typeof wxIs === 'function' && wxIs('typhoon', 'strike')) || (typeof wxWind === 'function' && wxWind().level >= 2)) return '風太大・浮漂都看不見，等風小了再來';
  return '';
}
function fishCtx(sp) {
  const h = hour(), wx = SHL_TIME.weatherHere(S.t), se = SHL_TIME.seasonOf(S.t);
  return { kind: FISH_WATER[mapId()], spot: !!sp, edge: !!(sp && sp.deep) || (h >= 5 && h < 8) || (h >= 17 && h < 20), noon: h >= 11 && h < 13, night: SHL_TIME.phaseOf(S.t) === 'night',
    rain: SHL_DATA.WX.RAIN_KINDS.includes(wx), se, sk: SHL_TIME.yearOf(S.t) * 4 + se,
    redDay: !!fishF('red') || SHL_TIME.wxSince('thunder', S.t) <= 1 || (typeof mistPhase === 'function' && mistPhase() === 'strike') };
}
// 咬鉤率：魚影八成、空水三成；沒餌 ×0.7；清晨黃昏 ×1.5、正午 ×0.7；雨 ×1.3；冬 ×0.6
function fishBiteP(sp, bait) {
  const B = FISH.BITE, c = fishCtx(sp);
  let p = (sp ? B.spot : B.bare) * (bait ? 1 : fishGear('xt_qipiao') ? 0.85 : B.noBait) * (c.edge ? B.edge : c.noon ? B.noon : 1) * (c.rain ? B.rain : 1) * (c.se === 3 ? B.winter : 1);
  return Math.min(B.max, p);
}
const fishWait = (p) => Math.max(FISH.WAIT[0], Math.round((FISH.WAIT[1] - (FISH.WAIT[1] - FISH.WAIT[0]) * Math.min(1, p / FISH.BITE.max)) / 2) * 2);
function fishCast(dx, dy, go) {
  const x = P.x + dx, y = P.y + dy, why = fishWhy();
  if (why) { if (why !== '-') { log(why, 'bad'); say([x, y], why); } return false; }
  const sp = fishSpotAt(x, y, dx, dy), bait = fishBaitId(), p = fishBiteP(sp, bait), mins = Math.max(4, Math.round(fishWait(p) * fishRodD().wait * (fishGear('xt_ling') ? 0.75 : 1) / 2) * 2);
  if (!go) return actRing(mins, '釣魚', () => fishCast(dx, dy, 1));
  if (!passTime(mins, { fat: 60 / mins })) { if (!S.over && !S.arrest) log('有動靜，你收了竿。', 'bad'); return false; }   // 一竿疲累 +1
  const f = fishF('bite'), bite = f !== undefined ? !!f : rnd() < p;
  if (!bite) { gainProf('diao', 1); log(`等了 ${mins} 分鐘，浮漂一動也不動。${bait ? '' : '（沒上餌）'}`); UI.refresh(); return true; }
  if (bait) { takeItems(bait, 1); if (!fishBaitId()) log('餌用完了：沒餌咬鉤率只剩七成。天星分號一兩三條蚯蚓，生肉也能在背包裡切成餌。', 'bad'); }   // 咬了鉤，餌就沒了
  const id = fishPick(sp, bait);
  if (FISH_KINDS[id] && FISH_KINDS[id].big) return fishFight(id, sp), true;
  fishLand(id, sp); return true;
}
// 咬鉤的是什麼
function fishPick(sp, bait) {
  const fid = fishF('id'); if (fid) return fid;
  const c = fishCtx(sp), wpick = (rows) => { let u = rnd() * rows.reduce((s, r) => s + r[1], 0); for (const r of rows) if ((u -= r[1]) < 0) return r[0]; return rows[rows.length - 1][0]; };
  if (rnd() < (sp ? FISH.JUNK : FISH.BARE_JUNK) * (fishGear('xt_beizhui') ? 0.5 : 1)) return wpick(FISH_JUNK);
  if (!sp) return 'fish_small';
  const rows = Object.entries(FISH_KINDS).filter(([, d]) => !d.ok || d.ok(c)).map(([id, d]) => [id, d.w]);
  let id = wpick(rows);
  const big = rows.filter(([i]) => FISH_KINDS[i].big), B = FISH.BIG, pb = (sp.deep ? 1 : 0) + fishRodD().big + (FISH_BIG_BAIT.has(bait) ? B.meat : 0) + (sp.big ? B.spot : 0);
  if (!FISH_KINDS[id].big && big.length && rnd() < pb) id = wpick(big);
  return id;
}
// 一處用掉一尾；釣完水紋散掉
function fishUse(sp) {
  if (!sp) return; const u = fishS().used, k = mapId() + ':' + sp.k;
  u[k] = [gday(), (u[k] && u[k][0] === gday() ? u[k][1] : 0) + 1];
  for (const q in u) if (u[q][0] !== gday()) delete u[q];
  if (fishLeft(sp) <= 0) log('水紋散了，這裡的魚今天釣完了。' + fishNextSpot());
}
// 下一處魚影在哪（照最近的說方向與格數）；都釣完了說明天再來
function fishNextSpot() {
  const s = fishSpotsLive().sort((a, b) => mdist(a, P) - mdist(b, P))[0];
  return s ? `往${COMPASS[(Math.round(Math.atan2(s.y - P.y, s.x - P.x) / (Math.PI / 4)) + 8) % 8]}約 ${mdist(s, P)} 格還有一處魚影。` : '這張圖今天的魚影都釣完了，明天天亮再擺；沒魚影的水邊也能下竿，只出小雜魚和雜物。';
}
function fishLand(id, sp) {
  const D = FISH_KINDS[id], I = ITEMS[id];
  let n = 1; if ((id === 'fish_small' || id === 'river_fish') && perk('diao', 50) && rnd() < FISH.DOUBLE) n = 2;
  addItem(id, n); fishUse(sp);
  if (id === 'fish_red') fishS().red = fishCtx(sp).sk;
  gainProf('diao', D ? D.xp : 1);
  log(D ? `釣上來${I.n}${n > 1 ? ' ×2（一竿兩尾）' : ''}。` : `鉤上掛著${id === 'wood' ? '一截沉木（當柴燒）' : I.n}。`, D ? 'good' : '');
  UI.refresh();
}

/* ---------- 拉竿（回合制）：魚的動作 猛衝 dash／掙扎 fight／歇力 rest；你選 收線 reel／穩住 hold／放線 give ---------- */
const FISH_ACT = { dash: '猛衝', fight: '掙扎', rest: '歇力' };
const FISH_DO = { reel: '收線', hold: '穩住', give: '放線' };
// 規格 2.3 的表：[線繃, 離岸]
const FISH_TBL = { dash: { reel: [2, 0], hold: [1, 0], give: [0, 1] }, fight: { reel: [1, -1], hold: [0, 0], give: [0, 1] }, rest: { reel: [0, -2], hold: [0, -1], give: [0, 0] } };
const FISH_OMEN = { dash: '水底下翻起一團大水花，線那頭越來越沉', fight: '浮漂一下一下地抖，水面打著小旋', rest: '水面漸漸平了，線鬆了一點' };
const FISH_FAR = 6;   // 離岸超過 6 格，魚就跑了
function fishRollAct(big, i) {
  const acts = fishF('acts'); if (acts) return acts[i] || 'rest';
  const u = rnd(), d = big.dash || 0.3; return u < d ? 'dash' : u < d + 0.4 ? 'fight' : 'rest';
}
function fishFight(id, sp) {
  const B = FISH_KINDS[id].big, F = { id, sp, d: B.d - (fishGear('xt_chaowang') ? 1 : 0), t: 0, lim: FISH.LINE + fishRodD().line + (fishGear('xt_sixian') ? 1 : 0) + (perk('diao', 50) ? 1 : 0), r: 0, rMax: B.r + fishRodD().r + (fishGear('xt_guogou') ? 1 : 0), i: 0, end: '', note: '' };
  F.act = fishRollAct(B, F.i++); F.next = fishRollAct(B, F.i++);
  log(`咬鉤了！線那頭沉得厲害——是條大魚。`, 'good');
  openPanel({ locked: 1, F, render() { return fishPanelR(this.F); },
    on: { reel() { fishTurn(this, 'reel'); }, hold() { fishTurn(this, 'hold'); }, give() { fishTurn(this, 'give'); }, done() { closePanel(); UI.refresh(); } } });
}
function fishTurn(p, ch) {
  const F = p.F; if (F.end) return;
  const [dt, dd] = FISH_TBL[F.act][ch], B = FISH_KINDS[F.id].big, nm = ITEMS[F.id].n;
  F.t += dt; F.d = Math.max(0, F.d + dd); F.r++;
  F.note = `你${FISH_DO[ch]}。` + (dt ? `線繃 +${dt}。` : '') + (dd < 0 ? `魚近了 ${-dd} 格。` : dd > 0 ? '魚遠了一格。' : (dt ? '' : ch === 'give' && F.act === 'rest' ? '白放了一回。' : '沒事。'));
  const ok = passTime(2, {});
  if (F.t >= F.lim) F.end = 'snap';
  else if (F.d <= 0) F.end = 'land';
  else if (!ok || F.r >= F.rMax || F.d > FISH_FAR) F.end = 'lost';
  else { F.act = F.next; F.next = fishRollAct(B, F.i++); }
  if (!F.end) return;
  p.locked = 0;
  if (F.end === 'land') { fishLand(F.id, F.sp); F.msg = `拉上岸了！好一條${nm}。`; }
  else if (F.end === 'snap') { gainProf('diao', 3); F.msg = `啪的一聲，線斷了。${nm}帶著鉤和餌跑了。`; log(F.msg, 'bad'); }
  else { gainProf('diao', 3); F.msg = `${nm}一甩尾，脫鉤跑了。`; log(F.msg, 'bad'); }
}
// 一排格子：n 格，第 on 格放圖示（魚離岸）／前 on 格塗滿（線繃）
function fishCells(n, f) { let h = ''; for (let i = 0; i < n; i++) h += f(i); return `<div class="fcells">${h}</div>`; }
function fishPanelR(F) {
  const nm = ITEMS[F.id].n, see = perk('diao', 25);
  const st = F.end ? `<div class="fst end ${F.end}"><img src="${itemIconURL(F.id)}" alt=""><div><b>${F.end === 'land' ? '上鉤' : F.end === 'snap' ? '斷線' : '脫鉤'}</b><span>${esc(F.msg)}</span></div></div>`
    : `<div class="fst ${F.act}"><img src="${itemIconURL(F.id)}" alt=""><div><b>魚在${FISH_ACT[F.act]}</b><span>${F.note ? esc(F.note) + '　' : ''}前兆：${FISH_OMEN[F.next]}${see ? `<em>（下一回合：${FISH_ACT[F.next]}）</em>` : ''}</span></div></div>`;
  const far = fishCells(FISH_FAR + 1, i => i === 0 ? '<i class="shore">岸</i>' : `<i class="w${i === F.d ? ' fish' : ''}">${i === F.d ? `<img src="${itemIconURL(F.id)}" alt="">` : ''}</i>`);
  const line = fishCells(F.lim, i => `<i class="${i < F.t ? (F.t >= F.lim - 1 ? 'on hot' : 'on') : ''}"></i>`);
  const eff = (ch) => { const [dt, dd] = FISH_TBL[F.act][ch]; return [dt ? `線繃 +${dt}` : '', dd < 0 ? `近 ${-dd} 格` : dd > 0 ? '遠一格' : ''].filter(Boolean).join('・') || '沒事'; };
  const btns = F.end ? `<div class="opts">${optHTML({ act: 'done', label: '收竿' })}</div>`
    : `<div class="fbtns">${['reel', 'hold', 'give'].map(c => optHTML({ act: c, label: FISH_DO[c], extra: eff(c) })).join('')}</div>`;
  return { title: `拉竿<small>${nm}・第 ${Math.min(F.r + 1, F.rMax)}／${F.rMax} 回合</small>`, cls: 'fishp', body: `${st}
<div class="frow"><span>魚離岸</span>${far}<small>${F.d} 格</small></div>
<div class="frow"><span>線繃</span>${line}<small>${F.t}／${F.lim}</small></div>
<p class="note">魚到岸邊就上鉤；線繃滿就斷；${F.rMax} 回合還沒拉上岸，魚會脫鉤。${see ? '' : '釣魚熟練 25 起看得出魚下一步要做什麼。'}</p>${btns}` };
}
document.head.insertAdjacentHTML('beforeend', `<style>
.panel.fishp { width: min(600px, 100%); }
.fishp .body { display: grid; gap: 12px; }
.fst { display: flex; gap: 12px; align-items: center; padding: 10px 12px; background: #0f1a20; border-left: 4px solid var(--line); }
.fst img { width: 48px; height: 48px; image-rendering: pixelated; }
.fst div { display: grid; gap: 4px; } .fst b { font: 700 24px/1.1 var(--f-story); } .fst span { font: 14px/1.5 var(--f-story); color: var(--muted); } .fst em { font-style: normal; color: var(--accent); }
.fst.dash { border-color: #ff7a5a; } .fst.dash b { color: #ff9a7a; } .fst.fight { border-color: #f2c94d; } .fst.fight b { color: #f2d45c; } .fst.rest { border-color: #6fb07a; } .fst.rest b { color: #8fd07f; }
.fst.end.land b { color: #8fd07f; } .fst.end.snap b, .fst.end.lost b { color: #ff9a7a; }
.frow { display: grid; grid-template-columns: 56px 1fr 52px; gap: 10px; align-items: center; font: 15px var(--f-story); } .frow small { color: var(--muted); text-align: right; }
.fcells { display: flex; gap: 3px; } .fcells i { flex: 1; height: 30px; position: relative; background: #1a2730; box-shadow: inset 0 0 0 1px #36505c; font: 700 13px/30px var(--f-story); font-style: normal; text-align: center; color: #efe6cf; }
.fcells i.shore { background: #6b5a3a; } .fcells i.w { background: #1f4a63; } .fcells i.fish { background: #2f6a86; box-shadow: inset 0 0 0 2px var(--accent); }
.fcells i img { position: absolute; left: 50%; top: 50%; width: 28px; height: 28px; transform: translate(-50%, -50%); image-rendering: pixelated; }
.fcells i.on { background: #e0a040; } .fcells i.on.hot { background: #e2574c; }
.fbtns { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
.fbtns .opt { min-height: 64px; flex-wrap: wrap; justify-content: center; font-size: 20px; } .fbtns .opt em { margin: 0; width: 100%; text-align: center; }
</style>`);

/* ---------- 接到撞、F、走路、畫面 ---------- */
// 撞水面：有釣竿就下竿；沒釣竿但面前是魚影，說去哪買
{ const tm0 = tryMove; tryMove = function (dx, dy, atk) {
  const x = P.x + dx, y = P.y + dy;
  if (!S.over && !S.arrest && fishWaterAt(x, y) && !entAt(x, y) && (fishRod() || fishSpotAt(x, y, dx, dy))) {
    P.face = [dx, dy]; if (dx) P.fx = dx; stopHold();
    if (!fishRod()) { log(fishWhy(), 'bad'); say([x, y], fishWhy()); return false; }
    fishCast(dx, dy); return false;
  }
  return tm0(dx, dy, atk);
}; }
{ const tc0 = touchable; touchable = function (d, any) { const x = P.x + d[0], y = P.y + d[1]; if (fishWaterAt(x, y) && !entAt(x, y) && (fishRod() || fishSpotAt(x, y, d[0], d[1]))) return true; return tc0(d, any); }; }
// 第一次走到魚影兩格內：說要釣竿、去哪買
{ const mt0 = mapTick; mapTick = function (o) {
  mt0(o); if (!S || !FISH_WATER[mapId()] || (S.fish && S.fish.tip)) return;
  const s = fishNear(); if (!s) return;
  fishS().tip = 1;
  log(fishRod() ? '水面上有一圈圈的魚影（黃框）。站在岸邊對著水撞上去或按 F 下竿。' : '水面上有一圈圈的魚影（黃框）。要釣魚得有釣竿：灰窯鎮天星分號賣竹釣竿（8 兩）和蚯蚓。', 'sys');
}; }
{ const sf0 = stirFx; stirFx = function (now, x0, y0, x1, y1) {
  sf0(now, x0, y0, x1, y1); if (!outdoors()) return;
  const see = perk('diao', 25);
  for (const s of fishSpotsLive()) {
    if (s.x < x0 || s.x > x1 || s.y < y0 || s.y > y1) continue;
    const sx = s.x * 16 - camx, sy = s.y * 16 - camy;
    fishShadowDraw(sx, sy, now, s.k, see && s.big);
    if (Math.abs(s.x - P.x) <= 2 && Math.abs(s.y - P.y) <= 2) fishFrameDraw(sx, sy, now);
  }
}; }

/* ---------- 背包：生肉切成餌、柴＋獸筋做竹釣竿、打開鏽匣 ---------- */
{ const ia0 = itemActs; itemActs = function (it) {
  const a = ia0(it);
  if (it.id === 'meat') a.unshift(['fish_bait', '切成餌']);
  if ((it.id === 'sinew' || it.id === 'wood') && countItem('sinew') && countItem('wood')) a.unshift(['fish_rod', '做竹釣竿']);
  return a;
}; }
{ const ip0 = invPanel; invPanel = function () {
  ip0(); if (!PANEL || !PANEL.on) return;
  PANEL.on.fish_bait = function () { fishCutBait(); if (this.selIdx() < 0) this.sel = null; UI.refresh(); };
  PANEL.on.fish_rod = function () { fishMakeRod(); if (this.selIdx() < 0) this.sel = null; UI.refresh(); };
}; }
function fishCutBait() { if (!countItem('meat')) return false; takeItems('meat', 1); addItem('bait_meat', FISH.BAIT_N); log(`你把一塊生肉切成 ${FISH.BAIT_N} 份肉屑，當魚餌。`); passTime(10); return true; }
function fishMakeRod() {
  if (!countItem('sinew') || !countItem('wood')) return false;
  takeItems('wood', 1); takeItems('sinew', 1); addItem('rod_bamboo', 1); passTime(30);
  log('你把柴削成竿、獸筋搓成線，綁了一根竹釣竿。', 'good'); return true;
}
{ const ui0 = useItem; useItem = function (idx) {
  const it = P.inv[idx]; if (!it || it.id !== 'rust_box') return ui0(idx);
  removeItem(idx, 1);
  if (rnd() < 0.5) { const n = ri(3, 12); P.gold += n; log(`你撬開鏽匣：裡面是 ${n} 兩碎銀。`, 'good'); }
  else { const ids = Object.keys(SHL_DATA.BASES).filter(id => ITEMS[id] && ITEMS[id].v <= 30), id = pick(ids); addItem(id, 1); log(`你撬開鏽匣：裡面包著一件${ITEMS[id].n}。`, 'good'); }
  passTime(2); UI.refresh();
}; }

/* ---------- 買賣：蚯蚓一兩三條；餌不收；賣魚每家每天有上限（照本地貨上限那套，trade.js sell 讀 stallLeft） ---------- */
{ const b0 = buy; buy = function (e, i, n) {
  const st = S.shops[shopOf(e)], id = st && st[i] && st[i].id, c0 = countItem('worm'), r = b0(e, i, n);
  if (!r && id === 'worm') { const k = countItem('worm') - c0; if (k > 0) addItem('worm', k * 2); }
  return r;
}; }
{ const bm0 = buysMult; buysMult = function (sh, it) { return it.id === 'worm' || it.id === 'bait_meat' ? 0 : bm0(sh, it); }; }
const fishSold = (sh) => { const f = fishS(); return f.sd === day() && f.sold ? f.sold[sh] || 0 : 0; };
{ const L0 = stallLeft; stallLeft = function (sh, it, p) { return FISH_SELL.has(it.id) && !it.st ? Math.min(L0(sh, it, p), Math.floor(Math.max(0, FISH.CAP - fishSold(sh)) / p)) : L0(sh, it, p); }; }
{ const S0 = stallSold; stallSold = function (sh, it, k, p) {
  S0(sh, it, k, p); if (!FISH_SELL.has(it.id) || it.st) return;
  const f = fishS(); if (f.sd !== day()) { f.sd = day(); f.sold = {}; } f.sold[sh] = (f.sold[sh] || 0) + p * k;
}; }

/* ---------- 魚販的單：每幾天掛一張「要幾尾什麼魚」，找他交 ---------- */
const FISH_ORD_POOL = [['fish_small', 6], ['river_fish', 3], ['fish_carp', 2], ['fish_eel', 2], ['fish_silver', 1]];
function fishOrder() {
  const f = fishS(), o = f.ord;
  if (o && !o.done && day() <= o.due) return o;
  if (o && o.done && day() < o.next) return null;
  const [id, n] = FISH_ORD_POOL[Math.floor(wr('fishord', day(), 0) * FISH_ORD_POOL.length)];
  return (f.ord = { id, n, pay: Math.round(ITEMS[id].v * n * FISH.ORD.mul) + FISH.ORD.add, due: day() + FISH.ORD.days });
}
function fishOrderGive(e) {
  const o = fishOrder(); if (!o || countItem(o.id) < o.n) return '「' + (o ? `${ITEMS[o.id].n}要 ${o.n} 尾，湊齊了再來。` : '這兩天不缺魚。') + '」';
  takeItems(o.id, o.n); P.gold += o.pay; o.done = 1; o.next = day() + FISH.ORD.every; gainYi(o.pay);
  log(`你把 ${o.n} 尾${ITEMS[o.id].n}交給魚販，拿了 ${o.pay} 兩。`, 'good'); UI.refresh();
  return '「好貨！過幾天我再掛一張。」';
}
Object.assign(HB, { fish_ord: ['fish_carp', '交魚'] });
{ const to0 = talkOpts; talkOpts = function (e, sub, atk) {
  const o = to0(e, sub, atk); if (sub || e.def !== 'stall_fish' || e.st === 's') return o;
  const q = fishOrder(); if (q) o.splice(Math.min(o.length, 2), 0, { act: 'fish_ord', label: `交魚：${ITEMS[q.id].n} ×${q.n}`, extra: `${q.pay} 兩・第 ${q.due} 天前・身上 ${countItem(q.id)}`, dis: countItem(q.id) < q.n });
  return o;
}; }
{ const ip0 = interactPanel; interactPanel = function (e, line) {
  ip0(e, line); if (!HEAD || HEAD.e !== e || !HEAD.on) return;
  HEAD.on.fish_ord = function () { this.line = fishOrderGive(e); };
}; }

/* ---------- 各地的魚：照 FISH_KINDS 的 ok(c) 在各種時辰、天候、季節試一遍，推出「什麼時候有」（說明頁用；各區新加的魚不用另外寫） ---------- */
const FISH_FLAG = [['edge', '清晨黃昏'], ['night', '夜裡'], ['rain', '雨天']];
function fishWhen(d, kind) {
  if (!d.ok) return '';
  const ctx = (se, f) => ({ kind, spot: true, edge: !!f.edge, noon: false, night: !!f.night, rain: !!f.rain, se, sk: -1, redDay: false });
  const combos = []; for (let m = 0; m < 8; m++) combos.push({ edge: m & 1 && !(m & 2), night: !!(m & 2), rain: !!(m & 4) });   // 清晨黃昏與夜裡不同時
  let okSe = [0, 1, 2, 3].filter(se => combos.some(f => { try { return d.ok(ctx(se, f)); } catch (e) { return false; } }));
  if (!okSe.length) return null;
  const se = okSe[0], t = (f) => { try { return !!d.ok(ctx(se, f)); } catch (e) { return false; } }, all = combos.filter(t);
  let when = '';
  if (all.length < combos.length) {
    const need = FISH_FLAG.filter(([k]) => all.every(f => f[k]));   // 一定要的（且）；不然找最少幾樣「其一就行」（或）
    const subs = [[0], [1], [2], [0, 1], [0, 2], [1, 2]].map(ix => ix.map(i => FISH_FLAG[i])), or = subs.find(sub => combos.every(f => t(f) === sub.some(([k]) => f[k])));
    when = need.length && combos.every(f => t(f) === need.every(([k]) => f[k])) ? need.map(x => x[1]).join('、') : or ? or.map(x => x[1]).join('或') : combos.every(f => t(f) === !f.night) ? '白天' : '看時辰天候';
  }
  const ss = okSe.length < 4 ? okSe.map(i => '春夏秋冬'[i]).join('') + '天' : '';
  return [ss, when].filter(Boolean).join('・');
}
function fishWhereRows() {
  const by = {}; for (const m in FISH_WATER) (by[FISH_WATER[m]] || (by[FISH_WATER[m]] = [])).push((MAPS[m] && MAPS[m].name) || m);
  return Object.entries(by).map(([kind, ms]) => {
    const L = Object.entries(FISH_KINDS).filter(([id, d]) => d.w > 0 && ITEMS[id] && id !== 'fish_red' && id !== 'fish_small').map(([id, d]) => [ITEMS[id].n, fishWhen(d, kind)]).filter(([, w]) => w !== null);
    return [[...new Set(ms)].join('、'), L.map(([n, w]) => n + (w ? `（${w}）` : '')).join('、')];
  }).filter(r => r[1]);
}

/* ---------- 說明 ---------- */
HELP_CAT['釣魚'] = 1;
HELP_GROUP[1].push('釣魚'); HELP_LEAD['釣魚'] = '水面上一圈圈的魚影就是魚：站在岸邊對著水撞上去或按 F 下竿。釣竿在灰窯鎮天星分號買。';
{ const HP0 = helpPages; helpPages = function () {
  const p = HP0();
  p.push(['釣魚', kv([
    ['哪裡釣', `下面「魚」列的各地，水面上每天天亮擺 ${FISH.SPOTS[0]}–${FISH.SPOTS[1]} 處魚影（水紋、靠近有黃框），一處 ${FISH.PER[0]}–${FISH.PER[1]} 尾。沒魚影的水邊也能下竿，咬鉤率三成、只出小雜魚和雜物`],
    ['用具', '竹釣竿（天星分號 8 兩，或柴＋獸筋自己綁）；好釣竿（渡陰關天星關市 30 兩：線多撐一格、大魚多一成）；紫竹長竿（招搖鎮魚市 180 兩：線多兩格、等得短、釣得到深水大魚）。餌：蚯蚓（天星分號一兩三條，翻土也挖得到，見「種田」）、肉屑（打獵剝下的生肉在背包裡「切成餌」，一塊四份，容易引大魚；異獸肉不切）；沒餌咬鉤率 ×0.7'],
    ['等魚', `跑條 ${FISH.WAIT[0]}–${FISH.WAIT[1]} 分鐘（咬鉤率高就短），疲累 +1。清晨、黃昏 ×1.5，正午 ×0.7，雨天 ×1.3，冬天 ×0.6；大風、颶風釣不了`],
    ['拉竿', '肥鯉、銀梭、赤鱗要拉竿（1／2／3 選收線、穩住、放線）。猛衝時收線線繃 +2；掙扎時收線近一格但線繃 +1；歇力時收線近兩格。線繃滿就斷、回合用完魚脫鉤'],
    ['魚', '處處有小雜魚；赤鱗雷雨後一天或紅霧潮時、魚影裡、釣魚 75 才釣得起，一季一尾。各地（括號是什麼時候才有）：' + fishWhereRows().map(([m, t]) => `${m}——${t}`).join('；')],
    ['賣魚', `天星分號、灰窯早市的魚販收魚，沼鱔藥鋪收、銀梭渡陰關收得貴。每家每天最多收你 ${FISH.CAP} 兩的魚。魚販每幾天掛一張「要幾尾什麼魚」的單，找他交`],
    ['下鍋', '魚＋蔥或薑煮魚湯（老窯客棧教）；河魚、肥鯉也能直接烤。生魚生吃會鬧肚子'],
    ['熟練', '25 看得出大魚的魚影、拉竿時知道魚下一步；50 小魚三成一竿兩尾、線多撐一格；75 釣得起赤鱗']])]);
  return p;
}; }
