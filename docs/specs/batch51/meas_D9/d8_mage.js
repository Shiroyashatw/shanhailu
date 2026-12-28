// 8 祭窟巫祝：T1、T2，站著打／帶 3 瓶藥會用招式（貼身、5 格外）
jkFoe('shaman', 4); const N = A.n || 80, out = [], M = ['shaman', 'shaman_d'];
for (const m of M) for (const t of [1, 2, 3]) { await tick(); wear(kit(t)); const f = (o) => { const r = many(Object.assign({ map: 'guyao1', ms: [m], d: 1 }, o), N); return `掉${pct(r.l)}勝${pct(r.w)}`; }; out.push(`${m} ${FOE[m].name}${FOE[m].boss ? '（首領）' : ''} T${t}：站 ${f({})}｜帶藥會招式 ${f({ pol: 'tech', med: 3 })}｜5 格外 ${f({ pol: 'tech', med: 3, d: 5 })}`); }
return out.join('\n');
