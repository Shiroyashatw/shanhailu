'use strict';
/* V2-SD 各地的節的畫（物件 1220–1229，fest_local.js）：節攤（0 開窯餅紅棚、1 香囊綠棚、2 炙肉皮棚、3 小旗黑白棚）、開窯的火（紅布、火盆）、煤筐、
 * 旗（0 合獸門灰旗、1 紅幡）、秤架、獵物架、藥堆（綠煙，兩格）、門口的蠱草、蠱草叢、觀禮的木欄；物品小圖（8×8）。畫法照 art.js（俯視、16 格、左上受光）。 */
function buildFestlocSprites() {
  const shadow = (g, x, y, w) => { R(g, 'rgba(20,16,30,.2)', x + 1, y, w - 2, 1); R(g, 'rgba(20,16,30,.26)', x, y + 1, w, 1); };
  const wood = ['#4a3322', '#6e4a33', '#8a6145', '#a87a54'], red = ['#5a2418', '#8f2a26', '#b8392f', '#d9584a'], grn = ['#2f4a2a', '#4a6a3a', '#6f8f4a', '#9aa852'];
  // 節攤：兩根柱撐一張條紋棚，攤上擺著那個節的貨
  const AW = [[red[2], '#d9b45a'], [grn[2], '#c8c86a'], ['#8a5c34', '#c99562'], ['#1c1c24', '#e8ecf2'], ['#4a6a8a', '#e6e2d6'], ['#c8a040', '#e8dcb0'], ['#5a5048', '#b9b2a3'], ['#7a3a2a', '#d9b45a']];
  defObj(O.FL_STALL, 16, 28, 33, 1, DDD.FL_STALL);
  // 開窯的火：窯口前一盆旺火，火盆前披一條紅布
  defObj(O.FL_FIRE, 16, 22, 1, 4, DDD.FL_FIRE);
  // 煤筐：三隻竹筐裝滿煤，一根扁擔靠在旁邊
  defObj(O.FL_COAL, 16, 16, 1, 1, XGD.FL_COAL);
  // 旗：0 合獸門（灰旗上一隻縫過的獸頭）、1 紅幡（寫著字）、2 祈雨的黃紙幡（綁柳枝）、3 破曉的旭日大旗，兩格會飄
  defObj(O.FL_FLAG, 16, 36, 4, 2, XGD.FL_FLAG);
  // 秤架：三根木頭搭成架子，吊一桿大秤，秤鉤上掛著一隻野兔
  defObj(O.FL_SCALE, 16, 32, 1, 1, XGD.FL_SCALE);
  // 獵物架：橫桿上吊著三塊肉與一張皮，各貼一張名牌
  defObj(O.FL_GAME, 16, 28, 1, 1, XGD.FL_GAME);
  // 藥堆：一堆草與艾燒著，冒綠煙（兩格飄）
  defObj(O.FL_SMOKE, 16, 34, 1, 2, XGD.FL_SMOKE);
  // 門口的蠱草：一根短竿上倒吊一把曬乾的草，綁紅繩
  defObj(O.FL_GUCAO, 16, 24, 1, 1, XGD.FL_GUCAO);
  // 蠱草叢：一叢細長的葉子，頂上幾點黃白的小花
  defObj(O.FL_GUBUSH, 16, 16, 1, 1, XGD.FL_GUBUSH);
  // 觀禮的木欄：兩根樁、兩道橫木
  defObj(O.FL_RAIL, 16, 18, 1, 1, DDD.FL_RAIL);
  // 秤台：兩格寬的木板台，三腳架吊一桿大秤，秤盤上一堆白鹽，台上疊著鹽袋、一本帳
  defObj(O.FL_SSCALE, 32, 34, 1, 4, CCD.FL_SSCALE);
  // 鹽擔：兩只竹筐裝滿粗鹽，扁擔橫在上面
  defObj(O.FL_SALTLOAD, 16, 16, 1, 1, XGD.FL_SALTLOAD);
  // 祈雨壇：夯土台、供桌上一碗清水、柳枝插在瓶裡、三炷香
  defObj(O.FL_RALTAR, 16, 26, 1, 2, XGD.FL_RALTAR);
  // 骨塔：兩格寬，枯枝與白骨一層層交疊成塔，塔頂一顆頭骨，底下燒著（三幀火）
  defObj(O.FL_BTOWER, 28, 44, 1, 3, (g, v, f) => {
    shadow(g, 0, 41, 28);
    R(g, OUT, 1, 34, 26, 8); R(g, '#3a2a22', 2, 35, 24, 5); R(g, '#5a3a22', 3, 35, 22, 1);
    for (let i = 0; i < 8; i++) { const y = 32 - i * 4, w = 24 - i * 3, x = 2 + Math.round(i * 1.5); R(g, OUT, x, y, w, 4);
      if (i % 2) { R(g, '#d8d0c0', x + 1, y + 1, w - 2, 2); R(g, '#f0e8d8', x + 1, y + 1, w - 4, 1); for (let k = x + 3; k < x + w - 2; k += 4) R(g, '#a8a090', k, y + 2, 1, 1); }
      else { R(g, wood[1], x + 1, y + 1, w - 2, 2); R(g, wood[2], x + 1, y + 1, w - 4, 1); } }
    R(g, OUT, 10, 0, 8, 6); R(g, '#e8e0d0', 11, 1, 6, 4); R(g, '#fff', 11, 1, 3, 1); R(g, '#2a2420', 12, 3, 1, 1); R(g, '#2a2420', 15, 3, 1, 1);   // 頭骨
    flame(g, 3, 35, f === 1, 1); flame(g, 11, 34, f !== 1, 1); flame(g, 19, 35, f === 2, 1); flame(g, 7, 30, f === 0, 0); flame(g, 17, 29, f === 2, 0);
  });
  // 祭桌：長桌、兩罈酒、一個豬頭、一碗血
  defObj(O.FL_QTABLE, 16, 20, 1, 1, XGD.FL_QTABLE);
  if (SEASON === 3) for (const id of [O.FL_SSCALE, O.FL_QTABLE, O.FL_STALL, O.FL_FLAG, O.FL_SCALE, O.FL_GAME, O.FL_RAIL]) for (const fs of OBJSPR[id].v) for (const c of fs) snowCap(c, id);
}
{ const br0 = buildRoadSprites; buildRoadSprites = function () { br0(); buildFestlocSprites(); }; }
for (const [id, c] of [[O.FL_STALL, '#c8a870'], [O.FL_FIRE, '#e8672e'], [O.FL_COAL, '#2a2830'], [O.FL_FLAG, '#b8392f'], [O.FL_SCALE, '#8a6145'], [O.FL_GAME, '#a8443a'],
  [O.FL_SMOKE, '#9aa852'], [O.FL_GUCAO, '#6f8f4a'], [O.FL_GUBUSH, '#6f8f4a'], [O.FL_RAIL, '#a87a54']]) ODEF[id].mini = c;

/* ---------- 物品小圖（8×8） ---------- */
Object.assign(ICONS, {
  fl_kcake: [['........', '..oooo..', '.oyyyyo.', 'oyywywyo', 'oyyrryyo', 'oywyyyyo', '.oyyyyo.', '..oooo..'], { y: '#e8c48a', w: '#f6ecd0', r: '#b8392f' }],
  fl_jerky: [['........', '.....oo.', '....orro', '...orrro', '..orrro.', '.orrro..', 'orrro...', '.oo.....'], { r: '#a8443a' }],
  fl_bhflag: [['h.......', 'hoooooo.', 'hkkkkko.', 'hkwkwko.', 'hkwwwko.', 'hkkkko..', 'hoooo...', 'h.......'], { h: '#a87a54', k: '#1c1c24', w: '#e8ecf2' }],
  fl_sachet: [['...rr...', '...rr...', '..oooo..', '.oggggo.', 'oggyyggo', 'oggyyggo', '.oggggo.', '..oooo..'], { r: '#b8392f', g: '#6f8f4a', y: '#e8c870' }],
  fl_gucao: [['..y..y..', '..g.yg..', '.gg.g.g.', '..gGg.g.', '...gGg..', '...rr...', '...gg...', '..g..g..'], { g: '#6f8f4a', G: '#9aa852', y: '#e6e0a0', r: '#b8392f' }],
  fl_hen: [['...rr...', '..orro..', '.owwwo..', '.owywwoo', '..owwwwo', '..owwwo.', '...y.y..', '...y.y..'], { w: '#e8e0d0', r: '#b8392f', y: '#d9a040' }],
  fl_water: [['........', '........', 'oooooooo', 'owbbbbwo', '.owwwwo.', '.owwwwo.', '..oooo..', '........'], { w: '#c8c0b0', b: '#8ab0d0' }],
  fl_hunxiang: [['.w..w...', '.w.w..w.', '..w..w..', '.rr.rr.r', '.bb.bb.b', '.bb.bb.b', '.bb.bb.b', 'oooooooo'], { w: '#d8d0c0', r: '#e8672e', b: '#8a6145' }],
  fl_qijiu: [['..rrrr..', '..oooo..', '.obbbbo.', 'obbBbbbo', 'obbrrbbo', 'obbbbbbo', '.obbbbo.', '..oooo..'], { b: '#6a4a2e', B: '#8a6a44', r: '#b8392f' }],
  fl_trapmap: [['........', 'oooooooo', 'owwwwwwo', 'owbwwrwo', 'owwbwwwo', 'owwwbbwo', 'owwwwwwo', 'oooooooo'], { w: '#e6dcc0', b: '#5a4a3a', r: '#b8392f' }]
});
