// 花費：同一頁、開關交替（開 關 關 開 …）。野外 7 隻追著打、六狼圍攻、地城帶一位同伴＋一位幫手＋一隻寵物。一拍 worldStep 的毫秒；相對差＝開 ÷ 關 − 1
const N = A.n || 40, out = []; save = () => {}; playerDie = () => { P.hp = maxHp(); }; S.t = 30 * 1440 + 660; S.dun = { c: dunCycle(), s: 77 };
const pet = () => { const s = pwS(); s.list = []; const e = pwNew('dog', { af: ['hu'], xp: 99, ps: 'follow' }); e.full = S.t + 99999; s.list.push(e); pwPlace(e); };
const pals = () => { const e = mkNpc(DEF.np_shigan); placeNear(e, P.x, P.y); e.follow = 1; e.yf = 1; S.ents.push(e); S.yf = null; yfS().cur = { d: 'np_shigan', t0: S.t, ord: 'fight' }; yfM('np_shigan'); const q = mkNpc(DEF.fe_sold); placeNear(q, P.x, P.y); q.follow = 1; S.ents.push(q); pet(); };
const near = () => { for (let r = 3; r < 9; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const x = P.x + dx, y = P.y + dy; if (inb(x, y) && passable(x, y) && !entAt(x, y)) return [x, y]; } };
const T = (nm, L) => { for (const e of L) { e.hp = e.mhp = 1e6; } const R = { on: [], off: [] }, H = L.map(e => [e, e.x, e.y]), p0 = [P.x, P.y];
  for (let k = 0; k < N; k++) { const off = k % 4 === 1 || k % 4 === 2; if (A.sw !== 'we') window.WD_OFF = off ? 1 : 0; if (A.sw !== 'wd') window.WE_OFF = off ? 1 : 0; for (const [e, x, y] of H) { e.x = x; e.y = y; e._path = null; e.charged = 0; } [P.x, P.y] = p0; window.SD = 99 + (k >> 1);
    let t = 0; for (let i = 0; i < 25; i++) { P.hp = maxHp(); S.over = null; P.el = undefined; for (const e of L) { e.aw = 1; e.seen = S.t; e.lost = 0; e.ret = 0; } for (const e of S.ents) if (e.follow) { e.hp = e.mhp; e.dead = 0; } if (i % 5 === 4) { const d = DIRS.find(([a, b]) => passable(P.x + a, P.y + b) && !entAt(P.x + a, P.y + b)); if (d) { P.x += d[0]; P.y += d[1]; } } S.t += 2; const q = performance.now(); worldStep(ATB.BEAT); t += performance.now() - q; } (off ? R.off : R.on).push(t / 25); }
  window.WD_OFF = window.WE_OFF = 0; const m = (a) => { a.sort((x, y) => x - y); return a.slice(0, Math.ceil(a.length / 2)).reduce((x, y) => x + y, 0) / Math.ceil(a.length / 2); }; const a = m(R.on), b = m(R.off); out.push(`${nm}：開 ${a.toFixed(3)} 關 ${b.toFixed(3)} 毫秒　${a > b ? '+' : ''}${Math.round((a / b - 1) * 100)}%`); };
const wild = () => { gotoMap('wild', 60, 45); S.ents = S.ents.filter(e => e.k !== 'mon'); for (let y = 36; y <= 54; y++) for (let x = 48; x <= 74; x++) { const k = K(x, y); OB[k] = 0; GR[k] = G.GRASS; ZN[k] = -1; } P.x = 60; P.y = 45; };
for (let g = 0; g < (A.g || 2); g++) {
  wild(); T('野外 7 隻追著打', ['wolf', 'wolf', 'boar', 'bandit', 'bandit', 'deserter', 'boar'].map((m, i) => { const e = mkMon(m, 54 + i * 2, 41 + (i % 2) * 8, 'p' + i); S.ents.push(e); return e; }));
  wild(); T('六狼圍攻', [0, 1, 2, 3, 4, 5].map(i => { const e = mkMon('wolf', 57 + i, 42, 'q' + i); S.ents.push(e); return e; }));
  wild(); pals(); T('帶兩位同伴＋寵物，六狼', [0, 1, 2, 3, 4, 5].map(i => { const e = mkMon('wolf', 57 + i, 42, 'q' + i); S.ents.push(e); return e; }));
  gotoMap('rift4', 60, 45); { const M = S.ents.filter(e => e.k === 'mon' && !e.dead), e0 = M[0]; P.x = e0.x; P.y = e0.y; const c = near(); P.x = c[0]; P.y = c[1]; M.sort((a, b) => mdist(a, P) - mdist(b, P)); const L = M.slice(0, 6); S.ents = S.ents.filter(e => e.k !== 'mon' || L.includes(e)); S.pw.list = []; pals(); T('地城帶兩位同伴＋寵物，' + L.length + ' 隻', L); S.ents = S.ents.filter(e => !e.follow); S.yf = null; S.pw.list = []; }
}
return out.join('\n');
