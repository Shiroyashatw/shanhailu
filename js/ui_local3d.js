/* 《山海錄》DEV-ART3-a 立體場景（試作）：灰窯鎮、赤石廢礦兩處的地方場景改用真的 3D（js/stage3d.js 畫、js/stage3d_data.js 的擺設與貼圖）。
 * 須在 js/ui_local.js 之後、js/ui.js 之前載入。只在 SHL_STAGE3D 打開（?art=3 或選單）時接手；其他時候整個交給 js/ui_local.js（PixiJS 那套）。
 * ・接手的方式：包住 SHL_LOCAL.after／walker。DOM 照舊由 js/ui.js 畫；這裡把 spot-*、gpt-*、bld-*、npc-*、local-pc 用 3D 座標投影回螢幕對位。
 * ・場景：地面是一整張像素地磚的平面；房子是盒子＋斜面屋頂，每一面貼程式畫的像素圖；人是立牌（永遠面向鏡頭，會被房子擋住）。
 *   太陽照時辰繞、真的影子；燈籠、窗、窯火、爐火是點光；遠處有霧；窯煙、燈籠晃、飛塵、雨絲、火光閃。
 * ・區內走動：結算完的 HOOKS.lastTrip 是區內走動時，主角沿街走過去（長度同趕路公式、選單「快」減半；點一下、空白鍵、Esc 跳過），鏡頭輕輕跟。
 *   不播：?fx=0、系統要求減少動態、選單「趕路演出：不演」。
 * ・fx=0：只畫靜態一幀，不開動畫迴圈。畫面沒變時不重畫（閒置時每 0.1 秒更新一次煙與火光）。
 * ・退回：立體場景失敗（沒有 WebGL、載不到、太慢）→ 交回 js/ui_local.js。 */
'use strict';

(function () {
  const S3 = window.SHL_STAGE3D, SD = window.SHL_STAGE3D_DATA, LOC = window.SHL_LOCAL, SS = window.SHL_STAND;
  if (!S3 || !SD || !LOC || !SS) return;
  const ORIG = { after: LOC.after, walker: LOC.walker, on: LOC.on, walking: LOC.walking };
  const K = () => window.SHL && window.SHL._k, SITES = () => window.SHL_SITES, TRIP = () => window.SHL_TRIP, D = () => window.SHL_DATA;
  const ART = SD.art, PPU = SD.PPU, VW = 796;
  const FW = SD.FIG || 1, FH = 1.5 * FW;   // DEV-ART3-b：人物立牌的大小（全場景共用）
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  let T = null;

  function cfgOf(S) {
    if (!S3.wanted() || S3.status() === 'failed') return null;
    if (!S || !(S.scene === 'wild' || (S.scene === 'town' && !S.townTab))) return null;
    const ST = SITES(); if (!ST || !ST.areaOf) return null;
    const a = ST.areaOf(S.loc), A = SD.AREA[a]; if (!A || !A.spots[S.loc]) return null;
    return { a, A, town: S.scene === 'town', h: S.scene === 'town' ? 520 : 480 };   // DEV-ART3-c：野外的行動列收成清單，場景長高一點（原 404；再高就超過每幀 50ms）
  }

  // ================== 造景 ==================
  const TEXC = new Map();
  const tx = (c, rep) => { let t = TEXC.get(c); if (!t) { t = S3.tex(c, rep); TEXC.set(c, t); } return t; };
  const REP = {};
  const rep = (kind, pal) => REP[kind + pal.lantern] || (REP[kind + pal.lantern] = tx(ART.repTex(kind, pal), true));
  // 一般表面用 Lambert（逐像素、比 Phong 省）；要反光的（金屬、濕地、積水）才用 Phong
  const phong = (o) => (o.specular !== undefined ? new T.MeshPhongMaterial(o) : new T.MeshLambertMaterial(o));
  function mesh(geo, mat, cast, recv) { const m = new T.Mesh(geo, mat); m.castShadow = cast !== false; m.receiveShadow = recv !== false; return m; }
  // 盒子的 UV 換成世界單位（重複貼圖一張＝2 單位）
  function boxU(w, h, d) {
    const g = new T.BoxGeometry(w, h, d), uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const k = f * 4 + i; uv.setXY(k, uv.getX(k) * dims[f][0] / 2, uv.getY(k) * dims[f][1] / 2); }
    return g;
  }
  function cylU(r0, r1, h, n) { const g = new T.CylinderGeometry(r0, r1, h, n || 8), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.PI * (r0 + r1) / 2, uv.getY(i) * h / 2); return g; }
  // DEV-ART3-c 岩體：分格的盒子把每個頂點照位置雜湊推開（同一點推同樣多，面不會裂），上窄下寬、頂上參差，lean＝往前傾；UV 照世界單位
  function crag(w, h, d, seed, lean, far) {   // far：後排大多被擋住，分格少一點
    const k = far ? 2 : 1, g = new T.BoxGeometry(w, h, d, Math.max(2, Math.round(w / 1.3 / k)), Math.max(2, Math.round(h / 1.2 / k)), 2), p = g.attributes.position, uv = g.attributes.uv, m = Math.min(w, d, 1.6);
    const hs = (a, b, c, k) => { const v = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719 + k * 4.37 + seed * 1.13) * 43758.5453; return v - Math.floor(v) - 0.5; };
    for (let i = 0; i < p.count; i++) {
      const x0 = Math.round(p.getX(i) * 1000) / 1000, y0 = Math.round(p.getY(i) * 1000) / 1000, z0 = Math.round(p.getZ(i) * 1000) / 1000, t = y0 / h + 0.5;
      const x = x0 * (1 - 0.3 * t * t) + hs(x0, y0, z0, 1) * m * 0.34, z = z0 * (1 - 0.24 * t) + hs(x0, y0, z0, 2) * m * 0.3 + t * h * lean, y = y0 + (t > 0.01 ? hs(x0, y0, z0, 3) * h * (t > 0.99 ? 0.4 : 0.2) : 0);
      p.setXYZ(i, x, y, z); uv.setXY(i, (x + z * 0.8) / 2, (y + h / 2) / 2);
    }
    g.computeVertexNormals();
    return g;
  }
  // 幾個幾何併成一個（不帶索引；位置、法線、UV 照接）
  function merged(gs) {
    const out = { position: [], normal: [], uv: [] };
    gs.forEach((g0) => { const g = g0.index ? g0.toNonIndexed() : g0; Object.keys(out).forEach((k) => { const a = g.attributes[k]; if (a) out[k].push(...a.array); }); });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(out.position, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(out.normal, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(out.uv, 2));
    return g;
  }
  // 屋頂的一片坡：eave(s)、ridge(s) 兩條邊之間鋪格子；lift＝簷角起翹、sag＝坡面下凹
  function sheet(B, eave, ridge, ns, nt, lift, sag) {
    const base = B.pos.length / 3;
    for (let j = 0; j <= nt; j++) for (let i = 0; i <= ns; i++) {
      const s = i / ns, t = j / nt, e = eave(s), r = ridge(s), lf = lift * Math.pow(Math.abs(s - 0.5) * 2, 3) * (1 - t), sg = sag * Math.sin(Math.PI * t);
      B.pos.push(e[0] + (r[0] - e[0]) * t, e[1] + (r[1] - e[1]) * t + lf - sg, e[2] + (r[2] - e[2]) * t); B.uv.push(s, t);
    }
    const st = B.idx.length;
    for (let j = 0; j < nt; j++) for (let i = 0; i < ns; i++) { const a = base + j * (ns + 1) + i, b = a + 1, c = a + ns + 1, d = c + 1; B.idx.push(a, b, d, a, d, c); }
    return [st, B.idx.length - st];
  }
  // 屋頂幾何：gable 硬山（兩坡＋山牆三角）、hip 廡殿（四坡）、skirt 腰簷（前後各一片斜簷，上層另外蓋）
  function roofGeo(type, w, d, rh, o, inner) {
    const B = { pos: [], uv: [], idx: [] }, W2 = w / 2 + o, D2 = d / 2 + o, lift = type === 'skirt' ? 0.1 : 0.22, sag = rh * 0.08, grp = [];
    if (type === 'skirt') {
      const zi = inner / 2;
      grp.push([sheet(B, (s) => [-W2 + 2 * W2 * s, 0, D2], (s) => [-W2 + 2 * W2 * s, rh, zi], 6, 1, lift, 0), 0]);
      grp.push([sheet(B, (s) => [W2 - 2 * W2 * s, 0, -D2], (s) => [W2 - 2 * W2 * s, rh, -zi], 6, 1, lift, 0), 0]);
    } else {
      const r = type === 'hip' ? Math.max(0, w - d) / 2 : W2;
      grp.push([sheet(B, (s) => [-W2 + 2 * W2 * s, 0, D2], (s) => [-r + 2 * r * s, rh, 0], 8, 3, lift, sag), 0]);
      grp.push([sheet(B, (s) => [W2 - 2 * W2 * s, 0, -D2], (s) => [r - 2 * r * s, rh, 0], 8, 3, lift, sag), 0]);
      if (type === 'hip') {
        grp.push([sheet(B, (s) => [-W2, 0, -D2 + 2 * D2 * s], () => [-r, rh, 0], 4, 3, lift, sag), 0]);
        grp.push([sheet(B, (s) => [W2, 0, D2 - 2 * D2 * s], () => [r, rh, 0], 4, 3, lift, sag), 0]);
      } else {
        [-1, 1].forEach((sx) => grp.push([sheet(B, (s) => [sx * w / 2, 0, d / 2 - d * s], () => [sx * w / 2, rh * 0.96, 0], 2, 1, 0, 0), 1]));
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(B.pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(B.uv, 2)); g.setIndex(B.idx);
    grp.forEach(([q, m]) => g.addGroup(q[0], q[1], m));
    g.computeVertexNormals();
    return g;
  }

  // 一棟房子：牆（四面各一張像素圖）、台基、屋頂、屋脊；回傳群組與外框
  function house(W, B, pal, seed) {
    const G = new T.Group(), base = B.base || 0, o = B.roof[2], rh = B.roof[1];
    if (base) { const p = mesh(boxU(B.w + 0.5, base, B.d + 0.5), phong({ map: rep('stone', pal) })); p.position.y = base / 2; G.add(p); const st = mesh(boxU(1.6, base * 0.5, 0.5), phong({ map: rep('stone', pal) })); st.position.set(0, base * 0.25, B.d / 2 + 0.45); G.add(st); }
    const body = (Bx, y0, sd) => {
      const F = ART.face(Bx, pal, 'front', sd), Sd = ART.face(Bx, pal, 'side', sd + 1), Bk = ART.face(Bx, pal, 'back', sd + 2);
      const m = (f) => { const mt = phong({ map: tx(f.map), emissiveMap: tx(f.emi), emissive: 0xffffff, emissiveIntensity: 0 }); W.winMats.push(mt); return mt; };
      const top = phong({ color: 0x2a2420 });
      const bx = mesh(new T.BoxGeometry(Bx.w, Bx.h, Bx.d), [m(Sd), m(Sd), top, top, m(F), m(Bk)]); bx.position.y = y0 + Bx.h / 2; G.add(bx);
    };
    const roof = (Bx, y0, sd, inner) => {
      const [type, h2, o2] = Bx.roof, kind = B.tile || 'tile', W2 = Bx.w + 2 * o2, sl = Math.hypot(Bx.d / 2 + o2, h2);
      const rt = phong({ map: tx(ART.roofTex(kind, pal, Math.round(W2 * PPU), Math.round(sl * PPU), sd, B.broken)), side: T.DoubleSide });
      const gc = phong({ map: tx(ART.face({ w: Bx.d, d: Bx.d, h: h2, wall: Bx.wall || B.wall, posts: B.posts }, pal, 'back', sd + 5).map), side: T.DoubleSide });
      const r = mesh(roofGeo(type, Bx.w, Bx.d, h2, o2, inner), [rt, gc]); r.position.y = y0; G.add(r);
      if (type !== 'skirt') {
        const len = type === 'hip' ? Math.max(0.3, Bx.w - Bx.d) : Bx.w + 2 * o2, C = pal[kind] || pal.tile;
        const cap = mesh(new T.BoxGeometry(len + 0.1, 0.16, 0.24), phong({ color: new T.Color(C[0]) })); cap.position.set(0, y0 + h2 + 0.02, 0); G.add(cap);
        [-1, 1].forEach((sx) => { const e = mesh(new T.BoxGeometry(0.16, 0.34, 0.2), phong({ color: new T.Color(C[0]) })); e.position.set(sx * (len / 2 + 0.04), y0 + h2 + 0.14, 0); e.rotation.z = -sx * 0.35; G.add(e); });
      }
    };
    body(B, base, seed);
    roof(B, base + B.h, seed + 3, B.upper ? B.upper.d : 0);
    let top = base + B.h + rh;
    if (B.upper) { const U = Object.assign({ posts: 'wood' }, B.upper); body(U, base + B.h, seed + 7); roof(U, base + B.h + U.h, seed + 9); top = base + B.h + U.h + U.roof[1]; }
    G.position.set(B.x, 0, B.z);
    return { g: G, box: [B.x - B.w / 2 - o, 0, B.z - B.d / 2 - o, B.x + B.w / 2 + o, top + 0.2, B.z + B.d / 2 + o] };
  }

  // 立牌：腳在原點、面向鏡頭（往後仰 pitch）
  function standee(c, w, h, tilt) {
    const g = new T.PlaneGeometry(w, h); g.translate(0, h / 2, 0);
    const m = mesh(g, phong({ map: tx(c), alphaTest: 0.5, side: T.DoubleSide }), true, false);
    if (tilt) m.rotation.x = -tilt;
    return m;
  }
  function lantern(W, parent, x, y, z, s, pal) {
    const piv = new T.Group(); piv.position.set(x, y, z);
    const str = mesh(new T.BoxGeometry(0.03, 0.22 * s, 0.03), phong({ color: 0x1a120c }), false); str.position.y = -0.11 * s; piv.add(str);
    const mt = phong({ color: new T.Color(pal.lantern), emissive: new T.Color(0xe04a28), emissiveIntensity: 0.1 });
    const b = mesh(new T.CylinderGeometry(0.15 * s, 0.15 * s, 0.34 * s, 6), mt, false); b.position.y = -0.4 * s; piv.add(b);
    const cap = mesh(new T.BoxGeometry(0.22 * s, 0.05 * s, 0.22 * s), phong({ color: 0x1a120c }), false); cap.position.y = -0.22 * s; piv.add(cap);
    parent.add(piv); W.lanterns.push(piv); W.lampMats.push(mt);
    return piv;
  }

  // 擺件
  function prop(W, A, pal, p, seed) {
    const [k, x, z] = p, G = new T.Group(); G.position.set(x, 0, z);
    const tilt = A.cam.pitch * Math.PI / 180, add = (m, px, py, pz) => { m.position.set(px || 0, py || 0, pz || 0); G.add(m); return m; };
    const wood = phong({ map: rep('timber', pal) }), dark = phong({ color: 0x2a1e14 });
    const postM = (h, px, pz, mt) => add(mesh(new T.BoxGeometry(0.14, h, 0.14), mt || wood), px, h / 2, pz);
    switch (k) {
      case 'awning': { const [w, d, c1, c2] = p.slice(3), c = ART.cnv(32, 16); const g = c.getContext('2d'); for (let i = 0; i < 32; i += 4) { g.fillStyle = (i / 4) % 2 ? c2 : c1; g.fillRect(i, 0, 4, 16); } g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(0, 14, 32, 2);
        const t = tx(c, true), pl = new T.PlaneGeometry(w, d); const uv = pl.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * w / 2);
        const a = add(mesh(pl, phong({ map: t, side: T.DoubleSide })), 0, 1.75, 0); a.rotation.x = -Math.PI / 2 + 0.42; postM(1.7, -w / 2 + 0.1, d / 2 - 0.05); postM(1.7, w / 2 - 0.1, d / 2 - 0.05); break; }
      case 'flag': { postM(2.8, 0, 0); const f = add(standee(ART.standTex(p[3], pal), 0.875, 1.375), 0.5, 1.2, 0.02); W.flags.push(f); break; }
      case 'crate': { const s = p[3] || 0.6; add(mesh(boxU(s, s, s), phong({ map: rep('crate', pal) })), 0, s / 2, 0).rotation.y = (seed % 7) * 0.2; break; }
      case 'barrel': add(mesh(cylU(0.26, 0.24, 0.62, 8), phong({ map: rep('timber', pal) })), 0, 0.31, 0); break;
      case 'jar': add(mesh(new T.CylinderGeometry(0.16, 0.22, 0.48, 7), phong({ color: 0x4a3426 })), 0, 0.24, 0); break;
      case 'bench': add(mesh(boxU(1.2, 0.36, 0.34), wood), 0, 0.18, 0); break;
      case 'board': add(standee(ART.standTex('board', pal), 1.75, 1.25), 0, 0.2, 0); postM(1.4, -0.75, -0.05); postM(1.4, 0.75, -0.05); break;
      case 'hang': lantern(W, G, 0, p[3], 0, 1.5, pal); G.position.set(x, 0, p[4]); break;
      case 'lamppost': { postM(2.6, 0, 0, dark); add(mesh(new T.BoxGeometry(0.56, 0.07, 0.07), dark), 0.24, 2.52, 0); lantern(W, G, 0.46, 2.5, 0, 1.5, pal); break; }
      case 'lion': { const st = phong({ map: rep('stone', pal) }); add(mesh(boxU(0.55, 0.3, 0.55), st), 0, 0.15, 0); add(mesh(boxU(0.4, 0.45, 0.4), st), 0, 0.52, 0); add(mesh(boxU(0.34, 0.3, 0.3), st), 0, 0.88, 0.04); break; }
      case 'stable': { [[-1, -0.9], [1, -0.9], [-1, 0.9], [1, 0.9]].forEach(([a, b]) => postM(1.7, a, b)); const r = add(mesh(roofGeo('gable', 2.2, 2.0, 0.6, 0.15), [phong({ map: tx(ART.roofTex('plank', pal, 40, 20, 5)), side: T.DoubleSide }), dark]), 0, 1.7, 0);
        add(mesh(boxU(1.2, 0.3, 0.4), wood), 0, 0.15, 0.6); break; }
      case 'censer': { const bz = phong({ color: 0x4a3a22, specular: 0x332211, shininess: 20 }); add(mesh(new T.CylinderGeometry(0.28, 0.22, 0.4, 8), bz), 0, 0.42, 0); [-0.15, 0.15].forEach((a) => add(mesh(new T.BoxGeometry(0.06, 0.24, 0.06), bz), a, 0.12, 0)); add(mesh(new T.BoxGeometry(0.02, 0.3, 0.02), phong({ color: 0xc9b48a })), 0.05, 0.75, 0); break; }
      case 'statue': { const st = phong({ color: 0x4a4744 }); add(mesh(boxU(1.1, 0.32, 0.38), st), 0, 0.16, 0).rotation.y = 0.3; add(mesh(boxU(0.32, 0.32, 0.32), st), 0.75, 0.16, 0.35); add(mesh(boxU(0.6, 0.5, 0.5), phong({ color: 0x3a3835 })), -0.9, 0.25, -0.5); break; }
      case 'forge': {
        [[-1.1, -0.9], [1.1, -0.9], [-1.1, 0.9], [1.1, 0.9]].forEach(([a, b]) => postM(2.1, a, b));
        add(mesh(roofGeo('gable', 2.4, 2.0, 0.7, 0.2), [phong({ map: tx(ART.roofTex('plank', pal, 45, 20, 8)), side: T.DoubleSide }), dark]), 0, 2.1, 0);
        add(mesh(boxU(1.2, 0.9, 1.0), phong({ map: rep('brick', pal) })), 0, 0.45, -0.3);
        const fm = phong({ color: 0x3a1408, emissive: new T.Color(0xff6a20), emissiveIntensity: 1 }); add(mesh(new T.BoxGeometry(0.5, 0.3, 0.04), fm, false), 0, 0.55, 0.22); W.fires.push(fm);
        add(mesh(boxU(0.45, 3.4, 0.45), phong({ map: rep('brick', pal) })), 0.3, 1.7, -0.6); break; }
      case 'anvil': { const ir = phong({ color: 0x2c2e32, specular: 0x444444, shininess: 30 }); add(mesh(boxU(0.3, 0.4, 0.3), wood), 0, 0.2, 0); add(mesh(new T.BoxGeometry(0.6, 0.18, 0.26), ir), 0, 0.49, 0); break; }
      case 'rack': add(standee(ART.standTex('rack', pal), 1.5, 1.375), 0, 0, 0); break;
      case 'coal': case 'ore': case 'ashheap': case 'slag': { const r = p[3] || 0.55, kind = k === 'ashheap' ? 'ash' : 'slag', m = add(mesh(new T.ConeGeometry(r, r * 0.8, 7), phong({ map: rep(kind, pal), flatShading: true, color: k === 'ore' ? 0x9a9aa0 : 0xffffff })), 0, r * 0.4, 0); m.rotation.y = seed; break; }
      case 'dryrack': add(standee(ART.standTex('dryrack', pal), 2, 1.125), 0, 0, 0); break;
      case 'cauldron': { const bz = phong({ color: 0x3e4a36, specular: 0x223322, shininess: 20 }); add(mesh(new T.CylinderGeometry(0.4, 0.3, 0.5, 8), bz), 0, 0.5, 0); [-0.2, 0.2].forEach((a) => add(mesh(new T.BoxGeometry(0.07, 0.3, 0.07), bz), a, 0.15, 0)); const fm = phong({ color: 0x3a1408, emissive: new T.Color(0xff7a30), emissiveIntensity: 1 }); add(mesh(new T.BoxGeometry(0.3, 0.12, 0.3), fm, false), 0, 0.12, 0); W.fires.push(fm); break; }
      case 'hides': add(standee(ART.standTex('hides', pal), 1.625, 1.375), 0, 0, 0); break;
      case 'vat': add(mesh(cylU(0.4, 0.36, 0.5, 9), phong({ map: rep('timber', pal) })), 0, 0.25, 0); break;
      case 'cart': { add(mesh(boxU(1.4, 0.4, 0.8), wood), 0, 0.6, 0); add(mesh(new T.ConeGeometry(0.4, 0.3, 6), phong({ map: rep('slag', pal), flatShading: true })), 0, 0.92, 0); [-0.45, 0.45].forEach((b) => { const w = add(mesh(new T.CylinderGeometry(0.34, 0.34, 0.08, 10), dark), 0, 0.34, b); w.rotation.x = Math.PI / 2; }); add(mesh(new T.BoxGeometry(1.2, 0.06, 0.06), wood), 1.2, 0.5, 0).rotation.z = 0.2; break; }
      case 'woodpile': { const lg = tx(ART.repTex('log', pal), true); add(mesh(boxU(1.4, 0.7, 0.5), [wood, wood, wood, wood, phong({ map: lg }), wood]), 0, 0.35, 0); break; }
      case 'tree': case 'deadtree': add(standee(ART.standTex(k, pal, seed), 2.5, 3.5, tilt * 0.6), 0, 0, 0); break;
      case 'tuft': add(standee(ART.standTex('tuft', pal, seed), 0.75, 0.5, tilt), 0, 0, 0).castShadow = false; break;
      case 'kiln': {
        const r = p[3] || 1.1, br = phong({ map: rep('brick', pal) });
        add(mesh(cylU(r, r * 1.08, r * 0.8, 10), br), 0, r * 0.4, 0); add(mesh(new T.SphereGeometry(r, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), br), 0, r * 0.8, 0);
        add(mesh(cylU(0.18, 0.22, r * 0.9, 6), br), r * 0.2, r * 1.9, 0);
        const fm = phong({ color: 0x3a1408, emissive: new T.Color(0xff6a20), emissiveIntensity: 1 }); add(mesh(new T.BoxGeometry(r * 0.5, r * 0.4, 0.05), fm, false), 0, r * 0.24, r * 1.06); W.fires.push(fm); break; }
      case 'shack': { const B = { w: 2.7, d: 2.1, h: 1.9, wall: 'wood', roof: ['gable', 0.9, 0.3], tile: 'plank', posts: 'wood', door: 'plain', wins: 1 }; const hs = house(W, Object.assign({ x: 0, z: 0 }, B), pal, seed); G.add(hs.g); add(standee(ART.standTex('laundry', pal), 2.4, 1.65), 2.1, 0, 0.8); break; }
      case 'toll': { postM(1.2, -1.4, 0, dark); postM(1.2, 1.4, 0, dark); const c = ART.cnv(32, 4), g = c.getContext('2d'); for (let i = 0; i < 32; i += 4) { g.fillStyle = (i / 4) % 2 ? '#d8cdb5' : '#a8332a'; g.fillRect(i, 0, 4, 4); } add(mesh(new T.BoxGeometry(3.0, 0.16, 0.16), phong({ map: tx(c) })), 0, 1.1, 0);
        const bt = { w: 2.0, d: 1.6, h: 2.0, wall: 'wood', roof: ['gable', 0.75, 0.25], tile: 'tile', posts: 'wood', door: 'plain', wins: 1 }, hs = house(W, Object.assign({ x: 0, z: 0 }, bt), pal, seed); hs.g.position.set(0.7, 0, -1.9); G.add(hs.g);
        postM(3.0, -1.6, -0.4, dark); add(standee(ART.standTex('star', pal), 1.1, 1.7), -1.0, 1.3, -0.38); break; }
      // 赤石廢礦
      case 'headframe': { [[-0.8, -0.6], [0.8, -0.6], [-0.8, 0.6], [0.8, 0.6]].forEach(([a, b]) => postM(4, a, b)); [1.4, 2.8, 3.9].forEach((y) => { add(mesh(new T.BoxGeometry(1.8, 0.12, 0.12), wood), 0, y, 0.6); add(mesh(new T.BoxGeometry(0.12, 0.12, 1.4), wood), -0.8, y, 0); add(mesh(new T.BoxGeometry(0.12, 0.12, 1.4), wood), 0.8, y, 0); });
        const wh = add(mesh(new T.CylinderGeometry(0.45, 0.45, 0.1, 12), dark), 0, 4.2, 0); wh.rotation.x = Math.PI / 2; add(mesh(new T.BoxGeometry(0.03, 2.6, 0.03), phong({ color: 0x8a8d90 })), 0.45, 2.9, 0); break; }
      case 'minecart': { const ir = phong({ color: 0x3a3c40, specular: 0x333333, shininess: 20 }); add(mesh(boxU(0.9, 0.5, 0.6), ir), 0, 0.45, 0).rotation.y = 0.6; add(mesh(new T.ConeGeometry(0.32, 0.26, 6), phong({ map: rep('slag', pal), flatShading: true })), 0, 0.78, 0); break; }
      case 'timber': for (let i = 0; i < 3; i++) add(mesh(boxU(1.6, 0.16, 0.16), wood), 0, 0.08 + i * 0.16, i * 0.1 - 0.1).rotation.y = i * 0.1; break;
      case 'hut': { const B = { w: p[3], d: p[4], h: 1.6, wall: 'mud', roof: ['gable', 0.9, 0.3], tile: 'thatch', posts: 'wood', door: 'plain', wins: 1 }; const hs = house(W, Object.assign({ x: 0, z: 0 }, B), pal, seed); G.add(hs.g); break; }
      case 'laundry': add(standee(ART.standTex('laundry', pal), 2, 1.375), 0, 0, 0); break;
      case 'rock': { const m = add(mesh(new T.DodecahedronGeometry(p[3], 0), phong({ map: rep(A.pal === 'chishi' ? 'rock' : 'stone', pal), flatShading: true })), 0, p[3] * 0.5, 0); m.rotation.set(seed, seed * 2, 0); m.scale.y = 0.7; break; }
    }
    return G;
  }

  function build(a, A) {
    const pal = SD.PAL[A.pal], W = { a, A, pal, winMats: [], lampMats: [], lanterns: [], fires: [], flags: [], lights: [], boxes: {}, smoke: [], spotTop: {} };
    const scene = W.scene = new T.Scene(), Gd = A.ground;
    // 地面
    const gm = W.groundMat = phong({ map: tx(ART.groundTex(A)) });
    W.wetMat = new T.MeshPhongMaterial({ map: gm.map, color: 0xb0b0b0, specular: 0x5a6068, shininess: 36 });
    const ground = W.ground = mesh(new T.PlaneGeometry(Gd.w, Gd.d), gm, false, true); ground.rotation.x = -Math.PI / 2; ground.position.set(Gd.x0 + Gd.w / 2, 0, Gd.z0 + Gd.d / 2); scene.add(ground);
    // 積水的水面（下雨時才看得見，會反光）
    const pm = W.puddleMat = phong({ color: 0x3a424c, specular: 0xc0c8d0, shininess: 70, transparent: true, opacity: 0.9 });
    W.puddles = A.puddles.map((p) => { const m = mesh(new T.CircleGeometry(1, 12), pm, false, true); m.rotation.x = -Math.PI / 2; m.scale.set(p[2], p[3], 1); m.position.set(p[0], 0.012, p[1]); m.visible = false; scene.add(m); return m; });
    // 遠景
    const bd = ART.backdropTex(A.backdrop, 70 * PPU, 14 * PPU), bm = new T.Mesh(new T.PlaneGeometry(70, 14), new T.MeshBasicMaterial({ map: tx(bd), transparent: true, alphaTest: 0.5, fog: true }));
    bm.position.set(0, 5.4, Gd.z0 + 1.5); scene.add(bm); W.backMat = bm.material;
    // 房子
    const blds = A.blds || {};
    Object.keys(blds).forEach((id, i) => { const h = house(W, blds[id], pal, 101 + i * 17); scene.add(h.g); W.boxes[id] = h.box; });
    if (A.gate) { // 鎮口牌樓
      const g = A.gate, G = new T.Group(), red = phong({ color: 0x5a2418 }), dk = phong({ color: 0x2a1e14 });
      [-1, 1].forEach((s) => { const p = mesh(new T.BoxGeometry(0.3, g.h, 0.3), red); p.position.set(s * g.w / 2, g.h / 2, 0); G.add(p); const ft = mesh(boxU(0.5, 0.3, 0.5), phong({ map: rep('stone', pal) })); ft.position.set(s * g.w / 2, 0.15, 0); G.add(ft); });
      [g.h - 0.5, g.h - 1.0].forEach((y) => { const b = mesh(new T.BoxGeometry(g.w + 0.7, 0.22, 0.26), dk); b.position.y = y; G.add(b); });
      const sb = ART.cnv(24, 8), sg = sb.getContext('2d'); sg.fillStyle = '#1a120c'; sg.fillRect(0, 0, 24, 8); sg.fillStyle = '#2e3e5c'; sg.fillRect(1, 1, 22, 6); sg.fillStyle = '#c9a24a'; [5, 11, 17].forEach((x) => { sg.fillRect(x, 2, 2, 4); sg.fillRect(x - 1, 3, 4, 1); });
      const sgn = mesh(new T.BoxGeometry(1.5, 0.5, 0.08), [dk, dk, dk, dk, phong({ map: tx(sb) }), dk]); sgn.position.set(0, g.h - 0.75, 0.14); G.add(sgn);
      const rf = mesh(roofGeo('gable', g.w + 0.6, 0.7, 0.55, 0.2), [phong({ map: tx(ART.roofTex('tile', pal, 72, 12, 77)), side: T.DoubleSide }), dk]); rf.position.y = g.h - 0.38; G.add(rf);
      [-1, 1].forEach((s) => lantern(W, G, s * (g.w / 2 - 0.45), g.h - 1.12, 0.2, 1.6, pal));
      G.position.set(g.x, 0, g.z); scene.add(G); W.boxes.gate = [g.x - g.w / 2 - 0.5, 0, g.z - 0.5, g.x + g.w / 2 + 0.5, g.h + 0.3, g.z + 0.5];
    }
    if (A.well) { // 井
      const w = A.well, G = new T.Group(), st = phong({ map: rep('stone', pal) }), wd = phong({ map: rep('timber', pal) });
      const ring = mesh(cylU(0.62, 0.66, 0.55, 10), st); ring.position.y = 0.27; G.add(ring);
      const wat = mesh(new T.CircleGeometry(0.5, 10), phong({ color: 0x0c1014, specular: 0x667788, shininess: 60 }), false); wat.rotation.x = -Math.PI / 2; wat.position.y = 0.4; G.add(wat);
      [-0.7, 0.7].forEach((x) => { const p = mesh(new T.BoxGeometry(0.12, 1.7, 0.12), wd); p.position.set(x, 0.85, 0); G.add(p); });
      const bar = mesh(new T.CylinderGeometry(0.06, 0.06, 1.5, 6), wd); bar.rotation.z = Math.PI / 2; bar.position.y = 1.35; G.add(bar);
      const rf = mesh(roofGeo('gable', 1.5, 0.8, 0.45, 0.15), [phong({ map: tx(ART.roofTex('tile', pal, 29, 10, 41)), side: T.DoubleSide }), wd]); rf.position.y = 1.7; G.add(rf);
      const bk = mesh(new T.CylinderGeometry(0.12, 0.1, 0.2, 6), wd); bk.position.set(0.2, 0.9, 0); G.add(bk);
      G.position.set(w.x, 0, w.z); scene.add(G); W.boxes.well = [w.x - 0.8, 0, w.z - 0.7, w.x + 0.8, 2.3, w.z + 0.7];
    }
    // 岩壁、礦坑口、礦車軌（赤石廢礦）。DEV-ART3-c：岩體是錯落的多面體（crag）、上窄下寬、可往前傾，腳下撒崩落的碎石
    const rubR = [], rubD = [], rockM = phong({ map: rep('rock', pal), flatShading: true, emissive: new T.Color(0x1e0804) }), darkM = phong({ map: rep('dark', pal), flatShading: true, emissive: new T.Color(0x06080c) });   // 背光面也留一點赭紅，不黑成一片
    (A.rocks || []).forEach((r, i) => {
      const [x, z, w, d, h, kind, lean] = r, m = mesh(crag(w, h, d, i * 7 + 3, lean || 0, z < -11), kind === 'dark' ? darkM : rockM);
      m.position.set(x, h / 2, z); m.rotation.y = ((i * 37) % 9 - 4) * 0.03; scene.add(m);
      if (kind === 'dark') for (let k = 0; k < 4; k++) { const v = mesh(new T.BoxGeometry(0.06, 0.06, 0.02), phong({ color: 0x6f8aa6, emissive: new T.Color(0x6f8aa6), emissiveIntensity: 0.4 }), false); v.position.set(x + (k - 1.5) * w * 0.2, h * (0.3 + 0.15 * k), z + d / 2 + 0.02); scene.add(v); }
      if (z < -11) return;
      const rr = ART.rng(i * 31 + 9);
      for (let k = 0; k < Math.round(w * 0.8); k++) {   // 碎石：避開坑口；全部併成一個 mesh（少畫幾次）
        const bx = x + (rr() - 0.5) * w * 1.1, bz = z + d / 2 + 0.1 + rr() * 0.9, s = 0.1 + rr() * rr() * 0.4;
        if ((A.pits || []).some((p) => Math.abs(p[0] - bx) < p[2] / 2 + 0.6 && Math.abs(p[1] - bz) < 1.4)) continue;
        (kind === 'dark' ? rubD : rubR).push(new T.Matrix4().compose(new T.Vector3(bx, s * 0.45, bz), new T.Quaternion().setFromEuler(new T.Euler(rr() * 3, rr() * 3, 0)), new T.Vector3(s, s * 0.65, s)));
      }
    });
    [[rubR, rockM], [rubD, darkM]].forEach(([L, M]) => { if (L.length) scene.add(mesh(merged(L.map((m4) => new T.DodecahedronGeometry(1, 0).applyMatrix4(m4))), M, false, true)); });
    (A.pits || []).forEach((p) => {
      const [x, z, w, h] = p, G = new T.Group(), wd = phong({ map: rep('timber', pal) });
      const hole = mesh(new T.BoxGeometry(w, h, 0.06), new T.MeshBasicMaterial({ color: 0x050403 }), false, false); hole.position.set(0, h / 2, 0.02); G.add(hole);
      const in1 = mesh(new T.BoxGeometry(w * 0.8, 0.08, 0.04), phong({ color: 0x2a1e14 }), false); in1.position.set(0, h * 0.8, 0.06); G.add(in1);
      [-1, 1].forEach((s) => { const q = mesh(new T.BoxGeometry(0.2, h + 0.1, 0.24), wd); q.position.set(s * (w / 2 + 0.06), h / 2, 0.22); G.add(q); });
      const lin = mesh(new T.BoxGeometry(w + 0.6, 0.24, 0.3), wd); lin.position.set(0, h + 0.12, 0.22); G.add(lin);
      const ov = mesh(crag(w + 1.4, 0.7, 0.9, x * 3, 0.1), rockM); ov.position.set(0, h + 0.45, -0.1); G.add(ov);
      G.position.set(x, 0, z); scene.add(G);
    });
    (A.rails || []).forEach((pts) => {
      const ir = phong({ color: 0x3a3c40, specular: 0x555555, shininess: 30 }), wd = phong({ map: rep('timber', pal) });
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ang = Math.atan2(b[0] - a[0], b[1] - a[1]), mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
        [-0.3, 0.3].forEach((o) => { const r = mesh(new T.BoxGeometry(0.06, 0.06, L), ir, false); r.position.set(mx + Math.cos(ang) * o, 0.1, mz - Math.sin(ang) * o); r.rotation.y = ang; scene.add(r); });
        for (let s = 0.2; s < L; s += 0.5) { const t = mesh(new T.BoxGeometry(0.9, 0.06, 0.16), wd, false); t.position.set(a[0] + (b[0] - a[0]) * s / L, 0.04, a[1] + (b[1] - a[1]) * s / L); t.rotation.y = ang; scene.add(t); }
      }
    });
    // 柵
    (A.fence || []).forEach((f) => {
      const [x1, z1, x2, z2, h] = f, L = Math.hypot(x2 - x1, z2 - z1), c = ART.standTex(h > 1 ? 'fence' : 'wattle', pal), g = new T.PlaneGeometry(L, h), uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * L / 2);
      const m = mesh(g, phong({ map: tx(c, true), alphaTest: 0.5, side: T.DoubleSide }), true, false); m.position.set((x1 + x2) / 2, h / 2, (z1 + z2) / 2); m.rotation.y = -Math.atan2(z2 - z1, x2 - x1); scene.add(m);
    });
    // 擺件與小地點的擺件
    (A.props || []).forEach((p, i) => scene.add(prop(W, A, pal, p, i + 1)));
    Object.keys(A.spots).forEach((id, i) => { const s = A.spots[id]; if (s.prop) { scene.add(prop(W, A, pal, [s.prop, s.at[0], s.at[1]], 50 + i)); W.spotTop[id] = s.prop === 'toll' ? 3.2 : 3.0; } else if (s.top) W.spotTop[id] = s.top; });
    // 光
    W.hemi = new T.HemisphereLight(0xffffff, 0x444444, 0.5); scene.add(W.hemi);
    const sun = W.sun = new T.DirectionalLight(0xffffff, 1); sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 90 }); sun.shadow.bias = -0.0012; sun.shadow.normalBias = 0.05;   // 陰影貼圖一格約 0.033 單位（黃昏的長影子才不起鋸齒）：法線偏移一格半，斜照的岩壁才不會長斑
    scene.add(sun); scene.add(sun.target);
    A.lights.forEach((l) => { const p = new T.PointLight(l[3], 0, l[5] * (A.reach || 1), 1.2); p.position.set(l[0], l[1], l[2]); p.userData = { base: l[4], flick: !!l[6] }; scene.add(p); W.lights.push(p); });
    W.pcLamp = new T.PointLight(0xffb070, 0, 6.5, 1.4); scene.add(W.pcLamp);
    scene.fog = new T.Fog(0xcfc6b4, 30, 90);
    // 煙、塵、雨、雪
    const pts = (n, col, size, soft) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(n * 4).fill(1), 4)); const m = new T.Points(g, new T.PointsMaterial({ size, map: tx(ART.dotTex(col, soft)), transparent: true, depthWrite: false, vertexColors: true, alphaTest: 0.02 })); m.frustumCulled = false; scene.add(m); return m; };
    A.smoke.forEach((s, i) => { const m = pts(30, '#ffffff', 2.4 * Math.pow(s[3], 1.5), true); m.material.fog = false; m.userData = { at: s, seed: i * 1.7 }; W.smoke.push(m); });
    W.dust = pts(40, '#ffffff', 0.12, false); W.dust.userData = { seed: 3 };
    const rg = new T.BufferGeometry(); rg.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(360 * 6), 3));
    W.rain = new T.LineSegments(rg, new T.LineBasicMaterial({ color: 0xc0ccd8, transparent: true, opacity: 0.55 })); W.rain.frustumCulled = false; W.rain.visible = false; scene.add(W.rain);
    W.snow = pts(220, '#ffffff', 0.14, false); W.snow.visible = false;
    W.rnd = ART.rng(5);
    W.drops = Array.from({ length: 360 }, () => [W.rnd() * 32 - 16, W.rnd() * 12, W.rnd() * 26 - 15]);
    W.flakes = Array.from({ length: 220 }, () => [W.rnd() * 32 - 16, W.rnd() * 10, W.rnd() * 26 - 15]);
    // 人：主角、街上有名字的人、路人（立牌；材質各自一份，換幀只換貼圖）
    W.pc = newFig(W); W.pc.visible = true; W.ghost = ghostOf(W, W.pc);
    W.npcs = [];   // 有名字的人：要幾個生幾個（seat）
    W.walkers = A.walks ? Array.from({ length: A.walkCap }, () => newFig(W)) : [];
    // 鏡頭
    W.cam = new T.PerspectiveCamera(A.cam.fov, VW / 520, 1, 140);
    X.onBuild.forEach((f) => f(W));   // DEV-ART3-c：互動物件
    return W;
  }

  // 人的立牌（腳在原點、往後仰 pitch 面向鏡頭）
  function newFig(W) {
    const g = new T.PlaneGeometry(FW, FH); g.translate(0, FH / 2, 0);
    const m = mesh(g, phong({ alphaTest: 0.5, side: T.DoubleSide, map: tx(SS.fig(0, 0, false)) }), true, false);
    m.rotation.x = -W.A.cam.pitch * Math.PI / 180; m.visible = false; W.scene.add(m); return m;
  }
  // DEV-ART3-b 被房子擋住時的淡色剪影：同一個立牌、只畫在「比擋在前面的東西還深」的地方（GreaterDepth），平塗一色、半透明
  function ghostOf(W, m) {
    const mt = new T.MeshBasicMaterial({ color: 0xf0e2c0, map: m.material.map, transparent: true, opacity: 0.6, alphaTest: 0.3, depthWrite: false, depthFunc: T.GreaterDepth, side: T.DoubleSide, fog: false });
    mt.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <alphatest_fragment>', '#include <alphatest_fragment>\n\tdiffuseColor.rgb = diffuse;'); };
    const g = new T.Mesh(m.geometry, mt); g.rotation.x = m.rotation.x; g.renderOrder = 5; g.castShadow = false; g.receiveShadow = false; W.scene.add(g); return g;
  }

  // ================== 時辰、天候 ==================
  function moodNow() {
    const G = window.SHL, S = G && G.state;
    if (!S || !G.phaseOf) return ['day', 'clear', 10];
    return [G.phaseOf(S.t), G.weatherAt ? G.weatherAt(S.t) : 'clear', (S.t % 1440) / 60];
  }
  function applyMood(W, md) {
    const [phase, wx, hour] = md, m = SD.MOOD[phase] || SD.MOOD.day, x = SD.WX[wx] || {}, A = W.A;
    W.mood = md; W.phase = phase; W.wx = x;
    W.sun.color.setHex(m.sun[0]); W.sun.intensity = m.sun[1] * (x.sun || 1);
    W.sunDir = SD.sunDir(hour, phase);
    W.hemi.color.setHex(m.hemi[0]); W.hemi.groundColor.setHex(m.hemi[1]); W.hemi.intensity = m.hemi[2] * (x.hemi || 1) * (A.grade.fill || 1);
    const fc = new T.Color(m.fog[0]); if (x.grey) fc.lerp(new T.Color(x.grey).multiplyScalar(phase === 'night' ? 0.25 : phase === 'dusk' ? 0.7 : 1), 0.6);
    const xf = x.fog || 1; W.fogNF = [m.fog[1] * xf - (1 - xf) * 14, m.fog[2] * xf]; W.scene.fog.color.copy(fc); W.scene.background = fc;
    W.lights.forEach((l) => (l.intensity = l.userData.base * m.lamp));
    W.pcLamp.intensity = phase === 'night' ? 1.1 : 0;
    W.winMats.forEach((mt) => (mt.emissiveIntensity = m.win));
    W.lampMats.forEach((mt) => (mt.emissiveIntensity = Math.min(1.15, 0.15 + m.lamp * 0.6)));   // 不要亮到發白：朱色留著，光暈交給泛光
    W.fires.forEach((mt) => (mt.emissiveIntensity = 0.6 + m.lamp * 0.4));
    const wet = !!x.wet;
    W.ground.material = wet ? W.wetMat : W.groundMat;
    W.puddles.forEach((p, i) => { p.visible = wet; p.scale.set(A.puddles[i][2] * 1.4, A.puddles[i][3] * 1.4, 1); });
    W.puddleMat.emissive.setHex(phase === 'night' ? 0x080a10 : 0x3a4450);   // 積水映著天光
    W.rain.visible = !!x.rain; W.rain.material.opacity = 0.3 + (x.rain || 0) * 0.35;
    W.snow.visible = !!x.snow;
    const sc = phase === 'night' ? 0.6 : phase === 'dusk' ? 0.85 : 1;   // 飛塵跟著暗
    W.ghost.material.color.setHex(phase === 'night' ? 0xa8b8d8 : 0xf0e2c0);
    const sk = phase === 'night' ? 1.15 : phase === 'dusk' ? 1.0 : 0.95; W.smoke.forEach((s) => s.material.color.setRGB(sk, 0.96 * sk, 0.92 * sk));   // 白天是深色的窯煙、夜裡被窯火映亮；濃淡在每一粒上（particles）
    W.dust.material.color.setRGB(0.85 * sc, 0.72 * sc, 0.55 * sc); W.dust.visible = !x.rain && !x.snow;
    W.backMat.color.setScalar(phase === 'night' ? 0.35 : phase === 'dusk' ? 0.8 : 1);
    const g = A.grade;
    W.post = { bloom: m.post.bloom, th: m.post.th, lift: m.post.lift, gain: m.post.gain.map((v, i) => v * g.gain[i]), sat: m.post.sat * g.sat * (x.sat || 1), vig: 0.34, band: 0.3, dof: 0.8, focus: 0.5 };
    particles(W, 0);
  }

  // ================== 鏡頭、投影 ==================
  function camAt(W, h, px, pz) {
    const A = W.A, c = A.cam, asp = VW / h, p = c.pitch * Math.PI / 180, th = Math.tan(c.fov * Math.PI / 360) * asp, Dd = c.width / (2 * th);
    const tx0 = c.target[0] + (px - c.target[0]) * c.follow, tz0 = c.target[2] + (pz - c.target[2]) * c.follow;
    W.cam.aspect = asp; W.cam.position.set(tx0, Math.sin(p) * Dd, tz0 + Math.cos(p) * Dd); W.cam.lookAt(tx0, 0, tz0); W.cam.updateProjectionMatrix(); W.cam.updateMatrixWorld();
    W.h = h; W.tgt = [tx0, tz0];
    if (W.fogNF) { W.scene.fog.near = Dd + W.fogNF[0]; W.scene.fog.far = Dd + W.fogNF[1]; }
    const s = W.sunDir || [0.3, 0.8, 0.4]; W.sun.position.set(tx0 + s[0] * 40, s[1] * 40, tz0 + s[2] * 40); W.sun.target.position.set(tx0, 0, tz0); W.sun.target.updateMatrixWorld();
  }
  const V3 = () => new T.Vector3();
  function scr(W, x, y, z) { const v = V3().set(x, y, z).project(W.cam); return [(v.x + 1) / 2 * VW, (1 - v.y) / 2 * W.h]; }
  function rectOf(W, b) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (let i = 0; i < 8; i++) { const p = scr(W, i & 1 ? b[3] : b[0], i & 2 ? b[4] : b[1], i & 4 ? b[5] : b[2]); x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }
  function figRectAt(W, x, z) { const t = W.A.cam.pitch * Math.PI / 180, a = scr(W, x - FW / 2, 0, z), b = scr(W, x + FW / 2, FH * Math.cos(t), z - FH * Math.sin(t)); return { x: a[0], y: b[1], w: b[0] - a[0], h: a[1] - b[1] }; }
  function figRect(W, m) { return figRectAt(W, m.position.x, m.position.z); }
  // 立牌裡真的有人的那一塊（16×24 格裡的 2–13 欄、4–23 列）：可點框對這一塊
  const hitOf = (r) => ({ x: r.x + r.w * 2 / 16, y: r.y + r.h * 4 / 24, w: r.w * 12 / 16, h: r.h * 20 / 24 });

  // ================== 人 ==================
  const FIGT = {};
  function figTex(dir, k, lamp, v) { const key = dir + ':' + k + ':' + (lamp ? 1 : 0) + ':' + (v || ''); return FIGT[key] || (FIGT[key] = tx(SS.fig(dir, k, lamp, v))); }
  function setFig(m, dir, k, lamp, v) { const t = figTex(dir, k, lamp, v); if (m.material.map !== t) { m.material.map = t; m.material.needsUpdate = true; } }
  function standOf(A, id) { const s = A.spots[id]; return s.stand || s.at; }

  // ================== 動的東西 ==================
  function particles(W, t) {
    const r = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
    W.smoke.forEach((s) => {
      const [x, y, z, sz] = s.userData.at, pos = s.geometry.attributes.position, col = s.geometry.attributes.color, n = pos.count;
      for (let i = 0; i < n; i++) { const u = ((t * 0.07 + i / n + s.userData.seed) % 1); pos.setXYZ(i, x + u * (0.6 + u * 2.2) * sz + Math.sin(u * 5 + i) * 0.12 * sz * u, y + u * (2.2 - u * 0.6) * sz, z + u * 0.4); const g = 0.22 + u * 0.36; col.setXYZW(i, g, g * 0.97, g * 0.94, (1 - u * u) * Math.min(1, u * 4) * 0.95); }   // 慢慢往東斜飄、團大：煙留在畫面裡看得清
      pos.needsUpdate = true; col.needsUpdate = true;
    });
    const d = W.dust.geometry.attributes.position; for (let i = 0; i < d.count; i++) { const u = (t * 0.05 + r(i, 1)) % 1; d.setXYZ(i, W.tgt ? W.tgt[0] - 12 + 24 * ((r(i, 2) + u) % 1) : 0, 0.3 + r(i, 3) * 2.5 + Math.sin(t + i) * 0.2, (W.tgt ? W.tgt[1] : 0) - 8 + 16 * r(i, 4)); } d.needsUpdate = true;
    if (W.rain.visible) { const p = W.rain.geometry.attributes.position, sp = 14; W.drops.forEach((q, i) => { const y = ((q[1] - t * sp) % 12 + 12) % 12, x = q[0] + (W.tgt ? W.tgt[0] : 0) + y * 0.12, z = q[2] + (W.tgt ? W.tgt[1] : 0); p.setXYZ(i * 2, x, y, z); p.setXYZ(i * 2 + 1, x - 0.06, y - 0.5, z); }); p.needsUpdate = true; }
    if (W.snow.visible) { const p = W.snow.geometry.attributes.position; W.flakes.forEach((q, i) => { const y = ((q[1] - t * 0.8) % 10 + 10) % 10; p.setXYZ(i, q[0] + Math.sin(t + i) * 0.3 + (W.tgt ? W.tgt[0] : 0), y, q[2] + (W.tgt ? W.tgt[1] : 0)); }); p.needsUpdate = true; }
    W.lanterns.forEach((l, i) => (l.rotation.z = Math.sin(t * 1.8 + i * 1.3) * 0.09));
    W.flags.forEach((f, i) => (f.rotation.y = Math.sin(t * 1.3 + i) * 0.12));
    const fl = (k) => 0.82 + 0.18 * Math.sin(t * 13 + k) * Math.sin(t * 7.3 + k * 2);
    W.lights.forEach((l, i) => { if (l.userData.flick) l.intensity = l.userData.base * (SD.MOOD[W.phase] || SD.MOOD.day).lamp * fl(i); });
    W.fires.forEach((m, i) => (m.emissiveIntensity = (0.6 + (SD.MOOD[W.phase] || SD.MOOD.day).lamp * 0.4) * fl(i + 3)));
  }

  // ================== 畫一幀 ==================
  let CUR = null, WORLDS = {}, MOUNTED = false, raf = 0, lastIdle = 0, dirty = false, lastDraw = 0, pend = 0;
  function draw() {
    if (!CUR || !MOUNTED) return;
    const W = CUR.W, p = scr(W, W.pc.position.x, 0.8, W.pc.position.z);
    W.post.focus = 0.5 + (clamp(1 - p[1] / W.h, 0.2, 0.8) - 0.5) * 0.25;   // 移軸：中間清楚，稍微跟著主角
    const gh = W.ghost; gh.position.copy(W.pc.position); gh.visible = W.pc.visible; gh.material.map = W.pc.material.map;
    S3.draw(W.scene, W.cam, W.post); dirty = false; lastDraw = performance.now();
  }
  function loop(now) {
    raf = 0; if (!CUR || !MOUNTED || !S3.fx) return;
    if (WALK) { stepWalk(now); draw(); }
    else if (now - lastIdle > 100) { lastIdle = now; particles(CUR.W, now / 1000); draw(); }
    else if (dirty && now - lastDraw > 45) draw();
    raf = requestAnimationFrame(loop);
  }
  function kick() { if (S3.fx && !raf) raf = requestAnimationFrame(loop); }

  // ================== DOM：名牌、採集點、建築可點區、街上的人 ==================
  const px = (v) => Math.round(v) + 'px';
  function box(e, x, y, w, h) { e.style.left = px(x); e.style.top = px(y); if (w !== undefined) { e.style.width = px(w); e.style.height = px(h); } }
  // ---- DEV-ART3-b 站位：有名字的人依「在哪棟、做什麼」分到站位；站位滿了往旁邊排，腳底中心至少隔 GAP（一個半人寬） ----
  const GAP = FW * 0.75 * 1.5;
  const NEAR = (() => { const o = []; for (let i = -8; i <= 8; i++) for (let j = -5; j <= 5; j++) if (i || j) o.push([i * GAP / 2, j * GAP * 0.6]); return o.sort((p, q) => (p[0] * p[0] + 4 * p[1] * p[1]) - (q[0] * q[0] + 4 * q[1] * q[1])); })();   // 先往左右（沿街）排，再往前後
  function groupOf(A, id, k, loc) {
    if (A.roles && A.roles[id]) return A.roles[id];
    const BS = D().BUILDINGS, b = Object.keys(BS).find((q) => BS[q].npc === id && BS[q].place === loc && A.stations[q]);
    return b || ['plaza', 'well', 'gate', 'board'][k % 4];
  }
  function seatAll(W, ids, loc) {
    const A = W.A, F = A.fence, xs = F.map((f) => [f[0], f[2]]).flat(), zs = F.map((f) => [f[1], f[3]]).flat();
    const X0 = Math.min.apply(null, xs) + 0.4, X1 = Math.max.apply(null, xs) - 0.4, Z0 = Math.min.apply(null, zs) + 0.5, Z1 = Math.max.apply(null, zs) - 0.4;
    const sp = standOf(A, loc), pc = { x: sp[0], z: sp[1] }, taken = [[pc.x, pc.z]], out = [];   // 讓開主角站的那一點（走動時人不跟著跳）
    const ok = (x, z) => x > X0 && x < X1 && z > Z0 && z < Z1 && taken.every((t) => Math.hypot(t[0] - x, t[1] - z) >= GAP - 1e-6) &&
      !(Math.abs(x - pc.x) < GAP * 0.8 && z < pc.z && z > pc.z - 2.4 * GAP) &&   // 主角頭上有小地點的名牌：正後方不站人
      !Object.keys(W.boxes).some((k) => { const b = W.boxes[k]; return x > b[0] - 0.3 && x < b[3] + 0.3 && z > b[2] - 0.3 && z < b[5] + 0.3; });
    ids.forEach((id, k) => {
      const st = A.stations[groupOf(A, id, k, loc)];
      let p = st.find((q) => ok(q[0], q[1]));
      for (let i = 0; !p && i < NEAR.length; i++) { const q = [st[0][0] + NEAR[i][0], st[0][1] + NEAR[i][1]]; if (ok(q[0], q[1])) p = q; }
      p = p || st[0]; taken.push(p); out.push(p);
    });
    return out;
  }
  function seat(W, el, S) {
    const figs = Array.from(el.querySelectorAll('.fig[data-a=street]'));
    while (W.npcs.length < figs.length) W.npcs.push(newFig(W));
    const at = W.A.stations ? seatAll(W, figs.map((e) => e.getAttribute('data-v')), S.loc) : [];
    const rs = [];
    W.npcs.forEach((m, i) => {
      const e = figs[i]; m.visible = !!(e && at[i]); if (!m.visible) return;
      const np = D().NPCS[e.getAttribute('data-v')], v = SD.FIGV[np && np.fig] || 'man';
      m.position.set(at[i][0], 0, at[i][1]); setFig(m, 0, 0, false, v); e._m3 = m; // _m3：互動層（ui_local3d_hit.js）靠它找這個人的 3D 物件；下面會重排 DOM，不能照順序對
      const r = figRect(W, m), h = hitOf(r); box(e, h.x, h.y, h.w, h.h); rs.push([e, h, r]);
    });
    // 前面的人疊在後面的人上（同一個 z-index，DOM 順序在後的在上）；名牌：腳下，擠的時候上下錯開（往下一兩格，或放到頭頂），不疊成一團
    // 換一批人（ui.js 重畫）才重排；走動時每幀只挪框，名牌跟著框走、不再量字寬
    if (rs.some(([e]) => e._lab === undefined)) {
      const tail = rs.reduce((t, q) => (q[0].compareDocumentPosition(t) & 4 ? t : q[0]), rs[0][0]).nextSibling;
      rs.slice().sort((p, q) => p[1].y + p[1].h - (q[1].y + q[1].h)).forEach((q) => el.insertBefore(q[0], tail));
      const er = el.getBoundingClientRect(), placed = Array.from(el.querySelectorAll('.bld > span')).map((b) => { const r = b.getBoundingClientRect(); return { x: r.left - er.left, y: r.top - er.top, w: r.width, h: r.height }; });
      const ov = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
      rs.slice().sort((p, q) => q[1].y + q[1].h - (p[1].y + p[1].h)).forEach(([e, h]) => {
        const sp = e.querySelector(':scope > span'); e._lab = null; if (!sp || !sp.offsetWidth) return;
        const lw = sp.offsetWidth, lh = sp.offsetHeight, cx = h.x + h.w / 2, base = h.h + 2;
        let best = null;
        [0, lh + 1, 2 * (lh + 1), -(h.h + lh + 4), 3 * (lh + 1)].some((dy) => {
          const q = { x: cx - lw / 2, y: h.y + base + dy, w: lw, h: lh, dy }, c = placed.reduce((s2, o) => s2 + ov(q, o), 0);
          if (!best || c < best.c) best = Object.assign(q, { c }); return c === 0;
        });
        sp.style.top = px(base + best.dy); placed.push(best); e._lab = [best.dy, lw, lh];
      });
    }
    CUR.labs = {};
    rs.forEach(([e, h]) => { const L = e._lab; if (L) CUR.labs[e.getAttribute('data-v')] = [Math.round(h.x + h.w / 2 - L[1] / 2), Math.round(h.y + h.h + 2 + L[0]), L[1], L[2]]; });
  }
  // 路人：最多 walkCap 個（可點的孩子先、巡邏次之），其餘不畫、DOM 收起來
  function walkersOn(W, el) {
    const rank = (e) => (e.classList.contains('kid') ? 0 : e.classList.contains('patrol') ? 1 : 2);
    const ws = Array.from(el.querySelectorAll('.walker')).sort((a, b) => rank(a) - rank(b));
    ws.forEach((e, i) => { const m = W.walkers[i]; e.style.display = m ? '' : 'none'; if (!m) return; if (e._w3 !== m) m.visible = false; e._w3 = m; const ic = e.querySelector('.px'), mm = ic && /ic-(fig_\w+)/.exec(ic.className); m.userData.v = e.classList.contains('patrol') ? 'soldier' : (mm && SD.FIGV[mm[1]]) || 'man'; });
    W.walkers.forEach((m, i) => { if (i >= ws.length) m.visible = false; });
  }
  function layout() {
    const { W, el, S, C } = CUR, A = W.A, top = 40;
    el.classList.add('lc', 'lc3'); el.setAttribute('data-local', W.a); el.setAttribute('data-mood', W.phase + (W.wx.rain ? ' rain' : ''));
    const pcr = figRect(W, W.pc), here = { x: pcr.x + pcr.w / 2, y: pcr.y + pcr.h };
    const row = el.querySelector('[data-testid=spots]');
    CUR.tags = {};
    if (row) row.querySelectorAll('[data-a=spot]').forEach((b) => {
      const id = b.getAttribute('data-v'), s = A.spots[id]; if (!s) return;
      let p;
      if (id === S.loc && !s.prop && !s.top) p = [here.x, pcr.y - 6];
      else { const ht = W.spotTop[id] || 2.2, q = scr(W, s.at[0], ht, s.at[1]); p = [q[0], q[1] - 4]; }
      const x = clamp(p[0], 44, VW - 44), y = clamp(p[1] - 26, top, C.h - 30); b.style.left = px(x); b.style.top = px(y); CUR.tags[id] = [x, y];
    });
    if (!C.town) {
      W.npcs.concat(W.walkers).forEach((m) => (m.visible = false));
      const pts = Array.from(el.children).filter((e) => e.classList.contains('gpt')), n = pts.length, gap = 80;
      const cx = clamp(here.x, 40 + n * gap / 2, VW - 40 - n * gap / 2), y = clamp(here.y + 10, top, C.h - 80);
      pts.forEach((e, i) => { const x = cx + (i - (n - 1) / 2) * gap, l = e.nextElementSibling; box(e, x - 22, y); if (l && l.classList.contains('gptl')) { if (parseFloat(l.style.width) > 92) l.style.width = '92px'; const lw = parseFloat(l.style.width || 68); l.style.left = px(clamp(x - lw / 2, 4, VW - 4 - lw)); l.style.top = px(y + 48); } });
      Array.from(el.children).filter((e) => e.classList.contains('bld')).forEach((e, i) => {
        const side = here.x > VW / 2 ? -1 : 1, w = 112, x = side > 0 ? here.x + 40 : here.x - 40 - w;
        box(e, clamp(x, 6, VW - 6 - w), clamp(pcr.y - 30 + i * 40, top + 24, C.h - 100), w, 30);
      });
    } else {
      CUR.blds = {};
      Object.keys(W.boxes).forEach((id) => {
        const e = el.querySelector('[data-testid="bld-' + id + '"]'); if (!e) return;
        const b = W.boxes[id], r = rectOf(W, [b[0], b[1], (b[2] + b[5]) / 2, b[3], b[4], b[5]]); box(e, r.x, r.y, r.w, r.h); CUR.blds[id] = r;
      });
      seat(W, el, S);
      walkersOn(W, el);
    }
    // 主角：DOM 的可點框（透明；testid 照舊）
    let L = el.querySelector('.lc-layer');
    if (!L) { L = document.createElement('div'); L.className = 'lc-layer'; L.setAttribute('data-testid', 'local'); L.innerHTML = '<div class="trip-w lc-pc" data-testid="local-pc"><img alt="" draggable="false"></div>'; el.appendChild(L); }
    L.setAttribute('data-area', W.a); L.setAttribute('data-here', S.loc);
    const pe = L.firstChild; pe.style.width = px(pcr.w); pe.style.height = px(pcr.h); pe.style.transform = 'translate(' + px(pcr.x) + ',' + px(pcr.y) + ')';
    CUR.pcr = pcr;
    X.onLayout.forEach((f) => f(CUR));   // DEV-ART3-c：點擊框、小卡、行動清單
  }

  // ================== 區內走動 ==================
  let SEEN, WALK = null, CROWD = null;
  const dirOf = (dx, dz) => (Math.abs(dx) >= Math.abs(dz) * 0.8 ? (dx > 0 ? 2 : 1) : (dz > 0 ? 0 : 3));
  function pathOf(A, from, to) {
    const p = A.routes[from].concat([A.hub], A.routes[to].slice().reverse()), out = [];
    p.forEach((q) => { const l = out[out.length - 1]; if (!l || Math.hypot(l[0] - q[0], l[1] - q[1]) > 0.05) out.push(q); });
    let L = 0; for (let i = 1; i < out.length; i++) L += Math.hypot(out[i][0] - out[i - 1][0], out[i][1] - out[i - 1][1]);
    return { pts: out, len: L };
  }
  function startWalk(Tr, pa) {
    const A = CUR.W.A, P = pathOf(A, Tr.from, Tr.to), L = TRIP() && TRIP()._t ? TRIP()._t.lengthOf(Tr.hours) : clamp(0.9 * Tr.hours + 0.6, 1.2, 5);
    if (pa && pa.loc === Tr.from) { P.len += Math.hypot(P.pts[0][0] - pa.p[0], P.pts[0][1] - pa.p[1]); P.pts.unshift(pa.p); }   // DEV-ART3-c：主角剛走到物件旁，從那裡出發
    WALK = { P, L, prog: 0, last: performance.now() };
    veil();
    stepWalk(performance.now()); kick();
  }
  function veil() {
    const v = document.createElement('div'); v.className = 'trip-veil'; v.setAttribute('data-testid', 'local-veil'); v.title = '點一下跳過';
    v.addEventListener('pointerup', endWalk); document.body.appendChild(v); WALK.veil = v;
  }
  // DEV-ART3-c：點了畫面上的物件，主角先走到物件旁再做（then＝做那件事）。fx=0、選單「不演」、近在身邊：直接站過去、馬上做
  function approach(to, then) {
    const W = CUR.W, a = [W.pc.position.x, W.pc.position.z], d = Math.hypot(to[0] - a[0], to[1] - a[1]), M = TRIP() ? TRIP().mode() : 'full';
    W.pcAt = { loc: CUR.S.loc, p: to };
    if (!S3.fx || M === 'off' || d < 0.3 || WALK) { then(); return; }
    WALK = { P: { pts: [a, to], len: d }, L: clamp(d * 0.2, 0.35, 1.2) * (M === 'fast' ? 0.5 : 1), prog: 0, last: performance.now(), then };
    veil(); stepWalk(performance.now()); kick();
  }
  function walkPos(P, u) {
    let d = u * P.len;
    for (let i = 1; i < P.pts.length; i++) { const a = P.pts[i - 1], b = P.pts[i], s = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d <= s || i === P.pts.length - 1) { const f = s ? clamp(d / s, 0, 1) : 1; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, b[0] - a[0], b[1] - a[1]]; } d -= s; }
    const l = P.pts[P.pts.length - 1]; return [l[0], l[1], 0, 1];
  }
  function stepWalk(now) {
    const Wk = WALK; if (!Wk || !CUR) return;
    Wk.prog += clamp((now - Wk.last) / 1000, 0, 0.1); Wk.last = Math.max(Wk.last, now);
    if (Wk.prog >= Wk.L) { endWalk(); return; }
    const u = clamp(Wk.prog / Wk.L, 0, 1), q = walkPos(Wk.P, u), W = CUR.W;
    W.pc.position.set(q[0], 0, q[1]); setFig(W.pc, dirOf(q[2], q[3]), [1, 0, 2, 0][Math.floor(Wk.prog * 8) % 4], W.phase === 'night');
    W.pcLamp.position.set(q[0], 1.4, q[1] + 0.3);
    camAt(W, CUR.C.h, q[0], q[1]);
    CUR.el.classList.add('lc-walk'); layout();
    const e = CUR.el.querySelector('.lc-pc'); if (e) { e.setAttribute('data-testid', 'walker-pc'); e.setAttribute('data-t', (Math.round(u * 1000) / 1000).toString()); }
  }
  function endWalk() {
    const Wk = WALK; if (!Wk) return;
    WALK = null; if (Wk.veil) Wk.veil.remove();
    if (Wk.then) { Wk.then(); return; }
    const K0 = K(); if (K0) K0.emit();
  }
  function endWalkQuiet() { const Wk = WALK; WALK = null; if (Wk && Wk.veil) Wk.veil.remove(); }
  window.addEventListener('keydown', (e) => {
    if (!WALK) return;
    if (e.key === ' ' || e.key === 'Escape' || e.key === 'Spacebar') endWalk();
    e.preventDefault(); e.stopImmediatePropagation();
  }, true);

  // ================== 接上 js/ui.js ==================
  function leave() { if (WALK) endWalkQuiet(); if (MOUNTED) { S3.unmount(); MOUNTED = false; } CUR = null; }
  function after(root, S) {
    const C = cfgOf(S), H = K() && K().HOOKS, Tr = H && H.lastTrip;
    if (SEEN === undefined) SEEN = Tr ? Tr.n : 0;
    const fresh = Tr && Tr.n !== SEEN; if (fresh) SEEN = Tr.n;
    if (!C) { leave(); return ORIG.after(root, S); }
    S3.ensure();
    ORIG.after(root, { scene: '-' });   // js/ui_local.js（PixiJS 那套）先拿下
    const el = root.querySelector(C.town ? '.plan' : '.wildscene');
    if (S3.status() !== 'ready' || !el) { leave(); return; }   // 載入中：先照原本的像素畫面
    T = S3.T();
    if (!WORLDS[C.a]) { try { WORLDS[C.a] = build(C.a, C.A); } catch (e) { S3.fail('造景失敗', e); return; } }
    const W = WORLDS[C.a];
    if (fresh && WALK) endWalkQuiet();
    CUR = { W, el, S, C };
    const md = moodNow(); if (!W.mood || W.mood.join() !== [md[0], md[1], Math.round(md[2] * 2) / 2].join()) applyMood(W, [md[0], md[1], Math.round(md[2] * 2) / 2]);
    const pa = W.pcAt; if (pa && pa.loc !== S.loc) W.pcAt = null;   // DEV-ART3-c：主角站在剛點過的物件旁（換了小地點就回站位）
    const st = W.pcAt ? W.pcAt.p : standOf(W.A, S.loc), night = W.phase === 'night';
    W.pc.position.set(st[0], 0, st[1]); setFig(W.pc, 0, 0, night); W.pcLamp.position.set(st[0], 1.4, st[1] + 0.3);
    camAt(W, C.h, st[0], st[1]);
    MOUNTED = S3.mount(el, VW, C.h);
    if (!MOUNTED) return;
    layout();
    const M = TRIP() ? TRIP().mode() : 'full';
    if (fresh && S3.fx && M !== 'off' && Tr.to === S.loc && Tr.from !== Tr.to && W.A.spots[Tr.from] && W.A.routes[Tr.from] && SITES().areaWalk(Tr.from, Tr.edges)) startWalk(Tr, pa);
    particles(W, S3.fx ? performance.now() / 1000 : 0);
    draw();
    S3.probe(draw, (on) => { Object.values(WORLDS).forEach((w) => { w.sun.castShadow = on; }); });
    if (S3.status() !== 'ready') return;
    kick();
  }
  S3.subscribe(() => {
    if (S3.status() === 'ready' || S3.status() === 'failed' || !S3.wanted()) { const S = K() && K().S; if (S && (CUR || cfgOf(S) || S3.status() === 'failed')) { if (S3.status() !== 'ready') leave(); const K0 = K(); if (K0) K0.emit(); } }
  });
  // js/ui.js walkerStyle：街上的路人。立體場景裡照自己的路線（主街、環井；A.walks）來回走，立牌挪到那一點，DOM（透明，可點的孩子要用）蓋在立牌上
  // 路線用 ui.js 給的編號、速度（平面圖每秒幾格，÷36＝每秒幾單位）、起點；fx=0 只畫靜態一幀，路人停在起點
  function walkAt(pts, sp, ph, ms) {
    let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    let d = ((ph * L * 2 + sp * ms / 1000) % (2 * L) + 2 * L) % (2 * L); const back = d > L; if (back) d = 2 * L - d;
    const q = walkPos({ pts, len: L }, L ? d / L : 0), k = back ? -1 : 1;
    return [q[0], q[1], q[2] * k, q[3] * k, Math.floor(ms / 260) % 2];
  }
  function walker(plan, p, el) {
    if (!CUR || !CUR.C.town || !CUR.W.A.walks) return ORIG.walker(plan, p, el);
    const W = CUR.W, m = el && el._w3, A = W.A;
    const q = walkAt(A.walks[(+el.getAttribute('data-r') || 0) % A.walks.length], (+el.getAttribute('data-sp') || 18) / 36, +el.getAttribute('data-ph') || 0, S3.fx ? performance.now() : 0);
    if (m) { m.visible = true; m.position.set(q[0], 0, q[1]); setFig(m, dirOf(q[2], q[3]), q[4] ? 1 : 2, W.phase === 'night', m.userData.v); dirty = true; if (S3.fx) kick(); else if (!pend) pend = setTimeout(() => { pend = 0; draw(); }, 30); }
    const r = hitOf(figRectAt(W, q[0], q[1]));
    if (el.style) { el.style.width = px(r.w); el.style.height = px(r.h); }
    return 'translate(' + Math.round(r.x) + 'px,' + Math.round(r.y) + 'px)';
  }

  LOC.after = after;
  LOC.walker = walker;
  LOC.on = (S) => !!cfgOf(S) || ORIG.on(S);
  LOC.walking = () => !!WALK || ORIG.walking();

  // DEV-ART3-c：互動（js/ui_local3d_hit.js）用的內部接口
  const X = { onBuild: [], onLayout: [], T: () => T, cur: () => CUR, scr, rectOf, figRect, mesh, phong, tx, rep, boxU, crag, standee, approach, walking: () => !!WALK, VW,
    redraw: () => { if (!CUR || !MOUNTED) return; if (S3.fx && raf) dirty = true; else draw(); } };
  window.SHL_LOCAL3D = {
    on: () => !!CUR && MOUNTED, walking: () => !!WALK,
    // 測試用：目前的場景（null＝沒有立體場景）
    state() {
      if (!CUR) return null;
      const W = CUR.W, r = (q) => q && { x: Math.round(q.x), y: Math.round(q.y), w: Math.round(q.w), h: Math.round(q.h) };
      const fc = (id) => { const b = W.boxes[id], p = scr(W, (b[0] + b[3]) / 2, b[4] * 0.45, b[5]); return [Math.round(p[0]), Math.round(p[1])]; };
      return { area: W.a, here: CUR.S.loc, view: CUR.C.town ? 'town' : 'wild', stage: MOUNTED, level: S3.level(), mood: W.mood, pc: r(CUR.pcr), tags: CUR.tags,
        blds: CUR.blds ? Object.keys(CUR.blds).map((id) => Object.assign({ id, c: fc(id) }, r(CUR.blds[id]))) : [], walk: WALK ? { u: clamp(WALK.prog / WALK.L, 0, 1), L: WALK.L } : null,
        // DEV-ART3-b：有名字的人站在哪（世界座標）、名牌（畫面座標）、畫得出來的路人幾個
        npcs: W.npcs.filter((m) => m.visible).map((m) => [Math.round(m.position.x * 100) / 100, Math.round(m.position.z * 100) / 100]), labs: CUR.labs || {}, walkers: W.walkers.filter((m) => m.visible).length, walkCap: W.A.walkCap || 0 };
    },
    _t: {
      draw, layout: () => CUR && layout(),
      // 主角挪到 (x, z)（截圖與遮擋測試用；不動規則）
      place(x, z, dir) { if (!CUR) return; const W = CUR.W; W.pc.position.set(x, 0, z); setFig(W.pc, dir || 0, 0, W.phase === 'night'); camAt(W, CUR.C.h, x, z); layout(); draw(); },
      // 主角看得到幾成：跟拿掉主角的那一張比，有差的像素＝看得到的主角；再關深度測試畫一次當分母
      vis() {
        if (!CUR) return null;
        const W = CUR.W, R = S3.renderer(), m = W.pc, w = VW >> 1, h = CUR.C.h >> 1, rt = new T.WebGLRenderTarget(w, h);
        const shot = () => { R.setRenderTarget(rt); R.render(W.scene, W.cam); const b = new Uint8Array(w * h * 4); R.readRenderTargetPixels(rt, 0, 0, w, h, b); return b; };
        const diff = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 6) n++; return n; };
        m.visible = false; const none = shot(); m.visible = true; const seen = diff(none, shot());
        m.material.depthTest = false; m.renderOrder = 999; const all = diff(none, shot());
        m.material.depthTest = true; m.renderOrder = 0; R.setRenderTarget(null); rt.dispose(); draw();
        return { seen, all, frac: all ? seen / all : 0 };
      },
      bench: (n) => S3.bench((i) => { if (CUR) { particles(CUR.W, i * 0.05); draw(); } }, n),
      worlds: () => Object.keys(WORLDS), W: () => CUR && CUR.W,
      // 剪影看得到多少：主角留著，比對剪影開／關兩張的差
      ghost() {
        if (!CUR) return null;
        const W = CUR.W, R = S3.renderer(), w = VW >> 1, h = CUR.C.h >> 1, rt = new T.WebGLRenderTarget(w, h);
        const shot = () => { R.setRenderTarget(rt); R.render(W.scene, W.cam); const b = new Uint8Array(w * h * 4); R.readRenderTargetPixels(rt, 0, 0, w, h, b); return b; };
        let n = 0; draw(); W.ghost.visible = false; const a = shot(); W.ghost.visible = true; const b = shot();
        for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 6) n++;
        R.setRenderTarget(null); rt.dispose(); draw(); return n;
      },
      // DEV-ART3-b 壓力測試（只給測試用）：鎮上街頭換成 n 個有名字的人（原本的人在前，再從名冊補不是孩子、這時在場的人）；crowd(0) 還原
      crowd(n) {
        const G = window.SHL, S = G && G.state, D0 = D(), P = S && D0.PLACES[S.loc], SP = P && window.SHL_SCENES.spots[P.plan]; if (!SP) return 0;
        if (!CROWD) CROWD = { loc: S.loc, street: P.street.slice(), sp: SP.length };
        const P0 = D0.PLACES[CROWD.loc], SP0 = window.SHL_SCENES.spots[P0.plan];
        P0.street.length = 0; CROWD.street.forEach((q) => P0.street.push(q)); SP0.length = CROWD.sp;
        if (n) {
          const NX = window.SHL_NPC, SE = window.SHL_SEASON, LW = window.SHL_LAW;
          const sk = (q) => (NX && NX.vacant && NX.vacant(q)) || (SE && !SE.present(q, S.t)) || (D0.NPCS[q].fig === 'fig_child' && LW && LW.avoid && LW.avoid());   // 跟 js/ui.js 不上街的條件一樣
          const more = Object.keys(D0.NPCS).filter((id) => !P0.street.includes(id) && D0.NPCS[id].name && D0.NPCS[id].fig !== 'fig_child' && !sk(id));
          more.slice(0, Math.max(0, n - P0.street.filter((q) => !sk(q)).length)).forEach((q) => P0.street.push(q));
          while (SP0.length < P0.street.length) SP0.push([400, 300]);
        } else CROWD = null;
        G._k.emit(); return document.querySelectorAll('.lc3 .fig[data-a=street]').length;
      },
    },
    _x: X,
  };
})();
