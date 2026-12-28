'use strict';
/* V2-C3 數值第二輪（第 51 批；說明 docs/specs/batch51/b51_C3.md，改前改後的數字 num_C3.md，量法 meas_C3/）。
 * 放在 tune50_eco.js 之後、child.js 之前（這裡沒有新方子、新道具）。沒有新的存檔欄位。 */
const WCN = {
  // 招式的傷害倍率（冷卻、疲累、後搖不動）：原本 .7 1.5 1.6 .6 1.3 .75
  TECH: { t_slash: .85, t_execute: 1.6, t_cleave: 2, t_quake: .8, t_aim: 1.2, t_volley: .8 },
  // 自帶 run 的：[原本, 改成]
  RUN: { dao_liao: [.75, .95], fu_za: [.9, 1.1], gong_su: [.6, .7], quan_lian: [.4, .5] },
  PACK: 2, PACK_BITE: .85, PACK_D: 1,                   // 兩隻以上貼身時走開：每一隻補一下的機會、傷害是平常的幾成（一隻時照 VF.BITE）
  FU: [3, 12]                                          // 冰符、水符打中另外扣幾點：普通的、怕它的（不吃的不扣）
};
const wcnPct = (v) => Math.round(v * 100) + '%';

/* ---------- 一、招式 ---------- */
for (const id in WCN.TECH) {
  const T = TECH[id], a = T.mult, b = WCN.TECH[id], sw = (s) => s.replace(wcnPct(a), wcnPct(b));
  T.mult = b; T.desc = sw(T.desc); if (SKT[id]) SKT[id].d = sw(SKT[id].d);
}
for (const id in WCN.RUN) {
  const D = SKT[id], [a, b] = WCN.RUN[id], R0 = D.run; D.d = D.d.replace(wcnPct(a), wcnPct(b));
  D.run = function (ctx) { const h = ctx.hit; ctx.hit = (e, m, o) => h(e, m * b / a, o); return R0.call(this, ctx); };
}

/* ---------- 二、被圍住時轉身走開：貼著你的每一隻都多半補得到 ---------- */
const wcnPack = () => vfBiteOn() && !(P.evade > 0) && S.ents.filter(e => mdist(e, P) === 1 && vfCanBite(e)).length >= WCN.PACK;
{ const F0 = tryMove; tryMove = function () {
  if (!S || S.over || !wcnPack()) return F0.apply(this, arguments);
  const a = VF.BITE, d = VF.BITE_D; VF.BITE = Math.max(a, WCN.PACK_BITE); VF.BITE_D = WCN.PACK_D;
  try { return F0.apply(this, arguments); } finally { VF.BITE = a; VF.BITE_D = d; }
}; }
{ const F0 = fightHint; fightHint = function () { const t = F0.apply(this, arguments); return t && wcnPack() ? t.replace('轉身可能被補一下', '被圍著，一轉身每隻都會補一下') : t; }; }

/* ---------- 三、冰符、水符打中也會痛，怕它的痛很多（原本怕冰、怕水的跟普通的一樣，符等於白費一手） ---------- */
let WCN_FU = 0;
{ const F0 = useFu; useFu = function () { WCN_FU = 1; try { return F0.apply(this, arguments); } finally { WCN_FU = 0; } }; }
{ const F0 = elHit; elHit = function (x, y, kind, o) {
  const r = F0.apply(this, arguments), k = elKind(kind); if (!WCN_FU || !o || o.by !== P || (k !== 'ice' && k !== 'water')) return r;
  for (const e of r.ents) if (e !== P && !e.dead) hitOn(e, { elDmg: WCN.FU[elWeak(e, k) > 1 ? 1 : 0], label: k === 'ice' ? '冰' : '水' });
  return r;
}; }

ITEMS.ex_fu_ice.desc = '戰鬥中敵人發冷，怕冰的會傷；平時凍住面前的水。';
ITEMS.ex_fu_water.desc = '戰鬥中澆濕敵人，怕水的會傷；平時澆熄面前的火。';

/* ---------- 四、價 ---------- */
// 灰窯的料便宜、成品照渡陰關的料價訂，只在灰窯買料賣成品賺太多：生鐵、粗鐵、毒藤在灰窯貴一點（沒寫地方行情的店都照 ITEMS.v 收）
for (const [id, v] of [['pig_iron', 7], ['ore_fe', 5], ['vine_du', 5]]) { ITEMS[id].v = v; SHL_DATA.PRICES.huiyao[id] = v; }
for (const sh in SHOPS) for (const r of SHOPS[sh].stock || []) {
  // 店裡的生鐵 5 → 9（收價不超過標價八成）
  if (r[0] === 'pig_iron') r[2] = 9;
  // 火浣布衣：兵甲一律 ×5 時從 96 變成 480；護甲只有 2，抗熱一天約省一壺水，照小件的 ×2 算
  if (r[0] === 'yzu_robe') r[2] = 190;
}
