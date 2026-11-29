/* 《山海錄》世界地圖三層的介面（大陸 Z0 › 區域 Z1 › 地方 Z2）與勢力總覽。須在 js/ui.js 之前載入（ui.js 只呼叫這裡）。
 * 第 4 期製作人取值（docs/proposals/phase4-map/OPEN-QUESTIONS）：
 *   題 3 三層切換延伸現有切圖鈕：麵包屑＋點區塊往下鑽＋返回。
 *   題 5 這一輪不新增可進入的地點：可旅行的仍是 data.js 的 15 點，其他點點了出資訊卡（名稱、類型、控制勢力、尚未開放）。
 *   題 9 未開放區 Z0／Z1／Z2 都能瀏覽，但不能旅行；中山只能遠望（不進 Z2）；裂縫外不出現；暗路點預設不顯示。
 *   題 15 大陸圖改用 Z0 398×280 @2x（796×560）。
 * 存檔不動：S.mapView 沿用舊值 'region'（＝行旅頁 Z1-2）、'continent'（＝Z0），另可存頁 id（'Z1-3'、'Z2-A2'…）；SCHEMA 不升。 */
'use strict';

(function () {
  const WO = window.SHL_WORLD, WM = window.SHL_WORLDMAP;
  if (!WO || !WO.data) return;
  const TRAVEL = WO.PAGES.HY ? 'HY' : 'Z1-2';   // 行旅頁（DEV-10b）：灰窯原全圖，15 個既有地點都在這頁
  const MW = 796, MH = 560;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let SEL = null, SELPAGE = null;               // 地圖上選取的點（資訊卡）
  let FTAB = 'rep', FSEL = null;                // 勢力總覽分頁、展開的勢力

  function page(S) {
    const v = S.mapView;
    if (v === 'continent') return 'Z0';
    if (v && WO.PAGES[v]) return v;
    return TRAVEL;
  }
  function crumbs(pid) {
    return WO.chain(pid).map((k) => [k, WO.PAGES[k].short]);
  }
  // 顯示寬度估算（11px 字：全形 11、半形 6）
  function tw(s, px) { px = px || 11; let w = 0; for (const ch of s) w += ch.charCodeAt(0) > 255 ? px : px * 0.56; return Math.ceil(w); }
  function hit(a, b) { return a[0] < b[0] + b[2] && a[0] + a[2] > b[0] && a[1] < b[1] + b[3] && a[1] + a[3] > b[1]; }
  function inMap(r) { return r[0] >= 2 && r[1] >= 2 && r[0] + r[2] <= MW - 2 && r[1] + r[3] <= MH - 2; }

  // 野徑（trails_v1）與官道（roads_v1）路徑：給 SVG 畫已知的邊與路線
  const TRAIL = {};
  WO.data.trails.forEach((t) => { const p = []; for (let i = 0; i < t.p.length; i += 2) p.push([t.p[i], t.p[i + 1]]); TRAIL[t.edge] = p; TRAIL[t.edge.split('-').reverse().join('-')] = p.slice().reverse(); });
  const ROADS = WO.data.roads.filter((r) => r.k === '官道').map((r) => { const p = []; for (let i = 0; i < r.p.length; i += 2) p.push([r.p[i] + 0.5, r.p[i + 1] + 0.5]); return { a: r.a, b: r.b, p }; });
  function roadPath(a, b) {               // 官道鏈上 a→b（清單編號）
    const prev = { [a]: null }, q = [a];
    while (q.length) { const x = q.shift(); if (x === b) break; ROADS.forEach((r) => { const y = r.a === x ? r.b : r.b === x ? r.a : null; if (y && !(y in prev)) { prev[y] = [x, r]; q.push(y); } }); }
    if (!(b in prev)) return null;
    let pts = [], x = b;
    while (prev[x]) { const [px, r] = prev[x]; const seg = r.a === px ? r.p : r.p.slice().reverse(); pts = seg.concat(pts); x = px; }
    return pts;
  }
  function edgePath(D, e) {
    const A = D.NODES[e.a], B = D.NODES[e.b];
    const p = e.road ? roadPath(A.pt, B.pt) : TRAIL[e.a + '-' + e.b];
    if (p && p.length > 1) { const q = p.slice(); q[0] = [A.x, A.y]; q[q.length - 1] = [B.x, B.y]; return q; }
    return [[A.x, A.y], [B.x, B.y]];
  }

  // ======================= 地圖 =======================
  // 地名取捨（DEV-10b）：同一頁的字有上限，依重要性排：可前往的地點 > 城鎮與關口 > 其他；放不下的不顯示，滑過才出（.wtip）。
  const RANK = { 大城: 0, 城: 1, 總壇: 2, 鎮: 2, 關口: 3, 裂口: 3, 渡口: 4, 驛站: 4, 村: 5, 聚落: 5, 據點: 6, 廟壇: 6, 地城: 6, 收贓點: 7, 野外: 8, 地標: 8 };
  const LABEL_CAP = { 1: 18, 1.5: 0, 2: 16 };
  // 區塊標題（底圖上大一號、較淡的字）：區域圖標大區，灰窯原全圖與灰窯原地方頁標灰窯原五個分區
  const ZONE_SHORT = ['官道帶', '野徑藥林', '窯礦坡', '腐沼塚地', '獸徑裂口'];
  const TITLES = {};
  function titles(pid) {
    if (TITLES[pid]) return TITLES[pid];
    const P = WO.PAGES[pid], f = WO.frame(pid), out = [];
    if (P.lv >= 1) {
      const hy = P.lv >= 1.5 && (pid === 'HY' || P.up === 'HY');
      const g = WO.grid(hy ? 'huiyao' : 'regions'), names = hy ? ZONE_SHORT : WO.data.regionNames;
      const acc = {};
      for (let y = Math.max(0, Math.floor(f.y0)); y < Math.min(WO.H, f.y0 + 280 / f.s); y++) for (let x = Math.max(0, Math.floor(f.x0)); x < Math.min(WO.W, f.x0 + 398 / f.s); x++) {
        const k = g[y * WO.W + x]; if (!k) continue;
        const a = acc[k] || (acc[k] = [0, 0, 0]); a[0] += x + 0.5; a[1] += y + 0.5; a[2]++;
      }
      const tot = (280 / f.s) * (398 / f.s);
      Object.keys(acc).forEach((k) => {
        const a = acc[k], nm = names[k - 1]; if (!nm || nm === '大荒' || nm === '海外' || a[2] < tot * (hy ? 0.06 : 0.08)) return;
        const v = WO.toView(pid, a[0] / a[2], a[1] / a[2]); out.push({ name: nm, x: v[0], y: v[1], n: a[2] });
      });
      out.sort((a, b) => b.n - a.n);
    }
    return (TITLES[pid] = out.slice(0, 4));
  }
  // 圖例（可收合；記在瀏覽器，存不了也沒關係）。DEV-10c：改成緊湊的格狀版面（約 250 寬），地方頁預設收成一顆小鈕。
  //   LEG＝區域圖與全圖的偏好（預設展開）、LEG2＝地方頁的偏好（預設收合）；LEGF＝這一頁被擋住而臨時展開。
  let LEG = true, LEG2 = false, LEGF = null;
  try { LEG = localStorage.getItem('shl-wm-legend') !== '0'; LEG2 = localStorage.getItem('shl-wm-legend2') === '1'; } catch (e) { /* 私密視窗等：用預設 */ }
  const LEG_SZ = [[264, 53], [264, 93]];   // 圖例展開時的實際大小（全圖；區域圖與地方頁），給地名避讓用
  const LEG_ICONS = {
    1: [['c1', '城'], ['t1', '鎮'], ['g1', '關口'], ['s1', '驛站'], ['v1', '村'], ['fo1', '據點'], ['sh1', '廟壇'], ['rift7', '裂口']],
    2: [['c2', '城'], ['t2', '鎮'], ['g2', '關口'], ['s2', '驛站'], ['v2', '村'], ['fo2', '據點'], ['sh2', '廟壇'], ['d2', '地城']],
  };
  function legendHtml(lv, open, side) {
    const rc = side === 'r' ? ' r' : '';
    if (!open) return '<div class="wleg wleg-c' + rc + '" data-a="wlegend" data-testid="map-legend" title="展開圖例"><b>圖例</b><span class="wlegt">▸</span></div>';
    const sc = lv >= 2 ? 1 : 2;
    const sp = (id, nm) => { const z = WM ? WM.spriteSize(id) : [8, 8]; return '<span><i class="wli"><img src="' + (WM ? WM.spriteUrl(id) : '') + '" style="width:' + z[0] * sc + 'px;height:' + z[1] * sc + 'px" alt=""></i>' + nm + '</span>'; };
    let h = '<div class="wleg' + rc + '" data-testid="map-legend"><div class="wlegs wlegh" data-a="wlegend" title="收合圖例"><b>圖例</b><span class="wlegt">▾</span><span><i class="lk go"></i>可前往</span><span><i class="lk cur"></i>此地</span><span><i class="lk dest"></i>目的地</span><span><i class="lk off"></i>未開放</span></div>';
    const ic = LEG_ICONS[lv >= 2 ? 2 : lv === 1 ? 1 : 0];
    if (ic) h += '<div class="wlegg">' + ic.map((a) => sp(a[0], a[1])).join('') + '</div>';
    h += '<div class="wlegs"><span><i class="ln road"></i>官道</span><span><i class="ln post"></i>驛路</span><span><i class="ln trail"></i>野徑</span><span><i class="ln terr"></i>地盤</span></div>';
    return h + '</div>';
  }
  // ctx：ui.js 傳進來的工具（G、D、ico、tx、TX、tideInfo、預覽 p、目的地 dest）
  function mapHtml(S, ctx) {
    const { G, D, ico } = ctx;
    const pid = page(S), P = WO.PAGES[pid], lv = P.lv;
    if (SELPAGE !== pid) { SEL = null; SELPAGE = pid; }
    const season = typeof G.seasonOf === 'function' ? G.seasonOf(S.t) : 0;
    const cls = WM ? WM.ensure(pid, season) : '';
    const tid = lv === 0 ? 'continent' : 'worldmap';
    let h = '<div class="map wmap ' + cls + (lv === 0 ? ' z0' : '') + '" data-testid="' + tid + '" data-page="' + pid + '">';
    const occ = [];                               // 已佔用的矩形（給字避讓）
    const icn = [];                               // 底圖上的圖示（字不要蓋住；萬不得已才讓可前往地點的名字壓上去）
    // 資訊卡：放在選取點的另一側（點在右半邊就放左下），不蓋住點本身
    let cardLeft = false;
    if (SEL && WO.POINTS[SEL]) { const sp = WO.POINTS[SEL], sv = lv === 0 ? [sp.x * 2, sp.y * 2] : WO.toView(pid, sp.x, sp.y); cardLeft = sv[0] > MW / 2 && sv[1] > MH - 200; occ.push([cardLeft ? 0 : MW - 280, MH - 160, 280, 160]); }
    // ---- 麵包屑＋返回 ----
    const cr = crumbs(pid);
    let bc = '<div class="wcrumb" data-testid="map-crumb">';
    let bw = 8;
    cr.forEach(([id, name], i) => {
      if (i) { bc += '<span class="wsep">›</span>'; bw += 14; }
      const cur = id === pid;
      bc += cur ? '<b>' + esc(name) + '</b>' : '<button class="btn" data-a="mapView" data-v="' + id + '"' + (id === 'Z0' ? ' data-testid="btn-continent"' : ' data-testid="crumb-' + id + '"') + '>' + esc(name) + '</button>';
      bw += tw(name, 12) + (cur ? 4 : 18);
    });
    bc += '</div>';
    h += bc; occ.push([0, 0, bw + 16, 34]);
    let rb = '';
    if (lv > 0) rb += '<button class="btn mapsw2" data-a="mapView" data-v="' + (P.up || 'Z0') + '" data-testid="btn-up">返回上一層</button>';
    if (pid !== TRAVEL) rb += '<button class="btn mapsw2 gold" data-a="mapView" data-v="region" data-testid="btn-region">回行旅圖</button>';
    h += '<div class="wtools">' + rb + '</div>'; occ.push([MW - 210, 0, 210, 34]);
    occ.push([MW - 48, 38, 40, 36]);              // 右上角羅盤
    // ---- 圖例（區域、全圖、地方頁） ----

    // ---- 往下鑽：本頁內的下一層分頁框 ----
    if (lv === 0) {
      Object.keys(WO.PAGES).filter((k) => WO.PAGES[k].lv === 1).map((k) => WO.PAGES[k]).sort((a, b) => (b.b[2] - b.b[0]) * (b.b[3] - b.b[1]) - (a.b[2] - a.b[0]) * (a.b[3] - a.b[1])).forEach((Q) => {
        const x0 = Math.max(0, Q.b[0] * 2), y0 = Math.max(0, Q.b[1] * 2), x1 = Math.min(MW, Q.b[2] * 2), y1 = Math.min(MH, Q.b[3] * 2);
        h += '<div class="wfr" data-a="mapView" data-v="' + Q.id + '" data-testid="wfr-' + Q.id + '" style="left:' + x0 + 'px;top:' + y0 + 'px;width:' + (x1 - x0) + 'px;height:' + (y1 - y0) + 'px"><span>' + esc(Q.short) + '</span></div>';
      });
    } else if (lv < 2) {
      // 小的頁框疊在上面（倍率高＝框小），重疊處點到的是比較細的那頁
      Object.keys(WO.PAGES).filter((k) => WO.PAGES[k].up === pid).sort((x, y) => WO.PAGES[x].s - WO.PAGES[y].s).forEach((k) => {
        const Q = WO.PAGES[k]; const a = WO.toView(pid, Q.b[0], Q.b[1]), b = WO.toView(pid, Q.b[2], Q.b[3]);
        const x0 = Math.max(0, a[0]), y0 = Math.max(0, a[1]), x1 = Math.min(MW, b[0]), y1 = Math.min(MH, b[1]);
        if (x1 - x0 < 8 || y1 - y0 < 8) return;
        const open = WO.pageOpen(k);
        h += '<div class="wfr' + (open ? '' : ' far') + (Q.lv === 1.5 ? ' mid' : '') + '"' + (open ? ' data-a="mapView" data-v="' + k + '"' : ' title="中山封閉，只能遠望"') + ' data-testid="wfr-' + k + '" style="left:' + x0.toFixed(0) + 'px;top:' + y0.toFixed(0) + 'px;width:' + (x1 - x0).toFixed(0) + 'px;height:' + (y1 - y0).toFixed(0) + 'px"><span>' + esc(Q.short) + (open ? '' : '・只能遠望') + '</span></div>';
      });
    }

    // ---- 底圖上的其他點：先記下圖示位置（字要避開） ----
    const L = lv > 0 && WM ? WM.layout(pid) : [];
    L.forEach((o) => { if (!o.game) icn.push([o.x * 2 - 1, o.y * 2 - 1, o.w * 2 + 2, o.h * 2 + 2]); });

    // ---- 旅行點（只在 Z1／全圖／Z2；15 點、已知的才畫） ----
    const dest = ctx.dest, p = ctx.p, routeEdges = p ? p.edges : [], td = ctx.td;
    const nodes = [];
    if (lv > 0) {
      const big = lv >= 1.5, box = big ? 38 : 26;
      Object.keys(D.NODES).forEach((id) => {
        if (!G.known(id)) return;
        const n = D.NODES[id]; const [x, y] = WO.toView(pid, n.x, n.y);
        if (x < -4 || y < -4 || x > MW + 4 || y > MH + 4) return;
        nodes.push({ id, n, x, y, box, bx: x - box / 2, by: y - box / 2 });
      });
      // 擠在一起的點（例：野徑岔口與鴉巢）沿螺旋推開，最多 36px；推開的點用細線連回原位
      nodes.forEach((o, k) => {
        for (let r = 0; r <= 36; r += 2) {
          let ok = false;
          for (let a = 0; a < 16 && !ok; a++) {
            const bx = o.x - box / 2 + (r ? Math.round(Math.cos(a * Math.PI / 8) * r) : 0), by = o.y - box / 2 + (r ? Math.round(Math.sin(a * Math.PI / 8) * r) : 0);
            ok = nodes.slice(0, k).every((q) => !hit([bx - 2, by - 2, box + 4, box + 4], [q.bx, q.by, box, box]));
            if (ok) { o.bx = bx; o.by = by; }
            if (!r) break;
          }
          if (ok) break;
        }
        o.bx = Math.max(2, Math.min(MW - box - 2, o.bx)); o.by = Math.max(36, Math.min(MH - box - 2, o.by));
        o.cx = o.bx + box / 2; o.cy = o.by + box / 2;
        occ.push([o.bx, o.by, box, box]);
      });
    }

    // ---- 圖例：左下；左下有可前往的地點就改放右下；兩邊都擋到就收成一顆小鈕（實測大小＋邊距）----
    if (lv > 0) {
      const sz = lv === 1.5 ? LEG_SZ[0] : LEG_SZ[1];
      const blocked = (r) => nodes.some((o) => hit(r, [o.bx - 4, o.by - 4, o.box + 8, o.box + 8])) || (SEL && occ.length && hit(r, occ[0]));
      const L0 = [0, MH - sz[1], sz[0], sz[1]], R0 = [MW - sz[0], MH - sz[1], sz[0], sz[1]];
      const pref = lv >= 2 ? LEG2 : LEG;
      let side = !blocked(L0) ? 'l' : !blocked(R0) ? 'r' : null, open = (pref && !!side) || LEGF === pid;
      if (!side) side = blocked([0, MH - 30, 76, 30]) ? 'r' : 'l';
      h += legendHtml(lv, open, side);
      const w = open ? sz[0] : 76, hh = open ? sz[1] : 30;
      occ.push([side === 'l' ? 0 : MW - w, MH - hh, w, hh]);
    }

    // ---- 已知的野徑與路線（SVG；野徑用美術 trails_v1，官道用 roads_v1） ----
    if (lv > 0) {
      const V = (pt) => WO.toView(pid, pt[0], pt[1]);
      let svg = '<svg width="796" height="560" class="wsvg">';
      D.EDGES.forEach((e) => {
        if (!G.known(e.a) || !G.known(e.b)) return;
        const on = routeEdges.includes(e);
        if (e.road && !on) return;                 // 官道已畫在底圖上
        const pts = edgePath(D, e).map(V).map((q) => q[0].toFixed(1) + ',' + q[1].toFixed(1)).join(' ');
        if (on) {
          svg += '<polyline points="' + pts + '" fill="none" stroke="#0b0a08" stroke-opacity=".75" stroke-width="7" stroke-linejoin="round"/>';
          svg += '<polyline points="' + pts + '" fill="none" stroke="#e3bb5c" stroke-width="3" stroke-linejoin="round"/>';
        } else {
          svg += '<polyline points="' + pts + '" fill="none" stroke="#0b0a08" stroke-opacity=".7" stroke-width="3.5" stroke-linejoin="round"/>';
          svg += '<polyline points="' + pts + '" fill="none" stroke="#a8946c" stroke-width="1.5" stroke-dasharray="5 4" stroke-linejoin="round"/>';
        }
      });
      nodes.forEach((o) => { if (Math.hypot(o.cx - o.x, o.cy - o.y) > 5) svg += '<line x1="' + o.x.toFixed(1) + '" y1="' + o.y.toFixed(1) + '" x2="' + o.cx + '" y2="' + o.cy + '" stroke="#d8cfbd" stroke-width="1"/><rect x="' + (o.x - 2).toFixed(1) + '" y="' + (o.y - 2).toFixed(1) + '" width="4" height="4" fill="#d8cfbd" stroke="#0b0a08"/>'; });
      svg += '</svg>';
      h += svg;
    }
    nodes.forEach((o) => {
      const id = o.id, n = o.n;
      const rum = S.rumors.some((r) => r.node === id); const tide = td && td.town === id;
      const cl = (id === S.loc ? ' cur' : '') + (id === dest ? ' dest' : '') + (rum ? ' rum' : '') + (tide ? ' tide' : '') + (n.hidden ? ' secret' : '') + (o.box < 38 ? ' sm' : '');
      h += '<div class="mnode' + cl + '" data-a="dest" data-v="' + id + '" data-testid="node-' + id + '" title="' + n.name + '" style="left:' + o.bx + 'px;top:' + o.by + 'px">' + ico(n.ic, n.g, o.box < 38 ? 20 : 32) + '</div>';
    });
    // 標籤：先放「此地／獸潮／傳聞」與路線提示，再放旅行點名，再放區塊標題與其他地名；放不下就不放（滑過圖示仍有名稱）
    const labels = [];
    const free = (r, soft) => inMap(r) && occ.every((q) => !hit(r, q)) && (soft || icn.every((q) => !hit(r, q)));
    const place = (w, hgt, cands, soft) => { for (const pass of soft ? [false, true] : [false]) for (const c of cands) { const r = [Math.round(c[0]), Math.round(c[1]), w, hgt]; if (free(r, pass)) { occ.push(r); return r; } } return null; };
    // DEV-DYN 暫時掛點（新的連續縮放地圖 SHL_WMAP 上線後由 addPointSource 取代，這兩行可刪）：動態點資料來自 SHL_DYN.mapPoints()
    if (lv > 0 && window.SHL_DYNUI && !window.SHL_WMAP) h += window.SHL_DYNUI.mapMarks(S, pid, { occ, nodes, place: (w, hh, c) => place(w, hh, c, false) });
    if (p && dest && lv > 0) {
      const o = nodes.find((q) => q.id === dest); const w = 196;
      const cx = o ? o.cx : MW / 2, top = o ? o.by - 50 : 40;
      let x = Math.max(6, Math.min(MW - w - 6, cx - w / 2)), y = Math.max(38, top);
      if (o && y + 44 > o.by) y = o.by + o.box + 6;
      // DEV-10c：區域圖上 15 點擠在一小塊，提示框常蓋到別的可前往圖示——依序試上、下、左、右、再遠一點，找一個不蓋圖示的位置
      {
        const clear = (r) => inMap(r) && r[1] >= 36 && nodes.every((q) => !hit(r, [q.bx - 2, q.by - 2, q.box + 4, q.box + 4]));
        const ay = o ? o.cy : 60, cand = [[x, y]];
        if (o) for (const d of [6, 30, 60, 90, 130]) cand.push([cx - w / 2, o.by - 44 - d], [cx - w / 2, o.by + o.box + d], [o.bx - w - d, o.cy - 22], [o.bx + o.box + d, o.cy - 22]);
        let c = cand.map((q) => [Math.max(6, Math.min(MW - w - 6, Math.round(q[0]))), Math.max(38, Math.min(MH - 50, Math.round(q[1])))]).find((q) => clear([q[0], q[1], w, 44]));
        if (!c) { let bd = 1e9; for (let yy = 38; yy <= MH - 50; yy += 10) for (let xx = 6; xx <= MW - w - 6; xx += 12) { const dd = Math.hypot(xx + w / 2 - cx, yy + 22 - ay); if (dd < bd && clear([xx, yy, w, 44])) { bd = dd; c = [xx, yy]; } } }
        if (c) { x = c[0]; y = c[1]; }
      }
      const txt = ctx.tx(ctx.TX.map.bubble1, p) + '<br>' + ctx.tx(ctx.TX.map.bubble2, p);
      h += '<div class="tipbubble two" style="left:' + x + 'px;top:' + y + 'px;width:' + w + 'px" data-testid="route-tip">' + txt + '</div>';
      occ.push([x, y, w, 44]);
    }
    nodes.forEach((o) => {
      const id = o.id, rum = S.rumors.some((r) => r.node === id), tide = td && td.town === id;
      const tag = id === S.loc ? ['此地', ''] : id === dest ? ['目的地', ' destl'] : tide ? ['獸潮', ' tidel'] : rum ? ['傳聞', ' ruml'] : null;
      if (!tag) return;
      const w = tag[0].length > 2 ? 54 : 44;
      const r = place(w, 18, [[o.cx - w / 2, o.by - 21], [o.bx + o.box + 3, o.cy - 9], [o.bx - w - 3, o.cy - 9], [o.cx - w / 2, o.by + o.box + 3]], true);
      if (r) h += '<div class="here' + tag[1] + '" style="left:' + r[0] + 'px;top:' + r[1] + 'px">' + tag[0] + '</div>';
    });
    nodes.forEach((o) => {
      const w = tw(o.n.name) + 14, hh = 18;
      const r = place(w, hh, [[o.cx - w / 2, o.by + o.box + 3], [o.bx + o.box + 3, o.cy - 9], [o.bx - w - 3, o.cy - 9], [o.cx - w / 2, o.by - hh - 3], [o.bx + o.box + 3, o.by + o.box - 4], [o.bx - w - 3, o.by + o.box - 4]], true);
      if (r) h += '<div class="mlabel' + (o.id === S.loc ? ' curl' : '') + '" data-a="dest" data-v="' + o.id + '" style="left:' + r[0] + 'px;top:' + r[1] + 'px;width:' + w + 'px;justify-content:center;cursor:pointer">' + o.n.name + '</div>';
    });

    // ---- 其他地點：透明點擊區＋地名（字只在介面層，底圖不烤字）；名字有上限、依重要性取捨，其餘滑過才出 ----
    if (lv > 0 && WM) {
      const pri = (o) => (RANK[o.p.type] === undefined ? 9 : RANK[o.p.type]) + (o.own ? 0 : 20);
      let cap = LABEL_CAP[lv] || 0, shown = 0;
      const titleList = titles(pid);
      // 區塊標題先佔位（放不下就略過），地名再避開它
      const tl = [];
      titleList.forEach((t) => {
        const w = tw(t.name, 19) + t.name.length * 5 + 8, hgt = 24;
        const r = place(w, hgt, [[t.x - w / 2, t.y - 12], [t.x - w / 2, t.y - 44], [t.x - w / 2, t.y + 20], [t.x - w - 20, t.y - 12], [t.x + 20, t.y - 12]], true);
        if (r) tl.push('<div class="wtitle" style="left:' + r[0] + 'px;top:' + r[1] + 'px;width:' + w + 'px">' + esc(t.name) + '</div>');
      });
      h += tl.join('');
      L.filter((o) => !o.game).sort((a, b) => pri(a) - pri(b)).forEach((o) => {
        const x = o.x * 2, y = o.y * 2, w = o.w * 2, hh = o.h * 2;
        const lw = tw(o.p.name) + 8, lh = 15;
        let r = null;
        if (shown < cap) {
          r = place(lw, lh, [[x + w + 3, y + hh / 2 - 7], [x - lw - 3, y + hh / 2 - 7], [x + w / 2 - lw / 2, y + hh + 2], [x + w / 2 - lw / 2, y - lh - 2]]);
          if (r) { shown++; labels.push('<div class="wlbl' + (o.own ? '' : ' nb') + '" data-a="wpt" data-v="' + o.id + '" style="left:' + r[0] + 'px;top:' + r[1] + 'px;width:' + lw + 'px">' + esc(o.p.name) + '</div>'); }
        }
        // 沒有常駐名字的點：滑過才出名字（在點的哪一側看位置決定）
        const tip = r || SEL === o.id ? '' : '<span class="wtip' + (x > MW - 160 ? ' l' : '') + '">' + esc(o.p.name) + '</span>';
        h += '<div class="wpt' + (SEL === o.id ? ' sel' : '') + (lv === 1.5 ? ' dim' : '') + '" data-a="wpt" data-v="' + o.id + '" data-testid="wpt-' + o.id + '" title="' + esc(o.p.name) + '" style="left:' + (x - 3) + 'px;top:' + (y - 3) + 'px;width:' + (w + 6) + 'px;height:' + (hh + 6) + 'px">' + tip + '</div>';
      });
    }

    // ---- 大陸圖：七大區名牌、此地、總壇印、城、地盤圖例 ----
    if (lv === 0) {
      const CHIP = [['zhong', '中山', '地層與冥門所在，封閉，只能遠望', 196, 104, 'Z1-4'], ['nan', '南山', '火與岩漿', 150, 214, 'Z1-6'], ['bei', '北山', '冰雪洞窟', 212, 26, 'Z1-3'], ['xi', '西山', '毒沼古墓；東麓是灰窯原', 74, 150, 'Z1-2'], ['dong', '東山', '廢棄廟宇', 318, 170, 'Z1-5'], ['haiwai', '海外', '異國異人', 40, 232, 'Z1-8a'], ['dahuang', '大荒', '禁地', 362, 268, null]];
      CHIP.forEach(([k, n, d, x, y, go]) => { h += '<div class="cchip' + (k === 'xi' ? ' on' : '') + '"' + (go ? ' data-a="mapView" data-v="' + go + '"' : '') + ' title="' + d + '" style="left:' + (x * 2 - 36) + 'px;top:' + (y * 2 - 10) + 'px">' + n + '</div>'; occ.push([x * 2 - 36, y * 2 - 10, 72, 20]); });
      const N0 = D.NODES[S.loc] || D.NODES.huiyao;
      h += '<div class="chere" style="left:' + (N0.x * 2 - 40) + 'px;top:' + (N0.y * 2 + 14) + 'px">灰窯原（此地）</div>';
      h += '<div class="chere-dot" style="left:' + (N0.x * 2 - 3) + 'px;top:' + (N0.y * 2 - 3) + 'px"></div>';
      WO.data.markers.forEach((m) => {
        const pt = WO.POINTS[m.id];
        if (m.kind === 'seal') { const fid = WO.factionOf(m.faction); h += '<div class="wseal" data-a="fsel" data-v="' + (fid || '') + '" data-testid="seal-' + m.id + '" title="' + esc(m.faction + '總壇・' + (pt ? pt.name : '')) + '" style="left:' + (m.x * 2 - 2) + 'px;top:' + (m.y * 2 - 2) + 'px"></div>'; }
        else if (m.kind === 'city15' || m.kind === 'city9' || m.kind === 'outer_ring_event') {
          const w = (m.w || 9) * 2;
          h += '<div class="wpt' + (SEL === m.id ? ' sel' : '') + '" data-a="wpt" data-v="' + m.id + '" data-testid="wpt-' + m.id + '" title="' + esc(pt ? pt.name : '') + '" style="left:' + (m.x * 2 - 2) + 'px;top:' + (m.y * 2 - 2) + 'px;width:' + (w + 4) + 'px;height:' + (w * (m.kind === 'city15' ? 0.6 : 0.9) + 4) + 'px"></div>';
        }
      });
      h += '<div class="wlegend" data-testid="territory-legend"><b>地盤</b>' + Object.keys(WO.TERRITORY).map((f) => '<span data-a="fsel" data-v="' + f + '"><i style="border-color:' + WO.TERRITORY[f] + '"></i>' + WO.FACTIONS[f].name + '</span>').join('') + '<span class="sealk"><i class="dia"></i>總壇印</span></div>';
      h += '<div class="ccap">點區塊看區域圖。目前只走得到西山東麓的灰窯原，其餘只能看。</div>';
    }
    h += labels.join('');

    // ---- 資訊卡 ----
    if (SEL && WO.POINTS[SEL]) h += card(WO.POINTS[SEL], pid, G, cardLeft);
    h += '<div class="hintbox" id="hintbox" data-testid="hintbox" style="display:none"></div>';
    return h + '</div>';
  }
  function card(p, pid, G, left) {
    const F = p.fid ? WO.FACTIONS[p.fid] : null;
    const fac = p.faction === '無' ? '無人掌控' : F ? '<span class="flink" data-a="fsel" data-v="' + F.id + '">' + esc(p.faction) + '</span>' : esc(p.faction);
    let h = '<div class="wcard' + (left ? ' left' : '') + '" data-testid="wcard"><button class="btn wclose" data-a="wpt" data-v="">✕</button>';
    h += '<b data-testid="wcard-name">' + esc(p.name) + '</b><div class="wct">' + esc(p.type) + '・' + esc(p.block) + '</div>';
    h += '<div class="wcf">控制：' + fac + '</div>';
    if (p.hint) h += '<div class="wch">' + esc(p.hint) + '</div>';
    h += '<div class="wcs" data-testid="wcard-status">' + WO.regionLabel(p) + '：不能設為目的地</div>';
    const P = WO.PAGES[pid];
    if (P.lv < 2 && P.lv >= 1 && p.z2 && WO.PAGES[p.z2] && WO.pageOpen(p.z2)) h += '<button class="btn wgo" data-a="mapView" data-v="' + p.z2 + '">看地方圖・' + esc(WO.PAGES[p.z2].short) + '</button>';
    return h + '</div>';
  }

  // ======================= 勢力總覽 =======================
  const STANCE_CLS = { 正派: 'st0', 偏正: 'st1', 中立: 'st2', 偏邪: 'st3', 邪: 'st4' };
  const REL_NAME = { '+': '友好', '-': '敵對', '~': '暗中往來', '=': '合作／競爭', '>': '隸屬' };
  function factionTabs(S, nRep) {
    return '<div class="jtabs"><button class="' + (FTAB === 'rep' ? 'on' : '') + '" data-a="ftab" data-v="rep" data-testid="ftab-rep">往來 ' + nRep + '</button><button class="' + (FTAB === 'all' ? 'on' : '') + '" data-a="ftab" data-v="all" data-testid="ftab-all">勢力總覽 ' + WO.ORDER.length + '</button></div>';
  }
  function factionList(S, ctx) {
    const { G, D, ico } = ctx;
    let h = '<div class="jbody flist" data-testid="faction-list">';
    [['大', '大勢力'], ['中', '中勢力'], ['小', '小勢力']].forEach(([t, name]) => {
      const ids = WO.ORDER.filter((id) => WO.FACTIONS[id].tier === t);
      h += '<h3>' + name + '　<span class="sub">' + ids.length + '</span></h3>';
      ids.forEach((id) => {
        const F = WO.FACTIONS[id], open = FSEL === id;
        h += '<div class="frow' + (open ? ' open' : '') + '" data-a="fsel" data-v="' + id + '" data-testid="frow-' + id + '">';
        h += '<span class="fst ' + STANCE_CLS[F.stance] + '">' + F.stance + '</span><b>' + F.name + (F.alias ? '<em>（' + F.alias + '）</em>' : '') + '</b>' + (WO.TERRITORY[id] ? '<i class="fsw" style="border-color:' + WO.TERRITORY[id] + '" title="大陸圖上的地盤虛線"></i>' : '') + '<span class="fds">' + esc(F.desc) + '</span>';
        if (F.game && D.FACTIONS[id]) h += '<span class="frep">聲望 ' + Math.floor(G.repOf(id)) + '</span>';
        h += '</div>';
        if (open) h += factionDetail(F, ctx);
      });
    });
    return h + '</div>';
  }
  function factionDetail(F, ctx) {
    const { D } = ctx;
    let h = '<div class="fdet" data-testid="fdet-' + F.id + '">';
    const row = (k, v) => '<div><span class="k">' + k + '</span><span class="v">' + v + '</span></div>';
    h += row('立場', F.stance + '・' + F.scope + '・' + F.tier + '勢力');
    if (F.parent) h += row('上級', '<span class="flink" data-a="fsel" data-v="' + F.parent + '">' + WO.FACTIONS[F.parent].name + '</span>');
    const subs = WO.ORDER.filter((id) => WO.FACTIONS[id].parent === F.id);
    if (subs.length) h += row('附屬', subs.map((id) => '<span class="flink" data-a="fsel" data-v="' + id + '">' + WO.FACTIONS[id].name + '</span>').join('、'));
    h += row('地盤或據點', esc(F.seat));
    h += row('營生', esc(F.trade));
    const groups = {};
    (F.rel || []).forEach(([id, txt, t]) => { (groups[t] = groups[t] || []).push('<span class="flink" data-a="fsel" data-v="' + id + '">' + WO.FACTIONS[id].name + '</span>' + (txt && txt !== REL_NAME[t] && txt !== '屬於' ? '（' + esc(txt) + '）' : '')); });
    ['>', '+', '=', '~', '-'].forEach((t) => { if (groups[t]) h += row(REL_NAME[t], groups[t].join('、')); });
    h += row('玩家往來', esc(F.player));
    const pts = WO.PLIST.filter((p) => p.fid === F.id && WO.visiblePoint(p));
    if (pts.length) h += row('地圖上', pts.length + ' 處：' + pts.slice(0, 8).map((p) => esc(p.name)).join('、') + (pts.length > 8 ? '…' : ''));
    if (F.game && D.FACTIONS[F.id]) h += row('聲望', D.FACTIONS[F.id].how);
    return h + '</div>';
  }

  // ======================= 動作 =======================
  // 回傳 true＝已處理，ui.js 會整頁重繪
  function act(a, v, S, G) {
    if (a === 'wpt') { SEL = v && SEL !== v ? v : null; return true; }
    if (a === 'wlegend') {
      // 被地點擋住而自動收起的圖例：點一下只在這頁展開（不改記住的偏好）
      const l2 = !!(WO.PAGES[SELPAGE] && WO.PAGES[SELPAGE].lv >= 2), pref = l2 ? LEG2 : LEG;
      if (LEGF === SELPAGE) { LEGF = null; return true; }
      if (pref && document.querySelector('.wleg-c[data-a=wlegend]')) { LEGF = SELPAGE; return true; }
      if (l2) LEG2 = !LEG2; else LEG = !LEG;
      LEGF = null; try { localStorage.setItem(l2 ? 'shl-wm-legend2' : 'shl-wm-legend', (l2 ? LEG2 : LEG) ? '1' : '0'); } catch (e) { /* 存不了就只在這次有效 */ } return true; }
    if (a === 'ftab') { FTAB = v; return true; }
    if (a === 'fsel') {
      if (!v) return false;
      FTAB = 'all'; FSEL = FSEL === v && S.overlay === 'faction' ? null : v;
      // 整頁重繪會把清單捲回頂端：重繪後捲到展開的那一列
      setTimeout(() => { const L = document.querySelector('.flist'), r = FSEL && document.querySelector('[data-testid=frow-' + FSEL + ']'); if (L && r) L.scrollTop = Math.max(0, r.offsetTop - L.offsetTop - 30); }, 0);
      if (S.overlay !== 'faction') { G.setOverlay('faction'); return false; }
      return true;
    }
    return false;
  }

  window.SHL_WORLDUI = { TRAVEL, page, mapHtml, factionTabs, factionList, act, tab: () => FTAB, resetTab: () => { FTAB = 'rep'; FSEL = null; }, select: (id) => { SEL = id; } };
})();
