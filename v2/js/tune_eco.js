'use strict';
/* V2-7G 經濟與成長的數字（第 37 批整體打磨）：載入時改，不到各檔各改一行。量測表在 docs/specs/batch37/audit_7G.md。
 * 放在所有區的檔之後（各區的菜、藥方都登記好了）、child.js 之前。 */

/* ---------- 兵器、防具變貴（第 37 批製作人定：錢來得太快） ----------
 * 照一般賺法（採藥一天淨賺約 37 兩，開局 60 兩），修前第 1 天就買得起短刃（30）、皮甲（34），第 4 天連馬（120）都有。
 * 目標：第一把像樣兵器或第一件甲第 3–4 天、兩樣都有第 6–8 天、馬第 12–15 天（量表見盤點檔）。只動店家的標價，物品的價值（賣掉的錢）不動。 */
const ECO_GEAR = 5, ECO_MOUNT = 240;
// 兵器、盾、身上那件甲 ×5；帽、手套、靴這些小件 ×2；禦寒的衣物（warm）是過冬用的，不調
const ecoGear = (id) => { const B = SHL_DATA.BASES[id]; if (!B || !(B.dmg || B.armor) || B.warm) return 1; const s = slotFor(id); return s === 'main' || s === 'off' || s === 'chest' ? ECO_GEAR : 2; };
for (const sh in SHOPS) for (const r of SHOPS[sh].stock || []) r[2] = Math.round(r[2] * ecoGear(r[0]));
MOUNT.price = ECO_MOUNT;
// 官道上的騾車與棚戶小攤跟渡陰關同一張圖：鹽賣得比關市收的還便宜，「同圖收價不超過買價八成」就把灰窯運鹽到關市的價差壓平了（tests/road.js）。攤上的鹽照關市的行情標
for (const sh of ['yz_peddler', 'gd12_0']) for (const r of (SHOPS[sh] || {}).stock || []) if (r[0] === 'salt') r[2] = 7;

/* ---------- 加工不白做：成品賣得的錢至少是料的 1.2 倍（兵器、防具店家照六成收，算進去） ----------
 * 量到的：金創藥水 5 兩、料（止血草 ×2）6 兩；薑湯 4、料 6；護身符兩張 12、料 26；一張熟皮（14）做的行旅靴店家只收 7……做了比直接賣料還虧。
 * 料取每組最便宜的那樣；一爐幾份就攤開。只往上調，不往下。
 * 做出來的常是良品、稀有，賣的時候 trade.js 已經乘品級倍率：底價要先除掉這張方子平均的品級倍率，不然好料的成品算兩次（第 50 批 V2-B7）。
 * 店家也賣的成品收價不超過標價八成（trade.js）：標價壓得比料錢還低的，標價抬到收價夠料錢。
 * tune_eco.js 載入時跑一次，後面的檔又加了方子，tune50_eco.js 再跑一次。 */
const ECO_CRAFT_MIN = 1.2;
const ECO_PRICES = [...new Set(Object.values(SHOPS).map(s => s.prices).filter(Boolean))];
// 一樣料直接賣最多拿得到多少：基本品級的價錢倍率（赤芝、霧蘭天生是稀有）、專門店多一成五；黑攤照渡陰關行情收（SHOPS.prices）
const ecoQ = (id) => gradeMult({ id }), ecoMat = (id) => (ITEMS[id] ? Math.max(ITEMS[id].v, ...ECO_PRICES.map(p => p[id] || 0)) * ecoQ(id) * 1.15 : 0);
// 這張方子要的料：mats 與 items 同一樣取多的；anyOf 每組挑最便宜的
function ecoMats(R) {
  const m = Object.assign({}, R.mats); for (const id in R.items || {}) m[id] = Math.max(m[id] || 0, R.items[id]);
  for (const g of R.anyOf || []) { const id = g.reduce((a, b) => (ecoMat(b) < ecoMat(a) ? b : a)); m[id] = (m[id] || 0) + 1; }
  return m;
}
// 照原樣的料、鎮上的器具，不靠本事：成品平均的品級倍率。R.maxGrade：這張方子的品級上限
const ECO_ST = { yao: 'apoth', peng: 'inn', duan: 'forge', fu: 'fuan', pi: 'rack' };
function ecoGm(sk, R, out) {
  const T = CK[sk], L = leadsOf(R), method = R.method || T.defaultMethod || T.methodOrder[0], m = ecoMats(R);
  const res = craftCompute(sk, m, L ? L[0] : T.leadOrder[0], method), o = craftOdds0({ sk, method, input: m }, T.stations.find(s => s.id === ECO_ST[sk]), res, R, out);
  return Object.entries(o).reduce((s, [q, p]) => s + p * gradeMult({ id: out, q: R.maxGrade && gIdx(q) > gIdx(R.maxGrade) ? R.maxGrade : q }), 0);
}
// 每張方子：料錢（一份成品攤多少）與「底價 1 兩的成品賣得幾兩」
function ecoRecipes() {
  const L = [];
  for (const sk in CK) for (const R of CK[sk].recipes) {
    const out = R.out || R.outItem || R.base || (ITEMS[R.id] ? R.id : null); if (!out || !ITEMS[out]) continue;
    const m = ecoMats(R); let cost = 0; for (const id in m) cost += ecoMat(id) * m[id];
    const n = (R.yield || R.n || 1) + (sk === 'fu' && R.src && R.src.yz >= CK.fu.N.moreLv ? 1 : 0);   // 學得到的時候製符早過 25 級，一爐本來就多一張（歸途符）
    L.push({ sk, R, out, cost: cost / n, per: ecoGm(sk, R, out) * (SHL_DATA.BASES[out] ? 0.6 : 1) });
  }
  return L;
}
function ecoFloor() {
  for (const { out, cost, per } of ecoRecipes()) {
    const min = Math.ceil(cost * ECO_CRAFT_MIN / per), I = ITEMS[out], base = min * ecoQ(out) * (SHL_DATA.BASES[out] ? 0.6 : 1);
    if (I.v < min) I.v = min;
    for (const sh in SHOPS) for (const r of SHOPS[sh].stock || []) if (r[0] === out && r[2] * 0.8 < base) r[2] = Math.ceil(base / 0.8);
  }
}
ecoFloor();

/* ---------- 夜市套圈：三個圈 2 兩，丟遠處的銀錠（一成二套中、拿 12 兩）期望是押一拿二點二，身法好到五倍 ----------
 * 改成每一樣獎的期望都略低於一個圈的錢：銀錠 4 兩、泥偶收價 2 兩，套中的機率各有上限（身法再好也不會穩賺）。 */
SE.RING.silver = 4; ITEMS.se_doll.v = 2;
{ const r0 = seRingP, CAP = [0.6, 0.3, 0.15]; seRingP = function (i) { return Math.min(CAP[i], r0(i)); }; }

/* ---------- 熟練成長：幾門照正常玩法一個境界要兩三週的，加快（其餘不動） ----------
 * 量到的（一天正常的量）：農事入門 6 天、熟手 22 天；野營 6／24；議價 4／16；追蹤 5／20。目標：入門到熟手 3–5 天上下，越後面越慢。 */
const ECO_GROW = { nong: 3, ying: 2, yi: 1.5, zong: 1.5 };
{ const g0 = gainProf; gainProf = function (id, base, dl) { return g0(id, base * (ECO_GROW[id] || 1), dl); }; }
