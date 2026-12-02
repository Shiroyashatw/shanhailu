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
  // v2 大關②：預設 66×54（TA tanyao-66x54-layout.json，ALIGN-v2 §14 ②-12）；&lay=44 保留 44×36（舊測試的斳言綁舊座標，同 &lay=b1 的做法）
  const L44 = /[?&]lay=44(&|$)/.test(location.search), LY = json(L44 ? 'data/stage1/huiyao-44x36-layout.json' : 'data/stage1/tanyao-66x54-layout.json'); if (!LY) return;
  window.SHL_E3_JSON = json;
  // 格原點：x＝c−OX、z＝r−OZ（44×36：22、18；66×54：33、27），從佈局 JSON 的建築推，不寫死
  const B0j = LY.buildings[0], OX = B0j.footprint.c0 - B0j.world_min[0], OZ = B0j.footprint.r0 - B0j.world_min[1];
  LY.O = [OX, OZ]; LY.W = LY.occupancy[0].length; LY.H = LY.occupancy.length; LY.is66 = !L44;
  const A = SD.AREA.huiyao, OLD = A.blds, HK = 1.4, LH = LY.coords.level_h;
  const cx = (c) => c - OX + 0.5, cz = (r) => r - OZ + 0.5, wx = (c) => c - OX, wz = (r) => r - OZ;
  A.gO = [OX, OZ];
  // 44×36 手擺的點（擺件、站位、路網）搬到 66×54：沿街線的分段線性軸映射（44 的 L1／軸／L2／東西端 ↔ 66 同一條街的中線；z 同理 R1／主街／S3）。44×36 時＝原樣
  const pl = (A0, B0) => (v) => { let i = 0; while (i < A0.length - 2 && v > A0[i + 1]) i++; return B0[i] + (v - A0[i]) * (B0[i + 1] - B0[i]) / (A0[i + 1] - A0[i]); };
  const MX = pl([-30, -19, -8.5, -1, 6.5, 19, 30], [-41, -28, -13.5, -0.5, 12.5, 29, 41]), MZ = pl([-26, -18, -8, 0.5, 8, 18, 26], [-35, -27, -11.5, 0.5, 13, 27, 35]);
  const M = L44 ? (x, z) => [x, z] : (x, z) => [MX(x), MZ(z)];
  // 跟某一棟有關的擺件：以那棟門的中心為錨，44×36 的相對位移照搬（棟的位置在 66×54 重排過，不能用軸映射）
  const ctr = (L, id) => { const b = L.buildings.find((q) => q.id === id); if (b) return b.door.world_center; const p = L.props.find((q) => q.id === id); return p && [(p.world_min[0] + p.world_max[0]) / 2, (p.world_min[1] + p.world_max[1]) / 2]; };
  const L0 = L44 ? null : json('data/stage1/huiyao-44x36-layout.json'), DOOR44 = { }, doorW = (id) => ctr(LY, id);
  if (L0) L0.buildings.map((b) => b.id).concat(L0.props.map((q) => q.id)).forEach((id) => (DOOR44[id] = ctr(L0, id)));
  const R = L44 ? (id, x, z) => [x, z] : (id, x, z) => { const a = DOOR44[id], d = doorW(id); return [d[0] + (x - a[0]), d[1] + (z - a[1])]; };
  A.lay66 = !L44;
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
  A.puddles = [[-5.2, 1.2, 0.8, 0.3], [4.6, 1.0, 0.9, 0.3], [-8.4, 7.0, 0.6, 0.25], [-1.0, 9.5, 0.8, 0.3], [9.0, 8.2, 0.7, 0.28]].map((q) => M(q[0], q[1]).concat(q.slice(2)));
  // 柵：佔格表上連成一條的 f 格 → 一段柵（畫在格中心線上）
  A.fence = [];
  LY.fences.forEach((f) => {
    let cells = f.cells.slice().sort((p, q) => p[0] - q[0] || p[1] - q[1]), hz = cells.every((q) => q[1] === cells[0][1]);
    if (!L44) { const cs = cells.map((q) => q[0]), rs = cells.map((q) => q[1]); hz = Math.max(...cs) - Math.min(...cs) >= Math.max(...rs) - Math.min(...rs); const ax = hz ? 0 : 1, seen = new Set(); cells = cells.filter((q) => !seen.has(q[ax]) && seen.add(q[ax])).map((q) => (hz ? [q[0], Math.max(...rs)] : [Math.max(...cs), q[1]])).sort((p, q) => p[ax] - q[ax]); }   // 66×54 的柵有 2 格厚：取外側那一排畫一道
    let run = [cells[0]];
    const flush = () => { const a = run[0], b = run[run.length - 1]; A.fence.push(hz ? [wx(a[0]), cz(a[1]), wx(b[0] + 1), cz(a[1]), 1.25] : [cx(a[0]), wz(a[1]), cx(a[0]), wz(b[1] + 1), 1.25]); };
    for (let i = 1; i < cells.length; i++) { const p = run[run.length - 1], q = cells[i]; if ((hz ? q[0] - p[0] : q[1] - p[1]) === 1) run.push(q); else { flush(); run = [q]; } }
    flush();
  });
  const PR = {}; LY.props.forEach((p) => { const r = rectOf(p.footprint); PR[p.id] = { x: (r[0] + r[2]) / 2, z: (r[1] + r[3]) / 2, r, p }; });
  A.gate = { x: PR.paifang.x, z: PR.paifang.z, w: PR.paifang.p.footprint.w, h: PR.paifang.p.height * 0.72 };
  A.well = { x: PR.well.x, z: PR.well.z };
  A.camBox = [LY.camera_clamp.target_world_x[0], LY.camera_clamp.target_world_z[0], LY.camera_clamp.target_world_x[1], LY.camera_clamp.target_world_z[1]];
  A.cam.target = [M(-1, 1.5)[0], 0, M(-1, 1.5)[1]];

  // ---------- 燈（14 盞街燈＋戶外爐棚光）：半徑 3 格 ----------
  const R3 = 3 / ((A.reach || 1) * 0.8);
  A.lights = LY.lamps.map((l) => (l.id === 'FORGE_OUT' ? [PR.forgeshed.x, 0.9, PR.forgeshed.z + 0.6, 0xe0863a, 1.6, R3, 1] : [l.world[0], 1.8, l.world[1], 0xffb060, 1.1, R3]));
  ['kiln_1', 'kiln_2', 'kiln_3'].forEach((k) => A.lights.push([PR[k].x, 1.08 + 0.7, PR[k].z + 1.7, 0xff7a30, 1.5, 6, 1]));
  A.glow = ['kiln_1', 'kiln_2', 'kiln_3'].map((k) => [PR[k].x, PR[k].z + 2.0, 0xff7a30, 1.0, 3.0, 1]);
  A.smoke = [['kiln_1', 1.3], ['kiln_2', 1.5], ['kiln_3', 1.1]].map(([k, s]) => [PR[k].x + 0.3, 1.08 + 3.0, PR[k].z, s]).concat([[PR.forgeshed.x, 2.6, PR.forgeshed.z, 0.7], [M(9.7, 3.6)[0], 4.3, M(9.7, 3.6)[1], 0.8], [M(13.5, -6.2)[0], 7.4, M(13.5, -6.2)[1], 0.6], [PR.hut_gd12.x + 1, 4.0, PR.hut_gd12.z - 1, 0.5]]);

  // ---------- 擺件（佈局 JSON 的道具＋門口的小東西；小東西的位置自取） ----------
  const k1 = PR.kiln_1, k2 = PR.kiln_2, k3 = PR.kiln_3, fs = PR.forgeshed, nb = PR.notice_board;
  const H = (a, k, x, z, ...r) => [k].concat(a ? R(a, x, z) : M(x, z), r);   // v2 大關②：手擺擺件搬到 66×54（a＝錨定的那棟；44×36 原樣）
  A.props = [
    ['kiln', k1.x, k1.z, 1.3], ['kiln', k2.x, k2.z, 1.5], ['kiln', k3.x, k3.z, 1.2], H(null, 'ashheap', -15.5, -15.0, 1.6), H(null, 'ashheap', 5.5, -15.8, 1.2), H(null, 'ashheap', 15.0, -14.8, 1.4),
    ['woodpile', k1.x + 2.2, k1.z + 1.8], ['woodpile', k2.x - 2.2, k2.z + 1.8], ['woodpile', k3.x + 2.2, k3.z + 1.6], H(null, 'cart', 4.0, -9.6),
    ['forge', fs.x, fs.z], ['anvil', fs.x - 0.6, fs.z + 1.6], ['coal', fs.x + 1.2, fs.z + 1.4], H('hy_smith', 'ore', 8.6, 7.6),
    ['board', nb.x, nb.z], H('hy_board', 'lion', -2.7, -2.5), H('hy_board', 'lion', -0.3, -2.5),
    H('hy_market', 'awning', -12.5, -2.6, 5.0, 1.0, '#2e3e5c', '#d8cdb5'), H('hy_market', 'flag', -15.4, -2.4, 'star'), H('hy_market', 'crate', -14.6, -2.2), H('hy_market', 'crate', -14.5, -1.6, 0.5), H('hy_market', 'barrel', -10.2, -2.3), H('hy_market', 'barrel', -9.9, -1.9),
    H('hy_inn', 'flag', 14.8, -1.6, 'wine'), H('hy_inn', 'jar', 15.2, -1.3), H('hy_inn', 'jar', 15.6, -1.1), H('hy_inn', 'bench', 10.2, -1.2),
    H('hy_shrine', 'censer', -8.9, 5.6), H('hy_shrine', 'statue', -14.4, 6.6), H('hy_shrine', 'tuft', -14.6, 2.6), H('hy_shrine', 'deadtree', -14.2, 3.0),
    H('hy_apoth', 'dryrack', -12.8, 14.4), H('hy_apoth', 'cauldron', -9.3, 13.6), H('hy_apoth', 'jar', -15.2, 14.2),
    H('hy_leather', 'hides', -4.2, 13.6), H('hy_leather', 'vat', -6.3, 13.8),
    H(null, 'tree', 19.2, -6.0), H(null, 'tree', -19.2, 12.0), H(null, 'deadtree', 4.2, 12.6), H(null, 'tree', 6.0, 13.0), H(null, 'tuft', 8.6, 12.6), H(null, 'tuft', -6.4, 10.0), H(null, 'tuft', 17.6, 7.6), H(null, 'tuft', -18.2, 4.6),
    H(null, 'tuft', -5.6, 16.6), H(null, 'tuft', 4.0, 16.2), H(null, 'rock', -9.0, 16.8, 0.4), H(null, 'rock', 7.6, 16.4, 0.3), H(null, 'deadtree', -12.0, 17.2), H(null, 'tuft', 12.6, 17.0),
  ].concat(LY.lamps.filter((l) => l.id !== 'FORGE_OUT').map((l) => ['lamppost', l.world[0] + (l.id === 'L14' ? 5.3 : 0.3), l.world[1] + (l.id === 'L14' ? -0.1 : -0.3)]));   // L14 在鐵鋪門前：柱子讓到爐棚東邊（不然擋住室內）

  // ---------- 小地點（鎮外棚戶 GD-12、稅卡 GD-11）、站位、人 ----------
  const hut = PR.hut_gd12, tb = PR.taxbooth;
  A.spots = { gd12: { at: [hut.x, hut.z], stand: [hut.x + 0.3, hut.z + 2.6], prop: 'shack' }, huiyao: { at: M(2.5, 1.5), stand: M(2.5, 1.5) }, gd11: { at: [tb.x, tb.z], stand: [tb.x - 0.2, tb.z + 2.4], prop: 'toll' } };
  A.hub = M(-1, 1.5);
  if (!L44) A.spots.huiyao.stand = [cx(LY.self_check.gate_start[0]), cz(LY.self_check.gate_start[1])];   // v2 大關②：進鎮起點 gate_start (32,51)（ALIGN-v2 §14 ②-13）
  A.routes = { gd12: [A.spots.gd12.stand, [hut.x + 0.3, M(0, 1.5)[1]]], huiyao: [M(2.5, 1.5), M(2.0, 1.5)], gd11: [A.spots.gd11.stand, [tb.x - 0.2, M(0, 1.5)[1]]] };
  A.stations = {
    hy_market: [R('hy_market', -11.4, -2.3), R('hy_market', -13.6, -2.3)], hy_board: [R('hy_board', -2.4, -2.2), R('hy_board', -0.6, -2.2)], hy_inn: [R('hy_inn', 11.6, -1.3), R('hy_inn', 13.4, -1.3)], hy_shrine: [R('hy_shrine', -9.3, 5.5), R('hy_shrine', -9.3, 3.6)],
    hy_smith: [R('hy_smith', 10.4, 7.8), R('hy_smith', 12.7, 7.8)], hy_apoth: [R('hy_apoth', -9.3, 12.4), R('hy_apoth', -9.3, 10.6)], hy_leather: [R('hy_leather', -2.3, 12.4), R('hy_leather', -2.3, 10.6)],
    plaza: [M(2.4, -1.6), M(-4.4, -1.6), M(3.2, 3.2), M(-4.0, 3.2), M(2.0, -2.6)], well: [R('well', -2.7, -0.3), R('well', 0.7, -0.6)], gate: [R('paifang', -3.6, 13.5), R('paifang', 1.6, 13.5)], board: [R('notice_board', 1.6, -2.2), R('notice_board', 1.8, -1.2)], story: [M(-4.6, -0.6)],
  };
  const sh = (L, dx, dz) => L.map((c) => [c[0] + dx, c[1] + dz].concat(c.slice(2)));
  A.crowd = sh(A.crowd.filter((c) => c[4] === 'story'), -1.9, -1.2).map((c) => M(c[0], c[1]).concat(c.slice(2)))
    .concat([R('forgeshed', 15.4, 8.0).concat(['side:hatman:0', 'day|dusk', 'mule']), R('forgeshed', 16.8, 8.1).concat(['beast:mule:0', 'day|dusk', 'mule']),
      [k2.x + 1.0, k2.z + 2.1, 'squat:kiln:1', '', 'kiln', [900, 2]], [k1.x + 1.2, k1.z + 2.2, 'carry:kiln', '!night', 'kiln'], M(6.6, -9.6).concat(['pole:kiln:1', '!night', 'pole', [650, 2]]),
      [tb.x - 1.3, tb.z + 1.5, 'sitlow:soldier', '', 'toll', [2900, 2]], [tb.x + 1.2, tb.z + 1.5, 'sit:soldier:0', '!night', 'toll'], [tb.x + 1.0, tb.z + 1.7, 'lie:soldier', 'night', 'toll']]);
  A.timed = [['story', [['stool'].concat(M(-3.1, -1.15))]], ['!night', [['stool', tb.x + 1.2, tb.z + 1.45]]]];
  // 鎮外那兩處的互動物件（js/ui_local3d_hit.js）：位置跟著棚戶、稅卡
  const I = SD.INTER.huiyao, mv = (p, dx, dz) => [p[0] + dx, p[1] + dz];
  const g12 = I.gd12, dg = [hut.x + 12.1, hut.z + 5.4];   // 舊棚戶在 (−12.1, −5.4)
  SD.INTER.huiyao = Object.assign({}, I, {
    gd12: Object.assign({}, g12, { fire: mv(g12.fire, ...dg), wood: mv(g12.wood, ...dg), look: mv(g12.look, ...dg), track0: mv(g12.track0, ...dg), blds: g12.blds.map((b) => [b[0] + dg[0], b[1], b[2] + dg[1], b[3] + dg[0], b[4], b[5] + dg[1]]), spot: [g12.spot[0] + dg[0], 0, g12.spot[2] + dg[1], g12.spot[3] + dg[0], g12.spot[4], g12.spot[5] + dg[1]] }),
    gd11: Object.assign({}, I.gd11, { fire: [tb.x - 0.6, tb.z + 4.2], wood: [tb.x + 1.6, tb.z + 3.0], look: [tb.x + 1.4, tb.z + 5.0], track0: [tb.x - 2.0, tb.z + 5.0], spot: [tb.r[0] - 0.4, 0, tb.r[1] - 0.4, tb.r[2] + 0.4, 2.8, tb.r[3] + 0.4] }),
  });

  // ---------- 路人路網（js/stage3d_folk.js FOLK.huiyao；點都在街上、繞開房子與井） ----------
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

  // v2 大關②：路網搬到 66×54——節點軸映射後吸到最近的可走格心；門、停點以那棟（或道具）為錨；門與停點改接最近、直線走得通的節點
  if (!L44) {
    const F = SD.FOLK.huiyao, ok = (c, r) => LY.occupancy[r] && (LY.occupancy[r][c] === '.' || LY.occupancy[r][c] === 's');
    const snap = (q) => { const c0 = Math.floor(q[0] + OX), r0 = Math.floor(q[1] + OZ); for (let d = 0; d < 6; d++) for (let i = -d; i <= d; i++) for (let j = -d; j <= d; j++) if ((Math.abs(i) === d || Math.abs(j) === d) && ok(c0 + i, r0 + j)) return [c0 + i - OX + 0.5, r0 + j - OZ + 0.5]; return q; };
    const clear = (a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 4); for (let i = 0; i <= n; i++) { const t = i / (n || 1); if (!ok(Math.floor(a[0] + (b[0] - a[0]) * t + OX), Math.floor(a[1] + (b[1] - a[1]) * t + OZ))) return false; } return true; };
    Object.keys(F.nodes).forEach((k) => (F.nodes[k] = snap(M(F.nodes[k][0], F.nodes[k][1]))));
    Object.assign(F.nodes, { w: [-27.5, 0.5], mk: [-20.5, 0.5], l1: [-13.5, 0.5], cw: [-3.5, 0.5], ce: [2.5, 0.5], l2: [12.5, 0.5], in: [19.5, 0.5], e: [26.5, 0.5], pw: [-8.5, -0.5], bd: [-5.5, -0.5], pe: [3.5, -0.5], a1: [-0.5, 0.5] });   // 主街、廣場北緣的節點對齊街心那一列（吸格後有的偏了一列、連線穿過房子）
    const near = (p) => { const ks = Object.keys(F.nodes).sort((a, b) => Math.hypot(F.nodes[a][0] - p[0], F.nodes[a][1] - p[1]) - Math.hypot(F.nodes[b][0] - p[0], F.nodes[b][1] - p[1])); return ks.find((k) => clear(p, F.nodes[k])) || ks[0]; };
    Object.keys(F.doors).forEach((id) => { const d = F.doors[id]; d.at = snap(id === 'out' ? M(d.at[0], d.at[1]) : R(id, d.at[0], d.at[1])); d.node = id === 'out' ? d.node : near(d.at); });
    const SA = { stall: 'hy_market', board: 'notice_board', well_a: 'well', well_b: 'well', shrine: 'hy_shrine', rack: 'forgeshed', hides: 'hy_leather' };
    Object.keys(F.stops).forEach((k) => { const st = F.stops[k], a = st.door || SA[k]; st.at = snap(a ? R(a, st.at[0], st.at[1]) : M(st.at[0], st.at[1])); if (st.face && ['stall', 'well_a', 'well_b', 'shrine', 'hides'].includes(k)) st.face = R(SA[k], st.face[0], st.face[1]); st.node = st.door ? F.doors[st.door].node : near(st.at); });
    F.kid = Object.assign({}, F.kid, { at: snap(M(F.kid.at[0], F.kid.at[1])) });
    Object.keys(F.patrol.stops).forEach((k) => (F.patrol.stops[k] = snap(M(F.patrol.stops[k][0], F.patrol.stops[k][1]))));
    F.face = Object.assign({}, F.face, { well: R('well', -1, 0) });
    Object.keys(A.stations).forEach((k) => (A.stations[k] = A.stations[k].map((q) => (ok(Math.floor(q[0] + OX), Math.floor(q[1] + OZ)) ? q : snap(q)))));   // 站位落在不可走格的：吸到最近的可走格
  }
})();
