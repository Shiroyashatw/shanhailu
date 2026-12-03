/* 《山海錄》第 1 段 B2（只有 ?art=3e、44×36 佈局才生效；&lay=b1 不生效）：石記鐵鋪 GD-05 室內——直接點貨買／偷與屋主視線。
 * 規則原文：docs/design/forge-interior-NOTES-438-480.md（NOTES.md 第 438–480 行）。擺設：data/stage1/gd05-smith-interior.json、家具零件 furniture-parts.json、貨品尺寸 goods-sizes.json（TA v2.1 d384f9c，來源見 data/stage1/SOURCE.md）；貨品大圖彈窗規則 docs/design/goods-popup-D.md。
 * 佔位設定（可換）：data/stage1/forge-config.json——偷的成功率與罰則、300 ms 起疑、「差 N 文」等字、音效事件名 buy_ok／steal_ok／steal_seen、目擊者、視線參數。
 * ・室內：家具照 JSON 用 box 組（同材質併成一個 mesh）；貨品一批（InstancedMesh，圖集用遊戲的物品圖示）；掌櫃、學徒畫在人的那一批裡。
 * ・點擊：DOM 點擊框疊在畫面上，層次就是優先序——人（48×72 的可點框）→ 貨品（32×32）→ 架子／櫃檯 → 腳下格。主角自己的框在屋裡不接點擊（TA Q-U7）。
 *   左鍵＝買（不在旁邊先走到最近的可站格再買；Esc 取消）；右鍵＝買／偷／檢視選單；不開 2D 面板（買走遊戲原本的 buy()，只是不打開面板）。
 * ・視線：占格表上從目擊者格心連到你的格心，兩條 ±0.001 平行線（TA N10）；家具高 ≥1.2 全擋、0.6–1.2 半擋 ×0.6；牆全擋，東窗、半開門縫半擋。
 *   被看見：目擊者頭上「！」、畫面邊緣紅暈、HUD 眼睛轉紅並寫名字、日誌寫誰從哪裡看到。
 * ・掀頂 (c) 照 B1（0.25 s、南東牆削到 0.54、屋頂 0）；(b) 擋住主角的別棟淡到 0.32、最多同時 2 棟；透明度 <0.5 的棟點擊穿透（DOM 框不接點擊）。
 * 犯罪公式照 v0.1.2：不算 D、L、X、AL，不接全鎮犯罪與六條件（第 2 段）。 */
'use strict';

(function () {
  const L3 = window.SHL_LOCAL3D, X = L3 && L3._x, SD = window.SHL_STAGE3D_DATA, S3 = window.SHL_STAGE3D;
  if (!X || !X.E3 || !SD || !SD.AREA.huiyao.lay44 || !window.SHL_E3_JSON) return;
  const IN = window.SHL_E3_JSON(SD.AREA.huiyao.lay80 ? 'data/stage1/interior-smith-v2.2.json' : 'data/stage1/gd05-smith-interior.json')   // layout80：80×96 用鐵鋪室內 v2.2（12×10，全域格已是 80×96）
  , CFG = window.SHL_E3_JSON('data/stage1/forge-config.json'); if (!IN || !CFG) return;
  // B2b：TA v2.1（d384f9c）的參數（材質槽）、零件幾何、貨品尺寸表
  const PRM = window.SHL_E3_JSON('data/stage1/stage1-params.json'), PARTS = window.SHL_E3_JSON('data/stage1/furniture-parts.json'), GSZ = window.SHL_E3_JSON('data/stage1/goods-sizes.json'); if (!PRM || !PARTS || !GSZ) return;
  const A = SD.AREA.huiyao, G = () => window.SHL, K = () => window.SHL && window.SHL._k, D = () => window.SHL_DATA;
  const V66 = !!SD.AREA.huiyao.lay66;   // v2 大關②：66×54 才走新規則（Q10／Q11／G2、八向尋路）；&lay=44＝舊版面回歸模式照 B2
  const BID = IN.building, FL0 = 0.46, px = (v) => Math.round(v) + 'px', clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const fmt = (t, o) => String(t).replace(/\{(\w+)\}/g, (m, k) => (o[k] === undefined ? m : o[k]));
  let FL = FL0;
  const [OX, OZ] = SD.AREA.huiyao.gO || [22, 18];   // v2 大關②：格原點、室內範圍都從 JSON 讀
  const ccx = (c) => c - OX + 0.5, ccz = (r) => r - OZ + 0.5, key = (c, r) => c + ',' + r;
  const cellAt = (x, z) => [Math.floor(x + OX), Math.floor(z + OZ)];
  const GW = IN.grid[0].length, GH = IN.grid.length, RC0 = IN.door.cell_grid[0] - IN.door.cell_local[0], RR0 = IN.door.cell_grid[1] - IN.door.cell_local[1];
  const ROOM = { c0: RC0, r0: RR0, c1: RC0 + GW - 1, r1: RR0 + GH - 1 }, inRoom = (c, r) => c >= ROOM.c0 && c <= ROOM.c1 && r >= ROOM.r0 && r <= ROOM.r1;
  const FURN = {}; IN.furniture.forEach((f) => f.cells_grid.forEach((q) => (FURN[key(q[0], q[1])] = f)));
  const STAND = new Set(IN.walk.cells.map(([i, j]) => key(ROOM.c0 + i, ROOM.r0 + j)));
  const DOOR = IN.door.cell_grid, WIN = IN.window.cell_grid, WOUT = IN.window.outside_grid;
  // layout80b（鐵鋪 v2.2，數值設計師 13:40 C-1…C-6）：只在室內 v2.2 生效，v2／v1 室內照舊
  const V22 = !!IN.sight_v22;
  const APP_FACE_P = [['W', 0.65], ['S', 0.25], ['E', 0.07], ['N', 0.03]];   // C-1 學徒朝向加權（暫定，mumi 可推翻）：營業時段、學徒在 (3,1) 時
  const APP_SEG_MIN = 4;   // C-1：每 4 遊戲分抽一次朝向（3–6 分範圍內取 4；wrnd 鍵 'smith_app_face'＋日＋段）
  const AL = { keeper: 1.2, apprentice: 1.0 };   // C-1 目擊倍率（掌櫃 1.2、學徒 1.0）；遊戲內擲骰仍照 v0.1.2 只看 F，AL 只給 crime-formula 量測鉤子
  const NONEQ = { '鐵鏟': 'shovel' };   // C-3：非裝備貨位對到哪一種店貨（鐵鏟＝js/grave_data.js 的 shovel，hy_smith 庫存 3）
  // gdtown（數值 2026-12-03 16:23）：可偷站位照 JSON goods[].pick_cells；layout80b 的 C-6 嚴格站位作廢（C1 又能從 (11,7) 偷）
  // layout80c：室內 v2.2.1 的 N1／N2 pick_cells 改成架前可走格（製作人／數值 17:3x），8 個貨位全部直接讀 JSON
  const pickOf = (g) => g.pick_cells_grid;
  const sfx = [];   // 測試看：送出的音效事件
  const emitSfx = (id, vol) => { sfx.push({ id, vol, t: performance.now() }); try { window.dispatchEvent(new CustomEvent('shl:sfx', { detail: { id, vol } })); } catch (e) { /* 沒有 CustomEvent 也不影響 */ } };

  // ================== 視線（占格與視線） ==================
  const FACE = { W: [-1, 0], E: [1, 0], N: [0, -1], S: [0, 1] };
  // 照 TA 的 tools/stage1/tools/make_interior.py（sight、los_cells）逐行移植：TA 的 sight_tests 是驗收表，算法要一樣才會 F 誤差 0。
  // 局部座標 i＝c−31、j＝r−21；從格心連到格心，每 0.01 取一點、兩條 ±0.001 平行線走過的格取聯集（扣掉兩端）；
  // 室外的人：窗外看連線穿東牆 x＝5 那一點落在第 3 列＝東窗（半擋）、否則牆；門外看穿南牆 z＝4 那一點在門的 [2, 3] 之間（關＝擋、半開＝縫 ±0.25 半擋否則門片擋）
  function losCells(a, b) {
    const out = new Set(), L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.floor(L / 0.01) + 1, nx = L ? -(b[1] - a[1]) / L : 0, nz = L ? (b[0] - a[0]) / L : 0;
    [-0.001, 0.001].forEach((off) => { for (let k = 1; k < n; k++) { const t = k / n; out.add(key(Math.floor(a[0] + (b[0] - a[0]) * t + nx * off), Math.floor(a[1] + (b[1] - a[1]) * t + nz * off))); } });
    return out;
  }
  // 目擊者 w（{cell 全域格, face, out: 'window'|'door'|undefined}）看不看得到全域格 t：{ r: '看得到'|'半擋'|'全擋'|'視錐外', F, by }
  function sight(w, t, door) {
    const S = CFG.sight, eye = [w.cell[0] - ROOM.c0, w.cell[1] - ROOM.r0], tg = [t[0] - ROOM.c0, t[1] - ROOM.r0];
    const ex = eye[0] + 0.5, ez = eye[1] + 0.5, tx = tg[0] + 0.5, tz = tg[1] + 0.5, vx = tx - ex, vz = tz - ez, d = Math.hypot(vx, vz), f = FACE[w.face];
    const ang = d ? Math.acos(Math.max(-1, Math.min(1, (vx * f[0] + vz * f[1]) / d))) * 180 / Math.PI : 0;
    if (ang > S.cone_deg || Math.max(Math.abs(vx), Math.abs(vz)) > (w.radius || S.radius_cells)) return { r: '視錐外', F: 0, by: [] };   // 半徑：Chebyshev 6 格（假設；TA 表沒算半徑）
    const Fc = ang <= S.core_deg ? S.core_f : S.outer_f, halves = new Set(), full = new Set(), cells = losCells([ex, ez], [tx, tz]);
    cells.delete(key(eye[0], eye[1])); cells.delete(key(tg[0], tg[1]));
    cells.forEach((k) => { const q = k.split(',').map(Number), fu = FURN[key(q[0] + ROOM.c0, q[1] + ROOM.r0)]; if (!fu) return; if (fu.height >= 1.2) full.add(fu.id); else if (fu.height > 0.6) halves.add(fu.id); });
    if (w.out === 'window' && vx !== 0) { const zc = ez + vz * ((GW - ex) / vx); if (Math.floor(zc) === IN.window.cell_local[1]) halves.add('東窗'); else full.add('東牆'); }
    if (w.out === 'door') {
      const xc = ex + vx * (vz ? (GH - ez) / vz : 1e9), [dx0, dx1] = IN.door.span_x;
      if (!(xc >= dx0 && xc <= dx1)) full.add('南牆'); else if (door === 'closed') full.add('門（關）');
      else if (door === 'half') { if (Math.abs(xc - (dx0 + dx1) / 2) <= S.slit_w / 2) halves.add('門縫（半開）'); else full.add('門片（半開，縫外）'); }
    }
    if (full.size) return { r: '全擋', F: 0, by: [...full].sort() };
    const F = Math.round(Fc * Math.pow(S.half_mul, Math.min(halves.size, S.max_half)) * 1000) / 1000;
    return { r: halves.size ? '半擋' : '看得到', F, by: [...halves].sort() };
  }
  // 現在有哪些目擊者（掌櫃、學徒一直在；窗外、門外的路人照時辰——佔位）
  // v2 大關②：室內 v2 的目擊者位置從室內 JSON 推（掌櫃、學徒照 npcs；接客格＝櫃檯西側；窗外＝window.outside_grid；門外＝門外兩格）。v1 照 forge-config.json
  const WIT = IN.npcs.length && IN.version >= '2' ? (() => {
    const npc = (id) => IN.npcs.find((q) => q.id === id), kp = npc('np_shigan'), ap = npc('np_apprentice'), cc = IN.furniture.find((f) => f.id === 'C'), F = IN.door.front_out_grid;
    return Object.assign({}, CFG.witness, { keeper: Object.assign({}, CFG.witness.keeper, { cell: kp.cell_grid, face: kp.facing_default, face_alt: kp.facing_alt, alt_cells: cc.cells_grid.map((q) => [q[0] - 1, q[1]]) }),
      apprentice: Object.assign({}, CFG.witness.apprentice, { cell: ap.cell_grid, face: ap.facing_default }), window: Object.assign({}, CFG.witness.window, { cell: IN.window.outside_grid }), door: Object.assign({}, CFG.witness.door, { cell: [F[0], F[1] + 1] }) });
  })() : CFG.witness;
  // C-1：學徒朝向。營業時段每 APP_SEG_MIN 遊戲分用世界骰抽一次（同一時刻結果固定、不吃 S.rng）；打烊照 JSON facing_default
  const gameT = () => (X.v2 && X.v2.clock ? X.v2.clock.now() : G().state.t);
  function appFace(t) {
    const tt = t === undefined ? gameT() : t, ap = WIT.apprentice, k = K();
    if (!V22 || !k || !G().isOpen || !G().isOpen(BID, tt)) return ap.face;
    const m = ((tt % 1440) + 1440) % 1440, u = k.wrnd('smith_app_face', Math.floor(tt / 1440), Math.floor(m / APP_SEG_MIN));
    let a = 0; for (const [f, p] of APP_FACE_P) { a += p; if (u < a) return f; }
    return APP_FACE_P[APP_FACE_P.length - 1][0];
  }
  function witnesses(W, at) {
    const C = WIT, ph = (W && W.phase) || 'day', out = [], np = D() && D().NPCS.np_shigan;
    const kp = Object.assign({ id: 'keeper', name: (np && np.name) || C.keeper.label }, C.keeper);
    if (at && C.keeper.alt_cells.some((q) => q[0] === at[0] && q[1] === at[1])) kp.face = C.keeper.face_alt;   // 接客時面南（佔位：你站在櫃前兩格）
    out.push(kp, Object.assign({ id: 'apprentice', name: C.apprentice.label }, C.apprentice, V22 ? { face: appFace() } : {}));
    if (V22) { kp.al = AL.keeper; out[1].al = AL.apprentice; }
    ['window', 'door'].forEach((k) => { if (C[k].phases.includes(ph)) out.push(Object.assign({ id: k, name: C[k].label, out: k }, C[k])); });
    return out;
  }
  function seenBy(W, at, door) {
    return witnesses(W, at).map((w) => Object.assign({ w }, sight(w, at, door || 'open'))).filter((s) => s.F > 0);
  }

  // ================== 室內（照 JSON，用 box 組） ==================
  const ITX = {};
  function iconCanvas(id) {
    if (ITX[id]) return ITX[id];
    const I = window.SHL_ICONS && window.SHL_ICONS.raw(id), c = SD.art.cnv(16, 16), g = c.getContext('2d');
    if (I) I.rows.forEach((row, y) => { for (let x = 0; x < row.length; x++) { const ch = row[x]; if (ch === '.' || !I.palette[ch]) continue; g.fillStyle = I.palette[ch]; g.fillRect(x, y, 1, 1); } });
    return (ITX[id] = c);
  }
  // ---- B2b 材質槽：每槽一張 32×32 程式佔位（色票＋雜訊＋Bayer 4×4；NearestFilter、Repeat），之後換 AD 貼圖 ----
  const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const SLOTC = {};
  function slotCanvas(name) {
    if (SLOTC[name]) return SLOTC[name];
    const sl = (IN.material_slots_new || {})[name] || (IN.material_slots_changed || {})[name] || PRM.material_slots[name], cols = (sl && sl.colors) || ['#6a5e50'], c = SD.art.cnv(32, 32), g = c.getContext('2d');   // v2.2：新槽與 AD 12-03 改色先讀室內檔
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
      const n = Math.abs(Math.sin((x + 1) * 12.9898 + (y + 1) * 78.233 + name.length * 3.1) * 43758.5453) % 1;
      g.fillStyle = cols[Math.min(cols.length - 1, Math.floor((n * 0.7 + BAY[(y & 3) * 4 + (x & 3)] / 16 * 0.3) * cols.length))]; g.fillRect(x, y, 1, 1);
    }
    return (SLOTC[name] = c);
  }
  const EMIT = { fire: 1, fire_core: 1 };
  // 小件 atlas：每格 36 px＝32＋四邊各 2 px（照貼圖重複複製），UV 不 repeat；自發光另一張
  function atlas(names) {
    const n = names.length, cols = Math.min(n, 4), rows = Math.ceil(n / cols), c = SD.art.cnv(cols * 36, rows * 36), g = c.getContext('2d'), at = {};
    names.forEach((nm, i) => {
      const x = (i % cols) * 36, y = Math.floor(i / cols) * 36, t = slotCanvas(nm);
      g.save(); g.beginPath(); g.rect(x, y, 36, 36); g.clip(); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) g.drawImage(t, x + 2 + a * 32, y + 2 + b * 32); g.restore();
      at[nm] = [x + 2, y + 2];
    });
    return { c, at, w: c.width, h: c.height };
  }
  // 零件（furniture-parts.json）→ 一組三角形，UV 落在 atlas 那一格（世界對齊 PPU 16，超過 2 單位的面拉伸——佔位）
  const FACES = { e: [[1, 0, 0], [0, 0, -1], [0, 1, 0]], w: [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], top: [[0, 1, 0], [1, 0, 0], [0, 0, -1]], bottom: [[0, -1, 0], [1, 0, 0], [0, 0, 1]], s: [[0, 0, 1], [1, 0, 0], [0, 1, 0]], n: [[0, 0, -1], [-1, 0, 0], [0, 1, 0]] };
  function partTris(pieces, AT, put) {   // put(mat, pos[], nrm[], uv[])；FACES 每面 [N, U, V]，U×V＝N（從外面看逆時針）
    const uvOf = (mat, u, v, du, dv) => { const A0 = AT.at[mat] || [2, 2]; return [(A0[0] + u * Math.min(32, du * 16)) / AT.w, 1 - (A0[1] + (1 - v) * Math.min(32, dv * 16)) / AT.h]; };
    pieces.forEach((q) => {
      if (q.type === 'box') {
        const [cx, cy, cz] = q.center, [sx, sy, sz] = q.size, hs = [sx / 2, sy / 2, sz / 2], dim = [sx, sy, sz];
        Object.keys(FACES).forEach((f) => {
          if ((q.skip || []).includes(f)) return;
          const [N, U, V] = FACES[f], ax = (vec) => vec.findIndex((x) => x !== 0), du = dim[ax(U)], dv = dim[ax(V)];
          const P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [0, 1, 2].map((k) => [cx, cy, cz][k] + N[k] * hs[k] + U[k] * a * hs[k] + V[k] * b * hs[k]));
          const T0 = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([a, b]) => uvOf(q.mat, a, b, du, dv));
          [0, 1, 2, 0, 2, 3].forEach((i) => put(q.mat, P[i], N, T0[i]));
        });
      } else if (q.type === 'mesh') {
        q.faces.forEach((f) => {
          const P = f.map((i) => q.verts[i]), e1 = [0, 1, 2].map((k) => P[1][k] - P[0][k]), e2 = [0, 1, 2].map((k) => P[2][k] - P[0][k]);
          let N = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]; const l = Math.hypot(...N) || 1; N = N.map((x) => x / l);
          const tri = f.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2];
          tri.forEach((i) => put(q.mat, P[i], N, uvOf(q.mat, ((P[i][0] + P[i][2]) % 2 + 2) % 2 / 2, (P[i][1] % 2) / 2, 2, 2)));
        });
      }
    });
  }
  // 一批零件 → 每種材質（atlas／自發光）一個 mesh
  function partMeshes(list, mats) {   // list: [{ pieces, m4 }]；mats: { atlas, emit, AT, AE }
    const T = X.T(), buf = { atlas: { p: [], n: [], uv: [] }, emit: { p: [], n: [], uv: [] } }, v = new T.Vector3(), nv = new T.Vector3();
    list.forEach(({ pieces, m4 }) => {
      const n3 = new T.Matrix3().getNormalMatrix(m4);
      partTris(pieces.filter((q) => !EMIT[q.mat]), mats.AT, (mat, P, N, uv) => { v.fromArray(P).applyMatrix4(m4); nv.fromArray(N).applyMatrix3(n3).normalize(); buf.atlas.p.push(v.x, v.y, v.z); buf.atlas.n.push(nv.x, nv.y, nv.z); buf.atlas.uv.push(uv[0], uv[1]); });
      partTris(pieces.filter((q) => EMIT[q.mat]), mats.AE, (mat, P, N, uv) => { v.fromArray(P).applyMatrix4(m4); nv.fromArray(N).applyMatrix3(n3).normalize(); buf.emit.p.push(v.x, v.y, v.z); buf.emit.n.push(nv.x, nv.y, nv.z); buf.emit.uv.push(uv[0], uv[1]); });
    });
    return ['atlas', 'emit'].filter((k) => buf[k].p.length).map((k) => {
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(buf[k].p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(buf[k].n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(buf[k].uv, 2));
      const m = X.mesh(g, mats[k], false, false); m.userData.part = k; return m;
    });
  }
  // v2.2：新零件（parts_new）照室內檔；bucket_v1 原是 cylinder、partTris 不畫（實機確認沒畫出來）→ 照 parts_fix_suggested 換成同尺寸 mesh
  const FIX = IN.parts_fix_suggested || {}, PT = Object.assign({}, PARTS.parts, IN.parts_new || {}, FIX.bucket_v1 ? { bucket_v1: Object.assign({}, PARTS.parts.bucket_v1, { pieces: FIX.bucket_v1.pieces }) } : {});
  const PART_SLOTS = [...new Set(Object.values(PT).concat(Object.values(PARTS.extra)).flatMap((p) => p.pieces.map((q) => q.mat)))];
  const ATN = PART_SLOTS.filter((n) => !EMIT[n]), ATE = PART_SLOTS.filter((n) => EMIT[n]);
  let AT0 = null, AE0 = null;
  const atlases = () => { if (!AT0) { AT0 = atlas(ATN); AE0 = atlas(ATE); } return { AT: AT0, AE: AE0 }; };

  // 架上小圖：遊戲的物品圖示縮進 AD 定的原圖尺寸（佔位；保持比例、置中）；大圖 48×24 同一張圖示放大（佔位，正式圖未到）
  // layout80b (3) A6：鐵鏟貨位用 AD 定稿 smith_a6_shovel.png（12×6，N1-a、N1-b、N2-a 共用；取代 layout80 的鐵鎚佔位）
  const A6 = { k: '鐵鏟', src: 'data/stage1/textures/smith_a6_shovel.png', px: [12, 6] };
  const KINDS = Object.keys(GSZ.items).concat(V22 ? [A6.k] : []), SRC = (k) => (k === A6.k ? A6.px : GSZ.items[GSZ.items[k] ? k : '鐵鎚'].src),
  CW = 20, CH = 12;
  function spriteCanvas(k, w, h) {
    const c = SD.art.cnv(w, h), g = c.getContext('2d'), ic = iconCanvas(D().BASES[CFG.goods_kind[k]].ic), sc = Math.min(w / 16, h / 16), dw = Math.max(1, Math.round(16 * sc)), dh = Math.max(1, Math.round(16 * sc));
    g.imageSmoothingEnabled = false; g.drawImage(ic, Math.round((w - dw) / 2), Math.round((h - dh) / 2), dw, dh); return c;
  }
  const icOf = (item) => (NONEQ[item] ? D().ITEMS[NONEQ[item]].ic : D().BASES[CFG.goods_kind[item]].ic);
  const BIGC = {};
  function bigCanvas(k) {
    if (BIGC[k]) return BIGC[k];
    const c = SD.art.cnv(48, 24), g = c.getContext('2d'); g.fillStyle = '#2a2219'; g.fillRect(0, 0, 48, 24); g.strokeStyle = '#5a4a36'; g.strokeRect(0.5, 0.5, 47, 23);
    g.imageSmoothingEnabled = false; g.drawImage(iconCanvas(icOf(k)), 16, 4, 16, 16); return (BIGC[k] = c);
  }

  // ================== layout80b (3)：鐵鋪 2D 裝飾（AD 定稿 smith-interior-2d/final；JSON decor_2d＋wall_quad_rule）==================
  // 全部貼片併成一張 atlas、一個 mesh（alphaTest 0.5、NearestFilter、不描邊、depthWrite 開、壓在家具後面）；不可點、不可買、不可偷（沒有 DOM 點擊框）。
  // 1:1（wall_quad_rule）：貼牆 quad 長＝W px÷WALL_PX_LEN、高＝H px÷WALL_PX_H；面向鏡頭的立片（A4、A7）寬＝W÷PX_U（不再乘 cos45°）、高同 H÷WALL_PX_H——與貨品立牌 size_units 同一套
  const PX_U = 15.057, WALL_PX_H = PX_U * 0.866, WALL_PX_LEN = PX_U * 0.707;
  const DEC_DIR = 'data/stage1/textures/';
  const A1_ALT = ['smith_a1_tools_1', 'smith_a1_tools_2'];   // A1 兩款輪替（假設）：曆日偶數掛 _1、奇數掛 _2，同時只掛一款
  const A7_GAP = 0.85;   // A7 半成品：每台 3 件沿螢幕水平方向排開，中心距 0.85 單位（寬 0.66–0.80，不重疊）
  const DEC = {
    // id: [檔名, 畫布 px, atlas 位置]
    smith_a1_tools_1: [[44, 13], [0, 0]], smith_a1_tools_2: [[44, 13], [45, 0]], smith_a2_rack: [[39, 16], [0, 17]], smith_a5_plaque: [[30, 13], [40, 17]],
    smith_a4_ledger_abacus: [[9, 6], [71, 17]], smith_a7_t1_bar_bundle: [[10, 6], [90, 0]], smith_a7_t1_blade_blank: [[12, 5], [101, 0]], smith_a7_t1_sword_blank: [[12, 4], [114, 0]],
    smith_a7_t2_bar_bundle: [[10, 6], [90, 7]], smith_a7_t2_blade_blank: [[12, 5], [101, 7]], smith_a7_t2_sword_blank: [[12, 4], [114, 7]],
  };
  const DEC_AT = [128, 34];
  const a1Of = (t) => A1_ALT[Math.floor(t / 1440) % 2];
  function decorQuads(W) {
    const o = IN.coords.world_origin, wl = IN.coords.wall_thickness, byId = (id) => IN.decor_2d.find((q) => q.id === id), f = (id) => IN.furniture.find((q) => q.id === id), yw = W.A.cam.yaw || 0, c = Math.cos(yw), sn = Math.sin(yw), out = [];
    const wallN = (img, x0, y0) => { const [pw, ph] = DEC[img][0], L = pw / WALL_PX_LEN, H = ph / WALL_PX_H, z = o[2] + wl + 0.01; out.push({ id: 'A1', img, P: [[o[0] + x0, FL + y0, z], [o[0] + x0 + L, FL + y0, z], [o[0] + x0 + L, FL + y0 + H, z], [o[0] + x0, FL + y0 + H, z]], N: [0, 0, 1], L, H }); };
    const wallW = (id, img, z1, y0) => { const [pw, ph] = DEC[img][0], L = pw / WALL_PX_LEN, H = ph / WALL_PX_H, x = o[0] + wl + 0.01; out.push({ id, img, P: [[x, FL + y0, o[2] + z1], [x, FL + y0, o[2] + z1 - L], [x, FL + y0 + H, o[2] + z1 - L], [x, FL + y0 + H, o[2] + z1]], N: [1, 0, 0], L, H }); };   // 從屋裡看西牆：左＝南（z 大）
    const stand = (id, img, cx, cz, y0) => { const [pw, ph] = DEC[img][0], w = pw / PX_U, h = ph / WALL_PX_H, dx = w / 2 * c, dz = -w / 2 * sn; out.push({ id, img, P: [[o[0] + cx - dx, FL + y0, o[2] + cz - dz], [o[0] + cx + dx, FL + y0, o[2] + cz + dz], [o[0] + cx + dx, FL + y0 + h, o[2] + cz + dz], [o[0] + cx - dx, FL + y0 + h, o[2] + cz - dz]], N: [sn, 0, c], L: w, H: h, at: [cx, cz] }); };
    const a1 = byId('A1'), a2 = byId('A2'), a5 = byId('A5');
    wallN(a1Of(gameT()), a1.x_range_local[0], a1.y_range[0]);
    wallW('A2', 'smith_a2_rack', a2.z_range_local[1], a2.y_range[0]);
    wallW('A5', 'smith_a5_plaque', a5.z_range_local[1], a5.y_range[0]);
    const C = f('C'); stand('A4', 'smith_a4_ledger_abacus', (C.box_local.x0 + C.box_local.x1) / 2, 6.4, C.height + 0.005);   // 櫃檯 (11,6) 那一格（C1 鐵鎚在 (11,5) z 5.4，不重疊）
    [['T1', 't1'], ['T2', 't2']].forEach(([fid, t]) => { const T0 = f(fid), b = T0.box_local, cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2;
      ['bar_bundle', 'blade_blank', 'sword_blank'].forEach((nm, i) => { const k = (i - 1) * A7_GAP; stand('A7-' + fid + '-' + nm, 'smith_a7_' + t + '_' + nm, cx + k * c, cz - k * sn, T0.height + 0.005); }); });
    return out;
  }
  function decorUV(img) { const [[pw, ph], [ax, ay]] = DEC[img], [AW, AH] = DEC_AT; return [[ax / AW, 1 - (ay + ph) / AH], [(ax + pw) / AW, 1 - (ay + ph) / AH], [(ax + pw) / AW, 1 - ay / AH], [ax / AW, 1 - ay / AH]]; }
  function decor(W, G0, mk) {
    const T = X.T(), Q = decorQuads(W), p = [], n = [], uv = [];
    Q.forEach((q) => { const U = decorUV(q.img); [0, 1, 2, 0, 2, 3].forEach((i) => { p.push(...q.P[i]); n.push(...q.N); uv.push(...U[i]); }); });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    const c = SD.art.cnv(DEC_AT[0], DEC_AT[1]), cg = c.getContext('2d'), tex = X.tx(c), SN = X.sun;
    // v1.11：不再走 mk()／lit()（Lambert＋AO＋bounce＋mist＋dither），改成跟人物同一套的不打光著色器：色＝貼圖×(B×uTintC)；B 每片一個常數（頂點屬性 aB）；uTintC 與人物共用同一個 uniform
    if (!SN.TINTC.value) SN.TINTC.value = new T.Color(1, 1, 1);
    const aB = new T.Float32BufferAttribute(new Float32Array(Q.length * 6).fill(1), 1); g.setAttribute('aB', aB);
    const mat = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { map: { value: tex }, uTintC: SN.TINTC },
      vertexShader: 'attribute float aB; varying vec2 vUv; varying float vB; void main(){ vUv = uv; vB = aB; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
      fragmentShader: 'uniform sampler2D map; uniform vec3 uTintC; varying vec2 vUv; varying float vB; void main(){ vec4 c = texture2D( map, vUv ); if ( c.a < 0.5 ) discard; gl_FragColor = vec4( c.rgb * ( vB * uTintC ), 1.0 ); }' });
    Object.keys(DEC).forEach((img) => { const im = new Image(); im.onload = () => { SH.decN = (SH.decN || 0) + 1; cg.drawImage(im, DEC[img][1][0], DEC[img][1][1]); tex.needsUpdate = true; X.touch(); }; im.src = DEC_DIR + img + '.png'; });
    const m = X.mesh(g, mat, false, false); m.userData.decor = 1; G0.add(m); SH.decor = { m, Q, a1: Q[0].img, aB, key: '' };
  }
  // v1.11：每片的 B。取點＝貼片中心貼地點往屋內推 0.3 格（A4／A7 取立片所在格）；階段、sunTint、figGain、營業狀態一變才重算（11 片，不逐幀算）
  // A5 牌匣：營業中固定 B＝DECOR_UNLIT.A5_open_B（黃昏西牆 lit 三級＝0，公式只有 0.65，字對牌底 2.2:1）；打烊走公式
  const DU = (PRM.figure_light_v2 && PRM.figure_light_v2.decor_unlit) || { A5_open_B: 1.0 };
  function decorFx(W) {
    const d = SH.decor; if (!d || !d.m.parent || !X.sun) return;
    const open = window.SHL.isOpen('hy_smith', window.SHL.state.t), key = [open, W.phase, W.sunTint, W.sunDark, W.figGain].join('|'); if (key === d.key) return; d.key = key;
    d.Q.forEach((q, i) => { let cx = 0, cz = 0; q.P.forEach((p) => { cx += p[0] / 4; cz += p[2] / 4; }); cx += q.N[0] * 0.3; cz += q.N[2] * 0.3; if (q.at) { cx = IN.coords.world_origin[0] + q.at[0]; cz = IN.coords.world_origin[2] + q.at[1]; }
      const B = q.id === 'A5' && open ? DU.A5_open_B : X.sun.decorB(W, cx, cz); for (let k = 0; k < 6; k++) d.aB.setX(i * 6 + k, B); });
    d.aB.needsUpdate = true; X.touch();
  }
  // A1 輪替：換日時只改那一片的 UV
  function decorDay() { const d = SH.decor; if (!d || !d.m.parent) return; const img = a1Of(gameT()); if (img === d.a1) return; d.a1 = img; const U = decorUV(img), a = d.m.geometry.attributes.uv; [0, 1, 2, 0, 2, 3].forEach((i, k) => a.setXY(k, U[i][0], U[i][1])); a.needsUpdate = true; d.Q[0].img = img; X.touch(); }

  function interior(W, S) {
    FL = S.fl || FL0;
    const T = X.T(), G0 = new T.Group(), o = IN.coords.world_origin, wl = IN.coords.wall_thickness, B0 = S.B0, hk = W.htK || 1, wallTop = B0.h * hk;
    const inU = { value: new T.Vector4(o[0] + IN.lights[0].pos_local[0], FL + IN.lights[0].pos_local[1], o[2] + IN.lights[0].pos_local[2], 0) };
    const noCut = { value: 0 }, RL = X.sun && X.sun.roomLit(W), mk = (q) => { const m = X.phong(q); m.userData.uIn = inU; m.userData.uCutOn = noCut; if (RL) Object.assign(m.userData, RL); return m; };   // RL：v2 前置 2（E6）室內 lit 三級表   // 室內零件不吃「主角被擋」的淡出圈（不然地板會被挖掉）
    const rt = (c) => { const t = X.tx(c); t.wrapS = t.wrapT = T.RepeatWrapping; return t; };
    // 地板 floor_smith、牆：北內牆 wall_smith_N（AD 貼圖 S1-WALL-E-03_proc_32x32_N.png；載入前先用色票佔位）、西內牆 wall_smith（TA wall_materials）
    const WM = IN.wall_materials, nTex = rt(slotCanvas(WM.N_inner));
    const nImg = new Image(); nImg.onload = () => { nTex.image = nImg; nTex.needsUpdate = true; X.touch(); }; nImg.src = 'data/stage1/textures/S1-WALL-E-03_proc_32x32_N.png';
    const plank = mk({ map: rt(slotCanvas('floor_smith')) }), wallN = mk({ map: nTex }), wallW = mk({ map: rt(slotCanvas(WM.W_inner)) });
    const x0 = o[0] + wl, x1 = o[0] + GW - wl, z0 = o[2] + wl, z1 = o[2] + GH;
    const plane = (w, h, mat) => { const g = new T.PlaneGeometry(w, h), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 2, uv.getY(i) * h / 2); return X.mesh(g, mat, false, true); };   // 世界對齊：一張 32×32＝2 單位
    const fl = plane(x1 - x0, z1 - z0, plank); fl.rotation.x = -Math.PI / 2; fl.position.set((x0 + x1) / 2, FL + 0.004, (z0 + z1) / 2); G0.add(fl);
    const wn = plane(x1 - x0, wallTop - FL, wallN); wn.position.set((x0 + x1) / 2, FL + (wallTop - FL) / 2, z0); G0.add(wn);
    const ww = plane(z1 - z0, wallTop - FL, wallW); ww.rotation.y = Math.PI / 2; ww.position.set(x0, FL + (wallTop - FL) / 2, (z0 + z1) / 2); G0.add(ww);
    // 家具：照 furniture-parts.json 的零件拼（box／mesh＋材質槽＋省略的面），小件共用一張 atlas、爐火另一張自發光
    const { AT, AE } = atlases(), mats = { AT, AE, atlas: mk({ map: X.tx(AT.c) }), emit: mk({ color: 0x000000, emissive: new T.Color(0xffffff), emissiveMap: X.tx(AE.c), map: X.tx(AE.c), emissiveIntensity: 1 }) };
    const FR = IN.roof_lift.front_row_fade, frontIds = FR.objects.map((q) => q.id);
    const listOf = (keep) => IN.furniture.filter((f) => keep(frontIds.includes(f.id))).map((f) => { const b = f.box_local, m4 = new T.Matrix4().makeRotationY(f.rotY_deg * Math.PI / 180).setPosition(o[0] + (b.x0 + b.x1) / 2, FL, o[2] + (b.z0 + b.z1) / 2); return { pieces: PT[f.part].pieces, m4 }; });
    const G = X.bake(G0);
    partMeshes(listOf((fr) => !fr), mats).forEach((m) => G.add(m)); W.fires.push(mats.emit);
    // 前兩排（W 架、櫃檯）自己一個 mesh：掀頂時擋到人或貨就淡到 0.32（TA U10；貨品不淡、仍可點）
    const frontM = mk({ map: X.tx(AT.c), transparent: true, opacity: 1 });
    partMeshes(listOf((fr) => fr), Object.assign({}, mats, { atlas: frontM })).forEach((m) => { m.renderOrder = 2; G.add(m); });
    SH.front = { mat: frontM, ids: frontIds, alpha: FR.alpha };
    // 貨品：一批（InstancedMesh；圖集每格 20×12，照 AD 原圖尺寸畫）；直立立牌 rotation.y＝yaw，長槍平放在 W 架上層（decal_along_shelf）
    const at = SD.art.cnv(CW * KINDS.length, CH), ag = at.getContext('2d');
    KINDS.forEach((k, i) => { const [w, h] = SRC(k); if (k !== A6.k) ag.drawImage(spriteCanvas(k, w, h), i * CW, 0); });
    const tex = X.tx(at);
    if (V22) { const im6 = new Image(); im6.onload = () => { SH.a6 = 1; ag.drawImage(im6, KINDS.indexOf(A6.k) * CW, 0); tex.needsUpdate = true; X.touch(); }; im6.src = A6.src; }
    const gm = X.phong({ map: tex, alphaTest: 0.5, side: T.DoubleSide, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.35 });   // 室內暗：貨品自己亮一點，讀得出來
    gm.defines = { SHL_INST: 1 }; gm.customProgramCacheKey = () => 'shl3d-lit-inst'; gm.userData.uIn = inU; gm.userData.uCutOn = { value: 0 };
    const pg = new T.PlaneGeometry(1, 1); pg.translate(0, 0.5, 0);
    const im = new T.InstancedMesh(pg, gm, IN.goods.length), uv = new T.InstancedBufferAttribute(new Float32Array(IN.goods.length * 4), 4); pg.setAttribute('uvR', uv);
    im.castShadow = false; im.receiveShadow = false; im.frustumCulled = false; G.add(im);
    IN.goods.forEach((g, i) => { const k = Math.max(0, KINDS.indexOf(g.item)), [w, h] = SRC(g.item); uv.setXYZW(i, k * CW / at.width, 1 - h / CH, w / at.width, h / CH); });
    SH.im = im;
    if (V22) decor(W, G, mk);
    G.traverse((m) => { if (m.isMesh) { m.castShadow = false; m.receiveShadow = false; } });   // 室內不收屋頂的影（掀頂時屋頂仍投影到屋外）
    G.userData.inU = inU; W.scene.add(G);
    people(W);
    syncGoods(W); X.touch();
    return G;
  }

  // ================== 狀態 ==================
  const SH = { open: false, menu: null, hover: null, plan: null, eye: null, held: null, im: null, figs: {}, fadeK: {}, log: [] };
  const cur = () => { const C = X.cur(); return C && C.W && C.W.shell && C.W.a === 'huiyao' ? C : null; };
  const inside = (W) => { const p = W.pc.position, c = cellAt(p.x, p.z); return inRoom(c[0], c[1]) && W.shell && p.z < W.shell.zF; };
  const pcCell = (W) => cellAt(W.pc.position.x, W.pc.position.z);
  const withShop = (f) => { const S = G().state, t = S.townTab, tr = S.trade; S.townTab = BID; try { return f(S); } finally { S.townTab = t; S.trade = tr; } };
  const rows = () => (G().state.shops[BID] || []);
  // 架上哪件貨對到店裡的哪一列（同一種貨照 JSON 的順序擺；庫存幾件就擺幾件）
  // C-3：今天被偷走的非裝備貨位（存在 S.e3Taken，00:00 補貨＝S.shopDay 換了就清）
  const takenIds = () => { const S = G().state, T = S.e3Taken; return T && T.day === S.shopDay ? T.ids : []; };
  function bind() {
    const R = rows(), used = new Set(), out = {}, tk = takenIds();
    IN.goods.forEach((g) => {
      const nk = NONEQ[g.item]; if (nk) {   // 非裝備（鐵鏟）：沒被偷的貨位照 JSON 順序擺「庫存件數」個；降級 3→2 空最後一個（N2-a），偷走的那個位空
        const r = R.find((q) => q.it.k === nk && q.stock > 0); if (!r || tk.includes(g.id)) return;
        if (IN.goods.filter((q) => q.item === g.item && !tk.includes(q.id)).indexOf(g) < r.stock) out[g.id] = r; return;
      }
      const base = CFG.goods_kind[g.item], i = R.findIndex((r, j) => !used.has(j) && r.stock > 0 && r.it.k === 'eq' && r.it.eq.base === base); if (i >= 0) { used.add(i); out[g.id] = R[i]; } });
    return out;
  }
  function info(g) {
    const row = bind()[g.id]; if (!row) return null;
    const price = withShop(() => G().buyPrice(row)), silver = G().state.silver;
    return { id: g.id, name: row.it.k === 'eq' ? row.it.eq.name : D().ITEMS[row.it.k].name, item: g.item, price, short: Math.max(0, price - silver), row };
  }
  function syncGoods(W) {
    const im = SH.im; if (!im) return; const T = X.T(), o = new T.Object3D(), B = bind(), yw = W.A.cam.yaw || 0;
    IN.goods.forEach((g, i) => {
      const a = g.anchor_world, f = SH.fadeK[g.id], s = !B[g.id] ? 0 : f === undefined ? 1 : f;
      const [w, h] = g.size_units, k = Math.max(1e-4, s);
      if (g.kind === 'decal_along_shelf') { o.position.set(a[0] - h / 2, FL + a[1] + 0.006, a[2]); o.rotation.set(-Math.PI / 2, 0, -Math.PI / 2); o.scale.set(w * k, h * k, 1); }   // 平放：長邊沿 z、置中在錨點（貼片本地 x→z、y→x）
      else { o.position.set(a[0], FL + a[1], a[2]); o.rotation.set(0, yw, 0); o.scale.set(w * k, h * k, 1); }
      o.updateMatrix(); im.setMatrixAt(i, o.matrix);
    });
    im.instanceMatrix.needsUpdate = true;
  }
  // 屋裡的人：掌櫃、學徒（畫在人的那一批）
  function people(W) {
    const C = WIT, np = D().NPCS.np_shigan, v = SD.FIGV[np && np.fig] || 'man', dirOf = { W: 1, E: 2, N: 3, S: 0 };
    [['keeper', v], ['apprentice', 'man']].forEach(([id, vv]) => {
      const q = C[id], m = X.newFig(W); m.position.set(ccx(q.cell[0]), FL, ccz(q.cell[1])); m.userData = { v: vv, dir: dirOf[q.face], o3ov: 1 }; X.setFig(m, dirOf[q.face], 0, W.phase === 'night', vv); m.visible = true; SH.figs[id] = m;
    });
  }

  // ================== DOM：點擊框、名牌、選單、HUD ==================
  let LAY = null;
  function el(tag, cls, tid, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (tid) e.setAttribute('data-testid', tid); if (html !== undefined) e.innerHTML = html; return e; }
  function ensure(C) {
    if (LAY && LAY.isConnected && LAY.parentNode === C.el) return LAY;
    LAY = el('div', 'e3s', 'e3-shop'); C.el.appendChild(LAY);
    LAY.appendChild(el('div', 'e3s-floor', 'e3-floor'));
    IN.furniture.forEach((f) => { const e = el('div', 'e3s-furn', 'furn-' + f.id); e.dataset.v = f.id; e.title = f.name; LAY.appendChild(e); });
    IN.goods.forEach((g) => { const e = el('div', 'e3s-good', 'good-' + g.id); e.dataset.v = g.id; LAY.appendChild(e); });
    ['keeper', 'apprentice'].forEach((id) => { const e = el('div', 'e3s-npc', 'shopnpc-' + id); e.dataset.v = id; LAY.appendChild(e); });
    LAY.appendChild(el('div', 'e3s-tag', 'e3-tag')); LAY.appendChild(el('div', 'e3s-target', 'e3-target', '<svg width="80" height="40"><polygon points="" /></svg>'));
    LAY.appendChild(el('div', 'e3s-eye', 'e3-eye')); LAY.appendChild(el('div', 'e3s-flash', 'e3-flash'));
    LAY.addEventListener('pointerdown', down, true); LAY.addEventListener('contextmenu', (e) => e.preventDefault());
    LAY.insertBefore(el('div', 'e3s-visw', '', '<svg class="e3s-vis" data-testid="e3-vision" width="796" height="520"></svg>'), LAY.firstChild);
    LAY.addEventListener('pointermove', move); LAY.addEventListener('pointerleave', () => { hover(null); leaveGood(); });
    return LAY;
  }
  // 點擊框（TA A3）：max(32, 圖寬)×max(32, 圖高)，底邊貼層板／櫃面往上長；長槍（平放）：框住整條的外接矩形，高至少 32、底邊貼它
  // redoA1（66×54）：命中框＝貨品實際畫出來那張片（billboard 立片／沿架貼片）四角投影到螢幕的外接矩形，再撐到至少 HIT_MIN×HIT_MIN（可大於圖）
  const HIT_MIN = 24;
  function goodRect(W, g) {
    const a = g.anchor_world, y = FL + a[1];
    if (V66) {
      const [w, h] = g.size_units, yw = W.A.cam.yaw || 0, c = Math.cos(yw), s = Math.sin(yw);
      const P = g.kind === 'decal_along_shelf' ? [[a[0] - h, y, a[2] - w / 2], [a[0], y, a[2] - w / 2], [a[0], y, a[2] + w / 2], [a[0] - h, y, a[2] + w / 2]] : [[-1, 0], [1, 0], [1, 1], [-1, 1]].map(([u, v]) => [a[0] + u * w / 2 * c, y + v * h, a[2] - u * w / 2 * s]);
      const q = P.map((p) => X.scr(W, p[0], p[1], p[2])), xs = q.map((p) => p[0]), ys = q.map((p) => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), sw = Math.max(...xs) - x0, sh = Math.max(...ys) - y0;
      const bw = Math.max(HIT_MIN, sw), bh = Math.max(HIT_MIN, sh), cx = x0 + sw / 2, cy = y0 + sh / 2;
      return { x: cx - bw / 2, y: cy - bh / 2, w: bw, h: bh, cx, cy, sprite: [x0, y0, sw, sh] };
    }
    if (g.kind === 'decal_along_shelf') {
      const [w, h] = g.size_units, P = [[a[0] - h, a[2] - w / 2], [a[0], a[2] - w / 2], [a[0], a[2] + w / 2], [a[0] - h, a[2] + w / 2]].map((q) => X.scr(W, q[0], y, q[1]));
      // TA E11（f8d88ae decal_anchor）：沿架長方向的平行四邊形、高 32——底邊＝貼片前緣線（x＝anchor）在螢幕上的那一段，往上 32（DOM 框是外接矩形＋clip-path）
      const m = [X.scr(W, a[0], y, a[2] - w / 2), X.scr(W, a[0], y, a[2] + w / 2)], poly = [m[0], m[1], [m[1][0], m[1][1] - 32], [m[0][0], m[0][1] - 32]];
      const xs = poly.map((q) => q[0]), ys = poly.map((q) => q[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), bw = Math.max(...xs) - x0, bh = Math.max(...ys) - y0;
      return { x: x0, y: y0, w: bw, h: bh, cx: x0 + bw / 2, cy: y0 + bh / 2, poly };
    }
    const p = X.scr(W, a[0], y, a[2]), bw = Math.max(32, g.sprite_px[0]), bh = Math.max(32, g.sprite_px[1]);
    return { x: p[0] - bw / 2, y: p[1] - bh, w: bw, h: bh, cx: p[0], cy: p[1] - bh / 2 };
  }
  function cellPoly(W, c, r) { return [[c - OX, r - OZ], [c - OX + 1, r - OZ], [c - OX + 1, r - OZ + 1], [c - OX, r - OZ + 1]].map((q) => X.scr(W, q[0], FL, q[1])); }
  function place(C) {
    const W = C.W, on = SH.open, L = ensure(C); L.style.display = on ? '' : 'none'; if (!on) return;
    const B = bind();
    // 腳下格：整間的地板範圍（框住 20 格的外接矩形；點到牆外的空白不算）
    const P = cellPoly(W, ROOM.c0, ROOM.r0).concat(cellPoly(W, ROOM.c1, ROOM.r1), cellPoly(W, ROOM.c0, ROOM.r1), cellPoly(W, ROOM.c1, ROOM.r0)), xs = P.map((q) => q[0]), ys = P.map((q) => q[1]);
    X.box(L.querySelector('.e3s-floor'), Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
    IN.furniture.forEach((f) => {
      const b = f.box_local, o = IN.coords.world_origin, r = X.rectOf(W, [o[0] + b.x0, FL, o[2] + b.z0, o[0] + b.x1, FL + f.height, o[2] + b.z1]);
      X.box(L.querySelector('[data-testid="furn-' + f.id + '"]'), r.x, r.y, r.w, r.h);
    });
    IN.goods.forEach((g) => { const e = L.querySelector('[data-testid="good-' + g.id + '"]'), r = goodRect(W, g); X.box(e, r.x, r.y, r.w, r.h); if (r.poly) e.style.clipPath = 'polygon(' + r.poly.map((q) => (q[0] - r.x).toFixed(1) + 'px ' + (q[1] - r.y).toFixed(1) + 'px').join(',') + ')'; e.style.display = B[g.id] ? '' : 'none'; e.dataset.short = (info(g) || {}).short || 0; });
    Object.keys(SH.figs).forEach((id) => { const m = SH.figs[id], h = X.hitOf(X.figRect(W, m)); X.box(L.querySelector('[data-testid="shopnpc-' + id + '"]'), h.x, h.y, h.w, h.h); });
    if (POP.g) popRender(W); else hideTarget();
    vision(W);
  }
  // ================== 貨品大圖彈窗（D 案；規則原文 docs/design/goods-popup-D.md） ==================
  // 只靠 hover：停在框內 200 ms 出現、鄰件立刻切換、離開框 150 ms 後關；左鍵一律買（彈窗出現前也買）；彈窗不接點擊（穿透）。
  // 位置：預設在貨上方，離小圖、點擊框、主角 ≥8 px；碰到場景框（796×520）翻到下、左、右，夾在框內縮 8 px；跟著貨的畫面座標走，貨出了場景框就關。
  // 走路去買：留在目標貨上，走到（買完）或 Esc 再關。右鍵選單開著時留在原位。「檢視」釘住：Esc、點非貨處只關；點另一件貨＝關掉、同一下照樣買或開選單。
  // 「會不會被看見」只在犯罪視野顯示時（右鍵選單開著＝偷的預先提示在畫面上，或按 V 打開視野格）加小眼睛和一行字；被看見時不關，眼睛轉紅。
  const MS = { show: 200, hide: 150, gap: 8, frame: [796, 520] };
  const POP = { g: null, pin: false, walk: false, showG: null, showT: 0, hideT: 0, crime: false };
  const BIGURL = {};
  const bigUrl = (k) => BIGURL[k] || (BIGURL[k] = bigCanvas(k).toDataURL());
  const crimeOn = () => !!SH.menu || POP.crime || G2.on === 'open';   // R13：G2 開著也顯示視線格
  function clearT() { clearTimeout(POP.showT); clearTimeout(POP.hideT); POP.showT = POP.hideT = 0; POP.showG = null; }
  function popShow(g, o) { clearT(); POP.pin = !!(o && o.pin); POP.walk = !!(o && o.walk); POP.g = g; const C = cur(); if (C && LAY) popRender(C.W); }
  function popHide() { clearT(); POP.g = null; POP.pin = POP.walk = false; if (!LAY) return; LAY.querySelector('.e3s-tag').style.display = 'none'; hideTarget(); }
  function hideTarget() { if (LAY) LAY.querySelector('.e3s-target').style.display = 'none'; }
  function popRender(W) {
    const g = POP.g, t = LAY.querySelector('.e3s-tag'), tg = LAY.querySelector('.e3s-target'), I = info(g), r = I && goodRect(W, g), [FW, FH] = MS.frame;
    if (!I || r.x + r.w < 0 || r.y + r.h < 0 || r.x > FW || r.y > FH) { popHide(); return; }   // 貨出了場景框就關
    const plan = planFor(W, g), far = plan && plan.path.length > 1, D0 = D().BASES[CFG.goods_kind[g.item]] || D().ITEMS[NONEQ[g.item]] || {};
    const detail = POP.pin ? '<div class="e3s-card">' + [D0.dmg ? '傷害 ' + D0.dmg.join('–') : '', D0.armor ? '護甲 ' + D0.armor : '', D0.wt ? '重 ' + D0.wt : ''].filter(Boolean).join('　') + '</div>' : '';
    let eyeRow = '';
    if (crimeOn() || (SH.eye && SH.eye.until > performance.now())) {
      const E = SH.eye && SH.eye.until > performance.now() ? SH.eye : null, pv = preview(W, g), who = pv.who.filter((q) => q.F > 0);
      const open = !!E || who.length > 0, txt = E ? '被看見：' + E.names.join('、') : who.length ? '會被' + who.map((q) => q.label).join('、') + '看見' : '沒人看見';
      eyeRow = '<div class="e3s-peye" data-testid="e3-pop-eye" data-state="' + (open ? 'open' : 'closed') + '"><i class="' + (open ? 'open' : '') + '"></i>' + txt + '</div>';
    }
    t.innerHTML = '<img class="e3s-big" data-testid="e3-pop-img" width="96" height="48" alt="" src="' + bigUrl(g.item) + '"><div class="e3s-pn" data-testid="e3-pop-name">' + I.name + '</div>' +
      '<div class="e3s-price' + (I.short ? ' short' : '') + '" data-testid="e3-price">' + I.price + ' 兩' + (I.short ? '　' + fmt(CFG.text.short, { n: I.short }) : '') + '</div>' +
      (far ? '<div class="e3s-go">' + CFG.text.walk_first + '</div>' : '') + eyeRow + detail;
    t.dataset.g = g.id; t.dataset.pin = POP.pin ? '1' : ''; t.style.display = 'block';
    const w = t.offsetWidth, h = t.offsetHeight, G8 = MS.gap, pr = X.figRect(W, W.pc);
    const avoid = [[r.x - G8, r.y - G8, r.x + r.w + G8, r.y + r.h + G8], [pr.x - G8, pr.y - G8, pr.x + pr.w + G8, pr.y + pr.h + G8]];
    const fits = (x, y) => x >= G8 && y >= G8 && x + w <= FW - G8 && y + h <= FH - G8;
    const clear = (x, y) => avoid.every((a) => x + w <= a[0] || x >= a[2] || y + h <= a[1] || y >= a[3]);
    const C4 = [['up', r.cx - w / 2, r.y - G8 - h], ['down', r.cx - w / 2, r.y + r.h + G8], ['left', r.x - G8 - w, r.cy - h / 2], ['right', r.x + r.w + G8, r.cy - h / 2]];
    const pick = C4.find((q) => fits(q[1], q[2]) && clear(q[1], q[2])) || C4.find((q) => fits(q[1], q[2])) || C4[0];
    const rd = { up: [Math.round, Math.floor], down: [Math.round, Math.ceil], left: [Math.floor, Math.round], right: [Math.ceil, Math.round] }[pick[0]];   // 取整往遠離貨的那邊（≥8 px 不被四捨五入吃掉）
    const x = clamp(rd[0](pick[1]), G8, FW - G8 - w), y = clamp(rd[1](pick[2]), G8, FH - G8 - h);
    t.style.left = px(x); t.style.top = px(y); t.dataset.side = pick[0];
    if (far) { const q = plan.path[plan.path.length - 1], P = cellPoly(W, q[0], q[1]), x0 = Math.min(...P.map((p) => p[0])), y0 = Math.min(...P.map((p) => p[1]));
      tg.style.display = 'block'; X.box(tg, x0, y0); tg.querySelector('polygon').setAttribute('points', P.map((p) => (p[0] - x0).toFixed(1) + ',' + (p[1] - y0).toFixed(1)).join(' ')); tg.dataset.cell = q.join(','); }
    else tg.style.display = 'none';
  }
  // hover 金框（沿整個點擊框）：立刻；大圖照上面的時序
  function hover(g) { SH.hover = g ? { g } : null; if (!LAY) return; LAY.querySelectorAll('.e3s-good').forEach((e) => e.classList.toggle('hl', !!g && e.dataset.v === g.id)); }
  function overGood(g) {
    if ((SH.hover && SH.hover.g) !== g) hover(g);
    if (!g) return leaveGood();
    clearTimeout(POP.hideT); POP.hideT = 0;
    if (POP.g === g) return;
    if (POP.g && !POP.pin && !POP.walk) return popShow(g);   // 鄰件：立刻切換
    if (POP.g) return;   // 釘住或走路去買：不換
    if (POP.showG !== g) { clearTimeout(POP.showT); POP.showG = g; POP.showT = setTimeout(() => { POP.showT = 0; POP.showG = null; if (SH.hover && SH.hover.g === g) popShow(g); }, MS.show); }
  }
  function leaveGood() {
    clearTimeout(POP.showT); POP.showT = 0; POP.showG = null;
    if (POP.g && !POP.pin && !POP.walk && !SH.menu && !POP.hideT) POP.hideT = setTimeout(() => { POP.hideT = 0; if (!(SH.hover && SH.hover.g === POP.g)) popHide(); }, MS.hide);
  }
  function move(ev) { const e = ev.target.closest('.e3s-good'); overGood(e ? IN.goods.find((q) => q.id === e.dataset.v) : null); }

  // ================== 視野格（犯罪視野顯示時）：A≥0.30 朱實線、0<A<0.30 琥珀虛線 5／4、A＝0 斜線；都是雙色框（外深內亮） ==================
  function vision(W) {
    const sv = LAY.querySelector('.e3s-vis'), on = crimeOn() && SH.open; sv.style.display = on ? 'block' : 'none'; if (!on) return;
    const door = (W.shell && W.shell.door) || 'open', out = [];
    STAND.forEach((k) => {
      const q = k.split(',').map(Number), A0 = seenBy(W, q, door).reduce((m, x) => Math.max(m, x.F), 0), tier = A0 >= 0.3 ? 'zhu' : A0 > 0 ? 'amber' : 'hatch';
      const P = cellPoly(W, q[0], q[1]).map((p) => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');
      out.push('<g class="v-' + tier + '" data-cell="' + k + '" data-a="' + A0 + '">' + (tier === 'hatch' ? '<polygon class="vf" points="' + P + '"/>' : '') + '<polygon class="vo" points="' + P + '"/><polygon class="vi" points="' + P + '"/></g>');
    });
    sv.innerHTML = '<defs><pattern id="e3hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="rgba(17,17,17,.35)"/><line x1="0" y1="0" x2="0" y2="6" stroke="#f4efe4" stroke-width="2"/></pattern></defs>' + out.join('');
  }

  // ================== 走路（室內格的 4 向最短路） ==================
  function bfs(from, goals) {
    const ok = (c, r) => STAND.has(key(c, r)) || (c === DOOR[0] && r === DOOR[1]), G0 = new Set(goals.map((q) => key(q[0], q[1]))), prev = new Map([[key(from[0], from[1]), null]]), Q = [from];
    while (Q.length) {
      const p = Q.shift(); if (G0.has(key(p[0], p[1]))) { const out = []; for (let q = p; q; q = prev.get(key(q[0], q[1]))) out.unshift(q); return out; }
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dz]) => { const q = [p[0] + dx, p[1] + dz], k = key(q[0], q[1]); if (!prev.has(k) && ok(q[0], q[1])) { prev.set(k, p); Q.push(q); } });
    }
    return null;
  }
  function planTo(W, goals) {
    if (V66 && X.move) { const c = pcCell(W), path = X.move.astar(c, goals); return path && { path, goals, pts: path.map((q) => [ccx(q[0]), ccz(q[1])]) }; }   // v2 大關②：八向 A*、不切牆角（js/stage3d_e3_move.js）
    const c = pcCell(W), from = inRoom(c[0], c[1]) ? c : DOOR, path = bfs(from, goals); if (!path) return null;
    return { path, pts: (inRoom(c[0], c[1]) ? [] : [[W.pc.position.x, W.pc.position.z]]).concat(path.map((q) => [ccx(q[0]), ccz(q[1])])) };
  }
  const planFor = (W, g) => planTo(W, pickOf(g));
  function walk(plan, then, intent) {
    const C = cur(); if (!C) return;
    if (V66 && X.move) { SH.walking = true; X.move.goTo(plan.goals || [plan.path[plan.path.length - 1]], { then: () => { SH.walking = false; then(); }, onCancel: () => { SH.walking = false; popHide(); }, intent }); return; }
    const W = C.W, done = () => { const q = plan.pts[plan.pts.length - 1]; W.pcAt = { loc: C.S.loc, p: q }; then(); };
    if (plan.path.length <= 1 || !S3.fx) { const q = plan.pts[plan.pts.length - 1]; W.pc.position.set(q[0], FL, q[1]); W.pcAt = { loc: C.S.loc, p: q }; X.redraw(); then(); return; }
    let len = 0; for (let i = 1; i < plan.pts.length; i++) len += Math.hypot(plan.pts[i][0] - plan.pts[i - 1][0], plan.pts[i][1] - plan.pts[i - 1][1]);
    SH.walking = true; X.walkPts(plan.pts, clamp(len * 0.28, 0.3, 2.0), () => { SH.walking = false; done(); }, () => { SH.walking = false; W.pcAt = { loc: C.S.loc, p: [W.pc.position.x, W.pc.position.z] }; popHide(); note('取消了。'); const k = K(); if (k) k.emit(); });
  }

  // ================== 點擊（優先序：人 → 貨品 → 架子／櫃檯 → 腳下格） ==================
  function down(ev) {
    const C = cur(); if (!C || !SH.open) return;
    const t = ev.target, right = ev.button === 2;
    if (t.closest('.e3s-menu')) return;
    if (V66 && G2.on) { ev.preventDefault(); ev.stopPropagation(); return; }   // G2：只接 G2 的選項
    const hadMenu = !!SH.menu || !!document.querySelector('.o3menu');
    closeMenu();
    const npc = t.closest('.e3s-npc'), gd = t.closest('.e3s-good'), fu = t.closest('.e3s-furn'), fl = t.closest('.e3s-floor');
    if (!npc && !gd && !fu && !fl) return;
    ev.preventDefault(); ev.stopPropagation();
    if (POP.pin && !gd) { popHide(); return; }   // 釘住的大圖：點非貨處只關
    if (POP.pin && gd && gd.dataset.v !== POP.g.id) popHide();   // 點另一件貨：關掉，同一下照樣做
    if (V66 && X.move && !npc && !gd && (fu || fl)) {   // v2 大關②：右鍵地板／架＝取消路徑；選單開著＝只關選單；架／櫃檯＝走到將站的菱形格；地板＝點地
      if (right) { X.move.cancel(); return; }
      if (hadMenu) { X.move.closeMenus(); return; }
      if (fu && craftGo(fu.dataset.v)) return;   // v2.2：點砧＝走到打造點、開「製作」
      if (fu) { const st = standOf(fu.dataset.v); if (st) X.move.goTo([st], { dest: st }); return; }
      const r = C.el.querySelector('[data-testid=stage3d]').getBoundingClientRect(); X.move.floorDown(ev, floorCell(C.W, ev.clientX - r.left, ev.clientY - r.top)); return;
    }
    if (V66 && SH.ready && !(gd && gd.dataset.v === SH.ready.id)) endReady(null);   // 點別處＝取消 ready
    if (npc) return talk(C, npc.dataset.v, right);
    if (gd) { const g = IN.goods.find((q) => q.id === gd.dataset.v); return right ? menu(C, g) : buy(g.id); }
    if (fu) { const f = IN.furniture.find((q) => q.id === fu.dataset.v), goals = []; f.cells_grid.forEach((q) => [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dz]) => { if (STAND.has(key(q[0] + dx, q[1] + dz))) goals.push([q[0] + dx, q[1] + dz]); })); const p = planTo(C.W, goals); if (p) walk(p, () => K().emit()); return; }
    const W = C.W, r = C.el.querySelector('[data-testid=stage3d]').getBoundingClientRect(), cell = floorCell(W, ev.clientX - r.left, ev.clientY - r.top);
    if (cell && STAND.has(key(cell[0], cell[1])) || (cell && cell[0] === DOOR[0] && cell[1] === DOOR[1])) { const p = planTo(W, [cell]); if (p) walk(p, () => K().emit()); }
  }
  // 畫面上一點 → 地板上哪一格（正交：沿鏡頭方向打到 y＝地板）
  function floorCell(W, sx, sy) {
    const T = X.T(), h = W.h || 520, v = new T.Vector3(sx / X.VW * 2 - 1, 1 - sy / h * 2, -1).unproject(W.cam), d = new T.Vector3(0, 0, -1).transformDirection(W.cam.matrixWorld);
    if (Math.abs(d.y) < 1e-6) return null; const t = (FL - v.y) / d.y, x = v.x + d.x * t, z = v.z + d.z * t; return cellAt(x, z);
  }
  function talk(C, id, right) {
    const np = D().NPCS.np_shigan, who = id === 'keeper' ? (np ? np.name + '（掌櫃）' : '掌櫃') : '學徒';
    if (id === 'keeper' && right) { const k = G(); closeMenu(); k.setTab(BID); return; }   // 右鍵掌櫃：照原本開石記鐵鋪（賣貨、鍛爐還在面板裡；買、偷不走面板）
    const line = id === 'keeper' ? '看中什麼直接拿起來看，價錢寫在上面。' : '師傅在櫃後，要買找他。';
    note(who + '：「' + line + '」');
    if (L3._hint) L3._hint.talk(SH.figs[id], line, who);   // v2 大關⑤：P1 玩家主動對話的固定泡泡（js/stage3d_e3_hint.js）
    const k = K(); if (k) k.emit();
  }
  function note(t, cls) { const k = K(); if (k) k.log(t, cls); SH.log.push(t); }

  // ================== 買 ==================
  function shake(id) { const e = LAY && LAY.querySelector('[data-testid="good-' + id + '"]'); const t = LAY && LAY.querySelector('.e3s-tag'); [e, t].forEach((q) => { if (!q) return; q.classList.remove('shake'); void q.offsetWidth; q.classList.add('shake'); setTimeout(() => q.classList.remove('shake'), CFG.ms.shake); }); }
  function buy(id) {
    const C = cur(), g = IN.goods.find((q) => q.id === id), I = g && info(g); if (!C || !I) return { ok: false, why: 'none' };
    if (I.short > 0) { hover(g); shake(id); return { ok: false, why: 'short', short: I.short }; }   // 買不起：不走路、不扣錢，名牌（彈窗開著時）搖一下
    if (V66 && X.move) return buy66(C, g, I);
    const plan = planFor(C.W, g); if (!plan) return { ok: false, why: 'path' };
    const go = () => {
      const I2 = info(g); if (!I2) return;
      const r0 = goodRect(C.W, g), s0 = G().state.silver, n0 = rows().length;
      withShop((S) => { S.trade = { mode: 'buy', idx: rows().indexOf(I2.row), qty: 1 }; G().buy(); });
      const ok = rows().length < n0 && G().state.silver < s0;
      if (ok) { emitSfx(CFG.sfx.buy, CFG.sfx.buy_vol); fly(C, g, r0); SH.last = { kind: 'buy', id, ok: true, cost: s0 - G().state.silver }; }
      K().emit();
      if (ok) coin(s0 - G().state.silver);
      popHide();   // 買完關
    };
    if (POP.g === g) POP.walk = plan.path.length > 1;   // 走路去買：大圖留在目標貨上
    walk(plan, go);
    return { ok: true, walk: plan.path.length > 1 };
  }
  // 銅錢數跳減：錢數旁邊浮一個 −N（js/ui.js 重畫後的那個數字）
  function coin(n) {
    const sv = document.querySelector('[data-testid=silver]'); if (!sv) return; const r = sv.getBoundingClientRect(), e = el('div', 'e3s-coin', 'e3-coin', '−' + n);
    e.style.left = px(r.left - 8); e.style.top = px(r.top); document.body.appendChild(e); setTimeout(() => e.remove(), 900);
  }
  function fly(C, g, r) {
    const pk = document.querySelector('[data-testid=pack]'), er = C.el.getBoundingClientRect(), to = pk ? pk.getBoundingClientRect() : { left: 60, top: 260, width: 40, height: 40 };
    const e = document.createElement('canvas'); e.width = 16; e.height = 16; e.className = 'e3s-fly'; e.getContext('2d').drawImage(iconCanvas(icOf(g.item)), 0, 0);
    e.style.left = px(er.left + r.x); e.style.top = px(er.top + r.y); document.body.appendChild(e);
    requestAnimationFrame(() => { e.style.transition = 'left ' + CFG.ms.fly + 'ms ease-in, top ' + CFG.ms.fly + 'ms ease-in, opacity ' + CFG.ms.fly + 'ms'; e.style.left = px(to.left + to.width / 2 - 16); e.style.top = px(to.top + 20); e.style.opacity = '0.4'; });
    setTimeout(() => e.remove(), CFG.ms.fly + 60);
  }

  // ================== 偷 ==================
  // 偷從哪一格下手：可點的站格裡被看見最少的那一格（一樣就近）；預先提示照這一格算
  function stealFrom(W, g) {
    const door = (W.shell && W.shell.door) || 'open', c = pcCell(W), sc = (q) => seenBy(W, q, door).reduce((t, x) => t + x.F, 0);
    const L = pickOf(g).map((q) => ({ q, s: sc(q), d: Math.abs(q[0] - c[0]) + Math.abs(q[1] - c[1]) })).sort((a, b) => a.s - b.s || a.d - b.d);
    return L.length ? L[0].q : null;
  }
  function preview(W, g) {
    const at = stealFrom(W, g); if (!at) return { text: CFG.text.steal_none, who: [] };
    const s = seenBy(W, at, (W.shell && W.shell.door) || 'open'), sure = s.filter((q) => inRoom(q.w.cell[0], q.w.cell[1])), maybe = s.filter((q) => !inRoom(q.w.cell[0], q.w.cell[1]));
    const nm = (L) => L.map((q) => q.w.label + (inRoom(q.w.cell[0], q.w.cell[1]) ? '' : '（' + q.w.where + '）')).join('、');
    const text = sure.length ? fmt(CFG.text.steal_seen, { who: nm(sure) }) : maybe.length ? fmt(CFG.text.steal_maybe, { who: maybe.map((q) => q.w.where.replace(/外$/, '外') + q.w.label).join('、') }) : CFG.text.steal_none;
    return { text, at, who: s.map((q) => ({ id: q.w.id, label: q.w.label, where: q.w.where, F: q.F, r: q.r })) };
  }
  // UIC-T1（ask-dev-steal 定版）：被發現＝這家今天收架；收架時不能偷
  const BK = () => window.SHL_BLACK;
  const shelfNo = () => { const b = BK(); if (!b || !b.shelfShut || !b.shelfShut(BID)) return false; note(window.SHL_DATA.BLACK_STR.dis.shelf, 'bad'); K().emit(); return true; };
  function steal(id) {
    const C = cur(), g = IN.goods.find((q) => q.id === id), I = g && info(g); if (!C || !I) return { ok: false, why: 'none' };
    if (shelfNo()) return { ok: false, why: 'shelf' };
    if (SH.held && !SH.held.done) return { ok: false, why: 'held' };
    SH.eye = null; eye();   // 新的一次：上一次的紅眼收掉（沒人看見就不跳警示）
    const plan = planTo(C.W, [stealFrom(C.W, g)]); if (!plan) return { ok: false, why: 'path' };
    walk(plan, () => {
      const W = C.W, at = pcCell(W), s = seenBy(W, at, (W.shell && W.shell.door) || 'open'), I2 = info(g); if (!I2) return;
      if (s.length) return caught(C, g, I2, s);
      if (Math.random() >= CFG.steal.ok_rate) { note('手一滑，沒拿到' + I2.name + '。'); SH.last = { kind: 'steal', id, ok: false, seen: [] }; popHide(); K().emit(); return; }
      const it = I2.row.it; if (!K().canAdd(it)) { note('行囊放不下。', 'bad'); K().emit(); return; }
      SH.fadeK[g.id] = 1; const t0 = performance.now();
      const fade = () => { const u = clamp((performance.now() - t0) / CFG.ms.fade, 0, 1); SH.fadeK[g.id] = 1 - u; syncGoods(W); X.redraw(); if (u < 1 && S3.fx) requestAnimationFrame(fade); else finish(); };
      const finish = () => { delete SH.fadeK[g.id]; K().addItem(it); const R = rows(), i = R.indexOf(I2.row); if (i >= 0) R.splice(i, 1); note('偷到' + I2.name + '（沒人看見）。'); emitSfx(CFG.sfx.steal, CFG.sfx.steal_vol); SH.last = { kind: 'steal', id, ok: true, seen: [] }; popHide(); K().commit(); };
      fade();
    });
    return { ok: true, walk: plan.path.length > 1 };
  }
  // 被看見：「！」、紅暈、HUD 眼睛轉紅、日誌寫誰從哪裡看到；suspect_ms 內放回只算起疑
  function caught(C, g, I, s) {
    const W = C.W, who = s.map((q) => q.w.label + '（' + q.w.where + '）'), L = ensure(C);
    if (BK() && BK().shelfClose) BK().shelfClose(BID);   // UIC-T1：被看見＝這家今天收架
    emitSfx(CFG.sfx.seen, 1);
    const sp = s.find((q) => SH.figs[q.w.id]); if (sp && L3._hint) L3._hint.spot(SH.figs[sp.w.id], sp.w.label, sp.w.where);   // v2 大關⑤：P2「發現你」泡泡（看得到的人裡第一個在屋裡的）
    s.forEach((q) => { const p = X.scr(W, ccx(q.w.cell[0]), FL + 1.75, ccz(q.w.cell[1])), e = el('div', 'e3s-bang', 'e3-bang', '！'); e.style.left = px(p[0] - 16); e.style.top = px(p[1] - 32); L.appendChild(e); setTimeout(() => e.remove(), 1800); });
    const f = L.querySelector('.e3s-flash'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); setTimeout(() => f.classList.remove('on'), CFG.ms.flash);
    SH.eye = { names: who, until: performance.now() + CFG.ms.eye }; eye(); if (POP.g) popRender(W);   // 被看見：彈窗不關，眼睛轉紅
    note(fmt(CFG.text.seen_log, { who: who.join('、') }), 'bad');
    const r = goodRect(W, g), pb = el('button', 'e3s-put', 'e3-putback', CFG.text.put_back); pb.style.left = px(r.cx - 24); pb.style.top = px(r.y + 34); L.appendChild(pb);
    const held = SH.held = { id: g.id, t: performance.now(), who, done: false };
    const fine = () => { if (held.done) return; held.done = true; pb.remove(); const S = G().state, n = Math.min(S.silver, CFG.steal.penalty.fine); S.silver -= n; note('東西被按住了，罰 ' + n + ' 文（佔位罰則）。', 'bad'); SH.last = { kind: 'steal', id: g.id, ok: false, seen: who, fine: n }; popHide(); K().commit(); };
    pb.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); putBack(); });
    held.timer = setTimeout(fine, CFG.steal.suspect_ms); held.fine = fine;
    SH.last = { kind: 'steal', id: g.id, ok: false, seen: who, pending: true };
    return { seen: who };
  }
  function putBack() {
    const h = SH.held; if (!h || h.done) return false;
    if (performance.now() - h.t > CFG.steal.suspect_ms) { h.fine(); return false; }
    clearTimeout(h.timer); h.done = true; const b = LAY && LAY.querySelector('[data-testid=e3-putback]'); if (b) b.remove();
    popHide(); note(h.who.join('、') + '起了疑心，盯著你把東西放回去。'); SH.last = { kind: 'steal', id: h.id, ok: false, seen: h.who, suspect: true }; K().emit(); return true;
  }
  function eye() {
    if (!LAY) return; const e = LAY.querySelector('.e3s-eye'), E = SH.eye && SH.eye.until > performance.now() ? SH.eye : null;
    e.dataset.state = E ? 'open' : 'closed'; e.innerHTML = (E ? '<i class="open"></i>' + E.names.join('、') : '<i></i>');
  }

  // ================== 右鍵選單：買／偷／檢視 ==================
  function menu(C, g) {
    const I = info(g); if (!I) return null; const L = ensure(C), W = C.W, r = goodRect(W, g), pv = preview(W, g);
    const m = el('div', 'e3s-menu', 'e3-menu');
    m.innerHTML = '<button data-a="buy"' + (I.short ? ' disabled title="' + fmt(CFG.text.cant_buy, { n: I.short }) + '"' : '') + '>買　' + I.price + ' 兩' + (I.short ? '<em>' + fmt(CFG.text.short, { n: I.short }) + '</em>' : '') + '</button>' +
      '<button data-a="steal" data-testid="e3-menu-steal" class="' + (V66 ? 'danger' : '') + '">' + (V66 ? '⚠ ' : '') + pv.text + '</button><button data-a="look">檢視</button>';
    m.style.left = px(r.cx + 20); m.style.top = px(r.y); L.appendChild(m); SH.menu = { g, el: m, pv }; refreshCrime();
    m.addEventListener('pointerdown', (e) => {
      const b = e.target.closest('button'); e.preventDefault(); e.stopPropagation(); if (!b) return;
      const a = b.dataset.a; if (a === 'buy' && b.disabled) return;
      closeMenu(); if (a === 'buy') buy(g.id); else if (a === 'steal') (V66 && X.move ? steal66(g.id) : steal(g.id)); else popShow(g, { pin: true });   // 檢視＝釘住；v2 大關②：偷＝走到停下再確認（Q11）
    });
    hover(g);
    return { text: pv.text, who: pv.who, buy: !I.short };
  }
  function closeMenu() { if (SH.menu) { SH.menu.el.remove(); SH.menu = null; refreshCrime(); } }
  function refreshCrime() { const C = cur(); if (!C || !LAY) return; if (POP.g) popRender(C.W); vision(C.W); }   // 犯罪視野開關：視野格與彈窗的小眼睛跟著換

  // ================== v2 大關②（66×54）：Q10 買、Q11 偷的確認條、G2 待證暫停 ==================
  const V2C = () => X.v2.CFG, MV = () => X.move;
  // v2.2 interactions.craft_point：點觸發家具（砧）＝走到 stand_grid（面北）再 setTab＋openCraft('duan')；openCraft 內建營業時間、資格檢查
  const CP = IN.interactions && IN.interactions.craft_point;
  function craftGo(fid) {
    if (!CP || fid !== CP.trigger_furniture || !X.move) return false;
    const go = () => { const g = G(); g.setTab(BID); g.openCraft('duan'); };
    return !!X.move.goTo([CP.stand_grid], { dest: CP.stand_grid, intent: { text: CP.label }, then: go });
  }
  const standable = (c, r) => STAND.has(key(c, r)) || (c === DOOR[0] && r === DOOR[1]);
  // 架／櫃檯的站位格：家具四向相鄰的可站格裡，離主角最近（8 向 A* 步數）的那一格
  function standOf(fid) {
    const C = cur(), f = IN.furniture.find((q) => q.id === fid); if (!C || !f) return null; const goals = [];
    f.cells_grid.forEach((q) => [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dz]) => { if (STAND.has(key(q[0] + dx, q[1] + dz))) goals.push([q[0] + dx, q[1] + dz]); }));
    const P = MV() && MV().astar(pcCell(C.W), goals); return P ? P[P.length - 1] : goals[0] || null;
  }
  // Q10 格距 d＝主角所在格到該貨可點站格的 4 向 BFS 步數（在 pointerdown 當下算；不在店裡＝很遠）
  function dOf(W, g) { const c = pcCell(W); if (!standable(c[0], c[1])) return 99; const P = bfs(c, pickOf(g)); return P ? P.length - 1 : 99; }
  const shopOpenNow = () => { const g = G(), t = X.v2.clock ? X.v2.clock.now() : g.state.t; return !g.isOpen || g.isOpen(BID, t); };
  function why(g, price0) { const I = info(g); if (!I) return V2C().txt.void.gone; if (price0 !== undefined && I.price !== price0) return V2C().txt.void.price; if (I.short > 0) return V2C().txt.void.short; if (!shopOpenNow()) return V2C().txt.void.closed; return null; }
  function doBuy(C, g) {
    const I2 = info(g); if (!I2) return false;
    const r0 = goodRect(C.W, g), s0 = G().state.silver, n0 = rows().length;
    withShop((S) => { S.trade = { mode: 'buy', idx: rows().indexOf(I2.row), qty: 1 }; G().buy(); });
    const ok = rows().length < n0 && G().state.silver < s0;
    if (ok) { emitSfx(CFG.sfx.buy, CFG.sfx.buy_vol); fly(C, g, r0); SH.last = { kind: 'buy', id: g.id, ok: true, cost: s0 - G().state.silver }; }
    K().emit(); if (ok) coin(s0 - G().state.silver); popHide(); return ok;
  }
  function buy66(C, g, I) {
    const W = C.W, d = dOf(W, g), Q = V2C();
    if (SH.ready && SH.ready.id === g.id) { const c = pcCell(W); if (c[0] === SH.ready.cell[0] && c[1] === SH.ready.cell[1]) { const w = why(g); endReady(w); if (w) { note(w); return { ok: false, why: w }; } return { ok: doBuy(C, g), ready: true }; } }   // ready：再點一次＝買
    const price0 = I.price, intent = { text: fmt(Q.txt.intent.buy, { price: I.price }) };
    const plan = planFor(W, g); if (!plan) return { ok: false, why: 'path' };
    SH.lastD = d;
    if (d <= Q.buy.directCells) {   // ≤2 格：走過去自動買（到達時重驗）
      if (POP.g === g) POP.walk = plan.path.length > 1;
      walk(plan, () => { const w = why(g, price0); if (w) { MV().voidDest(w); note(w); SH.last = { kind: 'buy', id: g.id, ok: false, why: w }; return; } doBuy(C, g); }, intent);
      return { ok: true, walk: plan.path.length > 1, d };
    }
    walk(plan, () => setReady(C, g), intent);   // >2 格：走到最近可點站格停下、貨進 ready（不扣錢）
    return { ok: true, walk: true, d, ready: 'pending' };
  }
  function setReady(C, g) {
    const I = info(g); if (!I) { MV().voidDest(V2C().txt.void.gone); return; }
    SH.ready = { id: g.id, cell: pcCell(C.W), t: performance.now(), price: I.price };
    const L = ensure(C), e = L.querySelector('[data-testid="good-' + g.id + '"]'); if (e) e.classList.add('ready');
    let lb = L.querySelector('.e3s-ready'); if (!lb) { lb = el('div', 'e3s-ready', 'e3s-ready'); L.appendChild(lb); }
    lb.textContent = fmt(V2C().txt.ready, { price: I.price }); placeReady(C);
  }
  function placeReady(C) { const R0 = SH.ready, lb = LAY && LAY.querySelector('.e3s-ready'); if (!R0 || !lb) return; const g = IN.goods.find((q) => q.id === R0.id), r = goodRect(C.W, g); lb.style.left = px(r.cx - lb.offsetWidth / 2); lb.style.top = px(r.y - lb.offsetHeight - 6); }
  function endReady(reason) { const R0 = SH.ready; if (!R0) return; SH.ready = null; if (LAY) { const e = LAY.querySelector('[data-testid="good-' + R0.id + '"]'); if (e) e.classList.remove('ready'); const lb = LAY.querySelector('.e3s-ready'); if (lb) lb.remove(); } if (reason) { note(reason); SH.readyEnd = reason; } else SH.readyEnd = 'done'; }
  function readyCheck(C) {
    const R0 = SH.ready; if (!R0) return; const g = IN.goods.find((q) => q.id === R0.id), c = pcCell(C.W), Q = V2C();
    if (c[0] !== R0.cell[0] || c[1] !== R0.cell[1]) return endReady(Q.txt.void.far);
    if (performance.now() - R0.t > Q.buy.readyIdleSec * 1000) return endReady(Q.txt.timeout);
    const w = why(g, R0.price); if (w) return endReady(w);
    placeReady(C);
  }
  // ---- Q11：偷＝走到該貨可點站格停下 → 確認條（Enter／1 確認、Esc／2 取消；預告每 ≤100 ms 以當下占格重算） ----
  function steal66(id) {
    const C = cur(), g = IN.goods.find((q) => q.id === id); if (!C || !g || !info(g)) return { ok: false, why: 'none' };
    if (SH.held && !SH.held.done) return { ok: false, why: 'held' };
    if (shelfNo()) return { ok: false, why: 'shelf' };
    // gdtown：一件貨可有好幾個可偷站位（JSON pick_cells）；已站在其中一格＝已在貨旁，就地確認，不換到別格
    const c = pcCell(C.W), at = pickOf(g).some((q) => q[0] === c[0] && q[1] === c[1]) ? c : stealFrom(C.W, g), show = () => confirmSteal(C, g);
    if (c[0] === at[0] && c[1] === at[1]) { show(); return { ok: true, walk: false }; }   // 已在貨旁也確認（製作人 19:49）
    MV().goTo([at], { then: show, intent: { text: V2C().txt.intent.steal, danger: true } });
    return { ok: true, walk: true };
  }
  const seenHere = (W) => seenBy(W, pcCell(W), (W.shell && W.shell.door) || 'open');
  function confirmSteal(C, g) {
    const W = C.W, txtOf = () => { const s = seenHere(W), sure = s.filter((q) => inRoom(q.w.cell[0], q.w.cell[1])), maybe = s.filter((q) => !inRoom(q.w.cell[0], q.w.cell[1]));
      return sure.length ? fmt(CFG.text.steal_seen, { who: sure.map((q) => q.w.label).join('、') }) : maybe.length ? fmt(CFG.text.steal_maybe, { who: maybe.map((q) => q.w.where + q.w.label).join('、') }) : CFG.text.steal_none; };
    const rank = () => seenHere(W).reduce((m, q) => m + 1 + q.F, 0);
    SH.confirm = MV().confirmBar({ anchor: () => goodRect(W, g), textOf: txtOf, rank,
      check: () => { if (!info(g)) return V2C().txt.void.gone; const c = pcCell(W); return pickOf(g).some((q) => Math.max(Math.abs(q[0] - c[0]), Math.abs(q[1] - c[1])) <= V2C().crime.farCells) ? null : V2C().txt.void.far; },
      onOk: () => { SH.confirm = null; doSteal66(C, g); }, onCancel: () => { SH.confirm = null; } });
  }
  // 確認當幀：位置吸格、面向凍結、用當幀擲（動作原子）。目擊者 wrnd 命中（u＜F）＝待證 → G2；沒命中＝照舊（手滑／放不下／成功）
  function doSteal66(C, g) {
    const W = C.W, I2 = info(g); if (!I2) return;
    const s = seenHere(W), order = witnesses(W, pcCell(W)).map((w) => w.id), U = K().crimeU('steal', g.id, order.length);
    const hits = s.filter((q) => U[order.indexOf(q.w.id)] < q.F);
    SH.lastRoll = { u: U.slice(), order, F: s.map((q) => [q.w.id, q.F]), hits: hits.map((q) => q.w.id) };
    if (hits.length) return g2Open('steal', { C, g, I2, hits });   // 貨架的貨：沒有「被偷者」（掌櫃＝一般目擊者，§8 23:25）
    if (Math.random() >= CFG.steal.ok_rate) { note('手一滑，沒拿到' + I2.name + '。'); SH.last = { kind: 'steal', id: g.id, ok: false, seen: [] }; popHide(); K().emit(); return; }
    takeIt(C, g, I2, '偷到' + I2.name + '（沒人看見）。');
  }
  function takeIt(C, g, I2, msg) {
    const W = C.W, row = I2.row, it = row.it.k === 'eq' ? row.it : { k: row.it.k, n: 1 }; if (!K().canAdd(it)) { note('行囊放不下。', 'bad'); K().emit(); return false; }
    delete SH.fadeK[g.id]; K().addItem(it); const R = rows(), i = R.indexOf(row);
    if (it.k === 'eq' || row.stock <= 1) { if (i >= 0) R.splice(i, 1); } else row.stock -= 1;   // C-3：偷一件庫存 −1
    if (NONEQ[g.item]) { const S = G().state, tk = takenIds(); S.e3Taken = { day: S.shopDay, ids: tk.concat(g.id) }; }   // 被偷的那個貨位變空位 note(msg); emitSfx(CFG.sfx.steal, CFG.sfx.steal_vol); SH.last = { kind: 'steal', id: g.id, ok: true, seen: [] }; popHide(); syncGoods(W); K().commit(); return true;
  }
  // ---- G2：待證暫停（ALIGN-v2 §8／②-6／②-7、uiux 9.2.5） ----
  // 單一入口 g2Open(kind, ctx)：kind＝'steal'（現在只有鐵鋪偷貨；撬鎖、闖禁區之後只呼叫這裡，不複製面板）；ctx＝{ C, g, I2, hits, victim }
  // 被偷者（§8 23:25）＝身上物品被扒的那個人（ctx.victim）；貨架、櫃檯、箱櫃、屋內物品的主人（掌櫃、屋主）不算，只當一般目擊者。
  // 被偷者在場＝他是本次待證者之一 → 只停用 ②（原因只寫在 ② 上）；① 放回對所有人都可用。
  const G2 = { on: false, used: new Set(), sus: {}, susW: {} };
  function hiddenFrom(W, cell, hits) { const door = (W.shell && W.shell.door) || 'open'; let half = false; for (const q of hits) { const r = sight(q.w, cell, door); if (r.F > 0) return r.r === '半擋' ? 'half' : 'seen'; if (r.r === '半擋') half = true; } return half ? 'half' : 'hidden'; }
  function leavePlan(W, hits, victim) {
    const Q = V2C().g2, c = pcCell(W), M = MV(), cands = [];
    if (victim && hits.some((q) => q.w.id === victim)) return { why: 'victim' };
    let anyHidden = false, anyHalf = false;
    for (let dr = -4; dr <= 4; dr++) for (let dc = -4; dc <= 4; dc++) {
      const q = [c[0] + dc, c[1] + dr]; if ((!dc && !dr) || !M.okCell(q[0], q[1])) continue;
      const h = hiddenFrom(W, q, hits); if (h === 'half') anyHalf = true; if (h !== 'hidden') continue; anyHidden = true;
      const P = M.astar(c, [q], M.freeOk, Q.leaveMaxCells); if (!P) continue;
      const L = M.pathLen(P), exp = P.slice(1).filter((p) => hiddenFrom(W, p, hits) !== 'hidden').length;
      cands.push({ P, L, exp, q, half: P.slice(1).map((p) => hiddenFrom(W, p, hits) === 'half') });
    }
    if (!cands.length) return { why: anyHidden ? 'blocked' : anyHalf ? 'half' : 'none4' };
    cands.sort((a, b) => a.L - b.L || a.exp - b.exp || a.q[1] - b.q[1] || a.q[0] - b.q[0]);
    return cands[0];
  }
  function g2Open(kind, ctx) {
    const { C, g, I2, hits } = ctx, victim = ctx.victim || null, W = C.W, Q = V2C(), k = kind + ':' + g.id + ':' + (G().state.crimeK && G().state.crimeK[g.id] ? G().state.crimeK[g.id][kind] || 0 : 0);
    if (G2.used.has(k)) return caught(C, g, I2, hits); G2.used.add(k);
    const c = pcCell(W), back = pickOf(g).some((q) => Math.max(Math.abs(q[0] - c[0]), Math.abs(q[1] - c[1])) <= Q.g2.putbackCells);
    const lp = leavePlan(W, hits, victim), who = hits.map((q) => q.w.label).join('、');
    Object.assign(G2, { on: 'open', kind, C, g, I2, hits, victim, lp, t0: G().state.t, opt1: back ? null : 'far', opt2: lp.why || null });
    SH.fadeK[g.id] = 0; syncGoods(W);   // 東西在手上（還沒進行囊）
    X.v2.clock.setG2(true); C.el.classList.add('e3m-g2on');
    const L = ensure(C), P = el('div', 'e3m-g2', 'e3m-g2'), why = Q.txt.grace.why;
    const btn = (n, a, lab, dis) => '<button data-n="' + n + '" data-a="' + a + '" data-testid="e3m-g2-' + a + '"' + (dis ? ' disabled class="off"' : '') + '><b>' + n + '</b> ' + (dis ? '🔒 ' : '') + lab + (dis ? '<small data-testid="e3m-g2-why-' + a + '">' + why[dis] + '</small>' : '') + '</button>';
    const sv = lp.P ? (() => { const pts = lp.P.map((q) => X.scr(W, ccx(q[0]), FL, ccz(q[1]))); let seg = ''; for (let i = 1; i < pts.length; i++) seg += '<line class="' + (lp.half[i - 1] ? 'half' : '') + '" x1="' + pts[i - 1][0].toFixed(1) + '" y1="' + pts[i - 1][1].toFixed(1) + '" x2="' + pts[i][0].toFixed(1) + '" y2="' + pts[i][1].toFixed(1) + '"/>';
      const d = lp.P[lp.P.length - 1], dp = cellPoly(W, d[0], d[1]).map((q) => q[0].toFixed(1) + ',' + q[1].toFixed(1)).join(' '); return seg + '<polygon class="dest" points="' + dp + '"/><text class="foot" x="' + pts[pts.length - 1][0].toFixed(1) + '" y="' + (pts[pts.length - 1][1] + 5).toFixed(1) + '">👣</text>'; })() : '';
    const prev = lp.P ? fmt(Q.txt.grace.leavePrev, { L: (Math.round(lp.L * 100) / 100).toString(), s: (lp.L * Q.move.secPerCell).toFixed(1), who }) : '';
    P.innerHTML = '<svg class="e3m-g2path" data-testid="e3m-g2path" width="796" height="520">' + sv + '</svg><div class="pv" data-testid="e3m-g2prev">' + prev + '</div><div class="bar"><div class="tt"><b data-testid="e3m-g2-title">' + Q.txt.grace.title + '</b><span>' + Q.txt.grace.hint + '</span></div><div class="bs">' +
      btn(1, 'putback', Q.txt.grace.putback, G2.opt1) + btn(2, 'leave', Q.txt.grace.leave, G2.opt2) + btn(3, 'other', Q.txt.grace.other, null) + '</div></div>';
    P.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); const b = e.target.closest('button'); if (b && !b.disabled) g2Pick(b.dataset.a); });
    const pv = (on) => P.classList.toggle('prev', on && !G2.opt2); const b2 = P.querySelector('[data-a=leave]');
    b2.addEventListener('pointerenter', () => pv(true)); b2.addEventListener('pointerleave', () => pv(false)); b2.addEventListener('focus', () => pv(true)); b2.addEventListener('blur', () => pv(false));
    L.appendChild(P); G2.el = P;
    hits.forEach((q) => { G2.susW[q.w.id] = q.w; const p = X.scr(W, ccx(q.w.cell[0]), FL + 1.75, ccz(q.w.cell[1])), e = el('div', 'e3s-q g2', 'e3s-q', '？'); e.style.left = px(p[0] - 16); e.style.top = px(p[1] - 40); L.appendChild(e); });
    vision(W);   // R13：待證者的視線格（犯罪視野）在 G2 開著時保留
    SH.last = { kind: 'steal', id: g.id, ok: false, g2: true, seen: hits.map((q) => q.w.label) };
    return true;
  }
  function g2Close() { const C = G2.C; if (G2.el) G2.el.remove(); G2.el = null; if (C) C.el.classList.remove('e3m-g2on'); if (LAY) LAY.querySelectorAll('.e3s-q.g2').forEach((e) => e.remove()); X.v2.clock.setG2(false); G2.on = false; if (C && LAY) vision(C.W); }
  function susUp(hits, add, floor) { hits.forEach((q) => { G2.susW[q.w.id] = q.w; const v = G2.sus[q.w.id] || 0; G2.sus[q.w.id] = floor !== undefined ? Math.max(v, floor) : v + add; }); G2.susT = performance.now(); }
  function g2Pick(a) {
    if (G2.on !== 'open') return false; const { C, g, I2, hits, lp } = G2, Q = V2C(), W = C.W;
    if ((a === 'putback' && G2.opt1) || (a === 'leave' && G2.opt2)) return false;
    G2.pick = a;
    if (a === 'putback') { g2Close(); delete SH.fadeK[g.id]; syncGoods(W); susUp(hits, Q.g2.putbackSus); note(hits.map((q) => q.w.label).join('、') + '起了疑心，你把東西放回去。'); SH.last = { kind: 'steal', id: g.id, ok: false, g2: 'putback' }; K().emit(); return true; }   // ①：0 遊戲秒
    if (a === 'leave') {   // ②：世界 1×、主角自動走（輸入鎖定、不判定），抵達即成功
      G2.on = 'walk'; if (G2.el) G2.el.remove(); X.v2.clock.setG2(false); C.el.classList.remove('e3m-g2on');
      G2.walk0 = performance.now(); G2.walked = lp.P.slice();
      MV().goTo(null, { path: lp.P, lock: true, marker: false, then: () => { G2.walkMs = performance.now() - G2.walk0; G2.walkEnd = MV().pcCell(); g2Close(); susUp(hits, 0, Q.g2.susFloor); G2.leaveSus = Object.assign({}, G2.sus); takeIt(C, g, I2, '你閃出視線，帶走了' + I2.name + '。'); SH.last = { kind: 'steal', id: g.id, ok: true, g2: 'leave', seen: [] }; } });
      return true;
    }
    G2.on = 'advance'; if (G2.el) G2.el.remove(); C.el.classList.remove('e3m-g2on');   // ③：世界推進 15 遊戲秒（0.40 現實秒）後轉發現
    G2.adv0 = performance.now(); G2.advP0 = X.v2.clock.pending();
    X.v2.clock.advance(Q.g2.advanceGameSec, () => { G2.advMs = performance.now() - G2.adv0; G2.advGs = X.v2.clock.pending() - G2.advP0; g2Close(); delete SH.fadeK[g.id]; syncGoods(W); caught(C, g, I2, hits); });   // 15 遊戲秒＝0.40 現實秒（世界 1×；G2 仍算開著，輸入鎖定）
    return true;
  }
  window.addEventListener('keydown', (e) => {
    if (!G2.on) return; const k = (e.key || '').toLowerCase();
    e.preventDefault(); e.stopImmediatePropagation();   // G2：Esc／P／空白／WASD 一律無作用；只吃 1／2／3
    if (G2.on === 'open' && V2C().KEYMAP.g2[k]) g2Pick(V2C().KEYMAP.g2[k]);
  }, true);
  // 疑心衰減（§0#19、②-7）：主角在這人視線內 −0.02／遊戲分、斷開 −0.04／遊戲分（時鐘暫停＝不衰減）；每幀算（「？」在 SUS＜0.15 那一幀消失）
  // 不在鐵鋪裡＝視線斷開。G2 開著（凍結）時 scale＝0。
  const inSight = (W, w) => SH.open && sight(w, pcCell(W), (W.shell && W.shell.door) || 'open').F > 0;
  function susFrame(t) {
    const ks = Object.keys(G2.sus), dt = Math.min(0.25, (t - (G2.susLast || t)) / 1000); G2.susLast = t;
    if (!ks.length || !X.v2.clock) return false;
    const C = cur(), Q = V2C(), gm = dt * X.v2.clock.scale() * Q.clock.rate / 60, out = [];
    ks.forEach((k) => { const w = G2.susW[k], seen = C && w && inSight(C.W, w); G2.sus[k] = Math.max(0, G2.sus[k] - gm * (seen ? Q.detect.susDecayPerGameMin : Q.detect.susDecayBrokenPerGameMin)); if (G2.sus[k] < Q.g2.qHideBelow && !G2.qGone[k]) G2.qGone[k] = t; if (!G2.sus[k]) delete G2.sus[k]; });
    if (C) qMarks(C);
    return false;
  }
  G2.qGone = {};
  // 疑態「？」：SUS ≥0.15 的人頭上（G2 面板開著時另有放大的那一顆）
  function qMarks(C) {
    if (!LAY) return; const W = C.W, Q = V2C(), want = SH.open && G2.on !== 'open' ? Object.keys(G2.sus).filter((k) => G2.sus[k] >= Q.g2.qHideBelow && G2.susW[k]) : [];
    LAY.querySelectorAll('.e3s-q.sus').forEach((e) => { if (!want.includes(e.dataset.v)) e.remove(); });
    want.forEach((k) => { let e = LAY.querySelector('.e3s-q.sus[data-v="' + k + '"]'); if (!e) { e = el('div', 'e3s-q sus', 'e3s-sus-' + k, '？'); e.dataset.v = k; LAY.appendChild(e); delete G2.qGone[k]; } const w = G2.susW[k], p = X.scr(W, ccx(w.cell[0]), FL + 1.75, ccz(w.cell[1])); e.style.left = px(p[0] - 16); e.style.top = px(p[1] - 40); });
  }
  X.onFrame.push(susFrame);
  X.g2Open = g2Open;   // 其他店、其他可逆動作（撬鎖、闖禁區）之後只呼叫這個入口
  if (V66) setTimeout(() => X.move && X.move.setG2Probe(() => !!G2.on), 0);

  // ================== (b) 別棟淡到 0.32、點擊穿透 ==================
  function fadeOthers(W) {
    const p = W.pc.position, ps = X.scr(W, p.x, p.y + 0.8, p.z), list = [];
    Object.keys(W.A.blds).forEach((id) => {
      const B = W.A.blds[id], b = W.boxes[id]; if (!b) return;
      if (id === BID && inside(W)) return;   // 自己在裡面的那一棟走 (c) 掀頂
      if ((b[0] + b[3]) / 2 + (b[2] + b[5]) / 2 <= p.x + p.z) return;   // 鏡頭在東南：x＋z 大的比較近
      const r = X.rectOf(W, b); if (ps[0] < r.x || ps[0] > r.x + r.w || ps[1] < r.y || ps[1] > r.y + r.h) return;
      list.push({ id, d: Math.hypot(ps[0] - (r.x + r.w / 2), ps[1] - (r.y + r.h / 2)), r: [b[0], b[2], b[3], b[5]], y: b[1] + 0.02, B });
    });
    list.sort((a, b) => a.d - b.d);
    const on = list.slice(0, CFG.fade_other.max).map((q) => Object.assign(q, { k: 1 - CFG.fade_other.alpha }));
    // 人在鋪裡：鋪子鏡頭那一側（南、東 2.5 格內：燈柱、戶外爐棚）也淡到 0.32（佔第二格；不然擋住室內）。人物不淡
    if (inside(W) && on.length < 2) { const o = IN.coords.world_origin; on.push({ id: 'front', r: [o[0] - 0.5, o[2] - 0.5, o[0] + GW + 2.5, o[2] + GH + 2.5], y: 0.6, k: 1 - CFG.fade_other.alpha }); }   // 室內零件不吃這個（uCutOn＝0）
    X.fade(on[0], on[1]); SH.faded = on.map((q) => q.id).filter((id) => id !== 'front');
    return on;
  }
  // 前兩排擋到東西：物件的螢幕框蓋到比它遠（x＋z 小）的人或貨（貨不算放在它自己身上的那幾件）
  function frontFade(C) {
    const W = C.W, F = SH.front; if (!F) return;
    const o = IN.coords.world_origin, ov = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h, B = bind();
    const tg = [{ r: X.figRect(W, W.pc), d: W.pc.position.x + W.pc.position.z }];   // 假設：「人」只算主角（掌櫃、學徒固定站在自己的櫃、爐後，算進去的話櫃檯會一直半透明、點不到）
    IN.goods.forEach((g) => { if (B[g.id]) tg.push({ r: goodRect(W, g), d: g.anchor_world[0] + g.anchor_world[2], on: g.on }); });
    const faded = F.ids.filter((id) => { const f = IN.furniture.find((q) => q.id === id), b = f.box_local, r = X.rectOf(W, [o[0] + b.x0, FL, o[2] + b.z0, o[0] + b.x1, FL + f.height, o[2] + b.z1]), d = o[0] + o[2] + (b.x0 + b.x1 + b.z0 + b.z1) / 2;
      return SH.open && tg.some((t) => t.on !== id && t.d < d && ov(r, t.r)); });
    const k = faded.length ? F.alpha : 1; if (F.mat.opacity !== k) { F.mat.opacity = k; F.mat.depthWrite = k === 1; X.touch(); }   // shortcut: W 架與櫃檯共用一個材質，一個擋到就兩個一起淡；要分開淡就拆成兩個 mesh（多 1 call）
    SH.frontFaded = faded;
    if (LAY) F.ids.forEach((id) => { const e = LAY.querySelector('[data-testid="furn-' + id + '"]'); if (e) e.classList.toggle('e3-pass', k < 0.5); });   // 透明度 <0.5：點擊穿透
  }
  function passThrough(C) {
    const W = C.W, S = W.shell, k = (id) => (id === BID ? (S ? S.k.value : 0) : SH.faded && SH.faded.includes(id) ? 1 - CFG.fade_other.alpha : 0);
    Object.keys(W.A.blds).forEach((id) => { const e = C.el.querySelector('[data-testid="bld-' + id + '"]'); if (e) e.classList.toggle('e3-pass', 1 - k(id) < 0.5); });   // 透明度 <0.5：點擊穿透
    const pc = C.el.querySelector('.lc-pc'); if (pc) pc.classList.toggle('e3-pass', SH.open);   // 屋裡：主角自己的框不接點擊（TA Q-U7）
  }

  // ================== 接上 ==================
  // B2b：窯神廟台基 T2 的邊（TA edge_treatment）：南、東欄杆 0.60＋西、北坡邊（furniture-parts.json extra.T2_edge，世界座標）；跟室內家具同一張 atlas，一個 draw call
  // layout80c：80×96 照 town-v2-80x96.json v2.0.5 terraces.T2.edge_treatment.railings 的 from_world／to_world 建欄杆（柱徑 0.08、橫木 0.06、高 railing_h）；
  // tafix：v2.0.7 的 slopes（西、北坡邊 verts／faces，世界座標）原樣併進同一份 pieces＝同一 mesh、同一 call；柱數讀 railings[].posts。視覺件：不登記擋格、不改 occupancy
  const RAIL_POST = 0.08, RAIL_BAR = 0.06, RAIL_MAT = 'wb_fence';
  function t2Rails(E, y0) {
    const H = E.railing_h, out = [];
    E.railings.forEach((r) => {
      const [x0, z0] = r.from_world, [x1, z1] = r.to_world, n = r.posts, alongX = z0 === z1, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, L = Math.hypot(x1 - x0, z1 - z0), nm = 't2_rail_' + r.side;
      for (let i = 0; i < n; i++) out.push({ type: 'box', name: nm + '_post' + i, mat: RAIL_MAT, center: [x0 + (x1 - x0) * i / (n - 1), y0 + H / 2, z0 + (z1 - z0) * i / (n - 1)], size: [RAIL_POST, H, RAIL_POST], skip: ['bottom'] });
      [y0 + H / 2, y0 + H - RAIL_BAR / 2].forEach((y) => out.push({ type: 'box', name: nm + '_rail', mat: RAIL_MAT, center: [cx, y, cz], size: alongX ? [L, RAIL_BAR, RAIL_BAR] : [RAIL_BAR, RAIL_BAR, L], skip: alongX ? ['e', 'w'] : ['n', 's'] }));
    });
    (E.slopes || []).forEach((q) => out.push({ type: 'mesh', name: 't2_slope_' + q.side, mat: q.mat, verts: q.verts, faces: q.faces }));
    return out;
  }
  X.onBuild.push((W) => {
    if (W.a !== 'huiyao' || !W.A.lay44) return;
    const T2 = W.A.lay80 && (W.A.lay44.terraces || []).find((t) => t.id === 'T2'), E = T2 && T2.edge_treatment;
    if (W.A.lay80 && !(E && E.railings)) return;
    const pieces = W.A.lay80 ? t2Rails(E, T2.level * W.A.lay44.coords.level_h) : PARTS.extra.T2_edge.pieces;
    const T = X.T(), { AT, AE } = atlases(), m = X.phong({ map: X.tx(AT.c), side: T.DoubleSide });
    partMeshes([{ pieces, m4: new T.Matrix4() }], { AT, AE, atlas: m }).forEach((me) => { me.castShadow = true; me.receiveShadow = true; me.userData.t2edge = 1; me.userData.pieces = pieces; W.scene.add(me); });
  });
  X.e3Interior = interior;
  let lastSig = '';
  function sync(C) {
    const W = C.W, was = SH.open; SH.open = inside(W) && !!W.shell.inner;
    if (!SH.open) { closeMenu(); if (SH.hover) hover(null); if (POP.g) popHide(); }
    if (W.shell.inner) syncGoods(W);
    const sig = fadeOthers(W).map((q) => q.id).join();
    if (sig !== lastSig) { lastSig = sig; X.touch(); }
    passThrough(C); place(C); frontFade(C); eye();
    if (V66) readyCheck(C);
    return was !== SH.open;
  }
  X.onLayout.push((C) => { if (C.W.shell && C.W.a === 'huiyao') sync(C); });
  // C-1：學徒立牌跟著朝向轉（換段時才重設）
  function appFig(W) { const m = SH.figs.apprentice; if (!V22 || !m) return; const f = appFace(); if (m.userData.face === f) return; m.userData.face = f; const d = { W: 1, E: 2, N: 3, S: 0 }[f]; m.userData.dir = d; X.setFig(m, d, 0, W.phase === 'night', 'man'); X.touch(); }
  X.onFrame.push(() => { const C = cur(); if (!C) return false; if (SH.open) { appFig(C.W); decorDay(); decorFx(C.W); } const p = C.W.pc.position, s = p.x.toFixed(3) + p.z.toFixed(3) + C.W.tgt.join(); if (s !== SH.pf || SH.eye) { SH.pf = s; sync(C); } return false; });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && SH.menu) { closeMenu(); e.preventDefault(); }
    else if (e.key === 'Escape' && POP.g && (POP.pin || POP.walk)) { popHide(); e.preventDefault(); }
    else if ((e.key === 'v' || e.key === 'V') && SH.open && !(e.target && e.target.closest && e.target.closest('input,textarea'))) { POP.crime = !POP.crime; const C = cur(); if (C) sync(C); }   // V：犯罪視野（視野格＋彈窗的小眼睛）
  });

  // 測試用
  L3._shop = {
    cfg: CFG, data: IN, sfx, state: () => ({ open: SH.open, faded: SH.faded, front: SH.frontFaded, frontA: SH.front && SH.front.mat.opacity, last: SH.last, eye: SH.eye ? SH.eye.names : null, menu: !!SH.menu, walking: !!SH.walking }),
    goods: () => { const C = cur(); return IN.goods.map((g) => { const I = info(g), r = C ? goodRect(C.W, g) : null; return { id: g.id, item: g.item, shown: !!I, price: I && I.price, short: I && I.short, rect: r && [r.x, r.y, r.w, r.h], poly: r && r.poly, sprite: r && r.sprite }; }); },
    sight: (w, t, door) => sight(w, t, door), seenBy: (at, door) => { const C = cur(); return seenBy(C && C.W, at, door); }, witnesses: (at) => { const C = cur(); return witnesses(C && C.W, at); },
    buy, steal, putBack, craftGo, menu: (id) => { const C = cur(); return C && menu(C, IN.goods.find((q) => q.id === id)); }, closeMenu, preview: (id) => { const C = cur(); return C && preview(C.W, IN.goods.find((q) => q.id === id)); },
    hover: (id, pin) => { const g = id ? IN.goods.find((q) => q.id === id) : null; hover(g); if (g) popShow(g, { pin: !!pin }); else popHide(); }, sync: () => { const C = cur(); if (C) sync(C); },
    pop: () => { const t = LAY && LAY.querySelector('.e3s-tag'), on = !!(t && t.style.display === 'block'); return { on, g: on ? POP.g.id : null, pin: POP.pin, walk: POP.walk, side: t && t.dataset.side, rect: on ? [t.offsetLeft, t.offsetTop, t.offsetWidth, t.offsetHeight] : null }; },
    crime: (on) => { POP.crime = !!on; const C = cur(); if (C) sync(C); },
    // 畫面座標（場景左上原點）上最上面那一個點擊框是什麼
    hit: (x, y) => { const C = cur(); if (!C) return null; const r = C.el.querySelector('[data-testid=stage3d]').getBoundingClientRect(), e = document.elementFromPoint(r.left + x, r.top + y); if (!e) return null; const q = e.closest('[data-testid]'); return q && q.getAttribute('data-testid'); },
    figs: () => { const C = cur(); return C ? Object.keys(SH.figs).map((id) => { const h = X.hitOf(X.figRect(C.W, SH.figs[id])); return { id, rect: [h.x, h.y, h.w, h.h] }; }) : []; },
    cellPt: (c, r) => { const C = cur(); return C && X.scr(C.W, ccx(c), FL, ccz(r)); },
    fig: (id) => SH.figs[id],   // v2 大關⑤：提示層要人的 3D 物件（外框遮罩、腳下環、泡泡錨點）
    floorCell: (x, y) => { const C = cur(); return C && floorCell(C.W, x, y); },
    standable, standOf, talk: (id, right) => { const C = cur(); if (C) talk(C, id, right); },   // v2 大關②
    steal66, g2: () => ({ on: G2.on, opt1: G2.opt1 || null, opt2: G2.opt2 || null, lp: G2.lp && { L: G2.lp.L, P: G2.lp.P, half: G2.lp.half, why: G2.lp.why }, pick: G2.pick, walkMs: G2.walkMs, advMs: G2.advMs, advGs: G2.advGs, walked: G2.walked, walkEnd: G2.walkEnd, leaveSus: G2.leaveSus, sus: Object.assign({}, G2.sus), t0: G2.t0 }), g2Pick, g2Open: (id, ids, victim) => { const C = cur(), g = IN.goods.find((q) => q.id === id); const s = seenBy(C.W, pcCell(C.W), 'open'), hits = ids ? witnesses(C.W, pcCell(C.W)).filter((w) => ids.includes(w.id)).map((w) => ({ w, F: 1, r: '看得到' })) : s; return g2Open('steal', { C, g, I2: info(g), hits, victim }); }, g2Reset: () => { G2.used.clear(); G2.sus = {}; G2.qGone = {}; }, susSet: (id, v) => { const C = cur(), w = witnesses(C.W, pcCell(C.W)).find((q) => q.id === id); G2.susW[id] = w; G2.sus[id] = v; delete G2.qGone[id]; G2.susLast = performance.now(); }, qGone: () => Object.assign({}, G2.qGone), inSight: (id) => { const C = cur(), w = witnesses(C.W, pcCell(C.W)).find((q) => q.id === id); return !!(C && w && inSight(C.W, w)); },
    rowOf: (id) => bind()[id],
    decor: () => SH.decor && { loaded: SH.decN || 0, a6: !!SH.a6, calls: 1, tris: SH.decor.m.geometry.attributes.position.count / 3, a1: SH.decor.a1, quads: SH.decor.Q.map((q) => ({ id: q.id, img: q.img, px: DEC[q.img][0], L: q.L, H: q.H, P: q.P.map((v) => v.slice()) })) },
    appFace, appCfg: { P: APP_FACE_P, segMin: APP_SEG_MIN, AL }, pick: (id) => (pickOf(IN.goods.find((q) => q.id === id)) || []).map((q) => q.slice()), taken: () => takenIds().slice(),
    ready: () => SH.ready && Object.assign({}, SH.ready), readyEnd: () => SH.readyEnd, lastD: () => SH.lastD, lastRoll: () => SH.lastRoll, dOf: (id) => { const C = cur(); return C && dOf(C.W, IN.goods.find((q) => q.id === id)); }, leavePlan: (ids, victim) => { const C = cur(); const hits = witnesses(C.W, pcCell(C.W)).filter((w) => ids.includes(w.id)).map((w) => ({ w })); return leavePlan(C.W, hits, victim); },
  };
})();
