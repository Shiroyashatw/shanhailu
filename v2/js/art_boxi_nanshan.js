'use strict';
/* V2-9E 南山的玩：畫。地圖物件（鎮南夜市賭坊的火輪匣、番攤桌、紅燈籠；招搖的鬥盆；草裡叫的蟋蟀；甘淵箭場賭箭的彩頭桌；炎州客店的火盆）、
 * 面板上那塊會動的畫（番攤撥錢、鬥蟋蟀、猜火色）、押什麼的小圖、蟋蟀罐的物品圖。規則在 boxi_nanshan.js。
 * 畫法照 art.js／art_boxi.js（俯視、左上受光、外框 OUT，不畫屋頂）。物件 7240–7279。 */
Object.assign(O, { BXN_SLOT: 7240, BXN_FT: 7241, BXN_LAMP: 7242, BXN_POT: 7243, BXN_CRI: 7244, BXN_ARCH: 7245, BXN_FIRE: 7246, BXN_BAN: 7247 });

function buildBoxiNsSprites() {
  const shadow = (g, x, y, w) => { R(g, 'rgba(20,16,30,.2)', x + 1, y, w - 2, 1); R(g, 'rgba(20,16,30,.26)', x, y + 1, w, 1); };
  const cu = ['#5a2414', '#8a3a1e', '#b85a2a', '#e08a4a'], brass = ['#7a5a20', '#b8902a', '#e8c860'], wood = ['#3a2618', '#5a3c26', '#7a5434', '#9a7048'];
  // 火輪匣：赤銅的櫃子，頂上一圈銅火焰（兩格閃），三個輪的窗、拉桿
  defObj(O.BXN_SLOT, 16, 30, 2, 2, (g, v, f) => {
    shadow(g, 1, 27, 14);
    R(g, OUT, 1, 6, 13, 22); R(g, cu[1], 2, 7, 11, 20); R(g, cu[3], 2, 7, 1, 20); R(g, cu[0], 12, 7, 1, 20);
    R(g, brass[1], 2, 7, 11, 1); R(g, brass[1], 2, 18, 11, 1); R(g, brass[0], 2, 26, 11, 1);
    R(g, OUT, 3, 10, 9, 6); R(g, '#f4e8c8', 4, 11, 7, 4); for (const x of [6, 8]) R(g, OUT, x, 11, 1, 4);
    R(g, '#d8302a', 4, 12, 2, 2); R(g, '#f2a030', 7, 12, 1, 2); R(g, v ? '#d8302a' : '#f2c050', 9, 12, 2, 2);
    R(g, brass[2], 4, 20, 7, 2); R(g, OUT, 6, 22, 3, 2); R(g, '#1a1410', 7, 22, 1, 1);
    // 頂上的銅火：三瓣，閃的那一格亮
    R(g, OUT, 3, 1 + f, 9, 6 - f); R(g, cu[2], 4, 3, 7, 3); R(g, OUT, 6, 0, 3, 3);
    R(g, f ? '#ffd27a' : '#f2a030', 5, 2 + f, 1, 3 - f); R(g, f ? '#f2a030' : '#ffd27a', 7, 1, 1, 4); R(g, f ? '#ffd27a' : '#f2a030', 9, 2 + f, 1, 3 - f);
    R(g, '#4a4a54', 13, 11, 2, 8); R(g, OUT, 13, 6, 3, 1); R(g, '#8a8a94', 14, 6, 1, 6); R(g, OUT, 13, 4, 3, 3); R(g, '#d8302a', 14, 5, 1, 1);
  });
  OBJSPR[O.BXN_SLOT].ox = 0;
  // 番攤桌：寬兩格，黑漆桌面、正中一塊白線分四門的方墊（一二三四順時針）、一只銅碗、一堆銅錢、一根竹籤
  defObj(O.BXN_FT, 32, 22, 1, 1, (g) => {
    R(g, 'rgba(20,16,30,.3)', 2, 19, 28, 3);
    R(g, OUT, 1, 4, 30, 15); R(g, '#3a1a14', 2, 5, 28, 13); R(g, '#6a2a1e', 2, 5, 28, 1);
    R(g, '#c83a2a', 4, 7, 12, 9); R(g, '#efe6cf', 4, 11, 12, 1); R(g, '#efe6cf', 9, 7, 1, 9);
    for (const [x, y] of [[5, 8], [11, 8], [11, 13], [5, 13]]) R(g, '#f2d27a', x + 1, y, 2, 1);
    R(g, OUT, 19, 6, 8, 6); R(g, brass[1], 20, 7, 6, 4); R(g, brass[2], 20, 7, 3, 1);   // 銅碗（倒扣）
    for (const [x, y] of [[19, 13], [21, 14], [23, 13], [25, 14], [22, 12]]) { R(g, OUT, x, y, 3, 2); R(g, brass[2], x, y, 2, 1); }
    R(g, '#c8a058', 16, 16, 13, 1);   // 竹籤
    R(g, OUT, 3, 18, 2, 3); R(g, OUT, 27, 18, 2, 3);
  });
  OBJSPR[O.BXN_FT].ox = 0;
  // 紅燈籠：一根短竿吊一盞，夜裡亮（兩格晃）
  defObj(O.BXN_LAMP, 16, 28, 1, 2, (g, v, f) => {
    shadow(g, 5, 25, 6); R(g, OUT, 7, 2, 2, 24); R(g, wood[2], 7, 2, 1, 24); R(g, OUT, 4, 2, 9, 2);
    const x = 3 + f; R(g, OUT, x, 6, 9, 11); R(g, '#c8302a', x + 1, 7, 7, 9); R(g, '#e8503a', x + 1, 8, 2, 6); R(g, '#f2c050', x + 1, 7, 7, 1); R(g, '#f2c050', x + 1, 15, 7, 1);
    R(g, '#ffd27a', x + 4, 10, 1, 3); R(g, OUT, x + 4, 17, 1, 3); R(g, '#f2c050', x + 4, 20, 1, 1);
  });
  // 鬥盆：矮凳上一只青灰瓦盆，盆底鋪沙，盆沿兩道細紋
  defObj(O.BXN_POT, 16, 16, 1, 1, (g) => {
    shadow(g, 1, 13, 14); R(g, OUT, 2, 9, 12, 5); R(g, wood[1], 3, 10, 10, 3); R(g, wood[3], 3, 10, 10, 1);
    R(g, OUT, 2, 2, 12, 9); R(g, OUT, 1, 3, 14, 7); R(g, '#5a6a6a', 2, 3, 12, 7); R(g, '#7a8a88', 2, 3, 12, 1); R(g, '#c8b48a', 4, 4, 8, 5); R(g, '#a8946a', 4, 8, 8, 1);
    R(g, '#3a2a1a', 6, 6, 2, 1); R(g, '#6a2a1a', 9, 5, 2, 1);   // 盆裡兩隻蟲的影子
  });
  // 草裡叫的蟋蟀：一叢草在抖、上頭一個小音符（兩格）
  defObj(O.BXN_CRI, 16, 16, 1, 2, (g, v, f) => {
    const gr = ['#2e5a2a', '#4a7a3a', '#6a9a4a'];
    for (const [x, h, c] of [[4, 7, 0], [6, 9, 1], [8, 6, 2], [10, 8, 1], [12, 6, 0]]) { const dx = f && (x === 6 || x === 10) ? 1 : 0; R(g, gr[c], x + dx, 15 - h, 1, h); R(g, gr[2], x + dx, 15 - h, 1, 1); }
    R(g, '#2a1a10', 7, 13, 3, 1); R(g, '#5a3a1a', 8, 12, 1, 1);
    const ny = f ? 1 : 3; R(g, OUT, 10, ny, 4, 6); R(g, '#f2e8c0', 11, ny + 1, 1, 4); R(g, '#f2e8c0', 12, ny + 1, 1, 1); R(g, '#f2e8c0', 10, ny + 4, 2, 1);
  });
  // 賭箭的彩頭桌：矮桌上一塊記分的木牌（三格）、一碟碎銀、三支白羽箭
  defObj(O.BXN_ARCH, 16, 18, 1, 1, (g) => {
    shadow(g, 1, 15, 14); R(g, OUT, 1, 6, 14, 9); R(g, wood[2], 2, 7, 12, 6); R(g, wood[3], 2, 7, 12, 1); R(g, OUT, 2, 14, 2, 3); R(g, OUT, 12, 14, 2, 3);
    R(g, OUT, 3, 0, 7, 7); R(g, '#e8dcc0', 4, 1, 5, 5); for (let i = 0; i < 3; i++) R(g, '#d84a3a', 5, 2 + i * 1.4 | 0, 3, 1);
    R(g, OUT, 10, 8, 4, 3); R(g, '#d8d8de', 11, 8, 2, 2);
    for (const y of [10, 12]) { R(g, '#f8f6f0', 3, y, 7, 1); R(g, '#9aa0aa', 10, y, 1, 1); }
  });
  // 賭坊的招牌：一根木竿掛一塊紅底金字「賭」的布幌（兩格飄）
  defObj(O.BXN_BAN, 16, 30, 1, 2, (g, v, f) => {
    shadow(g, 5, 27, 6); R(g, OUT, 7, 0, 3, 29); R(g, wood[2], 8, 0, 1, 28); R(g, OUT, 1, 1, 14, 2);
    R(g, OUT, 1 + f, 3, 13, 18); R(g, '#b8302a', 2 + f, 4, 11, 16); R(g, '#d8483a', 2 + f, 4, 2, 16); R(g, '#f2c050', 2 + f, 4, 11, 1); R(g, '#f2c050', 2 + f, 19, 11, 1);
    for (let i = 0; i < 4; i++) R(g, '#b8302a', 3 + f + i * 3, 21, 2, 2 + (i + f) % 2);
    bxText(g, '賭', 8 + f, 12, 10, '#ffd860');
  });
  // 火盆：三足銅盆裡炭火（兩格閃）
  defObj(O.BXN_FIRE, 16, 18, 1, 2, (g, v, f) => {
    shadow(g, 1, 15, 14); for (const x of [2, 7, 12]) R(g, OUT, x, 12, 2, 5);
    R(g, OUT, 1, 8, 14, 6); R(g, cu[1], 2, 9, 12, 4); R(g, cu[3], 2, 9, 12, 1); R(g, '#2a1a14', 3, 8, 10, 1);
    flame(g, 5, 9, f, 1); R(g, f ? '#6ac8f0' : '#e8672e', 10, 5 + f, 1, 3);
  });
}
{ const br0 = buildRoadSprites; buildRoadSprites = function () { br0(); buildBoxiNsSprites(); }; }
(function () {
  const d = (id, n, mini, t, l) => { ODEF[id] = { n, b: true, s: false, l: l || 0, t, mini }; };
  d(O.BXN_SLOT, '火輪匣', '#b85a2a', '赤銅打的拉霸機，頂上一圈銅火焰。三個輪，一拉一兩。');
  d(O.BXN_FT, '番攤桌', '#c83a2a', '黑漆桌，當中一塊分了四門的紅墊，一只倒扣的銅碗、一堆銅錢、一根撥錢的竹籤。');
  d(O.BXN_LAMP, '紅燈籠', '#c8302a', '一盞紅紙燈籠，賭坊的招牌。入夜點起來。', 3);
  d(O.BXN_POT, '鬥盆', '#7a8a88', '一只青灰瓦盆，底下墊沙。秋天晚上，兩隻蟋蟀在這裡對咬。');
  d(O.BXN_CRI, '草叢裡的蟋蟀', '#6a9a4a', '草叢裡有一隻蟋蟀在叫，叫得又響又亮。');
  d(O.BXN_ARCH, '彩頭桌', '#9a7048', '一張矮桌：記分的木牌、一碟碎銀、三支白羽箭。射日宗的弟子在這裡跟人賭箭。');
  d(O.BXN_BAN, '賭坊的幌子', '#b8302a', '紅布幌子上一個金字「賭」。');
  d(O.BXN_FIRE, '火盆', '#e8672e', '三足銅盆，炭火燒得正旺。撒一撮礦粉進去，火會變色。', 2.5);
})();

/* ---------- 小圖 ---------- */
// 番攤押什麼：四門方墊（一左上、二右上、三右下、四左下），押的那門（或兩門）亮；單雙寫字
function bxnFtIcon(id) {
  return bxURL('ft' + id, 32, 32, (g) => {
    const on = id[0] === 'f' ? [+id[1]] : id[0] === 'j' ? [+id[1], +id[2]] : [], q = { 1: [4, 4], 2: [17, 4], 3: [17, 17], 4: [4, 17] };
    R(g, OUT, 3, 3, 27, 27); for (const n of [1, 2, 3, 4]) { const [x, y] = q[n]; R(g, on.includes(n) ? '#e8503a' : '#5a1e16', x, y, 12, 12); }
    if (id === 'odd' || id === 'even') { R(g, 'rgba(0,0,0,.45)', 4, 4, 25, 25); bxText(g, id === 'odd' ? '單' : '雙', 16, 16, 16, '#fff4c0'); }
    else if (id[0] === 'f') { const [x, y] = q[on[0]]; bxText(g, '一二三四'[on[0] - 1], x + 6, y + 6, 12, '#fff4c0'); }
    else for (const n of on) { const [x, y] = q[n]; bxText(g, String(n), x + 6, y + 6, 11, '#fff4c0'); }
  });
}
// 猜火色押什麼：一團那個顏色的火
const BXN_FC = { red: ['赤', '#e8402a', '#ffb060'], cyan: ['青', '#2a9ad8', '#a8e8ff'], purple: ['紫', '#8a3ad0', '#e0a8ff'] };
function bxnFireIcon(id) {
  return bxURL('fc' + id, 32, 32, (g) => {
    const [n, c, c2] = BXN_FC[id]; R(g, OUT, 6, 22, 20, 7); R(g, '#8a3a1e', 7, 23, 18, 5);
    for (const [x, y, w, h] of [[10, 10, 12, 13], [12, 6, 8, 6], [14, 3, 4, 4]]) R(g, c, x, y, w, h);
    R(g, c2, 13, 13, 6, 9); bxText(g, n, 25, 8, 12, '#fff4c0');
  });
}
// 蟋蟀：俯視（頭朝右），s 倍；col 身上的色、hd 頭的色；f 0／1 兩條後腿動；open 張牙
function bxnCric(g, x, y, s, col, hd, f, open) {
  const P = (c, a, b, w, h) => R(g, c, x + a * s, y + b * s, w * s, h * s);
  for (const [a, b] of [[4, 1], [8, 1], [4, 9], [8, 9]]) P(OUT, a + (f && a === 4 ? -1 : 0), b, 1, 2);
  P(OUT, 0, 0 + (f ? 0 : 1), 5, 1); P(OUT, 0, 11 - (f ? 0 : 1), 5, 1);   // 後腿
  P(OUT, 1, 3, 10, 6); P(OUT, 2, 2, 8, 8); P(col, 2, 3, 8, 6); P(shade(col, 1.3), 3, 3, 6, 1); P(shade(col, 0.7), 2, 6, 8, 1);   // 身子、翅
  P(OUT, 9, 3, 4, 6); P(hd, 10, 4, 3, 4); P('#fff4c0', 12, 4, 1, 1); P('#fff4c0', 12, 7, 1, 1);
  P(OUT, 13, open ? 3 : 4, 2, 1); P(OUT, 13, open ? 8 : 7, 2, 1); P('#e8c060', 13, open ? 3 : 4, 1, 1); P('#e8c060', 13, open ? 8 : 7, 1, 1);   // 牙
  P(OUT, 13, 1, 1, 2); P(OUT, 14, 0, 3, 1); P(OUT, 13, 10, 1, 2); P(OUT, 14, 11, 3, 1);   // 鬚
}
// 押哪隻／自己的蟋蟀的小圖
const bxnCricIcon = (key, col, hd, mark) => bxURL('cr' + key, 32, 32, (g) => { bxnCric(g, 0, 8, 2, col, hd, 0, 0); if (mark) bxText(g, mark, 25, 7, 12, mark === '紅' ? '#ff8a7a' : '#fff4c0'); });
// 蟋蟀罐（物品圖示 16×16）：青灰瓦罐、竹編蓋
const BXN_ICP = { o: OUT, g: '#5a6a6a', G: '#7a8a88', l: '#a8b4b0', b: '#8a6a3a', B: '#c8a058', k: '#2a2420' };
const BXN_ICONS = { bxn_jar: ['................', '................', '.....oooooo.....', '....oBbBbBbo....', '....oooooooo....', '...ogGGGGGGgo...', '..ogGllGGGGGgo..', '..ogGlGGGGGGgo..', '..ogGGGGGGGGgo..', '..ogGGGkkGGGgo..', '..ogGGGGGGGGgo..', '..oggGGGGGGggo..', '...ogggggggo....', '....oooooooo....', '................', '................'] };
{ const RAW0 = SHL_ICONS.raw; SHL_ICONS.raw = (id) => BXN_ICONS[id] ? { rows: BXN_ICONS[id], palette: Object.assign({}, BXN_ICP), size: 16 } : RAW0(id);
  const HAS0 = SHL_ICONS.has; SHL_ICONS.has = (id) => !!BXN_ICONS[id] || HAS0(id); }

/* ---------- 番攤：倒扣的銅碗掀開、竹籤四個四個撥，剩下的亮起來 ---------- */
// 一堆 N 個銅錢的位置（照 N 固定，畫面每次一樣）
function bxnCoins(n) { const r = rcRng(n * 977 + 13), L = []; for (let i = 0; i < n; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 46; L.push([Math.cos(a) * d * 1.5, Math.sin(a) * d * 0.7]); } return L.sort((a, b) => b[0] - a[0]); }
function bxnDrawFantan(g, W, H, now, A) {
  g.fillStyle = '#140a08'; g.fillRect(0, 0, W, H); g.fillStyle = '#2a120e'; g.fillRect(16, 16, W - 32, H - 32); g.strokeStyle = '#b8902a'; g.lineWidth = 3; g.strokeRect(16, 16, W - 32, H - 32);
  const r = A.res, out = r && r.out, t = r ? now - A.t0 : 1e9, done = !r || A.done;
  // 左：四門方墊；押的那幾門亮，開出來的那門金
  const q = { 1: [40, 52], 2: [130, 52], 3: [130, 142], 4: [40, 142] }, on = A.pick ? (A.pick[0] === 'f' ? [+A.pick[1]] : A.pick[0] === 'j' ? [+A.pick[1], +A.pick[2]] : A.pick === 'odd' ? [1, 3] : [2, 4]) : [];
  for (const n of [1, 2, 3, 4]) { const [x, y] = q[n], hit = r && done && out.m === n; g.fillStyle = hit ? '#c8902a' : on.includes(n) ? '#a83a2a' : '#5a1e16'; g.fillRect(x, y, 84, 84); g.strokeStyle = '#efe6cf'; g.lineWidth = 2; g.strokeRect(x, y, 84, 84); ctext(g, '一二三四'[n - 1], x + 42, y + 42, { al: 'center', b: 1, sz: 34, c: hit ? '#fff4c0' : '#efe6cf' }); }
  ctext(g, A.pick === 'odd' || A.pick === 'even' ? `你押${A.pick === 'odd' ? '單（一、三）' : '雙（二、四）'}` : `你押：${A.pick ? bxnFtName(A.pick) : '—'}　${A.bet} ${A.unit || '兩'}`, 40, 34, { sz: 14, c: '#e8c878' });
  // 中：一堆銅錢、碗、竹籤
  const cx = 470, cy = 150, n = out ? out.n : 30, coins = bxnCoins(n), pulls = Math.ceil(n / 4) - 1, T0 = 500, T1 = (FT_MS - 900) / Math.max(1, pulls);
  const gone = !r ? 0 : done ? pulls * 4 : Math.max(0, Math.min(pulls, Math.floor((t - T0) / T1))) * 4, lift = !r ? 0 : Math.min(1, t / 350);
  g.fillStyle = '#1e0c08'; g.beginPath(); g.ellipse(cx, cy + 6, 120, 62, 0, 0, 7); g.fill();
  coins.forEach(([dx, dy], i) => {
    const left = i >= gone, x = left ? cx + dx : 680 + (i % 16) * 9, y = left ? cy + dy : 70 + Math.floor(i / 16) * 10 + (i % 2) * 3;   // 撥走的推到右邊一排
    g.fillStyle = OUT; g.beginPath(); g.ellipse(x, y, 8, 5, 0, 0, 7); g.fill(); g.fillStyle = left && r && done ? '#ffd860' : '#c8a040'; g.beginPath(); g.ellipse(x, y - 1, 7, 4, 0, 0, 7); g.fill(); g.fillStyle = '#3a2410'; g.fillRect(x - 2, y - 2, 4, 2);
  });
  if (r && !done && t > T0) { const k = Math.floor((t - T0) / T1), u = ((t - T0) % T1) / T1, sx = cx - 60 + u * 140; g.fillStyle = '#c8a058'; g.save(); g.translate(sx, cy - 30); g.rotate(0.5); g.fillRect(-4, -70, 6, 120); g.restore(); if (k < pulls) ctext(g, `第 ${k + 1} 撥`, cx, 34, { al: 'center', b: 1, sz: 16, c: '#efe6cf' }); }
  if (lift < 1) { g.save(); g.globalAlpha = 1 - lift; const by = cy - 20 - lift * 120; g.fillStyle = OUT; g.beginPath(); g.ellipse(cx, by + 40, 92, 30, 0, 0, 7); g.fill(); g.fillStyle = '#b8902a'; g.beginPath(); g.ellipse(cx, by + 30, 86, 50, 0, Math.PI, 0); g.fill(); g.fillRect(cx - 86, by + 28, 172, 12); g.fillStyle = '#e8c860'; g.fillRect(cx - 70, by + 2, 30, 8); g.restore(); }
  if (!r) ctext(g, '押好就開', cx, 34, { al: 'center', b: 1, sz: 18 });
  if (r && done) {
    ctext(g, `剩 ${out.m} 個・開${'一二三四'[out.m - 1]}`, cx, 34, { al: 'center', b: 1, sz: 20, c: '#f2d27a' });
    ctext(g, `一共 ${out.n} 個銅錢，四個四個撥了 ${pulls} 回`, cx, H - 34, { al: 'center', sz: 13, c: '#c8b8a0' });
    ctext(g, r.ret > 0 ? `+${bxR2(r.ret - A.bet)} ${A.unit || '兩'}` : `−${A.bet} ${A.unit || '兩'}`, 780, H - 40, { al: 'center', b: 1, sz: 20, c: r.ret > A.bet ? '#8fd07f' : '#ee6a5c' });
  }
}

/* ---------- 鬥蟋蟀：鬥盆裡兩隻對咬，輸的掉頭跑 ---------- */
function bxnDrawCric(g, W, H, now, A) {
  g.fillStyle = '#1a1410'; g.fillRect(0, 0, W, H);
  const cx = W / 2, cy = H / 2 + 6, r = A.res, out = r && r.out, t = r ? now - A.t0 : 0, done = !r || A.done, B = r ? out.b : bxnBout(A.sid), my = r ? out.mine : bxnPickMine(A.pick);
  g.fillStyle = OUT; g.beginPath(); g.ellipse(cx, cy, 210, 118, 0, 0, 7); g.fill(); g.fillStyle = '#5a6a6a'; g.beginPath(); g.ellipse(cx, cy, 204, 112, 0, 0, 7); g.fill();
  g.fillStyle = '#c8b48a'; g.beginPath(); g.ellipse(cx, cy + 4, 184, 96, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(90,70,40,.25)'; for (let i = 0; i < 60; i++) g.fillRect(cx - 170 + (i * 53) % 340, cy - 80 + (i * 29) % 160, 3, 1);
  const L = my || B.a, Rr = B.b, wa = r ? out.w : -1;   // wa：0 左贏、1 右贏
  // 走位：兩隻往中間靠、對咬三下，輸的掉頭往盆邊跑
  let xa = cx - 120, xb = cx + 120, fa = 0, fb = 0, oa = 0, ob = 0, run = 0;
  if (r) {
    const u = done ? 1 : Math.min(1, t / CR_MS), clash = Math.min(1, u / 0.25);
    xa = cx - 120 + clash * 70; xb = cx + 120 - clash * 70;
    if (u > 0.25 && u < 0.75) { const k = Math.sin((u - 0.25) * 6 * Math.PI); xa += Math.max(0, k) * 12; xb -= Math.max(0, -k) * 12; oa = k > 0 ? 1 : 0; ob = k < 0 ? 1 : 0; fa = fb = Math.floor(now / 90) % 2; }
    if (u >= 0.75) { run = (u - 0.75) / 0.25; if (wa === 0) { xb += run * 110; oa = 1; } else { xa -= run * 110; ob = 1; } }
  }
  const draw = (c, x, flip, f, open, tc) => { g.fillStyle = 'rgba(40,30,20,.3)'; g.beginPath(); g.ellipse(x, cy + 30, 40, 8, 0, 0, 7); g.fill(); g.fillStyle = tc; g.fillRect(x - 10, cy + 40, 20, 6); g.save(); g.translate(x, cy - 30); if (flip) { g.scale(-1, 1); } bxnCric(g, -42, 0, 5, c.col, c.hd, f, open); g.restore(); };
  draw(L, xa, wa === 1 && run > 0, fa, oa, my ? '#f2b441' : '#d8302a'); draw(Rr, xb, !(wa === 0 && run > 0), fb, ob, '#2a2420');
  const tag = (c, x, al, side) => { ctext(g, `${side}・${c.n}`, x, 26, { al, b: 1, sz: 16, c: c.mine ? '#f2b441' : '#efe6cf' }); ctext(g, `牙 ${c.ya}・力 ${c.li}・膽 ${c.dan}`, x, 48, { al, sz: 13, c: '#c8d4c4' }); };
  tag(L, 24, 'left', my ? '你的' : '紅'); tag(Rr, W - 24, 'right', my ? '對手' : '黑');
  if (!r) ctext(g, '押好就放蟲', cx, H - 18, { al: 'center', b: 1, sz: 16 });
  else if (done) {
    ctext(g, `${(wa === 0 ? L : Rr).n}咬贏了`, cx, H - 40, { al: 'center', b: 1, sz: 20, c: '#f2d27a' });
    ctext(g, r.ret > 0 ? `+${bxR2(r.ret - A.bet)} 兩` : `−${A.bet} 兩`, cx, H - 16, { al: 'center', b: 1, sz: 16, c: r.ret > A.bet ? '#8fd07f' : '#ee6a5c' });
    for (let i = 0; i < 3; i++) { const x = (wa === 0 ? xa : xb) + (i - 1) * 18, y = cy - 60 - ((now / 6 + i * 20) % 30); ctext(g, '♪', x, y, { al: 'center', sz: 16, c: '#f2e8c0' }); }
  } else ctext(g, '咬！', cx, H - 18, { al: 'center', b: 1, sz: 18, c: '#f2d27a' });
}

/* ---------- 猜火色：撒一撮粉，火跳幾下，定在一個色 ---------- */
function bxnDrawFire(g, W, H, now, A) {
  g.fillStyle = '#120c0a'; g.fillRect(0, 0, W, H);
  const r = A.res, t = r ? now - A.t0 : 0, done = !r || A.done, cx = W / 2, by = H - 60;
  const ids = ['red', 'cyan', 'purple'], cur = !r ? 'red' : done ? r.out.c : ids[Math.floor(t / 140) % 3];
  const [, c, c2] = BXN_FC[cur], fl = Math.sin(now / 90) * 6;
  g.fillStyle = 'rgba(255,200,120,.06)'; g.beginPath(); g.arc(cx, by - 70, 150, 0, 7); g.fill();
  g.fillStyle = OUT; g.fillRect(cx - 110, by - 6, 220, 36); g.fillStyle = '#8a3a1e'; g.fillRect(cx - 104, by, 208, 24); g.fillStyle = '#e08a4a'; g.fillRect(cx - 104, by, 208, 4);
  for (const x of [-90, -6, 78]) { g.fillStyle = OUT; g.fillRect(cx + x, by + 28, 14, 22); }
  g.fillStyle = c; g.beginPath(); g.moveTo(cx - 90, by); g.quadraticCurveTo(cx - 70 + fl, by - 120, cx, by - 165 - fl); g.quadraticCurveTo(cx + 70 - fl, by - 120, cx + 90, by); g.fill();
  g.fillStyle = c2; g.beginPath(); g.moveTo(cx - 44, by); g.quadraticCurveTo(cx - 30, by - 70, cx, by - 110 + fl); g.quadraticCurveTo(cx + 30, by - 70, cx + 44, by); g.fill();
  if (r && !done && t < 400) { g.fillStyle = 'rgba(240,240,220,.7)'; for (let i = 0; i < 18; i++) g.fillRect(cx - 40 + (i * 37) % 80, by - 160 + t / 3 + (i * 13) % 30, 3, 3); }
  // 左：三種色的賠率
  ids.forEach((id, i) => { const [n, col] = BXN_FC[id]; g.fillStyle = col; g.fillRect(40, 50 + i * 46, 26, 26); ctext(g, `${n}・${FC_ODDS[id].txt}`, 78, 63 + i * 46, { sz: 15, b: A.pick === id, c: A.pick === id ? '#f2d27a' : '#efe6cf' }); });
  ctext(g, `你押：${A.pick ? BXN_FC[A.pick][0] : '—'}　${A.bet} 兩`, 40, 26, { sz: 14, c: '#e8c878' });
  if (!r) ctext(g, '押好就撒粉', cx, 30, { al: 'center', b: 1, sz: 18 });
  else if (done) { ctext(g, `${BXN_FC[cur][0]}火`, cx, 30, { al: 'center', b: 1, sz: 24, c: c2 }); ctext(g, r.ret > 0 ? `+${bxR2(r.ret - A.bet)} 兩` : `−${A.bet} 兩`, W - 120, H / 2, { al: 'center', b: 1, sz: 22, c: r.ret > A.bet ? '#8fd07f' : '#ee6a5c' }); }
  else ctext(g, '火在變……', cx, 30, { al: 'center', b: 1, sz: 18 });
}
