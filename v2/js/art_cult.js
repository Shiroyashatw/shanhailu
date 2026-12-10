'use strict';
/* V2-GD 拜裂教的畫：被砸爛的供桌（物件 500）、火印的小圖示、信徒的樣子；洞口的特效（供桌上的祭品、炭盆竄高的火、跪著受印受賜福的人、
 * 砸壇那夜的火把），紅霧潮裡沒有賜福的人看出去的一圈暗紅。畫法照 art.js（俯視、16×16、左上受光、外框 OUT）。規則在 evil_cult.js。 */
Object.assign(O, { CULT_WRECK: 500 });
ODEF[O.CULT_WRECK] = { n: '砸爛的供桌', b: true, s: false, l: 0, t: '' };
// 火印：一圈燒焦的皮，中間一道裂（物品格、狀態牌、面板用）
const CULT_BRAND_ICON = [['..oooo..', '.orrrro.', 'orr.yrro', 'or.yy.ro', 'orr.yrro', 'or.y..ro', '.orrrro.', '..oooo..'], { o: '#5a1a14', r: '#b8402a', y: '#ffb050' }];
{ const [c, g] = mkc(8, 8); PX(g, CULT_BRAND_ICON[0], CULT_BRAND_ICON[1], 0, 0); ICOURL.set('cult_brand', c.toDataURL()); }
// 信徒、追手、砸壇的人
const CULT_LOOK = {
  pil: [{ head: 'hood', hair: '#3a3028', skin: 1, body: 'robe', cloth: '#5a5048', trim: '#7a1a22' }, { head: 'hood', hair: '#2a2228', skin: 2, body: 'robe', cloth: '#4a4a52', trim: '#7a1a22' }, { head: 'short', hair: '#4a3a2a', skin: 3, body: 'robe', cloth: '#5a4a3a', trim: '#7a1a22' }]
};

function buildCultSprites() {
  // 砸爛的供桌：桌面斷成兩截斜在地上、香爐翻倒、灰撒了一地、碗碎了
  defObj(O.CULT_WRECK, 16, 20, 1, 1, (g) => {
    R(g, 'rgba(20,16,30,.24)', 0, 17, 16, 2);
    R(g, 'rgba(150,150,150,.55)', 5, 13, 7, 3); R(g, 'rgba(120,120,120,.5)', 7, 15, 6, 2);   // 撒出來的香灰
    R(g, OUT, 0, 10, 8, 4); R(g, '#a8844e', 1, 11, 6, 1); R(g, '#8a6a3e', 1, 12, 6, 1); R(g, '#e8d8b0', 7, 11, 1, 2);   // 左半截
    R(g, OUT, 9, 12, 7, 4); R(g, '#a8844e', 10, 13, 5, 1); R(g, '#8a6a3e', 10, 14, 5, 1); R(g, '#e8d8b0', 9, 13, 1, 2);   // 右半截
    R(g, OUT, 1, 14, 2, 5); R(g, '#9a7444', 1, 15, 1, 3); R(g, OUT, 13, 8, 2, 5); R(g, '#9a7444', 13, 9, 1, 3);   // 斷了的桌腳
    R(g, OUT, 4, 4, 6, 4); R(g, '#6a6a72', 5, 5, 4, 2); R(g, '#8a8a92', 5, 5, 4, 1); R(g, '#3a3a40', 9, 5, 1, 2);   // 翻倒的香爐
    R(g, '#d8d0bc', 11, 6, 2, 1); R(g, '#d8d0bc', 13, 5, 1, 1); R(g, '#d8d0bc', 2, 8, 1, 1);   // 碗的碎片
  });
}
{ const BT0 = buildTownSprites; buildTownSprites = function () { BT0(); buildCultSprites(); }; }

/* ---------- 洞口的特效（腐骨沼 fx 的兩趟：光影前畫祭品、光影後畫火光） ---------- */
let CULT_FLARE = 0;   // 炭盆竄高的那一刻（performance.now）
const CULT_KNEEL = ['受火印', '受賜福'];
const cultKneeling = () => !!(ACT && CULT_KNEEL.includes(ACT.label));
function cultFx(now, pass) {
  if (CUR_MAP !== 'fuzhao' || !S || !S.cult) return;
  const c = S.cult, [tx, ty] = JK_YARD.table, X = tx * 16 - camx, Y = ty * 16 - camy;
  if (!pass) {
    if (c.ofl && c.ofl.until > S.t && OB[K(tx, ty)] === O.JK_TABLE) {   // 擺上去的祭品：桌面右邊
      if (c.ofl.id === 'gold') for (const [dx, dy] of [[9, 3], [12, 3], [10, 1]]) { R(vg, OUT, X + dx - 1, Y + dy - 1, 4, 3); R(vg, '#d8dce4', X + dx, Y + dy, 2, 1); R(vg, '#9aa0b0', X + dx, Y + dy + 1, 2, 1); }
      else vg.drawImage(itemIcon(c.ofl.id), X + 8, Y - 2);
    }
    return;
  }
  const fl = cultKneeling() ? .7 + Math.sin(now / 90) * .3 : clamp(1 - (now - CULT_FLARE) / 2600, 0, 1);
  if (fl > 0) for (const [bx, by] of JK_YARD.braz) {   // 炭盆竄高：一柱火、火星往上飛、一團光
    const cx = bx * 16 + 8 - camx, cy = by * 16 - 4 - camy, h = 8 + fl * 18;
    vg.globalCompositeOperation = 'lighter';
    const gr = vg.createRadialGradient(cx, cy - h / 2, 0, cx, cy - h / 2, 30 + fl * 20); gr.addColorStop(0, `rgba(255,120,50,${.35 * fl})`); gr.addColorStop(1, 'rgba(255,120,50,0)');
    vg.fillStyle = gr; vg.fillRect(cx - 50, cy - h / 2 - 50, 100, 100); vg.globalCompositeOperation = 'source-over';
    for (let j = 0; j < h; j++) { const w = Math.max(1, Math.round((1 - j / h) * 6 + Math.sin(now / 70 + j + bx) * 1.2)), sway = Math.round(Math.sin(now / 160 + j / 3 + bx) * 1.5 * j / h);
      R(vg, j < h * .35 ? '#fff1b0' : j < h * .7 ? '#f6b23c' : '#e8672e', cx - (w >> 1) + sway, cy - j, w, 1); }
    for (let i = 0; i < 4; i++) { const t = ((now / 700 + i * .27 + bx) % 1); R(vg, i % 2 ? '#ffd070' : '#ff7a3a', cx - 4 + ((h2(i, bx, 501) * 9) | 0), cy - h - t * 18, 1, 1); }
  }
  if (cultKneeling()) {   // 跪著的人身上一圈紅金的光
    const p = rpos(P, now), cx = p[0] * 16 + 8 - camx, cy = p[1] * 16 + 6 - camy, r = 26 + Math.sin(now / 200) * 3;
    const gr = vg.createRadialGradient(cx, cy, 0, cx, cy, r); gr.addColorStop(0, 'rgba(255,170,80,.35)'); gr.addColorStop(1, 'rgba(200,40,40,0)');
    vg.globalCompositeOperation = 'lighter'; vg.fillStyle = gr; vg.fillRect(cx - r, cy - r, r * 2, r * 2); vg.globalCompositeOperation = 'source-over';
  }
  for (const e of S.ents) {   // 砸壇的人手上的火把
    if (e.dead || e.mon !== 'cult_smash') continue;
    const p = rpos(e, now), cx = p[0] * 16 + 13 - camx, cy = p[1] * 16 - 2 - camy;
    R(vg, '#5a3a24', cx, cy, 1, 6); flame(vg, cx - 1, cy, ((now / 150) | 0) % 2, false);
    const gr = vg.createRadialGradient(cx, cy, 0, cx, cy, 34); gr.addColorStop(0, 'rgba(255,150,60,.3)'); gr.addColorStop(1, 'rgba(255,150,60,0)');
    vg.globalCompositeOperation = 'lighter'; vg.fillStyle = gr; vg.fillRect(cx - 34, cy - 34, 68, 68); vg.globalCompositeOperation = 'source-over';
  }
}
{ const FX0 = MAPS.fuzhao.fx; MAPS.fuzhao.fx = function (now, x0, y0, x1, y1, na, pass) { FX0(now, x0, y0, x1, y1, na, pass); cultFx(now, pass); }; }
// 跪著（受火印、受賜福）：只畫上半身、衣襬攤在地上
{ const DE0 = drawEnt; drawEnt = function (e, p, now) {
  if (e !== P || !cultKneeling()) return DE0(e, p, now);
  const sx = Math.round(p[0] * 16 - camx), sy = Math.round(p[1] * 16 - camy), spr = charSprite(plook()), bow = ((now / 900) | 0) % 2;
  R(vg, 'rgba(20,16,30,.3)', sx + 1, sy + 13, 14, 2);
  vg.drawImage(spr, 0, 0, 16, 11, sx, sy + 2 + bow, 16, 11); const tp = charTop(plook()); if (tp) vg.drawImage(tp, sx, sy + 2 + bow - tp.h);   // 高過一格的（art_char.js）
  R(vg, OUT, sx + 1, sy + 12, 14, 2); R(vg, plook().cloth || '#5a5048', sx + 2, sy + 12, 12, 1);
}; }

/* ---------- 紅霧潮來襲時在枯骨獸徑：沒賜福的人看出去一圈暗紅（只看得清身邊幾格）；有賜福的人身邊一圈淡金 ---------- */
{ const MF0 = mistFx; mistFx = function (now, hh, na) {
  MF0(now, hh, na);
  if (mistPhase() !== 'strike' || !inMistZone()) return;
  const p = rpos(P, now), cx = p[0] * 16 + 8 - camx, cy = p[1] * 16 + 8 - camy;
  if (cultBlessed()) {
    const r = 30 + Math.sin(now / 400) * 3, gr = vg.createRadialGradient(cx, cy, r * .6, cx, cy, r);
    gr.addColorStop(0, 'rgba(255,200,110,0)'); gr.addColorStop(.7, 'rgba(255,200,110,.18)'); gr.addColorStop(1, 'rgba(255,200,110,0)');
    vg.fillStyle = gr; vg.fillRect(cx - r, cy - r, r * 2, r * 2); return;
  }
  const R0 = CULT.VEIL * 16, gr = vg.createRadialGradient(cx, cy, R0 * .45, cx, cy, R0 * 1.25);
  gr.addColorStop(0, 'rgba(60,6,16,0)'); gr.addColorStop(1, 'rgba(60,6,16,.82)');
  vg.fillStyle = gr; vg.fillRect(0, 0, VW, VH);
}; }
