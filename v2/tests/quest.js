// V2-N 委託榜（第 43 批 3A 起面板在 qboard.js：列是 .qbr、打烊的按鈕變暗）：開局榜上的張數與內容、接討伐後殺狼記數、交付賞金倍率、收集扣物品、逾期、每天補到 3 張、存讀檔、榜上的標記與狀態卡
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
    const D = SHL_DATA, G = D.QUEST_GEN, noon = () => { S.t = (day() - 1) * 1440 + 720; };
    const open = () => S.quests.filter(q => q.status === 'open' && !q.fixed && q.town !== 'qb');   // qb：連環與照表貼的（第 48 批 8Q），tests/quest3.js 查
    const legal = (q) => q.fixed || (q.kind === 'collect' ? Q_ITEMS.has(q.item) && G.collect.pool.some(([i, n]) => i === q.item && n === q.need) && q.reward === Math.round(D.PRICES.huiyao[q.item] * q.need * 1.8) + 6 && q.due === day() + G.collect.days
      : q.kind === 'deliver' ? q.to === 'duyin' && q.reward === G.deliver.reward && q.deposit === G.deliver.deposit && q.due === day() + G.deliver.days   // V2-DA：送貨到渡陰關
      : q.kind === 'kill' && Q_FOES.has(q.enemy) && G.kill.pool.some(([e, n, w]) => e === q.enemy && n === q.need && w === q.reward) && q.due === day() + G.kill.days);

    // 1. 開局：灰髯狼懸賞在榜上等著接（不自動接）＋每日 3 張，全在第二版做得到的範圍
    const wolf = S.quests.find(q => q.id === 'b_wolf');
    ok(wolf && wolf.status === 'open' && wolf.fixed && !wolf.due, '灰髯狼懸賞應該在榜上、沒接、長期');
    const gy = S.quests.find(q => q.id === 'b_guyao');
    ok(gy && gy.kind === 'clear' && gy.enemy === 'corpse_king' && gy.reward === 60 && gy.fixed, '古窯清理懸賞應該在榜上（殺窯屍王）');
    ok(open().length === 3, '開局每日委託 ' + open().length + ' 張');
    ok(S.quests.every(legal), '開局有不合規則的委託 ' + JSON.stringify(S.quests));
    // 抽很多次：收集、討伐、送貨（一個鎮同時一張），物品敵人都拿得到、打得到
    const kinds = { collect: 0, kill: 0, deliver: 0 }, seen = new Set();
    for (let i = 0; i < 300; i++) { S.quests = S.quests.filter(q => q.fixed); genQuests(); for (const q of open()) { kinds[q.kind]++; if (q.kind !== 'deliver') seen.add(q.item || q.enemy); ok(legal(q), '生成了不合規則的委託 ' + JSON.stringify(q)); } }
    out.kinds = kinds; out.seen = [...seen].sort();
    ok(!['bug'].some(x => seen.has(x)), '生成了第二版拿不到或打不到的 ' + out.seen);
    ok(['bog_iron', 'leech', 'bogcorpse'].every(x => seen.has(x)), '腐骨沼的沼鐵、沼蛭、沼屍沒進委託 ' + out.seen);   // V2-BA 腐骨沼開了
    ok(kinds.collect > kinds.kill * 0.9 && kinds.deliver > 50 && kinds.deliver <= 300, '收集應該比討伐多（45：35）、送貨每次最多一張' + JSON.stringify(kinds));

    // 2. 撞榜開面板；榜上的標記看過就收起來
    noon(); S.quests.forEach(q => delete q.seen); questMark();
    const bk = OB.indexOf(O.BOARD); out.markBefore = OVAR[bk];
    interactObj(81, 19);
    out.markAfter = OVAR[bk];
    ok(out.markBefore === 1 && out.markAfter === 0, '新委託的標記不對 ' + out.markBefore + '→' + out.markAfter);
    ok([...panelEl.querySelectorAll('.qbr')].filter(r => !/^(yx_|bt:)/.test(r.dataset.arg) && !S.quests.some(q => q.town === 'qb' && String(q.id) === r.dataset.arg)).length === 5 && panelEl.textContent.includes('灰髯狼 ×3') && panelEl.textContent.includes('古窯清理'), '榜的面板應列出 5 張（兩張懸賞＋三張每日）');

    // 3. 接灰髯狼（從面板點），接之前殺的不算，接之後殺的算；打完回榜交付，議價 25 ×1.1
    const w0 = spawnFoe('wolf', P.x + 30, P.y); killEnt(w0, P);
    ok(wolf.prog === 0, '沒接之前殺的狼不該算');
    panelEl.querySelector('[data-arg="b_wolf"]').click(); panelEl.querySelector('[data-act="take"]').click();
    ok(wolf.status === 'active' && wolf.taken === day(), '接不下灰髯狼');
    closePanel(); refreshHUD();
    out.hud = $('qhud').textContent; ok(out.hud.includes('灰髯狼 ×3') && out.hud.includes('0/3'), '狀態卡沒列出進行中的委託 ' + out.hud);
    for (let i = 0; i < 2; i++) killEnt(spawnFoe('wolf', P.x + 30, P.y + i), P);
    killEnt(spawnFoe('boar', P.x + 30, P.y + 5), P);
    ok(wolf.prog === 2 && wolf.status === 'active', '殺兩隻狼應該 2/3，現在 ' + wolf.prog);
    refreshHUD(); ok($('qhud').textContent.includes('2/3'), '狀態卡進度沒更新');
    killEnt(spawnFoe('wolf', P.x + 30, P.y + 3), P);
    ok(wolf.status === 'done', '殺滿三隻沒變成已達成');
    P.prof.yi.lv = 25; const g0 = P.gold;
    questClaim(wolf);
    out.wolfPay = P.gold - g0; ok(out.wolfPay === 44, '灰髯狼賞金 40 ×議價 1.1 應 44，得 ' + out.wolfPay);
    ok(wolf.status === 'claimed' && !boardQuests().includes(wolf), '交付後還在榜上');
    P.prof.yi.lv = 0; delete P.sk.yi_25;   // 本事學會了不會因為等級改回去就忘（skill.js），要一起拿掉

    // 4. 收集：地方好感熟面 ×1.02（接下時定價），交付扣物品，乾淨的先扣、贓物也收
    S.favor.v = 30; out.tier = favorTier();
    const cq = { id: 'qt1', kind: 'collect', fixed: false, prog: 0, status: 'open', item: 'herb_zx', need: 4, title: '收購止血草 ×4', reward: 28, due: day() + 3 };
    S.quests.push(cq); questTake(cq);
    S.favor.v = -60;   // 接下之後好感掉了，倍率不變
    ok(!questReady(cq), '沒有藥草就能交');
    P.inv = P.inv.filter(i => i.id !== 'herb_zx'); addItem('herb_zx', 3); addItem('herb_zx', 2, 1);
    const g1 = P.gold, f0 = S.favor.v; questClaim(cq);
    out.collectPay = P.gold - g1; ok(out.collectPay === Math.round(28 * 1.02), '收集賞金熟面 ×1.02 應 29，得 ' + out.collectPay);
    out.left = P.inv.filter(i => i.id === 'herb_zx'); ok(out.left.length === 1 && out.left[0].n === 1 && out.left[0].st, '應扣 3 株乾淨的＋1 株贓物，剩 1 株贓物 ' + JSON.stringify(out.left));
    ok(S.favor.v === f0 + 1, '交付後地方好感應 +1');
    S.favor.v = 0;

    // 5. 關門時不能接
    const oq = open()[0]; S.t = (day() - 1) * 1440 + 1200; questTake(oq);
    ok(oq.status === 'open' && lastLog().includes('打烊'), '鎮衙打烊時還能接委託');
    boardPanel(); out.shutBtns = panelEl.querySelectorAll('[data-act="take"]:not(.dim),[data-act="claim"]:not(.dim)').length; closePanel();   // V2-AB：打烊只能看榜；第 43 批 3A 起按鈕留著、變暗
    ok(!out.shutBtns, '打烊後委託榜的揭榜或交付鈕沒變暗');
    noon();

    // 6. 逾期：接了的撕榜並記一筆；固定懸賞接下後 30 天沒交也撕榜；每天天亮補到 3 張
    questTake(oq); oq.due = day();   // 今天是最後一天，明天天亮就逾期
    wolf.status = 'claimed';
    const fx = { id: 'b_wolf2', kind: 'kill', enemy: 'wolf', need: 3, reward: 40, fixed: true, prog: 0, status: 'active', taken: day() - 30, title: '灰髯狼 ×3' };
    S.quests.push(fx);
    S.t = day() * 1440 + 360 - 2; passTime(2, {}); noon();
    ok(!S.quests.includes(oq) && S.log.some(m => m.t === '委託「' + oq.title + '」逾期' + (oq.kind === 'deliver' ? '，押金沒收。' : '，已被撕榜。')), '逾期的委託沒撕榜');
    ok(!S.quests.includes(fx) && S.log.some(m => m.t.includes('長期委託「灰髯狼 ×3」逾期')), '固定懸賞 30 天沒交沒撕榜');
    ok(open().length === 3, '天亮後沒補到 3 張：' + open().length);
    S.favor.v = 30; S.quests = S.quests.filter(q => q.fixed); questTick(); out.known = open().length;
    S.favor.v = -60; S.quests = S.quests.filter(q => q.fixed); questTick(); out.hate = open().length;
    ok(out.known === 4 && out.hate === 1, '熟面應 4 張、仇視 1 張：' + out.known + '、' + out.hate);
    S.favor.v = 0; questTick();

    // 7. 放棄：每日委託撕掉，固定懸賞放回榜上
    const dq = open()[0]; questTake(dq); questDrop(dq); ok(!S.quests.includes(dq), '放棄的每日委託還在');

    // 8. 存讀檔：委託跟著走；舊存檔沒有欄位時補上
    const kq = open()[0]; questTake(kq); kq.prog = 1;
    const sv = serialize(); loadState(sv);
    ok(S.quests.find(q => q.id === kq.id).status === 'active' && S.quests.find(q => q.id === kq.id).prog === 1, '存讀檔後委託狀態不見');
    const old = JSON.parse(sv); delete old.quests; loadState(old);
    ok(Array.isArray(S.quests) && S.quests.some(q => q.id === 'b_wolf' && q.status === 'open') && open().length === 3, '舊存檔沒有補上委託');
    return { fail, out };
  });
  console.log(JSON.stringify(r, null, 1));
  console.log('ERRS', JSON.stringify(errs));
  await b.close();
  if (r.fail.length || errs.length) process.exit(1);
  console.log('quest ok');
})();
