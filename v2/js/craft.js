'use strict';
/* V2-R 打造、煉藥、烹食：規則。資料讀舊版 craft_data.js（煉藥 yao）、craft_cook.js（烹食 peng）、craft_forge.js（打造 duan）的技能表，
 * 算法照舊版 js/craft.js 的 compute（加總 → 引子帶的性 → 相剋 → 工法 → 靈 → 主性副性強度）、misses／matches（圖譜比對）、brew（煉壞、熟練、悟出）重寫精簡版。
 * 成品收斂：舊版每一份都是帶 m 欄位的不同實例；第二版行囊格子只有 {id, n, st}，所以
 *   照圖譜 → 圖譜的成品物品（有舊物品就用舊的，沒有的用圖譜 id 當物品 id，同 hand.js 的 r_mh）；
 *   自由配 → 少數通用成品（無名傷藥、無名醒神湯、無名補湯、雜燴），其他一律藥渣；
 *   打造 → 店售同款（礦性加成、詞綴、無名兵器都不做）。
 * 品級（V2-AA）：材料照品級乘點數（舊版 GRADES.mult），成品品級照舊版 rollGrade（強度的 tierGrade、器具變異與稀有材料升一級、方子保底）；
 *   藥、食物的效果在 items.js itemOf 乘 gradeFx，裝備只影響價錢。c.input 的鍵：基本品級寫物品代號，其他品級寫「代號:品級」（matKey）。 */
const CK = SHL_CRAFT_DATA.SKILLS;
// shortcut: 詞綴不做（舊版 affixesFor）；傳奇材料多一種性（legendExtra）、古方必出傳奇不做，古方本來就不開放
// shortcut: 隱藏性、嚐一口、請教、炸爐、湯三日會壞、醃（隔日取）不做；藥性全部直接看得到
// shortcut: 強度只決定雜燴之類的預覽字，不改成品數值（成品是固定物品）；要隨強度變就得有實例欄位

/* ---------- 第二版自有成品（舊版是形態底物品＋m 欄位，這裡收成固定物品；數值照舊版 effects × 典型點數 × 自由配八成，取整） ---------- */
Object.assign(ITEMS, {
  cf_hp: { n: '無名傷藥', t: 'potion', v: 4, w: 1, heal: 15, ic: 'cf_tang_shengji', desc: '自己亂配的止血生肌湯，沒有名字。' },
  cf_ft: { n: '無名醒神湯', t: 'potion', v: 4, w: 1, fat: -12, ic: 'cf_tang_tishen', desc: '自己亂配的提神湯，沒有名字。' },
  cf_bu: { n: '無名補湯', t: 'food', v: 3, w: 1, sat: 15, ic: 'cf_tang_bu', desc: '自己亂配的補湯，沒有名字。' },
  cf_food: { n: '雜燴', t: 'food', v: 2, w: 1, sat: 20, ic: 'cf_ck_kao_za', desc: '照手邊的料隨便做的一份吃食。' },
  // 食譜成品（舊版沒有物品）：增益（每小時回血、寒意累積變慢、下次露宿回復）收成當下的效果
  // shortcut: 食物增益（bw／br／bx）不做持續效果，折成當下：每時命 +v × 強度時數 → 生命；露宿回復 +25% → 疲累 −10
  r_ck_stew: { n: '山藥燉肉', t: 'food', v: 8, w: 1, sat: 55, heal: 8, ic: 'cf_ck_tang_bao' },
  r_ck_ginger: { n: '薑湯', t: 'food', v: 4, w: 1, sat: 5, cold: -25, ic: 'cf_ck_tang_nuan' },
  r_ck_mush: { n: '菇肉湯', t: 'food', v: 6, w: 1, sat: 30, fat: -10, ic: 'cf_ck_tang_xian' },
  r_ck_xun: { n: '燻肉條', t: 'food', v: 7, w: 1, sat: 50, ic: 'cf_ck_xun_bao' },
  r_gu_zhen: { n: '鎮煞丹', t: 'potion', v: 30, w: 1, corrupt: -10, ic: 'cf_wan_anshen', desc: '侵蝕 −10。古方，要霧蘭當君藥（V2-CC 開放：照方子配得出來就悟得出）。' },
  r_ck_zhi: { n: '赤芝燉', t: 'food', v: 15, w: 1, sat: 15, heal: 20, ic: 'cf_ck_tang_bu' }
});
// 舊版物品的解毒、寒意（items.js 只轉了飽食、生命、疲累）
for (const [id, I] of Object.entries(SHL_DATA.ITEMS)) { const u = I.use || {}; if (!ITEMS[id]) continue; if (u.cure) ITEMS[id].cure = 1; if (u.cold) ITEMS[id].cold = u.cold; }
// useItem 呼叫：解毒、寒意
function craftUse(I, fx) {
  if (I.cure) { fx.push(P.poison > 0 ? '毒解了' : '解毒'); P.poison = 0; }
  if (I.corrupt) { corruptAdd(I.corrupt); fx.push('侵蝕 ' + (I.corrupt > 0 ? '+' : '−') + Math.abs(I.corrupt)); }   // 鎮煞丹（mist.js）
  if (I.cold) { P.cold = clamp((P.cold || 0) + I.cold, 0, 100); fx.push('寒意 ' + (I.cold > 0 ? '+' : '−') + Math.abs(I.cold)); }
}

/* ---------- 器具：哪裡能做、用哪個器具（數值讀技能表的 stations） ---------- */
// place：'fire'（營火）或店的代號。煉藥在營火要行腳藥爐；烹食在營火烤、燻，煮要行腳鍋；客棧的灶不醃
// V2-V：製符（craft_fu.js）在窯神廟的符案（香案代替，廟裡沒有符案物件）或隨身的符筆匣（place 'pack'）；皮件（craft_leather.js）在皮匠鋪的皮架
const PLACE_ST = { yao: { fire: 'stove', hy_apoth: 'apoth' }, peng: { fire: 'fire', hy_inn: 'inn', dy_inn: 'inn' }, duan: { hy_smith: 'forge', dy_smith: 'forge' }, fu: { hy_shrine: 'fuan', pack: 'fubi' }, pi: { hy_leather: 'rack' } };
const ST_WORD = { yao: '的藥爐', peng: '的灶', duan: '的鐵砧', pi: '的皮架' };
// shortcut: 醃要隔日取、粗鍛百鍛只差品級、生鞣只差品級（熟鞣的隔日取也不做，當下就取），這一批不做
const NO_METHOD = { peng: ['yan'], duan: ['cu', 'bai'], pi: ['sheng'] };
function keeperHere(sh) { return S.ents.some(e => e.k === 'npc' && DEF[e.def].shop === sh && !e.dead && !(e.ko > S.t) && e.st === 'n' && ZN[K(e.x, e.y)] === BIDX[sh]); }
function craftStation(c) {
  const T = CK[c.sk]; let id = PLACE_ST[c.sk][c.place];
  if (c.sk === 'peng' && c.place === 'fire' && c.method === 'zhu') id = 'pot_walk';
  const st = Object.assign({}, T.stations.find(s => s.id === id)), X = T.S;
  if (c.place === 'fire') {
    st.name = id === 'fire' ? '營火' : ITEMS[st.item].n;
    st.why = !fireNear(P.x, P.y) ? '營火熄了' : st.item && !countItem(st.item) ? `要有${ITEMS[st.item].n}（${c.sk === 'yao' ? '藥鋪' : '市集'}有賣）` : '';
    st.methods = c.sk === 'peng' ? ['kao', 'xun'].concat(countItem('pot_walk') ? ['zhu'] : []) : null;
  } else if (c.sk === 'fu') {   // 符案 24 小時都能借（舊版），不看啞伯在不在；符筆匣要帶在身上
    if (c.place !== 'pack') st.name = BLD[BIDX.hy_shrine].n + '的符案';
    st.why = c.place === 'pack' && !countItem('fubi') ? '要有符筆匣（窯神廟有賣）' : '';
  } else {
    st.name = SHOPS[c.place].n + ST_WORD[c.sk];
    st.why = !isOpen(c.place) ? (X.shut || closedLine(c.place)) : !keeperHere(c.place) ? `${Object.values(DEF).find(d => d.shop === c.place).n}不在，借不了` : '';
  }
  guildStation(c, st);   // 皮架要皮匠行皮匠；爐匠、老師傅免借用費（guild.js）
  return st;
}
const craftMethods = (c) => { const st = craftStation(c); return CK[c.sk].methodOrder.filter(m => !(NO_METHOD[c.sk] || []).includes(m) && (!st.methods || st.methods.includes(m))); };
// 水：鎮上的店一律有；野外要水囊或身邊三格內有水（舊版看地點的 water 欄）
function waterHere() { if (inTown(P.x, P.y) || countItem('waterskin')) return true; for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) if (inb(P.x + dx, P.y + dy) && (GR[K(P.x + dx, P.y + dy)] === G.WATER || wetGround(GR[K(P.x + dx, P.y + dy)]))) return true; return false; }
function leadOk(sk, id) { const L = CK[sk].leads[id]; if (!L) return false; return L.free === true || (L.free === 'water' ? waterHere() : countItem(L.item) > 0); }

/* ---------- 合成計算（舊版 craft.js compute） ---------- */
const matKey = (id, q) => (q && q !== baseGrade(id) ? id + ':' + q : id);
const matOf = (k) => { const [id, q] = k.split(':'); return [id, q || baseGrade(id)]; };
const inputIds = (input) => { const o = {}; for (const k in input) { const id = matOf(k)[0]; o[id] = (o[id] || 0) + input[k]; } return o; };
function craftTier(T, v) { let t = T.tiers[0].name; for (const x of T.tiers) if (v >= x.min) t = x.name; return t; }
function craftCompute(sk, input, lead, method) {
  const T = CK[sk], pts = {}; let count = 0, rareMats = 0, legendMat = false;
  for (const [k, n] of Object.entries(input)) {
    if (!n) continue; const [id, q] = matOf(k), gm = SHL_CRAFT_DATA.GRADES[q].mult; count += n;
    if (gIdx(q) >= 2) rareMats += n; if (q === 'legend') legendMat = true;
    for (const [p, v] of T.mats[id] || []) pts[p] = (pts[p] || 0) + v * n * gm;
  }
  const L = T.leads[lead]; if (L && L.add && count) for (const p in L.add) pts[p] = (pts[p] || 0) + L.add[p];
  for (const [a, b] of T.oppose || []) { const m = Math.min(pts[a] || 0, pts[b] || 0); if (m > 0) { pts[a] -= m; pts[b] -= m; } }
  const M = T.methods[method];
  if (M) {
    if (M.all) for (const p in pts) pts[p] *= M.all;
    for (const p in M.boost || {}) if (pts[p]) pts[p] *= M.boost[p];
    for (const p in M.add || {}) if (count) pts[p] = (pts[p] || 0) + M.add[p];
  }
  const lg = T.boostProp ? pts[T.boostProp] || 0 : 0;
  if (lg > 0) for (const p in pts) if (p !== T.boostProp) pts[p] *= 1 + lg * T.boostPer;
  for (const p in pts) { pts[p] = Math.round(pts[p] * 100) / 100; if (pts[p] <= 0) delete pts[p]; }
  const eff = T.order.filter(p => !(T.effectless || []).includes(p) && pts[p]);
  let main = null; for (const p of eff) if (pts[p] >= T.mainMin && (!main || pts[p] > pts[main])) main = p;
  const subs = main ? eff.filter(p => p !== main && pts[p] >= T.subMin).sort((a, b) => pts[b] - pts[a] || T.order.indexOf(a) - T.order.indexOf(b)).slice(0, T.subMax) : [];
  const core = Object.entries(input).reduce((a, [k, n]) => a + ((T.auxMats || []).includes(matOf(k)[0]) ? 0 : n), 0);
  return { pts, main, subs, count, core, rareMats, legendMat, tier: main ? craftTier(T, pts[main]) : null, lead, method };
}
const leadsOf = (R) => R.lead == null ? null : [].concat(R.lead);
// 圖譜還差什麼（空陣列＝對上）；picked：玩家選了這張圖樣（打造），不看主性
function craftMisses(sk, R, res, input, picked) {
  const T = CK[sk], out = []; input = inputIds(input);
  if (!picked && R.main) { if (res.main !== R.main) out.push('main'); else if ((res.pts[R.main] || 0) < R.min) out.push('min'); }
  if ((R.subs || []).some(p => !res.subs.includes(p) && !(res.pts[p] >= T.subMin))) out.push('subs');
  if (R.props && Object.keys(R.props).some(p => !((res.pts[p] || 0) >= R.props[p]))) out.push('props');
  if (R.minCount && res.core < R.minCount) out.push('count');
  if (R.items && Object.keys(R.items).some(k => (input[k] || 0) < R.items[k])) out.push('items');
  const L = leadsOf(R); if (L && !L.includes(res.lead)) out.push('lead');
  if (R.method && R.method !== res.method) out.push('method');
  if (R.jun && !input[R.jun]) out.push('jun');
  return out;
}

/* ---------- 圖譜：會哪些、能學哪些 ---------- */
// 第二版做得出來的圖譜：古方古樣、打造的秘樣不做；要有成品物品（軟筋散、斷腸散的物品在 tools.js，撒敵用）
const craftOut = (sk, R) => R.out || R.base || R.outItem || (ITEMS[R.id] ? R.id : null);
const craftRecipes = (sk) => CK[sk].recipes.filter(R => (R.grade !== 'gu' || R.id === 'r_gu_zhen') && !(sk === 'duan' && R.grade === 'mi') && ITEMS[craftOut(sk, R)]);   // 歸途符的 scroll_back 第二版還沒有物品，先不出現
const learned = () => P.learned || (P.learned = []);
const craftKnown = (sk, R) => !!(R.src && R.src.start) || learned().includes(R.id);   // 皮件版型由皮匠行升階時教（guild.js）
// 舊版 learnAt：在店裡付錢學。客棧教山藥燉肉、薑湯（4 兩）；良樣舊版在渡陰關軍械坊（12 兩），第二版只有石記，改由石師傅教
function craftTeachable(c) {
  if (c.place === 'fire' || c.place === 'pack') return [];
  return craftRecipes(c.sk).filter(R => R.src && R.src.teach && !craftKnown(c.sk, R) && guildTeach(c.sk, R));   // 良樣要洪爐會匠徒（guild.js）
}
function craftLearn(c, rid) {
  const R = craftTeachable(c).find(x => x.id === rid); if (!R) return false;
  const st = craftStation(c); if (st.why) { log(st.why + '。', 'bad'); return false; }
  const cost = R.src.teach.cost; if (P.gold < cost) { log('銀兩不足。', 'bad'); return false; }
  P.gold -= cost; if (SHOPS[c.place]) S.cash[c.place] = shopCash(c.place) + cost; learned().push(R.id); gainProf(CK[c.sk].prof, CK[c.sk].N.xp.learn / 2);
  log(`學會了${CK[c.sk].recipeGrades[R.grade].name}「${R.name}」（${cost} 兩）。`, 'good'); UI.refresh(); return true;
}
const recMats = (R) => R.mats;
// 放 n 件某種材料：品級低的先放（舊版 fill）
function fillMat(c, id, n) { for (const q of GRADE_ORDER) { const m = Math.min(n, countItem(id, q)); if (m > 0) { c.input[matKey(id, q)] = m; n -= m; } } return n; }
// 填料：照建議配方；打造的礦料不一定是粗鐵，手上有什麼礦就用什麼（粗鐵優先）
function craftFill(c, rid) {
  const T = CK[c.sk], R = T.recipes.find(x => x.id === rid); if (!R) return false;
  c.input = {};
  if (T.pickRecipe) {
    c.pick = R.id; let need = R.minCount;
    for (const k of Object.keys(T.mats)) { if ((T.auxMats || []).includes(k)) continue; need = fillMat(c, k, need); }
    for (const k in R.items || {}) fillMat(c, k, R.items[k]);
    if (c.sk === 'pi' && !leadOk(c.sk, c.lead)) c.lead = T.leadOrder.find(id => leadOk(c.sk, id)) || c.lead;
  } else {
    const M = recMats(R); for (const k in M) fillMat(c, k, M[k]);
    const L = leadsOf(R); if (L) c.lead = L.find(id => leadOk(c.sk, id)) || L[0];
    if (R.method && craftMethods(c).includes(R.method)) c.method = R.method;
  }
  return true;
}

/* ---------- 預覽：會做出什麼、成功率、時間（決定性；做的時候再擲） ---------- */
function craftNew(sk, place) {
  const T = CK[sk], c = { sk, place, input: {}, lead: T.leadOrder.find(id => T.leads[id].free && leadOk(sk, id)) || null, method: T.defaultMethod || T.methodOrder[0], pick: null };
  if (!craftMethods(c).includes(c.method)) c.method = craftMethods(c)[0];
  return c;
}
// 自由配的通用成品（舊版是看主性的無名藥）
function freeOut(sk, res) {
  if (sk === 'peng') return res.count ? 'cf_food' : null;
  if (sk === 'fu') return res.count ? 'fu_fei' : null;   // 對不上符譜就是一張廢符（舊版）
  return { zhixue: 'cf_hp', shengji: 'cf_hp', tishen: 'cf_ft', liang: 'cf_ft', bu: 'cf_bu' }[res.main] || 'dregs';
}
function craftPlan(c) {
  const T = CK[c.sk], N = T.N, st = craftStation(c), res = craftCompute(c.sk, c.input, c.lead, c.method), recs = craftRecipes(c.sk);
  const kinds = Object.keys(c.input).filter(k => c.input[k] > 0).length, why = [];
  if (st.why) why.push(st.why);
  if (kinds > st.slots) why.push(`${st.name}只有 ${st.slots} 格`);
  if (res.count > st.cap) why.push(`${st.name}最多放 ${st.cap} 件`);
  for (const k in c.input) { const [id, q] = matOf(k); if (c.input[k] > countItem(id, q)) why.push(`${itemName({ id, q })}不夠`); }
  let R = null, learn = null, miss = [];
  const word = c.sk === 'pi' ? '皮料' : '礦料';
  if (c.sk !== 'duan') { if (!c.lead) why.push(T.S.noLead); else if (!leadOk(c.sk, c.lead)) why.push(T.leads[c.lead].free ? T.S.noWater : '身上沒有' + T.leads[c.lead].name); }
  if (T.pickRecipe) {
    R = recs.find(x => x.id === c.pick) || null;
    if (!R) why.push('先選一張' + (c.sk === 'pi' ? '版型' : '圖樣'));
    else { miss = craftMisses(c.sk, R, res, c.input, true); if (miss.length) why.push('還差：' + miss.map(m => m === 'count' ? `${word} ${res.core}/${R.minCount} 件` : m === 'items' ? Object.keys(R.items).map(k => ITEMS[k].n + ' ' + (inputIds(c.input)[k] || 0) + '/' + R.items[k]).join('、') : T.S.part[m]).join('、')); }
  } else {
    if (!res.count) why.push('還沒放材料');
    const hit = recs.filter(x => !craftMisses(c.sk, x, res, c.input).length).sort((a, b) => ((b.subs || []).length + !!b.method + !!b.props) - ((a.subs || []).length + !!a.method + !!a.props));
    R = hit.find(x => craftKnown(c.sk, x)) || null;
    if (!R) { learn = hit.find(x => x.src && x.src.learn !== false) || null; R = learn; }
  }
  if (!craftMethods(c).includes(c.method)) why.push(`${st.name}不能${T.methods[c.method].name}`);
  const out = R ? craftOut(c.sk, R) : res.count ? freeOut(c.sk, res) : null;
  const M = T.methods[c.method] || {}, hours = M.hours != null ? M.hours : N.hours, fat = M.fat != null ? M.fat : N.fat;
  // 煉壞（舊版）：(件數 − ruinBase) × ruinPer − 熟練 × ruinLv；照圖譜減半；油淬火減半
  const pRuin = Math.max(0, (res.count - N.ruinBase) * N.ruinPer - profLv(T.prof) * N.ruinLv) * (R ? 0.5 : 1) * ((T.leads[c.lead] || {}).ruinMul || 1) * guildRuin(c);
  // 煉壞的成品：照圖譜 → 同主性的無名成品；自由配 → 藥渣；烹食 → 雜燴；打造 → 打廢（舊版是數值少三成，第二版成品沒有數值欄位）
  const bad = T.pickRecipe ? null : c.sk === 'peng' ? 'cf_food' : c.sk === 'fu' ? 'fu_fei' : R ? freeOut('yao', { main: R.main }) : 'dregs';
  // 一次幾份：打造看 yield、製符看 n；製符 25 起一爐多 1 張（舊版 moreLv）
  // shortcut: 製符 50 起強度 +1 檔不做：成品是固定物品（護身符一律「中」擋 16），要分強度得有實例欄位
  const n = R ? (R.yield || R.n || 1) + (c.sk === 'fu' && perk('zhifu', T.N.moreLv) ? 1 : 0) : 1;
  return { st, res, R, learn, out, n, bad, pOk: Math.min(1, 1 - pRuin), hours, fat, fee: st.fee || 0, why, odds: craftOdds(c, st, res, R, out) };
}
// 成品品級的機率（舊版 rollGrade）：主性強度查 tierGrade；器具變異＋稀有以上材料×upRareMat＋靈×upLing 的機會升一級；
// 封頂稀有（傳奇材料才到傳奇；技能、工法另有封頂）；照方子不低於保底。藥渣、廢符一律凡品
function craftOdds(c, st, res, R, out) {
  const T = CK[c.sk], M = T.methods[c.method] || {}, o = {};
  if (!out || out === 'dregs' || out === 'fu_fei') return { white: 1 };
  const up = ((st.mut || 0) + res.rareMats * T.N.upRareMat + (res.pts[T.upProp || T.boostProp] || 0) * T.N.upLing) * (M.upMul || 1);
  let top = gIdx(res.legendMat ? 'legend' : 'rare'); for (const g of [T.maxGrade, M.maxGrade]) if (g) top = Math.min(top, gIdx(g));
  const fl = R ? gIdx(T.recipeGrades[R.grade].floor) : 0, add = (i, p) => { if (p > 0) { const g = GRADE_ORDER[Math.max(fl, Math.min(i, top))]; o[g] = (o[g] || 0) + p; } };
  for (const [g, p] of Object.entries(res.tier ? T.tierGrade[res.tier] : { white: 1 })) { const i = Math.min(gIdx(g), top); add(i + 1, p * Math.min(1, up)); add(i, p * (1 - Math.min(1, up))); }
  return o;
}
const rollOdds = (o) => { let u = rnd(); for (const g in o) if ((u -= o[g]) < 0) return g; return Object.keys(o).pop(); };
const oddsText = (o) => GRADE_ORDER.filter(g => o[g]).map(g => `${gradeName(g)} ${Math.round(o[g] * 100)}%`).join('・');

/* ---------- 做 ---------- */
function craftMake(c) {
  if (S.over || S.arrest) return false;
  const T = CK[c.sk], N = T.N, pl = craftPlan(c);
  if (pl.why.length) { log(pl.why[0] + '。', 'bad'); return false; }
  if (dangerNear()) { log('附近有敵人，沒辦法做。', 'bad'); return false; }
  if (pl.fee) { if (P.gold < pl.fee) { log(`銀兩不足（要 ${pl.fee} 兩）。`, 'bad'); return false; } P.gold -= pl.fee; if (SHOPS[c.place]) S.cash[c.place] = shopCash(c.place) + pl.fee; }
  // 熟練的領悟（舊版 perks）：煉藥 25 省一份料、50 雙產；烹食 25 雙產
  const pk = N.perks || {}, sv = Object.keys(c.input).find(k => c.input[k] > 1);
  const saved = pk.save && perk(T.prof, pk.save.lv) && sv && rnd() < pk.save.p, dbl = pk.dbl && perk(T.prof, pk.dbl.lv) && rnd() < pk.dbl.p;
  for (const k in c.input) { const [id, q] = matOf(k); takeItems(id, c.input[k] - (saved && k === sv ? 1 : 0), q); }
  const L = T.leads[c.lead]; if (L && L.item) takeItems(L.item, 1);
  if (!P.prof[T.prof]) P.prof[T.prof] = { lv: 0, xp: 0 };
  passTime(pl.hours * 60, { fat: pl.fat / pl.hours });
  if (S.over) return false;
  const ok = rnd() < pl.pOk, out = ok ? pl.out : pl.bad, n = pl.n * (dbl ? 2 : 1);
  if (pl.learn) learned().push(pl.learn.id);
  const q = ok ? rollOdds(pl.odds) : 'white';
  if (out) { addItem(out, n, 0, q, typeof workSign === 'function' ? workSign(c, out) : 0, afCraft(c.sk, out, q, pl.res)); guildMade(out, n); }   // 落款（guild_work.js）；兵甲的詞綴（affix.js）
  gainProf(T.prof, pl.learn ? N.xp.learn : N.xp.brew);
  if (pl.learn) log(T.S.learn.replace('{name}', pl.learn.name), 'good');
  if (!ok) log(T.S.ruin + (out ? `只做成了${ITEMS[out].n}。` : '材料打廢了。'), 'bad');
  else log(`${{ 打: '打成', 畫: '畫成' }[T.verb] || '做成'}${itemName({ id: out, q })}${n > 1 ? ' ×' + n : ''}${saved ? '（省下 1 份材料）' : ''}。`, pl.R ? 'good' : '');
  // 剩下的料不夠再做一份就清掉
  if (Object.keys(c.input).some(k => countItem(...matOf(k)) < c.input[k])) c.input = {};
  UI.refresh(); return ok;
}

/* ---------- 硝皮（舊版 route_leather.js TAN：獸皮 ×3 → 熟皮 ×1，1 小時、疲累 +3、製皮熟練 +4，不收錢）在皮匠鋪的鞣皮桶 ---------- */
const TAN = { n: 3, hours: 1, fat: 3, xp: 4 };
function tanWhy() { const w = craftStation({ sk: 'pi', place: 'hy_leather' }).why; return w || (countItem('hide') < TAN.n ? `獸皮不夠（${countItem('hide')}/${TAN.n}）` : ''); }
function craftTan() {
  if (S.over || S.arrest) return false;
  const why = tanWhy(); if (why) { log(why + '。', 'bad'); return false; }
  if (dangerNear()) { log('附近有敵人，沒辦法做。', 'bad'); return false; }
  takeItems('hide', TAN.n); passTime(TAN.hours * 60, { fat: TAN.fat / TAN.hours }); if (S.over) return false;
  addItem('leather_t', 1); gainProf('zhipi', TAN.xp); log('硝了三張獸皮，得熟皮 ×1。', 'good'); UI.refresh(); return true;
}
function tanPrompt() {
  UI.choice('鞣皮桶', `桶裡泡著皮子，味道衝得很。三張獸皮硝成一張熟皮，皮架上才用得到。${tanWhy() ? '\n（' + tanWhy() + '）' : ''}`,
    [[`硝皮：獸皮 ${countItem('hide')}/${TAN.n} → 熟皮（${TAN.hours} 小時・疲累 +${TAN.fat}）`, () => { craftTan(); if (!tanWhy()) tanPrompt(); }], ['離開']]);
}
// 戰外點符：製符 10 起、還不會這張符譜＝臨摹學會（符紙不消耗、花半小時；舊版 magic.js copyFu）。回 true＝處理掉了
function fuCopy(id) {
  const T = CK.fu, R = T.recipes.find(x => x.out === id); if (!R || learned().includes(R.id) || dangerNear()) return false;
  if (profLv('zhifu') < T.N.copyLv) { log(`${ITEMS[id].n}要在戰鬥中用；製符 ${T.N.copyLv} 起才能照著臨摹符譜。`); return true; }
  passTime(T.N.copyH * 60, { fat: 2 }); if (S.over) return true;
  learned().push(R.id); gainProf('zhifu', T.N.xp.learn / 2); log(`你照著${ITEMS[id].n}臨摹了一張，記下符譜「${R.name}」。`, 'good'); UI.refresh(); return true;
}

/* ---------- 入口：撞到鐵砧、鐵鋪的爐、客棧的爐、藥鋪的桌子（藥鋪沒有藥爐物件，桌上當藥爐）、皮架、鞣皮桶、窯神廟的香案 ---------- */
function craftObj(x, y, o) {
  const z = ZN[K(x, y)];
  if (o === O.VAT && z === BIDX.hy_leather) { tanPrompt(); return true; }
  if (o === O.ALTAR && z === BIDX.hy_shrine) {
    UI.choice('香案', '香案上供著窯神，案角擺著筆墨與黃紙。借案畫符，香油錢 2 兩。', [['祈禱', altarPray], ['借香案畫符', () => craftPanel('fu', 'hy_shrine')], ['離開']]);
    return true;
  }
  const sk = craftSkAt(x, y, o);
  if (!sk) return false;
  craftPanel(sk, BLD[z].id); return true;
}
// 這一格是哪種製作的工作台（鐵砧、爐、藥鋪的桌子、皮架）；hint.js 也用
function craftSkAt(x, y, o) {
  const z = ZN[K(x, y)];
  const smith = z === BIDX.hy_smith || z === BIDX.dy_smith;   // 渡陰關的軍械坊也能打造（V2-CA）
  return o === O.ANVIL && smith ? 'duan' : o === O.FURNACE ? (smith ? 'duan' : z === BIDX.hy_inn || z === BIDX.dy_inn ? 'peng' : null) : o === O.TABLE && z === BIDX.hy_apoth ? 'yao' : o === O.HIDERACK && z === BIDX.hy_leather ? 'pi' : null;
}
