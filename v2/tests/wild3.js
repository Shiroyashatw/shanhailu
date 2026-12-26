// V2-A5 野外的岩壁、冰牆、霧牆、樹石：開關前後 GR／OB／OVAR／擋不擋路不變、連著六格不只一種樣子、每一種樹石有圖且大小錨點不變、會隨季節變的四季不同、進圖不慢過 15%
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html') + '?season=1&wx=clear&hour=12';
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } }), errs = []; p.setDefaultTimeout(600000);
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.addInitScript(() => { window.ACT_FAST = true; window.CHAT_OFF = 1; window.STIR_OFF = true; }); await p.goto(url); await p.waitForTimeout(500);
  const r = await p.evaluate(() => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const sw = (off) => { window.ZD_OFF = off; zdRe(); }, quiet = () => { S.ents = S.ents.filter(e => e.k !== 'mon'); };
    const sum = (a) => { let h = 5381; for (let i = 0; i < a.length; i++) h = Math.imul(h, 33) ^ (a[i] | 0); return h >>> 0; };
    const img = (c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; return sum(new Uint32Array(d.buffer)); };

    // 1. 只換畫：有岩壁、冰牆、霧的每一區，開跟關的地圖資料、擋不擋路一樣
    const maps = ['yanzhou', 'sanwei', 'ganyuan', 'zhennan', 'danhu', 'zhenbei', 'hanyuan', 'nanhuang', 'front', 'kunlun', 'wild'].filter(m => MAPS[m]);
    const state = (m) => { gotoMap(m, 56, 40); quiet(); draw(12345); const pa = []; for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) pa.push(passable(x, y) ? 1 : 0); return [sum(GR), sum(OB), sum(Object.entries(OVAR).flat().map(Number)), sum(pa)].join(); };
    for (const m of maps) { sw(true); const a = state(m); sw(false); const c = state(m); ok(a === c, `${m} 開關前後地圖不一樣 ${a}／${c}`); }

    // 2. 連著六格同一種牆，至少兩種樣子
    const seen = {};
    for (const m of maps) {
      gotoMap(m, 56, 40); quiet(); draw(12345); zdBuild();
      for (let y = 1; y < MH - 1; y++) for (let x = 0; x + 6 <= MW; x++) {
        const o = OB[K(x, y)], ice = ZDI.on.has(o); if (!ice && !ZDM[o]) continue; const key = m + ' ' + ODEF[o].n + o; if ((seen[key] || 0) >= 12) continue;
        let run = true; for (let i = 1; i < 6; i++) if (OB[K(x + i, y)] !== o) run = false; if (!run) continue;
        const n = new Set(Array.from({ length: 6 }, (_, i) => img(ice ? zdIceCell(x + i, y) : zdCell(x + i, y)))).size; ok(n >= 2, `${key} (${x},${y}) 六格只有 ${n} 種`); seen[key] = (seen[key] || 0) + 1; x += 5;
      }
    }
    out.walls = seen; ok(Object.keys(seen).length >= 8, '量到的牆不到八種');

    // 3. 樹石：有圖、大小錨點跟原來一樣、原來會隨季節變的四季都不同
    const names = Object.keys(ZDT), look = (n) => { const s = OBJSPR[O[n]], c = s.v[0][0]; return [c.width, c.height, s.ox, s.oy, s.v[0].length, s.ms || 0].join(); };
    out.redrawn = names.length; ok(names.length >= 30, `重畫的不到三十種（${names.length}）`);
    const seasons = () => { const a = {}; for (const n of names) a[n] = []; for (let s = 0; s < 4; s++) { setSeason(s); zdRe(); for (const n of names) a[n].push(img(OBJSPR[O[n]].v[0][0])); } setSeason(1); zdRe(); return a; };
    window.ZD_OFF = true; zdRe(); const l0 = names.map(look), s0 = seasons(); window.ZD_OFF = false; zdRe(); const l1 = names.map(look), s1 = seasons();
    names.forEach((n, i) => {
      ok(l0[i] === l1[i], `${n} 大小、錨點或格數變了 ${l0[i]}／${l1[i]}`); const s = OBJSPR[O[n]], cnt = (a) => new Set(a).size;
      for (const f of s.v.flat()) ok(img(f) !== img(mkc(f.width, f.height)[0]), `${n} 有空的圖`);
      ok(s1[n].every((h, q) => h !== s0[n][q]), `${n} 沒有換到新的畫法`); ok(cnt(s1[n]) >= cnt(s0[n]), `${n} 原來四季 ${cnt(s0[n])} 種，現在 ${cnt(s1[n])} 種`);
      if (!ZDT[n].st && ZDT[n].n > 1) ok(ZDT[n].n >= 3 && cnt(s.v.map(v => img(v[0]))) === s.v.length, `${n} 樣子不到三種或有重複`);
    });

    // 4. 進圖：每一趟都從沒有快取開始，畫出第一張為止
    out.ms = {};
    const med = (a) => a.sort((p, q) => p - q)[a.length >> 1];
    // 機器忙時單輪會抖：開、關各三次取中位數，超過就重量，最多三輪都超過才算慢
    for (const m of ['yanzhou', 'sanwei', 'danhu', 'zhenbei']) {
      let a, c, n = 0;
      do {
        const T = { on: [], off: [] };
        for (let i = 0; i < 4; i++) for (const k of i & 1 ? ['on', 'off'] : ['off', 'on']) { sw(k === 'off'); gotoMap('wild', 60, 56); quiet(); draw(12345); GCACHE.clear(); GROUND = []; const t = performance.now(); gotoMap(m, 56, 40); draw(12345); vg.getImageData(0, 0, 1, 1); if (i) T[k].push(performance.now() - t); }
        a = med(T.off); c = med(T.on);
      } while (c > a * 1.15 && ++n < 3);
      out.ms[m] = [Math.round(a), Math.round(c), n + 1]; ok(c <= a * 1.15, `${m} 進圖慢了：${a | 0}→${c | 0} 毫秒`);
    }
    sw(false); return { fail, out };
  });
  if (errs.length) r.fail.push('頁面錯誤：' + errs.slice(0, 3).join('｜')); console.log(JSON.stringify(r.out)); console.log(r.fail.length ? 'wild3 FAIL ' + r.fail.join('；') : 'wild3 ok'); await b.close(); process.exit(r.fail.length ? 1 : 0);
})();
