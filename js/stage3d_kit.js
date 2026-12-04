/* 《山海錄》DEV-ART3-i 立體場景的共用零件（只在 ?art=3；後巷先用，之後各地點直接用）。須在 js/ui_local3d.js 之後載入。
 * ・擺件（SD.PROPS，js/ui_local3d.js prop() 的外掛口）：燈籠串 lstring、牆上貼片 decal、窗紙剪影 silh、晾衣繩 line、半沉的地下室門 cellar、
 *   散攤 mstall（mat 地布／rack 木架／cart 推車／basket 背簍／covered 蓋布掀一角／tied 白天綁好）、遮光小燈 slamp、吃食攤 foodstall、鹽驢 donkey、
 *   前景的屋簷黑影 backrow、偏廈 leanto、桌 table、凳 stool、門簾 curtain、紗簾 gauze、梯 ladder、招牌 sign（圖記＋一個大字）、排水溝 gutter、碎罈 shards、骰碗 bowl；
 *   DEV-ART3-m 加：騾車 mulecart、石壘（野壇）cairn、焦樑 charbeam、塌陷口與往下的石階 sinkhole、帆布攤 tarpstall、鹽袋堆 saltbags（格式寫在各自上面）。
 *   橋 bridge（DEV-ART3-n，N12：石拱橋／木板橋，架在水面上；橋面高度 SD.BRIDGE.y）。
 *   **SD.PROPS 是全場景共用的一張表，名字不能重複**：各地點在自己的檔裡登記前先 grep 一下（合併 DEV-ART3-n 時，官道的天星騾車原本也叫 mulecart、蓋掉了這裡的，已改名 starcart）。
 *   擺件的格式都是 [種類, x, z, …]；高度照地面高低（A.levels）自動墊。
 * ・背景人（A.crowd）：[x, z, '姿勢:換色:翻面', 何時, 組, 動]；姿勢與換色見 SHL_STAND.PERSON（另有 'drag:打手換色:被架的換色' 三人一組、'beast:donkey:翻面'）。
 *   全部畫成一批（一張圖集、每個「何時」一個 mesh），腳下的淡影也併成一批；動＝[每幀毫秒, 幀數]（只換圖集上的 UV，不多畫一幀：閒置時本來每 0.1 秒就畫一次）。
 *   純畫面：不可點、不進存檔、不擲骰。
 * ・何時（when）：空白分開的幾個條件都要成立；'a|b'＝其一；'!x'＝不是。條件有：時辰 day／dusk／night／dawn、wet（下雨）、open:<建築>（照 G.isOpen）、
 *   lv0／lv1（效能等級：lv0＝沒降級才畫）；各地點可以在 SD.TAGS[擺設表] = (W, S, tag) => {…} 補自己的（後巷：pit、big、expose、hunt）。
 * ・照何時開關的擺件（A.timed）：[[何時, [擺件…]], …]，每組併成一批。
 * ・積水裡的燈影：每一盞燈（A.lights）對每一攤積水（A.puddles）算鏡像，落在水裡的就放一片加法混色的倒影（只有夜裡、黃昏，燈的主人開著才亮）。
 * ・會閃的：W.blinks（壞燈一亮一滅、魂燈微閃、地下的火星、鬥坑樓梯口的光一陣一陣）。 */
'use strict';

(function () {
  const L3 = window.SHL_LOCAL3D, X = L3 && L3._x, SD = window.SHL_STAGE3D_DATA, SS = window.SHL_STAND, S3 = window.SHL_STAGE3D;
  if (!X || !SD || !SS) return;
  const ART = SD.art;
  SD.PROPS = SD.PROPS || {};
  SD.TAGS = SD.TAGS || {};
  const P = SD.PROPS;
  const TXC = {};
  // 小畫布（快取；同一種只畫一次）
  function cv(key, w, h, draw) { if (TXC[key]) return TXC[key]; const c = ART.cnv(w, h), g = c.getContext('2d'); draw(g, w, h); return (TXC[key] = c); }
  const R = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  // 一個字畫成像素（字型畫到小畫布，再把半透明的格子收成實的：不留糊邊）
  function glyph(g, ch, x, y, sz, col) {
    const c = ART.cnv(sz, sz), q = c.getContext('2d'); q.fillStyle = '#000'; q.font = 'bold ' + Math.round(sz * 0.92) + 'px serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(ch, sz / 2, sz / 2 + 1);
    const d = q.getImageData(0, 0, sz, sz).data; g.fillStyle = col;
    for (let j = 0; j < sz; j++) for (let i = 0; i < sz; i++) if (d[(j * sz + i) * 4 + 3] > 110) g.fillRect(x + i, y + j, 1, 1);
  }
  const plane = (k, w, h, mt) => k.mesh(new k.T.PlaneGeometry(w, h), mt, false, true);

  // ================== 擺件 ==================
  // 燈籠串：[種, x, z, 頂高, 底高, 幾盞, 顏色, 大小]（一串併成一個會晃的物件）
  P.lstring = (k, p) => {
    const [, , , y0, y1, n, col, s0] = p, T = k.T, s = s0 || 1, c = col || k.pal.lantern, L = new T.Group();
    const mt = k.matC('lant:' + c, () => { const m = k.phong({ color: new T.Color(c), emissive: new T.Color(c).multiplyScalar(1.2), emissiveIntensity: 0.1 }); k.W.lampMats.push(m); return m; });
    const cap = k.matC('lantcap', () => k.phong({ color: 0x1a120c }));
    if (k.W.A.cam.ortho) {   // v2 前置（?art=3e 正交那一區）：同一份單位幾何、大小用縮放，不先併——js/ui_local3d.js instOf 把全鎮的燈籠串收成幾批 InstancedMesh
      const G = k.W.lantG || (k.W.lantG = { s: new T.BoxGeometry(0.025, 1, 0.025), b: new T.CylinderGeometry(0.13, 0.13, 0.3, 6), c: new T.BoxGeometry(0.18, 0.04, 0.18) });
      const str = k.mesh(G.s, cap, false); str.scale.y = y0 - y1 + 0.2; str.position.y = -(y0 - y1) / 2 + 0.1; L.add(str);
      for (let i = 0; i < n; i++) { const y = -(y0 - y1) * (n > 1 ? i / (n - 1) : 0) - 0.2 * s, b = k.mesh(G.b, mt, false); b.scale.setScalar(s); b.position.y = y; L.add(b); const t = k.mesh(G.c, cap, false); t.scale.setScalar(s); t.position.y = y + 0.17 * s; L.add(t); }
      L.position.set(0, y0, 0); L.userData.live = 1; k.G.add(L); k.W.lanterns.push(L); return;
    }
    const str = k.mesh(new T.BoxGeometry(0.025, y0 - y1 + 0.2, 0.025), cap, false); str.position.y = -(y0 - y1) / 2 + 0.1; L.add(str);
    for (let i = 0; i < n; i++) { const y = -(y0 - y1) * (n > 1 ? i / (n - 1) : 0) - 0.2 * s, b = k.mesh(new T.CylinderGeometry(0.13 * s, 0.13 * s, 0.3 * s, 6), mt, false); b.position.y = y; L.add(b); const t = k.mesh(new T.BoxGeometry(0.18 * s, 0.04 * s, 0.18 * s), cap, false); t.position.y = y + 0.17 * s; L.add(t); }
    const Lb = X.bake ? X.bake(L) : L; Lb.position.set(0, y0, 0); Lb.userData.live = 1; k.G.add(Lb); k.W.lanterns.push(Lb);
  };
  // 牆上貼片：[種, x, z, 離地高, 樣子, 轉向, 寬, 高]；樣子 water 三道水紋、wanted 通緝告示（字是看不清的墨塊）、torn 撕一半的、mech 機關手鐵牌、oil 地上的油漬、paper 踩爛的燈籠紙（後兩種平躺在地上）
  const DECAL = {
    water: (g) => { R(g, 0, 0, 16, 16, 'rgba(0,0,0,0)'); for (let r = 0; r < 3; r++) for (let x = 1; x < 15; x++) { const y = 4 + r * 4 + Math.round(Math.sin(x * 0.9) * 1.2); R(g, x, y, 1, 1, '#1c2c3c'); R(g, x, y + 1, 1, 1, '#2e4a62'); } },
    wanted: (g) => { R(g, 0, 0, 12, 16, '#c9b893'); R(g, 0, 15, 12, 1, '#8a7a5a'); R(g, 3, 1, 6, 2, '#2b2723'); R(g, 3, 4, 6, 5, '#6e6250'); R(g, 4, 5, 4, 3, '#4b4640'); for (let y = 10; y < 15; y += 2) R(g, 2, y, 4 + (y % 3), 1, '#3a342c'); R(g, 9, 11, 2, 2, '#8c2230'); },
    torn: (g) => { R(g, 0, 0, 12, 16, '#bfae88'); R(g, 3, 1, 6, 2, '#2b2723'); for (let y = 4; y < 9; y += 2) R(g, 2, y, 6, 1, '#4b4640'); for (let x = 0; x < 12; x++) { const cut = 8 + ((x * 7) % 5); for (let y = cut; y < 16; y++) R(g, x, y, 1, 1, 'rgba(0,0,0,0)'); g.clearRect(x, cut, 1, 16 - cut); } },
    mech: (g) => { R(g, 0, 0, 14, 14, '#3a3c40'); R(g, 0, 0, 14, 1, '#6a6e74'); R(g, 0, 13, 14, 1, '#1c1e22'); [[1, 1], [12, 1], [1, 12], [12, 12]].forEach(([x, y]) => R(g, x, y, 1, 1, '#9a9ea4'));
      R(g, 4, 9, 6, 3, '#b8a070'); [4, 6, 8].forEach((x) => R(g, x, 4, 1, 5, '#d8c090')); R(g, 10, 6, 1, 4, '#d8c090'); R(g, 4, 8, 7, 1, '#6a5a3a'); R(g, 6, 10, 2, 1, '#3a3c40'); },
    oil: (g) => { for (let j = 0; j < 16; j++) for (let i = 0; i < 24; i++) { const d = Math.hypot((i - 12) / 12, (j - 8) / 7) + Math.sin(i * 1.7 + j) * 0.12; if (d < 1) R(g, i, j, 1, 1, d > 0.8 ? 'rgba(20,16,12,.55)' : 'rgba(12,10,8,.75)'); } R(g, 8, 6, 5, 1, 'rgba(120,110,160,.35)'); },
    roster: (g) => { R(g, 0, 0, 12, 16, '#d0c4a4'); R(g, 0, 15, 12, 1, '#8a7a5a'); R(g, 0, 0, 12, 1, '#a89a7a'); for (let x = 1; x < 11; x += 2) for (let y = 2; y < 14; y++) if ((x * 3 + y * 5) % 7) R(g, x, y, 1, 1, (x + y) % 3 ? '#3a342c' : '#5a5044'); R(g, 10, 1, 1, 2, '#8c2230'); },   // DEV-ART3-l 名冊：一行行直寫的名字（看不清的墨點）
    paper: (g) => { const c = ['#a8332a', '#c23a2a', '#6e2018']; for (let i = 0; i < 26; i++) { const x = (i * 7) % 20 + 2, y = (i * 5) % 12 + 2; R(g, x, y, 2 + (i % 3), 1 + (i % 2), c[i % 3]); } R(g, 9, 5, 6, 1, '#1a120c'); R(g, 11, 4, 1, 4, '#1a120c'); },
  };
  P.decal = (k, p) => {
    const [, , , y, kind, rot, w, h] = p, flat = kind === 'oil' || kind === 'paper', sz = { water: [16, 16], wanted: [12, 16], torn: [12, 16], roster: [12, 16], mech: [14, 14], oil: [24, 16], paper: [24, 16] }[kind] || [12, 16];
    const c = cv('decal:' + kind, sz[0], sz[1], DECAL[kind] || DECAL.wanted), mt = k.matC('decal:' + kind, () => k.phong({ map: k.tx(c), alphaTest: 0.3, transparent: flat, depthWrite: !flat, side: k.T.DoubleSide }));
    const m = plane(k, w || sz[0] / 16, h || sz[1] / 16, mt); m.castShadow = false;
    if (flat) { m.rotation.x = -Math.PI / 2; m.rotation.z = rot || 0; m.position.set(0, 0.018, 0); m.renderOrder = 1; } else { m.rotation.y = rot || 0; m.position.set(0, y, 0); }
    k.G.add(m);
  };
  // 窗紙剪影：[種, x, z, 離地高, 樣子, 寬, 高, 轉向, 主人]；樣子 drink 坐著舉杯、pipa 抱琵琶、peek 探頭往下看。夜裡（主人開著）窗紙亮、剪影黑；白天只是一片舊窗紙
  const SIL = {
    drink: (g) => { R(g, 6, 5, 4, 4, '#1a120c'); R(g, 5, 9, 6, 7, '#1a120c'); R(g, 4, 12, 9, 4, '#1a120c'); R(g, 10, 7, 3, 1, '#1a120c'); R(g, 12, 5, 2, 3, '#1a120c'); R(g, 17, 6, 4, 4, '#1a120c'); R(g, 16, 10, 6, 6, '#1a120c'); R(g, 15, 12, 8, 4, '#1a120c'); R(g, 14, 9, 3, 1, '#1a120c'); },
    pipa: (g) => { R(g, 9, 3, 4, 4, '#1a120c'); R(g, 10, 1, 2, 2, '#1a120c'); R(g, 8, 7, 6, 9, '#1a120c'); R(g, 6, 12, 10, 4, '#1a120c'); R(g, 13, 8, 4, 5, '#2a1a10'); R(g, 15, 4, 1, 5, '#1a120c'); R(g, 16, 3, 2, 1, '#1a120c'); },
    peek: (g) => { R(g, 8, 9, 5, 5, '#1a120c'); R(g, 7, 14, 8, 2, '#1a120c'); R(g, 7, 8, 7, 1, '#1a120c'); R(g, 12, 12, 2, 1, '#1a120c'); },
  };
  P.silh = (k, p) => {
    const [, , , y, kind, w, h, rot, owner] = p, T = k.T;
    const paper = cv('paper', 22, 16, (g) => { R(g, 0, 0, 22, 16, '#6a5a44'); for (let x = 0; x < 22; x += 5) R(g, x, 0, 1, 16, '#2a2018'); for (let yy = 0; yy < 16; yy += 5) R(g, 0, yy, 22, 1, '#2a2018'); });
    const lit = cv('silh:' + kind, 22, 16, (g) => { R(g, 0, 0, 22, 16, '#f0b860'); R(g, 2, 2, 18, 12, '#ffd890'); (SIL[kind] || SIL.drink)(g); for (let x = 0; x < 22; x += 5) R(g, x, 0, 1, 16, '#3a2414'); for (let yy = 0; yy < 16; yy += 5) R(g, 0, yy, 22, 1, '#3a2414'); });
    const mt = k.matC('silh:' + kind, () => { const m = k.phong({ map: k.tx(paper), emissiveMap: k.tx(lit), emissive: new T.Color(0xffffff), emissiveIntensity: 0 }); return m; });
    (k.W.glows = k.W.glows || []).push({ mt, owner, k: { night: 1, dusk: 0.35 } });
    const m = plane(k, w || 1.1, h || 0.8, mt); m.position.set(0, y, 0); m.rotation.y = rot || 0; k.G.add(m);
  };
  // 晾衣繩：[種, x, z, 高, x2, z2, 高2, 衣服幾件]（x、z 是起點；衣服只在白天的那一組放）
  P.line = (k, p) => {
    const [, x, z, y, x2, z2, y2, n] = p, T = k.T, rope = k.matC('rope', () => k.phong({ color: 0x3a3026 }));
    k.beam(k.G, [0, y, 0], [x2 - x, y2, z2 - z], 0.025, 0.025, rope, false);
    const cols = ['#8a8270', '#5e6a72', '#a89a7a', '#6e4a3a', '#c6bfb1'];
    for (let i = 0; i < (n || 0); i++) {
      const f = (i + 0.7) / (n + 0.4), cx = (x2 - x) * f, cz = (z2 - z) * f, cy = y + (y2 - y) * f - Math.sin(Math.PI * f) * 0.25, cl = cols[i % cols.length];
      const c = cv('cloth:' + i % 5, 8, 10, (g) => { R(g, 0, 0, 8, 10, cl); R(g, 0, 0, 8, 1, '#2a2420'); R(g, 1, 3, 1, 7, 'rgba(0,0,0,.18)'); R(g, 6, 2, 1, 8, 'rgba(255,255,255,.12)'); if (i % 2) g.clearRect(0, 8, 3, 2); });
      const m = plane(k, 0.5, 0.62, k.matC('cloth:' + i % 5, () => k.phong({ map: k.tx(c), alphaTest: 0.5, side: T.DoubleSide }))); m.position.set(cx, cy - 0.3, cz); m.rotation.y = Math.atan2(-(z2 - z), x2 - x); m.castShadow = true; k.G.add(m);
    }
  };
  // 半沉的地下室門：[種, x, z, 寬, 深]：往下的石階（一級比一級暗）、兩邊矮欄、底下一道鐵柵門、旁邊地窗透白冷的光（夜裡）
  P.cellar = (k, p) => {
    const [, , , w0, d0] = p, T = k.T, w = w0 || 1.1, d = d0 || 1.4, st = k.matC('cellst', () => k.phong({ map: k.rep('stone') }));
    const hole = k.mesh(new T.PlaneGeometry(w, d), k.matC('cellhole', () => new T.MeshBasicMaterial({ color: 0x050506 })), false, false); hole.rotation.x = -Math.PI / 2; hole.position.set(0, 0.012, 0); k.G.add(hole);
    for (let i = 0; i < 4; i++) { const m = k.mesh(new T.BoxGeometry(w - 0.1, 0.04, d / 5), k.matC('cellstep' + i, () => k.phong({ color: new T.Color(0x6a6a70).multiplyScalar(1 - i * 0.22) })), false, true); m.position.set(0, 0.02, d / 2 - d / 5 * (i + 0.5)); k.G.add(m); }
    [-1, 1].forEach((sx) => k.blk(k.G, 0.16, 0.34, d + 0.1, sx * (w / 2 + 0.08), 0.17, 0, st));
    k.blk(k.G, w + 0.32, 0.34, 0.16, 0, 0.17, -d / 2 - 0.08, st);
    const gr = cv('grate', 12, 12, (g) => { R(g, 0, 0, 12, 12, '#0a0a0c'); for (let x = 1; x < 12; x += 3) R(g, x, 0, 1, 12, '#4a4e54'); R(g, 0, 2, 12, 1, '#4a4e54'); R(g, 0, 9, 12, 1, '#4a4e54'); });
    const gm = k.mesh(new T.PlaneGeometry(w - 0.1, 0.7), k.matC('grate', () => k.phong({ map: k.tx(gr) })), false, true); gm.position.set(0, 0.2, -d / 2 + 0.02); k.G.add(gm);
    const wm = k.matC('cellwin', () => { const m = k.phong({ color: 0x223040, emissive: new T.Color(0xc8e4ff), emissiveIntensity: 0 }); (k.W.glows = k.W.glows || []).push({ mt: m, k: { night: 1, dusk: 0.6, day: 0.15, dawn: 0.3 } }); return m; });
    const win = k.mesh(new T.BoxGeometry(0.6, 0.16, 0.04), wm, false, false); win.position.set(w / 2 + 0.55, 0.1, -d / 2 - 0.2); k.G.add(win);
    const sp = k.matC('spark', () => { const m = new T.MeshBasicMaterial({ color: 0xa8d0ff, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false }); (k.W.blinks = k.W.blinks || []).push({ m, kind: 'spark' }); return m; });
    const s = new T.Mesh(new T.PlaneGeometry(0.5, 0.5), sp); s.position.set(w / 2 + 0.55, 0.16, -d / 2 - 0.16); s.userData.o3ov = 1; s.userData.live = 1; k.G.add(s);
  };
  // 遮光小燈：[種, x, z, 高, 顏色]（只照下面的貨：一個帶罩的小燈盒）
  P.slamp = (k, p) => {
    const [, , , y, col] = p, T = k.T, c = col || '#e0a840';
    const mt = k.matC('slamp:' + c, () => { const m = k.phong({ color: new T.Color(c), emissive: new T.Color(c), emissiveIntensity: 0.1 }); k.W.lampMats.push(m); return m; });
    k.blk(k.G, 0.16, 0.14, 0.16, 0, (y || 0.9) + 0.07, 0, mt, false);
    k.blk(k.G, 0.3, 0.04, 0.3, 0, (y || 0.9) + 0.16, 0, k.dark, false);
  };
  // 散攤：[種, x, z, 樣子, 轉向]；每攤自己的樣子＋一盞遮光小燈（tied＝白天綁好的，沒有燈）
  const GOODS = ['#7a5a3a', '#5e6a72', '#8a3a2a', '#a89a6a', '#3a4a3a', '#6a4a6a'];
  function goods(k, n, x0, z0, w, d, y, seed) {
    const r = ART.rng(seed || 3);
    for (let i = 0; i < n; i++) { const s = 0.12 + r() * 0.12, c = GOODS[Math.floor(r() * GOODS.length)], m = k.mesh(r() < 0.5 ? new k.T.BoxGeometry(s * 1.4, s, s) : new k.T.CylinderGeometry(s * 0.5, s * 0.6, s * 1.2, 6), k.matC('good:' + c, () => k.phong({ color: new k.T.Color(c) })), false, true); m.position.set(x0 + (r() - 0.5) * w, y + s / 2, z0 + (r() - 0.5) * d); m.rotation.y = r() * 3; k.G.add(m); }
  }
  P.mstall = (k, p, seed) => {
    const [, , , kind, rot] = p, T = k.T, cloth = (c) => k.matC('cloth:' + c, () => k.phong({ color: new T.Color(c), side: T.DoubleSide }));
    const G0 = k.G, G = new T.Group(); G.rotation.y = rot || 0; G0.add(G); k = Object.assign({}, k, { G });
    if (kind === 'mat') { const m = plane(k, 1.4, 1.0, cloth('#3a3226')); m.rotation.x = -Math.PI / 2; m.position.y = 0.02; G.add(m); goods(k, 7, 0, 0, 1.1, 0.7, 0.02, seed); P.slamp(k, [0, 0, 0, 0.05, '#e0a840']); G.children[G.children.length - 2].position.set(0.55, 0.12, -0.35); G.children[G.children.length - 1].position.set(0.55, 0.21, -0.35); }
    else if (kind === 'rack') { [[-0.6, -0.25], [0.6, -0.25], [-0.6, 0.25], [0.6, 0.25]].forEach(([a, b]) => k.blk(G, 0.07, 1.1, 0.07, a, 0.55, b, k.wood)); [0.45, 0.85].forEach((y) => k.blk(G, 1.3, 0.05, 0.55, 0, y, 0, k.wood)); goods(k, 5, 0, 0, 1.0, 0.4, 0.475, seed); goods(k, 4, 0, 0, 1.0, 0.4, 0.875, seed + 1); P.slamp(k, [0, 0, 0, 1.15]); }
    else if (kind === 'cart') { k.blk(G, 1.3, 0.3, 0.75, 0, 0.55, 0, k.wood); [-0.42, 0.42].forEach((b) => { const w = k.mesh(new T.CylinderGeometry(0.3, 0.3, 0.06, 10), k.dark); w.rotation.x = Math.PI / 2; w.position.set(0, 0.3, b); G.add(w); }); k.blk(G, 0.9, 0.05, 0.05, 1.05, 0.55, 0.3, k.wood).rotation.z = 0.25; k.blk(G, 0.9, 0.05, 0.05, 1.05, 0.55, -0.3, k.wood).rotation.z = 0.25; goods(k, 6, 0, 0, 1.0, 0.5, 0.7, seed); P.slamp(k, [0, 0, 0, 0.95]); G.children[G.children.length - 2].position.x = -0.5; G.children[G.children.length - 1].position.x = -0.5; }
    else if (kind === 'basket') { const b = k.mesh(new T.CylinderGeometry(0.28, 0.2, 0.6, 8), k.matC('basket', () => k.phong({ map: k.rep('thatchroll') }))); b.position.set(-0.4, 0.3, -0.1); G.add(b); const m = plane(k, 0.9, 0.7, cloth('#4a3e2c')); m.rotation.x = -Math.PI / 2; m.position.set(0.25, 0.02, 0.1); G.add(m); goods(k, 5, 0.25, 0.1, 0.7, 0.5, 0.02, seed); P.slamp(k, [0, 0, 0, 0.05]); G.children[G.children.length - 2].position.set(0.55, 0.12, -0.25); G.children[G.children.length - 1].position.set(0.55, 0.21, -0.25); }
    else if (kind === 'covered' || kind === 'tied') {
      goods(k, 4, 0, 0, 0.8, 0.5, 0.02, seed); k.blk(G, 1.1, 0.5, 0.7, 0, 0.25, 0, k.wood); const c = k.mesh(new T.BoxGeometry(1.2, 0.12, 0.8), cloth(kind === 'tied' ? '#3e3a30' : '#4a2a22')); c.position.y = 0.55; G.add(c); k.blk(G, 1.22, 0.4, 0.04, 0, 0.32, 0.4, cloth(kind === 'tied' ? '#3e3a30' : '#4a2a22'), false);
      if (kind === 'covered') { const f = plane(k, 0.6, 0.5, cloth('#4a2a22')); f.position.set(0.45, 0.55, 0.3); f.rotation.set(-0.9, 0.4, 0.2); G.add(f); goods(k, 3, 0.5, 0.35, 0.4, 0.2, 0.02, seed + 2); P.slamp(k, [0, 0, 0, 0.05]); G.children[G.children.length - 2].position.set(-0.6, 0.12, 0.35); G.children[G.children.length - 1].position.set(-0.6, 0.21, 0.35); }
      else [-0.3, 0.3].forEach((x) => k.blk(G, 0.04, 0.5, 1.0, x, 0.25, 0, k.matC('rope', () => k.phong({ color: 0x3a3026 })), false));
    }
  };
  // 吃食攤：[種, x, z, 轉向, 布招的字]：磚灶（火口）、一疊蒸籠、湯鍋、長凳、布招
  P.foodstall = (k, p) => {
    const [, , , rot, txt] = p, T = k.T, G = new T.Group(); G.rotation.y = rot || 0; k.G.add(G);
    k.blk(G, 1.1, 0.75, 0.75, 0, 0.375, 0, k.matC('stbrick', () => k.phong({ map: k.rep('brick') })));
    const fm = k.matC('stfire', () => { const m = k.phong({ color: 0x3a1408, emissive: new T.Color(0xff6a20), emissiveIntensity: 1 }); k.W.fires.push(m); return m; });
    k.blk(G, 0.4, 0.22, 0.04, -0.2, 0.25, 0.38, fm, false);
    const bm = k.matC('steamer', () => k.phong({ map: k.rep('thatchroll'), color: 0xd8c8a0 }));
    [0, 1, 2].forEach((i) => { const m = k.mesh(k.cylU(0.3, 0.3, 0.16, 10), bm); m.position.set(0.22, 0.83 + i * 0.17, 0); G.add(m); });
    const lid = k.mesh(new T.ConeGeometry(0.31, 0.12, 10), bm); lid.position.set(0.22, 1.37, 0); G.add(lid);
    const pot = k.mesh(new T.CylinderGeometry(0.24, 0.2, 0.22, 8), k.matC('pot', () => k.phong({ color: 0x2a2c30, specular: 0x444444, shininess: 25 }))); pot.position.set(-0.28, 0.86, 0); G.add(pot);
    [[-1.4, 0.2], [0.2, 1.1]].forEach(([x, z], i) => { const b = k.blk(G, 1.1, 0.07, 0.3, x, 0.36, z, k.wood); b.rotation.y = i ? 0 : Math.PI / 2; [-0.45, 0.45].forEach((o) => k.blk(G, 0.06, 0.36, 0.26, x + (i ? o : 0), 0.18, z + (i ? 0 : o), k.wood)); });
    k.blk(G, 0.06, 2.2, 0.06, 0.62, 1.1, -0.3, k.dark);
    const c = cv('fsign:' + (txt || ''), 10, 26, (g) => { R(g, 0, 0, 10, 26, '#d8cdb5'); R(g, 0, 0, 10, 1, '#5a4a3a'); R(g, 0, 25, 10, 1, '#8a7a5a'); String(txt || '').split('').forEach((ch, i) => glyph(g, ch, 1, 1 + i * 8, 8, '#2b1a10')); });
    const s = plane(k, 0.42, 1.1, k.matC('fsign:' + (txt || ''), () => k.phong({ map: k.tx(c), side: T.DoubleSide }))); s.position.set(0.88, 1.55, -0.3); s.castShadow = true; G.add(s);
  };
  // 鹽驢：[種, x, z, 翻面]（立牌）
  P.donkey = (k, p) => { const m = k.standee(SS.animal('donkey', !!p[3]), 1.9, 1.27, k.tilt); k.G.add(m); };
  // 前景：主街那排房子的後背，只露屋簷與牆頂的黑影：[種, x, z, 長, 高]（以 x 為中，沿 x 排一串高矮不一的屋）
  P.backrow = (k, p) => {
    const [, , , L, h] = p, T = k.T, wm = k.matC('backw', () => k.phong({ color: 0x1c1e22 })), rm = k.matC('backr', () => k.phong({ color: 0x14161a, side: T.DoubleSide })), r = ART.rng(7);
    for (let x = -L / 2; x < L / 2;) { const w = 2.4 + r() * 1.8, hh = h * (0.8 + r() * 0.4), cx = x + w / 2; k.blk(k.G, w - 0.1, hh, 1.4, cx, hh / 2, 0.5, wm);
      [-1, 1].forEach((s) => { const sl = k.mesh(new T.BoxGeometry(w + 0.3, 0.08, 1.1), rm); sl.position.set(cx, hh + 0.28, 0.5 + s * 0.48); sl.rotation.x = s * 0.55; k.G.add(sl); }); x += w; }
  };
  // 偏廈：[種, x, z, 寬, 深, 高]：板頂往巷子那邊斜下來、兩根柱
  P.leanto = (k, p) => {
    const [, , , w, d, h] = p, T = k.T;
    k.blk(k.G, w, h, 0.12, 0, h / 2, d / 2, k.matC('ltwall', () => k.phong({ map: k.rep('timber') })));
    [-1, 1].forEach((s) => k.blk(k.G, 0.1, h * 0.7, 0.1, s * (w / 2 - 0.1), h * 0.35, -d / 2 + 0.05, k.wood));
    const rf = k.mesh(new T.BoxGeometry(w + 0.3, 0.06, d + 0.4), k.matC('ltroof', () => k.phong({ map: k.tx(ART.roofTex('plank', k.pal, 40, 24, 5)) }))); rf.position.set(0, h * 0.85, 0); rf.rotation.x = -0.32; k.G.add(rf);
  };
  P.table = (k, p) => { const [, , , w, d, h] = p; k.blk(k.G, w || 1.0, 0.07, d || 0.55, 0, h || 0.7, 0, k.wood); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => k.blk(k.G, 0.06, h || 0.7, 0.06, a * ((w || 1) / 2 - 0.06), (h || 0.7) / 2, b * ((d || 0.55) / 2 - 0.05), k.wood)); };
  P.stool = (k) => { k.blk(k.G, 0.4, 0.06, 0.3, 0, 0.34, 0, k.wood); [-0.15, 0.15].forEach((a) => k.blk(k.G, 0.05, 0.34, 0.24, a, 0.17, 0, k.wood)); };
  // 門簾：[種, x, z, 離地高, 寬, 高, 顏色, 縫裡透光]
  P.curtain = (k, p) => {
    const [, , , y, w, h, col, glow] = p, T = k.T;
    const c = cv('curt:' + col + glow, 16, 20, (g) => { R(g, 0, 0, 16, 20, col); for (let x = 0; x < 16; x += 4) R(g, x, 0, 1, 20, 'rgba(0,0,0,.25)'); R(g, 0, 0, 16, 2, 'rgba(0,0,0,.35)'); if (glow) { g.clearRect(7, 3, 2, 17); } });
    const m = plane(k, w, h, k.matC('curt:' + col + glow, () => k.phong({ map: k.tx(c), alphaTest: 0.5, side: T.DoubleSide }))); m.position.set(0, y + h / 2, 0); k.G.add(m);
    if (glow) { const gm = k.matC('slit', () => { const m2 = k.phong({ color: 0x2a1a08, emissive: new T.Color(0xffc060), emissiveIntensity: 0 }); (k.W.glows = k.W.glows || []).push({ mt: m2, owner: glow, k: { night: 1.2, dusk: 0.4 } }); return m2; }); const s = plane(k, w * 0.16, h * 0.85, gm); s.position.set(0, y + h * 0.43, -0.03); k.G.add(s); }
  };
  // 紗簾：[種, x, z, 離地高, 寬, 高, 主人]：半透的暖光（夜裡）
  P.gauze = (k, p) => {
    const [, , , y, w, h, owner] = p, T = k.T;
    // DEV-ART3-l：紗上有一道道垂下的褶子、下緣一排流蘇，夜裡更透亮（遠看也認得出是簾子）
    const c = cv('gauze', 16, 16, (g) => { for (let x = 0; x < 16; x++) R(g, x, 0, 1, 14, x % 4 === 0 ? 'rgba(255,255,255,1)' : x % 4 === 2 ? 'rgba(255,230,200,.55)' : 'rgba(255,240,220,.75)'); R(g, 0, 0, 16, 1, '#fff'); for (let x = 0; x < 16; x += 2) R(g, x, 14, 1, 2, '#fff'); });
    const mt = k.matC('gauze', () => { const m = new T.MeshBasicMaterial({ map: k.tx(c, true), color: 0xffb878, transparent: true, opacity: 0.2, depthWrite: false, side: T.DoubleSide }); m.map.repeat.set(3, 1); (k.W.glows = k.W.glows || []).push({ mt: m, owner, basic: [0.24, 0.8] }); return m; });
    const m = new T.Mesh(new T.PlaneGeometry(w, h), mt); m.position.set(0, y + h / 2, 0); m.renderOrder = 2; m.userData.o3ov = 1; k.G.add(m);
  };
  // 梯：[種, x, z, 高, 往後靠]
  P.ladder = (k, p) => { const [, , , h, lean] = p, G = new k.T.Group(); G.rotation.x = -(lean || 0.25); k.G.add(G); [-0.22, 0.22].forEach((a) => k.blk(G, 0.06, h, 0.06, a, h / 2, 0, k.wood)); for (let y = 0.3; y < h; y += 0.32) k.blk(G, 0.44, 0.04, 0.04, 0, y, 0, k.wood); };
  // 招牌：[種, x, z, 離地高, 字, 底色, 轉向, 直的, 放大]：一塊木匾（或直幅的布），一個大字（或兩三個字直寫）。
  // DEV-ART3-l：字另外自己發一點光（燈照過來也不被染糊、暗處也讀得出）；放大＝整塊匾放大（後巷 1.5）
  P.sign = (k, p) => {
    const [, , , y, txt, col, rot, vert, sc0] = p, T = k.T, n = String(txt).length, G = 14, w = vert ? G + 4 : 8 + G * n, h = vert ? 4 + G * n : G + 4, sc = sc0 || 1;
    const c = cv('sign:' + txt + col + (vert ? 1 : 0), w, h, (g) => { R(g, 0, 0, w, h, '#1a120c'); R(g, 1, 1, w - 2, h - 2, col || '#2a1e16'); R(g, 1, 1, w - 2, 1, 'rgba(255,255,255,.15)'); String(txt).split('').forEach((ch, i) => vert ? glyph(g, ch, 2, 2 + i * G, G, '#f0dca0') : glyph(g, ch, 4 + i * G, 2, G, '#f0dca0')); });
    const e = cv('signe:' + txt + (vert ? 1 : 0), w, h, (g) => { R(g, 0, 0, w, h, '#000'); String(txt).split('').forEach((ch, i) => vert ? glyph(g, ch, 2, 2 + i * G, G, '#4a4030') : glyph(g, ch, 4 + i * G, 2, G, '#4a4030')); });
    const m = k.mesh(new T.BoxGeometry(w / 16 * sc, h / 16 * sc, 0.05), [k.wood, k.wood, k.wood, k.wood, k.matC('sign:' + txt + col, () => k.phong({ map: k.tx(c), emissiveMap: k.tx(e), emissive: new T.Color(0xffffff), emissiveIntensity: 1 })), k.wood], true, true); m.position.set(0, y, 0); m.rotation.y = rot || 0; k.G.add(m);
  };
  // 排水溝：[種, x2, z2]（從 x、z 到 x2、z2 一道暗的水槽、兩邊壓邊石）
  P.gutter = (k, p) => {
    const [, x, z, x2, z2] = p, T = k.T, L = Math.hypot(x2 - x, z2 - z), a = Math.atan2(z2 - z, x2 - x);
    const G = new T.Group(); G.rotation.y = -a; k.G.add(G);
    const w = k.mesh(new T.PlaneGeometry(L, 0.3), k.matC('gutw', () => k.phong({ color: 0x0c1014, specular: 0x8090a0, shininess: 60 })), false, true); w.rotation.x = -Math.PI / 2; w.position.set(L / 2, 0.016, 0); G.add(w);
    [-0.19, 0.19].forEach((o) => k.blk(G, L, 0.05, 0.08, L / 2, 0.025, o, k.matC('gute', () => k.phong({ map: k.rep('stone') })), false));
  };
  // 碎罈：[種, x, z]；骰碗：[種, x, z, 翻倒]
  P.shards = (k, p, seed) => { const r = ART.rng(seed + 9), m = k.matC('shard', () => k.phong({ color: 0x4a3426, flatShading: true })); for (let i = 0; i < 6; i++) { const s = k.mesh(new k.T.CylinderGeometry(0.12, 0.16, 0.12, 5, 1, true, 0, 1.6 + r()), m, false); s.position.set((r() - 0.5) * 0.7, 0.05, (r() - 0.5) * 0.5); s.rotation.set(r() * 3, r() * 3, r() * 3); k.G.add(s); } };
  // N12 橋（DEV-ART3-n）：[種, x, z, 長, 寬, 拱高, 轉向, 樣子]；樣子 stone 石拱橋（拱圈、欄板、橋墩伸進水裡）／wood 木板橋（橋樁、扶欄）。
  //   橋面沿本地 x（轉向＝繞 y 轉）；兩頭落在原本的地面高度（0），中間拱起；放在水槽上也一樣（不跟著槽底往下沉）。橋面的高度給背景人、會走的東西用：SD.BRIDGE.y(p, x, z)
  const bridgeY = (L, r, u) => r * (1 - Math.min(1, (2 * u / L) * (2 * u / L))) + 0.12;
  P.bridge = (k, p) => {
    const [, x0, z0, L0, W0, r0, rot, look] = p, T = k.T, L = L0 || 6, Wd = W0 || 2, r = r0 === undefined ? 0.8 : r0, wood = look === 'wood', G = new T.Group(); G.rotation.y = rot || 0; k.G.add(G);
    k.G.position.y = -(X.hAt ? X.hAt(k.W, x0, z0) : 0);   // prop() 之後會墊上中心那一點的地面（槽底）：先扣掉，兩頭才貼在岸上
    const st = wood ? k.wood : k.matC('brstone', () => k.phong({ map: k.rep('ashlar') })), cap = wood ? k.dark : k.matC('brcap', () => k.phong({ map: k.rep('stone') })), n = 10;
    for (let i = 0; i < n; i++) {   // 橋面：一段段順著拱
      const u0 = -L / 2 + L * i / n, u1 = u0 + L / n, y0 = bridgeY(L, r, u0), y1 = bridgeY(L, r, u1), m = k.mesh(new T.BoxGeometry(Math.hypot(u1 - u0, y1 - y0) + 0.02, 0.2, Wd), st);
      m.position.set((u0 + u1) / 2, (y0 + y1) / 2 - 0.1, 0); m.rotation.z = Math.atan2(y1 - y0, u1 - u0); G.add(m);
      [-1, 1].forEach((s) => {   // 欄板（石）／扶欄（木）
        if (wood) { if (i % 2 === 0) k.blk(G, 0.08, 0.7, 0.08, u0 + 0.05, y0 + 0.35, s * (Wd / 2 - 0.05), k.dark); const b = k.mesh(new T.BoxGeometry(Math.hypot(u1 - u0, y1 - y0) + 0.02, 0.06, 0.06), k.wood); b.position.set((u0 + u1) / 2, (y0 + y1) / 2 + 0.62, s * (Wd / 2 - 0.05)); b.rotation.z = m.rotation.z; G.add(b); }
        else { const b = k.mesh(new T.BoxGeometry(Math.hypot(u1 - u0, y1 - y0) + 0.02, 0.36, 0.16), cap); b.position.set((u0 + u1) / 2, (y0 + y1) / 2 + 0.18, s * (Wd / 2 - 0.08)); b.rotation.z = m.rotation.z; G.add(b); if (i % 2 === 0) k.blk(G, 0.2, 0.5, 0.22, u0, y0 + 0.25, s * (Wd / 2 - 0.08), cap); }
      });
    }
    if (wood) [-L * 0.3, 0, L * 0.3].forEach((u) => [-1, 1].forEach((s) => k.blk(G, 0.14, bridgeY(L, r, u) + 1.2, 0.14, u, (bridgeY(L, r, u) - 1.2) / 2, s * (Wd / 2 - 0.15), k.dark)));   // 橋樁插進水裡
    else {
      const ar = L * 0.28, ah = Math.max(0.3, r * 0.75);   // 拱圈：橋身兩側的牆在拱洞那一段只到拱頂；兩頭往下伸進岸裡
      for (let i = 0; i < 14; i++) {
        const u0 = -L / 2 + L * i / 14, u1 = u0 + L / 14, um = (u0 + u1) / 2, top = bridgeY(L, r, um) - 0.2, inA = Math.abs(um) < ar, bot = inA ? ah * Math.sqrt(1 - (um / ar) * (um / ar)) - 0.15 : -1.1;
        if (top > bot) [-1, 1].forEach((s) => k.blk(G, u1 - u0 + 0.01, top - bot, 0.14, um, (top + bot) / 2, s * (Wd / 2 - 0.07), st));
      }
      [-1, 1].forEach((s) => { const a = k.mesh(new T.TorusGeometry(ar, 0.1, 4, 14, Math.PI), cap); a.scale.y = (ah + 0.05) / ar; a.position.set(0, -0.15, s * (Wd / 2 + 0.01)); G.add(a); });
      [-1, 1].forEach((s) => k.blk(G, 0.5, 0.7, Wd + 0.3, s * (L / 2 - 0.2), 0.1, 0, cap));   // 橋頭的壓邊石
    }
  };
  SD.BRIDGE = { y: (p, x, z) => { const [, x0, z0, L0, W0, r0, rot] = p, L = L0 || 6, c = Math.cos(rot || 0), s = Math.sin(rot || 0), dx = x - x0, dz = z - z0, u = dx * c - dz * s, v = dx * s + dz * c; return Math.abs(u) <= L / 2 && Math.abs(v) <= (W0 || 2) / 2 ? bridgeY(L, r0 === undefined ? 0.8 : r0, u) : null; } };
  P.bowl = (k, p) => { const T = k.T, b = k.mesh(new T.SphereGeometry(0.16, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), k.matC('bowl', () => k.phong({ color: 0x6a4a34, side: T.DoubleSide })), false); b.position.y = p[3] ? 0.0 : 0.15; b.rotation.x = p[3] ? 0 : Math.PI; k.G.add(b);
    const dm = k.matC('die', () => k.phong({ color: 0xe8e0cc })); [[0.25, 0.1], [0.32, -0.12], [-0.28, 0.16]].forEach(([a, c]) => k.blk(k.G, 0.07, 0.07, 0.07, a, 0.035, c, dm, false)); };

  // ---- DEV-ART3-m（H 包：暗路四點與動態地點）加的通用擺件 ----
  const sub = (k, rot) => { const G = new k.T.Group(); G.rotation.y = rot || 0; k.G.add(G); return G; };
  const burlap = (k) => k.matC('burlap', () => k.phong({ color: 0x9a8058, flatShading: true }));
  // 騾車：[種, x, z, 轉向, 篷布色（null＝沒篷）, 套驢？]（車身沿 x，車轅朝 +x；套驢＝車轅前站一頭驢）
  P.mulecart = (k, p) => {
    const [, , , rot, cover, beast] = p, T = k.T, G = sub(k, rot);
    k.blk(G, 1.6, 0.12, 0.9, 0, 0.62, 0, k.wood); [-0.42, 0.42].forEach((b) => k.blk(G, 1.6, 0.26, 0.06, 0, 0.8, b, k.wood));
    [-0.48, 0.48].forEach((b) => { const w = k.mesh(new T.CylinderGeometry(0.36, 0.36, 0.07, 12), k.dark); w.rotation.x = Math.PI / 2; w.position.set(-0.1, 0.36, b); G.add(w); });
    [-0.3, 0.3].forEach((b) => { const s = k.blk(G, 1.3, 0.06, 0.06, 1.35, 0.52, b, k.wood); s.rotation.z = 0.12; });
    if (cover !== null) { const c = k.mesh(new T.CylinderGeometry(0.5, 0.5, 1.5, 8, 1, false, 0, Math.PI), k.matC('cartcov:' + (cover || ''), () => k.phong({ color: new T.Color(cover || '#a89a7a'), side: T.DoubleSide })));
      c.rotation.z = Math.PI / 2; c.position.set(0, 0.7, 0); G.add(c); }
    else { k.blk(G, 0.5, 0.36, 0.5, -0.35, 0.86, -0.1, k.matC('crate', () => k.phong({ map: k.rep('crate') }))); k.blk(G, 0.42, 0.3, 0.42, 0.25, 0.83, 0.15, burlap(k)); }
    if (beast) { const d = k.standee(SS.animal('donkey', true), 1.9, 1.27, k.tilt); d.position.set(2.0, 0, 0.05); d.rotation.y = -(rot || 0); G.add(d); }
  };
  // 石壘（野壇）：[種, x, z, 高, 插香？]（扁石一層層往上收；香＝三支細香、頂上一點紅）
  P.cairn = (k, p) => {
    const [, , , h0, joss] = p, T = k.T, h = h0 || 1.1, st = k.matC('cairn', () => k.phong({ map: k.rep('stone'), flatShading: true })), r = ART.rng(11);
    let y = 0; for (let i = 0; y < h; i++) { const s = 0.62 * (1 - y / (h * 1.25)), t = 0.16 + r() * 0.08, m = k.mesh(new T.CylinderGeometry(s * 0.9, s, t, 6), st); m.position.set((r() - 0.5) * 0.06, y + t / 2, (r() - 0.5) * 0.06); m.rotation.y = r() * 3; k.G.add(m); y += t * 0.92; }
    if (joss) { const sm = k.matC('joss', () => k.phong({ color: 0x8a5a3a })), em = k.matC('jossTip', () => k.phong({ color: 0x3a0e06, emissive: new T.Color(0xff4a20), emissiveIntensity: 0.9 }));
      [-0.07, 0, 0.07].forEach((a, i) => { k.blk(k.G, 0.02, 0.34, 0.02, a, y + 0.16, 0.02 * i, sm, false); k.blk(k.G, 0.03, 0.03, 0.03, a, y + 0.34, 0.02 * i, em, false); }); }
  };
  // 焦樑：[種, x, z, 長, 轉向, 一頭翹起的角度]（燒黑、裂開的方料；底下一撮灰）
  P.charbeam = (k, p) => {
    const [, , , L0, rot, lift] = p, T = k.T, G = sub(k, rot), L = L0 || 2.4, ch = k.matC('charred', () => k.phong({ color: 0x1e1a18, flatShading: true })), em = k.matC('ember', () => k.phong({ color: 0x2a1410, emissive: new T.Color(0x5a1a08), emissiveIntensity: 0.6 }));
    const b = k.mesh(k.boxU(L, 0.22, 0.24), ch); b.position.set(0, 0.12 + Math.sin(lift || 0) * L / 2, 0); b.rotation.z = lift || 0; G.add(b);
    k.blk(G, L * 0.3, 0.05, 0.25, -L * 0.25, 0.03, 0.05, em, false);
    const a = k.mesh(new T.ConeGeometry(0.4, 0.18, 7), k.matC('ash', () => k.phong({ map: k.rep('ash'), flatShading: true }))); a.position.set(-L * 0.35, 0.09, 0.2); G.add(a);
  };
  // 塌陷口與往下的石階：[種, x, z, 半徑, 紅光？]（黑洞＋口沿碎石；石階一級級往洞心走、越裡越暗＝往下沒入黑裡；紅光＝裂隙從底下透出來）
  P.sinkhole = (k, p) => {
    const [, , , r0, red] = p, T = k.T, r = r0 || 1.3, rr = ART.rng(17);
    const hole = k.mesh(new T.CircleGeometry(r, 14), k.matC('holeblk', () => new T.MeshBasicMaterial({ color: 0x050403 })), false, false); hole.rotation.x = -Math.PI / 2; hole.position.y = 0.015; k.G.add(hole);
    if (red) { const g = k.mesh(new T.CircleGeometry(r * 0.75, 12), k.matC('holered', () => new T.MeshBasicMaterial({ color: 0xc8301c, transparent: true, opacity: 0.55, blending: T.AdditiveBlending, depthWrite: false })), false, false); g.rotation.x = -Math.PI / 2; g.position.y = 0.02; k.G.add(g); }
    const st = k.matC('rubble', () => k.phong({ map: k.rep('stone'), flatShading: true }));
    for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2 + rr() * 0.3, s = 0.14 + rr() * 0.2, m = k.mesh(new T.DodecahedronGeometry(s, 0), st); m.position.set(Math.cos(a) * (r + 0.1), s * 0.4, Math.sin(a) * (r + 0.05) * 0.9); m.rotation.set(rr() * 3, rr() * 3, 0); k.G.add(m); }
    [-1, 1].forEach((sx) => k.blk(k.G, 0.14, 0.32, 0.5, sx * 0.72, 0.16, r - 0.05, st));   // 階口兩邊的石墩（看得出是人鑿的口）
    for (let i = 0; i < 5; i++) {   // 石階：從前沿（+z）往洞心，五級，一級比一級暗、窄
      const f = i / 5, c = new T.Color(0xb0a690).multiplyScalar(1 - f * 0.75), m = k.mesh(k.boxU(1.2 - f * 0.45, 0.1, 0.34), k.matC('step' + i, () => k.phong({ color: c })), false); m.position.set(0, 0.04 + (4 - i) * 0.02, r - 0.12 - i * 0.32); k.G.add(m);
    }
  };
  // 帆布攤：[種, x, z, 轉向, 掀起（0–1）, 底下的貨（tags 軍牌串／goods 雜貨／null）, 布色, 縮放]（矮桌、帆布從桌面垂到地；前面那片掀起來搭到桌後，露出桌沿下一串串的貨）
  P.tarpstall = (k, p) => {
    const [, , , rot, lift, goods, col, sc] = p, T = k.T, G = sub(k, rot), cm = k.matC('tarp:' + (col || ''), () => k.phong({ color: new T.Color(col || '#7a7262'), side: T.DoubleSide }));
    if (sc) G.scale.setScalar(sc);
    k.blk(G, 1.3, 0.06, 0.7, 0, 0.56, 0, k.wood); [[-0.58, -0.28], [0.58, -0.28], [-0.58, 0.28], [0.58, 0.28]].forEach(([a, b]) => k.blk(G, 0.06, 0.56, 0.06, a, 0.28, b, k.wood));
    const pl = (w, h, x, y, z, rx, ry) => { const m = k.mesh(new T.PlaneGeometry(w, h), cm); m.position.set(x, y, z); m.rotation.set(rx || 0, ry || 0, 0); G.add(m); return m; };
    pl(1.4, 0.8, 0, 0.6, 0, -Math.PI / 2); pl(1.4, 0.58, 0, 0.3, -0.4); [-1, 1].forEach((sx) => pl(0.8, 0.58, sx * 0.7, 0.3, 0, 0, Math.PI / 2));
    const up = lift === undefined ? 0.6 : lift;
    if (up > 0.2) {   // 前面那片掀起來：一片斜搭在桌面上（翻起的布邊朝後）
      const f = pl(1.4, 0.58, 0, 0.62 + 0.2 * up, 0.1 - 0.25 * up, -Math.PI / 2 + (1 - up) * 1.2); f.rotation.x = -0.35 - up * 0.6;
      if (goods === 'tags') { const im = k.matC('tagiron', () => k.phong({ color: 0xb8b6ae, specular: 0x777777, shininess: 40 })), cd = k.matC('tagcord', () => k.phong({ color: 0x3a2a1e }));
        for (let i = 0; i < 8; i++) { const x = -0.56 + i * 0.16, n = 2 + (i % 3); k.blk(G, 0.015, 0.06 + n * 0.08, 0.015, x, 0.53 - n * 0.04, 0.37, cd, false); for (let j = 0; j < n; j++) k.blk(G, 0.07, 0.06, 0.012, x, 0.48 - j * 0.08, 0.38, im, false); } }
      else if (goods === 'goods') [[-0.35, '#8a6a3a'], [0.0, '#5e7a6a'], [0.35, '#9a8a6a']].forEach(([a, c]) => k.blk(G, 0.22, 0.2, 0.2, a, 0.38, 0.2, k.matC('gd:' + c, () => k.phong({ color: new T.Color(c) }))));
    } else pl(1.4, 0.58, 0, 0.3, 0.4);
  };
  // 鹽袋堆：[種, x, z, 袋數, 草蓋？, 轉向]（麻袋堆成一座小丘；草蓋＝一層乾草蓋著、露出一兩個袋角）
  P.saltbags = (k, p) => {
    const [, , , n0, straw, rot] = p, T = k.T, G = sub(k, rot), n = n0 || 9, rr = ART.rng(23), bm = burlap(k), sg = new T.SphereGeometry(0.3, 7, 5);
    let i = 0; for (let lv = 0; i < n; lv++) for (let j = 0; j < 4 - lv && i < n; j++, i++) { const m = k.mesh(sg, bm); m.scale.set(1.25, 0.6, 0.85); m.position.set((j - (3 - lv) / 2) * 0.62 + (rr() - 0.5) * 0.08, 0.17 + lv * 0.3, (rr() - 0.5) * 0.2 + (lv % 2) * 0.12); m.rotation.y = (rr() - 0.5) * 0.5; G.add(m); }
    if (straw) { const sm = k.matC('strawcov', () => k.phong({ map: k.rep('thatchroll'), flatShading: true })), c = k.mesh(new T.SphereGeometry(1.25, 9, 5, 0, Math.PI * 2, 0, Math.PI / 2), sm); c.scale.set(1.15, 0.62, 0.72); c.position.set(-0.15, 0.02, 0); G.add(c); }
  };

  // ================== 何時：條件 ==================
  function tagsOf(W, S) {
    const t = { [W.phase]: 1 }, sh = W.shut || {};
    if (W.wx && W.wx.rain) t.wet = 1;
    Object.keys(sh).forEach((id) => { if (!sh[id]) t['open:' + id] = 1; });
    const lv = S3 && S3.level ? S3.level() : 0; t['lv' + lv] = 1;
    const f = SD.TAGS[W.a]; if (f) f(W, S, (k) => (t[k] = 1));
    return t;
  }
  const when = (w, t) => !w || w.split(' ').every((q) => { if (!q) return true; const neg = q[0] === '!', b = (neg ? q.slice(1) : q).split('|').some((x) => !!t[x]); return neg ? !b : b; });

  // ================== 背景人（一批畫完） ==================
  // DEV-ART3-l 回補：只在這裡換的衣色（照 SHL_STAND 的換色改色、再釘幾顆扣子）、挑擔、跛腳的騾
  const XV = {
    qianji: { base: 'gambler', map: { '#4b4640': '#24303e', '#736d64': '#34485e', '#9c958a': '#56728e', '#2b2723': '#14181e' }, dots: '#d08a3a' },   // 千機閣：青灰短打、銅扣
    kiln: { base: 'drunk', map: { '#40291a': '#3a3632', '#75502f': '#5e5850', '#9c958a': '#8a8278' }, head: 'wrap' },   // 窯幫：灰撲撲的短打、包頭
    veteran: { base: 'soldier', map: { '#6e2018': '#4a3a30', '#b5382c': '#6a5446' }, head: 'wrap' },   // 老卒：褪色的號衣、不戴紅帽
    watch: { base: 'soldier', map: { '#6e2018': '#4a3430', '#b5382c': '#7a5a52', '#40291a': '#2e2420' } },   // 後巷的巡兵：紅帽壓暗（前景不搶眼）
  };
  // 這幾種換色也從 SHL_STAND.person 拿得到（別包、擺設表的 decor 一樣用）；PERSON.vars 補上
  const P0 = SS.person;
  SS.person = (pose, v, fr, flip, head) => (XV[v] ? personX(pose, v, fr, flip, head) : P0(pose, v, fr, flip, head));
  Object.keys(XV).forEach((v) => { if (SS.PERSON.vars.indexOf(v) < 0) SS.PERSON.vars.push(v); });
  function recolor(c0, map, dots, view) {
    const c = ART.cnv(c0.width, c0.height), g = c.getContext('2d'); g.drawImage(c0, 0, 0);
    const im = g.getImageData(0, 0, c.width, c.height), d = im.data, M = {};
    Object.keys(map).forEach((k) => (M[k.slice(1)] = [parseInt(map[k].slice(1, 3), 16), parseInt(map[k].slice(3, 5), 16), parseInt(map[k].slice(5, 7), 16)]));
    for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; const h = ((1 << 24) | (d[i] << 16) | (d[i + 1] << 8) | d[i + 2]).toString(16).slice(1), t = M[h]; if (t) { d[i] = t[0]; d[i + 1] = t[1]; d[i + 2] = t[2]; } }
    g.putImageData(im, 0, 0);
    if (dots && view !== 'none' && view !== 'back') { const x = view === 'side' ? 6 : 7; [15, 18].forEach((y) => R(g, x, y, 1, 1, dots)); }
    return c;
  }
  function personX(pose, v, fr, flip, head) {
    const V = XV[v]; if (!V) return P0(pose, v, fr, flip, head);
    const P = SS.PERSON.poses[pose] || {};
    return cv('xv:' + pose + v + (fr || 0) + !!flip + head, P.w || 16, P.h || 24, (g) => g.drawImage(recolor(P0(pose, V.base, fr, flip, head || V.head), V.map, V.dots, P.view), 0, 0));
  }
  // 挑擔：側身走、肩上一根扁擔、兩頭各一筐灰（28×24；兩幀＝扁擔一上一下）
  function pole(v, flip, fr) {
    return cv('pole:' + v + flip + fr, 28, 24, (g) => {
      g.drawImage(personX('side', v, 0, flip), 6, 0); const y = 14 + (fr ? 1 : 0);
      R(g, 0, y, 28, 1, '#3a2414'); R(g, 1, y - 1, 26, 1, '#6a4a2a');
      [[1, 4], [22, 25]].forEach(([a, b]) => { R(g, a + 1, y + 1, 1, 3, '#2a2018'); R(g, b, y + 1, 1, 3, '#2a2018'); R(g, a - 1, y + 4, 7, 5, '#5e4a2a'); R(g, a, y + 5, 5, 3, '#7a6438'); R(g, a, y + 4, 5, 1, '#9c968d'); R(g, a + 1, y + 3, 3, 1, '#b4aea4'); R(g, a - 1, y + 9, 7, 1, '#2a2018'); });
    });
  }
  // 騾：鹽驢卸了鹽袋、一條後腿縮著不著地（等釘掌）
  function mule(flip) {
    return cv('mule:' + flip, 24, 16, (g) => {
      const c0 = SS.animal('donkey', false), q = ART.cnv(24, 16), h = q.getContext('2d'); h.drawImage(c0, 0, 0);
      const d = h.getImageData(0, 0, 24, 16).data, at = (x, y) => '#' + [0, 1, 2].map((k) => d[(y * 24 + x) * 4 + k].toString(16).padStart(2, '0')).join('');
      const body = at(3, 8); h.fillStyle = body; h.fillRect(6, 7, 9, 4);   // 鹽袋那一塊塗回身子
      const r = recolor(q, { [body]: '#6e5642', [at(2, 4)]: '#8a7058' }), k = r.getContext('2d');
      k.clearRect(13, 13, 3, 3); R(k, 13, 13, 1, 1, '#1a1612'); R(k, 14, 12, 2, 1, '#6e5642'); R(k, 15, 13, 2, 1, '#2a2018');   // 縮起來的那條腿
      if (flip) { g.translate(24, 0); g.scale(-1, 1); } g.drawImage(r, 0, 0);
    });
  }
  // 黑衣打手：外緣一圈冷色的邊光（暗處不只剩剪影）
  function rimOf(c0) {
    const w = c0.width, h = c0.height, c = ART.cnv(w, h), g = c.getContext('2d'); g.drawImage(c0, 0, 0);
    const im = g.getImageData(0, 0, w, h), d = im.data, on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 127, out = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; if (on(x, y) && d[i] + d[i + 1] + d[i + 2] < 120 && (!on(x - 1, y) || !on(x, y - 1))) out.push(i); }   // 只亮左上兩邊（光從左上來）
    out.forEach((i) => { d[i] = 0x3e; d[i + 1] = 0x46; d[i + 2] = 0x58; }); g.putImageData(im, 0, 0); return c;
  }
  function canvasOf(spec, fr) {
    const q = spec.split(':');
    if (q[1] === 'thug') { const k = 'rim:' + spec + fr; return TXC[k] || (TXC[k] = rimOf(canvasOf(spec.replace(':thug', ':thug0'), fr))); }
    if (q[1] === 'thug0') q[1] = 'thug';
    if (q[0] === 'drag') return SS.drag(q[1], q[2], fr);
    if (q[0] === 'beast') return q[1] === 'mule' ? mule(q[2] === '1') : SS.animal(q[1], q[2] === '1');
    if (q[0] === 'pole') return pole(q[1], q[2] === '1', fr);
    return personX(q[0], q[1], fr, q[2] === '1', q[3]);
  }
  // DEV-ART3-l：每個背景人外面多描一圈暗邊（站在亮門、燈籠前被泛光吃掉時還留得住輪廓）；畫布四邊各寬一格
  function ring(c0) {
    const w = c0.width + 2, h = c0.height + 2, c = ART.cnv(w, h), g = c.getContext('2d'); g.drawImage(c0, 1, 1);
    const d = g.getImageData(0, 0, w, h).data, on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 127;
    g.fillStyle = 'rgba(8,6,6,0.9)';
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) g.fillRect(x, y, 1, 1);
    return c;
  }
  function crowd(W) {
    const A = W.A, T = X.T(), list = A.crowd || []; if (!list.length) return;
    const FW = (SD.FIG || 1) * (W.figK || 1), u = FW / 16, tilt = A.cam.pitch * Math.PI / 180, yw = A.cam.yaw || 0, cy = Math.cos(yw), sy = Math.sin(yw);   // yaw：?art=3e 的斜 45° 鏡頭（js/ui_local3d.js），人面向鏡頭
    // 圖集：每個用得到的（姿勢×幀）一格
    const cells = [], idx = {};
    const need = (spec, fr) => { const key = spec + '#' + fr; if (idx[key] === undefined) { idx[key] = cells.length; cells.push(ring(canvasOf(spec, fr))); } return idx[key]; };
    list.forEach((e) => { const n = e[5] ? e[5][1] : 1; for (let f = 0; f < n; f++) need(e[2], f); });
    const AW = 512; let x = 0, y = 0, rh = 0; const pos = cells.map((c) => { if (x + c.width + 2 > AW) { x = 0; y += rh + 2; rh = 0; } const p = [x + 1, y + 1, c.width, c.height]; x += c.width + 2; rh = Math.max(rh, c.height); return p; });
    let AH = 8; while (AH < y + rh + 2) AH *= 2;
    const at = ART.cnv(AW, AH), g = at.getContext('2d'); cells.forEach((c, i) => g.drawImage(c, pos[i][0], pos[i][1]));
    const mt = X.phong({ map: X.tx(at), emissiveMap: X.tx(at), emissive: new T.Color(0xffffff), emissiveIntensity: 0, alphaTest: 0.5, side: T.DoubleSide });
    const uvOf = (ci) => { const p = pos[ci]; return [p[0] / AW, 1 - (p[1] + p[3]) / AH, (p[0] + p[2]) / AW, 1 - p[1] / AH]; };
    const groups = {};
    W.crowd = { groups, anims: [], list, mt };
    list.forEach((e, i) => {
      const w0 = e[3] || '', G = groups[w0] || (groups[w0] = { when: w0, pos: [], uv: [], blob: [], items: [] });
      const ci = need(e[2], 0), p = pos[ci], w = p[2] * u, h = p[3] * u, [x0, z0] = X.snap(A, e[0], e[1], W.figK > 0 && W.figK !== 1 ? 0.5 : 0), y0 = X.hAt(W, x0, z0) + (e[6] || 0), lie = /^lie:/.test(e[2]), t = lie ? 1.25 : tilt;
      const ct = Math.cos(t), st = Math.sin(t), q = G.pos.length / 3;
      [[-w / 2, 0], [w / 2, 0], [-w / 2, h], [w / 2, h]].forEach(([a, b]) => G.pos.push(x0 + a * cy - b * st * sy, y0 + b * ct, z0 - a * sy - b * st * cy));
      const r = uvOf(ci); G.uv.push(r[0], r[1], r[2], r[1], r[0], r[3], r[2], r[3]);
      if (!lie) { const bw = w * 0.62, bd = FW * 0.3; [[-bw / 2, -bd / 2], [bw / 2, -bd / 2], [-bw / 2, bd / 2], [bw / 2, bd / 2]].forEach(([a, b]) => G.blob.push(x0 + a, y0 + 0.022, z0 + b)); }
      G.items.push(e);
      if (e[5]) W.crowd.anims.push({ G, q, e, frames: Array.from({ length: e[5][1] }, (_, f) => uvOf(need(e[2], f))), per: e[5][0], ph: i * 997, cur: 0 });
    });
    Object.keys(groups).forEach((k) => {
      const G = groups[k], n = G.pos.length / 12, ix = [], bx = [];
      for (let i = 0; i < n; i++) ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3);
      const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(G.pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(G.uv, 2)); geo.setIndex(ix); geo.computeVertexNormals();
      const nrm = geo.attributes.normal; for (let i = 0; i < nrm.count; i++) nrm.setXYZ(i, Math.cos(tilt) * sy, Math.sin(tilt), Math.cos(tilt) * cy);   // 法線朝鏡頭（跟立牌一樣受光）
      G.mesh = new T.Mesh(geo, mt); G.mesh.castShadow = false; G.mesh.receiveShadow = false; G.mesh.userData.o3ov = 1; G.mesh.frustumCulled = false; W.scene.add(G.mesh);
      const nb = G.blob.length / 12;
      if (nb) { for (let i = 0; i < nb; i++) bx.push(i * 4, i * 4 + 2, i * 4 + 1, i * 4 + 1, i * 4 + 2, i * 4 + 3); const bg = new T.BufferGeometry(), buv = []; for (let i = 0; i < nb; i++) buv.push(0, 0, 1, 0, 0, 1, 1, 1); bg.setAttribute('position', new T.Float32BufferAttribute(G.blob, 3)); bg.setAttribute('uv', new T.Float32BufferAttribute(buv, 2)); bg.setIndex(bx); G.shadow = new T.Mesh(bg, W.blobMat); G.shadow.renderOrder = 1; G.shadow.userData.o3ov = 1; W.scene.add(G.shadow); }
    });
  }
  function animate(W, now) {
    const C = W.crowd; if (!C) return;
    C.anims.forEach((a) => {
      if (!a.G.mesh.visible) return;
      const f = Math.floor((now + a.ph) / a.per) % a.frames.length; if (f === a.cur) return; a.cur = f;
      const r = a.frames[f], uv = a.G.mesh.geometry.attributes.uv, o = a.q; uv.setXY(o, r[0], r[1]); uv.setXY(o + 1, r[2], r[1]); uv.setXY(o + 2, r[0], r[3]); uv.setXY(o + 3, r[2], r[3]); uv.needsUpdate = true;
    });
  }

  // ================== 積水裡的燈影 ==================
  function reflections(W) {
    const A = W.A, T = X.T(), cam = W.cam.position, out = [];
    const mt = {};
    (A.puddles || []).forEach((pd, j) => {
      const py = X.hAt(W, pd[0], pd[1]) + 0.02;
      (A.lights || []).forEach((l) => {
        // 鏡像點落在水面上的哪裡；燈離這攤水夠近（4 單位內）就算看得到，落在水外的拉回水邊（積水小、燈影拉長，近似就好）
        if (Math.hypot(l[0] - pd[0], l[2] - pd[1]) > 4) return;
        const M = [l[0], 2 * py - l[1], l[2]], k = (py - cam.y) / (M[1] - cam.y), P = [cam.x + (M[0] - cam.x) * k, cam.z + (M[2] - cam.z) * k];
        let q = Math.hypot((P[0] - pd[0]) / pd[2], (P[1] - pd[1]) / pd[3]); if (q > 0.6) { P[0] = pd[0] + (P[0] - pd[0]) * 0.6 / q; P[1] = pd[1] + (P[1] - pd[1]) * 0.6 / q; }
        const c = new T.Color(l[3]), key = c.getHexString(), m = mt[key] || (mt[key] = new T.MeshBasicMaterial({ map: X.tx(ART.dotTex('#ffffff', true)), color: c, transparent: true, opacity: 0.85, blending: T.AdditiveBlending, depthWrite: false, fog: false }));
        const r = new T.Mesh(new T.PlaneGeometry(Math.min(pd[2], 0.3 + l[4] * 0.08), Math.min(pd[3] * 2.2, 0.5 + l[4] * 0.15)), m); r.rotation.x = -Math.PI / 2; r.position.set(P[0], py, P[1]); r.renderOrder = 3; r.userData = { o3ov: 1, owner: l[7], pd: j }; r.visible = false; W.scene.add(r); out.push(r);
      });
    });
    W.refl = out;
  }

  // ================== 接上場景 ==================
  X.onBuild.push((W) => {
    crowd(W);
    W.timed = (W.A.timed || []).map(([w, props], j) => { const T = X.T(), G = new T.Group(); props.forEach((p, i) => G.add(X.prop(W, p, 600 + j * 40 + i))); props.forEach((p, i) => { const y = X.hAt(W, p[1], p[0] === 'hang' ? p[3] : p[2]); G.children[i].position.y += y; }); const B = X.bake(G); B.userData.when = w; if (X.sun && W.A.cam.ortho) B.traverse((m) => (m.castShadow = false)); W.scene.add(B); return B; });   // v2 前置 2（?art=3e）：照時辰開關的小擺件（凳子）不投影，陰影圖一天只在換時段重畫
  });
  function onLayout(C) {
    const W = C.W; if (!W.crowd && !W.timed && !W.glows && !W.A.puddles) return;
    if (!W.refl && (W.St.wet || W.A.reflect)) reflections(W);   // 鏡頭第一次擺好才算（倒影跟著鏡頭的位置）
    const t = tagsOf(W, C.S), sh = W.shut || {}, m = SD.MOOD[W.phase] || SD.MOOD.day; W.tags = t;
    if (W.crowd) Object.keys(W.crowd.groups).forEach((k) => { const G = W.crowd.groups[k], v = when(G.when, t); G.mesh.visible = v; if (G.shadow) G.shadow.visible = v; });
    (W.timed || []).forEach((B) => (B.visible = when(B.userData.when, t)));
    const fe = W.phase === 'night' ? 0.34 : W.phase === 'dusk' ? 0.14 : 0;   // 夜裡的人：一點自亮（燈影裡看得出衣色與動作，不糊成一團黑）
    if (W.crowd) { W.crowd.mt.emissiveIntensity = fe; }
    (W.decor || []).forEach((m) => { const mt = m.material; if (!/^~/.test(m.userData.v || '')) return; if (mt.emissiveMap !== mt.map) { mt.emissiveMap = mt.map; mt.emissive.setHex(0xffffff); mt.needsUpdate = true; } mt.emissiveIntensity = fe; });
    (W.glows || []).forEach((q) => { const on = !q.owner || !sh[q.owner], k = on ? (q.k ? q.k[W.phase] || 0 : W.phase === 'night' ? 1 : W.phase === 'dusk' ? 0.4 : 0) : 0; if (q.basic) q.mt.opacity = k ? q.basic[1] * k : q.basic[0]; else q.mt.emissiveIntensity = k; });
    const lit = m.lamp > 0.5, wet = !!(W.wx && W.wx.wet || W.St.wet);
    (W.refl || []).forEach((r) => (r.visible = lit && wet && !sh[r.userData.owner]));
  }
  X.onLayout.push(onLayout);
  X.onFrame.push((now) => {
    const C = X.cur(); if (!C) return false; const W = C.W;
    animate(W, now);
    (W.blinks || []).forEach((b) => {
      const s = now / 1000, night = W.phase === 'night' || W.phase === 'dusk';
      if (b.kind === 'spark') b.m.opacity = night && (Math.sin(s * 7.1) + Math.sin(s * 3.3)) > 1.6 ? 0.9 : 0;
      else if (b.kind === 'broken') b.m.emissiveIntensity = night ? ((Math.floor(s * 3) * 7) % 11 < 4 ? 0 : 1.1) : 0.1;
      else if (b.kind === 'soul') b.m.emissiveIntensity = (night ? 1 : 0.35) * (0.75 + 0.25 * Math.sin(s * 5.3) * Math.sin(s * 2.1));
      else if (b.kind === 'pulse') b.m.opacity = b.on ? 0.3 + 0.3 * Math.max(0, Math.sin(s * 2.4)) : 0;
      else if (b.fn) b.fn(b, s, W);   // DEV-ART3-l：各地點自己會動的（關城主街的巡邏燈籠）
    });
    return false;
  });
  X.when = when; X.tagsOf = tagsOf;
  // 測試用：背景人（現在看得見的：幾個人、哪幾組、姿勢）、照何時開關的擺件、積水裡的倒影
  L3._kit = {
    state() {
      const C = X.cur(); if (!C) return null; const W = C.W, out = { people: 0, groups: {}, poses: [], vars: [], timed: [], refl: 0, tags: Object.keys(W.tags || {}) };
      const add = (spec, grp) => { const q = spec.split(':'), n = q[0] === 'drag' ? 3 : q[0] === 'beast' ? 0 : 1; out.people += n; if (grp) out.groups[grp] = (out.groups[grp] || 0) + n; if (n) { out.poses.push(q[0]); out.vars.push(q[0] === 'drag' ? q[1] + '+' + q[2] : q[1]); } };
      if (W.crowd) Object.keys(W.crowd.groups).forEach((k) => { const G = W.crowd.groups[k]; if (G.mesh.visible) G.items.forEach((e) => add(e[2], e[4])); });
      (W.decor || []).forEach((m) => { if (m.visible && /^~/.test(m.userData.v || '')) add(m.userData.v.slice(1), m.userData.grp); else if (m.visible) add('stand:' + m.userData.v, m.userData.grp); });
      (W.timed || []).forEach((B, i) => { if (B.visible) out.timed.push(i); });
      out.refl = (W.refl || []).filter((r) => r.visible).length;
      return out;
    },
    // 近看（截圖用）：鏡頭對準 (x, z)、寬 w；名牌與點擊框先藏起來。不帶參數＝回到原本（重畫一次）
    look(x, z, w) {
      const C = X.cur(); if (!C) return; const W = C.W, el = C.el;
      if (x === undefined) { Array.from(el.children).forEach((e) => { if (e._lk !== undefined) { e.style.visibility = e._lk; delete e._lk; } }); const K0 = window.SHL && window.SHL._k; if (K0) K0.emit(); return; }
      Array.from(el.children).forEach((e) => { if (!e.matches('[data-testid=stage3d]') && e._lk === undefined) { e._lk = e.style.visibility; e.style.visibility = 'hidden'; } });
      const A = W.A, c = A.cam, p = c.pitch * Math.PI / 180, asp = X.VW / W.h, D = w / (2 * Math.tan(c.fov * Math.PI / 360) * asp), y = X.hAt(W, x, z) + 1.1;
      W.cam.position.set(x, y + Math.sin(p) * D, z + Math.cos(p) * D); W.cam.lookAt(x, y, z); W.cam.updateMatrixWorld(); L3._t.draw();
    },
    // 讀像素：把場景（不經後製）畫到一張圖上，回傳世界座標各點投影處的顏色 [r, g, b]（hide＝先藏起來的東西）
    px(pts, hide) {
      const C = X.cur(); if (!C) return null; const W = C.W, T = X.T(), R = S3.renderer(), w = X.VW, h = W.h, rt = new T.WebGLRenderTarget(w, h);
      (hide || []).forEach((o) => (o.visible = false));
      R.setRenderTarget(rt); R.render(W.scene, W.cam); const b = new Uint8Array(w * h * 4); R.readRenderTargetPixels(rt, 0, 0, w, h, b); R.setRenderTarget(null); rt.dispose();
      (hide || []).forEach((o) => (o.visible = true));
      return pts.map((p) => { const q = X.scr(W, p[0], p[1], p[2]), x = Math.round(q[0]), y = Math.round(h - 1 - q[1]); let r = 0, g = 0, bl = 0, n = 0; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const o = ((y + j) * w + x + i) * 4; if (o < 0 || o >= b.length) continue; r += b[o]; g += b[o + 1]; bl += b[o + 2]; n++; } return [Math.round(r / n), Math.round(g / n), Math.round(bl / n), Math.round(q[0]), Math.round(q[1])]; });
    },
  };
})();
