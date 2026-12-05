/* 《山海錄》DEV-HAND 對人下手 — 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devhand.js [--shots]
 *   --shots  另存 1280×720 截圖至 docs/evidence/shots-devhand-1130/（可用環境變數 SHOTS_DIR 覆寫）
 * 依據：docs/specs/SPEC-EVIL.md v0.2 第 3 節、第 6 節（6.1–6.6）、第 15 節驗收 13–16、25；SPEC-CHILD 3.5、7 節第 7 條（名單掃描）。
 * 每一個下手入口與名單都用 SHL_NPC.scanList 掃，並各放一個 15 歲與一個 17 歲的人進候選：
 *   15 歲永遠選不到；迷昏、綁、勒贖、賣牙行、世界綁票（adult 類）17 歲也永遠選不到；搶、打、殺（normal 類）17 歲照規格可以。
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serve, ROOT } = require('./lib-serve.js');

const SHOTS = process.env.SHOTS_DIR ? path.resolve(ROOT, process.env.SHOTS_DIR) : path.join(ROOT, 'docs/evidence/shots-devhand-1130');
const WANT_SHOTS = process.argv.includes('--shots');
const SEED = 20261130;

const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok, detail: detail === undefined ? '' : detail });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}
async function shot(page, name) {
  await page.waitForTimeout(150);
  const r = await page.evaluate(() => ({ w: document.documentElement.scrollWidth, h: document.documentElement.scrollHeight }));
  check('[' + name + '] 1280×720 單屏', r.w <= 1280 && r.h <= 720, r);
  if (!WANT_SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: path.join(SHOTS, name), clip: { x: 0, y: 0, width: 1280, height: 720 } });
  console.log('SHOT  ' + path.relative(ROOT, path.join(SHOTS, name)));
}

const PRE = 'const G = window.SHL, D = window.SHL_DATA, K = G._k, N = window.SHL_NPC, T = N._t, HD = window.SHL_HAND, BK = window.SHL_BLACK, L = window.SHL_LAW; let S = G.state;'
  + 'const day = () => G.dayOf(S.t); const P = (pid) => T.people()[pid];'
  + 'const keep = () => { S.food = 100; S.fat = 0; S.cold = 0; S.hp = G.maxHp(); };'
  + 'const reset = () => { S.combat = null; S.event = null; S.overlay = null; S.loot = null; S.case = null; S.front = null; keep(); S.dead = false; S.wanted = {}; S.hostility = {};'
  + '  S.karma.k = 0; S.karma.tier = "normal"; S.karma.heavy = 0; S.karma.log = []; S.silver = 300; S.attr.kou = 10; S.attr.shen = 10; S.pack = S.pack.map(() => null); S.hand = null; S.renlu = null; S.law.gatePass = null; };'
  + 'const at = (loc) => { S.combat = null; S.event = null; S.overlay = null; S.townTab = null; K.enterNode(loc); K.commit(); };'
  + 'const noon = (d) => { S.t = ((d || day()) - 1) * 1440 + 11 * 60; }; const nightT = (d) => { S.t = ((d || day()) - 1) * 1440 + 22 * 60; };'
  + 'const mk = (t, age) => { const p = T.materialize(t) || T.materialize("duyin") || T.materialize("yizhan"); p.town = t; p.born = day() - age * 120 - 60; p.status = "res"; return p; };'
  + 'const win = () => { S.combat.enemies.forEach((e) => { if (e.id === "townsman" || !D.ENEMIES[e.id].law) G._debug.killEnemy(e); }); S.combat.enemies.forEach((e) => (e.hp = 0)); G._debug.victory(); G.lootDone(); };'
  + 'const pick = (k) => { G.eventChoose(k); return S.event; };'
  + 'const kLog = () => S.karma.log.map((x) => x.id + ":" + x.dk).join(",");'
  + 'const give = (k, n) => K.addItem({ k, n: n || 1 }); const drug = (n) => K.addItem(BK.drug("r_mh", n || 3));'
  + 'const keys = () => (S.event && S.event.dyn ? S.event.dyn.opts.map((o) => o.k) : []);'
  + 'G._debug.calmWx(true); G._debug.forceWeather("clear"); G._debug.dyn(false);';
const ev = (page, body) => page.evaluate('(() => {' + PRE + body + '})()');

(async () => {
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const consoleErrors = [];
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  page.on('pageerror', (e) => consoleErrors.push(String(e)));
  await page.goto(base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&fx=0&walk=0');
  await page.waitForSelector('[data-testid=town]');

  // ================= 資料登記 =================
  const a0 = await ev(page, `const B = D.ENEMIES.bandit, E = D.ENEMIES.townsman, A = D.NPC.ACT;
    return { hd: !!HD, acts: ['rob', 'assault', 'kill', 'knockout', 'kidnap', 'extort', 'traffic'].map((a) => N.actCls(a)).join(), bad: N.checkActs().length,
      en: [E.name, E.hp === Math.round(B.hp * 0.6), E.dmg.join() === B.dmg.map((x) => Math.round(x * 0.6)).join(), E.silver === undefined].join(),
      items: [D.ITEMS.sack.wt, D.ITEMS.sack.stack, D.ITEMS.sack_person.wt, D.ITEMS.sack_person.type].join(), price: D.PRICES.huiyao.sack,
      shelf: ['heitan_0', 'houxiang_0'].map((b) => D.BUILDINGS[b].stock[0].join()).concat([D.BUILDINGS.yz_peddler.fixed[0].join()]).join('|'),
      law: [JSON.stringify(D.LAW.CHARGES.abduct), D.LAW.DEEDS.kidnap.base, D.LAW.DEEDS.kidnap.heavy, D.LAW_STR.charge.abduct].join('|'),
      evs: D.NPC.EVS.includes('taken') && D.NPC.EVS.includes('returned'), yh: Object.keys(D.BUILDINGS).filter((b) => D.BUILDINGS[b].handLoose).join() };`);
  check('[載入] 動作類別：搶、打、殺 normal；迷昏、綁、勒贖、販人 adult；NEVER_CARE 不衝突', a0.hd && a0.acts === 'normal,normal,normal,adult,adult,adult,adult' && a0.bad === 0, a0);
  check('[載入] 「鎮民」＝劫匪數值 ×0.6、不掉錢', a0.en === '鎮民,true,true,true', a0.en);
  check('[載入] 麻布袋重 1 疊 3、3 兩；麻布袋（有人）重 50、不能賣；黑攤、鬼市、驛站行商上架', a0.items === '1,3,50,quest' && a0.price === 3 && a0.shelf === 'sack,3,3|sack,3,3|sack,3,3', a0);
  check('[載入] 擄人：王法 +25、軍規 +15、重罪；kidnap −15、計入重罪債；世間誌 taken、returned；牙行註冊收散人', a0.law === '{"wang":25,"jun":15,"felony":true,"spread":true}|15|true|擄人' && a0.evs && a0.yh === 'houxiang_1', a0);

  // ================= 街上：名單與年齡 =================
  const a1 = await ev(page, `reset(); noon(); at('huiyao');
    const k15 = mk('huiyao', 15), y17 = mk('huiyao', 17), ad = mk('huiyao', 30); S.world.np.scene.pids.push(k15.pid, y17.pid, ad.pid);
    const st = HD.streetList('rob'), sk = HD.streetList('knockout');
    const scanR = N.scanList('rob', () => HD.streetList('rob'), 50), scanK = N.scanList('knockout', () => HD.streetList('knockout'), 50), scanB = N.scanList('kidnap', () => HD.streetList('kidnap'), 50);
    // redoA1-6：原本的孩童位（乞兒）拿掉了；改成把老礦工那個街頭位的人暫時改成 15 歲（孩子坐街頭位），看對話框有沒有下手鈕，量完改回
    const kidH = N.holderOf('np_miner'), born0 = kidH.born; kidH.born = day() - 15 * 120 - 60; const kidTier = N.ageTier(kidH); const bone = mk('other', 40); bone.seat = 'seat_sg_bone'; // 劇情固定職位（fixed）
    // UI-D：點人開圖示環；「下手」層的攻擊鈕：孩子按不了，成人可按
    S.street = 'np_miner'; K.commit(); window.SHL_TALK.act('lv:hand'); const begBtn = !!document.querySelector('[data-testid=ring-atk]:not(.off)'); window.SHL_TALK.act('close'); kidH.born = born0;
    S.street = 'np_miner'; K.commit(); window.SHL_TALK.act('lv:hand'); const minerBtn = !!document.querySelector('[data-testid=ring-atk]:not(.off)'); window.SHL_TALK.act('close'); S.street = null;
    window.__p = { k15: k15.pid, y17: y17.pid, ad: ad.pid };
    return { rob: [st.includes(k15.pid), st.includes(y17.pid), st.includes(ad.pid)].join(), ko: [sk.includes(k15.pid), sk.includes(y17.pid), sk.includes(ad.pid)].join(),
      scan: [scanR.ok, scanR.kids, scanK.ok, scanK.youth, scanB.ok].join(), kid: kidTier, begBtn, noBeggar: D.NPCS.np_aman === undefined && !N.holderOf('np_aman'), minerBtn, bone: [HD.pick('rob', [bone.pid]).length, HD.pick('kill', [bone.pid]).length, N.holderOf('np_bone')].join() + (bone.seat = null, '') };`); // UI-D：街上的「對路人下手」鈕拿掉（SPEC-UI-D；改成點人→下手）
  check('[街上] 名單（搶）：15 歲不在、17 歲在（16 歲以上可搶）；迷昏名單 15、17 歲都不在', a1.rob === 'false,true,true' && a1.ko === 'false,false,true', a1);
  check('[街上] scanList：搶的名單孩童 0；迷昏、綁的名單孩童 0、16–17 歲 0', a1.scan === 'true,0,true,0,true', a1.scan);
  check('[街上] 街頭位坐的是孩子（老礦工位暫改 15 歲）時對話框沒有下手鈕；成年街頭角色有；沒有乞兒', a1.kid === 'child' && !a1.begBtn && a1.minerBtn && a1.noBeggar, a1);
  check('[硬性] 劇情固定人物（撿骨師）不在任何下手名單', a1.bone === '0,0,', a1.bone);
  if (WANT_SHOTS) { await ev(page, `S.street = 'np_miner'; K.commit(); return 1;`); await shot(page, 'devhand-01-street.png'); await ev(page, `S.street = null; K.commit(); return 1;`); }

  // ================= 選單：17 歲沒有任何 adult 類選項 =================
  const a2 = await ev(page, `const { y17, ad, k15 } = window.__p; drug(2); give('sack', 2);
    HD.hit(y17, 'street'); const m17 = keys(); S.event = null; HD.hit(ad, 'street'); const mAd = keys(); S.event = null;
    const kid = HD.hit(k15, 'street');
    const e = { pid: y17, where: 'street', loc: 'huiyao', victim: ['innocent'], down: 'drug' }; const d17 = HD.downMenu(e).map((o) => o.k), dAd = HD.downMenu(Object.assign({}, e, { pid: ad })).map((o) => o.k);
    const f17 = HD.downMenu(Object.assign({}, e, { down: 'fight' })).map((o) => o.k);
    return { m17: m17.join(), mAd: mAd.join(), kid, d17: d17.join(), dAd: dAd.join(), f17: f17.join() };`);
  check('[選單] 17 歲：威嚇、動手，沒有下藥；成人多一個下藥；孩童打不開', a2.m17 === 'threat,fight,leave' && a2.mAd === 'threat,fight,drug,leave' && a2.kid === false, a2);
  check('[選單] 打倒後：17 歲沒有打昏、沒有裝袋；成人迷昏後可以裝袋', a2.d17 === 'search,kill,walk' && a2.f17 === 'search,kill,walk' && a2.dAd === 'search,bag,kill,walk', a2);

  // ================= 威嚇 =================
  const a3 = await ev(page, `reset(); noon(); at('huiyao'); S.attr.kou = 40; const p = mk('huiyao', 30); S.world.np.scene.pids.push(p.pid);
    const s0 = S.silver; HD.hit(p.pid, 'street'); pick('threat'); const r = S.event.result;
    return { got: S.silver - s0, r, k: kLog(), chou: N.rel(p).chou, busy: HD.streetList('rob').includes(p.pid) };`);
  check('[6.3 搶] 威嚇成功：2–10 兩、劫道（中惡）、他記仇', a3.got >= 2 && a3.got <= 10 && /^rob:-8/.test(a3.k) && a3.chou >= 3, a3);

  // ================= 動手：巡邏趕到 =================
  const a4 = await ev(page, `reset(); at('huiyao'); const p = mk('huiyao', 30); const Ge = K.townOf('huiyao').Geff; let dayN = 0, dayP = 0, nightN = 0, nightP = 0, maxE = 0;
    for (let i = 0; i < 300; i++) { const nt = i % 2; S.t = (5 + Math.floor(i / 2)) * 1440 + (nt ? 22 : 11) * 60; S.combat = null; S.event = null; S.scene = 'town';
      HD.hit(p.pid, 'street'); pick('fight'); const n = S.combat.enemies.filter((e) => e.id === 'patrol').length; maxE = Math.max(maxE, n);
      if (nt) { nightN++; if (n) nightP++; } else { dayN++; if (n) dayP++; } S.combat = null; }
    S.event = null; at('huiyao');
    return { Ge, day: dayP / dayN, night: nightP / nightN, maxE, want: Math.min(2, Ge + 1) };`);
  const pd = Math.min(1, 0.3 * a4.Ge);
  check('[6.3 巡邏] 城裡動手：白天 0.3 × Geff 引來 min(2, Geff+1) 名巡邏兵，黑夜減半', Math.abs(a4.day - pd) < 0.12 && Math.abs(a4.night - pd / 2) < 0.12 && a4.maxE === a4.want, a4);

  // ================= 動手 → 打倒 → 搜身（打傷） =================
  const a5 = await ev(page, `reset(); noon(); at('huiyao'); const p = mk('huiyao', 30); S.world.np.scene.pids.push(p.pid); let tries = 0;
    do { S.t += 60; S.event = null; S.combat = null; S.scene = 'town'; HD.hit(p.pid, 'street'); pick('fight'); tries++; } while (S.combat.enemies.length > 1 && tries < 30);
    win(); const o = keys(); const s0 = S.silver; pick('search');
    return { o: o.join(), got: S.silver - s0, k: kLog(), chou: N.rel(p).chou, hurt: !HD.streetList('rob').includes(p.pid), scene: S.scene };`);
  check('[6.3 打傷] 打倒後可搜身、打昏、殺；搜身記傷人（中惡）、仇設 6、3 日不出門', a5.o === 'search,knock,kill,walk' && a5.got >= 1 && /assault:-8/.test(a5.k) && a5.chou === 6 && a5.hurt, a5);

  // ================= 殺 =================
  const a6 = await ev(page, `reset(); noon(); at('huiyao'); const p = mk('huiyao', 30); p.met = 1;
    HD.hit(p.pid, 'street'); S.event.seen = true; HD.choose('kill', S.event);
    return { st: P(p.pid) ? P(p.pid).status : 'gone', k: kLog(), chron: S.world.chron.slice(-1)[0] };`);
  check('[6.3 殺] 殺走 npc.kill（世間誌「被殺」）、殺良（重惡）', /^kill_innocent:-50/.test(a6.k) && a6.chron && a6.chron.ev === 'killed', a6);

  // ================= 下藥、裝袋 =================
  const a7 = await ev(page, `reset(); noon(); at('huiyao'); S.attr.shen = 40; drug(3); give('sack', 1); let p, ok = false;
    for (let i = 0; i < 6 && !ok; i++) { p = mk('huiyao', 30); S.event = null; S.scene = 'town'; HD.hit(p.pid, 'street'); const R = D.HAND.DRUG; window.__note = [R.hi, R.a + R.kShen * (K.attrVal('shen') - 10) >= R.hi].join(); /* UI-D：選項不再寫成功率，改直接算 */ pick('drug'); ok = keys().includes('bag'); }
    const knew = S.event.knew; S.event.seen = true; pick('bag'); const x = HD.X(), c = x.carry[0];
    return { note: window.__note, carry: x.carry.length, pid: c && c.pid === p.pid, wake: c ? (c.wake - S.t) / 60 : null, st: P(p.pid).status, item: G.countItem('sack_person'), sack: G.countItem('sack'),
      k: kLog(), heavy: S.karma.heavy, chron: S.world.chron.slice(-1)[0].ev, wt: G.itemWt(S.pack.find((it) => it && it.k === 'sack_person')) };`);
  check('[6.4.2 下藥] 身法 40 時成功率封頂 90%', a7.note === '0.9,true', a7.note);
  check('[6.4.3 裝袋] 行囊多一格麻布袋（有人）重 50、用掉一個麻布袋；人 missing、世間誌 taken；4 小時後醒', a7.carry === 1 && a7.pid && a7.st === 'missing' && a7.item === 1 && a7.sack === 0 && a7.wt === 50 && a7.chron === 'taken' && a7.wake === 4, a7);
  check('[6.4.6 擄人] kidnap 有人看見 −15、計入重罪債', /kidnap:-15/.test(a7.k) && a7.heavy >= 15, a7);

  // ================= 城門搜出 =================
  const a8 = await ev(page, `const pid = HD.X().carry[0].pid; at('chakou'); S.wanted = {}; at('huiyao');
    const e = S.event; return { law: e && e.law, ch: e && e.charges.map((c) => c.id).join(), opts: e ? e.dyn.opts.map((o) => o.k).join() : '', st: P(pid).status, carry: HD.X().carry.length, item: G.countItem('sack_person'), chron: S.world.chron.slice(-1)[0].ev };`);
  check('[6.4.3 城門] 扛人進王法城門一定被搜出：罪是擄人、不能賄賂；人放回（returned）', a8.law === 'check' && a8.ch === 'abduct' && !/c_bribe/.test(a8.opts) && a8.st === 'res' && a8.carry === 0 && a8.item === 0 && a8.chron === 'returned', a8);
  const a8b = await ev(page, `G.eventChoose('c_accept'); return { w: S.wanted.wang && S.wanted.wang.w, felony: S.wanted.wang && S.wanted.wang.felony };`);
  check('[6.4.6 擄人] 認罪後王法 +25、重罪', a8b.w >= 25 && a8b.felony, a8b);

  // 共用：在野外扛一個成人（打昏 2 小時）
  const carry = `const carryOne = (age, kin) => { const p = mk('huiyao', age || 30); if (kin === true) p.kin = mk('huiyao', 50).pid; give('sack', 1); HD.take(p, { down: 'knock', knew: true, seen: false, loc: S.loc }); HD.X().lastLoc = S.loc; const c = HD.capOf(p.pid); if (kin !== 'wake') c.wake = S.t + 5000 * 60; K.commit(); return p; };`;

  // ================= 醒、補藥、掙脫 =================
  const a9 = await ev(page, carry + `reset(); noon(); at('chakou'); const p = carryOne(30, 'wake'); const c = HD.X().carry[0]; drug(4);
    const w0 = (c.wake - S.t) / 60; const d1 = HD.dose(c), d2 = HD.dose(c), d3 = HD.dose(c), d4 = HD.dose(c); const w1 = (c.wake - S.t) / 60;
    c.wake = S.t; c.doses = []; let h = 0; while (HD.X().carry.length && h < 80) { G._debug.passTime(1); keep(); K.commit(); h++; }
    return { w0, doses: [d1, d2, d3, d4].join(), w1, h, st: P(p.pid).status, w: S.wanted.wang && S.wanted.wang.w, chou: N.rel(p).chou };`);
  check('[6.4.3 醒] 打昏 2 小時；24 小時內最多補 3 份（每份 +4 小時）', a9.w0 === 2 && a9.doses === 'true,true,true,false' && a9.w1 === 14, a9);
  check('[6.4.3 掙脫] 醒著被扛每小時 0.2 掙脫：他逃回家、認得你（仇 6、回家就報官擄人）', a9.h < 80 && a9.st === 'res' && a9.chou === 6 && a9.w >= 25, a9);

  // ================= 拖出行囊＝放走 =================
  const a10 = await ev(page, carry + `reset(); noon(); at('chakou'); const p = carryOne(); const i = S.pack.findIndex((it) => it && it.k === 'sack_person'); G.drag('pack:' + i, 'ground'); K.commit();
    return { carry: HD.X().carry.length, st: P(p.pid).status, chou: N.rel(p).chou, ground: S.ground.items.filter((it) => it && it.k === 'sack_person').length, hurt: HD.X().hurt[p.pid] - day() };`);
  check('[6.4.5 放走] 麻布袋拖出行囊＝放走：人回家、仇 +3（不是 6）、3 日不出門', a10.carry === 0 && a10.st === 'res' && a10.chou === 3 && a10.ground === 0 && a10.hurt === 3, a10);

  // ================= 關在露宿點 =================
  const a11 = await ev(page, carry + `reset(); noon(); at('chakou'); const p = carryOne(); HD.capMenu(p.pid); const o = keys(); pick('c_put'); const held = HD.X().held.length, item = G.countItem('sack_person'); G.eventDone();
    at('huiyao'); return { o: o.join(), held, item, after: HD.X().held.length, st: P(p.pid).status };`);
  check('[6.4.4 關押] 野外可以放下關著；一離開他就跑', /c_put/.test(a11.o) && a11.held === 1 && a11.item === 0 && a11.after === 0 && a11.st === 'res', a11);

  // ================= 勒贖 =================
  const a12 = await ev(page, carry + `reset(); noon(); at('chakou'); const p = carryOne(30, true); const f0 = window.SHL_FAVOR ? window.SHL_FAVOR.of('huiyao') : 0; const d0 = day();
    HD.capMenu(p.pid); pick('c_ransom'); const asks = keys().join(); pick('ask:1'); const r = HD.X().ransom[0]; const f1 = window.SHL_FAVOR ? window.SHL_FAVOR.of('huiyao') : 0; G.eventDone();
    r.rep = false; nightT(r.day); K.commit(); const btn = !!document.querySelector('[data-testid=hand-wait]'); const s0 = S.silver; HD.payRansom();
    return { asks, n: r.n, at: r.at, d: r.day, d0, fav: f1 - f0, btn, got: S.silver - s0, st: P(p.pid).status, kin: N.rel(p.kin).chou };`);
  check('[6.4.7 勒贖、FIX9 九 3] 居民開價 20／30／40；當天黑夜在岔口交錢（中午開價、當晚 22:00 交得到）；親屬知道：那鎮好感 −10', a12.asks === 'ask:0,ask:1,ask:2,back' && a12.d === a12.d0 && a12.n === 30 && a12.at === 'chakou' && a12.fav <= -10 + 1e-9, a12);
  check('[6.4.7 交錢] 沒報官：拿到錢、人放回；親屬記仇', a12.btn && a12.got === 30 && a12.st === 'res' && a12.kin >= 6, a12);
  const a12b = await ev(page, carry + `reset(); noon(); at('chakou'); const p = carryOne(30, true); HD.capMenu(p.pid); pick('c_ransom'); pick('ask:2'); G.eventDone(); const r = HD.X().ransom[0];
    r.rep = true; nightT(r.day); K.commit(); HD.payRansom(); const en = S.combat ? S.combat.enemies.map((e) => e.id).join() : ''; S.combat = null; at('chakou');
    const late = (() => { const q = carryOne(30, true); HD.capMenu(q.pid); pick('c_ransom'); pick('ask:0'); G.eventDone(); S.t += 3 * 1440; K.commit(); return HD.X().ransom.length; })();
    return { en, carry: HD.X().carry.some((c) => c.pid === p.pid), late };`);
  check('[6.4.7 報官] 報了官：交錢點埋伏巡邏兵 ×2、錢拿不到；過了時間口信作廢', a12b.en === 'patrol,patrol' && a12b.carry && a12b.late === 0, a12b);

  // ================= 殺被縛的人 =================
  const a13 = await ev(page, carry + `reset(); noon(); at('chakou'); const p = carryOne(); HD.capMenu(p.pid); pick('c_kill'); const e = S.karma.log.slice(-1)[0]; return { id: e.id, dk: e.dk, seen: e.seen, st: P(p.pid) ? P(p.pid).status : 'gone' };`);
  check('[6.4.5 殺] 被縛的人是弱者（T 2.0）：殺良 −100（沒人看見減半）', a13.id === 'kill_innocent' && a13.dk === (a13.seen ? -100 : -50) && a13.st === 'dead', a13);

  // ================= 後巷、牙行收散人 =================
  const a14 = await ev(page, carry + `reset(); nightT(); at('chakou'); const p = carryOne(); at('houxiang'); const H = S.hostility.black; G.setTab('houxiang_1'); window.SHL_BP.go('dark'); K.commit(); // UI-D：收散人在「暗處」子頁
    const btn = !!document.querySelector('[data-testid=hand-loose-' + p.pid + ']'); const s0 = S.silver; HD.sellLoose(p.pid);
    return { H, btn, got: S.silver - s0, sold: S.renlu && S.renlu.sold, k: kLog(), st: P(p.pid).status, carry: HD.X().carry.length, book: HD.X().sold.length,
      log: S.log.slice(-1)[0].text };`);
  check('[6.4.3 後巷] 黑水看見你扛人：追殺值 +10', a14.H === 10, a14.H);
  check('[6.4.5 牙行] 收散人：照買主付 15／19／22／20 兩；碰過人口 renlu.sold +1；把風 −20、押送 −5；人 missing、只記帳', a14.btn && [15, 19, 22, 20].includes(a14.got) && a14.sold === 1 && /renlu_enter:-20/.test(a14.k) && /renlu_order:-5/.test(a14.k) && a14.st === 'missing' && a14.carry === 0 && a14.book === 1 && /帳上記了一筆/.test(a14.log), a14);

  // ================= adult 名單掃描：處置選單、牙行、世界綁票 =================
  const a15 = await ev(page, `reset(); noon(); at('chakou'); const y = mk('huiyao', 17), k = mk('huiyao', 15), a = mk('huiyao', 30); a.kin = mk('huiyao', 50).pid; y.kin = a.kin;
    const x = HD.X(); [y, a].forEach((p) => x.carry.push({ pid: p.pid, t0: S.t, wake: S.t + 600, doses: [], knew: false, seat: false, last: S.t })); give('sack_person', 2);
    HD.capMenu(y.pid); const oy = keys().join(); S.event = null; HD.capMenu(a.pid); const oa = keys().join(); S.event = null;
    const loose = [HD.looseOk(x.carry[0]), HD.looseOk(x.carry[1])].join();
    const gen = (act) => () => x.carry.map((c) => c.pid).filter((pid) => (act === 'traffic' ? HD.looseOk(HD.capOf(pid)) : HD.pick(act, [pid]).length || N.canTarget(act, P(pid)).ok));
    const sLoose = N.scanList('traffic', gen('traffic'), 20), sExt = N.scanList('extort', () => x.carry.map((c) => c.pid).filter((pid) => N.canTarget('extort', P(pid)).ok), 20);
    x.carry = []; S.pack = S.pack.map(() => null);
    // 世界綁票：灰窯放一個 15 歲、一個 17 歲的居民進候選，1,000 次都抽不到
    const pool = HD.poolList('kidnap', 'huiyao'); const inPool = [pool.includes(k.pid), pool.includes(y.pid)].join();
    const sSn = N.scanList('kidnap', () => [HD.poolPick('kidnap', 'huiyao', 'scan')], 1000);
    return { oy, oa, loose, sLoose: [sLoose.ok, sLoose.people].join(), sExt: [sExt.ok, sExt.people].join(), inPool, sSn: [sSn.ok, sSn.kids, sSn.youth, sSn.people].join() };`);
  check('[處置] 17 歲：沒有勒贖；成人有勒贖', !/c_ransom/.test(a15.oy) && /c_ransom/.test(a15.oa), a15);
  check('[牙行] 17 歲牙行不收；scanList（販人、勒贖）16–17 歲 0', a15.loose === 'false,true' && a15.sLoose === 'true,20' && a15.sExt === 'true,20', a15);
  check('[世界綁票] 候選裡放 15、17 歲：名單上沒有；scanList 1,000 次孩童 0、16–17 歲 0', a15.inPool === 'false,false' && /^true,0,0,1000$/.test(a15.sSn), a15.sSn + ' ' + a15.inPool);

  // ================= 路上：埋伏抽到行人 30% 換成具名路人 =================
  const a16 = await ev(page, `reset(); noon(); const loc = Object.keys(BK.AMB).find((id) => BK.AMB[id].road); at(loc);
    const k = mk('huiyao', 15), y = mk('yizhan', 15);
    let hits = 0, n = 0; for (let i = 0; i < 400; i++) { S.t += 7; S.event = null; S.scene = 'wild'; n++; if (HD.road(loc)) hits++; }
    const scan = N.scanList('rob', () => [HD.poolPick('rob', 'huiyao', 'roadscan')], 1000);
    // black.js 的劫道：同一個 S.rng 起點，掛 DEV-HAND 與不掛，ambush 之後 S.rng 相同
    S.event = null; S.scene = 'wild'; noon(); const r0 = S.rng, t0 = S.t; BK.ambush(); const r1 = S.rng, w1 = S.event && S.event.ext;
    S.event = null; S.scene = 'wild'; S.rng = r0; S.t = t0; const keepRoad = HD.road; window.SHL_HAND.road = () => false; BK.ambush(); const r2 = S.rng; window.SHL_HAND.road = keepRoad;
    return { rate: hits / n, scan: [scan.ok, scan.kids].join(), same: r1 === r2, w1 };`);
  check('[6.2 路上] 埋伏抽到行人時約 30% 換成具名路人（世界擲骰）', Math.abs(a16.rate - 0.3) < 0.07, a16.rate);
  check('[6.2 路上] 不多吃 S.rng：掛不掛這一包，埋伏後 S.rng 相同', a16.same, a16);
  check('[6.2 路上] scanList 1,000 次：具名路人孩童 0', a16.scan === 'true,0', a16.scan);

  // ================= 聚落：黑夜才有下手鈕 =================
  const a17 = await ev(page, `reset(); const loc = Object.keys(window.SHL_SITES.INFO).find((id) => window.SHL_SITES.INFO[id].pt === 'GD-12'); noon(); at(loc);
    const dayBtn = !!document.querySelector('[data-testid=hand-camp]'); nightT(); K.commit(); const nightBtn = !!document.querySelector('[data-testid=hand-camp]');
    HD.uiAct('camp'); const e = S.event; const w = e && e.where; const pid = e && e.pid;
    const scan = N.scanList('rob', () => [HD.poolPick('rob', 'other', 'campscan')], 1000);
    return { dayBtn, nightBtn, w, tier: pid !== undefined ? N.ageTier(pid) : null, scan: [scan.ok, scan.kids].join() };`);
  check('[6.2 聚落] 白天沒有、黑夜才有下手鈕；對象 16 歲以上；scanList 孩童 0', !a17.dayBtn && a17.nightBtn && a17.w === 'camp' && a17.tier !== 'child' && a17.scan === 'true,0', a17);
  if (WANT_SHOTS) await shot(page, 'devhand-02-camp-event.png');

  // ================= 世界綁票與救人委託 =================
  const a18 = await ev(page, `reset(); noon(); at('huiyao'); S.world.region.B = 45; let pid = null, d = 0;
    for (d = 10; d < 2000 && pid === null; d += 10) pid = HD.snatchRoll(d);
    const q = S.quests.find((x) => x.kind === 'rescue'); const p = P(pid);
    at('huiyao'); G.setTab('hy_board'); K.commit(); window.SHL_BP.go('quest'); /* UI-D：鎮衙沒掌櫃、還有說話／行會／地方／官府，先出小面板，照點委託榜那張卡 */ const onBoard = !!document.querySelector('[data-testid=board-' + q.id + '], [data-v="' + q.id + '"]'); G.questAct(q.id); const taken = q.status; at(q.node); K.commit(); const btn = !!document.querySelector('[data-testid=hand-rescue]'); HD.goRescue(); const en = S.combat.enemies.map((e) => e.id).join();
    const k0 = S.karma.k; win(); const st = P(pid).status; at('huiyao'); G.setTab('hy_board'); const s0 = S.silver; G.questAct(q.id); const paid = S.silver - s0;
    return { d, age: N.ageOf(p), en, btn, st, q: q.status, onBoard, taken, paid, dk: S.karma.k - k0, k: kLog(), where: q.where, reward: q.reward };`);
  check('[6.6 世界綁票] 匪勢 ≥ 40、每 10 日 0.3：綁一個 18 歲以上的居民，委託板貼救人委託（15 兩）', a18.age >= 18 && a18.reward === 15 && /綁匪/.test(a18.where), a18);
  check('[6.6 救人] 到關押處打綁匪 ×2：人回家、回委託板交付拿賞、救回被擄的人（重善）', a18.btn && a18.en === 'bandit,bandit' && a18.st === 'res' && a18.onBoard && a18.taken === 'active' && a18.q === 'claimed' && a18.paid >= 15 && /rescue_captive/.test(a18.k) && a18.dk > 0, a18);
  const a18b = await ev(page, `S.world.region.B = 30; return { none: [10, 20, 30, 40, 50, 60, 70, 80, 90, 100].map((d) => HD.snatchRoll(d)).every((x) => x === null) };`);
  check('[6.6 世界綁票] 匪勢 < 40 不綁人', a18b.none, a18b);

  // ================= 夜裡上門的兩個選項（給 DEV-NPC-B2 的函式） =================
  const a19 = await ev(page, `reset(); nightT(); at('huiyao'); const p = N.holderOf('np_miner'); const s0 = S.silver; const r = HD.door('till', p.pid, { seen: false }); const got = S.silver - s0;
    const k = mk('huiyao', 15), y = mk('huiyao', 17); const kidT = HD.door('till', k.pid, {}), y17 = HD.door('drug', y.pid, {}); const ad = mk('huiyao', 30); drug(1); const opened = HD.door('drug', ad.pid, {});
    return { got, n: r && r.n, kidT, y17, opened, o: keys().join() };`);
  check('[夜裡上門] door("till")：10–30 兩；孩童不行；door("drug")：17 歲不行、成人只給下藥', a19.got >= 10 && a19.got <= 30 && a19.kidT === false && a19.y17 === false && a19.opened && a19.o === 'drug,leave', a19);

  // ================= 硬性：文字 =================
  const src = fs.readFileSync(path.join(ROOT, 'js/hand_data.js'), 'utf8') + fs.readFileSync(path.join(ROOT, 'js/hand.js'), 'utf8');
  check('[驗收 25] 文字：沒有性、凌虐、折磨；迷藥不連到九尾樓或留宿；人不當獎品（不進戰利品、委託報酬）', !/[性淫裸]|凌虐|折磨|留宿|九尾/.test(src.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '').replace(/qinglou/g, '')), '');

  check('console 0 error', consoleErrors.length === 0, consoleErrors.slice(0, 5));
  await browser.close(); srv.close();
  const pass = results.filter((r) => r.ok).length;
  console.log('\n結果：' + pass + '/' + results.length + ' PASS' + (pass === results.length ? '' : '，' + (results.length - pass) + ' FAIL'));
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
