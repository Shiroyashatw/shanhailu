// V2-UC 小地圖、大地圖、狀態說明卡：node v2/tests/hud.js
const { chromium } = require('playwright');
const assert = require('assert');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; });   // 跑條立刻完成（act.js）
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '../index.html'));
  await p.waitForTimeout(500);
  await p.evaluate(() => { closePanel(); save = () => {}; newGame(); refreshHUD(); });

  // 0. 版面（V2-SH；PB 改）：狀態與技能列一組在下方中間、左上角只有資訊列；氣條一直在；生命・氣・飽食・精神四條在技能列上方；不壓訊息列與動作鈕；委託在右欄
  const lay = await p.evaluate(() => {
    const R = (el) => el.getBoundingClientRect(), hit = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
    const st = R($('status')), sk = R($('skills')), hp = R($('b-hp')), qi = R($('b-qi')), sat = R($('b-sat')), fat = R($('b-fat')), log = R($('log')), bar = R($('bar'));
    const topLeft = [...document.querySelectorAll('#app .card')].filter(el => el.offsetHeight && el.id !== 'info' && R(el).left < 300 && R(el).top < 200).map(el => el.id || el.className);
    return { mid: Math.abs((st.left + st.right) / 2 - innerWidth / 2) < 8 && innerHeight - st.bottom < 20, topLeft,
      qiOn: !!$('b-qi').offsetHeight && $('b-qi').classList.contains('off') && /還沒學術法/.test(statTip('qi')),
      bars: hp.bottom <= sk.top && qi.bottom <= sk.top && hp.right <= qi.left && hp.left >= sk.left - 1 && qi.right <= sk.right + 1 && sk.top - sat.bottom < 10,
      gauges: sat.top >= hp.bottom && fat.top >= qi.bottom && sat.bottom <= sk.top && fat.bottom <= sk.top && Math.abs(sat.top - fat.top) < 1,
      apart: !hit(st, log) && !hit(st, bar), hpWho: statTip('hp').includes(P.name) };
  });
  assert.deepStrictEqual(lay, { mid: true, topLeft: [], qiOn: true, bars: true, gauges: true, apart: true, hpWho: true }, '版面不對 ' + JSON.stringify(lay));
  // 0b. 位置是量出來的（V2-UG）：1024–1920 寬都不壓訊息欄（塞滿）與動作鈕，條上的數字實際至少 11px；氣快見底會變樣
  for (const w of [1024, 1100, 1180, 1440, 1920]) {
    await p.setViewportSize({ width: w, height: 800 });
    const r = await p.evaluate(() => {
      for (let i = 0; i < 9; i++) S.log.push({ t: '塞滿訊息欄的一行字，長到會換行的那種，路上有人在說話。', c: '' }); UI.log(); refreshHUD();
      const R = (el) => el.getBoundingClientRect(), hit = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom, st = R($('status'));
      const fs = parseFloat(getComputedStyle(document.querySelector('#b-hp .n')).fontSize) * st.width / $('status').offsetWidth;
      return { apart: !hit(st, R($('log'))) && !hit(st, R($('bar'))) && st.left >= 0 && st.bottom <= innerHeight, big: fs >= 11 || fs };
    });
    assert.deepStrictEqual(r, { apart: true, big: true }, w + ' 寬版面不對 ' + JSON.stringify(r));
  }
  await p.setViewportSize({ width: 1280, height: 800 });
  const qlow = await p.evaluate(() => { const sp = P.spells; P.spells = [Object.keys(SP).find(id => SP[id].school === 'zhou')]; P.qi = 1; refreshHUD(); const c = $('b-qi').className; P.spells = sp; refreshHUD(); return c; });
  assert.ok(/vlo/.test(qlow), '氣見底沒變樣 ' + qlow);
  const qlay = await p.evaluate(() => {
    window.GUIDE_FORCE = 1; for (const q of S.quests.filter(q => q.status === 'open').slice(0, 2)) questTake(q); closePanel(); refreshHUD();
    const R = (el) => el.getBoundingClientRect(), q = R($('qhud')), c = R($('clock')), g = $('gnow'), gr = R(g);
    const r = { shown: !!$('qhud').offsetHeight && /委託/.test($('qhud').textContent), right: innerWidth - q.right < 20 && q.top >= c.bottom, gnow: !g.hidden && (q.top >= gr.bottom || gr.top >= q.bottom) };
    window.GUIDE_FORCE = 0; for (const x of S.quests) if (x.status === 'active') questDrop(x); refreshHUD(); return r;
  });
  assert.deepStrictEqual(qlay, { shown: true, right: true, gnow: true }, '委託不在右欄 ' + JSON.stringify(qlay));

  // 1. 小地圖約 136×96；M 開大地圖、再按 M 關；Esc 也關；點小地圖也開
  const mini = await p.evaluate(() => { const r = $('mini').getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; });
  assert.deepStrictEqual(mini, [136, 96], '小地圖尺寸 ' + mini);
  const bigOpen = () => p.evaluate(() => { const im = panelEl.querySelector('img.bigmap'); return !!PANEL && !modal.hidden && !!im && im.naturalWidth >= 400; });
  await p.keyboard.press('KeyM'); await p.waitForTimeout(100);
  assert.ok(await bigOpen(), 'M 沒打開大地圖');
  const labels = await p.evaluate(() => panelEl.textContent);
  await p.keyboard.press('KeyM'); await p.waitForTimeout(50);
  assert.ok(await p.evaluate(() => !PANEL), '再按 M 沒關掉');
  await p.keyboard.press('KeyM'); await p.keyboard.press('Escape'); await p.waitForTimeout(50);
  assert.ok(await p.evaluate(() => !PANEL), 'Esc 沒關掉');
  await p.click('#mini'); await p.waitForTimeout(100);
  assert.ok(await bigOpen(), '點小地圖沒打開大地圖');
  await p.keyboard.press('Escape');

  // 2. 把每一種狀態都弄出來，狀態卡上每個牌子與數值條移上去都要有說明卡
  const keys = await p.evaluate(() => {
    const day0 = (() => { for (let d = 1; d < 400; d++) if (festOf(d * 1440 + 720)) return d; })();
    S.t = day0 * 1440 + 720; S.tide = { start: day(), end: day() + 1, next: 0 };
    P.spells = [Object.keys(SP).find(id => SP[id].school === 'zhou')]; P.qi = 3;
    P.wanted = 2; lawSt().w = 25; P.stance = 1; P.shadow = 20;
    P.sat = 10; P.fat = 90; P.cold = 50;
    const heavy = Object.keys(ITEMS).sort((a, c) => (ITEMS[c].w || 0) - (ITEMS[a].w || 0))[0]; P.inv.push({ id: heavy, n: Math.ceil(carryCap() * 1.2 / ITEMS[heavy].w) });
    const dog = S.ents.find(e => e.def === 'dog'); dog.follow = 1;
    for (const id of SICK_IDS) sickGive(id, 'cold');
    P.x = 84; P.y = 50; S.fires = [{ x: 85, y: 50, until: S.t + 120 }];
    P.bleed = 3; P.poison = 2; P.shield = { v: 6, beats: 3 }; P.defend = 1;
    const wpn = Object.keys(ITEMS).find(id => ITEMS[id].slot === 'main' && !ITEMS[id].req); P.inv.push({ id: wpn, n: 1 }); P.eq.main = wpn; P.oil = { w: wpn, n: 2 };
    P.curse = { bk: 50, lend: { v: 5, until: S.t + 90 } }; P.light = S.t + 60;
    P.lights = { lantern: { until: S.t + 100, add: 1 }, torch: { until: S.t + 50, add: 1 } };
    refreshHUD();
    const R = (el) => el.getBoundingClientRect(), hit = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
    if (hit(R($('status')), R($('log'))) || hit(R($('status')), R($('bar'))) || R($('tags')).bottom > R($('b-hp')).top) return ['牌子多了壓到別人'];   // 牌子多了往上長
    return Array.from(document.querySelectorAll('#status [data-tip], #info [data-tip]')).map(el => el.dataset.tip);
  });
  const need = ['hp', 'qi', 'sat', 'fat', 'wanted', 'stance', 'shadow', 'stage:cold', 'load', 'fire', 'bleed', 'poison', 'shield', 'oil', 'defend', 'bk', 'lend', 'glow', 'light:lantern', 'light:torch', 'fest', 'tide']
    .concat(['fenghan', 'fuji', 'zhang', 'nong', 're', 'zhoushang'].map(id => 'sick:' + id));
  for (const k of need) assert.ok(keys.includes(k), '狀態卡上沒有 ' + k + '：' + keys.join(' '));
  assert.ok(keys.some(k => k.startsWith('pal:')), '沒有同伴的牌子');
  const tags = await p.evaluate(() => Array.from(document.querySelectorAll('#tags .tag, #info .fest')).filter(el => !el.dataset.tip).map(el => el.textContent));
  assert.deepStrictEqual(tags, [], '有牌子沒掛說明');
  const bad = [];
  for (const k of keys) {
    if (k.startsWith('seg:')) continue;   // 縮成圖示的段（hud2.js infoIco）：提示框只放被縮掉的字，沒有影響、解除
    await p.hover(`[data-tip="${k}"]`); await p.waitForTimeout(20);
    const t = await p.evaluate(() => { const el = $('stip'); return el.style.display !== 'none' ? el.innerText : ''; });
    if (!t || t.length < 20 || !t.includes('影響') || !t.includes('解除') || /undefined|NaN|\{/.test(t)) bad.push(k + '：' + JSON.stringify(t));
  }
  assert.deepStrictEqual(bad, [], '說明卡內容不對');
  // 吟唱會被遊戲迴圈往下跑（順便清掉防禦），單獨驗
  // 牌子每一步都重畫，真的把滑鼠移過去會追不上：同一拍裡送事件
  const ch = await p.evaluate(() => { P._chant = { id: P.spells[0], left: 400, all: 600, qi: 2 }; refreshHUD();
    document.querySelector('[data-tip="chant"]').dispatchEvent(new PointerEvent('pointerover', { bubbles: true })); return $('stip').innerText; }); assert.ok(ch.includes('吟唱') && ch.includes('解除'), '吟唱沒有說明 ' + ch);
  await p.evaluate(() => { P._chant = null; P.bleed = 3; refreshHUD(); });
  // 說明卡跟著狀態走：過一回合數字換了，牌子沒了就收起來
  await p.hover('[data-tip="bleed"]');
  const live = await p.evaluate(() => { const a = $('stip').innerText; P.bleed = 1; refreshHUD(); const b2 = $('stip').innerText; P.bleed = 0; refreshHUD(); return [a.includes('還有 3 息'), b2.includes('還有 1 息'), $('stip').style.display === 'none']; });
  assert.deepStrictEqual(live, [true, true, true], '說明卡沒跟著更新');
  // 說明卡的每小時速率跟身體結算同一支：醒著過一小時，飽食、疲累實際變的量等於說明寫的速率
  const rate = await p.evaluate(() => { P.sat = 80; P.fat = 20; P.cold = 0; P.sick.cur = {}; P.wanted = 0; lawSt().w = 0;   // 前面塞的病會在這一小時裡變重；通緝著，南門巡路的差役會過來抓人
    const a = [satPerH(), fatPerH()], s0 = P.sat, f0 = P.fat, t0 = S.t; passTime(60, { safe: 1 }); const h = (S.t - t0) / 60;   // 有東西靠近會提早停（獸潮的牌子還掛著），照實際過的時間算
    return [a, [(s0 - P.sat) / h, (P.fat - f0) / h]]; });
  assert.ok(Math.abs(rate[0][0] - rate[1][0]) < 1e-6 && Math.abs(rate[0][1] - rate[1][1]) < 1e-6, '說明的速率跟實際不同 ' + JSON.stringify(rate));
  // 地城裡的照明牌
  const dark = await p.evaluate(() => { P.x = GY_MOUTH[0]; P.y = GY_MOUTH[1]; P.lights = {}; P.light = 0; dunEnter(); closePanel(); refreshHUD(); return !!document.querySelector('#tags [data-tip="dark"]') && statTip('dark').includes('視野'); });
  assert.ok(dark, '地城裡沒有照明牌的說明');
  await p.keyboard.press('KeyM'); await p.waitForTimeout(100);
  assert.ok(await bigOpen() || await p.evaluate(() => !!panelEl.querySelector('img.bigmap')), '地城裡打不開地圖');
  console.log(JSON.stringify({ mini, keys: keys.length, labels: labels.slice(0, 60) }));
  assert.deepStrictEqual(errs, []);
  console.log('hud ok');
  await b.close();
})().catch(e => { console.error(e.message); process.exit(1); });
