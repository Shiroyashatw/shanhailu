// 4 被圍住起跑：3 隻（貼三面）、5 隻（貼三面＋外圈兩隻）從空的那面跑；4 隻＝四面封死，只能先打倒一隻開路（窩最多 3 隻，野外不會有；列出來當參考）。各圈、同檔裝備。離窩 14 格或 20 分沒看到就放棄（原規則）
const N = A.n || 40, out = [];
const run = (m, map, c, o) => { fresh(map); const at = [[AX + 1, AY], [AX, AY + 1], [AX, AY - 1], c === 4 ? [AX - 1, AY] : [AX + 2, AY], [AX + 1, AY + 1]].slice(0, c), E = at.map(p => { const e = mkMon(m, p[0], p[1], 'q' + S.uid++); e.aw = 1; e.seen = S.t; e.hx = e.x; e.hy = e.y; return e; }); S.ents = E.slice(); const h0 = P.hp; let n = 0;
  while (n < 90 && !S.over && E.some(e => live(e) && e.aw)) { n++; P.sat = 80; P.corrupt = 0; const L = E.filter(e => live(e) && e.aw);
    if (o.eva && can('t_evade') && L.some(e => mdist(e, P) === 1) && !(P.evade > 0)) { useAny('t_evade', P); continue; }
    const C = [[-1, 0], [0, 1], [0, -1], [1, 0]].filter(([a, b]) => passable(P.x + a, P.y + b) && !entAt(P.x + a, P.y + b) && Math.abs(P.y + b - AY) < 4 && P.x + a > 3).map(d => [d, L.reduce((s, e) => s - 1 / Math.max(1, Math.abs(e.x - P.x - d[0]) + Math.abs(e.y - P.y - d[1])) ** 2, 0) - d[0] * .3]).sort((a, b) => b[1] - a[1]);
    if (!C.length) { const w = L.filter(e => mdist(e, P) === 1).sort((a, b) => a.hp - b.hp)[0]; hit1(w); continue; } tryMove(...C[0][0]); }
  const r = [S.over ? 1 : (h0 - Math.max(0, P.hp)) / h0, !S.over ? 1 : 0, n]; S.over = null; S.map = 'wild'; return r; };
for (const t of A.t || [0, 1, 2, 3]) { wear(kit(t)); for (const c of A.c || [3, 5, 4]) for (const eva of t ? [0, 1] : [0]) { await tick(); const R = MOB[t].map(m => { let l = 0, s = 0, n = 0; for (let i = 0; i < N; i++) { const r = run(m, RINGM[t], c, { eva }); l += r[0]; s += r[1]; n += r[2]; } return [l / N, s / N, n / N, FOE[m].name]; }); const av = (i) => R.reduce((a, r) => a + r[i], 0) / R.length;
  out.push(`T${t} ${c === 4 ? '四面封死 4' : c} 隻${eva ? '（會遊身）' : ''}：平均掉 ${pct(av(0))} 跑掉 ${pct(av(1))} ${av(2).toFixed(0)}步｜` + R.map(r => `${r[3]} ${pct(r[0])}/${pct(r[1])}`).join(' ')); } }
return out.join('\n');
