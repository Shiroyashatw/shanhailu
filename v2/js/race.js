'use strict';
/* V2-8I 種族：核心（docs/specs/batch48/b48_8I.md）。七族的長短處、開新局選族、本族的地方買賣優待、初見外族多一句。畫在 8J。第八族毛民與鎮民分族（race_folk.js）是 8O。
 * P.race（沒有＝人族，舊存檔照讀）；P.look.race 同步（plook.js 帶進 look）。換族一律走 xiSet(代號)。
 * raceOf(x)：玩家、NPC、look 都能丟，沒寫就是 'human'。NPC 讀實體自己的 race、DEF 的 race、DEF 的 look.race。
 * raceMod(x, 鍵)：那一族這一項的數字（XI_ONE 沒列的是加法，沒有就 0）。孩子一律回中性的值：種族對孩子只是樣子。
 * 效果只接在玩家身上，一律包一層。kou 是選族時直接加在 P.attr.kou 上，不在這裡乘。 */
const XI_ONE = { xp: 1, hp: 1, buy: 1, sell: 1, carry: 1, melee: 1, food: 1, cold: 1, heat: 1, fat: 1, fire: 1, ice: 1, pace: 1, wet: 1, dry: 1, burn: 1, camp: 1, chillp: 1, mtime: 1, mspd: 1, ruin: 1 };
// home：主要住的地方；at：算本族地方的圖；pro／con：卡上各一行；tip：角色面板的詳細；m：數字；on：受影響時說的一句
const RACES = {
  human: { n: '人族', home: '海內：灰窯原、渡陰關、四座鎮城', at: [], say: '海內到處都是人。沒有天生的本事，什麼都從頭學，也什麼都學得快。',
    pro: '本事經驗多一成；到哪都不生分', con: '沒有天生的本事', tip: ['熟練的經驗 +10%', '外族的人頭一回跟你說話，好感 +5'], m: { xp: 1.1, meet: 5 } },
  fox: { n: '青丘狐民', home: '南山・青丘', at: ['qingqiu'], say: '耳朵尖，尾巴蓬。話到了嘴邊會轉個彎，誰聽了都順耳。',
    pro: '會說話；夜裡看得遠', con: '身子薄，生命少一成', tip: ['口才 +3，買價 −3%、賣價 +3%', '夜裡在外頭看遠 2 格', '生命上限 −10%'], m: { kou: 3, buy: 0.97, sell: 1.03, sight: 2, hp: 0.9 } },
  kuafu: { n: '夸父遺民', home: '北山・寒原', at: ['danhu', 'hanyuan'], say: '比旁人高一頭。祖上追過太陽，剩下的人都搬到冷的地方去了。',
    pro: '力氣大、揹得多；耐寒', con: '吃得多；怕熱', tip: ['負重 +30%、近戰傷害 +15%', '寒意只長一半', '飽食掉得快三成；夏天白天、火山地累得快三成，炎州的熱長得快四成'],
    m: { carry: 1.3, melee: 1.15, cold: 0.5, food: 1.3, heat: 1.4, fat: 1.3 }, on: '天太熱，你渾身冒汗，精神掉得快。' },
  baimin: { n: '白民', home: '西山', at: ['xishan', 'xikou', 'xibei'], say: '生來一頭白髮。跟獸說的話比跟人說的多，獸也聽得進去。',
    pro: '懂獸：好馴服、騎得快；帶著套索', con: '不會殺價，買東西貴', tip: ['開局帶一條套索、三把黃豆', '馴服時多容錯 1 次', '坐騎快一成，被打到少摔 8%', '買價 +6%'], m: { tame: 1, mtime: 0.9, mspd: 1.1, mfall: -0.08, buy: 1.06 } },
  yanhuo: { n: '厭火人', home: '南山・火山一帶', at: ['yanzhou'], say: '膚色像赤銅，頭髮像火苗。住在火山腳下，灰裡走慣了。',
    pro: '不怕火；剛發冷時沒事', con: '怕冷怕濕；冰傷重', tip: ['不會著火，火傷只剩四成；炎州的熱也只長四成', '寒意沒到「寒顫」都不礙事', '雨雪天、冬天累得快三成，寒意長得快四成', '挨冰的傷害 +25%，發冷、凍住更久'],
    m: { fire: 0.4, burn: 0, heat: 0.4, fat: 1.3, cold: 1.4, ice: 1.25 }, on: '又冷又濕，身上的火氣壓不住，精神掉得快。' },
  yumin: { n: '羽民', home: '海內東南・羽民國（客商常在黑水渡）', at: ['heishui'], say: '背上一對小翅膀，飛不起來，可是落地從來沒有聲音。',
    pro: '走得快、閃得開；摔不傷', con: '力小；翅膀濕了慢一點，戴斗笠、撐傘就沒事', tip: ['走路快一成，閃避 +6%', '陷阱、墜橋、摔馬都不傷', '負重 −25%；身上濕的時候慢一成二，戴著蓑衣斗笠或撐傘不慢'],
    m: { pace: 1.1, dodge: 0.06, light: 1, carry: 0.75, wet: 0.875 }, on: '翅膀濕了，走不快。戴頂斗笠或撐把傘就好。' },
  qigong: { n: '奇肱人', home: '海外・奇肱國', at: ['qigong'], say: '一臂三目，另一隻手是自己做的。看東西先看縫，再看榫。',
    pro: '手巧；看得出陷阱；帶著機關夾', con: '雙手兵器與弓不順手', tip: ['開局帶一副機關夾，下在腳邊能夾住東西', '製作失手少一半，多一成五機會高一級', '察覺陷阱 +25%，認得暗門的記號', '雙手兵器與弓：命中 −15%'], m: { ruin: 0.5, grade: 0.15, trap: 0.25, two: -0.15 } },
  maomin: { n: '毛民', home: '東山・山林', at: ['miaoqun', 'fusang'], say: '臉邊一圈軟毛，手背上也有。山裡哪棵樹先結果、哪塊石頭底下乾，閉著眼都知道。',
    pro: '採得多；睡野外沒火也睡得好', con: '濕了難乾；著火難滅', tip: ['採藥、挖礦的收成多一成五', '露宿的疲累恢復多兩成，沒生火也不打折；風寒的機會少一半', '身上濕了多五成時間才乾，著火多燒五成時間'], m: { gather: 0.15, camp: 1.2, chillp: 0.5, dry: 1.5, burn: 1.5 }, on: '毛都濕透了，好一會兒才乾得了。' }
};
const XI_IDS = Object.keys(RACES), XI_HOME = [0.95, 1.05];
function raceOf(x) {
  if (!x) return 'human'; const D = x.def && DEF[x.def], r = x.race || (x.look && x.look.race) || (D && (D.race || (D.look && D.look.race)));
  return RACES[r] ? r : 'human';
}
function raceMod(x, k) {
  const v = x && x.k === 'npc' && childIs(x) ? undefined : RACES[raceOf(x)].m[k];
  return v !== undefined ? v : XI_ONE[k] || 0;
}
const xiIs = (id) => !!P && P.race === id;
// 換族：口才照差額加減、樣子同步、生命壓回上限
function xiSet(id) {
  P.attr.kou += (RACES[id].m.kou || 0) - (RACES[P.race || 'human'].m.kou || 0);
  if (id === 'human') delete P.race; else P.race = id;
  if (P.look) { if (P.race) P.look.race = id; else delete P.look.race; }
  P.hp = Math.min(P.hp, maxHp());
}
// 重開一局（死後重來、跳過教學）：種族跟樣子一樣沿用
{ const N0 = newGame; newGame = function () { const R = P && P.race, r = N0.apply(this, arguments); if (R) xiSet(R); return r; }; }

/* ---------- 此刻受不受天候的苦：夸父的熱、厭火的冷濕、羽民的濕翅膀 ---------- */
function xiCond() {
  const r = P.race; if (r === 'yumin' && wjmDry()) return false; if (r === 'yumin' || r === 'maomin') return elHas(P, 'wet');
  if ((r !== 'kuafu' && r !== 'yanhuo') || exposure() === 'indoor') return false;
  if (r === 'kuafu') return mapCold() <= -3 || (SHL_TIME.seasonOf(S.t) === 1 && !isNight() && mapCold() <= 0 && !COLD_HIGH.includes(MAPS[mapId()].region));
  return (SHL_TIME.seasonOf(S.t) === 3 || elRainy()) && campCold() === null;
}
// 一天只說一次
function xiStep() { if (P.race && !P._away && P.xiD !== day() && RACES[P.race].on && xiCond()) { P.xiD = day(); log(RACES[P.race].on, 'bad'); } }
{ const W0 = worldStep; worldStep = function () { W0.apply(this, arguments); if (!S.over) hookRun(xiStep); }; }
// 腳程、疲累、飽食、命中：跟旱年（wx.js）一樣掛在 sickFx 上
{ const F0 = sickFx; sickFx = function () {
  const f = F0(); if (!P || !P.race) return f;
  const c = xiCond(), M = eqItem('main');
  f.foodMult *= raceMod(P, 'food'); f.pace *= raceMod(P, 'pace') * (c ? raceMod(P, 'wet') : 1); if (c) f.fatMult *= raceMod(P, 'fat');
  if (M && (M.two || isBow())) f.hit += raceMod(P, 'two');
  return f;
}; }
{ const S0_ = playerSpeed; playerSpeed = function () { const v = S0_(); return xiIs('yumin') ? Math.round(v * raceMod(P, 'pace') * (xiCond() ? raceMod(P, 'wet') : 1) * 10) / 10 : v; }; }

/* ---------- 身子、買賣、本事 ---------- */
{ const F0 = maxHp; maxHp = function () { return Math.round(F0() * raceMod(P, 'hp')); }; }
{ const F0 = carryCap; carryCap = function () { return Math.round(F0() * raceMod(P, 'carry')); }; }
{ const F0 = weaponDmg; weaponDmg = function () { const d = F0(), m = raceMod(P, 'melee'); return m === 1 || isBow() ? d : d.map(v => Math.max(v + 1, Math.round(v * m))); }; }
{ const F0 = dodgeChance; dodgeChance = function () { return F0() + raceMod(P, 'dodge'); }; }
{ const F0 = gainProf; gainProf = function (id, base, dl) { return F0(id, base * raceMod(P, 'xp'), dl); }; }
// 本族的地方：買便宜、賣貴各半成。人族沒有這一份：海內的行情本來就是人族的行情
const xiAtHome = () => RACES[raceOf(P)].at.includes(mapId());
const xiBuy = () => raceMod(P, 'buy') * (xiAtHome() ? XI_HOME[0] : 1), xiSell = () => raceMod(P, 'sell') * (xiAtHome() ? XI_HOME[1] : 1);
PRICE_MULTS.push(xiBuy); SELL_MULTS.push(xiSell);
// 買賣面板上那一行（panel_talk.js）
const xiTradeNote = () => {
  const t = [['買價', xiBuy()], ['賣價', xiSell()]].filter(x => x[1] !== 1).map(x => `${x[0]} ${pct(x[1] - 1)}`).join('、');
  return t && `；${RACES[raceOf(P)].n}${xiAtHome() ? '在自家地方' : ''}：${t}`;
};

/* ---------- 冷熱、火與冰、夜眼 ---------- */
{ const F0 = coldRate; coldRate = function () { const v = F0(); return v > 0 ? v * raceMod(P, 'cold') : v; }; }
{ const F0 = yzuHeatRate; yzuHeatRate = function () { const v = F0(); return v > 0 ? v * raceMod(P, 'heat') : v; }; }
{ const F0 = lightVal; lightVal = function () { const v = F0(); return xiIs('fox') && outdoors() && nightAlpha() > 0.3 ? v + raceMod(P, 'sight') : v; }; }
{ const F0 = elOn; elOn = function (e, st) {
  if (e !== P || !xiIs('yanhuo')) return F0.apply(this, arguments);
  if (st === 'fire' && !elHas(P, 'wet') && !elHas(P, 'chill') && !elHas(P, 'frz')) {
    if (!P.xiF) { P.xiF = 1; log('火舌捲過來，你只覺得暖。厭火人身上點不著。', 'good'); }
    return '';
  }
  const r = F0.apply(this, arguments);
  if (r === 'chill') P.el.chill *= 2; else if (r === 'freeze') P.el.frz++;
  return r;
}; }
{ const F0 = elDmg; elDmg = function (e, d, kind, byN, bp) { return F0(e, e === P && kind === 'fire' ? xiFire(d) : d, kind, byN, bp); }; }
const xiFire = (d) => (xiIs('yanhuo') ? Math.max(1, Math.round(d * raceMod(P, 'fire'))) : d);
// 出手帶火、帶冰的怪打你
let XI_ATK = '';
{ const F0 = foeAct; foeAct = function (e) { XI_ATK = (elFoe(e) || {}).atk; try { return F0(e); } finally { XI_ATK = ''; } }; }
{ const F0 = hurtMult; hurtMult = function () { return F0() * (XI_ATK === 'fire' || XI_ATK === 'ice' ? raceMod(P, XI_ATK) : 1); }; }

/* ---------- 羽民：陷阱、摔落不傷 ---------- */
function xiLight(t) { if (!raceMod(P, 'light')) return false; log(t, 'good'); UI.float(P.x, P.y, '輕輕落下', '#cfe8ff'); UI.stopAuto(); return true; }
{ const F0 = trapSpring; trapSpring = function (kind) { if (xiLight(`你踩中了${TRAPS[kind].name}，翅膀一拍就跳開了，沒傷著。`)) return; return F0.apply(this, arguments); }; }
{ const F0 = mountFall; mountFall = function () {
  if (!raceMod(P, 'light')) return F0(); if (!mountRiding() || !mountOff(1, 1)) return false;
  S.mount.tie = 0; xiLight('你被打下了坐騎，翅膀一張，穩穩落了地。'); gainProf('qima', 2); return true;
}; }

/* ---------- 毛民：採集、露宿、風寒、濕與火的時間 ---------- */
{ const F0 = gatherYield; gatherYield = function (d) {
  const n = F0.apply(this, arguments), r = raceMod(P, 'gather'); if (!r || !d.item || !(n > 0)) return n;
  const m = Math.floor(n * r + rnd()); if (!m) return n;   // 平均多一成五：不滿一份的照機率給
  addItem(d.item, m, 0, gatherGrade(d.item, d.kind === 'herb' ? 'cai' : 'kuang')); log(`山裡長大的手熟，多採到${ITEMS[d.item].n} ×${m}。`, 'good'); return n + m;
}; }
{ const F0 = sleepInfo; sleepInfo = function () { const r = F0.apply(this, arguments); r.rec *= raceMod(P, 'camp'); return r; }; }
{ const F0 = sickCatch; sickCatch = function (id, p, how) { return F0(id, id === 'fenghan' ? p * raceMod(P, 'chillp') : p, how); }; }
{ const F0 = elDryRate; elDryRate = function (e) { return F0(e) / (e === P ? raceMod(P, 'dry') : 1); }; }
{ const F0 = elOn; elOn = function (e, st) {
  const was = e === P && P.el && P.el.fire || 0, wb = e === P && P.el && P.el.burn || 0, r = F0.apply(this, arguments), b = e === P ? raceMod(P, 'burn') : 1;
  // 灼燒（elem2.js）重上一次也回 'burn'：照上的是哪一種分開算，灼燒不可以變成著火
  if (b !== 1 && b > 0 && P.el) {
    if (st === 'burn') { if (r === 'sear' || r === 'burn') P.el.burn = Math.max(wb, Math.round(EL.SEAR.beats * b)); }
    else if (r === 'ignite' || r === 'burn') P.el.fire = Math.max(was, Math.round((P.el.oil ? EL.FIRE.oilBeats : EL.FIRE.beats) * b));
  }
  return r;
}; }

/* ---------- 白民：馴服、坐騎 ---------- */
{ const F0 = zqTame; zqTame = function () { const r = F0.apply(this, arguments); if (raceMod(P, 'tame') && ZQ_T) { ZQ_T.lim += raceMod(P, 'tame'); renderPanel(); } return r; }; }
{ const F0 = mtStat; mtStat = function (n) {
  const v = F0(n); if (!xiIs('baimin')) return v;
  if (n === 'time' || n === 'gap' || n === 'anim') return v * raceMod(P, 'mtime');
  return n === 'spd' ? v * raceMod(P, 'mspd') : n === 'fall' && v ? Math.max(0, v + raceMod(P, 'mfall')) : v;
}; }

/* ---------- 奇肱：製作、陷阱、暗門、雙手兵器 ---------- */
{ const F0 = craftPlan; craftPlan = function (c) { const pl = F0(c); pl.pOk = 1 - (1 - pl.pOk) * raceMod(P, 'ruin'); return pl; }; }
{ const F0 = craftOdds; craftOdds = function (c, st, ...a) { return F0(c, Object.assign({}, st, { mut: (st.mut || 0) + raceMod(P, 'grade') }), ...a); }; }
{ const F0 = trapDetP; trapDetP = function () { return Math.min(TR.detMax, F0() + raceMod(P, 'trap')); }; }
{ const D = ODEF[O.NSB_MARK], U0 = D.use, H0 = D.hint;
  D.use = function () { const st = nsbDS('cu'); if (xiIs('qigong') && !st.know) { st.know = 1; log('你盯著牆縫看了一眼：木板糊的泥，往右推。', 'good'); } return U0.apply(this, arguments); };
  D.hint = function () { const h = H0.apply(this, arguments); if (xiIs('qigong')) h.act = '推暗門'; return h; }; }
{ const F0 = equip; equip = function () {
  const w0 = P.eq.main, r = F0.apply(this, arguments), M = eqItem('main');
  if (r && raceMod(P, 'two') && M && P.eq.main !== w0 && (M.two || isBow())) log('機關手扣不緊，使起來不順：命中 −15%。', 'bad');
  return r;
}; }

/* ---------- 初次見面：不同族的人多說一句、同族的打自己人的招呼（那個人只說一次；孩子不說）。{n} 是你的族名 ---------- */
const XI_MEET = {
  human: ['{n}？這一帶少見。坐，別客氣。', '你是{n}吧？我爺爺說他年輕時見過一位。', '遠地來的？{n}在這裡不多，有不懂的就問。', '多看了你兩眼，別見怪。頭一回跟{n}說話。'],
  fox: ['{n}身上的味道，跟這裡的林子不一樣。', '你不是狐民，話倒是肯好好說。', '{n}呀。別盯著尾巴看，看眼睛。', '外頭來的{n}？茶是熱的，先喝一口。'],
  kuafu: ['{n}？低頭才看得見你。說吧。', '你是{n}。冷不冷？火邊有位子。', '{n}走到這裡來，腳力不差。', '個子小小的{n}，吃過了沒有？'],
  baimin: ['{n}。牲口沒躲你，那就好說。', '你不是白民。沒事，獸看人不看頭髮。', '{n}來西山做什麼？先說清楚，我慢慢聽。', '少跟{n}說話，說錯了別怪。'],
  yanhuo: ['{n}？離火遠一點，你們會疼。', '你是{n}吧，臉上都是汗。陰涼在那邊。', '{n}走得到這裡，膽子不小。', '灰大，{n}記得把口鼻蒙上。'],
  yumin: ['{n}。你走路，好響。', '不是羽民。坐吧，別碰翅膀。', '{n}，遠來。風大，慢走。', '你們{n}，都這麼重嗎？'],
  qigong: ['{n}？兩隻手都是生來的？稀奇。', '你是{n}。別亂碰，差一釐就卡住。', '{n}的眼睛只有兩隻，夠用嗎？', '外地的{n}啊，尺寸說清楚，我就好辦事。'],
  maomin: ['{n}？臉上光光的，冬天不冷嗎？', '你是{n}。山裡路滑，跟著樹根走。', '{n}呀，來得巧，筍剛冒頭。', '頭一回見{n}。手給我看看……真的沒毛。']
};
// 同族：自己人的招呼（也是一個人只說一次；人族到處都是，不另外招呼）
const XI_KIN = {
  fox: ['耳朵一動我就知道，自己人。', '你也是青丘出來的？尾巴別讓人踩著。', '自家人，不繞彎子了，坐。'],
  kuafu: ['自己人！不用低頭說話，舒服。', '你也是寒原下來的？先吃，吃飽再說。', '老遠看見你的肩膀，就知道是自家人。'],
  baimin: ['白頭髮的，自己人。牲口都好？', '西山來的？不用多說，我懂。', '自家人。水在那邊，先讓坐騎喝。'],
  yanhuo: ['火苗髮！自己人，靠過來暖暖。', '你也怕這潮氣吧？來，坐裡面。', '自家人不說冷話。火剛添過。'],
  yumin: ['羽。自己人。', '你走路，沒聲。家裡來的？', '翅膀，乾的？那就好。坐。'],
  qigong: ['三隻眼的，自己人！關節上油了沒？', '你那隻手誰做的？榫頭漂亮。', '自家人，尺寸不用我講兩遍。'],
  maomin: ['這一圈毛！東山出來的，自己人。', '自家人。背上沾了草籽，我幫你撿。', '山裡今年的果子你吃到沒？坐下說。']
};
let XI_HI = '';
{ const G0 = greetLine; greetLine = function (e) {
  const g = G0.apply(this, arguments), a = raceOf(e), b = raceOf(P);
  // 只有動作沒有話的（啞伯、啞姑）不替他開口
  if (!e || e.k !== 'npc' || e.xiM || (a === b && !XI_KIN[a]) || P.wanted || childIs(e) || /^（/.test(g)) return g;
  return (XI_HI = pick(a === b ? XI_KIN[a] : XI_MEET[a]).replace('{n}', RACES[b].n)) + g;
}; }
// 真的說出口了才算（教買賣、了心事的話會蓋掉招呼，那就留到下次）；人族好相處：外族的人好感 +5
{ const F0 = interactPanel; interactPanel = function (e, line) {
  XI_HI = ''; const r = F0.apply(this, arguments);
  if (XI_HI && HEAD && HEAD.e === e && String(HEAD.line).includes(XI_HI)) { e.xiM = 1; e.aff = clamp((e.aff || 0) + raceMod(P, 'meet'), -100, 100); }
  return r;
}; }

/* ---------- 看得到：選族的卡、角色面板 ---------- */
const xiLook = (id) => Object.assign({}, PLOOK, id === 'human' ? {} : { race: id });
// 角色面板左欄（panel_char.js）
function xiCharHTML() {
  const R = RACES[raceOf(P)];
  return `<div class="sec">種族</div><div class="xi-me"${chTip(`<b>${R.n}</b>\n主要住在${R.home}\n${R.tip.join('\n')}`)}><img src="${bustURL(plook(), 'calm', 1)}" alt=""><b>${R.n}</b><span class="up">${R.pro}</span><span class="dn">${R.con}</span></div>`;
}
function xiPanel(then) {
  openPanel({ locked: 1, id: raceOf(P),
    render() {
      const R = RACES[this.id];
      const cards = XI_IDS.map(id => { const r = RACES[id]; return `<button class="xi-c${id === this.id ? ' on' : ''}" type="button" data-act="set" data-arg="${id}" aria-pressed="${id === this.id}"><img src="${plSprURL(xiLook(id), 0, 3)}" alt=""><b>${r.n}</b><small>${r.home}</small><span class="up">${r.pro}</span><span class="dn">${r.con}</span></button>`; }).join('');
      return { title: '你是哪一族', cls: 'wide xi-pan', body: `<div class="xi-g">${cards}<div class="xi-d"><b>${R.n}</b><p>${R.say}</p><p class="warn">種族選了之後不能改。</p></div></div>
<div class="opts">${optHTML({ act: 'ok', label: `我是${R.n}` })}</div><p class="keyl"><b>方向鍵</b> 選種族・<b>Enter</b> 就選這一族</p>` };
    },
    key(c) {
      if (c === 'Enter' || c === 'NumpadEnter') { this.on.ok.call(this); return true; }
      const n = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1, ArrowUp: -4, KeyW: -4, ArrowDown: 4, KeyS: 4 }[c]; if (!n) return false;
      const i = XI_IDS.indexOf(this.id) + n; if (XI_IDS[i]) this.id = XI_IDS[i]; renderPanel(); return true;
    },
    on: { set(id) { this.id = id; }, ok() { xiSet(this.id); P.hp = maxHp(); closePanel(); then(); } }
  });
}
// 選樣子之前先選種族（只在真的開新局；家裡的三面鏡、銅鏡不問）
{ const P0_ = plPanel; plPanel = function (mirror, then) { if (!mirror && !P.look && !S.turn && !window.ACT_FAST && !window.NO_TUT) return xiPanel(() => P0_(mirror, then)); return P0_(mirror, then); }; }

document.head.insertAdjacentHTML('beforeend', `<style>
.panel.xi-pan { width: min(900px, 100%); }
.xi-g { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
.xi-c { display: grid; grid-template-rows: 66px auto auto 1fr auto; justify-items: center; gap: 3px; padding: 8px 6px; background: #0f1a20; border: 1px solid #2a3d47; color: var(--paper); text-align: center; font: 13px var(--f-ui); }
.xi-c:hover { border-color: var(--accent); }
.xi-c.on { outline: 2px solid var(--accent); background: #1c2c35; }
.xi-c img { width: 48px; height: 66px; image-rendering: pixelated; }
.xi-c b { font-size: 15px; } .xi-c small { color: var(--muted); }
.xi-c .up, .xi-me .up { color: var(--good); } .xi-c .dn, .xi-me .dn { color: #f0a04b; }
.xi-d { grid-column: 1 / -1; padding: 4px 10px 0; font: 14px var(--f-ui); } .xi-d b { font-size: 16px; } .xi-d p { margin: 4px 0 0; line-height: 1.5; } .xi-d .warn { color: #f2d45c; }
.xi-me { margin-bottom: 8px; display: grid; grid-template-columns: 32px auto 1fr; gap: 0 8px; align-items: center; font-size: 12.5px; }
.xi-me img { width: 32px; height: 32px; grid-row: 1 / 3; image-rendering: pixelated; } .xi-me b { grid-row: 1 / 3; }
</style>`);
