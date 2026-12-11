'use strict';
/* 第 38 批 8E 北山與崑崙的宅子：鎮北城（大宅，城牆往西推出去一坊，map_zhenbei.js ZB_EXT）、寒淵蔓聯村、單狐、三危石屋坪（小屋）。
 * 用 8A 的介面（docs/specs/batch38/api_8A.md）：homeAdd 四處、HOME_STYLE 四種、homeFurn 八樣當地家具；畫也在這支。
 * 物件 6920–6927、地面 420–421。數字在 HM_BS。
 * 冰窖箱：現成的腐壞只有「湯三日會壞」（背包裡的 rx，jianwen.js soupSpoil）。放進冰窖箱的湯記著 rx 與放進去的時刻，
 *   拿出來時在箱裡的時間只算 HM_BS.ice（一半），rx 往後挪；別的東西照現成的容器。 */
const HM_BS = { ice: 0.5, sites: ['zb', 'hyn', 'dh', 'sw'] };

Object.assign(O, { HM_ZB_KANG: 6920, HM_ZB_FUR: 6921, HM_HYN_LAMP: 6922, HM_HYN_ICE: 6923, HM_DH_RACK: 6924, HM_DH_SLED: 6925, HM_SW_TEA: 6926, HM_SW_BIRD: 6927 });
Object.assign(G, { HM_ZB_FELT: 420, HM_ZB_FUR: 421 });
GC[G.HM_ZB_FELT] = '#7a5236'; GC[G.HM_ZB_FUR] = '#9a7a56';
ODEF[O.HM_ZB_FUR] = { n: '獸皮地毯', b: false, s: false, l: 0, t: '' };   // 只給佈置那一排的圖示用；擺上去是地面

/* ---------- 牆與地：從街上一眼看得出是哪裡的房子（跟那張圖現成的屋子同一色系） ---------- */
Object.assign(HOME_STYLE, {
  zb: { wall: { top: '#34363e', top2: '#4a4c56', top3: '#22242a', face: '#50525c', face2: '#383a42' }, floor: G.HM_ZB_FELT, yard: G.PATH },   // 鎮北城：厚石牆、氈毯地、院子夯土
  hyn: { wall: { top: '#e2d6ba', top2: '#f2ead6', top3: '#b8aa88', face: '#c4e0ec', face2: '#98c0d2' }, floor: G.HYN_FLOOR },   // 寒淵：冰磚牆、鯨骨牆頂、獸皮地
  dh: { wall: { top: '#5a3e2a', top2: '#7a563a', top3: '#3e2a1c', face: '#946a44', face2: '#6e4c30' }, floor: G.WOOD },   // 單狐：圓木牆、木地板
  sw: { wall: { top: '#8e8c96', top2: '#aaa8b2', top3: '#6e6c78', face: '#c6c4cc', face2: '#a2a0aa' }, floor: G.STONE }   // 三危：灰白山石、石板地
});

/* ---------- 宅地 ---------- */
homeAdd({ id: 'zb', map: 'zhenbei', town: 'zhenbei', fac: 'xuanwu', place: '鎮北城', tier: 'big', x: 15, y: 40, style: 'zb', local: ['zb_kang', 'zb_fur'],
  fields: [[2, 9], [3, 9], [2, 10], [3, 10]] });   // 院子西半 2×2，院門 (7,11) 到屋門 (7,7) 那一條空著
homeAdd({ id: 'hyn', map: 'hanyuan', fac: 'beihai', place: '寒淵・蔓聯村', tier: 'small', x: 51, y: 48, style: 'hyn', local: ['hyn_lamp', 'hyn_ice'] });   // 凍土屋東邊、往祭壇那條路的東側；離岸十幾格，潮水淹不到
homeAdd({ id: 'dh', map: 'danhu', fac: 'xuanwu', place: '單狐', tier: 'small', x: 57, y: 52, style: 'dh', local: ['dh_rack', 'dh_sled'], sign: [62, 58] });   // 南北大路東側、玄武哨的南邊；門口接回大路
homeAdd({ id: 'sw', map: 'sanwei', fac: 'crow', place: '三危・石屋坪', tier: 'small', x: 55, y: 48, style: 'sw', local: ['sw_tea', 'sw_bird'], sign: [54, 53] });   // 雪茶寮對面、往雪茶坡的路北邊

// 採集點在各圖 build 的最後擺（placeNodes），宅子在 build 之後才蓋：先把這四處的外框標成宅子的地界，採集點才不會長進屋裡；
// 單狐門前補一段路接回南北大路（56 那一欄），也要在擺採集點之前
{ const PN0 = placeNodes; placeNodes = function (from) {
  const id = ksMapNow();
  for (const s of HOME_SITES) if (s.map === id && HM_BS.sites.includes(s.id)) { const T = HOME_TIER[s.tier]; for (let y = s.y; y < s.y + T.h; y++) for (let x = s.x; x < s.x + T.w; x++) ZN[K(x, y)] = BIDX[s.bid]; }
  if (id === 'danhu') {
    for (let x = 57; x <= 61; x++) for (const y of [58, 59]) { const k = K(x, y); OB[k] = 0; GR[k] = G.DH_PACK; ROAD[k] = 1; }
    OB[K(63, 59)] = O.DH_RACK; OVAR[K(63, 59)] = 1;   // 門口一副曬魚的橫桿
  }
  return PN0.apply(this, arguments);
}; }

/* ---------- 當地家具 ---------- */
homeFurn({ id: 'zb_kang', n: '火炕', o: O.HM_ZB_KANG, size: [2, 1], price: 160, comfort: 7, cat: 'bed', local: true, sleep: 1, warm: 4, light: 1.5,
  t: '磚砌的炕，底下燒著柴：睡在上頭不會凍醒，身邊三格更暖和' });
homeFurn({ id: 'zb_fur', n: '獸皮地毯', o: O.HM_ZB_FUR, size: [2, 1], rot: true, price: 110, comfort: 9, cat: 'floor', floor: G.HM_ZB_FUR, where: 'any', local: true,
  t: '雪原上打的整張熊皮，毛厚得陷腳，鋪在地上' });
homeFurn({ id: 'hyn_lamp', n: '鯨油燈', o: O.HM_HYN_LAMP, price: 60, comfort: 3, cat: 'light', light: 5.5, local: true, t: '鯨骨架上一盞鯨脂燈，比油燈亮得多' });
homeFurn({ id: 'hyn_ice', n: '冰窖箱', o: O.HM_HYN_ICE, price: 140, comfort: 2, cat: 'box', cont: 1, local: true, t: '冰磚砌的箱子：放進去的湯壞得慢一半' });
homeFurn({ id: 'dh_rack', n: '皮草掛架', o: O.HM_DH_RACK, price: 80, comfort: 4, cat: 'show', show: 2, showKind: 'armor', local: true, t: '單狐皮貨鋪的掛架：掛兩件皮襖、皮帽' });
homeFurn({ id: 'dh_sled', n: '雪橇擺件', o: O.HM_DH_SLED, size: [2, 1], price: 70, comfort: 6, cat: 'decor', local: true, t: '跑過冰湖的舊狗拉橇，擦得發亮' });
homeFurn({ id: 'sw_tea', n: '茶席', o: O.HM_SW_TEA, size: [2, 1], price: 150, comfort: 6, cat: 'seat', craft: 'peng', station: 'inn', local: true,
  t: '蒲席上一張矮几、一把粗陶壺：在家泡雪茶（烹食，不收錢），也能坐著歇',
  use(x, y, k) { UI.choice('茶席', '蒲席上一張矮几，粗陶壺、兩只茶盞。', [['泡茶（烹食，自家的不收錢）', () => craftObj(x, y, OB[k])], ['坐下歇著（1 小時）', () => rest(1)], ['離開']]); },
  hint() { return { how: '撞上去', act: '泡茶或坐下歇著', t: '', st: '', off: false }; } });
homeFurn({ id: 'sw_bird', n: '青鳥架', o: O.HM_SW_BIRD, price: 120, comfort: 8, cat: 'decor', local: true, t: '鴉衛送的棲架，停著一隻馴熟的小青鳥' });

/* ---------- 冰窖箱：湯在箱裡壞得慢 ---------- */
const hmBsIce = (k) => { const a = HM_AT.get(k), D = a && homeFurnDef(a); return !!D && D.id === 'hyn_ice'; };
// 拿出來那一刻的 rx：原本 rx×1440 那一刻壞；在箱裡的時間只算 HM_BS.ice
const hmBsIceRx = (it) => Math.floor((S.t + it.rx * 1440 - it.t0 - (S.t - it.t0) * HM_BS.ice) / 1440);
{ const p0 = putInto; putInto = function (k, idx) {
  const it = P.inv[idx]; if (!it || !it.rx || !hmBsIce(k)) return p0(k, idx);
  S.cont[k].items.push({ id: it.id, n: 1, rx: it.rx, t0: S.t }); removeItem(idx, 1); UI.refresh();
}; }
{ const t0 = takeFrom; takeFrom = function (k, i, go) {
  const c = S.cont[k], it = c && c.items[i]; if (!it || !it.t0 || !it.rx) return t0(k, i, go);
  c.items.splice(i, 1); addItem(it.id, it.n, 0, it.q, it.lk, { rx: hmBsIceRx(it) });
  log(`你拿走了${itemName(it)}${it.n > 1 ? ' ×' + it.n : ''}。`); endTurn(); return false;
}; }

/* ---------- 地面：鎮北的氈毯地、獸皮地毯 ---------- */
function hmBsFelt(g, px, py, tx, ty) {   // 暖褐的氈，一塊一塊拼，邊上一道紅藍的織邊
  R(g, '#7a5236', px, py, 16, 16);
  for (let i = 0; i < 10; i++) R(g, h2(tx * 16 + i, ty, 4201) < .5 ? '#6a4630' : '#8a6040', px + (h2(tx, ty * 16 + i, 4202) * 15 | 0), py + (h2(tx + i, ty, 4203) * 15 | 0), 2, 1);
  if (ty % 2 === 0) { R(g, '#5a3a26', px, py, 16, 1); R(g, '#9a3a2e', px, py + 2, 16, 1); for (let x = 0; x < 16; x += 4) R(g, '#3a5a7a', px + x + (tx % 2) * 2, py + 2, 2, 1); }
  if (tx % 3 === 0) R(g, '#62402a', px, py, 1, 16);
}
function hmBsFur(g, px, py, tx, ty, nb) {   // 熊皮：底色帶毛流，四邊參差的毛邊
  R(g, '#7a5a3e', px, py, 16, 16);
  for (let i = 0; i < 26; i++) { const x = h2(tx * 31 + i, ty, 4211) * 15 | 0, y = h2(tx, ty * 31 + i, 4212) * 14 | 0; R(g, i % 3 ? '#9a7a56' : '#5e4430', px + x, py + y, 1, 2); }
  R(g, 'rgba(255,236,200,.12)', px + 3, py + 4, 10, 6);
  const edge = (x, y, w, h) => { R(g, '#4a3424', px + x, py + y, w, h); };
  if (nb[0] !== G.HM_ZB_FUR) { edge(0, 0, 16, 1); for (let x = 0; x < 16; x += 3) R(g, '#4a3424', px + x, py + 1, 1, 1 + (h2(tx, x, 4213) * 2 | 0)); }
  if (nb[2] !== G.HM_ZB_FUR) { edge(0, 15, 16, 1); for (let x = 1; x < 16; x += 3) R(g, '#4a3424', px + x, py + 13, 1, 2); }
  if (nb[3] !== G.HM_ZB_FUR) { edge(0, 0, 1, 16); R(g, '#5e4430', px + 1, py + 6, 2, 4); }
  if (nb[1] !== G.HM_ZB_FUR) { edge(15, 0, 1, 16); R(g, '#5e4430', px + 13, py + 6, 2, 4); }
}
{ const dg0 = drawGround; drawGround = function (g, t, px, py, tx, ty, nb) {
  if (t === G.HM_ZB_FELT) return hmBsFelt(g, px, py, tx, ty);
  if (t === G.HM_ZB_FUR) return hmBsFur(g, px, py, tx, ty, nb);
  return dg0(g, t, px, py, tx, ty, nb);
}; }

/* ---------- 畫：當地家具（16×16 一格；寬的從左下那格往右、往上畫） ---------- */
function hmBsSprites() {
  const sh = (g, x, y, w) => { R(g, 'rgba(20,16,30,.2)', x + 1, y - 1, w - 2, 1); R(g, 'rgba(20,16,30,.26)', x, y, w, 2); };
  const WD = ['#3d2a3a', '#6e4a33', '#8a6145', '#a87a52', '#c99a68'], BONE = ['#b8aa88', '#e2d6ba', '#f6f0e0'];
  // 火炕（鎮北城）：灰磚砌的炕台，上面鋪紅褐的氈、一個枕、一床疊好的被；正面炕洞透火光
  defObj(O.HM_ZB_KANG, 32, 22, 1, 2, (g, v, f) => {
    sh(g, 1, 21, 30); R(g, OUT, 0, 3, 32, 18);
    for (let y = 11; y < 20; y++) for (let x = 1; x < 31; x++) R(g, y % 3 === 1 || (x + ((y / 3 | 0) % 2) * 3) % 6 === 0 ? '#4a4048' : y < 13 ? '#8a8088' : '#6e6670', x, y, 1, 1);
    R(g, '#8a5232', 1, 4, 30, 7); R(g, '#a86a42', 1, 4, 30, 1); R(g, '#9a3a2e', 1, 9, 30, 1); for (let x = 3; x < 30; x += 4) R(g, '#3a5a7a', x, 9, 2, 1);
    R(g, OUT, 2, 4, 8, 5); R(g, '#d8ccb0', 3, 5, 6, 3); R(g, '#f0e8d4', 3, 5, 4, 1);
    R(g, OUT, 21, 4, 10, 6); R(g, '#4a5a7a', 22, 5, 8, 4); R(g, '#6a7a9a', 22, 5, 8, 1); R(g, '#3a4a66', 22, 7, 8, 1);
    R(g, OUT, 13, 14, 6, 7); R(g, '#2a1810', 14, 15, 4, 6); R(g, f ? '#e8672e' : '#c8402a', 14, 17, 4, 4); R(g, '#f6b23c', 15 + f, 19, 2, 2);
  });
  OBJSPR[O.HM_ZB_KANG].ox = 0;
  // 獸皮地毯（圖示）：攤開的一整張熊皮，頭朝左
  defObj(O.HM_ZB_FUR, 32, 16, 1, 1, (g) => {
    R(g, OUT, 3, 2, 26, 12); R(g, OUT, 0, 5, 4, 6); R(g, OUT, 28, 4, 4, 8);
    R(g, '#7a5a3e', 4, 3, 24, 10); R(g, '#9a7a56', 6, 4, 20, 4); R(g, '#5e4430', 6, 10, 20, 2);
    for (const [x, y] of [[4, 1], [4, 13], [24, 1], [24, 13]]) { R(g, OUT, x, y, 4, 2); R(g, '#6a4c34', x + 1, y, 2, 2); }
    R(g, '#6a4c34', 1, 6, 3, 4); R(g, '#1a1418', 1, 7, 1, 1); R(g, '#e8e0d0', 1, 9, 1, 1); R(g, '#6a4c34', 29, 6, 2, 4);
  });
  OBJSPR[O.HM_ZB_FUR].ox = 0;
  // 鯨油燈（寒淵）：一根彎鯨骨當燈架，頂上石碗盛鯨脂，火苗大
  defObj(O.HM_HYN_LAMP, 16, 26, 1, 2, (g, v, f) => {
    sh(g, 3, 25, 10); R(g, OUT, 3, 22, 10, 3); R(g, BONE[0], 4, 23, 8, 1);
    for (let y = 9; y < 23; y++) { const x = 7 + Math.round(Math.sin((y - 9) / 13 * Math.PI) * 2); R(g, OUT, x - 1, y, 4, 1); R(g, BONE[1], x, y, 2, 1); R(g, BONE[2], x, y, 1, 1); }
    R(g, OUT, 3, 7, 10, 4); R(g, '#6a6c78', 4, 8, 8, 2); R(g, '#8a8c98', 4, 8, 8, 1); R(g, '#e8d8a0', 5, 8, 6, 1);
    R(g, '#e8672e', 6, 2 + f, 4, 6 - f); R(g, '#f6b23c', 7, 3 + f, 2, 5 - f); R(g, '#fff6d0', 7, 5, 2, 2); R(g, '#e8672e', f ? 9 : 6, 1 + f, 1, 2);
  });
  // 冰窖箱（寒淵）：冰磚砌的箱子，青白透亮，鯨骨的扣
  defObj(O.HM_HYN_ICE, 16, 16, 1, 1, (g) => {
    sh(g, 1, 14, 14); R(g, OUT, 1, 2, 14, 13); R(g, '#a8cadb', 2, 3, 12, 11); R(g, '#c4e0ec', 2, 3, 12, 4); R(g, '#eef8fc', 2, 3, 12, 1);
    for (const [x, y, w] of [[2, 7, 12], [2, 10, 12]]) R(g, '#7aa4ba', x, y, w, 1); for (const x of [7, 5, 10]) R(g, '#7aa4ba', x, x === 7 ? 3 : 8, 1, x === 7 ? 4 : 2);
    R(g, '#ffffff', 3, 4, 2, 1); R(g, '#ffffff', 11, 8, 1, 2); R(g, OUT, 6, 6, 4, 4); R(g, BONE[1], 7, 7, 2, 2);
  });
  // 皮草掛架（單狐）：兩根原木柱、一根橫桿、三個木鉤；空架子（擺東西上去由 8B 的 show 接）
  defObj(O.HM_DH_RACK, 16, 26, 1, 1, (g) => {
    sh(g, 1, 25, 14); for (const x of [1, 12]) { R(g, OUT, x, 5, 3, 20); R(g, WD[2], x + 1, 6, 1, 18); R(g, WD[3], x + 1, 6, 1, 2); }
    R(g, OUT, 0, 4, 16, 3); R(g, WD[2], 1, 5, 14, 1); R(g, WD[4], 1, 5, 14, 1);
    for (const x of [4, 8, 11]) { R(g, OUT, x - 1, 7, 2, 3); R(g, WD[1], x - 1, 7, 1, 2); }
    R(g, OUT, 0, 23, 6, 2); R(g, OUT, 10, 23, 6, 2);
  });
  // 雪橇擺件（單狐）：木條拼的橇身、前頭翹起的滑板，綁著一捆繩
  defObj(O.HM_DH_SLED, 32, 16, 1, 1, (g) => {
    sh(g, 1, 15, 30); R(g, OUT, 1, 12, 28, 3); R(g, '#5a3e2a', 2, 13, 26, 1);
    for (let i = 0; i < 4; i++) { R(g, OUT, 28 + i, 13 - i * 2, 2, 3); R(g, '#7a563a', 28 + i, 13 - i * 2, 1, 2); }
    R(g, OUT, 2, 6, 25, 7); for (let x = 3; x < 26; x += 4) { R(g, WD[3], x, 7, 3, 5); R(g, WD[4], x, 7, 3, 1); R(g, WD[1], x + 3, 7, 1, 5); }
    for (const x of [4, 22]) { R(g, OUT, x, 9, 2, 4); R(g, WD[1], x, 10, 1, 2); }
    R(g, OUT, 10, 3, 9, 5); R(g, '#c8b890', 11, 4, 7, 3); R(g, '#a89870', 11, 5, 7, 1); R(g, '#a89870', 14, 4, 1, 3);
  });
  OBJSPR[O.HM_DH_SLED].ox = 0;
  // 茶席（三危）：一張蒲席、一張矮几，粗陶壺、兩只茶盞
  defObj(O.HM_SW_TEA, 32, 18, 1, 1, (g) => {
    R(g, OUT, 0, 4, 32, 13); R(g, '#c8b078', 1, 5, 30, 11); for (let y = 6; y < 16; y += 2) R(g, '#b09860', 1, y, 30, 1); R(g, '#8a7448', 1, 15, 30, 1);
    sh(g, 9, 13, 14); R(g, OUT, 8, 3, 16, 9); R(g, '#5a3e2a', 9, 4, 14, 7); R(g, '#7a563a', 9, 4, 14, 1); R(g, OUT, 9, 11, 2, 3); R(g, OUT, 21, 11, 2, 3);
    R(g, OUT, 11, 0, 6, 6); R(g, '#4a3c34', 12, 1, 4, 4); R(g, '#6a5a4e', 12, 1, 2, 1); R(g, OUT, 16, 2, 3, 1); R(g, OUT, 13, 0, 2, 1);
    for (const x of [18, 21]) { R(g, OUT, x, 5, 3, 3); R(g, '#e8e4d8', x + 1, 6, 1, 1); R(g, '#8ab07a', x + 1, 5, 1, 1); }
  });
  OBJSPR[O.HM_SW_TEA].ox = 0;
  // 青鳥架（三危）：木柱上一根橫桿，停著一隻青鳥（三危的三青鳥那個色）
  defObj(O.HM_SW_BIRD, 16, 28, 1, 2, (g, v, f) => {
    sh(g, 3, 27, 10); R(g, OUT, 7, 12, 3, 15); R(g, '#3a3030', 8, 13, 1, 13); R(g, OUT, 4, 25, 9, 2);
    R(g, OUT, 1, 11, 15, 3); R(g, '#5a4a36', 2, 12, 13, 1);
    R(g, OUT, 3, 4, 9, 7); R(g, '#3ab0c8', 4, 5, 7, 5); R(g, '#8ae0ee', 5, 5, 3, 2);
    R(g, OUT, 9, 1 + f, 5, 5); R(g, '#3ab0c8', 10, 2 + f, 3, 3); R(g, '#1a1418', 11, 3 + f, 1, 1); R(g, '#e8c040', 13, 3 + f, 2, 1);
    for (let i = 0; i < 5; i++) R(g, '#2a8aa8', 1 + i, 9 + (i >> 1), 2, 1); R(g, '#5ac8d8', 0, 11, 3, 1);
    R(g, '#e8c040', 6, 11, 1, 1); R(g, '#e8c040', 8, 11, 1, 1);
  });
}
{ const b0 = buildObjSprites; buildObjSprites = function () { b0(); hmBsSprites(); }; }
