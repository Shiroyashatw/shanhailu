// 1 各圈單挑掉命中位：那一圈的窩裡所有平常的怪；同檔裝備；站著打／會用招式；貼身、5 格外開打。A.p 另列一窩兩隻、三隻；A.v 逐隻列
const N = A.n || 40, out = [];
const RINGS = [[0, 0, 'wild'], [1, 1, 'xibei'], [2, 1, 'qingqiu'], [3, 2, 'fusang'], [4, 3, 'zhaoyao']];
const pool = (r) => { const s = new Set(r === 0 ? LAIRS.map(l => l.m) : []); for (const m in MAPS) if (m !== 'wild' && ypRing(m) === r) for (const l of MAPS[m].lairs || []) s.add(l.m); return [...s].filter(m => !FOE[m].prey && !FOE[m].boss && m !== 'sw3_ao'); };
const far = (m) => WD_STYLE[m] === 'shoot' || FOE[m].pat.includes('chant') || !!(XN_FOE[m] && XN_FOE[m].el !== 'ice');
// 對著射手不會站在原地等：走過去
const near = (L) => { const e = L[0]; if (mdist(e, P) <= 1 || !far(e.mon)) return false; const p = findPath(P, P.x, P.y, e.x, e.y, 500), n = p && p.length > 1 && p[p.length - 1]; return !!n && tryMove(n % MW - P.x, ((n / MW) | 0) - P.y); };
for (const [r, t, map] of RINGS) { if (A.r && !A.r.includes(r)) continue; const L = A.m ? pool(r).filter(m => far(m) && (A.m === 1 || A.m.includes(m))) : pool(r); wear(kit(t)); const c = [];
  for (const [nm, o] of [['站', {}], ['招', { pol: 'tech' }]]) for (const d of A.d || [1, 5]) { await tick(); const R = L.map(m => Object.assign(many(Object.assign({ map, ms: [m], d, act: near }, o), N), { m })).sort((a, b) => a.l - b.l), F = R.filter(q => far(q.m));
    c.push(`${nm}・${d === 1 ? '貼身' : d + '格外'} 中位 ${pct(med(R.map(q => q.l)))}（遠程的 ${F.length ? pct(med(F.map(q => q.l))) : '—'}）最高 ${R.slice(-3).reverse().map(q => FOE[q.m].name + ' ' + pct(q.l)).join('、')}`);
    if (A.v) c.push('   ' + R.map(q => `${q.m}${far(q.m) ? '*' : ''} ${pct(q.l)}`).join(' ')); }
  if (A.p) for (const k of [2, 3]) { await tick(); const R = L.map(m => Object.assign(many({ map, ms: Array(k).fill(m), act: near }, Math.ceil(N / 2)), { m })); c.push(`${k} 隻站著打 中位 ${pct(med(R.map(q => q.l)))} 勝率中位 ${pct(med(R.map(q => q.w)))}`); }
  out.push(`圈 ${r}（T${t}，${L.length} 種）\n  ` + c.join('\n  ')); }
return out.join('\n');
