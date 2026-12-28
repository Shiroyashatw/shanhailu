// 3 同伴與寵物：石敢（兵器多 6%、砸兩倍）、詹雲帆（四分之一機會擋半下）、朔（遠處射一箭）；護主的狗（0 級、3 級）、會用「去嚇」。單挑、三隻、首領
const N = A.n || 40, out = [];
let DOWN = 0; yfHome = (e, why) => { if (why === 'down') DOWN++; e.follow = 0; e.yf = 0; S.yf.cur = null; const i = S.ents.indexOf(e); if (i >= 0) S.ents.splice(i, 1); };
const npc = (d) => { const e = { id: 'yf' + S.uid++, k: 'npc', def: d, x: AX, y: AY - 1, hx: AX, hy: AY, hp: 50, mhp: 50, lvl: 5, st: 'n', inv: [], fx: 1, aff: 45, gold: 0 }; e.mhp = Math.max(50, Math.round(maxHp() * YF_N.HP)); e.hp = e.mhp; e.follow = 1; e.yf = 1; yfS().cur = { d, t0: S.t, ord: A.ord || 'fight' }; S.ents.push(e); };
const dog = (lv) => { const s = pwS(); s.list = []; const e = pwNew('dog', { af: ['hu', 'gan', 'diao'], xp: 99, ps: 'follow' }); e.lv = { hu: lv }; e.full = S.t + 99999; s.list.push(e); pwPlace(e); };
const HELP = A.h || { 石敢: () => npc('np_shigan'), 詹雲帆: () => npc('kl_cook'), 朔: () => npc('hyn_hunter'), 護主狗: () => dog(0), 護主狗三級: () => dog(3), 去嚇: () => dog(0) };
const set = (k) => ({ pre() { S.pw.list = []; yfS().cur = null; if (k) HELP[k](); }, act(L) { if (k !== '去嚇') return false; const p = pwCur(); if (!p || (p.sc || 0) > S.t || !xmScareAt(p)) return false; xmScare(p); return true; } });
for (const t of A.t || [1, 2, 3]) { wear(kit(t));
  const R = (ms, k, map, n) => many(Object.assign({ map: map || RINGM[t], ms }, set(k)), n);
  const line = async (nm, LL, n, map) => { const f = async (k) => { await tick(); return LL.map(ms => R(ms, k, map, n)); }, av = (a, q) => a.reduce((x, r) => x + r[q], 0) / a.length, b = await f(null), c = [`不帶 掉${pct(av(b, 'l'))}勝${pct(av(b, 'w'))} ${av(b, 'n').toFixed(1)}手`]; for (const k in HELP) { DOWN = 0; const r = await f(k); c.push(`${k} ${pct(av(r, 'l'))}/${pct(av(r, 'w'))} 省${pct(1 - av(r, 'l') / av(b, 'l'))}${DOWN ? ` 倒${pct(DOWN / n / LL.length)}` : ''}`); } out.push(`T${t} ${nm}：` + c.join('｜')); };
  await line('單挑', MOB[t].map(m => [m]), N); if (A.solo) continue; await line('三隻', MOB[t].slice(0, 4).map(m => [m, m, m]), Math.ceil(N / 2));
  for (const b of BOSS[t]) await line('首領 ' + FOE[b].name, [[b]], N, 'guyao1'); }
// 裝備不夠去打首領：帶了是不是就會贏
wear(kit(2)); for (const b of BOSS[3]) { await tick(); const c = [null, ...Object.keys(HELP)].map(k => { const r = many(Object.assign({ map: 'guyao1', ms: [b] }, set(k)), N); return `${k || '不帶'} ${pct(r.l)}/${pct(r.w)}`; }); out.push(`T2 打 ${FOE[b].name}：` + c.join('｜')); }
S.pw.list = []; return out.join('\n');
