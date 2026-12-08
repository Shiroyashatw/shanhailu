'use strict';
/* 鎮外的採集點（V2-M）：列舉 60–79、定義與貼圖。每種兩個樣子：0 可採、1 採過（礦脈另有 2、3 是林中的礦石）
 * 葉子跟著季節換色（秋黃、冬灰），冬天上緣積雪；礦脈長在赤岩上，用赤岩的貼圖加礦紋 */
Object.assign(O, { GN_ZX: 60, GN_QX: 61, GN_DU: 62, GN_MUSH: 63, GN_MINT: 64, GN_CAI: 65, GN_GINGER: 66, GN_CHE: 67, GN_SHUANG: 68, GN_GURONG: 69,
  GN_MAFEI: 70, GN_YEVINE: 71, GN_WUYIN: 72, GN_SNAKE: 73, GN_SNOW: 74, GN_PACK: 75, GN_FE: 76, GN_CU: 77, GN_XS: 78, GN_SNOWHERB: 79 });
[[O.GN_ZX, '止血草叢'], [O.GN_QX, '清心葉叢'], [O.GN_DU, '毒藤'], [O.GN_MUSH, '石菇'], [O.GN_MINT, '薄荷'], [O.GN_CAI, '野菜'], [O.GN_GINGER, '薑根'], [O.GN_CHE, '車前草'],
  [O.GN_SHUANG, '霜苓'], [O.GN_GURONG, '骨茸'], [O.GN_MAFEI, '麻沸花'], [O.GN_YEVINE, '夜交藤'], [O.GN_WUYIN, '霧隱草'], [O.GN_SNAKE, '蛇蛻'], [O.GN_SNOW, '雪堆'],
  [O.GN_PACK, '路邊包袱'], [O.GN_FE, '鐵脈'], [O.GN_CU, '銅脈'], [O.GN_XS, '玄石'], [O.GN_SNOWHERB, '雪見草']].forEach(([id, n]) => { ODEF[id] = { n, b: true, s: false, l: 0, t: '' }; });

function buildWildSprites() {
  const shadow = (g, x, y, w) => { R(g, 'rgba(20,16,30,.18)', x + 1, y, w - 2, 1); R(g, 'rgba(20,16,30,.22)', x, y + 1, w, 1); };
  const mix = (a, b, t) => { const p = rgb(a), q = rgb(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  // 葉色跟著季節：春亮一點、夏原色、秋偏黃、冬灰
  const leaf = (h) => [shade(h, 1.08), h, mix(h, '#b0903a', .45), mix(h, '#7a8274', .5)][SEASON];
  const lp = (o) => { const r = {}; for (const k in o) r[k] = 'abcdg'.includes(k) ? leaf(o[k]) : o[k]; return r; };
  const GREEN = { a: '#24502c', b: '#367a3e', c: '#4f9a4a', d: '#7cc066' };
  // 採過：土色的一塊，剪斷的莖頭
  const stub = (g, stem, n, y0) => {
    R(g, 'rgba(84,60,36,.5)', 3, 12, 10, 2); R(g, 'rgba(84,60,36,.35)', 4, 11, 8, 1);
    for (let i = 0; i < n; i++) { const x = 4 + Math.round(i * 8 / Math.max(1, n - 1)), h = 2 + ((i * 7) % 3); R(g, stem, x, (y0 || 12) - h, 1, h); R(g, '#d8c8a0', x, (y0 || 12) - h, 1, 1); }
  };
  const plant = (id, h, rows, pal, picked) => defObj(id, 16, h, 2, 1, (g, v) => {
    shadow(g, 2, h - 3, 12);
    if (v) { g.translate(0, h - 16); picked(g); } else PX(g, rows, pal, 0, h - 3 - rows.length + 1);   // 採過的樣子一律照 16 高來畫，貼齊底部
  });

  // 止血草叢：一叢尖長葉，紅莖，頂上一撮紅色小花
  plant(O.GN_ZX, 16, [
    '...r........r...',
    '..rRr......rRr..',
    '...s..r.....s...',
    '..ds.rRr...ds.r.',
    '.dcs..s...dcs.Rr',
    '.dcbs.s..dcbs.s.',
    'dcbbsdsddcbbsds.',
    '.cbbbscscbbbscb.',
    '.cbabbsbbabbsbba',
    '..cbaabsbaabsbb.',
    '...baaasaaabsa..',
    '....aaaaaaaaaa..'], lp(Object.assign({ r: '#c8423a', R: '#f08a6e', s: '#7a2e2a' }, GREEN)), (g) => stub(g, '#7a2e2a', 5));

  // 清心葉叢：圓圓的青綠葉片，白色葉脈
  plant(O.GN_QX, 16, [
    '......bcc.......',
    '....bbcdcb.bcc..',
    '...bccdwdcbccdc.',
    '..bbccdccbbcdwdc',
    '.bccdcbbbabccdcb',
    '.bcdwdcbaabbccb.',
    '.bccdcbaa.bbbba.',
    '..bbcbaabccb.a..',
    '..abbaabcddcb...',
    '...aa.bccwdcb...',
    '......abccbba...',
    '.......aabba....'], lp({ a: '#2d5e5a', b: '#3f8a7e', c: '#6cb8a4', d: '#a8e0cc', w: '#e8f6ee' }), (g) => stub(g, '#3f6a5a', 4));

  // 毒藤：貼地爬的藤，三裂葉帶紫斑，捲鬚
  plant(O.GN_DU, 16, [
    '....t......t....',
    '...t.t....t.t...',
    '...t..t..t..t...',
    '....ccb..bcc.t..',
    '..tcPcbbbcPbc.t.',
    '.t.cbcab.bbcb..t',
    't..bab.tcbab....',
    '.bccbt.cPcbbccb.',
    'bcPcb.tbcbt.cPcb',
    '.bbba.t.ab..bbba',
    '..aa..tt....aa..'], Object.assign(lp({ a: '#2a3326', b: '#4a5638', c: '#6e7a44' }), { P: '#a65ac0', t: '#7a5a8a' }), (g) => { stub(g, '#5a3a5a', 3); R(g, '#7a5a8a', 2, 12, 3, 1); R(g, '#7a5a8a', 11, 13, 3, 1); });

  // 石菇：長苔的石頭上冒出三朵灰褐小菇
  plant(O.GN_MUSH, 16, [
    '......nnM.......',
    '.....nMMMMm.....',
    '....MMMMMMMm....',
    '....mmmmmmmm.nM.',
    '......wW...nMMMm',
    '.nM...wW...mmmm.',
    'nMMm..wW....wW..',
    'mmmm.KKKKK..wW..',
    '.wW.KKKKKKKKKKK.',
    '.wWKkkKKKkkkkkk.',
    '..kkkkgkkkggkkk.',
    '...kkkkkkkkkk...'], { m: '#7d6a52', M: '#a8967a', n: '#d2c4a6', w: '#ece2cc', W: '#b8ae94', k: '#6f6c78', K: '#93919f', g: leaf('#5f8a4e') }, (g) => {
    PX(g, ['.....KKKKK.....', '....KKKKKKKKKK.', '...KkkKKKkkkkkk', '...kkkkgkkkggkk', '....kkkkkkkkkk.'], { k: '#6f6c78', K: '#93919f', g: leaf('#5f8a4e') }, 0, 9);
    for (const x of [6, 12]) { R(g, '#ece2cc', x, 8, 2, 2); R(g, '#b8ae94', x + 1, 8, 1, 2); }
  });

  // 薄荷：直立的莖，對生小葉，頂上淡紫花穗
  plant(O.GN_MINT, 16, [
    '....L.....L.....',
    '...LlL...LlL....',
    '....l.....l...L.',
    '...dsd...dsd.LlL',
    '..dcsbc.dcsbc.l.',
    '...bsb...bsb.dsd',
    '..dcsbc...s.dcsc',
    '...bsb...dsd.bsb',
    '....s...dcsbc.s.',
    '..dcsbc..bsb.dsd',
    '...bsb....s..bsb',
    '....s.....s...s.'], lp(Object.assign({ l: '#9a78c8', L: '#d4bcf0', s: '#3f6a30' }, { b: '#3e8a3a', c: '#5fb04e', d: '#9ad876' })), (g) => stub(g, '#3f6a30', 3));

  // 野菜：貼地的一盤寬葉，邊緣起伏，中間一朵小黃花
  plant(O.GN_CAI, 16, [
    '.......yy.......',
    '......yYYy......',
    '..cc...yy...cc..',
    '.cddc..ss..cddc.',
    '.cdccb.sb.bccdc.',
    '..cccbbsbbbccc..',
    'ccdccbbsbbbccdcc',
    '.ccccbabbabcccc.',
    'cdccbbaaaabbccdc',
    '.ccbbaabbaabbcc.',
    '..bbaa.bb.aabb..'], lp({ a: '#3a6a2a', b: '#5a9a3e', c: '#86c25a', d: '#b8e488', s: '#4a7a30', y: '#f2c94d', Y: '#fff1a0' }), (g) => stub(g, '#5a8a3a', 4));

  // 薑根：幾片細長的直葉，根部露出一塊塊淡褐的薑
  plant(O.GN_GINGER, 16, [
    '.c.......c......',
    '.cb.....cb...c..',
    '..cb...cb...cb..',
    '..cb..cb...cb...',
    '...cb.cb..cb....',
    '...cbcb..cb.....',
    '....cbb.cb......',
    '....cbbcb.......',
    '..YyyYbbyYy.....',
    '.Yyy.yyYyyyY....',
    '.oYyyYyoYyYyo...',
    '..ooo.oo.ooo....'], Object.assign(lp({ b: '#6a8a2e', c: '#a8c050' }), { y: '#e0bc7a', Y: '#c09050', o: '#7a5530' }), (g) => { stub(g, '#7a8a3a', 3); R(g, '#c09050', 5, 12, 3, 1); });

  // 車前草：一盤卵形寬葉（直紋），中間抽出幾根細長的穗
  plant(O.GN_CHE, 16, [
    '....p...p..p....',
    '....P..pP..P....',
    '....P..P...P....',
    '....p..P..pP....',
    '....s..s..s.....',
    '.bcc.s.s.s..ccb.',
    'bcdcb.sss..bcdcb',
    'bcLcbb.s..bbcLcb',
    '.bcLcbbsbbbcLcb.',
    '..bcbbcdcbbbcb..',
    '...bbcdLdcbbb...',
    '....abcLcba.....'], lp({ a: '#2e5a2a', b: '#3e7a34', c: '#5a9a44', d: '#7ab85a', L: '#a8d482', s: '#5a7a34', p: '#8a7a44', P: '#a89a5a' }), (g) => stub(g, '#5a7a34', 4));

  // 霜苓：半埋在土裡的一塊乳白菌核，上頭結霜
  plant(O.GN_SHUANG, 16, [
    '.....i..I.......',
    '...I.....i..i...',
    '.....FffffF.....',
    '...FffIfffffF...',
    '..FfffffffiffF..',
    '..ffiffffffffF..',
    '.Ffffffffff.fFd.',
    '.dFffFfffFffFd..',
    'eedddFFFFFFdddee',
    '.eeeeddddddeeee.'], { f: '#ece4d0', F: '#c4b898', d: '#8a7c60', e: '#6a5a44', i: '#cfe6f6', I: '#ffffff' }, (g) => {
    R(g, 'rgba(84,60,36,.55)', 3, 10, 10, 3); R(g, '#4a3c2c', 5, 11, 6, 1); R(g, '#c4b898', 6, 10, 2, 1); R(g, '#cfe6f6', 10, 9, 1, 1);
  });

  // 骨茸：一截獸骨上長出幾根淡粉褐的菌指
  plant(O.GN_GURONG, 16, [
    '.....n....n.....',
    '....nN...nN..n..',
    '....nN.n.nN.nN..',
    '....mN.nNmN.nN..',
    '.....m.mNm..mN..',
    '.....m..m...m...',
    '.BB..mm.m..mm.BB',
    'BWWBWWWWWWWWWBWW',
    'BWWWWWWWWWWWWWWB',
    '.BBSWWWWWWWWSBB.',
    '...SSSSSSSSSS...'], { n: '#f2d6c8', N: '#c8a090', m: '#a88070', W: '#ece6d6', B: '#d8d0bc', S: '#b0a690' }, (g) => {
    PX(g, ['.BB...........BB', 'BWWBWWWWWWWWWBWW', 'BWWWWWWWWWWWWWWB', '.BBSWWWWWWWWSBB.', '...SSSSSSSSSS...'], { W: '#ece6d6', B: '#d8d0bc', S: '#b0a690' }, 0, 8);
    for (const x of [5, 8, 12]) R(g, '#a88070', x, 7, 1, 1);
  });

  // 麻沸花：高莖頂著大朵橘紅的花，黑心（比別的高）
  plant(O.GN_MAFEI, 20, [
    '..rRr...........',
    '.rRRRr....rRr...',
    '.rRkRr...rRRRr..',
    '.rRRRr...rRkRr..',
    '..rrr....rRRRr..',
    '...s......rrr...',
    '...s.......s....',
    '...s..rRr..s....',
    '..ds.rRkRr.s....',
    '.dcs.rRRRr.sd...',
    '...s..rrr..scd..',
    '...s...s...s....',
    '..dsc..s..ds....',
    '.dcsb..s.dcsb...',
    '...sb.dsc..sb...',
    '..bsbdcsbb.sbb..',
    '.abbaabsbaabba..'], Object.assign(lp(GREEN), { r: '#c8402e', R: '#ee6a3a', k: '#2a1c22', s: '#4a7a34' }), (g) => { stub(g, '#4a7a34', 3); R(g, '#c8402e', 9, 13, 2, 1); R(g, '#ee6a3a', 3, 13, 1, 1); });

  // 夜交藤：纏著枯枝往上爬，心形葉，開著微微發亮的小花
  plant(O.GN_YEVINE, 18, [
    '.......o........',
    '.......oY.......',
    '.....yYot.......',
    '......yt.bc.....',
    '....cb.to.bcc...',
    '...cdcb.otb.....',
    '....cb..o.t.yY..',
    '.......to..tyY..',
    '..yY..t.o.bc....',
    '..Yy.t..otcdcb..',
    '...bct..o..cb...',
    '..cdcb..o.......',
    '...cb..too......',
    '.....tt.oot.....',
    '...aaabaabbaa...'], Object.assign(lp({ a: '#284a2c', b: '#3c6e3a', c: '#55924a', d: '#7ab862' }), { o: '#6a5040', t: '#5a7a3a', y: '#e8f0a0', Y: '#fffbd8' }), (g) => { stub(g, '#5a7a3a', 3); R(g, '#6a5040', 8, 4, 1, 9); R(g, '#6a5040', 7, 6, 1, 1); });

  // 霧隱草：灰青色的細羽葉，半透明，像一團霧
  plant(O.GN_WUYIN, 16, [
    '.....f...f......',
    '..f...F.F...f...',
    '...F..F.F..F....',
    '.f..F.FfF.F..f..',
    '..F..FFfFF..F...',
    '.f.F..FfF..F.f..',
    '..F.FFfffFF.F...',
    '.f.FFffwffFF.f..',
    '..FFffwwwffFF...',
    '...FfffwfffF....',
    '....FFffffF.....',
    '.....FFFFF......'], { f: 'rgba(196,224,222,.85)', F: 'rgba(132,176,176,.8)', w: 'rgba(240,250,250,.9)' }, (g) => stub(g, 'rgba(132,176,176,.9)', 3));

  // 蛇蛻：一條半透明的蛇皮盤在石頭邊，有鱗紋
  plant(O.GN_SNAKE, 16, [
    '...........kKK..',
    '..sSSs....kKKKk.',
    '.sSxSxs...kkkkk.',
    'sSx..xSs........',
    'Sx....xS..sSSs..',
    'sx....xSsSxSxSs.',
    '.Sx..xSSxSs..sS.',
    '..SxSxSsSx...xS.',
    '...sSSsSx...xSs.',
    '.....sSxSSxSSs..',
    '.......ssSSss...'], { s: 'rgba(214,206,178,.85)', S: 'rgba(236,230,206,.95)', x: '#a89c78', k: '#6f6c78', K: '#93919f' }, (g) => {
    PX(g, ['kKK..', 'KKKKk', 'kkkkk'], { k: '#6f6c78', K: '#93919f' }, 10, 4);
    R(g, 'rgba(214,206,178,.6)', 3, 11, 4, 1);
  });

  // 雪堆：一堆白雪；挖過就剩一個凹下去的坑
  plant(O.GN_SNOW, 16, [
    '......WWWW......',
    '....WWWWWWWw....',
    '...WWWWWWWWWw...',
    '..WWWWWWWWWWww..',
    '.wWWWWWWWWWWwwb.',
    '.wWWWWWWWWWwwbb.',
    'bwwwwWWWWwwwwbbb',
    'bbwwwwwwwwwwbbb.',
    '.bbbbbbbbbbbbb..'], { W: '#f4f8fb', w: '#d6e2ec', b: '#a8bccc' }, (g) => {
    PX(g, ['...wwww...wwww..', '.wWWWbbbbbbWWw..', 'bwWbbaaaaaabWwb.', 'bbwwbbbbbbbwwbb.', '.bbbbbbbbbbbbb..'], { W: '#f4f8fb', w: '#d6e2ec', b: '#a8bccc', a: '#7f95a8' }, 0, 9);
  });

  // 路邊包袱：藍布包、打了個結；撿走後只剩一塊破布
  plant(O.GN_PACK, 16, [
    '......kKk.......',
    '.....kKKKk......',
    '......kKk.......',
    '....oobBboo.....',
    '...obbbBbbbo....',
    '..obbBbbbbbbo...',
    '..obBbbbbbbbo...',
    '..obbbbbbbbdo...',
    '...odbbbbbddo...',
    '....oooooooo....'], { o: OUT, b: '#4a6a9a', B: '#7898c8', d: '#344a72', k: '#8a6a4a', K: '#b08a5e' }, (g) => {
    PX(g, ['....dbb.bbd.....', '..dbBbbbbbBbd...', '...ddbbd.ddd....'], { b: '#4a6a9a', B: '#7898c8', d: '#344a72' }, 0, 11);
  });

  // 雪見草：雪地裡一株銀綠的小草，開白色星花
  plant(O.GN_SNOWHERB, 16, [
    '...w.w....w.....',
    '....y....wyw....',
    '...w.w....w..w..',
    '....s.....s.wyw.',
    '..g.s.g..gs..w..',
    '.gGgsgGg.gsg.s..',
    '..gGsGg.gGsGgs..',
    '...gsg...gsg.sg.',
    '..gGsGg.gGsGgsGg',
    '...gggg..gggg.g.'], { w: '#ffffff', y: '#f2d04d', s: '#5a7a6a', g: '#7a9a8a', G: '#b8d0c4' }, (g) => stub(g, '#5a7a6a', 3));

  // 礦脈：v0 赤岩上的礦紋、v1 挖過（暗、只剩鑿痕）、v2 林中露頭的礦石、v3 挖過
  const ORE = { [O.GN_FE]: ['#2e2e3c', '#5a5a6e', '#c3c7d4', '#f2f4fa'], [O.GN_CU]: ['#2f6a52', '#4a9a7a', '#d9823a', '#f6c070'], [O.GN_XS]: ['#120e1a', '#2e2440', '#8a6ad8', '#d8c8fa'] };
  const seams = (g, id, y0, picked) => {
    const c = ORE[id];
    const pts = id === O.GN_XS ? [[4, 2, 3, 4], [9, 4, 3, 5], [6, 9, 2, 3], [11, 11, 2, 2]] : [[2, 3, 5, 1], [5, 4, 4, 1], [8, 6, 5, 1], [3, 9, 3, 1], [6, 10, 6, 1], [10, 12, 4, 1]];
    for (const [x, y, w, h] of pts) {
      if (picked) { R(g, 'rgba(20,16,30,.35)', x, y0 + y, w, h + 1); R(g, '#d8b49a', x + (w >> 1), y0 + y, 1, 1); continue; }
      if (id === O.GN_XS) { R(g, c[0], x, y0 + y, w, h); R(g, c[1], x + 1, y0 + y, w - 1, h - 1); R(g, c[2], x + 1, y0 + y, 1, h - 1); R(g, c[3], x + 1, y0 + y, 1, 1); }
      else { R(g, c[0], x, y0 + y + 1, w, 1); R(g, c[1], x, y0 + y, w, 1); }
    }
    if (picked) return;
    for (const [x, y] of id === O.GN_XS ? [[13, 3], [3, 7]] : [[4, 3], [9, 6], [7, 10], [12, 12]]) { R(g, c[2], x, y0 + y, 2, 1); R(g, c[3], x, y0 + y, 1, 1); }
  };
  for (const id of [O.GN_FE, O.GN_CU, O.GN_XS]) defObj(id, 16, 28, 4, 1, (g, v) => {
    if (v < 2) { g.drawImage(OBJSPR[O.CLIFF].v[1][0], 0, 0); seams(g, id, 4, v); if (v) R(g, 'rgba(20,16,30,.25)', 0, 4, 16, 14); return; }   // 露在岩面上半（下半被下一排赤岩蓋住）
    shadow(g, 1, 25, 14);
    blob(g, 8, 20, 7.2, 5.6, id + 50, ['#5a5866', '#777584', '#93919f', '#b3b1bd']);
    seams(g, id, 15, v === 3);
    if (v === 3) R(g, 'rgba(20,16,30,.2)', 1, 15, 14, 11);
  });
  if (SEASON === 3) for (let id = O.GN_ZX; id <= O.GN_SNOWHERB; id++) if (id !== O.GN_SNOW) for (const fs of OBJSPR[id].v) for (const c of fs) snowCap(c, id);
}
