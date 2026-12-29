'use strict';
/* V2-M4 婚後（docs/specs/batch52/b52_M4.md）：住哪裡、每天的小事、睡得好、同行、一起過節、紀念日、冷落與和離、不會死。
 * 狀態只透過 love.js；哪一天成親看 S.ly.since。人還是 S.ents 裡原來那一個，不換圖、不改他的 sched。
 * 家在哪：他那張圖上有你的宅子就住那裡（jiaSite）；沒有就是他原本的床那一棟，那裡也算你的家。
 * 存檔（成親才建，分開就刪）：S.jia = { d 誰, day 結算到第幾天, at 上次見面的時刻, tk 上次說話那天, m 吃過早飯那天, e 晚上那句那天, g 上次給東西那天,
 *   fd 陪你過節那天, fu 陪到什麼時候, y 過了第幾個紀念日, low 不到四顆心幾天了 }
 * 走位登記在 folk_act.js（優先 22）；別人問的只有 jiaPass（home3.js 門讓不讓他進）。關掉：window.LY_OFF。 */
const JIA = {
  // 早上待到幾點、晚上幾點回家；顧店的人開了店就去（六點那一小時還在）、打烊才回；白天睡的人見 jiaHrs
  MORN: [6, 8], EVE: 19,
  // 出門超過幾天算久別、加多少情；幾天給一樣東西；陪你過節多久（分）、多近看得到你
  BACK: 3, BACK_P: 20, GIVE: 7, FEST: 90, FEST_R: 20,
  // 冷落：幾天沒說話起、每天扣多少；不到幾顆心、滿幾天提和離、前幾天先說一聲
  COLD: 14, COLD_P: -10, LOW: 4, END: 20, WARN: 10,
  // 紀念日加的情；分開扣的情；他家算哪一級舒適；沒有傷口但生命不到幾成時，照護廟哨包紮回多少（map_miaoqun.js ds_bind 也是 40）
  YEAR_P: 30, PART: -300, LV: 1, LOW_HP: .6, HEAL: 40,
  // 撐不住歇幾天
  REST: 3
};
// 他沒寫 home 時的話：照性情，早上、晚上、你回來、很久沒回來各兩句
const JIA_SAY = {
  alert: { morn: ['門閂我看過了。先吃飯。', '外頭沒動靜，坐下慢慢吃。'], eve: ['聽腳步就知道是你。', '門我來關，你歇著。'], back: ['遠遠就看見你了。沒事就好。', '這幾天我都沒睡沉。回來就好。'], miss: ['夜裡有聲響，我都當是你。', '下回去哪，先跟我說一聲。'] },
  muddle: { morn: ['粥……好像放了兩次鹽。', '你的筷子呢？啊，在我手上。'], eve: ['燈點了，火呢？喔，也點了。', '我記得你愛吃這個，沒記錯吧？'], back: ['咦，今天是你回來的日子？太好了！', '我天天擺兩副碗筷，沒擺錯。'], miss: ['你走了幾天？我數到一半忘了。', '飯我都煮兩人份，老是剩。'] },
  timid: { morn: ['那個……粥趁熱喝。', '今天也要出門嗎？小心點。'], eve: ['你回來了，我就不怕黑了。', '我、我把燈留著等你。'], back: ['你、你總算回來了……', '外頭那麼遠，我好擔心。'], miss: ['我是不是哪裡沒做好？', '夜裡好靜，靜得我睡不著。'] },
  hot: { morn: ['快吃！涼了我可不熱第二遍。', '多吃一碗，外頭跑一天呢！'], eve: ['這麼晚！飯都熱第二回了。', '回來啦！坐，我盛飯。'], back: ['你還曉得回來！……瘦了，快吃。', '再不回來我就出門找你了！'], miss: ['家裡的門往哪開，你還記得？', '我氣了好幾天，見到你又氣不起來。'] },
  frank: { morn: ['早。吃飽了再說別的。', '今天的餅煎得好，你嘗嘗。'], eve: ['回來了？好，一天就算圓滿。', '你在，這屋子才像家。'], back: ['想你了。說完了，吃飯。', '路上好不好走？慢慢講給我聽。'], miss: ['我直說了，你不在，我不習慣。', '忙歸忙，也回來看看我。'] },
  stingy: { morn: ['蛋就兩個，一人一個。', '在家吃多好，外頭一碗要好幾文。'], eve: ['燈油貴，早點歇。……再坐一下也行。', '留了塊大的給你，別跟人說。'], back: ['回來就好，東西沒弄丟吧？人也沒事吧？', '這幾天省下的菜，今天都煮了。'], miss: ['一個人開伙，柴都白燒了。', '你欠我好幾頓飯，慢慢還。'] },
  mild: { morn: ['粥還燙，慢慢喝。', '睡得好嗎？來，吃飯了。'], eve: ['累了吧？先坐一會兒。', '水燒好了，洗把臉再吃。'], back: ['回來了就好。我一直留著你的飯。', '瘦了些。這幾天在家多吃點。'], miss: ['你忙，我知道。只是有點想你。', '院子裡的花開了，你沒趕上。'] },
  quiet: { morn: ['……粥。趁熱。', '（把大的那碗推到你面前）'], eve: ['……回來了。', '（挪了挪，讓出身邊的位子）'], back: ['……等你好久了。', '（接過你的包袱，沒說話，笑了一下）'], miss: ['……你的碗，我每天都洗。', '……下次，早點回來。'] }
};
const JIA_FEST = ['人真多，跟緊我。', '年年都有，今年有你一起看。', '那邊熱鬧，我們過去看看？', '站這裡看得最清楚。'];
const JIA_POOL = ['berry', 'egg', 'bread', 'herb_zx'];

/* ---------- 狀態 ---------- */
// 腐骨沼、瘴澤的人沒寫住哪張圖（別處都寫了），會被當成灰窯原的人：補上（郁荇是對象）
for (const [L, m] of [[FZ_NPCS, 'fuzhao'], [ZZ_NPCS, 'zhangze']]) for (const d of L) if (!d.map) d.map = m;
const jiaWarn = (def) => `${DEF[def].n}最近話少了。再有 ${JIA.END - JIA.WARN} 天不見好，怕是過不下去。`;
// 現在的配偶那一筆；沒有成親回 null。舊存檔、測試直接 lySet 的，第一次問到就補
function jiaS() {
  const def = S && P && lySpouse(); if (!def) return null; let J = S.jia;
  if (!J || J.d !== def) { const D = day(); J = S.jia = { d: def, day: D, at: S.t, tk: D, m: 0, e: 0, g: D, fd: 0, fu: 0, y: 0, low: 0 }; }
  jiaYf(def); return J;
}
const jiaMap = (def) => DEF[def].map || 'wild';
// 他住你的哪一處宅子（他那張圖上的第一處）；沒有是 null
const jiaSite = (def) => HOME_SITES.find(s => s.map === jiaMap(def) && homeMine(s.id)) || null;
// 他自己住的那一棟（BLD 的序號）；睡在屋外的是 -1
function jiaZ(def) { const d = DEF[def], b = d.bed || d.pos, k = K(b[0], b[1]); return mapId() === jiaMap(def) && BIN[k] >= 0 ? ZN[k] : -1; }
const jiaHis = (def) => mapId() === jiaMap(def) && !jiaSite(def);
// 這一格在不在你們家：宅地代號、'his'（他原本的住處）、''
function jiaAt(def, x, y) {
  if (!outdoors()) return ''; const s = homeSiteAt(x, y); if (s && homeMine(s.id)) return s.id;
  if (!jiaHis(def)) return ''; const z = jiaZ(def), b = DEF[def].bed || DEF[def].pos;
  return (z >= 0 ? BIN[K(x, y)] >= 0 && ZN[K(x, y)] === z : BIN[K(x, y)] < 0 && Math.abs(x - b[0]) + Math.abs(y - b[1]) <= 4) ? 'his' : '';
}
// 你和他都在家：回在哪（同 jiaAt），不是就 ''
function jiaBoth(e) { const a = e && jiaAt(e.def, P.x, P.y); return a && jiaAt(e.def, e.x, e.y) === a ? a : ''; }
function jiaLine(def, k) {
  const h = (LY_WHO[def].home || {})[k], L = h && h.length ? h : JIA_SAY[folkTemper(DEF[def])][k];
  return L[Math.floor(wr('jia:' + k + def, day(), 0) * L.length)];
}
function jiaSays(e, s) { if (P.x !== e.x) e.fx = P.x > e.x ? 1 : -1; say(e, chQuote(s), { chat: 1 }); log(`${eName(e)}：${chQuote(s)}`, 'npc'); }

/* ---------- 走位：早上在家、晚上回家睡；過節到你身邊 ---------- */
// home3.js xuPass 叫：你家的門他進得去
const jiaPass = (e) => lySpouse() === e.def;
// 家裡站哪：床旁邊一格，床邊至少再留一格給你；不堵路、不擋門。每小時、換了家具再挑
let JIA_C = { k: '' };
function jiaSpot(s) {
  const R = homeRec(s.id), key = [s.id, S.seed, Math.floor(S.t / 60), R.f.length].join();
  if (JIA_C.k === key && JIA_C.s === S && JIA_C.p && !OB[K(...JIA_C.p)]) return JIA_C.p;
  const f = R.f.find(f => HOME_FURN[f[0]] && HOME_FURN[f[0]].sleep), bed = f ? homeFoot(HOME_FURN[f[0]], s.x + f[1], s.y + f[2], f[3]) : [[s.x + 1, s.y + 1]], ds = homeDoors(s);
  const free = homeCells(s, 'in').filter(([x, y]) => { const o = OB[K(x, y)]; return (!o || !ODEF[o].b) && !ds.some(d => d.ix === x && d.iy === y); });
  const far = (c) => Math.min(...bed.map(([a, b]) => Math.abs(a - c[0]) + Math.abs(b - c[1]))), side = free.filter(c => far(c) === 1);
  const p = free.filter(c => far(c) > 1 || side.length > 1).sort((a, b) => far(a) - far(b)).find(c => !homeBlocks(s, [c])) || null;
  JIA_C = { k: key, s: S, p }; return p;
}
// 他在家醒著的時候：m 一起吃飯、e 晚上到睡前。白天睡的（守夜、夜市）都算在下了值、睡前到家的那一小時（睡醒要趕著上工，晚了城門會關）；住得遠就早點走
function jiaHrs(d) {
  const z = d.sleep, n = !!z && z[0] >= 3 && z[0] < 15, s = n && jiaSite(d.id), b = s ? [s.x, s.y] : d.bed || d.pos;
  const w = n && [(z[0] + 23 - Math.ceil((Math.abs(b[0] - d.pos[0]) + Math.abs(b[1] - d.pos[1])) * 1.4 / 30)) % 24, z[0]];
  return n ? { n, m: w, e: w } : { n, m: JIA.MORN, e: [JIA.EVE, JIA.MORN[0]] };
}
// 該不該在家：'s' 睡覺、1 在家、0 出門做事
function jiaWant(e, d) {
  if (d.sleep && inHours(folkHour(d), d.sleep) && !(e.awake > S.t)) return 's';
  if (e.hurt >= day()) return 1;
  const h = hour(), H = jiaHrs(d), open = wfdStall(d) && wfdOpen(d, S.t);
  if (open ? h !== H.m[0] : !inHours(h, H.m) && !inHours(h, H.e)) return 0;
  // 節的時段、鎮上有事：先去那邊
  if (festAnchor(d) || stirAnchor(d)) return 0; const id = flHere(), c = id && FLX[id].crowd, m = SHL_TIME.minOfDay(S.t);
  return c && m >= c[3] && m < c[4] && (!FLX[id].who || FLX[id].who(d)) ? 0 : 1;
}
function jiaTurn(e, d) {
  if (!S.ly || S.ly.cur !== e.def || !jiaS() || e.st === 'h' || e.st === 'f') return false;
  if (!P._away && jiaFest(e, d)) return true;
  const w = jiaWant(e, d), s = jiaSite(e.def); if (!w || e._jiaF > S.t) return false;
  // 住他自己那裡：睡覺照原本的；早晚待在床邊
  if (!s && w === 's') return false;
  if (e.st === 's' && w !== 's') e.st = 'n';
  const p = s ? jiaSpot(s) : wfdHome(d) || d.bed || d.pos; if (!p) return false;
  if (e.x === p[0] && e.y === p[1]) { if (w === 's') e.st = 's'; return true; }
  if (e.st === 's') e.st = 'n';
  // 你就站在那一格：在旁邊等，不要一直找路
  if (P.x === p[0] && P.y === p[1] && Math.abs(e.x - p[0]) + Math.abs(e.y - p[1]) <= 2) { if (w === 's') e.st = 's'; return true; }
  if (stepTo(e, p[0], p[1], 8000) !== false || (e._path && e._path.length)) { e._jiaN = 0; return true; }
  // 走不到：連續十拍就先照原本的作息，一小時後再試
  if ((e._jiaN = (e._jiaN || 0) + 1) > 10) { e._jiaN = 0; e._jiaF = S.t + 60; } return true;
}
npcActAdd(22, jiaTurn);
// 換圖回來：該在家的直接在家
{ const F0 = outBack; outBack = function () {
  F0.apply(this, arguments); const def = lySpouse(), e = def && lyEnt(def), s = e && !e.follow && !e.down && jiaSite(def), w = s && jiaWant(e, DEF[def]), p = w && jiaSpot(s);
  if (p && !entAt(p[0], p[1]) && !(P.x === p[0] && P.y === p[1])) { e.x = p[0]; e.y = p[1]; e._path = null; e.st = w === 's' ? 's' : 'n'; }
}; }
// 他不當「來坐坐的熟人」
{ const F0 = xuOk; xuOk = function (e) { return e.def !== lySpouse() && F0.apply(this, arguments); }; }

/* ---------- 一起過節 ---------- */
let JIA_F = { t: -1 };
function jiaFestOn() { const t = Math.floor(S.t / 10); if (JIA_F.t !== t || JIA_F.s !== S || JIA_F.m !== mapId()) JIA_F = { t, s: S, m: mapId(), on: lnFests().some(f => f.st === 'on') }; return JIA_F.on; }
function jiaFest(e, d) {
  const J = S.jia, h = hour(); if (h < 8 || h >= 22 || !outdoors() || (J.fd === day() && S.t >= J.fu) || mdist(e, P) > JIA.FEST_R || P.wanted || BIN[K(P.x, P.y)] >= 0 || !jiaFestOn()) return false;
  if (jiaWant(e, d) === 's' || e.hurt >= day() || (wfdStall(d) && wfdOpen(d, S.t))) return false;
  if (mdist(e, P) > 1) { if (stepTo(e, P.x, P.y) === false && (e._jiaN = (e._jiaN || 0) + 1) > 10) { e._jiaN = 0; J.fd = day(); J.fu = S.t; } return true; }
  if (J.fd !== day()) { J.fd = day(); J.fu = S.t + JIA.FEST; jiaSays(e, JIA_FEST[Math.floor(wr('jia:fest', day(), 0) * JIA_FEST.length)]); UI.emote(e, '♥'); }
  return true;
}

/* ---------- 每天的小事 ---------- */
Object.assign(YV_TX, { food: '肚子餓得慢 {v}%' });
YV_FX.jia_meal = { n: '家裡的飯', h: 4, m: { food: 20 } };
{ const F0 = sickFx; sickFx = function () { const f = F0.apply(this, arguments), v = yvSum('food'); if (v) f.foodMult *= 1 - v / 100; return f; }; }
// 包紮一次：先紮一處沒紮的傷；沒有傷口、生命低的回一點
function jiaBind(e) {
  const w = wnList().find(w => w.k !== 'inner' && !w.b), low = P.hp < maxHp() * JIA.LOW_HP; if (!w && !low && !(P.bleed > 0)) return;
  if (w) { w.b = 1; wnWrapDone(); } else if (low) P.hp = Math.min(maxHp(), P.hp + JIA.HEAL);
  P.bleed = 0; UI.float(P.x, P.y, '包紮', '#8fd07f'); log(`${eName(e)}替你${w ? `包紮好了傷口（${wnName(w)}）` : `清了傷口、上了藥，生命 +${JIA.HEAL}`}。`, 'good');
}
function jiaGive(def) {
  const L = (LY_WHO[def].give || []).filter(i => ITEMS[i]), Q = L.length ? L : JIA_POOL, id = Q[Math.floor(wr('jia:give' + def, day(), 0) * Q.length)]; addItem(id, 1); return ITEMS[id].n;
}
// 一次只出一件，隔幾步再下一件，話才不會疊在一起
let JIA_T = 0;
function jiaStep() {
  const J = S && !S.over && !P._away && jiaS(); if (!J) return; const D = day(), def = J.d;
  while (J.day < D) { J.day++; jiaDaily(J); if (S.jia !== J) return; }
  const e = lyEnt(def); if (!e || e.down || e.st === 's' || mdist(e, P) > 14) return;
  const gone = S.t - J.at, near = jiaBoth(e) || (mdist(e, P) <= 6 && los(P.x, P.y, e.x, e.y)); if (!near) return;
  if (e.follow) J.tk = D; J.at = S.t;
  if (e.st !== 'n' || HEAD || PANEL || (JIA_T <= S.t && S.t - JIA_T < 6 && gone <= JIA.BACK * 1440)) return;
  if (gone > JIA.BACK * 1440) { JIA_T = S.t; jiaSays(e, jiaLine(def, gone >= JIA.COLD * 1440 ? 'miss' : 'back')); UI.emote(e, '♥'); lyAdd(def, JIA.BACK_P, 'back'); return; }
  if (!jiaBoth(e)) return; const h = hour(), H = jiaHrs(DEF[def]);
  if ((H.n ? inHours(h, H.e) : h >= 18) && J.e !== D) { JIA_T = S.t; J.e = D; jiaSays(e, jiaLine(def, 'eve')); jiaBind(e); UI.refresh(); return; }
  if (inHours(h, H.m) && J.m !== D) { JIA_T = S.t; J.m = D; jiaSays(e, jiaLine(def, 'morn')); P.sat = Math.min(100, P.sat + 10); yvEat('jia_meal'); UI.refresh(); return; }
  if (D - J.g >= JIA.GIVE) { JIA_T = S.t; J.g = D; UI.emote(e, '♥'); log(`${eName(e)}塞給你一樣東西：${jiaGive(def)}。`, 'good'); }
}
{ const F0 = passTime; passTime = function () { const r = F0.apply(this, arguments); hookRun(jiaStep); return r; }; }

/* ---------- 冷落 ---------- */
function jiaDaily(J) {
  const def = J.d, n = J.day - J.tk;
  if (n === JIA.COLD) log(`${DEF[def].n}好些天沒跟你說上話了。`, 'npc');
  if (n > JIA.COLD) lyAdd(def, JIA.COLD_P, 'cold');
  if (lyHearts(def) >= JIA.LOW) { J.low = 0; return; }
  if (++J.low === JIA.WARN) log(jiaWarn(def), 'bad');
  else if (J.low >= JIA.END) jiaPart(def, 1);
}

/* ---------- 和離 ---------- */
// his：他提的
function jiaPart(def, his) {
  if (lySpouse() !== def) return; const n = DEF[def].n;
  lyAdd(def, JIA.PART, 'part'); lySet(def, 0, 'part');
  log(his ? `${n}想了很久，說：「我們就到這裡吧，你好好的。」你們和離了。` : `你和${n}說好了，和離。各自珍重。`, 'bad'); save(); UI.refresh();
}
LY_HOOKS.stage.push((def, st, old) => {
  if (old !== 3 || st === 3) return;
  const e = yfCur(); if (e && e.def === def) yfHome(e, '');
  if (YF_WHO[def] && YF_WHO[def].jia) { delete YF_WHO[def]; delete YF_TALK[def]; }
  const q = lyEnt(def); if (q) q._path = null; delete S.jia;
});

/* ---------- 同行：不看熟識與心事；原本不在名單上的給一份通用的本事 ---------- */
function jiaYf(def) {
  if (YF_WHO[def]) return; const W = LY_WHO[def], d = DEF[def], sp = (W.spot || [])[0], at = sp || [...d.pos, '家門口'];
  const g = (W.give || []).find(i => ITEMS[i]) || 'bread';
  YF_WHO[def] = { jia: 1, n: d.n, ab: '照應', abt: '打起來會幫你一把', days: 7, free: (q) => q % 5 !== 0, ft: '日數逢五、逢十以外', sk: ['一把推開了牠', 'stag', 1], gift: [g, 1], prof: 'peng', go: [jiaMap(def), at[0], at[1], at[2]] };
  YF_TALK[def] = { yes: '好，我跟你去。', no: '今天走不開，改天陪你。', ask: '出來好些天了，想家了。', bye: '那我先回家，等你。', gone: '我先回去了，你也早點回來。', down: '我回去歇幾天……你別逞強。', win: '沒傷著吧？讓我看看。', pal1: '跟你出來走走，真好。', pal2: '累了就說，我們歇一會兒。' };
}
{ const F0 = yfWhy; yfWhy = function (e) { return F0.call(this, lySpouse() === e.def ? Object.assign({}, e, { aff: 100 }) : e); }; }
// 別的存檔的配偶不留在名單上
function jiaYfFix() { const def = lySpouse(), c = S.yf && S.yf.cur; for (const k in YF_WHO) if (YF_WHO[k].jia && k !== def && !(c && c.d === k)) { delete YF_WHO[k]; delete YF_TALK[k]; } }
// 讀檔的半路上就會畫小地圖，要查同行的人：先登記再讀
{ const F0 = loadState; loadState = function (o) {
  try { const q = typeof o === 'string' ? JSON.parse(o) : o, d = q && q.ly && q.ly.st === 3 && q.ly.cur; if (d && LY_WHO[d] && DEF[d]) jiaYf(d); } catch (e) { /* 壞掉的存檔由 loadState 自己報 */ }
  const r = F0.apply(this, arguments); if (r) { jiaS(); jiaYfFix(); } return r;
}; }
{ const F0 = newGame; newGame = function () { const r = F0.apply(this, arguments); jiaYfFix(); return r; }; }

/* ---------- 不會死：配偶、訂了親的、交往中的，撐不住就回家歇幾天 ---------- */
function jiaDown(e) {
  if (HEAD && HEAD.e === e) headClose(); const d = DEF[e.def], s = lySpouse() === e.def && jiaSite(e.def), b = (s && mapId() === s.map && jiaSpot(s)) || d.bed || d.pos;
  Object.assign(e, { hp: e.mhp, st: 'n', anger: 0, down: null, ko: 0, dead: 0, bleed: 0, poison: 0, brk: 0, hurt: day() + JIA.REST, _path: null, _bed: K(b[0], b[1]) }); delete e.el;
  if (mapId() === jiaMap(e.def)) placeNear(e, b[0], b[1]); log(`${eName(e)}撐不住，回家歇著了，要歇 ${JIA.REST} 天。`, 'bad'); UI.refresh();
}
const jiaMine = (e) => !!e && e.k === 'npc' && !e.yf && lyCur() === e.def;
{ const F0 = killEnt; killEnt = function (e) { return jiaMine(e) ? jiaDown(e) : F0.apply(this, arguments); }; }
{ const F0 = knockDown; knockDown = function (e) { return jiaMine(e) ? jiaDown(e) : F0.apply(this, arguments); }; }
// 病故、遷走、升遷、換人都輪不到他（npcs.js、evt_plague.js 都走這裡）；有人保舉他補別的缺，也另外找人
{ const F0 = seatLeave; seatLeave = function (id) { return id === lyCur() ? undefined : F0.apply(this, arguments); }; }
{ const F0 = tyRecFill; tyRecFill = function (id, who) { return who === lyCur() ? seatFill(id) : F0.apply(this, arguments); }; }
// 對他動手、下藥、威嚇：情歸零、立刻分開（love_play.js 也管；它先做了，這裡就沒事）
function jiaHarm(e) { const def = e && e.k === 'npc' && e.def; if (!def || lySpouse() !== def) return; lyAdd(def, -LY.HEART * LY.MAX, 'harm'); lySet(def, 0, 'harm'); log(`${eName(e)}看著你，退了一步。你們之間完了。`, 'bad'); }
{ const F0 = provoke; provoke = function (e) { const r = F0.apply(this, arguments); jiaHarm(e); return r; }; }
{ const F0 = threaten; threaten = function (e) { const r = F0.apply(this, arguments); jiaHarm(e); return r; }; }
{ const F0 = drugIt; drugIt = function (e, go) { const r = F0.apply(this, arguments); if (go) jiaHarm(e); return r; }; }

/* ---------- 他家也算你的家：不算擅闖、門不擋你、在那裡睡；他在家睡得更好 ---------- */
const jiaMyZ = (z) => { const def = S && P && z >= 0 && lySpouse(); return !!def && jiaHis(def) && jiaZ(def) === z; };
{ const F0 = trespassCheck; trespassCheck = function () { if (jiaMyZ(ZN[K(P.x, P.y)])) { P.tres = 0; return; } return F0.apply(this, arguments); }; }
{ const F0 = lockFor; lockFor = function (k) { const d = DOORS[k]; return d && !d.inner && !inCell() && jiaMyZ(d.b) ? 0 : F0.apply(this, arguments); }; }
{ const F0 = eyesOn; eyesOn = function () { return !(ACT && ACT.crime) && (HEAD ? HEAD.sub === 6 : jiaMyZ(ZN[K(P.x, P.y)])) ? false : F0.apply(this, arguments); }; }
const jiaHome = (e) => { const a = e && jiaBoth(e); return a && (e.st === 'n' || e.st === 's') ? a : ''; };
// 醒來他在家：高一級（最高到福宅）
function jiaRestUp(def) {
  const e = lyEnt(def), r = S.home && S.home.rest; if (!r || S.over || !jiaHome(e) || r.lv >= HOME_N.REST.length - 1) return;
  r.lv++; r.until += (HOME_N.REST[r.lv].h - HOME_N.REST[r.lv - 1].h) * 60; log(`${eName(e)}也在家，你睡得更踏實：疲累累積少 ${HOME_N.REST[r.lv].fat}%。`, 'good'); UI.refresh();
}
{ const F0 = homeSleep; homeSleep = function () { const def = lySpouse(), u = S.home && S.home.rest, r = F0.apply(this, arguments); if (def && S.home && S.home.rest && S.home.rest !== u) jiaRestUp(def); return r; }; }
// 在他家睡：算「像樣」的家，他在再高一級
function jiaSleep() {
  const def = lySpouse(); if (!def || jiaAt(def, P.x, P.y) !== 'his') return; if (dangerNear()) return log('附近有敵人，睡不著。', 'bad');
  headClose(); for (const q of SAYS.slice()) sayDrop(q); sleepUntilMorning(); if (S.over) return;
  const R = HOME_N.REST[JIA.LV]; homeS().rest = { lv: JIA.LV, until: S.t + R.h * 60 };
  log(`在${DEF[def].n}家睡得踏實：接下來 ${R.h} 小時，疲累累積少 ${R.fat}%。`, 'good'); jiaRestUp(def); UI.refresh();
}
const jiaBed = (k) => OB[k] === O.BED && jiaMyZ(ZN[k]);
{ const F0 = useBed; useBed = function (k) { if (!jiaBed(k)) return F0.apply(this, arguments); const x = k % MW, y = (k / MW) | 0; if (!homeAsk(k, x, y, '在家睡到 ' + clockOf(S.t + sleepMins()))) jiaSleep(); }; }
{ const F0 = objHint; objHint = function (k) { return jiaBed(k) ? { how: '撞上去', act: '在家睡到 ' + clockOf(S.t + sleepMins()), t: '', st: '', off: false, need: '' } : F0.apply(this, arguments); }; }

/* ---------- 頭上的按鈕：「家事」一顆，展開是歇下、和離；紀念日 ---------- */
Object.assign(HB, { jia: ['rg_room', '家事'], jia_sleep: ['bedroll', '歇下'], jia_part: ['a_retreat', '和離'] });
{ const F0 = talkOpts; talkOpts = function (e, sub, atk) {
  const mine = e.k === 'npc' && lySpouse() === e.def, zz = mine && !e.follow && jiaBoth(e) === 'his' ? [{ act: 'jia_sleep', label: '在家歇下', extra: '睡到 ' + clockOf(S.t + sleepMins()) }] : [];
  if (mine && sub === 6) return zz.concat({ act: 'jia_part', label: atk ? '確定要和離？再按一次' : '提和離', extra: `情 −${-JIA.PART}・${LY.COOL} 天內不能再交往`, cls: atk ? 'danger' : '' });
  const o = F0.apply(this, arguments); if (!mine || sub || e.down) return o;
  // 排第二顆：超過八顆時從後面收進「其他」（fix51_ui.js）
  if (e.st === 's') return o.concat(zz); o.splice(1, 0, { act: 'jia', label: '家裡的事', extra: '' }); return o;
}; }
// 展開用第 6 層：第 5 層是情緣（love_play.js）。正在播情緣場景（選項是 lyp_p0…）或接著場景回話時不插手，紀念日留到下一次說話
{ const F0 = interactPanel; interactPanel = function (e, line) {
  F0.apply(this, arguments); if (!HEAD || HEAD.e !== e || !HEAD.on || HEAD.on.lyp_p0 || e.k !== 'npc' || lySpouse() !== e.def) return; const J = jiaS();
  if (e.st !== 's') J.tk = day();
  Object.assign(HEAD.on, { jia() { this.sub = 6; this.atk = 0; }, jia_sleep: jiaSleep, jia_part() { if (!this.atk) { this.atk = 1; this.line = `（真的要和離？再按一次「和離」才算。情 −${-JIA.PART}，${LY.COOL} 天內不能再跟人交往。）`; return; } headClose(); jiaPart(e.def); } });
  const n = day() - S.ly.since, y = n / SHL_DATA.TIME.YEAR_DAYS; if (line || !n || y % 1 || J.y === y || e.st === 's' || !jiaBoth(e)) return;
  J.y = y; HEAD.line = `「今天是什麼日子，還記得吧？」\n「我們成親滿 ${y} 年了。這個給你。」\n（你也把路上帶回來的小東西遞過去，兩個人都笑了。）`;
  UI.emote(e, '♥'); log(`成親滿 ${y} 年。${eName(e)}送你${jiaGive(e.def)}。`, 'good'); lyAdd(e.def, JIA.YEAR_P, 'year'); headRender();
}; }

/* ---------- 說明頁 ---------- */
{ const F0 = helpPages; helpPages = function () {
  const p = F0.apply(this, arguments), h = p.find(x => x && x[0] === '自己的家');
  if (h && typeof h[1] === 'string') h[1] += kv([['成親以後', `他住的那張圖有你的宅子，他就搬來；沒有的話，他家也是你的家。早上一起吃早飯，晚上回來他替你包紮，他在家時睡得好高一級。他隨時能跟你同行。連著 ${JIA.COLD} 天沒說話，情會慢慢變淡`]]);
  return p;
}; }
