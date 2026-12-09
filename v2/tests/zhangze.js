// V2-IB 瘴澤：進圖（村、窩、NPC）、北緣出口沒通時說「路還沒通」、瘴口村攤子賣蒙面巾收瘴艾（灰窯的店不收）、採藥兩成被蠱蟲伏擊、
// 晴陰天四成轉霧、夜裡屍傀變多、大地圖畫得出來、說明頁有「瘴澤」、存讀檔後還在瘴澤
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.addInitScript(() => { window.ACT_FAST = true; });   // 跑條立刻完成（act.js）
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForTimeout(500);
  const r = await p.evaluate(() => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const at = (hour, wx) => { S.t = Math.floor(S.t / 1440) * 1440 + hour * 60; SHL_TIME._force(wx ? { wx } : {}); };
    const go = (x, y) => { P.x = x; P.y = y; P._path = null; };
    const peace = () => { for (const e of S.ents) if (e.k === 'mon') e.dead = 1; };
    P.fat = 0; P.sat = 100; at(10, 'clear');

    // 1. 進圖：四個人、三處瘴蟾窩、蠱蟲群、白天的屍傀；地點名；濃度
    gotoMap('zhangze', 56, 1);
    const n = (m) => S.ents.filter(e => e.mon === m && !e.dead).length;
    out.ents = { toad: n('zz_toad'), gu: n('zz_gu'), puppet: n('zz_puppet'), npc: S.ents.filter(e => e.k === 'npc' && /^zz_/.test(e.def)).map(e => e.def) };
    ok(mapId() === 'zhangze' && out.ents.npc.length === 4, '瘴澤的人不對 ' + JSON.stringify(out.ents));
    ok(out.ents.toad === 3 && LAIRS.filter(l => l.m === 'zz_toad').length === 3 && out.ents.gu >= 2 && out.ents.puppet >= 1, '瘴澤的敵人不對 ' + JSON.stringify(out.ents));
    out.region = [regionName(56, 11), regionName(56, 40), regionName(20, 64), regionName(58, 73), regionName(95, 41)];
    ok(out.region.join() === '瘴澤・瘴口村,瘴澤・瘴澤,瘴澤・瘴澤毒沼,瘴澤・瘴澤渡,瘴澤・殃宅外亂葬崗', '地點名不對 ' + out.region);
    out.lv = [miasmaAt(56, 11), miasmaAt(56, 40), miasmaAt(20, 64), miasmaAt(58, 73), miasmaAt(95, 41)];
    ok(out.lv.join() === '1,2,2,0,1', '瘴氣濃度不對 ' + out.lv);
    ok(GR.some(g => g === G.ZZEARTH) && GR.some(g => g === G.ZZGRAVE) && OB.includes(O.ZZ_YGATE) && OB.includes(O.ZZ_BOAT) && OB.includes(O.ZZ_TEASHED), '瘴澤的地或物件不齊');
    ok(findPath(null, 56, 1, 57, 72, 60000) && findPath(null, 56, 1, 92, 40, 60000) && findPath(null, 56, 1, 24, 60, 60000), '從北口走不到渡口、亂葬崗或毒沼');

    // 2. 北緣出口：鎮西城還沒做就說路還沒通；殃宅大門、渡船只能看
    if (typeof MAPS.zhenxi === 'undefined') {
      const h = objHint(K(56, 0)); out.noroad = h && h.act;
      ok(OB[K(56, 0)] === O.ZZ_NOROAD && h && /路還沒通/.test(JSON.stringify(h)) && MAPS.zhangze.exits.length === 0, '北緣沒說路還沒通 ' + JSON.stringify(h));
    } else ok(OB[K(56, 0)] === O.EXIT && MAPS.zhangze.exits[0].to === 'zhenxi', '北緣出口不通往鎮西城');
    const gk = OB.indexOf(O.ZZ_YGATE), bk = OB.indexOf(O.ZZ_BOAT);
    ok(!passable(gk % MW, (gk / MW) | 0) && !passable(bk % MW, (bk / MW) | 0) && objHint(gk) && objHint(bk), '殃宅大門或渡船不是只能看');

    // 3. 瘴口村攤子：買得到蒙面巾（頭部），收瘴艾、蟾酥；灰窯的藥鋪不收
    peace(); at(10, 'clear'); P.gold = 100;
    const wife = S.ents.find(e => e.def === 'zz_aiwife'), mi = S.shops[ZZ_SHOP].findIndex(s => s.id === 'mask'), g0 = P.gold;
    ok(mi >= 0 && buy(wife, mi, 1) === '' && countItem('mask') === 1 && P.gold === g0 - 8, '攤子買不到蒙面巾');
    const mk = P.inv.findIndex(i => i.id === 'mask'); useItem(mk);
    ok(P.eq.head === 'mask', '蒙面巾戴不上頭');
    out.sell = { ai: sellPrice(wife, { id: 'zhang_ai', n: 1 }), su: sellPrice(wife, { id: 'chan_su', n: 1 }), pill: ITEMS.pill_zhang && ITEMS.pill_zhang.v };
    ok(out.sell.ai > 0 && out.sell.su > 0, '攤子不收瘴艾或蟾酥 ' + JSON.stringify(out.sell));
    const other = Object.keys(SHOPS).filter(id => !/^z[xz]/.test(id) && (SHOPS[id].buys || []).includes('herb'));
    out.otherHerb = other.length;
    ok(other.length && other.every(id => buysMult(id, { id: 'zhang_ai', n: 1 }) === 0 && buysMult(id, { id: 'chan_su', n: 1 }) === 0), '外地收草藥的店也收瘴艾或蟾酥');
    for (const id of ['zhang_ai', 'chan_su', 'mask', 'pill_zhang']) ok(ITEMS[id] && ITEMS[id].ic && (SHL_ICONS.raw(ITEMS[id].ic) || ICONS[ITEMS[id].ic]), id + ' 沒有圖示或沒登記');

    // 4. 採藥：兩成機率驚動蠱蟲（各擲 300 次）
    let amb = 0; go(56, 40);
    for (let i = 0; i < 300; i++) { for (const e of S.ents) if (e.mon === 'zz_gu' && mdist(e, P) <= 2) e.dead = 1; const c0 = S.ents.filter(e => e.mon === 'zz_gu' && !e.dead).length; gatherMishap('瘴澤', 'herb'); if (S.ents.filter(e => e.mon === 'zz_gu' && !e.dead).length > c0) amb++; }
    out.ambush = amb; ok(amb > 35 && amb < 90, '採藥 300 次被蠱蟲伏擊 ' + amb + ' 次');
    peace();

    // 5. 天候：晴、陰天四成轉霧（看早上 7 點）
    SHL_TIME._force({}); let base = 0, fog = 0;
    for (let d = 1; d < 900; d++) { const t = d * 1440 + 420, w0 = WX_HERE0(t); if (!['clear', 'overcast'].includes(w0)) continue; base++; if (/fog/.test(SHL_TIME.weatherHere(t, 'zhangze'))) fog++; }
    out.fog = [fog, base]; ok(base > 50 && fog / base > 0.28 && fog / base < 0.52, '晴陰天轉霧比例不對 ' + JSON.stringify(out.fog));

    // 6. 夜裡屍傀多：中午到半夜
    for (const e of S.ents) if (e.mon === 'zz_puppet') e.dead = 1;
    at(12, 'clear'); lairFill(true); beastHour(); const pd = n('zz_puppet');
    at(23, 'clear'); beastHour(); const pn = n('zz_puppet');
    out.puppet = [pd, pn]; ok(pd >= 1 && pn > pd, '夜裡屍傀沒變多 ' + JSON.stringify(out.puppet));
    at(10, 'clear');

    // 7. 大地圖與說明頁
    let big = ''; try { big = bigMapURL(); } catch (e) { fail.push('大地圖丟錯 ' + e.message); }
    ok(big && big.length > 1000, '大地圖畫不出來');
    const hp = helpPages(); out.help = Object.keys(hp).includes('瘴澤') || (Array.isArray(hp) && hp.some(x => x && (x[0] === '瘴澤' || x.t === '瘴澤')));
    ok(out.help && HELP_CAT['瘴澤'] === 2, '說明頁沒有瘴澤');

    // 8. 存檔：人在瘴澤渡
    peace(); go(57, 74); save();
    return { fail, out };
  });
  await p.reload(); await p.waitForTimeout(500);
  const r2 = await p.evaluate(() => { closePanel(); const okk = loadState(localStorage.getItem(SAVE_KEY)); return { okk, map: mapId(), at: [P.x, P.y], region: regionName(P.x, P.y), npcs: S.ents.filter(e => e.k === 'npc').map(e => e.def), head: P.eq.head, zz: S.zz }; });
  if (!(r2.okk && r2.map === 'zhangze' && r2.at[0] === 57 && r2.at[1] === 74 && r2.region === '瘴澤・瘴澤渡' && r2.npcs.includes('zz_ferry') && r2.head === 'mask' && r2.zz)) r.fail.push('讀檔後不在瘴澤 ' + JSON.stringify(r2));
  console.log(JSON.stringify(r.out));
  console.log('ERRS', JSON.stringify(errs.slice(0, 8)));
  const fail = r.fail.concat(errs);
  console.log(fail.length ? 'FAIL ' + JSON.stringify(fail, null, 1) : 'zhangze ok');
  await b.close();
  process.exit(fail.length ? 1 : 0);
})();
