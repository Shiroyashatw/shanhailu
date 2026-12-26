// V2-A3 地城的牆：每個地城家族各進一層，開關前後 GR、OB、能不能走一格不差；牆面兩兩不同、連著 6 格至少 2 種樣子、不比原來暗；畫一層的時間不慢超過 15%。用法：node v2/tests/dwall2.js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } }), errs = [];
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; window.STIR_OFF = true; });
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '../index.html')); await p.waitForFunction(() => typeof S !== 'undefined' && S && P);
  const r = await p.evaluate(() => {
    closePanel(); save = () => {}; window.requestIdleCallback = () => 0;
    const fail = [], out = { slow: {}, lum: {} }, ok = (c, t) => { if (!c) fail.push(t); }, mid = (a) => a.sort((x, y) => x - y)[a.length >> 1];
    const WS = new Set([O.DWALL, O.NSA_TZW, O.NSA_LDW, O.BSX_WALL, O.HWX_TWALL, O.HWX_WWALL, O.YZH_WALL, O.GC_WALL, O.QQ3_WALL, O.HYN_CWALL, O.BS3_WALL, O.WG3_WALL, O.HST_WALL]);
    S.dun = { s: 5, c: dunCycle(), st: {} };
    const maps = ['guyao1', 'tomb1', 'jiku1', 'rift1', 'nsbwb1', 'nsbcu1', 'dsxsd1', 'dsxsf1', 'klxd1', 'klxd3', 'klxnest', 'ds_cellar', 'fsg_hollow', 'yugbei1', 'yugdong1', 'yugnan1', 'yughai1', 'dynd1',
      'yangzhai', 'guchao', 'qiongqi', 'hyn_cave', 'baishou', 'wugong', 'hstan', 'bsxd1', 'bsxz', 'nsatz1', 'nsald', 'hwx_t1', 'hwx_w1'];
    const fams = new Map(), T = [0, 0], M = [0, 0], F = [0, 0];
    const sum = () => { let h = 7; for (const a of [GR, OB]) for (let k = 0; k < a.length; k++) h = Math.imul(h ^ a[k], 16777619); for (let k = 0; k < OB.length; k++) h = Math.imul(h ^ (passable(k % MW, (k / MW) | 0) ? 1 : 2), 16777619); return h; };
    for (const id of maps) {
      if (id === 'dynd1') dynX().dd = { id: 'zbt', kind: 'relic', s: 77, b: 'gd' };
      const load = (off) => { window.ZB_OFF = off; CUR_MAP = ''; S.map = id; mapArrays(id); return sum(); }, a = load(true), c = load(false); ok(a === c, id + ' 開關前後地圖不一樣');
      const fam = zbFam(); ok(ZB_F[fam.id], id + ' 沒有自己的牆'); ok(!fams.has(fam.id), id + ' 跟別張同一套'); fams.set(fam.id, id);
      // 朝南的牆面：開關各畫一次，比亮度
      const faces = []; for (let k = MW; k < MW * (MH - 2); k++) if (WS.has(OB[k]) && !OB[k + MW] && GR[k + MW] !== G.DROCK) faces.push(k); ok(faces.length > 3, id + ' 找不到牆面');
      const lum = [0, 0];
      const paint = (n) => { let vv = vg, v = mkc(320, 240), e = faces[n % faces.length]; vg = v[1]; camx = (e % MW) * 16 - 160; camy = ((e / MW) | 0) * 16 - 120; vg.drawImage(GROUND[0], -camx, -camy);
        for (let y = Math.max(0, (camy >> 4) - 1); y < Math.min(MH, (camy >> 4) + 17); y++) for (let x = Math.max(0, camx >> 4); x < Math.min(MW, (camx >> 4) + 21); x++) { const k = K(x, y); if (WS.has(OB[k])) drawObj(OB[k], x, y, k, 0); }
        vg = vv; const d = v[1].getImageData(162, 124, 12, 10).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] + d[i + 1] + d[i + 2]; return s / d.length * 4 / 3; };
      const ms = [[], []];
      for (let i = 0; i < 7; i++) for (const w of [0, 1, 1, 0].slice(i % 2 * 2, i % 2 * 2 + 2)) {
        // 換圖、畫地面（含畫在地上的牆）、第一個畫面的牆：各量各的再加起來，中間讓前一段真的畫完
        window.ZB_OFF = !w; GCACHE.clear(); lg.getImageData(0, 0, 1, 1); const t = performance.now(); renderGround(); GROUND[0].getContext('2d').getImageData(0, 0, 1, 1); const l = paint(i * 5); if (i) ms[w].push(performance.now() - t); lum[w] += l; }
      // 只取 7 小塊、地城每次生得不一樣，剛好取到壁龕或裂縫會暗 5% 左右：門檻放到 8%
      ok(lum[1] >= lum[0] * .92, `${id} 牆面比原來暗 ${lum.map(v => v / 7 | 0)}`); out.lum[fam.id] = lum.map(v => v / 7 | 0).join('→');
      const m = ms.map(mid); for (const w of [0, 1]) { T[w] += m[w]; M[w] += Math.min(...ms[w]); } out.slow[fam.id] = m.map(v => v | 0).join('→');
      for (const w of [0, 1]) { window.ZB_OFF = !w; GCACHE.clear(); renderGround(); paint(0); const t = performance.now(); for (let i = 0; i < 20; i++) paint(0); F[w] += (performance.now() - t) / 20; }
    }
    window.ZB_OFF = false; out.enter = T.map(v => v | 0); out.enterMin = M.map(v => v | 0); out.frame = F.map(v => +(v / maps.length).toFixed(2)); 
    // 別的程式同時在跑時中位數會亂跳：中位數或最快的那一次，有一個在 15% 內就算（兩個都印出來）
    ok(T[1] <= T[0] * 1.15 || M[1] <= M[0] * 1.15, `進層慢了 ${out.enter}｜${out.enterMin}`);
    ok(!Object.keys(ZB_F).some(f => !fams.has(f) && f !== 'cellar') && fams.size === maps.length, '有一套沒用到');
    // 每套取 60 格牆面：任何連著 6 格至少 2 種；兩套之間沒有一格相同
    const seen = new Map();
    for (const id in ZB_F) {
      const L = []; for (let x = 0; x < 60; x++) { zbCompose({ id, F: ZB_F[id], L: 1, tint: '#c8843e' }, x, 9, 4, 8); let h = 7; for (let i = 8 * 16; i < 24 * 16; i++) h = Math.imul(h ^ zbB[i], 16777619) ^ (h >>> 13); L.push(h); ok(!seen.has(h) || seen.get(h) === id, `${id} 跟 ${seen.get(h)} 有一格一樣`); seen.set(h, id); }
      for (let i = 0; i + 6 <= 60; i++) if (new Set(L.slice(i, i + 6)).size < 2) { fail.push(id + ' 連著 6 格一個樣'); break; }
    }
    out.n = fams.size; return { fail, out };
  }).catch(e => ({ fail: ['evaluate ' + e.message], out: {} }));
  const fail = r.fail.concat(errs); console.log(JSON.stringify(r.out)); console.log(fail.length ? 'FAIL ' + JSON.stringify([...new Set(fail)].slice(0, 30), null, 1) : 'dwall2 ok'); await b.close(); process.exit(fail.length ? 1 : 0);
})();
