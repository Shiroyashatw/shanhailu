/* 《山海錄》世界地圖的介面與勢力總覽。須在 js/ui.js 之前載入（ui.js 只呼叫這裡）。
 * DEV-MAP2（製作人 1129：「拉遠收攏，拉近放大，點了可以過去」）：地圖改成一張連續縮放的大陸圖，不再分頁、沒有麵包屑與頁框。
 *   ・滾輪以游標為中心縮放、按住拖曳平移；畫面上有「＋」「－」「回到我這裡」「看全大陸」，鍵盤 ＋／－、方向鍵、Home。
 *   ・倍率是一條階梯（ZL，螢幕像素／原生像素 2–32），每一階對應一組清晰瓦片（js/scenes_world.js）；階與階之間用 CSS 補間、有過渡動畫。
 *   ・可前往的地點在目前倍率下會互相重疊就合併成「聚合標記」（區名＋數量），點了平順地拉近到散開為止。
 *   ・資訊分級跟著倍率：最遠只有大區名、可前往的區域與此地；中間出現城、鎮、關口；最近才出現村、地標、野外小點。名字有上限、不重疊。
 *   ・路只畫可前往地點之間實際能走的路（data.js 的 EDGES）：官道與野徑都是實線（官道粗而亮、野徑細而暗；風險高的路段偏紅）；選了目的地那條路依風險上色（低青綠、中金、高橙、極高紅）、其他退到背景；斷路畫斷開並標「斷」。
 *   ・勢力範圍是一個圖層開關，打開時淡淡的色塊＋勢力名（取代舊的地盤虛線）。
 *   ・別的系統可以加點：window.SHL_WMAP.addPointSource(fn)。
 * 畫面結構：ui.js 每次整頁重繪都會呼叫 mapHtml() 拿到地圖的 HTML，接著呼叫 mount() 把快取的瓦片接回去、綁滾輪與拖曳。
 * 縮放與拖曳的過程不重繪整頁，只更新幾個 transform 與標記位置；停下來才重排一次標記與名字（rebuild）。
 * 存檔不動：S.mapView 沿用；停下來時寫成 '@x,y,z'。舊值 'region'（＝預設視野）、'continent'（＝全大陸）、頁 id（＝該頁的中心與倍率）都讀得回來。 */
'use strict';

(function () {
  const WO = window.SHL_WORLD, WM = window.SHL_WORLDMAP;
  if (!WO || !WO.data) return;
  const MW = 796, MH = 560, HX = MW / 2, HY = MH / 2;
  const ZL0 = [2, 3, 4, 6, 8, 12, 16, 24, 32];        // 倍率階梯（＝各組瓦片的原生倍率 ×2）
  const ZLI = [0.6, 1, 1.5, 2, 3, 4, 6, 8, 12, 16, 24, 32];   // DEV-ART2-g：水墨大陸放大了 3.35 倍，往下多三階才看得到整塊大陸（0.6＝看全大陸）
  const ZMAX = 32, ZDEF = 16;                          // 打開地圖的預設倍率最多到 16（約等於舊的灰窯原全圖）
  const GEO_NEAR = 34;   // DEV-ART2-f：水墨輿圖打開時框進來的去處：離此地 34 格（約兩小時路）以內
  const TILE = WM ? WM.TILE : 168, TIERS = WM ? WM.TIERS : [1];
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // 顯示寬度估算（全形 px、半形 0.56px）
  function tw(s, px) { px = px || 11; let w = 0; for (const ch of String(s)) w += ch.charCodeAt(0) > 255 ? px : px * 0.56; return Math.ceil(w); }
  function hit(a, b) { return a[0] < b[0] + b[2] && a[0] + a[2] > b[0] && a[1] < b[1] + b[3] && a[1] + a[3] > b[1]; }
  function inMap(r, pad) { pad = pad || 2; return r[0] >= pad && r[1] >= pad && r[0] + r[2] <= MW - pad && r[1] + r[3] <= MH - pad; }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const R1 = (v) => Math.round(v * 10) / 10;
  // DEV-MAP-INK：水墨試作（js/ui_world_ink.js）。沒開時 inkOn() 一律 false，下面每個掛點都走原本的路
  const INK = () => window.SHL_WMAP_INK, inkOn = () => !!(INK() && INK().on());
  // DEV-ART2-c：輿圖立牌（js/ui_world_stand.js）。舞台 ready 才畫；DOM 的點變成透明的可點區，名牌與標記照舊
  const MS = () => window.SHL_MAP_STAND, standOn = () => !!(MS() && inkOn() && window.SHL_STAGE.ready());
  const minorAt = (id, z) => standOn() && !MS().shows(id, z) && !MS().isPatch(id, z);   // 遠看沒有立牌的點：DOM 畫一個小墨點、名牌只在此地與目的地（DEV-ART2-f：大片的地方本身就是可點的範圍）
  // DEV-ART2-f：水墨輿圖整張拉開（js/ink_geo.js）。geoOn() 時畫面座標＝水墨座標：P2 原座標 → 畫面，R2 畫面 → 原座標（約略）；像素輿圖照舊（兩者都不換）
  const IG = () => window.SHL_INKGEO, geoOn = () => !!(IG() && inkOn());
  const P2 = (x, y) => (geoOn() ? IG().xy(x, y) : [x, y]), R2 = (x, y) => (geoOn() ? IG().inv(x, y) : [x, y]);
  const openAt = (x, y) => { const q = R2(x, y); return WO.isOpen(q[0], q[1]); };
  // DEV-ART2-g：水墨大陸自己的座標空間（IW×IH 格）與倍率階梯；像素輿圖照舊（398×280、2–32）
  const ZLs = () => (geoOn() ? ZLI : ZL0), zmin = () => ZLs()[0];
  const WW = () => (geoOn() ? IG().IW : WO.W), WH = () => (geoOn() ? IG().IH : WO.H);

  // ======================= 視野狀態 =======================
  const V = { cx: 199, cy: 140, z: 2 };     // 中心（原生座標）與倍率
  let FTAB = 'rep', FSEL = null;                // 勢力總覽分頁、展開的勢力
  let ANIM = null, onMap = false, lastMV = null, EL = null, LAST = null, SEL = null, FL = false, LEGO = false, DRAG = null, justDragged = false, OVL = null, wheelAcc = 0;
  try { LEGO = localStorage.getItem('shl-wm2-legend') === '1'; FL = localStorage.getItem('shl-wm2-faction') === '1'; } catch (e) { /* 私密視窗：用預設 */ }
  function clampV(v) {
    v.z = clamp(v.z, zmin(), ZMAX);
    const hw = HX / v.z, hh = HY / v.z, W = WW(), H = WH();
    v.cx = hw * 2 >= W ? W / 2 : clamp(v.cx, hw, W - hw);
    v.cy = hh * 2 >= H ? H / 2 : clamp(v.cy, hh, H - hh);
    return v;
  }
  const sx = (x) => (x - V.cx) * V.z + HX, sy = (y) => (y - V.cy) * V.z + HY;
  function ladderIdx(z) { let k = 0, b = 1e9; ZLs().forEach((q, i) => { const d = Math.abs(Math.log(q / z)); if (d < b) { b = d; k = i; } }); return k; }
  function snapZ(z) { return ZLs()[ladderIdx(z)]; }
  function tierFor(z) { let s = TIERS[0]; TIERS.forEach((t) => { if (2 * t <= z + 1e-6) s = t; }); return s; }

  // ======================= 外部加點：window.SHL_WMAP.addPointSource(fn) =======================
  // fn() 回傳 [{ id, x, y, name, kind, icon, state, travel, tip, area }]：x、y 是原生座標（398×280）；travel＝可設為目的地時的節點 id，否則 null。
  //   area（選填，原生單位的半徑）：另在路的底下畫一圈模糊的範圍（FIX-DYN：傳聞中的大概位置）。
  // 這些點照同一套分級、聚合、點擊規則顯示（travel 有值＝跟可前往的地點一起聚合；沒有＝只能看的點，彼此聚合成「N 處」）。
  const SRC = [];
  const ISO_ONLY = () => !!(window.SHL_ISO && window.SHL_ISO.only());   // DEV-ART4：只留做好斜視角場景的地點時，動態點、只能看的點也先不放
  function srcPoints() {
    const out = []; if (ISO_ONLY()) return out;
    SRC.forEach((fn) => {
      let a = null; try { a = fn(); } catch (e) { if (window.console) console.warn('地圖點來源出錯', e); }
      (Array.isArray(a) ? a : []).forEach((q) => { if (q && q.id != null && isFinite(q.x) && isFinite(q.y)) out.push(q); });
    });
    const SL = window.SHL_DYN && window.SHL_DYN.SLOTS;
    return geoOn() ? out.map((q) => { const L = q.slot && SL && SL[q.slot], c = q.near && L ? IG().beside(q.near, q.x, q.y, L.h) : IG().xy(q.x, q.y); return Object.assign({}, q, { x: c[0], y: c[1], rx: q.x, ry: q.y, area: q.area ? (q.near ? IG().nearR(q.near) : q.area * IG().stretch(q.x, q.y)) : q.area }); }) : out;   // DEV-ART2-f
  }

  // ======================= 路（EDGES 的實際路徑） =======================
  // 野徑（trails_v1）與官道（roads_v1）：可前往地點之間的邊，沿現有道路資料走
  const TRAIL = {};
  WO.data.trails.forEach((t) => { const p = []; for (let i = 0; i < t.p.length; i += 2) p.push([t.p[i], t.p[i + 1]]); TRAIL[t.edge] = p; TRAIL[t.edge.split('-').reverse().join('-')] = p.slice().reverse(); });
  const ROADS = WO.data.roads.filter((r) => r.k === '官道' || r.k === '驛路').map((r) => { const p = []; for (let i = 0; i < r.p.length; i += 2) p.push([r.p[i] + 0.5, r.p[i + 1] + 0.5]); return { a: r.a, b: r.b, p, k: r.k }; });
  const ROADS0 = ROADS.filter((r) => r.k === '官道');
  function roadPath(a, b) { return roadPath1(a, b, ROADS0) || roadPath1(a, b, ROADS); } // DEV-REGION2（F4）：官道鏈找不到才走驛路
  function roadPath1(a, b, ROADS) {       // 官道（驛路）鏈上 a→b（清單編號）
    const prev = { [a]: null }, q = [a];
    while (q.length) { const x = q.shift(); if (x === b) break; ROADS.forEach((r) => { const y = r.a === x ? r.b : r.b === x ? r.a : null; if (y && !(y in prev)) { prev[y] = [x, r]; q.push(y); } }); }
    if (!(b in prev)) return null;
    let pts = [], x = b;
    while (prev[x]) { const [px, r] = prev[x]; const seg = r.a === px ? r.p : r.p.slice().reverse(); pts = seg.concat(pts); x = px; }
    return pts;
  }
  // 折線平滑（Chaikin 兩次），去掉資料裡的階梯
  function smooth(p) {
    for (let k = 0; k < 2; k++) { const o = [p[0]]; for (let i = 0; i < p.length - 1; i++) { const a = p[i], b = p[i + 1]; o.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } o.push(p[p.length - 1]); p = o; }
    return p;
  }
  const EP = {};
  function edgePath(D, e, raw) {
    const geo = !raw && geoOn(), ek = e.a + '-' + e.b, k = (geo ? 'i:' : '') + ek; if (EP[k]) return EP[k];   // DEV-ART2-f：水墨與像素各記一份
    const A = D.NODES[e.a], B = D.NODES[e.b], xy0 = (id) => { const n = D.NODES[id]; return n.at || [n.x, n.y]; };
    if (e.oa) {   // DEV-NODE：拆開的邊沿用原本那條路的折線，從最接近新地點的折點切開
      const P0 = edgePath(D, { a: e.oa, b: e.ob, road: e.road }, true), P = geo ? edgePath(D, { a: e.oa, b: e.ob, road: e.road }) : P0;
      const at = (id, end) => (id === e.oa ? 0 : id === e.ob ? P0.length - 1 : P0.reduce((bi, q, i) => (Math.hypot(q[0] - xy0(id)[0], q[1] - xy0(id)[1]) < Math.hypot(P0[bi][0] - xy0(id)[0], P0[bi][1] - xy0(id)[1]) ? i : bi), end)); // DEV-ART2-a：從顯示位置切開
      const i0 = at(e.a, 0), i1 = at(e.b, P0.length - 1);
      let q = (i0 <= i1 ? P.slice(i0, i1 + 1) : P.slice(i1, i0 + 1).reverse()).map((v) => v.slice());
      // DEV-ART2-a：端點畫在顯示位置；DEV-ART2-f：水墨時不上輿圖的中途小地點就落在那條路上（不另外拉一截）
      const end = (id, v) => (geo && areaOf(id) !== id ? v : nodeXY(D, id));
      if (q.length < 2) q = [nodeXY(D, e.a), nodeXY(D, e.b)]; else { q[0] = end(e.a, q[0]); q[q.length - 1] = end(e.b, q[q.length - 1]); }
      return (EP[k] = q);
    }
    let p = e.road ? roadPath(A.pt, B.pt) : TRAIL[ek];
    if (p && p.length > 1) {
      p = p.slice(); p[0] = xy0(e.a); p[p.length - 1] = xy0(e.b);
      if (geo) {   // DEV-ART2-f：整條路照兩端點的新位置做一次相似變換（轉、縮放、平移），路的彎折照舊
        const a0 = p[0], b0 = p[p.length - 1], a1 = IG().pos(e.a), b1 = IG().pos(e.b), dx = b0[0] - a0[0], dy = b0[1] - a0[1], L2 = dx * dx + dy * dy || 1;
        const ux = b1[0] - a1[0], uy = b1[1] - a1[1], cr = (ux * dx + uy * dy) / L2, ci = (uy * dx - ux * dy) / L2;
        p = p.map((q) => { const x = q[0] - a0[0], y = q[1] - a0[1]; return [a1[0] + x * cr - y * ci, a1[1] + x * ci + y * cr]; });
      }
    } else p = [nodeXY(D, e.a), nodeXY(D, e.b)];
    return (EP[k] = smooth(p));
  }
  function plen(p) { let L = 0; for (let i = 1; i < p.length; i++) L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return L; }
  // 沿折線走到 t（0–1）處：回傳 [x, y, 方向角]
  function along(p, t) {
    const L = plen(p) * t; let acc = 0;
    for (let i = 1; i < p.length; i++) { const d = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); if (acc + d >= L && d > 0) { const u = (L - acc) / d; return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * u, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * u, Math.atan2(p[i][1] - p[i - 1][1], p[i][0] - p[i - 1][0])]; } acc += d; }
    const n = p.length; return [p[n - 1][0], p[n - 1][1], Math.atan2(p[n - 1][1] - p[n - 2][1], p[n - 1][0] - p[n - 2][0])];
  }
  function cut(p, t0, t1) {               // 取折線 t0–t1 那一段
    const L = plen(p), out = []; let acc = 0;
    const a = along(p, t0); out.push([a[0], a[1]]);
    for (let i = 1; i < p.length; i++) { acc += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); if (acc > L * t0 && acc < L * t1) out.push(p[i]); }
    const b = along(p, t1); out.push([b[0], b[1]]);
    return out;
  }
  const pts2 = (p) => p.map((q) => R1(q[0]) + ',' + R1(q[1])).join(' ');

  // ======================= 資料整理 =======================
  // DEV-ART2-a 點位整合（SPEC-ART2 3.1）：輿圖只畫區、關卡、暗路點；小地點與鎮內別名進去才分（地方場景的小地點列）。
  // 位置用顯示位置（node.at 可另外指定，只改畫在哪、不改路網與時數）；動態地點改成區旁的小旗（見 layout）
  const ST = () => window.SHL_SITES;
  const areaOf = (id) => (ST() && id && window.SHL_DATA.NODES[id] ? ST().areaOf(id) : id);
  const nodeXY = (D, id) => { if (geoOn()) return IG().pos(id); const n = D.NODES[id]; return n.at || [n.x, n.y]; };
  const SMALL_Z = 8;   // 關卡、暗路點、第二區的村（kind: 'site' 的區）拉到中倍率才出現；遠看只有原本的地點（此地、目的地一直看得到）
  function travelItems(S, ctx, all) {
    const { G, D } = ctx, out = [];
    Object.keys(D.NODES).forEach((id) => {
      if (!G.known(id) || areaOf(id) !== id) return;
      if (!all && D.NODES[id].kind === 'site' && V.z < SMALL_Z && id !== areaOf(S.loc) && id !== areaOf(S.dest)) return;
      const n = D.NODES[id], p = WO.POINTS[n.pt], q = nodeXY(D, id);
      out.push({ key: 'n:' + id, id, x: q[0], y: q[1], n, name: n.name, block: p ? p.block : '', region: regionAt(n.x, n.y) });
    });
    return out;
  }
  // 聚合標記用哪個地點的名字：城鎮 > 關口 > 驛站 > 據點 > 其他
  const NRANK = { 大城: 0, 城: 1, 鎮: 2, 關口: 3, 驛站: 4, 據點: 5, 地城: 6, 裂口: 6 };
  function nodeRank(o) { const p = WO.POINTS[o.n.pt], t = o.src ? o.src.kind : p ? p.type : ''; return NRANK[t] === undefined ? 9 : NRANK[t]; }
  // 某一點落在哪個大區、灰窯原的哪個分區（格圖）
  function gridAt(name, names, x, y) { const g = WO.grid(name), xi = Math.floor(x), yi = Math.floor(y); if (!g || xi < 0 || yi < 0 || xi >= WO.W || yi >= WO.H) return ''; const k = g[yi * WO.W + xi]; return k ? names[k - 1] || '' : ''; }
  const regionAt = (x, y) => gridAt('regions', WO.data.regionNames, x, y);
  // 只能看的點的分級：0＝中倍率就出現（大城、城、總壇），1＝再近一點（鎮、關口、渡口、裂口、驛站），2＝最近才出現
  const PT_TIER = { 大城: 0, 城: 0, 總壇: 0, 鎮: 1, 關口: 1, 渡口: 1, 裂口: 1, 驛站: 1 };
  const TIER_Z = [4, 8, 16];
  const NAME_CAP = { 2: 0, 3: 0, 4: 8, 6: 10, 8: 12, 12: 12, 16: 14, 24: 16, 32: 18 };
  const SEALC = {}; WO.data.markers.forEach((m) => { if (m.kind === 'seal') SEALC[m.id] = m.color; });
  const VIEWPTS = WO.PLIST.filter((p) => WO.visiblePoint(p) && !WO.GAME_NODE_OF[p.id] && PT_TIER[p.type] === 0).map((p) => ({ p, tier: 0 })); // DEV-ART2-a（3.4）：只能看的點只留城、總壇這一級
  const KIND = WM ? WM.KIND : {};
  function sprite(type) { const k = KIND[type]; return k && k[0] !== 'seal' ? k[0] : null; }
  // 大陸上的七大區名牌（最遠倍率）：[名, 狀態, x, y]（原生座標＝名牌中心）
  const CHIP = [['中山', '只能遠望', 196, 104], ['南山', '尚未開放', 150, 214], ['北山', '尚未開放', 212, 26], ['西山', '東麓灰窯原可去', 74, 150], ['東山', '尚未開放', 318, 170], ['海外', '尚未開放', 40, 232], ['大荒', '禁地', 362, 268]];
  // DEV-REGION2（F2）：開放的大區照 D.REGIONS 的 mtn／chip 改寫名牌（西山：灰窯原、鎮西可去）
  const RGS = window.SHL_DATA && window.SHL_DATA.REGIONS ? Object.values(window.SHL_DATA.REGIONS).filter((r) => r.open && r.mtn) : [];
  CHIP.forEach((c) => { const L = RGS.filter((r) => r.mtn === c[0]); if (L.length > 1) c[1] = L.map((r) => r.chip).join('、') + '可去'; c[4] = L.length > 0; });
  const ZONE_SHORT = (nm) => nm.replace(/^灰窯原・/, '');
  function blockShort(b) { return b ? ZONE_SHORT(b) : ''; }
  // 可前往大區（灰窯原）的外框 [x0, y0, x1, y1]（原生座標；第一次用到才算）
  let OBOX = null;
  function openBox() {
    if (OBOX) return geoOn() ? P2(OBOX[0], OBOX[1]).concat(P2(OBOX[2], OBOX[3])) : OBOX;
    const g = WO.grid('regions'); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    if (g) for (let y = 0; y < WO.H; y++) for (let x = 0; x < WO.W; x++) if ((WO.openRegions ? WO.openRegions() : [WO.OPEN_REGION]).includes(g[y * WO.W + x])) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x + 1); y1 = Math.max(y1, y + 1); }
    OBOX = x0 < x1 ? [x0, y0, x1, y1] : [160, 146, 160, 146];
    return geoOn() ? P2(OBOX[0], OBOX[1]).concat(P2(OBOX[2], OBOX[3])) : OBOX;
  }

  // ======================= 預設視野 =======================
  // 對準此地；倍率取「已知的可前往地點全都放得進畫面、彼此不重疊」的最大一階（最多 16）
  function defaultView(S, ctx) {
    const rg = ctx.D.regionOf ? ctx.D.regionOf : () => 'hy';
    const pts = travelItems(S, ctx).filter((o) => o.n.kind !== 'site' && rg(o.id) === rg(S.loc)), N0 = ctx.D.NODES[areaOf(S.loc)];   // DEV-NODE：預設視野照原本的地點框；DEV-REGION2：只框此地所在的大區
    if (!pts.length) return clampV({ cx: N0 ? N0.x : 160, cy: N0 ? N0.y : 146, z: ZDEF });
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    if (geoOn() && N0) {   // DEV-ART2-f：拉開之後整區放不進一個畫面：只框此地與約兩小時內的去處（倍率至少 8）
      const h = nodeXY(ctx.D, areaOf(S.loc)), all = travelItems(S, ctx, true).filter((o) => rg(o.id) === rg(S.loc) && o.id !== areaOf(S.loc)).sort((a, b) => Math.hypot(a.x - h[0], a.y - h[1]) - Math.hypot(b.x - h[0], b.y - h[1]));
      const near = all.filter((o, i) => i < 3 || Math.hypot(o.x - h[0], o.y - h[1]) <= GEO_NEAR).concat([{ x: h[0], y: h[1] }]);   // 至少框進最近的三個去處
      near.forEach((q) => { x0 = Math.min(x0, q.x); y0 = Math.min(y0, q.y); x1 = Math.max(x1, q.x); y1 = Math.max(y1, q.y); });
      let z = 8; for (const q of ZLs()) if (q <= ZDEF && q >= 8 && (x1 - x0) * q + 26 * 2 + 80 <= MW && (y1 - y0) * q + 70 + 74 + 40 <= MH) z = q;
      return clampV({ cx: clamp(h[0], x1 - (HX - 60) / z, x0 + (HX - 60) / z), cy: clamp(h[1] + 20 / z, y1 - (HY - 90) / z, y0 + (HY - 90) / z), z });
    }
    pts.map((o) => o.n).concat(N0 ? [N0] : []).forEach((q) => { x0 = Math.min(x0, q.x); y0 = Math.min(y0, q.y); x1 = Math.max(x1, q.x); y1 = Math.max(y1, q.y); }); // DEV-ART2-a：框視野照節點座標（顯示位置挪過的點不改預設視野）
    const ML = 26, MT = 70, MB = 74;
    let z = zmin();
    for (const q of ZLs()) if (q <= ZDEF && (x1 - x0) * q + ML * 2 <= MW && (y1 - y0) * q + MT + MB <= MH) z = q;
    const lo = x1 - (HX - ML) / z, hi = x0 + (HX - ML) / z, tlo = y1 - (MH - MB - HY) / z, thi = y0 + (HY - MT) / z;
    const cx = lo <= hi ? clamp(N0 ? N0.x : (x0 + x1) / 2, lo, hi) : (x0 + x1) / 2, cy = tlo <= thi ? clamp(N0 ? N0.y : (y0 + y1) / 2, tlo, thi) : (y0 + y1) / 2;
    return clampV({ cx, cy, z });
  }
  function viewFromMV(S, ctx) {
    // DEV-ART2-f：水墨輿圖存的視野多一個「,i」（水墨座標）；舊的（原生座標）讀進來換到水墨座標；像素輿圖讀到水墨的就用預設視野
    // DEV-ART2-g：水墨大陸放大後存成「,g」；DEV-ART2-f 的「,i」讀進來平移到新座標（GEO.OLD）；「看全大陸」換成新座標的全大陸
    const mi = typeof S.mapView === 'string' && /^@[-\d.]+,[-\d.]+,[\d.]+,[ig]$/.test(S.mapView) ? S.mapView.slice(1).split(',') : null;
    if (mi && geoOn()) { const q = mi[3] === 'i' ? IG().fromOld(+mi[0], +mi[1]) : [+mi[0], +mi[1]]; return clampV({ cx: q[0], cy: q[1], z: snapZ(+mi[2]) }); }
    if (geoOn() && (S.mapView === 'continent' || S.mapView === 'Z0')) return clampV({ cx: WW() / 2, cy: WH() / 2, z: zmin() });
    const lv = WO.legacyView(S.mapView);
    if (lv && geoOn()) { const q = P2(lv.cx, lv.cy); lv.cx = q[0]; lv.cy = q[1]; }
    if (!lv) return defaultView(S, ctx);
    lv.z = snapZ(lv.z);
    return clampV(lv);
  }
  // 舊介面的頁 id（給還在看 data-page 的程式與測試；一張圖之後只是「這個視野大約是哪一頁」）
  function pageLike() {
    if (V.z <= 3) return 'Z0';
    if (V.z >= 12 && V.z <= 16 && openAt(V.cx, V.cy)) return 'HY';
    return '';
  }

  // ======================= 版面：一次算好所有標記、名字的位置 =======================
  function boxFor(z) { return z >= 12 ? 36 : z >= 6 ? 30 : 26; }
  function icoFor(z) { return z >= 12 ? 28 : z >= 6 ? 22 : 18; }
  // 把一組點依目前倍率聚合：螢幕距離小於門檻的連成一群（單一連結，保證群與群不會疊在一起）
  function groups(items, z, dmin) {
    const n = items.length, par = items.map((_, i) => i), f = (i) => (par[i] === i ? i : (par[i] = f(par[i])));
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (Math.hypot(items[i].x - items[j].x, items[i].y - items[j].y) * z < dmin) par[f(i)] = f(j);
    const G = {}; items.forEach((o, i) => { (G[f(i)] = G[f(i)] || []).push(o); });
    return Object.keys(G).map((k) => G[k]);
  }
  // 要拉近到多少，這一群才會全部散開
  function splitZ(members, dminOf) {
    for (const z of ZLs()) if (z > V.z && groups(members, z, dminOf(z)).every((g) => g.length === 1)) return z;
    return ZMAX;
  }
  // 互相推開重疊的標記（最多移 9px），不讓圖示疊在一起
  function relax(ms) {
    for (let it = 0; it < 8; it++) {
      let moved = false;
      for (let i = 0; i < ms.length; i++) for (let j = i + 1; j < ms.length; j++) {
        const a = ms[i], b = ms[j], ox = (a.w + b.w) / 2 + 2 - Math.abs(a.x - b.x), oy = (a.h + b.h) / 2 + 2 - Math.abs(a.y - b.y);
        if (ox <= 0 || oy <= 0) continue;
        const fa = a.one && !a.fix, fb = b.one && !b.fix, wa = fa ? (fb ? 0.5 : 1) : 0, wb = fb ? (fa ? 0.5 : 1) : 0;   // 聚合標記、大片的地方不動，只推單點
        if (!wa && !wb) continue;
        moved = true;
        if (ox < oy) { const d = (a.x <= b.x ? -1 : 1) * ox; a.x += d * wa; b.x -= d * wb; } else { const d = (a.y <= b.y ? -1 : 1) * oy; a.y += d * wa; b.y -= d * wb; }
      }
      ms.forEach((m) => { m.x = clamp(m.x, m.x0 - 9, m.x0 + 9); m.y = clamp(m.y, m.y0 - 9, m.y0 + 9); });
      if (!moved) break;
    }
  }
  function layout(S, ctx) {
    const { G, D, ico } = ctx, z = V.z, box = boxFor(z), ic = icoFor(z), dmin = geoOn() && z <= 3 ? (z < 1.5 ? 50 : 90) : box * 0.8;   // DEV-ART2-f：拉開後看全大陸時，可前往的地點仍收成「灰窯原 N」一顆
    const here = areaOf(S.loc), destA = areaOf(ctx.dest); // DEV-ART2-a：此地、目的地標在所屬的區
    const L = { z, marks: [], clus: [], tags: [], labels: [], pts: [], titles: [], chips: [], here: null, occ: [], card: null };
    const occ = L.occ;
    // 介面固定佔用的位置：右上工具列、左下圖例鈕、右下資訊卡
    occ.push([MW - 352, 0, 352, 40]);                       // 右上：回到我這裡、看全大陸、勢力範圍、＋、－
    const blk0 = typeof G.blockedEdge === 'function' ? G.blockedEdge() : null;
    const storm0 = typeof G.edgeOpen === 'function' && D.EDGES.some((e) => !G.edgeOpen(e) && !(blk0 && blk0.key === (e.orig || [e.a, e.b].sort().join('-'))));
    if (storm0) occ.push([0, 0, 300, 34]);   // 左上：颶風說明
    if (inkOn() && z >= 8 && openAt(V.cx, V.cy)) occ.push([0, 0, 52, 190]);   // DEV-ART2-c：左上角題款
    if (!LEGO) occ.push([0, MH - 32, 70, 32]);   // 左下：圖例鈕（打開的圖例等標記排好再挑角落，見下）
    occ.push([70, MH - 32, 172, 32]);   // UI-D：左下圖例鈕右邊的腳程列（css/uid.css .pacerow）
    // ---- 可前往的點：聚合 ----
    const items = travelItems(S, ctx);
    const mk = (g) => {
      const x = g.reduce((a, o) => a + sx(o.x), 0) / g.length, y = g.reduce((a, o) => a + sy(o.y), 0) / g.length;
      if (g.length === 1) {
        const o = g[0], sb = standOn() && !o.src && MS().box(o.id, z), pa = standOn() && !o.src && MS().isPatch(o.id, z) && IG().patch(o.id);
        if (pa) { const b = pa.box, cx = sx((b[0] + b[2]) / 2), cy = sy((b[1] + b[3]) / 2); return { one: o, patch: pa, fix: 1, x: cx, y: cy, x0: cx, y0: cy, w: Math.round((b[2] - b[0]) * z), h: Math.round((b[3] - b[1]) * z) }; }   // DEV-ART2-f：大片的地方整片可點（不推開）
        return { one: o, x: sx(o.x), y: sy(o.y), x0: sx(o.x), y0: sy(o.y), w: sb ? sb[0] : box, h: sb ? sb[1] : box };   // DEV-ART2-e：可點範圍比水墨小景略大（隨倍率）
      }
      const blocks = Array.from(new Set(g.map((o) => o.block))), regs = Array.from(new Set(g.map((o) => o.region)));
      // 群名：幾乎全部都在這一群＝灰窯原；同一分區＝分區名；否則用群裡最重要的地點（城鎮優先）＋「一帶」
      const top = g.slice().sort((p, q) => nodeRank(p) - nodeRank(q) || p.x - q.x)[0];
      // FIX-MAP：「灰窯鎮一帶」不直覺 → 「灰窯鎮附近」（數字在前面的圓點裡）
      const whole = g.length >= items.length * 0.8 && (regs.length === 1 ? regs[0] : geoOn() && RGS.length > 1 ? RGS.map((r) => r.chip).join('、') : null);   // DEV-ART2-g：看全大陸時兩個開放的大區收成一顆
      const nm = whole ? regs[0] : blocks.length === 1 && blocks[0] ? blockShort(blocks[0]) : top.name + '附近';
      const txt = nm + ' ' + g.length, w = tw(nm, 13) + 38;
      // 整個可前往的大區收成一顆時（全大陸視野）：放在亮區旁邊、箭頭指回去，不蓋住亮區
      if (whole) {
        const ob = openBox(), r = sx(ob[2]) + 14, l = sx(ob[0]) - 14;
        const side = r + w <= MW - 4 ? 'r' : 'l', bx = side === 'r' ? r + w / 2 : l - w / 2;
        return { grp: g, name: nm, txt, x: bx, y, x0: bx, y0: y, w, h: 28, side };
      }
      return { grp: g, name: nm, txt, x, y, x0: x, y0: y, w, h: 28 };
    };
    // 聚合標記有字：整個留在框內，也不壓在工具列與圖例鈕上（推到旁邊）
    const CH = occ.slice();
    const pin = (m) => {
      if (m.one || m.x < -m.w / 2 || m.y < -m.h / 2 || m.x > MW + m.w / 2 || m.y > MH + m.h / 2) return m;   // 露出一部分的聚合標記：整個拉進框內
      let bx = clamp(m.x - m.w / 2, 4, MW - m.w - 4), by = clamp(m.y - m.h / 2, 4, MH - m.h - 4);
      CH.forEach((c) => {
        if (!hit([bx, by, m.w, m.h], c)) return;
        const dl = bx + m.w - c[0], dr = c[0] + c[2] - bx, du = by + m.h - c[1], dd = c[1] + c[3] - by, mn = Math.min(dl, dr, du, dd);
        if (mn === dd) by = c[1] + c[3] + 2; else if (mn === du) by = c[1] - m.h - 2; else if (mn === dl) bx = c[0] - m.w - 2; else bx = c[0] + c[2] + 2;
      });
      m.x = bx + m.w / 2; m.y = by + m.h / 2; m.x0 = m.x; m.y0 = m.y;
      return m;
    };
    let ms = groups(items, z, dmin).map(mk).map(pin);
    // 聚合標記比單點寬：跟別的標記疊到就再併成一群（直到沒有重疊）
    for (let guard = 0; guard < 30; guard++) {
      let pair = null;
      for (let i = 0; i < ms.length && !pair; i++) for (let j = i + 1; j < ms.length && !pair; j++) {
        const a = ms[i], b = ms[j]; if (a.one && b.one) continue;
        if (Math.abs(a.x - b.x) < (a.w + b.w) / 2 + 6 && Math.abs(a.y - b.y) < (a.h + b.h) / 2 + 6) pair = [i, j];
      }
      if (!pair) break;
      const g = (ms[pair[0]].one ? [ms[pair[0]].one] : ms[pair[0]].grp).concat(ms[pair[1]].one ? [ms[pair[1]].one] : ms[pair[1]].grp);
      ms = ms.filter((_, k) => k !== pair[0] && k !== pair[1]); ms.push(pin(mk(g)));
    }
    relax(ms);
    ms.forEach((m) => {
      if (m.x < -m.w || m.y < -m.h || m.x > MW + m.w || m.y > MH + m.h) return;
      m.bx = Math.round(m.x - m.w / 2); m.by = Math.round(m.y - m.h / 2);
      if (m.one) L.marks.push(m); else L.clus.push(m);
      if (inMap([m.bx, m.by, m.w, m.h], -4)) { const q = [m.bx, m.by, m.w, m.h]; q.m = m; occ.push(q); }
    });
    L.allMarks = L.marks.concat(L.clus);
    // 打開的圖例：挑左下、右下、左上裡蓋到最少可前往地點的角落（有資訊卡時先試左上）
    if (LEGO) {
      const t0 = storm0 ? 36 : 0, LC = { bl: [0, MH - 172, 236, 172], br: [MW - 236, MH - 172, 236, 172], tl: [0, t0, 236, 172] };
      const cost = (k) => L.allMarks.filter((m) => hit(LC[k], [m.bx - 2, m.by - 2, m.w + 4, m.h + 4])).length;
      L.leg = (SEL ? ['tl', 'bl', 'br'] : ['bl', 'br', 'tl']).reduce((a, k) => (cost(k) < cost(a) ? k : a));
      L.legTop = t0 + 8;
      occ.push(LC[L.leg]);
    }
    const markRects = L.allMarks.map((m) => { const q = [m.bx - 2, m.by - 2, m.w + 4, m.h + 4]; q.m = m; return q; });
    // ign：寫在大片地方裡面的名字，不算撞到那一片自己（DEV-ART2-f）
    const free = (r, soft, ign) => inMap(r) && occ.every((q) => (ign && q.m === ign) || !hit(r, q)) && (soft || markRects.every((q) => (ign && q.m === ign) || !hit(r, q)));
    const place = (w, h, cands, ign) => { for (const c of cands.concat(cands.map((q) => [clamp(q[0], 4, MW - w - 4), clamp(q[1], 4, MH - h - 4)]).filter((q, i) => Math.abs(q[0] - cands[i][0]) + Math.abs(q[1] - cands[i][1]) <= 40))) { const r = [Math.round(c[0]), Math.round(c[1]), w, h]; if (free(r, false, ign)) { occ.push(r); return r; } } return null; };
    // ---- 目的地的路程提示（route-tip）：放在目的地旁邊、不蓋任何標記 ----
    const dest = ctx.dest, p = ctx.p;
    if (p && dest && p.edges && p.edges.length) {
      // 路線本身也當成障礙（提示框不要蓋在亮起來的路上）；真的放不下才不管它
      const routeR = [];
      p.edges.forEach((e) => { const path = edgePath(ctx.D, e); for (let t = 0; t <= 1.0001; t += 0.05) { const a = along(path, Math.min(1, t)); routeR.push([sx(a[0]) - 5, sy(a[1]) - 5, 10, 10]); } });
      const free0 = free; const freeR = (r) => free0(r) && routeR.every((q) => !hit(r, q));
      const dm = L.allMarks.find((m) => (m.one ? m.one.id === destA : m.grp.some((o) => o.id === destA)));
      const FV = window.SHL_FAVOR, fl = FV && ctx.D.FAVOR.PLACES[dest] && FV.tier(dest) !== 'plain' ? ctx.tx(ctx.D.FAVOR_STR.card, { call: FV.callOf(dest) }) : ''; // DEV-FAVOR 2.4：目的地的好感（生面不顯示）
      const w = 196, h = fl ? 62 : 44, cx = dm ? dm.x : HX, top = dm ? dm.by : 60, bot = dm ? dm.by + dm.h : 60;
      const cand = [];
      for (const d of [8, 30, 60, 90, 130]) cand.push([cx - w / 2, top - h - d], [cx - w / 2, bot + d], [dm ? dm.bx - w - d : 0, dm ? dm.y - h / 2 : 0], [dm ? dm.bx + dm.w + d : 0, dm ? dm.y - h / 2 : 0]);
      let r = null;
      for (const fr of [freeR, free0]) {
        for (const c of cand) { const q = [clamp(Math.round(c[0]), 6, MW - w - 6), clamp(Math.round(c[1]), 44, MH - h - 6), w, h]; if (fr(q)) { r = q; break; } }
        if (!r) { let bd = 1e9; for (let yy = 44; yy <= MH - h - 6; yy += 10) for (let xx = 6; xx <= MW - w - 6; xx += 12) { const q = [xx, yy, w, h]; const d2 = Math.hypot(xx + w / 2 - cx, yy + h / 2 - (dm ? dm.y : 60)); if (d2 < bd && fr(q)) { bd = d2; r = q; } } }
        if (r) break;
      }
      if (!r) r = [6, 44, w, h];
      occ.push(r); L.tip = { r, txt: ctx.tx(ctx.TX.map.bubble1, p) + '<br>' + ctx.tx(ctx.TX.map.bubble2, p) + (fl ? '<br><span data-testid="route-favor">' + fl + '</span>' : '') };
    }
    // ---- 此地／目的地／獸潮／傳聞的小牌 ----
    const td = ctx.td;
    L.allMarks.forEach((m) => {
      const ids = m.one ? [m.one] : m.grp;
      const has = (fn) => ids.some((o) => !o.src && fn(o.id));
      const tag = has((id) => id === here) ? ['此地', ''] : has((id) => id === destA) ? ['目的地', ' destl'] : has((id) => td && td.town === id) ? ['獸潮', ' tidel'] : has((id) => S.rumors.some((r) => areaOf(r.node) === id)) ? ['傳聞', ' ruml'] : null;
      if (!tag) return;
      const w = tag[0].length > 2 ? 52 : 42;
      const r = place(w, 18, [[m.x - w / 2, m.by - 21], [m.bx + m.w + 3, m.y - 9], [m.bx - w - 3, m.y - 9], [m.x - w / 2, m.by + m.h + 3]]);
      if (r) L.tags.push({ r, txt: tag[0], cls: tag[1] + (m.grp && tag[0] === '此地' ? ' chere' : ''), m });
    });
    // ---- 可前往地點的名字（每個都盡量放；放不下就只有滑過才看得到） ----
    // ---- DEV-ART2-a（3.4）：已知的動態地點不再是獨立的點，改成近點那一區旁的小旗（數量＋圖示）；點了＝目的地設成近點（到了照舊有「前往〔點名〕」） ----
    L.flags = [];
    const fl = {}; srcPoints().forEach((q) => { if (q.travel && D.NODES[q.travel] && G.known(q.travel)) (fl[areaOf(q.travel)] = fl[areaOf(q.travel)] || []).push(q); });
    Object.keys(fl).forEach((a) => {
      const m = L.allMarks.find((k) => (k.one ? k.one.id === a : k.grp.some((o) => o.id === a))); if (!m) return;
      const g = fl[a], w = 22 + tw(String(g.length), 11);
      const r = place(w, 18, [[m.bx + m.w - 4, m.by - 14], [m.bx - w + 4, m.by - 14], [m.bx + m.w + 2, m.y + 2], [m.bx - w - 2, m.y + 2]]) || [Math.round(m.bx + m.w - 4), Math.round(m.by - 14), w, 18];
      L.flags.push({ r, a, g, m });
    });
    // ---- DEV-WILD-a 5.2：野外地點旁的「當季」小記號（去過、發現過的時令特產現在有）；滑過或點一下看是哪幾樣；DEV-WILD-b：「主打」記號並排 ----
    L.wild = [];
    (window.SHL_WILD ? window.SHL_WILD.mapMarks() : []).forEach((q) => {
      const a = areaOf(q.id), m = L.allMarks.find((k) => (k.one ? k.one.id === a : k.grp.some((o) => o.id === a))); if (!m) return;
      const w = 32, r = place(w, 16, [[m.bx - w + 4, m.by - 12], [m.bx - w - 2, m.y - 8], [m.bx + m.w + 2, m.y - 8], [m.x - w / 2, m.by + m.h + 2], [m.bx + m.w - 4, m.by + m.h - 4]]);
      if (r) L.wild.push({ r, q, m });
    });
    // ---- DEV-ART2-f：拉開之後，已知的動態地點另外畫在它自己的位置（所屬路段或區的旁邊）：水墨小記號、名字、剩幾天；點了跟小旗一樣 ----
    L.dyn = [];
    if (geoOn() && z >= 8) {
      const DY = window.SHL_DYN, today = typeof G.dayOf === 'function' ? G.dayOf(S.t) : 0;
      srcPoints().filter((q) => q.travel && D.NODES[q.travel] && G.known(q.travel)).forEach((q) => {
        const X = sx(q.x), Y = sy(q.y); if (X < -40 || Y < -40 || X > MW + 40 || Y > MH + 40) return;
        const s0 = DY && DY.find ? DY.find(q.id) : null, left = s0 && s0.until !== undefined ? s0.until - today + 1 : null;
        const sub = left !== null && left >= 1 && q.state !== 'gone' ? '剩 ' + left + ' 天' : '', w = Math.max(tw(q.name, 12), tw(sub, 10)) + 8, h = sub ? 30 : 16;
        const ic = place(26, 26, [[X - 13, Y - 13], [X - 13, Y - 40], [X - 13, Y + 14], [X - 44, Y - 13], [X + 18, Y - 13]]); if (!ic) return;
        const lb = place(w, h, [[ic[0] + 13 - w / 2, ic[1] + 28], [ic[0] + 30, ic[1] + 13 - h / 2], [ic[0] - w - 4, ic[1] + 13 - h / 2], [ic[0] + 13 - w / 2, ic[1] - h - 2]]);
        L.dyn.push({ q, ic, lb, sub, sym: DYN_SYM[q.kind] || 'mist' });
      });
    }
    // 名牌：人在小地點寫「區・小地點」；目的地是小地點時名牌下多一行「→小地點」
    L.marks.slice().sort((a, b) => (a.one.id === here ? -1 : 0) - (b.one.id === here ? -1 : 0)).forEach((m) => {
      const id = m.one.id, nm = id === here && S.loc !== here ? ST().fullName(S.loc) : m.one.name, sub = id === destA && ctx.dest !== destA ? '→' + D.NODES[ctx.dest].name : '';
      if (minorAt(id, z) && id !== here && id !== destA && !(geoOn() && IG().patch(id))) return;   // DEV-ART2-c：遠看只留城鎮級的名字，讓山川形勢看得到；DEV-ART2-g：片狀地點遠看也寫片名（定案十四 15）
      const fs = standOn() ? (z >= 24 ? 15 : z >= 12 ? 13 : 12) + (geoOn() ? IG().TIERS[IG().tier(id)].fs : 0) : 0;   // DEV-ART2-e：名字直接寫在紙上、在小景正下方，字級隨倍率；DEV-ART2-f：再照規模加減
      const w = Math.max(tw(nm, fs || 12), tw(sub, 11)) + (fs ? 6 : 12), h = sub ? 32 : fs ? fs + 6 : 18;
      const below = m.patch ? [m.x - w / 2, m.by + m.h * 0.72 - h / 2] : [m.x - w / 2, m.by + m.h + (fs ? 6 : 2)], sides = [[m.bx + m.w + 3, m.y - h / 2], [m.bx - w - 3, m.y - h / 2], [m.x - w / 2, m.by - h - 2], [m.bx + m.w + 2, m.by + m.h - 6], [m.bx - w - 2, m.by + m.h - 6]];
      const r = place(w, h, m.patch ? [below, [below[0], below[1] - 14], [below[0], below[1] + 10], [below[0] - w * 0.3, below[1]], [below[0] + w * 0.3, below[1]]] : fs ? [below, [below[0] - w * 0.3, below[1]], [below[0] + w * 0.3, below[1]], [below[0], below[1] + 8], [below[0] - w * 0.45, below[1] + 4], [below[0] + w * 0.45, below[1] + 4], [below[0] - w * 0.6, below[1] + 4], [below[0] + w * 0.6, below[1] + 4], [below[0], below[1] + 16]].concat(sides) : [below].concat(sides), m.patch ? m : null);
      if (r) L.labels.push({ r, txt: nm, sub, m, fs, cls: (id === here ? ' curl' : '') + (sub ? ' two' : '') + (m.patch ? ' inpatch' : '') + (geoOn() ? ' t' + IG().tier(id) : '') });
    });
    const vis = (x, y, pad) => { const a = sx(x), b = sy(y); return a > -pad && b > -pad && a < MW + pad && b < MH + pad; };
    // ---- DEV-ART2-g：路上的地景（有名字、只能看、不能點）：淡墨小字，排在地點名之後（不壓到地點名） ----
    L.lms = [];
    if (geoOn() && window.SHL_INKLAND) {
      const lmCap = z >= 8 ? 9 : 6;
      window.SHL_INKLAND.landmarks().filter((o) => o.name && z >= o.minZ && vis(o.x, o.y, 20)).forEach((o) => {   // DEV-ART2-h：沒有名字的地景只畫、不寫字
        if (L.lms.length >= lmCap) return;
        const fs = o.k === 'rivername' || o.k === 'rangename' ? 12 : 11, w = tw(o.name, fs) + 6, h = fs + 4, X = sx(o.x), Y = sy(o.y), S = Math.max(10, Math.min(34, 1.6 * z));
        const cand = o.k === 'rivername' || o.k === 'rangename' ? [[X - w / 2, Y - h / 2], [X - w / 2, Y - h - 6], [X - w / 2, Y + 6]] : [[X - w / 2, Y + 3], [X + S * 0.5 + 3, Y - S * 0.45 - h / 2], [X - S * 0.5 - w - 3, Y - S * 0.45 - h / 2], [X - w / 2, Y - S - h - 2]];
        const r = place(w, h, cand); if (r) L.lms.push({ r, o, fs });
      });
    }
    // ---- 最遠倍率：七大區名牌（尚未開放的寫明） ----
    if (z <= 3) CHIP.forEach(([nm, st, x0, y0]) => {
      const [x, y] = P2(x0, y0).map(R1), w = 76, h = 34, r0 = [Math.round(sx(x) - w / 2), Math.round(sy(y) - h / 2), w, h];   // DEV-ART2-g：大陸等比例放大，名牌就在那個大區上
      if (!inMap(r0)) return;
      const r = place(w, h, [[r0[0], r0[1]], [r0[0], r0[1] - 24], [r0[0], r0[1] + 24], [r0[0] - 40, r0[1]], [r0[0] + 40, r0[1]]].concat(geoOn() ? [[r0[0] - 90, r0[1]], [r0[0] + 90, r0[1]]] : []));
      if (r) L.chips.push({ r, nm, st, x, y, open: RGS.length ? !!CHIP.find((c) => c[0] === nm)[4] : nm === '西山' });
    });
    // ---- 只能看的點（分級出現；小而淡；名字滑過才出，城以上有常駐的名字） ----
    const cap = NAME_CAP[snapZ(z)] || 0; let named = 0;
    if (z >= TIER_Z[0] && !ISO_ONLY()) {
      const list = VIEWPTS.map((o) => { const q = P2(o.p.x, o.p.y); return Object.assign({ ax: q[0], ay: q[1] }, o); }).filter((o) => z >= TIER_Z[o.tier] && vis(o.ax, o.ay, 0)); // DEV-ART2-a：層級規則不分水墨與否（取代 DEV-MAP-INK 的 tierZ）；DEV-ART2-f：ax、ay＝畫面座標
      list.forEach((o) => {
        const pt = o.p, sp = sprite(pt.type), seal = pt.type === '總壇', ax = o.ax, ay = o.ay;
        let w, h; if (seal) { w = 12; h = 12; } else if (sp) { const s2 = WM.spriteSize(sp); w = s2[0] * 2; h = s2[1] * 2; } else { w = 8; h = 8; }
        const x = Math.round(sx(ax) - w / 2), y = Math.round(sy(ay) - h / 2), r = [x - 1, y - 1, w + 2, h + 2];
        if (!inMap(r, 0) || !free(r, false)) { if (SEL !== pt.id) return; }
        occ.push(r);
        let lb = null;
        if (o.tier === 0 && !seal && named < cap) { const lw = tw(pt.name, 11) + 8; lb = place(lw, 15, [[x + w + 3, y + h / 2 - 7], [x - lw - 3, y + h / 2 - 7], [x + w / 2 - lw / 2, y + h + 2], [x + w / 2 - lw / 2, y - 17]]); if (lb) named++; }
        L.pts.push({ pt, sp, seal, x, y, w, h, lb, ax, ay });
      });
    }
    // ---- 外部來源的「只能看」的點：彼此聚合成「N 處」 ----
    const sv = srcPoints().filter((q) => !q.travel && z >= TIER_Z[PT_TIER[q.kind] === undefined ? 2 : PT_TIER[q.kind]] - (q.state === 'event' || q.state === 'evt' ? 8 : 0));
    groups(sv, z, 20).forEach((g) => {
      const x = g.reduce((a, o) => a + sx(o.x), 0) / g.length, y = g.reduce((a, o) => a + sy(o.y), 0) / g.length;
      if (x < 0 || y < 0 || x > MW || y > MH) return;
      if (g.length === 1) { const q = g[0], w = 20, r = [Math.round(x - w / 2), Math.round(y - w / 2), w, w]; occ.push(r); L.pts.push({ src: q, x: r[0], y: r[1], w, h: w }); return; }
      const txt = g.length + ' 處', w = tw(txt, 11) + 14, r = [Math.round(x - w / 2), Math.round(y - 9), w, 18];
      if (!free(r, true)) return; occ.push(r); L.clus.push({ grp: g, srcOnly: true, txt, x, y, bx: r[0], by: r[1], w, h: 18 });
    });
    // ---- 勢力範圍圖層的勢力名（開著才放；避開別的字） ----
    L.facs = [];
    if (FL) {
      const C0 = WO.centroids();
      (C0 ? C0.factions : []).forEach((o) => {
        const fid = WO.BY_NAME[o.name]; if (!fid) return;
        const q = P2(o.x, o.y), X = sx(q[0]), Y = sy(q[1]), w = tw(o.name, 13) + 16;
        const r = place(w, 20, [[X - w / 2, Y - 10], [X - w / 2, Y - 34], [X - w / 2, Y + 14], [X - w - 16, Y - 10], [X + 16, Y - 10]]);
        if (r) L.facs.push({ r, fid, name: o.name, x: q[0], y: q[1] });
      });
    }
    // ---- 大區名與灰窯原分區名（淡、大一號；放得下才放） ----
    const C = WO.centroids();
    if (C) {
      const tl = [];
      const skipT = { 大荒: 1, 海外: 1, 海內: 1 };   // 這三區散在海上，重心落在陸地中間，不標
      if (z >= 4 && z <= 8) C.regions.forEach((o) => { if (!skipT[o.name]) tl.push(o); });
      if (geoOn() && z <= 3) C.regions.forEach((o) => { if (!skipT[o.name] && !CHIP.some((c) => c[0] === o.name)) tl.push(Object.assign({ far: 1 }, o)); });   // DEV-ART2-g：看全大陸時七大區名牌以外的大區（崑崙丘、瘴澤與鎮西城、灰窯原）也寫名字
      if (z >= 12) { C.zones.forEach((o) => tl.push({ name: ZONE_SHORT(o.name), x: o.x, y: o.y, zone: true })); C.regions.forEach((o) => { if (o.name !== '灰窯原' && !skipT[o.name]) tl.push(o); }); }
      tl.forEach((t0) => {
        const q = P2(t0.x, t0.y), t = Object.assign({}, t0, { x: q[0], y: q[1] });
        if (!vis(t.x, t.y, -40)) return;
        const fs = t.zone ? 17 : 19, w = tw(t.name, fs) + t.name.length * 4 + 8, h = 24, X = sx(t.x), Y = sy(t.y);
        const r = place(w, h, [[X - w / 2, Y - 12], [X - w / 2, Y - 46], [X - w / 2, Y + 22], [X - w - 24, Y - 12], [X + 24, Y - 12]]);
        if (r) L.titles.push({ r, txt: t.name, zone: !!t.zone, x: t.x, y: t.y, open: !t.far || WO.isOpen(t0.x, t0.y) });
      });
    }
    return L;
  }

  // ======================= HTML =======================
  // 每個跟著地圖走的元素都帶 data-wx／data-wy（原生座標）與 data-ox／data-oy（元素左上角相對那一點的偏移）。
  // 縮放、拖曳的過程只依這些重算 left／top（applyFrame），停下來再整個重排。
  function anch(x, y, l, t) { const ox = R1(l - sx(x)), oy = R1(t - sy(y)); return ' data-wx="' + R1(x) + '" data-wy="' + R1(y) + '" data-ox="' + ox + '" data-oy="' + oy + '" style="left:' + Math.round(l) + 'px;top:' + Math.round(t) + 'px'; }
  function overlayHtml(S, ctx, L) {
    const { G, D, ico } = ctx, dest = ctx.dest, td = ctx.td;
    let h = '';
    // 只能看的點
    L.pts.forEach((o) => {
      if (o.src) {
        const q = o.src;
        h += '<div class="wpt src ' + esc(q.state || '') + (SEL === 's:' + q.id ? ' sel' : '') + '" data-a="wpt" data-v="s:' + esc(q.id) + '" data-testid="spt-' + esc(q.id) + '"' + anch(q.x, q.y, o.x, o.y) + ';width:' + o.w + 'px;height:' + o.h + 'px">' + (q.icon ? ico(q.icon, '', 16) : '<i class="wsd"></i>') + '<span class="wtip' + (o.x > MW - 160 ? ' l' : '') + '">' + esc(q.name || '') + '</span></div>';
        return;
      }
      const pt = o.pt, cls = 'wpt t' + (PT_TIER[pt.type] === undefined ? 2 : PT_TIER[pt.type]) + (SEL === pt.id ? ' sel' : '') + (WO.isOpen(pt.x, pt.y) ? ' inopen' : '');
      const inner = o.seal ? '<i class="wseal2" style="background:' + (SEALC[pt.id] || '#c9a24a') + '"></i>' : o.sp && inkOn() ? inkPt(pt.type, o.w, o.h) : o.sp ? '<img src="' + WM.spriteUrl(o.sp) + '" width="' + o.w + '" height="' + o.h + '" alt="">' : '<i class="wsd"></i>';   // DEV-ART2-g：水墨時只能看的點是水墨小記號（定案十四 4）
      h += '<div class="' + cls + '" data-a="wpt" data-v="' + pt.id + '" data-testid="wpt-' + pt.id + '" title="' + esc(pt.name) + '"' + anch(o.ax, o.ay, o.x - 2, o.y - 2) + ';width:' + (o.w + 4) + 'px;height:' + (o.h + 4) + 'px">' + inner + (o.lb ? '' : '<span class="wtip' + (o.x > MW - 160 ? ' l' : '') + '">' + esc(pt.name) + '</span>') + '</div>';
      if (o.lb) h += '<div class="wlbl nb" data-a="wpt" data-v="' + pt.id + '"' + anch(o.ax, o.ay, o.lb[0], o.lb[1]) + ';width:' + o.lb[2] + 'px">' + esc(pt.name) + '</div>';
    });
    // 大區名、分區名
    L.titles.forEach((t) => { h += '<div class="wtitle' + (t.zone ? ' zone' : '') + (t.open ? '' : ' off') + '"' + anch(t.x, t.y, t.r[0], t.r[1]) + ';width:' + t.r[2] + 'px">' + esc(t.txt) + '</div>'; });
    // DEV-ART2-g：路上的地景名（不能點）
    (L.lms || []).forEach((q) => { h += '<div class="wlm k-' + q.o.k + '" data-testid="lm-' + esc(q.o.id) + '"' + anch(q.o.x, q.o.y, q.r[0], q.r[1]) + ';width:' + q.r[2] + 'px;font-size:' + q.fs + 'px">' + esc(q.o.name) + '</div>'; });
    // 七大區名牌（最遠倍率）
    if (L.chips.length || V.z <= 3) {
      h += '<div class="wm-cont" data-testid="continent">';
      L.chips.forEach((c) => { h += '<div class="cchip' + (c.open ? ' on' : ' off') + '" data-a="wfly" data-v="' + c.x + ',' + c.y + ',6" title="拉近看' + c.nm + '"' + anch(c.x, c.y, c.r[0], c.r[1]) + '"><b>' + c.nm + '</b><span>' + c.st + '</span></div>'; });
      h += '</div>';
    }
    // 聚合標記
    L.clus.forEach((m, i) => {
      if (m.srcOnly) { h += '<div class="wclu dim" data-a="wclu" data-v="' + cluTarget(m.grp, 20) + '" data-testid="wclu-src-' + i + '"' + anch(m.grp[0].x, m.grp[0].y, m.bx, m.by) + ';width:' + m.w + 'px">' + esc(m.txt) + '</div>'; return; }
      const cur = m.grp.some((o) => o.id === areaOf(S.loc)), ds = m.grp.some((o) => o.id === areaOf(dest));
      const ax = m.grp.reduce((a, o) => a + o.x, 0) / m.grp.length, ay = m.grp.reduce((a, o) => a + o.y, 0) / m.grp.length;
      h += '<div class="wclu' + (cur ? ' cur' : '') + (ds ? ' dest' : '') + (m.side ? ' side-' + m.side : '') + '" data-a="wclu" data-v="' + cluTarget(m.grp, null) + '" data-testid="wclu-' + i + '" title="' + esc(m.grp.map((o) => o.name).join('、')) + '（點一下拉近）"' + anch(ax, ay, m.bx, m.by) + ';width:' + m.w + 'px"><i class="wclu-n">' + m.grp.length + '</i><span>' + esc(m.name) + '</span></div>';
    });
    // 可前往的地點
    L.marks.forEach((m) => {
      const o = m.one, id = o.id, n = o.n, src = !!o.src;
      const rum = S.rumors.some((r) => areaOf(r.node) === id), tide = td && td.town === id;
      const cl = (!src && id === areaOf(S.loc) ? ' cur' : '') + (!src && id === areaOf(dest) ? ' dest' : '') + (rum ? ' rum' : '') + (tide ? ' tide' : '') + (n.hidden ? ' secret' : '') + (m.w < 36 ? ' sm' : '') + (src ? ' src' : '') + (!src && minorAt(id, V.z) ? ' minor' : '') + (m.patch ? ' patch' : '');
      h += '<div class="mnode' + cl + '" data-a="dest" data-v="' + (o.alias || id) + '" data-testid="' + (src ? 'snode-' + esc(o.src.id) : 'node-' + id) + '" title="' + esc(o.name) + (!src && window.SHL_FAVOR && D.FAVOR.PLACES[id] ? '・' + window.SHL_FAVOR.callOf(id) : '') + (src && o.src.tip ? '：' + esc(o.src.tip) : '') + '"' + anch(o.x, o.y, m.bx, m.by) + ';width:' + m.w + 'px;height:' + m.h + 'px' + (m.patch ? patchCss(m.patch) : '') + '">' + (src && o.src.icon ? ico(o.src.icon, '', icoFor(V.z)) : ico(n.ic, n.g, icoFor(V.z))) + '</div>';
    });
    L.tags.forEach((t) => { const m = t.m, ax = m.one ? m.one.x : m.grp[0].x, ay = m.one ? m.one.y : m.grp[0].y; h += '<div class="here' + t.cls + '"' + anch(ax, ay, t.r[0], t.r[1]) + '">' + t.txt + '</div>'; });
    L.labels.forEach((l) => { const o = l.m.one; h += '<div class="mlabel' + l.cls + '" data-a="dest" data-v="' + (o.alias || o.id) + '" data-testid="mlabel-' + o.id + '"' + anch(o.x, o.y, l.r[0], l.r[1]) + ';width:' + l.r[2] + 'px' + (l.fs ? ';font-size:' + l.fs + 'px' + (l.sub ? '' : ';height:' + l.r[3] + 'px') : '') + '">' + (l.sub ? '<span>' + esc(l.txt) + '</span><em data-testid="mlabel-sub">' + esc(l.sub) + '</em>' : esc(l.txt)) + '</div>'; });
    h += dynHtml(L);
    (L.wild || []).forEach((w) => { const o = w.m.one || w.m.grp[0], t = w.q.tid || 'wseason'; h += '<div class="wwild ' + t + '" tabindex="0" data-testid="' + t + '-' + esc(w.q.id) + '" title="' + esc(w.q.tip) + '"' + anch(o.x, o.y, w.r[0], w.r[1]) + ';width:' + w.r[2] + 'px">' + esc(w.q.label || '當季') + '<span class="wwtip' + (w.r[0] > MW - 160 ? ' l' : '') + '" data-testid="' + t + '-tip-' + esc(w.q.id) + '">' + esc(w.q.tip) + '</span></div>'; }); // DEV-WILD-a；DEV-WILD-b：「主打」記號同一套畫法
    (L.flags || []).forEach((f) => { const o = f.m.one || f.m.grp[0]; h += '<div class="wflag" data-a="dest" data-v="' + esc(f.g[0].travel) + '" data-testid="dflag-' + f.a + '" data-ids="' + esc(f.g.map((q) => q.id).join(',')) + '" title="' + esc(f.g.map((q) => q.tip || q.name).join('、')) + '"' + anch(o.x, o.y, f.r[0], f.r[1]) + ';width:' + f.r[2] + 'px">' + ico(f.g[0].icon, '旗', 14) + f.g.length + '</div>'; });
    return h;
  }
  // DEV-ART2-g：只能看的點的水墨小記號（城：一段城牆與城門；其他：一座小屋頂）
  function inkPt(type, w, h) {
    const city = type === '大城' || type === '城';
    const g = city ? '<path d="M2 21 L2 11 L5 11 L5 9 L8 9 L8 11 L12 11 L12 9 L15 9 L15 11 L19 11 L19 9 L22 9 L22 11 L25 11 L25 21 Z" fill="rgba(238,232,218,.85)" stroke="#2b2620" stroke-width="1.2"/><path d="M11 21 L11 16 Q13.5 13 16 16 L16 21 Z" fill="#2b2620"/><path d="M9 9 L13.5 4 L18 9" fill="none" stroke="#2b2620" stroke-width="1.6"/>'
      : '<path d="M5 21 L5 14 L22 14 L22 21 Z" fill="rgba(238,232,218,.85)" stroke="#2b2620" stroke-width="1"/><path d="M2 15 Q13.5 4 25 15" fill="none" stroke="#2b2620" stroke-width="2"/>';
    return '<svg class="winkpt" viewBox="0 0 27 23" width="' + w + '" height="' + h + '">' + g + '</svg>';
  }
  // DEV-ART2-f：大片的地方的可點範圍＝它的多邊形（clip-path，滑過的墨暈跟著範圍）；此地、目的地的朱砂圈畫在範圍的邊上（--rg）
  function patchCss(P) {
    const b = P.box, W = b[2] - b[0] || 1, H = b[3] - b[1] || 1, q = P.poly.map((p) => [R1((p[0] - b[0]) / W * 100), R1((p[1] - b[1]) / H * 100)]);
    const ring = (dash) => 'url(&quot;data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 100 100%27 preserveAspectRatio=%27none%27%3E%3Cpath d=%27M' + q.map((p) => p.join(' ')).join(' L') + ' Z%27 fill=%27none%27 stroke=%27%23b23422%27 stroke-opacity=%27.85%27 stroke-width=%273%27' + (dash ? ' stroke-dasharray=%277 5%27' : '') + ' vector-effect=%27non-scaling-stroke%27/%3E%3C/svg%3E&quot;)';
    return ';clip-path:polygon(' + q.map((p) => p[0] + '% ' + p[1] + '%').join(',') + ');--rg:' + ring(false) + ';--rgd:' + ring(true);
  }
  // DEV-ART2-f：動態地點的水墨小記號（程式畫的 SVG）：煙（流寇營、要犯藏處、災後廢墟）、旗與圍著的人影（市集、野壇）、暗處一對眼（獸巢、怪化者巢、獸潮源頭）、異色的霧（遺跡、裂隙、臨時採集點）
  const DYN_SYM = { camp: 'smoke', hideout: 'smoke', ruin: 'smoke', fair: 'crowd', altar: 'crowd', den: 'eyes', lair: 'eyes', source: 'eyes', relic: 'mist', relicSj: 'mist', patch: 'mist' };
  const SYM_SVG = {
    smoke: '<path d="M7 21 L13 13 L19 21 Z" fill="rgba(150,92,52,.6)" stroke="#2b2620" stroke-width="1.1"/><path d="M13 13 C 10 9, 16 7, 13 3" fill="none" stroke="rgba(60,56,50,.55)" stroke-width="2.2" stroke-linecap="round"/><path d="M15 12 C 19 9, 15 6, 19 2" fill="none" stroke="rgba(60,56,50,.35)" stroke-width="1.6" stroke-linecap="round"/>',
    crowd: '<path d="M13 21 L13 4" stroke="#2b2620" stroke-width="1.3"/><path d="M13 4 L21 6 L13 9 Z" fill="#b23422"/><g fill="#2b2620"><circle cx="6" cy="15" r="1.6"/><path d="M4.6 21 L6 16.5 L7.4 21 Z"/><circle cx="20" cy="15.5" r="1.6"/><path d="M18.6 21 L20 17 L21.4 21 Z"/><circle cx="9.5" cy="17" r="1.4"/><circle cx="16.5" cy="17.2" r="1.4"/></g>',
    eyes: '<path d="M3 20 C 4 10, 22 10, 23 20 Z" fill="rgba(30,44,40,.75)"/><circle cx="10" cy="16" r="1.6" fill="#e8a23a"/><circle cx="16" cy="16" r="1.6" fill="#e8a23a"/>',
    mist: '<ellipse cx="13" cy="15" rx="10" ry="5" fill="rgba(110,86,140,.35)"/><path d="M4 15 C 9 11, 15 18, 22 13" fill="none" stroke="rgba(92,70,120,.7)" stroke-width="1.4" stroke-linecap="round"/><path d="M7 19 C 11 16, 16 21, 20 18" fill="none" stroke="rgba(92,70,120,.45)" stroke-width="1.2" stroke-linecap="round"/>',
  };
  function dynHtml(L) {
    return (L.dyn || []).map((o) => {
      const q = o.q, tip = esc(q.tip || q.name);
      return '<div class="wdyn ' + o.sym + '" data-a="dest" data-v="' + esc(q.travel) + '" data-testid="dmark-' + esc(q.id) + '" data-kind="' + esc(q.kind || '') + '" title="' + tip + '"' + anch(q.x, q.y, o.ic[0], o.ic[1]) + '"><svg viewBox="0 0 26 26" width="26" height="26">' + SYM_SVG[o.sym] + '</svg></div>'
        + (o.lb ? '<div class="wdynl" data-a="dest" data-v="' + esc(q.travel) + '"' + anch(q.x, q.y, o.lb[0], o.lb[1]) + ';width:' + o.lb[2] + 'px"><b>' + esc(q.name) + '</b>' + (o.sub ? '<em>' + o.sub + '</em>' : '') + '</div>' : '');
    }).join('');
  }
  // 聚合標記點下去要飛到哪：拉近到這一群散開、中心對準這一群
  function cluTarget(g, fixedD) {
    const dminOf = (z) => (fixedD || boxFor(z) * 0.8);
    const z = splitZ(g, dminOf);
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; g.forEach((o) => { x0 = Math.min(x0, o.x); y0 = Math.min(y0, o.y); x1 = Math.max(x1, o.x); y1 = Math.max(y1, o.y); });
    return R1((x0 + x1) / 2) + ',' + R1((y0 + y1) / 2) + ',' + z;
  }
  // ---- 路（SVG；座標＝原生，線寬不隨縮放變：vector-effect: non-scaling-stroke） ----
  function roadsSvg(S, ctx, L) {
    const { G, D } = ctx, p = ctx.p, routeEdges = p && p.edges ? p.edges : [];
    const ok = (e) => (typeof G.edgeOpen === 'function' ? G.edgeOpen(e) : true);
    const blk = typeof G.blockedEdge === 'function' ? G.blockedEdge() : null;
    let base = '', top = '', marks = '', storm = false;
    const line = (pts, cls) => '<polyline class="' + cls + '" points="' + pts2(pts) + '" vector-effect="non-scaling-stroke"/>';
    const on = routeEdges.length > 0;
    // 製作人 11-29：路一律實線；要走的路線依風險變色，危險的路偏紅。檔位用趕路列同一套（低／中／高／極高）
    const TIERS = (D.TIME && D.TIME.RISK_TIERS) || ['低', '中', '高', '極高'];
    const tierOfEdge = (e) => { try { return Math.max(0, TIERS.indexOf(G.riskTier(G.routeRisk([e], S.t)))); } catch (err) { return 0; } };
    const routeTier = on ? Math.max(0, TIERS.indexOf(p.riskName)) : 0;
    D.EDGES.forEach((e) => {
      if (!G.known(e.a) || !G.known(e.b)) return;
      if (!routeEdges.includes(e) && (e.stub && (areaOf(e.a) !== e.a || areaOf(e.b) !== e.b))) return;   // DEV-ART2-a：通往小地點的短路不畫（小地點不上輿圖）
      if (e.dark && !routeEdges.includes(e) && e.a !== S.loc && e.b !== S.loc) return;   // DEV-ART2-a（3.4）：暗路平常不畫，走在上面才畫（淡墨虛線）
      const path = edgePath(D, e), kind = e.road ? 'rd' : 'tr', inRoute = routeEdges.includes(e);
      if (!ok(e)) {                           // 斷路：中間斷開一截
        const a = cut(path, 0, 0.4), b = cut(path, 0.6, 1);
        base += line(a, 'wr-cas ' + kind + ' brk') + line(b, 'wr-cas ' + kind + ' brk') + line(a, 'wr ' + kind + ' brk') + line(b, 'wr ' + kind + ' brk');
        const m = along(path, 0.5), key = e.orig || [e.a, e.b].sort().join('-'); // 拆開的邊照原本那一條認（DEV-BLACK：岔口路障把岔口—赤石廢礦拆成兩段）
        if (!(blk && blk.key === key)) { storm = true; return; }
        if (marks.includes('road-broken-' + key + '"')) return; // 拆成幾段也只標一個「斷」   // 颶風來襲時所有野徑都斷：線畫斷開，不逐條標字（左上一行說明）
        if (sx(m[0]) < 12 || sy(m[1]) < 12 || sx(m[0]) > MW - 12 || sy(m[1]) > MH - 12) return;
        marks += '<div class="wbrk" data-testid="road-broken-' + key + '" title="' + (blk && blk.key === key ? '颶風過後斷路，暫時不能走' : '颶風來襲，野徑不能走') + '" data-wx="' + R1(m[0]) + '" data-wy="' + R1(m[1]) + '" data-ox="-10" data-oy="-10" style="left:' + Math.round(sx(m[0]) - 10) + 'px;top:' + Math.round(sy(m[1]) - 10) + 'px">斷</div>';
        return;
      }
      if (inRoute) return;
      if (geoOn()) { if (e.road && !e.dark) base += line(path, 'wr rd faint'); return; }   // DEV-ART2-f：平常不畫路網，只留官道一道淡墨（地理）；要走的那一條、滑過的那一條才畫
      if (!e.road && inkOn() && V.z < INK().TRAIL_Z) return;   // DEV-MAP-INK：遠看只畫官道
      base += line(path, 'wr-cas ' + kind + (e.dark ? ' dk' : '')) + line(path, 'wr ' + kind + ' r' + tierOfEdge(e) + (e.dark ? ' dk' : ''));
    });
    // 選了目的地：路線亮起（金色），每一段中間一個方向箭頭
    if (on) {
      let from = S.loc;
      routeEdges.forEach((e, k) => {
        const to = routeEdges.stops && routeEdges.stops[k] ? routeEdges.stops[k] : (e.a === from ? e.b : e.a);
        let path = edgePath(D, e); if (e.a !== from) path = path.slice().reverse();
        const kind = e.road ? 'rd' : 'tr';
        top += line(path, 'wr-glow t' + routeTier) + line(path, 'wr-cas on ' + kind) + line(path, 'wr on ' + kind + ' t' + routeTier + (e.dark ? ' dk' : ''));
        [0.5].forEach((t) => { const a = along(path, t); marks += '<i class="warr" data-wx="' + R1(a[0]) + '" data-wy="' + R1(a[1]) + '" data-ox="-11" data-oy="-11" style="left:' + Math.round(sx(a[0]) - 11) + 'px;top:' + Math.round(sy(a[1]) - 11) + 'px;transform:rotate(' + Math.round(a[2] * 180 / Math.PI) + 'deg)"></i>'; });
        from = to;
      });
    }
    // 外部來源的模糊範圍（area）：畫在路底下、隨縮放一起放大；四層半透明同心圓疊成中間濃、邊緣淡，外圈一道淡虛線
    const ring = (q, k, edge) => '<circle cx="' + R1(q.x) + '" cy="' + R1(q.y) + '" r="' + R1(q.area * k) + '" fill="#f0b850" fill-opacity=".14"' + (edge ? ' stroke="#ffd27a" stroke-opacity=".85" stroke-width="1.5" stroke-dasharray="4 3" vector-effect="non-scaling-stroke"' : '') + '/>';
    const areas = srcPoints().filter((q) => q.area > 0).map((q) => '<g class="warea" data-testid="warea-' + esc(q.id) + '" data-x="' + R1(q.x) + '" data-y="' + R1(q.y) + '" data-r="' + R1(q.area) + '"><title>' + esc(q.tip || q.name || '') + '</title>' + [1, 0.8, 0.6, 0.4].map((k) => ring(q, k, k === 1)).join('') + '</g>').join('');
    // DEV-ART2-c：路畫在舞台畫布上面；立牌腳下那一塊把路遮掉（路走到房子腳下就停），不然墨線會從房子中間穿過去
    let mask = '', mk = '';
    if (L && standOn() && MS()) {
      L.marks.forEach((m) => { if (m.one.src || !MS().shows(m.one.id, V.z)) return; const a = MS().size(m.one.id, V.z), w = a[0] * 0.66 / V.z, h = a[1] * 0.62 / V.z, cx = m.one.x + (m.x - sx(m.one.x)) / V.z, by = m.one.y + (m.y - sy(m.one.y) + m.h / 2) / V.z; mk += '<rect x="' + R1(cx - w / 2) + '" y="' + R1(by - h) + '" width="' + R1(w) + '" height="' + R1(h) + '" rx="' + R1(w * 0.2) + '" fill="#000"/>'; });
      if (mk) { mask = '<mask id="wm-stmask" maskUnits="userSpaceOnUse" x="-20" y="-20" width="440" height="320"><rect x="-20" y="-20" width="440" height="320" fill="#fff"/>' + mk + '</mask>'; }
    }
    const svg = '<svg class="wsvg' + (on ? ' route-on' : '') + (V.z <= 3 ? ' far' : '') + '" width="' + MW + '" height="' + MH + '"><g class="wsvg-g" transform="' + gT() + '">' + mask + areas + (mask ? '<g mask="url(#wm-stmask)">' + base + top + '</g>' : base + top) + '</g></svg>';
    if (storm) marks += '<div class="wnote" data-testid="map-storm">颶風來襲：野徑都斷了，只剩官道能走</div>';
    return { svg, marks };
  }
  // DEV-ART2-f：路退到背景。滑過一個去處（還不是目的地）才畫出從此地到那裡會走的那一條：墨線＋時數（＋過路費）；滑開就收
  function hoverRoute(id) {
    clearHover();
    if (!EL || !LAST || !geoOn() || ANIM || DRAG) return;
    const S = LAST.S, G = LAST.ctx.G, D = LAST.ctx.D;
    if (!id || !D.NODES[id] || areaOf(id) === areaOf(S.loc) || areaOf(id) === areaOf(LAST.ctx.dest) || S.scene !== 'map') return;
    let p = null; try { p = G.travelPreview(id); } catch (e) { return; }
    if (!p || !p.edges || !p.edges.length) return;
    let from = S.loc, all = [], lines = '';
    p.edges.forEach((e, k) => {
      const to = p.edges.stops && p.edges.stops[k] ? p.edges.stops[k] : (e.a === from ? e.b : e.a);
      let path = edgePath(D, e); if (e.a !== from) path = path.slice().reverse();
      const kind = e.road ? 'rd' : 'tr', pts = pts2(path);
      lines += '<polyline class="wr-cas on hov ' + kind + '" points="' + pts + '" vector-effect="non-scaling-stroke"/><polyline class="wr on hov ' + kind + (e.dark ? ' dk' : '') + '" points="' + pts + '" vector-effect="non-scaling-stroke"/>';
      all = all.concat(all.length ? path.slice(1) : path); from = to;
    });
    const g = EL.querySelector('.wsvg-g g[mask]') || EL.querySelector('.wsvg-g'), ov = EL.querySelector('.wm-ov'); if (!g || !ov) return;
    g.insertAdjacentHTML('beforeend', '<g class="whov" data-testid="hover-route" data-to="' + esc(id) + '">' + lines + '</g>');
    const a = along(all, 0.5), txt = p.hours + ' 小時' + (p.toll ? '・過路費 ' + p.toll : ''), w = tw(txt, 12) + 14;
    ov.insertAdjacentHTML('beforeend', '<div class="whovt" data-testid="hover-route-tip"' + anch(a[0], a[1], sx(a[0]) - w / 2, sy(a[1]) - 26) + ';width:' + w + 'px">' + esc(txt) + '</div>');
    OVL = null;
  }
  function clearHover() { if (!EL) return; EL.querySelectorAll('.whov, .whovt').forEach((e) => e.remove()); OVL = null; }
  document.addEventListener('pointerover', (ev) => {
    if (!EL || !geoOn()) return;
    const n = ev.target.closest && ev.target.closest('.wmap.st .mnode:not(.src), .wmap.st .mlabel');
    const id = n ? n.getAttribute('data-v') : null, cur = EL.querySelector('.whov');
    if ((cur ? cur.getAttribute('data-to') : null) !== id) { if (id) hoverRoute(id); else clearHover(); }
  });
  const gT = () => 'matrix(' + V.z + ' 0 0 ' + V.z + ' ' + R1(HX - V.cx * V.z) + ' ' + R1(HY - V.cy * V.z) + ')';
  // ---- 右上工具列、圖例、資訊卡 ----
  function uiHtml(S, ctx, L) {
    let h = '<div class="wm-ctl" data-testid="map-tools">';
    if (INK()) { const st = INK().status(); h += '<button class="btn wbtn wink' + (st === 'ready' ? ' on' : '') + (st === 'failed' ? ' fail' : '') + '" data-a="wink" data-testid="btn-art" title="' + (st === 'failed' ? '無法使用：' + esc(INK().why()) + '（已退回像素地圖）' : st === 'loading' ? '水墨載入中…' : st === 'ready' ? '水墨輿圖（點了改用像素地圖）' : '像素地圖（點了改用水墨輿圖）') + '">水墨</button>'; }   // DEV-ART2-b：水墨輿圖開關（同選單）
    h += '<button class="btn wbtn gold" data-a="whome" data-testid="btn-region" title="回到我這裡（Home）">回到我這裡</button>';
    h += '<button class="btn wbtn" data-a="wall" data-testid="btn-continent" title="看全大陸">看全大陸</button>';
    h += '<button class="btn wbtn' + (FL ? ' on' : '') + '" data-a="wlayer" data-v="faction" data-testid="layer-faction" title="勢力範圍圖層">勢力範圍</button>';
    h += '<button class="btn wbtn wz" data-a="wzoom" data-v="out" data-testid="btn-zoom-out" title="拉遠（－）"' + (V.z <= zmin() + 1e-6 ? ' disabled' : '') + '>－</button>';
    h += '<button class="btn wbtn wz" data-a="wzoom" data-v="in" data-testid="btn-zoom-in" title="拉近（＋）"' + (V.z >= ZMAX - 1e-6 ? ' disabled' : '') + '>＋</button>';
    h += '</div>';
    h += legendHtml(L);
    if (inkOn() && V.z >= 8 && openAt(V.cx, V.cy)) { const rq = R2(V.cx, V.cy), rg = regionAt(rq[0], rq[1]); if (rg) h += '<div class="wm-title" data-testid="map-title"><b>' + esc(rg) + '</b><span>山海錄・輿圖</span><i>山海</i></div>'; }   // DEV-ART2-c：中倍率以上題款改到左上角，不隨地圖捲動（畫在地上的那一份在倍率 8 以上會被上緣切到）
    if (FL) h += factionNames(L);
    if (SEL) h += cardHtml(S, ctx);
    if (L.tip) h += '<div class="tipbubble two" style="left:' + L.tip.r[0] + 'px;top:' + L.tip.r[1] + 'px;width:' + L.tip.r[2] + 'px" data-testid="route-tip">' + L.tip.txt + '</div>';
    return h;
  }
  // 圖例：收成一顆小鈕；打開時只列目前看得到的東西
  function legendHtml(L) {
    if (!LEGO) return '<div class="wleg wleg-c" data-a="wlegend" data-testid="map-legend" title="展開圖例"><b>圖例</b><span class="wlegt">▸</span></div>';
    const rows = [];
    rows.push('<span><i class="lk go"></i>可前往</span>', '<span><i class="lk cur"></i>此地</span>');
    if (LAST && LAST.ctx.dest) rows.push('<span><i class="lk dest"></i>目的地</span>');
    if (L.clus.some((m) => !m.srcOnly)) rows.push('<span><i class="lk clu">3</i>聚合（點了拉近）</span>');
    rows.push('<span><i class="ln rd"></i>官道</span>', '<span><i class="ln tr"></i>野徑</span>');
    rows.push('<span><i class="ln k3"></i>風險高的路</span>');
    if (LAST && LAST.ctx.dest) rows.push('<span>路線風險 <i class="ln k0"></i>低 <i class="ln k1"></i>中 <i class="ln k2"></i>高 <i class="ln k3"></i>極高</span>');
    if (document.querySelector && EL && EL.querySelector('.wbrk')) rows.push('<span><i class="lk brk">斷</i>斷路</span>');
    rows.push('<span><i class="lk off"></i>尚未開放（暗）</span>');
    const types = {}; L.pts.forEach((o) => { if (o.pt && o.sp && !types[o.pt.type]) types[o.pt.type] = o.sp; });
    const tlist = Object.keys(types).slice(0, 6).map((t) => '<span><img src="' + WM.spriteUrl(types[t]) + '" alt="">' + t + '</span>');
    if (L.pts.some((o) => o.seal)) tlist.push('<span><i class="wseal2" style="background:#c9a24a"></i>總壇</span>');
    if (FL) rows.push('<span><i class="lk fac"></i>勢力範圍</span>');
    const pos = L.leg === 'br' ? ' style="left:auto;right:8px"' : L.leg === 'tl' ? ' style="bottom:auto;top:' + L.legTop + 'px"' : '';
    return '<div class="wleg"' + pos + ' data-testid="map-legend"><div class="wlegh" data-a="wlegend" title="收合圖例"><b>圖例</b><span class="wlegt">▾</span></div><div class="wlegs">' + rows.join('') + '</div>' + (tlist.length ? '<div class="wlegs wlegp"><em>只能看：</em>' + tlist.join('') + '</div>' : '') + '</div>';
  }
  function factionNames(L) {
    return (L.facs || []).map((f) => '<div class="wfac" data-a="fsel" data-v="' + f.fid + '" data-testid="fac-' + f.fid + '"' + anch(f.x, f.y, f.r[0], f.r[1]) + ';width:' + f.r[2] + 'px;border-color:' + WO.TERRITORY[f.fid] + ';color:' + WO.TERRITORY[f.fid] + '">' + esc(f.name) + '</div>').join('');
  }
  function cardHtml(S, ctx) {
    if (typeof SEL === 'string' && SEL.slice(0, 2) === 's:') {
      const q = srcPoints().find((o) => 's:' + o.id === SEL); if (!q) return '';
      return '<div class="wcard' + (sx(q.x) > MW / 2 && sy(q.y) > MH - 200 ? ' left' : '') + '" data-testid="wcard"><button class="btn wclose" data-a="wpt" data-v="">✕</button><b data-testid="wcard-name">' + esc(q.name || '') + '</b><div class="wct">' + esc(q.kind || '') + '</div>' + (q.tip ? '<div class="wch">' + esc(q.tip) + '</div>' : '') + '<div class="wcs" data-testid="wcard-status">' + (q.travel ? '可前往' : q.status ? esc(q.status) : esc(q.state === 'closed' || !q.state ? '尚未開放：不能設為目的地' : q.state)) + '</div></div>';
    }
    const p = WO.POINTS[SEL]; if (!p) return '';
    const F = p.fid ? WO.FACTIONS[p.fid] : null;
    const fac = p.faction === '無' ? '無人掌控' : F ? '<span class="flink" data-a="fsel" data-v="' + F.id + '">' + esc(p.faction) + '</span>' : esc(p.faction);
    const pq = P2(p.x, p.y), left = sx(pq[0]) > MW / 2 && sy(pq[1]) > MH - 200;
    let h = '<div class="wcard' + (left ? ' left' : '') + '" data-testid="wcard"><button class="btn wclose" data-a="wpt" data-v="">✕</button>';
    h += '<b data-testid="wcard-name">' + esc(p.name) + '</b><div class="wct">' + esc(p.type) + '・' + esc(p.block) + '</div>';
    h += '<div class="wcf">控制：' + fac + '</div>';
    if (p.hint) h += '<div class="wch">' + esc(p.hint) + '</div>';
    h += '<div class="wcs" data-testid="wcard-status">' + WO.regionLabel(p) + '：不能設為目的地</div>';
    if (V.z < 16) h += '<button class="btn wgo" data-a="wzoomto" data-v="' + p.id + '">拉近看這裡</button>';
    return h + '</div>';
  }

  // ======================= 對外：ui.js 呼叫 =======================
  function mapHtml(S, ctx) {
    LAST = { S, ctx };
    if (INK()) INK().ensure();   // DEV-MAP-INK：偏好是開的才去載 PixiJS
    if (!onMap || S.mapView !== lastMV) {           // 剛打開地圖、或 S.mapView 被別處改了（離鎮、讀檔、測試）
      ANIM = null; Object.assign(V, viewFromMV(S, ctx)); snapV(); lastMV = S.mapView;
    }
    if (SEL && SEL.slice(0, 2) !== 's:' && !WO.POINTS[SEL]) SEL = null;
    // 飛行途中被整頁重繪：標記照「飛到的那個視野」排（跟 flyTo 一樣），位置由 mount 之後的 applyFrame 跟上
    let inner, pg, zz;
    if (ANIM) { const cur = Object.assign({}, V); Object.assign(V, ANIM.to); inner = innerHtml(S, ctx); pg = pageLike(); zz = V.z; Object.assign(V, cur); } else { inner = innerHtml(S, ctx); pg = pageLike(); zz = V.z; }
    return '<div class="map wmap' + (ANIM ? ' moving' : '') + (inkOn() ? ' ink' : '') + (standOn() ? ' st' : '') + '" data-testid="worldmap" data-page="' + pg + '" data-zoom="' + zz + '" style="background-image:url(' + placeholder() + ')">' + inner + '<div class="hintbox" id="hintbox" data-testid="hintbox" style="display:none"></div></div>';
  }
  function innerHtml(S, ctx) {
    const L = layout(S, ctx), R = roadsSvg(S, ctx, L);
    LAST.L = L;
    if (MS()) MS().sync(standOn() ? L.marks.filter((m) => !m.one.src).map((m) => ({ id: m.one.id, x: m.one.x, y: m.one.y, ox: m.x - sx(m.one.x), oy: m.y - sy(m.one.y), w: m.w, h: m.h })) : []);   // DEV-ART2-c
    return R.svg + '<div class="wm-ov">' + R.marks + overlayHtml(S, ctx, L) + '</div><div class="wm-ui">' + uiHtml(S, ctx, L) + '</div>';
  }
  // 底圖還沒畫好時的底紋（暗色 2×2 網點，不閃白）
  let PH = null;
  function placeholder() {
    if (PH) return PH;
    try { const c = document.createElement('canvas'); c.width = 2; c.height = 2; const g = c.getContext('2d'); g.fillStyle = '#0d0c0a'; g.fillRect(0, 0, 2, 2); g.fillStyle = '#15130f'; g.fillRect(0, 0, 1, 1); g.fillRect(1, 1, 1, 1); PH = c.toDataURL('image/png'); } catch (e) { PH = 'data:image/png;base64,'; }
    return PH;
  }

  // ======================= 掛上畫面：瓦片、勢力色塊、滾輪與拖曳 =======================
  const TW = document.createElement('div'); TW.className = 'wm-tiles';           // 瓦片層（常駐；每次重繪接回新的地圖框）
  const TIERDIV = {};
  TIERS.forEach((t) => { const d = document.createElement('div'); d.className = 'wm-tier'; d.setAttribute('data-tier', t); TW.appendChild(d); TIERDIV[t] = d; });
  const FW = document.createElement('div'); FW.className = 'wm-facl';           // 勢力範圍色塊層
  let FCV = null, FCV_ROW = 0;
  function season() { const L0 = LAST; return L0 && typeof L0.ctx.G.seasonOf === 'function' ? L0.ctx.G.seasonOf(L0.S.t) | 0 : 0; }
  function mount(root) {
    const el = root && root.querySelector ? root.querySelector('.wmap') : null;
    if (!el) { onMap = false; EL = null; ANIM = null; DRAG = null; if (WM) WM.tileBusy(false); prewarm(); return; }
    onMap = true; EL = el;
    el.insertBefore(FW, el.firstChild); el.insertBefore(TW, el.firstChild);
    if (INK()) inkLayer();
    FW.style.display = FL ? '' : 'none'; if (FL) buildFaction();
    el.addEventListener('wheel', onWheel, { passive: false });
    el.addEventListener('pointerdown', onDown);
    OVL = null;
    applyFrame(!ANIM);
    if (!ANIM) syncTiles(true);
  }
  // 依目前的 V 更新所有 transform 與跟著地圖走的元素位置（縮放、拖曳的每一格都跑這個；要很便宜）
  function applyFrame(rest) {
    if (!EL) return;
    const tz = tierFor(V.z), se = season();
    TIERS.forEach((t) => {
      const d = TIERDIV[t];
      if (t > tz) { if (d.style.display !== 'none') d.style.display = 'none'; return; }
      d.style.display = '';
      let tx = HX - V.cx * V.z, ty = HY - V.cy * V.z; const k = V.z / (2 * t);
      if (rest) { tx = Math.round(tx); ty = Math.round(ty); }
      d.style.transform = 'translate(' + tx + 'px,' + ty + 'px) scale(' + k + ')';
    });
    attachTiles(se);
    if (inkOn()) INK().frame(V, rest);   // DEV-ART2-b：停下來（rest）才重畫底圖，途中只移動舊貼圖
    const g = EL.querySelector('.wsvg-g'); if (g) g.setAttribute('transform', gT());
    if (FL) { const k = V.z / 2 * (geoOn() ? IG().K : 1); FW.style.transform = 'translate(' + (HX - V.cx * V.z) + 'px,' + (HY - V.cy * V.z) + 'px) scale(' + k + ')'; }
    if (!OVL) OVL = Array.from(EL.querySelectorAll('[data-wx]')).map((e) => [e, +e.getAttribute('data-wx'), +e.getAttribute('data-wy'), +e.getAttribute('data-ox'), +e.getAttribute('data-oy')]);
    for (let i = 0; i < OVL.length; i++) { const o = OVL[i]; o[0].style.left = Math.round(sx(o[1]) + o[3]) + 'px'; o[0].style.top = Math.round(sy(o[2]) + o[4]) + 'px'; }
  }
  function visRange(t) {
    const [nx, ny] = WM.tilesAcross(t), x0 = V.cx - HX / V.z, x1 = V.cx + HX / V.z, y0 = V.cy - HY / V.z, y1 = V.cy + HY / V.z;
    return [clamp(Math.floor(x0 * t / TILE), 0, nx - 1), clamp(Math.floor((x1 * t - 1e-6) / TILE), 0, nx - 1), clamp(Math.floor(y0 * t / TILE), 0, ny - 1), clamp(Math.floor((y1 * t - 1e-6) / TILE), 0, ny - 1)];
  }
  // 把已經畫好的瓦片接到畫面上（看不到的拿下來）；低倍率的墊在下面，高倍率還沒畫好的地方先看得到低倍率的
  function attachTiles(se) {
    if (!WM) return;
    const tz = tierFor(V.z);
    TIERS.forEach((t) => {
      if (t > tz) return;
      const d = TIERDIV[t], r = visRange(t), want = {};
      for (let ty = r[2]; ty <= r[3]; ty++) for (let tx = r[0]; tx <= r[1]; tx++) {
        const cv = WM.tileGet(t, tx, ty, se); if (!cv) continue;
        const k = tx + ',' + ty; want[k] = 1;
        if (cv.parentNode !== d) { cv.style.left = tx * TILE * 2 + 'px'; cv.style.top = ty * TILE * 2 + 'px'; cv.setAttribute('data-k', k); cv.setAttribute('data-se', se); d.appendChild(cv); }
      }
      Array.from(d.children).forEach((c) => { if (!want[c.getAttribute('data-k')] || +c.getAttribute('data-se') !== se) d.removeChild(c); });
    });
  }
  // 告訴繪製端要哪些瓦片：最低倍率（整片大陸）先，再來是目前倍率、由畫面中央往外
  let tilePending = false;
  function syncTiles(request) {
    if (!WM || !EL || inkOn()) return;   // DEV-MAP-INK：水墨時不要瓦片
    attachTiles(season());
    if (!request) return;
    const se = season(), tz = tierFor(V.z), list = [];
    const add = (t) => { const r = visRange(t), c = []; for (let ty = r[2]; ty <= r[3]; ty++) for (let tx = r[0]; tx <= r[1]; tx++) c.push([t, tx, ty, se, Math.hypot((tx + 0.5) * TILE / t - V.cx, (ty + 0.5) * TILE / t - V.cy)]); c.sort((a, b) => a[4] - b[4]); c.forEach((a) => list.push(a.slice(0, 4))); };
    add(TIERS[0]); if (tz !== TIERS[0]) add(tz);
    WM.tileWant(list, () => { if (tilePending) return; tilePending = true; requestAnimationFrame(() => { tilePending = false; if (EL) attachTiles(season()); }); });
  }
  // 城裡（或任何不是地圖的畫面）閒置時，先把「打開地圖的預設視野」畫起來
  let preKey = '';
  function prewarm() {
    const G = window.SHL, D = window.SHL_DATA; if (!WM || !G || !G.state || !D || !G.state.loc) return;
    const S = G.state; if (S.scene === 'origin' || S.scene === 'naming') return;
    const key = S.loc + '|' + (G.seasonOf ? G.seasonOf(S.t) : 0); if (key === preKey) return; preKey = key;
    const v = defaultView(S, { G, D }), se = G.seasonOf ? G.seasonOf(S.t) | 0 : 0, list = [];
    const save = Object.assign({}, V); Object.assign(V, v);
    [TIERS[0], tierFor(v.z)].forEach((t) => { const r = visRange(t); for (let ty = r[2]; ty <= r[3]; ty++) for (let tx = r[0]; tx <= r[1]; tx++) list.push([t, tx, ty, se]); });
    Object.assign(V, save);
    WM.tilePrewarm(list);
  }
  // 勢力範圍色塊：原生 2 倍的小畫布（一格＝原生半格），內部淡、邊緣深一點；分幾格畫完
  // DEV-ART2-g：水墨大陸是原大陸等比例放大 K 倍：色塊同一張畫布，顯示時多乘 K（applyFrame）
  function facShow() { if (FCV && FCV.parentNode !== FW) { while (FW.firstChild) FW.removeChild(FW.firstChild); FW.appendChild(FCV); } }
  function buildFaction() {
    if (FCV) { facShow(); return; }
    FCV = document.createElement('canvas'); FCV.width = WO.W * 2; FCV.height = WO.H * 2; FCV.className = 'wfaccv'; FW.appendChild(FCV);
    const T = WO.grid('territory'), cols = WO.data.territoryColors.map((c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]);
    const g = FCV.getContext('2d'), Wd = FCV.width, Hd = FCV.height, at = (x, y) => T[Math.min(WO.H - 1, y >> 1) * WO.W + Math.min(WO.W - 1, x >> 1)];
    const land = WO.grid('terrain'), wet = (x, y) => { const k = land[Math.min(WO.H - 1, y >> 1) * WO.W + Math.min(WO.W - 1, x >> 1)]; return k === 0 || k === 1; };
    FCV_ROW = 0;
    const step = () => {
      if (!FCV) return;
      const t0 = performance.now(), y0 = FCV_ROW, y1 = Math.min(Hd, y0 + 80), img = g.createImageData(Wd, y1 - y0), d = img.data;
      for (let y = y0; y < y1; y++) for (let x = 0; x < Wd; x++) {
        const k = at(x, y); if (!k || wet(x, y)) continue;
        const edge = at(x - 1 < 0 ? 0 : x - 1, y) !== k || at(Math.min(Wd - 1, x + 1), y) !== k || at(x, Math.max(0, y - 1)) !== k || at(x, Math.min(Hd - 1, y + 1)) !== k;
        const i = ((y - y0) * Wd + x) * 4, c = cols[k - 1];
        d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = edge ? 170 : ((x + y) & 1 ? 62 : 44);
      }
      g.putImageData(img, 0, y0); FCV_ROW = y1;
      if (FCV_ROW < Hd) requestAnimationFrame(step); else facShow();
      if (performance.now() - t0 > 40 && window.console) console.warn('勢力色塊一步太久');
    };
    step();
  }

  // ======================= 縮放與平移 =======================
  function snapV() { clampV(V); if (Math.abs(V.z - snapZ(V.z)) < 1e-6) { V.cx = (HX - Math.round(HX - V.cx * V.z)) / V.z; V.cy = (HY - Math.round(HY - V.cy * V.z)) / V.z; } }
  function busy(b) { if (WM) WM.tileBusy(b); }
  const ease = (k) => 1 - Math.pow(1 - k, 3);
  // 飛到某個視野。標記與名字一開始就照「目的地的倍率」排好（DOM 立刻是最後的樣子），過程中只是跟著地圖移動；
  // 名字在飛的途中先藏起來（倍率在變，彼此的距離會變），停下來再出現
  function flyTo(to, dur, anchor) {
    const from = Object.assign({}, V);
    Object.assign(V, clampV({ cx: to.cx, cy: to.cy, z: to.z })); snapV();
    const target = Object.assign({}, V);
    if (anchor) { const ax = anchor[0] - (anchor[2] - HX) / target.z, ay = anchor[1] - (anchor[3] - HY) / target.z; if (Math.abs(ax - target.cx) > 0.2 || Math.abs(ay - target.cy) > 0.2) anchor = null; }
    if (Math.abs(from.cx - target.cx) < 1e-3 && Math.abs(from.cy - target.cy) < 1e-3 && from.z === target.z) { settle(); return; }
    rebuildDom();
    Object.assign(V, from);
    ANIM = { from, to: target, t0: performance.now(), dur: dur || 340, anchor, pre: true };
    busy(true); OVL = null;
    if (EL) EL.classList.add('moving');
    applyFrame(false);
    requestAnimationFrame(tick);
  }
  function tick(now) {
    const A = ANIM; if (!A) return;
    const k = Math.min(1, (now - A.t0) / A.dur), e = ease(k);
    V.z = Math.exp(Math.log(A.from.z) + (Math.log(A.to.z) - Math.log(A.from.z)) * e);
    if (A.anchor) { V.cx = A.anchor[0] - (A.anchor[2] - HX) / V.z; V.cy = A.anchor[1] - (A.anchor[3] - HY) / V.z; }
    else {
      // 飛行：以「螢幕上看起來等速」移動（換算到目前倍率），拉遠拉近時中心不會亂甩
      const zf = A.from.z, zt = A.to.z, w = zf === zt ? e : (1 / zf - 1 / V.z) / (1 / zf - 1 / zt);
      V.cx = A.from.cx + (A.to.cx - A.from.cx) * w; V.cy = A.from.cy + (A.to.cy - A.from.cy) * w;
    }
    if (k >= 1) { Object.assign(V, A.to); ANIM = null; settle(A.pre); return; }
    applyFrame(false);
    requestAnimationFrame(tick);
  }
  // 停下來：吸附到整數像素、記進 S.mapView、重排標記與名字、要瓦片
  function settle(prebuilt) {
    snapV(); busy(false);
    if (LAST && LAST.S) { LAST.S.mapView = '@' + R1(V.cx) + ',' + R1(V.cy) + ',' + V.z + (geoOn() ? ',g' : ''); lastMV = LAST.S.mapView; }
    if (EL) EL.classList.remove('moving');
    if (prebuilt) { OVL = null; applyFrame(true); syncTiles(true); } else rebuild();
  }
  function rebuildDom() {
    if (!EL || !LAST) return;
    const S = LAST.S, ctx = LAST.ctx;
    Array.from(EL.children).forEach((c) => { if (c !== TW && c !== FW && c.id !== 'hintbox' && c.className !== 'wm-ink' && !(c.classList && c.classList.contains('wm-keep'))) EL.removeChild(c); });
    const tmp = document.createElement('div'); tmp.innerHTML = innerHtml(S, ctx);
    const hb = EL.querySelector('#hintbox');
    Array.from(tmp.childNodes).forEach((c) => EL.insertBefore(c, hb));
    EL.setAttribute('data-page', pageLike()); EL.setAttribute('data-zoom', V.z);
    OVL = null;
  }
  function rebuild() { if (!EL || !LAST) return; rebuildDom(); applyFrame(true); syncTiles(true); }
  // DEV-MAP-INK／DEV-ART2-b：水墨底圖接上或拿下（瓦片層藏起來／放回來）；載入完成只接畫布，開關真的變了才重排
  function inkLayer() { const on = inkOn(); TW.style.display = on ? 'none' : ''; EL.classList.toggle('ink', on); if (on) INK().mount(EL); else { INK().unmount(); if (INK().slowNote) INK().slowNote(EL); } }
  function inkSync() { if (!EL || !LAST || !INK()) return; const was = EL.classList.contains('ink'), wasSt = EL.classList.contains('st'); inkLayer(); EL.classList.toggle('st', standOn());
    if (was !== inkOn() && IG()) { const q = inkOn() ? IG().xy(V.cx, V.cy) : IG().inv(V.cx, V.cy); V.cx = q[0]; V.cy = q[1]; clampV(V); if (FL) facShow(); }   // DEV-ART2-f：水墨與像素的座標不同：切換時視野對準同一個地方
    if (was !== inkOn() || wasSt !== standOn()) rebuild(); else { applyFrame(true); const b = EL.querySelector('.wink'); if (b) b.classList.toggle('on', INK().status() === 'ready'); } }
  function zoomStep(dir, px, py) {
    const base = ANIM ? ANIM.to : V, i = ladderIdx(base.z), j = clamp(i + dir, 0, ZLs().length - 1);
    if (j === i) return;
    if (px === undefined) { px = HX; py = HY; }
    const wx = base.cx + (px - HX) / base.z, wy = base.cy + (py - HY) / base.z, z1 = ZLs()[j];
    flyTo({ cx: wx - (px - HX) / z1, cy: wy - (py - HY) / z1, z: z1 }, 240, [wx, wy, px, py]);
  }
  function home() { if (LAST) flyTo(defaultView(LAST.S, LAST.ctx), 420); }
  function panBy(dx, dy) { const base = ANIM ? ANIM.to : V; flyTo({ cx: base.cx + dx / base.z, cy: base.cy + dy / base.z, z: base.z }, 200); }
  function mapXY(ev) { const r = EL.getBoundingClientRect(); return [(ev.clientX - r.left) * MW / r.width, (ev.clientY - r.top) * MH / r.height]; }
  function onWheel(ev) {
    if (!EL) return;
    ev.preventDefault();
    const d = ev.deltaMode === 1 ? ev.deltaY * 33 : ev.deltaMode === 2 ? ev.deltaY * 400 : ev.deltaY;
    wheelAcc += d;
    if (Math.abs(wheelAcc) < 50) return;
    const dir = wheelAcc < 0 ? 1 : -1; wheelAcc = 0;
    const m = mapXY(ev); zoomStep(dir, m[0], m[1]);
  }
  function onDown(ev) {
    if (ev.button !== 0 || !EL) return;
    if (ev.target.closest('.wm-ui, .wcard, .wleg, button')) return;
    const r = EL.getBoundingClientRect();
    DRAG = { x: ev.clientX, y: ev.clientY, cx: V.cx, cy: V.cy, k: MW / r.width, on: false };
  }
  window.addEventListener('pointermove', (ev) => {
    const d = DRAG; if (!d || !EL) return;
    const dx = (ev.clientX - d.x) * d.k, dy = (ev.clientY - d.y) * d.k;
    if (!d.on) { if (Math.hypot(dx, dy) < 5) return; d.on = true; ANIM = null; busy(true); EL.classList.add('dragging'); OVL = null; }
    V.cx = d.cx - dx / V.z; V.cy = d.cy - dy / V.z; clampV(V);
    applyFrame(false);
  });
  window.addEventListener('pointerup', () => {
    const d = DRAG; DRAG = null; if (!d || !d.on) return;
    justDragged = true; setTimeout(() => { justDragged = false; }, 0);
    if (EL) EL.classList.remove('dragging');
    settle();
  });
  // 拖曳放開時游標底下若剛好是地點，不要當成點擊
  document.addEventListener('click', (ev) => { if (justDragged && EL && EL.contains(ev.target)) { ev.stopPropagation(); ev.preventDefault(); justDragged = false; } }, true);
  document.addEventListener('keydown', (ev) => {
    if (!EL || !document.body.contains(EL) || !LAST) return;
    const S = LAST.S; if (S.scene !== 'map' || S.overlay) return;
    const t = ev.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
    const k = ev.key;
    if (k === '+' || k === '=' || k === 'Add') zoomStep(1);
    else if (k === '-' || k === '_' || k === 'Subtract') zoomStep(-1);
    else if (k === 'ArrowLeft') panBy(-140, 0); else if (k === 'ArrowRight') panBy(140, 0);
    else if (k === 'ArrowUp') panBy(0, -110); else if (k === 'ArrowDown') panBy(0, 110);
    else if (k === 'Home') home();
    else return;
    ev.preventDefault();
  });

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
        h += '<span class="fst ' + STANCE_CLS[F.stance] + '">' + F.stance + '</span><b>' + F.name + (F.alias ? '<em>（' + F.alias + '）</em>' : '') + '</b>' + (WO.TERRITORY[id] ? '<i class="fsw" style="border-color:' + WO.TERRITORY[id] + '" title="地圖「勢力範圍」圖層的顏色"></i>' : '') + '<span class="fds">' + esc(F.desc) + '</span>';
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
  // 回傳 true＝已處理且要整頁重繪；地圖的縮放、平移自己處理（回傳 false，ui.js 不重繪）
  function act(a, v, S, G) {
    if (a === 'wpt') { SEL = v && SEL !== v ? v : null; return true; }
    if (a === 'wclu' || a === 'wfly') { const q = String(v).split(',').map(Number); if (q.length === 3) flyTo({ cx: q[0], cy: q[1], z: q[2] }, 420); return false; }
    if (a === 'wzoom') { zoomStep(v === 'in' ? 1 : -1); return false; }
    if (a === 'whome') { home(); return false; }
    if (a === 'wall') { flyTo({ cx: WW() / 2, cy: WH() / 2, z: zmin() }, 420); return false; }
    if (a === 'wzoomto') { const p = WO.POINTS[v]; if (p) { const q = P2(p.x, p.y); flyTo({ cx: q[0], cy: q[1], z: Math.max(16, V.z) }, 420); } return false; }
    if (a === 'wlayer') { FL = !FL; try { localStorage.setItem('shl-wm2-faction', FL ? '1' : '0'); } catch (e) { /* 存不了就只在這次有效 */ } return true; }
    if (a === 'wink') { if (INK()) { INK().toggle(); inkSync(); } return false; }   // DEV-MAP-INK
    if (a === 'wlegend') { LEGO = !LEGO; try { localStorage.setItem('shl-wm2-legend', LEGO ? '1' : '0'); } catch (e) { /* 同上 */ } return true; }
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
  function look(v, dur) { if (!v) return; if (dur === 0) { ANIM = null; Object.assign(V, clampV({ cx: v.cx, cy: v.cy, z: snapZ(v.z) })); settle(); } else flyTo({ cx: v.cx, cy: v.cy, z: snapZ(v.z) }, dur || 340); }
  // 外部來源改了點之後要求重排（不重繪整頁）
  function refresh() { if (EL && LAST && !ANIM && !DRAG) rebuild(); }

  window.SHL_WORLDUI = { mapHtml, mount, factionTabs, factionList, act, tab: () => FTAB, resetTab: () => { FTAB = 'rep'; FSEL = null; }, select: (id) => { SEL = id; } };
  // 公開接口：別的系統加點、讀與設視野（設視野主要給測試與教學用）
  window.SHL_WMAP = {
    addPointSource(fn) { if (typeof fn === 'function' && !SRC.includes(fn)) { SRC.push(fn); refresh(); } return () => { const i = SRC.indexOf(fn); if (i >= 0) { SRC.splice(i, 1); refresh(); } }; },
    refresh, inkSync,
    view: () => ({ cx: V.cx, cy: V.cy, z: V.z, anim: !!ANIM, page: pageLike() }),
    // setView 收原生座標（遊戲裡節點的 x、y；DEV-ART2-f：水墨輿圖拉開了，換成拉開後的那個地方）；look 收畫面座標（＝view() 回的，趕路鏡頭用）
    setView(v, dur) { if (!v) return; const q = P2(v.cx, v.cy); look({ cx: q[0], cy: q[1], z: v.z }, dur); },
    look,
    zoomIn: () => zoomStep(1), zoomOut: () => zoomStep(-1), home,
    get ladder() { return ZLs().slice(); }, toScreen: (x, y) => [sx(x), sy(y)],
    // DEV-ART2-c：趕路小人沿路走（js/ui_trip.js）：每條邊在輿圖上的折線（原生座標）、沿折線取點、取一段
    edgePath: (e) => edgePath(window.SHL_DATA, e), along, cut, mapEl: () => EL,
    // DEV-ART2-a：目前輿圖上有哪些點（區、關卡、暗路點；已知的）與各自的顯示位置（原生座標）。給 DEV-ART2-b／-c 畫底圖與立牌
    points: () => { const G = window.SHL, D = window.SHL_DATA; return G && G.state ? travelItems(G.state, { G, D }, true).map((o) => ({ id: o.id, x: o.x, y: o.y, kind: ST() ? ST().areaKind(o.id) : 'area', name: o.name })) : []; },
  };
})();
