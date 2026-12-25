// V2-TA 動作動畫：標籤自動推動作、有鎬沒鎬拿的工具不同、跑條期間 animNow() 回報、跑完與被打斷就收、ACT_FAST 下完全不演、
// 一段動作期間有碎屑與擊中音、遊戲內經過的分鐘數跟沒有動畫時一樣、路人 e.anim 與鐵匠。
// V2-UA：舉過頭的一格與進度圈讓位、採的籃子與攪煮的鐵勺、製作面板按「做」先在爐前演再開回來。截圖存到 /tmp/v2ta/
const { chromium } = require('playwright');
const fs = require('fs');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
const SHOT = '/tmp/v2ta'; fs.mkdirSync(SHOT, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.NO_TUT = 1; });   // 要看動畫：不設 ACT_FAST，只跳過新手村
  const errs = [], fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && P);
  const ev = (f, a) => p.evaluate(f, a);
  await ev(() => {
    closePanel(); S.ents = S.ents.filter(e => e.k !== 'mon'); S.t = 10 * 1440 + 10 * 60;
    P.inv = P.inv.filter(it => !['pickaxe', 'axe2h', 'hammer'].includes(it.id));
    // 站到一棵樹的左邊、臉朝樹
    let tk = -1; for (let k = 0; k < MW * MH && tk < 0; k++) { const x = k % MW, y = (k / MW) | 0; if (OB[k] === O.TREE && !inTown(x, y) && passable(x - 1, y) && !entAt(x - 1, y)) tk = k; }
    window.T = { tree: [tk % MW, (tk / MW) | 0], at() { P.x = T.tree[0] - 1; P.y = T.tree[1]; P.face = [1, 0]; P.fx = 1; S.ents = S.ents.filter(e => e.k !== 'mon'); } };
  });

  // 1. 自動推的表
  out.guess = await ev(() => {
    const want = { 砍樹: 'chop', 清路: 'chop', 挖礦: 'mine', 鑿冰洞: 'mine', 挖神骨: 'mine', 查私礦: null, 採集: 'pick', 撿柴: 'pick', 抓螢火蟲: 'pick', 撿: 'pick',
      翻土: 'dig', 鏟雪: 'dig', 挖井: 'dig', 挖路: 'dig', 清淤: 'dig', 挖墳: 'dig', 收屍掩埋: 'dig', 割稻: 'reap', 收成: 'reap', 剝皮取肉: 'skin', 硝皮: 'skin',
      搭曬架: 'forge', 釘木板: 'forge', 烤番薯: 'cook', 熬鹽: 'cook', 打水: 'water', 運水: 'water', 潑水: 'water', 扛沙包: 'carry', 扛糧: 'carry', 挑擔: 'carry', 搬煤添柴: 'carry',
      扒竊: 'sneak', 撬鎖: 'sneak', 翻找遺骸: 'sneak', 搜身: 'sneak', 偷糧: 'sneak', 包紮: 'sneak', 聽書: 'sit', 圍爐夜話: 'sit', 上香: 'sit', 守夜: 'sit',
      釣魚: null, 冰釣: null, 打聽: null, 埋伏: null, 翻帳: null, 跳過斷橋: null, 搭騾車進關: null };
    return Object.entries(want).filter(([l, a]) => taGuess(l) !== a).map(([l, a]) => `${l}→${taGuess(l)}（應為 ${a}）`);
  });
  ok(!out.guess.length, '自動推錯了 ' + out.guess.join('、'));

  // 2. 砍樹：跑條期間在演、拿斧頭；有碎屑、有擊中音；跑完收掉；時間照舊
  const c0 = await ev(() => { T.at(); addItem('axe2h', 1); window.TT0 = S.t; window.DONE = 0; const c = (SND.state().cnt || {}).chop || 0;
    actRing(60, '砍樹', () => { DONE = 1; passTime(60, {}); }); return { c, now: animNow() }; });
  ok(c0.now && c0.now.anim === 'chop' && c0.now.tool === 'axe', '砍樹時沒有拿斧頭 ' + JSON.stringify(c0.now));
  // 等到的那一刻就把狀態帶回來：跑條只有一秒，機器忙時再問一次它已經跑完了
  out.mid = await p.waitForFunction(() => { const now = animNow(); return now && now.hits >= 1 && TA_PT.length > 0 && { now, pt: TA_PT.length }; }, null, { timeout: 10000 }).then(h => h.jsonValue(), () => ({ now: null, pt: 0 }));
  await p.screenshot({ path: SHOT + '/chop.png' });
  ok(out.mid.now && out.mid.now.hits >= 1, '跑條期間沒有擊中 ' + JSON.stringify(out.mid.now));
  ok(out.mid.pt > 0, '擊中後沒有碎屑');
  await p.waitForFunction(() => !ACT, null, { timeout: 10000 }).catch(() => {});
  out.chopEnd = await ev((c) => ({ now: animNow(), act: !!ACT, done: DONE, dt: S.t - TT0, snd: ((SND.state().cnt || {}).chop || 0) - c }), c0.c);
  ok(!out.chopEnd.act && out.chopEnd.now === null && out.chopEnd.done, '跑完沒收 ' + JSON.stringify(out.chopEnd));
  ok(out.chopEnd.snd >= 1, '砍樹沒有擊中音');
  ok(out.chopEnd.dt === 60, '砍樹經過的時間不是 60 分 ' + out.chopEnd.dt);
  // 同樣 60 分、推不出動作的標籤：經過的時間一樣
  await ev(() => { T.at(); window.TT0 = S.t; actRing(60, '發呆', () => passTime(60, {})); window.NOANIM = animNow(); });
  await p.waitForFunction(() => !ACT, null, { timeout: 10000 }).catch(() => {});
  out.plain = await ev(() => ({ now: NOANIM, dt: S.t - TT0, act: !!ACT }));
  ok(out.plain.now === null && !out.plain.act && out.plain.dt === 60, '沒有動畫的跑條不一樣 ' + JSON.stringify(out.plain));
  await ev(() => takeItems('axe2h', 1));

  // 3. 有礦鎬拿鎬、沒有就空手；明確的 anim 蓋過標籤
  out.tools = await ev(() => {
    T.at(); const r = {};
    actRing(60, '挖礦', () => {}); r.bare = animNow(); ACT = null;
    addItem('pickaxe', 1); actRing(60, '挖礦', () => {}); r.pick = animNow(); ACT = null; takeItems('pickaxe', 1);
    actRing(60, '發呆', () => {}, { anim: 'carry' }); r.carry = animNow(); ACT = null;
    return r;
  });
  ok(out.tools.bare && out.tools.bare.anim === 'mine' && out.tools.bare.tool === null, '沒鎬時不是空手 ' + JSON.stringify(out.tools.bare));
  ok(out.tools.pick && out.tools.pick.tool === 'pick', '有鎬時沒拿鎬 ' + JSON.stringify(out.tools.pick));
  ok(out.tools.carry && out.tools.carry.anim === 'carry', '明確的 anim 沒有用 ' + JSON.stringify(out.tools.carry));

  // 4. 被打斷（按方向鍵放棄）立刻收
  await ev(() => { T.at(); actRing(60, '砍樹', () => {}); });
  await p.waitForTimeout(200);
  await p.keyboard.press('ArrowDown'); await p.waitForTimeout(80);
  out.cancel = await ev(() => ({ act: !!ACT, now: animNow() }));
  ok(!out.cancel.act && out.cancel.now === null, '放棄後沒收 ' + JSON.stringify(out.cancel));

  // 5. ACT_FAST：立刻跑完、完全不演、不留碎屑與計時器
  await p.waitForTimeout(900);
  out.fast = await ev(async () => {
    window.ACT_FAST = true; T.at(); addItem('axe2h', 1); const pt0 = TA_PT.length; let ran = 0;
    actRing(60, '砍樹', () => { ran = 1; passTime(60, {}); });
    const r = { ran, act: !!ACT, now: animNow(), pt0 };
    await new Promise(res => setTimeout(res, 300)); r.pt = TA_PT.length;
    takeItems('axe2h', 1); window.ACT_FAST = false; return r;
  });
  ok(out.fast.ran && !out.fast.act && out.fast.now === null && out.fast.pt0 === 0 && out.fast.pt === 0, 'ACT_FAST 下還在演 ' + JSON.stringify(out.fast));

  // 6. 路人：e.anim 就演；鐵匠白天在鐵砧邊敲、晚上不敲
  out.npc = await ev(() => {
    const e = S.ents.find(x => x.k === 'npc' && !x.dead); const a0 = e.anim; e.st = 'n'; e.anim = 'dig'; const r = { dig: taNpc(e) && taNpc(e).a }; e.anim = a0;
    const sm = S.ents.find(x => x.def === 'np_shigan'); let an = null;
    for (let k = 0; k < MW * MH && !an; k++) if (OB[k] === O.ANVIL) { const x = k % MW, y = (k / MW) | 0; for (const [dx, dy] of DIRS) if (passable(x + dx, y + dy)) { an = [x + dx, y + dy]; break; } }
    sm.x = an[0]; sm.y = an[1]; sm.st = 'n'; ANIM.delete(sm.id); r.day = taNpc(sm) && taNpc(sm).a;
    const t0 = S.t; S.t = 10 * 1440 + 22 * 60; r.night = taNpc(sm) && taNpc(sm).a; S.t = t0;
    r.reap = DEF.se_reap && DEF.se_reap.anim; r.snow = DEF.sn_d0 && DEF.sn_d0.anim;
    return r;
  });
  ok(out.npc.dig === 'dig' && out.npc.day === 'forge' && !out.npc.night && out.npc.reap === 'reap' && out.npc.snow === 'dig', '路人動作不對 ' + JSON.stringify(out.npc));

  // 7. V2-UA 砍、挖礦有舉過頭的一格；演動作時進度圈在腳下（不在頭頂），沒演時照舊在頭頂
  out.up = await ev(() => ['chop', 'mine', 'forge'].filter(a => !TA_ANIM[a].f.some(f => (f[0] === 0 || f[0] === 7) && f[2] <= 5)));
  ok(!out.up.length, '這幾種沒有舉過頭的一格 ' + out.up.join('、'));
  out.ring = await ev(async () => {
    const r0 = ringDraw, seen = []; ringDraw = function (cx, cy, r) { seen.push(cy); return r0.apply(this, arguments); };
    const head = () => (rpos(P, performance.now())[1] * 16 - camy) * zoom;
    for (let k = 0; k < MW * MH; k++) { const x = k % MW, y = (k / MW) | 0; if (y > 15 && y < MH - 15 && x > 15 && x < MW - 15 && passable(x, y) && !entAt(x, y)) { P.x = x; P.y = y; break; } }   // 地圖中間：鏡頭置中，頭頂放得下
    addItem('axe2h', 1); actRing(60, '砍樹', () => {}); await new Promise(res => setTimeout(res, 120)); const a = { cy: seen.pop(), head: head() }; ACT = null;
    actRing(60, '發呆', () => {}); await new Promise(res => setTimeout(res, 120)); const b = { cy: seen.pop(), head: head() }; ACT = null;
    ringDraw = r0; takeItems('axe2h', 1); return { anim: a.cy > a.head + 16 * zoom, plain: b.cy < b.head };
  });
  ok(out.ring.anim && out.ring.plain, '進度圈位置不對（演動作要在腳下、沒演在頭上）' + JSON.stringify(out.ring));
  // 8. 採：手上提著籃子、擊中那格捏著一株；攪煮：鐵勺（亮色）
  out.pickcook = await ev(() => ({ held: TA_ANIM.pick.held && TA_ANIM.pick.held[0], sprig: TA_ANIM.pick.f.filter(f => f[6]).every(f => f[7] === 'sprig'), ladle: TA_ANIM.cook.tool().tint }));
  ok(out.pickcook.held === 'basket' && out.pickcook.sprig && out.pickcook.ladle === 'fe', '採或攪煮的道具不對 ' + JSON.stringify(out.pickcook));
  // 9. 製作面板：按「做」→ 面板收起、在灶前演攪煮、跑條不超過一秒、時間不先動；跑完開回同一個面板、留在同一張方子上、經過的時間跟 ACT_FAST 一樣
  const setup = () => ev(() => {
    closePanel(); ACT = null; S.ents = S.ents.filter(e => e.k !== 'mon'); P.gold = 500; addItem('meat', 2);
    let at = null; for (let k = 0; k < MW * MH && !at; k++) if (OB[k] === O.FURNACE && ZN[k] === BIDX.hy_inn) { const x = k % MW, y = (k / MW) | 0; for (const [dx, dy] of DIRS) if (passable(x + dx, y + dy)) { at = [x, y, x + dx, y + dy]; break; } }
    P.x = at[2]; P.y = at[3]; const blk = entAt(P.x, P.y); if (blk) placeNear(blk, P.x, P.y);   // 灶前只有一格能站：站著的人請到旁邊
    objBump(at[0], at[1]); PANEL.on.rec.call(PANEL, 'r_ra'); renderPanel();
    window.TT0 = S.t; window.PN0 = PANEL; window.MG_TEST = '普'; return { pl: craftPlan(PANEL.c).hours * 60, at };
  });
  const cs = await setup();
  await p.click('#panel [data-act="make"]'); await p.waitForTimeout(150);
  out.craftMid = await ev(() => ({ panel: !!PANEL, now: animNow(), dur: ACT && ACT.dur, dt: S.t - TT0, tx: ACT && ACT.ta && [ACT.ta.tx, ACT.ta.ty] }));
  ok(!out.craftMid.panel && out.craftMid.now && out.craftMid.now.anim === 'cook' && out.craftMid.dur <= 1000 && out.craftMid.dt === 0 && String(out.craftMid.tx) === String(cs.at.slice(0, 2)), '製作時沒有收起面板在灶前演 ' + JSON.stringify(out.craftMid));
  await p.waitForFunction(() => !ACT && PANEL, null, { timeout: 10000 }).catch(() => {});
  out.craftEnd = await ev(() => ({ same: PANEL === PN0, act: !!ACT, dt: S.t - TT0, n: countItem('ration'), rec: !!document.querySelector('#panel .gc.sel[data-act="rec"][data-arg="r_ra"]'), msg: PANEL && PANEL.msg }));
  ok(out.craftEnd.same && !out.craftEnd.act && out.craftEnd.dt === cs.pl && out.craftEnd.n >= 1 && out.craftEnd.rec && /做成/.test(out.craftEnd.msg), '做完沒開回原面板或時間不對 ' + JSON.stringify(out.craftEnd));
  await setup(); await ev(() => { window.ACT_FAST = true; });
  await p.click('#panel [data-act="make"]');
  out.craftFast = await ev(() => { const r = { same: PANEL === PN0, act: !!ACT, dt: S.t - TT0 }; window.ACT_FAST = false; return r; });
  ok(out.craftFast.same && !out.craftFast.act && out.craftFast.dt === cs.pl, 'ACT_FAST 下製作不是立刻完成 ' + JSON.stringify(out.craftFast));
  await ev(() => { closePanel(); delete window.MG_TEST; });

  ok(!errs.length, 'console 有錯 ' + errs.slice(0, 3).join(' | '));
  console.log(JSON.stringify(out));
  console.log(fail.length ? 'FAIL\n' + fail.join('\n') : 'PASS');
  await b.close(); process.exit(fail.length ? 1 : 0);
})();
