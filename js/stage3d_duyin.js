/* 《山海錄》DEV-ART3-f 渡陰關的立體場景：關城主街（地點 duyin，城鎮畫面）與後巷（地點 houxiang，野外畫面）兩個分區，加上「分區表」。
 * 須在 js/stage3d_style.js 之後、js/ui_local3d.js 之前載入；掛在 SHL_STAGE3D_DATA 的 AREA、STYLE、INTER、FOLK、DISTRICT。
 * ・擺設表（AREA）跟灰窯鎮同一套欄位；多的：marks＝畫成擺件的建築／關門的外框（點擊框對這一塊）、bounds＝人站得到的範圍（沒有柵）、
 *   decor＝不可點的背景人（守門的兵、後巷夜裡的攤主與客人；owner＝那一棟開著才在）、shut＝會關門的店（門板、燈照營業時辰）、lights 第 8 欄＝屬於哪一棟（關著就熄）。
 * ・分區表（DISTRICT[城]）：parts＝分區（一個分區＝一個既有的地點，area＝畫哪一張擺設表，at＝示意圖上的格子）；
 *   exits＝出口（from→to、side 出口在畫面哪一邊、at 出口物件的位置、look 樣子、label、act＝原本觸發這個動作的按鈕 testid）。
 *   出口畫不畫、鎖不鎖全照那顆按鈕：按鈕不在＝不畫；按鈕 disabled＝鎖著、原因寫按鈕的 title（規則只在 js/black.js，這裡不判）。 */
'use strict';

(function () {
  const SD = window.SHL_STAGE3D_DATA; if (!SD || !SD.STYLE) return;

  // 後巷（houxiang）的風格、擺設表、互動物件：DEV-ART3-i 重做，在 js/stage3d_houxiang.js

  // ---------- 關城主街（duyin）：北邊城牆與關樓、關門；西北天星關市、東北關下酒肆、街心藥攤、西南軍械坊、東南破曉募兵處；營房在兩頭當背景 ----------
  const DUYIN = {
    style: 'duyin', pal: 'duyin', ground: { x0: -24, z0: -22, w: 48, d: 38 },
    cam: { target: [0, 0, -2.6], pitch: 42, fov: 26, width: 28.5, follow: 0.2 },
    grade: { gain: [1, 1, 1], sat: 1 },
    blds: {
      dy_market: { x: -6.9, z: -3.4, w: 4.4, d: 2.3, h: 1.75, wall: 'wood', roof: ['overhang', 1.0, 0.32], tile: 'tile', posts: 'wood', door: 'shop', wins: 2, sign: '#2a3a5a' },
      dy_inn: { x: 6.9, z: -3.4, w: 4.0, d: 2.3, h: 1.65, wall: 'bluebrick', roof: ['skirt', 0.45, 0.3], tile: 'tile', posts: 'wood', door: 'double', wins: 2,
        upper: { w: 3.4, d: 1.8, h: 1.3, wall: 'wood', roof: ['gable', 0.9, 0.3], wins: 2 } },
      dy_smith: { x: -6.9, z: 3.7, w: 3.8, d: 2.3, h: 1.8, wall: 'ashlar', roof: ['hip', 1.05, 0.32], tile: 'tile', posts: 'wood', door: 'double', wins: 1 },
      dy_board: { x: 6.9, z: 3.7, w: 4.4, d: 2.4, h: 1.9, wall: 'bluebrick', base: 0.32, roof: ['xieshan', 1.25, 0.38], tile: 'tile', posts: 'red', door: 'gate', wins: 2, sign: '#24364e' },
      // 營房（背景，不是建築：資料裡沒有這一棟；沒有點擊框）
      barracks_w: { x: -12.6, z: -3.6, w: 3.6, d: 2.0, h: 1.45, roof: ['gable', 0.8, 0.28], posts: 'wood', door: 'plain', wins: 2 },
      barracks_e: { x: 12.4, z: 3.6, w: 3.4, d: 1.9, h: 1.45, roof: ['gable', 0.8, 0.28], posts: 'wood', door: 'plain', wins: 2, flip: 1 },
    },
    // 畫成擺件的建築與關門：外框 [x0, y0, z0, x1, y1, z1]（點擊框對這一塊；W.boxes）
    marks: { dy_tower: [-2.9, 3.4, -9.2, 2.9, 6.2, -6.9], gate: [-1.5, 0, -7.3, 1.5, 3.4, -6.6], dy_apoth: [-1.3, 0, 0.7, 1.3, 2.4, 2.6] },
    props: [
      ['citywall', 0, -8.0, 26, 3.4, 2.4, 2.6], ['gatetower', 0, -8.0, 5.4, 2.4, 3.4],
      ['banner', -2.2, -6.4], ['banner', 2.2, -6.4], ['banner', -9.8, -6.5], ['banner', 9.8, -6.5],
      ['brazier', -1.9, -5.8], ['brazier', 1.9, -5.8], ['watchtower', -14.2, -6.2], ['watchtower', 14.2, -6.2],
      // 天星關市：攤子伸進街心
      ['awning', -6.9, -1.85, 4.0, 1.0, '#2e3e5c', '#d8cdb5'], ['flag', -9.5, -2.0, 'star'], ['crate', -4.2, -1.9], ['crate', -4.0, -1.4, 0.5], ['barrel', -9.6, -1.4],
      ['awning', -2.9, 0.4, 1.8, 0.9, '#5a3a2a', '#c9b48a'], ['jar', -3.3, 0.9], ['crate', -2.5, 0.9, 0.45],
      // 關下酒肆：酒旗、酒罈、長凳、燈籠
      ['flag', 4.4, -2.2, 'wine'], ['jar', 4.7, -1.8], ['jar', 5.0, -1.6], ['bench', 8.9, -1.7], ['hang', 5.6, 1.55, -2.05], ['hang', 8.2, 1.55, -2.05],
      // 藥攤（街心）：大傘、桌、藥罐
      ['parasol', 0, 1.6], ['jar', -0.9, 2.3], ['jar', 0.95, 2.2],
      // 軍械坊：爐、砧、兵器架
      ['forge', -10.2, 3.6], ['anvil', -9.4, 5.6], ['rack', -4.4, 5.6], ['rack', -4.0, 3.9], ['barrel', -4.6, 2.4],
      // 破曉募兵處：募兵的桌、委託板、長旗
      ['recruit', 9.6, 6.1], ['board', 4.0, 5.6], ['banner', 3.9, 4.4], ['banner', 10.0, 4.4], ['hang', 5.6, 2.05, 5.0], ['hang', 8.2, 2.05, 5.0],
      // 南邊的路口：拒馬、火盆、松、雪
      ['chevaux', -3.4, 8.2], ['chevaux', 3.4, 8.2], ['brazier', -2.0, 8.9], ['brazier', 2.0, 8.9], ['lamppost', 2.6, -1.9], ['lamppost', -2.4, 5.6],
      ['pine', -15.4, 1.0], ['pine', 15.6, 3.6], ['pine', -11.6, 9.4], ['pine', 11.2, 9.6], ['tuft', -3.4, 3.4], ['tuft', 3.2, -4.8], ['tuft', -11.6, 6.4], ['tuft', 11.4, 7.0],
      ['rock', -5.0, 10.4, 0.4], ['rock', 9.8, 1.6, 0.35],
    ],
    fence: [],
    bounds: [-14.6, -6.6, 14.6, 9.0],   // 人站得到的範圍（沒有柵：js/ui_local3d.js seatAll）
    // 街：南北一條（關門到南邊的路）、東西一條（東頭是後巷的巷口）、兩條支路
    streets: [[[0, -6.9], [0, 14], 1.5], [[-24, -0.9], [24, -0.9], 1.2], [[-24, 6.4], [24, 6.4], 0.7]],
    puddles: [[-2.2, 3.2, 0.6, 0.25], [2.6, -2.4, 0.7, 0.28], [-8.0, 6.6, 0.6, 0.24]],
    lights: [[-1.9, 1.2, -5.8, 0xff8a3a, 1.6, 6, 1], [1.9, 1.2, -5.8, 0xff8a3a, 1.6, 6, 1], [6.9, 1.6, -2.0, 0xffa060, 0.9, 5], [-6.9, 1.6, -2.0, 0xffa060, 0.8, 5],
      [6.9, 1.8, 5.0, 0xff9a50, 0.8, 5], [-10.2, 0.9, 4.2, 0xff6a2a, 1.4, 6, 1], [0, 2.4, -6.6, 0xff9a50, 1.0, 6], [0, 1.2, 8.9, 0xff8a3a, 1.2, 6, 1], [11.4, 1.8, -1.9, 0xffa060, 0.9, 5]],
    glow: [[-2.0, 8.9, 0xff8a3a, 0.6, 3, 1], [2.0, 8.9, 0xff8a3a, 0.6, 3, 1]],
    smoke: [[-9.9, 3.3, 3.0, 0.7], [-1.9, 1.3, -5.8, 0.45], [1.9, 1.3, -5.8, 0.45], [8.0, 3.6, -4.2, 0.5]],
    // 小地點：主街自己、官道廢烽台（西南路邊）、關外亂石灘（城牆西頭外）
    spots: { duyin: { at: [2.4, -0.4], stand: [2.4, -0.4] }, gd23: { at: [-13.4, 5.4], stand: [-11.8, 7.4], prop: 'beacon' }, gd41: { at: [-16.0, -8.6], stand: [-15.0, -5.8], prop: 'scree' } },
    hub: [0, -0.9],
    routes: { duyin: [[2.4, -0.4], [2.4, -0.9]], gd23: [[-11.8, 7.4], [-11.4, 6.4], [-10.0, 6.4], [-10.0, -0.9]], gd41: [[-15.0, -5.8], [-14.6, -0.9]] },
    stations: {
      dy_market: [[-5.4, -1.5], [-8.4, -1.4]], dy_inn: [[6.0, -1.6], [7.8, -1.5]], dy_smith: [[-6.2, 5.5], [-7.8, 5.7]], dy_board: [[5.6, 5.7], [8.2, 5.8]],
      dy_apoth: [[-1.8, 2.6], [1.8, 2.6]], dy_tower: [[-1.2, -6.2], [1.2, -6.2]],
      plaza: [[2.8, 1.2], [-2.6, -2.6], [3.2, 3.6], [-3.6, 4.4]], gate: [[-2.8, -6.0], [2.8, -6.0]], board: [[3.0, 6.4], [5.0, 6.7]],
    },
    roles: { np_refugee: 'gate' },   // 尋人的難民守在關門下（等人回來）
    walkCap: 6,
    reach: 1.4,
    // 不可點的背景人：關門兩邊站崗的兵（一直在）
    decor: [[-1.0, -6.75, 0, 'soldier'], [1.0, -6.75, 0, 'soldier']],
  };

  SD.AREA.duyin = DUYIN;

  // 互動物件：主街上畫了、而且對得到既有功能的（委託板、募兵的桌、軍械坊的爐）；後巷的營火位、柴、翻找處（野外畫面）
  SD.INTER.duyin = {
    duyin: { spot: 'gate' },
    gd23: { fire: [-10.4, 9.0], wood: [-13.6, 8.8], look: [-14.0, 10.4], track0: [-9.6, 10.6], follow: 0.7, scale: 1.3, blds: [[-14.8, 0, 4.3, -12.0, 3.4, 6.5]], spot: [-14.8, 0, 4.3, -12.0, 3.4, 6.5] },
    gd41: { fire: [-13.0, -4.2], wood: [-16.6, -4.8], look: [-17.0, -3.0], track0: [-12.6, -2.6], follow: 0.7, scale: 1.3, spot: [-17.6, 0, -9.6, -14.6, 1.6, -7.6] },
    town: [{ k: '委託板', at: 'board', r: [1.0, 1.6, 0.3], to: 'bld-dy_board' }, { k: '募兵的桌', at: 'recruit', r: [1.2, 1.2, 0.6], to: 'bld-dy_board' }, { k: '軍械坊的爐', at: 'forge', r: [1.3, 2.6, 1.1], to: 'bld-dy_smith' }],
  };
  // 鎮民作息與路人（js/stage3d_folk.js 讀；欄位同 FOLK.huiyao）：軍鎮——兵多（巡邏、下了值的兵在募兵處、軍械坊、火盆邊），行商在市集，夜裡宵禁人更少
  SD.FOLK = SD.FOLK || {};
  SD.FOLK.duyin = {
    nodes: {
      w: [-16, -0.9], wq: [-10.4, -0.9], mk: [-6.9, -0.9], cw: [-2.2, -0.9], c: [0, -0.9], ce: [2.2, -0.9], in: [6.9, -0.9], eq: [10.4, -0.9], e: [16, -0.9],
      n1: [0, -3.6], g: [0, -6.2], gout: [0, -9.6], sw: [-2.0, 1.6], se: [2.0, 1.6], s1: [0, 3.8], s2: [0, 6.4], sm: [-6.9, 6.4], sw2: [-10.4, 6.4], bd: [6.9, 6.4], se2: [10.4, 6.4], out: [0, 12.5],
    },
    edges: [['w', 'wq'], ['wq', 'mk'], ['mk', 'cw'], ['cw', 'c'], ['c', 'ce'], ['ce', 'in'], ['in', 'eq'], ['eq', 'e'], ['c', 'n1'], ['n1', 'g'], ['g', 'gout'],
      ['cw', 'sw'], ['ce', 'se'], ['sw', 's1'], ['se', 's1'], ['s1', 's2'], ['s2', 'out'], ['s2', 'sm'], ['sm', 'sw2'], ['s2', 'bd'], ['bd', 'se2']],
    exits: ['w', 'out', 'gout', 'e', 'out'],
    gate: 'out',
    doors: { dy_market: { at: [-6.9, -2.25], node: 'mk' }, dy_inn: { at: [6.9, -2.25], node: 'in' }, dy_smith: { at: [-6.9, 4.85], node: 'sm' }, dy_board: { at: [6.9, 5.2], node: 'bd' }, out: { at: [0, 12.5], node: 's2' } },
    stops: {
      stall: { at: [-5.2, -1.5], node: 'mk', face: [-5.2, -2.4] }, mk_in: { at: [-6.4, -1.6], node: 'mk', door: 'dy_market' }, xstall: { at: [-2.9, -0.2], node: 'cw', face: [-2.9, 0.6], chat: 1 },
      inn_in: { at: [7.4, -1.6], node: 'in', door: 'dy_inn' }, bench: { at: [8.9, -1.2], node: 'in', face: [8.9, -1.7], chat: 1 },
      apoth: { at: [1.9, 2.9], node: 'se', face: [0.6, 1.9] }, apoth2: { at: [-1.9, 2.9], node: 'sw', face: [-0.6, 1.9] },
      smith_in: { at: [-6.4, 5.7], node: 'sm', door: 'dy_smith' }, rack: { at: [-4.4, 6.4], node: 'sm', face: [-4.4, 5.6], chat: 1 },
      board: { at: [4.0, 6.5], node: 'bd', face: [4.0, 5.6] }, recruit: { at: [9.6, 7.0], node: 'bd', face: [9.6, 6.1], chat: 1 }, bd_in: { at: [6.4, 5.8], node: 'bd', door: 'dy_board' },
      gatepost: { at: [-1.7, -5.5], node: 'g', face: [0, -7], chat: 1 }, brazier: { at: [2.7, -5.4], node: 'g', face: [1.9, -5.8], chat: 1 },
    },
    kinds: {
      soldier: { stops: ['bd_in', 'smith_in', 'rack', 'recruit', 'gatepost', 'brazier', 'inn_in', 'board'], n: [2, 3], wait: [2500, 5000], pace: 1.1 },   // 下了值的兵
      trader: { stops: ['stall', 'mk_in', 'xstall', 'inn_in', 'inn_in', 'bench'], n: [2, 3], wait: [2500, 5000] },
      shopper: { stops: ['stall', 'mk_in', 'apoth', 'apoth2', 'xstall', 'board'], n: [2, 4], wait: [2500, 6000] },
      elder: { stops: ['apoth', 'apoth2', 'bench', 'board'], n: [1, 2], wait: [4000, 8000], pace: 0.7 },
      errand: { stops: ['xstall', 'apoth', 'stall', 'board'], n: [2, 3], wait: [1500, 3000], pace: 1.5 },
    },
    byFig: { fig_man: ['soldier', 'soldier', 'trader'], fig_woman: ['shopper'], fig_elder: ['elder'], fig_child: ['errand'] },
    kindV: { soldier: 'soldier' },
    kid: { at: [3.4, 3.5], r: [1.3, 0.8] },
    patrol: { loop: ['c', 'n1', 'g', 'n1', 'c', 'ce', 'in', 'eq', 'in', 'ce', 'se', 's1', 's2', 'bd', 's2', 'sm', 's2', 's1', 'sw', 'cw', 'mk', 'wq', 'mk', 'cw', 'c'], stops: { g: [0, -8], eq: [13, -0.9], s2: [0, 12] } },
    home: { np_refugee: 'out' },
    face: { gate: [0, -7.5], board: [4.0, 5.6] },
    busy: { night: 0.2, dusk: 0.6, day: 1, dawn: [5, 0.2, 8, 1] },   // 宵禁：夜裡比灰窯鎮更少
  };

  // 分區表：渡陰關＝關城主街＋後巷，巷口相連（東出西進）
  SD.DISTRICT = SD.DISTRICT || {};
  SD.DISTRICT.duyin = {
    name: '渡陰關',
    parts: { duyin: { name: '關城主街', area: 'duyin', at: [0, 0] }, houxiang: { name: '後巷', area: 'houxiang', at: [1, 0] } },
    exits: [
      { from: 'duyin', to: 'houxiang', side: 'e', at: [11.4, -2.4], out: [0, -1], look: 'lane', label: '後巷', act: 'black-alley' },
      { from: 'houxiang', to: 'duyin', side: 'w', at: [-8.0, 0.9], look: 'arch', label: '關城主街', act: 'black-street' },
    ],
  };
})();
