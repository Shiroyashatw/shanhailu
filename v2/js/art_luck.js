'use strict';
/* V2-WD 奇遇的悟處：物件 1440–1479 的定義與貼圖。規則在 skill_luck.js。
 * 悟處平常跟四周的東西長得一樣（名字也是普通的「墓碑」「老樹」），變體 1＝走近了（三格，探幽／追蹤／鑑物 40 起六格）才看得出的那一點：
 *   刀痕的亮口、錘印的反光、箭頭的鏽光、蛇蛻的鱗光、白花的微光、壁畫的顏料、焦木裂口的火星、裂口邊的紅光。兩格動畫：那一點一明一暗。
 * 地城的兩處（窯壁錘印、祭窟壁畫）不是物件：牆還是牆（O.DWALL），skill_luck.js 包 drawObj 在牆面上疊 WD_WALL_ART 的圖。 */
Object.assign(O, { WD_STELE: 1440, WD_ARROW: 1441, WD_SLOUGH: 1442, WD_FLOWER: 1443, WD_CHAR: 1444, WD_RIFT: 1445, WD_PUDDLE: 1446, WD_LADLE: 1447 });
(function () {
  const d = (id, n, t, mini) => { ODEF[id] = { n, b: true, s: false, l: 0, t, mini }; };
  d(O.WD_STELE, '墓碑', '一塊沒有字的舊墓碑，從中間裂成兩半。', '#8a8678');   // 跟亂葬崗的墓碑同色（那些上小地圖）
  d(O.WD_ARROW, '塌下來的夯土', '烽燧頂上塌下來的一大塊夯土，裂成幾瓣。');
  d(O.WD_SLOUGH, '枯樹', '樹早死了，枝上垂著一條灰白的東西，風一吹晃一下。');
  d(O.WD_FLOWER, '草叢', '一叢貼著水面長的草。');
  d(O.WD_CHAR, '焦樹', '一棵被雷劈過的樹，從頂上裂到腰，焦黑的。', '#2c5f38');
  d(O.WD_RIFT, '裂口邊的石頭', '裂口邊緣一塊探出去的石頭，底下就是紅霧。');
  d(O.WD_PUDDLE, '水坑', '退水留下的一灘泥水，裡頭有東西在撲騰。');
  d(O.WD_LADLE, '大粥鍋', '施粥棚臨時多架的一口鍋。');
})();

// 地城牆面上的兩幅（16×16，疊在牆面那一格；v：0 遠、1 近）
const WD_WALL_ART = {};
function wdArt() {
  const sh = (g, x, y, w) => { R(g, 'rgba(20,16,30,.2)', x + 1, y - 1, w - 2, 1); R(g, 'rgba(20,16,30,.26)', x, y, w, 2); };
  const ST = ['#6a665a', '#8a8678', '#a8a496', '#c4c0b0'];   // 瘴澤墓碑的石色（art_zhangze.js ZZ_TOMB）
  // 劈開的墓碑：一塊石碑從頂上直劈到底，兩半往外歪；近看刀口是平的、亮的
  defObj(O.WD_STELE, 16, 20, 2, 2, DDD.WD_STELE);
  // 塌下來的夯土：裂成三瓣的土塊，石縫裡斜插著一支舊箭；近看箭頭有鏽光
  defObj(O.WD_ARROW, 16, 16, 2, 2, DDD.WD_ARROW);
  // 掛著蛇蛻的枯樹：瘴澤的枯樹（art_zhangze.js ZZ_DEADTREE）右邊那根枝上垂下一條比人還長的灰白蛇蛻；近看鱗紋泛光
  const zt = OBJSPR[O.ZZ_DEADTREE];
  defObj(O.WD_SLOUGH, 22, 34, 2, 4, CCD.WD_SLOUGH);
  // 瘴裡的白花：貼水的黑綠草叢裡一朵白花；近看花瓣有一點微光
  defObj(O.WD_FLOWER, 16, 14, 2, 2, DDD.WD_FLOWER);
  // 雷劈焦的樹：從頂上裂到腰，兩半焦黑往外張；近看裂口裡還有一點紅
  defObj(O.WD_CHAR, 24, 32, 2, 4, CCD.WD_CHAR);
  // 裂口邊的石頭：探出去的一片石唇，底下透紅；近看裂縫裡紅光一明一暗
  defObj(O.WD_RIFT, 16, 14, 2, 2, DDD.WD_RIFT);
  // 退水的坑：一灘泥水，一條魚翻著白肚撲騰（兩格：尾巴甩一下）
  defObj(O.WD_PUDDLE, 16, 12, 2, 2, DDD.WD_PUDDLE);
  // 施粥棚多架的一口鍋（掌杓）
  defObj(O.WD_LADLE, 16, 16, 1, 2, DDD.WD_LADLE);
  // 地城牆面：窯壁上一排錘印（磚面上一排圓凹，近看凹底發亮）、祭窟最底的壁畫（褪色的人形一列，近看顏料還在）
  const wall = (draw) => [0, 1].map(v => [0, 1].map(f => { const [c, g] = mkc(16, 16); draw(g, v, f); return c; }));
  WD_WALL_ART.kiln = wall((g, v, f) => {
    for (const x of [2, 6, 10]) { R(g, 'rgba(20,10,8,.55)', x, 7, 3, 3); R(g, 'rgba(255,220,180,.12)', x, 7, 3, 1); }
    R(g, 'rgba(20,10,8,.45)', 13, 8, 2, 2);
    if (v) for (const x of [2, 6, 10]) R(g, f ? 'rgba(255,214,150,.85)' : 'rgba(220,170,110,.6)', x + 1, 8, 1, 1);
  });
  WD_WALL_ART.mural = wall((g, v, f) => {
    R(g, 'rgba(40,30,30,.35)', 1, 2, 14, 12);
    const c = v ? (f ? '#c86a4a' : '#a8563a') : 'rgba(120,90,80,.5)', c2 = v ? '#4a7a8a' : 'rgba(80,90,90,.45)';
    for (const x of [3, 7, 11]) { R(g, c, x, 5, 2, 2); R(g, c, x, 7, 2, 4); R(g, c2, x - 1, 8, 1, 2); }   // 一列跪著的人
    R(g, c2, 2, 12, 12, 1); if (v) { R(g, '#e8c45a', 7, 3, 2, 1); if (f) R(g, '#fff0b0', 8, 3, 1, 1); }   // 上頭一點金：神墜那道光
  });
}
