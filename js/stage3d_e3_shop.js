/* 《山海錄》第 1 段 B2（只有 ?art=3e、44×36 佈局才生效；&lay=b1 不生效）：石記鐵鋪 GD-05 室內——直接點貨買／偷與屋主視線。
 * 規則原文：docs/design/forge-interior-NOTES-438-480.md（NOTES.md 第 438–480 行）。擺設：data/stage1/gd05-smith-interior.json（TA 86210103）。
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
  const IN = window.SHL_E3_JSON('data/stage1/gd05-smith-interior.json'), CFG = window.SHL_E3_JSON('data/stage1/forge-config.json'); if (!IN || !CFG) return;
  const A = SD.AREA.huiyao, G = () => window.SHL, K = () => window.SHL && window.SHL._k, D = () => window.SHL_DATA;
  const BID = IN.building, FL0 = 0.46, px = (v) => Math.round(v) + 'px', clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const fmt = (t, o) => String(t).replace(/\{(\w+)\}/g, (m, k) => (o[k] === undefined ? m : o[k]));
  let FL = FL0;
  const ccx = (c) => c - 21.5, ccz = (r) => r - 17.5, key = (c, r) => c + ',' + r;
  const cellAt = (x, z) => [Math.floor(x + 22), Math.floor(z + 18)];
  const ROOM = { c0: 31, r0: 21, c1: 35, r1: 24 }, inRoom = (c, r) => c >= ROOM.c0 && c <= ROOM.c1 && r >= ROOM.r0 && r <= ROOM.r1;
  const FURN = {}; IN.furniture.forEach((f) => f.cells_grid.forEach((q) => (FURN[key(q[0], q[1])] = f)));
  const STAND = new Set(IN.walk.cells.map(([i, j]) => key(31 + i, 21 + j)));
  const DOOR = IN.door.cell_grid, WIN = IN.window.cell_grid, WOUT = IN.window.outside_grid;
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
    if (w.out === 'window' && vx !== 0) { const zc = ez + vz * ((5 - ex) / vx); if (Math.floor(zc) === 3) halves.add('東窗'); else full.add('東牆'); }
    if (w.out === 'door') {
      const xc = ex + vx * (vz ? (4 - ez) / vz : 1e9);
      if (!(xc >= 2 && xc <= 3)) full.add('南牆'); else if (door === 'closed') full.add('門（關）');
      else if (door === 'half') { if (Math.abs(xc - 2.5) <= S.slit_w / 2) halves.add('門縫（半開）'); else full.add('門片（半開，縫外）'); }
    }
    if (full.size) return { r: '全擋', F: 0, by: [...full].sort() };
    const F = Math.round(Fc * Math.pow(S.half_mul, Math.min(halves.size, S.max_half)) * 1000) / 1000;
    return { r: halves.size ? '半擋' : '看得到', F, by: [...halves].sort() };
  }
  // 現在有哪些目擊者（掌櫃、學徒一直在；窗外、門外的路人照時辰——佔位）
  function witnesses(W, at) {
    const C = CFG.witness, ph = (W && W.phase) || 'day', out = [], np = D() && D().NPCS.np_shigan;
    const kp = Object.assign({ id: 'keeper', name: (np && np.name) || C.keeper.label }, C.keeper);
    if (at && C.keeper.alt_cells.some((q) => q[0] === at[0] && q[1] === at[1])) kp.face = C.keeper.face_alt;   // 接客時面南（佔位：你站在櫃前兩格）
    out.push(kp, Object.assign({ id: 'apprentice', name: C.apprentice.label }, C.apprentice));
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
  function interior(W, S) {
    FL = S.fl || FL0;
    const T = X.T(), G0 = new T.Group(), o = IN.coords.world_origin, wl = IN.coords.wall_thickness, B0 = S.B0, hk = W.htK || 1, wallTop = B0.h * hk;
    const inU = { value: new T.Vector4(o[0] + IN.lights[0].pos_local[0], FL + IN.lights[0].pos_local[1], o[2] + IN.lights[0].pos_local[2], 0) };
    const noCut = { value: 0 }, mk = (q) => { const m = X.phong(q); m.userData.uIn = inU; m.userData.uCutOn = noCut; return m; };   // 室內零件不吃「主角被擋」的淡出圈（不然地板會被挖掉）
    const plank = mk({ map: X.rep('timber', W.pal) }), wall = mk({ color: 0x6a5e50 }), brick = mk({ map: X.rep('brick', W.pal) }), iron = mk({ color: 0x2c2e32 }), wood = mk({ map: X.rep('timber', W.pal), color: 0xb09070 });
    const x0 = o[0] + wl, x1 = o[0] + 5 - wl, z0 = o[2] + wl, z1 = o[2] + 4;
    const fl = X.mesh(new T.PlaneGeometry(x1 - x0, z1 - z0), plank, false, true); fl.rotation.x = -Math.PI / 2; fl.position.set((x0 + x1) / 2, FL + 0.004, (z0 + z1) / 2); G0.add(fl);
    const wn = X.mesh(new T.PlaneGeometry(x1 - x0, wallTop - FL), wall, false, true); wn.position.set((x0 + x1) / 2, FL + (wallTop - FL) / 2, z0); G0.add(wn);
    const ww = X.mesh(new T.PlaneGeometry(z1 - z0, wallTop - FL), wall, false, true); ww.rotation.y = Math.PI / 2; ww.position.set(x0, FL + (wallTop - FL) / 2, (z0 + z1) / 2); G0.add(ww);
    const bx = (f, w, h, d, cx, y, cz, m) => X.blk(G0, w, h, d, cx, FL + y, cz, m, false);
    IN.furniture.forEach((f) => {
      const b = f.box_local, X0 = o[0] + b.x0, X1 = o[0] + b.x1, Z0 = o[2] + b.z0, Z1 = o[2] + b.z1, w = X1 - X0, d = Z1 - Z0, cx = (X0 + X1) / 2, cz = (Z0 + Z1) / 2, H = f.height;
      if (f.id === 'F') { bx(f, w, 0.95, d, cx, 0.475, cz, brick); bx(f, w * 0.62, H - 0.95, d * 0.62, cx - w * 0.1, 0.95 + (H - 0.95) / 2, cz - d * 0.1, brick); }
      else if (f.id === 'A') { bx(f, 0.34, 0.35, 0.3, cx, 0.175, cz, wood); bx(f, w, 0.2, d, cx, 0.45, cz, iron); }
      else if (f.id === 'M' || f.id === 'W') {   // 貨架：只有後柱（靠牆那一邊）；層板頂照 JSON 備註
        const tops = f.id === 'M' ? [0.34, 1.17, 2.0] : [0.36, 1.34];
        [Z0 + 0.05, Z1 - 0.05].forEach((z) => bx(f, 0.08, H, 0.08, X0 + 0.04, H / 2, z, wood));
        tops.forEach((t) => bx(f, w, 0.09, d, cx, t - 0.045, cz, wood));
      } else if (f.id === 'C') { bx(f, w, H, d, cx, H / 2, cz, wood); bx(f, w + 0.04, 0.05, d + 0.04, cx, H - 0.025, cz, iron); }
      else if (f.id === 'Q') { const m = X.mesh(new T.CylinderGeometry(0.28, 0.25, H, 8), wood, false); m.position.set(cx, FL + H / 2, cz); G0.add(m); }
      else bx(f, w, H, d, cx, H / 2, cz, wood);
    });
    const G = X.bake(G0);
    // 爐口（亮）：自己一片（會跳的火）
    const fm = mk({ color: 0x3a1408, emissive: new T.Color(0xff6a20), emissiveIntensity: 1 }), F = IN.furniture[0], b = F.box_local;
    const mouth = X.mesh(new T.PlaneGeometry(0.42, 0.26), fm, false, false); mouth.position.set(o[0] + (b.x0 + b.x1) / 2, FL + 0.42, o[2] + b.z1 + 0.012); G.add(mouth); W.fires.push(fm);
    // 貨品：一批（InstancedMesh；圖集 128×16，每格 16×16 一種物品圖示）
    const kinds = Object.keys(CFG.goods_kind), at = SD.art.cnv(16 * kinds.length, 16), ag = at.getContext('2d');
    kinds.forEach((k, i) => ag.drawImage(iconCanvas(D().BASES[CFG.goods_kind[k]].ic), i * 16, 0));
    const tex = X.tx(at), gm = X.phong({ map: tex, alphaTest: 0.5, side: T.DoubleSide, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.35 });   // 室內暗：貨品自己亮一點，讀得出來 gm.defines = { SHL_INST: 1 }; gm.customProgramCacheKey = () => 'shl3d-lit-inst'; gm.userData.uIn = inU; gm.userData.uCutOn = { value: 0 };
    const sz = IN.goods[0].size_units[1], pg = new T.PlaneGeometry(sz, sz); pg.translate(0, sz / 2, 0);
    const im = new T.InstancedMesh(pg, gm, IN.goods.length), uv = new T.InstancedBufferAttribute(new Float32Array(IN.goods.length * 4), 4); pg.setAttribute('uvR', uv);
    im.castShadow = false; im.receiveShadow = false; im.frustumCulled = false; G.add(im);
    IN.goods.forEach((g, i) => { const k = kinds.indexOf(g.item); uv.setXYZW(i, k / kinds.length, 0, 1 / kinds.length, 1); });
    SH.im = im; SH.kinds = kinds;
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
  function bind() {
    const R = rows(), used = new Set(), out = {};
    IN.goods.forEach((g) => { const base = CFG.goods_kind[g.item], i = R.findIndex((r, j) => !used.has(j) && r.stock > 0 && r.it.k === 'eq' && r.it.eq.base === base); if (i >= 0) { used.add(i); out[g.id] = R[i]; } });
    return out;
  }
  function info(g) {
    const row = bind()[g.id]; if (!row) return null;
    const price = withShop(() => G().buyPrice(row)), silver = G().state.silver;
    return { id: g.id, name: row.it.eq.name, item: g.item, price, short: Math.max(0, price - silver), row };
  }
  function syncGoods(W) {
    const im = SH.im; if (!im) return; const T = X.T(), o = new T.Object3D(), B = bind(), yw = W.A.cam.yaw || 0;
    IN.goods.forEach((g, i) => {
      const a = g.anchor_world, f = SH.fadeK[g.id], s = !B[g.id] ? 0 : f === undefined ? 1 : f;
      o.position.set(a[0], FL + a[1], a[2]); o.rotation.set(0, yw, 0); o.scale.setScalar(Math.max(1e-4, s)); o.updateMatrix(); im.setMatrixAt(i, o.matrix);
    });
    im.instanceMatrix.needsUpdate = true;
  }
  // 屋裡的人：掌櫃、學徒（畫在人的那一批）
  function people(W) {
    const C = CFG.witness, np = D().NPCS.np_shigan, v = SD.FIGV[np && np.fig] || 'man', dirOf = { W: 1, E: 2, N: 3, S: 0 };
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
    LAY.addEventListener('pointermove', move); LAY.addEventListener('pointerleave', () => hover(null));
    return LAY;
  }
  const rectAt = (W, x, y, z, w, h) => { const p = X.scr(W, x, y, z); return { x: p[0] - w / 2, y: p[1] - h / 2, w, h, cx: p[0], cy: p[1] }; };
  function goodRect(W, g) { const a = g.anchor_world, s = IN.goods[0].size_units[1]; return rectAt(W, a[0], FL + a[1] + s / 2, a[2], 32, 32); }
  function cellPoly(W, c, r) { return [[c - 22, r - 18], [c - 21, r - 18], [c - 21, r - 17], [c - 22, r - 17]].map((q) => X.scr(W, q[0], FL, q[1])); }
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
    IN.goods.forEach((g) => { const e = L.querySelector('[data-testid="good-' + g.id + '"]'), r = goodRect(W, g); X.box(e, r.x, r.y, 32, 32); e.style.display = B[g.id] ? '' : 'none'; e.dataset.short = (info(g) || {}).short || 0; });
    Object.keys(SH.figs).forEach((id) => { const m = SH.figs[id], h = X.hitOf(X.figRect(W, m)); X.box(L.querySelector('[data-testid="shopnpc-' + id + '"]'), h.x, h.y, h.w, h.h); });
    if (SH.hover) tag(W, SH.hover.g, SH.hover.mode);
  }
  // 名牌：名稱、價格（買不起：朱色＋差 N 文）；離超過 1 格：第二行「先走過去」、目標格畫虛線
  function tag(W, g, mode) {
    const L = LAY, t = L.querySelector('.e3s-tag'), tg = L.querySelector('.e3s-target'), I = info(g);
    if (!I) { t.style.display = 'none'; tg.style.display = 'none'; return; }
    const r = goodRect(W, g), plan = planFor(W, g), far = plan && plan.path.length > 1;
    const D0 = D().BASES[CFG.goods_kind[g.item]], detail = mode === 'look' ? '<div class="e3s-card">' + [D0.dmg ? '傷害 ' + D0.dmg.join('–') : '', D0.armor ? '護甲 ' + D0.armor : '', D0.wt ? '重 ' + D0.wt : ''].filter(Boolean).join('　') + '</div>' : '';
    t.innerHTML = '<b>' + I.name + '</b> <span class="e3s-price' + (I.short ? ' short' : '') + '" data-testid="e3-price">' + I.price + ' 兩' + (I.short ? '　' + fmt(CFG.text.short, { n: I.short }) : '') + '</span>' + (far ? '<div class="e3s-go">' + CFG.text.walk_first + '</div>' : '') + detail;
    t.style.display = 'block'; t.style.left = px(r.cx); t.style.top = px(r.y - 4);
    if (far) { const q = plan.path[plan.path.length - 1], P = cellPoly(W, q[0], q[1]), x0 = Math.min(...P.map((p) => p[0])), y0 = Math.min(...P.map((p) => p[1]));
      tg.style.display = 'block'; X.box(tg, x0, y0); tg.querySelector('polygon').setAttribute('points', P.map((p) => (p[0] - x0).toFixed(1) + ',' + (p[1] - y0).toFixed(1)).join(' ')); tg.dataset.cell = q.join(','); }
    else tg.style.display = 'none';
  }
  function hover(g, mode) { SH.hover = g ? { g, mode } : null; const C = cur(); if (!C || !LAY) return; LAY.querySelectorAll('.e3s-good').forEach((e) => e.classList.toggle('hl', !!g && e.dataset.v === g.id)); if (g) tag(C.W, g, mode); else { LAY.querySelector('.e3s-tag').style.display = 'none'; LAY.querySelector('.e3s-target').style.display = 'none'; } }
  function move(ev) { if (SH.menu) return; const e = ev.target.closest('.e3s-good'); const g = e && IN.goods.find((q) => q.id === e.dataset.v); if ((SH.hover && SH.hover.g) !== g) hover(g); }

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
    const c = pcCell(W), from = inRoom(c[0], c[1]) ? c : DOOR, path = bfs(from, goals); if (!path) return null;
    return { path, pts: (inRoom(c[0], c[1]) ? [] : [[W.pc.position.x, W.pc.position.z]]).concat(path.map((q) => [ccx(q[0]), ccz(q[1])])) };
  }
  const planFor = (W, g) => planTo(W, g.pick_cells_grid);
  function walk(plan, then) {
    const C = cur(); if (!C) return;
    const W = C.W, done = () => { const q = plan.pts[plan.pts.length - 1]; W.pcAt = { loc: C.S.loc, p: q }; then(); };
    if (plan.path.length <= 1 || !S3.fx) { const q = plan.pts[plan.pts.length - 1]; W.pc.position.set(q[0], FL, q[1]); W.pcAt = { loc: C.S.loc, p: q }; X.redraw(); then(); return; }
    let len = 0; for (let i = 1; i < plan.pts.length; i++) len += Math.hypot(plan.pts[i][0] - plan.pts[i - 1][0], plan.pts[i][1] - plan.pts[i - 1][1]);
    SH.walking = true; X.walkPts(plan.pts, clamp(len * 0.28, 0.3, 2.0), () => { SH.walking = false; done(); }, () => { SH.walking = false; W.pcAt = { loc: C.S.loc, p: [W.pc.position.x, W.pc.position.z] }; note('取消了。'); const k = K(); if (k) k.emit(); });
  }

  // ================== 點擊（優先序：人 → 貨品 → 架子／櫃檯 → 腳下格） ==================
  function down(ev) {
    const C = cur(); if (!C || !SH.open) return;
    const t = ev.target, right = ev.button === 2;
    if (t.closest('.e3s-menu')) return;
    closeMenu();
    const npc = t.closest('.e3s-npc'), gd = t.closest('.e3s-good'), fu = t.closest('.e3s-furn'), fl = t.closest('.e3s-floor');
    if (!npc && !gd && !fu && !fl) return;
    ev.preventDefault(); ev.stopPropagation();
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
    note(who + '：「' + (id === 'keeper' ? '看中什麼直接拿起來看，價錢寫在上面。' : '師傅在櫃後，要買找他。') + '」');
    const k = K(); if (k) k.emit();
  }
  function note(t, cls) { const k = K(); if (k) k.log(t, cls); SH.log.push(t); }

  // ================== 買 ==================
  function shake(id) { const e = LAY && LAY.querySelector('[data-testid="good-' + id + '"]'); const t = LAY && LAY.querySelector('.e3s-tag'); [e, t].forEach((q) => { if (!q) return; q.classList.remove('shake'); void q.offsetWidth; q.classList.add('shake'); setTimeout(() => q.classList.remove('shake'), CFG.ms.shake); }); }
  function buy(id) {
    const C = cur(), g = IN.goods.find((q) => q.id === id), I = g && info(g); if (!C || !I) return { ok: false, why: 'none' };
    if (I.short > 0) { hover(g); shake(id); return { ok: false, why: 'short', short: I.short }; }   // 買不起：不走路、不扣錢，名牌搖一下
    const plan = planFor(C.W, g); if (!plan) return { ok: false, why: 'path' };
    const go = () => {
      const I2 = info(g); if (!I2) return;
      const r0 = goodRect(C.W, g), s0 = G().state.silver, n0 = rows().length;
      withShop((S) => { S.trade = { mode: 'buy', idx: rows().indexOf(I2.row), qty: 1 }; G().buy(); });
      const ok = rows().length < n0 && G().state.silver < s0;
      if (ok) { emitSfx(CFG.sfx.buy, CFG.sfx.buy_vol); fly(C, g, r0); SH.last = { kind: 'buy', id, ok: true, cost: s0 - G().state.silver }; }
      K().emit();
      if (ok) coin(s0 - G().state.silver);
    };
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
    const e = document.createElement('canvas'); e.width = 16; e.height = 16; e.className = 'e3s-fly'; e.getContext('2d').drawImage(iconCanvas(D().BASES[CFG.goods_kind[g.item]].ic), 0, 0);
    e.style.left = px(er.left + r.x); e.style.top = px(er.top + r.y); document.body.appendChild(e);
    requestAnimationFrame(() => { e.style.transition = 'left ' + CFG.ms.fly + 'ms ease-in, top ' + CFG.ms.fly + 'ms ease-in, opacity ' + CFG.ms.fly + 'ms'; e.style.left = px(to.left + to.width / 2 - 16); e.style.top = px(to.top + 20); e.style.opacity = '0.4'; });
    setTimeout(() => e.remove(), CFG.ms.fly + 60);
  }

  // ================== 偷 ==================
  // 偷從哪一格下手：可點的站格裡被看見最少的那一格（一樣就近）；預先提示照這一格算
  function stealFrom(W, g) {
    const door = (W.shell && W.shell.door) || 'open', c = pcCell(W), sc = (q) => seenBy(W, q, door).reduce((t, x) => t + x.F, 0);
    const L = g.pick_cells_grid.map((q) => ({ q, s: sc(q), d: Math.abs(q[0] - c[0]) + Math.abs(q[1] - c[1]) })).sort((a, b) => a.s - b.s || a.d - b.d);
    return L.length ? L[0].q : null;
  }
  function preview(W, g) {
    const at = stealFrom(W, g); if (!at) return { text: CFG.text.steal_none, who: [] };
    const s = seenBy(W, at, (W.shell && W.shell.door) || 'open'), sure = s.filter((q) => inRoom(q.w.cell[0], q.w.cell[1])), maybe = s.filter((q) => !inRoom(q.w.cell[0], q.w.cell[1]));
    const nm = (L) => L.map((q) => q.w.label + (inRoom(q.w.cell[0], q.w.cell[1]) ? '' : '（' + q.w.where + '）')).join('、');
    const text = sure.length ? fmt(CFG.text.steal_seen, { who: nm(sure) }) : maybe.length ? fmt(CFG.text.steal_maybe, { who: maybe.map((q) => q.w.where.replace(/外$/, '外') + q.w.label).join('、') }) : CFG.text.steal_none;
    return { text, at, who: s.map((q) => ({ id: q.w.id, label: q.w.label, where: q.w.where, F: q.F, r: q.r })) };
  }
  function steal(id) {
    const C = cur(), g = IN.goods.find((q) => q.id === id), I = g && info(g); if (!C || !I) return { ok: false, why: 'none' };
    if (SH.held && !SH.held.done) return { ok: false, why: 'held' };
    SH.eye = null; eye();   // 新的一次：上一次的紅眼收掉（沒人看見就不跳警示）
    const plan = planTo(C.W, [stealFrom(C.W, g)]); if (!plan) return { ok: false, why: 'path' };
    walk(plan, () => {
      const W = C.W, at = pcCell(W), s = seenBy(W, at, (W.shell && W.shell.door) || 'open'), I2 = info(g); if (!I2) return;
      if (s.length) return caught(C, g, I2, s);
      if (Math.random() >= CFG.steal.ok_rate) { note('手一滑，沒拿到' + I2.name + '。'); SH.last = { kind: 'steal', id, ok: false, seen: [] }; K().emit(); return; }
      const it = I2.row.it; if (!K().canAdd(it)) { note('行囊放不下。', 'bad'); K().emit(); return; }
      SH.fadeK[g.id] = 1; const t0 = performance.now();
      const fade = () => { const u = clamp((performance.now() - t0) / CFG.ms.fade, 0, 1); SH.fadeK[g.id] = 1 - u; syncGoods(W); X.redraw(); if (u < 1 && S3.fx) requestAnimationFrame(fade); else finish(); };
      const finish = () => { delete SH.fadeK[g.id]; K().addItem(it); const R = rows(), i = R.indexOf(I2.row); if (i >= 0) R.splice(i, 1); note('偷到' + I2.name + '（沒人看見）。'); emitSfx(CFG.sfx.steal, CFG.sfx.steal_vol); SH.last = { kind: 'steal', id, ok: true, seen: [] }; K().commit(); };
      fade();
    });
    return { ok: true, walk: plan.path.length > 1 };
  }
  // 被看見：「！」、紅暈、HUD 眼睛轉紅、日誌寫誰從哪裡看到；suspect_ms 內放回只算起疑
  function caught(C, g, I, s) {
    const W = C.W, who = s.map((q) => q.w.label + '（' + q.w.where + '）'), L = ensure(C);
    emitSfx(CFG.sfx.seen, 1);
    s.forEach((q) => { const p = X.scr(W, ccx(q.w.cell[0]), FL + 1.75, ccz(q.w.cell[1])), e = el('div', 'e3s-bang', 'e3-bang', '！'); e.style.left = px(p[0] - 16); e.style.top = px(p[1] - 32); L.appendChild(e); setTimeout(() => e.remove(), 1800); });
    const f = L.querySelector('.e3s-flash'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); setTimeout(() => f.classList.remove('on'), CFG.ms.flash);
    SH.eye = { names: who, until: performance.now() + CFG.ms.eye }; eye();
    note(fmt(CFG.text.seen_log, { who: who.join('、') }), 'bad');
    const r = goodRect(W, g), pb = el('button', 'e3s-put', 'e3-putback', CFG.text.put_back); pb.style.left = px(r.cx - 24); pb.style.top = px(r.y + 34); L.appendChild(pb);
    const held = SH.held = { id: g.id, t: performance.now(), who, done: false };
    const fine = () => { if (held.done) return; held.done = true; pb.remove(); const S = G().state, n = Math.min(S.silver, CFG.steal.penalty.fine); S.silver -= n; note('東西被按住了，罰 ' + n + ' 文（佔位罰則）。', 'bad'); SH.last = { kind: 'steal', id: g.id, ok: false, seen: who, fine: n }; K().commit(); };
    pb.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); putBack(); });
    held.timer = setTimeout(fine, CFG.steal.suspect_ms); held.fine = fine;
    SH.last = { kind: 'steal', id: g.id, ok: false, seen: who, pending: true };
    return { seen: who };
  }
  function putBack() {
    const h = SH.held; if (!h || h.done) return false;
    if (performance.now() - h.t > CFG.steal.suspect_ms) { h.fine(); return false; }
    clearTimeout(h.timer); h.done = true; const b = LAY && LAY.querySelector('[data-testid=e3-putback]'); if (b) b.remove();
    note(h.who.join('、') + '起了疑心，盯著你把東西放回去。'); SH.last = { kind: 'steal', id: h.id, ok: false, seen: h.who, suspect: true }; K().emit(); return true;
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
      '<button data-a="steal" data-testid="e3-menu-steal">' + pv.text + '</button><button data-a="look">檢視</button>';
    m.style.left = px(r.cx + 20); m.style.top = px(r.y); L.appendChild(m); SH.menu = { g, el: m, pv };
    m.addEventListener('pointerdown', (e) => {
      const b = e.target.closest('button'); e.preventDefault(); e.stopPropagation(); if (!b) return;
      const a = b.dataset.a; if (a === 'buy' && b.disabled) return;
      closeMenu(); if (a === 'buy') buy(g.id); else if (a === 'steal') steal(g.id); else hover(g, 'look');
    });
    hover(g);
    return { text: pv.text, who: pv.who, buy: !I.short };
  }
  function closeMenu() { if (SH.menu) { SH.menu.el.remove(); SH.menu = null; } }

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
    if (inside(W) && on.length < 2) { const o = IN.coords.world_origin; on.push({ id: 'front', r: [o[0] - 0.5, o[2] - 0.5, o[0] + 7.5, o[2] + 6.5], y: 0.6, k: 1 - CFG.fade_other.alpha }); }   // 室內零件不吃這個（uCutOn＝0）
    X.fade(on[0], on[1]); SH.faded = on.map((q) => q.id).filter((id) => id !== 'front');
    return on;
  }
  function passThrough(C) {
    const W = C.W, S = W.shell, k = (id) => (id === BID ? (S ? S.k.value : 0) : SH.faded && SH.faded.includes(id) ? 1 - CFG.fade_other.alpha : 0);
    Object.keys(W.A.blds).forEach((id) => { const e = C.el.querySelector('[data-testid="bld-' + id + '"]'); if (e) e.classList.toggle('e3-pass', 1 - k(id) < 0.5); });   // 透明度 <0.5：點擊穿透
    const pc = C.el.querySelector('.lc-pc'); if (pc) pc.classList.toggle('e3-pass', SH.open);   // 屋裡：主角自己的框不接點擊（TA Q-U7）
  }

  // ================== 接上 ==================
  X.e3Interior = interior;
  let lastSig = '';
  function sync(C) {
    const W = C.W, was = SH.open; SH.open = inside(W) && !!W.shell.inner;
    if (!SH.open) { closeMenu(); if (SH.hover) hover(null); }
    if (W.shell.inner) syncGoods(W);
    const sig = fadeOthers(W).map((q) => q.id).join();
    if (sig !== lastSig) { lastSig = sig; X.touch(); }
    passThrough(C); place(C); eye();
    return was !== SH.open;
  }
  X.onLayout.push((C) => { if (C.W.shell && C.W.a === 'huiyao') sync(C); });
  X.onFrame.push(() => { const C = cur(); if (!C) return false; const p = C.W.pc.position, s = p.x.toFixed(3) + p.z.toFixed(3) + C.W.tgt.join(); if (s !== SH.pf || SH.eye) { SH.pf = s; sync(C); } return false; });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && SH.menu) { closeMenu(); e.preventDefault(); } });

  // 測試用
  L3._shop = {
    cfg: CFG, data: IN, sfx, state: () => ({ open: SH.open, faded: SH.faded, last: SH.last, eye: SH.eye ? SH.eye.names : null, menu: !!SH.menu, walking: !!SH.walking }),
    goods: () => { const C = cur(); return IN.goods.map((g) => { const I = info(g), r = C ? goodRect(C.W, g) : null; return { id: g.id, item: g.item, shown: !!I, price: I && I.price, short: I && I.short, rect: r && [r.x, r.y, 32, 32] }; }); },
    sight: (w, t, door) => sight(w, t, door), seenBy: (at, door) => { const C = cur(); return seenBy(C && C.W, at, door); }, witnesses: (at) => { const C = cur(); return witnesses(C && C.W, at); },
    buy, steal, putBack, menu: (id) => { const C = cur(); return C && menu(C, IN.goods.find((q) => q.id === id)); }, closeMenu, preview: (id) => { const C = cur(); return C && preview(C.W, IN.goods.find((q) => q.id === id)); },
    hover: (id, mode) => hover(id ? IN.goods.find((q) => q.id === id) : null, mode), sync: () => { const C = cur(); if (C) sync(C); },
    // 畫面座標（場景左上原點）上最上面那一個點擊框是什麼
    hit: (x, y) => { const C = cur(); if (!C) return null; const r = C.el.querySelector('[data-testid=stage3d]').getBoundingClientRect(), e = document.elementFromPoint(r.left + x, r.top + y); if (!e) return null; const q = e.closest('[data-testid]'); return q && q.getAttribute('data-testid'); },
    figs: () => { const C = cur(); return C ? Object.keys(SH.figs).map((id) => { const h = X.hitOf(X.figRect(C.W, SH.figs[id])); return { id, rect: [h.x, h.y, h.w, h.h] }; }) : []; },
    cellPt: (c, r) => { const C = cur(); return C && X.scr(C.W, ccx(c), FL, ccz(r)); },
    floorCell: (x, y) => { const C = cur(); return C && floorCell(C.W, x, y); },
  };
})();
