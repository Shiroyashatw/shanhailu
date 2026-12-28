// V2-RD 互動手感：跑條期間世界一步步走（別人連續移動、時鐘跟著跳、結束沒有跳）、總時間與消耗跟一次算完一樣、放棄與被打斷；
// 做不了的互動說缺什麼（提示列醒目、撞上去同一句）；F 撿東西與優先順序；技能列開局是空的、學會招式自己上列。
// 截圖存到 shots/（不進版本）
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const url = 'file://' + path.resolve(__dirname, '../index.html');
const SHOT = path.resolve(__dirname, '../../shots'); fs.mkdirSync(SHOT, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  const errs = [], fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.addInitScript(() => { window.NO_TUT = 1; });   // 不開 ACT_FAST 的新局會先進溪口村教學（tut.js）
  await p.goto(url); await p.waitForTimeout(500);
  const ev = (f, a) => p.evaluate(f, a);
  const key = async (k) => { await p.keyboard.press(k); await p.waitForTimeout(60); };
  const shot = (n) => p.screenshot({ path: `${SHOT}/${n}.png` });

  // 0. 技能列：開局空的（還不會的招式不放上去）
  out.bar0 = await ev(() => ({ techs: barSlots().filter(s => s.k === 'tech').length, empty: document.querySelectorAll('#skills .sk.empty').length, need: /需\d/.test($('skills').textContent) }));
  await ev(() => closePanel()); await p.waitForTimeout(100); await shot('rd_4_bar_empty');
  ok(out.bar0.techs === 0 && out.bar0.empty === 8 && !out.bar0.need, '開局技能列不是空的 ' + JSON.stringify(out.bar0));

  // 頁面裡的小工具：計數器（每步玩家結算、世界一步、整點、換日）
  await ev(() => {
    S.ents = S.ents.filter(e => e.k !== 'mon'); S.t = 10 * 1440 + 10 * 60 + 30;
    const C = window.CNT = { tp: 0, ws: 0, hr: 0, dawn: 0 };
    const w = (n, k) => { const f0 = window[n]; window[n] = function () { C[k]++; return f0.apply(this, arguments); }; };
    w('tickPlayer', 'tp'); w('worldStep', 'ws'); w('beastHour', 'hr'); w('dawn', 'dawn');
    // 鎮外離鎮民最近的一棵樹：站在樹下面
    let best = null;
    for (let k = 0; k < MW * MH; k++) {
      const x = k % MW, y = (k / MW) | 0; if (OB[k] !== O.TREE || inTown(x, y) || !passable(x, y + 1) || entAt(x, y + 1)) continue;
      const n = S.ents.filter(e => !e.dead && e.k === 'npc' && Math.abs(e.x - x) <= 9 && Math.abs(e.y - y) <= 6).length;
      if (!best || n > best.n) best = { x, y, n };
    }
    window.TREE = best;
    window.T = {
      put() { P.x = TREE.x; P.y = TREE.y + 1; P.face = [0, -1]; P.hp = maxHp(); P.sat = 80; P.fat = 10; P.cold = 0; unstick(); },
      st: () => ({ t: S.t, sat: P.sat, fat: P.fat, hp: P.hp, wood: countItem('wood') + countItem('wood_wet'), C: Object.assign({}, CNT) })
    };
  });
  out.tree = await ev(() => TREE);
  ok(out.tree && out.tree.n >= 1, '找不到附近有人的樹 ' + JSON.stringify(out.tree));

  // 1. 一次算完（ACT_FAST）與一步步演，總時間、飽食、疲累、每步結算、世界步數、整點次數一樣
  const snap = await ev(() => { T.put(); return serialize(); });
  const runOnce = async (fast) => {
    await ev(([s, f]) => { loadState(s); mapRedraw(); T.put(); window.ACT_FAST = f; for (const k in CNT) CNT[k] = 0; window.R0 = T.st(); }, [snap, fast]);
    await key('KeyF');
    if (!fast) await p.waitForFunction(() => !ACT, null, { timeout: 5000 });
    return ev(() => { const a = T.st(); return { dt: a.t - R0.t, sat: +(R0.sat - a.sat).toFixed(6), fat: +(a.fat - R0.fat).toFixed(6), C: a.C, wood: a.wood - R0.wood }; });
  };
  out.fast = await runOnce(true);
  out.slow = await runOnce(false);
  ok(out.fast.dt === 60 && out.slow.dt === 60, '撿柴不是一小時 ' + JSON.stringify([out.fast, out.slow]));
  ok(out.fast.sat === out.slow.sat && out.fast.fat === out.slow.fat, '一步步演的消耗跟一次算完不一樣 ' + JSON.stringify([out.fast, out.slow]));
  ok(JSON.stringify(out.fast.C) === JSON.stringify(out.slow.C) && out.slow.C.tp === 30 && out.slow.C.ws === 30 && out.slow.C.hr === 1, '結算次數不一樣 ' + JSON.stringify([out.fast.C, out.slow.C]));

  // 2. 跑條期間：時鐘一段段往前，別人一步步走（畫的位置連續，沒有一次跳兩格以上），結束時人都在格子上
  await ev((s) => { loadState(s); mapRedraw(); T.put(); window.ACT_FAST = false; window.R0 = T.st(); }, snap);
  await p.waitForTimeout(200);
  await key('KeyF');
  const samples = [];
  for (let i = 0; i < 40; i++) {
    const r = await ev(() => ({ act: !!ACT, t: S.t, clock: $('c-time').textContent, ps: S.ents.filter(e => !e.dead && e.k === 'npc' && Math.abs(e.x - P.x) <= 10 && Math.abs(e.y - P.y) <= 7).map(e => { const q = rpos(e, performance.now()); return [e.id, q[0], q[1], e.x, e.y]; }) }));
    samples.push(r);
    if (!r.act) break; await p.waitForTimeout(25);
  }
  const during = samples.filter(s => s.act), ts = new Set(during.map(s => s.t)), clocks = new Set(during.map(s => s.clock));
  // 兩次取樣中間遊戲走了幾步（一步 2 分鐘）就准走幾格：機器忙的時候取樣隔得久，不能算成「跳」
  let jump = 0, moved = new Set();
  for (let i = 1; i < samples.length; i++) for (const [id, x, y] of samples[i].ps) { const q = samples[i - 1].ps.find(a => a[0] === id); if (!q) continue; const d = Math.abs(x - q[1]) + Math.abs(y - q[2]); if (d > 0.01 && samples[i - 1].act) moved.add(id); jump = Math.max(jump, d / Math.max(1, (samples[i].t - samples[i - 1].t) / 2)); }
  const last = samples[samples.length - 1];
  out.ring = { n: during.length, times: ts.size, clocks: clocks.size, moved: moved.size, jump: +jump.toFixed(2), end: last.act, endDt: last.t - (await ev(() => R0.t)) };
  ok(ts.size >= 5 && clocks.size >= 5, '跑條期間時間沒有一段段往前 ' + JSON.stringify(out.ring));
  ok(moved.size >= 1, '跑條期間別人沒在走 ' + JSON.stringify(out.ring));
  ok(jump <= 2.2, '別人的位置有跳 ' + JSON.stringify(out.ring));
  await p.waitForTimeout(400);
  out.settle = await ev(() => ({ dt: S.t - R0.t, off: S.ents.filter(e => !e.dead && Math.abs(e.x - P.x) <= 10 && Math.abs(e.y - P.y) <= 7).map(e => { const q = rpos(e, performance.now()); return Math.abs(q[0] - e.x) + Math.abs(q[1] - e.y); }).reduce((a, b) => Math.max(a, b), 0) }));
  ok(out.settle.dt === 60 && out.settle.off < 0.01, '跑完時間不對或還有人沒到位 ' + JSON.stringify(out.settle));

  // 截圖：跑條放慢到四秒（只為了截得到），連拍四張看別人在走、時鐘在跳
  await ev((s) => { loadState(s); mapRedraw(); T.put(); window.ACT_FAST = false; }, snap); await p.waitForTimeout(200);
  await key('KeyF'); await ev(() => { ACT.dur = 4000; });
  for (let i = 0; i < 4; i++) { await p.waitForTimeout(i ? 850 : 300); await shot('rd_1_ring_' + i); }
  await p.waitForFunction(() => !ACT, null, { timeout: 8000 });

  // 3. 放棄：時間只過到放棄那一刻（兩分鐘一步）、玩家的消耗照過去的步數算、沒拿到柴
  await ev((s) => { loadState(s); mapRedraw(); T.put(); for (const k in CNT) CNT[k] = 0; window.R0 = T.st(); }, snap);
  await key('KeyF'); await p.waitForTimeout(450); await key('ArrowDown');
  out.cancel = await ev(() => { const a = T.st(); return { act: !!ACT, dt: a.t - R0.t, tp: a.C.tp, ws: a.C.ws, wood: a.wood - R0.wood, moved: P.x !== TREE.x || P.y !== TREE.y + 1, log: S.log.slice(-6).map(l => l.t).join('｜') }; });
  ok(!out.cancel.act && out.cancel.dt > 0 && out.cancel.dt < 60 && out.cancel.dt % 2 === 0 && out.cancel.tp === out.cancel.dt / 2 && out.cancel.ws === out.cancel.dt / 2 && !out.cancel.wood && !out.cancel.moved && /停了手/.test(out.cancel.log), '放棄不對 ' + JSON.stringify(out.cancel));

  // 4. 被打斷：跑到一半旁邊冒出敵人，停在那一步、沒拿到柴
  await ev((s) => { loadState(s); mapRedraw(); T.put(); window.R0 = T.st(); }, snap);
  await key('KeyF'); await p.waitForTimeout(350);
  await ev(() => { const sp = [[2, 1], [-2, 1], [1, 3], [-1, 3], [3, 0], [-3, 0]].map(([dx, dy]) => [P.x + dx, P.y + dy]).find(([x, y]) => passable(x, y) && !entAt(x, y)); const e = spawnFoe('wolf', sp[0], sp[1]); e.bar = -1e9; });
  await p.waitForTimeout(200);
  out.hit = await ev(() => { const a = T.st(); return { act: !!ACT, dt: a.t - R0.t, wood: a.wood - R0.wood, log: S.log.slice(-8).map(l => l.t).join('｜') }; });
  ok(!out.hit.act && out.hit.dt > 0 && out.hit.dt < 60 && !out.hit.wood && /有危險靠近/.test(out.hit.log), '敵人靠近沒打斷 ' + JSON.stringify(out.hit));
  await ev(() => { S.ents = S.ents.filter(e => e.k !== 'mon'); window.ACT_FAST = true; });

  // 5. 缺什麼：提示列醒目、撞上去說同一句
  out.need = await ev(() => {
    const r = {}, find = (o, f) => { for (let k = 0; k < MW * MH; k++) if (OB[k] === o && (!f || f(k))) return k; return -1; };
    const stand = (k) => { const x = k % MW, y = (k / MW) | 0; for (const [dx, dy] of DIRS) if (passable(x + dx, y + dy) && !entAt(x + dx, y + dy)) { P.x = x + dx; P.y = y + dy; P.face = [-dx, -dy]; return true; } return false; };
    const bar = () => { HINT_LAST = null; hintBar(); return { text: $('hintbar').textContent, need: [...$('hintbar').querySelectorAll('.need')].map(n => n.textContent) }; };
    // 床：沒付房錢
    P.room = 0; const bk = K(innOf().bed[0], innOf().bed[1]); stand(bk); r.bed = { hint: objHint(bk).need, bar: bar() };
    const l0 = S.log.length; tryMove(P.face[0], P.face[1]); r.bed.log = lastLog();
    // 上鎖的箱子、門：沒有開鎖針
    P.inv = P.inv.filter(i => i.id !== 'pick');
    const ck = +Object.keys(S.cont).find(k => S.cont[k].lock > 0); r.chest = objHint(ck).need;
    const dk = find(O.DOOR, (k) => !doorOpenFor(k)); r.door = dk >= 0 ? objHint(dk).need : 'none';
    // 樹：附近有敵人
    const tk = find(O.TREE, (k) => !inTown(k % MW, (k / MW) | 0) && passable(k % MW, ((k / MW) | 0) + 1) && !entAt(k % MW, ((k / MW) | 0) + 1)); P.x = tk % MW; P.y = ((tk / MW) | 0) + 1; P.face = [0, -1];
    const sp = DIRS.map(([dx, dy]) => [P.x + dx * 2, P.y + dy * 2]).find(([x, y]) => passable(x, y) && !entAt(x, y)); const w = spawnFoe('wolf', sp[0], sp[1]); w.bar = -1e9;
    r.tree = { hint: objHint(tk).need, bar: bar() }; tryMove(P.face[0], P.face[1]); r.tree.log = lastLog();
    S.ents = S.ents.filter(e => e !== w);
    // 魚影：沒有釣竿
    P.inv = P.inv.filter(i => !/^rod_/.test(i.id));
    const sp2 = fishSpotsLive()[0];
    if (sp2) { for (const [dx, dy] of DIRS) { const x = sp2.x - dx, y = sp2.y - dy; if (passable(x, y) && !entAt(x, y) && fishSpotAt(sp2.x, sp2.y, dx, dy)) { P.x = x; P.y = y; P.face = [dx, dy]; break; } } r.fish = bar(); }
    // 田：還沒租
    const fk = find(O.FARM, (k) => !fmAt(mapId(), k % MW, (k / MW) | 0)); if (fk >= 0) { stand(fk); r.farm = { hint: objHint(fk).need }; tryMove(P.face[0], P.face[1]); r.farm.log = lastLog(); }
    return r;
  });
  const N = out.need, NEED_FOE_T = '灰髯狼在';   // 7H：說是誰、在哪個方向幾格（gather.js needFoe）
  ok(/^缺房錢・先找/.test(N.bed.hint) && N.bed.bar.need.includes(N.bed.hint) && N.bed.log.includes(N.bed.hint), '床沒說缺房錢 ' + JSON.stringify(N.bed));
  ok(/^缺開鎖針/.test(N.chest) && (N.door === 'none' || /^缺開鎖針/.test(N.door)), '箱子、門沒說缺開鎖針 ' + JSON.stringify([N.chest, N.door]));
  ok(N.tree.hint.startsWith(NEED_FOE_T) && /先打退或走遠$/.test(N.tree.hint) && N.tree.bar.need.includes(N.tree.hint) && N.tree.log.includes(NEED_FOE_T), '樹旁有敵人沒說 ' + JSON.stringify(N.tree));
  ok(!N.fish || N.fish.need.some(t => /^缺釣竿・.*天星分號/.test(t)), '魚影沒說缺釣竿 ' + JSON.stringify(N.fish));
  ok(!N.farm || (/租/.test(N.farm.hint) && N.farm.log.includes(N.farm.hint)), '田沒說要先租 ' + JSON.stringify(N.farm));
  // 截一張提示列缺東西的樣子：站在床邊
  await ev(() => { P.room = 0; const bk = K(innOf().bed[0], innOf().bed[1]), x = bk % MW, y = (bk / MW) | 0; for (const [dx, dy] of DIRS) if (passable(x + dx, y + dy) && !entAt(x + dx, y + dy)) { P.x = x + dx; P.y = y + dy; P.face = [-dx, -dy]; break; } HINT_LAST = null; });
  await p.waitForTimeout(250); await shot('rd_2_need_bed');

  // 6. F 撿東西：腳下有東西、面前沒事 → 撿；面前有能做的 → 做面前的、提示列寫 G；面前地上有東西 → 走過去撿；G 照舊
  out.pick = await ev(() => {
    const r = {}; P.x = 30; P.y = 60; while (!passable(P.x, P.y) || DIRS.some(([dx, dy]) => OB[K(P.x + dx, P.y + dy)] || entAt(P.x + dx, P.y + dy) || fishWaterAt(P.x + dx, P.y + dy) || !passable(P.x + dx, P.y + dy))) P.x++;
    P.face = [1, 0]; S.gitems.push({ id: 'bread', n: 1, x: P.x, y: P.y, z: -1 }); HINT_LAST = null; hintBar(); r.bar1 = $('hintbar').textContent;
    let n0 = countItem('bread'); interactKey(); r.under = countItem('bread') - n0;
    S.gitems.push({ id: 'bread', n: 1, x: P.x + 1, y: P.y, z: -1 }); const x0 = P.x; n0 = countItem('bread'); interactKey(); r.front = { got: countItem('bread') - n0, moved: P.x - x0 };
    S.gitems.push({ id: 'bread', n: 1, x: P.x, y: P.y, z: -1 }); n0 = countItem('bread'); action('pick'); r.g = countItem('bread') - n0;
    // 面前是委託榜、腳下有東西：F 看榜，提示列寫「G 撿起」
    const bk = (() => { for (let k = 0; k < MW * MH; k++) if (OB[k] === O.BOARD) return k; })(), x = bk % MW, y = (bk / MW) | 0;
    for (const [dx, dy] of DIRS) if (passable(x + dx, y + dy) && !entAt(x + dx, y + dy)) { P.x = x + dx; P.y = y + dy; P.face = [-dx, -dy]; break; }
    S.gitems.push({ id: 'bread', n: 1, x: P.x, y: P.y, z: -1 }); HINT_LAST = null; hintBar(); r.bar2 = $('hintbar').textContent;
    n0 = countItem('bread'); interactKey(); r.board = { panel: !!PANEL, got: countItem('bread') - n0 }; closePanel();
    S.gitems = S.gitems.filter(g => !(g.x === P.x && g.y === P.y));
    return r;
  });
  const K2 = out.pick;
  ok(/^F 撿起：乾餅/.test(K2.bar1) && K2.under === 1, 'F 沒撿腳下的 ' + JSON.stringify(K2));
  ok(K2.front.got === 1 && K2.front.moved === 1, 'F 沒走過去撿面前地上的 ' + JSON.stringify(K2));
  ok(K2.g === 1, 'G 不能撿了 ' + JSON.stringify(K2));
  ok(/G 撿起：乾餅/.test(K2.bar2) && /F 面前：.*委託榜/.test(K2.bar2) && K2.board.panel && K2.board.got === 0, '面前有東西時 F 的優先順序不對 ' + JSON.stringify(K2));

  // 7. 學會招式：自己上技能列第一個空格、有一句明顯的提示
  out.learn = await ev(() => { let n = 0; while (profLv('dao') < 10 && n++ < 400) gainProf('dao', 30); const s = barSlots(); return { lv: profLv('dao'), first: s[0] && s[0].id, log: S.log.slice(-6).map(l => l.t).join('｜'), ban: (document.querySelector('#facban') || { textContent: '' }).textContent }; });
  await p.waitForTimeout(150); await shot('rd_3_learn');
  ok(out.learn.first === 't_slash' && /學會了〈橫斬〉，在技能列第 1 格，按 1 使用/.test(out.learn.log) && /橫斬/.test(out.learn.ban), '學會橫斬沒上列或沒提示 ' + JSON.stringify(out.learn));
  // 角色面板的熟練頁看得到之後會學什麼
  out.charp = await ev(() => { charPanel(); const t = panelEl.textContent; closePanel(); return /\d+ 級學〈[^〉]+〉/.test(t); });   // 熟練總覽小卡：下一門的門檻與名字（例「45 級學〈拖刀〉」）
  ok(out.charp, '角色面板看不到招式的門檻');

  console.log(JSON.stringify(out));
  console.log('ERRS', errs); if (fail.length || errs.length) { console.log('FAIL', JSON.stringify(fail, null, 1)); process.exitCode = 1; } else console.log('feel2 ok');
  await b.close();
})();
