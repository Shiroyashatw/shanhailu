// 5 野外：弓邊退邊射、站著射，對同檔的刀貼身打（5 格外開打）。A.t [1,2]；掉命比＝退射 ÷ 刀
const N = A.n || 24, out = [];
const MORE = [[], ['zz_gu', 'qq2_ape', 'kl_tulou', 'gc_swarm'], ['fsg_hungry', 'qg_blade', 'fsg_bibi', 'yzu_rat'], ['ss3_turtle', 'zd_ling', 'hst_thug', 'nsa_corfox']];
const back = (L) => { const c = DIRS.map(([a, b]) => [a, b, Math.min(...L.map(q => Math.abs(q.x - P.x - a) + Math.abs(q.y - P.y - b)))]).filter(([a, b]) => passable(P.x + a, P.y + b) && !entAt(P.x + a, P.y + b) && Math.abs(P.y + b - AY) <= 3 && P.x + a >= 78 && P.x + a <= 108).sort((x, y) => y[2] - x[2]); return c.length && tryMove(c[0][0], c[0][1]); };
const kite = { d: 5, act(L) { const e = L[0], d = mdist(e, P); if (d <= 2) { if (!back(L)) hit1(e); return true; } if (d > 6) { waitTurn(); return true; } return false; } };
// 射一箭退一步：貼上來才退一步，退完就射
const hop = { d: 5, act(L) { const e = L[0], d = mdist(e, P); if (d <= 1 && !P.hopd) { P.hopd = 1; if (back(L)) return true; } P.hopd = 0; if (d > 6) { waitTurn(); return true; } return false; } };
for (const t of A.t || [1, 2, 3]) { const Q = A.m || [...MOB[t], ...MORE[t]].filter(m => !/slow|shoot/.test(WD_STYLE[m])), a = [0, 0, 0, 0, 0], c = [], q = [];
  for (const m of Q) { await tick(); wear(kit(t)); const k = many({ map: RINGM[t], ms: [m], d: 5 }, N); wear(kit(t, 'gong')); const r = many(Object.assign({ map: RINGM[t], ms: [m] }, kite), N), h = many(Object.assign({ map: RINGM[t], ms: [m] }, hop), N), s = many({ map: RINGM[t], ms: [m], d: 5 }, N); a[0] += k.l; a[1] += r.l; a[2] += s.l; a[3] += r.w; a[4]++; q.push([k.l, r.l, s.l, h.l]); c.push(`${FOE[m].name} ${pct(k.l)}/${pct(r.l)}(勝${pct(r.w)},${r.n.toFixed(0)}手)/${pct(s.l)}/射退 ${pct(h.l)}(勝${pct(h.w)})`); }
  out.push(`T${t} 刀／弓退射／弓站射：平均 ${pct(a[0] / a[4])}／${pct(a[1] / a[4])}（勝${pct(a[3] / a[4])}）／${pct(a[2] / a[4])}　退射÷刀 ${(a[1] / a[0]).toFixed(2)}；中位（刀／退射／站射／射一箭退一步） ${[0, 1, 2, 3].map(i => pct(med(q.map(x => x[i])))).join('／')}｜` + c.join('｜')); }
return out.join('\n');
