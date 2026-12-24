'use strict';
/* V2-4A 元素的畫：頭上 8×8 的小圖示（火苗、水滴、雪花、閃電、冰塊、油滴）、玩家狀態牌的圖示、
 * 地面的四種效果（火會跳、焦土、冰面反光、油光）、身上的樣子（著火的火舌、凍住的冰殼、濕的滴水、感電的火花），
 * 以及一下子的特效（白煙、水花、冰裂、電光）。只畫，不碰規則；規則在 elem.js。
 * V2-5D 重畫：小圖都是第一次用到才畫、存在 CD_T（鍵裡有四鄰接不接、哪一格動畫），每幀只貼圖。火、焦土、冰、油的邊看四鄰，連成一片。 */
const EL_ICO_ROWS = {
  fire: [['...r....', '...rr.r.', '.r.rorr.', '.rroorr.', 'rrooyorr', 'rooywyor', 'royywyor', '.ryyyyr.'], { r: '#e8481f', o: '#ff962e', y: '#ffdc52', w: '#fff8d8' }],
  burn: [['r....y..', '...r...r', '..rr....', '..rrr..y', 'y.rorr..', '.royyr..', '.rywyr..', '..rrr...'], { r: '#ff7a1e', o: '#ffa22e', y: '#ffde5c', w: '#ffffff' }],
  wet: [['...a....', '...aa...', '..abb...', '..abbb..', '.awbbbd.', '.awbbbd.', '.abbbdd.', '..dddd..'], { a: '#a8dcff', b: '#4aa0f0', d: '#2a68c0', w: '#ffffff' }],
  chill: [['...w....', '.w.w.w..', '..bwb...', 'wwwcwww.', '..bwb...', '.w.w.w..', '...w....', '........'], { w: '#f4fcff', b: '#9fd4f4', c: '#5fb0e0' }],
  frz: [['..wwwwww', '.wwwwwwd', 'aaaaaadd', 'awwaaadd', 'awaaaadd', 'aaaaawdd', 'aaaawad.', 'bbbbbb..'], { w: '#f8feff', a: '#8fd0ee', d: '#3f86b4', b: '#5fa8d0' }],
  shock: [['....yyy.', '...wyo..', '..wyo...', '.wyyyyo.', '..owyo..', '...wo...', '..wo....', '..o.....'], { w: '#fffbd0', y: '#ffe23a', o: '#e89a1a' }],
  oil: [['..yyyy..', '...kk...', '..kkkk..', '.kwkkkk.', 'kwkkkkkd', 'kkkkkkdd', '.kkkkdd.', '..dddd..'], { y: '#f0c070', k: '#a8683a', w: '#ffe0a8', d: '#6a3c28' }]
};
const EL_ICO = {};   // 狀態 → 8×8 畫布
const EL_ICO_URL = {};   // 狀態 → 給狀態牌用的 dataURL（放大成 16×16，描深色邊）
function elIco(st) {
  if (EL_ICO[st]) return EL_ICO[st];
  const [rows, pal] = EL_ICO_ROWS[st], [c, g] = mkc(10, 10);
  for (const [ox, oy] of [[0, 1], [2, 1], [1, 0], [1, 2]]) rows.forEach((r, j) => { for (let i = 0; i < 8; i++) if (r[i] !== '.') R(g, '#0d141a', i + ox, j + oy, 1, 1); });
  rows.forEach((r, j) => { for (let i = 0; i < 8; i++) if (r[i] !== '.') R(g, pal[r[i]], i + 1, j + 1, 1, 1); });
  return (EL_ICO[st] = c);
}
function elIcoURL(st) {
  if (EL_ICO_URL[st]) return EL_ICO_URL[st];
  const [c, g] = mkc(20, 20); g.imageSmoothingEnabled = false; g.drawImage(elIco(st), 0, 0, 20, 20);
  return (EL_ICO_URL[st] = c.toDataURL());
}

/* ---------- 共用的筆（art_elem_src.js、art_fx2.js、wx.js 的野火與閃電、camp.js 的營火也用） ---------- */
const CD_T = new Map();   // 畫好的小圖
function cdSpr(key, w, h, fn) { let c = CD_T.get(key); if (!c) { if (CD_T.size > 1600) CD_T.clear(); let g; [c, g] = mkc(w, h); fn(g); CD_T.set(key, c); } return c; }
const CD_SEEN = new WeakMap();   // 地面那一筆 → { t0 幾時看得到（丟出去的東西落地才出現）, s 哪一刻起的 }；art_fx2.js 記
const CD_FIRE = ['#a8301e', '#ee5a1c', '#ffa22e', '#ffde5c', '#fff8d4'];
// 一叢火：L 是火舌 [中心 x, 底 y, 高, 寬, 相位]，ph 0–1 一個循環。一層一層疊（外紅→內白），火舌之間會連成一團，不是一根一根的
function cdFlames(g, L, ph, cols) {
  cols = cols || CD_FIRE;
  const HS = [1, .84, .6, .38, .18], WS = [1, .74, .52, .32, .2];
  for (let i = 0; i < cols.length; i++) for (const [cx, by, H, W, p] of L) {
    const a = ph * Math.PI * 2 + p, h = Math.max(1, Math.round(H * (.8 + .2 * Math.sin(a)) * HS[i])); if (i > 2 && h < 2) continue;
    for (let r = 0; r < h; r++) {
      const u = r / h, w = Math.max(1, Math.round(W * WS[i] * (u < .3 ? .78 + .22 * u / .3 : Math.pow(1 - (u - .3) / .72, .85)))), full = r / H;
      R(g, cols[i], Math.round(cx + Math.sin(a + full * 3.2) * full * 1.9 - w / 2), by - 1 - r, w, 1);
    }
  }
  if (L.length > 1) for (const [cx, by, H, , p] of L) if (H > 8 && Math.sin(ph * Math.PI * 2 + p) < -.4) R(g, cols[1], Math.round(cx + Math.sin(ph * 6.3 + p + 3.4) * 2), by - H - 1, 1, 2);   // 火舌縮回去時脫開的一小撮
}
// 不規則的邊：mask 是四鄰接不接（北1 東2 南4 西8），回這一點離邊多深（負的在外面）；k 決定雜訊
function cdDepth(x, y, m, k, base, amp) {
  const wx = (k % MW) * 16 + x, wy = ((k / MW) | 0) * 16 + y, dx = Math.min(m & 8 ? 99 : x + .5, m & 2 ? 99 : 15.5 - x), dy = Math.min(m & 1 ? 99 : y + .5, m & 4 ? 99 : 15.5 - y);
  const d = dx < 6 && dy < 6 ? 6 - Math.hypot(6 - dx, 6 - dy) : Math.min(dx, dy); return d - base - (vnoise(wx / 3.1, wy / 3.1, 4420) - .5) * 2 * amp;
}
function cdMask(k, ok) { const x = k % MW, y = (k / MW) | 0; return (y > 0 && ok(k - MW) ? 1 : 0) | (x < MW - 1 && ok(k + 1) ? 2 : 0) | (y < MH - 1 && ok(k + MW) ? 4 : 0) | (x > 0 && ok(k - 1) ? 8 : 0); }
const cdIs = (a, b) => (k) => { const c = EL_AT.get(k) || EL_NAT.get(k); return !!c && (c.f === a || c.f === b); };
const cdIsFire = cdIs('fire'), cdIsBurnt = cdIs('ash', 'fire'), cdIsIce = cdIs('ice'), cdIsOil = cdIs('oil');
// 一團一團的（煙、汽、火球）：C 是圓 [x, y, r]，pal 由暗到亮；左上受光
function cdBlobs(g, w, h, C, pal, seed, rough) {
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let v = -9, L = 0; for (const [cx, cy, r] of C) { if (r <= 0) continue; const d = Math.hypot(x + .5 - cx, y + .5 - cy); if (r - d > v) { v = r - d; L = -((x - cx) * .6 + (y - cy) * .8) / r; } }
    v += (vnoise(x / 2.6, y / 2.6, seed) - .5) * (rough || 2.4); if (v < 0) continue;
    const n = pal.length; R(g, pal[v < 1 ? 0 : clamp(Math.floor((L * .42 + .52 + (vnoise(x / 3.3, y / 3.3, seed + 7) - .5) * .7 + (h2(x, y, seed) - .5) * .08) * n), 0, n - 1)], x, y, 1, 1);
  }
}
// 一圈（扁的）：gap 是缺口比例
function cdRing(g, cx, cy, rx, ry, c, gap, seed) {
  const n = Math.max(8, Math.ceil((rx + ry) * 3.2)); let lx = NaN, ly = NaN;
  for (let i = 0; i < n; i++) { if (gap && h2((i / n * 14) | 0, seed | 0, 4431) < gap) continue; const a = i / n * Math.PI * 2, x = Math.round(cx + Math.cos(a) * rx), y = Math.round(cy + Math.sin(a) * ry); if (x === lx && y === ly) continue; lx = x; ly = y; R(g, c, x, y, 1, 1); }
}

/* ---------- 地面（每格 16×16，sx、sy 是畫面上的左上角） ---------- */
// 火：小（剛起）、旺、弱（快滅）三種，各 4 格；底下是燒黑的草根與炭紅。圖往上多出 12 點
const CD_FL = [
  [[4.5, 14, 8, 5, 2.1], [12, 14, 8, 5, 4], [8, 15, 14, 8, 0]],
  [[5, 8, 11, 7, 1.2], [11.5, 8, 12, 7, 3.6], [3.5, 14, 10, 6, 4.4], [13, 14, 11, 6, 2.4], [8, 15, 18, 9, 0]],
  [[4, 14, 7, 5, 1], [12.5, 14, 6, 5, 5], [8.5, 15, 10, 6, 3]]
];
let CD_Q = null;   // art_fx2.js：地面畫完再一起貼火（由北到南，後面的火舌不會蓋到前面的）
function elDrawFire(g, sx, sy, k, now, low) {
  if (CD_Q && g === vg) { CD_Q.push([sx, sy, k, now, low]); return; }
  const c = EL_AT.get(k), q = c && CD_SEEN.get(c), age = q ? now - q.t0 : 1e9; if (age < 0) return;
  if (c && c.o && age < 520) {   // 油著了：先一圈邊上的火，再往中間收，然後整片燒起來
    elDrawOil(g, sx, sy, k, now); const f = ((now / 110) | 0) % 4, m = cdMask(k, cdIsFire), im = cdSpr('of' + f, 12, 14, (h) => cdFlames(h, [[6, 13, 9, 6, 0], [3, 13, 5, 3, 2]], f / 4));
    for (const [b, dx, dy] of [[1, 0, -6], [2, 6, 0], [8, -6, 0], [4, 0, 4]]) { if (!(m & b)) g.drawImage(im, sx + 2 + dx, sy + dy); if (age > 260) g.drawImage(im, sx + 2 + (dx >> 1), sy + (dy >> 1)); }
    return;
  }
  cdFireAt(g, sx, sy, k, now, low ? 2 : q && !c.o && (age < 260 || S.t - q.s < 4) ? 0 : 1, cdMask(k, cdIsFire));
}
function cdFireAt(g, sx, sy, k, now, st, m) {
  const f = ((now / 120) | 0) % 4, v = (k * 7 + ((k / MW) | 0) * 3) % 3;
  g.drawImage(cdSpr('f' + st + '.' + m + '.' + v + '.' + f, 16, 28, (h) => cdFireTile(h, st, m, v, f)), sx, sy - 12);
  const p = ((now / 900 + k * .37) % 1);   // 偶爾一顆火星往上飄
  if (st < 2 && h2(k, (now / 900 + k * .37) | 0, 4432) < .4) R(g, p < .5 ? '#ffe27a' : '#ff8a3a', sx + 4 + ((k * 5) % 8) + Math.round(Math.sin(p * 7 + k) * 2), sy + 4 - Math.round(p * 18), 1, 1);
}
function cdFireTile(h, st, m, v, f) {
  const k0 = v * 5 + 3;
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {   // 底：燒黑的不規則一塊，裡面透著炭紅
    const d = Math.min(cdDepth(x, y, m, k0, st === 0 ? 3 : 1.4, 1.6), m & 1 ? 99 : y - (st === 1 ? 4 : 9) - Math.abs(x - 7.5) * .4); if (d < 0) continue;
    const n = vnoise((x + v * 31) / 2, y / 2, 4433) * .7 + h2(x + v * 31, y, 4433) * .3, glow = Math.sin(f * 1.57 + n * 20) > 0;
    R(h, d < 1 ? '#4a3626' : n > .68 ? (glow ? '#ff9a34' : '#d84e1e') : n > .52 ? '#a8381c' : n > .34 ? '#5e261e' : '#36201f', x, y + 12, 1, 1);
  }
  const L = CD_FL[st].map(([x, y, H, W, p]) => [(v === 1 ? 16 - x : x) + (v === 2 ? (y & 1) - .5 : 0), y + 12, H + ((v + x) & 1 ? 1 : 0), W, p + v * 1.3]);
  { const H = [9, 13, 6][st];   // 跟左右的火接起來：格線上也有一根，兩邊各畫一半
    if (m & 2) L.unshift([16, 25, H, 7, .7], [16, 19, H - 2, 7, 3]); if (m & 8) L.unshift([0, 25, H, 7, .7], [0, 19, H - 2, 7, 3]); }
  L.sort((a, b) => a[1] - b[1]);
  const back = L.filter(t => t[1] <= 22), front = L.filter(t => t[1] > 22);
  cdFlames(h, back, f / 4, ['#a83420', '#e2581e', '#fa922a', '#ffc648']); cdFlames(h, front, f / 4);
}
// 焦土：剛燒完的幾分鐘炭紅一閃一閃；三天裡一點一點長回草（顏色照季節），不是一塊方的
function elDrawAsh(g, sx, sy, k, now) {
  const c = EL_AT.get(k), q = c && c.f === 'ash' ? c.u - S.t : EL.ASH, st = q > EL.ASH * .66 ? 0 : q > EL.ASH * .33 ? 1 : 2, m = cdMask(k, cdIsBurnt);
  g.drawImage(cdSpr('a' + k + '.' + m + '.' + st + '.' + SEASON, 16, 16, (h) => cdAshTile(h, k, m, st)), sx, sy);
  if (q > EL.ASH - 16) for (let i = 0; i < 6; i++) {   // 餘燼
    const a = Math.sin((now === undefined ? NOW : now) / 420 + i * 1.9 + k); if (a < -.5) continue;
    const x = sx + 2 + ((h2(k, i, 4401) * 11) | 0), y = sy + 3 + ((h2(k, i, 4402) * 10) | 0); R(g, a > .5 ? '#ff7a2e' : '#b0341c', x, y, 1 + (i & 1), 1);
  }
}
function cdAshTile(h, k, m, st) {
  const ox = (k % MW) * 16, oy = ((k / MW) | 0) * 16, GP = GHEX[G.GRASS];
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const d = cdDepth(x, y, m, k, 1 + st * .8, 2); if (d < 0) continue;
    const n = vnoise((ox + x) / 4.5, (oy + y) / 4.5, 4441), r = h2(ox + x, oy + y, 4442);
    if (st && n < (st === 1 ? .4 : .62) + (r - .5) * .16) { if (st === 2 && r > .93) R(h, GP[4], x, y - 1, 1, 2); continue; }   // 長回來的地方露出原本的草，偶爾一根新芽
    R(h, d < 1.2 || (st && r > .7) ? ['#58422c', '#5e4c34', '#6a5a3c'][st] : r > .965 ? '#8e867e' : r > .93 ? '#6a625e' : n > .62 ? ['#1e1a22', '#2e2628', '#463a32'][st] : n > .42 ? ['#2a2428', '#3a302e', '#52443a'][st] : ['#38302f', '#463a34', '#5e4e40'][st], x, y, 1, 1);
  }
  if (!st) for (let i = 0; i < 3; i++) { const x = 3 + ((h2(k, i, 4443) * 10) | 0), y = 4 + ((h2(k, i, 4444) * 9) | 0); R(h, '#121016', x, y, 1, 2); R(h, '#6a5e58', x + 1, y + 1, 1, 1); }   // 燒剩的草根
}
// 冰：三階藍白、整片連著的裂紋；跟水接的邊半融；快化時裂紋變多、破出一個個水洞。反光是一道 45 度的亮帶，七秒掃一遍
function elDrawIce(g, sx, sy, k, now, thin) {
  const c = EL_AT.get(k), q = c && CD_SEEN.get(c); if (q && now < q.t0) return;
  const m = cdMask(k, (n) => cdIsIce(n) || !elWater(n));
  g.drawImage(cdSpr('i' + k + '.' + m + (thin ? 't' : ''), 16, 16, (h) => cdIceTile(h, k, m, thin)), sx, sy);
  const u = Math.round(((k % MW) + ((k / MW) | 0)) * 16 - (now / 7000 % 1) * 160), p = ((-u % 160) + 160) % 160;
  if (p < 36) g.drawImage(cdSpr('ig' + p, 16, 16, (h) => { for (let y = 1; y < 15; y++) for (const [o, w, col] of [[0, 3, '#ffffff'], [-5, 1, '#f0fbff']]) { const x = p - y + o; for (let i = 0; i < w; i++) if (x + i > 0 && x + i < 15) R(h, col, x + i, y, 1, 1); } }), sx, sy);
}
function cdCrack(x, y, s, seed) {   // 離最近兩個點一樣遠的地方＝裂紋
  const gx = Math.floor(x / s), gy = Math.floor(y / s); let a = 99, b = 99;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const d = Math.hypot((gx + i + h2(gx + i, gy + j, seed)) * s - x, (gy + j + h2(gx + i, gy + j, seed + 1)) * s - y); if (d < a) { b = a; a = d; } else if (d < b) b = d; }
  return b - a;
}
function cdIceTile(h, k, m, thin) {
  const ox = (k % MW) * 16, oy = ((k / MW) | 0) * 16, S3 = thin ? ['#6fb0d4', '#8cc6e0', '#aedcec'] : ['#a6d0e4', '#c0e0ee', '#dcf0f8'];
  const crack = (x, y) => (cdCrack(ox + x, oy + y, 21, 4451) < .8 && vnoise((ox + x) / 13, (oy + y) / 13, 4453) > .42) || (thin && cdCrack(ox + x, oy + y, 13, 4455) < .9);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const d = cdDepth(x, y, m, k, thin ? 2.4 : 1.2, thin ? 2.2 : 1.6), r = h2(ox + x, oy + y, 4456);
    if (d < 0) { if (d > -1.6) R(h, r > .9 ? '#d8eef8' : '#3a78aa', x, y, 1, 1); continue; }   // 邊上一圈浸濕的暗藍、幾粒碎冰
    if (thin && vnoise((ox + x) / 3.4, (oy + y) / 3.4, 4457) > .74) { R(h, '#3f82b4', x, y, 1, 1); continue; }
    const n = vnoise((ox + x) / 10, (oy + y) / 7, 4458) * .8 + r * .16;
    let col = S3[n < .36 ? 0 : n < .6 ? 1 : 2];
    if (d < 1) col = cdDepth(x, y + 2, m, k, 1.2, 1.6) < 0 || cdDepth(x + 2, y, m, k, 1.2, 1.6) < 0 ? '#7ab2cf' : '#f8feff';   // 北、西緣亮；南、東緣是冰的厚度
    if (crack(x, y)) col = thin ? '#4f92bc' : '#8abfd8'; else if (crack(x, y - 1) || (!thin && crack(x - 1, y))) col = '#fafeff';
    R(h, col, x, y, 1, 1);
  }
}
// 油：貼地的深色一灘，表面一圈圈紫、青、金的反光慢慢流
function elDrawOil(g, sx, sy, k, now) {
  const c = EL_AT.get(k), q = c && CD_SEEN.get(c); if (q && now < q.t0 && c.f === 'oil') return;
  const m = cdMask(k, cdIsOil), f = ((now / 380) | 0) % 6;
  g.drawImage(cdSpr('o' + k + '.' + m + '.' + f, 16, 16, (h) => {
    const ox = (k % MW) * 16, oy = ((k / MW) | 0) * 16;
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const d = cdDepth(x, y, m, k, 1.4, 2); if (d < 0) continue;
      const n = vnoise((ox + x) / 7, (oy + y) / 5, 4461), b = (n * 3 + f / 6) % 1, on = d > 2 && vnoise((ox + x) / 9, (oy + y) / 9, 4462) > .4;
      R(h, d < 1 ? (cdDepth(x - 1, y - 1, m, k, 1.4, 2) < 0 ? '#6a6278' : '#15121a') : on && b < .1 ? '#a070c0' : on && b < .2 ? '#4a9aa4' : on && b < .28 ? '#d0a850' : n > .55 ? '#2e2838' : '#221e2a', x, y, 1, 1);
    }
  }), sx, sy);
}

/* ---------- 身上（drawEnt 畫完之後疊上去；sx、dy 是那個人圖的左上角） ---------- */
function elDrawBody(g, s, sx, dy, now, seed) {
  if (s.frz) g.drawImage(cdSpr('bz', 20, 22, cdShell), sx - 2, dy - 3);
  else if (s.chill) {   // 嘴邊一口一口的白氣，肩上結霜
    const t = (now / 1500 + seed) % 1; R(g, '#e8f6ff', sx + 4, dy + 9, 2, 1); R(g, '#bfe2f6', sx + 10, dy + 9, 2, 1); R(g, '#e8f6ff', sx + 5, dy + 1, 3, 1);
    if (t < .7) { const i = (t / .7 * 4) | 0; g.drawImage(cdSpr('bp' + i, 12, 10, (h) => cdBlobs(h, 12, 10, [[3 + i, 6 - i * .6, 1.6 + i * .35], [5 + i * 1.2, 5 - i * .5, .9 + i * .3]], ['#b4cede', '#dcebf4', '#ffffff'], 60 + i, .8 + i * .7)), sx + 11, dy + 1 - i); }
  }
  if (s.wet && !s.frz) {   // 衣角滴水：一滴落下、腳邊一小圈
    for (let i = 0; i < 2; i++) { const t = (now / 1100 + seed + i * .5) % 1, x = sx + (i ? 11 : 4); if (t < .45) { const y = dy + 9 + Math.round(t * t * 34); R(g, '#d8f0ff', x, y, 1, 1); R(g, '#4a9ae8', x, y + 1, 1, 1); } else if (t < .65) { const w = t < .55 ? 1 : 2; R(g, '#8fc8f4', x - w, dy + 17, 1, 1); R(g, '#8fc8f4', x + w, dy + 17, 1, 1); if (w === 1) R(g, '#e8f8ff', x, dy + 16, 1, 1); } }
    R(g, '#8fccf8', sx + 5, dy + 10, 1, 2); R(g, '#8fccf8', sx + 10, dy + 11, 1, 1);
  }
  if (s.oil && !s.fire) { const f = ((now / 500 + seed) | 0) % 3; for (const [x, y, w] of [[5, 9, 2], [9, 10, 3], [4, 12, 3], [10, 13, 2]]) R(g, '#241e2a', sx + x, dy + y, w, 1); R(g, '#241e2a', sx + 6, dy + 10, 1, 2); R(g, ['#a070c0', '#4a9aa4', '#d0a850'][f], sx + 10, dy + 10, 1, 1); R(g, ['#d0a850', '#a070c0', '#4a9aa4'][f], sx + 5, dy + 12, 1, 1); }
  if (s.fire) {   // 肩、手、腳邊的小火，臉露出來
    const f = ((now / 130 + seed * 5) | 0) % 4;
    g.drawImage(cdSpr('bf' + f, 22, 26, (h) => cdFlames(h, [[4, 17, 9, 4, 0], [18, 17, 10, 4, 2.2], [6, 24, 6, 5, 3.6], [11, 25, 5, 5, 1], [16, 24, 6, 5, 5]], f / 4)), sx - 3, dy - 7);
    const p = (now / 700 + seed) % 1; R(g, p < .5 ? '#ffe27a' : '#ff8a3a', sx + 3 + Math.round(Math.sin(p * 6 + seed) * 2) + (((now / 700 + seed) | 0) % 2) * 9, dy + 2 - Math.round(p * 10), 1, 1);
  }
  if (s.burn && !s.fire) for (let i = 0; i < 3; i++) {   // 灼燒：衣角幾點火星往上飄，不是一身火
    const t = (now / 800 + seed + i / 3) % 1, x = sx + [4, 11, 8][i] + Math.round(Math.sin(t * 6 + i) * 1.5), y = dy + 13 - Math.round(t * 11);
    R(g, t < .5 ? '#ffb42e' : '#ff7a3a', x, y, t < .4 ? 2 : 1, t < .4 ? 2 : 1); if (t < .4) R(g, '#fff0b0', x, y, 1, 1);
  }
  if (s.shock) {   // 兩道小電光在身上跳
    const f = ((now / 70 + seed * 11) | 0) % 6;
    if (f !== 2 && f !== 5) g.drawImage(cdSpr('bs' + f, 20, 20, (h) => { for (let j = 0; j < 2; j++) cdZig(h, j ? 14 + h2(f, j, 71) * 4 : 2 + h2(f, j, 71) * 3, (f & 1) * 3 + 1 + j * 5, j ? 11 + h2(f, j, 73) * 3 : 4 + h2(f, j, 73) * 4, 10 + j * 5 + h2(f, j, 74) * 3, f * 7 + j, 0, 4); }), sx - 2, dy - 2);
  }
}
// 冰殼：一塊切了角的冰，左上兩道亮面、右下厚的那一邊暗，中間留透看得到人
function cdShell(h) {
  const L = [9, 7, 6, 4, 3, 2, 2, 1, 1, 1, 2, 1, 1, 0, 1, 1, 0, 0, 1, 0, 0, 1];
  L.forEach((a, y) => {
    const w = 20 - a * 2; R(h, 'rgba(150,212,240,.42)', a, y, w, 1);
    R(h, y < 13 ? '#f4fcff' : '#bfe4f4', a, y, 1, 1); R(h, '#5fa4cc', 19 - a, y, 1, 1); if (y > 3) R(h, '#8cc8e4', 18 - a, y, 1, 1);
  });
  for (const [x, y] of [[9, 0], [8, 1], [7, 1], [6, 2], [5, 3], [4, 3], [10, 0], [11, 1], [12, 1]]) R(h, '#f8feff', x, y, 1, 1);
  R(h, '#5fa4cc', 1, 21, 18, 1); R(h, '#8cc8e4', 1, 20, 17, 1);
  for (let i = 0; i < 6; i++) { R(h, '#ffffff', 7 - i, 3 + i, 1, 1); if (i < 4) R(h, '#ffffff', 9 - i, 3 + i, 1, 1); if (i < 3) R(h, '#e0f4fc', 16 - i, 14 + i, 1, 1); }
  for (const [x, y] of [[12, 16], [13, 17], [13, 18], [11, 15], [14, 18], [3, 12], [4, 13], [4, 14]]) R(h, '#f8feff', x, y, 1, 1);
}
// 一段折線電光：外紫藍、中黃、芯白；old＝只剩細細的餘光
function cdZig(g, x0, y0, x1, y1, seed, old, step) {
  const len = Math.hypot(x1 - x0, y1 - y0), n = Math.max(2, Math.round(len / (step || 7))), nx = -(y1 - y0) / len, ny = (x1 - x0) / len, pts = [[x0, y0]];
  for (let i = 1; i < n; i++) { const o = (h2(seed, i, 4470) - .5) * Math.min(step || 9, len * .5) * 1.4; pts.push([x0 + (x1 - x0) * i / n + nx * o, y0 + (y1 - y0) * i / n + ny * o]); }
  pts.push([x1, y1]);
  const px = []; for (let i = 1; i < pts.length; i++) { const [a, b] = pts[i - 1], [c, d] = pts[i], m = Math.ceil(Math.max(Math.abs(c - a), Math.abs(d - b))) || 1; for (let j = 0; j < m; j++) px.push([Math.round(a + (c - a) * j / m), Math.round(b + (d - b) * j / m)]); }
  if (old) { px.forEach(([x, y], i) => { if (h2(i >> 2, seed, 4471) > .35) R(g, '#b0a4f4', x, y, 1, 1); }); return pts; }
  for (const [x, y] of px) R(g, '#7a86f0', x - 1, y, 3, 1); for (const [x, y] of px) R(g, '#fff08a', x, y, 1, 1);
  px.forEach(([x, y], i) => { if (i % 5) R(g, '#ffffff', x, y, 1, 1); }); return pts;
}
// 從天上打下來的一道雷：t 0–1。亮 → 斷一下 → 餘光；big 是天候的落雷（粗一倍）
function cdBolt(g, x, y, top, t, seed, big) {
  if (t > .55 || (t > .16 && t < .22)) return; const old = t > .32, x0 = x + (h2(seed, 1, 4472) - .5) * 40;
  if (big && !old) cdZig(g, x0 + 1, top, x + 1, y, seed, 0);
  const pts = cdZig(g, x0, top, x, y, seed, old);
  for (let i = 1; i < pts.length - 1; i += 2) { const s = h2(seed, i, 4473) < .5 ? -1 : 1, [a, b] = pts[i]; cdZig(g, a, b, a + s * (7 + h2(seed, i, 4474) * 8), b + 8 + h2(seed, i, 4475) * 7, seed + i, 1); }   // 分岔
  if (!old) g.drawImage(cdSpr('bo', 26, 16, (h) => { for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28 + .3, r = 6 + (i % 3) * 3; for (let j = 2; j < r; j++) R(h, j < 4 ? '#ffffff' : j < 7 ? '#fff08a' : '#8a94f4', Math.round(13 + Math.cos(a) * j), Math.round(8 + Math.sin(a) * j * .6), 1, 1); } R(h, '#ffffff', 11, 7, 5, 3); }), Math.round(x) - 13, Math.round(y) - 8);
}

/* ---------- 一下子的特效（白汽、水花、冰裂、結霜、落雷、點著），t：0–1（0.7 秒） ---------- */
function elDrawFx(g, f, sx, sy, t) {
  const i = (t * 7) | 0, cx = sx + 8, cy = sy + 9;
  if (f.k === 'steam') {   // 一團白汽湧起來、往上散
    g.drawImage(cdSpr('xs' + i, 32, 40, (h) => cdBlobs(h, 32, 40, [[16, 32 - i * 3.6, [4, 6.5, 7.5, 7, 6, 4.4, 2.6][i]], [10 - i * .7, 34 - i * 2.8, [3, 4.6, 5.4, 5, 4, 2.8, 1.6][i]], [22 + i * .7, 33 - i * 3.2, [3, 5, 5.6, 5.4, 4.2, 3, 1.8][i]], [14, 26 - i * 3, [0, 3, 5, 5, 4.4, 3.4, 2][i]]], ['#93a9ba', '#c4d4de', '#e6eff4', '#ffffff'], 80 + i, 2 + i * .7)), sx - 8, sy - 26);
  } else if (f.k === 'splash') {   // 水冠往外翻、一圈漣漪
    g.drawImage(cdSpr('xw' + i, 36, 32, (h) => cdSplash(h, i)), sx - 10, sy - 10);
  } else if (f.k === 'crack' || f.k === 'frost') {
    g.drawImage(cdSpr('x' + f.k[0] + i, 28, 32, (h) => cdFrost(h, i, f.k === 'frost')), sx - 6, sy - 10);
  } else if (f.k === 'bolt') {
    const wet = elWater(K(f.x, f.y)); cdBolt(g, cx, cy + 3, sy - 84, t, (f.t0 | 0) % 997, 0);
    for (let j = 0; j < (wet ? 3 : 1); j++) { const u = t * 1.25 - j * .2; if (u > 0 && u < 1) { const r = 4 + u * (wet ? 40 : 11); cdRing(g, cx, cy + 3, r, r * .55, u < .5 ? '#f4fbff' : '#8fb8ff', u * .8, j + 3); } }   // 水上：藍白的漣漪一圈圈推出去
    if (t > .3) for (let j = 0; j < 4; j++) { const u = t - .3; if (h2(j, i, 4481) > .5) R(g, '#fff08a', Math.round(cx + (h2(j, 1, 4482) - .5) * 18), Math.round(cy - u * 6 + (h2(j, 2, 4482) - .5) * 14), 1, 2); }
  } else if (f.k === 'ignite') {   // 「呼」地竄起一把，火星四散
    if (i < 6) g.drawImage(cdSpr('xi' + i, 24, 32, (h) => { const H = [8, 18, 22, 15, 8, 4][i]; cdFlames(h, [[12, 29, H, 9 - i * .6, i], [7, 28, H * .6, 5, i + 2], [17, 28, H * .55, 5, i + 4]], i / 5); }), sx - 4, sy - 15);
    for (let j = 0; j < 7; j++) { const a = j * .9 + .4; R(g, t < .4 ? '#ffe27a' : '#ff7a2e', Math.round(cx + Math.cos(a) * t * 15), Math.round(cy - 4 - t * 20 * h2(j, 3, 4483) - Math.abs(Math.sin(a)) * t * 8), 1, 1); }
  }
}
function cdSplash(h, i) {
  const cx = 18, cy = 20, r = 3 + i * 2.1; if (i > 0) cdRing(h, cx, cy + 1, r, r * .5, i < 4 ? '#a8d8f8' : '#6fb0e0', i * .11, 5); if (i > 2) cdRing(h, cx, cy + 1, r - 5, (r - 5) * .5, '#e4f6ff', .3 + i * .06, 9);
  if (i < 4) { const H = [5, 9, 6, 2][i], W = [2, 3, 2, 1][i]; R(h, '#4a9ae0', cx - W, cy - H, W * 2 + 1, H + 1); R(h, '#a8dcfa', cx - W, cy - H, W, H); R(h, '#ffffff', cx - W + 1, cy - H, 1, Math.max(1, H - 3)); }
  for (let j = 0; j < 9; j++) { const a = j / 9 * 6.28 + .2, u = (i + .6) / 6, v = 8 + h2(j, 1, 4484) * 6; const x = Math.round(cx + Math.cos(a) * u * 14), y = Math.round(cy + Math.sin(a) * u * 6 - Math.sin(Math.min(1, u) * Math.PI) * v); if (u > 1) continue; R(h, '#3f8cd8', x, y, 2, 2); R(h, '#e8f8ff', x, y, 1, 1); }
}
// 冰晶：一根根從中心刺出來再碎掉；up＝往上長（凍住人），不然貼著水面往四面裂
function cdFrost(h, i, up) {
  const cx = 14, cy = 19, g0 = [.35, .75, 1, 1, .9, .7, .5][i];
  for (let j = 0; j < 8; j++) {
    const a = up ? -Math.PI * (.08 + j / 7 * .84) : j / 8 * 6.28 + .3, L = (up ? 9 + (j % 3) * 4 : 8 + (j % 2) * 4) * g0, s = i > 3 ? (i - 3) * 1.8 : 0;
    for (let q = i > 3 ? 3 : 0; q < L; q++) { if (i > 4 && h2(j, q, 4490 + i) < .5) continue; const x = Math.round(cx + Math.cos(a) * (q + s)), y = Math.round(cy + Math.sin(a) * (q + s) * (up ? 1 : .62)), th = q < L * .55 ? 2 : 1; R(h, '#7cc0e4', x, y, th + 1, 1); R(h, q > L - 3 ? '#ffffff' : '#d4f0fc', x, y, th, 1); }
  }
  if (i < 3) { R(h, '#ffffff', cx - 2, cy - 1, 5, 3); }
  if (i > 1) for (let j = 0; j < 7; j++) R(h, j % 2 ? '#ffffff' : '#a8daf2', Math.round(cx + Math.cos(j * .9) * (5 + i * 1.7)), Math.round(cy + Math.sin(j * .9) * (3 + i) - (up ? i : 1)), 1, 1);
}
