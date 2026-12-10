// V2-RA／V2-PG 真按鍵第五輪：開新局的教學從頭走到灰窯驛站。只用鍵盤滑鼠、不開 ACT_FAST，規則亂數固定種子（keylib.js）；evaluate 只讀狀態（找人、找路、看面板）。
// 流程：選樣子 → 開場動畫（空白鍵一張一張看完）→ 西山道開場面板「上路」→ 撞路牌 → 撞樹撿柴 → 撞野莓叢 → I 吃 → 下雨 R 生火 → G 撿樹枝、I 裝備
// → Q 打小狼 → 撞屍體割肉 → 撞營火烹食烤肉 → 撞車把式「幫他推車」→ 撞車推三下 →「上車」進溪口村 → M 地圖 → 雜貨郎賣、買
// → 藥婆交代、北林採止血草、回去交、撞藥爐煉 → 獵戶交代、Z 兩下 → 打狼、回去交 → 客店大娘：空白鍵等、R 歇腳 → 村長走過來交代 → 撞車把式「上車」→ 灰窯驛站。
// 截圖到 /tmp/v2lf/keys5_NN_名稱.png（SHOTS=0 不截圖；SHOTDIR 換資料夾）。
const { mk } = require('./keylib');
const T = mk('keys5', process.env.SHOTDIR || '/tmp/v2lf'), ok = T.ok;
const near = (def) => (p) => p.evaluate((def) => { const e = S.ents.find(e => e.def === def && !e.dead); return e && e.id; }, def);
async function buy(p, name, n) {
  let got = 0;
  for (let i = 0; i < n; i++) {
    const arg = await p.evaluate((name) => { const b = Array.from(panelEl.querySelectorAll('.gc[data-arg^="b"]')).find(b => b.getAttribute('aria-label').includes(name) && !b.querySelector('.br.no')); return b && b.dataset.arg; }, name);
    if (!arg) break; await p.click(`#panel .gc[data-arg="${arg}"]`); if (!await T.opt('買 1')) break; got++;
  }
  return got;
}
async function sellOne(p, names) {
  const arg = await p.evaluate((names) => { const b = Array.from(panelEl.querySelectorAll('.gc[data-arg^="s"]')).find(b => names.some(n => b.getAttribute('aria-label').includes(n)) && !b.classList.contains('dim')); return b && b.dataset.arg; }, names);
  if (!arg) return false; await p.click(`#panel .gc[data-arg="${arg}"]`); return (await T.opt('賣 1')) || (await T.opt('全賣'));
}
const choice = async (p, txt) => { const l = p.locator('#onmap .opt:not([disabled])', { hasText: txt }).first(); if (!await l.count()) return false; await l.click(); await T.idle(); return true; };
const tut = (p) => p.evaluate(() => (S.tut ? { i: S.tut.i, id: TUT[S.tut.i].id, ph: S.tut.ph, box: document.getElementById('tutbox').textContent } : { i: -1, id: '', box: '' }));
const tgt = (p) => p.evaluate(() => tutTargets().at[0] || null);
const fightNear = (p) => async () => (await p.evaluate(() => S.ents.some(e => !e.dead && isHostile(e) && e.aw && mdist(e, P) <= 4))) && (await T.fight(6, 150, true)) > 0;

(async () => {
  const t0 = Date.now(); T.limit(2400); const p = await T.open({ tut: 1 });
  p.on('pageerror', e => console.log('     ' + (e.stack || e.message).split('\n').slice(0, 4).join(' ← ')));
  ok(/你的樣子/.test(await T.title()), '開新局先選樣子：' + await T.title()); await T.shot('look'); await T.opt('就這樣');
  // 開場：五張，空白鍵一張一張看
  ok(await p.evaluate(() => !!document.getElementById('intro')), '選完樣子播開場');
  for (let i = 0; i < 5; i++) { await p.waitForTimeout(1000); if (i === 0 || i === 3) await T.shot('intro' + (i + 1)); await p.keyboard.press('Space'); }
  ok(await p.evaluate(() => !document.getElementById('intro')) && /西山道/.test(await T.title()), '開場看完，出西山道的開場面板：' + await T.title()); await T.shot('open');
  await T.opt('上路'); ok(!await T.title(), '按「上路」');
  let s = await tut(p); ok(s.id === 'sign' && /方向鍵/.test(s.box), '左上教學框：' + s.box); await T.shot('box');

  // 一、西山道
  ok(await T.bumpObj(await p.evaluate(() => XS_SIGN)), '走到路牌、撞它'); await T.esc();
  s = await tut(p); ok(s.id === 'wood', '讀了路牌，下一步撿柴：' + s.box); await T.shot('sign');
  for (let i = 0; i < 6 && (await tut(p)).id === 'wood'; i++) { const t = await tgt(p); if (!t) break; await T.bumpObj(t); await T.idle(); }
  s = await tut(p); ok(s.id === 'fruit', '撞樹撿了柴：' + s.box);
  for (let i = 0; i < 4 && (await tut(p)).id === 'fruit'; i++) { const t = await tgt(p); if (!t) break; await T.bumpObj(t); await T.idle(); }
  s = await tut(p); ok(s.id === 'eat', '採了野莓，肚子餓：' + s.box); await T.shot('berry');
  ok(await T.useItem('野莓', '吃'), '開背包吃野莓'); s = await tut(p); ok(s.id === 'fire', '吃了，下起小雨：' + s.box);
  ok(await T.walkTo(await p.evaluate(() => XS_FIRE)), '走到路北的空地');
  await p.keyboard.press('KeyR'); await p.waitForFunction(() => !!PANEL);
  ok(await T.opt('生火'), '露宿選單「生火」'); await T.idle(); await T.esc();
  s = await tut(p); ok(s.id === 'stick', '火生起來了：' + s.box); await T.shot('fire');
  ok(await T.walkTo(await p.evaluate(() => XS_BRANCH)), '走到樹枝上'); await T.press('KeyG');
  ok(await T.useItem('粗樹枝', '裝備'), '開背包裝上粗樹枝'); s = await tut(p); ok(s.id === 'fight', '裝上了，小狼擋路：' + s.box);
  await T.walkTo(await p.evaluate(() => { const w = tutCubE(); return [w.x, w.y]; }), 1); await T.shot('cub');
  await T.fight(12, 200, true); s = await tut(p); ok(s.id === 'skin', '打死了小狼：' + s.box + '｜' + await T.lastLog());
  const corpse = await p.evaluate(() => { const w = tutCubE(); return w && [w.x, w.y]; });
  ok(!!corpse && await T.bumpObj(corpse), '撞屍體割肉'); await T.idle();
  s = await tut(p); ok(s.id === 'roast' && await T.count('meat') >= 1, '割下肉：' + s.box);
  let fire = await p.evaluate(() => { const f = tutFireNear(); return f && [f.x, f.y]; });
  if (!fire) { await T.walkTo(await p.evaluate(() => XS_FIRE)); await p.keyboard.press('KeyR'); await p.waitForFunction(() => !!PANEL); await T.opt('生火'); await T.idle(); await T.esc(); fire = await p.evaluate(() => { const f = tutFireNear(); return f && [f.x, f.y]; }); }
  ok(!!fire && await T.bumpObj(fire), '撞營火'); ok(await choice(p, '烹食'), '營火選單「烹食」');
  await p.locator('#panel [data-act="rec"][data-arg="r_ra"]').first().click(); await T.shot('roast');
  await p.keyboard.press('Enter'); await p.keyboard.press('Space'); await p.waitForFunction(() => !MGAME); await T.idle(); await T.esc();
  s = await tut(p); ok(s.id === 'cart' && /車聲/.test(s.box), '烤了肉，前面有車聲：' + s.box);
  ok(await T.bumpEnt(await near('xs_driver')(p)), '撞車把式'); ok(await T.hb('幫他推車'), '選「幫他推車」'); await T.idle(); await T.esc();
  s = await tut(p); ok(s.id === 'push', '下一步推車：' + s.box); await T.shot('cart');
  const cart = await p.evaluate(() => XS_CART);
  for (let i = 0; i < 6 && (await tut(p)).id === 'push'; i++) { await T.bumpObj(cart); await T.idle(); }
  s = await tut(p); ok(s.id === 'ride', '推了三下，車出來了：' + s.box);
  ok(await T.bumpEnt(await near('xs_driver')(p)), '撞車把式'); ok(await T.hb('上車'), '按「上車」'); await T.idle(); await p.waitForTimeout(2200);
  s = await tut(p); ok(s.id === 'map' && await p.evaluate(() => mapId() === 'xikou'), '進了溪口村，車把式交代看地圖：' + s.box); await T.shot('village');

  // 二、溪口村
  await p.keyboard.press('KeyM'); await p.waitForFunction(() => !!PANEL); ok(/地圖/.test(await T.title()), 'M 開地圖：' + await T.title()); await T.shot('map'); await T.esc();
  s = await tut(p); ok(s.id === 'sell', '看了地圖，去找雜貨郎：' + s.box);
  ok(await T.bumpEnt(await near('xk_peddler')(p)), '撞雜貨郎'); await T.esc();
  ok(await T.bumpEnt(await near('xk_peddler')(p)), '再撞雜貨郎'); await T.hb('買賣');
  ok(await sellOne(p, ['狼皮', '獸皮', '生肉', '烤肉', '柴', '鎬']), '賣一樣東西'); await T.shot('sell');
  ok(await buy(p, '乾餅', 1) === 1, '買一個乾餅'); await T.esc();
  s = await tut(p); ok(s.id === 'herb', '下一步找藥婆：' + s.box);
  ok(await T.bumpEnt(await near('xk_herbwoman')(p)), '撞藥婆'); await T.esc();
  for (let i = 0; i < 4 && await T.count('herb_zx') < 2; i++) { const h = await p.evaluate(() => tutHerbs()[0]); if (!h) break; await T.bumpObj(h); await T.idle(); }
  ok(await T.count('herb_zx') >= 2, '北林採到止血草 ' + await T.count('herb_zx')); await T.shot('herb');
  ok(await T.bumpEnt(await near('xk_herbwoman')(p)), '回去交給藥婆'); await T.esc(); s = await tut(p); ok(s.id === 'brew', '藥婆交代煉藥：' + s.box);
  ok(await T.bumpObj([62, 31]), '撞藥爐'); ok(/藥/.test(await T.title()), '開煉藥面板：' + await T.title());
  for (let i = 0; i < 2 && !await p.evaluate(() => !!PANEL.rid); i++) { const b = p.locator('#panel .gc[data-act="add"][data-arg="herb_zx"]:not(.dim)').first(); if (await b.count()) await b.click(); }
  await T.shot('brew'); const mkb = p.locator('#panel [data-act="make"]:not([disabled])');
  if (ok(await mkb.count() > 0, '「煉」按得下去')) { await mkb.click(); await p.keyboard.press('Space'); await p.waitForFunction(() => !MGAME); await T.idle(); }
  await T.esc(); s = await tut(p); ok(s.id === 'guard' && await T.count('pot_hp') >= 1, '煉出金創藥水，下一步找獵戶：' + s.box);
  ok(await T.bumpEnt(await near('xk_hunter')(p)), '撞獵戶'); await T.esc();
  ok(await T.walkTo([39, 34]), '走到木人樁旁');
  for (let i = 0; i < 4 && (await tut(p)).id === 'guard'; i++) await T.press('KeyZ');
  s = await tut(p); if (s.id === 'wolf' && s.ph === 'go') { await T.bumpEnt(await near('xk_hunter')(p)); await T.esc(); s = await tut(p); }
  ok(s.id === 'wolf' && s.ph === 'do', 'Z 練了兩下，獵戶交代打狼：' + s.box); await T.shot('guard');
  await T.walkTo(await p.evaluate(() => { const w = tutWolfE(); return [w.x, w.y]; }), 1, fightNear(p));
  await T.fight(30, 300, true); s = await tut(p);
  ok(s.id === 'wolf' && s.ph === 'back', '打死了狼，回去交：' + s.box + '｜' + await T.lastLog()); await T.shot('wolf');
  ok(await T.bumpEnt(await near('xk_hunter')(p)), '回去找獵戶'); await T.esc(); s = await tut(p); ok(s.id === 'wait', '下一步回客店：' + s.box);
  ok(await T.bumpEnt(await near('xk_innwife')(p)), '走回客店撞大娘'); await T.esc();   // 她會走動：撞上去才算數
  ok(await p.evaluate(() => S.tut.ph === 'do'), '大娘交代等一會兒');
  for (let i = 0; i < 6 && (await tut(p)).id === 'wait'; i++) await T.press('Space');   // 上一步的動畫還沒完時那一下不算：沒換步就再按
  s = await tut(p); ok(s.id === 'rest', '空白鍵等了三下，湯好了：' + s.box);
  await T.press('KeyR'); s = await tut(p); ok(s.id === 'chief' && !await T.title(), '客店裡按 R 坐下歇了一個時辰：' + s.box);
  // 村長走過來；夜裡他睡了就坐著等天亮
  ok(await T.waitFor(() => { const c = S.ents.find(e => e.def === 'xk_chief'); return mdist(c, P) <= 2; }, 20, null, 'KeyR'), '村長走到身邊 ' + (await T.st()).hh);
  for (let i = 0; i < 4 && !/交代/.test(await T.title()); i++) {   // 夜裡回房的人會跟村長換位，把他擠開一格：再走過去撞
    await T.walkTo(await p.evaluate(() => { const c = S.ents.find(e => e.def === 'xk_chief'); return [c.x, c.y]; }), 1);
    const cd = await p.evaluate(() => { const c = S.ents.find(e => e.def === 'xk_chief'); return [c.x - P.x, c.y - P.y]; });
    if (T.KEY[cd.join(',')]) await T.press(T.KEY[cd.join(',')]);
  }
  ok(/交代/.test(await T.title()), '村長的交代面板：' + await T.title()); await T.shot('chief');
  await T.opt('記住了'); s = await tut(p); ok(s.id === 'board', '下一步上車：' + s.box);
  ok(await T.bumpEnt(await near('xk_driver')(p)), '撞車把式'); ok(await T.hb('上車'), '按「上車」'); await T.idle();
  await p.waitForTimeout(2200);
  const st = await T.st(); ok(st.map === 'wild' && /灰窯/.test(await T.title()), `到了灰窯驛站 ${st.x},${st.y} ${st.hh}`);
  ok(await p.evaluate(() => S.flags.tutDone === 1 && !S.tut), 'S.flags.tutDone、教學收掉'); await T.shot('arrive');
  await T.opt('下車'); ok(!await T.title(), '按「下車」');

  ok(!T.errs.length, '沒有錯誤 ' + T.errs.slice(0, 3).join(' | '));
  console.log(`keys5 ${T.fail ? 'FAIL' : 'ok'}（${T.checks} 項、截圖 ${T.shots} 張，${((Date.now() - t0) / 1000) | 0} 秒）`);
  await T.close(); process.exit(T.fail ? 1 : 0);
})();
