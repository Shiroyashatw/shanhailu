/* 《山海錄》DEV-ART3-a 立體場景的資料與貼圖（試作）：灰窯鎮、赤石廢礦兩處的擺設表、調色盤、時辰與天候的光，以及畫貼圖的小函式。
 * 只用 Canvas 2D 一格一格畫（shanhai-pixel-art 的規矩：程式畫、不下載圖檔）；不靠 three.js，沒有 WebGL 也載得起來。
 * 座標：世界單位，x 往右、z 往鏡頭（南）、y 往上；一個單位＝PPU 格像素（人、房子、地面同一種像素大小）。
 * 灰窯鎮的位置照平面圖的相對位置：x＝(平面圖 x − 199) / 18、z＝(平面圖 y − 142) / 14（原生格；js/scenes_town.js planHuiyao）。 */
'use strict';

(function () {
  const PPU = 16;
  // ---------- 小工具 ----------
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function cnv(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
  const hex = (s) => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => v / 16 - 0.47);
  // 值噪聲（0–1），cell＝一格幾像素
  function field(w, h, seed, cell) {
    const r = rng(seed), gw = Math.ceil(w / cell) + 2, gh = Math.ceil(h / cell) + 2, G = new Float32Array(gw * gh);
    for (let i = 0; i < G.length; i++) G[i] = r();
    return (x, y) => {
      const fx = x / cell, fy = y / cell, ix = fx | 0, iy = fy | 0, tx = fx - ix, ty = fy - iy, sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
      const a = G[iy * gw + ix], b = G[iy * gw + ix + 1], c = G[(iy + 1) * gw + ix], d = G[(iy + 1) * gw + ix + 1];
      return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
    };
  }
  // 一格一格填：fn(x, y) 回傳 [r, g, b] 或 null（透明）
  function fill(c, fn) {
    const g = c.getContext('2d'), im = g.createImageData(c.width, c.height), d = im.data;
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) { const v = fn(x, y), i = (y * c.width + x) * 4; if (!v) continue; d[i] = v[0]; d[i + 1] = v[1]; d[i + 2] = v[2]; d[i + 3] = 255; }
    g.putImageData(im, 0, 0); return c;
  }
  // 調色盤上取一色（帶 4×4 抖動，像素畫的漸層）
  const pick = (pal, v, x, y, k) => pal[Math.max(0, Math.min(pal.length - 1, Math.floor((v + BAYER[(y & 3) * 4 + (x & 3)] * (k || 0.35)) * pal.length)))];
  const P = (pal) => pal.map(hex);
  function R(g, x, y, w, h, col) { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }

  // ---------- 調色盤（一個場景一套） ----------
  const PAL = {
    huiyao: {
      id: 'huiyao', main: '#ada08a', sub: '#4a3626', accent: '#c23a2a', bounce: '#8a6a48',   // DEV-ART3-d 主色（白灰牆）、輔色（木作）、點綴（燈籠、招牌）、地面反光
      earth: P(['#4c3f33', '#5a4a3b', '#665443', '#725f4b', '#7e6a54']),      // 赭土：院子、空地
      road: P(['#76644e', '#827058', '#8e7b62', '#9a876c']),                  // 夯土：街
      ash: P(['#5f5b56', '#6e6a64', '#7e7972', '#8e8880', '#9c968d']),        // 窯灰
      wild: P(['#47403a', '#524a42', '#5e554b', '#6a6054']),                  // 柵外
      slab: P(['#6a655d', '#77716a', '#837d74', '#8f887e']), mortar: '#47423c',
      grass: ['#5c5430', '#7a6e3c', '#968848'], puddle: ['#363c44', '#444c56', '#7e8a94'],
      tile: ['#1b2128', '#2c3640', '#3a4652', '#4a5866', '#62748a'],             // 黛瓦
      green: ['#18241e', '#26382e', '#33493c', '#42604c', '#5f8068'],
      clay: ['#2e1c14', '#4a2c1e', '#5e3826', '#704634', '#8a5a40'],
      thatch: ['#3e3420', '#54482a', '#665834', '#7a6a3c', '#8c7a44'],
      plank: ['#2e2218', '#3c2c1e', '#4a3726', '#5a442e'],
      plaster: ['#8f8370', '#a0937e', '#ada08a', '#b9ac95'], wood: ['#3a2a1e', '#4a3626', '#5a442e', '#6a5238'],
      stone: ['#55524c', '#625e57', '#6f6a62', '#7c766d'], mud: ['#6e4e36', '#7e5c40', '#8c684a', '#9a7454'],
      red: ['#5a1e16', '#7a2a20', '#8e3426', '#a8402e'], brick: ['#4a2a1e', '#5e3424', '#70402c', '#80503a'],
      lantern: '#c23a2a', glow: '#ffb060',
    },
    chishi: {
      id: 'chishi', main: '#88523a', sub: '#3c2c1e', accent: '#c23a2a', bounce: '#a0603a',
      earth: P(['#5a3c28', '#674630', '#745038', '#805a40', '#8c6648']),     // 赭土地面（比岩壁淺、偏黃）
      road: P(['#8a6a4a', '#957454', '#a07e5c', '#aa8864']),
      slag: P(['#2a2a2c', '#38383a', '#47474a', '#58585a']),                  // 鐵灰
      wild: P(['#583624', '#64402c', '#704a34', '#7c543c']),
      grass: ['#6e6232', '#9c8a46', '#c4ae62'], puddle: ['#3a2420', '#4a2e26', '#8a6a5a'],
      rock: ['#3a140c', '#521c12', '#6c2618', '#86321e', '#a04026', '#b85434'], dark: ['#15161a', '#1f2126', '#2c2f36', '#3c414a', '#6f8aa6'],
      thatch: ['#3e3420', '#54482a', '#665834', '#7a6a3c', '#8c7a44'], plank: ['#2e2218', '#3c2c1e', '#4a3726', '#5a442e'],
      mud: ['#6a3a26', '#7a4630', '#88523a', '#965e44'], wood: ['#3a2a1e', '#4a3626', '#5a442e', '#6a5238'], tile: ['#1b2128', '#2c3640', '#3a4652', '#4a5866', '#62748a'],
      plaster: ['#8a6e5a', '#987a64', '#a6866e', '#b49278'], lantern: '#c23a2a', glow: '#ffb060',
    },
  };

  // ---------- 時辰與天候的光（世界的調子；後製的調色也在這裡） ----------
  // sun：太陽（夜裡是月）的顏色與強度；hemi：天光／地光；fog：霧色、近、遠；lamp：燈、窗、火的強度倍數；win：窗亮多少；
  // fog：霧色、離鏡頭焦點多遠開始、多遠全白（加在鏡頭距離上）
  // post：bloom 泛光、lift／gain 調色、sat 飽和度、th 泛光門檻
  const MOOD = {
    dawn: { sun: [0xffd0a8, 0.8], hemi: [0xa4b4d4, 0x5a4a40, 0.85], fog: [0xb4bac8, 2, 48], lamp: 0.35, win: 0.25, mist: 0.45, post: { bloom: 0.35, lift: [0.025, 0.03, 0.05], gain: [1.02, 1.04, 1.12], sat: 0.8, th: 0.78 } },
    day: { sun: [0xffecd0, 1.05], hemi: [0xbccbe0, 0x6e5c4c, 0.78], fog: [0xcfc6b4, 8, 70], lamp: 0, win: 0, mist: 0.05, post: { bloom: 0.28, lift: [0, 0, 0], gain: [1.04, 1.0, 0.94], sat: 0.92, th: 0.8 } },
    dusk: { sun: [0xff9048, 1.25], hemi: [0x7a7aa0, 0x5a3c2c, 0.5], fog: [0xc09070, 2, 50], lamp: 1.3, win: 0.75, mist: 0.1, post: { bloom: 0.6, lift: [0.02, 0.0, 0.0], gain: [1.08, 0.94, 0.82], sat: 0.95, th: 0.72 } },
    night: { sun: [0x7a90c8, 0.26], hemi: [0x24304c, 0x120e0c, 0.3], fog: [0x0c1220, 2, 40], lamp: 2.2, win: 1, mist: 0.14, post: { bloom: 1.1, lift: [0.0, 0.005, 0.02], gain: [0.78, 0.84, 1.0], sat: 0.8, th: 0.58 } },
  };
  // 天候疊在時辰上：sun／hemi 強度倍數、霧拉近、wet 地面濕（積水反光）、rain 雨絲、snow 雪點
  const WX = {
    clear: null,
    overcast: { sun: 0.6, hemi: 1.1, fog: 0.85, sat: 0.85 },
    rain: { sun: 0.42, hemi: 1.05, fog: 0.6, sat: 0.78, wet: 1, rain: 0.7, grey: 0x8a8e94 },
    downpour: { sun: 0.3, hemi: 1.0, fog: 0.45, sat: 0.7, wet: 1, rain: 1, grey: 0x7a7e86 },
    fog: { sun: 0.55, hemi: 1.15, fog: 0.32, sat: 0.75, grey: 0xc8c6c0 },
    heavyfog: { sun: 0.45, hemi: 1.2, fog: 0.2, sat: 0.65, grey: 0xd0cec8 },
    snow: { sun: 0.6, hemi: 1.2, fog: 0.6, sat: 0.7, snow: 0.6, grey: 0xd8dce2 },
    blizzard: { sun: 0.4, hemi: 1.25, fog: 0.35, sat: 0.6, snow: 1, grey: 0xe0e4ea },
  };
  // 太陽：照時辰繞（6 點東邊低、正午偏南高、18 點西邊低）；回傳從地面指向太陽的方向
  function sunDir(hour, phase) {
    if (phase === 'night') return [-0.35, 0.85, 0.4];
    const t = Math.max(0, Math.min(1, (hour - 5.5) / 13)), az = Math.PI * t, el = 0.14 + Math.sin(Math.PI * t) * 0.62;
    return [Math.cos(az) * Math.cos(el), Math.sin(el), 0.35 * Math.cos(el) + 0.12];
  }

  // ---------- 灰窯鎮 ----------
  // DEV-ART3-b：房子縮約兩成、街加寬、井邊拉出鎮心空地、鎮口直上鎮心一條主街（相對位置照舊）；人放大（FIG）；人站哪裡看 stations
  const HUIYAO = {
    pal: 'huiyao', ground: { x0: -24, z0: -24, w: 48, d: 38 }, batch: 1,   // DEV-ART3-l：擺件多了，整批併（同材質一次畫）
    cam: { target: [0, 0, -3.0], pitch: 46, fov: 26, width: 28.5, follow: 0.2 },
    grade: { gain: [1.0, 0.99, 0.96], sat: 0.95 },
    // 7 棟建築＋鎮口＋井：body＝牆（中心 x、z，寬 w、深 d、高 h），roof＝頂（型、高、出簷），面的樣子（牆種、門、窗、柱）
    blds: {
      hy_market: { x: -7.4, z: -6.1, w: 3.5, d: 2.1, h: 1.75, wall: 'wood', roof: ['overhang', 1.0, 0.3], tile: 'tile', posts: 'wood', door: 'shop', wins: 2, sign: '#2a3a5a' },
      hy_board: { x: 0, z: -6.3, w: 3.8, d: 2.4, h: 2.05, wall: 'plaster', base: 0.3, roof: ['xieshan', 1.3, 0.38], tile: 'tile', posts: 'red', door: 'gate', wins: 2, sign: '#1e1a16' },
      hy_inn: { x: 7.2, z: -6.1, w: 4.1, d: 2.4, h: 1.75, wall: 'plaster', roof: ['skirt', 0.5, 0.34], tile: 'tile', posts: 'wood', door: 'double', wins: 2,
        upper: { w: 3.5, d: 1.9, h: 1.45, wall: 'wood', roof: ['hip', 1.05, 0.34], wins: 3 } },
      hy_shrine: { x: -8.0, z: -0.1, w: 2.8, d: 2.0, h: 1.65, wall: 'red', base: 0.22, roof: ['hip', 1.05, 0.34], tile: 'clay', broken: 1, posts: 'red', door: 'niche', wins: 0 },
      hy_smith: { x: 6.8, z: 0.9, w: 2.5, d: 2.0, h: 1.65, wall: 'stone', roof: ['gable', 0.9, 0.26], tile: 'plank', posts: 'wood', door: 'plain', wins: 1 },
      hy_apoth: { x: -7.6, z: 5.0, w: 2.7, d: 1.8, h: 1.65, wall: 'plaster', roof: ['overhang', 0.9, 0.3], tile: 'green', posts: 'wood', door: 'plain', wins: 1, sign: '#6e4a1e' },
      hy_leather: { x: -4.1, z: 5.1, w: 2.0, d: 1.6, h: 1.45, wall: 'mud', roof: ['thatch', 0.75, 0.26], tile: 'thatch', posts: 'wood', door: 'plain', wins: 0 },
    },
    gate: { x: 0, z: 7.9, w: 3.4, h: 3.0 },
    well: { x: 0, z: 0.3 },
    // 擺件：[種類, x, z, 參數…]
    props: [
      ['awning', -7.4, -4.55, 3.7, 1.0, '#2e3e5c', '#d8cdb5'], ['flag', -9.7, -4.7, 'star'], ['crate', -9.6, -5.6], ['crate', -9.7, -5.0, 0.5], ['barrel', -5.3, -4.8], ['barrel', -5.0, -4.4],
      ['hang', 5.7, 1.6, -4.6], ['hang', 8.7, 1.6, -4.6], ['hang', 6.3, 3.0, -4.9], ['hang', 8.1, 3.0, -4.9], ['hang', -1.3, 1.95, -4.85], ['hang', 1.3, 1.95, -4.85], ['hang', -9.0, 1.55, -4.85], ['hang', -5.8, 1.55, -4.85],
      ['board', -3.1, -4.6], ['lamppost', 2.7, -4.7], ['lion', -1.3, -4.45], ['lion', 1.3, -4.45],
      ['flag', 4.6, -5.0, 'wine'], ['jar', 4.9, -4.5], ['jar', 5.2, -4.3], ['bench', 9.0, -4.4],
      ['censer', -8.0, 1.5], ['statue', -9.7, 1.5], ['tuft', -10.0, 2.4], ['tuft', -6.4, 2.6], ['deadtree', -6.4, -1.6],
      ['forge', 9.3, 0.9], ['anvil', 8.6, 2.8], ['rack', 4.9, 2.2], ['coal', 10.0, 2.7], ['ore', 6.2, 4.7],
      ['dryrack', -9.6, 6.6], ['cauldron', -5.6, 6.9], ['jar', -10.1, 5.6], ['tuft', -10.1, 3.9],
      ['hides', -2.4, 5.0], ['vat', -2.2, 6.5],
      ['cart', 9.4, -1.6], ['crate', 4.6, 6.4], ['barrel', 5.2, 6.2], ['deadtree', 3.4, 5.6], ['tree', 10.0, -1.0], ['tree', -9.8, 7.1],
      ['tuft', 1.7, 6.4], ['tuft', -1.7, 6.9], ['tuft', 9.2, 6.6], ['tuft', -4.4, 2.6], ['tuft', 4.2, -1.4],
      // 北坡窯場（柵外）：三座窯、灰堆
      ['kiln', -3.8, -10.2, 1.25], ['kiln', 3.6, -10.6, 1.4], ['kiln', 7.2, -10.0, 1.0], ['ashheap', -8.2, -10.4, 1.6], ['ashheap', 10.4, -10.8, 1.5], ['ashheap', 0.2, -9.9, 0.8],
      ['kiln', 8.4, 6.3, 1.0],
      // DEV-ART3-l 北坡窯場有人在燒：窯口前的柴、一輛灰車（窯工在 crowd）；鎮外棚戶的煙囪比屋頂高、旁邊再一間矮棚；窯神廟爐前一把香
      ['woodpile', 2.0, -8.3], ['woodpile', -4.3, -8.95], ['cart', -4.55, -6.5], ['chimney', -11.0, -6.2, 3.9], ['hut', -15.0, -6.3, 2.0, 1.6], ['chimney', -14.5, -7.0, 3.2], ['incense', -8.0, 1.85],
      // 柵外南邊：路邊的草、石、枯樹
      ['tuft', -6.0, 9.2], ['tuft', 4.6, 9.0], ['tuft', -9.0, 8.6], ['tuft', 8.0, 9.8], ['rock', -3.8, 9.4, 0.35], ['rock', 6.6, 8.8, 0.3], ['deadtree', -11.8, 8.8], ['tuft', -12.2, 3.0], ['tuft', 12.2, 2.0],
    ],
    fence: [   // 柵：[x1, z1, x2, z2, 高]
      [-10.6, -8.6, -4.6, -8.6, 1.25], [-3.0, -8.6, 2.8, -8.6, 1.25], [4.4, -8.6, 10.6, -8.6, 1.25], [-10.6, -8.6, -10.6, -4.8, 1.25],   // DEV-ART3-l：北柵在兩條上窯場的小路口留缺口 [-10.6, -2.3, -10.6, 7.9, 1.25], [10.6, -8.6, 10.6, -4.8, 1.25], [10.6, -2.3, 10.6, 7.9, 1.25],
      [-10.6, 7.9, -1.9, 7.9, 0.7], [1.9, 7.9, 10.6, 7.9, 0.7],
    ],
    // 街：[起, 迄, 半寬]；第一條是東西大街、第二條是鎮口直上鎮心的主街（車轍畫在這兩條）
    streets: [[[-24, -3.5], [24, -3.5], 1.3], [[0, -3.5], [0, 13], 1.35], [[-3.9, -3.5], [-3.9, -9.8], 0.55], [[3.8, -3.5], [3.8, -9.8], 0.55], [[-5.6, -3.5], [-5.6, 4.6], 0.55], [[0, 3.6], [9.8, 3.7], 0.55]],
    plaza: [0, 0.3, 4.5, 3.0],   // 鎮心空地（石板）：中心、半寬、半深
    puddles: [[-2.2, 2.4, 0.7, 0.32], [3.0, -3.0, 0.9, 0.3], [-6.4, -3.2, 0.6, 0.25], [1.4, 5.8, 0.8, 0.3], [-11.6, 1.6, 1.0, 0.35]],
    // 點光（固定 8 盞，白天熄）：[x, y, z, 顏色, 強度, 距離, 閃]；距離另乘 reach（夜裡街面讀得出來）
    lights: [[7.2, 1.8, -4.3, 0xff9a50, 1.0, 7], [0, 1.9, -4.2, 0xff9a50, 0.8, 6], [-7.4, 1.6, -4.2, 0xffa060, 0.9, 6], [9.3, 0.9, 1.5, 0xff6a2a, 1.8, 7, 1],
      [0, 2.0, 8.3, 0xff9a50, 0.8, 6], [3.6, 0.7, -9.1, 0xff7a30, 1.6, 8, 1], [-5.6, 0.8, 6.9, 0xff8a40, 0.8, 5, 1], [-8.0, 0.9, 1.6, 0xffa060, 1.3, 4, 1],
      // DEV-ART3-l 夜裡不只客棧亮：鎮衙門口一盞燈、北坡另兩座窯的窯火（窯不熄）、棚戶窗裡一點灶火
      [1.3, 1.7, -4.5, 0xffb060, 1.4, 4.5], [-3.8, 0.7, -8.7, 0xff7a30, 1.5, 7, 1], [7.2, 0.7, -8.8, 0xff7a30, 1.3, 6, 1], [-12.1, 0.9, -4.0, 0xffa060, 0.7, 3.5, 1], [-8.0, 1.2, 1.1, 0xffb070, 1.1, 3.2]],
    glow: [[3.6, -8.5, 0xff7a30, 1.0, 3.2, 1], [-3.8, -8.3, 0xff7a30, 1.0, 3.0, 1], [7.2, -8.4, 0xff7a30, 0.8, 2.8, 1]],   // DEV-ART3-l 窯口的火光照到柵前的地上（會跳）
    // 煙：[x, y, z, 大小]（窯的煙囪口、鐵鋪的煙囪、客棧的灶）
    smoke: [[3.9, 3.2, -10.6, 1.5], [-3.55, 2.9, -10.2, 1.3], [7.4, 2.3, -10.0, 1.0], [9.6, 3.4, 0.3, 0.8], [7.8, 3.9, -6.6, 0.6], [-5.6, 0.9, 6.9, 0.5], [8.6, 2.3, 6.3, 0.7],
      [-11.0, 4.0, -6.2, 0.6], [-14.5, 3.3, -7.0, 0.45]],   // DEV-ART3-l 棚戶的兩根煙囪
    backdrop: 'kilnhills',
    // 小地點：at＝擺件的位置；stand＝主角站哪；prop＝擺件
    spots: { gd12: { at: [-12.1, -5.4], stand: [-11.8, -2.6], prop: 'shack' }, huiyao: { at: [1.7, 1.9], stand: [1.7, 1.9] }, gd11: { at: [12.0, -5.0], stand: [11.8, -2.6], prop: 'toll' } },
    // 區內走動：每個小地點到街上的路（之後接到 hub）
    hub: [0.0, -3.5],
    routes: { gd12: [[-11.8, -2.6], [-11.4, -3.5]], huiyao: [[1.7, 1.9], [1.7, -3.5]], gd11: [[11.8, -2.6], [11.4, -3.5]] },
    // 站位（人站哪裡）：[x, z]，人面朝街（朝鏡頭）。各棟門口 1–2 個；鎮心、井邊、牌樓下、委託板前幾個。滿了往旁邊排（js/ui_local3d.js seat）
    stations: {
      hy_market: [[-6.3, -3.95], [-8.5, -3.95]], hy_board: [[-0.75, -4.0], [0.75, -4.0]], hy_inn: [[6.4, -4.0], [8.0, -3.85]],
      hy_shrine: [[-6.8, 1.6], [-8.6, 2.6]], hy_smith: [[6.2, 2.7], [7.6, 3.0]], hy_apoth: [[-7.0, 6.6], [-8.3, 6.9]], hy_leather: [[-4.3, 6.6], [-3.0, 6.9]],
      plaza: [[3.6, 1.2], [-0.4, 2.8], [2.9, -0.5], [0.1, 3.0], [-2.4, -1.6]], well: [[-1.5, -0.6], [1.4, -1.2]],
      gate: [[-2.5, 7.1], [2.5, 7.1]], board: [[-4.4, -3.9], [-4.7, -2.9]],   // 站在委託板旁邊，不擋住板子（板子本身可點：ui_local3d_hit.js）
      story: [[-2.7, 0.6]],   // DEV-ART3-l 說書人自己一個站位（鎮心西邊）：聽書的一圈圍著這一點（crowd 的 story 組）；plaza 第一個位子讓到東邊
    },
    // 有名字的人照角色站：說書人在鎮心、賣傳聞的乞兒在委託板前、老礦工在井邊；店裡的人站自己那棟的門口（js/ui_local3d.js 照 BUILDINGS 找）
    roles: { np_story: 'story', np_aman: 'board', np_miner: 'well' },
    // 路人同時最多 walkCap 個在畫面上（DEV-ART3-e：怎麼走看 js/stage3d_folk.js 的 FOLK.huiyao）
    walkCap: 6,
    reach: 1.5,
    // DEV-ART3-l 背景人（js/stage3d_kit.js；純畫面、不可點、都是成年人）：[x, z, '姿勢:換色:翻面', 何時, 組, 動]
    crowd: [
      // ① 說書人身邊圍一圈聽書的（說書人照規則在街上才有：SD.TAGS.huiyao 的 story）
      [-4.1, 0.7, 'sitlow:elder', 'story', 'story', [2600, 2]], [-1.3, 0.95, 'squat:man:0', 'story', 'story'], [-3.95, 1.8, 'squat:woman:1', 'story', 'story'],
      [-2.2, 2.1, 'back:man', 'story', 'story'], [-3.05, 2.35, 'back:woman', 'story', 'story'], [-1.2, 0.0, 'sit:man:0', 'story', 'story', [3100, 2]],
      // ② 窯工挑著兩筐灰從北坡下來（夜裡窯照燒、挑灰的歇了）
      [4.3, -6.7, 'pole:kiln:1', '!night', 'pole', [650, 2]],
      // ③ 鐵鋪門口牽著跛腳的騾等釘掌
      [8.35, 3.75, 'side:hatman:0', 'day|dusk', 'mule'], [9.75, 3.85, 'beast:mule:0', 'day|dusk', 'mule'],
      // 北坡窯場（燒窯場 YK-10，背景不掛名）：兩個窯工在窯口添柴、一個推灰車；夜裡留一個看火
      [3.0, -8.25, 'squat:kiln:1', '', 'kiln', [900, 2]], [-3.3, -8.25, 'carry:kiln', '!night', 'kiln'], [-3.55, -6.5, 'side:kiln:0', 'day|dusk', 'kiln'],
      // 鎮外：稅卡兩個懶洋洋坐著的兵（夜裡一個睡倒）；棚戶門口晾衣的婦人
      [10.75, -4.2, 'sitlow:soldier', '', 'toll', [2900, 2]], [13.25, -4.35, 'sit:soldier:0', '!night', 'toll'], [13.0, -4.1, 'lie:soldier', 'night', 'toll'],
    ],
    timed: [['story', [['stool', -1.2, 0.05]]], ['!night', [['stool', 13.25, -4.4]]]],
  };

  // ---------- 赤石廢礦 ----------
  const CHISHI = {
    pal: 'chishi', ground: { x0: -22, z0: -22, w: 44, d: 34 }, batch: 1,   // DEV-ART3-l
    cam: { target: [0, 0, -2.6], pitch: 40, fov: 26, width: 23, follow: 0.25 },   // DEV-ART3-c：野外畫面長高、物件要點得到——拉近一點
    grade: { gain: [1.04, 0.98, 0.92], sat: 0.95, fill: 1.1 },   // fill：天光倍數（岩壁背光面別黑成一片）
    // 岩壁：[x, z, 寬, 深, 高, 種, 斜]（後排是有高低的岩體；dark＝玄石；斜＝往前傾的弧度）。DEV-ART3-c：每塊是錯落的岩體（js/ui_local3d.js crag），不是盒子；腳下撒碎石
    rocks: [[-11.5, -9.6, 5.0, 4.0, 4.2], [-6.4, -9.2, 5.4, 4.4, 3.4], [-1.6, -9.8, 4.2, 4.2, 4.6], [3.0, -9.6, 5.0, 4.4, 3.8], [8.4, -9.4, 5.8, 4.2, 4.4], [12.6, -9.6, 3.6, 4.0, 5.0],
      [-9.0, -7.2, 3.0, 1.2, 1.6, 0, 0.18], [5.6, -7.6, 2.2, 1.2, 1.5, 0, 0.2], [-13.0, -6.8, 3.0, 2.0, 2.4], [13.4, -6.6, 2.4, 2.4, 2.8], [-15.6, -5.6, 3.2, 3.0, 3.6], [16.0, -5.4, 3.2, 3.0, 3.8],
      [-1.6, -11.8, 6, 3, 6.2], [-8.0, -12.0, 6, 3, 5.4], [6.0, -12.0, 7, 3, 6.0], [-14.0, -11.6, 5, 3, 5.0], [13.6, -11.8, 5, 3, 5.6],
      [7.6, -6.0, 2.4, 1.4, 1.5, 'dark'], [8.8, -6.6, 1.6, 1.4, 2.4, 'dark'], [6.6, -6.7, 1.2, 1.0, 1.1, 'dark'],
      [6.6, 1.0, 3.6, 2.4, 2.1], [8.2, 0.6, 2.0, 2.0, 2.8], [5.0, 1.0, 1.4, 1.2, 1.2]],
    // 礦坑口：凹進岩壁的洞（x、z＝洞口面、寬、高）
    pits: [[-6.4, -7.0, 1.7, 1.9, 'yk11'], [-1.4, -7.7, 2.0, 2.2, 'chishi'], [6.6, 2.2, 1.5, 1.7, 'yk12']],
    rails: [[[-6.4, -6.6], [-4.0, -4.8], [-1.4, -5.8], [-1.4, -7.3]], [[-1.4, -5.8], [2.0, -3.0], [4.4, -0.4], [6.0, 2.2]]],
    props: [
      ['headframe', 1.4, -6.6], ['minecart', -3.0, -4.9], ['slag', 10.6, 2.8, 1.1], ['slag', -10.6, -5.0, 0.9], ['slag', -1.0, 6.6, 0.7],
      ['timber', -10.0, -3.8], ['timber', 3.8, -5.6], ['lamppost', -5.2, -5.6], ['lamppost', 0.4, -6.6], ['lamppost', 5.0, 2.8],
      ['hut', -7.4, 1.9, 2.6, 2.0], ['hut', -4.8, 1.2, 2.0, 1.7], ['laundry', -9.9, 2.9], ['jar', -8.4, 3.2], ['tuft', -9.6, 4.2], ['tuft', -2.6, 4.6],
      ['tuft', 2.0, 5.0], ['tuft', -11.0, -1.0], ['tuft', 11.0, 4.6], ['tuft', -6.0, -1.0], ['tuft', 9.6, -3.8], ['deadtree', -10.6, 0.4], ['deadtree', 11.0, -2.4], ['deadtree', 1.0, 3.0],
      ['rock', -12.0, 1.2, 0.5], ['rock', 6.6, -1.8, 0.4], ['rock', -6.4, -2.0, 0.6], ['rock', 10.6, 1.0, 0.7], ['rock', -12.0, 3.4, 0.8], ['crate', -5.0, -5.6], ['barrel', 5.4, -4.6],
      // DEV-ART3-l：井架垂下來的繩與吊桶；礦戶矮屋前收料的秤；南坑口剛推出來的礦車；千機閣分閣露在岩壁外的銅齒輪（背景、不掛名、不可點）
      ['hoist', 1.4, -6.6], ['steelyard', -5.0, 3.55], ['minecart', 6.5, 2.85], ['gears', 12.3, -7.45],
    ],
    // DEV-ART3-l 背景人（純畫面、不可點、都是成年人；離可互動的東西至少一步）：[x, z, '姿勢:換色:翻面', 何時, 組, 動]
    crowd: [
      // ① 礦戶媳婦（YK-08「礦戶收料」的人）在矮屋前秤礦；② 老礦戶（「礦戶矮屋」的人）坐在門口抽菸
      [-5.75, 3.6, 'lift:woman:1', '!night', 'scale'], [-7.25, 3.85, 'sitlow:elder', '', 'pipe', [2300, 2]],
      // ③ 南坑口兩個窯幫的人推礦車出來（北坑塌了一半，沒人）
      [7.35, 2.75, 'side:kiln:0', 'day|dusk|dawn', 'cart'], [5.55, 3.05, 'side:kiln:0', 'day|dusk|dawn', 'cart'],
      // ④ 玄石脈的「爭」：玄石大岩兩邊各一撥人隔著岩對峙——西邊窯幫、東邊穿銅扣的千機閣
      [5.25, -5.95, 'point:kiln:1', 'day|dusk|dawn', 'feud', [1400, 2]], [4.45, -6.45, 'armsfold:kiln', 'day|dusk|dawn', 'feud'],
      [10.3, -6.05, 'side:qianji:0', 'day|dusk|dawn', 'feud'], [11.0, -6.6, 'armsfold:qianji', 'day|dusk|dawn', 'feud'],
    ],
    streets: [[[-6.0, 2.4], [-3.0, -1.0], [-1.4, -5.6]], [[-1.4, -5.6], [4.6, 3.4]], [[-1.4, -5.6], [6.4, -4.4]], [[-6.0, -5.2], [-5.0, 0.0]], [[-3.0, -1.0], [4.6, 3.4]]].map((p) => [p[0], p[p.length - 1], 0.6, p]),
    puddles: [[-2.6, -1.8, 0.7, 0.28], [2.6, 0.4, 0.8, 0.3], [-8.0, -3.6, 0.6, 0.25]],
    lights: [[-6.4, 1.6, -6.4, 0xff9a50, 1.2, 6], [-1.4, 1.8, -7.0, 0xff9a50, 1.3, 6], [6.6, 1.5, 2.8, 0xff9a50, 1.1, 6], [-7.4, 1.1, 3.0, 0xffa060, 0.9, 5, 1],
      [-5.2, 1.7, -5.2, 0xff9a50, 0.8, 5], [0.4, 1.7, -6.2, 0xff9a50, 0.8, 5], [5.0, 1.7, 3.2, 0xff9a50, 0.7, 5], [-4.8, 1.0, 2.2, 0xffa060, 0.6, 4, 1]],
    smoke: [[-7.4, 3.2, 1.6, 0.5], [-7.0, 1.25, 3.9, 0.18]],   // DEV-ART3-l 第二股：老礦戶的菸
    backdrop: 'redcliffs',
    spots: { yk11: { at: [-6.4, -7.0], stand: [-5.0, -5.4], top: 3.6 }, chishi: { at: [-1.4, -7.7], stand: [0.2, -5.2], top: 4.2 }, yk06: { at: [8.0, -6.4], stand: [6.2, -4.6], top: 2.8 },
      yk08: { at: [-6.2, 1.6], stand: [-4.0, 3.4], top: 3.0 }, yk12: { at: [6.6, 1.0], stand: [4.4, 3.4], top: 3.2 } },
    hub: [0.0, -1.6],
    routes: { yk11: [[-5.0, -5.4], [-3.0, -3.0]], chishi: [[0.2, -5.2], [0.2, -3.2]], yk06: [[6.2, -4.6], [3.6, -3.2]], yk08: [[-4.0, 3.4], [-2.6, 0.6]], yk12: [[4.4, 3.4], [2.6, 0.6]] },
  };

  // ---------- DEV-ART3-c 互動物件（js/ui_local3d_hit.js）：每個小地點身邊擺哪些可點的東西 ----------
  // DEV-ART3-g：都擺在主角身邊、畫面中段（主角站在 AREA.spots[小地點].stand）：營地（fire）在主角前面、畫面中間偏前，採集點、柴、翻找處圍在旁邊，彼此在畫面上不疊。
  // ore／herb／track：採集點依序取用的位置 [x, z]（礦脈是從地面突出的露頭；不夠時繞著主角補位）
  // fire 營地（踩平的空地、一圈石頭的火塘、旁邊放柴）、wood 柴（枯樹＋柴堆）、look 四處翻找的地方（翻倒的箱子、土堆；點＝探查）、track0 沒有獸跡點時那一片舊獸跡（淡、不算可互動的樣子；點＝追蹤，會說附近已無獸跡）；
  // blds：這個小地點自己的建築（照 D.SITES 的 svc 順序）可點框 [x0, y0, z0, x1, y1, z1]；
  // spot：從別處看，這個小地點是哪一塊（點＝走過去）；'gate' 等字串＝借場景裡已登記的外框（W.boxes）。
  // follow：在這個小地點時鏡頭跟主角的比例（沒寫＝照 AREA.cam.follow；灰窯鎮鎮外的棚戶、稅卡在畫面邊上，要多跟一點）；scale：物件放大（灰窯鎮的鏡頭拉得比較遠）
  // town：鎮上「畫了」的東西對到哪個點擊框：{ k 名字, at 位置（字串＝W.boxes 或擺設表 props 的種類）, r [半寬, 高, 半深], to 點了等於點哪個 testid（沒有＝只有名字） }
  const INTER = {
    chishi: {
      chishi: { ore: [[-3.0, -5.5], [3.4, -5.2], [-5.4, -3.2], [5.6, -2.9]], herb: [[2.6, -0.5]], fire: [0.2, -2.5], wood: [-3.4, -0.7], look: [-0.9, 0.6], track0: [1.4, 1.6], spot: [-2.8, 0, -8.4, 0, 3.2, -7.2] },
      yk11: { ore: [[-7.8, -4.8], [-2.4, -4.0]], herb: [[-7.2, -1.4]], fire: [-4.6, -2.6], wood: [-2.0, -3.6], look: [-3.4, -0.6], track0: [-5.8, -0.6], spot: [-7.6, 0, -7.6, -5.2, 2.7, -6.6] },
      yk06: { ore: [[8.9, -5.1], [3.4, -4.7]], herb: [[11.2, -4.2]], fire: [4.6, -2.8], wood: [10.8, -3.0], look: [1.6, -2.3], track0: [10.6, -1.0], follow: 0.5, spot: [6.0, 0, -7.3, 9.6, 2.4, -5.2] },
      yk08: { herb: [[-8.6, 4.8]], fire: [-1.4, 3.6], wood: [-6.6, 5.4], look: [-3.6, 5.8], track0: [0.8, 5.4], follow: 0.45, blds: [[-6.1, 0, 0.1, -3.5, 2.7, 2.4], [-9.0, 0, 0.6, -5.8, 2.9, 3.2]], spot: [-9.0, 0, 0.6, -3.5, 2.9, 2.4] },
      yk12: { ore: [[1.8, 2.8], [7.9, 4.0]], herb: [[0.4, 4.6]], fire: [4.2, 5.4], wood: [7.2, 7.1], look: [1.6, 6.2], track0: [5.8, 7.4], follow: 0.7, spot: [5.6, 0, 1.6, 7.6, 2.3, 2.6] },
    },
    huiyao: {
      // 位置跟著 HUIYAO.spots 的棚戶、稅卡走（DEV-ART3-b 把它們放大、往裡挪過；改那邊要一起改這裡）
      gd12: { fire: [-12.4, -0.4], wood: [-14.8, -1.2], look: [-14.6, 1.2], track0: [-11.6, 1.8], follow: 0.7, scale: 1.3, blds: [[-11.2, 0, -5.0, -8.8, 1.65, -4.2], [-13.45, 0, -6.45, -10.75, 2.8, -4.35]], spot: [-13.45, 0, -6.45, -8.8, 2.8, -4.2] },
      gd11: { fire: [12.4, -0.4], wood: [14.8, -1.2], look: [14.6, 1.2], track0: [11.6, 1.8], follow: 0.7, scale: 1.3, spot: [10.4, 0, -7.4, 13.8, 2.8, -4.6] },
      huiyao: { spot: 'gate' },
      town: [{ k: '井', at: 'well' }, { k: '委託板', at: 'board', r: [1.0, 1.6, 0.3], to: 'bld-hy_board' }, { k: '鐵匠爐', at: 'forge', r: [1.3, 2.6, 1.1], to: 'bld-hy_smith' }],
    },
  };
  // 礦脈露頭的樣子：照礦種（顏色、形狀一眼分得出）；沒列的礦照 ore
  const VEIN = {
    ore_fe: { name: '鐵', c: 0xc8622c, c2: 0x3e424a, tint: 0x8a8c94, shape: 'slab' },   // 灰岩上一道道赭紅的鏽      // 鐵：赭紅鏽斑的扁塊，夾鐵灰
    ore_cu: { name: '銅', c: 0x48b488, c2: 0xc07a3a, tint: 0x8ab8a0, shape: 'nodule' },    // 銅：孔雀綠的圓瘤，帶銅色
    ore_xs: { name: '玄石', c: 0x222a3c, c2: 0x7fa0c8, tint: 0xa8a6ae, shape: 'crystal' },   // 淺灰的母岩襯黑晶 // 玄石：黑亮的尖晶，泛藍光
    ore: { name: '礦', c: 0x8a8480, c2: 0xa8a098, tint: 0xb0a8a0, shape: 'slab' },
  };
  // DEV-ART3-g 互動物件用的貼圖（js/ui_local3d_hit.js）：ring 可互動的腳下亮環、pool 火光照在地上的光池、camp 踩平的營地、herb2 大株藥草、paw 一個爪印、bedroll 鋪蓋
  function interTex(kind, seed) {
    const r = rng(seed || 11);
    let c, g;
    const make = (w, h) => { c = cnv(w, h); g = c.getContext('2d'); };
    if (kind === 'ring') {   // 一圈虛線亮環（24 段、亮段之間留縫）＋往內淡下去的一圈光；白色，顏色由材質給
      make(64, 64);
      for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) {
        const d = Math.hypot(x - 31.5, y - 31.5), a = (Math.atan2(y - 31.5, x - 31.5) / Math.PI + 1) * 12;
        let k = d >= 25.5 && d < 31 ? (a % 1 < 0.78 ? 1 : 0.3) : d >= 17 && d < 25.5 ? 0.4 * (d - 17) / 8.5 : 0;
        if (d >= 25.5 && d < 26.5) k *= 0.7;
        if (k > 0) { g.globalAlpha = k; R(g, x, y, 1, 1, '#ffffff'); }
      }
    } else if (kind === 'pool') {   // 火光：中心暖黃、一圈一圈往外淡（四階）
      make(32, 32);
      for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const d = Math.hypot(x - 15.5, y - 15.5) / 16, s = Math.floor((1 - d) * 4 + BAYER[(y & 3) * 4 + (x & 3)] * 0.6); if (d < 1 && s > 0) { g.globalAlpha = Math.min(1, s / 4); R(g, x, y, 1, 1, s > 2 ? '#ffd890' : s > 1 ? '#ffa850' : '#e8682a'); } }
    } else if (kind === 'camp') {   // 踩平的營地：比四周淺、邊緣鋸齒、幾顆小石子與腳印
      make(48, 48); const C = ['#8a6c4c', '#957654', '#9c7e5a', '#6e5440'];
      for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) { const d = Math.hypot(x - 23.5, (y - 23.5)) / 24 + (r() - 0.5) * 0.08; if (d > 1) continue; R(g, x, y, 1, 1, d > 0.9 ? C[3] : C[Math.floor(r() * 3)]); }
      for (let i = 0; i < 14; i++) { const a = r() * 6.28, d = 6 + r() * 14; R(g, 24 + Math.cos(a) * d, 24 + Math.sin(a) * d, 2, 1, i % 3 ? '#5a4432' : '#b89a72'); }
    } else if (kind === 'herb2') {   // 藥草一叢（大）：寬葉、對生、頂上白花與黃蕊，看得出是藥草不是雜草
      make(20, 20); const L = ['#1e3a1a', '#2f5a26', '#4a8a34', '#7ab84a', '#a8d86a'];
      for (let i = 0; i < 5; i++) {
        let x = 3 + i * 3.4 + r(); const h = 9 + r() * 8;
        for (let y = 19; y > 19 - h; y--) { R(g, x, y, 1, 1, L[1]); if ((19 - y) % 3 === 2) { R(g, x - 3, y - 1, 3, 2, L[2]); R(g, x - 3, y - 1, 1, 1, L[0]); R(g, x + 1, y - 1, 3, 2, L[3]); R(g, x + 3, y - 1, 1, 1, L[4]); } x += (r() - 0.5) * 0.6; }
        const fy = 19 - h - 2; R(g, x - 1, fy, 3, 3, '#f4efe0'); R(g, x, fy + 1, 1, 1, '#e8b830'); R(g, x - 1, fy, 1, 1, '#ffffff');
      }
      R(g, 2, 19, 16, 1, L[0]);
    } else if (kind === 'paw') {   // 一個爪印：掌墊＋四趾，深色、邊緣一圈淺土
      make(10, 10); R(g, 2, 4, 6, 5, '#c8a878'); R(g, 3, 5, 4, 3, '#2a1a10'); R(g, 4, 8, 2, 1, '#2a1a10');
      [[1, 2], [3, 1], [6, 1], [8, 2]].forEach(([x, y]) => { R(g, x - 0.5, y, 2, 2, '#c8a878'); R(g, x, y, 1, 2, '#2a1a10'); });
    } else if (kind === 'pick') {   // 礦鎬（演出時在主角手邊揮）：柄從左下到右上，鎬頭橫在上端
      make(16, 16); for (let i = 0; i < 12; i++) { R(g, 1 + i, 13 - i, 4, 3, '#1e140c'); } for (let i = 0; i < 12; i++) R(g, 2 + i, 14 - i, 2, 1, '#8a5a30');
      R(g, 5, 0, 11, 5, '#1e1a16'); R(g, 6, 1, 9, 3, '#8c8a86'); R(g, 6, 1, 9, 1, '#e8e4dc'); R(g, 5, 2, 1, 2, '#e8e4dc'); R(g, 15, 2, 1, 3, '#1e1a16');
    } else if (kind === 'bedroll') {   // 鋪蓋：靛色布、白滾邊、捲起的枕頭
      make(24, 12); R(g, 0, 0, 24, 12, '#2e3e5c'); R(g, 0, 0, 24, 1, '#d8cdb5'); R(g, 0, 11, 24, 1, '#1e2a40'); for (let x = 3; x < 24; x += 5) R(g, x, 2, 1, 8, '#3e5276'); R(g, 0, 1, 5, 10, '#a8956c'); R(g, 0, 1, 5, 1, '#d8cdb5');
    }
    return c;
  }

  // ================== 貼圖 ==================
  // DEV-ART3-d：每種材質一條手調的明暗坡（4–5 階，暗→亮），圖案（瓦壟、磚縫、木紋、夯土層理、條石）算出「第幾階」，
  // 再疊上牆腳水漬、苔、簷下煙燻、剝落；同一種材質照種子有幾個變體（汙漬、剝落、苔的位置與多寡不同）。
  const h2 = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
  const ramp = (pal, k) => (pal[k] || PAL.huiyao[k] || PAL.huiyao.plaster).map((v) => (typeof v === 'string' ? hex(v) : v));
  const shade = (c, f) => [c[0] * f, c[1] * f, c[2] * f];
  const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const css = (c, a) => 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (a === undefined ? 1 : a) + ')';

  // 地面：一整張（每單位 PPU 格），街、廣場石板、車轍、草、積水、窯灰；房子、井、大擺件腳下一圈暗（環境遮蔽，烘進來）
  function distSeg(px, pz, a, b) { const dx = b[0] - a[0], dz = b[1] - a[1], L = dx * dx + dz * dz || 1; let t = ((px - a[0]) * dx + (pz - a[1]) * dz) / L; t = Math.max(0, Math.min(1, t)); return Math.hypot(px - a[0] - t * dx, pz - a[1] - t * dz); }
  // 第 1 段 B2b（只有 44×36 灰窯鎮，A.gmat＝TA ground_material）：每格一種地面（. 地皮、m 街、l 後巷、p 廣場），不再用街的矩形疊（同平面互疊＝PR #50 黑方塊）
  const gmAt = (A, x, z) => { const o = A.gO || [22, 18], row = A.gmat[Math.floor(z + o[1])]; return (row && row[Math.floor(x + o[0])]) || '.'; };   // A.gO：格原點（v2 大關② 66×54＝33、27）
  function streetD(A, x, z) {
    if (A.gmat) return gmAt(A, x, z) === '.' ? 1 : -1;
    let best = 99;
    A.streets.forEach((s) => { const pts = s[3] || [s[0], s[1]]; for (let i = 1; i < pts.length; i++) best = Math.min(best, distSeg(x, z, pts[i - 1], pts[i]) - s[2]); });
    return best;
  }
  const BIG = { kiln: 1.1, ashheap: 1.0, forge: 1.4, headframe: 1.0, hut: 1.2, woodpile: 0.8, stable: 1.2, cart: 0.8, crate: 0.35, barrel: 0.3, vat: 0.4, lion: 0.35, statue: 0.8, watchtower: 0.9, brazier: 0.35, citywall: 0, gatetower: 0 };
  function aoField(A) {
    const R = [];   // [x0, z0, x1, z1, 範圍]
    Object.keys(A.blds || {}).forEach((id) => { const B = A.blds[id], b = B.base ? 0.3 : 0.04; R.push([B.x - B.w / 2 - b, B.z - B.d / 2 - b, B.x + B.w / 2 + b, B.z + B.d / 2 + b, 1.0]); });
    if (A.well) R.push([A.well.x - 0.62, A.well.z - 0.62, A.well.x + 0.62, A.well.z + 0.62, 0.6]);
    (A.props || []).forEach((p) => { const r = BIG[p[0]]; if (r) R.push([p[1] - r * (p[3] && p[0] === 'kiln' ? p[3] : 1), p[2] - r * 0.7, p[1] + r * (p[3] && p[0] === 'kiln' ? p[3] : 1), p[2] + r * 0.7, 0.6]); if (p[0] === 'citywall') R.push([p[1] - p[3] / 2, p[2] - p[5] / 2 - 0.15, p[1] + p[3] / 2, p[2] + p[5] / 2 + 0.15, 1.3]); });
    (A.rocks || []).forEach((r) => R.push([r[0] - r[2] / 2, r[1] - r[3] / 2, r[0] + r[2] / 2, r[1] + r[3] / 2, 1.2]));
    return (x, z) => { let a = 0; for (let i = 0; i < R.length; i++) { const q = R[i], dx = Math.max(q[0] - x, 0, x - q[2]), dz = Math.max(q[1] - z, 0, z - q[3]), d = Math.hypot(dx, dz); if (d < q[4]) a = Math.max(a, (1 - d / q[4]) * (1 - d / q[4])); } return a; };
  }
  function groundTex(A, pal0, St) {
    const pal = pal0 || PAL[A.pal], gk = (St && St.ground) || (A.pal === 'huiyao' ? 'earth' : 'sand'), G = A.ground, w = G.w * PPU, h = G.d * PPU, c = cnv(w, h);
    const n1 = field(w, h, 11, 28), n2 = field(w, h, 12, 7), n3 = field(w, h, 14, 3), r = rng(13), town = gk === 'earth' || gk === 'slab', ao = aoField(A);
    fill(c, (x, y) => {
      const wx = G.x0 + x / PPU, wz = G.z0 + y / PPU, v = n1(x, y) * 0.6 + n2(x, y) * 0.3 + n3(x, y) * 0.1, sd = streetD(A, wx, wz), k = 1 - Math.round(ao(wx, wz) * 4 + BAYER[(y & 3) * 4 + (x & 3)] * 0.8) / 4 * 0.34;
      let col;
      if (sd < 0) {
        if (gk === 'slab') {   // 關城的街：青石板，一塊一塊、縫是暗的
          const bw = Math.round(0.55 * PPU), bh = Math.round(0.4 * PPU), row = Math.floor(y / bh), ox = (row % 2) * (bw >> 1), cx = Math.floor((x + ox) / bw);
          if (y % bh === 0 || (x + ox) % bw === 0) col = shade(pal.slab[0], 0.8);
          else col = pick(pal.slab, 0.25 + h2(cx, row) * 0.5 + n3(x, y) * 0.2 + ((y % bh) === 1 ? 0.18 : 0), x, y);
        } else col = pick(pal.road, 0.35 + n2(x, y) * 0.45 + n3(x, y) * 0.15 + (sd > -0.12 ? -0.3 : 0), x, y);
      } else if (gk === 'earth') {
        if (wz < -8.7) col = pick(v > 0.45 ? pal.ash : pal.wild, v, x, y);
        else if (Math.abs(wx) > 10.7 || wz > 8.0) col = pick(pal.wild, v, x, y);
        else col = pick(v > 0.62 ? pal.ash : pal.earth, v, x, y);
      } else if (gk === 'slab') {
        const sn = n1(x, y) * 0.75 + n2(x, y) * 0.25;
        col = sn > 0.7 ? pick(pal.snow, (sn - 0.7) * 5 + 0.25, x, y, 0.2) : sn > 0.675 ? pal.snow[0] : pick(pal.earth, v, x, y);   // 凍土，一片片殘雪（邊上一圈髒雪）
      } else {
        const nearPit = (A.pits || []).some((p) => Math.hypot(wx - p[0], (wz - p[1]) * 1.6) < 3.2);
        col = pick(nearPit && n2(x, y) > 0.42 ? pal.slag : (wz < -6 ? pal.wild : pal.earth), v, x, y);
      }
      const kl = A.gmat && gmAt(A, wx, wz) === 'l' ? k * 0.8 : k;   // 後巷比街暗一階
      return kl < 0.995 ? shade(col, kl) : col;
    });
    const g = c.getContext('2d'), T = (wx, wz) => [(wx - G.x0) * PPU, (wz - G.z0) * PPU], S = PPU / 16;
    // 廣場石板（灰窯鎮的井邊）
    if (A.gmat) {   // B2b：廣場石板只鋪在 p 格裡（裁在格內）
      g.save(); g.beginPath();
      A.gmat.forEach((row, rr) => { for (let cc = 0; cc < row.length; cc++) if (row[cc] === 'p') { const o = A.gO || [22, 18], [x0, y0] = T(cc - o[0], rr - o[1]); g.rect(x0, y0, PPU, PPU); } }); g.clip();
      const bw = Math.round(8 * S), bh = Math.round(5 * S);
      for (let y = 0; y < h; y += bh) for (let x = -((y / bh) % 2) * (bw >> 1); x < w; x += bw) {
        if (gmAt(A, G.x0 + (x + bw / 2) / PPU, G.z0 + (y + bh / 2) / PPU) !== 'p' && gmAt(A, G.x0 + x / PPU, G.z0 + y / PPU) !== 'p') continue;
        if (r() < 0.06) continue;
        const col = pal.slab[Math.floor(r() * pal.slab.length)], a = 1 - ao(G.x0 + x / PPU, G.z0 + y / PPU) * 0.4;
        R(g, x, y, bw, bh, pal.mortar); R(g, x + 1, y + 1, bw - 1, bh - 1, css(shade(col, a))); R(g, x + 1, y + 1, bw - 1, 1, 'rgba(255,255,255,.1)'); R(g, x + bw - 1, y + 1, 1, bh - 1, 'rgba(0,0,0,.12)');
      }
      g.restore();
    } else if (A.plaza) {
      const [cx, cz, rx, rz] = A.plaza, [x0, y0] = T(cx - rx, cz - rz), [x1, y1] = T(cx + rx, cz + rz), bw = Math.round(8 * S), bh = Math.round(5 * S);
      for (let y = Math.floor(y0); y < y1; y += bh) for (let x = Math.floor(x0) - ((y / bh) % 2) * (bw >> 1); x < x1; x += bw) {
        const mx = (x + bw / 2 - (x0 + x1) / 2) / ((x1 - x0) / 2), my = (y + bh / 2 - (y0 + y1) / 2) / ((y1 - y0) / 2);
        if (mx * mx + my * my > 1 || r() < 0.06) continue;
        const col = pal.slab[Math.floor(r() * pal.slab.length)], a = 1 - ao(G.x0 + x / PPU, G.z0 + y / PPU) * 0.4;
        R(g, x, y, bw, bh, pal.mortar); R(g, x + 1, y + 1, bw - 1, bh - 1, css(shade(col, a))); R(g, x + 1, y + 1, bw - 1, 1, 'rgba(255,255,255,.1)'); R(g, x + bw - 1, y + 1, 1, bh - 1, 'rgba(0,0,0,.12)');
        if (r() < 0.25) R(g, x + 2 + r() * (bw - 4), y + 2, 1, 1 + (r() < 0.5), 'rgba(0,0,0,.25)');   // 裂、坑
      }
    }
    // 車轍：沿第一、二條街
    A.streets.slice(0, 2).forEach((s) => { const pts = s[3] || [s[0], s[1]]; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L; for (let k = 0; k < L * PPU; k++) { if (r() < 0.12) continue; [-0.32, 0.32].forEach((o) => { const [x, y] = T(a[0] + (b[0] - a[0]) * k / (L * PPU) + nx * o, a[1] + (b[1] - a[1]) * k / (L * PPU) + nz * o); R(g, x, y, 1, 1, 'rgba(30,22,16,.35)'); R(g, x, y + 1, 1, 1, 'rgba(255,240,220,.06)'); }); } } });
    // 碎石（亮面在上、影在下）、草叢
    for (let i = 0; i < 1400 * S * S; i++) {
      const wx = G.x0 + r() * G.w, wz = G.z0 + r() * G.d, [x, y] = T(wx, wz), on = streetD(A, wx, wz) < 0;
      if (r() < 0.6) { const s2 = r() < 0.25 ? 2 : 1; R(g, x, y + s2, s2 + 1, 1, 'rgba(16,12,8,.4)'); R(g, x, y, s2, s2, r() < 0.5 ? 'rgba(150,140,128,.55)' : 'rgba(96,86,74,.6)'); R(g, x, y, 1, 1, 'rgba(255,245,230,.18)'); continue; }
      if (on) continue;
      const gc = pal.grass; R(g, x, y + 2, 4, 1, 'rgba(0,0,0,.2)'); R(g, x, y, 1, 2, gc[0]); R(g, x + 1, y - 1, 1, 3, gc[1]); R(g, x + 2, y, 1, 2, gc[2]); if (r() < 0.5) R(g, x - 1, y + 1, 1, 1, gc[1]);
    }
    if (A.rails) A.rails.forEach((pts) => { for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let k = 0; k < L * PPU; k += 1) { const [x, y] = T(a[0] + (b[0] - a[0]) * k / (L * PPU), a[1] + (b[1] - a[1]) * k / (L * PPU)); R(g, x - 6 * S, y - 1, 12 * S, 3, 'rgba(30,20,14,.22)'); } } });
    // 積水（底色；下雨時另外疊一片會反光的水面）
    A.puddles.forEach((p) => { const [cx, cy] = T(p[0], p[1]), rx = p[2] * PPU, ry = p[3] * PPU; for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) { const q = (x * x) / (rx * rx) + (y * y) / (ry * ry); if (q > 1) continue; R(g, cx + x, cy + y, 1, 1, q > 0.7 ? pal.puddle[0] : pal.puddle[1]); } R(g, cx - rx * 0.4, cy - ry * 0.5, rx * 0.5, 1, pal.puddle[2]); });
    return c;
  }

  // ---- 牆 ----
  // 一面牆的底：tone(x, y) 回傳 0–1（明暗坡上的位置，會抖動），或 [r,g,b]（直接上色，例如縫）
  function wallBase(g, kind, pal, w, h, r, seed) {
    const C = ramp(pal, kind), n = field(w, h, (r() * 1e6) | 0, Math.max(3, Math.round(PPU * 0.4))), nf = field(w, h, (r() * 1e6) | 0, 2), S = PPU / 16;
    const peelN = field(w, h, (r() * 1e6) | 0, Math.round(PPU * 0.5)), peelK = kind === 'plaster' || kind === 'red' ? 0.74 + r() * 0.1 : 2, mossK = r() * 0.6;
    const sub = ramp(pal, kind === 'red' ? 'brick' : 'mud');
    const tone = {
      plaster: (x, y) => 0.5 + n(x, y) * 0.3 + (nf(x, y) > 0.86 ? -0.12 : 0),
      red: (x, y) => 0.42 + n(x, y) * 0.32 + (nf(x, y) > 0.86 ? -0.12 : 0),
      mud: (x, y) => {   // 夯土：一層一層，層間一道暗縫，層裡有夯痕
        const L = Math.max(3, Math.round(0.17 * PPU)), b = Math.floor(y / L);
        if (y % L === 0) return shade(C[0], 0.92);
        return 0.3 + h2(b, seed) * 0.3 + n(x, y) * 0.25 + ((y % L) === 1 ? 0.12 : 0) + (nf(x, y) > 0.82 ? -0.25 : 0);
      },
      wood: (x, y) => {   // 板壁：直的木板，板縫、木紋、節
        const pw = Math.max(3, Math.round(0.2 * PPU)), i = Math.floor(x / pw), lx = x % pw;
        if (lx === 0) return shade(C[0], 0.8);
        const gr = Math.sin((y * 0.35 + h2(i, 3) * 40) + Math.sin(y * 0.11 + i) * 2.2 + lx * 0.9);
        return 0.3 + h2(i, seed) * 0.35 + (gr > 0.75 ? -0.18 : gr < -0.8 ? 0.1 : 0) + (lx === 1 ? 0.12 : lx === pw - 1 ? -0.1 : 0) + n(x, y) * 0.12;
      },
      stone: (x, y) => {   // 毛石：一排排高矮不一的石塊，上緣亮、下緣暗、灰縫
        const rh0 = Math.max(4, Math.round(0.26 * PPU)), row = Math.floor(y / rh0), ly = y % rh0, bw = Math.max(5, Math.round((0.3 + h2(row, 9) * 0.25) * PPU)), ox = Math.round(h2(row, 5) * bw), i = Math.floor((x + ox) / bw), lx = (x + ox) % bw;
        if (ly === rh0 - 1 || lx === 0) return shade(C[0], 0.7);
        return 0.25 + h2(i, row) * 0.4 + (ly === 0 ? 0.22 : ly === rh0 - 2 ? -0.15 : 0) + (lx === 1 ? 0.1 : 0) + (nf(x, y) > 0.84 ? -0.1 : 0);
      },
      ashlar: (x, y) => {   // 條石：大塊、齊整，鑿痕斜紋
        const rh0 = Math.max(5, Math.round(0.34 * PPU)), row = Math.floor(y / rh0), ly = y % rh0, bw = Math.max(9, Math.round(0.72 * PPU)), ox = (row % 2) * (bw >> 1), i = Math.floor((x + ox) / bw), lx = (x + ox) % bw;
        if (ly === rh0 - 1 || lx === 0) return shade(C[0], 0.75);
        return 0.3 + h2(i, row) * 0.3 + (ly === 0 ? 0.2 : ly === rh0 - 2 ? -0.12 : 0) + (((x + y * 2) % 5 === 0) ? -0.08 : 0) + n(x, y) * 0.15;
      },
      brick: (x, y) => {
        const bh = Math.max(3, Math.round(0.14 * PPU)), bw = bh * 2, row = Math.floor(y / bh), ox = (row % 2) * bh, i = Math.floor((x + ox) / bw);
        if (y % bh === bh - 1 || (x + ox) % bw === 0) return shade(C[0], 0.75);
        return 0.3 + h2(i, row) * 0.45 + ((y % bh) === 0 ? 0.15 : 0);
      },
    };
    tone.bluebrick = tone.brick;
    const f = tone[kind] || tone.plaster;
    fill(g.canvas, (x, y) => {
      let v = f(x, y); const yb = (h - y) / PPU, yt = y / PPU;
      let col = Array.isArray(v) ? v : null;
      if (peelK < 1 && peelN(x, y) > peelK && yb > 0.3) {   // 剝落：露出底下的土或磚，邊上一圈暗
        if (peelN(x, y) < peelK + 0.025) col = shade(C[0], 0.7); else col = pick(sub, 0.3 + nf(x, y) * 0.4, x, y);
      }
      if (!col) col = pick(C, v, x, y, 0.12);
      // 牆腳：水漬（往上一道道淡下去）、苔；簷下：煙燻與暗
      const wet = Math.max(0, 1 - yb / (0.55 + n(x, 3) * 0.35)), soot = Math.pow(Math.max(0, 1 - yt / (0.95 + nf(x, 1) * 0.15)), 1.4);   // 簷下：出簷擋掉天光，往下一大段都暗（鏡頭從上往下看，貼著簷的那段本來就被簷擋住）
      const bq = BAYER[(y & 3) * 4 + (x & 3)];
      const k = 1 - Math.round(wet * 3 + bq * 0.6) / 3 * 0.3 - Math.round(soot * 4 + bq * 0.6) / 4 * 0.5;   // 三階：像素畫的明暗一段一段
      if (wet > 0.25 && nf(x, y) * mossK > 0.33) col = mixc(col, [74, 92, 52], 0.55);
      return shade(col, k);
    });
    for (let i = 0; i < w * h / (160 * S * S); i++) { const x = r() * w, y = r() * h * 0.8; R(g, x, y, 1, 1 + (r() < 0.4) * S, 'rgba(30,22,16,.28)'); }   // 坑點
    if (kind === 'plaster' || kind === 'red' || kind === 'mud') for (let i = 0; i < 2 + r() * 3; i++) {   // 裂紋
      let x = r() * w, y = r() * h * 0.6; for (let k = 0; k < 6 * S + r() * 8 * S; k++) { R(g, x, y, 1, 1, 'rgba(24,18,12,.45)'); x += (r() - 0.5) * 1.6; y += 0.8 + r() * 0.4; }
    }
    for (let x = 0; x < w; x += 1) if (r() < 0.25) R(g, x, 0, 1, 1 + r() * 3 * S, 'rgba(14,10,8,.18)');   // 雨痕
  }

  // 門窗的位置（世界單位：x＝中心離牆中線、y＝下緣離牆腳、w、h）。貼圖（face）與零件（js/ui_local3d.js house 的門框、窗框）用同一張表
  function openings(B, side) {
    const out = [], w = B.w, hh = B.h;
    if (side !== 'front') { if (B.wins && side === 'side') out.push({ k: 'win', x: 0, y: hh * 0.42, w: 0.4, h: 0.34 }); return out; }
    let dw = 0;
    if (B.door) {
      let D = { gate: [0.95, Math.min(hh - 0.45, 1.5)], double: [0.85, Math.min(hh - 0.4, 1.3)], shop: [w * 0.5, Math.min(hh - 0.3, hh * 0.66)], niche: [0.9, Math.min(hh - 0.4, 1.15)], plain: [0.56, Math.min(hh - 0.4, 1.2)] }[B.door] || [0.56, 1.2];
      if (B.dwh) D = B.dwh;   // B2：門的寬高照佈局（石記鐵鋪淨寬 1.0）
      dw = D[0]; out.push({ k: 'door', kind: B.door, x: B.dx || 0, y: 0, w: D[0], h: D[1] });   // dx：門不在正中（B2 44×36 佈局才有）
    }
    const n = B.wins || 0, ww = 0.5, wh = 0.38, y = Math.min(hh * 0.42, hh - wh - 0.32), lim = w / 2 - ww / 2 - 0.22;
    if (n === 1) out.push({ k: 'win', x: Math.min(lim, Math.max(dw / 2 + 0.5, w * 0.28)) * (B.flip ? -1 : 1), y, w: ww, h: wh });
    else if (n === 2) [-1, 1].forEach((s) => out.push({ k: 'win', x: s * Math.min(lim, Math.max(dw / 2 + 0.45, w * 0.32)), y, w: ww, h: wh }));
    else for (let i = 0; i < n; i++) out.push({ k: 'win', x: (i - (n - 1) / 2) * Math.min(w / n, 1.1), y, w: ww, h: wh });
    return out.filter((q) => q.k === 'door' || Math.abs(q.x) + q.w / 2 < w / 2 - 0.05 && (!dw || Math.abs(q.x - (B.dx || 0)) - q.w / 2 > dw / 2 + 0.12));
  }
  // 窗：窗洞往裡暗（上緣、左緣的內影烘進來），窗櫺（方格、步步錦、冰裂三種），夜裡從格子透光
  function win(g, e, x, y, w, h, pal, v) {
    R(g, x, y, w, h, '#120e0b'); R(g, x, y, w, 2, '#0a0806'); R(g, x, y, 1, h, '#0c0a08');
    const L = '#6a5238', Ld = '#3e2e20';
    if (v === 0) { for (let i = 2; i < w - 1; i += 3) R(g, x + i, y, 1, h, L); for (let j = 2; j < h - 1; j += 3) R(g, x, y + j, w, 1, L); }
    else if (v === 1) { R(g, x + 1, y + 1, w - 2, 1, L); R(g, x + 1, y + h - 2, w - 2, 1, L); R(g, x + 1, y + 1, 1, h - 2, L); R(g, x + w - 2, y + 1, 1, h - 2, L); R(g, x + (w >> 1), y, 1, h, L); R(g, x, y + (h >> 1), w, 1, L); R(g, x + 3, y + 3, w - 6, 1, Ld); R(g, x + 3, y + h - 4, w - 6, 1, Ld); }
    else { const r = rng(x * 7 + y); for (let k = 0; k < w * h / 6; k++) { const px = x + r() * w, py = y + r() * h; R(g, px, py, 1 + (r() < 0.5) * 2, 1, L); R(g, px, py, 1, 1 + (r() < 0.5) * 2, L); } }
    if (e) { for (let j = 1; j < h; j += 2) for (let i = 1; i < w; i += 2) if ((i + j) % 4 !== 0) R(e, x + i, y + j, 1, 1, '#ffb060'); R(e, x + 1, y + h - 2, w - 2, 1, 'rgba(255,150,70,.6)'); }
  }
  function door(g, x, y, w, h, kind, r) {
    const D = kind === 'gate' ? ['#3a140e', '#5e2418', '#76301e'] : ['#24180f', '#3a2a1c', '#4e3a26'], pw = Math.max(2, Math.round(PPU * 0.12));
    R(g, x, y, w, h, D[1]);
    for (let i = 0; i < w; i++) { const lx = i % pw; R(g, x + i, y, 1, h, lx === 0 ? D[0] : lx === 1 ? D[2] : D[1]); }
    R(g, x + (w >> 1), y, 1, h, '#0e0906');
    R(g, x, y, w, Math.max(2, h * 0.08), 'rgba(0,0,0,.45)'); R(g, x, y, 2, h, 'rgba(0,0,0,.3)');   // 門洞裡的內影
    if (kind === 'gate') for (let j = 4; j < h - 2; j += Math.max(3, Math.round(PPU * 0.2))) for (let i = 2; i < w - 1; i += Math.max(3, Math.round(PPU * 0.2))) { R(g, x + i, y + j, 1, 1, '#c9a24a'); R(g, x + i, y + j + 1, 1, 1, '#5a4018'); }   // 門釘
    else { R(g, x + (w >> 1) - 2, y + (h >> 1), 1, 1, '#9c7a4a'); R(g, x + (w >> 1) + 1, y + (h >> 1), 1, 1, '#9c7a4a'); if (r() < 0.6) { R(g, x + 2, y + h * 0.25, (w >> 1) - 3, h * 0.3, '#b8a98a'); R(g, x + 3, y + h * 0.27, 1, h * 0.24, '#6e6250'); } }   // 門神紙（舊、半剝）
    R(g, x, y + h - 2, w, 2, 'rgba(10,8,6,.5)');
  }
  function face(B, pal, side, seed) {
    const r = rng(seed), wide = side === 'front' || side === 'back', W = Math.round((wide ? B.w : B.d) * PPU), H = Math.round(B.h * PPU);
    const c = cnv(W, H), g = c.getContext('2d'), ec = cnv(W, H), e = ec.getContext('2d');
    R(e, 0, 0, W, H, '#000');
    wallBase(g, B.wall, pal, W, H, r, seed);
    if (B.gable) return { map: c, emi: ec };
    const X = (x) => Math.round((B.w / 2 + x) * PPU), Y = (y, hh) => Math.round(H - (y + hh) * PPU);
    openings(B, side).forEach((q, i) => {
      const x = side === 'front' ? X(q.x - q.w / 2) : Math.round(W / 2 - q.w * PPU / 2), y = Y(q.y, q.h), w = Math.round(q.w * PPU), h = Math.round(q.h * PPU);
      if (q.k === 'win') { win(g, e, x, y, w, h, pal, (seed + i) % 3); return; }
      if (q.kind === 'shop') {   // 店面：裡頭暗、架上的貨、櫃台（櫃台另有零件）
        R(g, x, y, w, h, '#16110d'); R(g, x, y, w, 3, '#0a0806');
        for (let k = 0; k < 2; k++) { const sy = y + 4 + k * Math.round(h * 0.28); R(g, x + 1, sy + 3, w - 2, 1, '#4a3626'); for (let i2 = 1; i2 < w - 2; i2 += 3) R(g, x + i2, sy, 2, 3, ['#9c7a3a', '#5e7a8a', '#8e3426', '#c9b48a', '#7a8a5a'][(i2 + k * 2) % 5]); }
        R(e, x, y, w, h, 'rgba(255,150,70,.35)');
      } else if (q.kind === 'niche') {   // 窯神廟：空龕、香案
        R(g, x, y, w, h, '#100c0a'); R(g, x + 3, y + h - 8, w - 6, 5, '#2a2420'); R(g, x + 4, y + 3, w - 8, h * 0.4, '#1c1816'); R(e, x + (w >> 1) - 2, y + h - 10, 4, 2, '#ff9a50');
        for (let i2 = 0; i2 < 9; i2++) R(g, r() * W, H - 4 - r() * 10, 1, 3, 'rgba(10,8,6,.5)');
      } else door(g, x, y, w, h, q.kind, r);
    });
    return { map: c, emi: ec };
  }
  // 匾額：底色＋金邊＋三個金字（筆畫是幾道短橫豎，不寫真字）
  function plaque(col, pal, w, h) {
    const c = cnv(w, h), g = c.getContext('2d');
    R(g, 0, 0, w, h, '#1a120c'); R(g, 1, 1, w - 2, h - 2, '#c9a24a'); R(g, 2, 2, w - 4, h - 4, col); R(g, 2, 2, w - 4, 1, 'rgba(255,255,255,.15)');
    for (let k = 0; k < 3; k++) { const x = Math.round(w * (0.22 + k * 0.28)) - 2, y = 3; R(g, x, y + 1, 5, 1, '#ecd684'); R(g, x + 2, y, 1, h - 6, '#ecd684'); R(g, x, y + Math.round((h - 6) * 0.6), 5, 1, '#c9a24a'); }
    return c;
  }

  // 屋頂（w＝沿簷格數、h＝沿坡格數；簷在下緣）
  // 瓦：筒瓦（圓的那條：亮—中—暗）與板瓦溝（凹、暗）一壟一壟，每一排瓦的搭口有一道影；簷口一排瓦當（圓頭、亮）與滴水；
  //     屋脊下一段壓暗；變體：缺瓦、補瓦、苔、鳥糞白點。草：一束束往下順的草莖、一層層的影、簷口濕暗。板：順坡的木板、壓條、釘。
  function roofTex(kind, pal, w, h, seed, broken) {
    const r = rng(seed), c = cnv(w, h), g = c.getContext('2d'), C = ramp(pal, kind === 'plank' || kind === 'thatch' || kind === 'green' || kind === 'clay' ? kind : kind in pal ? kind : 'tile');
    const n = field(w, h, seed, 5), nf = field(w, h, seed + 7, 2), S = PPU / 16, cw = Math.max(4, Math.round(0.24 * PPU)), rowH = Math.max(3, Math.round(0.2 * PPU)), moss = r() * 0.5 + (broken ? 0.4 : 0);
    fill(c, (x, y) => {
      const t = y / h; let v;
      if (kind === 'thatch') {
        const tier = Math.floor(y / Math.max(4, Math.round(0.3 * PPU))), ly = y % Math.max(4, Math.round(0.3 * PPU)), str = Math.sin(x * 1.7 + h2(tier, x >> 2) * 6) > 0.4 ? 0.12 : 0;
        v = 0.35 + n(x, y) * 0.3 + str - (ly < 2 ? 0.25 : 0) - t * 0.08 + (nf(x, y) > 0.8 ? -0.2 : 0);
      } else if (kind === 'plank') {
        const pw = Math.max(4, Math.round(0.26 * PPU)), i = Math.floor(x / pw), lx = x % pw;
        if (lx === 0) return shade(C[0], 0.8);
        v = 0.3 + h2(i, seed) * 0.35 + (Math.sin(y * 0.4 + h2(i, 1) * 20 + lx) > 0.8 ? -0.15 : 0) + (lx === 1 ? 0.15 : 0) + n(x, y) * 0.1;
        if (y % Math.max(8, Math.round(PPU * 0.9)) === 0) return shade(C[1], 0.9);   // 壓條
      } else {
        const k = x % cw, row = Math.floor(y / rowH), ly = y % rowH, half = cw >> 1;
        if (k < half) v = [0.55, 0.85, 0.95, 0.7, 0.5, 0.4][Math.min(5, k * 6 / half | 0)];   // 筒瓦：左亮右暗
        else v = 0.12 + (k === half ? -0.1 : 0) + n(x, y) * 0.12;   // 板瓦溝
        if (ly === 0) v -= 0.22; else if (ly === 1 && k < half) v += 0.05;   // 搭口的影
        v += (n(x, y) - 0.5) * 0.15 - (t < 0.12 ? 0.25 : 0);
        if (y >= h - Math.max(2, Math.round(0.12 * PPU))) v = k < half ? 0.95 : 0.05;   // 瓦當、滴水
      }
      let col = pick(C, v, x, y, 0.15);
      if (kind !== 'plank' && nf(x, y) * moss > 0.42 && t > 0.2) col = mixc(col, [70, 88, 50], 0.6);
      return col;
    });
    if (kind !== 'thatch' && kind !== 'plank') {
      if (broken || r() < 0.5) for (let i = 0; i < (broken ? 6 : 2); i++) { const x = Math.floor(r() * (w - cw) / cw) * cw, y = r() * (h - rowH * 3); R(g, x, y, cw * (broken ? 1 + (r() < 0.5) : 1), rowH * (1 + (r() * 2 | 0)), '#0b0908'); R(g, x + 1, y + 1, 1, rowH, '#4a3a2c'); }   // 缺瓦（看得到椽）
      for (let i = 0; i < w * h / (300 * S * S); i++) R(g, r() * w, r() * h, 1, 1, 'rgba(230,226,214,.5)');   // 鳥糞、白點
    }
    R(g, 0, 0, w, Math.max(1, S | 0), 'rgba(0,0,0,.4)');
    return c;
  }

  // 重複的小貼圖（一單位＝16 格；箱子、岩壁等用世界單位的 UV）
  function repTex(kind, pal) {
    const c = cnv(PPU * 2, PPU * 2), r = rng(kind.length * 97 + 5), n = field(32, 32, kind.length * 31, 6);
    const C = (k) => (pal[k] || PAL.huiyao[k] || PAL.chishi[k] || PAL.duyin[k]).map((v) => (typeof v === 'string' ? hex(v) : v));
    const f = {
      rock: (x, y) => { const s = Math.floor(y / 5 + n(x, y) * 1.5); return C('rock')[Math.max(0, Math.min(5, 1 + (s % 4) + (n(x * 2, y) > 0.7 ? 1 : 0) - ((y + Math.floor(x / 9)) % 5 === 4 ? 1 : 0)))]; },
      crag: (x, y) => { const s = Math.floor(y / 4 + n(x, y) * 2); return [[78, 72, 68], [96, 90, 84], [116, 108, 100], [136, 128, 118], [156, 148, 136]][Math.max(0, Math.min(4, 1 + (s % 3) + (n(x * 2, y) > 0.68 ? 1 : 0) - ((y + Math.floor(x / 7)) % 6 === 5 ? 1 : 0)))]; },   // DEV-ART3-c 礦脈露頭的母岩：灰的、有層理（再染礦色）
      dark: (x, y) => { const v = n(x, y); return (r() < 0.012 ? C('dark')[3] : C('dark')[Math.floor(v * 3.99)]); },
      slag: (x, y) => pick(C('slag') || PAL.chishi.slag, n(x, y) * 0.6 + r() * 0.4, x, y, 0.6),
      brick: (x, y) => { const row = Math.floor(y / 3), ox = (row % 2) * 3; if (y % 3 === 2 || (x + ox) % 6 === 0) return [44, 30, 22]; return C('brick')[1 + ((Math.floor((x + ox) / 6) + row * 2) % 3)]; },
      timber: (x, y) => C('wood')[(y % 4 === 0) ? 0 : 1 + ((Math.floor(x / 7) + y) % 3 === 0 ? 1 : 0) + (n(x, y) > 0.6 ? 1 : 0)],
      crate: (x, y) => { const e = x % 16 < 2 || x % 16 > 13 || y % 16 < 2 || y % 16 > 13; return C('wood')[e ? 0 : (y % 4 === 3 ? 1 : 2 + (n(x, y) > 0.6 ? 1 : 0))]; },
      stone: (x, y) => { const row = Math.floor(y / 4), ox = (row % 2) * 3; if (y % 4 === 3 || (x + ox) % 6 === 0) return [60, 56, 50]; return C('stone')[1 + ((Math.floor((x + ox) / 6) * 5 + row) % 3)]; },
      ash: (x, y) => pick(PAL.huiyao.ash, n(x, y) * 0.7 + 0.15, x, y),
      log: (x, y) => { const cx = (x % 8) - 3.5, cy = (y % 8) - 3.5, d = Math.hypot(cx, cy); return d > 3.6 ? [40, 28, 18] : d > 2.8 ? [90, 64, 40] : d > 1.6 ? [176, 140, 96] : d > 0.9 ? [150, 116, 78] : [176, 140, 96]; },
      cloth: (x, y) => (Math.floor(x / 4) % 2 ? [216, 205, 181] : [60, 74, 100]),
      // DEV-ART3-d 零件用：漆過的紅柱（直紋、剝漆露木）、瓦脊（一節一節的脊瓦）、草頂的脊捲、條石
      lacquer: (x, y) => { const v = n(x, y); return v > 0.78 ? C('wood')[2] : C('red')[Math.max(0, Math.min(3, 1 + ((x % 5) === 0 ? -1 : (x % 5) === 2 ? 1 : 0) + (v < 0.25 ? -1 : 0)))]; },
      ridge: (x, y) => { const k = x % 6; return [[40, 46, 52], [70, 78, 88], [96, 106, 118], [84, 94, 104], [60, 68, 76], [44, 50, 58]][k].map((c) => c * (y % 8 === 0 ? 0.7 : 1) * (0.92 + n(x, y) * 0.16)); },
      thatchroll: (x, y) => pick(C('thatch'), 0.3 + n(x, y) * 0.4 + (Math.sin(x * 1.3 + y * 0.4) > 0.5 ? 0.15 : 0) - ((y % 6) === 0 ? 0.2 : 0), x, y),
      ashlar: (x, y) => { const row = Math.floor(y / 6), ox = (row % 2) * 6, i = Math.floor((x + ox) / 12); if (y % 6 === 5 || (x + ox) % 12 === 0) return C('ashlar')[0]; return C('ashlar')[Math.max(1, Math.min(4, 1 + Math.floor(((i * 7 + row * 3) % 5) / 1.7) + (y % 6 === 0 ? 1 : 0) - (n(x, y) > 0.7 ? 1 : 0)))]; },
    }[kind];
    return fill(c, f);
  }

  // 立牌（不規則的平面圖：樹、草、旗、柵、毛皮…）；回傳畫布，下緣中心是腳
  function standTex(kind, pal, seed) {
    const r = rng(seed || 7);
    let c, g;
    const make = (w, h) => { c = cnv(w, h); g = c.getContext('2d'); };
    if (kind === 'deadtree' || kind === 'tree') {
      make(40, 56);
      const br = (x, y, a, len, wd) => { for (let i = 0; i < len; i++) { R(g, x, y, wd, 1, '#2e241c'); R(g, x, y, 1, 1, '#4a3a2c'); x += Math.sin(a) * 0.9 + (r() - 0.5) * 0.6; y -= Math.cos(a) * 0.9; if (r() < 0.07 && len - i > 5) br(x, y, a + (r() < 0.5 ? -0.8 : 0.8), (len - i) * 0.6, Math.max(1, wd - 1)); } return [x, y]; };
      br(19, 55, 0, 22, 3); br(20, 46, -0.6, 16, 2); br(20, 42, 0.7, 16, 2); br(19, 36, -0.2, 14, 1);
      if (kind === 'tree') for (let i = 0; i < 160; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 15, x = 20 + Math.cos(a) * d * 1.2, y = 22 + Math.sin(a) * d * 0.8; R(g, x, y, 2, 2, ['#2e3a22', '#3f4a2a', '#56623a', '#6e7a46'][Math.min(3, Math.floor(r() * 2 + (y < 20 ? 2 : 0)))]); }
    } else if (kind === 'tuft') {
      make(12, 8); const gc = pal.grass || PAL.huiyao.grass;
      for (let i = 0; i < 9; i++) { const x = 1 + r() * 10, h = 3 + r() * 5; R(g, x, 8 - h, 1, h, gc[Math.floor(r() * 3)]); }
    } else if (kind === 'fence' || kind === 'wattle') {
      make(32, kind === 'fence' ? 20 : 12);
      if (kind === 'fence') for (let x = 0; x < 32; x += 4) { const h = 17 + ((x * 7) % 4); R(g, x, 20 - h, 3, h, '#4a3626'); R(g, x, 20 - h, 1, h, '#6a5238'); R(g, x + 1, 20 - h - 1, 1, 1, '#4a3626'); R(g, x + 2, 20 - h, 1, h, '#2e2016'); }
      else for (let x = 0; x < 32; x += 5) R(g, x, 0, 2, 12, '#4a3626');
      R(g, 0, kind === 'fence' ? 6 : 3, 32, 1, '#2e2016'); R(g, 0, kind === 'fence' ? 13 : 8, 32, 1, '#2e2016');
    } else if (kind === 'star' || kind === 'wine') {
      make(14, 22); const bg = kind === 'star' ? '#2e3e5c' : '#d8cdb5';
      R(g, 0, 0, 14, 20, bg); R(g, 0, 0, 14, 1, '#1a120c'); for (let i = 0; i < 14; i += 3) R(g, i, 20, 2, 2, kind === 'star' ? '#c9a24a' : '#b5382c');
      if (kind === 'star') { R(g, 6, 5, 2, 8, '#ecd684'); R(g, 3, 8, 8, 2, '#ecd684'); R(g, 5, 7, 4, 4, '#c9a24a'); }
      else { R(g, 1, 1, 12, 1, '#b5382c'); R(g, 4, 5, 6, 1, '#2b2723'); R(g, 6, 4, 2, 11, '#2b2723'); R(g, 3, 9, 8, 1, '#2b2723'); R(g, 4, 13, 6, 1, '#2b2723'); }
    } else if (kind === 'board') {
      make(28, 20); R(g, 0, 0, 28, 16, '#3a2a1e'); R(g, 1, 1, 26, 14, '#5a442e');
      for (let i = 0; i < 5; i++) { const x = 2 + i * 5, y = 2 + (i % 2) * 2; R(g, x, y, 4, 9, '#d8cdb5'); for (let k = 1; k < 8; k += 2) R(g, x + 1, y + k, 2, 1, '#6e6250'); }
      R(g, 4, 2, 1, 1, '#b5382c'); R(g, 18, 3, 1, 1, '#b5382c'); R(g, 2, 16, 2, 4, '#2e2016'); R(g, 24, 16, 2, 4, '#2e2016');
    } else if (kind === 'hides') {
      make(26, 22); R(g, 0, 2, 26, 1, '#5a442e'); R(g, 0, 0, 2, 22, '#4a3626'); R(g, 24, 0, 2, 22, '#4a3626');
      [[3, '#7a5232'], [10, '#5f4630'], [17, '#8a6a42']].forEach(([x, col]) => { R(g, x, 3, 6, 11, col); R(g, x + 1, 14, 4, 2, col); R(g, x, 3, 6, 1, '#a87a4e'); R(g, x + 2, 6, 1, 4, 'rgba(0,0,0,.25)'); });
    } else if (kind === 'rack') {
      make(24, 22); R(g, 0, 20, 24, 2, '#2e2016'); R(g, 0, 4, 24, 1, '#4a3626'); R(g, 0, 12, 24, 1, '#4a3626'); R(g, 1, 2, 2, 20, '#4a3626'); R(g, 21, 2, 2, 20, '#4a3626');
      for (let i = 0; i < 4; i++) { const x = 5 + i * 4; R(g, x, 0, 1, 18, '#8a8d90'); R(g, x, 0, 1, 2, '#c6bfb1'); R(g, x - 1, 13, 3, 1, '#5a442e'); }
    } else if (kind === 'laundry') {
      make(32, 22); R(g, 0, 2, 32, 1, '#2e2016'); R(g, 0, 0, 2, 22, '#4a3626'); R(g, 30, 0, 2, 22, '#4a3626');
      [[4, '#8a7a5a', 8], [13, '#5e7080', 10], [23, '#a8402e', 6]].forEach(([x, col, h]) => { R(g, x, 3, 6, h, col); R(g, x, 3, 6, 1, 'rgba(255,255,255,.2)'); });
    } else if (kind === 'dryrack') {
      make(32, 18); R(g, 0, 16, 32, 2, '#2e2016'); R(g, 1, 2, 2, 16, '#4a3626'); R(g, 29, 2, 2, 16, '#4a3626');
      [4, 10].forEach((y) => { R(g, 2, y, 28, 3, '#5a442e'); for (let x = 3; x < 29; x += 2) R(g, x, y - 1 + (x % 3 === 0), 2, 2, ['#5f8068', '#7a8a5a', '#9c8a46', '#42604c'][(x + y) % 4]); });
    } else if (kind === 'herb') {   // DEV-ART3-c 藥草一株：細莖、對生的葉、頂上幾點白花
      make(14, 14); const L = ['#2e4a26', '#3f6a30', '#5a8a3a', '#7aa84a'];
      for (let i = 0; i < 4; i++) { let x = 3 + i * 2.6 + r() * 1.5; const h = 7 + r() * 6; for (let y = 13; y > 13 - h; y--) { R(g, x, y, 1, 1, L[1]); if ((13 - y) % 3 === 1) { R(g, x - 2, y - 1, 2, 1, L[(i + y) % 2 ? 2 : 3]); R(g, x + 1, y - 1, 2, 1, L[2]); } x += (r() - 0.5) * 0.7; } R(g, x - 1, 13 - h - 1, 2, 2, r() < 0.5 ? '#e8e2c8' : '#d8c060'); }
      R(g, 2, 13, 10, 1, L[0]);
    } else if (kind === 'paws') {   // 獸跡：一串爪印（地面上的貼片，下緣朝鏡頭）
      make(32, 20);
      for (let i = 0; i < 5; i++) { const x = 3 + i * 6, y = 4 + (i % 2) * 8; R(g, x, y + 2, 3, 3, '#24180f'); R(g, x + 1, y + 1, 1, 1, '#24180f'); [[-1, 0], [1, -1], [3, -1], [4, 1]].forEach(([dx, dy]) => R(g, x + dx, y + dy, 1, 1, '#2e2014')); R(g, x, y + 5, 3, 1, 'rgba(120,90,60,.6)'); }
    } else if (kind === 'flame') {   // 火苗（兩片交叉）
      make(10, 14);
      for (let y = 0; y < 14; y++) { const t = y / 13, hw = Math.max(0, Math.sin(t * Math.PI * 0.95) * 4.6 * (0.6 + 0.4 * t)); for (let x = 0; x < 10; x++) { const d = Math.abs(x - 4.5 + Math.sin(y * 0.9) * 0.6); if (d > hw) continue; const k = d / (hw || 1); R(g, x, y, 1, 1, k < 0.35 && t > 0.35 ? '#fff0b0' : k < 0.7 ? (t > 0.3 ? '#ffb040' : '#ff8a30') : '#e0482a'); } }
    } else if (kind === 'banner') {   // DEV-ART3-d 破曉軍的長旗：深青底、白邊、一輪升起的日（不是真字）
      make(14, 36); const bg = pal.accent || '#2a3a5a';
      R(g, 0, 0, 14, 32, bg); R(g, 0, 0, 1, 32, '#d8d4c8'); R(g, 13, 0, 1, 32, '#d8d4c8'); R(g, 0, 0, 14, 1, '#1a1612');
      for (let i = 0; i < 14; i += 3) R(g, i, 32, 2, 3 + (i % 2), bg);
      R(g, 4, 10, 6, 3, '#e8d8a8'); R(g, 3, 13, 8, 1, '#e8d8a8'); R(g, 6, 5, 2, 3, '#e8d8a8'); R(g, 2, 8, 1, 1, '#e8d8a8'); R(g, 11, 8, 1, 1, '#e8d8a8'); R(g, 3, 18, 8, 1, '#d8d4c8'); R(g, 3, 22, 8, 1, '#d8d4c8');
      R(g, 1, 1, 12, 31, 'rgba(255,255,255,.04)');
    } else if (kind === 'pine') {   // 關外的松：一層層往下垂的針葉，背陰面帶雪
      make(40, 56); const L = ['#1a2a22', '#24382c', '#2f4636', '#3e5a44'];
      R(g, 18, 34, 4, 22, '#2e241c'); R(g, 18, 34, 1, 22, '#4a3a2c');
      for (let k = 0; k < 6; k++) { const y = 6 + k * 6, hw = 4 + k * 2.6; for (let i = 0; i < hw * 9; i++) { const x = 20 + (r() * 2 - 1) * hw, yy = y + r() * 7 - Math.abs(x - 20) * 0.25; R(g, x, yy, 2, 1, L[Math.min(3, Math.floor(r() * 2 + (x < 20 ? 2 : 0)))]); } for (let i = 0; i < hw * 1.5; i++) R(g, 20 + (r() * 2 - 1) * hw, y + 1 + r() * 2, 2, 1, '#d8dce2'); }
    } else if (kind === 'statue') {
      make(20, 12); R(g, 0, 6, 16, 6, '#3a3835'); R(g, 0, 6, 16, 1, '#5c5852'); R(g, 3, 7, 1, 4, '#262524'); R(g, 8, 8, 4, 1, '#262524'); R(g, 15, 4, 5, 5, '#45423e'); R(g, 15, 4, 5, 1, '#66625b'); R(g, 17, 6, 1, 1, '#1f1e1d');
    }
    return c;
  }

  // 遠景（一張長條：山與窯場的剪影；灰窯鎮是灰窯原的禿坡與窯煙，赤石廢礦是赭紅的斷崖）
  function backdropTex(kind, w, h) {
    const c = cnv(w, h), g = c.getContext('2d'), r = rng(kind.length * 13);
    const layers = kind === 'passpeaks' ? [['#8a94a4', 0.4, 46], ['#6a7484', 0.58, 34], ['#4e5664', 0.78, 20]] : kind === 'kilnhills' ? [['#6e6a66', 0.55, 30], ['#57524c', 0.72, 22], ['#47403a', 0.86, 14]] : [['#7a4a3a', 0.45, 40], ['#6a3a2a', 0.62, 30], ['#57301f', 0.8, 18]];
    layers.forEach(([col, base, amp], j) => {
      const ph = r() * 10;
      for (let x = 0; x < w; x++) {
        let y = h * base - amp * (0.5 + 0.5 * Math.sin(x / (40 + j * 17) + ph)) - amp * 0.4 * Math.sin(x / (13 + j * 5) + ph * 2);
        if (kind === 'redcliffs' && j === 2) y = Math.round(y / 6) * 6;   // 斷崖：一階一階
        if (kind === 'passpeaks') { y -= amp * 0.9 * Math.pow(Math.abs(Math.sin(x / (22 + j * 9) + ph)), 6); if (j === 0 && y < h * base - amp * 0.6) R(g, x, y, 1, 3, '#dfe4ea'); }   // 關外的尖峰，頂上積雪
        R(g, x, y, 1, h - y, col);
        if (j === 2 && x % 3 === 0) R(g, x, y, 1, 1, kind === 'kilnhills' ? '#6e665e' : '#a0583a');
      }
    });
    if (kind === 'kilnhills') for (let i = 0; i < 7; i++) { const x = 30 + r() * (w - 60), y = h * 0.6 + r() * 20; R(g, x, y - 18, 4, 18, '#3a2a22'); R(g, x - 3, y - 4, 10, 6, '#47403a'); }
    return c;
  }
  // DEV-ART3-d 光束：橫向兩邊淡、中間亮（像素一階一階），沿長邊下段淡出
  function beamTex() { const c = cnv(16, 64), g = c.getContext('2d'); for (let y = 0; y < 64; y++) for (let x = 0; x < 16; x++) { const a = Math.round(Math.sin(Math.PI * (x + 0.5) / 16) * 4) / 4 * Math.min(1, y / 20) * Math.min(1, (64 - y) / 10); if (a <= 0) continue; g.fillStyle = 'rgba(255,255,255,' + (a * 0.9).toFixed(2) + ')'; g.fillRect(x, y, 1, 1); } return c; }
  // 小圓點貼圖（煙、塵、雪）
  function dotTex(col, soft) { const c = cnv(8, 8), g = c.getContext('2d'); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const d = Math.hypot(x - 3.5, y - 3.5); if (d < (soft ? 3.8 : 2.2)) { g.fillStyle = col; g.globalAlpha = soft ? Math.max(0, 1 - d / 3.8) * 0.9 : 1; g.fillRect(x, y, 1, 1); } } return c; }

  window.SHL_STAGE3D_DATA = {
    PPU, PAL, MOOD, WX, AREA: { huiyao: HUIYAO, chishi: CHISHI }, sunDir, INTER, VEIN,
    FIG: 1.35,   // DEV-ART3-b：人物立牌的放大倍數（全場景共用；底是 1×1.5 單位）
    FIGV: { fig_man: 'man', fig_woman: 'woman', fig_elder: 'elder', fig_child: 'child', fig_soldier: 'soldier' },
    art: { groundTex, face, roofTex, repTex, standTex, backdropTex, dotTex, cnv, rng, openings, plaque, beamTex },
  };
  window.SHL_STAGE3D_DATA.art.interTex = interTex;   // DEV-ART3-g

  // ---------- DEV-ART3-l 回補：灰窯鎮、赤石廢礦自己的擺件（SD.PROPS 外掛口；js/stage3d_kit.js 載入時沿用這張表）與「何時」的條件 ----------
  const R3 = (k, nm, c, o) => k.matC(nm, () => k.phong(Object.assign({ color: c }, o || {})));
  window.SHL_STAGE3D_DATA.PROPS = {
    // 棚戶的煙囪：[種, x, z, 高]（磚砌、比屋頂高，頂上一圈黑）
    chimney: (k, p) => { const h = p[3] || 3.6; k.blk(k.G, 0.42, h, 0.42, 0, h / 2, 0, k.matC('chim', () => k.phong({ map: k.rep('brick') }))); k.blk(k.G, 0.54, 0.14, 0.54, 0, h, 0, k.dark); },
    // 窯神廟爐前一把香：[種, x, z]（香頭是會跳的火點）
    incense: (k) => { const T = k.T, em = k.matC('ember', () => { const m = k.phong({ color: 0x3a1408, emissive: new T.Color(0xff8a3a), emissiveIntensity: 1 }); k.W.fires.push(m); return m; });
      k.blk(k.G, 0.3, 0.16, 0.3, 0, 0.08, 0, R3(k, 'ipot', 0x4a3a22)); [-0.07, 0, 0.07].forEach((x, i) => { k.blk(k.G, 0.02, 0.42, 0.02, x, 0.36, i * 0.02, R3(k, 'istick', 0x8a3a24), false); k.blk(k.G, 0.05, 0.05, 0.05, x, 0.58, i * 0.02, em, false); }); },
    // 礦戶收料的秤：[種, x, z]：兩根柱一根橫木、吊著一桿秤（左秤盤盛著礦、右秤砣）；腳邊一筐礦
    steelyard: (k) => { const T = k.T, ir = R3(k, 'iron2', 0x2c2e32), ore = R3(k, 'orech', 0x6a4a3a, { flatShading: true });
      [-0.55, 0.55].forEach((x) => k.blk(k.G, 0.1, 1.9, 0.1, x, 0.95, -0.1, k.wood)); k.blk(k.G, 1.3, 0.1, 0.1, 0, 1.85, -0.1, k.wood);
      k.blk(k.G, 0.02, 0.4, 0.02, 0, 1.6, -0.1, ir, false); const bm = k.blk(k.G, 1.0, 0.04, 0.04, 0.05, 1.4, -0.1, k.wood, false); bm.rotation.z = 0.12;
      [[-0.35, 1.32], [-0.29, 1.32]].forEach(([x, y]) => k.blk(k.G, 0.015, 0.3, 0.015, x, y - 0.15, -0.1, ir, false));
      const pan = k.mesh(new T.CylinderGeometry(0.2, 0.16, 0.06, 8), ir); pan.position.set(-0.32, 1.0, -0.1); k.G.add(pan);
      [[-0.36, 0.05], [-0.26, -0.04], [-0.32, 0.0]].forEach(([x, z], i) => { const r = k.mesh(new T.DodecahedronGeometry(0.07 + i * 0.01, 0), ore); r.position.set(x, 1.07, z - 0.1); k.G.add(r); });
      k.blk(k.G, 0.1, 0.12, 0.1, 0.5, 1.2, -0.1, ir); k.blk(k.G, 0.012, 0.12, 0.012, 0.5, 1.33, -0.1, ir, false);
      const bk = k.mesh(new T.CylinderGeometry(0.3, 0.24, 0.42, 8), k.matC('basket', () => k.phong({ map: k.rep('thatchroll') }))); bk.position.set(0.6, 0.21, -0.5); k.G.add(bk);
      [[0.53, -0.53], [0.67, -0.45], [0.6, -0.6]].forEach(([x, z]) => { const r = k.mesh(new T.DodecahedronGeometry(0.11, 0), ore); r.position.set(x, 0.44, z); k.G.add(r); }); },
    // 千機閣分閣（YK-05，背景、不掛名）：岩壁上露出來的銅齒輪、一扇鐵框小窗、一根銅管：[種, x, z]
    gears: (k) => { const T = k.T, cu = k.matC('copper', () => k.phong({ color: 0x8a5228, specular: 0x6a4a2a, shininess: 30 })), dk = R3(k, 'gdark', 0x1a1c20);
      [[0, 2.4, 0.75], [0.95, 1.55, 0.5], [-0.75, 1.3, 0.42]].forEach(([x, y, r], i) => { const g = k.mesh(new T.CylinderGeometry(r, r, 0.16, 14), cu); g.rotation.x = Math.PI / 2; g.position.set(x, y, 0); k.G.add(g);
        const hub = k.mesh(new T.CylinderGeometry(r * 0.3, r * 0.3, 0.2, 8), dk); hub.rotation.x = Math.PI / 2; hub.position.set(x, y, 0.03); k.G.add(hub);
        for (let t = 0; t < 10; t++) { const a = t / 10 * Math.PI * 2 + i * 0.3, b = k.blk(k.G, 0.16, 0.14, 0.14, x + Math.cos(a) * (r + 0.05), y + Math.sin(a) * (r + 0.05), 0, cu, false); b.rotation.z = a; } });
      k.blk(k.G, 0.7, 0.5, 0.08, -1.5, 2.6, 0.02, dk); k.blk(k.G, 0.78, 0.06, 0.1, -1.5, 2.88, 0.03, cu, false); k.blk(k.G, 0.78, 0.06, 0.1, -1.5, 2.32, 0.03, cu, false);
      const pipe = k.mesh(new T.CylinderGeometry(0.07, 0.07, 1.6, 6), cu); pipe.position.set(1.6, 2.6, 0.05); pipe.rotation.z = 0.25; k.G.add(pipe); },
    // 井架上垂下來的繩與吊桶：[種, x, z]（跟 headframe 放同一點）
    hoist: (k) => { const T = k.T; k.blk(k.G, 0.03, 2.9, 0.03, -0.45, 2.75, 0, R3(k, 'rope2', 0x8a7a5a), false);
      const b = k.mesh(new T.CylinderGeometry(0.24, 0.19, 0.36, 8), k.wood); b.position.set(-0.45, 1.1, 0); k.G.add(b); k.blk(k.G, 0.5, 0.04, 0.04, -0.45, 1.36, 0, k.dark, false); },
  };
  // 灰窯鎮：說書人照規則在街上（js/ui.js sceneStreet 畫出他的 .fig）才有聽書的一圈
  window.SHL_STAGE3D_DATA.TAGS = { huiyao: (W, S, tag) => { const L = window.SHL_LOCAL3D, C = L && L._x && L._x.cur(); if (C && C.el.querySelector('.fig[data-a=street][data-v=np_story]')) tag('story'); } };
})();
