// V2-5E 試作：寫實比例的人（art_char3.js）。用法：node v2/tests/char3.js；失敗結束碼 1。
// 查：每個頭、身體、手上、背上的零件 × 三向 × 六格都畫得出來、尺寸對、不是空的；走路四格不一樣；開關關著時整個畫面跟沒載入這支檔時逐像素一樣；開著時用新畫法、不報錯。
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch(); let fails = 0; const errs = [], ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
  const open = async (skip) => {
    const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
    p.on('pageerror', e => errs.push(e.message));
    if (skip) await p.route('**/art_char3.js', r => r.fulfill({ contentType: 'text/javascript', body: '' }));
    await p.addInitScript(() => { window.ACT_FAST = true; let s = 7; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647; window.requestAnimationFrame = () => 0; performance.now = () => 50000; Date.now = () => 1.7e12; window.reseed = () => { s = 7; }; });
    await p.goto('file://' + path.resolve(__dirname, '../index.html'));
    await p.waitForFunction(() => typeof S !== 'undefined' && S && P, null, { polling: 100 });
    return p;
  };
  // 時間、亂數都釘住，直接叫 draw，回畫面的雜湊
  const hash = (p, tall) => p.evaluate((tall) => {
    reseed();
    newGame(); closePanel(); SHL_TIME.weatherHere = () => 'clear'; window.CE_TALL = tall; ANIM.clear(); FLASH.clear(); FLOATS.length = 0;
    S.ents.forEach((e, i) => { e._seed = i; }); P._seed = 1; draw(50000);
    const d = ctx.getImageData(0, 0, cv.width, cv.height).data; let h = 0; for (let i = 0; i < d.length; i++) h = (Math.imul(h, 31) + d[i]) | 0; return h;
  }, tall);
  const p = await open(false);
  const r = await p.evaluate(() => {
    const bad = [], B = { hair: '#3a2a22', skin: 1, cloth: '#5a6a72', pants: '#4a4038' }, L = [];
    for (const head in CE_HEADS) L.push({ ...B, head, body: 'tunic' }, { ...B, head, body: 'kid', kid: 1 });
    for (const body in CE_BODIES) L.push({ ...B, head: 'short', body }, { ...B, head: 'hat', body, build: 'stout' });
    for (const hand in CE_HAND) L.push({ ...B, head: 'short', body: 'robe', hand });
    for (const back in CE_BACK) L.push({ ...B, head: 'short', body: 'tunic', back });
    for (const k of ['head', 'body', 'hand', 'back']) for (const v in CE_AS[k]) L.push({ ...B, head: 'short', body: 'tunic', [k]: v });
    for (const l of L) for (const d of [0, 1, 2]) {
      const seen = new Set();
      for (let f = 0; f < 6; f++) {
        const c = ceSprite(l, d, f), px = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0, foot = 0;
        for (let i = 3; i < px.length; i += 4) if (px[i]) { n++; if ((i >> 2) >= 16 * (c.height - 2)) foot++; }
        if (c.width !== 16 || c.height !== (l.kid ? 18 : 26) || n < (l.kid ? 90 : 150) || !foot) bad.push([JSON.stringify(l), d, f, n, foot].join(' '));
        if (f > 1) seen.add(c.toDataURL());
      }
      if (seen.size < 3) bad.push('走路的格太少 ' + JSON.stringify(l) + d + ':' + seen.size);
    }
    const w = (o) => Object.values(o).flatMap(h => [...h.f, ...h.s]).filter(x => x.length !== 15).length;
    return { n: L.length, bad, w: w(CE_HEADS) + w(CE_BODIES) + w({ k: CE_KID }) };
  });
  ok(!r.bad.length, r.n + ' 種樣子 × 三向 × 六格都畫得出來 ' + r.bad.slice(0, 4).join('；'));
  ok(r.w === 0, '每一列都是 15 字');
  await p.evaluate(() => CE_SPR.clear());
  const q = await open(true), q2 = await open(true), hq = await hash(q2, 0), h0 = await hash(q, 0), h1 = await hash(p, 0), used = await p.evaluate(() => CE_SPR.size), h2 = await hash(p, 1), used2 = await p.evaluate(() => CE_SPR.size);
  ok(h0 === hq, '沒有這支檔的兩頁畫出來一樣（比對本身可靠）');
  ok(h0 === h1 && !used, '開關關著：跟沒有這支檔逐像素一樣');
  ok(h2 !== h1 && used2 > 0, '開關開著：畫面上的人用新比例（' + used2 + ' 張）');
  ok(!errs.length, '沒有錯誤 ' + errs.join('；'));
  await b.close(); process.exit(fails ? 1 : 0);
})();
