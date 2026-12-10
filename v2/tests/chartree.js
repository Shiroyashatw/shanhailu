// 第 31 批 PD：角色首頁（素質圖示、狀態長條、病況圖示籤與說明卡、名聲籤）與熟練樹（每一門畫得出樹、節點狀態、隱藏不洩名字、書／人記號、游標）。
// 用法：node v2/tests/chartree.js [截圖目錄，預設 /tmp/v2pd]
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const DIR = process.argv[2] || '/tmp/v2pd';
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
  const fits = () => ev(() => { const r = panelEl.getBoundingClientRect(), bd = panelEl.querySelector('.body'); return r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth && bd.scrollWidth <= bd.clientWidth + 1 && bd.scrollHeight <= bd.clientHeight + 1; });

  // 1. 首頁：健康
  const r1 = await ev(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); };
    newGame(); closePanel(); charPanel();
    const A = panelEl.querySelectorAll('.chattrs .attr');
    ok(A.length === 7 && [...A].every(a => a.querySelector('img') && a.querySelector('.pb') && a.dataset.g), '素質不是 7 個圖示＋長條＋說明卡');
    ok(/體魄/.test(GTIP[+A[0].dataset.g][1]) && /生命上限/.test(GTIP[+A[0].dataset.g][1]), '素質的說明沒進說明卡');
    const bars = [...panelEl.querySelectorAll('.chbars .chb')].map(x => x.dataset.st);
    ok(['hp', 'sat', 'fat', 'cold', 'load'].every(k => bars.includes(k)), '狀態長條不齊 ' + bars);
    const fat = panelEl.querySelector('.chb[data-st="fat"]');
    ok(fat.querySelector('em').textContent === stageOf('fat', P.fat).name && /疲累/.test(GTIP[+fat.dataset.g][1]), '疲累的檔名或說明卡不對');
    ok(panelEl.querySelector('.schip[data-sick="well"] img') && !panelEl.querySelector('.schip[data-sick]:not([data-sick="well"])'), '沒病時不是一顆安好');
    ok(/灰窯鎮/.test(panelEl.querySelector('.stats').textContent), '名聲沒有地方好感');
    ok(!/對症/.test(panelEl.querySelector('.cp > div').textContent), '首頁還寫一大段病況');
    return fail;
  });
  fail.push(...r1); ok(await fits(), '健康的首頁跑版'); await shot('char_healthy');

  // 2. 首頁：三種病又餓又累又冷；病的圖示籤、輕重的點、說明卡
  const r2 = await ev(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); };
    closePanel(); P.sat = 12; P.fat = 85; P.cold = 45;
    sickCatch('fenghan', 1); sickCatch('fuji', 1); sickCatch('nong', 1); sickWorse('nong'); P.sick.wound = { until: S.t + 300 };
    charPanel();
    const C = [...panelEl.querySelectorAll('.schip[data-sick]')];
    ok(C.map(c => c.dataset.sick).join() === 'fenghan,fuji,nong,wound', '病況籤不對 ' + C.map(c => c.dataset.sick));
    ok(C.every(c => c.querySelector('img').src === sickIcon(c.dataset.sick)), '病況籤沒用 sickIcon');
    const dots = (id) => panelEl.querySelectorAll(`.schip[data-sick="${id}"] .sdots b`).length;
    ok(dots('fenghan') === 1 && dots('nong') === 2 && panelEl.querySelector('.schip[data-sick="nong"] .sdots.severe'), '輕重的點不對');
    const tip = GTIP[+panelEl.querySelector('.schip[data-sick="nong"]').dataset.g][1];
    ok(/化膿/.test(tip) && /重症/.test(tip) && /解除/.test(tip) && /還剩/.test(tip), '病的說明卡缺病名、怎麼治或多久 ' + tip);
    ok(/化膿/.test(GTIP[+panelEl.querySelector('.schip[data-sick="wound"]').dataset.g][1]), '傷口的說明卡沒寫會化膿');
    ok(!panelEl.querySelector('.schip[data-sick="well"]'), '有病還顯示安好');
    const st = (k) => panelEl.querySelector(`.chb[data-st="${k}"] em`).textContent;
    ok(st('sat') === '飢餓' && st('fat') === '疲憊' && st('cold') === '發冷', '狀態檔名不對 ' + [st('sat'), st('fat'), st('cold')]);
    ok(getComputedStyle(panelEl.querySelector('.chb[data-st="fat"] .pb b')).width !== '0px', '長條沒有填');
    // 共用：每個圖都畫得出來
    for (const id of SICK_ART) ok(sickIcon(id), '病況圖畫不出來 ' + id);
    ok(sickIcon('nope') === null, 'sickIcon 沒有的圖應回 null');
    return fail;
  });
  fail.push(...r2); ok(await fits(), '生病的首頁跑版'); await shot('char_sick');
  await p.hover('.schip[data-sick="nong"]'); ok(await ev(() => getComputedStyle(gtipEl).display === 'block' && /化膿/.test(gtipEl.textContent)), '滑上病況籤沒出說明卡');
  await shot('char_sick_tip');

  // 3. 熟練樹：每一門都畫得出、節點數對、放得下；狀態、形狀、記號、隱藏不洩名字
  const r3 = await ev(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); }, out = {};
    closePanel(); newGame(); closePanel(); charPanel();
    for (const pr of SHL_DATA.PROFS) {
      wbOpen(PANEL, pr.id);
      const N = panelEl.querySelectorAll('.wbtree .wbk'), L = skOf(pr.id);
      ok(N.length === L.length && L.length > 0, '樹的節點數不對 ' + pr.id);
      ok(panelEl.querySelector('.wbtk') && panelEl.querySelector('.wbcur') && panelEl.querySelector('.wbaxis'), '沒有主幹、游標或刻度 ' + pr.id);
      ok(!panelEl.querySelector('.wbrow h4') || [...panelEl.querySelectorAll('.wbrow h4')].map(h => h.textContent).join() === '技能列', '還有主動／被動／隱藏三列 ' + pr.id);
      const R = [...N].map(n => n.getBoundingClientRect()), T = panelEl.querySelector('.wbtree').getBoundingClientRect();
      ok(R.every(r => r.left >= T.left - 24 && r.right <= T.right + 24 && r.top >= T.top - 1 && r.bottom <= T.bottom + 1), '節點跑出樹外 ' + pr.id);
      // 節點不重疊
      let ov = 0; for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) if (R[i].left < R[j].right - 2 && R[j].left < R[i].right - 2 && R[i].top < R[j].bottom - 2 && R[j].top < R[i].bottom - 2) ov++;
      ok(!ov, '節點疊在一起 ' + pr.id + ' ' + ov);
      // 節點的左右位置照門檻排
      const xs = L.map(D => panelEl.querySelector(`.wbtree .wbk[data-arg="${D.id}"]`).getBoundingClientRect()).map(r => r.left + r.width / 2);
      ok(xs.every((x, i) => i === 0 || x >= xs[i - 1] - 1), '節點沒照門檻由左到右 ' + pr.id);
    }
    out.side = panelEl.querySelectorAll('.wbside .wbpf').length; ok(out.side === SHL_DATA.PROFS.length, '左欄熟練不齊 ' + out.side);
    ok([...panelEl.querySelectorAll('.wbsg h5')].map(h => h.textContent).join() === WB_TABS().map(g => g.name).join(), '左欄沒照大類分組');
    // 刀劍：練到 33，會的亮、沒到的灰、招式圓被動方
    P.prof.dao.lv = 33; wbOpen(PANEL, 'dao');
    const node = (id) => panelEl.querySelector(`.wbtree .wbk[data-arg="${id}"]`);
    const have = skOf('dao').filter(D => hasSk(D.id)), far = skOf('dao').filter(D => skState(D.id) === 'far' && !D.hid);
    ok(have.length >= 3 && have.every(D => node(D.id).classList.contains('wb-have')), '會了的沒亮');
    ok(far.length && far.every(D => node(D.id).classList.contains('wb-far') && /還差 \d+ 級/.test(WB_INFO[+node(D.id).dataset.wbi])), '還沒到的沒灰或說明沒寫還差幾級');
    const act = skOf('dao').find(D => D.kind === 'act' && !D.hid), pas = skOf('dao').find(D => D.kind !== 'act' && !D.hid);
    ok(getComputedStyle(node(act.id)).borderRadius === '50%' && getComputedStyle(node(pas.id)).borderRadius !== '50%', '招式不是圓、被動不是方');
    ok(Math.abs(parseFloat(panelEl.querySelector('.wbcur').style.left) - 33) < .01 && parseFloat(panelEl.querySelector('.wbtk > b').style.width) === 33, '游標或主幹進度不在 33');
    // 要人教／要讀書：右下小圖示，說明寫「要有人教」「要讀到書」
    const te = skOf('dao').find(D => !D.hid && D.way === 'teach' && !hasSk(D.id)), bk = skOf('dao').find(D => !D.hid && D.way === 'book' && !hasSk(D.id));
    ok(te && node(te.id).querySelector('.wyi .w-man') && /要有人教/.test(WB_INFO[+node(te.id).dataset.wbi]), '要人教的節點沒人的圖示或說明');
    ok(bk && node(bk.id).querySelector('.wyi .w-book') && /要讀到書/.test(WB_INFO[+node(bk.id).dataset.wbi]), '要讀書的節點沒書的圖示或說明');
    ok(have.every(D => !node(D.id).querySelector('.wyi')), '會了的還掛書／人記號');
    // 隱藏：沒摸到是「？」，不洩名字、說明、提示句
    const H = skOf('dao').filter(D => D.hid);
    ok(H.length && H.every(D => { const n = node(D.id), t = n.outerHTML + WB_INFO[+n.dataset.wbi]; return n.classList.contains('wb-hid') && n.textContent.includes('？') && !n.querySelector('img') && !t.includes(D.n) && !(D.luck && D.luck.hint && skState(D.id) === 'unknown' && t.includes(D.luck.hint)); }), '隱藏節點洩了內容');
    // 學會隱藏的 → 全開
    learnSk(H[0].id, 'old'); renderPanel(); ok(node(H[0].id).classList.contains('wb-have') && node(H[0].id).querySelector('img'), '學會的隱藏沒全開');
    // 點節點 → 右欄寫它、有「放上技能列」；左欄點別的熟練換樹
    const a2 = have.find(D => skBarKey(D)); P.bar = P.bar.filter(k => k !== skBarKey(a2));
    PANEL.on.wbk.call(PANEL, a2.id); renderPanel();
    const tg = panelEl.querySelector('.wbinfo [data-act="wbtog"]'); ok(tg && /放上技能列/.test(tg.textContent), '點節點右欄沒有放上技能列');
    tg.click(); ok(P.bar.includes(skBarKey(a2)) && node(a2.id).querySelector('.bn'), '放上技能列沒放上或節點沒標格數');
    panelEl.querySelector('.wbpf[data-wbp="cai"]').click(); ok(PANEL.sp === 'cai' && PANEL.tab === 'ye' && panelEl.querySelector('.wbpf.on[data-wbp="cai"]'), '左欄點採藥沒換樹');
    return { fail, out };
  });
  fail.push(...r3.fail); console.log(JSON.stringify(r3.out));

  // 4. 截圖：剛起步（採藥 3）、練到中段（刀劍 52）、有隱藏與要人教（長兵 28）＋節點說明
  await ev(() => { closePanel(); newGame(); closePanel(); P.prof.cai.lv = 3; P.prof.cai.xp = 3; for (const [id, lv] of [['dao', 52], ['qiang', 28]]) { P.prof[id].lv = lv; skOf(id).filter(D => D.way === 'self' && D.lv <= lv).forEach(D => learnSk(D.id, 'old')); } charPanel(); wbOpen(PANEL, 'cai'); });
  ok(await fits(), '採藥的樹跑版'); await shot('tree_cai_start');
  await ev(() => wbOpen(PANEL, 'dao')); ok(await fits(), '刀劍的樹跑版'); await shot('tree_dao_mid');
  await ev(() => wbOpen(PANEL, 'qiang')); ok(await fits(), '長兵的樹跑版'); await shot('tree_qiang');
  const tn = await ev(() => { const D = skOf('qiang').find(x => !x.hid && x.way === 'teach' && !hasSk(x.id)); return D && D.id; });
  await p.hover(`.wbtree .wbk[data-arg="${tn}"]`); ok(/要有人教/.test(await ev(() => panelEl.querySelector('.wbinfo .in').textContent)), '滑上節點右欄沒寫要有人教'); await shot('tree_qiang_tip');
  // 鍵盤：方向鍵在節點間走、Tab 換下一項熟練、Esc 回總覽
  await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight');
  ok(await ev(() => /^sk:/.test(PANEL.wbK)), '方向鍵沒選到節點');
  await p.keyboard.press('Tab'); ok(await ev(() => PANEL.sp === SHL_DATA.PROFS[SHL_DATA.PROFS.findIndex(x => x.id === 'qiang') + 1].id), 'Tab 沒換下一項熟練');
  await p.keyboard.press('Escape'); ok(await ev(() => PANEL && !PANEL.sp), 'Esc 沒回總覽');
  // 1024 寬也放得下
  await p.setViewportSize({ width: 1024, height: 800 }); await ev(() => wbOpen(PANEL, 'zhufa')); ok(await fits(), '1024 寬熟練樹跑版');
  await ev(() => { PANEL.sp = null; renderPanel(); }); ok(await fits(), '1024 寬首頁跑版');

  console.log('ERRS', errs); fail.push(...errs);
  console.log(fail.length ? 'FAIL ' + JSON.stringify(fail, null, 1) : 'chartree ok');
  if (fail.length) process.exitCode = 1;
  await b.close();
})();
