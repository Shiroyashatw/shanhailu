// V2-B4 天氣與牆的修補：屋裡沒有雨雪、大雨加倍、隔牆頂沒有孤立的雪、同鎮舊攤棚色兩兩不同、水窪收得掉、只換畫的地圖資料不變
// 用法：node v2/tests/wx50.js
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch(), errs = []; let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } }); p.setDefaultTimeout(600000); p.on('pageerror', e => errs.push(e.message));
  // ev: null：這一天剛好排到雷陣雨的話，遠處那道閃電會畫過屋頂，不是雨絲
  // WA_OFF：這支驗雨絲；沿外牆滴下的簷水是 see51.js 的，那邊驗它只碰牆、不進屋
  await p.addInitScript(() => { window.WA_OFF = 1; window.ACT_FAST = true; window.STIR_OFF = true; window.EVT_OFF = true; });
  await p.goto('file://' + path.resolve(__dirname, '../index.html'), { waitUntil: 'commit' }); await p.waitForFunction(() => document.readyState === 'complete' && typeof S !== 'undefined' && S && P);
  await p.evaluate(() => {
    closePanel();
    window.go = (m, x, y) => { if (mapId() !== m) gotoMap(m, x, y); P.x = x; P.y = y; S.ents = S.ents.filter(e => e.k !== 'mon'); closePanel(); };
    window.at = (s, h, wx) => { let d = 5; while (TM.seasonOf(d * 1440 + 720) !== s) d++; S.t = (d + 6) * 1440 + h * 60; SHL_TIME._force({ wx, ev: null }); WXT = -1; };
    // 只收這一支粒子函式畫了什麼：把 vg 的 fillRect 換成記帳
    window.spy = (fn) => { const L = [], f0 = vg.fillRect; vg.fillRect = (x, y, w, h) => { L.push([x, y, w, h]); }; try { fn(); } finally { delete vg.fillRect; if (vg.fillRect !== f0) vg.fillRect = f0; } return L; };
  });

  // 屋裡：每一塊畫到的四個角都不在屋裡的格子上（遮罩那種蓋滿整個畫面的不算）
  for (const [m, x, y, s, wx] of [['zhenxi', 41, 23, 1, 'downpour'], ['zhenxi', 41, 23, 1, 'rain'], ['zhenbei', 60, 23, 3, 'snow'], ['zhenbei', 60, 23, 3, 'blizzard'], ['xibei', 63, 7, 3, 'snow'], ['xibei', 63, 7, 1, 'downpour'], ['miaoqun', 55, 9, 1, 'downpour'], ['kunlun', 72, 27, 1, 'downpour']]) {
    const r = await p.evaluate(([m, x, y, s, wx]) => {
      at(s, 11, wx); go(m, x, y); draw(1e5); const V = vdBin(), o = {};
      for (const off of [true, false]) { window.VD_OFF = off; let n = 0, bad = 0; for (let i = 0; i < 12; i++) for (const [a, c, w, h] of spy(() => wxParticles(2e5 + i * 377, 0, wxNow()))) { if (w > 40 || h > 40) continue; n++; if ([[a, c], [a + w - 1, c + h - 1]].some(([q, z]) => { const tx = (q + camx) >> 4, ty = (z + camy) >> 4; return inb(tx, ty) && V[K(tx, ty)] >= 0; })) bad++; } o[off ? 'off' : 'on'] = [n, bad]; }
      return o;
    }, [m, x, y, s, wx]);
    ok(r.on[0] > 50 && r.on[1] === 0 && r.off[1] > 0, `${m} ${wx}：屋裡的粒子 改前 ${r.off[1]}、改後 ${r.on[1]}（一共 ${r.on[0]}）`);
  }

  ok(await p.evaluate(() => { go('kunlun', 72, 27); const V = vdBin(); return V[K(70, 24)] >= 0 && V[K(78, 24)] >= 0 && V[K(86, 24)] >= 0 && V[K(72, 28)] < 0; }), '崑崙的帳裡算屋裡、帳外不算');

  // 大雨：露天處的雨條是原來兩倍以上，也比小雨多得多
  const n = await p.evaluate(() => {
    go('nanhuang', 60, 30); const c = (wx, off) => { at(1, 11, wx); window.VD_OFF = off; const L = spy(() => wxParticles(2e5, 0, wxNow())).filter(r => r[2] === 1 && r[3] > 1); return L.reduce((q, r) => q + r[3], 0); };
    const o = { was: c('downpour', true), now: c('downpour', false), rain: c('rain', false) }; window.VD_OFF = false; return o;
  });
  ok(n.now >= n.was * 2 && n.now > n.rain * 3, `大雨畫的雨（像素）改前 ${n.was}、改後 ${n.now}；小雨 ${n.rain}`);

  // 水窪：大雨時有、雨停一小時少一些、三小時後沒有；位置每次一樣
  const w = await p.evaluate(() => {
    at(1, 11, 'downpour'); go('zhenxi', 60, 40); draw(1e5); const t0 = S.t, w0 = SHL_TIME.weatherHere, cnt = () => { let n = [], d0 = vg.drawImage; vg.drawImage = (i, x, y) => { n.push(x + ',' + y); }; try { vdPuddles(0, 0, 0, MW - 1, MH - 1); } finally { delete vg.drawImage; if (vg.drawImage !== d0) vg.drawImage = d0; } return n; };
    SHL_TIME.weatherHere = (t) => (t <= t0 ? 'downpour' : 'clear'); const a = cnt(), a2 = cnt(); S.t = t0 + 60; const b = cnt(); S.t = t0 + 180; const c = cnt(); SHL_TIME.weatherHere = w0; S.t = t0; VD_WET.t = -1;
    return { a: a.length, same: a.join() === a2.join(), b: b.length, sub: b.every(v => a.includes(v)), c: c.length };
  });
  ok(w.a > 20 && w.same && w.b > 0 && w.b < w.a && w.sub && w.c === 0, '水窪：' + JSON.stringify(w));

  // 冬天：兩側都是屋裡的牆頂一點雪都沒有；朝外的還有
  for (const m of ['zhenxi', 'guandao', 'zhennan', 'zhenbei', 'zhendong', 'xibei', 'miaoqun', 'danhu']) {
    const r = await p.evaluate((m) => {
      at(3, 11, 'clear'); go(m, 5, 5); draw(1e5); const o = { n: 0, bad: 0, was: 0, out: 0 }, cnt = (s, x, y) => { const d = new Uint32Array(16 * 24).fill(1); zaSnow(d, s, 24, x, y); return d.reduce((q, v) => q + (v !== 1), 0); };
      for (let y = 1; y < MH - 1; y++) for (let x = 1; x < MW - 1; x++) { if (!isWallObj(OB[K(x, y)])) continue; const s = zaShape(x, y); if ((s.V && (s.sl || s.sr)) || (s.H && (s.su || s.sd))) { o.out += cnt(s, x, y) > 0; continue; } o.n++; o.bad += cnt(s, x, y) > 0; window.VD_OFF = true; o.was += cnt(s, x, y) > 0; window.VD_OFF = false; }
      return o;
    }, m);
    ok(!r.bad && r.out > 0, `${m}：隔牆頂 ${r.n} 格，有雪塊的 改前 ${r.was}、改後 ${r.bad}；朝外有雪 ${r.out} 格`);
  }

  // 舊攤子：六鎮各自的樣子裡，同一座鎮會一起出現的攤，棚（上面九列）兩兩不同；六鎮的滾邊也不同
  const st = await p.evaluate(() => {
    const out = {}, T = 'STALL MSTALL FSTALL FL_STALL JFSTALL SE_NSTALL YU_STALL TWSTALL WC_SHUTAN ZX_STALL'.split(' '), dif = (A, B) => Math.min(...[-2, -1, 0, 1, 2].map(s => dif1(A, B, s))), dif1 = (A, B0, s) => { let n = 0, t = 0; const B = s > 0 ? B0.slice(s * 56) : B0; if (s < 0) A = A.slice(-s * 56); for (let i = 0; i < Math.min(A.length, B.length); i += 4) { if (!A[i + 3] && !B[i + 3]) continue; t++; if (Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]) > 40) n++; } return n / (t || 1); };
    for (const m of ['zhenxi', 'wild', 'guandao', 'zhennan', 'zhenbei', 'zhendong']) {
      const seen = new Map();
      for (const [s, h] of [[0, 8], [0, 12], [1, 20], [3, 12]]) {
        at(s, h, 'clear'); go('nanhuang', 60, 30); go(m, 50, 40); seSync(); draw(1e5); if (s === 3) continue;
        for (let k = 0; k < OB.length; k++) { const n = T.find(n => O[n] === OB[k]); if (!n) continue; // 換季後第一次叫 variantOf 給的是舊號碼，叫兩次
        const vv = () => variantOf(OB[k], k % MW, k / MW | 0, k), v = (vv(), vv()), c = [].concat(OBJSPR[OB[k]].v[v])[0], i = n + ' ' + OVAR[k]; if (!seen.has(i)) seen.set(i, c.getContext('2d').getImageData(1, 2, 14, 6).data); }
      }
      const N = [...seen.keys()], near = []; for (let i = 0; i < N.length; i++) for (let j = i + 1; j < N.length; j++) { const d = dif(seen.get(N[i]), seen.get(N[j])); if (d < .3) near.push(N[i] + '~' + N[j] + ' ' + d.toFixed(2)); } out[m] = [N.length, near];
    }
    return out;
  });
  for (const m in st) ok(!st[m][1].length, `${m}：舊式攤 ${st[m][0]} 個，棚色兩兩不同 ${st[m][1].join('；')}`);

  // 只換畫：開關前後 GR、OB、OVAR、可走格一樣
  for (const m of ['zhenxi', 'guandao', 'zhenbei', 'zhendong', 'xibei', 'nanhuang', 'kunlun', 'miaoqun', 'zhangze', 'danhu']) {
    const r = await p.evaluate((m) => { at(0, 11, 'clear'); go(m, 50, 40); const f = (off) => { window.VD_OFF = off; vdRe(); draw(1e5); let x = 7; for (const A of [GR, OB]) for (const v of A) x = (Math.imul(x, 31) + v) | 0; let go = 0; for (let y = 0; y < MH; y++) for (let q = 0; q < MW; q++) go = (Math.imul(go, 31) + (passable(q, y) ? 1 : 0)) | 0; return x + '/' + go + '/' + JSON.stringify(OVAR).length; }; const a = f(true), c = f(false); return [a, c]; }, m);
    ok(r[0] === r[1], `${m}：開關前後 GR、OB、可走格一樣`);
  }

  // 每幀時間：大雨，開關交錯。量主執行緒的 CPU 時間（cpulib.js），不受機器忙不忙影響；門檻照舊
  await p.evaluate(() => { at(1, 11, 'downpour'); go('zhenxi', 60, 40); window.__t = 1e5; });
  const cpu = await require('./cpulib')(p), run = (off) => cpu((off) => { window.VD_OFF = off; for (let i = 0; i < 20; i++) { draw(__t += 16); vg.getImageData(0, 0, 1, 1); } window.VD_OFF = false; }, off);
  await run(false); await run(true); const c = await cpu.pair(() => run(false), () => run(true), 15), t = { off: c.b / 20, d: c.d / 20 };
  ok(t.d < t.off * .1 + .3, `大雨一幀 改前 ${t.off.toFixed(2)}ms、改後多 ${t.d.toFixed(2)}ms`);
  ok(!errs.length, '沒有錯誤 ' + errs.join('|'));
  await b.close(); process.exit(fails ? 1 : 0);
})();
