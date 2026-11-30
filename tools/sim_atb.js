#!/usr/bin/env node
/* 《山海錄》DEV-ATB-1 行動條驗算（SPEC-ATB 重啟對照 R.4）
 * 用法：node tools/sim_atb.js [項目=all] [每組場數=400]
 *   項目：enc 一般遭遇｜line 守線三波｜front 前線三波（K2）｜hunt 狩獵四種開場｜storm 強攻匪窩（遇伏）｜deg 退化檢查
 *         kill 剿匪（kill 委託的敵人與劫匪 ×2／×4）｜rob 埋伏劫道｜all（以上全部）｜sweep 敏感度掃描（§13.3，只跑行動條，不含在 all）
 *   環境變數 ATB=0 只跑回合制、ATB=1 只跑行動條；沒給兩邊都跑（同一批種子，tools/audit_lib.js 的 seeds()）。
 *   環境變數 P＝行動條參數覆寫（只作用在行動條那欄），例 P='K=0.4,l=0.5,START_MAX=60'：
 *     K、START_MAX、STAG_B、FOE_W 直接改 D.ATB；h＝重招 W 超過 100 的部分倍率、l＝輕行動 W 少於 100 的部分倍率（§13.3）；RET＝撤退失敗 W；
 *     spd_<敵人碼>＝該敵人的速度（只在 data.js 的敵人上有效；載在 atb.js 之後的檔不吃）。
 * 回合制＝把 BASE（預設 4adea0a，行動條上線前最後一版）的 js/game.js 用 git show 取出來載入，其餘檔照 audit_lib 的清單；
 * 行動條＝現在的 js/game.js＋js/atb.js。打法照 tools/sim_mil.js 的 fight()（§13.2 決策器 B）：生命 <45% 喝藥、有重擊意圖就防禦，否則普攻。
 * 一場最多 80 手；沒分勝負算「未完」。天候固定晴、無風（不擲大霧先手）。
 */
'use strict';
const path = require('path'), fs = require('fs'), os = require('os'), cp = require('child_process');
const AL = require('./audit_lib');
const JS = path.join(__dirname, '../js');
const BASE = process.env.BASE || '4adea0a';
const ITEM = process.argv[2] || 'all', N = +(process.argv[3] || 400);
const SIDES = process.env.ATB === '0' ? [0] : process.env.ATB === '1' ? [1] : [0, 1];

let OLD = null;
function oldGame() {
  if (OLD) return OLD;
  OLD = path.join(os.tmpdir(), 'sim_atb_game_' + BASE + '.js');
  if (!fs.existsSync(OLD)) fs.writeFileSync(OLD, cp.execSync('git show ' + BASE + ':js/game.js', { cwd: path.join(__dirname, '..'), maxBuffer: 1 << 26 }));
  return OLD;
}
// §13.3 的參數覆寫：h、l 照 ACT 表現值縮放（retreat 另由 RET 管）
function setP(A, p) {
  Object.keys(p).forEach((k) => {
    const x = p[k];
    if (k === 'h' || k === 'l') Object.keys(A.ACT).forEach((id) => { if (id === 'retreat') return; const w = A.ACT[id].w; if (k === 'h' && w > 100) A.ACT[id].w = 100 + (w - 100) * x; if (k === 'l' && w < 100) A.ACT[id].w = 100 - (100 - w) * x; });
    else if (k === 'RET') A.ACT.retreat.w = x;
    else if (k.startsWith('spd_')) global.window.SHL_DATA.ENEMIES[k.slice(4)].spd = x; // 敵人速度（§13.4 第 1 步不夠時才動）
    else A[k] = x;
  });
}
const parseP = (str) => { const p = {}; (str || '').split(',').filter(Boolean).forEach((kv) => { const [k, v] = kv.split('='); p[k.trim()] = +v; }); return p; };
let PENV = parseP(process.env.P);
function fresh(seed, atb, tweak) {
  global.window = {}; global.location = { search: '' };
  const files = AL.FILES.slice(); files.splice(files.indexOf('route_data.js') + 1, 0, 'mil_data.js');
  files.forEach((f) => {
    const p = f === 'game.js' && !atb ? oldGame() : path.join(JS, f);
    delete require.cache[require.resolve(p)]; require(p);
    if (f === 'atb.js') { if (atb) setP(global.window.SHL_DATA.ATB, PENV); if (tweak) tweak(global.window.SHL_DATA.ATB); }
  });
  const W = global.window, G = W.SHL, e = console.error; console.error = () => {};
  G.init({ seed, fresh: true, origin: 'drifter' }); console.error = e;
  G._debug.calmWx(true); G._debug.forceWeather('clear');
  if (atb && tweak && tweak.full) G.Time.on('combat.start', (e) => e.enemies.forEach((en) => (en.b = 100))); // 退化檢查：敵人也從 100 起（同刻你先），才等於「你先、敵人接著」的一輪
  return { G, K: G._k, S: G.state, D: W.SHL_DATA };
}
function pots(G, K, S, n) { S.pack = S.pack.map((x) => (x && x.k === 'pot_hp' ? null : x)); if (n) K.addItem({ k: 'pot_hp', n }); }
function gear(K, S, list) { list.forEach((b) => { const eq = K.newEq(b).eq; S.equip[K.eqBase(eq).slot] = eq; }); }
// 古窯清理級・平民〔暫，本包自訂；SPEC-02 沒寫熟練度〕：素質全 10、刀劍 25（流血刀法）、盾 25、閃避 15、輕甲 15。前線換成制式裝備，所以只差熟練度
const CLEAR = { dao: 25, dun: 25, shan: 15, qing: 15 };
function vet(S) { Object.keys(CLEAR).forEach((k) => (S.prof[k].lv = CLEAR[k])); }
// 一場：回傳 { r: win|dead|open|fled, lost: 扣掉的生命, pot: 喝了幾瓶, hands }
// run＝可以撤退（照 tools/audit_agent.js 的 fightRound：沒藥且兩成五以下撤退、第 40 手以後撤退）
function fight(G, S, run) {
  const hp0 = S.hp, p0 = G.countItem('pot_hp'); let n = 0;
  while (S.combat && !S.dead && n++ < 80) {
    const c = S.combat, fr = S.hp / G.maxHp(), pot = G.countItem('pot_hp') > 0;
    if (run && n > 40) { G.combatAction('retreat'); continue; }
    if (fr < 0.45 && pot) { G.combatAction('potion'); continue; }
    if (run && fr < 0.25 && !pot) { G.combatAction('retreat'); continue; }
    const heavy = c.enemies.some((e) => e.hp > 0 && e.intent && e.intent.k === 'heavy');
    G.combatAction(heavy ? 'defend' : 'attack');
  }
  const r = S.dead ? 'dead' : S.combat ? 'open' : S.scene === 'loot' ? 'win' : 'fled';
  if (S.scene === 'loot') G.lootDone();
  return { r, lost: hp0 - Math.max(0, S.hp), pot: p0 - G.countItem('pot_hp'), hands: n };
}
const r1 = (x) => (x === null ? '—' : Math.round(x * 10) / 10);
function agg(rs) {
  const w = rs.filter((x) => x.r === 'win');
  return { win: AL.pct(w.length, rs.length), dead: AL.pct(rs.filter((x) => x.r === 'dead').length, rs.length), lost: r1(AL.mean(w.map((x) => x.lost))), pot: r1(AL.mean(w.map((x) => x.pot))), hands: r1(AL.mean(w.map((x) => x.hands))) };
}
function row(name, per) { // per[side] = agg
  const f = (a) => '勝 ' + a.win + '%・死 ' + a.dead + '%・勝場受傷 ' + a.lost + '・藥 ' + a.pot + '・手數 ' + a.hands;
  const s = SIDES.map((k) => (k ? '行動條 ' : '回合制 ') + f(per[k])).join('｜');
  const d = per[0] && per[1] ? '｜Δ勝 ' + r1(per[1].win - per[0].win) + ' 點' + (Math.abs(per[1].win - per[0].win) > 10 ? ' ★差太多' : '') : '';
  console.log('  ' + name + '：' + s + d);
  return per;
}
const SEEDS = AL.seeds(N, 0);
function many(fn) { const per = {}; SIDES.forEach((atb) => { per[atb] = agg(SEEDS.map((sd) => fn(sd, atb))); }); return per; }

// ---------- 一般遭遇：平民起手裝備、生命全滿、金創藥水 ×2 ----------
function enc(tweak, tag, only) {
  console.log('\n## 一般遭遇' + (tag || '') + '（平民、藥水 ×2、' + N + ' 場／組）');
  const groups = only || [['wolf'], ['boar'], ['bug'], ['leech'], ['deserter'], ['bogcorpse'], ['corpse', 'corpse'], ['bandit', 'bandit'], ['bandit', 'bandit', 'bandit', 'bandit'], ['patrol', 'patrol'], ['escort_guard']];
  groups.forEach((ids) => row(ids.join('＋'), many((sd, atb) => {
    const { G, K, S } = fresh(sd, atb, tweak); pots(G, K, S, 2); S.hp = G.maxHp(); S.fat = 0;
    K.startCombat(ids.slice(), { type: 'wild', node: 'qingwu' }); return fight(G, S);
  })));
}
// ---------- 多波：每波前回滿、不可撤退、藥水跨波不補 ----------
function waves(name, kit, wl, potN, tweak, pre) {
  const per = {};
  SIDES.forEach((atb) => {
    let all = 0; const die = [0, 0, 0];
    SEEDS.forEach((sd) => {
      const { G, K, S } = fresh(sd, atb, tweak); gear(K, S, kit); if (potN !== null) pots(G, K, S, potN); if (pre) pre(S);
      let w = 0;
      for (; w < wl.length; w++) { S.hp = G.maxHp(); S.fat = 0; K.startCombat(wl[w].slice(), { type: 'event', node: 'huiyao', then: 'huiyao', noRetreat: true }); if (fight(G, S).r !== 'win') break; }
      if (w === wl.length) all++; else die[w]++;
    });
    per[atb] = { all: AL.pct(all, N), die: die.map((x) => AL.pct(x, N)) };
  });
  const s = SIDES.map((k) => (k ? '行動條 ' : '回合制 ') + '全過 ' + per[k].all + '%（倒在第 1／2／3 波 ' + per[k].die.join('／') + '%）').join('｜');
  const d = per[0] && per[1] ? '｜Δ ' + r1(per[1].all - per[0].all) + ' 點' + (Math.abs(per[1].all - per[0].all) > 10 ? ' ★差太多' : '') : '';
  console.log('  ' + name + '：' + s + d);
  return per;
}
function line(tweak, tag) {
  const D = fresh(1, 1).D, W = D.MIL.LINE.waves;
  console.log('\n## 守線三波' + (tag || '') + '（' + W.map((x) => x.join('＋')).join('／') + '；' + N + ' 局／組）');
  waves('平民起手（自己的裝備）', [], W, null, tweak);
  waves('制式（短刃、木盾、皮甲）', ['blade_short', 'buckler', 'leather'], W, null, tweak);
  waves('精良（長刀、鐵盾、鐵甲、鐵盔）', ['saber', 'ironshield', 'mail', 'helm'], W, null, tweak);
}
function front() {
  const D = fresh(1, 1).D, F = D.LAW.FRONT;
  console.log('\n## 前線三波 K2（制式裝備、金創藥水 ×' + F.potions + '；' + F.wave.map((x) => x.join('＋')).join('／') + '；' + N + ' 局；判準平民 20–40%、清理級 ≥70%）');
  waves('平民', F.gear, F.wave, F.potions);
  waves('古窯清理級', F.gear, F.wave, F.potions, null, vet);
}
// ---------- 狩獵四種開場：一般、設陷（開場失衡）、追獵（stun 1）、兩者都有 ----------
function hunt() {
  console.log('\n## 狩獵四種開場（平民、藥水 ×2；' + N + ' 場／組）');
  ['wolf', 'boar', 'redboar'].forEach((id) => {
    [['一般', 0, 0], ['設陷', 1, 0], ['追獵', 0, 1], ['設陷＋追獵', 1, 1]].forEach(([nm, trap, stun]) => row(id + '・' + nm, many((sd, atb) => {
      const { G, K, S } = fresh(sd, atb); pots(G, K, S, 2); S.hp = G.maxHp(); S.fat = 0;
      // 設陷：照 route_hunt.js 的 combat.start 處理器（不經身分與陷阱狀態）
      if (trap) G.Time.on('combat.start', (e) => e.enemies.forEach((en) => { en.stag = Math.max(en.stag || 0, 1); en.charged = false; }));
      K.startCombat([id], { type: 'hunt', node: 'qingwu' }, { stun }); return fight(G, S);
    })));
  });
}
function storm() {
  console.log('\n## 強攻匪窩（遇伏 ambush；平民、藥水 ×2；' + N + ' 場／組；只報數字給 SPEC-DYN D-3）');
  [2, 3, 4].forEach((n) => row('劫匪 ×' + n, many((sd, atb) => {
    const { G, K, S } = fresh(sd, atb); pots(G, K, S, 2); S.hp = G.maxHp(); S.fat = 0;
    K.startCombat(Array(n).fill('bandit'), { type: 'wild', node: 'qingwu' }, { ambush: true }); return fight(G, S);
  })));
}
// ---------- 剿匪（R.4 S4）：kill 委託的對手與劫匪 ×2／×4；平民與清理級、藥水 ×2、可以撤退 ----------
// S4 的報酬比值（AC-E8）第一批不驗（SPEC-01 v0.5 18:19），這裡只比兩邊的勝率、死亡率與勝場受傷
function kill() {
  const D = fresh(1, 1).D, P = D.QUEST_GEN.kill.pool.map(([id, n]) => Array(n).fill(id));
  P.push(['bandit', 'bandit'], ['bandit', 'bandit', 'bandit', 'bandit']);
  [['平民', null], ['清理級', vet]].forEach(([nm, pre]) => {
    console.log('\n## 剿匪・' + nm + '（藥水 ×2、可撤退；' + N + ' 場／組）');
    P.forEach((ids) => row(ids.join('＋'), many((sd, atb) => {
      const { G, K, S } = fresh(sd, atb); pots(G, K, S, 2); if (pre) pre(S); S.hp = G.maxHp(); S.fat = 0;
      K.startCombat(ids.slice(), { type: 'wild', node: 'qingwu' }); return fight(G, S, true);
    })));
  });
}
// ---------- 埋伏劫道（R.4；sim_black.js 第 5 項的兩種對手）：一般開場、藥水 ×2、可撤退；判準死亡率差 ≤5 點 ----------
function rob() {
  console.log('\n## 埋伏劫道（平民、藥水 ×2、可撤退；' + N + ' 場／組；判準死亡率差 ≤5 點）');
  [['patrol', 'patrol'], ['escort_guard']].forEach((ids) => {
    const per = row(ids.join('＋'), many((sd, atb) => {
      const { G, K, S } = fresh(sd, atb); pots(G, K, S, 2); S.hp = G.maxHp(); S.fat = 0;
      K.startCombat(ids.slice(), { type: 'event', node: 'qingwu', then: 'qingwu' }); return fight(G, S, true);
    }));
    if (per[0] && per[1]) console.log('    Δ死 ' + r1(per[1].dead - per[0].dead) + ' 點' + (Math.abs(per[1].dead - per[0].dead) > 5 ? ' ★超過 5 點' : ''));
  });
}
// ---------- 敏感度掃描（§13.3）：K2 前線平民與清理級，只跑行動條；先一維（其他取目前值），再 K×h×l 全格 ----------
// 用法：node tools/sim_atb.js sweep [每格場數=600] [full＝加跑三維全格]
function sweep() {
  const base = Object.assign({}, PENV), D = fresh(1, 1).D, F = D.LAW.FRONT;
  const one = (p) => {
    PENV = Object.assign({}, base, p); const r = {};
    [['civ', null], ['vet', vet]].forEach(([k, pre]) => {
      let all = 0;
      SEEDS.forEach((sd) => {
        const { G, K, S } = fresh(sd, 1); gear(K, S, F.gear); pots(G, K, S, F.potions); if (pre) pre(S);
        let w = 0; for (; w < F.wave.length; w++) { S.hp = G.maxHp(); S.fat = 0; K.startCombat(F.wave[w].slice(), { type: 'law', kind: 'wave', idx: w, node: 'duyin', noRetreat: true }); if (fight(G, S).r !== 'win') break; }
        if (w === F.wave.length) all++;
      });
      r[k] = AL.pct(all, N);
    });
    r.ok = r.civ >= 20 && r.civ <= 40 && r.vet >= 70;
    return r;
  };
  const tag = (p, r) => '  ' + Object.keys(p).map((k) => k + '=' + p[k]).join(' ') + '：平民 ' + r.civ + '%・清理級 ' + r.vet + '%' + (r.ok ? '' : ' ★不在目標內');
  console.log('\n## 敏感度掃描（K2 前線；' + N + ' 局／格；中心＝' + (JSON.stringify(base) === '{}' ? '目前的 D.ATB' : JSON.stringify(base)) + '；判準平民 20–40%、清理級 ≥70%）');
  console.log(tag({ 中心: '' }, one({})));
  const G1 = { K: [0.25, 0.35, 0.5, 0.65, 0.75], h: [0.5, 0.75, 1, 1.25], l: [0, 0.5, 1, 1.5], STAG_B: [-25, -50, -100], START_MAX: [20, 40, 60] };
  Object.keys(G1).forEach((k) => G1[k].forEach((x) => { const p = {}; p[k] = x; console.log(tag(p, one(p))); }));
  console.log('  （撤退失敗 W 不掃：K2 前線不能撤退）');
  if (process.argv[4] === 'full') G1.K.forEach((K) => G1.h.forEach((h) => G1.l.forEach((l) => console.log(tag({ K, h, l }, one({ K, h, l }))))));
}
// 退化檢查（R.4）：K=0、所有 W=100、失衡＝整整一手（−100）→ 應近似回合制（差 ≤2 個百分點）。
// 規格寫「你 100／敵人 0 起始」，但那樣敵人第一輪會整個晚一手（同刻你先），所以這裡敵人也從 100 起。
// 注意：回合制裡比你快的敵人（狼 12、紅霧妖 13）每輪都排在你前面，K=0 時大家同速、你先，所以有快敵的組本來就不會退化成回合制；
// 只拿「不比你快」的敵人（速度 ≤10）比才有意義，守線（全是狼）照跑當參考。
function deg() {
  const tw = (A) => { A.K = 0; A.START_MAX = 0; A.STAG_B = -100; A.FIRST_CUT = 0; Object.keys(A.ACT).forEach((k) => (A.ACT[k].w = 100)); }; tw.full = true;
  const T = '・退化檢查（行動條那欄用 K=0、W 全 100、雙方起始 100、失衡 −100）';
  enc(tw, T, [['boar'], ['deserter'], ['bogcorpse'], ['corpse', 'corpse'], ['bandit', 'bandit'], ['patrol', 'patrol']]);
  line(tw, T + '・參考（狼比你快）');
}
const T0 = Date.now();
console.log('# sim_atb：回合制＝' + BASE + ' 的 game.js；行動條＝目前的 js/');
({ enc, line: () => line(), front, hunt, storm, deg, kill, rob, sweep, all: () => { enc(); line(); front(); hunt(); storm(); kill(); rob(); deg(); } })[ITEM]();
console.log('\n（' + Math.round((Date.now() - T0) / 1000) + ' 秒）');
