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
 *   rooms／traps／marks  DEV-DUN-c、b 才填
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
    return F;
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
