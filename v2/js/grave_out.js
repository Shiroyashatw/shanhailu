'use strict';
/* V2-9U 外區的四處墓與掘出物的來歷：北山冰葬崖（寒淵）、東山懸棺壁（廢廟群）、南山銅槨（招搖）、海外潮間石墓（黑水灘）。
 * 每處兩層，照 dun_tomb.js 用 dun_gen 生成，七天換一輪；第二層的主室另有一道封住的門（冰、吊柵、銅釘、刻潮字的石門），每一種都有不缺東西也過得去的慢辦法。
 * 陪葬：每處八件具名的，一輪放四件（龕一、坑一、主室二），拿過的不再放；八件都拿過就放一般的古物。挖出來是「一件舊東西」（affix.js 的未鑑定），鑑定了才有名字與來歷。
 * 三條去路：擺家裡的架子、脫手（當地收古物的／黑市與沼地渡口）、還回去（管事或放回墓裡）。
 * 當地人的反應：北、東、南、海外各記一筆嫌隙 0–5，三以上鋪子不賣、四以上有人不跟你說話；毛民早一級，厭火民晚一級。
 * 善惡、報官照 grave.js 與 law.js；不接任何懸賞、委託。畫在 art_grave_out.js。
 * 存檔 S.yug = { g 嫌隙 {處}, si {處: { s 種子, c 這一輪, tr {層: 陷阱}, slots, gate 門開了, w 絞盤, v [封住的瘴口], open 冰化開／銅槨撬開的日子, warn, trip 這趟拿的 }},
 *   got 拿過 {件: 日}, known 鑑定過, ret 還了 {件: 日}, rg {處: 還過幾件}, cd 被看見 {處: 日}, seen 進鎮被認過 {處: 日}, mend 修墓園 {處: 日}, sold 賣給當地 {處: 日}, rep 天亮要報官的時刻 }，缺了就補。 */
const YUG_N = { CYCLE: 7, W: 5, H: 3, MAX: 5, SHUT: 3, MUTE: 4, REPORT: 10, SEEN_P: 0.4, SEEN_R: 6, LOCAL: 0.8, MEND: [30, 120], MEND_CD: 7, CLIMB: [0.5, 0.05, 0.15], VENT_R: 4, NAMED: { niche: 1, pit: 1, main: 2 }, H0: 7, H1: 18 };
const YUG_REG = { beishan: 'bei', dongshan: 'dong', nanshan: 'nan', haine: 'hai', haiwai: 'hai' };
const YUG = {
  bei: { n: '冰葬崖', map: 'hanyuan', o: O.YUG_BEI, root: [13, 32], out: [14, 33], man: [18, 34], stele0: [17, 33], who: 'yug_shuang', deal: 'hyn_barter', place: '北山', trap: 'xs_ice', orn: 0, cold: 6,
    fn: ['冰階', '冰室'], pool: { 1: [['yug_b1'], ['bsx_shi']], 2: [['yug_b1', 'bsx_shi'], ['yug_b1']] }, lord: 'yug_b2',
    text: '崖上鑿出來的石室，門用水一層一層澆成冰。夸父人把走不動的老人送到這裡，冰不化，就當他還站著。',
    stele: '「門是水澆的，不是鎖。進來看他的，帶火；看完了，把門再澆上。」' },
  dong: { n: '懸棺壁', map: 'miaoqun', o: O.YUG_DONG, root: [14, 10], out: [15, 11], man: [19, 12], stele0: [18, 11], who: 'yug_teng', deal: 'xd_shu', place: '東山', trap: 'yug_plank', orn: 1, cold: 0,
    fn: ['棧道', '棺龕'], pool: { 1: [['yug_d1'], ['dsx_xiao']], 2: [['yug_d1', 'yug_d1'], ['yug_d1', 'dsx_xiao']] }, lord: 'yug_d2',
    text: '岩壁上釘著一排木樁，樁上架著船一樣的木棺。毛民說人是坐船來的，走的時候也該有條船。繩梯垂到地上，被露水泡得發黑。',
    stele: '「梯子留著，是給來換藤的人爬的。下雨天別上。」' },
  nan: { n: '銅槨', map: 'zhaoyao', o: O.YUG_NAN, root: [62, 9], out: [63, 10], man: [67, 11], stele0: [66, 10], who: 'yug_lu', deal: 'qq2_pawner', place: '南山', trap: 'bolt', orn: 2, cold: 0,
    fn: ['銅道', '爐室'], pool: { 1: [['yug_n1'], ['nsa_bat']], 2: [['yug_n1', 'nsa_bat'], ['yug_n1']] }, lord: 'yug_n2',
    text: '紅土裡半埋著一口銅槨，大得像間屋子。澆銅的師傅們湊銅鑄的，蓋縫裡鑄了釘。要拿鏟、鎬或重兵器才撬得動。',
    stele: '「銅歸銅，火歸火。裡頭悶了多年的氣，先放一放再進。」' },
  hai: { n: '潮間石墓', map: 'heishui', o: O.YUG_HAI, root: [18, 56], out: [19, 57], man: [22, 57], stele0: [16, 57], who: 'yug_chao', deal: 'ss3_pawn', place: '海外', trap: 'xs_step', orn: 3, cold: 0,
    fn: ['水階', '石室'], pool: { 1: [['yug_h1'], ['hs2_crab']], 2: [['yug_h1', 'hs2_crab'], ['yug_h1']] }, lord: 'yug_h2',
    text: '礁石砌的矮墓，門楣嵌著一枚扇貝。漲潮時整座泡在水裡，退了潮才露出門來。',
    stele: '「潮來關門，潮去開門。門上四個字，問的是現在的水。」' }
};
const YUG_IDS = Object.keys(YUG);

/* ---------- 三十二件陪葬品：[代號尾, 名字, 品級, 本價, 斤, 來歷] ---------- */
const YUG_ITEMS = {
  bei: [
    [1, '追日陶缽', 'rare', 52, 2, '夸父人出遠門喝水的大缽，缽底畫著一顆日頭。主人走遍七個泉眼，每到一處就在缽沿刻一道。最後一道刻得很淺，是別人替他補上的。'],
    [2, '骨底冰鞋', 'blue', 34, 1, '牛骨磨的鞋底，綁在靴子下滑冰用。寒淵送信的人穿它，半天能從漁場滑到祭壇。鞋帶換過三回，結都打得一樣。'],
    [3, '魚油石燈', 'blue', 30, 2, '淺淺一盞石燈，燒的是何羅魚的油。崖上守夜的人一代傳一代，傳到沒人接手，就放進最後一位的石室裡替他照著。'],
    [4, '狼牙串', 'blue', 36, 0, '三顆狼牙穿在紅繩上。北山的獵手三人合打一頭狼，就一人留一顆；後來兩個人先後把自己的也送了回來，串成一串。'],
    [5, '桃木拐', 'rare', 48, 2, '整枝桃木削的拐杖，杖頭還留著一朵木刻的桃花。夸父人說祖先的手杖化成了桃林，所以老了都要一根。這根磨得最亮。'],
    [6, '雪蓮銅扣', 'blue', 40, 0, '大氅領口的銅扣，鑄成一朵雪蓮。鎮北城的匠人拿它抵了一冬的炭錢，送炭的老人捨不得用，一直收在懷裡。'],
    [7, '霜紋陶鈴', 'rare', 46, 1, '掛在石室門口的陶鈴，冰一裂它就先響。守崖的人聽鈴聲補水澆門，聽了四十年。鈴舌是後來換的，聲音低了一點。'],
    [8, '皮酒囊', 'blue', 28, 1, '氂牛皮縫的酒囊，囊口用紅布紮著。他每年長夜都提著它上崖，跟老朋友一人一口。囊裡現在還有燒酒的味道。']],
  dong: [
    [1, '梳毛木梳', 'rare', 44, 0, '毛民梳頭髮和手臂的闊齒梳，黃楊木的。一家人輪著用，梳背刻了每個人的名字，刻到梳子邊上還轉了個彎。'],
    [2, '船形木枕', 'blue', 32, 1, '跟木棺一個樣子的小枕頭，中間凹下去剛好放頭。山裡的船匠替自己做的，說先睡慣了，上船才不暈。'],
    [3, '竹節水筒', 'blue', 26, 1, '兩節青竹做的水筒，繩子是自己搓的。採藤的人一天要爬三面崖，就靠這一筒水。筒底還沾著一點茶渣。'],
    [4, '茶餅木模', 'blue', 38, 2, '壓茶餅的木模，凹處刻著一棵茶樹。竹山村頭一批茶餅就是它壓的，後來村裡換了石模，把舊的還給刻它的人。'],
    [5, '山雀陶笛', 'rare', 50, 0, '捏成山雀的陶笛，三個孔，吹起來跟真的一樣。守壁的人用它跟對面山頭說話：一聲是平安，兩聲是下雨收繩。'],
    [6, '藤編手籠', 'blue', 28, 1, '上崖時掛在腰上的小籠，裝釘子和蜜餅。編籠的人眼睛看不見了，全憑手摸，每一格卻一樣大。'],
    [7, '青漆食盒', 'rare', 48, 2, '兩層的漆盒，蓋上一片金葉子。空桑的廟祝年年挑它上山送素餅，廟荒了，盒子跟著最後一位廟祝進了木棺。'],
    [8, '繫崖銅鉤', 'blue', 34, 1, '釘在岩縫裡掛繩的銅鉤，鉤尖磨得發亮。這面壁上頭一根繩就掛在它上頭，後來的人都從這裡往上爬。']],
  nan: [
    [1, '吐火紋銅杯', 'rare', 50, 1, '厭火人喝炭酒的杯子，杯身鑄著一圈火苗。酒倒進去會自己溫起來，因為杯底夾了一層炭。是七個徒弟出師時合送師傅的。'],
    [2, '開山銅鑿', 'blue', 32, 2, '頭一個在招搖山找到銅脈的人用的鑿子。鑿口崩了又磨、磨了又崩，只剩原來的一半長。他說鑿子短了，山就矮了。'],
    [3, '赤銅鳥鈴', 'blue', 36, 1, '掛在爐邊的鳥形鈴，火候一到，熱氣推著它自己響。師傅老了聽不清楚，徒弟們就把鈴做得一年比一年大。這是最大的一只。'],
    [4, '量銅小秤', 'blue', 38, 1, '秤銅料的小秤，兩個秤盤一輕一重。管帳的人故意做歪的，好讓窮的那家多分一勺。這件事他只跟秤說過。'],
    [5, '火紋臂環', 'blue', 34, 0, '鑄銅時戴在手腕上擋火星的臂環，外圈四朵火。戴它的人左手比右手白，因為右手的那只早就送人了。'],
    [6, '紅釉油罐', 'blue', 28, 2, '點爐子用的燈油罐，紅釉是朱雀軍燒窯剩下的。兵把釉送他，他幫兵補了一整年的鍋。罐底寫著「不欠了」。'],
    [7, '匠人銅尺', 'rare', 46, 1, '澆銅槨用的銅尺，每一寸都是照師傅的手指定的。南山的鋪子到現在還照這個寸，只是沒人知道是誰的手。'],
    [8, '雙魚銅鎖', 'rare', 52, 1, '兩條魚頭碰頭的銅鎖，沒有鑰匙，轉對了魚眼就開。做鎖的人說，忘得掉的才需要鎖。鎖裡頭是空的。']],
  hai: [
    [1, '貝殼風鈴', 'rare', 44, 0, '四枚扇貝串的風鈴，掛在船屋窗口的。看潮的人出海前晃一下，回來再晃一下。最後一回只晃了一下，家裡人把它送到這裡。'],
    [2, '潮汐石盤', 'rare', 54, 3, '刻著漲落時刻的石盤，中間插一根針看影子。三身國的石匠照黑水的潮刻的，兩邊的人從此不必再吵幾點開船。'],
    [3, '白羽帽飾', 'blue', 32, 0, '羽民插在帽子上的一支白羽，底下綴一顆藍石。飛不動的那年，她把羽毛拔下來送人，說風認得它，會帶路。'],
    [4, '珊瑚髮簪', 'blue', 36, 0, '銅簪上接一枝紅珊瑚。潛水的人從黑水底帶上來的，在水下待了三口氣的工夫。戴它的人一輩子沒下過水。'],
    [5, '船錨石墜', 'blue', 28, 2, '小船用的石錨，磨成人能掛在脖子上的大小。老船工上岸以後睡不穩，掛著它說這樣才不會漂走。'],
    [6, '大螺號', 'blue', 34, 1, '霧天吹給船聽的大螺，吹口包了一圈銅。黑水渡還沒有燈的時候，全靠它。吹號的人耳朵不好，一直以為自己吹得很小聲。'],
    [7, '海圖陶板', 'blue', 40, 2, '一塊燒硬的陶板，刻著黑水到三座島的水路。紅點是能歇腳的礁石。有一個點塗掉了，旁邊刻著「已經沉了，別去」。'],
    [8, '珍珠線軸', 'blue', 38, 0, '補網用的線軸，兩頭各嵌一顆小珍珠。他一天補一張網，換一顆珠子，攢了兩顆就不攢了，說夠好看了。']]
};
const YUG_BY = {};   // 代號 → { q 處, n, g 品級, t 來歷 }
for (const q of YUG_IDS) for (const [i, n, g, v, w, t] of YUG_ITEMS[q]) {
  const id = `yug_${q}${i}`; ITEMS[id] = { n, t: 'valuable', v, w, ic: id, desc: t }; YUG_BY[id] = { q, n, g, t };
}
const yugOf = (it) => (it && YUG_BY[it.id]) || null;
const YUG_OLD = '一件舊東西', YUG_DIRT = '裹著土，看不出是什麼人的東西。鑑定了才知道來歷。';
{ const F0 = afName; afName = function (it) { return it && it.u && yugOf(it) ? YUG_OLD : F0.apply(this, arguments); }; }
{ const F0 = itemFx; itemFx = function (it) { return it && it.u && yugOf(it) ? YUG_DIRT : F0.apply(this, arguments); }; }
{ const F0 = afTip; afTip = function (it) { return it && it.u && yugOf(it) ? '' : F0.apply(this, arguments); }; }   // 不是穿的，那句「看不出詞綴」不適用

/* ---------- 存檔 ---------- */
function yugS() {
  const s = S.yug || (S.yug = {}); for (const k of ['g', 'si', 'got', 'known', 'ret', 'rg', 'cd', 'seen', 'mend', 'sold']) if (!s[k]) s[k] = {};
  return s;
}
function yugSi(q) { const s = yugS().si; return s[q] || (s[q] = { s: (rnd() * 1e9) | 0, c: -1, tr: {}, slots: {}, gate: 0, w: 0, v: [], open: -99, trip: [] }); }
const yugCyc = () => Math.floor((S.t - 360) / 1440 / YUG_N.CYCLE);
const yugG = (q) => (S && S.yug && S.yug.g && S.yug.g[q]) || 0;
const yugHere = () => YUG_REG[(MAPS[mapId()] || {}).region] || '';   // 這張戶外圖算哪一處的地頭
const yugF = () => +mapId().slice(-1);
const yugIn = () => { const q = S && mapId().startsWith('yug') ? mapId().slice(3, -1) : ''; return YUG[q] ? q : ''; };
function yugGrudge(q, d, why) {
  const s = yugS(), a = yugG(q), b = clamp(a + d, 0, YUG_N.MAX); s.g[q] = b; if (a === b) return;
  log(`${YUG[q].place}的人${d > 0 ? '記下了你' : '對你的嫌隙消了些'}：${why}（嫌隙 ${b}／${YUG_N.MAX}）。`, d > 0 ? 'bad' : 'good');
  if (d > 0 && a < YUG_N.SHUT && b >= YUG_N.SHUT) log(`消息傳開了，${YUG[q].place}多半的鋪子不會再賣東西給你。把東西還回去，或是出錢出力修墓園。`, 'bad');
}

/* ---------- 被看見：照 grave.js 的 graveWatch（白天看視線，夜裡摸黑只看得到三格） ---------- */
function yugCaught(q, ws) {
  const s = yugS(); s.rep = s.rep || S.t;
  for (const w of ws) { markOn(w, 'warn', 4000); UI.emote(w, w.def === YUG[q].who ? '那裡有人睡著！' : '你在做什麼！'); }
  log(`${eName(ws[0])}看見你在動${YUG[q].n}！天亮之後一定會去報官。`, 'bad'); UI.stopAuto();
  if (s.cd[q] !== day()) { s.cd[q] = day(); yugGrudge(q, 1, '有人親眼看見你動了墓'); }
}
function yugSpend(q, mins) {
  let seen = 0;
  for (let m = 0; m < mins; m += 10) { if (!passTime(Math.min(10, mins - m), {})) return 'stop'; const ws = graveWatch().ws; if (ws.length && !seen) { seen = 1; yugCaught(q, ws); } }
  return seen ? 'seen' : 'ok';
}
{ const F0 = dawn; dawn = function () { F0.apply(this, arguments); const s = S && S.yug; if (s && s.rep && s.rep < S.t) { s.rep = 0; addW('grave_rob', null, YUG_N.REPORT); } }; }

/* ---------- 敵人：每處一種俑、一位守墓的，另一種是當地現成的 ---------- */
{
  const yong = (n, o) => Object.assign({ name: n, g: '俑', lv: 34, hp: 46, dmg: [6, 9], heavy: [14, 18], spd: 6, armor: 7, pat: ['guard', 'atk', 'charge', 'atk'] }, o);
  const lord = (n, o) => Object.assign({ name: n, g: '守', lv: 48, hp: 130, dmg: [8, 12], heavy: [19, 25], spd: 7, armor: 7, boss: true, pat: ['guard', 'atk', 'charge', 'atk'] }, o);
  Object.assign(FOE, {
    yug_b1: yong('冰俑', { armor: 8, spd: 5 }), yug_d1: yong('木俑', { armor: 5, spd: 8, hp: 42 }), yug_n1: yong('銅俑', { armor: 10, hp: 44 }), yug_h1: yong('礁石俑', { armor: 8, hp: 50, spd: 5 }),
    yug_b2: lord('守冰的石人', { armor: 8, hp: 140 }), yug_d2: lord('守壁的木人', { armor: 5, spd: 9 }), yug_n2: lord('守爐的銅人', { armor: 10, hp: 120 }), yug_h2: lord('守潮的石人', { hp: 135 })
  });
  for (const id of ['yug_b1', 'yug_d1', 'yug_n1', 'yug_h1', 'yug_b2', 'yug_d2', 'yug_n2', 'yug_h2']) { FOE_SPR[id] = { zz: id }; if (typeof WN_KIND !== 'undefined') WN_KIND[id] = 'bone'; }
}
TRAPS.yug_plank = { name: '朽板', hpPct: 0.1, fat: 4 }; TRAP_DESC.yug_plank = '棧道上兩塊木板爛穿了，底下是空的，踩上去整條腿會卡進去。';
const YUG_TRI = { xs_ice: 0, yug_plank: 1, bolt: 2, xs_step: 3 };

/* ---------- 格局 ---------- */
const YUGF = {};
function yugLayout(q, f) {
  const Q = YUG[q], t = yugSi(q), key = `${q}:${t.s}:${t.c}:${f}`, id = q + f; if (YUGF[id] && YUGF[id].key === key) return YUGF[id];
  const t1 = DLOOT[f === 1 ? 't2' : 't3'], t2 = DLOOT.t3, fixed = f === 1 ? [{ floor: 1, kind: 'slot', slot: 'niche' }] : [{ floor: 2, kind: 'slot', slot: 'pit' }, { floor: 2, kind: 'slot', slot: 'main', at: 'boss' }];
  let F = null;
  for (let a = 0; a < 40; a++) {   // 小格子偶爾排不出空房放陪葬，換一個起點再排
    F = SHL_DUNGEN.gen({ w: YUG_N.W, h: YUG_N.H, open: .62, loop: .1, minMain: 4, pool: Q.pool[f], nMon: 2, minFromUp: a < 20 ? 2 : 1, boss: f === 2 ? [Q.lord] : null, next: false, modeOf,
      content: { chest: 1, elite: 0, event: 0, gather: 0, trap: 2, rest: 0, lockP: DCH.lockP, upP: 0, eqP: DCH.eqP, loot: t1.eq, lootUp: t2.eq, silver: t1.silver, mats: t1.mats.filter(([i]) => ITEMS[i]), rare: [], rareUp: [], events: [], traps: [Q.trap], gatherList: [], fixed } },
    (i) => h2(i, f * 7919 + t.c * 31 + a * 101, t.s));
    if (F.mons.length > (f === 2 ? 1 : 0) && fixed.every(x => F.rooms.some(r => r.k === 'slot' && r.d.slot === x.slot))) break;
  }
  const W = F.w, ci = (c) => c[1] * W + c[0], bxy = (c) => [DOX + (c % W) * DCW, DOY + ((c / W) | 0) * DCH_];
  // 主室的門：每一條通到主室的路口都封上
  F.gates = [];
  if (F.boss) { const c = ci(F.boss), [bx, by] = bxy(c); if (F.link[c] & 1) F.gates.push([bx + DCW - 1, by + 3]); if (F.link[c] & 2) F.gates.push([bx + 4, by + DCH_ - 1]); if (F.boss[0] && F.link[c - 1] & 1) F.gates.push([bx, by + 3]); if (F.boss[1] && F.link[c - W] & 2) F.gates.push([bx + 4, by]); }
  // 空的房：不是樓梯、主室、箱子、陪葬、陷阱
  const used = new Set([F.up, F.down, F.boss].filter(Boolean).map(ci)); for (const r of F.rooms.concat(F.traps)) used.add(ci([r.x, r.y]));
  F.plain = []; for (let c = 0; c < W * F.h; c++) if (F.cell[c] === '2' && !used.has(c)) F.plain.push(c);
  const side = (c) => { const [bx, by] = bxy(c); return [bx + 2, by + 1]; }, up = side(ci(F.up));
  if (q === 'dong' && f === 2) F.winch = F.plain.length ? side(F.plain[0]) : up;
  if (q === 'nan' && f === 2) F.vents = F.plain.slice(0, 2).map(side).concat([up]).slice(0, 2);
  F.key = key; F.t1 = t1; return (YUGF[id] = F);
}
const yugSlotV = (q, kind) => YUG_I[q] * 2 + ((yugSi(q).slots[kind] || []).length ? 0 : 1);
function yugBuild(q, f) {
  const Q = YUG[q], t = yugSi(q), F = yugLayout(q, f), N = MW * MH, hs = (x, y, s) => h2(x, y, t.s + f * 31 + s), W = F.w;
  GR = new Uint16Array(N).fill(G.DROCK); OB = new Uint16Array(N).fill(O.DWALL); ZN = new Int16Array(N).fill(-1); BIN = new Int16Array(N).fill(-1); ROAD = new Uint8Array(N); LIGHTS.length = 0;
  const dig = (x, y, room) => { const k = K(x, y); if (OB[k] === 0 && GR[k] === G.KBRICK) return; OB[k] = 0; GR[k] = room ? G.KBRICK : G.ASH; }, slick = [];
  for (let c = 0; c < W * F.h; c++) {
    const bx = DOX + (c % W) * DCW, by = DOY + ((c / W) | 0) * DCH_;
    if (F.cell[c] === '2') for (let y = 1; y <= 5; y++) for (let x = 1; x <= 6; x++) { if (q !== 'bei' && (x === 1 || x === 6) && (y === 1 || y === 5) && hs(bx + x, by + y, 2) < .4) continue; dig(bx + x, by + y, 1); }
    if (F.cell[c] !== '0') dig(bx + 4, by + 3, 0);
    if (F.link[c] & 1) for (let x = 4; x <= DCW + 4; x++) dig(bx + x, by + 3, 0);
    if (F.link[c] & 2) for (let y = 3; y <= DCH_ + 3; y++) dig(bx + 4, by + y, 0);
    // 冰葬崖的滑冰地：空房中間一塊，留一圈好走的邊（四角不挖成牆，繞得過去）
    if (q === 'bei' && F.plain.includes(c)) for (let y = 2; y <= 4; y++) for (let x = 2; x <= 5; x++) slick.push(K(bx + x, by + y));
  }
  for (const k of slick) GR[k] = G.BSX_SLICK;
  for (let c = 0; c < W * F.h; c++) {   // 擺設：靠牆，不在路口那一排；滑冰的房不擺，繞的邊要留著
    if (F.cell[c] !== '2' || (q === 'bei' && F.plain.includes(c))) continue; const bx = DOX + (c % W) * DCW, by = DOY + ((c / W) | 0) * DCH_;
    for (const x of [1, 6]) for (const y of [1, 5]) { const k = K(bx + x, by + y); if (!OB[k] && GR[k] === G.KBRICK && hs(bx + x, by + y, 3) < .55) { OB[k] = O.YUG_ORN; OVAR[k] = Q.orn * 2 + (hs(bx + x, by + y, 4) < .5 ? 0 : 1); if (q === 'bei' && OVAR[k] === 1) LIGHTS.push({ x: bx + x, y: by + y, r: 2.4, o: O.YUG_ORN }); } }
  }
  const at = (c, o) => { OB[K(...cellXY(c))] = o; };
  at(F.up, O.DYUP); if (F.down) at(F.down, O.DYDN);
  for (const rm of F.rooms) { const k = chestK(rm); if (rm.k === 'chest') OB[k] = O.CHEST; if (rm.k === 'slot') { OB[k] = O.YUG_SLOT; OVAR[k] = yugSlotV(q, rm.d.slot); } }
  if (f === 2 && !t.gate) for (const [x, y] of F.gates) { OB[K(x, y)] = O.YUG_GATE; OVAR[K(x, y)] = YUG_I[q]; }
  if (F.winch) { OB[K(...F.winch)] = O.YUG_WINCH; OVAR[K(...F.winch)] = t.gate ? 1 : 0; }
  if (F.vents) F.vents.forEach((p, i) => { OB[K(...p)] = O.YUG_VENT; OVAR[K(...p)] = t.v[i] ? 1 : 0; });
  const st = t.tr[f] || []; F.traps.forEach((tr, i) => { if (st[i] === 2) { const k = K(...cellXY([tr.x, tr.y])); OB[k] = O.YUG_TRAP; OVAR[k] = YUG_TRI[tr.k]; } });
}
function yugInit(q, f) {
  const F = yugLayout(q, f);
  for (const m of F.mons) {
    const [hx, hy] = cellXY(m.home), route = m.mode === 'patrol' && m.route ? m.route.map(cellXY) : null;
    m.foes.forEach((id, i) => {
      const p = i ? freeNear(hx, hy) : [hx, hy]; if (!p) return;
      const e = spawnFoe(id, p[0], p[1]); Object.assign(e, { dun: 1, deep: 1, grp: m.g, hx: p[0], hy: p[1], ri: 1, boss: m.boss ? 1 : 0, gold: 0 }); if (route) e.route = route;
      if (!i && m.boss) { const B = DLOOT.boss.small; e.inv.push(lootEq(B.eq)); e.gold = ri(B.silver[0], B.silver[1]); }
    });
  }
  for (const rm of F.rooms) {
    if (rm.k !== 'chest') continue; const d = rm.d, items = [{ id: 'gold', n: d.silver }];
    if (d.eq) items.push(lootEq(F.t1.eq)); else if (d.mat) items.push(chestMat(d.mat));
    S.cont[chestK(rm)] = { items, lock: d.lock ? 1 : 0, lock0: 0, z: -1, free: 0, holy: 0, evid: 0 };
  }
}
for (const q of YUG_IDS) for (const f of [1, 2]) MAPS['yug' + q + f] = { name: YUG[q].n + '・' + YUG[q].fn[f - 1], cold: YUG[q].cold, ground: q === 'bei' ? yugIceGround : null, build: () => yugBuild(q, f), init: () => yugInit(q, f), key: () => `yug:${q}:${yugSi(q).s}:${yugSi(q).c}:${f}` };
// 裡面冷：地城平常會慢慢回暖，冰葬崖不會
{ const F0 = coldRate; coldRate = function () { const r = F0.apply(this, arguments); return S && P && yugIn() === 'bei' ? Math.max(r, YUG.bei.cold) : r; }; }

/* ---------- 進出 ---------- */
// 一輪放哪幾件：沒拿過的照種子排；都拿過了放一般的古物
function yugFill(q) {
  const t = yugSi(q), s = yugS(), left = YUG_ITEMS[q].map(r => `yug_${q}${r[0]}`).filter(id => !s.got[id]).sort((a, b) => h2(strH(a) & 4095, t.c, t.s) - h2(strH(b) & 4095, t.c, t.s)); t.slots = {};
  for (const kind in YUG_N.NAMED) t.slots[kind] = Array.from({ length: YUG_N.NAMED[kind] }, () => { const id = left.shift(); return id ? { id, n: 1, st: 'tomb', q: YUG_BY[id].g, u: 1 } : { id: kind === 'niche' ? 'relic_lo' : 'relic_mid', n: 1, st: 'tomb' }; });
}
function yugEnter(q) {
  passTime(10, { safe: 1 }); if (S.over || S.arrest) return; const t = yugSi(q), c = yugCyc();
  if (t.c !== c) { t.c = c; t.tr = {}; t.gate = t.w = 0; t.v = []; yugFill(q); if (S.maps) for (const f of [1, 2]) delete S.maps['yug' + q + f]; }
  t.trip = []; t.warn = 0; gotoMap('yug' + q + 1, ...cellXY(yugLayout(q, 1).up));
  log({ bei: '你踩著冰階往下走，呼出來的氣一下就結成霜。', dong: '你抓著繩梯翻上棧道，風從木棺底下穿過去，呼呼地響。', nan: '你從撬開的縫裡鑽進去，銅壁又熱又悶，喉嚨發澀。', hai: '你彎腰鑽進石門，腳下的石階還淌著海水。' }[q], 'sys');
  if (!lightVal()) log('裡頭很暗，只看得見身邊兩格。', 'bad');
}
function yugOut(q, wash) { gotoMap(YUG[q].map, ...YUG[q].out); if (!wash) log(`你從${YUG[q].n}出來了。`, 'sys'); save(); UI.refresh(); }
{ const F0 = dunRecall; dunRecall = function () { const q = yugIn(); if (q) { yugOut(q); return true; } return F0.apply(this, arguments); }; }
{ const F0 = dunScroll; dunScroll = function () {
  const q = yugIn(); if (!q) return F0.apply(this, arguments); if (!countItem('scroll_back')) return;
  log('你展開回程卷軸，低聲念起上頭的字……'); if (!dunChannel(DSTP.scroll)) { if (!S.over) log(DS.log.scrollBreak, 'bad'); return; } takeItems('scroll_back', 1); yugOut(q);
}; }
const yugPry = () => countItem('shovel') > 0 || countItem('pickaxe') > 0 || (!!P.eq.main && ITEMS[P.eq.main].wtype === 'fu');
const yugRain = () => /rain|downpour|storm|sleet|hail|snow|blizzard/.test(wxHere()) || (typeof wxIs === 'function' && wxIs('thunder', 'strike'));
const yugTide = (t) => { const e = ygOf('heishui'); return (e && e.id === 'chao' && e.p === 1) || ['low', 'fall'].includes(hs2Tide(t)); };
const yugClimbP = () => clamp(YUG_N.CLIMB[0] + (attrVal('shen') - 10) * YUG_N.CLIMB[1] + (raceMod(P, 'light') > 0 ? .5 : 0), .1, .95);
// 現在進不進得去：[做什麼, 分鐘, 缺什麼]
function yugDoor(q) {
  const t = yugSi(q);
  if (q === 'bei') return t.open === day() ? ['走進去', 0, ''] : ['把冰門烤化', 20, xnTorch() ? '' : '點著的火把或提燈'];
  if (q === 'dong') return [`順著繩梯爬上去（成功率 ${Math.round(yugClimbP() * 100)}%）`, 20, mountRiding() ? '先下坐騎，牠爬不了繩梯' : yugRain() ? '等雨雪停了再爬，繩子濕滑' : ''];
  if (q === 'nan') return t.open === yugCyc() ? ['鑽進去', 0, ''] : ['撬開銅蓋', 30, yugPry() ? '' : '鐵鏟、礦鎬或斧錘一類的重兵器'];
  return ['從石門下去', 0, yugTide() ? '' : '等退潮（00–06、12–18 點），現在整座泡在水裡'];
}
function yugGo(q) {
  const [act, mins, need] = yugDoor(q), t = yugSi(q); if (need) return log(`${YUG[q].n}：${need}。`, 'bad');
  actRing(Math.max(10, mins), q === 'dong' ? '爬繩梯' : act, () => {
    if (yugSpend(q, Math.max(10, mins)) === 'stop') return;
    if (q === 'bei' && mins) { t.open = day(); log('冰一層一層化開，水流了一地，馬上又結成薄冰。門開了，明天之前它會再凍上。', 'sys'); }
    if (q === 'nan' && mins) { t.open = yugCyc(); log('銅蓋「嘎」的一聲翹起一道縫，一股悶了多年的熱氣衝出來。', 'sys'); }
    if (q === 'dong' && rnd() >= yugClimbP()) { const n = Math.round(maxHp() * YUG_N.CLIMB[2]); P.hp -= n; P.fat = Math.min(100, (P.fat || 0) + 5); UI.float(P.x, P.y, '-' + n, '#ff7a6b'); log(`爬到一半手一滑，你摔回地上（生命 −${n}）。`, 'bad'); if (P.hp <= 0) playerDie('從懸棺壁摔下來'); return UI.refresh(); }
    yugEnter(q);
  }, { crime: true });
}
// 還回去：q 處的東西全還。how＝'who' 交給管事、'tomb' 放回墓裡
const yugMine = (q) => P.inv.filter(it => yugOf(it) && yugOf(it).q === q);
function yugReturn(q, how, only) {
  const s = yugS(), L = yugMine(q).filter(it => !only || it.id === only); if (!L.length) return 0;
  for (const it of L) { P.inv.splice(P.inv.indexOf(it), 1); s.ret[it.id] = day(); } fixEq(); s.rg[q] = (s.rg[q] || 0) + L.length;
  for (let i = 0; i < Math.min(L.length, 3); i++) lawDeed('return_grave', true);
  const e = S.ents.find(x => x.def === YUG[q].who); if (how === 'who' && e) e.aff = Math.min(100, (e.aff || 0) + 5 * L.length);
  log(how === 'who' ? `你把 ${L.length} 件東西交給${DEF[YUG[q].who].n}。` : `你把 ${L.length} 件東西放回原來的地方。`, 'good');
  yugGrudge(q, how === 'who' ? -2 : -1, how === 'who' ? '東西當面還了' : '東西悄悄回到了墓裡'); UI.refresh(); return L.length;
}
for (const q of YUG_IDS) {
  const Q = YUG[q];
  Object.assign(ODEF[Q.o], {
    use() {
      const [act, mins, need] = yugDoor(q), mine = yugMine(q), g = yugG(q);
      UI.choice(Q.n, `${Q.text}${g ? `\n${Q.place}的人對你的嫌隙：${g}／${YUG_N.MAX}。` : ''}${need ? `\n現在進不去：${need}。` : '\n進去拿東西是盜墓；被看見，天亮就有人報官。'}`,
        [[need ? '' : `${act}${mins ? `・${mins} 分` : ''}`, need ? null : () => yugGo(q)], [mine.length ? `把東西放回門裡（${mine.length} 件）` : '', mine.length ? () => yugReturn(q, 'tomb') : null]].filter(x => x[0]));
    },
    hint() { const d = yugDoor(q); return { how: '撞上去', act: '看' + Q.n, t: '', st: d[2] ? '' : '進得去', off: false, need: d[2] }; }
  });
}
ODEF[O.YUG_STELE].use = (x, y, k) => { const q = YUG_IDS[OVAR[k] || 0]; UI.info(YUG[q].n + '的碑', `${YUG[q].stele}\n底下補了一行小字：「拿了的，送回來就好。${DEF[YUG[q].who].n}白天都在。」`); };
ODEF[O.YUG_STELE].hint = () => ({ how: '撞上去', act: '看碑', t: '', st: '', off: false });
ODEF[O.YUG_ORN].use = (x, y, k) => log(['一根冰柱，凍得透亮。', '一盞冰燈，芯子不知道是誰添的油。', '藤架上掛著乾了的茶葉。', '空的陶罐，罐口蓋著一片葉子。', '一棵銅樹，每片葉子都是手敲的。', '一面銅鼓，擦過的地方還亮著。', '一叢紅珊瑚，長在石縫裡。', '一枚大貝，裡頭托著一顆石珠。'][OVAR[k] || 0]);
ODEF[O.YUG_ORN].hint = () => ({ how: '撞上去', act: '看', t: '', st: '', off: false });

/* ---------- 走在裡面：滑冰、陷阱、樓梯 ---------- */
function yugTraps(q) {
  const f = yugF(), F = yugLayout(q, f), t = yugSi(q), st = t.tr[f] || (t.tr[f] = []); let hit = false;
  F.traps.forEach((tr, i) => {
    const k = K(...cellXY([tr.x, tr.y])), s = st[i] || 0; if (s >= 2) return;
    if (k === K(P.x, P.y)) { st[i] = 3; trapSpring(tr.k); hit = true; return; }
    if (s || !VIS[k] || mdist({ x: k % MW, y: (k / MW) | 0 }, P) > TR.range) return; st[i] = 1;
    if (rnd() < Math.min(TR.detMax, trapDetP() * (auto ? 1 : CAREFUL))) { st[i] = 2; mapSet(k, O.YUG_TRAP, YUG_TRI[tr.k]); gainProf('tanyou', 2); log(dtx(DS.log.spot, { name: TRAPS[tr.k].name }), 'good'); UI.stopAuto(); }
  });
  return hit;
}
ODEF[O.YUG_TRAP].use = (x, y, k) => {
  const q = yugIn(), f = yugF(), F = yugLayout(q, f), i = F.traps.findIndex(tr => K(...cellXY([tr.x, tr.y])) === k); if (i < 0) return;
  const kind = F.traps[i].k, T = TRAPS[kind], done = () => { yugSi(q).tr[f][i] = 3; mapSet(k, 0); };
  UI.choice(T.name, `${TRAP_DESC[kind] || TOMB_TRAP_DESC[kind]}\n拆的時候手一滑就會觸發。不想冒險，就繞開走別條路。`, [
    [`拆（${DSTP.disarm * DSTEP} 分鐘・成功率 ${Math.round(trapDisP() * 100)}%）`, () => actRing(DSTP.disarm * DSTEP, '拆機關', () => {
      if (!dunChannel(DSTP.disarm)) { if (!S.over) log(DS.log.broke, 'bad'); return; } done(); gainProf('tanyou', 3);
      if (rnd() < trapDisP()) log(dtx(DS.log.disarm, { name: T.name }), 'good'); else { log(DS.log.disarmFail, 'bad'); trapSpring(kind); } })],
    ['硬闖過去（照樣觸發）', () => { done(); trapSpring(kind); if (!S.over) tryMove(x - P.x, y - P.y); }]]);
};
ODEF[O.YUG_TRAP].hint = () => ({ how: '撞上去', act: '拆機關', t: '', st: '', off: false });
{ const F0 = mapStepped; mapStepped = function () {
  const q = yugIn(); if (!q) return F0.apply(this, arguments); if (S.over || S.arrest || PANEL || P._away) return;
  if (GR[K(P.x, P.y)] === G.BSX_SLICK) bsxSlide(...(P.face || [0, 0]));
  if (yugTraps(q)) return; const o = OB[K(P.x, P.y)], f = yugF(), Q = YUG[q];
  const go = (g, at) => () => { passTime(6, { safe: 1 }); if (S.over || yugIn() !== q) return; gotoMap('yug' + q + g, ...cellXY(at)); log(`你到了${Q.fn[g - 1]}。`, 'sys'); };
  if (o === O.DYUP) return UI.choice(f === 1 ? '出口' : '上樓梯', f === 1 ? '外頭的光從這裡照進來。' : `往上一層，回到${Q.fn[0]}。`, [[f === 1 ? '回到外頭' : '上到' + Q.fn[0], f === 1 ? () => { passTime(6, { safe: 1 }); if (!S.over && yugIn() === q) yugOut(q); } : go(1, yugLayout(q, 1).down)]]);
  if (o === O.DYDN) return UI.choice('下樓梯', `再往裡就是${Q.fn[1]}。`, [['下到' + Q.fn[1], go(2, yugLayout(q, 2).up)]]);
}; }
// 元素物件（elem2.js）不擺在沒看出來的陷阱上，也不佔滑冰房的四角
{ const F0 = ylTrapKs; ylTrapKs = function () { const q = yugIn(); return q ? yugLayout(q, yugF()).traps.map(t => K(...cellXY([t.x, t.y]))) : F0.apply(this, arguments); }; }
{ const F0 = xsKeep; xsKeep = function () {
  if (yugIn() !== 'bei') return F0.apply(this, arguments); const F = yugLayout('bei', yugF()), r = [];
  for (const c of F.plain) for (const x of [1, 6]) for (const y of [1, 5]) r.push(K(DOX + (c % F.w) * DCW + x, DOY + ((c / F.w) | 0) * DCH_ + y)); return r;
}; }
KILL_HOOKS.push((e) => { if (e.boss && yugIn()) log('守墓的倒下了，主室裡只剩你的腳步聲。', 'good'); });

/* ---------- 四處各自的機關 ---------- */
// 門擋視線：看不到裡頭、守墓的也看不到你，才能安心在門口做事
{ const F0 = sightBlock; sightBlock = function (k) { return OB[k] === O.YUG_GATE || F0.apply(this, arguments); }; }
function yugGateOpen(q) { const t = yugSi(q), F = yugLayout(q, 2); t.gate = 1; for (const [x, y] of F.gates) mapSet(K(x, y), 0); if (F.winch) mapSet(K(...F.winch), O.YUG_WINCH, 1); UI.refresh(); }
function yugWork(mins, label, fat, done) { actRing(mins, label, () => { if (!passTime(mins, {})) { if (!S.over) log('你停了手。', 'bad'); return; } P.fat = clamp((P.fat || 0) + fat, 0, 100); if (yugIn()) done(); UI.refresh(); }); }
const YUG_TIDES = { high: '滿', rise: '漲', fall: '退', low: '枯' };
Object.assign(ODEF[O.YUG_GATE], {
  use() {
    const q = yugIn(), open = (m) => () => { yugGateOpen(q); log(m, 'good'); }; if (!q) return;
    if (q === 'bei') { const L = xnTorch(); return UI.choice('冰門', '主室的門口也澆了一層冰，比外頭的厚。' + (L ? '' : '\n沒有點著的火，只能一下一下敲。'), [[L ? '拿火烤化・20 分' : '', L ? () => yugWork(20, '烤冰', 0, open('冰化成一灘水，門開了。')) : null], ['慢慢敲開・1 小時（累）', () => yugWork(60, '敲冰', 15, open('最後一塊冰掉下來，門開了。'))]].filter(x => x[0])); }
    if (q === 'dong') return UI.choice('吊著的木柵', '木柵用一根繩吊著，繩子往牆裡鑽，另一頭不知道接在哪。找得到絞盤就省力。', [['用肩膀硬頂上去・1 小時（累）', () => yugWork(60, '頂木柵', 20, open('你把木柵頂上去，拿木樁卡住。'))]]);
    if (q === 'nan') { const L = yugPry(); return UI.choice('銅釘門', '門上一排排銅釘，縫裡灌過銅水。' + (L ? '' : '\n手邊沒有好撬的東西，只能一顆一顆磨。'), [[L ? '撬開・20 分' : '', L ? () => yugWork(20, '撬門', 5, open('銅釘一顆顆蹦出來，門鬆了。')) : null], ['把釘子一顆一顆磨掉・1 小時（累）', () => yugWork(60, '磨銅釘', 15, open('最後一顆釘子掉在地上，門鬆了。'))]].filter(x => x[0])); }
    UI.choice('刻著四個字的石門', '門上嵌著四顆圓石，刻著「漲、滿、退、枯」。碑上說：門問的是現在的水。', Object.keys(YUG_TIDES).map(w => [`按下「${YUG_TIDES[w]}」`, () => {
      passTime(4, {}); if (S.over || yugIn() !== q) return; if (w === hs2Tide()) return open('四顆圓石一齊沉進去，石門慢慢讓開。')();
      const n = Math.round(maxHp() * .08); P.hp = Math.max(1, P.hp - n); UI.float(P.x, P.y, '-' + n, '#7ac8e8'); elOn(P, 'wet', null); log(`門縫噴出一股冷水，把你沖得撞在牆上（生命 −${n}，渾身濕透）。圓石又彈了回來。`, 'bad'); UI.refresh();
    }]));
  },
  hint() { return { how: '撞上去', act: { bei: '化開冰門', dong: '看木柵', nan: '撬銅釘門', hai: '看石門' }[yugIn()] || '看', t: '', st: '', off: false }; }
});
Object.assign(ODEF[O.YUG_WINCH], {
  use() { const q = yugIn(); if (!q) return; if (yugSi(q).gate) return log('絞盤已經轉到底了，木柵吊得高高的。'); yugWork(10, '轉絞盤', 5, () => { yugGateOpen(q); log('絞盤嘎吱嘎吱地轉，遠處的木柵升了上去。', 'good'); }); },
  hint() { const on = yugIn() && yugSi(yugIn()).gate; return { how: '撞上去', act: '轉絞盤', t: on ? '' : '10 分', st: on ? '木柵已經升起來了' : '', off: !!on }; }
});
Object.assign(ODEF[O.YUG_VENT], {
  use(x, y, k) { const q = yugIn(); if (!q) return; const i = (yugLayout(q, yugF()).vents || []).findIndex(p => K(...p) === k); if (i < 0) return; if (yugSi(q).v[i]) return log('瘴口封得好好的，不冒氣了。');
    yugWork(10, '封瘴口', 3, () => { yugSi(q).v[i] = 1; mapSet(k, O.YUG_VENT, 1); log('你挖了紅泥把瘴口封住，這一間的氣慢慢散了。', 'good'); }); },
  hint(k) { const on = OVAR[k] === 1; return { how: '撞上去', act: '拿泥封住', t: on ? '' : '10 分', st: on ? '封住了' : '還在冒瘴氣', off: on }; }
});
// 瘴口沒封，四格內是濃瘴（miasma.js 的累積照走，蒙面巾、祛瘴丸照樣有用）
{ const F0 = miasmaAt; miasmaAt = function (x, y) {
  if (!S || yugIn() !== 'nan' || yugF() !== 2) return F0.apply(this, arguments); const V = yugLayout('nan', 2).vents, v = yugSi('nan').v;
  return V.some((p, i) => !v[i] && Math.abs(p[0] - x) + Math.abs(p[1] - y) <= YUG_N.VENT_R) ? 2 : 0;
}; }
// 潮水回來：前半個時辰先警告，到點把人沖出去，這一趟拿的最後一件被水帶回墓裡
function yugFlood() {
  const t = yugSi('hai'), it = [...t.trip].reverse().map(id => P.inv.find(x => x.id === id)).find(Boolean); let lost = '';
  if (it) { P.inv.splice(P.inv.indexOf(it), 1); fixEq(); t.slots.main = (t.slots.main || []).concat([Object.assign({}, it, { n: 1 })]); if (yugOf(it)) delete yugS().got[it.id]; lost = `${itemName(it)}從懷裡滑出去，被水帶回了墓裡。`; }
  yugOut('hai', 1); const n = Math.round(maxHp() * .12); P.hp = Math.max(1, P.hp - n); P.fat = Math.min(100, (P.fat || 0) + 10); elOn(P, 'wet', null);
  log(`潮水從石門灌進來，把你一路沖回灘上（生命 −${n}，渾身濕透）。${lost}`, 'bad'); UI.refresh();
}
function yugTick() {
  const q = yugIn();
  if (q === 'hai') {
    if (!yugTide()) return yugFlood(); const t = yugSi('hai'), m = 360 - S.t % 720;
    if (m > 0 && m <= 60 && !t.warn && !yugTide(S.t + m)) { t.warn = 1; log(`石階底下傳來水聲，潮快回來了。再 ${m} 分鐘這裡就會淹掉。`, 'bad'); UI.stopAuto(); }
    return;
  }
  if (!q && !P._away && S.yug) yugTown();
}
{ const F0 = mapTick; mapTick = function () { F0.apply(this, arguments); if (S && P && !S.over && !S.arrest) yugTick(); }; }

/* ---------- 陪葬：龕、坑、主室 ---------- */
const YUG_SLOT_T = { niche: ['壁龕', '牆上鑿的小龕，擺著一件他常用的東西。'], pit: ['陪葬坑', '坑裡鋪著細沙，東西擺得整整齊齊。'], main: ['主室', '親友一人放一件，擺成一圈。'] };
Object.assign(ODEF[O.YUG_SLOT], {
  use(x, y, k) {
    const q = yugIn(), rm = q && yugLayout(q, yugF()).rooms.find(r => r.k === 'slot' && chestK(r) === k); if (!rm) return;
    const t = yugSi(q), kind = rm.d.slot, items = t.slots[kind] || (t.slots[kind] = []), [n, txt] = YUG_SLOT_T[kind], mine = yugMine(q);
    if (kind === 'main' && S.ents.some(e => e.boss && !e.dead)) return UI.info(n, '守墓的還站在前面，過不去。');
    const look = () => { let had = items.slice(); coffinPanel({ rec: { took: 0 }, x, y }, { items, max: items.length, title: n, note: txt,
      onTake() { const it = had.find(z => !items.includes(z)); had = items.slice(); if (it) { if (!t.trip.length) lawDeed(deedOf(1), false); t.trip.push(it.id); if (yugOf(it)) yugS().got[it.id] = day(); } mapSet(k, O.YUG_SLOT, yugSlotV(q, kind)); }, onClose() {} }); };
    if (items.length) return look(); if (!mine.length) return UI.info(n, txt + '\n已經空了。七天後再來看看。');
    UI.choice(n, txt + '\n已經空了。', [[`把東西放回去（${mine.length} 件）`, () => yugReturn(q, 'tomb')]]);
  },
  hint(k) { return { how: '撞上去', act: '看陪葬', t: '', st: OVAR[k] & 1 ? '空了' : '', off: false }; }
});

/* ---------- 鑑定：說來歷；一處八件都認出來，見聞錄多一則 ---------- */
Object.assign(SHL_LORE.CODEX, {
  yug_c_bei: { cat: '地理', title: '冰葬崖', text: '寒淵南岸有崖，夸父鑿室其上，以水為門。崖上的人都不是一家的：送信的、打獵的、燒炭的，老了約好住在一處。門口的鈴響一聲，活著的人就上來添一瓢水。' },
  yug_c_dong: { cat: '地理', title: '懸棺壁', text: '東山之壁，樁上架木為舟，凡十三具。毛民以為人乘舟而來，亦當乘舟而去。頭一具是船匠的，後面的人都是來謝他的：他替每一家都做過一條船。' },
  yug_c_nan: { cat: '地理', title: '招搖銅槨', text: '招搖之陽，有銅槨半入於土。七個徒弟各湊一爐銅，替師傅澆了這間屋子，尺寸照他的手指。蓋上原本要刻名字，七個人七種說法，最後只刻了一把尺。' },
  yug_c_hai: { cat: '地理', title: '潮間石墓', text: '黑水之灘有石墓，潮至則沒，潮退則見。裡頭住的是看潮的人，刻石盤的、吹螺的、畫海圖的，都說要睡在聽得見水的地方。門上的四個字，是他們留給後來人的考題。' }
});
function yugKnow(it) {
  const r = yugOf(it); if (!r) return; const s = yugS(); log(`${r.n}：${r.t}`, 'good'); if (s.known[it.id]) return; s.known[it.id] = day();
  const n = YUG_ITEMS[r.q].filter(x => s.known[`yug_${r.q}${x[0]}`]).length;
  if (n === 8) { loreAdd('yug_c_' + r.q, YUG[r.q].n + '八件都認出來了'); gainProf('jian', 20); } else log(`${YUG[r.q].n}的東西認出了 ${n}／8 件。`, 'sys');
}
{ const F0 = identDone; identDone = function (it) { const r = F0.apply(this, arguments); if (it && !it.u) yugKnow(it); return r; }; }

/* ---------- 四位管事：白天守在墓邊，晚上回家 ---------- */
Object.assign(DEF, {
  yug_shuang: { id: 'yug_shuang', n: '霍長夜', role: '冰葬崖守崖人', job: 'drifter', temper: 'quiet', lvl: 8, race: 'kuafu', look: { head: 'furcap', hat: '#c8d8e0', hair: '#d8d4cc', skin: 1, body: 'furcoat', cloth: '#5a7896', pants: '#3a3a48', build: 'tall', hand: 'ladle', back: 'gourd', race: 'kuafu' },
    lines: ['一天澆三回水，冰才結得牢。', '崖上住了十九位，我都叫得出名字。', '看可以，手別伸。', '太陽下山我就回村，腿不行了。'], warm: ['來，坐。今天的風他們也喜歡。', '你幫我提一桶水，我講一個他們的故事給你聽。'] },
  yug_teng: { id: 'yug_teng', n: '毛繫雲', role: '懸棺壁換藤人', job: 'drifter', temper: 'alert', lvl: 8, race: 'maomin', look: { head: 'long', hair: '#7a5634', skin: 2, body: 'vest', cloth: '#5a7a4a', pants: '#4a3a2c', build: 'thin', hand: 'staff', back: 'bundle', race: 'maomin' },
    lines: ['繩梯一年換兩回，藤要挑朝南的。', '那是我們家的船，不是你們說的棺材。', '毛民的東西，丟一根梳子都要找。', '下雨別上去，摔了我還得揹你。'], warm: ['你手腳輕，下回幫我遞藤。', '這面壁我爬了三十年，每根樁都認得我。'] },
  yug_lu: { id: 'yug_lu', n: '焦赤爐', role: '銅槨守爐人', job: 'drifter', temper: 'frank', lvl: 8, race: 'yanhuo', look: { head: 'short', hair: '#c8482a', skin: 3, body: 'apron', cloth: '#8a4a34', pants: '#3a2a2a', build: 'stout', hand: 'hammer', race: 'yanhuo' },
    lines: ['銅嘛，挖出來再鑄就是了，我不氣這個。', '氣的是你不打招呼。', '裡頭那股氣悶著，進去先封口。', '我祖師爺的手指，一根一寸，準得很。'], warm: ['想看就講一聲，我替你掀蓋子。', '火歸火，銅歸銅，人歸人，吃飯歸吃飯。'] },
  yug_chao: { id: 'yug_chao', n: '羽潮生', role: '潮間石墓看潮人', job: 'drifter', temper: 'mild', lvl: 8, race: 'yumin', look: { head: 'douli', hat: '#d8c890', hair: '#e8e0d0', skin: 1, body: 'cloak', cloth: '#4a8a94', pants: '#33505a', build: 'thin', hand: 'pole', waist: 'pouch', race: 'yumin' },
    lines: ['水，還有兩刻。快看，快走。', '海給的，海會收回去。', '門上的字，問水。答對，才進。', '他們，愛聽浪。所以，住這裡。'], warm: ['你走路輕。像羽民。', '今天的潮，好看。一起看。'] }
});
for (const q of YUG_IDS) { const d = DEF[YUG[q].who], [x, y] = YUG[q].man; Object.assign(d, { pos: [x, y], sched: [[0, x, y, 1]], look: RF_LK(d.look), per: 7 }); AFF_GIFT[d.id] = ['bread', 2]; }
Object.assign(LN_NP, lnBook({
  yug_shuang: { 'wx.snow': '下雪好，省我一桶水。', 'wx.clear': '日頭大，門化得快，今天要多澆一回。', spring: '春天最忙，冰一直想走。', winter: '冬天不用我，天自己會澆。', 'heart.wait': '那只鈴……晚上沒聽見，我睡不著。', 'heart.done': '鈴又響了。低了一點，還是它。' },
  yug_teng: { 'wx.rain': '下雨收繩，誰都不准上去。', 'wx.fog': '起霧了，吹兩聲笛子，對面就知道。', 'wx.clear': '晴天曬藤，曬到發白才能用。', summer: '夏天藤長得快，手腳也要快。', 'heart.wait': '梳子上刻的是我一家人的名字，你別弄丟。', 'heart.done': '梳子回來了。我把你的名字也想了想，沒刻，你別得意。' },
  yug_lu: { 'wx.rain': '雨打在銅上，叮叮咚咚，比唱戲好聽。', 'wx.clear': '日頭一曬，銅槨燙得能煎蛋。', summer: '夏天蹲在這裡，跟蹲爐子裡一樣。', winter: '冬天靠著銅槨打盹，背後是暖的。', 'heart.wait': '沒那把尺，我打的釘子長長短短。', 'heart.done': '尺在手，釘子又一樣長了。' },
  yug_chao: { 'wx.rain': '雨，也是水。分得清，哪個鹹。', 'wx.fog': '霧。聽浪，就好。', 'wx.clear': '今天，看得到三座島。', autumn: '秋天，潮最大。站遠點。', 'heart.wait': '風鈴，不響了。浪，少一個伴。', 'heart.done': '響了。一下，兩下。回來了。' }
}));
// 哪一位想要回哪一件：東西在你手上才開口
const YUG_HT = {
  bei: ['yug_bei7', '不響的鈴', '門口那只陶鈴，冰一裂它就先響。我聽了四十年，昨晚整夜沒聽見。……你要是看見它，還我，我不問哪來的。', '是它。我掛回去，今晚就睡得著了。'],
  dong: ['yug_dong1', '一家人的梳子', '梳背上刻著我阿公、我姑姑、我大哥的名字。那不是古物，是我家的。你還給我，壁上的事我就當沒看見。', '……連缺的那個齒都沒變。謝了。'],
  nan: ['yug_nan7', '師傅的手指', '那把銅尺不值幾個錢，可是整個南山的寸都從它來的。我正要重打一批釘，沒尺，怎麼打都不對。', '對，就是這個寸！明天起，南山的釘子又一樣長了。'],
  hai: ['yug_hai1', '回來晃一下', '風鈴。出門晃一下，回來晃一下。最後一回，只晃了一下。……拿來，我替她晃。', '叮。……好，她回來了。']
};
for (const q of YUG_IDS) { const [id, t, say, done] = YUG_HT[q];
  HEART[YUG[q].who] = { t, get aff() { return S && P && countItem(id) ? 1 : 999; }, say, want: { give: id, n: 1 }, hint: `把${ITEMS[id].n}還給${DEF[YUG[q].who].n}`, done, gift: { gold: 20 }, fn() { const s = yugS(); s.ret[id] = day(); s.rg[q] = (s.rg[q] || 0) + 1; yugGrudge(q, -2, '最要緊的那一件還了'); } }; }
function yugSync() {
  if (!S || CUR_MAP !== mapId()) return; const q = YUG_IDS.find(z => YUG[z].map === CUR_MAP); if (!q) return;
  const id = YUG[q].who, h = hour(), on = h >= YUG_N.H0 && h < YUG_N.H1, e = S.ents.find(x => x.def === id);
  if (on && !e) { const m = mkNpc(DEF[id]); m.aff = yugSi(q).aff || 0; placeNear(m, ...YUG[q].man); S.ents.push(m); }
  else if (e) { yugSi(q).aff = e.aff; if (!on && !(PANEL && PANEL.e === e) && !(HEAD && HEAD.e === e)) S.ents.splice(S.ents.indexOf(e), 1); }
  if (q === 'hai') { const k = K(...YUG.hai.root); if (OB[k] === O.YUG_HAI) OVAR[k] = yugTide() ? 0 : 1; }
  if (q === 'bei' || q === 'nan') { const k = K(...YUG[q].root); if (OB[k] === YUG[q].o) OVAR[k] = yugSi(q).open === (q === 'bei' ? day() : yugCyc()) ? 1 : 0; }
}
{ const F0 = npcSync; npcSync = function () { F0.apply(this, arguments); yugSync(); }; }

/* ---------- 外觀：四張圖各加一座、一塊碑（只清掉擋著的草木石頭） ---------- */
for (const q of YUG_IDS) {
  const Q = YUG[q], M = MAPS[Q.map], F0 = M.build; M.build = function () {
    const r = F0.apply(this, arguments), [x0, y0] = Q.root, soft = new Set([O.TREE, O.PINE, O.BUSH, O.ROCK, O.FLOWER, O.MUSHROOM, O.REED, O.DEADTREE, O.BERRY, O.HERB]);
    const put = (x, y, o, v) => { const k = K(x, y); OB[k] = o; if (v === undefined) delete OVAR[k]; else OVAR[k] = v; };
    for (let y = y0 - 1; y <= y0 + 3; y++) for (let x = x0 - 1; x <= x0 + 6; x++) if (soft.has(OB[K(x, y)]) && !NODE_AT[K(x, y)]) put(x, y, 0);
    for (let y = y0 - 1; y <= y0; y++) for (let x = x0; x <= x0 + 2; x++) put(x, y, O.WIDE); put(x0, y0, Q.o, 0); put(...Q.stele0, O.YUG_STELE, YUG_I[q]); return r;
  };
}
{ const F0 = regionName; regionName = function (x, y) { const q = YUG_IDS.find(z => YUG[z].map === mapId()); if (q && Math.abs(x - YUG[q].root[0] - 1) <= 5 && y >= YUG[q].root[1] - 3 && y <= YUG[q].root[1] + 4) return YUG[q].n; return F0.apply(this, arguments); }; }
for (const q of YUG_IDS) tpDunAdd('yug_' + q, { n: YUG[q].n, map: YUG[q].map, at: [YUG[q].root[0] + 1, YUG[q].root[1]], maps: ['yug' + q + 1, 'yug' + q + 2], groups: tpPool(YUG[q].pool), lords: [YUG[q].lord], cold: q === 'bei', poison: q === 'nan', only: YUG_ITEMS[q].filter(r => r[2] === 'rare').map(r => `yug_${q}${r[0]}`), reset: YUG_N.CYCLE,
  boss: () => { const t = S.yug && S.yug.si && S.yug.si[q]; return !!t && t.c === yugCyc() && tpKilled('yug' + q + 2); } });

for (const q of YUG_IDS) DP.SCROLL.push('yug_' + q);

/* ---------- 說話：還、修墓園、賣給當地收古物的 ---------- */
Object.assign(HB, { yug_ret: ['parcel', '歸還'], yug_mend: ['ui_coin', '修墓園'], yug_sell: ['ui_coin', '賣古物'] });
const yugMendIn = (q) => Math.max(0, (yugS().mend[q] || -99) + YUG_N.MEND_CD - day());
const yugLocalP = (it) => Math.max(1, Math.round(ITEMS[it.id].v * gradeMult(it) * (it.u ? .4 : 1) * YUG_N.LOCAL));
WK_TALK.push((e) => {
  const q = YUG_IDS.find(z => YUG[z].who === e.def); if (q) { const n = yugMine(q).length, w = yugMendIn(q); return [{ act: 'yug_ret', label: '把東西還回去', extra: n ? `${n} 件・不給錢・嫌隙 −2` : `身上沒有${YUG[q].n}的東西`, dis: !n },
    { act: 'yug_mend', label: `出錢出力修墓園・${YUG_N.MEND[0]} 兩`, extra: w ? `${w} 天後再來` : `${YUG_N.MEND[1] / 60} 小時・嫌隙 −1`, dis: !!w || P.gold < YUG_N.MEND[0] }]; }
  const d = YUG_IDS.find(z => YUG[z].deal === e.def), L = d ? yugMine(d) : []; return L.length ? [{ act: 'yug_sell', label: `賣${YUG[d].n}的東西`, extra: `${L.length} 件・約 ${L.reduce((a, it) => a + yugLocalP(it), 0)} 兩・會傳出去`, cls: 'crime' }] : [];
});
Object.assign(WK_ON, {
  yug_ret(e) { const q = YUG_IDS.find(z => YUG[z].who === e.def); if (yugReturn(q, 'who')) this.line = { bei: '「……回來了就好。我替你跟他們說一聲。」', dong: '「一件一件點過才算。……對。毛民記仇，也記這個。」', nan: '「還了就好，誰手不癢呢。下回先喊我。」', hai: '「還了。水，會記得。我，也會。」' }[q]; },
  yug_mend(e) {
    const q = YUG_IDS.find(z => YUG[z].who === e.def); if (yugMendIn(q) || P.gold < YUG_N.MEND[0]) return; headClose();
    actRing(YUG_N.MEND[1], '修墓園', () => { if (!passTime(YUG_N.MEND[1], {})) return; P.gold -= YUG_N.MEND[0]; P.fat = clamp((P.fat || 0) + 8, 0, 100); yugS().mend[q] = day(); log({ bei: '你跟著提水、澆門，澆出一道又平又亮的冰。', dong: '你遞了一下午的藤，新的繩梯掛上去了。', nan: '你把銅槨上的土掃乾淨，拿布擦到看得見自己的臉。', hai: '你把沖歪的礁石一塊一塊搬回去砌好。' }[q], 'good'); yugGrudge(q, -1, '你出錢出力修了墓園'); UI.refresh(); });
  },
  yug_sell(e) {
    const q = YUG_IDS.find(z => YUG[z].deal === e.def), L = yugMine(q); let sum = 0;
    for (const it of L) { sum += yugLocalP(it); P.inv.splice(P.inv.indexOf(it), 1); } fixEq(); P.gold += sum; lawDeed('fence_sell', false); this.line = '「這種東西我收，可是不出三天，這一帶都會知道是你拿來的。」'; log(`你把 ${L.length} 件東西賣了 ${sum} 兩。`, 'crime');
    const s = yugS(); if (s.sold[q] !== day()) { s.sold[q] = day(); yugGrudge(q, 1, '你把墓裡的東西賣在當地'); } UI.refresh();
  }
});

/* ---------- 當地人的反應 ---------- */
// 各族看法不同：毛民把懸棺當自己家的，早一級翻臉；厭火民覺得銅回爐也是銅，晚一級
const yugSoft = (e) => ({ maomin: -1, yanhuo: 1 })[raceOf(e)] || 0;
const yugMad = (e, n) => { const q = yugHere(); return !!q && !!e && e.k === 'npc' && yugG(q) >= n + yugSoft(e); };
const yugOpen = (e) => { const d = DEF[e.def] || {}; return d.fence || d.guard || d.rf || YUG_IDS.some(q => YUG[q].who === e.def || YUG[q].deal === e.def); };   // 收黑貨的、官差、路人、管事與收古物的不理這個
{ const F0 = canTrade; canTrade = function (e) { const sh = e && shopOf(e); if (sh && !SHOPS[sh].fence && !SHOPS[sh].dark && !yugOpen(e) && yugMad(e, YUG_N.SHUT)) return raceOf(e) === 'maomin' ? '「壁上住的是我們的人。東西先還回去，再來談買賣。」' : `「${YUG[yugHere()].n}的事，這一帶都聽說了。不賣。」`; return F0.apply(this, arguments); }; }
{ const F0 = talkLine; talkLine = function (e) { if (S && e && e.k === 'npc' && !yugOpen(e) && !childIs(e) && yugMad(e, YUG_N.MUTE) && strH(e.def) % 2) return ['（看了你一眼，把臉轉開了。）', '「我跟你沒話說。」', '「先去把東西還了。」'][(strH(e.def) + hour()) % 3]; return F0.apply(this, arguments); }; }
// 帶著墓裡的東西進當地的鎮：一天一次，附近醒著的人可能認得出來
function yugTown() {
  const q = yugHere(); if (!q || !townHere() || !inTown(P.x, P.y)) return; const s = yugS(); if (s.seen[q] === day() || !yugMine(q).some(it => it.st === 'tomb')) return;
  const w = witnesses().find(e => !yugOpen(e) && !childIs(e) && mdist(e, P) <= YUG_N.SEEN_R); if (!w) return; s.seen[q] = day(); if (rnd() >= YUG_N.SEEN_P) return;
  UI.emote(w, '那是墓裡的東西！'); markOn(w, 'warn', 4000); log(`${eName(w)}盯著你的行囊，認出那是${YUG[q].n}的東西。`, 'bad'); UI.stopAuto(); yugGrudge(q, 1, '你帶著墓裡的東西進了鎮');
}

/* ---------- 家裡的架子、傳聞、小地圖、說明 ---------- */
// 插在最後一句（房裡特產的通用句）前面
XU_SAY.splice(-1, 0, [(D, n) => n > 0 && !!D.show && S.home && xuShowYug(), '架上那件是墓裡來的吧？你不怕他回來找？']);
function xuShowYug() { for (const [k] of HM_AT) { const A = homeShowAt(k); if (A && A[1].some(yugOf)) return true; } return false; }
RUMOR_NAME.yug = '外區的墓';
{ const F0 = rumorNew; rumorNew = function () {
  if (S && feelTest() && rnd() < .06) { const q = pick(YUG_IDS), r = { d: day(), kind: 'yug', text: { bei: '寒淵南岸有座冰葬崖，門是拿水澆的，帶火才進得去。', dong: '東山廢廟群西北的岩壁上掛著木棺，晴天才爬得上去。', nan: '招搖山東邊的紅土裡埋著一口銅槨，大得像間屋子。', hai: '黑水灘上有座石墓，退了潮才看得見門。' }[q], a: null }; S.npc.heard.push(r); if (S.npc.heard.length > 30) S.npc.heard.shift(); return r; }
  return F0.apply(this, arguments);
}; }
{ const F0 = buildMini; buildMini = function () {
  if (typeof CUR_MAP !== 'string' || !CUR_MAP.startsWith('yug')) return F0.apply(this, arguments);
  const w = DOX + YUG_N.W * DCW + 2, h = DOY + YUG_N.H * DCH_ + 2, [c, g] = mkc(w, h); g.fillStyle = '#0d0a0c'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = K(x, y); if (!SEEN[k]) continue; g.fillStyle = OB[k] === O.DWALL ? '#2c323a' : miniCol(k); g.fillRect(x, y, 1, 1); }
  MINI_BASE = c; MINI_G = g; if (mini.width !== w || mini.height !== h) { mini.width = w; mini.height = h; } if (S && P) drawMini();
  if (typeof drawMiniLab === 'function') drawMiniLab();   // 清掉上一張圖的建築字（see.js 的字層）
}; }
{ const F0 = helpPages; helpPages = function () {
  const p = F0.apply(this, arguments), i = p.findIndex(x => x[0] === '盜墓');
  if (i >= 0) p[i] = [p[i][0], p[i][1] + kv([['外區四處', '寒淵的冰葬崖（帶火）、廢廟群的懸棺壁（晴天、下坐騎，會摔）、招搖的銅槨（鏟、鎬或斧錘）、黑水灘的潮間石墓（退潮 00–06、12–18 點）。各兩層，七天換一輪'],
    ['舊東西', '挖出來看不出是什麼。鑑定了才有名字與來歷；一處八件都認出來，見聞錄多一則'],
    ['三條去路', '擺家裡的架子；賣給當地收古物的（八成，嫌隙 +1）或黑市、渡口（六成五上下，沒人知道）；還給管事（不給錢，嫌隙 −2）'],
    ['嫌隙', '北山、東山、南山、海外各記各的，0–5。被看見、帶進鎮被認出、賣在當地各 +1；到 3 鋪子不賣，到 4 有人不跟你說話。毛民早一級，厭火民晚一級'],
    ['墓的管事', '白天守在墓邊，晚上不在。出 30 兩修墓園，嫌隙 −1，七天一次']])].concat(p[i].slice(2));
  return p;
}; }
