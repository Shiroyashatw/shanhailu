#!/usr/bin/env node
/* 《山海錄》DEV-ARENA-c 押注的期望值掃描（SPEC-ARENA 第 13 節待驗算第 2 項；8.3）
 * 用法：node tools/sim_pit.js bets [每組場數=600]
 *   不開瀏覽器：照 index.html 的順序載入全部遊戲邏輯（不載 ui*、icons*、scenes*），用的是遊戲裡同一份公式（SHL_PIT.price、selfOdds、back）。
 *   1. NPC 對 NPC（鬥坑人對人）：強度 1–8 × 1–8 × 雙方武名檔 0–4，兩邊都押；p＝1.5^s甲 ÷（1.5^s甲＋1.5^s乙）（6.3）
 *   2. 獸場：鬥士真勝率 0.92（定案九 4 的固定輸率 0.08）× 鬥士武名檔 0–4，兩邊都押
 *   3. 鬼市暗盤：大會強度 1–12 × 1–12 × 武名檔 0–4；p＝強度 ÷ 強度和（js/evt_fest.js 的 npcWin）
 *      每一組另外算押 1–60 兩每一個整數注、拿回「往下取到 0.5」之後的期望值（取最大的那個）。
 *   4. 押自己：三種裝備（SPEC-ARENA 8.1：起手、中等、好裝）× 對手（鬥士 s1–8、灰髯狼、山豬、赤鬃異豬），真的跑戰鬥引擎 N 場
 *      （照 tools/sim_mil.js 的打法：生命 < 45% 喝藥、看到重擊就防禦；noRetreat），真勝率 × 莊家的一賠 − 1；武名檔 0 與 4 各算一次。
 * 目標：全部 ≤ 0；押自己有任一組 > 0 就把 margin 0.15 往上調。
 */
'use strict';
const path = require('path');
const fs = require('fs');
const ROOT = path.join(__dirname, '..');
const FILES = [...fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').matchAll(/src="js\/([^"]+)"/g)].map((m) => m[1]).filter((f) => !/^(ui|icons|scenes)/.test(f));
const mode = process.argv[2] || 'bets', N = +(process.argv[3] || 600);
function fresh(seed) {
  global.window = {}; global.location = { search: '' };
  FILES.forEach((f) => { const p = path.join(ROOT, 'js', f); delete require.cache[require.resolve(p)]; require(p); });
  const W = global.window, G = W.SHL, e = console.error; console.error = () => {};
  G.init({ seed, fresh: true, origin: 'drifter' }); console.error = e;
  return { W, G, K: G._k, S: G._k.S, D: W.SHL_DATA, PIT: W.SHL_PIT };
}
const pct = (v) => (v * 100).toFixed(1) + '%';
if (mode !== 'bets') { console.log('用法：node tools/sim_pit.js bets [每組場數]'); process.exit(1); }

const { D, PIT } = fresh(1);
const B = D.PITS.dy.bet, winP = (a, b) => Math.pow(1.5, a) / (Math.pow(1.5, a) + Math.pow(1.5, b));
// 押 1 兩的期望值（不取整）與押 1–cap 兩、取整後最好的那一注
function ev(p, ta, tb, cap) {
  const o = PIT.price(p, ta, tb); let best = -Infinity;
  for (let a = 1; a <= cap; a++) best = Math.max(best, (p * PIT.back(a, o.ret)) / a - 1);
  return [p * o.ret - 1, best];
}
function scan(name, pairs, cap) {
  let max = -Infinity, maxR = -Infinity, at = null, n = 0, lo = Infinity;
  pairs.forEach(([p, lab]) => { for (let ta = 0; ta <= 4; ta++) for (let tb = 0; tb <= 4; tb++) {
    const [e, r] = ev(p, ta, tb, cap); n++; lo = Math.min(lo, e);
    if (e > max) { max = e; at = lab + ' 名氣檔 ' + ta + '／' + tb; } maxR = Math.max(maxR, r);
  } });
  console.log('  ' + name + '：' + n + ' 組；期望值 ' + pct(lo) + ' 到 ' + pct(max) + '（最高在 ' + at + '）；押 1–' + cap + ' 兩取整後最高 ' + pct(maxR) + (max <= 0 && maxR <= 0 ? '　→ 全部 ≤ 0' : '　→ 有 > 0！'));
  return max <= 0 && maxR <= 0;
}
console.log('## 押注期望值（每押 1 兩；抽成 ' + B.vig + '、σ 每檔 ' + B.sigma + ' 上限 ' + B.sigmaCap + '、q 上限 ' + B.qCap + '）');
const man = []; for (let a = 1; a <= 8; a++) for (let b = 1; b <= 8; b++) man.push([winP(a, b), 's' + a + ' 對 s' + b]);
const beast = [[1 - D.PITS.dy.beastLose, '押鬥士'], [D.PITS.dy.beastLose, '押野獸']];
const fest = []; for (let a = 1; a <= 12; a++) for (let b = 1; b <= 12; b++) fest.push([a / (a + b), 's' + a + ' 對 s' + b]);
let ok = scan('鬥坑人對人（大場上限 ' + B.cap.big + '）', man, B.cap.big);
ok = scan('獸場（夜場上限 ' + B.cap.night + '）', beast, B.cap.night) && ok;
ok = scan('鬼市暗盤（每注 ' + B.dark.amt + '）', fest, B.dark.amt) && ok;

// ---------------- 押自己：真的打 ----------------
function fight(G, S) {
  let n = 0;
  while (S.combat && !S.dead && n++ < 120) {
    const c = S.combat, fr = S.hp / G.maxHp(), pot = G.countItem('pot_hp') > 0;
    if (fr < 0.45 && pot) { G.combatAction('potion'); continue; }
    const heavy = c.enemies.some((e) => e.hp > 0 && e.intent && e.intent.k === 'heavy');
    G.combatAction(heavy ? 'defend' : 'attack');
  }
  return !S.dead && !S.combat;
}
const KITS = {
  起手: { eq: ['saber'], pot: 0 },
  中等: { eq: [['saber', 'blue'], 'leather'], pot: 3 },
  好裝: { eq: [['saber', 'rare'], 'mail'], pot: 4 },
};
const FOES = [1, 2, 3, 4, 5, 6, 7, 8].map((s) => ({ kind: 'man', s, label: '鬥士 s' + s })).concat([['wolf', 1], ['boar', 2], ['redboar', 5]].map(([b, s]) => ({ kind: 'beast', beast: b, s, label: D.ENEMIES[b].name })))
  .concat(D.ENEMIES.pit_s1m ? [1, 2, 3, 4, 5, 6, 7, 8].map((s) => ({ kind: 'man', s, mage: true, label: '術者 s' + s })) : []) // DEV-MAGIC-e 的鬥坑術者（生命 ×0.85、蓄力換成唸咒）
  .filter((o) => !process.env.ONLY || o.label === process.env.ONLY);
console.log('\n## 押自己（' + N + ' 場／組；p模型＝b³÷(a³＋b³)，q自己＝min(0.97, p模型＋' + B.self.margin + '＋' + B.self.perTier + '×武名檔)）');
let selfMax = -Infinity, selfAt = '', need = 0, needAt = '';
Object.keys(KITS).forEach((kn) => {
  const row = [];
  FOES.forEach((o) => {
    let w = 0, q = null, pm = 0, ret0 = null, ret4 = null;
    for (let i = 0; i < N; i++) {
      const { G, K, S } = fresh(5000 + i);
      KITS[kn].eq.forEach((x) => { const [b, r] = Array.isArray(x) ? x : [x]; const eq = K.newEq(b, r).eq; S.equip[K.eqBase(eq).slot] = eq; });
      S.hp = G.maxHp();
      S.pack = S.pack.map((it) => (it && it.k === 'pot_hp' ? null : it));   // 出身帶的藥水先拿掉，照裝備表給
      if (KITS[kn].pot) K.addItem({ k: 'pot_hp', n: KITS[kn].pot });
      if (i === 0 && o.mage) { o.pid = 1; while (o.pid < 5000 && !/m$/.test(window.SHL_MAGIC.pitFoe(o.pid, 'pit_s' + o.s))) o.pid++; } // 找一個擲成術者的人，賠率才會照術者算
      if (i === 0) { const od = window.SHL_PIT.selfOdds(o); q = od.q; pm = od.p; ret0 = od.ret; ret4 = (1 - B.vig) / Math.min(B.qCap, od.p + B.self.margin + 4 * B.self.perTier); }
      K.startCombat([o.kind === 'beast' ? 'pit_' + o.beast : 'pit_s' + o.s + (o.mage ? 'm' : '')], { type: 'event', node: 'houxiang', then: 'houxiang', noRetreat: true });
      if (fight(G, S)) w++;
    }
    const p = w / N, e0 = p * ret0 - 1, e4 = p * ret4 - 1, nd = (1 - B.vig) * p - pm;   // 武名 0 檔要多算幾個百分點才不虧
    if (nd > need) { need = nd; needAt = kn + ' 對 ' + o.label; }
    if (Math.max(e0, e4) > selfMax) { selfMax = Math.max(e0, e4); selfAt = kn + ' 對 ' + o.label; }
    row.push(o.label + ' 勝 ' + pct(p) + '（p模型 ' + pm.toFixed(2) + '）q ' + q.toFixed(2) + ' 期望 ' + pct(e0) + '／' + pct(e4));
  });
  console.log('  ' + kn + '：\n    ' + row.join('\n    '));
});
console.log('  margin 至少要 ' + need.toFixed(3) + ' 才全部 ≤ 0（' + needAt + '）');
console.log('  押自己最高 ' + pct(selfMax) + '（' + selfAt + '）' + (selfMax <= 0 ? '　→ 全部 ≤ 0' : '　→ 有 > 0，margin 要往上調'));
console.log('\n結論：' + (ok && selfMax <= 0 ? '全部 ≤ 0' : '有 > 0 的組合'));
