// 第 39 批 9B 勢力差事：每家每天兩件、換天就換、聲望不夠寫還差多少、一家一次一件；十五件樣板各做完一遍（到某處做事、打倒、交東西、帶東西、帶傷兵）並交差拿到銀兩與聲望；
// 得罪的那一家扣聲望；逾期與放棄扣一點；掛在人身上的牌子（頭上「差事」）、地上的牌子；右欄委託掛徽、勢力面板「眼下的差事」；存讀檔、換圖都不丟；記號不壓路。
// 用法：node v2/tests/facq.js [截圖資料夾]
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; window.FQ_AMBUSH = 0; });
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
    const rep = () => Object.fromEntries([...new Set([...Object.keys(FQ_F), ...Object.values(FQ_T).flatMap(T => Object.keys(T.foe || {}))])].map(f => [f, fqRepOf(f)]));   // 每一家（第二波各區加的、只被得罪的也算）
    const rep30 = () => { facS().dawn = 30; facS().star = 30; hsS().rep = 30; for (const f in FQ_F) if (fqRepOf(f) < 30) fqRepAdd(f, 30 - fqRepOf(f)); };
    at(9);

    // ---- 牌子：每家兩件、同一天不變、換天就換 ----
    for (const f of ['dawn', 'star', 'hs']) ok(fqOffers(f).length === 2 && new Set(fqOffers(f).map(o => o.id)).size === 2, `${f} 今天不是兩件不同的差事`);
    const k0 = fqOffers('star').map(o => o.k).join();
    S.fq.of = {}; ok(fqOffers('star').map(o => o.k).join() === k0, '同一天重擲出不一樣的差事');
    // 清獸巢在哪塊牌子接，就清那附近的窩
    { let o = null; for (let d = 0; d < 60 && !o; d++) { S.t += 1440; o = fqOffers('dawn').find(x => x.id === 'd_den'); } S.fq.of = {};
      ok(o, '六十天都沒擲到清獸巢'); if (o) { ok(fqLocal(o.t, 'wild').m === 'wild' && fqLocal(o.t, 'guandao').m === 'wild', '灰窯／官道的牌子接清獸巢，不在灰窯原'); ok(fqLocal(o.t, 'zhenxi').m === 'xibei', '鎮西的牌子接清獸巢，不在西北郊'); } }
    const seen = new Set(), t0 = S.t; for (let d = 0; d < 30; d++) { S.t += 1440; for (const f in FQ_F) fqOffers(f).forEach(o => seen.add(o.id)); }
    S.t = t0; out.seen = seen.size; { const L = Object.keys(FQ_T).filter(id => !FQ_T[id].extra && !FQ_T[id].ok); ok(L.every(id => seen.has(id)), '三十天裡有樣板從沒上過牌 ' + L.filter(id => !seen.has(id)).join(',')); }   // extra：只在特定時候另外加上牌的（悶響時的送祝火，fix40.js）；有 ok 的是季節性的（送喜帖只在狐嫁女前）
    ok(Object.values(FQ_T).filter(T => T.f === 'dawn').length >= 5 && Object.values(FQ_T).filter(T => T.f === 'star').length >= 5 && Object.values(FQ_T).filter(T => T.f === 'hs').length >= 5, '三家不是各五件以上');

    // ---- 每件樣板：塞進今天的牌子、接、做、交 ----
    const force = (id, bid) => { const T = FQ_T[id], X = fqS(); X.of[T.f] = [{ k: id + ':' + X.d, id, t: T.gen({ f: T.f, d: X.d, r: (j) => wr('t:' + id, X.d, j), pick: (a, j) => a[0] }) }]; X.took[T.f] = []; return fqTake(T.f, id + ':' + X.d, bid); };
    const BID0 = { dawn: 'fq_dawn_np_han', star: 'fq_star_np_jia', hs: 'fq_hs_gs_ya' }, BID = new Proxy(BID0, { get: (o, f) => o[f] || (fqBoardsOf(f)[0] || {}).id });   // 第二波加的勢力：用它自己的第一塊牌子
    rep30();
    out.done = {};
    for (const id in FQ_T) {
      calm(); gotoMap('guandao', 30, 45); at(9); calm();
      const T = FQ_T[id], f = T.f, g0 = P.gold, r0 = rep();
      const w = force(id, BID[f]); const q = fqMine(f);
      ok(!w && q && q.fq === id, `${id} 接不了：${w}`); if (!q || q.fq !== id) continue;
      ok(S.quests.includes(q) && q.kind === 'fq' && q.town === 'fq', `${id} 沒進委託清單`);
      if (T.kind === 'at' || T.kind === 'lead' || (T.kind === 'carry' && q.t.at)) {
        gotoMap(q.t.at.m, 5, 5); calm(); festSync();
        const a = q.t.at; ok(a.fix && OB[K(a.x, a.y)] === O.FQ_MARK, `${id} 地上沒有記號`);
        ok(!ROAD[K(a.x, a.y)] && DIRS.some(([dx, dy]) => passable(a.x + dx, a.y + dy)), `${id} 記號壓路或走不到旁邊`);
        if (q.t.night) { at(14); ok(objHint(K(a.x, a.y)).off, `${id} 白天也能做夜裡的事`); at(21); }
        if (T.pick) { fqUse(q); ok(HEAD && HEAD.kind === 'obj', `${id} 沒有選擇`); HEAD.opts[0].fn(); headClose(); }
        else fqUse(q);
        if (T.kind === 'lead') {
          const e = fqLeadEnt(q); ok(e && e.follow, `${id} 傷兵沒跟上`);
          const B = FQ_B[q.t.to]; gotoMap(B.m, 5, 5); calm(); const a2 = fqBoardAt(B); const p2 = freeNear(a2.x, a2.y); if (e && p2) { e.x = p2[0]; e.y = p2[1]; P.x = p2[0]; P.y = p2[1]; }
          fqTick(); ok(!fqLeadEnt(q), `${id} 傷兵送到了還跟著`);
        }
      } else if (T.kind === 'kill') {
        if (q.t.m) gotoMap(q.t.m, 5, 5); calm();
        for (let i = 0; i < q.need; i++) { const p = freeNear(P.x, P.y) || [P.x, P.y]; const e = spawnFoe(q.t.foes[0], p[0], p[1]); killEnt(e, P); }
      } else if (T.kind === 'give') addItem(q.t.item, q.need);
      else if (T.kind === 'carry') {
        ok(countItem(q.t.item) === q.need, `${id} 沒拿到要帶的東西`);
        const B = FQ_B[q.t.to]; ok(B && B.m !== 'guandao', `${id} 目的地不對 ${B && B.id}`);   // 目的地可以是別家的牌子（射日宗送箭到朱雀營）
        if (q.t.dep) ok(g0 - P.gold === q.t.dep, `${id} 押金沒扣`);
      }
      if (T.tfin) T.tfin(q);   // 接舊玩法的差事（巡街、試射、護送…）：樣板自己給的測試鉤，直接把舊玩法做完
      ok(fqReady(q) || T.kind === 'carry', `${id} 做完了還不能交 ${q.prog}/${q.need}`);
      const bid = T.kind === 'carry' && q.t.to ? q.t.to : BID[f]; const B = FQ_B[bid]; gotoMap(B.m, 5, 5); calm();
      const gb = P.gold; fqClaim(q, bid);
      ok(!S.quests.includes(q), `${id} 交不了差`);
      if (S.quests.includes(q)) S.quests.splice(S.quests.indexOf(q), 1);   // 交不了的先拿掉，免得同一家下一件接不了、後面整串跟著錯
      const r1 = rep(), ex = T.foe || {};
      ok(r1[f] - r0[f] >= T.rep - 0.01, `${id} 聲望沒加 ${r0[f]}→${r1[f]}`);
      for (const k in ex) ok(r0[k] - r1[k] >= ex[k] - 0.01, `${id} 得罪的${k}沒扣`);
      ok(P.gold - gb >= q.reward, `${id} 沒拿到銀兩 ${P.gold - gb}`);
      out.done[id] = [q.reward, r1[f] - r0[f]];
      fqS().took[f] = []; delete fqS().of[f];
      rep30();
    }
    calm(); gotoMap('guandao', 30, 45); calm();

    // ---- 聲望不夠、一家一件、逾期、放棄 ----
    facS().star = 0; { const X = fqS(); X.of.star = [{ k: 'x1', id: 's_convoy', t: { item: 'fq_cargo', to: 'fq_star_zx_star', dep: 20 } }]; X.took.star = [];
      const w = fqWhy('star', X.of.star[0]); ok(/還差 5/.test(w), '聲望不夠沒寫還差多少 ' + w); fqTake('star', 'x1', 'fq_star_np_jia'); ok(!fqMine('star'), '聲望不夠也接得了'); }
    facS().dawn = 10; force('d_watch', 'fq_dawn_np_han');
    { const X = fqS(); X.of.dawn.push({ k: 'x2', id: 'd_tag', t: FQ_T.d_tag.gen({ r: () => 0, pick: (a) => a[0] }) }); ok(/已有一件/.test(fqWhy('dawn', X.of.dawn[1])), '同一家可以接第二件'); }
    const qd = fqMine('dawn'), rd = repOf('dawn'); S.t += 1440 * 3; fqDaily(); ok(!fqMine('dawn') && repOf('dawn') === rd - 1, '逾期沒撕或沒扣聲望');
    at(9); fqS().took.dawn = []; delete fqS().of.dawn; force('d_tag', 'fq_dawn_np_han'); const r2 = repOf('dawn'); fqFail(fqMine('dawn'), '放棄了'); ok(repOf('dawn') === r2 - 1, '放棄沒扣聲望');

    // ---- 人身上的牌子、地上的牌子 ----
    at(10); const jia = S.ents.find(e => e.def === 'np_jia'); interactPanel(jia);
    const row = headRows()[0].find(o => o.act === 'fq_open'); ok(row && /天星/.test(row.label), '天星關市掌櫃頭上沒有差事'); HEAD.on.fq_open(); ok(PANEL && /差事/.test(document.getElementById('panel').innerText), '差事面板沒開'); closePanel();
    gotoMap('wild', 84, 20); calm(); festSync(); ok(OB[K(86, 19)] === O.FQ_BOARD, '灰窯鎮衙旁沒有破曉差事牌'); ok(/破曉/.test(objHint(K(86, 19)).act), '差事牌沒有提示');
    ODEF[O.FQ_BOARD].use(86, 19); ok(PANEL, '撞差事牌沒開面板'); closePanel();

    // ---- 右欄掛徽、勢力面板、存讀檔、換圖 ----
    fqS().took.dawn = []; delete fqS().of.dawn; force('d_watch', 'fq_dawn_hy'); const qw = fqMine('dawn');
    renderQuestHUD(); ok(document.querySelector(`#qhud [data-tip="qh:${qw.id}"] img.fqem`), '右欄的差事沒掛徽');
    ok(/眼下的差事：.*夜哨/.test(facCardHTML('dawn')), '勢力卡沒有眼下的差事');
    ok(TIPS.qh(qw.id).rows.some(r => /破曉/.test(r[1])), '右欄說明沒寫誰給的');
    ok(gdQuestGo(qw) && gdQuestGo(qw).m === qw.t.at.m, '追蹤沒指到記號');
    const sv = serialize(); newGame(); ok(!fqMine('dawn'), '新局還有舊差事'); ok(loadState(sv), '讀不回來');
    ok(fqMine('dawn') && fqMine('dawn').title === qw.title, '讀檔後差事不見了');
    gotoMap('guandao', 30, 45); gotoMap('wild', 84, 20); ok(fqMine('dawn'), '換圖後差事不見了');
    out.errsInPage = 0;
    return { fail, out };
  });
  console.log(JSON.stringify(r.out));
  if (process.argv[2]) await p.screenshot({ path: path.join(process.argv[2], 'facq.png') });
  await b.close();
  const all = r.fail.concat(errs);
  if (all.length) { console.log('FAIL\n' + all.join('\n')); process.exit(1); }
  console.log('facq OK');
})();
