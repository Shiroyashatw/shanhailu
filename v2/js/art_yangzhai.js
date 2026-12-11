'use strict';
/* 第 33 批 SF 殃宅（屍傀門總壇）的畫：灰白、墨黑、一點硃砂紅；直線、對稱、空。
 * 三巢共用的：室內地表的畫法（sflPaint：牆畫成頂面＋南面）、三家的徽記（SFL_EMB）、三巢的小怪圖登記進 art_zhangze.js 的 ZZ_SPR（16×16，朝右）。
 * 物件 3700–3719；地 210–213（照工項文件分到的段落）。 */
Object.assign(G, { YZH_SLAB: 210, YZH_YARD: 211, YZH_BOARD: 212, YZH_CELLAR: 213 });
Object.assign(GC, { [G.YZH_SLAB]: '#8a8a8e', [G.YZH_YARD]: '#b8b4aa', [G.YZH_BOARD]: '#45372f', [G.YZH_CELLAR]: '#3a3c40' });
Object.assign(O, { YZH_WALL: 3700, YZH_EXIT: 3701, YZH_INNER: 3702, YZH_LAMP: 3703, YZH_ALTAR: 3704, YZH_SEAT: 3705, YZH_COFFIN: 3706, YZH_STAIRD: 3707,
  YZH_STAIRU: 3708, YZH_STITCH: 3709, YZH_SHELF: 3710, YZH_PAPERMAN: 3711, YZH_CRAFT: 3712, YZH_BIER: 3713, YZH_BASIN: 3714, YZH_THREAD: 3715 });
(function () {
  const d = (id, n, b, l, t, mini, s) => { ODEF[id] = { n, b: !!b, s: !!s, l: l || 0, t: t || '' }; if (mini) ODEF[id].mini = mini; };
  d(O.YZH_WALL, '粉牆', 1, 0, '', '#1c1a1e', 1);
  d(O.YZH_EXIT, '大門', 1, 0, '', '#e8c45a');
  d(O.YZH_INNER, '內門', 1, 0, '', '#b5382c');
  d(O.YZH_LAMP, '白燈籠', 1, 3, '竹竿挑著一盞白紙燈籠，紅穗子一動也不動。', '#e8e4da');
  d(O.YZH_ALTAR, '家人牌位', 1, 2, '', '#2a2a30');
  d(O.YZH_SEAT, '太師椅', 1, 0, '黑漆太師椅，椅面鋪著白緞。擦得一塵不染。', '#3a2e2a');
  d(O.YZH_COFFIN, '棺木', 1, 0, '黑漆棺木，一口挨一口排得筆直。棺蓋上交叉貼著硃砂封條。', '#1a1a1e');
  d(O.YZH_STAIRD, '往下的石階', 1, 0, '', '#e8c45a');
  d(O.YZH_STAIRU, '往上的石階', 1, 0, '', '#e8c45a');
  d(O.YZH_STITCH, '縫屍台', 1, 0, '石台上蓋著白布，布下的形狀是一個人。台邊擺著針、黑線、一盆藥水。', '#d8d4cc');
  d(O.YZH_SHELF, '藥櫃', 1, 0, '一整面小抽屜，每格貼著白籤：「鎮屍」「定魄」「緩腐」……', '#3a2e2a');
  d(O.YZH_PAPERMAN, '紙人', 1, 0, '紙糊的童男童女，兩頰點著紅。眼睛沒畫。', '#e8e4da');
  d(O.YZH_CRAFT, '紙紮案', 1, 0, '', '#c8c0b0');
  d(O.YZH_BIER, '擔架', 1, 0, '竹擔架上蓋著白布，布下兩隻腳露在外頭，腳踝繫著一條紅線。', '#d8d4cc');
  d(O.YZH_BASIN, '紙錢盆', 1, 2, '銅盆裡的紙錢燒得很慢，一張接一張，沒有斷過。', '#c8783a');
  d(O.YZH_THREAD, '線架', 1, 0, '木架上掛滿一束束黑線、紅線，線頭垂下來，像頭髮。', '#2a2a30');
})();

/* ---------- 三家的徽記（16×16，交給 facOpen 的 emblem；旗子、門額上畫同一個） ---------- */
const SFL_EMB = {
  // 屍傀門：一張紙面具，一條硃砂紅線從兩頰穿過
  shikui: [['................', '.....oooooo.....', '...oowwwwwwoo...', '..owwwwwwwwwwo..', '..owwkkwwkkwwo..', 'rrowwkkwwkkwworr', '..orwwwwwwwwro..', '..owrwwwwwwrwo..', '..owwrwRRwrwwo..', '...owwrwwrwwo...', '...owwwrrwwwo...', '....owwwwwwo....', '.....owwwwo.....', '......oooo......', '................', '................'],
    { o: '#2a2226', w: '#e8e4da', k: '#1a1a1e', r: '#b5382c', R: '#dc6350' }],
  // 蠱母堂：圓肚陶罐，一條膿黃的蜈蚣繞著罐口，罐身一隻綠眼
  gumu: [['......yyy.......', '....yy...yy.....', '...y.......y....', '..y..ooooo..y...', '..y.oPpppPo.y...', '...opppppppo....', '..opPpppppPpo...', '.oppppgGgppppo..', '.opppgGkGgpppo..', '.oppppgGgppppo..', '.opvpppppppvpo..', '..opvvpppvvpo...', '...oopvvvpoo....', '.....ooooo......', '................', '................'],
    { o: '#1e1220', p: '#5a2e5e', P: '#8a5a8e', v: '#3a1a3e', y: '#d8c050', g: '#4a8a3a', G: '#9ad070', k: '#101808' }],
  // 窮奇寨：生翅的虎頭，黃黑條紋，白牙
  qiongqi: [['................', '.n............n.', '.nn...y..y...nn.', '.nbn..yyyy..nbn.', '.nbbnyKyyKynbbn.', '..nbbyyyyyybbn..', '..nbyeKyyKeybn..', '...nyyyyyyyyn...', '...yKyyyyyyKy...', '...yyyWkkWyyy...', '....yyWyyWyy....', '.....yyKKyy.....', '......yyyy......', '................', '................', '................'],
    { n: '#3a2414', b: '#8a5a32', y: '#e0a030', K: '#1a1410', e: '#f6e070', W: '#f0ece0', k: '#5a1a10' }]
};
const sflEmb = (g, id, x, y) => PX(g, SFL_EMB[id][0], SFL_EMB[id][1], x, y);

/* ---------- 室內地表（三巢共用）：牆是物件（擋路、擋視線、沒有圖），由這裡畫成頂面＋南面 ---------- */
// o：{ wall 牆的物件, floor { 地: fn(g, px, py, tx, ty) }, top fn, face fn, void 深處的顏色 }；只畫左上 60×46（小地圖也只畫這一塊）；
// floor 沒列的地（木板）照原本的 drawGround
function sflPaint(g, o) {
  R(g, o.void, 60 * 16, 0, (MW - 60) * 16, MH * 16); R(g, o.void, 0, 46 * 16, 60 * 16, (MH - 46) * 16);   // 用不到的地方
  const W = (x, y) => !inb(x, y) || OB[K(x, y)] === o.wall;
  for (let ty = 0; ty < 46; ty++) for (let tx = 0; tx < 60; tx++) {
    const px = tx * 16, py = ty * 16;
    if (W(tx, ty)) {
      let near = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (!W(tx + dx, ty + dy)) near = 1;
      if (!near) { R(g, o.void, px, py, 16, 16); continue; }
      if (!W(tx, ty + 1)) o.face(g, px, py, tx, ty); else o.top(g, px, py, tx, ty, W);
      continue;
    }
    const f = o.floor[GR[K(tx, ty)]]; if (f) f(g, px, py, tx, ty);
  }
}

/* ---------- 殃宅的地與牆 ---------- */
const YZH_C = { slab: ['#8a8a8e', '#929296', '#828286', '#9a9a9e'], grout: '#5c5c62', yard: '#bab6ac', rake: '#a6a298', board: ['#3a2e2a', '#43352f', '#4a3b33'], cellar: ['#34363a', '#3a3c40', '#2e3034'] };
function yzhGround(g) {
  sflPaint(g, { wall: O.YZH_WALL, void: '#0e0c10',
    floor: {
      [G.YZH_SLAB]: (g, px, py, tx, ty) => {   // 方正的石板，一格四塊，灰縫筆直
        for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) R(g, YZH_C.slab[(h2(tx * 2 + i, ty * 2 + j, 2101) * 4) | 0], px + i * 8, py + j * 8, 8, 8);
        R(g, YZH_C.grout, px, py, 16, 1); R(g, YZH_C.grout, px, py, 1, 16); R(g, 'rgba(60,60,66,.5)', px, py + 8, 16, 1); R(g, 'rgba(60,60,66,.5)', px + 8, py, 1, 16);
        R(g, 'rgba(255,255,255,.08)', px + 1, py + 1, 7, 1); R(g, 'rgba(255,255,255,.08)', px + 9, py + 9, 7, 1);
        if (h2(tx, ty, 2102) < .08) R(g, 'rgba(40,40,44,.25)', px + 3 + (h2(tx, ty, 2103) * 8 | 0), py + 4, 3, 2);   // 擦不掉的一點藥漬
      },
      [G.YZH_YARD]: (g, px, py, tx, ty) => {   // 天井：耙得筆直的白砂
        R(g, YZH_C.yard, px, py, 16, 16);
        for (let y = 1; y < 16; y += 3) R(g, YZH_C.rake, px, py + y, 16, 1);
        if (h2(tx, ty, 2104) < .15) R(g, '#d0ccc2', px + (h2(tx, ty, 2105) * 14 | 0), py + 2 + (h2(tx, ty, 2106) * 12 | 0), 2, 1);
      },
      [G.YZH_BOARD]: (g, px, py, tx, ty) => {   // 迴廊：黑木地板，橫鋪
        for (let j = 0; j < 4; j++) { R(g, YZH_C.board[(h2(tx, ty * 4 + j, 2107) * 3) | 0], px, py + j * 4, 16, 4); R(g, '#241c1a', px, py + j * 4 + 3, 16, 1); }
        const s = (h2(tx, ty, 2108) * 12) | 0; R(g, '#241c1a', px + s, py, 1, 3); R(g, 'rgba(255,240,220,.05)', px, py, 16, 1);
      },
      [G.YZH_CELLAR]: (g, px, py, tx, ty) => {   // 地下：濕冷的青石，地上幾道藥水的水痕
        R(g, YZH_C.cellar[(h2(tx, ty, 2109) * 3) | 0], px, py, 16, 16); R(g, '#26282c', px, py, 16, 1); R(g, '#26282c', px, py, 1, 16);
        if (h2(tx, ty, 2110) < .25) { const x = px + 2 + (h2(tx, ty, 2111) * 9 | 0); R(g, 'rgba(110,140,120,.25)', x, py + 4, 5, 2); R(g, 'rgba(110,140,120,.18)', x + 1, py + 6, 3, 3); }
      }
    },
    top: (g, px, py, tx, ty, W) => {   // 牆頂：黑瓦壓頂（瓦壟豎排），邊上一圈白牆頭
      R(g, '#24242a', px, py, 16, 16);
      for (let x = 1; x < 16; x += 4) { R(g, '#34343c', px + x, py, 2, 16); R(g, '#1a1a1e', px + x + 2, py, 1, 16); }
      if (!W(tx - 1, ty)) R(g, '#d8d4cc', px, py, 2, 16); if (!W(tx + 1, ty)) R(g, '#d8d4cc', px + 14, py, 2, 16); if (!W(tx, ty - 1)) R(g, '#d8d4cc', px, py, 16, 2);
    },
    face: (g, px, py, tx, ty) => {   // 南面：上緣一道黑瓦簷，白粉牆，牆腳一圈墨黑的踢腳
      R(g, '#24242a', px, py, 16, 4); for (let x = 0; x < 16; x += 4) R(g, '#3a3a42', px + x + 1, py + 3, 2, 1);
      R(g, '#dcd8d0', px, py + 4, 16, 9); R(g, '#e8e4dc', px, py + 4, 16, 1);
      if (h2(tx, ty, 2112) < .3) R(g, 'rgba(120,116,108,.18)', px + 2 + (h2(tx, ty, 2113) * 10 | 0), py + 6, 3, 5);   // 粉牆上淡淡的水痕
      R(g, '#3a3a40', px, py + 13, 16, 3); R(g, '#1e1e22', px, py + 15, 16, 1);
    }
  });
}

/* ---------- 物件 ---------- */
function buildYzhSprites() {
  const sh = (g, x, y, w) => { R(g, 'rgba(10,10,16,.24)', x + 1, y, w - 2, 1); R(g, 'rgba(10,10,16,.3)', x, y + 1, w, 1); };
  const WH = '#e8e4da', WH2 = '#c8c4ba', BK = '#1e1e24', BK2 = '#34343c', ZS = '#b5382c', ZS2 = '#dc6350', WD = '#3a2e2a', WD2 = '#54443a';
  // 白燈籠：竹竿挑一盞白紙燈籠，紅穗；兩格搖曳的燭光
  defObj(O.YZH_LAMP, 16, 32, 1, 2, (g, v, f) => {
    sh(g, 4, 30, 8); R(g, OUT, 7, 8, 3, 23); R(g, '#7a6a4a', 8, 9, 1, 21); R(g, OUT, 4, 6, 9, 2); R(g, '#7a6a4a', 5, 6, 7, 1);
    R(g, OUT, 3, 8, 11, 12); R(g, OUT, 4, 7, 9, 14); R(g, WH, 4, 9, 9, 10); R(g, WH, 5, 8, 7, 12); R(g, WH2, 11, 9, 2, 10);
    R(g, f ? '#fff4d8' : '#f6e8c0', 6, 11, 4, 6);
    for (const y of [10, 13, 16]) R(g, 'rgba(120,110,100,.35)', 4, y, 9, 1);
    PX(g, ['.kk.', 'k..k', '.kk.'], { k: BK }, 7, 12);   // 一個墨圈
    R(g, BK, 5, 20, 7, 1); R(g, ZS, 7, 21, 3, 4); R(g, ZS2, 8, 21, 1, 3); R(g, ZS, 8, 25, 1, 2);
  });
  // 大門（裡面看）：兩扇黑漆大門，銅門環，門額正中畫屍傀門的徽記
  defObj(O.YZH_EXIT, 32, 40, 1, 1, (g) => {
    R(g, OUT, 0, 0, 32, 40); R(g, BK2, 1, 1, 30, 14); R(g, '#4a4a54', 1, 1, 30, 1); sflEmb(g, 'shikui', 8, 0);
    R(g, BK, 1, 15, 30, 25); R(g, '#2a2a32', 2, 15, 13, 25); R(g, OUT, 15, 15, 2, 25);
    for (const x of [4, 9, 20, 25]) for (const y of [19, 26, 33]) R(g, '#5a5a62', x, y, 2, 2);
    for (const x of [11, 19]) { R(g, '#8a6a2a', x, 26, 3, 3); R(g, '#c8a04a', x, 26, 1, 1); R(g, '#8a6a2a', x - 1, 29, 5, 1); }
    R(g, '#e8c45a', 14, 37, 4, 2);   // 門檻上一道光：出去的路
  });
  OBJSPR[O.YZH_EXIT].ox = 0;
  // 內門：黑格扇門，門縫交叉貼著硃砂封條；0 左扇、1 右扇
  defObj(O.YZH_INNER, 16, 30, 2, 1, (g, v) => {
    R(g, OUT, 0, 0, 16, 30); R(g, BK, 1, 1, 14, 28); R(g, BK2, 1, 1, 14, 1);
    for (let y = 3; y < 18; y += 4) for (let x = 3; x < 14; x += 4) R(g, '#2c2c34', x, y, 2, 2);
    R(g, '#2a2a32', 2, 20, 12, 8);
    for (let i = 0; i < 12; i++) { R(g, WH, v ? 1 + i : 14 - i, 6 + i, 2, 2); } R(g, ZS, v ? 6 : 8, 11, 3, 3);
    R(g, '#8a6a2a', v ? 2 : 12, 16, 2, 3);
  });
  // 家人牌位：寬兩格；黑漆供案，一排白牌位，兩支白蠟燭，供案正中一面小徽記
  defObj(O.YZH_ALTAR, 32, 30, 1, 2, (g, v, f) => {
    sh(g, 1, 28, 30); R(g, OUT, 1, 14, 30, 15); R(g, BK, 2, 15, 28, 13); R(g, BK2, 2, 15, 28, 2); R(g, '#2a2a32', 4, 19, 24, 7);
    for (let i = 0; i < 7; i++) { const x = 3 + i * 4, h = i === 3 ? 13 : 10; R(g, OUT, x, 14 - h, 4, h + 1); R(g, WH, x + 1, 15 - h, 2, h - 1); R(g, '#2a2a32', x + 1, 17 - h, 2, 1); R(g, '#2a2a32', x + 1, 20 - h, 2, 1); }
    for (const x of [1, 28]) { R(g, OUT, x, 6, 3, 9); R(g, '#f0ece0', x + 1, 7, 1, 7); R(g, f ? '#f6b23c' : '#ffe08a', x + 1, 4 + f, 1, 2); }
    PX(g, ['.wwww.', 'wkwwkw', 'rwwwwr', '.wrrw.'], { w: WH, k: BK, r: ZS }, 13, 21);
  });
  OBJSPR[O.YZH_ALTAR].ox = 0;
  // 太師椅：寬兩格；黑漆、白緞椅面、靠背上一圈雲紋
  defObj(O.YZH_SEAT, 32, 28, 1, 1, (g) => {
    sh(g, 6, 26, 20); R(g, OUT, 6, 2, 20, 25); R(g, WD, 7, 3, 18, 10); R(g, WD2, 7, 3, 18, 1); R(g, '#2a201c', 10, 5, 12, 6); PX(g, ['.ww..ww.', 'w..ww..w'], { w: WH2 }, 12, 7);
    R(g, OUT, 4, 12, 24, 4); R(g, WD, 5, 12, 22, 3); R(g, WH, 8, 13, 16, 10); R(g, WH2, 8, 21, 16, 2); R(g, WD, 6, 15, 2, 11); R(g, WD, 24, 15, 2, 11);
  });
  OBJSPR[O.YZH_SEAT].ox = 0;
  // 棺木：黑漆，頭寬腳窄；交叉的硃砂封條（變體 1：封條撕開一角）
  defObj(O.YZH_COFFIN, 16, 26, 2, 1, (g, v) => {
    sh(g, 2, 24, 12); R(g, OUT, 2, 1, 12, 24); R(g, BK, 3, 2, 10, 22); R(g, BK2, 3, 2, 10, 2); R(g, '#2a2a32', 4, 4, 8, 19); R(g, '#3e3e48', 3, 2, 1, 22);
    for (let i = 0; i < 18; i++) { R(g, ZS, 4 + (i * 7 / 18 | 0), 4 + i, 2, 1); if (!(v && i < 6)) R(g, ZS, 10 - (i * 7 / 18 | 0), 4 + i, 2, 1); }
    R(g, '#e0cc6a', 6, 11, 4, 5); R(g, ZS, 7, 12, 2, 3);
  });
  // 往下的石階：石框裡一道道往下的台階，越下越黑；往上的：台階往上，盡頭透光
  defObj(O.YZH_STAIRD, 16, 16, 1, 1, (g) => { R(g, OUT, 0, 0, 16, 16); for (let i = 0; i < 5; i++) { const c = 150 - i * 28; R(g, `rgb(${c},${c},${c + 6})`, 1 + i, 1 + i * 3, 14 - i * 2, 3); R(g, '#1a1a1e', 1 + i, 3 + i * 3, 14 - i * 2, 1); } });
  defObj(O.YZH_STAIRU, 16, 16, 1, 1, (g) => { R(g, OUT, 0, 0, 16, 16); for (let i = 0; i < 5; i++) { const c = 70 + i * 26; R(g, `rgb(${c},${c},${c + 6})`, 5 - i, 13 - i * 3, 6 + i * 2, 3); R(g, '#1a1a1e', 5 - i, 15 - i * 3, 6 + i * 2, 1); } R(g, '#fff4d8', 6, 1, 4, 2); });
  // 縫屍台：寬兩格；石台、白布蓋著人形，台邊黑線與一盆青綠的藥水
  defObj(O.YZH_STITCH, 32, 22, 1, 1, (g) => {
    sh(g, 1, 20, 30); R(g, OUT, 1, 6, 30, 14); R(g, '#6a6a70', 2, 7, 28, 12); R(g, '#7e7e86', 2, 7, 28, 1);
    R(g, OUT, 4, 4, 22, 11); R(g, WH, 5, 5, 20, 9); R(g, WH2, 5, 12, 20, 2); R(g, '#d0ccc2', 6, 6, 5, 5); R(g, WH2, 12, 8, 8, 1);
    R(g, BK, 20, 13, 7, 1); R(g, BK, 26, 13, 1, 5); R(g, '#c8c8d0', 22, 12, 1, 3);
    R(g, OUT, 26, 2, 6, 6); R(g, '#8a6a3a', 27, 3, 4, 4); R(g, '#4a8a7a', 27, 3, 4, 2);
  });
  OBJSPR[O.YZH_STITCH].ox = 0;
  // 藥櫃：一整面小抽屜，白籤
  defObj(O.YZH_SHELF, 16, 30, 1, 1, (g) => {
    sh(g, 0, 28, 16); R(g, OUT, 0, 2, 16, 27); R(g, WD, 1, 3, 14, 25); R(g, WD2, 1, 3, 14, 1);
    for (let y = 5; y < 27; y += 4) for (let x = 2; x < 14; x += 4) { R(g, '#2a201c', x, y, 3, 3); R(g, WH, x + 1, y, 1, 2); }
  });
  // 紙人：白臉、兩頰紅點、沒畫眼睛；紙糊的衣裳（0 童男青、1 童女粉）
  defObj(O.YZH_PAPERMAN, 16, 30, 2, 1, (g, v) => {
    const cl = v ? '#c89aa0' : '#8aa0a8', cl2 = shade(cl, .8);
    sh(g, 4, 28, 8); R(g, OUT, 5, 2, 7, 8); R(g, WH, 6, 3, 5, 6); R(g, '#1a1a1e', 6, 2, 5, 2); if (v) { R(g, '#1a1a1e', 5, 3, 1, 3); R(g, '#1a1a1e', 11, 3, 1, 3); }
    R(g, ZS2, 6, 7, 1, 1); R(g, ZS2, 10, 7, 1, 1); R(g, ZS, 8, 8, 1, 1);
    R(g, OUT, 3, 10, 11, 17); R(g, cl, 4, 11, 9, 15); R(g, cl2, 4, 22, 9, 4); R(g, WH, 7, 11, 3, 10); R(g, '#e0cc6a', 4, 18, 9, 1);
    R(g, OUT, 2, 12, 2, 8); R(g, OUT, 13, 12, 2, 8); R(g, cl, 2, 13, 1, 6); R(g, cl, 14, 13, 1, 6);
    R(g, '#7a6a4a', 6, 27, 1, 2); R(g, '#7a6a4a', 10, 27, 1, 2);
  });
  // 紙紮案：寬兩格；案上竹篾的骨架、一疊白紙、漿糊碗、一個做到一半的紙人頭
  defObj(O.YZH_CRAFT, 32, 22, 1, 1, (g) => {
    sh(g, 1, 20, 30); R(g, OUT, 1, 8, 30, 8); R(g, WD, 2, 9, 28, 6); R(g, WD2, 2, 9, 28, 1); R(g, WD, 3, 15, 2, 6); R(g, WD, 27, 15, 2, 6);
    for (let i = 0; i < 4; i++) R(g, WH, 4 + i, 5 - i, 8, 4);
    R(g, '#c8b080', 14, 2, 1, 8); R(g, '#c8b080', 18, 2, 1, 8); R(g, '#c8b080', 13, 4, 7, 1); R(g, '#c8b080', 13, 8, 7, 1);
    R(g, OUT, 22, 3, 7, 7); R(g, WH, 23, 4, 5, 5); R(g, ZS2, 23, 7, 1, 1); R(g, ZS2, 27, 7, 1, 1);
    R(g, OUT, 10, 10, 5, 4); R(g, '#e8e0c0', 11, 11, 3, 2);
  });
  OBJSPR[O.YZH_CRAFT].ox = 0;
  // 擔架：寬兩格；白布蓋著的人，兩隻腳露出來，腳踝一條紅線
  defObj(O.YZH_BIER, 32, 16, 1, 1, (g) => {
    sh(g, 1, 14, 30); R(g, '#8a7a5a', 1, 6, 30, 1); R(g, '#8a7a5a', 1, 13, 30, 1);
    R(g, OUT, 3, 5, 22, 9); R(g, WH, 4, 6, 20, 7); R(g, WH2, 4, 11, 20, 2); R(g, '#d0ccc2', 5, 7, 5, 4);
    R(g, OUT, 25, 6, 5, 3); R(g, OUT, 25, 10, 5, 3); R(g, '#9aa494', 26, 7, 3, 1); R(g, '#9aa494', 26, 11, 3, 1); R(g, ZS, 25, 7, 1, 1); R(g, ZS, 25, 11, 1, 1);
  });
  OBJSPR[O.YZH_BIER].ox = 0;
  // 紙錢盆：銅盆裡燒著紙錢，兩格火光
  defObj(O.YZH_BASIN, 16, 20, 1, 2, (g, v, f) => {
    sh(g, 1, 18, 14); R(g, OUT, 1, 10, 14, 8); R(g, '#8a5a2a', 2, 11, 12, 6); R(g, '#b07a3a', 2, 11, 12, 1); R(g, '#2a2020', 3, 11, 10, 2);
    flame(g, 5 + f, 12, f, 1); R(g, '#e8e0c0', 10 - f, 7 + f, 2, 2); R(g, '#c8b06a', 4, 6 - f, 2, 2);
  });
  // 線架：木架上一束束黑線、紅線垂下來
  defObj(O.YZH_THREAD, 16, 30, 1, 1, (g) => {
    sh(g, 1, 28, 14); R(g, OUT, 1, 2, 2, 27); R(g, OUT, 13, 2, 2, 27); R(g, WD2, 2, 3, 1, 25); R(g, WD2, 13, 3, 1, 25); R(g, OUT, 1, 2, 14, 3); R(g, WD, 2, 3, 12, 1);
    for (let i = 0; i < 5; i++) { const x = 3 + i * 2, c = i % 2 ? ZS : BK, h = 10 + (h2(i, 1, 2120) * 12 | 0); R(g, c, x, 5, 1, h); R(g, c, x + 1, 5, 1, h - 3); }
  });
}
{ const BR0 = buildRoadSprites; buildRoadSprites = function () { BR0(); buildYzhSprites(); }; }

/* ---------- 小怪與人形的圖（16×16，朝右；登記進 ZZ_SPR，FOE_SPR／DEF 的 look 寫 { zz: 代號 }） ---------- */
Object.assign(ZZ_SPR, {
  // 屍傀僕：灰白的家僕短褂，紙白的臉、一雙墨點眼；兩格：同手同腳往前邁
  yzh_servant: [[
    '................', '.....oooooo.....', '....okkkkkko....', '....owwwwwwo....', '....owkwwkwo....', '....owwwwwwo....', '.....orwwro.....', '...oooccccooo...',
    '..oscccccccccso.', '..osocccccccoso.', '....occcccco....', '....oCCCCCCo....', '....ocCCCCco....', '....obbo.obbo...', '....obbo..obbo..', '....oooo..oooo..'], [
    '................', '.....oooooo.....', '....okkkkkko....', '....owwwwwwo....', '....owkwwkwo....', '....owwwwwwo....', '.....orwwro.....', '..oooocccccoo...',
    '.oscccccccccso..', '.osoccccccccoso.', '....occcccco....', '....oCCCCCCo....', '....ocCCCCco....', '...obbo.obbo....', '..obbo..obbo....', '..oooo..oooo....']],
  // 家人：門主最好的屍傀，個頭大，身上一道道黑線縫的口子，額上貼符
  yzh_kin: [[
    '.....oooooo.....', '....oyyyyyyo....', '...oyrryyrryo...', '...owwwwwwwwo...', '...owkkwwkkwo...', '...owwwkwwwwo...', '....owkkkkwo....', '..oooooccooooo..',
    '.osscccccccccsso', '.osscckcckcccsso', '.oso.cccccccoso.', '.oso.ckcckcco.o.', '..o..cccccccc...', '....oCCCCCCCo...', '....obbbo.obbbo.', '....ooooo.ooooo.']],
  // 縫屍間的人（執事、縫屍匠）打起來用的是人形，見 FOE_SPR
});
Object.assign(ZZ_PAL, {
  yzh_servant: { o: OUT, k: '#1a1a1e', w: '#e8e4da', r: '#dc6350', c: '#a8a8ae', C: '#6a6a72', s: '#cfd2c8', b: '#1e1e24' },
  yzh_kin: { o: OUT, y: '#e0cc6a', r: '#b5382c', w: '#c8ccc0', k: '#1a1a1e', c: '#4a4a56', C: '#2a2a32', s: '#a8b0a0', b: '#1e1e24' }
});

/* ---------- 物品圖示（16×16；字母照舊版 SHL_ICONS 的調色盤，icons_fix.js fixPX） ---------- */
Object.assign(ICON_FIX, {
  // 鎮屍丸：白瓷小瓶，紅紙封口，瓶身一道墨圈
  yzh_pill: ['................', '......dRd.......', '......rrr.......', '.......w........', '......wWw.......', '.....wWWww......', '....wWWwwww.....', '...wWWw00wwa....', '...wWw0ww0wa....', '...wWw0ww0wa....', '...wWww00wwa....', '...wwwwwwwwa....', '....wwwwwwa.....', '.....aaaaa......', '................', '................'],
  // 替身紙人：巴掌大的白紙人，兩頰紅點，胸口一條紅線
  yzh_paper: ['................', '......aaaa......', '.....aWWWWa.....', '.....aWWWWa.....', '.....aRWWRa.....', '......aWWa......', '..aaaaaWWaaaaa..', '..aWWWWWWWWWWa..', '...aaWrrrrWaa...', '.....aWWWWa.....', '.....aWWWWa.....', '.....aWaaWa.....', '....aWa..aWa....', '....aWa..aWa....', '....aaa..aaa....', '................'],
  // 白紙：一疊裁好的白紙，紙邊微黃
  yzh_white: ['................', '................', '...aaaaaaaaaa...', '..aWWWWWWWWWWa..', '..aWWWWWWWWWWa..', '..awwwwwwwwwwa..', '..aWWWWWWWWWWa..', '..aWWWWWWWWWWa..', '..awwwwwwwwwwa..', '..aWWWWWWWWWWa..', '..aWWWWWWWWWWa..', '..atttttttttta..', '...aaaaaaaaaa...', '................', '................', '................'],
  // 牽魂線：繞在骨軸上的一束黑線，一根紅線
  yzh_thread: ['................', '...........r....', '..........r.....', '...wwwwwwwr.....', '..wW11111r1w....', '..w1111r1111w...', '..wW1r111111w...', '..w1r1111111w...', '..wWr1111111w...', '..w11r111111w...', '..wW1111r111w...', '...wwwwwwwwww...', '................', '................', '................', '................']
});
