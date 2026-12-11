// V2-UD 東山的動態事件與路遇：東山大水（沙包、搶收、撐船、守住或決堤、決堤後矮橋淹一天與米價）、神像走了（廟少一尊、每天腳印換地方、
// 找到神像看真相、交祀社／萬神堂／由它去、不管它廟空了祀社冷了）、香期（香客、通鋪滿、捐粥、幫忙、扒手、團圓、賣乾糧、不管第三天粥斷）；
// 六種路遇各一次；登記在 revt（地區、圖、天數、季）；說明頁；存讀檔；截圖（DSX_SHOT）；沒有頁面錯誤
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
const SHOT = process.env.DSX_SHOT;
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForTimeout(500);
  const fail = [], out = {};
  const shot = async (name, js, arg) => { if (!SHOT) return; try { const v = await p.evaluate(js || (() => 0), arg); if (v !== undefined) console.log('shot', name, JSON.stringify(v)); } catch (e) { fail.push('截圖 ' + name + ' 擺不好：' + e.message.split('\n')[0]); return; }
    await p.evaluate(() => { closePanel(); headClose(); UI.refresh(); }); await p.waitForTimeout(900); await p.evaluate(() => { const b = document.getElementById('facban'); if (b) b.innerHTML = ''; }); await p.screenshot({ path: `${SHOT}/${name}.png` }); };
  const run = async (fn, arg) => { let r; try { r = await p.evaluate(fn, arg); } catch (e) { fail.push('丟錯 ' + e.message.split('\n').slice(0, 4).join(' | ')); return {}; } fail.push(...r.fail); Object.assign(out, r.out || {}); return r; };
  await p.evaluate(() => {
    closePanel();
    window.T = {
      at(d, h) { S.t = (d - 1) * 1440 + h * 60; SHL_TIME._force({ wx: 'clear' }); },
      starts(id, n) { const r = []; for (let d = 1; d < 900 && r.length < n; d++) { const e = revtAt('dongshan', d); if (e && e.id === id && e.start === d) r.push(d); } return r; },
      rest() { P.fat = 0; P.sat = 80; P.thirst = 0; P.hp = maxHp(); P.cold = 0; },
      opt(re) { const h = HEAD; if (!h || !h.opts) return false; const o = h.opts.find(x => re.test(x.label)); headClose(); if (!o) return false; o.fn(); return true; },
      npc(id) { return S.ents.find(e => e.def === id && !e.dead); },
      talk(id, act, arg) { const e = T.npc(id); if (!e) return [false, 'no ' + id]; const q = freeNear(e.x, e.y); P.x = q[0]; P.y = q[1]; interactPanel(e); const H = HEAD && HEAD.on && HEAD.on[act]; if (H) H.call(HEAD, arg); const l = HEAD && HEAD.line; headClose(); return [!!H, l]; },
      sync() { festSync(); npcSync(); festSync(); },
      use(o, x, y) { ODEF[o].use(x, y, K(x, y)); },
      find(o) { const k = OB.indexOf(o); return k < 0 ? null : [k % MW, (k / MW) | 0]; }
    };
    T.rest(); P.gold = 800;
  });

  // 0. 登記
  await run(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); };
    for (const [id, len, maps] of [['dsx_flood', 4, ['zhendong', 'fusang']], ['dsx_idolgo', 3, ['miaoqun', 'fusang']], ['dsx_xiangqi', 3, ['fusang']]]) {
      const E = REVT[id]; ok(E && E.region === 'dongshan' && E.len === len && maps.every(m => E.maps.includes(m)) && E.what, id + ' 沒登記好');
      ok(T.starts(id, 2).length === 2, id + ' 九百天裡排不到兩次'); }
    // 季看的是空檔的頭一天（revt.js），開始日可能晚幾天跨進下一季
    const inSeason = (d, ss) => [0, 6, 10].some(b => ss.includes(SHL_TIME.seasonOf((d - 1 - b) * 1440)));
    ok(T.starts('dsx_flood', 6).every(d => inSeason(d, [1, 2])), '大水排到了春冬');
    ok(T.starts('dsx_xiangqi', 6).every(d => inSeason(d, [0, 2])), '香期排到了夏冬');
    return { fail };
  });

  // 1. 東山大水：出手
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const [d0, d1] = T.starts('dsx_flood', 2); out.flood = [d0, d1]; window.DSX_FORCE = { broke: false };
    T.at(d0, 9); gotoMap('zhendong', 50, 58); T.sync(); const e = revtOn('dsx_flood'); ok(e && e.day === 1, '大水第一天不在');
    ok(OB.includes(O.DSX_SANDBAG) && OB.filter(o => o === O.DSX_RICE).length === FLD.rice_at.length && !OB.includes(O.DSX_BOAT), '第一天擺設不對');
    ok(findPath(null, 50, 58, FLD.pile[0], FLD.pile[1] - 1, 40000), '走不到沙包堆');
    for (let i = 0; i < 7; i++) T.use(O.DSX_SANDBAG, ...FLD.pile); ok(dsxEv(e).bags === FLD.maxBag, '沙包數不對 ' + dsxEv(e).bags);
    const mi0 = countItem('zd_mi'), rc = FLD.rice_at[0]; T.use(O.DSX_RICE, ...rc); ok(countItem('zd_mi') === mi0 + 2 && dsxEv(e).rice[0], '搶收不對');
    T.sync(); ok(OB[K(...rc)] !== O.DSX_RICE, '收過的稻還在');
    T.at(d0 + 1, 9); T.sync(); ok(OB.includes(O.DSX_BOAT), '第二天沒有船');
    T.use(O.DSX_BOAT, ...FLD.boat_at); ok(T.opt(/撐船/) && dsxEv(revtOn('dsx_flood')).boat === 1, '撐船救人不對');
    const e2 = dsxLast('dsx_flood'); window.DSX_FORCE = null; out.broke6 = fldBroke(e2); ok(!out.broke6 || wr('dsx:flood', e2.start, 0) < 0.05, '扛滿沙包還決堤');
    return { fail, out };
  });
  await shot('evt_flood', () => { const [d0] = T.starts('dsx_flood', 1); T.at(d0 + 2, 10); SHL_TIME._force({ wx: 'rain' }); T.sync(); P.x = 49; P.y = 58; });
  // 1b. 不管它：決堤（強制），隔天矮橋淹、米價漲到季末
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const [, d1] = T.starts('dsx_flood', 2); window.DSX_FORCE = { broke: true };
    T.at(d1 + 3, 10); gotoMap('zhendong', 50, 58); T.sync(); const e = revtOn('dsx_flood'); ok(e && e.day === 4, '大水第四天不在');
    const tw = T.npc('zd_star'), p0 = buyPrice(tw, 'zd_mi');
    T.at(d1 + 4, 10); zdFloodSync(); T.sync(); ok(fldDay(), '決堤那天沒算');
    const low = []; for (let k = 0; k < MW * MH; k++) if (GR[k] === G.ZD_LOWBR) low.push(OB[k] === O.ZD_FLOOD ? 1 : 0);
    out.low = [low.filter(x => x).length, low.length]; ok(out.low[0] >= out.low[1] - 2, '決堤那天矮橋沒淹 ' + out.low);
    const p1 = buyPrice(tw, 'zd_mi'); out.rice = [p0, p1]; ok(p1 > p0, '決堤後米價沒漲 ' + out.rice);
    T.at(d1 + 5, 10); zdFloodSync(); T.sync(); ok(!OB.some((o, k) => o === O.ZD_FLOOD && GR[k] === G.ZD_LOWBR), '隔天矮橋還淹著');
    ok(buyPrice(tw, 'zd_mi') > p0, '這一季米價就不漲了');
    // 下一季回來
    const nx = (Math.floor((d1 + 4 - 1) / 30) + 1) * 30 + 2; T.at(nx, 10); ok(buyPrice(tw, 'zd_mi') <= p0, '換季了米價還漲');
    window.DSX_FORCE = null; return { fail, out };
  });

  // 2. 神像走了
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const [d0, d1] = T.starts('dsx_idolgo', 2); out.ig = [d0, d1];
    T.at(d0, 10); gotoMap('miaoqun', 40, 34); T.sync(); const e = revtOn('dsx_idolgo'), Tm = DS_TP[igTemple(e)];
    ok(IG_TP.includes(Tm.id) && OB[K(Tm.x0 + 4, Tm.y0 + 1)] !== O.DS_IDOL && OB[K(Tm.x0 + 5, Tm.y0 + 1)] === O.DS_IDOL, '廟裡沒少一尊神像');
    const s1 = igSpots(e)[0]; ok(OB[K(s1[1], s1[2])] === O.DSX_PRINT, '第一天廟前沒有腳印');
    ok(!OB.includes(O.DSX_LOSTIDOL), '第一天就找得到神像');
    T.use(O.DSX_PRINT, s1[1], s1[2]); ok(dsxEv(e).seen === 1, '看腳印沒記');
    T.at(d0 + 1, 10); T.sync(); const s2 = igSpots(revtOn('dsx_idolgo'))[1];
    ok(OB[K(s2[1], s2[2])] === O.DSX_PRINT && OB[K(s1[1], s1[2])] !== O.DSX_PRINT, '第二天腳印沒換地方');
    const a = igIdolAt(revtOn('dsx_idolgo')); ok(a[0] === 'miaoqun' && OB[K(a[1], a[2])] === O.DSX_LOSTIDOL, '第二天找不到神像');
    ok(findPath(null, 40, 34, a[1], a[2] + 1, 60000) || findPath(null, 40, 34, a[1] - 1, a[2], 60000), '神像那裡走不到');
    // 三種真相都可能
    const tr = new Set(); for (let d = 1; d < 400; d++) tr.add(Math.floor(wr('dsx:ig', d, 1) * 3)); ok(tr.size === 3, '真相不到三種');
    const rep0 = dsSt().rep; T.use(O.DSX_LOSTIDOL, a[1], a[2]); ok(T.opt(/祀社/), '神像沒有交給祀社'); ok(dsSt().rep === rep0 + 3 && dsxEv(revtOn('dsx_idolgo')).back, '交給祀社不對');
    T.sync(); ok(OB[K(Tm.x0 + 4, Tm.y0 + 1)] === O.DS_IDOL && !OB.includes(O.DSX_LOSTIDOL), '神像沒回座');
    // 第二回：不管它 → 廟空了、祀社冷了
    T.at(d1 + 1, 10); gotoMap('miaoqun', 40, 34); T.sync(); const e1 = revtOn('dsx_idolgo'), T1 = DS_TP[igTemple(e1)];
    const rep1 = dsSt().rep; T.at(d1 + 2, 10); T.sync(); ok(dsSt().rep === rep1, '事情還沒過就冷了'); T.at(d1 + 3, 10); T.sync(); T.at(d1 + 4, 10); T.sync();
    ok(dsSt().rep === rep1 - 2 && dsxS().gone[T1.id], '不管它祀社沒冷、廟沒空 ' + rep1 + '→' + dsSt().rep);
    ok(OB[K(T1.x0 + 4, T1.y0 + 1)] !== O.DS_IDOL, '不管它那座廟還是兩尊');
    return { fail, out };
  });
  await shot('evt_idol', () => { const [, , d2] = T.starts('dsx_idolgo', 3); T.at(d2 + 1, 11); gotoMap('miaoqun', 40, 34); T.sync(); const a = igIdolAt(revtOn('dsx_idolgo')); const q = freeNear(a[1] - 2, a[2]); P.x = q[0]; P.y = q[1]; return a; });

  // 3. 香期
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const [d0, d1] = T.starts('dsx_xiangqi', 2); out.xq = [d0, d1];
    T.at(d0, 10); gotoMap('fusang', 70, 44); T.sync(); const e = revtOn('dsx_xiangqi');
    ok(S.ents.filter(x => /^dsx_xqc/.test(x.def)).length === 10 && T.npc('dsx_xqmom') && T.npc('dsx_xqson') && T.npc('dsx_xqthief'), '香客、老婦、扒手沒來');
    const g = T.npc('fsg_guest'); ok(g && fzLodge(g) === false, '香期通鋪還收');
    addItem('zd_mi', 6); const r0 = repOf('wanshen'); T.talk('fsg_porridge', 'dsx_xqdon', 'mi'); ok(dsxEv(e).don === 1 && repOf('wanshen') === r0 + 2, '捐米不對');
    T.talk('fsg_guest', 'dsx_xqhelp'); ok(dsxEv(e).help === day(), '幫忙沒記');
    const g0 = P.gold; T.talk('dsx_xqthief', 'dsx_xqcatch'); ok(dsxEv(e).thief && P.gold === g0 + XQ.thief && !T.npc('dsx_xqthief'), '抓扒手不對');
    T.talk('dsx_xqson', 'dsx_xqmeet'); T.sync(); ok(dsxEv(e).met && !T.npc('dsx_xqmom'), '團圓不對');
    addItem('bread', 1); const g1 = P.gold; T.talk('dsx_xqpil', 'dsx_xqsell'); ok(P.gold > g1 + ITEMS.bread.v, '賣乾糧沒比平常貴');
    T.at(d0 + 2, 10); T.sync(); ok(!T.npc('dsx_xqfaint') && !dsxEv(revtOn('dsx_xiangqi')).out, '捐過了第三天還斷粥');
    // 第二回：都不管
    T.at(d1 + 2, 10); gotoMap('fusang', 70, 44); T.sync(); ok(dsxEv(revtOn('dsx_xiangqi')).out && T.npc('dsx_xqfaint') && dsxS().xqMem === 'bad', '不管它第三天沒斷粥');
    const [h, l] = T.talk('fsg_elder', 'dsx_xqmem'); ok(h && /粥斷/.test(l || ''), '大長老沒記著');
    T.at(d1 + 3, 10); T.sync(); ok(!S.ents.some(x => /^dsx_xq/.test(x.def)), '香期過了香客還在');
    return { fail, out };
  });
  await shot('evt_xiangqi', () => { const [, , d2] = T.starts('dsx_xiangqi', 3); T.at(d2, 11); gotoMap('fusang', 70, 44); T.sync(); P.x = 70; P.y = 45; });

  // 4. 路遇：六種各一次（在廢廟群的野外）
  await run(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    // 自然的：多少天會遇到一次、種類都會出現
    const seen = new Set(); let n = 0; for (let d = 1; d < 300; d++) { if (wr('dsx:ry', d, 0) <= 0.45) { n++; seen.add(RY_KINDS[Math.floor(wr('dsx:ry', d, 1) * RY_KINDS.length)]); } }
    out.ryRate = n / 300; ok(seen.size === 6 && n > 60 && n < 200, '路遇的頻率或種類不對 ' + n + ' ' + [...seen]);
    const go = (k, d) => { T.at(d, 10); gotoMap('miaoqun', 20, 40); T.rest(); P.x = 20; P.y = 40; window.DSX_FORCE = { ry: k }; dsxS().ry = null; T.sync(); };
    let d = 400;
    go('refugee', d++); ok(T.npc('dsx_ryref'), '沒遇到背神像的難民'); const c0 = countItem('ds_cake'); T.talk('dsx_ryref', 'dsx_ry', 'carry'); ok(countItem('ds_cake') === c0 + 1 && ryS().done, '幫難民背神像不對');
    go('mad', d++); ok(T.npc('dsx_rymad'), '沒遇到瘋子'); const [, ml] = T.talk('dsx_rymad', 'dsx_ry', 'mad'); const M = ryS().mad;
    ok(M && M.out.length === 3 && lzLot().some(t => M.out[M.true].includes(t.replace(/^「|」$/g, ''))), '瘋子的三句話裡沒有真的 ' + ml);
    go('umbrella', d++); SHL_TIME._force({ wx: 'rain' }); T.talk('dsx_ryumb', 'dsx_ry', 'umb'); P.sick.acc.wet = 5; const wet = sickAcc('wet', 'x', 10, 1, ''); ok(umbOn() && wet === false && P.sick.acc.wet === 0, '共傘沒擋雨'); SHL_TIME._force({ wx: 'clear' });
    go('monkey', d++); ok(T.npc('dsx_rymonk'), '沒遇到猴子'); addItem('berry', 1); const r0 = dsSt().rep; T.talk('dsx_rymonk', 'dsx_ry', 'berry'); ok(dsSt().rep === r0 + 1 && !T.npc('dsx_rymonk'), '丟野莓引開猴子不對');
    go('argue', d++); ok(T.npc('dsx_rya') && T.npc('dsx_ryb'), '沒遇到吵架的'); const r1 = dsSt().rep; T.talk('dsx_rya', 'dsx_ry3', 'mid'); ok(dsSt().rep === r1 + 2, '勸架不對');
    go('kan', d++); const kp = T.find(O.DSX_KAN); ok(kp && !ROAD[K(...kp)], '沒遇到路邊小龕，或擺在路上擋路');
    if (kp) { addItem('bread', 1); T.use(O.DSX_KAN, ...kp); ok(T.opt(new RegExp('放一份' + ITEMS.bread.n)), '小龕放不了東西'); ok(dsxS().kan && dsxS().kan.item === 'bread', '小龕沒記');
      T.use(O.DSX_KAN, ...kp); ok(!dsxS().kan.got, '當天就回禮了');
      T.at(d, 10); window.DSX_FORCE = null; dsxS().ry = { d: day(), k: null, done: 1 }; T.sync(); ok(OB[K(...kp)] === O.DSX_KAN && OVAR[K(...kp)] === 1, '隔天小龕不在了');
      const inv0 = P.inv.reduce((a, it) => a + it.n, 0); T.use(O.DSX_KAN, ...kp); ok(dsxS().kan.got && P.inv.reduce((a, it) => a + it.n, 0) > inv0, '隔天沒回禮'); }
    window.DSX_FORCE = null;
    // 說明頁
    const txt = JSON.stringify(helpPages()); ok(['東山大水', '神像走了', '香期', '路遇'].every(w => txt.includes(w)), '說明頁沒寫齊');
    save(); return { fail, out };
  });
  for (const k of ['refugee', 'mad', 'umbrella', 'monkey', 'argue', 'kan']) await shot('ry_' + k, (k) => { T.at(500, 11); gotoMap('miaoqun', 20, 40); P.x = 20; P.y = 40; window.DSX_FORCE = { ry: k }; dsxS().ry = null; if (k === 'umbrella') SHL_TIME._force({ wx: 'rain' }); T.sync(); window.DSX_FORCE = null; }, k);
  await p.reload(); await p.waitForTimeout(500);
  const r2 = await p.evaluate(() => { closePanel(); const okk = loadState(localStorage.getItem(SAVE_KEY)); return { okk, gone: S.dsx && Object.keys(S.dsx.gone || {}).length, mem: S.dsx && S.dsx.xqMem, ev: S.dsx && Object.keys(S.dsx.ev || {}).length }; });
  if (!(r2.okk && r2.gone >= 1 && r2.mem === 'bad' && r2.ev >= 4)) fail.push('讀檔後不對 ' + JSON.stringify(r2));
  console.log(JSON.stringify(out));
  console.log('ERRS', JSON.stringify(errs.slice(0, 8)));
  const all = fail.concat(errs);
  console.log(all.length ? 'FAIL ' + JSON.stringify(all, null, 1) : 'dsx_evt ok');
  await b.close();
  process.exit(all.length ? 1 : 0);
})();
