'use strict';
/* V2-R 打造、煉藥、烹食：規則。資料讀舊版 craft_data.js（煉藥 yao）、craft_cook.js（烹食 peng）、craft_forge.js（打造 duan）的技能表，
 * 算法照舊版 js/craft.js 的 compute（加總 → 引子帶的性 → 相剋 → 工法 → 靈 → 主性副性強度）、misses／matches（圖譜比對）、brew（煉壞、熟練、悟出）重寫精簡版。
 * 成品收斂：舊版每一份都是帶 m 欄位的不同實例；第二版背包格子只有 {id, n, st}，所以
 *   照圖譜 → 圖譜的成品物品（有舊物品就用舊的，沒有的用圖譜 id 當物品 id，同 hand.js 的 r_mh）；
 *   自由配 → 少數通用成品（無名傷藥、無名醒神湯、無名補湯、雜燴），其他一律藥渣；
 *   打造 → 店售同款（礦性加成、無名兵器不做；詞綴在 affix.js）。
 * 品級（V2-AA）：材料照品級乘點數（舊版 GRADES.mult），成品品級照舊版 rollGrade（強度的 tierGrade、器具變異與稀有材料升一級、方子保底）；
 *   藥、食物的效果在 items.js itemOf 乘 gradeFx，裝備只影響價錢。c.input 的鍵：基本品級寫物品代號，其他品級寫「代號:品級」（matKey）。 */
const CK = SHL_CRAFT_DATA.SKILLS;
// 詞綴在 affix.js（afCraft），名器、款在 skx_wi.js
// shortcut: 傳奇材料多一種性（legendExtra）、古方必出傳奇不做，古方本來就不開放
// V2-JD：煉藥的隱藏藥性、嚐一口、請教、方向提示、炸爐、安神；烹食的醃（隔日到醃缸取，缸在 jianwen.js）
// V2-LC：湯三日會壞——成品那一疊記壞的那天 rx（soupRot），壞了變藥渣（jianwen.js）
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
  r_ck_zhi: { n: '赤芝燉', t: 'food', v: 15, w: 1, sat: 15, heal: 20, ic: 'cf_ck_tang_bu' },
  // V2-JD 安神（舊版 craft_data.js effects.anshen：每點侵蝕 −0.5、下一次睡眠疲累回復 +4%，上限 50%）；點數照典型配法 × 自由配八成／照方子 1.25
  cf_an: { n: '無名安神湯', t: 'potion', v: 4, w: 1, anshen: 3, ic: 'cf_wan_anshen', desc: '自己亂配的安神湯，沒有名字。' },
  pill_ning: { n: '凝神丸', t: 'potion', v: 12, w: 1, anshen: 6, ic: 'cf_wan_anshen', desc: '安神的丸子。' },
  // 醃菜（舊版 craft_cook.js ck_yan）：舊版效果照料的性，第二版收成固定的一份吃食
  food_yan: { n: '醃菜', t: 'food', v: 3, w: 1, sat: 20, ic: 'food_yan', desc: '醃好的吃食，放得久。' }
});
// 舊版物品的解毒、寒意（items.js 只轉了飽食、生命、疲累）
for (const [id, I] of Object.entries(SHL_DATA.ITEMS)) { const u = I.use || {}; if (!ITEMS[id]) continue; if (u.cure) ITEMS[id].cure = 1; if (u.cold) ITEMS[id].cold = u.cold; }
// useItem 呼叫：解毒、寒意
function craftUse(I, fx) {
  if (I.cure) { fx.push(P.poison > 0 ? '毒解了' : '解毒'); P.poison = 0; }
  if (I.corrupt) { corruptAdd(I.corrupt); fx.push('侵蝕 ' + (I.corrupt > 0 ? '+' : '−') + Math.abs(I.corrupt)); }   // 鎮煞丹（mist.js）
  if (I.cold) { P.cold = clamp((P.cold || 0) + I.cold, 0, 100); fx.push('寒意 ' + (I.cold > 0 ? '+' : '−') + Math.abs(I.cold)); }
  if (I.anshen) { const a = P.restUp || 0; P.restUp = Math.min(AN.cap, a + I.anshen * AN.rest); corruptAdd(-I.anshen * AN.cor); fx.push(`下次睡眠疲累回復 +${P.restUp}%`); }
}
const AN = { rest: 4, cor: 0.5, cap: 50 };   // 舊版 effects.anshen（self.rest、corrupt）與 rest 上限

/* ---------- 器具：哪裡能做、用哪個器具（數值讀技能表的 stations） ---------- */
// place：'fire'（營火）或店的代號。煉藥在營火要行腳藥爐；烹食在營火烤、燻，煮要行腳鍋；客棧的灶不醃
// V2-V：製符（craft_fu.js）在窯神廟的符案（香案代替，廟裡沒有符案物件）或隨身的符筆匣（place 'pack'）；皮件（craft_leather.js）在皮匠鋪的皮架
const PLACE_ST = { yao: { fire: 'stove', hy_apoth: 'apoth' }, peng: { fire: 'fire', hy_inn: 'inn', dy_inn: 'inn' }, duan: { hy_smith: 'forge', dy_smith: 'forge' }, fu: { hy_shrine: 'fuan', pack: 'fubi' }, pi: { hy_leather: 'rack' } };
const ST_WORD = { yao: '的藥爐', peng: '的灶', duan: '的鐵砧', pi: '的皮架' };
// shortcut: 粗鍛百鍛只差品級、生鞣只差品級（熟鞣的隔日取也不做，當下就取），這一批不做
const NO_METHOD = { duan: ['cu', 'bai'], pi: ['sheng'] };   // 醃（V2-JD）開了：客棧的灶才有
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
  if (c.sk === 'yao' && yaoBroken(c)) st.why = st.why || (c.place === 'fire' ? '行腳藥爐炸壞了，要到藥鋪修（' + YAO_N().repairPack + ' 兩）' : `${st.name}炸壞了，要賠給店家 ${YAO_N().repairBld} 兩才能再用`);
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
// seen：只算認得出來的藥性（煉藥的預覽；V2-JD）
function craftCompute(sk, input, lead, method, seen) {
  const T = CK[sk], pts = {}; let count = 0, rareMats = 0, legendMat = false;
  for (const [k, n] of Object.entries(input)) {
    if (!n) continue; const [id, q] = matOf(k), gm = SHL_CRAFT_DATA.GRADES[q].mult; count += n;
    if (gIdx(q) >= 2) rareMats += n; if (q === 'legend') legendMat = true;
    for (const [p, v] of T.mats[id] || []) if (!seen || sk !== 'yao' || propsKnown(id).includes(p)) pts[p] = (pts[p] || 0) + v * n * gm;
  }
  const raw = Object.assign({}, pts);   // 炸爐看的是相剋之前的點數（舊版 res.raw）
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
  return { pts, raw, main, subs, count, core, rareMats, legendMat, tier: main ? craftTier(T, pts[main]) : null, lead, method };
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
  else if (R.anyOf && R.anyOf.some(g => !g.some(k => input[k] > 0))) out.push('items');   // 每一組至少一樣（魚湯：魚＋蔥或薑；cook.js）
  const L = leadsOf(R); if (L && !L.includes(res.lead)) out.push('lead');
  if (R.method && R.method !== res.method) out.push('method');
  if (R.jun && !input[R.jun]) out.push('jun');
  return out;
}

/* ---------- 圖譜：會哪些、能學哪些 ---------- */
// 第二版做得出來的圖譜：古方古樣、打造的秘樣不做；要有成品物品（軟筋散、斷腸散的物品在 tools.js，撒敵用）
const craftOut = (sk, R) => R.out || R.base || R.outItem || (ITEMS[R.id] ? R.id : null);
const craftRecipes = (sk) => CK[sk].recipes.filter(R => (R.grade !== 'gu' || R.id === 'r_gu_zhen' || (P && learned().includes(R.id))) && !(sk === 'duan' && R.grade === 'mi') && ITEMS[craftOut(sk, R)]);   // 歸途符的 scroll_back 第二版還沒有物品，先不出現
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
  const cost = R.src.teach.cost; if (P.gold < cost) { log('銀兩不夠。', 'bad'); return false; }
  P.gold -= cost; if (SHOPS[c.place]) S.cash[c.place] = shopCash(c.place) + cost; learned().push(R.id); gainProf(CK[c.sk].prof, CK[c.sk].N.xp.learn / 2);
  log(`學會了${CK[c.sk].recipeGrades[R.grade].name}「${R.name}」（${cost} 兩）。`, 'good'); UI.refresh(); return true;
}
// anyOf 的方子：每一組挑身上有的那一樣（都沒有就第一樣）
const recMats = (R) => (R.anyOf ? Object.assign({}, R.mats, Object.fromEntries(R.anyOf.map(g => [g.find(k => countItem(k)) || g[0], 1]))) : R.mats);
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
function freeOut(sk, res, method) {
  if (sk === 'peng') return res.count ? (method === 'yan' ? 'food_yan' : 'cf_food') : null;
  if (sk === 'fu') return res.count ? 'fu_fei' : null;   // 對不上符譜就是一張廢符（舊版）
  return { zhixue: 'cf_hp', shengji: 'cf_hp', tishen: 'cf_ft', liang: 'cf_ft', bu: 'cf_bu', anshen: 'cf_an' }[res.main] || 'dregs';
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
    const spec = (x) => (x.subs || []).length + !!x.method + !!x.props + (x.items || x.anyOf ? 2 : 0);   // 指定了料的方子（烤番薯）比只看味性的（烤肉乾糧）優先
    const hit = recs.filter(x => !craftMisses(c.sk, x, res, c.input).length).sort((a, b) => spec(b) - spec(a));
    R = hit.find(x => craftKnown(c.sk, x)) || null;
    const sp = hit.find(x => (x.items || x.anyOf) && !craftKnown(c.sk, x) && x.src && x.src.learn !== false);
    if (sp && (!R || spec(sp) > spec(R))) { learn = sp; R = sp; }
    else if (!R) { learn = hit.find(x => x.src && x.src.learn !== false) || null; R = learn; }
  }
  if (!craftMethods(c).includes(c.method)) why.push(`${st.name}不能${T.methods[c.method].name}`);
  const out = R ? craftOut(c.sk, R) : res.count ? freeOut(c.sk, res, c.method) : null;
  const M = T.methods[c.method] || {}, hours = M.hours != null ? M.hours : N.hours, fat = M.fat != null ? M.fat : N.fat;
  // 煉壞（舊版）：(件數 − ruinBase) × ruinPer − 熟練 × ruinLv；照圖譜減半；油淬火減半
  const pRuin = Math.max(0, (res.count - N.ruinBase) * N.ruinPer - profLv(T.prof) * N.ruinLv) * (R ? 0.5 : 1) * ((T.leads[c.lead] || {}).ruinMul || 1) * guildRuin(c);
  // 煉壞的成品：照圖譜 → 同主性的無名成品；自由配 → 藥渣；烹食 → 雜燴；打造 → 打廢（舊版是數值少三成，第二版成品沒有數值欄位）
  const bad = T.pickRecipe ? null : c.sk === 'peng' ? freeOut('peng', { count: 1 }, c.method) : c.sk === 'fu' ? 'fu_fei' : R ? freeOut('yao', { main: R.main }) : 'dregs';
  // 一次幾份：打造看 yield、製符看 n；製符 25 起一爐多 1 張（舊版 moreLv）
  // 製符 50 起強度 +1 檔：改成品級往上一檔（skx_wi.js 的 craftOdds）
  const n = R ? (R.yield || R.n || 1) + (c.sk === 'fu' && perk('zhifu', T.N.moreLv) ? 1 : 0) : M.yield || 1;   // 醃一次三份（舊版 yield）
  // V2-JD 隱藏藥性：預覽只算認得的性；放的料有沒認出的性、又不是照會的方子原樣配，成品就說不準（hid）
  const seen = c.sk === 'yao' ? craftCompute(c.sk, c.input, c.lead, c.method, true) : res;
  const canon = R && craftKnown(c.sk, R) && !pl0Diff(recMats(R), inputIds(c.input));
  const hid = c.sk === 'yao' && !canon && Object.keys(inputIds(c.input)).some(id => propsHidden(id) > 0);
  return { st, res, R, learn, out, n, bad, pOk: Math.min(1, 1 - pRuin), hours, fat, fee: st.fee || 0, why, odds: craftOdds(c, st, res, R, out), seen, hid, hot: yaoHot(c.sk, res), hotSeen: yaoHot(c.sk, seen) };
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
const craftOdds0 = craftOdds;   // 沒包過的（只看方子與器具，不看人）：tune_eco.js 載入時算平均品級用
const rollOdds = (o) => { let u = rnd(); for (const g in o) if ((u -= o[g]) < 0) return g; return Object.keys(o).pop(); };
const oddsText = (o) => GRADE_ORDER.filter(g => o[g]).map(g => `${gradeName(g)} ${Math.round(o[g] * 100)}%`).join('・');

/* ---------- 做 ---------- */
// 小遊戲那一檔（minigame.js MGAME_CUR）寫進結果那一句：看得出手感動了成色
const MG_AFTER = { 好: '得心應手，品級較好。', 差: '手忙腳亂，品級較差。' };
function craftMake(c) {
  if (S.over || S.arrest) return false;
  const T = CK[c.sk], N = T.N, pl = craftPlan(c);
  if (pl.why.length) { log(pl.why[0] + '。', 'bad'); return false; }
  if (c.sk === 'yao') knowOf();
  if (dangerNear()) { log('附近有敵人，沒辦法做。', 'bad'); return false; }
  if (pl.fee) { if (P.gold < pl.fee) { log(`銀兩不夠（要 ${pl.fee} 兩）。`, 'bad'); return false; } P.gold -= pl.fee; if (SHOPS[c.place]) S.cash[c.place] = shopCash(c.place) + pl.fee; }
  // 熟練的領悟（舊版 perks）：煉藥 25 省一份料、50 雙產；烹食 25 雙產
  const pk = N.perks || {}, sv = Object.keys(c.input).find(k => c.input[k] > 1);
  const saved = pk.save && perk(T.prof, pk.save.lv) && sv && rnd() < pk.save.p, dbl = pk.dbl && perk(T.prof, pk.dbl.lv) && rnd() < pk.dbl.p;
  for (const k in c.input) { const [id, q] = matOf(k); takeItems(id, c.input[k] - (saved && k === sv ? 1 : 0), q); }
  const L = T.leads[c.lead]; if (L && L.item) takeItems(L.item, 1);
  if (!P.prof[T.prof]) P.prof[T.prof] = { lv: 0, xp: 0 };
  passTime(pl.hours * 60, { fat: pl.fat / pl.hours });
  if (S.over) return false;
  if (pl.hot && (window.CRAFT_BLAST !== undefined ? window.CRAFT_BLAST : rnd() < T.volatile.p)) return yaoBlast(c);   // 測試鉤 CRAFT_BLAST：true 必炸、false 不炸   // 炸爐（舊版 3.4）：毒、化毒都 ≥6 且差 ≤2，五成
  const ok = rnd() < pl.pOk, out = ok ? pl.out : pl.bad, n = pl.n * (dbl ? 2 : 1);
  if (pl.learn) learned().push(pl.learn.id);
  const q = ok ? rollOdds(pl.odds) : 'white';
  if (out && c.method === 'yan') jwPickle(c.place, out, n, q);   // 醃：放進醃缸，隔日才取（jianwen.js）
  else if (out) { const af = afCraft(c.sk, out, q, pl.res), rot = soupRot(c, pl.R, out); addItem(out, n, 0, q, typeof workSign === 'function' ? workSign(c, out) : 0, rot ? Object.assign({}, af, rot) : af); guildMade(out, n); }   // 落款（guild_work.js）；兵甲的詞綴（affix.js）
  gainProf(T.prof, pl.learn ? N.xp.learn : N.xp.brew);
  if (pl.learn) log(T.S.learn.replace('{name}', pl.learn.name), 'good');
  if (c.method === 'yan') log(`醃上了${ITEMS[out].n} ×${n}（第 ${day() + T.methods.yan.delay} 日起到${pl.st.name}旁的醃缸取）。`, 'good');
  else if (!ok) log(T.S.ruin + (out ? `只做成了${ITEMS[out].n}。` : '材料打廢了。') + (MGAME_CUR === '差' ? '手忙腳亂。' : ''), 'bad');
  else log(`${{ 打: '打成', 畫: '畫成' }[T.verb] || '做成'}${itemName({ id: out, q })}${n > 1 ? ' ×' + n : ''}${saved ? '（省下 1 份材料）' : ''}。${MG_AFTER[MGAME_CUR] || ''}`, pl.R ? 'good' : '');
  if (c.sk === 'yao') { yaoLearnActed(c, pl.res); if (!pl.R) { const h = yaoHint(pl.res, c.input); if (h) log(h); } }
  // 剩下的料不夠再做一份就清掉
  if (Object.keys(c.input).some(k => countItem(...matOf(k)) < c.input[k])) c.input = {};
  UI.refresh(); return ok;
}

/* ---------- V2-JD 煉藥補完：隱藏藥性、嚐一口、請教、方向提示、炸爐（規則照舊版 js/craft.js 83–91、550–561、626–690；數字讀 craft_data.js yao.N） ---------- */
const YAO_N = () => CK.yao.N;
// P.know：材料 → 認出的性（第一種一看就知道，不記）。舊存檔沒有這欄：有煉藥熟練的，把會的方子用到的料當作都認得
function knowOf() {
  if (!P.know) { P.know = {}; const y = P.prof.yao; if (y && (y.lv || y.xp)) for (const R of CK.yao.recipes) if (craftKnown('yao', R)) for (const k in R.mats) P.know[k] = (CK.yao.mats[k] || []).map(x => x[0]); }
  return P.know;
}
const yaoProps = (id) => (CK.yao.mats[id] || []).map(x => x[0]);
const propsKnown = (id) => { const kn = knowOf()[id] || []; return yaoProps(id).filter((p, i) => !i || kn.includes(p)); };
const propsHidden = (id) => yaoProps(id).length - propsKnown(id).length;
function propLearn(id, p) { if (!yaoProps(id).includes(p) || propsKnown(id).includes(p)) return false; (knowOf()[id] || (P.know[id] = [])).push(p); return true; }
const propNext = (id) => yaoProps(id).find(p => !propsKnown(id).includes(p));
// 兩份配方的料（物品代號 → 件數）不一樣
const pl0Diff = (a, b) => Object.keys(Object.assign({}, a, b)).some(k => (a[k] || 0) !== (b[k] || 0));
// 炸爐的條件（舊版 volatile）：相剋之前的點數
const yaoHot = (sk, res) => { const V = CK[sk].volatile; return !!V && V.pairs.some(([a, b]) => (res.raw[a] || 0) >= V.hi && (res.raw[b] || 0) >= V.hi && Math.abs((res.raw[a] || 0) - (res.raw[b] || 0)) <= V.lo); };
// 煉過：這一爐真的起作用的性（主性、副性、推了一把的靈）記到放進去的料上
function yaoLearnActed(c, res) {
  const acted = [res.main].concat(res.subs).filter(Boolean); if ((res.pts.ling || 0) > 0) acted.push('ling');
  const got = [];
  for (const id in inputIds(c.input)) for (const p of acted) if (propLearn(id, p)) got.push(ITEMS[id].n + '的' + CK.yao.props[p].name);
  if (got.length) log('記下了：' + got.join('、') + '。');
}
// 方向提示（舊版 hint）：沒學過的方子主性對了、只差一項；熟練 20 起說差在哪一類、50 起說出名字與差什麼
function yaoHint(res, input) {
  const T = CK.yao, lv = profLv(T.prof), [l1, l2] = T.N.hintLv;
  for (const R of T.recipes) {
    if (R.grade === 'gu' || craftKnown('yao', R) || res.main !== R.main || (R.src && R.src.learn === false)) continue;
    const ms = craftMisses('yao', R, res, input); if (ms.length !== 1) continue;
    const part = T.S.part[ms[0]] || '', L = leadsOf(R);
    if (lv < l1) return T.S.hint0;
    if (lv < l2) return T.S.hint1.replace('{part}', part);
    const det = ms[0] === 'items' ? '要有' + Object.keys(R.items).map(k => ITEMS[k].n).join('、') : ms[0] === 'props' ? Object.keys(R.props).map(p => T.props[p].name + ' ≥' + R.props[p]).join('、')
      : ms[0] === 'lead' ? '該用' + L.map(id => T.leads[id].name).join('或') : ms[0] === 'method' ? '該用' + T.methods[R.method].name : ms[0] === 'subs' ? '要帶' + R.subs.map(p => T.props[p].name).join('、')
      : ms[0] === 'min' ? T.props[R.main].name + '要 ' + R.min + ' 點以上' : ms[0] === 'jun' ? '要有' + ITEMS[R.jun].n : ms[0] === 'count' ? '料要 ' + R.minCount + ' 件以上' : '';
    return T.S.hint2.replace('{name}', R.name).replace('{part}', part).replace('{detail}', det);
  }
  return '';
}
// 嚐一口（舊版 taste）：耗 1 件，認出一種沒認出的性，熟練 +1；嚐到毒生命 −5、迷昏睡 1 小時、煞侵蝕 +2
function craftTaste(id) {
  if (S.over || S.arrest) return false;
  if (!CK.yao.mats[id] || !countItem(id)) { log('身上沒有' + (ITEMS[id] ? ITEMS[id].n : id) + '。', 'bad'); return false; }
  const p = propNext(id); if (!p) { log(ITEMS[id].n + '再嚐也嚐不出新東西了。'); return false; }
  const q = GRADE_ORDER.find(g => countItem(id, g) > 0); takeItems(id, 1, q); propLearn(id, p); gainProf('yao', YAO_N().xp.taste);
  const T = CK.yao, C = T.N.taste; log(`你嚐了一口${ITEMS[id].n}：有${T.props[p].name}的${T.propWord}。`, 'good');
  if (C.hp[p]) { P.hp -= C.hp[p]; UI.float(P.x, P.y, '-' + C.hp[p], '#ff7a6b'); log(`舌頭一麻，生命 −${C.hp[p]}。`, 'bad'); if (P.hp <= 0) { playerDie('亂嚐' + ITEMS[id].n); return true; } }
  if (C.corrupt[p]) corruptAdd(C.corrupt[p], '一股腥甜往上衝');
  if (C.sleepH[p]) { log('一陣昏沉，你打了個盹。', 'bad'); passTime(C.sleepH[p] * 60, { sleep: 1 }); }
  UI.refresh(); return true;
}
// 請教（舊版 teach）：有藥爐的店，付 3 兩，店裡的人說出背包裡一樣料的一種沒認出的性
function craftTeach(c) {
  const st = craftStation(c); if (c.sk !== 'yao' || !SHOPS[c.place] || st.why) { log(st.why || '要在有藥爐的店裡才能請教。', 'bad'); return false; }
  const m = Object.keys(CK.yao.mats).find(id => countItem(id) > 0 && propsHidden(id) > 0);
  if (!m) { log('身上的材料，你都認得了。'); return false; }
  const cost = YAO_N().teachCost; if (P.gold < cost) { log('銀兩不夠。', 'bad'); return false; }
  P.gold -= cost; S.cash[c.place] = shopCash(c.place) + cost; const p = propNext(m); propLearn(m, p);
  log(`${Object.values(DEF).find(d => d.shop === c.place).n}看了看你的${ITEMS[m].n}：「這東西還帶${CK.yao.props[p].name}。」（${cost} 兩）`, 'good'); UI.refresh(); return true;
}
// 湯三日會壞（舊版 craft.js：形態有 expire——煉藥用水當引子、烹食用煮——方子不是 keep、引子不是鹽）：回 { rx 第幾日過了就壞 }
function soupRot(c, R, out) {
  const T = CK[c.sk], L = (T.leads || {})[c.lead] || {}, M = (T.methods || {})[c.method] || {}, F = T.forms && T.forms[M.form || L.form];
  if (!out || out === 'dregs' || !F || !F.expire || (R && R.keep) || L.keep) return null;
  return { rx: day() + F.expire };
}
// 炸爐：材料已經扣了，什麼都不出；受傷 8、熟練 +2；爐壞了（店裡的爐賠 10 兩、行腳藥爐到藥鋪修 15 兩）
const yaoKey = (c) => (c.place === 'fire' ? 'stove' : c.place);
const yaoBroken = (c) => !!(S.jw && S.jw.broken && S.jw.broken[yaoKey(c)]);
function yaoBlast(c) {
  const N = YAO_N(), st = craftStation(c); (S.jw || (S.jw = {})); (S.jw.broken || (S.jw.broken = {}))[yaoKey(c)] = 1;
  gainProf('yao', N.xp.blast); c.input = {};
  log(CK.yao.S.blast + `材料全毀，受傷 ${N.blastHp}，${c.place === 'fire' ? '行腳藥爐要到藥鋪修（' + N.repairPack : st.name + '要賠給店家（' + N.repairBld} 兩）。`, 'bad');
  if (typeof jwBoom === 'function') jwBoom(c);   // 閃光、黑煙、爐子變成壞的樣子（jianwen.js）
  P.hp -= N.blastHp; UI.float(P.x, P.y, '-' + N.blastHp, '#ff7a6b'); if (P.hp <= 0) playerDie('炸開的藥爐');
  UI.refresh(); return false;
}
// 修爐：在店裡的爐前賠錢；行腳藥爐帶到藥鋪的爐前修。回 [{ key, name, cost }]
function yaoRepairs(c) {
  const b = (S.jw && S.jw.broken) || {}, N = YAO_N(), out = [];
  if (c.sk !== 'yao' || !SHOPS[c.place]) return out;
  if (b[c.place]) out.push({ key: c.place, name: '賠' + SHOPS[c.place].n + '的藥爐', cost: N.repairBld });
  if (b.stove && countItem('stove')) out.push({ key: 'stove', name: '修行腳藥爐', cost: N.repairPack });
  return out;
}
function yaoRepair(c, key) {
  const r = yaoRepairs(c).find(x => x.key === key); if (!r) return false;
  if (P.gold < r.cost) { log('銀兩不夠。', 'bad'); return false; }
  P.gold -= r.cost; S.cash[c.place] = shopCash(c.place) + r.cost; delete S.jw.broken[key];
  log(`${r.name}（${r.cost} 兩）。爐子又能用了。`, 'good'); UI.refresh(); return true;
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
  if (!perk('zhifu', T.N.copyLv)) { log(`${ITEMS[id].n}要在戰鬥中用；製符 ${T.N.copyLv} 起才能照著臨摹符譜。`); return true; }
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
