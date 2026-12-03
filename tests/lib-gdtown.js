/* gdtown：荒野 vs 鎮內入口逐動作比對（Node，tools/audit_lib 照 index.html 全部載入；不開瀏覽器）
 * 每個動作：同種子、同起始狀態各跑一次——荒野（scene wild、loc＝那個地點，照 enterNode 後的狀態）直接叫原本的動作；
 * 鎮內（scene town、loc huiyao）經 SHL_SITES.atSite（鎮上 3D 點擊框呼叫的同一個入口）。比對：日誌新增的字、整份狀態差、S.rng 每一次取值的序列。
 * 排除（位置與場景欄位）：scene、loc、siteHome、fireAt、ground.node、townTab／trade／say（建築面板是 UI 狀態，各自關掉後比）。 */
'use strict';
const path = require('path');
const EXCL = ['scene', 'loc', 'siteHome', 'fireAt', 'ground.node'];
const T0 = 18 * 60;   // 起始時刻：第 1 日 18:00（露宿、生火都能做）

function boot(seed) {
  process.env.AUDIT_FULL = '1'; process.env.AUDIT_FAVOR = '1'; process.env.AUDIT_FAME = '1';
  const { W, G } = require(path.join(__dirname, '../tools/audit_lib')).fresh(seed);
  const S = G.state; G._debug.calmWx && G._debug.calmWx(true); W.SHL_TIME._force({ wx: 'clear' });
  S.t = 1440 + T0; S.dest = null; S.event = null;
  return { W, G, S };
}
// 起始狀態：兩邊一樣，只差場景與位置
function setup(ctx, where, site, prep) {
  const { G, S } = ctx;
  S.visited[site] = true; G.nodeState(site);
  if (where === 'wild') { S.scene = 'wild'; S.loc = site; S.ground = { node: site, items: [] }; }
  else { S.scene = 'town'; S.loc = 'huiyao'; S.townTab = null; S.ground = { node: 'huiyao', items: [] }; }
  if (prep) prep(ctx, where);
}
const clone = (o) => JSON.parse(JSON.stringify(o));
function flat(o, pre, out) {
  out = out || {};
  if (o && typeof o === 'object') { const ks = Object.keys(o); if (!ks.length) out[pre] = Array.isArray(o) ? '[]' : '{}'; ks.forEach((k) => flat(o[k], pre ? pre + '.' + k : k, out)); }
  else out[pre] = o;
  return out;
}
function delta(a, b) { const A = flat(a), B = flat(b), d = {}; new Set(Object.keys(A).concat(Object.keys(B))).forEach((k) => { if (A[k] !== B[k]) d[k] = [A[k], B[k]]; }); return d; }
const skip = (k) => EXCL.some((e) => k === e || k.startsWith(e + '.'));

function runOne(act, seed, where) {
  const ctx = boot(seed), { W, G, S } = ctx;
  setup(ctx, where, act.site, act.prep);
  const before = clone(S), rngs = [];
  let rv = S.rng; Object.defineProperty(S, 'rng', { configurable: true, enumerable: true, get: () => rv, set: (v) => { rv = v; rngs.push(v); } });
  const SX = W.SHL_SITES;
  let ok = true;
  if (where === 'wild') act.run(G, W);
  else ok = SX.atSite(act.site, (g) => act.run(g, W));
  if (act.after) act.after(G, W, where);   // 建築面板裡的後續（買、賣、睡），面板關掉
  // 打起來的（探查驚動、夜警）：普攻打到底、收下戰利品——鎮內入口要等仗打完才回鎮上
  let fought = false;
  for (let i = 0; i < 300 && S.scene === 'combat' && !S.dead; i++) { fought = true; G.combatAction('attack'); }
  if (S.scene === 'loot') G.lootDone();
  const after = clone(S);
  return { ok, fought, before, after, rngs, logs: after.log.slice(before.log.length).map((x) => (typeof x === 'string' ? x : x.text)), d: delta(before, after) };
}
function compare(act, seed) {
  const w = runOne(act, seed, 'wild'), t = runOne(act, seed, 'town');
  const keys = new Set(Object.keys(w.d).concat(Object.keys(t.d))), diff = [], excluded = [];
  keys.forEach((k) => { const a = JSON.stringify(w.d[k] && w.d[k][1]), b = JSON.stringify(t.d[k] && t.d[k][1]), sa = JSON.stringify(w.d[k] ? w.d[k][0] : w.after[k]), same = JSON.stringify(w.d[k]) === JSON.stringify(t.d[k]);
    if (same) return; (skip(k) ? excluded : diff).push({ k, wild: w.d[k] || null, town: t.d[k] || null }); });
  const logSame = JSON.stringify(w.logs) === JSON.stringify(t.logs), rngSame = JSON.stringify(w.rngs) === JSON.stringify(t.rngs);
  return { id: act.id, seed, ok: t.ok, fought: w.fought, logSame, rngSame, nRng: [w.rngs.length, t.rngs.length], diff, excluded, logs: w.logs, townLogs: t.logs, end: { wild: [w.after.scene, w.after.loc], town: [t.after.scene, t.after.loc] }, changed: Object.keys(w.d).filter((k) => !skip(k)).length };
}

// ---- 動作表：gd11、gd12 在荒野能做的 site 動作（ui.js sceneWild 行動列、營火選單、sites.js 建築列與 acts） ----
const give = (G, k, n) => G._debug.addItem({ k, n });
const lit = (ctx) => { const S = ctx.S; S.fire = true; S.fireUntil = S.t + 120; S.fireAt = S.loc === 'huiyao' ? undefined : S.loc; };
function acts() {
  const L = [];
  ['gd12', 'gd11'].forEach((site) => {
    const F = (ctx, where) => { lit(ctx); if (where === 'town') ctx.S.fireAt = site; };
    L.push(
      { id: site + ':look（探查）', site, run: (G) => G.explore() },
      { id: site + ':wood（撿柴）', site, run: (G) => G.gatherWood() },
      { id: site + ':track0（追蹤）', site, run: (G) => G.gather('track') },
      { id: site + ':fire 生火', site, prep: (ctx) => { give(ctx.G, 'wood', 2); give(ctx.G, 'tinder', 1); }, run: (G) => G.lightFire() },
      { id: site + ':fire 添柴', site, prep: (ctx, w) => { give(ctx.G, 'wood', 3); F(ctx, w); }, run: (G) => G.addWood(1) },
      { id: site + ':fire 露宿', site, prep: (ctx, w) => { give(ctx.G, 'wood', 6); F(ctx, w); }, run: (G) => { const t = G.state.t; G.campSleep(); if (G.state.t === t) G.campSleep(); } },
      { id: site + ':fire 烹食（烤肉乾糧）', site, prep: (ctx, w) => { give(ctx.G, 'meat', 1); F(ctx, w); }, run: (G) => G.craft('r_ra') },
      { id: site + ':fire 露宿（沒火）', site, run: (G) => { const t = G.state.t; G.campSleep(); if (G.state.t === t) G.campSleep(); } },
    );
  });
  L.push(
    { id: 'gd11:act_look（看稅卡）', site: 'gd11', run: (G, W) => W.SHL_SITES.act('look') },
    { id: 'hut_gd12_stall:market（買）', site: 'gd12', run: (G) => G.setTab('gd12_0'), after: (G) => { const i = G.shopRows().findIndex((r) => r.it.k === 'salt'); G.selectShop(i); G.buy(); G.setTab(null); } },
    { id: 'hut_gd12:bone（借宿）', site: 'gd12', prep: (ctx) => { ctx.S.silver = 60; }, run: (G) => G.setTab('gd12_1'), after: (G) => { G.service('lodge'); G.setTab(null); } },
  );
  return L;
}
module.exports = { acts, compare, runOne, EXCL };
