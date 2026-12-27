// V2-B7 經濟數值（第 50 批）：成品／料的倍率、做了不虧、海外一輪的價差、同圖買低賣高、吃好睡好、兩句只說一次的提示。用法：node v2/tests/eco50.js
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + path.resolve(__dirname, '../index.html'), { timeout: 120000 });
  await p.waitForFunction(() => typeof S !== 'undefined' && S && P, null, { timeout: 120000 });
  const r = await p.evaluate(async () => {
    const fail = [], info = [], ok = (c, m) => { if (!c) fail.push(m); };
    newGame(); closePanel(); S.t = 1440 * 3 + 600; SHL_TIME._force({ wx: 'clear', wind: 0 });

    /* 一、走遍每張圖的正常店家：記每樣東西最好的收價（遠近、季節倍率關掉），順便查同圖買低賣高 */
    const FM = farMult, SM = seasonMult, best = {}, seen = new Set(), holes = [], ids = new Set(), over = [], shops = {};
    const put = (R, m) => Object.keys(m).forEach(k => ids.add(k));
    for (const { R, out } of ecoRecipes()) { put(R, ecoMats(R)); ids.add(out); }
    for (const id of ['cf_hp', 'cf_ft', 'cf_bu', 'cf_food', 'cf_an', 'dregs', 'fu_fei']) ids.add(id);
    for (const m of Object.keys(MAPS)) {
      try { const e = MAPS[m].entry || [40, 40]; gotoMap(m, e[0], e[1]); } catch (x) { continue; }
      const L = S.ents.filter(e => shopOf(e) && !e.dead);
      for (const a of L) for (const [id] of SHOPS[shopOf(a)].stock || []) { if (!ITEMS[id]) continue; const bp = buyPrice(a, id); for (const s of L) { const v = sellPrice(s, { id, n: 1 }); if (v > bp) holes.push(`${m} ${ITEMS[id].n} ${bp}→${v}`); } }
      if (m === 'qigong' || m === 'sanshen') shops[m] = L.flatMap(e => (SHOPS[shopOf(e)].stock || []).filter(r => ITEMS[r[0]]).map(([id, n]) => [id, n, buyPrice(e, id)]));
      farMult = () => 1; seasonMult = () => 1;
      try { for (const e of L) { const sh = shopOf(e); if (seen.has(sh) || SHOPS[sh].fence || sh === 'zy_board') continue; seen.add(sh);
        for (const id of ids) for (const q of GRADE_ORDER) { const v = sellPrice(e, { id, n: 1, q }); if (v > (best[id + q] || 0)) best[id + q] = v; } } } finally { farMult = FM; seasonMult = SM; }
    }
    ok(!holes.length, '同圖買低賣高：' + holes.slice(0, 3).join('；'));
    ok(seen.size > 80, '店沒走全：' + seen.size);

    /* 二、每張方子照原樣做、熟練 10（歸途符要製符 40 才學得到）：成品賣得的錢 ÷ 料賣得的錢 */
    gotoMap('wild', 40, 40); const PL = { yao: 'hy_apoth', peng: 'hy_inn', duan: 'hy_smith', fu: 'hy_shrine', pi: 'hy_leather' };
    const B = (id, q) => best[id + gradeOf({ id, q })] || 0, rt = {};
    for (const sk in CK) for (const R of craftRecipes(sk)) {
      const out = craftOut(sk, R), m = ecoMats(R); P.prof[CK[sk].prof] = { lv: Math.max(10, (R.src || {}).yz || 0), xp: 0 }; P.sk = {}; P.learned = [R.id];
      P.inv = Object.keys(m).map(id => ({ id, n: m[id] })); for (const l in CK[sk].leads) { const I = CK[sk].leads[l].item; if (I && !m[I]) P.inv.push({ id: I, n: 1 }); }
      const c = craftNew(sk, PL[sk]); craftFill(c, R.id); c.input = Object.assign({}, m); const pl = craftPlan(c);
      if (!pl.R || pl.R.id !== R.id) { fail.push('照原樣配做不出 ' + R.name); continue; }
      let ev = 0; for (const q in pl.odds) ev += pl.odds[q] * B(out, q);
      const cost = Object.keys(m).reduce((s, id) => s + B(id) * m[id], 0); rt[R.name] = pl.n * (pl.pOk * ev + (1 - pl.pOk) * (pl.bad ? B(pl.bad) : 0)) / cost;
      if (R.outItem === 'zhishi') ok(!pl.odds.rare && !pl.odds.legend, '制式刀槍沒封頂良品');
    }
    const v = Object.values(rt).sort((a, b) => a - b), n = v.length, bad = (f) => Object.keys(rt).filter(k => f(rt[k])).map(k => k + rt[k].toFixed(2)).join('、');
    info.push(`${n} 張方子，成品／料 最低 ${v[0].toFixed(2)}、中位 ${v[n >> 1].toFixed(2)}、最高 ${v[n - 1].toFixed(2)}；1.2–1.8 之間 ${v.filter(x => x >= 1.195 && x <= 1.8).length} 張`);
    ok(v[n - 1] <= 2.5, '賺過頭：' + bad(x => x > 2.5)); ok(v[0] >= 1.1, '賺不到一成：' + bad(x => x < 1.1));
    ok(v.filter(x => x >= 1.195 && x <= 1.8).length >= n * .9, '一成以上的方子不在 1.2–1.8');
    for (const k of ['引雷符', '辟霧符', '避火符', '止水符', '軟鞍']) ok(rt[k] >= 1.1, `${k}做了虧：${rt[k]}`);
    // 滿出來的品級由外層的本事加的也封得住
    { const o = craftOdds({ sk: 'duan', method: null, input: { ore_fe: 6 } }, { mut: 1 }, craftCompute('duan', { ore_fe: 6 }, null, null), CK.duan.recipes.find(R => R.outItem === 'zhishi'), 'zhishi'); ok(Math.abs(o.blue + (o.white || 0) - 1) < 1e-9, '封頂後機率不是一：' + JSON.stringify(o)); }

    /* 三、海外買一輪到招搖賣：十天裡最好的一天，照各家櫃上的銀兩賣 */
    ok(SHOP_CASH.zy_board === 500, '牌樓的本錢'); gotoMap('zhaoyao', ...(MAPS.zhaoyao.entry || [5, 5]));
    for (const m in shops) { let top = 0;
      for (let d = 0; d < 10; d++) { S.t = 1440 * (3 + d) + 600; const E = S.ents.filter(e => shopOf(e) && !SHOPS[shopOf(e)].fence), cash = {}; for (const e of E) cash[shopOf(e)] = SHOP_CASH[shopOf(e)];
        const L = []; for (const [id, k, bp] of shops[m]) for (const e of E) { const sp = sellPrice(e, { id, n: 1 }); if (sp > bp) L.push([sp / bp, id, bp, sp, shopOf(e), k]); }
        const left = {}; let sum = 0; for (const [, id, bp, sp, sh, k] of L.sort((a, b) => b[0] - a[0])) { const q = Math.min(id in left ? left[id] : k, Math.floor(cash[sh] / sp)); left[id] = (id in left ? left[id] : k) - q; cash[sh] -= q * sp; sum += q * (sp - bp); }
        top = Math.max(top, sum); }
      info.push(`${m} → 招搖一輪賺 ${top}`); ok(top <= 500, `${m} 買一輪到招搖賺 ${top}`); }
    { const cr = S.ents.find(e => shopOf(e) === 'zy_board'); S.t = 1440 * 3 + 600; const a = sellPrice(cr, { id: 'qg_jade', n: 1 }), w = ITEMS.qg_jade.v * 1.5 * ZYC.board * zyFloat('haiwai') * priceBonus() * seasonMult('qg_jade'); ok(Math.abs(a - w) <= 1, `牌樓收海外貨不是 1.5 倍：${a} ${w}`); }

    /* 四、標價與兵器 */
    const lp = (id) => Math.min(...Object.values(SHOPS).flatMap(s => (s.stock || []).filter(r => r[0] === id).map(r => r[2])));
    ok(lp('m2_bow') >= 160 && lp('m2_bow') <= 240, '柳葉弓標價 ' + lp('m2_bow'));
    for (const id of ['zd_jia', 'zn_jia']) { const x = lp(id) / ITEMS[id].armor, y = lp('mail') / ITEMS.mail.armor; ok(x >= y && x <= y * 1.2, `${ITEMS[id].n}一點護甲 ${x.toFixed(1)} 兩（鐵甲 ${y}）`); }
    for (const id of ['yq_banfu', 'yq_yanling', 'yq_jian2']) ok(ITEMS[id].dmg.join() === '7,10' && lp(id) === 170, id);
    ok(ITEMS.yq_tongnu.dmg.join() === '11,15' && /11–15/.test(CK.duan.recipes.find(R => R.outItem === 'yq_tongnu').eff), '銅臂弩');
    const late = CK.duan.recipes.filter(R => /^xx_/.test(R.outItem) && ITEMS[R.outItem].dmg && ITEMS[R.outItem].v < ITEMS.saber.v).map(R => R.name); ok(!late.length, '後期打造件比長刀便宜：' + late);

    /* 五、吃好睡好 */
    newGame(); closePanel(); S.t = 1440 * 3 + 600; SHL_TIME._force({ wx: 'clear', wind: 0 }); P.cold = 0;
    const reg = (sat, o) => { P.sat = sat; P.fat = 30; P.hp = 20; for (let i = 0; i < 30; i++) { P.sat = sat; tickBody(o || {}); } return P.hp - 20; };
    ok(Math.abs(reg(80) - 2) < .01, '飽食 80 一小時回血 ' + reg(80)); ok(Math.abs(reg(60) - 1) < .01, '飽食 60 回血 ' + reg(60)); ok(reg(25) === 0, '餓著也回血'); ok(reg(80, { sleep: 1 }) === 0, '睡著的那幾步也加了');
    P.hp = maxHp(); P.sat = 80; tickBody({}); ok(P.hp === maxHp(), '回血超過上限');
    P.fat = 25; const h0 = hitChance(); P.fat = 10; ok(Math.abs(hitChance() - h0 - .03) < 1e-9, '睡飽沒加命中'); ok(hitChance() <= .98, '命中超過上限');
    P.sat = 80; P.hp = 20; ok(/回血快一倍/.test(TIPS.sat().now) && /命中 \+3%/.test(TIPS.fat().now) && /再多 1 點/.test(TIPS.hp().now), '說明沒寫好處'); P.sat = 50; P.fat = 50; ok(/70 以上回血快一倍/.test(TIPS.sat().fix) && /命中 \+3%/.test(TIPS.fat().fix), '說明沒寫怎麼拿到');

    /* 六、兩句提示各只出現一次 */
    const said = [], L0 = log; log = function (t) { said.push(t); return L0.apply(this, arguments); };
    const cnt = (re) => said.filter(t => re.test(t)).length;
    P.prof.cai = { lv: 44, xp: 0 }; gainProf('cai', 6, 5); ok(cnt(/閉著眼/) === 0, '還有經驗就說了'); P.prof.cai.lv = 45; gainProf('cai', 6, 5); gainProf('cai', 6, 5); gainProf('cai', 6); ok(cnt(/^採藥：.*閉著眼/) === 1, '採藥那句說了 ' + cnt(/閉著眼/));
    P.prof.kuang = { lv: 60, xp: 0 }; gainProf('kuang', 6, 5); gainProf('kuang', 6, 5); ok(cnt(/^挖礦：.*閉著眼/) === 1 && cnt(/閉著眼/) === 2, '每門一次');
    { const c0 = carryCap(); addItem('bag_cloth', 1); addItem('bag_trade', 1); ok(carryCap() === c0 + ITEMS.bag_trade.cap, '背囊沒加負重，或兩個疊加了'); takeItems('bag_cloth', 1); takeItems('bag_trade', 1); }
    P.eq.belt = null; const w = () => carryNow() / carryCap(); while (w() <= .6) addItem('ore_fe', 1); ok(cnt(/想多背一點/) === 0, '沒過七成五就說了'); while (w() <= .9) addItem('ore_fe', 1); await 0; ok(cnt(/想多背一點/) === 1, '負重那句說了 ' + cnt(/想多背一點/));
    P.inv = P.inv.filter(i => i.id !== 'ore_fe'); while (w() <= .9) addItem('ore_fe', 1); await 0; ok(cnt(/想多背一點/) === 1, '負重那句又說一次');
    const t = said.find(x => /想多背一點/.test(x)); info.push(t); ok(/天星分號有腰帶/.test(t) && /灰窯驛站有驢/.test(t), '沒指去哪：' + t); log = L0;
    const o = JSON.parse(serialize()); delete o.flags.vgLoad; ok(loadState(o) !== false && !S.flags.vgLoad, '舊存檔讀不進來');
    return { fail, info };
  });
  for (const i of r.info) console.log('  ' + i);
  for (const f of r.fail) console.log('FAIL ' + f);
  if (errs.length) console.log('FAIL 頁面錯誤：' + errs.slice(0, 3).join('；'));
  const bad = r.fail.length || errs.length; console.log(bad ? '失敗' : 'ok 經濟數值（第 50 批）');
  await b.close(); process.exit(bad ? 1 : 0);
})();
