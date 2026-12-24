// V2-8I、8O 種族：八族的每個效果量得到、舊存檔是人族、快速開局不問、選族畫面用真鍵盤走完、存讀檔後種族還在、初見外族多一句、孩子不吃短處。
// 用法：node v2/tests/race.js；SHOTS=資料夾 另出選族、角色面板的截圖
const { chromium } = require('playwright');
const path = require('path');
const URL = 'file://' + path.resolve(__dirname, '../index.html'), SHOTS = process.env.SHOTS;
(async () => {
  const b = await chromium.launch(), errs = []; let fails = 0;
  const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
  const open = async (fast) => {
    const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
    p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    if (fast) await p.addInitScript(() => { window.ACT_FAST = true; });
    await p.goto(URL, { timeout: 180000 }); await p.waitForFunction(() => typeof S !== 'undefined' && S && P && typeof PANEL !== 'undefined', null, { timeout: 180000 }); return p;
  };
  const p = await open(1), ev = (f, a) => p.evaluate(f, a);
  let r = await ev(() => {
    newGame(); closePanel(); const pan = !!PANEL, sv = JSON.parse(serialize());
    const old = [raceOf(P), 'race' in sv.player]; loadState(JSON.stringify(sv));
    return { pan, old, now: raceOf(P), other: [raceOf(null), raceOf({}), raceOf({ race: 'fox' }), raceOf({ race: 'xx' }), raceOf(S.ents.find(e => e.k === 'npc'))] };
  });
  ok(!r.pan && r.old[0] === 'human' && !r.old[1] && r.now === 'human', '快速開局不問；沒有 P.race 的存檔是人族');
  ok(r.other.join() === 'human,human,fox,human,human', 'raceOf 玩家、NPC、look 都能丟 ' + r.other);

  // 每一族量同一組數字，跟「沒有加成」比
  const M = await ev(() => {
    const wx = SHL_TIME.weatherHere; const out = {}, near = (v) => Math.round(v * 1000) / 1000;
    for (const id of XI_IDS) {
      newGame(); closePanel(); xiSet(id); SHL_TIME.weatherHere = () => 'clear'; P.look = PL_DEF(); xiSet(id); const o = out[id] = {};
      const cls = (f) => { try { return f(); } catch (e) { return 'ERR ' + e.message; } };
      o.hp = maxHp(); o.hpNow = P.hp; o.kou = P.attr.kou; o.carry = carryCap(); o.food = near(satRate({})); o.dodge = near(dodgeChance()); o.spd = playerSpeed();
      P.prof.cai = { lv: 0, xp: 0 }; o.xp = near(gainProf('cai', 1));
      o.buy = near(xiBuy()); o.sell = near(xiSell()); o.dmg = weaponDmg().join(); o.trap = near(trapDetP()); o.hit0 = near(hitChance());
      for (const a in P.attr) P.attr[a] = 20; const tr = ITEMS.axe2h.two; addItem('axe2h', 1); const h0 = hitChance(); equip('axe2h'); o.two = [!!tr, near(hitChance() - h0)]; for (const a in P.attr) P.attr[a] = 10; P.attr.kou = o.kou;
      // 冷：冬天野外
      P.x = 12; P.y = 40; S.t = (T => T)(3 * SHL_DATA.TIME.SEASON_DAYS * 1440 + 600); o.out = exposure(); o.cold = near(coldRate()); o.fatW = near(sickFx().fatMult);
      S.t = SHL_DATA.TIME.SEASON_DAYS * 1440 + 720; o.fatS = near(sickFx().fatMult); S.log.length = 0; xiStep(); xiStep(); o.say = S.log.filter(l => l.t === RACES[id].on).length;
      o.dry = near(elDryRate(P));
      o.camp = near(sleepInfo().rec); elOn(P, 'fire', null, { quiet: 1 }); o.burn = P.el && P.el.fire || 0; delete P.el;
      { const C0 = sickChance; let got = 0; for (let i = 0; i < 1500; i++) got += gatherYield({ item: 'herb_zx', kind: 'herb' }); o.gat = got; P.inv = P.inv.filter(x => x.id !== 'herb_zx'); sickChance = (i, q) => { o.chl = near(q); return 0; }; P.sick = null; sickCatch('fenghan', .4, 'cold'); sickChance = C0; P.sick = null; }
      o.fatHomeNight = 0; S.t = 23 * 60; o.sight = lightVal(); S.t = 720;
      // 濕
      o.pace0 = near(sickFx().pace); elOn(P, 'wet', null, { quiet: 1 }); o.paceW = near(sickFx().pace); delete P.el;
      // 火、冰
      o.fire = cls(() => { elOn(P, 'fire', null, { quiet: 1 }); const f = elHas(P, 'fire'); delete P.el; const h = P.hp; elDmg(P, 10, 'fire', 'x'); const d = h - P.hp; P.hp = h; return [f, d]; });
      elOn(P, 'ice', null, { quiet: 1 }); o.chill = P.el.chill; elOn(P, 'ice', null, { quiet: 1 }); o.frz = P.el.frz; delete P.el;
      const foe = (atk) => { const e = { k: 'mon', mon: 'corpse' }, F = EL_FOE.corpse; EL_FOE.corpse = { weak: [], immune: [], atk }; XI_ATK = elFoe(e).atk; const v = hurtMult(); XI_ATK = ''; EL_FOE.corpse = F; return near(v); };
      o.hurt = [foe(''), foe('fire'), foe('ice')].map(v => near(v / hurtMult()));
      // 陷阱
      P.hp = maxHp(); { const h = P.hp; trapSpring('rock'); o.spring = h - P.hp; } P.hp = maxHp();
      // 坐騎
      S.mount = { own: 1, n: '棗兒', map: mapId(), x: P.x, y: P.y, ride: 1 }; o.mt = ['time', 'spd', 'fall'].map(k => near(mtStat(k))); { const h = P.hp; mountFall(); o.fallHp = Math.round(h - P.hp); } S.mount = { own: 0 };
      window.ZQ_SEQ = null; const zk = Object.keys(ZQ_CATCH)[0]; zqTame({ zq: zk, id: 9999, x: P.x + 1, y: P.y }); o.lim = ZQ_T.lim; ZQ_T = null; closePanel();
      // 製作
      const c = craftNew('yao', 'fire'); addItem('herb_zx', 12); c.input = { herb_zx: 12 }; o.pOk = near(craftPlan(c).pOk); o.odds = Object.values(craftOdds(c, { mut: 0 }, craftCompute('yao', { herb_zx: 3 }, c.lead, c.method), null, 'cf_hp')).map(near).join();
    }
    // 暗門：奇肱不用問就認得
    newGame(); xiSet('qigong'); out.mark = ODEF[O.NSB_MARK].hint().act; xiSet('human'); out.mark0 = ODEF[O.NSB_MARK].hint().act;
    // 換族不會把口才越疊越高
    xiSet('fox'); xiSet('fox'); xiSet('human'); out.kou = P.attr.kou;
    SHL_TIME.weatherHere = wx; return out;
  });
  const H = M.human, X = (id, m, c) => ok(c, `${RN[id]}：${m} ${JSON.stringify(M[id])}`.slice(0, c ? 60 : 1200)), RN = await ev(() => Object.fromEntries(XI_IDS.map(i => [i, RACES[i].n])));
  ok(Math.abs(H.xp / M.fox.xp - 1.1) < .01, `人族：經驗多一成（${H.xp}／${M.fox.xp}）`);
  X('human', '其他都照舊', H.buy === 1 && H.sell === 1 && H.fire[0] && H.spring > 0 && H.mt.join() === '0.5,1.4,0.25' && H.two[0] && H.two[1] === 0 && H.fatW === 1 && H.fatS === 1 && H.out === 'outdoor' && H.cold > 0);
  const F = M.fox; X('fox', '口才、買賣、夜眼、生命', F.kou === 13 && F.buy === .97 && F.sell === 1.03 && F.sight === H.sight + 2 && F.hp === Math.round(H.hp * .9) && F.hpNow <= F.hp);
  const Q = M.kuafu; X('kuafu', '負重、近戰、耐寒、食量、怕熱', Q.carry === Math.round(H.carry * 1.3) && Q.dmg !== H.dmg && Math.abs(Q.cold - H.cold / 2) < .01 && Math.abs(Q.food - H.food * 1.3) < .01 && Q.fatS === 1.3 && Q.fatW === 1 && Q.say === 1);
  const W = M.baimin; X('baimin', '馴服、坐騎、買貴', W.lim === H.lim + 1 && W.mt.join() === '0.45,1.54,0.17' && W.buy === 1.06 && W.sell === 1);
  const Y = M.yanhuo; X('yanhuo', '不著火、火傷四成、怕冷、冰傷', !Y.fire[0] && Y.fire[1] === 4 && Y.fatW === 1.3 && Y.fatS === 1 && Math.abs(Y.cold - H.cold * 1.4) < .01 && Y.hurt.join() === '1,0.4,1.25' && Y.chill === 2 * H.chill && Y.frz === H.frz + 1);
  const U = M.yumin; X('yumin', '腳程、閃避、陷阱與摔馬不傷、負重、濕翅膀', U.pace0 === 1.1 && U.paceW === .825 && U.spd > H.spd * 1.05 && Math.abs(U.dodge - H.dodge - .06) < .001 && U.spring === 0 && U.fallHp === 0 && H.fallHp > 0 && U.carry === Math.round(H.carry * .75));
  const G = M.qigong; X('qigong', '製作、陷阱、暗門、雙手兵器', H.pOk < 1 && Math.abs((1 - G.pOk) - (1 - H.pOk) / 2) < .002 && G.odds !== H.odds && Math.abs(G.trap - H.trap - .25) < .001 && G.two[1] === -.15 && M.mark === '推暗門' && M.mark0 === '看記號');
  const A = M.maomin; X('maomin', '採集、露宿、風寒、濕與火的時間', Math.abs(A.gat / H.gat - 1.15) < .03 && Math.abs(A.camp / H.camp - 1.2) < .01 && H.chl === .4 && A.chl === .2 && Math.abs(H.dry / A.dry - 1.5) < .02 && H.burn === 4 && A.burn === 6 && A.say === 0 && A.fatW === 1);
  ok(M.kou === 10 && ['kuafu', 'baimin', 'yanhuo', 'yumin', 'qigong', 'maomin'].every(i => M[i].kou === 10), '換族換回來，口才還是 10');

  // 真的買賣價、本族地方的優待、面板上寫得出來
  r = await ev(() => {
    newGame(); closePanel(); const e = S.ents.find(x => shopOf(x) === 'hy_market'), id = SHOPS.hy_market.stock.map(s => s[0]).sort((a, c) => ITEMS[c].v - ITEMS[a].v)[0];
    const p = {}; for (const i of ['human', 'fox', 'baimin']) { xiSet(i); p[i] = [buyPrice(e, id), xiTradeNote()]; }
    xiSet('fox'); gotoMap('qingqiu', 45, 23); const home = [xiBuy(), xiSell(), xiTradeNote()];
    xiSet('human'); return { p, home, hm: xiTradeNote() };
  });
  ok(r.p.fox[0] < r.p.human[0] && r.p.baimin[0] > r.p.human[0] && !r.p.human[1] && /狐民/.test(r.p.fox[1]), '狐民買得便宜、白民買得貴 ' + JSON.stringify(r.p));
  ok(Math.abs(r.home[0] - .97 * .95) < 1e-6 && /自家地方/.test(r.home[2]) && !r.hm, '狐民在青丘再便宜半成 ' + r.home);

  // 初見外族：多一句、只一次；孩子不說；塞一個外族 NPC；同族不說
  r = await ev(() => {
    newGame(); closePanel(); P.karma = 0; S.t = 720; const n = S.ents.filter(x => x.k === 'npc' && !childIs(x) && x.st !== 's' && !tcGreet(x) && !DEF[x.def].shop && !/啞/.test(DEF[x.def].n)), mute = S.ents.find(x => x.k === 'npc' && /啞/.test(DEF[x.def].n)), kid = S.ents.find(childIs), a = n[0], c = n[1], d = n[2];
    const has = (e, race) => { P.x = e.x; P.y = e.y + 1; interactPanel(e); const g = HEAD ? HEAD.line : ''; headClose(); return XI_MEET[race].some(t => g.includes(t.replace('{n}', RACES[raceOf(P)].n))); };
    const o = {}; o.same = has(a, 'human'); c.race = 'fox'; c.aff = 0; o.npc = has(c, 'fox'); o.aff = c.aff; o.npc2 = has(c, 'fox');
    xiSet('yumin'); o.me = has(a, 'human'); o.me2 = has(a, 'human'); d.race = 'yumin'; o.kin = has(d, 'yumin'); o.mute = !!mute && has(mute, 'human'); o.kid = kid ? has(kid, 'human') : false;
    if (kid) kid.race = 'kuafu'; o.kidMod = kid ? [raceMod(kid, 'food'), raceMod(kid, 'dodge')] : [1, 0];
    loadState(serialize()); const a2 = S.ents.find(x => x.id === a.id); o.keep = !!a2.xiM; o.race = raceOf(P); o.lens = XI_IDS.map(i => XI_MEET[i].length).join(); return o;
  });
  ok(!r.same && r.npc && r.aff >= 5 && !r.npc2 && r.me && !r.me2 && !r.kin && !r.kid && !r.mute && r.keep, '初見外族多一句、只一次，孩子不說 ' + JSON.stringify(r));
  ok(r.kidMod.join() === '1,0' && r.race === 'yumin' && r.lens === '4,4,4,4,4,4,4,4', '孩子不吃長短處；存讀檔後種族還在；每族四句');
  // 死後重來沿用；角色面板
  r = await ev(() => { P.look = PL_DEF(); xiSet('fox'); newGame(); const k = [P.race, P.look.race, P.attr.kou, P.hp <= maxHp()]; closePanel(); charPanel(); const t = panelEl.textContent, el = panelEl.querySelector('.xi-me'); return { k, t: /種族/.test(t) && t.includes(RACES.fox.pro) && t.includes(RACES.fox.con), w: el.scrollWidth <= el.clientWidth, body: panelEl.scrollHeight <= panelEl.clientHeight + 1 }; });
  ok(r.k.join() === 'fox,fox,13,true' && r.t && r.w, '重開一局沿用種族；角色面板寫得出長短處 ' + JSON.stringify(r));
  if (SHOTS) await p.screenshot({ path: SHOTS + '/char_panel.png' });
  await p.close();

  // 選族畫面：真的開新局、真鍵盤
  const q = await open(0), st = () => q.evaluate(() => ({ t: PANEL ? panelEl.querySelector('h2').textContent : '', on: (panelEl.querySelector('.xi-c.on b') || {}).textContent, n: panelEl.querySelectorAll('.xi-c').length, fit: panelEl.scrollHeight <= panelEl.clientHeight + 1, box: panelEl.getBoundingClientRect().bottom, race: P.race, look: P.look && P.look.race }));
  r = await st(); ok(r.t === '你是哪一族' && r.n === 8 && r.on === '人族' && r.fit && r.box <= 800, '開新局先問種族，八張卡放得下 ' + JSON.stringify(r));
  await q.keyboard.press('Escape'); ok((await st()).t === '你是哪一族', 'Esc 關不掉（要選）');
  const seen = [r.on]; for (const k of ['ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowRight']) { await q.keyboard.press(k); seen.push((await st()).on); }
  ok(new Set(seen).size === 8, '方向鍵走得到八族 ' + seen);
  await q.keyboard.press('ArrowUp'); ok((await st()).on === '白民', '上下鍵跳一排 ' + (await st()).on);
  await q.locator('.xi-c', { hasText: '厭火人' }).click(); ok((await st()).on === '厭火人', '滑鼠點卡也選得到');
  await q.waitForTimeout(300); if (SHOTS) await q.screenshot({ path: SHOTS + '/race_pick.png' });
  await q.keyboard.press('ArrowLeft'); await q.keyboard.press('ArrowRight'); await q.keyboard.press('ArrowRight'); r = await st(); ok(r.on === '羽民', '鍵盤接著選 ' + r.on);
  await q.keyboard.press('Enter'); r = await st(); ok(r.t === '你的樣子' && r.race === 'yumin', 'Enter 選定，接著選樣子 ' + JSON.stringify(r)); if (SHOTS) await q.screenshot({ path: SHOTS + '/look_after.png' });
  await q.keyboard.press('Digit1'); await q.waitForFunction(() => !PANEL || panelEl.querySelector('h2').textContent !== '你的樣子'); r = await st(); ok(r.look === 'yumin', '樣子帶著種族 ' + r.look);
  await q.reload(); await q.waitForFunction(() => typeof S !== 'undefined' && S && P); r = await st(); ok(r.race === 'yumin' && r.look === 'yumin', '重新整理後種族還在 ' + JSON.stringify(r));

  ok(!errs.length, '沒有頁面錯誤 ' + errs.slice(0, 3).join(' | '));
  await b.close(); console.log(fails ? `FAIL ${fails}` : 'ALL OK'); process.exitCode = fails ? 1 : 0;
})();
