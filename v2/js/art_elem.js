'use strict';
/* V2-4A 元素的畫：頭上 8×8 的小圖示（火苗、水滴、雪花、閃電、冰塊、油滴）、玩家狀態牌的圖示、
 * 地面的四種效果（火會跳、焦土、冰面反光、油光）、身上的樣子（著火的火舌、凍住的冰殼、濕的滴水、感電的火花），
 * 以及一下子的特效（白煙、水花、冰裂、電光）。只畫，不碰規則；規則在 elem.js。 */
const EL_ICO_ROWS = {
  fire: [['...#....', '...##...', '..###...', '..####..', '.##a##..', '.#aaa##.', '.#aaa#..', '..###...'], { '#': '#ff7a2a', a: '#ffe27a' }],
  wet: [['...#....', '...#....', '..###...', '..###...', '.##a##..', '.#a###..', '.#####..', '..###...'], { '#': '#5aa8f0', a: '#d8f0ff' }],
  chill: [['...#....', '.#.#.#..', '..###...', '#######.', '..###...', '.#.#.#..', '...#....', '........'], { '#': '#bfe6ff' }],
  frz: [['.######.', '#aa####b', '#a####bb', '#####bbb', '####bbbb', '###bbbbb', '#bbbbbbb', '.######.'], { '#': '#9fd8f0', a: '#ffffff', b: '#5fa8d0' }],
  shock: [['....##..', '...##...', '..##....', '.#####..', '...##...', '..##....', '.##.....', '#.......'], { '#': '#ffe23a' }],
  oil: [['...#....', '..###...', '..###...', '.##a##..', '.#a###..', '.#####..', '.#####..', '..###...'], { '#': '#4a3a2a', a: '#b89a5a' }]
};
const EL_ICO = {};   // 狀態 → 8×8 畫布
const EL_ICO_URL = {};   // 狀態 → 給狀態牌用的 dataURL（放大成 16×16，描深色邊）
function elIco(st) {
  if (EL_ICO[st]) return EL_ICO[st];
  const [rows, pal] = EL_ICO_ROWS[st], [c, g] = mkc(10, 10);
  for (const [ox, oy] of [[0, 1], [2, 1], [1, 0], [1, 2]]) rows.forEach((r, j) => { for (let i = 0; i < 8; i++) if (r[i] !== '.') R(g, '#0d141a', i + ox, j + oy, 1, 1); });
  rows.forEach((r, j) => { for (let i = 0; i < 8; i++) if (r[i] !== '.') R(g, pal[r[i]] || pal['#'], i + 1, j + 1, 1, 1); });
  return (EL_ICO[st] = c);
}
function elIcoURL(st) {
  if (EL_ICO_URL[st]) return EL_ICO_URL[st];
  const [c, g] = mkc(20, 20); g.imageSmoothingEnabled = false; g.drawImage(elIco(st), 0, 0, 20, 20);
  return (EL_ICO_URL[st] = c.toDataURL());
}

/* ---------- 地面（每格 16×16，sx、sy 是畫面上的左上角） ---------- */
function elDrawFire(g, sx, sy, k, now, low) {
  const a = low ? .55 : 1;
  g.globalAlpha = .35 * a; R(g, '#ff7a2a', sx + 1, sy + 9, 14, 6); g.globalAlpha = .55 * a; R(g, '#3a2418', sx + 2, sy + 12, 12, 3);
  g.globalAlpha = a;
  for (let i = 0; i < 4; i++) {   // 四條火舌，高低各自跳
    const x = sx + 2 + i * 3 + ((k * 7 + i) % 2), ph = Math.sin(now / (90 + i * 23) + k * 1.7 + i * 2.1), h = 5 + Math.round((ph + 1) * 2.5) + (i === 1 || i === 2 ? 2 : 0), y = sy + 13 - h;
    R(g, '#d8401a', x, y + 1, 3, h); R(g, '#ff8a2a', x, y + 2, 2, h - 2); R(g, '#ffd84a', x + ((i + (now / 140 | 0)) % 2), y + h - 3, 1, 2);
    if (ph > .6) R(g, '#ffe9a0', x + 1, y, 1, 1);
  }
  if (((now / 180 + k) | 0) % 3 === 0) R(g, '#ffd06a', sx + 4 + ((now / 60 + k * 5) % 8 | 0), sy + 1 + ((now / 90) % 5 | 0), 1, 1);   // 飛起來的火星
  g.globalAlpha = 1;
}
function elDrawAsh(g, sx, sy, k) {
  g.globalAlpha = .78; R(g, '#2a221e', sx + 1, sy + 1, 14, 14); g.globalAlpha = .55; R(g, '#2a221e', sx, sy + 3, 16, 10); R(g, '#2a221e', sx + 3, sy, 10, 16);
  g.globalAlpha = 1;
  for (let i = 0; i < 6; i++) R(g, i % 2 ? '#6a625a' : '#4a403a', sx + 2 + ((h2(k, i, 4401) * 12) | 0), sy + 2 + ((h2(k, i, 4402) * 12) | 0), 1 + (i % 2), 1);
  if (h2(k, 9, 4403) < .3) R(g, '#c8582a', sx + 5 + ((h2(k, 1, 4404) * 6) | 0), sy + 6 + ((h2(k, 2, 4404) * 5) | 0), 1, 1);   // 還沒全熄的一點紅
}
function elDrawIce(g, sx, sy, k, now, thin) {
  g.globalAlpha = thin ? .7 : .9; R(g, '#cfeaf4', sx, sy, 16, 16); g.globalAlpha = .5; R(g, '#9fd0e4', sx, sy + 12, 16, 4);
  g.globalAlpha = .8;   // 冰裂紋
  const a = (h2(k, 1, 4410) * 10) | 0, b = (h2(k, 2, 4410) * 10) | 0;
  for (let i = 0; i < 6; i++) R(g, '#ffffff', sx + 2 + a / 2 + i, sy + 3 + ((i * b) % 5), 1, 1);
  for (let i = 0; i < 5; i++) R(g, '#8fc4d8', sx + 9 - i + (b % 3), sy + 9 + i, 1, 1);
  const ph = ((now + h2(k, 3, 4410) * 4000) % 2600) / 2600;   // 斜著掃過去的一道反光
  if (ph < .35) { const p = Math.round(ph / .35 * 20) - 2; g.globalAlpha = .85; for (let i = 0; i < 6; i++) { const x = p + i - 3, y = 12 - i * 2; if (x >= 0 && x < 16 && y >= 0) R(g, '#ffffff', sx + x, sy + y, 1, 2); } }
  g.globalAlpha = 1;
}
function elDrawOil(g, sx, sy, k, now) {
  g.globalAlpha = .7; R(g, '#2a2018', sx + 2, sy + 4, 12, 9); R(g, '#2a2018', sx + 4, sy + 2, 8, 13); g.globalAlpha = .5; R(g, '#2a2018', sx + 1, sy + 6, 14, 5);
  const ph = Math.sin(now / 700 + k);   // 油光：一道彩色的亮紋慢慢晃
  g.globalAlpha = .55; R(g, '#7a9aa0', sx + 5 + Math.round(ph * 2), sy + 6, 4, 1); R(g, '#a07ab0', sx + 6 + Math.round(ph * 2), sy + 7, 4, 1); R(g, '#c8b070', sx + 7 + Math.round(ph * 2), sy + 8, 3, 1);
  g.globalAlpha = 1;
}

/* ---------- 身上（drawEnt 畫完之後疊上去；sx、dy 是那個人圖的左上角） ---------- */
function elDrawBody(g, s, sx, dy, now, seed) {
  if (s.frz) { g.globalAlpha = .45; R(g, '#bfe6f4', sx + 2, dy + 1, 12, 15); g.globalAlpha = .9; R(g, '#ffffff', sx + 3, dy + 2, 1, 4); R(g, '#ffffff', sx + 11, dy + 9, 1, 3); R(g, '#7fbcd8', sx + 2, dy + 15, 12, 1); g.globalAlpha = 1; }
  else if (s.chill) { g.globalAlpha = .22; R(g, '#bfe6ff', sx + 3, dy + 2, 10, 14); g.globalAlpha = 1; }
  if (s.wet && !s.frz) { const t = (now / 500 + seed) % 1; R(g, '#7ab8f0', sx + 4 + ((seed * 7) | 0) % 8, dy + 9 + Math.round(t * 7), 1, 2); if (t > .5) R(g, '#7ab8f0', sx + 10 - ((seed * 5) | 0) % 6, dy + 6 + Math.round((t - .5) * 12), 1, 1); }
  if (s.oil && !s.fire) { g.globalAlpha = .5; R(g, '#3a2a1a', sx + 4, dy + 11, 8, 3); g.globalAlpha = 1; }
  if (s.fire) {
    for (let i = 0; i < 3; i++) {   // 身上的火舌
      const x = sx + 3 + i * 4, ph = Math.sin(now / (80 + i * 17) + seed * 9 + i * 2), h = 4 + Math.round((ph + 1) * 2), y = dy + 9 - h + (i === 1 ? -3 : 0);
      R(g, '#e0481a', x, y + 1, 3, h); R(g, '#ffa02a', x, y + 2, 2, h - 2); R(g, '#ffe27a', x + 1, y + h - 2, 1, 1);
    }
    if (((now / 120 + seed * 7) | 0) % 2) R(g, '#ffd06a', sx + 7 + ((now / 70) % 4 | 0), dy - 2, 1, 1);
  }
  if (s.shock) for (let i = 0; i < 2; i++) { const t = ((now / 90 + i * 3 + seed * 11) | 0) % 6; R(g, '#fff27a', sx + 2 + t * 2, dy + 3 + i * 6, 2, 1); R(g, '#fff27a', sx + 3 + t * 2, dy + 4 + i * 6, 1, 2); }
}

/* ---------- 一下子的特效（白煙、水花、冰裂、電光），t：0–1 ---------- */
function elDrawFx(g, f, sx, sy, t) {
  const a = 1 - t;
  if (f.k === 'steam') { g.globalAlpha = .7 * a; for (let i = 0; i < 4; i++) { const x = sx + 3 + i * 3 + Math.round(Math.sin(t * 6 + i) * 2), y = sy + 8 - Math.round(t * 14) - i; R(g, '#e8eef2', x, y, 3, 3); } }
  else if (f.k === 'splash') { g.globalAlpha = .85 * a; const r = 2 + t * 7; for (let i = 0; i < 8; i++) { const an = i * .785; R(g, '#cfe8ff', Math.round(sx + 8 + Math.cos(an) * r), Math.round(sy + 9 + Math.sin(an) * r * .6 - Math.sin(t * 3.14) * 4), 2, 2); } }
  else if (f.k === 'crack') { g.globalAlpha = a; for (let i = 0; i < 7; i++) { R(g, '#ffffff', sx + 2 + i * 2, sy + 8 + ((i * 5) % 3) - 1, 2, 1); R(g, '#ffffff', sx + 8, sy + 2 + i * 2, 1, 1); } }
  else if (f.k === 'frost') { g.globalAlpha = .9 * a; for (let i = 0; i < 6; i++) R(g, '#ffffff', sx + 2 + ((i * 37) % 12), sy + 2 + ((i * 23) % 12), 2, 2); }
  else if (f.k === 'bolt') { g.globalAlpha = a; let x = sx + 8; for (let y = sy - 40; y < sy + 12; y += 4) { const nx = x + (((y * 7) & 4) ? 2 : -2); R(g, '#fff6a0', Math.min(x, nx), y, Math.abs(nx - x) + 1, 1); R(g, '#fff6a0', nx, y, 1, 4); R(g, '#ffffff', nx, y + 1, 1, 2); x = nx; } g.globalAlpha = .3 * a; R(g, '#fff6a0', sx - 2, sy - 2, 20, 20); }
  else if (f.k === 'ignite') { g.globalAlpha = .8 * a; R(g, '#ffd84a', sx + 6, sy + 4 - Math.round(t * 6), 4, 4); R(g, '#ff7a2a', sx + 4, sy + 8 - Math.round(t * 4), 2, 2); R(g, '#ff7a2a', sx + 11, sy + 7 - Math.round(t * 5), 2, 2); }
  g.globalAlpha = 1;
}
