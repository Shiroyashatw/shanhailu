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

/* ---------- 加工不白做：成品的價值至少是料的 1.2 倍（兵器、防具、皮件 1.1 倍，店家照六成收，所以價值是料的 1.1 ÷ 0.6 倍） ----------
 * 量到的：金創藥水 5 兩、料（止血草 ×2）6 兩；薑湯 4、料 6；護身符兩張 12、料 26；一張熟皮（14）做的行旅靴店家只收 7……做了比直接賣料還虧。
 * 料取每組最便宜的那樣；一爐幾份就攤開。只往上調，不往下。
 * 店家也賣的成品收價不超過標價八成（trade.js）：標價壓得比料錢還低的，標價抬到收價夠料錢。 */
const ECO_CRAFT_MIN = 1.2, ECO_GEAR_MIN = 1.1;
const ECO_PRICES = [...new Set(Object.values(SHOPS).map(s => s.prices).filter(Boolean))];
// 一樣料直接賣最多拿得到多少：基本品級的價錢倍率（赤芝、霧蘭天生是稀有）、專門店多一成五；黑攤照渡陰關行情收（SHOPS.prices）
const ecoQ = (id) => gradeMult({ id }), ecoMat = (id) => (ITEMS[id] ? Math.max(ITEMS[id].v, ...ECO_PRICES.map(p => p[id] || 0)) * ecoQ(id) * 1.15 : 0);
for (const sk in CK) for (const R of CK[sk].recipes) {
  const out = R.out || R.outItem || R.base || (ITEMS[R.id] ? R.id : null), I = out && ITEMS[out];
  if (!I) continue;
  const eq = !!SHL_DATA.BASES[out], mats = Object.keys(R.mats || {}).length ? R.mats : R.items || {};
  let cost = 0; for (const id in mats) cost += ecoMat(id) * mats[id];
  for (const g of R.anyOf || []) cost += Math.min(...g.map(ecoMat));
  const need = cost * (eq ? ECO_GEAR_MIN : ECO_CRAFT_MIN) / (R.yield || R.n || 1);
  const min = Math.ceil((eq ? need / 0.6 : need) / ecoQ(out));
  if (I.v < min) I.v = min;
  for (const sh in SHOPS) for (const r of SHOPS[sh].stock || []) if (r[0] === out && r[2] * 0.8 < need) r[2] = Math.ceil(need / 0.8);
}

/* ---------- 夜市套圈：三個圈 2 兩，丟遠處的銀錠（一成二套中、拿 12 兩）期望是押一拿二點二，身法好到五倍 ----------
 * 改成每一樣獎的期望都略低於一個圈的錢：銀錠 4 兩、泥偶收價 2 兩，套中的機率各有上限（身法再好也不會穩賺）。 */
SE.RING.silver = 4; ITEMS.se_doll.v = 2;
{ const r0 = seRingP, CAP = [0.6, 0.3, 0.15]; seRingP = function (i) { return Math.min(CAP[i], r0(i)); }; }

/* ---------- 熟練成長：幾門照正常玩法一個境界要兩三週的，加快（其餘不動） ----------
 * 量到的（一天正常的量）：農事入門 6 天、熟手 22 天；野營 6／24；議價 4／16；追蹤 5／20。目標：入門到熟手 3–5 天上下，越後面越慢。 */
const ECO_GROW = { nong: 3, ying: 2, yi: 1.5, zong: 1.5 };
{ const g0 = gainProf; gainProf = function (id, base, dl) { return g0(id, base * (ECO_GROW[id] || 1), dl); }; }
