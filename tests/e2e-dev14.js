/* 《山海錄》DEV-14 販人四階＋九幽殿＋九尾樓開棟 — 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-dev14.js [--shots]
 *   --shots  另存截圖至 docs/evidence/shots-dev14-1201/（1280×720、JPEG）
 * 依據：docs/specs/SPEC-EVIL.md v0.2 第 3 節（硬性寫法，逐條驗）、5.3（九幽殿：入門、契印與通邪、殺手單、材料、預警）、6.5（自帶單）、
 *       第 7 節（一單一頁的帳本、四階、名額、路線、被帶走的人、暴露與被查到、放行、回頭）、第 8 節（九尾樓開棟、留宿最小版、贖身改在樓裡）、
 *       9.7（預警）、第 15 節驗收 12、16–19、25；SPEC-03 8.3–8.7、9.3、11 節 DEV-14；SPEC-GUIDE 4.6（門路）。
 * 年齡：每一個入口與名單都用 SHL_NPC.scanList 掃，並各放一個 15 歲與一個 17 歲的人進候選池，跑很多天確認永遠選不到、硬塞時被拒絕。
 * 本包的擲骰標籤是 jy:*；要固定結果時把 K.wrnd 換成固定值（wAs），測完換回。
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serve, ROOT } = require('./lib-serve');

const SHOTS = path.join(ROOT, 'docs/evidence/shots-dev14-1201');
const WANT_SHOTS = process.argv.includes('--shots');
const SEED = 20261201;
const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}
async function shot(page, name) {
  await page.waitForTimeout(150);
  await page.evaluate(() => document.querySelectorAll('.feel-banner').forEach((e) => e.remove())); // 測試裡跳很多天，升階、里程碑的橫幅會疊在畫面上
  if (!WANT_SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: path.join(SHOTS, name), type: 'jpeg', quality: 80, clip: { x: 0, y: 0, width: 1280, height: 720 } });
  console.log('SHOT  ' + path.relative(ROOT, path.join(SHOTS, name)));
}

const PRE = 'const G = window.SHL, D = window.SHL_DATA, K = G._k, R = window.SHL_ROUTE, L = window.SHL_LAW, E = window.SHL_EVIL, J = window.SHL_JY, RL = window.SHL_RENLU, N = window.SHL_NPC, HD = window.SHL_HAND, TM = window.SHL_TIME; let S = G.state;'
  + 'const BY = D.RENLU.BUYERS, C = D.JY, STR = D.JY_STR;'
  + 'window.__W0 = window.__W0 || K.wrnd; const wAs = (v, re) => { K.wrnd = (tag, d, i) => ((re || /^jy:/).test(tag) ? v : window.__W0(tag, d, i)); }; const wReset = () => { K.wrnd = window.__W0; };'
  + 'const logs = (n0) => S.log.slice(n0).map((l) => l.text).join("｜");'
  + 'const reset = () => { wReset(); S.combat = null; S.event = null; S.overlay = null; S.case = null; S.hp = G.maxHp(); S.food = 80; S.fat = 0; S.cold = 0; S.dead = false;'
  + '  S.wanted = {}; S.hostility = {}; S.karma.k = 0; S.karma.tier = "normal"; S.evil = undefined; S.sects = undefined; S.renlu = undefined; S.ident = undefined; S.jobs = []; S.silver = 3000; S.rep.dawn = 0; S.rep.crow = 0; S.pack = S.pack.map(() => null); S.world.evil = undefined; S.influence = {}; S.hand = undefined; S.qlBuff = undefined; };'
  + 'const at = (loc) => { S.combat = null; S.event = null; S.overlay = null; S.townTab = null; K.enterNode(loc); };'
  + 'const inB = (loc, bid) => { at(loc); G.setTab(bid); return S.townTab === bid; };'
  + 'const night = (d) => { S.t = (d || 6) * 1440 + 21 * 60; };'
  + 'const noon = (d) => { S.t = (d || 6) * 1440 + 11 * 60; };'
  // 殺手單要有人：從第 d 天晚上起一天一天找，停在第一張有人（open）的那一期；找的時候「欠契的人」那一擲固定成是（jy:debtor）。
  // 街景只有斜視角後，早市的客人會補居民（js/folk.js market）：灰窯鎮的人夠多就不再生新人（js/evil.js targets），固定種子下可能整段都沒有欠契的人
  + 'const openNight = (d) => { wAs(0, /^jy:debtor$/); let r = -1; for (let k = 0; k < 60 && r < 0; k++) { night(d + k); if (J.card().st === "open") r = d + k; } wReset(); return r; };'
  + 'const xiong = () => { S.karma.k = -150; S.karma.tier = "xiong"; };'
  // 直接放進九幽殿某一階（略過投名狀；投名狀另有一段走真的流程）
  + 'const jyAs = (rk) => { R.ensure(); const rec = { rank: rk, since: K.dayOf(S.t) - 40, feats: [] }; if (rk === 0) S.ident.outer.jiuyou = rec; else S.ident.main = Object.assign({ f: "jiuyou" }, rec); E.XW().known.jiuyou = K.dayOf(S.t); E.sync("jiuyou"); };'
  + 'const tierAs = (t) => { J.RX().tier = t; if (t >= 3) J.RX().ledgerHeld = true; };'
  + 'const P = () => N._t.people();'
  + 'const kinOf = (pid) => Object.values(P()).filter((q) => q.kin === pid || P()[pid].kin === q.pid);'
  + 'G._debug.calmWx(true); G._debug.forceWeather("clear");';
const ev = (page, body) => page.evaluate('(() => {' + PRE + body + '})()');

(async () => {
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch();
  const errs = [];
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } }); require('./lib-bp').patch(page); // DEV-UI2-f：沒有 bp=flat 了，點建築裡的鈕之前先走到它所在的子頁
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); page.on('pageerror', (e) => errs.push(String(e)));
  const fresh = async () => { await page.goto(base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&fx=0&walk=0'); await page.waitForSelector('[data-testid=town]'); };
  await fresh();

  // ================= 資料、登記、沒碰的人存檔不變 =================
  const a0 = await ev(page, `for (let d = 2; d <= 6; d++) { S.t = (d - 1) * 1440; G._debug.newDay(d); }
    const hx = Object.keys(D.BUILDINGS).filter((b) => D.BUILDINGS[b].place === 'houxiang' && /^houxiang_/.test(b)).sort().map((b) => D.BUILDINGS[b].name);
    return { evil: S.evil === undefined, renlu: !S.renlu || !S.renlu.book, buff: S.qlBuff === undefined, hx, ql: D.BUILDINGS[C.QL] && D.BUILDINGS[C.QL].hours.join(),
      act: ['hit_order', 'qiuwei', 'traffic', 'jy_ledger', 'jy_self'].map((a) => D.NPC.ACT[a]), care: D.NPC.ACT.jy_warn, never: N.checkActs().length,
      guide: window.SHL_GUIDE.check({ an_jy: D.GUIDE.WAYS.an_jy, roam_ql: D.GUIDE.WAYS.roam_ql, roam_jyw: D.GUIDE.WAYS.roam_jyw }), ways: Object.keys(D.GUIDE.WAYS).filter((k) => (D.GUIDE.WAYS[k].pack || '') === 'DEV-14'),
      perks: D.ROUTES.jiuyou.perks.map((x) => x.length), gateRenlu: JSON.stringify(D.ROUTES.jiuyou.gates).match(/renlu|traffic/g) };`);
  check('[15-1] 沒碰九幽殿與人路：S.evil、S.renlu 的帳本、九尾樓的效果都不建', a0.evil && a0.renlu && a0.buff, a0);
  check('[8.2・題 7] 後巷尾端加一棟九尾樓（原有四棟順序不動），黑夜營業 20:00–05:00', a0.hx.join() === '鬼市,牙行,寄魂鋪,換骨暗診,九尾樓' && a0.ql === '1200,300', a0);
  check('[3-5・6] 殺手單、九尾樓、販人、帳本、自帶單的動作都登記成 adult；預警是幫助類；沒有對人下手的動作被登記成 care', a0.act.every((x) => x === 'adult') && a0.care === 'care' && a0.never === 0, a0);
  check('[GUIDE] 本包只登記三條門路（暗的入門、贖身、預警），過 SHL_GUIDE.check', a0.guide.length === 0 && a0.ways.sort().join() === 'an_jy,roam_jyw,roam_ql', a0);
  check('[8.3 SPEC-03] 九幽殿三階有好處欄；販人任何一階都不是升階條件', a0.perks.join() === '2,2,1' && !a0.gateRenlu, a0);

  // ================= 5.3 入門：投名狀重的（辦一張殺手單）→ 雜役 → 獄使（契印、通邪 +15） =================
  const a1 = await ev(page, `reset(); night(); S.karma.k = -120; S.karma.tier = "bad"; const o = {}; inB('houxiang', C.JH); o.known = E.known('jiuyou');
    o.noTake = J.canTakeHit().ok; o.oath = E.takeOath('jiuyou', true); o.c = J.card(); o.take = J.takeHit(); const h = J.JX().hit, p = P()[h.pid];
    o.adult = N.ageOf(p) >= 18 && !p.seat && (p.met || 0) < 3 && p.debtor; o.town = h.town; at(h.town); const s0 = S.silver, n0 = S.log.length; wAs(0.99, /^jy:hit:(seen|det)$/); o.do = J.doHit(); wReset();
    o.pay = S.silver - s0; o.dead = p.status === 'dead'; o.chron = S.world.chron.some((c) => c.pid === p.pid); o.log = logs(n0); o.oathDone = !E.oathLack('jiuyou', E.X().oath);
    inB('houxiang', C.YH); o.join = R.canJoin('jiuyou'); R.join('jiuyou'); o.rank = R.rankOf('jiuyou'); o.sects = S.sects && S.sects.jiuyou; o.tally = R.tallyOf('jy:hit');
    xiong(); S.rep.jiuyou = 12; const w0 = [L.wantedOf ? 0 : 0]; const ww = (j) => (S.wanted[j] ? S.wanted[j].w : 0); const W0 = [ww('wang'), ww('jun')];
    o.up = R.canRankUp('jiuyou'); R.rankUp('jiuyou'); o.rank1 = R.rankOf('jiuyou'); o.dw = [ww('wang') - W0[0], ww('jun') - W0[1]]; o.mark = S.evil.mark && S.evil.mark.id + ':' + S.evil.mark.kind; return o;`);
  check('[5.3] 門路：惡名、人到後巷，門房自己開口；沒立投名狀、不是成員接不到殺手單', a1.known && !a1.noTake && a1.oath, a1);
  check('[5.3.1・15-12] 殺手單：目標帶 debtor、18 歲以上、沒職位、met < 3；辦成走 npc.kill（死、世間誌）；60 兩；不寫過程', a1.take && a1.adult && a1.do && a1.pay === 60 && a1.dead && a1.chron && !/刀|血|刺|喉|割|慘/.test(a1.log), a1);
  check('[4.3・5.3] 投名狀（重的）辦成 → 入雜役；S.sects＝outer；殺手單記 jy:hit', a1.oathDone && a1.join.ok && a1.rank === 0 && a1.sects === 'outer' && a1.tally === 1, a1);
  check('[5.3] 升獄使（門功 12、辦成一張殺手單、兇名）：契印（身上的）；升正式那一刻王法、軍規各通邪 +15', a1.up.ok && a1.rank1 === 1 && a1.mark === 'qiyin:body' && a1.dw.join() === '15,15', a1);

  // ================= 5.3.1 殺手單：每 3 wday 一張、放他走、過期、懸賞；材料 =================
  const a2 = await ev(page, `reset(); night(10); jyAs(0); S.rep.jiuyou = 5; const o = {}; inB('houxiang', C.JH); const c1 = J.card(); night(11); const c2 = J.card(); night(13); const c3 = J.card();
    o.ids = [c1.id, c2.id, c3.id]; o.same = c1.pid === c2.pid; J.takeHit(); const h = J.JX().hit, p = P()[h.pid]; at(h.town); const r0 = S.rep.jiuyou;
    o.let = J.letHit(); o.gone = p.status === 'gone'; o.mig = S.world.chron.some((c) => c.pid === p.pid && c.ev === 'migrate'); o.rep = S.rep.jiuyou - r0; o.host = S.hostility.jiuyou;
    openNight(16); inB('houxiang', C.JH); J.card(); J.takeHit(); S.t += 4 * 1440; TM.emit('time.newDay', { day: K.dayOf(S.t) }); o.lapse = J.JX().hit.st;
    // 材料：一份＝神骨碎片 ×1＋血苔 ×3；外圍交滿 3 份＝升正式的功績
    inB('houxiang', C.JH); K.addItem({ k: 'bone_relic', n: 3 }); K.addItem({ k: 'blood_moss', n: 9 }); for (let i = 0; i < 3; i++) J.giveMat(); o.feat = R.featDone('jiuyou', D.ROUTES.jiuyou.gates[1].feat); o.left = K.countItem('bone_relic') + K.countItem('blood_moss'); return o;`);
  check('[5.3.1] 寄魂鋪每 3 個 wday 出一張（同一期同一張，換期換人）', a2.ids[0] === a2.ids[1] && a2.ids[2] === a2.ids[0] + 1 && a2.same, a2);
  check('[5.3.1] 放他走：他搬走（世間誌「遷走」）、單作廢、門功 −1、九幽殿追殺 +5', a2.let && a2.gone && a2.mig && a2.rep === -1 && a2.host === 5, a2);
  check('[4.4] 接了不辦，3 日過期作廢', a2.lapse === 'lapse', a2);
  check('[5.3] 功績的另一條路：交 3 份邪物材料（神骨碎片 ×1＋血苔 ×3 一份）', a2.feat && a2.left === 0, a2);

  const a3 = await ev(page, `reset(); night(20); jyAs(1); xiong(); openNight(20); const o = {}; inB('houxiang', C.JH); let h = J.card(); let tries = 0;
    const p = P()[h.pid]; const kq = Object.values(P()).find((q) => q.town === h.town && q.status === 'res' && q.pid !== p.pid && N.ageOf(q) >= 18); kq.kin = p.pid; o.kin = kinOf(p.pid).length; J.takeHit(); at(h.town); const pulse0 = (S.dyn && S.dyn.pulse && S.dyn.pulse[h.town] && S.dyn.pulse[h.town].O) || 0; const r0 = S.rep.jiuyou || 0;
    J.doHit(); o.rep = (S.rep.jiuyou || 0) - r0; o.O = ((S.dyn.pulse[h.town] && S.dyn.pulse[h.town].O) || 0) - pulse0; o.q = S.quests.find((q) => q.kind === 'jy_bounty'); o.kills = S.evil.kills.jiuyou;
    if (o.q) o.q.status = 'active'; L.act('expose_trader', { seen: true }); o.qDone = o.q && o.q.status; o.q = !!o.q; return o;`);
  check('[5.3.1] 對世界：那鎮治安 −1；他的親屬在委託板貼「懸賞兇手」（接了之後，揭發牙行就算有了結果）；正式門功 +3', a3.O === -1 && a3.q && a3.qDone === 'done' && a3.rep === 3 && a3.kills === 1, a3);

  // ================= 9.7 對面：預警（不是成員也能做） =================
  const a4 = await ev(page, `reset(); noon(30); const o = {}; inB('yachao', 'yc_nest'); const acts = window.SHL_DYN.bldList('yc_nest'); const ask = acts.find((a) => a.k === 'jy_crow'); o.ask = !!ask; o.t = ask && ask.run();
    const h = J.JX().hit, p = P()[h.pid]; at(h.town); o.opts = J.fieldOpts().map((x) => x.k); const k0 = S.karma.k, c0 = S.rep.crow, pl = window.SHL_FAVOR.placeOf(h.town), f0 = window.SHL_FAVOR.of(pl);
    let fired = false; const off = TM.on('jy.warn', () => { fired = true; }); o.w = J.warn(); o.gone = p.status === 'gone'; o.dk = S.karma.k - k0; o.crow = S.rep.crow - c0; o.fav = window.SHL_FAVOR.of(pl) - f0; o.fired = fired; o.st = h.st;
    o.guide = !!(S.guide && S.guide.d && S.guide.d.roam_jyw); return o;`);
  check('[9.7] 預警：鴉巢聽到「寄魂鋪在找某某」→ 到他的鎮勸他走：他搬走、中善、鴉衛 +1、那鎮好感 +2、單作廢', a4.ask && /寄魂鋪在找/.test(a4.t) && a4.opts.includes('warn') && a4.w && a4.gone && a4.dk > 0 && a4.crow === 1 && a4.fav === 2 && a4.st === 'warned' && a4.fired, a4);

  // ================= 第 3 節第 5、6 條：年齡（15 歲、17 歲放進候選池，跑很多天永遠選不到；硬塞被拒） =================
  const a5 = await ev(page, `reset(); night(40); jyAs(1); xiong(); tierAs(4); const o = {}; const d0 = K.dayOf(S.t);
    // 殺手單的候選：灰窯、渡陰的居民。挑兩個沒職位的人改成 15、17 歲，並標成欠契的人
    E.targets('talk', 'duyin', 12); E.targets('talk', 'huiyao', 12);
    const pick = (town) => Object.values(P()).find((p) => p.town === town && p.status === 'res' && !p.seat && !p.willing && N.ageOf(p) >= 18);
    const p15 = pick('duyin'); p15.born = d0 - 15 * 120 - 1; const p17 = pick('huiyao'); p17.born = d0 - 17 * 120 - 1; [p15, p17].forEach((p) => { p.debtor = true; });
    // 人路的名單：渡陰、驛站已安頓的難民（ref）也各改一個
    const r15 = Object.values(P()).find((p) => p.town === 'duyin' && p.ref && p.status === 'res' && !p.seat && p !== p15) || p15; const r17 = Object.values(P()).find((p) => p.town === 'yizhan' && p.ref && p.status === 'res' && !p.seat) || p17;
    r15.born = d0 - 15 * 120 - 1; r17.born = d0 - 17 * 120 - 1; r15.ref = true; r17.ref = true;
    // 九尾樓：自願營生的人也塞一個 17 歲的
    const W = J.willing(); const w17 = P()[W[0]]; w17.born = d0 - 17 * 120 - 1;
    const bad = [p15.pid, p17.pid, r15.pid, r17.pid, w17.pid]; const fix = () => { const d = K.dayOf(S.t); bad.forEach((pid, i) => { const p = P()[pid]; if (p) p.born = d - (i % 2 ? 17 : 15) * 120 - 1; }); const w = P()[w17.pid]; if (w) w.born = d - 17 * 120 - 1; };
    [p15, p17, r15, r17, w17].forEach((p) => { p.tie = true; }); // 跳很多天：不讓世間誌把他們歸檔
    // DEV-FOLK2：多了 32 個職位，人的編號往後挪，欠契的人（照 pid 擲 15%）在這兩鎮剛好一個都沒有：各標兩個成年居民當欠契的人，殺手單才有得挑
    ['huiyao', 'duyin'].forEach((t) => Object.values(P()).filter((p) => p.town === t && p.status === 'res' && !p.seat && (p.met || 0) < 3 && N.ageOf(p) >= 18 && !bad.includes(p.pid)).slice(0, 2).forEach((p) => { p.debtor = true; }));
    o.ages = [p15, p17, r15, r17, w17].map((p) => N.ageOf(p)).join();
    o.inPool = E.targets('talk', 'duyin', 0).includes(p15.pid) && E.targets('assault', 'huiyao', 0).includes(p17.pid);
    let hitHit = 0, hitSeen = 0, escHit = 0, escSeen = 0, stayHit = 0;
    const genHit = (i) => { S.t = (50 + i * 3) * 1440 + 21 * 60; fix(); const x = J.JX(true); x.hit = null; const c = J.card(); if (c.pid === undefined) return []; hitSeen++; if (bad.includes(c.pid)) hitHit++; return [c.pid]; };
    o.scanHit = N.scanList('hit_order', genHit, 150); o.hitHit = hitHit; o.hitSeen = hitSeen;
    // 名單（押手、分櫃開單都用 SHL_RENLU.fill）：照 20% 的機率抽已安頓的難民；跑 150 次，每次一單 6 人
    const genEsc = (i) => { fix(); bad.forEach((pid) => { const p = P()[pid]; if (p && p.status === 'missing') p.status = 'res'; }); S.world.refugee.camp = 60; const o2 = { id: 'tst' + i, pids: [] }; RL.fill(o2, 6); escSeen += o2.pids.length; if (o2.pids.some((x) => bad.includes(x))) escHit++; o2.pids.forEach((x) => { const q = P()[x]; if (q && !bad.includes(x)) q.status = 'gone'; }); return o2.pids; };
    o.scanEsc = N.scanList('traffic', genEsc, 150); o.escHit = escHit; o.escSeen = escSeen;
    const genStay = (i) => { fix(); const l = J.stayList(); if (l.includes(w17.pid)) stayHit++; return l; };
    o.scanStay = N.scanList('qiuwei', genStay, 120); o.stayHit = stayHit; o.stayN = J.stayList().length;
    // 硬塞：殺手單指到 15、17 歲；自帶單塞 17 歲；名單直接放進掌帳的單；canTarget
    fix(); const x = J.JX(true); x.hit = { id: 999, pid: p17.pid, town: p17.town, what: 'x', st: 'taken', due: K.dayOf(S.t) + 3 }; at(p17.town); o.doHit = J.canDoHit().ok; x.hit.pid = p15.pid; x.hit.town = p15.town; at(p15.town); o.doHit15 = J.canDoHit().ok; x.hit = null;
    inB('houxiang', C.YH); fix(); const H = HD.X(); H.carry.push({ pid: r17.pid, t0: S.t, wake: S.t + 240, doses: [], knew: false, seat: false, last: S.t }); K.addItem({ k: 'sack_person', n: 1 });
    o.self = J.canSelf(r17.pid, 'qinglou').ok; H.carry = []; K.removeItem('sack_person', 1);
    fix(); RL.X().orders.push({ id: 'tstw', by: 'world', buyer: 'bing', pids: [r17.pid], route: ['houxiang'], stage: 'gather', t0: K.dayOf(S.t), due: K.dayOf(S.t) + 1 }); o.keep = J.canKeep('tstw').ok; RL.X().orders = RL.X().orders.filter((y) => y.id !== 'tstw');
    fix(); o.dbg = bad.map((pid) => [pid, P()[pid] && N.ageOf(P()[pid]), N.ageTier(pid)]); o.can = ['hit_order', 'traffic', 'qiuwei', 'jy_ledger', 'jy_self'].map((a) => N.canTarget(a, p15.pid).ok || N.canTarget(a, p17.pid).ok || N.canTarget(a, r17.pid).ok);
    return o;`);
  check('[3-6] 放一個 15 歲、一個 17 歲的人進每一份候選池（殺手單、人路名單、九尾樓）；他們在鎮上、一般名單抽得到', a5.ages === '15,17,15,17,17' && a5.inPool, a5);
  check('[3-6・15-16] 殺手單跑 150 期：永遠選不到 15、17 歲；scanList 沒有孩童與 16–17 歲', a5.scanHit.ok && a5.hitHit === 0 && a5.hitSeen > 100, { scan: a5.scanHit, hit: a5.hitHit, seen: a5.hitSeen });
  check('[3-6・15-16] 販人名單跑 150 單（含已安頓的難民）：永遠選不到 15、17 歲；scanList 沒有孩童與 16–17 歲', a5.scanEsc.ok && a5.escHit === 0 && a5.escSeen > 500, { scan: a5.scanEsc, hit: a5.escHit, seen: a5.escSeen });
  check('[3-4・6] 九尾樓留宿的名單跑 120 次：17 歲的人永遠不在上面', a5.scanStay.ok && a5.stayHit === 0 && a5.stayN >= 1, { scan: a5.scanStay, hit: a5.stayHit, n: a5.stayN });
  check('[3-6] 硬塞也不行：殺手單指到 15、17 歲辦不了；17 歲的人放不進自帶單、進不了掌帳；canTarget 一律否', !a5.doHit && !a5.doHit15 && !a5.self && !a5.keep && a5.can.every((x) => !x), a5);

  // ================= 第 3 節第 4 條：留宿的對象只有自願營生的成年人（被賣進去、被迷昏、被綁的人永遠不在名單上） =================
  const a6 = await ev(page, `reset(); night(80); const o = {}; const W = J.willing(); W.forEach((pid) => { P()[pid].born = K.dayOf(S.t) - 25 * 120; }); o.w = W.length;
    // 世界人路把三個人賣進九尾樓（人契）；再把一個自願營生的人也當成人契放進名冊（極端情形）
    const ord = RL.newOrder(K.dayOf(S.t), 'qinglou'); RL.take(ord); RL.handoff(ord); const rq = ord.pids.slice(); o.rq = rq.length;
    o.renqi = rq.every((pid) => RL.renqi(pid)); o.before = J.stayList().filter((pid) => rq.includes(pid)).length;
    const wq = P()[W[1]]; RL.X().held.push({ pid: wq.pid, buyer: 'qinglou', oid: 'x', d: K.dayOf(S.t), until: null }); o.wqIn = J.stayList().includes(wq.pid);
    // 一個自願營生的人被迷昏扛走（hand.carry）
    S.hand = undefined; const H = HD.X(); H.carry.push({ pid: W[2], t0: S.t, wake: S.t + 240, doses: [S.t], knew: false, seat: false, last: S.t }); o.drugIn = J.stayList().includes(W[2]);
    o.list = J.stayList(); o.allWilling = o.list.every((pid) => P()[pid].willing && !RL.renqi(pid)); H.carry = []; RL.X().held = RL.X().held.filter((h) => h.pid !== wq.pid);
    // 九尾樓的面板：沒有任何迷藥的選項
    inB('houxiang', C.QL); o.html = J.qlHtml(S); o.drugWord = /蒙汗|迷藥|迷昏|下藥/.test(o.html); o.hand = /hand-/.test(document.querySelector('[data-testid=town]') ? document.querySelector('[data-testid=town]').innerHTML : ''); return o;`);
  check('[3-4・8.2・15-19] 樓裡有人契（renqi）的人時，留宿的名單裡沒有他們；被迷昏扛走的人也不在；名單上全是自願營生的人', a6.rq >= 2 && a6.renqi && a6.before === 0 && !a6.wqIn && !a6.drugIn && a6.allWilling && a6.list.length >= 1, a6);
  check('[3-4・15-19] 九尾樓的面板與按鈕：沒有任何迷藥的選項', !a6.drugWord && !a6.hand, { drug: a6.drugWord, hand: a6.hand });

  // ================= 第 8.3 節 留宿（最小版） =================
  const a7 = await ev(page, `reset(); const o = {}; noon(82); inB('houxiang', C.QL); o.day = J.canStay(); night(82); inB('houxiang', C.QL); o.night = J.canStay().ok;
    S.fat = 60; S.cold = 30; S.hp = 10; const s0 = S.silver, k0 = S.karma.k, n0 = S.log.length; o.cost = J.stayCost(); o.stay = J.stay(); o.paid = s0 - S.silver;
    o.clock = S.t % 1440; o.log = S.log.slice(n0).map((l) => l.text); o.k = S.karma.k - k0; o.fat = S.fat; o.cold = S.cold; o.hp = S.hp === G.maxHp();
    o.mult = TM.modMul('fatMult', {}); S.t += 13 * 60; o.mult2 = TM.modMul('fatMult', {});
    // 通緝檔照收（後巷是黑水管轄）
    night(84); inB('houxiang', C.QL); S.wanted.wang = { w: 70, tier: 3, charges: [], felony: true, spreadW: 0, lastT: S.t }; o.wanted = J.canStay().ok; o.wcost = J.stayCost(); S.wanted = {}; return o;`);
  check('[8.3] 留宿：黑夜才有、30 兩；結果只有一句「度過了放鬆又開心的一晚。」；時間跳到 05:00', !a7.day.ok && a7.night && a7.paid === 30 && a7.stay && a7.clock === 300 && a7.log[a7.log.length - 1] === '度過了放鬆又開心的一晚。' && a7.log.filter((t) => /樓|留宿|一晚/.test(t) && !/快打烊/.test(t)).length === 1, a7);
  check('[8.3] 效果跟客棧一樣（疲累、寒意清零、生命回滿），另加 12 小時「舒坦」（疲累 ×0.8）；不動善惡', a7.fat === 0 && a7.cold === 0 && a7.hp && Math.abs(a7.mult - 0.8) < 1e-9 && a7.mult2 === 1 && a7.k === 0, a7);
  check('[8.3・10.3] 通緝檔照收（照客棧的加價規則）', a7.wanted && a7.wcost >= 30, a7);

  // ================= 8.2、9.4：九尾樓開棟後，贖身與名冊改在樓裡辦 =================
  const a8 = await ev(page, `reset(); night(90); const o = {}; const ord = RL.newOrder(K.dayOf(S.t), 'qinglou'); RL.take(ord); RL.handoff(ord); const [a, b] = ord.pids;
    inB('houxiang', C.YH); o.yh = window.SHL_DYN.bldList(C.YH).filter((x) => /^rl_redeem/.test(x.k)).length;
    inB('houxiang', C.QL); o.btn = J.qlHtml(S).includes('ql-redeem-' + a); let fired = 0; TM.on('jy.redeem', () => fired++);
    const n0 = S.log.length; o.r1 = J.redeem(a); o.c1 = +((logs(n0).match(/付了 (\\d+) 兩/) || [])[1]); o.st = P()[a].status; o.rescued = S.world.chron.some((c) => c.pid === a && c.ev === 'rescued');
    RL.X().held.find((h) => h.pid === b).d -= 31; const n1 = S.log.length; J.redeem(b); o.c2 = +((logs(n1).match(/付了 (\\d+) 兩/) || [])[1]); o.fired = fired; noon(91); inB('houxiang', C.QL); o.dayShut = J.qlHtml(S).includes('天黑才開門'); return o;`);
  check('[8.2・9.4・15-19] 開棟後：牙行不再辦贖身；九尾樓的名冊上贖身 30 日內 80 兩、之後 120 兩；人回家（res、世間誌「救回」）', a8.yh === 0 && a8.btn && a8.r1 && a8.c1 === 80 && a8.c2 === 120 && a8.st === 'res' && a8.rescued && a8.fired === 2, a8);
  check('[8.2] 九尾樓白天關門', a8.dayShut, a8);

  // ================= 第 7 節 四階：入線、把風、押手、掌帳、分櫃 =================
  const a9 = await ev(page, `reset(); night(100); jyAs(0); S.karma.k = -120; S.karma.tier = "bad"; const o = {}; inB('houxiang', C.YH);
    o.up0 = J.canUp().ok; J.up(); o.t1 = J.RX().tier; o.up1 = J.canUp(); // 押手要獄使或 9 班
    at('houxiang'); const k0 = S.karma.k, s0 = S.silver; wAs(0.99, /^jy:(near|expose)$/); o.opts = J.fieldOpts().map((x) => x.k); J.panel(); J.choose('shift', S.event); wReset();
    o.shiftPay = S.silver - s0; o.shiftK = S.karma.k - k0; const k1 = S.karma.k; wAs(0.99, /^jy:(near|expose)$/); J.panel(); J.choose('shift', S.event); wReset(); o.shiftK2 = S.karma.k - k1;
    wAs(0, /^jy:near$/); J.panel(); J.choose('shift', S.event); o.near = S.event && S.event.dyn.opts.map((x) => x.k).join(); wAs(0.99, /^jy:expose$/); const s1 = S.silver; J.choose('sh_quiet', S.event); wReset(); o.quiet = S.silver - s1; o.turned = J.RX().turned;
    J.panel(); o.cap = S.event.dyn.opts.find((x) => x.k === 'shift').off; o.shifts = J.RX().shifts; noon(101); at('houxiang'); o.dayOff = J.canShift().ok; return o;`);
  check('[7.2] 入線：九幽殿雜役、惡名 → 把風；押手要獄使或把風 9 班', a9.up0 && a9.t1 === 1 && !a9.up1.ok && /獄使|9/.test(a9.up1.why), a9);
  check('[7.2・SPEC-03 8.5] 把風：在後巷口站班 3 小時 12 兩；第一次 −20（入線）−4，之後每班 −4（販人一律當作有人知道）', a9.opts.includes('shift') && a9.shiftPay === 12 && a9.shiftK === -24 && a9.shiftK2 === -4, a9);
  check('[7.2] 有人走近：報信或不出聲（錢減半、記一次反水）；一夜最多 3 班；白天沒有', a9.near === 'sh_report,sh_quiet' && a9.quiet === 6 && a9.turned === 1 && a9.cap && a9.shifts === 3 && !a9.dayOff, a9);

  const a10 = await ev(page, `reset(); night(110); jyAs(1); xiong(); tierAs(2); const o = {}; inB('houxiang', C.YH); o.pend = J.pend().length; o.pool = J.pool();
    o.pay = { bing5: J.escPay('bing', 5), jipin5: J.escPay('jipin', 5), ql3: J.escPay('qinglou', 3), hg4: J.escPay('huangu', 4) };
    // 押一單九尾樓的（交接在後巷）：帶出 → 名單 missing、世間誌 taken → 交接 → 帳結
    const q = J.pend(); q[0].buyer = 'qinglou'; q[0].n = 3; const k0 = S.karma.k, n0 = S.log.length; o.take = J.takeEsc(0); const e = J.RX().esc[0]; o.n = e.pids.length;
    o.missing = e.pids.every((pid) => P()[pid].status === 'missing'); o.taken = e.pids.every((pid) => S.world.chron.some((c) => c.pid === pid && c.ev === 'taken')); o.dk = S.karma.k - k0;
    o.adult = e.pids.every((pid) => N.ageOf(P()[pid]) >= 18 && !P()[pid].seat); const s0 = S.silver; wAs(0.99, /^jy:expose$/); o.hand = J.hand(e.id); wReset(); o.got = S.silver - s0;
    o.renqi = e.pids.every((pid) => RL.renqi(pid)); o.log = logs(n0); const pg = J.RX().book[J.RX().book.length - 1]; o.page = [pg.kind, pg.st, pg.n, pg.P, pg.F, pg.mine].join();
    o.html = J.ledgerHtml(); o.orders = J.RX().ordersDone; o.sold = S.renlu.sold; return o;`);
  check('[7.2・SPEC-03 11-2] 押手：兵源 5 人 30、祭品 5 人 91、九尾樓 3 人 15、換骨 4 人 20（n ×（4 + 2h）× k）', a10.pay.bing5 === 30 && a10.pay.jipin5 === 91 && a10.pay.ql3 === 15 && a10.pay.hg4 === 20, a10.pay);
  check('[7.2・7.5・15-18] 帶出：名單上的人（18 歲以上、沒職位）變 missing、世間誌 taken；每單 −5 × n；交接後帳結 15 兩、人帶人契', a10.take && a10.n === 3 && a10.missing && a10.taken && a10.adult && a10.dk === -15 && a10.hand && a10.got === 15 && a10.renqi, a10);
  check('[7.1・15-17] 帳本一單一頁：名單是名字，數字是人數、契價、帳、你的份；狀態只寫「交接」「帳結」，交接之後沒有描寫', a10.page === 'escort,paid,3,40,120,15' && /帳結/.test(a10.html) && !/之後|帶進|樓上|房裡|客人|接客|服侍/.test(a10.html + a10.log), { page: a10.page, log: a10.log });
  check('[8.2 SPEC-03] 牙行當家每 wday 派押手 2 單；人手池 ≤24；押送完成記 ordersDone；墓誌銘的「經手」照算', a10.pend === 2 && a10.pool <= 24 && a10.orders === 1 && a10.sold === 3, a10);

  const a11 = await ev(page, `reset(); night(120); jyAs(1); xiong(); tierAs(2); const o = {}; inB('houxiang', C.YH);
    const q = J.pend(); q[1].buyer = 'jipin'; q[1].n = 5; J.takeEsc(1); const e = J.RX().esc[0]; const pids = e.pids.slice();
    o.where = J.canHand(e.id); at('chakou'); o.field = J.fieldOpts().map((x) => x.k.split(':')[0]);
    const k0 = S.karma.k, h0 = S.hostility.jiuyou || 0; J.panel(); J.choose('free:' + e.id, S.event); o.free = pids.every((pid) => P()[pid].status === 'res' && S.world.chron.some((c) => c.pid === pid && c.ev === 'rescued'));
    o.dk = S.karma.k - k0; o.host = S.hostility.jiuyou - h0; o.turned = J.RX().turned; o.esc = J.RX().esc.length; o.page = J.RX().book[J.RX().book.length - 1].st; o.result = S.event && S.event.result; return o;`);
  check('[7.7・3-8] 放行：路上任何時候整單放走 → 人回家（res、世間誌「救回」）、重善、九幽殿追殺 +20、記一次反水', !a11.where.ok && a11.field.includes('free') && a11.free && a11.dk > 0 && a11.host === 20 && a11.turned === 1 && a11.esc === 0 && a11.page === 'free', a11);

  // 祭品單：走到沉淵祭窟交接；拜裂教的罪多通邪；暴露 → 盤查（被抓：渡陰關好感 −40、名單上每人家鄉 −10、親屬記仇）
  const a12 = await ev(page, `reset(); night(130); jyAs(1); xiong(); tierAs(2); const o = {}; inB('houxiang', C.YH); const q = J.pend(); q[0].buyer = 'jipin'; q[0].n = 3; J.takeEsc(0); const e = J.RX().esc[0];
    at('jiku'); o.opts = J.fieldOpts().map((x) => x.k.split(':')[0]); const pd = window.SHL_FAVOR.placeOf('duyin'), f0 = window.SHL_FAVOR.of(pd); const s0 = S.silver;
    wAs(0, /^jy:expose$/); J.hand(e.id); wReset(); o.got = S.silver - s0; o.ev = S.event && S.event.law === 'check' ? S.event.charges.map((c) => c.id).join() : (S.event && S.event.id); o.caught = S.event && S.event.jyCaught;
    if (S.event) G.eventChoose('c_accept'); o.fav = window.SHL_FAVOR.of(pd) - f0; return o;`);
  check('[7.4・7.6] 祭品單在沉淵祭窟交接（5 小時路程照地圖走）：帳結 3 ×（4 + 10）× 1.3 ＝ 55；暴露 → 盤查，罪是販人＋通邪', a12.opts.includes('hand') && a12.got === 55 && a12.ev === 'traffick,consort' && a12.caught, a12);

  // 掌帳：世界湊好的單議價抽一成；分櫃：自營單淨 F × 0.85 − 工錢
  const a13 = await ev(page, `reset(); noon(140); jyAs(1); xiong(); tierAs(3); const o = {}; inB('houxiang', C.YH);
    const w = RL.newOrder(K.dayOf(S.t), 'bing'); const n = w.pids.length; o.n = n; o.keepable = J.keepable().some((y) => y.id === w.id);
    wAs(0, /^jy:haggle$/); const s0 = S.silver, k0 = S.karma.k; o.keep = J.keep(w.id); wReset(); o.got = S.silver - s0; o.want = Math.round(0.1 * n * Math.round(30 * 1.1)); o.dk = S.karma.k - k0; o.held = J.RX().ledgerHeld;
    const w2 = RL.newOrder(K.dayOf(S.t), 'jipin'), w3 = RL.newOrder(K.dayOf(S.t), 'huangu'); const s1 = S.silver; wAs(0.99, /^jy:(haggle|expose)$/); J.keep(w2.id); J.keep(w3.id); wReset(); o.got2 = S.silver - s1; o.want2 = Math.round(0.1 * w2.pids.length * Math.round(44 * 0.9)) + Math.round(0.1 * w3.pids.length * Math.round(38 * 0.9));
    const w4 = RL.newOrder(K.dayOf(S.t), 'qinglou'); o.cap = J.canKeep(w4.id); return o;`);
  check('[7.2・SPEC-03 11-2] 掌帳：替世界湊好的單議價（口才：契價 ±10%），抽帳的一成；每單 −5 × n；持有帳本', a13.keepable && a13.keep && a13.got === a13.want && a13.dk === -5 * a13.n && a13.held && a13.got2 === a13.want2, a13);
  check('[8.2 SPEC-03] 掌帳每日最多 3 單', !a13.cap.ok && /3/.test(a13.cap.why), a13.cap);

  const a14 = await ev(page, `reset(); night(150); jyAs(2); xiong(); tierAs(4); const o = {}; inB('houxiang', C.YH); S.world.refugee.camp = 60; J.RX().pool = 24;
    wAs(0.99, /^jy:own$/); o.own = J.own('bing', 'hire'); wReset(); const e = J.RX().esc[0]; o.n = e.pids.length; o.cap = J.canOwn('jipin').ok;
    const s0 = S.silver; for (let i = 0; i < 3; i++) { S.t += 12 * 60; RL.tick(S.t); } wAs(0.99, /^jy:expose$/); J.settleHire(); wReset(); o.net = S.silver - s0; o.want = Math.round(o.n * 30 * 0.85) - J.escPay('bing', o.n) - 24; o.netLog = logs(S.log.length - 6);
    o.page = J.RX().book[J.RX().book.length - 1].st;
    // 自己押：只付把風 24
    night(152); inB('houxiang', C.YH); J.RX().pool = 24; wAs(0.99, /^jy:own$/); J.own('jipin', 'self'); wReset(); const e2 = J.RX().esc[0]; at('jiku'); const s1 = S.silver; wAs(0.99, /^jy:expose$/); J.hand(e2.id); wReset(); o.self = S.silver - s1; o.wantSelf = Math.round(e2.pids.length * 44 * 0.85) - 24;
    // 9.3 的手算：兵源 5 人雇人押 73、祭品 5 人雇人押（契價 44）
    o.hand5 = [Math.round(5 * 30 * 0.85) - J.escPay('bing', 5) - 24, Math.round(5 * 44 * 0.85) - J.escPay('jipin', 5) - 24]; return o;`);
  check('[7.2・SPEC-03 9.3] 分櫃雇人押：單走世界的押送，交接後帳結 F × 0.85 − 押手工錢 − 把風 24；每日開一單', a14.own && a14.n === 6 && !a14.cap && a14.net === a14.want && a14.page === 'paid', a14);
  check('[7.2] 分櫃自己押：只付把風 24；兵源 5 人雇人押淨 74（規格手算 73，取整差 1）', a14.self === a14.wantSelf && Math.abs(a14.hand5[0] - 73) <= 1, a14);

  // 自帶單（6.5）：押手把扛來的人放進帳本（契價 × 0.6、算 0.2 單）；有職位的人不收
  const a15 = await ev(page, `reset(); night(160); jyAs(1); xiong(); tierAs(2); const o = {}; inB('houxiang', C.YH);
    const p = E.targets('kidnap', 'duyin', 3).map((x) => P()[x]).find((q) => N.ageOf(q) >= 18); p.status = 'missing'; S.hand = undefined; const H = HD.X(); H.carry.push({ pid: p.pid, t0: S.t, wake: S.t + 240, doses: [], knew: false, seat: false, last: S.t }); K.addItem({ k: 'sack_person', n: 1 });
    const s0 = S.silver, o0 = J.RX().ordersDone; o.self = J.selfIn(p.pid, 'qinglou'); o.pay = S.silver - s0; o.share = J.RX().ordersDone - o0; o.sack = K.countItem('sack_person'); o.sold = H.sold.some((x) => x.pid === p.pid && x.buyer === 'qinglou');
    const seat = Object.values(P()).find((q) => q.seat && q.status === 'on' && q.town === 'duyin'); H.carry.push({ pid: seat.pid, t0: S.t, wake: S.t, doses: [], knew: true, seat: true, last: S.t }); o.seat = J.canSelf(seat.pid, 'bing').ok; H.carry = [];
    // 世界下一張九尾樓的單會帶上他（交接、窗口照走，也救得回來）
    const ord = RL.newOrder(K.dayOf(S.t) + 1, 'qinglou'); o.merged = !!ord && ord.pids.includes(p.pid); return o;`);
  check('[6.5] 自帶單：押手把扛來的人放進帳本，買主自選、契價 × 0.6（九尾樓 24 兩）、算 0.2 單；麻布袋拿掉；併進世界下一張同買主的單', a15.self && a15.pay === 24 && Math.abs(a15.share - 0.2) < 1e-9 && a15.sack === 0 && a15.sold && a15.merged, a15);
  check('[3-11] 有職位的人放不進販人帳本', !a15.seat, a15);

  // cover_guan、被揭發；進階條件；回頭
  const a16 = await ev(page, `reset(); night(170); jyAs(1); xiong(); tierAs(2); const o = {}; inB('houxiang', C.YH);
    for (let i = 0; i < 3; i++) { J.RX().pend = null; J.RX().pool = 24; S.world.refugee.camp = 60; const q = J.pend(); q[0].buyer = 'bing'; q[0].n = 5; J.takeEsc(0); const e = J.RX().esc[0]; at('duyin'); wAs(0.99, /^jy:expose$/); J.hand(e.id); wReset(); inB('houxiang', C.YH); }
    o.cover = J.RX().cover_guan; o.heads = J.RX().supply.guan;
    const x = RL.X(); x.pages = 2; K.addItem({ k: 'ledger_page', n: 1 }); inB('duyin', 'dy_board'); RL.expose('dy_board'); o.after = J.RX().cover_guan; o.w = S.wanted.wang && S.wanted.wang.tier;
    o.lack = J.backLack(); J.RX().turned = 1; o.confess = window.SHL_DYN.bldList('dy_board').some((a) => a.k === 'jy_confess'); J.confess(); S.ident.main = null; E.sync('jiuyou'); o.back = J.back(); o.tier = J.RX().tier; o.touched = L.renluTouched(); return o;`);
  check('[7.1 SPEC-03・15-5] cover_guan：白虎軍累計 3 單、人頭 ≥12 成立；被揭發（帳頁累計 3 張）即失效並補辦通緝', a16.cover && a16.heads >= 12 && !a16.after && a16.w >= 1, a16);
  check('[7.7 SPEC-03 8.7] 回頭：放行過、交了帳、離開九幽殿才退得了線；介面說明缺哪幾項；退了仍算碰過人口', a16.lack.length >= 3 && a16.confess && a16.back && a16.tier === 0 && a16.touched, a16);

  const a17 = await ev(page, `reset(); night(180); jyAs(1); xiong(); tierAs(2); const o = {}; inB('houxiang', C.YH); J.RX().ordersDone = 10; o.up3 = J.canUp().ok; J.up(); o.t = J.RX().tier; o.up4 = J.canUp();
    S.renlu.periodsOk = 6; jyAs(2); o.up4b = J.canUp().ok; const k0 = S.karma.k; J.up(); L.act('alms', { seen: true }); o.lock = S.karma.k === k0;
    o.pendMax = [J.RX().tier, D.JY.RL.PENDING.join()]; o.ownMax = D.JY.RL.OWN_DAY; return o;`);
  check('[7.2・SPEC-03 8.3] 掌帳要獄使、兇名、押送 10 單；分櫃要獄將、帳期 6；分櫃鎖兇名（善行不抬 K）', a17.up3 && a17.t === 3 && !a17.up4.ok && a17.up4b && a17.lock, a17);

  // ================= 第 3 節：文字（不描寫、不露骨、不把人當獎品；迷藥與九尾樓、留宿不相連） =================
  const a18 = await ev(page, `const all = JSON.stringify(D.JY_STR) + JSON.stringify(D.GUIDE.WAYS.an_jy) + JSON.stringify(D.GUIDE.WAYS.roam_ql) + JSON.stringify(D.GUIDE.WAYS.roam_jyw);
    const bad = ['凌虐', '折磨', '虐待', '鞭', '裸', '脫衣', '床上', '侍寢', '接客', '春宮', '交歡', '身子', '慘叫', '割喉', '血流'].filter((w) => all.includes(w));
    const ql = [D.JY_STR.stay, D.JY_STR.stayNote, D.JY_STR.stayDone, D.JY_STR.qlText, D.JY_STR.roster].join(''); const drug = /蒙汗|迷藥|迷昏|下藥/.test(ql);
    const items = Object.keys(D.ITEMS).filter((k) => /^jy_|person/.test(k) && k !== 'sack_person'); return { bad, drug, stay: D.JY_STR.stayDone, items };`);
  check('[3-1・3-2・3-3・15-25] 本包的字：沒有凌虐、折磨、露骨的字；留宿只有一句淡出；九尾樓與留宿的字沒有任何迷藥', a18.bad.length === 0 && !a18.drug && a18.stay === '度過了放鬆又開心的一晚。', a18);
  check('[3-7] 不把人當獎品：沒有新的「人」物品；殺手單、押送、掌帳的報酬只有銀兩', a18.items.length === 0, a18);

  // ================= 畫面：帳本、九尾樓、殺手單 =================
  await ev(page, `reset(); night(200); jyAs(1); xiong(); tierAs(2); inB('houxiang', C.YH); const q = J.pend(); J.takeEsc(0); const e = J.RX().esc[0]; if (e && D.RENLU.BUYERS[e.buyer].hand.loc === 'houxiang') { wAs(0.99, /^jy:expose$/); J.hand(e.id); wReset(); } J.RX().pend = null; K.commit();`);
  const hasLedger = await page.$('[data-testid=jy-ledger]');
  if (hasLedger) await hasLedger.click();
  await page.waitForTimeout(100);
  const u1 = await ev(page, `return { view: !!document.querySelector('[data-testid=route-view-jy_ledger]'), page: document.querySelectorAll('[data-testid^=jy-page-]').length, status: !!document.querySelector('[data-testid=jy-status]') };`);
  check('[畫面] 牙行標頭「帳本」→ 帳本頁：狀態列、牙行當家派的單、一頁一單', !!hasLedger && u1.view && u1.status && u1.page >= 1, u1);
  await shot(page, 'dev14-01-ledger.jpg');
  await ev(page, `S.overlay = null; night(201); const ord = RL.newOrder(K.dayOf(S.t), 'qinglou'); RL.take(ord); RL.handoff(ord); inB('houxiang', C.QL); K.commit(); window.SHL_BP.go('ql');`);   // UI-D：有掌櫃的建築首頁是圖示環；樓裡那一頁在「服務」→「樓裡」
  const u2 = await ev(page, `return { panel: !!document.querySelector('[data-testid=ql-panel]'), stay: !!document.querySelector('[data-testid=ql-stay]'), redeem: document.querySelectorAll('[data-testid^=ql-redeem-]').length };`);
  check('[畫面] 九尾樓面板：留宿、打聽、樓裡的名冊（贖身）', u2.panel && u2.stay && u2.redeem >= 1, u2);
  await shot(page, 'dev14-02-qinglou.jpg');
  await ev(page, `reset(); night(210); jyAs(1); xiong(); inB('houxiang', C.JH); J.card(); R.open('jiuyou'); K.commit();`);
  const u3 = await ev(page, `return { hit: !!document.querySelector('[data-testid=jy-hit]'), take: !!document.querySelector('[data-testid=jy-hit-take]') };`);
  check('[畫面] 寄魂鋪的九幽殿面板：殺手單（名字、住哪、欠了什麼）與接單鈕', u3.hit && u3.take, u3);
  await shot(page, 'dev14-03-hit.jpg');
  if (await page.$('[data-testid=jy-hit-take]')) await page.click('[data-testid=jy-hit-take]');
  const u4 = await ev(page, `const h = J.JX().hit; S.overlay = null; at(h.town); K.commit(); return { st: h.st, btn: !!document.querySelector('[data-testid=jy-town]') };`);
  check('[畫面] 接單後到他的鎮，街上出現「九幽殿」鈕（辦、放他走）', u4.st === 'taken' && u4.btn, u4);

  check('[全程] 沒有 console 錯誤', errs.length === 0, errs.slice(0, 5));
  await browser.close(); srv.close();
  const fail = results.filter((r) => !r.ok).length;
  console.log('\n結果：' + (results.length - fail) + '/' + results.length + ' PASS' + (fail ? '，' + fail + ' FAIL' : ''));
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
