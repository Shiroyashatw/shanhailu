// V2-A2 六鎮以外的屋簷與牆：開關前後地圖資料不動、各處的簷（連六鎮）兩兩不同、每棟屋子四個角都有角飾、簷不蓋門窗、柵與帳壁接得起來、進圖不變慢
// 用法：node v2/tests/wall4.js
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch(), errs = []; let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } }); p.setDefaultTimeout(600000); p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { window.ACT_FAST = true; window.RS = 7; Math.random = () => ((RS = Math.imul(RS, 1103515245) + 12345 & 0x7fffffff) / 0x7fffffff); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html'), { waitUntil: 'commit' }); await p.waitForFunction(() => document.readyState === 'complete' && typeof S !== 'undefined' && S && P);
  await p.evaluate(() => { window.zfGo = (m) => { const M = MAPS[m]; gotoMap(m, ...(M.start || M.enter || [52, 40])); closePanel(); }; window.zfFlip = (off) => { window.ZF_OFF = off; GCACHE.clear(); WALLC.clear(); }; });
  const maps = await p.evaluate(() => Object.keys(ZF_M).filter(m => m !== 'wild')), all = [...maps, 'wild', 'front', 'kunlun']; ok(maps.length === 15, '十五處外區有自己的料：' + maps);
  for (const m of all) {
    const r = await p.evaluate((m) => {
      zfGo(m); const h = (a) => { let x = 7; for (const v of typeof a === 'string' ? [...a].map(c => c.charCodeAt(0)) : a) x = (Math.imul(x, 31) + (v | 0)) | 0; return x; };
      const bin0 = h(BIN), sum = () => { renderGround(); draw(performance.now()); const go = new Uint8Array(MW * MH); for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) go[K(x, y)] = passable(x, y) ? 1 : 0; return [h(GR), h(OB), h(JSON.stringify(OVAR)), h(BIN), h(go)].join(); };
      zfFlip(true); const a = sum(); zfFlip(false); const c = sum();
      // 每棟屋子的外角都畫一次，再查角飾登記（沒有建築表的用量出來的）
      const out = { same: a === c && h(BIN) === bin0, miss: [], n: 0, fall: 0, homes: 0, doors: 0, low: [], gap: [] };
      if (ZF_M[m]) {
        const L = (m === 'wild' ? [] : ZF_B).concat(BLD.filter(q => bldOn(q, m) && (m !== 'wild' || /^hut/.test(q.id)))), V = m === 'wild' ? BIN : zfBin(); out.homes = L.length;
        const wall = (x, y) => { const g = mkc(16, 28)[1]; drawWall(g, OB[K(x, y)], 0, 12, x, y, y < MH - 1 && isWallObj(OB[K(x, y + 1)]), 0); };
        for (const q of L) for (const [x, y] of [[q.x, q.y], [q.x + q.w - 1, q.y], [q.x, q.y + q.h - 1], [q.x + q.w - 1, q.y + q.h - 1]]) { if (!isWallObj(OB[K(x, y)]) || OB[K(x, y)] === O.WALL_R || (BLD[V[K(x, y)]] || ZF_B[V[K(x, y)] - ZF_B0]) !== q) continue; out.n++; wall(x, y); const t = ZA_CORN.get(m + ':' + K(x, y)); if (!t || !ZA_CORNERS[t]) out.miss.push([q.id, x, y].join()); if (t === 'fall') out.fall++; }
        // 門窗那一格：簷最多到牆面第 3 列
        const W = ZF_M[m].wall, M = W.shop || W.hut || W.hall;
        for (let k = 0; k < OB.length; k++) { const o = OB[k]; if (o !== O.DOOR && o !== O.WIN_H && o !== O.WIN_S) continue; const x = k % MW, y = k / MW | 0; if (isWallObj(OB[k + MW])) continue; out.doors++; const g = mkc(16, 28)[1]; yjCap(g, M, 0, 12, x, y, 8); if (g.getImageData(0, 15, 16, 13).data.some(v => v)) out.low.push(x + ',' + y); }
      }
      // 柵、帳壁：左右、上下相接的那一邊不是空的
      for (const o in Object.assign({}, ZA_FENCE, ZF_FENCE)) for (const mk of [10, 5]) { const im = zaFenceImg(+o, mk, 0), g = im.getContext('2d'), x0 = im.width / 2 - 8, solid = (...a) => { const d = g.getImageData(...a).data; for (let i = 3; i < d.length; i += 4) if (d[i] > 200) return 1; return 0; }; if (mk === 10 ? !solid(x0, 0, 1, 32) || !solid(x0 + 15, 0, 1, 32) : !solid(x0, 14, 16, 3) || !solid(x0, 30, 16, 2)) out.gap.push(ODEF[o].n + mk); }
      return out;
    }, m);
    ok(r.same, m + '：開關前後 GR、OB、OVAR、BIN、可走格一樣'); if (r.homes) ok(r.n >= r.homes && !r.miss.length, `${m}：${r.homes} 棟、${r.n} 個外角都有角飾 ${r.miss.slice(0, 6).join(' ')}`);
    if (m === 'miaoqun') ok(r.fall > 0, `廢廟塌掉的角 ${r.fall} 個`); if (r.doors) ok(!r.low.length, `${m}：${r.doors} 格門窗，簷都沒蓋過第 3 列 ${r.low.slice(0, 6)}`); ok(!r.gap.length, m + '：柵與帳壁接得起來 ' + r.gap);
  }
  // 屋簷取樣：一塊 48×8；顏色不同，花樣（只看明暗）也不同
  const px = await p.evaluate(() => { const o = {}, T = Object.assign({}, ...Object.keys(ZA_T).map(m => ({ [m]: ZA_T[m].home || Object.values(ZA_T[m])[0] })), ...Object.keys(ZF_T).map(m => ({ [m + (ZA_T[m] ? '_hut' : '')]: Object.values(ZF_T[m])[0] })), { miaoqun_hut: ZF_T.miaoqun.hut }); for (const m in T) { const S1 = zaCook(T[m], m + ':test4'), a = []; for (let v = 0; v < 8; v++) for (let u = 0; u < 48; u++) { const c = ZA_MAT[S1.m](v, u, S1, 2) >>> 0; a.push([c & 255, c >> 8 & 255, c >> 16 & 255]); } o[m] = { m: S1.m, a }; } return o; });
  const N = Object.keys(px), near = [], mats = maps.map(m => px[m].m), town = ['wild', 'guandao', 'zhenxi', 'zhenbei', 'zhendong', 'zhennan'].map(m => px[m].m);
  for (let i = 0; i < N.length; i++) for (let j = i + 1; j < N.length; j++) { const A = px[N[i]].a, B = px[N[j]].a, d = A.reduce((s, q, k) => s + (Math.abs(q[0] - B[k][0]) + Math.abs(q[1] - B[k][1]) + Math.abs(q[2] - B[k][2]) > 40), 0) / A.length; if (d < .5) near.push(N[i] + '/' + N[j] + ' ' + d.toFixed(2)); }
  ok(!near.length, N.length + ' 種屋簷兩兩不同 ' + near); ok(new Set(mats).size === maps.length && !mats.some(m => town.includes(m)), '十五處用十五種畫法，跟六鎮都不同：' + mats);
  // 進圖：畫地＋第一拍，開關各三次輪流量，取中位數
  const t = await p.evaluate((L) => { const o = {}, med = (a) => a.sort((x, y) => x - y)[a.length >> 1]; for (const m of L) { zfGo(m); const T = [[], []]; for (let i = 0; i < 4; i++) for (const off of [1, 0]) { zfFlip(!!off); const t0 = performance.now(); renderGround(); draw(t0); cv.getContext('2d').getImageData(0, 0, 1, 1); if (i) T[off ? 0 : 1].push(performance.now() - t0); } o[m] = T.map(a => Math.round(med(a))); } return o; }, all);
  const s = (i) => Object.values(t).reduce((a, v) => a + v[i], 0); ok(s(1) < s(0) * 1.15, `進圖時間 改前 ${s(0)}ms、改後 ${s(1)}ms（${JSON.stringify(t)}）`);
  ok(!errs.length, '沒有錯誤 ' + errs.join('|'));
  await b.close(); process.exit(fails ? 1 : 0);
})();
