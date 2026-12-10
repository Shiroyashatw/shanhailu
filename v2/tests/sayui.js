// 第 31 批 PA 畫面上的字：node v2/tests/sayui.js [--shots]
// 1. 說話一句一句（act.js sayPages）：切句、頭上泡泡翻頁（空白、F、Enter、點泡泡；換句不過時間、數字鍵不動手、最後一句才出圓鈕）、地圖上的泡泡自己接著冒、日誌一句一行
// 2. 拿到東西頭上飄「＋[圖示] 名稱 ×幾」：合併、最多三行、交出去「－」、買賣與新局不飄
// 3. 說明泡泡不疊：連撞長椅十次、連撞三樣不同的東西，畫面上最多一個說明泡泡、不加長
// 4. 人的名字常駐（身分靠近才出）、擠的時候避讓
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const SHOT = '/tmp/claude-0/s/256272881378/scratchpad/pa';
(async () => {
  const shots = process.argv.includes('--shots'); if (shots) fs.mkdirSync(SHOT, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; window.CHAT_OFF = 1; });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  await p.waitForFunction(() => typeof S !== 'undefined' && S && P);
  let fail = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++; };
  const ev = (f, a) => p.evaluate(f, a), frames = (n) => ev((n) => new Promise(r => { let k = 0; const f = () => (++k >= n ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); }), n || 2);
  const shot = async (n) => { if (shots) { await frames(4); await p.waitForTimeout(250); await p.screenshot({ path: `${SHOT}/${n}.png` }); } };

  // 1a. 切句
  let r = await ev(() => ({
    two: sayPages('「有點樣子了。」「聽——林子邊那隻，昨天被我的夾子夾瘸了腿，你去看看。」'),
    one: sayPages('「好。」'),
    nar: sayPages('「……是他的。是他的字。」她把軍牌貼在心口，半天沒說話。'),
    who: sayPages('柳阿來：「好柴！」'),
    par: sayPages('「真不學了？路上出了事我可不管。」（再按一次「不學了，直接上車」就走）'),
    long: sayPages('「醒啦？昨晚過溪那段把車軸顛斷了，得削根新的，還要生火把木頭烤彎。你閒著也是閒著，去北邊林子撿三根柴來——對著樹撞過去就是撿柴。」'),
    nl: sayPages('「好柴，夠乾！」\n「車上兩個時辰。」')
  }));
  ok(r.two.length === 2 && r.one.length === 1 && r.nar.length === 2 && r.who.length === 1 && r.par.length === 1 && r.nl.length === 2, '一對「」一句、敘述自成一句、「某某：」與括號附註接著 ' + JSON.stringify(r));
  ok(r.long.length === 2 && r.long.every(t => t.length <= 42 && /^「.*」$/.test(t)) && r.long.join('').replace(/」「/g, '') === '「醒啦？昨晚過溪那段把車軸顛斷了，得削根新的，還要生火把木頭烤彎。你閒著也是閒著，去北邊林子撿三根柴來——對著樹撞過去就是撿柴。」', '超過 40 字照句號切、各補引號、字一個不少 ' + JSON.stringify(r.long));

  // 1b. 教學：車把式交代撿柴、交差時一大段 → 一句一句
  await ev(() => {
    closePanel(); newGame({ tut: 1 }); closePanel();
    window.TT = { e: (id) => S.ents.find(e => e.def === id && !e.dead), near(e) { for (const [dx, dy] of DIRS) if (passable(e.x + dx, e.y + dy) && !entAt(e.x + dx, e.y + dy)) { P.x = e.x + dx; P.y = e.y + dy; ANIM.clear(); return; } } };
    const d = TT.e('xk_driver'); d.st = 'n'; TT.near(d);
  });
  await ev(() => { interactPanel(TT.e('xk_driver')); headClose(); });   // 第一次：交代撿柴
  await ev(() => { addItem('wood', 3); UI.refresh(); });
  await frames(3);
  r = await ev(() => { interactPanel(TT.e('xk_driver')); return { line: HEAD.line, n: HEAD._pages.length }; });
  ok(r.n >= 2, `交差的一大段切成 ${r.n} 句 ` + JSON.stringify(r.line));
  const page = () => ev(() => ({ t: hmEl.querySelector('.rgt').textContent, more: !!hmEl.querySelector('.rgs .more'), wait: hmEl.classList.contains('wait'),
    hb: [...hmEl.querySelectorAll('.hb')].filter(b => getComputedStyle(b).visibility !== 'hidden').length, t0: S.t, pg: HEAD && HEAD._pg, bubs: onmap.querySelectorAll('.bub:not(.rgs)').length }));
  const seen = []; let a = await page(); await shot('1_tut_1');
  ok(a.more && a.wait && a.hb === 0, '還有下一句：泡泡右下有 ▼、圓鈕還沒出來 ' + JSON.stringify(a));
  const t0 = a.t0; seen.push(a.t);
  await p.keyboard.press('Digit1'); await frames(2);
  r = await page(); ok(r.pg === 0 && HEADopen(r), '數字鍵在換句時不動手 ' + JSON.stringify(r));
  function HEADopen(x) { return x.pg !== undefined && x.pg !== null; }
  for (const [k, i] of [['Space', 2], ['KeyF', 3], ['Enter', 4]]) {
    a = await page(); if (!a.wait) break;
    await p.keyboard.press(k); await frames(2); const b2 = await page(); seen.push(b2.t);
    ok(b2.pg === a.pg + 1 && b2.t0 === t0, `${k} 換下一句、時間沒走 ` + JSON.stringify(b2)); await shot('1_tut_' + i);
  }
  for (let n = 0; n < 12 && (a = await page()).wait; n++) { await p.click('#onmap .rgs .rgt'); await frames(2); seen.push((await page()).t); }
  a = await page(); await shot('1_tut_last');
  ok(!a.wait && !a.more && a.hb > 0 && a.t0 === t0, '最後一句：沒有 ▼、圓鈕出來、時間沒走 ' + JSON.stringify(a));
  ok(seen.every(t => t.length <= 44), '每一頁都不長：' + seen.map(t => t.length));
  await ev(() => { HEAD.line = '「一。」「二。」「三。」'; headRender(); });
  await p.keyboard.press('Escape'); await frames(2);
  r = await ev(() => ({ head: !!HEAD, pg: HEAD && HEAD._pg, wait: headWait() }));
  ok(r.head && r.pg === 2 && !r.wait, 'Esc 跳到最後一句、不直接收掉 ' + JSON.stringify(r));
  r = await ev(() => { HEAD.line = '「一。」「二。」'; headRender(); return S.t; });
  await p.keyboard.press('Space'); await p.keyboard.press('Space'); await frames(2);
  ok(await ev((t) => S.t === t && HEAD && HEAD._pg === 1, r), '剛換到最後一句時多按的空白不算等一回合');
  await ev(() => headClose());

  // 1c. 地圖上自己冒的泡泡：同一個人一句一句接著冒；日誌一句一行
  r = await ev(() => {
    const e = TT.e('xk_driver'); say(e, '「有點樣子了。」「聽——林子邊那隻，你去看看。」');
    const s = SAYS.find(x => x.at === e), a = s.el.textContent; s.until = 0; return { a, n: SAYS.filter(x => x.at === e).length };
  });
  await frames(2);
  r.b = await ev(() => { const s = SAYS.find(x => x.at === TT.e('xk_driver')); return s ? s.el.textContent : null; });
  ok(r.a === '「有點樣子了。」' && r.b === '「聽——林子邊那隻，你去看看。」' && r.n === 1, '路上的話一句一句冒、同一個泡泡 ' + JSON.stringify(r));
  r = await ev(() => { for (const s of SAYS.slice()) sayDrop(s); log('柳阿來：「好柴，夠乾！」「車上兩個時辰，到了得找地方落腳。」', 'npc'); const el = logEl.lastElementChild; return { br: el.querySelectorAll('br').length, all: el.textContent, last: S.log[S.log.length - 1].t }; });
  ok(r.br === 1 && r.last === '柳阿來：「好柴，夠乾！」「車上兩個時辰，到了得找地方落腳。」', '日誌記完整的話、一句一行 ' + JSON.stringify(r));

  // 2. 拿到東西的飄字
  const gf = () => ev(() => FLOATS.filter(f => f.gid).map(f => f.text));
  await ev(() => { closePanel(); newGame(); closePanel(); S.ents = S.ents.filter(e => e.k !== 'mon'); });
  await frames(3);
  ok((await gf()).length === 0, '開新局發的東西不飄');
  await ev(() => { addItem('herb_zx', 1); }); await frames(2); await ev(() => { addItem('herb_zx', 2); }); await frames(2);
  let g = await gf(); ok(g.length === 1 && /^＋.+ ×3$/.test(g[0]) && g[0].includes('止血草'), '撿到東西飄「＋名稱 ×幾」、短時間內同一樣合併 ' + JSON.stringify(g));
  await shot('2_gain');
  await ev(() => { FLOATS = FLOATS.filter(f => !f.gid); GAINQ.length = 0; for (const id of ['wood', 'meat', 'hide', 'bread', 'tinder']) addItem(id, 1); P.gold += 15; });
  let most = 0; const all = new Set();
  for (let i = 0; i < 30; i++) { await frames(3); const x = await ev(() => ({ n: FLOATS.filter(f => f.gid && performance.now() - f.t0 < f.dur).length, t: FLOATS.filter(f => f.gid).map(f => f.text) })); most = Math.max(most, x.n); x.t.forEach(t => all.add(t)); }
  g = [...all];
  ok(most <= 3 && most >= 2 && g.some(t => t === '＋15 兩'), `好幾樣排隊、同時最多三行（最多 ${most}）、錢「＋幾兩」 ` + JSON.stringify(g));
  await shot('2_gain_many');
  await p.waitForTimeout(3000);
  await ev(() => { FLOATS = FLOATS.filter(f => !f.gid); GAINQ.length = 0; takeItems('wood', 1); P.gold -= 5; });
  await frames(4); g = await ev(() => FLOATS.filter(f => f.gid).map(f => f.text).concat(GAINQ.map(f => f.text)));
  ok(g.includes('－柴 ×1') && g.includes('－5 兩'), '交出去、罰錢飄「－」 ' + JSON.stringify(g));
  await ev(() => { FLOATS = FLOATS.filter(f => !f.gid); GAINQ.length = 0; const e = S.ents.find(x => x.k === 'npc' && DEF[x.def].shop === 'hy_market'); P.gold = 500; gainSync(); buy(e, 0, 1); sell(e, P.inv.findIndex(i => i.id === 'herb_zx'), 1); useItem(P.inv.findIndex(i => i.id === 'bread')); });
  await frames(4); g = await ev(() => FLOATS.filter(f => f.gid).map(f => f.text).concat(GAINQ.map(f => f.text)));
  ok(g.length === 0, '自己買賣、吃東西不飄 ' + JSON.stringify(g));

  // 3. 說明泡泡：連撞長椅十次、再撞三樣不同的東西
  r = await ev(async () => {
    for (const s of SAYS.slice()) sayDrop(s);
    const out = { n: [] }, bench = []; for (let k = 0; k < MW * MH; k++) if (OB[k] === O.BENCH) bench.push(k);
    const k = bench.find(k => passable(k % MW, ((k / MW) | 0) + 1) && !entAt(k % MW, ((k / MW) | 0) + 1)), bx = k % MW, by = (k / MW) | 0;
    P.x = bx; P.y = by + 1; ANIM.clear();
    const nf = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    await nf(); objBump(bx, by); await nf(); const s0 = SAYS.find(s => s.info); out.first = s0 && s0.text; out.until0 = s0 && s0.until - performance.now();
    for (let i = 0; i < 9; i++) { objBump(bx, by); await nf(); out.n.push(onmap.querySelectorAll('.bub').length); }
    const s1 = SAYS.find(s => s.info); out.same = s1 === s0; out.left = s1 && s1.until - performance.now();
    // 三樣不同的：長椅、旁邊的另一張、再一張（都說明）
    const others = bench.filter(c => c !== k).slice(0, 2).map(c => [c % MW, (c / MW) | 0]);
    for (const [x, y] of others) { UI.info('x', ODEF[O.BENCH].n + '：' + x); ACT_AT = [x, y]; UI.info('長椅', '可以坐下來歇腳的長椅。' + y); ACT_AT = null; await nf(); out.n.push(onmap.querySelectorAll('.bub').length); }
    out.max = Math.max(...out.n); P.x += 0; const s2 = SAYS.find(s => s.info); out.dur = s2 ? s2.until - performance.now() : 0;
    P.y = by + 2; if (!passable(P.x, P.y)) P.x += 1; await nf(); await nf(); out.walked = SAYS.filter(s => s.info).length;
    return out;
  });
  ok(r.first && r.max === 1, '連撞長椅十次、撞三樣不同的：畫面上最多一個說明泡泡 ' + JSON.stringify(r));
  ok(r.same && r.left < r.until0 && r.until0 <= 3000 && r.until0 >= 1400, '同一樣連撞不重新計時、不加長；停留 1.5～3 秒 ' + JSON.stringify(r));
  ok(r.walked === 0, '走開一步就收');

  // 4. 名字常駐：市集裡遠的人也有名字，身分只有近的才有；人擠的時候不疊成一團
  r = await ev(async () => {
    closePanel(); for (const s of SAYS.slice()) sayDrop(s); headClose(); seeSet(1);
    const m = S.ents.find(e => e.k === 'npc' && DEF[e.def].shop === 'hy_market'); P.x = m.x - 1; P.y = m.y + 7; ANIM.clear();
    // 再叫幾個人擠到市集
    const ppl = S.ents.filter(e => e.k === 'npc' && !e.dead && e !== m).slice(0, 8); ppl.forEach((e, i) => { const x = m.x - 3 + (i % 4) * 2, y = m.y + 2 + (i >> 2); if (passable(x, y) && !entAt(x, y)) { e.x = x; e.y = y; e.st = 'n'; } });
    ANIM.clear(); await new Promise(r => setTimeout(r, 200)); draw(performance.now());
    const vis = tagList(), far = vis.filter(e => mdist(e, P) > SEE_NEAR && e.k === 'npc');
    return { n: TAG_SHOWN.length, far: far.length, farSub: TAG_SHOWN.filter(([, s], i) => vis[i] && mdist(vis[i], P) > SEE_NEAR && vis[i].k === 'npc' && s).length,
      nearSub: TAG_SHOWN.some(([, s], i) => vis[i] && mdist(vis[i], P) <= SEE_NEAR && s), rects: TAG_RECTS.length };
  });
  ok(r.far > 0 && r.farSub === 0, `6 格外的人也有名字（${r.far} 個）、沒有身分那一行 ` + JSON.stringify(r));
  ok(r.nearSub, '近的人有身分那一行');
  await shot('4_market');

  if (shots) {   // 製作人截圖的那一大段（fb31/1.png）現在一句一句出來
    await ev(() => { closePanel(); newGame({ tut: 1 }); closePanel(); const d = TT.e('xk_driver'); d.st = 'n'; TT.near(d);
      interactPanel(d); HEAD.line = ('「醒啦？昨晚過溪那段把車軸顛斷了，得削根新的，還要生火把木頭烤彎。你閒著也是閒著，去北邊林子撿三根柴來——對著樹撞過去就是撿柴。」\n「好柴，夠乾！這回不給工錢了，你也不缺這幾兩。」\n「車上兩個時辰，到了灰窯還得找地方落腳，肚子不能空著。去雜貨棚找貨郎買幾個乾餅。」'); headRender(); });
    for (let i = 1; await ev(() => HEAD && HEAD._pg < HEAD._pages.length); i++) { await shot('0_fb_' + i); if (!(await ev(() => headWait()))) break; await p.keyboard.press('Space'); }
  }
  if (shots) {   // 連撞長椅後的畫面
    await ev(async () => {
      newGame(); closePanel(); let k = 0; for (; k < MW * MH; k++) if (OB[k] === O.BENCH && passable(k % MW, ((k / MW) | 0) + 1)) break;
      P.x = k % MW; P.y = ((k / MW) | 0) + 1; ANIM.clear(); for (let i = 0; i < 10; i++) { objBump(k % MW, (k / MW) | 0); await new Promise(r => requestAnimationFrame(r)); }
    });
    await shot('3_bench10');
  }
  ok(!errs.length, '頁面錯誤：' + errs.join(' | '));
  await b.close();
  console.log(fail ? `sayui：${fail} 項失敗` : 'sayui ok'); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
