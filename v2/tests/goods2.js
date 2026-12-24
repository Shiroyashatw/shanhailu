// 貨架、櫃台、幌子、物品圖示（V2-9K）：架上擺的跟貨單對得上、隔壁不重樣；只換圖——格子、圖的大小與位置都沒動；每樣物品有新圖示；每一類都有幌子
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } }), errs = [];
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '../index.html')); await p.waitForFunction(() => typeof S !== 'undefined' && S && P);
  const r = await p.evaluate(() => {
    const fail = [], ck = (c, t) => { if (!c) fail.push(t); }, url = (c) => c.toDataURL(), filled = (c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 128) n++; return n; };
    const kinds = Object.keys(YK_KINDS), kindOf = (n) => n && n.replace(/\d$/, '');
    // 每一類：三種貨架、四種櫃台、一種幌子，圖彼此不同
    const seen = {}; const paint = (w, h, fn) => { const [c, g] = mkc(w, h); fn(g); return c; };
    for (const k of kinds) {
      for (const v of [0, 1, 2]) { const c = paint(16, 26, (g) => YK_SHELF[k](g, v)), u = url(c); ck(filled(c) > 150, `貨架 ${k}${v} 太空`); ck(!seen[u], `貨架 ${k}${v} 跟 ${seen[u]} 同圖`); seen[u] = k + v; }
      const c = paint(16, 20, (g) => ykCounter(g, k, 0)), u = url(c); ck(!seen[u], `櫃台 ${k} 跟 ${seen[u]} 同圖`); seen[u] = '櫃' + k;
      ck(YK_SIGN[k] && filled(paint(16, 17, YK_SIGN[k])) > 90, `幌子 ${k} 沒有圖`);
      if (k !== 'jia') { const s = url(paint(16, 17, YK_SIGN[k])); ck(!seen[s], `幌子 ${k} 跟 ${seen[s]} 同形`); seen[s] = '幌' + k; }
    }
    for (const id in ITEMS) ck(YK_KINDS[ykItemKind(id)], `${id} 分不出貨類`);
    // 店裡：架上的類別是這家店賣的；主要的一定有；左右相鄰不重樣；畫過以後格子一格都沒變
    let shelves = 0, shops = 0; const tot = {}, sum = () => { let h = 0; for (let k = 0; k < MW * MH; k++) h = (h * 31 + (OB[k] || 0) * 7 + (OVAR[k] || 0) + (passable(k % MW, k / MW | 0) ? 3 : 0)) | 0; return h; };
    for (const m of ['wild', 'guandao', 'zhenxi', 'xikou', 'qingqiu', 'danhu', 'ganyuan', 'zhenbei', 'zhendong', 'zhennan', 'hanyuan', 'zhaoyao', 'sanshen']) {
      mapArrays(m); CUR_MAP = m; const h0 = sum(), B = {};
      for (let k = 0; k < MW * MH; k++) {
        const o = OB[k]; if (!YK_LIST[o] || !OBJSPR[o]) continue; const x = k % MW, y = k / MW | 0; variantOf(o, x, y, k); const v = variantOf(o, x, y, k), n = ykName(o, x, y, k);
        ck(Number.isInteger(v) && v >= 0 && OBJSPR[o].v[v] && OBJSPR[o].v[v][0].height === 16 - OBJSPR[o].oy && OBJSPR[o].v[v][0].width === OBJSPR[o].w, `${m} ${x},${y} 圖的大小變了`);
        const z = ZN[k], Ks = z >= 0 && ykBldKinds(z); if (!Ks || !ykIsShelf(o) || HM_AT.has(k)) continue;
        shelves++; (B[z] = B[z] || []).push(kindOf(n)); ck(Ks.includes(kindOf(n)), `${m} ${BLD[z].n} 架上擺了不賣的 ${n}`);
        if (ykIsShelf(OB[k - 1]) && ZN[k - 1] === z) ck(ykName(OB[k - 1], x - 1, y, k - 1) !== n, `${m} ${BLD[z].n} ${x},${y} 跟左邊同一種`);
      }
      for (const z in B) { shops++; const Ks = ykBldKinds(+z); ck(B[z].includes(Ks[0]), `${BLD[z].n} 沒擺主要賣的 ${Ks[0]}`); tot[BLD[z].n] = Ks[0]; }
      ck(sum() === h0, m + ' 的格子變了');
    }
    ck(shelves > 50 && shops > 20, `有架子的店太少 ${shops}／${shelves}`);
    const want = { 回春藥鋪: 'yao', 石記鐵鋪: 'tie', 皮貨行: 'pi', 炭行: 'tan', 半卷書肆: 'shu', 窯市陶坊: 'tao', 窯邊茶棚: 'cha', 當鋪: 'zhen', 天星分號: 'za', 凍魚行: 'yu', 多汁果行: 'guo', 弓鋪: 'jian', 鹽棧: 'liang', 老窯客棧: 'jiu', 餅鋪: 'shi' };
    for (const n in want) { const z = BLD.findIndex(b => b && b.n === n), K0 = z >= 0 && ykBldKinds(z); ck(K0 && K0[0] === want[n], `${n} 應該是 ${want[n]}，算成 ${K0}`); ck(z >= 0 && YK_SIGN[ykSignOf(z)], n + ' 沒有幌子'); }
    for (const id in BSIGN) { const z = BIDX[id]; if (z !== undefined && BLD[z]) ck(YK_SIGN[ykSignOf(z)], `${BLD[z].n} 原來有招牌，現在沒有`); }
    // 物品圖示：每一樣都不空白、不是替代圖、不是舊圖（新畫法登記在 EA_ICON／EBI／ICON_FIX，或一本技能書）
    ITEMS.__fb = { n: '', ic: '__none' }; const fb = url(itemIcon16('__fb')); delete ITEMS.__fb; ICON16.delete('__fb'); let old = [];
    for (const id in ITEMS) { const c = itemIcon16(id); ck(filled(c) > 8, id + ' 圖示是空的'); ck(url(c) !== fb, id + ' 用替代圖'); if (!EA_ICON[id] && !EBI[id] && !ICON_FIX[id] && !ITEMS[id].bkPf && !(typeof XAM_ICON !== 'undefined' && XAM_ICON[id])) old.push(id); }
    ck(!old.filter(i => i !== 'sack' && i !== 'ledger_page').length, '還在用舊圖示：' + old.join());
    return { fail, shelves, shops, items: Object.keys(ITEMS).length, old, tot };
  }).catch(e => ({ fail: ['evaluate ' + e.message] }));
  // 真的走進店裡畫一輪，量一次；櫃裡有東西看得見
  const d = await p.evaluate(async () => {
    const fail = []; S.map === 'wild' || gotoMap('wild', 54, 44); mapArrays(S.map || 'wild'); CUR_MAP = S.map || 'wild'; headClose(); closePanel(); S.t = 11 * 60; const B = BLD[BIDX.hy_market]; let at = null;
    for (let y = B.y + 1; y < B.y + B.h - 1 && !at; y++) for (let x = B.x + 1; x < B.x + B.w - 1; x++) if (passable(x, y) && !entAt(x, y)) { at = [x, y]; break; }
    P.x = at[0]; P.y = at[1]; draw(performance.now()); draw(performance.now()); const t0 = performance.now(); for (let i = 0; i < 30; i++) draw(performance.now()); const ms = (performance.now() - t0) / 30;
    if (![...YK_C.values()].some(e => e[1])) fail.push('進了店沒排到貨架');
    if (!Object.keys(YK_SIMG).length) fail.push('門口沒畫到幌子');
    P.gold = 20000; P.x = 54; P.y = 44; homeBuy('hy'); const s = HOME_BY.hy, R = S.home.s.hy; R.f = [['box_wood', 1, 1, 0], ['cabinet', 2, 1, 0], ['med_cab', 4, 1, 0]]; homeSync(); P.x = s.x + 4; P.y = s.y + 3; headClose(); closePanel(); draw(performance.now());
    for (const [x, ids] of [[1, ['bread']], [2, ['wine']], [4, ['herb_zx']]]) {
      const k = K(s.x + x, s.y + 1), sx = (s.x + x) * 16 - camx, sy = (s.y + 1) * 16 - camy, shot = () => { const [c, g] = mkc(16, 32); vg.save(); drawObj(OB[k], s.x + x, s.y + 1, k, 0); vg.restore(); g.drawImage(vg.canvas, sx, sy - 16, 16, 32, 0, 0, 16, 32); return c.toDataURL(); };
      homeContOf(k).items = []; const a = shot(); homeContOf(k).items = ids.map(id => ({ id, n: 1 })); if (a === shot()) fail.push('家裡的箱櫃裝了東西看不出來 ' + x);
    }
    return { fail, ms: +ms.toFixed(2) };
  }).catch(e => ({ fail: ['evaluate2 ' + e.message] }));
  console.log(JSON.stringify({ shops: r.shops, shelves: r.shelves, items: r.items, old: r.old, ms: d.ms, tot: r.tot }));
  const fail = r.fail.concat(d.fail, errs); console.log(fail.length ? 'FAIL ' + JSON.stringify(fail.slice(0, 40), null, 1) : 'goods2 ok'); await b.close(); process.exit(fail.length ? 1 : 0);
})();
