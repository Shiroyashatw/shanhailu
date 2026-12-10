'use strict';
/* V2-QC 種田的畫：田（荒、空、苗、長葉四種長相、枯、爛、17 種熟了的樣子；乾土淺、潤土深）、藥田邊的大水缸、新物品的 8×8 圖示。
 * 畫法照 art.js（俯視、左上受光、外框 OUT）。田的圖 16×20：下面 16 格是地，上面多 4 格給玉米、粟這類高的作物探出頭。
 * 變體＝階段 × 2 ＋ 潤（farm.js fmVar）；圖接在 buildRoadSprites 後面，換季一起重畫。 */

const FM_SOIL = [{ b: '#a37d55', d: '#7e5c3b', l: '#c09a6c', s: '#8d6a46' }, { b: '#6b4a31', d: '#4c3322', l: '#86603f', s: '#5a3e29' }];   // 乾、潤
// 一畦地：外緣深一圈、兩道壟（亮的壟背＋暗的壟溝）；潤土多幾點水光
function fmSoil(g, wet) {
  const C = FM_SOIL[wet];
  R(g, 'rgba(20,16,30,.22)', 2, 19, 13, 1);
  R(g, C.d, 1, 5, 14, 14); R(g, C.d, 0, 6, 16, 12);   // 圓角的暗邊（壟溝的顏色）
  for (const ry of [6, 12]) {   // 兩道壟：上緣亮（斷斷續續）、底下一列陰影，壟和壟之間是溝
    R(g, C.b, 2, ry, 12, 1); R(g, C.b, 1, ry + 1, 14, 2); R(g, C.s, 1, ry + 3, 14, 1);
    for (let x = 2; x < 14; x++) if ((x * 7 + ry) % 5) R(g, C.l, x, ry, 1, 1);
    for (const x of [4, 9, 12]) R(g, C.l, x + (ry & 1), ry + 2, 1, 1);
  }
  if (wet) for (const [x, y, w] of [[3, 10, 3], [10, 11, 2], [6, 16, 3], [12, 17, 2]]) R(g, '#7d98aa', x, y, w, 1);   // 溝裡的水光
}
// 荒地（還沒翻）：草蓋過土，四角插竹樁
function fmWild(g) {
  R(g, 'rgba(20,16,30,.18)', 2, 19, 13, 1);
  R(g, '#6e5a3a', 1, 5, 14, 14); R(g, '#6e5a3a', 0, 6, 16, 12); R(g, '#86704a', 1, 6, 14, 12);
  for (let y = 6; y < 18; y++) for (let x = 1; x < 15; x++) { const h = h2(x, y, 1040); if (h > .62) R(g, h > .9 ? '#8ab860' : h > .75 ? '#5d8a40' : '#4a7034', x, y, 1, h > .85 && y > 6 ? 2 : 1); else if (h < .08) R(g, '#a08858', x, y, 1, 1); }
  for (const [x, y] of [[0, 4], [15, 4], [0, 16], [15, 16]]) { R(g, OUT, x, y, 1, 3); R(g, '#d8c090', x, y, 1, 1); }
}
const FM_P6 = [[3, 10], [8, 10], [13, 10], [3, 16], [8, 16], [13, 16]];   // 六株：壟上的根腳（x 中心、y 根）
const FM_P3 = [[4, 11], [11, 11], [7, 17]];
const FMG = { d: '#2f6a2e', m: '#4c8f3c', l: '#7cc25a', y: '#a8d878' };
const fmSt = (g, rows, pal, x, y) => PX(g, rows, Object.assign({ o: OUT }, pal), x, y);   // 蓋章：rows 左上角在 (x, y)

function fmSprout(g) { for (const [x, y] of FM_P6) { R(g, FMG.d, x, y - 2, 1, 2); R(g, FMG.l, x - 1, y - 3, 1, 1); R(g, FMG.l, x + 1, y - 3, 1, 1); R(g, FMG.m, x, y - 3, 1, 1); } }
// 長葉的四種長相
function fmGrow(g, kind) {
  if (kind === 'bush') for (const [x, y] of FM_P6) fmSt(g, ['.mlm.', 'mlyld', '.mdm.'], { m: FMG.m, l: FMG.l, y: FMG.y, d: FMG.d }, x - 2, y - 3);
  else if (kind === 'vine') {
    for (const ry of [9, 15]) { for (let x = 1; x < 15; x++) R(g, FMG.d, x, ry + ((x >> 2) % 2 ? -1 : 0), 1, 1); }
    for (const [x, y] of FM_P6) fmSt(g, ['ll.', 'lmd', '.d.'], { l: FMG.l, m: FMG.m, d: FMG.d }, x - 1, y - 3);
  } else if (kind === 'tall') for (const [x, y] of FM_P6) { R(g, FMG.d, x, y - 7, 1, 7); R(g, FMG.l, x - 1, y - 6, 1, 2); R(g, FMG.m, x + 1, y - 4, 1, 2); R(g, FMG.l, x - 2, y - 7, 1, 1); }
  else for (const [x, y] of FM_P6) fmSt(g, ['l.l', 'mlm', '.d.'], { l: FMG.l, m: FMG.m, d: FMG.d }, x - 1, y - 3);   // 藥草：細碎的一叢
}
function fmDead(g) { for (const [x, y] of FM_P6) { R(g, '#6a5230', x, y - 3, 1, 3); R(g, '#8a7040', x - 1, y - 2, 1, 1); R(g, '#8a7040', x + 1, y - 1, 1, 1); R(g, '#a08850', x + 1, y - 4, 1, 1); } }
function fmRot(g) {
  for (const [x, y] of FM_P3) { fmSt(g, ['.ooo.', 'obgbo', 'ogbbo', '.ooo.'], { b: '#4a3a2a', g: '#5a6a30' }, x - 2, y - 3); }
  for (const [x, y] of [[6, 6], [12, 9], [3, 13]]) R(g, '#30283a', x, y, 1, 1);   // 蠅
}
// 熟了：每種一眼認得的樣子
const FM_RIPE = {
  ye_cai(g) { for (const [x, y] of FM_P6) fmSt(g, ['.lyl.', 'lyyyl', 'mlylm', '.mmm.'], { l: '#6cbb4e', y: '#b4e08a', m: FMG.m }, x - 2, y - 4); },
  herb_zx(g) { for (const [x, y] of FM_P6) fmSt(g, ['r.r', 'lrl', 'mlm', '.d.'], { r: '#d04a3a', l: FMG.l, m: FMG.m, d: FMG.d }, x - 1, y - 4); },
  mint(g) { for (const [x, y] of FM_P6) fmSt(g, ['.w.', 'lwl', 'lml', 'mdm'], { w: '#d8f4d0', l: '#8ad890', m: '#4aa860', d: FMG.d }, x - 1, y - 4); },
  leaf_qx(g) { for (const [x, y] of FM_P6) fmSt(g, ['.c.', 'cbc', 'bcb', '.d.'], { c: '#7ec8c0', b: '#3f8a8a', d: '#2a5a5a' }, x - 1, y - 4); },
  ginger(g) { for (const [x, y] of FM_P6) { R(g, FMG.m, x, y - 8, 1, 6); R(g, FMG.l, x - 1, y - 7, 1, 3); R(g, FMG.l, x + 1, y - 9, 1, 3); fmSt(g, ['oto', 'ttt'], { t: '#d8b070' }, x - 1, y - 2); } },
  yam(g) {
    for (const ry of [9, 15]) for (let x = 1; x < 15; x++) R(g, FMG.d, x, ry + ((x >> 1) % 2 ? -1 : 0), 1, 1);
    for (const [x, y] of FM_P3) fmSt(g, ['.ooo.', 'obBbo', 'oBbbo', '.ooo.'], { b: '#c8a070', B: '#a07a4c' }, x - 2, y - 3);
    for (const [x, y] of FM_P6) fmSt(g, ['ll', 'mm'], { l: FMG.l, m: FMG.m }, x + 1, y - 6);
  },
  mafei(g) { for (const [x, y] of FM_P6) { R(g, FMG.m, x, y - 4, 1, 4); R(g, FMG.l, x - 1, y - 2, 1, 1); fmSt(g, ['.p.', 'pwp', '.p.'], { p: '#e8a0c0', w: '#fff4f0' }, x - 1, y - 7); } },
  shuang_ling(g) { for (const [x, y] of FM_P6) fmSt(g, ['.g.', 'wWw', 'Wbw', '.b.'], { g: FMG.m, w: '#f4f8fc', W: '#d8e8f4', b: '#9ab8d0' }, x - 1, y - 4); for (const [x, y] of [[6, 7], [11, 13], [2, 12]]) R(g, '#e8f4ff', x, y, 1, 1); },
  sweet_potato(g) {
    for (const ry of [9, 15]) for (let x = 1; x < 15; x++) R(g, FMG.m, x, ry + ((x >> 2) % 2 ? -1 : 0), 1, 1);
    for (const [x, y] of FM_P3) fmSt(g, ['.ooo.', 'oppPo', 'opPPo', '.ooo.'], { p: '#c0506a', P: '#8a3050' }, x - 2, y - 3);
    for (const [x, y] of [[1, 6], [13, 7], [12, 13]]) fmSt(g, ['lm', 'm.'], { l: FMG.l, m: FMG.m }, x, y);
  },
  corn(g) {
    for (const [x, y] of [[3, 11], [8, 11], [13, 11], [3, 18], [8, 18], [13, 18]]) {
      R(g, FMG.d, x, y - 10, 1, 10); R(g, FMG.m, x - 2, y - 7, 2, 1); R(g, FMG.m, x + 1, y - 5, 2, 1);
      fmSt(g, ['o', 'y', 'Y', 'o'], { y: '#f0cc48', Y: '#d0a030' }, x + 1, y - 10); R(g, '#e8d890', x, y - 12, 1, 2);
    }
  },
  millet(g) { for (const [x, y] of FM_P6) { R(g, '#8a9a48', x, y - 6, 1, 6); R(g, '#a0b058', x - 1, y - 3, 1, 1); fmSt(g, ['oo.', 'yYo', '.yY', '..o'], { y: '#e8b048', Y: '#c88a2a' }, x - 1, y - 9); } },
  soybean(g) { for (const [x, y] of FM_P6) fmSt(g, ['.mlm.', 'mkmkm', '.kmk.', '..d..'], { m: '#7a8a3a', l: '#a0aa50', k: '#c8b060', d: '#5a5a2a' }, x - 2, y - 4); },
  pumpkin(g) {
    for (const ry of [9, 15]) for (let x = 1; x < 15; x++) R(g, FMG.d, x, ry + ((x >> 2) % 2 ? -1 : 0), 1, 1);
    for (const [x, y] of [[4, 11], [11, 17]]) fmSt(g, ['...g...', '.ooooo.', 'oaAaAao', 'oaAaAao', 'oaAaAao', '.ooooo.'], { g: FMG.d, a: '#f08a2a', A: '#c8641a' }, x - 3, y - 5);
    fmSt(g, ['lm', 'mm'], { l: FMG.l, m: FMG.m }, 11, 7); fmSt(g, ['lm', 'mm'], { l: FMG.l, m: FMG.m }, 2, 14);
  },
  radish(g) { for (const [x, y] of FM_P6) { fmSt(g, ['l.l', 'mlm'], { l: FMG.l, m: FMG.m }, x - 1, y - 5); fmSt(g, ['www', 'wWw', '.W.'], { w: '#f8f4f4', W: '#d8c8cc' }, x - 1, y - 3); } },
  cabbage(g) { for (const [x, y] of FM_P3) fmSt(g, ['.oooo.', 'oywwyo', 'owyywo', 'oywwyo', '.olll.'], { y: '#c8e8a0', w: '#eaf6d8', l: '#7ab858' }, x - 3, y - 4); },
  scallion(g) { for (const [x, y] of FM_P6) { R(g, OUT, x - 1, y - 8, 3, 1); R(g, '#3a8a3a', x - 1, y - 7, 1, 5); R(g, '#5ab04a', x, y - 8, 1, 6); R(g, '#3a8a3a', x + 1, y - 6, 1, 4); R(g, '#f0f0e0', x - 1, y - 2, 3, 2); } },
  chili(g) { for (const [x, y] of FM_P6) fmSt(g, ['.mlm.', 'mrmrm', '.rmr.', '..d..'], { m: FMG.m, l: FMG.l, r: '#e03a2a', d: FMG.d }, x - 2, y - 4); }
};

function buildFarmSprites() {
  const n = FM_STAGES + FM_ORDER.length;
  defObj(O.FARM, 16, 20, n * 2, 1, (g, v) => {
    const s = v >> 1, wet = v & 1;
    if (s === 0) return fmWild(g);
    fmSoil(g, wet);
    if (s === 2) fmSprout(g);
    else if (s >= 3 && s <= 6) fmGrow(g, ['bush', 'vine', 'tall', 'herb'][s - 3]);
    else if (s === 7) fmDead(g);
    else if (s === 8) fmRot(g);
    else if (s >= FM_STAGES) FM_RIPE[FM_ORDER[s - FM_STAGES]](g);
  });
  // 大水缸：褐釉陶缸，缸口一圈水
  defObj(O.FARM_VAT, 16, 16, 1, 1, (g) => {
    R(g, 'rgba(20,16,30,.24)', 2, 14, 13, 2);
    fmSt(g, ['..oooooooo..', '.oWWWWWWWWo.', 'oWwwbbbbwwWo', 'obbbbbbbbbbo', 'oBbbbbbbbbbo', 'oBBbbbbbbbBo', 'oBBbbbbbbbBo', 'oBBBbbbbbBBo', '.oBBBBBBBBo.', '..oooooooo..'],
      { W: '#5a3a24', w: '#7ab0d0', b: '#8a5a36', B: '#6a4228' }, 2, 4);
    R(g, '#a8d0e8', 5, 6, 3, 1); R(g, '#b07a4a', 4, 8, 1, 3);
  });
}
{ const BR0 = buildRoadSprites; buildRoadSprites = function () { BR0(); buildFarmSprites(); }; }

/* ---------- 物品圖示（8×8，fm_ 開頭免得撞到舊版 SHL_ICONS 的名字） ---------- */
Object.assign(ICONS, {
  fm_sweet_potato: [['........', '...gg...', '..oog...', '.oppoo..', 'opPppPo.', 'oppPppo.', '.oPppo..', '..ooo...'], { p: '#c0506a', P: '#8a3050', g: '#5fa04a' }],
  fm_corn: [['....g...', '...oyo..', '..oyYo..', '..oYyo..', '.goyYo..', 'gg.oyo..', '.g..o...', '..g.....'], { y: '#f0cc48', Y: '#c89a2a', g: '#5fa04a' }],
  fm_millet: [['..oo....', '.oyyo...', '.oyYyo..', '..oyYo..', '...oyyo.', '....g.o.', '....g...', '...g....'], { y: '#e8b048', Y: '#c88a2a', g: '#8a9a48' }],
  fm_soybean: [['........', '.ooooo..', 'okkkkko.', 'okyykyo.', 'okkkkko.', '.ooooog.', '......g.', '........'], { k: '#a8a050', y: '#e8d890', g: '#6a7a3a' }],
  fm_pumpkin: [['...g....', '...g....', '.oooooo.', 'oaAaaAao', 'oaAaaAao', 'oaAaaAao', 'oaAaaAao', '.oooooo.'], { a: '#f08a2a', A: '#c8641a', g: '#3a6a2a' }],
  fm_radish: [['..g.g...', '...gg...', '..oooo..', '.owwwwo.', '.owwwwo.', '..owwo..', '...oo...', '...o....'], { w: '#f4f0f0', g: '#5fa04a' }],
  fm_cabbage: [['........', '..oooo..', '.oyllyo.', 'olwyywlo', 'olywwylo', 'olwyywlo', '.ollllo.', '..oooo..'], { y: '#c8e8a0', w: '#eaf6d8', l: '#7ab858' }],
  fm_scallion: [['.g.g.g..', '.g.g.g..', '.ggggg..', '.ggggg..', '..ggg...', '..www...', '..www...', '..w.w...'], { g: '#4aa040', w: '#f0f0e0' }],
  fm_chili: [['....g...', '...gg...', '..orro..', '..orrro.', '...orro.', '...orro.', '....oro.', '.....o..'], { r: '#e03a2a', g: '#4a8a3a' }],
  fm_hoe: [['........', '.mmmo...', '.mmmo...', '..oho...', '....h...', '.....h..', '......h.', '.......h'], { m: '#c3c7d4', h: '#8a5c34' }],
  fm_mint_water: [['...oo...', '...ww...', '..owwo..', '.oglgwo.', '.olllgo.', '.ogllgo.', '.olllgo.', '..oooo..'], { w: '#e6f1f5', l: '#9ad8b0', g: '#5ab070' }],
  fm_ash: [['........', '........', '...ww...', '..wWgw..', '.wgWWgw.', 'wWWgWWgw', 'oooooooo', '........'], { w: '#c8c4bc', W: '#8a8680', g: '#a8a49c' }]
});
// 種子包：麻紙包、正面一點作物的顏色
const FM_SEEDC = { ye_cai: '#7cc25a', herb_zx: '#d04a3a', mint: '#8ad890', leaf_qx: '#7ec8c0', ginger: '#d8b070', yam: '#8a6a48', mafei: '#e8a0c0', shuang_ling: '#c8dcea',
  corn: '#f0cc48', millet: '#e8b048', soybean: '#c8b060', pumpkin: '#f08a2a', radish: '#f4f0f0', cabbage: '#c8e8a0', chili: '#e03a2a' };
for (const id in FM_SEEDC) ICONS['fm_seed_' + id] = [['...rr...', '..obbo..', '.obbbbo.', '.obccbo.', '.obccbo.', '.obbbbo.', '.obbbbo.', '..oooo..'], { b: '#d8c49a', r: '#8a6a40', c: FM_SEEDC[id] }];
// 種子包在店裡一排長得像藥瓶（V2-YE）：包身染一點作物的顏色、正面印上長出來的那樣東西（跟書封印圖樣同一招，skill_book.js）
{ const I0 = itemIcon16, FMC = new Map(); itemIcon16 = function (id) {
  const ic = ITEMS[id] && ITEMS[id].ic, k = ic && ic.startsWith('fm_seed_') && ic.slice(8); if (!k || !ITEMS[k]) return I0(id);
  if (!FMC.has(id)) {
    const [c, g] = mkc(16, 16); g.imageSmoothingEnabled = false; g.drawImage(I0(id), 0, 0, 16, 16);
    g.globalCompositeOperation = 'source-atop'; g.globalAlpha = .28; g.fillStyle = FM_SEEDC[k]; g.fillRect(0, 4, 16, 12); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    g.drawImage(itemIcon(k), 4, 6, 8, 8); FMC.set(id, c);
  }
  return FMC.get(id);
}; }
