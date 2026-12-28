// 5 真的地城房間裡弓弩邊退邊射：三座地城，每一層的怪各從牠真的位置、玩家在 5 步外看得到的格子開打（一次一隻，其他先拿掉）；同一批開局再用同檔的刀打
const N = A.n || 3, out = [], GO = { 亂葬古窯: [() => { gotoMap('wild', ...GY_MOUTH); dunEnter(); }, ['guyao1', 'guyao2'], 1], 沉淵祭窟: [() => jkEnter(), ['jiku1', 'jiku2', 'jiku4'], 1], 帝之下都: [() => klxdEnter(), ['klxd1', 'klxd3', 'klxd5'], 3] };
const dist = (x, y) => { const D = new Map([[K(x, y), 0]]); let q = [[x, y]]; for (let d = 1; d < 12 && q.length; d++) { const n = []; for (const [a, b] of q) for (const [i, j] of DIRS) { const k = K(a + i, b + j); if (!inb(a + i, b + j) || D.has(k) || !passable(a + i, b + j)) continue; D.set(k, d); n.push([a + i, b + j]); } q = n; } return D; };
const TK = new Set(); const fight = (m, spot, at, pol, map) => { fresh(null, at); S.map = map; const e = mkMon(m.mon, spot[0], spot[1], 'q' + S.uid++); Object.assign(e, { dun: 1, boss: m.boss, elite: m.elite, aw: 1, seen: S.t, hx: spot[0], hy: spot[1], hp: m.mhp, mhp: m.mhp }); S.ents = [e]; const h0 = P.hp; let n = 0; dunSee();
  while (n < 200 && !S.over && live(e)) { n++; e.aw = 1; e.lost = 0; e.ret = 0; e.klxCalm = 0; P.sat = 80; P.corrupt = 0; closePanel(); headClose(); const d = mdist(e, P);
    if (pol === 'hit') { if (d > 1) waitTurn(); else hit1(e); continue; }
    if (d <= 2 && pol === 'kite') { const D = dist(e.x, e.y), c = DIRS.map(([a, b]) => [a, b, D.get(K(P.x + a, P.y + b)) || 0]).filter(([a, b, v]) => v > (D.get(K(P.x, P.y)) || 0) && !entAt(P.x + a, P.y + b) && ![O.DSTAIR_DN, O.DSTAIR_UP, O.DSTAIR_OUT].includes(OB[K(P.x + a, P.y + b)])).sort((a, b) => b[2] - a[2])[0]; if (c && tryMove(c[0], c[1])) continue; }
    if (d <= 6 && los(P.x, P.y, e.x, e.y)) playerShoot(e); else waitTurn(); }
  const r = [S.over ? 1 : (h0 - Math.max(0, P.hp)) / h0, !S.over && !live(e) ? 1 : 0, n]; S.over = null; return r; };
for (const nm in GO) { const [go, maps, t] = GO[nm], T = {}; let cnt = 0, rooms = 0;
  P.wounds = []; go(); closePanel(); headClose();
  for (const mp of maps) { S.over = null; P.hp = maxHp(); if (mapId() !== mp) gotoMap(mp, P.x, P.y); const M = S.ents.filter(e => e.k === 'mon' && e.dun && !e.dead).map(e => ({ mon: e.mon, x: e.x, y: e.y, boss: e.boss, elite: e.elite, mhp: e.mhp, bs: !!FOE[e.mon].boss })); S.ents = [];
    for (const m of M) { await tick(); const D = dist(m.x, m.y), c = [...D].filter(([k, d]) => d === 5 && los(k % MW, (k / MW) | 0, m.x, m.y) && !OB[k]).map(q => q[0]); if (!c.length) continue; cnt++;
      for (let i = 0; i < N * (m.bs ? 5 : 1); i++) { const k = c[(i * 7) % c.length], at = [k % MW, (k / MW) | 0]; for (const [q, w, pol] of [['刀', 'dao', 'hit'], ['弓退射', 'gong', 'kite'], ['弓站射', 'gong', 'far']]) { wear(kit(t, w)); const r = fight(m, [m.x, m.y], at, pol, mp), g = (m.bs ? '首領・' + FOE[m.mon].name : '一般') + '｜' + q, s = T[g] || (T[g] = [0, 0, 0, 0]); s[0] += r[0]; s[1] += r[1]; s[2] += r[2]; s[3]++; } } } }
  out.push(`${nm}（T${t}，${cnt} 隻）`); for (const g in T) { const s = T[g]; out.push(`  ${g}：掉 ${pct(s[0] / s[3])} 勝 ${pct(s[1] / s[3])} ${(s[2] / s[3]).toFixed(1)}手（${s[3]} 場）`); } }
return out.join('\n');
