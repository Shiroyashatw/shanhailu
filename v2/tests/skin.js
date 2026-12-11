// V2-QA 剝皮取肉：屍體留著、撞上去跑條、時間看體型熟練與刀、產物、鮮度、血腥味、放棄、天亮消失、存讀、說明頁、獵刀。用法：node v2/tests/skin.js
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; window.RND = null; const R0 = Math.random; Math.random = () => (window.RND === null ? R0() : window.RND); });   // 跑條立刻完成（act.js）；game.js 的 rnd 是載入時抓的 Math.random，擲骰要從這裡控
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  await p.waitForTimeout(500);
  const shots = process.argv.includes('--shots');
  const r = await p.evaluate(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); }, out = {};
    DYN_ON = false; newGame(); closePanel(); SHL_TIME._force({ wx: 'clear' });
    S.tide = { next: 1e9, start: 0, end: 0 };
    S.ents = S.ents.filter(e => e.k !== 'mon');
    S.t = 10 * 1440 + 600;   // 春天上午（季節 0）
    const keep = () => { P.sat = 100; P.fat = 0; P.hp = maxHp(); };
    // 找一塊離窩遠的空地
    let sx = 40, sy = 40; while (!(passable(sx, sy) && passable(sx + 1, sy) && !inTown(sx, sy) && LAIRS.every(l => mdist(l, { x: sx, y: sy }) > 20))) { sx++; if (sx > MW - 5) { sx = 5; sy++; } }
    const kill = (m, o) => { P.x = sx; P.y = sy; const e = spawnFoe(m, sx + 1, sy); Object.assign(e, o || {}); killEnt(e, P); return e; };
    const BS0 = bloodScent; bloodScent = () => {};   // 血腥味在第 8 段才驗，其餘不讓牠打斷
    const fixRnd = (v, f) => { window.RND = v; try { return f(); } finally { window.RND = null; } };

    // 1. 有皮肉的：不掉皮肉、屍體留著、第一次給提示；沒皮肉的毒蟲照舊一死就掉
    const g0 = S.gitems.length; const w = kill('wolf');
    ok(isCorpse(w) && corpseAt(w.x, w.y) === w && !S.gitems.slice(g0).some(g => ['hide', 'meat'].includes(g.id)), '狼死了沒留屍體或掉了皮肉');
    ok(S.log.some(l => /撞上屍體/.test(l.t)) && S.log.some(l => /灰髯狼倒下了/.test(l.t)), '沒有提示或沒寫倒下');
    const gb = S.gitems.length; const bug = kill('bug'); ok(!bug.cp && S.gitems.slice(gb).some(g => g.id === 'vine_du'), '毒蟲沒照舊掉毒藤');
    S.gitems = S.gitems.filter(g => g.id !== 'vine_du');

    // 2. 時間：狼 30、山豬 45、異獸 60、大的 +15；熟練 25 −15%、100 最低四成；刀劍 ×1.5、空手 ×2
    P.prof.bo.lv = 10; P.inv = P.inv.filter(i => i.id !== 'hunt_knife'); addItem('hunt_knife', 1);
    const boar = kill('boar'), rb = kill('redboar'), big = kill('wjbig_wolf', { wjBig: 1 });
    out.mins = [w, boar, rb, big].map(skinMins);
    ok(out.mins.join() === '30,46,60,46' || out.mins.join() === '30,44,60,44', '基本時間不對 ' + out.mins);
    P.prof.bo.lv = 25; ok(skinMins(w) === 26, '熟練 25 沒快 15% ' + skinMins(w)); P.prof.bo.lv = 100; ok(skinMins(w) === 12, '熟練 100 不是四成 ' + skinMins(w)); P.prof.bo.lv = 10;
    P.inv = P.inv.filter(i => i.id !== 'hunt_knife'); ok(bladeOf() === 1 && [44, 46].includes(skinMins(w)), '刀劍沒 ×1.5 ' + skinMins(w));
    const main = P.eq.main; P.eq.main = null; ok(bladeOf() === 2 && skinMins(w) === 60, '空手沒 ×2'); P.eq.main = main;
    addItem('hunt_knife', 1); ok(bladeOf() === 0, '獵刀不算');

    // 3. 撞屍體＝剝皮：花時間、拿皮肉、熟練漲、屍體沒了、日誌
    keep(); P.x = w.x - 1; P.y = w.y; const t0 = S.t, xp0 = P.prof.bo.xp, h0 = countItem('hide'), m0 = countItem('meat');
    tryMove(1, 0, false); ok(S.t === t0 && isCorpse(w) && SAYS.some(s => s.info && /再撞一下或按 F：剝皮・約 \d+ 分/.test(s.all)), '撞屍體第一下只冒說明（7Q）');
    fixRnd(0.5, () => tryMove(1, 0, false));
    out.wolf = [S.t - t0, countItem('hide') - h0, countItem('meat') - m0];
    ok(S.t - t0 === 30 && countItem('hide') > h0 && countItem('meat') > m0 && P.prof.bo.xp > xp0 && !isCorpse(w), '剝狼不對 ' + out.wolf);
    ok(/你從灰髯狼身上剝下了/.test(S.log[S.log.length - 1].t), '沒寫剝下：' + S.log[S.log.length - 1].t);
    ok(P.x === w.x - 1, '撞屍體時人走上去了');

    // 4. 異獸給異獸肉不給生肉、異獸皮；空手皮全毀只拿肉（異獸皮也割爛）
    keep(); P.x = rb.x - 1; P.y = rb.y; const bm = countItem('beast_meat'), mm = countItem('meat'), bh = countItem('beast_hide');
    skinAt(rb, 1); ok(countItem('beast_meat') > bm && countItem('meat') === mm && countItem('beast_hide') === bh + 1, '異獸產物不對');
    P.inv = P.inv.filter(i => i.id !== 'hunt_knife'); P.eq.main = null; keep(); const hb = countItem('hide') + countItem('hide_fine'), mb = countItem('meat');
    skinAt(boar, 1); ok(countItem('hide') + countItem('hide_fine') === hb && countItem('meat') > mb && /皮全割爛/.test(lastLog()), '空手剝山豬不對 ' + lastLog());
    P.eq.main = main; addItem('hunt_knife', 1);
    // 熟練不到 10：三成剝壞一張（擲骰 0 必壞）；大的升品級
    P.prof.bo.lv = 0; const w3 = kill('wolf'); P.x = w3.x - 1; keep(); fixRnd(0, () => skinAt(w3, 1)); ok(S.log.slice(-3).some(l => /手生/.test(l.t)), '熟練 0 沒剝壞：' + lastLog()); S.ents = S.ents.filter(e => !e.smell);   // 擲 0 也引來了血腥味的野獸，清掉
    P.prof.bo.lv = 10; keep(); P.x = big.x - 1; skinAt(big, 1); ok(P.inv.some(i => i.id === 'meat' && i.q === 'blue'), '大的肉沒升品級');

    // 5. 鮮度：2 小時內、6 小時內肉減半、之後肉臭皮少；夏天減半、冬天加倍；滑鼠說明寫出來
    const f = kill('boar'); f.deadT = S.t - 60; ok(rotStage(f) === 0, '一小時不新鮮'); f.deadT = S.t - 180; ok(rotStage(f) === 1, '三小時沒發味');
    ok(/開始發味/.test(tipText(f.x, f.y)) && /剝皮取肉/.test(tipText(f.x, f.y)), '說明框沒寫鮮度：' + tipText(f.x, f.y));
    const ts = S.t; S.t = 30 * 1440 + 600 + 400; f.deadT = S.t - 180; ok(rotStage(f) === 2, '夏天三小時沒臭'); S.t = 90 * 1440 + 600; f.deadT = S.t - 180; ok(rotStage(f) === 0, '冬天三小時就不新鮮'); S.t = ts;
    f.deadT = S.t - 400; keep(); P.x = f.x - 1; const mf = countItem('meat'); fixRnd(0.5, () => skinAt(f, 1)); ok(countItem('meat') === mf && /肉臭了/.test(lastLog()), '臭了還拿到肉：' + lastLog());

    // 6. 放棄：不拿東西、屍體不變；再撞就跨過去
    const c = kill('wolf'); P.x = c.x - 1; P.y = c.y; window.ACT_FAST = false; tryMove(1, 0, false); tryMove(1, 0, false); ok(ACT && ACT.corpse === c, '撞屍體（兩下）沒開跑條');
    actCancel(); window.ACT_FAST = true; ok(isCorpse(c) && c.pass, '放棄後屍體變了'); tryMove(1, 0, false); ok(P.x === c.x, '放棄過的屍體跨不過去');
    // F：站旁邊按 F 也剝
    P.x = c.x - 1; c.pass = 0; keep(); P.face = [1, 0]; interactKey(); ok(!isCorpse(c), 'F 沒剝皮');

    // 7. 敵人靠近打斷：不拿東西
    const d = kill('wolf'); P.x = d.x - 1; keep(); const foe = spawnFoe('wolf', P.x - 3, P.y); foe.aw = 1; const hd = countItem('hide');
    skinAt(d, 1); ok(isCorpse(d), '有敵人還剝得了'); S.ents = S.ents.filter(e => e !== foe);
    ok(/灰髯狼在.邊 3 格/.test(lastLog()), '有敵人沒說在哪 ' + lastLog());
    // 7H：剝到一半被打斷，進度留著；再剝只花剩下的
    const g = kill('wolf'); P.x = g.x - 1; keep(); const full = skinMins(g), PT1 = passTime; let pn = 0; passTime = function (m, o) { return ++pn === 2 ? false : PT1(m, o); };
    try { skinAt(g, 1); } finally { passTime = PT1; }
    ok(isCorpse(g) && g.skinT === 20 && skinLeft(g) === full - 20 && /進度留著/.test(lastLog()), '剝皮被打斷沒留進度 ' + g.skinT + ' ' + lastLog());
    S.ents = S.ents.filter(e => !e.smell); const t4 = S.t; skinAt(g, 1); ok(!isCorpse(g) && S.t - t4 === full - 20, '接著剝沒照剩下的算 ' + (S.t - t4));

    // 8. 血腥味：從最近的窩來一隻（窩旁、家設在屍體），雨雪減半；天亮沒在追的收掉
    bloodScent = BS0; const L = LAIRS.find(l => FOE[l.m].beast), n0 = S.ents.length;
    fixRnd(0, () => bloodScent({ x: L.x + 5, y: L.y }));
    const sm = S.ents.slice(n0).find(e => e.smell); ok(sm && mdist(sm, L) <= L.rad + 3 && sm.hx === L.x + 5, '血腥味沒從窩引來野獸');
    fixRnd(0.2, () => bloodScent({ x: L.x + 5, y: L.y })); ok(S.ents.filter(e => e.smell).length === 2, '窩邊 30% 沒擲中');
    fixRnd(0.2, () => bloodScent({ x: sx, y: sy })); ok(S.ents.filter(e => e.smell).length === 2, '遠處 15% 卻擲中');
    // 9. 天亮屍體消失（地城沒有 dawn 也照日子算）、沒在追的血腥味野獸收掉
    const e2 = kill('wolf'); S.t = (Math.floor(S.t / 1440) + 1) * 1440 + 360; dawn();
    ok(!isCorpse(e2) && !S.ents.some(e => e.smell && !e.aw), '天亮屍體或血腥味野獸還在');

    // 10. 存讀：屍體還在；舊存檔沒有 cp 不出事
    const e3 = kill('boar'); const sv = serialize(); ok(loadState(sv), '讀不回來'); const e3b = S.ents.find(e => e.id === e3.id); ok(e3b && isCorpse(e3b), '讀檔後屍體沒了');
    const old = JSON.parse(sv); for (const e of old.ents) delete e.cp; ok(loadState(old) && !S.ents.some(isCorpse), '舊存檔讀出屍體');

    // 11. 拿不動的留在地上
    const e4 = kill('boar'); P.x = e4.x - 1; keep(); addItem('ore_fe', 200); const gi = S.gitems.length; fixRnd(0.5, () => skinAt(e4, 1));
    ok(S.gitems.slice(gi).some(g => g.x === e4.x && g.y === e4.y && g.id === 'meat') && /拿不動/.test(lastLog()), '拿不動的沒留在地上');
    P.inv = P.inv.filter(i => i.id !== 'ore_fe');

    // 12. 獵刀：天星分號、獵棚 6 兩；鐵鋪圖樣粗鐵 1；說明頁
    ok(SHOPS.hy_market.stock.some(r => r[0] === 'hunt_knife') && SHOPS.liepeng_0.stock.some(r => r[0] === 'hunt_knife'), '獵刀沒上架');
    const R = CK.duan.recipes.find(x => x.id === 'p_hunt_knife'); ok(R && craftRecipes('duan').includes(R) && craftKnown('duan', R), '鐵鋪打不出獵刀');
    ok(helpPages().some(x => x[0] === '剝皮取肉') && helpCatOf('剝皮取肉') === 2 && HELP_LEAD['剝皮取肉'], '說明頁不對');
    return { fail, out };
  });
  // 13. 鐵鋪真的打得出一把（粗鐵 1）
  const r2 = await p.evaluate(() => { newGame(); closePanel(); P.gold = 100; addItem('ore_fe', 2); const c = craftNew('duan', 'hy_smith'); craftFill(c, 'p_hunt_knife'); const made = craftMake(c); return [made, countItem('hunt_knife'), lastLog()]; });
  if (!r2[0] || !r2[1]) r.fail.push('鐵鋪打獵刀失敗 ' + JSON.stringify(r2));
  if (shots) {
    const dir = path.resolve(__dirname, '../../shots'); require('fs').mkdirSync(dir, { recursive: true });
    await p.evaluate(() => { newGame(); closePanel(); S.ents = S.ents.filter(e => e.k !== 'mon'); S.t = 10 * 1440 + 600; const L = LAIRS[1], open = (x, y) => { for (let dy = -2; dy <= 3; dy++) for (let dx = -2; dx <= 4; dx++) if (!passable(x + dx, y + dy) || OB[K(x + dx, y + dy)]) return false; return true; }; P.x = L.x + 8; P.y = L.y - 6; for (let r = 0; r < 30 && !open(P.x, P.y); r++) { P.x = L.x + 8 + (r % 6) * 2; P.y = L.y - 12 + ((r / 6) | 0) * 3; } const e = spawnFoe('boar', P.x + 1, P.y); killEnt(e, P); const e2 = spawnFoe('wolf', P.x + 2, P.y + 2); killEnt(e2, P); userZoom = 3; resize(); });
    await p.waitForTimeout(400); await p.screenshot({ path: dir + '/skin_corpse.png' });
    await p.evaluate(() => { S.ents = S.ents.filter(e => !(e.k === 'mon' && !e.dead)); bloodScent = () => {}; addItem('hunt_knife', 1); P.prof.bo.lv = 30; window.ACT_FAST = false; tryMove(1, 0, false); tryMove(1, 0, false); });
    await p.waitForTimeout(500); await p.screenshot({ path: dir + '/skin_ring.png' });
    await p.waitForTimeout(1200); await p.evaluate(() => { $('log').classList.add('open'); UI.log(); }).catch(() => {});
    await p.waitForTimeout(300); await p.screenshot({ path: dir + '/skin_log.png' });
  }
  console.log(JSON.stringify(r.out));
  console.log('ERRS', JSON.stringify(errs.slice(0, 8)));
  console.log(r.fail.length ? 'FAIL\n' + r.fail.join('\n') : 'PASS');
  await b.close();
  process.exit(r.fail.length || errs.length ? 1 : 0);
})();
