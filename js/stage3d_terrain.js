/* 《山海錄》DEV-ART3-j 立體場景的通用地形（DEV-ART3-o 加沼水面的冒泡、浮骨、泡沫，與架在水上的棧道 decks；見檔尾 marsh／decks）：地面高低（N4 坡與凹地）、水面與岸（N3 溪、河；沼之後在上面加顏色與冒泡）、成片樹林（N6）、貼地霧帶（N7）。
 * 須在 js/stage3d_data.js 之後、js/ui_local3d.js 之前載入；掛在 SHL_STAGE3D_DATA.TERRAIN。擺設表（SD.AREA[區]）多這幾欄，沒寫的地方一切照舊（地面是一整張平面）：
 *   levels   （js/ui_local3d.js 的平台、台階那一欄）多一種：{ k: 'mound', at: [x, z], rr: [rx, rz], h, top }＝一塊隆起（h>0：坡、土丘）或凹地（h<0），
 *            rr 半徑，top＝頂上平的那一圈（0–0.9，沒寫＝0）；幾塊疊加，地面照著起伏（hAt 的連續部分）。rot＝橢圓轉的角度（DEV-ART3-p）。
 *            DEV-ART3-p 加兩種：{ k: 'ridge', lines: [[[x, z], …] 或 { pts, w }, …], w: 脊頂半寬, fall: 兩側落下的寬, h: 落差, base: 脊外的地面高（負的＝脊頂在 0、兩邊往下掉） }＝山脊（主脊加支脊）；
 *            { k: 'pit', at, rr, h（負）, top: 0.75–0.9（越大坑壁越陡）, rot, strata: [由上到下的地層色…], glow: 坑底的光色, pulse }＝深坑：朝鏡頭的坑壁蓋地層斷面、坑底一片會呼吸的光（W.pits）。
 *   water    [{ pts: [[x, z], …], w: 寬, depth: 深, bank: 岸寬, kind: 'stream'|'river'|'marsh', flow: 流速（單位／秒，0＝不流）, col: [深, 淺] }]
 *            沿折線（自動圓滑）挖一道低槽、蓋一條會流的水面；岸是一圈濕泥（烘在地面貼圖裡）。wet(A, x, z) 判斷那一點在不在水裡（人不站進去）。
 *   forest   [{ zones: [[x, z, rx, rz], …], n: 棵數, kinds: [['grove', 寬, 高], …], size: [最小, 最大], gap: 間距, sway: 搖幅, seed, tint: [深, 淺] }]
 *            成片的立牌（同一種一批畫完），大小、左右、傾斜、深淺都不同；會自動讓開這一區的可互動物件、站位、小地點（不擋住它們）。
 *   fog      [{ at: [x, z], w, d, y: 離地, k: 濃淡, drift: [x, z] 每秒飄多少, seed }]  貼地的一層霧（貼圖慢慢飄；顏色照時辰：白天青灰、黃昏粉橘、夜裡發藍）；可互動物件四周自動淡開。
 *   shafts   [{ at: [x, z], w, h, k }]  白天從樹縫斜照下來的光柱（加法混色）。
 *   patches  [{ at: [x, z], r: [rx, rz], col: [色…], k: 密度 }]  地面上一片顏色（紅莖草、苔、落葉），烘在地面貼圖裡。
 *   decks    [{ pts: [[x, z], …], w: 寬, y: 板面高 }]  DEV-ART3-o 架在水上的棧道（竹板＋樁）：人、擺件站在板面上（hAt），wet() 在棧道上回 false；地面本身照舊挖水槽。
 *   water 的 kind:'marsh'（flow 寫 0）：DEV-ART3-o 黑、油光、冒泡（鼓起→破→漣漪）、浮骨、泡沫；多的欄 bubbles、bones、scum、seed（數量，沒寫照水面大小）。
 * 立牌貼圖多幾種植物（ART.standTex 的種類）：grove 濕林的闊葉樹、shrub 灌木、reed 蘆葦、fern 蕨、drygrass 枯草、redgrass 紅莖草、silverleaf 葉背泛銀的草。
 * 給 js/ui_local3d.js：field(A) 高度函式（沒有地形＝null）、groundGeo 起伏的地面、build(W, X) 造水面、樹林、霧、光柱（W.anim 每幀動）。 */
'use strict';

(function () {
  const SD = window.SHL_STAGE3D_DATA; if (!SD || !SD.art) return;
  const ART = SD.art, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const hex = (s) => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
  const h2 = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
  const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => v / 16 - 0.47);

  // ================== 水：折線圓滑、到折線的距離 ==================
  function prep(w) {
    if (w._s) return w._s;
    const P = w.pts, out = [];
    for (let i = 0; i < P.length - 1; i++) {
      const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)], n = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 0.35));
      for (let k = 0; k < n; k++) {
        const t = k / n, t2 = t * t, t3 = t2 * t, f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
        out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
      }
    }
    out.push(P[P.length - 1].slice());
    const xs = out.map((p) => p[0]), zs = out.map((p) => p[1]), m = (w.w || 1) / 2 + (w.bank === undefined ? 0.8 : w.bank) + 0.2;
    return (w._s = { pts: out, hw: (w.w || 1) / 2, depth: w.depth || 0.45, bank: w.bank === undefined ? 0.8 : w.bank, bb: [Math.min(...xs) - m, Math.min(...zs) - m, Math.max(...xs) + m, Math.max(...zs) + m] });
  }
  function dist(s, x, z) {
    if (x < s.bb[0] || x > s.bb[2] || z < s.bb[1] || z > s.bb[3]) return 99;
    let best = 99; const P = s.pts;
    for (let i = 1; i < P.length; i++) {
      const a = P[i - 1], b = P[i], dx = b[0] - a[0], dz = b[1] - a[1], L = dx * dx + dz * dz || 1, t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / L, 0, 1);
      const d = Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz); if (d < best) best = d;
    }
    return best;
  }
  const level = (s) => -s.depth * 0.3;   // 水面高度（岸頂＝原本的地面）
  // DEV-ART3-o 棧道（A.decks）：那一點在不在棧道的板面上（回板面高度；不在＝null）
  function deckAt(A, x, z) { let y = null; (A.decks || []).forEach((d) => { const s = prep(d); if (dist(s, x, z) < s.hw) y = Math.max(y === null ? -99 : y, d.y || 0.3); }); return y; }
  // 那一點在不在水裡（margin：再往外留多少）；站在棧道上不算
  function wet(A, x, z, margin) { if (A.decks && deckAt(A, x, z) !== null) return false; return (A.water || []).some((w) => { const s = prep(w); return dist(s, x, z) < s.hw + (margin === undefined ? 0.15 : margin); }); }

  // ================== 高度 ==================
  function moundAt(t, x, z) {
    let dx = x - t.at[0], dz = z - t.at[1]; if (t.rot) { const c = Math.cos(t.rot), s = Math.sin(t.rot), u = dx * c + dz * s; dz = -dx * s + dz * c; dx = u; }   // DEV-ART3-p：rot＝橢圓轉一個角（深坑斜著裂）
    const d = Math.hypot(dx / t.rr[0], dz / t.rr[1]); if (d >= 1) return 0;
    const top = t.top || 0; return t.h * (d <= top ? 1 : 0.5 + 0.5 * Math.cos(Math.PI * (d - top) / (1 - top)));
  }
  // DEV-ART3-p 山脊：沿折線（lines 幾條＝主脊加支脊，取最近的一條）頂上平 w、兩側 fall 寬內落下 h；base＝脊外的地面（負的＝兩邊往下掉、脊頂留在 0）
  function ridgeAt(q, x, z) {
    const L = q._s || (q._s = (q.lines || [q.pts]).map((p) => { const w = p.w || q.w; return { s: prep({ pts: p.pts || p, w: 2 * (w + q.fall), bank: 0 }), dw: w - q.w }; }));   // 一條線可以寫 { pts, w }：那一段的脊頂寬一點（支脊上的平台）
    let d = 99; for (let i = 0; i < L.length; i++) d = Math.min(d, dist(L[i].s, x, z) - L[i].dw);
    return (q.base || 0) + q.h * (d <= q.w ? 1 : d >= q.w + q.fall ? 0 : 0.5 + 0.5 * Math.cos(Math.PI * (d - q.w) / q.fall));
  }
  // 連續的高度（js/ui_local3d.js hAt 加在平台、台階上）：A.levels 裡的 { k: 'mound' }（DEV-ART3-p 加 'pit' 深坑、'ridge' 山脊）疊加，再挖 water 的槽；都沒有＝null（地面照舊是平面）
  function field(A) {
    const T = (A.levels || []).filter((q) => q.k === 'mound' || q.k === 'pit'), Rg = (A.levels || []).filter((q) => q.k === 'ridge');
    if (!T.length && !Rg.length && !A.water) return null;
    if (A._hy) return A._hy;
    const Ws = (A.water || []).map(prep);
    const base = (x, z) => {
      let h = 0;
      for (let i = 0; i < Rg.length; i++) h += ridgeAt(Rg[i], x, z);
      for (let i = 0; i < T.length; i++) h += moundAt(T[i], x, z);
      for (let i = 0; i < Ws.length; i++) { const s = Ws[i], d = dist(s, x, z); if (d < s.hw + s.bank) { const k = sm(s.hw + s.bank, s.hw * 0.6, d); h = h * (1 - k) - s.depth * k; } }
      return h;
    };
    if (!A.decks) return (A._hy = base);
    // DEV-ART3-o：有棧道的地方，人、擺件的高度是板面（hy）；地面本身（groundGeo、暈渲）照 base
    const hy = (x, z) => { const h = base(x, z), y = deckAt(A, x, z); return y === null ? h : Math.max(h, y); };
    hy.base = base;
    return (A._hy = hy);
  }
  // 起伏的地面（跟原本那張平面同一個擺法：躺平、中心在地面的中心）：每單位兩格，頂點照高度抬起
  function groundGeo(T, A, hy0) {
    const hy = hy0.base || hy0, G = A.ground, g = new T.PlaneGeometry(G.w, G.d, Math.round(G.w * 2), Math.round(G.d * 2)), p = g.attributes.position, cx = G.x0 + G.w / 2, cz = G.z0 + G.d / 2;
    for (let i = 0; i < p.count; i++) p.setZ(i, hy(cx + p.getX(i), cz - p.getY(i)));
    g.computeVertexNormals();
    return g;
  }

  // ================== 地面貼圖：岸、水底、一片片的顏色（包住 ART.groundTex，只有寫了 water／patches 的擺設表才動） ==================
  const BANK = { bed: ['#1e2420', '#262e28', '#2e3830'], mud: ['#2e261c', '#3a3024', '#463a2c', '#54463a'], peb: ['#8a857a', '#a29c90', '#6a655c'] };
  function paint(A, c) {
    const G = A.ground, PPU = SD.PPU, g = c.getContext('2d');
    const box = (bb) => [clamp(Math.floor((bb[0] - G.x0) * PPU), 0, c.width), clamp(Math.floor((bb[1] - G.z0) * PPU), 0, c.height), clamp(Math.ceil((bb[2] - G.x0) * PPU), 0, c.width), clamp(Math.ceil((bb[3] - G.z0) * PPU), 0, c.height)];
    const edit = (bb, fn) => {
      const [x0, y0, x1, y1] = box(bb); if (x1 <= x0 || y1 <= y0) return;
      const im = g.getImageData(x0, y0, x1 - x0, y1 - y0), d = im.data;
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const o = ((y - y0) * (x1 - x0) + (x - x0)) * 4, col = fn(G.x0 + (x + 0.5) / PPU, G.z0 + (y + 0.5) / PPU, x, y, [d[o], d[o + 1], d[o + 2]]); if (col) { d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; } }
      g.putImageData(im, x0, y0);
    };
    const P = (a) => a.map(hex), pk = (pal, v, x, y) => pal[clamp(Math.floor((v + BAY[(y & 3) * 4 + (x & 3)] * 0.4) * pal.length), 0, pal.length - 1)];
    (A.patches || []).forEach((q) => {
      const cs = P(q.col), k = q.k === undefined ? 0.7 : q.k;
      edit([q.at[0] - q.r[0], q.at[1] - q.r[1], q.at[0] + q.r[0], q.at[1] + q.r[1]], (wx, wz, x, y, c0) => {
        const d = Math.hypot((wx - q.at[0]) / q.r[0], (wz - q.at[1]) / q.r[1]), n = h2(x * 0.37, y * 0.41); if (d > 1 || n > k * (1 - d * d * 0.8)) return null;
        return pk(cs, h2(Math.floor(x / 2), Math.floor(y / 3)), x, y);
      });
    });
    (A.water || []).forEach((w) => {
      const s = prep(w), bed = P(BANK.bed), mud = P(BANK.mud), peb = P(BANK.peb);
      edit(s.bb, (wx, wz, x, y, c0) => {
        const d = dist(s, wx, wz), e = d - s.hw; if (e > s.bank + 0.15) return null;
        if (e < -0.1) return pk(bed, 0.3 + h2(x, y) * 0.5, x, y);
        if (h2(x * 1.3, y * 0.7) > 0.93) return pk(peb, h2(y, x), x, y);   // 岸上的卵石
        if (e < s.bank * 0.45) return pk(mud, 0.15 + (e / s.bank) * 1.2 + h2(x, y) * 0.25, x, y);   // 濕泥：越近水越深
        const k = 0.62 + 0.38 * sm(s.bank * 0.45, s.bank + 0.15, e); return [c0[0] * k, c0[1] * k, c0[2] * k];   // 潮濕的一圈：原本的地面壓暗
      });
    });
  }
  // 坡的明暗烘進地面（像素畫的地形暈渲）：朝鏡頭的坡亮一點、背著的暗一點，坡腳一圈暗；看圖才分得出哪裡高
  function relief(A, c) {
    const hy0 = field(A), hy = hy0.base || hy0, G = A.ground, PPU = SD.PPU, g = c.getContext('2d'), im = g.getImageData(0, 0, c.width, c.height), d = im.data, e = 0.3;
    for (let y = 0; y < c.height; y += 2) for (let x = 0; x < c.width; x += 2) {
      const wx = G.x0 + (x + 1) / PPU, wz = G.z0 + (y + 1) / PPU, h0 = hy(wx, wz), dx = (hy(wx + e, wz) - h0) / e, dz = (hy(wx, wz + e) - h0) / e;
      if (Math.abs(dx) + Math.abs(dz) < 0.02) continue;
      const k = 1 - 0.32 * clamp(dz * 0.7 + dx * 0.25, -1, 1);
      for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const o = ((y + j) * c.width + x + i) * 4; if (o >= d.length) continue; const q = Math.round((k + BAY[((y + j) & 3) * 4 + ((x + i) & 3)] * 0.06) * 16) / 16; d[o] = clamp(d[o] * q, 0, 255); d[o + 1] = clamp(d[o + 1] * q, 0, 255); d[o + 2] = clamp(d[o + 2] * q, 0, 255); }
    }
    g.putImageData(im, 0, 0);
  }
  const g0 = ART.groundTex;
  ART.groundTex = function (A, pal, St) { const c = g0(A, pal, St); if (A.water || A.patches) paint(A, c); if (field(A)) relief(A, c); return c; };

  // ================== 植物的立牌（ART.standTex 多幾種） ==================
  function cnv(w, h) { const c = ART.cnv(w, h); return [c, c.getContext('2d')]; }
  const R = (g, x, y, w, h, col) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const FLORA = {
    grove(pal, r) {   // 濕林的闊葉樹：深色樹幹、一團團的葉冠（暗綠到青綠，頂上亮）
      const [c, g] = cnv(44, 60), L = pal.leaf || ['#1a2a22', '#22382c', '#2e4a38', '#3e6048', '#5a7e5c'];
      R(g, 20, 30, 4, 30, '#2a201a'); R(g, 20, 30, 1, 30, '#4a3a2c'); R(g, 23, 36, 1, 20, '#1a120c');
      for (let k = 0; k < 7; k++) { const bx = 22 + (r() - 0.5) * 22, by = 10 + r() * 22, rr = 6 + r() * 6; for (let i = 0; i < rr * rr * 2.4; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * rr, x = bx + Math.cos(a) * d, y = by + Math.sin(a) * d * 0.8, t = (y - by) / rr; R(g, x, y, 2, 2, L[clamp(Math.floor(r() * 1.6 + (t < -0.2 ? 3 : t < 0.3 ? 2 : 0.4)), 0, 4)]); } }
      return c;
    },
    shrub(pal, r) {   // 灌木：低、寬、一叢叢，灰綠
      const [c, g] = cnv(28, 18), L = pal.bush || ['#2a3226', '#3a4430', '#4e583c', '#68704a'];
      for (let i = 0; i < 260; i++) { const x = 14 + (r() - 0.5) * 26 * (0.4 + r() * 0.6), y = 17 - r() * 15 * (1 - Math.abs(x - 14) / 18); R(g, x, y, 2, 1, L[clamp(Math.floor((17 - y) / 5 + r() * 1.2), 0, 3)]); }
      for (let i = 0; i < 5; i++) R(g, 6 + i * 4, 15, 1, 3, '#2a1e14');
      return c;
    },
    reed(pal, r) {   // 蘆葦：細長、頂上一撮穗
      const [c, g] = cnv(16, 24);
      for (let i = 0; i < 9; i++) { const x = 2 + r() * 12, h = 12 + r() * 11; R(g, x, 24 - h, 1, h, ['#4a5a34', '#6a7a44', '#8a8a54'][i % 3]); if (r() < 0.6) R(g, x - 1, 24 - h - 2, 2, 3, '#b8a878'); }
      return c;
    },
    fern(pal, r) {   // 蕨：往兩邊垂的羽狀葉
      const [c, g] = cnv(22, 14), L = ['#1e3a24', '#2e5232', '#447040', '#5e8a4e'];
      for (let k = 0; k < 6; k++) { const a = -1.2 + k * 0.48 + (r() - 0.5) * 0.2; let x = 11, y = 13; for (let i = 0; i < 11; i++) { x += Math.sin(a) * 0.9; y -= Math.cos(a) * 0.75 - i * 0.06; R(g, x, y, 1, 1, L[1]); if (i % 2) { R(g, x - 1, y + 1, 1, 1, L[2]); R(g, x + 1, y + 1, 1, 1, L[i > 6 ? 3 : 2]); } } }
      return c;
    },
    drygrass(pal, r) {   // 枯草：一叢高高低低的黃褐草，被風吹得歪向一邊
      const [c, g] = cnv(18, 12), L = pal.dry || ['#6a5a30', '#8a7438', '#a88e48', '#c4aa62'];
      for (let i = 0; i < 16; i++) { let x = 1 + r() * 16; const h = 4 + r() * 8, lean = 0.25 + r() * 0.2; for (let y = 12; y > 12 - h; y--) { R(g, x, y, 1, 1, L[clamp(Math.floor((12 - y) / h * 3.4), 0, 3)]); x += lean * (12 - y) / h; } }
      return c;
    },
    redgrass(pal, r) {   // 紅莖草：貼地、暗紅的莖、小綠葉
      const [c, g] = cnv(16, 8);
      for (let i = 0; i < 14; i++) { const x = 1 + r() * 14, h = 2 + r() * 5; R(g, x, 8 - h, 1, h, ['#5a1e1a', '#7a2a22', '#943428'][i % 3]); if (r() < 0.7) R(g, x + 1, 8 - h, 1, 1, '#3e6a34'); }
      return c;
    },
    silverleaf(pal, r) {   // 清心葉：寬葉，葉背翻起是銀白（風一吹整片閃）
      const [c, g] = cnv(16, 12);
      for (let i = 0; i < 7; i++) { const x = 1 + r() * 12, y = 2 + r() * 8; R(g, x, y, 3, 2, '#3a6a44'); R(g, x, y, 3, 1, r() < 0.55 ? '#d8e4e0' : '#7aa08a'); R(g, x + 1, y + 2, 1, 12 - y - 2, '#2a4a30'); }
      return c;
    },
  };
  const st0 = ART.standTex;
  ART.standTex = function (kind, pal, seed) { return FLORA[kind] ? FLORA[kind](pal || {}, ART.rng(seed || 7)) : st0(kind, pal, seed); };

  // ================== 造景（js/ui_local3d.js build 呼叫） ==================
  // 這一區不能被樹擋住、不能有霧蓋住的點：可互動物件（SD.INTER 每個小地點的營地、柴、翻找處、採集點、建築、物件）、站位、小地點、擺設表的 clear
  function clearOf(W) {
    const A = W.A, I = SD.INTER[W.a] || {}, out = [];
    const pt = (p, r) => { if (Array.isArray(p) && typeof p[0] === 'number') out.push([p[0], p[1], r]); };
    const bx = (b) => { if (Array.isArray(b) && b.length >= 6) out.push([(b[0] + b[3]) / 2, (b[2] + b[5]) / 2, Math.max(b[3] - b[0], b[5] - b[2]) / 2 + 0.6]); };
    Object.keys(I).forEach((k) => {
      const q = I[k]; if (!q || Array.isArray(q)) return;
      ['fire', 'wood', 'look', 'track0'].forEach((f) => pt(q[f], 1.5));
      ['herb', 'ore', 'track'].forEach((f) => (q[f] || []).forEach((p) => pt(p, 1.4)));
      (q.blds || []).forEach(bx); bx(q.spot); (q.objs || []).forEach((o) => { bx(o.box); pt(o.at, 1.2); });
    });
    Object.keys(A.spots || {}).forEach((k) => { pt(A.spots[k].at, 1.0); pt(A.spots[k].stand, 1.2); });
    (A.clear || []).forEach((c) => out.push(c));
    return out;
  }
  // 樹會不會擋住某一點：樹在那一點前面（z 大＝離鏡頭近），左右在樹寬裡、前後在樹高投下的那一段裡
  function covers(t, p, pitch) {
    const k = Math.cos(pitch * 0.4) / Math.sin(pitch);
    return Math.abs(p[0] - t[0]) < t[2] / 2 * 0.85 + p[2] && p[1] < t[1] + p[2] * 0.5 && p[1] > t[1] - t[3] * k - p[2];
  }
  function sway(W, m, amp) {
    const prev = m.onBeforeCompile, a = amp.toFixed(3);
    m.onBeforeCompile = (sh) => {
      prev(sh); sh.uniforms.uSwayT = W.swayT;
      sh.vertexShader = 'uniform float uSwayT;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n\t{ float ph = 0.0;\n#ifdef USE_INSTANCING\n\tph = instanceMatrix[3].x * 0.55 + instanceMatrix[3].z * 0.3;\n#endif\n\ttransformed.x += sin( uSwayT * 1.6 + ph ) * ' + a + ' * position.y; }');
    };
    m.customProgramCacheKey = () => 'shl3d-lit-sway' + a;
  }
  // N6 成片樹林：回傳 { trees: [[x, z, 寬, 高], …], meshes }
  function forest(W, X, f) {
    const T = X.T(), A = W.A, r = ART.rng(f.seed || 17), hy = (x, z) => X.hAt(W, x, z), pitch = A.cam.pitch * Math.PI / 180, clr = W.clear || (W.clear = clearOf(W));
    const kinds = f.kinds || [['grove', 2.6, 3.6]], vars = f.vars || 3, gap = f.gap || 1.2, sz = f.size || [0.8, 1.25], zones = f.zones, area = zones.reduce((s, q) => s + q[2] * q[3], 0);
    const groups = [];
    kinds.forEach((kd, ki) => { for (let v = 0; v < vars; v++) groups.push({ kd, ki, cv: ART.standTex(kd[0], W.pal, (f.seed || 17) * 7 + ki * 31 + v * 13 + 1), list: [] }); });
    const trees = [];
    for (let tries = 0; trees.length < f.n && tries < f.n * 40; tries++) {
      let u = r() * area, z0 = zones[0]; for (const q of zones) { u -= q[2] * q[3]; if (u <= 0) { z0 = q; break; } }
      const a = r() * Math.PI * 2, d = Math.sqrt(r()), x = z0[0] + Math.cos(a) * d * z0[2], z = z0[1] + Math.sin(a) * d * z0[3];
      const gi = Math.floor(r() * groups.length), G = groups[gi], s = sz[0] + r() * (sz[1] - sz[0]), w = G.kd[1] * s, h = G.kd[2] * s;
      if (wet(A, x, z, 0.3) || trees.some((t) => Math.hypot(t[0] - x, (t[1] - z) * 1.3) < gap)) continue;
      const t = [x, z, w, h]; if (clr.some((p) => covers(t, p, pitch) || Math.hypot(p[0] - x, p[1] - z) < p[2])) continue;
      trees.push(t); G.list.push([x, z, s, r() < 0.5 ? -1 : 1, (r() - 0.5) * (f.lean === undefined ? 0.12 : f.lean), 0.82 + r() * 0.3]);
    }
    const tilt = (f.tilt === undefined ? 0.6 : f.tilt) * pitch, O = new T.Object3D(), meshes = [];
    groups.forEach((G) => {
      if (!G.list.length) return;
      const geo = new T.PlaneGeometry(G.kd[1], G.kd[2]); geo.translate(0, G.kd[2] / 2, 0);
      const m = X.phong({ map: X.tx(G.cv), alphaTest: 0.5, side: T.DoubleSide }); if (f.sway) sway(W, m, f.sway);
      const im = new T.InstancedMesh(geo, m, G.list.length);
      G.list.forEach((q, i) => {
        O.position.set(q[0], hy(q[0], q[1]) - 0.04, q[1]); O.rotation.set(-tilt, 0, q[4]); O.scale.set(q[2] * q[3], q[2] * (0.92 + (q[5] - 0.82) * 0.4), 1); O.updateMatrix(); im.setMatrixAt(i, O.matrix);
        im.setColorAt(i, new T.Color().setScalar(q[5]));
      });
      im.instanceMatrix.needsUpdate = true; im.castShadow = f.shadow !== false; im.receiveShadow = false; im.userData.o3ov = 1; W.scene.add(im); meshes.push(im);
    });
    (W.trees = W.trees || []).push(...trees);
    return { trees, meshes };
  }

  // N3 水面：沿折線一條帶子，貼圖是會流的水紋（深淺兩色＋亮的波光）；emissive 映著天色（白天青、黃昏橘、夜裡暗藍）
  const SKY = { day: 0x16262c, dawn: 0x1c2636, dusk: 0x3a2418, night: 0x050a14 };
  function waterTex(w, seed) {
    const [c, g] = cnv(32, 32), r = ART.rng(seed), col = (w.col || ['#24403e', '#3a6664']).map(hex);
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const v = 0.5 + 0.5 * Math.sin(x * 0.4 + Math.sin(y * 0.5) * 1.6) * Math.cos(y * 0.3), k = v + BAY[(y & 3) * 4 + (x & 3)] * 0.5 > 0.55 ? 1 : 0, q = col[k]; R(g, x, y, 1, 1, 'rgb(' + q.join(',') + ')'); }
    for (let i = 0; i < (w.kind === 'marsh' ? 3 : 9); i++) { const x = r() * 32, y = r() * 32, L = 2 + r() * 4; R(g, x, y, L, 1, i % 3 ? '#7aa4a0' : '#d8ecea'); }   // 波光
    if (w.kind === 'marsh') for (let i = 0; i < 5; i++) { const x = r() * 28, y = r() * 32, L = 4 + r() * 6; ['#4a3a52', '#3a4a3a', '#5a5a3a'].forEach((q, j) => R(g, x + j * 2, y + (j % 2), L * (1 - j * 0.25), 1, q)); }   // DEV-ART3-o：油光（紫、綠、黃一抹一抹）
    return c;
  }
  function water(W, X, w, i) {
    const T = X.T(), s = prep(w), P = s.pts, half = s.hw + s.bank * 0.7, y = level(s), pos = [], uv = [], idx = [];
    let L = 0;
    P.forEach((p, k) => {
      const a = P[Math.max(0, k - 1)], b = P[Math.min(P.length - 1, k + 1)], tx0 = b[0] - a[0], tz0 = b[1] - a[1], tl = Math.hypot(tx0, tz0) || 1, nx = -tz0 / tl, nz = tx0 / tl;
      if (k) L += Math.hypot(p[0] - P[k - 1][0], p[1] - P[k - 1][1]);
      pos.push(p[0] + nx * half, y, p[1] + nz * half, p[0] - nx * half, y, p[1] - nz * half); uv.push(L / 2, 0, L / 2, half);
      if (k) { const o = (k - 1) * 2; idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
    });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const tex = X.tx(waterTex(w, 41 + i * 7), true), mat = X.phong({ map: tex, specular: 0x8090a0, shininess: 60, emissive: new T.Color(SKY.day), transparent: true, opacity: w.kind === 'marsh' ? 0.95 : 0.88, side: T.DoubleSide });
    const m = X.mesh(g, mat, false, true); m.renderOrder = 1; m.userData.water = 1; W.scene.add(m);
    const flow = w.flow === undefined ? 0.35 : w.flow;
    W.anim.push((t) => { tex.offset.x = -t * flow / 2; tex.offset.y = Math.sin(t * 0.7 + i) * 0.04; mat.emissive.setHex(SKY[W.phase] || SKY.day); });
    const o = { mesh: m, mat, tex, spec: w, level: y };
    (W.waters = W.waters || []).push(o);
    return o;
  }

  // N7 貼地霧帶：一片躺平、分格的面（頂點透明度＝四邊淡出＋可互動物件四周淡開），貼圖是一團團的霧、慢慢飄
  const FOG = { day: 0xe8f2ec, dawn: 0xd8dce8, dusk: 0xf0b49a, night: 0x5e78b0 };
  function fogTex(seed) {
    const [c, g] = cnv(64, 32), r = ART.rng(seed), F = new Float32Array(64 * 32);
    for (let k = 0; k < 18; k++) { const bx = r() * 64, by = r() * 32, rx = 6 + r() * 12, ry = 3 + r() * 6; for (let y = 0; y < 32; y++) for (let x = 0; x < 64; x++) { const dx = Math.min(Math.abs(x - bx), 64 - Math.abs(x - bx)) / rx, dy = Math.min(Math.abs(y - by), 32 - Math.abs(y - by)) / ry, d = dx * dx + dy * dy; if (d < 1) F[y * 64 + x] += (1 - d) * 0.6; } }
    for (let y = 0; y < 32; y++) for (let x = 0; x < 64; x++) { const a = Math.round(clamp(F[y * 64 + x] + BAY[(y & 3) * 4 + (x & 3)] * 0.25, 0, 1) * 4) / 4; if (a > 0) { g.globalAlpha = a; R(g, x, y, 1, 1, '#ffffff'); } }
    return c;
  }
  function fogband(W, X, f, i) {
    const T = X.T(), hy = (x, z) => X.hAt(W, x, z), clr = W.clear || (W.clear = clearOf(W)), nx = Math.max(2, Math.ceil(f.w / 0.5)), nz = Math.max(2, Math.ceil(f.d / 0.5));
    const g = new T.PlaneGeometry(f.w, f.d, nx, nz), p = g.attributes.position, uv = g.attributes.uv, col = new Float32Array(p.count * 4), y0 = (f.y === undefined ? 0.35 : f.y) + hy(f.at[0], f.at[1]);
    for (let k = 0; k < p.count; k++) {
      const lx = p.getX(k), lz = -p.getY(k), x = f.at[0] + lx, z = f.at[1] + lz;
      let a = sm(0, 0.3, 0.5 - Math.abs(lx) / f.w) * sm(0, 0.3, 0.5 - Math.abs(lz) / f.d);
      clr.forEach((q) => { a *= sm(q[2] * 0.7, q[2] * 1.5, Math.hypot(q[0] - x, q[1] - z)); });
      col.set([1, 1, 1, a], k * 4); uv.setXY(k, uv.getX(k) * f.w / 8, uv.getY(k) * f.d / 8);
    }
    g.setAttribute('color', new T.Float32BufferAttribute(col, 4));
    const tex = X.tx(fogTex(f.seed || 9 + i * 5), true), mat = new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, vertexColors: true, opacity: f.k || 0.5, fog: true, color: FOG.day });
    tex.magFilter = T.LinearFilter;   // 霧是軟的（其他貼圖照舊一格一格）
    const m = new T.Mesh(g, mat); m.rotation.x = -Math.PI / 2; m.position.set(f.at[0], y0, f.at[1]); m.renderOrder = 3; m.userData.o3ov = 1; m.userData.fog = 1; W.scene.add(m);
    const dr = f.drift || [0.015, 0.004];
    W.anim.push((t) => { tex.offset.set(t * dr[0], t * dr[1]); mat.color.setHex(FOG[W.phase] || FOG.day); mat.opacity = (f.k || 0.5) * (W.fogK || 1) * (W.phase === 'night' ? 0.8 : 1); });
    const o = { mesh: m, mat, spec: f };
    (W.fogs = W.fogs || []).push(o);
    return o;
  }
  // 光柱：白天、天晴、從樹縫斜照下來（加法混色的長條，面向鏡頭）
  function shaft(W, X, s) {
    const T = X.T(), hy = (x, z) => X.hAt(W, x, z), m = new T.Mesh(new T.PlaneGeometry(s.w || 0.9, s.h || 7), new T.MeshBasicMaterial({ map: X.tx(ART.beamTex()), color: 0xfff0c8, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, fog: false, side: T.DoubleSide }));
    m.position.set(s.at[0], (s.h || 7) / 2 * 0.8 + hy(s.at[0], s.at[1]), s.at[1]); m.rotation.set(-W.A.cam.pitch * Math.PI / 180 * 0.5, 0, -0.42); m.renderOrder = 4; m.userData.o3ov = 1; W.scene.add(m);
    W.anim.push((t) => { const on = W.phase === 'day' && !(W.wx && (W.wx.rain || W.wx.snow)); m.visible = on; m.material.opacity = on ? (s.k || 0.22) * (W.wx && W.wx.sun ? W.wx.sun : 1) * (0.85 + 0.15 * Math.sin(t * 0.5 + s.at[0])) : 0; });
    return m;
  }

  // DEV-ART3-p N4 深坑：levels 的 { k: 'pit', at, rr, h（負的、深）, top（坑底平的那一圈，越大壁越陡）, rot, strata: [由上到下的地層色…], glow: 坑底的光色, pulse: 一明一暗的快慢 }
  //   地面照 moundAt 挖下去；朝鏡頭的那半圈坑壁（北壁）蓋一片地層斷面（一條條的色帶、裂紋，最底下一層自己發光）；坑底一片會呼吸的光（W.pits[i].glow；k 調亮暗）
  function strataTex(q) {
    const cols = (q.strata || ['#6a5e50', '#2a2622', '#8a5a32', '#4e4840', '#3a1e18']).map(hex), glow = hex(q.glow || '#d8462a'), n = cols.length + 1, [c, g] = cnv(16, 64), [e, ge] = cnv(16, 64), r = ART.rng(31);
    for (let y = 0; y < 64; y++) {
      const b = Math.min(n - 1, Math.floor(y / 64 * n + Math.sin(y * 0.7) * 0.15)), last = b === n - 1;
      for (let x = 0; x < 16; x++) {
        const v = BAY[(y & 3) * 4 + (x & 3)] * 0.12 + (h2(x, y) - 0.5) * 0.1, base = last ? glow.map((k) => k * (0.45 + 0.55 * (y / 64 - (n - 1) / n) * n)) : cols[b], k = 1 + v;
        R(g, x, y, 1, 1, 'rgb(' + base.map((q0) => clamp(Math.round(q0 * k), 0, 255)).join(',') + ')');
        R(ge, x, y, 1, 1, last ? 'rgb(' + glow.join(',') + ')' : '#000000');
      }
    }
    for (let i = 0; i < 9; i++) { let x = r() * 16, y = r() * 50; for (let k = 0; k < 10; k++) { R(g, x, y, 1, 1, '#140e0c'); x += (r() - 0.5) * 1.6; y += 1; } }   // 裂紋
    return [c, e];
  }
  function pit(W, X, q) {
    const T = X.T(), hy = W.hy || (() => 0), rot = q.rot || 0, cr = Math.cos(rot), sr = Math.sin(rot), top = q.top || 0.8, NA = 40, NR = 6, pos = [], uv = [], idx = [];
    const wp = (d, th) => { const lx = q.rr[0] * d * Math.cos(th), lz = q.rr[1] * d * Math.sin(th); return [q.at[0] + lx * cr - lz * sr, q.at[1] + lx * sr + lz * cr]; };
    for (let j = 0; j <= NA; j++) {
      const th = Math.PI - 0.3 + (Math.PI + 0.6) * j / NA;
      for (let k = 0; k <= NR; k++) { const d = 1 - (1 - top) * k / NR - 0.05, p = wp(d, th), y = k === NR ? q.h + 0.02 : Math.max(q.h, hy(p[0], p[1])) + 0.03; pos.push(p[0], y, p[1]); uv.push(j / NA * q.rr[0] * 1.6, 1 - Math.min(1, -y / -q.h)); }
      if (j) for (let k = 0; k < NR; k++) { const a = (j - 1) * (NR + 1) + k, b = a + NR + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const [tc, te] = strataTex(q), tex = X.tx(tc), etx = X.tx(te); tex.wrapS = etx.wrapS = T.RepeatWrapping;
    const mat = X.phong({ map: tex, emissive: new T.Color(0xffffff), emissiveMap: etx, emissiveIntensity: 0.6, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
    const wall = X.mesh(g, mat, false, true); wall.userData.strata = 1; W.scene.add(wall);
    const gm = new T.MeshBasicMaterial({ color: new T.Color(q.glow || '#d8462a'), transparent: true, opacity: 0.8, depthWrite: false, fog: false }), gl = new T.Mesh(new T.CircleGeometry(1, 24), gm);
    gl.rotation.x = -Math.PI / 2; gl.rotation.z = -rot; gl.scale.set(q.rr[0] * top, q.rr[1] * top, 1); gl.position.set(q.at[0], q.h + 0.06, q.at[1]); gl.renderOrder = 2; gl.userData.o3ov = 1; W.scene.add(gl);
    const o = { wall, mat, glow: gl, gm, spec: q, k: 1 };
    W.anim.push((t) => { const b = 0.5 + 0.5 * Math.sin(t * (q.pulse || 0.9)), n = W.phase === 'night' ? 1.25 : W.phase === 'dusk' ? 1.05 : 0.85; gm.opacity = clamp((0.45 + 0.3 * b) * n * o.k, 0, 1); mat.emissiveIntensity = (0.35 + 0.35 * b) * n * o.k; });
    (W.pits = W.pits || []).push(o);
    return o;
  }

  // ================== DEV-ART3-o：沼水面（water 的 kind:'marsh'）與棧道（A.decks） ==================
  // 沼那一筆多的欄位（都可不寫）：bubbles 冒泡處幾個（沒寫＝照長度）、bones 浮骨幾根、scum 泡沫幾片、seed。
  //   冒泡：水面鼓起一顆暗亮的泡、破掉、一圈漣漪往外散（每顆各自的週期；fx=0 時停在一格）；浮骨：半沉的長骨與頭骨（白）；泡沫：一片片灰白的浮沫。
  //   W.marsh＝[{ spec, at: [[x, z, 週期, 相位], …], level }]（測試讀）。
  function marshPts(A, s, n, r, keep) {   // 水面裡（離岸 ≥ keep）隨機 n 個點
    const out = [];
    for (let k = 0; out.length < n && k < n * 30; k++) {
      const i = Math.floor(r() * (s.pts.length - 1)), p = s.pts[i], q = s.pts[i + 1], tx = q[0] - p[0], tz = q[1] - p[1], tl = Math.hypot(tx, tz) || 1, f = (r() * 2 - 1) * Math.max(0, s.hw - keep);
      const x = p[0] - tz / tl * f, z = p[1] + tx / tl * f; if (deckAt(A, x, z) !== null || dist(s, x, z) > s.hw - keep) continue; out.push([x, z]);
    }
    return out;
  }
  function marsh(W, X, o, i) {
    const T = X.T(), A = W.A, w = o.spec, s = prep(w), r = ART.rng((w.seed || 61) + i * 13), y = o.level, O = new T.Object3D(), len = s.pts.length * 0.35;
    // 冒泡：鼓起的泡（半球，暗、亮點）＋漣漪（加法混色的圈，越散越淡）
    const at = marshPts(A, s, w.bubbles === undefined ? Math.round(clamp(len * s.hw * 0.25, 4, 14)) : w.bubbles, r, 0.4).map((p) => [p[0], p[1], 2.2 + r() * 2.8, r() * 10]);
    const dome = new T.InstancedMesh(new T.SphereGeometry(1, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), X.phong({ color: 0x24261c, specular: 0xb8c0a8, shininess: 90 }), at.length);
    const rg = new T.RingGeometry(0.82, 1, 18); rg.rotateX(-Math.PI / 2);
    const ring = new T.InstancedMesh(rg, new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, blending: T.AdditiveBlending, depthWrite: false, fog: true }), at.length);
    [dome, ring].forEach((m) => { m.castShadow = false; m.receiveShadow = false; m.frustumCulled = false; m.userData.o3ov = 1; m.renderOrder = 2; W.scene.add(m); });
    for (let k = 0; k < at.length; k++) ring.setColorAt(k, new T.Color(0));
    const put = (m, k, x, yy, z, sx, sy) => { O.position.set(x, yy, z); O.rotation.set(0, 0, 0); O.scale.set(sx, sy, sx); O.updateMatrix(); m.setMatrixAt(k, O.matrix); };
    const step = (t) => {
      const c = new T.Color(), b = (SD.MOOD[W.phase] || SD.MOOD.day).lamp > 0.5 ? 0.55 : 1;   // 夜裡漣漪暗一點
      at.forEach((q, k) => {
        const u = ((t + q[3]) / q[2]) % 1, g = sm(0, 0.42, u), up = u < 0.46 ? 0.04 + 0.16 * g : 0, ru = clamp((u - 0.46) / 0.54, 0, 1);
        put(dome, k, q[0], y - 0.01, q[1], up || 0.0001, (up || 0.0001) * 0.8);
        put(ring, k, q[0], y + 0.012, q[1], 0.12 + ru * 0.85, 1); ring.setColorAt(k, c.setScalar(u >= 0.46 ? (1 - ru) * 0.7 * b : 0));
      });
      dome.instanceMatrix.needsUpdate = true; ring.instanceMatrix.needsUpdate = true; ring.instanceColor.needsUpdate = true;
    };
    step(0); W.anim.push(step);
    o.mat.specular.setHex(0x3a4038); W.anim.push(() => o.mat.emissive.multiplyScalar(0.3));   // 沼：比溪黑、反光收著（像油）
    // 浮骨：半沉的長骨（兩頭圓）、露半顆的頭骨；泡沫：灰白的一片片（貼圖一張、一批畫完）
    const bone = X.phong({ color: 0xd8d2bc }), nb = w.bones === undefined ? Math.round(clamp(len * 0.4, 2, 8)) : w.bones, bp = marshPts(A, s, nb, r, 0.5);
    const G = new T.Group();
    bp.forEach((p, k) => {
      if (k % 3 === 2) { const m = X.mesh(new T.SphereGeometry(0.17, 7, 5, 0, Math.PI * 2, 0, Math.PI / 2), bone, false, false); m.position.set(p[0], y - 0.04, p[1]); m.scale.set(1, 0.85, 1.15); G.add(m); const e = X.mesh(new T.BoxGeometry(0.06, 0.03, 0.04), X.phong({ color: 0x1a1814 }), false, false); e.position.set(p[0] - 0.05, y + 0.1, p[1] + 0.15); G.add(e); const e2 = e.clone(); e2.position.x += 0.1; G.add(e2); return; }
      const a = r() * Math.PI, L = 0.45 + r() * 0.35, m = X.mesh(new T.CylinderGeometry(0.035, 0.035, L, 5), bone, false, false); m.rotation.set(0, a, Math.PI / 2); m.position.set(p[0], y + 0.01, p[1]); G.add(m);
      [-1, 1].forEach((f) => { const n = X.mesh(new T.SphereGeometry(0.06, 5, 4), bone, false, false); n.position.set(p[0] + Math.cos(a) * L / 2 * f, y + 0.02, p[1] - Math.sin(a) * L / 2 * f); G.add(n); });
    });
    const scv = ART.cnv(24, 16), sg = scv.getContext('2d');
    for (let k = 0; k < 60; k++) { const a = r() * 6.28, d = Math.sqrt(r()), x = 12 + Math.cos(a) * d * 10, yy = 8 + Math.sin(a) * d * 6; R(sg, x, yy, 1 + (r() < 0.4 ? 1 : 0), 1, ['#4e5042', '#626452', '#7a7a64'][Math.floor(r() * 3)]); }
    const sm2 = X.phong({ map: X.tx(scv), transparent: true, alphaTest: 0.3, depthWrite: false }), ns = w.scum === undefined ? Math.round(clamp(len * 0.25, 2, 6)) : w.scum;
    marshPts(A, s, ns, r, 0.3).forEach((p) => { const m = X.mesh(new T.PlaneGeometry(1.4 + r(), 0.9 + r() * 0.5), sm2, false, true); m.rotation.set(-Math.PI / 2, 0, r() * 3); m.position.set(p[0], y + 0.006, p[1]); m.renderOrder = 1; G.add(m); });
    G.children.forEach((m) => { m.userData.o3ov = 1; });
    W.scene.add(G);
    (W.marsh = W.marsh || []).push({ spec: w, at, level: y, dome, ring });
  }
  // 棧道：沿折線一塊塊橫鋪的竹板（高低、顏色錯一點），兩邊每隔一段一根樁插到水底
  function decks(W, X) {
    const T = X.T(), A = W.A, O = new T.Object3D(), pl = [], po = [], r = ART.rng(71);
    (A.decks || []).forEach((d) => {
      const s = prep(d), P = s.pts, y = d.y || 0.3; let acc = 0;
      for (let i = 1; i < P.length; i++) {
        const a = P[i - 1], b = P[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ang = Math.atan2(b[0] - a[0], b[1] - a[1]);
        for (let u = 0; u < L; u += 0.26) { const x = a[0] + (b[0] - a[0]) * u / L, z = a[1] + (b[1] - a[1]) * u / L; pl.push([x, y - 0.03 + (r() - 0.5) * 0.03, z, ang + (r() - 0.5) * 0.08, s.hw * 2 * (0.9 + r() * 0.15), 0.6 + r() * 0.4]); }
        for (acc += L; acc > 1.3; acc -= 1.3) [-1, 1].forEach((f) => { const nx = Math.cos(ang) * f * s.hw, nz = -Math.sin(ang) * f * s.hw; po.push([b[0] + nx, b[1] + nz, y]); });
      }
    });
    if (!pl.length) return;
    const pm = new T.InstancedMesh(new T.BoxGeometry(1, 0.05, 0.22), X.phong({ color: 0x8a7a4c }), pl.length);
    pl.forEach((q, k) => { O.position.set(q[0], q[1], q[2]); O.rotation.set(0, q[3] + Math.PI / 2, 0); O.scale.set(q[4], 1, 1); O.updateMatrix(); pm.setMatrixAt(k, O.matrix); pm.setColorAt(k, new T.Color().setScalar(0.75 + q[5] * 0.3)); });
    const sk = new T.InstancedMesh(new T.CylinderGeometry(0.06, 0.07, 1, 5), X.phong({ color: 0x3a2e1e }), po.length);
    po.forEach((q, k) => { const bot = -1.2; O.position.set(q[0], (q[2] + 0.18 + bot) / 2, q[1]); O.rotation.set(0, 0, 0); O.scale.set(1, q[2] + 0.18 - bot, 1); O.updateMatrix(); sk.setMatrixAt(k, O.matrix); });
    [pm, sk].forEach((m) => { m.castShadow = true; m.receiveShadow = true; m.userData.o3ov = 1; W.scene.add(m); });
    W.decks = { planks: pl.length, posts: po.length };
  }

  function build(W, X) {
    const A = W.A; if (!W.anim) W.anim = [];
    (A.levels || []).forEach((q) => { if (q.k === 'pit') pit(W, X, q); });   // DEV-ART3-p 深坑的斷面與坑底的光
    if (!W.swayT) { W.swayT = { value: 0 }; W.anim.push((t) => { W.swayT.value = t; }); }
    (A.water || []).forEach((w, i) => { const o = water(W, X, w, i); if (w.kind === 'marsh') marsh(W, X, o, i); });   // DEV-ART3-o：沼另加冒泡、浮骨、泡沫
    if (A.decks) decks(W, X);
    (A.forest || []).forEach((f) => forest(W, X, f));
    (A.fog || []).forEach((f, i) => fogband(W, X, f, i));
    (A.shafts || []).forEach((s) => shaft(W, X, s));
  }

  SD.TERRAIN = { field, wet, groundGeo, build, water, forest, fogband, shaft, sway, clearOf, covers, prep, dist, level, FLORA, deckAt, marsh, pit, ridgeAt };
})();
