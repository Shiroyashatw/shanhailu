// 第 43 批 3C 懸賞：每區的池子每一種都生得出來、走得到（逐區 50 次）；記帳與進圖生成、換圖不重生；打倒掉信物；領賞（銀兩、聲望／人緣、帶名字的傳聞、行程）；
// 過期兩種說法與實體收掉；信物撤榜後 3 天內照領、再過變雜物；別人打倒的撤榜；追蹤與指路（一片，不是精確的格子）；自己的懸賞令；存讀檔；
// 玩家倒下、過夜照樣走；S.bt 不只加不減（60 天）；最後實走：看榜 → 追蹤 → 走過去 → 打倒 → 回榜領賞（真的按鍵、點滑鼠）。
// 用法：node v2/tests/bounty.js [截圖資料夾]
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const KEY = { '0,-1': 'ArrowUp', '0,1': 'ArrowDown', '-1,0': 'ArrowLeft', '1,0': 'ArrowRight' };
const nextStep = ([x, y]) => {   // 避開人的 BFS；走到旁邊一格就停（照 qboard 測試）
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
  const SHOT = process.argv[2] || path.resolve(__dirname, '../../docs/specs/batch43/shots_3C'); fs.mkdirSync(SHOT, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  const errs = [], fail = [], ok = (c, m) => { if (!c) fail.push(m); };
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  await p.waitForFunction(() => typeof newGame === 'function' && typeof btNew === 'function' && S && P);
  const ev = (f, a) => p.evaluate(f, a);
  const shot = async (f) => { await p.mouse.move(1150, 520); await p.waitForTimeout(80); return p.screenshot({ path: `${SHOT}/${f}.jpg`, type: 'jpeg', quality: 80 }); };
  const fresh = () => ev(() => { newGame(); closePanel(); headClose(); SHL_TIME.weatherHere = () => 'clear'; S.t = 1440 * 4 + 600; P.hp = maxHp(); S.bt = []; S.btx = { d: day(), nx: {}, seq: 0 };
    for (const r in BT_POOL) S.btx.nx[r] = 999;   // 不自己擲：測試自己貼
    UI.refresh();
    // 到某張圖：有出口的站出口裡一格，沒有的站那塊榜旁、或鎮框中間附近能站的地方
    window.btGo = (m) => {
      const M = MAPS[m], e = (M.exits || [])[0], B = Object.values(QB_BOARD).find(x => x.m === m), T = TP_TOWN[m];
      const at = e ? exitIn(e) : B ? [B.x, B.y + 1] : T ? [(T.r[0][0] + T.r[0][2]) >> 1, (T.r[0][1] + T.r[0][3]) >> 1] : [56, 40];
      gotoMap(m, at[0], at[1]);
      if (!passable(P.x, P.y) || entAt(P.x, P.y)) { let best = null; for (let y = 1; y < MH - 1; y++) for (let x = 1; x < MW - 1; x++) if (passable(x, y) && !entAt(x, y) && (!best || mdist({ x, y }, { x: at[0], y: at[1] }) < mdist(best, { x: at[0], y: at[1] }))) best = { x, y }; P.x = best.x; P.y = best.y; }
      return [P.x, P.y];
    };
    window.btReach = (from, to) => { const seen = new Uint8Array(MW * MH), q = [K(from[0], from[1])]; seen[q[0]] = 1;
      for (let h = 0; h < q.length; h++) { const c = q[h], x = c % MW, y = (c / MW) | 0; if (x === to[0] && y === to[1]) return true;
        for (const [dx, dy] of DIRS) { const nx = x + dx, ny = y + dy; if (!inb(nx, ny)) continue; const k = K(nx, ny); if (seen[k] || !(passable(nx, ny) || (nx === to[0] && ny === to[1]))) continue; seen[k] = 1; q.push(k); } }
      return false; };
    window.btClean = (bb) => { btEntsOff(bb, true); S.bt = S.bt.filter(x => x !== bb); btUnreg(bb); };
    window.btBoss = (bb) => { const L = mapId() === bb.m ? S.ents : ((S.maps || {})[bb.m] || {}).ents || []; return L.filter(e => e.bt === bb.id && !e.btf); };
    window.btAt = (bid) => { const B = QB_BOARD[bid]; gotoMap(B.m, B.x, B.y + 1); if (!passable(P.x, P.y) || entAt(P.x, P.y)) for (const [dx, dy] of DIRS) if (passable(B.x + dx, B.y + dy) && !entAt(B.x + dx, B.y + dy)) { P.x = B.x + dx; P.y = B.y + dy; break; } UI.refresh(); };
  });

  try {
  // 一、每區的池子：每一種都生得出來；逐區 50 次都生在走得到、離鎮遠、不在鎮裡的空地；跟班數對；開局前 7 天西山只有穩、吃力
  await fresh();
  const pool = await ev(() => {
    const out = {};
    for (const r in BT_POOL) {
      const o = out[r] = { n: 0, bad: [], kinds: {} }, pairs = [];
      for (const pe of BT_POOL[r]) { o.kinds[pe[0]] = 0; for (const m of pe[3]) pairs.push([pe[0], m]); }
      pairs.sort((a, b) => (a[1] < b[1] ? -1 : 1));
      const reps = Math.ceil(50 / pairs.length);
      for (const [key, m] of pairs) {
        const at = btGo(m);
        for (let i = 0; i < reps; i++) {
          const bb = btNew(r, day(), key); if (!bb) { o.bad.push('生不出 ' + key); continue; }
          bb.m = m; [bb.x, bb.y] = btAim(m); btSync();
          const e = btBoss(bb)[0], mates = S.ents.filter(x => x.bt === bb.id && x.btf).length;
          if (!e) o.bad.push(`${key}@${m} 沒生出來`);
          else {
            o.n++; o.kinds[key]++;
            if (!btReach(at, [e.x, e.y]) || inTown(e.x, e.y) || btTownD(m, e.x, e.y) < 4 || mates !== bb.n || eName(e) !== bb.name || bb.name.length > 8 || bb.crime.length > 12) o.bad.push(`${key}@${m} ${e.x},${e.y} 跟班 ${mates}/${bb.n} ${bb.name}`);
          }
          btClean(bb);
        }
      }
    }
    const early = []; for (let i = 0; i < 40; i++) { const bb = btNew('xs', 3); early.push(bb.risk); btClean(bb); }
    out.early = early.every(r => r <= 1);
    return out;
  });
  for (const r in pool) if (r !== 'early') ok(pool[r].n >= 50 && !pool[r].bad.length && Object.values(pool[r].kinds).every(n => n > 0), `池子 ${r} 不對 ` + JSON.stringify(pool[r]).slice(0, 400));
  ok(pool.early, '開局前 7 天西山出了凶險的');

  // 二、記帳與進圖生成；換圖、存讀檔不重生；打倒掉信物（訊息列一句）、行程記一筆、人形對象照打流寇的善惡；打倒了換圖不再生
  await fresh();
  const led = await ev(() => {
    const o = {}; btGo('wild'); const bb = btNew('xs', day(), 'xs_kou'); bb.m = 'guandao'; [bb.x, bb.y] = btAim('guandao');
    btSync(); o.notYet = btBoss(bb).length === 0;
    const at = btGo('guandao'); o.born = btBoss(bb).length === 1 && S.ents.filter(e => e.bt === bb.id && e.btf).length === bb.n;
    const e = btBoss(bb)[0]; o.far = mdist(e, P) >= BT.far;
    btGo('wild'); o.stored = btBoss(bb).length === 1;   // 收在 S.maps.guandao
    gotoMap('guandao', at[0], at[1]); o.same = btBoss(bb).length === 1 && btBoss(bb)[0].id === e.id;
    const s = serialize(); FOE[btFid(bb)] = undefined; delete ITEMS[bb.tok]; loadState(s);
    const b2 = btGet(bb.id), e2 = btBoss(b2)[0]; o.load = !!e2 && eName(e2) === bb.name && !!FOE[btFid(b2)];
    P.x = e2.x + 1; P.y = e2.y; while (P.x !== e2.x + 1 && false);
    UI.refresh(); const k0 = P.karma; killEnt(e2, P);
    o.down = b2.st === 1 && countItem(b2.tok) === 1 && ITEMS[b2.tok].n === bb.name + '的腰牌' && /帶回任何一塊委託榜領賞/.test(S.log.slice(-6).map(l => l.t).join('|'));
    o.karma = P.karma >= k0; o.trip = !!S.trip && S.trip.boss.includes(bb.name);
    btGo('wild'); btGo('guandao'); o.noRe = btBoss(b2).filter(x => !x.dead).length === 0;
    return o;
  });
  ok(Object.values(led).every(Boolean), '記帳、進圖、打倒不對 ' + JSON.stringify(led));

  // 三、領賞：鎮西城的榜（人緣 +1）、破曉前線的榜（崑崙的懸賞加破曉軍團聲望）；銀兩、帶玩家名字的傳聞
  const claim = await ev(() => {
    const o = {}; const bb = S.bt[0];
    btAt('yx_hy'); S.t = Math.floor(S.t / 1440) * 1440 + 600; qbPanel('yx_hy');
    const r = qbRows('yx_hy').find(x => x.key === 'bt:' + bb.id); o.row = !!r && r.ready && r.btn.label === '領賞';
    const g0 = P.gold, f0 = fvState('zhenxi').v; PANEL.sel = 'bt:' + bb.id; PANEL.run('btn');
    o.gold = P.gold - g0 === bb.reward; o.fav = fvState('zhenxi').v > f0; o.st = bb.st === 2 && !countItem(bb.tok);
    o.rumor = S.npc.heard.some(h => h.kind === 'bt' && h.text.includes(P.name) && h.text.includes(bb.name)); closePanel();
    const kb = btNew('kl', day(), 'kl_qin'); kb.st = 1; addItem(kb.tok, 1); const d0 = repOf('dawn');
    btAt('yx_kl'); qbPanel('yx_kl'); PANEL.sel = 'bt:' + kb.id; PANEL.run('btn'); o.fac = repOf('dawn') > d0 && kb.st === 2; closePanel();
    return o;
  });
  ok(Object.values(claim).every(Boolean), '領賞不對 ' + JSON.stringify(claim));

  // 四、過期：撤榜、傳聞兩種說法、實體收掉（人在別張圖也收）；信物撤榜後 3 天內照領、再過變雜物（能賣）；別人打倒的撤榜
  await fresh();
  const exp = await ev(() => {
    const o = {}; btGo('guandao'); const bb = btNew('xs', day(), 'xs_bing'); bb.m = 'guandao'; [bb.x, bb.y] = btAim('guandao'); btSync(); o.born = btBoss(bb).length === 1;
    btGo('wild'); bb.due = day();
    S.t = day() * 1440 + 360 - 2; passTime(4, {}); o.gone = bb.st === 3 && ((S.maps.guandao || {}).ents || []).every(e => e.bt !== bb.id);
    o.rumor = S.npc.heard.some(h => h.kind === 'bt' && h.text.includes(bb.name));
    const txt = new Set(); for (let i = 0; i < 12; i++) { const x = btNew('bs', day()); x.trk = 1; btEnd(x, day()); txt.add(S.npc.heard[S.npc.heard.length - 1].text.replace(x.name, '')); } o.two = txt.size === 2;
    // 打倒了、撤榜之後 3 天內照領
    const kb = btNew('xs', day(), 'xs_lang'); btDown(kb); kb.due = day(); S.t = day() * 1440 + 360 - 2; passTime(4, {});
    o.late = kb.st === 3 && btCan(kb) && qbRows('yx_hy').some(r => r.key === 'bt:' + kb.id && r.ready);
    for (let i = 0; i < 4; i++) { S.t = day() * 1440 + 360 - 2; passTime(4, {}); }
    o.junk = !btGet(kb.id) && countItem(kb.tok) === 1 && ITEMS[kb.tok].n === '舊信物' && ITEMS[kb.tok].t === 'material' && ITEMS[kb.tok].v > 0 && !qbRows('yx_hy').some(r => r.key === 'bt:' + kb.id);
    // 別人打倒的
    btGo('guandao'); const ob = btNew('xs', day(), 'xs_kou'); ob.m = 'guandao'; [ob.x, ob.y] = btAim('guandao'); btSync();
    const g = S.ents.find(e => e.k === 'npc' && !e.dead) || { k: 'npc' }; killEnt(btBoss(ob)[0], g); o.other = ob.st === 3 && !countItem(ob.tok);
    return o;
  });
  ok(Object.values(exp).every(Boolean), '過期不對 ' + JSON.stringify(exp));

  // 五、追蹤：榜上按「追蹤」→ 眼下多一列，指到出沒那一帶（不是那一格、8 格內）；再按一次取消；別張圖先指出口
  await fresh();
  const trk = await ev(() => {
    window.GUIDE_FORCE = 1; const o = {}; btGo('wild'); const bb = btNew('xs', day(), 'xs_lang'); bb.m = 'wild'; [bb.x, bb.y] = btAim('wild'); btSync(); const e = btBoss(bb)[0];
    btAt('yx_hy'); qbPanel('yx_hy'); PANEL.sel = 'bt:' + bb.id; const r0 = qbRows('yx_hy').find(x => x.key === 'bt:' + bb.id); o.label = r0.btn.label === '追蹤' && !r0.ready;
    PANEL.run('btn'); o.on = bb.trk === 1; closePanel(); UI.refresh();
    const row = gdNow().find(x => x.k === 'lbt' + bb.id); o.row = !!row && row.text === `懸賞・${bb.name}（剩 ${bb.due - day()} 天）` && trkOn('lbt' + bb.id);
    const w = row && gdWhere(row.go); o.fuzzy = !!w && w.m === 'wild' && (w.x !== e.x || w.y !== e.y) && mdist(w, e) <= 10;
    btGo('guandao'); o.away = !!gdMapAt(row.go);
    btAt('yx_hy'); qbPanel('yx_hy'); PANEL.sel = 'bt:' + bb.id; PANEL.run('btn'); o.off = !bb.trk && !gdNow().some(x => x.k === 'lbt' + bb.id); closePanel();
    return o;
  });
  ok(Object.values(trk).every(Boolean), '追蹤不對 ' + JSON.stringify(trk));

  // 六、自己的懸賞令：通緝以上每塊榜最上面一張，沒有按鈕；嫌疑不貼
  const me = await ev(() => {
    const o = {}; lawSt().w = 40; lawSt().charges = ['assault']; P.wanted = 1; o.no = !qbRows('yx_zb').some(r => r.key === 'bt:me');
    P.wanted = 2; const out = {};
    for (const bid in QB_BOARD) { const L = qbRows(bid); out[bid] = L[0].key === 'bt:me' && !L[0].btn && L[0].pay === BOUNTY(40) + ' 兩' && L[0].cells.every(c => c.t.length <= 12); }
    o.all = Object.values(out).every(Boolean); return o;
  });
  ok(Object.values(me).every(Boolean), '自己的懸賞令不對 ' + JSON.stringify(me));

  // 七、倒下、過夜：對象還在、期限照走
  await fresh();
  const die = await ev(() => {
    const o = {}; btGo('wild'); const bb = btNew('xs', day(), 'xs_zhu'); bb.m = 'wild'; [bb.x, bb.y] = btAim('wild'); btSync();
    playerDie('測試'); closePanel(); revive(); closePanel(); o.alive = bb.st === 0 && btBoss(bb).length === 1;
    bb.due = day() + 1; const d0 = day(); for (let i = 0; i < 3; i++) { S.t = day() * 1440 + 360 - 2; P.hp = maxHp(); passTime(4, {}); } o.night = day() >= d0 + 3 && bb.st === 3 && btBoss(bb).filter(e => !e.dead).length === 0;
    return o;
  });
  ok(Object.values(die).every(Boolean), '倒下、過夜不對 ' + JSON.stringify(die));

  // 八、60 天：照常擲、有打有領有撤，S.bt 不只加不減、登記跟著清
  await fresh();
  const soak = await ev(() => {
    for (const r in BT_POOL) S.btx.nx[r] = 0;
    let max = 0;
    for (let i = 0; i < 60; i++) {
      S.t += 1440; btDays();
      for (const bb of S.bt) if (bb.st === 0 && Math.random() < .15) { btDown(bb); if (Math.random() < .5) btClaim(bb); }
      max = Math.max(max, S.bt.length);
    }
    const reg = Object.keys(FOE).filter(k => /^bt_b\d+$/.test(k) && !btGet(k.slice(3))).length;
    return { max, n: S.bt.length, seq: S.btx.seq, reg, old: S.bt.every(bb => bb.st < 2 || day() <= bb.end + BT.keep) };
  });
  ok(soak.max <= 40 && soak.seq > 20 && soak.reg === 0 && soak.old, '60 天的 S.bt 不對 ' + JSON.stringify(soak));

  // 九、實走：灰窯鎮的委託榜撞上去 → 點「懸賞」→ 點那一列 → 追蹤 → 走出南門 → 走近看到頭上的記號 → 打倒 → 走回榜 → 點「領賞」
  await fresh();
  const bid = await ev(() => {
    window.GUIDE_FORCE = 1; S.t = Math.floor(S.t / 1440) * 1440 + 540; P.gold = 60; P.hp = maxHp();
    for (const r of ['xs', 'bs', 'kl']) btNew(r, day());
    const bb = btNew('xs', day(), 'xs_lang'); bb.n = 0; bb.hp = 1; bb.dm = .5; btReg(bb); bb.m = 'wild'; bb.x = GATE_X + 18; bb.y = TOWN[3] + 14;
    const d = BLD[BIDX.hy_board].doors[0]; P.x = d[0]; P.y = d[1] + 4; S.ents = S.ents.filter(e => e.k !== 'mon'); btSync(); UI.refresh(); window.btBid = bb.id; return bb.id;
  });
  const walk = async (xy, stop) => { for (let g = 0; g < 500; g++) { if (stop && await ev(stop)) return true; const s = await ev(nextStep, typeof xy === 'function' ? await ev(xy) : xy); if (s.done) return true;
    if (s.panel) { await p.keyboard.press('Escape'); await ev(() => { headClose(); }); continue; } if (s.nopath) { await p.keyboard.press('Space'); continue; }
    await p.keyboard.press(KEY[s.dx + ',' + s.dy]); await p.waitForTimeout(40); } return false; };
  const bump = async (xy) => { const d = await ev((b) => [b[0] - P.x, b[1] - P.y], xy); await p.keyboard.press(KEY[d.join(',')]); await p.waitForFunction(() => PANEL && PANEL.bid); };
  const hy = [81, 19];
  ok(await walk(hy), '走不到灰窯的委託榜'); await p.waitForTimeout(150); await bump(hy);
  await p.click('#panel .qbtab[data-arg="bounty"]');
  await p.waitForFunction(() => PANEL.ty === 'bounty');
  await p.click(`#panel .qbr[data-arg="bt:${bid}"]`);
  await shot('board_bounty');
  const tabN = await ev(() => +panelEl.querySelector('.qbtab[data-arg="bounty"] b').textContent);
  ok(tabN >= 2, '懸賞那一格的數字不對 ' + tabN);
  await p.click('#panel .qbc [data-act="main"]');
  await p.waitForFunction((id) => btGet(id).trk === 1, bid);
  await p.keyboard.press('Escape'); await p.waitForFunction(() => !PANEL);
  await p.waitForTimeout(200); await shot('track_hud');
  const hud = await ev(() => gnowEl.textContent);
  ok(/懸賞・/.test(hud), '眼下沒有懸賞那一列 ' + hud);
  // 照指路走到那一帶，再看得到人就朝他走
  await ev(() => { const r = gdNow().find(x => /^lbt/.test(x.k)); window.btW = gdWhere(r.go); });
  ok(await walk(() => [btW.x, btW.y], () => { const e = S.ents.find(x => x.bt === btBid && !x.dead); return e && mdist(e, P) <= 6; }), '照指路走不到那一帶');
  await walk(() => { const e = S.ents.find(x => x.bt === btBid && !x.dead); return [e.x, e.y]; }, () => { const e = S.ents.find(x => x.bt === btBid && !x.dead); return !e || mdist(e, P) <= 6; });   // 牠會在窩邊走動：到了那一帶再朝牠走
  await p.waitForTimeout(150); await shot('target');
  const seen = await ev(() => { const e = S.ents.find(x => x.bt === btBid && !x.dead); return !!e && mdist(e, P) <= BT.see; });
  ok(seen, '走近了沒看到對象');
  for (let g = 0; g < 300 && !(await ev((id) => btGet(id).st === 1, bid)); g++) {
    const s = await ev(() => { const e = S.ents.find(x => x.bt === btBid && !x.dead); if (!e) return { gone: 1 }; P.hp = Math.max(P.hp, 30); if (mdist(e, P) === 1) return { dx: e.x - P.x, dy: e.y - P.y }; return null; });
    if (s && s.gone) break;
    if (s) { await p.keyboard.press(KEY[s.dx + ',' + s.dy]); await p.waitForTimeout(40); continue; }
    const st = await ev(nextStep, await ev(() => { const e = S.ents.find(x => x.bt === btBid && !x.dead); return [e.x, e.y]; }));
    if (st.panel) { await p.keyboard.press('Escape'); continue; } if (st.dx !== undefined) await p.keyboard.press(KEY[st.dx + ',' + st.dy]); else await p.keyboard.press('Space');
  }
  const down = await ev((id) => ({ st: btGet(id).st, tok: countItem(btGet(id).tok), log: S.log.slice(-8).map(l => l.t).join('｜') }), bid);
  ok(down.st === 1 && down.tok === 1 && /帶回任何一塊委託榜領賞/.test(down.log), '實走打倒不對 ' + JSON.stringify(down));
  await ev(() => { S.t = Math.max(S.t, Math.floor(S.t / 1440) * 1440 + 540); });
  ok(await walk(hy), '走不回灰窯的委託榜'); await p.waitForTimeout(150); await bump(hy);
  await p.waitForSelector(`#panel .qbr.rdy[data-arg="bt:${bid}"]`);
  await p.click(`#panel .qbr[data-arg="bt:${bid}"]`);
  await shot('claim_ready');
  const g0 = await ev(() => P.gold);
  await p.click('#panel .qbc [data-act="main"]');
  await p.waitForFunction((id) => btGet(id).st === 2, bid);
  const paid = await ev(([g0, id]) => [P.gold - g0, btGet(id).reward, S.log.slice(-6).map(l => l.t).join('｜')], [g0, bid]);
  ok(paid[0] === paid[1] && /賞銀/.test(paid[2]), '點滑鼠領賞不對 ' + JSON.stringify(paid));
  await p.keyboard.press('Escape');
  // 被通緝：自己的懸賞令置頂
  await ev(() => { lawSt().w = 40; lawSt().charges = ['assault']; P.wanted = 2; UI.refresh(); });
  await bump(hy); await p.click('#panel .qbr.pin'); await shot('wanted');
  await p.keyboard.press('Escape');
  } catch (e) { fail.push('例外：' + e.message.split('\n')[0] + ' ' + JSON.stringify(await ev(() => ({ m: mapId(), x: P.x, y: P.y, panel: !!PANEL, log: S.log.slice(-4).map(l => l.t) })))); }
  console.log(errs.length ? 'ERRORS:\n' + errs.join('\n') : '');
  console.log(fail.length ? 'FAIL:\n' + fail.join('\n') : 'bounty OK');
  await b.close();
  process.exit(fail.length || errs.length ? 1 : 0);
})();
