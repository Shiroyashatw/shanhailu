/* 《山海錄》第 1 段 B1（只有網址帶 ?art=3e 才載入，見 index.html）：灰窯鎮正交鏡頭下——
 * ・石記鐵鋪 hy_smith（GD-05）掀頂：主角走進去，屋頂與近側牆（前牆、東牆）高過 0.54 的部分用 4×4 網點淡出（著色器在 js/ui_local3d.js LIT_E3，這裡只給這一棟的材質數值）。
 * ・門的視覺三態：關 0°／半開 50°／開 100°（門片往外轉；只做視覺，不做互動、買賣、偷）。主角離門 >2.5＝關、1.0–2.5＝半開、≤1.0 或在屋裡＝開；打烊＝關。
 * ・室內（佔位）：主角走近（離門 4 以內）才造——木地板、北牆與西牆的內面、爐（亮）、砧、貨架框；室內燈（半徑 2）只照室內零件，不漏到外面。
 * ・點鐵鋪：主角在外面＝穿過門走進屋裡（不開面板）；在屋裡再點一次＝照原本開石記鐵鋪的面板（買賣仍走面板；直接點貨是 B2）。
 * ・階地模組 terrace：高度表（每格一個高度，0＝不墊）→ 一個 mesh（頂面一組、側面一組材質）。可重用；灰窯鎮先在星旗後方放一處測試（最終位置等佈局）。
 * 假設（待 TA／UIUX）：門片往外開；淡出 0.25 秒；鏡頭夹邊範圍 camBox；室內零件的大小與位置；階地位置與高度。 */
'use strict';

(function () {
  const L3 = window.SHL_LOCAL3D, X = L3 && L3._x, SD = window.SHL_STAGE3D_DATA, S3 = window.SHL_STAGE3D;
  if (!X || !X.E3 || !SD) return;
  const A = SD.AREA.huiyao, ART = SD.art, K = () => window.SHL && window.SHL._k;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // 鏡頭中心可以到的範圍（世界 x0, z0, x1, z1；假設：柵內再往外 1.4，44×36 佈局定了再改）
  if (!A.lay44) A.camBox = [-12, -9.5, 12, 8.5];   // B2：44×36 佈局的夹邊在 js/stage3d_e3_town.js
  // 階地測試：酒旗（4.6, -5.0）後方、上窯場小路西側（鎮衙東牆外）。高度表一列一列從北往南，三階往街降（假設：位置與高度等佈局）
  if (!A.lay44) A.terrace = [{ x0: 2.35, z0: -7.6, cell: 0.25, h: [[0.9, 0.9, 0.9], [0.9, 0.9, 0.9], [0.6, 0.6, 0.6], [0.6, 0.6, 0.6], [0.3, 0.3, 0.3]] }];
  const WALL = 0.375, CUTY = 0.54, FADE = 0.25;   // 牆厚、近側牆切到多高、淡出幾秒
  const DOOR = { closed: 0, half: 50, open: 100 };

  // ---------- 階地 ----------
  function terrace(W, t) {
    const T = X.T(), n = t.h.length, m = t.h[0].length, c = t.cell, P = { top: [], side: [] };
    const at = (i, j) => (i < 0 || j < 0 || i >= n || j >= m ? 0 : t.h[i][j] || 0);
    const quad = (L, a, b, cc, d, nx, ny, nz, uv) => L.push([a, b, cc, d, [nx, ny, nz], uv]);
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
      const h = at(i, j); if (!h) continue;
      const x0 = t.x0 + j * c, x1 = x0 + c, z0 = t.z0 + i * c, z1 = z0 + c;
      quad(P.top, [x0, h, z1], [x1, h, z1], [x1, h, z0], [x0, h, z0], 0, 1, 0, 'xz');
      [[i + 1, j, [x0, z1], [x1, z1], 0, 1], [i - 1, j, [x1, z0], [x0, z0], 0, -1], [i, j + 1, [x1, z1], [x1, z0], 1, 0], [i, j - 1, [x0, z0], [x0, z1], -1, 0]].forEach(([a, b, p, q, nx, nz]) => {
        const lo = at(a, b); if (lo >= h) return;
        quad(P.side, [p[0], lo, p[1]], [q[0], lo, q[1]], [q[0], h, q[1]], [p[0], h, p[1]], nx, 0, nz, nx ? 'zy' : 'xy');
      });
    }
    const pos = [], nrm = [], uv = [], idx = [], g = new T.BufferGeometry();
    let k = 0;
    ['top', 'side'].forEach((key, gi) => {
      const s0 = idx.length;
      P[key].forEach(([a, b, cc, d, nn, ax]) => {
        [a, b, cc, d].forEach((p) => { pos.push(p[0], p[1], p[2]); nrm.push(nn[0], nn[1], nn[2]); uv.push(ax === 'zy' ? p[2] / 2 : p[0] / 2, ax === 'xz' ? -p[2] / 2 : p[1] / 2); });
        idx.push(k, k + 1, k + 2, k, k + 2, k + 3); k += 4;
      });
      g.addGroup(s0, idx.length - s0, gi);
    });
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nrm, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    const top = X.matC(W, 'terrTop', () => X.phong({ map: X.rep('ash', W.pal) })), side = X.matC(W, 'terrSide', () => X.phong({ map: X.rep('stone', W.pal) }));
    const me = X.mesh(g, [top, side]); me.userData.terrace = 1; return me;
  }
  X.terrace = terrace;

  // ---------- 石記鐵鋪：掀頂、門、室內 ----------
  function shell(W, id, g) {
    const B0 = W.A.blds[id], hk = W.htK || 1, T = X.T(), wallTop = B0.h * hk;
    const zF = B0.z + B0.d / 2 - X.INSET;   // 前牆面
    const S = W.shell = { id, B0, k: { value: 0 }, want: 0, door: 'closed', ang: 0, inner: null, zF,
      rect: [B0.x - B0.w / 2, B0.z - B0.d / 2, B0.x + B0.w / 2, zF],   // 屋子的地面範圍（在裡面＝掀頂）
      inside: [B0.x - B0.w / 2 + WALL + 0.2, B0.z - B0.d / 2 + WALL + 0.25, B0.x + B0.w / 2 - WALL - 0.2, zF - WALL - 0.1] };
    const cb = { value: new T.Vector4(B0.x + B0.w / 2 - WALL, zF - WALL, wallTop - 0.18, CUTY) };
    const mats = new Set(); g.traverse((m) => { if (m.isMesh) (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => mats.add(x)); });
    mats.forEach((mt) => { mt.userData.uCutB = cb; mt.userData.uCutK = S.k; });
    // 門：門洞（暗）＋門片（以左緣為軸往外轉）。大小照立面上畫的那扇門（js/stage3d_data.js openings），跟著房子加高
    const q = ART.openings(X.styled(B0, W.St, 0), 'front').find((o) => o.k === 'door');
    const dw = q.w, dh = q.h * hk, dx = B0.x + q.x;
    const hole = new T.Mesh(new T.PlaneGeometry(dw, dh), new T.MeshBasicMaterial({ color: X.sun ? 0x3a2c20 : 0x0c0806 })); hole.position.set(dx, dh / 2, zF + 0.012); hole.visible = false; W.scene.add(hole);   // v2 前置 2（E4）：門洞不再近黑（掀頂時看得到屋裡，門洞只剩門檻上那一條）
    const leafM = X.phong({ map: X.rep('timber', W.pal) }), piv = new T.Group(); piv.position.set(dx - dw / 2, 0, zF + 0.03);
    const leaf = X.blk(piv, dw, dh, 0.05, dw / 2, dh / 2, 0.025, leafM, false);
    if (X.sun) { const uv = leaf.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, -uv.getX(i)); }   // E4：門片貼圖左右鏡像（照門軸在西）
    const cap = X.sun ? X.blk(piv, dw + 0.02, 0.05, 0.08, dw / 2, dh, 0.025, X.phong({ color: 0xaea48f }), false) : null; if (cap) cap.visible = false;   // E4：掀頂時削到 0.54，頂面牆帽 #aea48f
    X.blk(piv, dw + 0.02, 0.06, 0.07, dw / 2, dh * 0.25, 0.05, X.matC(W, 'dark2', () => X.phong({ color: 0x2a1e14 })), false); X.blk(piv, dw + 0.02, 0.06, 0.07, dw / 2, dh * 0.75, 0.05, W.mats.dark2, false);
    W.scene.add(piv);
    Object.assign(S, { hole, piv, cap, dh, dw, dx, doorAt: [dx, zF + 0.55], inPt: [dx, (S.inside[1] + S.inside[3]) / 2] });
    if (W.A.lay44) { S.inside = [B0.x - B0.w / 2 + WALL, B0.z - B0.d / 2 + WALL, B0.x + B0.w / 2 - WALL, zF - 0.05]; S.inPt = [dx, S.inside[3] - 1.5]; }   // B2：室內格到牆內面（門格算室內）；走進來站在門內第二格
    // 屋裡的地板比勒腳高（勒腳的頂面在 0.32）：主角站在屋裡就站在地板上
    S.fl = W.A.lay44 ? 0.32 * hk + 0.012 : 0.34;   // B2：勒腳（0.32）跟著房子加高到 0.448，地板要在它上面
    W.A.levels = (W.A.levels || []).filter((q) => !q.smith).concat([{ r: S.inside, h: S.fl, smith: 1 }]);   // B2：每次造景只留一份（原本重建一次多一層，地板跟平台頂面打架）
  }
  X.shell = { hy_smith: shell };

  function interior(W, S) {
    if (X.e3Interior) return X.e3Interior(W, S);   // B2：照 data/stage1/gd05-smith-interior.json（js/stage3d_e3_shop.js）
    const T = X.T(), B0 = S.B0, hk = W.htK || 1, G = new T.Group(), r = S.inside, x0 = B0.x - B0.w / 2 + WALL, x1 = B0.x + B0.w / 2 - WALL, z0 = B0.z - B0.d / 2 + WALL, z1 = S.zF - WALL;
    const inU = { value: new T.Vector4(x0 + 0.45, 0.8, z0 + 0.4, 0) };
    const mk = (o) => { const m = X.phong(o); m.userData.uIn = inU; return m; };
    const plank = mk({ map: X.rep('timber', W.pal) }), wall = mk({ color: 0x6a5e50 }), brick = mk({ map: X.rep('brick', W.pal) }), iron = mk({ color: 0x2c2e32 }), wood = mk({ map: X.rep('timber', W.pal), color: 0xb09070 });
    const fl = X.mesh(new T.PlaneGeometry(x1 - x0, z1 - z0 + 0.2), plank, false, true); fl.rotation.x = -Math.PI / 2; fl.position.set((x0 + x1) / 2, 0.345, (z0 + z1) / 2 + 0.1); G.add(fl);
    const wn = X.mesh(new T.PlaneGeometry(x1 - x0, B0.h * hk - 0.34), wall, false, true); wn.position.set((x0 + x1) / 2, 0.34 + (B0.h * hk - 0.34) / 2, z0); G.add(wn);   // 北牆內面
    const ww = X.mesh(new T.PlaneGeometry(z1 - z0 + 0.2, B0.h * hk - 0.34), wall, false, true); ww.rotation.y = Math.PI / 2; ww.position.set(x0, 0.34 + (B0.h * hk - 0.34) / 2, (z0 + z1) / 2 + 0.1); G.add(ww);   // 西牆內面
    // 佔位零件：爐（西北角、爐口亮）、砧、貨架框（北牆）；正式的是 TA 腳本出的零件（B2 之後）
    X.blk(G, 0.7, 0.75, 0.55, x0 + 0.4, 0.34 + 0.375, z0 + 0.3, brick);
    const fm = mk({ color: 0x3a1408, emissive: new T.Color(0xff6a20), emissiveIntensity: 1 }); X.blk(G, 0.32, 0.18, 0.03, x0 + 0.4, 0.34 + 0.35, z0 + 0.58, fm, false); W.fires.push(fm);
    X.blk(G, 0.22, 0.3, 0.22, x0 + 1.05, 0.34 + 0.15, z0 + 0.7, wood); X.blk(G, 0.42, 0.12, 0.2, x0 + 1.05, 0.34 + 0.36, z0 + 0.7, iron);
    [0.55, 1.05].forEach((y) => X.blk(G, 0.8, 0.06, 0.28, x1 - 0.45, 0.34 + y, z0 + 0.16, wood)); [-0.38, 0.38].forEach((dx) => X.blk(G, 0.06, 1.2, 0.06, x1 - 0.45 + dx, 0.34 + 0.6, z0 + 0.04, wood));
    G.traverse((m) => { if (m.isMesh) m.castShadow = false; });
    G.userData.inU = inU; W.scene.add(G); X.touch();
    return G;
  }

  // ---------- 每一幀 ----------
  let last = 0;
  function frame(now) {
    const C = X.cur(), W = C && C.W, S = W && W.shell; if (!S) { last = now; return false; }
    const dt = clamp((now - (last || now)) / 1000, 0, 0.1); last = now;
    return tick(W, S, dt);
  }
  function stateOf(W, S) {
    const p = W.pc.position, R = S.rect, inside = p.x > R[0] && p.x < R[2] && p.z > R[1] && p.z < R[3], d = Math.hypot(p.x - S.doorAt[0], p.z - S.doorAt[1]);
    const shut = W.shut && W.shut[S.id];
    return { inside, d, door: S.force || (shut && !inside ? 'closed' : inside || d <= 1.0 ? 'open' : d <= 2.5 ? 'half' : 'closed') };
  }
  function tick(W, S, dt) {
    const st = stateOf(W, S); S.door = st.door; S.want = S.forceK !== undefined ? S.forceK : st.inside ? 1 : 0;
    if (!S.inner && (st.inside || st.d < 4)) S.inner = interior(W, S);
    const k0 = S.k.value, a0 = S.ang, tg = DOOR[S.door] * Math.PI / 180;
    S.k.value = dt === null ? S.want : S.k.value + clamp(S.want - S.k.value, -dt / FADE, dt / FADE);
    S.ang = dt === null ? tg : S.ang + clamp(tg - S.ang, -dt * 6, dt * 6);
    S.piv.rotation.y = -S.ang; S.hole.visible = S.ang > 0.01;
    if (S.cap) { const cut = S.k.value > 0.01, f = cut ? CUTY / S.dh : 1; S.piv.scale.y = f; S.cap.visible = cut; S.cap.scale.y = 1 / f; S.hole.scale.y = f; S.hole.position.y = S.dh * f / 2; }   // E4：門片、門洞跟著牆削到 0.54
    if (S.inner) { const ph = W.phase, I = ph === 'night' ? 1.4 : ph === 'dusk' || ph === 'dawn' ? 1.0 : 0.55; S.inner.userData.inU.value.w = I * (W.fk === undefined ? 1 : W.fk); S.inner.visible = S.k.value > 0 || st.inside; }
    return S.k.value !== k0 || S.ang !== a0;
  }
  X.onFrame.push(frame);
  // fx=0（沒有動畫迴圈）：排版時一次到位
  X.onLayout.push((C) => { const S = C.W.shell; if (S && !S3.fx) tick(C.W, S, null); });

  // ---------- B2b：另外 6 棟走到門口、面板原地打開（不卸下立體場景；關閉＝按鈕或 Esc，回到街上接著走） ----------
  const IN_PLACE = ['hy_market', 'hy_inn', 'hy_apoth', 'hy_board', 'hy_shrine', 'hy_leather'];
  if (A.lay44) X.inPlace = (S) => S.scene === 'town' && S.loc === 'huiyao' && IN_PLACE.includes(S.townTab);
  window.addEventListener('click', (ev) => {
    const C = X.cur(), b = A.lay44 && C && C.C.town && ev.target.closest && ev.target.closest('[data-a=tab][data-testid^="bld-"]');
    const bid = b && b.getAttribute('data-v'), dr = bid && IN_PLACE.includes(bid) && SD.FOLK && SD.FOLK.huiyao.doors[bid];
    if (!dr || X.walking()) return;
    ev.preventDefault(); ev.stopImmediatePropagation();
    if (A.lay66 && X.move) { const bb = LY.buildings.find((q) => q.id === bid), f = bb && bb.door.cell_front; if (f && X.move.doorGo(bid, f, () => window.SHL.setTab(bid))) return; }   // v2 大關②：走到門前格；打烊／上鎖＝停在門前（M10）
    X.approach(dr.at, () => window.SHL.setTab(bid));   // 先走到門口（fx=0、近在身邊：直接站過去）
  }, true);

  // ---------- B2b：鎮上的走格（佔格表 occupancy：. 與 s 可走；e 台基邊、建築、物件、柵不可走，hover 也不出走格） ----------
  // 點擊優先序最低（人 → 貨 → 架／櫃 → 腳下格）：這一層插在畫布正後面，其他點擊框都疊在它上面。4 向最短路；相鄰兩格高度不同且都不是石階＝崖面不通（move_rule）。
  const LY = A.lay44, OCC = LY && LY.occupancy, HM = LY && LY.heightmap.map((row) => Array.from(String(row), (ch) => (ch >= '0' && ch <= '9' ? +ch : -1))), LH = LY && LY.coords.level_h;   // 高度表的石階 s＝−1
  const okCell = (c, r) => !!OCC && r >= 0 && r < OCC.length && c >= 0 && c < OCC[0].length && (OCC[r][c] === '.' || OCC[r][c] === 's' || OCC[r][c] === 't');   // layout80：t＝稅卡橫木換場景格（可走，踩上去去地圖）
  const pass = (a, b) => HM[a[1]][a[0]] === HM[b[1]][b[0]] || OCC[a[1]][a[0]] === 's' || OCC[b[1]][b[0]] === 's';
  function gridPath(from, to) {
    const k = (q) => q[0] + ',' + q[1], prev = new Map([[k(from), null]]), Q = [from];
    while (Q.length) {
      const p = Q.shift(); if (p[0] === to[0] && p[1] === to[1]) { const out = []; for (let q = p; q; q = prev.get(k(q))) out.unshift(q); return out; }
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dz]) => { const q = [p[0] + dx, p[1] + dz]; if (!prev.has(k(q)) && okCell(q[0], q[1]) && pass(p, q)) { prev.set(k(q), p); Q.push(q); } });
    }
    return null;
  }
  const OX = LY ? LY.O[0] : 22, OZ = LY ? LY.O[1] : 18;   // v2 大關②：格原點從佈局讀（44×36＝22、18；66×54＝33、27）
  const cellOf = (x, z) => [Math.floor(x + OX), Math.floor(z + OZ)];
  function nearOk(c) { for (let d = 0; d < 4; d++) for (let i = -d; i <= d; i++) for (let j = -d; j <= d; j++) if (okCell(c[0] + i, c[1] + j)) return [c[0] + i, c[1] + j]; return null; }
  const LVMAX = HM ? Math.max(...HM.map((row) => Math.max(...row))) : 0;
  function screenCell(W, h, sx, sy) {   // 畫面一點 → 格：從最高一級往下打，第一個高度對得上的格（台地擋在前面的先算）
    const T = X.T(), v = new T.Vector3(sx / X.VW * 2 - 1, 1 - sy / h * 2, -1).unproject(W.cam), d = new T.Vector3(0, 0, -1).transformDirection(W.cam.matrixWorld);
    const hit = (y) => { const t = (y - v.y) / d.y; return cellOf(v.x + d.x * t, v.z + d.z * t); };
    for (let lv = LVMAX; lv > 0; lv--) { const c = hit(lv * LH); if (HM[c[1]] && HM[c[1]][c[0]] === lv) return c; }
    return hit(0);
  }
  function cellPoly(W, c, r) { const y = Math.max(0, (HM[r] && HM[r][c]) || 0) * LH; return [[c - OX, r - OZ], [c - OX + 1, r - OZ], [c - OX + 1, r - OZ + 1], [c - OX, r - OZ + 1]].map((q) => X.scr(W, q[0], y, q[1])); }
  let WL = null;
  function walkLayer(C) {
    const el = C.el, on = C.C.town && C.S.loc === 'huiyao' && (C.W.A.lay66 || !(C.W.shell && stateOf(C.W, C.W.shell).inside));   // v2 大關②：66×54 屋裡也留著（點屋外的地＝從門走出去）
    if (!WL || WL.parentNode !== el) {
      WL = document.createElement('div'); WL.className = 'e3-walk'; WL.setAttribute('data-testid', 'e3-walk');
      WL.innerHTML = '<svg class="e3-walkcell" data-testid="e3-walkcell"><polygon points="" /></svg>';
      WL.addEventListener('pointermove', (ev) => hoverCell(ev)); WL.addEventListener('pointerleave', () => { HOV.x = -1; showCell(null); });
      WL.addEventListener('click', (ev) => { if (!A.lay66) clickCell(ev); });
      WL.addEventListener('pointerdown', (ev) => { if (A.lay66 && X.move) { ev.preventDefault(); HOV.hide = evCell(ev); showCell(HOV.hide); X.move.floorDown(ev, evCell(ev)); } });   // R10：點下去那一幀藏 hover 菱形，滑鼠移到別格才重現   // v2 大關②：只用 pointerdown（M1）；右鍵＝取消路徑（M5）
      WL.addEventListener('contextmenu', (ev) => { if (A.lay66) ev.preventDefault(); });
    }
    const cv = el.querySelector('[data-testid=stage3d]'); if (cv && cv.nextSibling !== WL) el.insertBefore(WL, cv.nextSibling);
    WL.style.display = on ? '' : 'none'; WL.style.height = C.C.h + 'px';
  }
  const evCell = (ev) => { const C = X.cur(), r = WL.getBoundingClientRect(); HOV.x = ev.clientX; HOV.y = ev.clientY; return C && screenCell(C.W, C.C.h, ev.clientX - r.left, ev.clientY - r.top); };
  // v2 大關②（66×54）P1 答覆 3–5：hover 菱形畫在「最後會站的格」（被佔＝最近空鄰格）；點下去藏起來直到滑鼠換格；主角在走時每 100 ms 重算
  const HOV = { hide: null, x: -1, y: -1 };
  function showCell(c0) {
    const C = X.cur(), sv = WL && WL.querySelector('svg'); if (!sv) return 'none';
    let c = c0;
    if (A.lay66 && X.move && c0) {
      if (HOV.hide && HOV.hide[0] === c0[0] && HOV.hide[1] === c0[1]) { sv.style.display = 'none'; WL.dataset.cell = ''; return 'hidden'; }
      HOV.hide = null; c = X.move.standCell(c0);
    }
    if (!C || !c || !okCell(c[0], c[1])) { sv.style.display = 'none'; WL.dataset.cell = ''; return 'none'; }
    const P = cellPoly(C.W, c[0], c[1]), x0 = Math.min(...P.map((q) => q[0])), y0 = Math.min(...P.map((q) => q[1]));
    sv.style.display = 'block'; sv.style.left = x0 + 'px'; sv.style.top = y0 + 'px'; sv.setAttribute('width', 80); sv.setAttribute('height', 40);
    sv.querySelector('polygon').setAttribute('points', P.map((q) => (q[0] - x0).toFixed(1) + ',' + (q[1] - y0).toFixed(1)).join(' ')); WL.dataset.cell = c.join(',');
    return 'shown';
  }
  if (A.lay66) setInterval(() => { if (!WL || WL.style.display === 'none' || HOV.x < 0) return; const e = document.elementFromPoint(HOV.x, HOV.y); if (e === WL) showCell(evCell({ clientX: HOV.x, clientY: HOV.y })); }, 100);
  function hoverCell(ev) { if (!X.walking()) showCell(evCell(ev)); }
  function walkTo(to) {
    const C = X.cur(), W = C && C.W; if (!W || X.walking() || !okCell(to[0], to[1])) return null;
    const p = W.pc.position, from = nearOk(cellOf(p.x, p.z)), path = from && gridPath(from, to); if (!path) return null;
    const pts = [[p.x, p.z]].concat(path.slice(1).map((q) => [q[0] - OX + 0.5, q[1] - OZ + 0.5])), end = pts[pts.length - 1];
    W.pcAt = { loc: C.S.loc, p: end };
    if (!S3.fx || pts.length < 2) { const k = K(); if (k) k.emit(); return path; }
    let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    X.walkPts(pts, clamp(L * 0.22, 0.3, 4), () => { const k = K(); if (k) k.emit(); }, () => { W.pcAt = { loc: C.S.loc, p: [W.pc.position.x, W.pc.position.z] }; const k = K(); if (k) k.emit(); });
    return path;
  }
  function clickCell(ev) { const c = evCell(ev); if (c && okCell(c[0], c[1])) { ev.preventDefault(); walkTo(c); } }
  if (OCC) X.onLayout.push((C) => { if (C.W.A.lay44) walkLayer(C); });

  // ---------- 點鐵鋪：在外面＝走進屋裡；在屋裡＝照原本（開面板） ----------
  window.addEventListener('click', (ev) => {
    const C = X.cur(), W = C && C.W, S = W && W.shell, b = ev.target.closest && ev.target.closest('[data-testid="bld-' + (S && S.id) + '"]');
    if (!b || !C.C.town || X.walking() || stateOf(W, S).inside) return;
    ev.preventDefault(); ev.stopImmediatePropagation();
    if (A.lay66 && X.move) { const bb = LY.buildings.find((q) => q.id === S.id), d = bb.door.cell_inside; X.move.doorGo(S.id, bb.door.cell_front, () => X.move.goTo([[d[0], d[1] - 1]], { intent: { text: X.v2.CFG.txt.intent.door } })); return; }   // v2 大關②：先到門前格（打烊／上鎖＝停在門前，M10），開著才走進門內一格
    const p = W.pc.position, go = () => { W.pcAt = { loc: C.S.loc, p: S.inPt }; const k = K(); if (k) k.emit(); };
    if (!S3.fx) { W.pcAt = { loc: C.S.loc, p: S.inPt }; go(); return; }
    W.pcAt = { loc: C.S.loc, p: S.inPt };
    const pts = [[p.x, p.z], S.doorAt, S.inPt], L = clamp((Math.hypot(S.doorAt[0] - p.x, S.doorAt[1] - p.z) + 1.2) * 0.22, 0.6, 2.4);
    X.walkPts(pts, L, go);
  }, true);

  // 測試用
  L3._e3 = {
    occ: (c, r) => OCC && OCC[r] && OCC[r][c], walkable: okCell, pass: (a, b) => pass(a, b), screenCell: (x, y) => { const C = X.cur(); return C && screenCell(C.W, C.C.h, x, y); }, path: (a, b) => gridPath(a, b), walkTo, hoverAt: (x, y) => { const C = X.cur(); if (!C || !WL) return null; const c = screenCell(C.W, C.C.h, x, y), r = showCell(c); return { cell: c, shown: r !== 'none', drawn: WL.dataset.cell || null }; },
    cellPt: (c, r) => { const C = X.cur(); return C && X.scr(C.W, c - OX + 0.5, Math.max(0, (HM[r] && HM[r][c]) || 0) * LH, r - OZ + 0.5); },
    shell: () => { const C = X.cur(), S = C && C.W.shell; if (!S) return null; const st = stateOf(C.W, S); return { k: S.k.value, door: S.door, ang: Math.round(S.ang * 180 / Math.PI), inside: st.inside, inner: !!S.inner, inPt: S.inPt, doorAt: S.doorAt }; },
    // 門強制某一態（截圖用；null＝照主角的位置）、淡出強制某一值
    door: (st) => { const C = X.cur(), S = C && C.W.shell; if (!S) return; S.force = st || null; tick(C.W, S, null); X.redraw(); },
    fade: (k) => { const C = X.cur(), S = C && C.W.shell; if (!S) return; S.forceK = k === null ? undefined : k; tick(C.W, S, null); X.redraw(); },
    settle: () => { const C = X.cur(), S = C && C.W.shell; if (S) tick(C.W, S, null); },
    // 平地補測（TA 第 6 項）：關後製、只留地面（平塗一色）與一排柱子（立面看輪廓光），貼地霧照開；lamp＝給一個已知的光池（中心 1.2、半徑 6，線性往外降）驗燈光三級
    flat(on, lamp) {
      const C = X.cur(), W = C && C.W, T = X.T(); if (!W) return null;
      if (on && !W._flat) {
        W._flat = { gm: W.ground.material, lt: W.lampTex, lr: W.lampRect, lk: W.lk, pl: W.pcLamp.intensity, fl: W.fireLight && W.fireLight.intensity };
        W.ground.receiveShadow = false; if (W.fireLight) W.fireLight.intensity = 0;   // 地上不收影、火塘不亮：整片只剩輪廓光與貼地霧
        W.cam.layers.set(2); [W.ground, W.sun, W.hemi].forEach((o) => o.layers.enable(2));   // 只畫第 2 層：地面、太陽、天光、柱子
        const gm = X.phong({ color: 0x8c8478 }); W.ground.material = gm;
        const G = new T.Group(), [cx, cz] = W.tgt; for (let i = -3; i <= 3; i++) X.blk(G, 0.4, 1.6, 0.4, cx + i * 2.2 - 3.0, 0.8, cz - 4.5 + i * 0.0, gm, false);
        G.traverse((m) => { m.castShadow = false; m.layers.set(2); }); W.scene.add(G); W._flat.G = G; W.flat = true; W.mist = W.mist.slice(0, 3).concat([0.45]); W.lk = [0, 0, W.lk[2]];
        if (lamp) {
          const n = 64, d = new Uint8Array(n * n * 4); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const r = Math.hypot(i + 0.5 - n / 2, j + 0.5 - n / 2) / (n / 2) * 8, v = Math.max(0, 1.2 * (1 - r / 6)); d.set([Math.round(v * 127), Math.round(v * 127), Math.round(v * 127), 0], (j * n + i) * 4); }
          const t = new T.DataTexture(d, n, n); t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true;
          W.lampTex = t; W.lampRect = [cx - 8, cz - 8, 1 / 16, 1 / 16]; W.lk = [255 / 254, 0, W.lk[2]]; W.pcLamp.intensity = 0;
        }
      } else if (!on && W._flat) {
        const F = W._flat; W.cam.layers.set(0); W.ground.material = F.gm; W.ground.receiveShadow = true; if (W.fireLight) W.fireLight.intensity = F.fl; W.scene.remove(F.G); W.lampTex = F.lt; W.lampRect = F.lr; W.lk = F.lk; W.pcLamp.intensity = F.pl; W._flat = null; W.flat = false;
      }
      W.post.post = !W.flat; C.el.classList.toggle('o3-flat', !!W.flat); X.redraw(); return !!W.flat;
    },
  };
})();
