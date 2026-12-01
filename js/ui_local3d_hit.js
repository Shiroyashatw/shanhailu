/* 《山海錄》DEV-ART3-c 立體場景的互動：畫面上的物件就是按鈕（只在 ?art=3 的立體場景裡；赤石廢礦、灰窯鎮兩處）。
 * 須在 js/ui_local3d.js 之後、js/ui.js 之前載入；接 SHL_LOCAL3D._x 的 onBuild／onLayout。
 * ・物件：採集點（礦脈露頭、藥叢、獸跡；剩幾次看塊數、株數，採完變空）、火塘（冷灰／生了火）、柴（枯樹＋柴堆）、舊獸跡（沒有獸跡點時；點＝追蹤）、
 *   主角（點＝探查）、小地點的坑口與屋子（點＝走過去）、小地點自己的建築（點＝進去）、鎮上的井、委託板、鐵匠爐（SD.INTER）。
 * ・點擊框：DOM 照舊（gpt-*、bld-*、spot-*、npc-*、local-pc），疊在投影出來的物件上、透明；新加的框（o3-fire、o3-wood、o3-track、o3-spot-*、o3-well…）點了＝點對應的按鈕。
 *   規則一律走原本的按鈕（data-a），這裡不算任何規則；小卡的字也從按鈕上抄。
 * ・高亮：任何帶 data-o3 的點擊框（或元素上掛了 _m3＝3D 物件）滑鼠移上去／鍵盤停上去，就把那個物件疊一層加亮（第一次才做那一層，之後只切換顯示），旁邊浮一張小卡。
 * ・點了：只有一件事的物件，主角先走到旁邊再做（fx=0、選單「不演」時直接做）；火塘、路人有好幾件事：彈出小選單。
 * ・野外的行動列收成「行動清單」（預設收起）；烹食與配方面板改成從火塘的選單打開。 */
'use strict';

(function () {
  const L3 = window.SHL_LOCAL3D, S3 = window.SHL_STAGE3D, SD = window.SHL_STAGE3D_DATA;
  if (!L3 || !L3._x || !S3 || !SD) return;
  const X = L3._x, ART = SD.art, G = () => window.SHL, K = () => window.SHL && window.SHL._k;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), px = (v) => Math.round(v) + 'px';
  let T = null, FOCUS = null, HLEL = null, HLOBJ = null, MENU = null, PASS = false, LISTOPEN = false, COOKOPEN = false, COOKLOC = null;
  const q = (root, tid) => root && root.querySelector('[data-testid="' + tid + '"]');

  // ================== 物件 ==================
  function reg(W, key, g, box, stand) { const o = { key, g, box, stand, meshes: [] }; if (g) g.traverse((m) => { if (m.isMesh) o.meshes.push(m); }); if (key) W.hit.objs[key] = o; return o; }
  const mat = (o) => X.phong(o);
  function stoneMat(W) { return W.hit.stone || (W.hit.stone = mat({ map: X.rep('stone', W.pal), flatShading: true })); }

  // 一塊圓鈍、錯落的大石（礦脈的母岩）：二十面體細分一次，頂點照位置推開，底下壓平
  function boulder(w, h, d, seed) {
    const g = new T.IcosahedronGeometry(1, 1), p = g.attributes.position, uv = g.attributes.uv;
    const hs = (a, b, c, k) => { const v = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719 + k * 4.37 + seed * 1.13) * 43758.5453; return v - Math.floor(v) - 0.5; };
    for (let i = 0; i < p.count; i++) {
      const x0 = Math.round(p.getX(i) * 1000) / 1000, y0 = Math.round(p.getY(i) * 1000) / 1000, z0 = Math.round(p.getZ(i) * 1000) / 1000, j = 1 + hs(x0, y0, z0, 1) * 0.36;
      const x = x0 * j * w / 2, y = Math.max(-0.15, y0 * j) * h / 2, z = z0 * j * d / 2;
      p.setXYZ(i, x, y, z); uv.setXY(i, (x + z * 0.8) / 2, y / 2);
    }
    g.computeVertexNormals();
    return g;
  }
  // 礦脈露頭：一塊錯落的岩、橫過一道礦帶，前面嵌著 max 塊礦（剩幾塊看得見幾塊；採完露出鑿空的黑洞）
  function vein(W, item, max, at, seed) {
    const V = SD.VEIN[item] || SD.VEIN.ore, Gp = new T.Group(), n = clamp(max, 1, 5), r = ART.rng(seed);
    Gp.position.set(at[0], 0, at[1]);
    const lumpM = mat({ map: X.rep('crag', W.pal), color: V.tint, flatShading: true, emissive: new T.Color(0x140c08) }), lump = X.mesh(boulder(2.2, 2.2, 1.4, seed), lumpM); lump.position.set(0, 0.12, -0.3); lump.rotation.set(0, (r() - 0.5) * 0.8, (r() - 0.5) * 0.16); Gp.add(lump);
    const band = X.mesh(new T.BoxGeometry(1.5, 0.16, 0.08), mat({ color: V.c, emissive: new T.Color(V.c), emissiveIntensity: 0.25 }), false); band.position.set(0, 1.25, 0.24); band.scale.x = 1.15; band.rotation.z = 0.22; Gp.add(band);
    const scar = X.mesh(new T.BoxGeometry(0.95, 0.5, 0.06), new T.MeshBasicMaterial({ color: 0x0c0806 }), false, false); scar.position.set(0, 0.62, 0.36); scar.scale.set(1.3, 1.5, 1); Gp.add(scar);
    const cm = mat({ color: V.c, specular: V.shape === 'crystal' ? 0x8090a8 : 0x332a22, shininess: V.shape === 'crystal' ? 60 : 14, flatShading: true, emissive: new T.Color(V.shape === 'crystal' ? V.c2 : 0), emissiveIntensity: V.shape === 'crystal' ? 0.35 : 0 });
    const cm2 = mat({ color: V.c2, flatShading: true });
    const chunks = [];
    for (let k = 0; k < n; k++) {
      const cx = (k - (n - 1) / 2) * 0.36 + (r() - 0.5) * 0.08, cy = 0.36 + (k % 2) * 0.36 + r() * 0.08, C = new T.Group(); C.scale.setScalar(1.4);
      if (V.shape === 'crystal') { const c = X.mesh(new T.OctahedronGeometry(0.15, 0), cm); c.scale.set(0.8, 2.0, 0.8); c.rotation.z = (r() - 0.5) * 0.7; C.add(c); const c2 = X.mesh(new T.OctahedronGeometry(0.08, 0), cm); c2.scale.y = 1.8; c2.position.set(0.12, -0.05, 0.02); c2.rotation.z = -0.5; C.add(c2); }
      else if (V.shape === 'nodule') { C.add(X.mesh(new T.SphereGeometry(0.15, 6, 4), cm)); const d = X.mesh(new T.SphereGeometry(0.06, 5, 3), cm2); d.position.set(0.08, 0.07, 0.08); C.add(d); }
      else { const s = X.mesh(new T.BoxGeometry(0.3, 0.17, 0.14), cm); s.rotation.z = (r() - 0.5) * 0.9; C.add(s); const s2 = X.mesh(new T.BoxGeometry(0.12, 0.08, 0.06), cm2); s2.position.set(-0.05, 0.02, 0.07); s2.rotation.z = s.rotation.z; C.add(s2); }
      C.position.set(cx, cy, 0.4); Gp.add(C); chunks.push(C);
    }
    W.scene.add(Gp);
    const o = reg(W, null, Gp, [at[0] - 1.1, 0, at[1] - 0.5, at[0] + 1.1, 1.9, at[1] + 0.6], [at[0] + 1.45, at[1] + 0.75]);   // 站在礦脈側邊（不擋住它）
    o.set = (left) => { chunks.forEach((c, k) => (c.visible = k < left)); scar.visible = left <= 0; band.material.color.setHex(left > 0 ? V.c : 0x3a2a24); lumpM.color.setHex(V.tint).multiplyScalar(left > 0 ? 1 : 0.62); };   // 採完：礦塊沒了、鑿出黑洞、整塊暗下來
    o.parts = () => ({ chunks: chunks.filter((c) => c.visible).length, empty: scar.visible });
    return o;
  }
  // 藥叢：一圈土、上面 max 株藥草（採掉幾株就少幾株；採完剩翻過的土）
  function bush(W, max, at, seed) {
    const Gp = new T.Group(), n = clamp(max, 1, 5), r = ART.rng(seed), tilt = W.A.cam.pitch * Math.PI / 180;
    Gp.position.set(at[0], 0, at[1]);
    const soil = X.mesh(new T.CircleGeometry(0.55, 10), mat({ color: 0x3a2618 }), false, true); soil.rotation.x = -Math.PI / 2; soil.position.y = 0.015; Gp.add(soil);
    const cv = ART.standTex('herb', W.pal, seed), plants = [];
    for (let k = 0; k < n; k++) { const a = k * 2.4 + r(), d = k ? 0.22 + r() * 0.12 : 0, p = X.standee(cv, 0.62, 0.62, tilt); p.position.set(Math.cos(a) * d, 0, Math.sin(a) * d * 0.7); Gp.add(p); plants.push(p); }
    const dug = []; for (let k = 0; k < 3; k++) { const m = X.mesh(new T.BoxGeometry(0.16, 0.05, 0.1), mat({ color: 0x24160e }), false); m.position.set((k - 1) * 0.2, 0.03, (k % 2) * 0.12 - 0.05); Gp.add(m); dug.push(m); }
    W.scene.add(Gp);
    const o = reg(W, null, Gp, [at[0] - 0.65, 0, at[1] - 0.5, at[0] + 0.65, 0.75, at[1] + 0.5], [at[0] - 0.95, at[1] + 0.5]);
    o.set = (left) => { plants.forEach((p, k) => (p.visible = k < left)); dug.forEach((m) => (m.visible = left <= 0)); };
    o.parts = () => ({ chunks: plants.filter((p) => p.visible).length, empty: dug[0].visible });
    return o;
  }
  // 獸跡：地上一串爪印（faint＝舊的、淡）
  function prints(W, at, faint) {
    const Gp = new T.Group(); Gp.position.set(at[0], 0, at[1]);
    const m = X.mesh(new T.PlaneGeometry(2.0, 1.25), mat({ map: X.tx(ART.standTex('paws', W.pal)), alphaTest: 0.4, transparent: false, color: faint ? 0x8a7a6a : 0xffffff }), false, true);
    m.rotation.x = -Math.PI / 2; m.rotation.z = 0.25; m.position.y = 0.02; Gp.add(m);
    W.scene.add(Gp);
    return reg(W, null, Gp, [at[0] - 0.8, 0, at[1] - 0.5, at[0] + 0.8, 0.3, at[1] + 0.5], [at[0] - 1.2, at[1] + 0.4]);
  }
  // 火塘：一圈石頭、灰、兩根柴；生了火有火苗、火星與火光（火光是場景裡固定的一盞點光，挪到這裡）
  function firepit(W, at) {
    const Gp = new T.Group(), st = stoneMat(W); Gp.position.set(at[0], 0, at[1]);
    for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2, s = X.mesh(new T.DodecahedronGeometry(0.13 + (k % 3) * 0.02, 0), st); s.position.set(Math.cos(a) * 0.46, 0.09, Math.sin(a) * 0.36); s.rotation.set(k, k * 2, 0); s.scale.y = 0.7; Gp.add(s); }
    const ashM = mat({ color: 0x4a4642, emissive: new T.Color(0xff5a1a), emissiveIntensity: 0 }), ash = X.mesh(new T.CircleGeometry(0.36, 10), ashM, false, true); ash.rotation.x = -Math.PI / 2; ash.position.y = 0.03; Gp.add(ash);
    const logM = mat({ color: 0x2e2018 });
    [0.5, -0.6].forEach((a) => { const l = X.mesh(new T.CylinderGeometry(0.06, 0.07, 0.8, 6), logM); l.rotation.set(Math.PI / 2, 0, a); l.position.y = 0.1; Gp.add(l); });
    const ft = X.tx(ART.standTex('flame', W.pal)), fm = mat({ map: ft, emissive: new T.Color(0xffffff), emissiveMap: ft, emissiveIntensity: 1, alphaTest: 0.5, side: T.DoubleSide }), flame = new T.Group();
    [0, Math.PI / 2].forEach((a) => { const p = X.mesh(new T.PlaneGeometry(0.55, 0.78), fm, false, false); p.position.y = 0.45; p.rotation.y = a + 0.4; flame.add(p); });
    Gp.add(flame); W.fires.push(fm);
    W.scene.add(Gp);
    const o = reg(W, null, Gp, [at[0] - 0.65, 0, at[1] - 0.5, at[0] + 0.65, 0.9, at[1] + 0.5], [at[0] + 0.95, at[1] + 0.45]);
    o.parts = () => ({ lit: flame.visible });
    o.set = (lit) => { flame.visible = lit; ashM.emissiveIntensity = lit ? 0.5 : 0; logM.color.setHex(lit ? 0x1a120c : 0x2e2018); };
    return o;
  }
  // 柴：一棵枯樹、樹下一堆枯枝
  function woodObj(W, at, seed) {
    const Gp = new T.Group(), tilt = W.A.cam.pitch * Math.PI / 180, r = ART.rng(seed); Gp.position.set(at[0], 0, at[1]);
    const tr = X.standee(ART.standTex('deadtree', W.pal, seed), 1.9, 2.7, tilt * 0.6); tr.position.set(-0.45, 0, -0.35); Gp.add(tr);
    const wm = mat({ map: X.rep('timber', W.pal) });
    for (let k = 0; k < 6; k++) { const l = X.mesh(new T.CylinderGeometry(0.045, 0.055, 0.8 + r() * 0.3, 5), wm); l.rotation.set(Math.PI / 2 + (r() - 0.5) * 0.3, 0, (r() - 0.5) * 1.6); l.position.set(0.25 + (r() - 0.5) * 0.35, 0.06 + (k > 3 ? 0.09 : 0), 0.15 + (r() - 0.5) * 0.3); Gp.add(l); }
    W.scene.add(Gp);
    return reg(W, null, Gp, [at[0] - 0.85, 0, at[1] - 0.45, at[0] + 0.75, 1.5, at[1] + 0.55], [at[0] + 0.95, at[1] + 0.65]);
  }

  // 已經畫在場景裡的東西（房子、井、坑口…）：照外框收那一塊裡的 mesh（第一次問才收）
  function boxObj(W, key, box, stand) {
    let o = W.hit.objs[key]; if (o) return o;
    o = reg(W, key, null, box, stand); W.scene.updateMatrixWorld();
    const skip = new Set([W.ground, W.pc].concat(W.npcs, W.walkers, W.puddles)), bb = new T.Box3(), c = new T.Vector3(), sz = new T.Vector3();
    W.scene.traverse((m) => {
      if (!m.isMesh || skip.has(m) || m.userData.o3ov || m.material.type === 'MeshBasicMaterial' && m.material.transparent) return;
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      bb.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld); bb.getCenter(c); bb.getSize(sz);
      if (sz.x > 12 || sz.z > 12) return;
      if (c.x > box[0] && c.x < box[3] && c.y >= box[1] - 0.05 && c.y < box[4] && c.z > box[2] && c.z < box[5]) o.meshes.push(m);
    });
    return o;
  }
  function onBuild(W) {
    T = X.T();
    W.hit = { objs: {}, cur: [] };
    const fl = W.fireLight = new T.PointLight(0xff8a3a, 0, 6.5, 1.4); fl.userData = { base: 0, flick: true }; W.scene.add(fl); W.lights.push(fl);   // 火塘的光：固定一盞（光的數目不變，著色器不用重編）
    W.hit.hlm = new T.MeshBasicMaterial({ color: 0x3c2e1a, blending: T.AdditiveBlending, transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    // 先編好加亮那一層的著色器（第一次移上去才不會卡一下）：兩個看不到的小片
    const warm = (m) => { const w = new T.Mesh(new T.PlaneGeometry(0.01, 0.01), m); w.position.set(0, -50, 0); w.userData.o3ov = 1; W.scene.add(w); };
    warm(W.hit.hlm); warm(hlMat(W, X.tx(ART.dotTex('#fff')), T.DoubleSide));
  }
  function hlMat(W, map, side) { return new T.MeshBasicMaterial({ map, alphaTest: 0.5, color: 0x6a5232, side, blending: T.AdditiveBlending, transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }); }
  // 加亮那一層：每個 mesh 疊一份同形狀、加法混色的（只做一次，之後切 visible）
  function ovOf(W, o) {
    if (o.ov) return o.ov;
    o.ov = o.meshes.map((m) => {
      const M = m.material, al = !Array.isArray(M) && M.map && M.alphaTest > 0;
      const om = new T.Mesh(m.geometry, al ? hlMat(W, M.map, M.side) : W.hit.hlm); om.userData.o3ov = 1; om.visible = false; om.castShadow = om.receiveShadow = false; om.renderOrder = 5; m.add(om); return om;
    });
    return o.ov;
  }
  function setHL(o) {
    const C = X.cur(); if (!C || o === HLOBJ) return;
    if (HLOBJ && HLOBJ.ov) HLOBJ.ov.forEach((m) => (m.visible = false));
    HLOBJ = o;
    if (o) ovOf(C.W, o).forEach((m, i) => { const src = o.meshes[i]; if (m.material !== C.W.hit.hlm && m.material.map !== src.material.map) m.material.map = src.material.map; m.visible = true; });   // 人換幀時貼圖會換：跟上
    X.redraw();
  }
  // 點擊框對到的物件：元素上掛了 _m3（人、路人）就用那個；否則照 data-o3 查表
  function objOf(W, h) {
    if (!h) return null;
    const m = h._m3; if (m) return m.userData.o3 || (m.userData.o3 = { meshes: [m], box: null });
    return W.hit.objs[h.getAttribute('data-o3')] || null;
  }

  // ================== 每次排版：擺物件、擺點擊框 ==================
  function hitBox(el, cls, key, tid, kind, extra) {
    let e = q(el, tid);
    if (!e) { e = document.createElement('div'); e.className = 'o3hit ' + cls; e.setAttribute('data-testid', tid); el.appendChild(e); }
    tag(e, key, kind); Object.keys(extra || {}).forEach((k) => e.setAttribute(k, extra[k]));
    return e;
  }
  function tag(e, key, kind, focus) {
    e.setAttribute('data-o3', key); e.setAttribute('data-o3k', kind);
    if (focus !== false && e.tagName !== 'BUTTON' && !e.hasAttribute('tabindex')) { e.setAttribute('tabindex', '0'); e.setAttribute('role', 'button'); }
  }
  function place(W, e, box, minW) {
    const r = X.rectOf(W, box), mw = minW || 40, w = Math.max(r.w, mw), h = Math.max(r.h, mw * 0.8);
    e.style.left = px(r.x + r.w / 2 - w / 2); e.style.top = px(r.y + r.h / 2 - h / 2); e.style.width = px(w); e.style.height = px(h);
    return r;
  }
  function ringAt(st, j) { const a = 2.4 + j * 0.95; return [st[0] + Math.cos(a) * 2.4, st[1] - Math.abs(Math.sin(a)) * 1.6]; }

  function onLayout(C) {
    if (X.walking()) return;
    const W = C.W, el = C.el, S = C.S, A = W.A, H = W.hit, loc = S.loc;
    if (!H) return;
    if (!H.warm) { H.warm = 1; try { S3.renderer().compile(W.scene, W.cam); } catch (e) { /* 編不了就算了：第一次移上去慢一點 */ } }
    const I = (SD.INTER[W.a] || {})[loc] || {}, sp = A.spots[loc], st = sp ? (sp.stand || sp.at) : [0, 0], seen = [];
    if (COOKLOC !== loc) { COOKOPEN = false; COOKLOC = loc; }
    const show = (o) => { if (o && o.g) { o.g.visible = true; seen.push(o); } return o; };
    if (!C.C.town) {
      // 採集點：DOM 的 gpt-* 就是點擊框，挪到物件上
      const pts = window.SHL_DATA.WILDS[loc] ? G().wildPoints(loc) : [], ns = G().nodeState ? G().nodeState(loc) : { pts: {} }, used = { ore: 0, herb: 0, track: 0 };
      let tracks = 0;
      el.querySelectorAll('.gpt[data-a=gpt]').forEach((e) => {
        const id = e.getAttribute('data-v'), p = pts.find((x) => x.id === id); if (!p) return;
        const kind = p.kind, key = loc + ':' + id + ':' + (p.item || p.enemy), slots = kind === 'track' ? (I.track || [I.track0]) : I[kind] || [], j = used[kind]++;
        const at = slots[j] || ringAt(st, j + (kind === 'herb' ? 3 : kind === 'track' ? 5 : 0));
        let o = H.objs[key];
        if (!o) { o = kind === 'ore' ? vein(W, p.item, p.max, at, id.length * 13 + j * 7 + 5) : kind === 'herb' ? bush(W, p.max, at, j * 11 + 3) : prints(W, at, false); o.key = key; H.objs[key] = o; }
        const left = ns.pts[id] || 0;
        if (o.set) o.set(left);
        if (kind === 'track' && left > 0) tracks++;
        show(o); tag(e, key, 'gpt'); e.setAttribute('aria-label', (p.label || '') + ' ' + left);
        if (left <= 0) e.setAttribute('aria-disabled', 'true'); else e.removeAttribute('aria-disabled');
        place(W, e, o.box);
      });
      // 火塘：原本的營火位（.gpt.fire）當點擊框
      const fe = el.querySelector('.gpt.fire');
      if (fe) {
        const key = loc + ':fire'; let o = H.objs[key];
        if (!o) { o = firepit(W, I.fire || [st[0] - 1.6, st[1] + 1.2]); o.key = key; H.objs[key] = o; }
        o.set(!!S.fire); show(o);
        const f = W.fireLight; f.position.set(o.g.position.x, 0.7, o.g.position.z); f.userData.base = S.fire ? 1.5 : 0; f.intensity = f.userData.base * (SD.MOOD[W.phase] || SD.MOOD.day).lamp;
        fe.setAttribute('data-testid', 'o3-fire'); fe.setAttribute('data-o3menu', 'fire'); tag(fe, key, 'fire'); fe.setAttribute('aria-label', '火塘'); place(W, fe, o.box, 48);
      }
      // 柴、舊獸跡（這裡沒有獸跡點時；點＝追蹤）
      if (q(el.parentNode, 'act-wood')) {
        const key = loc + ':wood'; let o = H.objs[key]; if (!o) { o = woodObj(W, I.wood || [st[0] + 1.8, st[1] + 1.0], loc.length * 5 + 3); o.key = key; H.objs[key] = o; }
        show(o); place(W, hitBox(el, '', key, 'o3-wood', 'wood', { 'data-o3for': 'act-wood', 'aria-label': '柴' }), o.box, 44);
      }
      if (q(el.parentNode, 'act-track')) {
        const key = loc + ':track0'; let o = H.objs[key];
        const anyTrack = pts.some((p) => p.kind === 'track');
        if (!anyTrack) {
          if (!o) { o = prints(W, I.track0 || [st[0] + 1.4, st[1] + 1.6], true); o.key = key; H.objs[key] = o; }
          show(o); place(W, hitBox(el, '', key, 'o3-track', 'track', { 'data-o3for': 'act-track', 'aria-label': '獸跡', 'data-o3none': tracks ? '' : '1' }), o.box, 44);
        }
      }
      // 小地點自己的建築（礦戶的矮屋、收料）
      Array.from(el.children).filter((e) => e.classList.contains('bld')).forEach((e, i) => {
        const b = I.blds && I.blds[i]; if (!b) return;
        const o = boxObj(W, 'bld:' + loc + ':' + i, b, [(b[0] + b[3]) / 2, b[5] + 0.5]); tag(e, o.key, 'bld'); place(W, e, b);
      });
      // 主角＝探查
      const pe = el.querySelector('.lc-pc');
      if (pe && q(el.parentNode, 'btn-explore')) { tag(pe, 'pc', 'pc'); pe.setAttribute('data-o3for', 'btn-explore'); pe.setAttribute('aria-label', '主角（探查）'); H.objs.pc = H.objs.pc || { meshes: [W.pc], box: null }; }
      actList(el);
    } else {
      // 鎮上：房子、街上的人、路人
      el.querySelectorAll('.bld[data-testid^=bld-]').forEach((e) => {
        const id = e.getAttribute('data-testid').slice(4), b = W.boxes[id]; if (!b) return;
        boxObj(W, 'bld:' + id, b, [(b[0] + b[3]) / 2, b[5] + 0.45]); tag(e, 'bld:' + id, 'bld');
      });
      const figs = el.querySelectorAll('.fig[data-a=street]');
      figs.forEach((e, i) => { const m = W.npcs[i]; if (m) { e._m3 = m; tag(e, 'npc:' + i, 'npc'); } });
      const menuOn = !!(q(el.parentNode, 'black-pick') || q(el.parentNode, 'hand-pass'));
      el.querySelectorAll('.walker').forEach((e) => {
        if (!e._w3) return; e._m3 = e._w3;
        const ic = e.querySelector('.px'), kid = e.classList.contains('kid') || /ic-fig_child/.test(ic ? ic.className : '');
        if (kid) { if (e.classList.contains('kid')) tag(e, 'walker', 'kid', false); return; }   // 孩子：照舊（只有照顧類的動作），不給下手的選單
        if (!menuOn || e.classList.contains('patrol')) return;
        tag(e, 'walker', 'walker', false); e.setAttribute('data-o3menu', 'walker'); e.classList.add('o3w');
      });
      // 鎮上畫了的東西：井、委託板、鐵匠爐
      (SD.INTER[W.a] && SD.INTER[W.a].town || []).forEach((t) => {
        let b = W.boxes[t.at];
        if (!b) { const p = (A.props || []).find((x) => x[0] === t.at); if (!p) return; const r = t.r; b = [p[1] - r[0], 0, p[2] - r[2], p[1] + r[0], r[1], p[2] + r[2]]; }
        const o = boxObj(W, 'obj:' + t.at, b, t.to ? [(b[0] + b[3]) / 2, b[5] + 0.5] : null);
        place(W, hitBox(el, '', o.key, 'o3-' + t.at, 'obj', Object.assign({ 'aria-label': t.k, 'data-o3name': t.k }, t.to ? { 'data-o3for': t.to } : {})), b, 36);
      });
      const pe = el.querySelector('.lc-pc');
      if (pe && q(el.parentNode, 'btn-explore')) { tag(pe, 'pc', 'pc'); pe.setAttribute('data-o3for', 'btn-explore'); pe.setAttribute('aria-label', '主角（探查）'); H.objs.pc = H.objs.pc || { meshes: [W.pc], box: null }; }
    }
    // 小地點：從別處看那個坑口／屋子（點＝走過去）；名牌本身也算同一個物件
    el.querySelectorAll('[data-a=spot]').forEach((b) => {
      const id = b.getAttribute('data-v'); if (id === loc) return;
      const J = (SD.INTER[W.a] || {})[id], sb = J && (typeof J.spot === 'string' ? W.boxes[J.spot] : J.spot); if (!sb) return;
      const o = boxObj(W, 'spot:' + id, sb, null); tag(b, o.key, 'spot');
      place(W, hitBox(el, '', o.key, 'o3-spot-' + id, 'spot', { 'data-o3for': 'spot-' + id, 'aria-label': b.textContent }), sb, 44);
    });
    // 不在這個小地點的採集物件收起來
    (H.cur || []).forEach((o) => { if (seen.indexOf(o) < 0 && o.g) o.g.visible = false; });
    H.cur = seen;
    // 重畫之後：還停在同一個東西上就把小卡補回來
    if (HLEL && !HLEL.isConnected) { const k = HLEL.getAttribute('data-o3'), n = k && el.querySelector('[data-o3="' + k + '"]'); HLEL = null; if (n && (n.matches(':hover') || n === document.activeElement)) hover(n); else hover(null); }
    if (MENU && !MENU.isConnected) MENU = null;
    // 重畫會把焦點弄丟：鍵盤停在哪個物件上，就還給它
    if (FOCUS && (!document.activeElement || document.activeElement === document.body)) { const n = q(el, FOCUS); if (n) n.focus({ preventScroll: true }); }
  }

  // 野外：下方行動列收成一條「行動清單」（預設收起）；烹食與配方面板從火塘打開
  function actList(el) {
    const root = el.parentNode, acts = q(root, 'wild-acts'), rec = q(root, 'recipes'); if (!acts) return;
    acts.classList.add('o3c'); acts.classList.toggle('o3open', LISTOPEN);
    let tg = q(root, 'o3-acts');
    if (!tg) { tg = document.createElement('button'); tg.className = 'btn o3list'; tg.setAttribute('data-testid', 'o3-acts'); tg.setAttribute('data-o3ui', 'list'); root.insertBefore(tg, acts); }
    tg.setAttribute('aria-expanded', LISTOPEN ? 'true' : 'false'); tg.textContent = (LISTOPEN ? '▾ 收起行動清單' : '▸ 行動清單') + '（也可以直接點畫面上的東西）';
    if (rec) {
      rec.classList.add('o3c'); rec.classList.toggle('o3open', COOKOPEN);
      if (!q(rec, 'o3-cook-close')) { const x = document.createElement('button'); x.className = 'btn o3x'; x.setAttribute('data-testid', 'o3-cook-close'); x.setAttribute('data-o3ui', 'cook'); x.textContent = '收起'; rec.appendChild(x); }
    }
  }

  // ================== 小卡 ==================
  function btnInfo(b) {
    if (!b) return null;
    const nm = b.querySelector('b');
    if (!nm) return { name: b.textContent.trim(), l: [], bad: [], off: !!b.disabled };
    const sp = Array.from(b.querySelectorAll(':scope > span:last-child > span'));
    return { name: nm.textContent.trim(), l: sp.map((s) => s.textContent.trim()), bad: sp.filter((s) => s.querySelector('.red')).map((s) => s.textContent.trim()), off: b.classList.contains('off') || !!b.disabled };
  }
  const line = (I) => I.l.filter(Boolean).join('・');
  function cardOf(h) {
    const root = h.closest('.lc3'), all = root && root.parentNode, k = h.getAttribute('data-o3k'), rows = [], bad = [];
    let name = '';
    if (k === 'gpt') {
      const lb = h.nextElementSibling && h.nextElementSibling.classList.contains('gptl') ? h.nextElementSibling.textContent.trim() : '', m = /^(.*?)\s*(\d+)$/.exec(lb);
      const p = (window.SHL_DATA.WILDS[G().state.loc] ? G().wildPoints(G().state.loc) : []).find((x) => x.id === h.getAttribute('data-v')), I = p && btnInfo(q(all, 'act-' + p.kind));
      name = m ? m[1] : lb; if (I) rows.push(line(I));
      if (m && +m[2] > 0) rows.push('還剩 ' + m[2] + ' 次'); else bad.push('已採盡');
    } else if (k === 'fire') {
      name = '火塘'; const fl = q(root, 'fire-left'); if (fl) rows.push(fl.textContent.trim());
      ['act-light', 'act-addwood', 'act-sleep'].forEach((t) => { const I = btnInfo(q(all, t)); if (!I) return; if (I.bad.length) bad.push(I.name + '：' + I.bad.join('・')); else rows.push(I.name + '：' + line(I)); });
      rows.push('點開：生火／烹食／露宿');
    } else if (k === 'spot') { name = (q(root, 'spot-' + h.getAttribute('data-o3').slice(5)) || h).textContent.trim(); rows.push('點＝走過去'); }
    else if (k === 'bld') { const s = h.querySelector('span'), em = s && s.querySelector('em.shut'), ty = s && s.querySelector('em:not(.shut)'); name = s ? Array.from(s.childNodes).filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').trim() : ''; if (ty) rows.push(ty.textContent.trim()); rows.push('點＝進去'); if (em) bad.push(em.textContent); }
    else if (k === 'npc') { const s = h.querySelector(':scope > span'); name = s ? s.textContent.trim() : '鎮民'; rows.push('點＝交談'); }
    else if (k === 'kid') { name = h.getAttribute('title') || '孩子'; }
    else if (k === 'walker') { name = '路人'; menuItems('walker', all).forEach((it) => rows.push(it.label)); }
    else if (k === 'obj') { name = h.getAttribute('data-o3name'); const t = h.getAttribute('data-o3for'), b = t && q(all, t), s = b && b.querySelector('span'); if (s) rows.push('點＝' + Array.from(s.childNodes).filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').trim()); }
    else {
      const I = btnInfo(q(all, h.getAttribute('data-o3for'))); if (I) { name = I.name; if (line(I)) rows.push(line(I)); if (I.bad.length) bad.push.apply(bad, I.bad); }
      if (k === 'pc') rows.push('點主角＝四處翻找');
      if (k === 'track' && h.getAttribute('data-o3none') === '1') bad.push('附近已無獸跡');
    }
    return { name, rows, bad };
  }
  function card(h) {
    const C = X.cur(); if (!C) return;
    let c = q(C.el, 'o3-card');
    if (!h || MENU) { if (c) c.remove(); return; }
    const D = cardOf(h);
    if (!c) { c = document.createElement('div'); c.className = 'o3card'; c.setAttribute('data-testid', 'o3-card'); C.el.appendChild(c); }
    const esc = (s) => String(s).replace(/[&<>"]/g, (x) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[x]);
    c.innerHTML = '<b>' + esc(D.name) + '</b>' + D.rows.map((r) => '<span>' + esc(r) + '</span>').join('') + D.bad.map((r) => '<em>' + esc(r) + '</em>').join('');
    const er = C.el.getBoundingClientRect(), r = h.getBoundingClientRect(), cw = c.offsetWidth, ch = c.offsetHeight;
    let x = r.right - er.left + 8; if (x + cw > er.width - 4) x = r.left - er.left - cw - 8;
    c.style.left = px(clamp(x, 4, er.width - cw - 4)); c.style.top = px(clamp(r.top - er.top, 36, er.height - ch - 4));
  }
  function hover(h) {
    const C = X.cur(); if (!C) return;
    if (h === HLEL) return; HLEL = h;
    setHL(h ? objOf(C.W, h) : null); card(h);
  }

  // ================== 小選單（火塘：生火／添柴、烹食、露宿；路人：扒錢袋、對路人下手） ==================
  function menuItems(kind, all) {
    const out = [], add = (tid, go) => { const b = q(all, tid); if (!b) return; const I = btnInfo(b); out.push({ tid: 'o3m-' + tid.replace(/^(act|black|hand)-/, ''), go: go || tid, label: I.name + (line(I) ? '　' + line(I) : ''), off: I.off || b.classList.contains('dis') }); };
    if (kind === 'fire') { add('act-light'); add('act-addwood'); if (q(all, 'recipes')) out.push({ tid: 'o3m-cook', ui: 'cookopen', label: '烹食・配方' }); add('act-sleep'); }
    else { add('black-pick'); add('black-pickDrug'); add('hand-pass'); }
    return out;
  }
  function openMenu(h, ev) {
    const C = X.cur(); if (!C) return; closeMenu();
    const kind = h.getAttribute('data-o3menu'), its = menuItems(kind, C.el.parentNode);
    const m = MENU = document.createElement('div'); m.className = 'o3menu'; m.setAttribute('data-testid', 'o3-menu'); m.setAttribute('data-for', kind); m.setAttribute('role', 'menu');
    m._from = h.getAttribute('data-o3'); m._stand = (objOf(C.W, h) || {}).stand || null;
    m.innerHTML = its.map((it) => '<button class="btn o3mi' + (it.off ? ' off' : '') + '" role="menuitem" data-testid="' + it.tid + '"' + (it.ui ? ' data-o3ui="' + it.ui + '"' : ' data-o3go="' + it.go + '"') + '>' + it.label.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</button>').join('');
    C.el.appendChild(m); card(null);
    const er = C.el.getBoundingClientRect(), r = kind === 'walker' && ev && ev.clientX ? { left: ev.clientX - 4, right: ev.clientX + 4, top: ev.clientY - 10 } : h.getBoundingClientRect(), mw = m.offsetWidth;   // 在物件旁邊（路人會走：照點的位置）
    let x = r.right - er.left + 8; if (x + mw > er.width - 4) x = r.left - er.left - mw - 8;
    m.style.left = px(clamp(x, 4, er.width - mw - 4)); m.style.top = px(clamp(r.top - er.top, 36, er.height - m.offsetHeight - 4));
    const f = m.querySelector('button'); if (f && ev && ev.detail === 0) f.focus();   // 鍵盤打開的：焦點移到第一項
  }
  function closeMenu() { if (MENU) { MENU.remove(); MENU = null; } }

  // ================== 點了 ==================
  function press(tid) {
    const e = document.querySelector('[data-testid="' + tid + '"]');
    if (!e) { const k = K(); if (k) k.emit(); return; }
    PASS = true; try { e.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window })); } finally { PASS = false; }   // 不用 e.click()：鍵盤觸發時同一個元素還在 click 之中，瀏覽器會擋掉巢狀的 click()
  }
  function stop(ev) { ev.preventDefault(); ev.stopImmediatePropagation(); }
  function ui(what) {
    if (what === 'list') { LISTOPEN = !LISTOPEN; if (LISTOPEN) COOKOPEN = false; }
    else if (what === 'cook') COOKOPEN = false;
    else if (what === 'cookopen') { COOKOPEN = true; LISTOPEN = false; }
    const k = K(); if (k) k.emit();
  }
  document.addEventListener('click', (ev) => {
    if (PASS || !ev.target.closest) return;
    const t = ev.target, C = X.cur();
    const u = t.closest('[data-o3ui]'); if (u && C) { stop(ev); closeMenu(); ui(u.getAttribute('data-o3ui')); return; }
    const mi = t.closest('[data-o3go]');
    if (mi && MENU) { stop(ev); const go = mi.getAttribute('data-o3go'), sd = MENU._stand; closeMenu(); if (sd && C) X.approach(sd, () => press(go)); else press(go); return; }
    if (MENU && !t.closest('.o3menu')) closeMenu();
    const h = t.closest('.lc3 [data-o3]'); if (!h || !C) return;
    if (h.getAttribute('aria-disabled') === 'true') { stop(ev); return; }   // 採完的：點不了
    if (h.hasAttribute('data-o3menu')) { stop(ev); openMenu(h, ev); return; }
    const o = objOf(C.W, h), fr = h.getAttribute('data-o3for'), tid = fr || h.getAttribute('data-testid');
    let sd = o && o.stand;
    if (!sd && h._m3 && h.getAttribute('data-o3k') === 'npc') sd = [h._m3.position.x + 0.75, h._m3.position.z + 0.25];
    if (!sd) { if (fr) { stop(ev); press(fr); } return; }   // 不用走過去的（主角、小地點、井）：原本的元素照舊
    stop(ev); X.approach(sd, () => press(tid));
  }, true);
  // 鍵盤：Tab 停到物件上＝高亮＋小卡；Enter／空白鍵＝點
  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && MENU) { stop(ev); closeMenu(); return; }
    const h = ev.target && ev.target.closest && ev.target.closest('.lc3 [data-o3]');
    if (!h || h.tagName === 'BUTTON' || (ev.key !== 'Enter' && ev.key !== ' ')) return;
    stop(ev); h.click();
  }, true);
  document.addEventListener('pointerover', (ev) => { if (!X.cur()) return; const h = ev.target.closest && ev.target.closest('.lc3 [data-o3]'); hover(h || null); }, true);
  document.addEventListener('focusin', (ev) => { if (!X.cur()) return; const h = ev.target.closest && ev.target.closest('.lc3 [data-o3]'); FOCUS = h ? h.getAttribute('data-testid') : null; if (h) hover(h); }, true);
  // 焦點離開：重畫拿掉的元素不算離開（之後還給新的那個）
  document.addEventListener('focusout', (ev) => { const t = ev.target; if (ev.relatedTarget) FOCUS = null; else setTimeout(() => { if (t.isConnected && document.activeElement !== t) FOCUS = null; }, 0); if (HLEL && ev.target === HLEL && !HLEL.matches(':hover')) hover(null); }, true);

  X.onBuild.push(onBuild);
  X.onLayout.push(onLayout);
  L3._hit = { state: () => ({ hl: HLOBJ ? HLOBJ.key || 'fig' : null, menu: MENU ? MENU.getAttribute('data-for') : null, list: LISTOPEN, cook: COOKOPEN }), objs: () => { const C = X.cur(); return C ? C.W.hit.objs : null; },
    // 測試用：某個物件投影到畫面上的外框（場景座標）、看得見嗎、樣子（剩幾塊、空了沒、火）
    probe(key) { const C = X.cur(), o = C && C.W.hit.objs[key]; if (!o) return null; const r = o.box && X.rectOf(C.W, o.box), R = (v) => Math.round(v); return { rect: r && { x: R(r.x), y: R(r.y), w: R(r.w), h: R(r.h) }, shown: o.g ? o.g.visible : true, parts: o.parts ? o.parts() : null }; } };
})();
