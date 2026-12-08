// V2-I：下手（扒竊、威嚇、動手、下藥、打倒之後、開鎖機率）。用法：node v2/tests/hand.js
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; });   // 跑條立刻完成（act.js）
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  await p.waitForTimeout(500);
  const r = await p.evaluate(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); }, out = {};
    newGame(); closePanel(); S.t = 1440 + 10 * 60; folkTick();
    const npcs = S.ents.filter(e => e.k === 'npc' && !DEF[e.def].guard && DEF[e.def].job !== 'kid');
    // 野外一角，四下無人：把玩家和對象搬過去
    const lone = (e) => { P.x = 20; P.y = 58; e.x = 21; e.y = 58; e.st = 'n'; e._path = null; S.ents = S.ents.filter(x => !x.road && !/^ped_/.test(x.def || '')); };   // 場地在行商的路線上：路過的行商、貨郎先請走
    const keep = () => { P.sat = 100; P.fat = 0; P.hp = maxHp(); };

    // 1. 同一人一天扒第二次會被擋
    const v = npcs.find(e => e.gold > 0); lone(v);
    const r1 = stealAttempt(v, -1); lone(v); const r2 = stealAttempt(v, -1);
    ok(r1 !== 'done' && r2 === 'done', '同一天扒了第二次 ' + r1 + '/' + r2);
    v.stoleDay = null;

    // 2. 警覺的人比糊塗的人難扒（性情係數 p）
    const d0 = DEF[v.def].temper; DEF[v.def].temper = 'alert'; const ca = stealChance(v); DEF[v.def].temper = 'muddle'; const cm = stealChance(v); DEF[v.def].temper = d0;
    ok(ca < cm, `警覺 ${ca}% 不比糊塗 ${cm}% 難`); out.chance = { alert: ca, muddle: cm };
    // 身法、偷竊熟練度提高得手率；睡著更容易
    // 睡著跟原本的身法、熟練比（身法 20、熟練 50 常常已經頂到 95%，再睡著也不會更高）
    const sh = P.attr.shen; const c0 = stealChance(v); P.attr.shen = 20; P.prof.tou.lv = 50; const c1 = stealChance(v); P.attr.shen = sh; P.prof.tou.lv = 0; v.st = 's'; const c2 = stealChance(v); v.st = 'n';
    ok(c0 < c1 && c0 < c2, `身法、熟練、睡著沒有作用 ${c0}/${c1}/${c2}`);
    ok(lockChance(1) > lockChance(4), '鎖越難越不好開');

    // 3. 沒人看見的扒竊不記罪；旁邊有人時會記
    let okN = 0, seenWhenAlone = 0, seenN = 0; DEED_HOOKS.push((k, o) => { if (o.seen) seenN++; });   // 場地在鎮外，沒有管轄、不記通緝，用掛鉤看有沒有被看見
    for (let i = 0; i < 80 && okN < 6; i++) {
      keep(); lone(v); v.stoleDay = null; v.gold = 30; v.aff = 0; const c0 = seenN;
      if (witnesses().filter(x => x !== v).length) { fail.push('野外還有人看得到'); break; }
      if (stealAttempt(v, -1) === 'ok') { okN++; if (seenN !== c0) seenWhenAlone++; }
      else { clearW(0); }
    }
    ok(okN > 0 && !seenWhenAlone, `沒人看見卻記了罪（成功 ${okN} 次，記罪 ${seenWhenAlone} 次）`);
    const w = npcs.find(e => e !== v); let caught = 0;
    for (let i = 0; i < 80 && !caught; i++) {
      keep(); clearW(0); lone(v); w.x = 20; w.y = 59; w.st = 'n'; w._path = null; v.stoleDay = null; v.gold = 30;
      const c0 = seenN; if (stealAttempt(v, -1) === 'ok' && seenN > c0) caught++;
    }
    ok(caught, '旁邊有人看著，得手了也從沒被看見');
    clearW(0);

    // 4. 威嚇：成功拿錢、記搶劫；失敗只剩動手或算了
    const t = npcs.find(e => e !== v && e !== w && e.gold > 0); let got = null, miss = null;
    for (let i = 0; i < 60 && !(got && miss); i++) {
      keep(); clearW(0); lone(t); t.gold = 20; t.hurt = 0; const g0 = P.gold, s0 = seenN, rr = threaten(t);
      if (rr.ok) got = got || { gold: P.gold - g0, hurt: t.hurt, wanted: seenN > s0 }; else miss = miss || rr.t;
    }
    ok(got && got.gold >= 20 && got.hurt === day() + 3 && got.wanted, '威嚇成功沒拿到錢或沒記罪 ' + JSON.stringify(got));
    ok(miss && miss.includes('拔腿要喊'), '威嚇失敗的話不對');
    clearW(0);

    // 5. 下藥：沒有蒙汗藥不能下；有的話倒下，打倒之後的選項照舊版
    const dv = npcs.find(e => e !== v && e !== w && e !== t); keep(); lone(dv);
    ok(drugIt(dv) === false && !dv.down, '沒有蒙汗藥也下了藥');
    let downed = false; for (let i = 0; i < 20 && !downed; i++) { keep(); clearW(0); lone(dv); dv.down = null; addItem('r_mh', 1); downed = drugIt(dv); }
    ok(downed && dv.down && dv.down.how === 'drug' && dv.st === 's' && dv.ko > S.t, '下藥成功沒有倒下');
    ok(HEAD && hmEl.querySelector('[data-act="search"]') && !hmEl.querySelector('[data-act="knock"]') && hmEl.querySelector('[data-act="kill"]') && hmEl.querySelector('[data-act="walk"]'), '迷倒之後的選項不對');
    headClose();

    // 6. 動手打倒：不會死，跳出打倒之後（含打昏）；再打一下才是殺
    const fv = npcs.find(e => e !== v && e !== w && e !== t && e !== dv); keep(); clearW(0); lone(fv); fv.hp = 1;
    playerAttack(fv); for (let i = 0; i < 30 && !fv.down; i++) { fv.hp = 1; lone(fv); playerAttack(fv); }
    ok(!fv.dead && fv.down && fv.down.how === 'fight' && hmEl.querySelector('[data-act="knock"]'), '打倒之後不對');
    headClose(); knockOut(fv); ok(fv.ko - S.t > 100, '打昏沒有兩小時');
    // 搜身拿走身上的東西
    fv.gold = 12; fv.inv = [{ id: 'bread', n: 2 }]; const g1 = P.gold; searchDown(fv); closePanel();
    ok(P.gold === g1 + 12 && P.inv.some(i => i.id === 'bread' && i.st), '搜身沒拿到');
    clearW(0);

    // 7. 孩童不能下手
    const kid = S.ents.find(e => e.k === 'npc' && DEF[e.def].job === 'kid'); P.x = kid.x; P.y = kid.y + 1; kid.st = 'n';
    if (!entAt(P.x, P.y) && passable(P.x, P.y)) { interactPanel(kid); ok(!panelEl.querySelector('[data-act="crime"]'), '孩童有下手…'); closePanel(); }
    const kh = kid.hp; playerAttack(kid); ok(kid.hp === kh, '打得到孩童');

    // 8. 被打的人隔天不上街、第四天回來：找一個白天不在自己屋裡的人
    clearW(0); S.t = 1440 * 3 + 12 * 60; folkTick();
    const home = (e) => BIN[K(...(DEF[e.def].bed))];
    const hv = S.ents.find(e => e.k === 'npc' && !e.dead && !e.down && DEF[e.def].bed && !DEF[e.def].guard && DEF[e.def].job !== 'kid' && home(e) >= 0 && BIN[K(anchorOf(DEF[e.def], 12)[1], anchorOf(DEF[e.def], 12)[2])] !== home(e));
    ok(hv, '找不到白天出門的人');
    if (hv) {
      P.x = 20; P.y = 58; hv.hurt = day() + 3; const d0 = day(), where = [];
      for (let dd = 1; dd <= 4; dd++) {
        while (day() < d0 + dd || hour() !== 13) { keep(); P._away = 1; passTime(60, { safe: 1 }); P._away = 0; }
        where.push(BIN[K(hv.x, hv.y)] === home(hv) ? '家' : '外');
      }
      out.hurt = { who: DEF[hv.def].n, where };
      ok(where[0] === '家' && where[1] === '家' && where[2] === '家' && where[3] === '外', '被打的人作息不對 ' + where.join(''));
    }
    // 9. 扒竊、開鎖、潛行的換算已刪，sk 只剩議價（採集改用採藥熟練，V2-M）
    ok(Object.keys(SK_PROF).join() === 'barter', 'SK_PROF 還有偷竊的換算');
    return { fail, out };
  });
  console.log(JSON.stringify(r, null, 1));
  console.log('ERRS', JSON.stringify(errs));
  await b.close();
  process.exit(r.fail.length || errs.length ? 1 : 0);
})();
