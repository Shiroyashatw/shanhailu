// V2-PB：鐵鋪與客棧的附屬擺設（art_hero.js）放得出來、不擋路、讀檔後還在；爐照屋子選對圖。用法：node v2/tests/hero.js
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch(), errs = [], fail = [], ok = (c, m) => { if (!c) fail.push(m); };
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForTimeout(500);
  const ev = (f, a) => p.evaluate(f, a);
  await ev(() => { newGame(); closePanel(); });
  const check = () => ev(() => {
    const out = { miss: [], cut: [], var: [] }, m = mapId();
    const blocked = (k, skip) => { const o = OB[k]; return !!(o && !skip.has(k) && ODEF[o] && ODEF[o].b); };
    // 從屋子的門走得到哪些格（skip：當成沒擺的格子）
    const reach = (B, skip) => { const seen = new Set(), q = B.doors.map(d => K(d[0], d[1])); q.forEach(k => seen.add(k));
      while (q.length) { const k = q.pop(), x = k % MW, y = (k / MW) | 0; for (const [dx, dy] of DIRS) { const nx = x + dx, ny = y + dy; if (nx < B.x || ny < B.y || nx >= B.x + B.w || ny >= B.y + B.h) continue; const n = K(nx, ny); if (seen.has(n) || blocked(n, skip)) continue; seen.add(n); q.push(n); } }
      return seen; };
    const mine = new Set();
    for (const [x, y, o] of HERO_PUT[m]) { const k = K(x, y); if (OB[k] !== o) out.miss.push(`${m} ${x},${y} ${ODEF[o].n}→${OB[k] && ODEF[OB[k]] ? ODEF[OB[k]].n : OB[k]}`); else mine.add(k); }
    for (const B of BLD) {
      if (![...mine].some(k => BIN[k] === BIDX[B.id])) continue;
      const before = reach(B, mine), after = reach(B, new Set());
      for (const k of before) if (!mine.has(k) && !after.has(k)) out.cut.push(`${B.id} 走不到 ${k % MW},${(k / MW) | 0}`);
      for (let y = B.y; y < B.y + B.h; y++) for (let x = B.x; x < B.x + B.w; x++) {   // 原本摸得到的東西（櫃台、爐、箱、床）還摸得到
        const k = K(x, y); if (mine.has(k) || !OB[k] || isWallObj(OB[k]) || !blocked(k, new Set())) continue;
        const nb = DIRS.map(([dx, dy]) => K(x + dx, y + dy));
        if (nb.some(n => before.has(n)) && !nb.some(n => after.has(n))) out.cut.push(`${B.id} 摸不到 ${ODEF[OB[k]].n} ${x},${y}`);
      }
      for (const d of Object.values(DEF)) for (const q of d && d.pos && (d.map || 'wild') === m ? [d.pos, d.bed, ...(d.sched || []).map(s => [s[1], s[2]])] : []) if (q && mine.has(K(q[0], q[1]))) out.cut.push(`${B.id} 壓到 ${d.n} 的站位`);
    }
    for (let k = 0; k < MW * MH; k++) if (OB[k] === O.FURNACE) { const id = BLD[ZN[k]] ? BLD[ZN[k]].id : ''; const want = /smith|forge/.test(id) ? 0 : /inn/.test(id) ? 1 : 2; if (OVAR[k] % 3 !== want) out.var.push(`${id} 爐 ${OVAR[k]}`); }
    return out;
  });
  const res = {};
  for (const m of ['wild', 'guandao', 'zhenxi']) {
    await ev((m) => { if (mapId() !== m) gotoMap(m, 50, 40); }, m);
    const r = res[m] = await check();
    ok(!r.miss.length, '擺設沒放上去 ' + r.miss.join('；'));
    ok(!r.cut.length, '擺設擋路 ' + r.cut.join('；'));
    ok(!r.var.length, '爐的圖選錯 ' + r.var.join('；'));
  }
  // 撞上去：只說一句，不出錯
  const bump = await ev(() => { gotoMap('wild', 98, 24); P.x = 98; P.y = 24; const n = S.log.length; tryMove(0, -1); return S.log.slice(n).map(l => l.t).join('/'); });
  ok(/風箱/.test(bump) || /推一拉/.test(bump), '撞風箱沒有說明 ' + bump);
  // 存檔讀回來（舊存檔沒有這幾件，地圖是讀檔時重蓋的）：一樣長得出來
  await ev(() => { gotoMap('guandao', 30, 38); save(); });
  await p.reload(); await p.waitForFunction(() => typeof S !== 'undefined' && S && P);
  const after = await ev(() => ({ map: mapId(), ok: HERO_PUT[mapId()].every(([x, y, o]) => OB[K(x, y)] === o) }));
  ok(after.map === 'guandao' && after.ok, '讀檔後擺設不見了 ' + JSON.stringify(after));
  console.log(JSON.stringify({ res, bump, after }));
  console.log('ERRS', JSON.stringify(errs.slice(0, 5)));
  await b.close();
  if (fail.length || errs.length) { console.log('FAIL\n' + fail.join('\n')); process.exit(1); }
  console.log('hero ok');
})();
