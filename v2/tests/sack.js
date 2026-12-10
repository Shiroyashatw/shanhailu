// V2-MA 麻布袋：硬規矩（孩子、少年、劇情固定人物沒有裝袋／勒贖／賣，硬叫也擋）、裝袋、背著四方向、醒／補藥／掙脫、載具登記表（假載具）、板車（空／一袋／兩袋／蓋草、窄路）、
// 被看到（鎮民「？」「！」、差役走過來盤查與選項、城門搜出、商旅、邪派）、去處（營地、勒贖交錢與埋伏、窮奇寨路障與窩、後巷牙行、放走、殺）、
// 世界綁票與救人告示、說明頁與狀態標籤、存讀檔
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
const SHOT = '/tmp/v2ma';
(async () => {
  require('fs').mkdirSync(SHOT, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents);
  const shot = async (name, keep) => { await p.evaluate((k) => { if (!k) UI.refresh(); }, keep); await p.waitForTimeout(450); await p.screenshot({ path: `${SHOT}/${name}.png` }); };
  const fail = [];
  const ev = async (fn, arg) => { let r; try { r = await p.evaluate(fn, arg); } catch (e) { const f = await p.evaluate(() => T.fail).catch(() => []); console.log('FAIL ' + JSON.stringify(fail.concat(f, errs, [e.message.split('\n').slice(0, 4).join(' | ')]), null, 1)); await b.close(); process.exit(1); } if (r && r.fail) fail.push(...r.fail); return r; };
  await p.evaluate(() => {
    window.T = {
      fail: [], ok(c, m) { if (!c) T.fail.push(m); },
      at(h, d) { S.t = (d === undefined ? day() - 1 : d - 1) * 1440 + Math.round(h * 60); SHL_TIME._force({ wx: 'clear' }); },
      rest() { if (mapId() !== 'wild') { S.arrest = null; gotoMap('wild', 90, 18); } P.fat = 0; P.sat = 100; P.hp = maxHp(); P.thirst = 0; const s = lawSt(); if (s.w || S.arrest || s.pend) { s.w = 0; s.resist = 0; s.pend = null; s.mode = null; s.c = []; P.wanted = 0; S.arrest = null; calmTown(); } },
      ent: (id) => S.ents.find(e => e.def === id && !e.dead),
      out() { const f = T.fail; T.fail = []; return { fail: f }; },
      stand(x, y) { const e = entAt(x, y); if (e) placeNear(e, x, y); P.x = x; P.y = y; P._path = null; },
      // 把某人帶到身邊打倒（打昏，不認得你），回傳那個人
      down(def, how) { const e = def && T.ent(def); if (!e) return null; placeNear(e, P.x + 1, P.y); P.face = [Math.sign(e.x - P.x), Math.sign(e.y - P.y)]; knockDown(e, how || 'knock', 0); return e; },
      bag(def) {
        if (!countItem('sack')) addItem('sack', 5); const e = T.down(def); if (!e) return null; if (!HEAD || HEAD.e !== e) downPanel(e);
        if (!HEAD || !HEAD.on.kidnap) { T.fail.push('打倒後沒有裝袋按鈕：' + def + JSON.stringify([e.down, e.st, e.ko, sackOk(e)])); return null; }
        const p0 = [mapId(), P.x, P.y]; HEAD.on.kidnap(); headClose(); T.rest(); if (mapId() === p0[0]) { P.x = p0[1]; P.y = p0[2]; } return sackOf('back').find(b => b.def === def); },
      rows: () => HEAD ? HEAD.rows.call(HEAD).flat().map(r => r.act) : [],
      any: () => { const l = S.ents.filter(e => sackOk(e) && !e.down); return (l.find(e => e.st !== 's') || l[0] || {}).def; },
      quiet() { for (const e of S.ents) if (e.k === 'npc' && !e.sk && mdist(e, P) < 14 && e.def.slice(0, 3) !== 'kid') { e._skT = S.t; } }
    };
    closePanel(); T.rest(); P.gold = 500; addItem('sack', 20); addItem('r_mh', 4); T.at(10, 2); passTime(2);
  });

  // 1. 硬規矩：孩子、少年身上沒有裝袋／勒贖／賣；程式硬叫也擋；劇情固定人物不在名單上
  await ev(() => {
    const kid = T.ent('kid_1'), teen = T.ent('np_pijiang');
    S.npc.seats.np_pijiang.p.born = day() - 17 * YEAR - 5;   // 改成 17 歲的少年
    T.ok(sackAge('np_pijiang') === 17 && !sackAdult('np_pijiang') && !sackOk(teen), '17 歲的少年進了名單');
    T.ok(!sackAdult('kid_1') && !sackOk(kid), '孩子進了名單');
    T.ok(!sackAdult('np_bone'), '劇情固定人物（骨先生）在名單上');
    T.ok(!sackAdult('guard_g1') && !sackAdult('sk_payer'), '差役或代理物件在名單上');
    T.ok(sackAdult('np_qian'), '成年鎮民（錢）不在名單上');
    // 孩子：打不倒；硬塞一個倒地狀態開頭上的按鈕，也沒有裝袋
    placeNear(kid, P.x + 1, P.y); knockDown(kid, 'knock', 0); T.ok(!kid.down, '孩子被打倒了');
    kid.down = { how: 'knock', knew: 0, fought: 0 }; downPanel(kid); T.ok(!T.rows().includes('kidnap'), '孩子頭上有裝袋：' + T.rows()); headClose();
    T.ok(sackBag(kid, 1) === false && sackNew('kid_1') === null && !kid.dead, '硬叫裝袋把孩子裝走了'); kid.down = null;
    // 少年：可以被打倒（他不是孩子），但頭上沒有裝袋，硬叫也擋
    placeNear(teen, P.x, P.y + 1); knockDown(teen, 'knock', 0); T.ok(!!teen.down, '少年沒被打倒（測試前提）');
    downPanel(teen); T.ok(!T.rows().includes('kidnap'), '少年頭上有裝袋：' + T.rows()); headClose();
    T.ok(sackBag(teen, 1) === false && sackNew('np_pijiang') === null && !teen.dead, '硬叫裝袋把少年裝走了');
    // 勒贖、賣、交寨裡、交錢：拿少年做一筆假的袋子硬叫，全擋
    const fake = { id: 999, def: 'np_pijiang', n: '假', at: 'back', seat: false, doses: [], awake: 0, town: 'huiyao' };
    S.sack.bags.push(fake);
    T.ok(sackRansomAsk(fake, 0) === false && !S.sack.ransom.length, '硬叫勒贖少年沒擋');
    T.ok(sackSell(fake) === false && !S.sack.ledger.length, '硬叫賣少年沒擋');
    T.ok(sackDenHold(fake) === false, '硬叫關窩少年沒擋');
    S.sack.ransom.push({ bid: 999, n: 20, day: day(), rep: 0 }); T.ok(sackRansomPay(S.sack.ransom[0]) === false, '硬叫交錢少年沒擋');
    T.ok(sackOpts(fake).find(o => o.label.startsWith('勒贖') || o.label.startsWith('交人')) === undefined || sackOpts(fake).find(o => o.label.startsWith('勒贖')).dis, '少年的袋子選單有能按的勒贖');
    S.sack.ransom = []; S.sack.bags = []; teen.down = null; teen.ko = 0; teen.st = 'n';
    T.ok(CHILD_NEVER.has ? CHILD_NEVER.has('kidnap') : CHILD_NEVER.includes('kidnap'), 'kidnap 不在 CHILD_NEVER');
    return T.out();
  });

  // 2. 裝袋：打倒的成年人頭上多「裝袋」；跑條；人不見了（世間誌「不見了」）、背上一只袋子；看見的人記擄人
  await ev(() => {
    T.stand(66, 13); const e = T.down('np_qian');
    downPanel(e); T.ok(T.rows().includes('kidnap'), '打倒的成年人頭上沒有裝袋：' + T.rows());
    const n0 = countItem('sack'); HEAD.on.kidnap(); headClose();
    const b = sackBack(); T.ok(b && b.def === 'np_qian' && b.n === DEF.np_qian.n, '沒有背上袋子');
    T.ok(e.dead && e.sackB === b.id && countItem('sack') === n0 - 1, '人沒收進袋子或袋子沒扣');
    T.ok(S.npc.chron.some(c => c.n === b.n && c.ev === 'taken'), '世間誌沒寫「不見了」');
    T.ok(S.npc.seats.np_qian.p, '位子被清掉了（裝袋不該出缺）');
    T.ok(b.wake - b.t0 === SACK.WAKE.knock * 60, '打昏的醒的時間不對');
    T.rest(); return T.out();
  });
  // 裝袋跑條（真的跑條：關掉 ACT_FAST 一下）
  await p.evaluate(() => { headClose(); T.stand(98, 17); const bk = sackBack(); sackPut(bk, 'ground', P.x - 1, P.y); window._bk = bk.id; const e = T.down('hy_inn_dep'); window.ACT_FAST = false; e._ring = sackBag(e); });
  await p.waitForTimeout(220); await p.screenshot({ path: `${SHOT}/m01_bag_ring.png` });
  await p.waitForFunction(() => !ACT, null, { timeout: 15000 }).catch(() => {});
  await ev(() => { window.ACT_FAST = true; const nb = sackBack(); T.ok(nb && nb.def === 'hy_inn_dep', '跑條跑完沒裝進袋子'); if (nb) sackHome(nb, 'free'); sackLift(sackRec(window._bk)); headClose(); T.rest(); return T.out(); });

  // 3. 背著：腳程 ×0.7、疲累 ×1.5、拔兵器先放下；四個方向的畫
  await ev(() => {
    const b = sackBack(); S.sack.bags = S.sack.bags.filter(x => x === b);
    const ten = () => { P.pace = 0; let n = 0; for (let i = 0; i < 10; i++) n += stepMins(); P.pace = 0; return n; };
    const m1 = ten(); const keep = S.sack.bags; S.sack.bags = []; const m0 = ten(); S.sack.bags = keep;
    T.ok(m1 > m0, `背著沒變慢 ${m1} vs ${m0}`);
    P.fat = 0; tickBody({ fat: 10 }); const f1 = P.fat; S.sack.bags = []; P.fat = 0; tickBody({ fat: 10 }); const f0 = P.fat; S.sack.bags = keep; P.fat = 0;
    T.ok(f1 > f0, `背著沒累得快 ${f1} vs ${f0}`);
    const tags = campTags(); T.ok(tags.includes('背著人') && tags.includes('sack:back'), 'HUD 沒有「背著人」的牌子');
    const tip = TIPS.sack('back'); T.ok(tip && tip.now.includes('0.7') && tip.left.includes('醒'), '牌子的說明不對');
    T.stand(90, 18); P.stance = 1; UI.refresh(); P.stance = 0;
    T.ok(!sackBack() && b.at === 'ground' && S.ents.some(e => e.sk === 'b' + b.id), '拔兵器沒先把袋子放下');
    sackLift(b); T.ok(sackBack() === b && !S.ents.some(e => e.sk === 'b' + b.id), '扛不起來');
    T.rest(); return T.out();
  });
  for (const [n, f, up, fx] of [['down', [0, 1], 0, 1], ['up', [0, -1], 1, 1], ['left', [-1, 0], 0, -1], ['right', [1, 0], 0, 1]]) {
    await p.evaluate(([f, up, fx]) => { T.stand(90, 18); T.quiet(); P.face = f; P.up = up; P.fx = fx; }, [f, up, fx]); await shot('m02_back_' + n);
  }

  // 4. 放地上、會醒、補藥、掙脫（認得你／報官、記仇、回家）
  await ev(() => {
    const b = sackBack(); T.stand(90, 18); P.face = [1, 0]; sackDown(b);
    T.ok(b.at === 'ground' && S.ents.some(e => e.sk === 'b' + b.id), '放不到地上');
    T.runH = (h) => { for (let i = 0; i < h * 6; i++) { T.rest(); passTime(10, { safe: 1 }); } };
    window.SACK_FORCE = { esc: 0, pass: 0 }; T.quiet();
    T.runH(2); T.ok(b.awake, '打昏兩小時後沒醒 ' + JSON.stringify([b, S.t, S.sack.bags.length]));
    return T.out();
  });
  await shot('m03_ground_still');
  await p.evaluate(() => { const b = S.sack.bags[0]; b.awake = 0; }); await shot('m03b_ground');
  await p.evaluate(() => { const b = S.sack.bags[0]; b.awake = 1; }); await p.waitForTimeout(300); await shot('m04_ground_moving');
  await ev(() => {
    const b = S.sack.bags[0]; sackLift(b);
    const n0 = countItem('r_mh'); T.ok(sackDose(b, 1) && !b.awake && b.wake - S.t <= SACK.WAKE.drug * 60 && b.wake - S.t > SACK.WAKE.drug * 60 - 30 && countItem('r_mh') === n0 - 1, '補藥沒讓他睡回去');
    sackDose(b, 1); sackDose(b, 1); T.ok(sackDose(b, 1) === false, `一天補藥超過 ${SACK.WAKE.redoseMax} 份`);
    b.awake = 1; b.knew = 1; b.rep = 0; window.SACK_FORCE = { esc: 1, pass: 0 }; const w0 = lawSt().w || 0;
    S.t += 60 - S.t % 60; sackHour();
    const e = T.ent('np_qian');
    T.ok(!S.sack.bags.length && e && !e.dead && !e.sackB, '掙脫後人沒回來');
    T.ok(e.hurt > day(), '回來的人沒有帶傷');
    T.ok(S.npc.chron.some(c => c.n === b.n && c.ev === 'returned'), '世間誌沒寫「回家了」');
    T.ok((lawSt().w || 0) > w0, '掙脫回家沒報官（擄人）');
    window.SACK_FORCE = {}; T.rest(); return T.out();
  });

  // 5. 載具登記表 SACK_CARRY：自己登記一個假的載具（像 V2-MB 的馬），放上、拿下、旁人看得到、醒了照樣掙脫、HUD 牌子；沒有牲口
  await ev(() => {
    T.stand(90, 18); T.ok(!DEF.sk_dk && !SACK.DK, '還有驢');
    T.ok(SACK_CARRY.some(c => c.id === 'cart'), '板車沒登記進載具表');
    const fake = { id: 'fake', n: '假馬', cap: 1, near: () => ({ x: P.x + 1, y: P.y }), hidden: () => false };
    SACK_CARRY.push(fake);
    const b = T.bag('np_liu'); T.ok(b, '裝不到柳');
    const o = sackOpts(b).find(x => x.label === '放上假馬'); T.ok(o && !o.dis, '沒有「放上假馬」'); o.fn();
    T.ok(b.at === 'on' && b.on === 'fake' && S.sack.on.fake === 1 && !sackBack(), '袋子沒放上假載具 ' + JSON.stringify([b.at, b.on, S.sack.on]));
    T.ok(sackWith(b) && sackShowing().kind === 'on', '假載具上的袋子旁人看不到');
    T.ok(campTags().includes('假馬上 1 袋') && TIPS.sack('fake'), 'HUD 沒有假載具的牌子');
    T.ok(sackLoad(T.bag('np_shigan'), 'fake') === false, '假載具滿了還放得上');
    sackDown(sackBack());
    fake.hidden = () => true; T.ok(!sackVisible(), '蓋著還看得到'); b.awake = 1; T.ok(sackShowing().kind === 'moving', '蓋著袋子在動聽不到'); fake.hidden = () => false;
    window.SACK_FORCE = { esc: 1, pass: 0 }; S.t += 60 - S.t % 60; sackHour(); window.SACK_FORCE = {};
    T.ok(!sackRec(b.id) && !S.sack.on.fake, '假載具上醒了的人沒掙脫');
    SACK_CARRY.splice(SACK_CARRY.indexOf(fake), 1);
    const g = S.sack.bags.find(x => x.at === 'ground'); T.ok(g, '地上沒有那一袋'); sackLift(g);
    T.rest(); T.quiet(); return T.out();
  });

  // 6. 板車：買（鹽驢棚的老人）、拉著走變慢、空／一袋／兩袋／蓋草、窄路過不去
  await ev(() => {
    const hs = Object.assign(mkNpc(DEF.hs_old), { x: P.x + 1, y: P.y }); T.ok(talkOpts(hs, 0).some(o => o.act === 'sk_cart'), '鹽驢棚的老人不賣板車');
    const g0 = P.gold; sackCartGet(); T.ok(S.sack.cart && S.sack.cart.pull && P.gold === g0 - SACK.CART_BUY, '買板車不對');
    const ten = () => { P.pace = 0; let n = 0; for (let i = 0; i < 20; i++) n += stepMins(); P.pace = 0; return n; };   // V2-PH：一步 1 分、滿一刻才算，10 步看不出 ×0.85
    const hold = S.sack.bags; S.sack.bags = []; const m1 = ten(); S.sack.cart.pull = 0; const m0 = ten(); S.sack.cart.pull = 1; S.sack.bags = hold;
    T.ok(m1 > m0, `拉車沒變慢 ${m1} vs ${m0}`);
    T.quiet(); return T.out();
  });
  await p.evaluate(() => { T.stand(90, 20); const b = sackBack(); S.sack.bags = S.sack.bags.filter(x => x !== b); P._hold = b; P.face = [1, 0]; P.fx = 1; P.up = 0; T.quiet(); }); await shot('m06_cart_empty');
  await ev(() => {
    const b = P._hold; delete P._hold; S.sack.bags.push(b); b.at = 'back';
    const o = sackOpts(b).find(x => x.label === '放上板車'); T.ok(o && !o.dis, '沒有「放上板車」'); o.fn(); T.ok(b.at === 'on' && b.on === 'cart', '放不上車');
    return T.out();
  });
  await p.evaluate(() => T.quiet()); await shot('m07_cart_one');
  await ev(() => {
    const b2 = T.bag('np_baizhu'); T.ok(b2, '裝不到白朮'); sackOpts(b2).find(x => x.label === '放上板車').fn();
    T.ok(sackCartBags().length === 2, '車上不是兩袋'); const b3 = T.bag('hy_apoth_dep'); T.ok(b3 && sackOpts(b3).find(x => x.label === '放上板車').dis, '第三袋還放得上車');
    sackDown(b3); T.quiet(); return T.out();
  });
  await p.evaluate(() => { P.face = [-1, 0]; P.fx = -1; T.quiet(); }); await shot('m08_cart_two');
  await ev(() => {
    sackHay(1); T.ok(S.sack.cart.hay && !sackVisible(), '蓋了草還看得到');
    sackCartBags()[0].awake = 1; T.ok(sackShowing().kind === 'moving', '蓋了草、袋子在動卻聽不到');
    sackCartBags()[0].awake = 0;
    T.ok(campTags().includes('車上 2 袋') && campTags().includes('蓋著'), 'HUD 沒有車的牌子');
    // 窄路：找一格棧道或淺水，站在旁邊往那裡走
    let nx = null; for (let k = 0; k < GR.length && !nx; k++) if (sackNarrow(k % MW, (k / MW) | 0)) { const x = k % MW, y = (k / MW) | 0; for (const [dx, dy] of DIRS) if (passable(x - dx, y - dy) && !sackNarrow(x - dx, y - dy) && !entAt(x - dx, y - dy) && !entAt(x, y)) { nx = [x - dx, y - dy, dx, dy]; break; } }
    if (nx) { const p0 = [P.x, P.y]; P.x = nx[0]; P.y = nx[1]; tryMove(nx[2], nx[3]); T.ok(P.x === nx[0] && P.y === nx[1], '拉著車走上了窄路'); P.x = p0[0]; P.y = p0[1]; } else T.fail.push('這張圖找不到窄路');
    return T.out();
  });
  await p.evaluate(() => { P.face = [0, -1]; P.up = 1; T.quiet(); }); await shot('m09_cart_hay');

  // 7. 被看到：鎮民「？」、袋子在動「！」報官、差役走過來盤查（選項）、商旅不查但會說出去、邪派不查
  await ev(() => {
    sackHay(1);   // 掀開草
    const [c1, c2] = sackCartBags(); sackCartPark(); T.ok(!S.sack.cart.pull && S.ents.some(e => e.sk === 'cart'), '放不下車把');
    const pk = S.ents.find(e => e.sk === 'cart'); sackLift(c1); T.ok(sackBack() === c1, '從停著的車上扛不起來');
    T.rest(); T.at(11); let e = null, sp = null;
    for (const c of S.ents) { if (c.dead || c.k !== 'npc' || c.sk || childIs(c) || sackKind(c) !== 'folk' || c.st === 's' || c.down) continue; for (let dx = -3; dx <= 3 && !sp; dx++) for (let dy = -3; dy <= 3 && !sp; dy++) { const x = c.x + dx, y = c.y + dy; if (Math.abs(dx) + Math.abs(dy) >= 2 && passable(x, y) && !entAt(x, y) && los(c.x, c.y, x, y)) sp = [x, y]; } if (sp) { e = c; break; } }
    T.ok(e, '找不到看得見的鎮民'); window._folk = e.def; T.stand(sp[0], sp[1]); e._skT = 0; e.st = 'n'; e._skGo = 0;
    T.ok(sackKind(e) === 'folk', '藥鋪的人不算鎮民');
    sackSeen();
    T.ok(e._skT === S.t, '鎮民看到背著的袋子沒反應 ' + JSON.stringify([!!HEAD, !!PANEL, !!ACT, mdist(e, P), los(e.x, e.y, P.x, P.y), isHostile(e), e.st, sackShowing() && sackShowing().kind, sackSeeR()]));
    return T.out();
  });
  await shot('m10_folk_q');
  await ev(() => {
    const e = T.ent(window._folk), b = sackBack(); b.awake = 1; b.rep = 0; e._skT = 0; const w0 = lawSt().w || 0;
    sackSeen(); T.ok(b.rep === 1 && (lawSt().w || 0) > w0, '袋子在動，鎮民沒喊報官');
    T.ok(e.st === 'f' || DEF[e.def].brave, '喊完沒跑');
    return T.out();
  });
  await shot('m11_folk_bang');
  await ev(() => {
    T.rest(); const b = sackBack(); b.awake = 0; for (const e of S.ents) { e._skT = S.t; if (e._call) e._call = null; }
    const g = T.ent('guard_g4'); T.stand(g.x + 4, g.y); g._skT = 0; g._skOK = 0; g.st = 'n';
    T.ok(sackKind(g) === 'law', '差役不算正派');
    sackSeen(); T.ok(g._skGo, '差役看到沒走過來');
    for (let i = 0; i < 8 && !HEAD; i++) npcTurn(g);
    T.ok(HEAD && HEAD.e === g, '差役走到面前沒開盤查');
    const r = T.rows(); T.ok(['sk_open', 'sk_talk', 'sk_bribe', 'sk_flee', 'sk_fight'].every(a => r.includes(a)), '盤查的選項不齊：' + r);
    return T.out();
  });
  await shot('m12_guard_check', 1);
  await ev(() => {
    const g = HEAD.e; window.SACK_FORCE = { talk: 1 }; HEAD.on.sk_talk.call(HEAD);
    T.ok(!HEAD && sackBack() && g._skOK > S.t, '說是貨成功了還被搜');
    window.SACK_FORCE = { flee: 0 }; g._skOK = 0; sackCheck(g, {}); HEAD.on.sk_flee.call(HEAD);
    T.ok(!sackBack() && (lawSt().w || 0) > 0, '跑失敗沒被搜出、沒記罪');
    window.SACK_FORCE = {}; T.rest(); headClose(); closePanel(); S.arrest = null; return T.out();
  });
  // 商旅與邪派
  await ev(() => {
    const ped = Object.keys(DEF).find(d => /^ped/.test(d)) || Object.keys(DEF).find(d => DEF[d].road && DEF[d].road !== 'guard');
    T.ok(sackKind({ def: 'np_qian' }) === 'folk', '鎮上開店的不算鎮民');
    T.ok(sackKind({ def: ped }) === 'trader', '商旅（' + ped + '）不算商旅');
    T.ok(sackKind({ def: 'yh_ban' }) === 'evil' && sackKind({ def: 'qq_l1' }) === 'evil', '牙行或斷路幫不算邪派');
    T.ok(sackKind({ def: 'guard_g1' }) === 'law', '差役不算正派');
    // 商旅說出去：隔天城門加查
    S.sack.tell.push({ town: 'huiyao', d: day() }); sackDaily(); T.ok(S.sack.heat.huiyao >= day(), '商旅說出去沒加查');
    return T.out();
  });

  // 8. 城門：背著一定搜出（不能說是貨、不能塞錢）；蓋草的板車擲骰
  await ev(() => {
    T.rest(); const b = T.bag('np_zhou'); T.ok(b, '裝不到周');
    const T0 = townHere(), [gx, gy] = T0.gates[0];
    let out = null; for (const [dx, dy] of DIRS) { const x = gx + dx, y = gy + dy; if (passable(x, y) && !inTown(x, y) && !entAt(x, y)) out = [x, y]; }
    T.ok(out, '城門外找不到空格'); T.stand(out[0], out[1]); SK_IN = false; sackGate(); T.ok(!HEAD, '在城外就被攔');
    T.stand(gx, gy); sackGate();
    T.ok(HEAD && DEF[HEAD.e.def].guard, '背著進城門沒被攔');
    const r = T.rows(); T.ok(r.includes('sk_open') && !r.includes('sk_talk') && !r.includes('sk_bribe'), '城門一定搜出卻能說是貨或塞錢：' + r);
    return T.out();
  });
  await shot('m13_gate', 1);
  await ev(() => {
    HEAD.on.sk_open.call(HEAD); T.ok(!sackBack() && S.arrest !== undefined, '開袋沒搜出');
    T.ok(T.ent('np_zhou'), '搜出的人沒回家');
    T.rest(); headClose(); closePanel(); return T.out();
  });
  await shot('m14_gate_found');

  // 9. 勒贖：面板（家人／東家三檔、報官機率）、當晚岔口交錢；埋伏
  await ev(() => {
    T.rest(); T.at(14); const b = T.bag('hy_smith_dep'); T.ok(b, '裝不到鐵匠 ' + JSON.stringify([mapId(), P.x, P.y, !!S.arrest, !!T.ent('hy_smith_dep'), sackBack() && sackBack().def, S.sack.bags.map(x => [x.def, x.at])]));
    sackRansomOpen(b); T.ok(HEAD && HEAD.opts && HEAD.opts.length === 3 && HEAD.opts[0].label.includes(String(sackAsks(b)[0])), '勒贖面板不是三檔');
    return T.out();
  });
  await shot('m15_ransom_panel', 1);
  await ev(() => {
    headClose(); const b = sackBack(); window.SACK_FORCE = { rep: 0 };
    T.ok(sackRansomAsk(b, 1) && S.sack.ransom.length === 1 && S.sack.ransom[0].n === sackAsks(b)[1], '勒贖沒送出');
    T.ok(sackRansomAsk(b, 0) === false, '同一袋勒贖兩次');
    const A = SACK.RANSOM.at; T.at(21.5); T.stand(A[0], A[1] - 1); T.quiet(); sackMeet();
    const pay = S.ents.find(e => e.sk && e.sk.startsWith('pay')); T.ok(pay && DEF[pay.def].n === '來交錢的人', '晚上岔口沒人來交錢');
    T.quiet(); return T.out();
  });
  await shot('m16_ransom_meet');
  await ev(() => {
    const pay = S.ents.find(e => e.sk && e.sk.startsWith('pay')), b = sackBack(), g0 = P.gold, n = S.sack.ransom[0].n;
    sackPayHead(pay); T.ok(T.rows().includes('sk_pay'), '交錢的人頭上沒有交人收錢'); HEAD.on.sk_pay.call(HEAD);
    T.ok(P.gold === g0 + n && !sackBack() && T.ent('hy_smith_dep'), '交錢沒成');
    T.ok(!S.ents.some(e => e.sk && e.sk.startsWith('pay')), '交完錢的人還在');
    headClose();
    // 埋伏
    T.rest(); T.at(14, day() + 1); T.stand(90, 30); const b2 = T.bag('hy_star_dep'); window.SACK_FORCE = { rep: 1 };
    sackRansomAsk(b2, 2); T.at(22); const A = SACK.RANSOM.at; T.stand(A[0], A[1] - 1); sackMeet();
    T.ok(!sackBack() && lawSt().pend && lawSt().pend.c.some(c => c.id === 'abduct'), '埋伏沒拿人');
    window.SACK_FORCE = {}; T.rest(); return T.out();
  });

  // 10. 營地：綁在營火邊，走開就跑
  await ev(() => {
    T.at(12, day() + 1); T.rest(); T.stand(60, 53); const b = T.bag('hy_clerk'); T.ok(b, '裝不到書辦');
    const f = [P.x + 1, P.y - 1]; const o0 = fireNear; fireNear = () => true; P.face = [0, 1]; sackDown(b); fireNear = o0;
    T.ok(b.at === 'camp' && b.until - S.t <= SACK.HOLD_H * 60 && b.until - S.t > SACK.HOLD_H * 60 - 30, '沒綁在營地 ' + JSON.stringify([b.at, inTown(P.x, P.y), outdoors(), typeof fireNear, fireNear(P.x, P.y)]));
    P.x += 20; S.t += 60 - S.t % 60; sackHour(); T.ok(!sackRec(b.id) && T.ent('hy_clerk'), '走開了人沒跑 ' + JSON.stringify([sackRec(b.id), !!T.ent('hy_clerk'), mapId(), DEF.hy_clerk.map]));
    P.x -= 20; T.rest(); return T.out();
  });

  // 11. 窮奇寨：路障問賣不賣（賣了算寨裡的肉票、家人贖回）；入夥的關窩、交寨裡勒贖分一半
  await ev(() => {
    T.rest(); const g = T.ent('qq_l1'), who = T.any(), b = T.bag(who); T.ok(b && g, '沒有人可裝或守卡的 ' + JSON.stringify([who, !!g, mapId(), sackBack() && sackBack().def, countItem('sack'), S.sack.bags.map(x => [x.def, x.at])]));
    T.stand(g.x, g.y + 1); qqTollHead(g); T.ok(T.rows().includes('sk_qqsell') && T.rows().includes('sk_qqcut'), '路障沒問賣不賣：' + T.rows());
    const g0 = P.gold; HEAD.on.sk_qqsell.call(HEAD); headClose();
    T.ok(P.gold === g0 + SACK.QQ_BUY && b.at === 'den' && b.den.sold, '賣給寨裡不對');
    window.SACK_FORCE = { rep: 0 }; S.t += 1440; sackDaily(); T.ok(!sackRec(b.id) && T.ent(who), '賣給寨裡的人沒被贖回');
    // 入夥：關窩、交寨裡勒贖
    const E = evS(), in0 = E.in; E.in = 'qq';
    const b2 = T.bag(T.any()); const boss = mapEnts('wild').find(e => e.def === 'qq_boss');
    T.ok(boss, '找不到當家');
    if (boss) { qqBossHead(boss); T.ok(T.rows().includes('sk_hold'), '當家頭上沒有關進窩裡：' + T.rows()); HEAD.on.sk_hold.call(HEAD); headClose(); }
    T.ok(b2.at === 'den' && S.quests.some(q => q.id === 'sk' + b2.id), '沒關進窩或沒貼救人告示');
    if (boss) { qqBossHead(boss); T.ok(T.rows().includes('sk_hand'), '窩裡的人沒有交給寨裡勒贖'); HEAD.on.sk_hand.call(HEAD, b2.id); headClose(); }
    const g1 = P.gold; S.t += 1440; sackDaily(); T.ok(!sackRec(b2.id) && P.gold === g1 + Math.floor(sackAsks(b2)[SACK.QQ.step] * SACK.QQ.share), '寨裡勒贖沒分到一半');
    E.in = in0; window.SACK_FORCE = {}; T.rest(); return T.out();
  });

  // 12. 後巷牙行：領班頭上「交人」、只記帳；位子出缺、世間誌下落不明；販人
  await ev(() => {
    T.at(11); T.stand(66, 33); T.bag(T.any());
    const bk = sackBack(); T.ok(bk, '沒有背著人去牙行');
    const ban = Object.assign(mkNpc(DEF.yh_ban), { x: P.x + 1, y: P.y }); T.ok(ban, '找不到牙行領班');
    T.ok(talkOpts(ban, 0).some(o => o.act === 'sk_sell'), '領班頭上沒有交人');
    const g0 = P.gold, w0 = lawSt().w || 0, r = sackSell(bk);
    T.ok(r && P.gold - g0 >= 15 && P.gold - g0 <= 22 && S.sack.ledger.length === 1, '賣給牙行的錢或帳不對');
    T.ok(!S.npc.seats[bk.def].p && S.npc.chron.some(c => c.n === bk.n && c.ev === 'lost'), '賣了位子沒出缺或世間誌沒寫下落不明');
    T.ok((lawSt().w || 0) > w0, '販人沒記');
    T.rest(); return T.out();
  });

  // 13. 殺被縛的人（重罪）；放走（認得你記仇）
  await ev(() => {
    const c = sackCartBags()[0]; if (c) sackLift(c); const b = sackBack(); T.ok(b, '車上沒剩袋子');
    const k0 = S.stats.kills; sackKill(b, 1); T.ok(!sackRec(b.id) && S.stats.kills === k0 + 1 && !S.npc.seats[b.def].p, '殺了袋子裡的人沒出缺');
    T.rest();
    const g = S.sack.bags.find(x => x.at === 'ground'); if (g) { sackLift(g); g.knew = 1; sackFree(g); T.ok(!sackRec(g.id) && T.ent(g.def), '放走沒回家'); }
    T.rest(); return T.out();
  });

  // 14. 世界綁票：灰窯有人被綁走（委託榜貼救人告示）、兩個綁匪守著地上的袋子；打倒了解開救人
  await ev(() => {
    window.SACK_FORCE = { snatch: 1 }; const b = sackSnatch(); window.SACK_FORCE = {};
    T.ok(b && b.world && b.at === 'ground', '世界綁票沒有袋子');
    const q = S.quests.find(x => x.id === 'sk' + b.id); T.ok(q && q.kind === 'rescue' && q.reward === SACK.WORLD.reward, '沒貼救人告示');
    T.stand(b.x, b.y - 2); sackSnatchFoes(); const fs = S.ents.filter(f => f.skGuard === b.id && !f.dead); T.ok(fs.length === 2, '綁匪不是兩個');
    const e = S.ents.find(x => x.sk === 'b' + b.id); UI.interact(e); T.ok(!HEAD, '綁匪還在就解得開');
    window._snatch = b.id; return T.out();
  });
  await shot('m17_snatch');
  await ev(() => {
    const b = sackRec(window._snatch); for (const f of S.ents.filter(f => f.skGuard === b.id)) { f.dead = 1; f.hp = 0; }
    const e = S.ents.find(x => x.sk === 'b' + b.id); T.stand(e.x, e.y - 1); UI.interact(e); T.ok(HEAD, '綁匪倒了還解不開');
    HEAD.opts[0].fn(); T.ok(!sackRec(b.id) && T.ent(b.def), '救了人沒回家');
    T.ok(!S.quests.some(q => q.id === 'sk' + b.id && q.status === 'open'), '救了人告示還在');
    T.rest(); return T.out();
  });

  // 15. 說明頁、存讀檔
  await ev(() => {
    helpPanel(); const tabs = [...panelEl.querySelectorAll('.tab')].map(t => t.textContent); T.ok(tabs.includes('麻布袋'), '說明沒有麻布袋頁');
    T.ok(HELP_CAT['麻布袋'] === 4, '麻布袋不在暗的一面');
    const tab = [...panelEl.querySelectorAll('.tab')].find(t => t.textContent === '麻布袋'); if (tab) tab.click();
    return T.out();
  });
  await shot('m18_help', 1);
  await ev(() => {
    closePanel(); T.stand(90, 18); const b = T.bag('np_liu'); sackDown(b); const id = b.id;
    const s = serialize(); loadState(s);
    T.ok(S.sack.bags.some(x => x.id === id && x.at === 'ground') && S.ents.some(e => e.sk === 'b' + id), '存讀檔後地上的袋子不見了');
    T.ok(S.v === 3, '存檔版本變了');
    delete S.sack; sackS(); T.ok(Array.isArray(S.sack.bags) && S.sack.tell, '舊存檔沒補預設');
    T.ok(CHILD_HURT.length === 0, '有孩子受傷：' + CHILD_HURT.join('；'));
    return T.out();
  });
  const fin = fail.filter(Boolean).concat(errs);
  console.log(fin.length ? 'FAIL ' + JSON.stringify(fin, null, 1) : 'sack ok');
  await b.close(); process.exit(fin.length ? 1 : 0);
})();
