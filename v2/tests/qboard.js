// 第 43 批 3A 委託榜整合：十塊榜同一個面板；每種現成的委託歸到對的類型；一個上限；任何一塊榜交付（送貨照舊）；先貼近的；改名（畫面上沒有「遠行」）；
// 規矩在提示框、內容卡沒有成段的字；鍵盤；存讀檔（舊存檔手上的地城委託照樣交得了）；給第二波的介面（假的委託、假的懸賞列、置頂列各接一次）；
// 最後實走（真的按鍵、點滑鼠）：灰窯鎮衙的榜看、換類型、接、走開再回來交，鎮西城、青丘的榜各拍一張。
// 用法：node v2/tests/qboard.js [截圖資料夾]
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const KEY = { '0,-1': 'ArrowUp', '0,1': 'ArrowDown', '-1,0': 'ArrowLeft', '1,0': 'ArrowRight' };
const nextStep = ([x, y]) => {   // 避開人的 BFS（照 yuanxing.js 測試）；走到旁邊一格就停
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
  const SHOT = process.argv[2] || path.resolve(__dirname, '../../docs/specs/batch43/shots_3A'); fs.mkdirSync(SHOT, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  const errs = [], fail = [], ok = (c, m) => { if (!c) fail.push(m); };
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  await p.waitForFunction(() => typeof newGame === 'function' && typeof qbPanel === 'function' && S && P);
  const ev = (f, a) => p.evaluate(f, a);
  const fresh = () => ev(() => { newGame(); closePanel(); headClose(); SHL_TIME.weatherHere = () => 'clear'; S.t = 1440 * 4 + 600; P.hp = maxHp(); UI.refresh();
    window.qbAtB = (bid) => { const B = QB_BOARD[bid]; gotoMap(B.m, B.x, B.y + 1); if (!passable(P.x, P.y) || entAt(P.x, P.y)) for (const [dx, dy] of DIRS) if (passable(B.x + dx, B.y + dy) && !entAt(B.x + dx, B.y + dy)) { P.x = B.x + dx; P.y = B.y + dy; break; } UI.refresh(); }; });

  try {
  // 一、十塊榜：撞上去都開同一個面板（抬頭「委託榜・鎮名」＋手上幾張、一排類型）；畫面上沒有「遠行」；內容卡每一格 12 字內、名稱 8 字內、由來 24 字內
  await fresh();
  const all = await ev(() => {
    const out = [];
    for (const bid in QB_BOARD) {
      const B = QB_BOARD[bid]; qbAtB(bid); interactObj(B.x, B.y);
      const o = { bid, open: !!PANEL && panelEl.querySelector('h2').textContent.startsWith('委託榜・' + B.n) && /手上 \d／\d/.test(panelEl.querySelector('h2').textContent) && panelEl.querySelectorAll('.qbtab').length === 6, bad: [] };
      const rows = [...panelEl.querySelectorAll('.qbr')].map(r => r.dataset.arg); o.n = rows.length;
      for (const k of rows) {
        PANEL.sel = k; renderPanel(); const c = panelEl.querySelector('.qbc');
        for (const el of c.querySelectorAll('.qbcl')) if (el.innerText.trim().length > 12) o.bad.push(el.innerText);
        if (c.querySelector('.dt-h b').textContent.length > 8) o.bad.push(c.querySelector('.dt-h b').textContent);
        const say = c.querySelector('.say'); if (say && say.textContent.length > 24) o.bad.push(say.textContent);
        if (/遠行/.test(panelEl.textContent)) o.bad.push('遠行');
        const r = panelEl.querySelector('.qbr.sel'); if (r && r.getBoundingClientRect().height > 40) o.bad.push('換行 ' + r.innerText);
      }
      o.hint = OB[K(B.x, B.y)] === O.YX_BOARD ? ODEF[O.YX_BOARD].hint(0, B.x, B.y).act : '';
      closePanel(); out.push(o);
    }
    // 鎮西將軍府門口那塊懸賞榜也是鎮西的委託榜
    qbAtB('yx_zx'); gotoMap('zhenxi', 34, 20); ODEF[O.ZX_BOUNTY].use(34, 19); out.push({ bid: 'zx_fu', open: !!PANEL && PANEL.bid === 'yx_zx', bad: [], n: 1, hint: '' }); closePanel();
    return out;
  });
  for (const o of all) ok(o.open && o.n > 0 && !o.bad.length && (o.hint === '' || o.hint === '看委託'), `榜 ${o.bid} 不對 ` + JSON.stringify(o));
  ok(all.length === 11, '不是十塊榜：' + all.length);
  const words = await ev(() => {
    helpPanel(); gdHelpTo('出門'); const h = panelEl.textContent; closePanel();
    const items = Object.keys(ITEMS).filter(k => /^yx_x_/.test(k)).map(k => ITEMS[k].desc).join('');
    const why = Object.values(YX_TALE).flatMap(t => t.by).map(s => qbWhy(s)).filter(s => s.length > 24);
    return { help: !/遠行/.test(h) && ['討伐', '懸賞', '收購', '送貨', '地城', '任何一塊委託榜'].every(w => h.includes(w)), items: !/遠行/.test(items), why, n: ODEF[O.YX_BOARD].n };
  });
  ok(words.help && words.items && words.n === '委託榜', '說明、物品、物件名還有「遠行」或少了類型 ' + JSON.stringify(words));
  ok(!words.why.length, '由來超過 24 字：' + words.why.join('；'));

  // 二、每種現成的委託歸到對的類型
  await fresh();
  const types = await ev(() => {
    const fx = (id) => S.quests.find(q => q.id === id), o = {};
    const c = [[fx('b_wolf'), 'kill'], [fx('b_guyao'), 'dun'], [fx('b_jiku'), 'dun'], [fx('b_zz_toad'), 'kill'], [{ kind: 'kill', enemy: 'wolf' }, 'kill'], [{ kind: 'clear', site: 'x', enemy: 'bandit' }, 'kill'],
      [{ kind: 'pxkill', town: 'poxiao' }, 'kill'], [{ kind: 'tide' }, 'kill'], [{ kind: 'collect' }, 'collect'], [{ kind: 'deliver' }, 'deliver'],
      [{ kind: 'yx', yx: 'tan' }, 'dun'], [{ kind: 'yx', yx: 'qing' }, 'dun'], [{ kind: 'yx', yx: 'qu' }, 'dun'], [{ kind: 'yx', yx: 'xun' }, 'dun'], [{ kind: 'kill', qbType: 'bounty' }, 'bounty']];
    o.bad = c.filter(([q, t]) => !q || qbTypeOf(q) !== t).map(([q, t]) => JSON.stringify(q) + '≠' + t);
    o.sub = qbQRow(fx('b_guyao'), 'yx_hy').sub === '清' && qbDunOf(fx('b_jiku')) === 'jiku';
    o.noQing = !yxKinds('guyao').includes('qing') && !yxKinds('jiku').includes('qing') && YX_NOQING.guyao;
    return o;
  });
  ok(!types.bad.length && types.sub && types.noQing, '類型歸錯 ' + JSON.stringify(types));

  // 三、一個上限：不分類型共用 questMax；滿了按鈕變暗、按下去說為什麼；沒有人緣系統的鎮 3 張；地城委託不再另算 2 張
  await fresh();
  const cap = await ev(() => {
    const o = {}; qbAtB('yx_hy'); S.t = Math.floor(S.t / 1440) * 1440 + 600;
    const open = qbOpenQ('yx_hy').filter(q => !q.fixed && q.kind !== 'deliver'), off = yxOpen('yx_hy');
    S.yx.of.yx_hy.push(Object.assign({}, off[0], { k: off[0].k + 'b' }), Object.assign({}, off[0], { k: off[0].k + 'c' }));
    o.max = qbMax('yx_hy') === questMax('huiyao');
    yxTake('yx_hy', off[0].k); yxTake('yx_hy', off[0].k + 'b'); questTake(open[0]);
    o.three = qbHeld().length === 3;
    questTake(open[1]); o.blockQ = open[1].status === 'open' && /手上已滿 3／3/.test(lastLog());
    o.blockY = !!yxTake('yx_hy', off[0].k + 'c') && qbHeld().length === 3;
    boardPanel(); PANEL.sel = open[1].id; renderPanel(); const btn = panelEl.querySelector('.qbc [data-act="take"]');
    o.dim = btn.classList.contains('dim'); btn.click(); o.why = /手上已滿/.test(lastLog()) && open[1].status === 'open'; closePanel();
    o.qq = qbMax('yx_qq') === 3 && qbMax('yx_kl') === 3;
    o.title = (boardPanel(), panelEl.querySelector('h2').textContent.includes('手上 3／3')); closePanel();
    return o;
  });
  ok(Object.values(cap).every(Boolean), '一個上限不對 ' + JSON.stringify(cap));

  // 四、任何一塊榜交付：灰窯接的討伐在鎮西交（倍率照灰窯接下時，人緣加灰窯）；地城委託在青丘交（聲望加青丘那一家）；送貨只在指定那塊
  await fresh();
  const pay = await ev(() => {
    const o = {}; qbAtB('yx_hy'); S.t = Math.floor(S.t / 1440) * 1440 + 600; S.favor.v = 30;
    const k = qbOpenQ('yx_hy').find(q => !q.fixed && q.kind !== 'deliver'); questTake(k); const fm = k.fm; k.status = 'done';
    S.favor.v = 0; fvToday(S.favor).gain = 0; const fv0 = S.favor.v;
    qbAtB('yx_zx'); boardPanel(); PANEL.sel = k.id; renderPanel(); const g0 = P.gold;
    panelEl.querySelector('.qbc [data-act="claim"]').click(); closePanel();
    o.kill = k.status === 'claimed' && P.gold - g0 === Math.round(k.reward * fm) && fm > 1 && S.favor.v === fv0 + 1;
    qbAtB('yx_hy'); const y = yxOpen('yx_hy')[0]; yxTake('yx_hy', y.k); const q = yxAll()[0]; q.ok = 1; if (q.yx === 'qu') addItem(q.it, q.need);
    qbAtB('yx_qq'); const r0 = fqRepOf('huli'); boardPanel(); PANEL.sel = String(q.id); renderPanel(); const g1 = P.gold;
    panelEl.querySelector('.qbc [data-act="claim"]').click(); closePanel(); o.dun = !yxAll().length && P.gold - g1 === q.reward && fqRepOf('huli') > r0;
    qbAtB('yx_hy'); for (let i = 0; i < 80 && !qbOpenQ('yx_hy').some(x => x.kind === 'deliver'); i++) { S.quests = S.quests.filter(x => x.fixed || x.town !== 'huiyao' || x.status !== 'open'); genQuests('huiyao'); }
    const d = qbOpenQ('yx_hy').find(x => x.kind === 'deliver'); questTake(d);
    qbAtB('yx_zx'); o.notHere = !questReady(d); boardPanel(); PANEL.sel = d.id; renderPanel(); o.tip = /渡陰關/.test(GTIP[+panelEl.querySelector('.qbc [data-act="claim"]').dataset.g][1]); closePanel();
    qbAtB('yx_dy'); o.there = questReady(d);
    return o;
  });
  ok(Object.values(pay).every(Boolean), '交付不對 ' + JSON.stringify(pay));

  // 五、先貼近的：鄰區的地城委託每塊榜最多 1 張；自己這一區有的先貼；開局前 7 天灰窯不貼凶險；總數不超過這塊榜的上限
  await fresh();
  const near = await ev(() => {
    const bad = []; let hy = 0;
    for (let i = 0; i < 40; i++) {
      yxS().of = {};
      for (const bid in QB_BOARD) {
        qbAtB(bid); const own = YX_R[QB_BOARD[bid].region] || [], L = yxOffers(bid), nb = L.filter(o => !own.includes(o.dun)).length;
        const ownPool = yxPool(bid).filter(id => own.includes(id)).length;
        if (nb > 1 || (ownPool >= L.length && nb > 0 && ownPool >= YX.per)) bad.push(bid + ' 鄰區 ' + nb);
        if (qbOpenQ(bid).length + L.length > QB_BOARD[bid].cap) bad.push(bid + ' 超過上限');
        if (bid === 'yx_hy' && L.some(o => tpRisk(o.dun) >= 2)) hy++;
      }
    }
    return { bad, hy };
  });
  ok(!near.bad.length && near.hy === 0, '先貼近的不對 ' + JSON.stringify(near));

  // 六、提示框有規矩；打烊有鎖、按鈕變暗
  await fresh();
  const tips = await ev(() => {
    qbAtB('yx_hy'); S.t = Math.floor(S.t / 1440) * 1440 + 600; boardPanel(); const o = {};
    const tx = () => GTIP.map(g => g[1]).join('\n');
    PANEL.sel = 'b_wolf'; renderPanel(); o.kill = /任何一塊委託榜/.test(tx()) && /逾期撕榜/.test(tx()) && /親手/.test(tx());
    const c = qbOpenQ('yx_hy').find(q => q.kind === 'collect'); if (c) { PANEL.sel = c.id; renderPanel(); o.collect = /贓物也收/.test(tx()); } else o.collect = true;
    PANEL.sel = yxOpen('yx_hy')[0].k; renderPanel(); o.dun = /託的/.test(tx()) && panelEl.querySelectorAll('.qbc .kbc').length >= 3;
    o.hand = /不分類型/.test(tx());
    o.noRules = !/逾期|撕榜|任何一塊|贓物/.test(panelEl.querySelector('.qbc').innerText);
    closePanel(); S.t = Math.floor(S.t / 1440) * 1440 + 1300; boardPanel();
    o.lock = !!panelEl.querySelector('h2 .qblk') && /開榜/.test(tx()) && [...panelEl.querySelectorAll('.qbc .opt.main')].every(b => b.classList.contains('dim')) && !/打烊/.test(panelEl.querySelector('.body').innerText);
    closePanel(); return o;
  });
  ok(Object.values(tips).every(Boolean), '提示框或打烊不對 ' + JSON.stringify(tips));

  // 七、存讀檔：舊存檔（沒有 S.qb）手上的地城委託照樣在、交得了；第二波的欄位存得住
  await fresh();
  const save = await ev(() => {
    qbAtB('yx_zx'); S.t = Math.floor(S.t / 1440) * 1440 + 600; const y = yxOpen('yx_zx')[0]; yxTake('yx_zx', y.k); const id = yxAll()[0].id;
    const old = JSON.parse(serialize()); delete old.qb; loadState(old); qbAtB('yx_hy');
    const q = yxAll().find(x => x.id === id); q.ok = 1; if (q.yx === 'qu') addItem(q.it, q.need);
    boardPanel(); const there = !!panelEl.querySelector(`.qbr[data-arg="${id}"].rdy`); PANEL.sel = String(id); renderPanel();
    panelEl.querySelector('.qbc [data-act="claim"]').click(); closePanel();
    loadState(serialize()); return { there, claimed: !yxAll().length, qb: !!S.qb };
  });
  ok(save.there && save.claimed && save.qb, '存讀檔不對 ' + JSON.stringify(save));

  // 八、給第二波的介面：qbGenAdd 貼一張假的委託（青丘的討伐）、qbRowAdd 加一列假的懸賞（不用接，另有按鈕）與一列置頂；各接一次
  await fresh();
  const api = await ev(() => {
    const o = {}; let tracked = 0; QB_GEN.length = 0;   // 只看假的這一張（3B 的 qregion.js 也往青丘貼）
    if (typeof btS === 'function') { btS(); S.bt = []; S.btx = { d: btDawnDay(), nx: Object.fromEntries(Object.keys(BT_POOL).map(r => [r, 1e9])), seq: 0 }; }   // 3C 的懸賞另外有測試：這裡只看假的那兩列
    qbGenAdd((bid, d) => (bid === 'yx_qq' ? [{ kind: 'kill', enemy: 'wolf', need: 2, title: '灰髯狼 ×2', reward: 50, due: d + 3, why: '狐市的人託的：狼叼走了羊。', hrs: 4, risk: 1, where: '青丘外' }] : []));
    qbRowAdd((bid) => [{ key: 'bt:1', type: 'bounty', ic: icoURL('bandit'), name: '黑鬚韓', risk: 2, due: '5 天', pay: '120 兩', why: '劫了三趟鹽車。',
      cells: [{ ic: 'pin', n: '最後出沒', t: '灰窯原・東北', tip: '走近了才看得到人。' }, { risk: 2, n: '險度', t: '凶險', tip: '' }], kb: { id: null, hours: 6 },
      btn: { label: '追蹤', act: 'main', tip: '不用接：誰打倒誰領。', go: () => { tracked++; } } },
    { key: 'bt:me', type: 'bounty', pin: 1, ic: icoURL('bandit'), name: '你的懸賞令', risk: null, due: '', pay: '80 兩', cells: [{ ic: 'pay', n: '賞銀', t: '80 兩', tip: '補罰金或自首就撤。' }] }]);
    qbAtB('yx_qq'); S.t = Math.floor(S.t / 1440) * 1440 + 600; boardPanel();
    const keys = [...panelEl.querySelectorAll('.qbr')].map(r => r.dataset.arg);
    o.pin = keys[0] === 'bt:me'; o.row = keys.includes('bt:1');
    const q = S.quests.find(x => x.town === 'qb' && x.bd === 'yx_qq'); o.posted = !!q && keys.includes(String(q.id)) && q.fm === 1;
    o.tab = panelEl.querySelector('.qbtab[data-arg="bounty"] b').textContent === '2';
    panelEl.querySelector('.qbtab[data-arg="bounty"]').click(); o.filter = [...panelEl.querySelectorAll('.qbr')].every(r => /^bt:/.test(r.dataset.arg));
    PANEL.sel = 'bt:1'; renderPanel(); panelEl.querySelector('.qbc [data-act="main"]').click(); o.track = tracked === 1 && qbHeld().length === 0;
    PANEL.sel = 'bt:me'; renderPanel(); o.noBtn = !panelEl.querySelector('.qbc .opt');
    panelEl.querySelector('.qbtab[data-arg="all"]').click(); PANEL.sel = String(q.id); renderPanel(); panelEl.querySelector('.qbc [data-act="take"]').click();
    o.take = q.status === 'active' && qbHeld().length === 1 && TIPS.qh(String(q.id)).rows[0][1] === '委託榜・青丘鎮'; closePanel();
    for (let i = 0; i < 2; i++) killEnt(spawnFoe('wolf', P.x + 20, P.y + i), P);
    o.done = q.status === 'done';
    qbAtB('yx_hy'); const g0 = P.gold, r0 = fqRepOf('huli'); boardPanel(); PANEL.sel = String(q.id); renderPanel(); panelEl.querySelector('.qbc [data-act="claim"]').click(); closePanel();
    o.claim = q.status === 'claimed' && P.gold - g0 === questReward(q) && fqRepOf('huli') > r0;
    // 逾期：接了沒辦成，過期隔天清晨撕；開著的那張換日換掉
    S.qb.d.yx_qq = -1; qbAtB('yx_qq'); qbRows('yx_qq'); const q2 = S.quests.find(x => x.town === 'qb' && x.status === 'open'); questTake(q2); q2.due = day() - 1;
    S.t = day() * 1440 + 360 - 2; passTime(2, {}); o.exp = !S.quests.includes(q2) && !S.quests.some(x => x.town === 'qb' && x.status === 'claimed');
    QB_GEN.length = 0; QB_ROWS.length = 0;
    return o;
  });
  ok(Object.values(api).every(Boolean), '第二波的介面不對 ' + JSON.stringify(api));

  // 九、實走：真的按鍵。灰窯鎮的委託榜：撞上去、→ 換到地城、↓ 選、1 接下；Esc；再撞一下、選那張、2 放棄；換到討伐接灰髯狼，打完回來點滑鼠交
  await fresh();
  await ev(() => { S.t = Math.floor(S.t / 1440) * 1440 + 540; P.gold = 60; const d = BLD[BIDX.hy_board].doors[0]; P.x = d[0]; P.y = d[1] + 4; S.ents = S.ents.filter(e => e.k !== 'mon'); UI.refresh(); });
  const walk = async (xy) => { for (let g = 0; g < 400; g++) { const s = await ev(nextStep, xy); if (s.done) return true;
    if (s.panel) { await p.keyboard.press('Escape'); await ev(() => { headClose(); }); continue; } if (s.nopath) { await p.keyboard.press('Space'); continue; }
    await p.keyboard.press(KEY[s.dx + ',' + s.dy]); await p.waitForTimeout(60); } return false; };
  const bump = async (xy) => { const d = await ev((b) => [b[0] - P.x, b[1] - P.y], xy); await p.keyboard.press(KEY[d.join(',')]); await p.waitForFunction(() => PANEL && PANEL.bid); };
  const hy = [81, 19];
  ok(await walk(hy), '走不到灰窯的委託榜');
  await p.waitForTimeout(150); await bump(hy);
  await p.screenshot({ path: `${SHOT}/after_hy.jpg` });
  await p.keyboard.press('ArrowLeft');   // 從「全部」往左繞到最後一個有的類型：地城
  await p.waitForFunction(() => PANEL.ty === 'dun');
  await p.keyboard.press('ArrowDown');
  const dk = await ev(() => PANEL.sel);
  await p.screenshot({ path: `${SHOT}/after_dun.jpg` });
  await p.keyboard.press('Digit1');
  await p.waitForFunction(() => yxAll().length === 1);
  const k1 = await ev(() => ({ sel: PANEL.sel, held: !!panelEl.querySelector('.qbr.sel.held'), log: lastLog() }));
  ok(k1.held && /接下委託/.test(k1.log) && !/遠行/.test(k1.log), '鍵盤接下不對 ' + JSON.stringify(k1) + ' ' + dk);
  await p.keyboard.press('Digit2');
  await p.waitForFunction(() => yxAll().length === 0);
  await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight');   // 地城 → 全部 → 討伐
  await p.waitForFunction(() => PANEL.ty === 'kill');
  await p.click('#panel .qbr[data-arg="b_wolf"]');
  await p.click('#panel .qbc [data-act="take"]');
  await p.waitForFunction(() => S.quests.find(q => q.id === 'b_wolf').status === 'active');
  await p.keyboard.press('Escape');
  await p.waitForFunction(() => !PANEL);
  await ev(() => { for (let i = 0; i < 3; i++) killEnt(spawnFoe('wolf', P.x + 25, P.y + i), P); P.x += 0; UI.refresh(); });
  const hud = await ev(() => $('qhud').textContent);
  ok(/灰髯狼 ×3/.test(hud) && /可交付/.test(hud), '右欄沒寫可交付 ' + hud);
  await bump(hy);
  await p.waitForSelector('#panel .qbr.rdy');
  await p.screenshot({ path: `${SHOT}/after_ready.jpg` });
  await p.click('#panel .qbr.rdy');
  const g0 = await ev(() => P.gold);
  await p.click('#panel .qbc [data-act="claim"]');
  await p.waitForFunction(() => S.quests.find(q => q.id === 'b_wolf').status === 'claimed');
  const paid = await ev((g0) => [P.gold - g0, S.log.slice(-8).map(l => l.t).join('｜')], g0);
  ok(paid[0] > 0 && /交付委託/.test(paid[1]), '點滑鼠交付不對 ' + JSON.stringify(paid));
  await p.keyboard.press('Escape');
  // 鎮西城、青丘的榜各拍一張
  for (const [bid, f] of [['yx_zx', 'after_zx'], ['yx_qq', 'after_qq']]) {
    await ev((bid) => { closePanel(); qbAtB(bid); S.t = Math.floor(S.t / 1440) * 1440 + 600; outBack(S.t); UI.refresh(); }, bid);
    const B = await ev((bid) => [QB_BOARD[bid].x, QB_BOARD[bid].y], bid);
    ok(await walk(B), '走不到 ' + bid); await p.waitForTimeout(120); await bump(B);
    await p.screenshot({ path: `${SHOT}/${f}.jpg` }); await p.keyboard.press('Escape');
  }
  // 十、辦成了指回最近的一塊榜：人在青丘指青丘那塊；人在灰窯原（發榜的鎮）照舊指鎮衙門口那塊
  { const g = await ev(() => { const q = { id: 'tq', town: 'huiyao', kind: 'kill', enemy: 'wolf', need: 1, prog: 1, title: '灰髯狼 ×1', reward: 10, due: day() + 9, status: 'done' }; S.quests.push(q);
      qbAtB('yx_qq'); const a = trkQGo(q); gotoMap('wild', GATE_X, TOWN[3] + 1); const b = trkQGo(q); S.quests.pop(); return { a, b }; });
    ok(g.a && g.a.m === 'qingqiu' && g.a.x === 0 + (await ev(() => QB_BOARD.yx_qq.x)) && g.b && g.b.b === 'hy_board', '辦成了沒指回最近的榜 ' + JSON.stringify(g)); }
  } catch (e) { fail.push('例外：' + e.message.split('\n')[0] + ' ' + JSON.stringify(await ev(() => ({ m: mapId(), x: P.x, y: P.y, panel: !!PANEL, log: S.log.slice(-4).map(l => l.t) })))); }
  console.log(errs.length ? 'ERRORS:\n' + errs.join('\n') : '');
  console.log(fail.length ? 'FAIL:\n' + fail.join('\n') : 'qboard OK');
  await b.close();
  process.exit(fail.length || errs.length ? 1 : 0);
})();
