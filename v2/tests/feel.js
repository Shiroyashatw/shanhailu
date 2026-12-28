// V2-HC 回饋與警示：四值兩級跨門檻（白話日誌帶解法、回到安全再跨才再寫、危險級暈影與閃）、侵蝕／通緝／負重跨檔、
// 橫幅（委託達成寫回哪交、交付、入會、熟練度整十、稀有；最多三條）、危險行動先問（出鎮、露宿；可關；測試環境預設不問）、死因說明
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
const SHOT = '/tmp/v2hc';
(async () => {
  require('fs').mkdirSync(SHOT, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
  await p.addInitScript(() => { window.ACT_FAST = true; localStorage.clear(); });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForTimeout(500);
  const fail = [], ok = (c, m) => { if (!c) fail.push(m); }, ev = (f, a) => p.evaluate(f, a);
  const flush = () => p.waitForTimeout(80);   // 警示的日誌等下一格畫面才寫
  const logs = () => ev(() => S.log.map(m => m.t));
  await ev(() => { closePanel(); S.ents = S.ents.filter(e => e.k !== 'mon'); S.t = 10 * 1440 + 10 * 60; });

  // 1. 飽食兩級：留意寫一行帶背包裡的吃的；危險級暈影、牌子閃；回到安全再跨才再寫
  await ev(() => { P.sat = 25; refreshHUD(); }); await flush();
  let L = await logs();
  ok(L.some(t => /有點餓了.*背包裡有乾餅/.test(t)), '餓了沒寫或沒說背包裡有什麼 ' + L.slice(-3));
  let r = await ev(() => ({ w: S.feel.w.food, fw: app.classList.contains('fw-food') }));
  ok(r.w === 1 && r.fw, '留意級沒記上 ' + JSON.stringify(r));
  await ev(() => { P.sat = 25; refreshHUD(); }); await flush();
  ok((await logs()).filter(t => /有點餓了/.test(t)).length === 1, '同一級寫了兩次');
  await ev(() => { P.sat = 10; P.inv = P.inv.filter(it => it.id !== 'bread'); refreshHUD(); }); await flush();
  L = await logs(); r = await ev(() => ({ d: app.classList.contains('fd-food'), v: app.classList.contains('feel-danger'), op: getComputedStyle($('feelvig')).opacity }));
  ok(L.some(t => /餓得發慌.*沒有吃的：老窯客棧/.test(t)) && r.d && r.v, '危險級不對 ' + JSON.stringify(r) + L.slice(-2));
  await p.waitForTimeout(700);
  await p.screenshot({ path: `${SHOT}/danger.png` });
  // V2-YC：吃一口又掉回門檻下，同一句六個時辰內不重說（不洗版）；過了六個時辰再跨才再寫
  await ev(() => { P.sat = 80; refreshHUD(); P.sat = 25; refreshHUD(); }); await flush();
  ok((await logs()).filter(t => /有點餓了/.test(t)).length === 1, '剛說過又在門檻上下來回，洗版了');
  await ev(() => { S.t += FEEL_QUIET; P.sat = 80; refreshHUD(); P.sat = 25; refreshHUD(); }); await flush();
  ok((await logs()).filter(t => /有點餓了/.test(t)).length === 2, '回到安全、過了六個時辰再跨沒再寫');
  ok(await ev(() => !app.classList.contains('feel-danger')), '回到安全暈影沒退');

  // 2. 生命、寒意、疲累
  await ev(() => { P.sat = 80; P.hp = maxHp() * 0.1; P.cold = 95; P.fat = 100; refreshHUD(); }); await flush();
  L = await logs();
  ok(L.some(t => /命懸一線.*是累的/.test(t)) && L.some(t => /凍得手腳發僵/.test(t)) && L.some(t => /累到極限/.test(t)), '生命、寒意、疲累沒寫 ' + L.slice(-4));
  await ev(() => { P.hp = maxHp(); P.cold = 0; P.fat = 10; refreshHUD(); });

  // 3. 侵蝕、通緝、負重跨檔
  await ev(() => { P.corrupt = 12; P.wanted = 1; refreshHUD(); }); await flush();
  L = await logs();
  ok(L.some(t => /侵蝕到了 10/.test(t)) && L.some(t => /你被盯上了/.test(t)), '侵蝕或通緝跨檔沒寫 ' + L.slice(-3));
  await ev(() => { P.corrupt = 0; P.wanted = 0; addItem('ore_fe', 60); refreshHUD(); takeItems('ore_fe', 60); refreshHUD(); }); await flush();
  ok((await logs()).some(t => /身上太重了/.test(t)), '負重跨檔沒寫');

  // 4. 橫幅：委託達成（回哪交）、交付、入會、熟練度整十、稀有；最多三條
  r = await ev(() => {
    $('facban').innerHTML = ''; refreshHUD();
    const q = { id: 'tq', town: 'huiyao', title: '收止血草 ×2', kind: 'collect', item: 'herb_zx', need: 2, reward: 20, status: 'active', prog: 0, taken: day() };
    S.quests.push(q); addItem('herb_zx', 2); refreshHUD();
    const a = $('facban').textContent; S.t = 10 * 1440 + 10 * 60; questClaim(q); const c = $('facban').textContent;
    return { a, c };
  });
  ok(/委託達成：回任何一塊委託榜交付/.test(r.a) && /交付委託「收止血草」，得銀 20 兩/.test(r.c), '委託橫幅不對 ' + JSON.stringify(r));
  r = await ev(() => { const seen = [], f0 = facBanner; facBanner = (t, k) => { seen.push(t); return f0(t, k); }; gd('xuanhu').rank = 0; P.prof.cai.lv = 10; addItem('herb_zx', 1, 0, 'rare'); refreshHUD(); facBanner = f0; return { t: seen, n: $('facban').children.length }; });
  ok(r.n === 3 && r.t.some(t => /入會：懸壺社・採藥人/.test(t)) && r.t.some(t => /採藥熟練度到了 10/.test(t)) && r.t.some(t => /得到稀有/.test(t)), '入會、熟練、稀有橫幅不對 ' + JSON.stringify(r));
  await p.waitForTimeout(500);
  await p.screenshot({ path: `${SHOT}/banners.png`, clip: { x: 340, y: 0, width: 600, height: 170 } });
  // 4.5 秒後收掉
  await p.waitForTimeout(5200);
  ok(await ev(() => $('facban').children.length === 0), '橫幅沒在 4.5 秒後收掉');
  // facBanner 的簽名照舊（城況小字）
  ok(await ev(() => facBanner('灰窯鎮・市面平常', 'town').className === 'fb town'), 'facBanner(text, kind) 壞了');

  // 5. 危險行動先問：測試環境預設不問；GUIDE_FORCE 時出鎮會斷糧就問，「照走」才走
  const gate = await ev(() => { const T = MAPS.wild.town; return { x: T.gates[0][0], y: T.gates[0][1] }; });
  const out = await ev((g) => { P.x = g.x; P.y = g.y; P.sat = 5; P.inv = P.inv.filter(it => ITEMS[it.id].t !== 'food'); S.feel.askT = -1e9; tryMove(0, 1); return [P.x, P.y, !!HEAD]; }, gate);
  ok(out[1] === gate.y + 1 && !out[2], '測試環境出鎮也問了 ' + out);
  r = await ev((g) => { window.GUIDE_FORCE = true; P.x = g.x; P.y = g.y; S.feel.askT = -1e9; tryMove(0, 1); return { y: P.y, head: HEAD && HEAD.title, text: HEAD && HEAD.text, opts: HEAD && HEAD.opts.map(o => o.label) }; }, gate);
  ok(r.y === gate.y && r.head === '先停一下' && /斷糧/.test(r.text) && r.opts.includes('照走'), '出鎮沒先問 ' + JSON.stringify(r));
  await p.waitForTimeout(150);
  await p.screenshot({ path: `${SHOT}/ask.png` });
  r = await ev(() => { HEAD.opts.find(o => o.label === '照走').fn(); return P.y; });
  ok(r === gate.y + 1, '照走沒走出去');
  // 露宿：冬夜沒火會凍僵
  r = await ev(() => { closePanel(); headClose(); P.sat = 80; P.x = 30; P.y = 60; S.t = 3 * 120 * 1440 / 4 * 0 + 100 * 1440 + 20 * 60; P.cold = 50; for (const s of EQ_SLOTS) if (P.eq[s] === 'c_robe') P.eq[s] = null; S.feel.askT = -1e9; const t0 = S.t; campSleep(); return { t: S.t - t0, head: HEAD && HEAD.title, text: HEAD && HEAD.text }; });
  ok(r.t === 0 && r.head === '先停一下' && /凍僵/.test(r.text), '冬夜沒火露宿沒先問 ' + JSON.stringify(r));
  // 以後別問
  r = await ev(() => { HEAD.opts.find(o => o.label === '以後別問').fn(); return guideKey().noAsk; });
  ok(r === 1, '以後別問沒記住');
  await ev(() => { headClose(); guideKey().noAsk = 0; guideKeySave(); window.GUIDE_FORCE = false; });

  // 7H：餓到掉血時，生命警示說「是餓的・去吃」，不叫你喝金創藥
  r = await ev(() => { P.sat = 0; P.fat = 10; P.cold = 0; return feelText('hp', 1); });
  ok(/是餓的/.test(r) && !/金創藥/.test(r), '餓到掉血卻叫你喝藥 ' + r);
  r = await ev(() => { P.sat = 80; P.hp = maxHp(); P.fat = 10; return feelText('hp', 1); });
  ok(!/是餓的/.test(r), '不餓也說是餓的 ' + r);
  // 7H（製作人定案）：斷糧掉血放慢成每小時 STARVE_H；掉血時直接說「按 I 吃」；斷糧後一段一段變差都有一句；溫和的白天寒意不累積
  // safe：剛好有怪走近的話 passTime 第一步就停下（只過 2 分鐘），量不到一小時
  r = await ev(() => { P.inv.push({ id: 'bread', n: 1 }); S.ents = S.ents.filter(e => e.k !== 'mon'); P.bleed = 0; P.sat = 0; P.fat = 10; P.cold = 0; P.hp = maxHp(); const h0 = P.hp; passTime(60, { safe: 1 }); const d = h0 - P.hp;
    P.hp = maxHp() * 0.7; feelCheck(); P.hp = maxHp() * 0.45; feelCheck(); return { d, eat: feelText('hp', 1), food: feelText('food', 2) }; }); await flush();
  ok(r.d > 0.9 && r.d < 1.1, '斷糧一小時掉血不是 1：' + r.d); ok(/按 I 吃/.test(r.eat) && /按 I 吃/.test(r.food), '掉血時沒說按 I 吃 ' + r.eat);
  L = await logs(); ok(L.some(t => /斷糧好一陣子.*七成.*按 I 吃/.test(t)) && L.some(t => /眼前發黑/.test(t)), '斷糧變差的兩段沒說 ' + L.slice(-3));
  r = await ev(() => { const t0 = S.t, x0 = P.x, y0 = P.y; P.x = 29; P.y = 27; P.sat = 80; P.hp = maxHp(); const o = {};
    const at = (se, h, wx) => { S.t = (se * 30 + 10) * 1440 + h * 60; SHL_TIME._force({ wx }); return coldRate(); };
    o.springDay = at(0, 7, 'clear'); o.autumnDusk = at(2, 18, 'clear'); o.springNight = at(0, 23, 'clear'); o.rain = at(0, 12, 'rain'); o.winter = at(3, 12, 'clear');
    SHL_TIME._force({}); S.t = t0; P.x = x0; P.y = y0; return o; });
  ok(r.springDay < 0 && r.autumnDusk < 0, '溫和的白天寒意還在累積 ' + JSON.stringify(r)); ok(r.springNight > 0 && r.winter > -2 && r.rain > r.springDay, '夜裡、雨天、冬天不該變暖 ' + JSON.stringify(r));

  // 6. 倒下：死前最後兩條警示、最後一次吃東西
  r = await ev(() => {
    P.sat = 0; refreshHUD();   /* 前一段把時間撥到第 101 日：先讓飽食從 0 漲回 60，「最後一次吃東西」才記在第 21 日（不然偶爾停在第 101 日、算成 0 小時前） */
    S.t = 20 * 1440 + 12 * 60; P.sat = 60; refreshHUD(); S.t += 300; P.sat = 0; P.hp = maxHp() * 0.1; refreshHUD();
    playerDie('飢餓'); return panelEl.querySelector('[data-testid="feel-why"]') && panelEl.querySelector('[data-testid="feel-why"]').textContent;
  });
  ok(r && /第 21 日/.test(r) && /最後一次吃東西是 5 小時前/.test(r), '死因說明不對 ' + r);
  await p.screenshot({ path: `${SHOT}/death.png` });

  // 7. 存讀檔
  r = await ev(() => { closePanel(); revive(); save(); const sv = JSON.stringify(S.feel); loadState(localStorage.getItem(SAVE_KEY)); return JSON.stringify(S.feel) === sv; });
  ok(r, '存讀檔後 S.feel 不一樣');

  console.log('ERRS', JSON.stringify(errs.slice(0, 8)));
  const all = fail.concat(errs);
  console.log(all.length ? 'FAIL ' + JSON.stringify(all, null, 1) : 'feel ok');
  await b.close(); process.exit(all.length ? 1 : 0);
})();
