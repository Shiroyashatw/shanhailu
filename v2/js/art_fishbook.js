'use strict';
/* V2-8T 的畫：七種當地作物熟了的樣子與種子包、紫竹長竿、六樣釣具、魚拓與家裡的魚拓框（框裡的墨影照魚的圖示壓出來，每種魚都不一樣）。
 * 外框由 ccL 沿剪影自動描（art_land2.js），光從左上；規則在 farm2.js、fishbook.js。 */

/* ---------- 當地作物熟了（art_farm.js FM_RIPE；六株 FM_P6、三株 FM_P3） ---------- */
Object.assign(FM_RIPE, {
  // 山韭：一叢寬葉，頂上小白花球
  bsx_jiucai(g) { for (const [x, y] of FM_P6) { fmSt(g, ['l.m.l', 'lmlml', '.lml.', '.mdm.', '..w..'], { l: FMG.l, m: FMG.m, d: FMG.d, w: '#f4f0e0' }, x - 2, y - 5); fmSt(g, ['.w.', 'wWw', '.d.'], { w: '#ffffff', W: '#d8c8f0', d: FMG.d }, x - 1, y - 8); } },
  // 寒莓：矮叢掛紅果，葉上一點霜
  bsx_mei(g) { for (const [x, y] of FM_P3) { ccL(g, (q) => ddBall(q, x, y - 3, 3.4, 3, ramp('#3f8a5a'))); for (const [a, b] of [[-2, -4], [1, -5], [0, -2], [2, -3]]) { R(g, '#d8344a', x + a, y + b, 2, 2); R(g, '#ff9aa4', x + a, y + b, 1, 1); } R(g, '#eaf6ff', x - 2, y - 6, 2, 1); } },
  // 茶：圓圓修過的茶叢，頂上嫩綠芽
  zd_cha(g) { for (const [x, y] of FM_P3) { ccL(g, (q) => ddBall(q, x, y - 3, 3.6, 3.2, ramp('#3f7a4a'))); for (const [a, b] of [[-2, -6], [0, -7], [2, -6], [-1, -4], [1, -3]]) R(g, a & 1 ? '#8ad070' : '#c4ee8a', x + a, y + b, 1, 2); } },
  // 竹筍：尖尖三支，一層一層的殼
  dsx_sun(g) { for (const [x, y] of FM_P3) { ccL(g, (q) => { for (let j = 0; j < 8; j++) { const w = j < 2 ? 1 : j < 4 ? 3 : 5; R(q, j % 3 === 2 ? '#8a6234' : '#d0a45c', x - (w >> 1), y - 8 + j, w, 1); R(q, '#f0d08a', x - (w >> 1), y - 8 + j, 1, 1); } }); R(g, '#8ad070', x, y - 9, 1, 2); } },
  // 桑葚：小樹叢，紫黑果子一串串
  dsx_shen(g) { for (const [x, y] of FM_P3) { R(g, '#6a4a30', x, y - 2, 1, 3); ccL(g, (q) => ddBall(q, x, y - 5, 3.6, 3.2, ramp('#5a9a48'))); for (const [a, b] of [[-2, -5], [1, -6], [0, -3], [2, -4]]) { R(g, '#4a2468', x + a, y + b, 1, 2); R(g, '#a878d8', x + a, y + b, 1, 1); } } },
  // 甘蔗：高高的紫桿，一節一節，頂上長葉
  nsb_cane(g) { for (const [x, y] of FM_P6) { R(g, OUT, x - 1, y - 9, 3, 9); for (let j = 0; j < 9; j++) R(g, j % 3 === 0 ? '#e0b8d8' : '#8a4a88', x, y - 9 + j, 1, 1); R(g, FMG.l, x - 2, y - 10, 2, 1); R(g, FMG.l, x + 1, y - 11, 2, 1); R(g, FMG.m, x, y - 11, 1, 2); } },
  // 南薑：葉桿一對，根邊露出粉紅的薑
  nsb_jiang(g) { for (const [x, y] of FM_P6) { R(g, FMG.m, x, y - 8, 1, 6); R(g, FMG.l, x - 1, y - 8, 1, 3); R(g, FMG.l, x + 1, y - 6, 1, 3); fmSt(g, ['opo', 'pPp', 'ooo'], { p: '#f4a0a8', P: '#ffd0cc' }, x - 1, y - 2); } }
});
const XT_SEEDC = { bsx_jiucai: '#7cc25a', bsx_mei: '#e05a6a', zd_cha: '#5f9a5a', dsx_sun: '#d0a45c', dsx_shen: '#8a5ab8', nsb_cane: '#a860a0', nsb_jiang: '#f0909a' };

/* ---------- 圖示（EBI：icons_cute2.js 的那一套，16×16） ---------- */
const XTB = {};
{
const PAP = ramp('#f0e2bc'), PUR = ramp('#7a5aa0'), AU = ramp('#eab83c'), RED = ramp('#d0463a'), WHT = ramp('#efeae0'), BON = ramp('#e6dcc0'), TEA = ramp('#4aa098'), BAM = ramp('#c4b450'), SHE = ramp('#f0b8a8'), INK = '#2f2a3c';
const N0 = Object.keys(EBI).length;
// 種子包：麻紙包、上下一條作物的顏色、正面印那樣作物（照 icons_cute2.js 的種子包）
for (const k in XT_SEEDC) EBI['seed_' + k] = (g) => {
  const A = ramp(XT_SEEDC[k]);
  ccL(g, (q) => { ddBox(q, 2, 2, 12, 13, PAP, 1); R(q, A[3], 3, 2, 10, 3); R(q, A[2], 2, 4, 12, 1); R(q, A[2], 3, 13, 10, 1); }); R(g, '#8a7a70', 5, 3, 6, 1);
  R(g, PAP[4], 3, 5, 10, 8); g.drawImage(itemIcon(k), 4, 5);
};
// 紫竹長竿：三節、金箍、大銅輪、竿梢垂線
EBI.xt_rod = (g) => {
  R(g, '#f4ecd8', 14, 2, 1, 8);
  ccL(g, (q) => { for (let i = 0; i < 13; i++) { R(q, PUR[i % 4 === 3 ? 4 : 3], 1 + i, 14 - i, 1, 1); if (i < 8) R(q, PUR[1], 2 + i, 14 - i, 1, 1); } });
  for (const i of [4, 8]) { R(g, AU[4], 1 + i, 14 - i, 1, 1); R(g, AU[2], 2 + i, 14 - i, 1, 1); }
  ccL(g, (q) => ddBall(q, 7.5, 12, 2.6, 2.6, AU)); R(g, AU[1], 7, 12, 1, 1); ccL(g, (q) => { R(q, RED[3], 13, 9, 2, 2); R(q, WHT[4], 13, 11, 2, 1); });
};
EBI.xt_qipiao = (g) => { R(g, RED[1], 8, 1, 1, 4); ccL(g, (q) => { ddPot(q, 8.5, 4, [3, 5, 7, 7], RED); ddPot(q, 8.5, 8, [7, 7, 5, 3], WHT); }); R(g, AU[3], 5, 7, 7, 1); R(g, '#8a7a70', 8, 13, 1, 2); };
EBI.xt_guogou = (g) => { ccL(g, (q) => PX(q, ['.44....', '4..3...', '.43....', '..32...', '..32...', '..32..3', '..32.32', '..32..2', '..322.2', '...3222', '....22.'], { 4: BON[4], 3: BON[3], 2: BON[2] }, 4, 2)); R(g, TEA[3], 5, 5, 3, 1); R(g, TEA[1], 5, 6, 3, 1); };
EBI.xt_sixian = (g) => { ccL(g, (q) => { ddBox(q, 3, 2, 10, 3, BAM, 1); ddBox(q, 3, 11, 10, 3, BAM, 1); }); ccL(g, (q) => { for (let j = 0; j < 6; j++) { R(q, TEA[j % 2 ? 2 : 4], 4, 5 + j, 8, 1); R(q, TEA[1], 11, 5 + j, 1, 1); } }); R(g, TEA[3], 12, 9, 2, 1); R(g, TEA[3], 14, 10, 1, 4); };
EBI.xt_chaowang = (g) => { ccL(g, (q) => { for (let i = 0; i < 6; i++) { R(q, BAM[3], 1 + i, 14 - i, 1, 1); R(q, BAM[1], 2 + i, 14 - i, 1, 1); } ddBall(q, 10, 6, 5, 5, BAM); }); ddBall(g, 10, 6, 3.8, 3.8, TEA); for (let y = 3; y < 10; y++) for (let x = 7; x < 14; x++) if ((x + y) % 3 === 0 && (x - 9.5) ** 2 + (y - 5.5) ** 2 < 12) R(g, '#e4f6f0', x, y, 1, 1); };
EBI.xt_beizhui = (g) => { R(g, '#8a7a70', 8, 1, 1, 4); ccL(g, (q) => { for (let j = 0; j < 9; j++) { const w = [3, 5, 7, 9, 11, 11, 11, 9, 5][j], x = 8 - (w >> 1); for (let i = 0; i < w; i++) R(q, SHE[(i + (w >> 1)) % 3 === 0 ? 1 : i < w / 2 ? 4 : 3], x + i, 4 + j, 1, 1); } }); R(g, '#fff8ec', 5, 7, 1, 2); };
EBI.xt_ling = (g) => { ccL(g, (q) => { R(q, RED[3], 7, 1, 3, 2); R(q, RED[1], 9, 1, 1, 2); }); ccL(g, (q) => ddPot(q, 8, 4, [4, 6, 8, 8, 10, 10, 12], AU)); R(g, AU[1], 3, 9, 10, 1); ccL(g, (q) => ddBall(q, 8, 12.5, 1.6, 1.6, ramp('#8a5a30'))); };

// 魚的墨影：拿魚的圖示壓成墨色，亮的地方留白（鱗、眼），每種魚認得出
const XT_INK = new Map();
XTB.ink = (id) => {
  if (XT_INK.has(id)) return XT_INK.get(id);
  const [c, g] = mkc(16, 16); g.imageSmoothingEnabled = false; g.drawImage(itemIcon16(id), 0, 0, 16, 16);
  const D = g.getImageData(0, 0, 16, 16), d = D.data; const L = [];
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 120) L.push(d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11);
  L.sort((a, b) => a - b); const hi = L[(L.length * .82) | 0] || 200, mid = L[(L.length * .55) | 0] || 120;
  for (let i = 0; i < d.length; i += 4) { if (d[i + 3] <= 120) { d[i + 3] = 0; continue; } const v = d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11, n = v >= hi ? null : v >= mid ? [96, 88, 108] : [47, 42, 60]; if (n) { d[i] = n[0]; d[i + 1] = n[1]; d[i + 2] = n[2]; d[i + 3] = 255; } else d[i + 3] = 0; }
  g.putImageData(D, 0, 0); XT_INK.set(id, c); return c;
};
EBI.xt_tuo = (g) => { ccL(g, (q) => { ddBox(q, 1, 3, 14, 11, PAP, 0); }); R(g, PAP[4], 2, 4, 12, 9); ccL(g, (q) => { ddBall(q, 6.5, 8.5, 3.4, 2.2, ramp('#4a4258')); R(q, INK, 10, 7, 1, 3); R(q, INK, 11, 6, 1, 5); }, INK); R(g, PAP[4], 5, 7, 1, 1); R(g, RED[3], 12, 11, 2, 2); };

let n = 0; for (const id in EBI) if (n++ >= N0) { ICON_FIX[id] = EBI[id]; ICONC.delete(id); ICONURL.delete(id); }
}


/* ---------- 魚拓框：竹框、素紙、兩隻腳；掛了魚拓就在紙上疊那種魚的墨影與一方紅印 ---------- */
{ const b0 = buildObjSprites; buildObjSprites = function () { b0();
  defObj(O.XT_TUO, 22, 25, 1, 1, (g) => {
    const W = ramp('#b8974a'), C = CCT.cl; ccSh(g, 2, 23, 18);
    ccL(g, (q) => { ddLeg(q, 3, 18, 6, W); ddLeg(q, 17, 18, 6, W); });
    ccL(g, (q) => { R(q, W[2], 1, 1, 20, 18); R(q, W[4], 1, 1, 20, 1); R(q, W[3], 1, 1, 1, 18); R(q, W[1], 20, 2, 1, 17); R(q, W[1], 1, 18, 20, 1); for (const x of [6, 14]) { R(q, W[1], x, 1, 1, 2); R(q, W[1], x, 17, 1, 2); } });
    R(g, C[4], 3, 3, 16, 14); R(g, C[2], 3, 3, 16, 1); R(g, C[3], 3, 16, 16, 1);
  });
}; }
HM_SHOW_O.delete(O.XT_TUO);   // 不走架子那套「把圖示疊上去」，下面自己畫
{ const d0 = drawObj; drawObj = function (o, x, y, k, fr) {
  d0(o, x, y, k, fr); if (o !== O.XT_TUO) return;
  const A = homeShowAt(k), q = A && A[1][0] && xtTuoOf(A[1][0]); if (!q) return;
  const sx = x * 16 - camx, sy = y * 16 - camy; vg.drawImage(XTB.ink(q[0]), sx, sy - 7); R(vg, '#d0402e', sx + 13, sy + 5, 2, 2);
}; }
