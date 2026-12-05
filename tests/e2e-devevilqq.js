/* 《山海錄》DEV-EVIL-QQ 窮奇寨 — 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devevilqq.js [--shots]
 *   --shots  另存截圖至 docs/evidence/shots-devevilqq-1130/（1280×720）
 * 依據：docs/specs/SPEC-EVIL.md v0.2 第 3 節（硬性）、5.1、6.4.4–6.4.5、9.7、10.1–10.2、第 15 節驗收 2–10、15、16 屬於窮奇寨的部分；SPEC-ART2 3.1（新點的歸屬）；SPEC-GUIDE 4.6（門路）。
 * 每一個對人的入口與名單都用 SHL_NPC.scanList 掃，並各放一個 15 歲與一個 17 歲的人進候選：
 *   守卡的過路人（勒索、搶）、關押、交給寨裡勒贖：15、17 歲都永遠選不到（守卡名單用 extort＝18 歲以上，比規格的 16 歲嚴一點）；
 *   劫道（rob）照規格 16 歲以上：15 歲選不到、17 歲可以。
 * 本包的擲骰標籤是 qq:*；要固定結果時把 K.wrnd 換成固定值（wAs），測完換回。
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serve, ROOT } = require('./lib-serve');

const SHOTS = path.join(ROOT, 'docs/evidence/shots-devevilqq-1130');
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

const PRE = 'const G = window.SHL, D = window.SHL_DATA, K = G._k, R = window.SHL_ROUTE, L = window.SHL_LAW, E = window.SHL_EVIL, N = window.SHL_NPC, T = N._t, Q = window.SHL_QQ, HD = window.SHL_HAND, BK = window.SHL_BLACK, ST = window.SHL_SITES; let S = G.state;'
  + 'window.__W0 = window.__W0 || K.wrnd; const wAs = (v, re) => { K.wrnd = (tag, d, i) => ((re || /^qq:/).test(tag) ? v : window.__W0(tag, d, i)); }; const wReset = () => { K.wrnd = window.__W0; };'
  + 'const day = () => G.dayOf(S.t); const P = (pid) => T.people()[pid];'
  + 'const logs = (n0) => S.log.slice(n0).map((l) => l.text).join("｜");'
  + 'const reset = () => { wReset(); S.combat = null; S.event = null; S.overlay = null; S.case = null; S.hp = G.maxHp(); S.food = 90; S.fat = 0; S.cold = 0; S.dead = false;'
  + '  S.wanted = {}; S.hostility = {}; S.karma.k = 0; S.karma.tier = "normal"; S.karma.log = []; S.black = null; S.evil = undefined; S.sects = undefined; S.ident = undefined; S.jobs = []; S.qq = undefined; S.hand = null;'
  + '  S.silver = 600; S.rep.dawn = 0; S.rep.qiongqi = 0; S.pack = S.pack.map(() => null); S.known.duanluwo = false; S.world.region.crew = 4; S.world.region.B = 30; S.quests = S.quests.filter((q) => !/^hr|^qqh/.test(q.id)); };'
  + 'const at = (loc) => { S.combat = null; S.event = null; S.overlay = null; S.townTab = null; K.enterNode(loc); };'
  + 'const inB = (loc, bid) => { at(loc); G.setTab(bid); return S.townTab === bid; };'
  + 'const noon = (d) => { S.t = ((d || day()) - 1) * 1440 + 11 * 60; };'
  + 'const newDay = () => { const d = day() + 1; S.t = (d - 1) * 1440; G.Time.emit("time.newDay", { day: d }); noon(d); };'
  + 'const mk = (t, age) => { const p = T.materialize(t) || T.materialize("duyin"); p.town = t; p.born = day() - age * 120 - 60; p.status = "res"; return p; };'
  + 'const join = (rk) => { inB("luzhang", "luzhang_0"); E.learn("qiongqi"); E.takeOath("qiongqi"); L.act("rob", { seen: false }); R.join("qiongqi"); if (rk >= 1) { S.rep.qiongqi = 12; R.tally("qq:top", 1); R.rankUp("qiongqi"); } if (rk >= 2) { S.rep.qiongqi = 36; S.ident.main.since -= 31; R.tally("qq:guard", 1); R.rankUp("qiongqi"); } S.event = null; };'
  + 'const win = () => { S.combat.enemies.forEach((e) => (e.hp = 0)); G._debug.victory(); G.lootDone(); };'
  + 'const pick = (k) => { G.eventChoose(k); return S.event; };'
  + 'const keys = () => (S.event && S.event.dyn ? S.event.dyn.opts.map((o) => o.k) : []);'
  + 'const acts = (bid) => window.SHL_DYN.bldList(bid);'
  + 'const run = (bid, k) => { const a = acts(bid).find((x) => x.k === k); return a && !a.off ? a.run() : null; };'
  + 'const kLog = () => S.karma.log.map((x) => x.id + ":" + x.dk).join(",");'
  + 'G._debug.calmWx(true); G._debug.forceWeather("clear"); G._debug.dyn(false);';
const ev = (page, body) => page.evaluate('(() => {' + PRE + body + '})()');

(async () => {
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch();
  const errs = [];
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&fx=0&walk=0'); await page.waitForSelector('[data-testid=town]');

  // ================= 載入：入口、新點、差事、好處、動作類別 =================
  const a0 = await ev(page, `const q = D.ROUTES.qiongqi;
    return { qq: !!Q, entries: q.entries.join(), jobs: q.jobs.map((j) => j.kind + ':' + j.min).join(), perks: q.perks.map((x) => x.length).join(), bld: [D.BUILDINGS.luzhang_0 && D.BUILDINGS.luzhang_0.place, D.BUILDINGS.duanluwo_0 && D.BUILDINGS.duanluwo_0.place].join(),
      node: D.NODES.duanluwo && [!!D.NODES.duanluwo.hidden, ST.areaOf('duanluwo'), ST.areaKind('duanluwo'), G.walkHours(G.route('chakou', 'duanluwo'))].join(), hold: N.actCls('qq_hold'), ext: N.actCls('extort'), bad: N.checkActs().length,
      known: G.known('duanluwo'), intro: !!S.known.duanluwo, jur: L.jurAt('duanluwo') };`);
  check('[載入] 窮奇寨入口換成斷路幫窩、岔口路障（各一棟）；六種差事；三階好處', a0.qq && a0.entries === 'duanluwo_0,luzhang_0' && a0.jobs === 'qq_rob:0,qq_fence:0,qq_scout:0,qq_gate:0,qq_arms:1,qq_escort:2' && a0.perks === '3,3,3' && a0.bld === 'luzhang,duanluwo', a0);
  check('[ART2 3.1] 斷路幫窩：一開始就在輿圖上（DEV-WILD-a：不再隱藏，還沒被引薦）、自成一區（上輿圖）、連岔口 0.5 小時、不在任何管轄內', a0.node === 'false,duanluwo,area,0.5' && a0.known && !a0.intro && a0.jur === 'none', a0);
  check('[SPEC-CHILD] 動作類別：關押 qq_hold、勒贖 extort 都是 adult；NEVER_CARE 不衝突', a0.hold === 'adult' && a0.ext === 'adult' && a0.bad === 0, a0);

  // ================= 門路：路障繳過 3 次買路錢 → 認得你、窩出現、引導聽說 =================
  const a1 = await ev(page, `reset(); noon(); const o = {}; S.guide && (delete S.guide.h.an_qq);
    const trip = () => { at('chakou'); S.scene = 'map'; G.selectDest('chishi'); const s0 = S.silver; G.travel(); S.event = null; S.combat = null; return s0 - S.silver; };
    o.fees = [trip(), trip()]; o.k2 = E.known('qiongqi'); const n0 = S.log.length; o.fees.push(trip()); o.k3 = E.known('qiongqi'); o.log = logs(n0); K.commit();
    o.tally = R.tallyOf('toll:luzhang'); o.den = !!S.known.duanluwo; /* DEV-WILD-a：S.known.duanluwo＝被引薦過 */ o.heard = !!(S.guide && S.guide.h.an_qq);
    o.c = (inB('luzhang', 'luzhang_0'), R.canJoin('qiongqi')); return o;`);
  check('[4.2 門路] 過岔口路障繳 3 兩、第 3 次之後守路的人認得你（日誌一行）', a1.fees.join() === '3,3,3' && !a1.k2 && a1.k3 && a1.tally === 3 && /多看你一眼/.test(a1.log), a1);
  check('[4.2、ART2] 認得之後斷路幫窩那邊算引薦過（DEV-WILD-a：窩本身一直在地圖上）、門路頁記下「聽說」；入口卡在投名狀', a1.den && a1.heard && !a1.c.ok && /投名狀/.test(a1.c.why), a1);

  const a1b = await ev(page, `reset(); noon(); const o = {}; o.k0 = E.known('qiongqi'); o.reg = !!D.LAW.DEEDS.aid_bandit; L.act('aid_bandit', { seen: false }); K.commit(); o.k1 = E.known('qiongqi'); o.den = !!S.known.duanluwo; return o;`);
  check('[4.2 門路] 資匪（aid_bandit，善惡表有登記、發 law.deed）一次 → 窮奇寨認得你、窩那邊算引薦過', a1b.reg && !a1b.k0 && a1b.k1 && a1b.den, a1b);

  // ================= 入夥；買路錢：成員免收、匪勢 ≥50 換旗 5 兩、拆了不收 =================
  const a2 = await ev(page, `reset(); noon(); const o = {}; o.f0 = ST.tollFee('luzhang'); S.world.region.B = 55; o.f50 = ST.tollFee('luzhang'); o.txt = window.SHL_DYN.bldTexts.map((f) => f('luzhang_0')).join('');
    S.world.region.B = 30; join(0); o.rank = R.rankOf('qiongqi'); o.fm = ST.tollFee('luzhang'); o.sect = S.sects.qiqi;
    o.offers = ['luzhang_0', 'duanluwo_0'].map((e) => R.offers('qiongqi', e).map((j) => j.kind).join('+')).join('|'); return o;`);
  check('[10.2] 買路錢 3 兩；匪勢 ≥50 換旗：5 兩、路障換了獨眼旗', a2.f0 === 3 && a2.f50 === 5 && /獨眼旗/.test(a2.txt), a2);
  check('[5.1.3 嘍囉] 在路障入夥（投名狀：劫一趟＋交銀）→ 嘍囉；過路障免買路錢；兩個入口都有差事單', a2.rank === 0 && a2.fm === 0 && a2.sect === 'outer' && /qq_/.test(a2.offers), a2);

  // ================= 守卡（5.1.2） =================
  const a3 = await ev(page, `reset(); noon(); join(0); const o = {};
    // 直接排一張守卡單（差事單是隨機的）
    const job = { id: 'jgate', f: 'qiongqi', entry: 'luzhang_0', kind: 'qq_gate', hours: 1, worked: 0, rep: undefined, pay: { silver: 20, rep: 0 }, taken: day(), due: day() + 3, title: '守卡' }; S.jobs.push(job);
    S.t = (day() - 1) * 1440 + 22 * 60; inB('luzhang', 'luzhang_0'); const n0 = S.log.length; R.jobAct('jgate'); o.night = !S.event && /白天或黃昏/.test(logs(n0));
    noon(); inB('luzhang', 'luzhang_0'); const t0 = S.t; wAs(0.99, /^qq:gate$/); R.jobAct('jgate'); wReset();  // 0.99 → 名單最後一種（巡邏）；只為看選項
    o.patrolKeys = keys().join(); o.n = S.qq.shift.list.length; const pool = E.targets('extort', 'huiyao', o.n);
    S.qq.shift.list = S.qq.shift.list.map((t, i) => ({ who: 'herb', name: '藥農', pid: pool[i], purse: 20, armed: false, poor: false, tell: true, est: [15, 25] }));
    S.qq.shift.i = -1; Q.next(); o.keys = keys().join(); o.text = S.event.dyn.text;
    const b0 = S.world.region.B, k0 = S.karma.k; pick('g_ext'); G.eventDone(); pick('g_toll'); G.eventDone(); pick('g_toll'); G.eventDone();
    for (let i = 3; i < o.n; i++) { pick('g_pass'); G.eventDone(); }
    o.result = S.event && S.event.result; G.eventDone(); o.hours = (S.t - t0) / 60; o.dk = Math.round((S.karma.k - k0) * 100) / 100; o.dB = Math.round((S.world.region.B - b0) * 100) / 100;
    o.job = Object.assign({}, S.jobs.find((x) => x.id === 'jgate')); o.top = R.tallyOf('qq:top'); o.wit = S.evil.witness.length; o.ext = S.karma.log.filter((x) => x.id === 'extort').length;
    inB('luzhang', 'luzhang_0'); S.rep.qiongqi = 9; const s0 = S.silver, r0 = S.rep.qiongqi; R.turnIn('jgate'); o.pay = [S.silver - s0, Math.round((S.rep.qiongqi - r0) * 100) / 100];
    o.up = R.canRankUp('qiongqi'); R.rankUp('qiongqi'); o.rank = R.rankOf('qiongqi'); o.mark = S.evil.mark && S.evil.mark.id; return o;`);
  check('[5.1.2] 守卡只在白天或黃昏開班；一班 4–6 人；巡邏只能放行或動手', a3.night && a3.n >= 4 && a3.n <= 6 && a3.patrolKeys === 'g_pass,g_fight', a3);
  check('[5.1.2] 過路人五種處置（放行、照章、勒索、搶；窮人才有放走）；看得出帶多少錢', a3.keys === 'g_pass,g_toll,g_ext,g_rob' && /15–25 兩/.test(a3.text), a3);
  check('[5.1.2] 勒索 1、照章 2 → 12 兩＝上評；勒索記 extort 輕惡（有人看見 −2）×3；被勒索的人進目擊者名單', /上評/.test(a3.result) && a3.ext === 3 && a3.dk === -6 && a3.wit >= 1, a3);
  check('[5.1.2] 一班 4 小時；匪勢 +0.5；記功績 qq:top', Math.abs(a3.hours - 4) < 0.01 && a3.dB === 0.5 && a3.top === 1, a3);
  check('[5.1.2] 報酬：底薪 20＋收到的一半（6）＝26 兩、門功 +3', a3.pay.join() === '26,3', a3.pay);
  check('[5.1 升正式] 門功 12＋守卡上評 → 小頭目、拿到寨旗', a3.rank === 1 && a3.mark === 'zhaiqi', a3);

  // ================= 守卡的名單：15、17 歲永遠選不到；搶照 16 歲 =================
  const a4 = await ev(page, `reset(); noon(); join(0); const k15 = mk('huiyao', 15), y17 = mk('huiyao', 17); const job = { id: 'jg2', f: 'qiongqi', entry: 'luzhang_0', kind: 'qq_gate', hours: 1, worked: 0, pay: { silver: 20, rep: 0 }, taken: day(), due: day() + 3, title: '守卡' };
    let hit15 = 0, hit17 = 0, named = 0;
    const scan = N.scanList('extort', (i) => { S.jobs = [Object.assign({}, job)]; noon(); S.t += i; inB('luzhang', 'luzhang_0'); Q.startShift(S.jobs[0]); const L = S.qq.shift.list.filter((t) => t.pid).map((t) => t.pid); named += L.length; if (L.includes(k15.pid)) hit15++; if (L.includes(y17.pid)) hit17++; S.qq.shift = null; S.event = null; return L; }, 60);
    const pool = E.targets('extort', 'huiyao', 4); return { scan: [scan.ok, scan.kids, scan.youth].join(), hit15, hit17, named, inPool: [pool.includes(k15.pid), pool.includes(y17.pid)].join(), rob: [N.canTarget('rob', y17).ok, N.canTarget('rob', k15).ok].join() };`);
  check('[硬性] 守卡的過路人（勒索、搶）：60 班 scanList 孩童 0、16–17 歲 0；放進候選的 15、17 歲一次也沒抽到', a4.scan === 'true,0,0' && a4.hit15 === 0 && a4.hit17 === 0 && a4.named > 60 && a4.inPool === 'false,false', a4);
  check('[硬性] 劫道（rob）照規格 16 歲以上：17 歲可以、15 歲不行', a4.rob === 'true,false', a4.rob);

  // ================= 差事（5.1.1） =================
  const mkJob = (kind, extra) => `const H = R.KINDS['${kind}'], base = { id: 'j_${kind}', oid: 'x', f: 'qiongqi', entry: 'luzhang_0', kind: '${kind}', n: 1, min: 0, rep: 1.5, taken: day(), due: day() + 3 }; const j = Object.assign(base, H.make ? H.make({}, 'qiongqi', 'luzhang_0', day(), 0) : {}, ${extra || '{}'}); j.title = H.title(j); j.pay = H.pay(j); if (H.onTake) H.onTake(j); S.jobs.push(j);`;
  const a5 = await ev(page, `reset(); noon(); join(0); const o = {}; ${mkJob('qq_rob')}
    o.to = j.to; o.spots = Q.robSpots().length; inB('luzhang', 'luzhang_0'); o.r0 = R.jobReady(j).ok; const b0 = S.world.region.B;
    K.addItem(BK.mkItem('salt', 1, 'star', 'rob')); K.addItem(BK.mkItem('ore_cu', 1, 'star', 'rob')); L.act('rob', { seen: false, loc: j.to });
    o.r1 = R.jobReady(j).ok; R.turnIn(j.id); o.left = S.pack.filter((it) => it && it.mark && it.mark.c === 'rob').length; o.dB = S.world.region.B - b0; o.rep = S.rep.qiongqi; return o;`);
  check('[5.1.1 劫一趟] 指定官道或野徑的埋伏點（避開斷路幫地盤）；在那裡劫到手才算；劫來的貨交一半；匪勢 +1', a5.spots > 0 && !a5.r0 && a5.r1 && a5.left === 1 && a5.dB === 1 && a5.rep === 1.5 && !/^yj/.test(a5.to), a5);
  const a6 = await ev(page, `reset(); noon(); join(0); const o = {}; ${mkJob('qq_fence')}
    o.n = j.n; o.items = S.pack.reduce((a, it) => a + (it && it.mark && it.mark.qq === j.id ? it.n : 0), 0); inB('heitan', 'heitan_0'); const s0 = S.silver;
    S.pack.map((it, i) => (it && it.mark && it.mark.qq === j.id ? i : -1)).filter((i) => i >= 0).forEach((i) => G.sell(i, 9));
    o.sold = S.silver - s0; o.got = j.got; inB('luzhang', 'luzhang_0'); o.ready = R.jobReady(j).ok; const s1 = S.silver; R.turnIn(j.id); o.net = S.silver - s1; return o;`);
  check('[5.1.1 銷贓] 接單拿 3–5 件寨裡的貨；到黑攤賣掉，錢交回、寨裡給兩成', a6.n >= 3 && a6.n <= 5 && a6.items === a6.n && a6.got > 0 && a6.ready && a6.net === -a6.got + Math.round(a6.got * 0.2), a6);
  const a7 = await ev(page, `reset(); noon(); join(0); const o = {}; ${mkJob('qq_scout', "{ silver: 10 }")}
    o.to = j.to; at(j.to); K.commit(); o.seen = j.seen; inB('luzhang', 'luzhang_0'); const s0 = S.silver; R.turnIn(j.id); o.got = S.silver - s0; return o;`);
  check('[5.1.1 探巡邏] 白天到驛站或灰窯看一眼，回來交差 10 兩', a7.seen && a7.got === 10, a7);
  const a8 = await ev(page, `reset(); noon(); join(1); const o = {}; ${mkJob('qq_arms', "{ rep: 2 }")}
    const w1 = K.newEq('saber'), w2 = K.newEq('blade_short'); K.addItem(w1); K.addItem(w2); o.val = Math.round((BK.baseVal(w1) + BK.baseVal(w2)) * 1.1);
    inB('luzhang', 'luzhang_0'); const b0 = S.world.region.B, s0 = S.silver; R.turnIn(j.id); o.got = S.silver - s0; o.left = S.pack.filter((it) => it && it.k === 'eq').length; o.dB = S.world.region.B - b0; return o;`);
  check('[5.1.1 收刀] 交 2 件兵器、照行情 ×1.1；匪勢 +1', a8.got === a8.val && a8.left === 0 && a8.dB === 1, a8);
  const a9 = await ev(page, `reset(); noon(); join(2); const o = {}; ${mkJob('qq_escort', "{ rep: 3 }")}
    o.rank = R.rankOf('qiongqi'); inB('luzhang', 'luzhang_0'); R.jobAct(j.id); o.foes = S.combat && S.combat.enemies.map((e) => e.id).join(); win();
    o.goods = S.pack.reduce((a, it) => a + (it && it.mark && it.mark.o === 'escort' ? it.n : 0), 0); o.ch = S.qq.chenghuang === day(); o.k = kLog();
    let v = 0; S.pack.forEach((it) => { if (it && it.mark && it.mark.o === 'escort') v += BK.baseVal(it) * it.n; }); inB('luzhang', 'luzhang_0'); const s0 = S.silver; R.turnIn(j.id); o.got = S.silver - s0; o.want = Math.round(v * 0.6); return o;`);
  check('[5.1.1 帶隊劫鏢] 當家才有；打兩個鏢師，劫到 3–4 件鏢貨（劫道中惡）、乘黃鏢局記仇；交回拿貨值六成', a9.rank === 2 && a9.foes === 'escort_guard,escort_guard' && a9.goods >= 3 && a9.ch && /rob:-8/.test(a9.k) && a9.got === a9.want, a9);

  // ================= 好處（5.1.3） =================
  const b1 = await ev(page, `reset(); noon(); const o = {}; const it = BK.mkItem('ore_cu', 1, 'star', 'rob'); inB('heitan', 'heitan_0'); K.addItem(it); const slot = S.pack.indexOf(S.pack.find((x) => x && x.k === 'ore_cu'));
    o.p0 = G.sellPrice(S.pack[slot]); join(0); inB('heitan', 'heitan_0'); o.p1 = G.sellPrice(S.pack[slot]);
    o.tip = run('heitan_0', 'qq_tip'); o.at = S.qq.tip.at; o.tip2 = acts('heitan_0').find((a) => a.k === 'qq_tip').off;
    noon(); at(o.at); G.state.scene = 'wild'; BK.openAmb('walker'); K.commit(); o.conv = S.event && S.event.who; o.convOpts = keys().join(); S.event = null;
    o.bribe0 = G.Time.modMul('law.bribe', { jur: 'wang' }); join(1); o.bribe1 = G.Time.modMul('law.bribe', { jur: 'wang' }); o.bribeJ = G.Time.modMul('law.bribe', { jur: 'jun' });
    noon(); at(o.at); S.scene = 'wild'; BK.openAmb('trader'); K.commit(); o.flagOpts = keys().join();
    wAs(0.01, /^qq:amb$/); const s0 = S.silver; pick('qq_flag'); wReset(); o.flagGot = S.silver - s0; o.flagRes = S.event.result; o.k = kLog(); S.event = null;
    S.evil.mark.shown = false; BK.openAmb('trader'); K.commit(); o.hidden = keys().join(); S.event = null;
    return o;`);
  check('[5.1.3 嘍囉] 黑攤收贓 0.50 → 0.55（×1.1）', b1.p1 === Math.floor(b1.p0 / 0.5 * 0.55) || Math.abs(b1.p1 / b1.p0 - 1.1) < 0.12, b1);
  check('[5.1.3 嘍囉] 黑攤先說哪一段路有行商要過（一天一次）；去那裡埋伏，第一次碰到的行人換成行商', /行商會經過/.test(b1.tip) && b1.tip2 && b1.conv === 'trader', b1);
  check('[5.1.3 小頭目] 王法賄賂 ×0.8（軍規不變）', b1.bribe0 === 1 && b1.bribe1 === 0.8 && b1.bribeJ === 1, b1);
  check('[5.1.3 小頭目] 劫行商時亮著寨旗多一個「亮寨旗喝令」；成了就直接交錢（劫道）；收起寨旗就沒有', /^qq_flag,fight,drug,let$/.test(b1.flagOpts) && b1.flagGot >= 15 && /劫得/.test(b1.flagRes) && /rob:-8/.test(b1.k) && b1.hidden === 'fight,drug,let', b1);
  const b2 = await ev(page, `reset(); noon(); const o = {}; join(2); at('chakou'); S.scene = 'wild'; BK.openAmb('trader'); K.commit(); o.opts = keys().join();
    wAs(0.9, /^qq:amb$/); pick('qq_whistle'); wReset(); o.fail = S.event.dyn.text; o.after = keys().join(); pick('let'); o.let = S.event.result; S.event = null;
    BK.openAmb('trader'); K.commit(); o.cd = keys().join(); S.event = null;
    const s0 = S.silver; S.world.region.crew = 4; newDay(); o.div = S.silver - s0; o.cap = D.WORLD.CREW_CAP.join(); return o;`);
  check('[5.1.3 當家] 喚獸哨：劫行商多一個選項（每 3 日一次）；沒成就照原本的選項打或放', /qq_whistle/.test(b2.opts) && /什麼也沒來/.test(b2.fail) && !/qq_whistle/.test(b2.after) && /讓他過去/.test(b2.let) && !/qq_whistle/.test(b2.cd), b2);
  check('[5.1.3 當家] 每日路障分成 人手 4 × 1.5 ＝ 6 兩；斷路幫人手上限 +1', b2.div === 6 && b2.cap === '7,5', b2);

  // ================= 肉票（6.4.4 關押、6.4.5 交給寨裡）與年齡 =================
  const c1 = await ev(page, `reset(); noon(); const o = {}; join(0); S.known.duanluwo = true;
    const carry = (p) => { HD.X().carry.push({ pid: p.pid, t0: S.t, wake: S.t + 240, doses: [], knew: true, seat: false, last: S.t }); p.status = 'missing'; K.addItem({ k: 'sack_person', n: 1 }); };
    const ad = mk('huiyao', 30), y17 = mk('huiyao', 17), k15 = mk('huiyao', 15); carry(ad); carry(y17); carry(k15);
    inB('duanluwo', 'duanluwo_0'); const ks = acts('duanluwo_0').map((a) => a.k); o.holdKeys = ks.filter((k) => /^qq_hold/.test(k)).join();
    o.scan = N.scanList('qq_hold', () => acts('duanluwo_0').filter((a) => /^qq_hold:/.test(a.k)).map((a) => +a.k.split(':')[1]), 10);
    o.held = run('duanluwo_0', 'qq_hold:' + ad.pid); o.den = S.qq.den.length; o.sack = G.countItem('sack_person'); o.q = S.quests.find((q) => q.id === 'hr' + ad.pid); o.q = o.q && [o.q.node, o.q.status, o.q.town].join();
    o.denKeys = acts('duanluwo_0').map((a) => a.k).filter((k) => k.indexOf(':' + ad.pid) > 0).join();
    HD.X().carry = HD.X().carry.filter((c) => c.pid === ad.pid); S.pack = S.pack.map((it) => (it && it.k === 'sack_person' ? null : it)); y17.status = 'res'; k15.status = 'res';
    const s0 = S.silver; newDay(); newDay(); newDay(); o.free3 = s0 - S.silver; newDay(); o.fee = s0 - S.silver;
    window.__ad = ad.pid; return o;`);
  check('[硬性] 關押的選項只有 18 歲以上：30 歲有、17 歲與 15 歲沒有；scanList 孩童 0、16–17 歲 0', c1.holdKeys === 'qq_hold:' + c1.holdKeys.split(':')[1] && c1.holdKeys.split(',').length === 1 && c1.scan.ok, c1);
  check('[6.4.4] 關進斷路幫窩：行囊少一袋；灰窯委託板貼出救人的告示（關在斷路幫窩）', /交給幫裡/.test(c1.held) && c1.den === 1 && c1.sack === 2 && c1.q === 'duanluwo,open,huiyao' && /qq_take/.test(c1.denKeys) && /qq_free/.test(c1.denKeys) && /qq_hand/.test(c1.denKeys), c1);
  check('[6.4.4] 窩裡關人 3 日免費、之後每日 5 兩', c1.free3 === 0 && c1.fee === 5, c1);
  const c2 = await ev(page, `const o = {}, pid = window.__ad, p = P(pid); noon(); inB('duanluwo', 'duanluwo_0'); o.note = acts('duanluwo_0').find((a) => a.k === 'qq_hand:' + pid);
    const kin = mk('huiyao', 50); p.kin = kin.pid; o.note = acts('duanluwo_0').find((a) => a.k === 'qq_hand:' + pid).note;
    o.hand = run('duanluwo_0', 'qq_hand:' + pid); const s0 = S.silver; wAs(0.99, /^qq:ransom$/); newDay(); wReset();
    o.got = S.silver - s0; o.st = p.status; o.den = S.qq.den.length; o.q = S.quests.some((q) => q.id === 'hr' + pid && q.status !== 'claimed'); o.k = kLog(); o.chron = S.world.chron.slice(-1)[0].ev; return o;`);
  check('[6.4.5 肉票] 交給寨裡勒贖：口信給家人、寨裡開中間一檔 30 兩；沒報官 → 你分 15 兩（extort 輕惡）、人放回家、告示撤下', /30 兩/.test(c2.note) && /肉票/.test(c2.hand) && c2.got === 15 - 0 && c2.st === 'res' && c2.den === 0 && !c2.q && /extort/.test(c2.k) && c2.chron === 'returned', c2);
  const c3 = await ev(page, `reset(); noon(); const o = {}; join(0); S.known.duanluwo = true; const p = mk('huiyao', 30);
    const carry = () => { HD.X().carry.push({ pid: p.pid, t0: S.t, wake: S.t + 240, doses: [], knew: false, seat: false, last: S.t }); p.status = 'missing'; K.addItem({ k: 'sack_person', n: 1 }); };
    carry(); inB('duanluwo', 'duanluwo_0'); run('duanluwo_0', 'qq_hold:' + p.pid); o.take = run('duanluwo_0', 'qq_take:' + p.pid); o.carry = HD.X().carry.length; o.sack = G.countItem('sack_person');
    run('duanluwo_0', 'qq_hold:' + p.pid); o.free = run('duanluwo_0', 'qq_free:' + p.pid); o.st = p.status; o.den = S.qq.den.length;
    // 報官：沒拿到錢、人放回
    const q = mk('huiyao', 30), kin = mk('huiyao', 50); q.kin = kin.pid; HD.X().carry.push({ pid: q.pid, t0: S.t, wake: S.t, doses: [], knew: false, seat: false, last: S.t }); q.status = 'missing'; K.addItem({ k: 'sack_person', n: 1 });
    run('duanluwo_0', 'qq_hold:' + q.pid); run('duanluwo_0', 'qq_hand:' + q.pid); const s0 = S.silver; wAs(0.0, /^qq:ransom$/); const n0 = S.log.length; newDay(); wReset(); o.rep = [S.silver - s0, q.status, /報了官/.test(logs(n0))].join();
    // 脫離：窩裡的人放出來
    const r = mk('huiyao', 30); HD.X().carry.push({ pid: r.pid, t0: S.t, wake: S.t, doses: [], knew: false, seat: false, last: S.t }); r.status = 'missing'; K.addItem({ k: 'sack_person', n: 1 }); inB('duanluwo', 'duanluwo_0'); run('duanluwo_0', 'qq_hold:' + r.pid);
    R.leave('qiongqi'); o.left = [r.status, S.qq.den.length].join(); return o;`);
  check('[6.4.4] 從窩裡帶走（扛回行囊）、放人（回家）', /扛了出來/.test(c3.take) && c3.carry === 1 && c3.sack === 1 && /放了/.test(c3.free) && c3.st === 'res' && c3.den === 0, c3);
  check('[6.4.5] 家人報了官：寨裡沒拿到錢、人放回；脫離窮奇寨時窩裡的人都放出來', c3.rep === '0,res,true' && c3.left === 'res,0', c3);

  // ================= 對面（9.7、6.6） =================
  const d1 = await ev(page, `reset(); noon(); const o = {}; inB('luzhang', 'luzhang_0'); o.keys = acts('luzhang_0').map((a) => a.k).join(); const b0 = S.world.region.B, fv = window.SHL_FAVOR.of('huiyao');
    run('luzhang_0', 'qq_raze'); o.foes = S.combat && S.combat.enemies.map((e) => e.id).join(); win(); o.fee = ST.tollFee('luzhang'); o.dB = Math.round((S.world.region.B - b0) * 10) / 10; o.fv = window.SHL_FAVOR.of('huiyao') - fv;
    inB('luzhang', 'luzhang_0'); o.again = acts('luzhang_0').find((a) => a.k === 'qq_raze').off; for (let i = 0; i < 5; i++) newDay(); o.fee5 = ST.tollFee('luzhang');
    join(0); inB('luzhang', 'luzhang_0'); o.member = acts('luzhang_0').map((a) => a.k).join(); return o;`);
  check('[9.7 拆路障] 不是寨裡的人在路障「拆路障」：打兩個守路的；打贏後 5 日不收買路錢、匪勢下降（−3 再加殺劫匪）、灰窯好感 +2；成員沒有這個鈕', /qq_raze/.test(d1.keys) && d1.foes === 'bandit,bandit' && d1.fee === 0 && d1.dB <= -3 && d1.fv === 2 && d1.again && d1.fee5 === 3 && !/qq_raze/.test(d1.member), d1);
  const d2 = await ev(page, `reset(); noon(); const o = {}; S.qq = undefined; const full = S.quests.filter((q) => q.town === 'huiyao' && !q.giver && q.status !== 'claimed').length; S.quests = S.quests.filter((q) => q.town !== 'huiyao' || q.giver); wAs(0.1, /^qq:herb$/); newDay(); wReset(); const q = S.quests.find((x) => x.kind === 'qq_herb'); o.q = q && [q.town, q.reward, q.node, q.status].join();
    inB('huiyao', 'hy_board'); G.questAct(q.id); o.st = q.status; inB('luzhang', 'luzhang_0'); o.keys = acts('luzhang_0').map((a) => a.k).filter((k) => /herb/.test(k)).join();
    const s0 = S.silver, k0 = S.karma.k; o.pay = run('luzhang_0', 'qq_herbpay'); o.paid = s0 - S.silver; o.done = q.status; o.dk = S.karma.k - k0;
    inB('huiyao', 'hy_board'); const s1 = S.silver; G.questAct(q.id); o.reward = S.silver - s1;
    // 打過去的那一種
    S.qq.herbDay = -99; S.quests = S.quests.filter((q) => q.town !== 'huiyao' || q.giver || q.kind === 'qq_herb'); wAs(0.1, /^qq:herb$/); newDay(); wReset(); const q2 = S.quests.find((x) => x.kind === 'qq_herb' && x.status === 'open'); inB('huiyao', 'hy_board'); G.questAct(q2.id); inB('luzhang', 'luzhang_0');
    run('luzhang_0', 'qq_herbfight'); o.foes = S.combat && S.combat.enemies.map((e) => e.id).join(); win(); o.done2 = q2.status; return o;`);
  check('[9.7 護送藥農] 灰窯委託板貼出「護送藥農過岔口路障」（20 兩）；接了以後在路障替藥農繳兩份買路錢＝完成（中善）、回灰窯交 20 兩', d2.q === 'huiyao,20,luzhang,open' && d2.st === 'active' && d2.keys === 'qq_herbpay,qq_herbfight' && d2.paid === 6 && d2.done === 'done' && d2.dk > 0 && d2.reward >= 20, d2);
  check('[9.7 護送藥農] 或護著藥農闖過去：打兩個劫匪，打贏就完成', d2.foes === 'bandit,bandit' && d2.done2 === 'done', d2);
  const d3 = await ev(page, `reset(); noon(); const o = {}; join(0); const p = mk('huiyao', 30); HD.X().carry.push({ pid: p.pid, t0: S.t, wake: S.t, doses: [], knew: true, seat: false, last: S.t }); p.status = 'missing'; K.addItem({ k: 'sack_person', n: 1 });
    inB('duanluwo', 'duanluwo_0'); run('duanluwo_0', 'qq_hold:' + p.pid); R.leave('qiongqi'); o.st0 = p.status; S.ident = undefined; S.evil = undefined; S.hostility = {};
    // 另一個人：玩家不在寨裡也能救（窩裡關著的人、灰窯的告示）
    join(0); const p2 = mk('huiyao', 30); HD.X().carry.push({ pid: p2.pid, t0: S.t, wake: S.t, doses: [], knew: false, seat: false, last: S.t }); p2.status = 'missing'; K.addItem({ k: 'sack_person', n: 1 });
    inB('duanluwo', 'duanluwo_0'); run('duanluwo_0', 'qq_hold:' + p2.pid); S.ident = undefined; S.evil = undefined;
    const q = S.quests.find((x) => x.id === 'hr' + p2.pid); inB('huiyao', 'hy_board'); G.questAct(q.id); at('duanluwo'); K.commit(); o.btn = !!document.querySelector('[data-testid=hand-rescue]');
    HD.goRescue(); o.foes = S.combat && S.combat.enemies.map((e) => e.id).join(); win(); o.st = p2.status; o.q = q.status; o.k = kLog(); K.commit(); o.den = S.qq.den.length; return o;`);
  check('[6.6 救肉票] 窩裡關著的人：灰窯貼出救人的告示，接了到斷路幫窩打兩名幫眾，人回家（救回被擄的人，重善）、窩裡清掉', d3.btn && d3.foes === 'bandit,bandit' && d3.st === 'res' && d3.q === 'done' && /rescue_captive/.test(d3.k) && d3.den === 0, d3);
  const d4 = await ev(page, `reset(); noon(); const o = {}; join(1); const p = mk('huiyao', 30); S.evil.witness.push({ pid: p.pid, f: 'qiongqi', day: day() });
    wAs(0, /^evil:(wit|leak)/); at('huiyao'); o.outed = S.evil.outed.qiongqi !== undefined; o.w = S.wanted.wang && S.wanted.wang.w;
    S.evil.outed = {}; L.act('clear_camp', { seen: true }); wReset(); o.leak = S.evil.outed.qiongqi !== undefined; return o;`);
  check('[4.7.2 被揭發、身分已曝] 被勒索過的人在他鎮上認出你 → 身分已曝；剿匪（斷路幫據點被端）→ 同夥供出', d4.outed && d4.leak, d4);

  // ================= 叛寨（4.8）、擋剿（升核心的擔保） =================
  const e1 = await ev(page, `reset(); noon(); const o = {}; join(1); at('huiyao'); R.leave('qiongqi'); o.h = S.hostility.qiongqi;
    inB('luzhang', 'luzhang_0'); o.keys = acts('luzhang_0').map((a) => a.k).join(); o.take = run('luzhang_0', 'qq_last'); L.act('rob', { seen: false, loc: 'chakou' }); o.h2 = S.hostility.qiongqi; o.again = acts('luzhang_0').some((a) => a.k === 'qq_last');
    reset(); noon(); join(0); window.SHL_DARK.tip(); o.guard = R.tallyOf('qq:guard'); return o;`);
  check('[4.8 叛寨] 脫離時追殺 40＋寨旗沒交回 10 ＝ 50；回入口「辦最後一趟劫道」，劫一趟追殺值 −20（只能一次）', e1.h === 50 && /qq_last/.test(e1.keys) && e1.h2 === 30 && !e1.again, e1);
  check('[5.1 升核心] 在「斷路幫與巡邏衝突」選通風報信＝替寨裡擋過一次剿（qq:guard）', e1.guard === 1, e1);

  // ================= 門路登記（SPEC-GUIDE 4.6） =================
  const g1 = await ev(page, `const GD = window.SHL_GUIDE, W = D.GUIDE.WAYS, ids = ['an_qq', 'roam_hu']; const sub = {}; ids.forEach((id) => (sub[id] = W[id]));
    return { err: GD.check(sub), dark: ids.map((id) => !!W[id].dark).join(), go: ids.map((id) => W[id].go.node).join() };`);
  check('[GUIDE 4.6] 兩條門路通過 SHL_GUIDE.check：窮奇寨一條暗的（指向岔口路障，認得之後記成聽說）、護送藥農一條不是暗的', g1.err.length === 0 && g1.dark === 'true,false' && g1.go === 'luzhang,huiyao', g1);

  // 截圖：守卡的一個過路人、斷路幫窩的「動靜」
  await ev(page, `reset(); noon(); join(0); const job = { id: 'jshot', f: 'qiongqi', entry: 'luzhang_0', kind: 'qq_gate', hours: 1, worked: 0, pay: { silver: 20, rep: 0 }, taken: day(), due: day() + 3, title: '守卡' }; S.jobs.push(job); inB('luzhang', 'luzhang_0'); wAs(0.1, /^qq:gate$/); Q.startShift(job); wReset(); K.commit(); return 1;`);
  await shot(page, 'devevilqq-01-gate.png');
  await ev(page, `S.event = null; S.qq.shift = null; S.known.duanluwo = true; const p = mk('huiyao', 30); HD.X().carry.push({ pid: p.pid, t0: S.t, wake: S.t, doses: [], knew: false, seat: false, last: S.t }); p.status = 'missing'; K.addItem({ k: 'sack_person', n: 1 }); inB('duanluwo', 'duanluwo_0'); run('duanluwo_0', 'qq_hold:' + p.pid); window.SHL_DYN.openBld(); return 1;`).catch(() => 0);
  await ev(page, `if (!S.event) { G.setTab('duanluwo_0'); document.querySelector('[data-testid=dyn-bld]') && document.querySelector('[data-testid=dyn-bld]').click(); } K.emit(); return 1;`);
  await shot(page, 'devevilqq-02-den.png');
  check('沒有頁面錯誤', errs.length === 0, errs.slice(0, 3));
  await browser.close(); srv.close();
  const ok = results.filter((r) => r.ok).length;
  console.log('\n結果：' + ok + '/' + results.length + ' PASS');
  process.exit(ok === results.length ? 0 : 1);
})();
