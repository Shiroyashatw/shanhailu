'use strict';
/* 第 38 批 8D 南山的宅子：當地家具八樣的畫、青丘的淺木地。規則與宅地在 home_nanshan.js。
 * 編號：物件 6900–6919、地面 410–419（api_8A.md 分給 8D 的段）。寬的家具從左下那格往右、往上畫（ox 0）。 */
Object.assign(O, { HM_QQ_SCREEN: 6900, HM_QQ_JADE: 6901, HM_YZ_HEARTH: 6902, HM_YZ_CLOTH: 6903, HM_GY_RACK: 6904, HM_GY_DIAL: 6905, HM_ZN_COUCH: 6906, HM_ZN_DRUM: 6907 });
Object.assign(G, { HM_LWOOD: 410, HM_REDE: 411 });   // 青丘：淺木地；炎州：夯實的赤土地
Object.assign(GC, { [G.HM_LWOOD]: '#c8a678', [G.HM_REDE]: '#8a4630' });
{ const d0 = drawGround; drawGround = function (g, t, px, py, tx, ty, nb) {
  if (t === G.HM_LWOOD) { woodFloor(g, px, py, tx, ty); R(g, 'rgba(255,236,200,.34)', px, py, 16, 16); return; }
  if (t !== G.HM_REDE) return d0(g, t, px, py, tx, ty, nb);
  const C = ['#7a3e2a', '#8a4630', '#965036', '#a65c3e'];   // 赤土：四階雜點、偶爾一顆黑石子
  for (let j = 0; j < 16; j += 2) for (let i = 0; i < 16; i += 2) { const r = h2(tx * 8 + (i >> 1), ty * 8 + (j >> 1), 4101); R(g, r > .97 ? '#2e2424' : C[r * 4 | 0], px + i, py + j, 2, 2); }
}; }

function hmNsSprites() {
  const sh = (g, x, y, w) => { R(g, 'rgba(20,16,30,.2)', x + 1, y - 1, w - 2, 1); R(g, 'rgba(20,16,30,.26)', x, y, w, 2); };
  const WD = ['#3d2a3a', '#6e4a33', '#8a6145', '#a87a52', '#c99a68'];
  // 狐面屏風（青丘）：三扇白紙屏，深色木框，中間那扇畫一張白底紅紋的狐面。佔左右兩格
  defObj(O.HM_QQ_SCREEN, 32, 28, 1, 1, DDD.HM_QQ_SCREEN);
  OBJSPR[O.HM_QQ_SCREEN].ox = 0;
  // 青丘玉擺件：紫檀小座上一塊青玉，雕成蜷著的九尾狐（尾巴一層層）
  defObj(O.HM_QQ_JADE, 16, 20, 1, 4, DDD.HM_QQ_JADE);
  // 火塘（炎州）：一圈黑火山石，裡頭燒著炭，上面吊一口小鐵鍋
  defObj(O.HM_YZ_HEARTH, 16, 22, 1, 4, DDD.HM_YZ_HEARTH);
  // 火浣布掛毯（炎州）：木架上掛一幅灰白的火浣布，織著火焰紋，下襬一排流蘇。佔左右兩格
  defObj(O.HM_YZ_CLOTH, 32, 30, 1, 4, DDD.HM_YZ_CLOTH);
  OBJSPR[O.HM_YZ_CLOTH].ox = 0;
  // 弓架（甘淵）：兩根立柱、三道橫木、木釘，空著（擺弓的功能 8B 接）
  defObj(O.HM_GY_RACK, 16, 28, 1, 1, DDD.HM_GY_RACK);
  // 日晷石（甘淵）：一塊打平的崖石，上面刻一圈時辰、插一根銅針
  defObj(O.HM_GY_DIAL, 16, 20, 1, 1, DDD.HM_GY_DIAL);
  // 藤榻（鎮南城）：0 橫放（左右兩格），1 直放（上下兩格）。藤編的榻面、矮腳、一邊扶手、一個靠枕
  const RT = ['#6a4a28', '#8a6a3a', '#b08a4e', '#d0aa6a', '#e8c88a'];
  defObj(O.HM_ZN_COUCH, 32, 34, 2, 1, DDD.HM_ZN_COUCH);
  OBJSPR[O.HM_ZN_COUCH].ox = 0;
  // 銅鼓（鎮南城）：矮腳上一面青銅鼓，鼓面中間一顆太陽紋、一圈蛙
  defObj(O.HM_ZN_DRUM, 16, 20, 1, 1, DDD.HM_ZN_DRUM);
}
{ const b0 = buildObjSprites; buildObjSprites = function () { b0(); hmNsSprites(); }; }
