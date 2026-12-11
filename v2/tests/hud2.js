// PB 抬頭資訊重排：左上資訊列、右上只剩地名與小地圖、飽食・精神長條、右下圖示鈕、提示框不擠成直條不出界。
// 用法：node v2/tests/hud2.js [截圖資料夾]
const { chromium } = require('playwright');
const assert = require('assert');
const DIR = process.argv[2];
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '../index.html'));
  await p.waitForTimeout(500);
  const ev = (fn, a) => p.evaluate(fn, a);
  const shot = async (n) => { if (DIR) { await p.waitForTimeout(150); await p.screenshot({ path: `${DIR}/${n}.png` }); } };
  await ev(() => {
    closePanel(); save = () => {}; newGame(); closePanel(); refreshHUD();
    window.RB = (el) => el.getBoundingClientRect();
    window.hitB = (a, c) => a.left < c.right && c.left < a.right && a.top < c.bottom && c.top < a.bottom;
    window.atB = (s, d, h) => (s * 30 + d - 1) * 1440 + Math.round(h * 60);
    window.goB = (m, x, y) => { if (mapId() !== m) gotoMap(m, x, y); P.x = x; P.y = y; draw(performance.now()); };
    window.segs = () => [...document.querySelectorAll('#info .seg')].map(s => s.className.replace('seg ', '') + (s.querySelector('.hi') || (s.classList.contains('w') && wxNow() === 'clear') ? '' : '!noicon'));
  });

  // 1. 平常日：左上一條、一列；時刻・天氣・風・日期四段都有圖示；右上只剩地名與小地圖
  const r1 = await ev(() => {
    S.t = atB(0, 11, 8); refreshHUD();
    const i = RB($('info')), c = $('clock');
    return { segs: segs().slice(0, 4), oneRow: i.height <= 32 && i.height >= 26 && i.left < 20 && i.top < 20,
      clock: [...c.children].filter(e => e.offsetHeight && e.id !== 'minilab').map(e => e.id), time: /白天 08:00/.test($('c-time').textContent) };
  });
  assert.deepStrictEqual(r1, { segs: ['t', 'w', 'wxw l' + (await ev(() => SHL_TIME.windAt(S.t).level)), 'd'], oneRow: true, clock: ['c-place', 'mini', 'c-exits'], time: true }, '平常日資訊列不對 ' + JSON.stringify(r1));
  await shot('day');

  // 2. 獸潮＋明天有事：大事紅、明天黃；一列放不下時後面的段只剩圖示，不換行；縮掉的段提示框照樣有字
  const r2 = await ev(() => {
    goB('zhenxi', 60, 40); S.t = atB(0, 11, 10); S.tide = { start: day(), end: day() + 1, next: 0 }; refreshHUD();
    const ev1 = document.querySelector('#info .seg.tide'), nx = document.querySelector('#info .seg.nx'), i = RB($('info'));
    return { tide: !!ev1 && getComputedStyle(ev1).color, nx: !!nx && /明天是/.test(nx.textContent) && getComputedStyle(nx).color, h: i.height, w: i.width,
      date: $('c-date').textContent, fit: $('info').scrollWidth <= $('info').clientWidth + 1 };
  });
  assert.ok(r2.tide === 'rgb(255, 106, 85)' && /^rgb\((2[0-5]\d), (1[89]\d|2\d\d), ([0-9]{1,2}|1[01]\d)\)$/.test(r2.nx) && r2.h <= 32 && r2.fit && r2.w <= 562, '獸潮＋明天的資訊列不對 ' + JSON.stringify(r2));
  await shot('tide_tomorrow');
  const r2b = await ev(() => { FEST_EXTRA.push({ id: 'pb_x', n: '一個名字非常非常長的測試節慶', where: '某處', map: 'zhenxi', at: [0, 12], days: 1, night: false }); refreshHUD();
    const ico = [...document.querySelectorAll('#info .seg.ico')], i = RB($('info'));
    return { n: ico.length, h: i.height, fit: $('info').scrollWidth <= $('info').clientWidth + 1, tips: ico.map(s => s.dataset.tip && !!statTip(s.dataset.tip)), keep: !document.querySelector('#info .seg.t.ico, #info .seg.d.ico') }; });
  assert.ok(r2b.n >= 1 && r2b.h <= 32 && r2b.fit && r2b.keep && r2b.tips.every(Boolean), '放不下時沒縮成圖示 ' + JSON.stringify(r2b));
  await ev(() => { FEST_EXTRA.pop(); refreshHUD(); });
  await shot('tide_tomorrow_long');
  // 3. 資訊列的提示框：在列的下面、不出畫面
  const tipOk = async (sel) => { await p.hover(sel); await p.waitForTimeout(30); return ev(() => { const t = $('stip'), r = RB(t); return t.style.display !== 'none' && r.width >= 219 && r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight ? 'ok' : JSON.stringify([t.style.display, r.left, r.top, r.width, r.height]); }); };
  assert.strictEqual(await tipOk('#info .seg.tide'), 'ok', '資訊列提示框');
  assert.ok(await ev(() => RB($('stip')).top >= RB($('info')).bottom), '資訊列提示框沒在列下面');
  await shot('tip_info');
  await ev(() => { S.tide = { start: 0, end: 0, next: 0 }; goB('wild', 84, 50); refreshHUD(); });

  // 4. 教學中、坐牢中：左上的框在資訊列下面，不互相蓋
  const r4 = await ev(() => { newGame({ tut: 1 }); closePanel(); refreshHUD(); const t = $('tutbox');
    return { shown: !t.hidden && !!t.offsetHeight, apart: !hitB(RB(t), RB($('info'))) && RB(t).top >= RB($('info')).bottom }; });
  assert.deepStrictEqual(r4, { shown: true, apart: true }, '教學框壓到資訊列');
  await shot('tutorial');
  const r5 = await ev(() => { newGame(); closePanel(); headClose(); S.t = 3 * 1440 + 600; P.law = null; const s = lawSt(); s.w = 23; s.charges = ['steal']; P.wanted = tierRaw(s.w, false); lawArrest({}); UI.refresh();
    const j = $('jailbox'); return { shown: !j.hidden && !!j.offsetHeight, apart: !hitB(RB(j), RB($('info'))) }; });
  assert.deepStrictEqual(r5, { shown: true, apart: true }, '牢房框壓到資訊列');
  await shot('jail');

  // 5. 四條長條：生命・氣・飽食・精神；餓、累到有後果的那一檔變色、會閃；條上寫檔名；舊的小量表沒了
  const r6 = await ev(() => { newGame(); closePanel(); P.sat = 80; P.fat = 10; refreshHUD(); feelClasses();
    const ids = [...document.querySelectorAll('#status .sh-hq .bar')].map(e => e.id), sat = RB($('b-sat')), fat = RB($('b-fat')), hp = RB($('b-hp')), sk = RB($('skills'));
    const col0 = (id) => getComputedStyle($(id).querySelector("b")).backgroundImage; const fat0 = $('b-fat').querySelector('b').style.width;
    P.sat = 10; P.fat = 100; refreshHUD(); feelClasses(); window.pbCol = [col0("b-sat"), col0("b-fat")];
    const an = (id) => getComputedStyle($(id).querySelector('i')).animationName, col = (id) => getComputedStyle($(id).querySelector('b')).backgroundImage;
    return { ids, under: sat.top >= hp.bottom && fat.top >= hp.bottom && sat.bottom <= sk.top && sat.height < hp.height, fat0,
      txt: [$('b-sat').textContent, $('b-fat').textContent], anim: [an('b-sat'), an('b-fat')], red: /181, 54, 45/.test(col('b-sat')) && /181, 54, 45/.test(col('b-fat')),
      small: document.querySelectorAll('#status .bar.sm, #tags [data-tip="stage:food"], #tags [data-tip="stage:fat"]').length,
      tip: [statTip('sat'), statTip('fat')].map(t => /影響/.test(t) && /(飢餓|力竭)/.test(t)), fatTip: /精神 0\/100/.test(statTip('fat')),
      apart: !hitB(RB($('status')), RB($('log'))) && !hitB(RB($('status')), RB($('bar'))) };
  });
  assert.deepStrictEqual(r6, { ids: ['b-hp', 'b-qi', 'b-sat', 'b-fat'], under: true, fat0: '90%', txt: ['飽食10・飢餓', '精神0・力竭'], anim: ['barOut', 'barOut'], red: true, small: 0, tip: [true, true], fatTip: true, apart: true }, '飽食、精神條不對 ' + JSON.stringify(r6));
  await shot('hungry_tired');
  const r6b = await ev(() => { P.sat = 25; P.fat = 85; refreshHUD(); feelClasses(); return [getComputedStyle($('b-sat').querySelector('i')).animationName, $('b-fat').textContent]; });
  assert.deepStrictEqual(r6b, ['barWarn', '精神15・疲憊'], '留意那一檔沒變樣 ' + r6b);
  await ev(() => { P.sat = 80; P.fat = 10; refreshHUD(); feelClasses(); });

  // 6. 右下一排圖示鈕：每顆有圖示、按鍵字、提示框；沒有撿取、互動鈕；一排；不壓訊息框與下方那一組
  const r7 = await ev(() => { const bs = [...document.querySelectorAll('#bar button')].filter(e => e.offsetHeight);
    return { a: bs.map(e => e.dataset.a), img: bs.every(e => e.querySelector('img') && e.querySelector('kbd')), row: new Set(bs.map(e => Math.round(RB(e).top))).size,
      size: bs.every(e => RB(e).width >= 36 && RB(e).width <= 40), tips: bs.map(e => { const t = statTip(e.dataset.tip); return !!t && !/undefined/.test(t); }),
      inv: /背包（I）/.test(statTip('btn:inv')), noPick: !document.querySelector('#bar [data-a="pick"], #bar [data-a="use"]'), apart: !hitB(RB($('bar')), RB($('log'))) && !hitB(RB($('bar')), RB($('status'))) }; });
  assert.deepStrictEqual(r7, { a: ['inv', 'char', 'help', 'wait', 'rest', 'explore', 'stance'], img: true, row: 1, size: true, tips: Array(7).fill(true), inv: true, noPick: true, apart: true }, '圖示鈕不對 ' + JSON.stringify(r7));
  for (const a of r7.a) { assert.strictEqual(await tipOk(`#bar [data-a="${a}"]`), 'ok', a + ' 的提示框'); await shot('tip_btn_' + a); }
  // 點鈕照舊：背包、角色打開面板；鍵盤也照舊
  assert.ok(await ev(() => { document.querySelector('#bar [data-a="inv"]').click(); const o = !!PANEL; closePanel(); return o; }), '點背包鈕沒開面板');
  await p.mouse.move(640, 300); await p.keyboard.press('KeyI'); await p.waitForTimeout(50);
  assert.ok(await ev(() => { const o = !!PANEL; closePanel(); return o; }), 'I 沒開背包');
  await p.keyboard.press('KeyQ'); await p.waitForTimeout(50);
  assert.ok(await ev(() => { const o = P.stance && $('a-stance').classList.contains('on'); toggleStance(); return o; }), 'Q 動武時鈕沒變紅');
  // 情境鈕：被通緝時「自首」排最左、另上色；騎馬時「下馬」也是圖示
  const r8 = await ev(() => { P.wanted = 2; lawSt().w = 25; refreshHUD(); const bs = [...document.querySelectorAll('#bar button')].filter(e => e.offsetHeight);
    const y = $('a-yield'); return { first: bs[0] === y, img: !!y.querySelector('img'), bg: getComputedStyle(y).backgroundColor, tip: /自首/.test(statTip('btn:yield')) }; });
  assert.deepStrictEqual(r8, { first: true, img: true, bg: 'rgb(122, 31, 25)', tip: true }, '自首鈕不對 ' + JSON.stringify(r8));
  await shot('wanted');
  await ev(() => { P.wanted = 0; lawSt().w = 0; refreshHUD(); });
  // 撿取沒有鈕之後，腳下有東西照樣在提示列寫「G 撿起」
  const pk = await ev(() => { const id = Object.keys(ITEMS).find(k => ITEMS[k].t === 'food'); addItem(id, 1); dropItem(P.inv.findIndex(it => it.id === id)); hintBar(); return $('hintbar').textContent; }).catch(e => 'ERR ' + e.message);
  assert.ok(/撿起/.test(pk), '腳下有東西沒提示撿起 ' + pk);

  // 7. 提示框：右上小地圖旁的「眼下 ?」不擠成直條（最小 220 寬、在畫面裡）；左下訊息框附近的牌子也一樣
  const tk = await ev(() => { window.GUIDE_FORCE = 1; refreshHUD(); const el = document.querySelector('#gnow [data-tip="trk"]'); return !!el; });
  if (tk) {
    assert.strictEqual(await tipOk('#gnow [data-tip="trk"]'), 'ok', '眼下的提示框');
    const col = await ev(() => { const d = $('stip').querySelector('div'); return d ? RB(d).width : 0; });
    assert.ok(await ev(() => Math.abs(RB($('stip')).top - RB(document.querySelector('#gnow [data-tip="trk"]')).top) < 40), '眼下的提示框沒貼著「？」');
    assert.ok(col >= 180, '「打勾才指路」還是擠成一欄 ' + col);
    await shot('tip_trk');
  } else console.log('（眼下沒出現，略過「打勾才指路」）');
  await ev(() => { window.GUIDE_FORCE = 0; refreshHUD(); });
  assert.strictEqual(await tipOk('#b-hp'), 'ok', '生命條的提示框');
  assert.strictEqual(await tipOk('#b-sat'), 'ok', '飽食條的提示框');

  // 8. 窄一點的視窗：資訊列一列、圖示鈕一排、不壓訊息框
  for (const w of [1024, 1440]) {
    await p.setViewportSize({ width: w, height: 800 });
    const r = await ev(() => { refreshHUD(); return RB($('info')).height <= 32 && !hitB(RB($('bar')), RB($('log'))) && !hitB(RB($('status')), RB($('bar'))) && !hitB(RB($('info')), RB($('clock'))); });
    assert.ok(r, w + ' 寬版面不對');
  }
  assert.deepStrictEqual(errs, []);
  console.log('hud2 ok');
  await b.close();
})().catch(e => { console.error(e.message); process.exit(1); });
