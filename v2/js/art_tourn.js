'use strict';
/* V2-HB 大會的畫：報名榜（0 鍛劍、1 比武）、三角彩旗（四色，會飄）、長案（0 左端、1 中段、2 右端）、白灰圈（變體＝這一格對圈心的位移，照真的圓畫）、擺攤的草蓆；
 * 畫面特效：長案上擺的參賽兵器（評審拿起來的那把舉在他手上）。畫法照 art.js（俯視、16×16、左上受光）。 */
function buildTournSprites() {
  const shadow = (g, x, y, w) => { R(g, 'rgba(20,16,30,.2)', x + 1, y, w - 2, 1); R(g, 'rgba(20,16,30,.26)', x, y + 1, w, 1); };
  const wood = ['#4a3322', '#6e4a33', '#8a6145', '#a87a54'], red = ['#5a2418', '#8f2a26', '#b8392f', '#d9584a'], paper = ['#c8b898', '#e6dcc0', '#f4ecd6'];
  // 報名榜：兩根木柱撐一塊木板，貼紅紙告示與名單；頂上一條小簷。0 鍛劍（紙上一個鐵砧）、1 比武（兩把交叉的刀）
  defObj(O.TBOARD, 16, 26, 2, 1, (g, v) => {
    shadow(g, 1, 24, 14);
    for (const x of [2, 12]) { R(g, OUT, x - 1, 8, 4, 17); R(g, wood[1], x, 9, 2, 15); R(g, wood[2], x, 9, 1, 15); }
    R(g, OUT, 0, 2, 16, 15); R(g, wood[2], 1, 3, 14, 13); R(g, wood[3], 1, 3, 14, 1); R(g, wood[0], 1, 15, 14, 1);
    R(g, OUT, 0, 0, 16, 3); R(g, red[1], 1, 1, 14, 1); R(g, red[2], 1, 0, 14, 1);
    R(g, red[2], 2, 5, 6, 9); R(g, red[3], 2, 5, 6, 1); R(g, '#e8c870', 4, 6, 2, 1);
    if (v === 0) { R(g, '#2a2830', 3, 9, 4, 2); R(g, '#4a4854', 4, 11, 2, 2); } else { for (let i = 0; i < 4; i++) { R(g, '#dfe6ee', 3 + i, 8 + i, 1, 1); R(g, '#dfe6ee', 6 - i, 8 + i, 1, 1); } }
    R(g, paper[1], 9, 5, 5, 9); R(g, paper[2], 9, 5, 5, 1); for (let y = 7; y < 14; y += 2) R(g, '#5a4a3a', 10, y, 3, 1);
  });
  // 彩旗：竹竿頂一面三角旗，四色輪著插，兩格會飄
  const FC = [[red[2], red[3]], ['#d9b45a', '#f0d080'], ['#3a6a8a', '#5a8aaa'], ['#4a7a4a', '#6a9a5a']];
  defObj(O.TFLAG, 16, 32, 4, 2, (g, v, f) => {
    shadow(g, 5, 29, 6); R(g, OUT, 6, 2, 3, 29); R(g, '#8a7448', 7, 3, 1, 27); R(g, '#c8b070', 7, 3, 1, 3); R(g, wood[0], 5, 29, 5, 2);
    const [c0, c1] = FC[v];
    for (let i = 0; i < 7; i++) { const h = 7 - i, y = 4 + (f && i > 2 ? 1 : 0) + (i >> 1) * 0; R(g, OUT, 8 + i, y - 1, 1, h + 2); R(g, i < 2 ? c1 : c0, 8 + i, y, 1, h); }
    R(g, '#f6e8c0', 10, 6, 2, 1);
  });
  // 長案：鋪紅布的長桌，布垂到地；兩端多一截桌腳
  defObj(O.TTABLE, 16, 18, 3, 1, (g, v) => {
    shadow(g, 0, 16, 16);
    R(g, OUT, 0, 4, 16, 12); R(g, wood[2], 0, 5, 16, 3); R(g, wood[3], 0, 5, 16, 1);
    R(g, red[1], 0, 8, 16, 7); R(g, red[2], 0, 8, 16, 1); R(g, '#d9b45a', 0, 9, 16, 1);
    for (let x = 1; x < 16; x += 4) R(g, red[0], x, 11, 1, 4);
    if (v === 0) { R(g, OUT, 0, 4, 1, 12); R(g, wood[1], 1, 13, 2, 3); }
    if (v === 2) { R(g, OUT, 15, 4, 1, 12); R(g, wood[1], 13, 13, 2, 3); }
  });
  // 白灰圈：v＝(dx＋4)×9＋(dy＋4)，畫離圈心 3 格那條線經過這一格的部分（點狀的白灰）
  defObj(O.TRING, 16, 16, 81, 1, (g, v) => {
    const dx = Math.floor(v / 9) - 4, dy = v % 9 - 4;
    for (let py = 0; py < 16; py++) for (let px = 0; px < 16; px++) {
      const X = dx * 16 + px - 7.5, Y = dy * 16 + py - 7.5, d = Math.hypot(X, Y) - 48;
      if (Math.abs(d) < 1.5 && (px * 7 + py * 3) % 7) R(g, Math.abs(d) < .8 ? '#f4efe2' : 'rgba(239,233,220,.6)', px, py, 1, 1);
    }
  });
  // 擺攤的草蓆：一張草蓆，上面幾個藥瓶
  defObj(O.TMAT, 16, 14, 1, 1, (g) => {
    shadow(g, 1, 12, 14); R(g, OUT, 1, 4, 14, 9); R(g, '#b8a060', 2, 5, 12, 7); for (let x = 3; x < 14; x += 2) R(g, '#9a8448', x, 5, 1, 7);
    for (const [x, c] of [[4, '#c94a3a'], [8, '#4a8a5a'], [11, '#c94a3a']]) { R(g, OUT, x - 1, 1, 4, 7); R(g, c, x, 2, 2, 5); R(g, '#e6dfcf', x, 1, 2, 1); }
  });
  if (SEASON === 3) for (const id of [O.TBOARD, O.TFLAG, O.TTABLE]) for (const fs of OBJSPR[id].v) for (const c of fs) snowCap(c, id);
}
{ const br0 = buildRoadSprites; buildRoadSprites = function () { br0(); buildTournSprites(); }; }

// 長案上的兵器：每格兩把，橫著放；評審正在看的那把舉在他頭上
function tournFx(now, x0, y0, x1, y1, na, post) {
  if (post || typeof tnForgeScene !== 'function') return;
  const fs = tnForgeScene(), xs = TN.table.map(t => t[0]), ty = TN.table[0][1];
  if (!fs || !fs.c.fr || mapId() !== TN.fmap || Math.max(...xs) < x0 || Math.min(...xs) > x1 || ty < y0 - 1 || ty > y1 + 1) return;
  const jd = S.ents.find(e => e.def === 'tn_judge' && !e.dead);
  fs.c.fr.forEach((r, k) => {
    const [tx, ty, half] = tnTableSlot(k), held = k === fs.i && !fs.c.rev && jd, im = itemIcon(r.it.id);
    if (held) { const p = rpos(jd, now), bob = ((now / 300) | 0) % 2; vg.drawImage(im, Math.round(p[0] * 16 - camx) + 2, Math.round(p[1] * 16 - camy) - 14 - bob, 12, 12); return; }
    const sx = tx * 16 - camx + half * 8, sy = ty * 16 - camy - 1;
    vg.save(); vg.translate(sx + 4, sy + 6); vg.rotate(-Math.PI / 4); vg.drawImage(im, -5, -5, 10, 10); vg.restore();
    if (fs.c.rev && k === fs.c.rank[0]) { R(vg, '#f2b441', sx + 1, sy - 3, 6, 1); R(vg, '#f2b441', sx + 3, sy - 5, 2, 2); }   // 魁首那把上面一個小金記
  });
}
{ const F0 = MAPS.wild.fx; MAPS.wild.fx = function (now, x0, y0, x1, y1, na, post) { if (F0) F0(now, x0, y0, x1, y1, na, post); tournFx(now, x0, y0, x1, y1, na, post); }; }
// 圍觀的人叫好時舉手：跟鬥坑一樣讀 e._ch（render.js 已處理就不用再畫）
// 陪練：營裡的兵與你對打，木屑（借 art_mil.js 的 milChips）
function tournSparFx(now, post) {
  if (!post && typeof TN_SPAR !== 'undefined' && TN_SPAR && ACT && ACT.label === '陪練' && now - (P._dr || 0) > 360) { P._dr = now; UI.bump(P, Math.sign(TN_SPAR.x - P.x), Math.sign(TN_SPAR.y - P.y)); UI.bump(TN_SPAR, Math.sign(P.x - TN_SPAR.x), Math.sign(P.y - TN_SPAR.y)); if (Math.random() < .5) UI.float(TN_SPAR.x, TN_SPAR.y, '鏘', '#dfe6ee'); }
}
{ const F0 = MAPS.guandao.fx; MAPS.guandao.fx = function (now, x0, y0, x1, y1, na, post) { F0(now, x0, y0, x1, y1, na, post); tournSparFx(now, post); }; }
// 山會、天下會在鎮西：長案與陪練都在同一張圖（map_zhenxi.js 載入後才接得上，見那邊的末段）
