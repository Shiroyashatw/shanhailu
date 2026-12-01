/* 《山海錄》DEV-ART3-d 立體場景的「各地風格表」：同一套零件（js/ui_local3d.js 的 house／roofGeo／prop），每個地方一筆樣式。
 * 須在 js/stage3d_data.js 之後載入；掛在 SHL_STAGE3D_DATA.STYLE（另有 PAL.duyin、PREVIEW.duyin）。
 * 一筆風格（js/ui_local3d.js build／house／applyMood 讀）：
 *   pal        色盤（SD.PAL 的鍵；每地一組：main 主色、sub 輔色、accent 點綴、bounce 地面反光，加各材質的明暗坡）
 *   wallMap    擺設表寫的牆種 → 這裡的牆材（夯土 mud／白灰 plaster／板壁 wood／毛石 stone／紅磚 brick／青磚 bluebrick／條石 ashlar／紅牆 red）
 *   walls      擺設表沒寫牆種時照這個比例挑
 *   roofMap、roofs   屋頂形式（硬山 gable／懸山 overhang／廡殿 hip／歇山 xieshan／攢尖 pyramid／草頂 thatch／板頂 shed／腰簷 skirt）的對照與比例
 *   tileMap、tiles   瓦種（黛瓦 tile／綠琉璃 green／紅陶 clay／草 thatch／木板 plank）的對照與比例
 *   postMap    柱（wood 木／red 紅漆）；plinth 勒腳與台基的石材（repTex 的種類）
 *   ground     地面（earth 赭土窯灰／sand 赤砂／slab 青石板與凍土殘雪）
 *   propMap    擺件換成這裡的（樹→松、窯→望樓…）；flora、props 這裡常見的植被與擺件（鋪新地方時照這個挑）
 *   light      光的性格：tint／tintK 太陽偏色、sky／skyK 天光偏色、fog 霧濃淡（<1 較濃）、fogC 霧色、mist 貼地薄霧、contrast 對比、sat 飽和、gain 三色增益、ao 環境遮蔽、bloom 泛光、sun 日照
 *   tall       屋子高矮（乘在牆高上）；density 疏密（給排擺設表的人看：街寬、間距）
 *   landmarks  只有這裡有的地標（說明；畫法在擺設表與 prop）；backdrop 遠景 */
'use strict';

(function () {
  const SD = window.SHL_STAGE3D_DATA; if (!SD) return;
  const P = (a) => a.map((s) => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)]);

  // 渡陰關（破曉軍守的關城）：青石、青磚、黛瓦，冷、肅
  SD.PAL.duyin = {
    id: 'duyin', main: '#7c8796', sub: '#2c2a2a', accent: '#24364e', bounce: '#5e646e',
    earth: P(['#3c3a38', '#47443f', '#524e48', '#5e5952', '#6a645c']),      // 凍土
    road: P(['#5a5e64', '#666a70', '#72767c', '#7e8288']),
    slab: P(['#4e555e', '#5c636c', '#6a717a', '#788089', '#8a929a']), mortar: '#2e3238',
    snow: P(['#747c86', '#868e98', '#98a0aa', '#a8b0b8']),
    wild: P(['#3a3836', '#44413e', '#4e4a46', '#58534e']),
    grass: ['#5a5840', '#77744e', '#949060'], puddle: ['#22282e', '#2e363e', '#6e7a86'],
    tile: ['#14181e', '#222a32', '#2e3842', '#3c4854', '#566476'],
    ashlar: ['#3a4048', '#56606a', '#68727c', '#7a848e', '#8e98a2'],
    bluebrick: ['#2e343c', '#4a525c', '#58606a', '#666e78', '#767e88'],
    stone: ['#4a5058', '#5a6068', '#6a7078', '#7a8088'], brick: ['#3a3a3e', '#4a4a50', '#58585e', '#68686e'],
    plaster: ['#7a808a', '#8c929a', '#9ca2aa', '#acb2b8'], wood: ['#2a2420', '#3a312a', '#4a3e34', '#5a4c40'],
    plank: ['#2a2420', '#3a312a', '#4a3e34', '#5a4c40'], mud: ['#4e4a44', '#5c5750', '#6a645c', '#787068'],
    red: ['#3e1612', '#58201a', '#6e2a20', '#843428'], thatch: ['#3e3a2c', '#4e4836', '#5e5640', '#6e644a', '#7e7254'],
    green: ['#14181e', '#222a32', '#2e3842', '#3c4854', '#566476'], clay: ['#14181e', '#222a32', '#2e3842', '#3c4854', '#566476'],
    lantern: '#9a2e24', glow: '#ffb060',
  };

  SD.STYLE = {
    huiyao: {
      name: '灰窯鎮', pal: 'huiyao',
      wallMap: {}, walls: { plaster: 3, wood: 2, mud: 2, stone: 1 },
      roofMap: {}, roofs: { overhang: 3, gable: 2, xieshan: 1, thatch: 1 },
      tileMap: {}, tiles: { tile: 4, thatch: 1, plank: 1 }, postMap: {}, plinth: 'stone',
      ground: 'earth', propMap: {}, flora: ['tuft', 'deadtree', 'tree'], props: ['kiln', 'ashheap', 'jar', 'crate', 'barrel', 'woodpile'],
      light: { tint: 0xffd8a8, tintK: 0.1, fog: 1, mist: 0, contrast: 1.0, ao: 1 },
      tall: 1, density: '中：街寬約 2.6、房子矮、鎮心有石板空地；柵圍著，柵外北坡是窯場',
      landmarks: ['北坡的石灰窯群與窯煙（擺件 kiln、ashheap；煙 smoke）', '鎮心的井與石板空地', '鎮口牌樓'], backdrop: 'kilnhills',
    },
    chishi: {
      name: '赤石廢礦', pal: 'chishi',
      wallMap: {}, walls: { mud: 3, stone: 1, wood: 1 },
      roofMap: {}, roofs: { thatch: 3, shed: 2 },
      tileMap: {}, tiles: { thatch: 3, plank: 2 }, postMap: {}, plinth: 'stone',
      ground: 'sand', propMap: {}, flora: ['tuft', 'deadtree'], props: ['minecart', 'timber', 'slag', 'rock', 'lamppost'],
      light: { tint: 0xffb070, tintK: 0.12, fog: 0.95, mist: 0, contrast: 1.05, ao: 1.1 },
      tall: 1, density: '疏：岩壁圍成的谷地，屋子只有礦戶兩間，散在路邊',
      landmarks: ['井架（headframe）', '赭紅岩壁與礦坑口（rocks、pits）、玄石露頭'], backdrop: 'redcliffs',
    },
    // 渡陰關：DEV-ART3-d 先做預覽（js/ui_local3d.js _t.preview('duyin')，擺設在下面的 PREVIEW）；DEV-ART3-f 起是能玩的場景（擺設表在 js/stage3d_duyin.js）
    duyin: {
      name: '渡陰關', pal: 'duyin',
      wallMap: { plaster: 'bluebrick', wood: 'ashlar', mud: 'bluebrick', stone: 'ashlar', red: 'bluebrick', brick: 'bluebrick' }, walls: { bluebrick: 3, ashlar: 2 },
      roofMap: { overhang: 'gable', thatch: 'gable', hip: 'xieshan', shed: 'gable' }, roofs: { gable: 3, xieshan: 1 },
      tileMap: { thatch: 'tile', green: 'tile', clay: 'tile', plank: 'tile' }, tiles: { tile: 1 }, postMap: {}, plinth: 'ashlar',
      ground: 'slab', propMap: { tree: 'pine', deadtree: 'pine', kiln: 'watchtower', ashheap: 'chevaux', flag: 'banner', hides: 'rack', dryrack: 'rack', cauldron: 'brazier' },
      flora: ['pine', 'tuft'], props: ['banner', 'brazier', 'chevaux', 'rack', 'watchtower', 'crate'],
      light: { tint: 0xc8d8ff, tintK: 0.3, sky: 0x8ea8d8, skyK: 0.45, fog: 0.72, fogC: 0x9eaabb, mist: 0.12, contrast: 1.2, sat: 0.8, gain: [0.95, 1.0, 1.08], ao: 1.25, bloom: 0.75 },
      tall: 1.08, density: '密而齊：營房成排、正對關門；城牆一道橫過北邊',
      landmarks: ['青石城牆與垛口、門洞（citywall）', '城上的關樓（gatetower：兩層、歇山、紅柱）', '破曉軍的長旗（banner）'], backdrop: 'passpeaks',
    },
  };

  // 渡陰關的一條街（只給預覽與截圖）：城牆與關樓在北、兩排營房、守備府、兵器庫、驛舍
  SD.PREVIEW = {
    duyin: {
      style: 'duyin', pal: 'duyin', ground: { x0: -22, z0: -22, w: 44, d: 36 },
      cam: { target: [0, 0, -4.4], pitch: 42, fov: 26, width: 28.5, follow: 0.2 },
      grade: { gain: [1, 1, 1], sat: 1 },
      blds: {
        dy_barracks_w: { x: -6.9, z: -2.0, w: 5.0, d: 2.2, h: 1.6, roof: ['gable', 0.95, 0.3], posts: 'wood', door: 'plain', wins: 3 },
        dy_barracks_e: { x: 6.9, z: -2.0, w: 5.0, d: 2.2, h: 1.6, roof: ['gable', 0.95, 0.3], posts: 'wood', door: 'plain', wins: 3, flip: 1 },
        dy_hq: { x: -6.8, z: 4.4, w: 4.2, d: 2.5, h: 1.95, wall: 'bluebrick', base: 0.35, roof: ['xieshan', 1.25, 0.38], tile: 'tile', posts: 'red', door: 'gate', wins: 2, sign: '#24364e' },
        dy_armory: { x: 6.7, z: 4.6, w: 3.4, d: 2.3, h: 1.8, wall: 'ashlar', roof: ['hip', 1.05, 0.32], tile: 'tile', posts: 'wood', door: 'double', wins: 1 },
        dy_inn: { x: 6.8, z: 9.6, w: 3.6, d: 2.1, h: 1.6, wall: 'bluebrick', roof: ['skirt', 0.45, 0.3], tile: 'tile', posts: 'wood', door: 'double', wins: 2,
          upper: { w: 3.0, d: 1.7, h: 1.3, wall: 'wood', roof: ['gable', 0.9, 0.3], wins: 2 } },
      },
      props: [
        ['citywall', 0, -8.2, 30, 3.4, 2.4, 2.6], ['gatetower', 0, -8.2, 5.4, 2.4, 3.4],
        ['banner', -2.3, -6.4], ['banner', 2.3, -6.4], ['banner', -10.6, -6.6], ['banner', 10.6, -6.6],
        ['brazier', -1.9, -5.6], ['brazier', 1.9, -5.6], ['chevaux', -3.6, -4.6], ['chevaux', 3.6, -4.6],
        ['rack', -3.9, -0.6], ['rack', 3.9, -0.6], ['crate', -9.9, -0.2], ['crate', -9.6, 0.4, 0.5], ['barrel', 9.8, 0.2], ['barrel', 10.1, -0.3],
        ['watchtower', -12.6, -5.4], ['watchtower', 12.6, -5.4], ['woodpile', 9.6, 7.0], ['bench', -4.4, 6.2],
        ['hang', -8.0, 1.85, 5.95], ['hang', -5.6, 1.85, 5.95], ['hang', 5.8, 1.6, 6.0], ['hang', 7.6, 1.6, 6.0], ['lamppost', 2.6, 3.4], ['lamppost', -2.6, 8.6],
        ['pine', -12.8, 2.0], ['pine', 12.6, 3.2], ['pine', -11.6, 8.6], ['pine', 11.8, -1.6], ['tuft', -3.2, 2.8], ['tuft', 3.0, 7.2], ['tuft', -9.4, 7.0], ['rock', -4.8, 10.4, 0.4], ['rock', 10.4, 9.8, 0.35],
      ],
      fence: [],
      streets: [[[-24, -3.6 + 4.2], [24, -3.6 + 4.2], 1.3], [[0, -6.9], [0, 14], 1.5], [[-24, 7.2], [24, 7.2], 0.9]],
      puddles: [[-2.0, 2.8, 0.6, 0.25], [2.4, 9.6, 0.7, 0.28]],
      lights: [[-1.9, 1.2, -5.6, 0xff8a3a, 1.6, 6, 1], [1.9, 1.2, -5.6, 0xff8a3a, 1.6, 6, 1], [-6.8, 1.5, 5.9, 0xffa060, 0.9, 5], [6.7, 1.5, 6.1, 0xffa060, 0.8, 5],
        [2.6, 2.5, 3.4, 0xff9a50, 0.8, 6], [-2.6, 2.5, 8.6, 0xff9a50, 0.8, 6], [0, 2.4, -6.6, 0xff9a50, 1.0, 6], [6.8, 1.6, 10.9, 0xffa060, 0.8, 5]],
      smoke: [[-8.6, 2.9, -2.6, 0.6], [8.4, 2.9, -2.6, 0.6], [-1.9, 1.3, -5.6, 0.45], [1.9, 1.3, -5.6, 0.45]],
      spots: {}, routes: {}, hub: [0, 0],
    },
  };
})();
