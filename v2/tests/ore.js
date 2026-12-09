// V2-SF 礦石再打磨：三種礦的圖彼此不同、跟普通岩石不同；採過的圖不同；6 格內看得到的礦頭上有鎬子記號（採過的沒有、沒帶礦鎬是灰的）；
// 看過的礦在小地圖標記裡（採過的不在）；沒帶礦鎬時提示列說缺礦鎬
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
    // 1. 圖：放到同一張 20×28 的畫布上比像素
    const px = (im) => { const [c, g] = mkc(20, 28); g.drawImage(im, (20 - im.width) >> 1, 28 - im.height); return g.getImageData(0, 0, 20, 28).data; };
    const diff = (a, b) => { const A = px(a), B = px(b); let n = 0; for (let i = 0; i < A.length; i += 4) if (Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]) + Math.abs(A[i + 3] - B[i + 3]) > 60) n++; return n; };
    const spr = (id, v) => OBJSPR[id].v[v][0], ids = { fe: O.GN_FE, cu: O.GN_CU, xs: O.GN_XS };
    out.diff = {};
    for (const v of [0, 2]) for (const [a, b] of [['fe', 'cu'], ['fe', 'xs'], ['cu', 'xs']]) { const n = diff(spr(ids[a], v), spr(ids[b], v)); out.diff[a + b + v] = n; ok(n >= 25, `${a} 跟 ${b}（變體 ${v}）只差 ${n} 點`); }
    for (const k in ids) {
      const n = diff(spr(ids[k], 2), spr(O.ROCK, 0)); ok(n >= 150, `${k} 跟普通岩石只差 ${n} 點`);
      for (const v of [0, 2]) { const m = diff(spr(ids[k], v), spr(ids[k], v + 1)); ok(m >= 20, `${k} 採過（${v + 1}）跟可挖（${v}）只差 ${m} 點`); }
    }
    ok(diff(spr(O.VEIN_FE, 0), spr(O.VEIN_FE, 1)) >= 20, '地城礦脈挖空的圖沒變');
    ok(OBJSPR[O.GN_FE].v[2][0].width === 20 && OBJSPR[O.VEIN_FE].v[0][0].width === 20, '礦的圖應比一格寬（20）');

    // 2. 鎬子記號：赤石廢礦，站在玄石北邊；6 格內的鐵、銅、玄石有記號，挖過的沒有
    S.seed = 7; SHL_TIME._force({ wx: 'clear' }); S.t = (30 + 14) * 1440 + 11 * 60; WXT = -1;
    for (const e of S.ents) if (e.k === 'mon') e.dead = 1;
    const at = (x, y) => K(x, y), xs = at(67, 70), cu = at(69, 72), fe = at(63, 70), far = at(75, 71);
    ok(NODE_AT[xs] && NODE_AT[xs].o === O.GN_XS && NODE_AT[cu] && NODE_AT[cu].o === O.GN_CU && NODE_AT[fe] && NODE_AT[fe].o === O.GN_FE, '赤石廢礦的礦不在預期的位置');
    P.x = 67; P.y = 68; P._path = null; S.nodes = { [fe]: gday() };
    if (!countItem('pickaxe')) addItem('pickaxe', 1);
    draw(performance.now());
    const tags = () => ORE_TAGS.map(t => t[0]);
    out.tags = ORE_TAGS.map(t => [t[0] % MW, (t[0] / MW) | 0, t[1]]);
    ok(tags().includes(xs) && tags().includes(cu), '6 格內的玄石、銅脈應有鎬子記號 ' + JSON.stringify(out.tags));
    ok(!tags().includes(fe), '挖過的鐵脈不該有鎬子記號');
    ok(!tags().includes(far), '6 格外的礦不該有鎬子記號');
    ok(ORE_TAGS.every(t => t[1] === true), '帶著礦鎬，記號應是亮的');
    // 沒帶礦鎬：記號是灰的，提示列說缺礦鎬
    P.inv = P.inv.filter(i => i.id !== 'pickaxe');
    draw(performance.now());
    ok(ORE_TAGS.length && ORE_TAGS.every(t => t[1] === false), '沒帶礦鎬，記號應是灰的');
    const grey = orePickSpr(false).getContext('2d').getImageData(0, 0, 12, 12).data, lit = orePickSpr(true).getContext('2d').getImageData(0, 0, 12, 12).data;
    let sat = 0; for (let i = 0; i < grey.length; i += 4) if (grey[i + 3]) sat = Math.max(sat, Math.max(grey[i], grey[i + 1], grey[i + 2]) - Math.min(grey[i], grey[i + 1], grey[i + 2]));
    let sat2 = 0; for (let i = 0; i < lit.length; i += 4) if (lit[i + 3]) sat2 = Math.max(sat2, Math.max(lit[i], lit[i + 1], lit[i + 2]) - Math.min(lit[i], lit[i + 1], lit[i + 2]));
    ok(sat < 20 && sat2 > 60, `灰記號的彩度 ${sat}、亮記號 ${sat2}`);
    P.y = 69; out.hint = hintText(); ok(/缺礦鎬/.test(out.hint), '沒帶礦鎬站在礦旁，提示列應說缺礦鎬：' + out.hint);
    addItem('pickaxe', 1); ok(!/缺礦鎬/.test(hintText()), '帶了礦鎬就不該說缺');

    // 3. 小地圖：看過的礦在 miniMarks 裡（色點），挖過的、沒看過的不在
    const marks = () => miniMarks().filter(m => m[0] === '礦').map(m => K(Math.floor(m[1]), Math.floor(m[2])));
    out.marks = marks().map(k => [k % MW, (k / MW) | 0]);
    ok(marks().includes(xs) && marks().includes(cu), '看過的玄石、銅脈應在小地圖標記裡 ' + JSON.stringify(out.marks));
    ok(!marks().includes(fe), '挖過的不該在小地圖標記裡');
    const qw = +Object.keys(NODE_AT).find(k => NODE_AT[k].a === '青霧藥林' && NODE_AT[k].o === O.GN_FE);
    ok(!marks().includes(qw), '沒看過的青霧藥林鐵脈不該在小地圖標記裡');
    const dot = miniMarks().find(m => m[0] === '礦' && K(Math.floor(m[1]), Math.floor(m[2])) === xs);
    ok(dot && dot[4] === ORE_PAL.xs.dot, '玄石的色點應是紫的');
    ok(/^data:image/.test(bigMapURL()), '大地圖畫得出來');
    return { fail, out };
  });
  console.log(JSON.stringify(r.out));
  if (errs.length) r.fail.push('console 錯誤：' + errs.join(' | '));
  await b.close();
  if (r.fail.length) { console.log('FAIL\n' + r.fail.join('\n')); process.exit(1); }
  console.log('PASS ore');
})();
