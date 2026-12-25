'use strict';
/* V2-9J 房子與地磚（第 48 批）：牆面、牆頂、門、窗、室內地板、室外鋪面。只換畫法：GR、OB、窗與門的位置一格都不動。
 * 接法：art.js 的 drawWall／wallTop／drawDoor、art_floor.js 的 floorPass 開頭各一行轉過來；六座鎮的牆另外在這支最後包一層，不經過各圖自己的換色。
 * 花紋先畫成一張 128×128、四邊接得上的底圖（yjTex），每一塊石頭／磚／板有自己的編號；鋪的時候照世界座標取色，
 * 每塊再照編號深淺一點，所以看不出一格一格；鋪面的邊是整塊留、整塊缺，不照格子切。
 * 六鎮的材料表在 YJ_T；別張圖照 WALLPAL 的顏色自動配（yjGen），顏色物件上寫 mat 可以指定材料。 */

/* ---------- 顏色 ---------- */
const YJ_C32 = new Map();
function yjC(h) { let v = YJ_C32.get(h); if (v === undefined) { const c = rgb(h); YJ_C32.set(h, v = (0xff000000 | c[2] << 16 | c[1] << 8 | c[0]) >>> 0); } return v; }
const yjMul = (c, k) => (0xff000000 | Math.min(255, ((c >> 16) & 255) * k) << 16 | Math.min(255, ((c >> 8) & 255) * k) << 8 | Math.min(255, (c & 255) * k)) >>> 0;
// 一塊東西的三階：[下右的暗邊, 面, 上左的亮邊]
const yj3 = (hex, k) => { const m = k ? shade(hex, k) : hex; return [shade(m, .87), m, ramp(m)[3]]; };

/* ---------- 底圖 ---------- */
function yjTex(w, h, bg, draw) {
  const T = { w, h, px: new Uint32Array(w * h).fill(yjC(bg)), id: new Uint16Array(w * h), cx: [0], cy: [0], cv: null }; draw(T); return T;
}
const yjAt = (T, x, y) => ((y % T.h + T.h) % T.h) * T.w + ((x % T.w + T.w) % T.w);
const yjDot = (T, x, y, c) => { T.px[yjAt(T, x, y)] = yjC(c); };
const yjBar = (T, x, y, w, h, c) => { const v = yjC(c); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) T.px[yjAt(T, x + i, y + j)] = v; };
// 一塊圓角的東西：C 是 yj3 的三階，r 是圓角
function yjBlk(T, x, y, w, h, C, r = 1) {
  const n = T.cx.length, V = C.map(yjC); T.cx.push(x + w / 2); T.cy.push(y + h / 2);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const di = Math.min(i, w - 1 - i), dj = Math.min(j, h - 1 - j); if (di + dj < r) continue;
    const up = j === 0 || i === 0 || (di + dj === r && j < h / 2 && i < w / 2), dn = j === h - 1 || i === w - 1 || (di + dj === r && j > h / 2 && i > w / 2), q = yjAt(T, x + i, y + j);
    T.px[q] = V[up ? 2 : dn ? 0 : 1]; T.id[q] = n;
  }
}
// 一排一排的塊：hs 每排高（循環）、mn–mn+va 每塊寬、gap 縫、cs 顏色、sd 亂數；va 是 0 就是等寬、隔排錯半塊；more 補細節
function yjRows(T, o) {
  for (let y = 0, r = 0; y < T.h; r++) {
    let h = o.hs[r % o.hs.length]; if (T.h - y - h < 3) h = T.h - y;
    const x0 = o.va ? (h2(r, 1, o.sd) * o.mn * 2) | 0 : (r & 1) * (o.mn >> 1), end = x0 + T.w;
    for (let x = x0, i = 0; x < end; i++) {
      let w = o.mn + (o.va ? (h2(r, i + 7, o.sd) * (o.va + 1)) | 0 : 0); if (end - x - w < o.mn) w = end - x;
      const q = h2(r, i, o.sd + 1), C = yj3(o.cs[(h2(r, i, o.sd + 2) * o.cs.length) | 0], q < .3 ? .95 : q > .75 ? 1.05 : 1);
      yjBlk(T, x, y, w - o.gap, h - o.gap, C, o.r === undefined ? 1 : o.r); if (o.more) o.more(T, x, y, w - o.gap, h - o.gap, C, h2(r, i, o.sd + 3), h2(r, i, o.sd + 4)); x += w;
    }
    y += h;
  }
}
const YJ_TEX = new Map();
const yjGet = (key, f) => { let t = YJ_TEX.get(key); if (!t) YJ_TEX.set(key, t = f()); return t; };
function yjCanvas(T) {
  if (!T.cv) { const [c, g] = mkc(T.w, T.h), im = g.createImageData(T.w, T.h); new Uint32Array(im.data.buffer).set(T.px); g.putImageData(im, 0, 0); T.cv = c; }
  return T.cv;
}

/* ---------- 地板與鋪面的花樣：c 是顏色（一到四個） ---------- */
const YJ_PAT = {
  // 寬窄交錯的長木板：板頭有釘，木紋一兩筆
  plank: (c) => yjTex(128, 128, shade(c[0], .66), (T) => yjRows(T, { hs: [6, 4, 5, 6, 5, 4, 6, 4], mn: 20, va: 22, gap: 1, cs: c, sd: 9500, r: 0, more: (T, x, y, w, h, C, a, b) => {
    yjDot(T, x + 1, y + (h >> 1), shade(C[0], .8)); yjDot(T, x + w - 2, y + (h >> 1), shade(C[0], .8));
    const n = 5 + (a * 8 | 0), s = 4 + (b * (w - n - 8) | 0); yjBar(T, x + s, y + 1 + (a * (h - 2) | 0), n, 1, C[0]);
    if (b > .86 && h > 3) { yjBar(T, x + 6, y + 1, 3, 2, C[0]); yjDot(T, x + 7, y + 1, shade(C[0], .85)); }
  } })),
  // 倉房：直鋪的寬板，縫大、大鐵釘
  rough: (c) => yjTex(128, 128, shade(c[0], .56), (T) => {
    for (let i = 0; i < 16; i++) for (let y = (h2(i, 0, 9510) * 40) | 0, e = y + 128, n = 0; y < e; n++) {
      let l = 30 + (h2(i, n, 9511) * 26 | 0); if (e - y - l < 30) l = e - y; const C = yj3(c[(h2(i, n, 9512) * c.length) | 0], [.93, 1, 1.05][(h2(i, n, 9513) * 3) | 0]), x = i * 8;
      yjBlk(T, x, y, 7, l - 1, C, 0); yjBar(T, x + 2 + (n & 1) * 2, y + 6 + (l * h2(i, n, 9514) * .4 | 0), 1, 9, C[0]);
      for (const a of [1, 5]) { yjDot(T, x + a, y + 2, '#5a5660'); yjDot(T, x + a, y + l - 4, '#5a5660'); }
      y += l;
    }
  }),
  // 大小錯縫的石板
  slab: (c) => yjTex(128, 128, shade(c[0], .76), (T) => yjRows(T, { hs: [11, 8, 13, 9, 12, 10], mn: 10, va: 12, gap: 1, cs: c, sd: 9520, r: 1, more: (T, x, y, w, h, C, a, b) => {
    if (a < .4) yjBar(T, x + 2 + (b * (w - 7) | 0), y + 3 + (a * 10 | 0) % (h - 4), 3, 1, C[0]); if (b > .7) yjBar(T, x + 2, y + 1, Math.min(4, w - 4), 1, C[2]);
  } })),
  // 街上的石板：塊大一點、角圓一點
  flag: (c) => yjTex(128, 128, shade(c[0], .72), (T) => yjRows(T, { hs: [10, 12, 9, 11], mn: 12, va: 9, gap: 1, cs: c, sd: 9530, r: 2, more: (T, x, y, w, h, C, a, b) => {
    if (a < .35) yjBar(T, x + 3 + (b * (w - 8) | 0), y + h - 4, 3, 1, C[0]); if (b > .6) yjBar(T, x + 3, y + 1, 3, 1, C[2]);
  } })),
  // 卵石：一顆顆圓的，偶爾一顆是別的顏色（c 的最後一個）
  cobble: (c) => yjTex(128, 128, shade(c[0], .7), (T) => {
    const N = 14, S = 128 / N, P = []; for (let b = 0; b < N; b++) for (let a = 0; a < N; a++) { const n = P.length; P.push([(a + .5 + (b & 1) * .5 + (h2(a, b, 9540) - .5) * .5) * S, (b + .5 + (h2(a, b, 9541) - .5) * .45) * S]); T.cx.push(P[n][0]); T.cy.push(P[n][1]); }
    const D = (d) => (d > 64 ? d - 128 : d < -64 ? d + 128 : d);
    for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
      const a0 = Math.floor(x / S), b0 = Math.floor(y / S); let d1 = 1e9, d2 = 1e9, n = 0;
      for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const q = ((b0 + j + N) % N) * N + (a0 + i + N) % N, dx = D(x + .5 - P[q][0]), dy = D(y + .5 - P[q][1]) * 1.12, d = Math.hypot(dx, dy); if (d < d1) { d2 = d1; d1 = d; n = q; } else if (d < d2) d2 = d; }
      if (d2 - d1 < 1.5 || d1 > S * .62) continue;
      const q = h2(n, 3, 9542), C = yj3(q > .9 ? c[c.length - 1] : c[(q * 1.1 * (c.length - 1)) | 0], [.95, 1, 1.05][(h2(n, 4, 9543) * 3) | 0]), s = D(x + .5 - P[n][0]) + D(y + .5 - P[n][1]);
      T.px[y * 128 + x] = yjC(C[s < -3.4 ? 2 : s > 3.6 ? 0 : 1]); T.id[y * 128 + x] = n + 1;
    }
  }),
  // 人字磚
  herring: (c) => yjTex(128, 128, shade(c[0], .72), (T) => {
    for (let b = 0; b < 32; b++) for (let a = 0; a < 32; a++) { const m = (a - b) & 3, q = h2(a, b, 9550), C = yj3(c[(q * c.length) | 0], [.95, 1, 1.06][(h2(a, b, 9551) * 3) | 0]); if (m === 0) yjBlk(T, a * 4, b * 4, 7, 3, C, 0); else if (m === 3) yjBlk(T, a * 4, b * 4, 3, 7, C, 0); }
  }),
  // 席紋磚：兩塊橫、兩塊直，一方一方交錯
  basket: (c) => yjTex(128, 128, shade(c[0], .72), (T) => {
    for (let b = 0; b < 16; b++) for (let a = 0; a < 16; a++) for (let n = 0; n < 2; n++) { const C = yj3(c[(h2(a * 2 + n, b, 9560) * c.length) | 0], [.95, 1, 1.05][(h2(a * 2 + n, b, 9561) * 3) | 0]); if ((a + b) & 1) yjBlk(T, a * 8, b * 8 + n * 4, 7, 3, C, 0); else yjBlk(T, a * 8 + n * 4, b * 8, 3, 7, C, 0); }
  }),
  // 灶房的小方石磚
  sbrick: (c) => yjTex(128, 128, shade(c[0], .74), (T) => yjRows(T, { hs: [8], mn: 8, va: 0, gap: 1, cs: c, sd: 9570, r: 1 })),
  // 疊蓆：一張 16×32，草編一道一道，布邊；四張一組轉向
  mat: (c) => yjTex(128, 128, shade(c[0], .7), (T) => {
    const one = (x, y, hz, q) => {
      const w = hz ? 32 : 16, h = hz ? 16 : 32, C = yj3(c[0], [.97, 1, 1.03][(q * 3) | 0]); yjBlk(T, x, y, w, h, [C[1], C[1], C[1]], 0);
      for (let i = 1; i < (hz ? 16 : 16); i += 2) for (let n = 0; n < 32; n++) { const g = (n + i * 5) % 16; if (g < 11) yjDot(T, hz ? x + n : x + i, hz ? y + i : y + n, g < 2 ? C[2] : shade(c[0], .92)); }
      for (const e of [0, 15]) for (let n = 0; n < 32; n++) yjDot(T, hz ? x + n : x + e, hz ? y + e : y + n, e ? c[1] : ramp(c[1])[3]);
      for (const e of [0, 31]) for (let n = 0; n < 16; n++) yjDot(T, hz ? x + e : x + n, hz ? y + n : y + e, shade(c[0], .72));
    };
    for (let b = 0; b < 4; b++) for (let a = 0; a < 4; a++) for (let n = 0; n < 2; n++) (a + b) & 1 ? one(a * 32, b * 32 + n * 16, 1, h2(a * 2 + n, b, 9580)) : one(a * 32 + n * 16, b * 32, 0, h2(a * 2 + n, b, 9580));
  }),
  // 花磚：素磚與花磚相間；花有四種（四瓣、菱、圓、十字）。c：素磚、花磚、花、花心
  tile: (c) => yjTex(128, 128, shade(c[0], .74), (T) => {
    for (let b = 0; b < 8; b++) for (let a = 0; a < 8; a++) {
      const f = (a + b) & 1, x = a * 16, y = b * 16, C = yj3(f ? c[1] : c[0], [.96, 1, 1.04][(h2(a, b, 9590) * 3) | 0]); yjBlk(T, x, y, 15, 15, C, 1);
      if (!f) { for (const [i, j] of [[2, 2], [12, 2], [2, 12], [12, 12]]) yjDot(T, x + i, y + j, C[0]); if (h2(a, b, 9591) < .5) yjBar(T, x + 5, y + 7, 4, 1, C[0]); continue; }
      const k = (h2(a, b, 9592) * 4) | 0;
      for (let j = 0; j < 11; j++) for (let i = 0; i < 11; i++) {
        const u = Math.abs(i - 5), v = Math.abs(j - 5), d = u + v, r = Math.hypot(u, v);
        const on = k === 0 ? (u < 2 || v < 2) && r < 5.3 && d > 1 && !(u === 1 && v > 3) && !(v === 1 && u > 3) : k === 1 ? d === 5 || d === 4 || d === 0 : k === 2 ? (r > 3.3 && r < 4.7) || r < 1.5 : (u === v && u > 1 && u < 5) || (d < 3);
        if (on) yjDot(T, x + 2 + i, y + 2 + j, d < 2 ? c[3] : c[2]);
      }
    }
  }),
  // 竹排：細竹一根根橫排，節錯開
  bamboo: (c) => yjTex(128, 128, shade(c[0], .68), (T) => yjRows(T, { hs: [4], mn: 26, va: 16, gap: 0, cs: c, sd: 9600, r: 0, more: (T, x, y, w, h, C, a, b) => { yjBar(T, x, y + 3, w, 1, shade(C[0], .85)); yjBar(T, x + w - 1, y, 1, 3, shade(C[0], .85)); yjBar(T, x + w - 2, y, 1, 3, C[2]); } }))
};
// 牆面：128×64，四條 16 高的帶子，一排牆用其中一條
const YJ_FACE = {
  brick: (c) => yjTex(128, 64, shade(c[0], .74), (T) => yjRows(T, { hs: [4], mn: 8, va: 0, gap: 1, cs: c, sd: 9610, r: 0 })),
  stone: (c) => yjTex(128, 64, shade(c[0], .74), (T) => yjRows(T, { hs: [6, 5, 5, 5, 6, 5], mn: 8, va: 6, gap: 1, cs: c, sd: 9620, r: 1 })),
  // 大圓石疊的厚牆
  boulder: (c) => yjTex(128, 64, shade(c[0], .68), (T) => yjRows(T, { hs: [9, 7, 8, 8], mn: 10, va: 7, gap: 1, cs: c, sd: 9630, r: 2, more: (T, x, y, w, h, C, a) => { yjBar(T, x + 2, y + 1, Math.min(5, w - 4), 1, C[2]); if (a < .4) yjBar(T, x + 4, y + h - 3, 3, 1, C[0]); } })),
  // 直的木板，寬窄不一
  plank: (c) => yjTex(128, 64, shade(c[0], .66), (T) => { for (let b = 0; b < 4; b++) for (let x = 0, i = 0; x < 128; i++) { let w = [5, 6, 5, 4, 7, 5][(i + b * 2) % 6]; if (128 - x - w < 4) w = 128 - x; const C = yj3(c[(h2(i, b, 9640) * c.length) | 0], [.94, 1, 1.05][(h2(i, b, 9641) * 3) | 0]); yjBar(T, x, b * 16, w - 1, 16, C[1]); yjBar(T, x, b * 16, 1, 16, C[2]); yjBar(T, x + 2, b * 16 + 5 + (h2(i, b, 9642) * 5 | 0), 1, 4, C[0]); x += w; } }),
  // 夯土：一版一版，版縫是軟軟的波
  earth: (c) => yjTex(128, 64, c[0], (T) => { for (let y = 0; y < 64; y++) for (let x = 0; x < 128; x++) { const w = Math.round(Math.sin((x + (y >> 4) * 23) * Math.PI / 32) * .8), r = (y & 15) + w, b = r < 5 ? 0 : r < 10 ? 1 : 2, e = r === 5 || r === 10; yjDot(T, x, y, e ? shade(c[0], .86) : r === 6 || r === 11 || r === 0 ? ramp(c[0])[3] : shade(c[b % c.length], [1.03, .99, 1][b])); }
    for (let i = 0; i < 26; i++) { const x = h2(i, 0, 9650) * 128 | 0, y = (h2(i, 1, 9650) * 4 | 0) * 16 + 2 + (h2(i, 2, 9650) * 10 | 0); yjBar(T, x, y, 2, 1, i & 1 ? '#f0dca0' : shade(c[0], .8)); } }),
  // 粉牆：乾淨的灰泥，幾塊淡淡的抹痕
  plaster: (c) => yjTex(128, 64, c[0], (T) => { for (let i = 0; i < 20; i++) { const x = h2(i, 0, 9660) * 128 | 0, y = (i & 3) * 16 + 3 + (h2(i, 1, 9660) * 6 | 0), w = 6 + (h2(i, 2, 9660) * 6 | 0), C = i % 3 ? shade(c[0], .955) : ramp(c[0])[3]; yjBar(T, x, y, w, 1, C); yjBar(T, x + 2, y + 1, w - 3, 1, C); } }),
  // 竹編：一上一下的寬篾
  weave: (c) => yjTex(128, 64, shade(c[0], .72), (T) => { for (let b = 0; b < 16; b++) for (let a = 0; a < 32; a++) { const C = yj3(c[(h2(a, b, 9670) * c.length) | 0], (a + b) & 1 ? 1.03 : .93); if ((a + b) & 1) { yjBar(T, a * 4, b * 4, 4, 3, C[1]); yjBar(T, a * 4, b * 4, 4, 1, C[2]); } else { yjBar(T, a * 4, b * 4, 3, 4, C[1]); yjBar(T, a * 4, b * 4, 1, 4, C[2]); } } })
};
const yjPat = (n, c) => yjGet(n + ':' + c.join(), () => YJ_PAT[n](c)), yjFaceT = (n, c) => yjGet('w' + n + ':' + c.join(), () => YJ_FACE[n](c));

/* ---------- 六座鎮的材料 ---------- */
// 牆：cap 牆頂的樣子 [種類, 顏色, 收邊色]；face 朝外的牆面 [花樣, 顏色]；inn 朝屋裡的牆面；wain 屋裡的腰板色；sk 牆腳 [花樣, 顏色, 高]；post 柱色；win 窗、door 門的樣子；wood 門窗的木色
const YJ_PALM = ['#8fae4c', '#a9c25c', '#c6d078'], YJ_STRAW = ['#c49a50', '#d8b468', '#ecd08c'];
const YJ_T = {
  // 灰窯鎮：紅磚、窯灰、粗木
  wild: {
    wall: {
      shop: { cap: ['tile', '#96604e', '#d08a68'], face: ['brick', ['#c2705a', '#b8654f', '#cc7c62', '#a89a98']], inn: ['plaster', ['#ecdcc0']], wain: '#a8683e', post: '#8a5a3a', sk: ['stone', ['#9a96a2', '#a8a4ae'], 4], win: 'cross', door: 'plank', wood: '#a8683e' },
      home: { cap: ['brick', '#bc6e56', '#d88c6c'], face: ['plaster', ['#d8d0c6']], inn: ['plaster', ['#e6dac6']], wain: '#b07a50', post: '#8a5a3a', sk: ['brick', ['#c2705a', '#b8654f', '#cc7c62'], 8], win: 'cross', door: 'plank', wood: '#9a6a44' },
      hall: { cap: ['tile', '#6e7488', '#a4acc0'], face: ['brick', ['#9a9eb0', '#8e92a6', '#a6aabc']], inn: ['brick', ['#b0b2c0', '#a6a8b8', '#babccb']], wain: '#b8654f', sk: ['brick', ['#c2705a', '#b8654f'], 4], win: 'cross', door: 'double', wood: '#9c4c3c' }
    },
    kind: (b, o) => (o !== O.WALL_H ? 'hall' : /hut|xbh/.test(b.id) ? 'home' : 'shop'),
    fl: { house: ['plank', ['#b98a5e', '#ae7f55', '#c4966a']], shop: ['plank', ['#c08a58', '#b47e4e', '#cb9764']], room: ['mat', ['#d9c27e', '#a8543e']], hall: ['slab', ['#a8a4b2', '#9e9aaa', '#b2aeba']], store: ['rough', ['#a87e58', '#9c734e']], forge: ['basket', ['#b8705a', '#ae6650', '#a49aa0']], cook: ['sbrick', ['#b4b0ba', '#c08a74', '#a8a4b0']],
      hy_market: ['tile', ['#d8b48c', '#c87a5c', '#f0d8a8', '#fff0c8']], hy_apoth: ['herring', ['#c48a68', '#b87e5c', '#d09a78']], hy_shrine: ['tile', ['#b4b0be', '#9ea2b6', '#e2ddd0', '#d88a5a']], hy_xbtao: ['basket', ['#c47a60', '#b86e56', '#cf8a6e']] },
    pave: { COBBLE: ['cobble', ['#a5a0ae', '#b0abb6', '#9c97a8', '#c08470']] }, soil: { PATH: 1 }, step: '#b4b0bc', bank: ['#a8a4b0', '#8e8a98'],
    medal: { at: [83.5, 24], r: 52, c: ['#c87a5e', '#dca07c', '#8e8a9c', '#e6d2ac'], n: 8, k: 'flame', whole: 1 }
  },
  // 渡陰關：深色木、水邊的石基
  guandao: {
    wall: {
      shop: { cap: ['beam', '#7a5648', '#4e5a66'], face: ['plank', ['#8e6450', '#845a48', '#986e58']], inn: ['plank', ['#b08866', '#a67e5e', '#ba9270']], wain: '#7a5648', post: '#5e4238', sk: ['stone', ['#8c9ca0', '#98a8aa', '#80929a'], 6], win: 'shutter', door: 'plank', wood: '#7a5040' },
      hall: { cap: ['beam', '#6a5048', '#46525e'], face: ['stone', ['#98a4a8', '#8c9aa0', '#a4aeb0']], inn: ['stone', ['#aab2b4', '#a0aaae', '#b4bab8']], wain: '#7a5648', sk: ['stone', ['#74868e', '#7e9096'], 5], win: 'shutter', door: 'double', wood: '#6a4a42', moss: 1 }
    },
    kind: (b, o) => (o === O.WALL_H || (b && /xbh|yahang|dice|jiuwei/.test(b.id)) ? 'shop' : 'hall'),
    city: ['#7a8894', '#6c7a88'],
    fl: { house: ['plank', ['#a07a60', '#947056', '#ac866a']], shop: ['plank', ['#a47c5e', '#987254', '#b08868']], room: ['mat', ['#c8c088', '#4e6a7a']], hall: ['slab', ['#9aa8ac', '#8e9ca2', '#a6b2b4']], store: ['rough', ['#94745a', '#886a52']], forge: ['sbrick', ['#94a0a6', '#8896a0', '#a0aab0']], cook: ['sbrick', ['#9cacb0', '#8ea0a8', '#aab6b6']],
      dy_market: ['tile', ['#c4ac8c', '#7890a0', '#e0d8c0', '#f4e8c0']], dy_camp: ['rough', ['#a08064', '#94755a']], dy_board: ['earth', 0], dy_jihun: ['basket', ['#8a96a2', '#7e8a98', '#96a2aa']] },
    pave: { FLAG: ['flag', ['#98a4aa', '#8e9ca4', '#a4aeb0', '#8a9aa6']] }, soil: { TAMP: ['#927c62', '#a08a6e', '#ae987a', '#bca88a'], LOESS: ['#a88a58', '#b89a66', '#c6a874', '#d4b888'] }, step: '#a8b4b8', bank: ['#9cacb0', '#7a8c94'],
    medal: { at: [30, 33], r: 40, c: ['#6c8ca0', '#8cacb8', '#c8d4d0', '#e4e2cc'], n: 8, k: 'wave' }
  },
  // 鎮西城：夯土、軍營的粗樑
  zhenxi: {
    wall: {
      shop: { cap: ['log', '#b07c4a', '#e0b87c'], face: ['earth', ['#dcb07a', '#d4a670', '#e2ba86']], inn: ['earth', ['#ecd0a0', '#e6c896', '#f0d8ac']], wain: '#a87444', post: '#8a5c38', sk: ['stone', ['#b8a488', '#a89478'], 4], win: 'arch', door: 'heavy', wood: '#a06c40' },
      hall: { cap: ['log', '#8e6240', '#c89864'], face: ['stone', ['#c8b496', '#bca888', '#d2c0a2']], inn: ['earth', ['#e2c89c', '#dabf90', '#e8d0a8']], wain: '#7e5638', post: '#6e4a32', sk: ['stone', ['#9c8c78', '#a89882'], 5], win: 'arch', door: 'double', wood: '#7e5238' },
      shed: { cap: ['thatch', YJ_STRAW, '#a87c40'], face: ['weave', ['#d2b278', '#c6a66c']], inn: ['weave', ['#dcc08a', '#d2b47c']], wain: '#a07848', post: '#8a6440', sk: ['earth', ['#b8905e', '#b08856'], 4], win: 'arch', door: 'plank', wood: '#9a7048' }
    },
    kind: (b, o) => (b && /zx_s\d|ghost/.test(b.id) ? 'shed' : o === O.WALL_H ? 'shop' : 'hall'),
    city: ['#a89a88', '#988a7a'],
    fl: { house: ['plank', ['#c8985e', '#bc8c54', '#d2a46c']], shop: ['plank', ['#c49258', '#b8864e', '#d09e66']], room: ['mat', ['#dcc684', '#7a5a3a']], hall: ['slab', ['#c4b49c', '#b8a890', '#cebfa8']], store: ['rough', ['#b48a5c', '#a87e52']], forge: ['basket', ['#b49a80', '#a88e74', '#c0a68a']], cook: ['sbrick', ['#c4ac8e', '#b89e80', '#d0ba9c']],
      zx_market: ['tile', ['#dcc098', '#c09058', '#f4e0b0', '#a8503c']], zx_apoth: ['herring', ['#c89c6c', '#bc9062', '#d4a87a']], zx_fu: ['tile', ['#c8b8a0', '#a8947c', '#e8dcc0', '#c0603c']], zx_shrine: ['tile', ['#ccbca6', '#b09c86', '#ece0c8', '#d8a040']], zx_bar1: ['earth', 0], zx_bar2: ['earth', 0], zx_bar3: ['earth', 0], shed: ['earth', 0], xc_bing: ['sbrick', ['#ccb290', '#c0a482', '#d8c09e']] },
    pave: { FLAG: ['flag', ['#c0b098', '#b4a48c', '#cabca4', '#ae9e8a']] }, soil: { TAMP: ['#a08058', '#b09068', '#c0a078', '#ceb08a'], LOESS: ['#ae8c54', '#be9c62', '#ccaa70', '#dabb84'] }, step: '#cabca6', bank: ['#c4b49c', '#a08e78'],
    medal: { at: [53, 40.5], r: 46, c: ['#a86c48', '#d8b078', '#8e7c68', '#f0dcb0'], n: 8, k: 'key' }
  },
  // 鎮北城：厚石牆、毛氈門簾、牆頂積雪
  zhenbei: {
    wall: {
      shop: { cap: ['snow', '#8088a0'], face: ['boulder', ['#8a93aa', '#7e88a0', '#96a0b4']], inn: ['boulder', ['#a0a6b6', '#949cae', '#acb0bc']], wain: '#8a6a58', sk: ['stone', ['#6c768e', '#768098'], 4], win: 'small', door: 'felt', wood: '#8a6248' }
    },
    kind: () => 'shop', city: ['#747e96', '#68728a'], snow: 1,
    fl: { house: ['rough', ['#a48a78', '#988070']], shop: ['slab', ['#929cb0', '#8892a8', '#9ca6b8']], room: ['mat', ['#c8b89c', '#8a4a44']], hall: ['slab', ['#8c98ae', '#828ea6', '#96a2b4']], store: ['rough', ['#98806e', '#8c7666']], forge: ['sbrick', ['#8e96a6', '#828a9c', '#9aa2ae']], cook: ['sbrick', ['#a0a8b4', '#949eac', '#acb2ba']],
      zb_b_inn: ['plank', ['#a88e7c', '#9c8472', '#b49a86']], zb_b_star: ['tile', ['#a8acb8', '#8896b0', '#dce0e0', '#e8c070']], zb_b_fu: ['tile', ['#98a2b2', '#7e90a0', '#c8d4d4', '#6cb498']], zb_b_bar: ['rough', ['#a08876', '#947c6c']], xc_qiu: ['mat', ['#d0c0a4', '#5a6a8a']], zb_b_bath: ['basket', ['#8aa0ac', '#7e96a4', '#96aab4']] },
    pave: { ZB_SLAB: ['flag', ['#7c879c', '#727e94', '#8691a4', '#6c7a92']] }, soil: {}, step: '#a0aabc', bank: ['#98a4b6', '#76829a'],
    medal: { at: [56.5, 36], r: 60, c: ['#5e8a94', '#8cb4b8', '#d4e2e6', '#f0f6f8'], n: 6, k: 'snowflake' }
  },
  // 鎮東城：白牆、竹與細木、青瓦收邊
  zhendong: {
    wall: {
      shop: { cap: ['tile', '#5c807c', '#9cc0b4'], face: ['plaster', ['#f6f3ea']], inn: ['plaster', ['#f8f4e8']], wain: '#c2ac74', post: '#6e8a5c', sk: ['brick', ['#a4b2ae', '#98a8a4', '#aebab4'], 4], win: 'moon', door: 'bamboo', wood: '#8a7a56' },
      hall: { cap: ['tile', '#4c706e', '#8cb4a8'], face: ['plaster', ['#eef0ea']], inn: ['plaster', ['#f2f2ea']], wain: '#8a9e92', post: '#55706a', sk: ['stone', ['#98a8a4', '#8c9e9a', '#a4b2ac'], 7], win: 'moon', door: 'double', wood: '#5e6e62' },
      shed: { cap: ['thatch', YJ_STRAW, '#9a8a4c'], face: ['weave', ['#cdc78c', '#c0ba7e']], inn: ['weave', ['#d8d29a', '#ccc68e']], wain: '#a89a62', post: '#8c9a58', sk: ['stone', ['#98a8a4', '#a4b2ac'], 4], win: 'moon', door: 'bamboo', wood: '#a0905c' }
    },
    kind: (b, o) => (b && /zd_b_(s\d|v\d)/.test(b.id) ? 'shed' : o === O.WALL_H ? 'shop' : 'hall'),
    city: ['#84968f', '#768a84'],
    fl: { house: ['bamboo', ['#d2be86', '#c8b47c', '#dac892']], shop: ['plank', ['#d2b488', '#c8a97c', '#dcc096']], room: ['mat', ['#d0cc92', '#4e7a62']], hall: ['slab', ['#a4b4ac', '#98aaa2', '#aebcb4']], store: ['rough', ['#b8a074', '#ac956a']], forge: ['sbrick', ['#a0aea8', '#94a49e', '#acb8b0']], cook: ['sbrick', ['#a8b8b0', '#9caea8', '#b6c2b8']],
      zd_b_star: ['tile', ['#d8ccac', '#9ab8a8', '#f4f0dc', '#e0a850']], zd_b_jing: ['mat', ['#d4ce98', '#3e6a68']], zd_b_fu: ['tile', ['#b4c0b6', '#94aca2', '#e0e8dc', '#5a9a80']], zd_b_yao: ['herring', ['#b4beb0', '#a8b4a6', '#c0c8b8']], xd_b_shu: ['mat', ['#d4ce98', '#7a5a4a']], xd_b_gan: ['herring', ['#c8b088', '#bca47c', '#d2bc96']], zd_jail: ['sbrick', ['#94a29c', '#8a9a94', '#9eaaa4']], shed: ['bamboo', ['#c8b87e', '#beae74', '#d0c28a']] },
    pave: { ZD_SLAB: ['flag', ['#9cada5', '#90a39b', '#a8b7ae', '#8c9f9a']] }, soil: {}, step: '#bcc8c0', bank: ['#b0beb6', '#84968e'],
    medal: { at: [57.5, 36.5], r: 44, c: ['#5a9484', '#9cc4a8', '#e4ead8', '#f4f2dc'], n: 8, k: 'lotus' }
  },
  // 鎮南城：紅土牆、棕櫚葉編的簷邊、通風的格窗
  zhennan: {
    wall: {
      shop: { cap: ['thatch', YJ_PALM, '#5e7a38'], face: ['earth', ['#dc7a50', '#d47048', '#e2865c']], inn: ['earth', ['#eaa274', '#e4986a', '#eeac80']], wain: '#a85436', post: '#8a4a30', band: '#f6e0ac', win: 'lattice', door: 'slat', wood: '#a8583a' },
      hall: { cap: ['tile', '#7a4844', '#e8b84c'], face: ['plaster', ['#cc5238']], inn: ['plaster', ['#e08a60']], wain: '#8a3428', post: '#5e2c28', band: '#f0c860', sk: ['stone', ['#a87868', '#9c6c5e'], 4], win: 'lattice', door: 'double', wood: '#96382a' }
    },
    kind: (b) => (!b || /b_(fu|star|ars|barr|dawn|shrine|bxn)$|jail/.test(b.id) ? 'hall' : 'shop'),
    city: ['#c25a42', '#b45038'],
    fl: { house: ['basket', ['#cc7e58', '#c2744e', '#d68a64']], shop: ['herring', ['#d08860', '#c67c56', '#da966e']], room: ['mat', ['#dcc47c', '#a8402e']], hall: ['slab', ['#c08474', '#b47868', '#ca9080']], store: ['rough', ['#b0704a', '#a46642']], forge: ['sbrick', ['#b48878', '#a87c6c', '#c09484']], cook: ['sbrick', ['#d09a78', '#c48c6a', '#dcaa88']],
      zn_b_star: ['tile', ['#dca478', '#c4603c', '#f8dca0', '#fff0c0']], zn_b_fu: ['tile', ['#c88c74', '#a84c38', '#f0c060', '#fff0b0']], zn_b_shrine: ['tile', ['#d49878', '#b8503a', '#f4cc70', '#fff0c0']], zn_b_inn: ['plank', ['#c48254', '#b8784c', '#d08e60']], zn_b_bxn: ['tile', ['#c07058', '#9a3a34', '#f0bc54', '#fff0b0']], zn_b_tong: ['basket', ['#c88a5c', '#be8054', '#d4986a']] },
    pave: { ZN2_SLAB: ['flag', ['#b0a49c', '#a4988f', '#bcb0a6', '#c08c74']] }, soil: { ZN2_RED: ['#a8502f', '#b85f3b', '#c66c46', '#d47e56'] }, step: '#c8b8ac', bank: ['#bcaea4', '#96867c'],
    medal: { at: [56.5, 33.5], r: 78, r0: 58, c: ['#c4583a', '#e09a5c', '#f2cc78', '#fce8b4'], n: 16, k: 'sun' }
  }
};
const yjTown = () => YJ_T[CUR_MAP], yjHomeHere = (x, y) => typeof homeStyleAt === 'function' && homeStyleAt(x, y);
// 別張圖：照那張圖的牆色配材料。p.mat 是 YJ_GENF 的名字
const YJ_GENF = {
  tile: (p) => ({ cap: ['tile', ramp(p.tile || p.top)[2], ramp(p.tile || p.top2)[4]], face: ['plaster', [p.face]], inn: ['plaster', [ramp(p.face)[3]]], wain: p.beam, post: p.beam, sk: ['stone', ['#9a98a2', '#a8a6ae'], 4], win: 'cross', door: 'plank', wood: '#a8683e' }),
  stone: (p) => ({ cap: ['slab', p.top2], face: ['stone', [p.face, shade(p.face, .95), shade(p.face, 1.05)]], win: 'cross', door: 'plank', wood: '#a8683e' }),
  brick: (p) => ({ cap: ['brick', p.top2, p.face], face: ['brick', [p.face, shade(p.face, .94), shade(p.face, 1.07)]], sk: ['stone', ['#9a96a2', '#a8a4ae'], 4], win: 'cross', door: 'plank', wood: '#a8683e' }),
  plank: (p) => ({ cap: ['beam', p.top2, p.top], face: ['plank', [p.face, shade(p.face, .94), shade(p.face, 1.06)]], win: 'shutter', door: 'plank', wood: p.face2 }),
  log: (p) => ({ cap: ['log', p.top2, ramp(p.face)[4]], face: ['plank', [p.face, shade(p.face, .94), shade(p.face, 1.06)]], win: 'cross', door: 'heavy', wood: p.face }),
  earth: (p) => ({ cap: ['log', p.top2, ramp(p.face)[3]], face: ['earth', [p.face, shade(p.face, .97), shade(p.face, 1.04)]], win: 'arch', door: 'plank', wood: '#9a6c44' }),
  boulder: (p) => ({ cap: ['snow', p.top2], face: ['boulder', [p.face, shade(p.face, .94), shade(p.face, 1.06)]], win: 'small', door: 'felt', wood: '#8a6248' })
};
// 玩家的宅子：每處樣式配一種材料，太暗的牆色提亮
{ const H = (id, mat, o) => { if (HOME_STYLE[id]) Object.assign(HOME_STYLE[id].wall, { mat }, o); };
  H('kiln', 'brick', { top2: '#a86450' }); H('zn_brick', 'brick', { top2: '#8a3e30', face: '#c65a44' }); H('qingzhuan', 'brick', { top2: '#74859a', face: '#8e9cac' });
  H('rammed', 'earth', { top2: '#9a7448', face: '#c4a274' }); H('yj_mud', 'earth'); H('zb', 'boulder', { top2: '#8088a0', face: '#868ea4' }); H('hyn', 'boulder'); H('dh', 'log');
  H('hs', 'plank', { top2: '#6a5440', face: '#7e6248' }); H('zy', 'plank'); H('qg', 'plank', { face: '#a07c54' }); H('zd', 'brick', { top2: '#6e8a80', face: '#94a69e' }); }
const YJ_GEN = new WeakMap();
function yjGen(p) { let m = YJ_GEN.get(p); if (!m) YJ_GEN.set(p, m = p.kind === 'tower' ? { cap: ['tower', p.face], face: ['stone', [p.face, shade(p.face, .94), shade(p.face, 1.05)]] } : YJ_GENF[p.mat || (p.kind === 'tile' ? 'tile' : 'stone')](p)); return m; }
// 寒淵：冰磚厚牆，原本那層雪一格一道，改用整條的雪
const YJ_LONE = { hanyuan: { [O.WALL_S]: { cap: ['snow', '#8aa4b8'], face: ['stone', ['#a4bccc', '#98b2c4', '#b0c8d6']], sk: ['stone', ['#86a0b2', '#90aabc'], 4], win: 'small', door: 'felt', wood: '#8a6248' } } };
const YJ_CITY = {};
function yjMat(base, tx, ty, p) {
  const T = yjTown(), N = YJ_LONE[CUR_MAP]; if (N && N[base] && !yjHomeHere(tx, ty)) return N[base]; if (!T || yjHomeHere(tx, ty)) return yjGen(p);
  if (base === O.WALL_T) return YJ_CITY[CUR_MAP] || (YJ_CITY[CUR_MAP] = T.city ? { cap: ['tower', T.city[1]], face: ['stone', [T.city[0], shade(T.city[0], .94), shade(T.city[0], 1.05)]], city: 1 } : yjGen(p));
  const b = BLD[BIN[K(tx, ty)]]; return T.wall[T.kind(b || { id: '' }, base)];
}

/* ---------- 牆頂 ---------- */
// 每種都有橫的（高 8，可以往下蓋到牆面 1–4 像素）與直的（寬 16）兩種畫法；橫直交會的地方蓋一塊轉角
const YJ_CAPS = {
  // 瓦：中間一條脊，兩邊一片片瓦，瓦頭是圓的
  tile: {
    h(g, C, x, y, w) {
      const T = ramp(C[1]), E = ramp(C[2]); R(g, T[2], x, y, w, 8); R(g, T[0], x, y, w, 1); R(g, T[4], x, y + 1, w, 1); R(g, T[2], x, y + 2, w, 1); R(g, T[0], x, y + 3, w, 1);
      for (let i = 0; i < w; i += 4) { R(g, T[3], x + i, y + 4, 1, 3); R(g, T[1], x + i + 3, y + 4, 1, 4); R(g, E[1], x + i, y + 6, 3, 3); R(g, E[2], x + i, y + 6, 3, 2); R(g, E[4], x + i, y + 6, 2, 1); R(g, T[0], x + i, y + 9, 3, 1); R(g, T[0], x + i + 3, y + 8, 1, 1); }
    },
    v(g, C, x, y, h) {
      const T = ramp(C[1]), E = ramp(C[2]); R(g, T[2], x, y, 16, h);
      for (let j = 0; j < h; j += 4) { R(g, T[3], x + 2, y + j, 12, 1); R(g, T[1], x + 2, y + j + 3, 12, 1); for (const a of [0, 13]) { R(g, T[0], x + a, y + j, 3, 4); R(g, E[2], x + a, y + j, 3, 3); R(g, E[4], x + a, y + j, 2, 1); } }
      R(g, T[0], x + 5, y, 6, h); R(g, T[4], x + 6, y, 2, h); R(g, T[2], x + 8, y, 2, h);
    },
    c(g, C, x, y) { const T = ramp(C[1]), E = ramp(C[2]); R(g, T[0], x + 3, y, 10, 8); R(g, T[2], x + 4, y + 1, 8, 6); R(g, T[4], x + 4, y + 1, 7, 1); R(g, E[2], x + 6, y + 2, 4, 4); R(g, E[4], x + 6, y + 2, 2, 2); }
  },
  // 磚：一排立磚壓頂，底下一排出頭的磚牙
  brick: {
    h(g, C, x, y, w) { const T = ramp(C[1]), E = ramp(C[2]); R(g, T[0], x, y, w, 8); for (let i = 0; i < w; i += 8) { R(g, T[2], x + i, y + 1, 7, 5); R(g, E[3], x + i, y + 1, 7, 1); R(g, T[1], x + i, y + 5, 7, 1); } R(g, E[2], x, y + 6, w, 1); for (let i = 0; i < w; i += 4) { R(g, T[2], x + i, y + 7, 2, 2); R(g, T[0], x + i, y + 9, 2, 1); } },
    v(g, C, x, y, h) { const T = ramp(C[1]), E = ramp(C[2]); R(g, T[0], x, y, 16, h); for (let j = 0; j < h; j += 4) for (const [a, w] of j & 4 ? [[1, 4], [6, 9]] : [[1, 9], [11, 4]]) { R(g, T[2], x + a, y + j, w, 3); R(g, E[3], x + a, y + j, w, 1); } },
    c(g, C, x, y) { const T = ramp(C[1]), E = ramp(C[2]); R(g, T[0], x + 3, y, 10, 8); R(g, E[2], x + 4, y + 1, 8, 6); R(g, E[4], x + 4, y + 1, 8, 1); R(g, T[2], x + 6, y + 3, 4, 2); }
  },
  // 圓木：一根粗木，底下一顆顆椽頭
  log: {
    h(g, C, x, y, w) { const T = ramp(C[1]), E = ramp(C[2]); R(g, T[2], x, y, w, 8); R(g, T[0], x, y, w, 1); R(g, T[4], x, y + 1, w, 1); R(g, T[3], x, y + 2, w, 1); R(g, T[1], x, y + 5, w, 2); R(g, T[0], x, y + 7, w, 1); for (let i = 0; i < w; i += 8) { R(g, T[1], x + i + 1, y + 4, 4, 1); R(g, T[0], x + i + 2, y + 7, 5, 4); R(g, E[2], x + i + 3, y + 7, 3, 3); R(g, E[4], x + i + 3, y + 7, 2, 1); R(g, T[1], x + i + 4, y + 8, 1, 1); } },
    v(g, C, x, y, h) { const T = ramp(C[1]); R(g, T[0], x, y, 16, h); R(g, T[2], x + 1, y, 14, h); R(g, T[3], x + 2, y, 3, h); R(g, T[4], x + 3, y, 1, h); R(g, T[1], x + 11, y, 4, h); for (let j = 0; j < h; j += 8) { R(g, T[1], x + 7, y + j + 1, 1, 5); R(g, T[3], x + 9, y + j + 4, 1, 3); } },
    // 轉角：疊起來的木頭，看得到年輪
    c(g, C, x, y) { const T = ramp(C[1]), E = ramp(C[2]); R(g, T[0], x + 3, y, 10, 9); R(g, T[0], x + 2, y + 1, 12, 7); R(g, E[2], x + 3, y + 1, 10, 7); R(g, E[4], x + 4, y + 1, 7, 1); R(g, T[2], x + 5, y + 2, 6, 5); R(g, E[3], x + 6, y + 3, 4, 3); R(g, T[1], x + 7, y + 4, 2, 1); }
  },
  // 方樑：兩條厚板併著，隔一段一道鐵箍，底下一條封簷板
  beam: {
    h(g, C, x, y, w, X) { const T = ramp(C[1]), E = ramp(C[2]); R(g, T[2], x, y, w, 8); R(g, T[0], x, y, w, 1); R(g, T[4], x, y + 1, w, 1); R(g, T[1], x, y + 3, w, 1); R(g, T[3], x, y + 4, w, 1); R(g, T[0], x, y + 6, w, 1); R(g, T[1], x, y + 7, w, 2); R(g, T[2], x, y + 7, w, 1); for (let i = 0; i < w; i += 4) R(g, T[0], x + i + 3, y + 8, 1, 1); if (X % 3 === 0) { R(g, E[0], x + w - 6, y + 1, 4, 5); R(g, E[2], x + w - 5, y + 1, 2, 5); R(g, E[4], x + w - 5, y + 2, 1, 1); } },
    v(g, C, x, y, h, Y) { const T = ramp(C[1]), E = ramp(C[2]); R(g, T[0], x, y, 16, h); R(g, T[2], x + 1, y, 6, h); R(g, T[4], x + 1, y, 1, h); R(g, T[1], x + 7, y, 1, h); R(g, T[2], x + 8, y, 7, h); R(g, T[3], x + 8, y, 1, h); R(g, T[1], x + 14, y, 1, h); R(g, T[1], x + 4, y + 3, 1, 7); R(g, T[1], x + 11, y + 9, 1, 6); if (Y % 3 === 0) { R(g, E[0], x, y + 9, 16, 4); R(g, E[2], x + 1, y + 10, 14, 2); for (const a of [3, 12]) R(g, E[4], x + a, y + 10, 1, 1); } },
    c(g, C, x, y) { const T = ramp(C[1]), E = ramp(C[2]); R(g, E[0], x + 3, y, 10, 8); R(g, T[3], x + 4, y + 1, 8, 6); R(g, T[4], x + 4, y + 1, 8, 1); R(g, E[2], x + 4, y + 1, 2, 2); R(g, E[2], x + 10, y + 1, 2, 2); R(g, E[2], x + 4, y + 5, 2, 2); R(g, E[2], x + 10, y + 5, 2, 2); }
  },
  // 葉子（棕櫚）與草：一根竹脊，兩邊葉尖垂下來、長短不一
  thatch: {
    h(g, C, x, y, w, X, Y) {
      const L = C[1], D = ramp(C[2]); R(g, D[1], x, y + 1, w, 8); R(g, L[0], x, y + 2, w, 6);
      for (let i = 0; i < w; i += 2) { const q = h2(X * 16 + i, Y, 9700), n = 6 + (q * 5 | 0), c = L[(q * 7 | 0) % 3]; R(g, c, x + i, y + 2, 2, n - 1); R(g, c, x + i, y + n, 1, 2); R(g, shade(c, .84), x + i + 1, y + 3, 1, n - 3); }
      R(g, D[0], x, y, w, 1); R(g, '#e6c884', x, y + 1, w, 1); R(g, '#c49a58', x, y + 2, w, 1); for (let i = 3; i < w; i += 8) R(g, D[0], x + i, y + 1, 1, 2);
    },
    v(g, C, x, y, h, Y, X) {
      const L = C[1], D = ramp(C[2]); R(g, D[1], x + 1, y, 14, h); R(g, L[0], x + 2, y, 12, h);
      for (let j = 0; j < h; j += 2) for (const s of [0, 1]) { const q = h2(X * 2 + s, Y * 16 + j, 9701), n = 5 + (q * 3 | 0), c = L[(q * 7 | 0) % 3], a = s ? x + 8 : x + 8 - n; R(g, c, a, y + j, n, 2); R(g, shade(c, .84), a, y + j + 1, n - 1, 1); }
      R(g, D[0], x + 6, y, 1, h); R(g, '#e6c884', x + 7, y, 1, h); R(g, '#c49a58', x + 8, y, 1, h); R(g, D[0], x + 9, y, 1, h); for (let j = 3; j < h; j += 8) R(g, D[0], x + 7, y + j, 2, 1);
    },
    c(g, C, x, y) { const L = C[1], D = ramp(C[2]); R(g, D[0], x + 4, y, 8, 7); R(g, '#c49a58', x + 5, y + 1, 6, 5); R(g, '#e6c884', x + 5, y + 1, 5, 1); R(g, L[2], x + 6, y + 2, 4, 3); R(g, L[0], x + 7, y + 3, 2, 1); }
  },
  // 石牆上厚厚一條雪
  snow: {
    h(g, C, x, y, w, X, Y) { const T = ramp(C[1]); R(g, T[1], x, y + 3, w, 5); R(g, T[0], x, y + 7, w, 1); for (let i = 0; i < w; i++) { const n = 4 + yjWave(X * 16 + i + (x & 15), Y, 0); R(g, '#c2d2e4', x + i, y - 1, 1, n + 2); R(g, '#f4f8fc', x + i, y - 1, 1, n); } R(g, '#ffffff', x, y, w, 1); },
    v(g, C, x, y, h, Y, X) { const T = ramp(C[1]); R(g, T[0], x, y, 16, h); R(g, T[2], x, y, 15, h); R(g, T[3], x, y, 1, h); for (let j = 0; j < h; j++) { const a = 1 + yjWave(Y * 16 + j, X, 1), b = 13 - yjWave(Y * 16 + j, X, 2); R(g, '#c2d2e4', x + a, y + j, b - a + 2, 1); R(g, '#f4f8fc', x + a, y + j, b - a, 1); } R(g, '#ffffff', x + 5, y, 4, h); },
    c() {}
  },
  // 一塊塊的石壓頂
  slab: {
    h(g, C, x, y, w) { const T = ramp(C[1]); R(g, T[0], x, y, w, 8); for (let i = 0; i < w; i += 8) { R(g, T[2], x + i, y + 1, 7, 6); R(g, T[3], x + i, y + 1, 7, 1); R(g, T[1], x + i, y + 6, 7, 1); } R(g, T[1], x, y + 8, w, 1); },
    v(g, C, x, y, h) { const T = ramp(C[1]); R(g, T[0], x, y, 16, h); for (let j = 0; j < h; j += 8) { R(g, T[2], x + 1, y + j, 14, 7); R(g, T[3], x + 1, y + j, 14, 1); R(g, T[3], x + 1, y + j, 1, 6); R(g, T[1], x + 14, y + j, 1, 7); } },
    c(g, C, x, y) { const T = ramp(C[1]); R(g, T[0], x + 3, y, 10, 8); R(g, T[3], x + 4, y + 1, 8, 6); R(g, T[4], x + 4, y + 1, 8, 1); }
  },
  // 城牆頂：走道的石板，邊上另外畫垛口
  tower: {
    h(g, C, x, y, w, X, Y) { yjTower(g, C, x, y, w, 8, X, Y, 0); }, v(g, C, x, y, h, Y, X) { yjTower(g, C, x, y, 16, h, X, Y, 0); }, c() {}
  }
};
// 0–2 的軟波，64 像素一輪
const yjWave = (p, q, s) => Math.round(1 + Math.sin((p + q * 13 + s * 21) * Math.PI / 16) * .6 + Math.sin((p + q * 7 + s * 9) * Math.PI / 8) * .55);
function yjTower(g, C, x, y, w, h, X, Y) {
  const T = yjPat('slab', [ramp(C[1])[3], C[1], shade(C[1], 1.05)]), a = (X * 16 + (x & 15)) & 127, b = (Y * 16 - 8) & 127; g.drawImage(yjCanvas(T), a, b, w, Math.min(h, 128 - b), x, y, w, Math.min(h, 128 - b)); if (128 - b < h) g.drawImage(yjCanvas(T), a, 0, w, h - 128 + b, x, y + 128 - b, w, h - 128 + b);
}
// 冬天（南山以外）牆頂蓋一層薄雪
const yjSnowy = () => SEASON === 3 && MAPS[CUR_MAP] && MAPS[CUR_MAP].out && MAPS[CUR_MAP].region !== 'nanshan';
function yjCap(g, M, sx, sy, tx, ty, h) {
  const k = K(tx, ty), W = (q) => isWallObj(OB[q]), L = tx > 0 && W(k - 1), Rt = tx < MW - 1 && W(k + 1), U = ty > 0 && W(k - MW), D = ty < MH - 1 && W(k + MW), y0 = sy - 8, C = M.cap, F = YJ_CAPS[C[0]], hz = h <= 8;
  const d = (dx, dy) => W(k + dy * MW + dx), mass = (L && U && d(-1, -1)) || (Rt && U && d(1, -1)) || (L && D && d(-1, 1)) || (Rt && D && d(1, 1)), tow = C[0] === 'tower', leaf = C[0] === 'thatch' || C[0] === 'snow';
  if (hz) F.h(g, C, sx, y0, 16, tx, ty);
  else {
    F.v(g, C, sx, y0, h, ty, tx); if (mass && C[0] === 'snow') R(g, '#f4f8fc', sx, y0, 16, h);
    // 兩格厚的牆中段：左右都是直的，不接橫的（不然一格一道，像梯子）
    const thick = (s) => U && D && d(s, -1) && d(s, 1);
    if (L && !thick(-1)) F.h(g, C, sx, y0, 8, tx, ty); if (Rt && !thick(1)) F.h(g, C, sx + 8, y0, 8, tx, ty);
  }
  const low = hz ? 8 : h;
  if (tow) {   // 垛口：沿著敞開的那一邊
    const T = ramp(M.face[1][0]), m = (x, y, w, hh) => { R(g, T[0], x, y, w, hh); R(g, T[2], x, y, w - 1, hh - 1); R(g, T[4], x, y, w - 1, 1); };
    if (hz) for (const x of [0, 8]) m(sx + x, sy - 5, 6, 6);
    if (!U && ty > 0) for (const x of [0, 8]) m(sx + x, y0 - 2, 6, 5);
    if (!L && tx > 0) for (let y = 0; y + 6 <= low; y += 8) m(sx, y0 + y, 5, 6);
    if (!Rt && tx < MW - 1) for (let y = 0; y + 6 <= low; y += 8) m(sx + 11, y0 + y, 5, 6);
  } else if (!mass) {
    if (hz ? U : L || Rt || !U) F.c(g, C, sx, y0);
    if (!leaf) { const O2 = ramp(C[1])[0]; if (!L && tx > 0 && hz) R(g, O2, sx, y0, 1, 8); if (!Rt && tx < MW - 1 && hz) R(g, O2, sx + 15, y0, 1, 8); if (!hz && !U && ty > 0) R(g, O2, sx, y0, 16, 1); }
  }
  if (tow ? (yjTown() && yjTown().snow) || yjSnowy() : C[0] !== 'snow' && yjSnowy()) {
    if (tow) { for (let j = 0; j < low; j++) for (let i = 0; i < 16; i++) { const n = vnoise((tx * 16 + i) / 13, (ty * 16 + j) / 8, 9705); if (n > .6) R(g, n > .66 ? '#f6fafc' : '#c6d4e2', sx + i, y0 + j, 1, 1); } }
    else if (hz || (mass && !U)) for (let i = 0; i < 16; i++) { const n = 1 + yjWave(tx * 16 + i, ty, 0); R(g, '#c6d4e2', sx + i, y0, 1, n + 1); R(g, '#f6fafc', sx + i, y0, 1, n); }
    else for (let j = 0; j < h; j++) { const a = 4 + yjWave(ty * 16 + j, tx, 1), b = 11 - yjWave(ty * 16 + j, tx, 2); R(g, '#c6d4e2', sx + a, y0 + j, b - a + 1, 1); R(g, '#f6fafc', sx + a, y0 + j, b - a, 1); }
  }
}

/* ---------- 牆面、窗 ---------- */
function yjFill(g, f, sx, y, h, tx, ty) { const T = yjFaceT(f[0], f[1]), b = (ty & 3) * 16; g.drawImage(yjCanvas(T), (tx * 16) & 127, b + 16 - h, 16, h, sx, y, 16, h); }
function yjFaceDraw(g, M, sx, sy, tx, ty, L, Rt) {
  const inn = BIN[K(tx, Math.min(MH - 1, ty + 1))] >= 0, f = inn && M.inn || M.face, H = (i) => h2(tx, ty, 9710 + i);
  yjFill(g, f, sx, sy, 16, tx, ty);
  if (inn && M.wain) {   // 屋裡：腰線、一塊塊的腰板
    const B = ramp(M.wain); R(g, B[1], sx, sy + 9, 16, 7); R(g, B[4], sx, sy + 9, 16, 1); R(g, B[0], sx, sy + 10, 16, 1);
    for (const a of [0, 8]) { R(g, B[2], sx + a, sy + 11, 7, 4); R(g, B[3], sx + a, sy + 11, 7, 1); } R(g, B[0], sx, sy + 15, 16, 1);
  } else {
    if (M.sk) { yjFill(g, M.sk, sx, sy + 16 - M.sk[2], M.sk[2], tx, ty); R(g, ramp(M.sk[1][0])[4], sx, sy + 16 - M.sk[2], 16, 1); R(g, 'rgba(40,26,60,.22)', sx, sy + 15 - M.sk[2], 16, 1); }
    if (M.moss && H(0) < .4) { const x = sx + (H(1) * 11 | 0); R(g, '#7c9c62', x, sy + 13, 5, 2); R(g, '#9aba74', x + 1, sy + 12, 3, 1); }
  }
  if (M.band) { const B = ramp(M.band); R(g, B[2], sx, sy + 5, 16, 2); for (let i = 0; i < 16; i += 4) R(g, f[1][0], sx + i, sy + 5, 2, 1); R(g, B[1], sx, sy + 7, 16, 1); }   // 一道鋸齒花邊
  if (M.city && CUR_MAP === 'zhendong') for (let y = 3; y < 14; y += 4) for (let x = 2; x < 15; x += 4) if (h2(tx * 16 + x, ty * 16 + y, 3920) < .78) { R(g, '#c4d4cc', sx + x, sy + y, 2, 2); R(g, '#64786f', sx + x + 1, sy + y + 1, 1, 1); }   // 鎮東的城牆刻著字
  if (M.city && CUR_MAP === 'zhennan' && ty % 2 === 0) R(g, '#f2c860', sx + 5, sy + 3, 6, 1);
  if (M.post) {
    const B = ramp(M.post), po = (x) => { R(g, B[2], x, sy, 3, 15); R(g, B[4], x, sy, 1, 15); R(g, B[0], x + 2, sy, 1, 15); R(g, B[0], x, sy + 15, 3, 1); };
    if (!L || tx % 3 === 0) po(sx); if (!Rt) po(sx + 13);
  }
  // 簷下的影子、牆腳
  R(g, 'rgba(40,26,60,.34)', sx, sy, 16, 2); R(g, 'rgba(40,26,60,.16)', sx, sy + 2, 16, 2); R(g, 'rgba(40,26,60,.3)', sx, sy + 15, 16, 1);
}
// 窗：外框照 light.js 的窗光對在格子中間偏上。win：0 白天、1 亮燈、2 熄燈的夜裡
const YJ_WINDOW = {
  // 十字木窗，窗台一排花（冬天積雪）
  cross(g, W, P, x, y, tx) {
    R(g, OUT, x + 2, y + 3, 12, 10); R(g, W[2], x + 3, y + 3, 10, 9); R(g, W[4], x + 3, y + 3, 10, 1); P(x + 4, y + 4, 8, 7); R(g, W[1], x + 7, y + 4, 2, 7); R(g, W[1], x + 4, y + 7, 8, 1);
    R(g, OUT, x + 1, y + 11, 14, 4); R(g, W[2], x + 2, y + 12, 12, 2); R(g, W[4], x + 2, y + 12, 12, 1);
    if (SEASON === 3) R(g, '#f4f8fb', x + 2, y + 11, 12, 1); else { R(g, '#5a9a4c', x + 2, y + 11, 12, 1); R(g, '#86c068', x + 3, y + 10, 10, 1); for (let i = 0; i < 3; i++) { R(g, ['#f0705c', '#fad05a', '#f4aac4'][(tx + i) % 3], x + 3 + i * 4, y + 9, 2, 2); R(g, '#fff6d0', x + 3 + i * 4, y + 9, 1, 1); } }
  },
  // 小窗，兩扇木窗板往外開
  shutter(g, W, P, x, y) {
    R(g, OUT, x + 4, y + 3, 8, 10); P(x + 5, y + 4, 6, 8); R(g, W[1], x + 5, y + 7, 6, 1); R(g, W[1], x + 7, y + 4, 1, 8);
    for (const a of [0, 11]) { R(g, OUT, x + a, y + 3, 5, 10); R(g, W[3], x + a + 1, y + 4, 3, 8); R(g, W[4], x + a + 1, y + 4, 3, 1); R(g, W[1], x + a + 1, y + 7, 3, 1); R(g, W[1], x + a + 1, y + 10, 3, 1); }
  },
  // 土牆挖的圓頂窗，三根直木
  arch(g, W, P, x, y) {
    R(g, W[1], x + 2, y + 5, 12, 8); R(g, W[1], x + 3, y + 3, 10, 2); R(g, W[1], x + 5, y + 2, 6, 1); R(g, W[4], x + 5, y + 2, 5, 1); R(g, W[3], x + 2, y + 5, 1, 7); R(g, OUT, x + 4, y + 4, 8, 8); R(g, OUT, x + 3, y + 5, 10, 7); P(x + 4, y + 5, 8, 7); P(x + 5, y + 4, 6, 1);
    for (const a of [5, 8, 10]) { R(g, W[2], x + a, y + 4, 1, 8); } R(g, W[2], x + 1, y + 12, 14, 2); R(g, W[4], x + 1, y + 12, 14, 1);
  },
  // 厚牆上的小窗，窗台上一團雪
  small(g, W, P, x, y) {
    R(g, W[0], x + 3, y + 3, 10, 9); R(g, W[3], x + 3, y + 3, 10, 2); R(g, W[2], x + 3, y + 5, 2, 6); R(g, W[2], x + 11, y + 5, 2, 6); R(g, OUT, x + 5, y + 5, 6, 6); P(x + 6, y + 6, 4, 4); R(g, W[1], x + 7, y + 5, 1, 6);
    R(g, '#c2d2e4', x + 2, y + 11, 12, 3); R(g, '#f6fafc', x + 2, y + 10, 12, 3); R(g, '#ffffff', x + 4, y + 9, 7, 2);
  },
  // 月洞窗：圓的，竹枝斜斜的格
  moon(g, W, P, x, y) {
    const c = (r, f) => { for (let j = -r; j <= r; j++) { const n = Math.round(Math.sqrt((r + .4) * (r + .4) - j * j)); f(x + 8 - n, y + 8 + j, n * 2, 1); } };
    c(6, (a, b, w, h) => R(g, W[1], a, b, w, h)); c(5, (a, b, w, h) => R(g, W[3], a, b, w, h)); c(4, (a, b, w, h) => P(a, b, w, h));
    R(g, W[1], x + 6, y + 4, 1, 8); R(g, W[1], x + 9, y + 4, 1, 8); R(g, W[1], x + 4, y + 7, 8, 1); R(g, '#7cae62', x + 10, y + 5, 2, 1); R(g, '#7cae62', x + 7, y + 9, 2, 1);
  },
  // 通風的格窗：寬寬一面斜方格
  lattice(g, W, P, x, y) {
    R(g, OUT, x + 1, y + 3, 14, 10); R(g, W[2], x + 2, y + 4, 12, 8); R(g, W[4], x + 2, y + 4, 12, 1); P(x + 3, y + 5, 10, 6);
    for (let j = 0; j < 6; j++) for (let i = 0; i < 10; i++) if ((i + j) % 4 === 0 || (i - j + 12) % 4 === 0) R(g, W[1], x + 3 + i, y + 5 + j, 1, 1);
  }
};
const YJ_GLASS = [['#7cb4d0', '#a0d2e6', '#e2f6fb'], ['#f0b050', '#fcd878', '#fff4c0'], ['#2c3856', '#3a486c', '#566a8c']];
function yjWindow(g, M, sx, sy, tx, win) {
  const L = YJ_GLASS[win]; YJ_WINDOW[M.win || 'cross'](g, ramp(M.wood || '#a8683e'), (x, y, w, h) => { R(g, L[1], x, y, w, h); if (h > 2) { R(g, L[0], x, y + h - 2, w, 2); R(g, L[2], x, y, Math.min(3, w), 2); } }, sx, sy, tx);
}
// art.js drawWall 轉過來；回傳 false 就照舊（斷牆）
function yjWall(g, type, sx, sy, tx, ty, southWall, win, p) {
  const base = type === O.WIN_H ? O.WALL_H : type === O.WIN_S ? O.WALL_S : type; if (base === O.WALL_R) return false;
  const k = K(tx, ty), M = yjMat(base, tx, ty, p || WALLPAL[base]);
  if (!southWall) {
    yjFaceDraw(g, M, sx, sy, tx, ty, tx > 0 && isWallObj(OB[k - 1]), tx < MW - 1 && isWallObj(OB[k + 1]));
    if (type !== base) yjWindow(g, M, sx, sy, tx, win || 0);
  }
  yjCap(g, M, sx, sy, tx, ty, southWall ? 24 : 8);
  return true;
}
// 六座鎮的牆：不經過各圖自己的換色（那幾支會再疊一層線）；宅子照舊往下傳
{ const D0 = drawWall; drawWall = function (g, type, sx, sy, tx, ty, southWall, win) { return (yjTown() || YJ_LONE[CUR_MAP]) && type !== O.WALL_R && !yjHomeHere(tx, ty) ? void yjWall(g, type, sx, sy, tx, ty, southWall, win) : D0.apply(this, arguments); }; }

/* ---------- 門 ---------- */
// 門洞 12 寬（x+2 起）、從 y+2 到 y+14；W 木色的五階
const YJ_DOORS = {
  plank(g, W, x, y) { for (const [a, w] of [[3, 3], [6, 4], [10, 3]]) { R(g, W[2], x + a, y + 3, w, 12); R(g, W[4], x + a, y + 3, 1, 11); R(g, W[1], x + a + w - 1, y + 3, 1, 12); } for (const b of [5, 11]) { R(g, W[1], x + 3, y + b, 10, 2); R(g, W[3], x + 3, y + b, 10, 1); } yjRing(g, x + 11, y + 8); },
  double(g, W, x, y) { for (const a of [3, 8]) { R(g, W[2], x + a, y + 3, 5, 12); R(g, W[4], x + a, y + 3, 5, 1); R(g, W[3], x + a, y + 3, 1, 12); for (const b of [5, 12]) for (const c of [1, 3]) R(g, '#f0cc62', x + a + c, y + b, 1, 1); } R(g, OUT, x + 8, y + 3, 1, 12); R(g, W[0], x + 7, y + 3, 1, 12); yjRing(g, x + 5, y + 8); yjRing(g, x + 10, y + 8); },
  heavy(g, W, x, y) { for (const [a, w] of [[3, 5], [8, 5]]) { R(g, W[2], x + a, y + 3, w, 12); R(g, W[4], x + a, y + 3, 1, 12); R(g, W[1], x + a + w - 1, y + 3, 1, 12); } for (const b of [5, 11]) { R(g, '#5a5666', x + 3, y + b, 10, 2); R(g, '#9a96a6', x + 3, y + b, 10, 1); R(g, '#e0dce6', x + 4, y + b, 1, 1); R(g, '#e0dce6', x + 11, y + b, 1, 1); } yjRing(g, x + 7, y + 8); },
  bamboo(g, W, x, y) { for (let a = 3; a < 13; a += 2) { R(g, '#b4c07a', x + a, y + 3, 2, 12); R(g, '#d8e0a0', x + a, y + 3, 1, 12); } for (const b of [4, 9, 13]) { R(g, '#7e8a4c', x + 3, y + b, 10, 1); } R(g, W[1], x + 7, y + 3, 1, 12); yjRing(g, x + 9, y + 7); },
  slat(g, W, x, y) { R(g, W[2], x + 3, y + 3, 10, 12); for (let b = 4; b < 14; b += 2) { R(g, W[4], x + 4, y + b, 3, 1); R(g, W[4], x + 9, y + b, 3, 1); R(g, W[0], x + 4, y + b + 1, 3, 1); R(g, W[0], x + 9, y + b + 1, 3, 1); } R(g, W[0], x + 7, y + 3, 1, 12); R(g, W[4], x + 8, y + 3, 1, 12); yjRing(g, x + 6, y + 8); },
  // 毛氈門簾：厚厚一塊，下緣一排穗、中間一道花邊
  felt(g, W, x, y) { R(g, '#a04a44', x + 3, y + 3, 10, 11); R(g, '#c46a58', x + 3, y + 3, 10, 2); R(g, '#8a3a3a', x + 7, y + 5, 2, 9); R(g, '#c46a58', x + 4, y + 5, 1, 8); for (let i = 0; i < 10; i += 2) { R(g, '#f4e4c0', x + 3 + i, y + 8 + (i >> 1 & 1), 2, 1); R(g, '#f4e4c0', x + 3 + i, y + 14, 1, 1); } R(g, '#f4e4c0', x + 3, y + 11, 10, 1); }
};
function yjRing(g, x, y) { R(g, '#8a6424', x, y, 2, 3); R(g, '#f6d470', x, y, 2, 2); R(g, '#fff4bc', x, y, 1, 1); }
const YJ_CURT = { wild: ['#5a78a0', '#7e9cc0', '#f0e6cc'], guandao: ['#4a6a78', '#6a8c98', '#e8e4d0'], zhenxi: ['#c06a40', '#dc9060', '#fbe8c0'], zhendong: ['#5a8a7c', '#80b0a0', '#f4f2e0'], zhennan: ['#e0a040', '#f4c468', '#c04a34'] };
function yjDoor(g, sx, sy, open, tx, ty, wall, locked, sign) {
  const base = wall === undefined ? O.WALL_H : wall, p = WALLPAL[base] || WALLPAL[O.WALL_H], M = yjMat(WALLPAL[base] ? base : O.WALL_H, tx, ty, p), W = ramp(M.wood || '#a8683e'), T = yjTown(), dd = DOORS[K(tx, ty)], b = dd && BLD[dd.b], k = K(tx, ty);
  yjFaceDraw(g, M, sx, sy, tx, ty, true, true);
  // 門框：楣、兩邊的框、石檻
  R(g, OUT, sx + 1, sy + 1, 14, 15); R(g, W[1], sx + 2, sy + 1, 12, 14); R(g, W[3], sx + 1, sy + 1, 14, 2); R(g, W[4], sx + 1, sy + 1, 14, 1); R(g, W[2], sx + 1, sy + 3, 2, 12); R(g, W[3], sx + 1, sy + 3, 1, 12); R(g, W[1], sx + 13, sy + 3, 2, 12); R(g, OUT, sx + 3, sy + 3, 10, 12);
  const jail = b && /jail/.test(b.id) && dd.inner, shop = T && YJ_CURT[CUR_MAP] && b && BSIGN[b.id] && !dd.inner;
  if (open) {
    R(g, '#2c2436', sx + 3, sy + 3, 10, 12); R(g, '#4a3e52', sx + 4, sy + 10, 8, 5); R(g, '#6a5a68', sx + 5, sy + 13, 7, 2);
    if (M.door === 'felt') { R(g, '#a04a44', sx + 3, sy + 3, 4, 10); R(g, '#c46a58', sx + 3, sy + 3, 4, 2); R(g, '#f4e4c0', sx + 3, sy + 9, 3, 1); R(g, '#f4e4c0', sx + 3, sy + 13, 1, 1); R(g, '#f4e4c0', sx + 5, sy + 12, 1, 1); }
    else if (jail) for (const a of [3, 5]) { R(g, '#6a6e7e', sx + a, sy + 3, 1, 12); R(g, '#b0b4c2', sx + a, sy + 3, 1, 3); }
    else { R(g, W[2], sx + 3, sy + 3, 3, 12); R(g, W[4], sx + 3, sy + 3, 1, 12); R(g, W[0], sx + 5, sy + 4, 1, 11); R(g, '#f6d470', sx + 4, sy + 8, 1, 2); }
  } else if (jail) {   // 柵門
    R(g, '#2c2436', sx + 3, sy + 3, 10, 12); for (let a = 3; a < 13; a += 3) { R(g, '#6a6e7e', sx + a, sy + 3, 2, 12); R(g, '#b0b4c2', sx + a, sy + 3, 1, 12); } R(g, '#5a5e6e', sx + 3, sy + 7, 10, 2); R(g, '#b0b4c2', sx + 3, sy + 7, 10, 1);
  } else YJ_DOORS[M.door || 'plank'](g, W, sx, sy);
  if (shop) { const C = YJ_CURT[CUR_MAP]; for (const [a, w] of [[3, 3], [6, 4], [10, 3]]) { R(g, C[0], sx + a, sy + 3, w, 5); R(g, C[1], sx + a, sy + 3, w - 1, 4); R(g, C[2], sx + a, sy + 5, w - 1, 1); } R(g, W[4], sx + 2, sy + 2, 12, 1); }   // 鋪子：半截的布簾
  if (locked) { R(g, OUT, sx + 5, sy + 8, 6, 6); R(g, OUT, sx + 6, sy + 6, 4, 2); R(g, '#e4e8f0', sx + 7, sy + 7, 2, 1); R(g, '#a4aabc', sx + 6, sy + 9, 4, 4); R(g, '#e4e8f0', sx + 6, sy + 9, 4, 1); R(g, OUT, sx + 7, sy + 10, 2, 2); }
  const S0 = ramp((T && T.step) || '#a8a4b0'); R(g, S0[1], sx + 1, sy + 14, 14, 2); R(g, S0[4], sx + 1, sy + 14, 14, 1);
  yjCap(g, M, sx, sy, tx, ty, 8);
  if (sign) { R(g, OUT, sx + 1, sy - 12, 14, 12); R(g, '#f4e8cc', sx + 2, sy - 11, 12, 10); R(g, '#d8c49a', sx + 2, sy - 2, 12, 1); PX(g, ICONS[sign][0], Object.assign({ o: OUT }, ICONS[sign][1]), sx + 4, sy - 10); }
}
// art.js drawDoor 轉過來：一扇門畫一次就留著（跟牆放在同一個快取，換圖換季一起清）
function yjDoorPut(g, sx, sy, open, tx, ty, wall, locked, sign) {
  const key = 'd' + [K(tx, ty), open ? 1 : 0, locked ? 1 : 0, sign || '', wall].join(); let c = WALLC.get(key);
  if (!c) { let q; [c, q] = mkc(16, 28); yjDoor(q, 0, 12, open, tx, ty, wall, locked, sign); WALLC.set(key, c); }
  g.drawImage(c, sx, sy - 12);
}

/* ---------- 地：哪一格鋪什麼 ---------- */
const YJ_WOODG = ['#bd8a5b', '#b07c4f', '#c79566'], YJ_STONEG = ['#aeaab8', '#a4a0b0', '#b8b4be'], YJ_EARTH = ['#927c62', '#a08a6e', '#ae987a', '#bca88a'];
// 這三種屋裡的地在別張圖也換；六鎮另外各有自己的屋裡地磚
const YJ_INF = () => new Set([G.WOOD, G.STONE, G.TAMP, G.FLAG, G.ZB_FLOOR, G.ZD_FLOOR, G.ZN2_FLOOR]);
// 一間一間分開（牆與門隔開），看擺了什麼決定鋪什麼：有床的小間鋪疊蓆、打鐵的鋪磚、灶邊一圈石磚，其餘照這棟的用途
function yjRooms(plan, T, set) {
  const seen = new Uint8Array(MW * MH), cls = atCls(), F = T && T.fl;
  const spec = (s) => (s[0] === 'earth' ? { earth: yjPal(T.soil.TAMP && T.soil.TAMP.length ? T.soil.TAMP : YJ_EARTH) } : { t: yjPat(s[0], s[1]) });
  for (let k0 = 0; k0 < MW * MH; k0++) {
    if (seen[k0] || BIN[k0] < 0 || isWallObj(OB[k0])) continue;
    const bi = BIN[k0], b = BLD[bi], q = [k0], cook = [], smith = b && /smith|forge/.test(b.id); seen[k0] = 1; let bed = 0, forge = 0, counter = 0;
    for (let i = 0; i < q.length; i++) {
      const k = q[i], x = k % MW, y = (k / MW) | 0, o = OB[k], c = cls[o]; if (c === 'forge' && smith) forge++; else if (/^(cook|med|forge|kiln)$/.test(c)) cook.push(k); if (o === O.BED) bed++; if (o === O.COUNTER) counter++;
      for (const [dx, dy] of DIRS) { const n = k + dx + dy * MW; if (inb(x + dx, y + dy) && !seen[n] && BIN[n] === bi && !isWallObj(OB[n])) { seen[n] = 1; q.push(n); } }
    }
    const id = b ? b.id : '', own = !!F && !yjHomeHere(k0 % MW, (k0 / MW) | 0) && !/^home_/.test(id); let s = null;
    if (own) {
      const kind = T.kind(b, b.wall), house = b.house || /_[a-z]*h\d+$|hut|_v\d/.test(id);
      s = forge ? F.forge : bed && q.length <= 20 && !counter && !house && !/bar|camp/.test(id) ? F.room : F[id] || (kind === 'shed' && F.shed) || (house ? F.house : /store|granary|cang|yizhuang|b_yi|tan$|ration|ars|jun|salt/.test(id) ? F.store : kind === 'hall' && !/market|star|guo|xiang|tong/.test(id) ? F.hall : F.shop);
    }
    const near = new Set(); if (own) for (const c of cook) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) near.add(c + i + j * MW);
    for (const k of q) {
      const t = GR[k]; if (!set.has(t)) continue;
      const wood = F ? F.house[1] : YJ_WOODG;
      plan[k] = own ? spec(near.has(k) ? F.cook : s) : t === G.WOOD ? { t: yjPat('plank', wood) } : t === G.TAMP ? { earth: yjPal(YJ_EARTH) } : { t: yjPat('slab', F && F.hall[0] === 'slab' ? F.hall[1] : YJ_STONEG) };
    }
  }
}
const yjPal = (a) => a.map(yjC);
// 土的深淺：每 2×2 像素算一次，記著（每張圖一樣，換圖不必重算）
let YJ_NC = null;
function yjN(a, b) { if (!YJ_NC) YJ_NC = new Uint8Array(MW * MH * 64); const o = b * MW * 8 + a; return (YJ_NC[o] || (YJ_NC[o] = 1 + Math.round((vnoise(a * 2 / 23, b * 2 / 15, 9750) * .62 + dcN8(a * 2, b * 2, 70) * .38) * 250))) / 250; }
// 土：大塊軟軟的深淺，零星圓圓的小石子與淺淺的踩痕
let yjSX = -1, yjSY = -1, yjSQ = 0;   // 上一次那一塊的亂數：相鄰的像素多半在同一塊
function yjSoil(px, py, P) {
  const m = yjN(px >> 1, py >> 1), i = m < .4 ? 1 : m < .64 ? 2 : 3, cx = Math.floor(px / 26), cy = Math.floor(py / 18); if (cx !== yjSX || cy !== yjSY) { yjSX = cx; yjSY = cy; yjSQ = h2(cx, cy, 9751); } const q = yjSQ;
  if (q < .5) {
    const x = px - cx * 26 - 3 - ((q * 991 | 0) % 13), y = py - cy * 18 - 3 - ((q * 577 | 0) % 8);
    if (q < .2) { const e = ((x - 4) / 4.4) ** 2 + ((y - 2) / 2.4) ** 2; if (e < 1) return P[y < 2 ? Math.max(0, i - 1) : i]; if (e < 1.7 && y > 2) return P[3]; }
    else if (q < .4) { for (const [a, b, w] of [[0, 0, 3], [5, 3, 2]]) if (x >= a && x < a + w && y >= b && y < b + 2) return y === b ? yjMul(P[3], 1.08) : yjMul(P[0], .9); }
  }
  return P[i];
}
// 哪些色是「原本的土」：換成 yjSoil 的，草邊、車轍、濕土那些已經調過深淺的不動
function yjSoilMap(T) {
  const L = new Map(), add = (t, old, pal) => L.set(t, { old: new Set(old.map(yjC)), pal: yjPal(pal) }), S = SOILPAL[G.PATH].map((c) => '#' + c.map((v) => v.toString(16).padStart(2, '0')).join(''));
  const own = T && T.soil;
  add(G.PATH, S, S); add(G.LOESS, RDC[G.LOESS], own && own.LOESS || ['#a08250', '#ae905e', '#bc9e6a', '#cab07e']); add(G.TAMP, RDC[G.TAMP], own && own.TAMP || YJ_EARTH);
  if (own && own.ZN2_RED) add(G.ZN2_RED, ZN2G.red.concat('#d8885a', '#5a2416'), own.ZN2_RED), add(G.ZN2_SLOPE, ZN2G.slope.concat('#7a9a48', '#5a7a38'), ['#8a6034', '#98703c', '#92803e', '#a49248']);
  return L;
}
/* ---------- 廣場的花紋：一圈圈嵌的彩石 ---------- */
// 回傳顏色編號 0–3，-1 是照原本的石板。u、v 是離中心幾像素
function yjMedal(D, u, v) {
  const r = Math.hypot(u, v), R1 = D.r, r0 = D.r0 || 0; if (r > R1 || r < r0) return -1;
  const e = R1 - r; if (!D.whole) { if (e < 3) return 0; if (e < 5) return 3; } if (r0 && r - r0 < 2) return 0;
  const w = R1 - 5 - r0, t = (r - r0) / w, a = Math.atan2(v, u) / (Math.PI * 2) * D.n + D.n, f = Math.abs(a - Math.floor(a) - .5) * 2;
  switch (D.k) {
    case 'flame': return t > .82 ? 0 : t > .6 ? 3 : t > .26 ? (f < .55 ? 0 : 1) : 3;
case 'wave': { const z = t * 3.4 + f * .55, q = z - Math.floor(z); return q < .2 ? 3 : Math.floor(z) & 1 ? 1 : q < .5 ? 2 : 0; }
    case 'key': { const m = Math.max(Math.abs(u), Math.abs(v)) / w; return t > .8 ? (f > .5 ? 0 : 1) : t > .74 ? 3 : m > .5 ? 1 : m > .42 ? 0 : m > .3 ? 3 : m > .22 ? 0 : m > .1 ? 1 : 0; }
    case 'snowflake': { const z = r * Math.sin((1 - f) * Math.PI / 2 / 3 * 1.0), h = r * Math.cos((1 - f) * Math.PI / 6); return t > .84 ? 0 : z < 2.4 ? 3 : Math.abs(h - R1 * .5) < 2.2 && z < 13 || Math.abs(h - R1 * .3) < 2 && z < 9 ? 3 : t > .78 ? 2 : 1; }
    case 'lotus': { const p = .42 + .34 * Math.sqrt(Math.max(0, 1 - f * f)); return t > .84 ? 0 : t < .16 ? 3 : t < .22 ? 0 : t < p - .07 ? (t < p * .55 ? 3 : 2) : t < p ? 0 : 1; }
    default: return t > .86 ? 1 : f < 1 - t * 1.1 ? (f < .72 - t ? 3 : 2) : 0;
  }
}

// 底圖裡座標 c 的那塊，離世界座標 p 最近的一份在哪（whole：花紋一整顆石頭一個色）
const yjNear = (c, p) => { let d = c - (p & 127); if (d > 64) d -= 128; else if (d < -64) d += 128; return p + d; };
/* ---------- 地：整張一次畫好（art_floor.js floorPass 轉過來，在各圖自己的地面之後、圓邊與水之前） ---------- */
function yjFloor(g) {
  const T = yjTown() || (typeof ymHere === 'function' && ymHere()), N = MW * MH, W = MW * 16, H = MH * 16, plan = new Array(N).fill(null), pave = new Array(N).fill(null), set = YJ_INF();
  yjRooms(plan, T, set);
  if (T) for (const n in T.pave) { const s = T.pave[n], t = yjPat(s[0], s[1]); for (let k = 0; k < N; k++) if (GR[k] === G[n] && BIN[k] < 0 && (!s[2] || ymIn(s, k))) pave[k] = t; }
  const soil = yjSoilMap(T);
  // 沒有要換的地（多半是地城）就不讀整張圖
  if (!pave.some(Boolean) && !plan.some(Boolean) && !GR.some((t, k) => BIN[k] < 0 && soil.has(t))) return yjFloorTop(g, T);
  const im = g.getImageData(0, 0, W, H), d = new Uint32Array(im.data.buffer), Dm = T && T.medal, mc = Dm && Dm.c.map(yjC), mb = Dm && yjC(Object.values(T.pave)[0][1][0]), ml = Dm && ((mb & 255) + ((mb >> 8) & 255)) / 2;
  for (let k = 0; k < N; k++) {
    const sm = BIN[k] < 0 && soil.get(GR[k]); if (!sm) continue; const tx = k % MW, ty = (k / MW) | 0, x0 = tx * 16, y0 = ty * 16;
    let mix = false; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (inb(tx + a, ty + b) && GR[k + a + b * MW] !== GR[k]) mix = true;
    for (let py = y0; py < y0 + 16; py++) for (let px = x0; px < x0 + 16; px++) if (sm.old.has(d[py * W + px])) {
      // 兩種土相接的邊歪一點，不照格子切
      if (!mix) { d[py * W + px] = yjSoil(px, py, sm.pal); continue; }
      const ax = clamp((px + (vnoise(px / 9, py / 9, 9770) - .5) * 18) >> 4, 0, MW - 1), ay = clamp((py + (vnoise(px / 9, py / 9, 9771) - .5) * 18) >> 4, 0, MH - 1), n = ay * MW + ax, sn = BIN[n] < 0 && soil.get(GR[n]);
      d[py * W + px] = yjSoil(px, py, (sn || sm).pal);
    }
  }
  const src = d.slice();
  // 天然的地（鋪面的邊對著它才缺角）；水另外砌岸
  const soft = (x, y) => { if (!inb(x, y)) return false; const k = y * MW + x, t = GR[k]; return !pave[k] && BIN[k] < 0 && DC_NAT.has(t) && !dcWet(t); };
  // 一塊石頭鋪不鋪：靠近草與土的隨機缺幾塊，外面零星多幾塊
  const keep = new Map(); let lP = null, lid = 0, lx = 0, ly = 0, lv = 0;   // 跟左邊那一點同一塊石頭就不用再查
  const sees = (P, px, py) => { const id = P.id[(py & 127) * 128 + (px & 127)]; if (id === lid && P === lP && py === ly && px === lx + 1) { lx = px; return lv; } lv = look(P, px, py); lP = P; lid = id; lx = px; ly = py; return lv; };
  const look = (P, px, py) => {
    const q = (py & 127) * 128 + (px & 127), id = P.id[q]; if (!id) return 0;
    const cx = Math.round(yjNear(P.cx[id], px)), cy = Math.round(yjNear(P.cy[id], py)), key = cy * 4096 + cx; let v = keep.get(key); if (v !== undefined) return v;
    const tx = clamp(cx >> 4, 0, MW - 1), ty = clamp(cy >> 4, 0, MH - 1), i = cx & 15, j = cy & 15, h = h2(cx, cy, 9760), me = !soft(tx, ty); let e = 99;
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if ((a || b) && soft(tx + a, ty + b) === me) e = Math.min(e, Math.hypot(a ? (a < 0 ? i : 15 - i) : 0, b ? (b < 0 ? j : 15 - j) : 0));
    v = me ? (e < 6 && h < .34 ? 0 : 1) : e < 5 && h < .4 ? 1 : 0;
    if (v) v = [.95, 1, 1, 1.045][(h2(cx, cy, 9761) * 4) | 0]; keep.set(key, v); return v;
  };
  const isG = (t) => t === G.GRASS || t === G.DGRASS;
  for (let ty = 0; ty < MH; ty++) for (let tx = 0; tx < MW; tx++) {
    const k = ty * MW + tx, x0 = tx * 16, y0 = ty * 16, F = plan[k];
    if (F) {
      // 牆的影子：靠牆一圈，北邊寬、左右窄，角落是圓的
      const w = (a, b) => inb(tx + a, ty + b) && isWallObj(OB[k + a + b * MW]), n = w(0, -1), l = w(-1, 0), r = w(1, 0), s = w(0, 1), nl = w(-1, -1), nr = w(1, -1), P = F.t;
      const df = (a, b) => { const q = plan[k + a + b * MW]; return q && q.t !== F.t; }, dl = df(-1, 0), dt = df(0, -1), near = n || l || r || s || nl || nr; let pi = 0, pk = 1;
      for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
        const px = x0 + i, py = y0 + j, o = py * W + px; let c = P ? P.px[(py & 127) * 128 + (px & 127)] : yjSoil(px, py, F.earth), kk = 1, e = 99;
        if (P) { const id = P.id[(py & 127) * 128 + (px & 127)]; if (id && id !== pi) { pi = id; pk = [.965, 1, 1, 1.035][(h2(id, (px - (px & 127)) * 7 + (py >> 7), 9762) * 4) | 0]; } kk = id ? pk : 1; }
        if (near) { if (n) e = Math.min(e, j); if (l) e = Math.min(e, i * 1.8); if (r) e = Math.min(e, (15 - i) * 1.8); if (s) e = Math.min(e, (15 - j) * 3 + 3); if (nl) e = Math.min(e, Math.hypot(i * 1.8, j)); if (nr) e = Math.min(e, Math.hypot((15 - i) * 1.8, j));
        if (e < 3) kk *= .74; else if (e < 6) kk *= .84; else if (e < 9.5) kk *= .93; } if ((dl && i === 0) || (dt && j === 0)) kk *= .72;
        d[o] = kk === 1 ? c : yjMul(c, kk);
      }
      continue;
    }
    const P = pave[k]; let edge = false, out = null;
    if (!P && !soft(tx, ty)) continue;
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (inb(tx + a, ty + b)) { if (P ? soft(tx + a, ty + b) : pave[k + a + b * MW]) { edge = true; if (!P) out = pave[k + a + b * MW]; } }
    if (!P && !edge) continue;
    const grass = P && edge && [[0, -1], [1, 0], [0, 1], [-1, 0]].some(([a, b]) => inb(tx + a, ty + b) && isG(GR[k + a + b * MW])), Q = P || out;
    for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
      const px = x0 + i, py = y0 + j, o = py * W + px, q = (py & 127) * 128 + (px & 127), v = sees(Q, px, py);
      if (v) {
        let c = Q.px[q]; if (Dm && P) { const id = Dm.whole ? Q.id[q] : 0, m = yjMedal(Dm, (id ? yjNear(Q.cx[id], px) : px) - Dm.at[0] * 16, (id ? yjNear(Q.cy[id], py) : py) - Dm.at[1] * 16); if (m >= 0) { const C = Q.px[q], l = ((C & 255) + ((C >> 8) & 255)) / 2; c = yjMul(mc[m], l / ml); } }
        d[o] = v === 1 ? c : yjMul(c, v); continue;
      }
      if (!edge && !Q.open) { d[o] = Q.px[q]; continue; }
      // 縫裡與缺角露出底下的地；上面壓著一塊石頭的那一排暗一點
      const gap = !Q.id[q]; let base = src[o];
      if (P) {
        const a = i < 8 ? -1 : 1, b = j < 8 ? -1 : 1, da = i < 8 ? i : 15 - i, db = j < 8 ? j : 15 - j, X = soft(tx + a, ty), Y = soft(tx, ty + b); let sx = px, sy = py;
        if (X && (!Y || da <= db)) sx = a < 0 ? x0 * 2 - 1 - px : x0 * 2 + 31 - px; else if (Y) sy = b < 0 ? y0 * 2 - 1 - py : y0 * 2 + 31 - py; else if (soft(tx + a, ty + b)) { sx = a < 0 ? x0 * 2 - 1 - px : x0 * 2 + 31 - px; sy = b < 0 ? y0 * 2 - 1 - py : y0 * 2 + 31 - py; }
        if (sx === px && sy === py && !Q.open) { d[o] = Q.px[q]; continue; } base = src[sy * W + sx];
        if (gap && !Q.open && !(grass && h2(px >> 2, py >> 2, 9763) < .5)) base = Q.px[q];
      }
      d[o] = py > 0 && sees(Q, px, py - 1) && !(P && gap && base === Q.px[q]) ? yjMul(base, .82) : base;
    }
  }
  g.putImageData(im, 0, 0); if (T && T.bank) yjBanks(g, T, pave); yjFloorTop(g, T);
}
// 石岸：鎮上的水邊砌一圈條石，北岸看得到石壁
function yjBanks(g, T, pave) {
  const [c, f] = T.bank, C = yj3(c), F = yj3(f), dry = (x, y) => inb(x, y) && !dcWetB(GR[K(x, y)]) && !DC_DECK.has(GR[K(x, y)]);
  for (let ty = 0; ty < MH; ty++) for (let tx = 0; tx < MW; tx++) {
    if (GR[K(tx, ty)] !== G.WATER || !(inTown(tx, ty) || DIRS.some(([a, b]) => inb(tx + a, ty + b) && pave[K(tx + a, ty + b)]))) continue; const px = tx * 16, py = ty * 16;
    if (dry(tx, ty + 1)) { R(g, shade(f, .7), px, py + 11, 16, 1); for (const a of [0, 8]) { R(g, C[1], px + a, py + 12, 7, 4); R(g, C[2], px + a, py + 12, 7, 1); R(g, C[0], px + a + 7, py + 12, 1, 4); } }
    if (dry(tx - 1, ty)) for (const b of [0, 8]) { R(g, C[1], px, py + b, 4, 7); R(g, C[2], px, py + b, 4, 1); R(g, C[0], px, py + b + 7, 4, 1); R(g, shade(f, .7), px + 4, py + b, 1, 8); }
    if (dry(tx + 1, ty)) for (const b of [0, 8]) { R(g, C[1], px + 12, py + b, 4, 7); R(g, C[2], px + 12, py + b, 4, 1); R(g, C[0], px + 12, py + b + 7, 4, 1); R(g, shade(f, .7), px + 11, py + b, 1, 8); }
    if (dry(tx, ty - 1)) { for (const a of [0, 8]) { R(g, C[1], px + a, py, 7, 3); R(g, C[2], px + a, py, 7, 1); R(g, C[0], px + a + 7, py, 1, 3); } R(g, F[0], px, py + 3, 16, 5); for (const [a, w] of [[0, 5], [6, 6], [13, 3]]) { R(g, F[1], px + a, py + 3, w, 4); R(g, F[2], px + a, py + 3, w, 1); } R(g, shade(f, .62), px, py + 8, 16, 1); }
  }
}
// 地板上面那一層：門口（裡面一片亮、外面兩級石階）、灶與爐邊的煤灰、客棧的蓆與商號的地毯（art_floor.js 的 rug）
function yjFloorTop(g, T) {
  const st = ramp(T ? T.step : '#a8a4b0'), free = (x, y) => inb(x, y) && !isWallObj(OB[K(x, y)]) && !dcWet(GR[K(x, y)]);
  // 走慣的地方亮一點：三層套著的圓角塊
  const worn = (cx, cy, w, h, a) => { for (let i = 0; i < 3; i++) { const ww = w - i * 4, hh = h - i * 3; if (ww < 4 || hh < 3) break; g.fillStyle = `rgba(255,240,206,${a})`; const x = Math.round(cx - ww / 2), y = Math.round(cy - hh / 2); g.fillRect(x + 1, y, ww - 2, hh); g.fillRect(x, y + 1, 1, hh - 2); g.fillRect(x + ww - 1, y + 1, 1, hh - 2); } };
  for (const ks in DOORS) {
    const k = +ks, x = k % MW, y = (k / MW) | 0, dd = DOORS[k];
    for (const [dx, dy] of DIRS) {
      const a = x + dx, b = y + dy; if (!free(a, b)) continue; const px = a * 16, py = b * 16;
      if (BIN[K(a, b)] >= 0 || dd.inner) { worn(px + 8, py + 8 + dy * 2, dy ? 12 : 16, dy ? 16 : 10, .09); continue; }
      // 門外的石階：寬的一級、窄的一級；門在左右就直著放
      if (dy > 0) { R(g, 'rgba(40,26,50,.28)', px, py + 8, 16, 2); R(g, st[1], px, py, 16, 8); R(g, st[2], px, py + 4, 16, 3); R(g, st[4], px, py + 4, 16, 1); R(g, st[3], px + 2, py, 12, 3); R(g, st[4], px + 2, py, 12, 1); R(g, st[1], px + 2, py + 3, 12, 1); }
      else if (dy < 0) { R(g, st[1], px, py + 8, 16, 8); R(g, st[3], px + 1, py + 8, 14, 3); R(g, st[4], px + 1, py + 8, 14, 1); R(g, st[1], px + 1, py + 11, 14, 1); }
      else { const s = dx > 0 ? px : px + 8; R(g, st[1], s, py + 1, 8, 15); R(g, st[3], s, py + 1, 7, 13); R(g, st[4], s, py + 1, 7, 1); }
    }
  }
  const soot = (x, y, w) => { for (let i = 0; i < 3; i++) { g.fillStyle = 'rgba(50,36,48,.11)'; const r = 20 - i * 5; for (let j = -r; j <= r; j++) { const n = Math.round(Math.sqrt(r * r - j * j) * w); const yy = y + Math.round(j * .7); if (yy >= 0 && yy < MH * 16 && free(x >> 4, yy >> 4)) g.fillRect(x - n, yy, n * 2, 1); } } };
  for (let k = 0; k < MW * MH; k++) { if (OB[k] === O.FURNACE) soot((k % MW) * 16 + 8, ((k / MW) | 0) * 16 + 20, .9); else if (O.KILN && OB[k] === O.KILN) soot((k % MW) * 16 + 16, ((k / MW) | 0) * 16 + 20, 1.2); }
  // 客棧的草蓆、天星的地毯：大門進來第二格起，三格寬、三格深（放不下就兩格深，再不行就不鋪）
  BLD.forEach((b, bi) => {
    const kind = RUGS[b.id], d = kind && b.doors.find((q) => !q[2].inner); if (!d) return;
    const [dx, dy] = d, up = ZN[K(dx, dy - 1)] === bi ? -1 : 1, ok = (x, y) => free(x, y) && ZN[K(x, y)] === bi && GR[K(x, y)] === b.floor && !(OB[K(x, y)] && ODEF[OB[K(x, y)]].b && !LOWOBJ.has(OB[K(x, y)]));
    for (const n of [3, 2]) { const ys = [...Array(n)].map((_, i) => dy + up * (2 + i)); if (ys.every((y) => [-1, 0, 1].every((o) => ok(dx + o, y)))) { rug(g, (dx - 1) * 16 + 2, Math.min(...ys) * 16 + 3, 44, n * 16 - 6, kind); return; } }
  });
}
// 屋外、沒有建築表的木地板與石板地（廢廟、黑水渡的屋子），還有換地板時單格重畫的（home3.js）
const yjPaint = (g, n, c, px, py, tx, ty) => g.drawImage(yjCanvas(yjPat(n, c)), (tx & 7) * 16, (ty & 7) * 16, 16, 16, px, py, 16, 16);
woodFloor = function (g, px, py, tx, ty) { yjPaint(g, 'plank', YJ_WOODG, px, py, tx, ty); };
stoneFloor = function (g, px, py, tx, ty) { yjPaint(g, 'slab', YJ_STONEG, px, py, tx, ty); };
