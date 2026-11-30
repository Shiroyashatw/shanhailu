/* 《山海錄》地城一層的生成（SPEC-DUN 3.2；DEV-DUN-a）— 純函式，不碰 S、不吃 S.rng
 * gen(o, rnd)：rnd(i) 回 [0,1)，同一個 i 永遠同一個數（遊戲裡是 wrnd('dun:'+地城+':'+層, 本輪起始日, i)）。
 *   o = { w, h, open, loop, minMain, pool: [[敵人id…]…], nMon, minFromUp, boss: [敵人id…] | null, next: 王倒下後要不要開往下的樓梯,
 *         modeOf: (foes) => 'guard'|'patrol'（DEV-DUN-b；沒給＝一律守點） }
 * 回傳一層（存檔格式見 SPEC-DUN 11.2）：
 *   cell  每格一碼 0 實、1 道、2 房（字串，長 w×h，索引 y×w＋x）
 *   link  每格的接通位元：1＝跟右邊通、2＝跟下面通
 *   seen  每格見過沒（'0'／'1'）
 *   up／down／boss／next  [x, y]；王層的 down 先是 null，王倒下才設（next 或王房本身）
 *   mainLen 入口到下樓梯（王層是王房）的步數；tries 用了第幾次（0 起）；short 五次都不到主線最短長度
 *   mons  怪群 { g, foes, hp, x, y, home, mode, route, ri, st, tgt, lost, wait, elite, boss }
 *         巡邏的 route＝[原位, 房…]（從原位出發，經過 4 步內 2–3 間房再回來；ri 是下一個要去的點）；4 步內不到 2 間房就改守點
 *   rooms／traps／marks／rest  DEV-DUN-c、b 才填。o.content（DEV-DUN-c）給了才放房間內容與菁英，在怪群與巡邏路線之後才擲：
 *     rest  [x, y] 休息房；rooms [{ x, y, k: 'chest'|'gather'|'event'|'slot', done, d }]；traps [{ x, y, k, found, done }]；mons[].elite
 *     DEV-DUN-d：箱子的 d.rare（極稀有材料，最後才擲）；o.content.fixed 的固定房（古物槽 slot、盜洞口 hole → F.hole），不擲骰
 * 第 k 次重試用 i＋1000k（規格寫 +100；一層會用掉 100 個以上的數，避免前後兩次的數重疊）。
 */
'use strict';
(function (root) {
  function gen(o, rnd) {
    let F = null;
    for (let a = 0; a < 5; a++) {
      F = layout(o, rnd, a * 1000);
      F.tries = a;
      if (F.mainLen >= o.minMain) break;
    }
    F.short = F.mainLen < o.minMain;
    return F;
  }

  function layout(o, rnd, base) {
    const w = o.w, h = o.h, N = w * h;
    let i = 0;
    const r = () => rnd(base + i++);
    const pickOf = (arr) => arr[Math.min(arr.length - 1, Math.floor(r() * arr.length))];
    const cell = new Array(N).fill(0), link = new Array(N).fill(0);
    const xy = (k) => [k % w, (k / w) | 0];
    const nb = (k) => { const x = k % w, y = (k / w) | 0, out = []; if (x > 0) out.push(k - 1); if (x < w - 1) out.push(k + 1); if (y > 0) out.push(k - w); if (y < h - 1) out.push(k + w); return out; };
    const connect = (a, b) => { const lo = Math.min(a, b), hi = Math.max(a, b); link[lo] |= hi === lo + 1 ? 1 : 2; };
    const linked = (a, b) => { const lo = Math.min(a, b), hi = Math.max(a, b); return !!(link[lo] & (hi === lo + 1 ? 1 : 2)); };

    // 1. 入口：最左一欄隨機一列
    const up = Math.floor(r() * h) * w;
    cell[up] = 1;
    // 2. 長一棵樹：只有一個已打通鄰格的候選權重 3，其他 1；新格只跟一個已打通的鄰格接通（沒有迴圈、全部連得到入口）
    const target = Math.round(N * o.open);
    for (let n = 1; n < target; n++) {
      const cand = []; let tw = 0;
      for (let k = 0; k < N; k++) {
        if (cell[k]) continue;
        const on = nb(k).filter((j) => cell[j]).length;
        if (on) { const wt = on === 1 ? 3 : 1; cand.push([k, wt]); tw += wt; }
      }
      let u = r() * tw, k = cand[cand.length - 1][0];
      for (const c of cand) { u -= c[1]; if (u < 0) { k = c[0]; break; } }
      const j = pickOf(nb(k).filter((x) => cell[x]));
      cell[k] = 1; connect(k, j);
    }
    // 3. 加迴圈：相鄰、都打通、還沒接通的一對，以 loop 接通
    for (let k = 0; k < N; k++) {
      if (!cell[k]) continue;
      const x = k % w, y = (k / w) | 0;
      if (x < w - 1 && cell[k + 1] && !linked(k, k + 1) && r() < o.loop) connect(k, k + 1);
      if (y < h - 1 && cell[k + w] && !linked(k, k + w) && r() < o.loop) connect(k, k + w);
    }
    const adj = (k) => nb(k).filter((j) => linked(k, j));
    const bfs = (s) => { const d = new Array(N).fill(-1), q = [s]; d[s] = 0; while (q.length) { const k = q.shift(); adj(k).forEach((j) => { if (d[j] < 0) { d[j] = d[k] + 1; q.push(j); } }); } return d; };
    // 4. 下樓梯：離入口最遠的格（同遠用擲骰）
    const dist = bfs(up), far = Math.max.apply(null, dist);
    const down = pickOf(dist.map((d, k) => (d === far ? k : -1)).filter((k) => k >= 0));
    // 6. 房與道：接通數不是 2 的一律是房；是 2 的 35% 是房；樓梯一定是房
    for (let k = 0; k < N; k++) if (cell[k]) cell[k] = adj(k).length !== 2 || r() < 0.35 ? 2 : 1;
    cell[up] = cell[down] = 2;
    const F = { w, h, cell: '', link, seen: '0'.repeat(N), up: xy(up), down: xy(down), boss: null, next: null, mainLen: far, rooms: [], traps: [], mons: [], marks: [] };
    // 7.1 王房：王層的下樓梯那一格改成王房；要開深層時旁邊再打通一格（實格才打），王倒下才接通
    if (o.boss) {
      F.boss = F.down; F.down = null;
      if (o.next) { const s = nb(down).filter((j) => !cell[j]); if (s.length) F.next = xy(pickOf(s)); }
    }
    F.cell = cell.join('');
    // 7.6 怪群：離入口 ≥ minFromUp 步、不在樓梯與王房、一格一群（DEV-DUN-a 只有守點）
    const taken = new Set([up, down]);
    const spots = [];
    for (let k = 0; k < N; k++) if (cell[k] && dist[k] >= (o.minFromUp || 3) && !taken.has(k)) spots.push(k);
    let g = 0;
    if (o.boss) F.mons.push(mon(g++, o.boss, down, true));
    for (let m = 0; m < (o.nMon || 0) && spots.length; m++) {
      const k = spots.splice(Math.floor(r() * spots.length), 1)[0];
      F.mons.push(mon(g++, pickOf(o.pool), k, false));
    }
    // 7.6 巡邏路線（DEV-DUN-b）：放完怪群之後才擲，前面的格局與怪群位置不受影響
    const exclude = new Set([up, down]);
    F.mons.forEach((m) => {
      if (m.boss || !o.modeOf || o.modeOf(m.foes) !== 'patrol') return;
      const s = m.y * w + m.x, d = bfs(s), near = [];
      for (let k = 0; k < N; k++) if (cell[k] === 2 && d[k] > 0 && d[k] <= 4 && !exclude.has(k)) near.push(k);
      const n = r() < 0.5 ? 2 : 3, route = [m.home.slice()];
      while (route.length <= n && near.length) route.push(xy(near.splice(Math.floor(r() * near.length), 1)[0]));
      if (route.length >= 3) { m.mode = 'patrol'; m.route = route; m.ri = 1; }
    });
    // 7.2–7.5 房間內容與菁英（DEV-DUN-c）：格局、怪群、巡邏路線都擲完之後才擲，前面的結果一個數都不變
    if (o.content) content(o.content);
    return F;
    function content(C) {
      const adjK = (k) => nb(k).filter((j) => linked(k, j));
      const ri = (a) => a[0] + Math.floor(r() * (a[1] - a[0] + 1));
      const pickW = (wt) => { const ks = Object.keys(wt); let tot = 0; ks.forEach((k) => (tot += wt[k])); let u = r() * tot; for (const k of ks) { u -= wt[k]; if (u < 0) return k; } return ks[ks.length - 1]; };
      const pickK = (list) => { let tw = 0; list.forEach((c) => (tw += c[1])); if (!tw) return -1; let u = r() * tw; for (const c of list) { u -= c[1]; if (u < 0) return c[0]; } return list[list.length - 1][0]; };
      // 主線（入口到下樓梯或王房的最短路）與每格離主線幾步
      const main = new Set([down]);
      for (let k = down; k !== up;) { k = adjK(k).find((j) => dist[j] === dist[k] - 1); main.add(k); }
      const dm = new Array(N).fill(-1), q = Array.from(main); q.forEach((k) => (dm[k] = 0));
      while (q.length) { const k = q.shift(); adjK(k).forEach((j) => { if (dm[j] < 0) { dm[j] = dm[k] + 1; q.push(j); } }); }
      const homes = new Set(F.mons.map((m) => m.home[1] * w + m.home[0]));
      const used = new Set([up, down]);
      const room = (k) => cell[k] === 2 && !used.has(k);
      const all = []; for (let k = 0; k < N; k++) all.push(k);
      // 休息房：主線上、離入口的步數最接近一半的房（沒有怪守著）
      if (r() < C.rest) {
        let best = -1; main.forEach((k) => { if (room(k) && !homes.has(k) && (best < 0 || Math.abs(dist[k] - far / 2) < Math.abs(dist[best] - far / 2))) best = k; });
        if (best >= 0) { F.rest = xy(best); used.add(best); }
      }
      // 寶箱：第一個放在離主線最遠的死路（30% 用高一級的表）；其餘死路 ×3、離主線每遠一步 +1、有怪守著 ×2
      for (let n = 0; n < C.chest; n++) {
        let k = -1, top = false;
        if (n === 0) {
          all.forEach((j) => { if (room(j) && adjK(j).length === 1 && (k < 0 || dm[j] > dm[k])) k = j; });
          if (k < 0) all.forEach((j) => { if (room(j) && (k < 0 || dm[j] > dm[k])) k = j; });
          top = k >= 0 && r() < C.upP;
        } else k = pickK(all.filter(room).map((j) => [j, (1 + dm[j]) * (adjK(j).length === 1 ? 3 : 1) * (homes.has(j) ? 2 : 1)]));
        if (k < 0) break;
        used.add(k);
        const eq = r() < C.eqP;
        F.rooms.push({ x: k % w, y: (k / w) | 0, k: 'chest', done: false, d: { lock: r() < C.lockP, silver: ri(C.silver), eq: eq ? pickW(top ? C.lootUp : C.loot) : null, mat: eq ? null : pickOf(C.mats), top } });
      }
      // 採集點、事件：剩下的、沒有怪守著的房
      const freeRoom = () => { const c = all.filter((j) => room(j) && !homes.has(j)); return c.length ? c[Math.floor(r() * c.length)] : -1; };
      for (let n = 0; n < C.gather; n++) {
        const k = freeRoom(); if (k < 0) break; used.add(k);
        const g = pickOf(C.gatherList);
        F.rooms.push({ x: k % w, y: (k / w) | 0, k: 'gather', done: false, d: { kind: g.kind, item: g.item, left: g.max } });
      }
      const evLeft = C.events.slice();
      for (let n = 0; n < C.event; n++) {
        const k = freeRoom(); if (k < 0) break; used.add(k);
        // 牆後的動靜要有一面實牆（不是往深層的那格）；沒有就換一件
        const wall = nb(k).filter((j) => !cell[j] && !(F.next && j === F.next[1] * w + F.next[0]));
        let ids = evLeft.filter((e) => e !== 'wall' || wall.length); if (!ids.length) ids = C.events.filter((e) => e !== 'wall' || wall.length);
        const id = pickOf(ids), d = { id };
        evLeft.splice(evLeft.indexOf(id), 1);
        if (id === 'wall') { d.wall = xy(pickOf(wall)); d.mon = r() < 0.5 ? pickOf(o.pool).slice() : null; }
        F.rooms.push({ x: k % w, y: (k / w) | 0, k: 'event', done: false, d });
      }
      // 陷阱：道權重 2、空房 1；不放在入口、樓梯、休息房、王房、有內容的房、怪群原位與入口旁邊一格
      const nearUp = new Set(adjK(up));
      for (let n = 0; n < C.trap; n++) {
        const k = pickK(all.filter((j) => cell[j] && !used.has(j) && !homes.has(j) && !nearUp.has(j)).map((j) => [j, cell[j] === 1 ? 2 : 1]));
        if (k < 0) break; used.add(k);
        F.traps.push({ x: k % w, y: (k / w) | 0, k: pickOf(C.traps), found: false, done: false });
      }
      // 菁英：從怪群裡挑，守寶箱的 ×3、守點的 ×2
      const chestAt = new Set(F.rooms.filter((x) => x.k === 'chest').map((x) => x.y * w + x.x));
      for (let n = 0; n < C.elite; n++) {
        const c = F.mons.filter((m) => !m.boss && !m.elite);
        const g = pickK(c.map((m) => [m.g, (chestAt.has(m.home[1] * w + m.home[0]) ? 3 : 1) * (m.mode === 'guard' ? 2 : 1)]));
        if (g < 0) break;
        F.mons.find((m) => m.g === g).elite = true;
      }
      // 箱子的極稀有材料（DEV-DUN-d，7.5）：所有內容都擲完才擲，前面的結果一個數都不變
      F.rooms.forEach((q) => {
        if (q.k !== 'chest') return;
        const got = ((q.d.top ? C.rareUp : C.rare) || []).filter((x) => r() < x[2]).map((x) => [x[0], x[1]]);
        if (got.length) q.d.rare = got;
      });
      // 固定房（DEV-DUN-d，8.2 古塚）：不擲骰。at 'boss'＝王房本身（王倒下才站得進去）；其餘放在空房（死路優先）：
      //   盜洞口 hole＝離入口最遠，古物槽 slot＝離主線最遠
      (C.fixed || []).forEach((fx) => {
        if (fx.at === 'boss') { if (F.boss) F.rooms.push({ x: F.boss[0], y: F.boss[1], k: 'slot', done: false, d: { slot: fx.slot } }); return; }
        const far = fx.kind === 'hole' ? dist : dm, dead = (j) => (adjK(j).length === 1 ? 1 : 0);
        let k = -1;
        all.forEach((j) => { if (room(j) && !homes.has(j) && (k < 0 || dead(j) > dead(k) || (dead(j) === dead(k) && far[j] > far[k]))) k = j; });
        if (k < 0) return;
        used.add(k);
        if (fx.kind === 'hole') F.hole = xy(k);
        else F.rooms.push({ x: k % w, y: (k / w) | 0, k: 'slot', done: false, d: { slot: fx.slot } });
      });
    }
    function mon(gi, foes, k, boss) {
      const p = xy(k);
      return { g: gi, foes: foes.slice(), hp: null, x: p[0], y: p[1], home: p.slice(), mode: boss ? 'boss' : 'guard', route: null, ri: 0, st: 'home', tgt: null, lost: 0, wait: 0, elite: false, boss };
    }
  }

  // 沿接通走的鄰格（給 dun.js、模擬與測試共用）
  function adj(F, k) {
    const w = F.w, x = k % w, y = (k / w) | 0, out = [];
    if (x < w - 1 && F.link[k] & 1) out.push(k + 1);
    if (y < F.h - 1 && F.link[k] & 2) out.push(k + w);
    if (x > 0 && F.link[k - 1] & 1) out.push(k - 1);
    if (y > 0 && F.link[k - w] & 2) out.push(k - w);
    return out;
  }
  // 從 s 出發的步數（-1＝走不到）；ok(k) 擋掉不能經過的格（終點也要過 ok）；max 走幾步就停
  function bfs(F, s, ok, max) {
    const d = new Array(F.w * F.h).fill(-1), q = [s]; d[s] = 0;
    while (q.length) {
      const k = q.shift(); if (max !== undefined && d[k] >= max) continue;
      adj(F, k).forEach((j) => { if (d[j] < 0 && (!ok || ok(j))) { d[j] = d[k] + 1; q.push(j); } });
    }
    return d;
  }
  const api = { gen, adj, bfs };
  root.SHL_DUNGEN = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
