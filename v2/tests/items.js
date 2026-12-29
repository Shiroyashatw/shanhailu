// V2-A：物品與店鋪接上舊資料。用法：node v2/tests/items.js [--shot 截圖路徑]（其他參數不理）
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
    const D = SHL_DATA, fail = [], ok = (c, m) => { if (!c) fail.push(m); };
    // 舊資料每一件都轉出來，欄位齊全
    for (const id of [...Object.keys(D.ITEMS), ...Object.keys(D.BASES)]) ok(ITEMS[id], '缺 ' + id);
    for (const [id, I] of Object.entries(ITEMS)) {
      ok(typeof I.n === 'string' && I.n && TYPE_NAME[I.t] && I.v >= 0 && I.w >= 0 && I.ic, '欄位不全 ' + id);
      if (I.t === 'weapon') ok(I.dmg && I.dmg[0] > 0 && I.slot, '武器沒傷害 ' + id);
      if (I.t === 'armor') ok(I.armor > 0 && I.slot, '防具沒護甲 ' + id);
    }
    ok(ITEMS.pot_hp.heal === 30 && ITEMS.bread.sat === 20 && ITEMS.saber.dmg[0] === 7, '轉換數值不對');
    // 店：舊版建築代號、貨表非空、貨都查得到
    for (const id of ['hy_market', 'hy_apoth', 'hy_smith', 'hy_leather', 'hy_inn', 'heitan_0']) {
      ok(SHOPS[id] && SHOPS[id].stock.length, '店空 ' + id);
      for (const [i, n] of SHOPS[id].stock) ok(ITEMS[i] && n > 0, `${id} 貨不明 ${i}`);
    }
    ok(SHOPS.hy_smith.n === '石記鐵鋪', '店名沒讀舊資料');
    // 圖示：舊版圖示畫得出來（16×16），地圖版 8×8 有像素
    const filled = (c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return n; };
    for (const id in ITEMS) { ok(filled(itemIcon16(id)) > 0, '圖空 ' + id); ok(itemIcon(id).width === 8 && filled(itemIcon(id)) > 0, '地圖圖空 ' + id); ok(itemIconURL(id).startsWith('data:image/png'), '面板圖 ' + id); }
    // 泥偶原來只有 8×8 的替代圖，第 48 批（icons_cute4.js）補畫成 16×16
    ok(itemIcon16('saber').width === 16 && itemIcon16('se_doll').width === 16, '圖示來源不對');
    // 買一件、賣一件，銀兩有變
    newGame(); closePanel();
    const e = S.ents.find(x => x.k === 'npc' && DEF[x.def].shop && !DEF[x.def].fence);
    const st = S.shops[DEF[e.def].shop], id = st[0].id, g0 = P.gold = 500, price = buyPrice(e, id);
    buy(e, 0); ok(P.gold === g0 - price && countItem(id) >= 1, '買不成');
    const g1 = P.gold, idx = P.inv.findIndex(i => i.id === id && !i.st), sp = sellPrice(e, P.inv[idx]);
    sell(e, idx); ok(P.gold === g1 + sp && sp > 0, '賣不成');
    // 面板字樣
    tradePanel(e);
    const html = panelEl.innerHTML;
    ok(html.includes('銀兩') && !html.includes('金幣'), '面板仍寫金幣');
    ok(panelEl.querySelectorAll('img').length >= st.length, '面板缺圖');
    // 用了會有反應的東西，背包都要有鈕（V2-O3）：真的拿一件去 useItem，不是「現在用不上」「帶在身上就有用」的都算。包囊不在十格裡，不算
    closePanel(); headClose(); const L0 = log, no = []; let said = []; log = (t) => { said.push(t); };
    for (const id in ITEMS) {
      P.inv = [{ id, n: 2 }]; if (ITEMS[id].slot && !slotFor(id) || itemActs(P.inv[0]).some(([k]) => /^(use|equip|uneq)$/.test(k))) continue;
      said = []; useItem(0); if (!said.some(t => /現在用不上|帶在身上就/.test(t))) no.push(id); closePanel(); headClose();
    }
    log = L0; ok(!no.length, '背包裡沒有「用」的鈕（加 USE_VERB 或 verb）：' + no);
    return { items: Object.keys(ITEMS).length, shops: Object.fromEntries(['hy_market', 'hy_apoth', 'hy_smith', 'hy_leather', 'hy_inn', 'heitan_0'].map(k => [k, SHOPS[k].stock.length])), trade: { shop: DEF[e.def].shop, id, price, sell: sp }, fail };
  });
  const si = process.argv.indexOf('--shot'), shot = si > 1 && process.argv[si + 1];
  if (shot) await p.screenshot({ path: shot });
  console.log(JSON.stringify(r));
  console.log('ERRS', JSON.stringify(errs));
  await b.close();
  process.exit(r.fail.length || errs.length ? 1 : 0);
})();
