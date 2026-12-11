// 第 37 批 7D 常駐畫面：訊息列（合併 ×2、一次很多行只留要緊的三行、背景的不洗版、不切半行）、橫幅不重複、
// 沒名字的路人不掛名牌、空的技能列有提示、頭一回見到的圓鈕帶字、提示列寫出做什麼。
// 用法：node v2/tests/hudlog.js [截圖資料夾]
const { chromium } = require('playwright');
const assert = require('assert');
const DIR = process.argv[2];
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; window.CHAT_OFF = 1; });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '../index.html'));
  await p.waitForTimeout(500);
  const ev = (fn, a) => p.evaluate(fn, a);
  const shot = async (n) => { if (DIR) { await p.waitForTimeout(150); await p.screenshot({ path: `${DIR}/${n}.png` }); } };
  await ev(() => { closePanel(); save = () => {}; newGame(); closePanel(); S.ents = S.ents.filter(e => e.k !== 'mon'); refreshHUD(); });
  const rows = () => ev(() => [...logEl.children].map(e => e.className + '|' + e.textContent));

  // 1. 連續一樣的合併成一行「×3」；S.log 照樣三條
  await ev(() => { S.log.length = 0; log('甲。'); });
  await ev(() => log('水太深，過不去。')); await ev(() => log('水太深，過不去。')); await ev(() => log('水太深，過不去。'));
  let r = await rows();
  assert.deepStrictEqual(r.slice(-2), ['|甲。', '|水太深，過不去。×3'], '連續一樣的沒合併 ' + JSON.stringify(r));
  assert.strictEqual(await ev(() => S.log.length), 4);

  // 2. 一次進來五行：只留最要緊的三行，另有一行說還有幾行；展開（L）看得到全部
  await ev(() => { log('一般一。'); log('一般二。'); log('受傷了。', 'bad'); log('一般三。', 'sys'); log('拿到了。', 'good'); });
  r = await rows();
  assert.deepStrictEqual(r.slice(-4), ['more|（這一下還有 2 行，按 L 看紀錄）', 'bad|受傷了。', 'sys|一般三。', 'good|拿到了。'], '一次很多行沒挑要緊的 ' + JSON.stringify(r));
  await ev(() => { logEl.classList.add('open'); UI.log(); });
  assert.ok((await rows()).some(x => x === '|一般一。'), '展開的紀錄少了行');
  await ev(() => { logEl.classList.remove('open'); UI.log(); });

  // 3. 背景的（撞到擺設的說明）：最新一行時看得到，下一行進來就收掉；撞擺設的說明是背景
  await ev(() => log('桌上有幾道刀痕。', 'bg'));
  assert.ok((await rows()).pop() === 'bg|桌上有幾道刀痕。', '背景的最新一行沒出現');
  await ev(() => log('往前走。'));
  assert.ok(!(await rows()).some(x => /刀痕/.test(x)), '背景的沒收掉');
  const bump = await ev(() => {
    for (let y = 1; y < MH - 1; y++) for (let x = 1; x < MW - 1; x++) {
      const o = OB[K(x, y)]; if (o !== O.WIN_H && o !== O.WIN_S) continue;
      for (const [dx, dy] of DIRS) { const px = x - dx, py = y - dy; if (inb(px, py) && passable(px, py) && !entAt(px, py)) { P.x = px; P.y = py; objBump(x, y); return S.log[S.log.length - 1]; } }
    }
    return null;
  });
  assert.ok(bump && bump.c === 'bg' && /窗戶/.test(bump.t), '撞窗戶的說明不是背景 ' + JSON.stringify(bump));

  // 4. 放不下的舊行整行拿掉：最上面那一行完整在框裡
  await ev(() => { for (let i = 0; i < 8; i++) log('很長的一句話，'.repeat(6) + i + '。'); });
  const clip = await ev(() => { const a = logEl.getBoundingClientRect(), f = logEl.firstElementChild.getBoundingClientRect(); return f.top >= a.top; });
  assert.ok(clip, '訊息列最上面那行被切了半行');
  await shot('log');

  // 5. 橫幅：同一句還掛著就不再出；進鎮的城況只留最新一條
  const ban = await ev(() => { facBanner('一生走過的路・測試', 'mile'); facBanner('一生走過的路・測試', 'mile'); facBanner('甲鎮・平常', 'town'); facBanner('乙鎮・熱鬧', 'town');
    return [...$('facban').children].map(e => e.textContent); });
  assert.deepStrictEqual(ban, ['一生走過的路・測試', '乙鎮・熱鬧'], '橫幅重複 ' + JSON.stringify(ban));

  // 6. 名牌：叫不出名字的路人平常不掛，面前的、Alt 才掛；有名字的照掛
  const tg = await ev(() => {
    const pass = S.ents.find(e => e.k === 'npc' && seeNameless(e)); if (!pass) return 'no';
    P.x = pass.x; P.y = pass.y + 1; while (!passable(P.x, P.y) || entAt(P.x, P.y)) P.y++; P.face = [1, 0]; seeSet(1);
    const has = () => { draw(performance.now()); return tagList().includes(pass); };
    const off = has(); P.face = [0, -1]; P.y = pass.y + 1; const front = passable(P.x, P.y) && !entAt(P.x, P.y) ? has() : true;
    P.face = [1, 0]; SEE_ALL = true; const alt = has(); SEE_ALL = false;
    return { off, front, alt, named: tagList().some(e => !seeNameless(e) && e.k === 'npc') };
  });
  assert.deepStrictEqual(tg, { off: false, front: true, alt: true, named: true }, '路人的名牌規則 ' + JSON.stringify(tg));

  // 7. 空的技能列有一行提示；放了東西就沒有；空格滑過去有說明
  const bar = await ev(() => { P.bar = []; refreshHUD(); const a = !!document.querySelector('#skills .sk-hint'); addItem('bread', 1); P.bar = ['bread']; refreshHUD();
    return { a, b: !!document.querySelector('#skills .sk-hint'), tip: /空格/.test(tipFor(3)) }; });
  assert.deepStrictEqual(bar, { a: true, b: false, tip: true }, '技能列提示 ' + JSON.stringify(bar));

  // 8. 頭上的圓鈕：頭一回見到的直接帶字，收起來再開就不帶
  const hb = await ev(() => {
    S.flags.hbSeen = {}; const e = S.ents.find(q => q.k === 'npc' && !seeNameless(q) && !DEF[q.def].guard && q.st !== 's');
    for (const [dx, dy] of DIRS) if (passable(e.x + dx, e.y + dy) && !entAt(e.x + dx, e.y + dy)) { P.x = e.x + dx; P.y = e.y + dy; break; }
    UI.interact(e); const n1 = hmEl.querySelectorAll('.hb.new').length; headClose(); UI.interact(e); const n2 = hmEl.querySelectorAll('.hb.new').length; headClose();
    return { n1: n1 > 0, n2 };
  });
  assert.deepStrictEqual(hb, { n1: true, n2: 0 }, '圓鈕頭一回沒帶字 ' + JSON.stringify(hb));

  // 9. 提示列：做不了的也寫做什麼
  const hint = await ev(() => { const t = { how: '撞上去', act: '撿柴', t: '', st: '', off: true, need: NEED_FOE }; const o0 = objHint; objHint = () => t;
    const k = DIRS.map(([dx, dy]) => [P.x + dx, P.y + dy]).find(([x, y]) => OB[K(x, y)] && !entAt(x, y)); let s = '';
    if (k) s = hintText(); objHint = o0; return k ? s : 'skip'; });
  assert.ok(hint === 'skip' || /（撿柴：/.test(hint), '提示列沒寫做什麼 ' + hint);

  // 10. 右欄的委託與心事：指上去看得到誰給的、去哪、做什麼、給什麼（當面給的不上榜）
  await ev(() => { S.quests.push({ id: 'tq1', town: 'huiyao', giver: 'np_liu', kind: 'kill', enemy: 'wolf', need: 2, prog: 0, status: 'active', taken: day(), reward: 40, title: '測試的委託', where: '鎮北林子' });
    const k = Object.keys(HEART).find(d => HEART[d].want && HEART[d].want.give); htS()[k] = { st: 1, i: 0, k: 0 }; window.HK = k; refreshHUD(); });
  for (const sel of ['#qhud .qh[data-tip="qh:tq1"]', '#qhud .qh.ht']) {
    await p.hover(sel); await p.waitForTimeout(60);
    const t = await ev(() => $('stip').style.display !== 'none' ? $('stip').textContent : '');
    assert.ok(/去哪/.test(t) && /做什麼/.test(t) && /給什麼/.test(t) && /(誰給的|誰的)/.test(t), '右欄的說明不全 ' + sel + ' ' + t);
    if (sel.includes('tq1')) assert.ok(/柳三娘/.test(t) && /鎮北林子/.test(t) && /兩/.test(t), '委託說明 ' + t);
    await shot('qhud_tip' + (sel.includes('ht') ? '_ht' : ''));
  }
  await p.mouse.move(600, 300);
  await p.focus('#qhud .qh[data-tip="qh:tq1"]'); assert.ok(await ev(() => $('stip').style.display !== 'none'), 'Tab 到右欄沒出說明');

  // 11. 按 L 展開：寬約 560、不蓋狀態條・技能列・動作鈕、一句最多兩行；收起來回原位
  const lo = await ev(() => { for (let i = 0; i < 20; i++) log('很長的一句話，'.repeat(12) + i);
    const w0 = logEl.getBoundingClientRect().width; logEl.classList.add('open'); UI.log();
    const R = (id) => $(id).getBoundingClientRect(), l = R('log'), hit = (a, c) => a.left < c.right && c.left < a.right && a.top < c.bottom && c.top < a.bottom;
    const r = { w: Math.round(l.width), cover: ['status', 'skills', 'bar'].filter(id => hit(l, R(id))), two: [...logEl.children].every(e => e.getBoundingClientRect().height <= 2 * parseFloat(getComputedStyle(e).lineHeight) + 1) };
    logEl.classList.remove('open'); UI.log(); r.back = Math.round(logEl.getBoundingClientRect().width) === Math.round(w0); return r; });
  assert.deepStrictEqual(lo, { w: 560, cover: [], two: true, back: true }, '展開的紀錄 ' + JSON.stringify(lo));

  // 12. 動作鈕：鎮上的探查變暗、提示框寫原因；按了照舊說那句話
  const bt = await ev(() => { P.x = 100; P.y = 20; refreshHUD(); const b = document.querySelector('#bar [data-a="explore"]'); return { no: b.classList.contains('no'), tip: statTip('btn:explore'), why: jwWhy() }; });
  assert.ok(bt.no && bt.why && bt.tip.includes(bt.why), '鎮上的探查沒變暗或沒寫原因 ' + JSON.stringify(bt));
  assert.ok(await ev(() => !document.querySelector('#bar [data-a="inv"]').classList.contains('no')), '背包鈕不該變暗');

  assert.deepStrictEqual(errs, [], '頁面錯誤 ' + errs.join('\n'));
  console.log('hudlog OK');
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
