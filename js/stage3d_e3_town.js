/* 《山海錄》第 1 段 B2（只有網址帶 ?art=3e 才載入，見 index.html）：灰窯鎮換成 44×36 佈局。
 * 資料：data/stage1/huiyao-44x36-layout.json（3D 技術美術 v2.1 d384f9c 原樣複製，見 data/stage1/SOURCE.md）。座標 x＝c−22、z＝r−18（格西北角），格中心 (c−21.5, r−17.5)，1 格＝1 單位。
 * 這裡只把佈局換算成 SD.AREA.huiyao 的欄位（13 棟、台地、石階、街、柵、燈、道具、站位、小地點、路人路網），房子怎麼畫仍是 js/ui_local3d.js 那一套。
 * &lay=b1：保留 B1 的舊佈局（給 tests/e2e-stage1b1.js：它的斷言綁舊座標）。
 * 假設（PR 已列）：牆高 2.61＝B.h×加高 1.4；外觀（牆種、屋頂、門型、窗、招牌）沿用舊表；屋頂高照舊；民宅的外觀自取；路網、站位、擺件位置自取（佈局 JSON 沒給）。 */
'use strict';

(function () {
  document.documentElement.classList.add('art3e');   // PR #55 複審 N1：3e 專用的字級（css/stage.css html.art3e）
  const SD = window.SHL_STAGE3D_DATA; if (!SD || /[?&]lay=b1(&|$)/.test(location.search)) return;
  // 同步讀 JSON（只在 ?art=3e；要用 http(s) 開，file:// 讀不到就照舊佈局）
  const json = (p) => { try { const x = new XMLHttpRequest(); x.open('GET', p, false); x.send(); return x.status === 200 || (x.status === 0 && x.responseText) ? JSON.parse(x.responseText) : null; } catch (e) { return null; } };
  // layout80：預設 80×96（TA town-v2-80x96.json v2.0.7（tafix；只加 T2 坡邊 verts／faces、E_n／E_s posts；v2.0.6＝gdtown2 加營地 8 件、稅卡灶台／藥爐），直接讀格座標；66×54 與 44→66 映射已拿掉）；&lay=44 保留 44×36（舊測試的斷言綁舊座標，同 &lay=b1 的做法）
  const L44 = /[?&]lay=44(&|$)/.test(location.search), LY = json(L44 ? 'data/stage1/huiyao-44x36-layout.json' : 'data/stage1/town-v2-80x96.json'); if (!LY) return;
  window.SHL_E3_JSON = json;
  // 格原點：x＝c−OX、z＝r−OZ（44×36：22、18；80×96：40、48），從佈局 JSON 的建築推，不寫死
  const B0j = LY.buildings[0], OX = B0j.footprint.c0 - B0j.world_min[0], OZ = B0j.footprint.r0 - B0j.world_min[1];
  LY.O = [OX, OZ]; LY.W = LY.occupancy[0].length; LY.H = LY.occupancy.length; LY.is66 = !L44;   // is66／lay66＝「v2 規則的版面」（現在是 80×96），名字沿用免得動到各模組
  const A = SD.AREA.huiyao, OLD = A.blds, HK = 1.4, LH = LY.coords.level_h;
  const cx = (c) => c - OX + 0.5, cz = (r) => r - OZ + 0.5, wx = (c) => c - OX, wz = (r) => r - OZ, at = (q) => [cx(q[0]), cz(q[1])];
  A.gO = [OX, OZ];
  A.lay66 = !L44; A.lay80 = !L44;
  const HY_PATROL_N = 2;   // layout80b (A)：80×96 灰窯巡邏固定人數
  const rectOf = (q) => [wx(q.c0), wz(q.r0), wx(q.c0 + q.w), wz(q.r0 + q.d)];

  // ---------- 13 棟 ----------
  const HOUSE = { hy_house_h1: { posts: 'wood', door: 'plain', wins: 1 }, hy_house_h2: { posts: 'wood', door: 'plain', wins: 2 }, hy_house_h3: { posts: 'wood', door: 'plain', wins: 1, flip: 1 },
    hy_house_h4: { posts: 'wood', door: 'plain', wins: 2 }, hy_house_h6: { posts: 'wood', door: 'plain', wins: 1 } };
  const ROOF = { gable: 0.9, thatch: 0.75, overhang: 1.0, xieshan: 1.3, skirt: 0.5, hip: 1.05 };
  const blds = {};
  LY.buildings.forEach((b) => {
    const [x0, z0] = b.world_min, [x1, z1] = b.world_max, E = b.facing === 'E', o = OLD[b.id] || HOUSE[b.id] || {};
    const w = E ? z1 - z0 : x1 - x0, d = E ? x1 - x0 : z1 - z0, dc = b.door.world_center;
    const B = Object.assign({}, o, { x: (x0 + x1) / 2, z: (z0 + z1) / 2, w, d, h: b.wall_h / b.floors / HK, wall: b.wall_mat, tile: b.tile });
    B.roof = o.roof ? [o.roof[0] === b.roof ? o.roof[0] : b.roof, o.roof[1], o.roof[2]] : [b.roof, ROOF[b.roof] || 0.9, 0.26];
    B.dx = E ? B.z - dc[1] : dc[0] - B.x;   // 門在牆面上的位置（轉 90° 之後：本地 +x＝世界 −z）
    if (E) B.rot = Math.PI / 2;
    if (b.door.clear_width) B.dwh = [b.door.clear_width, b.door.height / HK];   // B2b：13 棟的門都照佈局淨寬（第 1 段 1.0）、高 2.07（B2 只有鐵鋪）
    if (b.id === 'hy_smith') B.wins = 0;   // 鐵鋪正面不開窗（東窗在室內 JSON）
    if (b.floors > 1 && o.upper) B.upper = Object.assign({}, o.upper, { w: w - 0.6, d: d - 0.8, h: B.h });
    blds[b.id] = B;
  });
  A.lay44 = LY; A.blds = blds;

  // ---------- 地面、台地、石階、街 ----------
  const G = LY.coords.ground; A.ground = { x0: wx(G.c0), z0: wz(G.r0), w: G.w, d: G.d };
  // B2b：有 edge_treatment 的台地（T2）本體照 body_inset 往內縮（西、北各 0.5），外緣讓給坡邊（js/stage3d_e3_shop.js）
  A.levels = LY.terraces.map((t) => { const r = rectOf(t), bi = t.edge_treatment && t.edge_treatment.body_inset; if (bi) { r[0] += bi.W || 0; r[1] += bi.N || 0; } return { r, h: t.level * LH }; });
  LY.stairs.forEach((s) => {
    const cs = s.cells.map((q) => q[0]), rs = s.cells.map((q) => q[1]), r = [wx(Math.min(...cs)), wz(Math.min(...rs)), wx(Math.max(...cs) + 1), wz(Math.max(...rs) + 1)];
    const hi = s.connects[1] * LH, ax = s.dir === 'N' || s.dir === 'S' ? 'z' : 'x', rev = s.dir === 'N' || s.dir === 'W';
    A.levels.push({ r, h: [0, hi], ax, rev, steps: s.connects[1] - s.connects[0] === 2 ? 4 : 2 });
  });
  const St = LY.streets, line = (q) => { const [a, b, c, d] = rectOf(q); return q.w >= q.d ? [[a, (b + d) / 2], [c, (b + d) / 2], q.d / 2] : [[(a + c) / 2, b], [(a + c) / 2, d], q.w / 2]; };
  A.streets = [line(St.main), line(St.axis), line(St.L1), line(St.L2), line(St.R1), line(St.S3)].map((s) => [s[0], s[1], Math.min(s[2], 1.5)]);
  A.gmat = LY.ground_material;   // B2b：地面每格一種材質（js/stage3d_data.js groundTex）；A.streets 照舊給路人、車轍用
  const pz = rectOf(St.plaza); A.plaza = [(pz[0] + pz[2]) / 2, (pz[1] + pz[3]) / 2, (pz[2] - pz[0]) / 2, (pz[3] - pz[1]) / 2];
  const PR = {}; LY.props.concat((LY.shacks || []).map((q) => ({ id: q.id, footprint: { c0: q.c0, r0: q.r0, w: q.w, d: q.d }, height: q.height }))).forEach((p) => { const r = rectOf(p.footprint); PR[p.id] = { x: (r[0] + r[2]) / 2, z: (r[1] + r[3]) / 2, r, p }; });
  A.gate = { x: PR.paifang.x, z: PR.paifang.z, w: PR.paifang.p.footprint.w, h: PR.paifang.p.height * 0.72 };
  A.well = { x: PR.well.x, z: PR.well.z };
  A.camBox = [LY.camera_clamp.target_world_x[0], LY.camera_clamp.target_world_z[0], LY.camera_clamp.target_world_x[1], LY.camera_clamp.target_world_z[1]];
  const R3 = 3 / ((A.reach || 1) * 0.8), k1 = PR.kiln_1, k2 = PR.kiln_2, k3 = PR.kiln_3, fs = PR.forgeshed, nb = PR.notice_board, tb = PR.taxbooth;
  if (L44) lay44(); else lay80();

  // ================== 44×36（&lay=44 回歸模式）：手擺的點照 B2 原樣 ==================
  function lay44() {
    A.puddles = [[-5.2, 1.2, 0.8, 0.3], [4.6, 1.0, 0.9, 0.3], [-8.4, 7.0, 0.6, 0.25], [-1.0, 9.5, 0.8, 0.3], [9.0, 8.2, 0.7, 0.28]];
    // 柵：佔格表上連成一條的 f 格 → 一段柵（畫在格中心線上）
    A.fence = [];
    LY.fences.forEach((f) => {
      const cells = f.cells.slice().sort((p, q) => p[0] - q[0] || p[1] - q[1]), hz = cells.every((q) => q[1] === cells[0][1]);
      let run = [cells[0]];
      const flush = () => { const a = run[0], b = run[run.length - 1]; A.fence.push(hz ? [wx(a[0]), cz(a[1]), wx(b[0] + 1), cz(a[1]), 1.25] : [cx(a[0]), wz(a[1]), cx(a[0]), wz(b[1] + 1), 1.25]); };
      for (let i = 1; i < cells.length; i++) { const p = run[run.length - 1], q = cells[i]; if ((hz ? q[0] - p[0] : q[1] - p[1]) === 1) run.push(q); else { flush(); run = [q]; } }
      flush();
    });
    A.cam.target = [-1, 0, 1.5];
    // 燈（14 盞街燈＋戶外爐棚光）：半徑 3 格
    A.lights = LY.lamps.map((l) => (l.id === 'FORGE_OUT' ? [PR.forgeshed.x, 0.9, PR.forgeshed.z + 0.6, 0xe0863a, 1.6, R3, 1] : [l.world[0], 1.8, l.world[1], 0xffb060, 1.1, R3]));
    ['kiln_1', 'kiln_2', 'kiln_3'].forEach((k) => A.lights.push([PR[k].x, 1.08 + 0.7, PR[k].z + 1.7, 0xff7a30, 1.5, 6, 1]));
    A.glow = ['kiln_1', 'kiln_2', 'kiln_3'].map((k) => [PR[k].x, PR[k].z + 2.0, 0xff7a30, 1.0, 3.0, 1]);
    A.smoke = [['kiln_1', 1.3], ['kiln_2', 1.5], ['kiln_3', 1.1]].map(([k, s]) => [PR[k].x + 0.3, 1.08 + 3.0, PR[k].z, s]).concat([[PR.forgeshed.x, 2.6, PR.forgeshed.z, 0.7], [9.7, 4.3, 3.6, 0.8], [13.5, 7.4, -6.2, 0.6], [PR.hut_gd12.x + 1, 4.0, PR.hut_gd12.z - 1, 0.5]]);
    A.props = [
      ['kiln', k1.x, k1.z, 1.3], ['kiln', k2.x, k2.z, 1.5], ['kiln', k3.x, k3.z, 1.2], ['ashheap', -15.5, -15.0, 1.6], ['ashheap', 5.5, -15.8, 1.2], ['ashheap', 15.0, -14.8, 1.4],
      ['woodpile', k1.x + 2.2, k1.z + 1.8], ['woodpile', k2.x - 2.2, k2.z + 1.8], ['woodpile', k3.x + 2.2, k3.z + 1.6], ['cart', 4.0, -9.6],
      ['forge', fs.x, fs.z], ['anvil', fs.x - 0.6, fs.z + 1.6], ['coal', fs.x + 1.2, fs.z + 1.4], ['ore', 8.6, 7.6],
      ['board', nb.x, nb.z], ['lion', -2.7, -2.5], ['lion', -0.3, -2.5],
      ['awning', -12.5, -2.6, 5.0, 1.0, '#2e3e5c', '#d8cdb5'], ['flag', -15.4, -2.4, 'star'], ['crate', -14.6, -2.2], ['crate', -14.5, -1.6, 0.5], ['barrel', -10.2, -2.3], ['barrel', -9.9, -1.9],
      ['flag', 14.8, -1.6, 'wine'], ['jar', 15.2, -1.3], ['jar', 15.6, -1.1], ['bench', 10.2, -1.2],
      ['censer', -8.9, 5.6], ['statue', -14.4, 6.6], ['tuft', -14.6, 2.6], ['deadtree', -14.2, 3.0],
      ['dryrack', -12.8, 14.4], ['cauldron', -9.3, 13.6], ['jar', -15.2, 14.2],
      ['hides', -4.2, 13.6], ['vat', -6.3, 13.8],
      ['tree', 19.2, -6.0], ['tree', -19.2, 12.0], ['deadtree', 4.2, 12.6], ['tree', 6.0, 13.0], ['tuft', 8.6, 12.6], ['tuft', -6.4, 10.0], ['tuft', 17.6, 7.6], ['tuft', -18.2, 4.6],
      ['tuft', -5.6, 16.6], ['tuft', 4.0, 16.2], ['rock', -9.0, 16.8, 0.4], ['rock', 7.6, 16.4, 0.3], ['deadtree', -12.0, 17.2], ['tuft', 12.6, 17.0],
    ].concat(LY.lamps.filter((l) => l.id !== 'FORGE_OUT').map((l) => ['lamppost', l.world[0] + (l.id === 'L14' ? 5.3 : 0.3), l.world[1] + (l.id === 'L14' ? -0.1 : -0.3)]));   // L14 在鐵鋪門前：柱子讓到爐棚東邊（不然擋住室內）
    // 小地點（鎮外棚戶 GD-12、稅卡 GD-11）、站位、人
    const hut = PR.hut_gd12;
    A.spots = { gd12: { at: [hut.x, hut.z], stand: [hut.x + 0.3, hut.z + 2.6], prop: 'shack' }, huiyao: { at: [2.5, 1.5], stand: [2.5, 1.5] }, gd11: { at: [tb.x, tb.z], stand: [tb.x - 0.2, tb.z + 2.4], prop: 'toll' } };
    A.hub = [-1, 1.5];
    A.routes = { gd12: [A.spots.gd12.stand, [hut.x + 0.3, 1.5]], huiyao: [[2.5, 1.5], [2.0, 1.5]], gd11: [A.spots.gd11.stand, [tb.x - 0.2, 1.5]] };
    A.stations = {
      hy_market: [[-11.4, -2.3], [-13.6, -2.3]], hy_board: [[-2.4, -2.2], [-0.6, -2.2]], hy_inn: [[11.6, -1.3], [13.4, -1.3]], hy_shrine: [[-9.3, 5.5], [-9.3, 3.6]],
      hy_smith: [[10.4, 7.8], [12.7, 7.8]], hy_apoth: [[-9.3, 12.4], [-9.3, 10.6]], hy_leather: [[-2.3, 12.4], [-2.3, 10.6]],
      plaza: [[2.4, -1.6], [-4.4, -1.6], [3.2, 3.2], [-4.0, 3.2], [2.0, -2.6]], well: [[-2.7, -0.3], [0.7, -0.6]], gate: [[-3.6, 13.5], [1.6, 13.5]], board: [[1.6, -2.2], [1.8, -1.2]],
    };
    A.crowd = [[15.4, 8.0, 'side:hatman:0', 'day|dusk', 'mule'], [16.8, 8.1, 'beast:mule:0', 'day|dusk', 'mule'],
      [k2.x + 1.0, k2.z + 2.1, 'squat:kiln:1', '', 'kiln', [900, 2]], [k1.x + 1.2, k1.z + 2.2, 'carry:kiln', '!night', 'kiln'], [6.6, -9.6, 'pole:kiln:1', '!night', 'pole', [650, 2]],
      [tb.x - 1.3, tb.z + 1.5, 'sitlow:soldier', '', 'toll', [2900, 2]], [tb.x + 1.2, tb.z + 1.5, 'sit:soldier:0', '!night', 'toll'], [tb.x + 1.0, tb.z + 1.7, 'lie:soldier', 'night', 'toll']];
    A.timed = [['!night', [['stool', tb.x + 1.2, tb.z + 1.45]]]];
    // 鎮外那兩處的互動物件（js/ui_local3d_hit.js）：位置跟著棚戶、稅卡
    const I = SD.INTER.huiyao, mv = (p, dx, dz) => [p[0] + dx, p[1] + dz];
    const g12 = I.gd12, dg = [hut.x + 12.1, hut.z + 5.4];   // 舊棚戶在 (−12.1, −5.4)
    SD.INTER.huiyao = Object.assign({}, I, {
      gd12: Object.assign({}, g12, { fire: mv(g12.fire, ...dg), wood: mv(g12.wood, ...dg), look: mv(g12.look, ...dg), track0: mv(g12.track0, ...dg), blds: g12.blds.map((b) => [b[0] + dg[0], b[1], b[2] + dg[1], b[3] + dg[0], b[4], b[5] + dg[1]]), spot: [g12.spot[0] + dg[0], 0, g12.spot[2] + dg[1], g12.spot[3] + dg[0], g12.spot[4], g12.spot[5] + dg[1]] }),
      gd11: Object.assign({}, I.gd11, { fire: [tb.x - 0.6, tb.z + 4.2], wood: [tb.x + 1.6, tb.z + 3.0], look: [tb.x + 1.4, tb.z + 5.0], track0: [tb.x - 2.0, tb.z + 5.0], spot: [tb.r[0] - 0.4, 0, tb.r[1] - 0.4, tb.r[2] + 0.4, 2.8, tb.r[3] + 0.4] }),
    });
    // 路人路網（js/stage3d_folk.js FOLK.huiyao；點都在街上、繞開房子與井）
    const F0 = SD.FOLK && SD.FOLK.huiyao; if (!F0) return;
    SD.FOLK.huiyao = Object.assign({}, F0, {
      nodes: { w: [-19, 1.5], mk: [-12.5, 1.5], l1: [-8.5, 1.5], cw: [-3, 1.5], ce: [1, 1.5], l2: [6.5, 1.5], in: [12.5, 1.5], e: [17, 1.5],
        pw: [-3.5, -1.5], pe: [1.5, -1.5], bd: [-1.5, -2.0], a1: [-1, 4.5], a2: [-1, 8], a3: [-1, 11.5], g: [-1, 14.5], out: [-1, 18.5],
        s3w: [2, 8], l2s: [6.5, 8], sm: [11.5, 8], s3e: [17, 8], sh: [-8.5, 4.5], rl: [-8.5, 8.5], ap: [-8.5, 11.5], r1w: [-8.5, -8], r1e: [6.5, -8] },
      edges: [['w', 'mk'], ['mk', 'l1'], ['l1', 'cw'], ['cw', 'ce'], ['ce', 'l2'], ['l2', 'in'], ['in', 'e'], ['cw', 'pw'], ['pw', 'bd'], ['ce', 'pe'], ['pe', 'bd'],
        ['cw', 'a1'], ['ce', 'a1'], ['a1', 'a2'], ['a2', 'a3'], ['a3', 'g'], ['g', 'out'], ['a2', 's3w'], ['s3w', 'l2s'], ['l2', 'l2s'], ['l2s', 'sm'], ['sm', 's3e'],
        ['l1', 'sh'], ['sh', 'rl'], ['rl', 'ap'], ['l1', 'r1w'], ['l2', 'r1e'], ['r1w', 'r1e']],
      exits: ['w', 'e', 'out', 'out'], gate: 'out',
      doors: { hy_market: { at: [-12.5, -2.8], node: 'mk' }, hy_board: { at: [-1.5, -2.8], node: 'bd' }, hy_inn: { at: [12.5, -1.8], node: 'in' }, hy_shrine: { at: [-9.8, 4.5], node: 'sh' },
        hy_smith: { at: [11.5, 7.2], node: 'sm' }, hy_apoth: { at: [-9.8, 11.5], node: 'ap' }, hy_leather: { at: [-2.8, 11.5], node: 'a3' }, out: { at: [-1, 18.5], node: 'g' } },
      stops: {
        stall: { at: [-11.3, -2.0], node: 'mk', face: [-11.3, -3.2] }, mk_in: { at: [-12.0, -2.2], node: 'mk', door: 'hy_market' },
        board: { at: [-0.2, -1.8], node: 'bd', face: [nb.x, nb.z] }, yamen_in: { at: [-1.9, -2.2], node: 'bd', door: 'hy_board' }, inn_in: { at: [12.0, -1.3], node: 'in', door: 'hy_inn' },
        well_a: { at: [-2.6, 1.4], node: 'cw', face: [-1, 0], chat: 1 }, well_b: { at: [0.6, 1.4], node: 'ce', face: [-1, 0], chat: 1 },
        shrine: { at: [-9.2, 5.6], node: 'sh', face: [-10, 4.5] }, smith_in: { at: [11.0, 7.7], node: 'sm', door: 'hy_smith' }, rack: { at: [15.0, 7.0], node: 'sm', face: [fs.x, fs.z], chat: 1 },
        apoth_in: { at: [-9.4, 11.0], node: 'ap', door: 'hy_apoth' }, leather_in: { at: [-2.4, 11.0], node: 'a3', door: 'hy_leather' }, hides: { at: [-2.4, 13.2], node: 'a3', face: [-4.2, 13.6] },
      },
      kid: { at: [-1, 3.0], r: [3.6, 1.0], well: 1.2 },
      patrol: { loop: ['cw', 'ce', 'l2', 'in', 'l2', 'ce', 'a1', 'a2', 'a3', 'g', 'a3', 'a2', 'a1', 'cw', 'l1', 'mk', 'l1', 'cw'], stops: { g: [-1, 16], in: [12.5, -1], mk: [-12.5, -1] } },
      face: { board: [nb.x, nb.z], well: [-1, 0] },
    });
  }

  // ================== 80×96：全部從 JSON 讀格座標（沒有軸映射）；JSON 沒給的小擺設以那棟門的格為錨 ==================
  function lay80() {
    const door = (id) => LY.buildings.find((b) => b.id === id).door, dc = (id, dx, dz) => { const w = door(id).world_center; return [w[0] + dx, w[1] + dz]; };
    const fr = (id) => at(door(id).cell_front), cellOf = (id, list) => (list.find((q) => q.id === id) || {}).cell, hex = (h) => parseInt(String(h).slice(1), 16);
    A.puddles = [[24, 34], [47, 34], [39, 50], [39, 63], [25, 55]].map((q) => at(q).concat([0.8, 0.3]));   // 水窪：自取幾格街心（JSON 沒給）
    // 柵：F_ring 一圈 → 橫的、直的各自連成一段（單格厚，畫在格中心線上）
    A.fence = [];
    LY.fences.forEach((f) => {
      const has = new Set(f.cells.map((q) => q[0] + ',' + q[1])), on = (c, r) => has.has(c + ',' + r);
      f.cells.forEach(([c, r]) => {
        if (on(c + 1, r) && !on(c - 1, r)) { let e = c; while (on(e + 1, r)) e++; A.fence.push([wx(c), cz(r), wx(e + 1), cz(r), 1.25]); }
        if (on(c, r + 1) && !on(c, r - 1)) { let e = r; while (on(c, e + 1)) e++; A.fence.push([cx(c), wz(r), cx(c), wz(e + 1), 1.25]); }
      });
    });
    const SH = LY.shadow; A.shadowCam = { half: SH.frustum_half, near: SH.near, far: SH.far, bias: SH.bias, nb: SH.normalBias, dist: SH.light_distance };   // TA 推估（±65、70、1／122、−0.0030、0.10）；截圖驗
    const sp = LY.spawn[0]; A.spawn = { cell: sp.cell, face: sp.face };
    A.cam.target = [cx(sp.cell[0]), 0, cz(sp.cell[1])];
    // 燈 48 盞（JSON lamps）：街燈 r3、擺位燈籠 r2、火塘／窯／爐棚掛光不立柱；全部只進燈光圖 uLamp（js/ui_local3d.js lampMap；PointLight 照舊 visible=false）
    const RL = (r) => r / ((A.reach || 1) * 0.8);
    A.lights = LY.lamps.map((l) => { const [x, z] = l.world, fire = /^(KILN|CAMP|FORGE)/.test(l.id);
      return [x, l.kind === 'lantern_stall' ? 1.4 : fire ? 0.9 : 1.8, z, hex(l.color), fire ? 1.5 : 1.1, RL(l.radius), fire ? 1 : 0]; });
    A.glow = ['kiln_1', 'kiln_2', 'kiln_3'].map((k) => [PR[k].x, PR[k].z + 2.0, 0xff7a30, 1.0, 3.0, 1]);
    const H2 = LY.coords.level_h * 2;   // 北坡台地高
    A.smoke = [['kiln_1', 1.3], ['kiln_2', 1.5], ['kiln_3', 1.1]].map(([k, s]) => [PR[k].x + 0.3, H2 + 3.0, PR[k].z, s]).concat([[fs.x, 2.6, fs.z, 0.7], [PR.hut_gd12.x + 1, H2 + 3.0, PR.hut_gd12.z - 1, 0.5], [PR.hut_gd12_stall.x + 1, H2 + 3.0, PR.hut_gd12_stall.z - 1, 0.4]]);
    // 燈柱（post:true 39 盞）：js/ui_local3d.js 用 InstancedMesh 畫（柱、臂各 1 個）；擺位燈籠（lantern_stall）只掛燈籠、不立柱
    A.posts = LY.lamps.filter((l) => l.post).map((l) => [l.world[0] + 0.3, l.world[1] - 0.3]);
    A.stallLamps = LY.lamps.filter((l) => l.kind === 'lantern_stall').map((l) => [l.world[0], l.world[1]]);
    // 擺件：JSON props（窯、灰堆、柴堆、車、爐棚、井…、鎮外樹石草、採集點 8 個）＋JSON 沒給的門口小東西（以門的世界座標為錨、自取）
    const KS = { kiln_1: 1.3, kiln_2: 1.5, kiln_3: 1.2 }, out = [];
    LY.props.forEach((p) => { const q = PR[p.id], k = p.kind;
      if (k === 'kiln') out.push(['kiln', q.x, q.z, KS[p.id] || 1.3]);
      else if (k === 'ashheap') out.push(['ashheap', q.x, q.z, 1.4]);
      else if (k === 'woodpile' || k === 'cart' || k === 'tree' || k === 'deadtree') out.push([k, q.x, q.z]);
      else if (k === 'rock') out.push(['rock', q.x, q.z, p.role === 'gather' ? 0.5 : p.footprint.w > 1 ? 0.45 : 0.32]);
      else if (k === 'tuft' || k === 'herb') out.push(['tuft', q.x, q.z]);
      else if (k === 'brush') out.push(['woodpile', q.x, q.z]);   // 枯枝堆：AD 圖未交，暫用柴堆
      else if (k === 'forgeshed') out.push(['forge', q.x, q.z], ['anvil', q.x - 0.6, q.z + 1.6], ['coal', q.x + 1.2, q.z + 1.4]);
      else if (k === 'standee') out.push(['board', q.x, q.z]);
      else if (k === 'booth') out.push(['booth', q.x, q.z]);
      else if (k === 'barrier') out.push(['barrier', q.x, q.z]);
      else if (k === 'cookstove' || k === 'medstove') out.push([k, q.x, q.z]);   // gdtown2：稅卡灶台（js/stage3d_e3_camp.js SD.PROPS.cookstove）、藥爐（js/stage3d_camp.js PR.medstove）；面南＝零件本來的方向
    });
    (LY.shacks || []).forEach((q) => out.push(['shack', PR[q.id].x, PR[q.id].z]));
    out.push(['ore'].concat(dc('hy_smith', -2.9, 0.6)), ['lion'].concat(dc('hy_board', -1.2, 0.5)), ['lion'].concat(dc('hy_board', 1.2, 0.5)),
      ['awning'].concat(dc('hy_market', 0, 0.4), [5.0, 1.0, '#2e3e5c', '#d8cdb5']), ['flag'].concat(dc('hy_market', -2.9, 0.6), ['star']), ['crate'].concat(dc('hy_market', -2.1, 0.8)), ['crate'].concat(dc('hy_market', -2.0, 1.4), [0.5]),
      ['barrel'].concat(dc('hy_market', 2.3, 0.7)), ['barrel'].concat(dc('hy_market', 2.6, 1.1)),
      ['flag'].concat(dc('hy_inn', 2.3, 0.4), ['wine']), ['jar'].concat(dc('hy_inn', 2.7, 0.7)), ['jar'].concat(dc('hy_inn', 3.1, 0.9)), ['bench'].concat(dc('hy_inn', -2.3, 0.8)),
      ['censer'].concat(at([14, 38])), ['statue'].concat(at([14, 44])), ['dryrack'].concat(at([33, 45])), ['cauldron'].concat(at([33, 50])), ['jar'].concat(at([32, 51])), ['hides'].concat(at([57, 59])), ['vat'].concat(at([57, 63])));
    A.props = out;
    // 小地點：棚戶 GD-12（北坡）、稅卡 GD-11（城外官道）是同一張圖上的實體；名牌不能點、不切場景（只有稅卡橫木的觸發格換場景，js/stage3d_e3_layout80.js）
    const hut = PR.hut_gd12, ia = (id) => at(cellOf(id, LY.interactables));
    A.spots = { gd12: { at: [hut.x, hut.z], stand: ia('hut_gd12:bone'), top: 3.4 }, huiyao: { at: at(sp.cell), stand: at(sp.cell) }, gd11: { at: [tb.x, tb.z], stand: ia('gd11:act_look'), top: 3.2 } };
    A.hub = at([39, 34]);
    A.routes = { gd12: [A.spots.gd12.stand], huiyao: [A.spots.huiyao.stand], gd11: [A.spots.gd11.stand] };   // 只當「同一張圖」的標記（js/sites.js still：點名牌不走過去）
    // 站位：JSON stations（13 棟）＋JSON npcs（街上的人）＋廣場／井／鎮口／委託板（取自 JSON 的行商、井、牌樓、委託板互動格）
    A.stations = {}; Object.keys(LY.stations).forEach((k) => (A.stations[k] = LY.stations[k].map(at)));
    A.roles = {}; LY.npcs.filter((n) => n.role === 'street').forEach((n) => { A.stations['npc:' + n.id] = [at(n.cell)]; A.roles[n.id] = 'npc:' + n.id; });
    const pd = (id) => at(cellOf(id, LY.npcs));
    Object.assign(A.stations, { plaza: ['peddler_1', 'peddler_2', 'peddler_3', 'peddler_5'].map(pd), well: [ia('town:well'), at([33, 40])], gate: [at([37, 69]), at([41, 69])], board: [ia('town:board'), at([33, 37])] });
    // 背景人：JSON npcs 的 crowd、JSON guards 的稅卡兩哨＋東哨（東哨＝post_toll_2 的白天班：白天站東哨、清晨黃昏坐稅卡、夜裡躺稅卡；同一個人，守衛總數不變）
    const np = (id) => at(cellOf(id, LY.npcs)), gp = (id) => at(cellOf(id, LY.guards.posts));
    A.crowd = [np('crowd:hatman:mule').concat(['side:hatman:0', 'day|dusk', 'mule']), np('crowd:beast:mule').concat(['beast:mule:0', 'day|dusk', 'mule']),
      np('crowd:squat:kiln').concat(['squat:kiln:1', '', 'kiln', [900, 2]]), np('crowd:carry:kiln').concat(['carry:kiln', '!night', 'kiln']), np('crowd:pole:kiln').concat(['pole:kiln:1', '!night', 'pole', [650, 2]]),
      gp('post_toll_1').concat(['sitlow:soldier', '', 'toll', [2900, 2]]),
      gp('post_toll_2').concat(['sit:soldier:0', 'dawn|dusk', 'toll']), gp('post_toll_2').concat(['lie:soldier', 'night', 'toll']), gp('post_east').concat(['front:soldier', 'day', 'east'])];
    A.guardPosts = LY.guards.posts.filter((q) => /^post_/.test(q.id)).map((q) => ({ id: q.id, cell: q.cell, shift: q.shift }));
    A.timed = [['dawn|dusk', [['stool'].concat(gp('post_toll_2'))]]];
    // 鎮外那兩處的互動物件（js/ui_local3d_hit.js）：位置照 JSON interactables
    const I = SD.INTER.huiyao, bx = (id) => { const q = PR[id]; return [q.r[0], 0, q.r[1], q.r[2], q.p.height || 2.8, q.r[3]]; };
    // gdtown2：營地 8 件照 v2.0.6 interactables 的 footprint（位置）、height（點擊框高）、cast_shadow（投不投影）；blocks_move 都是 false＝occupancy 照舊「.」（走路只看 occupancy）
    const camp = (s) => { const o = { j3: {} }; ['fire', 'wood', 'look', 'track0'].forEach((k) => { const q = LY.interactables.find((x) => x.id === s + ':' + k), f = q.footprint; o[k] = at([f.c0, f.r0]); o.j3[k] = { h: q.height, cs: q.cast_shadow }; }); return o; };
    SD.INTER.huiyao = Object.assign({}, I, {
      gd12: Object.assign({}, I.gd12, camp('gd12'), { blds: [bx('hut_gd12_stall'), bx('hut_gd12')], spot: bx('hut_gd12') }),
      gd11: Object.assign({}, I.gd11, camp('gd11'), { spot: bx('taxbooth') }),
    });
    // 路人路網（js/stage3d_folk.js）：街心線上的點（格）；門＝JSON 門前格；巡邏＝JSON guards.patrol（方案 C 環線）
    const F0 = SD.FOLK && SD.FOLK.huiyao; if (!F0) return;
    const N = { w: [2, 34], mk: [10, 34], l1: [18, 34], bd: [28, 34], c: [39, 34], l2: [59, 34], in: [69, 34], e: [77, 34],
      sh: [18, 41], rl: [18, 49], sw: [18, 55], a1: [39, 44], ap: [39, 48], a: [39, 55], a2: [39, 61], g: [39, 69], out: [39, 75], sm: [59, 48], se: [59, 55], lt: [59, 61], pw: [33, 37], pe: [45, 37] };
    const PN = LY.guards.patrol.nodes; Object.keys(PN).forEach((k) => (N['p_' + k] = PN[k]));   // 巡邏節點另掛（p_ 開頭），環線照 JSON 走直線
    const nodes = {}; Object.keys(N).forEach((k) => (nodes[k] = at(N[k])));
    const dr = (id, node) => ({ at: fr(id), node });
    SD.FOLK.huiyao = Object.assign({}, F0, {
      nodes,
      edges: [['w', 'mk'], ['mk', 'l1'], ['l1', 'bd'], ['bd', 'c'], ['c', 'l2'], ['l2', 'in'], ['in', 'e'], ['c', 'pw'], ['c', 'pe'], ['c', 'a1'], ['a1', 'ap'], ['ap', 'a'], ['a', 'a2'], ['a2', 'g'], ['g', 'out'],
        ['l1', 'sh'], ['sh', 'rl'], ['rl', 'sw'], ['sw', 'a'], ['a', 'se'], ['l2', 'sm'], ['sm', 'se'], ['se', 'lt']],
      exits: ['w', 'e', 'out', 'out'], gate: 'out',
      doors: { hy_market: dr('hy_market', 'mk'), hy_board: dr('hy_board', 'bd'), hy_inn: dr('hy_inn', 'in'), hy_shrine: dr('hy_shrine', 'sh'), hy_relief: dr('hy_relief', 'rl'),
        hy_smith: dr('hy_smith', 'sm'), hy_apoth: dr('hy_apoth', 'ap'), hy_leather: dr('hy_leather', 'lt'), out: { at: nodes.out, node: 'g' } },
      stops: {
        stall: { at: at([12, 32]), node: 'mk', face: at([12, 30]) }, mk_in: { at: at([10, 32]), node: 'mk', door: 'hy_market' },
        board: { at: at([32, 37]), node: 'pw', face: [nb.x, nb.z] }, yamen_in: { at: at([28, 32]), node: 'bd', door: 'hy_board' }, inn_in: { at: at([69, 32]), node: 'in', door: 'hy_inn' },
        well_a: { at: at([33, 40]), node: 'pw', face: [PR.well.x, PR.well.z], chat: 1 }, well_b: { at: at([37, 40]), node: 'c', face: [PR.well.x, PR.well.z], chat: 1 },
        shrine: { at: at([15, 39]), node: 'sh', face: at([13, 39]) }, smith_in: { at: at([69, 49]), node: 'sm', door: 'hy_smith' }, rack: { at: at([71, 53]), node: 'sm', face: [fs.x, fs.z], chat: 1 },
        apoth_in: { at: at([33, 48]), node: 'ap', door: 'hy_apoth' }, leather_in: { at: at([57, 61]), node: 'lt', door: 'hy_leather' }, hides: { at: at([57, 60]), node: 'lt', face: at([57, 59]) },
      },
      kid: { at: at([44, 41]), r: [3.0, 1.6], well: 1.2 },
      // 方案 C：l1→mk→l1→l2→in→l2→se→a→g→a→sw→l1；in 停 10 現實秒、g／mk 停 1.5–3.0 秒（JSON guards.patrol.stops）
      patrol: { loop: LY.guards.patrol.loop.map((k) => 'p_' + k), stops: {}, dwell: {}, ring: true },
      face: { board: [nb.x, nb.z], well: [PR.well.x, PR.well.z] },
    });
    const P = SD.FOLK.huiyao.patrol, PS = LY.guards.patrol.stops;
    // layout80b (A)（數值 15:0x）：灰窯巡邏固定 2 人，不跟 Geff（Geff 照舊給 pDetect、盤查人數等其他用途）
    // shortcut: 遊戲沒有「灰窯守衛個人死亡／缺勤」的狀態，所以一直是 2；有了那個狀態再改成 2 − 缺的人數
    const D0 = window.SHL_DATA; if (D0 && D0.WORLD) D0.WORLD.PATROL_FIXED = Object.assign({}, D0.WORLD.PATROL_FIXED, { huiyao: HY_PATROL_N });
    Object.keys(PS).forEach((k) => { const c = PS[k].cell, fz = k === 'g' ? [c[0], c[1] + 2] : [c[0], c[1] - 2]; P.stops['p_' + k] = at(fz); P.dwell['p_' + k] = [].concat(PS[k].dwell_s).map((v) => v * 1000); });
  }
})();
