/* 《山海錄》DEV-SEASON-2 作息、節慶與棉襖 — 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devseason2.js [--shots]
 *   --shots  另存 1280×720 實機截圖至 docs/evidence/shots-devseason2-1130/（可用環境變數 SHOTS_DIR 覆寫）
 * 依據：docs/specs/SPEC-SEASON.md 第 10 節屬於 DEV-SEASON-2 的第 6、7、9 條，加上 7.2 預告、7.4 冬季老人死亡倍率、3.1 COLD_OFFSET、10 讀檔與不吃 S.rng、11 截圖。
 * 另開一支（不擴充 tests/e2e-devseason.js）：第一包那支驗的是表、產出、市價，這一包的作息與節慶要跑過一整年的日期，分開比較好讀，也不動第一包的擲骰。
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serve, ROOT } = require('./lib-serve');

const SHOTS = process.env.SHOTS_DIR ? path.resolve(ROOT, process.env.SHOTS_DIR) : path.join(ROOT, 'docs/evidence/shots-devseason2-1130');
const WANT_SHOTS = process.argv.includes('--shots');
const SEED = 20261130;
const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}
async function shot(page, name) {
  if (!WANT_SHOTS) return;
  await page.waitForTimeout(150);
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: path.join(SHOTS, name), clip: { x: 0, y: 0, width: 1280, height: 720 } });
  console.log('SHOT  ' + path.relative(ROOT, path.join(SHOTS, name)));
}

const PRE = 'const G = window.SHL, D = window.SHL_DATA, K = G._k, SE = window.SHL_SEASON, SF = window.SHL_SEASON_FEST, DY = window.SHL_DYN, TM = window.SHL_TIME, N = window.SHL_NPC; let S = G.state;'
  + 'const T = (s, d, m) => (s * 30 + d - 1) * 1440 + (m === undefined ? 600 : m);' // s ≥ 4 是第二年
  + 'const fresh = () => { S.combat = null; S.event = null; S.overlay = null; S.hp = G.maxHp(); S.food = 80; S.fat = 0; S.cold = 0; S.dead = null; S.world.tide = null; S.street = null; S.say = null; };'
  + 'const town = (loc, bid, t) => { fresh(); S.t = t; S.loc = loc; S.scene = "town"; S.townTab = null; G.setTab(bid || null); };'
  + 'const acts = (bid) => DY.bldList(bid).filter((a) => !/^wq_/.test(a.k)).map((a) => a.k + (a.off ? "(off)" : "")).join();' // DEV-WILD-c：分店的本地委託（wq_）不算在這支測試裡
  + 'const run = (bid, k) => { const a = DY.bldList(bid).find((x) => x.k === k); return a && !a.off ? a.run() : null; };'
  + 'const give = (k, n) => { S.pack = S.pack.map((x) => (x && x.k === k ? null : x)); if (n) K.addItem({ k, n }); };'
  + 'const roll = (t) => { fresh(); S.t = t - 60; G._debug.passTime(2); };'; // 跨過午夜（日結、補貨）
const ev = (page, body) => page.evaluate('(() => {' + PRE + body + '})()');

(async () => {
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch();
  const errs = [];
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } }); require('./lib-bp').patch(page); // DEV-UI2-f：沒有 bp=flat 了，點建築裡的鈕之前先走到它所在的子頁
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&fx=0&walk=0'); await page.waitForSelector('[data-testid=town]');
  await ev(page, `G._debug.calmWx(true); G._debug.forceWeather('clear'); S.silver = 5000; S.pack = S.pack.concat(new Array(10).fill(null)); return true;`);

  // ================= 驗收 6：作息 =================
  const a6 = await ev(page, `const o = (b, t) => G.isOpen(b, t);
    return { w0730: o('hy_market', T(3, 10, 450)), w0800: o('hy_market', T(3, 10, 480)), w2000: o('hy_market', T(3, 10, 1200)), s0730: o('hy_market', T(0, 10, 450)),
      wTea0530: o('yz_tea', T(3, 10, 330)), wTea0600: o('yz_tea', T(3, 10, 360)), wBoard0800: o('hy_board', T(3, 10, 480)), wInn0600: o('hy_inn', T(3, 10, 360)),
      black: [o('houxiang_0', T(3, 10, 1380)), o('shoupai_0', T(3, 10, 450))].every(Boolean),
      next: G.nextOpen('hy_market', T(3, 10, 400)) - T(3, 10, 0) };`);
  check('[驗收 6] 冬天 07:30 天星分號關、08:00 開、20:00 關；春天 07:30 開', !a6.w0730 && a6.w0800 && !a6.w2000 && a6.s0730, a6);
  check('[7.1] 冬天茶攤 06:00 才開（05:30 關）；鎮衙照 08:00；客棧 24 小時；黑市不管；冬天清晨等開門等到 08:00', !a6.wTea0530 && a6.wTea0600 && a6.wBoard0800 && a6.wInn0600 && a6.black && a6.next === 480, a6);
  await ev(page, `town('huiyao', 'hy_market', T(3, 10, 450)); K.commit(); return true;`);
  const a6s = await page.evaluate(() => { const e = document.querySelector('[data-testid=shop-shut]'); return e && e.textContent; });
  check('[驗收 6] 冬天 07:30 進天星分號：標頭寫「打烊・08:00 開門」', /08:00/.test(a6s || ''), a6s);
  await shot(page, 'devseason2-01-winter-0730-shut.png');
  const a6b = await ev(page, `const o = (b, t) => G.isOpen(b, t);
    return { kiln: o('hy_smith', T(3, 5, 600)), kilnEve: o('hy_smith', T(3, 5, 1190)), after: o('hy_smith', T(3, 6, 600)), market: o('hy_market', T(3, 5, 600)), dySmith: o('dy_smith', T(3, 5, 600)) };`);
  check('[驗收 6] 窯神祭（冬 5 日）石記鐵鋪整天關，其他店照開；隔天照開', !a6b.kiln && !a6b.kilnEve && a6b.after && a6b.market && a6b.dySmith, a6b);
  const a6c = await ev(page, `const L = ['hy_market', 'hy_apoth', 'hy_smith', 'hy_leather', 'hy_board', 'dy_market', 'dy_apoth', 'dy_smith', 'dy_board', 'yz_tea', 'yz_peddler', 'px_quarter', 'px_board', 'liepeng_0'], K2 = ['hy_inn', 'dy_inn', 'px_medic', 'hy_shrine', 'dy_tower'];
    const at = (t) => ({ shut: L.filter((b) => D.BUILDINGS[b] && G.isOpen(b, t)), open: K2.filter((b) => !G.isOpen(b, t)) });
    return { eve: at(T(3, 30, 1080)), s1: at(T(4, 1, 600)), s1late: at(T(4, 1, 1190)), before: G.isOpen('hy_market', T(3, 30, 960)), s2: G.isOpen('hy_market', T(4, 2, 600)), y0: G.isOpen('hy_market', T(0, 1, 600)), zx: D.BUILDINGS.zx_market ? G.isOpen('zx_market', T(4, 1, 600)) : true };`);
  check('[驗收 6] 歲除（冬 30 日 17:00）到春 1 日 24:00：店、藥鋪、鐵鋪、皮匠、鎮衙、茶攤、驛站行商、地點小攤都關；客棧、傷兵帳、神廟、關樓照開',
    !a6c.eve.shut.length && !a6c.eve.open.length && !a6c.s1.shut.length && !a6c.s1.open.length && !a6c.s1late.shut.length && a6c.before && a6c.s2, a6c);
  check('[7.2] 開局那年的春 1 日（前面沒有歲除）照開；第二區（鎮西城）不休', a6c.y0 && a6c.zx, a6c);
  const a6d = await ev(page, `const p0 = N.holderOf('np_ge'); N.kill(p0.pid, { by: 'world', cause: 'old' }); fresh(); S.t = T(0, 1, 600); const r = { vac: N.vacant('np_ge'), open: G.isOpen('dy_inn', S.t) }; return r;`);
  check('[驗收 6] 職位出缺時照樣關（關下酒肆酒保死了，24 小時的店也不開）', a6d.vac && !a6d.open, a6d);
  await page.goto(base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&fx=0&walk=0'); await page.waitForSelector('[data-testid=town]');
  await ev(page, `G._debug.calmWx(true); G._debug.forceWeather('clear'); S.silver = 5000; S.pack = S.pack.concat(new Array(10).fill(null)); return true;`);

  // 街上的人
  const a6e = await ev(page, `const p = (n, t) => SE.present(n, t);
    return { miner: [p('np_miner', T(0, 10, 600)), p('np_miner', T(3, 10, 600)), p('np_miner', T(1, 10, 330)), p('np_miner', T(1, 10, 1080)), p('np_miner', T(1, 10, 1300))],
      recruit: [p('np_recruit', T(1, 10, 600)), p('np_recruit', T(1, 10, 330)), p('np_recruit', T(1, 10, 1080))], wounded: [p('np_wounded', T(1, 10, 600)), p('np_wounded', T(1, 10, 1300))],
      gone: ['np_story', 'np_aman'].filter((n) => n in D.SEASON.STREET), refugee: p('np_refugee', T(1, 10, 1300)), refugeeDawn: p('np_refugee', T(1, 10, 330)), // redoA1-6：說書人、乞兒拿掉了
      newyear: ['np_miner', 'np_recruit', 'np_wounded'].every((n) => p(n, T(3, 30, 1300))), nyAfter: p('np_miner', T(4, 1, 1300)) };`);
  check('[驗收 6] 老礦工：春夏秋白天不在、冬天白天在；清晨、黃昏在，黑夜不在', JSON.stringify(a6e.miner) === '[false,true,true,true,false]', a6e.miner);
  check('[7.3] 新兵白天不在（清晨、黃昏在）；傷兵夜裡回帳；難民全天在（沒列作息的全天都在）；作息表沒有說書人、乞兒', JSON.stringify(a6e.recruit) === '[false,true,true]' && JSON.stringify(a6e.wounded) === '[true,false]' && a6e.gone.length === 0 && a6e.refugee && a6e.refugeeDawn, a6e);
  check('[7.3] 歲除夜（冬 30 日 17:00–24:00）全部在街上；過了那晚照作息', a6e.newyear && !a6e.nyAfter, a6e);
  await ev(page, `town('huiyao', null, T(0, 10, 600)); K.commit(); return true;`);
  const a6f = await page.evaluate(() => ({ miner: !!document.querySelector('[data-testid=npc-np_miner]'), aman: !!document.querySelector('[data-testid=npc-np_aman]'), story: !!document.querySelector('[data-testid=npc-np_story]'), town: !!document.querySelector('[data-testid=town]') }));
  const a6g = await ev(page, `G.streetTalk('np_miner'); const r = S.street; S.street = null; return r;`);
  check('[驗收 6] 春天 10:00 灰窯街上沒有老礦工（平面圖不畫、找不到他說話）；街景照畫、也沒有說書人、乞兒（redoA1-6 拿掉）', !a6f.miner && a6f.town && !a6f.aman && !a6f.story && a6g === null, { a6f, a6g });
  await shot(page, 'devseason2-02-spring-street-no-miner.png');
  await ev(page, `town('huiyao', null, T(3, 10, 600)); K.commit(); return true;`);
  const a6h = await page.evaluate(() => !!document.querySelector('[data-testid=npc-np_miner]'));
  await ev(page, `town('poxiao', null, T(1, 10, 600)); K.commit(); return true;`);
  const a6i = await page.evaluate(() => ({ recruit: !!document.querySelector('[data-testid=npc-np_recruit]'), wounded: !!document.querySelector('[data-testid=npc-np_wounded]') }));
  check('[驗收 6] 冬天 10:00 灰窯街上有老礦工；破曉營白天沒有新兵（傷兵在）', a6h && !a6i.recruit && a6i.wounded, { a6h, a6i });

  // ================= 7.4：冬天老人死亡 ×1.3 =================
  const a74 = await ev(page, `return [SE.npcDeathMul(65, 95, 100), SE.npcDeathMul(59, 95, 100), SE.npcDeathMul(65, 5, 10), SE.npcDeathMul(70, 85, 95)].map((x) => Math.round(x * 1000) / 1000);`);
  check('[7.4] 冬天 60 歲以上死亡倍率 1.3、59 歲 1、春天 1；跨季的日結區間取各日平均（秋 86–90＋冬 91–95 → 1.15）', JSON.stringify(a74) === '[1.3,1,1,1.15]', a74);

  // ================= 驗收 9：棉襖 =================
  const a9 = await ev(page, `const n = (bid) => (S.shops[bid] || []).filter((r) => r.it.k === 'eq' && r.it.eq.base === 'cotton').length;
    roll(T(2, 25, 0)); const before = [n('hy_market'), n('dy_market')];
    roll(T(2, 26, 0)); const on = [n('hy_market'), n('dy_market'), n('hy_smith')]; const row = S.shops.hy_market.find((r) => r.it.k === 'eq' && r.it.eq.base === 'cotton');
    town('huiyao', 'hy_market', T(2, 26, 600)); const price = G.buyPrice(row), plain = row.it.eq.affixes.length === 0 && row.it.eq.rarity === 'white', last = S.shops.hy_market.slice(-2).every((r) => r.it.k === 'eq' && r.it.eq.base === 'cotton');
    roll(T(3, 30, 0)); const w30 = n('hy_market'); roll(T(4, 1, 0)); const after = n('hy_market');
    const B = D.BASES.cotton; return { before, on, price, plain, last, w30, after, base: [B.slot, B.ic, B.warm, B.armor, B.wt, B.val].join() };`);
  check('[驗收 9] 秋 26 日起天星分號、天星關市各上架 2 件棉襖（秋 25 日沒有），排在貨架最後；24 兩、白品沒詞綴；冬 30 日還有，春 1 日下架',
    a9.before.join() === '0,0' && a9.on.join() === '2,2,0' && a9.price === 24 && a9.plain && a9.last && a9.w30 === 2 && a9.after === 0, a9);
  check('[4.4] 棉襖基底：身上、布衣圖示、禦寒 1、甲 3、重 3、估價 20', a9.base === 'chest,c_robe,1,3,3,20', a9.base);
  const a9b = await ev(page, `fresh(); S.loc = 'chakou'; S.scene = 'wild'; S.equip.chest = null; const t = T(3, 10, 120);
    const r0 = G._debug.coldRate('outdoor', t, 'clear', 'chakou'); S.equip.chest = K.newEq('cotton', 'white').eq; const r1 = G._debug.coldRate('outdoor', t, 'clear', 'chakou');
    const sell = G.sellPrice({ k: 'eq', eq: S.equip.chest }); S.equip.chest = null; return { r0, r1 };`);
  check('[驗收 9] 穿上棉襖：冬晴黑夜野外寒意每小時 5 → 4', a9b.r0 === 5 && a9b.r1 === 4, a9b);
  await ev(page, `town('huiyao', 'hy_market', T(2, 26, 600)); roll(T(2, 26, 0)); town('huiyao', 'hy_market', T(2, 26, 600)); K.commit(); return true;`);
  await shot(page, 'devseason2-03-cotton-on-shelf.png');

  // ================= 3.1 COLD_OFFSET：分區預設 =================
  const a31 = await ev(page, `fresh(); const t = T(3, 10, 120), r = () => [G._debug.coldRate('outdoor', t, 'clear', 'qingwu'), G._debug.coldRate('outdoor', t, 'clear', 'chishi')];
    const b = r(); D.SEASON.REGION.yj = { COLD_OFFSET: -1 }; const a = r(); delete D.SEASON.REGION.yj; return { b, a };`);
  check('[3.1] COLD_OFFSET 分區預設：臨時給 yj 寫 −1，青霧藥林冬夜寒意少 1，赤石廢礦（yk）不變；預設 0 時跟原本相同', a31.a[0] === a31.b[0] - 1 && a31.a[1] === a31.b[1], a31);

  // ================= 驗收 7：節慶 =================
  const a7 = await ev(page, `const got = [], h = TM.on('cal.event', (e) => { if (e.stage === 'start') got.push(e.id + '@' + TM.seasonOf(S.t) + '/' + TM.dayOfSeason(S.t) + ' ' + G.fmtClock(S.t)); });
    const want = [[0, 15, 480], [1, 15, 480], [2, 8, 480], [2, 15, 480], [2, 22, 1020], [3, 5, 480], [3, 15, 480], [3, 30, 1020]];
    want.forEach(([s, d, m]) => { fresh(); S.loc = 'huiyao'; S.scene = 'town'; S.t = T(s, d, m - 30); G._debug.passTime(1); }); TM.off('cal.event', h);
    return got.filter((x) => !/cal_/.test(x));`);
  check('[驗收 7] 8 場節慶在 8.1 的日期觸發（十二神祭四季 15 日 08:00、山神祭秋 8、關前祭秋 22 日 17:00、窯神祭冬 5、歲除冬 30 日 17:00）',
    a7.join('|') === ['fest_12_spring@0/15 08:00', 'fest_12_summer@1/15 08:00', 'rit_shanshen@2/8 08:00', 'fest_12_autumn@2/15 08:00', 'rit_guanqian@2/22 17:00', 'rit_kiln@3/5 08:00', 'fest_12_winter@3/15 08:00', 'fest_newyear@3/30 17:00'].join('|'), a7);
  const a7a = await ev(page, `return { fd: D.DYN.FEST_DAY, kiln: JSON.stringify(D.DYN.KILN_RITE), cal: D.CAL_EVENTS.filter((e) => /^fest_12|rit_kiln/.test(e.id)).map((e) => e.dayOfSeason).join() };`);
  check('[8.3] 十二神祭、窯神祭的日期改讀季節表（數字不變：15 日、冬 5 日）', a7a.fd === 15 && a7a.kiln === '{"season":3,"day":5}' && a7a.cal === '15,15,15,15,5', a7a);
  // 每一處行動都先記一份「身上的能力」，最後比對沒有任何神力（屬性、技能、增益）
  const snap0 = await ev(page, `return JSON.stringify({ a: S.attrs, sk: S.skills, fx: (S.medfx || []).map((x) => x.k).filter((k) => k !== 'f_warm') });`);
  // 十二神祭：線香祭前 2 日到祭日 ×1.5、祭市、祭餘
  const a7b = await ev(page, `const inc = (d) => { town('huiyao', 'hy_market', T(0, d, 600)); const row = G.shopRows().find((r) => r.it.k === 'incense'); return G.buyPrice(row); };
    const price = [12, 13, 14, 15, 16].map(inc);
    const fairRows = () => (S.shops.hy_shrine || []).filter((r) => r.fair); // DEV-MAGIC-c 起窯神廟平日也有貨，祭市的列帶 fair 記號
    roll(T(0, 14, 0)); const fair14 = fairRows().length; roll(T(0, 15, 0)); const fair15 = fairRows().map((r) => r.it.k + ':' + r.price + 'x' + r.stock);
    const pool = D.DYN.KINDS.fair.goods, inPool = fairRows().every((r) => pool.includes(r.it.k)), keep15 = (S.shops.hy_shrine || []).some((r) => r.it.k === 'fu_dingpo');
    town('huiyao', 'hy_shrine', T(0, 15, 600)); give('incense', 2); give('ye_cai', 0); const out = run('hy_shrine', 'fest_help'); const ye = G.countItem('ye_cai');
    roll(T(0, 16, 0)); const fair16 = fairRows().length;
    return { price, fair14, fair15, inPool, keep15, fair16, out, ye };`);
  check('[8.2] 十二神祭：祭前 2 日到祭日天星分號線香 1 → 2 兩，其他日子 1 兩', a7b.price.join() === '1,2,2,2,1', a7b.price);
  check('[8.2] 十二神祭祭日：窯神廟前一攤祭市（遊方市集的貨池，6 樣、各 3 件），前一天、後一天都沒有；廟裡平日賣的符照樣在', a7b.fair14 === 0 && a7b.fair15.length === 6 && a7b.inPool && a7b.keep15 && a7b.fair16 === 0, a7b.fair15);
  check('[8.2] 十二神祭協助祭禮後拿到祭餘（春：野菜 ×2）', /祭餘/.test(a7b.out || '') && a7b.ye === 2, a7b);
  await ev(page, `roll(T(0, 15, 0)); town('huiyao', 'hy_shrine', T(0, 15, 600)); K.commit(); return true;`);
  const a7b2 = await page.evaluate(() => { const BP = window.SHL_BP; BP.go('shop'); const cells = document.querySelectorAll('[data-testid^=shop-]').length; BP.go('pray'); return { cells, offer: !!document.querySelector('[data-testid=svc-offer]') }; }); // DEV-UI2-f：貨架、祭祀各在自己的子頁
  check('[8.2] 祭日進窯神廟：貨架出現、祭祀照舊可按', a7b2.cells > 0 && a7b2.offer, a7b2);
  await shot(page, 'devseason2-04-fest-fair.png');
  const a7c = await ev(page, `const r = {}; [[1, '夏'], [2, '秋'], [3, '冬']].forEach(([s]) => { town('huiyao', 'hy_shrine', T(s, 15, 600)); give('incense', 2); r[s] = SF.leftover(); }); return r;`);
  check('[8.2] 祭餘依季：夏粗茶 ×2、秋烤肉乾糧 ×1、冬驅寒湯 ×1', /粗茶 ×2/.test(a7c[1]) && /×1/.test(a7c[2]) && /驅寒湯 ×1/.test(a7c[3]), a7c);

  // 山神祭（秋 8 日，岔口小祠）
  const a7d = await ev(page, `fresh(); S.t = T(2, 7, 600); const before = acts('yj02_0'); S.t = T(2, 8, 600); const on = acts('yj02_0');
    give('meat', 0); give('incense', 1); const b0 = G.countItem('bread'); const k0 = JSON.stringify(S.karma || null); const t1 = run('yj02_0', 'sf_ss_offer'); const bread = G.countItem('bread') - b0, inc = G.countItem('incense');
    const again = acts('yj02_0'); const r0 = S.rumors.length, pend0 = (S.ident && S.ident.pend && S.ident.pend.shanlie) || 0, rep0 = G.repOf('shanlie');
    const t2 = run('yj02_0', 'sf_ss_tell'); const pend1 = (S.ident && S.ident.pend && S.ident.pend.shanlie) || 0, rep1 = G.repOf('shanlie');
    S.t = T(2, 9, 600); const after = acts('yj02_0');
    return { before, on, again, bread, inc, t1, t2, rumors: S.rumors.length - r0, shanlie: (pend1 - pend0) + (rep1 - rep0), karma: JSON.stringify(S.karma || null) !== k0, after };`);
  check('[驗收 7] 山神祭：秋 8 日岔口小祠出現「上供」「報山」（秋 7、9 日沒有）', a7d.before === '' && a7d.on === 'sf_ss_offer,sf_ss_tell' && a7d.after === '', a7d);
  check('[8.2] 山神祭上供（線香 ×1）：乾餅 ×2、輕善；每人一次', a7d.bread === 2 && a7d.inc === 0 && a7d.karma && /sf_ss_offer\(off\)/.test(a7d.again), a7d);
  check('[8.2] 山神祭報山：一條傳聞、山獵盟聲望鉤子 +1', a7d.rumors === 1 && a7d.shanlie === 1 && /祠婆/.test(a7d.t2 || ''), a7d);
  await ev(page, `fresh(); S.t = T(2, 8, 600); K.enterNode('yj02'); fresh(); S.t = T(2, 8, 600); G.setTab('yj02_0'); K.commit(); return true;`);
  const a7d2 = await page.evaluate(() => !!document.querySelector('[data-testid=dyn-bld]'));
  check('[8.2] 山神祭日進岔口小祠：「動靜」按鈕在', a7d2, a7d2);
  await shot(page, 'devseason2-05-shanshen-shrine.png');

  // 關前祭（秋 22 日 17:00 起 6 小時，渡陰關關樓）
  const a7e = await ev(page, `fresh(); S.t = T(2, 22, 960); const before = acts('dy_tower'); S.t = T(2, 22, 1080); const on = acts('dy_tower');
    give('dogtag', 4); const s0 = S.silver; run('dy_tower', 'sf_gq_give'); const paid = S.silver - s0, left = G.countItem('dogtag'), full = acts('dy_tower');
    const r0 = S.rumors.length, c0 = S.corrupt, d0 = G.repOf('dawn'); S.loc = 'duyin'; const t = run('dy_tower', 'sf_gq_watch');
    return { before, on, paid, left, full, rumors: S.rumors.length - r0, corrupt: S.corrupt - c0, dawn: Math.round((G.repOf('dawn') - d0) * 100) / 100, hours: (S.t - T(2, 22, 1080)) / 60, t };`);
  check('[驗收 7] 關前祭：秋 22 日 17:00 起關樓出現「交還軍牌」「守夜」（16:00 沒有）', a7e.before === '' && /^sf_gq_give(\(off\))?,sf_gq_watch$/.test(a7e.on), a7e);
  check('[8.2] 關前祭交還軍牌：每日最多 3 枚、每枚 15 兩（交 4 枚收 3 枚、45 兩）', a7e.paid === 45 && a7e.left === 1 && /sf_gq_give\(off\)/.test(a7e.full), a7e);
  check('[8.2] 關前祭守夜 4 小時：破曉聲望 +1、一條傳聞、侵蝕 +1', a7e.hours === 4 && a7e.dawn === 1 && a7e.rumors === 1 && a7e.corrupt === 1, a7e);

  // 歲除（冬 30 日 17:00 起 31 小時；兩鎮客棧、街上）
  const a7f = await ev(page, `town('huiyao', 'hy_inn', T(3, 30, 960)); const before = acts('hy_inn'); town('huiyao', 'hy_inn', T(3, 30, 1080)); const on = acts('hy_inn'), dy = acts('dy_inn');
    S.food = 40; const s0 = S.silver; run('hy_inn', 'sf_ny_feast'); const feast = { silver: s0 - S.silver, food: S.food, warm: G.foodBuffs().filter((b) => b.k === 'f_warm').map((b) => b.v + '/' + b.left).join() };
    S.fat = 30; run('hy_inn', 'sf_ny_watch'); const watch = { clock: G.fmtClock(S.t), day: TM.dayOfSeason(S.t), season: TM.seasonOf(S.t), fat: S.fat };
    const after = acts('hy_inn'); return { before, on, dy, feast, watch, after };`);
  check('[驗收 7] 歲除：冬 30 日 17:00 起兩鎮客棧出現「年夜飯」「守歲」（16:00 沒有）', a7f.before === '' && a7f.on === 'sf_ny_feast,sf_ny_watch' && a7f.dy === a7f.on, a7f);
  check('[8.2] 年夜飯 5 兩：飽食 +50、暖身 12 小時（f_warm 1）', a7f.feast.silver === 5 && a7f.feast.food === 90 && a7f.feast.warm === '1/720', a7f.feast);
  check('[8.2] 守歲：待到 24:00（春 1 日 00:00）、疲累不扣；做完之後兩項都暗掉', a7f.watch.clock === '00:00' && a7f.watch.season === 0 && a7f.watch.day === 1 && a7f.watch.fat <= 30 && /sf_ny_feast\(off\),sf_ny_watch\(off\)/.test(a7f.after), a7f);
  const a7g = await ev(page, `const P = (d) => { const o = {}; DY.offHooks.forEach((f) => f(d, (q) => { if (q.P) o[q.town] = (o[q.town] || 0) + q.P; })); return o; };
    const d0 = 120 + 1; return { s1: P(d0), s3: P(d0 + 2), s4: P(d0 + 3) };`);
  check('[8.2] 守歲後春 1–3 日兩鎮 ΔP* +1，第 4 日起沒有', a7g.s1.huiyao >= 1 && a7g.s1.duyin >= 1 && a7g.s3.huiyao >= 1 && !(a7g.s4.duyin >= 1), a7g);
  // redoA1-6：原本對灰窯的乞兒施捨；乞兒拿掉了，改對渡陰關的尋人難民（施捨名單只剩她），「沒有施捨」的對照改老礦工
  const a7h = await ev(page, `town('duyin', null, T(3, 30, 1100)); G.streetTalk('np_refugee'); const st0 = S.street; const btn = SF.streetBtns('np_refugee'); const s0 = S.silver; SF.alms(); SF.alms(); SF.alms(); const paid = s0 - S.silver;
    const full = SF.streetBtns('np_refugee'); const off = SF.streetBtns('np_miner'), offAman = SF.streetBtns('np_aman'); S.street = null; S.say = null; return { st0, btn: /btn-sf-alms/.test(btn), paid, full: /disabled/.test(full), off, offAman };`);
  check('[8.2] 歲除施捨：街上難民有「施捨」、1 兩一次、同一晚最多 2 次；老礦工沒有；乞兒拿掉了也沒有', a7h.st0 === 'np_refugee' && a7h.btn && a7h.paid === 2 && a7h.full && a7h.off === '' && a7h.offAman === '', a7h);
  await ev(page, `town('duyin', null, T(3, 30, 1100)); G.streetTalk('np_refugee'); K.commit(); return true;`);
  await ev(page, `window.SHL_TALK.act('lv:tip'); return true;`); // UI-D：施捨在街上圖示環「對話→打點」那一層
  const a7h2 = await page.evaluate(() => !!document.querySelector('[data-testid=btn-sf-alms]'));
  check('[8.2] 歲除夜街上：難民的對話框有施捨鈕', a7h2, a7h2);
  await ev(page, `S.street = null; S.say = null; town('huiyao', 'hy_inn', T(3, 30, 1100)); K.commit(); return true;`);
  await shot(page, 'devseason2-06-newyear-inn.png');
  const snap1 = await ev(page, `return JSON.stringify({ a: S.attrs, sk: S.skills, fx: (S.medfx || []).map((x) => x.k).filter((k) => k !== 'f_warm') });`);
  check('[驗收 7] 節慶做完後沒有任何神力增益（屬性、技能、持續效果都沒多；祭祀點不著）', snap0 === snap1, { snap0, snap1 });

  // ================= 7.2 預告 =================
  const a72 = await ev(page, `fresh(); S.loc = 'huiyao'; S.scene = 'town'; S.townTab = null; S.t = T(3, 27, 1380); G._debug.passTime(2); return S.log.slice(-30).map((l) => l.text).some((x) => /歲除那兩天店家都要休市/.test(x));`);
  check('[7.2] 冬第 28 日人在鎮上：日誌預告歲除休市', a72, a72);

  // ================= 測試開關與擲骰 =================
  const aOff = await ev(page, `G._debug.season(false); const r = { w0730: G.isOpen('hy_market', T(3, 10, 450)), s1: G.isOpen('hy_market', T(4, 1, 600)), kiln: G.isOpen('hy_smith', T(3, 5, 600)), miner: SE.present('np_miner', T(0, 10, 600)),
      cotton: SE.stockAdd('hy_market', T(2, 27)).length, old: SE.npcDeathMul(70, 95, 100), fest: (() => { S.t = T(2, 8, 600); return acts('yj02_0'); })(), left: SF.leftover() };
    G._debug.season(true); return r;`);
  check('[9] _debug.season(false)：冬天 07:30 照開、春 1 日不休、窯神祭鐵鋪照開、老礦工全天在、沒有棉襖、死亡倍率 1、沒有新節慶與祭餘',
    aOff.w0730 && aOff.s1 && aOff.kiln && aOff.miner && aOff.cotton === 0 && aOff.old === 1 && aOff.fest === '' && aOff.left === '', aOff);
  const aRng = await ev(page, `const r0 = JSON.stringify(S.rng); for (let d = 1; d <= 120; d++) { const t = T(0, d, 600); G.isOpen('hy_market', t); SE.present('np_miner', t); SE.stockAdd('hy_market', t); S.t = t; DY.bldList('hy_inn'); DY.bldList('yj02_0'); DY.bldList('dy_tower'); DY.bldList('hy_shrine'); }
    return r0 === JSON.stringify(S.rng);`);
  check('[驗收 10] 作息、貨架、節慶的判定一整年都不吃 S.rng', aRng, aRng);
  const aLoad = await ev(page, `fresh(); S.t = T(3, 30, 1100); Object.keys(S.dyn.x).filter((k) => /^sf_/.test(k)).forEach((k) => delete S.dyn.x[k]); G.save(); return true;`);
  await page.goto(base + 'index.html?seed=' + SEED + '&fx=0&walk=0'); await page.waitForSelector('[data-testid=town]');
  const aLoad2 = await ev(page, `return { t: S.t === T(3, 30, 1100), acts: acts('hy_inn') };`);
  check('[驗收 10] 讀檔：沒有節慶記號的存檔讀得進來，歲除行動照常（缺的記號當作沒做過）', aLoad && aLoad2.t && aLoad2.acts === 'sf_ny_feast,sf_ny_watch', aLoad2);

  // ================= 收尾 =================
  check('[全程] 沒有 console 錯誤', errs.length === 0, errs.slice(0, 5));
  await browser.close(); srv.close();
  const fail = results.filter((r) => !r.ok).length;
  console.log('\n結果：' + (results.length - fail) + '/' + results.length + ' PASS' + (fail ? '，' + fail + ' FAIL' : ''));
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
