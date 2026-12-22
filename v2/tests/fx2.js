// V2-5D 特效的接線（art_fx2.js）：包的那幾層回傳值照舊、各種兵器記對圖、會心／架住有加、每一種每一格畫得出來、演完會清掉、
// 丟出去的東西落地前地上的火不先出現、閃白時 FLASH 與 vg 有還回去。用法：node v2/tests/fx2.js
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } }), errs = [];
  await p.addInitScript(() => { window.NO_TUT = 1; window.ACT_FAST = true; });
  p.on('pageerror', e => errs.push('PAGEERR ' + (e.stack || e.message).split('\n').slice(0, 3).join(' ')));
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && P && MINI_BASE && typeof cdHit === 'function');
  const fail = await p.evaluate(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); };
    newGame(); closePanel(); SHL_TIME._force({ wx: 'clear', wind: 0 }); SHL_TIME.weatherHere = () => 'clear'; S.t = 30 * 1440 + 600; S.ents = S.ents.filter(e => e.k !== 'mon');
    let at; for (let y = 10; y < 70 && !at; y++) for (let x = 10; x < 90 && !at; x++) if ([0, 1, 2, 3].every(i => elBurnable(K(x + i, y)) && !elTown(x + i, y) && passable(x + i, y) && !entAt(x + i, y))) at = [x, y];
    P.x = at[0]; P.y = at[1]; P.hp = maxHp();
    const e = spawnFoe('wolf', P.x + 1, P.y); e.x = P.x + 1; e.y = P.y; e.hp = e.mhp = 500; e.aw = 1;
    const w0 = weaponType, kinds = () => CD_FX.map(f => f.k).join(' ');
    for (const w in CD_WPN) { weaponType = () => w; CD_FX.length = 0; const h = e.hp, d = strike(e, { mult: 1, label: '普攻', sure: 1, must: 1 }); ok(d > 0 && h - e.hp === d, w + ' 傷害回傳不對'); ok(kinds().includes(CD_WPN[w]) && kinds().includes('crit'), w + ' 的命中與會心：' + kinds()); }
    weaponType = w0;
    e.guard = 6; CD_FX.length = 0; strike(e, { mult: 1, label: '普攻', sure: 1 }); ok(kinds().includes('guard'), '架著防禦沒有鐵火花'); e.guard = 0;
    CD_FX.length = 0; e.bleed = 2; e.poison = 2; const h1 = e.hp; combatBeat(); ok(h1 - e.hp === 5 && kinds().includes('blood') && kinds().includes('poison'), '流血中毒一拍：' + kinds());
    CD_FX.length = 0; UI.flash(e); ok(kinds() === 'spark', '沒有專屬圖的挨打應該有火花：' + kinds());
    const [c, g] = mkc(80, 80); for (const k in CD_MS) for (let i = 0; i < 4; i++) for (let a = 0; a < 4; a++) { g.clearRect(0, 0, 80, 80); const o = { k, x: (camx + 32) / 16, y: (camy + 35) / 16, x0: (camx + 16) / 16, y0: (camy + 35) / 16, a, t0: 0 }; cdFxDraw(g, o, (i + .5) / 4 * CD_MS[k]); if (!g.getImageData(0, 0, 80, 80).data.some(v => v)) fail.push(`${k} 第 ${i} 格是空的`); }
    const now = performance.now(); CD_FX.length = 0; cdHit('slash', P, e, 1); drawSparks(now + 5000, false); ok(!CD_FX.length, '演完沒清掉');
    const v0 = vg, t = (Math.ceil(now / 110) * 110) + 60; FLASH.set(e.id, t + 200); drawEnt(e, [e.x, e.y, 0], t); ok(vg === v0 && FLASH.get(e.id) === t + 200, '閃白後 vg 或 FLASH 沒還回去'); FLASH.clear();
    S.ents = S.ents.filter(x => x !== e); P.inv.push({ id: 'ex_fu_fire', n: 1 }); CD_LAND = 0; exThrow('ex_fu_fire', [1, 0]);
    const f = [...EL_AT.values()].find(q => q.f === 'fire'), q = f && CD_SEEN.get(f); ok(f && q && q.t0 === CD_LAND && CD_LAND > performance.now() - 200 && EX_FX[EX_FX.length - 1].it === 'ex_fu_fire', '火符：地上的火沒等落地');
    g.clearRect(0, 0, 80, 80); if (q) { elDrawFire(g, 20, 40, f.k, q.t0 - 50, false); ok(!g.getImageData(0, 0, 80, 80).data.some(v => v), '落地前就看到火'); elDrawFire(g, 20, 40, f.k, q.t0 + 50, false); ok(g.getImageData(0, 0, 80, 80).data.some(v => v), '落地後沒看到火'); }
    return fail;
  });
  fail.push(...errs); for (const f of fail) console.log('FAIL ' + f);
  console.log(fail.length ? `fx2：${fail.length} 項沒過` : 'fx2：全部通過'); await b.close(); process.exit(fail.length ? 1 : 0);
})();
