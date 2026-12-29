// V2-RA／V2-PG 真按鍵第五輪：開新局的教學從頭走到灰窯驛站。只用鍵盤滑鼠、不開 ACT_FAST，規則亂數固定種子（keylib.js）；evaluate 只讀狀態（找人、找路、看面板）。
// 流程：選樣子 → 開場動畫（空白鍵一張一張看完）→ 西山道開場面板「上路」→ 撞路牌 → 撞樹兩下撿柴（第一下只冒說明）→ 撞野莓叢 → I 吃 → 下雨 R 生火 → G 撿樹枝、I 裝備
// → Q 打小狼 → 撞屍體割肉 → 撞營火烹食烤肉 → 撞車把式「幫他推車」→ 撞車推一把 →「上車」進溪口村（槐樹下）→ M 地圖 → 雜貨郎賣、買
// → 獵戶交代、打狼（自己收）→ 村長找過來交代 → 車把式趕車過來「上車」→ 灰窯驛站（第 1 日下午，7Q）。
// → 揭委託 → 石敢 → 買生鐵、上鐵砧打短刃 → 客棧住一晚（第 51 批 V2-C2）。
// 截圖到 /tmp/v2lf/keys5_NN_名稱.png（SHOTS=0 不截圖；SHOTDIR 換資料夾）。
const { mk } = require('./keylib');
const T = mk('keys5', process.env.SHOTDIR || '/tmp/v2lf'), ok = T.ok;
// 每讀一次教學的狀態就順便量：左上的框、右欄那一列放不放得下，有沒有兩層括號、蓋到訊息列（第 51 批 V2-C2）
const bad = new Set(), steps = new Set();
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
const tut = async (p) => { const r = await p.evaluate(() => { if (!S.tut) return { i: -1, id: '', box: '', bad: [] }; const b = document.getElementById('tutbox'), t = b.textContent, bad = [], q = b.getBoundingClientRect();
  if (/（[^）]*（/.test(t)) bad.push('兩層括號'); if (/undefined|NaN/.test(t)) bad.push('字壞了'); if ([...b.children].some(c => c.scrollWidth > c.clientWidth + 1)) bad.push('框放不下'); if (q.bottom > logEl.getBoundingClientRect().top) bad.push('蓋到訊息列');
  if ([...gnowEl.querySelectorAll('small')].some(c => c.scrollWidth > c.clientWidth + 1)) bad.push('右欄截斷'); return { i: S.tut.i, id: TUT[S.tut.i].id, ph: S.tut.ph, box: t, bad }; });
  if (r.id) steps.add(r.id); for (const x of r.bad) bad.add(r.id + ' ' + x); return r; };
const tgt = (p) => p.evaluate(() => tutTargets().at[0] || null);
const fightNear = (p) => async () => (await p.evaluate(() => S.ents.some(e => !e.dead && isHostile(e) && e.aw && mdist(e, P) <= 4))) && (await T.fight(6, 150, true)) > 0;

(async () => {
  const t0 = Date.now(); T.limit(2400); const p = await T.open({ tut: 1 });
  p.on('pageerror', e => console.log('     ' + (e.stack || e.message).split('\n').slice(0, 4).join(' ← ')));
  ok(/你是哪一族/.test(await T.title()), '開新局先選種族：' + await T.title()); await T.shot('race'); await p.keyboard.press('Enter');
  ok(/你是男是女/.test(await T.title()), '再選男女：' + await T.title()); await p.keyboard.press('Enter');
  ok(/你的樣子/.test(await T.title()), '再選樣子：' + await T.title()); await T.shot('look'); await T.opt('就這樣');
  ok(/你的名字/.test(await T.title()), '取名字：' + await T.title()); await T.shot('name'); await T.opt('就叫這個名字');
  // 開場：五張，空白鍵一張一張看
  ok(await p.evaluate(() => !!document.getElementById('intro')), '選完樣子播開場');
  for (let i = 0; i < 5; i++) { await p.waitForTimeout(1000); if (i === 0 || i === 3) await T.shot('intro' + (i + 1)); await p.keyboard.press('Space'); }
  ok(await p.evaluate(() => !document.getElementById('intro')) && /西山道/.test(await T.title()), '開場看完，出西山道的開場面板：' + await T.title()); await T.shot('open');
  await T.opt('上路'); ok(!await T.title(), '按「上路」');
  let s = await tut(p); ok(s.id === 'sign' && /方向鍵/.test(s.box), '左上教學框：' + s.box); await T.shot('box');

  // 一、西山道
  ok(await T.bumpObj(await p.evaluate(() => XS_SIGN)), '走到路牌、撞它'); await T.esc();
  s = await tut(p); ok(s.id === 'wood', '讀了路牌，下一步撿柴：' + s.box); await T.shot('sign');
  const tr = await tgt(p); await T.walkTo(tr, 1); const tt0 = await p.evaluate(() => S.t); await T.bumpObj(tr);
  ok(await p.evaluate((t0) => S.t === t0 && !ACT && SAYS.some(s => /再撞一下或按 F：撿柴/.test(s.all)), tt0), '撞樹第一下只冒說明（再撞一下或按 F），不花時間'); await T.shot('tree1');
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
  ok(!!corpse && await T.bumpObj(corpse), '撞屍體'); ok(await p.evaluate(() => !ACT && SAYS.some(s => /再撞一下或按 F：剝皮/.test(s.all))), '撞屍體第一下只冒說明');
  ok(await T.bumpObj(corpse), '再撞一下割肉'); await T.idle();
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
  s = await tut(p); ok(s.id === 'ride', '推了一把，車出來了：' + s.box);
  ok(await T.bumpEnt(await near('xs_driver')(p)), '撞車把式'); ok(await T.hb('上車'), '按「上車」'); await T.idle(); await p.waitForTimeout(2200);
  s = await tut(p); ok(s.id === 'map' && await p.evaluate(() => mapId() === 'xikou'), '進了溪口村，在槐樹下下車，自己看地圖：' + s.box); await T.shot('village');

  // 二、溪口村
  await p.keyboard.press('KeyM'); await p.waitForFunction(() => !!PANEL); ok(/地圖/.test(await T.title()), 'M 開地圖：' + await T.title()); await T.shot('map'); await T.esc();
  s = await tut(p); ok(s.id === 'sell', '看了地圖，去找雜貨郎：' + s.box);
  ok(await T.bumpEnt(await near('xk_peddler')(p)), '撞雜貨郎'); await T.esc();
  ok(await T.bumpEnt(await near('xk_peddler')(p)), '再撞雜貨郎'); await T.hb('買賣');
  ok(await sellOne(p, ['狼皮', '獸皮', '生肉', '烤肉', '柴', '鎬']), '賣一樣東西'); await T.shot('sell');
  ok(await buy(p, '乾餅', 1) === 1, '買一個乾餅'); await T.esc();
  s = await tut(p); ok(s.id === 'wolf' && s.ph === 'go', '下一步找獵戶：' + s.box);
  ok(await T.bumpEnt(await near('xk_hunter')(p)), '撞獵戶'); await T.esc();
  s = await tut(p); ok(s.id === 'wolf' && s.ph === 'do' && /Z/.test(s.box) && await T.count('pot_hp') >= 1, '獵戶交代打狼（教 Z）、給一瓶藥：' + s.box); await T.shot('hunter');
  const wolfDead = () => p.evaluate(() => !!tutWolfE().dead), fn = fightNear(p);
  await T.walkTo(await p.evaluate(() => { const w = tutWolfE(); return [w.x, w.y]; }), 1, async (k) => (await wolfDead() ? 'stop' : fn(k)));   // 打死了就不再往牠原本的位置走（踩上屍體會剝皮一個時辰）
  if (!await wolfDead()) await T.fight(30, 300, true); s = await tut(p);
  ok(s.id === 'chief', '打死了狼，不用回去交；村長找過來：' + s.box + '｜' + await T.lastLog()); await T.shot('wolf');
  ok(await p.evaluate(() => { const c = S.ents.find(e => e.def === 'xk_chief'); return mdist(c, P) <= 4; }), '村長就在身邊 ' + (await T.st()).hh);
  for (let i = 0; i < 4 && !/交代/.test(await T.title()); i++) {   // 撞村長：交代是一張面板（不是頭上的按鈕），bumpEnt 會把它關掉，自己走過去撞
    await T.walkTo(await p.evaluate(() => { const c = S.ents.find(e => e.def === 'xk_chief'); return [c.x, c.y]; }), 1);
    const cd = await p.evaluate(() => { const c = S.ents.find(e => e.def === 'xk_chief'); return [c.x - P.x, c.y - P.y]; });
    if (T.KEY[cd.join(',')]) await T.press(T.KEY[cd.join(',')]);
  }
  ok(/交代/.test(await T.title()), '村長的交代面板：' + await T.title()); await T.shot('chief');
  await T.opt('記住了'); s = await tut(p); ok(s.id === 'board' && /車把式/.test(s.box), '下一步上車，車把式趕車過來：' + s.box);
  ok(await p.evaluate(() => { const c = S.ents.find(e => e.def === 'xk_driver'); return mdist(c, P) <= 4; }), '車把式就在身邊');
  ok(await T.bumpEnt(await near('xk_driver')(p)), '撞車把式'); ok(await T.hb('上車'), '按「上車」'); await T.idle();
  await p.waitForTimeout(2200);
  const st = await T.st(); ok(st.map === 'wild' && /灰窯/.test(await T.title()), `到了灰窯驛站 ${st.x},${st.y} ${st.hh}`);
  const at = await p.evaluate(() => ({ d: day(), h: hour(), gold: P.gold }));
  // 照直走 14:40 上下到；機器人走去找車把式的路上有時會撞到狼屍兩下、順手割了肉（約 1 小時），所以放寬到 16 點
  ok(at.d === 1 && at.h < 16, `第 1 日下午 16 點前到（7Q）：第 ${at.d} 日 ${st.hh}`);
  ok(at.gold >= 50 && at.gold <= 75, '到站身上約 60 兩：' + at.gold);
  ok(await p.evaluate(() => S.flags.tutDone === 1 && !S.tut), 'S.flags.tutDone、教學收掉'); await T.shot('arrive');
  await T.opt('下車'); ok(!await T.title(), '按「下車」');
  ok(steps.size >= 16 && !bad.size, `教學 ${steps.size} 步的字都放得下、沒有兩層括號 ${[...bad].join('、')}`);

  // 三、教學結束後的第一個小時：揭委託 → 鐵鋪買鐵、上鐵砧打一件 → 客棧住店
  const txt = () => p.evaluate(() => panelEl.innerText.replace(/\s+/g, ' ').slice(0, 700));
  ok(await T.bumpObj(await p.evaluate(() => [QB_BOARD.yx_hy.x, QB_BOARD.yx_hy.y])) && /委託榜/.test(await T.title()), '撞委託榜：' + await T.title());
  const row = (t) => p.locator('#panel .opt, #panel button', { hasText: t }).first().click(), road = () => p.evaluate(() => (panelEl.innerText.match(/來回[^\n]*/) || [''])[0]);
  await row('古窯清理'); const rd = await road(); await T.shot('board'); ok(/^來回約 \d+ 小時$/.test(rd.trim()), '古窯清理的路程是一個數：' + rd); await row('灰髯狼 ×3');
  ok(await T.opt('接下'), '接下一張'); await T.esc();
  ok(await p.evaluate(() => activeQuests().length >= 1), '手上有委託 ' + await T.lastLog()); await T.shot('quest');
  ok(await T.bumpEnt(await near('np_shigan')(p)), '撞石敢'); ok(/兩塊生鐵，天星分號有/.test(await T.lastLog()), '石敢交代怎麼打、去哪買生鐵'); await T.shot('smith'); await T.esc();
  ok(await T.bumpEnt(await near('np_qian')(p)), '撞錢四海'); await T.hb('買賣'); ok(await buy(p, '生鐵', 2) === 2, '買兩塊生鐵，剩 ' + (await T.st()).gold + ' 兩'); await T.shot('iron'); await T.esc();
  ok(await T.bumpObj([99, 23]), '撞鐵砧'); if (!await T.title()) await T.press('KeyF'); ok(/打造/.test(await T.title()), '打造面板');
  await p.locator('#panel [data-act="rec"]').first().click(); await T.shot('anvil');
  await p.keyboard.press('Enter'); for (let i = 0; i < 40 && await p.evaluate(() => !!MGAME); i++) { await p.keyboard.press('Space'); await p.waitForTimeout(150); } await T.idle(); await T.shot('forged'); await T.esc();
  ok(await p.evaluate(() => P.inv.some(i => /刃/.test(itemName(i)))), '打出一把短刃 ' + await T.lastLog());
  ok(await T.bumpEnt(await near('np_liu')(p)), '撞柳三娘'); for (let i = 0; i < 12 && await p.evaluate(() => headWait()); i++) await p.keyboard.press('Space');
  await p.hover('#onmap .hb[data-act="room"]'); await T.shot('inn'); const wake = await p.evaluate(() => (/睡到 (\d\d:\d\d)/.exec(hmEl.querySelector('.hb[data-act="room"]').dataset.tip) || [])[1]), g0 = (await T.st()).gold;
  ok(await T.hb('住宿'), '選「住宿」'); await T.idle(); await T.esc(); await T.shot('room'); const s1 = await T.st();
  ok(!!wake && s1.hh.slice(0, 2) === wake.slice(0, 2) && s1.gold === g0 - 8, `住一晚 8 兩，寫睡到 ${wake}，醒來 ${s1.hh}`);
  ok(!T.errs.length, '沒有錯誤 ' + T.errs.slice(0, 3).join(' | '));
  console.log(`keys5 ${T.fail ? 'FAIL' : 'ok'}（${T.checks} 項、截圖 ${T.shots} 張，${((Date.now() - t0) / 1000) | 0} 秒）`);
  await T.close(); process.exit(T.fail ? 1 : 0);
})();
