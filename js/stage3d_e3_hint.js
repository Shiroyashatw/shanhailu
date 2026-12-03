/* 《山海錄》v2 大關⑤（只有 ?art=3e 才載入，見 index.html）：可互動提示層——描邊、P1 hover／P2 鎖定／P3 常駐底座、六種游標、NPC 泡泡（同時 ≤3）、標記上限 12。
 * 規格：scale-eval/uiux.md §9.3、§9.8（AD hover-colors-v2，12-02 19:53）、§9.4、§4；stage1/specs/light-shadow-spec.md「hover 外框 v2」。
 * ・顏色只引用 token（css/stage.css :root 的 --hl-*、--p3-base）；寬度＝1 低解析 px＝當下 DIV（SHL_STAGE3D.divNow()），每次排版同步到 --hl-w。
 * ・人：輪廓遮罩畫在跟 RT.low 同尺寸、同相機的低解析遮罩（對齊低解析像素格），後製之後在畫布上合成雙色外框（由外到內 暗 1、亮 1 低解析 px）——不受光、不吃景深／泛光／暗角。
 *   接點：SHL_STAGE3D draw4 的 fx.after（js/stage3d.js 一行）。
 * ・貨、門：DOM（貨＝.e3s-good.hl 的 outline＋box-shadow；門＝門框＋門檻線 32×3）；形狀線索：人＝腳下橢圓環 48×24、貨＝四角 9×9 L 形、P3 貨＝右上 9×9 實心方點、門＝門檻線。
 * ・P3 底座硬邊、有形狀、帶暗外環，畫在場景（含之後 TA 的腳底亮圈）上面；亮圈是光照，本檔不畫。
 * ・不做（留給大關②）：點地移動、WASD、Q10 購買距離、Q11 偷搶確認條、G2 證人面板；對應參數只在 CFG 宣告。
 * ・時間：一律 performance.now()（現實秒），不乘倍率、不受暫停影響；泡泡計時另依 clock()（暫停時凍結）。 */
'use strict';

(function () {
  const L3 = window.SHL_LOCAL3D, X = L3 && L3._x, S3 = window.SHL_STAGE3D, SD = window.SHL_STAGE3D_DATA;
  if (!X || !X.E3 || !SD || !SD.AREA.huiyao.lay44) return;

  // ================== §9.4 參數化清單（全部可調；之後只改這裡） ==================
  const CFG = {
    markerCap: 12,            // P2 全高亮＋P3 底座合計同畫面上限
    bubbleCap: 3,             // 泡泡同時上限（P1 玩家對話 1＋P2 發現 1＋P3 閒話 1），不隨人數放大
    tagCap: 6, dangerCap: 3,  // 常駐名牌 ≤6、危險提示 ≤3（§8.4 沿用；本輪不動那兩套）
    idleGlowSec: 3,           // 無輸入多久 → P3 脈動一次
    idleGlowPulseSec: 1,      // 脈動長度（透明度 0.6↔1.0）
    idleGlowRepeatSec: 15,    // 脈動後多久內不重複
    p2PreviewSec: 1.5,        // 每進一個新場景自動預覽 P2 一次
    p2Key: 'h',               // P2 鎖定切換鍵（可重綁）；後備 'Alt' 在瀏覽器可能叫出選單、未驗，預設不綁
    p2KeyAlt: null,
    p3RangeCells: 6,          // P3 只給視線內且 ≤6 格的
    idleBubbleCooldownSec: 30, idleBubbleGapSec: 4, idleBubbleRangeCells: 6, idleBubbleTickMs: 250,
    hoverMaxMs: 100,
    frameMs: 66,              // 走路／鏡頭緩動時標記與泡泡跟位置的更新間隔（約 15 次／秒；hover 本身是同步的）          // hover 回應上限（驗收值；實作是同步的）
    visMin: 0.5,              // 可見度（被淡出／剪影）低於這個：不亮、不出閒話
    bubble: { base: 1.5, perChar: 0.2, min: 2.0, max: 7.0, maxW: 240, headGap: 8, tail: [12, 8], edge: 44, top: 8, pad: 12, stackPx: 26, stackMax: 2, fadeMs: 150, maxChars: 30 },
    shape: { ring: [48, 24], corner: 9, cornerIn: 2, cornerGap: 4, dot: 9, sill: [32, 3] },
    txt: {
      p2on: '全部標示', short: '差',
      spot: ['喂！你手裡拿的是什麼？'],                        // P2「發現你」——暫定（等文案）
      anon: '路人',                                           // 沒名字的路人、孩子：泡泡第一行
      idle: ['今天窯口的煙又往東飄。', '聽說北邊的路不太平。', '這鍋粥再熬就糊了。', '鐵鋪的火一夜沒熄。', '石記的鐵鎚這兩天便宜些。'],   // 路人閒話——暫定（等文案）
      idleLog: ['聽說北邊的路不太平。', '石記的鐵鎚這兩天便宜些。'],   // 帶線索／任務／價格情報的閒話＝log:true，同步一行日誌（uiux §4、§9.3.4；大關② 併入）
    },
    // —— 以下屬大關②，本輪不實作，只先集中宣告（之後不要再散落寫死） ——
    dwellMs: 150, replanMs: 250, blockedMs: 1000, readyIdleSec: 10, confirmTimeoutSec: 5, graceTimeoutRealSec: 3, graceAdvanceGameSec: 15,
  };
  // 停留：t＝clamp(1.5＋0.2×字數, 2.0, 7.0) 現實秒
  const stayOf = (text) => { const B = CFG.bubble, n = [...String(text)].length; return Math.max(B.min, Math.min(B.max, B.base + B.perChar * n)); };

  // ================== 時鐘（本專案沒有即時時鐘：這裡是給之後的接口） ==================
  // 固定對話（P1）開著＝暫停；window.SHL_CLOCK（之後大關②）若有 paused／rate 就照它
  const clock = () => { const E = window.SHL_CLOCK || {}; return { paused: !!BUB.p1 || !!(E.paused && E.paused()), rate: (E.rate && E.rate()) || 1 }; };

  // ================== 共用 ==================
  const VW = X.VW, now = () => performance.now();
  const cur = () => { const C = X.cur(); return C && C.W && C.W.A && C.W.A.cam.ortho && C.W.a === 'huiyao' ? C : null; };
  const divNow = () => (S3.divNow ? S3.divNow() : 3) || 3;
  const css = (k) => getComputedStyle(document.documentElement).getPropertyValue(k).trim();
  const ns = 'http://www.w3.org/2000/svg';
  let LAY = null, SV1 = null, SV3 = null, HUD = null, BL = null;
  function ensure(C) {
    if (!LAY) {
      LAY = document.createElement('div'); LAY.className = 'e3h'; LAY.setAttribute('data-testid', 'e3-hint');
      LAY.innerHTML = '<svg class="e3h-p1" data-testid="e3h-p1" width="796" height="520" shape-rendering="crispEdges"></svg><svg class="e3h-p3" data-testid="e3h-p3" width="796" height="520" shape-rendering="crispEdges"></svg>' +
        '<div class="e3h-p2on" data-testid="e3h-p2on"></div>';
      SV1 = LAY.children[0]; SV3 = LAY.children[1]; HUD = LAY.children[2]; HUD.textContent = CFG.txt.p2on;
      // 泡泡另成一層（F1／F2 層級：場景 < 環／外框（.e3h z 2）< 名牌（z 3）< 泡泡 < 選單）：鎮上掛在舞台（z 5），店裡掛進 .e3s（z 8，在貨框之上、右鍵選單 z 9 之下）
      BL = document.createElement('div'); BL.className = 'e3h-bubs'; BL.setAttribute('data-testid', 'e3h-bubs');
    }
    if (LAY.parentNode !== C.el) C.el.appendChild(LAY);
    const host = (shopOpen() && C.el.querySelector('.e3s')) || C.el; if (BL.parentNode !== host) host.appendChild(BL);
    return LAY;
  }
  // 低解析像素格：畫布左下對齊（796×520 → 265×173 ×3＝795×519，上、右各空 1px），座標吸到格上
  function grid(C) { const d = divNow(), h = C.C.h || 520; return { d, oy: h - Math.round(h / d) * d }; }   // 跟 js/stage3d.js size()／div() 同一個算法
  const snapX = (g, x) => Math.round(x / g.d) * g.d, snapY = (g, y) => g.oy + Math.round((y - g.oy) / g.d) * g.d;
  const inX = (g, x) => Math.ceil(x / g.d) * g.d, inY = (g, y) => g.oy + Math.ceil((y - g.oy) / g.d) * g.d;     // 往框內吸格（左、上）
  const outX = (g, x) => Math.floor(x / g.d) * g.d, outY = (g, y) => g.oy + Math.floor((y - g.oy) / g.d) * g.d; // 往框內吸格（右、下）

  // ================== 可見度（被淡出 <0.5、剪影、畫面外的不亮） ==================
  // 人：立牌上 5 點各往鏡頭打一條線，碰到沒淡出的房子（外框）就算擋住；可見度＝沒擋的比例。人在那棟裡面（鐵鋪室內）不算那棟
  function visOf(C, m) {
    const W = C.W, T = X.T(); if (!m || !m.visible) return 0;
    const r = X.figRect(W, m), H = C.C.h || 520; if (r.x + r.w < 0 || r.x > VW || r.y + r.h < 0 || r.y > H) return 0;
    const d = new T.Vector3(0, 0, -1).transformDirection(W.cam.matrixWorld).negate(), k = W.figK || 1, p = m.position;
    const pass = new Set(Array.from(C.el.querySelectorAll('[data-testid^="bld-"].e3-pass')).map((e) => e.getAttribute('data-testid').slice(4)));
    const pts = [0.15, 0.4, 0.65, 0.9, 0.5].map((u, i) => [p.x + (i === 4 ? 0.2 : 0), p.y + u * 1.5 * k, p.z]);
    let ok = 0;
    pts.forEach((q) => {
      const hit = Object.keys(W.boxes || {}).some((id) => {
        if (pass.has(id)) return false; const b = W.boxes[id];
        if (q[0] > b[0] && q[0] < b[3] && q[2] > b[2] && q[2] < b[5]) return false;   // 人在這棟裡面
        let t0 = 0, t1 = 60;
        for (let a = 0; a < 3; a++) { const o = q[a], v = [d.x, d.y, d.z][a], lo = b[a], hi = b[a + 3]; if (Math.abs(v) < 1e-9) { if (o < lo || o > hi) return false; continue; } let u0 = (lo - o) / v, u1 = (hi - o) / v; if (u0 > u1) { const s = u0; u0 = u1; u1 = s; } t0 = Math.max(t0, u0); t1 = Math.min(t1, u1); if (t0 > t1) return false; }
        return true;
      });
      if (!hit) ok++;
    });
    return ok / pts.length;
  }
  const onScreen = (C, r) => r && r.x + r.w > 0 && r.x < VW && r.y + r.h > 0 && r.y < (C.C.h || 520);
  const cheb = (C, x, z) => { const p = C.W.pc.position; return Math.max(Math.abs(p.x - x), Math.abs(p.z - z)); };

  // ================== 可互動物件清單（人、貨、門） ==================
  const SHOP = () => L3._shop, shopOpen = () => !!(SHOP() && SHOP().state().open);
  const GO = SD.AREA.huiyao.gO || [22, 18];   // v2 大關②：格原點
  const DOORS = {}; ((SD.AREA.huiyao.lay44 || {}).buildings || []).forEach((b) => { DOORS[b.id] = b; });
  // 門框（世界外框）：門在牆面上，面南＝沿 x、面東＝沿 z
  function doorBox(C, id) {
    const b = DOORS[id]; if (!b || !b.door) return null; const c = b.door.world_center, w = (b.door.clear_width || 1) / 2, h = b.door.height || 2, y = X.hAt ? X.hAt(C.W, c[0], c[1]) || 0 : 0;
    return b.facing === 'E' ? [c[0], y, c[1] - w, c[0] + 0.01, y + h, c[1] + w] : [c[0] - w, y, c[1], c[0] + w, y + h, c[1] + 0.01];
  }
  function items(C) {
    const out = [], W = C.W, inside = shopOpen();
    if (inside) {
      const S = SHOP();
      ['keeper', 'apprentice'].forEach((id) => { const m = S.fig && S.fig(id); if (m) out.push({ kind: 'person', key: 'shop:' + id, m, talk: true, act: true, x: m.position.x, z: m.position.z }); });
      S.goods().forEach((g) => { if (!g.shown || !g.rect) return; const e = C.el.querySelector('[data-testid="good-' + g.id + '"]'); out.push({ kind: 'goods', key: 'good:' + g.id, g, el: e, rect: { x: g.rect[0], y: g.rect[1], w: g.rect[2], h: g.rect[3] }, act: !(g.short > 0), x: null, z: null, d: null }); });
      // 貨的距離：用框心反查地板格（近似）
      out.forEach((o) => { if (o.kind !== 'goods') return; const f = S.floorCell(o.rect.x + o.rect.w / 2, o.rect.y + o.rect.h); o.x = f ? f[0] - GO[0] + 0.5 : W.pc.position.x; o.z = f ? f[1] - GO[1] + 0.5 : W.pc.position.z; });
    } else {
      C.el.querySelectorAll('.fig[data-a=street]').forEach((e) => { const m = e._m3; if (m && m.visible) out.push({ kind: 'person', key: 'npc:' + e.getAttribute('data-v'), m, el: e, talk: true, act: true, x: m.position.x, z: m.position.z, id: e.getAttribute('data-v') }); });
      C.el.querySelectorAll('.walker').forEach((e) => { const m = e._m3, k = e.getAttribute('data-o3k'); if (m && m.visible && (k === 'walker' || k === 'kid')) out.push({ kind: 'person', key: k + ':' + m.id, m, el: e, talk: false, act: true, x: m.position.x, z: m.position.z }); });   // 路人、孩子：可互動（P2 會標）但不是可說話者（P3 不給）
      C.el.querySelectorAll('[data-testid^="bld-"]').forEach((e) => {
        const id = e.getAttribute('data-testid').slice(4), bx = doorBox(C, id); if (!bx || e.classList.contains('e3-pass')) return;
        out.push({ kind: 'door', key: 'door:' + id, id, el: e, box: bx, act: !e.querySelector('.shut'), x: (bx[0] + bx[3]) / 2, z: (bx[2] + bx[5]) / 2 });
      });
    }
    out.forEach((o) => {
      o.d = cheb(C, o.x, o.z);
      if (o.kind === 'person') { o.vis = visOf(C, o.m); o.rect = X.figRect(W, o.m); }
      else if (o.kind === 'door') { o.rect = X.rectOf(W, o.box); o.vis = onScreen(C, o.rect) ? 1 : 0; }
      else o.vis = onScreen(C, o.rect) && !(o.el && o.el.style.display === 'none') ? 1 : 0;
    });
    return out.filter((o) => o.vis >= CFG.visMin);
  }
  // 超過上限：視線內 → 距主角近 → 可行動 排序取前 N
  const rank = (a, b) => (b.vis >= CFG.visMin) - (a.vis >= CFG.visMin) || a.d - b.d || b.act - a.act;

  // ================== 標記（DOM SVG） ==================
  function svgEl(tag, at, cls) { const e = document.createElementNS(ns, tag); Object.keys(at).forEach((k) => e.setAttribute(k, at[k])); if (cls) e.setAttribute('class', cls); return e; }
  const R = (x, y, w, h, cls) => svgEl('rect', { x, y, width: Math.max(0, w), height: Math.max(0, h) }, cls);
  // 雙色框（外暗內亮，各 w）：外框 (x, y, w0, h0) 是整個標記的外緣
  function ring2(g, x, y, w0, h0, w) { g.appendChild(svgEl('rect', { x: x + w / 2, y: y + w / 2, width: w0 - w, height: h0 - w, 'stroke-width': w }, 'o')); g.appendChild(svgEl('rect', { x: x + w * 1.5, y: y + w * 1.5, width: w0 - 3 * w, height: h0 - 3 * w, 'stroke-width': w }, 'i')); }
  function ellipse2(g, cx, cy, W0, H0, w) { g.appendChild(svgEl('ellipse', { cx, cy, rx: W0 / 2 - w / 2, ry: H0 / 2 - w / 2, 'stroke-width': w }, 'o')); g.appendChild(svgEl('ellipse', { cx, cy, rx: W0 / 2 - 1.5 * w, ry: H0 / 2 - 1.5 * w, 'stroke-width': w }, 'i')); }
  // F2：貨的 L 角標框＝點擊框各邊往內縮 cornerIn；兩格貨（點擊框本身可能互疊，例如牆上的大件）的框間距 <cornerGap 時，沿要退得少的那一軸、兩邊各退一半。之後再往框內吸格，間距只會變大
  function cornerBoxes(gs) {
    const k = CFG.shape.cornerIn, gp = CFG.shape.cornerGap, B = gs.map((o) => [o.rect.x + k, o.rect.y + k, o.rect.x + o.rect.w - k, o.rect.y + o.rect.h - k]);
    for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) {
      const a = B[i], b = B[j], nx = gp - Math.max(b[0] - a[2], a[0] - b[2]), ny = gp - Math.max(b[1] - a[3], a[1] - b[3]);
      if (nx <= 0 || ny <= 0) continue;
      const ax = nx <= ny ? 0 : 1, n = Math.min(nx, ny) / 2, [lo, hi] = a[ax] + a[ax + 2] <= b[ax] + b[ax + 2] ? [a, b] : [b, a];
      lo[ax + 2] -= n; hi[ax] += n;
    }
    return B;
  }
  function draw(C, sv, o, mode) {   // mode：'p1' hover、'p2' 鎖定、'p3' 常駐
    const G = grid(C), w = G.d, SH = CFG.shape, g = svgEl('g', { 'data-k': o.kind, 'data-key': o.key, 'data-mode': mode }, 'k-' + (mode === 'p3' && o.kind === 'person' ? 'p3' : o.kind));
    if (o.kind === 'person') {   // 腳下橢圓環 48×24（P1／P2／P3 同形；P3 用 --p3-base）
      const p = X.scr(C.W, o.m.position.x, o.m.position.y, o.m.position.z), cx = snapX(G, p[0]), cy = snapY(G, p[1]);
      ellipse2(g, cx, cy, SH.ring[0], SH.ring[1], w); g.dataset.box = [cx - SH.ring[0] / 2, cy - SH.ring[1] / 2, SH.ring[0], SH.ring[1]].join(',');
    } else if (o.kind === 'goods') {
      const r = o.rect, x0 = snapX(G, r.x), y0 = snapY(G, r.y), x1 = snapX(G, r.x + r.w), c = SH.corner, dd = SH.dot;
      if (mode === 'p3') { g.appendChild(R(x1 - dd, y0, dd, dd, 'fo')); g.appendChild(R(x1 - dd + w, y0 + w, dd - 2 * w, dd - 2 * w, 'f')); g.dataset.box = [x1 - dd, y0, dd, dd].join(','); }
      else {   // 四角 L 形 9×9（亮、1 低解析 px 粗），畫在點擊框內側（F2）：四邊各往內縮 ≥cornerIn px 再往內吸格，緊貼的兩格貨之間角標也隔 ≥2×cornerIn
        const b = (ST.cb && ST.cb.get(o.key)) || cornerBoxes([o])[0], X0 = inX(G, b[0]), Y0 = inY(G, b[1]), X1 = outX(G, b[2]), Y1 = outY(G, b[3]);
        [[X0, Y0, 1, 1], [X1, Y0, -1, 1], [X0, Y1, 1, -1], [X1, Y1, -1, -1]].forEach(([x, y, sx, sy]) => {
          const ax = sx > 0 ? x : x - c, ay = sy > 0 ? y : y - c;
          g.appendChild(R(ax, sy > 0 ? y : y - w, c, w, 'f')); g.appendChild(R(sx > 0 ? x : x - w, ay, w, c, 'f'));
        });
        g.dataset.box = [X0, Y0, X1 - X0, Y1 - Y0].join(',');
      }
    } else if (o.kind === 'door') {
      const r = o.rect, bx = snapX(G, r.x + r.w / 2), by = snapY(G, r.y + r.h), sw = SH.sill[0], sh = Math.max(SH.sill[1], w);
      // 門檻線 32×3（亮），上下各包 1 低解析 px 暗
      g.appendChild(R(bx - sw / 2 - w, by - sh - w, sw + 2 * w, sh + 2 * w, 'fo')); g.appendChild(R(bx - sw / 2, by - sh, sw, sh, 'f'));
      if (mode !== 'p3') { const x0 = snapX(G, r.x) - 2 * w, y0 = snapY(G, r.y) - 2 * w, x1 = snapX(G, r.x + r.w) + 2 * w, y1 = by; ring2(g, x0, y0, x1 - x0, y1 - y0, w); }
      g.dataset.box = [bx - sw / 2, by - sh, sw, sh].join(',');
    } else if (o.kind === 'dest') {   // 架／櫃檯／地板：將站的菱形格（--hl-dest 虛線）
      g.setAttribute('class', 'k-dest'); g.appendChild(svgEl('polygon', { points: o.poly.map((q) => q[0].toFixed(1) + ',' + q[1].toFixed(1)).join(' '), fill: 'none', stroke: 'var(--hl-dest)', 'stroke-width': 3, 'stroke-dasharray': '9 6', opacity: 0.6 }));   // P1 答覆 2：3 px、dash 9／gap 6、0.6、無填色
    }
    sv.appendChild(g); return g;
  }

  // ================== 狀態：P1 hover、P2 鎖定、P3 常駐、空閒微光 ==================
  const ST = { hover: null, p2: false, preview: 0, seen: new Set(), lastIn: now(), lastPulse: -1e9, pulseUntil: 0, marks: [], outline: [], cursor: 'default', shown: 0 };
  function hoverItem(C, t) {
    if (!t || !t.closest) return null;
    const npc = t.closest('.e3s-npc'); if (npc && SHOP()) { const m = SHOP().fig(npc.dataset.v); return m ? { kind: 'person', key: 'shop:' + npc.dataset.v, m } : null; }
    const gd = t.closest('.e3s-good'); if (gd) { const g = SHOP().goods().find((q) => q.id === gd.dataset.v); return g && g.rect ? { kind: 'goods', key: 'good:' + g.id, g, el: gd, rect: { x: g.rect[0], y: g.rect[1], w: g.rect[2], h: g.rect[3] } } : null; }
    const h = t.closest('.lc3 [data-o3]'); if (!h || h.classList.contains('e3-pass')) return null;
    const k = h.getAttribute('data-o3k');
    if ((k === 'npc' || k === 'walker' || k === 'kid') && h._m3) return { kind: 'person', key: k === 'npc' ? 'npc:' + h.getAttribute('data-v') : k + ':' + h._m3.id, m: h._m3, el: h };
    if (k === 'bld') { const id = h.getAttribute('data-testid').slice(4), bx = doorBox(C, id); return bx ? { kind: 'door', key: 'door:' + id, id, el: h, box: bx } : null; }
    return null;
  }
  function render(C) {
    if (!C) return; ensure(C);
    const G = grid(C); document.documentElement.style.setProperty('--hl-w', G.d + 'px');
    LAY.style.display = ''; SV1.textContent = ''; SV3.textContent = '';
    const list = items(C).sort(rank), p2 = ST.p2 || ST.preview > now();
    // P1：hover 的那一個（最高優先的 1 個；看不見的不亮）
    let h = ST.hover, out = [];
    if (h) {
      if (h.kind === 'person') { h.vis = visOf(C, h.m); h.rect = X.figRect(C.W, h.m); }
      else if (h.kind === 'door') { h.rect = X.rectOf(C.W, h.box); h.vis = onScreen(C, h.rect) ? 1 : 0; }
      else if (h.kind === 'goods') h.vis = onScreen(C, h.rect) ? 1 : 0;
      else h.vis = 1;
      if (h.vis < CFG.visMin) h = null;
    }
    // P2（鎖定或新場景預覽）：全部（≤12）；否則 P3：視線內 ≤6 格的（人只給可說話者），合計 ≤12
    const gl = list.filter((o) => o.kind === 'goods'); if (h && h.kind === 'goods' && !gl.some((o) => o.key === h.key)) gl.push(h);
    const cb = cornerBoxes(gl); ST.cb = new Map(gl.map((o, i) => [o.key, cb[i]]));
    const marks = (p2 ? list : list.filter((o) => o.d <= CFG.p3RangeCells && (o.kind !== 'person' || o.talk))).slice(0, CFG.markerCap);
    const mode = p2 ? 'p2' : 'p3';
    SV3.classList.toggle('pulse', ST.pulseUntil > now());
    marks.forEach((o) => { if (!(h && h.key === o.key)) draw(C, SV3, o, mode); if (mode === 'p2' && o.kind === 'person') out.push(o.m); });
    if (h) { draw(C, SV1, h, 'p1'); if (h.kind === 'person') out.push(h.m); if (h.kind === 'door' && h.rect) { /* 門框已在 draw */ } }
    if (h && h.kind === 'dest') { /* 已畫 */ }
    // 貨的完整雙色框只在 hover（店裡的 .hl）時畫；P2 全部標示只畫內側 L 角標（F2）
    HUD.classList.toggle('on', !!ST.p2);
    ST.marks = marks.map((o) => o.key); ST.mode = mode; ST.p1 = h ? h.key : null;
    const sig = out.map((m) => m.id).join();
    if (sig !== ST.outSig) { ST.outSig = sig; ST.outline = out; X.redraw(); } else ST.outline = out;
    placeBubbles(C);
  }

  // ================== 人物外框（GL，後製之後的 overlay） ==================
  const GL = { rt: null, scene: null, quad: null, mats: new Map() };
  // tM＝hover／P2 的人（雙色外框：內亮 1、外暗 1 低解析 px）；tP＝主角（常駐 1 低解析 px 深色外圈，ta.md §11.7 UIUX 22:26；hover 雙環在最外層、常駐描邊不變粗）
  const FS_EDGE = 'uniform sampler2D tM; uniform sampler2D tP; uniform vec2 px; uniform vec3 cIn; uniform vec3 cOut; uniform vec3 cPc; varying vec2 vUv;\n' +
    'float m(float x, float y){ return texture2D(tM, vUv + vec2(x, y) * px).a; }\n' +
    'float n(float x, float y){ return texture2D(tP, vUv + vec2(x, y) * px).a; }\n' +
    'void main(){ if (m(0.0, 0.0) > 0.5 || n(0.0, 0.0) > 0.5) discard; float a = 0.0, b = 0.0, c = 0.0;\n' +
    ' for (int i = -2; i <= 2; i++) for (int j = -2; j <= 2; j++) { float v = m(float(i), float(j)); b = max(b, v); if (i >= -1 && i <= 1 && j >= -1 && j <= 1) { a = max(a, v); c = max(c, n(float(i), float(j))); } }\n' +
    ' if (a > 0.5) gl_FragColor = vec4(cIn, 1.0); else if (b > 0.5) gl_FragColor = vec4(cOut, 1.0); else if (c > 0.5) gl_FragColor = vec4(cPc, 1.0); else discard; }';
  const PC_LINE = '#0d0c0a';   // 人物輪廓色（light-shadow-spec：不吃染色）
  const pcLine = (C) => !!(SD.AREA.huiyao.lay66 && !X.noPcLine && C && C.W.pc && C.W.pc.visible && !C.W.flat && C.W.pc.material && C.W.pc.material.map);   // 只在 66×54（v2 規則）；&lay=44 回歸模式不畫
  const rgb = (T, s) => { const c = new T.Color(s || '#ffffff'); return new T.Vector3(c.r, c.g, c.b); };
  function after(Rr, cam, low) {
    const C = cur(), pcOn = pcLine(C), list = ST.outline.filter((m) => m && m.material && m.material.map); if (!list.length && !pcOn) return;
    const T = X.T();
    if (!GL.scene) {
      GL.scene = new T.Scene(); GL.ps = new T.Scene(); GL.pc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      GL.mat = new T.ShaderMaterial({ vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: FS_EDGE, transparent: true, depthTest: false, depthWrite: false,
        uniforms: { tM: { value: null }, tP: { value: null }, px: { value: new T.Vector2() }, cIn: { value: new T.Vector3() }, cOut: { value: new T.Vector3() }, cPc: { value: new T.Vector3() } } });
      GL.sp = new T.Scene();
      GL.quad = new T.Mesh(new T.PlaneGeometry(2, 2), GL.mat); GL.quad.frustumCulled = false; GL.ps.add(GL.quad);
    }
    const mk = (rt) => (rt && rt.width === low.width && rt.height === low.height ? rt : (rt && rt.dispose(), new T.WebGLRenderTarget(low.width, low.height, { minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: false, generateMipmaps: false })));
    GL.rt = mk(GL.rt); GL.rtP = mk(GL.rtP);
    // 遮罩：同一台相機、同一格解析度，立牌不透明處＝1
    const fill = (sc, ms) => { while (sc.children.length) sc.remove(sc.children[0]); ms.forEach((m) => {
      let mt = GL.mats.get(m.material.map); if (!mt) { mt = new T.MeshBasicMaterial({ map: m.material.map, alphaTest: 0.5, side: T.DoubleSide, depthTest: false, depthWrite: false, fog: false }); GL.mats.set(m.material.map, mt); }
      const q = new T.Mesh(m.geometry, mt); q.matrixAutoUpdate = false; q.matrix.copy(m.matrixWorld); q.frustumCulled = false; sc.add(q);
    }); };
    fill(GL.scene, list); fill(GL.sp, pcOn ? [C.W.pc] : []);
    const cc = new T.Color(), ca = Rr.getClearAlpha(), ac = Rr.autoClear; Rr.getClearColor(cc);
    Rr.setClearColor(0x000000, 0);
    Rr.setRenderTarget(GL.rt); Rr.clear(); if (list.length) Rr.render(GL.scene, cam);
    Rr.setRenderTarget(GL.rtP); Rr.clear(); if (pcOn) Rr.render(GL.sp, cam);
    Rr.setRenderTarget(null); Rr.setClearColor(cc, ca);
    const u = GL.mat.uniforms; u.tM.value = GL.rt.texture; u.tP.value = GL.rtP.texture; u.px.value.set(1 / low.width, 1 / low.height); u.cIn.value.copy(rgb(T, css('--hl-person'))); u.cOut.value.copy(rgb(T, css('--hl-person-dark'))); u.cPc.value.copy(rgb(T, PC_LINE));
    ST.pcLine = pcOn;
    // 外框只會落在描邊人物的框外 2 低解析 px 內：剪裁到這些人的螢幕框（＋邊），全螢幕那一道（每像素 34 次取樣）只算這一小塊
    const W0 = C && C.W, el = Rr.domElement, sx = el.width / VW, sy = el.height / (C ? C.C.h || 520 : 520), m = 3 * (S3.divNow ? S3.divNow() || 3 : 3) + 2;
    const boxes = list.concat(pcOn ? [W0.pc] : []).map((f) => W0 && X.figRect(W0, f)).filter(Boolean);
    if (boxes.length) { const x0 = Math.min(...boxes.map((r) => r.x)) - m, y0 = Math.min(...boxes.map((r) => r.y)) - m, x1 = Math.max(...boxes.map((r) => r.x + r.w)) + m, y1 = Math.max(...boxes.map((r) => r.y + r.h)) + m;
      Rr.setScissorTest(true); Rr.setScissor(Math.floor(x0 * sx), Math.floor(el.height - y1 * sy), Math.ceil((x1 - x0) * sx), Math.ceil((y1 - y0) * sy)); }
    Rr.autoClear = false; Rr.render(GL.ps, GL.pc); Rr.autoClear = ac; Rr.setScissorTest(false);
    ST.drawn = (ST.drawn || 0) + 1;
  }

  // ================== 游標（六種；CSS cursor: url() hotspot，32×32、單色剪影＋暗描邊） ==================
  // 圖：16×16 格放大 2 倍；# ＝剪影。正式圖未到（等 AD）：換圖只改這張表
  const CUR_ART = {
    default: { hot: [2, 2], g: ['#', '##', '#.#', '#..#', '#...#', '#....#', '#.....#', '#......#', '#.......#', '#....####', '#..#.#', '#.#..#', '##...#', '.....#', '......#'] },
    walk: { hot: [16, 16], g: ['', '..###', '.#####', '.#####', '.#####', '..###', '..###.....###', '..........####', '.........#####', '.........#####', '.........#####', '..........###', '..........###', '', ''] },
    talk: { hot: [16, 16], g: ['', '.############', '##############', '##############', '##############', '##############', '##############', '##############', '.############', '...###', '...##', '...#', ''] },
    buy: { hot: [16, 16], g: ['', '.....####', '......##', '.....####', '....######', '...########', '..##########', '..##########', '.############', '.############', '.############', '.############', '..##########', '...########', ''] },
    door: { hot: [16, 16], g: ['...########', '...#......#', '...#......#', '...#......#', '...#......#', '...#......#', '...#......#', '...#....#.#', '...#......#', '...#......#', '...#......#', '...#......#', '...#......#', '.############'] },
    blocked: { hot: [16, 16], g: ['.....#####', '...##.....##', '..#.........#', '.#.##........#', '.#..##.......#', '#....##.......#', '#.....##......#', '#......##.....#', '#.......##....#', '.#.......##..#', '.#........##.#', '..#.........#', '...##.....##', '.....#####'] },
  };
  const CURSOR_KINDS = ['default', 'walk', 'talk', 'buy', 'door', 'blocked'];
  function cursorURL(name, short) {
    const A = CUR_ART[name], c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), on = (x, y) => !!(A.g[y] && A.g[y][x] === '#');
    const light = '#f6f0e2', dark = '#1e1b17';
    for (let y = -1; y < 17; y++) for (let x = -1; x < 17; x++) if (!on(x, y) && [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].some(([a, b]) => on(x + a, y + b))) { g.fillStyle = dark; g.fillRect(x * 2, y * 2, 2, 2); }
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (on(x, y)) { g.fillStyle = light; g.fillRect(x * 2, y * 2, 2, 2); }
    if (short) { g.fillStyle = dark; g.fillRect(17, 17, 15, 15); g.fillStyle = '#e2553f'; g.fillRect(18, 18, 13, 13); g.fillStyle = '#fff'; g.font = 'bold 11px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(CFG.txt.short, 24.5, 25); }
    return c.toDataURL();
  }
  const CURSOR = {};
  (function cursorCSS() {
    const rule = (sel, n, short) => { const A = CUR_ART[n], u = cursorURL(n, short); CURSOR[sel] = u; return '.lc3e.' + sel + ', .lc3e.' + sel + ' * { cursor: url(' + u + ') ' + A.hot[0] + ' ' + A.hot[1] + ', ' + (n === 'blocked' ? 'not-allowed' : n === 'default' ? 'default' : 'pointer') + ' !important; }'; };
    const s = document.createElement('style'); s.id = 'e3h-cursor';
    s.textContent = CURSOR_KINDS.map((n) => rule('cursor-' + n, n)).join('\n') + '\n' + rule('cursor-buy-short', 'buy', true);
    document.head.appendChild(s);
  })();
  function cursorOf(C, t, ev) {
    if (!t || !t.closest) return 'default';
    if (t.closest('.e3s-npc')) return 'talk';
    const gd = t.closest('.e3s-good'); if (gd) return +gd.dataset.short > 0 ? 'buy-short' : 'buy';
    if (t.closest('.lc3ex.lock')) return 'blocked';
    if (t.closest('.lc3ex')) return 'door';
    if (t.closest('.e3s-floor') || t.closest('.e3s-furn')) return 'walk';
    const h = t.closest('.lc3 [data-o3]');
    if (h) {
      if (h.getAttribute('aria-disabled') === 'true') return 'blocked';
      const k = h.getAttribute('data-o3k'); if (k === 'npc' || k === 'walker' || k === 'kid') return 'talk'; if (k === 'bld') return h.querySelector('.shut') ? 'blocked' : 'door';
      if (k === 'spot' || k === 'obj' || k === 'gpt') return 'walk';
      return 'default';
    }
    if (t.closest('.e3-walk') && L3._e3 && ev) { const r = C.el.getBoundingClientRect(), q = L3._e3.hoverAt(ev.clientX - r.left, ev.clientY - r.top); return q && q.shown ? 'walk' : 'blocked'; }
    return 'default';
  }
  function setCursor(C, k) { if (ST.cursor === k && C.el.classList.contains('cursor-' + k)) return; Array.from(C.el.classList).forEach((c) => { if (/^cursor-/.test(c)) C.el.classList.remove(c); }); C.el.classList.add('cursor-' + k); C.el.dataset.cursor = k; ST.cursor = k; }

  // ================== NPC 泡泡（§4、§9.3.4） ==================
  const BUB = { p1: null, p2: null, p3: null }, COOL = new Map(); let lastIdle = -1e9, idleN = 0, lastTick = now();
  function mkBub(kind, fig, text, o) {
    const e = document.createElement('div'); e.className = 'e3h-bub'; e.setAttribute('data-testid', 'e3h-bub-' + kind); e.dataset.kind = kind;
    const t = [...String(text)].slice(0, kind === 'p3' ? CFG.bubble.maxChars : 999).join('');
    const name = nameOf(fig) || (o && o.name) || CFG.txt.anon;   // 每個泡泡第一行都是說話者（F3；格式「石敢（掌櫃）」）
    e.innerHTML = '<b class="nm"></b><span></span>'; e.firstChild.textContent = name; e.lastChild.textContent = t;
    return { kind, fig, text: t, name, key: o && o.key, el: e, life: kind === 'p3' ? stayOf(t) : Infinity, alive: 0, out: false };
  }
  // 說話者名字：店裡掌櫃「石敢（掌櫃）」、學徒；鎮上有名字的人「名字（身分）」（沒身分就只有名字）；其餘路人
  function nameOf(fig) {
    const S = SHOP(), N = (window.SHL_DATA && window.SHL_DATA.NPCS) || {};
    if (S && S.fig) { if (fig === S.fig('keeper')) return N.np_shigan ? N.np_shigan.name + '（掌櫃）' : '掌櫃'; if (fig === S.fig('apprentice')) return '學徒'; }
    const e = Array.from(document.querySelectorAll('.lc3e .fig[data-a=street]')).find((q) => q._m3 === fig), n = e && N[e.getAttribute('data-v')];
    return n ? n.name + (n.title && n.title !== n.name ? '（' + n.title + '）' : '') : null;   // 名字就是身分（例：賣傳聞的乞兒）時不重複
  }
  function drop(kind) { const b = BUB[kind]; if (!b) return; BUB[kind] = null; b.el.classList.add('out'); setTimeout(() => b.el.remove(), CFG.bubble.fadeMs); }
  function say(kind, fig, text, o) {
    const C = cur(); if (!C || !fig) return null; ensure(C);
    if (BUB[kind]) { BUB[kind].el.remove(); BUB[kind] = null; }
    const b = BUB[kind] = mkBub(kind, fig, text, o); BL.appendChild(b.el);
    if (kind === 'p2' && o && o.log) { const k = window.SHL && window.SHL._k; if (k) k.log(o.log); }   // P2：同步一行日誌（名字＋地點）
    if (kind === 'p3' && o && o.log === true) { const k = window.SHL && window.SHL._k; if (k) { k.log(b.name + '：「' + b.text + '」'); ST.gossipLogged = (ST.gossipLogged || 0) + 1; } }   // 閒話 log:true：進日誌（不 emit，不打斷畫面）
    placeBubbles(C); return b;
  }
  const ov = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  function placeBubbles(C) {
    if (!BL) return; const B = CFG.bubble, H = C.C.h || 520, placed = [], pcr = X.figRect(C.W, C.W.pc), avoid = [{ x: pcr.x, y: pcr.y, w: pcr.w, h: pcr.h }], er = C.el.getBoundingClientRect();
    // P3 不遮住玩家、被點（hover）的貨與它的大圖、右鍵選單
    C.el.querySelectorAll('.e3s-good.hl, .e3s-tag, .e3s-menu, .o3menu, .e3s-ready, .e3m-lab, .e3m-confirm').forEach((e) => { if (getComputedStyle(e).display === 'none') return; const q = e.getBoundingClientRect(); if (q.width) avoid.push({ x: q.left - er.left, y: q.top - er.top, w: q.width, h: q.height }); });
    const fixR = Array.from(C.el.querySelectorAll('[data-a=spot].e3fix, .e3s-ready, .e3m-lab, .e3m-confirm')).filter((e) => getComputedStyle(e).display !== 'none').map((e) => e.getBoundingClientRect()).filter((q) => q.width).map((q) => ({ x: q.left - er.left - 4, y: q.top - er.top - 4, w: q.width + 8, h: q.height + 8 })); avoid.push(...fixR);   // R5：就緒標籤、意圖標籤、確認條也是泡泡一定要讓的（標籤不動，泡泡往上疊 → 翻側）
    BL.querySelectorAll('.e3h-edge').forEach((e) => e.remove());
    // pr58 L3：名牌（人、房子、小地點）也是泡泡要讓的；碰到就往上疊（+stackPx 26），疊不下翻側
    const tagR = C.W.A.lay66 ? Array.from(C.el.querySelectorAll('.bld > span, [data-a=spot], .fig[data-a=street] > span')).filter((e) => getComputedStyle(e).display !== 'none' && e.offsetWidth).map((e) => e.getBoundingClientRect()).map((q) => ({ x: q.left - er.left, y: q.top - er.top, w: q.width, h: q.height })) : [];
    ['p1', 'p2', 'p3'].forEach((kind) => {
      const b = BUB[kind]; if (!b) return; const e = b.el, m = b.fig;
      const vis = visOf(C, m), r = X.figRect(C.W, m), off = !onScreen(C, r);
      if (kind === 'p3' && (vis < CFG.visMin || off)) { e.style.display = 'none'; b.hidden = true; return; }
      if (off) {   // P1／P2：NPC 在畫面外 → 舞台邊緣指示牌（名字＋方向箭頭）
        e.style.display = 'none'; const t = document.createElement('div'); t.className = 'e3h-edge'; t.setAttribute('data-testid', 'e3h-edge-' + kind);
        const cx = r.x + r.w / 2, cy = r.y + r.h / 2, ar = cx < 0 ? '←' : cx > VW ? '→' : cy < 0 ? '↑' : '↓'; t.textContent = (b.name || '') + ' ' + ar; BL.appendChild(t);
        t.style.left = Math.max(4, Math.min(VW - 4 - t.offsetWidth, cx - t.offsetWidth / 2)) + 'px'; t.style.top = Math.max(40, Math.min(H - 4 - t.offsetHeight, cy)) + 'px'; return;
      }
      e.style.display = ''; b.hidden = false; const w = e.offsetWidth, h = e.offsetHeight, hx = r.x + r.w / 2, top = r.y - B.headGap;
      const lo = B.edge + w / 2, hi = VW - B.edge - w / 2, cl = (x) => Math.round(Math.max(lo, Math.min(hi, x)));
      const rightFirst = hx > VW * 0.75;
      const C0 = [];
      for (let s = 0; s <= (kind === 'p1' ? 0 : B.stackMax); s++) C0.push({ side: 'up', x: cl(hx) - w / 2, y: Math.round(top - B.tail[1] - h - s * B.stackPx) });
      const sideR = { side: 'right', x: Math.round(r.x + r.w + B.tail[1]), y: Math.round(r.y + r.h * 0.2) }, sideL = { side: 'left', x: Math.round(r.x - B.tail[1] - w), y: Math.round(r.y + r.h * 0.2) };
      C0.push(...(rightFirst ? [sideL, sideR] : [sideR, sideL]));
      const fits = (q) => q.y >= B.top && q.x >= B.pad && q.x + w <= VW - B.pad && q.y + h <= H - B.pad;
      const free = (q) => { const a = { x: q.x, y: q.y, w, h }; return placed.every((p) => !ov(a, p)) && tagR.every((p) => !ov(a, p)) && (kind !== 'p3' ? fixR.every((p) => !ov(a, p)) : avoid.every((p) => !ov(a, p))); };   // N3：泡泡也不蓋固定在上緣的地名牌
      let pick = C0.find((q) => fits(q) && free(q));
      if (!pick && kind === 'p1') pick = C0.find(fits) || C0[0];   // P1 永不讓位
      if (!pick) { e.style.display = 'none'; b.hidden = true; return; }   // 擠：淡出讓位
      e.style.left = pick.x + 'px'; e.style.top = pick.y + 'px'; e.dataset.side = pick.side;
      if (pick.side === 'up') e.style.setProperty('--tx', Math.round(Math.max(10, Math.min(w - 10, hx - pick.x))) + 'px'); else e.style.setProperty('--ty', Math.round(Math.max(10, Math.min(h - 10, r.y + r.h * 0.2 + 10 - pick.y))) + 'px');
      placed.push({ x: pick.x, y: pick.y, w, h });
    });
  }
  // 閒話：視線內、≤6 格、非剪影、最近的 1 人；每人冷卻 30 s；全場間隔 4 s；暫停中、倍率 >1× 不產生
  function idleTick() {
    const C = cur(), t = now(), dt = (t - lastTick) / 1000; lastTick = t; if (!C || !LAY || !LAY.isConnected) return;
    const ck = clock(), b3 = BUB.p3;
    if (b3) {
      const p = b3.fig.position;
      if (!ck.paused && !b3.hover) b3.alive += dt;   // 暫停：凍結；滑鼠停在泡泡上：暫停計時
      if (b3.alive >= b3.life || cheb(C, p.x, p.z) > CFG.idleBubbleRangeCells) drop('p3');
    }
    if (BUB.p3 || ck.paused || ck.rate > 1 || X.walking() || t - lastIdle < CFG.idleBubbleGapSec * 1000) return;
    const cand = [];
    if (shopOpen()) ['keeper', 'apprentice'].forEach((id) => { const m = SHOP().fig(id); if (m) cand.push({ m, key: 'shop:' + id, id: id === 'keeper' ? 'np_shigan' : null }); });
    else {
      C.el.querySelectorAll('.fig[data-a=street]').forEach((e) => { if (e._m3 && e._m3.visible) cand.push({ m: e._m3, key: 'npc:' + e.getAttribute('data-v'), id: e.getAttribute('data-v') }); });
      (C.W.walkers || []).forEach((m, i) => { if (m.visible) cand.push({ m, key: 'walker:' + (m.id || i), id: null }); });
    }
    const ok = cand.map((q) => Object.assign(q, { d: cheb(C, q.m.position.x, q.m.position.z) })).filter((q) => q.d <= CFG.idleBubbleRangeCells && t - (COOL.get(q.key) || -1e9) >= CFG.idleBubbleCooldownSec * 1000 && visOf(C, q.m) >= CFG.visMin).sort((a, b) => a.d - b.d);
    const q = ok[0]; if (!q) return;
    const L = q.id && window.SHL_LORE && window.SHL_LORE.NPC[q.id], lines = ((L && L.greet) || CFG.txt.idle).filter((s) => [...s].length <= CFG.bubble.maxChars);
    const text = (lines.length ? lines : CFG.txt.idle)[idleN++ % (lines.length || CFG.txt.idle.length)];
    COOL.set(q.key, t); lastIdle = t; say('p3', q.m, text, { key: q.key, log: CFG.txt.idleLog.includes(text) });
  }
  setInterval(idleTick, CFG.idleBubbleTickMs);
  // 滑鼠停在泡泡上（泡泡不接點擊：用座標判斷）
  document.addEventListener('pointermove', (ev) => { const b = BUB.p3; if (!b || b.hidden) return; const r = b.el.getBoundingClientRect(); b.hover = ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom; }, true);
  // 玩家一動（點地板、鍵盤移動）：閒話泡泡立即淡出；固定對話要 Esc／點一下才關
  document.addEventListener('pointerdown', (ev) => {
    if (BUB.p1 && !ev.target.closest('.e3s-menu')) { drop('p1'); }
    if (BUB.p3 && ev.target.closest && (ev.target.closest('.e3-walk') || ev.target.closest('.e3s-floor'))) drop('p3');
  }, true);

  // ================== 輸入：hover、游標、H、空閒 ==================
  const input = () => { ST.lastIn = now(); };
  ['pointermove', 'pointerdown', 'keydown', 'wheel'].forEach((k) => document.addEventListener(k, input, true));
  document.addEventListener('pointerover', (ev) => { const C = cur(); if (!C) return; if (!C.el.contains(ev.target)) { if (ST.hover) { ST.hover = null; render(C); } return; } ST.hover = hoverItem(C, ev.target); setCursor(C, cursorOf(C, ev.target, ev)); render(C); }, true);
  document.addEventListener('pointermove', (ev) => {
    const C = cur(); if (!C || !C.el.contains(ev.target)) return;
    setCursor(C, cursorOf(C, ev.target, ev));
    DH.x = ev.clientX; DH.y = ev.clientY; destHover(C, ev.target, ev.clientX, ev.clientY);
  }, true);
  // v2 大關②：架／櫃檯／室內地板 hover＝將站的菱形格（P1 答覆 1–5）：架本身不描邊；地板被佔＝畫最近空鄰格；點下去藏到滑鼠換格；主角在走時每 100 ms 重算；沒有可站格＝不畫、游標 blocked
  const DH = { x: -1, y: -1, hide: null };
  function destHover(C, t, x, y) {
    const S = SHOP(); if (!S || !t || !t.closest) return;
    const fu = t.closest('.e3s-furn'), fl = !fu && t.closest('.e3s-floor'); if (!fu && !fl) return;
    const r = C.el.getBoundingClientRect(), raw = fu ? 'furn:' + fu.dataset.v : (() => { const q = S.floorCell(x - r.left, y - r.top); return q ? 'cell:' + q.join(',') : null; })();
    if (DH.hide && DH.hide === raw) { if (ST.hover && ST.hover.kind === 'dest') { ST.hover = null; render(C); } return; }
    DH.hide = null;
    const M = X.move, c = fu ? S.standOf && S.standOf(fu.dataset.v) : raw && M && M.standCell ? M.standCell(raw.slice(5).split(',').map(Number)) : raw && raw.slice(5).split(',').map(Number);
    if (!c) { setCursor(C, 'blocked'); if (ST.hover && ST.hover.kind === 'dest') { ST.hover = null; render(C); } return; }
    const k = 'dest:' + c.join(',');
    if (k !== (ST.hover && ST.hover.key)) { ST.hover = { kind: 'dest', key: k, cell: c, poly: [[c[0], c[1]], [c[0] + 1, c[1]], [c[0] + 1, c[1] + 1], [c[0], c[1] + 1]].map((q) => S.cellPt(q[0] - 0.5, q[1] - 0.5)) }; render(C); }
  }
  document.addEventListener('pointerdown', (ev) => { const C = cur(), t = ev.target; if (!C || !t.closest || !(t.closest('.e3s-furn') || t.closest('.e3s-floor'))) return; const S = SHOP(), r = C.el.getBoundingClientRect(), fu = t.closest('.e3s-furn'), q = !fu && S && S.floorCell(ev.clientX - r.left, ev.clientY - r.top); DH.hide = fu ? 'furn:' + fu.dataset.v : q ? 'cell:' + q.join(',') : null; if (ST.hover && ST.hover.kind === 'dest') { ST.hover = null; render(C); } }, true);
  setInterval(() => { const C = cur(); if (!C || DH.x < 0 || !shopOpen()) return; const e = document.elementFromPoint(DH.x, DH.y); if (e && C.el.contains(e)) destHover(C, e, DH.x, DH.y); }, 100);
  window.addEventListener('keydown', (e) => {
    if (BUB.p1 && e.key === 'Escape') { drop('p1'); return; }
    const k = (e.key || '').toLowerCase(), C = cur(); if (!C || (e.target && e.target.closest && e.target.closest('input,textarea,select'))) return;
    if (k === CFG.p2Key || (CFG.p2KeyAlt && e.key === CFG.p2KeyAlt)) { ST.p2 = !ST.p2; render(C); }
  });
  // 空閒微光：3 現實秒無輸入 → 視線內 P3 脈動一次（1 s），之後 15 s 內不重複
  setInterval(() => {
    const C = cur(), t = now(); if (!C || !LAY) return;
    if (t - ST.lastIn >= CFG.idleGlowSec * 1000 && t - ST.lastPulse >= CFG.idleGlowRepeatSec * 1000 && SV3 && SV3.childNodes.length) {
      ST.lastPulse = t; ST.pulseUntil = t + CFG.idleGlowPulseSec * 1000; ST.pulses = (ST.pulses || 0) + 1;
      document.documentElement.style.setProperty('--hl-pulse', CFG.idleGlowPulseSec + 's'); SV3.classList.remove('pulse'); void SV3.getBoundingClientRect(); SV3.classList.add('pulse');
      setTimeout(() => SV3.classList.remove('pulse'), CFG.idleGlowPulseSec * 1000);
    }
  }, 250);

  // ================== 掛上排版與每幀 ==================
  // PR #55 複審 N2（併入大關②）：名牌（人）、地標牌（房子、小地點）互相避讓，間距 ≥4 px；被擋到的（較下面那一個）往下推。地標牌也讓開 P3 腳下環
  const TAGGAP = 4, EDGE = 8;
  // 舞台上固定的 UI（R1）：標題列、右上的鈕（離開・地圖、鍵盤小鈕／動作清單）、店裡的 HUD 眼睛
  const CHROME = '[data-a=spot].e3fix, .pname2, [data-testid=btn-leave], [data-testid=black-acts], [data-testid=o3-acts], .e3s-eye, .e3s-ready, .e3m-lab';
  const chrome = (C, er) => Array.from(C.el.querySelectorAll(CHROME)).filter((e) => { const cs = getComputedStyle(e); return cs.display !== 'none' && cs.visibility !== 'hidden'; }).map((e) => e.getBoundingClientRect()).filter((r) => r.width).map((r) => ({ x: r.left - er.left, y: r.top - er.top, w: r.width, h: r.height }));
  function untangle(C) {
    const er = C.el.getBoundingClientRect(), vis = (e) => { const cs = getComputedStyle(e); return cs.display !== 'none' && cs.visibility !== 'hidden' && e.offsetWidth; };
    const tags = Array.from(C.el.querySelectorAll('.bld > span, [data-a=spot], .fig[data-a=street] > span')).filter(vis);
    tags.forEach((e) => { if (e._n2) { e.style.translate = ''; e._n2 = 0; } });
    const rings = SV3 ? Array.from(SV3.querySelectorAll('ellipse')).map((q) => q.getBoundingClientRect()).filter((r) => r.width).map((r) => ({ x: r.left - er.left, y: r.top - er.top, w: r.width, h: r.height })) : [];
    const R = tags.filter((e) => !e.matches('.e3fix')).map((e) => { const r = e.getBoundingClientRect(); return { e, x: r.left - er.left, y: r.top - er.top, w: r.width, h: r.height, land: !e.closest('.fig') }; }).sort((a, b) => a.y - b.y || a.x - b.x);
    const hit = (a, b) => a.x < b.x + b.w + TAGGAP && b.x < a.x + a.w + TAGGAP && a.y < b.y + b.h + TAGGAP && b.y < a.y + a.h + TAGGAP;
    const placed = chrome(C, er); let moved = 0;   // R1：HUD 眼睛、舞台標題列、右上的鈕先當禁區（牌碰到就往下推）
    const VWs = er.width || VW, Hs = C.C.h || 520;
    // pr58 L1（66×54）：名牌與目標框（E 鍵互動目標、確認條的目標框）間距 ≥4 px：名牌往上推到框上方 4 px；上緣夾不進 y ≥8 就翻到框下方
    const tgt = C.W.A.lay66 ? Array.from(C.el.querySelectorAll('.e3m-kt, .e3m-crimebox')).filter(vis).map((e) => e.getBoundingClientRect()).filter((r) => r.width).map((r) => ({ x: r.left - er.left, y: r.top - er.top, w: r.width, h: r.height })) : [];
    R.forEach((q) => {
      const off = q.x + q.w <= 0 || q.x >= VWs || q.y + q.h <= 0 || q.y >= Hs;   // 整塊在舞台外：不拉進來（但彼此照樣避讓，走進畫面時不會疊著）
      const dx = off ? 0 : Math.max(EDGE, Math.min(VWs - EDGE - q.w, q.x)) - q.x;   // R4：x 夾在 [8, 796−8−牌寬]
      let dy = off ? 0 : Math.max(0, EDGE - q.y);   // R3：上緣 y ≥8
      const T0 = tgt.find((p) => hit({ x: q.x + dx, y: q.y + dy, w: q.w, h: q.h }, p));
      if (T0) dy = T0.y - TAGGAP - q.h - q.y >= EDGE - q.y ? T0.y - TAGGAP - q.h - q.y : T0.y + T0.h + TAGGAP - q.y;
      for (let k = 0; k < 12; k++) { const r = { x: q.x + dx, y: q.y + dy, w: q.w, h: q.h }, o = placed.find((p) => hit(r, p)) || tgt.find((p) => hit(r, p)) || (q.land && rings.find((p) => hit(r, p))); if (!o) break; dy = o.y + o.h + TAGGAP - q.y; }
      if (dy || dx) { q.e.style.translate = q.e.matches('[data-a=spot]') ? 'calc(var(--cx, 0px) + ' + Math.round(dx) + 'px) calc(var(--cy, 0px) + ' + Math.round(dy) + 'px)' : Math.round(dx) + 'px ' + Math.round(dy) + 'px'; q.e._n2 = 1; moved++; }   // 小地點牌本身吃鏡頭平移（--cx／--cy），要疊上去
      placed.push({ x: q.x + dx, y: q.y + dy, w: q.w, h: q.h });
    });
    fixTag(C);
    ST.n2 = { tags: R.length, moved };
  }
  // N3／R2：所在地的地名牌固定在上緣、層級在 hover／目標框／確認條之下；碰到人的點擊框、hover 環、目標框、確認條、E 小牌（間距 <4 px）就沿上緣左右讓開，讓不開就 150 ms 淡出
  const FIXAVOID = '.fig[data-a=street], .e3s-npc, .e3s-good.hl, .e3m-kt, .e3m-ekey, .e3m-crimebox, .e3m-confirm, .e3s-ready, .e3m-lab, .e3h-p1 > g';
  function fixTag(C) {
    const fx = C.el.querySelector('[data-a=spot].e3fix'); if (!fx) return;
    const cs = getComputedStyle(fx); if (cs.display === 'none' || !fx.offsetWidth) return;
    const er = C.el.getBoundingClientRect(); fx.style.translate = '';
    const r0 = fx.getBoundingClientRect(), boxes = Array.from(C.el.querySelectorAll(FIXAVOID)).filter((e) => getComputedStyle(e).display !== 'none').map((e) => e.getBoundingClientRect()).filter((r) => r.width);
    const hitF = (dx) => boxes.some((r) => r.left < r0.right + dx + TAGGAP && r0.left + dx - TAGGAP < r.right && r.top < r0.bottom + TAGGAP && r0.top - TAGGAP < r.bottom);
    let dx = 0, ok = !hitF(0);
    for (let k = 1; !ok && k < 32; k++) { const d = Math.ceil(k / 2) * 24 * (k % 2 ? 1 : -1); if (r0.left - er.left + d >= EDGE && r0.right - er.left + d <= er.width - EDGE && !hitF(d)) { dx = d; ok = true; } }
    if (dx) fx.style.translate = dx + 'px 0';
    fx.classList.toggle('e3fade', !ok); ST.n3 = ok ? dx : 'fade';
  }
  X.onLayout.push((C0) => {
    const C = cur(); if (!C || C !== C0) { if (LAY) LAY.style.display = 'none'; return; }
    C.W.post.after = after;
    const sk = C.S.loc + (shopOpen() ? ':in' : '');
    if (!ST.seen.has(sk)) { ST.seen.add(sk); ST.preview = now() + CFG.p2PreviewSec * 1000; setTimeout(() => { const C2 = cur(); if (C2) render(C2); }, CFG.p2PreviewSec * 1000 + 20); }
    if (ST.hover && ST.hover.el && !ST.hover.el.isConnected) ST.hover = null;
    render(C);
    untangle(C);
  });
  // 主角／鏡頭動了（每幀比對，不等 66 ms 節流）：牌重新避讓（R1–R4 跟著鏡頭）、站位菱形重算（P1 答覆 5）；其餘（泡泡、標記）照 66 ms 節流重畫
  X.onFrame.push((t) => {
    const C = cur(); if (!C || !LAY) return false;
    const p = C.W.pc.position, s = p.x.toFixed(3) + p.z.toFixed(3) + (C.W.tgt || []).join() + (ST.preview > now());
    if (s !== ST.pf) { ST.pf = s; ST.dirty = true; if (DH.x >= 0 && shopOpen()) { const e = document.elementFromPoint(DH.x, DH.y); if (e && C.el.contains(e)) destHover(C, e, DH.x, DH.y); } }   // 站位菱形：主角一動當幀重算（P1 答覆 5）
    if (t - (ST.lastF || 0) < CFG.frameMs) return false;
    ST.lastF = t; fixTag(C);
    if (ST.dirty) untangle(C);   // 牌的避讓（R1–R4 跟著鏡頭）：DOM 量測貴，最多每 66 ms 一次；停下後那一次也會補到
    if (ST.dirty || BUB.p1 || BUB.p2 || BUB.p3 || (ST.hover && ST.hover.kind === 'person')) render(C);
    ST.dirty = false;
    return false;
  });

  // ================== 大關②：P2「發現你」擴到鐵鋪室內以外（鎮上的店：面板裡偷被抓＝那棟的人頭上 P2 泡泡＋日誌） ==================
  if (window.SHL_BLACK && window.SHL_BLACK.uiAct && !window.SHL_BLACK._p2) {
    const B0 = window.SHL_BLACK, st0 = B0.uiAct; B0._p2 = 1;   // 面板的偷／扒走 black.js uiAct('steal:N'／'pick'）：包一層，被抓（回傳 ok＝false）才出泡泡
    B0.uiAct = function (v) {
      const S = window.SHL && window.SHL.state, bid = S && S.townTab, r = st0.apply(this, arguments);
      const C = cur(); if (!C || !/^(steal|pick)/.test(String(v)) || !r || typeof r !== 'object' || r.ok) return r;
      const D = window.SHL_DATA, npc = bid && D.BUILDINGS[bid] && D.BUILDINGS[bid].npc, e = npc ? C.el.querySelector('.fig[data-a=street][data-v="' + npc + '"]') : null, fig = e && e._m3;
      const where = bid ? D.BUILDINGS[bid].name : D.NODES[S.loc].name, name = fig ? nameOf(fig) : (npc && D.NPCS[npc] ? D.NPCS[npc].name : CFG.txt.anon);
      if (fig) say('p2', fig, CFG.txt.spot[0], { name, log: name + '（' + where + '）：「' + CFG.txt.spot[0] + '」' });
      else { const k = window.SHL._k; k.log(name + '（' + where + '）：「' + CFG.txt.spot[0] + '」'); }
      ST.p2spots = (ST.p2spots || 0) + 1; return r;
    };
  }

  // ================== 對外（店裡掛點、測試） ==================
  L3._hint = {
    cfg: CFG, cursorKinds: CURSOR_KINDS, cursorURL: (k) => CURSOR['cursor-' + k], stayOf, clock,
    // 店裡的掛點：P1 玩家主動對話（固定、不計時、Esc／點一下關）、P2 被看見
    talk: (fig, text, name) => say('p1', fig, text, { name }),
    spot: (fig, name, where) => { const n = nameOf(fig) || name; return say('p2', fig, CFG.txt.spot[0], { name: n, log: n + '（' + where + '）：「' + CFG.txt.spot[0] + '」' }); },
    say: (kind, fig, text, o) => say(kind, fig, text, o || {}), drop,
    p2: (on) => { ST.p2 = on === undefined ? !ST.p2 : !!on; const C = cur(); if (C) render(C); return ST.p2; },
    hover: (el) => { const C = cur(); if (!C) return; ST.hover = el ? hoverItem(C, el) : null; render(C); return ST.p1; },
    render: () => { const C = cur(); if (C) render(C); },
    idle: (t) => { if (t !== undefined) ST.lastIn = t; return { lastIn: ST.lastIn, pulses: ST.pulses || 0, pulsing: ST.pulseUntil > now() }; },
    count: () => { const C = cur(); return C ? items(C).length : 0; }, ranked: () => { const C = cur(); return C ? items(C).sort(rank).map((o) => o.key) : []; },
    p1open: () => !!BUB.p1, p2spots: () => ST.p2spots || 0, gossipLogged: () => ST.gossipLogged || 0,
    untangle: () => { const C = cur(); if (C) untangle(C); return ST.n2; }, n2: () => ST.n2, n3: () => ST.n3, fixTag: () => { const C = cur(); if (C) fixTag(C); return ST.n3; },
    nameOf, tick: idleTick, resetIdle: () => { COOL.clear(); lastIdle = -1e9; },
    state: () => ({ p2: ST.p2, preview: ST.preview > now(), mode: ST.mode, marks: ST.marks.slice(), p1: ST.p1, outline: ST.outline.length, drawn: ST.drawn || 0, cursor: ST.cursor, w: divNow(),
      pcLine: !!ST.pcLine, bubbles: ['p1', 'p2', 'p3'].filter((k) => BUB[k] && !BUB[k].hidden).length, bub: ['p1', 'p2', 'p3'].map((k) => BUB[k] && { kind: k, text: BUB[k].text, life: BUB[k].life, alive: BUB[k].alive, hidden: !!BUB[k].hidden }) }),
  };
})();
