// V2-WB／V2-XC 熟練頁（第 31 批 PD 改成熟練樹：節點掛在主幹的門檻上、書／人小圖示、圓招式方被動）（SPEC-V2-SKILL 6.1–6.4）：總覽小卡（組名、會了幾門）、單項的頁（左格子右說明欄）、四種狀態、隱藏區、預設圖示與角標、技能列放上拿下與排序、鍵盤（含技能列 Del 拿下）、12 條不溢出、1024 寬、提醒、眼下、奇遇橫幅、說明頁。
// 用法：node v2/tests/panel_skill.js [截圖目錄，預設 /tmp/v2wb]
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const DIR = process.argv[2] || '/tmp/v2wb';
(async () => {
  fs.mkdirSync(DIR, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  const errs = [], fail = [], ok = (c, m) => { if (!c) fail.push(m); };
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  await p.waitForTimeout(500);
  const ev = (f, a) => p.evaluate(f, a);
  const shot = async (n) => { await p.waitForTimeout(150); await p.screenshot({ path: path.join(DIR, n + '.png') }); };

  // 假本事：烹食補到 12 條（主動、被動、隱藏；悟、書、師、奇遇；戰、野、境；一條沒畫過的 ic）
  const r1 = await ev(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); };
    newGame(); closePanel();
    const F = [
      ['wbt_a1', 'act', 0, 'teach', { use: 'fight', ic: 'sk_pot', teach: [{ who: 'np_yabo', fee: 0, why: () => '' }], run() {}, cd: 3, fat: 5 }],
      ['wbt_a2', 'act', 40, 'book', { use: 'field', ic: 'sk_fire', bk: { n: '灶下雜記', price: 60, at: ['shutan'] }, run() {} }],
      ['wbt_a3', 'act', 20, 'teach', { use: 'ctx', ic: 'sk_mouth', teach: [{ who: 'role:chushi', whoN: '老廚子', at: '灰窯客棧', fee: 20 }] }],
      ['wbt_a4', 'act', 0, 'self', { use: 'both', ic: 'sk_zzz_none', run() {} }],
      ['wbt_a5', 'act', 60, 'self', { ic: 'sk_knife', run() {} }],
      ['wbt_p1', 'pas', 5, 'self', { ic: 'sk_meat' }], ['wbt_p2', 'pas', 30, 'book', { ic: 'sk_scroll', bk: { n: '食經', price: 90, at: ['shutan'] } }],
      ['wbt_p3', 'pas', 70, 'teach', { ic: 'sk_pot', teach: [{ who: 'np_yabo', fee: 999 }] }], ['wbt_p4', 'pas', 90, 'self', {}],
      ['wbt_h1', 'pas', 0, 'luck', { hid: 1, ic: 'sk_snow', luck: { kind: 'count', n: 4, hint: '聽說有人在雪裡照樣把飯煮熟' } }],
      ['wbt_h2', 'act', 0, 'luck', { hid: 1, ic: 'sk_fire', luck: { kind: 'find', hint: '窯邊有塊燒黑的石頭' }, run() {} }]];
    for (const [id, kind, lv, way, o] of F) if (!SKT[id]) skDef(Object.assign({ id, prof: 'peng', lv, kind, way, n: '測' + id.slice(4), d: '測試用的本事，效果寫在這裡：+10%。' }, o));
    // 另一項（剝皮）放一條還沒摸到的隱藏，看「還有 N 門」
    if (!SKT.wbt_bo_h) skDef({ id: 'wbt_bo_h', prof: 'bo', lv: 0, hid: 1, way: 'luck', n: '藏', d: 'x', luck: { kind: 'count', n: 10, hint: '剝了很多皮的人才知道' } });
    const out = { n: skOf('peng').length };

    // 1. 總覽：每項熟練一張小卡（含 0 級），術一開始就在
    charPanel();
    const tabs = [...panelEl.querySelectorAll('.tabs .tab')].map(t => t.textContent);
    ok(tabs.includes('術'), '術分頁一開始不在 ' + tabs);
    let cards = 0, zero = 0;
    for (const g of WB_TABS()) { PANEL.tab = g.id; renderPanel(); const c = panelEl.querySelectorAll('.wbc'); cards += c.length; zero += panelEl.querySelectorAll('.wbc.z').length;
      ok(c.length === SHL_DATA.PROFS.filter(x => x.grp === g.id).length, '小卡數不對 ' + g.id);
      if (g.id === 'shu') ok(/還沒有人教過你/.test(panelEl.textContent), '術空的時候沒寫還沒有人教過你'); }
    ok(cards === SHL_DATA.PROFS.length && cards === 32, '總覽小卡不是 32 張（V2-0B 加了騎術）' + cards); ok(zero >= 25, '0 級的沒變淡 ' + zero);
    ok(!panelEl.querySelector('[data-act="mbar"]'), '舊的「放上技能列」按鈕還在');
    PANEL.tab = 'wu'; renderPanel();
    ok(/武藝/.test(panelEl.querySelector('.wbgh').textContent) && /會了 \d+／\d+ 門本事/.test(panelEl.querySelector('.wbgh').textContent), '總覽沒有組名或會了幾門');
    ok(/^會 \d+／\d+$/.test(panelEl.querySelector('.wbc[data-wbp="dao"] .wbn').textContent) && !panelEl.querySelector('.wbc[data-g]'), '小卡沒寫會了幾門，或還掛著浮出的說明卡');
    // 金點：烹食有一條找啞伯、不用錢、條件夠的（wbt_a1）
    PANEL.tab = 'gong'; renderPanel();
    ok(panelEl.querySelector('.wbc[data-wbp="peng"] .wbdot') && !panelEl.querySelector('.wbc[data-wbp="yao"] .wbdot'), '金點不對');

    // 2. 進頁：四種狀態、記號、隱藏區
    P.prof.peng.lv = 20; P.skp.wbt_h1 = 2;   // 累積過半 → ？？？
    PANEL.on.wbopen.call(PANEL, 'peng'); renderPanel();
    const cell = (id) => panelEl.querySelector(`.wbk[data-arg="${id}"]`);
    ok(PANEL.sp === 'peng' && /本事/.test(panelEl.querySelector('h2').textContent), '沒進熟練頁');
    ok(cell('wbt_p1').classList.contains('wb-have'), '已會沒有 wb-have');
    ok(cell('wbt_a1').classList.contains('wb-ready') && cell('wbt_a1').querySelector('.wbdot'), '學得到沒有 wb-ready／金點');
    ok(cell('wbt_a3').classList.contains('wb-ready') && !cell('wbt_a3').querySelector('.wbdot'), '找不到人的師不該有金點');
    ok(cell('wbt_a2').classList.contains('wb-far') && cell('wbt_a2').dataset.lv === '40' && cell('wbt_a2').style.left === '40%', '門檻沒到沒有 wb-far，或節點沒掛在門檻 40 上');   // 第 31 批：熟練樹，門檻＝主幹上的位置
    ok(cell('wbt_h1').classList.contains('wb-hid') && cell('wbt_h1').textContent.includes('？') && !cell('wbt_h1').querySelector('img'), '聽說過的隱藏不是 ？？？');
    ok(cell('wbt_h2') && cell('wbt_h2').classList.contains('unk') && !cell('wbt_h2').querySelector('img') && !cell('wbt_h1').classList.contains('unk'), '沒摸到的隱藏不是暗的問號剪影');
    ok(cell('wbt_p1').classList.contains('pas') && !cell('wbt_a1').classList.contains('pas'), '被動格沒跟主動分開');
    ok(!panelEl.querySelector('.wbk[data-g], .wbs[data-g]'), '格子還掛著浮出的說明卡');
    ok(cell('wbt_a2').querySelector('.wyi .w-book') && cell('wbt_a1').querySelector('.wyi .w-man') && !cell('wbt_p1').querySelector('.wyi'), '學法記號（書／人的小圖示）不對');
    ok(getComputedStyle(cell('wbt_a1')).borderRadius === '50%' && getComputedStyle(cell('wbt_p1')).borderRadius !== '50%', '招式不是圓、被動不是方');
    const rows = [...panelEl.querySelectorAll('.wbrow h4')].map(h => h.textContent).join();
    ok(rows === '技能列' && panelEl.querySelector('.wbtree .wbtk') && panelEl.querySelectorAll('.wbtree .wbk').length === out.n, '不是一棵樹（還分三列）' + rows);
    // 右欄：沒選＝這一項的總覽；每一格的說明（差什麼、怎麼學、耗什麼；隱藏只給提示句）
    const info = (id) => WB_INFO[+cell(id).dataset.wbi], box = () => panelEl.querySelector('.wbinfo .in').textContent;
    ok(/烹食/.test(box()) && /會了 \d+／共 \d+ 門/.test(box()) && /下一門/.test(box()) && /入門|生手|熟手/.test(box()), '右欄沒選時沒寫這一項的總覽 ' + box());
    ok(/烹食還差 20 級/.test(info('wbt_a2')) && /灶下雜記/.test(info('wbt_a2')) && /門檻 烹食 40/.test(info('wbt_a2')), '右欄沒寫差什麼或去處 ' + info('wbt_a2'));
    ok(/老廚子/.test(info('wbt_a3')) && /在哪用/.test(info('wbt_a3')), 'role: 的師沒寫 whoN，或「境」沒寫在哪用');
    ok(/疲累 \+5・冷卻 3 手/.test(info('wbt_a1')) && /現在學得到/.test(info('wbt_a1')) && /要有人教/.test(info('wbt_a1')), '主動的右欄沒寫疲累冷卻、要人教，或學得到的沒標');
    ok(/戰鬥外/.test(info('wbt_a2')) && /要讀到書/.test(info('wbt_a2')) && /打鬥中/.test(info('wbt_a1')), '右欄沒寫戰／野，或沒寫要讀到書');
    ok(/雪裡照樣把飯煮熟/.test(info('wbt_h1')) && !/測h1/.test(info('wbt_h1')) && /聽過傳聞/.test(info('wbt_h1')), '？？？的右欄不是只給提示句');
    ok(/還沒摸到/.test(info('wbt_h2')) && !/窯邊/.test(info('wbt_h2')), '沒摸到的隱藏洩了提示句');
    // 沒給圖的：照名字／熟練挑圖樣，加名字第一個字的角標
    out.icFallback = cell('wbt_a4').querySelector('img').src === wbIcoURL('sk_' + WB_PROF_ART.peng) && cell('wbt_a4').querySelector('.ch').textContent === '測';
    ok(out.icFallback, '沒畫過的 ic 沒退回預設圖樣或沒角標');
    PANEL.wbK = 'sk:wbt_a2'; renderPanel(); ok(/灶下雜記/.test(box()), '選中的格子右欄沒跟著換');
    PANEL.wbK = null; renderPanel();
    // 學會隱藏 → 全開
    P.prof.peng.lv = 20; skLuck('wbt_h1', 2); renderPanel();
    ok(cell('wbt_h1').classList.contains('wb-have') && cell('wbt_h1').querySelector('img'), '學會的隱藏沒全開');
    ok(document.querySelector('#facban .fb.luck') && getComputedStyle(document.querySelector('#facban .fb.luck')).borderTopColor !== getComputedStyle(document.querySelector('#facban .fb')).color, '奇遇橫幅沒有 luck 樣式');
    ok(getComputedStyle(document.querySelector('#facban .fb.luck')).borderTopColor === 'rgb(199, 155, 255)', '奇遇橫幅顏色不對');

    // 3. 放上／拿下技能列；滿了要說
    learnSk('wbt_a4', 'self'); P.bar = P.bar.filter(k => k !== 'bn:wbt_a4'); renderPanel();
    PANEL.on.wbk.call(PANEL, 'wbt_a4'); renderPanel();
    ok(PANEL.wbK === 'sk:wbt_a4' && !P.bar.includes('bn:wbt_a4') && panelEl.querySelector('.wbinfo [data-act="wbtog"]') && /放上技能列/.test(panelEl.querySelector('.wbinfo [data-act="wbtog"]').textContent), '點格子沒選它，或右欄沒有放上的按鈕');
    panelEl.querySelector('.wbinfo [data-act="wbtog"]').click(); ok(P.bar.includes('bn:wbt_a4') && /放上技能列/.test(PANEL.wbMsg), '右欄按鈕沒放上技能列');
    ok(cell('wbt_a4').querySelector('.bn') && /拿下/.test(panelEl.querySelector('.wbinfo [data-act="wbtog"]').textContent), '在列上的沒標格數或按鈕沒變拿下');
    PANEL.on.wbtog.call(PANEL, 'wbt_a4'); ok(!P.bar.includes('bn:wbt_a4'), '再按一下沒拿下');
    learnSk('wbt_a3', 'old'); PANEL.on.wbk.call(PANEL, 'wbt_a3'); renderPanel(); ok(!panelEl.querySelector('.wbinfo [data-act="wbtog"]') && /在哪用/.test(panelEl.querySelector('.wbinfo').textContent), '「境」的本事不該有放上技能列的按鈕');
    P.bar = ['bread', 'pot_hp', 'tc:t_slash', 'tc:t_thrust', 'tc:t_cleave', 'tc:t_aim', 'tc:t_grapple', 'tc:t_bash'].slice(0, BAR_N); PANEL.on.wbtog.call(PANEL, 'wbt_a4');
    ok(!P.bar.includes('bn:wbt_a4') && /滿了/.test(PANEL.wbMsg), '滿了沒說 ' + PANEL.wbMsg);
    wbToggle(PANEL, 'wbt_a4', 3); ok(P.bar[3] === 'bn:wbt_a4' && P.bar.length === BAR_N, '拖到滿列的某一格沒換掉');
    PANEL.on.wbtog.call(PANEL, 'wbt_p1'); ok(/被動/.test(PANEL.wbMsg), '被動按放上沒說');
    // 技能列那一格：右欄寫它，有「拿下」的按鈕（物品也行）
    PANEL.on.wbs.call(PANEL, '0'); renderPanel(); ok(/麵|餅|bread/i.test(panelEl.querySelector('.wbinfo').textContent) || panelEl.querySelector('.wbinfo [data-act="wboff"]'), '選技能列的格子右欄沒寫它');
    panelEl.querySelector('.wbinfo [data-act="wboff"]').click(); ok(P.bar[0] === 'pot_hp' && P.bar.length === BAR_N - 1, '右欄的拿下沒把技能列那一格拿下 ' + P.bar);
    P.bar = ['tc:t_slash', 'bn:wbt_a4']; PANEL.wbMsg = ''; renderPanel();
    // 回總覽
    PANEL.on.wbback.call(PANEL); renderPanel(); ok(!PANEL.sp && panelEl.querySelector('.wbc'), '‹ 沒回總覽');
    // 不溢出：12 條的頁
    PANEL.on.wbopen.call(PANEL, 'peng'); P.skh.wbt_h2 = 1; renderPanel();
    const pr = panelEl.getBoundingClientRect(), bd = panelEl.querySelector('.body');
    out.fit = [Math.round(pr.top), Math.round(pr.bottom), bd.scrollHeight, bd.clientHeight, out.n];
    ok(out.n >= 12 && pr.bottom <= 800 && pr.top >= 0 && bd.scrollHeight <= bd.clientHeight + 1, '12 條的頁放不下或會捲 ' + out.fit);
    ok([...panelEl.querySelectorAll('.wbcells')].every(c => c.scrollWidth <= c.clientWidth + 1), '格子橫向溢出');
    // 每一門都有圖（沒給的用預設圖樣，不再退回熟練的底牌）；圖示 48 格見方顯示
    const noArt = Object.values(SKT).filter(D => wbSkIco(D) === wbProfIco(D.prof)).map(D => D.id);
    ok(!noArt.length, '有本事沒有圖 ' + noArt); out.def = Object.values(SKT).filter(D => !wbOwnIco(D) && !/^wbt_/.test(D.id)).length;
    const im = panelEl.querySelector('.wbk img').getBoundingClientRect(); ok(im.width >= 30 && im.height >= 30, '節點裡的圖示小於 30 ' + im.width);   // 第 31 批：樹的節點 42、圖 32
    ok(getComputedStyle(cell('wbt_p3').querySelector('img')).filter !== 'none' && getComputedStyle(cell('wbt_p1').querySelector('img')).filter === 'none', '還差的沒壓暗，或會了的被壓暗');
    for (const n of Object.keys(WB_ART)) ok(wbArt(n), '圖樣畫不出來 ' + n);
    closePanel();

    // 4. 提醒：熟練升到書／師本事的門檻，日誌一句
    S.log.length = 0; P.prof.peng.lv = 29; P.prof.peng.xp = 0; let n = 0; while (profLv('peng') < 30 && n++ < 3000) gainProf('peng', 40);
    out.remind = S.log.map(l => l.t).filter(t => /到了 30/.test(t)).join('｜');
    ok(/烹食到了 30——〈測p2〉得讀《食經》/.test(out.remind), '到門檻沒提醒 ' + out.remind);
    // 眼下：沒別的事時一條「有本事學得到」
    window.GUIDE_FORCE = 1; const g = gX(); g.gd = { 1: 1, 2: 1, 3: 1, 4: 1 }; g.rm = {}; g.h = {}; delete g.plan; S.quests = [];
    const L = gdNow(); out.now = L.map(x => x.text); refreshHUD();
    ok(L.length === 1 && /有本事學得到：〈/.test(L[0].text) && L[0].wbSk, '眼下沒帶本事 ' + out.now);
    out.gn = [!!document.querySelector('#gnow [data-gn="0"]'), canAct(), !!PANEL]; document.querySelector('#gnow [data-gn="0"]').click(); ok(PANEL && PANEL.sp === L[0].wbSk, '點眼下那一條沒打開熟練頁'); closePanel();
    delete window.GUIDE_FORCE;
    // 說明頁「本事」在開始類
    helpPanel(); const pi = helpPages().findIndex(x => x[0] === '本事'); ok(pi >= 0 && helpCatOf('本事') === 0, '說明頁沒有本事');
    PANEL.pg = pi; renderPanel(); const hb = panelEl.querySelector('.body'); ok(hb.scrollHeight <= hb.clientHeight + 1, '說明頁本事會捲'); closePanel();
    return { out, fail };
  });
  console.log(JSON.stringify(r1.out)); fail.push(...r1.fail);

  // 5. 截圖：總覽、刀劍頁（說明卡）、12 條的頁
  await ev(() => { newGame(); closePanel(); for (const [id, n] of [['dao', 32], ['shan', 18], ['qing', 6], ['dun', 3]]) for (let i = 0; i < 600 && profLv(id) < n; i++) gainProf(id, 2); refreshHUD(); });
  await p.keyboard.press('KeyC'); await p.keyboard.press('ArrowRight'); await shot('wb_over');
  // 鍵盤：方向鍵選、Enter 進頁、方向鍵選格、Enter 放上／拿下、技能列 Enter 拿起左右移、Esc 回總覽、再 Esc 關
  await p.keyboard.press('ArrowLeft'); await p.keyboard.press('Enter');
  ok(await ev(() => PANEL && PANEL.sp === 'dao'), '鍵盤 Enter 沒進刀劍頁');
  await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowRight');
  const k1 = await ev(() => PANEL.wbK); ok(k1 === 'sk:dao_liao', '方向鍵沒選到撩刀 ' + k1);
  const inf = () => ev(() => panelEl.querySelector('.wbinfo .in').textContent);
  ok(/撩刀/.test(await inf()) && await ev(() => getComputedStyle(gtipEl).display !== 'block'), '鍵盤選到右欄沒寫它，或還浮出說明卡');
  await shot('wb_dao_tip');
  const bar0 = await ev(() => P.bar.join());
  await p.keyboard.press('Enter'); const bar1 = await ev(() => P.bar.join());
  ok(bar0.includes('bn:dao_liao') && !bar1.includes('bn:dao_liao'), 'Enter 沒拿下 ' + bar0 + ' → ' + bar1);
  await p.keyboard.press('Enter'); ok((await ev(() => P.bar.join())).endsWith('bn:dao_liao'), 'Enter 沒放上');
  await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowDown');
  const k2 = await ev(() => PANEL.wbK); ok(/^bar:/.test(k2), '方向鍵到不了技能列 ' + k2);
  await ev(() => { PANEL.wbK = 'bar:' + (P.bar.length - 1); renderPanel(); });
  await p.keyboard.press('Enter'); await p.keyboard.press('ArrowLeft'); await p.keyboard.press('Enter');
  const bar2 = await ev(() => P.bar); ok(bar2[bar2.length - 2] === 'bn:dao_liao', '技能列左右鍵沒調順序 ' + bar2);
  // 焦點在技能列那一排：Del 拿下選中的那一格（只用鍵盤）
  const bl = bar2.length; ok(await ev(() => PANEL.wbK === 'bar:' + (P.bar.length - 2)), '放下後焦點不在那一格'); await p.keyboard.press('Delete');
  const bar3 = await ev(() => P.bar.slice()); ok(bar3.length === bl - 1 && !bar3.includes('bn:dao_liao'), '技能列那一排 Del 沒拿下 ' + bar3);
  await ev(() => { P.bar.push('bn:dao_liao'); renderPanel(); });
  // 拖曳：技能列第 1 格拖到第 2 格
  const b3 = await ev(() => P.bar.slice());
  await p.dragAndDrop('.wbs[data-wbs="0"]', '.wbs[data-wbs="1"]');
  const b4 = await ev(() => P.bar.slice()); ok(b4[1] === b3[0] && b4[0] === b3[1], '拖曳沒調順序 ' + b3 + ' → ' + b4);
  await p.keyboard.press('Escape'); ok(await ev(() => PANEL && !PANEL.sp), 'Esc 沒回總覽');
  await p.keyboard.press('Escape'); ok(await ev(() => !PANEL), '總覽 Esc 沒關面板');
  // 滑鼠：點小卡進頁、點「‹」回來
  await p.keyboard.press('KeyC'); await p.click('.wbc[data-wbp="dao"]'); ok(await ev(() => PANEL.sp === 'dao'), '點小卡沒進頁');
  await p.hover('.wbk[data-arg="dao_bleed"]'); ok(/流血刀法/.test(await inf()), '滑鼠移上去右欄沒換'); await shot('wb_dao_hover');
  await p.mouse.move(5, 5); ok(/刀劍/.test(await inf()) && /會了 \d+／共/.test(await inf()), '滑鼠移開右欄沒回到總覽');
  await p.click('.wbback'); ok(await ev(() => !PANEL.sp), '點 ‹ 沒回總覽');
  await ev(() => closePanel());

  // 12 條的頁
  await ev(() => { P.prof.peng.lv = 35; for (const id of ['wbt_a1', 'wbt_p1', 'wbt_h1']) learnSk(id, 'old'); P.skh.wbt_h2 = 1; charPanel(); PANEL.tab = 'gong'; wbOpen(PANEL, 'peng'); });
  await shot('wb_peng12');
  // 1024 寬：總覽、單項都不破版
  await p.setViewportSize({ width: 1024, height: 800 });
  const w1024 = await ev(() => { const r = [], chk = () => { const pr = panelEl.getBoundingClientRect(), bd = panelEl.querySelector('.body'); r.push([pr.left >= 0 && pr.right <= 1024 && pr.bottom <= 800, bd.scrollWidth <= bd.clientWidth + 1, bd.scrollHeight <= bd.clientHeight + 1, [...panelEl.querySelectorAll('.wbcells')].every(c => c.scrollWidth <= c.clientWidth + 1)].every(Boolean)); };
    PANEL.sp = null; renderPanel(); chk(); wbOpen(PANEL, 'dao'); chk(); return r; });
  ok(w1024.every(Boolean), '1024 寬破版 ' + w1024); await shot('wb_1024_dao');
  console.log('ERRS', errs); fail.push(...errs);
  console.log(fail.length ? 'FAIL ' + JSON.stringify(fail, null, 1) : 'panel_skill ok');
  if (fail.length) process.exitCode = 1;
  await b.close();
})();
