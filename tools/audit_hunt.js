/* 《山海錄》DEV-HUNT 粗略驗算（山獵盟、皮匠行、皮件；SPEC-FAC 第 5 節 F-2 的皮件版、F-5 不做）
 * 用法：node tools/audit_hunt.js
 * 在 Node 裡照 index.html 載入遊戲（tools/audit_lib.js），買賣、硝皮、做皮件都走真的函式（setTab → buy → runAction／Craft.brew → sellPrice）。
 *   第 1 部分：同店「買料 → 做皮件 → 賣回」：每家有賣皮料（燻皮）的店 × 會的版型 × 皮匠／老師傅 × 議價 1.00／1.15／1.40；稀有度一定升一級（最壞情況）。
 *              另掃「在獵棚、皮匠鋪買東西立刻賣回」（捕獸夾、獸腦、樹皮、粗鹽）。
 *   第 2 部分：每小時收入（議價 1.00）：打獵 → 直接賣／硝皮 → 皮件 → 賣，對照委託板收集單、山獵盟與皮匠行的差事。
 *              打一頭野獸算 1.5 小時（追蹤 1 小時＋戰鬥與收拾，取值）；剝皮 0（散皮），獸皮、生肉取掉落區間的平均。
 */
'use strict';
const A = require('./audit_lib');
const f1 = (x) => Math.round(x * 10) / 10;
const BONUS = [{ b: '1.00', kou: 10 }, { b: '1.15', kou: 25 }, { b: '1.40', kou: 50 }];

function game(kou) {
  const { W, G } = A.fresh(1129); const S = G.state, D = W.SHL_DATA, RT = W.SHL_ROUTE, CR = G.Craft;
  S.attr.kou = kou; S.silver = 100000; S.world.tide = null; S.world.next = 1e9;
  S.equip.bag = G._debug.newEq('bag_fine').eq; while (S.pack.length < G.bagCap()) S.pack.push(null);
  const town = (bid) => { const B = D.BUILDINGS[bid]; S.scene = 'town'; S.loc = B.place; S.dead = null; S.t = Math.floor(S.t / 1440) * 1440 + 600; S.fat = 0; S.food = 80; S.hp = G.maxHp(); G.setTab(bid); };
  const member = (f, rk) => { RT.ensure(); S.ident.guilds[f] = { rank: rk, since: 1, feats: [] }; if (f === 'pijiang') CR.K('pi').recipes.forEach((R) => { if (!CR.knownList('pi').includes(R.id) && (rk >= 2 || R.grade !== 'mi' && R.id !== 'v_bag_travel')) CR.knownList('pi').push(R.id); }); };
  const sell1 = (bid, k, q) => { town(bid); G._debug.addItem(q ? { k, n: 1, q } : { k, n: 1 }); const it = S.pack.find((x) => x && x.k === k); const v = G.sellPrice(it); S.pack = S.pack.map((x) => (x === it ? null : x)); return v; };
  return { W, G, S, D, RT, CR, town, member, sell1 };
}
function make(g, rid, mats, method) {
  const { G, S, CR } = g;
  G._debug.addItem({ k: 'salt', n: 1 }); mats.forEach(([k, n, q]) => G._debug.addItem(q ? { k, n, q } : { k, n }));
  CR.clear('pi'); CR.pick('pi', rid); CR.clear('pi'); mats.forEach(([k, n, q]) => CR.add('pi', k, n, undefined, q || 'white')); CR.setLead('pi', 'salt'); CR.setMethod('pi', method || 'sheng');
  const t0 = S.t, s0 = S.silver, before = S.pack.slice(); CR.brew('pi');
  if (method === 'shu') { S.t += 1440; CR.collect('pi'); }
  return { it: S.pack.find((x) => x && x.k === 'eq' && !before.includes(x)), hours: (method === 'shu' ? 1 : (S.t - t0) / 60), fee: s0 - S.silver };
}

// ================= 第 1 部分 =================
console.log('# DEV-HUNT 驗算\n\n## 1. 同店買料 → 做皮件 → 賣回（稀有度一定升一級；扣 5% 交易稅）\n');
let loops = 0, tried = 0; const best = [];
BONUS.forEach(({ b, kou }) => [1, 2].forEach((rk) => {
  const g0 = game(kou), D = g0.D, T = g0.CR.K('pi');
  const shops = Object.keys(D.BUILDINGS).filter((bid) => D.BUILDINGS[bid].stock || D.BUILDINGS[bid].pool || D.BUILDINGS[bid].fixed);
  shops.forEach((bid) => {
    g0.town(bid); const matsHere = g0.G.shopRows().filter((r) => r.it.k !== 'eq' && T.mats[r.it.k]).map((r) => r.it.k);
    matsHere.forEach((mk) => T.recipes.filter((R) => !R.items).forEach((R) => {
      const g = game(kou); g.member('pijiang', rk); g.G._debug.craftForce({ grade: 0, up: 0, ruin: 0.99, all: 0.5 });
      g.town(bid); const i = g.G.shopRows().findIndex((r) => r.it.k === mk); if (i < 0) return;
      const row = g.G.shopRows()[i]; if (row.stock < R.minCount) return;
      g.S.pack = g.S.pack.map(() => null);
      g.G.selectShop(i); g.G.setQty(R.minCount - 1); const s0 = g.S.silver; g.G.buy(); const paid = s0 - g.S.silver; if (!paid) return;
      g.S.pack = g.S.pack.map(() => null);
      g.town('hy_leather'); const r = make(g, R.id, [[mk, R.minCount]], 'shu'); if (!r.it) return;
      g.town(bid); const p = g.G.sellPrice(r.it), got = p - Math.floor(p * 0.05);
      tried++; const net = got - paid - r.fee - 4; // 粗鹽 4 兩
      if (net > 0) loops++;
      best.push({ net, txt: '議價 ' + b + '・' + ['', '皮匠', '老師傅'][rk] + '・' + D.BUILDINGS[bid].name + '：' + D.ITEMS[mk].name + '×' + R.minCount + ' → ' + R.name + '（' + r.it.eq.rarity + '）買 ' + paid + '＋鹽 4＋皮架 ' + r.fee + '，賣回 ' + got + '，差 ' + net });
    }));
  });
}));
best.sort((a, b) => b.net - a.net).slice(0, 5).forEach((x) => console.log('- ' + x.txt));
console.log('\n共試 ' + tried + ' 組；穩賺（差 > 0）' + loops + ' 組。');
let buyBack = 0, bbTried = 0; const bb = [];
BONUS.forEach(({ b, kou }) => ['liepeng_0', 'hy_leather'].forEach((bid) => {
  const g = game(kou); g.member('shanlie', 2); g.member('pijiang', 2); g.town(bid);
  g.G.shopRows().forEach((row) => { const pay = g.G.buyPrice(row), p = g.G.sellPrice(row.it), got = p - Math.floor(p * 0.05); bbTried++; if (got > pay) buyBack++; bb.push('議價 ' + b + '・' + g.D.BUILDINGS[bid].name + ' ' + g.D.ITEMS[row.it.k].name + '：買 ' + pay + '、賣回 ' + got); });
}));
console.log('\n在獵棚、皮匠鋪（兩個行會都核心）買下立刻賣回：共試 ' + bbTried + ' 組；穩賺 ' + buyBack + ' 組。（' + bb.slice(-4).join('；') + '）');

// ================= 第 2 部分 =================
console.log('\n## 2. 每小時收入（議價 1.00；打一頭野獸 1.5 小時）\n');
{
  const g = game(10), D = g.D, P = D.PRICES, E = D.ENEMIES, HK = 1.5;
  const avg = (a) => (a[0] + a[1]) / 2;
  const kill = { hide: (avg(E.wolf.skin) * 3 + avg(E.boar.skin)) / 4, meat: (avg(E.wolf.meat) * 3 + avg(E.boar.meat)) / 4 }; // 枯骨獸徑：狼跡 3、豬跡 1
  const row = (a, v, h, x) => console.log('| ' + a + ' | ' + f1(v) + ' | ' + f1(h) + ' | ' + f1(v / h) + ' | ' + (x || '') + ' |');
  console.log('每頭平均：獸皮 ' + f1(kill.hide) + '、生肉 ' + f1(kill.meat) + '。\n');
  console.log('| 做法 | 收入 | 時數 | 每小時 | 另得 |\n| --- | --- | --- | --- | --- |');
  const sellAt = (bid, f, rk) => { const gg = game(10); if (f) gg.member(f, rk); return { hide: gg.sell1(bid, 'hide'), meat: gg.sell1(bid, 'meat'), lt: gg.sell1(bid, 'leather_t') }; };
  const s0 = sellAt('hy_market'), s1 = sellAt('liepeng_0', 'shanlie', 0), s2 = sellAt('liepeng_0', 'shanlie', 2), s3 = sellAt('hy_leather', 'pijiang', 2);
  row('打獵 → 皮肉賣給灰窯鎮天星分號（沒入會）', kill.hide * s0.hide + kill.meat * s0.meat, HK);
  row('打獵 → 賣給獵棚（跟獵，渡陰關行情 +10%）', kill.hide * s1.hide + kill.meat * s1.meat, HK);
  row('打獵 → 賣給獵棚（老獵 +20%）', kill.hide * s2.hide + kill.meat * s2.meat, HK);
  row('打獵 → 獸皮賣給皮匠鋪（老師傅 +20%）、生肉賣天星', kill.hide * s3.hide + kill.meat * s0.meat, HK);
  // 皮件：3 張獸皮 → 硝 1 小時 → 熟皮 ×1 → 皮甲（熟鞣 1 小時）→ 賣給石記鐵鋪（落款）
  [['v_leather', 1], ['v_boots', 2], ['v_gloves', 2]].forEach(([rid, rk]) => {
    const gg = game(10); gg.member('pijiang', rk); gg.G._debug.craftForce({ grade: 0, up: 0.99, ruin: 0.99, all: 0.5 }); gg.town('hy_leather');
    const R = gg.CR.recipe('pi', rid), r = make(gg, rid, [['leather_t', R.minCount]], 'shu'); gg.town('hy_smith'); const v = gg.G.sellPrice(r.it);
    const hides = 3 * R.minCount, hrs = hides / kill.hide * HK + R.minCount + r.hours, raw = hides * s0.hide;
    row(['', '皮匠', '老師傅'][rk] + '：打獵 → 硝皮 → ' + R.name + '（凡品）→ 賣給石記鐵鋪', v - r.fee - 4 + kill.meat * hides / kill.hide * s0.meat, hrs, '同樣的皮直接賣天星值 ' + Math.round(raw));
  });
  {
    const gg = game(10); gg.member('pijiang', 2); gg.G._debug.craftForce({ grade: 0, up: 0.99, ruin: 0.99, all: 0.5 }); gg.town('hy_leather');
    const r = make(gg, 'v_bag_travel', [['hide_fine', 2]], 'shu'); gg.town('hy_smith'); const v = gg.G.sellPrice(r.it); gg.town('hy_market'); const v2 = gg.G.sellPrice(r.it);
    row('老師傅：完整獸皮 ×2 → 行旅皮囊（良品保證）→ 賣給天星分號', v2 - 4, 2 / 0.5 * HK + r.hours, '完整獸皮要剝皮 50（約一半機率）；兩張直接賣天星值 ' + 2 * g.sell1('hy_market', 'hide_fine') + '；鐵鋪不收背包（' + v + '）');
  }
  {
    const gg = game(10); gg.member('pijiang', 1); gg.G._debug.craftForce({ grade: 0, up: 0.99, ruin: 0.99, all: 0.5 }); gg.town('dy_market');
    const i = gg.G.shopRows().findIndex((x) => x.it.k === 'smoked'); const paid = gg.G.buyPrice(gg.G.shopRows()[i]);
    gg.town('hy_leather'); const r = make(gg, 'v_leather', [['smoked', 1]], 'shu'); gg.town('hy_smith'); const v = gg.G.sellPrice(r.it);
    const raw = g.sell1('hy_market', 'smoked');
    row('皮匠：渡陰關買燻皮 → 灰窯鎮做皮甲 → 賣給石記鐵鋪（不算路程）', v - paid - r.fee - 4, r.hours, '燻皮直接帶到灰窯鎮賣：' + (raw - paid) + ' 兩、0 小時');
  }
  // 委託板與差事
  const qc = D.QUEST_GEN.collect.pool.find(([k]) => k === 'hide'); const qpay = Math.round(P.huiyao.hide * qc[1] * 1.8) + 6;
  row('委託板收集單：獸皮 ×' + qc[1] + '（灰窯鎮）', qpay + qc[1] / kill.hide * kill.meat * s0.meat, qc[1] / kill.hide * HK);
  const sup = Math.round(P.duyin.hide * 3 * 1.4) + 4; row('山獵盟供料：獸皮 ×3（獵棚，渡陰關行情）', sup + 3 / kill.hide * kill.meat * s0.meat, 3 / kill.hide * HK, '聲望 +1');
  const supHy = Math.round(P.huiyao.hide * 3 * 1.4) + 4; row('皮匠行供料：獸皮 ×3（皮匠鋪，灰窯鎮行情）', supHy + 3 / kill.hide * kill.meat * s0.meat, 3 / kill.hide * HK, '聲望 +1；記 3 張皮');
  const H = D.ROUTE.HUNT;
  row('山獵盟獵殺：灰髯狼 ×2（20 兩＋兩頭的皮肉賣天星）', H.kill.silver + 2 * (avg(E.wolf.skin) * s0.hide + avg(E.wolf.meat) * s0.meat), 2 * HK, '聲望 +2');
  row('山獵盟獸跡：一頭（20 兩＋皮肉；追獵成功率 0.4，平均 2.5 小時找到）', H.mark.silver + kill.hide * s0.hide + kill.meat * s0.meat, 1 / 0.4 + 0.5, '聲望 +2；先手');
  const core = g.sell1('hy_market', 'beast_core');
  row('老獵異獸獵單：赤鬃異豬（20 兩＋內丹＋皮肉；追蹤 50 成功率 0.9）', H.rare.silver + core + avg(E.redboar.skin) * s0.hide + avg(E.redboar.meat) * s0.meat, 1 / 0.9 + 1, '聲望 +3；異獸皮 ×1、異獸肉；打不打得贏另算');
  const gk = game(10); const trap = 8; row('老獵留陷：夾子 8 兩 → 隔天收生肉＋獸皮（布 1 小時＋收 0.5 小時）', s0.hide + s0.meat - trap, 1.5, '不必戰鬥');
  void gk;
  console.log('\n對照（tools/audit_forge.js 第 3 部分）：委託板收集單每小時 5–12 兩；洪爐會差事 2–9.6 兩；挖礦打造再賣 1–3.3 兩。');
}
