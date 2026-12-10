'use strict';
/* V2-ED 行會的活的畫：留陷的夾子（空的、夾到獵物）、病人（坐在長凳、躺在草蓆、站起來作揖、臉色更差）、頭上的症狀圖示、
 * 追獵的腳印、探到礦脈的閃光、硝皮時缸裡翻動的皮子、格子上的匠印。畫法照 art.js（俯視、16×16、左上受光）。規則在 guild_work.js、guild_heal.js。 */
Object.assign(O, { WK_SNARE: 330 });
ODEF[O.WK_SNARE] = { n: '留下的陷阱', b: true, s: false, l: 0, t: '' };

document.head.insertAdjacentHTML('beforeend', `<style>
.gc .wks { position: absolute; left: 2px; bottom: 2px; width: 9px; height: 9px; background: #b8322a; box-shadow: 0 0 0 1px #000, inset 0 0 0 1px #e86a50; pointer-events: none; }
.gc .wks::after { content: ''; position: absolute; left: 3px; top: 2px; width: 3px; height: 5px; background: #f6dcc0; }
.wksw { color: #f08a6a; }
</style>`);

/* ---------- 留陷的夾子：v0 剛布下（張開、插樁、拴鍊），v1 夾到了（一隻灰兔掛在夾子上） ---------- */
function buildWorkSprites() {
  defObj(O.WK_SNARE, 16, 14, 2, 1, (g, v) => {
    const M = '#8e92a3', H = '#c3c7d4', D = '#5c6070', W = '#6b4424';
    R(g, 'rgba(20,16,30,.25)', 1, 12, 14, 2);
    R(g, OUT, 12, 1, 3, 9); R(g, W, 13, 2, 1, 8); R(g, '#8f6034', 13, 2, 1, 2);   // 木樁
    R(g, D, 11, 7, 1, 1); R(g, D, 10, 8, 1, 1); R(g, D, 9, 9, 1, 1);               // 鍊子
    if (!v) {
      R(g, OUT, 1, 6, 10, 7); R(g, M, 2, 7, 8, 5); R(g, '#3b3442', 3, 8, 6, 3);
      for (const x of [3, 5, 7]) { R(g, H, x, 8, 1, 1); R(g, H, x + 1, 10, 1, 1); }
      R(g, '#a08a5a', 5, 9, 2, 1); R(g, H, 2, 7, 8, 1);
      R(g, '#5a7a3a', 0, 11, 2, 1); R(g, '#6a8a44', 9, 12, 2, 1);   // 蓋在上面的落葉
    } else {
      R(g, OUT, 2, 9, 9, 4); R(g, M, 3, 10, 7, 2); R(g, H, 3, 10, 7, 1);   // 合起的鐵顎
      // 灰兔：側躺，耳朵、白肚
      R(g, OUT, 1, 4, 10, 7); R(g, '#8a7a66', 2, 5, 8, 5); R(g, '#a8987e', 2, 5, 8, 1); R(g, '#e8e0d0', 4, 8, 4, 2);
      R(g, OUT, 0, 3, 3, 3); R(g, '#8a7a66', 1, 4, 1, 1); R(g, '#c8a8a0', 0, 2, 1, 2); R(g, OUT, 3, 5, 1, 1);
      R(g, '#f4f0e6', 9, 6, 2, 2); R(g, '#7a2a24', 6, 10, 2, 1);
    }
  });
}
{ const BR0 = buildRoadSprites; buildRoadSprites = function () { BR0(); buildWorkSprites(); }; }

/* ---------- 症狀圖示（5×5，放在米色的小框裡） ---------- */
const WK_SYMG = {
  wound: [['..#..', '.###.', '#####', '#####', '.###.'], '#d8342a'],
  poison: [['.###.', '#.#.#', '#####', '.###.', '.#.#.'], '#5aa83a'],
  fenghan: [['#.#.#', '.###.', '##.##', '.###.', '#.#.#'], '#3a8ad0'],
  fuji: [['.###.', '#...#', '#.##.', '#.#..', '.##..'], '#a8642a'],
  zhang: [['.##..', '####.', '.####', '..##.', '.#.#.'], '#6a7a2a'],
  nong: [['.###.', '##.##', '#.#.#', '##.##', '.###.'], '#c8961a'],
  re: [['..#..', '.##..', '.###.', '#####', '.###.'], '#e0601a'],
  hide: [['.###.', '#...#', '..##.', '.....', '..#..'], '#6a6470']
};
function wkSymBox(x, y, key) {
  const [rows, col] = WK_SYMG[key] || WK_SYMG.hide;
  R(vg, '#0d141a', x - 1, y - 1, 9, 9); R(vg, '#efe6cf', x, y, 7, 7);
  rows.forEach((r, j) => { for (let i = 0; i < 5; i++) if (r[i] === '#') R(vg, col, x + 1 + i, y + 1 + j, 1, 1); });
}

/* ---------- 病人：坐在長凳、躺在草蓆、站起來作揖、臉色更差 ---------- */
const WK_PALE = new WeakMap();
function wkPale(spr) {   // 臉色更差：整個人蒙一層灰綠
  let c = WK_PALE.get(spr); if (c) return c;
  const [cv, g] = mkc(16, 16); g.drawImage(spr, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(86,130,70,.6)'; g.fillRect(0, 0, 16, 16);
  cv.legs = spr.legs; WK_PALE.set(spr, cv); return cv;
}
// e.pose：'sit' 長凳、'lie' 草蓆；e.wkA：{ k: 'bow'|'worse', t0 }；syms：頭上要畫的症狀（已經看過診才有）
function wkDrawPat(e, p, now, syms) {
  const sx = Math.round(p[0] * 16 - camx), sy = Math.round(p[1] * 16 - camy), A = e.wkA;
  const lk = chNoHand(eLook(e));   // 坐著、躺著、作揖時手上不拿東西（SPEC-V2-LOOK 3.3）
  let spr = charSprite(lk); if (A && A.k === 'worse') spr = wkPale(spr);
  let top = sy - 6;
  if (A && A.k === 'worse') {   // 臉色發青、冒冷汗，起身一步一晃往門口走，越走越淡
    const t = Math.min(1, Math.max(0, (now - A.t0) / 2600)), wob = ((now / 200) | 0) % 2, dy = sy - 3 + Math.round(t * 18);
    vg.globalAlpha = t < .7 ? 1 : 1 - (t - .7) / .3;
    R(vg, 'rgba(20,16,30,.28)', sx + 3, dy + 16, 10, 2); vg.drawImage(spr, sx + wob, dy);
    for (const [x, y] of [[3, 2], [13, 0], [12, 5]]) { R(vg, '#9ad0f0', sx + x, dy + y - (((now / 300) | 0) + x) % 3, 1, 2); }
    R(vg, '#5a8a4a', sx + 5, dy - 5, 6, 1); R(vg, '#5a8a4a', sx + 4, dy - 4, 1, 1); R(vg, '#5a8a4a', sx + 11, dy - 6, 1, 1);   // 頭上一道發暈的線
    vg.globalAlpha = 1; return;
  }
  if (A && A.k === 'bow') {   // 站起來作揖：頭一點一點，雙手抱拳在胸前
    const b = ((now - A.t0) / 380 | 0) % 2, dy = sy - 3;
    R(vg, 'rgba(20,16,30,.28)', sx + 3, sy + 13, 10, 2);
    vg.drawImage(spr, 0, 9, 16, 7, sx, dy + 9, 16, 7); vg.drawImage(spr, 0, 0, 16, 9, sx, dy + b * 2, 16, 9);
    R(vg, OUT, sx + 5, dy + 10, 6, 4); R(vg, SKIN[eLook(e).skin || 0], sx + 6, dy + 11, 4, 2);
    top = dy - 4;
  } else if (e.pose === 'lie') {   // 草蓆上躺著
    R(vg, 'rgba(20,16,30,.25)', sx, sy + 13, 16, 2); R(vg, '#6a5a30', sx, sy + 2, 16, 12); R(vg, '#b8a060', sx + 1, sy + 3, 14, 10);
    for (let y = 4; y < 13; y += 2) R(vg, '#9a8448', sx + 1, sy + y, 14, 1);
    vg.save(); vg.translate(sx + 8, sy + 7); vg.rotate(-Math.PI / 2); vg.drawImage(spr, -8, -8); vg.restore();
    top = sy - 4;
  } else {   // 坐在長凳上：下半身收在凳子後面，一隻手按著痛處
    const W = '#84582f';
    R(vg, 'rgba(20,16,30,.25)', sx, sy + 13, 16, 2);
    R(vg, OUT, sx, sy + 9, 16, 4); R(vg, '#a87446', sx + 1, sy + 10, 14, 2); R(vg, '#c18d5e', sx + 1, sy + 10, 14, 1);   // 凳面
    vg.drawImage(spr, 0, 0, 16, 12, sx, sy - 2, 16, 12);
    const tp = charTop(lk); if (tp) vg.drawImage(tp, sx, sy - 2 - tp.h);   // 斗笠、髮髻這些高過一格的
    R(vg, OUT, sx, sy + 12, 16, 1); R(vg, '#a87446', sx + 1, sy + 12, 14, 1); R(vg, W, sx + 1, sy + 13, 2, 2); R(vg, W, sx + 13, sy + 13, 2, 2);   // 凳子前緣、凳腳
    const look = eLook(e), s0 = syms && syms[0];
    if (s0 === 'wound' || s0 === 'nong') { R(vg, OUT, sx + 9, sy + 7, 4, 3); R(vg, SKIN[look.skin || 0], sx + 10, sy + 8, 2, 1); R(vg, '#e8e0d0', sx + 3, sy + 7, 3, 2); }   // 捂著手臂，另一邊纏著布
    if (s0 === 'fenghan' || s0 === 'zhang') { const t = (now / 900 + e.x) % 1; if (t < .5) { R(vg, 'rgba(240,240,236,.8)', sx + 11 + (t * 6 | 0), sy + 3 - (t * 4 | 0), 2, 1); } }   // 咳
    if (s0 === 're') R(vg, '#e0503a', sx + 4, sy + 4, 8, 1);   // 燒得臉紅
  }
  if (syms && syms.length && !A) syms.forEach((s, i) => wkSymBox(sx + 8 - syms.length * 5 + i * 10 + 1, top - 8 - ((now / 500 | 0) % 2), s));
}

/* ---------- 追獵的腳印：一串斷斷續續的爪印（光影前畫，夜裡跟著暗） ---------- */
function wkPrints(now, x0, y0, x1, y1, pts) {
  pts.forEach(([x, y], i) => {
    if (i % 3 === 2 || x < x0 || x > x1 || y < y0 || y > y1) return;
    const sx = x * 16 - camx, sy = y * 16 - camy, side = i % 2 ? 4 : -2, nx = pts[i + 1] || pts[i - 1] || [x, y], dx = Math.sign(nx[0] - x), dy = Math.sign(nx[1] - y);
    const cx = sx + 7 + (dy ? side : 0), cy = sy + 7 + (dx ? side : 0), c = 'rgba(40,24,16,.9)';
    R(vg, c, cx - 1, cy, 3, 3); R(vg, c, cx - 2 + dx * 3, cy - 2 + dy * 3, 1, 1); R(vg, c, cx + dx * 3, cy - 2 + dy * 4, 1, 1); R(vg, c, cx + 2 + dx * 3, cy - 2 + dy * 3, 1, 1);
  });
  const e = pts.length && pts[pts.length - 1];   // 盡頭一圈淡淡的記號
  if (e && ((now / 400) | 0) % 2) { const sx = e[0] * 16 - camx, sy = e[1] * 16 - camy; vg.strokeStyle = 'rgba(242,180,65,.55)'; vg.strokeRect(sx + .5, sy + .5, 15, 15); }
}

/* ---------- 探到礦脈：岩壁上一圈金光往外散（光影後畫） ---------- */
const WK_BURST = [];   // { x, y, t0 }
function wkBursts(now) {
  for (let i = WK_BURST.length - 1; i >= 0; i--) {
    const b = WK_BURST[i], t = (now - b.t0) / 2000; if (t > 1) { WK_BURST.splice(i, 1); continue; }
    const cx = b.x * 16 + 8 - camx, cy = b.y * 16 + 6 - camy;
    if (t < .35) { vg.globalAlpha = (.35 - t) / .35 * .85; R(vg, '#fff6c8', cx - 8, cy - 6, 16, 16); vg.globalAlpha = 1; }   // 岩壁先亮一下
    for (let k = 0; k < 8; k++) {
      const a = k * Math.PI / 4 + t, r0 = 4 + t * 16, r1 = r0 + 6 + (k % 2) * 4;
      vg.globalAlpha = 1 - t; vg.strokeStyle = k % 2 ? '#fff1b0' : '#f2b441'; vg.lineWidth = 1;
      vg.beginPath(); vg.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); vg.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); vg.stroke();
    }
    R(vg, '#fff6c8', cx - 1, cy - 1, 3, 3); vg.globalAlpha = 1;
  }
}

/* ---------- 硝皮：缸裡一張皮子翻上翻下、冒泡 ---------- */
function wkVat(now, x, y) {
  const sx = x * 16 - camx, sy = y * 16 - camy, f = ((now / 260) | 0) % 4, up = f === 1 || f === 2 ? 1 : 0;
  R(vg, '#3a2a1e', sx + 2, sy + 2, 12, 5); R(vg, '#6a4a30', sx + 3, sy + 3, 10, 3);   // 缸口的硝水
  R(vg, OUT, sx + 3 + f, sy + 2 - up, 8, 4); R(vg, '#c99562', sx + 4 + f, sy + 3 - up, 6, 2); R(vg, '#e8c08a', sx + 4 + f, sy + 3 - up, 6, 1);   // 皮子翻上來
  for (let k = 0; k < 3; k++) { const t = ((now / 500 + k * .37) % 1); R(vg, `rgba(230,220,190,${(1 - t).toFixed(2)})`, sx + 4 + k * 4, sy + 1 - Math.round(t * 8), 2, 2); }   // 冒泡、白氣
  R(vg, '#7a5a3a', sx + 12, sy - 4 + up, 1, 8); R(vg, '#a8885a', sx + 12, sy - 4 + up, 1, 2);   // 攪皮的木棍
}
