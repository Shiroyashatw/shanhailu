/* 《山海錄》DEV-ART3-k（C 包）立體場景——營地類：破曉營（poxiao，含關外難民營 gd49）、撿骨師營地（shigu）、鴉巢（yachao）。
 * 須在 js/ui_local3d_exit.js 之後載入（接 SHL_LOCAL3D._x 的 onBuild／onLayout／onFrame）；掛在 SHL_STAGE3D_DATA 的 AREA、STYLE、PAL、INTER、FOLK、PROPS、CAMP。
 * 三處照分鏡 docs/design/scene-boards-huiyao-v0.1.md 3.3、5.2、4.3；資料（js/data.js）三處都是城鎮畫面，gd49 是破曉營區裡的小地點（野外畫面）。
 *
 * ・新擺件（N0，照 A 包定的外掛口：SD.PROPS[種類] = (kit, p, seed) => …；kit 由 js/ui_local3d.js kitOf 給）。之後的包（驛站、稅卡、暗路、動態地點）直接在擺設表寫同樣的列：
 *     ['tent', x, z, 種, 寬, 深, 高, 轉向, {選項}]   N5 帳篷。種＝army 軍帳（矮牆、屋脊、補丁、門簾捲起）｜torn 破帳（塌、破洞、歪桿）｜canvas 帆布棚（四根桿撐一片、四面通透）｜lean 披棚（一坡黑布斜靠在樹枝上）
 *                                         選項：cloth 布色、stripe 腰帶色（null＝沒有）、open 門開多大 0–1、bones 1＝骨架撐的棚、lamp 1＝棚角掛一盞軍燈、patch 補丁多寡 0–1
 *     ['animal', x, z, 種, 朝右?, 縮放]     N10 動物立牌。種＝horse 馬｜mule 騾（馱著貨）｜vulture 禿鷲（停著）｜crow 烏鴉（單隻，停著）
 *     ['crows', x, z, 停的點, 飛的隻數, 盤旋半徑, 盤旋高度]   N10 烏鴉群：停的點＝[[dx, 高, dz], …]（相對 x、z）或一個數字（在 x、z 上方一團樹冠裡隨機）；fx 開著會換枝、跳、整群盤旋；紅霧潮時（狀態 redmist）全飛走
 *     ['vultures', x, z, 隻數, 半徑, 高度]   N10 禿鷲在天上慢慢盤旋
 *     ['stockade', x1, z1, x2, z2, 高]     營柵（削尖的原木一根根排）
 *     ['bonerow', x, z, 種, 根數, 長, 轉向]  骨列（femur 長骨／rib 肋骨／skull 頭骨；照大小由大到小、間距一樣）
 *     ['bigtree', x, z, 高, 樹上屋?]       大枯樹（分叉、布條）＋樹上小屋（樹枝與黑布搭的，像鳥窩；有繩垂到地上、一盞小燈 W.camp.lamps）
 *     ['dawnflag', x, z, 高]               三面舊旗縫成的大旗（繡半個日頭）；['dummy', x, z, 截?] 訓練樁；['stretcher', x, z, 轉向, 蓋布?] 擔架
 *     ['cloths', x, z, 長, 轉向] 晾著的布（洗過還發紅）；['tagpole', x, z] 掛軍牌的桿；['boardrack', x, z] 軍令牌的木牌架；['weapons', x, z] 兵器堆；['gearcloth', x, z] 布上攤著的裝備
 *     ['totem', x, z] 羽飾圖騰柱；['mapskin', x, z] 地圖皮；['campfire', x, z] 裝飾用的營火（沒有亮環、不可點）；['mist', x, z, 寬, 高, 深] 紅霧（會飄）；['rags', x, 高, z, 長] 樹枝上的布條
 *     ['target', x, z] 箭靶；['medstove', x, z] 傷兵帳外的藥爐；['helmet', x, z] 地上的頭盔；['bonepile', x, z] 沒排的碎骨與破甲；['hitch', x, z, 長] 拴馬樁
 * ・人物換色（N2 補自己的）：SD.CAMP.fig(v, dir, k, 姿勢, flip)＝一張 16×24 的畫布；v＝dawn 破曉兵｜hurt 傷兵（白布）｜refugee 難民｜bone 撿骨師｜crow 鴉衛｜medic 醫者（其餘照 icons_stand.js 的換色）；
 *   姿勢＝A 包的 SHL_STAND.person 姿勢（sit、sitlow、squat、point、side、back、armsfold、lift…，拿 clerk 那一副換色）或 swing／strike（主角的揮鎬換成棍：操練）
 * ・擺設表多的欄：decor 第 6 欄＝{ npc（這是哪個有名字的人）、pose、alt（另一個姿勢：輪流換＝在動）、anim（[每幀毫秒, 幀數]：姿勢的幀輪流）、flip、y、crow（肩上一隻烏鴉）、when（'night'、'!night'、'muster'、'!muster'、'redmist'、'plague'… 用逗號並列＝都要成立）}；
 *   cond＝[[when, [擺件…]]]：狀態成立才擺出來；movers（破曉營寫在 FOLK.poxiao.bg）＝會走的背景人 { v, path [[x, z(, y)]…], sp, loop, when, wait }。
 * ・狀態（只讀、只影響畫面）：夜／日（時辰）、muster（獸潮進行中，或從軍的人收到守線召集／正在守線：S.ident.x.mil.line）、plague（時疫在這一帶）、redmist（紅霧潮正打著）、crowrep（鴉衛聲望 ≥6）。 */
'use strict';

(function () {
  const SD = window.SHL_STAGE3D_DATA, L3 = window.SHL_LOCAL3D, X = L3 && L3._x;
  if (!SD || !SD.STYLE || !X) return;
  const ART = SD.art, SS = window.SHL_STAND;
  const P = (a) => a.map((s) => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)]);
  const R = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const AREAS = ['poxiao', 'shigu', 'yachao'];

  // ================== 色盤與風格 ==================
  const base = SD.PAL.duyin;
  SD.PAL.poxiao = Object.assign({}, base, {
    id: 'poxiao', main: '#a08a5a', sub: '#4a3a26', accent: '#1e4a52', bounce: '#9a7a48',
    earth: P(['#6e5a38', '#7a6440', '#866e48', '#927850', '#9e8258']),   // 黃土
    road: P(['#9a8456', '#a68e5e', '#b09866', '#bca26e']),                 // 踩實的黃土（校場、營道）
    wild: P(['#5e4e34', '#6a5a3c', '#766444', '#82704c']),
    grass: ['#6e6434', '#8a7c44', '#a89656'], puddle: ['#3a3226', '#4a4030', '#8a7a5e'],
    lantern: '#b0402a',
  });
  SD.PAL.shigu = Object.assign({}, base, {
    id: 'shigu', main: '#b0a898', sub: '#2e2824', accent: '#c23a2a', bounce: '#6a5a50',
    earth: P(['#2e2824', '#3a322c', '#463c34', '#524840', '#5e544a']),     // 焦土
    road: P(['#5a524a', '#665e54', '#72695e', '#7e7468']),
    wild: P(['#3a2622', '#46302a', '#523a32', '#5e443a']),                 // 往西發紅
    grass: ['#3a3430', '#4a4440', '#5a5450'], puddle: ['#221c1a', '#2e2624', '#6a5a54'],
    lantern: '#c08a3a',
  });
  SD.PAL.yachao = Object.assign({}, base, {
    id: 'yachao', main: '#6a6258', sub: '#1a1816', accent: '#8e2a26', bounce: '#4a4038',
    earth: P(['#24201c', '#2e2924', '#38322c', '#433c34', '#4e463c']),     // 落葉與黑土
    road: P(['#4a4236', '#544b3e', '#5e5446', '#685e4e']),
    wild: P(['#1e1b18', '#26221e', '#2e2a25', '#36312b']),
    grass: ['#3a3226', '#4a4030', '#7a7468'], puddle: ['#141210', '#1e1a16', '#4a4440'],
    lantern: '#c08a3a',
  });
  const style = (o) => Object.assign({ wallMap: {}, walls: { wood: 1 }, roofMap: {}, roofs: { gable: 1 }, tileMap: {}, tiles: { plank: 1 }, postMap: {}, plinth: 'stone', ground: 'sand', propMap: {} }, o);
  SD.STYLE.poxiao = style({
    name: '破曉營', pal: 'poxiao', flora: ['tuft'], props: ['tent', 'stockade', 'dummy', 'dawnflag', 'chevaux', 'stretcher', 'cloths', 'tagpole', 'boardrack', 'animal'],
    light: { tint: 0xffe0b0, tintK: 0.18, sky: 0xd8c8a8, skyK: 0.2, fog: 1.05, fogC: 0xc8b490, mist: 0.04, contrast: 1.18, sat: 0.95, gain: [1.05, 1.0, 0.92], ao: 1.1, bloom: 0.9, sun: 1.12 },
    tall: 1, density: '中而有序：一圈木柵圍成方營，北排帳篷、正中校場、西側傷兵帳；營門外是難民的灰布棚',
    landmarks: ['校場上三面舊旗縫成的大旗（dawnflag：全場最高）', '訓練樁一排（dummy，有的只剩半截）', '傷兵帳外晾著還發紅的布（cloths）', '軍需帳旁一串串軍牌（tagpole）'], backdrop: 'steppe',
  });
  SD.STYLE.shigu = style({
    name: '撿骨師營地', pal: 'shigu', flora: [], props: ['tent', 'bonerow', 'weapons', 'gearcloth', 'mist'],
    light: { tint: 0xffc0a0, tintK: 0.22, sky: 0xc8a8a0, skyK: 0.3, fog: 0.85, fogC: 0xa88078, mist: 0.18, contrast: 1.12, sat: 0.82, gain: [1.06, 0.97, 0.94], ao: 1.2, bloom: 1.0 },
    tall: 1, density: '空：一座骨架撐的棚、棚前排得整整齊齊的骨頭；西邊往下是紅霧',
    landmarks: ['骨列（bonerow：長骨、肋骨、頭骨各一排，照大小排）', '骨架撐的棚與棚角一盞軍燈', '西邊的紅霧（mist）'], backdrop: 'redmist',
  });
  SD.STYLE.yachao = style({
    name: '鴉巢', pal: 'yachao', flora: ['deadtree'], props: ['bigtree', 'crows', 'tent', 'totem', 'mapskin', 'rags'], propMap: { tree: 'deadtree' },
    light: { tint: 0xb8c0c8, tintK: 0.3, sky: 0x8a9098, skyK: 0.4, fog: 0.7, fogC: 0x5e6066, mist: 0.2, contrast: 1.22, sat: 0.7, gain: [0.98, 0.98, 1.02], ao: 1.4, bloom: 0.9, sun: 0.75 },
    tall: 1, density: '近而陰：一片枯樹林把天遮住，正中一棵最大的老枯樹，樹上掛著小屋',
    landmarks: ['大枯樹與樹上小屋（bigtree）', '停滿枝頭的烏鴉（crows）', '枝上不同顏色的布條（rags）'], backdrop: 'deadwood',
  });

  // 遠景：三處各一條（其餘照原本的畫法）
  const bdOrig = ART.backdropTex;
  ART.backdropTex = function (kind, w, h) {
    if (kind !== 'steppe' && kind !== 'redmist' && kind !== 'deadwood') return bdOrig(kind, w, h);
    const c = ART.cnv(w, h), g = c.getContext('2d'), r = ART.rng(kind.length * 17 + 3);
    if (kind === 'deadwood') {   // 一層層枯樹的剪影
      [['#3a3c40', 0.5, 0.9], ['#2a2c30', 0.66, 1.1], ['#1c1d20', 0.82, 1.3]].forEach(([col, b, s]) => {
        R(g, 0, h * b, w, h, col);
        for (let x = 0; x < w; x += 10 + r() * 22) {
          const th = (30 + r() * 60) * s, tw = 2 + Math.round(r() * 2); R(g, x, h * b - th, tw, th, col);
          for (let k = 0; k < 4; k++) { const y = h * b - th * (0.4 + r() * 0.55), L = 6 + r() * 14, d = r() < 0.5 ? -1 : 1; for (let i = 0; i < L; i++) R(g, x + d * i, y - i * 0.6, 1, 1, col); }
        }
      });
      return c;
    }
    const red = kind === 'redmist', layers = red ? [['#8a6a66', 0.5, 30], ['#6a504c', 0.66, 22], ['#4a3834', 0.82, 14]] : [['#b8a27a', 0.55, 16], ['#9a8462', 0.7, 12], ['#7a684c', 0.84, 8]];
    layers.forEach(([col, b, amp], j) => {
      const ph = r() * 10;
      for (let x = 0; x < w; x++) { const y = h * b - amp * (0.5 + 0.5 * Math.sin(x / (50 + j * 23) + ph)) - amp * 0.3 * Math.sin(x / (17 + j * 7) + ph * 2); R(g, x, y, 1, h - y, col); }
    });
    if (red) {   // 西邊（左）一大片紅霧往上湧，越往右越淡
      for (let y = 0; y < h; y++) for (let x = 0; x < w * 0.55; x++) {
        const a = Math.max(0, 1 - x / (w * 0.55)) * (0.25 + 0.75 * Math.min(1, y / (h * 0.7))) * (0.85 + 0.15 * Math.sin(x / 9 + y / 5));
        if (a > 0.05) { g.fillStyle = 'rgba(196,58,40,' + (a * 0.8).toFixed(2) + ')'; g.fillRect(x, y, 1, 1); }
      }
    } else for (let i = 0; i < 5; i++) { const x = 40 + r() * (w - 80), y = h * 0.55; R(g, x, y - 10, 2, 10, '#6a5a40'); R(g, x + 2, y - 10, 6, 3, '#7a3a2a'); }   // 遠處的哨旗
    return c;
  };

  // ================== 小工具：畫布、人物換色 ==================
  const TEX = {};
  const cv = (key, w, h, draw) => TEX[key] || (TEX[key] = (() => { const c = ART.cnv(w, h); draw(c.getContext('2d'), w, h); return c; })());
  // 由字串列畫一張像素圖（'.'＝透明）
  const rows = (key, rs, pal) => cv(key, rs[0].length, rs.length, (g) => rs.forEach((row, y) => { for (let x = 0; x < row.length; x++) { const ch = row[x]; if (ch !== '.' && pal[ch]) R(g, x, y, 1, 1, pal[ch]); } }));
  // 人物換色：主角那一副（js/icons_stand.js）的衣、帽、靴換成這裡的顏色。字母→原色（icons_stand.js 的 PAL）
  const BASEC = { z: '#3f5866', s: '#587888', S: '#8fb0bc', t: '#cfa878', B: '#a57a4a', b: '#75502f', n: '#40291a', u: '#2a3944', 3: '#736d64', 4: '#9c958a' };
  const VARS = {
    dawn: { z: '#1c3a40', s: '#2c5a60', S: '#4e8088', t: '#8a9098', B: '#5a6068', b: '#3a4048', u: '#14282c' },                 // 破曉兵：深青、鐵盔、金色的腰帶
    hurt: { z: '#1c3a40', s: '#d8d0c0', S: '#efe8da', t: '#d8d0c0', B: '#e8e0d0', b: '#a8a090', u: '#14282c' },                 // 傷兵：身上、頭上纏著白布
    refugee: { z: '#4a4640', s: '#6a655c', S: '#8a847a', t: '#5a5650', B: '#6e685e', b: '#4a453e', u: '#3a3630' },
    bone: { z: '#5e5a52', s: '#a8a294', S: '#cfc8b8', t: '#3a3632', B: '#4e4842', b: '#2e2a26', u: '#3e3a34' },                  // 撿骨師：灰白的舊袍、黑頭巾
    crow: { z: '#141418', s: '#26262c', S: '#3c3c44', t: '#7a1e1e', B: '#22201e', b: '#141210', u: '#0e0e12' },                  // 鴉衛：全黑、紅頭巾
    medic: { z: '#5e5a52', s: '#d8d0c0', S: '#efe8da', t: '#8e3426', B: '#4a3e34', b: '#2e2620', u: '#3e3a34' },
    staff: { 3: '#6a5238', 4: '#8a6e4a' },   // 姿勢的鎬頭換成棍（操練）
  };
  function recolor(key, src, map, base) {
    return TEX[key] || (TEX[key] = (() => {
      const c = ART.cnv(src.width, src.height), g = c.getContext('2d'); g.drawImage(src, 0, 0);
      const d = g.getImageData(0, 0, c.width, c.height), a = d.data, M = {};
      Object.keys(map).forEach((k) => { const B0 = base || BASEC; if (B0[k]) M[B0[k].slice(1)] = map[k]; });
      for (let i = 0; i < a.length; i += 4) {
        if (!a[i + 3]) continue;
        const h = ((1 << 24) | (a[i] << 16) | (a[i + 1] << 8) | a[i + 2]).toString(16).slice(1), to = M[h];
        if (to) { a[i] = parseInt(to.slice(1, 3), 16); a[i + 1] = parseInt(to.slice(3, 5), 16); a[i + 2] = parseInt(to.slice(5, 7), 16); }
      }
      g.putImageData(d, 0, 0); return c;
    })());
  }
  // 一張人物：v＝換色（VARS 的鍵；沒有的照 icons_stand.js 的路人色）；pose＝swing／strike／crouch（側面，flip＝朝右）
  // A 包的人物姿勢（SHL_STAND.person：sit、sitlow、squat、point、armsfold、back、side…）：拿 clerk 那一副（衣色不跟別的字撞）＋斗笠，換成這裡的顏色
  const BASEP = { z: '#1d3a2c', s: '#2f5a45', S: '#5f9a7a', t: '#cfa878', B: '#a57a4a', b: '#75502f' };
  const PHEAD = { medic: 'bun', woman: 'bun' };
  function fig(v, dir, k, pose, flip) {
    const V = VARS[v];
    if (pose && SS.person && SS.PERSON && SS.PERSON.poses[pose]) {
      if (!V) return SS.person(pose, v, k || 0, flip);
      const key = 'person:' + pose + ':' + v + ':' + (k || 0) + ':' + (flip ? 1 : 0), src = SS.person(pose, 'clerk', k || 0, flip, PHEAD[v] || 'hat');
      const M = {}; Object.keys(BASEP).forEach((c) => { if (V[c]) M[c] = V[c]; });
      return recolor(key, src, M, BASEP);
    }
    if (pose) return recolor('pose:' + pose + ':' + (flip ? 1 : 0) + ':' + v, SS.pose(pose, flip), Object.assign({}, V || {}, pose !== 'crouch' ? VARS.staff : {}));
    if (!V) return SS.fig(dir || 0, k || 0, false, v);
    return recolor('fig:' + v + ':' + (dir || 0) + ':' + (k || 0), SS.fig(dir || 0, k || 0, false), V);
  }
  const setTex = (m, c) => { const t = X.tx(c); if (m.material.map !== t) { m.material.map = t; m.material.needsUpdate = true; } };

  // ================== 擺件（N0：SD.PROPS[種類] = (kit, p, seed)；kit 是 js/ui_local3d.js kitOf 給的零件） ==================
  // 這個檔裡的擺件寫成 (c) => …：c＝kit 加上 p、seed、postM（一根方柱），matC／lantern／rep 照 ui_local3d.js 內部的寫法（多帶 W、pal）
  const PR = {};
  const ctxOf = (k, p, seed) => Object.assign({}, k, {
    p, seed, matC: (W, key, f) => k.matC(key, f), rep: (kind) => k.rep(kind), lantern: (W, parent, x, y, z, s) => k.lantern(parent, x, y, z, s),
    postM: (h, px, pz, mt) => k.add(k.mesh(new k.T.BoxGeometry(0.14, h, 0.14), mt || k.wood), px, h / 2, pz),
  });
  const camp = (W) => W.camp || (W.camp = { birds: [], mist: [], lamps: [], vult: [] });
  const live = (o) => { o.userData.live = 1; return o; };
  // 帆布的貼圖（2×2 單位一張、重複貼）：底色抖動、補丁（換一個顏色、縫線一點一點）、破洞（透明）、腰帶
  function canvasTex(cloth, patch, holes, stripe, seed) {
    return cv('cloth:' + cloth + patch + holes + stripe + seed, 32, 32, (g) => {
      const r = ART.rng(seed * 7 + 3), c0 = cloth;
      for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const v = r(); R(g, x, y, 1, 1, v < 0.18 ? shade(c0, 0.9) : v > 0.9 ? shade(c0, 1.07) : c0); }
      for (let x = 0; x < 32; x += 16) R(g, x, 0, 1, 32, shade(c0, 0.93));   // 一幅一幅縫起來的縫
      const np = Math.round(patch * 4);
      for (let i = 0; i < np; i++) {
        const px = Math.floor(r() * 26), py = Math.floor(r() * 24), pw = 4 + Math.floor(r() * 5), ph = 4 + Math.floor(r() * 5), pc = [shade(c0, 0.72), shade(c0, 1.12), '#7a6a52', '#4a5a5e'][Math.floor(r() * 4)];
        R(g, px, py, pw, ph, pc); for (let k = 0; k < pw; k += 2) { R(g, px + k, py, 1, 1, '#2a241e'); R(g, px + k, py + ph - 1, 1, 1, '#2a241e'); }
      }
      if (stripe) { R(g, 0, 24, 32, 3, stripe); R(g, 0, 27, 32, 1, shade(stripe, 0.7)); }
      R(g, 0, 30, 32, 2, shade(c0, 0.62));   // 下緣沾了泥
      for (let i = 0; i < holes * 6; i++) { const hx = Math.floor(r() * 28), hy = Math.floor(r() * 20); g.clearRect(hx, hy, 2 + Math.floor(r() * 3), 1 + Math.floor(r() * 2)); }
    });
  }
  function shade(hex, k) { const n = parseInt(hex.slice(1), 16), f = (v) => Math.max(0, Math.min(255, Math.round(v * k))); return '#' + ((1 << 24) | (f(n >> 16) << 16) | (f((n >> 8) & 255) << 8) | f(n & 255)).toString(16).slice(1); }
  // 三角面組的幾何（不共用頂點：一面一個法線，像素畫的硬邊）；uv＝世界單位 ÷2（貼圖 2 單位一張）
  function triGeo(T, tris) {
    const pos = [], uv = [];
    tris.forEach(([a, b, c, ua, ub, uc]) => { pos.push(...a, ...b, ...c); uv.push(...ua, ...ub, ...uc); });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g;
  }
  const quad = (L, a, b, c, d, ua, ub, uc, ud) => { L.push([a, b, c, ua, ub, uc], [a, c, d, ua, uc, ud]); };
  // 帳篷的身子：矮牆＋兩坡（往下凹 sag）＋前後的五角形（前面另外畫門）；屋脊沿 z（門朝 +z）
  function tentGeo(T, w, d, h, hw, sag) {
    const L = [], x = w / 2, z = d / 2, sl = Math.hypot(x, h - hw), mid = (a, b, s) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - s, (a[2] + b[2]) / 2];
    [-1, 1].forEach((sx) => {
      quad(L, [sx * x, 0, z], [sx * x, 0, -z], [sx * x, hw, -z], [sx * x, hw, z], [z, 0], [-z, 0], [-z, hw / 2], [z, hw / 2]);
      const e0 = [sx * x, hw, z], e1 = [sx * x, hw, -z], r0 = [0, h, z], r1 = [0, h, -z], m0 = mid(e0, r0, sag), m1 = mid(e1, r1, sag), v = (k) => hw / 2 + k * sl / 4;
      quad(L, e0, e1, m1, m0, [z, v(0)], [-z, v(0)], [-z, v(1)], [z, v(1)]); quad(L, m0, m1, r1, r0, [z, v(1)], [-z, v(1)], [-z, v(2)], [z, v(2)]);
    });
    [-1, 1].forEach((sz) => {
      const zz = sz * z, a = [-x, 0, zz], b = [x, 0, zz], c = [x, hw, zz], e = [-x, hw, zz], t = [0, h, zz], U = (p) => [p[0] / 2, p[1] / 2];
      L.push([a, b, c, U(a), U(b), U(c)], [a, c, e, U(a), U(c), U(e)], [e, c, t, U(e), U(c), U(t)]);
    });
    return triGeo(T, L);
  }
  PR.tent = (c) => {
    const { T, W, p, mesh, phong, matC, G } = c, kind = p[3] || 'army', o = Object.assign({}, p[8] || {});
    const w = p[4] || 2.4, d = p[5] || 2.6, h = p[6] || 2.0, dark = matC(W, 'camp:dark', () => phong({ color: 0x1e1712 })), pole = matC(W, 'camp:pole', () => phong({ color: 0x4a3a28 }));
    const cloth = o.cloth || (kind === 'torn' ? '#7a7466' : kind === 'lean' ? '#24232a' : kind === 'canvas' ? '#a8a08c' : '#b8b09a');
    const stripe = o.stripe === null ? null : o.stripe || (kind === 'army' ? '#1e4a52' : null), sd = c.seed;
    const mt = matC(W, 'camp:cloth:' + kind + cloth + stripe + (o.patch || '') + (sd % 3), () => phong({ map: c.tx(canvasTex(cloth, o.patch !== undefined ? o.patch : kind === 'torn' ? 1 : kind === 'army' ? 0.6 : 0.3, kind === 'torn' ? 1 : 0, stripe, sd % 3), true), side: T.DoubleSide, alphaTest: 0.5 }));
    const R0 = new T.Group(); G.add(R0); R0.rotation.y = p[7] || 0; const ad = (m, x, y, z) => { m.position.set(x || 0, y || 0, z || 0); R0.add(m); return m; };
    const stick = (x0, y0, z0, x1, y1, z1, r, m) => { const a = new T.Vector3(x0, y0, z0), b = new T.Vector3(x1, y1, z1), L = a.distanceTo(b), s = mesh(new T.CylinderGeometry(r, r, L, 5), m || pole); s.position.copy(a).add(b).multiplyScalar(0.5); s.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize()); R0.add(s); return s; };
    if (kind === 'army' || kind === 'torn') {
      const hw = kind === 'torn' ? h * 0.22 : h * 0.4, sag = kind === 'torn' ? h * 0.14 : h * 0.04, body = ad(mesh(tentGeo(T, w, d, h, hw, sag), mt));
      if (kind === 'torn') { body.rotation.z = 0.05; body.scale.y = 0.94; }
      // 門：一塊暗的門洞（五角形下半）＋兩邊捲起的門簾
      const op = o.open === undefined ? 0.8 : o.open, dw = w * 0.42 * (0.4 + op * 0.6), dh = hw + (h - hw) * 0.55;
      if (op > 0) {
        const dg = triGeo(T, [[[-dw / 2, 0, 0], [dw / 2, 0, 0], [dw / 2, hw * 0.9, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]], [[-dw / 2, 0, 0], [dw / 2, hw * 0.9, 0], [-dw / 2, hw * 0.9, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]], [[-dw / 2, hw * 0.9, 0], [dw / 2, hw * 0.9, 0], [0, dh, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]]]);
        ad(mesh(dg, matC(W, 'camp:doorhole', () => phong({ color: 0x0e0b08 })), false), 0, 0, d / 2 + 0.015);
        [-1, 1].forEach((sx) => { const rl = ad(mesh(new T.CylinderGeometry(0.07, 0.07, dh * 0.8, 6), mt), sx * (dw / 2 + 0.05), dh * 0.45, d / 2 + 0.05); rl.rotation.z = sx * 0.12; });
      }
      // 屋脊的桿伸出來、前後的拉繩與木樁
      stick(0, h + 0.02, d / 2 + 0.25, 0, h + 0.02, -d / 2 - 0.25, 0.04, dark); stick(0, 0, d / 2 + 0.02, 0, h + 0.15, d / 2 + 0.02, 0.05);
      [1, -1].forEach((sz) => stick(0, h, sz * (d / 2 + 0.2), 0, 0.05, sz * (d / 2 + 1.0), 0.012, dark));
      [-1, 1].forEach((sx) => [-1, 1].forEach((sz) => stick(sx * w / 2, hw, sz * d * 0.35, sx * (w / 2 + 0.6), 0.04, sz * d * 0.35, 0.01, dark)));
      if (kind === 'torn') { const fl = ad(mesh(new T.PlaneGeometry(w * 0.4, h * 0.35), mt), w * 0.25, hw * 0.6, d / 2 + 0.12); fl.rotation.set(-0.5, 0.3, 0.2); }   // 一角垂下來的破布
    } else if (kind === 'canvas') {
      // 四根桿（或骨架）撐一片兩坡的布、後面垂半幅
      const hw = h * 0.78, sag = 0.08, cs = [[-w / 2, d / 2], [w / 2, d / 2], [-w / 2, -d / 2], [w / 2, -d / 2]];
      const top = [], x = w / 2, z = d / 2, rh = h, U = (q) => [q[2] / 2, q[1] / 2 + q[0] / 4];
      [-1, 1].forEach((sx) => { const e0 = [sx * (x + 0.15), hw, z + 0.15], e1 = [sx * (x + 0.15), hw, -z - 0.15], r0 = [0, rh, z + 0.15], r1 = [0, rh, -z - 0.15], m0 = [(e0[0]) / 2, (hw + rh) / 2 - sag, e0[2]], m1 = [(e1[0]) / 2, (hw + rh) / 2 - sag, e1[2]]; quad(top, e0, e1, m1, m0, U(e0), U(e1), U(m1), U(m0)); quad(top, m0, m1, r1, r0, U(m0), U(m1), U(r1), U(r0)); });
      ad(mesh(triGeo(T, top), mt));
      const back = []; quad(back, [-x, hw * 0.35, -z], [x, hw * 0.35, -z], [x, hw, -z], [-x, hw, -z], [-x / 2, 0.1], [x / 2, 0.1], [x / 2, hw / 2], [-x / 2, hw / 2]); ad(mesh(triGeo(T, back), mt));
      const boneM = matC(W, 'camp:bone', () => phong({ color: 0xd2c8b2 }));
      cs.forEach(([a, b]) => {
        if (o.bones) {   // 骨架撐的棚：彎的長骨當柱，頂上一顆頭骨
          stick(a, 0, b, a * 1.04, hw * 0.55, b, 0.07, boneM); stick(a * 1.04, hw * 0.55, b, a, hw, b, 0.06, boneM);
          ad(mesh(new T.SphereGeometry(0.13, 6, 4), boneM), a, hw + 0.08, b); ad(mesh(new T.SphereGeometry(0.08, 5, 3), boneM), a, 0.05, b);
        } else stick(a, 0, b, a, hw + 0.05, b, 0.06);
      });
      if (o.bones) { stick(-x, hw * 0.98, z, x, hw * 0.98, z, 0.05, boneM); for (let i = -2; i <= 2; i++) { const rb = ad(mesh(new T.TorusGeometry(0.3, 0.035, 4, 8, Math.PI), boneM), i * w / 6, hw - 0.3, z + 0.06); rb.rotation.z = Math.PI; } }   // 簷下掛一排肋骨
      stick(0, 0, -d / 2, 0, rh + 0.05, -d / 2, 0.05);
      if (o.lamp) { stick(-x, hw, z, -x - 0.45, hw + 0.1, z + 0.1, 0.025, dark); c.lantern(W, R0, -x - 0.45, hw + 0.05, z + 0.1, 1.2, c.pal); }
    } else {   // lean 披棚：一坡黑布從地上斜到前面兩根叉開的樹枝上
      const fh = h, x = w / 2, L = [], U = (q) => [q[0] / 2, q[2] / 2 + q[1] / 3];
      quad(L, [-x, fh, d / 2], [x, fh, d / 2], [x * 1.05, 0.05, -d / 2], [-x * 1.05, 0.05, -d / 2], U([-x, fh, d / 2]), U([x, fh, d / 2]), U([x, 0, -d / 2]), U([-x, 0, -d / 2]));
      [-1, 1].forEach((sx) => L.push([[sx * x, fh, d / 2], [sx * x * 1.05, 0.05, -d / 2], [sx * x, 0.05, d / 2], [0, fh / 3], [0, 0], [d / 2, 0]]));   // 兩側也圍一片
      ad(mesh(triGeo(T, L), mt));
      const br = matC(W, 'camp:branch', () => phong({ color: 0x3a3430 }));
      [-1, 1].forEach((sx) => { stick(sx * x, 0, d / 2, sx * x * 0.98, fh + 0.2, d / 2, 0.06, br); stick(sx * x * 0.98, fh * 0.85, d / 2, sx * (x + 0.3), fh + 0.35, d / 2 + 0.1, 0.035, br); });
      stick(-x - 0.1, fh, d / 2 + 0.02, x + 0.1, fh, d / 2 + 0.02, 0.05, br);
      // 簷下垂一排羽毛與骨片
      for (let i = 0; i < 7; i++) { const f = ad(mesh(new T.BoxGeometry(0.06, 0.24, 0.02), i % 3 ? dark : matC(W, 'camp:bone', () => phong({ color: 0xd2c8b2 }))), -x + 0.2 + i * (w - 0.4) / 6, fh - 0.16, d / 2 + 0.03); f.rotation.z = (i % 2 ? 1 : -1) * 0.12; }
    }
  };

  // ---- N10 動物立牌（像素畫：側面朝左；flip＝朝右） ----
  const ANIM = {
    horse: { w: 24, h: 16, s: [1.9, 1.27], pal: { 1: '#1e1610', b: '#6a4428', B: '#8a5e38', m: '#2a1a10', h: '#1a1410', e: '#0a0806', w: '#d8d0c0', s: '#4a3a2a' }, rows: [
      '........................', '..11....................', '.1mm1...................', '1bbmm1..................', '1ebbmm1.................',
      '1bbbbmm1111111111.......', '.1bbbbbbbbbbbbbbbb11....', '..11bbbbbbbbbbbbbbbb1m..', '....1bBBBBBBbbbbbbbbb1m.', '....1bbbbbbbbbbbbbbbb1.m',
      '....1bbbbbbbbbbbbbbb1..m', '....1bb1bb1111bb1bb1....', '....1b1.1b1...1b1.1b1...', '....1b1..1b1..1b1..1b1..', '....1h1..1h1..1h1..1h1..', '....111..111..111..111..'] },
    mule: { w: 22, h: 16, s: [1.6, 1.16], pal: { 1: '#1e1a16', b: '#5e544a', B: '#7a7064', m: '#2e2824', h: '#1a1612', e: '#0a0806', p: '#8a6a3a', P: '#a8844a', r: '#3a2a1e' }, rows: [
      '.1.1..................', '.1b1..................', '.1b1..pPPPPPp.........', '1bbm1.pPPrPPp.pPPp....', '1ebbm1pPPrPPp1pPPp1...',
      '1bbbbm1pppppp1ppppp1..', '.1bbbbbbbbbbbbbbbbbb1.', '..11bbbbbbbbbbbbbbbb1m', '....1bBBBBbbbbbbbbbb1m', '....1bbbbbbbbbbbbbbb1.',
      '....1bb1b111111b1bb1..', '....1b1.1b1..1b1.1b1..', '....1b1.1b1..1b1.1b1..', '....1b1.1b1..1b1.1b1..', '....1h1.1h1..1h1.1h1..', '....111.111..111.111..'] },
    vulture: { w: 12, h: 14, s: [0.9, 1.05], pal: { 1: '#140e0a', b: '#3a2a20', B: '#5a4434', p: '#c89a88', P: '#e0b8a6', y: '#c9a24a', w: '#d8d0c0' }, rows: [
      '...11.......', '..1pp1......', '..1Pp1......', '.1yp11......', '..1p1.......', '..1ww11.....', '.1bbbbbb1...', '1bBbbbbbb1..',
      '1bBBbbbbbb1.', '1bbBbbbbbb1.', '.1bbbbbbbbb1', '..1bbbbb1.11', '...1y1y1....', '...11.11....'] },
    crow: { w: 8, h: 7, s: [0.42, 0.37], pal: { 1: '#0c0c0e', b: '#1c1c22', B: '#34343e', y: '#5a5040' }, rows: ['........', '.11.....', '1bb1....', 'y1bbB1..', '.1bbbb11', '..1bb1..', '..1.1...'] },
  };
  const animTex = (k, flip) => cv('anim:' + k + ':' + (flip ? 1 : 0), ANIM[k].w, ANIM[k].h, (g) => { const A = ANIM[k]; A.rows.forEach((row, y) => { for (let x = 0; x < A.w; x++) { const ch = row[x]; if (ch && ch !== '.' && A.pal[ch]) R(g, flip ? A.w - 1 - x : x, y, 1, 1, A.pal[ch]); } }); });
  PR.animal = (c) => { const k = ANIM[c.p[3]] ? c.p[3] : 'horse', s = c.p[5] || 1, A = ANIM[k]; c.add(c.standee(animTex(k, c.p[4]), A.s[0] * s, A.s[1] * s, c.tilt * 0.8), 0, 0, 0); };
  PR.hitch = (c) => { const L = c.p[3] || 2.2; c.postM(1.0, -L / 2, 0); c.postM(1.0, L / 2, 0); c.add(c.mesh(c.boxU(L + 0.2, 0.1, 0.1), c.wood), 0, 0.85, 0); };

  // 烏鴉群：停的點（Points 一批）＋盤旋的一小群（另一批，翅膀兩幀輪流）
  const crowTex = (fly, wing) => cv('crowpt:' + fly + wing, 8, 8, (g) => {
    if (!fly) { ['..11....', '.1111...', '..11111.', '..111111', '...111.1', '....1...'].forEach((r, y) => { for (let x = 0; x < 8; x++) if (r[x] === '1') R(g, x, y + 1, 1, 1, '#101014'); }); R(g, 0, 2, 1, 1, '#6a6050'); R(g, 2, 2, 1, 1, '#5a5a66'); R(g, 4, 3, 2, 1, '#2a2a34'); return; }   // 側面：頭、喙（左）、背、翹起的尾
    R(g, 3, 3, 2, 2, '#101014'); R(g, 2, 4, 1, 1, '#101014');
    if (wing) { R(g, 0, 2, 3, 1, '#101014'); R(g, 5, 2, 3, 1, '#101014'); R(g, 1, 3, 2, 1, '#18181e'); R(g, 5, 3, 2, 1, '#18181e'); } else { R(g, 0, 5, 3, 1, '#101014'); R(g, 5, 5, 3, 1, '#101014'); R(g, 1, 4, 2, 1, '#18181e'); R(g, 5, 4, 2, 1, '#18181e'); }
  });
  function birdPts(c, n, size, tex) {
    const { T } = c, g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(n * 3), 3));
    const m = new T.Points(g, new T.PointsMaterial({ size, map: c.tx(tex), transparent: true, alphaTest: 0.5, depthWrite: true, color: 0xffffff })); m.frustumCulled = false; m.castShadow = false; return live(m);
  }
  PR.crows = (c) => {
    const { p, seed, G } = c, r = ART.rng(seed * 13 + 5);
    const per = Array.isArray(p[3]) ? p[3].map((q) => q.slice()) : Array.from({ length: p[3] || 12 }, () => [(r() - 0.5) * 3.2, 2.2 + r() * 2.6, (r() - 0.5) * 1.6]);
    const B = { at: [p[1], p[2]], per, alt: per.map((q) => [q[0] + (r() - 0.5) * 0.8, q[1] + (r() - 0.5) * 0.4, q[2]]), ph: per.map(() => r() * 100), nf: p[4] === undefined ? 6 : p[4], rad: p[5] || 2.6, ht: p[6] || 5.5 };
    B.perch = birdPts(c, per.length, 1.25, crowTex(0)); G.add(B.perch);
    B.fly = birdPts(c, Math.max(1, B.nf), 1.5, crowTex(1, 0)); B.fly.visible = B.nf > 0; G.add(B.fly); B.wing = [c.tx(crowTex(1, 0)), c.tx(crowTex(1, 1))];
    camp(c.W).birds.push(B); birdStep(B, 0);
  };
  function birdStep(B, t) {
    const P = B.perch.geometry.attributes.position;
    B.per.forEach((q, i) => {   // 停著：偶爾跳到旁邊那一枝、點頭
      const ph = B.ph[i], hop = Math.floor((t + ph) / 6) % 3 === 2, a = hop ? B.alt[i] : q, bob = Math.max(0, Math.sin((t + ph) * 3)) * 0.03;
      P.setXYZ(i, a[0], a[1] + bob, a[2]);
    });
    P.needsUpdate = true;
    const F = B.fly.geometry.attributes.position;
    for (let i = 0; i < B.nf; i++) { const an = t * 0.45 + i * 6.283 / B.nf + Math.sin(i * 1.7) * 0.4, rr = B.rad * (0.75 + 0.25 * Math.sin(i * 2.3)); F.setXYZ(i, Math.cos(an) * rr, B.ht + Math.sin(t * 1.3 + i) * 0.4 + (i % 3) * 0.35, Math.sin(an) * rr * 0.6); }
    F.needsUpdate = true;
    const wt = B.wing[Math.floor(t * 7) % 2]; if (B.fly.material.map !== wt) { B.fly.material.map = wt; B.fly.material.needsUpdate = true; }
  }
  // 禿鷲在天上盤旋（立牌一隻一片，翅膀張開）
  const vultFly = () => cv('vultfly', 18, 7, (g) => { R(g, 0, 2, 18, 1, '#2a1e16'); R(g, 1, 3, 16, 1, '#3a2a20'); R(g, 6, 1, 6, 4, '#3a2a20'); R(g, 8, 0, 2, 1, '#c89a88'); R(g, 0, 2, 1, 2, '#141010'); R(g, 17, 2, 1, 2, '#141010'); R(g, 7, 5, 4, 1, '#2a1e16'); });
  PR.vultures = (c) => {
    const { T, p, G } = c, n = p[3] || 2, V = { n, rad: p[4] || 4, ht: p[5] || 7, m: [] };
    for (let i = 0; i < n; i++) { const m = live(c.mesh(new T.PlaneGeometry(1.4, 0.55), c.phong({ map: c.tx(vultFly()), alphaTest: 0.5, side: T.DoubleSide }), false, false)); m.rotation.x = -c.tilt; G.add(m); V.m.push(m); }
    camp(c.W).vult.push(V); vultStep(V, 0);
  };
  function vultStep(V, t) { V.m.forEach((m, i) => { const an = t * 0.18 + i * 6.283 / V.n; m.position.set(Math.cos(an) * V.rad, V.ht + i * 0.6, Math.sin(an) * V.rad * 0.5); m.rotation.z = Math.sin(an) * 0.15; }); }

  // ---- 營柵：削尖的原木一根根排（高低、粗細錯開一點） ----
  PR.stockade = (c) => {
    const { T, p, add, mesh, matC, W, phong, rep, pal } = c, [x1, z1, x2, z2] = [p[1], p[2], p[3], p[4]], h = p[5] || 1.8, L = Math.hypot(x2 - x1, z2 - z1), n = Math.max(2, Math.round(L / 0.3)), r = ART.rng(c.seed * 3 + 1);
    const m = matC(W, 'camp:log', () => phong({ map: rep('timber', pal) }));
    c.G.position.set(0, 0, 0);
    for (let i = 0; i <= n; i++) {
      const f = i / n, x = x1 + (x2 - x1) * f, z = z1 + (z2 - z1) * f, hh = h * (0.9 + r() * 0.18), rr = 0.13 + r() * 0.03;
      add(mesh(new T.CylinderGeometry(rr, rr * 1.05, hh, 6), m), x, hh / 2, z); add(mesh(new T.ConeGeometry(rr, 0.32, 6), m), x, hh + 0.16, z);
    }
    const ang = Math.atan2(z2 - z1, x2 - x1);
    [0.35, 0.75].forEach((k) => { const b = add(mesh(c.boxU(L, 0.1, 0.08), c.dark), (x1 + x2) / 2, h * k, (z1 + z2) / 2); b.rotation.y = -ang; b.translateZ(-0.16); });   // 兩道橫綁的木條（內側）
  };

  // ---- 骨列：同一種骨頭照大小由大到小一根根排好（間距一樣） ----
  PR.bonerow = (c) => {
    const { T, p, add, mesh, matC, W, phong } = c, kind = p[3] || 'femur', n = p[4] || 8, L = p[5] || 4, bm = matC(W, 'camp:bone', () => phong({ color: 0xd2c8b2 })), dk = matC(W, 'camp:bonedark', () => phong({ color: 0x2a2420 }));
    c.G.rotation.y = p[6] || 0;
    add(mesh(c.boxU(L + 0.3, 0.02, kind === 'skull' ? 0.5 : 0.9), matC(W, 'camp:mat', () => phong({ color: 0x4a4036 }))), 0, 0.01, 0);   // 墊著一塊舊布
    for (let i = 0; i < n; i++) {
      const s = (1 - i / n * 0.45) * 1.35, x = -L / 2 + (i + 0.5) * L / n;
      if (kind === 'femur') { const b = add(mesh(new T.CylinderGeometry(0.035 * s, 0.035 * s, 0.75 * s, 5), bm), x, 0.05, 0); b.rotation.x = Math.PI / 2; [-1, 1].forEach((e) => add(mesh(new T.SphereGeometry(0.065 * s, 5, 3), bm), x, 0.06, e * 0.37 * s)); }
      else if (kind === 'rib') { const b = add(mesh(new T.TorusGeometry(0.28 * s, 0.025, 3, 7, Math.PI * 0.8), bm), x, 0.03, 0); b.rotation.set(-Math.PI / 2, 0, 0.3); }
      else { add(mesh(new T.SphereGeometry(0.17 * s, 7, 5), bm), x, 0.16 * s, 0); [-1, 1].forEach((e) => add(mesh(new T.BoxGeometry(0.05 * s, 0.05 * s, 0.02), dk, false), x + e * 0.06 * s, 0.17 * s, 0.155 * s)); add(mesh(new T.BoxGeometry(0.16 * s, 0.06 * s, 0.12 * s), bm), x, 0.04, 0.08 * s); }
    }
  };
  PR.bonepile = (c) => {
    const { T, add, mesh, matC, W, phong } = c, bm = matC(W, 'camp:bone', () => phong({ color: 0xd2c8b2 })), ir = matC(W, 'camp:rust', () => phong({ color: 0x4a3a30 })), r = ART.rng(c.seed * 5);
    for (let i = 0; i < 14; i++) { const b = add(mesh(new T.CylinderGeometry(0.03, 0.03, 0.3 + r() * 0.4, 4), i % 4 ? bm : ir), (r() - 0.5) * 1.1, 0.06 + r() * 0.18, (r() - 0.5) * 0.7); b.rotation.set(r() * 3, r() * 3, r() * 3); }
    add(mesh(new T.BoxGeometry(0.5, 0.06, 0.4), ir), 0.3, 0.05, 0.1).rotation.y = 0.5;
  };

  // ---- 大枯樹＋樹上小屋 ----
  PR.bigtree = (c) => {
    const { T, p, add, mesh, matC, W, phong, G } = c, H = p[3] || 7, bk = matC(W, 'camp:bark', () => phong({ color: 0x6e665c })), bd = matC(W, 'camp:barkd', () => phong({ color: 0x3a3430 }));
    const stick = (a, b, r0, r1, m) => { const A = new T.Vector3(...a), B = new T.Vector3(...b), L = A.distanceTo(B), s = mesh(new T.CylinderGeometry(r1, r0, L, 6), m || bk); s.position.copy(A).add(B).multiplyScalar(0.5); s.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.clone().sub(A).normalize()); G.add(s); return s; };
    // 樹根拱起、主幹、兩大叉、再分小枝（枯白的樹皮，背光面深）
    [[1.4, 0.2, 0.6], [-1.3, 0.25, 0.5], [0.3, 0.2, 1.3], [-0.5, 0.2, -1.2]].forEach(([x, y, z]) => stick([0, 0.6, 0], [x, 0.0, z], 0.35, 0.12, bd));
    stick([0, 0, 0], [0.1, H * 0.5, 0], 0.62, 0.45); const fk = [0.1, H * 0.5, 0];
    const arms = [[[-1.9, H * 0.82, -0.2], 0.3], [[1.8, H * 0.86, 0.1], 0.28], [[0.3, H, -0.3], 0.22]], tips = [];
    arms.forEach(([b, r]) => { stick(fk, b, 0.42, r); [[-0.9, 0.9, 0.2], [0.8, 1.1, -0.1], [0.1, 1.3, 0.3]].forEach(([dx, dy, dz]) => { const e = [b[0] + dx * (b[0] < -0.5 ? 1.2 : 1), b[1] + dy, b[2] + dz]; stick(b, e, r * 0.8, 0.05); tips.push(e); }); });
    [[-1.2, H * 0.62, 0.1], [1.1, H * 0.66, 0.2]].forEach((b) => { stick([0.05, H * 0.45, 0], b, 0.25, 0.08); tips.push(b); });
    W.campTips = (W.campTips || []).concat(tips.map((q) => [q[0] + G.position.x, q[1], q[2] + G.position.z]));
    if (p[4]) {   // 樹上小屋：主幹分叉處，一團樹枝與黑布搭的（像鳥窩），有一面小門、一盞小燈、一條繩垂到地上
      const hy = H * 0.5 + 0.1, nest = matC(W, 'camp:nest', () => phong({ color: 0x2a2622 })), cl = matC(W, 'camp:crowcloth', () => phong({ map: c.tx(canvasTex('#26252c', 0.4, 0, null, 7), true), side: T.DoubleSide }));
      add(mesh(new T.CylinderGeometry(1.15, 0.7, 0.5, 8), nest), 0.1, hy, 0.1);   // 底下一圈樹枝
      add(mesh(new T.CylinderGeometry(0.95, 1.1, 1.0, 8), cl), 0.1, hy + 0.7, 0.1);
      add(mesh(new T.ConeGeometry(1.25, 0.9, 8), nest), 0.1, hy + 1.6, 0.1).rotation.y = 0.3;
      for (let i = 0; i < 9; i++) { const a = i * 0.7, s = stick([0.1 + Math.cos(a) * 1.0, hy - 0.1, 0.1 + Math.sin(a) * 1.0], [0.1 + Math.cos(a + 0.4) * 1.25, hy + 1.3, 0.1 + Math.sin(a + 0.4) * 1.2], 0.04, 0.03, bd); s.castShadow = true; }
      add(mesh(new T.BoxGeometry(0.42, 0.6, 0.05), matC(W, 'camp:doorhole', () => phong({ color: 0x0e0b08 })), false), 0.4, hy + 0.62, 1.08);
      add(mesh(c.boxU(1.0, 0.06, 0.5), c.wood), 0.5, hy + 0.27, 1.25);   // 門口一小塊平台
      stick([1.0, hy + 0.3, 1.3], [1.15, 0.0, 1.55], 0.02, 0.02, c.dark);   // 繩
      const lg = new T.Group(); c.lantern(W, lg, 0, 0, 0, 1.0, c.pal); lg.position.set(-0.5, hy + 1.2, 1.1); live(lg); G.add(lg); camp(W).lamps.push(lg);
    }
  };
  PR.rags = (c) => {   // ['rags', x, 高, z, 長]：一根橫枝上綁幾條布（紅、靛、白）
    const { T, p, add, mesh, matC, W, phong, G } = c, L = p[4] || 1.2; G.position.set(p[1], 0, p[3]);
    const cols = [0x8e2a26, 0x2a3a6a, 0xc8c0b0, 0x8e2a26];
    for (let i = 0; i < 4; i++) { const m = add(mesh(new T.PlaneGeometry(0.1, 0.5 + (i % 2) * 0.2), matC(W, 'camp:rag' + i, () => phong({ color: cols[i], side: T.DoubleSide })), false), -L / 2 + i * L / 3, p[2] - 0.3, 0); m.rotation.z = (i - 1.5) * 0.12; }
  };
  PR.totem = (c) => {
    const { T, add, mesh, matC, W, phong } = c, wd = matC(W, 'camp:totem', () => phong({ color: 0x4a3a2e })), red = matC(W, 'camp:rag0', () => phong({ color: 0x8e2a26, side: T.DoubleSide })), bk = matC(W, 'camp:feather', () => phong({ color: 0x18181c, side: T.DoubleSide }));
    add(mesh(new T.CylinderGeometry(0.14, 0.18, 3.4, 6), wd), 0, 1.7, 0);
    [0.9, 1.7, 2.5].forEach((y, k) => { add(mesh(new T.CylinderGeometry(0.2, 0.2, 0.18, 6), k === 1 ? red : wd), 0, y, 0); });
    add(mesh(new T.SphereGeometry(0.2, 6, 4), matC(W, 'camp:bone', () => phong({ color: 0xd2c8b2 }))), 0, 3.5, 0);
    for (let i = 0; i < 8; i++) { const f = add(mesh(new T.PlaneGeometry(0.1, 0.5), bk, false), Math.cos(i) * 0.22, 3.0 - (i % 3) * 0.3, Math.sin(i) * 0.22); f.rotation.set(0.3, i, (i % 2 ? 1 : -1) * 0.5); }
  };
  PR.mapskin = (c) => {
    const { T, add, mesh, matC, W, phong, postM } = c, t = cv('mapskin', 20, 16, (g) => { R(g, 0, 0, 20, 16, '#8a6a4a'); R(g, 1, 1, 18, 14, '#b08a5e'); [[3, 4, 6, 1], [8, 4, 1, 5], [8, 9, 7, 1], [4, 11, 3, 1], [14, 3, 1, 4]].forEach(([x, y, w, h]) => R(g, x, y, w, h, '#3a2618')); [[5, 6], [12, 7], [15, 11]].forEach(([x, y]) => R(g, x, y, 2, 2, '#8e2a26')); g.clearRect(0, 0, 2, 1); g.clearRect(18, 15, 2, 1); });
    postM(1.3, -0.62, 0, c.dark); postM(1.3, 0.62, 0, c.dark);
    add(mesh(new T.PlaneGeometry(1.25, 1.0), matC(W, 'camp:mapskin', () => phong({ map: c.tx(t), side: T.DoubleSide, alphaTest: 0.5 }))), 0, 0.75, 0.02).rotation.x = -0.15;
  };

  // ---- 破曉營：大旗、訓練樁、擔架、晾布、軍牌、木牌架 ----
  const flagTex = () => cv('dawnflag', 28, 22, (g) => {
    // 三面舊旗縫成一面：左上灰青、右上褪色的赭、下半深青；正中半個日頭（金）；縫線一點一點
    R(g, 0, 0, 14, 10, '#3e5a5e'); R(g, 14, 0, 14, 10, '#7a5a3a'); R(g, 0, 10, 28, 12, '#1e4a52');
    for (let x = 0; x < 28; x += 2) R(g, x, 10, 1, 1, '#d8cdb5'); for (let y = 0; y < 10; y += 2) R(g, 14, y, 1, 1, '#d8cdb5');
    for (let y = 0; y < 7; y++) for (let x = -9; x <= 9; x++) if (x * x + (7 - y) * (7 - y) * 1.6 < 70) R(g, 14 + x, 6 + y, 1, 1, y < 2 ? '#ecd684' : '#c9a24a');
    for (let i = 0; i < 7; i++) R(g, 3 + i * 3.5, 14 + (i % 2) * 2, 1, 2, '#c9a24a');   // 光芒（往下）
    R(g, 25, 18, 3, 4, 'rgba(0,0,0,0)'); g.clearRect(25, 19, 3, 3); g.clearRect(0, 20, 3, 2);   // 磨破的角
    R(g, 0, 21, 28, 1, '#14303a');
  });
  PR.dawnflag = (c) => {
    const { T, p, add, mesh, matC, W, phong } = c, H = p[3] || 7.2, pl = matC(W, 'camp:pole', () => phong({ color: 0x4a3a28 }));
    add(mesh(new T.CylinderGeometry(0.07, 0.11, H, 6), pl), 0, H / 2, 0); add(mesh(new T.ConeGeometry(0.1, 0.3, 5), matC(W, 'camp:iron', () => phong({ color: 0x6a6e74, specular: 0x444444, shininess: 30 }))), 0, H + 0.15, 0);
    add(mesh(new T.BoxGeometry(2.2, 0.05, 0.05), pl), 1.05, H - 0.1, 0);
    [[-0.5, 0.4], [0.5, 0.4], [0, -0.55]].forEach(([a, b]) => { const r = add(mesh(new T.CylinderGeometry(0.012, 0.012, H * 0.8, 3), c.dark, false), a * 0.6, H * 0.4, b * 0.6); r.rotation.set(b * 0.35, 0, -a * 0.35); });
    add(mesh(c.boxU(0.8, 0.3, 0.8), matC(W, 'camp:stone', () => phong({ map: c.rep('stone', c.pal) }))), 0, 0.15, 0);
    const f = c.standee(flagTex(), 2.3, 1.8); f.rotation.x = 0; f.position.set(1.18, H - 1.95, 0.02); f.userData.live = 1; c.G.add(f); W.flags.push(f);
  };
  PR.dummy = (c) => {
    const { T, p, add, mesh, matC, W, phong } = c, cut = !!p[3], h = cut ? 0.75 : 1.65, st = matC(W, 'camp:straw', () => phong({ color: 0xa89058 }));
    add(mesh(new T.CylinderGeometry(0.11, 0.13, h, 6), c.wood), 0, h / 2, 0);
    if (!cut) { add(mesh(new T.CylinderGeometry(0.2, 0.2, 0.55, 6), st), 0, 1.15, 0); add(mesh(c.boxU(0.9, 0.09, 0.09), c.wood), 0, 1.3, 0); add(mesh(new T.SphereGeometry(0.16, 6, 4), st), 0, 1.6, 0); }
    else add(mesh(new T.CylinderGeometry(0.115, 0.11, 0.06, 6), matC(W, 'camp:cutface', () => phong({ color: 0xc8a878 }))), 0, h, 0).rotation.z = 0.3;   // 砍斷的斜口
    for (let i = 0; i < 3; i++) add(mesh(new T.BoxGeometry(0.03, 0.12, 0.25), c.dark, false), (i - 1) * 0.06, 0.4 + i * 0.12, 0.12).rotation.z = 0.7;   // 刀痕
  };
  PR.stretcher = (c) => {
    const { T, p, add, mesh, matC, W, phong } = c, cl = matC(W, 'camp:stcloth', () => phong({ color: 0xb0a890 })); c.G.rotation.y = p[3] || 0;
    [-0.32, 0.32].forEach((z) => add(mesh(c.boxU(2.1, 0.06, 0.06), c.wood), 0, 0.22, z)); [-0.75, 0.75].forEach((x) => [-0.3, 0.3].forEach((z) => add(mesh(new T.BoxGeometry(0.05, 0.22, 0.05), c.wood), x, 0.11, z)));
    add(mesh(new T.BoxGeometry(1.7, 0.03, 0.6), cl), 0, 0.24, 0);
    if (p[4]) add(mesh(new T.BoxGeometry(1.4, 0.2, 0.42), matC(W, 'camp:shroud', () => phong({ color: 0x9a9284 }))), 0, 0.36, 0);   // 蓋著白布（不畫裡面）
  };
  PR.cloths = (c) => {
    const { T, p, add, mesh, matC, W, phong, postM } = c, L = p[3] || 3; c.G.rotation.y = p[4] || 0;
    postM(1.7, -L / 2, 0, c.dark); postM(1.7, L / 2, 0, c.dark); add(mesh(new T.BoxGeometry(L, 0.02, 0.02), c.dark, false), 0, 1.62, 0);
    const cols = ['#c8b8a8', '#b89488', '#c0a49a', '#a8786c', '#d0c4b4', '#b08074'];
    for (let i = 0, n = Math.round(L / 0.5); i < n; i++) { const col = cols[(i + c.seed) % cols.length], m = add(mesh(new T.PlaneGeometry(0.4, 0.55 + (i % 3) * 0.12), matC(W, 'camp:cl' + col, () => phong({ color: new T.Color(col), side: T.DoubleSide })), false), -L / 2 + 0.3 + i * (L - 0.6) / Math.max(1, n - 1), 1.3 - (i % 3) * 0.06, 0); m.rotation.y = (i % 2 ? 0.15 : -0.1); }
  };
  PR.tagpole = (c) => {
    const { T, add, mesh, matC, W, phong, postM } = c, tg = matC(W, 'camp:tag', () => phong({ color: 0xb08a5a })), tgd = matC(W, 'camp:tagd', () => phong({ color: 0x7a5a3a }));
    postM(2.2, -0.7, 0, c.dark); postM(2.2, 0.7, 0, c.dark); add(mesh(c.boxU(1.6, 0.08, 0.08), c.wood), 0, 2.1, 0);
    for (let s = 0; s < 6; s++) { const x = -0.6 + s * 0.24; add(mesh(new T.BoxGeometry(0.015, 1.1, 0.015), c.dark, false), x, 1.55, 0); for (let i = 0; i < 6; i++) add(mesh(new T.BoxGeometry(0.1, 0.13, 0.025), (i + s) % 2 ? tg : tgd, false), x, 1.95 - i * 0.17, 0.02).rotation.z = ((i * 7 + s) % 5 - 2) * 0.08; }
  };
  PR.boardrack = (c) => {
    const { T, add, mesh, matC, W, phong, postM } = c, bd = matC(W, 'camp:order', () => phong({ color: 0xc8a878 })), red = matC(W, 'camp:seal', () => phong({ color: 0x8e2a26 }));
    postM(1.8, -0.9, 0); postM(1.8, 0.9, 0); add(mesh(c.boxU(2.0, 0.1, 0.1), c.wood), 0, 1.75, 0); add(mesh(c.boxU(2.0, 0.08, 0.08), c.wood), 0, 0.9, 0);
    for (let i = 0; i < 9; i++) { const b = add(mesh(new T.BoxGeometry(0.16, 0.42, 0.03), bd), -0.8 + i * 0.2, 1.42 - (i % 2) * 0.06, 0.06); b.rotation.z = ((i * 3) % 5 - 2) * 0.04; add(mesh(new T.BoxGeometry(0.08, 0.06, 0.035), red, false), b.position.x, b.position.y + 0.13, 0.07); }
    for (let i = 0; i < 5; i++) add(mesh(new T.BoxGeometry(0.16, 0.38, 0.03), bd), -0.6 + i * 0.3, 0.62, 0.06).rotation.z = (i % 2 ? 1 : -1) * 0.05;
  };
  PR.medstove = (c) => {
    const { T, add, mesh, matC, W, phong } = c, cl = matC(W, 'camp:clay', () => phong({ color: 0x6a4a36 }));
    add(mesh(new T.CylinderGeometry(0.42, 0.5, 0.6, 8), cl), 0, 0.3, 0); add(mesh(new T.CylinderGeometry(0.3, 0.22, 0.32, 8), matC(W, 'camp:pot', () => phong({ color: 0x2c2a28, specular: 0x333333, shininess: 20 }))), 0, 0.76, 0);
    const fm = phong({ color: 0x3a1408, emissive: new T.Color(0xff6a20), emissiveIntensity: 1 }); add(mesh(new T.BoxGeometry(0.24, 0.16, 0.04), fm, false), 0, 0.2, 0.47); W.fires.push(fm);
    [[0.7, 0.15], [-0.6, 0.3]].forEach(([x, z]) => add(mesh(new T.CylinderGeometry(0.1, 0.12, 0.26, 6), cl), x, 0.13, z));   // 藥罐
  };
  PR.target = (c) => {
    const { T, add, mesh, matC, W, phong, postM } = c, t = cv('target', 12, 12, (g) => { [[6, '#d8cdb5'], [5, '#2a2420'], [4, '#d8cdb5'], [2.6, '#8e2a26'], [1.2, '#c9a24a']].forEach(([r, col]) => { for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) if (Math.hypot(x - 5.5, y - 5.5) < r) R(g, x, y, 1, 1, col); }); });
    postM(1.3, -0.35, -0.2); postM(1.3, 0.35, -0.2); add(mesh(new T.CircleGeometry(0.55, 12), matC(W, 'camp:target', () => phong({ map: c.tx(t), side: T.DoubleSide })), true, true), 0, 1.05, -0.12).rotation.x = -0.12;
  };
  PR.weapons = (c) => {
    const { T, add, mesh, matC, W, phong } = c, ir = matC(W, 'camp:iron', () => phong({ color: 0x6a6e74, specular: 0x444444, shininess: 30 })), rs = matC(W, 'camp:rust', () => phong({ color: 0x4a3a30 })), r = ART.rng(c.seed + 9);
    for (let i = 0; i < 9; i++) { const s = add(mesh(new T.CylinderGeometry(0.025, 0.025, 1.7, 4), c.wood), (r() - 0.5) * 0.5, 0.75, (r() - 0.5) * 0.3); s.rotation.set((r() - 0.5) * 0.9, 0, (r() - 0.5) * 0.9); const tp = add(mesh(new T.ConeGeometry(0.05, 0.22, 4), ir), 0, 0, 0); tp.position.copy(s.position).add(new T.Vector3(0, 0.95, 0).applyEuler(s.rotation)); tp.rotation.copy(s.rotation); }
    for (let i = 0; i < 5; i++) add(mesh(new T.BoxGeometry(0.7, 0.04, 0.09), i % 2 ? ir : rs), (r() - 0.5) * 1.0, 0.04 + i * 0.04, 0.4 + (r() - 0.5) * 0.3).rotation.y = r() * 3;
    [[0.6, 0.2], [-0.55, 0.3]].forEach(([x, z]) => { const sh = add(mesh(new T.CylinderGeometry(0.32, 0.32, 0.06, 8), rs), x, 0.3, z); sh.rotation.set(1.2, 0, 0.3); });
  };
  PR.gearcloth = (c) => {
    const { T, add, mesh, matC, W, phong } = c, ir = matC(W, 'camp:iron', () => phong({ color: 0x6a6e74, specular: 0x444444, shininess: 30 }));
    add(mesh(c.boxU(1.6, 0.02, 1.0), matC(W, 'camp:mat2', () => phong({ color: 0x5a4436 }))), 0, 0.01, 0);
    [[-0.5, -0.2, 0], [0.1, 0.2, 1], [0.5, -0.25, 2], [-0.2, 0.25, 3]].forEach(([x, z, k]) => {
      if (k === 0) add(mesh(new T.SphereGeometry(0.17, 7, 4, 0, Math.PI * 2, 0, Math.PI / 2), ir), x, 0.02, z);
      else if (k === 1) add(mesh(new T.BoxGeometry(0.75, 0.03, 0.08), ir), x, 0.04, z).rotation.y = 0.3;
      else if (k === 2) add(mesh(new T.BoxGeometry(0.34, 0.1, 0.4), matC(W, 'camp:leather', () => phong({ color: 0x5a3a22 }))), x, 0.06, z);
      else add(mesh(new T.TorusGeometry(0.09, 0.025, 4, 8), matC(W, 'camp:gold', () => phong({ color: 0xa8843a, specular: 0x554422, shininess: 40 }))), x, 0.03, z).rotation.x = Math.PI / 2;
    });
  };
  PR.helmet = (c) => { const { T, add, mesh, matC, W, phong } = c; add(mesh(new T.SphereGeometry(0.17, 7, 4, 0, Math.PI * 2, 0, Math.PI / 2), matC(W, 'camp:iron', () => phong({ color: 0x6a6e74, specular: 0x444444, shininess: 30 }))), 0, 0.02, 0); };
  PR.campfire = (c) => {
    const { T, add, mesh, phong, W } = c, st = c.matC(W, 'camp:stone', () => phong({ map: c.rep('stone', c.pal) }));
    for (let i = 0; i < 8; i++) { const a = i * 0.785, s = add(mesh(new T.DodecahedronGeometry(0.13, 0), st), Math.cos(a) * 0.48, 0.07, Math.sin(a) * 0.36); s.rotation.set(i, i * 2, 0); }
    [0, 1.1, 2.2].forEach((a) => add(mesh(new T.CylinderGeometry(0.05, 0.05, 0.7, 5), c.dark), Math.cos(a) * 0.1, 0.14, Math.sin(a) * 0.1).rotation.set(1.2, a, 0));
    const fm = phong({ color: 0x3a1408, emissive: new T.Color(0xff7a2a), emissiveIntensity: 1 }); add(mesh(new T.ConeGeometry(0.2, 0.45, 6), fm, false), 0, 0.3, 0); W.fires.push(fm);
  };
  // 紅霧：幾片疊起來的半透明紅（會慢慢飄、往右淡）
  const mistTex = () => cv('mist', 32, 32, (g) => { for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const a = Math.max(0, Math.sin(Math.PI * x / 32)) * Math.min(1, y / 10) * Math.min(1, (32 - y) / 6) * (0.8 + 0.2 * Math.sin(x * 0.9 + y * 0.4)); if (a > 0.02) { g.fillStyle = 'rgba(214,72,52,' + (Math.round(a * 4) / 4 * 0.9).toFixed(2) + ')'; g.fillRect(x, y, 1, 1); } } });
  PR.mist = (c) => {
    const { T, p, G } = c, w = p[3] || 10, h = p[4] || 4, d = p[5] || 6, M = { at: [p[1], p[2]], m: [] }, mt = new T.MeshBasicMaterial({ map: c.tx(mistTex()), transparent: true, depthWrite: false, opacity: 0.72, fog: false });
    for (let i = 0; i < 6; i++) { const m = live(new T.Mesh(new T.PlaneGeometry(w * (0.6 + (i % 3) * 0.2), h * (0.7 + (i % 2) * 0.4)), mt)); m.position.set(((i * 37) % 10 / 10 - 0.5) * w * 0.5, h * 0.35, -d / 2 + i * d / 5); m.renderOrder = 3; m.userData.x0 = m.position.x; m.castShadow = m.receiveShadow = false; G.add(m); M.m.push(m); }
    M.mt = mt; camp(c.W).mist.push(M);
  };

  // ================== 擺設表 ==================
  // 破曉營：一圈木柵圍成方營，南面開門；北排帳篷、中間軍需帳與軍令牌；正中黃土校場（訓練樁、大旗）；西側傷兵帳；營門外右下是關外難民營（gd49）
  const PX_DAWN = '#1e4a52';
  const POXIAO = {
    style: 'poxiao', pal: 'poxiao', ground: { x0: -26, z0: -18, w: 52, d: 36 },
    cam: { target: [1.4, 0, 0.4], pitch: 44, fov: 26, width: 29, follow: 0.15 },
    grade: { gain: [1, 1, 1], sat: 1 },
    blds: {},
    // 帳篷都是擺件；點擊框對這幾塊（W.boxes）
    marks: {
      px_quarter: [-3.2, 0, -6.6, 0.8, 2.8, -3.4], px_board: [1.6, 0, -6.2, 5.0, 2.4, -3.6], px_medic: [-11.0, 0, -3.0, -7.6, 2.6, 0.2],
      px_drill: [-4.8, 0, -1.1, 2.4, 1.7, 0.3], gate: [-2.0, 0, 4.6, 2.0, 2.8, 5.8],
    },
    shut: ['px_drill', 'px_quarter', 'px_medic', 'px_board'],   // 照營業時辰：關著＝那一棟的人不在門口
    props: [
      // 營柵：北、西、東高，南面矮一點、正中開門
      ['stockade', -11.8, -7.8, 11.8, -7.8, 1.9], ['stockade', -11.8, -7.8, -11.8, 5.2, 1.9], ['stockade', 11.8, -7.8, 11.8, 5.2, 1.9],
      ['stockade', -11.8, 5.2, -2.0, 5.2, 1.3], ['stockade', 2.0, 5.2, 11.8, 5.2, 1.3],
      ['banner', -2.1, 5.5], ['banner', 2.1, 5.5], ['watchtower', 10.6, -6.6],
      // 北排營帳（大小、前後、方向錯開；一頂破的）
      ['tent', -9.9, -5.9, 'army', 2.2, 2.4, 1.9, 0.06], ['tent', -7.3, -5.4, 'army', 2.0, 2.6, 1.75, -0.08], ['tent', -4.9, -6.0, 'army', 2.3, 2.2, 2.0, 0.04, { stripe: '#5a3a2a' }],
      ['tent', 6.4, -5.8, 'army', 2.1, 2.4, 1.85, -0.05], ['tent', 8.8, -5.3, 'torn', 2.2, 2.5, 1.7, 0.1], ['tent', 10.5, -0.2, 'army', 1.7, 2.2, 1.6, -1.45, { open: 0.3 }],
      // 軍需帳（大、門簾掀開看得到裡面）＋軍牌串；軍令牌：木牌架＋一片帆布棚
      ['tent', -1.2, -5.0, 'army', 3.6, 2.8, 2.5, 0, { open: 1, patch: 0.9 }], ['tagpole', 1.4, -3.7], ['crate', -3.6, -3.3, 0.55], ['crate', -3.3, -2.8, 0.45], ['barrel', -4.2, -3.0],
      ['tent', 3.3, -5.4, 'canvas', 2.6, 1.6, 2.1, 0, { cloth: '#8a8270' }], ['boardrack', 3.3, -3.7],
      // 校場：大旗（全場最高）、訓練樁一排（錯開、兩根只剩半截）
      ['dawnflag', 4.8, -1.8, 6.4],
      ['dummy', -4.2, -0.6], ['dummy', -2.7, -0.2, 1], ['dummy', -1.2, -0.7], ['dummy', 0.3, -0.1, 1], ['dummy', 1.8, -0.5], ['rack', 7.0, -0.2],
      // 傷兵帳（西）：大帳、晾著還發紅的布、擔架、藥爐
      ['tent', -9.3, -1.4, 'army', 3.2, 2.8, 2.3, 0.12, { open: 0.9, cloth: '#c8c0ae' }], ['cloths', -9.2, 1.4, 3.0, 0.1], ['stretcher', -6.4, 0.5, 0.3], ['stretcher', -7.4, 2.5, -0.2], ['medstove', -6.2, -1.2],
      // 營裡的雜物：補給車與騾、拴馬樁與馬、柴、營火（裝飾：沒有亮環）
      ['cart', 8.2, -2.4], ['animal', 9.7, -2.3, 'mule', 0, 1], ['hitch', -5.4, 3.4, 2.6], ['animal', -6.2, 3.2, 'horse', 1, 1], ['animal', -4.6, 3.5, 'horse', 0, 0.95],
      ['woodpile', 8.8, 2.2], ['campfire', 6.4, 2.8], ['barrel', 9.6, 3.6], ['crate', 10.2, 3.9, 0.5],
      // 營外：坡下的官道、射圃（背景：設定有、資料沒有）、關外難民營（gd49：灰布棚子連成一片、施粥棚）
      ['target', 14.2, -4.2], ['target', 15.0, -1.4], ['tuft', -13.6, 2.0], ['tuft', 13.6, 3.0], ['tuft', -8.0, 7.8], ['rock', -14.0, 7.4, 0.5], ['rock', 16.0, 5.2, 0.4],
      ['tent', 10.6, 7.6, 'canvas', 3.0, 2.0, 1.9, 0, { cloth: '#7a756a' }], ['cauldron', 10.6, 7.9], ['crate', 11.8, 7.2, 0.45],
      ['tent', 5.6, 9.8, 'torn', 2.0, 2.2, 1.4, 0.3, { cloth: '#6e6a60', stripe: null }], ['tent', 14.2, 7.2, 'torn', 1.8, 2.0, 1.3, -0.5, { cloth: '#62605a', stripe: null }],
      ['tent', 13.6, 9.8, 'canvas', 2.4, 1.6, 1.5, 0.2, { cloth: '#6a665e' }], ['woodpile', 15.2, 9.0],
    ],
    // 出事時（只讀狀態）：muster＝營門拉上、拒馬拉出來、校場上全披甲排隊；plague＝傷兵帳外多一排擔架、難民營掛白布
    cond: [
      ['muster', [['chevaux', -2.6, 6.4], ['chevaux', 0.0, 6.7], ['chevaux', 2.6, 6.4], ['gatebar', 0, 5.2]]],
      ['plague', [['stretcher', -4.8, 1.4, 0.05, 1], ['stretcher', -5.2, 2.6, -0.1, 1], ['stretcher', -3.4, 2.0, 0.2, 1], ['cloths', 12.0, 10.2, 2.4, -0.2, 'white']]],
    ],
    fence: [],
    bounds: [-10.8, -3.2, 10.8, 4.6],
    streets: [[[0, 12], [0, -3.8], 1.0], [[-26, 6.6], [26, 6.3], 1.1], [[-3.0, 0.8], [6.0, 0.8], 1.6], [[-7.4, 0.8], [-3.0, 0.8], 0.7], [[9.0, 6.4], [10.6, 8.8], 0.8]],
    puddles: [[-1.0, 3.0, 0.6, 0.25], [3.4, 2.2, 0.7, 0.28], [8.6, 9.2, 0.6, 0.22]],
    lights: [[6.4, 0.6, 2.8, 0xff8a3a, 1.6, 6, 1], [10.6, 3.6, -6.0, 0xffa060, 1.2, 6], [-9.3, 1.2, -0.1, 0xffb060, 0.9, 4], [-2.1, 2.2, 5.5, 0xff9a50, 0.8, 4], [2.1, 2.2, 5.5, 0xff9a50, 0.8, 4],
      [-1.2, 1.2, -3.5, 0xffa060, 0.8, 4, 0, 'px_quarter'], [10.6, 0.8, 7.9, 0xff8a3a, 1.0, 5, 1], [-6.2, 0.5, -1.0, 0xff6a2a, 0.8, 3, 1]],
    smoke: [[6.4, 0.6, 2.8, 0.5], [10.6, 1.0, 7.9, 0.55], [-6.2, 0.9, -1.2, 0.3]],
    spots: { poxiao: { at: [4.4, 2.6], stand: [4.4, 2.6] }, gd49: { at: [10.4, 8.6], stand: [11.8, 9.6] } },
    hub: [0, 6.6],
    routes: { poxiao: [[4.4, 2.6], [0.8, 3.4], [0, 5.2]], gd49: [[11.8, 9.6], [10.0, 6.6], [2.0, 6.6]] },
    stations: {
      px_drill: [[0.6, -0.2], [-1.8, -0.2]], px_quarter: [[-2.8, -2.8], [0.2, -2.8]], px_medic: [[-7.6, 1.0], [-8.4, 2.2]], px_board: [[4.6, -3.2], [2.0, -3.0]],
      medic: [[-7.8, 1.2], [-6.0, 1.8], [-8.6, 2.6]], drill: [[2.6, 1.8], [0.6, 2.0], [-1.2, 1.8]],
      plaza: [[1.4, 2.8], [-1.6, 2.6], [3.0, 3.8]], gate: [[-1.4, 4.2], [1.4, 4.2]], board: [[2.4, -3.0], [4.2, -3.0]], well: [[1.4, 2.8], [-1.6, 2.6]],
    },
    roles: { np_wounded: 'medic', np_recruit: 'drill' },
    walkCap: 0, reach: 1.4,
    // 不可點的背景人與門口的人 [x, z, 朝向, 換色, 屬於哪一棟（開著才在）, 選項]
    decor: [
      [2.9, -0.1, 0, 'dawn', 'px_drill', { npc: 'np_huo' }],                       // 霍青：校場邊
      [-8.0, 0.5, 2, 'medic', 'px_medic', { npc: 'np_wen' }],                      // 溫姑：傷兵帳門口，給傷兵換藥
      [-1.2, -3.9, 0, 'man', 'px_quarter', { npc: 'np_suanpan' }],                  // 算盤：軍需帳裡（門簾掀開）
      // ① 新兵兩人一組對練，一個被打倒坐在地上
      [0.2, 1.3, 2, 'dawn', null, { pose: 'swing', alt: 'strike', flip: 1, when: '!night,!muster' }], [1.35, 1.3, 1, 'dawn', null, { pose: 'strike', alt: 'swing', when: '!night,!muster' }],
      [-2.6, 1.9, 2, 'dawn', null, { pose: 'strike', alt: 'swing', flip: 1, when: '!night,!muster' }], [-1.5, 2.0, 1, 'hurt', null, { pose: 'sitlow', when: '!night,!muster' }],
      // ② 傷兵坐在帳外讓人換藥（只看到包紮的白布）
      [-7.0, 0.6, 1, 'hurt', null, { pose: 'sitlow' }], [-6.3, 0.75, 1, 'medic', null, { pose: 'squat', anim: [700, 2] }], [-7.6, 2.4, 1, 'hurt', null, { pose: 'sitlow', anim: [1400, 2], when: '!night' }],
      // ③ 傳令兵把木牌交給要出營的小隊（營門內）
      [-1.0, 3.5, 2, 'dawn', null, { pose: 'point', flip: 1, anim: [900, 2], when: '!night,!muster' }], [0.4, 3.7, 1, 'dawn', null, { pose: 'side', when: '!night,!muster' }], [1.2, 4.1, 1, 'dawn', null, { pose: 'side', when: '!night,!muster' }], [0.6, 4.5, 1, 'dawn', null, { pose: 'side', when: '!night,!muster' }],
      // ④ 關外難民營排隊領粥；施粥的老漢在鍋後
      [8.4, 8.9, 2, 'refugee', null, { pose: 'side', flip: 1 }], [9.1, 9.2, 2, 'woman', null, { pose: 'side', flip: 1 }], [9.8, 8.8, 2, 'elder', null, { pose: 'side', flip: 1 }], [7.7, 9.3, 2, 'refugee', null, { pose: 'side', flip: 1, when: '!night' }], [10.9, 7.4, 0, 'elder', null, { pose: 'lift' }],
      // 夜裡：營火邊三四個人圍著
      [5.4, 2.4, 2, 'dawn', null, { pose: 'sitlow', when: 'night' }], [7.3, 2.6, 1, 'dawn', null, { pose: 'sitlow', anim: [1600, 2], when: 'night' }], [6.2, 3.7, 3, 'dawn', null, { pose: 'back', when: 'night' }], [6.6, 1.8, 0, 'hurt', null, { pose: 'sitlow', when: 'night' }],
      // 點兵、守線、獸潮：校場上全披甲排隊（三排，面向大旗與霍青）
      ...[0, 1, 2].flatMap((r) => [0, 1, 2, 3, 4].map((k) => [-2.6 + k * 1.15 + (r % 2) * 0.3, 1.0 + r * 0.9, 3, 'dawn', null, { pose: 'back', when: 'muster' }])),
    ],
  };

  // 撿骨師營地：中間一座骨架撐的棚，棚前空地上骨頭一排一排排好；棚邊兵器堆、布上攤著裝備；西邊（左）往下是紅霧
  const SHIGU = {
    style: 'shigu', pal: 'shigu', ground: { x0: -24, z0: -16, w: 48, d: 30 },
    cam: { target: [0.8, 0, -0.9], pitch: 46, fov: 26, width: 21, follow: 0.12 },
    grade: { gain: [1, 1, 1], sat: 1 },
    blds: {},
    marks: { sg_tent: [-3.4, 0, -3.8, 1.0, 2.9, -1.0], gate: [8.4, 0, 2.2, 10.6, 2.0, 4.4] },
    shut: ['sg_tent'],
    props: [
      ['tent', -1.2, -2.4, 'canvas', 4.0, 2.4, 2.5, 0, { bones: 1, lamp: 1, cloth: '#9a9284', patch: 1 }], ['helmet', -0.75, -1.2], ['stool', -1.5, -1.5],
      // 骨列：長骨、肋骨、頭骨各一排（全灰窯原最整齊的東西）
      ['bonerow', 3.2, -0.6, 'femur', 9, 4.6, 0], ['bonerow', 3.2, 0.5, 'rib', 8, 4.6, 0], ['bonerow', 3.2, 1.6, 'skull', 9, 4.6, 0],
      ['weapons', 4.4, -2.8], ['gearcloth', 1.9, -1.2], ['bonepile', 7.0, -0.6], ['animal', 6.4, -3.2, 'mule', 1, 0.95], ['hitch', 6.4, -3.6, 1.6],
      ['campfire', -3.4, 1.2], ['crate', -4.4, -1.4, 0.5],
      ['animal', 5.2, 1.55, 'crow', 1, 1], ['vultures', -7.0, -2.0, 2, 3.4, 6.5], ['animal', -8.4, -3.4, 'vulture', 1, 1.1],
      // 平台西緣：一排亂石，往下就是紅霧
      ['rock', -6.6, -4.0, 0.55], ['rock', -7.2, -1.6, 0.7], ['rock', -6.8, 1.0, 0.5], ['rock', -7.4, 3.2, 0.65], ['deadtree', -8.4, -3.6],
      ['mist', -10.0, -0.6, 10, 5.5, 12], ['tuft', 7.6, 3.6], ['rock', 9.0, -4.4, 0.4],
    ],
    // 紅霧潮：撿骨師把骨列蓋上布；霧漫進營地邊緣（mist 往右挪）
    cond: [['redmist', [['shroud', 3.2, -0.6, 4.9, 0.6], ['shroud', 3.2, 0.5, 4.9, 0.7], ['shroud', 3.2, 1.6, 4.9, 0.6]]]],
    fence: [],
    bounds: [-5.6, -1.0, 8.4, 4.0],
    streets: [[[-24, 3.2], [-6.6, 2.8], 0.6], [[-6.6, 2.8], [24, 3.4], 0.75], [[-3.0, 0.2], [6.0, 0.2], 2.2]],
    puddles: [],
    lights: [[-3.65, 2.6, -1.1, 0xffc070, 1.1, 4.5, 0, 'sg_tent'], [-3.4, 0.6, 1.2, 0xff8a3a, 1.4, 5.5, 1]],
    glow: [[-11, -2, 0xff3a28, 0.5, 7, 0], [-11, 3, 0xff3a28, 0.45, 6, 0]],
    smoke: [[-3.4, 0.6, 1.2, 0.45]],
    spots: { shigu: { at: [-1.6, 1.4], stand: [-1.6, 1.4] } },
    hub: [-1.6, 1.4], routes: { shigu: [[-1.6, 1.4], [-1.6, 1.4]] },
    stations: { sg_tent: [[-2.6, -0.4], [0.6, -0.4]], plaza: [[0.4, 2.6], [-0.6, 3.0]], gate: [[7.6, 3.0]], board: [[2.0, 2.6]], well: [[0.4, 2.6]] },
    walkCap: 0, reach: 1.4,
    decor: [
      [-1.5, -1.45, 2, 'bone', 'sg_tent', { npc: 'np_bone', pose: 'sit', flip: 1, anim: [650, 2] }],   // 撿骨師坐在棚下，用布擦一頂頭盔
      // ① 兩個破曉兵抬一副遺骸進來（擔架上蓋白布）
      [7.0, 3.0, 1, 'dawn', null, { pose: 'side', when: '!night' }], [9.2, 3.1, 1, 'dawn', null, { pose: 'side', when: '!night' }],
      // ② 一個收牌的在營地邊等（撿骨師不理他）
      [8.4, -1.8, 1, 'hatman', null, { pose: 'armsfold', when: '!redmist' }],
    ],
  };
  SHIGU.props.push(['stretcher', 8.1, 3.05, 0, 1]);

  // 鴉巢：一片枯樹林，正中最大的老枯樹，分叉處架著樹上小屋；樹根之間一個披棚（鴉巢的入口）、一堆悶火；圖騰柱在左；路從右下來
  const TREES = [[-11, -8.6], [-8.2, -9.4], [-5.4, -8.8], [-2.6, -9.6], [3.0, -9.2], [5.8, -8.6], [8.6, -9.4], [11.4, -8.8], [-12.6, -4.6], [-10.2, -2.0], [-12.0, 1.6], [-9.6, 4.6], [11.8, -5.2], [10.0, -2.2], [12.4, 1.4], [6.8, -5.6], [-6.6, -5.4], [-4.2, 5.6]];
  const YACHAO = {
    style: 'yachao', pal: 'yachao', ground: { x0: -22, z0: -16, w: 44, d: 30 },
    cam: { target: [0.4, 0, -2.4], pitch: 38, fov: 26, width: 22, follow: 0.12 },
    grade: { gain: [1, 1, 1], sat: 1 },
    blds: {},
    marks: { yc_nest: [-3.2, 0, -2.6, -0.2, 2.2, -0.6], gate: [7.6, 0, 4.2, 9.8, 1.8, 6.2] },
    shut: ['yc_nest'],
    props: [
      ['bigtree', 0.6, -3.8, 5.8, 1], ['tent', -1.7, -1.9, 'canvas', 2.8, 1.7, 2.0, 0.08, { cloth: '#34343e', patch: 0.5 }], ['stool', -1.9, -0.95], ['mapskin', 1.4, -1.2], ['campfire', 1.6, 1.0], ['totem', -5.4, -0.4],
      ...TREES.map((t, i) => ['deadtree', t[0], t[1]]),
      ['rags', 2.6, 4.6, -3.6, 1.4], ['rags', -2.2, 4.2, -3.8, 1.2], ['rags', -9.6, 2.6, -1.8, 1.0], ['rags', 10.2, 2.4, -2.0, 0.9],
      ['crows', 0.6, -3.8, [], 9, 3.2, 6.8],   // 停的點在下面照大樹的枝補上
      ['crows', -10.0, -2.2, 6, 0, 0, 0], ['crows', 10.2, -2.4, 6, 0, 0, 0], ['crows', -5.6, -8.8, 4, 0, 0, 0],
      ['jar', -3.6, 1.4], ['crate', -3.2, 1.9, 0.4], ['woodpile', 3.8, 1.8], ['rock', 4.6, -0.8, 0.45], ['tuft', -2.4, 2.6], ['tuft', 5.2, 3.0], ['rock', -7.0, 3.2, 0.5],
    ],
    cond: [],
    fence: [],
    bounds: [-6.6, -0.6, 7.4, 4.4],
    streets: [[[0.4, 1.4], [3.6, 2.6], 0.6], [[3.6, 2.6], [7.0, 4.6], 0.7], [[7.0, 4.6], [14, 9.0], 0.8]],
    puddles: [[-1.2, 2.8, 0.5, 0.2]],
    lights: [[1.6, 0.4, 1.0, 0xff5a2a, 1.0, 4, 1]],
    smoke: [[1.6, 0.5, 1.0, 0.4]],
    spots: { yachao: { at: [0.0, 1.2], stand: [0.0, 1.2] } },
    hub: [0.0, 1.2], routes: { yachao: [[0.0, 1.2], [0.0, 1.2]] },
    stations: { yc_nest: [[-2.0, -0.2], [-0.6, 0.2]], plaza: [[2.4, 2.4], [-1.2, 2.6]], gate: [[7.0, 4.4]], board: [[2.4, 2.4]], well: [[2.4, 2.4]] },
    walkCap: 0, reach: 1.2,
    decor: [
      [-1.9, -0.9, 2, 'crow', 'yc_nest', { npc: 'np_chiya', pose: 'sit', flip: 1, anim: [750, 2], crow: 1 }],   // 赤鴉坐在披棚下擦弓；① 一隻烏鴉落在她肩上
      [1.0, -0.55, 1, 'crow', null, { pose: 'squat', flip: 1, anim: [850, 2], when: '!night' }],                            // ③ 樹下一人蹲著在地圖皮上畫記號
    ],
    // ② 鴉衛的人從樹上小屋順繩滑下來（滑到地上停一下、再從頭；fx 開著才會動）
    movers: [{ v: 'crow', path: [[1.72, -2.3, 2.7], [1.72, -2.3, 0]], sp: 0.9, wait: 2600, when: '!redmist' }],
  };
  // 大樹上的停點：枝頭與枝上（相對大樹的 x、z）；後面再補一些在樹冠裡
  YACHAO.props.find((p) => p[0] === 'crows' && p[1] === 0.6)[3] = [[-2.6, 5.9, -0.2], [-2.2, 6.6, 0], [-1.6, 7.3, 0.2], [-0.9, 6.3, 0.1], [2.4, 6.2, 0.1], [2.0, 7.0, -0.1], [2.8, 7.4, 0.2],
    [1.2, 7.6, 0], [0.4, 8.2, -0.2], [0.0, 7.8, 0.1], [-1.4, 5.0, 0.2], [1.6, 5.4, 0.3], [-0.4, 6.0, 0.4], [3.4, 6.6, 0], [-3.2, 6.4, 0.1], [1.0, 4.6, 0.6], [-0.6, 5.3, 0.6], [2.2, 4.9, 0.3], [-2.0, 4.6, 0.2], [0.6, 6.9, 0.3]].map((q) => [q[0], q[1] * 0.78, q[2]]);

  // 撿骨師營地的紅霧潮：骨列蓋布（一片灰布攤在那一排上）；破曉營的營門橫木
  PR.shroud = (c) => { const { T, p, add, mesh, matC, W, phong } = c; add(mesh(new T.BoxGeometry(p[3] || 4.8, 0.12, p[4] || 0.7), matC(W, 'camp:shroudg', () => phong({ color: 0x7a746a }))), 0, 0.18, 0).rotation.y = 0.01; };
  PR.gatebar = (c) => { const { add, mesh, boxU, wood } = c; [-1, 1].forEach((s) => add(mesh(boxU(1.95, 1.4, 0.12), wood), s * 0.98, 0.7, 0)); add(mesh(boxU(4.2, 0.14, 0.16), c.dark), 0, 1.1, 0.08); };
  const clothsOrig = PR.cloths;
  PR.cloths = (c) => { if (c.p[5] === 'white') { const { T, add, mesh, matC, W, phong, postM } = c, L = c.p[3] || 2; c.G.rotation.y = c.p[4] || 0; postM(1.9, -L / 2, 0, c.dark); postM(1.9, L / 2, 0, c.dark); for (let i = 0; i < 3; i++) add(mesh(new T.PlaneGeometry(0.5, 0.9), matC(W, 'camp:white', () => phong({ color: 0xe8e2d4, side: T.DoubleSide })), false), -L / 2 + 0.4 + i * (L - 0.8) / 2, 1.3, 0); return; } clothsOrig(c); };

  SD.PROPS = SD.PROPS || {};
  Object.keys(PR).forEach((name) => { SD.PROPS[name] = (k, p, seed) => PR[name](ctxOf(k, p, seed)); });
  Object.assign(SD.AREA, { poxiao: POXIAO, shigu: SHIGU, yachao: YACHAO });

  // ================== 互動物件（SD.INTER；DEV-ART3-g 的做法） ==================
  // 鎮上畫了、對得到既有功能的：破曉營的軍令牌木牌架→軍令牌、軍牌串→軍需帳、藥爐→傷兵帳（裡面的工作台照舊）；撿骨師的兵器堆與布上的裝備→撿骨師的棚子
  SD.INTER.poxiao = {
    poxiao: { spot: 'gate' },
    gd49: { fire: [10.0, 11.6], wood: [13.2, 11.2], look: [14.4, 10.0], track0: [7.8, 11.8], follow: 0.6, scale: 1.3, blds: [[8.8, 0, 6.4, 12.4, 2.3, 8.8]], spot: [6.0, 0, 6.4, 15.6, 2.4, 10.6] },
    town: [{ k: '木牌架', at: 'boardrack', r: [1.0, 1.9, 0.3], to: 'bld-px_board' }, { k: '軍牌串', at: 'tagpole', r: [0.8, 2.2, 0.3], to: 'bld-px_quarter' }, { k: '藥爐', at: 'medstove', r: [0.7, 1.0, 0.6], to: 'bld-px_medic' }],
  };
  SD.INTER.shigu = { town: [{ k: '兵器堆', at: 'weapons', r: [0.8, 1.6, 0.6], to: 'bld-sg_tent' }, { k: '布上攤著的裝備', at: 'gearcloth', r: [0.85, 0.5, 0.55], to: 'bld-sg_tent' }] };
  SD.INTER.yachao = { town: [] };

  // ================== 破曉營的人（js/stage3d_folk.js 讀；欄位同 FOLK.huiyao） ==================
  // 誰在街上照規則（sceneStreet：傷兵、新兵）；這裡只管他們怎麼進出（傷兵回傷兵帳、新兵回校場）。營裡沒有路人（G.crowd 沒有這一處），
  // 兵多的樣子是背景人：bg＝會走的背景人（白天兩人巡營、小滿揹木牌袋在營裡跑；夜裡哨兵沿柵走）
  SD.FOLK.poxiao = {
    nodes: { g: [0, 4.6], c: [0, 2.8], d: [2.4, 2.4], m: [-7.0, 0.9], q: [-1.2, -3.0], n: [3.4, -2.8], out: [0, 6.8] },
    edges: [['out', 'g'], ['g', 'c'], ['c', 'd'], ['c', 'm'], ['c', 'q'], ['q', 'n'], ['d', 'n']],
    exits: ['out'], gate: 'out',
    doors: { px_medic: { at: [-8.4, 0.2], node: 'm' }, px_drill: { at: [0.4, -0.4], node: 'c' }, px_quarter: { at: [-1.2, -3.6], node: 'q' }, px_board: { at: [3.4, -3.6], node: 'n' }, out: { at: [0, 6.8], node: 'out' } },
    stops: {}, kinds: {}, byFig: {}, kid: { at: [0, 3], r: [0.5, 0.5] }, patrol: { loop: ['c', 'd', 'c'], stops: {} },
    home: { np_wounded: 'px_medic', np_recruit: 'px_drill' },
    face: { medic: [-8.4, 0.6], drill: [1.0, 0.6], px_drill: [1.0, 1.0] },
    busy: { night: 0.3, dusk: 0.8, day: 1 },
    bg: [
      { v: 'dawn', path: [[-10.8, 4.4], [-10.8, -3.2], [-6.2, -3.4], [-6.4, 4.4]], sp: 1.1, loop: 1, when: '!night,!muster' },                   // 巡營（兩人一前一後）
      { v: 'dawn', path: [[-10.2, 4.6], [-10.2, -3.0], [-5.8, -3.2], [-5.8, 4.6]], sp: 1.1, loop: 1, when: '!night,!muster', lag: 1.4 },
      { v: 'woman', path: [[3.3, -3.2], [1.0, -2.8], [-2.0, -2.8], [-6.0, -0.2], [-5.4, 2.4], [-1.2, 3.2], [3.0, 3.0], [6.0, 0.4], [5.8, -2.8]], sp: 1.9, loop: 1, when: '!night', owner: 'px_board', npc: 'np_xiaoman' },   // 小滿揹木牌袋跑
      { v: 'dawn', path: [[-11.0, 4.6], [-11.0, -7.0], [11.0, -7.0], [11.0, 4.6], [2.6, 4.6]], sp: 0.9, loop: 1, when: 'night' },                // 夜裡哨兵沿柵走
      { v: 'dawn', path: [[11.0, -7.0], [11.0, 4.6], [2.6, 4.6], [-11.0, 4.6], [-11.0, -7.0]], sp: 0.9, loop: 1, when: 'night' },
    ],
  };

  // ================== 造景之後：人換色與姿勢、會動的背景人、出事時的擺件 ==================
  const mine = (W) => AREAS.indexOf(W.a) >= 0 && W.A === SD.AREA[W.a];
  const moversOf = (W) => (SD.FOLK[W.a] && SD.FOLK[W.a].bg) || W.A.movers || [];
  X.onBuild.push((W) => {
    if (!mine(W)) return;
    const A = W.A, C = camp(W);
    W.decor.forEach((m, i) => {
      const d = A.decor[i], o = d[5] || {}; m.userData.c = o;
      if (o.y) m.position.y = o.y;
      setTex(m, fig(d[3], d[2], 0, o.pose, o.flip));
      if (o.crow) { const cw = X.standee(animTex('crow', 1), 0.42, 0.37, 0); cw.position.set(0.18, X.FH * 0.66, 0.05); cw.castShadow = false; m.add(cw); }   // 肩上的烏鴉
    });
    C.movers = moversOf(W).map((mv) => {
      const m = X.newFig(W); m.userData = { o3ov: 1, c: mv };
      const pts = mv.path, cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], (pts[i][2] || 0) - (pts[i - 1][2] || 0)));
      return { m, mv, cum, len: cum[cum.length - 1] };
    });
    W.decor = W.decor.concat(C.movers.map((q) => q.m));   // 腳下的淡影（shade 照 decor 畫）
    C.cond = (A.cond || []).map(([when, ps], j) => { const G = new (X.T()).Group(); ps.forEach((p, i) => G.add(X.prop(W, p, 400 + j * 20 + i))); G.visible = false; W.scene.add(G); return { when, G }; });
    moverStep(W, 0);
  });
  // 狀態：夜／日、點兵或獸潮、時疫、紅霧潮、鴉衛聲望
  function flags(W, S) {
    const G = window.SHL, K = G && G._k, f = { night: W.phase === 'night' };
    try {
      const mil = S.ident && S.ident.x && S.ident.x.mil, ln = mil && mil.line;
      f.muster = !!((K && K.tideOn && K.tideOn()) || (ln && (ln.state === 'call' || ln.state === 'on')));
      f.plague = !!(window.SHL_PLAGUE && window.SHL_PLAGUE.zone(W.a));
      const TM = window.SHL_TIME, ev = TM && TM.wxEventAt && TM.wxEventAt(S.t); f.redmist = !!(ev && ev.kind === 'redmist' && ev.phase === 'strike');
      f.crowrep = ((S.rep && S.rep.crow) || 0) >= 6;
    } catch (e) { /* 狀態只影響畫面：讀不到就當平常 */ }
    return f;
  }
  const ok = (when, f) => !when || when.split(',').every((w) => (w[0] === '!' ? !f[w.slice(1)] : !!f[w]));
  X.onLayout.push((CUR) => {
    const W = CUR.W; if (!mine(W)) return;
    const f = W.campF = flags(W, CUR.S), sh = W.shut || {}, C = camp(W);
    W.decor.forEach((m) => { const o = m.userData.c || {}, own = m.userData.owner || o.owner; m.visible = !(own && sh[own]) && ok(o.when, f); });
    (C.cond || []).forEach((q) => (q.G.visible = ok(q.when, f)));
    C.birds.forEach((B) => { B.perch.visible = !f.redmist; B.fly.visible = !f.redmist && B.nf > 0; [B.perch, B.fly].forEach((q) => q.material.color.setScalar(f.night ? 0.3 : 1)); });   // 紅霧潮：烏鴉全飛走、樹上空了；夜裡只剩剪影
    C.lamps.forEach((l) => (l.visible = f.crowrep));   // 鴉衛聲望高：樹上小屋的燈亮著（有人在）
    C.mist.forEach((M) => { M.k = f.night ? 0.45 : 1; M.mt.opacity = 0.66 * M.k; M.m.forEach((m) => (m.position.x = m.userData.x0 + (f.redmist ? 4 : 0))); });   // 紅霧潮：霧漫進營地邊緣；夜裡只剩暗光
  });
  // 每 0.1 秒：會走的人、操練的換手、烏鴉、禿鷲、紅霧（fx 開著才有）
  function moverStep(W, ms) {
    const C = camp(W), t = ms / 1000;
    (C.movers || []).forEach((q, i) => {
      const { m, mv } = q, sp = mv.sp || 1, wait = (mv.wait || 0) / 1000, per = q.len / sp + wait;
      let u = ((t + (mv.lag || 0) + i * 0.37) % per + per) % per, d = Math.min(q.len, u * sp);
      if (mv.loop) { const L2 = q.len; d = (u * sp) % L2; }
      const pts = mv.path; let k = 1; while (k < pts.length - 1 && q.cum[k] < d) k++;
      const a = pts[k - 1], b = pts[k], s = q.cum[k] - q.cum[k - 1], fr = s > 0 ? Math.min(1, Math.max(0, (d - q.cum[k - 1]) / s)) : 1;
      m.position.set(a[0] + (b[0] - a[0]) * fr, (a[2] || 0) + ((b[2] || 0) - (a[2] || 0)) * fr, a[1] + (b[1] - a[1]) * fr);
      const moving = d < q.len && (mv.loop || u * sp < q.len), dir = (b[2] || 0) !== (a[2] || 0) ? 3 : X.dirOf(b[0] - a[0], b[1] - a[1]);
      setTex(m, fig(mv.v, moving ? dir : 0, moving && (b[2] || 0) === (a[2] || 0) ? (Math.floor(ms / 260) % 2 ? 1 : 2) : 0));
    });
    W.decor.forEach((m) => {
      const o = m.userData.c; if (!o || !m.visible) return;
      if (o.alt) { const d = Math.floor(ms / 480) % 2 ? o.alt : o.pose; setTex(m, fig(m.userData.v, m.userData.dir, 0, d, o.flip)); }
      else if (o.anim) setTex(m, fig(m.userData.v, m.userData.dir, Math.floor((ms + (o.ph || 0)) / o.anim[0]) % o.anim[1], o.pose, o.flip));   // 擦頭盔、擦弓、畫記號：兩幀輪流
    });
    C.birds.forEach((B) => birdStep(B, t)); C.vult.forEach((V) => vultStep(V, t));
    C.mist.forEach((M) => M.m.forEach((m, i) => { m.position.x += Math.sin(t * 0.3 + i) * 0.004; m.material.opacity = (0.66 + 0.08 * Math.sin(t * 0.5)) * (M.k || 1); }));
  }
  let lastMs = 0;
  X.onFrame.push((now) => {
    const C = X.cur(); if (!C || !mine(C.W) || now - lastMs < 100) return false;
    lastMs = now; moverStep(C.W, now); return false;   // 不另外要求重畫：閒置時本來每 0.1 秒就畫一次（js/ui_local3d.js loop），跟著那一幀出去
  });

  // 給之後的包與測試：人物換色、動物貼圖、場景裡的烏鴉位置
  SD.CAMP = {
    fig, VARS, ANIM: Object.keys(ANIM), animTex,
    birds: (W) => (W && W.camp ? W.camp.birds.map((B) => ({ perch: B.per.length, fly: B.nf, vis: B.perch.visible, pos: Array.from(B.perch.geometry.attributes.position.array.slice(0, 6)).concat(Array.from(B.fly.geometry.attributes.position.array.slice(0, 3))) })) : []),
    flags: (W) => W && W.campF,
  };
})();
