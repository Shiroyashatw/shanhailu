// 第 36 批 VH 四家據點門裡的吃食：獸血糕、百蟲釀、撤供米糕在各自的店買得到，大鍋肉營火邊用鍋煮得出、醉七也賣；
// 吃了好處與代價都上身；圖示是自己畫的；列進特產（產地便宜、遠處值錢）
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } }), errs = [];
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents);
  const r = await p.evaluate(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); }; headClose(); closePanel(); window.CHAT_OFF = 1;
    P.gold = 3000; P.karma = 0; SHL_TIME._force({ wx: 'clear' });
    const ent = (id) => S.ents.find(e => e.def === id && !e.dead), idx = (id) => P.inv.findIndex(it => it.id === id);
    const nr = (a, b) => Math.abs(a - b) < 1;   // 吃完過兩分鐘，疲累、寒意、生命會自己動一點點
    const keep = () => { P.sat = 40; P.fat = 30; P.hp = Math.round(maxHp() / 2); P.cold = 30; P.poison = 0; P.restUp = 0; };
    // 1. 在門裡的店買（熟客：各家聲望先給到）
    const BUY = [['baishou', 27, 37, 'bs3_tamer', 'bs3_sell', 'lrx_xuegao'], ['guchao', 27, 37, 'gc_seller', 'gc_sell', 'lrx_gc_jiu'], ['yangzhai', 22, 34, 'yzh_apoth', 'yzh_yao', 'lrx_yz_gao'], ['qiongqi', 27, 38, 'qq3_brewer', 'qq3_jiu', 'r_lrx_dagou']];
    for (const [m, x, y, who, sh, id] of BUY) {
      facRep(SFL[m].fac, SFLC.regular, 't', 1); gotoMap(m, x, y); headClose();
      const e = ent(who), i = S.shops[sh].findIndex(s => s.id === id); ok(e && i >= 0, `${m} 的店沒有 ${id}`);
      const g0 = P.gold, n0 = countItem(id); ok(buy(e, i, 1) === '' && countItem(id) === n0 + 1 && P.gold < g0, `${m} 買不到 ${id}`);
      ok(MAPS[m].spec.includes(id) && farMult(id) === FAR.HOME, `${id} 在產地不便宜：${farMult(id)}`);
    }
    // 2. 大鍋肉：營火邊、行腳鍋、肉＋窮奇燒，煮出來（料對了自己悟得出）
    gotoMap('wild', 60, 60); headClose(); S.ents = S.ents.filter(e => e.k !== 'mon');
    let sx = 40, sy = 40; while (!(passable(sx, sy) && passable(sx + 1, sy) && !inTown(sx, sy) && !campBan(sx, sy))) { sx++; if (sx > MW - 5) { sx = 5; sy++; } }
    P.x = sx; P.y = sy; S.fires = [{ x: P.x + 1, y: P.y, until: S.t + 600 }]; fireSync();
    addItem('pot_walk', 1); addItem('meat', 1); addItem('qq3_wine', 1); addItem('beast_meat', 1);
    let c = craftNew('peng', 'fire'); c.input = { meat: 1, qq3_wine: 1 }; c.method = 'zhu'; let pl = craftPlan(c);
    ok(pl.out === 'r_lrx_dagou' && !pl.why.length, '肉＋窮奇燒煮不出大鍋肉：' + pl.out + ' ' + pl.why);
    const d0 = countItem('r_lrx_dagou'); P.sat = 50; P.fat = 0; P.hp = maxHp(); craftMake(c); ok(countItem('r_lrx_dagou') === d0 + 1 && learned().includes('r_lrx_dagou'), '大鍋肉沒做出來');
    addItem('qq3_wine', 1); c = craftNew('peng', 'fire'); c.input = { beast_meat: 1, qq3_wine: 1 }; c.method = 'zhu'; pl = craftPlan(c); ok(pl.out === 'r_lrx_dagou', '異獸肉也該燉得成大鍋肉：' + pl.out);
    c = craftNew('peng', 'fire'); c.input = { qq3_wine: 1 }; c.method = 'zhu'; ok(craftPlan(c).out !== 'r_lrx_dagou', '沒肉也煮出大鍋肉');
    // 3. 吃：好處與代價
    const eat = (id) => { keep(); const s0 = { sat: P.sat, fat: P.fat, hp: P.hp, cold: P.cold }; useItem(idx(id)); return s0; };
    let s0 = eat('lrx_xuegao'); ok(nr(P.hp, s0.hp + 12) && nr(P.fat, s0.fat + 6) && P.sat > s0.sat, '獸血糕的效果不對 ' + [P.hp - s0.hp, P.fat - s0.fat]);
    P.poison = 4; s0 = { fat: 30, cold: 30 }; P.sat = 40; P.fat = 30; P.cold = 30; useItem(idx('lrx_gc_jiu')); ok(P.poison === 0 && nr(P.fat, 22) && nr(P.cold, 42), '百蟲釀的效果不對 ' + [P.poison, P.fat, P.cold]);
    s0 = eat('lrx_yz_gao'); ok(P.restUp > 0 && nr(P.cold, s0.cold + 8) && P.sat > s0.sat, '撤供米糕的效果不對 ' + [P.restUp, P.cold - s0.cold]);
    s0 = eat('r_lrx_dagou'); ok(P.hp > s0.hp && P.sat > s0.sat && P.cold < s0.cold, '大鍋肉的效果不對');
    // 4. 圖示：自己的，不是替代圖；彼此不同
    ITEMS.__fb = { n: '', ic: '__none' }; const fb = itemIcon16('__fb').toDataURL(); delete ITEMS.__fb; ICON16.delete('__fb');
    const parcel = itemIcon16('parcel').toDataURL(), U = new Set();
    for (const id of ['lrx_xuegao', 'lrx_gc_jiu', 'lrx_yz_gao', 'r_lrx_dagou']) {
      const cv = itemIcon16(id), d = cv.getContext('2d').getImageData(0, 0, 16, 16).data, u = cv.toDataURL(); let on = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 128) on++;
      ok(cv.width === 16 && on >= 30 && u !== fb && u !== parcel && !U.has(u), id + ' 的圖示不對'); U.add(u); ok(ICON_FIX[id], id + ' 沒有自己的 16×16');
    }
    ok(ICONS.lrx_dagou && ITEMS.r_lrx_dagou.ic === 'lrx_dagou', '大鍋肉沒有 8×8 的菜圖');
    // 5. 特產：遠處值錢（北山一步、海外兩步）
    gotoMap('danhu', 60, 30); ok(farMult('lrx_xuegao') === FAR.NEAR, '帶到北山沒比較貴 ' + farMult('lrx_xuegao'));
    ok(['lrx_xuegao', 'lrx_gc_jiu', 'lrx_yz_gao', 'r_lrx_dagou'].every(id => specHome(id) === 'xishan'), '特產的產地不對');
    // 6. 心事的回禮用得上這些吃食
    ok(HEART.bs3_tamer.gift.item[0] === 'lrx_xuegao' && HEART.gc_brew.gift.item[0] === 'lrx_gc_jiu', '心事回禮沒用上門裡的吃食');
    return fail;
  });
  const bad = r.concat(errs.map(e => '頁面錯誤：' + e));
  console.log(bad.length ? 'FAIL\n' + bad.join('\n') : 'PASS lrx_food'); await b.close(); process.exit(bad.length ? 1 : 0);
})();
