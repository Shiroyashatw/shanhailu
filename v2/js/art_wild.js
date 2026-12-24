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
  // 止血草叢：一叢尖長葉，紅莖，頂上一撮紅色小花
  defObj(O.GN_ZX, 16, 16, 2, 1, DDD.GN_ZX);

  // 清心葉叢：圓圓的青綠葉片，白色葉脈
  defObj(O.GN_QX, 16, 16, 2, 1, DDD.GN_QX);

  // 毒藤：貼地爬的藤，三裂葉帶紫斑，捲鬚
  defObj(O.GN_DU, 16, 16, 2, 1, DDD.GN_DU);

  // 石菇：長苔的石頭上冒出三朵灰褐小菇
  defObj(O.GN_MUSH, 16, 16, 2, 1, DDD.GN_MUSH);

  // 薄荷：直立的莖，對生小葉，頂上淡紫花穗
  defObj(O.GN_MINT, 16, 16, 2, 1, DDD.GN_MINT);

  // 野菜：貼地的一盤寬葉，邊緣起伏，中間一朵小黃花
  defObj(O.GN_CAI, 16, 16, 2, 1, DDD.GN_CAI);

  // 薑根：幾片細長的直葉，根部露出一塊塊淡褐的薑
  defObj(O.GN_GINGER, 16, 16, 2, 1, DDD.GN_GINGER);

  // 車前草：一盤卵形寬葉（直紋），中間抽出幾根細長的穗
  defObj(O.GN_CHE, 16, 16, 2, 1, DDD.GN_CHE);

  // 霜苓：半埋在土裡的一塊乳白菌核，上頭結霜
  defObj(O.GN_SHUANG, 16, 16, 2, 1, DDD.GN_SHUANG);

  // 骨茸：一截獸骨上長出幾根淡粉褐的菌指
  defObj(O.GN_GURONG, 16, 16, 2, 1, DDD.GN_GURONG);

  // 麻沸花：高莖頂著大朵橘紅的花，黑心（比別的高）
  defObj(O.GN_MAFEI, 16, 20, 2, 1, DDD.GN_MAFEI);

  // 夜交藤：纏著枯枝往上爬，心形葉，開著微微發亮的小花
  defObj(O.GN_YEVINE, 16, 18, 2, 1, DDD.GN_YEVINE);

  // 霧隱草：灰青色的細羽葉，半透明，像一團霧
  defObj(O.GN_WUYIN, 16, 16, 2, 1, DDD.GN_WUYIN);

  // 蛇蛻：一條半透明的蛇皮盤在石頭邊，有鱗紋
  defObj(O.GN_SNAKE, 16, 16, 2, 1, DDD.GN_SNAKE);

  // 雪堆：一堆白雪；挖過就剩一個凹下去的坑
  defObj(O.GN_SNOW, 16, 16, 2, 1, DDD.GN_SNOW);

  // 路邊包袱：藍布包、打了個結；撿走後只剩一塊破布
  defObj(O.GN_PACK, 16, 16, 2, 1, DDD.GN_PACK);

  // 雪見草：雪地裡一株銀綠的小草，開白色星花
  defObj(O.GN_SNOWHERB, 16, 16, 2, 1, DDD.GN_SNOWHERB);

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
