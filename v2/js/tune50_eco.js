'use strict';
/* V2-B7 經濟數值（第 50 批；說明 docs/specs/batch50/b50_B7.md，改前改後的數字 num_B7.md）。
 * 放在所有加方子、加店的檔與 tune50_fight.js 之後、child.js 之前。沒有新的存檔欄位（說過的提示記在 S.flags）。 */
const VG = {
  CAP: 1.5,                      // 成品賣得的錢最多是料的幾倍（料照 ecoMat 算，已含專門店多的一成五；真的賣約到 1.7）
  BOARD: .75, BOARD_AT: 3,       // 招搖的行情牌樓：隔三個大區的貨（海外）遠近倍率 2 → 1.5
  SAT: 70, FAT: 20, HIT: .03     // 吃好（回血快一倍）、睡好（命中）
};

/* ---------- 背囊：寫著「負重 +N」卻沒有作用（第二版沒有背囊那一格）。帶在身上就算，只算最大的一個 ---------- */
{ const C0 = carryCap; carryCap = function () {
  let b = 0; for (const it of P.inv) { const I = ITEMS[it.id]; if (I && I.slot === 'bag' && I.cap > b) b = I.cap; }
  return C0.apply(this, arguments) + b;
}; }
for (const I of Object.values(ITEMS)) if (I.slot === 'bag' && !I.desc) I.desc = '帶在身上就背得動更多；帶好幾個只算最大的那一個。';

/* ---------- 一、兵器（B6 留下來的三條） ---------- */
// 包鐵棍、四稜鐧（170 兩）、分水短刀（270 兩）原本也跟 110 兩的同數：一起 7–10（主代理收尾）
for (const [id, d] of Object.entries({ yq_banfu: [7, 10], yq_yanling: [7, 10], yq_jian2: [7, 10], yq_baotie: [7, 10], yq_tiejian: [7, 10], yq_fenshui: [7, 10], yq_tongnu: [11, 15] })) {
  const R = CK.duan.recipes.find(r => r.outItem === id); ITEMS[id].dmg = d; if (SHL_DATA.BASES[id]) SHL_DATA.BASES[id].dmg = d;
  if (R) R.eff = R.eff.replace(/傷害 \d+–\d+/, `傷害 ${d.join('–')}`);
}

/* ---------- 二、價 ---------- */
// 標價：柳葉弓比獵弓（160）好一點；赤銅甲照鐵甲一點護甲 20 兩算。青龍鱗甲 350 兩買 17 甲，跟鐵甲（320 兩 16 甲）一樣，不動
for (const [id, p] of [['m2_bow', 200], ['zn_jia', 260]]) for (const sh in SHOPS) for (const r of SHOPS[sh].stock || []) if (r[0] === id) r[2] = p;
// 制式刀槍：封頂良品（粗鐵放六塊一定到稀有），底價從頭算
{ const R = CK.duan.recipes.find(r => r.outItem === 'zhishi'); R.maxGrade = 'blue'; R.eff = R.eff.replace('凡品', '，最高良品'); ITEMS.zhishi.v = 1; }
{ const F0 = craftOdds; craftOdds = function (c, st, res, R) {
  const o = F0.apply(this, arguments), top = R && R.maxGrade; if (!top) return o;
  for (const q in o) if (gIdx(q) > gIdx(top)) { o[top] = (o[top] || 0) + o[q]; delete o[q]; }
  return o;
}; }
// 歸途符：製符 40 才學得到，50 級一爐兩張又都是良品；底價照那時候算，不然還是料的三倍
ITEMS.scroll_back.v = 46;
// 所有方子都登記完了：先把做了會虧的補上來，再把賺過頭的壓下來（幾張方子做同一樣東西的，照賺得最少的那張）
ecoFloor();
{ const hi = {}, lo = {};
  for (const { out, cost, per } of ecoRecipes()) {
    hi[out] = Math.max(hi[out] || 0, Math.floor(cost * VG.CAP / per));
    lo[out] = Math.max(lo[out] || 0, Math.ceil(cost * ECO_CRAFT_MIN / per));
  }
  for (const id in hi) ITEMS[id].v = Math.min(ITEMS[id].v, Math.max(hi[id], lo[id]));
}
SHOP_CASH.zy_board = 500;
SELL_MULTS.push((e, it) => (e && shopOf(e) === 'zy_board' && farHops(regionOf(mapId()), specHome(it.id)) >= VG.BOARD_AT ? VG.BOARD : 1));

/* ---------- 三、吃好睡好 ---------- */
const vgFed = () => P.sat >= VG.SAT, vgRested = () => P.fat < VG.FAT;
// 這一步有自然回血的才多回一份（餓、病、寒顫這些停回血的條件都在 tickBody 裡）
{ const F0 = tickBody; tickBody = function (o) {
  const fed = vgFed() && !o.sleep, h = P.hp, r = F0.apply(this, arguments);
  if (fed && P.hp > h) P.hp = Math.min(maxHp(), P.hp + STEP_H);
  return r;
}; }
{ const F0 = hitChance; hitChance = function () { const h = F0(); return vgRested() ? Math.max(h, Math.min(.98, h + VG.HIT)) : h; }; }
{ const T0 = TIPS.sat; TIPS.sat = function () {
  const t = T0.apply(this, arguments);
  if (vgFed()) t.now = t.now.replace('沒有影響', '吃得好，回血快一倍'); else t.fix += `${VG.SAT} 以上回血快一倍。`;
  return t;
}; }
{ const T0 = TIPS.fat; TIPS.fat = function () {
  const t = T0.apply(this, arguments);
  if (vgRested()) t.now = t.now.replace('沒有影響', `睡得好，命中 +${tPct(VG.HIT)}`); else t.fix += `精神 ${100 - VG.FAT} 以上命中 +${tPct(VG.HIT)}。`;
  return t;
}; }
{ const T0 = TIPS.hp; TIPS.hp = function () {
  const t = T0.apply(this, arguments); if (!vgFed()) return t;
  t.now = t.now.replace('每小時回 1 點', '每小時回 1 點，吃得好（飽食 70 以上）再多 1 點');
  if (t.left) t.left = `照現在的回復，回滿約要 ${tDur((maxHp() - P.hp) * 30)}。`;
  return t;
}; }

/* ---------- 四、兩句只說一次的提示（記在 S.flags） ---------- */
// 熟練高出目標 40 級，一點經驗都沒有了（char.js gainProf）
{ const F0 = gainProf; gainProf = function (id, base, dl) {
  if (dl !== undefined && PROF[id] && profLv(id) < 100 && profLv(id) - dl >= 40) tjOnce('vgDull_' + id, `${PROF[id].name}：這裡的你閉著眼都會了，往外走走。`);
  return F0.apply(this, arguments);
}; }
// 負重第一次過七成五：太重會怎樣 feel.js 已經說了，這裡只補去哪買能多背的（背簍、皮囊放在背包裡沒有作用，所以只說腰帶與驢）
function vgLoadLine() {
  const b = P.eq.belt ? null : S.ents.find(e => !e.dead && ['belt', 'belt_wide'].some(id => shopOf(e) && listPrice(shopOf(e), id) !== null));
  const s = zqAll().length ? null : Object.keys(COACH_STOPS).find(k => COACH_STOPS[k].map === mapId());
  const at = [b && `${SHOPS[shopOf(b)].n}有腰帶`, s && `${COACH_STOPS[s].n}有驢（騎著多背 ${ZQ_KIND.donkey.cap} 斤）`].filter(Boolean);
  return `想多背一點：${at.join('，') || '鎮上的市集有腰帶，驛站有驢'}。`;
}
{ const F0 = addItem; addItem = function () {
  const r = F0.apply(this, arguments);
  if (S && P && !S.flags.vgLoad && loadTier() >= 2) { S.flags.vgLoad = 1; queueMicrotask(() => log(vgLoadLine(), 'sys')); }   // 排在「撿起了…」後面
  return r;
}; }
