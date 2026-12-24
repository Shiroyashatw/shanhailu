'use strict';
/* V2-9C 法術的畫：十四個新術的圖示（16×16，art_skill.js 的筆）、四張符的圖示、冰牆與退潮露出的灘地、身上與落點的特效。只畫，規則在 magic2.js。 */

/* ---------- 術的圖示（sk_yc_*） ---------- */
Object.assign(WB_ART, {
  // 引火：指尖彈出一點火星
  yc_yinhuo(d) { d.S(1, 14, 6, 10, 3.4, 'S'); d.S(6, 10, 8.5, 8.5, 1.8, 'S'); d.flame(11, 8, .66); d.px(6, 4, 'Y2'); d.px(14, 10, 'O2'); d.px(8, 2, 'O2'); },
  // 暖身：肚子裡一團火的小人
  yc_nuanshen(d) { d.E(7.5, 3.6, 2.6, 2.6, 'S'); d.P([[4, 7], [12, 7], [14, 15], [2, 15]], 'O'); d.heart(7.5, 11, 'R'); },
  // 水箭：一支水做的箭往右上
  yc_shuijian(d) { d.S(1, 14, 10, 5, 2.2, 'B'); d.P([[8, 1], [15, 1], [15, 8]], 'C'); d.px(12, 3, 'F3'); d.S(1, 9, 3, 7, 1, 'B2'); d.S(7, 15, 9, 13, 1, 'B2'); d.px(5, 5, 'C3'); d.px(12, 11, 'C3'); },
  // 冰橋：拱橋一座，底下是水
  yc_bingqiao(d) { d.A(7.5, 12, 6, 180, 360, 3, 'C'); d.rect(0, 13, 16, 3, 'B1'); d.line(1, 14, 5, 14, 'B2'); d.line(9, 15, 13, 15, 'B2'); for (const x of [3, 7, 11]) d.px(x, x === 7 ? 5 : 7, 'F3'); d.star(13, 2, 'C3'); },
  // 霧隱：霧裡露出一雙眼
  yc_wuyin(d) { d.E(7.5, 6, 4.6, 4.8, 'Z'); d.rect(5, 5, 2, 2, 'Y2'); d.rect(9, 5, 2, 2, 'Y2'); d.S(1, 9, 9, 9, 1.8, 'L'); d.S(5, 12, 14, 12, 1.8, 'L!'); d.S(2, 15, 10, 15, 1.2, 'L!'); d.S(11, 2, 14, 2, 1, 'L'); },
  // 淨身：一捧水往下淋、亮晶晶
  yc_jingshen(d) { d.E(7.5, 11.5, 6, 3.4, 'T'); d.E(7.5, 10.4, 4.4, 1.6, 'B'); d.drop(7.5, 5, 2.2, 'B'); d.star(2, 4, 'F3'); d.star(13, 6, 'F3'); },
  // 火行：腳踏著火
  yc_huoxing(d) { d.flame(3, 15, .5); d.flame(13, 15, .6); d.M(['..www...', '..www...', '..www...', '..www...', '..wwww..', '..wwwwww', '..wwwwww', '.kkkkkkk'], 4, 3); d.rect(6, 3, 3, 1, 'Y2'); d.px(8, 8, 'Y1'); },
  // 散霧：霧從中間分開
  yc_sanwu(d) { d.E(7.5, 7.5, 3, 3, 'Y'); for (const [x, y] of [[7, 1], [7, 13]]) d.rect(x, y, 2, 2, 'Y2'); for (const [y, w] of [[3, 3], [6, 2], [9, 2], [12, 3]]) { d.S(0, y, w, y, 1.8, 'L'); d.S(15 - w, y, 15, y, 1.8, 'L'); } },
  // 冰牆：三塊冰磚立著
  yc_bingqiang(d) { d.P([[1, 15], [1, 6], [3, 3], [6, 6], [6, 15]], 'C'); d.P([[5, 15], [5, 3], [8, 0], [11, 3], [11, 15]], 'C!'); d.P([[10, 15], [10, 7], [13, 4], [15, 7], [15, 15]], 'C!'); d.line(7, 5, 7, 10, 'F3'); },
  // 機括：齒輪中間一隻眼
  yc_jikuo(d) { d.gear(7.5, 7.5, 7, 'K'); d.E(7.5, 7.5, 3.6, 2.4, 'F'); d.E(7.5, 7.5, 1.2, 1.2, 'B'); d.px(7, 7, 'F3'); },
  // 引雨：雲與雨
  yc_yinyu(d) { d.E(5, 5.5, 3.6, 2.8, 'L'); d.E(10, 4.8, 4, 3.4, 'L'); d.rect(3, 7, 10, 2, 'L1'); for (const [x, y] of [[3, 11], [7, 10], [11, 11], [5, 14], [9, 13], [13, 14]]) { d.px(x, y, 'B2'); d.px(x - 1, y + 1, 'B1'); } },
  // 定風：風捲被一根釘子釘住
  yc_dingfeng(d) { d.B(3, 1, 2, 15, 'W', 0); d.E(3.5, 1, 1.2, 1.2, 'Y'); d.P([[5, 2], [9, 3], [10, 8], [9, 13], [7, 14], [6, 9]], 'T'); d.line(7, 5, 8, 11, 'T0'); d.S(12, 13, 15, 13, 1, 'T3'); d.S(11, 15, 14, 15, 1, 'T3'); },
  // 引雷：一道閃電打在水上
  yc_yinlei(d) { d.P([[9, 0], [4, 7], [7, 7], [5, 13], [12, 5], [9, 5], [12, 0]], 'Y'); d.line(1, 14, 5, 14, 'B2'); d.line(8, 14, 14, 14, 'B2'); d.line(4, 15, 11, 15, 'B1'); },
  // 退潮：浪往回捲，露出沙與貝
  yc_tuichao(d) { d.P([[0, 16], [0, 12], [16, 9], [16, 16]], 'K'); d.A(5, 6.5, 4, 120, 380, 2.4, 'B'); d.S(0, 10, 5, 10.5, 2, 'B'); d.E(12, 12.4, 1.8, 1.4, 'E!'); d.px(3, 2, 'C3'); d.px(9, 3, 'C3'); }
});

/* ---------- 四張先貼好的符：青綠紙，跟丟出去的黃符分得開 ---------- */
for (const [id, c1, c2, c3, rows] of [
  ['yc_fu_fire', '#b03028', '#e8603c', '#ffc860', ['x..22..x', '.x.22.x.', '..x22x..', '.22xx22.', '.23xx32.', '..x22x..', '.x.22.x.', 'x......x']],
  ['yc_fu_thunder', '#5a3a94', '#9262d2', '#e0c8ff', ['....222.', '...222..', '..222...', '.222222.', '...222..', '..22..x.', '.22...x.', '.2..xxxx']],
  ['yc_fu_water', '#2c56a0', '#4c92e2', '#c8ecff', ['...22...', '..2222..', '.223322.', '.223322.', '..2222..', 'xxxxxxxx', '........', '.xxxxxx.']],
  ['yc_fu_mist', '#4a5670', '#8494b0', '#dce6f0', ['.22..22.', '2222222.', '........', 'xx....xx', '.xx..xx.', '........', '.2222222', '.22..22.']]
]) {
  const [c, g] = mkc(16, 16); R(g, OUT, 2, 1, 12, 14); R(g, '#5a9a72', 3, 2, 10, 12); R(g, '#8cc49a', 3, 2, 10, 1); R(g, '#3e7458', 3, 13, 10, 1); R(g, '#f6ecc8', 4, 4, 8, 8); R(g, c1, 5, 3, 6, 1); R(g, c1, 5, 12, 6, 1);
  PX(g, rows, { 1: c1, 2: c2, 3: c3, x: '#6a2430' }, 4, 4); ICON16.set(id, c);
}

/* ---------- 冰牆：一格一塊，頂上高出半格；快化時裂開 ---------- */
function ycmDrawWall(g, sx, sy, k, thin) {
  const v = k % 3;
  g.drawImage(cdSpr('ycw' + v + (thin ? 't' : ''), 16, 26, (h) => {
    const C = ['#4f86b4', '#7fbcdc', '#b8e2f2', '#ffffff'], top = [[1, 7, 5, 3, 9, 8], [1, 4, 6, 7, 11, 5], [1, 8, 4, 5, 10, 2]][v];
    for (let i = 0; i < 3; i++) {   // 三根冰柱，尖頭
      const x = top[i * 2] - (i ? 1 : 0), y0 = top[i * 2 + 1], w = 6;
      for (let y = y0; y < 25; y++) { const n = Math.min(3, y - y0), a = x + 3 - n, b = x + 2 + n; R(h, OUT, a - 1, y, 1, 1); R(h, OUT, b + 1, y, 1, 1); for (let q = a; q <= b; q++) R(h, q <= a + 1 ? C[2] : q === b ? C[0] : C[1], q, y, 1, 1); if (y > y0 + 3 && y < y0 + 9) R(h, C[3], a + 1, y, 1, 1); }
      R(h, OUT, x + 2, y0 - 1, 2, 1); if (w && !thin) R(h, C[2], x + 3, y0 + 11, 1, 3);
    }
    R(h, OUT, 1, 25, 14, 1); R(h, '#e8f6fc', 2, 23, 3, 2); R(h, '#e8f6fc', 10, 24, 4, 1);
    if (thin) for (const [x, y] of [[4, 12], [5, 13], [5, 14], [6, 15], [10, 10], [9, 11], [9, 12], [8, 13], [11, 17], [12, 18]]) R(h, '#2f5f88', x, y, 1, 1);
  }), sx, sy - 10);
}
/* ---------- 退潮：濕沙一格，挨著水的邊有一道白沫 ---------- */
function ycmDrawEbb(g, sx, sy, k, thin) {
  const m = cdMask(k, (n) => !elWater(n) || (EL_AT.get(n) || {}).eb === 1);
  g.drawImage(cdSpr('ycs' + k + '.' + m, 16, 16, (h) => {
    R(h, '#b49a70', 0, 0, 16, 16);
    for (let i = 0; i < 26; i++) R(h, i % 3 ? '#a2875e' : '#c9b088', (h2(k, i, 9201) * 15) | 0, (h2(k, i, 9202) * 16) | 0, 1 + (i & 1), 1);
    for (let y = 3; y < 16; y += 5) for (let x = 0; x < 16; x++) R(h, '#977c55', x, y + Math.round(Math.sin((x + k * 3) * .7)), 1, 1);
    if (h2(k, 1, 9203) > .6) { R(h, '#f0dcc8', 5, 9, 3, 2); R(h, '#c08a78', 5, 11, 3, 1); } else if (h2(k, 2, 9203) > .6) { R(h, '#3e7e4a', 10, 5, 1, 4); R(h, '#66aa58', 11, 4, 1, 4); }
    [[1, 0, 0, 16, 2], [2, 14, 0, 2, 16], [4, 0, 14, 16, 2], [8, 0, 0, 2, 16]].forEach(([b, x, y, w, l]) => { if (!(m & b)) { R(h, '#e6f6fc', x, y, w, l); for (let i = 0; i < 16; i += 3) w > l ? R(h, '#8cc8e8', i, y ? 14 : 1, 2, 1) : R(h, '#8cc8e8', x ? 14 : 1, i, 1, 2); } });
  }), sx, sy);
  if (thin && ((performance.now() / 300) | 0) % 2) R(g, 'rgba(90,160,216,.35)', sx, sy, 16, 16);   // 快漲回來：水光一閃一閃
}

/* ---------- 特效：身上與落點（不存檔） ---------- */
const YCM_FXL = [];
function ycmFx(x, y, k) { if (YCM_FXL.length > 20) YCM_FXL.shift(); YCM_FXL.push({ x, y, k, t0: performance.now() }); }
const YCM_MOTE = { warm: ['#ffe27a', '#ff9a3a'], wash: ['#ffffff', '#8acafa'] };
function ycmDrawFx(g, f, t) {
  const cx = f.x * 16 - camx + 8, cy = f.y * 16 - camy + 8;
  if (f.k === 'warm' || f.k === 'wash') {   // 腳下一圈亮，光點往上飄
    const c = YCM_MOTE[f.k], r = 6 + t * 8; cdRing(g, cx, cy + 6, r, r * .5, c[1], t * .7, 3);
    for (let i = 0; i < 12; i++) { const a = i * .524 + t * 2, q = (t + i * .083) % 1; if (t > .75 && i & 1) continue; const x = Math.round(cx + Math.cos(a) * 9), y = Math.round(cy + 7 - q * 24); R(g, c[1], x - 1, y, 3, 1); R(g, c[1], x, y - 1, 1, 3); R(g, c[0], x, y, 1, 1); }
  } else if (f.k === 'gust') {   // 三道風往外捲
    for (let j = 0; j < 3; j++) { const r = 7 + t * 34 - j * 5; if (r < 4) continue; for (let i = 0; i < 26; i++) { const a = j * 2.1 + t * 3 + i * .075, w = i > 18 ? 1 : 2; if (t > .7 && i % 3 === 0) continue; R(g, i > 13 ? '#a8d8cc' : '#f0fffa', Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r * .6), w, w); } }
  } else if (f.k === 'mist') {   // 一團團霧從外面聚過來
    for (let i = 0; i < 7; i++) { const a = i * .9 + t, r = 20 - t * 12; const q = xePuff('ycm' + (i % 3), 30, 16, 3, 9210 + i % 3); g.globalAlpha = t < .7 ? .85 : .85 * (1 - t) / .3; g.drawImage(q, Math.round(cx + Math.cos(a) * r) - 15, Math.round(cy - 3 + Math.sin(a) * r * .6) - 8); }
    g.globalAlpha = 1;
  } else if (f.k === 'rain' || f.k === 'rain3') {   // 頭上一小片雲，雨絲落下來
    const w = f.k === 'rain3' ? 46 : 18, h0 = f.k === 'rain3' ? 38 : 28;
    for (let i = 0; i < w; i++) { const x = cx - w + ((i * 37) % w) * 2, q = (t * 2.4 + h2(i, 1, 9220)) % 1, y = Math.round(cy - h0 + q * (h0 + 8)); if (t > .85 && i & 1) continue; R(g, '#d8f0ff', x, y, 1, 3); R(g, '#5aa8e8', x, y + 3, 1, 2); if (q > .85) R(g, '#a8dcfa', x - 1, cy + 8, 3, 1); }
    const c = cdSpr('ycc' + w, w * 2 + 8, 18, (h) => cdBlobs(h, w * 2 + 8, 18, Array.from({ length: Math.ceil(w / 2.5) }, (_, i, n = Math.ceil(w / 2.5) - 1) => [8 + i * (w * 2 - 8) / n, 11 - Math.sin(i / n * Math.PI) * 2 - (i % 3), 5 + Math.sin(i / n * Math.PI) * 2.5]), ['#8c9cb2', '#bccad8', '#eef4f8'], 9221, .8)); g.globalAlpha = t < .8 ? .8 : (1 - t) * 4; g.drawImage(c, cx - w - 4, cy - h0 - 12); g.globalAlpha = 1;
  } else if (f.k === 'wave') {   // 水往兩邊退
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const d = 4 + t * 26 - i * 4; if (d < 2) continue; for (let y = -8; y <= 8; y++) { const x = Math.round(cx + s * (d + 3 - y * y / 18)); R(g, i ? '#5aa8e8' : '#f0fbff', x, cy + y, 2, 1); } }
  } else if (f.k === 'cog') {   // 齒輪轉半圈
    const q = ((t * 8) | 0) % 2, c = cdSpr('ycg' + q, 23, 23, (h) => { for (let y = 0; y < 23; y++) for (let x = 0; x < 23; x++) { const r = Math.hypot(x - 11, y - 11), a = Math.atan2(y - 11, x - 11) + q * .39, R0 = Math.cos(a * 8) > 0 ? 10.4 : 7.6; if (r <= R0 && r > 3.2) R(h, r > R0 - 1.2 || r < 4.2 ? OUT : x + y < 22 ? '#ffd878' : '#c8883a', x, y, 1, 1); } });
    g.globalAlpha = t < .7 ? .95 : (1 - t) * 3; g.drawImage(c, cx - 11, cy - 15); g.globalAlpha = 1;
  }
}
{ const DS0 = drawSparks; drawSparks = function (now, dn) {
  DS0(now, dn); for (let i = YCM_FXL.length - 1; i >= 0; i--) { const f = YCM_FXL[i], t = (now - f.t0) / 900; if (t >= 1) YCM_FXL.splice(i, 1); else if (t >= 0) ycmDrawFx(vg, f, t); }
}; }
// 身上撐著的效果：霧隱飄著兩團霧、火行腳邊幾點火
{ const DE0 = drawEnt; drawEnt = function (e, p, now) {
  DE0(e, p, now); if (e !== P || !P.yc) return; const sx = Math.round(p[0] * 16 - camx), sy = Math.round(p[1] * 16 - camy);
  if (ycmOn('mist') || ycmOn('eva')) for (let i = 0; i < 2; i++) { const a = now / 1100 + i * 3.14, q = xePuff('ycm' + i, 30, 16, 3, 9210 + i); vg.globalAlpha = .7; vg.drawImage(q, sx - 7 + Math.round(Math.cos(a) * 7), sy + 1 + Math.round(Math.sin(a) * 3)); vg.globalAlpha = 1; }
  if (ycmOn('fire')) for (let i = 0; i < 4; i++) { const a = now / 420 + i * 1.57; R(vg, i & 1 ? '#ff9a3a' : '#ffe27a', sx + 8 + Math.round(Math.cos(a) * 9), sy + 11 + Math.round(Math.sin(a) * 4), 2, 2); }
}; }
