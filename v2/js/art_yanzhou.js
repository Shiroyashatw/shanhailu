'use strict';
/* V2-SA 南山・炎州與祝融山的畫：地（積灰、黑石、焦土、熔岩、礦坑的赤土銅綠、鎮上的黑石板、祝壇的黑石階、熔岩殼；四季幾乎不變），
 * 牆（WALL_S 在這張圖換成黑石砌的厚牆），物件（焦枯木、紅葉灌木、黑石、熔岩、斷橋、火盆、終年不滅的祝火、祝火台、火塘、炎祝部旗、木柵、避灰棚、
 * 半埋的車、火紋石柱、山門、藏火窟口、火卜台、渣堆、礦車、礦道口、噴氣孔、地火、灰餅攤、蓋著的井、冶爐、水缸、腳印、火山岩壁、四種採集點），
 * 四種敵人（畢方、蠱雕、灰屍、火鼠）、物品圖示（16×16）、炎祝部與朱雀軍的徽記，
 * 畫面特效（光影前：一層偏黃的灰濛、飄落的細灰，灰雨時更密；光影後：熔岩、火盆、祝火的紅光，右上角的「熱」與「火種」兩條）。
 * 物件編號 3200–3249；地 160–167（第 33 批分好的號段）。 */
Object.assign(G, { YZU_ASH: 160, YZU_BASALT: 161, YZU_SCORCH: 162, YZU_LAVAG: 163, YZU_ORE: 164, YZU_FLAG: 165, YZU_STEP: 166, YZU_CRUST: 167 });
Object.assign(GC, { [G.YZU_ASH]: '#a39a88', [G.YZU_BASALT]: '#3a3434', [G.YZU_SCORCH]: '#4a3428', [G.YZU_LAVAG]: '#f0601a', [G.YZU_ORE]: '#8a4628', [G.YZU_FLAG]: '#4a4644', [G.YZU_STEP]: '#5a5250', [G.YZU_CRUST]: '#2e2424' });
Object.assign(O, { YZU_DEADTREE: 3200, YZU_REDBUSH: 3201, YZU_BOULDER: 3202, YZU_LAVA: 3203, YZU_BRIDGE: 3204, YZU_FIREBOWL: 3205, YZU_ETERNAL: 3206, YZU_ALTAR: 3207,
  YZU_HEARTH: 3208, YZU_ZFLAG: 3209, YZU_PALI: 3210, YZU_SHED: 3212, YZU_CART: 3213, YZU_PILLAR: 3215, YZU_GATE: 3216, YZU_CAVE: 3217, YZU_DIVINE: 3218,
  YZU_SLAG: 3219, YZU_MINECART: 3220, YZU_ADIT: 3221, YZU_VENT: 3222, YZU_FLAME: 3223, YZU_CAKESTALL: 3224, YZU_WELL: 3225, YZU_FURNACE: 3227, YZU_WATERJAR: 3229,
  GN_YZU_ORE: 3232, GN_YZU_SULF: 3233, GN_YZU_OBS: 3234, GN_YZU_BONE: 3235, YZU_PRINT: 3236, YZU_CLIFF: 3237, YZU_CHECK: 3238 });
(function () {
  const d = (id, n, b, l, t, mini) => { ODEF[id] = { n, b: !!b, s: false, l: l || 0, t: t || '' }; if (mini) ODEF[id].mini = mini; };
  d(O.YZU_DEADTREE, '焦枯木', 1, 0, '燒得只剩黑炭的樹幹，一碰就掉渣。', '#2a2220');
  d(O.YZU_REDBUSH, '紅葉灌木', 1, 0, '灰裡少數活著的東西：矮矮一叢，葉子紅得像炭火。', '#a8301e');
  d(O.YZU_BOULDER, '黑石', 1, 0, '火山噴出來的黑石，表面一個個小孔。', '#2a2626');
  d(O.YZU_LAVA, '熔岩', 1, 0, '', '#ff6a1a');
  d(O.YZU_BRIDGE, '斷橋', 1, 0, '', '#5a4a3a');
  d(O.YZU_FIREBOWL, '火盆', 1, 2.4, '石座上一只鐵盆，炭火燒得通紅。', '#ff8a2a');
  d(O.YZU_ETERNAL, '祝火', 1, 4, '', '#ffb040');
  d(O.YZU_ALTAR, '祝火台', 1, 3, '', '#e8702a');
  d(O.YZU_HEARTH, '火塘', 1, 2, '', '#d8602a');
  d(O.YZU_ZFLAG, '炎祝部旗', 1, 0, '黑底的旗，正中一團紅金的火。', '#1a1416');
  d(O.YZU_PALI, '木柵', 1, 0, '削尖的木樁一根挨一根，綁著紅布條。朱雀軍的營。', '#6a4a30');
  d(O.YZU_SHED, '避灰棚', 1, 0, '', '#6a6050');
  d(O.YZU_CART, '半埋的車', 1, 0, '一輛板車陷在灰裡，只露出半個輪子和一根車轅。', '#5a4a3a');
  d(O.YZU_PILLAR, '火紋石柱', 1, 0, '黑石柱上刻著一圈一圈往上竄的火紋，摸上去是溫的。', '#3a3434');
  d(O.YZU_GATE, '祝壇山門', 1, 0, '', '#2a2426');
  d(O.YZU_CAVE, '藏火窟', 1, 1.5, '', '#1a1010');
  d(O.YZU_DIVINE, '火卜台', 1, 1.2, '', '#8a6a4a');
  d(O.YZU_SLAG, '渣堆', 1, 0, '冶銅剩下的黑渣，堆得比人高，還冒著熱氣。', '#3a3030');
  d(O.YZU_MINECART, '礦車', 1, 0, '一輛裝滿赤色礦石的木礦車，輪子是銅包的。', '#8a4a2a');
  d(O.YZU_ADIT, '礦道口', 1, 0, '', '#1a1414');
  d(O.YZU_VENT, '噴氣孔', 1, 0, '地上一道裂口，嘶嘶地往外冒白煙，邊上結了一圈黃。', '#c8b84a');
  d(O.YZU_FLAME, '地火', 0, 1.5, '', '#ff7a2a');
  d(O.YZU_CAKESTALL, '灰餅攤', 1, 1.2, '', '#b8945a');
  d(O.YZU_WELL, '蓋著的井', 1, 0, '井口壓著一塊石板，板上又堆了一層灰。不蓋，水就成了泥湯。', '#5a5450');
  d(O.YZU_FURNACE, '冶爐', 1, 2.6, '黑石砌的高爐，爐口吐著紅煙。', '#d8502a');
  d(O.YZU_WATERJAR, '水缸', 1, 0, '一排蓋著木板的大缸。這裡的水，是從青丘那頭挑過來的。', '#5a7a8a');
  d(O.YZU_PRINT, '灰裡的腳印', 0, 0, '一行腳印，往南去了。灰落得厚，腳印好幾天都不會蓋掉。');
  d(O.YZU_CLIFF, '火山岩壁', 1, 0, '熔岩冷了以後結成的黑壁，爬不上去。', '#1e1a1a');
  d(O.YZU_CHECK, '關卡', 1, 0, '', '#b5382c');
  d(O.GN_YZU_ORE, '赤銅礦', 1); d(O.GN_YZU_SULF, '硫磺', 0); d(O.GN_YZU_OBS, '火山玻璃', 1); d(O.GN_YZU_BONE, '半埋的獸骨', 0);
})();

/* ---------- 地：每一格照雜訊逐像素畫（灰與黑石的交界一團一團咬進去） ---------- */
const YZU_GP = {
  ash: ['#8e8676', '#9a9282', '#a69e8c', '#b2aa98'], basalt: ['#2a2626', '#342e2e', '#3e3838', '#4a4242'], scorch: ['#2e221c', '#3a2a22', '#463228', '#52392c'],
  lava: ['#c8300e', '#e8501a', '#ff7a1a', '#ffb040'], ore: ['#6a3020', '#7a3a24', '#8a4628', '#9a5430'], flag: ['#34302f', '#3e3a38', '#484442', '#524c4a'],
  crust: ['#1e1a1a', '#262020', '#2e2626', '#382e2c']
};
function yanzhouGround(g) {
  const W = MW * 16, H = MH * 16, img = g.getImageData(0, 0, W, H), dd = img.data, cache = {};
  const col = (h) => cache[h] || (cache[h] = rgb(h));
  const own = (t) => t >= G.YZU_ASH && t <= G.YZU_CRUST;
  const soft = (t) => t === G.YZU_ASH || t === G.YZU_BASALT || t === G.YZU_SCORCH || t === G.YZU_CRUST;   // 這幾種的交界抖開；石板、石階、礦坑、熔岩邊照格子
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
    const t0 = GR[K(px >> 4, py >> 4)]; if (!own(t0)) continue;
    let t = t0;
    if (soft(t0)) { const jx = Math.round((vnoise(px / 8, py / 8, 3201) - .5) * 12), jy = Math.round((vnoise(px / 8, py / 8, 3202) - .5) * 12), tq = GR[K(clamp((px + jx) >> 4, 0, MW - 1), clamp((py + jy) >> 4, 0, MH - 1))]; if (soft(tq)) t = tq; }
    const o = (py * W + px) * 4, X = px / 16, Y = py / 16, n = vnoise(X / 1.4, Y / 1.4, 3203) * .6 + h2(px, py, 3204) * .4, q4 = (p) => p[n < .3 ? 0 : n < .55 ? 1 : n < .8 ? 2 : 3];
    let c;
    if (t === G.YZU_ASH) {   // 積灰：米黃帶暖的灰，雜著黑石露頭與幾顆黑砂
      c = q4(YZU_GP.ash); const r = vnoise(X / 2.2, Y / 2.2, 3205);
      if (r > .78) c = YZU_GP.basalt[r > .86 ? 2 : 1]; else if (r > .74) c = '#6a6458';
      if (h2(px, py, 3206) > .985) c = '#2a2626';
    } else if (t === G.YZU_BASALT) {   // 黑石地：孔洞與稜，落一層薄灰
      c = q4(YZU_GP.basalt); if (h2(px >> 1, py >> 1, 3207) > .9) c = '#1a1616'; if (h2(px, py, 3208) > .95) c = '#8a8274';
    } else if (t === G.YZU_SCORCH) {   // 焦土：黑褐，偶爾一點暗紅的餘燼
      c = q4(YZU_GP.scorch); if (h2(px, py, 3209) > .992) c = '#a83a1a';
    } else if (t === G.YZU_LAVAG) {   // 熔岩：橘紅的流紋（上面還有一層會冒泡的物件）
      const f = Math.sin(X * 1.7 + vnoise(X / 2, Y / 2, 3210) * 6) * .5 + .5; c = YZU_GP.lava[f < .25 ? 0 : f < .55 ? 1 : f < .85 ? 2 : 3];
      if (vnoise(X * 1.5, Y * 1.5, 3211) > .72) c = '#5a1a0e';   // 浮在上面的黑殼
    } else if (t === G.YZU_ORE) {   // 礦坑：赤土，銅綠一片一片
      c = q4(YZU_GP.ore); const v = vnoise(X / 1.6, Y / 1.6, 3212); if (v > .74) c = v > .82 ? '#4aa88a' : '#2e7a64'; if (h2(px, py, 3213) > .97) c = '#d88a4a';
    } else if (t === G.YZU_FLAG) {   // 黑石板：錯縫的方石，縫裡積灰
      const row = Math.floor(py / 8), off = (row % 2) * 5, sx = Math.floor((px + off) / 10), lx = (px + off) % 10, ly = py % 8;
      const tone = YZU_GP.flag[(h2(sx, row, 3214) * 4) | 0];
      c = lx === 0 || ly === 0 ? '#8a8274' : ly === 1 || lx === 1 ? shade(tone, 1.12) : tone;
      if (lx > 1 && ly > 1 && h2(px >> 1, py >> 1, 3215) > .94) c = '#6a6458';
    } else if (t === G.YZU_STEP) {   // 黑石階：一道一道往上，邊上受光、底下一條陰影
      const ly = py % 8, tone = YZU_GP.flag[((h2(px >> 3, py >> 3, 3216) * 3) | 0) + 1];
      c = ly === 0 ? '#6a6260' : ly === 7 ? '#151212' : ly === 6 ? shade(tone, .75) : tone;
      if (ly > 0 && ly < 6 && h2(px, py, 3217) > .96) c = '#8a8274';
    } else {   // 熔岩殼：冷掉的黑殼，裂縫裡透著紅
      c = q4(YZU_GP.crust); const v = Math.abs(vnoise(X * 1.2, Y * 1.2, 3218) - .5); if (v < .025) c = '#e8501a'; else if (v < .05) c = '#7a2210';
    }
    const q = col(c); dd[o] = q[0]; dd[o + 1] = q[1]; dd[o + 2] = q[2]; dd[o + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  // 灰地上散一些小黑石與焦枝
  for (let ty = 0; ty < MH; ty++) for (let tx = 0; tx < MW; tx++) {
    const t = GR[K(tx, ty)], px = tx * 16, py = ty * 16; if (t !== G.YZU_ASH && t !== G.YZU_SCORCH) continue;
    if (h2(tx, ty, 3219) < .18) { const x = px + 2 + (h2(tx, ty, 3220) * 11 | 0), y = py + 2 + (h2(tx, ty, 3221) * 11 | 0); R(g, '#1e1a1a', x, y, 3, 2); R(g, '#4a4242', x, y, 2, 1); }
    if (t === G.YZU_SCORCH && h2(tx, ty, 3222) < .1) { const x = px + 3 + (h2(tx, ty, 3223) * 9 | 0), y = py + 4 + (h2(tx, ty, 3224) * 8 | 0); R(g, '#151010', x, y, 5, 1); R(g, '#2a1e18', x + 1, y - 1, 2, 1); }
  }
}

/* ---------- 黑石牆：WALL_S 在這張圖換成黑石砌、厚、灰落在牆頭 ---------- */
const YZU_WALL = { top: '#8a8274', top2: '#a39a88', top3: '#5a544a', face: '#3a3434', face2: '#2a2626' };
{ const dw = drawWall; drawWall = function (g, type, sx, sy, tx, ty, southWall, win) {
  if (CUR_MAP !== 'yanzhou' || (type !== O.WALL_S && type !== O.WIN_S)) return dw(g, type, sx, sy, tx, ty, southWall, win);
  const P0 = WALLPAL[O.WALL_S]; WALLPAL[O.WALL_S] = YZU_WALL;
  try { dw(g, type, sx, sy, tx, ty, southWall, win); } finally { WALLPAL[O.WALL_S] = P0; }
  if (southWall || type !== O.WALL_S) return;
  for (let i = 0; i < 3; i++) R(g, i % 2 ? '#1e1a1a' : '#4a4242', sx + 2 + i * 5, sy + 4 + (i % 2) * 4, 3, 1);   // 石塊的縫
}; }

/* ---------- 物件 ---------- */
const YZU_FIRE = ['#7a1a0a', '#c8300e', '#ff7a1a', '#ffd060', '#fff4c0'];
function yzuFlame(g, cx, by, h, f) {   // 一團火：底寬上尖，兩格左右晃
  for (let y = 0; y < h; y++) { const t = y / h, w = Math.max(1, Math.round((1 - t) * (h * .45) + (f && y > h / 2 ? 1 : 0))), x0 = Math.round(cx - w / 2 + (t > .5 ? (f ? 1 : -1) * (t - .5) * 2 : 0));
    R(g, YZU_FIRE[1], x0, by - y, w, 1); if (w > 2) R(g, YZU_FIRE[2], x0 + 1, by - y, w - 2, 1); if (w > 4 && t < .55) R(g, YZU_FIRE[3], x0 + 2, by - y, w - 4, 1); }
  R(g, YZU_FIRE[4], Math.round(cx) - 1, by - 2, 2, 2);
}
// 徽記（16×16）：炎祝部＝黑底一團紅金的火；朱雀軍＝紅底展翅的鳥（聲望卡、旗、門額同一張）
const YZU_EMB = {
  yanzhu: [['kkkkkkkkkkkkkkkk', 'kkkkkkkyykkkkkkk', 'kkkkkkyyykkkkkkk', 'kkkkkyyrykkykkkk', 'kkkykyrrryykkkkk', 'kkkyyrrRrryykkkk', 'kkyyrrRRRrryykkk', 'kkyrrRRYRRrrykkk', 'kyyrRRYYYRRryykk', 'kyrrRYYWYYRrrykk', 'kyrRRYWWWYRRrykk', 'kyrRYYWWWYYRrykk', 'kkyrRYYWYYRrykkk', 'kkkyrRRRRRrykkkk', 'kkkkyyrrryykkkkk', 'kkkkkkkkkkkkkkkk'],
    { k: '#1a1416', y: '#c83a1a', r: '#e8601a', R: '#ff8a2a', Y: '#ffc84a', W: '#fff0b0' }],
  zhuque: [['rrrrrrrrrrrrrrrr', 'rrrrrrryyrrrrrrr', 'rrrrrrryYyrrrrrr', 'ryrrrrryyrrrrryr', 'ryyrrrryyrrrryyr', 'rryyyrryyrryyyrr', 'rrryyyyyyyyyyrrr', 'rrrryYyyyyYyrrrr', 'rrrrryyyyyyrrrrr', 'rrrrrryyyyrrrrrr', 'rrrrryyrryyrrrrr', 'rrrryyrrrryyrrrr', 'rrrrrrrrrrrrrrrr', 'rrrrrrrrrrrrrrrr', 'RRRRRRRRRRRRRRRR', 'RRRRRRRRRRRRRRRR'],
    { r: '#b5382c', R: '#8a2018', y: '#f0c040', Y: '#fff0a0' }]
};
function buildYanzhouSprites() {
  const shadow = (g, x, y, w) => { R(g, 'rgba(20,10,10,.25)', x + 1, y, w - 2, 1); R(g, 'rgba(20,10,10,.3)', x, y + 1, w, 1); };
  const wood = ['#2a1a12', '#4a3020', '#6a4630', '#8a6040'];
  const stoneP = ['#151212', '#2a2626', '#3e3838', '#5a5250'];
  // 焦枯木：黑炭的樹幹與兩三根斷枝
  defObj(O.YZU_DEADTREE, 20, 30, 3, 1, (g, v) => {
    shadow(g, 4, 27, 12); R(g, OUT, 8, 6, 5, 23); R(g, '#1e1616', 9, 6, 3, 22); R(g, '#3a2a24', 9, 8, 1, 18);
    const br = [[[4, 8, 5], [13, 12, 5]], [[3, 12, 6], [12, 6, 6], [5, 4, 4]], [[13, 9, 5]]][v];
    for (const [x, y, w] of br) { R(g, OUT, x - 1, y - 1, w + 2, 3); R(g, '#241a18', x, y, w, 1); R(g, '#e8501a', x + (x < 9 ? 0 : w - 1), y, 1, 1); }
    R(g, '#8a8274', 9, 6, 3, 1);   // 頂上落的灰
  });
  // 紅葉灌木：灰裡一叢紅
  defObj(O.YZU_REDBUSH, 16, 14, 2, 1, (g, v) => { shadow(g, 2, 11, 12); blob(g, 8, 7, 7, 5.5, 3230 + v, ['#4a1010', '#7a1a14', '#b8301e', '#e8602a'], 1); R(g, '#a39a88', 4 + v * 3, 3, 2, 1); });
  // 黑石：火山彈，孔洞
  defObj(O.YZU_BOULDER, 16, 16, 3, 1, (g, v) => {
    shadow(g, 1, 13, 14); blob(g, 8, 9, 7 - v * .5, 5.5, 3233 + v, stoneP);
    for (let i = 0; i < 4; i++) R(g, '#0e0c0c', 4 + (h2(i, v, 3236) * 8 | 0), 7 + (h2(v, i, 3236) * 4 | 0), 1, 1);
    R(g, '#a39a88', 5, 4 + v, 4, 1);
  });
  // 熔岩：只畫冒泡與浮殼（底色在地上），兩格交替
  defObj(O.YZU_LAVA, 16, 16, 4, 2, (g, v, f) => {
    const p = [[3, 4], [10, 9], [6, 12], [12, 3]][v];
    if ((v + f) % 2) { R(g, '#ffd060', p[0], p[1], 3, 2); R(g, '#fff4c0', p[0] + 1, p[1], 1, 1); R(g, '#c8300e', p[0], p[1] + 2, 3, 1); }
    else { R(g, '#ff9a2a', p[0], p[1] + 1, 2, 1); R(g, '#5a1a0e', 12 - p[0] / 2, 14 - p[1] / 2, 3, 1); }
  });
  // 斷橋：寬三格的石拱，中間塌了一截
  defObj(O.YZU_BRIDGE, 48, 22, 1, 1, (g) => {
    for (const [x0, x1] of [[0, 18], [30, 48]]) { R(g, OUT, x0, 6, x1 - x0, 12); R(g, '#4a4242', x0 + 1, 7, x1 - x0 - 2, 10); R(g, '#5a5250', x0 + 1, 7, x1 - x0 - 2, 2); for (let x = x0 + 3; x < x1 - 1; x += 5) R(g, '#2a2626', x, 9, 1, 8); }
    R(g, '#2a2626', 17, 12, 3, 6); R(g, '#2a2626', 28, 13, 3, 5); R(g, '#3a3434', 20, 16, 2, 2); R(g, '#3a3434', 26, 17, 2, 2);   // 斷口、掉下去的碎石
  });
  OBJSPR[O.YZU_BRIDGE].ox = -16;
  // 火盆：石座、鐵盆、一團火（兩格）
  defObj(O.YZU_FIREBOWL, 16, 26, 1, 2, (g, v, f) => {
    shadow(g, 3, 23, 10); R(g, OUT, 5, 15, 6, 9); R(g, '#3a3434', 6, 16, 4, 7); R(g, '#5a5250', 6, 16, 1, 7);
    R(g, OUT, 2, 12, 12, 4); R(g, '#2a2626', 3, 13, 10, 2); R(g, '#6a6260', 3, 13, 10, 1); R(g, '#e8501a', 4, 12, 8, 1);
    yzuFlame(g, 8, 11, 10, f);
  });
  // 祝火：寬三格的大火盆，三足銅鼎，火終年不滅（三格，跑快一點）
  defObj(O.YZU_ETERNAL, 48, 44, 1, 3, (g, v, f) => {
    R(g, 'rgba(20,10,10,.3)', 6, 40, 36, 3);
    for (const x of [9, 22, 35]) { R(g, OUT, x, 30, 5, 12); R(g, '#9a5a2a', x + 1, 31, 3, 10); R(g, '#c87a3a', x + 1, 31, 1, 10); }
    R(g, OUT, 4, 22, 40, 10); R(g, '#8a4a22', 5, 23, 38, 8); R(g, '#c8783a', 5, 23, 38, 2); R(g, '#5a2a14', 5, 30, 38, 1);
    PX(g, YZU_EMB.yanzhu[0].slice(3, 13).map(r => r.slice(3, 13)), Object.assign({}, YZU_EMB.yanzhu[1], { k: null }), 19, 22);   // 鼎身上鑄的火紋
    for (let i = 0; i < 3; i++) yzuFlame(g, 14 + i * 10 + (f === i ? 1 : 0), 22, 14 + ((i + f) % 3) * 3, (f + i) % 2);
    yzuFlame(g, 24, 22, 20 + f * 2, f % 2);
  });
  OBJSPR[O.YZU_ETERNAL].ox = -16;
  // 祝火台：方石台，四角立小柱，台頂一團不熄的火（兩格）
  defObj(O.YZU_ALTAR, 32, 34, 1, 2, (g, v, f) => {
    R(g, 'rgba(20,10,10,.3)', 2, 31, 28, 3);
    R(g, OUT, 2, 18, 28, 14); R(g, '#3e3838', 3, 19, 26, 12); R(g, '#5a5250', 3, 19, 26, 2); R(g, '#2a2626', 3, 26, 26, 1);
    for (const x of [3, 26]) { R(g, OUT, x - 1, 12, 5, 8); R(g, '#4a4242', x, 13, 3, 6); R(g, '#e8501a', x + 1, 12, 1, 1); }
    R(g, OUT, 9, 14, 14, 6); R(g, '#8a4a22', 10, 15, 12, 4); yzuFlame(g, 16, 15, 13, f);
  });
  OBJSPR[O.YZU_ALTAR].ox = -8;
  // 火塘：一圈黑石圍著炭火（兩格）
  defObj(O.YZU_HEARTH, 16, 18, 1, 2, (g, v, f) => {
    for (let a = 0; a < 8; a++) { const x = Math.round(8 + Math.cos(a / 8 * Math.PI * 2) * 6) - 1, y = Math.round(13 + Math.sin(a / 8 * Math.PI * 2) * 3) - 1; R(g, OUT, x - 1, y - 1, 4, 4); R(g, '#3e3838', x, y, 2, 2); }
    R(g, '#2a1a12', 4, 12, 8, 3); R(g, '#e8501a', 5, 12, 6, 2); yzuFlame(g, 8, 12, 7, f);
  });
  // 炎祝部旗：黑底、紅金的火（兩格擺動）；朱雀旗借青丘那面
  defObj(O.YZU_ZFLAG, 16, 34, 1, 2, (g, v, f) => {
    shadow(g, 4, 32, 6); R(g, OUT, 4, 2, 3, 31); R(g, '#3a3434', 5, 3, 1, 29); R(g, '#e8501a', 4, 1, 3, 2);
    for (let y = 3; y < 17; y++) { const sw = Math.round(Math.sin(y / 3 + f * 1.4)); R(g, OUT, 7 + sw, y, 9, 1); R(g, y < 4 || y > 15 ? '#c83a1a' : '#1a1416', 7 + sw, y, 8, 1); }
    PX(g, ['...y...', '..yry..', '.yrRry.', 'yrRYRry', 'yRYWYRy', '.yRYRy.', '..yyy..'], YZU_EMB.yanzhu[1], 8 + f, 6);
  });
  // 木柵：削尖的木樁綁紅布條；三種：橫（v0）、直（v1）、轉角樁（v2）
  defObj(O.YZU_PALI, 16, 24, 3, 1, (g, v) => {
    R(g, 'rgba(20,10,10,.25)', 0, 22, 16, 2);
    if (v === 1) { for (const y of [2, 8, 14]) { R(g, OUT, 5, y, 6, 8); R(g, wood[2], 6, y + 1, 4, 6); R(g, wood[3], 6, y + 1, 1, 6); } R(g, OUT, 6, 0, 4, 3); R(g, wood[3], 7, 0, 2, 2); R(g, '#c83a2a', 5, 12, 6, 2); return; }
    if (v === 2) { R(g, OUT, 4, 2, 8, 21); R(g, wood[2], 5, 3, 6, 19); R(g, wood[3], 5, 3, 2, 19); R(g, OUT, 5, 0, 6, 3); R(g, wood[3], 6, 1, 4, 1); R(g, '#c83a2a', 4, 10, 8, 2); return; }
    for (let x = 0; x < 16; x += 4) { R(g, OUT, x, 5, 4, 17); R(g, wood[2], x + 1, 6, 2, 15); R(g, wood[3], x + 1, 6, 1, 15); R(g, OUT, x + 1, 2, 2, 4); R(g, wood[3], x + 1, 3, 1, 2); }
    R(g, OUT, 0, 11, 16, 3); R(g, '#c83a2a', 0, 12, 16, 1);
  });
  // 避灰棚：四根木柱撐一張舊氈子，氈上積灰
  defObj(O.YZU_SHED, 32, 30, 1, 1, (g) => {
    R(g, 'rgba(20,10,10,.25)', 2, 27, 28, 3);
    for (const x of [3, 27]) { R(g, OUT, x, 10, 3, 18); R(g, wood[2], x + 1, 11, 1, 16); }
    R(g, OUT, 0, 4, 32, 9); R(g, '#6a6050', 1, 5, 30, 7); R(g, '#8a7e68', 1, 5, 30, 2); R(g, '#a39a88', 3, 4, 26, 2); R(g, '#4a4236', 1, 11, 30, 1);
  });
  OBJSPR[O.YZU_SHED].ox = -8;
  // 半埋的車
  defObj(O.YZU_CART, 24, 18, 1, 1, (g) => {
    blob(g, 12, 13, 11, 4, 3240, ['#6a6458', '#8e8676', '#a69e8c', '#b2aa98']);
    R(g, OUT, 2, 4, 12, 8); R(g, wood[1], 3, 5, 10, 6); R(g, wood[2], 3, 5, 10, 1);
    for (let a = 0; a < 10; a++) R(g, OUT, Math.round(16 + Math.cos(a * .63) * 4), Math.round(9 + Math.sin(a * .63) * 4), 2, 2);
    R(g, wood[2], 15, 8, 3, 3); R(g, OUT, 14, 3, 10, 2); R(g, wood[2], 15, 3, 8, 1);
  });
  OBJSPR[O.YZU_CART].ox = -4;
  // 火紋石柱
  defObj(O.YZU_PILLAR, 16, 34, 1, 1, (g) => {
    shadow(g, 3, 31, 10); R(g, OUT, 3, 2, 10, 30); R(g, '#3e3838', 4, 3, 8, 28); R(g, '#5a5250', 4, 3, 2, 28); R(g, OUT, 2, 0, 12, 4); R(g, '#5a5250', 3, 1, 10, 2);
    for (let y = 6; y < 30; y += 6) { R(g, '#c83a1a', 6, y, 1, 3); R(g, '#e8601a', 8, y - 1, 1, 4); R(g, '#c83a1a', 10, y + 1, 1, 2); R(g, '#7a2a14', 5, y + 3, 6, 1); }
  });
  // 祝壇山門：寬三格；兩根黑石柱、橫樑，門額上是炎祝部的火徽
  defObj(O.YZU_GATE, 64, 48, 1, 1, (g) => {
    for (const x of [4, 52]) { R(g, 'rgba(20,10,10,.3)', x - 1, 45, 10, 3); R(g, OUT, x, 8, 8, 38); R(g, '#3e3838', x + 1, 9, 6, 36); R(g, '#5a5250', x + 1, 9, 2, 36); for (let y = 14; y < 44; y += 7) R(g, '#c83a1a', x + 3, y, 2, 3); }
    R(g, OUT, 0, 2, 64, 9); R(g, '#2a2426', 1, 3, 62, 7); R(g, '#4a4242', 1, 3, 62, 1); R(g, '#8a8274', 2, 2, 60, 1);
    R(g, OUT, 23, 0, 18, 18); PX(g, YZU_EMB.yanzhu[0], YZU_EMB.yanzhu[1], 24, 1);
  });
  OBJSPR[O.YZU_GATE].ox = 0;
  // 藏火窟口：岩壁上一個黑洞，洞口兩只火盆，橫一道銅閂
  defObj(O.YZU_CAVE, 48, 40, 1, 2, (g, v, f) => {
    blob(g, 24, 22, 24, 18, 3242, stoneP);
    blob(g, 24, 28, 11, 12, 3243, ['#050404', '#0e0a0a', '#1a1010', '#2a1810']);
    R(g, '#e8501a', 18, 36, 12, 1); R(g, 'rgba(255,120,40,.35)', 16, 28, 16, 8);
    R(g, OUT, 12, 26, 24, 3); R(g, '#c87a3a', 13, 27, 22, 1);
    for (const x of [6, 38]) { R(g, OUT, x, 30, 6, 7); R(g, '#3a3434', x + 1, 31, 4, 5); yzuFlame(g, x + 3, 30, 7, f); }
  });
  OBJSPR[O.YZU_CAVE].ox = -16;
  // 火卜台：圓石台，台上一塊燒裂的骨頭、一只銅盤
  defObj(O.YZU_DIVINE, 32, 26, 1, 2, (g, v, f) => {
    R(g, 'rgba(20,10,10,.3)', 2, 22, 28, 3); blob(g, 16, 16, 14, 7, 3244, stoneP);
    R(g, OUT, 5, 11, 10, 6); R(g, '#e0d4b8', 6, 12, 8, 4); R(g, '#2a2226', 8, 12, 1, 4); R(g, '#2a2226', 9, 13, 3, 1); R(g, '#2a2226', 11, 14, 1, 2);
    R(g, OUT, 18, 11, 10, 5); R(g, '#c87a3a', 19, 12, 8, 3); R(g, '#e8501a', 20, 12, 6, 1); yzuFlame(g, 23, 12, 5 + f, f);
  });
  OBJSPR[O.YZU_DIVINE].ox = -8;
  // 渣堆
  defObj(O.YZU_SLAG, 16, 18, 2, 2, (g, v, f) => { shadow(g, 1, 15, 14); blob(g, 8, 11, 7.5, 6, 3246 + v, ['#151212', '#2a2424', '#3a3030', '#4a3a36']); R(g, '#e8501a', 6 + v * 3, 9, 1, 1); R(g, 'rgba(220,220,220,.35)', 7 + f, 2 + f, 2, 2); });
  // 礦車：木車裝赤礦
  defObj(O.YZU_MINECART, 16, 16, 1, 1, (g) => {
    shadow(g, 1, 14, 14); R(g, OUT, 1, 5, 14, 8); R(g, wood[2], 2, 6, 12, 6); R(g, wood[3], 2, 6, 12, 1);
    for (const [x, y] of [[3, 3], [6, 2], [9, 3], [11, 4], [5, 5]]) { R(g, OUT, x - 1, y - 1, 4, 4); R(g, '#b85a2a', x, y, 2, 2); R(g, '#4aa88a', x, y, 1, 1); }
    for (const x of [2, 11]) { R(g, OUT, x, 12, 3, 3); R(g, '#c87a3a', x + 1, 13, 1, 1); }
  });
  // 礦道口：寬兩格；木框撐著的黑洞，熱氣往外冒
  defObj(O.YZU_ADIT, 32, 30, 1, 2, (g, v, f) => {
    blob(g, 16, 16, 16, 14, 3248, ['#3a1a10', '#5a2a18', '#7a3a22', '#8a4628']);
    R(g, '#050404', 8, 10, 16, 20); R(g, '#1a0e0a', 10, 12, 12, 18);
    R(g, OUT, 6, 8, 20, 3); R(g, wood[2], 7, 9, 18, 1); for (const x of [6, 23]) { R(g, OUT, x, 8, 3, 22); R(g, wood[2], x + 1, 9, 1, 20); }
    for (let i = 0; i < 3; i++) R(g, `rgba(230,220,210,${.25 - i * .06})`, 12 + i * 2 + f, 4 - i * 2, 6, 3);
  });
  OBJSPR[O.YZU_ADIT].ox = -8;
  // 噴氣孔：一道裂口，邊上結黃，白煙（兩格）
  defObj(O.YZU_VENT, 16, 22, 1, 2, (g, v, f) => {
    R(g, '#c8b84a', 3, 17, 10, 3); R(g, '#e8d870', 4, 17, 3, 1); R(g, '#0e0a0a', 5, 18, 6, 1);
    for (let i = 0; i < 4; i++) { const y = 14 - i * 4, x = 6 + Math.round(Math.sin(i + f) * 2); R(g, `rgba(235,230,220,${.5 - i * .1})`, x, y, 4 + i, 3); }
  });
  // 地火（畢方走過的地方）：地上一片小火（兩格）
  defObj(O.YZU_FLAME, 16, 16, 2, 2, (g, v, f) => { R(g, 'rgba(60,10,0,.4)', 2, 12, 12, 3); yzuFlame(g, 5 + v * 4, 14, 6 + f * 2, f); yzuFlame(g, 10 - v * 2, 14, 5 + (1 - f) * 2, 1 - f); });
  // 灰餅攤：矮桌上一只平鍋烙著灰餅，桌邊一塊木牌
  defObj(O.YZU_CAKESTALL, 32, 24, 1, 2, (g, v, f) => {
    R(g, 'rgba(20,10,10,.25)', 1, 21, 30, 3);
    R(g, OUT, 1, 9, 30, 6); R(g, wood[2], 2, 10, 28, 4); R(g, wood[3], 2, 10, 28, 1); for (const x of [2, 27]) { R(g, OUT, x, 14, 3, 8); R(g, wood[1], x + 1, 14, 1, 7); }
    R(g, OUT, 4, 5, 12, 6); R(g, '#2a2626', 5, 6, 10, 4); for (const x of [6, 10]) { R(g, '#b8945a', x, 6, 3, 2); R(g, '#8a6a3a', x, 7, 3, 1); }
    R(g, 'rgba(230,220,210,.4)', 8 + f, 1, 3, 3);
    for (const x of [19, 23]) { R(g, OUT, x - 1, 7, 5, 4); R(g, '#a89070', x, 8, 3, 2); }
  });
  OBJSPR[O.YZU_CAKESTALL].ox = -8;
  // 蓋著的井：石圈壓一塊石板，板上積灰
  defObj(O.YZU_WELL, 16, 16, 1, 1, (g) => { shadow(g, 1, 13, 14); R(g, OUT, 1, 4, 14, 10); R(g, '#3e3838', 2, 5, 12, 8); R(g, OUT, 3, 3, 10, 7); R(g, '#5a5250', 4, 4, 8, 5); R(g, '#a39a88', 4, 4, 6, 2); });
  // 冶爐：黑石高爐，爐口紅光（兩格）
  defObj(O.YZU_FURNACE, 16, 30, 1, 2, (g, v, f) => {
    shadow(g, 1, 27, 14); R(g, OUT, 2, 6, 12, 22); R(g, '#3a3434', 3, 7, 10, 20); R(g, '#4a4242', 3, 7, 2, 20); R(g, OUT, 4, 2, 8, 6); R(g, '#2a2626', 5, 3, 6, 4);
    R(g, OUT, 4, 17, 8, 7); R(g, f ? '#ff8a2a' : '#e8501a', 5, 18, 6, 5); R(g, '#ffd060', 6, 20, 4, 2);
    R(g, `rgba(200,60,40,${.35 + f * .1})`, 5, 0, 6, 3);
  });
  // 水缸：三只蓋木板的缸
  defObj(O.YZU_WATERJAR, 16, 16, 1, 1, (g) => { shadow(g, 0, 13, 16); for (const x of [0, 8]) { blob(g, x + 4, 9, 4, 4.5, 3250 + x, ['#2a3a42', '#3a5260', '#5a7a8a', '#7a9aa8']); R(g, OUT, x + 1, 4, 7, 2); R(g, wood[2], x + 1, 4, 7, 1); } });
  // 灰裡的腳印
  defObj(O.YZU_PRINT, 16, 16, 2, 1, (g, v) => { for (let i = 0; i < 3; i++) { const x = 4 + (i % 2) * 5 + v, y = 2 + i * 5; R(g, 'rgba(60,56,50,.55)', x, y, 3, 4); R(g, 'rgba(40,36,32,.5)', x + 1, y + 1, 1, 2); } });
  // 火山岩壁：黑稜的岩，頂上一層灰
  defObj(O.YZU_CLIFF, 16, 24, 3, 1, (g, v) => {
    blob(g, 8, 13, 9, 11, 3252 + v, ['#0e0c0c', '#1e1a1a', '#2e2828', '#3e3636']); R(g, '#8a8274', 3 + v, 2, 8, 1); R(g, '#a39a88', 4 + v, 2, 4, 1);
    if (v === 1) { R(g, '#c8300e', 6, 14, 1, 4); R(g, '#e8501a', 7, 16, 1, 3); }
  });
  // 關卡：一張木桌、一面小朱雀旗、一道橫桿（寬兩格）
  defObj(O.YZU_CHECK, 32, 30, 1, 2, (g, v, f) => {
    R(g, 'rgba(20,10,10,.25)', 0, 27, 32, 3);
    R(g, OUT, 0, 16, 32, 3); R(g, '#c83a2a', 1, 17, 30, 1); for (let x = 3; x < 30; x += 6) R(g, '#f0e0c0', x, 17, 3, 1);
    for (const x of [0, 29]) { R(g, OUT, x, 14, 3, 14); R(g, wood[2], x + 1, 15, 1, 12); }
    R(g, OUT, 6, 2, 2, 14); R(g, wood[3], 6, 3, 1, 12);
    for (let y = 2; y < 9; y++) { const sw = Math.round(Math.sin(y / 2 + f)); R(g, '#b5382c', 8 + sw, y, 7, 1); }
    PX(g, ['.y.y.', 'yyYyy', '.yyy.'], { y: '#f0c040', Y: '#fff0a0' }, 9 + f, 4);
  });
  OBJSPR[O.YZU_CHECK].ox = 0;
  // 採集點：赤銅礦（照 art_ore.js 的岩座，礦色換成炎州的深赤與銅綠）、火山玻璃（黑亮的稜塊）、硫磺（噴口邊一片黃結晶）、半埋的獸骨
  defObj(O.GN_YZU_ORE, 20, 28, ORE_V.length, 1, (g, v) => oreGround(g, 'yzu', ORE_V[v][1]));
  defObj(O.GN_YZU_OBS, 20, 28, ORE_V.length, 1, (g, v) => oreGround(g, 'yzo', ORE_V[v][1]));
  defObj(O.GN_YZU_SULF, 16, 14, 3, 1, (g, v) => {
    R(g, '#0e0a0a', 5, 10, 6, 2); R(g, 'rgba(235,230,220,.4)', 6, 4, 4, 5);
    if (v === 1) { R(g, '#6a6230', 3, 9, 10, 2); return; }
    for (const [x, y] of [[2, 9], [5, 7], [9, 8], [12, 10], [7, 11]]) { R(g, OUT, x - 1, y - 1, 4, 3); R(g, '#e8d040', x, y, 2, 1); R(g, '#fff090', x, y, 1, 1); }
  });
  defObj(O.GN_YZU_BONE, 16, 12, 3, 1, (g, v) => {
    blob(g, 8, 8, 7, 3, 3256, ['#6a6458', '#8e8676', '#a69e8c', '#b2aa98']);
    if (v === 1) return;
    R(g, OUT, 3, 4, 10, 4); R(g, '#e0d4b8', 4, 5, 8, 2); R(g, '#f4ecd8', 4, 5, 3, 1); R(g, OUT, 2, 3, 3, 3); R(g, '#e0d4b8', 2, 4, 2, 1); R(g, '#2a2226', 7, 5, 1, 2);
  });
}
Object.assign(ORE_PAL, {
  yzu: { o: '#200a04', d: '#8a2a10', m: '#d0502a', l: '#ff9a5a', h: '#fff0d8', a: '#1a7a60', A: '#5ae0b8', rim: '#5ae0b8', dot: '#ff7a3a' },   // 赤銅：比灰窯的銅更紅、銅綠更多
  yzo: { o: '#050408', d: '#16121e', m: '#2e2840', l: '#6a5a90', h: '#e0d8ff', a: '#3a2a5a', A: '#a890e8', dot: '#8a7ab8' }   // 火山玻璃：黑裡透紫的亮面
});
{ const BR0 = buildRoadSprites; buildRoadSprites = function () { BR0(); buildYanzhouSprites(); }; }

/* ---------- 四種敵人（16×16，朝右）：畢方、蠱雕、灰屍、火鼠 ---------- */
const YZU_SPR = {
  // 畢方：狀如鶴，一足，赤文青質而白喙
  bifang: [[
    '................', '..........ooo...', '.........obbbo..', '........obbebwww', '........obbbo...', '.........obo....', '...oooo..obo....', '..obbrbooobbo...',
    '.obrbbrbbbrbo...', 'obbbrbbrbbbbo...', '.oorbbbrbbbo....', '...oorrbbbo.....', '.....ooooo......', '.......oko......', '.......oko......', '......okkko.....'], [
    '..........ooo...', '.........obbbo..', '........obbebwww', '........obbbo...', '.........obo....', '..oooo...obo....', '.obbrbo.obbo....', 'obrbbrbooobbo...',
    'obbbrbbrbbrbo...', '.obbrbbrbbbbo...', '..oorbbbrbbo....', '....oorrbbo.....', '......oooo......', '.......oko......', '.......oko......', '......okkko.....']],
  // 蠱雕：狀如雕而有角
  gudiao: [[
    '................', '.....h...h......', '......h.h.......', '.....ooooo......', '....obbbbeo.....', '....obbbbbyy....', 'oo..obbbbbo.....', 'obo.obbbbo...ooo',
    'obbooBbbbbooobbo', '.obbbBbbbbbbbbo.', '..obbBBbbbbbbo..', '...obbBBbbbbo...', '....obbbbbbo....', '.....oyo.oyo....', '.....y.y.y.y....', '................'], [
    '.....h...h......', '......h.h.......', '.....ooooo......', '....obbbbeo.....', '....obbbbbyy....', 'ooo.obbbbbo..ooo', 'obboobbbbooobbbo', '.obbbBbbbbbbbbo.',
    '..obbBbbbbbbbo..', '...obBBbbbbbo...', '....obbBBbbo....', '.....obbbbo.....', '.....obbbbo.....', '.....oyo.oyo....', '.....y.y.y.y....', '................']],
  // 灰屍：被灰埋過的人，弓著背，渾身一層灰白
  ash: [[
    '................', '................', '......oooo......', '.....oggggo.....', '.....ogegeo.....', '.....oggggo.....', '...ooogggooo....', '..oggggggggo....',
    '.ogoggggggogo...', '.og.ogggggo.go..', '.oo.oGggGgo.oo..', '....oggggo......', '....ogo.ogo.....', '....ogo..ogo....', '...oGo...oGo....', '...oo.....oo....'], [
    '................', '................', '.......oooo.....', '......oggggo....', '......ogegeo....', '......oggggo....', '....ooogggooo...', '...oggggggggo...',
    '..ogoggggggogo..', '..og.ogggggo.go.', '..oo.oGggGgo.oo.', '.....oggggo.....', '.....ogo.ogo....', '....ogo...ogo...', '....oGo...oGo...', '....oo.....oo...']],
  // 火鼠：紅毛小鼠，尾巴一截火
  rat: [[
    '................', '................', '................', '................', '................', '................', '.........oo.....', '........orro....',
    '.ff.....orrro...', 'fFfoooooorrerro.', '.foorrrrrrrrrpo.', '..orRrrrrrrrro..', '..orrRRrrrrro...', '...oorooooroo...', '....o.....o.....', '................'], [
    '................', '................', '................', '................', '................', 'f...............', 'Ff.......oo.....', '.f......orro....',
    '..f.....orrro...', '..fooooooorerro.', '..oorrrrrrrrrpo.', '..orRrrrrrrrro..', '..orrRRrrrrro...', '...oorooooroo...', '...o......o.....', '................']]
};
const YZU_PAL = {
  bifang: { o: OUT, b: '#3a8a8a', r: '#d83a2a', e: '#1a1a22', w: '#f4f0e6', k: '#c8402a' },
  gudiao: { o: OUT, b: '#6a4a32', B: '#8a6a44', e: '#e8c040', y: '#d8a040', h: '#e0d4b8' },
  ash: { o: OUT, g: '#a39a88', G: '#6a6458', e: '#e8501a' },
  rat: { o: OUT, r: '#c8402a', R: '#e8704a', e: '#1a1a22', p: '#e88aa0', f: '#ff8a2a', F: '#ffd060' }
};
const YZU_SPRC = {};
function yzuSprite(id, now) {
  const fs = YZU_SPR[id], f = fs.length > 1 ? ((now / 420) | 0) % fs.length : 0, key = id + f;
  if (!YZU_SPRC[key]) { const [c, g] = mkc(16, 16); PX(g, fs[f].map(r => r.slice(0, 16)), YZU_PAL[id], 0, 0); YZU_SPRC[key] = c; }
  return YZU_SPRC[key];
}
Object.assign(FOE_SPR, { yzu_bifang: { yzu: 'bifang' }, yzu_gudiao: { yzu: 'gudiao' }, yzu_ash: { yzu: 'ash' }, yzu_rat: { yzu: 'rat' } });
{ const CS0 = charSprite; charSprite = function (look, back) { if (look && look.yzu) return yzuSprite(look.yzu, performance.now()); return CS0(look, back); }; }

/* ---------- 物品圖示（16×16） ---------- */
const YZU_IC = {
  yzu_ore: (g) => { blob(g, 8, 9, 6.5, 5.5, 3260, ['#200a04', '#6a2a14', '#a8442a', '#d0602a']); R(g, '#5ae0b8', 5, 7, 2, 2); R(g, '#1a7a60', 9, 10, 3, 2); R(g, '#ff9a5a', 6, 5, 2, 1); R(g, '#fff0d8', 7, 5, 1, 1); },
  yzu_ingot: (g) => { R(g, OUT, 2, 6, 12, 7); R(g, '#a8442a', 3, 7, 10, 5); R(g, '#e07a42', 3, 7, 10, 2); R(g, '#ffc08a', 4, 7, 4, 1); R(g, '#6a2a14', 3, 11, 10, 1); R(g, OUT, 4, 4, 8, 3); R(g, '#d0602a', 5, 5, 6, 1); },
  yzu_sulfur: (g) => { for (const [x, y, s] of [[3, 8, 4], [8, 5, 5], [9, 10, 4]]) { R(g, OUT, x - 1, y - 1, s + 2, s + 1); R(g, '#d8c030', x, y, s, s - 1); R(g, '#fff090', x, y, s - 2, 1); R(g, '#9a8a20', x + s - 1, y + 1, 1, s - 2); } },
  yzu_cake: (g) => { blob(g, 8, 9, 6.5, 4.5, 3262, ['#3a2a1a', '#7a6040', '#a8885a', '#c8a878']); for (const [x, y] of [[5, 8], [9, 7], [10, 10], [6, 11]]) R(g, '#4a4440', x, y, 1, 1); R(g, '#8a8274', 4, 6, 6, 1); },
  yzu_obsid: (g) => { R(g, OUT, 4, 2, 8, 12); R(g, '#16121e', 5, 3, 6, 10); R(g, '#2e2840', 5, 3, 3, 10); R(g, '#a890e8', 6, 4, 1, 6); R(g, '#e0d8ff', 6, 4, 1, 2); R(g, OUT, 3, 6, 2, 6); R(g, OUT, 11, 5, 2, 7); },
  yzu_cloth: (g) => { R(g, OUT, 2, 3, 12, 11); R(g, '#e8e2d0', 3, 4, 10, 9); R(g, '#c8c0a8', 3, 10, 10, 3); for (let x = 4; x < 13; x += 3) R(g, '#d8a060', x, 5, 1, 7); R(g, '#ff8a2a', 12, 3, 2, 2); },
  yzu_robe: (g) => { R(g, OUT, 3, 2, 10, 13); R(g, '#e8e2d0', 4, 3, 8, 11); R(g, OUT, 1, 3, 3, 7); R(g, OUT, 12, 3, 3, 7); R(g, '#d8d0b8', 2, 4, 1, 5); R(g, '#d8d0b8', 13, 4, 1, 5); R(g, '#c83a1a', 7, 3, 2, 11); R(g, '#e8a040', 4, 9, 8, 1); },
  yzu_lamp: (g) => { R(g, OUT, 7, 0, 2, 3); R(g, OUT, 4, 3, 8, 11); R(g, '#c87a3a', 5, 4, 6, 9); R(g, '#ffd060', 6, 5, 4, 7); R(g, '#ff7a1a', 7, 7, 2, 4); R(g, '#fff4c0', 7, 8, 1, 2); R(g, '#8a4a22', 4, 3, 8, 1); R(g, '#8a4a22', 4, 13, 8, 1); },
  yzu_ember: (g) => { YZU_IC.yzu_lamp(g); R(g, '#1a1416', 5, 4, 2, 2); R(g, '#e8501a', 5, 4, 1, 1); },
  yzu_water: (g) => { R(g, OUT, 6, 1, 4, 3); R(g, '#8a6a44', 7, 2, 2, 1); blob(g, 8, 10, 5.5, 5, 3264, ['#2a2a2a', '#6a4a2a', '#8a6440', '#a8845a']); R(g, '#7ab8d8', 6, 9, 2, 3); R(g, '#c8e8f8', 6, 9, 1, 1); },
  yzu_coal: (g) => { for (const [x, y] of [[3, 7], [8, 5], [8, 10], [11, 8]]) { R(g, OUT, x - 1, y - 1, 5, 5); R(g, '#1a1616', x, y, 3, 3); R(g, '#4a4242', x, y, 1, 1); } R(g, '#e8501a', 9, 11, 1, 1); },
  yzu_bone: (g) => { R(g, OUT, 2, 4, 12, 8); R(g, '#e0d4b8', 3, 5, 10, 6); R(g, '#f4ecd8', 3, 5, 4, 2); R(g, '#2a2226', 6, 5, 1, 4); R(g, '#2a2226', 7, 8, 3, 1); R(g, '#2a2226', 10, 6, 1, 3); R(g, '#8a6a3a', 3, 10, 10, 1); },
  yzu_pot: (g) => { R(g, OUT, 5, 1, 6, 3); R(g, '#c8603a', 6, 2, 4, 1); blob(g, 8, 9, 5.5, 5.5, 3266, ['#200a04', '#8a2a10', '#d0502a', '#ff9a5a']); R(g, OUT, 12, 6, 3, 2); R(g, '#d0502a', 13, 7, 2, 1); R(g, '#5ae0b8', 5, 11, 2, 1); },
  yzu_powder: (g) => { R(g, OUT, 4, 3, 8, 11); R(g, '#3a3434', 5, 4, 6, 9); R(g, '#1a1616', 5, 10, 6, 3); R(g, '#c83a1a', 5, 6, 6, 2); R(g, OUT, 6, 1, 4, 3); R(g, '#8a6a44', 7, 2, 2, 1); R(g, '#e8d040', 7, 6, 2, 1); },
  yzu_feather: (g) => { for (let i = 0; i < 10; i++) R(g, OUT, 3 + i, 11 - i, 3, 3); for (let i = 0; i < 10; i++) { R(g, i % 3 ? '#3a8a8a' : '#d83a2a', 4 + i, 11 - i, 1, 1); R(g, '#2a6a6a', 4 + i, 12 - i, 1, 1); } R(g, '#f4f0e6', 2, 13, 2, 1); }
};
{ const I0 = itemIcon16, YC = new Map(); itemIcon16 = function (id) {
  const ic = ITEMS[id] && ITEMS[id].ic; if (!ic || !YZU_IC[ic]) return I0(id);
  if (!YC.has(ic)) { const [c, g] = mkc(16, 16); YZU_IC[ic](g); YC.set(ic, c); }
  return YC.get(ic);
}; }

/* ---------- 畫面特效 ---------- */
let YZU_GLOW = null;
function yzuGlowSpr() {   // 一張畫好的紅光（每格熔岩畫一張，不每格建漸層）
  if (YZU_GLOW) return YZU_GLOW;
  const [c, g] = mkc(64, 64), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,110,30,.9)'); gr.addColorStop(.5, 'rgba(255,70,20,.35)'); gr.addColorStop(1, 'rgba(255,60,10,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return (YZU_GLOW = c);
}
function yanzhouFx(now, x0, y0, x1, y1, na, post) {
  const wx = wxNow(), rain = wx === 'heavyfog';
  if (!post) {
    // 灰濛：白天偏黃，夜裡淡一點；灰雨時更濃
    R(vg, `rgba(170,150,110,${(rain ? .36 : .12) * (1 - na * .5)})`, 0, 0, VW, VH);
    if (rain) {   // 灰雨：四周灰得看不清
      const gr = vg.createRadialGradient(VW / 2, VH / 2, Math.min(VW, VH) * .22, VW / 2, VH / 2, Math.max(VW, VH) * .62);
      gr.addColorStop(0, 'rgba(120,110,95,0)'); gr.addColorStop(1, `rgba(110,100,86,${.75 - na * .3})`); vg.fillStyle = gr; vg.fillRect(0, 0, VW, VH);
    }
    const n = rain ? 260 : 80, SW = VW + 32, SH = VH + 32, wrap = (v, m) => ((v % m) + m) % m - 16;
    for (let i = 0; i < n; i++) {
      const sp = (rain ? .05 : .018) * (.7 + h2(i, 3, 3270) * .6), fy = h2(i, 2, 3270) * SH + now * sp - camy, y = Math.round(wrap(fy, SH));
      const x = Math.round(wrap(h2(i, 1, 3270) * SW - camx - fy * .2 + Math.sin(now / 1100 + i * 1.3) * 4, SW)), near = h2(i, 4, 3270) < .25;
      R(vg, near ? `rgba(110,102,92,${.85 - na * .4})` : `rgba(200,190,170,${.75 - na * .3})`, x, y, near ? 2 : 1, near ? (rain ? 3 : 2) : 1);
    }
    return;
  }
  // 光影後：熔岩、火盆、祝火、地火的紅光（夜裡最亮；白天也透一點熱）
  const G0 = yzuGlowSpr(), base = .18 + na * .82;
  vg.globalCompositeOperation = 'lighter';
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const o = OB[K(x, y)], sx = x * 16 + 8 - camx, sy = y * 16 + 8 - camy;
    if (o === O.YZU_LAVA) { if ((x + y) % 2) continue; vg.globalAlpha = base * (.55 + Math.sin(now / 600 + x * .7) * .1); vg.drawImage(G0, sx - 32, sy - 32); }
    else if (o === O.YZU_FIREBOWL || o === O.YZU_FURNACE || o === O.YZU_FLAME || o === O.YZU_HEARTH) { vg.globalAlpha = na * .8; vg.drawImage(G0, sx - 24, sy - 34, 48, 48); }
    else if (o === O.YZU_ETERNAL || o === O.YZU_ALTAR) { vg.globalAlpha = (.25 + na * .75) * (.9 + Math.sin(now / 240) * .1); vg.drawImage(G0, sx - 56, sy - 72, 112, 112); }
    else if (o === O.YZU_CAVE) { vg.globalAlpha = na * .6; vg.drawImage(G0, sx - 32, sy - 30); }
  }
  vg.globalAlpha = 1; vg.globalCompositeOperation = 'source-over';
  if (typeof yzuHud === 'function') yzuHud(now);
}
// 畫面上方正中兩條：熱（0–100）、護送中的火種（0–100）
function yzuBar(x, y, ic, v, cols, label) {
  const bx = x + 34, bw = 38;
  R(vg, 'rgba(13,20,26,.78)', x, y, 74, 13); R(vg, '#0d141a', bx, y + 4, bw, 5);
  const c = v >= 70 ? cols[2] : v >= 40 ? cols[1] : cols[0]; R(vg, c, bx, y + 4, Math.round(bw * clamp(v, 0, 100) / 100), 5);
  if (ic === 'fire') { R(vg, '#2a1a12', x + 3, y + 10, 9, 2); yzuFlame(vg, x + 7, y + 10, 10, ((NOW / 300) | 0) % 2); } else vg.drawImage(itemIcon16(ic), x, y - 1, 14, 14);
  if (label) { vg.font = '8px sans-serif'; vg.textBaseline = 'alphabetic'; vg.fillStyle = '#e8e2d0'; vg.fillText(label, x + 15, y + 10); }
}
// 朱雀兵的紅甲：小人的甲片是固定的鐵色，look 帶 zqRed 的把身上（第 9 列以下）的鐵色換成朱紅
{ const D0 = chDraw; chDraw = function (look, back) {
  const r = D0(look, back); if (!look || !look.zqRed || r.yzuRed) return r; r.yzuRed = 1;
  const c = r.c, g = c.getContext('2d'), im = g.getImageData(0, 9, c.width, c.height - 9), d = im.data;
  for (let i = 0; i < d.length; i += 4) { if (d[i] === 195 && d[i + 1] === 199 && d[i + 2] === 212) { d[i] = 200; d[i + 1] = 64; d[i + 2] = 46; } else if (d[i] === 142 && d[i + 1] === 146 && d[i + 2] === 163) { d[i] = 138; d[i + 1] = 42; d[i + 2] = 30; } }
  g.putImageData(im, 0, 9); return r;
}; }
