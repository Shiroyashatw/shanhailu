// 第 43 批 3B 各區的討伐、收購、送貨：八塊榜（灰窯、渡陰照舊）各生成 30 天，每一筆都驗——
// 討伐：那張圖上生得出來、走得到、是獸不是人，隻數不超過那張圖的窩；收購：那張圖上採得到（走得到的採集點）或窩裡的獸掉得出來，不是任務物品、違禁品；送貨：送得到。
// 張數與比例、同一天不重複、每天至少一張穩的、名稱 8 字內、由來 24 字內且同一塊榜不重複、去哪 7 字內、酬勞跟強弱走；
// 最後實走（真的按鍵、點滑鼠）：在青丘鎮的榜接一張穩的討伐、走去打、回來交。
// 用法：node v2/tests/qregion.js [截圖資料夾]
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const KEY = { '0,-1': 'ArrowUp', '0,1': 'ArrowDown', '-1,0': 'ArrowLeft', '1,0': 'ArrowRight' };
const nextStep = ([x, y]) => {   // 避開人的 BFS；走到旁邊一格就停（照 qboard.js 測試）
  if (Math.abs(P.x - x) + Math.abs(P.y - y) <= 1) return { done: 1 };
  if (PANEL || HEAD) return { panel: 1 };
  const prev = new Int32Array(MW * MH).fill(-2), s = K(P.x, P.y), q = [s]; prev[s] = -1;
  for (let h = 0; h < q.length; h++) { const c = q[h], cx = c % MW, cy = (c / MW) | 0;
    for (const dd of DIRS) { const nx = cx + dd[0], ny = cy + dd[1]; if (!inb(nx, ny)) continue; const nk = K(nx, ny); if (prev[nk] !== -2) continue;
      if (nx === x && ny === y) { let k = c; if (k === s) return { done: 1 }; while (prev[k] !== s) k = prev[k]; return { dx: k % MW - P.x, dy: ((k / MW) | 0) - P.y }; }
      if (!passable(nx, ny) || entAt(nx, ny)) continue; prev[nk] = c; q.push(nk); } }
  return { nopath: 1 };
};
(async () => {
  const SHOT = process.argv[2] || path.resolve(__dirname, '../../docs/specs/batch43/shots_3B'); fs.mkdirSync(SHOT, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  const errs = [], fail = [], ok = (c, m) => { if (!c) fail.push(m); };
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  await p.waitForFunction(() => typeof newGame === 'function' && typeof qrGen === 'function' && S && P);
  const ev = (f, a) => p.evaluate(f, a);
  const fresh = () => ev(() => { newGame(); closePanel(); headClose(); SHL_TIME.weatherHere = () => 'clear'; S.t = 1440 * 4 + 600; P.hp = maxHp(); UI.refresh();
    window.qbAtB = (bid) => { const B = QB_BOARD[bid]; gotoMap(B.m, B.x, B.y + 1); if (!passable(P.x, P.y) || entAt(P.x, P.y)) for (const [dx, dy] of DIRS) if (passable(B.x + dx, B.y + dy) && !entAt(B.x + dx, B.y + dy)) { P.x = B.x + dx; P.y = B.y + dy; break; } UI.refresh(); }; });

  try {
  // 一、表本身：每塊外區的榜都有表；名稱、由來、去哪的字數；由來同一塊榜不重複；討伐的是獸（不是人）；每塊榜都有表（第 48 批 8Q 起灰窯、渡陰也有）
  await fresh();
  const tab = await ev(() => {
    const bad = [], HUMAN = /賊|匪|兵|民|客|販|盜|人$|嘍囉/;
    for (const bid in QB_BOARD) if (!QR[bid]) bad.push(bid + ' 沒有表');
    for (const bid in QR) {
      const T = QR[bid], why = T.k.concat(T.c).map(e => e[3]).concat(T.d);
      if (new Set(why).size !== why.length) bad.push(bid + ' 由來重複');
      for (const w of why) if (w.length > 24) bad.push(bid + ' 由來太長 ' + w);
      for (const e of T.k) { const q = qrKill(e, bid, 0); if (qbQName(q) !== q.title.replace(/^獵殺/, '')) bad.push('名稱太長 ' + q.title); if (q.where.length > 7) bad.push('去哪太長 ' + q.where);
        if (HUMAN.test(FOE[e[0]].name) && !/木人/.test(FOE[e[0]].name)) bad.push('討伐的是人 ' + e[0]); }
      for (const e of T.c) { const q = qrCol(e, bid, 0); if (qbQName(q) !== q.title.replace(/^收購/, '')) bad.push('名稱太長 ' + q.title); if (q.where.length > 7) bad.push('去哪太長 ' + q.where);
        const I = ITEMS[e[0]]; if (!I || I.t === 'quest' || ['salt', 'pig_iron'].includes(e[0])) bad.push('不該收 ' + e[0]); }
      for (const [to] of qrTo(bid)) if (qbQName(qrDlv(to, 1, '', 0)).length > 8) bad.push('送貨名稱太長 ' + to);
    }
    return bad;
  });
  ok(!tab.length, '表不對：' + tab.join('；'));

  // 二、每塊榜各生成 30 天：張數與比例、不重複、每天至少一張穩的、總數不超過上限；記下出現過的每一筆（下一段逐筆驗）
  await fresh();
  const gen = await ev(() => {
    const bad = [], seen = {}, n = {};
    // 每張表的每一筆都驗，不靠抽到
    for (const bid in QR) { for (const e of QR[bid].k) seen[`${bid}|kill|${e[0]}|${e[2]}`] = 5 * 1440 + 600; for (const e of QR[bid].c) { let t = 5 * 1440 + 600; for (let i = 0; i < 4; i++, t += SHL_DATA.TIME.SEASON_DAYS * 1440) { S.t = t; if (qrSeasonOk(e[0])) break; } seen[`${bid}|collect|${e[0]}|${e[2]}`] = t; } }
    for (let d = 0; d < 30; d++) {
      S.t = (5 + d) * 1440 + 600;
      for (const bid in QB_BOARD) {
        S.quests = S.quests.filter(q => q.town !== 'qb');   // 每天從空的榜看（手上沒有接的）
        const rows = qbRows(bid), mine = S.quests.filter(q => q.town === 'qb' && q.bd === bid && q.status === 'open' && !q.x);   // x：連環、高階另外加，不算張數（tests/quest3.js 查）
        const nx = S.quests.filter(q => q.bd === bid && q.x && q.status === 'open').length;
        if (rows.filter(r => !r.held && r.type !== 'bounty').length - nx > Math.max(qbCap(bid), S.quests.filter(q => q.status === 'open' && q.town !== 'qb' && !q.giver && qbBoardOfQ(q) === bid).length)) bad.push(`${bid} 第 ${d} 天超過上限`);
        const c = (k) => mine.filter(q => q.kind === k).length;
        if ((!mine.length && bid !== 'yx_hy' && bid !== 'yx_dy') || c('kill') > 2 || c('collect') > 3 || c('deliver') > 1) bad.push(`${bid} 第 ${d} 天比例 ${c('kill')}/${c('collect')}/${c('deliver')}`);
        const keys = mine.map(q => q.kind + (q.enemy || q.item || q.to)); if (new Set(keys).size !== keys.length) bad.push(`${bid} 第 ${d} 天重複`);
        if (!rows.some(r => r.risk === 0)) bad.push(`${bid} 第 ${d} 天沒有穩的`);
        if (mine.some(q => q.fm !== 1) && !QB_BOARD[bid].town) bad.push(bid + ' 沒人緣的鎮乘了倍率');
        for (const q of mine) { const k = bid + '|' + q.kind + '|' + (q.enemy || q.item || q.to) + '|' + (q.gm || ''); if (!seen[k]) seen[k] = (5 + d) * 1440 + 600; n[bid] = (n[bid] || 0) + 1; }
      }
    }
    return { bad, seen, n };
  });
  ok(!gen.bad.length, '生成不對：' + gen.bad.slice(0, 12).join('；'));
  const kinds = Object.keys(gen.seen).map(k => k.split('|')[1]);
  ok(['kill', 'collect', 'deliver'].every(k => kinds.includes(k)), '三種沒都出現 ' + kinds.join());

  // 三、逐筆驗：討伐——那張圖上那一天生得出來、從進圖的地方走得到牠旁邊，隻數不超過那張圖的窩；收購——那張圖上有走得到的採集點，或窩裡的獸掉這樣東西；送貨——有路
  const each = await ev((seen) => {
    const bad = [];
    const enter = (m) => { const B = Object.values(QB_BOARD).find(x => x.m === m), F = Object.values(FERRY_STOPS).find(f => f.map === m), X = (MAPS[m].exits || [])[0];
      const e = B ? [B.x, B.y + 1] : X ? [X.x, X.y] : [F.boat[0], F.boat[1]]; gotoMap(m, e[0], e[1]);
      for (let r = 0; r < 4 && !passable(P.x, P.y); r++) for (const [dx, dy] of [[0, 0]].concat(DIRS)) if (passable(e[0] + dx * r, e[1] + dy * r)) { P.x = e[0] + dx * r; P.y = e[1] + dy * r; break; } };
    const reach = () => { const R = new Uint8Array(MW * MH), q = [K(P.x, P.y)]; R[q[0]] = 1;
      for (let h = 0; h < q.length; h++) { const c = q[h], x = c % MW, y = (c / MW) | 0; for (const [dx, dy] of DIRS) { const nx = x + dx, ny = y + dy, k = K(nx, ny); if (inb(nx, ny) && !R[k] && passable(nx, ny)) { R[k] = 1; q.push(k); } } }
      return (x, y) => DIRS.some(([dx, dy]) => inb(x + dx, y + dy) && R[K(x + dx, y + dy)]); };
    for (const k in seen) {
      const [bid, kind, id, m] = k.split('|'); S.t = seen[k];
      if (kind === 'deliver') { if (!QB_BOARD[id] || !wmRoute(QB_BOARD[bid].m, QB_BOARD[id].m)) bad.push(k + ' 送不到'); continue; }
      enter(m); const ok = reach();
      if (kind === 'kill') {
        const e = QR[bid].k.find(x => x[0] === id), es = S.ents.filter(x => x.k === 'mon' && !x.dead && (FOE[x.mon].base || x.mon) === id);
        if (!es.length) bad.push(k + ' 圖上沒有'); else if (!es.some(x => ok(x.x, x.y))) bad.push(k + ' 走不到');
        if (e[1] > qrLairs(m, id).reduce((s, l) => s + l.max, 0)) bad.push(k + ' 隻數超過窩');
      } else {
        const nodes = Object.keys(NODE_AT).filter(j => GN[NODE_AT[j].o] && GN[NODE_AT[j].o].item === id && ok(j % MW, (j / MW) | 0));
        const f = qrFoeOf(m, id), es = f && S.ents.filter(x => x.k === 'mon' && !x.dead && (FOE[x.mon].base || x.mon) === f && ok(x.x, x.y));
        if (!nodes.length && !(es && es.length)) bad.push(k + ' 拿不到');
      }
    }
    return bad;
  }, gen.seen);
  ok(!each.length, '打不到、拿不到的上了榜：' + each.join('；'));

  // 四、酬勞跟強弱走：同一塊榜、同一張圖的討伐，越強的（分數×隻數）給越多；收購照價值；送貨越遠越多、押金照酬勞
  const pay = await ev(() => {
    const bad = [];
    for (const bid in QR) {
      const K = QR[bid].k.map(e => [qrScore(e[0]) * e[1], qrKill(e, bid, 0).reward, e[2]]);
      for (const a of K) for (const c of K) if (a[2] === c[2] && a[0] > c[0] && a[1] <= c[1]) bad.push(bid + ' 討伐酬勞沒跟強弱走');
      const D = qrTo(bid).map(([to, h]) => [h, qrDlv(to, h, '', 0)]); if (D[1] && D[1][0] > D[0][0] && D[1][1].reward < D[0][1].reward) bad.push(bid + ' 送貨');
      if (D.some(([, q]) => !(q.deposit > 0 && q.deposit < q.reward))) bad.push(bid + ' 押金');
    }
    const w = qrKill(['wolf', 3, 'wild', ''], 'yx_hy', 0).reward; if (w < 30 || w > 50) bad.push('灰髯狼 ×3 ' + w + ' 兩，接不上灰窯的價');
    return bad;
  });
  ok(!pay.length, '酬勞不對：' + pay.join('；'));

  // 五、指路：討伐指到那張圖的窩；收購在那張圖上指採集點；送貨指到那塊榜
  await fresh();
  const go = await ev(() => {
    const o = {}; qbAtB('yx_zb'); const L = qrGen('yx_zb', day()), k = L.find(q => q.kind === 'kill'), c = L.find(q => q.kind === 'collect');
    const gk = gdQuestGo(k); o.kill = !!gk && gk.m === k.gm && qrLairs(k.gm, k.enemy).some(l => l.x === gk.x && l.y === gk.y);
    gotoMap(c.gm, QB_BOARD.yx_zb.x, QB_BOARD.yx_zb.y + 1); const gc = gdQuestGo(c); o.col = !!gc && gc.m === c.gm;
    const d = qrDlv('yx_zx', 17, '', day()); o.dlv = gdQuestGo(d).m === 'zhenxi';
    o.banner = /任何一塊委託榜/.test(feelHandIn(Object.assign({}, k, { town: 'qb' })));
    return o;
  });
  ok(Object.values(go).every(Boolean), '指路不對 ' + JSON.stringify(go));

  // 六、存讀檔：接了的外區委託存得住、照樣交得了
  await fresh();
  const save = await ev(() => {
    qbAtB('yx_hs'); S.t = Math.floor(S.t / 1440) * 1440 + 600; qbRows('yx_hs');
    const q = S.quests.find(x => x.town === 'qb' && x.bd === 'yx_hs' && x.kind === 'collect'); questTake(q); addItem(q.item, q.need);
    loadState(serialize()); qbAtB('yx_qg'); const q2 = S.quests.find(x => x.id === q.id), g0 = P.gold;
    boardPanel(); PANEL.sel = String(q2.id); renderPanel(); panelEl.querySelector('.qbc [data-act="claim"]').click(); closePanel();
    return { claimed: q2.status === 'claimed', paid: P.gold - g0 === questReward(q2), fm: q2.fm === 1 };
  });
  ok(Object.values(save).every(Boolean), '存讀檔不對 ' + JSON.stringify(save));

  // 七、實走：青丘鎮的委託榜。撞上去、→ 換到討伐、挑一張穩的（滑鼠）、1 接下；走到窩打完；回來撞榜、點可交的那列、點交付
  await fresh();
  const tgt = await ev(() => {
    qbAtB('yx_qq'); S.t = Math.floor(S.t / 1440) * 1440 + 540; P.gold = 60; P.hp = maxHp();
    const fit = (q) => q.kind === 'kill' && q.risk === 0 && qrLairs(q.gm, q.enemy).some(l => l.max >= q.need);   // 穩的、一個窩就湊得齊隻數的
    for (let i = 0; i < 60; i++) { delete qbS().d.yx_qq; qbRows('yx_qq'); if (qbOpenQ('yx_qq').some(fit)) break; }
    const q = qbOpenQ('yx_qq').find(fit);
    P.x = QB_BOARD.yx_qq.x + 2; P.y = QB_BOARD.yx_qq.y + 3; UI.refresh();
    return { id: String(q.id), enemy: q.enemy };
  });
  const walk = async (xy) => { for (let g = 0; g < 500; g++) { const s = await ev(nextStep, xy); if (s.done) return true;
    if (s.panel) { await p.keyboard.press('Escape'); await ev(() => { headClose(); }); continue; } if (s.nopath) { await p.keyboard.press('Space'); continue; }
    await p.keyboard.press(KEY[s.dx + ',' + s.dy]); await p.waitForTimeout(40); } return false; };
  const bump = async (xy) => { const d = await ev((b) => [b[0] - P.x, b[1] - P.y], xy); await p.keyboard.press(KEY[d.join(',')]); await p.waitForFunction(() => PANEL && PANEL.bid); };
  const qq = await ev(() => [QB_BOARD.yx_qq.x, QB_BOARD.yx_qq.y]);
  ok(await walk(qq), '走不到青丘的委託榜');
  await p.waitForTimeout(120); await bump(qq);
  await p.screenshot({ path: `${SHOT}/qq_board.jpg`, quality: 70 });
  await p.keyboard.press('ArrowRight');
  await p.waitForFunction(() => PANEL.ty === 'kill');
  await p.click(`#panel .qbr[data-arg="${tgt.id}"]`);
  await p.screenshot({ path: `${SHOT}/qq_kill.jpg`, quality: 70 });
  await p.keyboard.press('Digit1');
  await p.waitForFunction((id) => S.quests.find(q => String(q.id) === id).status === 'active', tgt.id);
  await p.keyboard.press('Escape'); await p.waitForFunction(() => !PANEL);
  // 走到最近那一隻旁邊，撞牠直到打倒（人會動：每一下都撞牠現在站的那一格）
  let won = false;
  for (let r = 0; r < 300 && !won; r++) {
    const st = await ev((t) => { const q = S.quests.find(x => String(x.id) === t.id); if (q.status === 'done') return { done: 1 };
      const e = S.ents.filter(x => x.k === 'mon' && !x.dead && (FOE[x.mon].base || x.mon) === t.enemy).sort((a, b) => mdist(a, P) - mdist(b, P))[0];
      if (P.hp < maxHp() / 2) { P.hp = maxHp(); }   // 實走看的是委託的流程，不是打得贏打不贏
      return e ? { x: e.x, y: e.y, d: mdist(e, P) } : { none: 1 }; }, tgt);
    if (st.done) { won = true; break; }
    if (st.none) { await ev(() => { passTime(60, {}); }); continue; }
    if (st.d > 1) { const s = await ev(nextStep, [st.x, st.y]); if (s.panel) { await p.keyboard.press('Escape'); await ev(() => { headClose(); }); continue; }
      if (s.dx !== undefined) { await p.keyboard.press(KEY[s.dx + ',' + s.dy]); await p.waitForTimeout(30); continue; } }
    const d = [st.x - (await ev(() => P.x)), st.y - (await ev(() => P.y))];
    if (KEY[d.join(',')]) { await p.keyboard.press(KEY[d.join(',')]); await p.waitForTimeout(30); } else await p.keyboard.press('Space');
    if (await ev(() => !!(PANEL || HEAD))) { await p.keyboard.press('Escape'); await ev(() => { headClose(); }); }
  }
  ok(won, '打不倒 ' + tgt.enemy);
  await p.screenshot({ path: `${SHOT}/qq_done.jpg`, quality: 70 });
  await ev(() => { if (S.over) revive(); P.hp = maxHp(); S.t = Math.max(S.t, Math.floor(S.t / 1440) * 1440 + 480); if (S.t % 1440 > 1150) S.t = Math.floor(S.t / 1440) * 1440 + 1440 + 480; UI.refresh(); });
  ok(await walk(qq), '走不回青丘的委託榜');
  await p.waitForTimeout(120); await bump(qq);
  await p.waitForSelector('#panel .qbr.rdy');
  await p.click('#panel .qbr.rdy');
  await p.screenshot({ path: `${SHOT}/qq_ready.jpg`, quality: 70 });
  const g0 = await ev(() => P.gold);
  await p.click('#panel .qbc [data-act="claim"]');
  await p.waitForFunction((id) => !S.quests.some(q => String(q.id) === id && q.status !== 'claimed'), tgt.id);
  const paid = await ev((g0) => [P.gold - g0, S.log.slice(-8).map(l => l.t).join('｜')], g0);
  ok(paid[0] > 0 && /交付委託/.test(paid[1]), '交付不對 ' + JSON.stringify(paid));
  await p.keyboard.press('Escape');
  // 外區另外兩塊榜各拍一張（破曉前線：沒有穩的討伐，穩的是收購或送貨；鎮北城）
  for (const [bid, f] of [['yx_kl', 'kl_board'], ['yx_zb', 'zb_board']]) {
    await ev((bid) => { closePanel(); qbAtB(bid); S.t = Math.floor(S.t / 1440) * 1440 + 600; UI.refresh(); boardPanel(bid); }, bid);
    await p.waitForSelector('#panel .qbr'); await p.screenshot({ path: `${SHOT}/${f}.jpg`, quality: 70 }); await p.keyboard.press('Escape');
  }
  } catch (e) { fail.push('例外：' + e.message.split('\n').slice(0, 4).join(' ') + ' ' + JSON.stringify(await ev(() => ({ m: mapId(), x: P.x, y: P.y, panel: !!PANEL, log: S.log.slice(-4).map(l => l.t) })))); }
  console.log(errs.length ? 'ERRORS:\n' + errs.join('\n') : '');
  console.log(fail.length ? 'FAIL:\n' + fail.join('\n') : 'qregion OK');
  await b.close();
  process.exit(fail.length || errs.length ? 1 : 0);
})();
