// V2-A1 六鎮的屋簷、牆面、城牆與柵：開關前後地圖資料不動、六鎮的簷兩兩不同、每棟屋子四個角都有角飾、簷不蓋門窗、柵接得起來、進圖不變慢
// 用法：node v2/tests/wall3.js
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch(), errs = []; let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } }); p.setDefaultTimeout(600000); p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { window.ACT_FAST = true; window.RS = 7; Math.random = () => ((RS = Math.imul(RS, 1103515245) + 12345 & 0x7fffffff) / 0x7fffffff); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html'), { waitUntil: 'commit' }); await p.waitForFunction(() => document.readyState === 'complete' && typeof S !== 'undefined' && S && P);
  await p.evaluate(() => { window.zaGo = (m) => { const M = MAPS[m]; gotoMap(m, ...(M.start || M.enter || [52, 40])); closePanel(); }; window.zaFlip = (off) => { window.ZA_OFF = off; GCACHE.clear(); WALLC.clear(); }; });
  const towns = await p.evaluate(() => Object.keys(ZA_T)); ok(towns.join() === 'wild,guandao,zhenxi,zhenbei,zhendong,zhennan', '六鎮都有自己的料：' + towns);
  for (const m of towns) {
    const r = await p.evaluate((m) => {
      zaGo(m); const h = (a) => { let x = 7; for (const v of typeof a === 'string' ? [...a].map(c => c.charCodeAt(0)) : a) x = (Math.imul(x, 31) + (v | 0)) | 0; return x; };
      const sum = () => { renderGround(); draw(performance.now()); const go = new Uint8Array(MW * MH); for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) go[K(x, y)] = passable(x, y) ? 1 : 0; return [h(GR), h(OB), h(JSON.stringify(OVAR)), h(go)].join(); };
      zaFlip(true); const a = sum(); zaFlip(false); const c = sum();
      // 每一格牆、門都畫一次，再查角飾登記
      const wall = (x, y) => { const o = OB[K(x, y)], [q, g] = mkc(16, 28); if (o === O.DOOR) drawDoor(g, 0, 12, false, x, y, O.WALL_H, false, null); else drawWall(g, o, 0, 12, x, y, y < MH - 1 && isWallObj(OB[K(x, y + 1)]), 0); return q; };
      const miss = [], n = [0, 0]; for (const q of BLD) { if (/tower/.test(yjMat(OB[K(q.x, q.y)], q.x, q.y, WALLPAL[O.WALL_H]).cap[0])) continue;
        for (const [x, y] of [[q.x, q.y], [q.x + q.w - 1, q.y], [q.x, q.y + q.h - 1], [q.x + q.w - 1, q.y + q.h - 1]]) { const o = OB[K(x, y)]; if (!isWallObj(o) || o === O.WALL_T || BLD[BIN[K(x, y)]] !== q) continue; n[0]++; wall(x, y); if (!ZA_CORN.has(m + ':' + K(x, y))) miss.push([q.id, x, y].join()); } }
      // 門窗那一格：簷最多到牆面第 3 列
      const low = []; for (let k = 0; k < OB.length; k++) { const o = OB[k]; if (o !== O.DOOR && o !== O.WIN_H && o !== O.WIN_S) continue; const x = k % MW, y = k / MW | 0; if (isWallObj(OB[k + MW])) continue; n[1]++;
        const [q, g] = mkc(16, 28); yjCap(g, YJ_T[m].wall[Object.keys(YJ_T[m].wall)[0]], 0, 12, x, y, 8); if (g.getImageData(0, 15, 16, 13).data.some(v => v)) low.push(x + ',' + y); }
      // 屋簷取樣：民居的瓦一塊 16×8
      const S1 = zaCook(ZA_T[m].home || Object.values(ZA_T[m])[0], m + ':test'), px = []; for (let v = 0; v < 8; v++) for (let u = 0; u < 16; u++) { const c = ZA_MAT[S1.m](v, u, S1, 0) >>> 0; px.push([c & 255, c >> 8 & 255, c >> 16 & 255]); }
      // 柵：每一種接法的小圖都有畫、左右相接的那一邊不是空的
      const gap = []; for (const o in ZA_FENCE) { const g = zaFenceImg(+o, 10, 0).getContext('2d'), e = (x) => { const d = g.getImageData(x, 0, 1, 32).data; for (let i = 3; i < d.length; i += 4) if (d[i] > 200) return 1; return 0; }; if (!e(0) || !e(15)) gap.push(ODEF[o].n); }
      return { same: a === c, a, c, miss, n, low, px, gap };
    }, m);
    towns[m] = r.px;
    ok(r.same, m + '：開關前後 GR、OB、OVAR、可走格一樣'); ok(r.n[0] > 8 && !r.miss.length, `${m}：${r.n[0]} 個外角都有角飾 ${r.miss.slice(0, 6).join(' ')}`);
    ok(r.n[1] > 4 && !r.low.length, `${m}：${r.n[1]} 格門窗，簷都沒蓋過第 3 列 ${r.low.slice(0, 6)}`); ok(!r.gap.length, m + '：柵左右接得起來 ' + r.gap);
  }
  const near = []; for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) { const A = towns[towns[i]], B = towns[towns[j]], d = A.reduce((s, q, k) => s + (Math.abs(q[0] - B[k][0]) + Math.abs(q[1] - B[k][1]) + Math.abs(q[2] - B[k][2]) > 40), 0) / A.length; if (d < .5) near.push(towns[i] + '/' + towns[j] + ' ' + d.toFixed(2)); }
  ok(!near.length, '六鎮的屋簷兩兩不同 ' + near);
  // 進圖：畫地＋第一拍，開關各三次輪流量，取中位數
  const t = await p.evaluate((L) => { const o = {}, med = (a) => a.sort((x, y) => x - y)[a.length >> 1]; for (const m of L) { zaGo(m); const T = [[], []]; for (let i = 0; i < 4; i++) for (const off of [1, 0]) { zaFlip(!!off); const t0 = performance.now(); renderGround(); draw(t0); cv.getContext('2d').getImageData(0, 0, 1, 1); if (i) T[off ? 0 : 1].push(performance.now() - t0); } o[m] = T.map(a => Math.round(med(a))); } return o; }, [...towns]);
  const s = (i) => Object.values(t).reduce((a, v) => a + v[i], 0); ok(s(1) < s(0) * 1.15, `進圖時間 改前 ${s(0)}ms、改後 ${s(1)}ms（${JSON.stringify(t)}）`);
  ok(!errs.length, '沒有錯誤 ' + errs.join('|'));
  await b.close(); process.exit(fails ? 1 : 0);
})();
