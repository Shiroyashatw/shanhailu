/* 《山海錄》DEV-FAME-b 裝備的作者名 — 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devfameb.js [--shots]
 *   --shots  另存 1280×720 實機截圖至 docs/evidence/shots-devfameb-1130/（可用環境變數 SHOTS_DIR 覆寫）
 * 依據：docs/specs/SPEC-FAME.md 第 11 節驗收 10–16（作者名）、7.1–7.5、7.7、8.1 的職位預設名聲、9.3 墓誌銘的作品數、9.5 提示卡；
 *   7.3 皮匠職位（有名字、會換人，不動其他職位的開局人選）。
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serve, ROOT } = require('./lib-serve');

const SHOTS = process.env.SHOTS_DIR ? path.resolve(ROOT, process.env.SHOTS_DIR) : path.join(ROOT, 'docs/evidence/shots-devfameb-1130');
const WANT_SHOTS = process.argv.includes('--shots');
const SEED = 20261130;
const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}
async function shot(page, name) {
  await page.waitForTimeout(150);
  if (!WANT_SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: path.join(SHOTS, name), clip: { x: 0, y: 0, width: 1280, height: 720 } });
  console.log('SHOT  ' + path.relative(ROOT, path.join(SHOTS, name)));
}

const PRE = 'const G = window.SHL, D = window.SHL_DATA, K = G._k, FM = window.SHL_FAME, N = window.SHL_NPC, R = window.SHL_ROUTE, CR = G.Craft, C = D.FAME; let S = G.state;'
  + 'const keep = () => { S.food = 100; S.fat = 0; S.cold = 0; S.hp = G.maxHp(); };'
  + 'const daytime = () => { const m = S.t % 1440; if (m < 540 || m > 840) { S.t = Math.floor(S.t / 1440) * 1440 + (m > 840 ? 1440 : 0) + 600; } };'
  + 'const town = (loc, tab) => { G.setOverlay(null); S.overlay = null; S.combat = null; S.event = null; daytime(); K.enterNode(loc); if (tab) G.setTab(tab); };'
  + 'const roomy = () => { if (!S.equip.bag || S.equip.bag.base !== "bag_trade") { S.equip.bag = G._debug.newEq("bag_trade").eq; K.padPack(); } S.pack = S.pack.map(() => null); S.ground.items = []; };'
  + 'const give = (k, n, q) => G._debug.addItem(q ? { k, n, q } : { k, n });'
  + 'const member = (f, rk) => { R.ensure(); S.ident.guilds[f] = { rank: rk, since: 1, feats: [] }; };'
  + 'const learn = (sk, ids) => ids.forEach((id) => { if (!CR.knownList(sk).includes(id)) CR.knownList(sk).push(id); });'
  // 在石記鐵鋪的鍛爐照圖樣打一件（mats 從行囊用）；回傳新做出來的兵甲
  + 'const forge = (rid, mats) => { town("huiyao", "hy_smith"); const before = S.pack.slice(); CR.clear("duan"); CR.pick("duan", rid); CR.clear("duan"); mats.forEach(([k, n, q]) => CR.add("duan", k, n, undefined, q || "white")); CR.setLead("duan", "water"); CR.setMethod("duan", "xi"); CR.brew("duan"); keep(); return S.pack.find((x) => x && x.k === "eq" && !before.includes(x)) || null; };'
  + 'const buyEq = (bid, base) => { town(D.BUILDINGS[bid].place, bid); const i = G.shopRows().findIndex((r) => r.it.k === "eq" && r.it.eq.base === base); if (i < 0) return null; const row = G.shopRows()[i]; const pay = G.buyPrice(row); G.selectShop(i); G.buy(); const it = S.pack.find((x) => x && x.k === "eq" && x.eq === row.it.eq); return it ? { it, pay } : null; };'
  + 'const name = (p) => p ? p.sur + p.given : null;'
  + 'const slotOf = (eq) => S.pack.findIndex((x) => x && x.k === "eq" && x.eq === eq);';
const ev = (page, body) => page.evaluate('(() => {' + PRE + body + '})()');
const ui = (page, body) => ev(page, body + '; K.commit(); return true;');
const MISS = '{ grade: 0, up: 0.99, ruin: 0.99, blast: 0.99, all: 0.5 }';
const BLUE = '{ grade: 0.99, up: 0.99, ruin: 0.99, blast: 0.99, all: 0.5 }';
async function tipOf(page, eqExpr) {
  const i = await ev(page, 'K.commit(); return slotOf(' + eqExpr + ');');
  await page.mouse.move(5, 5); await page.waitForTimeout(80);
  await page.hover('[data-testid=pack-' + i + ']'); await page.waitForTimeout(150);
  return page.evaluate(() => document.getElementById('tip').textContent);
}

(async () => {
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch();
  const errs = [];
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&fx=0&walk=0');
  await page.waitForSelector('[data-testid=town]');
  await ev(page, `G._debug.calmWx(true); G._debug.craftForce(${MISS}); S.silver = 5000; S.world.tide = null; S.world.next = 1e9; N.ensure(); roomy(); return true;`);

  // ================= 7.3 皮匠職位、8.1 職位預設名聲 =================
  const s0 = await ev(page, `const s = D.SEATS.seat_hy_leather, p = N.holderOf('np_pijiang'), sm = N.holderOf('np_shigan'), dy = N.holderOf('np_yan'), keys = Object.keys(D.SEATS).filter((k) => (!D.SEATS[k].bld || !D.BUILDINGS[D.SEATS[k].bld].reg) && k !== 'seat_hx_dice' && k !== 'seat_hx_pit' && k !== 'seat_yb_head' && !D.SEATS[k].byJob); /* DEV-FOLK2 的 32 個職位排在最後； DEV-CASINO 骰爺、DEV-NPC-B2 窯首接在皮匠後面；DEV-ARENA-b 坑主排在其他大區之後。這一條只驗皮匠 */
    return { seat: s && [s.title, s.short, s.smell, s.town, s.bld, s.tier, s.succession].join('|'), last: keys[keys.length - 1], who: name(p), label: N.labelText('np_pijiang'),
      smith: FM.npcFame(sm.pid), yan: FM.npcFame(dy.pid), huo: FM.npcFame(N.holderOf('np_huo').pid), lp: FM.npcFame(p.pid), nofame: !S.fame };`);
  check('[7.3] 皮匠有職位（皮匠・師傅・獵戶・灰窯・皮匠鋪・現場・師承），排在灰窯原職位的最後（其他大區之前）；現任有名字', s0.seat === '皮匠|師傅|hunter|huiyao|hy_leather|field|master' && s0.last === 'seat_hy_leather' && !!s0.who, s0);
  check('[8.1] 職位現任的預設名聲：石記鐵匠匠 30、軍械匠匠 40、教頭武 60、皮匠 0；不建 S.fame', s0.smith.join() === '0,30,0' && s0.yan.join() === '0,40,0' && s0.huo.join() === '60,0,0' && s0.lp.join() === '0,0,0' && s0.nofame, s0);
  const s1 = await ev(page, `const p = N.holderOf('np_pijiang'), d = G.dayOf(S.t); N.expose('np_pijiang'); const q = N.holderOf('np_pijiang'); return { a: name(p), b: name(q), diff: !!q && q.pid !== p.pid };`);
  check('[7.3] 皮匠會換人（撤換後由新人接任）', s1.diff, s1);

  // ================= 10. 玩家打的：落款與不落款 =================
  const a10 = await ev(page, `member('honglu', 1); learn('duan', ['p_saber', 'p_blade_short']); give('ore_fe', 6); R.forge.X(true).unsigned = false;
    const it = forge('p_saber', [['ore_fe', 3]]); const A = FM.author(it.eq); window.__sw = it.eq;
    R.forge.X(true).unsigned = true; const it2 = forge('p_saber', [['ore_fe', 3]]); const B = FM.author(it2.eq); window.__uw = it2.eq; R.forge.X(true).unsigned = false;
    return { by: it.eq.sign.by, line: A.line, me: G.fullName(), by2: it2.eq.sign.by, mark2: it2.eq.sign.mark, line2: B.line, w2: FM.worth(it2.eq) };`);
  check('[10] 落款打長刀：sign.by＝0，作者行「〇〇打造・匠印」', a10.by === 0 && a10.line === a10.me + '打造・匠印', a10);
  check('[10] 不落款再打：sign.by 仍是 0，作者行「無名作（你打的，沒有落款）」，身價 ×1', a10.by2 === 0 && a10.mark2 === false && a10.line2 === '無名作（你打的，沒有落款）' && a10.w2 === 1, a10);
  const t10 = await tipOf(page, 'window.__sw');
  check('[10] 提示卡顯示「〇〇打造・匠印」', t10.includes(a10.me + '打造・匠印'), t10);
  await shot(page, 'devfameb-01-tip-you.png');
  const t10b = await tipOf(page, 'window.__uw');
  check('[10] 不落款的提示卡顯示「無名作（你打的，沒有落款）」', t10b.includes('無名作（你打的，沒有落款）'), t10b);
  // 7.7 皮件一起做：皮架做的也記 by: 0
  const a10c = await ev(page, `member('pijiang', 1); learn('pi', ['v_boots']); town('huiyao', 'hy_leather'); give('hide_fine', 1); give('sinew', 2); give('beast_brain', 1);
    const before = S.pack.slice(); CR.clear('pi'); CR.pick('pi', 'v_boots'); CR.clear('pi'); CR.add('pi', 'hide_fine', 1); CR.add('pi', 'sinew', 2); CR.setLead('pi', 'beast_brain'); CR.setMethod('pi', 'sheng'); CR.brew('pi'); keep();
    const it = S.pack.find((x) => x && x.k === 'eq' && !before.includes(x)); return it ? { f: it.eq.sign.f, by: it.eq.sign.by, line: FM.author(it.eq).line } : { none: S.log.slice(-2).map((l) => l.text) };`);
  check('[7.7] 皮架做的皮件：sign.f＝pijiang、by＝0、作者行「〇〇打造・皮印」', a10c.f === 'pijiang' && a10c.by === 0 && a10c.line === a10.me + '打造・皮印', a10c);

  // ================= 11. 店貨：買下那一刻的現任；換人後舊作仍是舊人 =================
  const a11 = await ev(page, `roomy(); const sm = N.holderOf('np_shigan'); const b = buyEq('hy_smith', 'blade_short'); window.__b1 = b.it.eq;
    const g = b.it.eq.sign; return { an: g.an, by: g.by, ws: g.ws, f: g.f, who: name(sm), pid: sm.pid, line: FM.author(b.it.eq).line, w: FM.worth(b.it.eq), keys: Object.keys(g).join() };`);
  check('[11] 在石記鐵鋪買短刃：sign.an＝當時鐵匠的名字、by＝他的 pid、ws＝石記、沒有 f', a11.an === a11.who && a11.by === a11.pid && a11.ws === 'shiji' && a11.f === undefined && a11.keys === 'ws,by,an', a11);
  check('[11] 作者行「石記・〇〇打造」；鐵匠匠名 30（小有名氣）→ 身價 ×1.05', a11.line === '石記・' + a11.who + '打造' && a11.w === 1.05, a11);
  const t11 = await tipOf(page, 'window.__b1');
  check('[11] 提示卡顯示「石記・〇〇打造」與「（名匠之作 ×1.05）」', t11.includes('石記・' + a11.who + '打造') && t11.includes('（名匠之作 ×1.05）'), t11);
  await shot(page, 'devfameb-02-tip-shop.png');
  const a11b = await ev(page, `const old = N.holderOf('np_shigan'); N.expose('np_shigan'); const nw = N.holderOf('np_shigan');
    S.shops.hy_smith.push({ it: G._debug.newEq('blade_short'), price: 30, stock: 1, rep: null }); const b = buyEq('hy_smith', 'blade_short'); window.__b2 = b.it.eq;
    return { old: name(old), nw: name(nw), changed: old.pid !== nw.pid, a1: FM.author(window.__b1).line, a2: FM.author(b.it.eq).line, oldFame: FM.npcFame(old.pid), w1: FM.worth(window.__b1), nwFame: FM.npcFame(nw.pid) };`);
  check('[11] 強制鐵匠換人後：舊買的仍顯示舊人、新買的顯示新人', a11b.changed && a11b.a1 === '石記・' + a11b.old + '打造' && a11b.a2 === '石記・' + a11b.nw + '打造', a11b);
  check('[8.1] 換下來的舊鐵匠沒有職位預設名聲，作品身價仍有 ×1.05；新任接手預設匠 30', a11b.oldFame.join() === '0,0,0' && a11b.w1 === 1.05 && a11b.nwFame.join() === '0,30,0', a11b);
  const t11b = await tipOf(page, 'window.__b1');
  check('[11] 畫面：換人後舊短刃的提示卡仍是舊人', t11b.includes(a11b.old), t11b);

  // ================= 7.4② 賣回時店家認出作者（只有文字） =================
  const a12s = await ev(page, `town('huiyao', 'hy_smith'); G.sell(slotOf(window.__b2)); const s1 = S.say && S.say.text; G.sell(slotOf(window.__b1)); const s2 = S.say && S.say.text; return { s1, s2, mine: D.FAME_STR.said.mine, elder: D.FAME_STR.said.elder };`);
  check('[7.4②] 賣回同一家店：現任的作品「這是我打的…」、前任的作品「這是我師父那一輩打的…」', a12s.s1 === a12s.mine && a12s.s2 === a12s.elder, a12s);
  await shot(page, 'devfameb-03-say-elder.png');

  // ================= 12. 店貨沒有 f：不吃落款價差、不吃自己作品的上限；照店貨的同店上限 =================
  const a12 = await ev(page, `roomy(); delete S.ident.guilds.honglu; const b = buyEq('dy_smith', 'saber'); const eq = b.it.eq, it = b.it;
    town('duyin', 'dy_smith'); const raw = G.eqBase(eq).val * D.RARITY[eq.rarity].mult * 0.6 * K.priceBonus() * G.buysHere(it);
    const cap = R.forge.capOf(it, 'dy_smith'), want = Math.floor(D.BUILDINGS.dy_smith.stock.find((r) => r[0] === 'saber')[1] / K.priceBonus() * 0.8), p = G.sellPrice(it);
    return { f: eq.sign.f, rank: R.rankOf('honglu'), cap, raw: Math.round(raw * 100) / 100, p, pay: b.pay, w: FM.worth(eq), expect: Math.max(1, Math.floor(Math.min(raw * 1.05, Math.floor(cap * 1.05) + 0.5))) };`);
  check('[12] 軍械坊買的長刀賣回：沒入會也照店貨的同店上限（原店定價 × 0.8）；不打不落款的八折；成交價＝min(行情 × 1.05, 上限 × 1.05)', a12.f === undefined && a12.rank < 0 && a12.cap !== null && a12.p === a12.expect && a12.p < a12.pay, a12);

  // ================= 13. 掉落：古匠名的比例、讀檔不變、既有掉落序列不變 =================
  const a13 = await ev(page, `const n = { white: 0, blue: 0, rare: 0 }, N0 = 1000;
    Object.keys(n).forEach((r) => { for (let i = 0; i < N0; i++) { const it = G._debug.lootEq(r); if (it.eq.sign && it.eq.sign.as !== undefined) n[r]++; } });
    const r0 = S.rng, u0 = S.uid; const x1 = G._debug.lootEq('rare'), r1 = S.rng;
    const sg0 = FM.sign; FM.sign = () => {}; S.rng = r0; S.uid = u0; const x2 = G._debug.lootEq('rare'), r2 = S.rng; FM.sign = sg0;
    const same = r1 === r2 && x1.eq.base === x2.eq.base && JSON.stringify(x1.eq.affixes) === JSON.stringify(x2.eq.affixes) && x1.eq.name === x2.eq.name;
    let y; do { y = G._debug.lootEq('rare'); } while (!y.eq.sign); y.eq.unid = false; roomy(); G._debug.addItem(y); window.__anc = y.eq;
    return { n, same, as: y.eq.sign.as, line: FM.author(y.eq).line, w: FM.worth(y.eq), unid: FM.author(Object.assign({}, y.eq, { unid: true })) };`);
  check('[13] 掉落各 1,000 件：良品帶古匠名 30% ± 3%、稀有 60% ± 3%、凡品 0', a13.n.blue >= 270 && a13.n.blue <= 330 && a13.n.rare >= 570 && a13.n.rare <= 630 && a13.n.white === 0, a13.n);
  check('[13] 既有掉落序列不變：同一個 S.rng 起點，寫不寫作者，S.rng 與基底、詞綴、名字都一樣', a13.same, a13);
  check('[13] 古匠只存種子（0–4095），作者行「古匠〇〇所造」、身價 ×1.05；未鑑定不顯示作者', a13.as >= 0 && a13.as < 4096 && /^古匠.+所造$/.test(a13.line) && a13.w === 1.05 && a13.unid === null, a13);
  const t13 = await tipOf(page, 'window.__anc');
  check('[13] 提示卡顯示古匠', t13.includes(a13.line), t13);
  await shot(page, 'devfameb-04-tip-ancient.png');
  await ev(page, 'S.scene = "town"; G.save(); return true;');
  await page.goto(base + 'index.html?fx=0&walk=0'); await page.waitForSelector('[data-testid=town]');
  const a13r = await ev(page, `const it = S.pack.find((x) => x && x.k === 'eq' && x.eq.sign && x.eq.sign.as !== undefined); return it ? { as: it.eq.sign.as, line: FM.author(it.eq).line } : null;`);
  check('[13] 讀檔後古匠的名字不變', a13r && a13r.as === a13.as && a13r.line === a13.line, a13r);

  // ================= 14. 傳奇名匠 =================
  const a14 = await ev(page, `G._debug.craftForce(${MISS}); let y; for (let i = 0; i < 200; i++) { y = G._debug.lootEq('legend'); if (y.eq.name === '鎮淵古刃') break; } y.eq.unid = false; roomy(); G._debug.addItem(y); window.__lg = y.eq;
    const s = FM.tipLines(y.eq); return { name: y.eq.name, lm: y.eq.sign.lm, t: s.map((x) => x.t), c: s[0].c, w: FM.worth(y.eq) };`);
  check('[14] 傳奇鎮淵古刃：sign.lm＝yuan，「淵叟所鑄」＋來歷，金色，身價 ×1.20', a14.name === '鎮淵古刃' && a14.lm === 'yuan' && a14.t[0] === '淵叟所鑄' && /水紋/.test(a14.t[1]) && a14.c === 'gold' && a14.w === 1.2, a14);
  const t14 = await tipOf(page, 'window.__lg');
  check('[14] 提示卡顯示「淵叟所鑄」與來歷', t14.includes('淵叟所鑄') && t14.includes('只刻一道水紋'), t14);
  await shot(page, 'devfameb-05-tip-legend.png');

  // ================= 15. 身價：玩家匠名一方知名 ×1.10；有上架用料的店不高於用料買價 × 0.96 =================
  const a15 = await ev(page, `roomy(); delete S.fame; member('honglu', 1); learn('duan', ['p_saber']); G._debug.craftForce(${BLUE}); give('ore_fe', 6, 'blue'); const it = forge('p_saber', [['ore_fe', 6, 'blue']]); G._debug.craftForce(${MISS});
    town('duyin', 'dy_smith'); const p0 = G.sellPrice(it); FM.add('jiang', 80, { big: true, region: 'all' }); const p1 = G.sellPrice(it);
    return { r: it.eq.rarity, mark: it.eq.sign.mark, tier: FM.tier('jiang'), w: FM.worth(it.eq), p0, p1 };`);
  check('[15] 玩家匠名一方知名，賣自己落款的良品長刀給軍械坊：收購價是原本的 ×1.10（落款 ×1.1 照乘）', a15.r === 'blue' && a15.mark && a15.tier === 2 && a15.w === 1.1 && Math.abs(a15.p1 - a15.p0 * 1.1) <= 1, a15);
  const a15b = await ev(page, `FM.add('jiang', 500, { big: true, region: 'all' }); town('huiyao', 'hy_market'); const i = G.shopRows().findIndex((r) => r.it.k === 'pig_iron'); const row = G.shopRows()[i];
    G.selectShop(i); G.setQty(1); const s0 = S.silver; G.buy(); const paid = s0 - S.silver;
    G._debug.craftForce(${BLUE}); const it = forge('p_blade_short', [['pig_iron', 2]]); G._debug.craftForce(${MISS});
    town('huiyao', 'hy_market'); const p = G.sellPrice(it); return { tier: FM.tier('jiang'), w: FM.worth(it.eq), paid, p, r: it.eq.rarity, max: Math.floor(paid * 0.96 + 0.5) };`);
  check('[15] 匠名天下聞名（×1.20），在今天有上架用料的店（天星分號）：成交價不高於用料買價 × 0.96', a15b.tier === 4 && a15b.w === 1.2 && a15b.paid > 0 && a15b.p <= a15b.max && a15b.p < a15b.paid, a15b);
  // 墓誌銘的作品數：賣出自己落款的作品
  const a15c = await ev(page, `town('duyin', 'dy_smith'); const its = S.pack.filter((x) => x && x.k === 'eq' && x.eq.sign && x.eq.sign.f && x.eq.sign.mark); const n0 = S.fame.works; its.forEach((x) => G.sell(slotOf(x.eq)));
    return { n: its.length, works: S.fame.works - n0, best: S.fame.best, out: S.fame.out.length, say: S.say && S.say.text };`);
  check('[7.4⑤] 賣出自己落款的作品記進「留在世上的作品」，最有名的一件取最高稀有度', a15c.n >= 2 && a15c.works === a15c.n && a15c.best && a15c.best[0] === 1 && a15c.out === a15c.n, a15c);
  check('[7.4②] 作者匠名一方知名以上：店家說「〇〇打的？難得。」', /打的？難得。$/.test(a15c.say || ''), a15c);

  // ================= 官造：軍需帳的店貨、從軍的制式裝備 =================
  const aw = await ev(page, `roomy(); S.rep.dawn = 50; const b = buyEq('px_quarter', 'helm'); const eq = G._debug.newEq('blade_short').eq; eq.bound = 'dawn';
    return { sg: b && b.it.eq.sign, l1: b && FM.author(b.it.eq).line, w1: b && FM.worth(b.it.eq), l2: FM.author(eq).line, w2: FM.worth(eq) };`);
  check('[7.1] 官造：軍需帳買的鐵盔 sign 只有 ws＝dawn、「破曉軍坊造」；制式裝備讀 eq.bound；身價都 ×1', aw.sg && JSON.stringify(aw.sg) === '{"ws":"dawn"}' && aw.l1 === '破曉軍坊造' && aw.w1 === 1 && aw.l2 === '破曉軍坊造' && aw.w2 === 1, aw);

  // ================= 16. 存檔大小 =================
  const a16 = await ev(page, `roomy(); while (S.pack.length < 30) S.pack.push(null);
    for (let i = 0; i < 30; i++) { let it; if (i % 2) { it = G._debug.newEq(['blade_short', 'saber', 'mail'][i % 3]); FM.sign(it.eq, { bid: i % 4 === 1 ? 'hy_smith' : 'dy_smith' }); } else { do { it = G._debug.lootEq('rare'); } while (!it.eq.sign); } S.pack[i] = it; }
    const withS = JSON.stringify(S).length; const signs = S.pack.map((x) => x && x.eq.sign); S.pack.forEach((x) => { if (x) delete x.eq.sign; }); const noS = JSON.stringify(S).length; S.pack.forEach((x, i) => { if (x) x.eq.sign = signs[i]; });
    G.save(); let tot = 0; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); tot += k.length + localStorage.getItem(k).length; }
    return { add: withS - noS, n: S.pack.filter(Boolean).length, tot };`);
  check('[16] 行囊放滿 30 件店貨與掉落，存檔增加 ≤ 2,000 字元', a16.n === 30 && a16.add > 0 && a16.add <= 2000, a16);
  console.log('INFO  存檔總大小（localStorage 全部鍵＋值的字元數）：' + a16.tot);

  // ================= 墓誌銘 =================
  await ui(page, `town('huiyao'); K.die('測試')`);
  await page.waitForSelector('[data-testid=epitaph-works]');
  const ep = await page.evaluate(() => ({ t: document.querySelector('[data-testid=epitaph-works]').textContent, f: window.SHL.state.dead.fame }));
  check('[9.3] 墓誌銘寫「留在世上的作品 N 件・最有名的一件：〇〇」', ep.f.works >= 2 && ep.t === '留在世上的作品 ' + ep.f.works + ' 件・最有名的一件：' + ep.f.best, ep);
  await shot(page, 'devfameb-06-epitaph.png');

  check('[全程] 沒有 console 錯誤', errs.length === 0, errs.slice(0, 5));
  await browser.close(); srv.close();
  const pass = results.filter((r) => r.ok).length;
  console.log('\n結果：' + pass + '/' + results.length + ' PASS');
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
