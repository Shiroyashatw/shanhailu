// V2-6C 地面重畫：兩格水面都有畫、畫地不動地圖資料、橋下有影、樹有兩格且尺寸不變、四季都畫得出來、開門關門不一樣
// 用法：node v2/tests/ground2.js
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } }), errs = [];
  await p.addInitScript(() => { window.ACT_FAST = true; });
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForFunction(() => typeof S !== 'undefined' && S && P);
  let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
  const r = await p.evaluate(() => {
    closePanel(); const out = {}, sum = (a) => a.reduce((x, y) => (x * 31 + y) | 0, 7);
    gotoMap('wild', 50, 40); const s0 = [sum(GR), sum(OB), sum(ROAD)]; GCACHE.clear(); renderGround();
    out.data = s0.join() === [sum(GR), sum(OB), sum(ROAD)].join();
    const px = GROUND.map(c => c.getContext('2d').getImageData(0, 0, c.width, c.height).data), W = MW * 16;
    out.solid = px.every(d => { for (let i = 3; i < d.length; i += 4) if (d[i] !== 255) return false; return true; });
    let wet = 0, dry = 0; for (let y = 0; y < MH * 16; y++) for (let x = 0; x < W; x++) { const o = (y * W + x) * 4; if (px[0][o] !== px[1][o] || px[0][o + 1] !== px[1][o + 1] || px[0][o + 2] !== px[1][o + 2]) { let near = false; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const a = (x >> 4) + i, c = (y >> 4) + j; if (inb(a, c) && dcWet(GR[K(a, c)])) near = true; } if (near) wet++; else dry++; } }
    out.wet = wet; out.dry = dry;
    const lum = (x, y) => { const o = (y * W + x) * 4; return px[0][o] + px[0][o + 1] + px[0][o + 2]; }; let sh = 0, n = 0;
    for (let k = MW; k < MW * (MH - 1); k++) if (GR[k] === G.WATER && GR[k - MW] === G.BRIDGE) { const x = (k % MW) * 16 + 8, y = ((k / MW) | 0) * 16; n++; if (lum(x, y + 1) < lum(x, y + 10)) sh++; }
    out.bridge = [sh, n];
    out.trees = [0, 1, 2, 3].map(s => { setSeason(s); buildObjSprites(); const t = OBJSPR[O.TREE].v, q = OBJSPR[O.PINE].v; return [t.length, t[0].length, t[0][0].width, t[0][0].height, q.length, q[0][0].width, q[0][0].height].join(); });
    out.looks = new Set([0, 1, 2, 3].map(s => { setSeason(s); buildObjSprites(); return OBJSPR[O.TREE].v[0][0].toDataURL(); })).size;
    const door = (o, l) => { const [c, g] = mkc(16, 32); drawDoor(g, 0, 16, o, 5, 5, O.WALL_H, l, null); return c.toDataURL(); };
    out.door = new Set([door(false, false), door(true, false), door(false, true)]).size;
    return out;
  });
  ok(r.data, '畫地不動地圖資料'); ok(r.solid, '兩格地面都畫滿、沒有透明洞');
  ok(r.wet > 200, `水有兩格（${r.wet} 點不同）`); ok(r.dry === 0, `離水的地兩格一樣（${r.dry}）`);
  ok(r.bridge[1] > 0 && r.bridge[0] === r.bridge[1], `橋下的水有影（${r.bridge}）`);
  ok(r.trees.every(t => t === '5,2,24,32,2,20,34'), '樹五種、兩格，尺寸照舊：' + r.trees[0]); ok(r.looks === 4, '樹四季各不同');
  ok(r.door === 3, '開門、關門、上鎖三種樣子'); ok(!errs.length, '沒有錯誤 ' + errs.join('|'));
  await b.close(); process.exit(fails ? 1 : 0);
})();
