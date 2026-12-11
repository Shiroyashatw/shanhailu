// V2-QD 真按鍵第四輪（生活玩法）：只用鍵盤滑鼠、不開 ACT_FAST，規則亂數固定種子（keylib.js）。evaluate 只讀狀態，或佈置開局條件（放一隻狼、給盤纏、固定釣上什麼）。
// 一、打獵→剝皮→烤肉：天星分號買獵刀、火折子、柴 → 出南門（旁邊放一隻灰髯狼）打死 → 撞屍體剝皮取肉 → R 生火 → 撞營火「烹食」照方子烤 → 吃
// 二、釣魚→賣魚：天星分號買竹釣竿、蚯蚓 → 走到最近的魚影、撞水面下竿（FISH_FORCE 固定上鉤）→ 拉竿按 1／2／3 → 灰窯早市的魚攤賣魚
// 三、種一輪止血草：天星分號買鋤頭 → 青霧藥林找老藥農買種子、租一畦藥田 → 撞田翻土、下種、澆水 → 請老藥農代澆 → 回鎮住店一晚一晚睡到熟 → 回去收成
// 截圖到 /tmp/v2lf/keys4_NN_名稱.png（SHOTS=0 不截圖）。SEG=1,2,3 只跑其中幾段。
const { mk } = require('./keylib');
const T = mk('keys4', '/tmp/v2lf'), ok = T.ok;
const SEG = (process.env.SEG || '1,2,3').split(',');
const near = (def) => (p) => p.evaluate((def) => { const e = S.ents.find(e => e.def === def && !e.dead); return e && e.id; }, def);
async function buy(p, name, n) {
  let got = 0;
  for (let i = 0; i < n; i++) {
    const arg = await p.evaluate((name) => { const b = Array.from(panelEl.querySelectorAll('.gc[data-arg^="b"]')).find(b => b.getAttribute('aria-label').includes(name) && !b.querySelector('.br.no')); return b && b.dataset.arg; }, name);
    if (!arg) break; await p.click(`#panel .gc[data-arg="${arg}"]`); if (!await T.opt('買 1')) break; got++;
  }
  return got;
}
async function sellAll(p, names) {
  const sold = [];
  for (let i = 0; i < 12; i++) {
    const arg = await p.evaluate((names) => { const b = Array.from(panelEl.querySelectorAll('.gc[data-arg^="s"]')).find(b => names.some(n => b.getAttribute('aria-label').includes(n)) && !b.classList.contains('dim')); return b && [b.dataset.arg, b.getAttribute('aria-label')]; }, names);
    if (!arg) break; await p.click(`#panel .gc[data-arg="${arg[0]}"]`); if (!await T.opt('全賣')) break; sold.push(arg[1]);
  }
  return sold;
}
const choice = async (p, txt) => { const l = p.locator('#onmap .opt:not([disabled])', { hasText: txt }).first(); if (!await l.count()) return false; await l.click(); await T.idle(); return true; };
const hostileNear = (r) => (p) => p.evaluate((r) => S.ents.some(e => !e.dead && isHostile(e) && e.aw && mdist(e, P) <= r), r);
// 走路時：路口拒馬的守卡要買路錢就給（玩家會給 3 兩），有野獸靠近就打
const guard = (p) => async () => {
  if (await p.evaluate(() => !!(HEAD && HEAD.kind === 'ent' && HEAD.rows().flat().some(o => o.act === 'qqpay' && !o.dis)))) { await T.hb('給錢'); await T.idle(); console.log('     路口給了買路錢：' + await T.lastLog()); return true; }
  if (await hostileNear(4)(p)) return (await T.fight(6, 150, true)) > 0; return false; };
// 店主在不在、開不開：在街上 R 歇著等
const shopReady = (p, def) => T.waitFor((def) => { const e = S.ents.find(e => e.def === def && !e.dead); return !!e && e.st === 'n' && isOpen(DEF[def].shop); }, 24, def, 'KeyR');
async function shopBuy(p, def, list) {
  await shopReady(p, def);
  if (!ok(await T.bumpEnt(await near(def)(p)), '撞' + await p.evaluate((d) => DEF[d].n, def))) return false;
  await T.hb('買賣'); const got = [];
  for (const [name, n] of list) got.push(name + ' ' + await buy(p, name, n));
  await T.esc(); return got.join('、');
}

(async () => {
  const t0 = Date.now(); T.limit(2400); const p = await T.open();
  p.on('pageerror', e => console.log('     ' + (e.stack || e.message).split('\n').slice(0, 4).join(' ← ')));
  ok(/醒來/.test(await T.title()), '開場面板'); await T.opt('出門看看'); ok(!await T.title(), '按「出門看看」');
  const southGate = await p.evaluate(() => [GATE_X, TOWN[3] + 3]);

  if (SEG.includes('1')) {
    // 一、打獵→剝皮→烤肉
    console.log('     買：' + await shopBuy(p, 'np_qian', [['獵刀', 1], ['火折子', 1], ['柴', 2]]));
    ok(await T.count('hunt_knife') === 1 && await T.count('wood') >= 2 && await T.count('tinder') >= 1, '買到獵刀、火折子、柴');
    await T.walkTo(southGate, 0, guard(p));
    // 佈置：出南門往東一點的空地，放一隻灰髯狼（離獸窩遠，牠不會叫來別的）
    const wolf = await p.evaluate(() => { for (let r = 3; r < 9; r++) for (const [dx, dy] of [[r, 2], [-r, 2], [r, 4], [-r, 4]]) { const x = P.x + dx, y = P.y + dy; if (passable(x, y) && !entAt(x, y) && !ROAD[K(x, y)] && !inTown(x, y)) { const e = spawnFoe('wolf', x, y); e.aw = 1; return [x, y]; } } return null; });
    ok(!!wolf, '旁邊放了一隻灰髯狼 ' + wolf);
    await T.fight(10, 200, true); await T.shot('hunt_kill');
    const corpse = await p.evaluate(() => { const e = S.ents.find(e => e.mon === 'wolf' && isCorpse(e)); return e && [e.x, e.y]; });
    ok(!!corpse, '狼倒下留下屍體 ' + corpse);
    ok(await p.evaluate(() => S.log.some(l => /撞上屍體/.test(l.t))), '第一次打死野獸有提示');
    const m0 = await T.count('meat');
    ok(await T.bumpObj(corpse), '撞屍體'); await T.bumpObj(corpse); await T.idle();   // 7Q：撞兩下才剝
    console.log('     ' + await T.lastLog());
    ok(await T.count('meat') > m0, `剝皮取肉拿到生肉（${m0}→${await T.count('meat')}，獸皮 ${await T.count('hide')}）`); await T.shot('skinned');
    // 生火：走離大路一兩格，R 開露宿選單選「生火」
    await p.keyboard.press('KeyR'); await p.waitForFunction(() => !!PANEL);
    ok(await T.opt('生火'), '露宿選單「生火」：' + await p.evaluate(() => PANEL ? panelEl.textContent.replace(/\s+/g, ' ').slice(0, 200) : '')); await T.idle();
    const fire = await p.evaluate(() => { const f = (S.fires || []).find(f => fireState(f) === 'fire'); return f && [f.x, f.y]; });
    ok(!!fire, '營火燒起來了 ' + fire);
    ok(await T.bumpObj(fire), '撞營火'); ok(await choice(p, '烹食'), '營火選單「烹食」');
    ok(/烹食/.test(await T.title()), '開烹食面板：' + await T.title());
    await p.locator('#panel [data-act="rec"][data-arg="r_ra"]').first().click();
    await T.shot('cook_panel');
    const r0 = await T.count('ration'); await p.keyboard.press('Enter'); await p.keyboard.press('Space'); await p.waitForFunction(() => !MGAME); await T.idle();   // 烹食的小遊戲：空白鍵按一下就算
    ok(await T.count('ration') > r0, '烤成烤肉乾糧：' + await T.lastLog()); await T.esc();
    const s0 = (await T.st()).sat; ok(await T.useItem('烤肉乾糧', '吃'), '背包裡吃烤肉乾糧');
    ok((await T.st()).sat > s0, `飽食 ${s0}→${(await T.st()).sat}`); await T.shot('ate');
  }

  if (SEG.includes('2')) {
    // 二、釣魚→賣魚（佈置：重開一局，從早上八點的鎮上開始，不接著上一段的時辰）
    if (SEG[0] !== '2') await p.evaluate(() => { newGame(); closePanel(); });
    console.log('     買：' + await shopBuy(p, 'np_qian', [['竹釣竿', 1], ['蚯蚓', 1]]));
    ok(await T.count('rod_bamboo') === 1 && await T.count('worm') >= 1, '買到竹釣竿、蚯蚓 ' + await T.count('worm'));
    const spot = await p.evaluate(() => { const s = fishSpotsLive().sort((a, b) => mdist(a, P) - mdist(b, P))[0]; return s && [s.x, s.y]; });
    ok(!!spot, '這張圖有魚影 ' + spot);
    await T.walkTo(spot, 1, guard(p));
    if (await p.evaluate(() => !!(S.fish && S.fish.tip))) console.log('     新手提示：' + await p.evaluate(() => (S.log.find(l => /魚影/.test(l.t)) || {}).t));
    await T.shot('fish_spot');
    const caught = [];
    for (const [id, acts, keys] of [['fish_carp', ['dash', 'rest', 'rest', 'rest'], ['Digit3', 'Digit1', 'Digit1']], ['river_fish'], ['river_fish']]) {
      await p.evaluate(([id, acts]) => { window.FISH_FORCE = { bite: 1, id, acts }; }, [id, acts]);
      const d = await p.evaluate((s) => [s[0] - P.x, s[1] - P.y], spot);
      const n0 = await T.count(id); await p.keyboard.press(T.KEY[d.join(',')]); await T.idle();
      if (keys) {
        ok(/拉竿/.test(await T.title()), '大魚咬鉤，開拉竿面板：' + await T.title()); await T.shot('fish_fight');
        for (const k of keys) { await p.keyboard.press(k); await p.waitForFunction(() => true); }
        ok(/上鉤/.test(await p.evaluate(() => panelEl.textContent)), '1／2／3 拉上岸：' + await p.evaluate(() => panelEl.querySelector('.fst') && panelEl.querySelector('.fst').textContent));
        await T.shot('fish_land'); await p.keyboard.press('Digit1'); await T.idle();
      }
      if (await T.count(id) > n0) caught.push(id);
    }
    await p.evaluate(() => { window.FISH_FORCE = null; });
    ok(caught.length === 3, '釣上來：' + caught.join('、') + '｜' + await T.lastLog());
    // 灰窯早市的魚攤
    const g0 = (await T.st()).gold;
    await shopReady(p, 'stall_fish');
    ok(await T.bumpEnt(await near('stall_fish')(p)), '撞魚攤'); await T.hb('買賣');
    const sold = await sellAll(p, ['肥鯉', '河魚']); await T.shot('fish_sell');
    ok(sold.length > 0 && (await T.st()).gold > g0, `賣魚：${sold.join('、')}（銀 ${g0}→${(await T.st()).gold}）`); await T.esc();
  }

  if (SEG.includes('3')) {
    // 三、種一輪止血草（同上，重開一局）
    if (SEG[0] !== '3') await p.evaluate(() => { newGame(); closePanel(); });
    await p.evaluate(() => { P.gold = Math.max(P.gold, 200); });   // 佈置：盤纏（鋤頭、種子、租金、代澆、六晚房錢）
    console.log('     買：' + await shopBuy(p, 'np_qian', [['鋤頭', 1], ['乾餅', 10]]));
    ok(await T.count('hoe') === 1, '買到鋤頭');
    ok(await T.walkTo(await p.evaluate(() => FM_SITES.yao.c), 1, guard(p)), '走到青霧藥林的藥田');
    ok(await T.bumpEnt(await near('ks_laonong')(p)), '撞老藥農'); await T.shot('farm_nong');
    await T.hb('買賣'); ok(await buy(p, '止血草種子', 1) === 1, '跟老藥農買止血草種子'); await T.esc();
    ok(await T.bumpEnt(await near('ks_laonong')(p)), '再撞老藥農'); ok(await T.hb('租'), '頭上「租一畦藥田」');
    const plot = await p.evaluate(() => { const q = S.farm && S.farm.plots.find(q => q.site === 'yao'); return q && [q.x, q.y]; });
    ok(!!plot, '租到一畦 ' + plot); await T.esc();
    const pst = () => p.evaluate((xy) => { const q = fmAt('wild', xy[0], xy[1]); return q ? fmDesc(q) : ''; }, plot);
    for (const step of ['翻土', '下種', '澆水']) { ok(await T.bumpObj(plot), '撞田：' + step); await T.idle(); console.log('     ' + step + '：' + await pst() + '｜' + await T.lastLog()); }
    ok(/止血草/.test(await pst()) && /潤/.test(await pst()), '種下止血草、澆了水：' + await pst()); await T.shot('farm_sown');
    ok(await T.bumpEnt(await near('ks_laonong')(p)), '撞老藥農請代澆'); ok(await T.hb('代澆'), '頭上「請他代澆」'); await T.esc();
    // 回鎮住店，一晚一晚睡到熟
    for (let n = 0; n < 9 && !await p.evaluate((xy) => fmAt('wild', xy[0], xy[1]).st === 'ripe', plot); n++) {
      for (let k = 0; k < 3 && (await T.st()).sat < 60 && await T.count('bread'); k++) await T.useItem('乾餅', '吃');   // 睡前吃飽（一住就睡到天亮）
      if ((await T.st()).sat < 60) console.log('     乾糧吃完了，飽食 ' + (await T.st()).sat);
      await T.walkTo(await p.evaluate(() => { const e = S.ents.find(e => e.def === 'np_liu'); return [e.x, e.y + 2]; }), 1, guard(p));
      await T.waitFor(() => hour() >= 19 || hour() < 5, 16, null, 'KeyR');   // 在客棧裡坐著歇到晚上再要房（一住就睡到天亮）
      await T.waitFor(() => { const e = S.ents.find(e => e.def === 'np_liu'); return e && e.st !== 's'; }, 12, null, 'KeyR');
      ok(await T.bumpEnt(await near('np_liu')(p)), `第 ${n + 1} 晚撞柳三娘`); await T.hb('住宿'); await T.idle(); await T.esc();
      console.log('     ' + await p.evaluate(() => `第 ${day()} 日 ${hhmm(S.t % 1440)}`) + '：' + await pst());
    }
    ok(await p.evaluate((xy) => fmAt('wild', xy[0], xy[1]).st === 'ripe', plot), '止血草熟了：' + await pst());
    const h0 = await T.count('herb_zx');
    ok(await T.bumpObj(plot), '回藥田撞田收成'); await T.idle(); await T.idle();
    // 紅霧潮那天田邊可能站著怪（田會說「附近有敵人」）：先打掉再撞一次
    for (let i = 0; i < 3 && await T.count('herb_zx') === h0 && await p.evaluate(() => dangerNear()); i++) { await T.fight(6, 150, true); await T.esc(); await T.bumpObj(plot); await T.idle(); await T.idle(); }
    ok(await T.count('herb_zx') > h0, `收成止血草 ${h0}→${await T.count('herb_zx')}｜` + await T.lastLog()); await T.shot('farm_harvest');
  }

  ok(!T.errs.length, '沒有錯誤 ' + T.errs.join(' | '));
  console.log(`keys4 ${T.fail ? 'FAIL' : 'ok'}（${T.checks} 條，${((Date.now() - t0) / 1000).toFixed(1)} 秒，截圖 ${T.shots} 張）`);
  await T.close(); process.exit(T.fail ? 1 : 0);
})().catch(e => { console.log('FAIL 丟出 ' + (e.stack || e)); process.exit(1); });
