'use strict';
/* 灰窯原一帶的專屬物件:窯、煤堆、礦車、骨堆、礦口、赤岩、木柵、枯樹(V2-G)
 * 列舉、定義與貼圖都放這一檔;寬兩格的(窯、礦口)右邊那格放 O.WIDE 擋路 */
Object.assign(O, { KILN: 46, COAL: 47, CART: 48, BONES: 49, MINE: 50, CLIFF: 51, PALISADE: 52, DEADTREE: 53, WIDE: 54 });
ODEF[O.KILN] = { n: '窯', b: true, s: true, l: 3.4, t: '窯口的火日夜不熄,煤灰就是從這裡落到每一片屋瓦上。' };
ODEF[O.COAL] = { n: '煤堆', b: true, s: false, l: 0, t: '一堆等著進窯的煤。' };
ODEF[O.CART] = { n: '礦車', b: true, s: false, l: 0, t: '輪軸鏽了,推起來吱嘎作響。' };
ODEF[O.BONES] = { n: '枯骨', b: false, s: false, l: 0, t: '' };
ODEF[O.MINE] = { n: '礦口', b: true, s: true, l: 0, t: '赤石廢礦的礦口,用木條釘死了。裡面有風吹出來。' };
ODEF[O.CLIFF] = { n: '赤岩', b: true, s: true, l: 0, t: '' };
ODEF[O.PALISADE] = { n: '木柵', b: true, s: true, l: 0, t: '' };
ODEF[O.DEADTREE] = { n: '枯樹', b: true, s: false, l: 0, t: '' };
ODEF[O.WIDE] = { n: '', b: true, s: true, l: 0, t: '' };

function buildTownSprites() {
  const shadow = (g, x, y, w) => { R(g, 'rgba(20,16,30,.2)', x + 1, y - 1, w - 2, 1); R(g, 'rgba(20,16,30,.24)', x, y, w, 2); R(g, 'rgba(20,16,30,.2)', x + 1, y + 2, w - 2, 1); };
  const BRICK = ['#b87461', '#9a5d4c', '#7a4638', '#4a2c26'], RED = ['#4a2a22', '#6e3f30', '#8f5540', '#b0714f'];

  // 窯:磚砌的饅頭窯,窯口有火
  defObj(O.KILN, 32, 40, 1, 2, (g, v, f) => {
    shadow(g, 1, 36, 30);
    R(g, OUT, 12, 0, 8, 8); R(g, '#5a4a4a', 13, 1, 6, 7); R(g, '#2a2233', 14, 1, 4, 2); R(g, '#776a68', 13, 1, 1, 7);
    for (let y = 4; y < 34; y++) for (let x = 0; x < 32; x++) {
      const dx = (x + .5 - 16) / 15.5, dy = (y + .5 - 34) / 30, d = dx * dx + dy * dy; if (d > 1) continue;
      const row = (y >> 2), joint = y % 4 === 3 || (x + (row % 2) * 3) % 6 === 0;
      let c = dx < -.35 ? BRICK[0] : dx > .45 ? BRICK[2] : BRICK[1];
      if (joint) c = BRICK[dx > .45 ? 3 : 2]; else if (h2(x >> 1, row, 3) > .85) c = shade(c, .86);
      if (d > .88) c = BRICK[3]; if (y < 12 && Math.abs(dx) < .4 && !joint) c = shade(c, .78);   // 窯頂被煙燻黑
      g.fillStyle = c; g.fillRect(x, y, 1, 1);
    }
    R(g, OUT, 0, 34, 32, 4); R(g, '#8a8896', 1, 34, 30, 3); R(g, '#b5b3c0', 1, 34, 30, 1); for (let x = 5; x < 30; x += 6) R(g, '#6f6d7c', x, 35, 1, 2);
    for (let y = 18; y < 34; y++) { const w = y < 23 ? 2 + (y - 18) : 6; R(g, BRICK[0], 16 - w - 1, y, 1, 1); R(g, BRICK[0], 16 + w, y, 1, 1); R(g, '#1d1622', 16 - w, y, w * 2, 1); }
    R(g, BRICK[0], 13, 17, 6, 1); R(g, '#3a1c14', 11, 27, 10, 7);
    flame(g, 12, 34, f, true); flame(g, 16, 34, 1 - f, true); flame(g, 15, 33, f, false);
    R(g, f ? '#f6b23c' : '#e8672e', 11, 26, 10, 1);
  });
  OBJSPR[O.KILN].ox = 0;

  defObj(O.COAL, 16, 13, 2, 1, (g, v) => {
    shadow(g, 1, 10, 14); blob(g, 8, 6, 7.4 - v, 5.4, v + 90, ['#15131a', '#23202a', '#34303c', '#4a4654']);
    for (const [x, y] of [[5, 3], [9, 5], [6, 7], [11, 4]]) R(g, '#6a6578', x + v, y, 1, 1);
  });

  // 礦車:0 裝煤 1 裝赤石 2 空車
  defObj(O.CART, 16, 16, 3, 1, (g, v) => {
    shadow(g, 1, 13, 14);
    if (v < 2) { blob(g, 8, 4, 5.5, 3, v + 95, v ? RED : ['#15131a', '#23202a', '#34303c', '#4a4654']); }
    R(g, OUT, 1, 4, 14, 9); R(g, '#8f6240', 2, 5, 12, 7); R(g, '#b5804f', 2, 5, 12, 1); R(g, '#6b4424', 2, 11, 12, 1);
    R(g, '#55556a', 2, 7, 12, 1); R(g, '#55556a', 5, 5, 1, 7); R(g, '#55556a', 10, 5, 1, 7);
    for (const x of [2, 10]) { R(g, OUT, x, 11, 4, 4); R(g, '#3a3a48', x + 1, 12, 2, 2); R(g, '#8e92a3', x + 1, 12, 1, 1); }
  });

  defObj(O.BONES, 16, 10, 3, 1, (g, v) => {
    const B = '#e6dfcf', S = '#b9b09c';
    if (v === 0) { R(g, OUT, 2, 2, 7, 6); R(g, B, 3, 3, 5, 4); R(g, B, 4, 7, 3, 1); R(g, OUT, 4, 4, 1, 2); R(g, OUT, 6, 4, 1, 2); R(g, S, 7, 3, 1, 4); R(g, B, 10, 6, 4, 1); R(g, S, 10, 7, 4, 1); R(g, B, 9, 5, 1, 1); R(g, B, 14, 5, 1, 1); }
    else if (v === 1) { for (let i = 0; i < 4; i++) { R(g, B, 3 + i * 3, 3, 1, 5); R(g, S, 4 + i * 3, 4, 1, 4); } R(g, B, 2, 5, 12, 1); R(g, S, 2, 6, 12, 1); }
    else { R(g, B, 2, 4, 6, 1); R(g, S, 2, 5, 6, 1); R(g, B, 1, 3, 1, 1); R(g, B, 8, 5, 1, 1); R(g, B, 9, 2, 1, 5); R(g, S, 10, 3, 1, 4); R(g, B, 12, 7, 3, 1); }
  });

  // 礦口:赤岩壁上的木框坑道,釘了木條
  defObj(O.MINE, 32, 40, 1, 1, (g) => {
    for (let y = 0; y < 38; y++) for (let x = 0; x < 32; x++) {
      const top = 3 + (h2(x >> 2, 0, 41) * 5 | 0); if (y < top) continue;
      let c = RED[x < 6 ? 3 : x > 25 ? 1 : 2]; if (y % 7 === (x >> 3) % 3 + 2) c = RED[1]; else if (h2(x >> 1, y >> 1, 42) > .86) c = RED[3]; if (y === top) c = RED[3];
      if (x === 0 || x === 31 || y > 36) c = RED[0];
      g.fillStyle = c; g.fillRect(x, y, 1, 1);
    }
    R(g, '#120e16', 8, 14, 16, 24); R(g, '#1d1622', 8, 30, 16, 8);
    R(g, OUT, 6, 11, 20, 4); R(g, '#8a5c34', 7, 12, 18, 2); R(g, '#a87446', 7, 12, 18, 1);
    for (const x of [6, 23]) { R(g, OUT, x, 13, 4, 25); R(g, '#8a5c34', x + 1, 14, 2, 24); R(g, '#a87446', x + 1, 14, 1, 24); }
    for (let i = 0; i < 14; i++) { R(g, '#6b4424', 9 + i, 18 + i, 2, 2); R(g, '#a87446', 9 + i, 18 + i, 1, 1); R(g, '#6b4424', 22 - i, 20 + i, 2, 2); R(g, '#8a5c34', 22 - i, 20 + i, 1, 1); }
    R(g, '#55556a', 11, 36, 1, 4); R(g, '#55556a', 20, 36, 1, 4); R(g, '#6b4424', 10, 38, 12, 1);
  });
  OBJSPR[O.MINE].ox = 0;

  // 赤岩:不規則的岩層,不要像磚牆
  defObj(O.CLIFF, 16, 28, 4, 1, (g, v) => {
    for (let x = 0; x < 16; x++) {
      const top = 1 + Math.round(vnoise(x / 4 + v * 7, 0, 47) * 5);
      for (let y = top; y < 28; y++) {
        const band = Math.floor((y + vnoise(x / 6 + v * 3, y / 9, 48) * 9) / 6), n = h2(x >> 1, (y >> 1) + v * 9, 49);
        let c = RED[band % 2 ? 2 : 1]; if (y < top + 3) c = RED[3]; else if (n > .88) c = RED[3]; else if (n < .1) c = RED[0];
        if (y === top) c = '#c48a66'; if (y === 27) c = RED[0];
        g.fillStyle = c; g.fillRect(x, y, 1, 1);
      }
    }
    const cx = 3 + v * 3; for (let y = 8; y < 24; y++) R(g, RED[0], cx + (vnoise(v, y / 3, 50) * 3 | 0), y, 1, 1);
  });

  defObj(O.PALISADE, 16, 26, 2, 1, (g, v) => {
    shadow(g, 0, 23, 16);
    for (let i = 0; i < 4; i++) {
      const x = i * 4, t = (h2(i, v, 46) * 3) | 0;
      R(g, OUT, x, 3 + t, 4, 22 - t); R(g, '#8a5c34', x + 1, 3 + t, 2, 21 - t); R(g, '#a87446', x + 1, 3 + t, 1, 21 - t); R(g, '#6b4424', x + 3, 4 + t, 1, 20 - t);
      R(g, OUT, x + 1, 1 + t, 2, 2); R(g, '#a87446', x + 1, 2 + t, 1, 1); R(g, '#8a5c34', x + 2, 2 + t, 1, 1);
    }
    R(g, '#4a3322', 0, 10, 16, 2); R(g, '#6b4424', 0, 10, 16, 1); R(g, '#4a3322', 0, 18, 16, 2); R(g, '#6b4424', 0, 18, 16, 1);
  });

  defObj(O.DEADTREE, 20, 30, 2, 1, (g, v) => {
    shadow(g, 5, 26, 10); const T = '#6f6257', D = '#4a4038', L = '#8d8073';
    R(g, T, 9, 10, 3, 18); R(g, D, 11, 10, 1, 18); R(g, L, 9, 12, 1, 14); R(g, T, 8, 26, 1, 2); R(g, D, 12, 26, 1, 2);
    const br = v ? [[9, 12, -1, 7], [11, 9, 1, 6], [10, 6, -1, 4], [11, 15, 1, 5]] : [[9, 14, -1, 6], [11, 11, 1, 7], [10, 7, 1, 4], [9, 9, -1, 5]];
    for (const [x, y, dx, n] of br) for (let i = 0; i < n; i++) { R(g, i > n - 3 ? D : T, x + dx * i, y - i, 1, 2); if (i === n - 2) R(g, D, x + dx * i, y - i - 2, 1, 2); }
    R(g, T, 10, 3, 1, 8);
  });
}
