// V2-8W 光影：四段天色過渡沒有跳色、四季不同、夜裡地面不比舊的做法暗、兩盞燈疊起來更亮、勢力的燈保留光色、提燈跟著人、
// 窗光只在亮著的窗、火會閃而燈籠不閃、影子的長短、下雨才有反光、門額尺寸不變、不碰存檔、每拍時間
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && P);
  const r = await p.evaluate(() => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const lum = (c) => c[0] * .299 + c[1] * .587 + c[2] * .114;
    // 1. 天色：每半小時取一次，每一色一次最多變 65；每一分鐘最多變 3；頭尾接得上
    out.sky = {};
    for (let se = 0; se < 4; se++) for (const wx of ['clear', 'rain', 'snow']) {
      const a = [], step = (n, max, tag) => { for (let i = 0; i < n; i++) { const u = xwSky(i * 24 / n, se, wx), v = xwSky((i + 1) * 24 / n % 24, se, wx); if (u.some((q, j) => Math.abs(q - v[j]) > max)) fail.push(`${tag} 季${se} ${wx} 第 ${i} 格跳色 ${u}→${v}`); } };
      step(48, 65, '半小時'); step(1440, 3, '一分鐘'); for (let h = 0; h < 24; h += .5) a.push(xwSky(h, se, wx).join()); if (wx === 'clear') out.sky[se] = [a[0], a[12], a[24], a[37], a[42]];
    }
    const at = (h, se = 0, wx = 'clear') => xwSky(h, se, wx);
    { const [n, d, m, g] = [at(23), at(6.25), at(12), at(18.6)];
      ok(n[2] > n[0] + 30, '入夜不偏藍'); ok(d[0] > d[1] + 20 && d[2] > 180, '清晨不是粉橘'); ok(g[0] > g[2] + 60 && g[1] > g[2] + 40, '黃昏不是金的'); ok(Math.min(...m) >= 250, '春天正午不是白的'); }
    ok(new Set([0, 1, 2, 3].map(s => at(12, s).join())).size === 4 && at(12, 3)[2] > at(12, 3)[0] && at(12, 1)[0] > at(12, 1)[2], '四季的天色沒分');
    ok(lum(at(23, 3, 'snow')) > lum(at(23, 3)), '雪夜沒有比較亮');

    // 2. 夜裡地面（沒有燈的地方）不比舊的暗：舊的是蓋一層 rgba(8,12,40,夜色)
    for (let se = 0; se < 4; se++) for (const h of [21, 22, 0, 2, 4, 4.5]) for (const c of [[40, 40, 40], [90, 130, 70], [150, 140, 160], [30, 50, 90], [220, 225, 230]]) {
      const old = lum(c.map((v, j) => v * .32 + [8, 12, 40][j] * .68)), nw = lum(c.map((v, j) => v * at(h, se)[j] / 255 + XW_LIFT[j])); if (nw < old) fail.push(`季${se} ${h} 點 ${c} 比舊的暗 ${nw.toFixed(1)} < ${old.toFixed(1)}`);
    }

    // 畫面：時鐘自己給；AT_OFF 關掉一盞一盞亮、小動物，只看光
    let clock = 1e6; window.AT_OFF = 1; window.AM_OFF = 1; const Lx = lightC.getContext('2d');
    const go = (m, x, y, h, wx = 'clear', d = 14) => { if (mapId() !== m) gotoMap(m, x, y); P.x = x; P.y = y; S.t = d * 1440 + h * 60; SHL_TIME._force({ wx }); WXT = -1; closePanel(); headClose(); S.ents.forEach(e => { if (e.k === 'mon') e.dead = 1; }); };
    const frame = (dt = 40) => { clock += dt; NOW = clock; ANIM.clear(); draw(clock); };
    const map = (x, y) => { const q = Lx.getImageData(Math.round(x * 16 + 8 - camx), Math.round(y * 16 + 4 - camy), 1, 1).data; return [q[0], q[1], q[2]]; };
    // 3. 疊亮：人遠一點，兩盞燈中間比只有一盞亮
    go('wild', 40, 45, 23); const keep = LIGHTS.slice(); LIGHTS.length = 0;
    const A = { x: 46, y: 40, r: 3, o: O.LAMP }, B = { x: 49, y: 40, r: 3, o: O.LAMP };
    LIGHTS.push(A); frame(); const one = lum(map(47.5, 39.5)), dark = lum(map(47.5, 47)); LIGHTS.push(B); frame(); const two = lum(map(47.5, 39.5));
    out.stack = [dark, one, two].map(v => +v.toFixed(0)); ok(one > dark + 10 && two > one + 10, '兩盞燈沒有疊亮 ' + out.stack);
    // 4. 勢力的燈保留光色；沒給光色的是暖的
    LIGHTS.length = 0; LIGHTS.push(A, { x: 46, y: 49, r: 3.4, o: FDS_ID.heishui.lamp, c: FDS_SET.heishui.light }); frame();
    const w = map(46, 39.4), hs = map(46, 49); out.col = [w, hs]; ok(w[0] > w[2] + 30, '燈光不暖 ' + w); ok(hs[2] > hs[0] + 30, '黑水的燈不是青的 ' + hs);
    ok(XW.lights.some(l => l[3] === FDS_SET.heishui.light), '勢力燈的光色沒留'); for (const n in XW_LAMPC) ok(O[n] !== undefined && xwLampC({ o: O[n] }) === XW_LAMPC[n], n + ' 的光色沒對上');
    ok(FDS_ORDER.every(f => xwLampC({ o: FDS_ID[f].lamp, c: FDS_SET[f].light }) === FDS_SET[f].light), '有勢力的燈變色');
    // 5. 火會閃、燈籠不閃
    const wave = (L) => { LIGHTS.length = 0; LIGHTS.push(L); const s = new Set(); for (let i = 0; i < 10; i++) { frame(90); s.add(map(L.x + 1, L.y).join()); } return s.size; };
    out.wave = [wave({ x: 46, y: 41, r: 4, o: O.CAMPFIRE }), wave({ x: 46, y: 41, r: 4, o: O.LAMP })]; ok(out.wave[0] >= 3 && out.wave[1] === 1, '火與燈籠的閃法不對 ' + out.wave);
    // 6. 提燈跟著人
    LIGHTS.length = 0; const l0 = P.lights; P.lights = {}; frame(); const bare = lum(map(P.x + 3, P.y)); P.lights = { t: { until: S.t + 999, add: 3 } }; frame(); const lit = map(P.x + 3, P.y); P.x += 2; frame(); const mv = map(P.x + 3, P.y); P.lights = l0;
    ok(lum(lit) > bare + 20 && lit[0] > lit[2], '提燈沒照亮 ' + [bare, lit]); ok(Math.abs(lum(mv) - lum(lit)) < 3, '提燈的光沒跟著人走');
    LIGHTS.push(...keep);
    // 7. 窗光：只有亮著的屋子有；外面是牆的那一邊沒有
    go('wild', 84, 20, 22); const L1 = atLitFix; atLitFix = () => { LIT.length = 0; }; frame(); const w0 = XW.wins; const bi = BLD.findIndex(b => bldOn(b) && b.wins.some(([x, y]) => Math.abs(x - 84) < 11 && Math.abs(y - 20) < 7 && xwWinDir(b, x, y)));
    atLitFix = () => { LIT.length = 0; LIT[bi] = 1; }; frame(); out.wins = [w0, XW.wins, BLD[bi].wins.length]; ok(w0 === 0, '沒亮的窗也有光'); ok(XW.wins > 0 && XW.wins <= BLD[bi].wins.length, '亮著的窗沒有落地光 ' + out.wins);
    go('wild', 84, 20, 12); frame(); ok(XW.wins === 0 && !XW.lights.length, '白天還在畫燈'); atLitFix = L1;
    // 8. 影子：早上往西、黃昏往東且比正午長；雨天沒有
    const sun = (h, wx = 'clear') => xwSun(h, wx); ok(sun(7)[0] < -.4 && sun(18)[0] > .4 && Math.abs(sun(12)[0]) < .05 && sun(18)[1] > .1 && sun(23)[1] === 0 && sun(12, 'rain')[1] === 0, '太陽的影子不對'); ok(xwTall(O.TREE) > 0 && xwTall(O.CAMPFIRE) === 0, '樹沒有影子');
    // 9. 反光：下雨才有
    { const pix = (wx) => { go('wild', 84, 20, 22, wx); let n = 0; vg.fillRect = function () { n++; }; try { xwWet(clock, wx, camx >> 4, camy >> 4, (camx + VW) >> 4, (camy + VH) >> 4); } finally { delete vg.fillRect; } return n; }; out.wet = [pix('rain'), pix('clear'), pix('snow')]; ok(out.wet[0] > 20 && !out.wet[1] && !out.wet[2], '雨夜的反光不對 ' + out.wet); }
    // 10. 門額：16×14，跟立牌的牌面同一套（四角是圓的）
    for (const f of FDS_ORDER) { const c = fdsPlaque(f), q = (x, y) => c.getContext('2d').getImageData(x, y, 1, 1).data[3]; ok(c.width === 16 && c.height === 14, f + ' 門額尺寸變了'); ok(!q(0, 0) && !q(15, 0) && q(8, 7), f + ' 門額不是圓角'); }
    // 11. 不碰存檔
    go('wild', 84, 20, 20); frame(); const s0 = serialize(); for (let i = 0; i < 10; i++) frame(); ok(serialize() === s0, '畫光影之後存檔變了');
    // 12. 每拍時間：光影與影子這幾段，三張圖；取第一四分位（機器忙的時候後半會被拉高）
    window.AT_OFF = 0; out.ms = {}; const F = { xwLight, xwShadows, xwWet }; let ms = 0; const wrap = (f) => function () { const t = performance.now(); try { return f.apply(this, arguments); } finally { ms += performance.now() - t; } };
    xwLight = wrap(F.xwLight); xwShadows = wrap(F.xwShadows); xwWet = wrap(F.xwWet);
    for (const [m, x, y] of [['wild', 84, 20], ['zhennan', 54, 24], ['zhenxi', 60, 45]]) { go(m, x, y, 22, 'rain'); for (let i = 0; i < 10; i++) frame(); const q = []; for (let i = 0; i < 60; i++) { ms = 0; frame(); q.push(ms); } q.sort((a, b) => a - b); out.ms[m] = +q[15].toFixed(2); ok(q[15] < 4, `${m} 光影每拍 ${q[15].toFixed(2)} 毫秒`); }
    return { fail, out };
  });
  console.log(JSON.stringify(r.out)); await b.close();
  const fail = r.fail.concat(errs); if (fail.length) { console.log('FAIL\n' + fail.slice(0, 20).join('\n')); process.exit(1); }
  console.log('light OK');
})();
