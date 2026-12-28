// 6 騎馬：騎著被盯上（1 格、3 格外）→ 騎著跑、下馬跑；騎著撞上去打（自動下馬）、先下馬再打。摔馬照平常的機率
const N = A.n || 60, out = []; P.gold = 9999; mountBuy('hy'); const M0 = JSON.stringify(S.mount); window.MT_FALL = mtFall(); { const F = UI.flash; UI.flash = (e) => { if (e === P && mountRiding() && rnd() < mtFall()) { FALL++; mountFall(); } }; } let FALL = 0;
out.push(`摔馬機率 ${mtFall()}、一步 ${mtStat('time')} 分、上馬 ${rideFx().on} 分、下馬 ${rideFx().off} 分`);
const run = (m, map, how, d) => { fresh(map); S.mount = JSON.parse(M0); Object.assign(S.mount, { map, lost: null, ride: /騎/.test(how) ? 1 : 0, x: 3, y: 3 }); if (S.mount.xr) { S.mount.xr.r = 0; S.mount.xr.w = 0; } mountSync(); const e = mkMon(m, AX + d, AY, 'q' + S.uid++); e.aw = 1; e.seen = S.t; S.ents = [e]; const h0 = P.hp, f0 = FALL; let n = 0;
  if (/跑/.test(how)) while (n < 160 && !S.over && live(e) && e.aw && P.x > 4) { n++; P.sat = 80; if (!tryMove(-1, 0)) break; }
  else while (n < 100 && !S.over && live(e)) { n++; e.hx = e.x; e.hy = e.y; e.seen = S.t; P.sat = 80; if (mdist(e, P) > 1) { waitTurn(); continue; } hit1(e); }
  const r = [S.over ? 1 : (h0 - Math.max(0, P.hp)) / h0, S.over ? 0 : /跑/.test(how) ? (e.aw ? 0 : 1) : live(e) ? 0 : 1, n, FALL - f0]; S.over = null; S.map = 'wild'; S.mount = { own: 0 }; return r; };
for (const t of A.t || [0, 1, 2, 3]) { wear(kit(t)); for (const [how, d] of [['走路跑', 1], ['騎著跑', 1], ['走路跑', 3], ['騎著跑', 3], ['走路打', 1], ['騎著打', 1]]) { await tick(); const s = [0, 0, 0, 0]; for (const m of MOB[t]) for (let i = 0; i < N; i++) run(m, RINGM[t], how, d).forEach((v, j) => { s[j] += v; }); const q = N * MOB[t].length; out.push(`T${t} ${how}（隔 ${d} 格）：掉 ${pct(s[0] / q)} 成 ${pct(s[1] / q)} ${(s[2] / q).toFixed(1)}步 摔 ${pct(s[3] / q)}`); } }
return out.join('\n');
