/* 《山海錄》DEV-ART2-b 舞台的對照表（SPEC-ART2 5.2、7.3）：畫面只查表，不另外判斷規則。
 * MOOD：時辰調色（TM.phaseOf 的四段）；WX：天候（G.weatherAt 的八種）的調色與霧、雨、雪的濃度；SUN：立牌影子的方向與長度。
 * AREA：輿圖上每一區底下畫什麼（筆法 k、範圍半徑 r，原生格）；RANGES：灰窯原的山脈（走向、主峰、遠近）；INK：輿圖上的題字、印、方位、摺痕。
 * PERF：自動降級與分段算圖的門檻。 */
'use strict';

window.SHL_STAGE_DATA = {
  // mul／add：RGB 乘數與加數（0–1）；sat：飽和度（1＝不變）。白天不調色（不掛濾鏡，零成本）
  MOOD: {
    dawn: { mul: [0.9, 0.94, 1.0], add: [0.0, 0.01, 0.03], sat: 0.82 },
    day: null,
    dusk: { mul: [0.98, 0.9, 0.78], add: [0.03, 0.01, 0], sat: 0.85 },
    night: { mul: [0.44, 0.45, 0.52], add: [0.03, 0.03, 0.045], sat: 0.5 },
  },
  // fog：霧（0–1）；rain：雨絲（0–1）；snow：雪點（0–1）；mul、sat 同上，疊在時辰之後
  WX: {
    clear: null,
    overcast: { mul: [0.95, 0.95, 0.96], sat: 0.8, fog: 0.08 },
    rain: { mul: [0.9, 0.92, 0.95], sat: 0.7, fog: 0.16, rain: 0.55 },
    downpour: { mul: [0.82, 0.85, 0.9], sat: 0.6, fog: 0.24, rain: 0.9 },
    fog: { mul: [0.98, 0.98, 0.98], sat: 0.7, fog: 0.5 },
    heavyfog: { mul: [1.0, 1.0, 1.0], sat: 0.6, fog: 0.72 },
    snow: { mul: [1.02, 1.03, 1.06], sat: 0.6, fog: 0.12, snow: 0.6 },
    blizzard: { mul: [1.0, 1.02, 1.06], sat: 0.5, fog: 0.4, snow: 1 },
  },
  // 立牌腳下的淡墨橢圓：dx＝往哪邊拉長（-1 西、1 東），len＝長度倍數，a＝濃淡；夜裡只剩一圈
  SUN: {
    dawn: { dx: -1, len: 1.7, a: 0.32 },
    day: { dx: 0.25, len: 0.85, a: 0.42 },
    dusk: { dx: 1, len: 1.9, a: 0.3 },
    night: { dx: 0, len: 0.7, a: 0.22 },
  },
  // 輿圖各區的筆法（原生格；位置一律從 ui_world_ink.js 的 posOf 取，不寫死座標）
  //   field 平野田埂、pass 關隘兩山、heath 荒草岔路、grove 藥林、snag 枯樹鴉巢、kiln 古窯墳丘、mine 禿嶺礦洞、
  //   marsh 水光蘆葦、abyss 沉淵深窟、mound 古塚、bone 枯骨荒坡、rift 朱與焦墨的裂口、gate 路上關卡、ferry 渡口、tomb 荒墳
  AREA: {   // DEV-ART2-f：r 改成水墨格（拉開之後一區佔的地方大了）；林、沼、礦坡、獸徑、瘴澤另有 GEO.PATCH 的範圍
    huiyao: { k: 'field', r: 10, smoke: 1 }, yizhan: { k: 'field', r: 6.5 }, poxiao: { k: 'field', r: 6.5 }, duyin: { k: 'pass', r: 5.5 },
    chakou: { k: 'heath', r: 4.6 }, yachao: { k: 'snag', r: 3.2 }, qingwu: { k: 'grove', r: 8 },
    guyao: { k: 'kiln', r: 5.6 }, chishi: { k: 'mine', r: 7, pits: ['yk11', 'yk12', 'yk06'] },
    fuzhao: { k: 'marsh', r: 9 }, jiku: { k: 'abyss', r: 3.6 }, guzhong: { k: 'mound', r: 3.6 },
    kugu: { k: 'bone', r: 7 }, shigu: { k: 'bone', r: 4.4 }, liekou: { k: 'rift', r: 6 },
    // 路上關卡（輿圖上留著的 3 個）：路從兩山之間穿過、拉近有柵欄
    gd40: { k: 'gate', r: 3 }, yk09: { k: 'gate', r: 3 }, luzhang: { k: 'gate', r: 2.8 },
    // 第二區：鎮西城與三村在平野、瘴澤是沼、瘴澤渡在水邊、亂葬崗是荒墳、三個城關卡在路上（DEV-ART2-f：鎮西也開了，不再畫淡）
    zhenxi: { k: 'field', r: 14, smoke: 1 }, zhangze: { k: 'marsh', r: 10 },
    zz16: { k: 'field', r: 4.6 }, zz17: { k: 'field', r: 4.6 }, zz18: { k: 'field', r: 4.6 },
    zz22: { k: 'ferry', r: 4.6 }, zz24: { k: 'tomb', r: 4.6 },
    zz13: { k: 'gate', r: 3 }, zz14: { k: 'gate', r: 3 }, zz15: { k: 'gate', r: 3 },
  },
  // 山脈：spine 走向（原生座標折線；DEV-ART2-f 起畫的時候經 SHL_INKGEO.xy 換到水墨座標）、main 主峰、h 主峰高、w 峰寬、tone 墨色濃淡（遠山淡、近山濃）、ochre 赭石禿嶺
  RANGES: [
    { id: 'dongling', spine: [[190, 110], [193.5, 118], [195, 126], [194, 133], [191.5, 140.5]], main: [194.5, 124], h: 6.5, w: 8, tone: 0.95 },
    { id: 'dongling-b', spine: [[196, 106], [198.5, 116], [199, 128], [197.5, 138]], main: [198.5, 119], h: 5.5, w: 7.5, tone: 0.5, back: 1 },
    { id: 'nanling', spine: [[115, 178.5], [123, 176.5], [131, 177.5], [139, 176], [148, 175.5]], main: [129.5, 177], h: 6, w: 8, tone: 0.9 },
    { id: 'nanling-b', spine: [[119, 172.5], [128, 171], [137, 172], [145, 170.5]], main: [133, 171.5], h: 4.6, w: 7, tone: 0.45, back: 1 },
    { id: 'nanling-e', spine: [[162, 174], [168, 171.5], [175, 172.5]], main: [168.5, 171.5], h: 4.2, w: 6, tone: 0.7 },
    { id: 'beishan', spine: [[128, 113.5], [138, 112], [148, 113], [158, 111.5]], main: [141, 112], h: 3.6, w: 7, tone: 0.32, back: 1 },
    { id: 'chiling', spine: [[147.5, 157.5], [152, 156.5], [156.5, 157.2], [160, 156.4]], main: [154.5, 156.6], h: 3.0, w: 4.4, tone: 0.85, ochre: 1 },
    { id: 'chiling-e', spine: [[165, 155.5], [168.5, 156.8]], main: [166.5, 155.8], h: 2.6, w: 2.8, tone: 0.65, ochre: 1 },
    { id: 'yaoling', spine: [[148, 148.6], [151.5, 148.2]], main: [149.8, 148.3], h: 2.2, w: 2.4, tone: 0.6, ochre: 1 },
  ],
  // RANGES_INK（DEV-ART2-f）：拉開後多出來的地方的山，直接寫水墨座標（欄位同上；DEV-ART2-g 整組平移 GEO.OLD）
  RANGES_INK: [
    { id: 'guanshan-w', spine: [[493, 421], [503, 423], [511, 427]], main: [502, 422], h: 4.4, w: 6, tone: 0.85 },        // 渡陰關兩側的關山（路從中間穿過）
    { id: 'guanshan-e', spine: [[525, 426], [535, 420], [547, 419], [559, 425]], main: [536, 420], h: 5, w: 6.5, tone: 0.8 },
    { id: 'guanshan-b', spine: [[499, 412], [521, 408], [545, 409]], main: [521, 408], h: 4.2, w: 7, tone: 0.42, back: 1 },
    { id: 'xiling-n', spine: [[445, 394], [452, 408], [458, 423]], main: [451, 406], h: 5.6, w: 7, tone: 0.85 },             // 鎮西與灰窯原之間的西嶺：北段、南段，官道從中間的缺口過
    { id: 'xiling-s', spine: [[459, 460], [456, 476], [450, 493], [443, 508]], main: [455, 478], h: 5.2, w: 7, tone: 0.8 },
    { id: 'xiling-b', spine: [[437, 472], [433, 490], [425, 506]], main: [433, 488], h: 3.8, w: 6.5, tone: 0.4, back: 1 },
    { id: 'zhongqiu', spine: [[513, 458], [521, 464], [527, 472]], main: [520, 463], h: 2.4, w: 5, tone: 0.55 },           // 驛站南邊的低丘
    { id: 'kuqiu', spine: [[503, 492], [511, 496], [521, 498]], main: [512, 496], h: 2, w: 4.6, tone: 0.6, ochre: 1 },    // 古窯與獸徑之間的赭石低丘
    { id: 'chiling-s', spine: [[545, 522], [555, 526], [567, 525], [575, 520]], main: [557, 526], h: 3.2, w: 5, tone: 0.75, ochre: 1 },
    { id: 'zhang-n', spine: [[367, 380], [381, 374], [397, 374]], main: [381, 374], h: 4.6, w: 7, tone: 0.7 },                     // 瘴澤北邊的山
    { id: 'zhang-s', spine: [[351, 482], [365, 490], [373, 504]], main: [363, 490], h: 3.6, w: 6, tone: 0.6 },
  ],
  // 溪流（DEV-ART2-f，水墨座標）：從山裡出來、流進沼與渡口，讓拉開後的平野有水的來處
  STREAMS: [
    { id: 'dongxi', p: [[610, 438], [605, 450], [600, 464], [598, 478], [595, 490], [593, 502]], w: 0.4 },
    { id: 'beixi', p: [[539, 418], [543, 430], [540, 442], [543, 450]], w: 0.32 },
    { id: 'xixi', p: [[405, 384], [399, 398], [395, 414], [391, 430], [386, 442]], w: 0.4 },
    { id: 'nanxi', p: [[467, 518], [475, 528], [479, 536]], w: 0.28 },
  ],
  // 雲霧（DEV-ART2-f，水墨座標）：區與區之間的留白，一抹橫霧
  MISTS: [[467, 446, 14, 2.4], [535, 446, 10, 1.8], [512, 484, 12, 2.2], [569, 518, 12, 2], [399, 462, 14, 2.4], [457, 518, 12, 2.2], [607, 518, 10, 2]],
  // 題字、印、方位、摺痕（原生座標，畫的時候換到水墨座標；size 是字高，原生格）
  INK: {
    title: { text: '灰窯原', x: 133, y: 118.5, size: 2.6, minZ: 4, maxZ: 6, sub: '山海錄・輿圖' },   // maxZ（DEV-ART2-c）：倍率 8 以上題款會被畫面上緣切到，改由 DOM 的角落題款接手
    seal: { text: '山海', x: 136.4, y: 127.6, size: 2.2 },
    compass: { x: 189, y: 172, minZ: 4, maxZ: 16 },
    folds: { x: [199], y: [140] },
    stains: [[110, 166, 9], [214, 120, 12], [62, 70, 16]],
  },
  // DEV-ART2-f 水墨輿圖的顯示座標 → DEV-ART2-g 整個大陸等比例放大（js/ink_geo.js 讀；?art=0 的像素輿圖照 D.NODES 的 x、y、at，不受影響）。只改畫在哪，路網與時數不動。
  //   K：水墨大陸＝原大陸（398×280 格）每軸 K 倍（量過：DEV-ART2-f 排好的地點跟原座標最小平方配起來是 3.35 倍，所以地點的相對關係與畫面距離都不用動）。
  //   AT：輿圖上每個點的位置（水墨格）。DEV-ART2-f 由路網時數排出來（一小時約 18 格，相對方位不反），DEV-ART2-g 整組平移 OLD 放進放大後的大陸。
  //   OLD：DEV-ART2-f 的水墨座標＋OLD＝這裡的座標（舊存檔的視野換算用）。
  //   其他東西（河、山、只能看的點、動態點、大區名）用 K 倍，再加上表裡各點的偏差用 SIGMA 格的高斯權重往外淡出（js/ink_geo.js 的 xy）。
  //   TIER：規模分級（0 大城、1 鎮、2 關營驛、3 村寨營地與稅卡、4 單一地標；沒寫的是 4）；TIERS：各級小景放大幾倍、地名字級加減。
  //   PATCH：大片的地方（林、沼、礦坡、獸徑、瘴澤）畫成一片有範圍的地景、整片可點：k 筆法、dx dy 片中心相對點的位置、rx ry 半徑、a 轉角（弧度）。
  //   ART：水墨小景另外指定（城、村、渡口；其他照 SHL_STAND.artFor）。
  GEO: {
    AT: {
      huiyao: [588.5, 464.5], yizhan: [555, 458], duyin: [518, 435], poxiao: [483, 449], chakou: [565.5, 476], qingwu: [551, 489], guyao: [491, 478.5],
      kugu: [516, 512.5], chishi: [537.5, 509.5], fuzhao: [590.5, 508], jiku: [605, 494], shigu: [489, 523.5], liekou: [481, 539], yachao: [581, 480.5],
      guzhong: [586.5, 529], gd40: [493.5, 448], shoupai: [493, 506.5], junpaizhan: [501.5, 521.5], luzhang: [566, 485.5], duanluwo: [565, 467],
      yanlupeng: [539.5, 469], cangyan: [562.5, 497], yk09: [561, 510.5],
      zhenxi: [414, 431.5], zhangze: [359.5, 399.5], zz13: [436.5, 433], zz16: [381.5, 418], zz17: [414.5, 412], zz18: [416.5, 447.5], zz22: [383.5, 446],
      zz14: [411.5, 381.5], zz15: [385.5, 491.5], zz24: [361.5, 466.5],
    },
    K: 3.35,
    OLD: [307, 322],
    PIN: { gd22: [535.4, 449.4] },   // 官道河橋：河要從橋下過（這個位置＝橋在拉開後的官道上的地方）
    SIGMA: 30,
    TIER: { zhenxi: 0, huiyao: 1, duyin: 2, poxiao: 2, yizhan: 2, zz13: 2, zz14: 2, zz15: 2, shigu: 3, yachao: 3, duanluwo: 3, gd40: 3, yk09: 3, luzhang: 3, zz16: 3, zz17: 3, zz18: 3, zz22: 3 },
    TIERS: [{ name: '大城', mult: 1.1, fs: 3 }, { name: '鎮', mult: 1.3, fs: 1 }, { name: '關營驛', mult: 1, fs: 0 }, { name: '村寨營地', mult: 0.85, fs: -1 }, { name: '地標', mult: 0.78, fs: -1 }],
    PATCH: {
      qingwu: { k: 'grove', dx: 0, dy: -0.5, rx: 8, ry: 5.2, a: -0.15 },
      fuzhao: { k: 'marsh', dx: 3, dy: -2.5, rx: 11, ry: 6.2, a: -0.6 },
      chishi: { k: 'mine', dx: 0, dy: -0.8, rx: 6.8, ry: 4.4, a: 0.1 },
      kugu: { k: 'bone', dx: -0.5, dy: 0, rx: 7.2, ry: 3.8, a: 0.2 },
      zhangze: { k: 'marsh', dx: 0, dy: 0, rx: 10, ry: 6.5, a: 0.3 },
    },
    ART: { zhenxi: 'st_city', zz16: 'st_village', zz17: 'st_village', zz18: 'st_village', zz22: 'st_ferry' },
  },
  // 自動降級（SPEC-ART2 7.3）：量 frames 幀，平均超過 slowMs 就關景深與粒子；再量一次還超過就退回像素地圖
  // chunkMs：底圖分段算圖時一段的目標時間；margin：快取的底圖每邊多畫幾個像素（拖曳時邊緣不露白）
  PERF: { frames: 10, slowMs: 40, chunkMs: 18, margin: 64 },
};
