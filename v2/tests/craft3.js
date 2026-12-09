// V2-JD 製藥補完：隱藏藥性（「？」、預覽說不準、煉過記下）、嚐一口、請教、方向提示、炸爐與修爐、安神、醃（醃缸隔日取）、舊存檔補欄位；截圖到 /tmp/v2jd/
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
    const find = (o, z) => { for (let k = 0; k < OB.length; k++) if (OB[k] === o && ZN[k] === z) return [k % MW, (k / MW) | 0]; };
    const TAB = find(O.TABLE, BIDX.hy_apoth);
    const reset = () => { newGame(); closePanel(); S.ents = S.ents.filter(e => e.k !== 'mon'); P.gold = 500; P.x = TAB[0]; P.y = TAB[1] + 1; };

    // 1. 隱藏藥性：第一種看得到；面板寫「？」；不是照會的方子原樣配就說不準
    reset(); ok(propsKnown('herb_zx').join() === 'zhixue' && propsHidden('herb_zx') === 1 && propsHidden('ginger') === 0, '開局認得的藥性不對');
    addItem('herb_zx', 4); addItem('leaf_qx', 2); craftPanel('yao', 'hy_apoth');
    ok([...panelEl.querySelectorAll('.opt')].some(e => e.textContent.includes('止血草') && e.textContent.includes('止血 2、？')), '材料沒寫「？」');
    PANEL.c.input = { herb_zx: 2 }; PANEL.c.lead = 'water'; PANEL.c.method = 'wen'; renderPanel();
    ok(panelEl.querySelector('.detail').dataset.out === 'pot_hp', '照方子原樣配也說不準');
    PANEL.c.input = { herb_zx: 2, leaf_qx: 1 }; renderPanel(); out.hid = panelEl.querySelector('.detail').textContent;
    ok(panelEl.querySelector('.detail').dataset.out === '?' && out.hid.includes('還說不準') && out.hid.includes('？') && !out.hid.includes('生肌'), '亂配沒說不準 ' + out.hid);
    // 煉過：起作用的性記下來（止血草的生肌當副性）
    PANEL.c.input = { herb_zx: 2 }; const n0 = S.log.length; PANEL.on.make.call(PANEL);
    ok(propsHidden('herb_zx') === 0 && S.log.slice(n0).some(l => l.t.includes('記下了：止血草的生肌')), '煉過沒記下藥性 ' + S.log.slice(n0).map(l => l.t).join('|'));
    closePanel();

    // 2. 嚐一口：耗一件、熟練 +1；毒 −5 命、迷睡 1 小時、煞侵蝕 +2；沒得嚐了不耗
    reset(); addItem('vine_du', 2); addItem('ghost_mush', 1); addItem('mafei', 1); addItem('bone_relic', 1);
    const x0 = P.prof.yao.xp; ok(craftTaste('vine_du') && countItem('vine_du') === 1 && propsKnown('vine_du').includes('ma') && P.prof.yao.xp > x0 && P.hp === 80, '嚐毒藤不對');
    ok(!craftTaste('vine_du') && countItem('vine_du') === 1, '認全了還能嚐');
    ok(craftTaste('ghost_mush') && P.hp === 75, '嚐到毒沒扣命 ' + P.hp);
    const t0 = S.t; ok(craftTaste('mafei') && S.t - t0 === 60, '嚐到迷沒睡一小時 ' + (S.t - t0));
    const c0 = P.corrupt || 0; ok(craftTaste('bone_relic') && P.corrupt === c0 + 2, '嚐到煞沒加侵蝕');
    // 面板裡的「嚐一口」按鈕
    addItem('mint', 2); craftPanel('yao', 'hy_apoth'); const tb = panelEl.querySelector('[data-act="taste"][data-arg="mint"]'); ok(tb, '面板沒有嚐一口'); tb.click();
    ok(propsHidden('mint') === 0 && countItem('mint') === 1 && panelEl.textContent.includes('你嚐了一口薄荷'), '面板嚐一口不對'); closePanel();

    // 3. 請教：藥鋪 3 兩說出一種；打烊不行
    reset(); addItem('yam', 1); const g0 = P.gold, cash0 = shopCash('hy_apoth'); craftPanel('yao', 'hy_apoth');
    panelEl.querySelector('[data-act="ask"]').click(); ok(P.gold === g0 - 3 && propsHidden('yam') === 0 && shopCash('hy_apoth') === cash0 + 3 && panelEl.textContent.includes('這東西還帶'), '請教不對');
    closePanel(); addItem('mint', 1); S.t += 14 * 60; ok(!craftTeach(craftNew('yao', 'hy_apoth')) && propsHidden('mint') === 1, '打烊也能請教');

    // 4. 方向提示：熟練 0／20／50 三種說法
    reset(); const res = craftCompute('yao', { herb_zx: 3 }, 'salt', 'wen'); out.res = res.main + ' ' + JSON.stringify(res.subs);
    const hs = [0, 20, 50].map(lv => { P.prof.yao.lv = lv; return yaoHint(res, { herb_zx: 3 }); }); out.hints = hs;
    ok(hs[0] === CK.yao.S.hint0 && hs[1].startsWith('這味道像是一張方子') && /這像是「.+」/.test(hs[2]), '方向提示不對 ' + hs.join('|'));
    // 自由配煉完會唸提示
    reset(); P.prof.yao.lv = 50; addItem('herb_zx', 3); addItem('salt', 1); let c = craftNew('yao', 'hy_apoth'); c.input = { herb_zx: 3 }; c.lead = 'salt'; c.method = 'wen';
    const n1 = S.log.length; window.CRAFT_BLAST = false; craftMake(c); delete window.CRAFT_BLAST; ok(S.log.slice(n1).some(l => /這像是「/.test(l.t)), '煉完沒有方向提示');

    // 5. 炸爐：毒與化毒都 ≥6、差 ≤2；材料全毀、受傷 8、店爐要賠 10 兩；行腳藥爐到藥鋪修 15 兩
    reset(); addItem('leech_gland', 2); addItem('vine_du', 3); c = craftNew('yao', 'hy_apoth'); c.input = { leech_gland: 2, vine_du: 3 }; c.lead = 'water';
    const pl = craftPlan(c); ok(pl.hot && !pl.why.length, '毒 8、化毒 8 沒算成會炸 ' + JSON.stringify(pl.res.raw));
    window.CRAFT_BLAST = true; const hp0 = P.hp, inv0 = P.inv.length; ok(!craftMake(c), '炸爐還回成功'); delete window.CRAFT_BLAST;
    ok(!countItem('leech_gland') && !countItem('vine_du') && P.hp === hp0 - 8 && S.jw.broken.hy_apoth && P.inv.length === inv0 - 2 && JW_BOOM, '炸爐的結果不對');
    ok(craftStation(craftNew('yao', 'hy_apoth')).why.includes('炸壞'), '炸壞了還能用');
    craftPanel('yao', 'hy_apoth'); const fx = panelEl.querySelector('[data-act="fix"]'); ok(fx && fx.textContent.includes('10'), '沒有賠爐的按鈕');
    const g1 = P.gold; fx.click(); ok(P.gold === g1 - 10 && !S.jw.broken.hy_apoth && !craftStation(PANEL.c).why, '賠爐不對'); closePanel();
    // 不熱的配法不炸
    addItem('leech_gland', 1); c = craftNew('yao', 'hy_apoth'); c.input = { leech_gland: 1 }; c.lead = 'water'; ok(!craftPlan(c).hot, '解毒丸也算會炸');
    // 營火：行腳藥爐炸了，帶去藥鋪修 15 兩
    reset(); S.jw.broken = { stove: 1 }; addItem('stove', 1); ok(craftStation(craftNew('yao', 'fire')).why.length > 0, '行腳藥爐炸壞了還能煉');
    craftPanel('yao', 'hy_apoth'); const fx2 = panelEl.querySelector('[data-act="fix"][data-arg="stove"]'); const g2 = P.gold; fx2.click(); ok(P.gold === g2 - 15 && !S.jw.broken.stove, '修行腳藥爐不對'); closePanel();

    // 6. 安神：夜交藤自由配出無名安神湯；每點侵蝕 −0.5、下次露宿疲累回復 +4%／點，睡過就用掉
    reset(); addItem('ye_vine', 2); c = craftNew('yao', 'hy_apoth'); c.input = { ye_vine: 2 }; c.lead = 'water'; ok(craftPlan(c).out === 'cf_an', '夜交藤配不出安神湯 ' + craftPlan(c).out);
    P.corrupt = 10; addItem('cf_an', 1); useItem(P.inv.findIndex(i => i.id === 'cf_an'));
    ok(P.restUp === 12 && P.corrupt === 9, '安神湯效果不對 ' + P.restUp + ' ' + P.corrupt);
    const a = AREAS.find(a => a[0] === '青霧藥林'); P.x = a[1]; P.y = a[2]; for (let rr = 0; rr < 8; rr++) { if (passable(P.x, P.y) && !OB[K(P.x, P.y)] && !campBan(P.x, P.y)) break; P.x++; }
    const rec0 = (() => { const u = P.restUp; P.restUp = 0; const v = sleepInfo().rec; P.restUp = u; return v; })();
    ok(Math.abs(sleepInfo().rec - rec0 * 1.12) < 1e-6, '安神沒加露宿回復');
    S.t = 22 * 60 + 1440; P.fat = 80; campSleep(); ok(!P.restUp, '睡過了安神還在');
    // 凝神丸也有安神
    ok(ITEMS.pill_ning.anshen > 0, '凝神丸沒有安神');

    // 7. 醃：客棧的灶、半小時、一次三份；醃缸當天取不到，隔日取
    reset(); const inn = find(O.FURNACE, BIDX.hy_inn); P.x = inn[0] + 1; P.y = inn[1] + 1; addItem('meat', 2);
    c = craftNew('peng', 'hy_inn'); ok(craftMethods(c).includes('yan'), '客棧的灶不能醃'); ok(!craftMethods(craftNew('peng', 'fire')).includes('yan'), '營火也能醃');
    c.input = { meat: 2 }; c.method = 'yan'; const pp = craftPlan(c); ok(!pp.why.length && pp.out === 'food_yan' && pp.n === 3 && pp.hours === 0.5, '醃的預覽不對 ' + JSON.stringify({ why: pp.why, out: pp.out, n: pp.n }));
    const t1 = S.t; ok(craftMake(c) && S.t - t1 === 30 && !countItem('food_yan') && S.jw.pk.length === 1, '醃了直接拿到或沒放進缸');
    const CR = JW_CROCK.hy_inn; ok(OB[K(CR[1], CR[2])] === O.JW_CROCK && OVAR[K(CR[1], CR[2])] === 1, '醃缸沒擺或看不出有東西');
    interactObj(CR[1], CR[2]); ok(!countItem('food_yan') && objHint(K(CR[1], CR[2])).st === '還在醃', '當天就取得到');
    S.t += 1440; interactObj(CR[1], CR[2]); ok(countItem('food_yan') === 3 && !S.jw.pk.length && OVAR[K(CR[1], CR[2])] === 0, '隔日取不到醃菜 ' + countItem('food_yan'));
    ok(ITEMS.food_yan.sat > 0, '醃菜不能吃');
    // 渡陰關的客棧也有醃缸
    gotoMap('guandao', 60, 40); const C2 = JW_CROCK.dy_inn; ok(OB[K(C2[1], C2[2])] === O.JW_CROCK, '渡陰關客棧沒有醃缸'); gotoMap('wild', 83, 50);

    // 8. 存讀檔：認得的藥性、壞掉的爐、醃缸的東西、安神都留著；舊存檔（沒有 P.know）有煉藥熟練的，會的方子的料當作認得
    reset(); propLearn('vine_du', 'ma'); S.jw.broken.hy_apoth = 1; S.jw.pk.push({ b: 'hy_inn', out: 'food_yan', n: 3, q: 'white', ready: 9 }); P.restUp = 8; save();
    ok(loadState(localStorage.getItem(SAVE_KEY)) && propsHidden('vine_du') === 0 && S.jw.broken.hy_apoth && S.jw.pk.length === 1 && P.restUp === 8, '存讀檔掉了');
    const sv = JSON.parse(localStorage.getItem(SAVE_KEY)); delete sv.player.know; delete sv.jw; sv.player.prof.yao = { lv: 5, xp: 0 }; localStorage.setItem(SAVE_KEY, JSON.stringify(sv));
    ok(loadState(localStorage.getItem(SAVE_KEY)) && propsHidden('herb_zx') === 0 && propsHidden('leech_gland') === 0 && propsHidden('mint') === 1, '舊存檔沒把煉過的料當作認得');
    return { out, fail };
  });
  console.log(JSON.stringify(r.out));
  // 截圖
  const shot = async (name, fn, w) => { await p.evaluate(fn); await p.waitForTimeout(w || 250); await p.screenshot({ path: SHOT + name + '.png' }); };
  await p.evaluate(() => { window.jwPrep = () => { newGame(); closePanel(); S.ents = S.ents.filter(e => e.k !== 'mon'); P.gold = 200; const t = (() => { for (let k = 0; k < OB.length; k++) if (OB[k] === O.TABLE && ZN[k] === BIDX.hy_apoth) return [k % MW, (k / MW) | 0]; })(); P.x = t[0] - 1; P.y = t[1] + 1;
    ['herb_zx', 'leaf_qx', 'vine_du', 'ye_vine', 'mush_stone', 'leech_gland', 'mint'].forEach(k => addItem(k, 3)); }; });
  await shot('craft_hidden', () => { jwPrep(); craftPanel('yao', 'hy_apoth'); PANEL.c.input = { herb_zx: 2, leaf_qx: 1 }; PANEL.c.lead = 'water'; renderPanel(); });
  await shot('craft_taste', () => { PANEL.on.taste.call(PANEL, 'leaf_qx'); renderPanel(); });
  await shot('craft_hint', () => { P.prof.yao.lv = 50; addItem('salt', 1); PANEL.c.input = { herb_zx: 3 }; PANEL.c.lead = 'salt'; PANEL.c.method = 'wen'; window.CRAFT_BLAST = false; PANEL.on.make.call(PANEL); delete window.CRAFT_BLAST; renderPanel(); });
  await shot('craft_hot', () => { PANEL.c.input = { leech_gland: 2, vine_du: 1 }; addItem('vine_du', 3); PANEL.c.input.vine_du = 3; PANEL.c.lead = 'water'; renderPanel(); });
  await shot('blast', () => { window.CRAFT_BLAST = true; PANEL.on.make.call(PANEL); delete window.CRAFT_BLAST; closePanel(); }, 150);
  await p.waitForTimeout(3500);
  await shot('stove_broken', () => { closePanel(); });
  await shot('crock', () => { closePanel(); P.x = 95; P.y = 15; addItem('meat', 2); const c = craftNew('peng', 'hy_inn'); c.input = { meat: 2 }; c.method = 'yan'; craftMake(c); P.x = 96; P.y = 15; userZoom = 2; resize(); }, 400);
  console.log('ERRS', errs);
  if (r.fail.length || errs.length) { console.log('FAIL', r.fail); process.exitCode = 1; } else console.log('craft3 ok');
  await b.close();
})();
