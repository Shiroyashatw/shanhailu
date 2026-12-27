// V2-HC 引導：醒來面板、眼下兩行（順序、點了標目的地、收起）、消息的四種來源與上門、里程碑橫幅、消息頁（暗路沒聽說不顯示）、三檔、說明兩層、存讀檔；
// 沒有 GUIDE_FORCE 的測試環境不跳醒來面板、不出眼下
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
const SHOT = '/tmp/v2hc';
(async () => {
  require('fs').mkdirSync(SHOT, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
  await p.addInitScript(() => { window.ACT_FAST = true; window.GUIDE_FORCE = true; });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForTimeout(600);
  const fail = [], ok = (c, m) => { if (!c) fail.push(m); }, ev = (f, a) => p.evaluate(f, a);
  const tick = async () => { await ev(() => refreshHUD()); await p.waitForTimeout(60); };

  // 1. 醒來面板：三件事、六條活法；點一條成為打算、聽說、標目的地
  const wk = await ev(() => ({ t: PANEL && panelEl.querySelector('h2').textContent, n: panelEl.querySelectorAll('.gwk').length }));
  ok(/你醒來了/.test(wk.t) && wk.n === 9, '醒來面板不對 ' + JSON.stringify(wk));
  await p.hover('.gwk[data-act="l"][data-arg="2"]'); await p.waitForTimeout(100);
  ok(/枯骨獸徑/.test(await ev(() => $('stip').textContent)), '醒來面板的格子沒有說明卡');
  await p.screenshot({ path: `${SHOT}/wake.png` });
  await p.click('.gwk[data-act="l"][data-arg="0"]'); await tick();
  let r = await ev(() => ({ panel: !!PANEL, plan: S.guide.plan, h: S.guide.h.yi_cai, tgt: S.guide.tgt && S.guide.tgt.n, now: gdNow().map(x => x.text) }));
  ok(!r.panel && r.plan === 0 && r.h && r.tgt === '青霧藥林', '點活法沒成為打算 ' + JSON.stringify(r));
  ok(r.now[0] === '打算：去藥林採藥' && r.now[1] === '天黑前找個地方睡。', '眼下兩行的順序不對（白天打算在前、找地方睡在後）' + r.now);
  // 小地圖上標黃框
  r = await ev(() => { const a = gdMapAt(S.guide.tgt.go), d = mctx.getImageData(a[0] - 2, a[1] - 2, 1, 1).data; return [d[0], d[1], d[2]]; });
  ok(r[0] > 240 && r[1] > 200 && r[2] < 120, '小地圖沒有目的地黃框 ' + r);
  await p.screenshot({ path: `${SHOT}/now.png`, clip: { x: 980, y: 0, width: 300, height: 420 } });

  // 2. 紅字提醒排第一；點一行＝標目的地、打開大地圖（不自動走）
  r = await ev(() => { P.inv = P.inv.filter(it => ITEMS[it.id].t !== 'food'); P.sat = 25; refreshHUD(); return gdNow().map(x => [x.text, !!x.warn]); });
  ok(r[0][0] === '肚子空了，身上沒吃的。' && r[0][1], '紅字提醒沒排第一 ' + JSON.stringify(r));
  const pos0 = await ev(() => [P.x, P.y]);
  await p.click('#gnow .gn-ln[data-gn="0"]'); await p.waitForTimeout(150);
  r = await ev(() => ({ tgt: S.guide.tgt.n, map: !!PANEL && /地圖/.test(panelEl.querySelector('h2').textContent), pos: [P.x, P.y] }));
  ok(r.tgt === '老窯客棧' && r.map && r.pos.join() === pos0.join(), '點眼下沒標目的地或自己走了 ' + JSON.stringify(r));
  await p.screenshot({ path: `${SHOT}/bigmap.png` });
  await ev(() => { closePanel(); P.sat = 80; addItem('bread', 3); });
  // 收起、打開
  await p.click('#gnow [data-gn="fold"]'); ok(await ev(() => S.guide.fold === 1 && $('gnow').classList.contains('fold')), '眼下收不起來');
  await p.click('#gnow [data-gn="fold"]'); ok(await ev(() => !S.guide.fold), '眼下打不開');
  // 到了目的地就清掉
  r = await ev(() => { const w = gdWhere(S.guide.tgt.go); P.x = w.x; P.y = w.y + 1; gdTick(); return S.guide.tgt; });
  ok(!r, '到了目的地沒清掉');

  // 2b. V2-7A 沒挑打算（走完教學到站的人）：白天先「揭一張委託」、指到門口那塊榜；揭了收購的：寫數量、指去採的地方；傍晚「找地方睡」排前面
  r = await ev(() => { const g = gX(), plan = g.plan; delete g.plan; const t0 = S.t; S.t = S.t - S.t % 1440 + 9 * 60;
    const L1 = gdNow(), w = gdWhere(L1.find(x => x.k === 'g2').go), board = OB[K(w.x, w.y)] === O.BOARD, k1 = L1.map(x => x.k);
    const q = { id: 'z7a', town: 'huiyao', kind: 'collect', item: 'herb_zx', need: 4, title: '收購止血草 ×4', reward: 28, due: day() + 3, status: 'active', prog: 0, fixed: false }; S.quests.push(q);
    const L2 = gdNow().map(x => [x.k, x.text, x.go && x.go.a]); S.t += 10 * 60; const k3 = gdNow().map(x => x.k); const h0 = countItem('herb_zx'); addItem('herb_zx', 4); S.t = Math.floor(S.t / 1440) * 1440 + Q_HOURS[1] + 30; const L4 = gdNow().map(x => [x.k, x.text, x.by]); takeItems('herb_zx', countItem('herb_zx') - h0);
    S.quests.splice(S.quests.indexOf(q), 1); g.plan = plan; S.t = t0; return { k1, board, n: w.n, L2, k3, L4 }; });
  ok(r.k1.indexOf('g2') >= 0 && (r.k1.indexOf('g1') < 0 || r.k1.indexOf('g2') < r.k1.indexOf('g1')) && r.board && /委託榜/.test(r.n), '早上眼下先說揭委託、指到榜那一格 ' + JSON.stringify(r));
  const lq = r.L2.find(x => x[0] === 'qz7a');
  ok(lq && /0\/4/.test(lq[1]) && lq[2] === '青霧藥林' && !r.L2.some(x => x[0] === 'g2'), '揭了收購：眼下寫 0/4、指青霧藥林，不再叫你揭榜 ' + JSON.stringify(r.L2));
  ok(r.k3.indexOf('g1') >= 0 && (r.k3.indexOf('qz7a') < 0 || r.k3.indexOf('g1') < r.k3.indexOf('qz7a')), '傍晚：找地方睡排在委託前面 ' + JSON.stringify(r.k3));
  const i4 = r.L4.findIndex(x => x[0] === 'qz7a'), g4 = r.L4.findIndex(x => x[0] === 'g1');
  ok(g4 === 0 && (i4 < 0 || (/開榜/.test(r.L4[i4][2]) && g4 < i4)), '榜收了：交差那一行寫幾點開榜、排在找地方睡後面 ' + JSON.stringify(r.L4));
  await ev(() => refreshHUD());

  // 3. 消息的來源：做到（＋做到前一條）、看見、閒談帶一句、傳聞帶路
  r = await ev(() => { P.prof.cai.xp = 1; P.prof.yao.xp = 1; addItem('herb_zx', 2); gdTick(); return { d: !!S.guide.d.yi_lu, next: S.guide.h.yi_she && S.guide.h.yi_she[1] }; });
  ok(r.d && r.next === 'next', '做到與做到前一條不對 ' + JSON.stringify(r));
  r = await ev(() => { const z = BIDX.hy_market; for (let k = 0; k < MW * MH; k++) if (ZN[k] === z && passable(k % MW, (k / MW) | 0) && !entAt(k % MW, (k / MW) | 0)) { P.x = k % MW; P.y = (k / MW) | 0; break; } gdTick(); return S.guide.h.shang_run && S.guide.h.shang_run[1]; });
  ok(r === 'see', '看見沒記上 ' + r);
  r = await ev(() => { const e = S.ents.find(x => x.def === 'np_pijiang'); P.x = e.x + 1; P.y = e.y; interactPanel(e); HEAD.on.talk.call(HEAD); const line = HEAD.line; headClose(); return { line, h: S.guide.h.lie_pi && S.guide.h.lie_pi[1] }; });
  ok(/缺學徒/.test(r.line) && r.h === 'talk:np_pijiang', '閒談沒帶一句 ' + JSON.stringify(r));
  r = await ev(() => { const R = GDATA.RUMOR, R0 = [R.early, R.late], nr = () => Object.values(S.guide.h).filter(v => v[1] === 'rumor').length, n0 = nr(); R.early = R.late = 1; const x = rumorNew(); [R.early, R.late] = R0; return { kind: x && x.kind, text: x && x.text, n: nr() - n0 }; });
  // n 算這一則多帶的（前面幾段過日子時，平常的傳聞偶爾已經帶過一條路）
  ok(r.kind === 'way' && r.n === 1, '傳聞沒帶路 ' + JSON.stringify(r));

  // 4. 上門：白朮大夫頭上黃「！」走過來，到你面前說那句話
  r = await ev(() => {
    S.t = 2 * 1440 + 10 * 60; delete S.guide.h.yi_she; P.prof.cai.xp = 1;
    S.guide.last = -1e9; S.guide.vd = [0, 0];
    for (const id in GW) if (GW[id].visit && id !== 'yi_she') S.guide.h[id] = [1, 'x'];
    const e = S.ents.find(x => x.def === 'np_baizhu'); e.st = 'n'; e.dead = 0;
    let ok2 = false; for (let dx = 4; dx <= 9 && !ok2; dx++) for (const [sx, sy] of [[e.x + dx, e.y], [e.x - dx, e.y], [e.x, e.y + dx]]) if (!ok2 && passable(sx, sy) && !entAt(sx, sy) && findPath(e, e.x, e.y, sx, sy, 2000)) { P.x = sx; P.y = sy; ok2 = true; }
    gdVisitTry(); return { vis: S.guide.vis && S.guide.vis.id, who: S.guide.vis && S.ents.find(x => x.id === S.guide.vis.e).def };
  });
  ok(r.vis === 'yi_she' && r.who === 'np_baizhu', '上門沒挑到 ' + JSON.stringify(r));
  await ev(() => { endTurn(); endTurn(); }); await p.waitForTimeout(120);
  await p.screenshot({ path: `${SHOT}/visit.png` });
  r = await ev(() => { for (let i = 0; i < 40 && S.guide.vis; i++) endTurn(); return { vis: S.guide.vis, h: S.guide.h.yi_she && S.guide.h.yi_she[1], log: S.log.slice(-4).map(m => m.t).join('|') }; });
  ok(!r.vis && r.h === 'visit:np_baizhu', '上門的人沒走到面前說 ' + JSON.stringify(r));
  await p.waitForTimeout(80);
  ok(await ev(() => S.log.some(m => /六株止血草當見面禮/.test(m.t))), '上門那句沒寫進日誌');
  r = await ev(() => { gdVisitTry(); return S.guide.vis; });
  ok(!r, '上門沒節流');

  // 5. 里程碑：日誌、橫幅
  r = await ev(() => { S.guide.mile = {}; S.t = 1440 * 1 + 9 * 60; gdTick(); return S.guide.mile.live_1; });
  await p.waitForTimeout(120);
  ok(r === 2 && /一生走過的路・活過第一夜/.test(await ev(() => $('facban').textContent)), '里程碑沒出橫幅');
  await p.screenshot({ path: `${SHOT}/banner_mile.png`, clip: { x: 340, y: 0, width: 600, height: 160 } });

  // 6. 消息頁：分活法、做過打勾；暗路沒聽說時不顯示
  r = await ev(() => { helpPanel(); gdHelpTo('消息'); return { cat: panelEl.querySelector('.hcat.on').textContent, life: [...panelEl.querySelectorAll('.gwc h4')].map(h => h.textContent), done: [...panelEl.querySelectorAll('.gw-it.done')].map(x => x.textContent) }; });
  ok(r.cat === '身分與門路' && !r.life.some(t => /暗路/.test(t)) && r.done.some(t => /採藥/.test(t)), '消息頁不對 ' + JSON.stringify(r));
  await ev(() => { gdHear('an_fence', 'rumor'); gdHear('roam_dun', 'rumor'); renderPanel(); });
  ok(await ev(() => [...panelEl.querySelectorAll('.gwc h4')].some(h => /暗路/.test(h.textContent))), '聽說暗路後消息頁沒顯示');
  await p.screenshot({ path: `${SHOT}/ways.png` });
  // 點一條聽說過的：標目的地
  await ev(() => panelEl.querySelector('.gw-it[data-arg="roam_dun"]').click());
  ok(await ev(() => !PANEL && S.guide.tgt && S.guide.tgt.n === '亂葬古窯'), '消息頁點一條沒標目的地');

  await ev(() => { helpPanel(); gdHelpTo('戰鬥與技能列'); }); await p.waitForTimeout(100); await p.screenshot({ path: `${SHOT}/help.png` });
  await ev(() => gdHelpTo('引導')); await p.waitForTimeout(100); await p.screenshot({ path: `${SHOT}/help_opt.png` }); await ev(() => closePanel());
  // 7. 三檔：只留頁＝眼下不出、沒人上門、傳聞不帶路；引導頁在「開始」
  r = await ev(() => { helpPanel(); gdHelpTo('引導'); const cat = panelEl.querySelector('.hcat.on').textContent; panelEl.querySelector('[data-act="gopt"][data-arg="2"]').click();
    refreshHUD(); const R = GDATA.RUMOR, R0 = [R.early, R.late]; R.early = R.late = 1; const x = rumorNew(); [R.early, R.late] = R0; closePanel(); return { cat, opt: guideKey().opt, hid: $('gnow').hidden, kind: x && x.kind }; });
  ok(r.cat === '開始' && r.opt === 2 && r.hid && r.kind !== 'way', '只留頁不對 ' + JSON.stringify(r));
  await ev(() => { guideKey().opt = 0; guideKeySave(); refreshHUD(); });

  // 8. 存讀檔
  r = await ev(() => { save(); const sv = JSON.stringify(S.guide); loadState(localStorage.getItem(SAVE_KEY)); return JSON.stringify(S.guide) === sv && S.v === 3; });
  ok(r, '存讀檔後消息不見了');

  // 8b. V2-7A 白天睡醒不說「天亮了」；外區有客店的，「找地方睡」指這張圖的客店
  r = await ev(() => { const g = gX(); delete g.gd[1]; g.ev.bed = 1; S.t = S.t - S.t % 1440 + 18 * 60 + 5; gdTick(); const said = FEEL_Q.map(x => x[0]).concat(S.log.slice(-3).map(l => l.t)).join('｜');
    const b0 = gdNearB('inn'), m = BLD.find(b => b.map && b.map !== 'wild' && /_inn$/.test(b.id) && MAPS[b.map] && MAPS[b.map].entry); gotoMap(m.map, MAPS[m.map].entry[0], MAPS[m.map].entry[1]); const b1 = gdNearB('inn'); gotoMap('wild', 100, 20); return { said, b0, b1, want: m.id }; });
  ok(/睡飽了/.test(r.said) && !/天亮了。昨晚/.test(r.said) && r.b0 === 'hy_inn' && r.b1 === r.want, '傍晚睡醒的話、外區最近的客棧 ' + JSON.stringify(r));

  // 9. 沒有 GUIDE_FORCE：重開不跳醒來面板、不出眼下
  const p2 = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p2.addInitScript(() => { window.ACT_FAST = true; localStorage.clear(); });
  await p2.goto(url); await p2.waitForTimeout(500);
  r = await p2.evaluate(() => ({ t: PANEL && panelEl.querySelector('h2').textContent, now: $('gnow').hidden }));
  ok(r.t === '歡迎' && r.now, '測試環境跳了醒來面板或眼下 ' + JSON.stringify(r));

  console.log('ERRS', JSON.stringify(errs.slice(0, 8)));
  const all = fail.concat(errs);
  console.log(all.length ? 'FAIL ' + JSON.stringify(all, null, 1) : 'guide ok');
  await b.close(); process.exit(all.length ? 1 : 0);
})();
