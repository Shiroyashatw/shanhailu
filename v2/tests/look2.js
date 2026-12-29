// V2-AA 樣子收尾：交易／請教／委託面板有對方的半身像（1280×800 不捲）；生病、剛喪親的神情；
// 玩家長兵＋盾都看得見、兵器品級色、女身形穿甲分得出（舊樣子逐像素不變由 looks.js 管）；說明頁開新局再問樣子、死後重來不問；
// 溪口客店的銅鏡（不擋門、不夾出一格寬的夾道）；開局後才加進來的人照樣推導、重載後一樣；冬天多半換皮襖；面板備註字接字色。失敗結束碼 1。
// 用法：node v2/tests/look2.js [--shots]（--shots 另出 /tmp/claude-0/s/256272881378/scratchpad/aa/ 的截圖）
const { chromium } = require('playwright');
const path = require('path');
const SHOTS = process.argv.includes('--shots'), OUT = '/tmp/claude-0/s/256272881378/scratchpad/aa';
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = [];
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  await p.waitForFunction(() => typeof S !== 'undefined' && S && P);
  let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
  const ev = (f, a) => p.evaluate(f, a);

  // 1. 面板的半身像：交易（右欄抬頭）、請教兩種、委託榜；都不捲
  let r = await ev(() => {
    closePanel(); S.t = 1440 * 3 + 600; const fit = () => { const b = panelEl.querySelector('.body'); return panelEl.getBoundingClientRect().bottom <= innerHeight && (!b || b.scrollHeight <= b.clientHeight + 1); };
    const e = S.ents.find(x => x.def === 'np_qian'); P.x = e.x + 1; P.y = e.y; tradePanel(e);
    const sec = [...panelEl.querySelectorAll('.g2 section')], shop = sec.find(s => !s.classList.contains('mine'));
    const trade = { img: !!shop.querySelector('h3 .g2who img'), right: shop.getBoundingClientRect().left > sec.find(s => s.classList.contains('mine')).getBoundingClientRect().left, fit: fit() };
    closePanel(); tcAskPanel(e); const tc = { img: !!panelEl.querySelector('.who img'), fit: fit() };
    closePanel(); const y = S.ents.find(x => x.def === 'np_yabo'); wcAskPanel(y); const wc = { img: !!panelEl.querySelector('h2 .who img'), fit: fit() };
    closePanel(); boardPanel(); const q = { img: !!panelEl.querySelector('h2 .who img'), who: (panelEl.querySelector('h2 .who img') || {}).title, fit: fit() };
    closePanel(); return { trade, tc, wc, q };
  });
  ok(r.trade.img && r.trade.right && r.trade.fit, '交易：商家的半身像在右邊那一欄的抬頭，面板不捲 ' + JSON.stringify(r.trade));
  ok(r.tc.img && r.tc.fit && r.wc.img && r.wc.fit, '請教（問做法、學本事）：抬頭有半身像，不捲');
  ok(r.q.img && r.q.who && r.q.fit, '委託榜：抬頭有簽委託的人（' + r.q.who + '）的半身像，不捲');

  // 2. 神情：生病（藥鋪的病人、時疫的先兆）、家裡或師徒剛死（七天內）
  r = await ev(() => {
    closePanel(); const out = {};
    let pt = null; for (let d = 3; d < 40 && !pt; d++) { S.t = d * 1440 + 600; healSync(); pt = S.ents.find(x => x.pat); }
    out.pat = pt ? moodOf(pt) : 'none';
    const v = mkNpc(DEF.yi_vom_huiyao); Object.assign(v, { id: 'tvom', yi: 'vom', yr: 'vom', x: 0, y: 0 }); out.vom = moodOf(v);
    const dep = SEAT.np_qian.dep, de = seatEnt(dep); out.dep = dep; out.before = moodOf(de);
    seatLeave('np_qian', 'death', 'old'); out.after = moodOf(de);
    const t0 = S.t; S.t += 8 * 1440; out.later = moodOf(de); S.t = t0;
    const other = S.ents.find(x => x.def === 'np_liu'); out.other = moodOf(other);
    return out;
  });
  ok(r.pat === 'sick' && r.vom === 'sick', '藥鋪的病人、井邊嘔吐的人是 sick：' + r.pat + '／' + r.vom);
  ok(r.before !== 'sad' && r.after === 'sad' && r.later !== 'sad', `掌櫃死了，副手（${r.dep}）七天內是 sad：${r.before}→${r.after}→${r.later}`);
  ok(r.other !== 'sad', '不相干的人不 sad：' + r.other);

  // 3. 玩家：長兵＋盾、品級色、女身形穿甲
  r = await ev(() => {
    newGame(); closePanel(); for (const a in P.attr) P.attr[a] = 20; for (const s of EQ_SLOTS) P.eq[s] = null; P.stance = 0;
    P.look = { head: 'topknot', hair: '#3a2a22', skin: 1, sex: 'm', cloth: '#2f4a6a' };
    const out = {}, px = (c) => c.getContext('2d').getImageData(0, 0, 16, 16).data, diff = (a, b) => { const x = px(a), y = px(b); let n = 0; for (let i = 0; i < x.length; i += 4) if (x[i] !== y[i] || x[i + 1] !== y[i + 1] || x[i + 2] !== y[i + 2] || x[i + 3] !== y[i + 3]) n++; return n; };
    const eq = (ids) => { for (const s of EQ_SLOTS) P.eq[s] = null; for (const x of ids) { const [id, q] = Array.isArray(x) ? x : [x]; addItem(id, 1, 0, q); equip(id, q); } return plook(); };
    let L = eq(['spear', 'buckler']); out.sp = [L.back, L.arm]; P.stance = 1; L = plook(); out.spA = [L.hand, L.back || '', L.arm]; P.stance = 0;
    L = eq(['buckler']); out.bk = [L.back, L.arm || ''];
    const plain = eq(['saber']), blue = eq([['saber', 'blue']]); out.gc = [plain.gc || '', blue.gc]; out.gcDiff = diff(charSprite(plain), charSprite(blue));
    P.stance = 1; const pA = eq(['saber']), bA = eq([['saber', 'legend']]); out.gcA = diff(charSprite(pA), charSprite(bA)); P.stance = 0;
    const m = eq(['mail', 'helm']), sm = charSprite(m); P.look = { head: 'braid', hair: '#3a2a22', skin: 1, sex: 'f', cloth: '#2f4a6a' };
    const f = eq(['mail', 'helm']), sf = charSprite(f); out.fem = [f.fem, m.fem || 0, f.head]; out.femDiff = diff(sm, sf);
    const fl = eq(['leather']); out.femL = [fl.fem, fl.head]; const dr = eq([]); out.dress = [dr.body, dr.fem || 0];
    try { for (const bk of [0, 1]) { charSprite(f, bk); charTop(f, bk); bustCanvas(f, 'calm'); } } catch (x) { out.err = x.message; }
    for (const s of EQ_SLOTS) P.eq[s] = null; return out;
  });
  ok(r.sp[0] === 'spear' && r.sp[1] === 'shield', '長槍收在背上、盾掛左臂：' + r.sp);
  ok(r.spA[0] === 'spear' && !r.spA[1] && r.spA[2] === 'shield', '動武：槍在手、盾在左臂：' + r.spA);
  ok(r.bk[0] === 'shield' && !r.bk[1], '只有盾：照舊背在背上');
  ok(!r.gc[0] && r.gc[1] === '#5ea4ff' && r.gcDiff > 0 && r.gcDiff <= 6 && r.gcA > 0 && r.gcA <= 6, `良品刀帶一點品級色（收刀差 ${r.gcDiff} 像素、動武差 ${r.gcA} 像素），凡品沒有`);
  ok(r.fem[0] === 1 && !r.fem[1] && r.femDiff > 0, '女身形穿鐵甲戴盔跟男的不一樣（肩窄、盔下露馬尾）：差 ' + r.femDiff + ' 像素');
  ok(r.femL[0] === 1 && r.femL[1] === 'braid' && r.dress[0] === 'dress' && !r.dress[1], '女身形穿皮甲髮式保留；沒穿甲照舊是裙子');
  ok(!r.err, '女身形穿甲正背面、半身像畫得出來 ' + (r.err || ''));

  // 4. 說明頁「開新局」再問樣子；死後重來沿用、不問
  r = await ev(() => {
    window.ACT_FAST = false; const out = {};
    newGame(); closePanel(); P.look = { head: 'pony', hair: '#7a4a2a', skin: 2, sex: 'f', cloth: '#8a3a34' };
    helpPanel(); const rs = () => panelEl.querySelector('[data-act="reset"]'); rs().click(); rs().click();
    // 先選種族（race.js）
    out.race = panelEl.querySelector('h2').textContent; panelEl.querySelector('[data-act="ok"]').click();
    out.sex = panelEl.querySelector('h2').textContent; panelEl.querySelector('[data-act="ok"]').click();
    out.reset = PANEL ? panelEl.querySelector('h2').textContent : ''; out.cleared = !P.look;
    closePanel(); P.look = { head: 'pony', hair: '#7a4a2a', skin: 2, sex: 'f', cloth: '#8a3a34' }; S.t = 480;
    newGame(); save(); closePanel(); helpPanel(true);   // panel_law.js 死後的「重新開始」
    out.death = PANEL ? panelEl.querySelector('h2').textContent : ''; out.kept = P.look && P.look.head;
    window.ACT_FAST = true; closePanel(); newGame(); closePanel(); return out;
  });
  ok(r.race === '你是哪一族' && r.sex === '你是男是女' && r.reset === '你的樣子' && r.cleared, '說明頁開新局：再問一次樣子 ' + r.reset);
  ok(r.death !== '你的樣子' && r.kept === 'pony', '死後重來：沿用舊樣子、不問（' + r.death + '）');

  // 5. 溪口客店的銅鏡：在客店裡、門前與櫃子不擋、屋裡沒有一格寬的夾道、F 照得到
  r = await ev(() => {
    closePanel(); gotoMap('xikou', 47, 46); const [x, y] = PL_MIRROR_XK, out = { o: OB[K(x, y)] === O.MIRROR, inn: BLD[ZN[K(x, y)]].id };
    const blk = (a, b) => !passable(a, b), b = BLD[BIDX.xk_inn], narrow = [], stuck = [];
    for (let j = b.y + 1; j < b.y + b.h - 1; j++) for (let i = b.x + 1; i < b.x + b.w - 1; i++) {
      if (blk(i, j)) { const o = OB[K(i, j)]; if (o && o !== O.MIRROR && ODEF[o].b && ![[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]].some(([u, v]) => passable(u, v))) stuck.push(ODEF[o].n + '@' + i + ',' + j); continue; }
      const h = blk(i - 1, j) && blk(i + 1, j), v = blk(i, j - 1) && blk(i, j + 1);
      if ((h && !v && !blk(i, j - 1) && !blk(i, j + 1)) || (v && !h && !blk(i - 1, j) && !blk(i + 1, j))) narrow.push(i + ',' + j);
    }
    const [dx, dy] = b.doors ? b.doors[0] : [49, 42]; out.door = [[dx - 1, dy + 1], [dx, dy + 1], [dx + 1, dy + 1]].every(([u, v]) => passable(u, v));
    out.narrow = narrow; out.stuck = stuck;
    P.x = x; P.y = y + 1; P.face = [0, -1]; interactKey(); out.t = PANEL && panelEl.querySelector('h2').textContent; closePanel();
    return out;
  });
  ok(r.o && r.inn === 'xk_inn', '溪口客店裡有銅鏡');
  ok(r.door && !r.narrow.length && !r.stuck.length, '不擋門、不夾出一格寬的夾道、家具都搆得到 ' + JSON.stringify(r));
  ok(r.t === '銅鏡', 'F 照銅鏡開面板');

  // 6. 開局後才加進來的人照樣推導（測試標 lookAsIs 的照給的）；難民重載後一樣；比武大會的對手也推
  r = await ev(() => {
    closePanel(); if (mapId() !== 'wild') gotoMap('wild', 84, 40);
    const base = { head: 'short', hair: '#3a2a22', skin: 1, body: 'tunic', cloth: '#5a4a3a' }, out = {};
    DEF.__late = { id: '__late', n: '過路的挑夫', role: '挑夫', job: 'drifter', look: Object.assign({}, base), pos: [84, 40] };
    DEF.__asis = { id: '__asis', n: '過路的挑夫', role: '挑夫', job: 'drifter', look: Object.assign({}, base), pos: [84, 40], lookAsIs: 1 };
    const a = lookOf({ k: 'npc', def: '__late' }), c = lookOf({ k: 'npc', def: '__asis' });
    out.late = JSON.stringify(a) !== JSON.stringify(base); out.asis = JSON.stringify(c) === JSON.stringify(base); out.lateLk = a;
    delete DEF.__late; delete DEF.__asis;
    rlX(); const ids = S.renlu.ppl.map(r => 'rl_p' + r.id); out.rl = ids.length;
    const snap = () => ids.map(id => JSON.stringify(lookOf({ k: 'npc', def: id }))).join('|');
    const s0 = snap(); out.rlDer = ids.some(id => JSON.stringify(lookOf({ k: 'npc', def: id })) !== JSON.stringify(DEF[id].look));
    loadState(serialize()); out.rlSame = snap() === s0;
    out.save = !/"beardStyle"|"wrinkle"/.test(JSON.stringify(S.renlu));
    const lk = tnLookFor(5); tnFoeType(2, '試刀的人', lk); const f = foeLook('tn_fm'); out.tn = JSON.stringify(f) !== JSON.stringify(lk) && f === foeLook('tn_fm');
    try { charSprite(f); charTop(f); bustCanvas(f, 'angry'); } catch (x) { out.err = x.message; }
    return out;
  });
  ok(r.late && r.asis, '後加的人推導了、標 lookAsIs 的照給的樣子 ' + JSON.stringify(r.lateLk));
  ok(r.rl > 0 && r.rlDer && r.rlSame && r.save, `難民隊（${r.rl} 人）推導了、重載後一樣、推出來的不寫進存檔`);
  ok(r.tn && !r.err, '比武大會的對手推導了、同一場回同一個物件 ' + (r.err || ''));

  // 7. 冬天：灰窯鎮戶外的人多半穿皮襖
  r = await ev(() => {
    closePanel(); if (mapId() !== 'wild') gotoMap('wild', 84, 40);
    const SD = SHL_DATA.TIME.SEASON_DAYS, T0 = S.t; S.t = (3 * SD + 5) * 1440 + 600; SHL_TIME._force({ wx: 'clear' });
    let outK = -1; for (let k = 0; k < MW * MH; k++) if (inTown(k % MW, (k / MW) | 0) && BIN[k] < 0 && passable(k % MW, (k / MW) | 0)) { outK = k; break; }
    let n = 0, coat = 0;
    for (const e of S.ents) { const d = DEF[e.def]; if (e.k !== 'npc' || !d || !d.look || d.look.spr || d.look.kid) continue; const x0 = e.x, y0 = e.y; e.x = outK % MW; e.y = (outK / MW) | 0; const L = lookOf(e); e.x = x0; e.y = y0; if (!L || L.spr || /^(armor|plate)$/.test(L.body)) continue; n++; if (L.body === 'furcoat') coat++; }
    S.t = T0; SHL_TIME._force({}); return { n, coat };
  });
  ok(r.coat / r.n >= 0.6, `冬天戶外沒披甲的大人 ${r.coat}／${r.n} 穿皮襖`);

  // 8. 面板的備註字接字色：選了東西的說明、店家說的話；按鈕、格子數字、標題不接
  r = await ev(() => {
    closePanel(); S.t = 1440 * 3 + 600; if (mapId() !== 'wild') gotoMap('wild', 84, 40);
    const e = S.ents.find(x => x.def === 'np_qian'); P.x = e.x + 1; P.y = e.y; tradePanel(e);
    const i = S.shops[DEF[e.def].shop].findIndex(x => /灰窯|狼/.test(itemFx(x))); panelEl.querySelector(`.gc[data-arg="b${Math.max(0, i)}"]`).click();
    const out = { bar: !!panelEl.querySelector('.gbar .gb-t > span .hl-d, .gbar .gb-t > span .hl-p, .gbar .gb-t > span .hl-i'), fx: panelEl.querySelector('.gbar .gb-t > span').textContent };
    out.btn = !panelEl.querySelector('.opt .hl-d, .opt .hl-p, .opt .hl-i, .gc .hl-i, h2 .hl-d, h3 .hl-d');
    closePanel(); const y = S.ents.find(x => x.def === 'np_yabo'); wcAskPanel(y); out.say = panelEl.querySelector('p.say').innerHTML; out.sayHl = /hl-[dpi]/.test(out.say);
    closePanel(); return out;
  });
  ok(r.btn, '按鈕、格子、標題沒上字色');
  ok(r.sayHl, '請教時師父說的話接了字色：' + r.say.slice(0, 80));
  console.log('     （交易下方說明：' + r.fx + '；有上色：' + r.bar + '）');

  if (SHOTS) await shots(p, ev);
  ok(!errs.length, '沒有頁面錯誤 ' + errs.slice(0, 3).join(' | '));
  await b.close();
  console.log(fails ? `FAIL ${fails}` : 'ALL OK'); process.exitCode = fails ? 1 : 0;
})();

async function shots(p, ev) {
  require('fs').mkdirSync(OUT, { recursive: true });
  const shot = async (n) => { await p.waitForTimeout(350); await p.screenshot({ path: OUT + '/' + n }); };
  const box = async (name, html) => { await ev((h) => { const d = document.createElement('div'); d.id = 't_box'; d.style.cssText = 'position:fixed;left:0;top:0;z-index:99;background:#20303a;padding:16px;font:14px sans-serif;color:#efe6cf'; d.innerHTML = h; document.body.appendChild(d); }, html); await p.waitForTimeout(200); await (await p.$('#t_box')).screenshot({ path: OUT + '/' + name }); await ev(() => document.getElementById('t_box').remove()); };
  await ev(() => { closePanel(); newGame(); closePanel(); S.t = 1440 * 3 + 600; const e = S.ents.find(x => x.def === 'np_qian'); P.x = e.x + 1; P.y = e.y; tradePanel(e); panelEl.querySelector('.gc[data-arg="b0"]').click(); });
  await shot('trade.png');
  await ev(() => { closePanel(); const y = S.ents.find(x => x.def === 'np_yabo'); wcAskPanel(y); });
  await shot('teach.png');
  await ev(() => { closePanel(); boardPanel(); });
  await shot('quest.png');
  // moods2.png：生病、剛喪親（同一個人平常與那時）
  const mh = await ev(() => {
    closePanel(); const cells = [];
    let pt = null; for (let d = 3; d < 40 && !pt; d++) { S.t = d * 1440 + 600; healSync(); pt = S.ents.find(x => x.pat); }
    const v = mkNpc(DEF.yi_vom_huiyao); Object.assign(v, { id: 'tvom', yi: 'vom', yr: 'vom', x: 0, y: 0 });
    const dep = seatEnt(SEAT.np_qian.dep), calm = portraitURL(dep);
    if (pt) cells.push([portraitURL(pt), '藥鋪來看病的' + DEF[pt.def].n, moodOf(pt)]);
    cells.push([portraitURL(v), '井邊嘔吐的人（時疫先兆）', moodOf(v)]);
    cells.push([calm, DEF[dep.def].n + '・平常', moodOf(dep)]);
    seatLeave('np_qian', 'death', 'old'); cells.push([portraitURL(dep), DEF[dep.def].n + '・掌櫃剛死', moodOf(dep)]);
    return '<div style="display:flex;gap:18px">' + cells.map(([u, n, m]) => `<div style="text-align:center"><img src="${u}" style="width:128px;height:128px;image-rendering:pixelated;background:#0f1a20"><br>${n}<br><small>${m}</small></div>`).join('') + '</div>';
  });
  await box('moods2.png', mh);
  // gear2.png：長兵＋盾、品級色兵器、女身形穿甲（4 倍，收刀正背｜動武正背）
  const gh = await ev(() => {
    newGame(); closePanel(); for (const a in P.attr) P.attr[a] = 20;
    const M = { head: 'topknot', hair: '#3a2a22', skin: 1, sex: 'm', cloth: '#2f4a6a' }, F = { head: 'braid', hair: '#3a2a22', skin: 0, sex: 'f', cloth: '#8a3a34' };
    const sets = [['長槍＋木盾', M, ['spear', 'buckler']], ['長刀＋木盾', M, ['saber', 'buckler']], ['弓＋木盾', M, ['bow', 'buckler']],
      ['凡品長刀', M, ['saber']], ['良品長刀', M, [['saber', 'blue']]], ['稀有長槍', M, [['spear', 'rare']]], ['傳奇開山斧', M, [['axe2h', 'legend']]], ['稀有獵弓', M, [['bow', 'rare']]], ['傳奇短刃', M, [['blade_short', 'legend']]],
      ['男・皮甲', M, ['leather']], ['女・皮甲', F, ['leather']], ['女・布帽皮甲', F, ['leather', 'cap']], ['男・鐵甲＋盔', M, ['mail', 'helm']], ['女・鐵甲＋盔', F, ['mail', 'helm']], ['女・鐵甲（短髮）', Object.assign({}, F, { head: 'short' }), ['mail']]];
    let h = '<div style="display:grid;grid-template-columns:repeat(5,auto);gap:10px 18px">';
    for (const [n, L, ids] of sets) {
      P.look = L; for (const s of EQ_SLOTS) P.eq[s] = null;
      for (const x of ids) { const [id, q] = Array.isArray(x) ? x : [x]; addItem(id, 1, 0, q); equip(id, q); }
      const cell = []; for (const st of [0, 1]) { P.stance = st; for (const bk of [0, 1]) cell.push(`<img src="${plSprURL(plook(), bk, 4)}" style="width:64px;height:88px;image-rendering:pixelated">`); }
      h += `<div style="text-align:center;white-space:nowrap">${cell.join('')}<br>${n}</div>`;
    }
    P.stance = 0; for (const s of EQ_SLOTS) P.eq[s] = null; return h + '</div><small>每格：收刀正・背｜動武正・背（4 倍）</small>';
  });
  await box('gear2.png', gh);
  // xikou_mirror.png
  await ev(() => { closePanel(); newGame(); closePanel(); gotoMap('xikou', 47, 46); S.t = 1440 * 2 + 600; P.x = 50; P.y = 45; P.fx = 1; zoom = 4; resize(); UI.refresh(); });
  await shot('xikou_mirror.png');
  // winter.png：冬天白天的灰窯鎮水井廣場
  await ev(() => { closePanel(); gotoMap('wild', 84, 40); const SD = SHL_DATA.TIME.SEASON_DAYS; S.t = (3 * SD + 6) * 1440 + 660; SHL_TIME._force({ wx: 'clear' }); P.x = 84; P.y = 24; zoom = 3; resize(); for (let i = 0; i < 6; i++) endTurn(); UI.refresh(); });
  await shot('winter.png');
  // rivals.png：原本給的樣子 → 推導後（比武大會的對手、難民隊）
  const rh = await ev(() => {
    SHL_TIME._force({}); const row = (n, raw, der) => `<div style="text-align:center;white-space:nowrap"><img src="${plSprURL(raw, 0, 4)}" style="width:64px;height:88px;image-rendering:pixelated"> → <img src="${plSprURL(der, 0, 4)}" style="width:64px;height:88px;image-rendering:pixelated"><img src="${bustURL(der, 'calm', 2)}" style="width:64px;height:64px;image-rendering:pixelated;background:#0f1a20"><br>${n}</div>`;
    let h = '<div style="display:grid;grid-template-columns:repeat(4,auto);gap:12px 22px">';
    for (let i = 0; i < 4; i++) { const lk = tnLookFor(11 + i * 7), n = ['刀客 陸七', '拳師 韓虎', '槍手 齊大', '游俠 柳青'][i]; tnFoeType(2, n, lk); h += row('比武・' + n, lk, foeLook('tn_fm')); }
    rlX(); for (const r of S.renlu.ppl.slice(0, 4)) { const id = 'rl_p' + r.id; h += row('難民・' + DEF[id].n, DEF[id].look, lookOf({ k: 'npc', def: id })); }
    return h + '</div><small>左：原本給的樣子；右：推導後（小人 4 倍、半身像 2 倍）</small>';
  });
  await box('rivals.png', rh);
}
