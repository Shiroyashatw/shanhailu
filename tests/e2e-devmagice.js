/* 《山海錄》DEV-MAGIC-e 地城接口、會唸咒的敵人與 NPC — 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devmagice.js
 * 依據：docs/specs/SPEC-MAGIC.md v0.2 第 10、11.5 節，第 14 節的 AC-MG-19、AC-MG-22；待定題 Q8 甲（比武禁術判輸）。
 * 另補 handoff-1130 第 7 節的已知問題：引歸咒在地城裡實際唸完、人真的出去（從術面板按鈕放，不換掉地城的接口）。
 * 地城用 e2e-devdunc 的做法：進古窯第 1 層後把格局換成一條固定的走廊（入口在 (0,0)，(1,0)–(4,0) 不是樓梯）。
 */
'use strict';
const { chromium } = require('playwright');
const { serve } = require('./lib-serve');

const SEED = 20261130;
const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}

const PRE = 'const G = window.SHL, D = window.SHL_DATA, K = G._k, MG = window.SHL_MAGIC, DU = window.SHL_DUN, PIT = window.SHL_PIT; let S = G.state;'
  + 'const reset = () => { S.combat = null; S.event = null; S.overlay = null; S.wuAsk = null; S.loot = null; S.hp = G.maxHp(); S.food = 90; S.fat = 0; S.cold = 0; S.corrupt = 0; S.dun = {}; };'
  + 'const at = (loc) => { S.combat = null; S.event = null; S.overlay = null; S.townTab = null; S.loot = null; K.enterNode(loc); K.commit(); };'
  + 'const R = () => S.dun.guyao; const F = () => R().floors[R().at.f];'
  + 'const U = () => { reset(); S.t = 50 * 1440 + 480; at("guyao"); DU.start(); const f = F(), w = f.w; const cell = new Array(w * f.h).fill("0"), link = new Array(w * f.h).fill(0);'
  + '  for (let x = 0; x < w; x++) { cell[x] = "2"; if (x < w - 1) link[x] |= 1; }'
  + '  f.cell = cell.join(""); f.link = link; f.seen = cell.map((c) => (c === "0" ? "0" : "1")).join(""); f.up = [0, 0]; f.down = [w - 1, 0]; f.boss = null; f.next = null;'
  + '  f.mons = []; f.marks = []; f.traps = []; f.rooms = []; f.heard = null; f.rest = null; f.t = 0; R().at.x = 1; R().at.y = 0; R().light = { lit: false, lantern: 0, torch: 0, spell: 0 }; K.emit(); return f; };'
  + 'const mon = (foes, x, o) => { const m = Object.assign({ g: 50 + F().mons.length, foes, hp: null, x, y: 0, home: [x, 0], mode: "guard", route: null, ri: 0, st: "home", tgt: null, lost: 0, wait: 0, elite: false, boss: false }, o || {}); F().mons.push(m); return m; };'
  + 'const fight = (ids, ctx) => { reset(); S.loc = "qingwu"; S.scene = "wild"; G._debug.startCombat(ids, ctx || { type: "wild", node: "qingwu" }); return S.combat; };'
  + 'const big = (c) => c.enemies.forEach((e) => { e.hp = e.max = 99999; });'
  + 'const logs = (n0) => S.log.slice(n0).map((x) => x.text).join(" / ");'
  + 'const stubW = (tag, v) => { const w0 = K.wrnd; K.wrnd = (t, d, i) => (t === tag ? v : w0(t, d, i)); return () => { K.wrnd = w0; }; };'
  + 'G._debug.calmWx(true); G._debug.forceWeather("clear");';
const ev = (page, body) => page.evaluate('(() => {' + PRE + body + '})()');

(async () => {
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch();
  const errs = [];
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&fx=0&walk=0'); await page.waitForSelector('[data-testid=town]');
  await ev(page, 'G._debug.dyn(false); if (G._debug.noSick) G._debug.noSick(true); return 1;');

  // ================= 1. 引歸咒：地城裡從術面板唸完，人真的出去（AC-MG-19；handoff 第 7 節） =================
  await ev(page, `U(); S.spells = ['yingui', 'zhangdeng']; S.prof.zhufa.lv = 20; S.qi = 30; S.profTab = 'shu'; S.dunSeen = 1; R().run.silver = 40; K.addItem({ k: 'tinder', n: 1 }); window._t0 = S.t; window._n0 = S.log.length; K.emit(); return 1;`);
  const btn = await page.$('[data-testid=mg-cast-yingui]');
  if (btn) await btn.click();
  const v1 = await ev(page, `return { btn: ${!!btn}, dt: S.t - window._t0, out: R().at === null, qi: S.qi, loc: S.loc, scene: S.scene, kept: K.countItem('tinder'), log: logs(window._n0) };`);
  check('[AC-MG-19] 引歸咒：在走廊中段（不是樓梯）從術面板按下去，吟唱 12 步（1 小時）、氣 −25，唸完人回到古窯外頭，帶的東西都在', v1.btn && v1.dt === 60 && v1.out && Math.floor(v1.qi) === 5 && v1.loc === 'guyao' && v1.kept === 1 && /回到了/.test(v1.log), v1);

  // 怪群走進你的格：吟唱被打斷、退一半氣、人還在裡面
  const v2 = await ev(page, `U(); S.spells = ['yingui']; S.prof.zhufa.lv = 20; S.qi = 30; mon(['wolf'], 3, { st: 'chase', tgt: [1, 0] }); const n0 = S.log.length;
    MG.fieldCast('yingui'); return { inside: !!R().at, combat: !!S.combat, qi: S.qi, log: logs(n0) };`);
  check('[AC-MG-19] 引歸咒：怪群走進你的格就打斷，退一半氣（30−25+12.5，加上醒著的回氣），人還在地城裡、開打', v2.inside && v2.combat && Math.floor(v2.qi) === 17 && /打斷/.test(v2.log), v2);

  // ================= 2. 歸途符＝回程卷軸（13.2：沿用 scroll_back，畫面名改歸途符） =================
  const v3 = await ev(page, `U(); K.addItem({ k: 'scroll_back', n: 1 }); const t0 = S.t; const ok = DU.scroll(); return { name: D.ITEMS.scroll_back.name, ok, dt: S.t - t0, out: R().at === null, left: K.countItem('scroll_back') };`);
  check('[AC-MG-19] 歸途符：名字是「歸途符」，讀 2 步（10 分鐘）就到外頭，用掉一張', v3.name === '歸途符' && v3.ok && v3.dt === 10 && v3.out && v3.left === 0, v3);

  // ================= 3. 掌燈祝接地城的照明值（AC-MG-19） =================
  const v4 = await ev(page, `U(); S.spells = ['zhangdeng']; S.prof.zhufa.lv = 0; S.qi = 30; const t0 = S.t, v0 = DU.view(); MG.fieldCast('zhangdeng');
    const r = { dt: S.t - t0, qi: S.qi, light: DU.lightOf(R()), spell: R().light.spell, view0: v0, view: DU.view() };
    R().light.lantern = 10; r.lamp = DU.lightOf(R()); R().light.torch = 5; r.torch = DU.lightOf(R());
    R().light = { lit: true, lantern: 0, torch: 0, spell: 1 }; DU.wait(); r.after = DU.lightOf(R());
    S.prof.zhufa.lv = 50; S.qi = 30; MG.fieldCast('zhangdeng'); r.spell50 = R().light.spell; return r;`);
  check('[AC-MG-19] 掌燈祝：1 步、氣 −6；地城照明值 +2（視野 1→3），亮 24 步；跟提燈不疊加（仍 2），火把再 +1（3）；燒完就暗；祝法 50 亮 36 步', v4.dt === 5 && Math.floor(v4.qi) === 24 && v4.light === 2 && v4.spell === 24 && v4.view0 === 1 && v4.view === 3 && v4.lamp === 2 && v4.torch === 3 && v4.after === 0 && v4.spell50 === 36, v4);

  // ================= 4. 會唸咒的敵人（10.1、10.2；AC-MG-22） =================
  const v5 = await ev(page, `const E = D.ENEMIES; return { sh: E.shaman.pat.join(), shs: JSON.stringify(E.shaman.spell), ro: E.rooster.pat.join(), ros: JSON.stringify(E.rooster.spell), imp: E.redmist && E.redmist.pat.includes('corrupt') };`);
  check('[10.2] 祭窟巫祝：蓄力換成吟唱、〈血霧咒〉18–24 侵蝕 2；酉神殘影：紅霧換成吟唱、〈啼霧〉11–15 侵蝕 4', v5.sh === 'atk,chant,bleed,guard,atk' && v5.shs === '{"name":"血霧咒","dmg":[18,24],"corrupt":2}' && v5.ro === 'atk,chant,charge,bleed,atk,guard' && v5.ros === '{"name":"啼霧","dmg":[11,15],"corrupt":4}', v5);

  // 吟唱 → 下一個必為施術（ch）；施術打中：傷害在範圍內、侵蝕 +2
  const v6 = await ev(page, `const c = fight(['shaman']); big(c); const e = c.enemies[0]; e.intent = { k: 'chant', range: null }; K.emit();
    const r = { ui: (document.querySelector('.intent') || {}).textContent || '' }; const n0 = S.log.length;
    for (let i = 0; i < 20 && S.combat && !(e.intent.k === 'spell'); i++) G.combatAction('attack');
    r.it = JSON.stringify(e.intent); r.chantLog = /開始吟唱〈血霧咒〉/.test(logs(n0)); K.emit(); r.ui2 = (document.querySelector('.intent') || {}).textContent || '';
    const c0 = S.corrupt, n1 = S.log.length; S.hp = G.maxHp();
    for (let i = 0; i < 20 && S.combat && !/血霧咒/.test(logs(n1)); i++) G.combatAction('attack');
    const L = logs(n1), m = L.match(/施〈血霧咒〉，你受到 (\\d+) 傷害/); r.hit = m ? +m[1] : (/閃過/.test(L) ? 'dodge' : L.slice(0, 80)); r.cor = S.corrupt - c0;
    return r;`);
  check('[10.1] 巫祝吟唱：意圖小標「○ 吟唱：將施術」；唸完下一個意圖必為施術（帶 ch），小標「✦ 施術 18–24」', /吟唱：將施術/.test(v6.ui) && v6.chantLog && /"k":"spell","range":\[18,24\],"ch":true/.test(v6.it) && /✦ 施術 18–24/.test(v6.ui2), v6);
  check('[10.2] 〈血霧咒〉打中：日誌寫「施〈血霧咒〉」，侵蝕 +2（被閃過則不加）', (typeof v6.hit === 'number' && v6.hit >= 1 && v6.cor === 2) || (v6.hit === 'dodge' && v6.cor === 0), v6);

  const v7 = await ev(page, `const r = {}; let c, e;

    c = fight(['shaman']); big(c); e = c.enemies[0]; e.intent = { k: 'chant', range: null }; e.stag = 1; c.atb.you.b = 100; e.b = -200; G.combatAction('defend'); r.chantBreak = e.intent.k;
    c = fight(['shaman']); big(c); e = c.enemies[0]; e.intent = { k: 'spell', range: [18, 24], ch: true }; e.stag = 1; c.atb.you.b = 100; e.b = -200; G.combatAction('defend'); r.spellBreak = e.intent.k;
    c = fight(['pit_s3m']); big(c); e = c.enemies[0]; e.intent = { k: 'spell', range: [10, 14], ch: true }; e.b = -200; K.addItem({ k: 'fu_dingpo', n: 1 });
    const da = G.combatActions().find((x) => /定魄符/.test(x.name || '')); if (da) G.combatAction('do', da.id); r.fu = !!da; r.fuBreak = e.intent.k; return r;`);
  check('[AC-MG-22] 吟唱、施術都打得斷：失衡就重抽（吟唱→' + v7.chantBreak + '、施術→' + v7.spellBreak + '）；定魄符打斷鬥坑術者的施術', v7.chantBreak !== 'chant' && v7.spellBreak !== 'spell' && v7.fu && v7.fuBreak !== 'spell', v7);

  // 防禦時侵蝕減半；死因寫咒名
  const v8 = await ev(page, `const c = fight(['rooster']); big(c); const e = c.enemies[0]; e.intent = { k: 'spell', range: [11, 15], ch: true }; S.corrupt = 0; c.atb.you.b = 100; e.b = 99;
    G.combatAction('defend'); const r = { cor: S.corrupt, log: logs(S.log.length - 6) };
    const c2 = fight(['rooster']); big(c2); const e2 = c2.enemies[0]; e2.intent = { k: 'spell', range: [999, 999], ch: true }; c2.atb.you.b = 100; e2.b = 99; S.hp = 5; G.combatAction('attack'); r.cause = S.stats.cause; r.dead = !!S.dead;
    return r;`);
  check('[10.2] 〈啼霧〉：防禦時侵蝕 +2（不防是 +4）；被它打死的死因寫「酉神殘影的〈啼霧〉」', (v8.cor === 2 || /閃過/.test(v8.log)) && (/〈啼霧〉/.test(v8.cause) || !v8.dead), v8);
  await page.goto(base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&fx=0&walk=0'); await page.waitForSelector('[data-testid=town]');
  await ev(page, 'G._debug.dyn(false); if (G._debug.noSick) G._debug.noSick(true); return 1;');

  // ================= 5. 鬥坑術者（10.3） =================
  const v9 = await ev(page, `const E = D.ENEMIES, a = E.pit_s3, b = E.pit_s3m; const r = { hp: [a.hp, b.hp], pat: b.pat.join(), spell: JSON.stringify(b.spell), str: D.PIT_STR.pat.chant, all: [1,2,3,4,5,6,7,8].every((n) => E['pit_s' + n + 'm'] && E['pit_s' + n + 'm'].pat.includes('chant')) };
    let m = 0; for (let pid = 1; pid <= 400; pid++) if (MG.pitFoe(pid, 'pit_s3') === 'pit_s3m') m++; r.share = m / 400; r.you = MG.pitFoe(0, 'pit_s3'); r.beast = MG.pitFoe(5, 'pit_wolf'); return r;`);
  check('[10.3] 術者：照該強度的鬥士複製、生命 ×0.85（36→31）、蓄力換吟唱、〈裂骨咒〉＝重擊 ×0.85；八個強度都有；約五個裡一個（' + v9.share + '）；觀戰的路數寫「唸咒」', v9.hp[1] === 31 && v9.pat === 'atk,guard,chant,atk' && v9.spell === '{"name":"裂骨咒","dmg":[10,14]}' && v9.all && v9.share > 0.13 && v9.share < 0.27 && v9.you === 'pit_s3' && v9.beast === 'pit_wolf' && v9.str === '唸咒', v9);

  const v10 = await ev(page, `const r = {}; S.t = 5 * 1440 + 21 * 60; at('houxiang'); PIT.ensure(); PIT.X().oath = S.t; S.hp = G.maxHp();
    const odds0 = PIT.offer().map((o) => o.kind === 'man' ? PIT.selfOdds(o).p : null);
    let un = stubW('mg:pitmage', 0); const o = PIT.offer()[0]; r.oddsM = PIT.selfOdds(o).p; r.ok = PIT.fight(0); r.id = S.combat && S.combat.enemies[0].id; r.name = S.combat && S.combat.enemies[0].name === PIT.nameOf(o.pid); un();
    S.combat = null; S.overlay = null; PIT.X().fought = null; un = stubW('mg:pitmage', 0.99); PIT.fight(0); r.id2 = S.combat && S.combat.enemies[0].id; r.odds = odds0[0]; un(); S.combat = null;
    r.npc = !!window.SHL_NPC && window.SHL_NPC.pickable('arena', [S.world.people[o.pid]]).length === 1; return r;`);
  check('[10.3] 玩家下場對上術者：開打的是會唸咒的那一型（名字仍是那位鬥士），不是術者就照舊；他照樣是鬥坑名單 pickable 的人', v10.ok && /^pit_s\dm$/.test(v10.id) && v10.name && /^pit_s\d$/.test(v10.id2) && v10.npc, v10);

  // ================= 6. 比武的施術開關（Q8 甲；10.3） =================
  const v11 = await ev(page, `const r = {}; reset(); S.loc = 'huiyao'; S.scene = 'town'; S.corrupt = 12; MG.learn('duanwu', 'page'); MG.learn('huanhun', 'page');
    const k0 = S.karma.k, kl = S.karma.log.length;
    G._debug.startCombat(['fest_s3'], { type: 'event', ext: 'fest', kind: 'prelim', spar: true, node: 'huiyao', e: 'none' }); r.noWu = S.combat.ctx.noWu;
    r.ask = MG.preview('duanwu').lines[0]; S.hp = 3; r.hun = (MG.combatActs().find((x) => x.id === 'huanhun') || {}).disabled; S.hp = G.maxHp();
    const n0 = S.log.length; MG.castNow('duanwu'); r.combat = !!S.combat; r.log = logs(n0); r.uses = S.forbid.uses.duanwu; r.deed = (S.karma.log.slice(kl).find((x) => x.id === 'yaoshu') || {}).id || null; r.dk = Math.round((S.karma.k - k0) * 100) / 100; r.dead = !!S.dead;
    reset(); S.loc = 'qingwu'; S.scene = 'wild'; G._debug.startCombat(['bandit'], { type: 'event', spar: true, node: 'qingwu', then: 'qingwu' }); big(S.combat); S.corrupt = 12; const n1 = S.log.length;
    S.combat.atb.you.b = 100; MG.castNow('duanwu'); r.chal = { combat: !!S.combat, noWu: !!(S.combat && S.combat.ctx.noWu), log: /判你輸/.test(logs(n1)) };
    S.hp = 3; r.hunSpar = (MG.combatActs().find((x) => x.id === 'huanhun') || {}).disabled; S.combat = null; reset();
    return r;`);
  check('[Q8 甲] 大會比武：確認框先寫「用禁術當場判輸」；用了照付代價、當場判輸（不死、交回大會的出口）、記「妖術」（善惡 −2）', v11.noWu && /當場判輸/.test(v11.ask) && !v11.combat && /判你輸/.test(v11.log) && v11.uses === 1 && v11.deed === 'yaoshu' && v11.dk === -2 && !v11.dead, v11);
  check('[10.3] 比武不致死：還魂霧不能用（大會與路上的慕名挑戰都是）；慕名挑戰不是大會，用斷霧掌不判輸', v11.hun === true && v11.hunSpar === true && v11.chal.combat && !v11.chal.noWu && !v11.chal.log, v11);

  const v12 = await ev(page, `const r = {}; reset(); S.spells = (S.spells || []).concat('liegu'); S.qi = 30; S.prof.zhoufa.lv = 0;
    G._debug.startCombat(['fest_s3'], { type: 'event', ext: 'fest', kind: 'prelim', spar: true, node: 'huiyao', e: 'none' }); big(S.combat); const line = Math.ceil(G.maxHp() * 0.2); S.hp = line + 1; S.combat.atb.you.b = 100; S.combat.enemies[0].b = -999;
    G.combatAction('do', 'liegu'); r.hp = S.hp; r.line = line; r.combat = !!S.combat; S.combat = null; reset(); return r;`);
  check('[10.3] 比武中裂骨咒的立刻反噬不會把你扣到判輸線下（停在兩成、仍在場上）', v12.hp >= v12.line && v12.combat, v12);

  check('[全程] 沒有 console 錯誤', errs.length === 0, errs.slice(0, 5));
  await browser.close(); srv.close();
  const pass = results.filter((r) => r.ok).length;
  console.log('\n結果：' + pass + '/' + results.length + ' PASS' + (pass === results.length ? '' : '，' + (results.length - pass) + ' FAIL'));
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
