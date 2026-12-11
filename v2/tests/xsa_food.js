// 第 36 批 VG：灰窯鎮、瘴澤、腐骨沼的吃的（xsa_food.js）——三樣料拿得到（剝山豬、剝瘴蟾、沼水釣瘴鱧）、四道菜做得出吃得到、有人賣、外區賣得貴、圖示不是缺圖
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } }), errs = [];
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents);
  const r = await p.evaluate(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); };
    DYN_ON = false; newGame(); closePanel(); SHL_TIME._force({ wx: 'clear' }); window.CHAT_OFF = 1;
    S.tide = { next: 1e9, start: 0, end: 0 }; P.gold = 500; const home = [P.x, P.y];
    const keep = () => { P.sat = 40; P.fat = 30; P.hp = Math.max(1, maxHp() - 30); P.cold = 50; };
    const ids = ['xsa_boar', 'xsa_lifish', 'xsa_toad', 'r_xsa_xunrou', 'r_xsa_kengbing', 'r_xsa_sanniang', 'r_xsa_litang'];
    ok(ids.every(id => ITEMS[id] && SHL_DATA.ITEMS[id] || /^r_/.test(id) && ITEMS[id]), '料或菜沒登記');
    ok(['xsa_boar', 'xsa_lifish', 'xsa_toad'].every(id => CK.peng.mats[id] && SICK_RAW[id]), '料沒有味性或生吃的規矩');
    ok(ids.every(id => ICON_FIX[id] && ICON_FIX[id]().width === 16), '16×16 圖示不對');
    // 1. 剝山豬多一條五花、剝瘴蟾出腿
    S.ents = S.ents.filter(e => e.k !== 'mon'); bloodScent = () => {};
    let sx = 40, sy = 40; while (!(passable(sx, sy) && passable(sx + 1, sy) && !inTown(sx, sy))) { sx++; if (sx > MW - 5) { sx = 5; sy++; } }
    addItem('hunt_knife', 1);
    const kill = (m) => { P.x = sx; P.y = sy; const e = spawnFoe(m, sx + 1, sy); killEnt(e, P); return e; };
    const fixRnd = (v, f) => { window.RND = v; try { return f(); } finally { window.RND = null; } };
    const bo = kill('boar'), b0 = countItem('xsa_boar'), m0 = countItem('meat'); fixRnd(0.99, () => skinAt(bo, 1));
    ok(countItem('meat') > m0 && countItem('xsa_boar') === b0 + 1, '山豬沒多割一條五花 ' + [countItem('meat') - m0, countItem('xsa_boar') - b0]);
    const wo = kill('wolf'), w0 = countItem('xsa_boar'); fixRnd(0.99, () => skinAt(wo, 1)); ok(countItem('xsa_boar') === w0, '狼也剝出五花');
    const tp = kill('zz_toad'), t0 = countItem('xsa_toad'); fixRnd(0.99, () => skinAt(tp, 1)); ok(countItem('xsa_toad') > t0, '瘴蟾剝不出腿 ' + lastLog());
    // 2. 瘴鱧：沼水夜裡咬，河裡、白天不咬；真的下竿釣得上來
    const K = FISH_KINDS.xsa_lifish, base = { spot: true, edge: false, noon: false, night: false };
    ok(K.ok(Object.assign({}, base, { kind: 'swamp', night: true })) && K.ok(Object.assign({}, base, { kind: 'swamp', edge: true })), '沼水夜裡、晨昏不咬');
    ok(!K.ok(Object.assign({}, base, { kind: 'river', night: true })) && !K.ok(Object.assign({}, base, { kind: 'swamp', noon: true })), '河裡或沼水正午也咬');
    gotoMap('zhangze', 20, 20); S.ents = S.ents.filter(e => e.k !== 'mon'); FS_C = null; S.t = 12 * 1440 + 23 * 60;
    ok(fishCtx(null).kind === 'swamp' && K.ok(fishCtx(null)), '瘴澤夜裡的釣魚情境不對 ' + JSON.stringify(fishCtx(null)));
    const sp = fishSpotsLive()[0]; let cast = 0;
    if (sp) {
      const d = DIRS.find(([dx, dy]) => passable(sp.x + dx, sp.y + dy) && !fishWaterAt(sp.x + dx, sp.y + dy));
      if (d) { P.x = sp.x + d[0]; P.y = sp.y + d[1]; addItem('rod_bamboo', 1); addItem('worm', 3); window.FISH_FORCE = { bite: 1, id: 'xsa_lifish' }; const l0 = countItem('xsa_lifish'); tryMove(-d[0], -d[1]); if (PANEL && PANEL.F) { PANEL.locked = 0; closePanel(); } cast = countItem('xsa_lifish') - l0; window.FISH_FORCE = null; }
    }
    ok(!sp || cast > 0, '瘴澤下竿釣不上瘴鱧 ' + lastLog());
    // 3. 做菜：燻、烤靠營火；燉鍋要在客棧學；艾湯自己煮
    gotoMap('wild', sx, sy); S.ents = S.ents.filter(e => e.k !== 'mon'); P.x = sx; P.y = sy; S.fires = [{ x: P.x + 1, y: P.y, until: S.t + 600 }]; fireSync();
    addItem('xsa_boar', 6); addItem('millet', 2); addItem('cabbage', 2); addItem('chili', 2); addItem('pot_walk', 1); addItem('xsa_lifish', 1); addItem('zhang_ai', 1);
    const cook = (place, input, method) => { const c = craftNew('peng', place); c.input = input; c.lead = 'none'; c.method = method; return { pl: craftPlan(c), c }; };
    let x = cook('fire', { xsa_boar: 1 }, 'xun'); ok(x.pl.out === 'r_xsa_xunrou', '窯燻五花：' + x.pl.out + ' ' + x.pl.why); craftMake(x.c); ok(countItem('r_xsa_xunrou') === 1, '窯燻五花沒做出來');
    x = cook('fire', { millet: 1, xsa_boar: 1 }, 'kao'); ok(x.pl.out === 'r_xsa_kengbing' && x.pl.n === 2, '坑底餅：' + x.pl.out + ' ×' + x.pl.n); craftMake(x.c); ok(countItem('r_xsa_kengbing') === 2, '坑底餅沒有兩個');
    x = cook('fire', { millet: 2 }, 'kao'); ok(x.pl.out === 'bread', '粟餅被坑底餅搶了：' + x.pl.out);
    x = cook('fire', { xsa_lifish: 1, zhang_ai: 1 }, 'zhu'); ok(x.pl.out === 'r_xsa_litang', '瘴鱧艾湯：' + x.pl.out + ' ' + x.pl.why); craftMake(x.c); ok(countItem('r_xsa_litang') === 1, '瘴鱧艾湯沒做出來');
    x = cook('fire', { xsa_boar: 1, cabbage: 1, chili: 1 }, 'zhu'); ok(x.pl.out !== 'r_xsa_sanniang', '三娘燉鍋沒學就做出來了');
    S.t = 13 * 1440 + 600; gotoMap('wild', home[0], home[1]); if (typeof seatTick === 'function') seatTick(); const inn = craftNew('peng', 'hy_inn'); ok(craftTeachable(inn).some(R => R.id === 'r_xsa_sanniang'), '客棧沒教三娘燉鍋'); craftLearn(inn, 'r_xsa_sanniang');
    x = cook('hy_inn', { xsa_boar: 1, cabbage: 1, chili: 1 }, 'zhu'); ok(x.pl.out === 'r_xsa_sanniang', '學了還做不出三娘燉鍋：' + x.pl.out + ' ' + x.pl.why + ' ' + learned().includes('r_xsa_sanniang') + ' ' + S.log.slice(-3).map(l => l.t)); craftMake(x.c); ok(countItem('r_xsa_sanniang') === 1, '三娘燉鍋沒做出來');
    // 4. 吃：寒、疲累、安神、避瘴
    const eat = (id) => { keep(); useItem(P.inv.findIndex(i => i.id === id)); };
    eat('r_xsa_xunrou'); ok(Math.abs(P.cold - 25) < 1 && P.sat > 40, '窯燻五花沒暖身 ' + P.cold);
    eat('r_xsa_kengbing'); ok(P.fat < 20, '坑底餅沒解乏 ' + P.fat);
    const ru = P.restUp || 0; eat('r_xsa_sanniang'); ok(Math.abs(P.cold - 30) < 1 && (P.restUp || 0) > ru && P.hp > maxHp() - 30, '三娘燉鍋效果不對 ' + [P.cold, P.restUp]);
    mzSt().ward = 0; eat('r_xsa_litang'); ok(mzSt().ward >= S.t + 170 && !countItem('r_xsa_litang'), '瘴鱧艾湯沒避瘴 ' + mzSt().ward);
    // 5. 誰賣、外區貴
    ok(['r_xsa_sanniang', 'r_xsa_kengbing', 'r_xsa_xunrou'].every(id => SHOPS.hy_inn.stock.some(s => s[0] === id)), '老窯客棧沒賣');
    ok(SHOPS.zz16_0.stock.some(s => s[0] === 'r_xsa_litang') && FISH_SELL.has('xsa_lifish'), '瘴口村沒賣艾湯或魚販不收瘴鱧');
    gotoMap('zhangze', 20, 20); const near = farMult('xsa_lifish'); gotoMap('danhu', 20, 20); const far = farMult('xsa_lifish');
    ok(near < 1 && far > 1, '瘴鱧外區沒有比較貴 ' + [near, far]);
    return { fail };
  });
  console.log(r.fail.length || errs.length ? 'FAIL xsa_food\n' + r.fail.concat(errs).join('\n') : 'PASS xsa_food');
  await b.close(); process.exit(r.fail.length || errs.length ? 1 : 0);
})();
