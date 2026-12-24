'use strict';
/* 第 48 批 8U 家宅第二輪的畫：牆面六款、地板六款（規則在 home3.js 的 XU_SKIN）。
 * 牆面只換屋裡看得到的那一面：牆頂與朝街那一排照各地原來的樣子。地板是地面種類 G.XU_F0–XU_F5，跟著 renderGround 預先畫好。
 * 編號：物件 8720–8734（佈置那一排的圖示、水井）、地面 440–445。 */
Object.assign(O, { XU_W0: 8720, XU_W1: 8721, XU_W2: 8722, XU_W3: 8723, XU_W4: 8724, XU_W5: 8725, XU_F0: 8726, XU_F1: 8727, XU_F2: 8728, XU_F3: 8729, XU_F4: 8730, XU_F5: 8731, XU_W: 8732, XU_F: 8733, HM_XU_WELL: 8734 });
Object.assign(G, { XU_F0: 440, XU_F1: 441, XU_F2: 442, XU_F3: 443, XU_F4: 444, XU_F5: 445 });
Object.assign(GC, { 440: '#d0985c', 441: '#c87850', 442: '#8c9cb0', 443: '#b4bc78', 444: '#e4d0a8', 445: '#58a8b0' });
hmAlias(O.HM_XU_WELL, O.WELL, 0);

/* ---------- 牆面：g 上 16×16 的一格，上緣壓著簷影 ---------- */
const xuFlower = (g, x, y, c, m) => { R(g, c, x + 1, y, 2, 4); R(g, c, x, y + 1, 4, 2); R(g, m, x + 1, y + 1, 2, 2); };
const XU_WALL = [
  // 米白粉牆：下半截蜜色木腰板
  (g, x, y) => {
    R(g, '#f6ead0', x, y, 16, 16); R(g, '#fffaea', x + 2, y + 3, 5, 1); R(g, '#e8d6b4', x + 9, y + 5, 4, 1);
    R(g, '#e8b478', x, y + 8, 16, 8); R(g, '#f8d09a', x, y + 8, 16, 1); R(g, '#b07848', x, y + 9, 16, 1);
    for (const a of [1, 9]) { R(g, '#c89058', x + a, y + 11, 6, 4); R(g, '#f0c088', x + a, y + 11, 6, 1); }
  },
  // 青竹：一根一根的圓竹，節錯開
  (g, x, y, tx) => {
    for (let i = 0; i < 4; i++) { const a = x + i * 4, n = [5, 10, 3, 8][(i + tx * 2) & 3]; R(g, '#7cb45c', a, y, 4, 16); R(g, '#a8d880', a + 1, y, 1, 16); R(g, '#4c8448', a + 3, y, 1, 16); R(g, '#3f7440', a, y + n, 4, 1); R(g, '#c8ec9c', a, y + n + 1, 3, 1); }
  },
  // 赭土：暖橘的泥牆，一條米白的連山紋
  (g, x, y) => {
    R(g, '#dc8c54', x, y, 16, 16); R(g, '#eca468', x + 1, y + 3, 6, 1); R(g, '#c47444', x + 10, y + 4, 4, 1); R(g, '#b8683c', x, y + 13, 16, 3); R(g, '#e8a068', x, y + 13, 16, 1);
    for (let i = 0; i < 16; i++) { const h = [0, 1, 2, 3, 3, 2, 1, 0][i & 7]; R(g, '#fbe8c4', x + i, y + 10 - h, 1, 2); }
  },
  // 松木：橫著疊的圓木
  (g, x, y, tx) => {
    for (let r = 0; r < 3; r++) { const b = y + r * 5 + 1; R(g, '#b87c4c', x, b, 16, 5); R(g, '#d8a068', x, b, 16, 2); R(g, '#ecbc84', x, b, 16, 1); R(g, '#7c4c38', x, b + 4, 16, 1); const k = ((tx * 5 + r * 7) & 7) + 3; R(g, '#8c5840', x + k, b + 2, 3, 1); R(g, '#a86c44', x + k + 1, b + 1, 1, 3); }
    R(g, '#8c5840', x, y, 16, 1);
  },
  // 海藍：一層一層的圓浪，浪頭白
  (g, x, y) => {
    R(g, '#78b8d8', x, y, 16, 16);
    for (const [r, o, c] of [[4, 0, '#5c9cc8'], [9, 4, '#4888b8'], [14, 0, '#3c74a4']]) for (let i = 0; i < 16; i++) { const d = [2, 1, 0, 0, 0, 0, 1, 2][(i + o) & 7], b = y + r + d - 1; R(g, c, x + i, b, 1, y + 16 - b); R(g, '#e8f8fc', x + i, b, 1, 1); }
  },
  // 桃花：粉牆上散著幾朵桃花
  (g, x, y, tx) => {
    R(g, '#f8d0d0', x, y, 16, 16); R(g, '#fce4e0', x, y + 2, 16, 3); R(g, '#d890a0', x, y + 14, 16, 2); R(g, '#f0b0b8', x, y + 13, 16, 1);
    const s = tx & 1; xuFlower(g, x + (s ? 9 : 2), y + 3, '#f088a0', '#fff0b0'); xuFlower(g, x + (s ? 3 : 10), y + 8, '#fffaf4', '#f4a0b0'); R(g, '#88b878', x + (s ? 7 : 6), y + 6, 2, 1); R(g, '#f088a0', x + (s ? 13 : 5), y + 10, 1, 1);
  }
];
{ const D0 = drawWall; drawWall = function (g, type, sx, sy, tx, ty, southWall, win) {
  const r = D0.apply(this, arguments), st = !southWall && type === O.WALL_S && homeStyleAt(tx, ty);
  if (st && st.xu !== undefined) { XU_WALL[st.xu](g, sx, sy, tx, ty); R(g, 'rgba(30,20,50,.4)', sx, sy, 16, 1); R(g, 'rgba(30,20,50,.16)', sx, sy + 1, 16, 1); R(g, 'rgba(40,24,40,.55)', sx, sy + 15, 16, 1); }
  return r;
}; }

/* ---------- 地板：16×16 的一格，四邊接得上 ---------- */
const XU_FLOOR = [
  // 拼花木：四塊小方，木條一橫一直
  (g, x, y, tx, ty) => {
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) for (let n = 0; n < 2; n++) {
      const a = x + i * 8, b = y + j * 8, c = ['#d09a5c', '#d8a468', '#c89054'][(h2(tx * 4 + i * 2 + n, ty * 2 + j, 8720) * 3) | 0];
      if ((i + j) & 1) { R(g, c, a, b + n * 4, 8, 4); R(g, '#e4b478', a, b + n * 4, 7, 1); R(g, '#a87444', a, b + n * 4 + 3, 8, 1); } else { R(g, c, a + n * 4, b, 4, 8); R(g, '#e4b478', a + n * 4, b, 1, 7); R(g, '#a87444', a + n * 4 + 3, b, 1, 8); }
    }
  },
  // 紅陶花磚：兩種方磚相間，花磚中間一朵四瓣花
  (g, x, y, tx, ty) => {
    const f = (tx + ty) & 1; R(g, '#8c4c3c', x, y, 16, 16); R(g, f ? '#e0a878' : '#cc7c54', x, y, 15, 15); R(g, f ? '#f0c094' : '#dc9068', x, y, 15, 1); R(g, f ? '#f0c094' : '#dc9068', x, y, 1, 15);
    if (f) { R(g, '#c0603c', x + 6, y + 3, 3, 9); R(g, '#c0603c', x + 3, y + 6, 9, 3); R(g, '#fbe4b8', x + 6, y + 6, 3, 3); for (const [a, b] of [[2, 2], [12, 2], [2, 12], [12, 12]]) R(g, '#cc7c54', x + a, y + b, 1, 1); } else R(g, '#c07048', x + 4, y + 11, 6, 1);
  },
  // 青石：大塊圓角石磚，四角嵌一小塊白石
  (g, x, y, tx, ty) => {
    const l = h2(tx, ty, 8722) < .5; R(g, '#64748c', x, y, 16, 16); R(g, l ? '#94a4b8' : '#8c9cb0', x + 1, y + 1, 14, 14); R(g, '#acbccc', x + 2, y + 1, 12, 1); R(g, '#acbccc', x + 1, y + 2, 1, 11); R(g, '#7c8ca4', x + 2, y + 14, 12, 1); R(g, '#a4b4c4', x + 5, y + 5, 3, 1);
    for (const [a, b] of [[0, 0], [13, 0], [0, 13], [13, 13]]) R(g, '#e0e4e4', x + a, y + b, 3, 3);
  },
  // 藺草蓆：兩格一張，深綠布邊
  (g, x, y, tx, ty) => {
    R(g, '#c0c47c', x, y, 16, 16); for (let j = 0; j < 16; j += 2) R(g, '#aeb46c', x, y + j, 16, 1); for (let j = 1; j < 16; j += 4) R(g, '#d0d490', x + ((j * 3 + tx * 5) & 7), y + j, 5, 1);
    R(g, '#4c7c54', x, y, 16, 2); R(g, '#6c9c68', x, y, 16, 1); if (!((tx + ty) & 1)) { R(g, '#4c7c54', x, y, 2, 16); R(g, '#6c9c68', x, y, 1, 16); }
  },
  // 暖氈：奶油色厚氈，紅菱花
  (g, x, y, tx, ty) => {
    R(g, '#ecdab4', x, y, 16, 16); for (const [a, b] of [[2, 1], [11, 3], [4, 13], [13, 12], [1, 9]]) R(g, '#f8ecd0', x + a, y + b, 2, 1); for (const [a, b] of [[4, 3], [13, 6], [1, 13], [10, 14]]) R(g, '#d8c094', x + a, y + b, 2, 1);
    if ((tx + ty) & 1) for (let i = 0; i < 4; i++) { const w = i * 2 + 2; R(g, '#d06050', x + 8 - i - 1, y + 4 + i, w, 1); R(g, '#d06050', x + 8 - i - 1, y + 11 - i, w, 1); if (i === 3) R(g, '#f8d890', x + 7, y + 7, 2, 2); }
    for (const [a, b] of [[0, 0], [15, 0], [0, 15], [15, 15]]) R(g, '#6c98a8', x + a, y + b, 1, 1);
  },
  // 海紋磚：青綠的圓浪一片疊一片
  (g, x, y) => {
    R(g, '#58a8b0', x, y, 16, 16);
    for (const [o, b] of [[0, 0], [4, 4], [0, 8], [4, 12]]) for (let i = 0; i < 16; i++) { const d = [3, 1, 0, 0, 0, 0, 1, 3][(i + o) & 7]; R(g, '#c4e8e0', x + i, y + b + d, 1, 1); if (d < 3) R(g, '#78c0c0', x + i, y + b + d + 1, 1, 1); }
  }
];
{ const D0 = drawGround; drawGround = function (g, t, px, py, tx, ty) { return t >= G.XU_F0 && t <= G.XU_F5 ? XU_FLOOR[t - G.XU_F0](g, px, py, tx, ty) : D0.apply(this, arguments); }; }

/* ---------- 圖示：牆是一段牆（上有牆頂、下有地），地板是四格拼起來縮成的一塊；「原本的」多一個往回的箭頭 ---------- */
{ const B0 = buildObjSprites; buildObjSprites = function () {
  B0.apply(this, arguments);
  const frame = (g) => { for (const [x, y, w, h] of [[1, 0, 14, 1], [1, 15, 14, 1], [0, 1, 1, 14], [15, 1, 1, 14]]) R(g, OUT, x, y, w, h); for (const [x, y] of [[0, 0], [15, 0], [0, 15], [15, 15]]) g.clearRect(x, y, 1, 1); };
  const wall = (g, f) => { f(g, 0, 0, 0, 0); g.drawImage(g.canvas, 0, 0, 16, 13, 0, 3, 16, 13); R(g, '#8a6145', 0, 0, 16, 4); R(g, '#c99a68', 0, 1, 16, 1); R(g, OUT, 0, 4, 16, 1); frame(g); };
  const back = (g) => { ccL(g, (q) => { for (let i = 0; i < 4; i++) R(q, '#ffd84a', 3 + i, 9 - i, 1, 1 + i * 2); R(q, '#ffd84a', 7, 8, 6, 3); R(q, '#fff4b0', 7, 8, 6, 1); }); };
  XU_WALL.forEach((f, i) => defObj(O.XU_W0 + i, 16, 16, 1, 1, (g) => wall(g, f)));
  XU_FLOOR.forEach((f, i) => defObj(O.XU_F0 + i, 16, 16, 1, 1, (g) => { f(g, 0, 0, 1, 0); frame(g); }));
  defObj(O.XU_W, 16, 16, 1, 1, (g) => { wall(g, (q) => R(q, '#b8a890', 0, 0, 16, 16)); back(g); });
  defObj(O.XU_F, 16, 16, 1, 1, (g) => { R(g, '#9e6d47', 0, 0, 16, 16); for (const y of [3, 7, 11]) R(g, '#7e5236', 0, y, 16, 1); frame(g); back(g); });
}; }
