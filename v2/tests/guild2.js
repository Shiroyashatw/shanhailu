// V2-8Z 行會外區分會：六處分會的牌子與掌櫃、24 件本地差事接得到交得了、資歷通用、熟不熟、急差、種族；窯幫七件；掌事的學徒與小帳；舊存檔；最後真鍵盤走一遍。
// 用法：node v2/tests/guild2.js（SHOT=資料夾 會存截圖）
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  const SEED = await require('./hold')(p);   // 定住：鐘停著，用 clock.runFor 讓畫面跑，機器忙不忙都一樣（SEED=數字 換一局）
  await p.goto(url); await p.clock.runFor(500);
  const r = await p.evaluate(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); };
    newGame(); closePanel(); P.gold = 5000; SHL_TIME.weatherHere = () => 'clear';
    const join = (f, rank) => Object.assign(gd(f), { rank, rep: 0, since: day(), jobs: [], took: { d: 0, ids: [] } });
    const clear = () => { S.ents = S.ents.filter(e => e.k !== 'mon'); };
    const ENTRY = { zhenbei: [54, 36], zhendong: [60, 36], zhennan: [56, 34] };
    const go = (m, h = 10) => { gotoMap(m, ...ENTRY[m]); S.t = Math.floor(S.t / 1440) * 1440 + h * 60; npcSync(); clear(); };

    // 1. 牌子：不擋門、不在市集／驛站／租田、沒蓋掉別的東西、撞得到；掌櫃是大人、在圖上
    const titles = [], FS = ['xuanhu', 'shanlie'];   // 洪爐會、皮匠行的分會在 guild3.js
    for (const f of FS) for (const B of XZ_BR[f]) {
      go(B.map); const [x, y] = B.sign, at = `${f} ${B.id}`;
      ok(OB[K(x, y)] === O.XZ_SIGN, at + ' 沒有牌子');
      ok(!BLD.some(b => (b.doors || []).some(([dx, dy]) => OB[K(dx, dy)] === O.DOOR && Math.abs(dx - x) + Math.abs(dy - y) <= 1)), at + ' 牌子貼著門');
      const mk = MAPS[B.map].town.market.rect; ok(!(x >= mk[0] && x <= mk[2] && y >= mk[1] && y <= mk[3]), at + ' 牌子在市集裡');
      for (const s in XT_SITES) { const T = XT_SITES[s], c = T.box; if (T.m === B.map) ok(!(x >= c[0] && x <= c[2] && y >= c[1] && y <= c[3]), at + ' 牌子在田裡'); }
      for (const id in STIR) if (STIR[id].map === B.map) ok(!(STIR[id].obj || []).some(o => o[1] === y && (o[0] === x || o[0] === x - 1)), at + ' 牌子佔了 ' + id + ' 的擺設');
      const near = DIRS.map(([dx, dy]) => [x + dx, y + dy]).find(([a, c]) => passable(a, c)); ok(near && findPath({ k: 'npc' }, ...ENTRY[B.map], ...near, 40000), at + ' 走不到牌子');
      ok(ODEF[O.XZ_SIGN].hint(K(x, y), x, y).st.includes('分會'), at + ' 牌子沒有提示');
      const e = S.ents.find(e => e.def === B.who); ok(e && !isKid(e) && !childIs(e) && GUILD_OF[B.who] === f, at + ' 掌櫃不對');
      ok(B.jobs.length === 4 && B.jobs.filter(j => j[5].race).length >= 1, at + ' 差事不是四件或沒有種族的做法');
      titles.push(...B.jobs.map(j => j[5].title));
    }
    ok(new Set(titles).size >= 22 && titles.length === 24, '差事不是 24 件 ' + new Set(titles).size);

    // 2. 24 件都接得到、交得了；灰窯的階級照算；聲望記在總會那一份；做滿 3、8 件熟了
    for (const f of FS) for (const B of XZ_BR[f]) {
      join(f, 1); go(B.map); const seen = new Set(); let fam = 0;
      for (let i = 0; i < 60 && seen.size < 4; i++) {
        S.t += 1440; clear();
        const L = guildOffers(f).filter(j => !j.urge); ok(L.length === 2 && L[0].min === 0 && L.every(j => j.br === B.id), B.n + ' 今天的差事不對');
        for (const j of L) { if (seen.has(j.title)) continue;
          const w = guildTake(f, j.id); ok(!w, `${B.n} 接不下 ${j.title}：${w}`); const J = gd(f).jobs[0]; if (!J) continue;
          ok(jobReadyWhy(J) !== '' || countItem(J.item) >= J.n, `${J.title} 沒做就能交`);
          if (J.kind === 'supply') addItem(J.item, J.n);
          else if (J.kind === 'order') { addItem(J.item, J.n, 0, undefined, 0, ITEMS[J.item].slot ? { by: P.name || '你' } : null); guildMade(J.item, J.n); }
          else if (J.kind === 'kill') for (let k = 0; k < J.n; k++) KILL_HOOKS.forEach(h => h({ k: 'mon', mon: J.item, inv: [], x: 0, y: 0 }));
          else if (J.kind === 'cure') for (let k = 0; k < J.n; k++) tally('xuanhu', 'cure', 1);
          else if (J.kind === 'trap') { const m = mkMon(LAIRS.find(l => FOE[l.m].beast).m, P.x, P.y + 1); S.ents.push(m); traps().push({ x: m.x, y: m.y, m: mapId() }); trapStep(m); S.traps = []; clear(); }
          else if (J.kind === 'stalk') { const T0 = trailPath, li = LAIRS.findIndex(l => l.m === 'zd_you'); trailPath = () => [[1, 1]]; P.prof.zong.lv = 60; for (let k = 0; k < 12 && !J.prog; k++) { clear(); const m = mkMon('zd_you', LAIRS[li].x, LAIRS[li].y); m.lair = li; S.ents.push(m); huntStalk(li, 1); P.fat = 0; } trailPath = T0; clear(); }
          const rep = gd(f).rep, g0 = P.gold, t = guildTurnIn(f, J.id);
          ok(!t, `${B.n} 交不了 ${J.title}：${t}`); ok(gd(f).rep > rep && P.gold > g0, J.title + ' 沒拿到酬勞'); gd(f).jobs = [];
          if (!t) { seen.add(J.title); fam++; }
          ok(xzFam(f, B) === fam, B.n + ' 熟不熟沒記'); }
      }
      ok(seen.size === 4, `${B.n} 四件沒做齊：${[...seen]}`);
      ok(xzTier(f, B) === 1 && xzSay(f) === B.say[1], B.n + ' 做了四件招呼沒變');
      const base = B.jobs.map(j => Object.assign({}, j[5].pay || jobPay(f, { kind: j[0], item: j[1], n: j[2] }))), J = guildOffers(f).find(j => !j.urge), i = B.jobs.findIndex(j => j[5].title === J.title);
      ok(J.pay.g === Math.round(base[i].g * 1.05), B.n + ' 熟了酬銀沒加');
    }
    // 分會的差事換個地方交不了；總會的差事在分會照樣交
    join('xuanhu', 1); go('zhenbei'); for (let i = 0; i < 30 && guildOffers('xuanhu')[0].kind !== 'supply'; i++) S.t += 1440; const j1 = guildOffers('xuanhu')[0]; guildTake('xuanhu', j1.id); if (j1.item) addItem(j1.item, 9);
    go('zhendong'); ok(guildTurnIn('xuanhu', j1.id).includes('要回鎮北分會'), '鎮北的差事在鎮東交掉了');
    gd('xuanhu').jobs = [{ id: 'xuanhu:1:0', kind: 'supply', item: 'herb_zx', n: 1, min: 0, title: '供止血草 ×1', pay: { g: 5, rep: 1 }, due: day() + 2, prog: 0 }]; addItem('herb_zx', 1);
    ok(guildTurnIn('xuanhu', 'xuanhu:1:0') === '', '總會的差事在分會交不了');

    // 3. 急差：鎮上出事時多一張
    join('xuanhu', 0); go('zhennan'); S.t += 1440; const n0 = guildOffers('xuanhu').length; stirStart('xp_pepper');
    ok(!!stOn('xp_pepper') && guildOffers('xuanhu').length === n0 + 1 && guildOffers('xuanhu')[0].title.startsWith('急'), '噴嚏那件沒有急差');
    { const j = guildOffers('xuanhu')[0]; ok(!guildTake('xuanhu', j.id) && gd('xuanhu').jobs[0].due === day() + 1, '急差接不下或期限不對'); addItem(j.item, j.n); ok(!guildTurnIn('xuanhu', j.id), '急差交不了'); }
    S.stir.ev = [];

    // 4. 種族：夸父在鎮北有不同的做法
    for (const f of FS) for (const B of XZ_BR[f]) { join(f, 1); go(B.map); const t = B.jobs.find(j => j[5].race)[5].race; const R0 = P.race; P.race = t[0]; let hit = null;
      for (let i = 0; i < 40 && !hit; i++) { S.t += 1440; clear(); hit = guildOffers(f).find(j => j.title === t[1]); }
      ok(hit && hit.kind === 'work' && !guildTake(f, hit.id) && !guildWork(f, hit.id) && !guildTurnIn(f, hit.id), `${B.n} ${t[0]} 的做法不通`); P.race = R0; }

    // 5. 分會看診：三處都有病人；鎮北有凍傷；半夜不看
    for (const [m, sh] of [['zhenbei', 'xz_bei'], ['zhendong', 'zd_yaoshop'], ['zhennan', 'xz_nan']]) {
      go(m, 11); npcSync(); ok(S.ents.some(e => e.pat && e.pat.startsWith(sh)), m + ' 沒有病人'); S.t = Math.floor(S.t / 1440) * 1440 + 120; npcSync(); ok(!S.ents.some(e => e.pat), m + ' 半夜還有病人'); }
    const bei = HEAL_SPOTS.find(s => s.shop === 'xz_bei'), hy = HEAL_SPOTS[0], sy = (sp) => Array.from({ length: 60 }, (_, d) => healPats(sp, d + 1)).flat().flatMap(x => x.syms);
    ok(sy(bei).includes('dong') && !sy(bei).includes('zhang') && !sy(hy).includes('dong'), '凍傷的分布不對');
    ok(healOut('dong', 'soup_qh') === 'cure', '驅寒湯治不了凍傷');

    // 6. 窯幫七件；四件新的都做得完
    ok(GUILD.yaobang.jobs.length === 8, '窯幫不是八件（七件＋跨行會的一件）' + GUILD.yaobang.jobs.length);
    gotoMap('wild', 66, 40); clear(); join('yaobang', 1); const mn = S.ents.find(e => e.def === 'np_miner'); const did = {}; S.t = Math.floor(S.t / 1440) * 1440 + 600;
    for (const q of ['好', '差']) for (const it of ['burn', 'fix', 'check']) { window.MG_TEST = q; window.STIR_ROLL = q === '好' ? 0 : .999;
      const T = GUILD.yaobang.jobs.find(j => j[1] === it), J = Object.assign({ id: 'yaobang:t', kind: T[0], item: it, n: 1, min: 0, due: day() + 3, prog: 0 }, T[5], { pay: Object.assign({}, T[5].pay) }); gd('yaobang').jobs = [J];
      mn.x = P.x + 1; mn.y = P.y; mn.st = 'n'; clear(); guildPanel(mn); ok(guildTurnIn('yaobang', J.id) !== '', it + ' 沒做就能交'); PANEL.on.work.call(PANEL, J.id);
      const g0 = P.gold; ok(J.prog === 1 && guildTurnIn('yaobang', J.id) === '', it + ' 做不完'); did[it + q] = P.gold - g0; closePanel(); }
    ok(did.burn好 > did.burn差 && did.fix好 > did.fix差 && did.check好 > did.check差, '做得好壞酬勞一樣 ' + JSON.stringify(did));
    window.MG_TEST = undefined; window.STIR_ROLL = undefined;
    { const T = GUILD.yaobang.jobs.find(j => j[0] === 'send'); gd('yaobang').jobs = [Object.assign({ id: 'yaobang:s', kind: 'send', item: null, n: 1, due: day() + 3, prog: 0 }, T[5])];
      gotoMap('guandao', 38, 40); npcSync(); const e = S.ents.find(e => e.def === 'xbk_cang'); e.st = 'n'; ok(talkOpts(e, 0).some(o => o.act === 'xz_send'), '貨棧掌櫃沒有交瓦罐'); const g0 = P.gold; WK_ON.xz_send.call({}, e); ok(P.gold === g0 + 26 && !gd('yaobang').jobs.length, '送貨交不了'); }

    // 7. 掌事：五家都有；條件、學徒、小帳、退會收回
    for (const f of GKEYS) { ok(GUILD[f].ranks.length === 4 && GUILD[f].perks.length === 4, f + ' 沒有掌事'); const e = DEF[XZ_AP[f].who]; ok(e && e.job !== 'kid' && !childIs({ k: 'npc', def: e.id }), f + ' 的學徒不是大人'); }
    join('shanlie', 2); Object.assign(gd('shanlie'), { rep: 60 }); P.prof.bo.lv = 25; gd('shanlie').n.jobs = 19; ok(guildRankUp('shanlie').includes('交差 20 件'), '十九件就升掌事');
    gd('shanlie').n.jobs = 20; ok(guildRankUp('shanlie') === '' && guildRankName('shanlie', guildRank('shanlie')) === '掌事', '升不了掌事 ' + rankWhy('shanlie')); ok(rankWhy('shanlie').includes('最高階'), '掌事還能再升');
    ok(workGuildOpts('shanlie').some(o => o.arg === 'tide'), '掌事少了老獵的好處');
    go('zhenbei'); ok(!workGuildDo('shanlie', 'xz_ap') && P.xzg.ap.shanlie, '收不了學徒'); ok(workGuildDo('shanlie', 'xz_ap').includes('外頭'), '學徒當天就有東西');
    S.t += 1440 * 6; const h0 = countItem('hide'), c0 = gd('shanlie').n.jobs; ok(!workGuildDo('shanlie', 'xz_ap') && countItem('hide') === h0 + 2 && gd('shanlie').n.jobs === c0 + 2, '六天沒帶回兩件');
    ok(!workGuildDo('shanlie', 'xz_acct') && P.xzg.acct.shanlie.at === 'bei', '接不了鎮北的帳');
    for (let i = 0; i < 40 && P.xzg.acct.shanlie.n < 1; i++) { S.t += 1440; clear(); P.xzg.acct.shanlie.d = day(); const j = guildOffers('shanlie').find(j => j.kind === 'supply'); if (j && !guildTake('shanlie', j.id)) { addItem(j.item, j.n); guildTurnIn('shanlie', j.id); } }
    ok(P.xzg.acct.shanlie.n === 1, '在分會做的差事沒記進帳');
    P.xzg.acct.shanlie.n = 6; P.xzg.acct.shanlie.d = day() - 10; let g0 = P.gold; const tq = xaTier('zhenbei'); dawn(); ok(P.gold - g0 === xzCut(6, tq) && xzCut(6, tq) > 0, '小帳不對 ' + (P.gold - g0)); ok(S.log.some(m => m.t.includes('鎮北分會這旬的帳')), '結帳沒交代');
    g0 = P.gold; dawn(); ok(P.gold === g0, '同一旬結了兩次');
    P.xzg.acct.shanlie.d = day() - 10; P.gold = 3; dawn(); ok(P.gold >= 0 && P.gold < 3, '沒做事不賠，或賠到負的 ' + P.gold); P.gold = 5000;
    guildLeave('shanlie'); npcSync(); ok(!P.xzg.ap.shanlie && !P.xzg.acct.shanlie, '退會後學徒或帳本還在');

    // 8. 存讀檔、舊存檔（核心的、沒入會的）
    P.guild = { honglu: { rank: 2, rep: 40, since: 1, n: { jobs: 5, work: 20 }, jobs: [], took: { d: 0, ids: [] } } }; delete P.xzg; gotoMap('wild', 66, 40); const sv = serialize();
    newGame(); loadState(sv); ok(guildRank('honglu') === 2 && !P.xzg && guildConds('honglu', 3).length === 3, '核心的舊存檔讀不進來'); npcSync();
    const sg = S.ents.find(e => e.def === 'np_shigan'); sg.st = 'n'; P.x = sg.x - 1; P.y = sg.y; guildPanel(sg); ok(panelEl.textContent.includes('升為掌事') && panelEl.textContent.includes('洪爐會的四階'), '核心看不到掌事'); closePanel();
    charPanel(); [...panelEl.querySelectorAll('.tab')].find(t => t.textContent === '身分').click(); ok(panelEl.textContent.includes('升掌事'), '身分頁沒有掌事'); closePanel();
    delete P.guild; go('zhenbei'); const bl = S.ents.find(e => e.def === 'zb_bathlady'); bl.st = 'n'; P.x = bl.x; P.y = bl.y - 1; guildPanel(bl); ok(panelEl.textContent.includes('入會') && panelEl.textContent.includes('今天備的'), '沒入會的在分會看不到入會'); closePanel();
    ok(helpPages().find(q => q[0] === '行會與節慶')[1].includes('外區分會'), '說明頁沒有分會');
    return fail;
  });

  // 9. 真鍵盤：鎮北澡堂走進去撞老闆娘、入會、接差事、交差；回灰窯燒一爐（真的玩小遊戲）
  const SHOT = process.env.SHOT, shot = (n) => SHOT && p.screenshot({ path: `${SHOT}/${n}.png` });
  await p.evaluate(() => { window.ACT_FAST = false; newGame(); closePanel(); P.gold = 200; addItem('herb_zx', 6); gotoMap('zhenbei', 62, 31); S.t = 1440 * 4 + 600; S.ents = S.ents.filter(e => e.k !== 'mon'); P.x = 62; P.y = 31; P.karma = 0; });
  const key = async (k, ms = 260) => { await p.keyboard.press(k); await p.clock.runFor(ms); };
  const pos = () => p.evaluate(() => [P.x, P.y]);
  const walk = async (x, y) => { for (let i = 0; i < 40; i++) { const [a, c] = await pos(); if (a === x && c === y) return true; await key(a < x ? 'ArrowRight' : a > x ? 'ArrowLeft' : c < y ? 'ArrowDown' : 'ArrowUp'); } return false; };
  const press = (t) => p.evaluate((t) => { const q = [...panelEl.querySelectorAll('.opt')]; const i = q.findIndex(b => b.textContent.includes(t) && !b.disabled && !b.classList.contains('dis')); if (i < 0) return panelEl.textContent.slice(0, 300); q[i].click(); return ''; }, t);
  await p.clock.runFor(600); await key('ArrowUp', 500); await shot('k1_sign');
  if (!await walk(64, 31)) r.push('鍵盤走不到門口 ' + await pos());
  await p.evaluate(() => { const e = S.ents.find(e => e.def === 'zb_bathlady'); e.x = 64; e.y = 27; });
  for (let i = 0; i < 8 && !(await p.evaluate(() => !!HEAD)); i++) await key('ArrowUp', 350);
  await shot('k2_head');
  const gi = await p.evaluate(() => [...hmEl.querySelectorAll('.hb')].findIndex(b => b.textContent.includes('行會')));
  if (gi < 0) r.push('撞老闆娘沒有行會按鈕 ' + JSON.stringify(await pos())); else {
    await key('Digit' + (gi + 1), 400); await shot('k3_panel');
    let w = await press('入會'); if (w) r.push('入不了會 ' + w); await p.clock.runFor(200);
    await p.evaluate(() => { for (let i = 0; i < 20 && guildOffers('xuanhu')[0].kind !== 'supply'; i++) S.t += 1440; const j = guildOffers('xuanhu')[0]; addItem(j.item, j.n); renderPanel(); });
    w = await press('接：'); if (w) r.push('接不下 ' + w); await p.clock.runFor(200); await shot('k4_taken');
    w = await press('交差：'); if (w) r.push('交不了 ' + w); await p.clock.runFor(200); await shot('k5_done');
    if (await p.evaluate(() => P.xzg.fam['xuanhu:bei']) !== 1) r.push('實走交差沒記');
  }
  await p.evaluate(() => { closePanel(); gotoMap('wild', 66, 40); S.t = Math.floor(S.t / 1440) * 1440 + 600; S.ents = S.ents.filter(e => e.k !== 'mon'); gd('yaobang').rank = 1; const T = GUILD.yaobang.jobs.find(j => j[1] === 'burn');
    gd('yaobang').jobs = [Object.assign({ id: 'yaobang:k', kind: 'mg', item: 'burn', n: 1, due: day() + 3, prog: 0 }, T[5], { pay: { g: 16, rep: 1 } })];
    const e = S.ents.find(e => e.def === 'np_miner'); e.x = P.x + 1; e.y = P.y; e.st = 'n'; e._path = null; guildPanel(e); });
  await p.clock.runFor(200); { const w = await press('幫工：'); if (w) r.push('燒窯開不了 ' + w); }
  await p.clock.runFor(300); await shot('k6_burn'); await key('Space', 700); await shot('k7_burn2'); await key('Space', 300);
  { let done = 0; for (let i = 0; i < 60 && !done; i++) { await p.clock.runFor(250); done = await p.evaluate(() => gd('yaobang').jobs[0].prog === 1); } if (!done) r.push('燒窯做不完'); }
  await p.clock.runFor(400); await shot('k8_burn3');
  if (errs.length) r.push('頁面錯誤：' + errs.join(' | '));
  await b.close();
  if (r.length) { console.log('失敗：\n' + r.join('\n')); process.exit(1); }
  console.log('guild2：全部通過');
})();
