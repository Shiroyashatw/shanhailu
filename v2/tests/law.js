// V2-H：善惡、通緝、目擊、差役的檔次反應、盤查／緝拿／牢房、清晨消退、店家加價。用法：node v2/tests/law.js [截圖資料夾]
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const shots = process.argv[2];
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; });   // 跑條立刻完成（act.js）
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  await p.waitForTimeout(500);
  const r = await p.evaluate(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); }, out = {}, near = (a, b) => Math.abs(a - b) < 1e-6;
    const who = (id) => S.ents.find(x => x.def === id), at = (h) => { S.t = 1440 * 3 + h * 60; };
    const fresh = () => { newGame(); closePanel(); at(10); P.x = 90; P.y = 25; P.law = null; lawSt(); };
    const rp = reportP;
    // 1. 沒人看見：通緝不變、善惡只扣一半
    fresh(); crime('steal', { value: 20, seenBy: [] });
    ok(lawSt().w === 0 && P.wanted === 0 && near(P.karma, -1), '沒人看見還記了罪或善惡不是一半'); out.unseen = P.karma;
    // 2. 鎮民看見並喊人：當場記罪、最近的差役趕過來
    fresh(); reportP = () => 1; const veg = who('stall_veg');
    crime('steal', { value: 20, seenBy: [veg] });
    ok(lawSt().w === 6 && P.wanted === 1 && near(P.karma, -2), '鎮民喊了沒記偷竊 6'); out.folk = [lawSt().w, P.wanted, P.karma];
    ok(S.ents.some(e => DEF[e.def].guard && e._call), '喊了沒差役過來');
    // 鎮民裝沒看見：不記罪
    fresh(); reportP = () => 0; crime('steal', { value: 20, seenBy: [who('kiln_w1')] });
    ok(lawSt().w === 0 && near(P.karma, -2), '沒人喊卻記了罪');
    // 苦主一定喊
    fresh(); crime('assault', { victim: who('kiln_w1'), seenBy: [] }); ok(lawSt().w === 15, '苦主沒喊'); reportP = rp;
    // 鎮外沒有管轄：善惡照算、不記通緝
    fresh(); P.x = 40; P.y = 70; reportP = () => 1; crime('steal', { value: 20, seenBy: [veg] }); reportP = rp;
    ok(lawSt().w === 0 && near(P.karma, -2), '鎮外記了通緝');
    // 3. 差役看見：先不記，上前盤查；接受搜查才記
    fresh(); const g = who('guard_g3'); g.st = 'n'; P.x = g.x; P.y = g.y + 2; addItem('bread', 1, 1);
    crime('steal', { value: 20, seenBy: [g] });
    ok(lawSt().w === 0 && lawSt().pend, '差役看見沒有當場盤查');
    for (let i = 0; i < 3 && !S.arrest; i++) guardTurn(g);
    ok(S.arrest === g.id && lawSt().mode === 'check' && PANEL, '差役沒攔下盤查'); out.checkText = PANEL && panelEl.querySelector('.say').textContent;
    closePanel(); lawChoose('accept', g);
    ok(lawSt().w === 6 && countItem('bread') === 4 && !P.inv.some(i => i.st), '接受搜查沒記罪或沒沒收'); out.accepted = lawSt().w;
    // 看見的偷竊一定有人報官（V2-AB）：spotted 擲中的人已含報官率，不再擲第二次「裝作沒看見」
    let seenN = 0, quiet = 0;
    for (let i = 0; i < 150; i++) { fresh(); P.x = veg.x; P.y = veg.y + 2; const ws = spotted(); if (!ws.length) continue; seenN++; crime('steal', { value: 20, seenBy: ws }); if (!(lawSt().w > 0 || lawSt().pend)) quiet++; }
    out.seen = [seenN, quiet]; ok(seenN > 0 && !quiet, '被看見的偷竊沒人報官 ' + out.seen);
    // 站崗的差役被喊進鎮裡拿人不是「城門盤查」；在南門口攔下才是（V2-AB）
    const title = (gx, gy) => { fresh(); const e = who('guard_g1'); e.x = gx; e.y = gy; e.st = 'n'; P.x = gx; P.y = gy + 1; unstick(); addItem('bread', 1, 1); lawSt().w = 6; P.wanted = 1; S.arrest = null; guardTurn(e); const t = PANEL && panelEl.querySelector('h2').textContent; closePanel(); S.arrest = null; return t; };
    out.titles = [title(90, 24), title(DEF.guard_g1.pos[0], DEF.guard_g1.pos[1])];
    ok(!out.titles[0].includes('城門') && out.titles[1].includes('城門'), '被抓的面板標題不對 ' + out.titles);
    // 差役沒攔到：一小時後照記
    fresh(); crime('steal', { value: 20, seenBy: [who('guard_g1')] }); S.t += 60; lawTick(); ok(lawSt().w === 6 && !lawSt().pend, '差役看見沒攔到，一小時後沒記');
    // 4. 四檔各自的差役反應（差役相鄰、看得見）
    const react = (w, felony, stolen) => {
      fresh(); const e = who('guard_g3'); e.st = 'n'; P.x = e.x; P.y = e.y + 1; if (stolen) addItem('bread', 1, 1);
      const s = lawSt(); s.w = w; s.felony = felony; P.wanted = tierRaw(w, felony); const hp = P.hp; S.arrest = null;
      guardTurn(e); const m = S.arrest ? s.mode : P.hp < hp || e.st === 'h' ? 'attack' : null; closePanel(); S.arrest = null; return m;
    };
    out.react = { t1: react(5, false, false), t1s: react(5, false, true), t2: react(30, false, false), t3: react(60, false, false), t4: react(90, true, false) };
    ok(out.react.t1 === null && out.react.t1s === 'check' && out.react.t2 === 'fine' && out.react.t3 === 'arrest' && out.react.t4 === 'attack', '四檔的差役反應不對');
    // 5. 數字：賞金＝W²/10、補罰金兩成、賄賂 1.5 倍、鎮衙罰金五成、坐牢 ceil(W/10) 天、買通獄卒、贖罪
    fresh(); lawSt().w = 30; P.wanted = 2;
    out.nums = { bounty: BOUNTY(30), fine: fineOf(), payoff: payoffCost(), talk: talkP(8, false), flee: fleeP() };
    ok(out.nums.bounty === 90 && out.nums.fine === 18 && out.nums.payoff === 45, '賞金或罰金不對');
    lawSt().mode = 'fine'; ok(meetOpts('fine').find(o => o[0] === 'bribe')[2].startsWith('27 兩'), '補罰金的賄賂不是 1.5 倍');
    // 盤查的賄賂＝1.5 × 這幾條罪到鎮衙消案多收的罰金（V2-AB；舊版 1.5 × 通緝值，第一次偷竊要 9 兩、消案才 2 兩）
    addItem('bread', 1, 1); lawSt().w = 5; P.wanted = 1; ok(meetOpts('check').find(o => o[0] === 'bribe')[2].startsWith('11 兩'), '持贓的賄賂不是 11 兩');
    fresh(); lawSt().pend = { t: S.t, c: [{ id: 'steal', dw: 6 }] }; out.bribe1 = meetOpts('check').find(o => o[0] === 'bribe')[2];
    ok(out.bribe1.startsWith('3 兩'), '第一次偷竊被差役看見的賄賂不是 3 兩（消案罰金 2 兩）：' + out.bribe1);
    ok(near(talkP(8, false), 0.268) && near(fleeP(), 0.35), '說服或逃走成功率不對');
    fresh(); P.gold = 200; lawSt().w = 30; P.wanted = 2; payoff(); ok(P.gold === 155 && lawSt().w === 0 && P.wanted === 0, '鎮衙繳罰金沒清案');
    fresh(); lawSt().w = 40; lawSt().felony = true; P.gold = 0; payoff(); ok(lawSt().w === 40, '重罪收了罰金');
    // 6. 坐牢：非重罪 ceil(W/10) 天，沒收贓物；不跳面板，左上的小框（V2-BA）；刑滿這一案了結、通緝歸零
    fresh(); addItem('bread', 1, 1); lawSt().w = 23; lawSt().charges = ['steal']; P.wanted = 2; lawArrest({});
    const C = lawSt().case; ok(C && C.days === 3 && C.stage === 'jail' && P.x === JAIL_POS[0] && P.y === JAIL_POS[1] && !P.inv.some(i => i.st), '坐牢天數或沒收不對');
    out.jailBox = document.getElementById('jailbox').innerText.replace(/\s+/g, ' '); ok(!PANEL && /坐牢 3 天/.test(out.jailBox), '被抓跳了面板或左上沒有框'); const t0 = S.t; let n = 0;
    while (lawSt().case && n++ < 20) lawJail('next');
    out.jailDays = (S.t - t0) / 1440; ok(!lawSt().case && lawSt().w === 0 && P.wanted === 0 && !lawSt().charges.length && P.hp > 0, '刑滿沒放人或通緝沒歸零');
    // 重罪：待決，買通獄卒與贖罪的價錢
    fresh(); lawSt().w = 40; lawSt().felony = true; lawSt().charges = ['kill_innocent']; lawArrest({});
    const F = lawSt().case; out.felony = { verdict: F.verdict, J: F.J, stage: F.stage, bribe: guardBribeCost(F), parole: paroleCost(F) };
    ok(F.stage === 'pend' && ['death', 'front'].includes(F.verdict) && F.end > S.t && guardBribeCost(F) === 100 && paroleCost(F) === 350, '重罪待決或價錢不對');   // V2-KB：重罪照 J 判斬或押前線（不再一律坐牢 10 天）
    closePanel();
    // 7. 清晨消退：鎮內一天 −1、鎮外 −2，≤19 清重罪標記；升檔要隔 720 分鐘
    fresh(); lawSt().w = 30; P.wanted = 2; lawSt().wday = -1; lawDaily(); ok(lawSt().w === 29, '鎮內沒消退 1');
    P.x = 40; P.y = 70; lawSt().wday = -1; lawDaily(); ok(lawSt().w === 27, '鎮外沒消退 2');
    fresh(); addW('kill_innocent'); addW('kill_innocent'); ok(P.wanted === 1 && lawSt().w === 80, '第一檔沒立即或一次跳了好幾檔');
    S.t += 719; stepTier(); ok(P.wanted === 1, '不到 720 分鐘就升檔'); S.t += 1; stepTier(); ok(P.wanted === 2, '720 分鐘沒升檔');
    out.tiers = [];
    for (let i = 0; i < 3; i++) { S.t += 720; stepTier(); out.tiers.push(P.wanted); } ok(P.wanted === 4, '重罪 80 沒升到死罪');
    // 8. 店家：惡名藥鋪加 15%、通緝再加一成；兇名藥鋪不接、通緝客棧不收、重犯誰都不接
    fresh(); const ap = who('np_baizhu'), inn = who('np_liu'), mk = who('np_qian'); P.gold = 999;
    const base = buyPrice(ap, 'pot_hp'); P.karma = -50; const bad = buyPrice(ap, 'pot_hp'); P.wanted = 2; const bw = buyPrice(ap, 'pot_hp');
    out.price = [base, bad, bw]; ok(bad > base && bw > bad, '惡名或通緝沒加價');
    ok(lawRefuse(inn) && !lawRefuse(ap), '通緝時客棧收了人'); P.wanted = 0; P.karma = -150;
    ok(lawRefuse(ap) && lawRefuse(inn) && !lawRefuse(mk), '兇名的拒絕不對'); P.karma = 0; P.wanted = 3; ok(lawRefuse(mk), '重犯還能買');
    // 9. 左上狀態卡：善惡段名、通緝檔次
    fresh(); P.karma = -40; lawSt().w = 25; P.wanted = 2; refreshHUD();
    out.hud = [document.getElementById('s-karma').textContent, document.getElementById('tags').textContent];
    ok(out.hud[0] === '惡名' && out.hud[1].includes('通緝'), '狀態卡沒顯示善惡段或通緝檔');
    // 10. V2-LB 重善（舊版 act good_heavy）：12 × 善惡段係數、一季兩件且相隔 15 日；守住獸潮算重善、記進 30 日善行
    fresh(); P.karma = 0; const h1 = lawDeed('hold_tide', true); ok(near(h1, 12) && near(P.karma, 12) && lawSt().good30.some(g => g.cls === 'heavy'), '守住獸潮不是重善 ' + h1);
    S.t += 1440 * 5; ok(lawDeed('hold_tide', true) === 0 && near(P.karma, 12), '同季五日後又算了一件重善');
    S.t += 1440 * 10; const h3 = lawDeed('renlu_rescue', true); ok(near(h3, 12) && near(P.karma, 24), '隔 15 日的第二件重善不對 ' + h3);
    S.t += 1440 * 30; ok(near(lawDeed('hold_tide', true), 12) && lawSt().heavyCount === 1, '換季沒重算重善的額度');
    out.heavy = [h1, h3];
    return { out, fail };
  });
  console.log(JSON.stringify(r));
  if (shots) {
    require('fs').mkdirSync(shots, { recursive: true });
    const snap = async (name, fn) => { await p.evaluate(fn); await p.waitForTimeout(350); await p.screenshot({ path: path.join(shots, name + '.png') }); };
    // 被鎮民看見：地上冒驚嘆號、訊息列
    await snap('1-witness', () => {
      newGame(); closePanel(); S.t = 1440 * 3 + 600; P.law = null; const v = S.ents.find(x => x.def === 'stall_veg'); P.x = v.x; P.y = v.y + 2; unstick();
      reportP = () => 1; crime('steal', { value: 30, seenBy: [v] }); reportP = (e) => 0.5; refreshHUD(); UI.log();
    });
    await snap('2-check', () => {
      const g = S.ents.find(x => x.def === 'guard_g3'); g.st = 'n'; P.x = g.x; P.y = g.y + 1; addItem('herb_zx', 2, 1); addItem('bread', 1, 1);
      lawSt().pend = { t: S.t, c: [{ id: 'steal', dw: 6 }] }; S.arrest = g.id; lawSt().mode = 'check'; lawSt().gate = 0; UI.arrest(g);
    });
    await snap('3-fine', () => {
      closePanel(); const g = S.ents.find(x => x.def === 'guard_g1'); P.x = g.x; P.y = g.y - 1; lawSt().pend = null; lawSt().w = 32; P.wanted = 2; P.gold = 120;
      S.arrest = g.id; lawSt().mode = 'fine'; lawSt().gate = 1; UI.arrest(g);
    });
    await snap('4-arrest', () => {
      closePanel(); const g = S.ents.find(x => x.def === 'guard_g3'); P.x = g.x; P.y = g.y + 1; lawSt().w = 60; lawSt().charges = ['steal', 'assault', 'refuse']; P.wanted = 3;
      S.arrest = g.id; lawSt().mode = 'arrest'; lawSt().gate = 0; UI.arrest(g);
    });
    await snap('5-jail', () => { closePanel(); lawSt().felony = true; lawSt().charges.push('kill_innocent'); lawSt().w = 70; S.t = 1440 * 4 + 22 * 60; lawArrest({}); });
    await snap('6-jail-map', () => { closePanel(); });
    await snap('7-hud', () => {
      lawSt().case = null; P.x = 90; P.y = 26; unstick(); lawSt().w = 26; lawSt().felony = false; P.wanted = 2; P.karma = -45; S.t = 1440 * 5 + 600; refreshHUD();
    });
    await snap('8-yamen', () => { const e = S.ents.find(x => x.def === 'hy_clerk'); P.x = e.x; P.y = e.y + 1; lawPanel(e); });
    await snap('9-hud-sus', () => { closePanel(); lawSt().w = 8; P.wanted = 1; P.karma = 5; refreshHUD(); });
    await p.setViewportSize({ width: 390, height: 760 });
    await snap('10-mobile-check', () => { const g = S.ents.find(x => x.def === 'guard_g3'); P.x = g.x; P.y = g.y + 1; addItem('bread', 1, 1); S.arrest = g.id; lawSt().mode = 'check'; UI.arrest(g); });
  }
  console.log('ERRS', JSON.stringify(errs.slice(0, 8)));
  await b.close();
  if (r.fail.length || errs.length) { console.log('FAIL', r.fail); process.exit(1); }
  console.log('law ok');
})();
