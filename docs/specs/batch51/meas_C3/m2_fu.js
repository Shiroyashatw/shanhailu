// 2 符：火、冰、水、雷。開打先甩、對方身上沒那個狀態就再甩（一場最多 A.k 張，預設 2）。怕它的／普通的／不吃的，各挑幾種。g=1 在草地上（火會燒開）
const N = A.n || 60, K0 = A.k || 2, out = [];
if (!A.g) { const g = Object.values(G).find(g => { GR[K(AX, AY)] = g; return !elBurnable(K(AX, AY)) && !elWater(K(AX, AY)) && passable(AX, AY); }); for (let y = AY - 3; y <= AY + 3; y++) for (let x = 2; x < MW - 2; x++) GR[K(x, y)] = g; }
out.push(elBurnable(K(AX, AY)) ? '草地' : '石地（燒不開）');
const FU = { fire: 'ex_fu_fire', ice: 'ex_fu_ice', water: 'ex_fu_water', thunder: 'ex_fu_thunder' }, ST = { fire: 'fire', ice: 'chill', water: 'wet', thunder: 'shock' };
const pool = (t, k, w) => MOBX[t].filter(m => { const F = EL_FOE[m] || { weak: [], immune: [] }; return w === 'weak' ? F.weak.includes(k) : w === 'imm' ? F.immune.includes(k) : !F.weak.includes(k) && !F.immune.includes(k); }).slice(0, 5);
const MOBX = [0, 1, 2, 3].map(t => { const s = new Set(); for (const m in MAPS) for (const l of (MAPS[m].lairs || [])) if ([0, 2, 3, 4][t] === ypRing(m) && !FOE[l.m].prey && !FOE[l.m].boss) s.add(l.m); return [...s]; });
const seqs = A.s || [['fire'], ['ice'], ['thunder'], ['water'], ['water', 'thunder'], ['water', 'ice']];
const run = (t, m, s, n) => many({ map: RINGM[t], ms: Array(n || 1).fill(m), d: 1, pre() { P.fuN = 0; for (const k of s) addItem(FU[k], K0); }, act(L) { if (!s.length || P.fuN >= s.length * K0) return false; const k = s[P.fuN % s.length], e = L[0]; if (s.length === 1 && elHas(e, ST[k])) return false; if (elImm(e, k) && P.fuN) return false; P.fuN++; useFu(P.inv.findIndex(i => i.id === FU[k]), e); return true; } }, N);
for (const t of A.t || [1, 2, 3]) { wear(kit(t)); const base = {}, B = (m) => base[m] || (base[m] = run(t, m, [])); out.push('T' + t);
  for (const s of seqs) { await tick(); const k = s[s.length - 1], c = [];
    for (const w of ['weak', 'mid', 'imm']) { const L = pool(t, k, w); if (!L.length) { c.push(`${w} —`); continue; } let a = 0, b = 0, na = 0, nb = 0; for (const m of L) { const r = B(m), q = run(t, m, s); a += r.l; b += q.l; na += r.n; nb += q.n; } c.push(`${{ weak: '怕', mid: '平', imm: '不吃' }[w]}(${L.map(m => FOE[m].name).join('、')}) 掉 ${pct(a / L.length)}→${pct(b / L.length)} 省 ${pct(1 - b / a)}、手 ${(na / L.length).toFixed(1)}→${(nb / L.length).toFixed(1)}`); }
    out.push(`  ${s.join('＋')}｜` + c.join('｜')); } }
// 對首領
for (const [t, b] of A.b || [[1, 'corpse_king'], [2, 'nsa_huodou'], [3, 'klx_luwu'], [3, 'hyn_lord'], [3, 'dsx_ni']]) { wear(kit(t)); const a = run(t, b, []); out.push(`首領 T${t} ${FOE[b].name} ${JSON.stringify((EL_FOE[b] || {}).weak || '')}：不用 掉${pct(a.l)}勝${pct(a.w)}｜` + seqs.map(s => { const r = run(t, b, s); return `${s.join('＋')} ${pct(r.l)}/${pct(r.w)}`; }).join('｜')); }
return out.join('\n');
