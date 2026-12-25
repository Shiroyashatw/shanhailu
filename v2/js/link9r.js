'use strict';
/* V2-9R 系統連動巡檢：把後來加的系統接回舊的地方。只接線、補說明，不加新玩法；整張表與證據在 docs/specs/batch48/audit_9R.md。
 * 一、換了人之後，消息、請教、心事、回鎮那一句、路邊的事、節慶、說明頁裡的名字跟著換（npcs.js、npcs_out.js 換的是 DEF）。
 * 二、霉雨、瘴潮時，鎮東、鎮南的驛站跟白災時的鎮北一樣運不了坐騎（evt_out.js 只接了鎮北的「領」，叫坐騎沒接）。
 * 三、鎮上趕集那天，城外野外的攤子便宜、路上的人多、會提起趕集（dyn2.js、road_folk.js 接 market2.js）。
 * 四、說明頁、消息補上後來的系統；改掉過時的字。五、該賣沒賣的補進貨單。
 * 不加存檔欄位。給別項用：yrNow(字) 把離任的人的名字換成現任的、yrLive(表) 整張表都這樣讀、yrFair() 這張圖靠的鎮今天是不是趕集（回鎮的代號或 ''）。 */

/* ---------- 一、名字跟著人走 ---------- */
// 會跟平常的詞混在一起的名字不換；話裡真的在叫他的寫成〔算盤〕〔小滿〕，讀的時候換成現任的
const YR_MARK = { 算盤: 'np_suanpan', 小滿: 'np_xiaoman' }, YR_SKIP = Object.keys(YR_MARK), YR_MARK_RE = new RegExp(`〔(${YR_SKIP.join('|')})〕`, 'g');
const YR_IDS = Object.keys(SEAT).filter(id => NPC_BASE[id] && NPC_BASE[id].n && DEF[id] && !YR_SKIP.includes(NPC_BASE[id].n));
const YR_ANY = new RegExp(YR_IDS.map(id => NPC_BASE[id].n).join('|') + '|白大夫|〔');
let YR_MAP = {}, YR_RE = null;
function yrSync() {
  YR_MAP = {};
  for (const id of YR_IDS) if (DEF[id].n !== NPC_BASE[id].n) YR_MAP[NPC_BASE[id].n] = DEF[id].n;
  if (YR_MAP[NPC_BASE.np_baizhu.n]) YR_MAP['白大夫'] = DEF.np_baizhu.n[0] + '大夫';
  const k = Object.keys(YR_MAP), now = YR_IDS.map(id => DEF[id].n).filter(n => !YR_MAP[n]);
  YR_RE = k.length ? new RegExp([...now, ...k].sort((a, b) => b.length - a.length).join('|') + '|石敢當', 'g') : null;   // 現任的名字整個跳過（有人的名字裡包著別人的）；「石敢當」是一塊石頭
}
const yrNow = (s) => { if (typeof s !== 'string') return s; if (s.includes('〔')) s = s.replace(YR_MARK_RE, (m, n) => DEF[YR_MARK[n]].n); return YR_RE ? s.replace(YR_RE, (n) => YR_MAP[n] || n) : s; };
const yrOld = (s) => !!YR_RE && (String(s).match(YR_RE) || []).some(n => YR_MAP[n]);
// 整張表裡寫著人名的字，改成讀的時候才換（表本身不動，換一局、讀別的存檔都對）
function yrLive(o, seen = new Set()) {
  if (!o || typeof o !== 'object' || seen.has(o)) return; seen.add(o);
  for (const k of Object.keys(o)) {
    const D = Object.getOwnPropertyDescriptor(o, k); if (D.get || !D.configurable) continue;
    const v = o[k]; if (typeof v === 'object') yrLive(v, seen);
    else if (typeof v === 'string' && k !== 'n' && YR_ANY.test(v)) { let raw = v; Object.defineProperty(o, k, { get: () => yrNow(raw), set(x) { raw = x; }, enumerable: true, configurable: true }); }
  }
}
for (const T of [GDATA.WAYS, TEACH, HEART, DP_TALK, STIR, STR, WC_SAY, GUILD, CHAT_DUO]) yrLive(T);
// 沒有交棒的人平常講的話：換名字就好（有交棒的 npcs.js 換整組）
for (const id in DEF) if (!SEAT[id]) for (const k of ['lines', 'warm']) yrLive(DEF[id][k]);
// 閒話多半是在講那個人的私事：提到離任的人就收起來（外區三城 npcs_out.js 已經這樣做）；一句不剩才換名字講
{ const F0 = lnLines; lnLines = function () { const L = F0.apply(this, arguments); if (!YR_RE || !Array.isArray(L)) return L; const K = L.filter(x => !yrOld(x.s)); return K.length ? K : L.map(x => Object.assign({}, x, { s: yrNow(x.s) })); }; }
const YR_DUO = CHAT_DUO.slice();
{ const F0 = seatApply; seatApply = function () {
  const r = F0.apply(this, arguments); yrSync();
  const D = YHO_DUO.length === YR_DUO.length ? CHAT_DUO.slice() : YR_DUO; CHAT_DUO.length = 0; CHAT_DUO.push(...D.filter(q => !yrOld(q[1]) && !yrOld(q[2]))); return r;
}; }

/* ---------- 二、路斷了，驛站也不通 ---------- */
// 事 → [哪張圖, 驛站, 要做的那件事, 說法]；那件事在鎮上做滿三處就通（白災鏟雪同一個數）
const YR_CUT = { bai: ['zhenbei', 'bei', 'drift', '大雪封路，鎮北驛站的車馬出不去也進不來。等路鏟開吧。'], mei: ['zhendong', 'dong', 'pud', '路泡爛了，鎮東驛站的車馬陷在泥裡。等路墊好三處吧。'], zhang: ['zhennan', 'nan', 'mug', '瘴氣堵在路上，牲口不敢走，鎮南驛站不通。等艾草盆點起三處吧。'] };
function yrCut(s) {   // 這一站現在不通的理由，通就回 ''
  for (const id in YR_CUT) { const [m, st, act, why] = YR_CUT[id], e = st === s && ygAt(id, day()); if (e && (e.p === 1 || e.p === 2) && ygDone(e, act, m) < 3) return why; }
  return '';
}
{ const F0 = xrHaul; xrHaul = function (i, s) { const h = zqS().herd[i]; return (h && h.at !== s && (yrCut(s) || yrCut(h.at))) || F0.apply(this, arguments); }; }
{ const F0 = xrCall; xrCall = function (s) { return yrCut(s) || F0.apply(this, arguments); }; }
YG_EV.mei.what += '鎮東驛站的坐騎，要等路墊好三處才運得動。';
YG_EV.zhang.what += '鎮南驛站的坐騎，要等艾草盆點起三處才運得動。';

/* ---------- 三、鎮上趕集，城外也熱鬧 ---------- */
const YR_FAIR = { off: .8, road: 1.5 };   // 野外攤子的價、路上的人多幾成
function yrFair() { const t = S && S.ents && YB_TOWN[YB_REG[CUR_MAP]]; return t && xvFair(t) && hour() < XAM_HOURS[1] ? t : ''; }
{ const F0 = ybCtx; ybCtx = function () {
  const C = F0.apply(this, arguments); if (!yrFair()) return C;
  C.list = C.list.map(([o, i]) => (o.gold && o.get && o.who ? [Object.assign({}, o, { gold: Math.ceil(o.gold * YR_FAIR.off), l: o.l + '（趕集價）', s: (o.s || o.l.slice(0, 2)) + '・八折' }), i] : [o, i])); return C;
}; }
{ const F0 = rfWx; rfWx = function (t) { return F0(t) * (t >= (day() - 1) * 1440 && yrFair() ? YR_FAIR.road : 1); }; }
{ const F0 = rfNews; rfNews = function (e) { const t = e.rf.i % 2 === 0 && yrFair(); return t ? `今天${townName(t)}趕集，去晚了好東西就沒了。` : F0(e); }; }

/* ---------- 四、說明頁 ---------- */
HELP_GROUP[1].splice(HELP_GROUP[1].indexOf('風乾') + 1, 0, '市集'); HELP_LEAD['市集'] = '六座鎮城的攤子：越熱鬧攤子越多，趕集那天外地客商也來；你也能租一攤自己賣。';
HELP_GROUP[2].splice(HELP_GROUP[2].indexOf('出門') + 1, 0, '同行', '委託與懸賞');
HELP_LEAD['同行'] = '了了心事的熟人肯跟你出門，一次一位。他會幫你打、有自己的本事，想家了就回去。';
HELP_LEAD['委託與懸賞'] = '榜交得多，信譽就高，單子也更好；領賞多了，各地的榜會把硬的留給你。';
function yrMarketHTML() {
  return kv([
    ['市況', `${XAM_LV.slice(1).join('、')}四級，寫在鎮上的告示牌。在鎮上買賣、交委託、捐修，市況會慢慢往上走；出大事會往下掉`],
    ['開市', `早上 ${XAM_HOURS[0]} 點到晚上 ${XAM_HOURS[1] - 12} 點。熱鬧以上夜裡有夜市，多半賣吃的，擺到 ${XAM_NIGHT - 12} 點；鎮北太冷，沒有夜市`],
    ['趕集日', `日數的尾數：${XAM_TOWNS.map(t => townName(t) + ' ' + XV_DAY[t].join('、')).join('；')}。攤子多一級，外地客商帶著平常買不到的貨；天氣太差就改到隔天，最多順延兩天`],
    ['城外', '趕集那天，鎮北、鎮東、鎮南一帶的野外路人多，路邊攤子便宜兩成'],
    ['自己擺攤', `撞空攤架租一天，攤租 ${XV_RENT[1]}–${XV_RENT[4]} 兩看市況。把貨擺上去、選開價，人站在攤子後面才賣得掉；贓物、違禁品沒人買`],
    ['捐修', `撞市集告示牌：${XV_FIX.map(f => f.n).join('、')}各三級。攤子會變樣，市況跟著漲，攤販也認得你`]]);
}
function yrBuddyHTML() {
  return kv([
    ['怎麼邀', `先聽他的心事、替他了結，好感到 ${YF_N.AFF}，對他按 F 選「邀他同行」。每個人有空的日子不同，按鈕上寫著`],
    ['吩咐', '對他按 F 選「吩咐」：打（靠近就打）、守（守在你身邊）、別動（站著等，本事不管用）'],
    ['撐不住', `他不會死。被打倒就先回家歇 ${YF_N.REST} 天；出門久了會想家，過幾天自己開口要回去`],
    ['越走越熟', '一起去過新地方、打倒首領、過節，他會送你東西、教你一點手藝，最後帶你去一個地方'],
    ['誰肯跟', Object.keys(YF_WHO).map(d => `${YF_WHO[d].n}（${YF_WHO[d].ab}）`).join('、') + '。換了人接他的位子就邀不到了']]);
}
function yrBoardHTML() {
  return kv([
    ['信譽', `每塊榜各記各的：交一張加 ${XQB.claim}，逾期扣 ${XQB.late}，放棄扣 ${XQB.drop}。到 ${XQB.th[0]} 分、${XQB.th[1]} 分各升一級，酬勞多半成、一成，每天多一張、兩張高階單`],
    ['連環委託', '同一個人託你三件相連的事，最後一件兩邊選一邊：一邊銀兩多，一邊人緣多。走完隔幾天才有下一條'],
    ['委託人', '榜上寫著是誰託的，交完去看看他，他會提起。換了人就由接手的人託'],
    ['懸賞', XL_TIER.map(t => `領 ${t[0]} 次成「${t[1]}」：${t[2]}`).join('；') + '。勢力面板的「懸賞錄」記著打倒過誰'],
    ['外區名聲', `北山、東山、南山、崑崙、海內、海外各記一份：辦當地的差事、委託、懸賞會漲，偷搶打人會掉。${YE.tier.map((n, i) => `${n} 分${YE_TN[i + 1]}`).join('、')}，買東西便宜 ${YE.cut.slice(1).map(c => Math.round((1 - c) * 100)).join('、')}%；壞名聲貴 ${Math.round((YE.bad - 1) * 100)}%`]]);
}
{ const H0 = helpPages; helpPages = function () {
  const L = H0.apply(this, arguments), at = (n, f) => { const i = L.findIndex(p => p[0] === n); if (i >= 0) L[i] = [n, f(L[i][1])]; };
  at('製作與術', h => h + kv([
    ['外區的圖樣', `六個外區的匠人各教三張當地的圖樣，不用入行會：${Object.keys(XX_SMITH).map(p => DEF[XX_SMITH[p].who].n).join('、')}。頭上選「打造」就在他那裡打`],
    ['傳奇與套裝', '傳奇的裝備多半在外區首領身上；同一套穿兩件，另有好處，滑鼠停上去看'],
    ['各地的術', `外區另有 ${Object.keys(YCM).length} 種祝法：炎州教火，寒淵教冰，黑水渡、廢廟群教水與霧，三危教風雷。戰外也能用，選個方向就行`]]));
  at('外區的大事', h => h + kv([
    ['驛站不通', '白災堵鎮北、霉雨堵鎮東、瘴潮堵鎮南：坐騎運不進出，鏟雪、墊路、點艾盆滿三處就通'],
    ['人也會換', '鎮北、鎮東、鎮南的掌櫃、驛丞、管事會老，做到頭就交給徒弟或晚輩。交棒前他自己會說，接的人先站在旁邊學']]));
  const p = (n, f) => { if (!L.some(q => q[0] === n)) L.push([n, f()]); };
  p('市集', yrMarketHTML); p('同行', yrBuddyHTML); p('委託與懸賞', yrBoardHTML);
  return YR_RE ? L.map(([n, h]) => [n, yrNow(h)]) : L;
}; }

/* ---------- 四、消息：後來的系統各一則（客棧打聽得到） ---------- */
Object.assign(GDATA.WAYS, {
  yr_fair: { life: 'shang', t: '趕集日', text: '灰窯鎮逢五趕集：攤子多，外地客商帶著平常沒有的貨。各座鎮城的日子不一樣，看市集的告示牌。', go: { m: 'wild', x: XV_AT.huiyao.b[0], y: XV_AT.huiyao.b[1], n: '市集告示牌' }, need: () => day() >= 3,
    rumor: ['聽菜攤的人說：逢五趕集，外地客商那天才來，箱籠裡都是新鮮貨。'], done: () => !!(S.xv && Object.keys(S.xv.d).length) },
  yr_buddy: { life: 'live', t: '有人肯同行', text: '跟人處熟了、替他了結心事，有的人肯陪你出門幾天。', need: () => Object.keys(S.heart || {}).length > 0,
    rumor: ['聽跑腿的說：有的人了了心事，肯陪熟人跑一趟遠路，路上還會搭把手。'], done: () => !!(S.yf && Object.keys(S.yf.m || {}).length) },
  yr_bounty: { life: 'roam', t: '榜上的懸賞', text: '委託榜上畫著人像的是懸賞：指名一個，打倒了拿信物領賞。先跟附近的人打聽他的絕招。', go: { b: 'hy_board' }, need: () => day() >= 4,
    rumor: ['聽鏢師說：榜上畫像的那些人，各有一手絕招。先問清楚怎麼躲，再去找他。'], done: () => !!(S.btx && S.btx.n) },
  yr_mount: { life: 'lie', t: '野外的坐騎', text: '荒地裡有能騎的野獸：找到牠、放餌引過來、丟套索。驛站的馬廄看得到牠們的脾氣。', need: () => day() >= 8,
    rumor: ['聽馬夫說：好坐騎不是買來的，是帶著套索進荒地套來的。'], done: () => !!(S.zq && Object.keys(S.zq.got || {}).length) },
  yr_fog: { life: 'live', t: '清晨的霧', text: '清早常起霧，十點前散。看不遠，人和獸也看不清你；碰上一整天的大霧，少走野路。', need: () => day() >= 2,
    rumor: ['聽車把式說：起霧別急著趕路，等日頭出來再走。霧裡走野路，繞一圈又回原地。'], done: () => gdEv('yr_fog') },
  yr_race: { life: 'roam', t: '各族的人', text: '出了西山，各地住著不同的族：青丘狐民、北山夸父、炎州厭火人、海外奇肱人。去過他們的地方，說話就客氣些。', need: () => day() >= 6,
    rumor: ['聽跑船的說：外頭的人長得不全跟我們一樣，有的長翅膀，有的從不怕火。'], done: () => ['qingqiu', 'yanzhou', 'danhu', 'heishui', 'qigong'].some(m => gdEv('map_' + m)) }
});
{ const M0 = mapStepped; mapStepped = function () { const r = M0.apply(this, arguments); if (outdoors() && S.guide && S.guide.ev && !S.guide.ev.yr_fog && /fog/.test(SHL_TIME.weatherHere(S.t))) S.guide.ev.yr_fog = 1; return r; }; }

/* ---------- 五、貨單：該賣沒賣的 ---------- */
// 有釣竿沒餌的補餌；有水的鎮補竹釣竿；灰窯以外五座鎮城的天星補油罐（火矢、鋪油都要它）；沒有貓狗攤的渡陰關，車馬店補項圈
for (const [sh, ...L] of [
  ['dy_market', ['worm', 10, 1], ['ex_oil', 3, 8]], ['zx_market', ['rod_bamboo', 2, 8], ['worm', 10, 1], ['ex_oil', 3, 8]], ['zb_starshop', ['worm', 10, 1], ['ex_oil', 3, 8]], ['zd_starshop', ['rod_bamboo', 2, 8], ['worm', 10, 1], ['ex_oil', 3, 8]],
  ['zn_s_star', ['ex_oil', 3, 8]], ['xk_shop', ['worm', 6, 1]], ['zy_fish', ['worm', 10, 1]], ['qq2_fish', ['worm', 10, 1]], ['dy_xbche', ['xm_quan', 2, XM_N.QUAN]]]) for (const q of L) if (SHOPS[sh] && !SHOPS[sh].stock.some(s => s[0] === q[0])) SHOPS[sh].stock.push(q);
