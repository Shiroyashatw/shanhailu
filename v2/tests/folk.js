// V2-E：鎮民的性情與背包、箱櫃、地上物。用法：node v2/tests/folk.js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; });   // 跑條立刻完成（act.js）
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + require('path').resolve(__dirname, '../index.html'));
  await p.waitForTimeout(500);
  const r = await p.evaluate(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); };
    newGame(); closePanel(); S.seed = 12345; S.folkSl = null; folkTick();
    const npcs = S.ents.filter(e => e.k === 'npc');
    // 每個鎮民都有性情與職業，背包照表產生（至少有人身上有東西）
    for (const e of npcs) { ok(SHL_DATA.FOLK.TEMPER[temperKey(DEF[e.def])] && temperOf(e), '沒性情 ' + e.def); ok(SHL_DATA.FOLK.BAG[DEF[e.def].job], '沒職業 ' + e.def); ok(Array.isArray(e.inv) && e.gold >= 0, '沒背包 ' + e.def); }
    ok(npcs.filter(e => e.inv.length).length >= 5, '幾乎沒人身上有東西');
    ok(npcs.filter(e => DEF[e.def].shop).every(e => e.gold >= 10), '店主沒帶零錢');
    // 同種子同一時段一樣；隔天清晨變
    const snap = () => JSON.stringify(npcs.map(e => [e.gold, e.inv]));
    const a = snap(); S.folkSl = null; folkTick(); ok(snap() === a, '同一時段重算不一樣');
    const t0 = S.t; S.t = t0 + 1440; folkTick(); ok(snap() !== a, '隔天沒有變'); S.t = t0; folkTick(); ok(snap() === a, '回到同一天不一樣');
    // 偷走一樣之後當天不補（換時段重算也不補），隔天才回來
    const v = npcs.find(e => e.inv.length), id = v.inv[0].id, n0 = v.inv[0].n;
    v.inv[0].n--; if (!v.inv[0].n) v.inv.splice(0, 1); noteTake(v, id, 1);
    const cnt = () => (v.inv.find(i => i.id === id) || { n: 0 }).n;
    S.folkSl = null; folkTick(); ok(cnt() === n0 - 1, '當天補回來了');
    S.t = t0 + 1440; folkTick(); ok(v.took.d === SHL_TIME.wdayOf(S.t) && !Object.keys(v.took.it).length, '隔天拿走的記錄沒清'); S.t = t0; S.folkSl = null; folkTick();
    // 性情係數有作用
    const al = npcs.find(e => temperKey(DEF[e.def]) === 'alert'), md = npcs.find(e => temperKey(DEF[e.def]) === 'mild');
    if (al && md) ok(folkMul(al, 'p') < 1 && folkMul(al, 'd') > 1 && folkMul(md, 'p') === 1, '性情係數不對');
    // 箱櫃：每個都有內容或明確留空（證物箱、客房櫃）；代號都在 ITEMS
    const conts = {};
    for (const k in S.cont) {
      const c = S.cont[k], why = c.evid ? '證物箱' : c.free ? '客房' : '';
      ok(c.items.length || why, '箱櫃空 ' + k); ok(!(why && c.items.length), '該空的有東西 ' + k);
      for (const it of c.items) ok(ITEMS[it.id] && it.n > 0, '箱櫃物品不明 ' + it.id);
      conts[BLD[c.z].id + '@' + (k % MW) + ',' + ((k / MW) | 0)] = c.items.map(i => i.id + '×' + i.n).join(' ') || '（空：' + why + '）';
    }
    // 地上物：店裡與棚戶有主、野外無主，代號都在 ITEMS
    for (const g of S.gitems) { ok(ITEMS[g.id] && g.n > 0, '地上物不明 ' + g.id); ok((g.z >= 0) === inTown(g.x, g.y), '地上物歸屬不對 ' + g.id); }
    ok(S.gitems.some(g => g.z >= 0) && S.gitems.some(g => g.z < 0), '地上物少了一邊');
    for (const id in AFF_GIFT) ok(ITEMS[AFF_GIFT[id][0]], '回禮不明 ' + id);
    ok(NPCS.every(d => AFF_GIFT[d.id]), '有人沒回禮');
    return { fail, temper: npcs.map(e => DEF[e.def].n + ':' + temperOf(e) + '/' + DEF[e.def].job), conts, ground: S.gitems.map(g => `${g.z >= 0 ? BLD[g.z].id : '野外'}@${g.x},${g.y} ${g.id}×${g.n}`) };
  });
  console.log(JSON.stringify(r, null, 1));
  console.log('ERRS', JSON.stringify(errs));
  await b.close();
  process.exit(r.fail.length || errs.length ? 1 : 0);
})();
