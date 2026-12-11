// V2-O：野徑岔口的黑攤（收贓、賣貨、本地貨上限、成交的善惡、攤主作息、打開無主包袱、舊存檔補人）。用法：node v2/tests/stall.js
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; });   // 跑條立刻完成（act.js）
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  await p.waitForTimeout(500);
  const r = await p.evaluate(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); }, out = {};
    newGame(); closePanel();
    const who = (id) => S.ents.find(x => x.def === id), at = (h) => { S.t = 1440 + h * 60; };
    const run = (t) => { P._away = 1; while (S.t < t) { S.t += 2; for (const e of S.ents) if (!e.dead) npcTurn(e); if (S.t % 1440 === 360) dawn(); } P._away = 0; };
    const v = who('stall_heitan'), shed = LAIRS.find(l => l.shed).shed;
    // 攤與攤主：在岔口、不在路上、離破棚至少 5 格、從南門走得到
    out.where = { stall: STALL, npc: [v.x, v.y], name: DEF.stall_heitan.n, role: DEF.stall_heitan.role };
    ok(OB[K(STALL[0], STALL[1])] === O.BSTALL && OB[K(STALL[0] + 1, STALL[1])] === O.BSTALL_R && OB[K(STALL_BED[0], STALL_BED[1])] === O.BEDROLL, '攤子沒擺上');
    ok(areaAt(STALL[0], STALL[1])[0] === '野徑岔口' && areaAt(v.x, v.y)[0] === '野徑岔口', '攤或攤主不在岔口');
    ok(!ROAD[K(STALL[0], STALL[1])] && !ROAD[K(STALL[0] + 1, STALL[1])], '攤子擋在路上');
    ok(Math.abs(STALL[0] + 1 - shed[0]) + Math.abs(STALL[1] - shed[1]) >= 5 && Math.abs(STALL[0] - shed[0] - 1) + Math.abs(STALL[1] - shed[1]) >= 5, '離逃兵的破棚太近');
    ok(!!findPath(null, GATE_X, TOWN[3] + 1, v.x, v.y, 20000) && !!findPath(null, GATE_X, TOWN[3] + 1, STALL[0], STALL[1] + 1, 20000), '從南門走不到');
    // 撞攤子＝找攤主
    at(10); P.x = STALL[0]; P.y = STALL[1] + 1; tryMove(0, -1);
    ok(HEAD && HEAD.e === v && hmEl.querySelector('[data-act="trade"]').dataset.tip.includes('買賣（收贓物）'), '撞攤子沒找到攤主');   // 頭上按鈕（act.js）
    headClose();
    // 贓物：鎮上賣不掉，黑攤五成（渡陰關行情 × 議價 × 0.5）
    P.gold = 100; P.inv = []; P.karma = 0; addItem('salt', 3, 1); addItem('saber', 1, 1);
    const market = who('np_qian'), b0 = priceBonus(), si = () => P.inv.findIndex(i => i.id === 'salt' && i.st);
    ok(sellPrice(market, P.inv[si()]) === 0, '鎮上收了贓物');
    const ps = sellPrice(v, P.inv[si()]), pe = sellPrice(v, P.inv.find(i => i.id === 'saber'));
    out.price = { salt: ps, want: Math.floor(SHL_DATA.PRICES.duyin.salt * b0 * 0.5), saber: pe, wantSaber: Math.floor(ITEMS.saber.v * 0.6 * b0 * 0.5) };
    ok(ps === out.price.want && pe === out.price.wantSaber, '收贓不是五成 ' + JSON.stringify(out.price));
    let g = P.gold; const k0 = P.karma;
    ok(sell(v, si(), 3) === '' && P.gold === g + ps * 3 && countItem('salt') === 0, '黑攤賣不掉贓物');
    out.karma = [k0, P.karma]; ok(P.karma === k0 - 1, '收贓成交沒扣善惡');
    // 不是贓物：麵餅不收；金創藥水照舊版 ×1.15×1.3 收（資匪）；本地貨無主包袱 ×1.3、一天最多 60 兩
    addItem('bread', 1); ok(sellPrice(v, P.inv.find(i => i.id === 'bread')) === 0 && rejectWord('heitan_0', P.inv.find(i => i.id === 'bread')) === '不收', '黑攤收了麵餅');
    addItem('pot_hp', 1); const k1 = P.karma, pp = sellPrice(v, P.inv.find(i => i.id === 'pot_hp'));
    ok(pp === Math.min(Math.floor(SHL_DATA.PRICES.duyin.pot_hp * b0 * 1.15 * 1.3), Math.floor(buyPrice(who('np_baizhu'), 'pot_hp') * 0.8)), '金創藥水的價不對 ' + pp);   // 同一張圖藥鋪也賣：收價不超過藥鋪買價八成（7G）
    ok(sell(v, P.inv.findIndex(i => i.id === 'pot_hp')) === '' && P.karma < k1, '賣藥給黑攤沒記資匪');
    addItem('road_pack', 30); const pr = sellPrice(v, P.inv.find(i => i.id === 'road_pack'));
    ok(pr === Math.floor(4 * b0 * 1.3), '包袱收價不對 ' + pr);
    S.cash.heitan_0 = 999; sell(v, P.inv.findIndex(i => i.id === 'road_pack'), 30);
    out.local = { sold: 30 - countItem('road_pack'), each: pr, day: S.stall };
    ok(S.stall.n <= 60 && S.stall.n > 60 - pr, '本地貨的每日上限不對');
    ok(sell(v, P.inv.findIndex(i => i.id === 'road_pack')).includes('今天收夠了'), '收夠了還收');
    // 交易面板：贓物列顯示收價，說明條寫收贓五成
    addItem('ore_cu', 2, 1); tradePanel(v);
    const row = [...panelEl.querySelectorAll('.gc[data-g]')].find(x => { const it = GTIP[x.dataset.g][0]; return it.id === 'ore_cu' && it.st; });
    out.row = row && row.textContent; out.note = panelEl.querySelector('.tline').textContent;
    ok(row && /^\d+$/.test(row.querySelector('.br').textContent) && !row.classList.contains('dim'), '贓物格沒顯示收價');
    ok(out.note.includes('收贓五成'), '說明條沒寫收贓五成');
    closePanel();
    // 賣貨：提神湯藥 ×2（標價 11，7G 加工下限抬過）（舊版岔口分店熟面多賣的那一樣）
    P.gold = 100; g = P.gold; const bp = buyPrice(v, 'pot_ft');
    ok(bp === Math.max(1, Math.round(listPrice(shopOf(v), 'pot_ft') / b0)) && buy(v, 0, 5) === '' && countItem('pot_ft') === 2 && P.gold === g - bp * 2, '買不到提神湯藥');
    // 打開無主包袱：拿到包袱內容表裡的東西
    P.inv = []; addItem('road_pack', 5); const g1 = P.gold, got = [];
    for (let i = 0; i < 5; i++) { useItem(P.inv.findIndex(x => x.id === 'road_pack')); got.push(lastLog()); }
    const T = SHL_DATA.WILD.PACK.white, ids = T.filter(r => r[0] !== '$').map(r => r[0]);
    out.pack = got;
    ok(countItem('road_pack') === 0 && got.every(t => t.startsWith('你打開無主包袱：')), '包袱沒打開');
    ok(P.inv.every(i => ids.includes(i.id)) && (P.inv.length > 0 || P.gold > g1), '包袱裡的東西不在內容表');
    // 作息：白天守攤，夜裡睡攤後的鋪蓋；舊版黑攤 24 小時營業（hours [0, 1440]），叫醒就能買賣
    run(1440 + 23 * 60); out.night = [v.x, v.y, v.st];
    ok(v.x === STALL_BED[0] && v.y === STALL_BED[1] && v.st === 's', '攤主夜裡沒睡在鋪蓋上');
    ok(isOpen('heitan_0') && canTrade(v) === '', '黑攤夜裡不營業（舊版 24 小時）');
    run(2 * 1440 + 9 * 60); ok(v.x === DEF.stall_heitan.pos[0] && v.y === DEF.stall_heitan.pos[1] && v.st !== 's', '攤主白天沒回攤上');
    // 野獸、逃兵不打攤主
    const d = spawnFoe('deserter', v.x - 1, v.y); d.aw = 1; P.x = 84; P.y = 50; const hp = v.hp;
    for (let i = 0; i < 40; i++) monTurn(d);
    ok(v.hp === hp, '逃兵打了攤主'); d.dead = 1;
    // 舊存檔沒有攤主、沒有黑攤的貨：讀檔時補上
    const o = JSON.parse(serialize()); o.ents = o.ents.filter(e => e.def !== 'stall_heitan'); delete o.shops.heitan_0;
    ok(loadState(JSON.stringify(o)) && !!who('stall_heitan') && S.shops.heitan_0.filter(x => !/^bk_/.test(x.id)).length === 1, '舊存檔沒補上攤主 ' + S.shops.heitan_0.map(x => x.id));   // 黑攤另外上架了書（skill_book.js 的 heishi）
    ok(loadState(serialize()) && S.ents.filter(e => e.def === 'stall_heitan').length === 1, '存讀檔後攤主重複');
    return { out, fail };
  });
  console.log(JSON.stringify(r, null, 1));
  console.log('ERRS', JSON.stringify(errs));
  if (r.fail.length || errs.length) process.exit(1);
  console.log('stall ok');
  await b.close();
})();
