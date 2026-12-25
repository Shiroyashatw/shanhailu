// V2-9M 六鎮以外的地：換畫法不動地圖（跟擋掉 art_house3.js 的那一頁逐圖比）、用料表寫的地真的都在那張圖上、每種花樣 8×8 看不出重複、各聚落的街彼此不同、斷牆、時間
// 用法：node v2/tests/house3.js　　不存固定的雜湊：別人改地圖時這支不用跟著改
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch(), errs = []; let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
  const open = async (old) => {
    const p = await b.newPage({ viewport: { width: 1280, height: 800 } }); p.setDefaultTimeout(600000);
    await p.addInitScript(() => { window.ACT_FAST = true; window.RS = 7; Math.random = () => ((RS = Math.imul(RS, 1103515245) + 12345 & 0x7fffffff) / 0x7fffffff); });
    if (old) await p.route(/art_house3\.js/, r => r.abort()); else p.on('pageerror', e => errs.push(e.message));
    await p.goto('file://' + path.resolve(__dirname, '../index.html?season=1&wx=clear&hour=12'), { waitUntil: 'commit' }); await p.waitForFunction(() => document.readyState === 'complete' && typeof S !== 'undefined' && S && P);
    return p;
  };
  const OUTS = 'zhaoyao sanshen yanzhou hanyuan sanwei qingqiu fusang miaoqun danhu heishui ganyuan qigong kunlun'.split(' '), MINE = OUTS.concat('zhendong', 'zhennan', 'zhenbei', 'guandao', 'zhangze');
  // 有畫地的圖才真的畫（看畫地會不會動到資料）；時間取兩次裡短的
  const data = (maps) => {
    const h = (a) => { let x = 7; for (const v of a) x = (Math.imul(x, 31) + v) | 0; return x; }, out = {}, ms = {};
    for (const m of maps) { const M = MAPS[m]; RS = 99; gotoMap(m, ...(M.start || M.enter || [56, 40])); closePanel(); let g = 1e9, f = 1e9;
      for (let i = 0; i < 2; i++) { GCACHE.clear(); const t = performance.now(); renderGround(); GROUND[1].getContext('2d').getImageData(0, 0, 1, 1); g = Math.min(g, performance.now() - t); }
      out[m] = [h(GR), h(OB), h(Array.from(OB, (o, k) => (ODEF[o] && ODEF[o].b ? 2 : 0) + (DOORS[k] ? 1 : 0))), JSON.stringify(BLD.map(q => [q.id, q.wins, q.doors.map(d => [d[0], d[1]])]))].join('|');
      for (let i = 0; i < 4; i++) { const t = performance.now(); for (let j = 0; j < 3; j++) draw(t); f = Math.min(f, (performance.now() - t) / 3); } ms[m] = [Math.round(g), +f.toFixed(1)]; }
    return [out, ms];
  };
  const p0 = await open(true), p1 = await open(false), [d0, t0] = await p0.evaluate(data, MINE), [d1, t1] = await p1.evaluate(data, MINE), bad = MINE.filter(m => d0[m] !== d1[m]);
  ok(!bad.length, `${MINE.length} 張圖的 GR、OB、可走格、窗、門跟以前一樣 ${bad}`);
  const r = await p1.evaluate((OUTS) => {
    const out = { miss: [], same: {}, street: [], ruin: 0, step: '' }, all = {};
    for (const m of [...OUTS, 'zhendong', 'zhennan', 'zhenbei']) {
      const M = MAPS[m], T = YM_T[m] || YJ_T[m]; gotoMap(m, ...(M.start || M.enter || [56, 40])); closePanel(); const has = new Set(GR);
      for (const f of YM_T[m] ? ['by', 'pave', 'flat', 'earth'] : ['flat', 'earth']) for (const n in T[f]) { if (G[n] === undefined || !has.has(G[n])) out.miss.push(m + ':' + n); const s = T[f][n]; if (YJ_PAT[s[0]]) all[s[0]] = s[1]; }
      for (const n in T.fl) if (YJ_PAT[T.fl[n][0]]) all[T.fl[n][0]] = T.fl[n][1];
      for (const n in T.fl) if (/_/.test(n) && !BLD.some(q => q.id === n)) out.miss.push(m + ':' + n);
      if (YM_T[m]) { const s = Object.values(T.pave)[0] || Object.values(T.flat)[0]; out.street.push(s[0] + s[1]); }
    }
    for (const n in all) { const T = yjPat(n, all[n]), cell = (x, y) => { const a = []; for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) a.push(T.px[(y * 16 + j) * 128 + x * 16 + i]); return a.join(); }; let d = 0, c = 0;
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const q = cell(x, y); if (x < 7) { c++; if (cell(x + 1, y) !== q) d++; } if (y < 7) { c++; if (cell(x, y + 1) !== q) d++; } } out.same[n] = +(d / c).toFixed(2); }
    gotoMap('miaoqun', 56, 40); const s = new Set(); for (let k = 0; k < MW * MH; k++) if (OB[k] === O.WALL_R) { const [c, g] = mkc(16, 28); drawWall(g, O.WALL_R, 0, 12, k % MW, (k / MW) | 0, false, 0); s.add(c.toDataURL()); } out.ruin = s.size;
    return out;
  }, OUTS);
  // 省掉等一下會蓋掉的地（MAPS[圖].ground 包的那一層）：畫出來跟沒省的一樣（牆底下的看不到，不比）
  const skip = await p1.evaluate((OUTS) => { const px = () => new Uint32Array(GROUND[0].getContext('2d').getImageData(0, 0, MW * 16, MH * 16).data.buffer), bad = [];
    for (const sn of [0, 1, 2, 3]) for (const m of [...OUTS, 'zhendong', 'zhennan', 'zhenbei']) { SEASON = sn; const M = MAPS[m], f = M.ground, D = drawGround; gotoMap(m, ...(M.start || M.enter || [56, 40])); closePanel(); GCACHE.clear(); renderGround(); const a = px(); M.ground = f.raw; drawGround = D.raw; GCACHE.clear(); renderGround(); M.ground = f; drawGround = D; const c = px(); let n = 0; for (let i = 0; i < a.length; i++) if (a[i] !== c[i] && !isWallObj(OB[K((i % (MW * 16)) >> 4, (i / (MW * 16) | 0) >> 4)])) n++; if (n) bad.push(m + sn + ':' + n); } SEASON = 1; return bad; }, OUTS);
  ok(!skip.length, '省畫的地跟整張畫的一樣 ' + skip);
  ok(!r.miss.length, '用料表寫的地與房子，那張圖上都有 ' + r.miss.join(' '));
  ok(Object.values(r.same).every(v => v > .85), '每種花樣 8×8 看不出重複：' + JSON.stringify(r.same));
  ok(new Set(r.street).size === OUTS.length, `${OUTS.length} 處的街用料都不一樣`); ok(r.ruin > 20, `斷牆 ${r.ruin} 種缺口`);
  console.log('     [進圖畫地 ms, 一拍 ms]　改前 ' + JSON.stringify(t0) + '\n     　　改後 ' + JSON.stringify(t1));
  // 變慢沒有：機器忙的時候絕對毫秒不能信，只比「現在的畫法」是「原版畫法」的幾倍。兩種輪流量、各取最短的一次；全部的圖加起來比
  // 進圖：同一頁裡把 MAPS[圖].ground 與 drawGround 換回沒省畫的原版（raw）；一拍：擋掉 art_house3.js 的那一頁當原版，兩頁輪流
  const gr = await p1.evaluate((maps) => { let now = 0, raw = 0; const D = drawGround; SEASON = 1;
    for (const m of maps) { const M = MAPS[m], f = M.ground; if (!f || !f.raw) continue; gotoMap(m, ...(M.start || M.enter || [56, 40])); closePanel(); const best = [1e9, 1e9];
      for (let i = 0; i < 8; i++) { const o = i & 1; if (o) { M.ground = f.raw; drawGround = D.raw; } GCACHE.clear(); const t = performance.now(); renderGround(); GROUND[1].getContext('2d').getImageData(0, 0, 1, 1); best[o] = Math.min(best[o], performance.now() - t); M.ground = f; drawGround = D; }
      now += best[0]; raw += best[1]; } return [now, raw]; }, MINE);
  const beat = [0, 0], one = (m) => { const M = MAPS[m]; if (CUR_MAP !== m) { gotoMap(m, ...(M.start || M.enter || [56, 40])); closePanel(); draw(performance.now()); } let f = 1e9; for (let i = 0; i < 5; i++) { const t = performance.now(); draw(t); f = Math.min(f, performance.now() - t); } return f; };
  for (const m of MINE) { const f = [1e9, 1e9]; for (let i = 0; i < 6; i++) f[i & 1] = Math.min(f[i & 1], await (i & 1 ? p1 : p0).evaluate(one, m)); beat[0] += f[0]; beat[1] += f[1]; }
  const rg = gr[0] / gr[1], rb = beat[1] / beat[0]; console.log(`     進圖 現在／原版 ${gr.map(v => v.toFixed(0)).join('／')} ms＝${rg.toFixed(2)} 倍；一拍 ${beat[1].toFixed(1)}／${beat[0].toFixed(1)} ms＝${rb.toFixed(2)} 倍`);
  ok(rg < 1.15 && rb < 1.4, '進圖與一拍沒有明顯變慢（只比倍數）');
  ok(!errs.length, '沒有錯誤 ' + errs.join('|'));
  await b.close(); process.exit(fails ? 1 : 0);
})();
