'use strict';
/* V2-CB 動態地點與路上的事的畫：破帳、破旗、營火（借 camp.js 的營火圖）、騾車、布幡、獸窩、裂開的洞口、殘石、燒黑的樑柱、瓦礫、地窖口、
 * 野壇（石壇綁紅布條）、翻倒的鏢車、小地城的出口與下樓梯（借 art_dun.js 的樓梯圖）。
 * 畫法照 art.js（俯視、16×16、左上受光、外框 OUT）。色調跟灰窯原：褪色的麻布、焦褐的木頭、灰石、一點暗紅。
 * 物件編號 190–209（V2-CB）。寬兩格的（騾車、獸窩、鏢車）右邊那格放 O.WIDE。 */
Object.assign(O, { DTENT: 190, DFLAG: 191, DFIRE: 192, DCART: 193, DBANNER: 194, DDEN: 195, DHOLE: 196, DSTONE: 197, DBEAM: 198, DRUBBLE: 199,
  DCELLAR: 200, DALTAR: 201, DESCORT: 202, DYUP: 203, DYDN: 204 });
(function () {
  const d = (id, n, b, t) => { ODEF[id] = { n, b: !!b, s: false, l: 0, t: t || '' }; };
  d(O.DTENT, '破帳', 1, '補了又補的麻布帳，裡頭一股汗酸和劣酒的味道。'); d(O.DFLAG, '破旗', 1, '竹竿上綁著一面撕爛的旗，看不出原本是誰家的。');
  d(O.DFIRE, '營火', 1, '一堆沒人顧的營火，柴是從路邊拆來的籬笆。'); d(O.DCART, '騾車', 1, '篷布掀了一半的騾車，車上堆著貨箱。');
  d(O.DBANNER, '布幡', 1, '布幡上寫著「遊方百貨」，邊角都被風扯毛了。'); d(O.DDEN, '獸窩', 1, '草和枯枝胡亂堆起來的窩，裡頭全是獸毛和啃剩的骨頭。');
  d(O.DHOLE, '裂開的洞口', 0); d(O.DSTONE, '殘石', 1, '刻過字的石頭，字已經磨平了。'); d(O.DBEAM, '燒黑的樑柱', 1, '燒得只剩一截的樑柱，一碰就掉炭渣。');
  d(O.DRUBBLE, '瓦礫', 0, '碎瓦和燒焦的木片。'); d(O.DCELLAR, '地窖口', 0); d(O.DALTAR, '野壇', 1);
  d(O.DESCORT, '翻倒的鏢車', 1, '鏢車翻在路邊，車輪還在空轉，鏢旗折成兩截。'); d(O.DYUP, '出口', 0); d(O.DYDN, '下樓梯', 0);
})();

function buildDynSprites() {
  const shadow = (g, x, y, w) => { R(g, 'rgba(20,16,30,.2)', x + 1, y - 1, w - 2, 1); R(g, 'rgba(20,16,30,.24)', x, y, w, 2); R(g, 'rgba(20,16,30,.2)', x + 1, y + 2, w - 2, 1); };
  const CLOTH = ['#5e5240', '#8a7a5a', '#a8966a', '#c2b084'], WOOD = ['#3e2a1a', '#5a3c24', '#7a5434', '#9a6e44'];
  // 破帳：斜的麻布、中間撐一根杆子、門簾半開、有補丁和一道裂口
  defObj(O.DTENT, 20, 20, 2, 1, XGD.DTENT);
  // 破旗：竹竿、撕成條的灰紅旗，風吹兩格
  defObj(O.DFLAG, 16, 26, 1, 2, XGD.DFLAG);
  // 營火：camp.js 的營火圖（換季會重畫，所以用取值的方式指過去）；光在 dyn.js 加進 LIGHTS
  Object.defineProperty(OBJSPR, O.DFIRE, { configurable: true, get: () => OBJSPR[O.CAMPFIRE] });
  // 騾車：兩格寬，篷車＋貨箱，車轅朝左
  defObj(O.DCART, 32, 20, 2, 1, CCD.DCART);
  OBJSPR[O.DCART].ox = 0;
  // 布幡：竹竿挑著直幅布，上頭三個墨點代字
  defObj(O.DBANNER, 16, 28, 2, 2, XGD.DBANNER);
  // 獸窩：兩格寬，壓扁的草窩、中間一個黑洞，邊上骨頭和毛
  defObj(O.DDEN, 32, 18, 2, 1, XGD.DDEN);
  OBJSPR[O.DDEN].ox = 0;
  // 裂開的洞口：地面塌下一個黑口（比一格大，蓋過四周的草），邊緣翻起的土石、往外裂的縫
  defObj(O.DHOLE, 26, 22, 1, 1, XGD.DHOLE);
  OBJSPR[O.DHOLE].oy = -3;
  // 殘石：歪著的刻字石，兩種
  defObj(O.DSTONE, 16, 18, 2, 1, XGD.DSTONE);
  // 燒黑的樑柱：斜插在地上的焦木，頂端炭化裂開
  defObj(O.DBEAM, 16, 22, 2, 1, XGD.DBEAM);
  // 瓦礫：燒黑的地（整格，相鄰幾格連成一片焦土）上散著碎瓦、焦木片、灰（走得過）
  const scorch = (g, v) => {
    R(g, 'rgba(38,28,26,.62)', 0, 0, 16, 16);   // 燒過的屋基：相鄰幾格接成一整片
    for (let i = 0; i < 7; i++) R(g, i % 2 ? 'rgba(120,112,112,.45)' : 'rgba(20,14,14,.5)', (h2(i, v, 498) * 14) | 0, (h2(i, v, 499) * 15) | 0, 2 + (i % 2), 1);
  };
  defObj(O.DRUBBLE, 16, 16, 3, 1, XGD.DRUBBLE);
  // 地窖口：焦土上一塊掀開的木板蓋，底下黑的
  defObj(O.DCELLAR, 16, 16, 1, 1, XGD.DCELLAR);
  // 野壇：三層疊石的壇（比一格大），頂上香爐插著香，壇面鋪紅布、四角垂紅布條，風吹兩格；兩邊插竹竿掛紅布條
  defObj(O.DALTAR, 28, 30, 1, 4, CCD.DALTAR);
  // 翻倒的鏢車：兩格寬。車身側翻、車板朝外，一個輪子翹在半空（兩格轉動），另一個脫了軸倒在地上；
  // 鏢箱摔開、箱蓋翻在後面，銀錠、銅錢、一匹紅綢散了一地；鏢旗連桿折斷
  defObj(O.DESCORT, 32, 22, 1, 4, CCD.DESCORT);
  OBJSPR[O.DESCORT].ox = 0;
  // 小地城的出口、下樓梯：借古窯的樓梯圖
  Object.defineProperty(OBJSPR, O.DYUP, { configurable: true, get: () => OBJSPR[O.DSTAIR_OUT] });
  Object.defineProperty(OBJSPR, O.DYDN, { configurable: true, get: () => OBJSPR[O.DSTAIR_DN] });
}
buildDynSprites();
