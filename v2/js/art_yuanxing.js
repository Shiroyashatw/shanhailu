'use strict';
/* 第 42 批 2B 遠行榜的畫（物件 7960–7979）：遠行榜（跟委託榜同一個樣子的木板，多一支斜靠的行杖、板角掛一雙草鞋）、
 * 「尋」的東西（上一隊留在地城某一層的木牌、行囊、信物）。規則在 yuanxing.js。畫法照 art.js（俯視、16×16、左上受光、外框 OUT、不畫屋頂）。 */
Object.assign(O, { YX_BOARD: 7960, YX_CACHE: 7961 });
ODEF[O.YX_BOARD] = { n: '委託榜', b: true, s: false, l: 0, t: '' };
ODEF[O.YX_CACHE] = { n: '上一隊留下的東西', b: true, s: false, l: 0, t: '' };
const YX_CACHE_V = { tag: 0, pack: 1, token: 2 };
(function buildYxSprites() {
  const sh = (g, x, y, w) => { R(g, 'rgba(20,16,30,.2)', x + 1, y - 1, w - 2, 1); R(g, 'rgba(20,16,30,.24)', x, y, w, 2); };
  // 遠行榜：委託榜的高木板（art.js O.BOARD），板頂一條青色布帶；右邊斜靠一支行杖（杖頭掛個葫蘆），左下角繩子吊一雙草鞋。v1：有沒看過的新狀，插一面小旗
  defObj(O.YX_BOARD, 16, 31, 2, 1, DDD.YX_BOARD);
  // 上一隊留下的東西：0 插在地上的記路木牌、1 一只捆好的行囊、2 一塊繫著紅繩的信物
  defObj(O.YX_CACHE, 16, 18, 3, 2, DDD.YX_CACHE);
})();
