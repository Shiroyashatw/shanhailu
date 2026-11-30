/* 《山海錄》DEV-ATB-1 戰鬥行動條・規則層 — 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devatb.js [--shots]
 *   --shots  另存 1280×720 實機截圖至 docs/evidence/shots-devatb-1130/（可用環境變數 SHOTS_DIR 覆寫）
 * 依據：docs/specs/SPEC-ATB.md 第 14 節屬於規則層的驗收條件（AC-ATB-1～14、16～18、21、22），
 *       加上「重啟對照」R.2 第 2、6、10、11、12 項（設陷＋追獵疊加、大霧先手、墓主不安倍率、速效、多手失衡與昏睡）與魔法欄位。
 * 畫面的出手順序列（AC-ATB-15、23–25）是 DEV-ATB-2，不在這裡（DEV-ATB-UI 換成行動軌道，見 tests/e2e-devatb2.js）。
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serve, ROOT } = require('./lib-serve');

const SHOTS = process.env.SHOTS_DIR ? path.resolve(ROOT, process.env.SHOTS_DIR) : path.join(ROOT, 'docs/evidence/shots-devatb-1130');
const WANT_SHOTS = process.argv.includes('--shots');
const SEED = 20261130;
const K2_LOCK = 11; // DEV-ATB-3 押前線固定種子 40 局的全過局數。DEV-FIX-PLAY 起另開一頁新局量（不再吃前面測試的狀態）：11/40＝27.5%，對照 ATB=1 sim_atb.js front 1000 局 29.9%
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

// 頁面裡的共用：AT＝規則層、A＝參數、fight(ids, opts)＝開一場、keep()＝不讓你死、u()＝推演用的假單位
const PRE = 'const G = window.SHL, D = window.SHL_DATA, K = G._k, AT = window.SHL_ATB, A = D.ATB; let S = G.state;'
  + 'const base = () => (window._base ? JSON.parse(window._base) : { attr: S.attr, main: S.equip.main });'
  + 'const reset = () => { S.attr = base().attr; S.combat = null; S.event = null; S.overlay = null; S.dead = null; S.hp = G.maxHp(); S.food = 80; S.fat = 0; S.cold = 0; S.loc = "qingwu"; S.scene = "wild"; };'
  + 'const fight = (ids, o, ctx) => { reset(); G._debug.startCombat(ids, Object.assign({ type: "wild", node: "qingwu" }, ctx || {}), o); return S.combat; };'
  + 'const keep = () => { S.hp = 9999; };'
  + 'const big = (c) => c.enemies.forEach((e) => { e.hp = e.max = 99999; });'
  + 'const u = (who, b, v, no) => ({ who, no, v, o: { b } });'
  + 'const r2 = (x) => Math.round(x * 100) / 100;';
const ev = (page, body) => page.evaluate('(() => {' + PRE + body + '})()');

(async () => {
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch();
  const errs = [];
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&fx=0&walk=0'); await page.waitForSelector('[data-testid=town]');
  // 設陷：照 route_hunt.js 的 combat.start 處理器（不經獵棚身分與陷阱狀態；window._trap 開關）
  await ev(page, `G._debug.calmWx(true); G._debug.forceWeather('clear'); window._base = JSON.stringify({ attr: S.attr, main: S.equip.main }); G.Time.on('combat.start', (e) => { if (window._trap) e.enemies.forEach((en) => { en.stag = Math.max(en.stag || 0, 1); en.charged = false; }); }); return true;`);

  // ================= 條公式與推演（純規則） =================
  const a4 = await ev(page, `return [10, 8.2, 6, 4, 8.5, 6.97, 3.4, 9, 8, 2.72, 14, 8, 12.2, 1.92].map((x) => r2(AT.vOf(x)));`);
  check('AC-ATB-4 速度壓縮 v = clamp(10 + (v_raw − 10) × 0.5, 6, 16)：§7.2 表每列（含夾到 6）', JSON.stringify(a4) === JSON.stringify([10, 9.1, 8, 7, 9.25, 8.49, 6.7, 9.5, 9, 6.36, 12, 9, 11.1, 6]), a4);
  const a3 = await ev(page, `return AT.predict([u('you', 100, 10), u(0, 24, 8, 1)], 100, 5).map((o) => o.who + '@' + o.t);`);
  check('AC-ATB-3 §3.3 手算：窯屍 t=9.5 先於你、你 t=0/10/20 三手、窯屍第 2 次 t=22', a3.join() === 'you@0,0@9.5,you@10,you@20,0@22', a3);
  const a8 = await ev(page, `return AT.predict([u('you', 100, 10), u(0, 24, 8, 1), u(1, 60, 12, 2)], 100).map((o) => o.who + '@' + o.t);`);
  check('AC-ATB-8 §8.2 推演 8 格逐格重現，t=20 你與毒蟲同刻、你先', a8.slice(0, 8).join() === 'you@0,1@3.33,0@9.5,you@10,1@11.67,you@20,1@20,0@22', a8);
  const tie = await ev(page, `return [AT.predict([u('you', 50, 10), u(0, 50, 10, 1)], 100, 2)[0].who, AT.predict([u(1, 0, 10, 2), u(0, 0, 10, 1)], 100, 2)[0].who, AT.predict([u(0, 0, 10, 1), u(1, -20, 12, 2)], 100, 2)[0].who];`);
  check('§8.3 平手：你先 → 有效速度高者 → 編號小者；後搖 b<0 不夾 0（b −20、v 12 與 b 0、v 10 同在 10 刻，速度高者先）', JSON.stringify(tie) === JSON.stringify(['you', 0, 1]), tie);
  const stg = await ev(page, `const e1 = { b: 30, stag: 2 }, e2 = { b: -100, stag: 1 }, e3 = { b: 25, stag: 1 }, e4 = { b: 80, stag: 1 }, e5 = { b: -120, stag: 1 };
    AT.stagger(e1); AT.stagger(e2, true); AT.stagger(e3, true); AT.stagger(e4); AT.stagger(e5); return [e1.b, e2.b, e3.b, e4.b, e5.b, e1.stag, e1.sb];`);
  check('§5.3 第 9 列／R.2 第 12 項：失衡設 −50、原本更低就維持；多手失衡（昏睡 2 手）＝−150；開場疊加（Q-R2 甲：追獵 −100＋設陷＝−150，一般開場設陷＝−50）', JSON.stringify(stg) === JSON.stringify([-150, -150, -50, -50, -120, 0, true]), stg);

  // ================= 一般開場、等待式 =================
  const a5 = await ev(page, `const c = fight(['wolf', 'boar', 'bug']); const r = { you: c.atb.you.b, foes: c.enemies.map((e) => e.b), T: c.atb.T, round: c.round, order0: G.combatOrder()[0].who };
    big(c); keep(); const b0 = c.enemies.map((e) => e.b).join(), T0 = c.atb.T;
    G.combatAction('tech', 't_slash'); r.invalid = c.atb.T === T0 && c.enemies.map((e) => e.b).join() === b0 && c.round === 1; // 刀劍不到 10：橫斬不能用
    G.combatAction('attack'); r.after = { you: c.atb.you.b, round: c.round, acts: c.atb.acts, T: r2(c.atb.T) };
    const snap = JSON.stringify(c.atb) + c.enemies.map((e) => e.b).join(); G.combatOrder('beng'); G.combatView(); r.still = snap === JSON.stringify(c.atb) + c.enemies.map((e) => e.b).join(); return r;`);
  check('AC-ATB-5 一般開場：你 100、敵人 ri(0,40)，輪到你（順序第一格是你）', a5.you === 100 && a5.foes.every((b) => Number.isInteger(b) && b >= 0 && b <= 40) && a5.T === 0 && a5.round === 1 && a5.order0 === 'you', a5);
  check('AC-ATB-1 無效指令（招式沒練到）不耗條、不推進', a5.invalid, a5);
  check('AC-ATB-1／2 出手後推進到你再次最先滿就停：你 100、round = acts + 1、T = 10（你 v=10、普攻 W=100）；推演、預演、快照都不改狀態', a5.after.you === 100 && a5.after.round === 2 && a5.after.acts === 1 && a5.after.T === 10 && a5.still, a5.after);
  const rate = await ev(page, `const out = {}; ['wolf', 'bug', 'golem', 'bandit'].forEach((id) => { const c = fight([id]); big(c); const name = c.enemies[0].name; let n = 0;
    for (let i = 0; i < 60; i++) { keep(); S.log = []; G.combatAction('attack'); n += S.log.filter((l) => new RegExp('^(' + name + '(攻擊|重擊|撕咬|毒咬|吸血|紅霧|架起| 蓄力)|你閃過了' + name + ')').test(l.text)).length; }
    out[id] = [n, Math.round(c.atb.T * AT.vOf(c.enemies[0].spd) / 100)]; }); return out;`);
  check('§3.2 出手頻率：60 手內敵人出手次數＝T × v ÷ 100（狼 1.1、毒蟲 1.2、守墓俑 0.75、劫匪 1.0 倍）', Object.values(rate).every(([n, want]) => Math.abs(n - want) <= 1), rate);

  // ================= 特例開場 =================
  const sp = await ev(page, `const r = {};
    let c = fight(['bandit', 'bandit'], { stun: 1 }); r.stun = c.enemies.map((e) => e.b); r.stunRec = c.stun;
    window._trap = true; c = fight(['wolf'], { stun: 1 }, { type: 'hunt' }); r.both = c.enemies[0].b; c = fight(['wolf'], {}, { type: 'hunt' }); r.trap = c.enemies[0].b; window._trap = false;
    c = fight(['bandit', 'wolf'], { ambush: true }); r.amb = { you: c.atb.you.b, T: r2(c.atb.T), hits: S.log.slice(-8).filter((l) => /劫匪|灰髯狼/.test(l.text)).length, round: c.round };
    S.equip.main = K.newEq('spear').eq; S.prof.qiang.lv = 25; c = fight(['golem']); big(c); c.enemies[0].b = -999; G.combatAction('attack'); r.first = r2(c.atb.T); G.combatAction('attack'); r.second = r2(c.atb.T - r.first);
    S.equip.main = K.newEq('bow').eq; S.prof.gong.lv = 25; c = fight(['golem']); r.bow = { hp: c.enemies[0].hp < c.enemies[0].max || S.log.slice(-4).some((l) => /落空/.test(l.text)), you: c.atb.you.b, T: c.atb.T };
    S.equip.main = base().main; S.prof.qiang.lv = 0; S.prof.gong.lv = 0; return r;`);
  check('AC-ATB-5 追獵／伏擊 stun=1：敵人起始條 −100（c.stun 留作紀錄）', sp.stun.join() === '-100,-100' && sp.stunRec === 1, sp);
  check('R.2 第 2 項＋Q-R2 甲：設陷（combat.start 時的 stag）在事件之後換成條；一般開場 −50、與追獵疊加 −150', sp.trap === -50 && sp.both === -150, sp);
  check('AC-ATB-5 遇伏：敵人各先出手一次，你從 0 追到 100（T = 10）；仍是第 1 手', sp.amb.you === 100 && sp.amb.T === 10 && sp.amb.hits >= 2 && sp.amb.round === 1, sp.amb);
  check('AC-ATB-5 長兵 25 先制：第 1 手 W 減 25（普攻後條 25，7.5 刻後再輪到你），第 2 手照常 10 刻', sp.first === 7.5 && sp.second === 10, sp);
  check('AC-ATB-5 弓弩 25：開戰前先射一箭，不耗條（你 100、T 0）', sp.bow.hp && sp.bow.you === 100 && sp.bow.T === 0, sp.bow);
  const fog = await ev(page, `const r = {}; G._debug.forceWeather('heavyfog'); for (let i = 0; i < 30 && !(r.foe && r.you); i++) { const c = fight(['bandit']); const k = c.fogFirst;
      if (k === 'foe' && !r.foe) r.foe = { you: c.atb.you.b, T: c.atb.T, hit: S.log.slice(-4).some((l) => /劫匪(攻擊|重擊)|你閃過了劫匪|劫匪架起|劫匪 蓄力/.test(l.text)), first: G.combatOrder()[0].who, foeB: c.enemies[0].b };
      if (k === 'you' && !r.you) r.you = { you: c.atb.you.b, foeB: c.enemies[0].b }; }
    G._debug.forceWeather('clear'); reset(); return r;`);
  check('R.2 第 6 項＋Q-R4 甲：大霧「對方先」＝敵人先出手一次、你的條仍 100（輪到你）；「你先」＝一般開場', fog.foe && fog.foe.you === 100 && fog.foe.T === 0 && fog.foe.hit && fog.foe.first === 'you' && fog.foe.foeB === 0 && fog.you && fog.you.you === 100 && fog.you.foeB >= 0 && fog.you.foeB <= 40, fog);

  // ================= 招式輕重、冷卻、狀態 =================
  const a12 = await ev(page, `const W = {}; Object.keys(A.ACT).forEach((k) => (W[k] = A.ACT[k].w));
    const ids = D.TECHS.map((t) => t.id).concat(Object.keys(D.SKILLS).filter((k) => D.SKILLS[k].active), ['attack', 'wait', 'item', 'defend', 'retreat']);
    return { W, miss: ids.filter((k) => !A.ACT[k]), magic: Object.keys(A.ACT).filter((k) => { const a = AT.act(k); return !(D.SPELLS && D.SPELLS[k]) && (a.cast || Object.keys(a.use).length); }), dflt: AT.act('no_such') };`);
  const want = { attack: 100, wait: 60, item: 70, defend: 80, retreat: 120, t_grapple: 80, t_bash: 90, t_evade: 70, yaying: 70, t_thrust: 100, t_slash: 100, t_sweep: 100, t_aim: 100, t_quake: 115, t_inner: 115, pozhen: 120, t_volley: 120, t_execute: 125, t_cleave: 130, beng: 140 };
  check('AC-ATB-12 §9.1 W 表每列都在 D.ATB.ACT（12 招＋3 個啟用技能＋普攻、待機、道具、防禦、撤退失敗，沒有缺列）', a12.miss.length === 0 && Object.keys(want).every((k) => a12.W[k] === want[k]), a12);
  // DEV-MAGIC-a：術（D.SPELLS）併進 ACT 後會填 use、cast，其餘行動照舊不填
  check('魔法欄位：行動資料可放 use（耗用）與 cast（吟唱），術以外的現有行動都沒填；沒列的行動＝w 100、不耗、不吟唱', a12.magic.length === 0 && JSON.stringify(a12.dflt) === '{"w":100,"use":{},"cast":0}', a12.dflt);
  const lt = await ev(page, `const r = {}; const one = (k, arg) => { const c = fight(['golem']); big(c); c.enemies[0].b = -9999; keep(); S.fat = 0; const T0 = c.atb.T; G.combatAction(k, arg); return r2(c.atb.T - T0); };
    r.wait = one('wait'); r.defend = one('defend'); S.prof.dao.lv = 30; r.slash = one('tech', 't_slash'); r.execute = one('tech', 't_execute'); S.prof.dao.lv = 0;
    K.addItem({ k: 'pot_hp', n: 1 }); r.item = one('potion');
    const c = fight(['golem']); const snap = JSON.stringify(S); big(c); keep(); S.spells = ['zhuhuo']; S.qi = 30; const n0 = S.log.length; G.combatAction('do', 'zhuhuo');
    r.castOk = S.qi === 22 && S.log.slice(n0).some((x) => /唸起〈祝火〉/.test(x.text)) && S.combat.round === 2; Object.keys(S).forEach((k) => delete S[k]); Object.assign(S, JSON.parse(snap)); return r;`);
  check('§9 輕重：待機 6 刻、防禦 8、道具 7、平招橫斬 10、重招奪命 12.5 才再輪到你（你 v=10）', lt.wait === 6 && lt.defend === 8 && lt.item === 7 && lt.slash === 10 && lt.execute === 12.5, lt);
  // DEV-MAGIC-a 換掉 game.js 的拒用 shortcut：填了吟唱的術照 SPEC-MAGIC 5.4 付氣、吟唱後生效（細節驗在 tests/e2e-devmagic.js）；這裡做完還原狀態，不動後面的固定種子
  check('魔法欄位：填了耗用與吟唱的術（祝火）不再被拒用：付氣 8、吟唱後生效、耗一手', lt.castOk, lt);
  const a6 = await ev(page, `S.prof.dao.lv = 30; const c = fight(['bug', 'bug']); big(c); keep(); S.fat = 0; const seq = [];
    G.combatAction('tech', 't_slash'); for (let i = 0; i < 4; i++) { const a = G.combatActions().find((x) => x.id === 't_slash'); seq.push(a.disabled ? 'x' : 'o'); keep(); S.fat = 0; G.combatAction('attack'); }
    S.prof.dao.lv = 0; return { seq: seq.join(''), cd: D.TECHS.find((t) => t.id === 't_slash').cd };`);
  check('AC-ATB-6 冷卻按你的出手：橫斬冷卻 3 → 之後 3 手不能用、第 4 手可用（毒蟲出手比你多，也不會提早）', a6.seq === 'xxxo' && a6.cd === 3, a6);
  const a7 = await ev(page, `const r = {}; let c = fight(['golem']); big(c); c.enemies[0].b = -9999; keep(); c.bleed = 3; let ticks = 0, Ts = [];
    for (let i = 0; i < 6; i++) { S.log = []; G.combatAction('wait'); const n = S.log.filter((l) => l.text === '流血 −2').length; ticks += n; if (n) Ts.push(r2(c.atb.T)); }
    r.bleed = { ticks, left: c.bleed, beats: c.atb.beats, T: r2(c.atb.T) };
    c = fight(['bandit']); c.enemies[0].b = 0; c.enemies[0].intent = { k: 'atk', range: [5, 5] }; S.hp = 2; c.bleed = 1; S.stats.cause = ''; G.combatAction('attack'); r.order = { dead: !!S.dead, cause: S.dead && S.dead.cause };
    S.dead = null; S.hp = G.maxHp(); S.scene = 'wild'; reset();
    c = fight(['golem']); big(c); c.enemies[0].b = -9999; keep(); c.enemies[0].brk = 2; c.enemies[0].bleed = 3; G.combatAction('attack'); r.e10 = [c.enemies[0].brk, c.enemies[0].bleed]; return r;`);
  check('AC-ATB-7 流血按整拍：每手待機 6 刻，6 手 36 刻跨 3 個整拍，恰好結算 3 次後歸 0', a7.bleed.ticks === 3 && a7.bleed.left === 0 && a7.bleed.beats === 3, a7.bleed);
  check('AC-ATB-7 同一刻整拍先於出手：T=10 時你流血到 0，死因是流血不是劫匪', a7.order.dead && /流血/.test(a7.order.cause), a7.order);
  check('AC-ATB-22 敵人破甲、流血也按拍倒數（一拍後 2→1、3→2）', a7.e10.join() === '1,2', a7.e10);
  const a9 = await ev(page, `const r = {};
    // 擒拿會落空：同一個開場重試到真的打中（日誌「失去平衡」）為止
    const grab = (b, intent) => { for (let k = 0; k < 20; k++) { const c = fight(['bandit']); S.equip.main = null; S.prof.quan.lv = 10; big(c); keep(); const e = c.enemies[0];
        e.b = b; e.intent = intent; e.charged = false; const T0 = c.atb.T; S.log = []; G.combatAction('tech', 't_grapple');
        if (S.log.some((l) => /失去平衡/.test(l.text))) return { b: r2(e.b), want: r2(-50 + (c.atb.T - T0) * AT.vOf(e.spd)), intent: e.intent.k, charged: e.charged }; } return null; };
    r.grapple = grab(70, { k: 'charge', range: null }); r.heavy = grab(60, { k: 'heavy', range: [12, 15], ch: true }); r.plain = grab(60, { k: 'atk', range: [5, 8] });
    S.prof.quan.lv = 0; S.equip.main = base().main; return r;`);
  check('AC-ATB-9 擒拿打斷蓄力：b 設 −50（之後照速度走）、蓄力取消、意圖重抽', a9.grapple && a9.grapple.b === a9.grapple.want && a9.grapple.intent !== 'charge' && !a9.grapple.charged, a9.grapple);
  check('AC-ATB-9 打斷蓄力換來的重擊也重抽；一般失衡不重抽（意圖只是延後）', a9.heavy && a9.heavy.intent !== 'heavy' && a9.heavy.b === a9.heavy.want && a9.plain && a9.plain.intent === 'atk' && a9.plain.b === a9.plain.want, a9);
  const a10 = await ev(page, `const c = fight(['xiao']); keep(); const e = c.enemies[0]; e.b = -9999; e.hp = Math.floor(e.max / 2) + 1; e.intent = { k: 'atk', range: [10, 14] };
    for (let i = 0; i < 10 && !e.raged; i++) { keep(); e.intent = { k: 'atk', range: [10, 14] }; G.combatAction('attack'); }
    return { raged: e.raged, k: e.intent.k, range: e.intent.range };`);
  check('AC-ATB-10 狂怒在受傷當下觸發：目前意圖範圍立刻 ×1.3（10–14 → 13–18），種類不變', a10.raged && a10.k === 'atk' && a10.range.join() === '13,18', a10);
  const gr = await ev(page, `const c = fight(['golem']); big(c); keep(); const e = c.enemies[0]; e.dmgMul = 1.3; e.b = 99; G.combatAction('wait');
    const E = D.ENEMIES.golem, it = e.intent; const bs = it.k === 'heavy' ? E.heavy : E.dmg; return { k: it.k, range: it.range, want: it.range ? bs.map((x) => Math.round(x * 1.3)) : null };`);
  check('R.2 第 10 項：墓主不安的 dmgMul 在「敵人出手後立刻抽」的意圖照樣帶著', !gr.range || gr.range.join() === gr.want.join(), gr);
  const a11 = await ev(page, `const r = {}; let c = fight(['xiao']); keep(); const e = c.enemies[0]; e.hp = e.max = 99999; e.b = -9999; K.addItem({ k: 'ore_fe', n: 60 }); r.p = G.retreatChance(0);
    let T0 = c.atb.T, b0 = e.b; for (let i = 0; i < 20 && S.combat; i++) { T0 = c.atb.T; b0 = e.b; G.combatAction('retreat'); if (S.combat) break; c = fight(['xiao']); keep(); c.enemies[0].hp = 99999; c.enemies[0].b = -9999; }
    r.fail = S.combat ? { dT: r2(S.combat.atb.T - T0), wantT: r2(120 / AT.vOf(G.playerSpeed())), foe: r2(S.combat.enemies[0].b - b0), want: r2((S.combat.atb.T - T0) * AT.vOf(S.combat.enemies[0].spd)), round: S.combat.round } : null;
    c = fight(['wolf'], {}, { noRetreat: true }); const T1 = c.atb.T; G.combatAction('retreat'); r.front = !!S.combat && c.atb.T === T1 && c.round === 1;
    S.pack = S.pack.map((x) => (x && x.k === 'ore_fe' ? null : x)); reset(); return r;`);
  check('AC-ATB-11 撤退失敗：你的條退到 −20（120 ÷ 你的 v 刻後才再輪到你；這裡超載所以 v 較低）、敵人條只照速度走、算一手；不可撤退的場合按了沒反應', a11.fail && a11.fail.dT === a11.fail.wantT && a11.fail.foe === a11.fail.want && a11.fail.round === 2 && a11.front, a11);
  const sx = await ev(page, `const c = fight(['golem']); big(c); keep(); S.hp = 20; const T0 = c.atb.T, b0 = c.atb.you.b;
    const res = G.Craft.compute('yao', [{ k: 'herb_zx', n: 2, q: 'white' }], 'water', 'wen'); const P = G.Craft.product('yao', res, null, 'blue', ['suxiao'], null); G._debug.addItem({ k: P.k, n: 1, m: P.m });
    const i = S.pack.findIndex((x) => x && x.m && (x.m.aff || []).includes('suxiao')); G.combatAction('item', i); return { T: c.atb.T === T0, b: c.atb.you.b === b0, round: c.round, log: S.log.slice(-3).some((l) => /速效/.test(l.text)) };`);
  check('R.2 第 11 項：速效藥＝W 0（條不動、不推進、不算一手）', sx.T && sx.b && sx.round === 1 && sx.log, sx);
  const a14 = await ev(page, `const c = fight(['golem']); S.fat = 79; const o1 = G.combatOrder(), v1 = AT.vOf(G.playerSpeed()); S.fat = 80; const o2 = G.combatOrder(), v2 = AT.vOf(G.playerSpeed());
    const yt = (o) => o.filter((x) => x.who === 'you')[1].t; return { v1, v2, t1: yt(o1), t2: yt(o2), b: c.atb.you.b };`);
  check('AC-ATB-14 疲累跨 80：你的有效速度立刻重算（10 → 9.25）、推演重排，條值不變', a14.v1 === 10 && a14.v2 === 9.25 && a14.t1 === 10 && a14.t2 === 10.81 && a14.b === 100, a14);
  const a13 = await ev(page, `const E = D.ENEMIES; const ids = Object.keys(E); return { bad: ids.filter((k) => !(Number.isInteger(E[k].spd) && E[k].spd >= 5 && E[k].spd <= 14)), v: ['bug', 'serpent', 'wolf', 'bandit', 'boar', 'corpse', 'golem', 'patrol', 'hunter', 'hunter_elite', 'escort_guard', 'keeper'].map((k) => E[k] ? AT.vOf(E[k].spd) : null) };`);
  check('AC-ATB-13 每個敵人都有速度（5–14 的整數）；壓縮後 毒蟲 12、祭蛇 11.5、狼 11、劫匪 10、山豬 9、窯屍 9（DEV-ATB-3 速度 6→8）、守墓俑 7.5；巡邏兵 10、賞金獵人 10.5、精銳獵人 9、行商護衛 10、守墓人 10', a13.bad.length === 0 && a13.v.join() === '12,11.5,11,10,9,9,7.5,10,10.5,9,10,10', a13);
  const a21 = await ev(page, `const ks = new Set(); ['wolf', 'boar', 'bug', 'leech', 'bogcorpse', 'wraith', 'tomblord', 'rooster'].forEach((id) => { const c = fight([id]); big(c); for (let i = 0; i < 30; i++) { keep(); ks.add(c.enemies[0].intent.k); G.combatAction(i % 3 ? 'attack' : 'defend'); } }); reset(); return [...ks].sort();`);
  check('AC-ATB-21 意圖只有 10 種（攻擊、重擊、流血、下毒、吸血、侵蝕、蓄力、防禦；DEV-MAGIC-e 加吟唱、施術）；失衡、狂怒都是狀態', a21.every((k) => ['atk', 'heavy', 'bleed', 'poison', 'drain', 'corrupt', 'charge', 'guard', 'chant', 'spell'].includes(k)), a21);
  const a22 = await ev(page, `const c = fight(['bandit']); big(c); keep(); G.combatAction('defend'); const d1 = c.defend; G.combatAction('attack'); return [d1, c.defend];`);
  check('AC-ATB-22 防禦「到你下次出手前」：防禦後一直有效，你下一手開始時清掉', a22.join() === 'true,false', a22);

  // ================= 多敵、守線、決策器 =================
  const multi = await ev(page, `const out = []; [['wolf', 'wolf', 'boar'], Array(4).fill('bandit')].forEach((ids, k) => { const c = fight(ids, k ? { ambush: true } : {}, { noRetreat: true }); let n = 0;
    while (S.combat && n++ < 200) { keep(); G.combatAction('attack'); } out.push({ ids: ids.join('+'), done: S.scene === 'loot', n, seen: true }); if (S.scene === 'loot') G.lootDone(); }); return out;`);
  check('Q-R3 甲：守線第 3 波（狼×2＋豬，不可撤退）、強攻匪窩 4 名劫匪（遇伏）都能打完', multi.every((x) => x.done), multi);
  const a18 = await ev(page, `const snap = JSON.stringify(S); const back = () => { Object.keys(S).forEach((k) => delete S[k]); Object.assign(S, JSON.parse(snap)); };
    const run = () => { back(); S.rng = 12345; const c = fight(['wolf', 'boar']); S.hp = G.maxHp(); K.addItem({ k: 'pot_hp', n: 2 }); let tamper = 0;
      const res = G.combatDecide((v) => { v.you.hp = 1; v.foes.forEach((f) => (f.hp = 0)); tamper += S.hp === 1 ? 1 : 0;
        const heavy = v.order.some((o) => o.intent && o.intent.k === 'heavy');
        return S.hp < G.maxHp() * 0.45 && v.acts.some((a) => a.id === 'item:pot_hp') ? { kind: 'potion' } : { kind: heavy ? 'defend' : 'attack', target: v.foes.find((f) => f.alive).no }; });
      return JSON.stringify({ res, hp: S.hp, log: S.log.slice(-20).map((l) => l.text) }) + '|' + tamper; };
    const a = run(), b = run(); if (S.scene === 'loot') G.lootDone(); back(); reset(); return { same: a === b, tamper: a.split('|')[1], how: JSON.parse(a.split('|')[0]).res };`);
  check('AC-ATB-18 決策器 combatDecide：固定種子跑兩次完全相同；拿到的是快照（改快照不會改到 S）', a18.same && a18.tamper === '0' && ['win', 'dead'].includes(a18.how.how), a18);
  const a17 = await ev(page, `const c = fight(['golem']); for (let i = 0; i < 6; i++) K.addItem({ k: 'ore_fe', n: 20 }); const band = G.loadBand().id; let n = 0;
    while (S.combat && n < 90) { keep(); G.combatAction('attack'); n++; } const done = !S.combat; if (S.scene === 'loot') G.lootDone(); S.pack = S.pack.map((x) => (x && x.k === 'ore_fe' ? null : x)); reset(); return { band, n, done };`);
  check('AC-ATB-17 最慢組合（超載的你對守墓俑）連點普攻 90 次內打得完', a17.done && a17.n <= 90, a17);

  // ================= DEV-ATB-3 比武不致死（R.2 第 9 項）：扣你生命的三處都先問 ctx.spar =================
  const spar = await ev(page, `const r = {}, line = Math.ceil(G.maxHp() * 0.2), SP = { spar: true };
    // 一記 200 的重擊（會閃掉，所以重開到真的打中為止）
    const smash = (ctx) => { for (let k = 0; k < 30; k++) { const c = fight(['bandit'], {}, ctx); big(c); c.enemies[0].b = 99; c.enemies[0].intent = { k: 'heavy', range: [200, 200] }; S.hp = line + 5; G.combatAction('wait'); if (!S.combat || S.dead) return; } };
    smash(SP); r.hit = { dead: !!S.dead, hp: S.hp, open: !!S.combat };
    let c;
    c = fight(['golem'], {}, SP); big(c); c.enemies[0].b = -9999; S.hp = line + 1; c.bleed = 3; for (let i = 0; i < 6 && S.combat; i++) G.combatAction('wait');
    r.dot = { dead: !!S.dead, hp: S.hp, open: !!S.combat };
    reset(); S.hp = 3; G._debug.startCombat(['bandit', 'bandit'], { type: 'wild', node: 'qingwu', spar: true }, { ambush: true }); r.amb = { dead: !!S.dead, hp: S.hp, open: !!S.combat };
    c = fight(['bandit'], {}, SP); const pack = JSON.stringify(S.pack); let ok = 0;
    for (let i = 0; i < 20; i++) { c = fight(['bandit'], {}, SP); S.retreatSel = [S.pack.findIndex((x) => x)]; G.combatAction('retreat'); if (!S.combat && JSON.stringify(S.pack) === pack) ok++; }
    r.yield = ok;
    smash(); r.ctrl = !!S.dead;
    S.dead = null; reset(); return Object.assign(r, { line });`);
  check('R.2 第 9 項 比武（ctx.spar）：敵人出手把你打到兩成以下＝判輸、生命停在兩成、不死；同樣一擊不是比武就會死', !spar.hit.dead && spar.hit.hp === spar.line && !spar.hit.open && spar.ctrl, spar);
  check('R.2 第 9 項 比武：整拍的流血掉到兩成以下也判輸不死；遇伏開場被打到兩成以下也判輸不死', !spar.dot.dead && spar.dot.hp === spar.line && !spar.dot.open && !spar.amb.dead && spar.amb.hp === spar.line && !spar.amb.open, spar);
  check('R.2 第 9 項 比武：撤退＝認輸，20 次都直接結束（不擲成功率）、勾了也不丟東西', spar.yield === 20, spar.yield);

  // ================= DEV-ATB-3 數值：押前線調回 20–40%（敵人速度）、後來新增的敵人速度 =================
  const nv = await ev(page, `const E = D.ENEMIES, ids = ['patrol', 'hunter', 'hunter_elite', 'assassin', 'assassin_elite', 'escort_guard', 'keeper', 'zz_toad', 'zz_gu', 'zz_bandit'];
    return { K: A.K, corpse: E.corpse.spd, soldier: E.soldier_dead.spd, v: ids.map((k) => E[k].spd).join(), bossFast: Object.keys(E).filter((k) => E[k].boss && E[k].spd > 12) };`);
  check('DEV-ATB-3 調整：K 維持 0.5；窯屍速度 8、遠征亡卒 9；R.2 第 13 項新增的敵人（法紀 5、黑市 1、盜墓 1、第二區 3）速度 10,11,8,10,10,10,10,8,14,10；首領都不超過 12（§11）',
    nv.K === 0.5 && nv.corpse === 8 && nv.soldier === 9 && nv.v === '10,11,8,10,10,10,10,8,14,10' && nv.bossFast.length === 0, nv);
  // 固定種子鎖押前線：另開一頁新局（不吃前面測試留下的狀態，DEV-FIX-PLAY），角色清成平民起手、換制式裝備與金創藥水 ×4，三波每波前回滿、不可撤退；打法＝決策器 B（sim_atb.js 的 fight）
  const kp = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  kp.on('pageerror', (e) => errs.push(String(e)));
  await kp.goto(base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&fx=0&walk=0'); await kp.waitForSelector('[data-testid=town]');
  await ev(kp, `G._debug.calmWx(true); G._debug.forceWeather('clear'); window._base = JSON.stringify({ attr: S.attr, main: S.equip.main }); return true;`);
  const k2 = await ev(kp, `const snap = JSON.stringify(S); const back = () => { Object.keys(S).forEach((k) => delete S[k]); Object.assign(S, JSON.parse(snap)); };
    const F = D.LAW.FRONT; let all = 0; const at = [0, 0, 0];
    for (let i = 0; i < 40; i++) {
      // 前面的測試打了很多場（熟練度、紅霧侵蝕、背包裡的皮肉），照 law.js startFront 清成平民起手＋制式裝備＋藥水
      back(); S.rng = 55000 + i; Object.values(S.prof).forEach((p) => { p.lv = 0; p.xp = 0; }); S.corrupt = 0;
      Object.keys(S.equip).forEach((k) => { if (k !== 'bag' && k !== 'cartLocked') S.equip[k] = null; }); F.gear.forEach((b) => { const q = K.newEq(b).eq; S.equip[K.eqBase(q).slot] = q; });
      S.pack = S.pack.map(() => null); K.addItem({ k: 'pot_hp', n: F.potions });
      let w = 0;
      for (; w < 3; w++) { fight(F.wave[w].slice(), {}, { noRetreat: true }); let n = 0;
        while (S.combat && !S.dead && n++ < 80) { const c = S.combat; if (S.hp / G.maxHp() < 0.45 && G.countItem('pot_hp') > 0) { G.combatAction('potion'); continue; } G.combatAction(c.enemies.some((e) => e.hp > 0 && e.intent && e.intent.k === 'heavy') ? 'defend' : 'attack'); }
        if (S.scene !== 'loot') break; G.lootDone(); }
      if (w === 3) all++; else at[w]++;
    }
    back(); reset(); return { all, at };`);
  await kp.close();
  check('DEV-ATB-3 押前線固定種子（55000–55039，40 局）：平民三波全過 ' + K2_LOCK + ' 局（鎖數字，數值一改就會變；比例以 sim_atb.js front 2000 局為準）', k2.all === K2_LOCK, k2);

  // ================= 存檔、畫面 =================
  await ev(page, `const c = fight(['wolf', 'boar']); keep(); S.hp = G.maxHp(); G.combatAction('attack'); window._snap = JSON.stringify({ atb: c.atb, b: c.enemies.map((e) => e.b), round: c.round }); G.save(); K.commit(); return true;`);
  const snap = await page.evaluate(() => window._snap);
  await page.goto(base + 'index.html?fx=0&walk=0'); await page.waitForSelector('[data-testid=combat]');
  const back = await ev(page, `const c = S.combat; return JSON.stringify({ atb: c.atb, b: c.enemies.map((e) => e.b), round: c.round });`);
  check('AC-ATB-2 存檔載入後，條、刻數、手數還原，照樣等你輸入', back === snap, { snap, back });
  // DEV-ATB-2：原本的「你出手後：某某」一行併進順序列；DEV-ATB-UI：順序列換成軌道（每個單位一個頭像）＋「接下來」，驗同一件事：輪到你、你出手後的下一個是誰
  const ui = await page.evaluate(() => ({ round: document.querySelector('[data-testid=round]').textContent, n: document.querySelectorAll('[data-testid=track] .tav').length, first: document.querySelector('[data-testid=trk-you]').classList.contains('now'), next: document.querySelector('[data-testid=next-1]').getAttribute('data-ono') }));
  const nx = await ev(page, `return String(G.combatOrder()[1].who);`);
  check('畫面：「第 N 手」、上方軌道每個單位一個頭像（你＋2 隻）、你在出手點，「接下來」第 1 項是你出手後的下一個', ui.round === '第 2 手' && ui.n === 3 && ui.first && ui.next === nx, ui);
  await shot(page, 'devatb-01-combat-two.png');
  await ev(page, `fight(Array(4).fill('bandit'), { ambush: true }); K.commit(); return true;`);
  await shot(page, 'devatb-02-combat-ambush-four.png');
  await page.keyboard.press('1'); await page.waitForTimeout(100);
  const key = await ev(page, `return S.combat ? S.combat.round : 0;`);
  check('數字鍵 1 照舊出手（第 2 手）', key === 2, key);
  await ev(page, `fight(['xiao'], { stun: 1 }); K.commit(); return true;`);
  const stunTxt = await page.textContent('[data-testid=intent-0]');
  check('追獵開場敵人條 < 0：意圖欄寫「措手不及」', /措手不及/.test(stunTxt), stunTxt);
  await shot(page, 'devatb-03-combat-stun-boss.png');

  // ================= AC-ATB-16 ?fx=0 與開演出的結果一樣 =================
  const runFx = async (fx) => {
    const p = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    p.on('pageerror', (e) => errs.push(String(e)));
    await p.goto(base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&walk=0' + (fx ? '' : '&fx=0')); await p.waitForSelector('[data-testid=town]');
    await ev(p, `G._debug.calmWx(true); G._debug.forceWeather('clear'); window._base = JSON.stringify({ attr: S.attr, main: S.equip.main }); S.rng = 777; fight(['wolf', 'boar']); K.commit(); return true;`);
    for (let i = 0; i < 30; i++) { const on = await p.evaluate(() => !!window.SHL.state.combat); if (!on) break; await p.click('[data-testid=act-attack]'); await p.waitForTimeout(fx ? 30 : 0); }
    await p.waitForTimeout(fx ? 2500 : 50);
    const r = await ev(p, `return JSON.stringify({ hp: S.hp, scene: S.scene, rng: S.rng, log: S.log.slice(-12).map((l) => l.text) });`);
    await p.close(); return r;
  };
  const f0 = await runFx(false), f1 = await runFx(true);
  check('AC-ATB-16 ?fx=0 與開演出，同種子連點普攻的結果完全一致', f0 === f1, f0 === f1 ? '' : { f0, f1 });

  check('[全程] 沒有 console 錯誤', errs.length === 0, errs.slice(0, 5));
  await browser.close(); srv.close();
  const fail = results.filter((r) => !r.ok).length;
  console.log('\n結果：' + (results.length - fail) + '/' + results.length + ' PASS' + (fail ? '，' + fail + ' FAIL' : ''));
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
