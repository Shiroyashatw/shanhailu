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
// 側身（朝左；24×21）：長頸、長臉往左下、桶身、四條細長腿、垂下來的尾巴。o 外框、a 暗、b 中、c 亮、m 鬃、w 白鼻樑
const MT_SIDE = [
  '.....oo.................',
  '....oboo................',
  '....obbmo...............',
  '...obbbbmo..............',
  '..obcbbbbmo.............',
  '.obcobbbbbmo............',
  'obwbbbbbbbbmoooooooo....',
  'obwbo.obbbbbbcccccbboo..',
  'oaao..obbbbbbbbbbbbbbmo.',
  '.oo...obbbbbbbbbbbbbbmmo',
  '.......obbbbbbbbbbbbbomo',
  '.......obbbbbbbbbbbbbomo',
  '.......oabbbbbbbbbbbaomo',
  '........oaaaaaaaaaaaoomo',
  '.........ooooooooooo.oMo',
  '.....................oo.'];
function mtSide(g, f, sack, C = MT_C) {
  const c = C.b, pal = { o: OUT, a: c[1], b: c[2], c: c[3], m: C.mane, M: C.mane2, w: C.blaze };
  R(g, 'rgba(20,16,30,.26)', 5, 19, 17, 2);
  // 腿：前腿 x9、x11，後腿 x16、x18；走路時一前一後交替抬起（遠的那兩條暗一點）
  for (const [x, up, far] of [[9, f, 0], [11, 1 - f, 1], [16, 1 - f, 1], [18, f, 0]]) {
    const len = 7 - up; R(g, OUT, x - 1, 13, 3, len + 1); R(g, far ? c[0] : c[1], x, 13, 1, len - 1); R(g, C.hoof, x, 12 + len, 1, 1);
  }
  MT_SIDE.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x] !== '.') R(g, pal[r[x]], x, y, 1, 1); });
  if (f) { R(g, C.mane, 23, 12, 1, 3); }   // 尾巴甩一下
  if (C.deco) C.deco(g, 0, f);   // 各種坐騎自己的角、耳、紋（art_tame.js）
  // 鞍：土黃鞍墊、深褐鞍、鐙（野的沒有）
  if (!C.bare) { R(g, OUT, 11, 5, 7, 5); R(g, C.cloth, 12, 6, 5, 3); R(g, C.cloth2, 12, 8, 5, 1); R(g, C.saddle, 12, 5, 5, 2); R(g, C.saddle2, 13, 5, 2, 1);
  R(g, OUT, 14, 10, 1, 2); R(g, '#8a8c96', 13, 12, 3, 1); }
  if (sack) mtSack(g, 9, 0);
}
// 背面（朝上；看得到臀、背、鬃與兩耳）
function mtUp(g, f, sack, C = MT_C) {
  const c = C.b;
  R(g, 'rgba(20,16,30,.26)', 5, 18, 12, 2);
  for (const [x, y, up] of [[7, 9, f], [14, 9, 1 - f], [7, 15, 1 - f], [14, 15, f]]) { R(g, OUT, x - 1, y, 3, 4 - up); R(g, c[0], x, y, 1, 3 - up); }
  R(g, OUT, 10 + f, 16, 3, 4); R(g, C.mane, 11 + f, 16, 1, 3);   // 尾巴
  R(g, OUT, 6, 5, 10, 12); R(g, OUT, 7, 17, 8, 1); R(g, c[2], 7, 6, 8, 11); R(g, c[3], 7, 6, 2, 10); R(g, c[1], 14, 6, 1, 11); R(g, c[1], 8, 16, 6, 1);
  R(g, c[1], 10, 14, 2, 2);   // 臀溝
  R(g, OUT, 8, 1, 6, 7); R(g, c[2], 9, 2, 4, 5); R(g, c[3], 9, 2, 1, 4);   // 頸、頭頂
  R(g, OUT, 8, 0, 2, 2); R(g, OUT, 12, 0, 2, 2); R(g, c[1], 8, 0, 1, 1); R(g, c[1], 13, 0, 1, 1);   // 兩耳
  R(g, C.mane, 10, 1, 2, 8);
  if (C.deco) C.deco(g, 2, f);
  if (!C.bare) { R(g, OUT, 7, 8, 8, 6); R(g, C.cloth, 8, 9, 6, 4); R(g, C.saddle, 9, 9, 4, 3); R(g, C.saddle2, 9, 9, 2, 1); }
  if (sack) mtSack(g, 3, 6);
}
// 正面（朝下；頭在下、看得到白鼻樑與兩眼，尾巴在上）
function mtDown(g, f, sack, C = MT_C) {
  const c = C.b;
  R(g, 'rgba(20,16,30,.26)', 5, 18, 12, 2);
  R(g, OUT, 10 + f, 0, 3, 4); R(g, C.mane, 11 + f, 0, 1, 3);   // 尾巴
  for (const [x, y, up] of [[7, 3, f], [14, 3, 1 - f]]) { R(g, OUT, x - 1, y, 3, 3 - up); R(g, c[0], x, y, 1, 2 - up); }   // 後腿露在兩邊
  R(g, OUT, 6, 2, 10, 12); R(g, c[2], 7, 3, 8, 10); R(g, c[3], 7, 3, 2, 9); R(g, c[1], 14, 3, 1, 10);
  for (const [x, up] of [[7, f], [14, 1 - f]]) { R(g, OUT, x - 1, 12, 3, 7 - up); R(g, c[1], x, 12, 1, 5 - up); R(g, C.hoof, x, 17 - up, 1, 1); }   // 前腿
  R(g, OUT, 8, 10, 6, 9); R(g, c[2], 9, 11, 4, 7); R(g, c[3], 9, 11, 1, 6); R(g, c[1], 9, 17, 4, 1);   // 頸與頭
  R(g, C.blaze, 10, 12, 2, 5); R(g, OUT, 9, 13, 1, 1); R(g, OUT, 12, 13, 1, 1); R(g, OUT, 10, 17, 1, 1); R(g, OUT, 11, 17, 1, 1);   // 白鼻樑、眼、鼻孔
  R(g, OUT, 8, 9, 2, 2); R(g, OUT, 12, 9, 2, 2); R(g, c[1], 8, 9, 1, 1); R(g, c[1], 13, 9, 1, 1);   // 耳
  R(g, C.mane, 10, 7, 2, 4);
  if (C.deco) C.deco(g, 3, f);
  if (!C.bare) { R(g, OUT, 7, 4, 8, 6); R(g, C.cloth, 8, 5, 6, 4); R(g, C.saddle, 9, 5, 4, 3); R(g, C.saddle2, 9, 5, 2, 1); }
  if (sack) mtSack(g, 3, 2);
}
// 馬的圖：MT_SPR[d][sack][f]，d：0 朝左、1 朝右、2 朝上、3 朝下；24×21，畫在格子左上 (−4, −5)
const MT_SPR = [], MT_SPRK = {};   // MT_SPRK[種類]：其他坐騎同樣排法的圖（art_tame.js）
function buildMountSprites() {
  MT_SPR.length = 0;
  for (let d = 0; d < 4; d++) { MT_SPR.push([]); for (let s = 0; s < 2; s++) { MT_SPR[d].push([]); for (let f = 0; f < 2; f++) {
    const [c, g] = mkc(24, 21);
    if (d === 1) { g.translate(24, 0); g.scale(-1, 1); } else if (d > 1) g.translate(1, 1);
    (d < 2 ? mtSide : d === 2 ? mtUp : mtDown)(g, f, s);
    if (SEASON === 3 && !s) snowCap(c, 950 + d);   // 雪天馬背一層雪
    MT_SPR[d][s].push(c);
  } } }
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
    const [hc, hg] = mkc(24, 21); mtSide(hg, f, 0); g.drawImage(hc, 5, 4);   // 一匹馬，頭伸到食槽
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
  const fr = moving ? ((now - mv.t0) / mv.dur < .5 ? 0 : 1) : 0, bob = moving ? fr : ((now / 700) | 0) % 2;
  const SP = MT_SPRK[S.mount.k] || MT_SPR, im = SP[d] && SP[d][mountSack() ? 1 : 0][fr]; if (!im) return;
  if (P.shadow > 0) vg.globalAlpha = .55;
  vg.drawImage(im, sx - 4, sy - 5 - bob);
  const spr = charSprite(plook(), d === 2), rx = d === 0 ? sx + 2 : d === 1 ? sx - 2 : sx, ry = sy - 10 - bob - (d === 3 ? 3 : d === 2 ? 1 : 0);
  vg.save(); if (d === 0) { vg.translate(rx + 16, ry); vg.scale(-1, 1); } else vg.translate(rx, ry);
  vg.drawImage(spr, 0, 0, 16, 12, 0, 0, 16, 12); const tp = charTop(plook(), d === 2); if (tp) vg.drawImage(tp, 0, -tp.h);   // 斗笠、盔纓這些高過一格的（art_char.js）
  if (d < 2) { R(vg, OUT, 9, 11, 3, 5); R(vg, plook().pants || '#4a4458', 10, 11, 1, 4); }   // 垂在馬側的腿
  vg.restore(); vg.globalAlpha = 1;
}
{ const de0 = drawEnt; drawEnt = function (e, p, now) { if (e === P && typeof mountRiding === 'function' && mountRiding()) return drawRider(p, now); return de0(e, p, now); }; }
