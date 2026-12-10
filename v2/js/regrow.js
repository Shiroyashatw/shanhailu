'use strict';
/* V2-UB 採過的看得出「會再長」：只把現有的再生規則（gather.js 天亮換日、game.js S.plants、sites.js 每期上限）讀出來顯示，不改規則。
 *   regrowAt(k)：這一格採過的東西什麼時候長回來（S.t 的分鐘）；0＝沒採過、null＝說不準（看天候、機率、紅霧才長的）。
 *   regrowWord(at)：「明天天亮再長」「約 3 天後再長」；說不準寫「過些日子再來」。滑鼠說明（hint.js）、小點（sites.js）用。
 *   regrowSoon(k)：快長回來了（剩 8 小時內）→ nodeVar 換成冒新芽的圖。
 * 圖：採過的草藥留根留梗、留幾片葉；快長回來的冒新芽（菇類冒小菇頭）；礦的殘脈在 art_ore.js（v4、v5）。 */
const REGROW_SOON = 480;   // 剩幾分鐘算快長回來
const REGROW_LEAF = () => new Set([O.GN_ZX, O.GN_QX, O.GN_DU, O.GN_MINT, O.GN_CAI, O.GN_GINGER, O.GN_CHE, O.GN_MAFEI, O.GN_YEVINE, O.GN_WUYIN, O.GN_SNOWHERB]);
const REGROW_FUNGI = () => new Set([O.GN_MUSH, O.GN_SHUANG, O.GN_GURONG]);

function regrowAt(k) {
  const N = NODE_AT[k];
  if (N) {
    if (!nodePicked(k)) return 0;
    const d = GN[N.o], w = d.when || {};
    return d.mist || w.chance !== undefined || w.after || w.wx || w.rainYesterday ? null : (gday() + 1) * 1440 + 360;   // 天亮換日（gather.js gday）
  }
  return S.plants[k] > S.t ? S.plants[k] : 0;   // 野莓、藥圃（game.js harvestAt）
}
function regrowWord(at) {
  if (!at) return '過些日子再來';
  const dd = Math.floor(at / 1440) - Math.floor(S.t / 1440), dawn = at % 1440 === 360;
  return dd <= 0 ? (dawn ? '天亮就再長' : '今天晚些再長') : dd === 1 ? (dawn ? '明天天亮再長' : '明天再長') : `約 ${dd} 天後再長`;
}
const regrowSoon = (k) => { const at = regrowAt(k); return !!at && at - S.t <= REGROW_SOON; };

// 快長回來的採集點換圖：礦 v4（赤岩上）、v5（地上）；草藥、菇 v2
{ const NV0 = nodeVar; nodeVar = function (k) {
  const v = NV0(k), N = NODE_AT[k]; if (!nodePicked(k) || !regrowSoon(k)) return v;
  if (ORE_KEY()[N.o]) return N.cliff ? 4 : 5;
  return (REGROW_LEAF().has(N.o) || REGROW_FUNGI().has(N.o)) && OBJSPR[N.o].v.length > 2 ? 2 : v;
}; }
// 小點（sites.js）：最後一天換冒芽、冒礦的圖（+16）
{ const KS0 = ksSync; ksSync = function () {
  KS0(); const B = S && OB && outdoors() && ksHere(); if (!B) return;
  for (const [x, y, i] of B.picks) if (!ksLeft(i) && ksNextAt(i) - S.t <= (KS_PICKS[i].pts.some(pt => pt[3]) ? 1440 : REGROW_SOON)) OVAR[K(x, y)] = KS_PICKS[i].v + 16;
}; }

/* ---------- 圖：採過的留葉、快長回來的冒芽 ---------- */
function regrowSprites() {
  const LEAF = SEASON === 2 ? ['#5a6a2a', '#8a9a3a'] : SEASON === 3 ? ['#4a5a44', '#6e7e66'] : ['#2e6a2c', '#4f9a3e'];
  const leaves = (g, b) => { for (const [x, y] of [[2, 11], [6, 12], [10, 11], [12, 12]]) { R(g, LEAF[0], x, b + y, 2, 1); R(g, LEAF[0], x + 1, b + y - 1, 1, 1); R(g, LEAF[1], x, b + y - 1, 1, 1); } };   // 根邊貼地的幾片老葉
  const sprouts = (g, b) => { for (const x of [6, 9]) { R(g, '#3e8a34', x, b + 8, 1, 4); R(g, '#7cd05a', x - 1, b + 8, 1, 1); R(g, '#a8ec78', x + 1, b + 7, 1, 1); R(g, '#c8f6a0', x, b + 7, 1, 1); } };   // 冒新芽
  const caps = (g, b) => { for (const [x, y] of [[5, 10], [10, 11]]) { R(g, '#6a5a44', x - 1, b + y, 4, 1); R(g, '#d2c4a6', x, b + y - 1, 2, 1); R(g, '#ece2cc', x, b + y - 1, 1, 1); R(g, '#ece2cc', x + 1, b + y + 1, 1, 1); } };   // 冒小菇頭
  const leafy = REGROW_LEAF(), fungi = REGROW_FUNGI();
  for (const id of [...leafy, ...fungi]) {
    const s = OBJSPR[id]; if (!s || s.v.length !== 2) continue;
    const near = s.v[1].map((c) => {
      const b = c.height - 16, g = c.getContext('2d'); if (leafy.has(id)) leaves(g, b);
      const [c2, g2] = mkc(c.width, c.height); g2.drawImage(c, 0, 0); (leafy.has(id) ? sprouts : caps)(g2, b); return c2;
    });
    s.v.push(near);
  }
}
{ const W0 = buildWildSprites; buildWildSprites = function () { W0(); regrowSprites(); }; }
