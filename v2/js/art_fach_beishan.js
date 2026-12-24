'use strict';
/* 第 39 批 9L 北山與崑崙五家總壇的畫（物件 7460–7509）：玄武的龜蛇石雕與冰牆烽火台、冰部的鯨骨門、鴉衛的鴉架、合獸門的獸骨堆、飲霧宗的霧燈與坐霧的人，
 * 以及這一區勢力事件的擺設（冰牆裂口、冰磚、鴉籠、破獸籠、霧壇、石堆、配給糧、鯨落、跑出來的合獸）。
 * 畫法照 art.js：俯視、16×16 一格、左上受光、外框 OUT、不畫屋頂；寬的物件右邊幾格放 O.WIDE。規則與擺放在 fach_beishan.js。 */
Object.assign(O, { FH_XW_STATUE: 7460, FH_XW_BEACON: 7461, FH_BH_GATE: 7462, FH_CW_RACK: 7463, FH_HS_BONES: 7464, FH_YW_LAMP: 7465, FH_YW_SIT: 7466, FH_PROP: 7467, FH_WHALE: 7468, FH_BEAST: 7469 });
const FH_PROP_V = { crack: 0, bricks: 1, cage: 2, broken: 3, altar: 4, cairn: 5, grain: 6, pole: 7 };
(function () {
  const d = (id, n, b, l, t) => { ODEF[id] = { n, b: !!b, s: false, l: l || 0, t: t || '' }; };
  d(O.FH_XW_STATUE, '龜蛇石雕', 1, 0, '一整塊黑石鑿的玄武：石龜伏著，一條蛇纏過龜背，昂頭朝北。龜殼上刻著玄武軍歷任守將的名字，最底下幾個名字還很新。');
  d(O.FH_XW_BEACON, '冰牆烽火台', 1, 0, '冰牆頂上用黑石砌的烽火台，台上一口大鐵盆。夜裡點著，單狐那頭都看得見。');
  d(O.FH_BH_GATE, '鯨骨門', 1, 0, '兩根鯨的下顎骨，一左一右插進冰裡，頂上用海獸筋綁在一起，比三個人疊起來還高。冰部的人說，從這裡進去的都算北海的客。');
  d(O.FH_CW_RACK, '鴉架', 1, 0, '三根杉木撐起的高架子，一層一層的橫桿上停滿了鴉。腿上綁竹管的是剛回來的，歪著頭的是等著出去的。');
  d(O.FH_HS_BONES, '獸骨堆', 1, 0, '比人還高的一堆骨頭，牛的、狼的、熊的，頂上壓著一個長了三隻角的頭骨。合獸門的人說，那是第一頭合成的獸。');
  d(O.FH_YW_LAMP, '霧燈', 1, 3.4, '竹竿挑著的紅紙燈，紙上浸過霧晶，光是紅的，霧裡老遠就看得見。');
  d(O.FH_YW_SIT, '坐霧的人', 1, 0, '一個披白紗的人盤腿坐在霧裡，一動不動，胸口好一陣才起伏一下。不要叫他。');
  d(O.FH_PROP, '擺設', 1, 0, '');
  d(O.FH_WHALE, '擱淺的鯨', 1, 0, '');
  d(O.FH_BEAST, '跑出來的合獸', 1, 0, '');
})();
(function buildFhSprites() {
  const sh = (g, x, y, w) => { R(g, 'rgba(20,16,30,.2)', x + 1, y - 1, w - 2, 1); R(g, 'rgba(20,16,30,.26)', x, y, w, 2); R(g, 'rgba(20,16,30,.18)', x + 1, y + 2, w - 2, 1); };
  // 實心的橢圓：一列一列填（c 是 [框, 暗, 亮]，上半亮）
  const ell = (g, cx, cy, rx, ry, c) => { for (let y = -ry; y <= ry; y++) { const w = Math.round(rx * Math.sqrt(1 - (y / (ry + .5)) ** 2)); R(g, c[0], cx - w - 1, cy + y, w * 2 + 2, 1); R(g, y < 0 ? c[2] : c[1], cx - w, cy + y, w * 2, 1); } };
  // 一段粗線（骨頭、蛇身）：照二次曲線取點，每點一塊
  const curve = (g, p0, p1, p2, w0, w1, col, n) => { for (let i = 0; i <= n; i++) { const t = i / n, a = (1 - t) * (1 - t), b = 2 * (1 - t) * t, c = t * t, x = a * p0[0] + b * p1[0] + c * p2[0], y = a * p0[1] + b * p1[1] + c * p2[1], w = Math.max(1, Math.round(w0 + (w1 - w0) * t)); R(g, col, Math.round(x - w / 2), Math.round(y - w / 2), w, w); } };

  // ---- 玄武：龜蛇石雕（32×46，佔兩格）----
  defObj(O.FH_XW_STATUE, 32, 46, 1, 1, CCD.FH_XW_STATUE);
  OBJSPR[O.FH_XW_STATUE].ox = 0;
  // ---- 玄武：冰牆烽火台（32×48，佔兩格；v0 熄、v1 點著，兩格火）----
  defObj(O.FH_XW_BEACON, 32, 48, 2, 4, CCD.FH_XW_BEACON);
  OBJSPR[O.FH_XW_BEACON].ox = 0;
  // ---- 冰部：鯨骨門（80×58，佔五格：兩邊是骨、中間三格走人）----
  defObj(O.FH_BH_GATE, 80, 58, 1, 1, (g) => {
    for (const x0 of [0, 64]) sh(g, x0 + 1, 55, 14);
    const bone = (p0, p1, p2) => { curve(g, p0, p1, p2, 9, 5, OUT, 40); curve(g, p0, p1, p2, 7, 3, '#cfc4a8', 40); curve(g, [p0[0] - 1, p0[1]], [p1[0] - 1, p1[1]], [p2[0] - 1, p2[1]], 3, 1, '#ece4d0', 40); };
    bone([8, 54], [4, 12], [36, 7]); bone([72, 54], [76, 12], [44, 7]);
    for (let i = 0; i < 6; i++) { R(g, '#a89a7a', 5 + (i % 2), 46 - i * 6, 3, 1); R(g, '#a89a7a', 72 - (i % 2), 46 - i * 6, 3, 1); }   // 骨上的紋
    // 頂上綁在一起：海獸筋纏三圈，掛一塊刻了冰部徽的骨牌
    R(g, OUT, 33, 3, 14, 10); R(g, '#8a6a4a', 34, 4, 12, 8); for (let x = 35; x < 46; x += 3) R(g, '#5a4430', x, 4, 1, 8);
    R(g, OUT, 36, 13, 8, 10); R(g, '#e8e0cc', 37, 14, 6, 8); R(g, '#2a4a5a', 39, 16, 2, 4); R(g, '#2a4a5a', 38, 17, 4, 1);
    // 兩邊垂下的冰飾：小冰柱、鯨牙
    for (const [x, y] of [[14, 10], [22, 8], [58, 8], [66, 10]]) { R(g, '#5a4430', x, y, 1, 6); R(g, OUT, x - 1, y + 6, 3, 5); R(g, '#bfe2f0', x, y + 6, 1, 4); }
    for (const x0 of [0, 64]) { R(g, OUT, x0 + 2, 50, 12, 6); R(g, '#e6f4fa', x0 + 3, 51, 10, 4); R(g, '#bfe2f0', x0 + 3, 54, 10, 1); }   // 插進冰裡的地方堆著雪
  });
  OBJSPR[O.FH_BH_GATE].ox = 0;
  // ---- 鴉衛：鴉架（48×56，佔三格；兩格：幾隻鴉拍翅）----
  defObj(O.FH_CW_RACK, 48, 56, 1, 2, (g, v, f) => {
    sh(g, 1, 53, 46);
    for (const x of [3, 22, 41]) { R(g, OUT, x, 4, 4, 51); R(g, '#5a4430', x + 1, 5, 2, 49); R(g, '#7a5c40', x + 1, 5, 1, 49); }
    const bars = [10, 22, 34, 46];
    for (const y of bars) { R(g, OUT, 0, y, 48, 3); R(g, '#6a5038', 1, y + 1, 46, 1); }
    R(g, OUT, 20, 0, 8, 6); R(g, '#2a2234', 21, 1, 6, 4); R(g, '#b9a6d8', 23, 2, 2, 2);   // 頂上鴉衛的小牌
    // 鴉：每根橫桿上幾隻（x, 桿, 朝向）；f 換的時候有三隻張翅
    const crows = [[5, 0, 1], [13, 0, 0], [31, 0, 1], [38, 0, 0], [8, 1, 0], [16, 1, 1], [27, 1, 0], [35, 1, 1], [43, 1, 0], [4, 2, 1], [12, 2, 0], [29, 2, 1], [37, 2, 0], [9, 3, 1], [33, 3, 0]];
    crows.forEach(([x, b, r], i) => {
      const y = bars[b] - 5, flap = f && i % 5 === 2;
      R(g, OUT, x - 1, y - 1, 7, 6); R(g, '#1a1622', x, y, 5, 4); R(g, '#3a3248', x, y, 5, 1);
      R(g, OUT, r ? x + 5 : x - 2, y - 1, 2, 3); R(g, '#1a1622', r ? x + 5 : x - 2, y, 1, 2); R(g, '#c8a040', r ? x + 6 : x - 3, y + 1, 1, 1);   // 頭、嘴
      if (flap) { R(g, OUT, x - 2, y - 5, 9, 4); R(g, '#2a2236', x - 1, y - 4, 7, 2); }
      if (i % 4 === 1) R(g, '#c8b896', x + 2, y + 4, 1, 1);   // 腿上的竹管
    });
    for (let i = 0; i < 8; i++) R(g, '#e8e4da', 2 + i * 6, 54, 2, 1);   // 架下的鴉糞
  });
  OBJSPR[O.FH_CW_RACK].ox = 0;
  // ---- 合獸門：獸骨堆（48×38，佔三格）----
  defObj(O.FH_HS_BONES, 48, 38, 1, 1, CCD.FH_HS_BONES);
  OBJSPR[O.FH_HS_BONES].ox = 0;
  // ---- 飲霧宗：霧燈（16×32，兩格閃）、坐霧的人（16×20，三種）----
  defObj(O.FH_YW_LAMP, 16, 32, 1, 2, XGD.FH_YW_LAMP);
  defObj(O.FH_YW_SIT, 16, 20, 3, 1, (g, v) => {
    const robe = ['#5a2030', '#4a1a28', '#6a2a38'][v];
    sh(g, 1, 17, 14); R(g, OUT, 1, 12, 14, 7); R(g, robe, 2, 13, 12, 5); R(g, shade(robe, 1.3), 2, 13, 12, 1);   // 盤起的腿
    R(g, OUT, 3, 6, 10, 8); R(g, robe, 4, 7, 8, 6); R(g, '#e8dcd0', 7, 11, 2, 2);   // 身子、合著的手
    R(g, OUT, 4, 0, 8, 8); R(g, '#f0e8e4', 5, 1, 6, 7); R(g, 'rgba(255,255,255,.6)', 3, 3, 10, 7); R(g, '#d8c8c8', 6, 4, 4, 1);   // 白紗蒙著頭
    if (v === 1) R(g, '#e86a7a', 7, 0, 2, 1);
  });
  // ---- 事件的擺設（16×24）----
  defObj(O.FH_PROP, 16, 24, 8, 2, XGD.FH_PROP);
  // ---- 鯨落（48×26，佔三格）----
  defObj(O.FH_WHALE, 48, 26, 1, 4, CCD.FH_WHALE);
  OBJSPR[O.FH_WHALE].ox = 0;
  // ---- 跑出來的合獸：豬身狼頭，脖子上拖著半截鐵鍊（16×20，兩格）----
  defObj(O.FH_BEAST, 16, 20, 1, 2, (g, v, f) => {
    sh(g, 1, 18, 14); R(g, OUT, 2, 8, 12, 9); R(g, '#6a4a3a', 3, 9, 10, 7); R(g, '#8a6a4a', 3, 9, 10, 2);
    for (const x of [3, 6, 10]) { R(g, OUT, x, 16, 3, 3); R(g, '#4a3428', x + 1, 16, 1, 2); }
    R(g, OUT, 10, 3 + f, 6, 7); R(g, '#5a5a62', 11, 4 + f, 4, 5); R(g, '#d8433b', 14, 5 + f, 1, 1); R(g, '#e8e4da', 14, 8 + f, 2, 1); R(g, OUT, 11, 1 + f, 2, 3); R(g, OUT, 14, 1 + f, 2, 3);
    R(g, '#8a8a90', 9, 9, 1, 1); R(g, '#8a8a90', 8, 10, 1, 1); R(g, '#8a8a90', 7, 11, 1, 1); R(g, '#8a8a90', 5, 12, 2, 1);
  });
})();
// 兩樣差事貨借原本那樣東西的圖示（鯨脂、霧引）
Object.assign(ICON_FIX, { fq_bh_fat: ICON_FIX.hyn_fat, fq_yw_lead: ICON_FIX.wg3_lead });
