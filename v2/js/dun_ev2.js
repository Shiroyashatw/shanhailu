'use strict';
/* V2-8S 地城共用事件層：六大外區的地城各四件事件、各一種陷阱、「這一趟不一樣」、自選加難、單層手繪圖的事件點、行程本的地城紀錄。
 * 事件的格式、面板、擲骰照 dun_events.js；陷阱的數字與流程照 dun_room.js；六支 *_dun.js 只填 gen 的 events、traps（xsEvs、XS_TRAP）與入口選項（xsIn）。
 * 存檔（舊存檔沒有就當場補）：S.xs = { d: { 地城代號: { n 第幾趟, hk 手繪圖這一輪, run 這一趟, st: { 層: { key 這一輪的格局, ev [每間事件的狀態], tr [每個陷阱 0 沒判過／1 沒察覺／2 察覺／3 沒了], room 多出來的小房, xch 多出來的箱子, pud 積水 } } } },
 *                                    rec: { 地城代號: { n 照常, h 加難 }：{ first 首通第幾天, deep 最深, fast 最快幾分 } } }
 *   run = { n, v 這一趟的變化, h 加難, t0, b0 進去時首領已經倒了, win 這一趟打通花幾分, fl { 層: 1 } 這一趟到過 }；S.trip.xs = { 地城代號: [v, h, win] }。
 * 試煉塔（hwx_t*）不在名單裡。 */

/* ---------- 數字 ---------- */
const XSN = {
  HP: 1.35, DMG: 1.2,          // 加難：怪的生命、傷害（菁英是 1.5、1.2，低一點）
  GOLD: 1.5, MAT_P: 0.25,      // 加難：銀兩、每隻多掉一份材料的機會；箱子固定多一份
  TORCH: 0.5,                  // 火把燒得快：每走一刻多燒掉半刻
  ALERT: [2, 5],               // 巡得勤：打倒一隻多幾兩
  BYPASS: [10, 3]              // 看得見的陷阱繞過去：幾分鐘、疲累
};
const XS_TRAP = { bei: 'xs_ice', dong: 'xs_bam', nan: 'xs_fire', nan2: 'xs_gas', kun: 'xs_step', hai: 'xs_zap' };
const XS_MAT = { bei: 'zb_yao', dong: 'ds_salve', nan: 'yzu_ore', nan2: 'zy_copper', kun: 'kl_jadebit', hai: 'qg_spring' };
const XS_EV = {
  bei: ['b_box', 'b_hunter', 'b_snow', 'b_rack'], dong: ['d_bamboo', 'd_lamp', 'd_herb', 'd_basin'], nan: ['n_coal', 'n_fox', 'n_vent', 'n_jar'],
  nan2: ['s_mist', 's_merchant', 's_crate', 's_net'], kun: ['k_wind', 'k_pole', 'k_jade', 'k_bell'], hai: ['h_shell', 'h_pool', 'h_fitter', 'h_wheel']
};
// 這一層放哪一件：同一輪固定，隔壁樓層不重複（五層的下都第五層會回到第一層那件）
const xsEvs = (r, f, sd) => [XS_EV[r][(f + Math.floor(h2(3, sd | 0, 8601) * 4)) % 4]];

/* ---------- 名單：r 哪一區、lay 生成的格局；手繪的四張 ev、tr 是候選格子（每一趟挑一個） ---------- */
const XS_D = {
  bsxd: { r: 'bei', lay: bsxdLayout }, dsxsd: { r: 'dong', lay: sdLayout }, nsatz: { r: 'nan', lay: nsaTzLayout },
  nsbwb: { r: 'nan2', lay: (f) => nsbLayout('wb', f) }, nsbcu: { r: 'nan2', lay: (f) => nsbLayout('cu', f) }, klxd: { r: 'kun', lay: klxdLayout }, hwxw: { r: 'hai', lay: hwwLayout },
  bsxz: { r: 'bei', ev: [[7, 21], [51, 18], [25, 33]], tr: [[28, 31], [12, 22], [48, 19]] }, dsxsf: { r: 'dong', ev: [[8, 18], [44, 14], [46, 22]], tr: [[11, 15], [42, 15]] },
  nsald: { r: 'nan', ev: [[24, 20], [24, 36], [10, 9]], tr: [[22, 20], [29, 35]] }, klxnest: { r: 'kun', ev: [[45, 45], [66, 46], [49, 22]], tr: [[51, 71], [48, 46]] }
};
const XS_MAP = {}; for (const id in XS_D) TP_DUN[id].maps.forEach((m, i) => { XS_MAP[m] = [id, i + 1]; });
const xsHash = (s) => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0; return h; };
const xsSt = () => S.xs || (S.xs = { d: {}, rec: {} });
const xsD = (id) => xsSt().d[id] || (S.xs.d[id] = { n: 0, st: {} });
const xsRun = () => { const m = S && XS_MAP[mapId()]; return (m && S.xs && S.xs.d[m[0]] && S.xs.d[m[0]].run) || null; };
const xsVar = (v) => { const r = xsRun(); return !!r && r.v === v; };
const xsHk = (id) => tpCyc(TP_DUN[id].reset || 7);   // 子神裂口不換輪：事件照七天一輪
let XS_HF = { k: '' };
function xsLay(id, f) {
  const T = XS_D[id]; if (T.lay) return T.lay(f);
  const D = xsD(id); if (D.hk === undefined) D.hk = xsHk(id);
  const k = id + ':' + D.hk + ':' + D.n; if (XS_HF.k === k) return XS_HF;
  const at = (L, s) => K(...L[Math.floor(h2(D.n, xsHash(id), s) * L.length)]);
  return (XS_HF = { k, key: id + ':' + D.hk, w: 1, rooms: [{ x: 0, y: 0, k: 'event', at: at(T.ev, 8602), d: { id: xsEvs(T.r, 1, D.hk)[0] } }], traps: [{ x: 0, y: 0, k: XS_TRAP[T.r], at: at(T.tr, 8603) }] });
}
function xsFS(id, f, F) { const st = xsD(id).st; if (!st[f] || st[f].key !== F.key) st[f] = { key: F.key, ev: [], tr: [] }; return st[f]; }
// 給 dun_events.js 的 devCtx
function xsCtx() {
  const m = XS_MAP[mapId()]; if (!m) return null;
  const [id, f] = m, F = xsLay(id, f), st = xsFS(id, f, F), D = xsD(id);
  return { id, f, F, st, th: {}, thId: XS_D[id].r, deep: false, seed: F.xsd || (F.xsd = xsHash(id + F.key)), c: 0, rs: (rm) => { const i = evRooms(F).indexOf(rm), rs = st.ev[i] || (st.ev[i] = {}); if (!rs.ev) rs.n = D.n; return rs; } };
}

/* ---------- 擺上地圖：事件、陷阱、多一間小房、多一口箱子 ---------- */
// 擺了東西路還通：周圍八格走得過去的連成一段（或整圈都空）
function xsOpen(x, y) {
  if (OB[K(x, y)] || !passable(x, y)) return false;
  const R8 = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]].map(([a, b]) => passable(x + a, y + b));
  if (R8.filter((v, i) => v && !(i & 1)).length < 2) return false;
  let seg = 0; for (let i = 0; i < 8; i++) if (R8[i] && !R8[(i + 7) % 8] && (!(i & 1) || R8[(i + 1) % 8])) seg++;
  return seg <= 1;
}
const xsSpot = (c, L) => { const bx = DOX + c.x * DCW, by = DOY + c.y * DCH_, p = L.find(([a, b]) => xsOpen(bx + a, by + b)); return p ? K(bx + p[0], by + p[1]) : -1; };
const XS_AT = [[2, 2], [5, 2], [2, 4], [5, 4], [3, 2], [3, 4], [6, 3]], XS_AT2 = [[5, 4], [2, 4], [5, 2], [2, 2], [3, 4]];
// 整層找一格：先挑空房；沒有空房就擺在別間房的角落（入口與首領房不算）。回 [第幾間, 格]，真的沒有回 null
function ylSpot(F, L) {
  const at = (c) => c[1] * F.w + c[0], used = new Set([...F.rooms, ...F.traps].map(q => at([q.x, q.y])).concat(F.mons.map(m => at(m.home)), [F.up, F.down, F.boss, F.rest, F.next, F.tag, F.voice].filter(Boolean).map(at)));
  for (const any of [0, 1]) for (let c = 0; c < F.w * F.h; c++) {
    if (F.cell[c] !== '2' || (any ? c === at(F.up) || (F.boss && c === at(F.boss)) : used.has(c))) continue;
    const k = xsSpot({ x: c % F.w, y: (c / F.w) | 0 }, L); if (k > 0) return [c, k];
  }
  return null;
}
// 每一層一定有一件事件、一個陷阱：生成時沒有空房可放（或位置被佔）的，在這裡補上。事件與陷阱用的格子不重複（XS_AT、YL_TR）
const YL_TR = [[4, 2], [4, 4], [3, 3], [5, 3]];
function ylFill(id, F) {
  const move = (q, L) => { const p = ylSpot(F, L); if (p) { q.x = p[0] % F.w; q.y = (p[0] / F.w) | 0; q.at = p[1]; } return !!p; };
  // 格局的 key 最後三段是 種子:第幾輪:層，跟六支 gen 餵給 xsEvs 的一樣
  if (!evRooms(F).length) { const [s, c, f] = F.key.split(':').slice(-3), rm = { k: 'event', done: false, d: { id: xsEvs(XS_D[id].r, +f, +s + +c)[0] } }; if (move(rm, XS_AT)) F.rooms.push(rm); }
  for (const rm of evRooms(F)) if (rm.at < 0) move(rm, XS_AT);
  if (!F.traps.length) { const t = { k: XS_TRAP[XS_D[id].r], found: false, done: false }; if (move(t, YL_TR)) F.traps.push(t); }
  for (const t of F.traps) if (t.at < 0) move(t, YL_TR);
}
const xsCell = (k) => ({ x: Math.floor((k % MW - DOX) / DCW), y: Math.floor((((k / MW) | 0) - DOY) / DCH_) });
function xsBuild(id) {
  const x = xsCtx(), F = x.F, st = x.st, gen = !!XS_D[id].lay;
  if (st.room) xsDig(st.room);
  if (st.xch) OB[st.xch] = O.CHEST;
  if (gen && !F.xsAt) {
    F.xsAt = 1;
    for (const rm of evRooms(F)) rm.at = xsSpot(rm, XS_AT);
    for (const t of F.traps) if (OB[trapK(t)]) t.at = F.cell[t.y * F.w + t.x] === '2' ? xsSpot(t, YL_TR) : -1;   // 路口上已經有別的東西（絆線、假門…）；道上的由 ylFill 挪到房裡
    ylFill(id, F);
  }
  if (id === 'bsxd') for (const c of [...evRooms(F), ...F.traps]) {   // 滑冰房自己有題目：放了事件或陷阱的那間不結冰
    for (let yy = 1; yy <= 5; yy++) for (let xx = 1; xx <= 6; xx++) { const k = K(DOX + c.x * DCW + xx, DOY + c.y * DCH_ + yy); if (GR[k] === G.BSX_SLICK) GR[k] = G.BSX_DFLOOR; }
  }
  if (gen) devPlace(x); else for (const rm of F.rooms) { const rs = x.rs(rm); if (!rs.ev || rs.n === xsD(id).n) devPlace(x); }   // 手繪圖：做過的那件，下一趟換了位置就不再擺
  F.traps.forEach((t, i) => { const k = trapK(t); if (st.tr[i] === 2 && k > 0 && !OB[k]) OB[k] = XT_O[t.k]; });
}
for (const m in XS_MAP) { const M = MAPS[m], b0 = M.build; M.build = function () { const r = b0.apply(this, arguments), c = S.map; S.map = m; try { xsBuild(XS_MAP[m][0]); } finally { S.map = c; } return r; }; }
// 多一間小房：挑一格沒用到的，從隔壁的路開過去；找不到（四周都有東西）回 null
function xsRoomFind(F) {
  const rock = OB[0], L = [], at = (c) => [DOX + (c % F.w) * DCW, DOY + ((c / F.w) | 0) * DCH_];
  for (let c = 0; c < F.w * F.h; c++) {
    if (F.cell[c] !== '0') continue; const x = c % F.w, y = (c / F.w) | 0, [bx, by] = at(c);
    let ok = 1; for (let b = 1; b <= 5; b++) for (let a = 1; a <= 6; a++) if (OB[K(bx + a, by + b)] !== rock) ok = 0;
    if (!ok) continue;
    for (const [dx, dy] of DIRS) {
      const nx = x + dx, ny = y + dy, n = ny * F.w + nx; if (nx < 0 || ny < 0 || nx >= F.w || ny >= F.h || F.cell[n] === '0' || (F.boss && F.boss[0] === nx && F.boss[1] === ny)) continue;
      const P0 = [bx + 4, by + 3], N0 = [at(n)[0] + 4, at(n)[1] + 3]; let q = P0.slice(), hit = 0, good = 1;
      while (q[0] !== N0[0] || q[1] !== N0[1]) { const o = OB[K(...q)]; if (o === rock) { if (hit) good = 0; } else if (o) good = 0; else hit = 1; q = [q[0] + dx, q[1] + dy]; }
      // 道的路口正好是冰門：小房只通那一格，不化開就進不去，不選
      if (good && (hit || !OB[K(...N0)])) L.push([c, dx, dy, bx, by, K(...N0), h2(c, dx * 3 + dy, 8604)]);
    }
  }
  return L.length ? L.sort((a, b) => a[6] - b[6])[0].slice(0, 6) : null;
}
function xsDig([c, dx, dy, bx, by, nk]) {
  const rock = OB[0], g = GR[nk], dig = (x, y) => { const k = K(x, y); if (OB[k] === rock) { OB[k] = 0; GR[k] = g; } };
  for (let y = 2; y <= 4; y++) for (let x = 2; x <= 5; x++) dig(bx + x, by + y);
  for (let n = 0; n < 8; n++) dig(bx + 4 + dx * n, by + 3 + dy * n);
  OB[K(bx + 3, by + 2)] = O.CHEST;
}
// 這一層可能有陷阱的格（手繪圖：每一趟會換的候選都算）
const ylTraps = (x) => { const T = XS_D[x.id]; return T.lay ? x.F.traps.map(trapK).filter(k => k > 0) : T.tr.map(p => K(...p)); };
// 給 elem2.js 的 xnScatter：這幾格與事件旁邊不擺桶
function xsKeep() {
  const x = xsCtx(); if (!x) return []; const T = XS_D[x.id], out = [], pt = (k) => { if (k > 0) out.push(k, k + 1, k - 1, k + MW, k - MW); };
  (T.lay ? evRooms(x.F).map(roomK) : T.ev.map(p => K(...p))).concat(ylTraps(x)).forEach(pt);
  return out;
}

/* ---------- 這一趟不一樣 ---------- */
// t 進門說的那一句、n 行程本上的短名、ok(id, 這一輪第一次進來)
const xsGen = (id) => !!XS_D[id].lay;
const XS_VAR = {
  glow: { n: '石壁發亮', t: '石壁上生了一層會發亮的苔，看得比平常遠一格。' },
  quiet: { n: '特別安靜', t: '裡頭靜得很，那些東西睡得沉，要走很近才會醒。' },
  bare: { n: '機關露了餡', t: '地上的灰剛被風掃過，機關都露出來了。' },
  fog: { n: '霧重', t: '裡頭起了霧，看得比平常近一格。' },
  alert: { n: '巡得勤', t: '那些東西今天特別警醒，遠遠就聽得到你；身上也多帶了幾兩。' },
  torch: { n: '火燒得快', t: '風一直往裡灌，火把和提燈都燒得快。', ok: (id) => TP_DUN[id].dark },
  shift: { n: '換了班次', t: '那些東西換了位置，上次記的路數不管用了。', ok: xsGen },
  water: { n: '水漲了', t: '水漲過，地上東一灘西一灘。踩了會濕，也會導雷。', ok: xsGen },
  room: { n: '多一間小房', t: '牆塌了一角，露出一間以前沒見過的小房。', ok: (id, fresh) => xsGen(id) && fresh },
  rich: { n: '箱子多，怪也多', t: '有人在這裡多藏了一口箱子，守著的東西也多了一群。', ok: (id, fresh) => xsGen(id) && fresh }
};
const XS_FIRST = ['glow', 'quiet', 'bare'];   // 這座地城的第一趟只擲好的：路還不熟
let XS_HARD = 0;
// 入口選項：照常（原本那句）、加難
const xsIn = (label, fn) => [[label, fn], ['加難（怪更硬，東西更多）', () => { XS_HARD = 1; try { return fn(); } finally { XS_HARD = 0; } }]];
function xsStart(id) {
  const D = xsD(id), T = TP_DUN[id], fresh = !(S.maps && S.maps[T.maps[0]]), last = D.run && D.run.v;
  if (!XS_D[id].lay) { const hk = xsHk(id); if (D.hk !== hk) { D.hk = hk; D.st = {}; } const st = D.st[1]; if (st) st.tr = st.tr.map(v => (v === 3 ? 3 : 0)); }
  D.n++;
  const L = (D.n === 1 ? XS_FIRST : Object.keys(XS_VAR)).filter(v => v !== last && (!XS_VAR[v].ok || XS_VAR[v].ok(id, fresh)));
  D.run = { n: D.n, v: window.XS_FORCE || L[Math.floor(h2(D.n, xsHash(id), S.t) * L.length)], h: XS_HARD, t0: S.t, b0: T.boss() ? 1 : 0, win: 0, fl: {} };   // XS_FORCE：測試用
  XS_HARD = 0;
}
const xsFoes = () => S.ents.filter(e => e.k === 'mon' && !e.dead && e.dun);
// 到了一層：這一趟第一次來的話把變化放上去
function xsArrive() {
  const x = xsCtx(), run = xsRun(); if (!run) return;
  if (!run.fl[x.f]) { run.fl[x.f] = 1; xsApply(x, run); }
  for (const e of xsFoes()) xsTough(e, run.h);
  if (run.h) for (const k in S.cont) { const c = S.cont[k]; if (c.xh || !c.items || !c.items.length) continue; c.xh = 1; for (const it of c.items) if (it.id === 'gold') it.n = Math.round(it.n * XSN.GOLD); c.items.push({ id: XS_MAT[x.thId], n: 1 }); }
  if (!run.said) { run.said = 1; log(`這一趟：${XS_VAR[run.v].t}${run.h ? '（加難）' : ''}`, 'sys'); }
}
function xsApply(x, run) {
  const { F, st, f } = x, V = run.v;
  if (V === 'bare') F.traps.forEach((t, i) => { const k = trapK(t); if (!(st.tr[i] >= 2) && k > 0 && !OB[k]) { st.tr[i] = 2; mapSet(k, XT_O[t.k]); } });
  if (V === 'shift') {   // 一群一群輪著換地方，巡邏的路線跟著換
    const gs = {}; for (const e of xsFoes()) if (!e.boss && !e.aw && !FOE[e.mon].nsaStone && e.mon !== 'nsb_barn') (gs[e.grp] = gs[e.grp] || []).push(e);
    const L = Object.values(gs), H = L.map(g => [g[0].hx, g[0].hy, g[0].route]);
    if (L.length > 1) { for (const g of L) for (const e of g) { e.x = -1; e.y = -1; } L.forEach((g, i) => { const [hx, hy, rt] = H[(i + 1) % L.length]; g.forEach((e, j) => { const p = j || entAt(hx, hy) ? freeNear(hx, hy) || [hx, hy] : [hx, hy]; e.x = e.hx = p[0]; e.y = e.hy = p[1]; e._path = null; e.ri = 1; if (rt) e.route = rt; else delete e.route; }); }); }
  }
  if (V === 'water') {
    const R0 = []; for (let c = 0; c < F.w * F.h; c++) if (F.cell[c] === '2' && !(F.up[0] === c % F.w && F.up[1] === ((c / F.w) | 0))) R0.push(c);
    R0.sort((a, b) => h2(a, run.n, 8605) - h2(b, run.n, 8605)); st.pud = [];
    for (const c of R0.slice(0, 5)) { const px = DOX + (c % F.w) * DCW + 3, py = DOY + ((c / F.w) | 0) * DCH_ + 3; for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1], [-1, 0], [2, 1]]) { const k = K(px + a, py + b); if (xnFree(k) && GR[k] !== G.BSX_SLICK) st.pud.push(k); } }
    xsPud();
  }
  if (V === 'room' && !run.did) {
    const r = xsRoomFind(F); run.did = 1; if (!r) return;
    st.room = r; S.cont[K(r[3] + 3, r[4] + 2)] = xsBox(x, 8606); xnSave(() => dunRebuild());
  }
  if (V === 'rich' && !run.did) {
    run.did = 1; const p0 = ylSpot(F, XS_AT2); if (!p0) return; const k = p0[1];
    st.xch = k; mapSet(k, O.CHEST); S.cont[k] = xsBox(x, 8607);
    // 會走動的那一群優先；整層都是石狐、藤壺人的話就照樣多一群（一動不動地守著）
    const go = (i) => !FOE[i].nsaStone && i !== 'nsb_barn', gs = F.mons.filter(q => !q.boss), m = gs.find(q => q.foes.some(go)) || gs[0], ids = !m ? [] : (m.foes.some(go) ? m.foes.filter(go) : m.foes).slice(0, 3);
    for (const i of ids) { const p = freeNear(k % MW, (k / MW) | 0); if (p) dunFoe(i, p, f); }
  }
}
// 多出來的那一口：沒上鎖，銀兩照那一層的表，再一份這一區的材料（裝備照 DCH.eqP）
function xsBox(x, sd) {
  const t = x.F.t1 || {}, sv = t.silver || [8, 14], items = [{ id: 'gold', n: ri(sv[0], sv[1]) + 4 }];
  items.push(t.eq && h2(x.seed, sd, 1) < DCH.eqP ? lootEq(t.eq) : { id: XS_MAT[x.thId], n: 2 });
  return { items, lock: 0, lock0: 0, z: -1, free: 0, holy: 0, evid: 0 };
}
const xnSave = (f) => { f(); xnSync(); };   // 整張重蓋之後 8N 的桶要再擺回去
function xsPud() { const x = xsCtx(); if (x && x.st.pud && xsVar('water')) for (const k of x.st.pud) if (!OB[k] || (ODEF[OB[k]] && !ODEF[OB[k]].b)) EL_PUD.add(k); }
{ const X0 = xnSync; xnSync = function () { const r = X0.apply(this, arguments); if (S) xsPud(); return r; }; }
{ const G0 = gotoMap; gotoMap = function (id) {
  const a = S && XS_MAP[mapId()], b = XS_MAP[id]; if (b && (!a || a[0] !== b[0])) xsStart(b[0]);
  const r = G0.apply(this, arguments); if (b && mapId() === id) { xsArrive(); xsCheck(); } return r;
}; }
// 霧重、石壁發亮：只動看得多遠（照明值本身不變，陷阱與察覺照舊）；資訊列的視野跟著對（下面 lightTags）
let XS_SEE = 0;
{ const L0 = lightVal; lightVal = function () { const v = L0.apply(this, arguments); return !XS_SEE ? v : xsVar('fog') ? Math.max(-1, v - 1) : xsVar('glow') ? v + 1 : v; }; }
{ const D0 = dunSee; dunSee = function () { XS_SEE = 1; try { return D0.apply(this, arguments); } finally { XS_SEE = 0; } }; }
{ const T0 = lightTags; lightTags = function () { const t = T0.apply(this, arguments), d = xsVar('fog') ? -1 : xsVar('glow') ? 1 : 0; return d ? t.replace(/視野 (\d+)/, (m, n) => '視野 ' + Math.max(1, +n + d)) : t; }; }
{ const D0 = dunSense; dunSense = function (e) { const v = D0.apply(this, arguments); return xsVar('quiet') ? Math.max(1, v - 1) : xsVar('alert') ? v + 1 : v; }; }
{ const T0 = lightTick; lightTick = function () {
  if (xsVar('torch')) for (const k of ['torch', 'lantern']) { const l = P.lights && P.lights[k]; if (l) l.until -= 2 * XSN.TORCH; }   // 一刻兩分鐘
  return T0.apply(this, arguments);
}; }

/* ---------- 加難 ---------- */
function xsTough(e, h) {
  if (!!e.xh === !!h) return; const m = h ? XSN.HP : 1 / XSN.HP;
  if (h) e.xh = 1; else delete e.xh;
  e.mhp = Math.round(e.mhp * m); e.hp = Math.max(1, Math.round(e.hp * m)); if (e._hp !== undefined) e._hp = e.hp;
}
{ const S0 = spawnFoe; spawnFoe = function () { const e = S0.apply(this, arguments), r = xsRun(); if (r && r.h) xsTough(e, 1); return e; }; }   // 裡頭才冒出來的（冰裡的人、第一個換的人）
let XS_ATK = null;
{ const F0 = foeAct; foeAct = function (e) { const p = XS_ATK; XS_ATK = e; try { return F0.apply(this, arguments); } finally { XS_ATK = p; } }; }
{ const H0 = hurtMult; hurtMult = function () { return H0.apply(this, arguments) * (XS_ATK && XS_ATK.xh ? XSN.DMG : 1); }; }
KILL_HOOKS.push((e) => {
  if (e.k !== 'mon' || !e.dun) return; const m = XS_MAP[mapId()]; if (!m) return;
  if (xsVar('alert')) e.gold += ri(XSN.ALERT[0], XSN.ALERT[1]);
  if (!e.xh) return; e.gold = Math.round(e.gold * XSN.GOLD); if (e.boss || rnd() < XSN.MAT_P) e.inv.push({ id: XS_MAT[XS_D[m[0]].r], n: e.boss ? 3 : 1 });
});

/* ---------- 紀錄：首通、最深、最快，照常與加難分開；行程本多兩列 ---------- */
function xsCheck() {
  const m = S && XS_MAP[mapId()], run = xsRun(); if (!run || S.over) return;
  const R = xsSt().rec, r = (R[m[0]] = R[m[0]] || {}), q = r[run.h ? 'h' : 'n'] || (r[run.h ? 'h' : 'n'] = { deep: 0 });
  if (q.deep < m[1]) q.deep = m[1];
  if (!run.b0 && !run.win && TP_DUN[m[0]].boss()) {
    run.win = Math.max(1, S.t - run.t0); const f = !q.first, b = !q.fast || run.win < q.fast; if (f) q.first = day(); if (b) q.fast = run.win;
    log(`${TP_DUN[m[0]].n}${run.h ? '（加難）' : ''}：這一趟走通了，花了${tpDur(run.win)}。${f ? '頭一回。' : b ? '比以前都快。' : ''}`, 'good');
  }
  if (S.trip) (S.trip.xs = S.trip.xs || {})[m[0]] = [run.v, run.h, run.win];
}
{ const C0 = tpCheck; tpCheck = function () { const r = C0.apply(this, arguments); if (P) xsCheck(); return r; }; }
function xsTripRows(r) {
  const ids = Object.keys(r.xs || {}).filter(id => TP_DUN[id] && XS_VAR[r.xs[id][0]]); if (!ids.length) return [];
  const one = (q, n) => (q ? `${n}${q.first ? `首通第 ${q.first} 天・最快 ${tpDur(q.fast)}・` : '還沒走通・'}最深第 ${q.deep} 層` : '');
  return [['這一趟', ids.map(id => `${TP_DUN[id].n}：${XS_VAR[r.xs[id][0]].n}${r.xs[id][1] ? '・加難' : ''}${r.xs[id][2] ? '・走通了' : ''}`).join('、')],
    ...ids.map(id => { const q = (S.xs && S.xs.rec[id]) || {}; return ['紀錄・' + TP_DUN[id].n, [one(q.n, '照常：'), one(q.h, '加難：')].filter(Boolean).join('　')]; })];
}

/* ---------- 陷阱：六區各一種 ---------- */
const XT_O = { xs_ice: O.XT_ICE, xs_bam: O.XT_BAM, xs_fire: O.XT_FIRE, xs_gas: O.XT_GAS, xs_step: O.XT_STEP, xs_zap: O.XT_ZAP };
// 欄位同 DUN_TRAPS；el 踩中另外上的元素狀態
Object.assign(TRAPS, {
  xs_ice: { name: '薄冰坑', hpPct: 0.06, fat: 5, el: 'chill' }, xs_bam: { name: '彈竹', hpPct: 0.1, wound: true }, xs_fire: { name: '噴火口', hpPct: 0.05, el: 'burn' },
  xs_gas: { name: '瘴囊', fat: 8, sick: ['zhang', 0.35] }, xs_step: { name: '鬆石階', hpPct: 0.12, wound: true }, xs_zap: { name: '帶電銅片', hpPct: 0.04, el: 'shock' }
});
Object.assign(TRAP_DESC, {
  xs_ice: '一片冰薄得透光，底下是空的，踩上去就掉進冰水裡。', xs_bam: '一根壓彎的青竹扣在石縫裡，碰到就彈起來。', xs_fire: '石縫一圈燒得發白，過一會兒就吐一口火。',
  xs_gas: '一團鼓鼓的菌囊，一碰就噴出瘴氣。', xs_step: '這塊石階底下的土被風掏空了，踩了會翻。', xs_zap: '地上嵌著一片銅，邊上劈啪冒著火星。濕著身子更痛。'
});
{ const T0 = trapSpring; trapSpring = function (kind) {
  const T = TRAPS[kind], r = T0.apply(this, arguments);
  if (T.el && !S.over && P.hp > 0 && !(raceMod(P, 'light') > 0)) elOn(P, T.el, null);   // 羽民踩上去不受傷（race.js）
  return r;
}; }
const xsRange = () => TR.range + (raceMod(P, 'trap') > 0 ? 1 : 0);   // 奇肱人早一格看出來
function xsStepped() {
  if (!S || S.over || P._away || !XS_MAP[mapId()]) return; const { F, st } = xsCtx(), rg = xsRange();
  F.traps.forEach((t, i) => {
    const k = trapK(t), s = st.tr[i] || 0; if (s >= 2 || k < 0) return;
    if (k === K(P.x, P.y)) { st.tr[i] = 3; trapSpring(t.k); return; }
    if (s || OB[k] || !VIS[k] || Math.abs(k % MW - P.x) + Math.abs(((k / MW) | 0) - P.y) > rg) return;
    st.tr[i] = 1;
    if (rnd() < Math.min(TR.detMax, trapDetP() * (auto ? 1 : CAREFUL))) { st.tr[i] = 2; mapSet(k, XT_O[t.k]); gainProf('tanyou', 2); log(dtx(DS.log.spot, { name: TRAPS[t.k].name }), 'good'); UI.stopAuto(); }
  });
}
{ const M0 = mapStepped; mapStepped = function () { const r = M0.apply(this, arguments); xsStepped(); return r; }; }
const xsTrapAt = (k) => { const x = xsCtx(), i = x ? x.F.traps.findIndex(t => trapK(t) === k) : -1; return i < 0 ? null : { st: x.st, i, t: x.F.traps[i] }; };
function xsTrapPrompt(k) {
  const r = xsTrapAt(k); if (!r) return; const T = TRAPS[r.t.k], x = k % MW, y = (k / MW) | 0;
  const done = () => { r.st.tr[r.i] = 3; mapSet(k, 0); }, free = ([a, b]) => passable(a, b) && !entAt(a, b) && !OB[K(a, b)] && !(a === P.x && b === P.y),
    far = [[2 * x - P.x, 2 * y - P.y], ...DIRS.map(([a, b]) => [x + a, y + b])].find(free);   // 正對面；轉角就到另一頭
  UI.choice(T.name, `${TRAP_DESC[r.t.k]}\n拆的時候手一滑就會觸發；貼著邊慢慢繞過去不會。`, [
    [`拆（${DSTP.disarm * DSTEP} 分鐘・成功率 ${Math.round(trapDisP() * 100)}%）`, () => actRing(DSTP.disarm * DSTEP, '拆陷阱', () => {
      if (!dunChannel(DSTP.disarm)) { if (!S.over) log(DS.log.broke, 'bad'); return; }
      done(); gainProf('tanyou', 3);
      if (rnd() < trapDisP()) log(dtx(DS.log.disarm, { name: T.name }), 'good'); else { log(DS.log.disarmFail, 'bad'); trapSpring(r.t.k); }
    })],
    [`繞過去（${XSN.BYPASS[0]} 分鐘）`, far && (() => actRing(XSN.BYPASS[0], '繞過陷阱', () => {
      if (!dunChannel(XSN.BYPASS[0] / DSTEP)) { if (!S.over) log(DS.log.broke, 'bad'); return; }
      if (!free(far)) return log('對面有東西擋著，過不去。', 'bad');
      P.fat = clamp(P.fat + XSN.BYPASS[1], 0, 100); moveEnt(P, far[0], far[1]); dunSee(); log(`你貼著邊，一步一步繞過了${T.name}。`); UI.refresh();
    }))],
    ['硬闖過去（照樣觸發）', () => { done(); trapSpring(r.t.k); if (!S.over) tryMove(x - P.x, y - P.y); }],
    ['先不動']]);
}
for (const t in XT_O) ODEF[XT_O[t]].hint = () => ({ how: '撞上去', act: '拆陷阱', t: '', st: `成功率 ${Math.round(trapDisP() * 100)}%，也可以繞過去`, off: false, need: '' });
{ const D0 = dunObj; dunObj = function (k, o) { if (o && ODEF[o] && ODEF[o].trap && XS_MAP[mapId()]) { xsTrapPrompt(k); return true; } return D0.apply(this, arguments); }; }

/* ---------- 二十四件事件：字 ---------- */
// opts [選項（八字以內）, 小字]；gone 做完就不在原地；結果的字寫在下面 EV 裡
Object.assign(EVS, {
  b_box: { title: '冰裡的小箱', text: '一口小箱凍在牆腳，冰裡透出銅扣的光。', opts: { melt: ['用火烤開', '10 分鐘；裡頭的東西不會壞'], smash: ['敲碎冰塊', '5 分鐘；聲音傳得遠，銀子會崩掉一些'], leave: ['不碰', '冰留在那裡'] } },
  b_hunter: { title: '避風的獵戶', gone: 1, text: '一個獵戶靠著牆搓手，說是自己走進來避風的，等手暖了就回去。', opts: { warm: ['借火給他', '他會講這一層的路'], food: ['分他乾餅', '乾餅 1 個；他用皮子換'], leave: ['點頭走過', '各走各的'] } },
  b_snow: { title: '背風的雪窩', text: '牆角積著一堆乾淨的雪，風吹不到這裡。', opts: { pack: ['拿雪敷傷', '5 分鐘；紮好一處傷，身上會發冷'], rest: ['坐下歇腳', '30 分鐘；疲累 −8，身上會發冷'], leave: ['走過', '不多停留'] } },
  b_rack: { title: '結霜的兵器架', text: '鐵架上結著厚厚的白霜，底下壓著幾捆舊弩矢。', opts: { wrap: ['包布再拿', '用乾淨布條 1 條；手不會傷'], grab: ['徒手去拿', '很快；手會凍著，可能割傷'], leave: ['不碰', '鐵冷得黏手'] } },
  d_bamboo: { title: '倒下的青竹', text: '一根青竹從石縫裡長進來，倒在路邊，竹節還是綠的。', opts: { splint: ['削片綁夾板', '15 分鐘；綁好一處筋骨傷'], cut: ['劈幾節帶走', '15 分鐘；箭竹 3、竹筍 2'], leave: ['跨過去', '不多停留'] } },
  d_lamp: { title: '霧裡的石燈', text: '一座小石燈立在霧裡，燈盞還有半盞油。', opts: { light: ['點亮石燈', '照出這一層的路'], oil: ['倒走燈油', '菜油 1 份'], leave: ['不碰', '讓它立著'] } },
  d_herb: { title: '躲雨的採藥人', gone: 1, text: '一個採藥人坐在石頭上，說是躲雨進來的，雨停就走，路他熟。', opts: { food: ['分他乾餅', '乾餅 1 個；他用草藥換'], ask: ['請他看傷', '10 分鐘；紮好一處傷'], leave: ['不打擾他', '各走各的'] } },
  d_basin: { title: '石槽裡的水', text: '一口石槽接著滴水，水滿到槽邊，清得見底。', opts: { pour: ['推倒石槽', '水流滿地，附近的東西都會濕'], wash: ['洗臉喝水', '10 分鐘；疲累 −6'], leave: ['走過', '不多停留'] } },
  n_coal: { title: '還紅的炭堆', text: '一堆炭還紅著，熱氣燻得人睜不開眼，底下好像埋著東西。', opts: { torch: ['點一支火把', '柴 1；不用火折子'], water: ['潑水澆熄', '水囊的水 1 次；翻出底下的東西'], leave: ['走過', '別燙著了'] } },
  n_fox: { title: '石狐與空碟', text: '一隻小石狐蹲在牆邊，面前一只空碟，碟底壓著幾枚錢。', opts: { offer: ['放一塊乾餅', '乾餅 1 個；下一群怪開場站不穩'], take: ['拿碟底的錢', '銀兩到手，附近會被驚動'], leave: ['走過', '不去碰'] } },
  n_vent: { title: '冒熱氣的石縫', text: '石縫裡一陣一陣冒熱氣，像灶口一樣暖。', opts: { dry: ['烘乾衣服', '10 分鐘；濕和冷都退掉，疲累 −4'], cook: ['烤一塊乾餅', '20 分鐘；乾餅變成烤肉乾糧'], leave: ['走過', '不多停留'] } },
  n_jar: { title: '一排陶罐', text: '牆邊擺著一排封了泥的陶罐，有的輕、有的重。', opts: { open: ['慢慢揭開', '15 分鐘；沒有聲音'], kick: ['一腳踢碎', '很快、拿得多；有聲音，可能割傷'], leave: ['不碰', '說不定有主人'] } },
  s_mist: { title: '冒瘴氣的裂縫', text: '牆縫裡冒著一股黃霧，霧後頭看得到一只錢袋。', opts: { burn: ['用火燒散', '5 分鐘；燒乾淨再伸手'], hold: ['憋氣伸手', '很快；可能染上瘴氣'], leave: ['不碰', '離遠一點'] } },
  s_merchant: { title: '歇腳的行商', gone: 1, text: '一個行商坐在貨箱上歇腳，說喘口氣就走原路出去。', opts: { med: ['買金創藥水', '銀 10 兩；1 瓶'], cloth: ['買乾淨布條', '銀 5 兩；3 條'], leave: ['不買', '各走各的'] } },
  s_crate: { title: '受潮的火藥箱', text: '一口畫了紅圈的木箱泡在水邊，火藥都結成塊了。', opts: { dry: ['烘乾火藥', '15 分鐘；四次裡有一次會燒起來'], wet: ['潑水澆透', '水囊的水 1 次；安全，拆箱上的鐵'], leave: ['不碰', '離火遠一點'] } },
  s_net: { title: '吊著的貨網', text: '一網貨吊在頭頂，繩子繃得緊緊的，風一吹就晃。', opts: { climb: ['爬上去拿', '10 分鐘；看身法，沒抓穩會摔傷'], cut: ['割斷繩子', '很快；掉下來聲音很大，摔壞一些'], leave: ['走過', '別站在底下'] } },
  k_wind: { title: '穿堂的風口', text: '風從石縫裡橫著颳過去，對面的石台上擱著一個布包。', opts: { go: ['頂著風過去', '5 分鐘；看身法，站不穩會摔傷'], wait: ['等風停', '40 分鐘；風小了再過去'], leave: ['不過去', '風太大了'] } },
  k_pole: { title: '引雷的銅柱', text: '一根銅柱頂上劈啪作響，柱腳繞著一圈銅線。', opts: { strike: ['敲響銅柱', '附近的怪都感電；你濕著也會'], strip: ['拆下銅線', '15 分鐘；身上濕的會被電'], leave: ['走過', '離遠一點'] } },
  k_jade: { title: '歇腳的採玉人', gone: 1, text: '一個採玉人靠著牆歇腳，繩索盤在腰上，說歇夠了就爬上去。', opts: { food: ['分他乾餅', '乾餅 1 個；他用玉屑換'], ask: ['問他裡頭的路', '10 分鐘；他說得出這一層'], leave: ['點頭走過', '各走各的'] } },
  k_bell: { title: '懸著的石磬', text: '一片青石磬懸在半空，風一吹就嗡嗡地響。', opts: { soft: ['輕輕敲一下', '追著你的東西會散開'], hard: ['使勁敲響', '附近的怪都站不穩，你也會震傷'], leave: ['走過', '不去碰'] } },
  h_shell: { title: '卡住的空貝殼', text: '一扇空的大貝殼卡在牆縫裡，夾得很緊，裡頭塞著東西。', opts: { heat: ['拿火烤一烤', '10 分鐘；殼會自己鬆開'], pry: ['伸手去掏', '很快；可能夾傷手'], leave: ['不碰', '讓它卡著'] } },
  h_pool: { title: '滲進來的海水', text: '海水從牆縫滲進來，積了一窪，底下有東西反光。', opts: { bail: ['一瓢瓢舀乾', '20 分鐘；身上不會濕，多一把鹽'], wade: ['下水去摸', '5 分鐘；全身會濕'], leave: ['走過', '繞開水窪'] } },
  h_fitter: { title: '挑零件的匠人', gone: 1, text: '一個匠人蹲在地上挑零件，說挑夠一袋就自己上去。', opts: { food: ['分他乾餅', '乾餅 1 個；他用齒輪換'], lamp: ['請他修提燈', '10 分鐘；燈油也替你補滿'], leave: ['不打擾他', '各走各的'] } },
  h_wheel: { title: '還在轉的機括', text: '角落一組齒輪自己轉著，咔咔地響，濺著火星。', opts: { water: ['潑水停住它', '水囊的水 1 次；安靜，拆得完整'], jam: ['拿柴卡住它', '柴 1；會響一聲，零件壞一些'], leave: ['不碰', '別把手伸進去'] } }
});
const XS_LEFT = { b_hunter: '你朝他點點頭，往裡走。', d_herb: '採藥人朝你點點頭。', s_merchant: '行商聳聳肩：「那我再歇一會兒。」', k_jade: '採玉人朝你揮揮手。', h_fitter: '匠人頭也沒抬，嗯了一聲。' };

/* ---------- 二十四件事件：規則 ---------- */
const xsGold = (x, rm, a, b) => { const n = a + Math.floor(devRoll(x, rm, 's') * (b - a + 1)); P.gold += n; return `銀 ${n} 兩`; };
const xsLoose = () => wnArr().find(w => !w.b && w.k !== 'inner'), xsBone = () => wnArr().find(w => !w.b && w.k === 'bone');
const xsBind = (w) => { w.b = 1; wnWrapDone(); return wnName(w); };
const xsHurt = (pct, by) => { const n = Math.max(1, Math.round(maxHp() * pct)); P.hp -= n; UI.float(P.x, P.y, '-' + n, '#ff7a6b'); UI.flash(P); if (P.hp <= 0) playerDie(by); return n; };
const xsEat = (id) => takeItems(id || 'bread', 1);
const xsJump = (x, rm) => devRoll(x, rm, 'jump') < clamp(0.5 + (attrVal('shen') - 10) * 0.05, 0.05, 0.95);   // 同 dun_events.js 的斷橋
const xsNear = (r) => xsFoes().filter(e => mdist(e, P) <= r);
// 選項要的東西：fire 點著的火把或提燈、skin 水囊裡有水、wound／bone 沒紮的傷、hurt；其他是 [物品代號, 幾個]；gold:n 銀兩
const XS_NEED = {
  fire: [() => xnTorch(), '沒有點著的火'], skin: [() => countItem('waterskin') > 0 && exSkin() > 0, '沒有水囊或沒水了'], wound: [() => !!xsLoose(), '沒有要紮的傷'], bone: [() => !!xsBone(), '沒有筋骨傷'],
  bread: [() => countItem('bread') > 0, '沒有乾餅'], wood: [() => countItem('wood') > 0, '沒有柴'], strip: [() => countItem('wn_strip') > 0, '沒有乾淨布條'], lantern: [() => countItem('lantern') > 0, '沒有提燈'],
  g10: [() => P.gold >= 10, '銀兩不夠'], g5: [() => P.gold >= 5, '銀兩不夠']
};
// need { 選項: 要什麼 }、t { 選項: 花幾個 5 分鐘 }、run { 選項(x, rm) → 結果的字、或 [字, 顏色, 樣子]；回 null＝倒下了 }
function xsEvDef(id, need, t, run) {
  EV[id] = { opts: Object.keys(EVS[id].opts), off: (o) => !!need[o] && !XS_NEED[need[o]][0](), lack: (o) => XS_NEED[need[o]][1],
    do(o, x, rm) {
      if (o === 'leave') return { t: XS_LEFT[id] || '你沒有停下來。', keep: 1 };
      if (t[o] && !dunChannel(t[o])) return null;
      const r = run[o](x, rm); if (S.over || r === null) return null; UI.refresh();
      return Array.isArray(r) ? { t: r[0], c: r[1], v: r[2] } : { t: r, c: 'good' };
    } };
}
xsEvDef('b_box', { melt: 'fire' }, { melt: 2, smash: 1 }, {
  melt: (x, rm) => `冰一滴一滴化開。箱裡有${xsGold(x, rm, 12, 20)}、${devAdd('zb_yao', 1)}。`,
  smash: (x, rm) => { const g = xsGold(x, rm, 6, 11); devChase(12); return [`冰碎了一地，你撿回${g}。遠處有東西被吵醒了。`, 'bad']; }
});
xsEvDef('b_hunter', { warm: 'fire', food: 'bread' }, { warm: 1 }, {
  warm: () => { devMap(); return '他湊著火暖了手，在地上畫出這一層的路，拍拍雪走了。'; },
  food: () => { xsEat(); return `他掰著乾餅笑了，塞給你${devAdd('hide', 1)}，轉身往外走。`; }
});
xsEvDef('b_snow', { pack: 'wound' }, { pack: 1, rest: 6 }, {
  pack: () => { const n = xsBind(xsLoose()); elOn(P, 'chill', null); return `雪敷上去，血止住了，你順手把${n}紮好。手腳有點冷。`; },
  rest: () => { P.fat = clamp(P.fat - 8, 0, 100); elOn(P, 'chill', null); return '你縮在雪窩裡歇了一會兒（疲累 −8），起身時打了個哆嗦。'; }
});
xsEvDef('b_rack', { wrap: 'strip' }, { wrap: 1 }, {
  wrap: () => { xsEat('wn_strip'); return `你隔著布把弩矢抽出來：${devAdd('zb_bolt', 8)}、${devAdd('ore_fe', 1)}。`; },
  grab: (x, rm) => { const g = devAdd('zb_bolt', 8); elOn(P, 'chill', null); if (devRoll(x, rm, 'cut') < 0.5) { wnAdd('cut', 1, '結霜的鐵架', 1); return [`你拿到${g}，手掌被鐵架黏掉一塊皮。`, 'bad']; } return `你拿到${g}，手指凍得發麻。`; }
});
xsEvDef('d_bamboo', { splint: 'bone' }, { splint: 3, cut: 3 }, {
  splint: () => `竹片剛好貼著骨頭。你把${xsBind(xsBone())}綁上了夾板。`,
  cut: () => `你劈下幾節，又在根上挖到嫩的：${devAdd('ds_bamboo', 3)}、${devAdd('dsx_sun', 2)}。`
});
xsEvDef('d_lamp', { light: 'fire' }, { light: 1 }, {
  light: () => { devMap(); return ['石燈亮起來，光在霧裡一圈圈散開，這一層的路都看清了。', 'good', 2]; },
  oil: () => `你把燈盞裡的油倒進瓶子：${devAdd(DLT.lantern.oil, 1)}。`
});
xsEvDef('d_herb', { food: 'bread', ask: 'wound' }, { ask: 2 }, {
  food: () => { xsEat(); return `他接過乾餅，從簍子裡抓給你${devAdd('ds_herb', 2)}、${devAdd('herb_zx', 2)}，揹起簍子走了。`; },
  ask: () => `他看了看傷，嚼碎草藥敷上，替你把${xsBind(xsLoose())}紮好了，揹起簍子走了。`
});
xsEvDef('d_basin', {}, { wash: 2 }, {
  pour: () => { const L = xsNear(12); for (const e of L) elOn(e, 'wet', P, { quiet: 1 }); return `石槽翻倒，水沿著地縫流出去。${L.length ? `附近 ${L.length} 個東西都濕了，正怕雷。` : '附近沒有東西。'}`; },
  wash: () => { P.fat = clamp(P.fat - 6, 0, 100); return ['水冰涼，你洗了把臉，喝了兩口，精神好多了（疲累 −6）。', 'good', 2]; }
});
xsEvDef('n_coal', { torch: 'wood', water: 'skin' }, { water: 1 }, {
  torch: () => { xsEat('wood'); lightAdd('torch', DLT.torch.add, DLT.torch.steps * DSTEP); return ['你把柴伸進炭裡，火苗一下竄上來。火把點著了。', 'good', 2]; },
  water: (x, rm) => { exSpend('waterskin'); return `「嗤」的一聲，白氣散開。炭底下埋著${xsGold(x, rm, 9, 15)}、${devAdd('yzu_coal', 2)}。`; }
});
xsEvDef('n_fox', { offer: 'bread' }, {}, {
  offer: () => { xsEat(); S.flags.devBless = 1; return ['你把乾餅擺在碟上。石狐的眼睛好像亮了一下。', 'good', 1]; },
  take: (x, rm) => { const g = xsGold(x, rm, 8, 14); devChase(12); return [`你拿走碟底的${g}。牆後響起一陣輕輕的腳步聲。`, 'bad', 2]; }
});
xsEvDef('n_vent', { cook: 'bread' }, { dry: 2, cook: 4 }, {
  dry: () => { elOff(P, 'wet'); elOff(P, 'chill'); P.cold = Math.max(0, (P.cold || 0) - 40); P.fat = clamp(P.fat - 4, 0, 100); return '你把衣服攤開烘乾，手腳都暖了（疲累 −4）。'; },
  cook: () => { xsEat(); return `乾餅夾著肉末烤得焦香：${devAdd('ration', 1)}。`; }
});
xsEvDef('n_jar', {}, { open: 3 }, {
  open: (x, rm) => `你一罐一罐揭開泥封，找到${xsGold(x, rm, 8, 14)}、${devAdd('nsa_huojiao', 2)}。`,
  kick: (x, rm) => { const g = `${xsGold(x, rm, 8, 14)}、${devAdd('nsa_huojiao', 2)}、${devAdd('yzu_sulfur', 2)}`; devChase(12); const c = devRoll(x, rm, 'cut') < 0.4; if (c) wnAdd('cut', 1, '陶片', 1); return [`罐子碎了一地，你撿起${g}。${c ? '陶片割破了你的腿，' : ''}聲音傳得老遠。`, 'bad']; }
});
xsEvDef('s_mist', { burn: 'fire' }, { burn: 1 }, {
  burn: (x, rm) => `黃霧碰到火，呼地燒掉了。你拿出錢袋：${xsGold(x, rm, 10, 17)}。`,
  hold: (x, rm) => { const g = xsGold(x, rm, 10, 17), s = sickCatch('zhang', 0.35, 'trap'); return [`你憋著氣把錢袋撈出來：${g}。${s ? '還是吸進了一口，頭有點暈。' : ''}`, s ? 'bad' : 'good']; }
});
xsEvDef('s_merchant', { med: 'g10', cloth: 'g5' }, {}, {
  med: () => { P.gold -= 10; return `行商收了 10 兩，遞給你${devAdd('pot_hp', 1)}，挑起貨箱往外走。`; },
  cloth: () => { P.gold -= 5; return `行商收了 5 兩，抽給你${devAdd('wn_strip', 3)}，挑起貨箱往外走。`; }
});
xsEvDef('s_crate', { dry: 'fire', wet: 'skin' }, { dry: 3, wet: 1 }, {
  dry: (x, rm) => { if (devRoll(x, rm, 'boom') < 0.25) { const n = xsHurt(0.08, '燒起來的火藥'); if (P.hp <= 0) return null; elOn(P, 'burn', null); devChase(12); return [`火星濺進箱裡，「轟」地燒起來（生命 −${n}）。附近都聽見了。`, 'bad']; } return `你一塊一塊烘乾，包好${devAdd('yzu_powder', 1)}。`; },
  wet: () => { exSpend('waterskin'); return `火藥化成一灘黑水，點不著了。你拆下箱上的鐵：${devAdd('ore_fe', 2)}。`; }
});
xsEvDef('s_net', {}, { climb: 2 }, {
  climb: (x, rm) => { if (!xsJump(x, rm) && !xiLight('你手一滑，翅膀一拍又攀了回去。')) { const n = xsHurt(0.06, '摔下來'); if (P.hp <= 0) return null; wnAdd('bone', 1, '貨網', 1); return [`你手一滑摔了下來（生命 −${n}），貨網也晃遠了。`, 'bad']; } return `你攀著繩子把貨解下來：${devAdd('zy_copper', 1)}、${xsGold(x, rm, 8, 13)}。`; },
  cut: (x, rm) => { const g = xsGold(x, rm, 6, 10); devChase(12); return [`貨網「砰」地砸在地上，摔壞了一半，剩${g}。附近都聽見了。`, 'bad']; }
});
xsEvDef('k_wind', {}, { go: 1, wait: 8 }, {
  go: (x, rm) => { if (!xsJump(x, rm) && !xiLight('風把你掀起來，你張開翅膀，順著風落在石台上。')) { const n = xsHurt(0.08, '被風颳倒'); if (P.hp <= 0) return null; wnAdd('bone', 1, '風口', 1); return [`一陣橫風把你颳倒在石頭上（生命 −${n}），布包也吹走了。`, 'bad']; } return `你低著頭一步步頂過去，打開布包：${devAdd('kl_jadebit', 2)}、${xsGold(x, rm, 6, 10)}。`; },
  wait: (x, rm) => `你靠牆等到風停，走過去打開布包：${devAdd('kl_jadebit', 2)}、${xsGold(x, rm, 6, 10)}。`
});
xsEvDef('k_pole', {}, { strip: 3 }, {
  strike: () => { const L = xsNear(10), w = elHas(P, 'wet'); for (const e of L) elOn(e, 'shock', P); if (w) elOn(P, 'shock', null); if (P.hp <= 0) return null; return [`銅柱「當」地一響，雷沿著地竄出去。${L.length ? `附近 ${L.length} 個東西都感了電。` : '附近沒有東西。'}${w ? '你身上濕著，也被電得一麻。' : ''}`, w ? 'bad' : 'good']; },
  strip: () => { const w = elHas(P, 'wet'), g = devAdd('ore_cu', 3); if (w) elOn(P, 'shock', null); if (P.hp <= 0) return null; return [`你把銅線一圈一圈拆下來：${g}。${w ? '手是濕的，被電得一麻。' : ''}`, w ? 'bad' : 'good', 2]; }
});
xsEvDef('k_jade', { food: 'bread' }, { ask: 2 }, {
  food: () => { xsEat(); return `他掰開乾餅，抓了一把給你：${devAdd('kl_jadebit', 2)}。他收好繩索，往上爬走了。`; },
  ask: () => { devMap(); return '他拿玉屑在地上畫了這一層的路，收好繩索，往上爬走了。'; }
});
xsEvDef('k_bell', {}, {}, {
  soft: () => { let n = 0; for (const e of xsNear(20)) if (e.aw && !e.boss) { e.aw = 0; e.ret = 1; e._path = null; n++; } return `磬聲一圈一圈散開，很輕。${n ? `追著你的 ${n} 個東西停下來，慢慢走回去了。` : '四周都靜了下來。'}`; },
  hard: () => { const L = xsNear(10); for (const e of L) { e.aw = 1; e.lost = 0; stagger(e); } wnAdd('inner', 1, '石磬', 1); return [`「嗡——」整座石室都在抖。${L.length ? `附近 ${L.length} 個東西站都站不穩，` : ''}你胸口也是一悶。`, 'bad']; }
});
xsEvDef('h_shell', { heat: 'fire' }, { heat: 2 }, {
  heat: (x, rm) => `殼烤得發燙，「啪」地鬆開了。裡頭是${xsGold(x, rm, 12, 19)}。`,
  pry: (x, rm) => { const g = xsGold(x, rm, 12, 19); if (devRoll(x, rm, 'nip') < 0.5) { wnAdd('bone', 1, '大貝殼', 1); return [`你掏出${g}，殼一合，夾住了手。`, 'bad']; } return `你把手伸進去，掏出${g}。`; }
});
xsEvDef('h_pool', { bail: 'skin' }, { bail: 4, wade: 1 }, {
  bail: (x, rm) => `你一瓢一瓢舀乾，撿起${xsGold(x, rm, 9, 15)}，又刮下一把鹽：${devAdd('zy_salt', 2)}。`,
  wade: (x, rm) => { const g = xsGold(x, rm, 9, 15); elOn(P, 'wet', null); return `你踩進水裡摸了一陣，撈起${g}。全身都濕透了。`; }
});
xsEvDef('h_fitter', { food: 'bread', lamp: 'lantern' }, { lamp: 2 }, {
  food: () => { xsEat(); return `他把乾餅叼在嘴裡，從袋裡挑了${devAdd('qg_gear', 2)}給你，揹起袋子上去了。`; },
  lamp: () => { const L = P.lights && P.lights.lantern; P.lamp = DLT.lantern.steps * DSTEP; if (L && L.until > S.t) lightAdd('lantern', DLT.lantern.add, P.lamp); return '他拆開提燈擦了擦，補滿了油，揹起袋子上去了。'; }
});
xsEvDef('h_wheel', { water: 'skin', jam: 'wood' }, { water: 2, jam: 1 }, {
  water: () => { exSpend('waterskin'); return `水一潑，火星滅了，齒輪慢慢停下來。你拆下${devAdd('qg_gear', 2)}、${devAdd('qg_spring', 1)}。`; },
  jam: () => { xsEat('wood'); const g = devAdd('qg_gear', 1); devChase(10); return [`「咔」的一聲，柴斷了，齒輪也停了。你拆下${g}，附近有東西動了動。`, 'bad']; }
});
Object.values(XS_EV).flat().forEach((id, i) => { const o = O.XE_BASE + i; EV_OBJ[id] = o; EV_OBJS.add(o); ODEF[o].hint = evHint; });
