/* 《山海錄》DEV-FORGE 洪爐會驗算（SPEC-FAC 第 5 節 F-2；SPEC-ROUTE 第 6 節）
 * 用法：node tools/audit_forge.js（NOCAP=1 拿掉同店上限做對照）
 *   DEV-FAME-b（SPEC-FAME 13 第 3 項）：AUDIT_FAME=1 node tools/audit_forge.js ＝載入人事與名聲、玩家匠名天下聞名（作品身價 ×1.2），
 *   第 2 部分之後多一段「實買實賣」：鐵鋪、軍械坊、軍需帳的兵甲真的買下（寫上作者）再賣回同一家店與其他收兵甲的店。
 *   再加 NOWORTH=1 拿掉作者身價做對照。
 * 在 Node 裡照 index.html 載入遊戲（tools/audit_lib.js），真的走 setTab → buy → 打造（Craft.brew）→ sellPrice，不照表算。
 *   第 1 部分：同店「買料 → 打造 → 賣回」掃描：每家有賣打造用料、又收兵甲的店 × 每張已會的圖樣（只用這家店的料）×
 *             階級（匠徒、爐匠）× 議價加成 1.00／1.15／1.40 × 落款／不落款；稀有度擲骰固定成「一定升一級」（最壞情況）。
 *   第 2 部分：洪爐會的折扣下，鐵鋪、軍械坊架上的兵甲買下立刻賣回同一家店（階級 × 議價加成）。
 *   第 3 部分：每小時收入：自己挖礦 → 打造 → 賣，對照直接賣礦、委託板收集單、窯幫供料、洪爐會的差事。
 *             挖一塊礦 2 小時（同 tools/craft2_enum.js），打造照工法的時數；收入不扣交易稅以便和委託板比（委託不課稅）。
 */
'use strict';
const A = require('./audit_lib');
const f1 = (x) => Math.round(x * 10) / 10;
const BONUS = [{ b: '1.00', kou: 10 }, { b: '1.15', kou: 25 }, { b: '1.40', kou: 50 }];

function game(kou) {
  const { W, G } = A.fresh(1129); const S = G.state, D = W.SHL_DATA, RT = W.SHL_ROUTE, CR = G.Craft;
  if (process.env.NOCAP) D.ROUTE.FORGE.cap = 99; // 對照：拿掉同店上限（NOCAP=1 node tools/audit_forge.js）
  S.attr.kou = kou; S.silver = 100000; S.world.tide = null; S.world.next = 1e9;
  if (W.SHL_FAME) W.SHL_FAME.add('jiang', 500, { big: true, region: 'all' }); // AUDIT_FAME：匠名天下聞名
  if (W.SHL_FAME && process.env.NOWORTH) D.FAME.EFFECT.worth = [1, 1, 1, 1, 1]; // 對照：拿掉作者身價（AUDIT_FAME=1 NOWORTH=1）
  S.equip.bag = G._debug.newEq('bag_fine').eq; while (S.pack.length < G.bagCap()) S.pack.push(null);
  const town = (bid) => { const B = D.BUILDINGS[bid]; S.scene = 'town'; S.loc = B.place; S.dead = null; S.t = Math.floor(S.t / 1440) * 1440 + 600; S.fat = 0; S.food = 80; S.hp = G.maxHp(); G.setTab(bid); };
  const member = (rk) => { RT.ensure(); S.ident.guilds.honglu = { rank: rk, since: 1, feats: [] }; CR.K('duan').recipes.forEach((R) => { if (!CR.knownList('duan').includes(R.id) && (R.grade === 'fan' || R.grade === 'liang' || R.id === 'p_batch')) CR.knownList('duan').push(R.id); }); }; // 這一包拿得到的圖樣：凡樣、良樣、制式刀槍（其他秘樣、古樣還拿不到）
  return { W, G, S, D, RT, CR, town, member };
}
function forge(g, rid, mats, unsigned) {
  const { G, S, CR, RT } = g;
  RT.forge.X(true).unsigned = !!unsigned;
  mats.forEach(([k, n]) => G._debug.addItem({ k, n }));
  CR.clear('duan'); CR.pick('duan', rid); CR.clear('duan'); mats.forEach(([k, n]) => CR.add('duan', k, n)); CR.setLead('duan', 'water'); CR.setMethod('duan', 'xi');
  const t0 = S.t, s0 = S.silver; const it = CR.brew('duan');
  return { it, hours: (S.t - t0) / 60, fee: s0 - S.silver };
}

// ================= 第 1 部分 =================
console.log('# DEV-FORGE 驗算\n\n## 1. 同店買料 → 打造 → 賣回（稀有度一定升一級，最壞情況；扣 5% 交易稅）\n');
let loops = 0, tried = 0; const best = [];
BONUS.forEach(({ b, kou }) => [1, 2].forEach((rk) => [false, true].forEach((uns) => {
  const g0 = game(kou), D = g0.D;
  const shops = Object.keys(D.BUILDINGS).filter((bid) => D.BUILDINGS[bid].buys && (D.BUILDINGS[bid].buys === 'all' || D.BUILDINGS[bid].buys.includes('eq')));
  shops.forEach((bid) => {
    const T = g0.CR.K('duan');
    g0.town(bid); const matsHere = g0.G.shopRows().filter((r) => r.it.k !== 'eq' && T.mats[r.it.k]).map((r) => r.it.k);
    matsHere.forEach((mk) => T.recipes.filter((R) => (R.base || R.outItem) && R.grade !== 'gu' && !(R.items && Object.keys(R.items).length)).forEach((R) => {
      const g = game(kou); g.member(rk); g.G._debug.craftForce({ grade: 0, up: 0, ruin: 0.99, all: 0.5 });
      g.town(bid); const i = g.G.shopRows().findIndex((r) => r.it.k === mk); if (i < 0) return;
      const row = g.G.shopRows()[i], n = Math.min(R.minCount, row.stock);
      if (n < R.minCount) return;
      g.S.pack = g.S.pack.map(() => null);
      g.G.selectShop(i); g.G.setQty(n - 1); const s0 = g.S.silver; g.G.buy(); const paid = s0 - g.S.silver; if (!paid) return;
      g.S.pack = g.S.pack.map(() => null);
      g.town(D.BUILDINGS[bid].place === 'duyin' ? 'dy_smith' : 'hy_smith');
      const r = forge(g, R.id, [[mk, n]], uns); if (!r.it) return;
      g.town(bid);
      const items = g.S.pack.filter(Boolean);
      const got = items.reduce((a, it) => { const p = g.G.sellPrice(it) * (it.n || 1); return a + p - Math.floor(p * 0.05); }, 0);
      tried++;
      const net = got - paid - r.fee;
      if (net > 0) loops++;
      best.push({ net, txt: '議價 ' + b + '・' + ['', '匠徒', '爐匠'][rk] + (uns ? '・不落款' : '・落款') + '・' + D.BUILDINGS[bid].name + '：' + D.ITEMS[mk].name + '×' + n + ' → ' + R.name + '（' + items.map((x) => x.k === 'eq' ? x.eq.rarity : x.k).join('/') + '）買 ' + paid + ' + 爐火 ' + r.fee + '，賣 ' + got + '，差 ' + net });
    }));
  });
})));
best.sort((a, b) => b.net - a.net).slice(0, 6).forEach((x) => console.log('- ' + x.txt));
console.log('\n共試 ' + tried + ' 組；穩賺（差 > 0）' + loops + ' 組。');

// ================= 第 2 部分 =================
console.log('\n## 2. 洪爐會折扣下，鐵鋪、軍械坊的兵甲買下立刻賣回（扣 5% 交易稅）\n');
let eqLoops = 0, eqTried = 0; const eqBest = [];
BONUS.forEach(({ b, kou }) => [-1, 0, 1, 2].forEach((rk) => ['hy_smith', 'dy_smith'].forEach((bid) => {
  const g = game(kou); if (rk >= 0) g.member(rk); g.town(bid);
  g.G.shopRows().forEach((row, i) => {
    if (row.it.k !== 'eq') return;
    const pay = g.G.buyPrice(row), p = g.G.sellPrice(row.it), got = p - Math.floor(p * 0.05);
    eqTried++; if (got > pay) eqLoops++;
    eqBest.push({ net: got - pay, txt: '議價 ' + b + '・' + (rk < 0 ? '沒入會' : ['爐丁', '匠徒', '爐匠'][rk]) + '・' + g.D.BUILDINGS[bid].name + ' ' + row.it.eq.name + '：買 ' + pay + '、賣 ' + got });
  });
})));
eqBest.sort((a, b) => b.net - a.net).slice(0, 4).forEach((x) => console.log('- ' + x.txt + '（差 ' + x.net + '）'));
console.log('\n共試 ' + eqTried + ' 組；穩賺 ' + eqLoops + ' 組。');

// ================= 第 2b 部分（AUDIT_FAME）：店貨實買實賣，作者身價 =================
if (process.env.AUDIT_FAME) {
  console.log('\n## 2b. 店貨買下（寫上作者）立刻賣回同一家店、或拿到別家收兵甲的店（扣 5% 交易稅；AUDIT_FAME）\n');
  let n2 = 0, w2 = 0; const b2 = [];
  BONUS.forEach(({ b, kou }) => [-1, 2].forEach((rk) => ['hy_smith', 'dy_smith', 'px_quarter'].forEach((bid) => {
    const g0 = game(kou); g0.town(bid); const len = g0.G.shopRows().length;
    for (let i = 0; i < len; i++) {
      const g = game(kou); if (rk >= 0) g.member(rk); g.town(bid);
      const row = g.G.shopRows()[i]; if (!row || row.it.k !== 'eq' || g.G.rowLocked(row) || g.G.eqBase(row.it.eq).slot === 'bag') continue;
      g.S.pack = g.S.pack.map(() => null); g.G.selectShop(i); const s0 = g.S.silver; g.G.buy(); const pay = s0 - g.S.silver; if (!pay) continue;
      const it = g.S.pack.find((x) => x && x.k === 'eq'); if (!it) continue;
      const W = g.W.SHL_FAME.worth(it.eq);
      ['hy_smith', 'dy_smith', 'px_quarter'].forEach((to) => {
        g.town(to); const p = g.G.sellPrice(it); if (!p) return; const got = p - Math.floor(p * 0.05);
        n2++; if (got > pay) w2++;
        b2.push({ net: got - pay, txt: '議價 ' + b + '・' + (rk < 0 ? '沒入會' : '爐匠') + '・' + g.D.BUILDINGS[bid].name + '買 ' + it.eq.name + '（' + (it.eq.sign && it.eq.sign.an ? it.eq.sign.an : '作坊') + '，身價 ×' + W + '）' + pay + ' → ' + g.D.BUILDINGS[to].name + '賣 ' + got });
      });
    }
  })));
  b2.sort((a, b) => b.net - a.net).slice(0, 6).forEach((x) => console.log('- ' + x.txt + '（差 ' + x.net + '）'));
  console.log('\n共試 ' + n2 + ' 組；穩賺 ' + w2 + ' 組。');
}

// ================= 第 3 部分 =================
console.log('\n## 3. 每小時收入（議價 1.00；挖一塊礦 2 小時）\n');
const H = 2;
{
  const g = game(10), D = g.D, P = D.PRICES;
  const sellOre = (town, k) => { g.town(town); g.G._debug.addItem({ k, n: 1 }); const it = g.S.pack.find((x) => x && x.k === k); const v = g.G.sellPrice(it); g.S.pack = g.S.pack.map((x) => (x === it ? null : x)); return v; };
  ['huiyao', 'duyin'].forEach((t) => {
    const sm = t === 'huiyao' ? 'hy_smith' : 'dy_smith';
    const fe = sellOre(sm, 'ore_fe');
    console.log('### ' + D.NODES[t].name + '\n');
    console.log('| 做法 | 收入 | 時數 | 每小時 | 另得 |\n| --- | --- | --- | --- | --- |');
    console.log('| 挖粗鐵直接賣給鐵鋪 | ' + fe + ' | 2 | ' + f1(fe / H) + ' | |');
    const q = D.QUEST_GEN.collect.pool.filter(([k]) => ['ore_fe', 'ore_cu', 'bog_iron'].includes(k));
    q.forEach(([k, n]) => { const pay = Math.round(P[t][k] * n * 1.8) + 6; console.log('| 委託板收集單：' + D.ITEMS[k].name + ' ×' + n + ' | ' + pay + ' | ' + n * H + ' | ' + f1(pay / (n * H)) + ' | |'); });
    const kiln = Math.round(P[t].ore_fe * 4 * 1.4) + 4; console.log('| 窯幫供料：粗鐵 ×4 | ' + kiln + ' | ' + 4 * H + ' | ' + f1(kiln / (4 * H)) + ' | 窯幫聲望 +1 |');
    [1, 2].forEach((rk) => {
      ['p_blade_short', 'p_buckler', 'p_hammer', 'p_mail', 'p_saber'].forEach((rid) => {
        const R = g.CR.recipe('duan', rid); if (!R) return;
        const gg = game(10); gg.member(rk); gg.G._debug.craftForce({ grade: 0, up: 0.99, ruin: 0.99, all: 0.5 });
        gg.town(sm); gg.S.pack = gg.S.pack.map(() => null);
        const r = forge(gg, rid, [['ore_fe', R.minCount]]); const v = gg.G.sellPrice(r.it);
        const pBlue = gg.CR.station('duan').mut || 0; // 凡品粗鐵是「弱」：只靠升一級的機率出良品
        const blue = r.it.k === 'eq' ? Math.floor(gg.D.RARITY.blue.mult * v * 1.1) : v;
        const ev = v * (1 - pBlue) + blue * pBlue - r.fee, hrs = R.minCount * H + r.hours;
        console.log('| ' + ['', '匠徒', '爐匠'][rk] + '：挖粗鐵 ×' + R.minCount + ' → ' + R.name + ' → 賣給' + D.BUILDINGS[sm].name + '（落款' + (pBlue ? '，良品 ' + Math.round(pBlue * 100) + '%' : '') + '） | ' + f1(ev) + ' | ' + hrs + ' | ' + f1(ev / hrs) + ' | 比直接賣礦多 ' + f1(ev - fe * R.minCount) + ' |');
      });
    });
    // 洪爐會差事（照 offers 的實際報酬；取每種一張）
    const gg = game(10); gg.member(2); gg.town(sm);
    const RT = gg.RT, R0 = D.ROUTES.honglu;
    R0.jobs.filter((tp) => !tp.at || tp.at.includes(sm)).forEach((tp) => {
      const j = RT.offers('honglu', sm, 1).concat(...Array.from({ length: 40 }, (_, d) => RT.offers('honglu', sm, d + 2))).find((o) => o.kind === tp.kind && (o.item === tp.item || !tp.item) && (o.q || null) === (tp.q || null));
      if (!j) return;
      const base = tp.kind === 'hl_order' ? g.CR.K('duan').recipes.find((x) => x.base === j.item) : tp.kind === 'order' ? g.CR.recipe('duan', 'p_pickaxe') : tp.kind === 'hl_arms' ? g.CR.recipe('duan', 'p_batch') : null;
      const ore = tp.kind === 'supply' ? j.n : base ? base.minCount * (tp.kind === 'hl_arms' ? 1 : j.n) : 0;
      const hrs = tp.kind === 'work' ? j.hours : ore * H + (base ? 2 : 0) + (tp.kind === 'hl_arms' ? 2 : 0); // 軍械訂單另加來回破曉營約 2 小時（取值）
      const fee = base ? 3 : 0;
      console.log('| 洪爐會差事：' + j.title + '（' + (['爐丁', '匠徒', '爐匠'][j.min]) + '起） | ' + (j.pay.silver - fee) + ' | ' + hrs + ' | ' + f1((j.pay.silver - fee) / hrs) + ' | 洪爐會聲望 +' + j.pay.rep + (tp.kind === 'hl_arms' ? '、破曉 +1' : '') + (ore && tp.kind !== 'supply' ? '；用掉的礦直接賣值 ' + Math.round(fe * ore) : '') + ' |');
    });
    console.log('');
  });
}
