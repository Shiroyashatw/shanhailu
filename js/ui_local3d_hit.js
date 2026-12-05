/* 《山海錄》DEV-ART3-c 立體場景的互動：畫面上的物件就是按鈕（只在 ?art=3 的立體場景裡；赤石廢礦、灰窯鎮兩處）。
 * 須在 js/ui_local3d.js 之後、js/ui.js 之前載入；接 SHL_LOCAL3D._x 的 onBuild／onLayout／onFrame。
 * ・物件：採集點（礦脈露頭、藥叢、獸跡；剩幾次看塊數、株數，採完留下碎渣與空坑、翻過的土）、營地（踩平的空地、一圈石頭的火塘、旁邊的柴；生了火有火苗、煙、地上的光池）、
 *   柴（枯樹＋柴堆）、翻找處（翻倒的箱子、土堆；點＝探查）、舊獸跡（沒有獸跡點時；淡、點＝追蹤）、主角（點＝探查，捷徑）、
 *   小地點的坑口與屋子（點＝走過去）、小地點自己的建築（點＝進去）、鎮上的井、委託板、鐵匠爐（SD.INTER）。
 * ・DEV-ART3-g 所見即所得：能做事的物件腳下一圈亮環（全場一致；fx 開著慢慢呼吸、fx=0 靜態）；採完的痕跡、舊獸跡、裝飾都沒有亮環。物件擺在主角身邊、畫面中段，可點範圍至少 MIN px。
 *   做了有演出：先結算（呼叫原本那顆按鈕）、js/ui.js 的重畫先擋著（hold()），在舊畫面上演完（揮鎬、礦石碎裂飛散、礦塊飛向主角；拔藥草；爪印一個個亮；
 *   抱柴；營地生火、火光照地；露宿漸暗再亮；翻找揚塵）才換成結算完的畫面與日誌，主角頭上浮一行收穫。做不成的（缺柴、沒有獸跡）不演、日誌給原因。
 *   不演：?fx=0、系統要求減少動態、選單「趕路演出：不演」（直接到結果、結算相同）；點一下、空白鍵、Esc 跳過。
 * ・點擊框：DOM 照舊（gpt-*、bld-*、spot-*、npc-*、local-pc），疊在投影出來的物件上、透明；新加的框（o3-fire、o3-wood、o3-look、o3-track、o3-spot-*、o3-well…）點了＝點對應的按鈕。
 *   規則一律走原本的按鈕（data-a），這裡不算任何規則；小卡的字也從按鈕上抄。
 * ・高亮：任何帶 data-o3 的點擊框（或元素上掛了 _m3＝3D 物件）滑鼠移上去／鍵盤停上去，就把那個物件疊一層加亮，旁邊浮一張小卡（擺在不蓋到別的物件的那一邊）。
 * ・點了：只有一件事的物件，主角先走到旁邊再做；火塘、路人有好幾件事：彈出小選單。
 * ・野外的行動列收成場景右下角一顆鍵盤小鈕（展開＝原本的行動列，鍵盤與備用）；烹食與配方面板從火塘的選單打開（打開時火上架著鍋）。 */
'use strict';

(function () {
  const L3 = window.SHL_LOCAL3D, S3 = window.SHL_STAGE3D, SD = window.SHL_STAGE3D_DATA, SS = window.SHL_STAND;
  if (!L3 || !L3._x || !S3 || !SD) return;
  const X = L3._x, ART = SD.art, G = () => window.SHL, K = () => window.SHL && window.SHL._k;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), px = (v) => Math.round(v) + 'px', sm = (a, b, u) => { const t = clamp((u - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const MIN = 56;   // DEV-ART3-g：可互動物件的可點範圍（畫面 px）至少這麼大
  let T = null, FOCUS = null, HLEL = null, HLOBJ = null, MENU = null, PASS = false, LISTOPEN = false, COOKOPEN = false, COOKLOC = null, HOLD = false, AN = null;
  const q = (root, tid) => root && root.querySelector('[data-testid="' + tid + '"]');
  const ITX = {};
  const itx = (kind, seed) => ITX[kind + (seed || '')] || (ITX[kind + (seed || '')] = X.tx(ART.interTex(kind, seed)));

  // ================== 物件 ==================
  function reg(W, key, g, box, stand) { const o = { key, g, box, stand, meshes: [] }; if (g) g.traverse((m) => { if (m.isMesh) o.meshes.push(m); }); if (key) W.hit.objs[key] = o; return o; }
  const mat = (o) => X.phong(o);
  function stoneMat(W) { return W.hit.stone || (W.hit.stone = mat({ map: X.rep('stone', W.pal), flatShading: true })); }
  // 一組同樣的小東西（碎渣、火塘的石頭、柴）：一個 InstancedMesh 畫完。list：[x, y, z, 轉x, 轉y, 轉z, 縮放x, y, z]
  const O3 = () => (O3.o || (O3.o = new T.Object3D()));
  function setInst(im, i, q) { const o = O3(); o.position.set(q[0], q[1], q[2]); o.rotation.set(q[3] || 0, q[4] || 0, q[5] || 0); o.scale.set(q[6] || 1, q[7] || q[6] || 1, q[8] || q[6] || 1); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }
  function inst(geo, m, list, cast) { const im = new T.InstancedMesh(geo, m, list.length); list.forEach((q, i) => setInst(im, i, q)); im.instanceMatrix.needsUpdate = true; im.castShadow = cast !== false; im.receiveShadow = true; return im; }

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
  // 可互動的樣子：腳下一圈亮環（全場一致；只有「現在做得成事」的物件才有）
  // 全場的亮環是同一批（InstancedMesh，一次畫完）：每次排版照看得見、還做得成事的物件重擺（rings()）
  function ring(W, o, rx, rz, cx, cz) { o.ring = { visible: true, rx, rz, cx: cx || 0, cz: cz || 0 }; return o.ring; }
  function rings(W, list) {
    const RI = W.hit.rings; let n = 0;
    list.forEach((o) => { const R = o.ring; if (!R || !R.visible || !o.g || !o.g.visible || n >= 16) return; const k = o.g.scale.x; setInst(RI, n++, [o.g.position.x + R.cx * k, o.g.position.y + 0.035, o.g.position.z + R.cz * k, -Math.PI / 2, 0, 0, R.rx * 2 * k, R.rz * 2 * k, 1]); });
    RI.count = n; RI.instanceMatrix.needsUpdate = true; RI.visible = n > 0;
  }
  // 一塊礦（礦脈上的、散在地上的同種小礦石、演出時掉出來的）：照礦種的形
  function chunkOf(V, cm, cm2, r) {
    const C = new T.Group();
    if (V.shape === 'crystal') { const c = X.mesh(new T.OctahedronGeometry(0.15, 0), cm, false); c.scale.set(0.8, 2.0, 0.8); c.rotation.z = (r() - 0.5) * 0.7; C.add(c); const c2 = X.mesh(new T.OctahedronGeometry(0.08, 0), cm, false); c2.scale.y = 1.8; c2.position.set(0.12, -0.05, 0.02); c2.rotation.z = -0.5; C.add(c2); }
    else if (V.shape === 'nodule') { C.add(X.mesh(new T.SphereGeometry(0.15, 6, 4), cm, false)); const d = X.mesh(new T.SphereGeometry(0.06, 5, 3), cm2, false); d.position.set(0.08, 0.07, 0.08); C.add(d); }
    else { const s = X.mesh(new T.BoxGeometry(0.3, 0.17, 0.14), cm, false); s.rotation.z = (r() - 0.5) * 0.9; C.add(s); const s2 = X.mesh(new T.BoxGeometry(0.12, 0.08, 0.06), cm2, false); s2.position.set(-0.05, 0.02, 0.07); s2.rotation.z = s.rotation.z; C.add(s2); }
    return C;
  }
  function oreMats(W, V) {
    const k = 'ore' + V.c; if (W.hit[k]) return W.hit[k];
    const cr = V.shape === 'crystal';
    return (W.hit[k] = [mat({ color: V.c, specular: cr ? 0x8090a8 : 0x332a22, shininess: cr ? 60 : 14, flatShading: true, emissive: new T.Color(cr ? V.c2 : V.c), emissiveIntensity: cr ? 0.75 : 0.16 }), mat({ color: V.c2, flatShading: true })]);
  }
  // 礦脈露頭：從地面突出的一塊母岩，前面嵌著 max 塊礦（剩幾塊看得見幾塊）、腳邊散兩顆同種的小礦石；挖一次多一撮碎渣；採完母岩剩半截、前面一個空坑
  function vein(W, item, max, at, seed) {
    const V = SD.VEIN[item] || SD.VEIN.ore, Gp = new T.Group(), n = clamp(max, 1, 5), r = ART.rng(seed), [cm, cm2] = oreMats(W, V);
    Gp.position.set(at[0], 0, at[1]);
    const lumpM = mat({ map: X.rep('crag', W.pal), color: V.tint, flatShading: true }), lump = X.mesh(boulder(1.9, 1.7, 1.3, seed), lumpM); lump.position.set(0, 0.05, -0.2); lump.rotation.y = (r() - 0.5) * 0.8; Gp.add(lump);
    const chunks = [];
    for (let k = 0; k < n; k++) {
      const a = (k - (n - 1) / 2) * 0.55, C = chunkOf(V, cm, cm2, r); C.scale.setScalar(V.shape === 'crystal' ? 2.6 : 2.0);
      if (V.shape === 'crystal') C.position.set(Math.sin(a) * 0.6, 0.78 + (k % 2) * 0.16, 0.12 + Math.cos(a) * 0.22); else C.position.set(Math.sin(a) * 0.72, 0.4 + (k % 2) * 0.34 + r() * 0.06, 0.42 + Math.cos(a) * 0.3);   // 玄石的黑晶從母岩頂上冒出來
      Gp.add(C); chunks.push(C);
    }
    const lg = V.shape === 'crystal' ? new T.OctahedronGeometry(0.15, 0) : V.shape === 'nodule' ? new T.SphereGeometry(0.15, 6, 4) : new T.BoxGeometry(0.3, 0.17, 0.14);
    const loose = inst(lg, cm, [[-0.78, 0.1, 0.8, 0, r() * 3, 0.3, 1.1, V.shape === 'crystal' ? 1.8 : 1.1, 1.1], [0.62, 0.08, 0.92, 0, r() * 3, -0.2, 0.9, V.shape === 'crystal' ? 1.5 : 0.9, 0.9]], false); Gp.add(loose);   // 腳邊兩顆同種的小礦石（一批畫完）
    const rub = inst(new T.DodecahedronGeometry(0.09, 0), W.hit.rubM, Array.from({ length: 10 }, (_, i) => [(r() - 0.5) * 1.5, 0.04, 0.45 + r() * 0.55, r() * 3, r() * 3, 0, 0.7 + r() * 0.8, 0.5]), false);
    rub.userData.o3ov = 1; rub.count = 0; Gp.add(rub);
    const pit = X.mesh(new T.CircleGeometry(0.5, 10), W.hit.pitM, false, true); pit.rotation.x = -Math.PI / 2; pit.position.set(0, 0.02, 0.5); pit.scale.set(1.4, 0.9, 1); pit.visible = false; Gp.add(pit);
    W.scene.add(Gp);
    const o = reg(W, null, Gp, [at[0] - 1.1, 0, at[1] - 0.75, at[0] + 1.1, 1.5, at[1] + 1.05], [at[0] + 1.35, at[1] + 0.6]);   // 站在礦脈右邊（不擋住它）、朝左揮鎬
    ring(W, o, 1.3, 1.05, 0, 0.25);
    o.V = V; o.chunks = chunks; o.max = n;
    o.set = (left) => {
      chunks.forEach((c, k) => (c.visible = k < left)); loose.visible = left > 0;
      rub.count = left <= 0 ? 10 : Math.round(10 * (n - left) / (n + 1)); pit.visible = left <= 0; o.ring.visible = left > 0;
      lump.scale.y = left > 0 ? 1 : 0.5; lumpM.color.setHex(V.tint).multiplyScalar(left > 0 ? 1 : 0.6);
    };
    o.parts = () => ({ chunks: chunks.filter((c) => c.visible).length, empty: pit.visible, rubble: rub.count, ring: o.ring.visible });
    return o;
  }
  // 藥叢：一圈土、上面 max 叢藥草（寬葉、白花，採掉幾叢就少幾叢；採完剩翻過的土）
  function bush(W, max, at, seed) {
    const Gp = new T.Group(), n = clamp(max, 1, 5), r = ART.rng(seed), tilt = W.A.cam.pitch * Math.PI / 180;
    Gp.position.set(at[0], 0, at[1]);
    const soil = X.mesh(new T.CircleGeometry(0.75, 12), W.hit.soilM, false, true); soil.rotation.x = -Math.PI / 2; soil.position.y = 0.015; soil.scale.set(1, 0.8, 1); Gp.add(soil);
    const cv = ART.interTex('herb2', seed), plants = [];
    for (let k = 0; k < n; k++) { const a = k * 2.4 + r(), d = k ? 0.26 + r() * 0.12 : 0, p = X.standee(cv, 1.05, 1.05, tilt); p.position.set(Math.cos(a) * d, 0, Math.sin(a) * d * 0.7); Gp.add(p); plants.push(p); }
    const dug = inst(new T.SphereGeometry(0.16, 6, 3, 0, Math.PI * 2, 0, Math.PI / 2), W.hit.pitM, [[-0.3, 0, -0.05, 0, 0, 0, 1.3, 0.5, 1], [0.2, 0, 0.12, 0, 1, 0, 1, 0.45, 1.2], [0.05, 0, -0.25, 0, 2, 0, 0.9, 0.4, 0.9]], false); dug.userData.o3ov = 1; Gp.add(dug);
    W.scene.add(Gp);
    const o = reg(W, null, Gp, [at[0] - 0.8, 0, at[1] - 0.6, at[0] + 0.8, 1.15, at[1] + 0.6], [at[0] - 1.2, at[1] + 0.55]);
    ring(W, o, 1.0, 0.8);
    o.plants = plants;
    o.set = (left) => { plants.forEach((p, k) => { p.visible = k < left; p.position.y = 0; p.scale.setScalar(1); }); dug.visible = left <= 0; o.ring.visible = left > 0; };
    o.parts = () => ({ chunks: plants.filter((p) => p.visible).length, empty: dug.visible, ring: o.ring.visible });
    return o;
  }
  // 獸跡：地上一串爪印（五個、照一個方向走）；faint＝舊的、淡，沒有亮環（這裡追不到東西）
  function prints(W, at, faint) {
    const Gp = new T.Group(); Gp.position.set(at[0], 0, at[1]);
    const pm = W.hit[faint ? 'pawF' : 'paw'] || (W.hit[faint ? 'pawF' : 'paw'] = mat({ map: itx('paw'), alphaTest: 0.4, color: faint ? 0x9a8a78 : 0xffffff })), paws = [], glow = [];
    for (let i = 0; i < 5; i++) {
      const x = -0.8 + i * 0.4, z = (i % 2 ? -0.14 : 0.14) - i * 0.06, m = X.mesh(new T.PlaneGeometry(0.36, 0.36), pm, false, true); m.rotation.x = -Math.PI / 2; m.rotation.z = -1.35; m.position.set(x, 0.02 + i * 0.001, z); Gp.add(m); paws.push(m);
      if (!faint) { const g = new T.Mesh(W.hit.ringG, W.hit.glowM); g.rotation.x = -Math.PI / 2; g.scale.set(0.6, 0.6, 1); g.position.set(x, 0.04, z); g.visible = false; g.userData.o3ov = 1; Gp.add(g); glow.push(g); }
    }
    W.scene.add(Gp);
    const o = reg(W, null, Gp, [at[0] - 1.0, 0, at[1] - 0.55, at[0] + 1.0, 0.3, at[1] + 0.55], [at[0] - 1.35, at[1] + 0.45]);
    if (!faint) ring(W, o, 1.25, 0.75);
    o.glow = glow;
    return o;
  }
  // 營地：踩平的一片空地、一圈石頭的火塘、坑裡的柴、後面一根當凳子的圓木、旁邊堆著身上帶的柴（最多 4 根）；生了火有火苗、煙、地上的暖色光池（光照到四周走 uP1：W.fireLight）
  function firepit(W, at, basin) {   // basin：城裡的營地＝破鐵盆加幾塊磚（DEV-ART3-i 後巷；不是野外的石圈）
    const Gp = new T.Group(); Gp.position.set(at[0], 0, at[1]);
    if (!basin) { const clear = X.mesh(new T.CircleGeometry(2.0, 20), mat({ map: itx('camp'), alphaTest: 0.5 }), false, true); clear.rotation.x = -Math.PI / 2; clear.position.y = 0.012; clear.scale.set(1.2, 0.95, 1); Gp.add(clear); }
    if (basin) { const ir = mat({ color: 0x2c2420, specular: 0x333333, shininess: 20, flatShading: true }), b = X.mesh(new T.CylinderGeometry(0.62, 0.5, 0.3, 9, 1, true), ir); b.material.side = T.DoubleSide; b.position.y = 0.2; b.rotation.z = 0.06; Gp.add(b); Gp.add(inst(new T.BoxGeometry(0.34, 0.16, 0.18), mat({ map: X.rep('brick', W.pal) }), [[-0.45, 0.03, 0.42, 0, 0.3, 0], [0.5, 0.03, 0.38, 0, -0.4, 0], [0.05, 0.03, -0.55, 0, 0.1, 0], [-0.75, 0.08, -0.1, 0.3, 1.2, 0], [0.82, 0.03, -0.2, 0, 0.9, 0]])); }
    else Gp.add(inst(new T.DodecahedronGeometry(0.2, 0), stoneMat(W), Array.from({ length: 12 }, (_, k) => { const a = k / 12 * Math.PI * 2; return [Math.cos(a) * 0.66, 0.12, Math.sin(a) * 0.52, k, k * 2, 0, 1, 0.7, 1]; })));
    const ashM = mat({ color: 0x4a4642, emissive: new T.Color(0xff5a1a), emissiveIntensity: 0 }), ash = X.mesh(new T.CircleGeometry(0.4, 10), ashM, false, true); ash.rotation.x = -Math.PI / 2; ash.position.y = 0.03; Gp.add(ash);
    const logM = mat({ color: 0x2e2018 }), logG = new T.CylinderGeometry(0.06, 0.07, 0.8, 6);
    Gp.add(inst(logG, logM, [[0, 0.1, 0, Math.PI / 2, 0, 0.5], [0, 0.12, 0, Math.PI / 2, 0, -0.6], [0, 0.16, 0, Math.PI / 2, 0, 1.6]]));
    const seat = X.mesh(new T.CylinderGeometry(0.17, 0.17, 1.3, 7), mat({ map: X.rep('timber', W.pal) })); seat.rotation.set(0, 0.25, Math.PI / 2); seat.position.set(-0.1, 0.17, -1.05); Gp.add(seat);
    const stock = inst(new T.CylinderGeometry(0.07, 0.08, 0.75, 6), mat({ map: X.rep('timber', W.pal) }), [[-1.05, 0.08, 0.15, Math.PI / 2, 0.3, 0], [-1.05, 0.08, 0.32, Math.PI / 2, 0.35, 0], [-1.05, 0.22, 0.24, Math.PI / 2, 0.25, 0], [-1.05, 0.08, -0.02, Math.PI / 2, 0.4, 0]]); stock.count = 0; Gp.add(stock);
    const ft = X.tx(ART.standTex('flame', W.pal)), fm = mat({ map: ft, emissive: new T.Color(0xffffff), emissiveMap: ft, emissiveIntensity: 1, alphaTest: 0.5, side: T.DoubleSide }), flame = new T.Group();
    [0, Math.PI / 3, -Math.PI / 3].forEach((a, i) => { const p = X.mesh(new T.PlaneGeometry(0.78 - i * 0.1, 1.05 - i * 0.12), fm, false, false); p.position.y = 0.52 - i * 0.05; p.rotation.y = a + 0.4; flame.add(p); });
    Gp.add(flame); W.fires.push(fm);
    const pool = new T.Mesh(new T.PlaneGeometry(5.6, 5.6), W.hit.poolM); pool.rotation.x = -Math.PI / 2; pool.position.y = 0.03; pool.renderOrder = 1; pool.userData.o3ov = 1; Gp.add(pool);
    const pot = new T.Group(), potM = mat({ color: 0x2a2c30, specular: 0x444444, shininess: 25 });
    [0, 2.1, 4.2].forEach((a) => { const l = X.mesh(new T.CylinderGeometry(0.025, 0.025, 1.3, 4), logM); l.position.set(Math.cos(a) * 0.32, 0.6, Math.sin(a) * 0.26); l.rotation.set(Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25); pot.add(l); });
    const kettle = X.mesh(new T.CylinderGeometry(0.24, 0.18, 0.28, 8), potM); kettle.position.y = 0.72; pot.add(kettle); pot.visible = false; Gp.add(pot);
    const bed = X.mesh(new T.PlaneGeometry(1.5, 0.75), mat({ map: itx('bedroll') }), false, true); bed.rotation.x = -Math.PI / 2; bed.rotation.z = 0.15; bed.position.set(1.25, 0.04, 0.85); bed.visible = false; Gp.add(bed);
    W.scene.add(Gp);
    const o = reg(W, null, Gp, [at[0] - 0.9, 0, at[1] - 0.75, at[0] + 0.9, 1.2, at[1] + 0.75], [at[0] + 1.1, at[1] + 0.55]);
    ring(W, o, 1.2, 1.0);
    o.flame = flame; o.pool = pool; o.pot = pot; o.bed = bed; o.stock = stock; o.ash = ashM;
    o.parts = () => ({ lit: flame.visible, pool: pool.visible, pot: pot.visible, stock: stock.count });
    o.set = (lit, wood, cook) => { flame.visible = lit; flame.scale.setScalar(1); pool.visible = lit; ashM.emissiveIntensity = lit ? 0.5 : 0; logM.color.setHex(lit ? 0x1a120c : 0x2e2018); stock.count = clamp(wood || 0, 0, 4); pot.visible = !!(cook && lit); bed.visible = false; };
    return o;
  }
  // 柴：一截劈柴的木墩、旁邊一大堆碼好的柴（下四、中三、上二）
  function woodObj(W, at, seed) {
    const Gp = new T.Group(), r = ART.rng(seed); Gp.position.set(at[0], 0, at[1]);
    const stump = X.mesh(new T.CylinderGeometry(0.26, 0.3, 0.42, 8), mat({ color: 0x6a4a2e })); stump.position.set(-0.55, 0.21, -0.2); Gp.add(stump);
    const L = []; [[4, 0.09], [3, 0.25], [2, 0.41]].forEach(([n, y]) => { for (let i = 0; i < n; i++) L.push([(r() - 0.5) * 0.12, y, (i - (n - 1) / 2) * 0.17, 0, (r() - 0.5) * 0.12, Math.PI / 2, 1, 0.9 + r() * 0.2, 1]); });
    const pile = inst(new T.CylinderGeometry(0.085, 0.085, 1.1, 6), mat({ color: 0xb07a44 }), L);
    pile.position.set(0.25, 0, 0.1); Gp.add(pile);
    W.scene.add(Gp);
    const o = reg(W, null, Gp, [at[0] - 0.85, 0, at[1] - 0.45, at[0] + 0.85, 0.8, at[1] + 0.6], [at[0] + 1.05, at[1] + 0.6]);
    ring(W, o, 1.0, 0.75, 0.05, 0.1);
    o.pile = pile;
    return o;
  }
  // 翻找處：翻倒的箱子、一堆翻過的土、灑出來的布袋（點＝探查）
  function lookObj(W, at, seed) {
    const Gp = new T.Group(), r = ART.rng(seed); Gp.position.set(at[0], 0, at[1]);
    const crate = X.mesh(X.boxU(0.62, 0.62, 0.62), mat({ map: X.rep('crate', W.pal) })); crate.position.set(-0.28, 0.27, -0.05); crate.rotation.set(0.15, 0.5 + r() * 0.3, 0.62); Gp.add(crate);
    const mound = X.mesh(new T.SphereGeometry(0.5, 7, 4, 0, Math.PI * 2, 0, Math.PI / 2), mat({ color: 0x5a4030, flatShading: true })); mound.scale.y = 0.55; mound.position.set(0.42, 0, 0.12); Gp.add(mound);
    const sack = X.mesh(new T.SphereGeometry(0.2, 6, 4), mat({ color: 0x9a8a62, flatShading: true })); sack.scale.set(1.3, 0.6, 0.9); sack.position.set(0.05, 0.1, 0.45); Gp.add(sack);
    W.scene.add(Gp);
    const o = reg(W, null, Gp, [at[0] - 0.8, 0, at[1] - 0.5, at[0] + 0.85, 0.85, at[1] + 0.65], [at[0] + 1.1, at[1] + 0.5]);
    ring(W, o, 1.0, 0.8, 0.05, 0.1);
    o.crate = crate;
    return o;
  }

  // 已經畫在場景裡的東西（房子、井、坑口…）：照外框收那一塊裡的 mesh（第一次問才收）
  function boxObj(W, key, box, stand) {
    let o = W.hit.objs[key]; if (o) return o;
    o = reg(W, key, null, box, stand); W.scene.updateMatrixWorld();
    const skip = new Set([W.ground, W.pc].concat(W.npcs, W.walkers, W.puddles)), bb = new T.Box3(), c = new T.Vector3(), sz = new T.Vector3();
    W.scene.traverse((m) => {
      if (!m.isMesh || m.isInstancedMesh || skip.has(m) || m.userData.o3ov || m.material.type === 'MeshBasicMaterial' && m.material.transparent) return;
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      bb.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld); bb.getCenter(c); bb.getSize(sz);
      const inBox = () => c.x > box[0] && c.x < box[3] && c.y >= box[1] - 0.05 && c.y < box[4] && c.z > box[2] && c.z < box[5];
      if (sz.x > 12 || sz.z > 12) { const pr = proxyOf(m, (pt) => { bb.min.set(pt[2], pt[3], pt[4]); bb.max.set(pt[5], pt[6], pt[7]); bb.applyMatrix4(m.matrixWorld); bb.getCenter(c); return inBox(); }); if (pr) o.meshes.push(pr); return; }   // 合批的大 mesh：只挑外框中心在框裡的那幾段
      if (inBox()) o.meshes.push(m);
    });
    return o;
  }
  // v2 前置：合批後的 hit-proxy——大 mesh 裡屬於這個物件的那幾段（js/ui_local3d.js bake 記的 geometry.userData.parts）抄成一個小 mesh，掛在原 mesh 底下、自己不畫（layers 關掉），加亮層疊在它身上
  function proxyOf(m, want) {
    const parts = m.geometry.userData.parts, A = m.geometry.attributes; if (!parts) return null;
    const pick = parts.filter(want); if (!pick.length) return null;
    const g = new T.BufferGeometry(); ['position', 'uv'].forEach((k) => { const a = A[k], n = a.itemSize, out = []; pick.forEach((pt) => { for (let i = pt[0]; i < pt[0] + pt[1]; i++) for (let j = 0; j < n; j++) out.push(a.array[i * n + j]); }); g.setAttribute(k, new T.Float32BufferAttribute(out, n)); });
    const pr = new T.Mesh(g, m.material); pr.layers.disableAll(); pr.castShadow = pr.receiveShadow = false; pr.userData.o3ov = 1; m.add(pr); return pr;
  }
  function onBuild(W) {
    T = X.T();
    W.hit = { objs: {}, cur: [] };
    const fl = W.fireLight = new T.PointLight(0xff8a3a, 0, 6.5, 1.4); fl.userData = { base: 0, flick: true }; W.scene.add(fl); W.lights.push(fl);   // 火塘的光：只記位置與強度（js/ui_local3d.js 交給 uP1）
    W.hit.hlm = new T.MeshBasicMaterial({ color: 0x3c2e1a, blending: T.AdditiveBlending, transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    const add = (c, o) => new T.MeshBasicMaterial(Object.assign({ color: c, blending: T.AdditiveBlending, transparent: true, depthWrite: false, fog: false }, o));
    W.hit.ringG = new T.PlaneGeometry(1, 1);
    W.hit.ringM = add(0xffc860, { map: itx('ring'), opacity: 0.9 });
    const RI = W.hit.rings = new T.InstancedMesh(W.hit.ringG, W.hit.ringM, 16); RI.count = 0; RI.renderOrder = 2; RI.castShadow = false; RI.receiveShadow = false; RI.frustumCulled = false; RI.userData.o3ov = 1; W.scene.add(RI);
    W.hit.glowM = add(0xffe0a0, { map: itx('ring') });
    W.hit.poolM = add(0xff9a48, { map: itx('pool'), opacity: 0.5 });
    W.hit.rubM = mat({ color: 0x6a5a4c, flatShading: true });
    W.hit.pitM = mat({ color: 0x2e2016 });
    W.hit.soilM = mat({ color: 0x3a2618 });
    // 演出用的東西（全場一份）：碎塊（一批畫完）、塵／葉／火星（一團點）、飛向主角的礦塊、一捆柴、營火的煙
    const fx = W.hit.fx = {};
    fx.shardM = new T.MeshBasicMaterial({ color: 0xd8d0c8 });   // 飛散的碎塊：不打光（一批、著色器最省）
    fx.shards = new T.InstancedMesh(new T.DodecahedronGeometry(0.17, 0), fx.shardM, 8); fx.shards.visible = false; fx.shards.castShadow = false; fx.shards.frustumCulled = false;
    for (let i = 0; i < 8; i++) fx.shards.setColorAt(i, new T.Color(0xffffff));
    // 礦鎬：一片面向鏡頭的立牌，掛在主角手邊的支點上轉（揮上去、砸下來）
    fx.pick = new T.Group(); const pk = X.mesh(new T.PlaneGeometry(1.15, 1.15), new T.MeshBasicMaterial({ map: itx('pick'), alphaTest: 0.5, side: T.DoubleSide }), false, false); pk.position.set(0.36, 0.36, 0); fx.pick.add(pk); fx.pick.visible = false;
    const pts = (n, size) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(n * 4), 4)); const m = new T.Points(g, new T.PointsMaterial({ size, map: X.tx(ART.dotTex('#ffffff', true)), transparent: true, depthWrite: false, vertexColors: true, alphaTest: 0.02 })); m.frustumCulled = false; m.visible = false; return m; };
    fx.puff = pts(16, 0.7); fx.smoke = pts(14, 0.9);
    fx.nug = X.mesh(new T.OctahedronGeometry(0.2, 0), new T.MeshBasicMaterial({ color: 0xffffff }), false, false); fx.nug.visible = false;
    fx.bundle = inst(new T.CylinderGeometry(0.06, 0.07, 0.8, 5), mat({ color: 0x9a6a3c }), [[0, 0, -0.07, Math.PI / 2, 0, 0.2], [0, 0.08, 0.02, Math.PI / 2, 0, 0.1], [0, 0, 0.09, Math.PI / 2, 0, 0.25]], false); fx.bundle.visible = false; fx.bundle.frustumCulled = false;
    Object.keys(fx).forEach((k) => { if (fx[k].isObject3D) { fx[k].userData.o3ov = 1; W.scene.add(fx[k]); } });
    // 先編好加亮那一層的著色器（第一次移上去才不會卡一下）：兩個看不到的小片
    const warm = (m) => { const w = new T.Mesh(new T.PlaneGeometry(0.01, 0.01), m); w.position.set(0, -50, 0); w.userData.o3ov = 1; W.scene.add(w); };
    warm(W.hit.hlm); warm(hlMat(W, X.tx(ART.dotTex('#fff')), T.DoubleSide));
  }
  function hlMat(W, map, side) { return new T.MeshBasicMaterial({ map, alphaTest: 0.5, color: 0x6a5232, side, blending: T.AdditiveBlending, transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }); }
  // 加亮那一層：每個 mesh 疊一份同形狀、加法混色的（只做一次，之後切 visible）；一批畫的（InstancedMesh）疊同一批
  function ovOf(W, o) {
    if (o.ov) return o.ov;
    o.ov = o.meshes.map((m) => {
      const M = m.material, al = !Array.isArray(M) && M.map && M.alphaTest > 0, om2 = al ? hlMat(W, M.map, M.side) : W.hit.hlm;
      let om; if (m.isInstancedMesh) { om = new T.InstancedMesh(m.geometry, om2, m.instanceMatrix.count); om.instanceMatrix = m.instanceMatrix; } else om = new T.Mesh(m.geometry, om2);
      om.userData.o3ov = 1; om.visible = false; om.castShadow = om.receiveShadow = false; om.renderOrder = 5; m.add(om); return om;
    });
    return o.ov;
  }
  function setHL(o) {
    const C = X.cur(); if (!C || o === HLOBJ) return;
    if (HLOBJ && HLOBJ.ov) HLOBJ.ov.forEach((m) => (m.visible = false));
    HLOBJ = o;
    if (o) ovOf(C.W, o).forEach((m, i) => { const src = o.meshes[i]; if (m.material !== C.W.hit.hlm && m.material.map !== src.material.map) m.material.map = src.material.map; if (src.isInstancedMesh) m.count = src.count; m.visible = !(X.E3 && o.box === null); });   // v2 大關⑤（?art=3e）：人改用後製後的雙色外框（js/stage3d_e3_hint.js），不再疊加亮   // 人換幀時貼圖會換：跟上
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
  // 點擊框蓋在物件投影出來的外框上；sq＝可互動物件（至少 MIN×MIN）
  function place(W, e, box, minW, sq) {
    const r = X.rectOf(W, box), mw = minW || 40, w = Math.max(r.w, mw), h = Math.max(r.h, sq ? mw : mw * 0.8);
    e.style.left = px(r.x + r.w / 2 - w / 2); e.style.top = px(r.y + r.h / 2 - h / 2); e.style.width = px(w); e.style.height = px(h);
    return r;
  }
  // 放大一個物件（灰窯鎮的鏡頭拉得遠：INTER 的 scale）：群組、外框、站位都繞著物件的中心放大
  function grow(o, k) {
    if (!k || k === 1 || !o.g) return o; const x = o.g.position.x, z = o.g.position.z, b = o.box;
    o.g.scale.setScalar(k); o.box = [x + (b[0] - x) * k, 0, z + (b[2] - z) * k, x + (b[3] - x) * k, b[4] * k, z + (b[5] - z) * k]; if (o.stand) o.stand = [x + (o.stand[0] - x) * k, z + (o.stand[1] - z) * k];
    return o;
  }
  // DEV-ART3-j：物件站在地面上（X.hAt：坡、凹地、平台、台階；只抬一次，外框跟著抬）
  function lift(W, o) { if (o.y !== undefined) return o; const y = o.y = X.hAt(W, o.g.position.x, o.g.position.z); if (!y) return o; o.g.position.y += y; if (o.box) { o.box = o.box.slice(); o.box[1] += y; o.box[4] += y; } if (o.stand) o.stand = o.stand.slice(); return o; }
  // 畫在場景裡、對到某顆按鈕的東西（鎮上：INTER.town；DEV-ART3-j 野外：INTER[區][小地點].objs）：{ id, k 名字, at（W.boxes 的鍵或擺設表 props 的種類）或 box [x0, y0, z0, x1, y1, z1], r, to 點了等於點哪個 testid, ring [rx, rz, cx, cz]＝腳下的亮環（那顆按鈕在、沒反灰、建築沒打烊才亮） }
  function objsOn(W, el, A, list, seen) {
    (list || []).forEach((t) => {
      let b = t.box || W.boxes[t.at];
      if (!b) { const p = (A.props || []).find((x) => x[0] === t.at); if (!p) return; const r = t.r; b = [p[1] - r[0], 0, p[2] - r[2], p[1] + r[0], r[1], p[2] + r[2]]; }
      const tb = t.to && q(el.parentNode, t.to); if (t.ring && t.to && !tb) return;   // 對到的按鈕不在（這裡沒有這件事）：不畫點擊框
      const o = boxObj(W, 'obj:' + (t.id || t.at), b, t.to ? [(b[0] + b[3]) / 2, b[5] + 0.5] : null);
      const hb = hitBox(el, '', o.key, 'o3-' + (t.id || t.at), 'obj', Object.assign({ 'aria-label': t.k, 'data-o3name': t.k }, t.to ? { 'data-o3for': t.to } : {}));
      place(W, hb, b, t.ring ? MIN : 36, !!t.ring);
      if (A.lay80 && t.to && /^bld-/.test(t.to) && X.doorBox) noDoor(W, hb, t.to.slice(4));   // layout80b：80×96 戶外爐棚的框（程式的 r 1.3×2.6×1.1＋最小 36 px）蓋到鐵鋪門下緣 → 框頂往下收到門底
      if (!t.ring) return;
      if (!o.g) { o.g = new T.Object3D(); o.g.position.set((b[0] + b[3]) / 2, b[1], (b[2] + b[5]) / 2); o.ring = { visible: true, rx: t.ring[0], rz: t.ring[1], cx: t.ring[2] || 0, cz: t.ring[3] || 0 }; }
      o.g.visible = true; o.ring.visible = !tb.disabled && !tb.classList.contains('off') && !tb.querySelector('.shut'); seen.push(o);
    });
  }
  // 物件的點擊框不蓋門：橫向重疊、又蓋到門矩形時，把框頂移到門底（框只往下縮，不動位置與寬）
  function noDoor(W, e, bid) {
    const db = X.doorBox(W, bid); if (!db) return; const d = X.rectOf(W, db), x = parseFloat(e.style.left), y = parseFloat(e.style.top), w = parseFloat(e.style.width), h = parseFloat(e.style.height), dB = d.y + d.h;
    if (x >= d.x + d.w || x + w <= d.x || y >= dB || y + h <= d.y) return;
    e.style.top = px(dB); e.style.height = px(Math.max(0, y + h - dB));
  }
  function past(slots, j) { const L = slots[slots.length - 1], P = slots[slots.length - 2] || [L[0] - 1, L[1]], n = j - slots.length + 1, dx = L[0] - P[0], dy = L[1] - P[1], d = Math.hypot(dx, dy) || 1; return [L[0] + (dy / d) * 1.9 * n, L[1] - (dx / d) * 1.9 * n]; }
  function ringAt(st, j) { const a = 2.4 + j * 0.95; return [st[0] + Math.cos(a) * 2.6, st[1] + 1.2 - Math.abs(Math.sin(a)) * 1.6]; }
  const woodN = () => { const g = G(); return g && g.countItem ? g.countItem('wood') + g.countItem('wood_wet') : 0; };

  // 營地件（火塘、柴、翻找處、舊獸跡）：荒野的小地點與 80×96 鎮上（gdtown）共用同一份——同 key、同模型、同大小（INTER 的 scale）
  const CAMP = { fire: (W, I, st) => firepit(W, I.fire || [st[0], st[1] + 2.4], I.basin), wood: (W, I, st, loc) => woodObj(W, I.wood || [st[0] - 2.6, st[1] + 1.6], loc.length * 5 + 3),
    look: (W, I, st, loc) => lookObj(W, I.look || [st[0] + 2.4, st[1] + 2.4], loc.length * 3 + 1), track0: (W, I, st) => prints(W, I.track0 || [st[0] + 1.4, st[1] + 3.6], true) };
  function campObj(W, loc, k, I, st) {
    const key = loc + ':' + k, H = W.hit; let o = H.objs[key];
    if (!o) { o = grow(CAMP[k](W, I, st, loc), I.scale); o.key = key; H.objs[key] = o; }
    return o;
  }
  // gdtown：鎮上的翻找處、舊獸跡併批次（X.bake，同材質一次畫；翻找時會轉的箱子留成 live）；火塘、柴有會動／InstancedMesh 的零件，不併。荒野不走這裡
  const BAKE = { look: 1, track0: 1 };
  function baked(W, o, k) {
    if (o.bk || !BAKE[k]) return o;
    if (o.crate) o.crate.userData.live = 1;
    const B = X.bake(o.g, true); W.scene.remove(o.g); W.scene.add(B); o.g = B; o.meshes = []; B.traverse((m) => { if (m.isMesh) o.meshes.push(m); }); o.bk = 1;
    return o;
  }
  function onLayout(C) {
    if (X.walking()) return;
    const W = C.W, el = C.el, S = C.S, A = W.A, H = W.hit, loc = S.loc;
    if (!H) return;
    if (!H.warm) {   // 先編好著色器（演出用的東西平常藏著，編的時候先亮出來；第一次演才不會卡一下）
      // 軟體算圖（SwiftShader）第一次真的畫到才編譯：擺在鏡頭中間畫一幀（之後馬上收起來、畫正式的那一幀）
      H.warm = 1; const F = H.fx, hid = Object.keys(F).filter((k) => F[k].isObject3D && !F[k].visible), tg = W.tgt || [0, 0];
      hid.forEach((k) => { F[k].visible = true; F[k].userData.p0 = F[k].position.clone(); F[k].position.set(tg[0], 0.4, tg[1]); });
      const pc = F.puff.geometry.attributes.color; pc.array.fill(1); pc.needsUpdate = true;
      try { const R0 = S3.renderer(); ['swing', 'strike', 'crouch'].forEach((n) => [0, 1].forEach((f) => R0.initTexture(X.tx(SS.pose(n, f))))); R0.compile(W.scene, W.cam); L3._t.draw(); } catch (e) { /* 編不了就算了：第一次演慢一點 */ }
      pc.array.fill(0); pc.needsUpdate = true;
      hid.forEach((k) => { F[k].visible = false; F[k].position.copy(F[k].userData.p0); });
    }
    const I = (SD.INTER[W.a] || {})[loc] || {}, sp = A.spots[loc], st = sp ? (sp.stand || sp.at) : [0, 0], seen = [];
    if (COOKLOC !== loc) { COOKOPEN = false; COOKLOC = loc; }
    const show = (o) => { if (o && o.g) { lift(W, o); o.g.visible = true; seen.push(o); } return o; };
    H.camp = null;
    if (!C.C.town) {
      // 採集點：DOM 的 gpt-* 就是點擊框，挪到物件上
      const pts = window.SHL_DATA.WILDS[loc] ? G().wildPoints(loc) : [], ns = G().nodeState ? G().nodeState(loc) : { pts: {} }, used = { ore: 0, herb: 0, track: 0 };
      el.querySelectorAll('.gpt[data-a=gpt]').forEach((e) => {
        const id = e.getAttribute('data-v'), p = pts.find((x) => x.id === id); if (!p) return;
        const kind = p.kind, key = loc + ':' + id + ':' + (p.item || p.enemy), slots = I[kind] || [], j = used[kind]++;
        const at = slots[j] || (slots.length && kind === 'herb' ? past(slots, j) : ringAt(st, j + (kind === 'herb' ? 3 : kind === 'track' ? 5 : 0))); // DEV-WILD-a：藥叢點比擺設表多（岔口路邊、時令草）時，接在最後一格後面往外排，不繞回站位附近
        let o = H.objs[key];
        if (!o) { const mx = Math.max(p.max, ns.pts[id] || 0); o = kind === 'ore' ? vein(W, p.item, mx, at, id.length * 13 + j * 7 + 5) : kind === 'herb' ? bush(W, mx, at, j * 11 + 3) : prints(W, at, false); grow(o, I.scale); o.key = key; o.pid = id; o.kind = kind; H.objs[key] = o; }
        const left = ns.pts[id] || 0;
        if (o.set) o.set(left); else if (o.ring) o.ring.visible = left > 0;
        show(o); tag(e, key, 'gpt'); e.setAttribute('aria-label', (p.label || '') + ' ' + left);
        if (left <= 0) e.setAttribute('aria-disabled', 'true'); else e.removeAttribute('aria-disabled');
        place(W, e, o.box, MIN, true);
      });
      // 營地與火塘：原本的營火位（.gpt.fire）當點擊框
      const fe = el.querySelector('.gpt.fire');
      if (fe) {
        const key = loc + ':fire', o = campObj(W, loc, 'fire', I, st);
        o.set(!!S.fire, woodN(), COOKOPEN); show(o); H.camp = o;
        const f = W.fireLight; f.position.set(o.g.position.x, o.g.position.y + 0.7, o.g.position.z); f.userData.base = S.fire ? 1.0 : 0; f.intensity = f.userData.base * (SD.MOOD[W.phase] || SD.MOOD.day).lamp;
        H.poolM.opacity = W.phase === 'night' ? 0.3 : W.phase === 'dusk' || W.phase === 'dawn' ? 0.38 : 0.42;
        fireTick(W, 0);
        fe.setAttribute('data-testid', 'o3-fire'); fe.setAttribute('data-o3menu', 'fire'); tag(fe, key, 'fire'); fe.setAttribute('aria-label', '營地・火塘'); place(W, fe, o.box, MIN, true);
      }
      // 柴、翻找處（點＝探查）、舊獸跡（這裡沒有獸跡點時；點＝追蹤）
      if (q(el.parentNode, 'act-wood')) {
        const key = loc + ':wood', o = campObj(W, loc, 'wood', I, st);
        show(o); place(W, hitBox(el, '', key, 'o3-wood', 'wood', { 'data-o3for': 'act-wood', 'aria-label': '柴' }), o.box, MIN, true);
      }
      if (q(el.parentNode, 'btn-explore')) {
        const key = loc + ':look', o = campObj(W, loc, 'look', I, st);
        show(o); place(W, hitBox(el, '', key, 'o3-look', 'look', { 'data-o3for': 'btn-explore', 'aria-label': '翻找（探查）' }), o.box, MIN, true);
      }
      if (q(el.parentNode, 'act-track') && !pts.some((p) => p.kind === 'track')) {   // 有獸跡點時，那些點本身就是獸跡
        const key = loc + ':track0', o = campObj(W, loc, 'track0', I, st);
        show(o); place(W, hitBox(el, '', key, 'o3-track', 'track', { 'data-o3for': 'act-track', 'aria-label': '獸跡' }), o.box, 44);
      }
      // 小地點自己的建築（礦戶的矮屋、收料）
      Array.from(el.children).filter((e) => e.classList.contains('bld')).forEach((e, i) => {
        const b = (I.blds && I.blds[i]) || W.boxes[e.getAttribute('data-v')]; if (!b) return;   // DEV-ART3-f：擺設表畫了的（後巷）照 W.boxes
        const o = boxObj(W, 'bld:' + loc + ':' + i, b, [(b[0] + b[3]) / 2, b[5] + 0.5]); tag(e, o.key, 'bld'); place(W, e, b);
      });
      objsOn(W, el, A, I.objs, seen);   // DEV-ART3-j：畫了、對到按鈕的東西（岔路石＝看石、路障橫木＝看路障、建築門口的亮環）
      actList(el);
    } else {
      // 鎮上：房子、街上的人、路人
      el.querySelectorAll('.bld[data-testid^=bld-]').forEach((e) => {
        const id = e.getAttribute('data-testid').slice(4), b = W.boxes[id]; if (!b || (W.A.lay80 && id === 'gate')) return;   // layout80b (D)：80×96 牌樓只是景
        boxObj(W, 'bld:' + id, b, [(b[0] + b[3]) / 2, b[5] + 0.45]); tag(e, 'bld:' + id, 'bld');
      });
      const figs = el.querySelectorAll('.fig[data-a=street]');
      figs.forEach((e, i) => { const m = e._m3 || W.npcs[i]; if (m) { e._m3 = m; tag(e, 'npc:' + i, 'npc'); if (TALK()) e.setAttribute('data-o3menu', 'npc'); } });   // DEV-UI2-c：點人＝小選單（?bp=0 照舊直接說話）
      const menuOn = !!(q(el.parentNode, 'black-pick') || q(el.parentNode, 'hand-pass'));
      foldTown(el.parentNode);
      el.querySelectorAll('.walker').forEach((e) => {
        if (!e._w3) return; e._m3 = e._w3;
        const ic = e.querySelector('.px'), kid = e.classList.contains('kid') || /ic-fig_child/.test(ic ? ic.className : '');
        if (kid) { if (e.classList.contains('kid')) tag(e, 'walker', 'kid', false); return; }   // 孩子：照舊（只有照顧類的動作），不給下手的選單
        if (!menuOn && !e.getAttribute('data-who')) return;   // DEV-FOLK：路人、巡邏兵都是有名字的人（data-who），一律有選單
        tag(e, 'walker', 'walker', false); e.setAttribute('data-o3menu', 'walker'); e.classList.add('o3w');
      });
      // 鎮上畫了的東西：井、委託板、鐵匠爐
      objsOn(W, el, A, SD.INTER[W.a] && SD.INTER[W.a].town, seen);
      // gdtown（layout80b 延後 8）：80×96 灰窯鎮上也畫棚戶 GD-12、稅卡 GD-11 的營地件（位置＝JSON interactables，經 js/stage3d_e3_town.js 寫進 INTER）；
      // 點擊框與動作在 js/stage3d_e3_camp.js（借那個地點的野外情境，SHL_SITES.atSite）。火只在生的那一處亮（S.fireAt）；燈光用 JSON 既有的 CAMP_GD12／CAMP_GD11，不另加
      if (A.lay80 && W.a === 'huiyao') ['gd12', 'gd11'].forEach((id) => { const J = (SD.INTER.huiyao || {})[id], sp = A.spots[id]; if (!J || !sp) return;
        const T3 = H.town3 = H.town3 || {}; T3[id] = {};
        Object.keys(CAMP).forEach((k) => { const o = show(baked(W, campObj(W, id, k, J, sp.stand), k)), j = J.j3 && J.j3[k]; T3[id][k] = o; if (k === 'fire') { o.set(!!S.fire && S.fireAt === id, 0, false); if (S.fire && S.fireAt === id) H.camp = o; }   // gdtown2：生了火的那一處＝H.camp（fireTick 只動火苗、煙）
          if (j) { o.box[4] = o.box[1] + j.h; if (!j.cs) o.g.traverse((m) => { if (m.isMesh) m.castShadow = false; }); } }); });   // gdtown2：點擊框高、投不投影照 JSON（v2.0.6 height／cast_shadow）
    }
    // 主角＝探查（捷徑；看得見的入口是翻找處）
    const pe = el.querySelector('.lc-pc');
    if (pe && q(el.parentNode, 'btn-explore')) { tag(pe, 'pc', 'pc'); pe.setAttribute('data-o3for', 'btn-explore'); pe.setAttribute('aria-label', '主角（探查）'); H.objs.pc = H.objs.pc || { meshes: [W.pc], box: null }; }
    // 小地點：從別處看那個坑口／屋子（點＝走過去）；名牌本身也算同一個物件
    if (!W.A.lay66) el.querySelectorAll('[data-a=spot]').forEach((b) => {   // redoA1：66×54 不再有「點小地點＝走過去」的框
      const id = b.getAttribute('data-v'); if (id === loc) return;
      const J = (SD.INTER[W.a] || {})[id], sb = J && (typeof J.spot === 'string' ? W.boxes[J.spot] : J.spot); if (!sb) return;
      const o = boxObj(W, 'spot:' + id, sb, null); tag(b, o.key, 'spot');
      place(W, hitBox(el, '', o.key, 'o3-spot-' + id, 'spot', { 'data-o3for': 'spot-' + id, 'aria-label': b.textContent }), sb, 44);
    });
    // 加亮那一層先做好（藏著；移上去時只切換，不在滑鼠移動時建東西）
    Object.keys(H.objs).forEach((k) => ovOf(W, H.objs[k]));
    // 不在這個小地點的採集物件收起來
    (H.cur || []).forEach((o) => { if (seen.indexOf(o) < 0 && o.g) o.g.visible = false; });
    H.cur = seen;
    rings(W, seen.concat(H.extra || []));   // extra：DEV-ART3-f 分區的出口（js/ui_local3d_exit.js）
    if (!H.camp || C.C.town) { if (!H.camp) H.fx.smoke.visible = false; W.fireLight.userData.base = 0; W.fireLight.intensity = 0; }   // gdtown2：鎮上的營火不開 W.fireLight／uP1（燈光只有 JSON 的 CAMP 燈烘進 uLamp）
    // 重畫之後：還停在同一個東西上就把小卡補回來
    if (HLEL && !HLEL.isConnected) { const k = HLEL.getAttribute('data-o3'), n = k && el.querySelector('[data-o3="' + k + '"]'); HLEL = null; if (n && (n.matches(':hover') || n === document.activeElement)) hover(n); else hover(null); }
    if (MENU && !MENU.isConnected) MENU = null;
    // 重畫會把焦點弄丟：鍵盤停在哪個物件上，就還給它
    if (FOCUS && (!document.activeElement || document.activeElement === document.body)) { const n = q(el, FOCUS); if (n) n.focus({ preventScroll: true }); }
  }

  // 野外：下方行動列收成場景右下角一顆鍵盤小鈕（預設收起；展開＝原本的行動列）；烹食與配方面板從火塘打開
  const KBD = '<svg viewBox="0 0 20 14" width="20" height="14" aria-hidden="true"><rect x="0.5" y="0.5" width="19" height="13" rx="1.5" fill="none" stroke="currentColor"/><g fill="currentColor"><rect x="3" y="3" width="2" height="2"/><rect x="6.5" y="3" width="2" height="2"/><rect x="10" y="3" width="2" height="2"/><rect x="13.5" y="3" width="2" height="2"/><rect x="3" y="6.5" width="2" height="2"/><rect x="6.5" y="6.5" width="2" height="2"/><rect x="10" y="6.5" width="2" height="2"/><rect x="13.5" y="6.5" width="2" height="2"/><rect x="5" y="10" width="10" height="1.5"/></g></svg>';
  function actList(el) {
    const root = el.parentNode, acts = q(root, 'wild-acts'), rec = q(root, 'recipes'); if (!acts) return;
    acts.classList.add('o3c'); acts.classList.toggle('o3open', LISTOPEN);
    let tg = q(root, 'o3-acts');
    if (!tg) { tg = document.createElement('button'); tg.className = 'btn o3list'; tg.setAttribute('data-testid', 'o3-acts'); tg.setAttribute('data-o3ui', 'list'); tg.innerHTML = KBD; root.insertBefore(tg, acts); }
    tg.setAttribute('aria-expanded', LISTOPEN ? 'true' : 'false'); tg.classList.toggle('on', LISTOPEN);
    const lb = LISTOPEN ? '收起行動清單' : '行動清單（鍵盤與備用；也可以直接點畫面上的東西）'; tg.setAttribute('aria-label', lb); tg.title = lb;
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
    else if (k === 'npc') { const s = h.querySelector(':scope > span'); name = s ? s.textContent.trim() : '鎮民'; rows.push(h.hasAttribute('data-o3menu') ? '點＝交談與能做的事' : '點＝交談'); if (h.hasAttribute('data-o3menu')) menuItems('npc', all, h).slice(0, -1).forEach((it) => rows.push(it.grp + '：' + it.label)); }
    else if (k === 'kid') { name = h.getAttribute('title') || '孩子'; }
    else if (k === 'walker') { name = '路人'; menuItems('walker', all).forEach((it) => rows.push(it.label)); }
    else if (k === 'obj') { name = h.getAttribute('data-o3name'); const t = h.getAttribute('data-o3for'), b = t && q(all, t), s = b && b.querySelector('span'); if (s) rows.push('點＝' + Array.from(s.childNodes).filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').trim()); }
    else {
      const I = btnInfo(q(all, h.getAttribute('data-o3for'))); if (I) { name = I.name; if (line(I)) rows.push(line(I)); if (I.bad.length) bad.push.apply(bad, I.bad); }
      if (k === 'pc') rows.push('點主角＝四處翻找');
      if (k === 'look') { name = '翻找・' + name; rows.push('翻倒的箱子、翻過的土：四處翻找'); }
      if (k === 'track') bad.push('附近已無獸跡');   // 只有這裡沒有獸跡點時才有這一片舊獸跡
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
    // DEV-ART3-g：右、左、上、下四個位置挑一個蓋到別的可互動物件最少的
    const er = C.el.getBoundingClientRect(), r0 = h.getBoundingClientRect(), r = { x: r0.left - er.left, y: r0.top - er.top, w: r0.width, h: r0.height }, cw = c.offsetWidth, ch = c.offsetHeight;
    const others = Array.from(C.el.querySelectorAll('[data-o3]')).filter((e) => e !== h && e.getAttribute('data-o3') !== h.getAttribute('data-o3') && e.getClientRects().length).map((e) => { const b = e.getBoundingClientRect(); return { x: b.left - er.left, y: b.top - er.top, w: b.width, h: b.height }; });
    const ov = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
    // 都會蓋到的話退到場景的四個角（離物件近的優先）
    const cand = [[r.x + r.w + 8, r.y], [r.x - cw - 8, r.y], [r.x + r.w / 2 - cw / 2, r.y - ch - 6], [r.x + r.w / 2 - cw / 2, r.y + r.h + 6], [4, 40], [er.width - cw - 4, 40], [4, er.height - ch - 34], [er.width - cw - 40, er.height - ch - 4]].map(([x, y], i) => {
      const p = { x: clamp(x, 4, er.width - cw - 4), y: clamp(y, 36, er.height - ch - 4), w: cw, h: ch };
      return Object.assign(p, { s: (others.reduce((s, o) => s + ov(p, o), 0) + ov(p, r) * 4) * 1000 + (i < 4 ? 0 : Math.hypot(p.x - r.x, p.y - r.y)) });
    });
    const best = cand.reduce((a, b) => (b.s < a.s - 1 ? b : a));
    c.style.left = px(best.x); c.style.top = px(best.y);
  }
  function hover(h) {
    const C = X.cur(); if (!C) return;
    if (h === HLEL) return; HLEL = h;
    setHL(h ? objOf(C.W, h) : null); card(h);
  }

  // ================== 小選單（火塘：生火／添柴、烹食、露宿；路人：扒錢袋、對路人下手） ==================
  // DEV-UI2-c：路人、有名字的人的選項讀 SHL_PPL.acts（跟對話面板同一份清單）；有名字的人每組取最前面一項＋「更多…」打開對話面板
  const mtid = (tid) => 'o3m-' + tid.replace(/^(act|black|hand|btn)-/, '');
  function menuItems(kind, all, h) {
    const out = [], add = (tid, go) => { const b = q(all, tid); if (!b) return; const I = btnInfo(b); out.push({ tid: 'o3m-' + tid.replace(/^(act|black|hand)-/, ''), go: go || tid, label: I.name + (line(I) ? '　' + line(I) : ''), off: I.off || b.classList.contains('dis') }); };
    const PP = window.SHL_PPL, PS = window.SHL_DATA.PPL;
    if (kind === 'fire') { add('act-light'); add('act-addwood'); if (q(all, 'recipes')) out.push({ tid: 'o3m-cook', ui: 'cookopen', label: '烹食・配方' }); add('act-sleep'); }
    else if ((kind === 'npc' || (kind === 'walker' && h && h.getAttribute('data-who'))) && PP && h) {   // DEV-FOLK：路人照有名字的人（每組最前面一項＋「更多…」開他的對話面板）
      const npc = h.getAttribute(kind === 'npc' ? 'data-v' : 'data-who'), L = PP.acts(npc, { where: 'scene' });
      PS.GRP.forEach((g) => { const its = L.filter((x) => x.grp === g), x = its.find((y) => !y.off) || its[0]; if (x) out.push({ tid: mtid(x.tid), go: x.tid, npc, label: x.label, note: x.off ? x.why : x.note, off: x.off, grp: PS.GNAME[g] }); });
      out.push({ tid: 'o3m-more', go: 'npc-' + npc, npc, label: PS.STR.more, note: L.length > out.length ? (L.length - out.length) + ' 項・' + PS.STR.moreNote : PS.STR.moreNote });
    } else if (PP) PP.acts('walker', { where: 'scene' }).forEach((x) => out.push({ tid: mtid(x.tid), go: x.tid, label: x.label, off: x.off, note: x.off ? x.why : '' }));
    else { add('black-pick'); add('black-pickDrug'); add('hand-pass'); }
    return out;
  }
  const TALK = () => window.SHL_TALK && window.SHL_TALK.on();
  // art=3 的鎮上：右上的「扒錢袋」「對路人下手」併進路人的小選單；原本的鈕收進右上角的鍵盤小鈕（展開＝原本的鈕，testid 照舊）
  function foldTown(root) {
    const bs = ['black-pick', 'black-pickDrug', 'hand-pass'].map((t) => q(root, t)).filter(Boolean); if (!bs.length) return;
    bs.forEach((b) => { b.classList.add('o3c'); b.classList.toggle('o3open', LISTOPEN); });
    const box = bs[0].parentNode; let tg = q(root, 'o3-acts');
    if (!tg || tg.parentNode !== box) { if (tg) tg.remove(); tg = document.createElement('button'); tg.className = 'btn o3list o3t'; tg.setAttribute('data-testid', 'o3-acts'); tg.setAttribute('data-o3ui', 'list'); tg.innerHTML = KBD; box.insertBefore(tg, box.firstChild); }
    tg.setAttribute('aria-expanded', LISTOPEN ? 'true' : 'false'); tg.classList.toggle('on', LISTOPEN);
    const lb = LISTOPEN ? '收起' : '扒錢袋、對路人下手（也可以直接點路人）'; tg.setAttribute('aria-label', lb); tg.title = lb;
  }
  function openMenu(h, ev) {
    const C = X.cur(); if (!C) return; closeMenu();
    const kind = h.getAttribute('data-o3menu'), its = menuItems(kind, C.el.parentNode, h);
    const m = MENU = document.createElement('div'); m.className = 'o3menu'; m.setAttribute('data-testid', 'o3-menu'); m.setAttribute('data-for', kind); m.setAttribute('role', 'menu');
    m._from = h.getAttribute('data-o3'); m._obj = objOf(C.W, h); m._stand = (m._obj || {}).stand || null; m._h = kind === 'npc' || kind === 'walker' ? h : null;   // 人會走：選單跟著他
    const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
    let mh = '';
    if (kind === 'npc') { const s = h.querySelector(':scope > span'); mh = '<b class="o3mh">' + esc(s ? s.textContent.trim() : '') + '</b>'; }
    else if (kind === 'walker' && window.SHL_DATA.PPL) mh = '<b class="o3mh">' + esc(h.getAttribute('data-who') && window.SHL_TOWNSFOLK ? window.SHL_TOWNSFOLK.nameOf(h.getAttribute('data-who')) : window.SHL_DATA.PPL.STR.walker) + '</b>';
    m.innerHTML = mh + its.map((it) => '<button class="btn o3mi' + (it.off ? ' off' : '') + (it.note ? ' two' : '') + '" role="menuitem" data-testid="' + it.tid + '"' + (it.off ? ' aria-disabled="true"' : '') + (it.npc ? ' data-o3npc="' + it.npc + '"' : '') + (it.ui ? ' data-o3ui="' + it.ui + '"' : ' data-o3go="' + it.go + '"') + '>'
      + (it.grp ? '<i>' + esc(it.grp) + '</i>' : '') + '<span>' + esc(it.label) + '</span>' + (it.note ? '<small' + (it.off ? ' class="red"' : '') + '>' + esc(it.note) + '</small>' : '') + '</button>').join('');
    C.el.appendChild(m); card(null);
    const hr = h.getBoundingClientRect();
    m._at = kind === 'walker' && ev && ev.clientX ? [ev.clientX - (hr.left + hr.width / 2), 0] : [0, 0];
    placeMenu(m, h);
    const f = m.querySelector('button'); if (f && ev && ev.detail === 0) f.focus();   // 鍵盤打開的：焦點移到第一項
  }
  // 在物件旁邊；人會走，每幀照他現在的框重擺（frame）
  function placeMenu(m, h) {
    const C = X.cur(); if (!C || !h || !h.isConnected) return;
    const er = C.el.getBoundingClientRect(), r0 = h.getBoundingClientRect(), dx = (m._at || [0])[0], mw = m.offsetWidth;
    const r = { left: r0.left + dx, right: r0.right + dx, top: r0.top };
    let x = r.right - er.left + 8; if (x + mw > er.width - 4) x = r.left - er.left - mw - 8;
    m.style.left = px(clamp(x, 4, er.width - mw - 4)); m.style.top = px(clamp(r.top - er.top, 36, er.height - m.offsetHeight - 4));
  }
  function closeMenu() { if (MENU) { MENU.remove(); MENU = null; } }

  // ================== 演出（DEV-ART3-g） ==================
  // 先結算：照舊點那顆按鈕（js/ui.js 的重畫先擋著：hold()）；看結算前後的狀態判斷做成了沒有，做成了才在舊畫面上演，演完放行重畫。
  const KIND = { 'act-wood': 'wood', 'act-track': 'track', 'btn-explore': 'look', 'act-light': 'light', 'act-addwood': 'add', 'act-sleep': 'sleep' };
  const modeNow = () => (window.SHL_TRIP ? window.SHL_TRIP.mode() : 'full');
  function run(tid, o) {
    const C = X.cur(), g = G(), S = g && g.state;
    if (!C || !S || !S3.fx || modeNow() === 'off' || C.C.town) { press(tid); return; }
    const kind = /^gpt-/.test(tid) ? (o && o.kind) || 'ore' : KIND[tid];
    if (!kind) { press(tid); return; }
    L3._t.layout();   // 走過去的途中點擊框沒跟著排：結算前（狀態還是舊的）先排一次，演出時畫面上的框就在物件上
    const ns = g.nodeState(S.loc), pre = { t: S.t, fire: !!S.fire, scene: S.scene, wood: woodN(), left: o && o.pid ? ns.pts[o.pid] || 0 : 0, last: S.log[S.log.length - 1] };
    HOLD = true;
    try { press(tid); } catch (e) { HOLD = false; throw e; }
    const S2 = g.state, now = o && o.pid ? g.nodeState(S2.loc).pts[o.pid] || 0 : 0;
    const ok = kind === 'ore' || kind === 'herb' ? now < pre.left : kind === 'light' ? !!S2.fire && !pre.fire : kind === 'add' ? woodN() < pre.wood : kind === 'track' ? S2.t !== pre.t || S2.scene !== pre.scene : S2.t > pre.t;
    const li = S2.log.lastIndexOf(pre.last), news = S2.log.slice(li + 1).map((l) => l.text || '').filter(Boolean);
    if (!ok || !X.cur()) { HOLD = false; const k = K(); if (k) k.emit(); return; }
    play(kind, o, pre, news);
  }
  function pcPose(W, name, flip) { const t = X.tx(SS.pose(name, flip)); if (W.pc.material.map !== t) W.pc.material.map = t; }
  function wpos(o3) { const v = new T.Vector3(); o3.updateWorldMatrix(true, false); return o3.getWorldPosition(v); }
  // 碎塊、塵：一批 InstancedMesh、一團點；spawn 記下每一塊的起點與速度，step 照時間算拋物線
  function burst(W, at, n, col, spd, up) {
    const r = ART.rng((at.x * 97 + at.z * 31) | 0), F = W.hit.fx, S = F.shards, c1 = new T.Color(col[0]), c2 = new T.Color(col[1]);
    const B = []; for (let i = 0; i < n; i++) { S.setColorAt(i, i % 2 ? c1 : c2); const a = r() * Math.PI * 2, s = spd * (0.6 + r() * 0.6); B.push({ p: at.clone(), v: new T.Vector3(Math.cos(a) * s, up * (0.7 + r() * 0.6), Math.sin(a) * s * 0.6 + 0.6), s: 0.7 + r() * 0.9, rot: r() * 6 }); }
    S.instanceColor.needsUpdate = true; S.count = n; S.visible = true; return B;
  }
  function stepShards(W, B, t) {
    const S = W.hit.fx.shards;
    B.forEach((b, i) => { const tt = Math.min(t, b.land || 9), y = b.p.y + b.v.y * tt - 4.9 * tt * tt; if (y < 0.06 && !b.land && t > 0.05) b.land = t; setInst(S, i, [b.p.x + b.v.x * tt, Math.max(0.06, y), b.p.z + b.v.z * tt, b.rot + tt * 9, b.rot * 2, 0, b.s]); });
    S.instanceMatrix.needsUpdate = true;
  }
  // 礦鎬在主角手邊：pa＝舉起的程度（1 舉過頭、0 砸到地上）；flip＝朝右
  function swing(W, flip, pa, on) {
    const P = W.hit.fx.pick, pc = W.pc.position, d = flip ? 1 : -1;
    P.visible = on; if (!on) return;
    P.position.set(pc.x + d * 0.2, 0.8, pc.z + 0.12); P.scale.set(d, 1, 1);
    P.rotation.set(-W.A.cam.pitch * Math.PI / 180, 0, d * (-75 + pa * 135) * Math.PI / 180);   // 朝右時：砸下＝柄朝前下 −75°、舉起＝柄朝後上 +60°（朝左照鏡像）
  }
  // 一團點：塵（往外散、往上飄、淡掉）、葉（往下掉）、火星（往上竄）
  function stepPuff(W, at, t, L, col, kind) {
    const P = W.hit.fx.puff, pos = P.geometry.attributes.position, c = P.geometry.attributes.color, n = pos.count, u = clamp(t / L, 0, 1);
    P.visible = u < 1;
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996, rr = (0.15 + (i % 5) * 0.07) * (kind === 'dust' ? 0.4 + u * 2.2 : 1), h = (i % 7) / 7;
      const y = kind === 'leaf' ? at.y + 0.3 - u * (0.4 + h) * 1.2 : kind === 'spark' ? at.y + u * (0.6 + h * 1.4) : at.y + u * (0.2 + h * 0.8);
      pos.setXYZ(i, at.x + Math.cos(a) * rr * (kind === 'spark' ? 0.4 : 1), Math.max(0.05, y), at.z + Math.sin(a) * rr * 0.6);
      c.setXYZW(i, col[0], col[1], col[2], (1 - u) * Math.min(1, u * 8) * (kind === 'dust' ? 0.7 : 1));
    }
    pos.needsUpdate = true; c.needsUpdate = true;
  }
  // 營火：火苗跳、煙往上飄（鍋子架著時是白的蒸氣）；fx=0 只算一次（靜態）
  function fireTick(W, t) {
    const o = W.hit.camp, F = W.hit.fx, sm2 = F.smoke;
    if (!o || !o.flame.visible) { sm2.visible = false; return; }
    o.flame.scale.set(1 + 0.08 * Math.sin(t * 11), 0.9 + 0.14 * Math.sin(t * 7.3) * Math.sin(t * 3.1 + 1), 1);
    const p0 = o.g.position, pos = sm2.geometry.attributes.position, c = sm2.geometry.attributes.color, n = pos.count, steam = o.pot.visible;
    for (let i = 0; i < n; i++) {
      const u = (t * (steam ? 0.5 : 0.3) + i / n) % 1;
      pos.setXYZ(i, p0.x + Math.sin(u * 4 + i) * 0.18 * u + u * 0.4, (steam ? 1.0 : 1.05) + u * 2.6, p0.z - u * 0.3);
      const g2 = steam ? 0.95 : 0.42 + u * 0.3; c.setXYZW(i, g2, g2 * 0.97, g2 * 0.94, (1 - u) * Math.min(1, u * 5) * (steam ? 0.6 : 0.55));
    }
    pos.needsUpdate = true; c.needsUpdate = true; sm2.visible = true;
  }
  // 每一種事的演出：長度（秒）、每一格怎麼擺、收尾
  function play(kind, o, pre, news) {
    const C = X.cur(), W = C.W, F = W.hit.fx, pc = W.pc, P0 = pc.position.clone(), fast = modeNow() === 'fast' ? 0.5 : 1;
    const flip = o && o.g ? o.g.position.x > pc.position.x : false;   // 物件在右邊＝朝右
    let L = 1.0, step = () => {}, clean = () => {};
    const hand = () => new T.Vector3(pc.position.x, 0.95, pc.position.z + 0.05);
    if (kind === 'ore' && o && o.chunks) {   // 揮鎬兩下、礦塊抖、裂開碎成幾塊飛散落地、揚塵；掉出的礦塊亮一下飛向主角
      L = 1.35; const ch = o.chunks[clamp(pre.left - 1, 0, o.chunks.length - 1)], at = wpos(ch), c0 = ch.position.clone(); let B = null;
      step = (u) => {
        const s = u * L;
        const up = s < 0.2 || (s > 0.34 && s < 0.5), pa = s < 0.2 ? sm(0, 0.2, s) : s < 0.34 ? 1 - sm(0.2, 0.3, s) : s < 0.5 ? sm(0.34, 0.5, s) : s < 0.62 ? 1 - sm(0.5, 0.6, s) : 0;
        pcPose(W, up ? 'swing' : 'strike', flip); swing(W, flip, pa, s < 1.0);
        ch.position.x = c0.x + ((s > 0.2 && s < 0.32) || (s > 0.5 && s < 0.62) ? Math.sin(s * 120) * 0.04 : 0);
        if (s >= 0.62 && !B) { ch.visible = false; B = burst(W, at, 8, [o.V.c, 0x7a6a5c], 1.5, 2.6); F.nug.material.color.setHex(o.V.c); }
        if (B) { stepShards(W, B, s - 0.62); stepPuff(W, new T.Vector3(at.x, 0.1, at.z + 0.3), s - 0.62, 0.7, [0.78, 0.66, 0.52], 'dust'); }
        const k = sm(0.7, 1.25, s); F.nug.visible = s > 0.68 && s < 1.25;
        if (F.nug.visible) { const h = hand(); F.nug.position.lerpVectors(at, h, k); F.nug.position.y += Math.sin(k * Math.PI) * 0.9; F.nug.scale.setScalar(1.6 - k); F.nug.rotation.y = s * 8; }
      };
      clean = () => { ch.position.copy(c0); };
    } else if (kind === 'herb' && o && o.plants) {   // 彎腰、藥草被拔起、葉子抖落
      L = 1.0; const pl = o.plants[clamp(pre.left - 1, 0, o.plants.length - 1)], at = wpos(pl);
      step = (u) => { const s = u * L, k = sm(0.3, 0.85, s); pcPose(W, s < 0.9 ? 'crouch' : 'crouch', flip); pl.position.y = k * 0.7; pl.scale.setScalar(1 - k * 0.55); stepPuff(W, new T.Vector3(at.x, 0.4 + k * 0.6, at.z), s - 0.3, 0.7, [0.42, 0.68, 0.3], 'leaf'); };
    } else if (kind === 'track') {   // 蹲下看獸跡：爪印依序亮起、指向一個方向
      L = 1.15; const gl = (o && o.glow) || [];
      step = (u) => { const s = u * L; pcPose(W, 'crouch', flip); gl.forEach((g, i) => { g.visible = s > 0.2 + i * 0.13; g.scale.setScalar(0.6 + 0.25 * sm(0.2 + i * 0.13, 0.4 + i * 0.13, s)); }); };
      clean = () => gl.forEach((g) => (g.visible = false));
    } else if (kind === 'wood' && o && o.pile) {   // 蹲下抱起一捆柴，柴堆變小
      L = 1.0; const at = wpos(o.pile);
      step = (u) => { const s = u * L, k = sm(0.3, 0.8, s); pcPose(W, s < 0.55 ? 'crouch' : 'crouch', flip); o.pile.scale.set(1, 1 - k * 0.35, 1 - k * 0.2); F.bundle.visible = s > 0.3; F.bundle.position.lerpVectors(new T.Vector3(at.x, 0.2, at.z), hand(), k); F.bundle.position.y += Math.sin(k * Math.PI) * 0.4; };
      clean = () => o.pile.scale.set(1, 1, 1);
    } else if (kind === 'light' && o && o.flame) {   // 蹲在火塘邊：火星、冒煙、火苗竄起、光照亮四周、地上暖色的光池
      L = 1.45; const fl = W.fireLight, lamp = (SD.MOOD[W.phase] || SD.MOOD.day).lamp, at = wpos(o.g);
      step = (u) => { const s = u * L, k = sm(0.45, 1.25, s); pcPose(W, s < 1.2 ? 'crouch' : 'crouch', flip); stepPuff(W, new T.Vector3(at.x, 0.15, at.z), s, 0.9, [1, 0.62, 0.25], 'spark');
        o.flame.visible = s > 0.45; o.flame.scale.set(k, 0.2 + k * 0.8, k); o.pool.visible = s > 0.45; o.pool.scale.setScalar(0.4 + k * 0.6); o.ash.emissiveIntensity = k * 0.5;
        fl.userData.base = k; fl.intensity = k * lamp; if (s > 0.3) { W.hit.camp = o; fireTick(W, s); F.smoke.visible = true; } };
      clean = () => { o.pool.scale.setScalar(1); };
    } else if (kind === 'add' && o && o.flame) {   // 丟一根柴進火塘，火一下竄高
      L = 0.75; const at = wpos(o.g);
      step = (u) => { const s = u * L, k = sm(0, 0.4, s); F.bundle.visible = s < 0.42; F.bundle.position.lerpVectors(hand(), new T.Vector3(at.x, 0.3, at.z), k); F.bundle.position.y += Math.sin(k * Math.PI) * 0.6; F.bundle.scale.setScalar(0.6); const f2 = 1 + 0.5 * Math.sin(clamp((s - 0.4) / 0.35, 0, 1) * Math.PI); o.flame.scale.set(f2, f2, f2); stepPuff(W, new T.Vector3(at.x, 0.3, at.z), s - 0.4, 0.4, [1, 0.62, 0.25], 'spark'); };
      clean = () => F.bundle.scale.setScalar(1);
    } else if (kind === 'sleep' && o) {   // 火旁鋪開鋪蓋、畫面漸暗再亮
      L = 1.7; const dim = document.createElement('div'); dim.className = 'o3dim'; dim.setAttribute('data-testid', 'o3-dim'); C.el.appendChild(dim);
      step = (u) => { const s = u * L; if (o.bed) o.bed.visible = true; pcPose(W, 'crouch', flip); dim.style.opacity = (Math.sin(clamp((s - 0.35) / 1.3, 0, 1) * Math.PI) * 0.9).toFixed(3); };
      clean = () => { dim.remove(); if (o.bed) o.bed.visible = false; };
    } else {   // 翻找（探查）：蹲下、箱子晃、揚塵
      L = 1.0; const at = o && o.g ? wpos(o.g) : P0, cr = o && o.crate, r0 = cr ? cr.rotation.z : 0;
      step = (u) => { const s = u * L; pcPose(W, 'crouch', flip); if (cr) cr.rotation.z = r0 + Math.sin(s * 30) * 0.08 * (1 - u); stepPuff(W, new T.Vector3(at.x, 0.1, at.z + 0.2), s - 0.15, 0.75, [0.78, 0.66, 0.52], 'dust'); };
      clean = () => { if (cr) cr.rotation.z = r0; };
    }
    L *= fast;
    const v = document.createElement('div'); v.className = 'trip-veil'; v.setAttribute('data-testid', 'o3-veil'); v.title = '點一下跳過'; v.addEventListener('pointerup', finish); document.body.appendChild(v);
    AN = { kind, t0: performance.now(), L, step, clean, veil: v, news, pc: P0, to: setTimeout(finish, L * 1000 + 1500) };
    step(0); X.redraw();
  }
  function frame(now) {
    const C = X.cur(); if (!C || !C.W.hit) return false;
    const W = C.W, t = now / 1000;
    W.hit.ringM.opacity = 0.66 + 0.3 * Math.sin(t * 2.6);
    if (MENU && MENU._h) placeMenu(MENU, MENU._h);
    if (!AN && now - (W.hit.ft || 0) > 90) { W.hit.ft = now; fireTick(W, t); }
    if (!AN) return false;
    const fz = AN.frozen, u = fz !== undefined && fz !== null ? fz : clamp((now - AN.t0) / (AN.L * 1000), 0, 1);
    AN.step(u);
    if (u >= 1 && (fz === undefined || fz === null)) finish();
    return true;
  }
  function finish() {
    const a = AN; if (!a) return; AN = null; clearTimeout(a.to);
    const C = X.cur();
    try { a.step(1); } catch (e) { /* 收尾照做 */ }
    a.clean(); a.veil.remove();
    if (C) { const F = C.W.hit.fx; F.shards.visible = false; F.puff.visible = false; F.nug.visible = false; F.bundle.visible = false; F.pick.visible = false; }
    HOLD = false; const k = K(); if (k) k.emit();
    const C2 = X.cur(), nw = a.news.find((t) => /[得撿拾]|生起|追到|翻出|找到/.test(t)) || a.news[0]; if (C2 && nw && !C2.C.town) pop(C2, nw);
    X.redraw();
  }
  // 主角頭上浮一行收穫（日誌的第一行新字；下一次重畫就沒了）
  function pop(C, text) {
    const e = document.createElement('div'); e.className = 'o3pop'; e.setAttribute('data-testid', 'o3-pop'); e.textContent = text.length > 22 ? text.slice(0, 21) + '…' : text;
    C.el.appendChild(e); const r = C.pcr || { x: 380, y: 140, w: 40, h: 60 };
    e.style.left = px(clamp(r.x + r.w / 2 - e.offsetWidth / 2, 4, X.VW - e.offsetWidth - 4)); e.style.top = px(Math.max(36, r.y - 26));
  }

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
    if (mi && MENU && mi.getAttribute('aria-disabled') === 'true') { stop(ev); return; }   // 反灰的：原因寫在項目上
    if (mi && MENU && mi.hasAttribute('data-o3npc')) {   // DEV-UI2-c：有名字的人——走到他現在站的地方、打開跟他的對話（就是點 npc-*）、再按同一顆鈕
      stop(ev); const go = mi.getAttribute('data-o3go'), npc = mi.getAttribute('data-o3npc'), h = MENU._h, m3 = h && h._m3; closeMenu();
      const doIt = () => { if (window.SHL_TOWNSFOLK && !window.SHL_DATA.NPCS[npc]) window.SHL_TOWNSFOLK.open(npc); else press('npc-' + npc); if (go !== 'npc-' + npc) press(go); };   // DEV-FOLK：街上的居民沒有 npc-* 那個框：直接開他的對話面板
      if (m3 && C) X.approach([m3.position.x + 0.75, m3.position.z + 0.25], doIt); else doIt();
      return;
    }
    if (mi && MENU) { stop(ev); const go = mi.getAttribute('data-o3go'), sd = MENU._stand, ob = MENU._obj; closeMenu(); if (sd && C) X.approach(sd, () => run(go, ob)); else press(go); return; }
    if (MENU && !t.closest('.o3menu')) closeMenu();
    const fg = C && TALK() && t.closest('.lc3 .fig[data-a=street]'); if (fg) { fg.setAttribute('data-o3menu', 'npc'); stop(ev); openMenu(fg, ev); return; }   // DEV-UI2-c：重畫後還沒排版的人也一樣彈選單
    const h = t.closest('.lc3 [data-o3]'); if (!h || !C) return;
    if (h.getAttribute('aria-disabled') === 'true') { stop(ev); return; }   // 採完的：點不了
    if (h.hasAttribute('data-o3menu')) { stop(ev); openMenu(h, ev); return; }
    const o = objOf(C.W, h), fr = h.getAttribute('data-o3for'), tid = fr || h.getAttribute('data-testid');
    let sd = o && o.stand;
    if (!sd && h._m3 && h.getAttribute('data-o3k') === 'npc') sd = [h._m3.position.x + 0.75, h._m3.position.z + 0.25];
    if (!sd) { if (fr) { stop(ev); if (h.getAttribute('data-o3k') === 'pc') run(fr, null); else press(fr); } return; }   // 不用走過去的（主角、小地點、井）：原本的元素照舊
    stop(ev); X.approach(sd, () => run(tid, o && o.g ? o : null));
  }, true);
  // 鍵盤：Tab 停到物件上＝高亮＋小卡；Enter／空白鍵＝點；演出中空白鍵、Esc＝跳過（其他鍵先擋著）
  document.addEventListener('keydown', (ev) => {
    if (AN) { if (ev.key === ' ' || ev.key === 'Escape' || ev.key === 'Enter') finish(); stop(ev); return; }
    if (ev.key === 'Escape' && MENU) { stop(ev); closeMenu(); return; }
    const h = ev.target && ev.target.closest && ev.target.closest('.lc3 [data-o3]');
    if (!h || h.tagName === 'BUTTON' || (ev.key !== 'Enter' && ev.key !== ' ')) return;
    stop(ev); h.click();
  }, true);
  document.addEventListener('pointerover', (ev) => { if (!X.cur()) return; const h = ev.target.closest && ev.target.closest('.lc3 [data-o3]'); hover(h || null); }, true);
  document.addEventListener('focusin', (ev) => { if (!X.cur()) return; const h = ev.target.closest && ev.target.closest('.lc3 [data-o3]'), kb = h && h.matches(':focus-visible'); FOCUS = kb ? h.getAttribute('data-testid') : null; if (kb) hover(h); }, true);   // 只管鍵盤的焦點（滑鼠點了也會有焦點，不算）
  // 焦點離開：重畫拿掉的元素不算離開（之後還給新的那個）
  document.addEventListener('focusout', (ev) => { const t = ev.target; if (ev.relatedTarget) FOCUS = null; else setTimeout(() => { if (t.isConnected && document.activeElement !== t) FOCUS = null; }, 0); if (HLEL && ev.target === HLEL && !HLEL.matches(':hover')) hover(null); }, true);

  X.onBuild.push(onBuild);
  X.onLayout.push(onLayout);
  X.onFrame.push(frame);
  X.follow = (W) => { const C = X.cur(), I = C && !C.C.town && (SD.INTER[W.a] || {})[C.S.loc]; return I && I.follow; };
  L3.hold = () => HOLD;   // js/ui.js render()：演出中先不重畫（演完放行）
  L3._hit = { state: () => ({ hl: HLOBJ ? HLOBJ.key || 'fig' : null, menu: MENU ? MENU.getAttribute('data-for') : null, list: LISTOPEN, cook: COOKOPEN, play: AN ? AN.kind : null, hold: HOLD }), objs: () => { const C = X.cur(); return C ? C.W.hit.objs : null; },
    // 測試用：某個物件投影到畫面上的外框（場景座標）、看得見嗎、樣子（剩幾塊、空了沒、火、亮環）
    probe(key) { const C = X.cur(), o = C && C.W.hit.objs[key]; if (!o) return null; const r = o.box && X.rectOf(C.W, o.box), R = (v) => Math.round(v); return { rect: r && { x: R(r.x), y: R(r.y), w: R(r.w), h: R(r.h) }, shown: o.g ? o.g.visible : true, parts: o.parts ? o.parts() : null, ring: !!(o.ring && o.ring.visible), at: o.g ? [o.g.position.x, o.g.position.z] : null }; },
    // 測試用：演出到第幾成就停住（截連拍）；null＝照常
    freeze(u) { if (!AN) return false; clearTimeout(AN.to); AN.frozen = u; if (u !== null) AN.step(u); X.redraw(); return true; },
    playing: () => !!AN, MIN };
})();
