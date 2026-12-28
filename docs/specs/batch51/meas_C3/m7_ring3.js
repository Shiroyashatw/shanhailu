// 7 店貨（T2）去第三圈：第三圈所有平常的怪，不帶藥站著打／帶 3 瓶金創藥、會用招式；帶兩條詞綴的菁英。T3 對照。vf:{"RING":[1,1,1,1.65,2.5]} 可試別的倍率
const N = A.n || 30, out = [], L = []; for (const m in MAPS) if ((MAPS[m].lairs || []).length && ypRing(m) === 4) for (const l of MAPS[m].lairs) if (!FOE[l.m].prey && !FOE[l.m].boss && l.m !== 'sw3_ao' && !L.includes(l.m)) L.push(l.m);
out.push(`第三圈 ${L.length} 種；VF.RING ${VF.RING}、RING3 ${VF.RING3}`);
for (const t of A.t || [2, 3]) { wear(kit(t)); for (const [nm, o] of [['站著打', {}], ['帶藥會招式', { pol: 'tech', med: 3 }]]) for (const aff of A.aff || [0, 2, 3]) { await tick(); const R = L.map(m => Object.assign(many(Object.assign({ map: 'zhaoyao', ms: [m], aff }, o), N), { m })).sort((a, b) => a.l - b.l), w = [...R].sort((a, b) => a.w - b.w);
  out.push(`T${t} ${nm} ${aff}條：掉命中位 ${pct(med(R.map(r => r.l)))} 平均 ${pct(R.reduce((a, r) => a + r.l, 0) / R.length)} 最高 ${pct(R[R.length - 1].l)}（${FOE[R[R.length - 1].m].name}） 勝率平均 ${pct(R.reduce((a, r) => a + r.w, 0) / R.length)} 最低 ${pct(w[0].w)}（${FOE[w[0].m].name}） 藥 ${(R.reduce((a, r) => a + r.u, 0) / R.length).toFixed(1)}瓶`); } }
return out.join('\n');
