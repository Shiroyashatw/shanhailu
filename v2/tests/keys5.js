// V2-RA 真按鍵第五輪：開新局的溪口村教學從頭走到灰窯驛站。只用鍵盤滑鼠、不開 ACT_FAST，規則亂數固定種子（keylib.js）；evaluate 只讀狀態（找人、找路、看面板）。
// 流程：開場面板「出門看看」→ 撞車把式 → 撞樹撿柴交給他 → 雜貨郎「買賣」買乾餅、I 吃 → 藥婆交代 → 北林採止血草 → 撞藥爐煉金創藥水
// → 獵戶給棍子、I 裝備、撞木人樁三下 → Q 打狼 → 獵戶走過來給獵刀、撞屍體剝皮 → 撿柴、R 生火、撞營火烹食烤肉 → 客店裡 R 歇腳
// → 村長走過來交代 → 撞車把式「上車」→ 灰窯驛站。截圖到 /tmp/v2lf/keys5_NN_名稱.png（SHOTS=0 不截圖）。
const { mk } = require('./keylib');
const T = mk('keys5', '/tmp/v2lf'), ok = T.ok;
const near = (def) => (p) => p.evaluate((def) => { const e = S.ents.find(e => e.def === def && !e.dead); return e && e.id; }, def);
async function buy(p, name, n) {
  let got = 0;
  for (let i = 0; i < n; i++) {
    const arg = await p.evaluate((name) => { const b = Array.from(panelEl.querySelectorAll('.gc[data-arg^="b"]')).find(b => b.getAttribute('aria-label').includes(name) && !b.querySelector('.br.no')); return b && b.dataset.arg; }, name);
    if (!arg) break; await p.click(`#panel .gc[data-arg="${arg}"]`); if (!await T.opt('買 1')) break; got++;
  }
  return got;
}
const choice = async (p, txt) => { const l = p.locator('#onmap .opt:not([disabled])', { hasText: txt }).first(); if (!await l.count()) return false; await l.click(); await T.idle(); return true; };
const tut = (p) => p.evaluate(() => (S.tut ? { i: S.tut.i, ph: S.tut.ph, box: document.getElementById('tutbox').textContent } : { i: -1, box: '' }));
const fightNear = (p) => async () => (await p.evaluate(() => S.ents.some(e => !e.dead && isHostile(e) && e.aw && mdist(e, P) <= 4))) && (await T.fight(6, 150, true)) > 0;

(async () => {
  const t0 = Date.now(); T.limit(2400); const p = await T.open({ tut: 1 });
  p.on('pageerror', e => console.log('     ' + (e.stack || e.message).split('\n').slice(0, 4).join(' ← ')));
  ok(/你的樣子/.test(await T.title()), '開新局先選樣子：' + await T.title()); await T.shot('look'); await T.opt('就這樣');   // V2-ZC：真的開新局先出選樣子的面板
  ok(/溪口村/.test(await T.title()), '開場面板：' + await T.title()); await T.shot('open');
  await T.opt('出門看看'); ok(!await T.title(), '按「出門看看」');
  let s = await tut(p); ok(s.i === 0 && /教學 1\/10/.test(s.box) && /方向鍵/.test(s.box), '左上教學框：' + s.box); await T.shot('box');

  // 1. 走到車棚撞車把式 → 交代撿柴
  ok(await T.bumpEnt(await near('xk_driver')(p)), '走到車棚撞車把式'); await T.shot('driver');
  s = await tut(p); ok(s.ph === 'do' && /撿柴/.test(s.box), '車把式交代撿柴：' + s.box); await T.esc();
  // 撞樹撿柴，帶三根回去
  const tree = await p.evaluate(() => TUT_TREE);
  for (let i = 0; i < 6 && await T.count('wood') < 3; i++) { await T.bumpObj(tree); await T.idle(); }
  ok(await T.count('wood') >= 3, '北林撞樹撿到柴 ' + await T.count('wood')); await T.shot('wood');
  ok(await T.bumpEnt(await near('xk_driver')(p)), '回去撞車把式'); s = await tut(p);
  ok(s.i === 1, '交了柴，下一步找雜貨郎：' + s.box); await T.esc();

  // 2. 雜貨郎：買乾餅、開行囊吃
  ok(await T.bumpEnt(await near('xk_peddler')(p)), '撞雜貨郎'); await T.hb('買賣');
  ok(await buy(p, '乾餅', 2) === 2, '買兩個乾餅'); await T.esc();
  ok(await T.useItem('乾餅', '吃'), '開行囊吃乾餅'); s = await tut(p);
  ok(s.i === 2, '吃了，下一步找藥婆：' + s.box);

  // 3. 藥婆：採止血草、撞藥爐煉
  ok(await T.bumpEnt(await near('xk_herbwoman')(p)), '撞藥婆'); await T.esc();
  for (let i = 0; i < 4 && await T.count('herb_zx') < 2; i++) {
    const h = await p.evaluate(() => tutHerbs()[0]); if (!h) break;
    await T.bumpObj(h); await T.idle();
  }
  ok(await T.count('herb_zx') >= 2, '北林採到止血草 ' + await T.count('herb_zx')); await T.shot('herb');
  ok(await T.bumpObj([62, 31]), '撞藥爐'); ok(/藥/.test(await T.title()), '開煉藥面板：' + await T.title());
  for (let i = 0; i < 2; i++) { const b = p.locator('#panel .gc[data-act="add"][data-arg="herb_zx"]:not(.dim)').first(); if (await b.count()) await b.click(); }
  await T.shot('brew'); const mkb = p.locator('#panel [data-act="make"]:not([disabled])');
  if (ok(await mkb.count() > 0, '「煉」按得下去')) { await mkb.click(); await p.keyboard.press('Space'); await p.waitForFunction(() => !MGAME); await T.idle(); }
  await T.esc(); s = await tut(p); ok(s.i === 3 && await T.count('pot_hp') >= 1, '煉出金創藥水，下一步找獵戶：' + s.box);

  // 4. 獵戶：裝上棍子、打木人樁三下 → 狼
  ok(await T.bumpEnt(await near('xk_hunter')(p)), '撞獵戶'); await T.esc();
  ok(await T.useItem('硬木棍', '裝備'), '開行囊裝備硬木棍');
  for (let i = 0; i < 6 && (await tut(p)).i === 3; i++) { await T.bumpObj([39, 33]); await T.idle(); }
  s = await tut(p); ok(s.i === 4, '打了木人樁，獵戶交代打狼：' + s.box); await T.shot('dummy');
  await T.fight(30, 300, true); s = await tut(p);
  ok(s.i === 5, '打死了狼：' + s.box + '｜' + await T.lastLog()); await T.shot('wolf');

  // 5. 剝皮：獵戶走過來給獵刀；撞屍體
  ok(await T.waitFor(() => S.tut.ph === 'do', 80), '獵戶走過來給了獵刀 ' + await T.count('hunt_knife'));
  const corpse = await p.evaluate(() => { const w = tutWolfE(); return w && [w.x, w.y]; });
  ok(!!corpse && await T.bumpObj(corpse), '撞狼屍'); await T.idle();
  ok(await T.count('meat') >= 1, '剝出生肉 ' + await T.count('meat'));

  // 6. 生火烤肉
  ok(await T.waitFor(() => S.tut.i === 6 && S.tut.ph === 'do', 80), '獵戶交代生火烤肉、給火折子 ' + await T.count('tinder'));
  for (let i = 0; i < 6 && await T.count('wood') < 2; i++) { await T.bumpObj(tree); await T.idle(); }
  const fx = await p.evaluate(() => XK_FIRE); ok(await T.walkTo(fx, 0, fightNear(p)), '走到屋後的空地');
  await p.keyboard.press('KeyR'); await p.waitForFunction(() => !!PANEL);
  ok(await T.opt('生火'), '露宿選單「生火」'); await T.idle();
  const fire = await p.evaluate(() => { const f = tutFireNear(); return f && [f.x, f.y]; });
  ok(!!fire && await T.bumpObj(fire), '撞營火'); ok(await choice(p, '烹食'), '營火選單「烹食」');
  await p.locator('#panel [data-act="rec"][data-arg="r_ra"]').first().click(); await T.shot('roast');
  await p.keyboard.press('Enter'); await p.keyboard.press('Space'); await p.waitForFunction(() => !MGAME); await T.idle(); await T.esc();
  s = await tut(p); ok(s.i === 7 && await T.count('ration') >= 1, '烤出烤肉乾糧，下一步回客店：' + s.box);

  // 7. 回客店：大娘交代，屋裡按 R
  const inn = await p.evaluate(() => { const e = S.ents.find(e => e.def === 'xk_innwife'); return [e.x, e.y]; });
  ok(await T.walkTo(inn, 1, fightNear(p)), '走回客店大娘身邊');
  ok(await T.waitFor(() => S.tut.ph === 'do', 10), '大娘交代歇腳');
  await T.press('KeyR'); s = await tut(p); ok(s.i === 8 && !await T.title(), '客店裡按 R 坐下歇了一個時辰：' + s.box);

  // 8. 村長走過來；撞他聽交代
  // 夜裡村長睡了：在客店裡 R 坐著等天亮，他起來就走過來
  // 他走到兩格內就算到了：玩家坐的位子旁邊有桌椅時他貼不上來、停在斜對角，玩家自己迎上去一步
  ok(await T.waitFor(() => { const c = S.ents.find(e => e.def === 'xk_chief'); return mdist(c, P) <= 2; }, 20, null, 'KeyR'), '村長走到身邊 ' + (await T.st()).hh);
  await T.walkTo(await p.evaluate(() => { const c = S.ents.find(e => e.def === 'xk_chief'); return [c.x, c.y]; }), 1);
  const cd = await p.evaluate(() => { const c = S.ents.find(e => e.def === 'xk_chief'); return [c.x - P.x, c.y - P.y]; });
  if (T.KEY[cd.join(',')]) await T.press(T.KEY[cd.join(',')]);   // 撞他（交代是一張面板，不是頭上的按鈕）
  ok(/交代/.test(await T.title()), '村長的交代面板：' + await T.title()); await T.shot('chief');
  await T.opt('記住了'); s = await tut(p); ok(s.i === 9, '下一步上車：' + s.box);

  // 9. 上車
  ok(await T.bumpEnt(await near('xk_driver')(p)), '撞車把式'); ok(await T.hb('上車'), '按「上車」'); await T.idle();
  await p.waitForTimeout(2200);
  const st = await T.st(); ok(st.map === 'wild' && /灰窯/.test(await T.title()), `到了灰窯驛站 ${st.x},${st.y} ${st.hh}`);
  ok(await p.evaluate(() => S.flags.tutDone === 1 && !S.tut), 'S.flags.tutDone、教學收掉'); await T.shot('arrive');
  await T.opt('下車'); ok(!await T.title(), '按「下車」');

  ok(!T.errs.length, '沒有錯誤 ' + T.errs.slice(0, 3).join(' | '));
  console.log(`keys5 ${T.fail ? 'FAIL' : 'ok'}（${T.checks} 項、截圖 ${T.shots} 張，${((Date.now() - t0) / 1000) | 0} 秒）`);
  await T.close(); process.exit(T.fail ? 1 : 0);
})();
