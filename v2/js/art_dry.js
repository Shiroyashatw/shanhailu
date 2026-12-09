'use strict';
/* V2-SG 風乾的畫：曬架（空的、掛 1–6 份；鮮的紅、乾的深褐、霉的發綠；下雨滴水）、溪口村獵戶的曬架、四樣乾貨與霉掉的肉魚的圖示、兩道菜的 8×8 圖示。
 * 畫法照 art.js（俯視、左上受光、外框 OUT）。規則在 dry.js。
 * 曬架 20×24（比格子寬、往上探）：兩根木樁、上下兩根橫桿，一根掛三份。變體＝(幾份, 乾幾份, 霉幾份) 的組合序號 × 2 ＋ 滴水，兩格動畫（水滴往下掉）。 */

// (n, d, m) → 序號：n 份裡 d 份乾、m 份霉（d + m ≤ n）
const DRY_VL = [], DRY_VI = {};
for (let n = 0; n <= 6; n++) for (let d = 0; d <= n; d++) for (let m = 0; d + m <= n; m++) { DRY_VI[n + ':' + d + ':' + m] = DRY_VL.length; DRY_VL.push([n, d, m]); }
// 一份的樣子：[亮, 中, 暗, 紋]
const DRY_LOOK = { f: ['#e8735e', '#c23b2c', '#8a2620', '#f2d6c2'], d: ['#9a5a38', '#6e3822', '#4a2416', '#b07a52'], m: ['#9ab860', '#66783e', '#3e4c28', '#c8e07a'] };
const DRY_SPOT = [[4, 5], [9, 5], [14, 5], [4, 14], [9, 14], [14, 14]];   // 六份掛在哪（x 左緣、y 頂）
function dryHangArt(g, x, y, k) {
  const c = DRY_LOOK[k], h = k === 'd' ? 5 : 6;   // 乾了縮一點
  R(g, '#d8c898', x + 1, y - 1, 1, 1);   // 掛繩
  R(g, OUT, x - 1, y, 5, h + 1); R(g, OUT, x, y + h + 1, 3, 1);
  R(g, c[1], x, y, 3, h); R(g, c[0], x, y, 1, h - 1); R(g, c[2], x + 2, y + 1, 1, h - 1); R(g, c[2], x, y + h - 1, 3, 1);
  R(g, c[3], x + 1, y + 2, 1, 1);
  if (k === 'm') { R(g, c[3], x, y + 4, 1, 1); R(g, '#e8f4c0', x + 2, y + 1, 1, 1); }   // 霉斑
}
function dryRackDraw(g, look, drip, f) {
  const W = ['#b08a58', '#8a6a40', '#5e4426'];
  R(g, 'rgba(20,16,30,.24)', 1, 22, 18, 2);
  for (const x of [1, 17]) { R(g, OUT, x - 1, 1, 4, 22); R(g, W[1], x, 2, 2, 20); R(g, W[0], x, 2, 1, 19); R(g, W[2], x, 21, 2, 1); }   // 兩根木樁
  for (const y of [3, 12]) { R(g, OUT, 0, y - 1, 20, 3); R(g, W[1], 1, y, 18, 1); R(g, W[0], 1, y, 18, 1); R(g, W[2], 3, y + 1, 14, 1); R(g, W[0], 1, y, 1, 1); }   // 橫桿
  R(g, W[1], 1, 12, 18, 1);
  look.forEach((k, i) => dryHangArt(g, ...DRY_SPOT[i], k));
  if (drip) {
    for (const y of [3, 12]) R(g, '#a8c8e0', 3, y, 14, 1);   // 桿子濕亮
    look.forEach((k, i) => { const [x, y] = DRY_SPOT[i], dy = (f + i) % 2 ? 2 : 0; R(g, 'rgba(70,110,160,.3)', x, y, 3, 6); R(g, '#cfe6f8', x, y + 1, 1, 2); R(g, '#9fc3e8', x + 1, y + 7 + dy, 1, 2); });   // 淋濕發暗、往下滴
  }
}
function buildDrySprites() {
  defObj(O.DRY_RACK, 20, 24, DRY_VL.length * 2, 2, (g, v, f) => {
    const [n, d, m] = DRY_VL[v >> 1], look = [];
    for (let i = 0; i < n; i++) look.push(i < d ? 'd' : i < n - m ? 'f' : 'm');
    dryRackDraw(g, look, v & 1, f);
  });
  defObj(O.DRY_SHOW, 20, 24, 1, 1, (g) => dryRackDraw(g, ['d', 'd', 'd', 'd', 'f', 'd'], 0, 0));
}
{ const BR0 = buildRoadSprites; buildRoadSprites = function () { BR0(); buildDrySprites(); }; }

/* ---------- 物品圖示（16×16，畫在 ICON16；魚的身子借 art_fish.js fishIco） ---------- */
function dryStrip(g, x, y, h, c) { R(g, OUT, x - 1, y - 1, 5, h + 2); R(g, c[1], x, y, 3, h); R(g, c[0], x, y, 1, h); R(g, c[2], x + 2, y, 1, h); R(g, c[3], x + 1, y + 2, 1, 2); }
function dryIcons() {
  const ic = (id, fn) => { const [c, g] = mkc(16, 16); fn(g); ICON16.set(id, c); ICONC.delete(id); ICONURL.delete(id); };
  const MEAT = ['#a8553a', '#7a3824', '#4e2216', '#c8906a'];
  // 肉乾：三條深色的肉條，上頭一根麻繩綁著
  ic('dry_jerky', (g) => { dryStrip(g, 3, 5, 9, MEAT); dryStrip(g, 7, 4, 10, MEAT); dryStrip(g, 11, 5, 8, MEAT); R(g, OUT, 2, 2, 13, 3); R(g, '#d8c49a', 3, 3, 11, 1); R(g, '#a8946a', 7, 2, 2, 1); });
  // 臘肉：一大塊肥瘦相間的五花，掛繩打個圈；冬臘肉多幾點霜
  const larou = (frost) => (g) => {
    R(g, OUT, 7, 0, 3, 1); R(g, OUT, 6, 1, 1, 3); R(g, OUT, 10, 1, 1, 3); R(g, '#d8c49a', 7, 1, 3, 1); R(g, '#d8c49a', 7, 2, 1, 2); R(g, '#d8c49a', 9, 2, 1, 2);
    R(g, OUT, 2, 4, 12, 11); R(g, OUT, 3, 15, 10, 1);
    const rows = ['#5a2a18', '#5a2a18', '#ecd4a8', '#a8442c', '#a8442c', '#ecd4a8', '#b04a30', '#a8442c', '#ecd4a8', '#8a3422', '#4a2014'];
    rows.forEach((c, i) => R(g, c, 3, 4 + i, 10, 1));
    R(g, 'rgba(255,240,220,.35)', 3, 4, 1, 10); R(g, 'rgba(20,10,10,.3)', 12, 5, 1, 10);
    if (frost) for (const [x, y] of [[4, 5], [9, 7], [6, 11], [11, 12]]) R(g, '#eef6fa', x, y, 1, 1);
  };
  ic('dry_larou', larou(0)); ic('dry_larou_w', larou(1));
  // 魚乾：剖開壓平的黃褐色魚，中間一道白脊
  ic('dry_fish', (g) => { g.drawImage(fishIco({ cx: 7, cy: 8.5, rx: 5.6, ry: 3.4, tl: 3, c: ['#e0b878', '#b07e44', '#6a4a22'], fin: '#8a6030', sc: '#c89a58' }), 0, 0); R(g, '#f4e0b0', 4, 8, 7, 1); R(g, '#8a6030', 5, 9, 1, 1); R(g, '#8a6030', 8, 9, 1, 1); });
  // 鹹魚：灰白的一整條，身上結著鹽粒
  ic('dry_salted', (g) => { g.drawImage(fishIco({ cx: 7, cy: 8.5, rx: 6, ry: 3, tl: 3, c: ['#eef0ea', '#b8bcb4', '#767a74'], fin: '#8e948e', sc: '#d8dcd4' }), 0, 0); for (const [x, y] of [[4, 7], [7, 9], [9, 7], [11, 9], [6, 10]]) R(g, '#ffffff', x, y, 1, 1); });
  // 霉掉的肉／魚：發綠、長毛
  const MOLD = ['#8a9a5a', '#5e6a38', '#38401e', '#c8dc80'];
  ic('mold_meat', (g) => { dryStrip(g, 5, 4, 10, MOLD); dryStrip(g, 9, 5, 8, MOLD); for (const [x, y] of [[5, 7], [10, 9], [6, 12], [11, 6]]) R(g, '#e8f6c8', x, y, 1, 1); });
  ic('mold_fish', (g) => { g.drawImage(fishIco({ cx: 7, cy: 8.5, rx: 5.6, ry: 3.2, tl: 3, c: ['#a8b878', '#6e7a46', '#3e4626'], fin: '#5a6236', sc: '#c8dc80' }), 0, 0); for (const [x, y] of [[4, 6], [8, 7], [10, 10], [6, 11]]) R(g, '#e8f6c8', x, y, 1, 1); });
}
dryIcons();
Object.assign(ICONS, {
  ck_larice: [['..w..w..', '...w..w.', '.oooooo.', 'owrwwrwo', 'obwrwwbo', '.obbbbo.', '..oooo..', '........'], { w: '#f4f0e8', r: '#a8442c', b: '#5a4a6a' }],
  ck_xianyu: [['..w..w..', '...w..w.', '.oooooo.', 'osggswwo', 'obswwsbo', '.obbbbo.', '..oooo..', '........'], { s: '#c8b890', g: '#b8bcb4', w: '#f4f0e8', b: '#6a5a4a' }]
});
