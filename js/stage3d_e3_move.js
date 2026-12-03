/* 《山海錄》v2 大關②（只在 ?art=3e、66×54 佈局；&lay=44 舊版面回歸模式不生效）：點地移動＋WASD＋目的地／意圖標記＋互動目標＋確認條。
 * 依據：ALIGN-v2 §14 ②-4／②-5、uiux.md §9.2.1／9.2.2／9.2.4／9.7／9.10（2026-12-02）。
 * ・尋路：八向 A*，斜走成本 1.414；不切牆角＝斜走時兩個相鄰的正交格都要可走（canStep，WASD 與點地共用同一個函式）。
 * ・格：鎮上照佈局 occupancy（. 與 s）＋高度規則（js/stage3d_e3.js pass）；鐵鋪室內照室內 JSON 的可站格與門格（js/stage3d_e3_shop.js standable）。兩者同一張全域格。
 * ・主角 0.22 秒／格（斜 ×1.414），動畫每幀 110 ms（4 幀＝2 格）；移動不經遮罩（M8）。NPC 是移動障礙：每 ≤250 ms 或下一格被佔時重算，被擋 >1.0 s 停下寫「被擋住了」。
 * ・取消：右鍵地板、Esc、再點地板、點別的目標、鍵盤移動；最後一次輸入贏。選單開著時：點地只關選單；WASD 第一下只關選單、按住 150 ms 後才走。 */
'use strict';

(function () {
  const L3 = window.SHL_LOCAL3D, X = L3 && L3._x, SD = window.SHL_STAGE3D_DATA, S3 = window.SHL_STAGE3D;
  if (!X || !X.E3 || !SD || !SD.AREA.huiyao.lay66 || !X.v2) return;
  const CFG = X.v2.CFG, A = SD.AREA.huiyao, [OX, OZ] = A.gO, G = () => window.SHL, K = () => window.SHL && window.SHL._k, now = () => performance.now();
  const E = () => L3._e3, SHP = () => L3._shop, CL = () => X.v2.clock;
  const key = (c, r) => c + ',' + r, cx = (c) => c - OX + 0.5, cz = (r) => r - OZ + 0.5, cellOf = (x, z) => [Math.floor(x + OX), Math.floor(z + OZ)];
  const fmt = (t, o) => String(t).replace(/\{(\w+)\}/g, (m, k) => (o[k] === undefined ? m : o[k]));
  const C3 = () => { const C = X.cur(); return C && C.W && C.W.a === 'huiyao' && C.W.A.lay66 && C.C.town !== undefined ? C : null; };
  const px = (v) => Math.round(v) + 'px';

  // ================== 格與尋路 ==================
  const townOk = (c, r) => !!E() && E().walkable(c, r);
  const roomOk = (c, r) => !!SHP() && !!SHP().standable && SHP().standable(c, r);
  const okCell = (c, r) => townOk(c, r) || roomOk(c, r);
  // 鎮格↔室內格（鐵鋪外牆在外框四條邊線上）：只有版面檔的門（cell_inside↔cell_front）過得去；redoA1 前這裡一律放行＝穿牆
  const DOORS = (A.lay44.buildings || []).filter((b) => b.roof_lift).map((b) => [b.door.cell_inside, b.door.cell_front]);
  const isDoor = (a, b) => DOORS.some(([i, f]) => (i[0] === a[0] && i[1] === a[1] && f[0] === b[0] && f[1] === b[1]) || (i[0] === b[0] && i[1] === b[1] && f[0] === a[0] && f[1] === a[1]));
  const passable = (a, b) => { const ta = townOk(a[0], a[1]), tb = townOk(b[0], b[1]); return ta && tb ? E().pass(a, b) : (ta && roomOk(b[0], b[1])) || (tb && roomOk(a[0], a[1])) ? isDoor(a, b) : true; };
  let DYN = new Set(), HARD = new Set(); const EXTRA = new Set();   // DYN：這一刻有人站的格（點地選站位用）；HARD：其中真的擋路的（守衛、敵對、店裡的人、測試障礙）
  const freeOk = (c, r) => okCell(c, r) && !HARD.has(key(c, r));
  const goalOk = (c, r) => okCell(c, r) && !DYN.has(key(c, r));
  // 能不能從 a 走一步 (dx, dz)：斜走要兩個相鄰的正交格都可走（不切牆角）——點地 A* 與 WASD 共用
  function canStep(a, dx, dz, ok) {
    ok = ok || okCell; const b = [a[0] + dx, a[1] + dz];
    if (!ok(b[0], b[1]) || !passable(a, b)) return false;
    if (dx && dz) { const p = [a[0] + dx, a[1]], q = [a[0], a[1] + dz]; if (!ok(p[0], p[1]) || !ok(q[0], q[1]) || !passable(a, p) || !passable(a, q) || !passable(p, b) || !passable(q, b)) return false; }
    return true;
  }
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  const stepCost = (dx, dz) => (dx && dz ? CFG.move.diagCost : 1);
  // 八向 A*：goals 一串格；ok 可換（動態障礙）；回傳含起點的格列，或 null
  function astar(from, goals, ok, maxCost) {
    ok = ok || okCell; if (!goals.length) return null;
    const GS = new Set(goals.map((q) => key(q[0], q[1]))), D2 = CFG.move.diagCost - 1;
    const h = (c, r) => goals.reduce((m, q) => { const dx = Math.abs(q[0] - c), dz = Math.abs(q[1] - r); return Math.min(m, Math.max(dx, dz) + D2 * Math.min(dx, dz)); }, 1e9);
    const g = new Map([[key(from[0], from[1]), 0]]), prev = new Map([[key(from[0], from[1]), null]]), open = [[h(from[0], from[1]), 0, from[0], from[1]]];
    let seq = 0; const closed = new Set();
    while (open.length) {
      let bi = 0; for (let i = 1; i < open.length; i++) { const a = open[i], b = open[bi]; if (a[0] < b[0] - 1e-9 || (Math.abs(a[0] - b[0]) < 1e-9 && a[1] < b[1])) bi = i; }
      const [, , c, r] = open[bi]; open.splice(bi, 1); const k = key(c, r); if (closed.has(k)) continue; closed.add(k);
      if (GS.has(k)) { const out = []; for (let q = [c, r]; q; q = prev.get(key(q[0], q[1]))) out.unshift(q); return out; }
      DIRS.forEach(([dx, dz]) => {
        const n = [c + dx, r + dz], nk = key(n[0], n[1]); if (closed.has(nk) || !canStep([c, r], dx, dz, ok)) return;
        const ng = g.get(k) + stepCost(dx, dz); if (maxCost !== undefined && ng > maxCost + 1e-9) return;
        if (!g.has(nk) || ng < g.get(nk) - 1e-9) { g.set(nk, ng); prev.set(nk, [c, r]); open.push([ng + h(n[0], n[1]), ++seq, n[0], n[1]]); }
      });
    }
    return null;
  }
  const pathLen = (P) => { let L = 0; for (let i = 1; i < P.length; i++) L += stepCost(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return L; };
  // redoA1 第 5 項：只有畫得出來的人才算擋路（在場景裡、可見、有圖：人那一批畫的 figI 或自己有貼圖）；沒有圖的不算、不留碰撞
  const drawn = (W, m) => !!(m && m.visible && m.parent && m.position.y > -10 && ((W.figI && W.figI.list.includes(m)) || (m.material && m.material.map)));
  // redoA2 (c)（A5）：一般路人、鎮民不擋路（js 下面 shove：推開或換位）；守衛（巡邏的兵）、敵對的人（data-hostile）照舊擋路
  const firm = (e) => e.classList.contains('patrol') || e.hasAttribute('data-hostile');
  function people(C) {
    const out = [];
    C.el.querySelectorAll('.fig[data-a=street], .walker').forEach((e) => { const m = e._m3 || e._w3; if (drawn(C.W, m)) out.push({ m, firm: firm(e) }); });
    TESTP.forEach((q) => out.push(q));
    return out;
  }
  function dynCells(C) {
    const out = new Set(); HARD = new Set();
    const add = (m, hard) => { const q = cellOf(m.position.x, m.position.z), k = key(q[0], q[1]); out.add(k); if (hard) HARD.add(k); };
    people(C).forEach((q) => add(q.m, q.firm));
    if (SHP() && SHP().figs && SHP().state().open) SHP().figs().forEach((f) => { const m = SHP().fig(f.id); if (drawn(C.W, m)) add(m, true); });   // 鐵鋪裡的人：只有掀頂（看得到）時才擋路
    EXTRA.forEach((k) => { out.add(k); HARD.add(k); });   // 測試用的額外障礙
    return out;
  }
  // 推開或換位：人離主角 <SH.r 就往主角前進方向的側邊讓到 SH.r 外（先讓人原本在的那一側，讓不開換另一側），兩側都不行就退到主角背後（換位）；
  //   讓的位置要在鎮上可走格、不是擋路格、離別人 ≥SH.gap、跟原本那格相鄰而且走得過去（不穿牆、不進屋）。主角走遠了慢慢回原本的路線。偏移記在立牌的 userData.push（js/stage3d_folk.js walker、js/ui_local3d.js seat 會加上）
  const SH = { r: 0.75, gap: 0.45, out: 7, back: 1.2 };
  function shove(C, dt) {
    const P = posOf(C.W), f0 = Math.hypot(ST.dir[0], ST.dir[1]) || 1, f = [ST.dir[0] / f0, ST.dir[1] / f0], all = people(C); let moved = false;
    const at = (q) => { const o = q.m.userData.push || [0, 0]; return [q.m.position.x - o[0], q.m.position.z - o[1]]; };
    all.forEach((q) => {
      if (q.firm) return;
      const m = q.m, o = m.userData.push || [0, 0], b = at(q), cur = [b[0] + o[0], b[1] + o[1]], d = [cur[0] - P[0], cur[1] - P[1]], dist = Math.hypot(d[0], d[1]);
      const ok = (t) => { const c0 = cellOf(cur[0], cur[1]), c1 = cellOf(t[0], t[1]); if (!townOk(c1[0], c1[1]) || HARD.has(key(c1[0], c1[1])) || Math.abs(c1[0] - c0[0]) > 1 || Math.abs(c1[1] - c0[1]) > 1) return false;
        if ((c1[0] !== c0[0] || c1[1] !== c0[1]) && townOk(c0[0], c0[1]) && !canStep(c0, c1[0] - c0[0], c1[1] - c0[1], townOk)) return false;
        return all.every((w) => w === q || Math.hypot(w.m.position.x - t[0], w.m.position.z - t[1]) >= SH.gap); };
      let goal = null, rate = SH.out;
      if (dist < SH.r) {
        const a = d[0] * f[0] + d[1] * f[1], sd = Math.sign(f[0] * d[1] - f[1] * d[0]) || 1, n = [-f[1] * sd, f[0] * sd];
        const swap = [P[0] - f[0] * SH.r, P[1] - f[1] * SH.r];
        goal = [[P[0] + f[0] * a + n[0] * SH.r, P[1] + f[1] * a + n[1] * SH.r], [P[0] + f[0] * a - n[0] * SH.r, P[1] + f[1] * a - n[1] * SH.r], swap].find(ok);
        if (goal) { const how = goal === swap ? 'swap' : 'push'; if (m.userData.how !== how) m.userData.shoved = (m.userData.shoved || 0) + 1; m.userData.how = how; }
      } else if ((o[0] || o[1]) && Math.hypot(b[0] - P[0], b[1] - P[1]) >= SH.r + 0.25) { goal = b; rate = SH.back; }
      if (!goal) return;
      const g = [goal[0] - cur[0], goal[1] - cur[1]], L = Math.hypot(g[0], g[1]), st = Math.min(L, rate * dt); if (L < 1e-4) { if (goal === b) m.userData.push = [0, 0]; return; }
      const t = [cur[0] + g[0] / L * st, cur[1] + g[1] / L * st]; if (goal === b && !ok(t)) return;
      m.userData.push = [t[0] - b[0], t[1] - b[1]]; m.position.x = t[0]; m.position.z = t[1]; moved = true;
    });
    if (moved) X.touch();
    return moved;
  }
  const pcCell = (W) => cellOf(W.pc.position.x, W.pc.position.z);
  // 點這格最後會站在哪：可走且沒人＝這格；被佔（M3）＝最近的空鄰格；都不行＝null。點地與 hover 菱形共用（P1 答覆 4）
  function standCell(cell, fresh) {
    const C = C3(); if (!C || !cell || !okCell(cell[0], cell[1])) return null;
    if (fresh !== false) DYN = dynCells(C);
    if (!DYN.has(key(cell[0], cell[1]))) return cell;
    return DIRS.map(([dx, dz]) => [cell[0] + dx, cell[1] + dz]).filter((q) => goalOk(q[0], q[1])).sort((a, b) => Math.hypot(a[0] - cell[0], a[1] - cell[1]) - Math.hypot(b[0] - cell[0], b[1] - cell[1]))[0] || null;
  }

  // ================== 標記層（目的地菱形、意圖標籤、不可達閃、互動目標、E 鍵提示） ==================
  let LAY = null;
  function ensure(C) {
    if (LAY && LAY.parentNode === C.el) return LAY;
    LAY = document.createElement('div'); LAY.className = 'e3m'; LAY.setAttribute('data-testid', 'e3m');
    LAY.innerHTML = '<svg class="e3m-sv" width="796" height="520"><polygon class="e3m-dest-o" data-testid="e3m-dest-o" points=""/><polygon class="e3m-dest" data-testid="e3m-dest" points=""/><polygon class="e3m-bad" data-testid="e3m-bad" points=""/></svg>' +
      '<div class="e3m-lab" data-testid="e3m-lab"></div><div class="e3m-kt" data-testid="e3m-kt"></div><div class="e3m-ekey" data-testid="e3m-ekey">E</div>';
    C.el.appendChild(LAY); return LAY;
  }
  function cellPoly(C, c, r) { const y = X.hAt(C.W, cx(c), cz(r)); return [[c - OX, r - OZ], [c - OX + 1, r - OZ], [c - OX + 1, r - OZ + 1], [c - OX, r - OZ + 1]].map((q) => X.scr(C.W, q[0], y, q[1])); }
  const ptsOf = (P) => P.map((q) => q[0].toFixed(1) + ',' + q[1].toFixed(1)).join(' ');
  const MK = { dest: null, intent: null, voidUntil: 0, bad: null, badUntil: 0, fadeUntil: 0 };
  function drawMarks() {
    const C = C3(); if (!C) return; const L = ensure(C), d = L.querySelector('.e3m-dest'), dO = L.querySelector('.e3m-dest-o'), lab = L.querySelector('.e3m-lab'), b = L.querySelector('.e3m-bad'), t = now();
    if (MK.dest && (MK.fadeUntil === 0 || t < MK.fadeUntil)) {
      const P = cellPoly(C, MK.dest[0], MK.dest[1]); [d, dO].forEach((e) => { e.setAttribute('points', ptsOf(P)); e.style.display = ''; e.classList.toggle('fade', MK.fadeUntil > 0 && MK.fadeUntil - t <= CFG.pathing.markerFadeMs + 1); });   // 只在最後 150 ms 淡出（voidDest 的灰標記留 1.5 s）   // dO：3 px 暗外環（§9.2.2）
      d.classList.toggle('void', t < MK.voidUntil); d.dataset.cell = MK.dest.join(',');
      if (MK.intent) { lab.style.display = 'block'; lab.textContent = (MK.intent.danger ? '⚠ ' : '') + MK.intent.text; lab.classList.toggle('danger', !!MK.intent.danger); lab.classList.toggle('void', t < MK.voidUntil); const xs = P.map((q) => q[0]), ys = P.map((q) => q[1]); lab.style.left = px((Math.min(...xs) + Math.max(...xs)) / 2 - lab.offsetWidth / 2); lab.style.top = px(Math.min(...ys) - lab.offsetHeight - 6); }
      else lab.style.display = 'none';
    } else { d.style.display = 'none'; dO.style.display = 'none'; d.dataset.cell = ''; lab.style.display = 'none'; if (MK.fadeUntil && t >= MK.fadeUntil) { MK.dest = null; MK.intent = null; MK.fadeUntil = 0; } }
    if (MK.bad && t < MK.badUntil) { b.setAttribute('points', ptsOf(cellPoly(C, MK.bad[0], MK.bad[1]))); b.style.display = ''; } else { b.style.display = 'none'; MK.bad = null; }
    drawKT(C);
  }
  function setDest(cell, intent) { MK.dest = cell; MK.intent = intent || null; MK.fadeUntil = 0; MK.voidUntil = 0; drawMarks(); }
  function clearDest() { MK.dest = null; MK.intent = null; MK.fadeUntil = 0; drawMarks(); }
  function fadeDest() { if (MK.dest) { MK.fadeUntil = now() + CFG.pathing.markerFadeMs; setTimeout(drawMarks, CFG.pathing.markerFadeMs + 10); } drawMarks(); }
  // 條件改變：轉灰、換原因字、1.5 s 後移除、不執行
  function voidDest(why) { if (!MK.dest) return; MK.intent = { text: why }; MK.voidUntil = now() + 1500; MK.fadeUntil = now() + 1500; drawMarks(); setTimeout(drawMarks, 1500 - CFG.pathing.markerFadeMs); setTimeout(drawMarks, 1520); }
  function note(t, cls) { const k = K(); if (k) { k.log(t, cls); k.emit(); } }
  function unreach(cell) {
    MK.bad = cell; MK.badUntil = now() + CFG.pathing.unreachFlashMs; drawMarks(); setTimeout(drawMarks, CFG.pathing.unreachFlashMs + 10);
    const H = document.documentElement; H.classList.add('e3-blocked'); clearTimeout(ST.curT); ST.curT = setTimeout(() => H.classList.remove('e3-blocked'), CFG.pathing.unreachFlashMs);   // 游標 cursor-blocked（掛在 html：重畫不會洗掉）
    ST.unreach++; note(CFG.txt.unreach);
  }

  // ================== 主角移動（redoA1：子格連續移動、可斜走、撞到就沿牆滑；0.22 s／格＝每秒 4.55 格，斜走同速） ==================
  // 身體＝半徑 RAD 的方框：中心換格要過 canStep（NPC 佔格、崖、牆、門只開一格），身體四角蓋到的鄰格要從中心格走得過去（不切牆角）
  const RAD = 0.25, SUB = 0.2, speed = () => 1 / CFG.move.secPerCell;
  const CORN = [[-RAD, -RAD], [RAD, -RAD], [-RAD, RAD], [RAD, RAD]];
  function fits(x, z, from, was) {   // was：移動前的位置——原本就壓到的格不再擋（被擠進牆邊時還能退出來）
    const c = cellOf(x, z), bad = !okCell(from[0], from[1]);   // bad：站在不可走格上（瞬移、舊站位）＝先讓他走出來
    if (c[0] !== from[0] || c[1] !== from[1]) { if (Math.abs(c[0] - from[0]) > 1 || Math.abs(c[1] - from[1]) > 1 || !canStep(from, c[0] - from[0], c[1] - from[1], freeOk)) return false; }
    else if (!bad && !okCell(c[0], c[1])) return false;
    if (bad) return true;
    const old = was ? CORN.map(([ex, ez]) => key(...cellOf(was[0] + ex, was[1] + ez))) : [];
    for (const [ex, ez] of CORN) { const q = cellOf(x + ex, z + ez), dx = q[0] - c[0], dz = q[1] - c[1]; if ((dx || dz) && !canStep(c, dx, dz) && !old.includes(key(q[0], q[1]))) return false; }
    return true;
  }
  // 從 p 往 (vx, vz) 推 dt 秒；整步過不去就只走過得去的那一軸（滑牆）；nudge＝鍵盤直推卡在門框邊時往格心靠（進一格寬的門）
  function slide(p, vx, vz, dt, nudge) {
    const n = Math.max(1, Math.ceil(Math.hypot(vx, vz) * dt / SUB)), sx = vx * dt / n, sz = vz * dt / n; let x = p[0], z = p[1];
    for (let i = 0; i < n; i++) {
      const f = cellOf(x, z), w = [x, z];
      if (fits(x + sx, z + sz, f, w)) { x += sx; z += sz; continue; }
      if (sx && fits(x + sx, z, f, w)) { x += sx; continue; }
      if (sz && fits(x, z + sz, f, w)) { z += sz; continue; }
      if (!nudge) break;
      const ax = Math.abs(sx) > Math.abs(sz), d = ax ? Math.sign(sx) : Math.sign(sz), g = ax ? cz(f[1]) - z : cx(f[0]) - x, st = Math.min(Math.abs(g), Math.hypot(sx, sz));
      if (st < 1e-4 || !canStep(f, ax ? d : 0, ax ? 0 : d, freeOk)) break;
      if (ax) z += Math.sign(g) * st; else x += Math.sign(g) * st;
    }
    return [x, z];
  }
  // 直線 a→b 身體一路放得下（點地路徑拉直用）
  function clearLine(a, b) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / 0.1)); let f = cellOf(a[0], a[1]); for (let i = 1; i <= n; i++) { const x = a[0] + (b[0] - a[0]) * i / n, z = a[1] + (b[1] - a[1]) * i / n; if (!fits(x, z, f, i === 1 ? a : null)) return false; f = cellOf(x, z); } return true; }
  // 格路徑 → 轉折點：從身上看得到的最遠一個格心直接走過去（不再一格一格停）
  function waypoints(p, path) { const P = path.slice(1).map((q) => [cx(q[0]), cz(q[1])]), out = []; let a = p, i = 0; while (i < P.length) { let j = P.length - 1; while (j > i && !clearLine(a, P[j])) j--; out.push(P[j]); a = P[j]; i = j + 1; } return out; }
  // MV：{ path（格）, wp（轉折點）, i（下一個轉折點）, goals, then, kind: 'click'|'key', lock（G2 自動走：輸入鎖定、世界 1×）, plan（上次規劃時間）, blockT }
  const TESTP = [], TPOOL = [];
  let MV = null; const ST = { last: now(), dir: [0, 1], dist: 0, unreach: 0, blocked: 0, keyStartAt: 0, moveStartAt: 0 };
  const moving = () => !!MV;
  function cancel(quiet) { const m = MV; MV = null; if (!quiet) clearDest(); if (m && m.onCancel) m.onCancel(); if (m) idlePose(); }
  function idlePose() { const C = C3(); if (!C) return; const p = C.W.pc.position; X.pcPose(p.x, p.z, ST.dir[0], ST.dir[1], null, 0); }
  const posOf = (W) => [W.pc.position.x, W.pc.position.z];
  // goTo：走到 goals 任一格；o.then（到了做）、o.intent（意圖標記標籤）、o.dest（菱形標在哪格；預設路徑終點）、o.lock、o.kind、o.path（指定格路徑）
  function goTo(goals, o) {
    o = o || {}; const C = C3(); if (!C) return null;
    if (MV) { const m = MV; MV = null; if (m.onCancel) m.onCancel(); }
    DYN = dynCells(C);
    const from = pcCell(C.W), gs = o.path ? [o.path[o.path.length - 1]] : goals.filter((q) => okCell(q[0], q[1]));
    const path = o.path || astar(from, gs.filter((q) => goalOk(q[0], q[1])), freeOk) || astar(from, gs);
    if (!path) return null;
    MV = { path, wp: o.lock ? path.slice(1).map((q) => [cx(q[0]), cz(q[1])]) : waypoints(posOf(C.W), path), i: 0, goals: gs, then: o.then, onCancel: o.onCancel, kind: o.kind || 'click', lock: !!o.lock, plan: now(), blockT: 0 };
    if (path.length > 1 || o.path) MV.wp.length || MV.wp.push([cx(path[path.length - 1][0]), cz(path[path.length - 1][1])]);
    const dest = o.dest || path[path.length - 1];
    if (o.marker !== false) setDest(dest, o.intent); else clearDest();
    if (!MV.wp.length) { arrive(); return path; }
    ST.moveStartAt = now(); X.redraw();
    return path;
  }
  function arrive() {
    const m = MV; MV = null; idlePose(); fadeDest();
    const k = K(); if (m && m.then) m.then(); else if (k) k.emit();
  }
  function face(vx, vz) { const l = Math.hypot(vx, vz) || 1, q = (v) => (Math.abs(v / l) > 0.38 ? Math.sign(v) : 0); const d = [q(vx), q(vz)]; if (d[0] || d[1]) ST.dir = d; }
  function put(C, p, dt0) { const W = C.W, d = Math.hypot(p[0] - W.pc.position.x, p[1] - W.pc.position.z); ST.dist += d; ST.speed = dt0 > 0 ? d / dt0 : 0; ST.track && ST.track.push([now(), p[0], p[1]]); X.pcPose(p[0], p[1], ST.dir[0], ST.dir[1], ST.dist, dt0); return d; }
  function frame(t) {
    const dt0 = Math.min(0.25, (t - ST.last) / 1000); ST.last = t;   // 無顯卡掉幀時照現實時間走（上限 0.25 s，免得分頁切回來一步跳很遠）
    const C = C3(); if (!C) return false;
    if (C.S.scene === 'town' && E().occ(...pcCell(C.W)) === 't') { const m = MV; MV = null; clearDest(); if (m && m.onCancel) m.onCancel('toll'); G().toMap(); return false; }   // layout80：踩到稅卡橫木格（74,85–87）＝唯一換場景處，去世界地圖
    TESTP.forEach((q) => { if (q.v && (q.t -= dt0) > 0) { q.m.position.x += q.v[0] * dt0; q.m.position.z += q.v[1] * dt0; } });   // 測試用的路人：等速走 t 秒
    if (!MV || MV.kind === 'key') { if (keyMove(C, dt0)) { shove(C, dt0); drawMarks(); return true; } drawMarksMaybe(t); return shove(C, dt0) || TESTP.length > 0; }
    const sc = MV.lock ? 1 : CL().scale();
    if (sc === 0) return false;   // 暫停中不走
    let left = dt0 * sc; const p0 = posOf(C.W); let p = p0;
    if (!MV.lock) {   // M4：每 ≤250 ms 或前面的格被佔時重算
      DYN = dynCells(C);
      if (t - MV.plan >= CFG.pathing.replanMs || !clearLine(p, MV.wp[MV.i])) {
        MV.plan = t; const P = astar(pcCell(C.W), MV.goals.filter((q) => goalOk(q[0], q[1])), freeOk);
        if (P && P.length > 1) { MV.path = P; MV.wp = waypoints(p, P); MV.i = 0; }
      }
    }
    while (MV && left > 1e-6 && MV.i < MV.wp.length) {   // 走完一段剩下的時間帶到下一段（不因轉折點停）
      const w = MV.wp[MV.i], dx = w[0] - p[0], dz = w[1] - p[1], L = Math.hypot(dx, dz), go = Math.min(L, left * speed());
      if (L < 1e-4) { MV.i++; continue; }
      face(dx, dz); const q = slide(p, dx / L * speed(), dz / L * speed(), go / speed(), false); left -= go / speed();
      if (Math.hypot(q[0] - p[0], q[1] - p[1]) < go * 0.5) { p = q; break; }   // 被擋：留在這裡
      p = q; if (Math.hypot(w[0] - p[0], w[1] - p[1]) < 1e-3) { p = w; MV.i++; }
    }
    const d = put(C, p, dt0); shove(C, dt0);
    if (MV.i >= MV.wp.length) { arrive(); drawMarks(); return true; }
    if (d < dt0 * sc * speed() * 0.3) {   // 卡住（NPC 擋路）＞1.0 s：停下、寫「被擋住了」
      MV.blockT += dt0 * 1000;
      if (MV.blockT > CFG.pathing.blockedMs) { ST.blocked++; const m = MV; MV = null; idlePose(); clearDest(); note(CFG.txt.blocked); if (m.onCancel) m.onCancel('blocked'); }
    } else MV.blockT = 0;
    drawMarks(); return true;
  }
  let lastMk = 0; function drawMarksMaybe(t) { if (t - lastMk > 66) { lastMk = t; drawMarks(); } }
  X.onFrame.push(frame);

  // ================== 點地（M1／M3／M5／M7） ==================
  function closeMenus() { const S = SHP(); if (S && S.closeMenu) S.closeMenu(); document.querySelectorAll('.o3menu').forEach((m) => m.remove()); }
  const menuOpen = () => !!document.querySelector('.o3menu, .e3s-menu');
  const blockedUI = () => !!(CL().why().some((w) => w !== 'key') || document.querySelector('.e3m-confirm') || (G2 && G2()));
  // 地板按下：右鍵＝取消路徑；左鍵：選單開著＝只關選單；可走格＝規劃走過去（被佔＝最近空鄰格）；不可走＝不可達回饋
  function floorDown(ev, cell) {
    const C = C3(); if (!C) return false;
    if (G2 && G2()) return true;
    if (ev.button === 2) { cancel(); return true; }
    if (menuOpen()) { closeMenus(); return true; }
    if (blockedUI()) return true;   // M9：面板、戰鬥、對話開著
    if (!cell || !okCell(cell[0], cell[1])) { unreach(cell || pcCell(C.W)); cancel(); return true; }
    const g = standCell(cell);
    if (!g || !goTo([g], { dest: g })) { unreach(cell); cancel(); }
    return true;
  }

  // ================== M2：按下前 150 ms 規則（剛闖進游標下的人不搶點擊） ==================
  const DW = { x: -1, y: -1, since: new Map() };
  const PERSON = '.fig[data-a=street], .e3s-npc, .o3w, [data-o3k=npc]';
  function dwellScan() {
    if (DW.x < 0) return; const t = now(), hit = new Set();
    document.elementsFromPoint(DW.x, DW.y).forEach((e) => { const p = e.closest && e.closest(PERSON); if (p) hit.add(p); });
    hit.forEach((p) => { if (!DW.since.has(p)) DW.since.set(p, t); });
    Array.from(DW.since.keys()).forEach((p) => { if (!hit.has(p)) DW.since.delete(p); });
  }
  document.addEventListener('pointermove', (ev) => { DW.x = ev.clientX; DW.y = ev.clientY; dwellScan(); }, true);
  setInterval(dwellScan, CFG.pathing.dwellRecalcMs);   // 游標靜止也每 ≤100 ms 重算（人走進走出）
  const dwelled = (p) => DW.since.has(p) && now() - DW.since.get(p) >= CFG.pathing.dwellMs;
  window.addEventListener('pointerdown', (ev) => {
    const C = C3(); if (!C || !C.el.contains(ev.target) || ev._e3m) return;
    if (G2 && G2() && !ev.target.closest('.e3m-g2')) { ev.preventDefault(); ev.stopImmediatePropagation(); return; }   // G2：只接 G2 的選項
    const p = ev.target.closest && ev.target.closest(PERSON);
    if (!p || dwelled(p)) return;
    // 沒停滿 150 ms：落到下面那一層（貨、架、地板）
    const under = document.elementsFromPoint(ev.clientX, ev.clientY).find((e) => !(e.closest && e.closest(PERSON)) && e.closest && e.closest('.e3s-good, .e3s-furn, .e3s-floor, .e3-walk, [data-testid=stage3d]'));
    ev.preventDefault(); ev.stopImmediatePropagation(); ST.dwellSkip = (ST.dwellSkip || 0) + 1;
    if (!under) return;
    const q = new PointerEvent('pointerdown', { bubbles: true, cancelable: true, clientX: ev.clientX, clientY: ev.clientY, button: ev.button, buttons: ev.buttons }); q._e3m = 1;
    if (under.closest('[data-testid=stage3d]') && !under.closest('.e3s-good, .e3s-furn, .e3s-floor')) { const r = C.el.querySelector('[data-testid=stage3d]').getBoundingClientRect(); floorDown(ev, E().screenCell(ev.clientX - r.left, ev.clientY - r.top)); return; }
    under.dispatchEvent(q);
  }, true);
  // 走路中點別的東西（人、門、建築）＝取消路徑（最後一次輸入贏）
  window.addEventListener('click', (ev) => { const C = C3(); if (!C || !MV || MV.lock) return; if (ev.target.closest && ev.target.closest('.lc3 [data-o3], .lc3 .bld, .lc3 .fig')) cancel(); }, true);

  // ================== WASD（9.7 W1–W7、9.10） ==================
  const KM = CFG.KEYMAP, held = new Map();   // key → 按下時間
  let gate = 0;   // 選單開著時按下的那一次：按住 menuHoldMs 後才開始走（gate＝按下時間；0＝沒擋）
  const dirKey = (k) => (KM.up.includes(k) ? 'up' : KM.down.includes(k) ? 'down' : KM.left.includes(k) ? 'left' : KM.right.includes(k) ? 'right' : null);
  const isArrow = (k) => k.indexOf('arrow') === 0;
  function screenBasis(C) {
    const T = X.T(), m = C.W.cam.matrixWorld, r = new T.Vector3().setFromMatrixColumn(m, 0), f = new T.Vector3().setFromMatrixColumn(m, 2).negate();
    const up = [f.x, f.z], rt = [r.x, r.z], n = (v) => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; };
    return { up: n(up), rt: n(rt) };
  }
  function heldDir(C) {
    let u = 0, r = 0; held.forEach((t, k) => { const d = dirKey(k); if (d === 'up') u++; if (d === 'down') u--; if (d === 'right') r++; if (d === 'left') r--; });
    if (!u && !r) return null;
    const B = screenBasis(C), v = [B.up[0] * u + B.rt[0] * r, B.up[1] * u + B.rt[1] * r], a = Math.atan2(v[1], v[0]), k = Math.round(a / (Math.PI / 4));
    const d = [Math.round(Math.cos(k * Math.PI / 4)), Math.round(Math.sin(k * Math.PI / 4))];
    return { d, v };
  }
  function keyBlocked() {
    const S = G() && G().state; if (!S) return true;
    return !!(S.overlay || S.combat || S.event || S.townTab || CL().pauseKey() || (G2 && G2()) || document.querySelector('.e3m-confirm') || (L3._hint && L3._hint.p1open && L3._hint.p1open()));
  }
  // 按住方向鍵：每一幀照螢幕方向連續走（不吸格、不逐格停）；放開就停在原地
  function keyMove(C, dt0) {
    if (!held.size || keyBlocked() || (gate && now() - gate < CFG.move.menuHoldMs)) { if (MV && MV.kind === 'key') { MV = null; idlePose(); } return false; }
    const h = heldDir(C); if (!h) { if (MV) { MV = null; idlePose(); } return false; }
    const sc = CL().scale(); if (!MV) MV = { kind: 'key', path: [], wp: [], i: 0, goals: [] };
    if (sc === 0) return false;
    DYN = dynCells(C); ST.dir = h.d;
    const l = Math.hypot(h.v[0], h.v[1]) || 1, p = posOf(C.W), q = slide(p, h.v[0] / l * speed(), h.v[1] / l * speed(), dt0 * sc, true);
    if (put(C, q, dt0) > 0 && !ST.firstStepAt) ST.firstStepAt = now();
    return true;
  }
  window.addEventListener('keydown', (e) => {
    const C = C3(); if (!C || (e.target && e.target.closest && e.target.closest('input,textarea,select'))) return;
    const k = (e.key || '').toLowerCase(), d = dirKey(k);
    if (G2 && G2()) return;   // G2：由 G2 的處理器吃鍵
    if (d) {
      if (menuOpen()) { if (isArrow(k)) return; if (!e.repeat) { closeMenus(); gate = now(); held.set(k, now()); } e.preventDefault(); return; }   // 選單開著：方向鍵只導覽；WASD 第一下只關選單
      if (keyBlocked()) return;
      e.preventDefault(); if (e.repeat && held.has(k)) return;
      held.set(k, now()); ST.keyStartAt = now(); ST.keyEvAt = e.timeStamp; ST.firstStepAt = 0;   // keyEvAt：瀏覽器收到按鍵的時間（W7 量測從這裡起算）
      if (MV && MV.kind !== 'key') { if (MV.lock) return; const m = MV; MV = null; clearDest(); if (m.onCancel) m.onCancel(); }   // 點地中按 W：同一幀清路徑與標記，從原地接著用鍵盤走
      if (!MV) MV = { kind: 'key', path: [], wp: [], i: 0, goals: [] };
      return;
    }
    if (keyBlocked() || menuOpen()) return;
    if (KM.interact.includes(k)) { e.preventDefault(); interact(C, false); }
    else if (KM.menu.includes(k)) { e.preventDefault(); interact(C, true); }
    else if (KM.cycle.includes(k) && KT.list.length > 1) { e.preventDefault(); KT.pick = (KT.pick + 1) % KT.list.length; drawKT(C, true); }
    else if (k === 'escape' && MV && !MV.lock) { cancel(); }
  }, true);
  window.addEventListener('keyup', (e) => { const k = (e.key || '').toLowerCase(); held.delete(k); if (!held.size) gate = 0; });
  window.addEventListener('blur', () => { held.clear(); gate = 0; });

  // ================== 互動目標（W4）＋E／F（W5） ==================
  const KT = { list: [], pick: 0, cur: null };
  const PRI = { person: 0, goods: 1, shelf: 2, door: 3 };
  function candidates(C) {
    const W = C.W, c = pcCell(W), out = [], near = (q) => Math.max(Math.abs(q[0] - c[0]), Math.abs(q[1] - c[1])) <= 1 && !(q[0] === c[0] && q[1] === c[1]);
    const S = SHP(), inShop = S && S.state && S.state().open;
    if (inShop) {
      S.figs().forEach((f) => { const m = S.fig(f.id), q = cellOf(m.position.x, m.position.z); if (near(q)) out.push({ kind: 'person', id: f.id, cell: q, el: C.el.querySelector('[data-testid="shopnpc-' + f.id + '"]') }); });
      S.data.goods.forEach((g) => { const sh = (S.goods().find((x) => x.id === g.id) || {}).shown; if (sh && (near(g.cell_grid) || (S.pick ? S.pick(g.id) : g.pick_cells_grid).some((q) => q[0] === c[0] && q[1] === c[1]))) out.push({ kind: 'goods', id: g.id, cell: g.cell_grid, el: C.el.querySelector('[data-testid="good-' + g.id + '"]') }); });
    } else {
      C.el.querySelectorAll('.fig[data-a=street]').forEach((e) => { const m = e._m3; if (!m || !m.visible) return; const q = cellOf(m.position.x, m.position.z); if (near(q)) out.push({ kind: 'person', id: e.getAttribute('data-v'), cell: q, el: e }); });
      (A.lay44.buildings || []).forEach((b) => { const f = b.door.cell_front, dc = b.door.cell_inside; if ((f[0] === c[0] && f[1] === c[1]) || near(dc)) { const e = C.el.querySelector('[data-testid="bld-' + b.id + '"]'); if (e) out.push({ kind: 'door', id: b.id, cell: dc, el: e }); } });
    }
    const f = [c[0] + ST.dir[0], c[1] + ST.dir[1]];
    out.forEach((o) => { o.face = o.cell[0] === f[0] && o.cell[1] === f[1] ? 0 : 1; o.d = Math.hypot(o.cell[0] - c[0], o.cell[1] - c[1]); o.ang = Math.atan2(o.cell[1] - c[1], o.cell[0] - c[0]); });
    return out.sort((a, b) => a.face - b.face || a.d - b.d || PRI[a.kind] - PRI[b.kind]);
  }
  function drawKT(C, keepPick) {
    const L = LAY; if (!L) return; const kt = L.querySelector('.e3m-kt'), ek = L.querySelector('.e3m-ekey');
    const list = keepPick ? KT.list : candidates(C);
    if (!keepPick) { const id = KT.cur && KT.cur.kind + KT.cur.id; KT.list = list.slice(); if (KT.cycled) KT.list.sort((a, b) => a.ang - b.ang); const i = KT.list.findIndex((o) => o.kind + o.id === id); KT.pick = KT.cycled && i >= 0 ? i : 0; }
    else KT.cycled = true;
    const o = KT.cur = KT.list[KT.pick] || null;
    if (!o || !o.el || MV) { kt.style.display = 'none'; ek.style.display = 'none'; kt.dataset.v = ''; return; }
    const er = C.el.getBoundingClientRect(), r = o.el.getBoundingClientRect();
    kt.style.display = 'block'; kt.className = 'e3m-kt ' + o.kind; kt.dataset.v = o.kind + ':' + o.id; X.box(kt, r.left - er.left, r.top - er.top, r.width, r.height);
    // R3：E 小牌放在目標上方 4 px；上緣 <8 或碰到名牌／地標牌（間距 <4）＝翻到目標框下方
    ek.style.display = 'block'; const ew = ek.offsetWidth, eh = ek.offsetHeight, ex = Math.max(8, Math.min(788 - ew, r.left - er.left + r.width / 2 - ew / 2));
    let ey = r.top - er.top - eh - 4; const tags = Array.from(C.el.querySelectorAll('.bld > span, [data-a=spot], .fig[data-a=street] > span')).map((e) => e.getBoundingClientRect()).filter((q) => q.width).map((q) => ({ x: q.left - er.left, y: q.top - er.top, w: q.width, h: q.height }));
    const near = (y) => tags.some((q) => ex < q.x + q.w + 4 && q.x < ex + ew + 4 && y < q.y + q.h + 4 && q.y < y + eh + 4);
    if (ey < 8 || near(ey)) ey = r.bottom - er.top + 4;
    ek.style.left = px(ex); ek.style.top = px(ey); ek.dataset.flip = ey > r.top - er.top ? '1' : '';
  }
  function interact(C, menu) {
    drawKT(C, KT.cycled); const o = KT.cur; if (!o) return false;
    const S = SHP();
    if (o.kind === 'goods') { if (menu) S.menu(o.id); else S.buy(o.id); return true; }   // 左鍵／E 永不偷搶打
    if (o.kind === 'person' && S && S.state().open) { S.talk(o.id, menu); return true; }
    o.el.click(); return true;   // 鎮上的人、門：等同左鍵（人＝小選單；門＝走到並進）
  }
  X.onLayout.push(() => { KT.cycled = false; const C = C3(); if (C) drawMarks(); });

  // ================== 確認條（Q11 X2；9.2.4） ==================
  // show({ anchor: () => 矩形, text: () => 預告字, onOk, onCancel, check: () => null|原因 })
  let CF = null;
  function confirmBar(o) {
    const C = C3(); if (!C) return null; closeConfirm();
    const e = document.createElement('div'); e.className = 'e3m-confirm'; e.setAttribute('data-testid', 'e3m-confirm');
    e.innerHTML = '<div class="t" data-testid="e3m-confirm-text"></div><div class="b"><button data-a="ok" data-testid="e3m-ok">' + CFG.txt.ok + '</button><button data-a="no" data-testid="e3m-no">' + CFG.txt.cancel + '</button></div>';
    const fr = document.createElement('div'); fr.className = 'e3m-crimebox'; fr.setAttribute('data-testid', 'e3m-crimebox');
    C.el.appendChild(fr); C.el.appendChild(e);
    CF = Object.assign({ el: e, fr, t0: now(), text: null, flashes: 0 }, o);
    e.addEventListener('pointerdown', (ev) => { const b = ev.target.closest('button'); ev.preventDefault(); ev.stopPropagation(); if (!b) return; if (b.dataset.a === 'ok') okConfirm(); else closeConfirm('cancel'); });
    CF.iv = setInterval(updConfirm, CFG.crime.previewRecalcMs); updConfirm();
    return CF;
  }
  function updConfirm() {
    const C = C3(), f = CF; if (!f || !C) return;
    const why = f.check && f.check(); if (why) { closeConfirm('void', why); return; }
    if (now() - f.t0 > CFG.crime.confirmTimeoutSec * 1000) { closeConfirm('timeout'); return; }
    const t = f.text0 = f.textOf(), tx = f.el.querySelector('.t');
    if (f.text !== null && t !== f.text && (f.rank ? f.rank() > f.rk : true)) { f.flashes++; f.el.classList.remove('flash'); void f.el.offsetWidth; f.el.classList.add('flash'); setTimeout(() => f.el && f.el.classList.remove('flash'), CFG.crime.flashMs); }
    f.rk = f.rank ? f.rank() : 0; f.text = t; tx.textContent = t;
    const r = f.anchor(), er = { w: 796, h: C.C.h || 520 }, w = f.el.offsetWidth, h = f.el.offsetHeight;
    X.box(f.fr, r.x, r.y, r.w, r.h);
    let y = r.y + r.h + 6; if (y + h > er.h - 8) y = r.y - h - 6;
    f.el.style.left = px(Math.max(8, Math.min(er.w - 8 - w, r.x + r.w / 2 - w / 2))); f.el.style.top = px(Math.max(8, Math.min(er.h - 8 - h, y)));
  }
  function okConfirm() { const f = CF; if (!f) return; closeConfirm(null); if (f.onOk) f.onOk(); }
  function closeConfirm(why, reason) {
    const f = CF; if (!f) return; CF = null; clearInterval(f.iv); f.el.remove(); f.fr.remove();
    if (why === 'timeout') note(CFG.txt.timeout); else if (why === 'void') note(reason); else if (why === 'cancel') note(CFG.txt.timeout);
    if (why && f.onCancel) f.onCancel(why, reason);
  }
  window.addEventListener('keydown', (e) => {
    if (!CF) return; const k = (e.key || '').toLowerCase();
    if (KM.confirm.includes(k)) { e.preventDefault(); e.stopImmediatePropagation(); okConfirm(); }
    else if (KM.cancel.includes(k)) { e.preventDefault(); e.stopImmediatePropagation(); closeConfirm('cancel'); }
  }, true);

  // ================== 鎮上右鍵／小選單的危險項（偷、搶、下手、扒）：走到目標旁停下 → 確認條（Q11） ==================
  const DANGER = /偷|搶|下手|扒|劫/;
  window.addEventListener('click', (ev) => {
    const C = C3(), mi = ev.target.closest && ev.target.closest('.o3menu .o3mi'); if (!C || !mi || mi.getAttribute('aria-disabled') === 'true' || !DANGER.test(mi.textContent)) return;
    ev.preventDefault(); ev.stopImmediatePropagation();
    const menu = mi.closest('.o3menu'), go = mi.getAttribute('data-o3go'), npc = mi.getAttribute('data-o3npc'), h = menu._h, m3 = h && h._m3, label = mi.querySelector('span') ? mi.querySelector('span').textContent : mi.textContent;
    menu.remove();
    const press = (tid) => { const b = document.querySelector('[data-testid="' + tid + '"]'); if (b) b.click(); };
    const run = () => { if (npc) { press('npc-' + npc); if (go !== 'npc-' + npc) press(go); } else press(go); };
    const at = m3 ? cellOf(m3.position.x, m3.position.z) : pcCell(C.W);
    const goals = DIRS.map(([dx, dz]) => [at[0] + dx, at[1] + dz]).filter((q) => okCell(q[0], q[1]));
    const show = () => confirmBar({ anchor: () => (h && h.isConnected ? (() => { const er = C.el.getBoundingClientRect(), r = h.getBoundingClientRect(); return { x: r.left - er.left, y: r.top - er.top, w: r.width, h: r.height }; })() : { x: 380, y: 200, w: 32, h: 48 }),
      textOf: () => label, check: () => (m3 && Math.max(Math.abs(cellOf(m3.position.x, m3.position.z)[0] - pcCell(C.W)[0]), Math.abs(cellOf(m3.position.x, m3.position.z)[1] - pcCell(C.W)[1])) > CFG.crime.farCells ? CFG.txt.void.far : null), onOk: run });
    const kind = /搶/.test(label) ? 'rob' : /下手/.test(label) ? 'hit' : 'steal';
    const near = goals.some((q) => q[0] === pcCell(C.W)[0] && q[1] === pcCell(C.W)[1]);
    if (near || !goals.length) show(); else if (!goTo(goals, { then: show, intent: { text: CFG.txt.intent[kind], danger: true } })) show();
  }, true);

  // ================== M10 打烊鎖：走到門前格；點門時或走到門前時店已打烊／上鎖＝停在門前、標記轉灰（--hl-void）、寫「打烊了」 ==================
  // ST.doorClosed：測試用的上鎖（店的營業時間照 game.js isOpen(bid, 時鐘 now)）
  const shopClosed = (bid) => { const g = G(); return !!(ST.doorClosed && ST.doorClosed.has(bid)) || !!(g && g.isOpen && !g.isOpen(bid, CL().now())); };
  function doorGo(bid, front, enter) {
    return goTo([front], { intent: { text: CFG.txt.intent.door }, then: () => { if (shopClosed(bid)) { voidDest(CFG.txt.void.closed); note(CFG.txt.void.closed); ST.closedHit = (ST.closedHit || 0) + 1; return; } enter(); } });
  }

  // ================== 對外 ==================
  let G2 = null;   // G2 是否開著（js/stage3d_e3_shop.js 設定）
  X.move = {
    CFG, okCell, canStep, astar, drawn, pathLen, goTo, cancel, moving, floorDown, standCell, doorGo, shopClosed, setDest, clearDest, voidDest, confirmBar, closeConfirm, cellOf, cx, cz, pcCell: () => { const C = C3(); return C && pcCell(C.W); },
    dyn: () => { const C = C3(); if (C) DYN = dynCells(C); return DYN; }, freeOk, menuOpen, closeMenus, note, setG2Probe: (f) => { G2 = f; },
    drawMarks,
  };
  L3._move = Object.assign({}, X.move, {
    state: () => ({ moving: !!MV, kind: MV && MV.kind, lock: MV && MV.lock, path: MV && MV.path.slice(), i: MV && MV.i, dest: MK.dest, intent: MK.intent && MK.intent.text, dir: ST.dir.slice(), unreach: ST.unreach, blocked: ST.blocked, dwellSkip: ST.dwellSkip || 0,
      keyStartAt: ST.keyStartAt, keyEvAt: ST.keyEvAt, firstStepAt: ST.firstStepAt, moveStartAt: ST.moveStartAt, held: Array.from(held.keys()), gate, kt: KT.cur && { kind: KT.cur.kind, id: KT.cur.id }, kts: KT.list.map((o) => o.kind + ':' + o.id), confirm: CF && { text: CF.text, flashes: CF.flashes } }),
    candidates: () => { const C = C3(); return C ? candidates(C).map((o) => o.kind + ':' + o.id) : []; },
    teleport: (c, r) => { const C = C3(); if (!C) return; cancel(true); X.pcPose(cx(c), cz(r), ST.dir[0], ST.dir[1], null, 0); C.W.pcAt = { loc: C.S.loc, p: [cx(c), cz(r)] }; },
    closedHit: () => ST.closedHit || 0, lockDoor: (bid, on) => { ST.doorClosed = ST.doorClosed || new Set(); if (on) ST.doorClosed.add(bid); else ST.doorClosed.delete(bid); },
    // redoA1 測試：用鍵盤同一個 slide 推主角（每步 1/60 s）；track＝逐幀 [時間, x, z] 紀錄（null 關掉）
    push: (vx, vz, sec, nudge) => { const C = C3(); if (!C) return null; DYN = dynCells(C); let p = posOf(C.W); for (let t = 0; t < sec; t += 1 / 60) p = slide(p, vx * speed(), vz * speed(), 1 / 60, nudge !== false); X.pcPose(p[0], p[1], ST.dir[0], ST.dir[1], null, 0); return p; },
    track: (on) => { const t = ST.track; ST.track = on ? [] : null; return t; }, fits: (x, z) => fits(x, z, cellOf(x, z)), speed: () => ST.speed || 0, isDoor,
    confirmOk: okConfirm, block: (cells) => { EXTRA.clear(); (cells || []).forEach((q) => EXTRA.add(key(q[0], q[1]))); },
    // redoA2 (c) 測試：放幾個測試用的人 [{ at: [c, r], v: [每秒格 x, z], t: 走幾秒, firm }]（立牌跟路人同一種，等速走、firm＝守衛）；[]＝收掉；不給＝讀 [格 x, 格 z, 讓了幾次, push／swap]
    testPeople: (list) => { const C = C3(); if (!C) return null; if (list === undefined) return TESTP.map((q) => [+(q.m.position.x + OX).toFixed(2), +(q.m.position.z + OZ).toFixed(2), q.m.userData.shoved, q.m.userData.how]); TESTP.forEach((q) => { q.m.visible = false; q.m.position.y = -50; }); TESTP.length = 0;
      (list || []).forEach((o, i) => { const m = (TPOOL[i] = TPOOL[i] || X.newFig(C.W)); m.visible = true; m.userData.push = [0, 0]; m.userData.shoved = 0; m.userData.how = null; m.position.set(cx(o.at[0]), 0, cz(o.at[1])); X.setFig(m, 0, 0, false, o.firm ? 'soldier' : 'man'); TESTP.push({ m, v: o.v, t: o.t === undefined ? 1e9 : o.t, firm: !!o.firm }); });
      X.touch(); return TESTP.map((q) => [q.m.position.x + OX, q.m.position.z + OZ, q.m.userData.shoved, q.m.userData.how]); },
    firm: () => { const C = C3(); if (C) dynCells(C); return Array.from(HARD); },
  });
})();
