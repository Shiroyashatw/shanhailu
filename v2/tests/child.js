// V2-GB 孩童保護框架：誰是孩子、頭上只有照顧類按鈕（別的系統塞進來的也濾掉）、名單篩選、扣血與致死的入口全擋、
// 登記照顧類（下手類登記不進去）、每步檢查並還原、兇名的人在鎮上孩子回家、傍晚的「送回家」
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
const SHOT = '/tmp/v2gb';
(async () => {
  require('fs').mkdirSync(SHOT, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error' && !m.text().includes('不能登記成照顧類')) errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents);
  const shot = async (name) => { await p.evaluate(() => UI.refresh()); await p.waitForTimeout(400); await p.screenshot({ path: `${SHOT}/${name}.png` }); };
  const fail = [];
  const ev = async (fn) => { const r = await p.evaluate(fn); fail.push(...r); };
  const helpers = () => {
    window.F = []; window.ok = (c, m) => { if (!c) F.push(m); };
    window.at = (h) => { S.t = (day() - 1) * 1440 + h * 60; SHL_TIME._force({ wx: 'clear' }); };
    window.ent = (id) => S.ents.find(e => e.def === id && !e.dead);
    window.near = (e) => { const d = DIRS.find(([dx, dy]) => passable(e.x + dx, e.y + dy) && !entAt(e.x + dx, e.y + dy)); P.x = e.x + d[0]; P.y = e.y + d[1]; P._path = null; };
    window.btns = () => [...document.querySelectorAll('#app button.hb')].map(x => x.dataset.act);
  };
  await p.evaluate(helpers);

  // 1. 誰是孩子；名單篩選
  await ev(() => {
    closePanel(); at(10); passTime(2);
    const k1 = ent('kid_1'), k2 = ent('kid_2'), adult = S.ents.find(e => e.k === 'npc' && !childIs(e) && !e.dead);
    ok(k1 && k2 && childIs(k1) && childIs(k2), '灰窯原的孩子沒認出來');
    ok(adult && !childIs(adult) && childOk(adult), '大人被當成孩子');
    ok(!childOk(k1) && !childOk('kid_2') && childOk('np_qian'), 'childOk 對人、DEF 代號不對');
    ok(!childOk({ age: 12 }) && childOk({ age: 18 }) && !childOk({ kid: 1 }) && childOk({}), 'childOk 對 { age }、{ kid } 不對');
    ok(childPick([k1, adult, k2, { age: 9 }, { age: 30 }]).length === 2, 'childPick 沒篩掉孩子');
    return F.splice(0);
  });

  // 2. 頭上只有照顧類：原本的按鈕、別的系統塞進來的都濾掉
  await ev(() => {
    const k = ent('kid_1'); near(k);
    const os = talkOpts(k, 0).map(x => x.act); ok(os.length && os.every(a => CHILD_CARE.has(a)), '孩子的 talkOpts 有照顧類以外的：' + os);
    ok(!talkOpts(k, 1).length, '孩子還有第二排（下手類）');
    interactPanel(k); const bs = btns(); ok(bs.length && bs.every(a => CHILD_CARE.has(a)), '孩子頭上有照顧類以外的按鈕：' + bs);
    headClose();
    headOpen({ kind: 'ent', e: k, line: '', rows() { return [[{ act: 'kidnap', label: '帶走' }, { act: 'talk', label: '交談' }], [{ act: 'steal', label: '偷' }]]; }, on: { kidnap() {}, steal() {}, talk() {} } });
    const b2 = btns(); ok(b2.join() === 'talk' && !HEAD.on.kidnap && !HEAD.on.steal, '別的系統塞進來的按鈕沒濾掉：' + b2);
    headClose();
    // 大人照舊有下手類
    const a = S.ents.find(e => e.k === 'npc' && !childIs(e) && !e.dead && e.st !== 's'); near(a);
    ok(talkOpts(a, 1).length > 0, '大人的第二排不見了');
    return F.splice(0);
  });
  await p.evaluate(() => { const k = ent('kid_2'); near(k); interactPanel(k); }); await shot('c01_kid_buttons');
  await p.evaluate(() => headClose());

  // 3. 扣血、致死的入口全擋
  await ev(() => {
    const k = ent('kid_1'), hp = k.hp, g = S.ents.find(e => e.k === 'npc' && !childIs(e) && !e.dead); near(k);
    attack(P, k); attack(g, k); attack(k, g); strike(k, { mult: 3, label: 't' }); hitOn(k, { dmg: 50 });
    provoke(k); knockDown(k, 'fight', 1); killEnt(k, P); rob(k); threaten(k); drugIt(k, () => {}); stealAttempt(k, 0, () => {});
    ok(!k.dead && !k.down && k.hp === hp && k.st !== 'h' && k.st !== 'f', '孩子被打到了：' + JSON.stringify([k.dead, k.down, k.hp, hp, k.st]));
    ok(!CHILD_HURT.length, '擋住了還是記了受傷：' + CHILD_HURT);
    // 萬一哪個系統繞過入口：每一步會記下並還原
    k.hp = 1; k.st = 'h'; passTime(2);
    ok(k.hp === k.mhp && k.st !== 'h' && CHILD_HURT.length === 1, '每步檢查沒還原或沒記：' + JSON.stringify([k.hp, k.st, CHILD_HURT]));
    CHILD_HURT.length = 0;
    return F.splice(0);
  });

  // 4. 登記照顧類
  await ev(() => {
    childCare('steal', 'kidnap'); ok(!CHILD_CARE.has('steal') && !CHILD_CARE.has('kidnap'), '下手類登記進照顧類了');
    childCare('kid_read'); ok(CHILD_CARE.has('kid_read'), '照顧類登記不進去');
    const k = ent('kid_1'); near(k); headOpen({ kind: 'ent', e: k, line: '', rows() { return [[{ act: 'kid_read', label: '教認字' }, { act: 'talk', label: '交談' }]]; }, on: { kid_read() {}, talk() {} } });
    ok(btns().includes('kid_read') && HEAD.on.kid_read, '登記的照顧類沒出現'); headClose();
    CHILD_CARE.delete('kid_read');
    return F.splice(0);
  });

  // 5. 傍晚以後的「送回家」
  await ev(() => {
    at(18); const k = ent('kid_1'), h = DEF.kid_1.bed || DEF.kid_1.pos; k.st = 'n'; k.x = h[0] + 6; k.y = h[1]; if (!passable(k.x, k.y)) k.x = h[0] - 6; near(k);
    ok(talkOpts(k, 0).some(x => x.act === 'kid_home'), '天晚了孩子頭上沒有送回家');
    interactPanel(k); HEAD.on.kid_home.call(HEAD); headClose(); ok(k.kidHome > S.t, '送回家沒記');
    for (let i = 0; i < 60 && !(k.x === h[0] && k.y === h[1]); i++) { P.fat = 0; P.sat = 100; passTime(2); }
    ok(k.x === h[0] && k.y === h[1], '送回家的孩子沒走回家：' + [k.x, k.y] + ' / ' + h);
    at(10); passTime(2); ok(!talkOpts(ent('kid_2'), 0).some(x => x.act === 'kid_home'), '白天也有送回家');
    return F.splice(0);
  });

  // 6. 兇名的人在鎮上：孩子回家待著（屋裡），不在街上
  await ev(() => {
    at(11); P.karma = -999; ok(kTier(P.karma) === 'xiong', '沒變兇名');
    const ks = ['kid_1', 'kid_2'].map(ent);
    for (let i = 0; i < 90 && ks.some(k => { const h = DEF[k.def].bed || DEF[k.def].pos; return k.x !== h[0] || k.y !== h[1]; }); i++) { P.fat = 0; P.sat = 100; P.hp = maxHp(); passTime(2); }
    ok(ks.every(k => { const h = DEF[k.def].bed || DEF[k.def].pos; return k.x === h[0] && k.y === h[1] && BIN[K(k.x, k.y)] >= 0; }), '兇名的人在鎮上，孩子還在街上：' + ks.map(k => [k.x, k.y, BIN[K(k.x, k.y)]]));
    // 出門再回來：直接在家
    ks.forEach(k => { k.x = 60; k.y = 30; }); exitGo(MAPS.wild.exits[1]); passTime(2); exitGo(MAPS.guandao.exits[0]); P.karma = -999; outBack(S.t); passTime(2);
    ok(['kid_1', 'kid_2'].map(ent).every(k => BIN[K(k.x, k.y)] >= 0), '回到鎮上孩子還在街上');
    // 渡陰關的跑腿也一樣
    exitGo(MAPS.wild.exits.find(e => e.to === 'guandao')); P.karma = -999; at(11); outBack(S.t); passTime(2);
    const r = ent('dy_run'); ok(r && childIs(r), '跑腿的沒認成孩子');
    const h = DEF.dy_run.bed || DEF.dy_run.pos; ok(r && r.x === h[0] && r.y === h[1], '渡陰關的跑腿還在街上：' + (r && [r.x, r.y]) + ' / ' + h);
    near(r); interactPanel(r); ok(btns().every(a => CHILD_CARE.has(a)), '跑腿的頭上有照顧類以外的按鈕：' + btns()); headClose();
    ok(!CHILD_HURT.length, '過程中有孩子受傷：' + CHILD_HURT);
    return F.splice(0);
  });
  await p.evaluate(() => { exitGo(MAPS.guandao.exits[0]); P.karma = -999; at(11); outBack(S.t); passTime(2); const k = ent('kid_1'); P.x = k.x + 2; P.y = k.y + 2; if (!passable(P.x, P.y)) P.y = k.y; P._path = null; }); await shot('c02_xiong_kids_home');

  const fin = fail.concat(errs);
  console.log(fin.length ? 'FAIL ' + JSON.stringify(fin, null, 1) : 'child ok');
  await b.close(); process.exit(fin.length ? 1 : 0);
})();
