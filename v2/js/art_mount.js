'use strict';
/* V2-MB 馬與驛站的畫：馬（俯視，棗紅身、深色鬃尾；左右看得到側身與四條腿、上下看得到背與頭；兩格步伐；空鞍、馱一只袋子；雪天馬背一層雪）、
 * 騎著的樣子（人畫在馬背上只露上半身，整體上下起伏；包 drawEnt 的玩家那一段）、馬廄（三格寬的草棚：四根木柱、一圈草簷的邊，不畫屋頂，看得到裡面的馬與草料）、
 * 驛旗（高竿、土黃底黑「驛」字），頭上按鈕的馬頭小圖。畫法照 art.js（俯視、16×16、左上受光、外框 OUT）；色調照 art_road.js（官道黃土、乘黃車土黃）。
 * 物件編號 950–969（V2-MB）。規則在 mount.js。 */
Object.assign(O, { MT_HORSE: 950, MT_STABLE: 951, MT_FLAG: 952 });
(function () {
  const d = (id, n, b, t) => { ODEF[id] = { n, b: !!b, s: false, l: 0, t: t || '' }; };
  d(O.MT_HORSE, '馬', 1);
  d(O.MT_STABLE, '馬廄', 1, '三格寬的草棚，四根木柱撐著一圈草簷。驛站的馬在裡頭嚼草料，地上的稻草被蹄子踩得稀爛。');
  d(O.MT_FLAG, '驛旗', 1, '高竿上一面土黃的旗，墨寫一個「驛」字。遠遠看見它，就知道這裡有車有馬。');
})();
const MT_C = { b: ['#5a2c18', '#7e3e22', '#9c5230', '#b8683e'], mane: '#2a1a12', mane2: '#45291a', hoof: '#26201c', blaze: '#e8dcc4', saddle: '#4a2a18', saddle2: '#6a3e22', cloth: '#c8a050', cloth2: '#9a7a30' };
// 袋子橫搭在馬背上（有 V2-MA 的畫袋函式就用它，沒有就畫一個土黃的長條）
function mtSack(g, x, y) {
  if (typeof sackSprite === 'function') { try { const c = sackSprite('carry', 0); if (c) { g.drawImage(c, x, y); return; } } catch (e) { /* 對方的畫壞了就用自己的 */ } }
  R(g, OUT, x, y + 1, 15, 7); R(g, '#b8a070', x + 1, y + 2, 13, 5); R(g, '#d0b888', x + 1, y + 2, 12, 1); R(g, '#8a7454', x + 1, y + 6, 13, 1);
  R(g, '#5a4030', x + 4, y + 1, 1, 7); R(g, '#5a4030', x + 10, y + 1, 1, 7);
}
/* ---------- 側身（24×21）：格子先朝右畫（cbQuad 那一套字母與外框，art_beast2.js），出圖時翻成朝左 ----------
 * C：b 四階毛色、mane、mane2、blaze、bare 不上鞍；身形 C.sk 'eq' 馬身（預設）、'ox' 牛身、'cat' 虎身、'fox' 狐身；
 * 馬身另有 leg 腿長（預設 7）、ear 耳（1 短 2 中 3 長）、wild 亂鬃；C.pal 自己的字母、C.deco(G, 哪一面, 姿勢, 頭偏多少) 蓋上去的紋與角。 */
// 姿勢：腿 [近後, 遠後, 近前, 遠前] 各 [蹄偏幾格, 抬幾格]；by 身子、hx hy 頭、t 尾巴（0 垂 1 擺 2 往後飄）
const MT_POSE = {
  s0: { l: [[0, 0], [0, 0], [0, 0], [0, 0]], t: 0 }, s1: { l: [[0, 0], [0, 0], [0, 0], [0, 0]], t: 1 },
  w0: { l: [[-2, 0], [2, 0], [2, 0], [-2, 0]], t: 0 }, w1: { l: [[1, 2], [0, 0], [0, 0], [1, 2]], t: 0, hy: 1 },
  w2: { l: [[2, 0], [-2, 0], [-2, 0], [2, 0]], t: 1 }, w3: { l: [[0, 0], [1, 2], [1, 2], [0, 0]], t: 1, hy: 1 },
  r0: { l: [[-4, 1], [-5, 2], [4, 2], [5, 1]], t: 2, by: -1, hx: 1 }, r1: { l: [[-1, 2], [1, 2], [2, 0], [0, 0]], t: 2, hy: 1 },
  r2: { l: [[4, 1], [3, 2], [-3, 2], [-4, 1]], t: 2, by: -1 }, r3: { l: [[0, 0], [-2, 0], [2, 3], [3, 3]], t: 2, hy: -1 },
  k0: { l: [[-5, 3], [-4, 3], [1, 0], [2, 0]], t: 2, hy: 3, hx: 0 }, k1: { l: [[1, 0], [0, 0], [4, 3], [5, 4]], t: 1, hy: -1, hx: -1 },   // 甩：尥蹶子、立起來
  c0: { l: [[-4, 1], [-5, 2], [4, 2], [5, 1]], t: 2, hy: 2, hx: 1 }, c1: { l: [[4, 1], [3, 2], [-3, 2], [-4, 1]], t: 2, by: -1, hy: 3, hx: 1 },   // 衝：低頭
  h0: { l: [[2, 0], [3, 0], [2, 0], [3, 0]], t: 0, hx: -1 }, h1: { l: [[2, 0], [3, 0], [2, 0], [3, 0]], t: 1, hx: -1, hy: 1 }   // 停：四蹄撐住、噴氣
};
const MT_SK = {   // 各種身形的零件：[列, x, y]
  eq: { body: [['.333....3333.', '3333333333332', '3222222222222', '2222222222222', '2221222222221', '11.11111.1111'], 4, 7], xs: [5, 7, 13, 15],
    neck: [['....33', '..3322', '.33222', '333222', '332222', '32222.'], 11, 3],
    mane: [[['...mm', '..mM.', '.mm..', 'mM...', 'mm...'], 11, 2], [['..mm.', '.m.mM', 'm.mm.', '.mM..', 'mm.m.', 'm.m..'], 10, 2]],
    head: [['3333..', '322333', '2e2332', '222223', '.12222', '...1kk'], 16, 2],
    tail: [[['..m', '.mm', 'mmM', 'mM.', 'mM.', 'mM.', 'mm.', '.m.'], 1, 8], [['..m', '.mm', 'mM.', 'mM.', 'mm.', '.mM', '..m'], 1, 8], [['..mm', 'mmmM', 'mMm.', '.m..'], 0, 7]] },
  ox: { body: [['....3333.....', '..33333333...', '333333333333.', '3222222222222', '2222222222222', '2222222222222', '2212222222212', '1111111111111'], 4, 5], xs: [5, 7, 13, 15],
    neck: [['.333', '3322', '3222', '2222', '222.'], 14, 6], mane: null,
    head: [['.333..', '332233', '22e223', '222222', '.1222w', '..1wwk'], 16, 6],
    tail: [[['.2', '2.', '2.', '1.', 'mm', 'mM', 'm.'], 2, 8], [['.2', '.2', '2.', '1.', 'mm', 'mM'], 2, 8], [['m.22', 'mm1.', 'm...'], 0, 7]] },
  cat: { body: [['..333...3333.', '3333333333333', '3222222222222', '2222222222222', '222.222222222', 'ww..wwwww2222'], 4, 8], xs: [5, 7, 13, 15],
    neck: [['.333', '3332', '3322', '322w', '22ww'], 14, 6], mane: null,
    head: [['.3..3.', '333333', '322222', '22e2e2', '2wwpww', '.wwww.', '..11..'], 16, 3],
    tail: [[['3']], [['3']], [['3']]] },
  fox: { body: [['...333..333..', '3333333333333', '3222222222222', '2222222222222', '221.222222ww2', '........wwww.'], 4, 8], xs: [5, 7, 13, 15],
    neck: [['..33', '.332', '3322', '322w', '2www'], 14, 6], mane: null,
    head: [['.1..1.', '.3..3.', '33333.', '322222', '2e2222', 'wwwwwk', '.www..'], 16, 2],
    tail: [[['...3', '..33', '.332', '3332', '322m', '22mm', 'mmm.', 'mm..'], 1, 8], [['...3', '.333', '3332', '322m', '2mmm', 'mmm.', '.m..'], 1, 8], [['..333', '33332', 'm3222', 'mmm2.'], 0, 7]] }
};
function mtSideG(C, pose) {
  const q = MT_POSE[pose], K = MT_SK[C.sk || 'eq'], G = cbNew(24, 21), n = C.leg || (C.sk ? 5 : 7), top = 20 - n, dn = 7 - n - (C.sk ? 2 : 0), by = (q.by || 0) + dn, hx = q.hx || 0, hy = by + (q.hy || 0);
  const buck = pose === 'k0' ? 2 : 0, put = ([r, x, y], dx, dy) => cbPut(G, r, x + dx, y + dy), thick = C.sk === 'ox' || C.sk === 'cat';
  const leg = (i, ch, ft) => { const x = K.xs[i], y = top + (q.by || 0) - (i < 2 ? buck : 0); cbLeg(G, x, y - 1, 21 - y, q.l[i][0], q.l[i][1], ch, ft, thick && ch !== '0' ? 2 : 1); if (!thick) { cbSet(G, x + (i < 2 ? 1 : -1), y, ch); cbSet(G, x, y, ch); } };
  leg(1, '0', '0'); leg(3, '0', '0');
  if (!C.tail) put(K.tail[q.t], 0, by - buck);
  if (C.under) C.under(G, 0, pose, by);
  if (buck) K.body[0].forEach((r, y) => { for (let x = 0; x < r.length; x++) cbSet(G, K.body[1] + x, K.body[2] + y + by - (x < 5 ? 2 : x < 9 ? 1 : 0), r[x]); }); else put(K.body, 0, by);
  const hoof = C.paw || 'k'; leg(0, '2', hoof); leg(2, '2', hoof);
  if (C.coat) C.coat(G, 0, pose, by);   // 身上的紋，壓在頭與鞍下面
  put(K.neck, hx > 0 ? 0 : hx, by + Math.min(1, hy - by)); put(K.head, hx, hy);
  if (K.mane) put(K.mane[C.wild ? 1 : 0], hx, hy);
  if (!C.sk) { const e = C.ear || 1; for (let i = 0; i < e; i++) { cbSet(G, 17 + hx, 1 + hy - i, '3'); if (i < 3) cbSet(G, 19 + hx, 1 + hy - i, '1'); } cbSet(G, 21 + hx, 4 + hy, 'w'); cbSet(G, 20 + hx, 3 + hy, 'w'); }
  if (C.deco) C.deco(G, 0, pose, hx, hy, by);
  if (!C.bare) {   // 鞍：土黃鞍墊、深褐皮鞍、肚帶、鐵鐙
    const y = 7 + by - (C.sk === 'ox' ? 1 : 0); cbPut(G, ['.sSSs.', 'dccccD', 'dccccD', 'DDDDDD'], 8, y); cbSet(G, 11, y + 4, 's'); cbSet(G, 11, y + 5, 's'); cbSet(G, 10, y + 5, 'i'); cbSet(G, 12, y + 5, 'i');
  }
  return G;
}
const mtLetters = (C) => Object.assign({ 0: C.b[0], 1: C.b[1], 2: C.b[2], 3: C.b[3], e: '#1a1420', k: C.hoof, m: C.mane, M: C.mane2 === C.mane ? cbRamp(C.mane)[3] : C.mane2, w: C.blaze,
  s: C.saddle, S: C.saddle2, c: C.cloth, d: C.cloth, D: C.cloth2, i: '#a8aab4' }, C.pal);
function mtSide(g, f, sack, C = MT_C, pose) {   // pose 沒給＝跑的兩格（跑馬場 bxHorse 只給 f）
  pose = pose || (f ? 'r2' : 'r0'); const G = mtSideG(C, pose), air = pose[0] === 'r' || pose[0] === 'c'; R(g, 'rgba(20,16,30,.26)', air ? 5 : 4, 19, air ? 14 : 16, 1); R(g, 'rgba(20,16,30,.26)', air ? 6 : 5, 20, air ? 12 : 14, 1);
  const c = cbPaint(G, mtLetters(C), OUT); g.save(); g.translate(24, 0); g.scale(-1, 1); g.drawImage(c, 0, 0); g.restore();
  if (pose === 'h1') { const y = C.sk ? 13 : 9; R(g, '#eef2f4', 1, y, 2, 1); R(g, '#eef2f4', 0, y + 1, 1, 1); R(g, '#c8d0d8', 1, y + 2, 1, 1); }   // 鼻子噴一口氣
  if (sack) mtSack(g, 9, 0);
}
/* ---------- 背面（朝上）、正面（朝下）：22 寬裡的一條，x 6–15；腿照走路換步 ---------- */
function mtFB(g, up, pose, sack, C) {
  const G = cbNew(22, 20), q = MT_POSE[pose], f = q.t, sk = C.sk || 'eq', wide = sk === 'ox' ? 1 : 0;
  const step = { w1: 1, w3: -1, r1: 1, r3: -1 }[pose] || 0, n0 = C.leg && C.leg < 7 ? 1 : 0;
  R(g, 'rgba(20,16,30,.26)', 5 - wide, 18, 12 + wide * 2, 2);
  const legs = (y, ch) => { for (const [x, u] of [[7 - wide, step > 0 ? 2 : 0], [13 + wide, step < 0 ? 2 : 0]]) for (let i = y; i < 19 - u; i++) { cbSet(G, x, i, i === 18 - u ? (C.paw || 'k') : ch); cbSet(G, x + 1, i, i === 18 - u ? (C.paw || 'k') : '1'); } };
  const row = (y, x0, x1) => { for (let x = x0; x <= x1; x++) cbSet(G, x, y, x < x0 + (x1 - x0) * .35 ? '3' : x > x1 - 2 ? '1' : '2'); };
  if (up) {
    legs(12, '2');
    for (let y = 0; y < 6; y++) row(y + n0, y < 3 ? 9 : 8, y < 3 ? 12 : 13);                     // 頭頂、脖子
    for (let y = 5; y < 15; y++) row(y + (y < 7 ? n0 : 0), (y === 5 || y === 14 ? 7 : 6) - wide, (y === 5 || y === 14 ? 14 : 15) + wide);
    for (let i = 0; i < (C.ear || 1); i++) { cbSet(G, 8 - (i > 0 ? 1 : 0), 1 + n0 - i, '3'); cbSet(G, 13 + (i > 0 ? 1 : 0), 1 + n0 - i, '1'); }
    if (sk === 'eq') for (let y = 0; y < 7; y++) { cbSet(G, 10, y + n0, 'm'); cbSet(G, 11, y + n0, 'M'); if (C.wild && y % 2) cbSet(G, y % 4 === 1 ? 9 : 12, y, 'm'); }
    cbSet(G, 10, 13, '1'); cbSet(G, 11, 13, '1');
    if (C.coat) C.coat(G, 2, pose, 0);
    if (!C.tail) for (let y = 10; y < 18; y++) { const x = 10 + (y > 12 && f ? 1 : 0); cbSet(G, x, y, sk === 'ox' && y < 15 ? '1' : sk === 'fox' ? (y > 14 ? 'm' : '3') : 'm'); if (sk !== 'ox' || y > 14) { cbSet(G, x + 1, y, sk === 'fox' ? (y > 14 ? 'm' : '2') : 'M'); if (sk === 'fox' && y > 11) cbSet(G, x - 1, y, y > 15 ? 'm' : '3'); } }
    if (C.deco) C.deco(G, 2, pose, 0, n0, 0);
    if (!C.bare) cbPut(G, ['dccccccd', 'dcsSSscD', 'dcsSSscD', 'dcssSscD', 'DDDDDDDD'], 7, 7);
  } else {
    for (let y = 1; y < 5; y++) row(y, y < 2 ? 8 : 7 - wide, y < 2 ? 13 : 14 + wide);
    for (let y = 5; y < 14; y++) row(y, 6 - wide, 15 + wide);
    legs(13, '2'); for (let x = 8; x < 14; x++) cbSet(G, x, 13, '1');
    if (C.coat) C.coat(G, 3, pose, 0);
    if (!C.bare) cbPut(G, ['dccccccd', 'dcsSSscD', 'dcssSscD', 'DDDDDDDD'], 7, 3);
    const hy = 6 + n0 + (pose === 's1' ? 0 : step ? 1 : 0), H = sk === 'cat' ? ['.3....2.', '33333332', '33222222', '3e2222e2', '2ww22ww2', '.wwppww.', '..wwww..'] : sk === 'fox' ? ['.1....1.', '.3....2.', '33333322', '33222222', '2e2222e2', '.ww22ww.', '..wwww..', '...kk...'] : sk === 'ox' ? ['.333332.', '33322222', '1e2222e1', '.322222.', '.32ww22.', '..wwww..', '..kwwk..', '...11...'] : ['..3mm2..', '.33mm22.', '.3ewwe2.', '.32ww22.', '..3ww2..', '..3ww2..', '..2ww2..', '..2222..', '..k22k..', '...11...'];
    const o = H.map((r) => r.replace(/[^.]/g, '0')); cbPut(G, o, 6, hy); cbPut(G, o, 8, hy); cbPut(G, H, 7, hy);   // 頭兩側墊一圈暗的，從胸口分出來
    if (sk === 'eq') for (let i = 0; i < (C.ear || 1) + 1; i++) { cbSet(G, 8 - (i > 1 ? 1 : 0), hy - i, '3'); cbSet(G, 13 + (i > 1 ? 1 : 0), hy - i, '1'); }
    if (C.deco) C.deco(G, 3, pose, 0, hy, 0);
  }
  g.drawImage(cbPaint(G, mtLetters(C), OUT), 0, 0);
  if (sack) mtSack(g, 3, up ? 6 : 2);
}
const mtUp = (g, f, sack, C = MT_C, pose) => mtFB(g, 1, pose || (f ? 'w2' : 'w0'), sack, C);
const mtDown = (g, f, sack, C = MT_C, pose) => mtFB(g, 0, pose || (f ? 'w2' : 'w0'), sack, C);
// 任一種、任一面、任一姿勢的一格（24×21，朝左為 0、朝右 1、朝上 2、朝下 3），用到才畫、畫過留著；換季清掉
const MT_FR = new Map();
function mtFrame(k, d, sack, pose, bare) {
  const key = k + d + (sack ? 's' : '') + (bare ? 'b' : '') + pose; let c = MT_FR.get(key); if (c) return c;
  let g; [c, g] = mkc(24, 21);
  if (d === 1) { g.translate(24, 0); g.scale(-1, 1); } else if (d > 1) g.translate(1, 1);
  (d < 2 ? mtSide : d === 2 ? mtUp : mtDown)(g, 0, sack, typeof zqPal === 'function' && ZQ_LOOK[k] ? zqPal(k, bare) : bare ? Object.assign({}, MT_C, { bare: 1 }) : MT_C, pose);
  if (SEASON === 3 && !sack) snowCap(c, 950 + d);   // 雪天背上一層雪
  MT_FR.set(key, c); return c;
}
// 站著的兩格：MT_SPR[d][sack][f]，d：0 朝左、1 朝右、2 朝上、3 朝下；24×21，畫在格子左上 (−4, −5)
const MT_SPR = [], MT_SPRK = {};   // MT_SPRK[種類]：其他坐騎同樣排法的圖（art_tame.js）
function buildMountSprites() {
  MT_SPR.length = 0; MT_FR.clear();
  for (let d = 0; d < 4; d++) MT_SPR.push([0, 1].map(s => ['s0', 's1'].map(q => mtFrame('horse', d, s, q))));
  // 地圖物件：牽著、拴著的馬（OVAR＝方向＋馱袋 ×4）
  OBJSPR[O.MT_HORSE] = { ox: -4, oy: -5, v: [0, 1, 2, 3, 4, 5, 6, 7].map(i => MT_SPR[i & 3][i >> 2]) };
  const shadow = (g, x, y, w) => { R(g, 'rgba(20,16,30,.2)', x + 1, y, w - 2, 1); R(g, 'rgba(20,16,30,.26)', x, y + 1, w, 1); };
  const wood = ['#3e2a1a', '#5a3c24', '#7a5434', '#9a6e44'], straw = ['#8a7040', '#a68c54', '#c8a858', '#e0c878'];
  // 馬廄（寬三格、高兩格，底下那排是佔的格）：稻草地、後面一道矮板牆與食槽、一圈草簷的邊（中間空著，不畫屋頂）、四根柱子、一匹馬在嚼草、一堆草料
  defObj(O.MT_STABLE, 48, 32, 1, 2, (g, v, f) => {
    shadow(g, 1, 29, 46);
    R(g, straw[0], 2, 5, 44, 25); for (let i = 0; i < 70; i++) R(g, i % 3 ? straw[1] : '#6e5a34', 3 + ((i * 13) % 41), 6 + ((i * 7) % 23), 2, 1);   // 地上的稻草
    R(g, OUT, 2, 4, 44, 6); R(g, wood[1], 3, 5, 42, 4); R(g, wood[2], 3, 5, 42, 1); for (let x = 9; x < 44; x += 7) R(g, wood[0], x, 5, 1, 4);   // 後面的矮板牆
    R(g, OUT, 3, 9, 7, 5); R(g, wood[0], 4, 10, 5, 3); R(g, straw[2], 4, 10, 5, 1);   // 食槽
    const [hc, hg] = mkc(24, 21); mtSide(hg, f, 0, MT_C, f ? 's1' : 's0'); g.drawImage(hc, 5, 4);   // 一匹馬，頭伸到食槽
    R(g, OUT, 31, 14, 13, 12); R(g, straw[2], 32, 15, 11, 10); R(g, straw[3], 32, 15, 11, 2); for (let x = 33; x < 43; x += 2) R(g, straw[0], x, 18 + (x % 3), 1, 4);   // 草料堆
    // 草簷的邊：一圈 3 像素寬的草，中間空著
    const eave = (x, y, w, h) => { R(g, OUT, x, y, w, h); R(g, straw[2], x + 1, y + 1, w - 2, h - 2); for (let i = x + 2; i < x + w - 1; i += 3) R(g, straw[0], i, y + 1, 1, h - 2); R(g, straw[3], x + 1, y + 1, w - 2, 1); };
    eave(0, 0, 48, 4); eave(0, 0, 4, 26); eave(44, 0, 4, 26); eave(0, 24, 48, 3);
    R(g, straw[1], 4, 3, 40, 1);
    for (const x of [1, 44]) { R(g, OUT, x, 26, 3, 5); R(g, wood[2], x + 1, 21, 1, 9); R(g, wood[3], x + 1, 21, 1, 2); }   // 前面兩根柱子（後面兩根藏在草簷角下）
    for (const x of [1, 44]) R(g, wood[1], x + 1, 1, 1, 2);
  });
  OBJSPR[O.MT_STABLE].ox = 0; OBJSPR[O.MT_STABLE].oy = -16;
  // 驛旗：石座上一根高竿，土黃底的旗、墨寫的「驛」，兩格飄動
  const YI = ['###.####', '#.#.#..#', '###.####', '#.#..##.', '###.####', '#....#..', '####.###', '..#..#..', '##...#..'];
  defObj(O.MT_FLAG, 18, 48, 1, 2, (g, v, f) => {
    shadow(g, 1, 45, 10);
    R(g, OUT, 1, 41, 9, 6); R(g, '#6a6c74', 2, 42, 7, 4); R(g, '#8a8c96', 2, 42, 7, 1);   // 石座
    R(g, OUT, 4, 2, 3, 41); R(g, wood[2], 5, 3, 1, 39); R(g, '#c9a040', 4, 0, 3, 3);   // 竿、竿頭
    for (let y = 3; y < 17; y++) { const w = 11 - (f ? (y > 11 ? 1 : 0) : (y < 6 ? 1 : 0)), dx = f && y > 9 ? 1 : 0; R(g, OUT, 7 + dx, y, w + 1, 1); R(g, y < 5 ? '#e0bc68' : MT_C.cloth, 7 + dx, y, w, 1); }
    R(g, MT_C.cloth2, 7, 16, 11 - f, 1);
    YI.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === '#') R(g, '#1e1814', 9 + i + (f && j > 6 ? 1 : 0), 5 + j, 1, 1); });
  });
  OBJSPR[O.MT_FLAG].ox = -1;
  if (SEASON === 3) for (const id of [O.MT_STABLE, O.MT_FLAG]) for (const fs of OBJSPR[id].v) for (const c of fs) snowCap(c, id);
}
{ const br0 = buildRoadSprites; buildRoadSprites = function () { br0(); buildMountSprites(); }; }
for (const [id, c] of [[O.MT_HORSE, '#b8683e'], [O.MT_STABLE, '#c8a858'], [O.MT_FLAG, '#ffd040']]) ODEF[id].mini = c;
// 頭上按鈕、說明頁用的馬頭小圖（16×16；panel_bar.js icoURL 先查 ICOURL）
{ const [c, g] = mkc(16, 16), b = MT_C.b;
  R(g, OUT, 4, 1, 8, 14); R(g, OUT, 2, 6, 4, 8); R(g, b[2], 5, 2, 6, 12); R(g, b[2], 3, 7, 3, 6); R(g, b[3], 5, 2, 2, 8); R(g, b[1], 3, 11, 3, 2);
  R(g, MT_C.mane, 10, 1, 2, 13); R(g, MT_C.mane2, 9, 0, 2, 3); R(g, OUT, 6, 0, 2, 2); R(g, b[1], 6, 0, 1, 1);
  R(g, MT_C.blaze, 4, 8, 2, 3); R(g, OUT, 6, 6, 1, 1); R(g, OUT, 2, 12, 1, 1);
  ICOURL.set('mt_horse', c.toDataURL()); }
// 騎著：先畫馬（照朝向、走路時換步、整體上下起伏），再把人的上半身畫在鞍上（側身時垂一條腿）
const mtDir = () => { const f = P.face || [P.fx || 1, 0]; return f[1] < 0 ? 2 : f[1] > 0 ? 3 : f[0] > 0 ? 1 : 0; };
function drawRider(p, now) {
  const sx = Math.round(p[0] * 16 - camx), sy = Math.round(p[1] * 16 - camy), d = mtDir(), mv = ANIM.get(P.id), moving = mv && mv.type === 'move';
  const fr = moving ? ((now - mv.t0) / mv.dur < .5 ? 0 : 1) + (((P.x + P.y) & 1) << 1) : ((now / 700) | 0) % 2, bob = moving ? fr & 1 : 0;   // 走兩格地跨完一輪四步
  const im = mtFrame(S.mount.k || 'horse', d, mountSack() ? 1 : 0, (moving ? 'w' : 's') + fr);
  if (P.shadow > 0) vg.globalAlpha = .55;
  vg.drawImage(im, sx - 4, sy - 5 - bob);
  const spr = charSprite(plook(), d === 2), rx = d === 0 ? sx + 2 : d === 1 ? sx - 2 : sx, ry = sy - 10 - bob - (d === 3 ? 3 : d === 2 ? 1 : 0);
  vg.save(); if (d === 0) { vg.translate(rx + 16, ry); vg.scale(-1, 1); } else vg.translate(rx, ry);
  vg.drawImage(spr, 0, 0, 16, 12, 0, 0, 16, 12); const tp = charTop(plook(), d === 2); if (tp) vg.drawImage(tp, 0, -tp.h);   // 斗笠、盔纓這些高過一格的（art_char.js）
  if (d < 2) { R(vg, OUT, 9, 11, 3, 5); R(vg, plook().pants || '#4a4458', 10, 11, 1, 4); }   // 垂在馬側的腿
  vg.restore(); vg.globalAlpha = 1;
}
{ const de0 = drawEnt; drawEnt = function (e, p, now) { if (e === P && typeof mountRiding === 'function' && mountRiding()) return drawRider(p, now); return de0(e, p, now); }; }
