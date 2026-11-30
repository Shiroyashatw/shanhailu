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
  AREA: {
    huiyao: { k: 'field', r: 4.5, smoke: 1 }, yizhan: { k: 'field', r: 3.5 }, poxiao: { k: 'field', r: 3.5 }, duyin: { k: 'pass', r: 3 },
    chakou: { k: 'heath', r: 2.6 }, yachao: { k: 'snag', r: 1.8 }, qingwu: { k: 'grove', r: 5 },
    guyao: { k: 'kiln', r: 3.2 }, chishi: { k: 'mine', r: 4.2, pits: ['yk11', 'yk12', 'yk06'] },
    fuzhao: { k: 'marsh', r: 5.5 }, jiku: { k: 'abyss', r: 2.2 }, guzhong: { k: 'mound', r: 2.2 },
    kugu: { k: 'bone', r: 4.2 }, shigu: { k: 'bone', r: 2.6 }, liekou: { k: 'rift', r: 3.6 },
    // 路上關卡（輿圖上留著的 3 個）：路從兩山之間穿過、拉近有柵欄
    gd40: { k: 'gate', r: 1.8 }, yk09: { k: 'gate', r: 1.8 }, luzhang: { k: 'gate', r: 1.6 },
    // 第二區（顏色淡一點，far）：鎮西城與三村在平野、瘴澤是沼、瘴澤渡在水邊、亂葬崗是荒墳、三個城關卡在路上
    zhenxi: { k: 'field', r: 4.5, far: 1 }, zhangze: { k: 'marsh', r: 6, far: 1 },
    zz16: { k: 'field', r: 2.4, far: 1 }, zz17: { k: 'field', r: 2.4, far: 1 }, zz18: { k: 'field', r: 2.4, far: 1 },
    zz22: { k: 'ferry', r: 2.6, far: 1 }, zz24: { k: 'tomb', r: 2.6, far: 1 },
    zz13: { k: 'gate', r: 1.8, far: 1 }, zz14: { k: 'gate', r: 1.8, far: 1 }, zz15: { k: 'gate', r: 1.8, far: 1 },
  },
  // 山脈：spine 走向（原生座標折線）、main 主峰、h 主峰高、w 峰寬、tone 墨色濃淡（遠山淡、近山濃）、ochre 赭石禿嶺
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
  // 題字、印、方位、摺痕（原生座標；size 是字高，原生格）
  INK: {
    title: { text: '灰窯原', x: 133, y: 118.5, size: 2.6, minZ: 4, maxZ: 6, sub: '山海錄・輿圖' },   // maxZ（DEV-ART2-c）：倍率 8 以上題款會被畫面上緣切到，改由 DOM 的角落題款接手
    seal: { text: '山海', x: 136.4, y: 127.6, size: 2.2 },
    compass: { x: 189, y: 172, minZ: 4, maxZ: 16 },
    folds: { x: [199], y: [140] },
    stains: [[110, 166, 9], [214, 120, 12], [62, 70, 16]],
  },
  // 自動降級（SPEC-ART2 7.3）：量 frames 幀，平均超過 slowMs 就關景深與粒子；再量一次還超過就退回像素地圖
  // chunkMs：底圖分段算圖時一段的目標時間；margin：快取的底圖每邊多畫幾個像素（拖曳時邊緣不露白）
  PERF: { frames: 10, slowMs: 40, chunkMs: 18, margin: 64 },
};
