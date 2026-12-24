'use strict';
/* V2-UD 東山的節與活動（接 fest_local.js 那一套：FLX、FL_IDS、flExtra、FL_NPC、FL_STR、UD_AT／UD_DO、說明頁另開在 art_dsx.js 的 DSX_HELP）。
 *   輪值神祭（廢廟群，每季 5／15／25 日——每個月的第五天，輪到這個月的神；那位神的廟門口掛紅燈籠、擺籤筒）：
 *     司祭收備供（每位神三樣東西，一年一回）：備齊了得這位神兩天的庇佑；十二位都備過，得「十二神的供人」與一塊十二神玉。
 *     上香抽籤（線香一支，一天一回）：籤上的話是真的——近日東山會出什麼事、神道前殿是哪位神當值愛什麼、下一個節在哪。
 *     廟裡的內龕只在這天打開：取一枚輪值護符（一年一枚；用了得當月的神三天庇佑）。這天這座廟算有人照管（夜裡神像不下座）。
 *   萬神大會（扶桑坡萬神堂前，秋 9 日起三天）：千盞長明燈、大鍋粥（喝一碗）、遠方來的香客（北山皮帽、南山薄衫、奇肱銅臂）說各地的事。
 *     點燈：替自己點（這一年生命上限 +5）、替在場的一個人點（好感）；掛單幫忙：施粥、扶老人上坡、找走散的香客（萬神教聲望）；辯神：三種說法三種下場。
 *   曬經（鎮東城經閣前，夏 6 日；下雨順延到第一個不下雨的日子）：搬書（書車來回三趟）→ 挑蛀書（十二本裡挑出三本被蛀的）→ 讀一本禁書：
 *     技能書、祕聞（見聞）、舊地圖（標出十二神道與水府）。
 * 活動：鬥茶（鎮東城東山驛茶棚，每旬末日 13–18 時）：三段手上功夫（火候、注水、點茶）對兩三個茶客，評茶的嘴刁，贏了得一餅好茶、茶名往上走；
 *   帶淨水、細炭各多一分。新的小遊戲 MGK.dsx_tea。
 * 存檔：S.dsx.lz { 備過的神: 年 }、lzAll、lot 抽籤的日、niche { 神: 年 }、ws { lamp: 年, help {k: 日}, deb 年, lost [x, y, 日] }、sj { carry, worm, read 年 }、tea { d, win, n }。
 * 測試鉤：window.DSX_FORCE = { tea: [三段的分] , worm: true／false（挑蛀書直接成／敗）}。 */

Object.assign(ITEMS, {
  dsx_charm: { n: '輪值護符', t: 'tool', v: 12, w: 0, ic: 'dsx_charm', desc: '輪值神祭那天，廟裡內龕取出的黃紙符。用了，當月的神護你三天（跟對月上香一樣的庇佑）。' },
  dsx_jade: { n: '十二神玉', t: 'valuable', v: 80, w: 0, gift: 15, ic: 'dsx_jade', desc: '一塊青玉，刻著十二位神的頭。十二位神的輪值祭都備過供的人，祀社才給。' },
  dsx_tuancha: { n: '一餅好茶', t: 'food', v: 30, w: 1, sat: 2, ic: 'dsx_tuancha', desc: '鬥茶贏來的團茶，餅面壓著茶棚的印。泡一壺，精神一下子回來（疲累 −40），解渴。' },
  dsx_oldmap: { n: '舊地圖', t: 'tool', v: 15, w: 0, ic: 'dsx_oldmap', desc: '曬經時從禁書裡夾出來的一張舊圖：廢廟群底下一條道、海邊一個洞，都畫了紅圈。' },
  dsx_lot: { n: '籤紙', t: 'goods', v: 0, w: 0, ic: 'dsx_lot', desc: '輪值神祭抽的籤。' },
  dsx_tan: { n: '細炭', t: 'material', v: 3, w: 1, ic: 'dsx_tan', desc: '茶棚老闆娘自己燒的細炭，火穩，鬥茶用。' }
});
ICON_FIX.dsx_tan = dsxIcon((g) => { for (const [x, y] of [[3, 8], [7, 6], [9, 10], [5, 11]]) { R(g, OUT, x, y, 5, 4); R(g, '#2a2628', x + 1, y + 1, 3, 2); R(g, '#5a5458', x + 1, y + 1, 2, 1); } R(g, '#e8672e', 8, 7, 2, 1); });
Object.assign(SHL_LORE.CODEX, {
  c_dsx_lz: { cat: '地理', title: '輪值神祭', text: '廢廟群每個月的第五天，輪到那個月的神。神的廟門口掛紅燈籠，司祭收供，籤筒裡的籤據說句句應驗。十二位都供過的人，祀社叫他「十二神的供人」。' },
  c_dsx_jing: { cat: '地理', title: '經閣的禁書', text: '曬經那天抽出來的一本：天裂那年，十二神之外還有一位管歲首歲尾的神，東山人不肯提祂的名字，說提了年就過不完。' },
  c_dsx_ws: { cat: '地理', title: '萬神大會', text: '扶桑坡每年秋天開三天萬神大會：千盞燈、一口大鍋、四面八方來的香客。神有一萬個，人也有一萬種，誰也說服不了誰。' }
});

/* ===================== 輪值神祭 ===================== */
for (const [o, r] of [[O.DSX_LANT, 2.8], [O.DSX_LAMP, 2.4], [O.DSX_LAMPRACK, 2.6]]) FL_LIT.set(o, r);   // 節的擺設會發光（flDeco 照這張表點）
const DSX_LZ = { hours: [360, 1260], bless: 2, charm: 3 };
// 下一個（或今天的）每月第五天：[季, 日]
function lzAt(t) { const s = SHL_TIME.seasonOf(t), d = SHL_TIME.dayOfSeason(t), m = Math.floor((d - 1) / 10); return d <= m * 10 + 5 ? [s, m * 10 + 5] : m < 2 ? [s, (m + 1) * 10 + 5] : [(s + 1) % 4, 5]; }
const lzGod = () => dsMonth();
const lzTemple = () => DS_TEMPLES.find(T => T.gods.includes(lzGod()));
const lzNeed = (br) => { const L = DSX_LIKE[br]; return [L[0], L[1] === 'ds_xiang' ? 'ds_cake' === L[0] ? 'wine' : 'ds_cake' : 'ds_xiang', { yin: 'wine', mao: 'berry', chen: 'zd_mi', si: 'ds_herb', wu: 'bread', wei: 'egg', shen: 'ds_cake', you: 'zd_mi', xu: 'meat', hai: 'wine', zi: 'berry', chou: 'bread' }[br]]; };
FLX.dsx_lunzhi = { n: '輪值神祭', where: '廢廟群・輪值的那座廟', map: 'miaoqun', get at() { return S ? lzAt(S.t) : [0, 5]; }, days: 1, hours: DSX_LZ.hours,
  get crowd() { const T = lzTemple(); return [T.x0 + 5, T.y0 + 10, 3, 420, 1200]; }, who: (d) => /^ds_/.test(d.id) && !d.shop,
  get deco() { const T = lzTemple(); return [[T.x0 + 3, T.y0 + 8, O.DSX_LANT], [T.x0 + 6, T.y0 + 8, O.DSX_LANT], [T.x0 + 7, T.y0 + 4, O.DSX_LOTS]]; } };
// 內龕：每座廟一個，平常鎖著
const lzNicheAt = (T) => [[T.x0 + 2, T.y0 + 1], [T.x0 + 7, T.y0 + 1], [T.x0 + 1, T.y0 + 2], [T.x0 + 8, T.y0 + 2]];
const LZ_NICHE = {};
{ const B0 = MAPS.miaoqun.build; MAPS.miaoqun.build = function () {
  const r = B0.apply(this, arguments);
  for (const T of DS_TEMPLES) { const p = lzNicheAt(T).find(([x, y]) => !OB[K(x, y)] && !(x === DSX_SD.in[0] && y === DSX_SD.in[1])); if (!p) continue; const k = K(...p); OB[k] = O.DSX_NICHE; OVAR[k] = 0; LZ_NICHE[T.id] = k; }
  return r;
}; }
const lzToday = () => flOn('dsx_lunzhi');
function lzNicheSync() {
  if (CUR_MAP !== 'miaoqun' || mapId() !== 'miaoqun') return;
  const on = lzToday(), T = on && lzTemple(), y = flYear(S.t), nb = (dsxS().niche || {});
  for (const id in LZ_NICHE) { const k = LZ_NICHE[id], v = T && T.id === id ? (nb[lzGod()] === y ? 2 : 1) : 0; if (OB[k] === O.DSX_NICHE && OVAR[k] !== v) OVAR[k] = v; }
}
// 這天輪值的廟算有人照管
{ const C0 = dsCared; dsCared = function (id) { if (S && flIs('dsx_lunzhi') && DS_TP[id] && DS_TP[id].gods && DS_TP[id].gods.includes(lzGod())) return true; return C0(id); }; }
Object.assign(ODEF[O.DSX_NICHE], {
  use(x, y, k) {
    const T = DS_TEMPLES.find(t => LZ_NICHE[t.id] === k), s = dsxS(), nb = s.niche || (s.niche = {}), y0 = flYear(S.t);
    if (!lzToday() || !T || lzTemple().id !== T.id) return UI.info('內龕', '神像後頭一扇小木門，上了鎖，門縫裡塞著紅紙。祀社的人說：輪到這座廟的神那天才開。');
    const br = lzGod(); if (nb[br] === y0) return UI.info('內龕', '內龕開著，裡頭只剩一盞小油燈。護符你今年拿過了。');
    nb[br] = y0; mapSet(k, O.DSX_NICHE, 2); addItem('dsx_charm', 1); passTime(5, { safe: 1 });
    log(`內龕今天開著。你從${dsGodName(br)}的龕裡請出一枚輪值護符。（輪值護符 +1）`, 'good'); UI.refresh();
  },
  hint(k) { const on = S && lzToday() && LZ_NICHE[lzTemple().id] === k; return { how: '撞上去', act: '開內龕', t: '', st: on ? '今天開著' : '輪值那天才開', off: !on }; }
});
{ const U0 = useItem; useItem = function (idx) {
  const it = P.inv[idx];
  if (it && it.id === 'dsx_charm') { const br = dsMonth(); removeItem(idx, 1); dsSt().bless = { br, until: S.t + DSX_LZ.charm * 1440 }; log(`你把輪值護符燒了。${dsGodName(br)}護著你三天（${DS_GOD[br][4]}）。`, 'good'); UI.refresh(); return; }
  if (it && it.id === 'dsx_tuancha') { removeItem(idx, 1); P.fat = Math.max(0, (P.fat || 0) - 40); P.thirst = Math.max(0, (P.thirst || 0) - 30); passTime(15, { safe: 1 }); log('你泡了一壺好茶。茶湯清亮，一口下去整個人都醒了。（疲累 −40）', 'good'); UI.refresh(); return; }
  if (it && it.id === 'dsx_oldmap') { removeItem(idx, 1); loreAdd('c_dsx_shier', '舊地圖'); loreAdd('c_dsx_shuifu', '舊地圖'); log('你攤開舊地圖：廢廟群空桑古廟的供桌旁畫著一道往下的石階，鎮東城外無皋村東邊的海岸畫著一個洞，旁邊寫「雨入晴出」。', 'good'); UI.refresh(); return; }
  return U0(idx);
}; }
// 籤：真的。三種話輪著說：近日東山的事、神道前殿的神、下一個節
function lzLot() {
  const opts = [];
  for (let d = day() + 1; d <= day() + 12; d++) { const e = revtAt('dongshan', d); if (e && e.start === d) { opts.push(`「${d - day()} 日之後，東山有事：${REVT[e.id].n}。」`); break; } }
  const c = sdCycle() + (sdSt().c === sdCycle() ? 0 : 0), br = sdGodC(c, 1); opts.push(`「地下前殿，${dsGodName(br)}當門，愛${ITEMS[DSX_LIKE[br][0]].n}，忌${ITEMS[DSX_LIKE[br][1]].n}。」`);
  const doy = flDoy(S.t), Y = SHL_DATA.TIME.YEAR_DAYS; let nx = null;
  for (const id of FL_IDS) { if (id === 'dsx_lunzhi') continue; const k = (flStart(FLX[id]) - doy + Y) % Y; if (k > 0 && (!nx || k < nx.k)) nx = { id, k }; }
  if (nx) opts.push(`「${nx.k} 日之後，${FLX[nx.id].n}・${FLX[nx.id].where}。」`);
  return opts;
}
Object.assign(ODEF[O.DSX_LOTS], {
  use() {
    if (!lzToday()) return UI.info('籤筒', '竹籤筒，籤都收起來了。');
    const s = dsxS(); if (s.lot === day()) return UI.info('籤筒', '一天只抽一支。你的籤剛才已經抽過了。');
    if (!countItem('ds_xiang')) return UI.info('籤筒', `先上香才能抽籤。${needItem('ds_xiang', '祭品坊、村婦的攤子賣')}。`);
    UI.choice('籤筒', `${dsGodName(lzGod())}的籤筒。上一支線香，搖出一支籤。`, [['上香抽籤（線香一支）', () => {
      takeItems('ds_xiang', 1); s.lot = day(); passTime(10, { safe: 1 });
      const L = lzLot(), line = L[Math.floor(h2(day(), 7, 6314) * L.length)], g = ['上上', '上', '中', '中', '下'][Math.floor(h2(day(), 3, 6315) * 5)];
      s.lotT = line; addItem('dsx_lot', 1);
      log(`你搖出一支${g}籤，籤上寫：${line}`, 'good'); UI.info('籤', `${g}籤。\n${line}`); UI.refresh();
    }]]);
  },
  hint() { const on = S && lzToday(); return { how: '撞上去', act: '上香抽籤', t: '', st: on ? '籤上的話會應驗' : '', off: !on, need: on && !countItem('ds_xiang') ? needItem('ds_xiang') : '' }; }
});
FL_NPC.dsx_sj = ['dsx_lunzhi', '司祭', '輪值神祭', 'herb', 'mild', [0, 0], flL({ head: 'hat', hat: '#8a2a22', hair: '#c8c2b8', skin: 1, body: 'robe', cloth: '#a83a2a', trim: '#e8c858' }),
  ['「備供的東西拿來，我替你供上。」', '「這個月輪到的神，今天看著呢。」', '「籤筒在殿裡，先上香再抽。」']];
flDefNpc('dsx_sj');
Object.defineProperty(DEF.dsx_sj, 'pos', { get() { const T = S && lzTemple(); return T ? [T.x0 + 5, T.y0 + 9] : [40, 30]; } });
Object.defineProperty(DEF.dsx_sj, 'sched', { get() { const p = DEF.dsx_sj.pos; return [[0, p[0], p[1], 0]]; } });
function lzGive() {
  const br = lzGod(), s = dsxS(), lz = s.lz || (s.lz = {}), y = flYear(S.t), need = lzNeed(br);
  if (!lzToday()) { this.line = '「今天不是輪值的日子。」'; return; }
  if (lz[br] === y) { this.line = `「${dsGodName(br)}今年的供你備過了。」`; return; }
  const miss = need.filter(id => !countItem(id)); if (miss.length) { this.line = `「${dsGodName(br)}的供：${need.map(id => ITEMS[id].n).join('、')}。你還少${miss.map(id => ITEMS[id].n).join('、')}。」`; return; }
  for (const id of need) takeItems(id, 1); lz[br] = y; dsSt().rep += 1; dsSt().bless = { br, until: S.t + DSX_LZ.bless * 1440 };
  const n = Object.keys(lz).length; loreAdd('c_dsx_lz', '輪值神祭');
  this.line = `司祭把${need.map(id => ITEMS[id].n).join('、')}一樣一樣擺上供桌，唸了神的名字。「${dsGodName(br)}收了。」`;
  log(`你替${dsGodName(br)}備了供。祀社記你一筆，神護你兩天（${DS_GOD[br][4]}）。（十二神備過 ${n}／12）`, 'good');
  if (n >= 12 && !s.lzAll) { s.lzAll = 1; addItem('dsx_jade', 1); log('十二位神都備過供了。司祭從懷裡拿出一塊青玉交給你：「十二神的供人。」（得稱號「十二神的供人」、十二神玉）', 'good'); }
  UI.refresh();
}

/* ===================== 萬神大會 ===================== */
const DSX_WS = { lamp: 5, hp: 5, aff: 8, rep: 1, porridge: 30 };
const WS_LAMPS = []; for (let i = 0; i < 7; i++) WS_LAMPS.push([66 + i * 3, 39, O.DSX_LAMP, i % 2], [67 + i * 3, 41, O.DSX_LAMP, (i + 1) % 2]);
FLX.dsx_wanshen = { n: '萬神大會', where: '扶桑坡・萬神堂前', map: 'fusang', at: [2, 9], days: 3, hours: [360, 1320], crowd: [74, 40, 4, 420, 1260], who: (d) => !d.shop && !/^fsg_q\d/.test(d.id),
  deco: WS_LAMPS.concat([[77, 37, O.DSX_LAMPRACK], [71, 37, O.DSX_LAMPRACK]]) };
const wsS = () => { const s = dsxS(); return s.ws || (s.ws = { help: {} }); };
const wsOn = () => flOn('dsx_wanshen');
// 這一年替自己點過燈：生命上限 +5（接在 affixSum）
{ const AS0 = affixSum; affixSum = function (k) { const w = S && S.dsx && S.dsx.ws; return AS0(k) + (k === 'hp' && w && w.lamp === flYear(S.t) ? DSX_WS.hp : 0); }; }
function wsLamp() {
  if (!wsOn()) return UI.info('燈架', '燈架空著，燈油都收了。');
  const w = wsS(), y = flYear(S.t), here = S.ents.filter(e => e.k === 'npc' && !e.dead && !e.follow && mdist(e, P) <= 12).slice(0, 5);
  UI.choice('點燈的燈架', `一層一層的燈架，已經點了上千盞。萬神堂的人說：點一盞給自己，一年平安；點一盞給別人，那人記你的好。（一盞 ${DSX_WS.lamp} 兩）`,
    [[w.lamp === y ? '替自己點一盞（今年點過了）' : `替自己點一盞（${DSX_WS.lamp} 兩・這一年生命上限 +${DSX_WS.hp}）`, () => {
      if (w.lamp === y) return log('你今年已經替自己點過燈了。'); if (P.gold < DSX_WS.lamp) return log('銀兩不夠。', 'bad');
      P.gold -= DSX_WS.lamp; w.lamp = y; P.hp = Math.min(maxHp(), P.hp + DSX_WS.hp); log(`你替自己點了一盞燈，寫上名字掛上去。（這一年生命上限 +${DSX_WS.hp}）`, 'good'); UI.refresh(); }]]
      .concat(here.map(e => [`替${eName(e)}點一盞（${DSX_WS.lamp} 兩・好感）${w.for === day() ? '・今天點過了' : ''}`, () => {
        if (w.for === day()) return log('今天已經替人點過一盞了。'); if (P.gold < DSX_WS.lamp) return log('銀兩不夠。', 'bad');
        P.gold -= DSX_WS.lamp; w.for = day(); e.aff = Math.min(100, (e.aff || 0) + DSX_WS.aff); UI.emote(e, '♥');
        log(`你替${eName(e)}點了一盞燈。${eName(e)}看著燈上自己的名字，半天沒說話。（好感 +${DSX_WS.aff}）`, 'good'); UI.refresh(); }])));
}
Object.assign(ODEF[O.DSX_LAMPRACK], { use: wsLamp, hint() { const on = S && wsOn(); return { how: '撞上去', act: '點燈', t: '', st: on ? `一盞 ${DSX_WS.lamp} 兩` : '', off: !on }; } });
Object.assign(ODEF[O.DSX_LAMP], { use() { UI.info('長明燈', '燈罩上寫著名字，一盞一個。有人點給自己，有人點給走了的人。'); }, hint() { return { how: '撞上去', act: '看燈', t: '', st: '', off: false }; } });
// 遠方的香客：說的是各大區現在真的在發生的事（revt），沒事就說那邊的風土
const WS_PG = { dsx_pgn: ['北山來的香客', '戴皮帽的', '#6a4a2a', 'hat', ['北山', 'beishan'], '「北山的雪今年來得早，路上走了二十天。」'],
  dsx_pgs: ['南山來的香客', '穿薄衫的', '#c8b878', 'short', ['南山', 'nanshan'], '「南邊熱，這裡的秋天我穿兩件還冷。」'],
  dsx_pgq: ['奇肱國的香客', '一隻銅臂的', '#7a6a8a', 'bald', ['奇肱', 'qigong'], '「這條胳膊？自己打的銅，比肉的好使。」'] };
for (const id in WS_PG) { const [n, role, cloth, head, , line] = WS_PG[id]; FL_NPC[id] = ['dsx_wanshen', n, role, 'drifter', 'frank', id === 'dsx_pgn' ? [70, 40] : id === 'dsx_pgs' ? [80, 40] : [76, 42], flL({ head, hat: '#5a3a22', skin: id === 'dsx_pgs' ? 3 : 1, cloth, body: id === 'dsx_pgs' ? 'tunic' : 'robe' }), [line, '「萬神大會，一輩子總要來一次。」']]; flDefNpc(id); }
FL_NPC.dsx_wsz = ['dsx_wanshen', '知客', '萬神大會', 'herb', 'mild', [73, 38], FSG_W({ head: 'bald', skin: 1 }), ['「大鍋粥管飽，一人一碗。」', '「人手不夠，願意幫忙的掛個單。」']]; flDefNpc('dsx_wsz');
FL_NPC.dsx_wsd = ['dsx_wanshen', '辯神的老學究', '萬神大會', 'drifter', 'hot', [82, 39], flL({ head: 'beard', hair: '#d8d4c8', skin: 0, body: 'robe', cloth: '#4a4a5a' }), ['「神是什麼？你說說看。」', '「一萬個神，就有一萬種說法。」']]; flDefNpc('dsx_wsd');
FL_NPC.dsx_wsold = ['dsx_wanshen', '走不動的老香客', '萬神大會', 'drifter', 'quiet', [62, 44], flL({ head: 'bun', hair: '#e0dcd0', skin: 2, body: 'dress', cloth: '#7a6a5a' }), ['「坡太陡了……」']]; flDefNpc('dsx_wsold');
function wsNews(id) {
  const [, , , , [rn, rg]] = WS_PG[id], e = typeof revtAt === 'function' && REVT && revtRegions().includes(rg) ? revtAt(rg, day()) : null;
  if (e) { const E = REVT[e.id], r = E.rumor || E.what; return `「${rn}那邊正鬧著：${E.n}。${typeof r === 'function' ? r(e) : r || ''}」`; }
  return { dsx_pgn: '「北山這陣子沒什麼大事，就是冷。路上的驛站換了人。」', dsx_pgs: '「南山那邊太平，就是蚊子多。」', dsx_pgq: '「奇肱國的工匠還在做會飛的車，飛不起來。」' }[id];
}
// 掛單幫忙：施粥、扶老人上坡、找走散的香客（各一天一回）
const WS_HELP = { zhou: ['施粥', 120], fu: ['扶老人上坡', 60], find: ['找走散的香客', 0] };
function wsHelp(k) {
  const w = wsS(); if (!wsOn()) return log('萬神大會散了。');
  if (w.help[k] === day()) return log(`今天${WS_HELP[k][0]}已經幫過了。`);
  if (k === 'find') {
    if (w.lost && w.lost[2] === day()) return log(`走散的那個香客還沒找到，知客說最後看到他在${regionName(w.lost[0], w.lost[1])}一帶。`);
    const spots = [[30, 48], [96, 26], [52, 58], [88, 70]], p = spots[Math.floor(h2(day(), 1, 6316) * spots.length)];
    w.lost = [p[0], p[1], day()]; wsLostSync(); log(`知客說：「有個從北山來的孩子跟大人走散了，最後在${regionName(p[0], p[1])}一帶。」`, 'sys'); return;
  }
  const [n, m] = WS_HELP[k];
  actRing(m, n, () => {
    passTime(m, { safe: 1, fat: k === 'zhou' ? 6 : 4 }); if (S.over) return; w.help[k] = day(); facRep('wanshen', DSX_WS.rep, n);
    log(k === 'zhou' ? '你掌著大勺，一碗一碗舀給排隊的人，排到天黑都沒排完。（萬神教聲望 +1）' : '你扶著老香客一步一步爬上坡，到了萬神堂門口，她拉著你的手唸了半天的經。（萬神教聲望 +1）', 'good');
    if (k === 'fu') { const o = S.ents.find(e => e.def === 'dsx_wsold' && !e.dead); if (o) { o.x = 72; o.y = 38; o._path = null; } }
    UI.refresh();
  });
}
FL_NPC.dsx_wslost = ['dsx_wanshen', '走散的小香客', '萬神大會', 'drifter', 'quiet', [0, 0], flL({ head: 'hat', hat: '#5a3a22', skin: 1, cloth: '#6a4a2a', kid: 1 }), ['「（抽抽噎噎）我爹呢……」']]; flDefNpc('dsx_wslost');
Object.defineProperty(DEF.dsx_wslost, 'pos', { get() { const l = S && S.dsx && S.dsx.ws && S.dsx.ws.lost; return l ? [l[0], l[1]] : [30, 48]; } });
Object.defineProperty(DEF.dsx_wslost, 'sched', { get() { const p = DEF.dsx_wslost.pos; return [[0, p[0], p[1], 0]]; } });
{ const W0 = flWant; flWant = function (id) { if (id === 'dsx_wslost') { const l = S.dsx && S.dsx.ws && S.dsx.ws.lost; return !!(l && l[2] === day() && mapId() === 'fusang' && wsOn()); } return W0(id); }; }
function wsLostSync() { if (CUR_MAP === 'fusang') flEnts(); }
function wsFound(e) {
  const w = wsS(); if (!w.lost || w.lost[2] !== day()) return;
  w.lost = null; w.help.find = day(); facRep('wanshen', DSX_WS.rep * 2, '找回走散的香客');
  const i = S.ents.indexOf(e); if (i >= 0) S.ents.splice(i, 1);
  log('你牽著那孩子走回萬神堂前，北山來的香客一把把他抱起來。（萬神教聲望 +2）', 'good'); UI.refresh();
}
// 辯神：三種說法，一年一回；結果跟著年份與說法定（不隨你重來）
const WS_DEB = [['神是人立的：人供著，神才在。', 'ren'], ['神是天定的：天裂時就在，人供不供都在。', 'tian'], ['神在人心：信的人心裡有，不信的沒有。', 'xin']];
function wsDebate(k) {
  const w = wsS(), y = flYear(S.t); if (w.deb === y) return log('今年已經跟老學究辯過了。');
  w.deb = y; passTime(60, { safe: 1 });
  const r = Math.floor(wr('dsx:deb:' + k, y, 0) * 3);
  if (r === 0) { facRep('wanshen', 2, '辯神'); loreAdd('c_dsx_ws', '辯神'); log('老學究被你問得答不上來，捋著鬍子笑了：「好，好！」圍著聽的香客都拍手。（萬神教聲望 +2）', 'good'); }
  else if (r === 1) log('你們辯了 1 小時，誰也沒說服誰。老學究最後說：「明年再來。」', 'sys');
  else { facRep('wanshen', -1, '辯神'); log('你說到一半，旁邊的萬神教執事臉色變了，把你請出了人群。（萬神教聲望 −1）', 'bad'); }
  return r;
}

/* ===================== 曬經 ===================== */
const DSX_SJ = { from: 6, trips: 3, trip: 40, books: ['bk_jian_wei', 'bk_cai_gen', 'bk_nong_tian', 'bk_ying_yu'] };
const SJ_C = {};
const sjWet = (t) => /rain|downpour|storm|typhoon/.test(SHL_TIME.weatherHere(t, 'zhendong'));
// 夏 6 日起第一個 12 時不下雨的日子（照這個世界真的天候；測試強制的天候不算，一年算一次）；整季都在下就是季末那天
function sjAt(t) {
  const y = flYear(t), Yd = SHL_DATA.TIME.YEAR_DAYS, Sd = SHL_DATA.TIME.SEASON_DAYS; if (SJ_C[y]) return SJ_C[y];
  const f0 = SHL_TIME._forced(); SHL_TIME._force({});
  let d = DSX_SJ.from; try { for (; d < Sd; d++) if (!sjWet((y * Yd + Sd + d - 1) * 1440 + 720)) break; } finally { SHL_TIME._force(f0); }
  return (SJ_C[y] = [1, d]);
}
FLX.dsx_shaijing = { n: '曬經', where: '鎮東城・經閣前', map: 'zhendong', get at() { return S ? sjAt(S.t) : [1, DSX_SJ.from]; }, days: 1, hours: [480, 1080], crowd: [46, 27, 3, 480, 1020], who: (d) => strH(d.id) % 3 === 0,
  deco: [[37, 25, O.DSX_BOOKS, 0], [39, 26, O.DSX_BOOKS, 1], [41, 25, O.DSX_BOOKS, 2], [45, 26, O.DSX_BOOKS, 3], [47, 25, O.DSX_BOOKS, 1], [49, 26, O.DSX_BOOKS, 0], [51, 25, O.DSX_BOOKS, 2], [53, 26, O.DSX_BOOKS, 3], [44, 25, O.DSX_BOOKCART]] };
FL_NPC.dsx_sjm = ['dsx_shaijing', '曬經的書吏', '曬經', 'herb', 'mild', [43, 26], flL({ head: 'hat', hat: '#2a2a3a', skin: 1, body: 'robe', cloth: '#3a4a6a', trim: '#8a8a9a' }),
  ['「書搬出來攤開，一本一本翻面。」', '「被蟲蛀的挑出來，要補。」', '「幫完了，內室的書你挑一本看。」']]; flDefNpc('dsx_sjm');
const sjS = () => { const s = dsxS(), y = flYear(S.t); if (!s.sj || s.sj.y !== y) s.sj = { y, carry: 0, worm: 0, read: 0 }; return s.sj; };
const sjOn = () => flOn('dsx_shaijing');
Object.assign(ODEF[O.DSX_BOOKCART], {
  use() {
    if (!sjOn()) return UI.info('書車', '空的書車。');
    const j = sjS(); if (j.carry >= DSX_SJ.trips) return UI.info('書車', '書都搬出來了。去找書吏挑蛀書。');
    actRing(DSX_SJ.trip, '搬書', () => { passTime(DSX_SJ.trip, { safe: 1, fat: 3 }); if (S.over) return; j.carry++; log(`你推著書車從經閣裡搬出一車書，一本一本攤在石板上。（${j.carry}／${DSX_SJ.trips}）`, 'good'); UI.refresh(); });
  },
  hint() { const on = S && sjOn(), j = on && sjS(); return { how: '撞上去', act: '搬書', t: `${DSX_SJ.trip} 分`, st: on ? `${j.carry}／${DSX_SJ.trips} 車` : '', off: !on || j.carry >= DSX_SJ.trips }; }
});
Object.assign(ODEF[O.DSX_BOOKS], { use() { UI.info('攤開的書', '書頁在太陽底下翻著，墨香混著霉味。'); }, hint() { return { how: '撞上去', act: '看書', t: '', st: '', off: false }; } });
// 挑蛀書：十二本書脊，三本有蛀洞（很小的黑點），五次之內挑出三本
let SJ_G = null;
function sjWorm() {
  const j = sjS(); if (j.carry < DSX_SJ.trips) return log(`書還沒搬完（${j.carry}／${DSX_SJ.trips} 車）。`);
  if (j.worm) return log('蛀書你已經挑過了。');
  const f = dsxF('worm'); if (f !== undefined) { j.worm = f ? 1 : -1; log(f ? '你把三本被蛀的書都挑出來了。' : '你挑錯了好幾本，書吏搖搖頭自己挑了。', f ? 'good' : 'bad'); return; }
  const bad = new Set(); while (bad.size < 3) bad.add(Math.floor(Math.random() * 12));
  SJ_G = { bad, pick: new Set(), miss: 0, cols: Array.from({ length: 12 }, () => ['#8a3a2a', '#3a5a7a', '#6a6a3a', '#5a3a5a', '#7a5a3a'][Math.floor(Math.random() * 5)]), seed: Math.random() * 999 };
  openPanel({ dsxWorm: 1,
    render() {
      const g = SJ_G, done = g.pick.size >= 3 || g.miss >= 2;
      const books = g.cols.map((c, i) => `<button class="opt" type="button" data-act="p" data-arg="${i}"${g.pick.has(i) || done ? ' disabled' : ''} style="width:46px;padding:4px 2px;flex-direction:column;align-items:center;gap:4px">${i > 8 ? `<kbd>${'0-='[i - 9]}</kbd>` : ''}<canvas class="dsxbk" data-i="${i}" width="12" height="30" style="width:36px;height:90px;image-rendering:pixelated"></canvas></button>`).join('');
      requestAnimationFrame(() => { for (const cv of panelEl.querySelectorAll('canvas.dsxbk')) sjDrawBook(cv, +cv.dataset.i); });
      return { title: '挑蛀書<small>經閣前・曬經</small>', cls: 'wide', body: `<p class="note">十二本書脊攤在面前。被蟲蛀過的書脊上有細細的小黑洞。挑出三本（錯兩次書吏就自己來）。已挑對 ${g.pick.size}／3、錯 ${g.miss}。</p><div style="display:flex;flex-wrap:wrap;gap:4px">${books}</div>`
        + `<div class="acts"><button class="btn ghost" type="button" data-act="close">${done ? '好' : '不挑了'}</button></div>` };
    },
    key(c) { const i = { Digit0: 9, Minus: 10, Equal: 11 }[c]; if (i === undefined) return false; const b = panelEl.querySelector(`[data-act="p"][data-arg="${i}"]`); if (b && !b.disabled) b.click(); return true; },   // 第 10–12 本：0、-、=
    on: {
      p(i) { const g = SJ_G; i = +i; if (g.bad.has(i)) g.pick.add(i); else g.miss++; if (g.pick.size >= 3 || g.miss >= 2) { const ok = g.pick.size >= 3; sjS().worm = ok ? 1 : -1; log(ok ? '你把三本被蛀的書都挑出來了。書吏點點頭：「眼力好。」' : '你挑錯了兩本，書吏搖搖頭自己挑了。', ok ? 'good' : 'bad'); } },
      close() { closePanel(); }
    }
  });
}
function sjDrawBook(cv, i) {
  const g = SJ_G, x = cv.getContext('2d'), c = g.cols[i]; x.fillStyle = '#1a1418'; x.fillRect(0, 0, 12, 30); x.fillStyle = c; x.fillRect(1, 1, 10, 28);
  x.fillStyle = 'rgba(255,255,255,.18)'; x.fillRect(1, 1, 2, 28); x.fillStyle = '#e8d890'; x.fillRect(3, 5, 6, 1); x.fillRect(3, 24, 6, 1); x.fillStyle = '#f0ead8'; x.fillRect(4, 8, 4, 10);
  if (g.bad.has(i)) { x.fillStyle = '#100c0c'; for (let n = 0; n < 3; n++) x.fillRect(2 + Math.floor(h2(i, n, g.seed) * 8), 3 + Math.floor(h2(i, n + 5, g.seed) * 24), 1, 1); }
}
function sjRead(kind) {
  const j = sjS(); if (j.worm !== 1) return log('先幫書吏把蛀書挑出來。'); if (j.read) return log('今年的禁書你已經看過一本了。');
  j.read = 1; passTime(60, { safe: 1 });
  if (kind === 'page') { const id = DSX_SJ.books[Math.floor(wr('dsx:sj', flYear(S.t), 0) * DSX_SJ.books.length)]; addItem(id, 1); log(`你從內室抽出一本${ITEMS[id].n}。書吏說：「拿去抄，明年曬經還回來。」（${ITEMS[id].n}）`, 'good'); }
  else if (kind === 'lore') { loreAdd('c_dsx_jing', '曬經'); loreAdd('c_dsx_sui', '曬經的禁書'); log('你翻開一本沒有書名的冊子，讀到十二神之外的第十三位神。', 'good'); }
  else { addItem('dsx_oldmap', 1); log('你翻一本東山志，書頁裡夾著一張舊地圖。書吏看了一眼：「這張……你帶走吧，放在這裡也是蛀。」', 'good'); }
  UI.refresh();
}

/* ===================== 鬥茶（活動） ===================== */
const DSX_TEA = { from: 780, to: 1080, table: [11, 32], cost: 'zd_cha', ranks: ['生客', '茶客', '茶師', '茶仙'], tan: 3 };
const teaDay = (t) => SHL_TIME.dayOfSeason(t === undefined ? S.t : t) % 10 === 0;
const teaOn = () => S && mapId() === 'zhendong' && teaDay() && SHL_TIME.minOfDay(S.t) >= DSX_TEA.from && SHL_TIME.minOfDay(S.t) < DSX_TEA.to;
const teaS = () => { const s = dsxS(); return s.tea || (s.tea = { d: -1, win: 0, n: 0 }); };
const teaRank = () => DSX_TEA.ranks[Math.min(3, Math.floor(teaS().win / 2))];
{ const B0 = MAPS.zhendong.build; MAPS.zhendong.build = function () { const r = B0.apply(this, arguments); const k = K(...DSX_TEA.table); if (!OB[k]) OB[k] = O.DSX_TEATABLE; return r; }; }
// 四張嘴：鹽商出身的、經閣書生、萬神教的老茶頭、評茶的（第 36 批取名、各說各的）
const TEA_GUEST = { dsx_tg1: ['蔡五斗', [10, 31], 'hat', '#5a4a6a', '鹽商出身的茶客', ['「今天這一旬，我帶的是去年的頭春。」', '「鹽和茶一個理，好的都藏在後頭。」', '「書生那壺，水沒滾就沖了，可惜。」']],
  dsx_tg2: ['閔硯', [13, 31], 'short', '#3a4a6a', '經閣的書生', ['「火候是一輩子的事。」', '「經閣的書上說，茶要配好水。這是井水。」', '「鹽商的茶有銅臭，我直說了。」']],
  dsx_tg3: ['杭守一', [13, 33], 'bald', '#ece4cc', '萬神教的老茶頭', ['「茶敬萬神，哪位先喝都行。」', '「坡上阿嬤煮粥，我煮茶，都是給人喝的。」', '「輸贏不要緊，茶冷了才可惜。」']],
  dsx_tj: ['宮衡', [11, 30], 'beard', '#4a3a2a', '評茶的', ['「湯色、沫餑、香氣，差一分都不行。」', '「茶是好茶，手是爛手。」', '「甄老闆娘的茶？及格。及格就是不好。」']] };
for (const id in TEA_GUEST) { const [n, pos, head, cloth, role, lines] = TEA_GUEST[id]; DEF[id] = { id, n, role, job: 'trader', temper: id === 'dsx_tj' ? 'stingy' : 'mild', lvl: 3, per: 4, map: 'zhendong', look: flL({ head, hair: '#3a3430', skin: 1, body: 'robe', cloth }), pos, sched: [[0, ...pos, 0]],
  lines }; AFF_GIFT[id] = GIFT_JOB.trader; }
const teaWho = () => (wr('dsx:tea', day(), 9) < 0.5 ? ['dsx_tg1', 'dsx_tg2'] : ['dsx_tg1', 'dsx_tg2', 'dsx_tg3']);
function teaSync() {
  if (!S || !P || CUR_MAP !== 'zhendong' || mapId() !== 'zhendong') return;
  const on = teaOn(), want = on ? teaWho().concat('dsx_tj') : [];
  for (let i = S.ents.length - 1; i >= 0; i--) { const e = S.ents[i]; if (TEA_GUEST[e.def] && !want.includes(e.def) && !(HEAD && HEAD.e === e)) S.ents.splice(i, 1); }
  for (const id of want) if (!S.ents.some(e => e.def === id)) { const m = mkNpc(DEF[id]); m.dsxTemp = 1; placeNear(m, ...DEF[id].pos); S.ents.push(m); }
}
{ const FS0 = festSync; festSync = function () { FS0(); if (S && P) { teaSync(); lzNicheSync(); } }; }
// 對手的分（0–9）：一天固定
const teaFoe = () => teaWho().map((id, i) => [id, 4 + Math.floor(wr('dsx:tea', day(), i) * 6)]);
function teaJudge(pts) {
  const t = teaS(); t.d = day(); t.n++;
  const bonus = (countItem('fl_water') ? 1 : 0) + (countItem('dsx_tan') ? 1 : 0); if (countItem('fl_water')) takeItems('fl_water', 1); if (countItem('dsx_tan')) takeItems('dsx_tan', 1);
  const me = pts.reduce((a, b) => a + b, 0) + bonus, foes = teaFoe(), top = Math.max(...foes.map(f => f[1])), win = me > top;
  if (win) { t.win++; addItem('dsx_tuancha', 1); }
  const sayF = foes.map(([id, v]) => `${DEF[id].n} ${v}`).join('、');
  const judge = win ? (me >= 10 ? '「……這一碗，我挑不出毛病。」' : '「勉強，今天你最好。」') : me >= top ? '「平手不算贏。」' : pick(['「湯渾了。」', '「沫散得太快，火候差。」', '「這叫茶？這叫水。」']);
  log(`鬥茶：你 ${me} 分（火候 ${pts[0]}、注水 ${pts[1]}、點茶 ${pts[2]}${bonus ? `、好水好炭 +${bonus}` : ''}）；${sayF}。評茶的說：${judge}${win ? `你贏了一餅好茶。（茶名：${teaRank()}）` : ''}`, win ? 'good' : 'bad');
  UI.refresh(); return { me, top, win };
}
// 小遊戲：三段，各一條游標來回擺，綠區按空白鍵；正中 3 分、綠區 2 分、黃區 1 分
const TEA_ST = [['火候', 0.9, 0.62], ['注水', 0.7, 0.35], ['點茶', 0.55, 0.5]];
MGAME_KIND.dsx_tea = 'dsx_tea'; MGAME_TITLE.dsx_tea = '鬥茶'; MGAME_HINT.dsx_tea = '游標到綠區時按空白鍵：火候、注水、點茶三段';
MGK.dsx_tea = {
  init(g) { g.i = 0; g.pts = []; g.t1 = 0; g.c = TEA_ST.map(s => s[2] + (Math.random() - .5) * .3); },
  pos(g, t) { const sp = TEA_ST[g.i][1], u = ((t - g.t1) * sp * 1.6) % 2; return u < 1 ? u : 2 - u; },
  key(g, code, t) {
    if (code !== 'Space' && code !== 'Enter') return; const d = Math.abs(this.pos(g, t) - g.c[g.i]);
    g.pts.push(d < 0.04 ? 3 : d < 0.1 ? 2 : d < 0.18 ? 1 : 0); g.i++; g.t1 = t;
    if (g.i >= 3) { const s = g.pts.reduce((a, b) => a + b, 0); g.res = s >= 7 ? '好' : s >= 4 ? '普' : '差'; }
  },
  tick(g, t) { if (t > MGAME_LIMIT - 0.05 && !g.res) { while (g.pts.length < 3) g.pts.push(0); g.res = '差'; } },
  draw(x, g, t) {
    eeLo(x, 'tea', eeMgTea);
    TEA_ST.forEach(([n], i) => {
      const y = 4 + i * 12, cur = i === Math.min(2, g.i || 0) && !g.res, c = g.c ? g.c[i] : .5;
      x.drawImage(eeMgTeaI(i, cur ? 1 : 0), 0, y - 2);
      R(x, OUT, 13, y - 1, 102, 10); R(x, cur ? '#5a4650' : '#3a2e38', 14, y, 100, 8); x.fillStyle = cur ? '#d8a030' : '#8a6a34'; x.fillRect(14 + Math.round((c - .18) * 100), y, 36, 8);
      x.fillStyle = cur ? '#3eaa3e' : '#3a7040'; x.fillRect(14 + Math.round((c - .1) * 100), y, 20, 8); x.fillStyle = cur ? '#b8ff98' : '#78a870'; x.fillRect(14 + Math.round((c - .04) * 100), y, 8, 8);
      if (g.pts && g.pts[i] !== undefined) { x.fillStyle = ['#d84a3a', '#c8a040', '#5aa858', '#f0f0e0'][g.pts[i]]; x.fillRect(116, y + 2, 3, 4); }
      if (cur && !g.idle) { const p = this.pos(g, t); const u = 14 + Math.round(p * 99); R(x, OUT, u - 1, y - 2, 3, 12); R(x, '#ffffff', u, y - 1, 1, 10); R(x, OUT, u - 2, y - 3, 5, 2); R(x, '#ffd84a', u - 1, y - 3, 3, 1); }
    });
  }
};
function teaPlay() {
  const t = teaS(); if (!teaOn()) return log('鬥茶是每旬末那天 13 時到 18 時。');
  if (t.d === day()) return log('今天你已經鬥過一回了。');
  if (!countItem(DSX_TEA.cost)) return log(needItem(DSX_TEA.cost, '茶棚老闆娘、天星商號賣') + '：下場要自己帶茶葉。', 'bad');
  takeItems(DSX_TEA.cost, 1);
  const f = dsxF('tea'); if (f) return teaJudge(f.slice(0, 3));
  let G0 = null;
  openPanel({ dsxTea: 1,
    render() {
      const g = MGAME && MGAME.panel === this ? MGAME : null, foes = teaFoe().map(([id]) => DEF[id].n).join('、');
      const body = `<p class="note">對手：${foes}。評茶的嘴刁：要比每個人都高才算贏。帶了淨水、細炭各多一分。</p>`
        + `<div class="mg" style="width:480px"><canvas class="mgc" width="${MGW}" height="${MGH}" style="width:480px;height:160px"></canvas><p class="mg-tip">${esc(g ? (g.res ? '' : MGAME_HINT.dsx_tea) : '按空白鍵開始')}</p>`
        + (g && g.res ? `<b class="mg-res r${'好普差'.indexOf(g.res)}">${g.pts.join('・')}</b>` : '') + '</div>'
        + `<div class="acts"><button class="btn" type="button" data-act="go"${g || G0 ? ' disabled' : ''}>開始（空白鍵）</button></div>`;
      requestAnimationFrame(() => { if (PANEL === this && !MGAME) mgameDraw({ k: 'dsx_tea', idle: 1, c: [.5, .5, .5], pts: G0 ? G0.pts : [] }, 0); });
      return { title: `鬥茶<small>東山驛茶棚・茶名：${teaRank()}</small>`, cls: 'wide', body };
    },
    key(code) {
      if (MGAME && MGAME.panel === this) { if (code === 'Escape') { mgameStop(); G0 = null; renderPanel(); return true; } return mgameKey(code); }   // 放掉這一局，茶還在盞裡，可以重來
      if ((code === 'Space' || code === 'Enter') && !G0) { this.on.go.call(this); renderPanel(); return true; }
      return false;
    },
    on: { go() { if (MGAME || G0) return; G0 = mgameStart('dsx_tea', 0, () => { teaJudge(G0.pts); if (PANEL === this) closePanel(); }); } }
  });
}
Object.assign(ODEF[O.DSX_TEATABLE], {
  use() { if (!teaOn()) return UI.info('鬥茶桌', `一張擺著茶盞的長桌。每旬末那天午後，茶客在這裡鬥茶。（你的茶名：${teaRank()}）`); UI.choice('鬥茶桌', `茶客們已經坐下了，評茶的在一旁看著。下場要自己帶一份東山雲霧茶；帶淨水、細炭各多一分。`, [['下場鬥茶', teaPlay]]); },
  hint() { const on = S && teaOn(); return { how: '撞上去', act: '鬥茶', t: '', st: on ? (teaS().d === day() ? '今天鬥過了' : '每旬末 13–18 時') : '每旬末 13–18 時', off: !on, need: on && !countItem(DSX_TEA.cost) ? needItem(DSX_TEA.cost) : '' }; }
});

/* ---------- 輪盤（說話的按鈕） ---------- */
Object.assign(HB, { dsx_lzgive: ['ui_quest', '備供'], dsx_news: ['ui_rumor', '遠方的事'], dsx_whelp: ['ui_quest', '掛單幫忙'], dsx_wzhou: ['potion', '喝粥'], dsx_wdeb: ['scroll', '辯神'], dsx_wfound: ['ui_quest', '帶他回去'],
  dsx_sjworm: ['scroll', '挑蛀書'], dsx_sjread: ['scroll', '讀禁書'], dsx_tea: ['ui_quest', '鬥茶'], dsx_tan: ['ui_coin', '買細炭'] });
WK_TALK.push((e) => {
  const d = e.def, o = [];
  if (d === 'dsx_sj') { const br = lzGod(), done = (dsxS().lz || {})[br] === flYear(S.t); o.push({ act: 'dsx_lzgive', label: '備供', extra: done ? '今年備過了' : lzNeed(br).map(id => ITEMS[id].n).join('、'), dis: done }); }
  if (WS_PG[d]) o.push({ act: 'dsx_news', label: '問遠方的事', extra: WS_PG[d][4][0] });
  if (d === 'dsx_wsz') { const w = wsS(); for (const k of ['zhou', 'fu', 'find']) o.push({ act: 'dsx_whelp', arg: k, label: '掛單：' + WS_HELP[k][0], extra: w.help[k] === day() ? '今天幫過了' : k === 'find' ? '萬神教聲望 +2' : `${WS_HELP[k][1] / 60} 小時・萬神教聲望 +1`, dis: w.help[k] === day() });
    o.push({ act: 'dsx_wzhou', label: '喝一碗大鍋粥', extra: w.zhou === day() ? '今天喝過了' : '一人一碗', dis: w.zhou === day() }); }
  if (d === 'dsx_wsd') { const done = wsS().deb === flYear(S.t); for (let i = 0; i < 3; i++) o.push({ act: 'dsx_wdeb', arg: i, label: '辯：' + WS_DEB[i][0].split('：')[0], extra: done ? '今年辯過了' : WS_DEB[i][0].split('：')[1], dis: done }); }
  if (d === 'dsx_wslost') o.push({ act: 'dsx_wfound', label: '帶他回萬神堂', extra: '萬神教聲望 +2' });
  if (d === 'dsx_sjm') { const j = sjS(); o.push({ act: 'dsx_sjworm', label: '挑蛀書', extra: j.worm ? (j.worm > 0 ? '挑好了' : '沒挑好') : `書搬了 ${j.carry}／${DSX_SJ.trips} 車`, dis: !!j.worm || j.carry < DSX_SJ.trips });
    for (const [k, n] of [['page', '技能書'], ['lore', '祕聞'], ['map', '舊地圖']]) o.push({ act: 'dsx_sjread', arg: k, label: '讀禁書：' + n, extra: j.read ? '今年讀過了' : j.worm > 0 ? '只能挑一本' : '先挑好蛀書', dis: !!j.read || j.worm !== 1 }); }
  if (d === 'dsx_tj' || (d === 'zd_tea' && teaOn())) o.push({ act: 'dsx_tea', label: '下場鬥茶', extra: teaS().d === day() ? '今天鬥過了' : `帶一份${ITEMS[DSX_TEA.cost].n}`, dis: teaS().d === day() });
  if (d === 'zd_tea') o.push({ act: 'dsx_tan', label: '買細炭', extra: `${DSX_TEA.tan} 兩・鬥茶多一分` });
  return o;
});
Object.assign(WK_ON, {
  dsx_lzgive() { lzGive.call(this); },
  dsx_news(e) { this.line = wsNews(e.def); },
  dsx_whelp(e, k) { headClose(); wsHelp(k); },
  dsx_wzhou() { const w = wsS(); if (w.zhou === day()) return; w.zhou = day(); P.sat = Math.min(100, (P.sat || 0) + DSX_WS.porridge); this.line = '知客從大鍋裡舀了滿滿一碗：「趁熱。」'; log(`你喝了一碗萬神大會的大鍋粥。（飽食 +${DSX_WS.porridge}）`, 'good'); UI.refresh(); },
  dsx_wdeb(e, k) { const r = wsDebate(WS_DEB[+k][1]); this.line = r === 0 ? '「說得好！」' : r === 1 ? '「哼，明年再辯。」' : '「胡說八道！」'; },
  dsx_wfound(e) { headClose(); wsFound(e); },
  dsx_sjworm() { headClose(); sjWorm(); },
  dsx_sjread(e, k) { sjRead(k); this.line = '「看完記得放回原處。」'; },
  dsx_tea() { headClose(); teaPlay(); },
  dsx_tan() { if (P.gold < DSX_TEA.tan) { this.line = '「三兩，沒得少。」'; return; } P.gold -= DSX_TEA.tan; addItem('dsx_tan', 1); this.line = '「這炭火穩，鬥茶的都用這個。」'; UI.refresh(); }
});

/* ---------- 節的登記、日誌、閒話、說明 ---------- */
for (const id of ['dsx_lunzhi', 'dsx_wanshen', 'dsx_shaijing']) { FL_IDS.push(id); flExtra(id); }
Object.assign(FL_STR.today, {
  dsx_lunzhi: '今天是輪值神祭：這個月的神的廟門口掛了紅燈籠，司祭在門口收供，殿裡擺了籤筒。廟裡的內龕今天開著。',
  dsx_wanshen: '萬神大會開始了：萬神堂前點了上千盞燈，大鍋粥從早煮到晚，四面八方的香客都來了。一連三天。',
  dsx_shaijing: '今天曬經：經閣把書一車一車搬出來，攤在門前的石板路上。書吏在找人手。' });
Object.assign(FL_STR.eve, { dsx_lunzhi: '明天是輪值神祭，祀社的人在擦供桌。', dsx_wanshen: '明天起萬神大會，遠方的香客陸續上坡了。', dsx_shaijing: '經閣的人說，明天要是不下雨就曬經。' });
Object.assign(FL_STR.talk, { dsx_lunzhi: ['今天的籤靈，問什麼都準。', '備供要三樣，司祭那裡有單子。'], dsx_wanshen: ['燈點給自己一年平安。', '北山來的那個戴皮帽的，說了好多北邊的事。', '大鍋粥管飽。'],
  dsx_shaijing: ['幫書吏搬書，完了能看一本內室的書。', '今年總算沒下雨。'] });
Object.assign(UD_AT, { dsx_lunzhi: '廢廟群', dsx_wanshen: '扶桑坡萬神堂', dsx_shaijing: '鎮東城經閣' });
Object.assign(UD_DO, { dsx_lunzhi: '找司祭備供（三樣，得兩天庇佑）；上香抽籤（籤上的話會應驗）；那座廟的內龕只今天開。',
  dsx_wanshen: '點燈（自己一年生命 +5／替人點加好感）；掛單幫忙；喝大鍋粥；聽遠方香客說各地的事；辯神。',
  dsx_shaijing: '搬書三車→挑蛀書→讀一本禁書（技能書、祕聞或舊地圖）。下雨順延。' });
// 廢廟群、扶桑坡不是鎮：festDawn 不會說，這裡自己說
{ const D0 = dawn; dawn = function () {
  D0(); if (!S || P._away || !outdoors() || townHere()) return;
  for (const id of ['dsx_lunzhi', 'dsx_wanshen']) { const F = FLX[id]; if (F.map !== mapId()) continue;
    const d0 = flDoy(S.t) - flStart(F); if (d0 === 0) log(FL_STR.today[id], 'good'); else if (d0 === -1 || (id === 'dsx_lunzhi' && flDoy(S.t + 1440) === flStart(FLX[id]))) log(FL_STR.eve[id], 'sys'); }
}; }
DSX_HELP.東山的地城與節.push(['輪值神祭', '廢廟群，每季 5、15、25 日（每個月的第五天，輪到那個月的神）。司祭收備供（三樣，得兩天庇佑；十二位都備過得「十二神的供人」與十二神玉）；上香抽籤，籤上的話會應驗；那座廟的內龕只今天開（輪值護符）'],
  ['萬神大會', `扶桑坡萬神堂前，秋 9 日起三天。點燈（替自己：這一年生命上限 +${DSX_WS.hp}；替人：好感）、喝大鍋粥、掛單幫忙（萬神教聲望）、聽遠方香客說各地的事、辯神（三種說法三種下場）`],
  ['曬經', '鎮東城經閣前，夏 6 日；下雨就順延到第一個不下雨的日子。搬書三車、挑蛀書，就能在內室挑一本：技能書、祕聞或舊地圖']);
DSX_HELP.東山的地城與節.push(['鬥茶', `鎮東城東山驛茶棚，每旬末那天 13–18 時。帶一份東山雲霧茶下場：火候、注水、點茶三段，對兩三個茶客；比每個人都高才算贏，贏了得一餅好茶（疲累 −40）。淨水、細炭（老闆娘賣 ${DSX_TEA.tan} 兩）各多一分。茶名：${DSX_TEA.ranks.join('→')}`]);
