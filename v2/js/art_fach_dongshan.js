'use strict';
/* 第 39 批 9M 東山與海內海外的勢的畫（物件 7510–7559）：青龍營門的水紋柱、萬神教神木下的布條燈繩、千機閣的大風車與銅地上的齒輪、
 * 換骨樓巨像腳下的冷燈、黑水總壇前的黑篷船與水紋燈；事件的擺設（淹水、神轎、考桌、沙包、賬箱、線索、十三號的門縫、空水桶）。
 * 規則與擺放在 fach_dongshan.js。畫法照 art.js（俯視、16×16、左上受光、外框 OUT、不畫屋頂）。 */
Object.assign(O, { FDM_PILLAR: 7510, FDM_RIBLINE: 7511, FDM_MILL: 7512, FDM_GEAR: 7513, FDM_SSLAMP: 7514, FDM_BOAT: 7515, FDM_WLAMP: 7516, FDM_FLOOD: 7517,
  FDM_PALAN: 7518, FDM_DESK: 7519, FDM_SANDBAG: 7520, FDM_CHEST: 7521, FDM_CLUE: 7522, FDM_DOOR13: 7523, FDM_BUCKET: 7524, FDM_FOOT: 7525 });
(function () {
  const d = (id, n, b, l, t) => { ODEF[id] = { n, b: !!b, s: false, l: l || 0, t: t || '' }; };
  d(O.FDM_PILLAR, '青龍水紋柱', 1, 2.2, '營門兩側的石柱，柱身刻著一圈一圈的水紋，柱頂一個龍首。青龍軍說：水往低處走，兵往前頭站。');
  d(O.FDM_RIBLINE, '布條燈繩', 1, 2.4, '兩根竹竿拉一條繩，繩上掛滿五色布條，中間一盞油紙燈。每一條布都是一個人的願，風一吹就嘩嘩響。');
  d(O.FDM_MILL, '千機大風車', 1, 0, '千機閣的大風車，四片帆布葉子，帶著塔裡的齒輪轉。全城的發條燈、報時的木人都靠它上弦。');
  d(O.FDM_GEAR, '銅地上的齒輪', 0, 0, '嵌在銅地裡的齒輪，慢慢轉著，底下連著總閣的機關。');
  d(O.FDM_SSLAMP, '巨像腳下的冷燈', 1, 3.2, '白石雕的燈台，燒的是魚油摻白粉，火是青白色的，不暖。夜裡巨像的臉就被照得更白。');
  d(O.FDM_BOAT, '黑篷船', 1, 0, '黑水盟的船，船篷漆成黑色，夜裡看不見。船頭一盞小燈，半夜點賬時一條一條亮起來。');
  d(O.FDM_WLAMP, '水紋燈', 1, 2.6, '黑水盟的燈：燈罩是青玻璃，上面描著三道水紋，照出來的光是青綠色的。');
  d(O.FDM_FLOOD, '淹水的街', 1, 0, '渠堤潰了口，水漫到街上，沒過膝蓋。過幾天水退了才走得過。');
  d(O.FDM_PALAN, '神轎', 1, 0, '兩根竹槓抬著一座小龕，龕裡是新迎來的神位，轎頂綁滿五色布條。');
  d(O.FDM_DESK, '矮桌', 1, 0, '');
  d(O.FDM_SANDBAG, '沙包', 1, 0, '裝滿河沙的麻袋，一包要兩個人抬。');
  d(O.FDM_CHEST, '賬箱', 1, 0, '黑漆的木箱，封口貼著一道水紋封條。各地的賬都裝在裡面。');
  d(O.FDM_CLUE, '可疑的痕跡', 1, 0, '');
  d(O.FDM_DOOR13, '十三號的門縫', 1, 2.2, '封死的十三號那塊白石，今晚裂開一道縫，裡頭透出青白的光。');
  d(O.FDM_BUCKET, '空水桶', 1, 0, '藥浴堂的水桶，一個個倒扣著。');
  d(O.FDM_FOOT, '千機大風車', 1, 0, '千機閣的大風車，塔腳的石頭打磨得很光。');
})();
const FDM_DESK_V = { exam: 0, tax: 1 }, FDM_CLUE_V = { step: 0, scrap: 1 };
(function buildFmSprites() {
  const sh = (g, x, y, w) => { R(g, 'rgba(20,16,30,.2)', x + 1, y - 1, w - 2, 1); R(g, 'rgba(20,16,30,.24)', x, y, w, 2); };
  const dot = (g, c, x, y) => R(g, c, Math.round(x), Math.round(y), 1, 1);
  // 青龍水紋柱：青石柱身刻水紋（兩格：紋路裡的水光往上走），柱頂龍首，額下一顆青珠夜裡發光
  defObj(O.FDM_PILLAR, 16, 52, 1, 2, (g, v, f) => {
    sh(g, 2, 50, 12); R(g, OUT, 2, 44, 12, 7); R(g, '#5a6a66', 3, 45, 10, 5); R(g, '#7a8a84', 3, 45, 10, 1);   // 座
    R(g, OUT, 4, 12, 8, 33); R(g, '#2e6a5a', 5, 13, 6, 31); R(g, '#4a8a74', 5, 13, 2, 31); R(g, '#1e4a40', 10, 13, 1, 31);
    for (let y = 16; y < 44; y += 5) { const o = (y / 5 + f) % 2; R(g, '#a8e0c8', 5 + o, y, 2, 1); R(g, '#a8e0c8', 7 + o, y + 1, 2, 1); R(g, '#a8e0c8', 9 - o, y + 2, 1, 1); }
    R(g, f ? '#d8fff0' : '#a8e0c8', 6, 14 + ((f * 13) % 28), 1, 3);   // 水光
    R(g, OUT, 2, 4, 12, 9); R(g, '#3a7a66', 3, 5, 10, 7); R(g, '#5a9a84', 3, 5, 10, 1);   // 龍首
    R(g, OUT, 1, 7, 3, 3); R(g, '#3a7a66', 1, 8, 2, 1); R(g, OUT, 12, 7, 3, 3); R(g, '#3a7a66', 13, 8, 2, 1);   // 兩側的鬚
    R(g, '#e8d070', 4, 7, 2, 1); R(g, '#e8d070', 10, 7, 2, 1); R(g, OUT, 5, 1, 2, 4); R(g, OUT, 9, 1, 2, 4);   // 眼、角
    R(g, OUT, 6, 11, 4, 3); R(g, f ? '#c8fff0' : '#8af0c8', 7, 11, 2, 2);   // 青珠
  });
  // 布條燈繩：兩根竹竿、一條下垂的繩、五色布條（v1 起風擺得大）、中間一盞燈
  defObj(O.FDM_RIBLINE, 32, 40, 2, 4, CCD.FDM_RIBLINE);
  // 千機大風車：石塔、銅齒輪、四片帆布葉（四格轉一圈的四分之一）
  defObj(O.FDM_MILL, 48, 88, 1, 4, (g, v, f) => {
    R(g, 'rgba(20,16,30,.25)', 8, 84, 34, 4);
    for (let y = 30; y < 86; y++) { const w = 10 + Math.round((y - 30) * 0.22); R(g, OUT, 24 - w - 1, y, w * 2 + 2, 1); R(g, '#8a7a6a', 24 - w, y, w * 2, 1); R(g, '#a89a88', 24 - w, y, 3, 1); R(g, '#5a4c40', 24 + w - 2, y, 2, 1); }
    for (let y = 36; y < 84; y += 6) R(g, '#6a5c50', 14, y, 20, 1);
    R(g, OUT, 20, 70, 9, 15); R(g, '#3a2a20', 21, 71, 7, 14); R(g, '#e8a050', 24, 77, 1, 1);   // 門
    R(g, OUT, 21, 46, 7, 7); R(g, '#3a2a20', 22, 47, 5, 5); R(g, '#ffc878', 23, 48, 3, 3);   // 窗
    R(g, OUT, 14, 24, 21, 9); R(g, '#5a3a24', 15, 25, 19, 7); R(g, '#7a5232', 15, 25, 19, 1);   // 頂上的木屋
    // 塔身上的銅齒輪（跟著葉子轉）
    const gx = 33, gy = 60; R(g, OUT, gx - 5, gy - 5, 11, 11); R(g, '#c89040', gx - 4, gy - 4, 9, 9); R(g, '#e8b060', gx - 4, gy - 4, 9, 1); R(g, OUT, gx - 1, gy - 1, 3, 3);
    for (let i = 0; i < 4; i++) { const a = (i + f / 2) * Math.PI / 2; dot(g, OUT, gx + Math.cos(a) * 5.5, gy + Math.sin(a) * 5.5); dot(g, '#e8b060', gx + Math.cos(a) * 5, gy + Math.sin(a) * 5); }
    // 葉子：從軸心往外四片，每格轉 22.5 度
    const hx = 24, hy = 22;
    for (let i = 0; i < 4; i++) {
      const a = (i / 4 + f / 16) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      for (let r = 2; r < 22; r++) { dot(g, OUT, hx + ca * r, hy + sa * r); }
      for (let r = 6; r < 23; r++) for (let s = 1; s < 6; s++) { const x = hx + ca * r - sa * s, y = hy + sa * r + ca * s; dot(g, s === 5 || r === 22 ? OUT : (r + s) % 4 === 0 ? '#b8a888' : '#e8dcc0', x, y); }
    }
    R(g, OUT, hx - 2, hy - 2, 5, 5); R(g, '#e8a050', hx - 1, hy - 1, 3, 3);
  });
  // 銅地上的齒輪（不擋路）：四格轉
  defObj(O.FDM_GEAR, 16, 16, 1, 4, XGD.FDM_GEAR);
  // 巨像腳下的冷燈：白石三足燈台，青白的火
  defObj(O.FDM_SSLAMP, 16, 30, 1, 2, XGD.FDM_SSLAMP);
  // 黑篷船：黑殼、黑篷（拱）、船頭一盞燈（v1 點亮）；兩格上下浮
  defObj(O.FDM_BOAT, 48, 26, 2, 4, CCD.FDM_BOAT);
  // 水紋燈：黑木柱、青玻璃燈罩描三道水紋
  defObj(O.FDM_WLAMP, 16, 36, 1, 2, XGD.FDM_WLAMP);
  // 淹水：混濁的水漫過一格，兩格漣漪
  defObj(O.FDM_FLOOD, 16, 16, 1, 2, XGD.FDM_FLOOD);
  // 神轎：兩根竹槓、小龕、五色布條
  defObj(O.FDM_PALAN, 32, 30, 1, 4, CCD.FDM_PALAN);
  // 矮桌：v0 考桌（紙、筆、硯）、v1 稅桌（賬本、小秤）
  defObj(O.FDM_DESK, 16, 18, 2, 1, XGD.FDM_DESK);
  // 沙包：疊起來的三包
  defObj(O.FDM_SANDBAG, 16, 16, 1, 1, XGD.FDM_SANDBAG);
  // 賬箱：黑漆木箱、水紋封條
  defObj(O.FDM_CHEST, 16, 18, 1, 1, XGD.FDM_CHEST);
  // 線索：v0 牆根一串白粉腳印、v1 撕下的一角圖紙
  defObj(O.FDM_CLUE, 16, 16, 2, 1, XGD.FDM_CLUE);
  // 十三號的門縫：白石板裂一道縫，透出青白光
  defObj(O.FDM_DOOR13, 16, 30, 1, 2, XGD.FDM_DOOR13);
  // 空水桶：倒扣的三個
  defObj(O.FDM_BUCKET, 16, 16, 1, 1, XGD.FDM_BUCKET);
})();
FQ_BOARD_V.hst = FQ_BOARD_V.hs;   // 差事牌的樣子主線做成各家通用了（art_facq.js）；這裡只留總壇那塊的別名
