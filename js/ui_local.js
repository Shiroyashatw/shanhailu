/* 《山海錄》DEV-ART2-d 地方場景（SPEC-ART2 第 4 節「地方場景」、5.1–5.4、6.5–6.6、7.3–7.4、8.1–8.2）：赤石廢礦、灰窯鎮兩處的直切片。
 * 須在 js/stage.js、js/icons_stand.js、js/ui_trip.js 之後、js/ui.js 之前載入；js/ui.js renderCenter 在 WUI.mount 之前呼叫 after()。
 * 規則不動：只換舞台（上半部）。DOM 照舊由 js/ui.js 的 sceneWild、sceneStreet 畫，這裡只把可點的東西搬到立牌上：
 *   小地點 spot-*（ART2-a 的按鈕，testid 與點了的行為不變）變成立牌上方的名牌；採集點 gpt-*、營火排到目前那張立牌腳下；
 *   城鎮的 bld-*、bld-gate 對到建築立牌、街上的人照透視挪位；路人沿原本的街線走（js/ui.js walkerStyle 問 walker()），換成 16×24 的走路幀。
 * ・地面：一塊往後倒的地（遠的窄、近的寬；假透視，Q5 甲）。平的地面（796×520，城鎮＝平面圖的座標）一列一列畫成梯形；立牌依腳底 y 排先後，越遠越小。
 *   赤石廢礦的地是程式畫的赭石礦坡；灰窯鎮的地是平面圖本身（建築挖掉、褪成淡墨），建築從同一張圖照外框切出來、地面的邊去掉（Q6 甲）。
 * ・光：時辰與天候沿用舞台的調色（SHL_STAGE.mood）；霧與不動的雨雪烤成一層；黃昏與夜裡燈與窗加一圈暖光。
 * ・主角：DOM 小圖（共用 js/ui_trip.js 的 .trip-w：影子、夜裡提燈、暖光），站在目前的小地點旁。點別的小地點＝區內走動：
 *   規則照 ART2-a（game.js 一次結算），結算完的那一筆 HOOKS.lastTrip 是區內走動時，小人從原本的立牌走到新的立牌（長度同趕路公式、選單「快」減半），
 *   點一下、空白鍵、Esc 跳過。不播：?fx=0、系統要求減少動態、選單「趕路演出：不演」。
 * ・其他區與城鎮不動；舞台沒打開（?art=0、沒有 WebGL、載入失敗、太慢）時整個退回原本的像素畫面（不畫小人）。
 * 測試用：SHL_LOCAL.state() 目前的場景、立牌與名牌的位置。 */
'use strict';

(function () {
  const ST = window.SHL_STAGE, SS = window.SHL_STAND, D = window.SHL_DATA;
  if (!ST || !SS || !D) return;
  const K = () => window.SHL && window.SHL._k, SITES = () => window.SHL_SITES, SC = () => window.SHL_SCENES, TRIP = () => window.SHL_TRIP;
  const W = 796, FH = 520;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // 三種視角：城鎮（520 高）、城鎮外的小地點（野外畫面 404 高，鎮看起來小一點）、礦坡（404 高，遠近差大一點）
  const VIEW = { town: { y0: 34, y1: 520, s0: 0.72, vs: 1, h: 520 }, edge: { y0: 44, y1: 404, s0: 0.72, vs: 0.74, h: 404 }, ore: { y0: 84, y1: 404, s0: 0.6, vs: 1, h: 404 } };
  // 每一區：小地點立牌（at＝平的地面上的腳底；scr＝直接給舞台座標，舞台邊緣用）。順序就是名牌的 Tab 順序（左到右）
  const AREA = {
    chishi: {
      ground: 'ore', view: { wild: 'ore' },
      spots: { yk11: { at: [150, 170], prop: 'pitOld' }, yk08: { at: [130, 380], prop: 'hut' }, chishi: { at: [398, 150], prop: 'pit' }, yk12: { at: [660, 380], prop: 'pitNew' }, yk06: { at: [650, 140], prop: 'vein' } },
      lamps: { chishi: [[10, -20]], yk11: [[10, -20]], yk12: [[10, -20]], yk08: [[-14, -16]] },   // 坑裡的燈、礦戶的窗（相對腳底，原生格）
    },
    huiyao: {
      ground: 'plan', plan: 'plan_huiyao', view: { town: 'town', wild: 'edge' },
      spots: { gd12: { scr: { town: [60, 204], edge: [66, 250] }, prop: 'shack', k: 1 }, huiyao: { at: [470, 486] }, gd11: { scr: { town: [738, 204], edge: [732, 250] }, prop: 'toll', k: 1 } },
      well: [185, 119, 30, 34], gate: true,
      lamps: [[113, 80], [249, 126], [184, 226], [214, 226], [300, 86], [340, 86], [100, 74], [60, 74]],   // 平面圖上的燈籠、窗（原生格）
    },
  };
  const FIGV = { fig_man: 'man', fig_woman: 'woman', fig_elder: 'elder', fig_child: 'child', fig_soldier: 'soldier' };

  // ---------- 透視：平的地面 (x, y) → 舞台 [x, y, 遠近倍數 s] ----------
  function proj(V, x, y) {
    const t = clamp(y / FH, -0.2, 1.1), z = 1 + (1 - t) * (1 / V.s0 - 1), s = 1 / z;
    return [W / 2 + (x - W / 2) * s, V.y0 + (V.y1 - V.y0) * (s - V.s0) / (1 - V.s0), s];
  }
  const kOf = (V, s, base) => Math.max(1, Math.round(base * s * V.vs * 4) / 4);   // 放大倍數取 0.25 的倍數：像素寬窄比較勻

  function cfgOf(S) {
    if (!S || !(S.scene === 'wild' || (S.scene === 'town' && !S.townTab))) return null;
    const T = SITES(); if (!T || !T.areaOf) return null;
    const a = T.areaOf(S.loc), A = AREA[a]; if (!A || !A.spots[S.loc]) return null;
    const vk = A.view[S.scene === 'town' ? 'town' : 'wild']; if (!vk) return null;
    ST.ensure(); if (!ST.on()) return null;
    return { a, A, vk, V: VIEW[vk], town: S.scene === 'town' };
  }

  // ---------- 灰窯鎮的平面圖（js/scenes_town.js 的 data URL；解碼是非同步的） ----------
  const PLAN = {};
  function planImg(id) {
    if (PLAN[id]) return PLAN[id].ok ? PLAN[id].img : null;
    const u = SC() && SC().planUrl && SC().planUrl(id); if (!u) return null;
    const img = new Image(), P = PLAN[id] = { img, ok: false };
    img.onload = () => { P.ok = true; refresh(); };
    img.src = u;
    return null;
  }
  const GROUNDC = ['#1b1815', '#27231d', '#211e19', '#161411', '#2c2822', '#1d1a16', '#2d2a26', '#3a3631', '#151310', '#292622', '#33302b', '#2a2723', '#35312a', '#12100e', '#131211', '#0e0d0c', '#191715', '#191613'].map((c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]);
  const isGround = (d, i) => { for (let k = 0; k < GROUNDC.length; k++) { const c = GROUNDC[k]; if (Math.abs(d[i] - c[0]) + Math.abs(d[i + 1] - c[1]) + Math.abs(d[i + 2] - c[2]) <= 14) return true; } return false; };
  // 從平面圖切一塊（原生格）；修邊：從外框往裡，跟地面同色、連在一起的像素去掉
  const CROP = {};
  function crop(img, r) {
    const key = r.join(','); if (CROP[key]) return CROP[key];
    const c = document.createElement('canvas'); c.width = r[2]; c.height = r[3];
    const g = c.getContext('2d'); g.drawImage(img, r[0], r[1], r[2], r[3], 0, 0, r[2], r[3]);
    const im = g.getImageData(0, 0, r[2], r[3]), d = im.data, w = r[2], h = r[3], seen = new Uint8Array(w * h), q = [];
    for (let x = 0; x < w; x++) q.push(x, (h - 1) * w + x, w + x); for (let y = 0; y < h; y++) q.push(y * w, y * w + w - 1);
    while (q.length) { const p = q.pop(); if (seen[p]) continue; seen[p] = 1; if (!isGround(d, p * 4)) continue; d[p * 4 + 3] = 0; const x = p % w, y = (p / w) | 0; if (x > 0) q.push(p - 1); if (x < w - 1) q.push(p + 1); if (y > 0) q.push(p - w); if (y < h - 1) q.push(p + w); }
    g.putImageData(im, 0, 0);
    return (CROP[key] = c);
  }

  // ---------- 地面 ----------
  function rnd(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function blob(g, x, y, rx, ry, col) { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fill(); }
  // 赤石廢礦：赭石礦坡，礦渣、地層、一條礦車軌、幾條踩出來的小路
  function oreFlat(A) {
    const c = cv(W, FH), g = c.getContext('2d'), r = rnd(3301), ft = (id) => A.spots[id].at;
    g.fillStyle = '#e6dcc6'; g.fillRect(0, 0, W, FH);
    const top = g.createLinearGradient(0, 0, 0, FH); top.addColorStop(0, 'rgba(150,86,46,.34)'); top.addColorStop(0.45, 'rgba(160,98,56,.16)'); top.addColorStop(1, 'rgba(160,110,70,.05)');
    g.fillStyle = top; g.fillRect(0, 0, W, FH);
    for (let i = 0; i < 46; i++) blob(g, r() * W, r() * FH, 60 + r() * 160, 18 + r() * 46, 'rgba(' + (140 + (r() * 40 | 0)) + ',' + (80 + (r() * 30 | 0)) + ',46,' + (0.04 + r() * 0.08).toFixed(3) + ')');
    g.lineCap = 'round';
    for (let i = 0; i < 26; i++) {   // 地層：淡墨的橫皴
      const y = r() * FH, x0 = r() * W - 100, len = 120 + r() * 260; g.strokeStyle = 'rgba(70,46,28,' + (0.1 + r() * 0.16).toFixed(3) + ')'; g.lineWidth = 1 + r() * 1.6;
      g.beginPath(); for (let k = 0; k <= 12; k++) { const x = x0 + len * k / 12, yy = y + Math.sin(k * 0.9 + i) * 3; if (k) g.lineTo(x, yy); else g.moveTo(x, yy); } g.stroke();
    }
    const path = (pts, w, col, dash) => { g.strokeStyle = col; g.lineWidth = w; g.setLineDash(dash || []); g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke(); g.setLineDash([]); };
    path([ft('yk08'), [260, 300], ft('chishi')], 9, 'rgba(120,84,52,.28)'); path([ft('chishi'), [520, 250], ft('yk12')], 9, 'rgba(120,84,52,.28)');
    path([ft('chishi'), [520, 150], ft('yk06')], 7, 'rgba(120,84,52,.24)'); path([ft('yk11'), [140, 260], ft('yk08')], 7, 'rgba(120,84,52,.24)');
    // 礦車軌：北坑→主坑→南坑，兩條鐵軌、枕木
    const rail = [ft('yk11'), [270, 176], ft('chishi'), [520, 230], [600, 320], ft('yk12')];
    for (let i = 1; i < rail.length; i++) {
      const a = rail[i - 1], b = rail[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L;
      for (let s = 0; s < L; s += 9) { const x = a[0] + (b[0] - a[0]) * s / L, y = a[1] + (b[1] - a[1]) * s / L; g.strokeStyle = 'rgba(74,52,34,.55)'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x - nx * 8, y - ny * 8); g.lineTo(x + nx * 8, y + ny * 8); g.stroke(); }
      [-5, 5].forEach((o) => path([[a[0] + nx * o, a[1] + ny * o], [b[0] + nx * o, b[1] + ny * o]], 1.6, 'rgba(38,30,24,.75)'));
    }
    for (let i = 0; i < 260; i++) {   // 礦渣、碎石：坑口附近多
      const near = r() < 0.5 ? A.spots[['chishi', 'yk11', 'yk12'][i % 3]].at : null, x = near ? near[0] + (r() - 0.5) * 170 : r() * W, y = near ? near[1] + r() * 50 - 10 : r() * FH, s = 1 + r() * (near ? 4 : 2.6);
      blob(g, x, y, s * 1.4, s * 0.8, 'rgba(' + (r() < 0.3 ? '120,70,40' : '38,30,24') + ',' + (0.35 + r() * 0.4).toFixed(2) + ')');
    }
    Object.keys(A.spots).forEach((id) => { const p = A.spots[id].at; blob(g, p[0], p[1] + 4, 70, 16, 'rgba(70,44,26,.14)'); });   // 每個小地點腳下一塊踩實的地
    return c;
  }
  // 灰窯鎮：平面圖本身，建築與井挖掉（填街土色），整張褪成淡墨（往宣紙色拉一半）
  function planFlat(A, img) {
    const c = cv(W, FH), g = c.getContext('2d'), B = SC().buildings[A.plan];
    g.imageSmoothingEnabled = false; g.drawImage(img, 0, 0, W, FH);
    g.fillStyle = '#27231d'; Object.keys(B).forEach((k) => { const b = B[k]; g.fillRect(b[0] + 6, b[1] + 6, b[2] - 12, b[3] - 8); });
    const w = A.well; g.fillRect(w[0] * 2 + 4, w[1] * 2 + 4, w[2] * 2 - 8, w[3] * 2 - 8);
    const im = g.getImageData(0, 0, W, FH), d = im.data, P = [236, 229, 212], m = 0.46;
    for (let i = 0; i < d.length; i += 4) { d[i] = d[i] * (1 - m) + P[0] * m; d[i + 1] = d[i + 1] * (1 - m) + P[1] * m; d[i + 2] = d[i + 2] * (1 - m) + P[2] * m; }
    g.putImageData(im, 0, 0);
    return c;
  }
  // 遠景：宣紙、兩層淡墨遠山（礦區偏赭）、一點留白的霧
  function backdrop(g, V, ochre) {
    g.fillStyle = '#ece5d4'; g.fillRect(0, 0, W, V.h);
    const r = rnd(ochre ? 77 : 78);
    [[0.42, ochre ? 'rgba(150,92,56,.30)' : 'rgba(90,88,84,.22)', 26], [0.75, ochre ? 'rgba(98,62,40,.42)' : 'rgba(60,58,54,.30)', 16]].forEach((L, j) => {
      const base = V.y0 + 10 - j * 4; g.fillStyle = L[1]; g.beginPath(); g.moveTo(0, base + 40);
      for (let x = 0; x <= W; x += 8) g.lineTo(x, base - L[2] * (0.5 + 0.5 * Math.sin(x / (60 + j * 30) + j * 2 + r())) - L[0] * 18 * Math.sin(x / 23 + j));
      g.lineTo(W, base + 40); g.closePath(); g.fill();
    });
    const mist = g.createLinearGradient(0, V.y0 - 6, 0, V.y0 + 16); mist.addColorStop(0, 'rgba(236,229,212,0)'); mist.addColorStop(0.6, 'rgba(236,229,212,.85)'); mist.addColorStop(1, 'rgba(236,229,212,0)');
    g.fillStyle = mist; g.fillRect(0, V.y0 - 6, W, 24);
  }
  const GROUND = {};
  function groundCanvas(C) {
    const key = C.a + '|' + C.vk; if (GROUND[key]) return GROUND[key];
    let flat = null;
    if (C.A.ground === 'ore') flat = oreFlat(C.A);
    else { const img = planImg(C.A.plan); if (!img) return null; flat = planFlat(C.A, img); }
    const V = C.V, c = cv(W, V.h), g = c.getContext('2d');
    backdrop(g, V, C.A.ground === 'ore');
    g.imageSmoothingEnabled = false;
    for (let y = V.y0; y < V.y1; y++) {   // 一列一列：這一列在多遠、取平的地面哪一列、多寬
      const s = V.s0 + (y - V.y0 + 0.5) / (V.y1 - V.y0) * (1 - V.s0), t = 1 - (1 / s - 1) / (1 / V.s0 - 1);
      g.drawImage(flat, 0, clamp(Math.floor(t * FH), 0, FH - 1), W, 1, W / 2 - W / 2 * s, y, W * s, 1);
    }
    const edge = g.createLinearGradient(0, V.y0, 0, V.y0 + 40); edge.addColorStop(0, 'rgba(236,229,212,.95)'); edge.addColorStop(1, 'rgba(236,229,212,0)');   // 地的遠邊淡進紙裡
    g.fillStyle = edge; g.fillRect(0, V.y0, W, 40);
    return (GROUND[key] = c);
  }

  // ---------- 這一處的立牌與可點區（舞台座標；不靠 PixiJS，DOM 先排得出來） ----------
  function stands(C) {
    const V = C.V, A = C.A, out = { spot: {}, bld: {}, extra: [] }, SCN = SC();
    Object.keys(A.spots).forEach((id) => {
      const o = A.spots[id], src = o.prop ? SCN.prop(o.prop) : null;
      let x, y, s;
      if (o.scr) { [x, y] = o.scr[C.vk]; s = 1; } else [x, y, s] = proj(V, o.at[0], o.at[1]);
      const k = o.k ? o.k * (C.vk === 'edge' ? 0.85 : 1) : kOf(V, s, 2), w = src ? src.width * k : 0, h = src ? src.height * k : 0;
      out.spot[id] = { x, y, k, s, w, h, src };
    });
    if (A.ground === 'plan') {
      const B = SCN.buildings[A.plan], img = planImg(A.plan), one = (id, r) => {
        const [x, y, s] = proj(V, (r[0] + r[2] / 2) * 2, (r[1] + r[3]) * 2), k = kOf(V, s, 2);
        return { x, y, k, s, w: r[2] * k, h: r[3] * k, src: img ? crop(img, r) : null };
      };
      Object.keys(B).forEach((bid) => { const b = B[bid]; out.bld[bid] = one(bid, [b[0] / 2, b[1] / 2, b[2] / 2, b[3] / 2]); });
      out.extra.push(one('well', A.well));
    }
    return out;
  }

  // ---------- 舞台上的東西（ground 層藏起來，地面放 tilt 層：跟立牌一樣吃時辰調色） ----------
  let CUR = null, MOUNTED = false, BUILT = '', PIX = [], WRT = null, WSP = null;
  function clearPix() { PIX.forEach((o) => (o.remove ? o.remove() : o.destroy())); PIX = []; if (WSP && WSP.parent) WSP.parent.removeChild(WSP); BUILT = ''; }
  function teardown() {
    if (!MOUNTED) return;
    MOUNTED = false; clearPix();
    const g = ST.layer('ground'); if (g) g.visible = true;
    ST.unmount();
  }
  function build(C, S, R) {
    clearPix();
    const P = window.PIXI, ph = (ST.moodKey() || 'day|clear').split('|'), lit = ph[0] === 'night' || ph[0] === 'dusk';
    const gc = groundCanvas(C);
    if (gc) { const sp = new P.Sprite(ST.canvasTex(gc)); ST.layer('tilt').addChild(sp); PIX.push(sp); }
    const put = (q, dim) => { if (!q.src) return null; const o = ST.stand(q.src, q.x, q.y, { scale: q.k }); if (o && dim) o.sprite.tint = 0xd6cfc0; if (o) PIX.push(o); return o; };
    Object.keys(R.spot).forEach((id) => put(R.spot[id], id !== S.loc));
    Object.keys(R.bld).forEach((id) => put(R.bld[id], false));
    R.extra.forEach((q) => put(q, false));
    if (lit) {   // 第 6 層：燈與窗的暖光（不吃調色）
      const at = [], V = C.V;
      if (Array.isArray(C.A.lamps)) C.A.lamps.forEach((p) => { const q = proj(V, p[0] * 2, p[1] * 2); at.push([q[0], q[1], q[2]]); });
      else Object.keys(C.A.lamps).forEach((id) => { const q = R.spot[id]; C.A.lamps[id].forEach((p) => at.push([q.x + p[0] * q.k, q.y + p[1] * q.k, q.s])); });
      at.forEach((p) => { const g = new P.Sprite(ST.glow().texture); g.anchor.set(0.5); g.blendMode = 'add'; g.position.set(p[0], p[1]); g.width = g.height = (ph[0] === 'night' ? 44 : 28) * p[2]; g.alpha = ph[0] === 'night' ? 0.6 : 0.32; ST.layer('light').addChild(g); PIX.push(g); });
    }
    // 霧與不動的雨雪（fx=0 或降級時）烤成一層
    const WX = window.SHL_STAGE_DATA.WX[ph[1]];
    if (WX && (WX.fog || WX.rain || WX.snow)) {
      const Rr = ST.app().renderer;
      if (!WRT) { WRT = P.RenderTexture.create({ width: W, height: 560, resolution: Rr.resolution }); WSP = new P.Sprite(WRT); }
      Rr.render({ container: new P.Container(), target: WRT, clear: true }); ST.bakeWeather(WRT, W, 560); ST.layer('depth').addChild(WSP);
    }
  }
  function mountStage(C, el, S, R) {
    if (!ST.ready()) return;
    if (!MOUNTED) { if (window.SHL_WMAP_INK) window.SHL_WMAP_INK.unmount(); MOUNTED = true; }   // 輿圖的立牌、底圖先拿下
    const g = ST.layer('ground'); if (g) g.visible = false;
    ST.mount(el);
    const key = C.a + '|' + C.vk + '|' + S.loc + '|' + ST.moodKey() + '|' + (C.A.plan ? !!planImg(C.A.plan) : 1);
    if (key !== BUILT) { build(C, S, R); BUILT = key; }
    ST.render();
  }
  function refresh() { if (CUR && CUR.el.isConnected) { const R = stands(CUR.C); CUR.R = R; layout(CUR.C, CUR.el, CUR.S, R); mountStage(CUR.C, CUR.el, CUR.S, R); } }
  ST.subscribe(() => {
    if (!CUR || !CUR.el.isConnected) return;
    if (ST.status() === 'failed' || !ST.wanted()) { CUR = null; teardown(); const K0 = K(); if (K0) K0.emit(); return; }   // 舞台用不了：整頁照原本的像素畫面重畫
    refresh();
  });

  // ---------- DOM：名牌、採集點、建築的可點區、主角 ----------
  const px = (v) => Math.round(v) + 'px';
  function box(e, x, y, w, h) { e.style.left = px(x); e.style.top = px(y); if (w !== undefined) { e.style.width = px(w); e.style.height = px(h); } }
  function pcAt(C, R, loc) {
    const q = R.spot[loc], o = C.A.spots[loc];
    if (!q.src) return { x: q.x, y: q.y, k: kOf(C.V, q.s, 2) };   // 鎮上：站在鎮口內的街上
    const k = clamp(Math.round(q.k * 0.9 * 4) / 4, 1.5, 3), side = (q.x > W / 2) === !o.scr ? 1 : -1;   // 一般往外側站，舞台邊緣的往裡站
    return { x: clamp(q.x + side * (q.w / 2 + 6 * k), 10, W - 10), y: q.y + 2, k };
  }
  function layout(C, el, S, R) {
    el.classList.add('lc'); el.setAttribute('data-local', C.a);
    const top = 40;
    // 小地點的名牌（spot-*）：立在立牌上方；鎮本身的名牌在主角頭上
    const row = el.querySelector('[data-testid=spots]');
    if (row) row.querySelectorAll('[data-a=spot]').forEach((b) => {
      const id = b.getAttribute('data-v'), q = R.spot[id]; if (!q) return;
      const p = q.src ? { x: q.x, y: q.y - Math.min(q.h, 96) } : (() => { const c = pcAt(C, R, id); return { x: c.x, y: c.y - 24 * c.k }; })();
      b.style.left = px(clamp(p.x, 40, W - 40)); b.style.top = px(clamp(p.y - 30, top, C.V.h - 30));
    });
    const here = R.spot[S.loc];
    if (!C.town) {
      // 採集點與營火：一排，排在目前那張立牌腳下（離畫面邊緣太近就往中間挪）
      const pts = Array.from(el.children).filter((e) => e.classList.contains('gpt')), n = pts.length, gap = 80;
      const cx = clamp(here.x, 40 + n * gap / 2, W - 40 - n * gap / 2), y = clamp(here.y + 8, top, C.V.h - 80);
      pts.forEach((e, i) => { const x = cx + (i - (n - 1) / 2) * gap, l = e.nextElementSibling; box(e, x - 22, y); if (l && l.classList.contains('gptl')) { if (parseFloat(l.style.width) > 92) l.style.width = '92px'; const lw = parseFloat(l.style.width || 68); l.style.left = px(clamp(x - lw / 2, 4, W - 4 - lw)); l.style.top = px(y + 48); } });
      // 這個小地點的建築（礦戶矮屋、收料…）：小牌子疊在立牌旁
      Array.from(el.children).filter((e) => e.classList.contains('bld')).forEach((e, i) => {
        const side = here.x > W / 2 ? -1 : 1, w = 112, x = side > 0 ? here.x + here.w / 2 + 10 : here.x - here.w / 2 - 10 - w;
        box(e, clamp(x, 6, W - 6 - w), clamp(here.y - here.h + 22 + i * 52, top + 24, C.V.h - 100), w, 30);
      });
    } else {
      Object.keys(R.bld).forEach((bid) => { const q = R.bld[bid], e = el.querySelector('[data-testid="bld-' + bid + '"]'); if (e) box(e, q.x - q.w / 2, q.y - q.h, q.w, q.h); });
      const spots = SC().spots && SC().spots[C.A.plan];
      Array.from(el.querySelectorAll('.fig[data-a=street]')).forEach((e) => {   // 街上有名字的人：照原本的站位挪到透視裡
        if (!e.dataset.ox) { e.dataset.ox = parseFloat(e.style.left) + 16; e.dataset.oy = parseFloat(e.style.top) + 32; }
        const p = proj(C.V, +e.dataset.ox, +e.dataset.oy);
        if (spots) box(e, p[0] - 16, p[1] - 32);
      });
    }
    // 主角
    let L = el.querySelector('.lc-layer');
    if (!L) { L = document.createElement('div'); L.className = 'lc-layer'; L.setAttribute('data-testid', 'local'); L.innerHTML = '<div class="trip-w lc-pc" data-testid="local-pc"><img alt="" draggable="false"></div>'; el.appendChild(L); }
    L.setAttribute('data-area', C.a); L.setAttribute('data-here', S.loc);
    if (!WALK) drawPc(L.firstChild, pcAt(C, R, S.loc), 0, 0);
    // 路人：換成走路幀
    el.querySelectorAll('.walker').forEach((w) => {
      if (w.querySelector('img.lw')) return;
      const ic = w.querySelector('.px'), m = ic && /ic-(fig_\w+)/.exec(ic.className), v = w.classList.contains('patrol') ? 'soldier' : (m && FIGV[m[1]]) || 'man';
      const im = document.createElement('img'); im.className = 'lw'; im.alt = ''; im.setAttribute('data-v', v); w.appendChild(im);
    });
  }
  function night() { const G = window.SHL; return !!(G && G.phaseOf && G.state && G.phaseOf(G.state.t) === 'night'); }
  function drawPc(e, p, dir, k) {
    const fw = 16 * p.k, fh = 24 * p.k, n = night();
    e.style.width = px(fw); e.style.height = px(fh); e.style.transform = 'translate(' + px(p.x - fw / 2) + ',' + px(p.y - fh) + ')';
    const src = SS.figUrl(dir, k, n); if (e.firstChild.getAttribute('src') !== src) e.firstChild.setAttribute('src', src);
    e.classList.toggle('night', n);
  }

  // ---------- 區內走動的小人 ----------
  let SEEN, WALK = null, raf = 0;
  const dirOf = (dx, dy) => (Math.abs(dx) >= Math.abs(dy) * 0.8 ? (dx > 0 ? 2 : 1) : (dy > 0 ? 0 : 3));
  function startWalk(C, R, T) {
    const a = pcAt(C, R, T.from), b = pcAt(C, R, T.to), L = TRIP() && TRIP()._t ? TRIP()._t.lengthOf(T.hours) : clamp(0.9 * T.hours + 0.6, 1.2, 5);
    WALK = { a, b, L, prog: 0, last: performance.now() };
    const v = document.createElement('div'); v.className = 'trip-veil'; v.setAttribute('data-testid', 'local-veil'); v.title = '點一下跳過';
    v.addEventListener('pointerup', endWalk); document.body.appendChild(v); WALK.veil = v;
    raf = requestAnimationFrame(tick);
  }
  function walkEl() { const e = CUR && CUR.el.querySelector('.lc-pc'); return e; }
  function tick(now) {
    raf = 0; const P = WALK; if (!P) return;
    P.prog += clamp((now - P.last) / 1000, 0, 0.1); P.last = Math.max(P.last, now);
    if (P.prog >= P.L) { endWalk(); return; }
    drawWalk();
    raf = requestAnimationFrame(tick);
  }
  function drawWalk() {
    const P = WALK, e = walkEl(); if (!P || !e) return;
    const u = clamp(P.prog / P.L, 0, 1), a = P.a, b = P.b;
    const p = { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, k: Math.round((a.k + (b.k - a.k) * u) * 4) / 4 };
    e.setAttribute('data-testid', 'walker-pc'); e.setAttribute('data-t', (Math.round(u * 1000) / 1000).toString());
    CUR.el.classList.add('lc-walk');
    drawPc(e, p, dirOf(b.x - a.x, b.y - a.y), [1, 0, 2, 0][Math.floor(P.prog * 8) % 4]);
  }
  function endWalk() {
    const P = WALK; if (!P) return;
    WALK = null; if (raf) { cancelAnimationFrame(raf); raf = 0; }
    if (P.veil) P.veil.remove();
    const K0 = K(); if (K0) K0.emit();
  }
  window.addEventListener('keydown', (e) => {
    if (!WALK) return;
    if (e.key === ' ' || e.key === 'Escape' || e.key === 'Spacebar') endWalk();
    e.preventDefault(); e.stopImmediatePropagation();
  }, true);

  // ---------- 對 js/ui.js 的接口 ----------
  // renderCenter 每次重畫完（WUI.mount 之前）呼叫
  function after(root, S) {
    const C = cfgOf(S), el = C && root.querySelector(C.town ? '.plan' : '.wildscene');
    const H = K() && K().HOOKS, T = H && H.lastTrip;
    if (SEEN === undefined) SEEN = T ? T.n : 0;
    const fresh = T && T.n !== SEEN; if (fresh) SEEN = T.n;
    if (!C || !el) { CUR = null; if (WALK) endWalkQuiet(); teardown(); return; }
    const R = stands(C);
    CUR = { C, el, S, R };
    if (fresh && WALK) endWalkQuiet();
    layout(C, el, S, R);
    mountStage(C, el, S, R);
    const M = TRIP() ? TRIP().mode() : 'full';
    if (fresh && ST.fx && M !== 'off' && T.to === S.loc && T.from !== T.to && R.spot[T.from] && SITES().areaWalk(T.from, T.edges)) startWalk(C, R, T);
    if (WALK) drawWalk();
  }
  function endWalkQuiet() { const P = WALK; WALK = null; if (raf) { cancelAnimationFrame(raf); raf = 0; } if (P && P.veil) P.veil.remove(); }
  // js/ui.js walkerStyle：城鎮的地方場景裡，路人的位置照透視挪、換走路幀（p＝[x, y, 朝左?, 步伐]，平面圖座標）
  function walker(plan, p, el) {
    const S = K() && K().S, C = cfgOf(S); if (!C || !C.town || C.A.plan !== plan) return null;
    const q = proj(C.V, p[0], p[1]);
    const im = el && el.querySelector && (el._lw || (el._lw = el.querySelector('img.lw')));
    if (im) { const src = SS.figUrl(p[2] ? 1 : 2, p[3] ? 1 : 2, night(), im.getAttribute('data-v')); if (im._s !== src) { im._s = src; im.src = src; } }
    return 'translate(' + Math.round(q[0] - 16) + 'px,' + Math.round(q[1] - 32) + 'px) scale(' + (Math.round(q[2] * 20) / 20) + ')';
  }

  window.SHL_LOCAL = {
    after, walker, on: (S) => !!cfgOf(S), walking: () => !!WALK,
    AREA, VIEW,
    // 測試用：目前的場景（null＝沒有地方場景）
    state() {
      if (!CUR) return null;
      const R = CUR.R, rect = (q) => ({ x: Math.round(q.x - q.w / 2), y: Math.round(q.y - q.h), w: Math.round(q.w), h: Math.round(q.h), k: q.k });
      return { area: CUR.C.a, view: CUR.C.vk, here: CUR.S.loc, stage: ST.ready() && MOUNTED, built: BUILT, spots: Object.keys(R.spot).map((id) => Object.assign({ id }, rect(R.spot[id]))), blds: Object.keys(R.bld).map((id) => Object.assign({ id }, rect(R.bld[id]))), ground: !!GROUND[CUR.C.a + '|' + CUR.C.vk], walk: WALK ? { u: clamp(WALK.prog / WALK.L, 0, 1), L: WALK.L } : null };
    },
    _t: { proj, kOf },
  };
})();
