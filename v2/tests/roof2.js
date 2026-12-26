// V2-A4 有頂的東西：開關前後大小、錨點、樣子數、格數、每格毫秒都一樣；每個樣子都有圖、跟舊的不同；照鎮換料的六鎮兩兩不同；冬天跟平常不同；地圖的物件一格沒動。用法：node v2/tests/roof2.js
const { chromium } = require('playwright');
const grab = () => {
  const SN = (s) => { setSeason(s); buildObjSprites(); buildTownSprites(); buildWildSprites(); buildSwampSprites(); buildMistSprites(); buildRoadSprites(); };
  const ink = (c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 200) n++; return n / (c.width * c.height); };
  const out = { obj: {}, map: {} }; let r0 = 1; Math.random = () => (r0 = r0 * 16807 % 2147483647) / 2147483647;
  for (const s of [1, 3]) { SN(s); for (const id in ZC) {
    const o = +id, n = ZC[id].n, r = out.obj[n] = out.obj[n] || { kit: !!YN_S[o] && !YN[n], town: !!ZC[id].o.town, sn: !!ZC[id].o.sn }, sp = OBJSPR[o], n0 = sp.v.length; const base = []; for (let i = 0; i < n0; i++) base.push(sp.v[i]);
    r['s' + s] = base.map(v => v.map(c => c.toDataURL())); if (s === 3) continue;
    Object.assign(r, { ox: sp.ox, oy: sp.oy, ms: sp.ms || 0, wh: base.map(v => v.map(c => c.width + 'x' + c.height)).join(), ink: Math.min(...base.flat().map(ink)) });
    if (r.town && !window.ZC_OFF) { variantOf(o, 1, 1, -1); variantOf(o, 1, 1, -1); const X = YN_X[o]; r.tw = X && X.s === OBJSPR[o] ? YN_TOWNS.slice(1).map((t, j) => Array.from({ length: X.M }, (_, i) => OBJSPR[o].v[(j + 1) * X.M + i][0].toDataURL())) : null; }
  } }
  for (const m of ['wild', 'guandao', 'zhenxi', 'zhenbei', 'zhendong', 'zhennan', 'kunlun', 'front']) { r0 = 1; mapArrays(m); let h = 7; for (let k = 0; k < MW * MH; k++) { h = Math.imul(h ^ OB[k] ^ (GR[k] << 12), 16777619); h = Math.imul(h ^ ((OVAR[k] || 0) + (passable(k % MW, k / MW | 0) ? 99 : 0)), 16777619); } out.map[m] = h; }
  return out;
};
(async () => {
  const b = await chromium.launch(), fail = [], ck = (c, t) => { if (!c) fail.push(t); }, R = [];
  for (const off of [true, false]) {
    const p = await b.newPage({ viewport: { width: 1280, height: 800 } }); p.on('pageerror', e => fail.push('PAGEERR ' + e.message)); p.on('console', m => { if (m.type() === 'error') fail.push(m.text()); });
    await p.addInitScript((o) => { window.ACT_FAST = true; window.NO_TUT = 1; window.STIR_OFF = true; window.ZC_OFF = o; window.requestIdleCallback = () => 0; let r = 1; Math.random = () => (r = r * 16807 % 2147483647) / 2147483647; }, off);
    await p.goto('file://' + require('path').resolve(__dirname, '../index.html')); await p.waitForFunction(() => typeof S !== 'undefined' && S && P); R.push(await p.evaluate(grab)); await p.close();
  }
  const [A, B] = R, L = Object.keys(B.obj); ck(L.length >= 40, '重畫的只有 ' + L.length);
  for (const n of L) {
    const a = A.obj[n], c = B.obj[n]; for (const k of ['ox', 'oy', 'ms', 'wh']) ck(a[k] === c[k], `${n} 的 ${k} 變了：${a[k]} → ${c[k]}`);
    ck(!a.kit, n + ' 關掉了還在照鎮換色，不是原樣'); ck(c.ink > .15, `${n} 幾乎是空的 ${c.ink}`); c.s1.forEach((v, i) => v.forEach((u, f) => ck(u !== a.s1[i][f], `${n} 第 ${i} 個第 ${f} 格跟舊的一樣`)));
    if (c.sn) c.s1.forEach((v, i) => ck(v[0] !== c.s3[i][0], `${n} 第 ${i} 個冬天沒有雪`));
    if (c.town) { ck(c.tw, n + ' 沒接上六鎮'); (c.tw || []).forEach((T, i) => c.tw.slice(0, i).forEach((U, j) => T.forEach((u, k) => ck(u !== U[k], `${n} 第 ${k} 個：第 ${i} 鎮跟第 ${j} 鎮一樣`)))); }
  }
  for (const m in A.map) ck(A.map[m] === B.map[m], m + ' 的地圖變了');
  await b.close(); console.log(`重畫 ${L.length} 種、照鎮換料 ${L.filter(n => B.obj[n].town).length} 種、${L.reduce((s, n) => s + B.obj[n].s1.length, 0)} 個樣子`);
  if (fail.length) { console.log('FAIL ' + fail.length + '\n' + fail.slice(0, 40).join('\n')); process.exit(1); } console.log('roof2 PASS');
})();
