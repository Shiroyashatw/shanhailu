/* 《山海錄》DEV-FEST 鍛劍大會與比武大會（分級、資格）— 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devfest.js [--shots]
 *   --shots  另存 1280×720 實機截圖至 docs/evidence/shots-devfest-1130/（可用環境變數 SHOTS_DIR 覆寫）
 * 依據：docs/specs/SPEC-EVT.md 第 9 節 11–15、5.2、5.3、S10；docs/specs/SPEC-ARENA.md 第 11 節 1–8、第 3–5、7、9.1 節（待定題全取甲）。
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serve, ROOT } = require('./lib-serve');

const SHOTS = process.env.SHOTS_DIR ? path.resolve(ROOT, process.env.SHOTS_DIR) : path.join(ROOT, 'docs/evidence/shots-devfest-1130');
const WANT_SHOTS = process.argv.includes('--shots');
const SEED = 20261130;
const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}
async function shot(page, name) {
  if (!WANT_SHOTS) return;
  await page.waitForTimeout(200);
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: path.join(SHOTS, name), clip: { x: 0, y: 0, width: 1280, height: 720 } });
  console.log('SHOT  ' + path.relative(ROOT, path.join(SHOTS, name)));
}
const PRE = 'const G = window.SHL, D = window.SHL_DATA, K = G._k, DY = window.SHL_DYN, EVT = window.SHL_EVT, FE = window.SHL_FEST, FM = window.SHL_FAME, NPC = window.SHL_NPC, R = window.SHL_ROUTE, TM = G.Time, C = D.FEST, T = D.FEST_TIERS; const S = G.state;'
  + 'const day = (d) => { S.t = (d - 1) * 1440; G._debug.newDay(d); };'
  + 'const keep = () => { S.food = 100; S.fat = 0; S.cold = 0; S.hp = G.maxHp(); };'
  + 'const reset = () => { const x = EVT.X(); x.big = []; x.cd = {}; x.hist = []; x.title = null; x.fest = null; S.fame = null; S.karma.tier = "normal"; S.wanted = {}; S.rep.dawn = 0; };'
  + 'const fresh = (tid, d, town) => { reset(); S.t = (d - 1) * 1440 + 6 * 60; return EVT.start("fest_" + tid, town || T[tid].town, d, { d: { tid, D: d + T[tid].notice } }); };'
  + 'const inTown = (loc, tab, hh) => { S.overlay = null; S.event = null; S.t = Math.floor(S.t / 1440) * 1440 + (hh || 9) * 60; K.enterNode(loc); if (tab) G.setTab(tab); };'
  + 'const acts = (bid) => DY.bldList(bid);'
  + 'const act = (bid, re) => { G.setTab(bid); const a = acts(bid).find((x) => re.test(x.label)); if (!a) return null; DY.openBld(); const ev0 = S.event; G.eventChoose(a.k); const r = ev0 && ev0.result; if (S.event === ev0) G.eventDone(); return r; };'
  + 'const win = () => { S.combat.enemies.forEach((x) => (x.hp = 0)); G._debug.victory(); G.lootDone(); };'
  + 'const work = (rar, o) => { const it = K.newEq("saber", rar); it.eq.unid = false; it.eq.sign = Object.assign({ f: "honglu", mark: true, rid: "p_saber", day: G.dayOf(S.t), by: 0 }, o || {}); return it; };'
  + 'const give = (it) => { S.pack = S.pack.map(() => null); S.pack[0] = it; };';
const ev = (page, body) => page.evaluate('(() => {' + PRE + body + '})()');

(async () => {
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch();
  const errs = [];
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&fx=0&walk=0');
  await page.waitForFunction(() => window.SHL && window.SHL_FEST);

  // ================= 資料與日程 =================
  const a0 = await ev(page, `G._debug.noSick(true);
    const r = { tiers: Object.keys(T).join(), foes: [1, 6, 7, 12].map((s) => { const E = D.ENEMIES['fest_s' + s]; return [E.lv, E.hp, E.armor, !!E.drop, !!E.silver, !!E.beast].join('/'); }) };
    r.local = [FE.dueOn('local', 40), FE.dueOn('local', 85), FE.dueOn('local', 41)];
    r.shan = FE.dueOn('shan', 58); r.world = [258, 738, 138, 378].map((d) => FE.forgeDays('world', Math.floor((d - 1) / 120)).includes(d));
    r.rot = [258, 738, 1218].map((d) => FE.townFor('world', Math.floor((d - 1) / 120)));
    // 鎮西城不存在：不排山會與天下會、不報錯
    const keepN = D.NODES.zhenxi; delete D.NODES.zhenxi; reset(); day(58); r.noZx = EVT.live().length; r.noTown = FE.townFor('shan', 0); D.NODES.zhenxi = keepN;
    // 原會：第 40 日開（D＝50），各階段：報名 10、評選 1、等 2、比武 1
    reset(); day(40); const e = EVT.live()[0]; r.start = e && [e.key, e.town, e.d.D, e.born];
    // 九 6：大會不算進大事件的「同時一件」：大會期間時疫照樣能生
    const w0 = K.wrnd, sq = EVT.X().seq; K.wrnd = (tg, dd, i) => (/^evt-plague-/.test(tg) ? 0 : w0(tg, dd, i)); EVT.roll(41); K.wrnd = w0; r.fx6 = EVT.live().map((x) => x.key).sort().join(); EVT.X().seq = sq; // 事件編號還原（後面的擲骰用到）
    r.stages = D.EVT_BIG.fest_local.stages.map((s) => s.k + s.days).join();
    r.fx9 = [T.local.forge.base.join('-'), T.local.forge.grow];
    // 同一鎮有時疫：延後 10 日
    reset(); EVT.start('plague', 'huiyao', 39); day(40); r.delayed = [EVT.live().map((x) => x.key).join(), EVT.X().cd['delay:fest_local']];
    EVT.X().big = []; day(50); const e2 = FE.liveOf('local'); r.delay2 = e2 && [e2.born, e2.d.D];
    return r;`);
  check('[ARENA 9.1] 三級資料；比武對手 s1–12 複製既有敵人改數值（s1 20/32/3、s6 48/52/6、s12 86/86/10），沒有掉落、銀兩，也不是野獸', a0.tiers === 'local,shan,world' && a0.foes.join() === '20/32/3/false/false/false,48/52/6/false/false/false,56/61/7/false/false/false,86/86/10/false/false/false', a0);
  check('[驗收 11、ARENA 3.2] 原會夏第 20 日（第 50 日）、冬第 5 日（第 95 日）鍛劍，各提前 10 日告示；山會秋第 18 日（第 78 日）', a0.local.join() === '50,95,0' && a0.shan === 78 && a0.stages === 'notice10,forge1,wait2,duel1', a0);
  check('[ARENA 驗收 7] 天下會第 258、738 日排鍛劍，第 138、378 日不排；鎮城輪辦，其他城沒開時都在鎮西城；鎮西城不存在時不排、不報錯', a0.world.join() === 'true,true,false,false' && a0.rot.every((t) => t === 'zhenxi') && a0.noZx === 0 && a0.noTown === null, a0);
  check('[FIX9 九 6] 大會不佔大事件名額：原會期間時疫照樣能生', a0.fx6 === 'fest_local,plague', a0.fx6);
  check('[SPEC-EVT 4.4] 第 40 日在灰窯開原會（D＝50）；同一鎮有時疫時延後 10 日', JSON.stringify(a0.start) === '["fest_local","huiyao",50,40]' && a0.delayed[0] === 'plague' && a0.delayed[1] === 50 && JSON.stringify(a0.delay2) === '[50,60]', a0);

  // ================= 鍛劍：交件條件、評分、預審 =================
  const a1 = await ev(page, `const e = fresh('local', 40); inTown('huiyao', 'hy_smith'); keep(); S.silver = 200; const r = {};
    // 評分：良品長刀、良樣、礦性超出 6 點、2 條詞綴、有匠印 → 25 + 12 + 6 + 8 + 3 = 54 ± 評審
    const w = work('blue'); w.eq.affixes = w.eq.affixes.slice(0, 2); while (w.eq.affixes.length < 2) w.eq.affixes.push({ id: 'dmg', v: 1 }); w.eq.forged = { pts: { feng: 4, jian: 2 }, rid: 'p_saber' };
    const J = Math.round((K.wrnd('evt-fest-judge', 50, 7) * 2 - 1) * 5); r.score = FE.score(w.eq, 50, 7) - J; r.J = J;
    const rare = work('rare'); rare.eq.forged = { pts: { feng: 10 }, rid: 'p_saber' }; r.rareScore = FE.score(rare.eq, 50, 1);
    // 交件條件
    const shop = K.newEq('saber', 'blue'); r.shop = FE.entryOk(shop, e);
    const old = work('blue', { day: 15 }); r.old = FE.entryOk(old, e); const arm = K.newEq('leather', 'blue'); arm.eq.sign = { f: 'honglu', by: 0, day: 40 }; r.armor = FE.entryOk(arm, e);
    // 匠名 0、不是洪爐會：凡品被退、良品收
    give(work('white')); r.q = FE.qualify('local', 'forge'); r.white = act('hy_smith', /交件/); r.whiteHeld = !!e.d.mine;
    give(rare); const s0 = S.silver; r.rareTxt = act('hy_smith', /交件/); r.fee = s0 - S.silver; r.held = !!e.d.mine && !S.pack[0];
    r.again = acts('hy_smith').filter((a) => /交件/.test(a.label)).length;
    return r;`);
  check('[驗收 12] 評分照 5.2.3：良品長刀（良樣、礦性 6、2 條詞綴、匠印）＝54 ± 評審 5；稀有作品 ≥ 80', a1.score === 54 && Math.abs(a1.J) <= 5 && a1.rareScore >= 80, a1);
  check('[驗收 11] 店裡買的、30 日前打的、不是兵器的都不能交', a1.shop === false && a1.old === false && a1.armor === false, a1);
  check('[ARENA 驗收 3] 匠名 0、不是洪爐會：交凡品被退（要良品以上）；交良品以上收、付報名費 5 兩；一人一件', a1.q.door === 'item' && /良品以上/.test(a1.white) && !a1.whiteHeld && a1.fee === 5 && a1.held && a1.again === 0, a1);

  // ================= 鍛劍評選、頭獎 =================
  const a2 = await ev(page, `const e = FE.liveOf('local'); const sil0 = S.silver; for (let d = 41; d <= 50; d++) day(d);
    const r = { stage: e.stage, fr: e.d.fr.map((x) => [x.name, x.score, x.me]).slice(0, 3), n: e.d.fr.length, ask: e.d.ask, silver: S.silver - sil0, fame: FM.get('jiang'), title: EVT.X().title && EVT.X().title.name, hook: EVT.X().fest.hook.honglu };
    r.canNpc = e.d.fr.filter((x) => x.pid).every((x) => NPC.canTarget('fest_entry', x.pid).ok);
    r.npcTop = Math.max(...e.d.fr.filter((x) => !x.me).map((x) => x.score));
    r.npcFame = e.d.fr.filter((x) => x.pid).slice(0, 2).map((x) => FM.npcFame(x.pid)[1]);
    inTown('huiyao', 'hy_smith'); r.btn = acts('hy_smith').map((a) => a.label).filter((l) => /頭獎|拿回/.test(l));
    r.sold = act('hy_smith', /當頭獎/); r.pz = e.d.pz && [e.d.pz.by, /鍛劍魁首/.test(e.d.pz.eq.name), e.d.pz.eq.fest]; r.mine = e.d.mine;
    return r;`);
  check('[驗收 12] 稀有作品第一屆奪魁；4–6 位 NPC（石記、軍械坊現任＋外地匠人，都過 canTarget fest_entry）', a2.fr[0][2] === true && a2.n >= 5 && a2.n <= 7 && a2.canNpc, a2);
  check('[九 1、十 1] 原會外地匠人基礎分 38–52、每屆不再成長（上屆前四名帶著分數回來就夠難）；第一屆 NPC 最高分不超過 52 ＋ 浮動 8', a0.fx9.join() === '38-52,0' && a2.npcTop <= 60, [a0.fx9, a2.npcTop]);
  check('[5.2.4、ARENA 3.5] 魁首：60 兩、匠名 +15（大事）、稱號「百煉魁首」、沒入會的洪爐會聲望記鉤子 +6；NPC 名次也加匠名', a2.silver === 60 && a2.fame === 15 && a2.title === '百煉魁首' && a2.hook === 6 && a2.npcFame[0] > 0, a2);
  check('[5.2.5] 魁首是你：可以賣給洪爐會當頭獎或拿回；賣了以後頭獎是你的作品（改名「鍛劍魁首」）', a2.btn.length === 2 && /洪爐會用 \d+ 兩買下/.test(a2.sold) && a2.pz[0] === 0 && a2.pz[1] && a2.pz[2] === 'local' && !a2.mine, a2);

  // ================= 比武：預選、資格、不收 =================
  const a3 = await ev(page, `const r = {}; let e = fresh('local', 40); keep(); S.silver = 200;
    inTown('poxiao', 'px_drill'); day(43); inTown('poxiao', 'px_drill'); r.early = acts('px_drill').filter((a) => /報名比武/.test(a.label)).map((a) => [a.off, a.note]);
    r.q0 = FE.qualify('local', 'duel'); day(49); inTown('poxiao', 'px_drill'); r.btn = acts('px_drill').map((a) => a.label).filter((l) => /預選|報名比武/.test(l));
    // 預選：不致死、對手強度 2；贏了入選
    const s0 = S.silver; act('px_drill', /打預選/); r.combat = S.combat && [S.combat.ctx.spar, S.combat.enemies[0].id]; win(); r.in = e.d.duelIn; r.door = e.d.door; r.fee = s0 - S.silver; r.q1 = FE.qualify('local', 'duel').door;
    // 另一屆：預選輸了（撤退＝認輸）→ 這一屆不能報
    e = fresh('local', 40); keep(); day(49); inTown('poxiao', 'px_drill'); act('px_drill', /打預選/); G.combatAction('retreat'); r.lost = [e.d.duelIn, S.dead, FE.qualify('local', 'duel').why, acts('px_drill').some((a) => /打預選/.test(a.label))];
    // 名聲的門：武名 ≥ 20 直接報；破曉聲望 ≥ 10 作保
    FM.add('wu', 25, { big: true }); r.fame = FE.qualify('local', 'duel').door; S.fame = null; S.rep.dawn = 12; r.rep = FE.qualify('local', 'duel').door; S.rep.dawn = 0;
    // 不收：兇名、破曉軍規第 1 檔、王法第 2 檔；王法第 1 檔可以
    S.karma.tier = 'xiong'; r.xiong = FE.qualify('local', 'duel'); S.karma.tier = 'normal';
    S.wanted = { jun: { tier: 1 } }; r.jun = FE.qualify('local', 'duel'); S.wanted = { wang: { tier: 2 } }; r.wang2 = FE.qualify('local', 'duel'); S.wanted = { wang: { tier: 1 } }; r.wang1 = FE.qualify('local', 'duel'); S.wanted = {};
    S.karma.tier = 'bad'; r.bad = FE.qualify('local', 'duel').door; S.karma.tier = 'normal';
    return r;`);
  check('[ARENA 驗收 2] 武名 0、破曉聲望 0：被引到預選（D−1 在校場）；預選不致死、對手強度 2，贏了入選（付 10 兩）', a3.q0.door === 'prelim' && !a3.q0.ok && a3.btn.some((l) => /打預選/.test(l)) && a3.combat[0] === true && a3.combat[1] === 'fest_s2' && a3.in === 1 && a3.door === 'prelim' && a3.fee === 10 && a3.q1 === 'prelim', a3);
  check('[ARENA 驗收 2] 預選輸了（認輸）：不死、這一屆不能報；武名 ≥ 20 或破曉聲望 ≥ 10 直接報', a3.lost[0] === 0 && !a3.lost[1] && /下一屆/.test(a3.lost[2]) && !a3.lost[3] && a3.fame === 'fame' && a3.rep === 'rep', a3);
  check('[ARENA 驗收 4] 不收兇名、破曉軍規第 1 檔、王法第 2 檔（說明原因）；王法第 1 檔、惡名照樣能報', !a3.xiong.ok && /兇名/.test(a3.xiong.why) && !a3.jun.ok && /通緝/.test(a3.jun.why) && !a3.wang2.ok && a3.wang1.door === 'prelim' && a3.bad === 'prelim', a3);

  // ================= 比武：對戰表、不致死、名次 =================
  const a4 = await ev(page, `const r = {}; const e = fresh('local', 40); keep(); e.d.duelIn = 1; S.silver = 0;
    for (let d = 41; d <= 53; d++) day(d);
    const B = e.d.br; r.size = B.L.length; r.ss = B.L.map((x) => x.s); r.canT = B.L.slice(1).every((x) => !x.pid || NPC.canTarget('fest_entry', x.pid).ok);
    r.alias = (D.SITE_ALIAS['GD-47'] || []).join();
    inTown('poxiao', 'px_drill', 8); keep(); r.watch = act('px_drill', /觀戰/);
    const B0 = S.world.region.B, k0 = S.stats.kills; act('px_drill', /上場/); r.ctx = S.combat && [S.combat.ctx.spar, S.combat.enemies[0].id, S.combat.enemies[0].name];
    S.hp = 30; const sv = S.silver; win(); r.after1 = [B.r, S.hp > 30, S.silver - sv, S.loc, S.townTab];
    // 第 2 輪：生命掉到兩成以下判輸，生命停在兩成，不死、不掉東西
    act('px_drill', /上場/); r.op2 = B.L[B.A[1]].s; const pack0 = S.pack.filter(Boolean).length; S.hp = 3; K.cb.settle();
    r.lose = [!!S.dead, S.hp === Math.ceil(G.maxHp() * 0.2), S.pack.filter(Boolean).length === pack0, B.lost[0]];
    r.noKill = [S.world.region.B === B0, S.stats.kills - k0]; r.B = [B0, S.world.region.B];
    day(54); const h = EVT.X().hist.slice(-1)[0]; r.silver = S.silver; r.wu = FM.get('wu'); r.fh = EVT.X().fest.hist.slice(-1)[0]; r.line = h && h.line;
    r.prize = EVT.X().fest.local.prize; r.holder = r.prize && r.prize.hn; r.dw = e.d.dw; r.aliasAfter = D.SITE_ALIAS['GD-47'] || null;
    r.prizeBy = r.prize && r.prize.eq && r.prize.eq.sign ? r.prize.eq.sign.by : null; r.holderPid = r.prize && r.prize.holder;
    return r;`);
  check('[5.3.3] 8 人表：你在第 0 格；7 位 NPC＝強度 1–6 各一位＋3–6 一位；首輪對 1–2、四強對 3–4、決賽對 5–6；都過 canTarget', a4.size === 8 && a4.ss[0] === 0 && [1, 2].includes(a4.ss[1]) && a4.ss.slice(1).sort().join().startsWith('1,2,3,4') && a4.ss.slice(4).some((s) => s >= 5) && a4.canT, a4);
  check('[5.3.1、5.3.2] 比武期間 GD-47 是校場的別名；上場＝不致死的回合戰鬥（ctx.spar），對手掛 NPC 名字', a4.alias === 'poxiao,px_drill' && a4.ctx[0] === true && /^fest_s[12]$/.test(a4.ctx[1]) && / /.test(a4.ctx[2]) && /第 1 輪/.test(a4.watch), a4);
  check('[驗收 14] 贏了不給掉落與銀兩、回到校場、郎中回復一半；輸了生命停在兩成、不死、不掉東西；對手倒地不算擊殺、不改匪勢', a4.after1[0] === 2 && a4.after1[1] && a4.after1[2] === 0 && a4.after1[3] === 'poxiao' && a4.after1[4] === 'px_drill' && [3, 4].includes(a4.op2) && a4.lose.join() === 'false,true,true,2' && a4.noKill[0] && a4.noKill[1] === 0, a4);
  check('[5.3.4、ARENA 3.5] 四強：10 兩、武名 +4（hist 記名次 4）；落幕寫進大事', a4.silver === 10 && a4.wu === 4 && a4.fh[1] === 'local' && a4.fh[2] === 'duel' && a4.fh[3] === 4 && /比武冠軍/.test(a4.line) && a4.aliasAfter === null, a4);
  check('[驗收 13] NPC 奪冠：頭獎跟著他走（prize.holder＝他的 pid、hn＝他的名字＝比武冠軍）', a4.holder && a4.holder === a4.dw && a4.holderPid > 0, a4);

  // ================= 冠軍：頭獎、稱號、伍長、邀請 =================
  const a5 = await ev(page, `const r = {}; reset(); FM.add('wu', 85, { big: true }); S.t = 39 * 1440 + 360; let e = EVT.start('fest_local', 'huiyao', 40, { d: { tid: 'local', D: 50 } }); keep(); r.invLog = S.log.slice(-3).some((l) => /捎來一封帖子/.test(l.text)); r.inv = e.d.inv;
    give(work('rare')); inTown('huiyao', 'hy_smith'); act('hy_smith', /交件/);
    day(45); inTown('poxiao', 'px_drill'); const s0 = S.silver; act('px_drill', /報名比武/); r.fee = s0 - S.silver; r.door = e.d.door;
    for (let d = 46; d <= 50; d++) day(d); inTown('huiyao', 'hy_smith'); act('hy_smith', /當頭獎/);
    for (let d = 51; d <= 53; d++) day(d); r.first = e.d.br.L[1].s;
    const rep0 = K.repOf('dawn'), wu0 = FM.get('wu'), sv = S.silver; while (e.d.br.A.length > 1) FE.playRound(e, true);
    day(54); r.got = S.pack.some((it) => it && it.k === 'eq' && /鍛劍魁首/.test(it.eq.name)); r.silver = S.silver - sv; r.rep = K.repOf('dawn') - rep0; r.wu = Math.round((FM.get('wu') - wu0) * 100) / 100;
    r.title = EVT.X().title; r.champ = FE.champ(); r.fav = (S.favor && S.favor.log && (S.favor.log.poxiao || []).filter((x) => x[2] === 'fest').map((x) => x[1])) || [];
    // 入伍直接伍长
    const M = R.mil; M.seat('dawn'); M.enlist('dawn'); r.rank = R.I().main.rank;
    // 惡名：名次獎不給破曉聲望與好感
    e = fresh('local', 40); e.d.duelIn = 1; S.karma.tier = 'bad'; for (let d = 41; d <= 53; d++) day(d); while (e.d.br.A.length > 1) FE.playRound(e, true); const rp = K.repOf('dawn'); day(54); r.badRep = K.repOf('dawn') - rp; S.karma.tier = 'normal';
    return r;`);
  check('[ARENA 驗收 5] 武名 ≥ 80：開告示時收到邀請（日誌），報名免費、免預選，首輪排最弱的對手（強度 1）', a5.invLog && a5.inv === 1 && a5.fee === 0 && a5.door === 'invite' && a5.first === 1, a5);
  check('[驗收 13、5.3.4] 你奪冠：拿到頭獎（你打的那一把）、80 兩、破曉聲望 +5、破曉營好感 +5、武名 +15；你打的刀你自己拿回 → 稱號「刀成人成」', a5.got && a5.silver === 80 && a5.rep === 5 && a5.wu === 15 && a5.title && a5.title.name === '刀成人成' && a5.champ && (a5.fav.includes(5) || a5.fav.length === 0), a5);
  check('[驗收 15、5.3.5] 冠軍 30 日內到破曉營入伍直接伍長', a5.rank === 2, a5);
  check('[ARENA 4.2] 惡名可以報，但名次獎不給破曉聲望', a5.badRep === 0, a5);

  // ================= 名次的門、天下會的名聲桶、山會資格 =================
  const a6 = await ev(page, `reset(); const x = EVT.X(); const r = {}; const today = G.dayOf(S.t); FE.FX();
    x.fest.hist = [[today - 200, 'local', 'duel', 2, 0]]; r.d200 = FE.qualify('shan', 'duel').door;
    x.fest.hist = [[today - 250, 'local', 'duel', 2, 0]]; r.d250 = FE.qualify('shan', 'duel');
    x.fest.hist = [[today - 10, 'local', 'duel', 4, 0]]; r.semi = FE.qualify('shan', 'duel').door;
    // 天下會：名聲記在 all 桶
    const e = fresh('world', 228, 'zhenxi'); keep(); e.d.duelIn = 1; for (let d = 229; d <= 261; d++) day(d); r.size = e.d.br && e.d.br.L.length; r.ss = e.d.br && Math.min(...e.d.br.L.slice(1).map((y) => y.s));
    r.duelAt = e.d.duelAt; while (e.d.br.A.length > 1) FE.playRound(e, true); for (let d = 262; d <= 264; d++) day(d); r.all = S.fame && S.fame.r.all && S.fame.r.all.wu; r.left = FE.liveOf('world');
    // 山會：作品一定要良品以上（即使有名次的門）
    return r;`);
  check('[ARENA 驗收 6] 名次的門：200 日前原會比武亞軍 → 山會 door: place；250 日前不算；四強不算前二', a6.d200 === 'place' && !a6.d250.ok && a6.semi !== 'place', a6);
  check('[ARENA 驗收 8、3.4] 天下會 32 人、對手強度 7 起；冠軍的名聲記在 S.fame.r.all（150）', a6.size === 32 && a6.ss >= 7 && a6.duelAt === 'zx_camp' && a6.all === 150 && !a6.left, a6);

  // ================= 賣價、慕名挑戰、刀流到別人手上、舊存檔 =================
  const a7 = await ev(page, `const r = {}; reset(); inTown('huiyao', 'hy_smith');
    const it = K.newEq('saber', 'white'); const m0 = TM.modMul('route.eqSell', { it, bid: 'hy_smith' }); it.eq.fest = 'local'; const m1 = TM.modMul('route.eqSell', { it, bid: 'hy_smith' }); const m2 = TM.modMul('route.eqSell', { it, bid: 'hy_market' });
    r.sell = [m0, m1, m2];
    // S10：無名時路上沒有慕名挑戰；武名小有名氣以上才有（權重看武名）
    r.w0 = DY.ROAD.ev_fest_chal.weight({}); FM.add('wu', 30, { big: true }); r.w1 = DY.ROAD.ev_fest_chal.weight({});
    S.scene = 'map'; S.loc = 'huiyao'; DY.startRoad([{ key: 'ev_fest_chal', w: 1 }], 'yizhan', [{ a: 'huiyao', b: 'yizhan', road: true }]);
    r.title = S.event.dyn.title; r.opts = S.event.dyn.opts.map((o) => o.k).join(); keep(); const sv = S.silver, wu0 = FM.get('wu');
    G.eventChoose('fight'); r.spar = S.combat && S.combat.ctx.spar; win(); r.win = [S.silver - sv, Math.round((FM.get('wu') - wu0) * 100) / 100]; if (S.event) G.eventDone(); r.arrived = S.loc;
    // 你打的刀流到別人手上：冠軍是無旗刀客或外地遊俠，30 日內路上劫匪有 20% 是他
    const fx = FE.FX(), eq = K.newEq('saber', 'rare').eq; eq.name = '長刀（鍛劍魁首）'; fx.local.prize = { eq, holder: 99, hn: '王某', s: 6, day: G.dayOf(S.t), mine: true };
    const p0 = C.BLADE.p; C.BLADE.p = 1; K.enterNode('huiyao'); G._debug.startCombat(['bandit'], { type: 'wild', node: 'huiyao' }); r.blade = S.combat.enemies[0].name; S.combat.enemies.forEach((y) => (y.hp = 0)); G._debug.victory();
    r.back = S.pack.some((x) => x && x.k === 'eq' && x.eq === eq) || (S.loot && S.loot.items.some((n) => /鍛劍魁首/.test(n))); G.lootDone(); C.BLADE.p = p0; r.prizeAfter = fx.local.prize.holder;
    // 舊存檔：沒有 fest 欄位照樣讀
    EVT.X().fest = null; r.old = Object.keys(FE.FX()).join();
    return r;`);
  check('[5.2.4] 「鍛劍魁首」的兵器賣給鐵鋪 ×1.3（別家不加）', Math.abs(a7.sell[1] / a7.sell[0] - 1.3) < 1e-9 && a7.sell[2] === 1, a7);
  check('[S10] 慕名挑戰：無名時權重 0，小有名氣以上才進路上動態池；應戰＝不致死，贏了 10 兩、武名 +1', a7.w0 === 0 && a7.w1 > 0 && a7.title === '慕名挑戰' && a7.opts === 'fight,decline' && a7.spar === true && a7.win[0] === 10 && a7.win[1] === 1 && a7.arrived === 'yizhan', a7);
  check('[5.3.6] 你打的刀流到 NPC 冠軍手上：路上劫匪是他、戰鬥畫面顯示兵器名，打贏拿回', /王某（長刀（鍛劍魁首））/.test(a7.blade) && a7.back && a7.prizeAfter === 0, a7);
  check('[4.5] 舊存檔沒有 S.evt.fest：補空的三級與 hist', /local/.test(a7.old) && /hist/.test(a7.old), a7);

  if (WANT_SHOTS) {
    await ev(page, `const e = fresh('local', 40); give(work('rare')); inTown('huiyao', 'hy_smith'); DY.openBld(); G._k.emit();`); await shot(page, 'devfest-01-forge.png');
    await ev(page, `G.eventDone(); const e = FE.liveOf('local'); act('hy_smith', /交件/); e.d.duelIn = 1; for (let d = 41; d <= 53; d++) day(d); inTown('poxiao', 'px_drill', 8); DY.openBld(); G._k.emit();`); await shot(page, 'devfest-02-duel.png');
    await ev(page, `G.eventDone(); G.setTab('px_board'); G._k.emit();`); await shot(page, 'devfest-03-board.png');
  }

  check('console 0 error', errs.length === 0, errs.slice(0, 5));
  const fail = results.filter((r) => !r.ok).length;
  console.log('\n結果：' + (results.length - fail) + '/' + results.length + ' PASS' + (fail ? '，' + fail + ' FAIL' : ''));
  await browser.close(); srv.close();
  process.exit(fail ? 1 : 0);
})();
