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
    cam: { target: [0, 0, -4.2], pitch: 42, fov: 26, width: 28.5, follow: 0.2 },   // DEV-ART3-l：往北多給一點，關樓與城牆壓在畫面上緣
    grade: { gain: [1, 1, 1], sat: 1 },
    blds: {
      dy_market: { x: -6.9, z: -3.4, w: 4.4, d: 2.3, h: 1.75, wall: 'wood', roof: ['overhang', 1.0, 0.32], tile: 'tile', posts: 'wood', door: 'shop', wins: 2, sign: '#2a3a5a' },
      dy_inn: { x: 6.9, z: -3.4, w: 4.0, d: 2.3, h: 1.65, wall: 'bluebrick', roof: ['skirt', 0.45, 0.3], tile: 'tile', posts: 'wood', door: 'double', wins: 2,
        upper: { w: 3.4, d: 1.8, h: 1.3, wall: 'wood', roof: ['gable', 0.9, 0.3], wins: 2 } },
      dy_smith: { x: -6.9, z: 3.7, w: 3.8, d: 2.3, h: 1.8, wall: 'ashlar', roof: ['hip', 1.05, 0.32], tile: 'tile', posts: 'wood', door: 'double', wins: 1 },
      dy_board: { x: 6.9, z: 3.7, w: 4.4, d: 2.4, h: 1.9, wall: 'bluebrick', base: 0.32, roof: ['xieshan', 1.25, 0.38], tile: 'tile', posts: 'red', door: 'gate', wins: 2, sign: '#24364e' },
      // 守關營房（GD-31，背景：資料裡沒有這一棟；沒有點擊框）。DEV-ART3-l：西邊這間往後退、前面圍成院子，老卒坐在院裡曬太陽
      barracks_w: { x: -12.4, z: -5.0, w: 3.6, d: 1.8, h: 1.45, roof: ['gable', 0.8, 0.28], posts: 'wood', door: 'plain', wins: 2 },
      barracks_e: { x: 12.4, z: 3.6, w: 3.4, d: 1.9, h: 1.45, roof: ['gable', 0.8, 0.28], posts: 'wood', door: 'plain', wins: 2, flip: 1 },
    },
    // 畫成擺件的建築與關門：外框 [x0, y0, z0, x1, y1, z1]（點擊框對這一塊；W.boxes）
    marks: { dy_tower: [-2.9, 3.75, -9.2, 2.9, 6.55, -6.9], gate: [-1.5, 0, -7.3, 1.5, 3.4, -6.6], dy_apoth: [-1.3, 0, 0.7, 1.3, 2.4, 2.6] },   // DEV-ART3-l：城牆加高一成，關樓跟著坐高 0.35
    props: [
      ['citywall', 0, -8.0, 26, 3.75, 2.4, 2.6], ['gatetower', 0, -8.0, 5.4, 2.4, 3.75],
      // DEV-ART3-l 北牆下：牆上貼滿名冊（關內難民棚 GD-33，背景、不掛名、不可點）、牆根一座破布棚
      ['decal', -12.2, -6.77, 2.9, 'roster', 0, 0.6, 0.8], ['decal', -11.4, -6.77, 3.1, 'roster', 0, 0.6, 0.8], ['decal', -10.6, -6.77, 2.8, 'roster', 0, 0.6, 0.8], ['decal', -8.9, -6.77, 3.0, 'roster', 0, 0.6, 0.8],
      ['decal', -8.1, -6.77, 2.75, 'roster', 0, 0.6, 0.8], ['decal', -7.3, -6.77, 3.15, 'roster', 0, 0.6, 0.8], ['decal', -6.5, -6.77, 2.9, 'roster', 0, 0.6, 0.8], ['decal', -5.7, -6.77, 3.05, 'roster', 0, 0.6, 0.8],
      ['decal', -4.9, -6.77, 2.8, 'roster', 0, 0.6, 0.8], ['decal', -4.1, -6.77, 3.1, 'roster', 0, 0.6, 0.8], ['decal', -3.4, -6.77, 2.85, 'roster', 0, 0.6, 0.8], ['decal', -4.6, -6.77, 2.1, 'roster', 0, 0.6, 0.8],
      ['decal', -3.7, -6.77, 1.95, 'roster', 0, 0.6, 0.8], ['decal', 3.3, -6.77, 2.0, 'roster', 0, 0.6, 0.8], ['decal', 4.0, -6.77, 2.15, 'roster', 0, 0.6, 0.8], ['decal', 3.6, -6.77, 2.9, 'roster', 0, 0.6, 0.8], ['decal', 4.4, -6.77, 2.95, 'roster', 0, 0.6, 0.8],
      ['rshed', 3.75, -6.15],
      // DEV-ART3-l 守關營房的院子：一道矮牆（留門）、兵器架、一條長凳
      ['lanewall', -14.3, -2.4, 2.6, 0.9, 0.3], ['lanewall', -10.95, -2.4, 2.1, 0.9, 0.3], ['rack', -14.0, -4.0], ['bench', -11.0, -3.3],
      // DEV-ART3-l 關門下排隊：稅兵在翻的那輛車、隊伍裡的另一輛
      ['cart', 0.45, -5.15], ['cart', 1.45, -2.6],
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
    fence: [], batch: 1,   // DEV-ART3-l：名冊、院牆多了，擺件整批併（同材質一次畫）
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
    // DEV-ART3-l 背景人（js/stage3d_kit.js；純畫面、不可點、都是成年人）：[x, z, '姿勢:換色:翻面', 何時, 組, 動, 墊高]
    crowd: [
      // ① 關門下排隊過關：稅兵翻擔子（掀開車上的貨），貨主抱著手看；後面排著背對鏡頭、等著出關的人與一輛車
      [1.55, -5.1, 'lift:soldier:0', '!night !tide', 'tax'], [-0.75, -5.0, 'armsfold:hatman', '!night !tide', 'tax'],
      [-0.35, -4.0, 'back:man', '!night !tide', 'queue'], [0.3, -3.05, 'back:woman', '!night !tide', 'queue'], [2.45, -2.65, 'side:hatman:0', '!night !tide', 'queue'], [-0.55, -2.2, 'back:elder', '!night !tide', 'queue'],
      // ② 守關營房的院子裡老卒坐著曬太陽（夜裡回屋）
      [-13.2, -3.25, 'sitlow:veteran', 'day|dawn|dusk', 'yard', [2700, 2]], [-11.6, -3.4, 'sit:veteran:0', 'day|dawn|dusk', 'yard'], [-12.4, -3.95, 'lie:veteran', 'day', 'yard'],
      // ③ 尋人的難民婦人（有名字，照規則站關門下）拿著一張紙在問一個剛進關的兵：兵只在她在街上時才有
      [-3.95, -5.65, 'side:soldier:1', 'seek !tide', 'seek'],
      // 北牆下的難民棚：坐著、躺著的人（背景）
      [3.3, -5.65, 'sitlow:woman', '!tide', 'refugee', [3300, 2]], [4.35, -5.75, 'lie:elder', '!tide', 'refugee'],
      // 獸潮（S.world.tide 在渡陰關）：城牆上站滿兵（面朝牆外）
      [-11.8, -7.3, 'back:soldier', 'tide', 'wall', null, 3.75], [-10.3, -7.7, 'back:soldier', 'tide', 'wall', null, 3.75], [-7.6, -7.35, 'point:soldier:0', 'tide', 'wall', null, 3.75], [-6.5, -7.8, 'back:soldier', 'tide', 'wall', null, 3.75], [-4.4, -7.4, 'back:soldier', 'tide', 'wall', null, 3.75],
      [4.3, -7.5, 'back:soldier', 'tide', 'wall', null, 3.75], [5.5, -7.25, 'side:soldier:1', 'tide', 'wall', null, 3.75], [7.4, -7.7, 'back:soldier', 'tide', 'wall', null, 3.75], [9.5, -7.35, 'point:soldier:1', 'tide', 'wall', null, 3.75], [11.6, -7.6, 'back:soldier', 'tide', 'wall', null, 3.75],
      [-3.2, -7.3, 'armsfold:soldier', 'tide', 'wall', null, 3.75], [3.1, -7.35, 'armsfold:soldier', 'tide', 'wall', null, 3.75],
    ],
    timed: [
      ['seek !tide', [['note', -2.45, -5.92]]],   // 她手上的那張紙
      ['night !tide', [['patrol', 0, -0.9, 0], ['patrol', 0, 4.0, 1]]],   // 宵禁：兩盞巡邏燈籠在街上走
      ['tide', [['gatedoor', 0, -6.76, 2.6, 2.4]]],   // 獸潮：城門關上
    ],
  };

  SD.AREA.duyin = DUYIN;

  // ---------- DEV-ART3-l 主街回補：自己的擺件（SD.PROPS 外掛口）、出事時的條件（SD.TAGS） ----------
  // 獸潮在渡陰關（S.world.tide：town、start、end，照日；只讀）
  const tideHere = () => { const G = window.SHL, st = G && G.state, td = st && st.world && st.world.tide, TM = window.SHL_TIME; if (!td || td.town !== 'duyin' || !TM) return false; const d = TM.dayOf(st.t); return d >= td.start && d <= td.end; };
  SD.TAGS = SD.TAGS || {};
  SD.TAGS.duyin = (W, S, tag) => {
    if (tideHere()) tag('tide');
    const L = window.SHL_LOCAL3D, C = L && L._x && L._x.cur(); if (C && C.el.querySelector('.fig[data-a=street][data-v=np_refugee]')) tag('seek');   // 尋人的難民照規則在街上
  };
  SD.PROPS = SD.PROPS || {};
  // 難民棚：四根竹竿撐一塊補過的破布、底下鋪草蓆與包袱（背景）：[種, x, z]
  SD.PROPS.rshed = (k) => {
    const T = k.T, cl = k.matC('rshedc', () => k.phong({ color: 0x6a6252, side: T.DoubleSide })), pt = k.matC('rshedp', () => k.phong({ color: 0x8a5a3a, side: T.DoubleSide }));
    [[-0.9, -0.5, 1.5], [0.9, -0.5, 1.5], [-0.9, 0.5, 1.0], [0.9, 0.5, 1.0]].forEach(([x, z, h]) => k.blk(k.G, 0.07, h, 0.07, x, h / 2, z, k.wood));
    const c = k.mesh(new T.PlaneGeometry(2.0, 1.15), cl); c.rotation.x = -Math.PI / 2 + 0.45; c.position.set(0, 1.27, 0); k.G.add(c);
    const q = k.mesh(new T.PlaneGeometry(0.6, 0.4), pt); q.rotation.x = -Math.PI / 2 + 0.45; q.position.set(0.4, 1.29, 0.1); k.G.add(q);
    const mat = k.mesh(new T.PlaneGeometry(1.8, 0.9), k.matC('rshedm', () => k.phong({ map: k.rep('thatchroll') }))); mat.rotation.x = -Math.PI / 2; mat.position.set(0, 0.02, 0.05); k.G.add(mat);
    [[-0.6, -0.3, 0x5e4a3a], [-0.25, -0.35, 0x4a5058]].forEach(([x, z, c0]) => k.blk(k.G, 0.35, 0.25, 0.3, x, 0.13, z, k.matC('bundle' + c0, () => k.phong({ color: c0 }))));
  };
  // 尋人的那張紙（拿在手上的高度）：[種, x, z]
  SD.PROPS.note = (k) => { const m = k.mesh(new k.T.PlaneGeometry(0.26, 0.34), k.matC('note', () => k.phong({ color: 0xe8dcc0, emissive: new k.T.Color(0x3a3428), side: k.T.DoubleSide })), false, false); m.position.set(0, 1.05, 0.12); m.rotation.set(-0.4, 0.3, 0.1); k.G.add(m); };
  // 城門（獸潮時關上）：[種, x, z, 寬, 高]：兩扇包鐵的木門、一排門釘
  SD.PROPS.gatedoor = (k, p) => {
    const [, , , w, h] = p, wd = k.matC('gdoor', () => k.phong({ map: k.rep('timber') })), ir = k.matC('gdiron', () => k.phong({ color: 0x24262a }));
    [-1, 1].forEach((sx) => { k.blk(k.G, w / 2 - 0.02, h, 0.12, sx * w / 4, h / 2, 0, wd); [0.3, 0.7].forEach((f) => k.blk(k.G, w / 2 - 0.06, 0.08, 0.04, sx * w / 4, h * f, 0.07, ir, false));
      for (let y = 0.2; y < h - 0.1; y += 0.32) for (let x = 0.15; x < w / 2 - 0.1; x += 0.28) k.blk(k.G, 0.05, 0.05, 0.03, sx * x, y, 0.075, ir, false); });
  };
  // 宵禁的巡邏：一個提燈籠的兵、腳下一圈燈光，沿街來回走：[種, x, z, 哪一條]（0＝東西大街、1＝南北的街）
  const BEATS = [[[-10.5, -0.6], [10.5, -0.6]], [[0.7, 8.6], [0.7, -4.6]]];
  SD.PROPS.patrol = (k, p) => {
    const T = k.T, SS = window.SHL_STAND, FW = SD.FIG || 1, G = new T.Group(); G.userData.live = 1; k.G.add(G);
    const mk = (fl) => { const m = k.standee(SS.person('side', 'soldier', 0, fl), FW, FW * 1.5, k.tilt); m.castShadow = false; m.material.emissiveMap = m.material.map; m.material.emissive = new T.Color(0xffffff); m.material.emissiveIntensity = 0.45; G.add(m); return m; };
    const L = mk(false), R = mk(true);
    k.lantern(G, 0.0, 1.25, 0.25, 1.2, '#e8902a');
    const gl = new T.Mesh(new T.PlaneGeometry(3.2, 3.2), new T.MeshBasicMaterial({ map: k.tx(k.ART.dotTex('#ffffff', true)), color: 0xffa040, transparent: true, opacity: 0.55, blending: T.AdditiveBlending, depthWrite: false, fog: false }));
    gl.rotation.x = -Math.PI / 2; gl.position.y = 0.03; gl.renderOrder = 2; gl.userData.o3ov = 1; G.add(gl);
    const [a, b] = BEATS[p[3] || 0], len = Math.hypot(b[0] - a[0], b[1] - a[1]), sp = 0.9;
    (k.W.blinks = k.W.blinks || []).push({ fn: (q, s) => {
      const u = ((s * sp / len + (p[3] || 0) * 0.37) % 2 + 2) % 2, f = u < 1 ? u : 2 - u, back = u >= 1, dx = (b[0] - a[0]) * (back ? -1 : 1);
      G.position.set(a[0] + (b[0] - a[0]) * f, 0, a[1] + (b[1] - a[1]) * f); L.visible = dx <= 0; R.visible = dx > 0;
    } });
  };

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
    still: tideHere,   // DEV-ART3-l 獸潮時街上沒有路人（巡邏照走；有名字的人照規則）
  };

  // 分區表：渡陰關＝關城主街＋後巷，巷口相連（東出西進）
  SD.DISTRICT = SD.DISTRICT || {};
  SD.DISTRICT.duyin = {
    name: '渡陰關',
    parts: { duyin: { name: '關城主街', area: 'duyin', at: [0, 0] }, houxiang: { name: '後巷', area: 'houxiang', at: [1, 0] } },
    exits: [
      { from: 'duyin', to: 'houxiang', side: 'e', at: [11.4, -2.4], out: [0, -1], look: 'lane', label: '後巷', act: 'black-alley' },
      { from: 'houxiang', to: 'duyin', side: 'w', at: [-7.6, 2.0], look: 'arch', label: '關城主街', act: 'black-street' },   // DEV-ART3-l：拱門往南挪一點，出口牌不再蓋住牙行的白牆
    ],
  };
})();
