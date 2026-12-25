// V2-LF 真按鍵第三輪（正路）：只用鍵盤滑鼠、不開 ACT_FAST，規則亂數固定種子（keylib.js）。evaluate 只讀狀態（找路、找人、看面板）。
// 流程：開場 → 出南門採止血草 →（藥鋪沒開就在街上 R 歇著等）回春藥鋪找白朮入懸壺社 → 藥鋪的桌子（藥爐）煉藥，剩下的草也煉掉
//       → 天星分號買火折子、乾餅 → 累了先住店睡飽 → 撞樹撿柴（附近有劫匪先打掉）
//       → 亂葬古窯：背包裡點火把、往下走、打到窯底首領面前（6 格內、視線通），或精英追上來、血掉到六成就撤出 → 回鎮賣掉撿來的東西、買鹽鐵 → 客棧睡到早上（車 07–17 發）
//       → 南門外撞乘黃車的車把式，坐到渡陰關東門外 → 走進東門（稅卡：帶著超量鹽鐵會擲要不要查，查了在兵頭上選）→ 天星關市賣貨。
// 截圖到 /tmp/v2lf/keys3_NN_名稱.png。SHOTS=0 不截圖。
const { mk, nextStep } = require('./keylib');
const T = mk('keys3', '/tmp/v2lf'), ok = T.ok;
const near = (def) => (p) => p.evaluate((def) => { const e = S.ents.find(e => e.def === def && !e.dead); return e && e.id; }, def);
// 交易面板：點店的格子（名字含 name）再按「買 1」n 次；賣：點自己的格子按「全賣」
async function buy(p, name, n) {
  let got = 0;
  for (let i = 0; i < n; i++) {
    const arg = await p.evaluate((name) => { const b = Array.from(panelEl.querySelectorAll('.gc[data-arg^="b"]')).find(b => b.getAttribute('aria-label').includes(name) && !b.querySelector('.br.no')); return b && b.dataset.arg; }, name);
    if (!arg) break; await p.click(`#panel .gc[data-arg="${arg}"]`); if (!await T.opt('買 1')) break; got++;
  }
  return got;
}
async function sellAll(p, names, keep) {
  const sold = [];
  for (let i = 0; i < 12; i++) {
    const arg = await p.evaluate(([names, keep]) => { const b = Array.from(panelEl.querySelectorAll('.gc[data-arg^="s"]')).find(b => { const l = b.getAttribute('aria-label'); return (names ? names.some(n => l.includes(n)) : !keep.some(n => l.includes(n))) && !b.classList.contains('dim'); }); return b && [b.dataset.arg, b.getAttribute('aria-label')]; }, [names, keep || []]);
    if (!arg) break; await p.click(`#panel .gc[data-arg="${arg[0]}"]`); if (!await T.opt('全賣')) break; sold.push(arg[1]);
  }
  return sold;
}
const choice = async (p, txt) => { const l = p.locator('#onmap .opt:not([disabled])', { hasText: txt }).first(); if (!await l.count()) return false; await l.click(); await T.idle(); return true; };
const hostileNear = (r) => (p) => p.evaluate((r) => S.ents.some(e => !e.dead && isHostile(e) && e.aw && mdist(e, P) <= r), r);

(async () => {
  const t0 = Date.now(); T.limit(2400); const p = await T.open();
  const shut = (def) => p.evaluate((def) => { const e = S.ents.find(e => e.def === def); return !!(e && canTrade(e)); }, def);   // 這個掌櫃現在不做買賣（打烊）
  ok(/醒來/.test(await T.title()), '開場面板'); await T.opt('出門看看'); ok(!await T.title(), '按「出門看看」');

  // 1. 出南門採止血草（入懸壺社要交 6 株，煉藥再用 2 株）
  await T.walkTo(await p.evaluate(() => [GATE_X, TOWN[3] + 2]));
  for (let i = 0; i < 20 && await T.count('herb_zx') < 8; i++) {
    const h = await p.evaluate(() => { let best = null, bd = 1e9; for (const [k, v] of Object.entries(NODE_AT)) { if (GN[v.o].item !== 'herb_zx' || nodePicked(+k) || OB[k] !== v.o || nodeHidden(+k)) continue; const x = k % MW, y = (k / MW) | 0, d = Math.abs(x - P.x) + Math.abs(y - P.y); if (d < bd) { bd = d; best = [x, y]; } } return best; });
    if (!h) break;
    await T.walkTo(h, 1, async () => { if (await hostileNear(3)(p)) return (await T.fight(6)) > 0; return false; });
    const d = await p.evaluate((h) => [h[0] - P.x, h[1] - P.y], h); if (T.KEY[d.join(',')]) await T.press(T.KEY[d.join(',')]);
    if (process.env.VERBOSE) console.log('     止血草', h, '→', (await T.st()).x, (await T.st()).y, await T.count('herb_zx'));
    if (!i) await T.shot('herb');
  }
  ok(await T.count('herb_zx') >= 7, '採到止血草 ' + await T.count('herb_zx'));

  if (process.env.VERBOSE) console.log('     採完藥：' + JSON.stringify(await T.st()) + '｜柳三娘 ' + await p.evaluate(() => { const e = S.ents.find(e => e.def === 'np_liu'); return e && [e.x, e.y, e.st, CUR_MAP]; }) + '｜通緝 ' + await p.evaluate(() => P.wanted + ' 贓 ' + hasStolen()));
  // 藥鋪白天才開：沒開門時走進去就是擅闖民宅，在外頭等。15 時以後才到就等隔天（入會加煉藥要留兩三個時辰，人在店裡碰上打烊也算擅闖）
  if (!await p.evaluate(() => hour() >= 7 && hour() < 15)) {   // 進鎮在街上坐著歇（R 一次一個時辰），等藥鋪開門
    await T.walkTo(await p.evaluate(() => [GATE_X, TOWN[3] - 2]));
    ok(await T.waitFor(() => hour() >= 7 && hour() < 15, 30, null, 'KeyR'), '在街上歇到藥鋪開門：' + await p.evaluate(() => hhmm(S.t % 1440)));
  }
  // 2. 入會：回春藥鋪的白朮，頭上「行會」→ 入會
  ok(await T.bumpEnt(await near('np_baizhu')(p)), '撞白朮'); await T.hb('行會');
  ok(/白朮/.test(await T.title()), '行會面板：' + await T.title()); await T.shot('guild');
  await T.opt('入會'); await T.shot('guild_joined');
  ok(await p.evaluate(() => guildRank('xuanhu') >= 0), '入了懸壺社：' + await p.evaluate(() => guildRankName('xuanhu', guildRank('xuanhu'))));
  await T.esc();

  // 3. 做一件東西：藥鋪的桌子當藥爐，放止血草、煉
  const tb = await p.evaluate(() => { for (let k = 0; k < MW * MH; k++) if (ZN[k] === BIDX.hy_apoth && OB[k] && craftSkAt(k % MW, (k / MW) | 0, OB[k]) === 'yao') return [k % MW, (k / MW) | 0]; });
  // 藥鋪 07:00 開門（煉藥面板會寫「打烊了」）：開門前在門口等
  await T.waitFor(() => hour() >= 7 && hour() < 19, 120);
  ok(!!tb && await T.bumpObj(tb), '撞藥鋪的桌子');
  ok(/煉藥|製藥|藥/.test(await T.title()), '開煉藥面板：' + await T.title());
  for (let i = 0; i < 2 && !await p.evaluate(() => !!PANEL.rid); i++) { const b = p.locator('#panel .gc[data-act="add"][data-arg="herb_zx"]:not(.dim)').first(); if (await b.count()) await b.click(); }
  await T.shot('craft');
  const inv3 = await p.evaluate(() => P.inv.map(i => i.id + ':' + i.n).join());
  const mk3 = p.locator('#panel [data-act="make"]:not([disabled])');
  if (ok(await mk3.count() > 0, '煉的按鈕能按：' + await p.evaluate(() => (panelEl.querySelector('.detail') || {}).textContent || ''))) { await mk3.click(); await p.keyboard.press('Space'); await p.waitForFunction(() => !MGAME); await T.idle(); }
  // 同一種東西可能分成幾疊（良品另成一疊），按 id 加總再比
  const made = await p.evaluate((a) => { const sum = (l) => { const m = {}; for (const [id, n] of l) m[id] = (m[id] || 0) + +n; return m; };
    const was = sum(a.split(',').map(s => s.split(':'))), now = sum(P.inv.map(i => [i.id, i.n])); return Object.keys(now).filter(id => id !== 'herb_zx' && now[id] > (was[id] || 0)).map(id => itemName(P.inv.find(i => i.id === id))); }, inv3);
  ok(made.length > 0, '煉出來了：' + made.join('、') + '｜' + await T.lastLog()); await T.shot('crafted');
  // 剩下的止血草也煉掉：進古窯要帶藥（玩家會這樣準備）
  for (let i = 0; i < 3 && await T.count('herb_zx') >= 2 && await T.title(); i++) {
    for (let j = 0; j < 2 && !await p.evaluate(() => !!PANEL.rid); j++) { const b = p.locator('#panel .gc[data-act="add"][data-arg="herb_zx"]:not(.dim)').first(); if (await b.count()) await b.click(); }
    const mk = p.locator('#panel [data-act="make"]:not([disabled])'); if (!await mk.count()) break; await mk.click(); await p.keyboard.press('Space'); await p.waitForFunction(() => !MGAME); await T.idle();
  }
  console.log('     金創藥水 ' + await T.count('pot_hp') + ' 份'); await T.esc();

  // 4. 天星分號買火折子（古窯裡點火把：柴＋火折子），撞樹撿柴
  ok(await T.bumpEnt(await near('np_qian')(p)), '撞錢四海'); await T.hb('買賣');
  ok(await buy(p, '火折子', 2) >= 1, '買火折子 ' + await T.count('tinder'));
  await buy(p, '乾餅', 3); if (process.env.VERBOSE) console.log('     乾糧：' + await p.evaluate(() => P.inv.filter(i => ITEMS[i.id].t === 'food').map(i => itemName(i) + '×' + i.n).join('、')));   // 古窯裡待得久，帶點吃的
  await T.esc();
  // 進古窯前睡飽（疲累高了出手軟、「累得站不穩」，第一層的精・灰髯狼就咬得死人）
  if ((await T.st()).fat > 35) {
    await T.waitFor(() => { const e = S.ents.find(e => e.def === 'np_liu'); return e && e.st !== 's'; }, 12, null, 'KeyR');   // 柳三娘睡在後房：在街上歇著等她起來站櫃（走進後房就是擅闖民宅）
    ok(await T.bumpEnt(await near('np_liu')(p)), '進窯前撞柳三娘住一晚'); await T.hb('住宿'); await T.idle(); await T.shot('inn'); await T.esc();
    console.log('     住了一晚：疲累 ' + (await T.st()).fat + '，' + await p.evaluate(() => 'day ' + day() + ' ' + hhmm(S.t % 1440)));
  }
  await T.walkTo(await p.evaluate(() => [GATE_X, TOWN[3] + 2]));
  for (let i = 0; i < 6 && await T.count('wood') < 2; i++) {
    const tr = await p.evaluate(() => { let best = null, bd = 1e9; for (let y = P.y - 14; y <= P.y + 14; y++) for (let x = P.x - 14; x <= P.x + 14; x++) { if (!inb(x, y)) continue; const o = OB[K(x, y)]; if (o !== O.TREE && o !== O.PINE && o !== O.DEADTREE) continue; const h = objHint(K(x, y)); if (!h || h.off) continue; const d = Math.abs(x - P.x) + Math.abs(y - P.y); if (d < bd) { bd = d; best = [x, y]; } } return best; });
    if (!tr) break; await T.bumpObj(tr); await T.bumpObj(tr); await T.idle();   // 7Q：撞兩下才撿
    if (await p.evaluate(() => dangerNear())) { await T.fight(6, 150, true); await T.esc(); if (await p.evaluate(() => dangerNear())) break; continue; }   // 「附近有敵人，沒辦法撿柴」：先打掉
    if (process.env.VERBOSE) console.log('     撞樹', tr, '站在', (await T.st()).x, (await T.st()).y, '柴', await T.count('wood'), '｜', await T.title(), '｜', await T.lastLog());
    await T.esc();
  }
  ok(await T.count('wood') >= 1, '撿到柴 ' + await T.count('wood'));

  // 5. 亂葬古窯：撞窯口 → 走進去 → 背包裡點火把 → 往下走，走到窯底首領 6 格內就算到；血少沒藥就撤出
  const mouth = await p.evaluate(() => { for (let k = 0; k < MW * MH; k++) if (OB[k] === O.KMOUTH) return [k % MW, (k / MW) | 0]; });
  await T.walkTo(mouth, 1, async () => { if (await hostileNear(3)(p)) return (await T.fight(6)) > 0; return false; });
  await T.bumpObj(mouth); ok(await choice(p, '走進窯口'), '撞窯口、走進去'); ok(/guyao1/.test((await T.st()).map), '進了古窯：' + (await T.st()).map);
  { const s = await T.st(); if (s.hp < s.mhp * .7 && await T.count('pot_hp')) await T.useItem('pot_hp', '用'); }   // 帶傷進窯先喝一份
  ok(await T.useItem('柴', '點火把') || await T.useItem('火折子', '點火把'), '背包裡點火把'); await T.shot('dun_torch');
  ok(await p.evaluate(() => lightVal() > 0), '有光了：' + await p.evaluate(() => lightVal()));
  let boss = false, retreat = false, kills = 0;
  if (process.env.VERBOSE) console.log('     進窯：生命 ' + (await T.st()).hp + '/' + (await T.st()).mhp + '，藥 ' + await T.count('pot_hp') + '｜' + await p.evaluate(() => S.ents.filter(e => e.k === 'mon' && !e.dead).map(e => eName(e) + ' ' + Math.round(e.hp) + '血@' + mdist(e, P)).join('、')));
  if (!await p.evaluate(() => lightVal() > 0)) retreat = true;   // 沒光（只看得見身邊一格）不往下走：玩家會先撤出去
  const eliteNear = () => p.evaluate(() => S.ents.some(e => !e.dead && e.k === 'mon' && /_e$/.test(e.mon) && e.aw && mdist(e, P) <= 6));
  // 新手打不過窯裡的精英（精・灰髯狼一口帶流血）：精英追上來、或血掉到六成（沒藥五成…有藥四成五）就撤
  const lowHp = async () => { const s = await T.st(); return s.hp < s.mhp * (await T.count('pot_hp') ? .45 : .6) || await eliteNear(); };
  // 察覺了的陷阱擋在一格寬的過道上：走到它面前撞它、選「拆」（拆成拆不成它都不在了）
  const trapAhead = () => p.evaluate(() => { let b = null; for (let k = 0; k < MW * MH; k++) if ([O.TRAP_ROCK, O.TRAP_SPIKE, O.TRAP_TRIP].includes(OB[k])) { const x = k % MW, y = (k / MW) | 0, d = Math.abs(x - P.x) + Math.abs(y - P.y); if (d <= 6 && (!b || d < b[2])) b = [x, y, d]; } return b; });
  const fightCb = async (why) => { if (await eliteNear()) return 'stop';
    if (why === 'wait' && !await hostileNear(3)(p)) { const tr = await trapAhead();   // 怪貼身時先打（拆陷阱是跑條，一挨打就斷）
      if (tr && await T.bumpObj(tr) && (await choice(p, '拆') || await T.opt('拆'))) { await T.idle(); return true; } }
     if (why === 'wait' && await p.evaluate(() => S.ents.some(e => !e.dead && isHostile(e) && mdist(e, P) <= 8))) { const n = await T.fight(8, 120, true, true); if (n > 0) return true; }   // 路被沒發現你的怪堵住：上前打
    if (await hostileNear(4)(p)) { const k0 = await p.evaluate(() => S.ents.filter(e => e.k === 'mon' && e.dead).length); const n = await T.fight(6, 120, false, true); kills += await p.evaluate((k0) => S.ents.filter(e => e.k === 'mon' && e.dead).length - k0, k0); if (n > 0) return true; } return (await lowHp()) ? 'stop' : false; };
  for (let leg = 0; leg < 6 && !boss && !retreat; leg++) {
    const m = (await T.st()).map;
    if (m === 'guyao1') {
      const dn = await p.evaluate(() => { for (let k = 0; k < MW * MH; k++) if (OB[k] === O.DSTAIR_DN) return [k % MW, (k / MW) | 0]; });
      await T.walkTo(dn, 1, fightCb); if (await lowHp()) { retreat = true; break; }
      await T.bumpObj(dn); await choice(p, '下到'); if (leg === 0) await T.shot('dun_stairs');
    } else if (m === 'guyao2') {
      const b = await p.evaluate(() => { const e = S.ents.find(e => e.boss && !e.dead); return e && [e.x, e.y]; });
      if (!b) break;
      await T.walkTo(b, 1, async (why) => { if (await p.evaluate(() => S.ents.some(e => e.boss && !e.dead && mdist(e, P) <= 6 && los(e.x, e.y, P.x, P.y)))) { boss = true; return 'stop'; } return fightCb(why); });
      if (await lowHp()) retreat = true;
    }
  }
  if (boss) { await T.shot('dun_boss'); console.log('     走到窯底首領 6 格內、中間沒擋（沒光的話畫面上不一定看得到牠）：' + await p.evaluate(() => { const e = S.ents.find(e => e.boss && !e.dead); return eName(e) + '，照明 ' + lightVal(); })); }
  if (!boss && !retreat) console.log('     走到樓梯或首領面前前停住了：' + await T.lastLog());
  ok(boss || retreat, `打到首領面前或撤退（殺了 ${kills} 隻，${boss ? '走到首領面前' : '血少撤退'}）`);
  // 撤出：走回樓梯、窯口（打首領不在這支測試裡）
  for (let leg = 0; leg < 4 && /guyao/.test((await T.st()).map); leg++) {
    const up = await p.evaluate(() => { for (let k = 0; k < MW * MH; k++) if (OB[k] === O.DSTAIR_UP || OB[k] === O.DSTAIR_OUT) return [k % MW, (k / MW) | 0]; });
    const wk = await T.walkTo(up, 1, async () => { if (await hostileNear(2)(p)) return (await T.fight(4, 80, false, false)) > 0; return false; });
    await T.bumpObj(up); const ch = await choice(p, '上到') || await choice(p, '撤出');
    if (process.env.VERBOSE) console.log('     撤退第', leg + 1, '段：', JSON.stringify(await T.st()), '樓梯', up, '走到', wk, '選了', ch, '｜', await T.lastLog());
  }
  if (!ok((await T.st()).map === 'wild', '撤出窯口回到地表')) throw new Error('困在古窯裡');   // 後面的路都在地表，困在窯裡就不用往下跑了
  await T.shot('dun_out');

  // 6. 回鎮：天星分號把撿來的東西賣掉，買鹽、生鐵（跑商；超過 16 件過關會被查）
  // 出窯的時刻看打了多久：天星分號打烊（20:00）了、或走到櫃前就要打烊了，就先住店，隔天早上開門再去
  if (await shut('np_qian') || await p.evaluate(() => hour() >= 19)) {
    ok(await T.bumpEnt(await near('np_liu')(p)), '打烊了，撞柳三娘先住一晚'); await T.hb('住宿'); await T.idle(); await T.esc();
    ok(await T.waitFor(() => !canTrade(S.ents.find(e => e.def === 'np_qian')), 30, null, 'KeyR'), '歇到天星分號開門：' + await p.evaluate(() => hhmm(S.t % 1440)));
  }
  ok(await T.bumpEnt(await near('np_qian')(p)), '回鎮撞錢四海'); await T.hb('買賣');
  const g6 = (await T.st()).gold;
  const KEEP = ['止血草', '金創藥', '乾餅', '火折子', '柴', '傷藥', '鏽', '布衣', '開鎖'];   // 其餘撿來的都賣
  const sold6 = await sellAll(p, null, KEEP); console.log('     賣了：' + sold6.join('、') + `（銀 ${g6}→${(await T.st()).gold}）`);
  const fare = 10 + 8;   // 車錢、今晚的房錢
  const room = async (each) => Math.floor(((await T.st()).gold - fare) / each);   // each：一件大概多少錢（生鐵比粗鹽貴；估少了會把車錢花掉）
  await buy(p, '粗鹽', Math.min(8, await room(5))); await buy(p, '生鐵', Math.min(6, await room(8)));
  const contra = await p.evaluate(() => cargo().q); ok(contra > 0, `買了鹽鐵 ${contra} 件（${contra > 16 ? '超量，過關要擲查不查' : '沒超量，過關不會被查'}）`); await T.shot('bought'); await T.esc();

  // 7. 客棧住一晚（乘黃車 07:00 才發車）
  if (!(await p.evaluate(() => hour() >= 7 && hour() <= 16))) {
    ok(await T.bumpEnt(await near('np_liu')(p)), '撞柳三娘'); await T.hb('住宿'); await T.idle(); await T.esc();
    await T.waitFor(() => hour() >= 7 && hour() < 16, 200);
  }
  // 8. 乘黃車：南門外的車把式，頭上「乘車」→ 往渡陰關東門外
  ok(await T.bumpEnt(await near('coach_hy')(p)), '撞乘黃車的車把式'); await T.shot('coach_head');
  await T.hb('乘車'); await T.shot('coach_menu');
  { const l = p.locator('#panel .cg[data-arg="dy"]:not([disabled])'); const can = await l.count(); if (can) { await l.click(); await T.idle(); }   // V2-MB：乘車改成選目的地的格子面板
    ok(!!can, '選「渡陰關」那一格' + (can ? '' : '（' + await p.evaluate(() => (panelEl.querySelector('.cg[data-arg="dy"] em') || {}).textContent || '沒有這一格') + '）')); }
  await p.waitForFunction(() => mapId() === 'guandao', null, { timeout: 15000 }).catch(() => {});
  ok((await T.st()).map === 'guandao', '到了官道西段（渡陰關東門外）：' + await T.lastLog()); await p.waitForTimeout(2000); await T.shot('coach_arrive');   // 等過場的黑幕（coachScene 1.9 秒）淡掉再截

  // 9. 稅卡：從東門走進渡陰關。沒被攔就走出去再進來（最多 8 趟）；被攔了在兵頭上按「說情」（不成就受查）
  const gate = await p.evaluate(() => MAPS.guandao.town.gates[0]);
  let stopped = false;
  for (let i = 0; i < 8 && !stopped; i++) {
    await T.walkTo([gate[0] + 3, gate[1]], 0, async () => ((stopped = await p.evaluate(() => !!(HEAD && HEAD.e && HEAD.rows && /tx_/.test(JSON.stringify(HEAD.rows().flat().map(o => o.act)))))) ? 'stop' : false));
    if (stopped) break;
    await T.walkTo([gate[0] - 3, gate[1]], 0, async () => ((stopped = await p.evaluate(() => !!(HEAD && HEAD.e && HEAD.rows && /tx_/.test(JSON.stringify(HEAD.rows().flat().map(o => o.act)))))) ? 'stop' : false));
    if (contra <= 16) break;   // 沒超量：走一趟就好
  }
  if (stopped) {
    await T.shot('tax_stop'); const c0 = await p.evaluate(() => cargo().q);
    ok(await T.hb('說情') || await T.hb('受查'), '稅卡的兵攔下來，在他頭上選');
    await T.idle(); console.log('     ' + await T.lastLog() + `（鹽鐵 ${c0}→${await p.evaluate(() => cargo().q)}）`); await T.shot('tax_done');
  } else ok(contra <= 16, `過了稅卡沒被攔（${contra > 16 ? '超量走了 8 趟都沒查' : '鹽鐵沒超過 16 件'}）`);
  ok(await p.evaluate(() => inTown(P.x, P.y)) || await T.walkTo([gate[0] - 3, gate[1]]), '進了渡陰關');

  // 10. 天星關市賣貨（鹽、生鐵、煉的藥）
  // 車在路上陷泥會晚到：關市打烊（07:00 開門）就退到街上歇到開門再撞
  // 打烊有兩種碰法：到的時候已經入夜（掌櫃回家了，撞不到——先歇到開門）；進關時還開著、走到櫃前剛過 20:00（走路一步一分鐘——撞了再看一次）
  const jiaShut = () => shut('np_jia');
  const jiaWait = async () => { await T.esc(); ok(await T.waitFor(() => { const e = S.ents.find(e => e.def === 'np_jia'); return e && !canTrade(e); }, 30, null, 'KeyR'), '關市打烊，歇到開門：' + await p.evaluate(() => hhmm(S.t % 1440))); };
  if (await jiaShut()) await jiaWait();
  ok(await T.bumpEnt(await near('np_jia')(p)), '撞天星關市的掌櫃');
  if (await jiaShut()) { await jiaWait(); ok(await T.bumpEnt(await near('np_jia')(p)), '開門了再撞掌櫃'); }
  ok(await T.hb('買賣'), '掌櫃頭上按「買賣」');
  const g10 = (await T.st()).gold; const sold = await sellAll(p, ['粗鹽', '生鐵', '傷藥', '止血']);
  await T.shot('sell');
  ok(sold.length > 0 && (await T.st()).gold > g10, `賣了 ${sold.join('、')}（銀 ${g10}→${(await T.st()).gold}）`); await T.esc();

  ok(!T.errs.length, '沒有錯誤 ' + T.errs.join(' | '));
  console.log(`keys3 ${T.fail ? 'FAIL' : 'ok'}（${T.checks} 條，${((Date.now() - t0) / 1000).toFixed(1)} 秒，截圖 ${T.shots} 張）`);
  await T.close(); process.exit(T.fail ? 1 : 0);
})().catch(e => { console.log('FAIL 丟出 ' + (e.stack || e)); process.exit(1); });
