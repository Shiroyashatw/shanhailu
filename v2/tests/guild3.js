// V2-9W 洪爐會、皮匠行的外區分會：六處的牌子與管事、24 件差事接得到做得完交得了、季節與大事的急件、兩家都熟、跑一趟（行會往來）、皮架、掌事、各族、舊存檔、紅線；最後真鍵盤走一遍。
// 用法：node v2/tests/guild3.js（SHOT=資料夾 會存截圖）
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
  const src = require('fs').readFileSync(require('path').resolve(__dirname, '../js/guild3.js'), 'utf8');
  const r = await p.evaluate(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); };
    newGame(); closePanel(); P.gold = 5000; SHL_TIME.weatherHere = () => 'clear';
    const join = (f, rank) => Object.assign(gd(f), { rank, rep: 0, since: day(), jobs: [], took: { d: 0, ids: [] } });
    const clear = () => { S.ents = S.ents.filter(e => e.k !== 'mon'); };
    const ENTRY = { zhenbei: [54, 36], zhendong: [60, 36], zhennan: [56, 34], wild: [66, 40] };
    const go = (m, h = 11) => { Object.assign(P, { hp: maxHp(), sat: 80, fat: 0, cold: 0 }); gotoMap(m, ...ENTRY[m]); S.t = Math.floor(S.t / 1440) * 1440 + h * 60; npcSync(); clear(); };
    const each = (fn) => { for (const f of YW_G) for (const B of XZ_BR[f]) fn(f, B); };
    const man = (id) => { const e = S.ents.find(e => e.def === id); e.st = 'n'; return e; };
    // 做完一件：補料、玩、跑腿
    const doJob = (f, J, q) => {
      if (J.kind === 'supply' || J.kind === 'order') { addItem(J.item, J.n, 0, undefined, 0, J.kind === 'order' && ITEMS[J.item].slot ? { by: P.name || '你' } : null); if (J.kind === 'order') guildMade(J.item, J.n); return; }
      if (J.kind === 'work') { guildWork(f, J.id); return; }
      for (const k in J.use) { ok(J.kind === 'yw' || guildWork(f, J.id).includes('還差'), J.title + ' 沒料也能做'); addItem(k, J.use[k]); }
      if (J.kind === 'yw') { const e = man(J.to.split(' ')[0]), o = talkOpts(e, 0).find(o => o.act === 'yw_err'); ok(o && !o.dis, J.title + ' 對方沒有「辦差事」'); const T = {}; WK_ON.yw_err.call(T, e); ok(T.line === J.tsay && !talkOpts(e, 0).some(o => o.act === 'yw_err'), J.title + ' 辦完沒回話或還能再辦'); }
      else { const B = xzHere(f), e = man(B.who); P.x = e.x; P.y = e.y; window.MG_TEST = q || '好'; window.STIR_ROLL = 0; guildPanel(e); PANEL.on.work.call(PANEL, J.id); closePanel(); window.MG_TEST = window.STIR_ROLL = undefined; }
      for (const k in J.use) ok(countItem(k) === 0, J.title + ' 沒用掉料');
    };

    // 1. 牌子與管事
    const titles = [], race = new Set();
    each((f, B) => {
      go(B.map); const [x, y] = B.sign, at = `${f} ${B.id}`;
      ok(OB[K(x, y)] === O.YW_SIGN && OVAR[K(x, y)] === YW_G.indexOf(f), at + ' 沒有牌子');
      ok(!BLD.some(b => (b.doors || []).some(([dx, dy]) => OB[K(dx, dy)] === O.DOOR && Math.abs(dx - x) + Math.abs(dy - y) <= 1)), at + ' 牌子貼著門');
      const mk = MAPS[B.map].town.market;
      ok(!mk.slots.some(([a, c]) => (a === x || a + 1 === x) && Math.abs(c - y) <= 1) && !mk.spots.some(([a, c]) => a === x && c === y), at + ' 牌子佔了攤位或逛街的點');
      { const A = XV_AT[B.map]; ok(![A.b, ...A.l].some(([a, c]) => a === x && c === y), at + ' 牌子佔了市集燈柱'); }
      for (const id in STIR) if (STIR[id].map === B.map) ok(!(STIR[id].obj || []).some(o => o[1] === y && (o[0] === x || o[0] === x - 1)), at + ' 牌子佔了 ' + id + ' 的擺設');
      const reach = (a, c) => DIRS.map(([dx, dy]) => [a + dx, c + dy]).some(([u, v]) => passable(u, v) && findPath({ k: 'npc' }, ...ENTRY[B.map], u, v, 40000));
      ok(reach(x, y), at + ' 走不到牌子'); ok(ODEF[O.YW_SIGN].hint(K(x, y), x, y).st === GUILD[f].n + '分會', at + ' 牌子沒有提示');
      const e = S.ents.find(e => e.def === B.who); ok(e && !isKid(e) && !childIs(e) && GUILD_OF[B.who] === f, at + ' 管事不對'); ok(e && reach(e.x, e.y), at + ' 走不到管事');
      ok(talkOpts(man(B.who), 0).some(o => o.act === 'guild'), at + ' 管事沒有行會按鈕');
      const J = B.jobs.map(j => j[5]);
      ok(B.jobs.length === 4 && J.filter(j => j.race).length === 1 && J.filter(j => j.hot).length === 1 && B.jobs.some(j => j[0] === 'mg') && B.jobs.some(j => j[0] === 'yw'), at + ' 四件差事缺種類');
      titles.push(...J.map(j => j.title)); J.forEach(j => j.race && race.add(j.race[0]));
    });
    ok(titles.length === 24 && new Set(titles).size === 24 && race.size === 6, '差事不是 24 件、或不是六族 ' + race.size);

    // 2. 24 件都接得到、做得了、交得了；熟不熟、階級都記在同一份
    each((f, B) => {
      delete P.xzg; for (const g of YW_G) join(g, 1); go(B.map); const seen = new Set();
      for (let i = 0; i < 80 && seen.size < 4; i++) {
        S.t += 1440; clear(); const L = guildOffers(f); ok(L.length === 2 && L[0].min === 0 && !L.some(j => j.hot), B.n + ' 今天的差事不對');
        for (const j of L) { const T = B.jobs.findIndex(t => t[0] === j.kind && t[1] === j.item && (j.kind !== 'yw' || t[5].to === j.to)); if (seen.has(T)) continue;
          const w = guildTake(f, j.id); ok(!w, `接不下 ${j.title}：${w}`); const J = gd(f).jobs[0]; if (!J) continue;
          ok(jobReadyWhy(J) !== '', J.title + ' 沒做就能交'); P.inv = []; doJob(f, J);
          const rep = gd(f).rep, g0 = P.gold, t = guildTurnIn(f, J.id); ok(!t && gd(f).rep > rep && P.gold > g0, `交不了 ${J.title}：${t}`); gd(f).jobs = []; if (!t) seen.add(T); }
      }
      ok(seen.size === 4, `${GUILD[f].n}${B.n} 四件沒做齊：${[...seen]}`); ok(xzFam(f, B) === 4 && xzSay(f) === B.say[1], B.n + ' 熟不熟沒記');
    });

    // 3. 急件：季節到了、大事來了換標題加價；平常沒有
    each((f, B) => {
      delete P.xzg; join(f, 1); go(B.map); const T = B.jobs.find(j => j[5].hot), H = T[5].hot, R0 = SHL_TIME.seasonOf; let hot = null, cold = 0;
      const base = (T[5].pay || jobPay(f, { kind: T[0], item: T[1], n: T[2] })).g;
      for (let d = 0; d < 60; d++) { S.t += 1440; clear(); SHL_TIME.seasonOf = () => 2; window.YG_FORCE = null; cold += guildOffers(f).filter(j => j.title === H[1]).length; SHL_TIME.seasonOf = () => (f === 'honglu' && B.id === 'nan' ? 1 : 3); window.YG_FORCE = { id: B.map === 'zhendong' ? 'mei' : 'zhang', day: 4 }; hot = hot || guildOffers(f).find(j => j.title === H[1]); }
      SHL_TIME.seasonOf = R0; window.YG_FORCE = null; ok(!cold && hot && hot.pay.g === Math.round(base * YW.HOT), `${GUILD[f].n}${B.n} 急件不對`);
    });

    // 4. 兩家都熟：酬銀多一成、借爐借皮架不收錢；只熟一家沒有
    for (const m of ['zhenbei', 'zhendong', 'zhennan']) {
      delete P.xzg; for (const g of YW_G) join(g, 1); go(m); S.t += 1440; const [H, Q] = YW_G.map(g => XZ_BR[g].find(B => B.map === m));
      const a = guildOffers('honglu').map(j => j.pay.g), fee = craftStation({ sk: 'pi', place: ywRack() }).fee; xzX().fam['honglu:' + H.id] = 3; ok(!ywBoth(m), m + ' 一家熟就算兩家');
      const a1 = guildOffers('honglu').map(j => j.pay.g); P.xzg.fam['pijiang:' + Q.id] = 3; const a2 = guildOffers('honglu').map(j => j.pay.g);
      ok(ywBoth(m) && a2.every((g, i) => g === Math.round(a1[i] * YW.BOTH) && g > a[i] - 1), m + ' 兩家都熟沒加價'); ok(fee > 0 && craftStation({ sk: 'pi', place: ywRack() }).fee === 0, m + ' 皮架還收錢');
    }

    // 5. 皮架與鞣皮桶：學徒借不到、皮匠借得到，真的做得出軟鞍、硝得出熟皮
    go('zhendong'); join('pijiang', 0); ok(!!workGuildOpts('pijiang').find(o => o.arg === 'yw_rack').dis, '學徒就借得到皮架'); join('pijiang', 1); P.inv = []; addItem('hide', 3); { const e = man('yw_geng'); P.x = e.x + 1; P.y = e.y; }
    workGuildDo('pijiang', 'yw_tan'); ok(countItem('leather_t') === 1 && !countItem('hide'), '分會硝不出熟皮'); addItem('leather_t', 1);
    ok(!workGuildDo('pijiang', 'yw_rack') && PANEL && PANEL.c.place === 'yw_dong', '借皮架沒開製作'); closePanel();
    { const c = craftNew('pi', 'yw_dong'); craftFill(c, 'v_xr_an'); c.lead = 'salt'; addItem('salt', 9); for (let i = 0; i < 6 && !countItem('xr_an'); i++) { if (countItem('leather_t') < 2) addItem('leather_t', 2); craftMake(c); } ok(countItem('xr_an') >= 1 && madeOf('xr_an') >= 1, '分會皮架做不出軟鞍'); }
    go('wild'); ok(!ywRack() && !tanWhy().includes('分會') && !workGuildOpts('pijiang').some(o => o.arg === 'yw_rack'), '灰窯也冒出分會皮架');

    // 6. 別的行會各一件：懸壺社、山獵盟、窯幫；洪爐會、皮匠行自己至少三件往來
    for (const f of ['xuanhu', 'shanlie', 'yaobang']) {
      const T = GUILD[f].jobs.filter(j => j[0] === 'yw'); ok(T.length === 1, f + ' 沒有跨行會的'); newGame(); closePanel(); join(f, 0); go('wild'); let j = null;
      for (let i = 0; i < 90 && !j; i++) { S.t += 1440; clear(); j = guildOffers(f).find(j => j.kind === 'yw'); }
      ok(j && !guildTake(f, j.id), f + ' 跨行會的抽不到'); P.inv = []; const J = gd(f).jobs[0]; ok(guildTurnIn(f, J.id).includes('還沒去找'), f + ' 沒跑就交了'); doJob(f, J); ok(!guildTurnIn(f, J.id), f + ' 跨行會的交不了');
    }
    { let n = 0; each((f, B) => { n += B.jobs.filter(j => j[5].to && GUILD_OF[j[5].to] === YW_G[1 - YW_G.indexOf(f)] && XZ_BR[GUILD_OF[j[5].to]].some(q => q.map === B.map && q.who === j[5].to)).length; }); ok(n >= 3, '兩家的往來不到三件 ' + n); }

    // 7. 掌事：分會收得到學徒的東西、管得到帳；總坊接過的舊帳照樣結
    for (const f of YW_G) {
      const B = XZ_BR[f][1]; delete P.xzg; go(B.map); join(f, 3); ok(GUILD[f].perks[3].some(p => p.t.includes('一處分會')) && !GUILD[f].perks[3].some(p => p.t.includes('總會')), f + ' 掌事的好處沒改');
      ok(!workGuildDo(f, 'xz_ap') && P.xzg.ap[f], f + ' 收不了學徒'); S.t += 1440 * 3; const it = XZ_AP[f].it, n0 = countItem(it[0]); ok(!workGuildDo(f, 'xz_ap') && countItem(it[0]) === n0 + it[1], f + ' 分會收不到學徒的東西');
      ok(!workGuildDo(f, 'xz_acct') && P.xzg.acct[f].at === B.id, f + ' 分會接不了帳'); P.xzg.acct[f] = { at: 'hy', d: day() - 10, n: 6 }; const g0 = P.gold; dawn(); ok(P.gold !== g0 && P.xzg.acct[f].n === 0, f + ' 總會的舊帳沒結');
    }

    // 8. 各族：六處各一族換做法、酬勞相同；奇肱人的招呼與補救
    each((f, B) => { delete P.xzg; join(f, 1); go(B.map); const T = B.jobs.find(j => j[5].race), t = T[5].race, R0 = P.race, base = (T[5].pay || jobPay(f, { kind: T[0], item: T[1], n: T[2] })).g; P.race = t[0]; let j = null;
      for (let i = 0; i < 60 && !j; i++) { S.t += 1440; clear(); j = guildOffers(f).find(j => j.title === t[1]); }
      P.fat = 0; ok(j && j.kind === 'work' && !j.use && j.pay.g === base, `${B.n} ${t[0]} 換了做法酬勞不同 ` + (j && j.pay.g) + '/' + base); const w = guildTake(f, j.id) || guildWork(f, j.id) || guildTurnIn(f, j.id); ok(!w, `${B.n} ${t[0]} 的做法不通 ` + w);
      P.race = 'qigong'; delete P.xzg; ok(xzSay(f) === B.qg, B.n + ' 對奇肱人沒有不同的話'); P.race = R0; });
    if (S.over) fail.push('中途倒下了'); for (const [rc, k] of [['human', .6], ['qigong', 1]]) { const R0 = P.race; P.race = rc; go('zhenbei'); join('honglu', 1); P.karma = 0; gd('honglu').jobs = [{ id: 'honglu:t', br: 'bei', kind: 'mg', item: 'yw_wall', title: 't', n: 1, h: 2, prog: 0, due: day() + 3, pay: { g: 18, rep: 2 } }]; doJob('honglu', gd('honglu').jobs[0], '差'); ok(gd('honglu').jobs[0].pay.g === Math.round(18 * k), rc + ' 做壞了的酬銀不對 ' + gd('honglu').jobs[0].pay.g); P.race = R0; }

    { const tr = S.npc.seats.np_shigan, k = Object.assign({}, tr); Object.assign(tr, { p: null, act: 'np_miner' }); go('zhenbei'); join('honglu', 1); S.t += 1440; ok(!guildTake('honglu', guildOffers('honglu')[0].id), '石敢出缺，鎮北分會也不派差事'); go('wild'); ok(guildTake('honglu', guildOffers('honglu')[0].id).includes('出缺'), '總會出缺還派差事'); S.npc.seats.np_shigan = k; }

    // 9. 存讀檔：帶著差事的、沒有這些欄位的舊檔
    join('pijiang', 1); go('zhennan'); let J = null; for (let i = 0; i < 60 && !J; i++) { S.t += 1440; J = guildOffers('pijiang').find(j => j.kind === 'yw'); } guildTake('pijiang', J.id); let sv = serialize(); newGame(); loadState(sv); npcSync();
    ok(gd('pijiang').jobs.length === 1 && jobReadyWhy(gd('pijiang').jobs[0]).includes('帶熟皮'), '跑一趟的差事讀不回來'); ok(S.ents.filter(e => e.def === 'yw_meng').length === 1, '讀檔後管事不是一個');
    delete P.guild; delete P.xzg; S.ents = S.ents.filter(e => e.def !== 'yw_meng'); sv = serialize(); newGame(); loadState(sv); npcSync(); ok(S.ents.some(e => e.def === 'yw_meng') && !P.xzg && guildRank('honglu') < 0, '舊存檔讀不進來');
    ok(helpPages().find(q => q[0] === '行會與節慶')[1].includes('行會往來'), '說明頁沒寫');
    const kids = ['yw_geng', 'yw_meng'].map(id => DEF[id]); ok(kids.every(d => d.job !== 'kid' && d.n.length <= 5), '新人物不對');
    return fail;
  });
  // 10. 紅線
  const bad = src.match(/拐|擄|販人|人口|走失|失蹤|救人|找人|護送|賭|奴|贖|屍/g); if (bad) r.push('紅線字：' + bad.join('、'));

  // 11. 真鍵盤：鎮南赤銅器行走進去撞孟銅釦、入會、接合做馬具，走到銅鋪辦差事，回來交差
  const SHOT = process.env.SHOT, shot = (n) => SHOT && p.screenshot({ path: `${SHOT}/${n}.png` });
  await p.evaluate(() => { window.ACT_FAST = false; newGame(); closePanel(); P.gold = 200; addItem('hide', 4); addItem('leather_t', 1); gotoMap('zhennan', 62, 24); S.t = 1440 * 4 + 660; S.ents = S.ents.filter(e => e.k !== 'mon'); P.x = 62; P.y = 24; P.karma = 0;
    const F0 = guildOffers; guildOffers = (f) => { const L = F0(f), T = XZ_BR.pijiang[2].jobs[3]; if (f === 'pijiang' && mapId() === 'zhennan') L[0] = Object.assign({ id: `pijiang:${day()}:nan0`, br: 'nan', kind: 'yw', item: null, n: 1, min: 0 }, T[5], { pay: { g: 34, rep: 2 } }); return L; }; });
  const key = async (k, ms = 260) => { await p.keyboard.press(k); await p.clock.runFor(ms); };
  const pos = () => p.evaluate(() => [P.x, P.y]);
  const walk = async (x, y) => { for (let i = 0; i < 80; i++) { const [a, c] = await pos(); if (a === x && c === y) return true; const k = await p.evaluate(([x, y]) => { const q = findPath({ k: 'npc' }, P.x, P.y, x, y, 40000); if (!q || !q.length) return ''; const s = q[q.length - 1], u = [s % MW, (s / MW) | 0]; return u[0] > P.x ? 'ArrowRight' : u[0] < P.x ? 'ArrowLeft' : u[1] > P.y ? 'ArrowDown' : 'ArrowUp'; }, [x, y]); if (!k) return false; await key(k, 200); } return false; };
  // 走到這個人旁邊（他會照作息走動，走到了再看一次）
  const goto = async (id) => { for (let i = 0; i < 8; i++) { const d = await p.evaluate((id) => { const e = S.ents.find(e => e.def === id); return mdist(e, P) === 1 ? null : DIRS.map(([a, b]) => [e.x + a, e.y + b]).find(([a, b]) => passable(a, b) && !S.ents.some(q => q.x === a && q.y === b) && (findPath({ k: 'npc' }, P.x, P.y, a, b, 40000) || []).length) || 0; }, id); if (d === null) return; if (!d || !await walk(...d)) await key('Space', 300); } r.push('走不到 ' + id + ' ' + await pos()); };
  // 人走開了就重新走到他旁邊：直直追會卡在牌子、牆角
  const bump = async (id) => { await goto(id); for (let i = 0; i < 12 && !(await p.evaluate(() => !!HEAD)); i++) { const s = await p.evaluate((id) => { const e = S.ents.find(e => e.def === id); return [e.x - P.x, e.y - P.y]; }, id); if (Math.abs(s[0]) + Math.abs(s[1]) > 1) { await goto(id); continue; } await key(s[0] > 0 ? 'ArrowRight' : s[0] < 0 ? 'ArrowLeft' : s[1] > 0 ? 'ArrowDown' : 'ArrowUp', 350); } if (await p.evaluate(() => !!HEAD)) return true; r.push('撞不到 ' + id + ' ' + await p.evaluate((id) => { const e = S.ents.find(e => e.def === id); return [P.x, P.y, e.x, e.y, !!PANEL].join(); }, id)); return false; };
  const hb = (t) => p.evaluate((t) => [...hmEl.querySelectorAll('.hb')].findIndex(b => b.textContent.includes(t)), t);
  const press = (t) => p.evaluate((t) => { const q = [...panelEl.querySelectorAll('.opt')]; const i = q.findIndex(b => b.textContent.includes(t) && !b.disabled && !b.classList.contains('dis')); if (i < 0) return panelEl.textContent.slice(0, 300); q[i].click(); return ''; }, t);
  const step = async (t, n) => { const i = await hb(t); if (i < 0) { r.push(`${n} 沒有「${t}」 ` + JSON.stringify(await pos())); return false; } await key('Digit' + (i + 1), 450); return true; };
  await p.clock.runFor(600); await shot('k1_sign');
  if (await bump('yw_meng') && (await shot('k2_head'), await step('行會', '孟銅釦'))) {
    let w = await press('入會'); if (w) r.push('入不了會 ' + w); await p.clock.runFor(250); w = await press('接：合做馬具'); if (w) r.push('接不下 ' + w); await p.clock.runFor(250); await shot('k3_taken');
    await key('Escape', 300); await key('Escape', 300);
    if (await bump('xd_tong') && (await shot('k4_tong'), await step('辦差事', '秦叮噹'))) {
      await shot('k5_done'); if (await p.evaluate(() => gd('pijiang').jobs[0].prog !== 1 || countItem('leather_t'))) r.push('辦差事沒辦成'); await key('Escape', 300);
      if (await bump('yw_meng') && await step('行會', '孟銅釦')) { w = await press('交差：'); if (w) r.push('交不了 ' + w); await p.clock.runFor(250); await shot('k6_paid'); if (await p.evaluate(() => P.xzg.fam['pijiang:nan']) !== 1) r.push('交差沒記'); }
    }
  }
  if (errs.length) r.push('頁面錯誤：' + errs.join(' | '));
  await b.close();
  if (r.length) { console.log('失敗：\n' + r.join('\n')); process.exit(1); }
  console.log('guild3：全部通過');
})();
