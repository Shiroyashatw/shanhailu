// 1 招式：五系兵器 × 三檔，單挑、三隻一群、首領；普通攻擊 vs 會用招式；首領再加每一招單獨用。參數 n 場數；b:0 不打首領、only:1 只打首領
const N = A.n || 40, out = [];
for (const t of A.t || [1, 2, 3]) for (const w of A.w || ['dao', 'qiang', 'fu', 'gong', 'quan']) {
  await tick(); wear(kit(t, w)); const D = w === 'gong' ? 5 : 1, m = RINGM[t], ts = ACTS.filter(can);
  const cmp = (L, n) => { const R = L.map(ms => [many({ map: m, ms, d: D }, n), many({ map: m, ms, d: D, pol: 'tech' }, n)]), s = (i, k) => R.reduce((a, r) => a + r[i][k], 0) / R.length; return `掉 ${pct(s(0, 'l'))}→${pct(s(1, 'l'))}（省 ${pct(1 - s(1, 'l') / s(0, 'l'))}） 勝 ${pct(s(0, 'w'))}→${pct(s(1, 'w'))} 手 ${s(0, 'n').toFixed(1)}→${s(1, 'n').toFixed(1)}`; };
  out.push(`T${t} ${w}（${ts.map(techName).join('、')}）`);
  if (!A.only) out.push('  單挑 ' + cmp(MOB[t].map(x => [x]), N)); if (!A.only) out.push('  三隻 ' + cmp(MOB[t].slice(0, 4).map(x => [x, x, x]), Math.ceil(N / 2)));
  for (const b of A.b === 0 ? [] : BOSS[t]) { await tick(); const a = many({ map: 'guyao1', ms: [b], d: D }, N), all = many({ map: 'guyao1', ms: [b], d: D, pol: 'tech' }, N), one = ts.map(i => [i, many({ map: 'guyao1', ms: [b], d: D, pol: 'one:' + i }, N)]);
    out.push(`  首領 ${FOE[b].name}：普攻 掉${pct(a.l)}勝${pct(a.w)} ${a.n.toFixed(0)}手｜全用 掉${pct(all.l)}勝${pct(all.w)}｜` + one.map(([i, r]) => `${techName(i)} ${pct(r.l)}/${pct(r.w)} ×${(r.l / a.l).toFixed(2)}`).join('｜')); }
}
return out.join('\n');
