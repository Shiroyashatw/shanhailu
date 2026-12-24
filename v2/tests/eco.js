// V2-7G 經濟：同一張圖甲店買乙店賣不賺錢（議價口才拉高也一樣）、加工的成品不比料便宜、幫工每小時 3 兩、幾門慢的熟練加快。用法：node v2/tests/eco.js
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  await p.waitForFunction(() => typeof S !== 'undefined' && S && P);
  const r = await p.evaluate(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); };
    newGame(); closePanel(); S.t = 1440 + 600; P.attr.kou = 40;   // 口才 40：買價 ÷1.3、賣價 ×1.3
    // 灰窯原上每家店架上的東西，賣到這張圖任何一家都不超過最便宜那家的買價
    const shops = S.ents.filter(e => shopOf(e)); let holes = [];
    for (const a of shops) for (const r of S.shops[shopOf(a)] || []) { if (r.q) continue; const bp = buyPrice(a, r.id);
      for (const s of shops) { const sp = sellPrice(s, { id: r.id, n: 1 }); if (sp > bp) holes.push(`${ITEMS[r.id].n} ${shopOf(a)} ${bp}→${shopOf(s)} ${sp}`); } }
    ok(!holes.length, '同圖套利：' + holes.slice(0, 3).join('；'));
    // 加工：金創藥水不比兩株止血草便宜；薑湯不比兩塊薑根便宜
    ok(ITEMS.pot_hp.v >= 2 * ITEMS.herb_zx.v, '金創藥水比料便宜');
    ok(ITEMS.r_ck_ginger.v >= 2 * ITEMS.ginger.v, '薑湯比料便宜');
    // 幫工每小時 3 兩
    ok(jobPay('honglu', { kind: 'work', n: 4 }).g === 12, '幫工 4 小時不是 12 兩');
    // 農事加快三倍（素質照開局）
    P.prof.nong = { lv: 0, xp: 0 }; const x = gainProf('nong', 1); ok(Math.abs(x - 3 * raceMod(P, 'xp')) < 0.01, '農事經驗沒加快：' + x);
    // 兵器防具、馬變貴：照一般賺法第 3–4 天買得起第一把兵器、第 12–15 天買得起馬
    const blade = Object.values(SHOPS).map(s => (s.stock || []).find(r => r[0] === 'blade_short')).find(Boolean); ok(blade && blade[2] >= 120, '短刃標價沒變貴：' + (blade && blade[2]));
    ok(MOUNT.price >= 200, '馬沒變貴：' + MOUNT.price);
    // 夜市套圈：身法 20、每圈都挑最划算的目標，三圈也拿不回一次的錢
    P.attr.shen = 20; const val = [ITEMS.se_candy.v, ITEMS.se_doll.v, SE.RING.silver];
    const ev = SE.RING.n * Math.max(...val.map((v, i) => seRingP(i) * v)); ok(ev < SE.RING.cost, '套圈期望值是正的：' + ev);
    // 每道方子的成品（裝備照六成收）不比料的行情便宜
    const lose = []; for (const sk in CK) for (const R of CK[sk].recipes) { const out = R.out || R.outItem || R.base || (ITEMS[R.id] ? R.id : null); if (!ITEMS[out]) continue;
      const m = Object.keys(R.mats || {}).length ? R.mats : R.items || {}; let c = 0; for (const id in m) c += (ITEMS[id] ? ITEMS[id].v : 0) * m[id];
      if (ITEMS[out].v * (SHL_DATA.BASES[out] ? 0.6 : 1) * (R.yield || R.n || 1) < c) lose.push(ITEMS[out].n); }
    ok(!lose.length, '虧的方子：' + lose.slice(0, 5).join('、'));
    return fail;
  });
  for (const f of r) console.log('FAIL ' + f);
  if (errs.length) console.log('FAIL 頁面錯誤：' + errs.slice(0, 3).join('；'));
  console.log(r.length || errs.length ? '失敗' : 'ok 經濟');
  await b.close(); process.exit(r.length || errs.length ? 1 : 0);
})();
