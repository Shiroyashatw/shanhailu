'use strict';
/* V2-KC 小地點模板：物件 810–839 的定義與貼圖。規則在 sites.js。
 * 畫法照 art.js（俯視、16×16、左上受光、外框 OUT）。棚子不畫頂：四根柱子（sites.js 在柱子之間補半透的草簷、地上補陰影），裡面的東西看得到。 */
Object.assign(O, { ST_POST: 810, ST_DRY: 811, ST_HBASK: 812, ST_STOVE: 813, ST_CART: 814, ST_ORE: 815, ST_SALT: 816, ST_BUNS: 817, ST_POT: 818, ST_LTAB: 819,
  ST_HIDE: 820, ST_TRAPS: 821, ST_BOW: 822, ST_CAGE: 823, ST_FEED: 824, ST_WHIP: 825, ST_JARS: 826, ST_HANG: 827, ST_FIRE: 828, ST_NICHE: 829,
  ST_CENSER: 830, ST_OFFER: 831, ST_ARROW: 832, ST_STAKE: 833, ST_STELE: 834, ST_MISTPOST: 835, ST_PICK: 836, ST_BROKEN: 837 });
(function () {
  const d = (id, n, b, l, t) => { ODEF[id] = { n, b: !!b, s: false, l: l || 0, t: t || '' }; };
  d(O.ST_POST, '棚柱', 1, 0, '一根削過皮的木柱，頂上綁著幾把茅草，草簷搭在柱子之間。');
  d(O.ST_DRY, '晾藥架', 1, 0, '竹架上一層層攤著切好的草藥，風一吹滿棚子都是藥味。');
  d(O.ST_HBASK, '藥簍', 1, 0, '兩個竹簍，簍口塞滿了帶土的草根。');
  d(O.ST_STOVE, '小爐', 1, 1.6, '泥糊的小爐子，上面坐著一只熬藥的陶罐，咕嘟咕嘟冒泡。');
  d(O.ST_CART, '礦車', 1, 0, '輪子歪了一個的礦車，車斗裡還有半車赤紅的碎礦。');
  d(O.ST_ORE, '礦堆', 1, 0, '從廢礦裡背出來的碎礦，按成色分了堆。');
  d(O.ST_SALT, '鹽袋', 1, 0, '麻袋口紮著繩子，有一袋破了口，灑出一撮粗鹽。');
  d(O.ST_BUNS, '餅籮', 1, 0, '竹籮裡疊著烙好的乾餅，用布蓋著保暖。');
  d(O.ST_POT, '大鍋', 1, 1.8, '一口大鐵鍋架在石頭上，鍋裡的粥稀得照得見人。');
  d(O.ST_LTAB, '長桌', 1, 0, '幾塊木板拼成的長桌，上面擺著缺口的碗。');
  d(O.ST_HIDE, '獸皮架', 1, 0, '木框上繃著一張剛刮過的皮，還帶著血腥味。');
  d(O.ST_TRAPS, '夾子堆', 1, 0, '一堆生鏽的捕獸夾，鋸齒上還卡著毛。');
  d(O.ST_BOW, '弓架', 1, 0, '架上掛著幾張獵弓和一筒箭，弓弦都鬆著。');
  d(O.ST_CAGE, '獸籠', 1, 0, '粗木條綁成的籠子，裡面的東西盯著你看。');
  d(O.ST_FEED, '餵食槽', 1, 0, '挖空的木槽裡丟著帶骨的生肉，蒼蠅嗡嗡地繞。');
  d(O.ST_WHIP, '鞭架', 1, 0, '木樁上掛著幾條皮鞭和套索，鞭梢磨得發白。');
  d(O.ST_JARS, '陶罐', 1, 0, '幾只封了口的陶罐，罐身摸上去是溫的。有一只在動。');
  d(O.ST_HANG, '吊著的乾草', 1, 0, '橫桿上吊著一串串發黑的藤和草，聞起來有點甜。');
  d(O.ST_FIRE, '小火', 1, 1.4, '幾塊石頭圍著一小堆火，火上烤著什麼。');
  d(O.ST_NICHE, '石龕', 1, 0, '');
  d(O.ST_CENSER, '香爐', 1, 0, '');
  d(O.ST_OFFER, '供品', 1, 0, '石台上擺著兩個饅頭、一碗清水。饅頭上落了灰。');
  d(O.ST_ARROW, '刻著箭頭的石頭', 1, 0, '');
  d(O.ST_STAKE, '獸道口的斷樁', 1, 0, '');
  d(O.ST_STELE, '刮花的界碑', 1, 0, '');
  d(O.ST_MISTPOST, '霧邊的石樁', 1, 0, '');
  d(O.ST_PICK, '小點', 1, 0, '');
  d(O.ST_BROKEN, '撞歪的柵欄', 1, 0, '柵欄被撞歪了一角，木條斷了好幾根，還沒修好。');
})();

function buildSiteSprites() {
  const sh = (g, x, y, w) => { R(g, 'rgba(20,16,30,.2)', x + 1, y - 1, w - 2, 1); R(g, 'rgba(20,16,30,.26)', x, y, w, 2); };
  const WD = ['#5a3a22', '#7a5232', '#9a6a42', '#b8885a'], TH = ['#7a6a3a', '#a08a4a', '#c0a85e', '#dcc880'], ST = ['#55555e', '#74747e', '#93939c', '#b4b4bc'];
  // 棚柱：一根木柱，頂上一把茅草
  defObj(O.ST_POST, 16, 28, 1, 1, DDD.ST_POST);
  // 晾藥架：兩根立柱、三層竹篩，篩上攤著綠的、褐的藥
  defObj(O.ST_DRY, 16, 22, 1, 1, DDD.ST_DRY);
  // 藥簍：兩個竹簍，草根冒出來
  defObj(O.ST_HBASK, 16, 15, 1, 1, DDD.ST_HBASK);
  // 小爐：泥爐、陶罐、爐口的火
  defObj(O.ST_STOVE, 16, 16, 1, 4, DDD.ST_STOVE);
  // 礦車：鐵皮車斗、兩個輪子、赤紅碎礦
  defObj(O.ST_CART, 16, 15, 1, 1, DDD.ST_CART);
  // 礦堆：赤石碎礦、幾塊灰石
  defObj(O.ST_ORE, 16, 12, 1, 1, DDD.ST_ORE);
  // 鹽袋：三個麻袋疊著，破口灑鹽
  defObj(O.ST_SALT, 16, 15, 1, 1, DDD.ST_SALT);
  // 餅籮：圓竹籮、布蓋一半、露出烙餅
  defObj(O.ST_BUNS, 16, 12, 1, 1, DDD.ST_BUNS);
  // 大鍋：石圈、鍋下的火、鍋裡的粥
  defObj(O.ST_POT, 16, 16, 1, 4, DDD.ST_POT);
  // 長桌：木板、桌腳、缺口的碗（左端、中段、右端）
  defObj(O.ST_LTAB, 16, 12, 3, 1, DDD.ST_LTAB);
  // 獸皮架：木框繃著一張皮
  defObj(O.ST_HIDE, 16, 22, 1, 1, DDD.ST_HIDE);
  // 夾子堆：三個捕獸夾，鋸齒朝上
  defObj(O.ST_TRAPS, 16, 11, 1, 1, DDD.ST_TRAPS);
  // 弓架：兩張弓、箭筒
  defObj(O.ST_BOW, 16, 22, 1, 1, DDD.ST_BOW);
  // 獸籠：木條籠，0 空、1 狼、2 山豬
  defObj(O.ST_CAGE, 16, 17, 3, 1, (g, v) => {
    sh(g, 0, 15, 16);
    R(g, '#4a3a2a', 1, 4, 14, 11);   // 籠底
    if (v === 1) { R(g, OUT, 3, 7, 10, 6); R(g, '#8e8c9a', 4, 8, 8, 4); R(g, '#b0aebb', 4, 8, 5, 1); R(g, OUT, 10, 5, 4, 4); R(g, '#8e8c9a', 11, 6, 2, 2); R(g, '#ffd84a', 12, 6, 1, 1); R(g, OUT, 10, 4, 1, 2); R(g, OUT, 13, 4, 1, 2); }
    if (v === 2) { R(g, OUT, 2, 7, 11, 7); R(g, '#6a4a32', 3, 8, 9, 5); R(g, '#8a6448', 3, 8, 6, 1); R(g, OUT, 11, 8, 4, 4); R(g, '#7a5a40', 12, 9, 2, 2); R(g, '#e8e0cc', 14, 10, 1, 1); R(g, '#3a2a1e', 5, 7, 5, 1); }
    R(g, OUT, 0, 2, 16, 3); R(g, WD[2], 1, 3, 14, 1);
    for (const x of [0, 4, 8, 12, 15]) R(g, WD[1], x, 4, 1, 11);   // 細木條，裡面的獸看得到
    R(g, OUT, 0, 4, 1, 11); R(g, OUT, 15, 4, 1, 11);
    R(g, OUT, 0, 14, 16, 2); R(g, WD[0], 1, 14, 14, 1);
    R(g, '#d8c8a0', 6, 3, 1, 2); R(g, '#d8c8a0', 9, 3, 1, 2);   // 綁繩
  });
  // 餵食槽：木槽、帶骨的肉
  defObj(O.ST_FEED, 16, 10, 1, 1, DDD.ST_FEED);
  // 鞭架：木樁、盤著的鞭子與套索
  defObj(O.ST_WHIP, 16, 22, 1, 1, DDD.ST_WHIP);
  // 陶罐：三只，封口、紫光
  defObj(O.ST_JARS, 16, 15, 1, 4, DDD.ST_JARS);
  // 吊著的乾草：橫桿、一串串發黑的藤與草
  defObj(O.ST_HANG, 16, 22, 1, 1, DDD.ST_HANG);
  // 小火：石圈、火
  defObj(O.ST_FIRE, 16, 12, 1, 2, DDD.ST_FIRE);
  // 石龕：疊石砌的小龕，裡面一尊小山神
  defObj(O.ST_NICHE, 16, 22, 1, 1, DDD.ST_NICHE);
  // 香爐：三足銅爐、插著香
  defObj(O.ST_CENSER, 16, 16, 1, 1, DDD.ST_CENSER);
  // 供品：石台、饅頭、清水
  defObj(O.ST_OFFER, 16, 12, 1, 1, DDD.ST_OFFER);
  // 刻著箭頭的石頭：大石頭，面上刻了三個箭頭
  defObj(O.ST_ARROW, 16, 16, 1, 1, DDD.ST_ARROW);
  // 獸道口的斷樁：泥地上一根斷樁，四周密密的蹄印
  defObj(O.ST_STAKE, 16, 14, 1, 1, DDD.ST_STAKE);
  // 刮花的界碑：碑面被刮過，碑腳壓一張黃紙
  defObj(O.ST_STELE, 16, 26, 1, 1, DDD.ST_STELE);
  // 霧邊的石樁：一根石樁綁著褪色紅布與一只鈴
  defObj(O.ST_MISTPOST, 16, 22, 1, 2, DDD.ST_MISTPOST);
  // 採集小點：0 止血草、1 清心葉、2 鐵礦、3 玄石、4 毒藤、5 蛭水窪、6 神骨堆、7 狼跡；+8 是採過的樣子；+16 採過、快補回來（冒芽、冒礦色，regrow.js）
  defObj(O.ST_PICK, 16, 14, 24, 1, DDD.ST_PICK);
  // 撞歪的柵欄：斷了的木條、歪掉的樁
  defObj(O.ST_BROKEN, 16, 14, 1, 1, DDD.ST_BROKEN);
}
