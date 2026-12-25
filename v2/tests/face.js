// 第 39 批 9B 勢力事件：每件事件各跑一遍（開始有訊息、傳聞、天下圖的「勢」；地圖上有擺設與人、不擋路；插手有後果；不管會自己結束；痕跡到期還原）；
// 兩家對上的選之前寫明兩邊的聲望；存讀檔痕跡還在；排程連過 60 天不出錯、次數在範圍內、同時不超過兩件、同一張圖不會兩件。
// 用法：node v2/tests/face.js [截圖資料夾]
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  await p.waitForTimeout(500);
  const r = await p.evaluate(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); }, out = {};
    newGame(); closePanel();
    const calm = () => { P.hp = maxHp(); P.sat = 100; P.fat = 0; S.over = null; S.arrest = null; P.wanted = 0; closePanel(); headClose(); for (const e of S.ents) if (e.k === 'mon') e.dead = 1; };
    const at = (h) => { S.t = Math.floor(S.t / 1440) * 1440 + h * 60; };
    const nextDay = () => { S.t = (Math.floor(S.t / 1440) + 1) * 1440 + 7 * 60; feDawn(); };
    const reachN = (sx, sy) => { const seen = new Uint8Array(MW * MH), q = [K(sx, sy)]; seen[q[0]] = 1; let n = 0;
      while (q.length) { const k = q.pop(); n++; const x = k % MW, y = (k / MW) | 0; for (const [dx, dy] of DIRS) { const nx = x + dx, ny = y + dy, nk = K(nx, ny); if (inb(nx, ny) && !seen[nk] && passable(nx, ny)) { seen[nk] = 1; q.push(nk); } } } return n; };
    ok(Object.values(FE).filter(D => D.f.includes('dawn') && D.f.length === 1).length >= 2 && Object.values(FE).filter(D => D.f.includes('star') && D.f.length === 1).length >= 2
      && Object.values(FE).some(D => D.f[0] === 'hs' && D.f.length === 1) && Object.values(FE).some(D => D.f.length === 2), '事件數不夠（破曉 2、天星 2、黑水 1、兩家對上 1）');
    out.ev = {};
    for (const id in FE) for (const m of Object.keys(FE[id].at)) {
      calm(); S.face = null; at(21); facS().dawn = 10; facS().star = 10; hsS().rep = 10; P.gold = 200;
      const D = FE[id];
      gotoMap(m, 5, 5); calm(); festSync();
      const [ax, ay] = D.at[m], st = freeNear(ax, ay + 4) || [ax, ay + 3], n0 = reachN(st[0], st[1]);
      const lm = S.log[S.log.length - 1], ev = feStart(id, m);   // 訊息列滿 90 則會從頭丟，用最後一則當界線
      ok(ev && feAt(m) === ev, `${id}@${m} 沒開起來`);
      ok(S.log.slice(S.log.indexOf(lm) + 1).some(l => /【勢力】/.test(l.t || l.text || l)), `${id}@${m} 訊息列沒說`);
      ok(wmMarks(m).some(x => x.t === '勢'), `${id}@${m} 天下圖沒有標記`);
      S.npc.heard = S.npc.heard || []; let ru = rumorNew(); for (let i = 0; i < 6 && ru && ru.kind !== 'fe'; i++) ru = rumorNew();   /* 古墓的傳聞有幾趴機率插隊（grave.js、grave_out.js） */ ok(ru && ru.kind === 'fe', `${id}@${m} 沒有傳聞`); { const r2 = rumorNew(); ok(!r2 || r2.sk !== ru.sk, `${id}@${m} 傳聞重複`); }
      festSync();
      const props = (typeof D.props === 'function' ? D.props(ev) : D.props).filter(Boolean);
      ok(props.every(([dx, dy, o]) => OB[K(ax + dx, ay + dy)] === o), `${id}@${m} 擺設沒全放上`);
      ok(D.crew.every(([c]) => S.ents.some(e => e.def === `fe_${c}_${m}`)), `${id}@${m} 事情裡的人沒來`);
      const n1 = reachN(st[0], st[1]), blk = props.filter(([dx, dy, o]) => ODEF[o].b).length;
      ok(n1 >= n0 - blk - D.crew.length - 2, `${id}@${m} 擺設截斷了路（少了 ${n0 - n1} 格）`);
      if (m === Object.keys(D.at)[0]) {   // 插手一次（每件事件第一張圖）
        const repAll = () => Object.fromEntries(Object.keys(FQ_F).map(f => [f, fqRepOf(f)])), r0 = repAll(), g0 = P.gold;
        if (D.acts) {
          const e = S.ents.find(x => x.def === `fe_${D.crew[0][0]}_${m}`); interactPanel(e);
          const row = headRows()[0].find(o => /^fe\d/.test(o.act)); ok(row, `${id} 人頭上沒有插手的鈕`);
          if (row) { if (D.f.length === 2) ok((row.extra.match(/聲望 [+−]/g) || []).length >= 2, `${id} 兩家對上沒寫明兩邊的聲望：${row.extra}`); HEAD.on[row.act].call(HEAD); }
          headClose();
        } else if (D.use) { for (let j = 0; j < 3; j++) { const pr = (D.props(ev))[2 + j]; if (!pr) continue; ACT_AT = [ax + pr[0], ay + pr[1]]; D.use(ev, 2 + j, ax + pr[0], ay + pr[1]); HEAD.opts[0].fn(); headClose(); } ACT_AT = null; }
        const r1 = repAll();
        ok(JSON.stringify(r0) !== JSON.stringify(r1) || P.gold !== g0, `${id} 插手沒有後果`);
        out.ev[id] = [ev.res, Object.keys(r1).map(k => +(r1[k] - r0[k]).toFixed(1)).join(','), P.gold - g0];
      }
      // 不管（或插手後）到期：自己結束、痕跡上去、再過幾天還原
      for (let i = 0; i < 5 && feAt(m); i++) nextDay();
      ok(!feAt(m), `${id}@${m} 不會自己結束`);
      ok(S.face.hist[0] && S.face.hist[0].key === id, `${id}@${m} 沒記進過去的事`);
      const fx = S.face.fx.slice(); festSync();
      if (fx.some(x => x.k === 'guard' && x.m === m)) ok(S.ents.some(e => /^fe_guard_/.test(e.def)), `${id}@${m} 加的哨兵沒來`);
      if (fx.some(x => x.k === 'stock')) { const x = fx.find(x => x.k === 'stock'); ok(SHOPS[x.shop].stock.some(r => r.fe && r[0] === x.id), `${id}@${m} 店裡沒多那樣貨`); }
      for (let i = 0; i < 6; i++) nextDay(); festSync();
      ok(!S.face.fx.length && !Object.values(SHOPS).some(s => s.stock && s.stock.some(r => r.fe)) && !S.ents.some(e => /^fe_/.test(e.def)), `${id}@${m} 痕跡沒還原`);
      ok(!Object.keys(OB).length || props.every(([dx, dy, o]) => OB[K(ax + dx, ay + dy)] !== o), `${id}@${m} 擺設沒收`);
    }
    // ---- 價錢的痕跡：特賣 85 折；存讀檔還在 ----
    calm(); S.face = null; gotoMap('guandao', 30, 45); calm(); at(10);
    const jia = S.ents.find(e => e.def === 'np_jia'), top = SHOPS.dy_market.stock.slice().sort((a, b) => b[2] - a[2])[0][0], p0 = buyPrice(jia, top);
    feStart('fe_caravan', 'guandao'); const p1 = buyPrice(jia, top); ok(p1 < p0, `特賣沒便宜 ${p0}→${p1}`);
    const sv = serialize(); newGame(); ok(loadState(sv), '讀不回來'); ok(feAt('guandao') && buyPrice(S.ents.find(e => e.def === 'np_jia'), top) === p1, '讀檔後事件或特賣不見了');
    feEnd(feAt('guandao')); ok(SHOPS.dy_market.stock.some(r => r.fe), '商隊走了沒留貨');
    const sv2 = serialize(); for (const sh in SHOPS) SHOPS[sh].stock = SHOPS[sh].stock.filter(r => !r.fe); ok(loadState(sv2) && SHOPS.dy_market.stock.some(r => r.fe), '讀檔後多的貨不見了');

    // ---- 排程：60 天 ----
    newGame(); closePanel(); window.FE_RAND = 1; let starts = 0, maxOn = 0, dup = 0, early = 0; const seenId = new Set();
    for (let d = 0; d < 60; d++) {
      S.t = (Math.floor(S.t / 1440) + 1) * 1440 + 7 * 60; dawn();
      const on = S.face.on; maxOn = Math.max(maxOn, on.length); if (new Set(on.map(e => e.m)).size !== on.length) dup++;
      for (const e of on) if (!seenId.has(e.id)) { seenId.add(e.id); starts++; if (e.d0 < 7) early++; }
      if (d % 10 === 0) passTime(30);
    }
    window.FE_RAND = 0;
    out.soak = { starts, maxOn, dup, early, day: day(), kinds: [...new Set(S.face.hist.map(h => h.key))].length };
    ok(starts >= 6 && starts <= 15, `60 天開了 ${starts} 件，不在 6–15`);
    ok(maxOn <= 2 && !dup && !early, `同時超過兩件、同圖兩件或第 7 天前就開 ${maxOn}/${dup}/${early}`);
    // 同一樣貨的痕跡重複加：只延日子，貨單與架上都只有一列（換日一天會叫好幾次）
    { const fx0 = S.face.fx.length; for (let i = 0; i < 5; i++) feFx({ k: 'stock', shop: 'hy_market', id: 'pill_wen', n: 2, days: 3 });
      ok(S.face.fx.length === fx0 + 1 && SHOPS.hy_market.stock.filter(r => r[0] === 'pill_wen').length === 1 && S.shops.hy_market.filter(r => r.id === 'pill_wen').length === 1, '同一樣貨的痕跡疊了好幾列 ' + S.face.fx.length + '/' + fx0);
      S.face.fx = S.face.fx.filter(x => x.id !== 'pill_wen'); feFxSync(); }
    return { fail, out };
  });
  console.log(JSON.stringify(r.out));
  await b.close();
  const all = r.fail.filter(Boolean).concat(errs);
  if (all.length) { console.log('FAIL\n' + all.join('\n')); process.exit(1); }
  console.log('face OK');
})();
