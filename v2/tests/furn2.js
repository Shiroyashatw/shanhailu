// 家具、罈缸籃桶箱（V2-9N）：每件每鎮有圖、樣子夠多、六鎮用料不同；只換圖——大小、格子沒動；warm 完進圖不再畫；家具的圖示跟擺出來的同一張
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } }), errs = [];
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '../index.html')); await p.waitForFunction(() => typeof S !== 'undefined' && S && P);
  const r = await p.evaluate(() => {
    const fail = [], ck = (c, t) => { if (!c) fail.push(t); }, filled = (c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 128) n++; return n; };
    window.requestIdleCallback = () => 0; closePanel(); headClose(); let kinds = 0, imgs = 0;
    const TOWNS = YN_TOWNS.slice(1), MULTI = ['BED', 'TABLE', 'CHAIR', 'STOOL', 'BENCH', 'CABINET', 'POT', 'BARREL', 'CRATE', 'SACKS', 'MAT', 'ZD_MAT', 'COAL', 'CANDLE', 'STOVE', 'FIREPAN', 'ZB_BRAZIER', 'WATERJAR', 'WINEJARS'];
    for (const o in YN_S) { const n = Object.keys(O).find(n => O[n] === +o), s = OBJSPR[o]; if (!s) { fail.push(n + ' 沒有圖'); continue; }
      const w0 = s.w, h0 = 16 - s.oy; variantOf(+o, 1, 1, 1); variantOf(+o, 1, 1, 1); const X = YN_X[o]; ck(X, n + ' 沒接上'); if (!X) continue; kinds++; const v = s.v, seen = TOWNS.map(() => new Set());
      TOWNS.forEach((t, j) => { for (let i = 0; i < X.M; i++) { const f = v[(j + 1) * X.M + i]; ck(f && f.length && f[0].width === w0 && f[0].height === h0, `${n} ${t} ${i} 大小不對`); ck(f.length === v[0].length || X.n0 <= i && i < X.N, `${n} 格數不對`); ck(filled(f[0]) > 40, `${n} ${t} ${i} 太空`); seen[j].add(f[0].toDataURL()); imgs++; } });
      if (MULTI.includes(n)) TOWNS.forEach((t, j) => ck(seen[j].size >= 2 && (n === 'SACKS' || seen[j].size >= Math.min(3, X.M)), `${n} ${t} 只有 ${seen[j].size} 種`));
      if (YN[n] && YN[n].fn && !['ZD_SHELF', 'HST_SHELF', 'YZH_SHELF', 'TEABASK', 'COALBASK'].includes(n)) for (let i = 0; i < 6; i++) for (let j = 0; j < i; j++) ck([...seen[i]].some(u => !seen[j].has(u)), `${n} ${TOWNS[i]} 跟 ${TOWNS[j]} 一模一樣`);
    }
    // 六張鎮圖：挑到的樣子是那座鎮的；有指定的（桌上擺什麼、鐵箱）照指定；畫過以後格子沒變；warm 完再畫不多畫
    const sum = () => { let h = 0; for (let k = 0; k < MW * MH; k++) h = (h * 31 + (OB[k] || 0) * 7 + (OVAR[k] || 0) + (passable(k % MW, k / MW | 0) ? 3 : 0)) | 0; return h; }, used = {};
    for (const [j, m] of TOWNS.entries()) { mapArrays(m); CUR_MAP = m; const h0 = sum(), on = new Set();
      for (let k = 0; k < MW * MH; k++) if (YN_S[OB[k]] && !NODE_AT[k]) on.add(OB[k]);
      for (const o of on) { let n = 0; while (OBJSPR[o].warm() && n++ < 200); ck(n < 200, m + ' warm 停不下來'); }
      const n0 = YN_CNT.n; for (let k = 0; k < MW * MH; k++) { const o = OB[k]; if (!on.has(o) || NODE_AT[k]) continue; const X = YN_X[o], v = variantOf(o, k % MW, k / MW | 0, k), i = v % X.M; ck((v / X.M | 0) === j + 1, `${m} 的 ${ODEF[o].n} 用了別鎮的料`); ck(OBJSPR[o].v[v % OBJSPR[o].v.length], `${m} ${o} 沒有第 ${v} 種`); if (k in OVAR && !YK_LIST[o]) ck(i === OVAR[k] % X.n0, `${m} 指定的樣子變了`); (used[m] = used[m] || new Set()).add(v + ':' + o); }
      ck(YN_CNT.n === n0, `${m} warm 完又畫了 ${YN_CNT.n - n0} 張`); ck(sum() === h0, m + ' 的格子變了'); used[m] = used[m].size;
    }
    // 家具：佈置那一排的圖示＝擺出來的圖（屏風六鎮各一幅，圖示跟著鎮換，在 furn3.js 查）
    for (const id in HOME_FURN) { const D = HOME_FURN[id], s = OBJSPR[D.o]; if (D.icon || D.floor || D.o === O.HM_SCREEN) continue; ck(s && s.v[0], id + ' 沒有圖'); if (!s) continue; const a = s.v[0][0].toDataURL(); for (const k of [5, 500, 5000]) { if (D.plant) continue; OVAR[k] = 0; const v = variantOf(D.o, k % MW, k / MW | 0, k) % s.v.length; delete OVAR[k]; ck(s.v[v][0].toDataURL() === a, id + ' 擺出來跟圖示不一樣'); } }
    return { fail, kinds, imgs, used };
  }).catch(e => ({ fail: ['evaluate ' + e.message] }));
  // 換季重建後還接得上，畫得出來
  const d = await p.evaluate(() => { const fail = []; gotoMap('zhennan', 50, 40); closePanel(); headClose(); for (let i = 0; i < 2; i++) draw(performance.now()); S.t += 90 * 1440; for (let i = 0; i < 3; i++) draw(performance.now()); const o = O.BED; variantOf(o, 1, 1, 1); variantOf(o, 1, 1, 1); if (YN_X[o].s !== OBJSPR[o]) fail.push('換季後沒接上'); return { fail }; }).catch(e => ({ fail: ['evaluate2 ' + e.message] }));
  console.log(JSON.stringify({ kinds: r.kinds, imgs: r.imgs, used: r.used }));
  const fail = r.fail.concat(d.fail, errs); console.log(fail.length ? 'FAIL ' + JSON.stringify(fail.slice(0, 40), null, 1) : 'furn2 ok'); await b.close(); process.exit(fail.length ? 1 : 0);
})();
