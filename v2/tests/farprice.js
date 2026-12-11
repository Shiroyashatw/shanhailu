// 跨區行商：MAPS.<id>.spec 的特產在產地的大區便宜、出了大區值錢、再隔一個大區更值錢；不是特產的不動；說明卡多一行
const { chromium } = require('playwright');
const path = require('path');
const url = 'file://' + path.resolve(__dirname, '../index.html');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = [];
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents);
  const fail = await p.evaluate(() => {
    const F = [], ok = (c, m) => { if (!c) F.push(m); };
    // 假裝腐骨沼是北山、南荒是南山，鹽是北山特產
    MAPS.fuzhao.region = 'beishan'; MAPS.fuzhao.spec = ['salt']; MAPS.nanhuang.region = 'nanshan';
    const at = (m) => { const o = S.map; S.map = m; const r = [farMult('salt'), farMult('bread')]; S.map = o; return r; };
    ok(specHome('salt') === 'beishan' && specHome('bread') === null, '產地認錯');
    ok(at('fuzhao')[0] === FAR.HOME, '產地應該便宜 ' + at('fuzhao')[0]);
    ok(at('wild')[0] === FAR.NEAR && at('zhenxi')[0] === FAR.NEAR, '西山應該是近的行情 ' + at('wild')[0]);
    ok(at('nanhuang')[0] === FAR.FAR, '隔一個大區應該最貴 ' + at('nanhuang')[0]);
    ok(['fuzhao', 'wild', 'nanhuang'].every(m => at(m)[1] === 1), '不是特產的不該動');
    // 各地勢力的聲望卡（fac_more.js）：登兩次門檻合起來排、沒門檻也畫得出來、加聲望會飄徽記
    facOpen('tiangong', { perks: [[30, 'star', '乙', '']], how: [['star', '乙']] }); facOpen('tiangong', { perks: [[10, 'star', '甲', '']], col: '#b08ad0' }); facOpen('xuanwu');
    ok(FAC_PERK.tiangong.filter(p => p[2] === '甲' || p[2] === '乙').map(p => p[0]).join() === '10,30' && FAC_PERK.tiangong.every((p, i, a) => !i || a[i - 1][0] <= p[0]) && FAC.tiangong.name === '天工盟' && FAC_IDS.includes('xuanwu'), '勢力登記不對');
    facRep('xuanwu', 3, '試'); facRep('tiangong', 12, '試');
    ok(repOf('xuanwu') === 3 && ICON16.has('fac_xuanwu') && facCardHTML('xuanwu').includes('玄武軍') && facCardHTML('tiangong').includes('天工盟'), '勢力卡畫不出來');
    S.rep.xuanwu = 0; S.rep.tiangong = 0;
    ok(farHops('beishan', 'haiwai') === 3 && farHops('haine', 'haiwai') === 1 && farHops('xishan', 'haiwai') === 2 && farHops('nanshan', 'nanshan') === 0, '大區隔幾步算錯');
    // 真的賣價跟著變：找一個什麼都收的店
    const e = S.ents.find(e => e.k === 'npc' && shopOf(e) && SHOPS[shopOf(e)].buys === 'all' && !SHOPS[shopOf(e)].fence);
    if (e) {
      const it = { id: 'salt', n: 1 }, o = S.map, pr = (m) => { S.map = m; const v = sellPrice(e, it); S.map = o; return v; };
      MAPS.fuzhao.spec = ['salt']; const far = pr('nanhuang'), home = pr('fuzhao'); MAPS.fuzhao.spec = []; const base = pr('wild');
      ok(far > base && home <= base, `賣價沒跟著變：產地 ${home}、原本 ${base}、遠處 ${far}`);
      MAPS.fuzhao.spec = ['salt'];
    } else F.push('找不到什麼都收的店');
    const tip = itemTipHTML({ id: 'salt', n: 1 });
    ok(/北山特產/.test(tip), '說明卡沒寫產地：' + tip);
    ok(!/特產/.test(itemTipHTML({ id: 'bread', n: 1 })), '不是特產的說明卡不該多一行');
    return F;
  });
  for (const m of fail.concat(errs)) console.log('FAIL ' + m);
  console.log(fail.length + errs.length ? '失敗：' + (fail.length + errs.length) : 'farprice 全過');
  await b.close(); process.exit(fail.length + errs.length ? 1 : 0);
})();
