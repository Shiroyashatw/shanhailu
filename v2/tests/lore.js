// V2-JD 見聞錄與探查：各處記見聞都有橫幅、閒談解鎖、J 面板「見聞錄」頁、E 探查（機率、時間、五種結果真的出現在地圖上）、落空驚動野獸、探幽、存讀檔；截圖到 /tmp/v2jd/
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const url = 'file://' + path.resolve(__dirname, '../index.html');
const SHOT = '/tmp/v2jd/'; fs.mkdirSync(SHOT, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForTimeout(500);
  const r = await p.evaluate(() => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const fix = (v) => { window.JW_FORCE = v < 0.05 ? { hit: true } : { hit: false, beast: v < 0.15 }; }, unfix = () => { delete window.JW_FORCE; };
    const reset = () => { newGame(); closePanel(); S.ents = S.ents.filter(e => e.k !== 'mon'); };
    const goArea = (nm) => { const a = AREAS.find(a => a[0] === nm); for (let rr = 0; rr < 10; rr++) for (let dy = -rr; dy <= rr; dy++) for (let dx = -rr; dx <= rr; dx++) { const x = a[1] + dx, y = a[2] + dy; if (areaAt(x, y) === a && passable(x, y) && !OB[K(x, y)] && !entAt(x, y) && DIRS.every(([u, v]) => passable(x + u, y + v))) { P.x = x; P.y = y; return a; } } };
    const banners = () => [...document.querySelectorAll('#facban .fb')].map(e => e.textContent);

    // 1. 別處直接往 S.codex 推（地城刻痕、木牌、營碑的寫法）也有橫幅；loreAdd 不重複
    reset(); refreshHUD(); S.codex.push('c_kiln'); refreshHUD();
    ok(banners().some(t => t.includes('亂葬古窯')), '直接推 S.codex 沒有橫幅 ' + banners());
    ok(loreAdd('c_gods', '測試') && !loreAdd('c_gods') && S.codex.filter(c => c === 'c_gods').length === 1, 'loreAdd 不對');
    ok(banners().some(t => t.includes('十二生肖神')) && lastLog().includes('見聞錄新增「十二生肖神」'), 'loreAdd 沒橫幅或紀錄');
    // 換局：舊的那份不報
    reset(); refreshHUD(); const nb = banners().length; S.codex.push('c_rift'); newGame(); refreshHUD(); ok(banners().length === nb, '換局把上一局的見聞也報了');

    // 2. 閒談：白朮講到舊版第一句就記「血雨」；別句不記
    reset(); const bz = S.ents.find(e => e.def === 'np_baizhu'), d = DEF[bz.def], L0 = d.lines;
    d.lines = [jwNp(SHL_LORE.NPC.np_baizhu.chat[1])]; talkLine(bz); ok(!(S.codex || []).includes('c_bloodrain'), '第二句也記了');
    d.lines = [jwNp(SHL_LORE.NPC.np_baizhu.chat[0])]; talkLine(bz); ok((S.codex || []).includes('c_bloodrain'), '白朮第一句沒記血雨');
    d.lines = L0;

    // 3. J 面板：見聞錄頁、x／總數、沒記的寫？？？、五類
    const N = Object.keys(SHL_LORE.CODEX).length; ok(N >= 26 && SHL_LORE.CODEX.c_zz_camp,   // 節慶、說書又加了幾條
       '條目數不對 ' + N);
    facPanel(); const tabs = [...panelEl.querySelectorAll('.tabs .tab')].map(e => e.textContent); out.tabs = tabs.join(',');
    ok(tabs.includes(`見聞錄 1／${N}`) && tabs[tabs.length - 1] === '門派', '分頁不對 ' + out.tabs);
    panelEl.querySelectorAll('.tabs .tab')[tabs.indexOf(`見聞錄 1／${N}`)].click();
    const tx = panelEl.textContent; ok(['天裂', '勢力', '地理', '人物', '異象', '異獸'].every(c => tx.includes(c)) && panelEl.querySelectorAll('.jwcx .gc.dim').length === N - 1 && tx.includes('血雨'), '見聞錄頁內容不對');
    document.dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowRight', bubbles: true })); ok(panelEl.textContent.includes('門派') && !panelEl.querySelector('.jwcx'), '方向鍵換頁不對');
    closePanel(); facPanel('evt'); ok(panelEl.querySelector('.evst') || panelEl.textContent.includes('近來沒有大事'), '大事頁壞了'); closePanel();

    // 4. 探查：不能探的地方
    reset(); ok(jwWhy().includes('鎮'), '鎮裡也能探查');
    P.x = 83; P.y = 50; ok(!areaAt(P.x, P.y) ? jwWhy().includes('大路') : true, '大路上也能探查');
    // 赤石廢礦：照順序找到 支坑（新採集點）、坑壁炭字（見聞）、玄石（藏物）
    reset(); const A = goArea('赤石廢礦'); out.spot = jwSpot(); ok(out.spot === 'wild:赤石廢礦', '地點對不上 ' + out.spot);
    out.p0 = jwChance(out.spot); ok(Math.abs(out.p0 - clamp(0.55 + (attrVal('ling') - 10) * 0.04, 0.15, 0.95)) < 1e-9, '機率公式不對 ' + out.p0);
    const t0 = S.t, f0 = P.fat; fix(0.01); jwExplore(); unfix();
    out.t = S.t - t0; ok(out.t === 60 && P.fat > f0 && profLv('tanyou') + P.prof.tanyou.xp > 0, '探查的時間、疲累、探幽不對 ' + out.t);
    const pt = S.jw.pts[0]; ok(pt && OB[K(pt.x, pt.y)] === O.GN_CU && NODE_AT[K(pt.x, pt.y)] && canGather(K(pt.x, pt.y)) && areaAt(pt.x, pt.y) === A, '支坑沒變成能挖的赤銅點 ' + JSON.stringify(pt));
    ok(jwChance(out.spot) < out.p0, '找到一筆後機率沒降');
    fix(0.01); jwExplore(); unfix(); ok((S.codex || []).includes('c_fall'), '坑壁炭字沒記見聞');
    fix(0.01); jwExplore(); unfix(); const cc = S.jw.caches[0];
    ok(cc && OB[K(cc.x, cc.y)] === O.JW_CACHE && Math.max(Math.abs(cc.x - P.x), Math.abs(cc.y - P.y)) <= 3, '藏物沒擺在身邊 ' + JSON.stringify(cc));
    ok(objHint(K(cc.x, cc.y)).act === '打開', '藏物的提示不對');
    const xs = countItem('ore_xs'); interactObj(cc.x, cc.y); ok(countItem('ore_xs') === xs + 1 && !OB[K(cc.x, cc.y)] && !S.jw.caches.length, '藏物打不開');
    // 找完了：不花時間（第 50 批 B8）；還有東西沒找到時才會落空，落空一成五驚動野獸（擲 0.1：落空、驚動）
    const tE = S.t; jwExplore(); ok(S.t === tE && lastLog().includes('都找到了'), '找完了還花時間'); S.jw.found[out.spot] = 2;
    const m0 = S.ents.filter(e => e.k === 'mon').length; fix(0.1); jwExplore(); unfix();
    ok(SHL_LORE.MISS.some(t => lastLog().includes(t)) || S.ents.filter(e => e.k === 'mon').length > m0, '沒有落空');
    ok(S.ents.filter(e => e.k === 'mon' && !e.dead).length === m0 + 1, '落空沒驚動野獸');
    // 探幽 25 不驚動、50 只花半小時
    S.ents = S.ents.filter(e => e.k !== 'mon'); P.prof.tanyou.lv = 50; const t1 = S.t; fix(0.1); jwExplore(); unfix();
    ok(S.t - t1 === 30 && !S.ents.some(e => e.k === 'mon'), '探幽 50 不對 ' + (S.t - t1));
    // 存讀檔：探出的採集點還在地圖上
    save(); OB[K(pt.x, pt.y)] = 0; delete NODE_AT[K(pt.x, pt.y)]; ok(loadState(localStorage.getItem(SAVE_KEY)) && OB[K(pt.x, pt.y)] === O.GN_CU && NODE_AT[K(pt.x, pt.y)], '讀檔後支坑不見了');
    // 換局：上一局的東西從地圖上拿掉
    reset(); ok(OB[K(pt.x, pt.y)] !== O.GN_CU && !NODE_AT[K(pt.x, pt.y)], '換局後上一局的支坑還在');

    // 5. 其他四種結果：岔口的鴉羽記號（新地點）、藥林的毒藤、驛站草叢裡的人（遭遇）、獸徑的鹿徑（第二版本來就有）
    reset(); goArea('野徑岔口'); fix(0.01); jwExplore(); jwExplore(); unfix(); ok((S.codex || []).includes('c_gods') && S.facx && S.facx.nest, '岔口的鴉羽記號沒有打開鴉巢');
    reset(); goArea('枯骨獸徑'); fix(0.01); jwExplore(); unfix(); ok(JW_PING.length && lastLog().includes('鹿徑'), '鹿徑沒指出來');
    reset(); gotoMap('guandao', 70, 40); S.ents = S.ents.filter(e => e.k !== 'mon'); goArea('官道驛站'); out.gd = jwSpot();
    fix(0.01); jwExplore(); jwExplore(); jwExplore(); unfix();
    const dz = S.ents.find(e => e.k === 'mon' && e.mon === 'deserter'); out.dz = dz && JSON.stringify(dz.inv);
    ok((S.codex || []).includes('c_star') && dz && dz.inv.some(i => i.id === 'dogtag'), '驛站的遭遇不對 ' + out.gd + ' ' + out.dz);
    ok(S.jw.caches.length === 1 && S.jw.caches[0].m === 'guandao', '驛站的鹽包沒擺');
    gotoMap('wild', 83, 50); ok(!Object.keys(S.jw.caches).some(i => OB[K(S.jw.caches[i].x, S.jw.caches[i].y)] === O.JW_CACHE), '換到灰窯原還留著驛站的藏物');

    // 6. E 鍵與動作列
    reset(); goArea('青霧藥林'); const t2 = S.t; document.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyE', bubbles: true }));
    ok(S.t - t2 === 60, 'E 沒探查'); const t3 = S.t; document.querySelector('#bar [data-a="explore"]').click(); ok(S.t - t3 === 60, '動作列的探查沒反應');
    P.x = 83; P.y = 20; const t4 = S.t; document.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyE', bubbles: true })); ok(S.t === t4, '鎮裡按 E 也花了時間');
    // 7. 說明頁
    const hp = helpPages().find(x => x[0] === '見聞與探查'); ok(hp && HELP_CAT['見聞與探查'] === 1 && hp[1].includes('E 探查'), '說明頁不對');
    ok(helpPages().find(x => x[0] === '製作與術')[1].includes('嚐一口'), '製作與術沒補藥性');
    // 探幽在角色面板看得到（有熟練就列）
    P.prof.tanyou.lv = 12; charPanel(); out.char = [...panelEl.querySelectorAll('.tab')].map(e => e.textContent).join(',');
    for (let i = 0; i < 7 && !panelEl.textContent.includes('探幽'); i++) { const t = panelEl.querySelectorAll('.tab')[i]; if (t) t.click(); }
    ok(panelEl.textContent.includes('探幽'), '角色面板看不到探幽'); closePanel();
    return { out, fail };
  });
  console.log(JSON.stringify(r.out));
  // 截圖
  const shot = async (name, fn, w) => { await p.evaluate(fn); await p.waitForTimeout(w || 250); await p.screenshot({ path: SHOT + name + '.png' }); };
  await shot('codex', () => { newGame(); closePanel(); ['c_night', 'c_gods', 'c_kiln', 'c_bloodrain', 'c_zz_camp', 'c_bonepicker', 'c_star'].forEach(c => jwCx().push(c)); refreshHUD(); facPanel('codex'); });
  await shot('banner', () => { closePanel(); const a = AREAS.find(a => a[0] === '青霧藥林'); P.x = a[1]; P.y = a[2] + 1; loreAdd('c_mist', '測試'); refreshHUD(); }, 400);
  await shot('ring', () => { window.ACT_FAST = false; S.ents = S.ents.filter(e => e.k !== 'mon'); jwExplore(); }, 700);
  await p.waitForTimeout(1200);
  await shot('found', () => { window.ACT_FAST = true; ACT = null; document.querySelectorAll('#onmap .bub').forEach(e => e.remove()); window.JW_FORCE = { hit: true }; jwExplore(); jwExplore(); delete window.JW_FORCE; }, 500);
  console.log('ERRS', errs);
  if (r.fail.length || errs.length) { console.log('FAIL', r.fail); process.exitCode = 1; } else console.log('lore ok');
  await b.close();
})();
