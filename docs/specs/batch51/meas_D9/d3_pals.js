// 3 十二位同伴：走上去幫忙／站著等，對劫匪 2、狼 3、一隻首領（各格 掉命/勝率 比不帶少幾成）；另量裝備不夠的首領（不帶勝率 <30%）。走上去：怪貼著同伴就走過去，同伴擋在面前就等一手（不跟他換位；第一版量法會換到他前面去）
const N = A.n || 30, out = [], X = AX, Y = AY; save = () => {};
for (let y = Y - 9; y <= Y + 9; y++) for (let x = X - 14; x <= X + 14; x++) { const k = K(x, y); OB[k] = 0; GR[k] = G.GRASS; ZN[k] = -1; BIN[k] = -1; ROAD[k] = 0; }
const SC = { 劫匪2: [0, 'wild', ['bandit', 'bandit']], 狼3: [1, 'wild', ['wolf', 'wolf', 'wolf']], 豕狼: [1, 'wild', ['BOSS1']], 陸吾T3: [3, 'kunlun', ['klx_luwu']], 陸吾T2: [2, 'kunlun', ['klx_luwu']], 開明獸T2: [2, 'kunlun', ['klx_kaiming']] };
SC.豕狼[2] = [Object.keys(FOE).find(k => FOE[k].name === '豕狼')];
const one = (sc, who, go) => { const [, map, ms] = SC[sc]; let l = 0, w = 0, dn = 0, tn = 0; for (let i = 0; i < N; i++) { fresh(map, [X, Y]); S.elg = []; EL_AT.clear(); S.yf = null; S.ents = []; let e = null;
  if (who) { e = mkNpc(DEF[who]); e.x = X + 1; e.y = Y; S.ents.push(e); yfS().cur = { d: who, t0: S.t, ord: 'fight' }; yfM(who); e.mhp = e.hp = Math.round(maxHp() * YF_N.HP); e.yh = [e.hp, e.mhp]; e.follow = 1; e.yf = 1; }
  const fs = ms.map((m, j) => { const o = mkMon(m, X - 5, Y - 1 + j, 'f' + S.uid++); o.aw = 1; o.seen = S.t; o.hx = o.x; o.hy = o.y; S.ents.push(o); return o; }), h = P.hp, lv = () => fs.filter(live); let j = 0;
  for (; j < 150 && lv().length && !S.over; j++) { for (const o of lv()) { o.seen = S.t; o.aw = 1; } P.fat = 10; P.sat = 80; P.corrupt = 0; const a = lv().find(o => mdist(o, P) === 1); if (a) { hit1(a); continue; }
    const q = go && e && lv().find(o => mdist(o, e) <= 1); if (q && mdist(q, P) <= 5) { const c = findPath(P, P.x, P.y, q.x, q.y, 500), n = c && c.length > 1 && c[c.length - 1]; if (n && !entAt(n % MW, (n / MW) | 0) && tryMove(n % MW - P.x, ((n / MW) | 0) - P.y)) continue; } endTurn(); }
  l += (h - Math.max(0, S.over ? 0 : P.hp)) / h; if (!lv().length && !S.over) w++; if (e && !e.yf) dn++; tn += j; S.over = null; S.map = 'wild'; } return { l: l / N, w: w / N, dn, n: tn / N }; };
for (const go of A.go || [1, 0]) for (const sc of A.sc || Object.keys(SC)) { await tick(); wear(kit(SC[sc][0])); const sd = window.SD, b = one(sc, null, go), c = [];
  for (const d of A.w || Object.keys(YF_WHO)) { await tick(); window.SD = sd; const r = one(sc, d, go); c.push([DEF[d].n, r, 1 - r.l / b.l]); }
  out.push(`${go ? '走上去' : '站著等'} ${sc}：不帶 掉${pct(b.l)}勝${pct(b.w)} ${b.n.toFixed(0)}手｜` + c.map(([n, r, s]) => `${n} ${pct(r.l)}/${pct(r.w)} 省${pct(s)}${r.dn ? ' 倒' + r.dn : ''}`).join('｜') + `｜平均省 ${pct(c.reduce((a, q) => a + q[2], 0) / c.length)}、最少 ${pct(Math.min(...c.map(q => q[2])))} 最多 ${pct(Math.max(...c.map(q => q[2])))}`); }
return out.join('\n');
