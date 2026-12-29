'use strict';
/* V2-M3 成親的東西（docs/specs/batch52/b52_M3.md）：物件代號與說明、一對玉佩、你那一塊。script 行排在 tune50_eco.js 之前（道具要先登記）。
 * 畫在 art_wed.js，玩法在 wed.js。物件 9980–9988。 */
Object.assign(O, { HUN_SILK: 9980, HUN_LAMP: 9981, HUN_TABLE: 9982, HUN_MAT: 9983, HUN_DOOR: 9984, HUN_ALTAR: 9985, HUN_PART: 9986, HUN_POST: 9987 });
for (const [id, n, b, mini, t] of [
  [O.HUN_SILK, '喜綢', 1, '#d8483c', '竹竿上綁著一朵大綢花，兩條帶子垂下來，風一吹就飄。'], [O.HUN_LAMP, '喜燈', 1, '#f8c860', '喜事才掛的圓燈，燈面上貼著兩個套在一起的圈。'],
  [O.HUN_TABLE, '喜桌', 1, '#e07a4a', '桌上堆著喜餅、果子，一壺酒，幾個小杯子。'], [O.HUN_MAT, '喜毯', 0, '#c8403a'], [O.HUN_DOOR, '門口的綢花', 0, '#d8483c'],
  [O.HUN_ALTAR, '行禮的地方', 1, '#f0c050'], [O.HUN_PART, '行禮的地方', 1, '#f0c050'], [O.HUN_POST, '彩帶樁', 1, '#f0b83a']
]) ODEF[id] = { n, b: !!b, s: false, l: 0, t: t || '', mini };
Object.assign(ITEMS, {
  hun_pei: { n: '一對玉佩', t: 'valuable', v: 60, w: 0, ic: 'hun_pei', desc: '一塊玉剖成兩半磨的，合起來是一個圓。提親的時候一人一塊。' },
  hun_yu: { n: '半圓玉佩', t: 'valuable', v: 30, w: 0, ic: 'hun_yu', slot: 'amulet', desc: '一對裡你的那一塊。另一塊在那個人身上。' }
});
