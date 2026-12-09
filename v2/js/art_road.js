'use strict';
/* V2-CA 官道西段的畫：地面六種（官道黃土、荒坡枯草、夯土、石板、亂石灘、淺灘）整張逐像素畫；物件（石橋欄與橋拱、十里亭的柱子、石桌石凳、里碑、拴馬樁、
 * 稅告示、路障、天星騾車、乘黃車與候車牌、茶爐、碎磚、烽燧、封死的關門、名冊牆、刻字石、破曉旗、藥攤、拒馬、空募兵榜、菜畦、草垛、水槽）；
 * 關牆（O.WALL_T，原本沒用到的城牆）換成青黑的石色、長苔與水痕；畫面特效（關外的紅霧、牆頭的旗、夜巡的提燈）。
 * 畫法照 art.js（俯視、16×16、左上受光、不畫屋頂）。色調：官道黃土、關城青黑、破曉旗赭紅、乘黃車土黃。 */
Object.assign(G, { LOESS: 20, STEPPE: 21, TAMP: 22, FLAG: 23, SCREE: 24, FORD: 25 });
Object.assign(O, { PARAPET: 160, PILLAR: 161, STABLE: 162, STOOL: 163, MILE: 164, HITCH: 165, NOTICE: 166, BOOM: 167, MULECART: 168, COACH: 169,
  CSIGN: 170, STOVE: 171, RUBBLE: 172, BEACON: 173, SGATE: 174, ROSTER: 175, CARVE: 176, FLAGSTAND: 177, MEDSTALL: 178, CHEVAL: 179,
  DBOARD: 180, ARCH: 181, SPROUT: 182, HAY: 183, TROUGH: 184 });
(function () {
  const d = (id, n, b, l, t, s) => { ODEF[id] = { n, b: !!b, s: !!s, l: l || 0, t: t || '' }; };
  d(O.PARAPET, '石欄', 1, 0, '橋欄是整塊青石鑿的，扶手被人摸得發亮。'); d(O.PILLAR, '亭柱', 1, 0, '十里亭的柱子，朱漆剝得只剩柱腳一圈。亭頂早就沒了。');
  d(O.STABLE, '石桌', 1, 0, '石桌上刻著一副棋盤，棋子不知道被誰拿走了。'); d(O.STOOL, '石凳', 0, 0, '石凳坐上去冰涼。');
  d(O.MILE, '里碑', 1); d(O.HITCH, '拴馬樁', 1, 0, '拴馬樁上的鐵環磨得發亮，一匹馬也沒有。');
  d(O.NOTICE, '告示', 1); d(O.BOOM, '路障', 1, 0, '紅白相間的橫桿架在路邊，平常不放下來。');
  d(O.MULECART, '天星騾車', 1); d(O.COACH, '乘黃車', 1); d(O.CSIGN, '候車牌', 1);
  d(O.STOVE, '茶爐', 1, 2, '泥爐上坐著一把大銅壺，壺嘴冒著白氣。'); d(O.RUBBLE, '碎磚瓦', 0, 0, '塌下來的磚瓦，沒人收拾。');
  d(O.BEACON, '烽燧', 1); d(O.SGATE, '封死的關門', 1, 0, '', 1); d(O.ROSTER, '名冊牆', 1); d(O.CARVE, '刻字石', 1);
  d(O.FLAGSTAND, '破曉旗', 1, 0, '赭紅的破曉軍旗，旗角被風扯得起了毛邊。'); d(O.MEDSTALL, '藥攤', 1, 0, '一塊草蓆上擺著藥包、藥罐，還有一把小秤。');
  d(O.CHEVAL, '拒馬', 1, 0, '削尖的木樁交叉綁成拒馬，擺在關門兩邊。'); d(O.DBOARD, '募兵榜', 1);
  d(O.ARCH, '橋拱', 1); d(O.SPROUT, '菜畦', 0, 0, '難民在路邊開的一小塊菜地，種的是蘿蔔和蔥。');
  d(O.HAY, '草垛', 1, 0, '堆得歪歪斜斜的乾草，底下有老鼠的窩。'); d(O.TROUGH, '水槽', 1, 0, '石槽裡的水結了一層灰，很久沒有牲口來喝了。');
})();
// 關牆：原本沒用到的城牆（WALL_T）換成青黑的石色；牆面補上苔與水痕
Object.assign(WALLPAL[O.WALL_T], { top: '#4c525e', top2: '#626a78', top3: '#30353f', face: '#566070', face2: '#3e4654' });
{
  const dw = drawWall;
  drawWall = function (g, type, sx, sy, tx, ty, southWall, win) {
    dw(g, type, sx, sy, tx, ty, southWall, win);
    if (type !== O.WALL_T) return;
    const H = (i) => h2(tx, ty, 640 + i);
    // 牆頂鋪石板：錯縫的接縫，一眼看得出是牆頂的走道、不是一條暗水溝
    const th = southWall ? 24 : 8;
    for (let r = 0; r * 4 < th; r++) {
      const y = sy - 8 + r * 4; if (r) R(g, WALLPAL[O.WALL_T].top3, sx, y, 16, 1);
      R(g, WALLPAL[O.WALL_T].top3, sx + ((r + ty) % 2 ? 4 : 11), y + 1, 1, 3); R(g, WALLPAL[O.WALL_T].top2, sx + ((r + ty) % 2 ? 5 : 12), y + 1, 2, 1);
    }
    if (H(0) < .5) R(g, '#4f6a46', sx + (H(1) * 12 | 0), sy - 8 + (H(2) * 6 | 0), 3, 1);   // 牆頂的苔
    if (!southWall) {
      if (H(3) < .6) { const x = sx + 1 + (H(4) * 13 | 0); R(g, 'rgba(20,24,34,.35)', x, sy + 1, 1, 8 + (H(5) * 7 | 0)); R(g, 'rgba(20,24,34,.2)', x + 1, sy + 3, 1, 6); }   // 水痕
      if (H(6) < .45) { const x = sx + (H(7) * 11 | 0); R(g, '#4a6440', x, sy + 13, 4, 2); R(g, '#5e7a4e', x + 1, sy + 13, 2, 1); }   // 牆腳的苔
    }
  };
}
BSIGN.dy_market = 'star'; BSIGN.dy_smith = 'sword'; BSIGN.dy_inn = 'ale'; BSIGN.dy_board = 'halberd'; BSIGN.dy_tower = 'halberd';

/* ---------- 地面（render.js renderGround 在 groundPass 之後叫；drawGround 碰到 ≥ G.MUD 的跳過） ---------- */
const RDC = {
  [G.LOESS]: ['#8e7448', '#9c8152', '#a98d5c', '#b69a66', '#c6ab78'],
  [G.STEPPE]: ['#6e6a44', '#7c774c', '#8a8456', '#999160', '#aaa26e'],
  [G.TAMP]: ['#6e604e', '#7a6b57', '#857560', '#91816a'],
  [G.FLAG]: ['#6c6e78', '#7a7c86', '#888a94', '#9a9ca6', '#adafb8'],
  [G.SCREE]: ['#4e3a36', '#5e4640', '#6e524a', '#7e5e54', '#8e6c5e'],
  [G.FORD]: ['#4a6472', '#557282', '#62808e', '#78949e']
};
const STEPPESEASON = [['#5e6e40', '#6a7a48', '#788852', '#87965c', '#9aa86a'], null, ['#7a6c42', '#887a4a', '#988852', '#a8965c', '#baa66a'], ['#7c7c78', '#8a8a86', '#989894', '#a8a8a4', '#c0c2c0']];
const RDRANK = { [G.FORD]: 0, [G.SCREE]: 1, [G.STEPPE]: 2, [G.LOESS]: 3, [G.TAMP]: 3, [G.FLAG]: -1 };
const isRoadG = (g) => g >= G.LOESS && g <= G.FORD;
function roadGround(g) {
  const W = MW * 16, img = g.getImageData(0, 0, W, MH * 16), dd = img.data, rgbc = {};
  const col = (hex) => rgbc[hex] || (rgbc[hex] = rgb(hex));
  const stp = STEPPESEASON[SEASON] || RDC[G.STEPPE];
  const NB = [[0, -1], [1, 0], [0, 1], [-1, 0], [1, -1], [1, 1], [-1, 1], [-1, -1]];
  const dist = (n, i, j) => [j + .5, 15.5 - i, 15.5 - j, i + .5, Math.hypot(15.5 - i, j + .5), Math.hypot(15.5 - i, 15.5 - j), Math.hypot(i + .5, 15.5 - j), Math.hypot(i + .5, j + .5)][n];
  const put = (px, py, c, k) => { const o = (py * W + px) * 4; dd[o] = c[0] * k; dd[o + 1] = c[1] * k; dd[o + 2] = c[2] * k; dd[o + 3] = 255; };
  const shadeAt = (t, px, py) => {
    const n = vnoise(px / 8, py / 8, 602) * .6 + vnoise(px / 3, py / 3, 603) * .4, r = h2(px, py, 604);
    if (t === G.LOESS) { let i = n < .38 ? 1 : n < .58 ? 2 : 3; if (vnoise(px / 16, py / 1.6, 605) > .74) i--; if (r > .985) i = 4; if (r < .01) i = 0; return col(RDC[t][Math.max(0, i)]); }
    if (t === G.STEPPE) { const b = vnoise(px / 1.3, py / 4.2, 606), m = vnoise(px / 12, py / 12, 607); let i = m < .45 ? 1 : 2; if (b > .66) i++; if (b < .3) i--; if (r > .985) i = 4; return col(stp[clamp(i, 0, 4)]); }
    if (t === G.TAMP) { let i = n < .4 ? 1 : n < .62 ? 2 : 3; if (((py >> 2) + (h2(px >> 4, py >> 2, 608) * 3 | 0)) % 5 === 0 && r < .5) i = Math.max(0, i - 1); if (r > .99) i = 0; return col(RDC[t][i]); }
    if (t === G.SCREE) { const s = vnoise(px / 2.6, py / 2.6, 609); let i = s < .3 ? 0 : s < .5 ? 1 : s < .68 ? 2 : s < .84 ? 3 : 4; return col(RDC[t][i]); }
    if (t === G.FORD) { const s = vnoise(px / 2.2, py / 2.2, 610); if (s > .78) return col(s > .86 ? '#a6a294' : '#8a8678'); let i = n < .4 ? 0 : n < .6 ? 1 : 2; if (vnoise(px / 10, py / 2, 611) > .8) i = 3; return col(RDC[t][i]); }
    return col(RDC[G.FLAG][2]);
  };
  for (let ty = 0; ty < MH; ty++) for (let tx = 0; tx < MW; tx++) {
    const t = GR[K(tx, ty)]; if (!isRoadG(t)) continue;
    const nb = NB.map(([dx, dy]) => inb(tx + dx, ty + dy) ? GR[K(tx + dx, ty + dy)] : t);
    if (t === G.FLAG) { flagTile(put, col, tx, ty, nb); continue; }
    for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
      const px = tx * 16 + i, py = ty * 16 + j, T = 2 + 6 * vnoise(px / 5.1, py / 5.1, 612);
      let eff = t, wetD = 99;
      for (let n = 0; n < 8; n++) {
        const nt = nb[n]; if (nt === t) continue; const dm = dist(n, i, j);
        if (nt === G.WATER || nt === G.FORD) wetD = Math.min(wetD, dm);
        if (!(nt in RDRANK) || RDRANK[nt] < 0) continue;
        if (RDRANK[nt] > RDRANK[eff] && dm < T) eff = nt;   // 高的吃進低的（土蓋草、草蓋石灘）
      }
      let c = shadeAt(eff, px, py), k = 1;
      if (eff !== G.FORD && wetD < 4) k = .72 + wetD * .06;   // 水邊的土是濕的
      put(px, py, c, k);
    }
  }
  g.putImageData(img, 0, 0);
  // 點綴：官道的車轍與碎石、荒坡的草叢、亂石灘的大石與白骨、夯土的腳印、淺灘的波紋
  for (let ty = 0; ty < MH; ty++) for (let tx = 0; tx < MW; tx++) {
    const t = GR[K(tx, ty)], px = tx * 16, py = ty * 16, H = (i) => h2(tx, ty, 620 + i);
    if (t === G.LOESS) {
      if (ROAD[K(tx, ty)] && GR[K(tx, ty - 1)] === G.LOESS && GR[K(tx, ty + 1)] === G.LOESS) for (const yy of [4, 11]) { R(g, 'rgba(84,64,38,.35)', px, py + yy, 16, 2); R(g, 'rgba(210,186,140,.25)', px, py + yy + 2, 16, 1); }   // 車轍
      if (H(0) < .35) { const x = px + 2 + (H(1) * 11 | 0), y = py + 2 + (H(2) * 11 | 0); R(g, '#d8c08e', x, y, 2, 1); R(g, '#7a6240', x, y + 1, 2, 1); }
      if (SEASON === 3 && H(3) < .3) { const x = px + 1 + (H(4) * 11 | 0), y = py + 1 + (H(5) * 13 | 0); R(g, '#e0e6ea', x, y, 3, 1); R(g, '#c2ccd4', x + 1, y + 1, 2, 1); }
    } else if (t === G.STEPPE) for (let q = 0; q < 2; q++) {
      if (H(q * 5) > (q ? .3 : .55)) continue;
      const x = px + 1 + (H(q * 5 + 1) * 12 | 0), y = py + 2 + (H(q * 5 + 2) * 10 | 0);
      R(g, stp[1], x, y + 1, 1, 3); R(g, stp[4], x + 1, y - 1, 1, 4); R(g, stp[3], x + 2, y, 1, 3); R(g, stp[0], x, y + 3, 3, 1);
    } else if (t === G.SCREE) {
      for (let q = 0; q < 2; q++) { if (H(10 + q) > .5) continue; const x = px + 1 + (H(12 + q) * 10 | 0), y = py + 2 + (H(14 + q) * 9 | 0), w = 3 + (H(16 + q) * 3 | 0);
        R(g, OUT, x - 1, y - 1, w + 2, 4); R(g, '#7e5e54', x, y, w, 2); R(g, '#a07a6a', x, y, w - 1, 1); R(g, '#3e2c28', x, y + 2, w, 1); }
      if (H(18) < .06) { const x = px + 3 + (H(19) * 8 | 0), y = py + 5 + (H(20) * 6 | 0); R(g, '#d8cfb8', x, y, 4, 1); R(g, '#a89f8a', x, y + 1, 4, 1); R(g, '#d8cfb8', x - 1, y - 1, 1, 1); }
    } else if (t === G.TAMP) {
      if (H(21) < .12) { const x = px + 3 + (H(22) * 8 | 0), y = py + 3 + (H(23) * 8 | 0); R(g, '#5a4e40', x, y, 2, 1); R(g, '#5a4e40', x + 3, y + 3, 2, 1); }
      if (H(24) < .15) { const x = px + 2 + (H(25) * 11 | 0), y = py + 2 + (H(26) * 11 | 0); R(g, '#a89880', x, y, 2, 1); }
    } else if (t === G.FORD) {
      if (H(27) < .4) { const x = px + 2 + (H(28) * 9 | 0), y = py + 3 + (H(29) * 10 | 0); R(g, 'rgba(210,228,236,.45)', x, y, 5, 1); R(g, 'rgba(210,228,236,.25)', x + 1, y + 1, 3, 1); }
    }
  }
  // 石橋南面的影子：橋下那一格水
  for (let ty = 1; ty < MH; ty++) for (let tx = 0; tx < MW; tx++) if (GR[K(tx, ty)] === G.WATER && GR[K(tx, ty - 1)] === G.FLAG && OB[K(tx, ty)] !== O.ARCH) R(g, 'rgba(10,16,24,.35)', tx * 16, ty * 16, 16, 4);
}
// 石板：大小兩種板，縫是暗灰；靠外的邊緣一圈磨圓
function flagTile(put, col, tx, ty, nb) {
  const F = RDC[G.FLAG], big = h2(tx, ty, 630) > .5;
  for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
    const px = tx * 16 + i, py = ty * 16 + j;
    const sx = big ? (i < 8 ? 0 : 1) : (j < 8 ? (i < 10 ? 0 : 1) : (i < 6 ? 2 : 3)), sy = big ? (j < 9 ? 0 : 1) : 0;
    const seam = big ? (i === 7 || j === 8 || i === 15 || j === 15) : (j === 7 || j === 15 || (j < 8 ? i === 9 || i === 15 : i === 5 || i === 15));
    let c = col(F[1 + ((h2(tx * 4 + sx, ty * 4 + sy, 631) * 3) | 0)]), k = 1;
    if (seam) c = col('#4e505a');
    else { if (h2(px, py, 632) > .93) k = .9; if (h2(px, py, 633) > .985) c = col(F[4]); }
    if (nb[0] !== G.FLAG && j === 0) c = col(F[4]);
    put(px, py, c, k);
  }
}

/* ---------- 物件 ---------- */
function buildRoadSprites() {
  const shadow = (g, x, y, w) => { R(g, 'rgba(20,16,30,.2)', x + 1, y, w - 2, 1); R(g, 'rgba(20,16,30,.26)', x, y + 1, w, 1); };
  const stone = ['#5c5e68', '#7a7c86', '#9a9ca6', '#b8bac2'];
  const wood = ['#4a3322', '#6e4a33', '#8a6145', '#a87a54'];
  // 石欄：兩頭石柱，中間一條扶手
  defObj(O.PARAPET, 16, 20, 1, 1, (g) => {
    shadow(g, 0, 18, 16);
    R(g, OUT, 0, 8, 16, 11); R(g, stone[1], 0, 9, 16, 9); R(g, stone[2], 0, 9, 16, 2); R(g, stone[0], 0, 16, 16, 2);
    for (const x of [0, 12]) { R(g, OUT, x, 4, 4, 15); R(g, stone[1], x + 1, 5, 2, 13); R(g, stone[3], x + 1, 5, 2, 2); R(g, stone[0], x + 3, 6, 1, 12); }
    R(g, stone[0], 6, 12, 3, 1);
  });
  // 亭柱：石礎，柱身朱漆剝落，柱頂一截斷樑
  defObj(O.PILLAR, 16, 36, 2, 1, (g, v) => {
    shadow(g, 2, 34, 12);
    R(g, OUT, 2, 29, 12, 6); R(g, stone[1], 3, 30, 10, 4); R(g, stone[3], 3, 30, 10, 1); R(g, stone[0], 3, 33, 10, 1);
    R(g, OUT, 4, 3, 8, 27); R(g, '#7a3a2e', 5, 4, 6, 26); R(g, '#9a4a3a', 5, 4, 2, 26); R(g, '#5a2a22', 10, 4, 1, 26);
    for (let y = 5; y < 27; y += 3) if (h2(y, v, 650) > .4) R(g, '#8a7a62', 6 + (h2(y, v, 651) * 4 | 0), y, 2, 2);   // 剝漆露出木頭
    R(g, '#b85a44', 5, 24, 6, 5); R(g, '#7a3a2e', 5, 28, 6, 1);
    R(g, OUT, v ? 0 : 3, 0, v ? 13 : 13, 5); R(g, wood[2], v ? 1 : 4, 1, 11, 3); R(g, wood[3], v ? 1 : 4, 1, 11, 1);
  });
  defObj(O.STABLE, 16, 18, 1, 1, (g) => {
    shadow(g, 1, 16, 14);
    R(g, OUT, 5, 9, 6, 8); R(g, stone[0], 6, 10, 4, 6);
    for (let y = 2; y < 11; y++) { const w = Math.round(Math.sqrt(1 - ((y - 6.5) / 4.6) ** 2) * 7.5); R(g, OUT, 8 - w - 1, y, (w + 1) * 2, 1); R(g, y < 4 ? stone[3] : stone[2], 8 - w, y, w * 2, 1); }
    for (let i = 0; i < 4; i++) { R(g, stone[1], 4 + i * 2, 5, 1, 4); } R(g, stone[1], 4, 7, 8, 1);   // 棋盤刻線
  });
  defObj(O.STOOL, 16, 12, 1, 1, (g) => {
    shadow(g, 3, 10, 10); R(g, OUT, 3, 2, 10, 9); R(g, stone[1], 4, 3, 8, 7); R(g, stone[3], 4, 3, 8, 2); R(g, stone[0], 4, 8, 8, 2);
  });
  // 里碑：圓頭石碑，刻「十里」
  defObj(O.MILE, 16, 28, 1, 1, (g) => {
    shadow(g, 1, 26, 14);
    R(g, OUT, 3, 4, 10, 22); R(g, OUT, 4, 2, 8, 2); R(g, '#8a8676', 4, 4, 8, 21); R(g, '#8a8676', 5, 3, 6, 1); R(g, '#aaa694', 4, 4, 2, 20); R(g, '#6a665a', 11, 5, 1, 20);
    R(g, '#4a463e', 7, 8, 3, 1); R(g, '#4a463e', 8, 7, 1, 4);    // 十
    R(g, '#4a463e', 6, 14, 5, 1); R(g, '#4a463e', 6, 14, 1, 5); R(g, '#4a463e', 10, 14, 1, 5); R(g, '#4a463e', 6, 16, 5, 1); R(g, '#4a463e', 6, 18, 5, 1); R(g, '#4a463e', 8, 14, 1, 7);   // 里
    R(g, '#5f7a4a', 3, 22, 3, 3); R(g, '#4a463e', 2, 24, 12, 2);
  });
  // 拴馬樁：木樁頂上一個鐵環
  defObj(O.HITCH, 16, 22, 2, 1, (g, v) => {
    shadow(g, 4, 20, 8);
    R(g, OUT, 6, 4, 5, 17); R(g, wood[2], 7, 5, 3, 15); R(g, wood[3], 7, 5, 1, 15); R(g, wood[1], 9, 5, 1, 15); R(g, wood[3], 7, 4, 3, 1);
    R(g, OUT, 9, 8, 5, 5); R(g, '#9a9ca6', 10, 9, 3, 3); R(g, OUT, 11, 10, 1, 1); R(g, '#d0d2da', 10, 9, 1, 1);
    if (v) { R(g, '#8a7a52', 4, 14, 3, 1); R(g, '#8a7a52', 3, 15, 2, 4); }   // 斷繩
  });
  // 稅告示：木框上貼著兩張告示，一張新的蓋紅印
  defObj(O.NOTICE, 16, 28, 1, 1, (g) => {
    shadow(g, 1, 26, 14);
    for (const x of [2, 12]) { R(g, OUT, x, 10, 3, 17); R(g, wood[2], x + 1, 11, 1, 15); }
    R(g, OUT, 0, 2, 16, 13); R(g, wood[1], 1, 3, 14, 11); R(g, wood[2], 1, 3, 14, 1);
    R(g, '#e6dcc0', 2, 4, 6, 9); R(g, '#c8bc9c', 2, 12, 6, 1); for (let y = 5; y < 11; y += 2) R(g, '#5a5040', 3, y, 4, 1); R(g, '#c03a2e', 5, 10, 2, 2);
    R(g, '#cfc19a', 9, 5, 5, 7); for (let y = 6; y < 11; y += 2) R(g, '#7a6e58', 10, y, 3, 1); R(g, '#9a8a6a', 12, 11, 2, 1);
  });
  // 路障：兩個木架撐著一根紅白相間的橫桿（寬兩格）
  defObj(O.BOOM, 32, 20, 1, 1, (g) => {
    shadow(g, 1, 18, 30);
    for (const x of [2, 26]) { R(g, OUT, x, 8, 4, 11); R(g, wood[1], x + 1, 9, 2, 9); R(g, OUT, x - 1, 17, 6, 2); }
    R(g, OUT, 0, 5, 32, 5); for (let x = 1; x < 31; x++) R(g, ((x >> 2) & 1) ? '#e8e0d0' : '#b8342a', x, 6, 1, 3); R(g, 'rgba(255,255,255,.35)', 1, 6, 30, 1);
  });
  // 天星騾車：板車上堆著貨箱、麻包，插一面藍底金星的小旗；車轅靠在地上（寬兩格）
  defObj(O.MULECART, 32, 30, 1, 2, (g, v, f) => {
    shadow(g, 1, 28, 30);
    R(g, OUT, 1, 14, 28, 11); R(g, wood[2], 2, 15, 26, 8); R(g, wood[3], 2, 15, 26, 1); R(g, wood[1], 2, 22, 26, 1);
    for (const x of [3, 21]) { R(g, OUT, x, 20, 8, 9); R(g, '#3a2a1e', x + 1, 21, 6, 7); R(g, wood[2], x + 3, 21, 2, 7); R(g, '#9a9ca6', x + 3, 24, 2, 1); }   // 輪子
    R(g, OUT, 28, 19, 4, 3); R(g, wood[1], 28, 20, 4, 1);   // 車轅
    R(g, OUT, 3, 7, 9, 9); R(g, '#8a6a42', 4, 8, 7, 7); R(g, '#a8845a', 4, 8, 7, 1); R(g, '#5a4028', 7, 8, 1, 7);   // 貨箱
    R(g, OUT, 12, 9, 8, 7); R(g, '#c8b48a', 13, 10, 6, 5); R(g, '#e0cea4', 13, 10, 3, 2); R(g, '#9a8662', 15, 13, 1, 2);   // 麻包
    R(g, OUT, 20, 10, 7, 6); R(g, '#7a8a9a', 21, 11, 5, 4); R(g, '#9aaab8', 21, 11, 5, 1);   // 油布包
    R(g, OUT, 24, 0, 2, 11); R(g, wood[1], 24, 1, 1, 10);
    R(g, OUT, 18 + f, 1, 7, 6); R(g, '#2f4a7a', 19 + f, 2, 5, 4); R(g, '#e8c45a', 21 + f, 3, 2, 2);   // 天星旗
  });
  // 乘黃車：土黃的車篷、兩個大輪；篷上畫著一匹乘黃（寬兩格）
  defObj(O.COACH, 32, 30, 1, 1, (g) => {
    shadow(g, 0, 28, 32);
    R(g, OUT, 1, 18, 30, 7); R(g, wood[1], 2, 19, 28, 4); R(g, wood[2], 2, 19, 28, 1);
    for (let y = 3; y < 19; y++) { const w = 13 - Math.round(Math.max(0, 6 - y) * .9); R(g, OUT, 16 - w - 1, y, (w + 1) * 2, 1); R(g, y < 7 ? '#e8c060' : y < 15 ? '#d0a040' : '#a87a2a', 16 - w, y, w * 2, 1); }
    R(g, '#f4d888', 5, 5, 20, 1); for (const x of [7, 13, 19, 25]) R(g, '#9a6e24', x, 6, 1, 12);   // 篷骨
    R(g, '#6a4a1a', 11, 10, 9, 1); R(g, '#6a4a1a', 12, 9, 2, 1); R(g, '#6a4a1a', 18, 9, 2, 1); R(g, '#6a4a1a', 12, 11, 1, 3); R(g, '#6a4a1a', 18, 11, 1, 3);   // 篷上的乘黃
    for (const x of [3, 21]) { R(g, OUT, x, 19, 9, 10); R(g, '#3a2a1e', x + 1, 20, 7, 8); R(g, wood[3], x + 4, 20, 1, 8); R(g, wood[3], x + 1, 23, 7, 1); R(g, '#c9a040', x + 4, 23, 1, 1); }
    R(g, OUT, 29, 21, 3, 3); R(g, wood[2], 29, 22, 3, 1);
  });
  // 候車牌：木柱掛一塊牌子，柱頂綁黃布條
  defObj(O.CSIGN, 16, 30, 1, 2, (g, v, f) => {
    shadow(g, 4, 28, 8);
    R(g, OUT, 6, 2, 4, 27); R(g, wood[2], 7, 3, 2, 25); R(g, wood[3], 7, 3, 1, 25);
    R(g, OUT, 9, 2 + f, 6, 3); R(g, '#e0b040', 9, 3 + f, 5, 1); R(g, '#c08a20', 12, 4 + f, 3, 1);
    R(g, OUT, 1, 9, 14, 11); R(g, '#e6d6a8', 2, 10, 12, 9); R(g, '#c8b888', 2, 18, 12, 1);
    R(g, '#8a5a1a', 4, 12, 8, 1); R(g, '#8a5a1a', 7, 11, 2, 6); R(g, '#8a5a1a', 4, 15, 8, 1);   // 車
  });
  // 茶爐：泥爐坐著銅壺，爐口的火
  defObj(O.STOVE, 16, 22, 1, 2, (g, v, f) => {
    shadow(g, 1, 20, 14);
    R(g, OUT, 2, 10, 12, 11); R(g, '#8a5a3a', 3, 11, 10, 9); R(g, '#a87050', 3, 11, 3, 9); R(g, '#6a4028', 12, 11, 1, 9);
    R(g, '#2a1a14', 5, 15, 6, 4); R(g, f ? '#f6b23c' : '#e8672e', 6, 16, 4, 3); R(g, '#fff1b0', 7, 17 + f, 2, 1);
    R(g, OUT, 3, 3, 10, 8); R(g, '#b07a3a', 4, 4, 8, 6); R(g, '#d8a058', 4, 4, 3, 2); R(g, OUT, 12, 5, 3, 2); R(g, '#b07a3a', 13, 5, 1, 1);
    R(g, 'rgba(240,240,240,.6)', 13 + f, 2 - f, 1, 2); R(g, 'rgba(240,240,240,.35)', 14 - f, 0, 1, 2);
  });
  defObj(O.RUBBLE, 16, 14, 3, 1, (g, v) => {
    for (let q = 0; q < 5; q++) { const x = 1 + (h2(q, v, 660) * 10 | 0), y = 3 + (h2(q, v, 661) * 7 | 0), w = 3 + (h2(q, v, 662) * 3 | 0), c = h2(q, v, 663) > .5;
      R(g, OUT, x - 1, y - 1, w + 2, 4); R(g, c ? '#9a6a4a' : '#6a6a74', x, y, w, 2); R(g, c ? '#b8805a' : '#8a8a94', x, y, w - 1, 1); }
  });
  // 烽燧：夯土台上的大火盆，燒得焦黑，早就不點了
  defObj(O.BEACON, 16, 24, 1, 1, (g) => {
    shadow(g, 0, 22, 16);
    R(g, OUT, 0, 12, 16, 11); R(g, '#7a6650', 1, 13, 14, 9); R(g, '#968066', 1, 13, 14, 2); for (let y = 15; y < 22; y += 3) R(g, '#5e4e3c', 1, y, 14, 1);
    R(g, OUT, 2, 4, 12, 9); R(g, '#3a3640', 3, 5, 10, 7); R(g, '#55525e', 3, 5, 10, 1); R(g, '#141216', 4, 6, 8, 3); R(g, '#4a3a30', 5, 7, 3, 1); R(g, '#6a5a4a', 9, 6, 2, 1);
  });
  // 封死的關門：鐵條釘死的厚木門（照牆的畫法，上面 8px 是牆頂）；三格各畫上、中、下
  defObj(O.SGATE, 16, 24, 3, 1, (g, v) => {
    R(g, WALLPAL[O.WALL_T].top, 0, 0, 16, 8); R(g, WALLPAL[O.WALL_T].top2, 0, 0, 2, 8);
    R(g, '#2a1c14', 0, 8, 16, 16); R(g, '#4a3222', 1, 8, 14, 16); for (const x of [4, 8, 12]) R(g, '#3a2618', x, 8, 1, 16);
    for (const y of [11, 19]) { R(g, '#55586a', 0, y, 16, 2); R(g, '#8a8c9a', 0, y, 16, 1); for (const x of [2, 7, 13]) R(g, '#c9ccd6', x, y, 1, 1); }
    for (let x = 0; x < 16; x++) R(g, '#55586a', x, 8 + ((x + v * 5) % 16), 1, 1);   // 斜釘的鐵條
    if (v === 1) { R(g, OUT, 6, 14, 4, 4); R(g, '#9a9ca6', 7, 15, 2, 2); }   // 鎖
  });
  OBJSPR[O.SGATE].oy = -8;
  // 名冊牆：釘在牆上的木板，寫滿名字的紙條層層疊疊
  defObj(O.ROSTER, 16, 26, 2, 1, (g, v) => {
    shadow(g, 0, 24, 16);
    R(g, OUT, 0, 2, 16, 22); R(g, wood[1], 1, 3, 14, 20); R(g, wood[2], 1, 3, 14, 1);
    for (let q = 0; q < 9; q++) { const x = 1 + (h2(q, v, 670) * 11 | 0), y = 4 + (h2(q, v, 671) * 15 | 0), old = h2(q, v, 672) > .5;
      R(g, old ? '#b8aa88' : '#e2d8bc', x, y, 3, 4); R(g, '#4a4030', x + 1, y + 1, 1, 2); }
  });
  // 刻字石：一塊立石，正面刻著兩行字
  defObj(O.CARVE, 16, 22, 1, 1, (g) => {
    shadow(g, 0, 20, 16);
    R(g, OUT, 1, 3, 14, 18); R(g, OUT, 3, 2, 9, 1); R(g, '#6a6c74', 2, 4, 12, 16); R(g, '#8a8c96', 2, 4, 3, 15); R(g, '#4e5058', 13, 5, 1, 15);
    for (let y = 6; y < 18; y += 2) { R(g, '#3a3c44', 6, y, 2, 1); R(g, '#3a3c44', 10, y, 2, 1); }
    R(g, '#5f7a4a', 2, 17, 4, 3);
  });
  // 破曉旗：旗杆、赭紅的旗，兩格擺動
  defObj(O.FLAGSTAND, 16, 40, 1, 2, (g, v, f) => {
    shadow(g, 3, 38, 10);
    R(g, OUT, 4, 34, 8, 5); R(g, stone[1], 5, 35, 6, 3); R(g, stone[3], 5, 35, 6, 1);
    R(g, OUT, 6, 1, 3, 35); R(g, wood[2], 7, 2, 1, 33); R(g, '#d8b45a', 6, 0, 3, 2);
    for (let y = 3; y < 15; y++) { const w = 7 - (f ? (y > 9 ? 1 : 0) : (y < 6 ? 1 : 0)), dx = f && y > 8 ? 1 : 0; R(g, OUT, 9 + dx, y, w, 1); R(g, y < 5 ? '#c8642e' : '#a8482a', 9 + dx, y, w - 1, 1); }
    R(g, '#f0d080', 11 + f, 7, 2, 3); R(g, '#f0d080', 10 + f, 8, 4, 1);   // 曉
  });
  // 藥攤：草蓆上擺著藥包、藥罐與小秤（寬兩格）
  defObj(O.MEDSTALL, 32, 20, 1, 1, (g) => {
    shadow(g, 1, 18, 30);
    R(g, OUT, 1, 8, 30, 11); R(g, '#b8a46a', 2, 9, 28, 9); for (let x = 2; x < 30; x += 3) R(g, '#9a8650', x, 9, 1, 9); R(g, '#d0bc80', 2, 9, 28, 1);
    for (const [x, c] of [[4, '#c8b48a'], [9, '#a8c08a'], [14, '#d0a8a0']]) { R(g, OUT, x - 1, 5, 6, 7); R(g, c, x, 6, 4, 5); R(g, '#6a5a40', x + 1, 6, 2, 1); }   // 藥包
    for (const x of [21, 25]) { R(g, OUT, x - 1, 3, 5, 9); R(g, '#7a5a3a', x, 4, 3, 7); R(g, '#a87a54', x, 4, 1, 6); R(g, '#d8c8a0', x, 3, 3, 1); }   // 藥罐
    R(g, '#c9a040', 18, 13, 6, 1); R(g, '#c9a040', 20, 10, 1, 3);   // 秤
  });
  // 拒馬：削尖的木樁交叉綁起來
  defObj(O.CHEVAL, 16, 18, 1, 1, (g) => {
    shadow(g, 0, 16, 16);
    for (let i = 0; i < 12; i++) { R(g, OUT, 1 + i, 4 + i, 3, 2); R(g, wood[2], 2 + i, 4 + i, 1, 1); R(g, OUT, 12 - i, 4 + i, 3, 2); R(g, wood[3], 13 - i, 4 + i, 1, 1); }
    R(g, OUT, 0, 9, 16, 3); R(g, wood[1], 1, 10, 14, 1); R(g, '#d8c8a0', 0, 3, 2, 2); R(g, '#d8c8a0', 14, 3, 2, 2);
  });
  // 募兵榜：空的木榜，只剩釘痕與撕剩的紙角
  defObj(O.DBOARD, 16, 28, 1, 1, (g) => {
    shadow(g, 1, 26, 14);
    for (const x of [2, 12]) { R(g, OUT, x, 10, 3, 17); R(g, wood[2], x + 1, 11, 1, 15); }
    R(g, OUT, 0, 2, 16, 13); R(g, wood[2], 1, 3, 14, 11); R(g, wood[3], 1, 3, 14, 1); R(g, '#a8482a', 1, 3, 14, 1);
    for (const [x, y] of [[3, 6], [9, 5], [6, 10], [12, 9]]) R(g, '#3a2618', x, y, 1, 1);
    R(g, '#d8ccb0', 3, 5, 2, 2); R(g, '#d8ccb0', 11, 9, 2, 1);
  });
  // 橋拱：石橋南面，一格寬兩格的拱（底下是黑水）
  defObj(O.ARCH, 32, 16, 1, 1, (g) => {
    R(g, stone[1], 0, 0, 32, 16); for (let y = 3; y < 16; y += 4) R(g, stone[0], 0, y, 32, 1);
    for (let y = 0; y < 16; y += 4) for (let x = (y >> 2) % 2 ? 4 : 0; x < 32; x += 8) R(g, stone[0], x, y, 1, 3);
    R(g, stone[3], 0, 0, 32, 1);
    for (let y = 4; y < 16; y++) for (let x = 3; x < 29; x++) { const dx = (x + .5 - 16) / 12.5, dy = (y + .5 - 16) / 11.5; if (dx * dx + dy * dy < 1) R(g, dy < -.75 ? '#1a2430' : '#0e1620', x, y, 1, 1); else if (dx * dx + dy * dy < 1.18) R(g, stone[2], x, y, 1, 1); }
    R(g, 'rgba(150,180,200,.35)', 9, 14, 14, 1);
  });
  OBJSPR[O.ARCH].ox = 0;
  defObj(O.SPROUT, 16, 16, 2, 1, (g, v) => {
    for (let r = 0; r < 3; r++) { R(g, '#5a4430', 1, 2 + r * 5, 14, 3); R(g, '#6e5640', 1, 2 + r * 5, 14, 1);
      for (let x = 2; x < 14; x += 3) { if (v && r === 1) { R(g, '#d8d8c8', x, 2 + r * 5, 2, 2); R(g, '#5a8a3a', x, 1 + r * 5, 2, 1); } else { R(g, '#5a8a3a', x, r * 5 + 1, 1, 3); R(g, '#78a84a', x + 1, r * 5, 1, 3); } } }
  });
  defObj(O.HAY, 16, 16, 2, 1, (g, v) => {
    shadow(g, 1, 14, 14);
    R(g, OUT, 1, 4 + v, 14, 11 - v); R(g, '#c8a858', 2, 5 + v, 12, 9 - v); R(g, '#e0c878', 2, 5 + v, 12, 2); for (let x = 3; x < 14; x += 2) R(g, '#a88a40', x, 8 + (x % 3), 1, 4);
  });
  defObj(O.TROUGH, 16, 12, 1, 1, (g) => {
    shadow(g, 0, 10, 16); R(g, OUT, 0, 2, 16, 9); R(g, stone[1], 1, 3, 14, 7); R(g, stone[3], 1, 3, 14, 1); R(g, '#3a4a50', 3, 5, 10, 3); R(g, '#6a7a7a', 3, 5, 10, 1);
  });
  for (const id of [O.BOOM, O.MULECART, O.COACH, O.MEDSTALL]) OBJSPR[id].ox = 0;   // 寬兩格的：從左邊那格畫起（右邊那格放 O.WIDE）
  if (SEASON === 3) for (const id of [O.PARAPET, O.STABLE, O.MILE, O.NOTICE, O.MULECART, O.COACH, O.BEACON, O.CARVE, O.CHEVAL, O.DBOARD, O.HAY]) for (const fs of OBJSPR[id].v) for (const c of fs) snowCap(c, id);
}
// 小地圖上的顏色（render.js miniCol 先問 ODEF.mini）
for (const [id, c] of [[O.COACH, '#e0b040'], [O.CSIGN, '#e0b040'], [O.MULECART, '#4a6a9a'], [O.SGATE, '#2a1c14'], [O.PARAPET, '#9a9ca6'], [O.ARCH, '#7a7c86']]) ODEF[id].mini = c;

/* ---------- 畫面特效（光影前 post=0、光影後 post=1） ---------- */
const RD_TMP = [];   // 這一格畫面臨時加進 LIGHTS 的夜巡提燈
function roadFx(now, x0, y0, x1, y1, na, post) {
  if (post) {
    LIGHTS.splice(LIGHTS.length - RD_TMP.length, RD_TMP.length);
    for (const [sx, sy] of RD_TMP) { R(vg, 'rgba(255,220,140,.9)', sx, sy, 2, 3); R(vg, OUT, sx, sy - 1, 2, 1); }
    RD_TMP.length = 0;
    return;
  }
  // 關外的紅霧：牆西的亂石灘上一層暗紅的霧，慢慢飄
  if (x0 <= 8) for (let i = 0; i < 10; i++) {
    const r = 50 + h2(i, 4, 680) * 40, cx = (2 + h2(i, 1, 680) * 4) * 16 + Math.sin(now / 3000 + i) * 20 - camx, cy = ((h2(i, 3, 680) * MH + now * .0015 * (1 + h2(i, 2, 680))) % MH) * 16 - camy;
    if (cy < -r || cy > VH + r) continue;
    vg.save(); vg.translate(cx, cy); vg.scale(.8, 1.4); const gr = vg.createRadialGradient(0, 0, 0, 0, 0, r); gr.addColorStop(0, 'rgba(150,40,40,.28)'); gr.addColorStop(1, 'rgba(150,40,40,0)'); vg.fillStyle = gr; vg.fillRect(-r, -r, r * 2, r * 2); vg.restore();
  }
  // 牆頭的旗：關牆上每隔幾格一面赭紅的小旗
  for (let y = Math.max(16, y0 - 2); y <= Math.min(62, y1 + 2); y += 5) {
    const sx = 6 * 16 + 6 - camx, sy = y * 16 - 22 - camy, f = ((now / 260 + y) | 0) % 2;
    if (sx < -16 || sx > VW) break;
    R(vg, OUT, sx, sy, 2, 16); R(vg, '#6e4a33', sx, sy + 1, 1, 14);
    R(vg, OUT, sx + 2, sy, 7, 6); R(vg, '#a8482a', sx + 2, sy + 1, 6 - f, 4); R(vg, '#c8642e', sx + 2, sy + 1, 6 - f, 1);
  }
  // 夜巡的提燈：醒著的夜巡兵身上一盞燈
  if (na > .2) for (const e of S.ents) {
    if (e.dead || e.k !== 'npc' || e.st === 's' || !DEF[e.def].lantern || e.x < x0 - 4 || e.x > x1 + 4 || e.y < y0 - 4 || e.y > y1 + 4) continue;
    const [ax, ay] = rpos(e, now);
    LIGHTS.push({ x: ax, y: ay, r: 3.2, o: 0 }); RD_TMP.push([Math.round(ax * 16 + 12 - camx), Math.round(ay * 16 + 6 - camy)]);
  }
}
