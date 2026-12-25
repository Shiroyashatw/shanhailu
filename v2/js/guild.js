'use strict';
/* V2-Y 生計行會：懸壺社、窯幫、洪爐會、山獵盟、皮匠行（舊版第 1 級的五個，灰窯鎮有的）。可以兼任。
 * 規則照舊版 js/route.js（三階、加入、升階、差事、退會）與 route_kiln／route_heal／route_forge／route_hunt／route_leather 的數字，重寫精簡版；
 * 舊版 js/route_data.js 沒有載入：它只放了窯幫、懸壺社兩個（另外三個寫在規則檔裡），又往物品表加任務物品，差事與功績多半要第二版沒有的東西。
 * 存檔：P.guild = { 行會: { rank −1 未入／0 外圍／1 正式／2 核心, rep 聲望, since 入會日, n { 計數 }, jobs [手上的差事], took { d, ids } } }；
 *       P.made = { 物品: 份數 }（自己做出來的，訂製差事與功績只收這些）。舊存檔沒有就補（gd 第一次讀時建立）。畫面在 panel_guild.js。 */
const GD_REP = [0, 12, 36, 60], GD_DAYS = 30, GD_CAP = 2, GD_OFFERS = 2, GD_DUE = 3;   // 舊版 D.ROUTE：聲望門檻、核心的在會天數、同時 2 張、每天 2 張、期限 3 日
// 第二版自訂：升正式、核心另看本行的熟練（舊版沒有熟練門檻）。皮匠行升皮匠前皮架不能用、只能硝皮，所以不設
const GD_PROF = [0, 10, 25, 25];
const SELL = (m, o) => Object.assign({ key: 'sell', sell: m }, o), BUY = (m, at, t) => ({ key: 'buy', buy: m, at, t });
// 差事模板：[種類, 物品或敵人, 數量, 最低階, 權重]。種類：supply 供料、order 訂製（只收自己做的）、kill 獵殺、work 幫工（數量＝小時）
const GUILD = {
  xuanhu: { n: '懸壺社', who: 'np_baizhu', prof: 'yao', ranks: ['採藥人', '社徒', '藥師'], join: { herb_zx: 6 },
    // 舊版升藥師要把金創藥水送到破曉營傷兵帳、並帶回腐骨沼的血苔；第二版兩處都沒有，改成交給社裡
    up: [null, { key: 'order', n: 10, t: '親手煉 10 份藥交給社裡（訂製差事交的算）' }, { give: { pot_hp: 5 }, made: 1, t: '親手煉的金創藥水 ×5 交給社裡' }],
    jobs: [['supply', 'herb_zx', 4, 0, 3], ['supply', 'leaf_qx', 3, 0, 3], ['supply', 'vine_du', 2, 0, 2], ['order', 'pot_hp', 3, 0, 2], ['order', 'pot_ft', 3, 0, 2],
      ['order', 'pill_zhang', 2, 1, 1.5], ['order', 'soup_qh', 3, 2, 1], ['supply', 'blood_moss', 2, 0, 1]],   // 血苔：紅霧潮過後枯骨獸徑有（mist.js；舊版 route_data.js）。蛭腺、解毒丸、止血散、回春丹還不出
    perks: [
      [SELL(1.10, { cls: ['herb'], at: 'hy_apoth', t: '藥鋪收購藥材 +10%' })],
      [SELL(1.15, { cls: ['herb', 'potion'], at: 'hy_apoth', t: '藥鋪收購藥材、成藥 +15%' }), BUY(0.9, 'hy_apoth', '藥鋪買價九折'), { learn: ['r_zx', 'r_zhang'], t: '方子：止血散、祛瘴丸' },
        { ruin: 0.5, t: '在藥鋪的藥爐煉藥，煉壞機率減半' }, { t: '看診半價' }, { t: '可學止血祝（坐館大夫教）' }],
      [SELL(1.20, { cls: ['herb', 'potion'], at: 'hy_apoth', t: '藥鋪收購藥材、成藥 +20%' }), BUY(0.8, 'hy_apoth', '藥鋪買價八折'), { learn: ['r_hc', 'r_qh'], t: '方子：回春丹、驅寒湯' }]] },
  yaobang: { n: '窯幫', who: 'np_miner', prof: 'kuang', ranks: ['窯工', '把頭', '窯頭'], join: { ore_fe: 6 },
    // 舊版升窯頭要沼鐵 ×4（腐骨沼）；第二版沒有沼鐵，改成玄石 ×2
    up: [null, { give: { ore_xs: 1 }, t: '在赤石廢礦挖到玄石 ×1 交回' }, { give: { ore_cu: 4, ore_xs: 2 }, t: '帶回赤銅 ×4 與玄石 ×2' }],
    jobs: [['supply', 'ore_fe', 4, 0, 3], ['supply', 'ore_cu', 2, 0, 2], ['supply', 'ore_xs', 1, 0, 1]],
    perks: [
      [SELL(1.10, { cls: ['ore'], at: 'hy_smith', t: '鐵鋪收購礦料 +10%' })],
      [SELL(1.15, { cls: ['ore'], at: 'hy_smith', t: '鐵鋪收購礦料 +15%' }), { t: '可學祝火（老礦工教）' }],
      [SELL(1.20, { cls: ['ore'], at: 'hy_smith', t: '鐵鋪收購礦料 +20%' }), { fat: 0.8, t: '挖礦疲累 −20%' }, { rock: 1, t: '落石不傷' }]] },
  honglu: { n: '洪爐會', who: 'np_shigan', prof: 'duan', ranks: ['爐丁', '匠徒', '爐匠'], join: { ore_fe: 4, ore_cu: 2 }, joinWork: 4,
    // 舊版升爐匠要「親手打一件良品（藍）」；第二版沒有品級，改成親手打的良樣兵甲一件
    up: [null, { key: 'work', n: 20, t: '在鋪裡累計幫工 20 小時（入會那 4 小時也算）' }, { any: ['saber', 'bow', 'axe2h', 'helm', 'mail', 'ironshield', 'gauntlet', 'ironboots'], t: '親手打的良樣兵甲一件交給會裡' }],
    jobs: [['supply', 'ore_fe', 4, 0, 3], ['supply', 'ore_cu', 2, 0, 2], ['work', null, 4, 0, 3],
      ['order', 'blade_short', 1, 1, 2], ['order', 'hammer', 1, 1, 1], ['order', 'buckler', 1, 1, 1], ['order', 'spear', 1, 1, 1], ['order', 'pickaxe', 1, 1, 1], ['order', 'saber', 1, 1, 1], ['order', 'helm', 1, 1, 1]],
    perks: [
      [BUY(0.9, 'hy_smith', '石記鐵鋪、洪爐會總坊買價九折')],
      [BUY(0.85, 'hy_smith', '石記鐵鋪、洪爐會總坊買價八五折'), { t: '可付錢學良樣圖樣（12 兩）' }],
      [BUY(0.8, 'hy_smith', '石記鐵鋪、洪爐會總坊買價八折'), { free: 'duan', t: '鍛爐不收爐火費' }]] },
  shanlie: { n: '山獵盟', who: 'stall_meat', prof: 'bo', ranks: ['跟獵', '獵手', '老獵'], join: { hide: 4 },
    up: [null, { key: 'boar', n: 1, give: { hide_fine: 1 }, t: '獵一頭山豬並帶回完整獸皮 ×1' }, { give: { beast_core: 1 }, t: '帶回異獸內丹 ×1' }],
    jobs: [['supply', 'hide', 3, 0, 3], ['supply', 'meat', 3, 0, 2], ['supply', 'hide_fine', 1, 0, 1], ['kill', 'wolf', 2, 0, 2], ['kill', 'boar', 1, 0, 2]],
    // 舊版是獵棚與破曉營軍需帳收；第二版沒有這兩處，改成哪家店收都加
    perks: [
      [SELL(1.10, { items: ['hide', 'hide_fine', 'meat'], t: '獸皮、完整獸皮、生肉賣價 +10%' })],
      [SELL(1.15, { items: ['hide', 'hide_fine', 'meat'], t: '獸皮、完整獸皮、生肉賣價 +15%' })],
      [SELL(1.20, { items: ['hide', 'hide_fine', 'meat'], t: '獸皮、完整獸皮、生肉賣價 +20%' }), SELL(1.25, { key: 'core', items: ['beast_core'], t: '異獸內丹賣價 +25%' })]] },
  pijiang: { n: '皮匠行', who: 'np_pijiang', prof: 'zhipi', ranks: ['學徒', '皮匠', '老師傅'], join: { hide: 4 },
    up: [null, { key: 'pelt', n: 12, t: '累計交 12 張皮（入會與供料差事交的都算）' }, { any: ['belt_wide', 'gloves_lt', 'bag_travel'], t: '親手做的良樣皮件一件交給行裡' }],
    jobs: [['supply', 'hide', 3, 0, 3], ['supply', 'hide_fine', 1, 0, 2], ['order', 'leather', 1, 1, 2], ['order', 'boots', 1, 1, 1], ['order', 'gloves_lt', 1, 1, 1], ['order', 'bag_travel', 1, 2, 1]],
    perks: [
      [SELL(1.10, { items: ['hide', 'hide_fine', 'beast_hide', 'leather_t'], at: 'hy_leather', t: '皮匠鋪收購皮料 +10%' })],
      [SELL(1.15, { items: ['hide', 'hide_fine', 'beast_hide', 'leather_t'], at: 'hy_leather', t: '皮匠鋪收購皮料 +15%' }), { t: '借得到皮架與鞣皮桶（硝皮）' },
        { learn: ['v_leather', 'v_boots', 'v_belt', 'v_bag_cloth', 'v_belt_wide', 'v_gloves'], t: '版型：皮甲、行旅靴、皮腰帶、粗布小包、寬腰帶、皮手套' }],
      [SELL(1.20, { items: ['hide', 'hide_fine', 'beast_hide', 'leather_t'], at: 'hy_leather', t: '皮匠鋪收購皮料 +20%' }), { free: 'pi', t: '皮架不收借用費' },
        { learn: ['v_bag_travel', 'v_bag_trade', 'v_qiu'], t: '版型：行旅皮囊、商旅背簍、裘衣' }]] }
};
const GKEYS = Object.keys(GUILD);
const GUILD_OF = Object.fromEntries(GKEYS.map(f => [GUILD[f].who, f]));   // 鎮民 → 他代表的行會

/* ---------- 讀 ---------- */
function gd(f) {
  const G = P.guild || (P.guild = {});
  if (!G[f]) G[f] = { rank: -1, rep: 0, since: 0, n: {}, jobs: [], took: { d: 0, ids: [] } };
  return G[f];
}
const guildRank = (f) => P.guild && P.guild[f] ? P.guild[f].rank : -1;
const guildRankName = (f, r) => GUILD[f].ranks[r];
const guildIn = () => GKEYS.filter(f => guildRank(f) >= 0);
// 好處：每階累加；同 key 的（價錢）取最高階那一條
function guildPerks(f) {
  const rk = guildRank(f), out = [], by = {};
  for (let i = 0; i <= rk; i++) for (const p of GUILD[f].perks[i]) { if (p.key && by[p.key] !== undefined) out[by[p.key]] = null; if (p.key) by[p.key] = out.length; out.push(p); }
  return out.filter(Boolean);
}
const allPerks = () => [].concat(...guildIn().map(guildPerks));
const itemsTxt = (o) => Object.keys(o).map(k => ITEMS[k].n + ' ×' + o[k]).join('、');
const lackOf = (o) => Object.keys(o).filter(k => countItem(k) < o[k]).map(k => `${ITEMS[k].n} ${countItem(k)}/${o[k]}`).join('、');
// 兵甲、皮件看那一件是誰做的（it.by，skx_wi.js 記）；藥、食物疊在一起分不出來，照做過幾份算
// shortcut: 藥自己煉的賣掉再買店裡的還是算得進去；要分就得讓自煉的不跟買來的疊在一起
const gdMine = (it) => it.by === (P.name || '你');
const madeOf = (id) => ITEMS[id].slot ? P.inv.reduce((a, it) => a + (it.id === id && gdMine(it) ? it.n : 0), 0) : Math.min(countItem(id), (P.made || {})[id] || 0);

/* ---------- 好處接到別的系統 ---------- */
// 賣價（trade.js SELL_MULTS）、買價（PRICE_MULTS）
// 同業店（舊版好處掛在店的種類 smith／apoth 與洪爐會的鐵鋪）：PERK_AT[別處的店] = 好處上寫的那家店（zx_sys.js 填鎮西的總坊、總社）
const PERK_AT = {}, perkAt = (p, sh) => p.at === sh || PERK_AT[sh] === p.at;
const SELL_MULTS_GUILD = (e, it) => allPerks().reduce((m, p) => p.sell && (!p.at || perkAt(p, shopOf(e))) && ((p.cls || []).includes(SHL_DATA.ITEM_CLASS[it.id]) || (p.items || []).includes(it.id)) ? m * p.sell : m, 1);
SELL_MULTS.push(SELL_MULTS_GUILD);
PRICE_MULTS.push((e) => allPerks().reduce((m, p) => p.buy && perkAt(p, shopOf(e)) ? m * p.buy : m, 1));
// 看診（sick.js）：懸壺社社徒以上半價（舊版 sick_data DIAG.guildMul、guildRank）
const guildDiag = () => guildRank('xuanhu') >= SHL_SICK_DATA.DIAG.guildRank ? SHL_SICK_DATA.DIAG.guildMul : 1;
// 挖礦疲累、落石（gather.js）
const guildFat = (kind) => kind === 'ore' ? allPerks().reduce((m, p) => p.fat ? m * p.fat : m, 1) : 1;
const guildRockSafe = () => allPerks().some(p => p.rock);
// 器具（craft.js craftStation）：皮架與鞣皮桶要皮匠行皮匠以上；爐匠、老師傅免借用費
function guildStation(c, st) {
  if (c.sk === 'pi' && c.place === 'hy_leather' && guildRank('pijiang') < 1 && !st.why) st.why = guildRank('pijiang') < 0 ? '皮架與鞣皮桶要皮匠行的皮匠以上才借得到（到皮匠鋪入會）' : '皮架與鞣皮桶要升到皮匠才借得到';
  if (allPerks().some(p => p.free === c.sk)) st.fee = 0;
}
// 藥鋪藥爐煉壞機率（craft.js craftPlan）
const guildRuin = (c) => c.sk === 'yao' && c.place === 'hy_apoth' ? allPerks().reduce((m, p) => p.ruin ? m * p.ruin : m, 1) : 1;
// 良樣圖樣（craft.js craftTeachable）：舊版在軍械坊的鍛爐學，鍛爐要洪爐會匠徒以上才能用；第二版只擋學，不擋打凡樣
const guildTeach = (sk, R) => sk !== 'duan' || guildRank('honglu') >= 1;
// 自己做出來的（craft.js craftMake）
function guildMade(id, n) { if (id) (P.made || (P.made = {}))[id] = ((P.made || {})[id] || 0) + n; }

/* ---------- 差事 ---------- */
const gPrice = (id) => SHL_DATA.BASES[id] ? Math.floor(ITEMS[id].v * 0.6) : SHL_DATA.PRICES[hereTown() === 'zhenxi' ? 'zhenxi' : 'huiyao'][id] || ITEMS[id].v;   // 當地收購價（裝備六成）：在鎮西照鎮西行情（舊版 route.js priceAt 看行會的人在哪個鎮）
// 報酬（舊版 D.ROUTE.PAY）：供料 round(價 × 數 × 1.4) + 4、稀少材料聲望 +2；訂製 × 1.5 + 4、聲望 +2（本行教的方子 +3）；獵殺照外勤 20 兩 +2；幫工每小時 3 兩（舊版 2 兩；第 37 批：四小時才 8 兩，連一晚通鋪加兩碗湯都不夠）、聲望 0.25
function jobPay(f, j) {
  if (j.kind === 'supply') return { g: Math.round(gPrice(j.item) * j.n * 1.4) + 4, rep: ((SHL_DATA.ITEMS[j.item] || {}).dl || 0) >= 15 ? 2 : 1 };
  if (j.kind === 'order') { const own = GUILD[f].perks.some(lv => lv.some(p => p.learn && p.learn.some(r => guildRecOut(r) === j.item))); return { g: Math.round(gPrice(j.item) * j.n * 1.5) + 4, rep: own ? 3 : 2 }; }
  if (j.kind === 'kill') return { g: 20, rep: 2 };
  return { g: 3 * j.n, rep: 0.25 * j.n };
}
function guildRecOut(rid) { for (const sk in CK) { const R = CK[sk].recipes.find(x => x.id === rid); if (R) return craftOut(sk, R); } return null; }
function jobTitle(j) {
  if (j.kind === 'supply') return `供${ITEMS[j.item].n} ×${j.n}`;
  if (j.kind === 'order') return `訂製${ITEMS[j.item].n} ×${j.n}`;
  if (j.kind === 'kill') return `獵殺${FOE[j.item].name} ×${j.n}`;
  return `在鋪裡幫工 ${j.n} 小時`;
}
// 今天這個行會的人備的差事（每天 GD_OFFERS 張，照世界種子與日子抽，同一天看幾次都一樣）
function guildOffers(f) { return guildDraw(f, GUILD[f].jobs, GKEYS.indexOf(f) * 8); }
// 從一疊模板裡抽今天的兩張（外區分會的也用它，guild2.js）；模板第六格 { title, pay, h, … } 蓋在差事上；open0：第一張一定抽最低階能接的
function guildDraw(f, tpl, salt, open0) {
  const d = day(), pool = tpl.slice(), out = [];
  for (let i = 0; i < GD_OFFERS && pool.length; i++) {
    const w = (t) => (open0 && !i && t[3] ? 0 : t[4]), tot = pool.reduce((a, t) => a + w(t), 0); let u = SHL_TIME.hashK(S.seed || 0, d, salt + i) * tot, k = 0;
    for (; k < pool.length - 1; k++) { u -= w(pool[k]); if (u < 0) break; }
    const [kind, item, n, min, , x] = pool.splice(k, 1)[0], j = Object.assign({ id: f + ':' + d + ':' + i, kind, item, n, min }, x);
    j.title = j.title || jobTitle(j); j.pay = Object.assign({}, j.pay || jobPay(f, j)); out.push(j);
  }
  return out;
}
// 逾期作廢（生計行會不扣聲望）
function guildExpire() {
  for (const f of GKEYS) { const g = P.guild && P.guild[f]; if (!g) continue;
    g.jobs = g.jobs.filter(j => { if (day() <= j.due) return true; log(`${GUILD[f].n}差事「${j.title}」逾期作廢。`, 'bad'); return false; }); }
}
function takeWhy(f, j) {
  const g = gd(f);
  if (g.rank < 0) return `你還不是${GUILD[f].n}的人。`;
  if (g.rank < j.min) return `要${guildRankName(f, j.min)}以上才能接。`;
  if (g.took.d === day() && g.took.ids.includes(j.id)) return '這張今天已經接過了。';
  if (g.jobs.length >= GD_CAP) return `${GUILD[f].n}的差事同時只能接 ${GD_CAP} 張。`;
  return '';
}
function guildTake(f, id) {
  guildExpire();
  const j = guildOffers(f).find(x => x.id === id); if (!j) return '這張差事今天已經沒了。';
  const why = takeWhy(f, j); if (why) return why;
  const g = gd(f); if (g.took.d !== day()) g.took = { d: day(), ids: [] };
  g.took.ids.push(id); g.jobs.push(Object.assign(j, { due: day() + GD_DUE, prog: 0 }));
  log(`接下${GUILD[f].n}差事：${j.title}（第 ${j.due} 日前）。`); return '';
}
function jobReadyWhy(j) {
  if (j.kind === 'supply') return countItem(j.item) >= j.n ? '' : `還差：${lackOf({ [j.item]: j.n })}`;
  if (j.kind === 'order') return madeOf(j.item) >= j.n ? '' : `還差：自己做的${ITEMS[j.item].n} ${madeOf(j.item)}/${j.n}（店裡買的不收）`;
  return j.prog >= j.n ? '' : j.kind === 'work' ? '還沒幫工' : `還差：${FOE[j.item].name} ${j.prog}/${j.n}（接下之後獵到的才算）`;
}
let tally = (f, k, n) => { const g = gd(f); g.n[k] = (g.n[k] || 0) + n; };
const PELTS = ['hide', 'hide_fine', 'beast_hide', 'leather_t'];
function useMade(id, n) {
  if (P.made && P.made[id]) P.made[id] = Math.max(0, P.made[id] - n);
  if (!ITEMS[id].slot) return takeItems(id, n);
  const L = P.inv.filter(it => it.id === id && gdMine(it)).sort((a, b) => gIdx(gradeOf(a)) - gIdx(gradeOf(b)));   // 品級低的先交
  for (const it of L) { if (n <= 0) break; const t = Math.min(n, it.n); n -= t; removeItem(P.inv.indexOf(it), t); }
}
function guildTurnIn(f, id) {
  guildExpire();
  const g = gd(f), j = g.jobs.find(x => x.id === id); if (!j) return '這張差事已經不在了。';
  if (g.rank < 0) return `你還不是${GUILD[f].n}的人。`;
  const why = jobReadyWhy(j); if (why) return why + '。';
  if (j.kind === 'supply') takeItems(j.item, j.n); else if (j.kind === 'order') useMade(j.item, j.n);
  g.jobs.splice(g.jobs.indexOf(j), 1);
  P.gold += j.pay.g; g.rep = Math.round((g.rep + j.pay.rep) * 100) / 100;
  tally(f, 'jobs', 1); if (j.kind === 'order') tally(f, 'order', j.n); if (j.kind === 'supply' && PELTS.includes(j.item)) tally(f, 'pelt', j.n);
  log(`交了${GUILD[f].n}差事「${j.title}」，得銀 ${j.pay.g} 兩、聲望 +${j.pay.rep}（${Math.floor(g.rep)}）。`, 'good');
  UI.refresh(); return '';
}
// 幫工：在鋪裡做 N 小時，疲累照挖礦的一半（舊版 route.js work）
function guildWork(f, id) {
  const j = gd(f).jobs.find(x => x.id === id); if (!j || j.kind !== 'work' || j.prog >= j.n) return '';
  if (!passTime(j.n * 60, { fat: gatherFat('ore') / 2 })) return S.over ? '' : '你被打斷了，這趟工沒做完。';
  j.prog = j.n; tally(f, 'work', j.n); log(j.say || `在鋪裡幫了 ${j.n} 小時的工。`, 'good'); return '';
}
// 獵殺差事、山獵盟的「獵一頭山豬」：只算入會、接單之後親手殺的
KILL_HOOKS.push((e) => {
  if (e.k !== 'mon' || !P.guild) return;
  const m = FOE[e.mon].base || e.mon;
  if (m === 'boar' && guildRank('shanlie') >= 0) tally('shanlie', 'boar', 1);
  for (const f of GKEYS) for (const j of (P.guild[f] || { jobs: [] }).jobs)
    if (j.kind === 'kill' && j.item === m && j.prog < j.n && ++j.prog === j.n) log(`${GUILD[f].n}差事「${j.title}」做到了，回去交差。`, 'good');
});

/* ---------- 加入、升階、退會（舊版 3.2、3.3、3.6） ---------- */
function joinWhy(f) {
  const G = GUILD[f];
  if (guildRank(f) >= 0) return `你已經是${G.n}的人了。`;
  const l = lackOf(G.join); return l ? `入會要交${itemsTxt(G.join)}，還差：${l}` : '';
}
function guildJoin(f) {
  const G = GUILD[f], why = joinWhy(f); if (why) return why + '。';
  for (const k in G.join) takeItems(k, G.join[k]);
  if (G.joinWork && !passTime(G.joinWork * 60, { fat: gatherFat('ore') / 2 })) { for (const k in G.join) addItem(k, G.join[k]); return S.over ? '' : '幫工被打斷了，東西還你，改天再來。'; }
  const g = gd(f); g.rank = 0; g.since = day(); g.jobs = [];
  if (f === 'pijiang') tally(f, 'pelt', G.join.hide);
  if (G.joinWork) tally(f, 'work', G.joinWork);
  log(`過了${G.n}的入門考驗，成為${G.ranks[0]}（外圍）。`, 'good'); UI.refresh(); return '';
}
// 升第 n 階的條件，逐項 [過了沒, 說明]
function guildConds(f, n) {
  const G = GUILD[f], g = gd(f), U = G.up[n], out = [], have = (k) => g.n[k] || 0;
  if (!n) return [[g.rank >= 0, '入門：交' + itemsTxt(G.join) + (G.joinWork ? `，並在鋪裡幫工 ${G.joinWork} 小時` : '')]];
  out.push([g.rep >= GD_REP[n], `聲望 ${Math.floor(g.rep)}/${GD_REP[n]}`]);
  const pn = n === 1 && f === 'pijiang' ? 0 : GD_PROF[n];
  if (pn) out.push([profLv(G.prof) >= pn, `${PROF[G.prof].name} ${profLv(G.prof)}/${pn}`]);
  let ok = true, cnt = [];
  if (U.key) { ok = ok && have(U.key) >= U.n; cnt.push(`${Math.min(have(U.key), U.n)}/${U.n}`); }
  if (U.give) { const m = U.made ? Object.keys(U.give).every(k => madeOf(k) >= U.give[k]) : !lackOf(U.give); ok = ok && m; cnt.push(U.made ? Object.keys(U.give).map(k => `自己煉的 ${madeOf(k)}/${U.give[k]}`).join('、') : lackOf(U.give) || '帶齊了'); }
  if (U.any) { const a = U.any.some(id => madeOf(id) > 0); ok = ok && a; cnt.push(a ? '帶著了' : '還沒有'); }
  out.push([ok, `功績：${U.t}（${cnt.join('・')}）`]);
  if (n === 2) { const d = g.rank >= 0 ? day() - g.since : 0; out.push([d >= GD_DAYS, `在會 ${d}/${GD_DAYS} 日`]); }
  return out;
}
function rankWhy(f) {
  const g = gd(f), G = GUILD[f];
  if (g.rank < 0) return `你還不是${G.n}的人。`;
  if (g.rank >= G.ranks.length - 1) return '已經是最高階。';
  const bad = guildConds(f, g.rank + 1).filter(c => !c[0]).map(c => c[1]);
  return bad.length ? '還差：' + bad.join('；') : '';
}
function guildRankUp(f) {
  const why = rankWhy(f); if (why) return why + '。';
  const G = GUILD[f], g = gd(f), U = G.up[g.rank + 1];
  if (U.give) for (const k in U.give) { if (U.made) useMade(k, U.give[k]); else takeItems(k, U.give[k]); }
  if (U.any) useMade(U.any.find(id => madeOf(id) > 0), 1);
  g.rank++;
  log(`升為${G.n}的${G.ranks[g.rank]}。`, 'good');
  const taught = [];
  for (const p of G.perks[g.rank]) for (const r of p.learn || []) if (!learned().includes(r)) { learned().push(r); taught.push(r); }
  if (taught.length) log(`${G.n}傳你${f === 'pijiang' ? '版型' : '方子'}：${taught.map(r => { for (const sk in CK) { const R = CK[sk].recipes.find(x => x.id === r); if (R) return R.name; } return r; }).join('、')}。`, 'good');
  UI.refresh(); return '';
}
// 退會：隨時、沒有代價；聲望與功績計數保留，手上的差事作廢；再入要重交入門的東西
function guildLeave(f) {
  const g = gd(f); if (g.rank < 0) return `你還不是${GUILD[f].n}的人。`;
  const n = g.jobs.length; g.rank = -1; g.jobs = [];
  log(`退出${GUILD[f].n}。聲望保留（${Math.floor(g.rep)}）${n ? `，手上的差事作廢 ${n} 張` : ''}。`); UI.refresh(); return '';
}
