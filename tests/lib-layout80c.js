/* layout80c 共用：80×96 版面的 4 向最短路（同 e2e-v2layout80b tollPath 的規則：move_rule 高差＋石階、t 格可踩上不能穿過），
 * 重算 town-v2-paths.csv、可走格數、巡邏環線圈長（guards.patrol.loop 逐段 4 向步數相加）。 */
'use strict';
const WALK = '.st';
function bfs(LY, s) {
  const O = LY.occupancy, H = LY.heightmap, d = new Map([[s.join(), 0]]), q = [s];
  while (q.length) {
    const [c, r] = q.shift(); if (O[r][c] === 't') continue;
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n = [c + dc, r + dr], k = n.join();
      if (n[0] < 0 || n[1] < 0 || n[0] >= O[0].length || n[1] >= O.length || d.has(k) || !WALK.includes(O[n[1]][n[0]])) continue;
      const h0 = H[r][c], h1 = H[n[1]][n[0]]; if (h0 !== h1 && h0 !== 's' && h1 !== 's') continue;
      d.set(k, d.get(c + ',' + r) + 1); q.push(n);
    }
  }
  return d;
}
const walkable = (LY) => LY.occupancy.reduce((n, row) => n + [...row].filter((ch) => '.s'.includes(ch)).length, 0);
function patrolLen(LY) { const P = LY.guards.patrol, N = P.nodes; let n = 0; for (let i = 1; i < P.loop.length; i++) n += bfs(LY, N[P.loop[i - 1]]).get(N[P.loop[i]].join()); return n; }
// 目標格：建築／棚屋＝門前格（door.cell_front）、互動＝cell、採集＝approach、攤販＝npc cell、動態點＝空地中心格、橫木＝最近一格
function targets(LY) {
  const T = new Map();
  LY.buildings.forEach((b) => T.set(b.id, [b.door.cell_front]));
  LY.shacks.forEach((b) => T.set(b.id, [b.door.cell_front]));
  LY.interactables.forEach((q) => T.set(q.id, [q.cell]));
  LY.gather_zones.forEach((z) => z.gather_points.forEach((g) => T.set(g.id, [g.approach])));
  LY.npcs.filter((n) => /^peddler_/.test(n.id)).forEach((n) => T.set(n.id, [n.cell]));
  return T;
}
function startsOf(LY) { const S = { spawn_from_world: LY.spawn[0].cell, gate_start: LY.self_check.gate_start }; LY.guards.posts.forEach((p) => (S[p.id] = p.cell)); return S; }
// 重算 CSV：回傳 { head, rows: [[目標, …步數]] }；目標順序照 csv 的第一欄（csv 只拿來排順序與比對）
function paths(LY, csvRows) {
  const S = startsOf(LY), T = targets(LY), heads = csvRows[0].slice(1).map((h) => h.trim()), D = heads.map((h) => bfs(LY, S[h]));
  T.set('gate_start', [S.gate_start]); T.set('spawn_from_world', [S.spawn_from_world]); T.set('trigger(橫木)', LY.triggers.find((t) => t.id === 'toll_exit').cells);
  return csvRows.slice(1).map((row) => { const cells = T.get(row[0]); return [row[0]].concat(D.map((d) => (cells ? Math.min(...cells.map((c) => (d.has(c.join()) ? d.get(c.join()) : Infinity))) : 'NA'))); });
}
module.exports = { bfs, walkable, patrolLen, paths, targets, startsOf };
