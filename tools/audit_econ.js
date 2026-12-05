/* 《山海錄》數值抽查 1129：問題 8（經濟）
 * 用法：node tools/audit_econ.js [每張方子煉幾爐=200]
 * 第 1 部分：在灰窯回春藥鋪的藥爐（藍品爐）用凡品材料照方子真的煉（furnaceFill＋furnaceBrew），
 *   成品照藥鋪收購價（含品級）估值，跟「材料直接賣給藥鋪的錢＋藥引的買價」比。也比「自己用」時跟藥鋪售價比。
 * 第 2 部分：買低賣高的套利掃描：所有店的售價 vs. 所有店的收購價（扣 5% 交易稅），議價加成 1.0／1.15／1.4、
 *   懸壺社核心的藥鋪買價 ×0.8、收購 ×1.20（目前升不上，先量）。
 * 第 3 部分：雨後採集（藥叢上限 +1）、熱旱過後第一場雨（×2）在青霧藥林＋野徑岔口一天能多採多少。
 */
'use strict';
const A = require('./audit_lib');
const NB = +(process.argv[2] || 200);
const f2 = (x) => (x === null || x === undefined || !isFinite(x) ? '—' : Math.round(x * 100) / 100);

// ---------- 第 1 部分 ----------
{
  const { G } = A.fresh(1129); const S = G.state, D = window.SHL_DATA, CD = window.SHL_CRAFT_DATA;
  const Y = CD.SKILLS.yao;
  const recipes = Y.recipes.filter((r) => r.out && (r.grade === 'fan' || r.grade === 'liang' || r.grade === 'mi'));
  const lead = (R) => { const L = Array.isArray(R.lead) ? R.lead[0] : R.lead; return Y.leads[L]; };
  console.log('# 問題 8：煉藥還值不值得（' + NB + ' 爐／方，灰窯回春藥鋪的藥爐，凡品材料，煉藥熟練 0）\n');
  console.log('| 方子 | 材料直接賣 | 藥引買價 | 投入合計 | 成品收購價（平均，含品級） | 成品／投入 | 藥鋪售價 | 自用省下（售價 − 投入） | 一爐 1 小時 |');
  console.log('| --- | --- | --- | --- | --- | --- | --- | --- | --- |');
  recipes.forEach((R) => {
    if (!S.recipes.includes(R.id)) S.recipes.push(R.id);
    let outVal = 0, outN = 0, matVal = 0, leadCost = 0, fails = 0;
    for (let i = 0; i < NB; i++) {
      S.t = Math.floor(S.t / 1440) * 1440 + 600; S.scene = 'town'; S.loc = 'huiyao'; S.dead = null; S.hp = G.maxHp(); S.food = 80; S.fat = 0;
      S.pack = new Array(G.bagCap()).fill(null);
      Object.entries(R.mats).forEach(([k, n]) => G._debug.addItem({ k, n }));
      const L = lead(R); if (L.item) G._debug.addItem({ k: L.item, n: 1 });
      G.setTab('hy_apoth');
      // 投入估值：材料賣給藥鋪（藥材類 ×1.15）或天星分號
      if (i === 0) {
        Object.entries(R.mats).forEach(([k, n]) => { const it = { k, n: 1 }; G.setTab(D.ITEM_CLASS[k] === 'herb' ? 'hy_apoth' : 'hy_market'); matVal += (G.sellPrice(it) || (D.PRICES.huiyao[k] || (CD.PRICES && CD.PRICES.huiyao[k]) || 0)) * n; });
        if (L.item) { G.setTab('hy_market'); const row = (G.shopRows() || []).find((r) => r.it.k === L.item); leadCost = row ? G.buyPrice(row) : 0; }
        G.setTab('hy_apoth');
      }
      const before = S.pack.filter(Boolean).map((x) => x.k + ':' + x.n).join(',');
      G.furnaceClear(); if (!G.furnaceFill(R.id)) { fails++; continue; }
      G.furnaceBrew();
      const outs = S.pack.filter((x) => x && (x.k === R.out || (x.m && x.m.named)));
      outs.forEach((it) => { outVal += G.sellPrice(it) * it.n; outN += it.n; });
      if (!outs.length) fails++;
    }
    const inTot = matVal + leadCost, avg = outN ? outVal / NB : 0;
    const sellRow = ['hy_apoth', 'dy_apoth', 'yz_peddler', 'px_quarter'].map((b) => (D.BUILDINGS[b].stock || D.BUILDINGS[b].pool || []).find((r) => r[0] === R.out)).find(Boolean);
    const shop = sellRow ? sellRow[1] : null;
    console.log('| ' + R.name + ' | ' + matVal + ' | ' + leadCost + (lead(R).free ? '（水）' : '') + ' | ' + inTot + ' | ' + f2(avg) + (fails ? '（失敗 ' + fails + '）' : '') + ' | ' + f2(avg / inTot) + ' | ' + (shop || '—') + ' | ' + (shop ? f2(shop - inTot) : '—') + ' | |');
  });
}

// ---------- 第 2 部分：套利 ----------
{
  const W = A.load(); const D = W.SHL_DATA, CD = W.SHL_CRAFT_DATA;
  const P = (town, k) => (D.PRICES[town] && D.PRICES[town][k]) || (CD.PRICES && CD.PRICES[town] && CD.PRICES[town][k]) || 0;
  const offers = [];
  Object.entries(D.BUILDINGS).forEach(([bid, B]) => {
    const rows = (B.stock || []).concat(B.pool || [], B.fixed || [], (CD.SHOP && CD.SHOP[bid]) || []);
    rows.forEach((r) => { if (D.BASES[r[0]]) return; offers.push({ bid, B, k: r[0], price: r[1] }); });
  });
  const buyers = Object.entries(D.BUILDINGS).filter(([, B]) => B.buys);
  console.log('\n## 8-2 買低賣高掃描（售價 vs. 收購價，扣 5% 交易稅；只列賣得掉的）\n');
  console.log('| 情境 | 物品 | 在哪買（價） | 在哪賣（實拿） | 一件賺 |'); console.log('| --- | --- | --- | --- | --- |');
  const scen = [['議價 0、口才 10（priceBonus 1.00）', 1, 1, 1], ['議價高（priceBonus 1.15）', 1.15, 1, 1], ['priceBonus 上限 1.40', 1.4, 1, 1], ['懸壺社核心（藥鋪買 ×0.8、藥材成藥收 ×1.2）＋priceBonus 1.15', 1.15, 0.8, 1.2]];
  let any = false; const goods = {};
  scen.forEach(([nm, pb, gb, gs]) => {
    offers.forEach((o) => {
      const buy = Math.max(1, Math.round((o.price / pb) * (o.B.type === 'apoth' ? gb : 1) * (o.B.faction === 'star' && false ? 0.95 : 1)));
      buyers.forEach(([sbid, SB]) => {
        const cls = D.ITEM_CLASS[o.k];
        const m = SB.buys === 'all' ? SB.buyMult || 1 : SB.buyOnly && !SB.buyOnly.includes(o.k) ? 0 : SB.buys.includes(cls) ? SB.buyMult || 1.15 : 0; if (!m) return; // DEV-NODE：小攤的 buyOnly、buyMult（同 game.js buysHere）
        if (D.ITEMS[o.k] && D.ITEMS[o.k].type === 'quest') return;
        const town = D.PLACES[SB.place] ? D.PLACES[SB.place].price : D.NODES[SB.place].price, p = P(town, o.k); if (!p) return; // DEV-NODE：新地點的小攤用最近那個鎮的行情
        const g = SB.type === 'apoth' && ['herb', 'potion'].includes(cls) ? gs : 1;
        const got = Math.max(1, Math.floor(p * pb * m * g)); const net = got - (['huiyao', 'duyin'].includes(SB.place) ? Math.floor(got * 0.05) : 0);
        if (net > buy && D.ITEMS[o.k] && D.ITEMS[o.k].type === 'goods' && ['salt', 'pig_iron', 'yam', 'smoked'].includes(o.k)) { goods[nm] = Math.max(goods[nm] || 0, net - buy); return; }
        if (net > buy) { any = true; console.log('| ' + nm + ' | ' + ((D.ITEMS[o.k] || {}).name || o.k) + ' | ' + o.B.name + '（' + buy + '） | ' + SB.name + '（' + net + '） | ' + (net - buy) + ' |'); }
      });
    });
  });
  if (!any) console.log('| 全部情境 | — | — | — | 沒有任何一件買來轉賣會賺 |');
  console.log('\n（不列：原本就設計成跑商的四種貨——粗鹽、生鐵、山藥、燻皮——兩鎮價差一件最多賺：' + Object.entries(goods).map(([a, b]) => a + ' ' + b + ' 兩').join('；') + '）');
  console.log('\n柴、火折子、油布棚、鋪蓋、行腳藥爐：' + ['wood', 'tinder', 'tarp', 'bedroll', 'stove'].map((k) => (D.ITEMS[k].name) + (P('huiyao', k) ? ' 有收購價 ' + P('huiyao', k) : ' 沒有收購價（賣不掉）')).join('、'));
}

// ---------- 第 3 部分：雨後採集 ----------
{
  const W = A.load(); const D = W.SHL_DATA, TM = W.SHL_TIME;
  let n = 0, rainy = 0, boom = 0;
  A.seeds(200).forEach((sd) => { for (let wd = 2; wd < 120; wd++) { n++; const y = TM.weatherAt(sd, (wd - 1) * 1440 + 720); if (D.WX.RAIN_KINDS.includes(y)) rainy++; } });
  const pts = ['qingwu', 'chakou'].map((id) => D.WILDS[id].points.filter((p) => p.kind === 'herb').length).reduce((a, b) => a + b, 0);
  console.log('\n## 8-3 雨後採集\n');
  console.log('「昨天下雨（雨、大雨）」的日子佔 ' + A.pct(rainy, n) + '%（200 種子 × 118 天）。青霧藥林＋野徑岔口共 ' + pts + ' 個藥叢點，每點上限 +1 → 一天多 ' + pts + ' 次採集（每次 1–2 份，止血草收購 3.45 兩）≈ 多 ' + Math.round(pts * 1.5 * 3.45) + ' 兩，但也要多花 ' + pts + ' 小時。熱旱過後第一場雨隔天 ×2（一年最多一次）。');
}

// ---------- 第 4 部分：DEV-WILD-a 本地貨（分店收 ×1.3）：在哪裡買得到最便宜的價，拿去分店賣，賺不賺 ----------
// 賣價照遊戲裡真的算（G.sellPrice：本地貨倍率、黑價、同店轉賣上限都在裡面），買價照第 2 部分的算法（店的標價 ÷ priceBonus）。
{
  const { G } = A.fresh(1205); const S = G.state, D = window.SHL_DATA, CD = window.SHL_CRAFT_DATA, K = G._k;
  if (D.WILD) {
    const offers = [];
    Object.entries(D.BUILDINGS).forEach(([bid, B]) => (B.stock || []).concat(B.pool || [], B.fixed || [], (CD.SHOP && CD.SHOP[bid]) || []).forEach((r) => { if (!D.BASES[r[0]]) offers.push({ bid, B, k: r[0], price: r[1] }); }));
    // DEV-WILD-c：分店熟面以上多賣的那一樣（LOCS[地點].shops[建築].extra）也算買得到；恩人的買價再打 0.9（D.FAVOR.PRICE.grace），從寬
    Object.keys(D.WILD.LOCS).forEach((loc) => Object.entries(D.WILD.LOCS[loc].shops || {}).forEach(([bid, sh]) => { if (sh.extra) offers.push({ bid, B: D.BUILDINGS[bid], k: sh.extra[0], price: sh.extra[1], extra: 1 }); }));
    // priceBonus 1.00／1.15／1.40：講價 0／100、口才 10／10／35；DEV-WILD-c：分店好感到恩人，本地貨收價 ×1.45（上限），也量一次
    const L0 = D.WILD.N.local;
    const scen = [['priceBonus 1.00', 0, 10, L0], ['priceBonus 1.15', 100, 10, L0], ['priceBonus 1.40', 100, 35, L0], ['恩人 ×1.45・priceBonus 1.00', 0, 10, 1.45], ['恩人 ×1.45・priceBonus 1.40', 100, 35, 1.45]];
    console.log('\n## WILD-a 本地貨套利（任何店買得到的最低價 → 拿去分店賣，扣交易稅）\n');
    console.log('| 情境 | 分店 | 本地貨 | 最便宜在哪買（價） | 分店實拿 | 一件賺 |'); console.log('| --- | --- | --- | --- | --- | --- |');
    let bad = 0, rows = 0;
    scen.forEach(([nm, yi, kou, lm]) => {
      S.prof.yi = { lv: yi, xp: 0 }; S.attr.kou = kou; D.WILD.N.local = lm;
      Object.keys(D.WILD.LOCS).forEach((loc) => Object.entries(D.WILD.LOCS[loc].shops || {}).forEach(([bid, sh]) => {
        S.known.xunshou = S.known.gucao = S.known.duanluwo = false; // 沒引薦：量的是本地貨 ×1.3 這條（引薦後的黑價是既有的 DEV-DARK 規則，下面另列）
        S.combat = null; S.townTab = null; K.enterNode(D.BUILDINGS[bid].place); G.setTab(bid);
        sh.local.forEach((k) => { // 全部列（架上有賣的那幾樣規則上不算本地貨，照一般收價）
          const it = { k, n: 1 }; if (D.ITEMS[k].grade) it.q = D.ITEMS[k].grade;
          const got = G.sellPrice(it), net = got - G.tradeTax(got, true);
          const bonus = Math.min(1.4, Math.max(0.7, 1 + yi * 0.0015 + (kou - 10) * 0.01));
          const cand = offers.filter((o) => o.k === k).map((o) => ({ o, buy: Math.max(1, Math.round(o.price / bonus * (lm > L0 ? 0.9 : 1))) })).sort((a, b) => a.buy - b.buy)[0];
          rows++;
          if (!cand) return;
          const gain = net - cand.buy;
          if (gain > 0) bad++;
          if (gain > 0 || nm === scen[0][0] || (lm > L0 && nm === scen[3][0])) console.log('| ' + nm + ' | ' + D.BUILDINGS[bid].name + ' | ' + D.ITEMS[k].name + ' | ' + cand.o.B.name + '（' + cand.buy + '） | ' + net + ' | ' + gain + (gain > 0 ? ' ✗' : '') + ' |');
        });
      }));
    });
    D.WILD.N.local = L0;
    // 參考：引薦過的黑買主（蠱母堂收毒藤、蛭腺；馴獸棚收活獸）照既有黑價，不算本項
    S.prof.yi = { lv: 100, xp: 0 }; S.attr.kou = 10; S.known.gucao = true; S.combat = null; S.townTab = null; K.enterNode('gucao'); G.setTab('gucao_0');
    const lg = G.sellPrice({ k: 'leech_gland', n: 1 }), lgBuy = offers.filter((o) => o.k === 'leech_gland').map((o) => Math.round(o.price / 1.15)).sort((a, b) => a - b)[0];
    console.log('\n參考（不算本項）：引薦過的沼蠱草棚照蠱母堂的價（DEV-DARK 既有：都勻價 ×1.5，每日 6 件、記惡行）收蛭腺 ' + lg + ' 兩；priceBonus 1.15 時水寨貨棚賣 ' + lgBuy + ' 兩。');
    console.log('\n本地貨 ' + rows + ' 筆（五個情境合計）；買得到又拿去分店賣會賺的：' + bad + ' 筆 → ' + (bad ? '不通過' : '通過（沒有任何一件買來拿去分店賣會賺）'));
    console.log('（買不到的本地貨不列：只能自己採、獵、挖。分店另有每日收購上限，見 D.WILD.LOCS[地點].shops。）');
  }
}

// ---------- 第 5 部分：DEV-WILD-b 主打：岔口大商隊的收購單（買來賣給商隊賺不賺）、一輪主打值多少 ----------
{
  const { G } = A.fresh(1205); const S = G.state, D = window.SHL_DATA, CD = window.SHL_CRAFT_DATA, WL = window.SHL_WILD, PD = window.SHL_PEDDLER;
  if (WL && D.WILD.N.flag) {
    const FN = D.WILD.N.flag, CV = FN.caravan, val = (k) => (D.PRICES.huiyao[k] + D.PRICES.duyin[k]) / 2;
    // 收購單的候選（四個地點的特產，扣掉架上有賣的、流浪商人與商隊自己賣的）：任何地方買得到的最低價 vs. 商隊收價（基準價 ×1.5，不吃議價、不扣稅）
    const offers = [];
    Object.entries(D.BUILDINGS).forEach(([bid, B]) => (B.stock || []).concat(B.pool || [], B.fixed || [], (CD.SHOP && CD.SHOP[bid]) || []).forEach((r) => { if (!D.BASES[r[0]]) offers.push({ who: B.name, k: r[0], price: r[1] / 1.4 }); })); // 議價上限 1.4
    const P = window.SHL_SICK_DATA.PEDDLER; [].concat(P.fixed.map((r) => r[0]), P.often.rows.map((r) => r[0]), ...P.rare.rows.map((r) => r.pool)).forEach((k) => offers.push({ who: '流浪商人', k, price: PD.shopPrice(k) * P.mark }));
    CV.goods.forEach(([k]) => offers.push({ who: '大商隊', k, price: Math.round(PD.shopPrice(k) * CV.mark) }));
    const pool = WL.buyPool(); let bad = 0;
    console.log('\n## WILD-b 商隊收購單（候選 ' + pool.length + ' 樣：' + pool.map((k) => D.ITEMS[k].name).join('、') + '）\n');
    console.log('| 物品 | 商隊收價（凡品） | 最便宜在哪買（議價 1.4） | 一件賺 |'); console.log('| --- | --- | --- | --- |');
    pool.forEach((k) => { const got = Math.floor(Math.min(D.PRICES.huiyao[k], D.PRICES.duyin[k]) * CV.buyMul), c = offers.filter((o) => o.k === k).sort((a, b) => a.price - b.price)[0];
      const gain = c ? got - Math.round(c.price) : null; if (gain > 0) bad++;
      console.log('| ' + D.ITEMS[k].name + ' | ' + got + ' | ' + (c ? c.who + '（' + Math.round(c.price) + '）' : '買不到') + ' | ' + (gain === null ? '—' : gain + (gain > 0 ? ' ✗' : '')) + ' |'); });
    console.log('\n買得到又拿去賣給商隊會賺的：' + bad + ' 樣 → ' + (bad ? '不通過' : '通過（候選全都買不到，只能自己採、獵、挖）'));
    // 一輪主打的價值（兩鎮平均行情；裝備照估價抓：藍 ≈ 25、紫 ≈ 60 兩，手算）與攤到每天
    const EQ = [0, 25, 60], cyc = (FN.omen[0] + FN.omen[1]) / 2 + (FN.cool[0] + FN.cool[1]) / 2; // 一拿就進冷卻：一輪 ≈ 前兆＋冷卻
    console.log('\n## WILD-b 一輪主打值多少（動手贏了；兩鎮平均行情；裝備：藍 ≈ ' + EQ[1] + '、紫 ≈ ' + EQ[2] + ' 兩，手算）\n');
    console.log('| 地點 | 一級 | 二級 | 三級 | 三級攤到每天（一輪 ≈ ' + cyc + ' 天） |'); console.log('| --- | --- | --- | --- | --- |');
    let all3 = 0;
    Object.keys(D.WILD.LOCS).forEach((loc) => { const fl = D.WILD.LOCS[loc].flag; if (!fl) return;
      const v = [1, 2, 3].map((T) => fl.caravan ? CV.escortSilver[T - 1] + EQ[T - 1] : (fl.win || []).reduce((a, [k, n]) => a + val(k) * n * T, 0) + (fl.fixed || []).reduce((a, [k, n]) => a + val(k) * n, 0) + EQ[T - 1]);
      all3 += v[2] / cyc; console.log('| ' + D.NODES[loc].name + ' | ' + v.map(Math.round).join(' | ') + ' | ' + f2(v[2] / cyc) + ' |'); });
    console.log('\n四個地點三級全拿，攤到每天 ≈ ' + f2(all3) + ' 兩；以一日行程每小時 ≈ 4 兩（tools/audit_node.js 第 2 項）、一天 16 小時算 ≈ 64 兩／天，主打多 ' + Math.round(all3 / 64 * 100) + '%。');
    const fz = D.WILD.LOCS.fuzhao.flag; console.log('腐骨沼三級一輪：神骨碎片 ' + fz.win[0][1] * 3 + ' 件（行情 ' + D.PRICES.huiyao.bone_relic + '–' + D.PRICES.duyin.bone_relic + ' 兩）＋沼鐵 ' + fz.win[1][1] * 3 + ' 件。');
  }
}

// ---------- 第 6 部分：DEV-FOLK 街上每個人每天能下手一次：一條街一天全部得手的期望總值 vs. 舊的「扒一次錢袋」 ----------
// 人：街上的路人（G.crowd 的 anon；職業照 D.NPC.TOWN_SMELL 抽）＋巡邏兵（兵丁）；性情八種平均抽；成功率＝現有 stealP（神 10、偷 0）× 性情係數（上限 P_CAP）。
// 一個人的價值＝背包裡最值錢的那一列（錢袋＝銀兩；東西＝那個鎮的行情 × 數量，贓物實際賣得更少，這裡從寬）。
// 兩個數：「遇到就下手」＝四個時段平均；「挑時段」＝挑他最肥的那個時段。上限＝舊規則扒一次錢袋的期望 × 2.5。
{
  const { G } = A.fresh(1205); const S = G.state, D = window.SHL_DATA;
  ['folk_data.js', 'folk.js'].forEach((f) => { const p = require('path').join(__dirname, '../js', f); delete require.cache[require.resolve(p)]; require(p); });
  const FO = window.SHL_TOWNSFOLK, F = D.FOLK, BK = window.SHL_BLACK;
  if (FO && BK) {
    const NPCD = { TOWN_SMELL: { huiyao: [5, 10, 35, 10, 15, 25], duyin: [5, 10, 5, 30, 30, 20] }, SMELLS: ['hunter', 'herb', 'miner', 'soldier', 'trader', 'drifter'] };   // 同 js/npc_data.js（這支不載人事系統）
    const p0 = BK.stealP(false), DAYS = 120;
    console.log('\n## DEV-FOLK 一條街一天全部得手的期望總值（' + DAYS + ' 天平均；成功率基準 ' + Math.round(p0 * 100) + '%）\n');
    console.log('| 鎮 | 街上的人（路人＋巡邏） | 舊：扒一次錢袋的期望 | 上限（×2.5） | 遇到就下手 | 挑時段 | 結果 |'); console.log('| --- | --- | --- | --- | --- | --- | --- |');
    ['huiyao', 'duyin'].forEach((tid) => {
      const c = G.crowd(tid), pk = D.PLACES[tid].price, w = NPCD.TOWN_SMELL[tid], tot = w.reduce((a, b) => a + b, 0);
      const T = S.world.towns[tid], [b0, lo, hi] = BK.C.STEAL.streetP, pm = Math.max(lo, Math.min(hi, T.P / b0));
      const old = p0 * (BK.C.STEAL.street[0] + BK.C.STEAL.street[1]) / 2 * pm, cap = old * 2.5;
      const val = (r) => (r.rk === 'purse' ? r.silver : (D.PRICES[pk][r.k] || 0) * r.n);
      let sAvg = 0, sBest = 0;
      for (let d = 0; d < DAYS; d++) {
        const n = c.anon + c.patrol;
        for (let i = 0; i < n; i++) {
          const u = K0(d, i), jobU = u * tot; let acc = 0, job = 'drifter';
          if (i >= c.anon) job = 'soldier'; else for (let j = 0; j < 6; j++) { acc += w[j]; if (jobU < acc) { job = NPCD.SMELLS[j]; break; } }
          const temper = F.TEMPERS[Math.floor(K0(d, i + 50) * 8)], o = { key: 'p' + (d * 100 + i), job, temper, kid: false };
          const p = Math.min(F.P_CAP, p0 * ((F.MUL[temper] || {}).p || 1));
          const vs = [0, 1, 2, 3].map((ph) => { S.t = d * 1440 + [360, 720, 1080, 1260][ph]; const rows = FO.rawBag(o, FO.slot()); return rows.length ? Math.max(...rows.map(val)) : 0; });
          sAvg += p * vs.reduce((a, b) => a + b, 0) / 4; sBest += p * Math.max(...vs);
        }
      }
      const a = sAvg / DAYS, bst = sBest / DAYS;
      console.log('| ' + D.NODES[tid].name + ' | ' + c.anon + '＋' + c.patrol + ' | ' + f2(old) + ' | ' + f2(cap) + ' | ' + f2(a) + '（' + f2(a / old) + ' 倍） | ' + f2(bst) + '（' + f2(bst / old) + ' 倍） | ' + (bst <= cap ? '通過' : a <= cap ? '遇到就下手通過、挑時段超過' : '超過') + ' |');
    });
  }
  function K0(d, i) { return G._k.wrnd('audit:folk', d, i); }
}
