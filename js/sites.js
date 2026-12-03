/* 《山海錄》地點模板（DEV-NODE；依據 docs/specs/SPEC-NODE.md 第 3 節）
 * 載入時由 D.SITES（js/sites_data.js）產生 NODES／WILDS／BUILDINGS／EDGES，並把新地點補進各系統的地點名單（3.6：沒列到的用分區預設）。
 * 執行期的小玩法（過路費、看碑、歇腳、看石、看標竿、看蹄痕、看霧牆、每幾日補一次的採集點）也在這一檔；game.js 只在幾個掛點呼叫 SHL_SITES。
 * 須在 js/data.js、js/law_data.js、js/dyn_data.js、js/world_data.js、js/world.js、js/lore.js、js/time.js、js/sick_data.js、js/sites_data.js 之後，js/game.js 之前載入。
 * 既有 15 個地點不改寫（有手畫場景）；只有被新地點插進中間的邊會拆段（時數守恆）。 */
'use strict';

window.SHL_SITES = (function () {
  const D = window.SHL_DATA, WD = window.SHL_WORLD_DATA, TM = window.SHL_TIME;
  if (!D || !D.SITES || !WD) return null;

  // ================= 地圖點 =================
  const PT = {};
  WD.points.forEach((a) => { const p = {}; WD.pointFields.forEach((k, i) => (p[k] = a[i])); PT[p.id] = p; });
  // DEV-REGION2（F5）：分區代號查 D.REGIONS（灰窯原依 block 名、其他大區依地方頁）；錨點、小攤行情只從同一大區的主節點挑
  const RG = D.REGIONS || { hy: { blocks: { '灰窯原・官道帶': 'gd', '灰窯原・野徑藥林': 'yj', '灰窯原・窯礦坡': 'yk', '灰窯原・腐沼塚地': 'fz', '灰窯原・獸徑裂口': 'sj' }, jur: { gd: 'wang' }, sickFz: ['fz'], redmist: ['sj'], dyn: true } };
  const ptBlock = D.blockOfPoint || ((p) => (p && RG.hy.blocks[p.block] ? ['hy', RG.hy.blocks[p.block]] : [null, null]));
  const regOf = (id) => (D.NODES[id] && D.NODES[id].reg) || 'hy';
  const BASE_NODES = Object.keys(D.NODES);                 // 原本的 15 個地點＋各大區的主節點（錨點只從這裡挑）
  const BASE_EDGES = D.EDGES.slice();
  const ekey = (a, b) => [a, b].sort().join('-');
  // 3.2 類型 → 預設擺件組與圖示（野外再看第一個採集點是不是礦）
  const LOOK = { 聚落: 'hut', 地標: 'stone', 廟壇: 'shrine', 關口: 'gate' };
  const ICON = { 聚落: 'n_site_hut', 地標: 'n_site_mark', 廟壇: 'n_site_shrine', 關口: 'n_site_gate' };
  // 3.4 格位（顯示座標 796×404）：4 個採集格、建築用的擺件格 1–2（點擊範圍）、篝火固定右下
  const GSLOT = [[120, 262], [300, 300], [470, 262], [620, 300]];
  const BSLOT = [[478, 92, 160, 112], [142, 92, 160, 112]];
  const FIRE = { x: 724, y: 322 };
  const WW = 60; // 路線的「野徑段數」改用權重：原本一條野徑＝60，被拆成 n 段的每段 60/n，拆邊前後同一條路線的段數不變

  function siteId(pt) { const s = D.SITES[pt]; return (s && s.id) || pt.toLowerCase().replace('-', ''); }
  function blockOf(id) { const N = D.NODES[id]; if (D.DYN && D.DYN.NODE_BLOCK && D.DYN.NODE_BLOCK[id]) return D.DYN.NODE_BLOCK[id]; const p = N && PT[N.pt]; return p ? ptBlock(p)[1] : null; }
  function riskOf(id) { const X = D.WILDS[id] || D.DUNGEONS[id]; return X ? (X.risk === '中高' ? '高' : X.risk) : '低'; }
  function dist(p, n) { return Math.hypot(p.x - n.x, p.y - n.y); }
  // 點到邊 a–b：投影比例 t（自 a 起算）與距離
  function proj(p, e) {
    const A = D.NODES[e.a], B = D.NODES[e.b], vx = B.x - A.x, vy = B.y - A.y, L2 = vx * vx + vy * vy;
    const t = ((p.x - A.x) * vx + (p.y - A.y) * vy) / L2;
    return { t, d: Math.abs((p.x - A.x) * vy - (p.y - A.y) * vx) / Math.sqrt(L2) };
  }
  // 3.3 末端時數：距離 ÷ 8，向上取到半小時，0.5–2
  function stubHours(d) { return Math.min(2, Math.max(0.5, Math.ceil((d / 8) * 2 - 1e-9) / 2)); }
  // 3.3 拆邊時數：照投影比例，先無條件捨去到半小時（每段至少 0.5），差額補給捨去最多的那段；各段相加＝原時數
  function splitHours(h, ts) {
    const cuts = [0].concat(ts, [1]), raw = [], f = [];
    for (let i = 1; i < cuts.length; i++) { const r = (cuts[i] - cuts[i - 1]) * h; raw.push(r); f.push(Math.max(0.5, Math.floor(r * 2 + 1e-9) / 2)); }
    let diff = h - f.reduce((a, b) => a + b, 0);
    while (Math.abs(diff) > 1e-9) {
      let k = 0;
      if (diff > 0) { raw.forEach((r, i) => { if (r - f[i] > raw[k] - f[k]) k = i; }); f[k] += 0.5; diff -= 0.5; }
      else { f.forEach((x, i) => { if (x > f[k]) k = i; }); if (f[k] <= 0.5) break; f[k] -= 0.5; diff += 0.5; }
    }
    return f;
  }

  // ================= DEV-REGION2（F8）：各大區的價格表＝來源兩鎮平均 × 類別係數，夾在兩鎮之間（所有資料檔都補過價格之後才算） =================
  Object.keys(RG).forEach((c) => {
    const R = RG[c].price; if (!R || !R.id) return;
    const T = D.PRICES[R.id] = {}, A = D.PRICES[R.from[0]], Bp = D.PRICES[R.from[1]];
    new Set(Object.keys(A).concat(Object.keys(Bp))).forEach((k) => {
      const a = A[k], b = Bp[k]; if (a === undefined || b === undefined) { T[k] = a === undefined ? b : a; return; }
      const m = R.items[k] !== undefined ? R.items[k] : R.cls[D.ITEM_CLASS[k]] || 1;
      T[k] = Math.min(Math.max(a, b), Math.max(Math.min(a, b), Math.round(((a + b) / 2) * m)));
    });
    Object.assign(T, R.own || {});
  });
  // 各大區野外主節點的採集點用短格式（同 D.SITES 的 points），在這裡換成畫面格位
  const ptsOf = (pts) => pts.map((q, i) => { const E = q[0] === 'track' ? D.ENEMIES[q[1]] : null; const g = GSLOT[i % GSLOT.length]; return { id: 's' + (i + 1), kind: q[0], [E ? 'enemy' : 'item']: q[1], max: q[2], every: q[3] || 0, s: q[4] && q[4].s, x: g[0], y: g[1], label: E ? E.tl || E.name.slice(-1) + '跡' : D.ITEMS[q[1]].name }; });
  const SCENE = {};      // id → { look, base }：js/scenes_site.js 組場景用（小地點＋有 look 的主節點野外）
  Object.keys(D.WILDS).forEach((id) => { const W = D.WILDS[id]; if (!W.reg) return; if (Array.isArray(W.points[0])) W.points = ptsOf(W.points); if (!W.fire) W.fire = FIRE; if (W.look) { const b = blockOf(id); SCENE[id] = { look: W.look, base: (RG[W.reg].base || {})[b] || b }; } });

  // ================= 產生（3.1） =================
  const onSite = (pt) => { const A = D.SITES[pt].attach; return A && A.to && !D.NODES[A.to] ? 1 : 0; }; // DEV-REGION2-B：接在另一個小地點上的排在後面（錨點要先產生）
  const LIST = Object.keys(D.SITES).filter((pt) => PT[pt]).sort().sort((a, b) => onSite(a) - onSite(b));
  const INFO = {};       // id → { pt, block, type, attach: {to,h} | {edge,t} }
  const inserts = {};    // 原邊 key → [{ id, t }]
  LIST.forEach((pt) => {
    const s = D.SITES[pt], p = PT[pt], id = siteId(pt), type = p.type;
    const pts = (s.points || []);
    const look = s.look || LOOK[type] || (pts[0] && pts[0][0] === 'ore' ? 'ore' : 'herb');
    const ic = s.ic || ICON[type] || (pts[0] && pts[0][0] === 'ore' ? 'n_site_ore' : 'n_site_herb');
    const [rg0, blk] = ptBlock(p), rg = rg0 || 'hy', same = (n) => regOf(n) === rg;
    const town = BASE_NODES.filter((n) => same(n) && D.PLACES[n] && D.PLACES[n].price).sort((a, b) => dist(p, D.NODES[a]) - dist(p, D.NODES[b]))[0];
    D.NODES[id] = { name: p.name, g: p.name.slice(0, 1), ic, kind: 'site', pt, x: p.x, y: p.y, site: pt, look, price: D.PLACES[town].price };
    if (rg !== 'hy') D.NODES[id].reg = rg;
    if (s.hidden) D.NODES[id].hidden = true;
    const I = INFO[id] = { pt, id, block: blk, type, look, reg: rg };
    SCENE[id] = { look, base: blk && ((RG[rg].base || {})[blk] || blk) };
    // 3.3 連路
    const A = s.attach;
    let at = null;
    if (A && A.none) at = { none: true }; // DEV-BLACK：不接 EDGES（後巷從街上用按鈕進；暗路上的點由 js/black.js 接邊）
    else if (A && A.to) at = { to: A.to };
    else if (A && A.via) { const e = BASE_EDGES.find((x) => ekey(x.a, x.b) === ekey(A.via[0], A.via[1])); if (e) at = { edge: e, t: Math.min(0.95, Math.max(0.05, proj(p, e).t)) }; }
    if (!at) {
      let best = null;
      BASE_EDGES.forEach((e) => { if (D.NODES[e.a].hidden || D.NODES[e.b].hidden || !same(e.a) || !same(e.b)) return; const q = proj(p, e); if (q.d <= 1.0 && q.t >= 0.15 && q.t <= 0.85 && (!best || q.d < best.d)) best = { edge: e, t: q.t, d: q.d }; });
      if (best) at = { edge: best.edge, t: best.t };
    }
    if (!at) at = { to: BASE_NODES.filter((n) => !D.NODES[n].hidden && same(n)).sort((a, b) => dist(p, D.NODES[a]) - dist(p, D.NODES[b]))[0] };
    if (at.to) { at.d = dist(p, D.NODES[at.to]); at.h = stubHours(at.d); }
    else if (at.edge) (inserts[ekey(at.edge.a, at.edge.b)] = inserts[ekey(at.edge.a, at.edge.b)] || []).push({ id, t: at.t });
    I.attach = at;
    // 風險：末端取錨點；插在邊中間的取投影比較近的那一端
    I.anchor = at.to || (at.edge ? (at.t < 0.5 ? at.edge.a : at.edge.b) : null);
    // WILDS（同野外欄位；採集點依序放進採集格）
    D.WILDS[id] = {
      risk: s.risk || riskOf(I.anchor), wood: s.wood || '中', water: s.water || false, scene: p.hint,
      points: ptsOf(pts),
      fire: FIRE, ambush: s.ambush || null, shelter: s.shelter || null, exposed: !!s.exposed, site: pt,
    };
    // 建築（每個 svc 一棟，place＝這個地點；NPC 只有名字，沒有頭像就顯示名字第一個字）
    (s.svc || []).forEach((v, i) => {
      const bid = id + '_' + i, nid = v.npcId || 'np_' + bid, B = Object.assign({}, v, { place: id, npc: nid, slot: i }); // DEV-HUNT：npcId＝用 data.js 既有的 NPC
      if (rg !== 'hy') B.reg = rg; // DEV-REGION2：其他大區的店補貨不動 S.rng（game.js restockShops）
      D.BUILDINGS[bid] = B;
      if (!v.npcId) D.NPCS[nid] = { name: (v.npc && v.npc.name) || v.name, title: (v.npc && v.npc.title) || '' };
    });
    if (s.explore) D.EXPLORE[id] = s.explore;
    const LO = window.SHL_LORE; if (LO && LO.VISIT && !LO.VISIT[id]) LO.VISIT[id] = s.visit || ('來到' + p.name + '。' + p.hint + '。');
  });
  // 拆邊：同一條邊上有好幾個點，依投影位置排序、一次拆成多段
  Object.keys(inserts).forEach((k) => {
    const e = BASE_EDGES.find((x) => ekey(x.a, x.b) === k), list = inserts[k].sort((a, b) => a.t - b.t);
    const hs = splitHours(e.h, list.map((x) => x.t)), chain = [e.a].concat(list.map((x) => x.id), [e.b]);
    const segs = hs.map((h, i) => { const o = { a: chain[i], b: chain[i + 1], h, orig: k, oa: e.a, ob: e.b, ww: WW / hs.length }; if (e.road) o.road = true; if (e.reg) o.reg = e.reg; return o; });
    D.EDGES.splice(D.EDGES.indexOf(e), 1, ...segs);
    list.forEach((x) => { INFO[x.id].segs = segs; });
    // 3.6 JUR_ROAD：拆開的官道邊，兩段都繼承原本的管轄
    const LJ = D.LAW && D.LAW.JUR_ROAD;
    if (LJ && LJ.some(([a, b]) => ekey(a, b) === k)) segs.forEach((g) => LJ.push([g.a, g.b]));
  });
  Object.keys(INFO).forEach((id) => { const at = INFO[id].attach; if (at.to) D.EDGES.push(Object.assign({ a: at.to, b: id, h: at.h, stub: true }, INFO[id].reg !== 'hy' ? { reg: INFO[id].reg } : {})); }); // 末端點的邊一律是野徑

  // ================= 3.6 各系統名單：沒列到的用分區預設 =================
  Object.keys(INFO).forEach((id) => {
    const b = INFO[id].block, s = D.SITES[INFO[id].pt], R = RG[INFO[id].reg], F = PT[INFO[id].pt].faction;
    if (D.DYN && D.DYN.NODE_BLOCK && b && R.dyn) D.DYN.NODE_BLOCK[id] = b;                     // 局部路險、動態事件的分區（不開動態的大區不登記，Q8）
    const jur = s.jur || (R.jur || {})[b] || (R.jurByFaction || {})[F];                      // 灰窯原：官道帶＝王法；其他分區不在管轄內
    if (D.LAW && D.LAW.JUR_NODE && jur) D.LAW.JUR_NODE[id] = jur;
    if (D.WX && D.WX.REDMIST && (R.redmist || []).includes(b)) D.WX.REDMIST.WEST.push(id);    // 紅霧潮：獸徑裂口在內
    const SK = window.SHL_SICK_DATA; if (SK && SK.COND && (R.sickFz || []).includes(b)) SK.COND.swampLocs.push(id); // 生病：腐沼塚地照腐骨沼的條件
    const z = s.zhang !== undefined ? s.zhang : (R.zhang || {})[b]; if (SK && SK.COND && z) (SK.COND.zhangLv = SK.COND.zhangLv || {})[id] = z; // DEV-REGION2（F13）：瘴氣濃度
  });
  // DEV-ART2-a：輿圖上的顯示位置（D.NODE_AT，js/sites_data.js）寫進節點的 at；只改畫在哪，路網與時數照 x、y
  Object.keys(D.NODE_AT || {}).forEach((id) => { if (D.NODES[id]) D.NODES[id].at = D.NODE_AT[id]; });
  // 世界地圖：新地點不再畫成「只能看的點」
  if (window.SHL_WORLD && window.SHL_WORLD.GAME_NODE_OF) Object.keys(INFO).forEach((id) => (window.SHL_WORLD.GAME_NODE_OF[INFO[id].pt] = id));

  // ================= 執行期 =================
  const G = () => window.SHL, K = () => window.SHL._k, S = () => window.SHL._k.S;
  const isSite = (id) => !!(D.NODES[id] && D.NODES[id].kind === 'site');
  const tx = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v && v[k] !== undefined ? v[k] : m));
  function X() { const s = S(); if (!s.sites || typeof s.sites !== 'object') s.sites = { got: {}, pole: -1, seen: {} }; return s.sites; }
  function today() { return K().dayOf(S().t); }

  // 路線權重（game.js route() 與 riskBase 用）：被拆的邊照原本那一條算
  function wildW(e) { return e.road ? 0 : e.ww === undefined ? WW : e.ww; }
  function origCount(edges) { return new Set(edges.map((e) => e.orig || e)).size; }

  // 每幾日補一次的採集點（沼底骨層 3 日）：上次採過之後未滿 every 日，今天的上限是 0
  function ptMax(id, p, m) { if (!p.every) return m; const last = X().got[id + ':' + p.id]; return last !== undefined && today() - last < p.every ? 0 : m; }
  if (TM) TM.on('gather.done', (e) => { const W = D.WILDS[e.loc]; const p = W && W.site && W.points.find((q) => q.id === e.pt); if (p && p.every) X().got[e.loc + ':' + p.id] = today(); });

  // 看標竿：當天經過腐骨沼的路段，路險 ×0.9
  if (TM) TM.mod('riskMul', (c) => { const s = window.SHL && S(); if (!s || !s.sites || !c.edges || (c.kind !== 'walk' && c.kind !== 'brief')) return 1; const P = s.sites.pole; if (!P || P.day !== K().dayOf(c.t)) return 1; return c.edges.some((e) => e.a === P.at || e.b === P.at) ? P.mul : 1; });

  // ---------- 過路費（3.5） ----------
  function tollFee(id) {
    const N = D.NODES[id], s = N && N.site && D.SITES[N.site], T = s && s.toll; if (!T || !T.fee) return 0;
    if (T.free && Object.keys(T.free).some((f) => K().repOf(f) >= T.free[f])) return 0;
    if (T.mil && window.SHL_ROUTE && window.SHL_ROUTE.rankOf(T.mil) >= 1) return 0; // DEV-REGION2：在那支軍當兵（營兵以上）免收
    if (T.gang && S().world && S().world.region && S().world.region.crew < 1) return 0; // DEV-BLACK：斷路幫的據點被端了，路障沒人守
    return T.fee * (TM ? TM.modMul('site.toll', { id, gang: !!T.gang }) : 1); // DEV-DARK-b：斷路幫搶地盤，買路錢 ×3（js/black.js）
  }
  // 路線上（不含出發點）的關口：[{ id, fee, check }]
  function tollsOn(edges) { return (edges.stops || []).filter((id) => { const N = D.NODES[id]; return N && N.site && D.SITES[N.site].toll; }).map((id) => ({ id, fee: tollFee(id), check: !!D.SITES[D.NODES[id].site].toll.check })); }
  function tollTotal(edges) { return tollsOn(edges).reduce((a, t) => a + t.fee, 0); }
  function wantedWang() { const w = S().wanted && S().wanted.wang; return !!(w && w.tier >= 1); }
  // travel() 出發前呼叫：回傳 { stop: 改走到這個稅卡就停下 } 或 { event: true } 或 { pay: n }
  function beforeTravel(to, p) {
    const ng = nightGate(p), sx = S().sites; if (sx && sx.night) sx.night = null; // DEV-REGION2-B：夜閉城門（上一趟沒用到的停點作廢）
    if (ng && ng.i === 0) { nightEvent(ng.gate, to); return { event: true }; }
    let ts = tollsOn(p.edges); if (!ts.length && !ng) return null;
    const st = p.edges.stops, chk = ts.find((t) => t.check), w = chk && wantedWang() && window.SHL_LAW ? chk.id : null; // 被通緝：走到稅卡就停下，照城門的盤查流程
    const stop = ng && (!w || st.indexOf(ng.gate) < st.indexOf(w)) ? ng.gate : w; // 夜裡城門關著：走到關口就停下
    if (stop) ts = ts.filter((t) => st.indexOf(t.id) <= st.indexOf(stop));
    const fee = ts.reduce((a, t) => a + t.fee, 0);
    if (S().silver >= fee) { if (ng && stop === ng.gate) X().night = { gate: ng.gate, to }; return fee || stop ? { pay: fee, ts, stop } : null; }
    const first = ts.find((t) => t.fee);
    const nm = D.NODES[first.id].name;
    const T0 = D.SITES[D.NODES[first.id].site].toll, BS = D.BLACK_STR; // DEV-BLACK：斷路幫的路障，硬闖＝打一場
    S().event = { id: 'site', dest: first.id, to, result: null, dyn: { title: nm + '・' + (T0.gang ? '買路錢' : '過路費'), text: tx(T0.ask || '橫木放下來了。稅兵伸手：「過卡 {fee} 兩。」你身上只有 {have} 兩。', { fee, have: S().silver }),
      opts: [T0.gang && BS ? { k: 'force', label: BS.gang.force, note: BS.gang.forceNote } : { k: 'force', label: '硬闖', note: '不給錢衝過去：算逃稅，稅兵會攔下盤查' }, { k: 'back', label: '回頭', note: '不過卡，留在原地' }] } };
    S().scene = 'event';
    return { event: true };
  }
  function paid(r) {
    if (r) r.ts.forEach((t) => { const T = D.SITES[D.NODES[t.id].site].toll; if (T.say && !X().seen[t.id]) { X().seen[t.id] = 1; K().log(T.say); } }); // DEV-REGION2：第一次過這道關，守兵提醒一句
    if (!r || !r.pay) return; S().silver -= r.pay; K().log(tx('過卡繳了過路費 {n} 兩（{at}）。', { n: r.pay, at: r.ts.filter((t) => t.fee).map((t) => D.NODES[t.id].name).join('、') })); }
  // ---------- 夜閉城門（SPEC-REGION2 5.4；DEV-REGION2-B） ----------
  // D.SITES 的 night: { into: 城, from, to: 時（閉門時段）, bribe, lodge: 借宿的地點 }：夜裡從這道關往城裡走，到關口就停下
  function nightShut(Nt, t) { const h = G().minOfDay(t) / 60; return h >= Nt.from || h < Nt.to; }
  function nightGate(p) {
    const s = S(), nodes = [s.loc].concat(p.edges.stops || []);
    for (let i = 0; i < nodes.length - 1; i++) {
      const N = D.NODES[nodes[i]], Nt = N && N.site && D.SITES[N.site] && D.SITES[N.site].night;
      if (!Nt || nodes[i + 1] !== Nt.into || (i === 0 && X().nightOk === s.t)) continue; // nightOk：剛塞過錢
      if (nightShut(Nt, s.t + (i ? G().walkHours(p.edges.slice(0, i)) * 60 : 0))) return { gate: nodes[i], i };
    }
    return null;
  }
  function nightEvent(gate, to) {
    const s = S(), Nt = D.SITES[D.NODES[gate].site].night, L = D.NODES[Nt.lodge];
    s.event = { id: 'site', night: true, dest: gate, to, result: null, dyn: { title: D.NODES[gate].name + '・城門夜閉', text: Nt.text,
      opts: [{ k: 'wait', label: '等到天亮', note: '在關外露宿，' + Nt.to + ' 點開門' },
        { k: 'lodge', label: '去' + L.name + '借宿', note: '走 ' + G().walkHours(G().route(gate, Nt.lodge)) + ' 小時' },
        { k: 'bribe', label: '塞錢給守門', note: Nt.bribe + ' 兩・開側門放你進去', off: s.silver < Nt.bribe }] } };
    s.scene = 'event';
  }
  // game.js arrive()：走到關口時正在閉門，停下來選
  function arrived(id) {
    const n = X().night; if (!n || n.gate !== id) return false;
    X().night = null;
    if (!nightShut(D.SITES[D.NODES[id].site].night, S().t)) return false;
    nightEvent(id, n.to); return true;
  }
  function nightChoose(k, ev) {
    const s = S(), Nt = D.SITES[D.NODES[ev.dest].site].night;
    if (k === 'bribe') { if (s.silver < Nt.bribe) return; s.silver -= Nt.bribe; X().nightOk = s.t; K().log('塞了 ' + Nt.bribe + ' 兩給守門的，側門開了一條縫。'); }
    s.event = null;
    if (k === 'wait') { s.scene = 'wild'; s.dest = ev.to; K().log('城門閉了，你在關外找個牆角等天亮。'); G().campSleep(); return; }
    s.scene = 'map'; s.dest = k === 'lodge' ? Nt.lodge : ev.to; G().travel();
  }

  // ---------- 任何動作都可能遇伏（北坡劫道口；DEV-REGION2-B）：D.SITES 的 raid: { enemy, p }，世界擲骰 ----------
  function raid(id) {
    const s = S(), N = D.NODES[id], R = N && N.site && D.SITES[N.site].raid; if (!R || s.combat || s.dead) return false;
    if (K().wrnd('site-raid:' + id, K().dayOf(s.t), s.t) >= R.p) return false;
    K().log(R.text || '亂石後面撲出人來！', 'bad'); K().startCombat([R.enemy], { type: 'wild', node: id }); return true;
  }
  if (TM) TM.on('gather.done', (e) => raid(e.loc));

  function choose(k) {
    const s = S(), ev = s.event; if (!ev || ev.result) return;
    if (ev.night) return nightChoose(k, ev);
    if (k === 'back') { ev.result = '你轉身回頭。'; ev.after = 'stay'; K().log(ev.result); return; }
    if (k === 'force') {
      // 照逃稅處理：善惡記一筆，再走法紀的盤查（逃稅的罪在盤查裡認了才加通緝）
      const LAW = window.SHL_LAW; s.event = null;
      s.fire = false; s.tarpAt = null;
      K().passTime(G().travelPreview(ev.dest).hours, { exposure: 'outdoor' }); if (s.dead) return;
      s.loc = ev.dest; s.ground = { node: ev.dest, items: [] };
      const T0 = D.SITES[D.NODES[ev.dest].site].toll;
      if (T0.gang) { K().startCombat(['bandit', 'bandit'], { type: 'event', node: ev.dest, then: ev.dest }); return; } // DEV-BLACK：硬闖斷路幫的路障
      if (LAW) { LAW.act('evade_tax', { seen: true, jur: 'wang', loc: ev.dest }); LAW.openCheck(ev.dest, 'wang', [{ id: 'evade_tax' }], { title: D.NODES[ev.dest].name + '・硬闖', then: 'enter' }); }
      else K().enterNode(ev.dest);
    }
  }
  function eventDone(ev) { const s = S(); s.scene = 'map'; s.dest = ev.to || null; }

  // ---------- 地點的「看」動作 ----------
  function acts(id) { const N = D.NODES[id]; return (N && N.site && D.SITES[N.site].acts) || []; }
  function act(k) {
    const s = S(), A = acts(s.loc).find((a) => a.k === k); if (!A || s.scene !== 'wild' || s.dead) return;
    const k0 = K(), nm = D.NODES[s.loc].name;
    if (k === 'nap') { k0.passTime(2, { fat: -20 }); k0.log('在' + nm + '的長凳上歇了兩個小時，疲累 −20。'); return k0.commit(); }
    k0.passTime(0.5, { fat: 1 }); if (s.dead) return k0.commit();
    if (A.text) k0.log(A.text);
    if (k === 'ways') {
      const near = BASE_NODES.filter((n) => G().known(n)).map((n) => ({ n, e: G().route(s.loc, n) })).filter((o) => o.e.length).map((o) => ({ n: o.n, h: G().walkHours(o.e), dir: dirName(D.NODES[s.loc], D.NODES[o.n]) })).sort((a, b) => a.h - b.h).slice(0, 3);
      k0.log('石頭上刻的箭頭：' + near.map((o) => o.dir + '・' + D.NODES[o.n].name + ' ' + o.h + ' 小時').join('；') + '。');
    } else if (k === 'pole') { X().pole = { day: today(), at: A.at, mul: A.mul }; k0.log('照著白布條走，今天往' + D.NODES[A.at].name + '的路好認多了（路險 ×' + A.mul + '）。', 'good'); }
    else if (k === 'tracks') {
      const W = s.world, d = today();
      const town = W.tide ? W.tide.town : null;
      k0.log(town ? '蹄痕新鮮，全朝著' + D.NODES[town].name + '去。獸潮已經到了。' : '蹄痕一層疊一層，都往東。照痕跡的新舊看，下一波大概 ' + Math.max(1, W.next - d) + ' 天後。', town || W.next - d <= 1 ? 'bad' : '');
    } else if (k === 'mist') { k0.log('侵蝕 +' + A.corrupt + '。', 'bad'); window.SHL._debug.addCorrupt(A.corrupt); }
    if (A.codex) window.SHL._debug.addCodex(A.codex, A.label);
    raid(s.loc); // DEV-REGION2-B
    k0.commit();
  }
  function dirName(a, b) { const ang = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI; return ['東', '東南', '南', '西南', '西', '西北', '北', '東北'][((Math.round(ang / 45) % 8) + 8) % 8]; }

  // ---------- DEV-ART2-a 點位整合（SPEC-ART2 3.1、3.6）：只管顯示，路網與時數不動 ----------
  // 類：area 區、gate 關卡、dark 暗路點、town 鎮內（後巷）、spot 小地點（含子場景）。區、關卡、暗路點上輿圖，areaOf 回傳自己；其他回傳所屬的區。
  // 第一次查詢時才算（暗路的邊由 js/black.js 載入時才接上）。
  let AREA = null;
  function areas() {
    if (AREA) return AREA;
    AREA = {};
    const near = (id) => { const N = D.NODES[id]; return BASE_NODES.filter((n) => regOf(n) === regOf(id)).sort((a, b) => dist(N, D.NODES[a]) - dist(N, D.NODES[b]))[0]; };
    const kind = (id) => {
      const N = D.NODES[id], I = INFO[id]; if (!I) return ['area', id];
      const s = D.SITES[I.pt], at = I.attach, own = () => [s.look === 'gate' ? 'gate' : 'area', id];
      if (N.indoor) return ['town', near(id)];                                                     // 後巷：在暗路上也算鎮內（3.2）
      if (s.area === null) return own();                                                           // 資料強制自成一區（第二區的村）
      if (s.area) return ['spot', s.area];
      if ((s.toll && (s.toll.fee || s.toll.gang)) || s.night) return ['gate', id];
      if (at.none) return D.EDGES.some((e) => e.dark && (e.a === id || e.b === id)) ? ['dark', id] : ['spot', near(id)]; // 子場景（墳場、渡口）歸最近的區
      if (at.to && at.h > 1) return own();                                                         // 3.3：末端離錨點超過 1 小時不併
      return ['spot', I.anchor];
    };
    Object.keys(D.NODES).forEach((id) => { const k = kind(id); AREA[id] = { k: k[0], up: k[1] }; });
    Object.keys(AREA).forEach((id) => { let a = AREA[id].up; for (let i = 0; i < 9 && AREA[a] && AREA[a].up !== a; i++) a = AREA[a].up; AREA[id].area = a; if (INFO[id]) INFO[id].area = a; }); // 錨點也是小地點：往上找到區或關卡
    return AREA;
  }
  const areaOf = (id) => (areas()[id] ? areas()[id].area : id);
  const areaKind = (id) => (areas()[id] ? areas()[id].k : null);
  const onMap = (id) => areaOf(id) === id;
  // 區裡的小地點（依 known 篩；鎮內的巷子不算，從街上進）
  const inArea = (aid) => Object.keys(D.NODES).filter((id) => id !== aid && areaOf(id) === aid && areaKind(id) === 'spot' && G().known(id));
  // 輿圖上的顯示位置（原生座標）：node.at 可另外指定，只影響畫在哪；小地點回傳所屬的區
  const posOf = (id) => { const IG = window.SHL_INKGEO; if (IG && IG.on() && D.NODES[id]) return IG.pos(D.NODES[areaOf(id)] ? areaOf(id) : id); const N = D.NODES[areaOf(id)] || D.NODES[id]; return N ? (N.at || [N.x, N.y]) : null; };   // DEV-ART2-f：水墨輿圖用拉開後的顯示座標
  const mapIds = () => Object.keys(D.NODES).filter((id) => onMap(id) && G().known(id));
  const fullName = (id) => { const a = areaOf(id); return D.NODES[id] ? (a !== id && D.NODES[a] ? D.NODES[a].name + '・' : '') + D.NODES[id].name : ''; };
  // Q2 甲：起點、終點與路線經過的點都在同一區＝區內走動（不擲路上事件）
  const areaWalk = (from, edges) => { const a = areaOf(from); return (edges.stops || []).length > 0 && edges.stops.every((n) => areaOf(n) === a); };
  // 地方場景的小地點列（DOM 按鈕 spot-*；這一區本身排第一），點了＝區內走動過去
  function spotHtml(st) {
    const a = areaOf(st.loc), L = inArea(a); if (!L.length) return '';
    return '<div class="spotrow" data-testid="spots">' + [a].concat(L).map((id) => '<button class="btn' + (id === st.loc ? ' dark on' : '') + '" data-a="spot" data-v="' + id + '" data-testid="spot-' + id + '"' + (id === st.loc ? ' aria-current="true"' : '') + '>' + D.NODES[id].name + '</button>').join('') + '</div>';
  }
  // 第 1 段 B2b（只在 ?art=3e）：立體場景裡兩頭都在同一張擺設表（routes）上＝鎮內走過去，不回輿圖、不卸下立體場景（js/ui_local3d.js startWalk 演）
  const inScene = (from, to) => { const L = window.SHL_LOCAL3D, X = L && L._x, C = X && X.E3 && L.on() && X.cur(); return !!(C && C.W.A.routes[from] && C.W.A.routes[to]); };
  // redoA1：66×54 灰窯（?art=3e）的小地點是同一張圖上的實體，點名牌不再改 S.loc（以前會經 travel→enterNode 把 S.scene 改成 'wild'＝換場景、走到舊站位、生成那一處的物件）
  const still = (to) => { const L = window.SHL_LOCAL3D, X = L && L._x, C = X && X.E3 && L.on() && X.cur(); return !!(C && C.W.A.lay66 && C.W.A.routes[to]); };
  function goSpot(id) { const s = S(); if (id === s.loc || areaOf(id) !== areaOf(s.loc) || !G().known(id) || still(id)) return; if (!inScene(s.loc, id)) G().toMap(); G().selectDest(id); G().travel(); }

  // ---------- gdtown（製作人 2026-12-03 15:04）：鎮內入口 ----------
  // 80×96 灰窯把棚戶 GD-12、稅卡 GD-11 畫在鎮上同一張圖裡。在鎮上點那兩處的營地件、小攤、通鋪、看稅卡＝借那個地點的野外情境（scene wild、loc＝那個地點）
  // 跑原本那個動作（規則、數字、亂數一律是原本那條），做完回到鎮上；開著的建築面板、打起來的仗、跳出的事件結束後才回（back，game.js emit 呼叫）。
  // 不走路、不經 enterNode（不記到訪、不擲進場的事）。營火只算在生的那一處：換一處用、或離鎮（travel 本來就熄）就不算數（S.fireAt）。
  let busy = false;
  // stoveC：fac＝這次是鎮上 gd11 灶台（'peng'）／藥爐（'yao'）家具的入口；記在 siteHome，面板開著時合成引擎當設施看（js/craft.js stationsHere）
  function atSite(id, fn, fac) {
    const s = S(), I = INFO[id], home = s.loc;
    if (!I || !I.attach || I.attach.to !== home || s.scene !== 'town' || s.townTab || s.dead || s.combat || s.siteHome) return false;
    if (s.fire && s.fireAt !== id) s.fire = false;
    s.siteHome = fac ? { id, home, fac } : { id, home }; s.scene = 'wild'; s.loc = id; G().nodeState(id);
    busy = true;
    try { fn(G()); } finally { busy = false; if (s.fire) s.fireAt = id; back(); }
    K().save(); K().emit();   // 動作裡的 commit 存的是野外情境；回到鎮上再存一次
    return true;
  }
  function back() {
    if (busy) return true;   // 動作做到一半的 emit：不拉回、也不重畫（atSite 做完自己 emit）
    const s = S(), h = s && s.siteHome; if (!h) return false;
    if (s.loc !== h.id) { s.siteHome = null; return false; }   // 去了別處（地圖、趕路）：不再拉回
    if (s.scene !== 'wild' || s.dead || s.event || s.loot) return false;   // 建築面板、仗、事件還沒完
    if (s.overlay && (s.overlay === 'furnace' || G().craftSkOf(s.overlay))) return false;   // gdtown2：灶台的烹食面板、藥爐面板開著（面板裡放料、煉都照野外那條），關了才回
    s.scene = 'town'; s.loc = h.home; s.siteHome = null; return false;
  }

  // ---------- 畫面：野外畫面多一條建築列與「看」的按鈕（ui.js 呼叫） ----------
  // DEV-REGION2（F13）：瘴氣濃度（0 沒有、1 沼邊、2 深處）；野外畫面標一顆藥丸
  function zhangLv(id) { const SK = window.SHL_SICK_DATA, Z = SK && SK.COND && SK.COND.zhangLv; return (Z && Z[id]) || 0; }
  function zhangHtml(id) { const z = zhangLv(id), T = D.REGION_STR; return z && T ? '<span class="pill hot" style="position:absolute;left:6px;top:40px;z-index:4" data-testid="site-zhang" title="' + T.zhangTip + '">' + T.zhangPill[z] + '</span>' : ''; }
  function wildHtml(st) {
    const id = st.loc; if (!isSite(id)) return zhangHtml(id);
    let h = '';
    Object.keys(D.BUILDINGS).forEach((bid) => {
      const B = D.BUILDINGS[bid]; if (B.place !== id) return;
      const b = B.box || BSLOT[B.slot % BSLOT.length], shut = !G().isOpen(bid, st.t);
      h += '<div class="bld" data-a="tab" data-v="' + bid + '" data-testid="bld-' + bid + '" style="left:' + b[0] + 'px;top:' + b[1] + 'px;width:' + b[2] + 'px;height:' + b[3] + 'px" title="' + B.name + '"><span>' + B.name + (shut ? '<em class="shut">' + D.TIME_STR.closed + '</em>' : '') + '</span></div>';
    });
    const A = acts(id), T = D.SITES[D.NODES[id].site].toll, F = PT[D.NODES[id].pt].faction, z = zhangLv(id);
    if (A.length || T || /^爭/.test(F) || z) {
      h += '<div style="position:absolute;left:6px;top:40px;display:flex;flex-direction:column;gap:4px;z-index:4" data-testid="site-acts">';
      if (z) h += zhangHtml(id).replace('position:absolute;left:6px;top:40px;z-index:4', 'position:static;align-self:flex-start');
      if (/^爭/.test(F)) h += '<span class="pill" style="position:static;align-self:flex-start" data-testid="site-faction">勢力相爭：' + F.replace(/^爭：/, '').replace('/', '／') + '</span>';
      if (T) { const fee = tollFee(id); h += '<span class="pill" style="position:static;align-self:flex-start" data-testid="site-toll">' + T.owner + (T.gang ? '路障・買路錢 ' : '稅卡・過卡 ') + (fee ? fee + ' 兩' : '免收') + '</span>'; }
      A.forEach((a) => (h += '<button class="btn gold" style="align-self:flex-start;height:26px" data-a="siteAct" data-v="' + a.k + '" data-testid="site-' + a.k + '" title="' + a.note + '">' + a.label + '<small style="margin-left:6px;font-weight:400">' + a.note + '</small></button>'));
      h += '</div>';
    }
    return h;
  }

  return { areaOf, areaKind, inArea, onMap, posOf, mapIds, fullName, areaWalk, spotHtml, goSpot, LIST, INFO, PT, SCENE, zhangLv, siteId, blockOf, isSite, wildW, origCount, ptMax, tollFee, tollsOn, tollTotal, beforeTravel, paid, choose, arrived, eventDone, acts, act, atSite, back, wildHtml, splitHours, stubHours, BSLOT, GSLOT };
})();
